/* surgalt.mn — лабораторийн хөдөлгүүр «mtlab»: механик инженерийн технологийн суурь лабораториуд (их сургуулийн хөтөлбөр, ангилал mechtech).
   som   — материалын эсэргүүцэл: гулзайлт + мушгиа зэрэг үйлчлэх нимгэн хананы хөндий консоль гол, 0/45/90° тензорозетк; Уитстоны гүүр
           (¼ 2 ба 3 утастай, ½ дамми нөхөлттэй, Ч4: ½ гулзайлтын, бүтэн ±45° мушгиралтын, бүтэн Пуассоны), тэгшитгэл, алсын шунт калибровк,
           ε_a, ε_b, ε_c → ε₁,₂, θ_p, σ₁,₂, Морын тойрог (CanvasTexture), фон Мизес, Треска, нөөцийн коэффициент; σ = Mc/I, τ = Tr/J (+VQ/It)-тэй тулгах
   train — механизмын хөдөлгөөн: ил гаригийн дамжуулга (Виллис, угсрагдах ба хөршийн нөхцөл, түгжих элементийн реакцын момент, харьцангуй
           чадлын аргаар η), Гукийн кардан (нэг, давхар Z, буруу фаз, тэнцүү бус өнцөг; энкодероор ω₂/ω₁), ISO 606 роликтой гинж (олон өнцөгтийн
           нөлөө, хөвчийн өргөлт, гинжний урт L_p ба тэнхлэг хоорондын зай); тахометр, стробоскоп (хөлдөх ба дэд гармоник)
   flow  — гидравлик вандан: 8 пьезометртэй сонгодог Вентури (Бернулли, тасралтгүйн тэгшитгэл, диффузорын сэргэлт), ISO 5167-2 диафрагм
           (Ридер-Харрис/Галлахер, D–D/2 ба булангийн цорго, сэргэхгүй алдагдал Δϖ/Δp), ротаметр (хөвүүрийн тэнцвэр), 3:1 хөшүүргэт жинлэх сав,
           секундомер (хариу үйлдлийн алдаа) → C_d, C_d–Re, Q–√Δh шугаман тохируулга, пьезометрийн агаар гаргах
   fin   — дулаан дамжуулалт: салхин суваг дахь саваа сэрвээ (8 термопар, 1D далд ялгаврын шилжилтийн загвар, Черчилль–Бернштейн/Черчилль–Чу,
           хосолсон конвекц, цацрал), m-ийг cosh профилиор тохируулж h, Nu = C·Reⁿ; Bi < 0.1 бөөгнөрсөн хөргөлт (бөмбөрцгийн радиаль
           ялгавартай харьцуулах); хавирган дулаан шингээгчийн 2D ил (FTCS) шилжилтийн схем, Fo ≤ 1/4, R_th
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; загвар нь SI ба мэргэжлийн нэгжээр (мм, Н, МПа, µε, л/с, °C).
   Кадр бүрд геометр, материал, массив үүсгэхгүй; канвасыг зөвхөн өөрчлөгдсөн үед (≤ 10 Гц) зурна; санамсаргүй тоо — seed-тэй mulberry32. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, G0 = 9.81, SB = 5.670e-8;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, d = 0, a = -1e6, b = 1e6) => clamp(fin(+v, d), a, b);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const sg = (v, d = 0) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(d);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LOW = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const wrapPi = (a) => a - TAU * Math.floor((a + Math.PI) / TAU);
// tbl(толгой, мөрүүд) — дүгнэлтийн хайрцагт багтах жижиг хүснэгт (утгууд нь тоо эсвэл escape хийсэн мөр)
const tbl = (head, rows) => `<table style="width:100%;border-collapse:collapse;font-size:12px;table-layout:fixed;word-break:break-word;margin:6px 0"><tr>${head.map((h) => `<th style="text-align:left;border-bottom:1px solid #a7f3d0;padding:2px 3px">${h}</th>`).join("")}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td style="padding:2px 3px;border-bottom:1px solid #d1fae5">${c}</td>`).join("")}</tr>`).join("")}</table>`;
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true; return m;
};
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh && !m.material.isShaderMaterial) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// kill(obj) — объектыг үзэгдлээс авч геометр, өөрийн материалыг чөлөөлнө (дахин барихын өмнө; хуваалцсан материалыг userData.keep-ээр хамгаална)
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
const keep = (m) => { m.userData.keep = true; return m; };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна; .g() — стандарт хэвийн тархалт
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
// golden(f, a, b) — нэг хувьсагчийн функцийн минимум (алтан огтлол)
function golden(f, a, b, n = 70) { const r = (Math.sqrt(5) - 1) / 2; let c = b - r * (b - a), d = a + r * (b - a), fc = f(c), fd = f(d); for (let i = 0; i < n; i++) { if (fc < fd) { b = d; d = c; fd = fc; c = b - r * (b - a); fc = f(c); } else { a = c; c = d; fc = fd; d = a + r * (b - a); fd = f(d); } } return (a + b) / 2; }
// tdma — гурван диагональт системийн Томасын алгоритм (a — доод, b — гол, c — дээд, d — баруун тал; cp, dp — ажлын массив), x-д бичнэ
function tdma(a, b, c, d, n, x, cp, dp) { cp[0] = c[0] / b[0]; dp[0] = d[0] / b[0]; for (let i = 1; i < n; i++) { const m = b[i] - a[i] * cp[i - 1]; cp[i] = c[i] / m; dp[i] = (d[i] - a[i] * dp[i - 1]) / m; } x[n - 1] = dp[n - 1]; for (let i = n - 2; i >= 0; i--) x[i] = dp[i] - cp[i] * x[i + 1]; }
// heatS(t) — хөх → ногоон → шар → улаан өнгөний шкал (sRGB 0…1); vertex color-д квадратаар шугаман болгоно
function heatS(t, o = [0, 0, 0]) { t = clamp(fin(t), 0, 1); o[0] = clamp(1.6 - Math.abs(4.2 * t - 3.3), 0, 1); o[1] = clamp(1.6 - Math.abs(4.2 * t - 2.1), 0, 1); o[2] = clamp(1.6 - Math.abs(4.2 * t - 0.9), 0, 1); return o; }
const heatCss = (t) => { const o = heatS(t); return `rgb(${Math.round(o[0] * 255)},${Math.round(o[1] * 255)},${Math.round(o[2] * 255)})`; };

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px, w = 700) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, xl, yl, lines, fs, bg}) — канвас дээрх жижиг график
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.4, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b, fg = o.fg || "#475569";
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, sx = (v) => X0 + (v - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (v - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph); c.lineWidth = 1; c.strokeStyle = o.grid || "#e2e8f0"; c.font = F(fs, 600);
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of ticks(ya, yb, o.ny || 4)) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = fg; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of ticks(xa, xb, o.nx || 5)) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = fg; c.fillText(String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph); c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  for (const ln of o.lines || []) { c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath(); if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); } c.stroke(); c.setLineDash([]); }
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); s.pts.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1])))); c.stroke(); }
    c.setLineDash([]); if (s.dots) for (const p of s.pts) { c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
// хөлтэй самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0, scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// Points бөөмс (ShaderMaterial, GLSL ES 1.0): бөөм бүр өөрийн өнгө, хэмжээтэй (дм) — {pts, P, C, S, n, upd(dt)}
const PV = "attribute float aSz;attribute vec3 aCol;uniform float uPx;varying vec3 vC;void main(){vC=aCol;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=aSz*uPx/max(0.2,-mv.z);gl_Position=projectionMatrix*mv;}";
const PF = "uniform float uA;varying vec3 vC;void main(){vec2 d=gl_PointCoord-0.5;float r=dot(d,d)*4.0;if(r>1.0)discard;gl_FragColor=vec4(vC,uA*(1.0-r*r));}";
function dots(X, n, o = {}) {
  const geo = new T.BufferGeometry(), P = new Float32Array(n * 3), C = new Float32Array(n * 3), S = new Float32Array(n);
  geo.setAttribute("position", new T.BufferAttribute(P, 3).setUsage(T.DynamicDrawUsage)); geo.setAttribute("aCol", new T.BufferAttribute(C, 3).setUsage(T.DynamicDrawUsage)); geo.setAttribute("aSz", new T.BufferAttribute(S, 1).setUsage(T.DynamicDrawUsage));
  const mat = new T.ShaderMaterial({ uniforms: { uPx: { value: 500 }, uA: { value: o.a ?? 0.85 } }, vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false });
  const pts = new T.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 6; (o.parent || X.g).add(pts);
  let pxT = 0;
  return { pts, P, C, S, n, mat, upd(dt) {
    if ((pxT -= dt) <= 0) { pxT = 0.5; const s = X.size(); mat.uniforms.uPx.value = s.h * Math.min(devicePixelRatio || 1, 2) / (2 * Math.tan((X.fov || 40) * D2R / 2)); }
    geo.attributes.position.needsUpdate = true; geo.attributes.aCol.needsUpdate = true; geo.attributes.aSz.needsUpdate = true; } };
}
// заагч багаж (манометр, тахометр): 270° шкал; нүүр +z тийш → {g, set(v)}
function gauge(X, o = {}) {
  const r = o.r || 0.3, max = o.max || 250, g = new T.Group();
  const body = X.cyl(r, r, 0.12, o.body || "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const [cv, c] = canvas(256, 256); c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const st = o.step || ticks(0, max, 5)[1] || max / 5;
  for (let v = 0; v <= max + 1e-9; v += st / 5) { const a = (-135 + 270 * v / max) * D2R, maj = Math.abs(v / st - Math.round(v / st)) < 1e-6, l = maj ? 20 : 10; c.strokeStyle = "#111827"; c.lineWidth = maj ? 3 : 1.4; c.beginPath(); c.moveTo(Math.sin(a) * 116, -Math.cos(a) * 116); c.lineTo(Math.sin(a) * (116 - l), -Math.cos(a) * (116 - l)); c.stroke(); }
  c.font = F(20, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = 0; v <= max + 1e-9; v += st) { const a = (-135 + 270 * v / max) * D2R; c.fillText(String(+v.toFixed(2)), Math.sin(a) * 80, -Math.cos(a) * 80); }
  c.font = F(19, 800); c.fillStyle = "#334155"; c.fillText(o.unit || "", 0, 52);
  const face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.063; g.add(face);
  const ng = new T.BoxGeometry(0.018, r * 0.82, 0.006); ng.translate(0, r * 0.82 / 2 - r * 0.12, 0);
  const needle = new T.Mesh(ng, X.mat("#dc2626", { r: 0.4 })); needle.position.z = 0.07; g.add(needle);
  return { g, set(v) { const cur = clamp(fin(v), -0.02 * max, max * 1.04); needle.rotation.z = -(-135 + 270 * cur / max) * D2R; } };
}

const M = {};

/* ======================= som — материалын эсэргүүцэл: тензорозетк, хослосон ачаалал ======================= */
// E, σ_y — МПа; α — 1/K. Гуулийн σ_y — сургалтын утга.
const SMAT = {
  al: { n: "Al 6061-T6", E: 68.9e3, nu: 0.33, sy: 276, a: 23.6e-6 },
  st: { n: "Ган S355J2", E: 205e3, nu: 0.29, sy: 355, a: 12.0e-6 },
  br: { n: "Гууль CuZn37 R440", E: 105e3, nu: 0.35, sy: 250, a: 20.3e-6 },
};
const STUB = { "40x2": [40, 2], "38x3": [38, 3], "32x1.5": [32, 1.5] };
// SL — бэхэлгээнээс ачааны хавтгай хүртэл, SXG — бэхэлгээнээс розетк хүртэл (мм); GF — тензо-коэффициент; R_g, R_L — тензорезистор ба нэг утас (Ом);
// STC — өөрөө нөхөгдөх наалтын тааруулсан тэлэлт (гангийнх, 11 мкм/м/K); RSH — шунтын эсэргүүцэл (Ом)
const SL = 600, SXG = 150, SX4 = SXG + 90, GFN = 2.10, RG = 120, RL = 0.6, ACU = 3.93e-3, STC = 11e-6, RSH = 59880;
const WIR = [["q2", "¼ гүүр, 2 утастай"], ["q3", "¼ гүүр, 3 утастай"], ["qd", "½ гүүр: идэвхтэй + дамми (нөхөлт)"]];
const BR4 = { hb: ["½ гүүр: дээд + доод 0° (гулзайлт)", 2], ft: ["Бүтэн гүүр: ±45°, хоёр талд (мушгиа)", 2], fp: ["Бүтэн гүүр: 0°/90° дээд + доод (Пуассон)", 0] };
function secProps(D, t) { const ro = D / 2, ri = ro - t, I = Math.PI * (ro ** 4 - ri ** 4) / 4; return { ro, ri, A: Math.PI * (ro * ro - ri * ri), I, J: 2 * I, Q: 2 / 3 * (ro ** 3 - ri ** 3) }; }
// хавтгай деформацийн төлөв (ε_x, ε_y, γ_xy) → θ° чиглэлийн шугаман деформаци
const epsAt = (ex, ey, g, th) => (ex + ey) / 2 + (ex - ey) / 2 * Math.cos(2 * th * D2R) + g / 2 * Math.sin(2 * th * D2R);
// тэгш өнцөгт розеткийн (0/45/90°) заалтаас (µε) гол деформаци, чиглэл ба хүчдэл (МПа, σ₃ = 0)
function rosette(ea, eb, ec, m) {
  const g = 2 * eb - ea - ec, C = (ea + ec) / 2, R = Math.hypot((ea - ec) / 2, g / 2), e1 = C + R, e2 = C - R, th = 0.5 * Math.atan2(g, ea - ec) * R2D;
  const k = m.E / (1 - m.nu * m.nu) * 1e-6, s1 = k * (e1 + m.nu * e2), s2 = k * (e2 + m.nu * e1);
  return { g, C, R, e1, e2, th, s1, s2, sx: k * (ea + m.nu * ec), sy: k * (ec + m.nu * ea), tau: m.E / (2 * (1 + m.nu)) * g * 1e-6, vm: Math.sqrt(s1 * s1 - s1 * s2 + s2 * s2), tr: Math.max(Math.abs(s1 - s2), Math.abs(s1), Math.abs(s2)) };
}

M.som = (X) => {
  const P = X.p, K = 0.01, X0 = -3.9, Y0 = 3.1, LV = SL * K, XG = SXG * K, X4 = SX4 * K;
  let seed = newSeed(), R1 = rng(seed), RN = rng(seed ^ 0x2c1b3c6d), U = null, Pc = 0, bal = null, balP = 0, dTb = 0, meas = [], shT = 0, cf = null, sel = 0, dirty = true, sref = 5, lastR = [0, 0, 0, 0], lastKey = "";
  const gR = gate(5), gD = gate(12), m4 = new T.Matrix4(), cc = new T.Color();
  function draw() { U = { mis: 1.3 * R1.g(), gf: GFN * (1 + 0.004 * R1.g()), off: [0, 1, 2, 3].map(() => Math.round(240 * R1.g())) }; }
  const cfgKey = () => [P.mat, P.tube, P.loc, P.a, P.wire, P.br4].join("|");
  /* --- тулгуур --- */
  X.add(X.rbox(1.6, 0.26, 2.4, 0.06, "#2b3442", { r: 0.5 }), X0 - 0.7, 0, 0);
  const post = X.rbox(0.95, Y0 + 0.7, 1.4, 0.05, "#3d4a5c", { m: 0.35, r: 0.45 }); X.add(post, X0 - 0.62, 0.26, 0);
  X.tag(post, "Хатуу тулгуур: хоолойн нэг төгсгөл фланцаар бүрэн бэхлэгдсэн (консоль)");
  const flg = X.cyl(0.46, 0.46, 0.14, "#6b7280", { m: 0.7, r: 0.35, seg: 32 }); flg.rotation.z = -Math.PI / 2; X.add(flg, X0 - 0.14, Y0, 0);
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.5, b = X.cyl(0.05, 0.05, 0.08, "#1f2937", { m: 0.6, seg: 6 }); b.rotation.z = -Math.PI / 2; X.add(b, X0, Y0 + Math.cos(a) * 0.36, Math.sin(a) * 0.36); }
  /* --- хоолой (vertex color — фон Мизесийн хүчдэл), төгсгөлийн хөшүүрэг, жин --- */
  const tg = new T.Group(); X.add(tg, X0, Y0, 0);
  const tubeM = keep(own(X, "#ffffff", { m: 0.3, r: 0.42, vc: true, side: true }));
  let tube = null, bp = null, vc = null, stA = null, ro = 0.2;
  const eg = new T.Group(); tg.add(eg);
  const collar = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 28), X.mat("#475569", { m: 0.6, r: 0.4 })); collar.rotation.z = -Math.PI / 2; eg.add(collar);
  const armG = new T.BoxGeometry(0.14, 0.14, 1); armG.translate(0, 0, 0.5);
  const arm = new T.Mesh(armG, X.mat("#334155", { m: 0.55, r: 0.4 })); eg.add(arm); X.tag(arm, "Хөшүүрэг: ачааны мөр a → мушгих момент T = P·a");
  const hg = new T.Group(); tg.add(hg);
  const hook = X.cyl(0.022, 0.022, 1.25, "#9ca3af", { m: 0.8, r: 0.3, seg: 10 }); hook.position.y = -1.25; hg.add(hook);
  const pan = X.cyl(0.3, 0.3, 0.04, "#475569", { m: 0.6, r: 0.4 }); pan.position.y = -1.29; hg.add(pan);
  const wIM = new T.InstancedMesh(new T.CylinderGeometry(0.29, 0.29, 1, 28), own(X, "#ffffff", { m: 0.7, r: 0.32 }), 10); hg.add(wIM);
  for (let i = 0; i < 10; i++) { m4.makeScale(0, 0, 0); wIM.setMatrixAt(i, m4); wIM.setColorAt(i, cc.setRGB(1, 1, 1)); } wIM.count = 0;   // instanceColor эхний зурагтаас өмнө
  X.tag(hg, "Жингийн өлгүүр (10 Н) ба 50 Н, 10 Н-ийн ангархай жингүүд — дарж 10 Н нэмнэ", () => { const v = clamp(num(P.P, 0) + 10, 0, 300); X.setParam("P", v); I.onParam("P"); });
  // розетк (муруй наалт, CanvasTexture) ба Ч4-ийн тензорезисторууд
  const rg = new T.Group(); tg.add(rg); const g4 = new T.Group(); tg.add(g4);
  const [rcv, rcx] = canvas(256, 256), rtex = ctex(rcv), rM = keep(new T.MeshStandardMaterial({ map: rtex, roughness: 0.5, side: T.DoubleSide }));
  const [gcv, gcx] = canvas(128, 128), gtex = ctex(gcv), gM = keep(new T.MeshStandardMaterial({ map: gtex, roughness: 0.5, side: T.DoubleSide }));
  gcx.fillStyle = "#c98f2e"; gcx.fillRect(0, 0, 128, 128); gcx.strokeStyle = "#5b3410"; gcx.lineWidth = 4; for (let k = -3; k <= 3; k++) { gcx.beginPath(); gcx.moveTo(64 + k * 12, 18); gcx.lineTo(64 + k * 12, 110); gcx.stroke(); } gtex.needsUpdate = true;
  const patch = (r, L, th0, m) => { const tl = L / r, geo = new T.CylinderGeometry(r, r, L, 10, 1, true, th0 - tl / 2, tl); geo.rotateZ(-Math.PI / 2); return new T.Mesh(geo, m); };
  function buildTube() {
    if (tube) { tg.remove(tube); tube.geometry.dispose(); } clearKids(rg); clearKids(g4);
    const tb = STUB[P.tube] || STUB["40x2"]; ro = tb[0] / 2 * K;
    const geo = new T.CylinderGeometry(ro, ro, LV, 48, 40, true); geo.rotateZ(-Math.PI / 2); geo.translate(LV / 2, 0, 0);
    const n = geo.attributes.position.count; vc = new Float32Array(n * 3); stA = new Float32Array(n);
    geo.setAttribute("color", new T.BufferAttribute(vc, 3).setUsage(T.DynamicDrawUsage)); geo.attributes.position.setUsage(T.DynamicDrawUsage); bp = Float32Array.from(geo.attributes.position.array);
    tube = new T.Mesh(geo, tubeM); tube.frustumCulled = false; tube.castShadow = true; tg.add(tube);
    X.tag(tube, `Хөндий гол Ø${tb[0]} × ${tb[1]} мм, L = ${SL} мм — өнгө: фон Мизесийн хүчдэл (самбарын шкалаар)`);
    collar.scale.set(ro + 0.05, 0.34, ro + 0.05);
    const top = P.loc !== "side", rp = patch(ro + 0.003, 0.26, top ? -Math.PI / 2 : 0, rM); rg.add(rp);
    X.tag(rp, "Тэгш өнцөгт розетк 0/45/90° (120 Ом, GF = 2.10): дарж сувгийг сонгоно", () => { sel = (sel + 1) % 4; drawRos(); dirty = true; });
    [-Math.PI / 2, Math.PI / 2].forEach((a) => { const q = patch(ro + 0.003, 0.14, a, gM); g4.add(q); });
    X.tag(g4, `Ч4-ийн тензорезисторууд (дээд ба доод утас, x = ${SX4} мм): тусгай гүүрийн холболт`);
    dirty = true;
  }
  function clearKids(g) { for (const c of g.children.slice()) { g.remove(c); c.geometry?.dispose?.(); } }
  function drawRos() {
    const c = rcx; c.fillStyle = "#c98f2e"; c.fillRect(0, 0, 256, 256); c.strokeStyle = "#7a4a10"; c.lineWidth = 4; c.strokeRect(4, 4, 248, 248);
    const grid = (cx, cy, ang, on, lab, lx, ly) => { c.save(); c.translate(cx, cy); c.rotate(ang); c.strokeStyle = on ? "#fde047" : "#4a2a08"; c.lineWidth = on ? 3.6 : 2.6;
      for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(k * 7, -36); c.lineTo(k * 7, 36); c.stroke(); } c.fillStyle = on ? "#fde047" : "#4a2a08"; c.fillRect(-26, 36, 52, 12); c.restore();
      c.save(); c.translate(lx, ly); c.rotate(-Math.PI / 2); txt(c, lab, 0, 0, { f: F(34, 900), c: on ? "#fef9c3" : "#1c1003", a: "center" }); c.restore(); };
    grid(70, 150, 0, sel === 0, "a", 70, 222); grid(128, 92, -Math.PI / 4, sel === 1, "b", 128, 22); grid(188, 150, Math.PI / 2, sel === 2, "c", 232, 150);
    rtex.needsUpdate = true;
  }
  // утаснууд ба өсгөгч
  const amp = X.device({ w: 2.5, h: 1.45, d: 1.3, color: "#1e293b", screen: { w: 2.2, h: 0.95, y: 0.86, px: 440, bg: "#03140c" }, label: "ТЕНЗО ӨСГӨГЧ · 4 СУВАГ", labelColor: "#94a3b8", labelY: 0.17 });
  X.add(amp.g, -1.4, 0, 2.2, -0.1); X.tag(amp.g, "Тензометрийн өсгөгч: 5 В тэжээл, GF тохиргоо 2.10 — дарж гүүрийг тэгшитгэнэ", () => I.onAction("bal"));
  ["#f59e0b", "#e11d48", "#2563eb", "#16a34a"].forEach((c, i) => X.wire([X0 + (i < 3 ? XG : X4), Y0 + 0.2, 0.03 * i], [-2.3 + i * 0.12, 1.1, 1.55], c, { sag: 0.9, r: 0.022 }));
  const bd = board(X, 6.2, 2.9, { y: 4.0, px: 1024 }); X.add(bd.g, 0.6, 0, -2.75); X.tag(bd.g, "Самбар: Морын тойрог ба гол хүчдэл (өсгөгчийн одоогийн заалтаар)");
  const lbl = X.label("", eg, { cls: "big" });
  function theory(Pn) {
    const m = SMAT[P.mat] || SMAT.al, tb = STUB[P.tube] || STUB["40x2"], s = secProps(tb[0], tb[1]), a = num(P.a, 200, 0, 300), b = SL - SXG, top = P.loc !== "side";
    const M = Pn * b, Tq = Pn * a, Gm = m.E / (2 * (1 + m.nu)), sx = top ? M * s.ro / s.I : 0, tT = Tq * s.ro / s.J, tV = top ? 0 : Pn * s.Q / (s.I * 2 * tb[1]), tau = tT + tV, hs = Math.hypot(sx / 2, tau);
    const M4 = Pn * (SL - SX4);   // Ч4-ийн тензорезисторууд x = SX4 (240 мм) огтлолд: M₄ = P·360
    return { m, s, D: tb[0], t: tb[1], a, b, M, M4, Tq, Gm, sx, tT, tV, tau, ex: sx / m.E, ey: -m.nu * sx / m.E, gm: tau / Gm, exTop: M4 * s.ro / s.I / m.E, gT: tT / Gm,
      s1: sx / 2 + hs, s2: sx / 2 - hs, thp: 0.5 * Math.atan2(2 * tau, sx) * R2D, vm: Math.sqrt(sx * sx + 3 * tau * tau), tr: 2 * hs };
  }
  const kap = (w) => w === "q2" ? RG / (RG + 2 * RL) : w === "q3" ? RG / (RG + RL) : 1;
  const ESH = -RG / (GFN * (RG + RSH)) * 1e6;   // шунтын онолын дүйцэх деформаци, µε
  // өсгөгчийн заалт (µε): ¼ гүүрийн шугаман бус байдал, утасны мэдрэмж бууралт, дулааны хуурамч деформаци, тэгийн шилжилт, шуугиан
  function readNow(th, noise, noShunt) {
    const m = th.m, dT = num(P.dT, 0) - dTb, w = P.wire, k = kap(w), out = [0, 0, 0, 0];
    for (let i = 0; i < 3; i++) {
      let e = epsAt(th.ex, th.ey, th.gm, i * 45 + U.mis);
      if (w === "q2") e += (m.a - STC) * dT + 2 * RL * ACU * dT / (GFN * RG); else if (w === "q3") e += (m.a - STC) * dT;
      const x = U.gf * e * k; out[i] = 4 * (x / 4 / (1 + x / 2)) / GFN * 1e6 + U.off[i];
    }
    if (shT > 0 && !noShunt) out[0] += ESH * k;
    const B = P.br4 === "ft" ? 2 * th.gT : P.br4 === "fp" ? 2 * (1 + m.nu) * th.exTop : 2 * th.exTop; out[3] = B * U.gf / GFN * 1e6 + U.off[3];
    for (let i = 0; i < 4; i++) { if (bal) out[i] -= bal[i]; if (noise) out[i] += 1.2 * RN.g(); }
    return out;
  }
  function weights() {
    const Pt = num(P.P, 0, 0, 300); hg.visible = Pt > 0; if (!hg.visible) return;
    let r = Pt - 10; const nb = clamp(Math.floor(r / 50 + 1e-9), 0, 5); r -= nb * 50; const ns = clamp(Math.round(r / 10), 0, 4); let y = -1.25, i = 0;
    for (let k = 0; k < nb; k++, i++) { m4.makeScale(1, 0.15, 1); m4.setPosition(0, y + 0.075, 0); wIM.setMatrixAt(i, m4); wIM.setColorAt(i, cc.copy(X.col("#8b949e"))); y += 0.155; }
    for (let k = 0; k < ns; k++, i++) { m4.makeScale(0.8, 0.045, 0.8); m4.setPosition(0, y + 0.0225, 0); wIM.setMatrixAt(i, m4); wIM.setColorAt(i, cc.copy(X.col("#c9a24a"))); y += 0.05; }
    wIM.count = i; wIM.instanceMatrix.needsUpdate = true; if (wIM.instanceColor) wIM.instanceColor.needsUpdate = true;
  }
  // хоолойн хэв гажилт (томруулсан) ба гадаргуун фон Мизесийн өнгө: σ_x = M(x)·r·cos φ/I, τ = T·r/J + V·r²·sin φ/I (нимгэн хана)
  function deform(th) {
    if (!tube) return;
    const kd = num(P.kd, 15, 1, 40), EI = th.m.E * th.s.I, GJ = th.Gm * th.s.J, Pn = Pc, Tq = Pn * th.a, r0 = th.s.ro, I_ = th.s.I, J_ = th.s.J, pos = tube.geometry.attributes.position.array, n = stA.length, o = [0, 0, 0];
    let mx = 0;
    for (let i = 0; i < n; i++) {
      const x = bp[i * 3], y = bp[i * 3 + 1], z = bp[i * 3 + 2], xm = x / K, ph = Math.atan2(z, y), sx = Pn * (SL - xm) * r0 * Math.cos(ph) / I_, tau = Tq * r0 / J_ + Pn * r0 * r0 * Math.sin(ph) / I_, vm = Math.sqrt(sx * sx + 3 * tau * tau);
      stA[i] = vm; if (vm > mx) mx = vm;
      const ps = Tq * xm / GJ * kd, v = Pn * xm * xm * (3 * SL - xm) / (6 * EI) * kd * K, c = Math.cos(ps), s = Math.sin(ps);
      pos[i * 3 + 1] = y * c - z * s - v; pos[i * 3 + 2] = y * s + z * c;
    }
    sref = Math.max(5, mx);
    for (let i = 0; i < n; i++) { heatS(stA[i] / sref, o); vc[i * 3] = o[0] * o[0]; vc[i * 3 + 1] = o[1] * o[1]; vc[i * 3 + 2] = o[2] * o[2]; }
    tube.geometry.attributes.position.needsUpdate = true; tube.geometry.attributes.color.needsUpdate = true; tube.geometry.computeVertexNormals();
    const vAt = (xm) => Pn * xm * xm * (3 * SL - xm) / (6 * EI) * kd * K, pAt = (xm) => Tq * xm / GJ * kd, aL = th.a * K, pt = pAt(SL), vt = vAt(SL);
    eg.position.set(LV, -vt, 0); eg.rotation.set(pt, 0, -Pn * SL * SL / (2 * EI) * kd); arm.scale.z = Math.max(0.05, aL);
    hg.position.set(LV, -vt - aL * Math.sin(pt), aL * Math.cos(pt));
    rg.position.set(XG, -vAt(SXG), 0); rg.rotation.x = pAt(SXG); g4.position.set(X4, -vAt(SX4), 0); g4.rotation.x = pAt(SX4);
  }
  const chName = () => ["a 0°", "b 45°", "c 90°", "Ч4 " + (P.br4 === "ft" ? "±45°" : P.br4 === "fp" ? "Пуас." : "½ Г")];
  function drawAmp(r) {
    const nm = chName(), w = (WIR.find((q) => q[0] === P.wire) || WIR[1])[1];
    amp.scr.set((c, W) => {
      txt(c, (bal ? "ТЭГШИТГЭСЭН" : "ТЭГШИТГЭЭГҮЙ") + (shT > 0 ? " · ШУНТ" : ""), 12, 18, { f: F(17, 800), c: bal ? "#7dffb2" : "#fca5a5" }); txt(c, w.split(":")[0], W - 12, 18, { f: F(16, 700), c: "#93c5fd", a: "right" });
      for (let i = 0; i < 4; i++) { const y = 54 + i * 35; if (i === sel) { c.fillStyle = "#0f3d2a"; c.fillRect(6, y - 16, W - 12, 32); } txt(c, nm[i], 14, y, { f: FM(19, 700), c: i === sel ? "#fde047" : "#94a3b8" }); txt(c, `${sg(r[i])} µε`, W - 14, y, { f: FM(25, 800), c: "#7dffb2", a: "right" }); }
    });
  }
  function drawBoard(r, th) {
    const m = th.m, R = rosette(r[0], r[1], r[2], m), str = P.mohr === "s";
    bd.scr.set((c, W, H) => {
      txt(c, str ? "Морын тойрог — хүчдэл, МПа (σ₃ = 0)" : "Морын тойрог — деформаци, µε", 20, 26, { f: F(25, 800) });
      let circ, pts;
      if (str) { circ = [[(R.s1 + R.s2) / 2, (R.s1 - R.s2) / 2, "#2563eb"], [R.s1 / 2, Math.abs(R.s1) / 2, "#94a3b8"], [R.s2 / 2, Math.abs(R.s2) / 2, "#94a3b8"]]; pts = [["X", R.sx, R.tau, "#e11d48"], ["Y", R.sy, -R.tau, "#e11d48"], ["σ₁", R.s1, 0, "#16a34a"], ["σ₂", R.s2, 0, "#16a34a"]]; }
      else { circ = [[R.C, R.R, "#2563eb"]]; pts = [["A", r[0], R.g / 2, "#e11d48"], ["C", r[2], -R.g / 2, "#e11d48"], ["ε₁", R.e1, 0, "#16a34a"], ["ε₂", R.e2, 0, "#16a34a"]]; }
      const lo = Math.min(0, ...circ.map((q) => q[0] - q[1])), hi = Math.max(0, ...circ.map((q) => q[0] + q[1])), span = Math.max(hi - lo, str ? 4 : 40) * 1.18, mid = (hi + lo) / 2;
      const px = 40, py = 52, pw = 540, ph = H - 74, s = Math.min(pw / span, ph / (span * 0.98)), cx0 = px + pw / 2, cy0 = py + ph / 2, sx = (v) => cx0 + (v - mid) * s, sy = (v) => cy0 - v * s;
      c.fillStyle = "#f8fafc"; c.fillRect(px, py, pw, ph); c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(px, py, pw, ph);
      c.save(); c.beginPath(); c.rect(px, py, pw, ph); c.clip();
      for (const v of ticks(mid - pw / 2 / s, mid + pw / 2 / s, 6)) { c.strokeStyle = "#e2e8f0"; c.beginPath(); c.moveTo(sx(v), py); c.lineTo(sx(v), py + ph); c.stroke(); txt(c, String(v), sx(v), py + ph - 12, { f: F(16, 600), c: "#64748b", a: "center" }); }
      c.strokeStyle = "#334155"; c.lineWidth = 2; c.beginPath(); c.moveTo(px, cy0); c.lineTo(px + pw, cy0); c.moveTo(sx(0), py); c.lineTo(sx(0), py + ph); c.stroke();
      circ.forEach(([cx, rad, col], i) => { c.strokeStyle = col; c.lineWidth = i ? 2 : 3.5; c.setLineDash(i ? [8, 6] : []); c.beginPath(); c.arc(sx(cx), cy0, Math.max(0.5, rad * s), 0, TAU); c.stroke(); c.setLineDash([]); });
      c.strokeStyle = "#e11d48"; c.lineWidth = 2; c.beginPath(); c.moveTo(sx(pts[0][1]), sy(pts[0][2])); c.lineTo(sx(pts[1][1]), sy(pts[1][2])); c.stroke();
      const cxm = str ? (R.s1 + R.s2) / 2 : R.C, a2 = Math.atan2(pts[0][2], pts[0][1] - cxm); c.strokeStyle = "#7c3aed"; c.lineWidth = 2.5; c.beginPath(); c.arc(sx(cxm), cy0, 34, -a2, 0, a2 < 0); c.stroke();
      txt(c, `2θ_p = ${nf(2 * R.th, 1)}°`, sx(cxm) + 40, cy0 - 18, { f: F(17, 700), c: "#7c3aed", halo: "#f8fafc" });
      pts.forEach(([n, x, y, col]) => { c.fillStyle = col; c.beginPath(); c.arc(sx(x), sy(y), 7, 0, TAU); c.fill(); txt(c, n, sx(x) + 9, sy(y) - 14, { f: F(19, 800), c: col, halo: "#f8fafc" }); });
      c.restore();
      txt(c, str ? "σ →" : "ε →", px + pw - 6, cy0 + 16, { f: F(17, 700), c: "#334155", a: "right" }); txt(c, str ? "τ" : "γ/2", sx(0) + 8, py + 14, { f: F(17, 700), c: "#334155" });
      const x2 = 610, rows = [["ε_a / ε_b / ε_c", `${Math.round(r[0])} / ${Math.round(r[1])} / ${Math.round(r[2])} µε`], ["ε₁ / ε₂", `${Math.round(R.e1)} / ${Math.round(R.e2)} µε`], ["γ_xy = 2ε_b − ε_a − ε_c", `${Math.round(R.g)} µε`], ["θ_p (a-гаас, цагийн эсрэг)", `${nf(R.th, 1)}°`],
        ["σ₁ / σ₂", `${nf(R.s1, 1)} / ${nf(R.s2, 1)} МПа`], ["σ_vm / σ_Tresca", `${nf(R.vm, 1)} / ${nf(R.tr, 1)} МПа`], ["n = σ_y/σ_vm", R.vm > 0.5 ? nf(m.sy / R.vm, 2) : "—"]];
      rows.forEach(([a, b], i) => { const y = 66 + i * 50; txt(c, a, x2, y, { f: F(18, 600), c: "#475569" }); txt(c, b, x2, y + 22, { f: FM(21, 800), c: "#0f172a" }); });
      const gy = H - 44; for (let i = 0; i < 160; i++) { c.fillStyle = heatCss(i / 159); c.fillRect(x2 + i * 2.4, gy, 2.6, 18); }
      txt(c, `Хоолой: σ_vm 0 … ${nf(sref, 0)} МПа`, x2, gy - 16, { f: F(16, 700), c: "#334155" });
    });
  }
  function plotM() {
    const D = meas.filter((q) => q.key === cfgKey());
    ["ea", "eb", "ec", "e4"].forEach((k, i) => X.plotSet(i, D.map((q) => [q.P, q[k]])));
  }
  function record() {
    if (shT > 0) { X.note("Шунт залгаатай байна — калибровк дуусахыг хүлээгээд бүртгэнэ үү (шунтын заалт ачааны хэмжилтийг гажуудуулна)", true); return; }
    const th = theory(Pc), r = readNow(th, true).map((v) => Math.round(v)), R = rosette(r[0], r[1], r[2], th.m);
    const q = { key: cfgKey(), P: Math.round(Pc), a: th.a, ea: r[0], eb: r[1], ec: r[2], e4: r[3], dT: num(P.dT, 0) - dTb, w: P.wire, bal: !!bal };
    meas.push(q); if (meas.length > 80) meas.shift();
    X.row([q.P, q.a, r[0], r[1], r[2], r[3], Math.round(R.e1), Math.round(R.e2), +R.th.toFixed(1), +R.s1.toFixed(1), +R.s2.toFixed(1), +R.vm.toFixed(1)]);
    plotM(); X.step(2); if (Pc > 20) X.step(3);
    if (new Set(meas.map((z) => z.w)).size > 1 || meas.some((z) => Math.abs(z.dT) > 0.4)) X.step(5);
  }
  function balance() {
    const th = theory(Pc); dTb = num(P.dT, 0); bal = null; bal = readNow(th, false, true); balP = Pc; X.step(0);
    X.note(Pc > 5 ? `Гүүр ${nf(Pc, 0)} Н ачаатай үед тэгшитгэгдлээ — тэг шилжинэ!` : "Гүүр тэгшитгэгдлээ (ачаагүй үед)", Pc > 5); dirty = true;
  }
  function shunt() {
    const th = theory(Pc), a0 = readNow(th, false, true)[0]; shT = 2.5; const a1 = readNow(th, false)[0], d = a1 - a0, k = Math.abs(d) > 1 ? ESH / d : 1;
    cf = { w: P.wire, k }; X.step(1); dirty = true;
    X.result(`<b>Алсын шунт калибровк</b> (R<sub>s</sub> = 59.88 кОм тензорезисторын хөлд): онолын дүйцэх деформаци ε<sub>sh</sub> = −R<sub>g</sub>/(GF·(R<sub>g</sub> + R<sub>s</sub>)) = ${nf(ESH, 1)} µε; заалтын өөрчлөлт ${nf(d, 1)} µε → засварын коэффициент k = ${k.toFixed(4)}` +
      (P.wire === "q2" ? ` (2 утастай: утасны 2R<sub>L</sub> = ${2 * RL} Ом мэдрэмжийг ${nf((1 - kap("q2")) * 100, 2)} % бууруулж байна).` : P.wire === "q3" ? " (3 утастай: утасны нөлөө бага)." : ".") + " Цаашдын тооцоонд k-г үржүүлнэ.");
  }
  function evaluate() {
    const key = cfgKey(), D = meas.filter((q) => q.key === key); if (D.length < 3) { X.note("Нэг тохиргоонд дор хаяж 3 ачааны шат бүртгэнэ үү", true); return; }
    const Ps = D.map((q) => q.P), Pr = Math.max(...Ps); if (Pr - Math.min(...Ps) < 80) { X.note("Ачааны муж хэт бага — жишээ нь 0 → 250 Н хүртэл шатлана уу", true); return; }
    const f = ["ea", "eb", "ec", "e4"].map((k) => X.linfit(D.map((q) => [q.P, q[k]]))); if (f.some((v) => !v)) { X.note("Тохируулга хийх боломжгүй — ачааг өөрчилж бүртгэнэ үү", true); return; }
    const th = theory(Pr), m = th.m, k = cf && cf.w === P.wire ? cf.k : 1, e = f.map((v) => v.a * Pr * k), R = rosette(e[0], e[1], e[2], m);
    let q4n, q4e, q4t; if (P.br4 === "ft") { q4n = "T (Ч4 мушгиа), Н·м"; q4e = e[3] / k / 2 * 1e-6 * th.Gm * th.s.J / th.s.ro / 1000; q4t = th.Tq / 1000; }
    else { const B = P.br4 === "fp" ? 2 * (1 + m.nu) : 2; q4n = `M₄ (Ч4, x = ${SX4} мм, B = ${nf(B, 2)}), Н·м`; q4e = e[3] / k / B * 1e-6 * m.E * th.s.I / th.s.ro / 1000; q4t = th.M4 / 1000; }
    const er = (a, b) => Math.abs(b) > 1e-3 ? (a - b) / Math.abs(b) * 100 : NaN;
    const L_ = [["σ_x (Mc/I)", R.sx, th.sx], [P.loc === "side" ? "τ_xy (Tr/J + VQ/It)" : "τ_xy (Tr/J)", R.tau, th.tau], ["σ₁", R.s1, th.s1], ["σ₂", R.s2, th.s2], ["θ_p, °", R.th, th.thp], ["σ_vm", R.vm, th.vm], ["σ_Tresca", R.tr, th.tr], [q4n, q4e, q4t]];
    let sc = 100; const bad = [], eV = Math.abs(er(R.vm, th.vm)); if (eV > 3) sc -= Math.min(30, (eV - 3) * 4);
    if (!bal) { sc -= 10; bad.push("гүүрийг тэгшитгээгүй (налалтаар тооцсон тул тэгийн шилжилт хасагдсан ч заалт буруу харагдана)"); } else if (balP > 5) { sc -= 6; bad.push(`гүүрийг ${nf(balP, 0)} Н ачаатай үед тэгшитгэсэн`); }
    if (P.wire === "q2" && !(cf && cf.w === "q2")) { sc -= 6; bad.push("2 утастай ¼ гүүрт шунт калибровк хийгээгүй (утасны эсэргүүцлээр мэдрэмж ≈ 1 % буурна)"); }
    const dts = D.map((q) => q.dT); if (Math.max(...dts) - Math.min(...dts) > 0.4 && P.wire !== "qd") { sc -= 14; bad.push("хэмжилтийн явцад температур өөрчлөгдсөн, нөхөлтгүй холболт — дулааны хуурамч деформаци налалтыг гажуудуулав"); }
    const sig = f.slice(0, 3).filter((v) => Math.abs(v.a) * Pr > 30), r2 = sig.length ? Math.min(...sig.map((v) => v.r2)) : 1;
    // ≈ 0 деформацитай (цэвэр шилжилт) сувгийн R² нь зөвхөн шуугиан тул тооцохгүй
    if (r2 < 0.995) { sc -= 6; bad.push(`шугаман байдал муу (R² = ${r2.toFixed(4)})`); }
    sc = clamp(Math.round(sc), 0, 100); X.step(3); X.step(4);
    X.result(`<b>Үр дүн (P = ${Pr} Н, a = ${th.a} мм, ${esc(m.n)}, Ø${th.D}×${th.t}):</b> налалт dε/dP = ${f.slice(0, 3).map((v) => nf(v.a * k, 3)).join(" / ")} µε/Н (R² ≥ ${r2.toFixed(4)})` + (k !== 1 ? `, шунтын засвар k = ${k.toFixed(4)}` : "") + "." +
      tbl(["Хэмжигдэхүүн", "Туршилт", "Онол", "Зөрүү"], L_.map(([n, a, b]) => [esc(n), nf(a, 2), nf(b, 2), Number.isFinite(er(a, b)) ? nf(er(a, b), 1) + " %" : "—"])) +
      `Нөөцийн коэффициент: фон Мизес n = σ<sub>y</sub>/σ<sub>vm</sub> = <b>${R.vm > 0.1 ? nf(m.sy / R.vm, 2) : "—"}</b>, Треска n = ${R.tr > 0.1 ? nf(m.sy / R.tr, 2) : "—"} (σ<sub>y</sub> = ${m.sy} МПа). ` +
      `Зөрүүний эх үүсвэр: розеткийн тэнхлэгийн хазайлт (±1–2°), GF-ийн хүлцэл (±0.5 %), хөндлөн мэдрэмж, хананы зузааны хазайлт. ` + (bad.length ? `<b>Анхаар:</b> ${esc(bad.join("; "))}. ` : "") + `<b>Оноо: ${sc}/100.</b>`);
  }
  const I = {
    title: "Материалын эсэргүүцэл: тензорозетк, Морын тойрог, хослосон гулзайлт ба мушгиа",
    goal: "Консоль хөндий голд хөшүүргээр ачаа өгч <b>гулзайлт + мушгиа</b> зэрэг үйлчлүүлэн, 0/45/90° <b>тэгш өнцөгт розеткийн</b> деформацийг Уитстоны гүүрээр хэмжих; гол деформаци, гол хүчдэл, тэдгээрийн чиглэлийг тооцож <b>Морын тойрог</b> байгуулах; <b>σ = Mc/I</b>, <b>τ = Tr/J</b> онолтой тулгаж <b>фон Мизес</b>, <b>Треска</b>-гийн шалгуураар нөөцийн коэффициентийг үнэлэх; гүүрийн холболт (¼, ½, бүтэн) ба температурын нөхөлтийн нөлөөг судлах.",
    kit: ["Нимгэн хананы хөндий гол (Al 6061-T6 / S355 / CuZn37), L = 600 мм, фланцтай тулгуур", "Хөшүүрэг a = 0–300 мм, өлгүүр 10 Н, ангархай жин 50 Н × 5, 10 Н × 4", "Тэгш өнцөгт розетк 0/45/90°, 120 Ом, GF = 2.10, STC 11", "Ч4: дээд/доод 0°, ±45° тензорезисторууд, дамми хавтан", "4 сувгийн тензо өсгөгч (5 В), шунт 59.88 кОм", "Утас 2 ба 3 судалтай (R_L = 0.6 Ом/судал)"],
    theory: "<p><b>Ачаалал:</b> розетк (x = 150 мм) дээр M = P·b (b = 450 мм), Ч4-ийн огтлолд (x = 240 мм) M₄ = P·360 мм, T = P·a, V = P. Дээд утсанд σ<sub>x</sub> = M·c/I, τ = T·r/J; саармаг тэнхлэг дээр σ<sub>x</sub> = 0, τ = T·r/J + V·Q/(I·2t). Хөндий дугуй огтлол: I = π(D⁴ − d⁴)/64, J = 2I, Q = (D³ − d³)/12.</p>" +
      "<p><b>Розетк (0/45/90°):</b> ε(θ) = (ε<sub>x</sub> + ε<sub>y</sub>)/2 + (ε<sub>x</sub> − ε<sub>y</sub>)/2·cos2θ + γ<sub>xy</sub>/2·sin2θ ⇒ γ<sub>xy</sub> = 2ε<sub>b</sub> − ε<sub>a</sub> − ε<sub>c</sub>; ε<sub>1,2</sub> = (ε<sub>a</sub> + ε<sub>c</sub>)/2 ± √[((ε<sub>a</sub> − ε<sub>c</sub>)/2)² + (γ/2)²]; tan 2θ<sub>p</sub> = γ<sub>xy</sub>/(ε<sub>a</sub> − ε<sub>c</sub>). Хавтгай хүчдэл: σ<sub>1,2</sub> = E/(1 − ν²)·(ε<sub>1,2</sub> + ν·ε<sub>2,1</sub>).</p>" +
      "<p><b>Шалгуур:</b> σ<sub>vm</sub> = √(σ₁² − σ₁σ₂ + σ₂²) = √(σ² + 3τ²); Треска σ<sub>Tr</sub> = σ₁ − σ₂ = √(σ² + 4τ²) (σ₃ = 0); n = σ<sub>y</sub>/σ<sub>экв</sub>.</p>" +
      "<p><b>Уитстоны гүүр:</b> V<sub>o</sub>/V<sub>ex</sub> = (GF/4)·(ε₁ − ε₂ + ε₃ − ε₄); ¼ гүүр: (GF·ε/4)/(1 + GF·ε/2) — шугаман бус. 2 утастай ¼ гүүрт утасны 2R<sub>L</sub> мэдрэмжийг R<sub>g</sub>/(R<sub>g</sub> + 2R<sub>L</sub>) дахин бууруулж, утасны температур ΔT нь 2R<sub>L</sub>·α<sub>Cu</sub>·ΔT/(GF·R<sub>g</sub>) хуурамч деформаци өгнө; 3 утастай холболт үүнийг хөрш мөрөнд шилжүүлж арилгана. Наалтын тааруулалт (STC 11) материалын α-тай зөрөхөд (α<sub>s</sub> − α<sub>STC</sub>)·ΔT хуурамч деформаци үүснэ; ижил материалын дамми тензорезистор хөрш мөрөнд нөхнө. Ч4: ½ гулзайлтын (дээд + доод 0°) B = 2, бүтэн ±45° мушгиралтын ε<sub>зааx</sub> = 2γ (гулзайлт, температур хасагдана), бүтэн Пуассоны B = 2(1 + ν).</p>" +
      "<p><b>Шунт калибровк:</b> ε<sub>sh</sub> = −R<sub>g</sub>/(GF·(R<sub>g</sub> + R<sub>s</sub>)); тензорезисторын хөлд залгавал утасны мэдрэмжийн бууралтыг илрүүлнэ. Стандарт ба практик: ASTM E251 (тензорезисторын шинж), ASTM E1237 (наалт), VDI/VDE 2635.</p>",
    safety: "Жинг өлгүүрт аажим, цохилтгүй тавина; өлгүүрийн доор хөл, гар оруулахгүй; ачааг σ<sub>vm</sub> &lt; 0.5·σ<sub>y</sub> хүрээнд хязгаарлана; өсгөгчийг тэжээлд залгахаас өмнө утаслалыг шалгаж, тензорезисторын утсыг татахгүй (наалт ховхорно); хэмжилтийн өмнө 10–15 мин халаалт (warm-up) хийж тэгийг дахин шалгана.",
    steps: ["Ачаагүй үед гүүрийг тэгшитгэнэ", "Шунтаар өсгөгчийн калибровкийг шалгана", "Ачааг 0 → 250 Н шатлан ε_a, ε_b, ε_c, Ч4-ийг бүртгэнэ", "Гол деформаци, хүчдэл, θ_p, Морын тойргийг тооцно", "Mc/I, Tr/J-тэй тулгаж фон Мизес, Трескийн нөөцийг үнэлнэ", "Гүүрийн холболт ба ΔT-ийн нөлөөг харьцуулна"],
    params: [
      { k: "mat", n: "Материал", opts: Object.entries(SMAT).map(([k, m]) => [k, `${m.n}: E = ${m.E / 1000} ГПа, ν = ${m.nu}`]), v: "al" },
      { k: "tube", n: "Хоолой D × t", opts: Object.keys(STUB).map((k) => [k, `Ø${STUB[k][0]} × ${STUB[k][1]} мм`]), v: "40x2" },
      { k: "loc", n: "Розеткийн байрлал", opts: [["top", "Дээд утас (σ + τ_T)"], ["side", "Хажуу, саармаг тэнхлэг (τ_T + τ_V)"]], v: "top" },
      { k: "P", n: "Ачаа P (өлгүүр + жин)", u: "Н", min: 0, max: 300, step: 10, v: 0 },
      { k: "a", n: "Хөшүүргийн мөр a", u: "мм", min: 0, max: 300, step: 25, v: 200 },
      { k: "wire", n: "Розеткийн гүүрийн холболт", opts: WIR, v: "q3" },
      { k: "br4", n: "Ч4 тусгай гүүр", opts: Object.entries(BR4).map(([k, v]) => [k, v[0]]), v: "hb" },
      { k: "dT", n: "Орчны температурын өөрчлөлт ΔT", u: "K", min: -5, max: 15, step: 0.5, v: 0 },
      { k: "mohr", n: "Морын тойрог", opts: [["e", "Деформаци (ε, γ/2)"], ["s", "Хүчдэл (σ, τ), гурван тойрог"]], v: "e" },
      { k: "kd", n: "Хэв гажилтын томруулалт", u: "×", min: 1, max: 40, step: 1, v: 15 },
    ],
    actions: [{ k: "bal", n: "Гүүр тэгшитгэх (тэг)", icon: "check" }, { k: "shunt", n: "Шунт калибровк", icon: "bolt" }, { k: "rec", n: "Заалт бүртгэх", icon: "rec", pri: true }, { k: "eval", n: "Тооцоолж онолтой тулгах", icon: "board" }, { k: "clr", n: "Бүртгэл цэвэрлэх", icon: "reset" }],
    chart: { x: "Ачаа P, Н", y: "Заалт, µε", type: "both", series: [{ n: "ε_a", c: "#e11d48" }, { n: "ε_b", c: "#f59e0b" }, { n: "ε_c", c: "#2563eb" }, { n: "Ч4", c: "#16a34a" }] },
    cols: ["P, Н", "a, мм", "ε_a, µε", "ε_b, µε", "ε_c, µε", "Ч4, µε", "ε₁, µε", "ε₂, µε", "θ_p, °", "σ₁, МПа", "σ₂, МПа", "σ_vm, МПа"],
    view: { pos: [0.6, 6.8, 12.6], target: [-0.4, 3.2, 0] },
    reset() { seed = newSeed(); R1 = rng(seed); RN = rng(seed ^ 0x2c1b3c6d); draw(); Pc = num(P.P, 0); bal = null; balP = 0; dTb = 0; meas = []; shT = 0; cf = null; sel = 0; buildTube(); drawRos(); weights(); X.plotClear(); X.result(null); dirty = true; },
    onParam(k) {
      if (k === "tube" || k === "loc") buildTube();
      if (k === "P") weights();
      if (k === "wire" && cf && cf.w !== P.wire) X.note("Холболт өөрчлөгдлөө — шунт калибровк ба тэгшитгэлийг дахин хийнэ");
      if (k === "mat" || k === "tube" || k === "loc" || k === "a" || k === "wire" || k === "br4") plotM();
      dirty = true;
    },
    onAction(k) {
      if (k === "bal") balance(); else if (k === "shunt") shunt(); else if (k === "rec") record(); else if (k === "eval") evaluate();
      else if (k === "clr") { meas = []; X.clearRows(); X.plotClear(); X.result(null); }
    },
    tick(dt) {
      dt = Math.min(dt, 0.05);   // кадрын алхмын хязгаар (таб буцаж ирэх үед үсрэхгүй)
      const tgt = num(P.P, 0, 0, 300); if (Math.abs(tgt - Pc) > 0.01) { Pc += clamp(tgt - Pc, -150 * dt, 150 * dt); dirty = true; }
      if (shT > 0) { shT -= dt; if (shT <= 0) dirty = true; }
      const dg = dirty && gD(dt), rg = gR(dt); if (!dg && !rg) return;   // онолыг зөвхөн шаардлагатай кадрт (≤ 12 Гц) бодно
      const th = theory(Pc);
      if (dg) { deform(th); dirty = false; const k = cfgKey(); if (k !== lastKey) { lastKey = k; plotM(); } }
      if (rg) { lastR = readNow(th, true); drawAmp(lastR); drawBoard(lastR, th); setL(lbl, `P = ${nf(Pc, 0)} Н · M = ${nf(th.M / 1000, 1)} Н·м · T = ${nf(th.Tq / 1000, 1)} Н·м`); }
    },
    read() {
      const th = theory(Pc), r = lastR;
      return [["Ачаа P", nf(Pc, 0), "Н"], ["M = P·b", nf(th.M / 1000, 1), "Н·м"], ["T = P·a", nf(th.Tq / 1000, 1), "Н·м"], ["ε_a / ε_b / ε_c", r.slice(0, 3).map((v) => Math.round(v)).join(" / "), "µε"], ["Ч4", String(Math.round(r[3])), "µε"],
        ["ΔT (тэгшитгэснээс хойш)", nf(num(P.dT, 0) - dTb, 1), "K"], ["Гүүр", bal ? "тэгшитгэсэн" : "тэгшитгээгүй", ""], ["Бүртгэл (энэ тохиргоо)", String(meas.filter((q) => q.key === cfgKey()).length), ""]];
    },
    busy: () => Math.abs(num(P.P, 0) - Pc) > 0.5,
    snap: () => ({ seed, meas: meas.slice(-40), bal, balP, dTb, cf, Pc }),
    load(s) {
      if (!s) return; seed = num(s.seed, seed) >>> 0; R1 = rng(seed); RN = rng(seed ^ 0x2c1b3c6d); draw();
      meas = Array.isArray(s.meas) ? s.meas.filter((q) => q && typeof q.key === "string").slice(-40) : []; bal = Array.isArray(s.bal) && s.bal.length === 4 ? s.bal.map((v) => num(v, 0)) : null;
      balP = num(s.balP, 0, 0, 300); dTb = num(s.dTb, 0, -10, 20); cf = s.cf && typeof s.cf.w === "string" ? { w: s.cf.w, k: num(s.cf.k, 1, 0.9, 1.1) } : null; Pc = num(s.Pc, num(P.P, 0), 0, 300);
      buildTube(); drawRos(); weights(); plotM(); dirty = true;
    },
    dispose() { tubeM.dispose(); rM.dispose(); gM.dispose(); rtex.dispose(); gtex.dispose(); tube?.geometry.dispose(); armG.dispose(); },
  };
  shadow(post); shadow(eg);
  return I;
};

/* ======================= train — гаригийн дамжуулга, Гукийн кардан, роликтой гинж ======================= */
const AL20 = 20 * D2R, invf = (a) => Math.tan(a) - a;
// gearPts(m, z, internal) — эвольвент шүдний контур (мм). Гадна араа: шүдний төв 2πk/z; дотор араа: завсрын төв 2πk/z (завсар нь гадна шүдний хэлбэртэй)
function gearPts(m, z, internal, ns = 4) {
  const r = m * z / 2, rb = r * Math.cos(AL20), ra = internal ? r - m : r + m, rf = internal ? r + 1.25 * m : r - 1.25 * m, o = [];
  const half = (rho) => Math.PI / (2 * z) + invf(AL20) - invf(Math.acos(clamp(rb / Math.max(rho, rb), -1, 1)));
  const lo = internal ? ra : Math.max(rf, rb), hi = internal ? rf : ra, pt = (rho, a) => o.push([rho * Math.cos(a), rho * Math.sin(a)]);
  for (let k = 0; k < z; k++) {
    const gk = TAU * k / z; pt(internal ? ra : rf, gk - Math.PI / z); if (!internal && rf < rb) pt(rf, gk - half(rb));
    for (let j = 0; j <= ns; j++) { const rho = lerp(lo, hi, j / ns); pt(rho, gk - half(rho)); }
    for (let j = ns; j >= 0; j--) { const rho = lerp(lo, hi, j / ns); pt(rho, gk + half(rho)); }
    if (!internal && rf < rb) pt(rf, gk + half(rb));
  }
  return o;
}
// sprPts(p, z, d1) — ISO 606 одны хялбаршуулсан профиль (мм): ролик суух хагас тойрог (r = 0.505·d1) ба шүдний орой
function sprPts(p, z, d1) {
  const R = p / (2 * Math.sin(Math.PI / z)), rs = 0.505 * d1 + 0.05, Ra = R + 0.5 * (1.25 * p - d1), o = [];
  for (let k = 0; k < z; k++) {
    const g = TAU * k / z, cx = R * Math.cos(g), cy = R * Math.sin(g);
    for (let j = 0; j <= 6; j++) { const a = g - Math.PI / 2 - Math.PI * j / 6; o.push([cx + rs * Math.cos(a), cy + rs * Math.sin(a)]); }
    const tg = g + Math.PI / z; o.push([Ra * Math.cos(tg - 0.012), Ra * Math.sin(tg - 0.012)], [Ra * Math.cos(tg + 0.012), Ra * Math.sin(tg + 0.012)]);
  }
  return o;
}
function extrudePts(pts, depth, sc, holes = []) {
  const sh = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
  for (const h of holes) { const p = new T.Path(); if (Array.isArray(h)) { p.moveTo(h[0][0], h[0][1]); for (let i = 1; i < h.length; i++) p.lineTo(h[i][0], h[i][1]); } else p.absarc(0, 0, h, 0, TAU, true); sh.holes.push(p); }
  const g = new T.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -depth / 2); g.scale(sc, sc, sc); return g;
}
// 3D векторын туслахууд (санах ой авахгүй: үр дүнг o-д бичнэ)
const set3 = (o, x, y, z) => { o[0] = x; o[1] = y; o[2] = z; return o; };
const cr3o = (a, b, o) => set3(o, a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]);
const nrm3 = (o) => { const l = Math.hypot(o[0], o[1], o[2]) || 1; o[0] /= l; o[1] /= l; o[2] /= l; return o; };
const dt3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const rotVo = (v, k, a, o) => { const c = Math.cos(a), sn = Math.sin(a), d = dt3(k, v) * (1 - c), kx = k[1] * v[2] - k[2] * v[1], ky = k[2] * v[0] - k[0] * v[2], kz = k[0] * v[1] - k[1] * v[0]; return set3(o, v[0] * c + kx * sn + k[0] * d, v[1] * c + ky * sn + k[1] * d, v[2] * c + kz * sn + k[2] * d); };
// Гукийн үе(үд)-ийн вектор кинематик: оролтын сэрээний тэнхлэг a1 → загалмайн хоёр мөр ⟂ → гаралтын сэрээ. Тэнхлэгүүд xz хавтгайд.
// Үр дүн — нэг хуваалцсан HK объект (дараагийн дуудлага дарж бичнэ; кадр бүрд массив үүсгэхгүй)
const HK = { a1: [0, 0, 0], e2: [0, 0, 0], a2: [0, 0, 0], w2: [0, 0, 0], b2v: [0, 0, 0], e3: [0, 0, 0], a3: [0, 0, 0], w3: [0, 0, 0], tmp: [0, 0, 0], p2: 0, p3: 0, out: 0 };
function hookeK(t1, b1, b2, ph, dbl) {
  const H = HK; set3(H.a1, 0, Math.cos(t1), Math.sin(t1)); set3(H.e2, Math.cos(b1), 0, -Math.sin(b1)); nrm3(cr3o(H.e2, H.a1, H.a2)); set3(H.w2, -H.e2[2], 0, H.e2[0]);
  H.p2 = Math.atan2(dt3(H.a2, H.w2), H.a2[1]);
  if (!dbl) { H.out = H.p2 - Math.PI / 2; return H; }
  rotVo(H.a2, H.e2, ph, H.b2v); set3(H.e3, Math.cos(b1 - b2), 0, -Math.sin(b1 - b2)); nrm3(cr3o(H.e3, H.b2v, H.a3)); set3(H.w3, -H.e3[2], 0, H.e3[0]);
  H.p3 = Math.atan2(dt3(H.a3, H.w3), H.a3[1]); H.out = H.p3; return H;
}
const PGL = { r: "Титэм (ring) түгжсэн", s: "Нар (sun) түгжсэн", c: "Водило (carrier) түгжсэн", direct: "Нар + водило холбосон (шууд)", diff: "Түгжээгүй: нар ба титэм хоёр оролт (дифференциал)" };
const PEN = { s: "нар", c: "водило", r: "титэм" };
// гаригийн дамжуулгын хурд (эрг/мин) ба момент: Виллис (n_s − n_c)/(n_r − n_c) = −z_r/z_s; харьцангуй чадлын аргаар η (η₀ — зөөгчийг зогсоосон үеийн ашигт үйл)
function pgSolve(zs, zr, lock, inp, n1, n2, TL, eta0) {
  const i0 = -zr / zs, W = { s: NaN, c: NaN, r: NaN }, Tq = { s: 0, c: 0, r: 0 }; let out = null;
  if (lock === "direct") { W.s = W.c = W.r = n1; out = inp === "c" ? "r" : "c"; Tq[out] = -TL * Math.sign(n1); Tq[inp] = -Tq[out]; return { W, Tq, out, eta: 1, i0 }; }
  if (lock === "diff") { W.s = n1; W.r = n2; out = "c"; } else { if (inp === lock) return null; W[lock] = 0; W[inp] = n1; out = ["s", "c", "r"].find((q) => q !== lock && q !== inp); }
  if (Number.isNaN(W.c)) W.c = (W.s - i0 * W.r) / (1 - i0); else if (Number.isNaN(W.r)) W.r = W.c + (W.s - W.c) / i0; else W.s = W.c + i0 * (W.r - W.c);
  const Tout = -TL * Math.sign(W[out] || 1);
  for (const e of [1, -1]) {
    const k = -i0 * eta0 ** e, cf = { s: 1, r: k, c: -(1 + k) }, Ts = Tout / cf[out];
    if ((Ts * (W.s - W.c) >= 0) === (e > 0) || e < 0) { for (const q of ["s", "c", "r"]) Tq[q] = cf[q] * Ts; break; }
  }
  const pin = ["s", "c", "r"].reduce((a, q) => a + Math.max(0, Tq[q] * W[q]), 0), pout = -Tq[out] * W[out];
  return { W, Tq, out, eta: pin > 1e-9 ? clamp(pout / pin, 0, 1) : 0, i0 };
}
const CJA = { single: "Нэг үе", dz: "Давхар, Z байрлал, сэрээ нэг хавтгайд", dbad: "Давхар, сэрээ 90° зөрүүтэй (буруу)", dneq: "Давхар, β₂ = β/2 (тэнцүү бус)" };
const CHP = 12.7, CHD1 = 8.51, CHB1 = 7.75, CHH = 11.8;   // ISO 606 08B-1: алхам, роликийн Ø, дотор өргөн, хавтангийн өндөр (мм)

M.train = (X) => {
  const P = X.p, GS = 0.02, PX = -5.1, PY = 2.5, CX = 0.2, CY = 1.9, KX = 3.0, KY = 2.0, KC = 0.01;
  let seed = newSeed(), R1 = rng(seed), run = false, nR = 0, simT = 0, flashI = -1, recs = [], smp = [], cov = 0, lastTh1 = 0;
  const S = { s: 0, c: 0, r: 0 }, SV = { s: 0, c: 0, r: 0 }, CJ = { t: 0, tv: 0, o0: 0, prev: 0, unw: 0 }, CH = { t1: 0, t2: 0, v1: 0, v2: 0, R1: 0, R2: 0, g: 0, a: 0, Lp: 0, ofs: 0 };
  let PGc = null, pgKey = "", chKey = "", thr0 = 0, thp0 = [], cjTh = [], chTh = [], st = null, enc = { c1: 0, c2: 0, t1: 0 };
  const gB = gate(4), gS = gate(8), q4 = new T.Quaternion(), m4 = new T.Matrix4(), v3 = new T.Vector3(), V3a = new T.Vector3(), V3b = new T.Vector3(), V3c = new T.Vector3(), eu = new T.Euler();
  const mech = () => (P.mech === "cardan" || P.mech === "chain" ? P.mech : "planet");
  /* --- ширээ, суурь --- */
  X.add(X.rbox(4.0, 0.22, 2.6, 0.06, "#2b3442", { r: 0.5 }), PX, 0, -0.3);
  const fr = X.rbox(3.6, 4.3, 0.18, 0.05, "#3d4a5c", { m: 0.3, r: 0.5 }); X.add(fr, PX, 0.22, -0.95); X.tag(fr, "Гаригийн дамжуулгын стенд: босоо хавтан, коаксиаль голууд (нар — дотор, водило — хөндий, титэм — их бие)");
  const motor = X.cyl(0.42, 0.42, 1.0, "#1d4ed8", { m: 0.4, r: 0.4 }); motor.rotation.x = Math.PI / 2; X.add(motor, PX - 1.25, 0.95, -2.3); X.tag(motor, "Оролтын мотор (VFD), моментийн мэдрэгчтэй муфт");
  const brake = X.rbox(0.9, 0.9, 0.9, 0.06, "#7c2d12", { r: 0.5 }); X.add(brake, PX + 1.25, 0.5, -2.1); X.tag(brake, "Нунтаг-соронзон тоормос: гаралтын ачааны момент T_L");
  const pg = new T.Group(); X.add(pg, PX, PY, 0);
  const mSun = keep(own(X, "#9fb7c9", { m: 0.75, r: 0.3 })), mPl = keep(own(X, "#d1d5db", { m: 0.8, r: 0.28 })), mRing = keep(own(X, "#64748b", { m: 0.7, r: 0.35 })), mCar = keep(own(X, "#2563eb", { m: 0.35, r: 0.45 })), mBad = keep(own(X, "#ef4444", { m: 0.4, r: 0.4, e: "#7f1d1d", ei: 0.6 }));
  let gSun = null, gRing = null, gPl = [], gCar = null;
  const lockPin = X.cyl(0.08, 0.08, 0.7, "#dc2626", { m: 0.4, r: 0.4 }); lockPin.rotation.x = Math.PI / 2; pg.add(lockPin); X.tag(lockPin, "Түгжээ ба реакцын моментын мэдрэгч (хөшүүрэг + ачааны эс)");
  const tape = (r) => { const m = new T.Mesh(new T.BoxGeometry(0.12, 0.05, 0.02), X.mat("#f8fafc", { e: "#ffffff", ei: 0.5 })); m.position.set(0, r, 0.18); return m; };
  function buildPG() {
    const zs = +P.zs || 18, zp = +P.zp || 18, np = clamp(+P.np || 3, 3, 5), zr = zs + 2 * zp, key = [zs, zp, np].join(); if (key === pgKey) return; pgKey = key;
    [gSun, gRing, gCar, ...gPl].forEach((o) => kill(o)); gPl = [];
    const m = 2, b = 15, a = m * (zs + zp) / 2;
    gSun = new T.Group(); gSun.add(new T.Mesh(extrudePts(gearPts(m, zs, false), b, GS, [5]), mSun)); gSun.add(tape(m * zs / 2 * GS * 0.6)); pg.add(gSun); X.tag(gSun, `Нар (sun): z = ${zs}, m = 2 мм, d = ${m * zs} мм`);
    gRing = new T.Group(); const rr0 = m * zr / 2 + 1.25 * m + 6; const ringPts = gearPts(m, zr, true).slice().reverse();
    const sh = []; for (let i = 0; i < 96; i++) sh.push([rr0 * Math.cos(TAU * i / 96), rr0 * Math.sin(TAU * i / 96)]);
    gRing.add(new T.Mesh(extrudePts(sh, b + 4, GS, [ringPts]), mRing)); const rt = tape(rr0 * GS - 0.06); gRing.add(rt); pg.add(gRing); X.tag(gRing, `Титэм (дотор шүдтэй): z_r = z_s + 2z_p = ${zr}`);
    gCar = new T.Group(); const arms = []; for (let k = 0; k < np; k++) { const al = TAU * k / np; arms.push([a * 1.2 * Math.cos(al), a * 1.2 * Math.sin(al)]); }
    const plate = new T.Mesh(new T.CylinderGeometry(a * GS * 0.5, a * GS * 0.5, 0.08, 32), mCar); plate.rotation.x = Math.PI / 2; plate.position.z = -0.24; gCar.add(plate);
    for (let k = 0; k < np; k++) { const al = TAU * k / np, armM = new T.Mesh(new T.BoxGeometry(a * GS, 0.16, 0.08), mCar); armM.position.set(Math.cos(al) * a * GS / 2, Math.sin(al) * a * GS / 2, -0.24); armM.rotation.z = al; gCar.add(armM);
      const pin = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 0.5, 14), mCar); pin.rotation.x = Math.PI / 2; pin.position.set(Math.cos(al) * a * GS, Math.sin(al) * a * GS, -0.04); gCar.add(pin); }
    gCar.add(tape(a * GS * 0.45)); gCar.children[gCar.children.length - 1].position.z = -0.18; pg.add(gCar); X.tag(gCar, `Водило (carrier): a = m(z_s + z_p)/2 = ${a} мм, ${np} гариг`);
    for (let k = 0; k < np; k++) { const g = new T.Group(); g.add(new T.Mesh(extrudePts(gearPts(m, zp, false), b, GS, [7]), mPl)); pg.add(g); gPl.push(g); X.tag(g, `Гариг (planet) z_p = ${zp}`); }
    PGc = { zs, zp, zr, np, a, asm: (zs + zr) % np === 0, nb: (zs + zp) * Math.sin(Math.PI / np) > zp + 2 };
    thp0 = []; S.s = S.c = S.r = 0;
    // титмийн анхны фаз: 0-р гариг титэмтэй таарах z_p(φ − θ_p) ≡ z_r(φ − θ_r)
    const tp0 = planetAng(0, 0, 0); thr0 = -zp * (0 - tp0) / zr; pose(true);
  }
  // гаригийн эргэлтийн өнцөг (нартай шүдлэлтээс): z_s(φ − θ_s) + z_p(φ + π − θ_p) ≡ π
  const planetAng = (k, ts, tc) => { const f = tc + TAU * k / PGc.np; return f + Math.PI + (PGc.zs * (f - ts) - Math.PI) / PGc.zp; };
  function pose(force) {
    if (!PGc) return; const sv = force ? S : SV;
    gSun.rotation.z = sv.s; gCar.rotation.z = sv.c; gRing.rotation.z = thr0 + sv.r;
    for (let k = 0; k < PGc.np; k++) { const f = sv.c + TAU * k / PGc.np, g = gPl[k]; g.position.set(Math.cos(f) * PGc.a * GS, Math.sin(f) * PGc.a * GS, 0); g.rotation.z = planetAng(k, sv.s, sv.c);
      g.children[0].material = (!PGc.asm && k > 0) || !PGc.nb ? mBad : mPl; }
    const lk = P.lock, rL = lk === "r" ? PGc.zr + 8 : lk === "c" ? PGc.a * 0.75 : PGc.zs * 0.5;
    lockPin.visible = lk === "r" || lk === "c" || lk === "s"; lockPin.position.set(0, rL * GS * (lk === "s" ? 0 : 1), lk === "s" ? 0.3 : -0.1);
  }
  /* --- кардан --- */
  const cj = new T.Group(); X.add(cj, CX, CY, 0);
  X.add(X.rbox(4.6, 0.22, 2.4, 0.06, "#2b3442", { r: 0.5 }), CX - 0.4, 0, -0.2);
  const mSh = keep(own(X, "#cbd5e1", { m: 0.85, r: 0.25 })), mYk = keep(own(X, "#475569", { m: 0.6, r: 0.4 })), mX = keep(own(X, "#f59e0b", { m: 0.5, r: 0.35 }));
  const bx = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };
  const cyX = (r, l, m, x = 0) => { const o = new T.Mesh(new T.CylinderGeometry(r, r, l, 18), m); o.rotation.z = -Math.PI / 2; o.position.x = x; return o; };
  // сэрээ: s = −1 — гол нь −x талд, +1 — +x талд; чихнүүд локал y-ийн дагуу (хуруу локал y тэнхлэг)
  const yoke = (s) => { const g = new T.Group(); g.add(bx(0.08, 0.52, 0.24, mYk, s * 0.27)); [-1, 1].forEach((k) => g.add(bx(0.3, 0.07, 0.22, mYk, s * 0.13, k * 0.225))); return g; };
  const [dcv, dcx] = canvas(256, 256); dcx.fillStyle = "#f8fafc"; dcx.fillRect(0, 0, 256, 256); dcx.translate(128, 128);
  for (let d = 0; d < 360; d += 10) { const a = d * D2R, l = d % 30 ? 12 : 26; dcx.strokeStyle = "#0f172a"; dcx.lineWidth = d % 30 ? 2 : 4; dcx.beginPath(); dcx.moveTo(Math.cos(a) * 124, Math.sin(a) * 124); dcx.lineTo(Math.cos(a) * (124 - l), Math.sin(a) * (124 - l)); dcx.stroke(); }
  dcx.fillStyle = "#dc2626"; dcx.fillRect(-6, -124, 12, 70); const dtex = ctex(dcv), dMat = keep(new T.MeshBasicMaterial({ map: dtex, toneMapped: false }));
  const disc = (x) => { const o = new T.Mesh(new T.CylinderGeometry(0.46, 0.46, 0.04, 40), [mYk, dMat, dMat]); o.rotation.z = -Math.PI / 2; o.position.x = x; return o; };
  const S1 = new T.Group(); cj.add(S1); S1.add(yoke(-1)); S1.add(cyX(0.09, 2.6, mSh, -1.6)); S1.add(disc(-2.2)); X.tag(S1, "Оролтын гол: энкодер 5000 имп/эрг (×4), өнцгийн шкалтай диск");
  const C1 = new T.Group(); cj.add(C1); C1.add(bx(0.13, 0.13, 0.13, mX)); { const p = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.52, 12), mX); C1.add(p); const q = p.clone(); q.rotation.x = Math.PI / 2; C1.add(q); }
  X.tag(C1, "Загалмай (spider): хоёр мөр нь үргэлж перпендикуляр");
  const S2 = new T.Group(); cj.add(S2); S2.add(yoke(1)); const sh2 = cyX(0.09, 1, mSh, 0); S2.add(sh2); const y2b = yoke(-1); S2.add(y2b); const d2 = disc(0); S2.add(d2); X.tag(S2, "Гаралтын / завсрын гол");
  const C2 = C1.clone(); cj.add(C2); const S3 = new T.Group(); cj.add(S3); S3.add(yoke(1)); S3.add(cyX(0.09, 2.0, mSh, 1.25)); S3.add(disc(1.9)); X.tag(S3, "Гаралтын гол (давхар кардан): энкодер");
  [[-2.6, 0], [-1.0, 0]].forEach(([x]) => { const b = X.rbox(0.36, CY - 0.1, 0.5, 0.04, "#334155", { r: 0.5 }); X.add(b, CX + x, 0.22, 0); });
  function poseCJ(t1) {
    const b = clamp(num(P.beta, 20), 0, 45) * D2R, ar = P.cj in CJA ? P.cj : "single", dbl = ar !== "single", b2 = ar === "dneq" ? b / 2 : b, ph = ar === "dbad" ? Math.PI / 2 : 0, k = hookeK(t1, b, b2, ph, dbl);
    S1.rotation.set(t1, 0, 0);
    const t3 = cr3o(k.a1, k.a2, k.tmp); m4.makeBasis(V3a.set(t3[0], t3[1], t3[2]), V3b.set(k.a1[0], k.a1[1], k.a1[2]), V3c.set(k.a2[0], k.a2[1], k.a2[2])); C1.quaternion.setFromRotationMatrix(m4);
    const L2 = dbl ? 1.7 : 2.6; sh2.scale.y = L2 - 0.5; sh2.position.x = L2 / 2; y2b.visible = dbl; y2b.position.x = L2; y2b.rotation.x = ph; d2.position.x = dbl ? L2 / 2 : L2 - 0.4;
    eu.set(0, b, 0); q4.setFromEuler(eu); S2.quaternion.copy(q4); S2.rotateX(k.p2); C2.visible = S3.visible = dbl;
    if (dbl) { C2.position.set(k.e2[0] * L2, 0, k.e2[2] * L2); S3.position.copy(C2.position); const t3 = cr3o(k.b2v, k.a3, k.tmp); m4.makeBasis(V3a.set(t3[0], t3[1], t3[2]), V3b.set(k.b2v[0], k.b2v[1], k.b2v[2]), V3c.set(k.a3[0], k.a3[1], k.a3[2])); C2.quaternion.setFromRotationMatrix(m4);
      eu.set(0, b - b2, 0); q4.setFromEuler(eu); S3.quaternion.copy(q4); S3.rotateX(k.p3); }
  }
  // ω₂/ω₁ = dθ_гар/dθ₁ (тоон дифференциал, үргэлжилсэн өнцөг)
  function cjOut(t1) { const b = clamp(num(P.beta, 20), 0, 45) * D2R, ar = P.cj in CJA ? P.cj : "single", k = hookeK(t1, b, ar === "dneq" ? b / 2 : b, ar === "dbad" ? Math.PI / 2 : 0, ar !== "single"); return k.out; }
  const cjRatio = (t1) => { const h = 1e-4; return wrapPi(cjOut(t1 + h) - cjOut(t1 - h)) / (2 * h); };
  // онолын муруй ба фазын хамгийн их алдаа Δθ = max|θ_гар − θ₁| (нэг үед atan((1 − cosβ)/(2√cosβ)))
  function cjTheory() { cjTh = []; const o0 = cjOut(0); let dm = 0; for (let d = 0; d <= 360; d += 3) { const t = d * D2R; cjTh.push([d, +cjRatio(t).toFixed(5)]); dm = Math.max(dm, Math.abs(wrapPi(cjOut(t) - o0 - t))); } CJ.dth = dm * R2D; CJ.prev = cjOut(CJ.t); }
  /* --- гинж --- */
  const ch = new T.Group(); X.add(ch, KX, KY, 0.6);
  X.add(X.rbox(5.4, 0.22, 2.4, 0.06, "#2b3442", { r: 0.5 }), KX + 2.3, 0, 0.1);
  const mSp = keep(own(X, "#94a3b8", { m: 0.8, r: 0.3 })), mRol = keep(own(X, "#e5e7eb", { m: 0.85, r: 0.25 })), mPlt = keep(own(X, "#ffffff", { m: 0.75, r: 0.32 }));
  let sp1 = null, sp2 = null; const NCAP = 220;
  const rolG = new T.CylinderGeometry(CHD1 / 2 * KC, CHD1 / 2 * KC, (CHB1 + 3.2) * KC, 10); rolG.rotateX(Math.PI / 2);
  const rIM = new T.InstancedMesh(rolG, mRol, NCAP), pIM = new T.InstancedMesh(new T.BoxGeometry(1, CHH * KC, 1.5 * KC), mPlt, NCAP * 2); ch.add(rIM, pIM); rIM.count = 0; pIM.count = 0;
  const cIn = X.col("#8b93a0"), cOut = X.col("#d4d8de"); for (let i = 0; i < NCAP * 2; i++) { m4.makeScale(0, 0, 0); pIM.setMatrixAt(i, m4); pIM.setColorAt(i, cOut); }
  X.tag(ch, "Роликтой гинж 08B-1 (ISO 606): p = 12.7 мм, d₁ = 8.51 мм — хөтлөгч од зүүн талд");
  const pedA = X.rbox(0.4, KY - 0.1, 0.5, 0.04, "#334155", { r: 0.5 }); X.add(pedA, KX, 0.22, 0.4); const pedB = X.rbox(0.4, KY - 0.1, 0.5, 0.04, "#334155", { r: 0.5 }); X.add(pedB, KX + 4, 0.22, 0.4);
  function buildCH() {
    const z1 = +P.z1 || 17, z2 = +P.z2 || 34, ap = clamp(num(P.ap, 26), 20, 34), key = [z1, z2, ap].join(); if (key === chKey) return; chKey = key; kill(sp1); kill(sp2);
    const Rp1 = CHP / (2 * Math.sin(Math.PI / z1)), Rp2 = CHP / (2 * Math.sin(Math.PI / z2)), a0 = ap * CHP, dz = (z2 - z1) / TAU;
    const Lp = 2 * Math.ceil((2 * a0 / CHP + (z1 + z2) / 2 + dz * dz * CHP / a0) / 2), q = Lp - (z1 + z2) / 2, a = CHP / 4 * (q + Math.sqrt(Math.max(0, q * q - 8 * dz * dz)));
    Object.assign(CH, { R1: Rp1, R2: Rp2, a, Lp, a0, g: Math.asin(clamp((Rp2 - Rp1) / a, -1, 1)), z1, z2 });
    const Ls = Math.sqrt(a * a - (Rp2 - Rp1) ** 2); CH.Ls = Ls; CH.t1 = Math.PI / 2 + CH.g; CH.t2 = Math.PI / 2 + CH.g + ((Ls / CHP) % 1) * TAU / z2;
    sp1 = new T.Group(); sp1.add(new T.Mesh(extrudePts(sprPts(CHP, z1, CHD1), 7.2, KC, [Math.min(10, Rp1 * 0.45)]), mSp)); const t1m = tape(Rp1 * KC * 0.55); t1m.position.z = 0.05; sp1.add(t1m); ch.add(sp1); X.tag(sp1, `Хөтлөгч од z₁ = ${z1}, d = ${nf(2 * Rp1, 1)} мм`);
    sp2 = new T.Group(); sp2.add(new T.Mesh(extrudePts(sprPts(CHP, z2, CHD1), 7.2, KC, [Math.min(14, Rp2 * 0.4)]), mSp)); const t2m = tape(Rp2 * KC * 0.6); t2m.position.z = 0.05; sp2.add(t2m); sp2.position.x = a * KC; ch.add(sp2); X.tag(sp2, `Хөтлөгдөгч од z₂ = ${z2}, d = ${nf(2 * Rp2, 1)} мм`);
    pedB.position.x = KX + a * KC; shadow(sp1); shadow(sp2); chTheory();
  }
  // хөтлөгч ба хөтлөгдөгч одны тасалгааны фаз: дээд (чанга) салааны шүргэгчийн цэгээс хамгийн ойр роликийн өнцгийн зөрүү δ ∈ [−π/z, π/z]
  const dPh = (th, z) => { const s = TAU / z; return ((((th - (Math.PI / 2 + CH.g)) % s) + s * 1.5) % s) - s / 2; };
  // гинжний хурд v = ω₁·R₁·cos δ₁, ω₂ = v/(R₂·cos δ₂) — 0.5 мс-ийн тогтмол дэд алхам; enc — энкодерын дээж авах эсэх
  function chStep(w1, dt, enc) { const n = Math.max(1, Math.ceil(dt / 0.0005)), h = dt / n; for (let i = 0; i < n; i++) { const v = w1 * CH.R1 * Math.cos(dPh(CH.t1, CH.z1)), w2 = v / (CH.R2 * Math.cos(dPh(CH.t2, CH.z2))); CH.t1 += w1 * h; CH.t2 += w2 * h; CH.v1 = w1; CH.v2 = w2; if (enc) encSample(CH.t1, CH.t2, Math.PI / 2 + CH.g, CH.z1 / CH.z2); } }
  // энкодер 5000 имп/эрг × 4 (20000 тоо): ≈ 2° тутамд ω₂/ω₁-ийг тоолуурын зөрүүгээр
  function encSample(t1, o2, base, ir) {
    const c1 = Math.floor(t1 * 20000 / TAU), c2 = Math.floor(o2 * 20000 / TAU);
    if (enc.t1 == null) { enc.t1 = t1; enc.c1 = c1; enc.c2 = c2; return; }
    if (c1 - enc.c1 < 110) return;
    const r = (c2 - enc.c2) / (c1 - enc.c1) / ir, dg = ((((t1 + enc.t1) / 2 - base) * R2D) % 360 + 360) % 360;
    smp.push([+dg.toFixed(1), +r.toFixed(5)]); if (smp.length > 400) smp.shift(); cov += t1 - enc.t1; enc.t1 = t1; enc.c1 = c1; enc.c2 = c2;
  }
  function chTheory() { const s0 = [CH.t1, CH.t2], w1 = 1; chTh = []; let acc = 0; const h = TAU / 720; for (let i = 0; i <= 720; i++) { const v = w1 * CH.R1 * Math.cos(dPh(CH.t1, CH.z1)), w2 = v / (CH.R2 * Math.cos(dPh(CH.t2, CH.z2))); if (i % 4 === 0) chTh.push([+(i / 2).toFixed(1), +(w2 / (CH.z1 / CH.z2)).toFixed(5)]); CH.t1 += h; CH.t2 += w2 * h; acc += h; } [CH.t1, CH.t2] = s0; }
  // гинжний роликийн байрлал: урьдчилан авсан буфер (кадр бүрд массив үүсгэхгүй)
  const cA = new Float64Array(2 * NCAP), cB = new Float64Array(2 * NCAP), cP = new Float64Array(2 * NCAP); let cN = 0;
  const cPush = (x, y) => { if (cN < NCAP) { cP[2 * cN] = x; cP[2 * cN + 1] = y; cN++; } };
  const cSpan = (px, py, qx, qy, sag) => { const d = Math.hypot(qx - px, qy - py), m = Math.max(0, Math.round(d / (CHP * KC)) - 1); for (let i = 1; i <= m; i++) { const u = i / (m + 1); cPush(lerp(px, qx, u), lerp(py, qy, u) - sag * 4 * u * (1 - u)); } };
  function poseCH(t1, t2) {
    if (!sp1) return; sp1.rotation.z = t1; sp2.rotation.z = t2;
    const R1p = CH.R1 * KC, R2p = CH.R2 * KC, ax = CH.a * KC, g = CH.g, s1 = TAU / CH.z1, s2 = TAU / CH.z2; let nA = 0, nB = 0;
    // хөтлөгчийн ороолт: θ ∈ [π/2 + γ, 3π/2 − γ], хөтлөгдөгчийнх: θ ∈ [−π/2 − γ, π/2 + γ]
    const w1a = Math.PI / 2 + g, w1b = 1.5 * Math.PI - g; let k0 = Math.ceil((w1a - t1) / s1 - 1e-9); for (let a = t1 + k0 * s1; a <= w1b + 1e-9 && nA < NCAP; a += s1) { cA[2 * nA] = R1p * Math.cos(a); cA[2 * nA + 1] = R1p * Math.sin(a); nA++; }
    const w2a = -Math.PI / 2 - g, w2b = Math.PI / 2 + g; k0 = Math.ceil((w2a - t2) / s2 - 1e-9); for (let a = t2 + k0 * s2; a <= w2b + 1e-9 && nB < NCAP; a += s2) { cB[2 * nB] = ax + R2p * Math.cos(a); cB[2 * nB + 1] = R2p * Math.sin(a); nB++; }
    if (nA < 2 || nB < 2) return;
    cN = 0; for (let i = 0; i < nA; i++) cPush(cA[2 * i], cA[2 * i + 1]);
    cSpan(cA[2 * nA - 2], cA[2 * nA - 1], cB[0], cB[1], 0.06); for (let i = 0; i < nB; i++) cPush(cB[2 * i], cB[2 * i + 1]); cSpan(cB[2 * nB - 2], cB[2 * nB - 1], cA[0], cA[1], 0);
    const n = cN; rIM.count = n; pIM.count = 2 * n;
    for (let i = 0; i < n; i++) { const px = cP[2 * i], py = cP[2 * i + 1], j = (i + 1) % n, qx = cP[2 * j], qy = cP[2 * j + 1]; m4.makeTranslation(px, py, 0); rIM.setMatrixAt(i, m4);
      const ang = Math.atan2(qy - py, qx - px), len = Math.hypot(qx - px, qy - py) + CHD1 * KC, zo = (CHB1 / 2 + (i % 2 ? 2.2 : 0.75)) * KC;
      for (let sd = 0; sd < 2; sd++) { m4.makeRotationZ(ang); m4.scale(v3.set(len, 1, 1)); m4.setPosition((px + qx) / 2, (py + qy) / 2, sd ? zo : -zo); pIM.setMatrixAt(2 * i + sd, m4); pIM.setColorAt(2 * i + sd, i % 2 ? cOut : cIn); } }
    rIM.instanceMatrix.needsUpdate = true; pIM.instanceMatrix.needsUpdate = true; if (pIM.instanceColor) pIM.instanceColor.needsUpdate = true;
  }
  /* --- багаж: тахометр, строб, самбар --- */
  const tach = X.device({ w: 1.6, h: 1.0, d: 0.7, color: "#111827", screen: { w: 1.4, h: 0.6, y: 0.62, px: 320, bg: "#04130c" }, label: "ТАХОМЕТР / ЭНКОДЕР", labelColor: "#94a3b8", labelY: 0.14 });
  X.add(tach.g, PX + 1.2, 0, 1.9, -0.25); X.tag(tach.g, "Лазер тахометр (±0.05 % + 1 орон) ба энкодерын интерфейс: дарж бүртгэнэ", () => I.onAction("rec"));
  const strobeM = keep(own(X, "#e0f2fe", { e: "#ffffff", ei: 0 })), strobe = new T.Group(); strobe.add(X.rbox(0.7, 0.5, 0.6, 0.05, "#334155", { r: 0.4 })); { const l = new T.Mesh(new T.CircleGeometry(0.2, 24), strobeM); l.position.set(0, 0.25, 0.31); strobe.add(l); }
  X.add(strobe, PX - 1.6, 0, 1.6, 0.4); X.tag(strobe, "Стробоскоп: анивчих давтамж f — эргэлтийн давтамжтай тэнцэхэд тэмдэг «хөлдөнө»", () => { X.setParam("strobe", !P.strobe); I.onParam("strobe"); });
  const bd = board(X, 5.6, 2.7, { y: 4.3, px: 1024 }); X.add(bd.g, -0.3, 0, -2.9); X.tag(bd.g, "Самбар: хурдны диаграмм / ω₂/ω₁ муруй");
  const lbl = X.label("", [PX, PY + 2.0, 0], { cls: "big" });
  function focus() { const m = mech(), at = m === "planet" ? [PX + 0.5, PY + 0.2, 1.4, PX + 1.6] : m === "cardan" ? [CX + 0.3, CY, 2.0, CX + 2.4] : [KX + CH.a * KC / 2, KY, 1.9, KX + 1.0];
    tach.g.position.set(at[3], 0, at[2]); strobe.position.set(at[0] - 2.4, 0, 1.6); lbl.obj = null; lbl.pos = [at[0], at[1] + (m === "planet" ? 2.0 : 1.4), 0]; X.look([at[0], at[1], 0], m === "planet" ? 9.5 : 10.5); }
  function setChart() {
    const m = mech();
    if (m === "planet") { X.chartCfg({ x: "i (Виллисийн онол)", y: "i (хэмжсэн)", type: "scatter", series: [{ n: "Хэмжилт", c: "#e11d48" }, { n: "y = x", c: "#94a3b8" }] }); const pts = recs.filter((r) => r.m === "planet" && Number.isFinite(r.ith)); X.plotSet(0, pts.map((r) => [r.ith, r.im])); const mx = Math.max(2, ...pts.map((r) => Math.abs(r.ith))); X.plotSet(1, [[-mx, -mx], [mx, mx]]); }
    else { X.chartCfg({ x: "θ₁, °", y: m === "cardan" ? "ω₂/ω₁" : "ω₂/ω̄₂", type: "line", series: [{ n: "Онол", c: "#94a3b8" }, { n: "Энкодер", c: "#e11d48" }] }); X.plotSet(0, m === "cardan" ? cjTh : chTh); X.plotSet(1, smp.slice()); }
  }
  function cfgName() { const m = mech(); return m === "planet" ? `${P.lock === "diff" ? "дифф." : (PEN[P.lock] || "шууд") + " түгж."}, оролт ${PEN[P.inp] || "нар"}; ${PGc ? `${PGc.zs}/${PGc.zp}/${PGc.zr}, N=${PGc.np}` : ""}` : m === "cardan" ? `${CJA[P.cj] || CJA.single}, β = ${num(P.beta, 20)}°` : `z₁ = ${P.z1}, z₂ = ${P.z2}, L_p = ${CH.Lp}`; }
  // tick-д: зөвхөн хурд (Виллис), санах ой авахгүй; o.s, o.c, o.r — эрг/мин
  const PW = { s: 0, c: 0, r: 0 };
  function pgSpeeds(n1, o) {
    const i0 = -PGc.zr / PGc.zs, lock = P.lock, inp = P.inp in PEN ? P.inp : "s";
    if (lock === "direct") { o.s = o.c = o.r = n1; return true; }
    let ws = NaN, wc = NaN, wr = NaN;
    if (lock === "diff") { ws = n1; wr = num(P.n2, 60, -300, 300); }
    else { if (inp === lock) return false; if (lock === "s") ws = 0; else if (lock === "c") wc = 0; else wr = 0; if (inp === "s") ws = n1; else if (inp === "c") wc = n1; else wr = n1; }
    if (Number.isNaN(wc)) wc = (ws - i0 * wr) / (1 - i0); else if (Number.isNaN(wr)) wr = wc + (ws - wc) / i0; else ws = wc + i0 * (wr - wc);
    o.s = ws; o.c = wc; o.r = wr; return Number.isFinite(ws + wc + wr);
  }
  function pgState(n) { if (!PGc) return null; return pgSolve(PGc.zs, PGc.zr, P.lock, P.inp in PEN ? P.inp : "s", n, num(P.n2, 60, -300, 300), num(P.TL, 5, 0, 40), 0.97); }
  function canRun() {
    if (mech() !== "planet") return true; if (!PGc.asm) { X.note(`Угсрагдахгүй: (z_s + z_r)/N = ${PGc.zs + PGc.zr}/${PGc.np} бүхэл биш`, true); return false; }
    if (!PGc.nb) { X.note("Хөршийн нөхцөл зөрчигдлөө: гаригуудын оройнууд мөргөлдөнө", true); return false; }
    if (P.lock !== "direct" && P.lock !== "diff" && P.inp === P.lock) { X.note("Оролтын элемент түгжигдсэн байна — өөр элемент сонгоно уу", true); return false; } return true;
  }
  function resetSmp() { smp = []; cov = 0; enc.t1 = null; }
  function record() {
    const m = mech(); if (!run || nR < 0.95 * num(P.n1, 120)) { X.note("Моторыг асааж хурд тогтворжтол хүлээнэ үү", true); return; }
    if (m === "planet") {
      const s = pgState(nR); if (!s) return; const nin = P.lock === "diff" ? s.W.s : s.W[P.inp] ?? s.W.s, no = s.W[s.out], nm = Math.round(no * (1 + 0.0005 * R1.g()) * 10) / 10, im = Math.abs(nm) > 0.05 ? nin / nm : NaN, ith = Math.abs(no) > 1e-6 ? nin / no : NaN;
      const lockK = P.lock in PEN ? P.lock : null, Tin = (P.lock === "diff" ? s.Tq.s : s.Tq[P.inp]) * (1 + 0.004 * R1.g()), Tlk = lockK ? s.Tq[lockK] * (1 + 0.004 * R1.g()) : NaN;
      const r = { m, cfg: cfgName(), n1: nin, n2: nm, im, ith, Tin, Tlk, eta: s.eta, fl: NaN, flt: NaN }; recs.push(r);
      X.row(["Гариг", r.cfg, +nin.toFixed(1), nm, Number.isFinite(im) ? +im.toFixed(3) : "—", Number.isFinite(ith) ? +ith.toFixed(3) : "—", "—", "—", `${nf(Tin, 2)} / ${Number.isFinite(Tlk) ? nf(Tlk, 2) : "—"}`, +(s.eta * 100).toFixed(1)]);
      X.result(`<b>Хэмжилт:</b> n<sub>${esc(PEN[P.inp] || "нар")}</sub> = ${nf(nin, 1)}, n<sub>${esc(PEN[s.out])}</sub> = ${nf(nm, 1)} эрг/мин → i = ${Number.isFinite(im) ? nf(im, 3) : "—"} (Виллис: ${Number.isFinite(ith) ? nf(ith, 3) : "—"}). Моментын тэнцвэр T<sub>s</sub> + T<sub>c</sub> + T<sub>r</sub> = ${nf(s.Tq.s, 2)} + ${nf(s.Tq.c, 2)} + ${nf(s.Tq.r, 2)} ≈ 0 Н·м; реакц ${Number.isFinite(Tlk) ? nf(Tlk, 2) + " Н·м" : "—"}; η = ${nf(s.eta * 100, 1)} %.`);
      X.step(1); X.step(2);
    } else {
      if (cov < TAU) { X.note("Энкодер бүтэн эргэлтийн өгөгдөл цуглуулж байна — түр хүлээнэ үү", true); return; }
      const ys = smp.map((p) => p[1]), mx = Math.max(...ys), mn = Math.min(...ys), th = (m === "cardan" ? cjTh : chTh).map((p) => p[1]), tmx = Math.max(...th), tmn = Math.min(...th), fl = (mx - mn) / ((mx + mn) / 2) * 100, flt = (tmx - tmn) / ((tmx + tmn) / 2) * 100;
      let extra = "—", ith = NaN; if (m === "cardan") { const w1 = num(P.n1, 120) * TAU / 60; let am = 0; for (let i = 1; i < cjTh.length; i++) am = Math.max(am, Math.abs((cjTh[i][1] - cjTh[i - 1][1]) / (3 * D2R))); extra = nf(0.02 * w1 * w1 * am, 2); ith = 1; }
      else ith = CH.z2 / CH.z1;
      const r = { m, cfg: cfgName(), n1: nR, n2: nR / (m === "chain" ? CH.z2 / CH.z1 : 1), im: ith, ith, fl, flt, eta: NaN }; recs.push(r);
      X.row([m === "cardan" ? "Кардан" : "Гинж", r.cfg, +nR.toFixed(1), +r.n2.toFixed(1), +ith.toFixed(3), +ith.toFixed(3), +fl.toFixed(2), +flt.toFixed(2), extra, "—"]);
      if (m === "cardan") { const b = num(P.beta, 20) * D2R; X.result(`<b>Кардан (${esc(CJA[P.cj] || CJA.single)}, β = ${num(P.beta, 20)}°):</b> ω₂/ω₁ = ${nf(mn, 4)} … ${nf(mx, 4)}; нэг үеийн онол cosβ = ${nf(Math.cos(b), 4)} … 1/cosβ = ${nf(1 / Math.cos(b), 4)}. Хэлбэлзэл ${nf(fl, 2)} % (онол ${nf(flt, 2)} %), фазын хамгийн их алдаа Δθ = ${nf(CJ.dth, 2)}°. Гаралтын J = 0.02 кг·м²-д инерцийн оргил момент J·ω₁²·d(ω₂/ω₁)/dθ₁ ≈ ${extra} Н·м — эргэлт тутамд 2 удаа.`); }
      else X.result(`<b>Гинж 08B-1:</b> z₁ = ${CH.z1}, z₂ = ${CH.z2}, L<sub>p</sub> = ${CH.Lp} холбоос, a = ${nf(CH.a, 1)} мм. ω₂/ω̄₂ = ${nf(mn, 4)} … ${nf(mx, 4)} (хэлбэлзэл ${nf(fl, 2)} %); хөтлөгчийн олон өнцөгтийн нөлөө 1 − cos(180°/z₁) = ${nf((1 - Math.cos(Math.PI / CH.z1)) * 100, 2)} %, хөвчийн өргөлт Δ = R(1 − cos(π/z₁)) = ${nf(CH.R1 * (1 - Math.cos(Math.PI / CH.z1)), 2)} мм.`);
      X.step(m === "cardan" ? 3 : 4);
    }
    setChart();
  }
  function strobeRead() {
    if (!P.strobe) { X.note("Эхлээд стробоскопыг асаана уу", true); return; }
    const m = mech(), f = num(P.fs, 2, 0.2, 40), s = pgState(nR), nT = m === "planet" ? (s ? s.W[s.out] : 0) : m === "cardan" ? nR : nR * CH.z1 / CH.z2, fr = Math.abs(nT) / 60, q = fr / f, dq = Math.abs(q - Math.round(q));
    if (!run) { X.note("Мотор зогссон", true); return; }
    const fz = dq < 0.01 && Math.round(q) >= 1; X.step(5);
    X.result(`<b>Строб:</b> f = ${nf(f, 2)} Гц → 60·f = ${nf(60 * f, 1)} анивчилт/мин. Ажиглаж буй элементийн эргэлт ${nf(Math.abs(nT), 1)} эрг/мин (${nf(fr, 3)} Гц) — f<sub>эрг</sub>/f = ${nf(q, 3)}: ` +
      (fz ? (Math.round(q) === 1 ? "тэмдэг <b>хөлдсөн</b> — n = 60·f." : `тэмдэг хөлдсөн боловч <b>дэд гармоник</b> (k = ${Math.round(q)}): жинхэнэ n = ${Math.round(q)}·60·f. f-г 2 дахин өсгөхөд дахин хөлдвөл 1-р гармоник биш.`) : `тэмдэг ${q % 1 < 0.5 ? "урагш" : "хойш"} аажим гулсаж байна — f-г тохируулна уу.`));
  }
  function evaluate() {
    const pr = recs.filter((r) => r.m === "planet" && Number.isFinite(r.im) && Number.isFinite(r.ith)), cr = recs.filter((r) => r.m === "cardan"), hr = recs.filter((r) => r.m === "chain");
    if (!pr.length && !cr.length && !hr.length) { X.note("Эхлээд хэмжилт бүртгэнэ үү", true); return; }
    const e1 = pr.length ? Math.max(...pr.map((r) => Math.abs(r.im - r.ith) / Math.abs(r.ith) * 100)) : NaN, kinds = new Set(pr.map((r) => r.cfg.split(";")[0])).size;
    const e2 = cr.length ? Math.max(...cr.map((r) => Math.abs(r.fl - r.flt))) : NaN, e3 = hr.length ? Math.max(...hr.map((r) => Math.abs(r.fl - r.flt))) : NaN;
    const sc = clamp(Math.round(20 * Math.min(3, kinds) / 3 + (pr.length ? 25 : 0) + (cr.length ? 20 : 0) + (hr.length ? 20 : 0) + (Number.isFinite(e1) && e1 < 0.5 ? 15 : 0)), 0, 100);
    X.result(`<b>Дүгнэлт:</b> гаригийн ${pr.length} хэмжилт (${kinds} түгжээний хувилбар), хамгийн их зөрүү ${Number.isFinite(e1) ? nf(e1, 2) + " %" : "—"}; кардан ${cr.length} (хэлбэлзлийн зөрүү ${Number.isFinite(e2) ? nf(e2, 2) : "—"} п.н.); гинж ${hr.length} (${Number.isFinite(e3) ? nf(e3, 2) : "—"} п.н.). ` +
      "Виллисийн тэгшитгэл аль ч түгжээнд ижил хэлбэртэй — зөвхөн тэг хурдтай элемент өөрчлөгдөнө; карданы хэлбэлзэл β-тэй хамт огцом өсөх тул давхар үеийг Z/W байрлалаар, сэрээг нэг хавтгайд угсарна; гинжинд z₁ ≥ 17 (ISO 10823) сонгож динамик ачааг бууруулна. " + `<b>Оноо: ${sc}/100.</b>`); X.step(6);
  }
  function drawBoard() {
    const m = mech();
    bd.scr.set((c, W, H) => {
      if (m === "planet" && PGc) {
        const s = pgState(nR || 1) || { W: { s: 0, c: 0, r: 0 } }, rs = PGc.zs, rc = PGc.zs + PGc.zp, rrg = PGc.zr, vs = s.W.s * rs, vc = s.W.c * rc, vr = s.W.r * rrg, vm = Math.max(1, Math.abs(vs), Math.abs(vc), Math.abs(vr));
        txt(c, "Кутцбахын хурдны диаграмм (v = ω·r)", 20, 26, { f: F(25, 800) });
        const x0 = 300, y0 = H - 40, hy = (H - 90) / rrg, hx = 250 / vm, Y = (r) => y0 - r * hy, Xv = (v) => x0 + v * hx;
        c.strokeStyle = "#334155"; c.lineWidth = 2; c.beginPath(); c.moveTo(40, y0); c.lineTo(560, y0); c.moveTo(x0, y0); c.lineTo(x0, 50); c.stroke();
        [[rs, "#9fb7c9", "r_s"], [rc, "#2563eb", "a"], [rrg, "#64748b", "r_r"]].forEach(([r, col, n]) => { c.setLineDash([6, 6]); c.strokeStyle = "#cbd5e1"; c.beginPath(); c.moveTo(40, Y(r)); c.lineTo(560, Y(r)); c.stroke(); c.setLineDash([]); txt(c, n, 44, Y(r) - 12, { f: F(17, 700), c: "#475569" }); });
        [[vs, rs, "#0ea5e9", "нар"], [vc, rc, "#2563eb", "водило"], [vr, rrg, "#475569", "титэм"]].forEach(([v, r, col, n]) => { c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.moveTo(x0, y0); c.lineTo(Xv(v), Y(r)); c.stroke(); txt(c, n, Xv(v) + (v >= 0 ? 8 : -8), Y(r), { f: F(18, 800), c: col, a: v >= 0 ? "left" : "right", halo: "#fff" }); });
        c.strokeStyle = "#16a34a"; c.lineWidth = 3; c.setLineDash([10, 6]); c.beginPath(); c.moveTo(Xv(vs), Y(rs)); c.lineTo(Xv(vr), Y(rrg)); c.stroke(); c.setLineDash([]); txt(c, "гариг", (Xv(vs) + Xv(vr)) / 2 + 10, Y((rs + rrg) / 2), { f: F(18, 800), c: "#16a34a", halo: "#fff" });
        const L_ = [`z_s = ${PGc.zs}, z_p = ${PGc.zp}, z_r = ${PGc.zr}, N = ${PGc.np}`, `Коаксиаль: z_r = z_s + 2z_p ✓`, `Угсрагдах: (z_s + z_r)/N = ${nf((PGc.zs + PGc.zr) / PGc.np, 2)} ${PGc.asm ? "✓" : "✗"}`, `Хөрш: (z_s+z_p)·sin(π/N) = ${nf((PGc.zs + PGc.zp) * Math.sin(Math.PI / PGc.np), 2)} > z_p + 2 ${PGc.nb ? "✓" : "✗"}`, `i₀ = −z_r/z_s = ${nf(-PGc.zr / PGc.zs, 3)}`,
          `n: нар ${nf(s.W.s, 1)} · водило ${nf(s.W.c, 1)} · титэм ${nf(s.W.r, 1)}`, s.Tq ? `T: ${nf(s.Tq.s, 2)} / ${nf(s.Tq.c, 2)} / ${nf(s.Tq.r, 2)} Н·м` : "", s.eta != null ? `η = ${nf(s.eta * 100, 1)} %` : ""];
        L_.forEach((t, i) => txt(c, t, 600, 70 + i * 50, { f: F(i === 2 || i === 3 ? 20 : 19, 700), c: (i === 2 && !PGc.asm) || (i === 3 && !PGc.nb) ? "#dc2626" : "#0f172a" }));
      } else {
        const cardan = m === "cardan", th = cardan ? cjTh : chTh;
        txt(c, cardan ? `Гукийн кардан: ω₂/ω₁ (${CJA[P.cj] || CJA.single}, β = ${num(P.beta, 20)}°)` : `Гинж: ω₂/ω̄₂ (z₁ = ${CH.z1}, z₂ = ${CH.z2}, L_p = ${CH.Lp})`, 20, 26, { f: F(23, 800) });
        const ys = th.map((p) => p[1]).concat(smp.map((p) => p[1])), lo = Math.min(...ys, 0.98), hi = Math.max(...ys, 1.02);
        gplot(c, 10, 46, 690, H - 52, [{ pts: th, c: "#94a3b8", w: 4 }, { pts: smp, c: "#e11d48", w: 2.5, line: false, dots: 2.6 }], { xr: [0, 360], yr: [lo - (hi - lo) * 0.08, hi + (hi - lo) * 0.08], xl: "θ₁, °", yl: cardan ? "ω₂/ω₁" : "ω₂/ω̄₂", lines: [{ y: 1, c: "#16a34a" }], fs: 17 });
        const b = num(P.beta, 20) * D2R, L_ = cardan ? [`cosβ = ${nf(Math.cos(b), 4)}`, `1/cosβ = ${nf(1 / Math.max(1e-6, Math.cos(b)), 4)}`, `Δθ max = ${nf(CJ.dth, 2)}°`, `Цуглуулсан: ${nf(Math.min(cov, TAU) / TAU * 100, 0)} %`]
          : [`R₁ = ${nf(CH.R1, 1)} мм, R₂ = ${nf(CH.R2, 1)} мм`, `a = ${nf(CH.a, 1)} мм (${nf(CH.a / CHP, 2)}p)`, `1 − cos(π/z₁) = ${nf((1 - Math.cos(Math.PI / CH.z1)) * 100, 2)} %`, `Чанга салаа ${nf(CH.Ls / CHP, 2)}p`, `Цуглуулсан: ${nf(Math.min(cov, TAU) / TAU * 100, 0)} %`];
        L_.forEach((t, i) => txt(c, t, 720, 80 + i * 52, { f: F(19, 700) }));
      }
    });
  }
  function drawTach() {
    const m = mech(), s = m === "planet" ? pgState(nR) : null, nT = !run ? 0 : m === "planet" ? (s ? s.W[s.out] : 0) : m === "cardan" ? nR : nR * CH.z1 / CH.z2;
    tach.scr.set((c, W, H) => { txt(c, m === "planet" ? `Гаралт: ${PEN[s ? s.out : "c"] || "—"}` : "Гаралтын гол (дундаж)", W / 2, 22, { f: F(18, 700), c: "#94a3b8", a: "center" }); txt(c, `${nf(Math.abs(nT), 1)}`, W / 2, H * 0.58, { f: FM(48, 800), c: "#7dffb2", a: "center" }); txt(c, "эрг/мин", W - 10, H - 16, { f: F(16, 700), c: "#94a3b8", a: "right" }); });
  }
  const I = {
    title: "Механизмын хөдөлгөөн: гаригийн дамжуулга, Гукийн кардан, гинжин дамжуулга",
    goal: "Ил гаригийн дамжуулгын аль элементийг <b>түгжихээс</b> дамжуулах тоо, эргэлтийн чиглэл, моментын хуваарилалт өөрчлөгдөхийг <b>Виллисийн тэгшитгэлээр</b> урьдчилан тооцож тахометр, стробоор шалгах; <b>угсрагдах</b> ба <b>хөршийн</b> нөхцөлийг үнэлэх; <b>Гукийн карданы</b> жигд бус эргэлт (ω₂/ω₁ = cosβ/(1 − sin²β·sin²θ₁)) ба давхар үеийн нөхөлтийг, <b>роликтой гинжний</b> олон өнцөгтийн нөлөөг энкодероор хэмжих.",
    kit: ["Ил гаригийн дамжуулга m = 2 мм, b = 15 мм (сольж болох нар, гаригууд), түгжээ + реакцын ачааны эс", "Мотор (VFD) + моментийн мэдрэгч, нунтаг-соронзон тоормос", "Гукийн кардан (нэг ба давхар), β = 0–45°, энкодер 5000 имп/эрг", "Роликтой гинж 08B-1 (ISO 606), одод z = 9–57", "Лазер тахометр, стробоскоп 0.2–40 Гц"],
    theory: "<p><b>Виллис:</b> водилотой хамт эргэх координатад (n<sub>s</sub> − n<sub>c</sub>)/(n<sub>r</sub> − n<sub>c</sub>) = i₀ = −z<sub>r</sub>/z<sub>s</sub>. Титэм түгжвэл i<sub>sc</sub> = 1 + z<sub>r</sub>/z<sub>s</sub>; нар түгжвэл i<sub>rc</sub> = 1 + z<sub>s</sub>/z<sub>r</sub>; водило түгжвэл i<sub>sr</sub> = −z<sub>r</sub>/z<sub>s</sub> (урвуу); хоёр элемент холбовол i = 1. Коаксиаль нөхцөл z<sub>r</sub> = z<sub>s</sub> + 2z<sub>p</sub>, <b>угсрагдах</b> (z<sub>s</sub> + z<sub>r</sub>)/N ∈ ℤ, <b>хөрш</b> (z<sub>s</sub> + z<sub>p</sub>)·sin(π/N) &gt; z<sub>p</sub> + 2.</p>" +
      "<p><b>Момент:</b> T<sub>s</sub> + T<sub>c</sub> + T<sub>r</sub> = 0; T<sub>r</sub> = −i₀·η₀<sup>±1</sup>·T<sub>s</sub> (харьцангуй хөдөлгөөнд нар хөтлөх бол +1). Титэм түгжсэн, нар → водило: η = (1 + |i₀|·η₀)/(1 + |i₀|) — ердийн дамжуулгаас өндөр (η₀ = 0.97 — сургалтын утга).</p>" +
      "<p><b>Гукийн үе:</b> θ₁-ийг оролтын сэрээ тэнхлэгүүдийн хавтгайд перпендикуляр байрлалаас хэмжвэл tanθ₂ = tanθ₁·cosβ, ω₂/ω₁ = cosβ/(1 − sin²β·sin²θ₁): cosβ … 1/cosβ хооронд эргэлт тутамд 2 удаа хэлбэлзэнэ; фазын хамгийн их алдаа Δθ = atan((1 − cosβ)/(2√cosβ)); ε₂ = ω₁²·d(ω₂/ω₁)/dθ₁. Давхар үе тэнцүү өнцөгтэй, завсрын голын сэрээнүүд нэг хавтгайд (Z эсвэл W) бол хэлбэлзэл нөхөгдөнө; 90° зөрүүтэй бол cos²β … 1/cos²β болж давхарчлагдана.</p>" +
      "<p><b>Гинж (ISO 606, ISO 10823):</b> d = p/sin(180°/z); v = ω₁·R₁·cos φ, φ ∈ [−180°/z, 180°/z] ⇒ хурдны хэлбэлзэл 1 − cos(180°/z₁), хөвчийн өргөлт R(1 − cos(180°/z)). Холбоосын тоо L<sub>p</sub> = 2a/p + (z₁ + z₂)/2 + ((z₂ − z₁)/2π)²·p/a (тэгш тоо болгож a-г дахин тооцно). z₁ = z₂ ба чанга салааны урт p-ийн бүхэл тоо бол ω₂ тогтмол.</p>" +
      "<p><b>Строб:</b> f = n/60 үед тэмдэг хөлдөнө; f = n/(60k) (дэд гармоник) үед ч хөлдөх тул f-г хоёр дахин өсгөж шалгана.</p>",
    safety: "Эргэлдэх голууд, араа, гинжний ойролцоо сул хувцас, урт үс, бөгж зүүхгүй; хамгаалалтын тагийг хааж ажиллуулна; түгжээ, араа солихдоо моторыг унтрааж, VFD-г блоклоно (LOTO); стробоскопын анивчилт эргэлдэх хэсгийг «зогссон» мэт харагдуулах тул гараар хүрэхгүй; эпилепситэй хүмүүст 3–60 Гц анивчилт аюултай.",
    steps: ["Механизм, шүдний тоо, түгжээг сонгоод угсрагдах нөхцөлийг шалгана", "Моторыг асааж тахометрээр гаралтын хурдыг хэмжинэ", "Түгжээг 3 янзаар сольж i, η, реакцын моментыг Виллистэй тулгана", "Карданы β-г өөрчилж ω₂/ω₁-ийн хэлбэлзлийг энкодероор бүртгэнэ", "Гинжний z₁-ийг өөрчилж олон өнцөгтийн нөлөөг хэмжинэ", "Стробоор хурдыг хэмжиж дэд гармоникийг шалгана", "Дүгнэлт гаргана"],
    params: [
      { k: "mech", n: "Механизм", opts: [["planet", "Гаригийн дамжуулга"], ["cardan", "Гукийн кардан"], ["chain", "Роликтой гинж"]], v: "planet" },
      { k: "n1", n: "Оролтын хурд n₁", u: "эрг/мин", min: 30, max: 300, step: 10, v: 120 },
      { k: "lock", n: "Гариг: түгжээ", opts: Object.entries(PGL), v: "r" },
      { k: "inp", n: "Гариг: оролтын элемент", opts: [["s", "Нар"], ["c", "Водило"], ["r", "Титэм"]], v: "s" },
      { k: "zs", n: "Гариг: нарны шүд z_s", opts: [15, 16, 18, 20, 21, 24, 27, 30].map((v) => [v, String(v)]), v: 18 },
      { k: "zp", n: "Гариг: гаригийн шүд z_p", opts: [12, 14, 15, 16, 18, 20, 21, 24].map((v) => [v, String(v)]), v: 21 },
      { k: "np", n: "Гаригийн тоо N", opts: [[3, "3"], [4, "4"], [5, "5"]], v: 3 },
      { k: "n2", n: "Гариг (дифф.): титмийн хурд n₂", u: "эрг/мин", min: -200, max: 200, step: 10, v: 60 },
      { k: "TL", n: "Гаралтын ачааны момент T_L", u: "Н·м", min: 0, max: 30, step: 1, v: 5 },
      { k: "beta", n: "Кардан: тэнхлэгүүдийн өнцөг β", u: "°", min: 0, max: 40, step: 1, v: 25 },
      { k: "cj", n: "Кардан: зохион байгуулалт", opts: Object.entries(CJA), v: "single" },
      { k: "z1", n: "Гинж: хөтлөгч од z₁", opts: [9, 11, 13, 15, 17, 19, 21, 25].map((v) => [v, String(v)]), v: 11 },
      { k: "z2", n: "Гинж: хөтлөгдөгч од z₂", opts: [11, 17, 21, 25, 30, 38].map((v) => [v, String(v)]), v: 25 },
      { k: "ap", n: "Гинж: тэнхлэг хоорондын зай a", u: "p", min: 20, max: 34, step: 1, v: 26 },
      { k: "strobe", n: "Стробоскоп асаах", bool: true, v: false },
      { k: "fs", n: "Стробын давтамж f", u: "Гц", min: 0.2, max: 12, step: 0.05, v: 2 },
    ],
    actions: [{ k: "run", n: "Мотор асаах / зогсоох", icon: "play", pri: true }, { k: "rec", n: "Тахометр / энкодер бүртгэх", icon: "rec" }, { k: "strb", n: "Стробоор унших", icon: "eye" }, { k: "eval", n: "Дүгнэлт", icon: "board" }, { k: "clr", n: "Бүртгэл цэвэрлэх", icon: "reset" }],
    chart: { x: "i (Виллисийн онол)", y: "i (хэмжсэн)", type: "scatter", series: [{ n: "Хэмжилт", c: "#e11d48" }, { n: "y = x", c: "#94a3b8" }] },
    cols: ["Механизм", "Тохиргоо", "n₁, эрг/мин", "n₂, эрг/мин", "i хэмж.", "i онол", "Хэлбэлзэл, %", "Онол, %", "T_in / T_реакц, Н·м", "η, %"],
    view: { pos: [-3.6, 6.0, 11.0], target: [-4.6, 2.5, 0] },
    reset() { seed = newSeed(); R1 = rng(seed); run = false; nR = 0; recs = []; resetSmp(); X.act("run", { on: false }); pgKey = ""; chKey = ""; buildPG(); buildCH(); cjTheory(); CJ.t = 0; poseCJ(0); poseCH(CH.t1, CH.t2); focus(); setChart(); X.result(null); drawBoard(); drawTach(); },
    onParam(k) {
      if (k === "mech") { focus(); resetSmp(); setChart(); }
      if (k === "zs" || k === "zp" || k === "np") { buildPG(); if (run && !canRun()) { run = false; X.act("run", { on: false }); } }
      if (k === "lock" || k === "inp") { if (run && !canRun()) { run = false; X.act("run", { on: false }); } pose(true); }
      if (k === "beta" || k === "cj") { cjTheory(); resetSmp(); setChart(); poseCJ(CJ.t); }
      if (k === "z1" || k === "z2" || k === "ap") { buildCH(); resetSmp(); setChart(); if (mech() === "chain") focus(); }
      if (k === "n1") resetSmp();
      if (k === "strobe" && !P.strobe) strobeM.emissiveIntensity = 0;
      drawBoard();
    },
    onAction(k) {
      if (k === "run") { if (!run && !canRun()) return; run = !run; X.act("run", { on: run }); resetSmp(); if (run) X.step(0); }
      else if (k === "rec") record(); else if (k === "strb") strobeRead(); else if (k === "eval") evaluate();
      else if (k === "clr") { recs = []; X.clearRows(); resetSmp(); setChart(); X.result(null); }
    },
    tick(dt) {
      dt = Math.min(dt, 0.05);   // кадрын алхмын хязгаар (таб буцаж ирэх үед үсрэхгүй)
      const tgt = run ? num(P.n1, 120, 30, 300) : 0; nR += (tgt - nR) * (1 - Math.exp(-dt / 0.5)); if (!run && nR < 0.05) nR = 0; simT += dt;
      const m = mech(), w = nR * TAU / 60;
      // гариг
      if (PGc && pgSpeeds(nR, PW) && (PGc.asm && PGc.nb || !run)) { S.s += PW.s * TAU / 60 * dt; S.c += PW.c * TAU / 60 * dt; S.r += PW.r * TAU / 60 * dt; }
      // кардан ба гинж (энкодерын дээж — зөвхөн хурд тогтворжсон үед, дэд алхмаар)
      const sam = run && nR > 0.9 * tgt;
      const nc = Math.max(1, Math.ceil(w * dt / (1.5 * D2R))); for (let i = 0; i < nc; i++) { CJ.t += w * dt / nc; const o = CJ.unwrap(cjOut(CJ.t)); if (sam && m === "cardan") encSample(CJ.t, o, 0, 1); }
      chStep(w, dt, sam && m === "chain");
      // строб: харагдах төлөвийг зөвхөн анивчих агшинд шинэчилнэ
      const f = num(P.fs, 2, 0.2, 40), fi = Math.floor(simT * f);
      const flash = !P.strobe || fi !== flashI; if (P.strobe) { strobeM.emissiveIntensity = fi !== flashI ? 3 : Math.max(0, strobeM.emissiveIntensity - dt * 30); } flashI = fi;
      if (flash) { SV.s = S.s; SV.c = S.c; SV.r = S.r; CJ.tv = CJ.t; CH.v1s = CH.t1; CH.v2s = CH.t2; pose(false); poseCJ(CJ.tv); poseCH(CH.t1, CH.t2); }
      if (gB(dt)) { drawBoard(); drawTach(); setL(lbl, m === "planet" ? `${PGL[P.lock] || ""} · i = ${(() => { const s = pgState(1); if (!s || P.lock === "diff") return "—"; const no = s.W[s.out]; return Math.abs(no) > 1e-9 ? nf((s.W[P.inp] ?? 1) / no, 3) : "∞"; })()}` : m === "cardan" ? `β = ${num(P.beta, 20)}° · ω₂/ω₁ = ${nf(cjRatio(CJ.t), 3)}` : `z₁/z₂ = ${CH.z1}/${CH.z2} · ω₂/ω̄₂ = ${nf(CH.v2 / Math.max(1e-9, CH.v1) / (CH.z1 / CH.z2), 3)}`); }
      if (gS(dt) && m !== "planet" && smp.length) X.plotSet(1, smp.slice());
    },
    read() {
      const m = mech(), s = pgState(nR);
      if (m === "planet") return [["Мотор", run ? `${nf(nR, 0)} эрг/мин` : "зогссон", ""], ["n нар / водило / титэм", s ? `${nf(s.W.s, 1)} / ${nf(s.W.c, 1)} / ${nf(s.W.r, 1)}` : "—", "эрг/мин"], ["T нар / водило / титэм", s ? `${nf(s.Tq.s, 2)} / ${nf(s.Tq.c, 2)} / ${nf(s.Tq.r, 2)}` : "—", "Н·м"], ["η", s ? nf(s.eta * 100, 1) : "—", "%"], ["Угсрагдах / хөрш", PGc ? `${PGc.asm ? "✓" : "✗"} / ${PGc.nb ? "✓" : "✗"}` : "—", ""]];
      if (m === "cardan") return [["Мотор", run ? `${nf(nR, 0)} эрг/мин` : "зогссон", ""], ["θ₁", nf(((CJ.t * R2D) % 360 + 360) % 360, 0), "°"], ["ω₂/ω₁ (агшин)", nf(cjRatio(CJ.t), 4), ""], ["Энкодерын өгөгдөл", nf(Math.min(cov, TAU) / TAU * 100, 0), "%"]];
      return [["Мотор", run ? `${nf(nR, 0)} эрг/мин` : "зогссон", ""], ["L_p / a", `${CH.Lp} / ${nf(CH.a, 1)}`, "холбоос / мм"], ["ω₂/ω̄₂ (агшин)", nf(CH.v2 / Math.max(1e-9, CH.v1) / (CH.z1 / CH.z2), 4), ""], ["Энкодерын өгөгдөл", nf(Math.min(cov, TAU) / TAU * 100, 0), "%"]];
    },
    busy: () => run,
    snap: () => ({ seed, run, recs: recs.slice(-30) }),
    load(s) { if (!s) return; seed = num(s.seed, seed) >>> 0; R1 = rng(seed); recs = Array.isArray(s.recs) ? s.recs.filter((r) => r && typeof r.m === "string" && typeof r.cfg === "string").slice(-30) : []; buildPG(); buildCH(); cjTheory(); if (!!s.run !== run) { run = !!s.run && canRun(); X.act("run", { on: run }); } resetSmp(); focus(); setChart(); },
    dispose() { [mSun, mPl, mRing, mCar, mBad, mSh, mYk, mX, mSp, mRol, mPlt, strobeM, dMat].forEach((m) => m.dispose()); dtex.dispose(); rolG.dispose(); },
  };
  // үргэлжилсэн (unwrap) гаралтын өнцөг
  CJ.unwrap = (o) => { CJ.unw += wrapPi(o - CJ.prev); CJ.prev = o; return CJ.unw; };
  shadow(fr); shadow(cj);
  return I;
};

/* ======================= flow — гидравлик вандан: Вентури, ISO 5167 диафрагм, ротаметр, жинлэх сав ======================= */
// Сонгодог Вентури D = 25, d = 14 мм (β = 0.56): 0–10 цилиндр, 10–40 нарийсах (21°), 40–54 хоолой (L = d), 54–98.8 тэлэх (14°), цааш цилиндр
const VTAP = [["A", 0], ["B", 22], ["C", 32], ["D", 47], ["E", 64], ["F", 76], ["G", 88], ["H", 130]], FD_ = 25, FDT = 14;
const vDia = (x) => x <= 10 ? 25 : x <= 40 ? 25 - 11 * (x - 10) / 30 : x <= 54 ? 14 : x <= 98.8 ? 14 + 2 * (x - 54) * Math.tan(7 * D2R) : 25;
const rhoW = (t) => 1000 * (1 - (t + 288.9414) / (508929.2 * (t + 68.12963)) * (t - 3.9863) ** 2);   // Тиссен
const muW = (t) => 2.414e-5 * 10 ** (247.8 / (t + 133.15));                                           // Фогель, Па·с
// ISO 5167-2:2003 Ридер-Харрис/Галлахерын тэгшитгэл (D < 71.12 мм-ийн нэмэлт гишүүнтэй); цорго: corner L₁ = L₂′ = 0, D–D/2 L₁ = 1, L₂′ = 0.47, фланц 25.4/D
function rhgC(b, Re, Dmm, taps) {
  const L1 = taps === "corner" ? 0 : taps === "flange" ? 25.4 / Dmm : 1, L2 = taps === "corner" ? 0 : taps === "flange" ? 25.4 / Dmm : 0.47, R = Math.max(Re, 500), A = (19000 * b / R) ** 0.8, M2 = 2 * L2 / (1 - b);
  let C = 0.5961 + 0.0261 * b * b - 0.216 * b ** 8 + 0.000521 * (1e6 * b / R) ** 0.7 + (0.0188 + 0.0063 * A) * b ** 3.5 * (1e6 / R) ** 0.3 + (0.043 + 0.080 * Math.exp(-10 * L1) - 0.123 * Math.exp(-7 * L1)) * (1 - 0.11 * A) * b ** 4 / (1 - b ** 4) - 0.031 * (M2 - 0.8 * M2 ** 1.1) * b ** 1.3;
  if (Dmm < 71.12) C += 0.011 * (0.75 - b) * (2.8 - Dmm / 25.4);
  return C;
}
const lossO = (b, C) => { const s = Math.sqrt(1 - b ** 4 * (1 - C * C)); return (s - C * b * b) / (s + C * b * b); };   // ISO 5167-2 §5.4: Δϖ/Δp
// ротаметр: зэвэрдэггүй хөвүүр Ø16 мм, V_f = 2.2 см³, ρ_f = 7900 кг/м³; конус шил Ø(16.4 + 0.054·h) мм, h = 0…250 мм; C_r(Re) — сургалтын загвар
const rotA = (h) => Math.PI / 4 * ((16.4 + 0.054 * h) ** 2 - 256) * 1e-6, ROTK = (rho) => Math.sqrt(2 * G0 * 2.2e-6 * (7900 - rho) / (rho * Math.PI / 4 * 0.016 ** 2));
function rotQ(h, rho, mu) { const A = rotA(h), K = ROTK(rho), dh = (0.4 + 0.054 * h) / 1000; let Q = 0.74 * A * K; for (let i = 0; i < 4; i++) { const Re = rho * (Q / A) * dh / mu; Q = (0.76 - 0.13 * Math.exp(-Re / 1800)) * A * K; } return Q; }
function rotH(Q, rho, mu) { if (Q <= 0) return 0; let a = 0, b = 262; for (let i = 0; i < 36; i++) { const m = (a + b) / 2; if (rotQ(m, rho, mu) < Q) a = m; else b = m; } return (a + b) / 2; }
const rotScale = (h) => 0.745 * rotA(h) * ROTK(998.2) * 60000;   // үйлдвэрийн шкал (л/мин): 20 °C ус, C_r = 0.745 тогтмол гэж шугамчилсан

M.flow = (X) => {
  const P = X.p, VS = 0.02, YP = 2.75, ZP = 0.45, XV = -4.6, XO = -0.4, XR = 2.6, MX0 = -4.9, MY = 3.25, MSC = 0.0068, NT = 11;
  let seed = newSeed(), R1 = rng(seed), RN = rng(seed ^ 0x51ed27), ck = 1, pump = false, Qc = 0, bled = false, air = [], lev = new Float32Array(NT), hRot = 0, bleedT = 0, data = [], last = null, wt = null, wtLast = null, simT = 0, offS = false;
  const gS = gate(6), gB = gate(4), TAPX = VTAP.map(([, x]) => XV + x * VS).concat([XO - FD_ * VS, XO + FD_ * VS / 2, XO + 6 * FD_ * VS]);
  const beta = () => (P.bo === "0.7" ? 0.7 : 0.6), taps = () => (P.tp === "corner" || P.tp === "flange" ? P.tp : "dd2");
  // phys(Q) — тогтсон урсгалын загвар; tick-д санах ой шинээр авахгүйн тулд нэг PH объектод бичнэ (H — мм ус)
  const o3 = [0, 0, 0];
  // диафрагмын ирмэгийн мохоошрол (r_k/d ≈ 0.002…0.004, жижиг D-д ISO-ийн 0.0004d-ээс их) C-г 1–2 %-иар өсгөнө — seed-ээр (сургалтын утга)
  const edgeK = () => 1 + clamp(0.012 + 0.005 * rng(seed ^ 0x7f4a7c15).g(), 0.002, 0.03);
  const PH = { tw: 20, rho: 998, mu: 1e-3, Q: 0, v1: 0, vt: 0, Re: 0, CdV: 0, dhV: 0, xiV: 0, C: 0.6, E: 1, Ao: 0, At: 0, dhO: 0, xiO: 0, hf: 0, H: new Float64Array(NT), ok: false, ReMin: 5000, hR: 0 };
  function phys(Qls) {
    const tw = num(P.tw, 20, 5, 40), rho = rhoW(tw), mu = muW(tw), Q = Math.max(0, fin(Qls)) / 1000, D = FD_ / 1000, A1 = Math.PI * D * D / 4, v1 = Q / A1, Re = rho * v1 * D / mu, At = Math.PI * (FDT / 1000) ** 2 / 4;
    const CdV = clamp(0.985 - 3.0 / Math.sqrt(Math.max(Re, 100)), 0.8, 0.99), q2 = Q * Q / (2 * G0), iA1 = 1 / (A1 * A1), iAt = 1 / (At * At), dhV = q2 * (iAt - iA1) / (CdV * CdV), xiV = 0.10 + 0.5 / Math.max(Re, 100) ** 0.25, hA = pump ? 0.47 : 0.06, H = PH.H;
    for (let i = 0; i < 8; i++) { const x = VTAP[i][1], Ai = Math.PI * (vDia(x) / 1000) ** 2 / 4, iA = 1 / (Ai * Ai);
      if (x <= 47) { const f = (iA - iA1) / (iAt - iA1); H[i] = hA - q2 * (iA - iA1) * (1 + f * (1 / (CdV * CdV) - 1)); }
      else { const g = clamp((iAt - iA) / (iAt - iA1), 0, 1); H[i] = hA - dhV + dhV * (1 - xiV) * g ** 1.15; } }
    const b = beta(), d = b * D, Ao = Math.PI * d * d / 4, E = 1 / Math.sqrt(1 - b ** 4), C = rhgC(b, Re, FD_, taps()) * ck, dhO = (Q / (C * E * Ao)) ** 2 / (2 * G0), xiO = lossO(b, C);
    const f = Re < 2300 ? 64 / Math.max(Re, 1) : 0.316 / Re ** 0.25, hf = f * (0.6 / D) * v1 * v1 / (2 * G0);
    H[8] = H[7] - hf; H[9] = H[8] - dhO; H[10] = H[8] - xiO * dhO - f * (0.15 / D) * v1 * v1 / (2 * G0);
    for (let i = 0; i < NT; i++) H[i] *= 1000;
    const ReMin = b > 0.56 ? 16000 * b * b : 5000;
    PH.tw = tw; PH.rho = rho; PH.mu = mu; PH.Q = Q; PH.v1 = v1; PH.vt = Q / At; PH.Re = Re; PH.CdV = CdV; PH.dhV = dhV; PH.xiV = xiV; PH.C = C; PH.E = E; PH.Ao = Ao; PH.At = At; PH.dhO = dhO; PH.xiO = xiO; PH.hf = hf; PH.ok = Re >= ReMin; PH.ReMin = ReMin; PH.hR = rotH(Q, rho, mu);
    return PH;
  }
  /* --- вандан, насос --- */
  const bench = X.rbox(11.4, 1.9, 3.4, 0.1, "#6b8aa8", { r: 0.55 }); X.add(bench, 0, 0, 0); X.tag(bench, "Гидравлик вандан: шилэн хуванцар их бие, доод нөөцийн сав, төвөөс зугтах насос 0.25 кВт");
  const top = X.box(11.0, 0.04, 3.0, "#58779a", { r: 0.6 }); X.add(top, 0, 1.9, 0);
  const pm = X.cyl(0.34, 0.34, 0.8, "#1d4ed8", { m: 0.4, r: 0.4 }); pm.rotation.z = Math.PI / 2; X.add(pm, -4.7, 2.3, 1.15); X.tag(pm, "Насос — дарж асаах/унтраах", () => I.onAction("pump"));
  const vol = X.cyl(0.42, 0.42, 0.3, "#334155", { m: 0.5, r: 0.4 }); vol.rotation.x = Math.PI / 2; X.add(vol, -5.3, 2.3, 1.0);
  X.add(X.tube([[-5.3, 2.3, 0.85], [-5.4, 2.6, ZP + 0.2], [-5.25, YP, ZP], [XV - 0.3, YP, ZP]], 0.13, "#475569", { m: 0.4 }));
  const glass = X.glass(), acr = X.mat("#8ec5ee", { op: 0.4, r: 0.12, side: 2 });
  // Вентури (акрил Lathe, ×2 масштаб) ба хоолойнууд
  const vprof = []; for (let x = 0; x <= 140; x += 2) vprof.push([vDia(x) / 2 * VS + 0.03, x * VS]); const vin = vprof.slice().reverse().map(([r, y]) => [r - 0.03, y]);
  const ven = X.lathe(vprof.concat(vin), acr, { seg: 32 }); ven.rotation.z = -Math.PI / 2; ven.renderOrder = 4; X.add(ven, XV, YP, ZP); X.tag(ven, "Сонгодог Вентури (ISO 5167-4 хэлбэр): D = 25, d = 14 мм, β = 0.56, нарийсах 21°, тэлэх 14°");
  const pipe = (x0, x1, r = FD_ / 2 * VS + 0.03) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, x1 - x0, 24, 1, true), acr); m.rotation.z = -Math.PI / 2; m.position.set((x0 + x1) / 2, YP, ZP); m.renderOrder = 4; X.g.add(m); return m; };
  pipe(XV + 140 * VS, XO - 0.05); pipe(XO + 0.05, XR - 0.25);
  const plateG = new T.LatheGeometry([new T.Vector2(beta() * FD_ / 2 * VS, 0), new T.Vector2(FD_ / 2 * VS + 0.12, 0), new T.Vector2(FD_ / 2 * VS + 0.12, 0.04), new T.Vector2(beta() * FD_ / 2 * VS, 0.04), new T.Vector2(beta() * FD_ / 2 * VS, 0)], 32);
  const plate = new T.Mesh(plateG, X.mat("#d1a054", { m: 0.85, r: 0.25 })); plate.rotation.z = -Math.PI / 2; plate.position.set(XO - 0.02, YP, ZP); X.g.add(plate); X.tag(plate, "Диафрагм (ISO 5167-2): хурц ирмэг, D–D/2 эсвэл булангийн цорго");
  [-1, 1].forEach((s) => { const f = X.cyl(0.42, 0.42, 0.08, "#94a3b8", { m: 0.7, r: 0.3 }); f.rotation.z = -Math.PI / 2; X.add(f, XO + (s < 0 ? -0.1 : 0.02), YP, ZP); });
  // ротаметр (босоо), гаргах хоолой
  X.add(X.tube([[XR - 0.25, YP, ZP], [XR + 0.05, YP, ZP], [XR + 0.25, 2.3, ZP], [XR + 0.5, 2.06, ZP], [XR + 0.7, 2.06, ZP]], 0.1, "#475569", { m: 0.4 }));
  const rotT = X.lathe([[0.17, 0], [0.26, 2.5], [0.2, 2.5], [0.11, 0]], acr, { seg: 24 }); rotT.renderOrder = 4; X.add(rotT, XR + 0.7, 2.1, ZP); X.tag(rotT, "Ротаметр (VDI/VDE 3513, анги 2.5): конус шилэн хоолой, зэвэрдэггүй хөвүүр, шкал 0–27 л/мин");
  const flt = X.lathe([[0, 0], [0.16, 0.05], [0.16, 0.1], [0.06, 0.3], [0, 0.3]], "#dc2626", { m: 0.6, seg: 20 }); X.add(flt, XR + 0.7, 2.03, ZP);
  const [scv, scx] = canvas(128, 512), stex = ctex(scv); scx.fillStyle = "#fffbeb"; scx.fillRect(0, 0, 128, 512);
  for (let q = 0; q <= 27; q++) { let lo = 0, hi = 262; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (rotScale(m) < q) lo = m; else hi = m; } const y = 512 - lo / 250 * 500 - 6; scx.fillStyle = "#111827"; scx.fillRect(0, y, q % 5 ? 30 : 56, q % 5 ? 2 : 4); if (q % 5 === 0) txt(scx, String(q), 64, y, { f: F(30, 800) }); }
  txt(scx, "л/мин", 64, 20, { f: F(22, 800), c: "#b91c1c" }); stex.needsUpdate = true;
  const scale = new T.Mesh(new T.PlaneGeometry(0.3, 2.5), new T.MeshBasicMaterial({ map: stex, toneMapped: false })); scale.position.set(XR + 0.28, 3.35, ZP + 0.05); X.g.add(scale);
  X.add(X.tube([[XR + 0.7, 4.6, ZP], [XR + 0.7, 4.85, ZP], [XR + 1.5, 4.85, ZP], [XR + 1.7, 3.6, -0.2], [XR + 1.75, 2.9, -0.5]], 0.12, "#475569", { m: 0.4 }));
  /* --- пьезометрийн самбар (11 хоолой, 0–500 мм) --- */
  const pb = X.rbox(NT * 0.46 + 0.6, 500 * MSC + 0.7, 0.1, 0.04, "#f8fafc", { r: 0.6 }); X.add(pb, MX0 + NT * 0.23, MY - 0.35, -1.05); X.tag(pb, "Пьезометрийн самбар: A–H Вентури, I–K диафрагм (D өмнө, D/2, 6D ард), мм ус");
  const [mcv, mcx] = canvas(1024, 768), mtex = ctex(mcv); mcx.fillStyle = "#ffffff"; mcx.fillRect(0, 0, 1024, 768);
  const MW = NT * 0.46 + 0.4, MH = 500 * MSC + 0.5, mpx = (x) => (x - (MX0 - 0.2)) / MW * 1024, mpy = (h) => 768 - (h * MSC + 0.25) / MH * 768;
  for (let h = 0; h <= 500; h += 10) { const y = mpy(h); mcx.fillStyle = h % 50 ? "#94a3b8" : "#0f172a"; mcx.fillRect(0, y, 1024, h % 50 ? 1 : 2); if (h % 50 === 0) txt(mcx, String(h), 6, y - 12, { f: F(20, 800) }); }
  "ABCDEFGHIJK".split("").forEach((n, i) => txt(mcx, n, mpx(MX0 + i * 0.46 + 0.23), 22, { f: F(28, 900), c: i < 8 ? "#1d4ed8" : "#b45309", a: "center" })); mtex.needsUpdate = true;
  const mscale = new T.Mesh(new T.PlaneGeometry(MW, MH), new T.MeshBasicMaterial({ map: mtex, toneMapped: false })); mscale.position.set(MX0 - 0.2 + MW / 2, MY - 0.25 + MH / 2, -0.99); X.g.add(mscale);
  const colG = new T.CylinderGeometry(0.045, 0.045, 1, 10); colG.translate(0, 0.5, 0); const colM = X.mat("#2563eb", { r: 0.3 }), cols = [];
  for (let i = 0; i < NT; i++) { const x = MX0 + i * 0.46 + 0.23, gl = X.cyl(0.07, 0.07, 500 * MSC + 0.1, glass, { seg: 10, open: true }); gl.renderOrder = 4; X.add(gl, x, MY - 0.05, -0.9);
    const c = new T.Mesh(colG, colM); c.position.set(x, MY, -0.9); c.scale.y = 0.001; X.g.add(c); cols.push(c);
    X.g.add(X.tube([[TAPX[i], YP + FD_ / 2 * VS, ZP], [TAPX[i], YP + 0.35, ZP - 0.1], [x, MY - 0.4, -0.6], [x, MY - 0.06, -0.9]], 0.022, "#cbd5e1", { r: 0.4, seg: 16 })); }
  /* --- жинлэх сав (3:1 хөшүүрэг), секундомер --- */
  const tank = X.box(2.6, 1.2, 1.6, "#e2e8f0", { op: 0.35 }); X.add(tank, 4.0, 1.94, -0.75); X.tag(tank, "Жинлэх сав: хөшүүргийн харьцаа 3:1 — өлгүүрт m кг жин = савд 3m кг ус");
  const wat = X.box(2.5, 1, 1.5, "#38bdf8", { op: 0.6 }); X.add(wat, 4.0, 1.96, -0.75); wat.scale.y = 0.001;
  const beam = new T.Group(); X.add(beam, 4.9, 1.45, 1.78); beam.add(X.box(2.2, 0.08, 0.08, "#334155", { m: 0.5 })); beam.children[0].position.x = -0.6;
  const hang = X.cyl(0.03, 0.03, 0.5, "#9ca3af", { m: 0.8 }); hang.position.set(0.45, -0.5, 0); beam.add(hang);
  const wD = X.cyl(0.18, 0.18, 0.1, "#475569", { m: 0.7, r: 0.3 }); wD.position.set(0.45, -0.55, 0); beam.add(wD); X.tag(beam, "3:1 хөшүүрэг ба жингийн өлгүүр — дарж жинлэлт эхлүүлнэ", () => I.onAction("weigh"));
  const sw = X.device({ w: 1.6, h: 0.9, d: 0.6, color: "#111827", screen: { w: 1.4, h: 0.55, y: 0.55, px: 320, bg: "#04130c" }, label: "СЕКУНДОМЕР", labelColor: "#94a3b8", labelY: 0.12 });
  X.add(sw.g, 4.55, 1.92, 1.05, -0.2); X.tag(sw.g, "Секундомер 0.01 с (хүний хариу үйлдлийн хоцрогдол ≈ 0.15 ± 0.06 с)");
  /* --- урсгалын бөөмс (хурдаар өнгөлсөн) --- */
  const NP = LOW() ? 700 : 1600, fl = dots(X, NP, { a: 0.9 }), pu = new Float32Array(NP), pr = new Float32Array(NP), pa = new Float32Array(NP), XA = XV - 0.2, XB = XR - 0.3;
  for (let i = 0; i < NP; i++) { pu[i] = R1(); pr[i] = Math.sqrt(R1()); pa[i] = R1() * TAU; fl.S[i] = 0.045; }
  const radAt = (x) => { const xm = (x - XV) / VS; if (xm >= 0 && xm <= 140) return vDia(xm) / 2; return FD_ / 2; };
  const lbl = X.label("", [XV + 1.4, YP + 0.7, ZP], { cls: "big" });
  function weigh() {
    if (!pump || Qc < 0.02) { X.note("Насос асаалттай, зарцуулалт тогтвортой байх ёстой", true); return; }
    if (wt && wt.ph > 0 && wt.ph < 3) { X.note("Жинлэлт явагдаж байна", true); return; }
    const mw = num(P.mw, 5, 2.5, 10); wt = { ph: 1, m: 0, mw, t: 0, tt: 0, e1: 0.15 + 0.06 * R1.g(), e2: 0.15 + 0.06 * R1.g(), Q0: num(P.Q, 0.25), disp: 0 }; X.step(2);
    X.note(`Гаргах хавхлагыг хаав — сав дүүрч, хөшүүрэг өргөгдөхөд секундомер эхэлнэ; дараа нь ${mw} кг жин тавина`);
  }
  function wStep(dt) {
    if (!wt) return; const ph = phys(Qc);
    if (wt.ph === 1 || wt.ph === 2) {
      if (Math.abs(num(P.Q, 0.25) - wt.Q0) > 1e-6 || !pump) { wt.ph = 3; X.note("Жинлэлтийн явцад зарцуулалт өөрчлөгдсөн — хэмжилт хүчингүй", true); return; }
      const mq = ph.rho * ph.Q; wt.m += mq * dt;
      // босго давсан агшинг алхам дотор шугаман интерполяцаар олно (кадрын алхам 0.5 с хүртэл том байж болно)
      if (wt.ph === 1 && wt.m >= 4.0) { wt.ph = 2; wt.t = mq > 0 ? (wt.m - 4.0) / mq : 0; }
      else if (wt.ph === 2) { wt.t += dt; if (wt.m >= 4.0 + 3 * wt.mw) { const tm = Math.max(0.5, wt.t - (mq > 0 ? (wt.m - 4.0 - 3 * wt.mw) / mq : 0) + wt.e2 - wt.e1); wt.tt = Math.round(tm * 100) / 100; wt.ph = 3; wtLast = { Q: 3 * wt.mw / ph.rho / wt.tt * 1000, t: wt.tt, mw: wt.mw, Qset: wt.Q0, rho: ph.rho };
        X.note(`Жинлэлт дууслаа: ${3 * wt.mw} кг ус / ${wt.tt.toFixed(2)} с → Q = ${wtLast.Q.toFixed(4)} л/с`); X.result(`<b>Жинлэх сав:</b> өлгүүрт ${wt.mw} кг → савд 3·${wt.mw} = ${3 * wt.mw} кг ус; секундомер t = ${wt.tt.toFixed(2)} с → Q<sub>m</sub> = ${nf(3 * wt.mw / wt.tt, 4)} кг/с, Q = Q<sub>m</sub>/ρ = <b>${wtLast.Q.toFixed(4)} л/с</b> (ρ = ${nf(ph.rho, 1)} кг/м³). Хариу үйлдлийн ±0.06 с алдаа ${nf(0.085 / wt.tt * 100, 2)} %-ийн хэмжилтийн тодорхойгүй байдал өгнө — урт хугацаа (их жин) сонго.`); } }
    } else if (wt.ph === 3) { wt.m = Math.max(0, wt.m - 6 * dt); if (wt.m <= 0) wt.ph = 0; }
  }
  function readCols() { return Array.from(lev, (v) => Math.round(v + 0.6 * RN.g())); }
  function record() {
    if (!pump) { X.note("Насос унтраалттай", true); return; }
    if (!wtLast || Math.abs(wtLast.Qset - num(P.Q, 0.25)) > 1e-6) { X.note("Энэ зарцуулалтад жинлэх савны хэмжилт хийгдээгүй — эхлээд «Жинлэх»", true); return; }
    const ph = phys(Qc), h = readCols(), off = h.some((v) => v < 5 || v > 498); if (off) X.note("Зарим багана шкалаас гарсан — зарцуулалтыг багасга эсвэл β-г өөрчил", true);
    const Q = wtLast.Q / 1000, Re = ph.rho * (Q / (Math.PI * 0.025 ** 2 / 4)) * 0.025 / ph.mu, dV = (h[0] - h[3]) / 1000, dO = (h[8] - h[9]) / 1000, bV = FDT / FD_;
    const xV = ph.At * Math.sqrt(2 * G0 * Math.max(0, dV) / (1 - bV ** 4)), xO = ph.E * ph.Ao * Math.sqrt(2 * G0 * Math.max(0, dO)), CdV = xV > 0 ? Q / xV : NaN, CO = xO > 0 ? Q / xO : NaN, Cth = rhgC(beta(), Re, FD_, taps()), rl = dO > 0 ? (h[8] - h[10]) / (h[8] - h[9]) : NaN, rlV = dV > 0 ? (h[0] - h[7]) / (h[0] - h[3]) : NaN;
    const rs = Math.round(rotScale(hRot) * 5) / 5;
    last = { Q: wtLast.Q, t: wtLast.t, Re, dV: dV * 1000, dO: dO * 1000, CdV, CO, Cth, rl, rlV, rs, ql: wtLast.Q * 60, xV, xO, h, bled, off, b: beta(), tp: taps(), ok: ph.ok, rlI: lossO(beta(), Cth) };
    data.push(last); if (data.length > 40) data.shift();
    X.row([+wtLast.Q.toFixed(4), +wtLast.t.toFixed(2), Math.round(Re), Math.round(dV * 1000), +CdV.toFixed(4), Math.round(dO * 1000), +CO.toFixed(4), +Cth.toFixed(4), Number.isFinite(rl) ? +rl.toFixed(3) : "—", rs, +(wtLast.Q * 60).toFixed(2)]);
    X.step(3); if (data.length >= 6) X.step(4); setChart();
    if (!ph.ok) X.note(`Re_D = ${Math.round(Re)} < ${Math.round(ph.ReMin)}: ISO 5167-2-ийн хүчинтэй мужаас доош (C-г тохируулгаар л тодорхойлно)`);
  }
  function setChart() {
    const cv = P.cv || "cdre";
    if (cv === "cdre") { X.chartCfg({ x: "Re_D (×1000)", y: "C_d", type: "both", series: [{ n: "Вентури C_d", c: "#2563eb" }, { n: "Диафрагм C", c: "#e11d48" }, { n: "ISO RHG", c: "#94a3b8" }] });
      const s = data.slice().sort((a, b) => a.Re - b.Re); X.plotSet(0, s.map((d) => [+(d.Re / 1000).toFixed(3), d.CdV])); X.plotSet(1, s.map((d) => [+(d.Re / 1000).toFixed(3), d.CO]));
      const th = []; for (let r = 2; r <= 26; r += 1) th.push([r, +rhgC(beta(), r * 1000, FD_, taps()).toFixed(4)]); X.plotSet(2, th); }
    else if (cv === "qsq") { X.chartCfg({ x: "A·√(2gΔh/(1 − β⁴)), л/с", y: "Q (жинлэлт), л/с", type: "scatter", fit: true, series: [{ n: "Вентури", c: "#2563eb" }, { n: "Диафрагм", c: "#e11d48" }] }); X.plotSet(0, data.map((d) => [d.xV * 1000, d.Q])); X.plotSet(1, data.map((d) => [d.xO * 1000, d.Q])); }
    else if (cv === "prof") { X.chartCfg({ x: "x, мм (Вентурийн дагуу)", y: "(h − h_A)/(v_t²/2g)", type: "both", series: [{ n: "Хэмжсэн", c: "#e11d48" }, { n: "Бернулли (идеал)", c: "#94a3b8" }] });
      const ph = phys(Qc), vt2 = ph.vt ** 2 / (2 * G0) * 1000, h = last ? last.h : Array.from(lev); if (vt2 > 1) { X.plotSet(0, VTAP.map(([, x], i) => [x, +((h[i] - h[0]) / vt2).toFixed(4)])); const A1 = 1 / (25 ** 4); X.plotSet(1, VTAP.map(([, x]) => [x, +(-(1 / vDia(x) ** 4 - A1) / (1 / FDT ** 4 - A1)).toFixed(4)])); } else X.plotClear(); }
    else { X.chartCfg({ x: "Ротаметрийн шкал, л/мин", y: "Q (жинлэлт), л/мин", type: "scatter", fit: true, series: [{ n: "Тохируулга", c: "#16a34a" }] }); X.plotSet(0, data.map((d) => [d.rs, d.ql])); }
  }
  function evaluate() {
    if (data.length < 4) { X.note("Дор хаяж 4 өөр зарцуулалтад бүртгэнэ үү", true); return; }
    const fV = X.linfit(data.map((d) => [d.xV, d.Q / 1000])), fO = X.linfit(data.map((d) => [d.xO, d.Q / 1000])), fR = X.linfit(data.map((d) => [d.rs, d.ql]));
    const mean = (a) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length), dC = mean(data.map((d) => (d.CO - d.Cth) / d.Cth * 100)), rl = mean(data.filter((d) => Number.isFinite(d.rl)).map((d) => d.rl)), rlI = mean(data.map((d) => d.rlI)), rlV = mean(data.filter((d) => Number.isFinite(d.rlV)).map((d) => d.rlV));
    const Rs = data.map((d) => d.Re), span = Math.max(...Rs) / Math.max(1, Math.min(...Rs)), tmin = Math.min(...data.map((d) => d.t)), nOk = data.filter((d) => !d.off).length;
    let sc = 40 + Math.min(20, data.length * 3) + (span > 3 ? 10 : span > 2 ? 5 : 0) + (data.every((d) => d.bled) ? 10 : 0) + (tmin >= 30 ? 10 : tmin >= 15 ? 5 : 0) + (nOk === data.length ? 10 : 0);
    sc = clamp(Math.round(sc), 0, 100); X.step(5);
    X.result(`<b>Тохируулгын үр дүн (${data.length} цэг, Re<sub>D</sub> = ${Math.round(Math.min(...Rs))}…${Math.round(Math.max(...Rs))}):</b>` +
      tbl(["Хэмжүүр", "Налалт (C_d)", "R²", "Тайлбар"], [["Вентури", fV ? nf(fV.a, 4) : "—", fV ? fV.r2.toFixed(4) : "—", `C<sub>d</sub> Re-ээр өсөж ${nf(Math.min(...data.map((d) => d.CdV)), 3)}…${nf(Math.max(...data.map((d) => d.CdV)), 3)}; ISO 5167-4 (Re ≥ 2·10⁵) 0.995`],
        ["Диафрагм β = " + beta(), fO ? nf(fO.a, 4) : "—", fO ? fO.r2.toFixed(4) : "—", `RHG-ээс дунджаар ${sg(dC, 2)} % (ирмэгийн мохоошрол, D = 25 мм &lt; 50 мм — ISO-ийн мужаас гадуур тул тохируулга заавал)`], ["Ротаметр", fR ? `Q = ${nf(fR.a, 4)}·S ${fR.b < 0 ? "−" : "+"} ${nf(Math.abs(fR.b), 3)}` : "—", fR ? fR.r2.toFixed(4) : "—", "шкал (20 °C, шугамчилсан) бага урсгалд илүү заана"]]) +
      `Сэргэхгүй алдагдал: диафрагм Δϖ/Δp = ${nf(rl, 3)} (ISO 5167-2 томьёо ${nf(rlI, 3)}), Вентури ${nf(rlV * 100, 1)} % (ISO 5167-4: 5–20 %). Вентури ижил Δp-д ${nf(rl / Math.max(rlV, 1e-3), 1)} дахин бага энерги алдана. ` +
      (data.some((d) => !d.ok) ? "Зарим цэг ISO 5167-2-ийн Re-ийн хязгаараас доош — стандарт томьёог биш тохируулгын муруйг хэрэглэнэ. " : "") + (data.every((d) => d.bled) ? "" : "<b>Анхаар:</b> агаар гаргаагүй пьезометрийн заалт ашиглагдсан. ") + `<b>Оноо: ${sc}/100.</b>`);
  }
  // диафрагмын нүхний радиусыг β-д тааруулна (параметр нь үүсгэсний дараа онооддог тул reset-д ч дуудна)
  function setPlate() { const r = beta() * FD_ / 2 * VS, p = plateG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), rr0 = Math.hypot(x, z); if (rr0 < FD_ / 2 * VS) { const s = r / Math.max(rr0, 1e-6); p.setX(i, x * s); p.setZ(i, z * s); } } p.needsUpdate = true; plateG.computeVertexNormals(); }
  function drawSW() {
    const t = !wt ? 0 : wt.ph === 2 ? wt.t : wt.ph >= 3 || (wt.ph === 0 && wt.tt) ? wt.tt : 0, st = !wt || wt.ph === 0 ? (wt && wt.tt ? "ДУУССАН" : "БЭЛЭН") : wt.ph === 1 ? "ДҮҮРГЭЖ БАЙНА" : wt.ph === 2 ? "ХЭМЖИЖ БАЙНА" : "САВ ХООСЛОЖ БАЙНА";
    sw.scr.set((c, W, H) => { txt(c, st, W / 2, 20, { f: F(17, 800), c: wt && wt.ph === 2 ? "#fde047" : "#94a3b8", a: "center" }); txt(c, `${t.toFixed(2)} с`, W / 2, H * 0.62, { f: FM(46, 800), c: "#7dffb2", a: "center" }); });
  }
  const I = {
    title: "Шингэний механик: Вентури, диафрагм, ротаметрийн тохируулга, Бернулли",
    goal: "Гидравлик вандан дээр <b>8 пьезометртэй Вентури</b> хоолойн даралтын тархалтыг хэмжиж <b>Бернуллийн</b> ба тасралтгүйн тэгшитгэлийг шалгах; <b>жинлэх савны</b> (3:1 хөшүүрэг, секундомер) аргаар бодит зарцуулалтыг тодорхойлж Вентури, <b>ISO 5167-2 диафрагм</b>, <b>ротаметрийн</b> C<sub>d</sub>-г тохируулах, C<sub>d</sub>–Re хамаарал, Q–√Δh шугаман тохируулга, <b>сэргэхгүй даралтын алдагдлыг</b> стандарттай тулгах.",
    kit: ["Гидравлик вандан (насос 0.25 кВт, нөөцийн сав, тохируулах хавхлага)", "Сонгодог Вентури D 25 / d 14 мм, 8 цорго (A–H)", "Диафрагм β = 0.6 / 0.7, D–D/2 ба булангийн цорго, 6D-ийн цорго", "Ротаметр 0–27 л/мин", "11 хоолойт пьезометрийн самбар 0–500 мм", "Жинлэх сав 3:1 хөшүүрэгтэй, жин 2.5 / 5 / 10 кг, секундомер 0.01 с", "Термометр"],
    theory: "<p><b>Бернулли ба тасралтгүй байдал:</b> p/ρg + v²/2g + z = const, Q = A·v ⇒ h<sub>A</sub> − h<sub>i</sub> = (v<sub>i</sub>² − v<sub>A</sub>²)/2g. Идеал Вентурийн тархалт (h<sub>i</sub> − h<sub>A</sub>)/(v<sub>t</sub>²/2g) = −(1/A<sub>i</sub>² − 1/A<sub>A</sub>²)/(1/A<sub>t</sub>² − 1/A<sub>A</sub>²); тэлэх хэсэгт даралт бүрэн сэргэхгүй (зөрүүний 5–20 % алдагдана).</p>" +
      "<p><b>Зарцуулалт:</b> Q = C<sub>d</sub>·E·A<sub>t</sub>·√(2g·Δh), E = 1/√(1 − β⁴). Вентури: C<sub>d</sub> бага Re-д буурна (ISO 5167-4: Re<sub>D</sub> ≥ 2·10⁵ үед 0.995). <b>Диафрагм</b> (ISO 5167-2:2003) — Ридер-Харрис/Галлахер: C = 0.5961 + 0.0261β² − 0.216β⁸ + 0.000521(10⁶β/Re<sub>D</sub>)<sup>0.7</sup> + (0.0188 + 0.0063A)β<sup>3.5</sup>(10⁶/Re<sub>D</sub>)<sup>0.3</sup> + (0.043 + 0.080e<sup>−10L₁</sup> − 0.123e<sup>−7L₁</sup>)(1 − 0.11A)β⁴/(1 − β⁴) − 0.031(M₂′ − 0.8M₂′<sup>1.1</sup>)β<sup>1.3</sup>, A = (19000β/Re<sub>D</sub>)<sup>0.8</sup>, M₂′ = 2L₂′/(1 − β); D &lt; 71.12 мм үед + 0.011(0.75 − β)(2.8 − D/25.4). Хүчинтэй: Re<sub>D</sub> ≥ 5000 (β ≤ 0.56), ≥ 16000β² (β &gt; 0.56); D ≥ 50 мм — вандангийн 25 мм хоолой стандартаас бага тул заавал тохируулна.</p>" +
      "<p><b>Сэргэхгүй алдагдал (ISO 5167-2 §5.4):</b> Δϖ/Δp = [√(1 − β⁴(1 − C²)) − Cβ²]/[√(1 − β⁴(1 − C²)) + Cβ²], D өмнөх ба 6D ардах цоргоор хэмжинэ.</p>" +
      "<p><b>Ротаметр:</b> хөвүүрийн тэнцвэр V<sub>f</sub>(ρ<sub>f</sub> − ρ)g = ΔpA<sub>f</sub> ⇒ Q = C<sub>r</sub>·A<sub>a</sub>(h)·√(2gV<sub>f</sub>(ρ<sub>f</sub> − ρ)/(ρA<sub>f</sub>)), A<sub>a</sub> — цагираг зай; C<sub>r</sub> нь зуурамтгай чанар, Re-ээс хамаарна (сургалтын загвар). <b>Жинлэх сав:</b> Q = 3m/(ρ·t); секундомерын хариу үйлдлийн алдаа (≈ ±0.06 с) харьцангуй бага байхын тулд t ≥ 30 с.</p>",
    safety: "Цахилгаан залгуур, насосны унтраалгыг хуурай гараар; шалан дээрх усыг арчиж хальтрахаас сэргийлнэ; насосыг хавхлагыг бүрэн хааж удаан ажиллуулахгүй (халалт); жинлэх савны хөшүүрэгт гар хавчуулахгүй; пьезометрээс агаар гаргахдаа хавхлагыг аажим нээнэ.",
    steps: ["Насосыг асааж Q = 0 үед багануудыг тэнцүүлж агаар гаргана", "Хавхлагаар зарцуулалт тавина", "Жинлэх савны 3:1 хөшүүрэг ба секундомероор Q-г хэмжинэ", "Пьезометр, ротаметрийг уншиж бүртгэнэ", "6–8 зарцуулалтад давтаж C_d–Re, Q–√Δh байгуулна", "Сэргэхгүй алдагдлыг ISO 5167-тай тулгаж дүгнэнэ"],
    params: [
      { k: "Q", n: "Хавхлагаар тавих зарцуулалт", u: "л/с", min: 0, max: 0.45, step: 0.01, v: 0.25 },
      { k: "bo", n: "Диафрагмын β = d/D", opts: [["0.6", "β = 0.60 (d = 15.0 мм)"], ["0.7", "β = 0.70 (d = 17.5 мм)"]], v: "0.7" },
      { k: "tp", n: "Диафрагмын цорго", opts: [["dd2", "D ба D/2"], ["corner", "Булангийн"], ["flange", "Фланцын (25.4 мм)"]], v: "dd2" },
      { k: "mw", n: "Өлгүүрийн жин m (ус = 3m)", opts: [[2.5, "2.5 кг (7.5 кг ус)"], [5, "5 кг (15 кг ус)"], [10, "10 кг (30 кг ус)"]], v: 5 },
      { k: "tw", n: "Усны температур", u: "°C", min: 8, max: 35, step: 1, v: 18 },
      { k: "acc", n: "Хугацааны хурдасгал (жинлэлт)", u: "×", min: 1, max: 20, step: 1, v: 8 },
      { k: "cv", n: "График", opts: [["cdre", "C_d – Re"], ["qsq", "Q – A√(2gΔh/(1−β⁴))"], ["prof", "Вентурийн даралтын тархалт"], ["rot", "Ротаметрийн тохируулга"]], v: "cdre" },
    ],
    actions: [{ k: "pump", n: "Насос асаах / унтраах", icon: "bolt", pri: true }, { k: "bleed", n: "Пьезометрээс агаар гаргах", icon: "drop" }, { k: "weigh", n: "Жинлэх (3:1, секундомер)", icon: "timer" }, { k: "rec", n: "Заалт бүртгэх", icon: "rec" }, { k: "eval", n: "Тохируулга, дүгнэлт", icon: "board" }, { k: "clr", n: "Бүртгэл цэвэрлэх", icon: "reset" }],
    chart: { x: "Re_D (×1000)", y: "C_d", type: "both", series: [{ n: "Вентури C_d", c: "#2563eb" }, { n: "Диафрагм C", c: "#e11d48" }, { n: "ISO RHG", c: "#94a3b8" }] },
    cols: ["Q жин, л/с", "t, с", "Re_D", "Δh_V A−D, мм", "C_d Вентури", "Δh_O I−J, мм", "C диафр.", "C ISO RHG", "Δϖ/Δp", "Ротаметр, л/мин", "Q, л/мин"],
    view: { pos: [0.2, 7.4, 13.2], target: [-0.4, 3.0, 0] },
    reset() {
      seed = newSeed(); R1 = rng(seed); RN = rng(seed ^ 0x51ed27); ck = edgeK(); pump = false; Qc = 0; bled = false; data = []; last = null; wt = null; wtLast = null; hRot = 0; X.act("pump", { on: false });
      air = Array.from({ length: NT }, () => (R1() < 0.45 ? (R1() < 0.5 ? -1 : 1) * (6 + 22 * R1()) : 0)); lev.fill(60); X.result(null); setPlate(); setChart();
    },
    onParam(k) {
      if (k === "bo") setPlate();
      if (k === "bo" || k === "tp" || k === "cv") setChart();
      if (k === "Q" && wt && (wt.ph === 1 || wt.ph === 2)) X.note("Зарцуулалт өөрчлөгдлөө — жинлэлт тасарна", true);
    },
    onAction(k) {
      if (k === "pump") { pump = !pump; X.act("pump", { on: pump }); if (pump) X.step(1); }
      else if (k === "bleed") { if (!pump) { X.note("Агаарыг насос асаалттай, хавхлага хаалттай (Q = 0) үед гаргана", true); return; } bleedT = 1.6; if (num(P.Q, 0) > 0.001) X.note("Q > 0 үед агаар гаргавал бөмбөлөг үлдэж магадгүй — хавхлагыг хааж давтана уу"); else { bled = true; X.step(0); } air = air.map((v) => (num(P.Q, 0) > 0.001 ? v * 0.35 : 0)); }
      else if (k === "weigh") weigh(); else if (k === "rec") record(); else if (k === "eval") evaluate();
      else if (k === "clr") { data = []; last = null; X.clearRows(); setChart(); X.result(null); }
    },
    tick(dt) {
      dt = Math.min(dt, 0.05);   // кадрын алхмын хязгаар (таб буцаж ирэх үед үсрэхгүй)
      simT += dt; const tgt = pump ? num(P.Q, 0.25, 0, 0.45) : 0; Qc += (tgt - Qc) * (1 - Math.exp(-dt / 0.8)); if (Qc < 1e-5) Qc = 0;
      const ph = phys(Qc), acc = num(P.acc, 8, 1, 20); wStep(Math.min(dt, 0.1) * acc);
      for (let i = 0; i < NT; i++) { const tg = clamp(ph.H[i] + (pump ? air[i] : 0), 0, 505), tau = air[i] ? 2.5 : 0.6; lev[i] += (tg - lev[i]) * (1 - Math.exp(-dt / tau)); cols[i].scale.y = Math.max(0.001, clamp(lev[i], 0, 500) * MSC); }
      hRot += (ph.hR - hRot) * (1 - Math.exp(-dt / 0.5)); flt.position.y = 2.03 + clamp(hRot, 0, 250) / 250 * 2.44 + (Qc > 0.01 ? 0.01 * Math.sin(simT * 23) : 0); flt.rotation.y += Qc * dt * 40;
      if (bleedT > 0) bleedT -= dt;
      // жинлэх сав, хөшүүрэг
      const m = wt ? wt.m : 0; wat.scale.y = Math.max(0.001, clamp(m / 60, 0, 1) * 1.05); wD.visible = !!wt && wt.ph === 2; wD.scale.y = wt ? wt.mw / 5 : 1;
      const up = wt && ((wt.ph === 1 && m >= 4) || wt.ph === 3); beam.rotation.z += ((up ? 0.06 : -0.06) - beam.rotation.z) * (1 - Math.exp(-dt / 0.25));
      // урсгалын бөөмс: тэнхлэгийн хурд v(x) = Q/A(x), профайл (1 − r²)^(1/7)-оор; диафрагмын ард вена контракт ба эргүүлэг
      const v1 = ph.v1, vis = 0.8, b = beta(), o = o3;
      fl.pts.visible = Qc > 0.003;
      if (fl.pts.visible) for (let i = 0; i < NP; i++) {
        const x = XA + pu[i] * (XB - XA), R = radAt(x), vx = v1 * (FD_ / 2) ** 2 / (R * R), dO = (x - XO) / (FD_ * VS), jet = dO > 0 && dO < 4 ? lerp(0.62 * b, 1, clamp((dO - 0.5) / 3.5, 0, 1)) : 1, inJ = pr[i] <= jet;
        const u = inJ ? vx / (jet * jet) * Math.pow(Math.max(0.02, 1 - (pr[i] / jet) ** 2), 1 / 7) * 1.2 : -0.15 * vx, sp = u * vis * dt / (XB - XA);
        pu[i] += sp; if (pu[i] > 1) { pu[i] -= 1; pr[i] = Math.sqrt(R1()); } if (pu[i] < 0) pu[i] += 1;
        const rr0 = pr[i] * R * VS * 0.92; pa[i] += dt * (inJ ? 0.3 : 2.0);
        fl.P[i * 3] = x; fl.P[i * 3 + 1] = YP + rr0 * Math.cos(pa[i]); fl.P[i * 3 + 2] = ZP + rr0 * Math.sin(pa[i]);
        heatS(Math.abs(u) / Math.max(0.3, ph.vt * 1.25), o); fl.C[i * 3] = o[0]; fl.C[i * 3 + 1] = o[1]; fl.C[i * 3 + 2] = o[2]; fl.S[i] = 0.05;
      }
      fl.upd(dt);
      if (gS(dt)) { drawSW(); setL(lbl, !pump ? "Насос унтраалттай" : `Q = ${nf(Qc, 3)} л/с · Re_D = ${Math.round(ph.Re)} · v_t = ${nf(ph.vt, 2)} м/с`); }
      if (gB(dt) && P.cv === "prof" && !last) setChart();
    },
    read() {
      const ph = phys(Qc), h = Array.from(lev, (v) => Math.round(v));
      return [["Q (хавхлага)", nf(Qc, 3), "л/с"], ["Re_D", String(Math.round(ph.Re)), ""], ["h_A … h_H", h.slice(0, 8).join(" "), "мм"], ["h_I / h_J / h_K", h.slice(8).join(" / "), "мм"], ["Ротаметр", `${nf(hRot, 0)} мм · ${nf(rotScale(hRot), 1)}`, "л/мин"],
        ["Жинлэх сав", wt ? `${nf(wt.m, 1)} кг` : "хоосон", ""], ["Сүүлийн Q (жин)", wtLast ? wtLast.Q.toFixed(4) : "—", "л/с"], ["Агаар", bled ? "гаргасан" : "гаргаагүй", ""]];
    },
    busy: () => pump || !!(wt && wt.ph > 0),
    snap: () => ({ seed, pump, bled, air, data: data.slice(-20), wtLast }),
    load(s) {
      if (!s) return; seed = num(s.seed, seed) >>> 0; R1 = rng(seed); RN = rng(seed ^ 0x51ed27); ck = edgeK(); pump = !!s.pump; X.act("pump", { on: pump }); bled = !!s.bled;
      air = Array.isArray(s.air) && s.air.length === NT ? s.air.map((v) => num(v, 0, -40, 40)) : air; data = Array.isArray(s.data) ? s.data.filter((d) => d && Number.isFinite(d.Q) && Array.isArray(d.h) && d.h.length === NT && d.h.every(Number.isFinite)).slice(-20) : [];
      wtLast = s.wtLast && Number.isFinite(s.wtLast.Q) ? { Q: num(s.wtLast.Q, 0), t: num(s.wtLast.t, 0), mw: num(s.wtLast.mw, 5), Qset: num(s.wtLast.Qset, 0), rho: num(s.wtLast.rho, 998) } : null; last = data[data.length - 1] || null; setChart();
    },
    dispose() { stex.dispose(); mtex.dispose(); plateG.dispose(); colG.dispose(); },
  };
  shadow(bench);
  return I;
};

/* ======================= fin — дулаан дамжуулалт: салхин суваг, саваа сэрвээ, бөөгнөрсөн хөргөлт, 2D радиатор ======================= */
// Материалын шинж (20–100 °C-ийн дундаж, гарын авлагын утга; POM — сургалтын утга): k Вт/(м·K), ρ кг/м³, c Ж/(кг·K)
const FMAT = {
  cu: { n: "Зэс C11000", s: "Cu", k: 386, rho: 8933, c: 385 },
  br: { n: "Гууль CuZn37", s: "CuZn37", k: 110, rho: 8440, c: 377 },
  al: { n: "Хөнгөн цагаан 6082-T6", s: "Al 6082", k: 170, rho: 2700, c: 900 },
  ss: { n: "Зэвэрдэггүй ган AISI 304", s: "AISI 304", k: 16.2, rho: 7900, c: 500 },
  pom: { n: "Полиацетал POM-C", s: "POM", k: 0.31, rho: 1410, c: 1470 },
};
const PATM = 86500;   // Улаанбаатар (≈ 1350 м) — агаарын даралт, Па
// агаарын шинж T (K)-д: μ, k — Сазерланд; ρ — идеал хий; o-д бичнэ (санах ой авахгүй)
function airP(Tk, o) { const t = Tk / 273.15; o.mu = 1.716e-5 * t ** 1.5 * 383.55 / (Tk + 110.4); o.k = 0.0241 * t ** 1.5 * 467.15 / (Tk + 194); o.rho = PATM / (287.05 * Tk); o.cp = 1007; o.nu = o.mu / o.rho; o.Pr = o.mu * o.cp / o.k; o.al = o.k / (o.rho * o.cp); return o; }
const nuCB = (Re, Pr) => (Re <= 0 ? 0 : 0.3 + 0.62 * Math.sqrt(Re) * Pr ** (1 / 3) / (1 + (0.4 / Pr) ** (2 / 3)) ** 0.25 * (1 + (Re / 282000) ** 0.625) ** 0.8);   // Черчилль–Бернштейн, хөндлөн урсгал дахь цилиндр
const nuCC = (Ra, Pr) => (0.60 + 0.387 * Math.max(Ra, 0) ** (1 / 6) / (1 + (0.559 / Pr) ** (9 / 16)) ** (8 / 27)) ** 2;   // Черчилль–Чу, хэвтээ цилиндр
const nuWh = (Re, Pr, mr) => (Re <= 0 ? 2 : 2 + (0.4 * Math.sqrt(Re) + 0.06 * Re ** (2 / 3)) * Pr ** 0.4 * mr ** 0.25);   // Уитакер, бөмбөрцөг
const nuSN = (Ra, Pr) => 2 + 0.589 * Math.max(Ra, 0) ** 0.25 / (1 + (0.469 / Pr) ** (9 / 16)) ** (4 / 9);   // Черчилль, бөмбөрцөг (чөлөөт)
const nuVP = (Ra, Pr) => (0.825 + 0.387 * Math.max(Ra, 0) ** (1 / 6) / (1 + (0.492 / Pr) ** (9 / 16)) ** (8 / 27)) ** 2;   // Черчилль–Чу, босоо хавтан
const nuFP = (Re, Pr) => (Re <= 0 ? 0 : Re < 5e5 ? 0.664 * Math.sqrt(Re) * Pr ** (1 / 3) : (0.037 * Re ** 0.8 - 871) * Pr ** (1 / 3));   // хавтгай хавтан (дундаж)
const mix3 = (a, b) => Math.cbrt(a * a * a + b * b * b);   // хосолсон конвекц: Nu³ = Nu_F³ + Nu_N³
const hRad = (eps, Ts, Ta) => { const a = Ts + 273.15, b = Ta + 273.15; return eps * SB * (a * a + b * b) * (a + b); };
const HILP = [[0.4, 4, 0.989, 0.330], [4, 40, 0.911, 0.385], [40, 4000, 0.683, 0.466], [4000, 40000, 0.193, 0.618], [40000, 400000, 0.027, 0.805]];   // Хилперт: Nu = C·Reⁿ·Pr^⅓
const hilp = (Re) => { for (let i = 0; i < HILP.length; i++) if (Re < HILP[i][1]) return HILP[i]; return HILP[HILP.length - 1]; };
// саваа: Ø10 × 350 мм, 35 эс (Δx = 10 мм) + зэс халаагчийн блок (C_b, алдагдал G_b — сургалтын утга); 8 термопар 50 мм алхамтай
const FRD = 0.010, FRL = 0.350, FRN = 35, FRX = FRL / FRN, FCB = 46, FGB = 0.025, FTRIP = 130, FTCX = [0, 50, 100, 150, 200, 250, 300, 350];
// бөмбөрцөг Ø25 мм, 10 давхарга; радиатор: Al суурь 78 × 6 мм + 7 сэрвээ 2 × 40 мм (алхам 12 мм), Δx = 2 мм, урт 100 мм, эх үүсвэр 22 мм (TO-247)
const BSD = 0.025, BNR = 10;
const HX = 39, HZ = 23, HB = 3, HFC = [1, 7, 13, 19, 25, 31, 37], HDX = 0.002, HLZ = 0.1, HS0 = 14, HS1 = 24, HRTIM = 0.15, HTRIP = 125;
const clock = (s) => { s = Math.max(0, fin(s, 0)); return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`; };

M.fin = (X) => {
  const P = X.p, AP = {}, AQ = {}, o3 = [0, 0, 0], cc = new T.Color(), m4 = new T.Matrix4();
  const DXC = -2.3, DW = 3.8, DY0 = 2.9, DH = 3.8, DZ = 0.75, YR = 4.4, XR0 = DXC - DW / 2, VSZ = 0.05;   // суваг: төв x, өргөн, доод y, өндөр, хагас гүн; туршилтын өндөр; саваа эхлэх x; радиаторын эс (×2.5)
  const gV = gate(8), gB = gate(4), gC = gate(2), gH = gate(1);
  const COLS = {
    fin: ["Материал", "V, м/с", "Re_D", "θ_b, K", "m, 1/м", "h, Вт/(м²·K)", "h_c, Вт/(м²·K)", "Nu хэмж.", "Nu онол", "η_f", "Q_f, Вт", "Тогтсон"],
    lump: ["Материал", "V, м/с", "Re_D", "τ, с", "R² (ln θ)", "h бөөгн., Вт/(м²·K)", "Bi", "h Хейслер", "h онол", "Nu", "Бөөгнөрсөн загвар"],
    sink: ["Материал", "V, м/с", "Fo", "Δt, мс", "h, Вт/(м²·K)", "T эх үүсвэр, °C", "T max, °C", "R_th, K/Вт", "R_th аналит", "η сэрвээ", "Тогтсон"],
  };
  let seed = newSeed(), R1 = rng(seed), RN = rng(seed ^ 0x3c6ef372), RV = rng(seed ^ 0x1b873593);
  let on = false, trip = false, ff = 0, simT = 0, vk = 1, hk = 1, gbT = FGB, rate = NaN, rT = 0, rPrev = NaN, steady = false, wasSt = false, sawU = false, unstable = false, sAcc = 0;
  let dataF = [], dataL = [], dataS = [], fitF = null, lFit = null, hist = [[], []], biNow = NaN, hMx = 20, hMean = 20, lastPl = -1;
  const tcOff = new Float64Array(9);
  const part = () => (P.part === "lump" || P.part === "sink" ? P.part : "fin"), mt = () => FMAT[P.mat] || FMAT.al;
  const Ta = () => num(P.Ta, 20, 5, 40), taM = () => Ta() + tcOff[8], epsV = () => (P.eps === "0.85" ? 0.85 : 0.1), vAct = () => num(P.V, 3, 0, 10) * vk, pwr = () => (on && !trip ? num(P.Pw, 10, 0, 40) : 0);
  // стенд бүрийн бодит хазайлт (seed): анемометрийн тохируулга, сувгийн турбулент эрчим (Tu ≈ 1–3 %) ба хананы нөлөөгөөр албадмал Nu ±5 %, блокийн алдагдал паспортынхаас ±25 % (сургалтын утга)
  function initRand() { vk = 1 + 0.015 * R1.g(); hk = clamp(1 + 0.05 * R1.g(), 0.9, 1.12); gbT = FGB * clamp(1 + 0.25 * R1.g(), 0.6, 1.5); for (let i = 0; i < 9; i++) tcOff[i] = 0.2 * R1.g(); }
  /* --- конвекц + цацраг: нийлбэр h (AP-д Re, Ra, Nu, hc, hr үлдээнэ) --- */
  function hCyl(Ts, ta, V, eps, kf = 1) {
    const Tf = (Ts + ta) / 2 + 273.15; airP(Tf, AP);
    const Re = V * FRD / AP.nu, Ra = G0 * Math.abs(Ts - ta) / Tf * FRD ** 3 / (AP.nu * AP.al), Nu = mix3(kf * nuCB(Re, AP.Pr), nuCC(Ra, AP.Pr));
    AP.Re = Re; AP.Ra = Ra; AP.Nu = Nu; AP.hc = Nu * AP.k / FRD; AP.hr = hRad(eps, Ts, ta); return AP.hc + AP.hr;
  }
  function hSph(Ts, ta, V, eps, kf = 1) {   // Уитакер: шинж T∞-д, (μ∞/μ_s)^¼; чөлөөт — хальсны температурт
    airP(ta + 273.15, AQ); const muI = AQ.mu, kI = AQ.k, PrI = AQ.Pr, Re = V * BSD / AQ.nu; airP(Ts + 273.15, AP); const mr = muI / AP.mu, Tf = (Ts + ta) / 2 + 273.15; airP(Tf, AP);
    const Ra = G0 * Math.abs(Ts - ta) / Tf * BSD ** 3 / (AP.nu * AP.al), Nu = 2 + mix3(kf * Math.max(0, nuWh(Re, PrI, mr) - 2), nuSN(Ra, AP.Pr) - 2);
    AP.Re = Re; AP.Ra = Ra; AP.Nu = Nu; AP.hc = Nu * kI / BSD; AP.hr = hRad(eps, Ts, ta); return AP.hc + AP.hr;
  }
  function hSink(Ts, ta, V, eps, kf = 1) {   // урсгалын дагуу L = 100 мм хавтан + босоо хавтангийн чөлөөт конвекц; сувгийн цацраг 0.5 харагдах коэффициенттэй (сургалтын утга)
    const Tf = (Ts + ta) / 2 + 273.15; airP(Tf, AP);
    const Re = V * HLZ / AP.nu, Ra = G0 * Math.abs(Ts - ta) / Tf * HLZ ** 3 / (AP.nu * AP.al), Nu = mix3(kf * nuFP(Re, AP.Pr), nuVP(Ra, AP.Pr));
    AP.Re = Re; AP.Ra = Ra; AP.Nu = Nu; AP.hc = Nu * AP.k / HLZ; AP.hr = 0.5 * hRad(eps, Ts, ta); return AP.hc + AP.hr;
  }
  /* --- саваа: 1D далд (implicit) ялгавар, эс бүрт h(T) --- */
  const NF = FRN + 1, TF = new Float64Array(NF), fa = new Float64Array(NF), fb = new Float64Array(NF), fc = new Float64Array(NF), fd = new Float64Array(NF), fx = new Float64Array(NF), fcp = new Float64Array(NF), fdp = new Float64Array(NF);
  const tcR = (i) => TF[Math.round(FTCX[i] / 10)] + tcOff[i];
  function finStep(dt) {
    const m = mt(), ta = Ta(), V = vAct(), eps = epsV(), Ac = Math.PI * FRD * FRD / 4, Pp = Math.PI * FRD, K = m.k * Ac / FRX, Cn = m.rho * m.c * Ac * FRX;
    // 0-р зангилаа: блок + савааны эхний хагас эс (x = 0…Δx/2) — гадаргууг орхивол энергийн баланс 1-р эрэмбээр алдагдана
    const H0 = hCyl(TF[0], ta, V, eps, hk) * Pp * FRX / 2, C0 = FCB + Cn / 2;
    fa[0] = 0; fb[0] = C0 / dt + K + gbT + H0; fc[0] = -K; fd[0] = C0 / dt * TF[0] + pwr() + (gbT + H0) * ta;
    for (let i = 1; i < NF; i++) { const tip = i === NF - 1, C = tip ? Cn / 2 : Cn, H = hCyl(TF[i], ta, V, eps, hk) * (tip ? Pp * FRX / 2 + Ac : Pp * FRX);
      fa[i] = -K; fb[i] = C / dt + (tip ? K : 2 * K) + H; fc[i] = tip ? 0 : -K; fd[i] = C / dt * TF[i] + H * ta; }
    tdma(fa, fb, fc, fd, NF, fx, fcp, fdp);
    for (let i = 0; i < NF; i++) TF[i] = fin(fx[i], ta);
    if (on && !trip && TF[0] > FTRIP) { trip = true; X.note(`Халаагчийн блок ${FTRIP} °C давсан — хэт халалтын хамгаалалт тасаллаа. Чадлыг багасгах эсвэл агаарын хурдыг нэмээд дахин асаана уу`, true); }
  }
  /* --- бөмбөрцөг: радиаль далд ялгавар (бөөгнөрсөн загварыг шалгах) --- */
  const NB1 = BNR + 1, TS = new Float64Array(NB1), bR = BSD / 2, bdr = bR / BNR, bVol = new Float64Array(NB1), bArea = new Float64Array(NB1);
  for (let i = 0; i < NB1; i++) { const r = i * bdr, ro = Math.min(bR, r + bdr / 2), ri = Math.max(0, r - bdr / 2); bVol[i] = 4 / 3 * Math.PI * (ro ** 3 - ri ** 3); bArea[i] = 4 * Math.PI * ro * ro; }
  let inOven = true, mv = 0, lt = 0, l0 = NaN, lDone = false, lsN = 0, lsLast = -1, lTau = NaN;
  const LMAX = 8000, lsT = new Float32Array(LMAX), lsY = new Float32Array(LMAX);
  function lumpStep(dt) {
    const m = mt(), rc = m.rho * m.c, ta = inOven ? 90 : Ta(), h = inOven ? 30 : hSph(TS[BNR], ta, vAct(), epsV(), hk), As = 4 * Math.PI * bR * bR;
    for (let i = 0; i < NB1; i++) { const C = rc * bVol[i] / dt, gl = i > 0 ? m.k * bArea[i - 1] / bdr : 0, gr = i < BNR ? m.k * bArea[i] / bdr : 0, H = i === BNR ? h * As : 0;
      fa[i] = -gl; fc[i] = -gr; fb[i] = C + gl + gr + H; fd[i] = C * TS[i] + H * ta; }
    tdma(fa, fb, fc, fd, NB1, fx, fcp, fdp); for (let i = 0; i < NB1; i++) TS[i] = fin(fx[i], ta);
  }
  function sample(d) {   // төвийн термопар 1 с тутам
    lt += d; if (lDone || lt - lsLast < 1 || lsN >= LMAX) return;
    lsLast = lt; const y = TS[0] + tcOff[0] + 0.03 * RN.g(); if (!Number.isFinite(l0)) l0 = Math.max(1, y - taM());
    lsT[lsN] = lt; lsY[lsN] = y; lsN++;
    if ((y - taM()) / l0 < 0.03 || lt > 7200) { lDone = true; X.note(`Хөргөлтийн муруй бүрэн бичигдлээ (t = ${clock(lt)}) — «Бүртгэх»`); }
  }
  /* --- радиатор: 2D ил (FTCS) схем, нэгж гүнд --- */
  const HI = new Int32Array(HX * HZ).fill(-1), hij = [];
  for (let j = 0; j < HZ; j++) for (let i = 0; i < HX; i++) if (j < HB || HFC.includes(i)) { HI[j * HX + i] = hij.length / 2; hij.push(i, j); }
  const NH = hij.length / 2, hNb = new Int32Array(NH * 4), hEx = new Uint8Array(NH), hSrc = new Uint8Array(NH), TH = new Float64Array(NH), TH2 = new Float64Array(NH), NSRC = HS1 - HS0 + 1, DI = [-1, 1, 0, 0], DJ = [0, 0, -1, 1];
  for (let c = 0; c < NH; c++) { const i = hij[2 * c], j = hij[2 * c + 1];
    for (let d = 0; d < 4; d++) { const a = i + DI[d], b = j + DJ[d], n = a >= 0 && a < HX && b >= 0 && b < HZ ? HI[b * HX + a] : -1; hNb[c * 4 + d] = n;
      if (n < 0) { if (d === 2 && j === 0) { if (i >= HS0 && i <= HS1) hSrc[c] = 1; } else hEx[c]++; } } }   // доод тал: эх үүсвэр эсвэл дулаалгатай
  const hRoot = HI[(HB - 1) * HX + 19];
  let hS = 10, hT = 0, hSteps = 0;
  const sinkDt = () => { const m = mt(); return num(P.fo, 0.2, 0.05, 0.3) * HDX * HDX * m.rho * m.c / m.k; };
  const srcT = () => { let s = 0; for (let c = 0; c < NH; c++) if (hSrc[c]) s += TH[c]; return s / NSRC; };
  function sinkRun(n, dt) {
    const m = mt(), k = m.k, f = dt / (m.rho * m.c * HDX * HDX), ta = Ta(), q = pwr() / HLZ / NSRC;
    for (let s = 0; s < n; s++) {
      if ((hT -= dt) <= 0) { hT = 0.5; let sm = 0, cn = 0; for (let c = 0; c < NH; c++) if (hEx[c]) { sm += TH[c]; cn++; } hS = clamp(fin(hSink(sm / cn, ta, vAct(), epsV(), hk), 10), 0.5, 500); }
      const hx = hS * HDX;
      for (let c = 0; c < NH; c++) { const t0 = TH[c], b = c * 4; let qq = hx * hEx[c] * (ta - t0) + (hSrc[c] ? q : 0);
        for (let d = 0; d < 4; d++) { const nb = hNb[b + d]; if (nb >= 0) qq += k * (TH[nb] - t0); }
        TH2[c] = t0 + f * qq; }
      TH.set(TH2); hSteps++;
    }
    for (let c = 0; c < NH; c++) if (!Number.isFinite(TH[c]) || Math.abs(TH[c]) > 5000) { unstable = true; sawU = true; break; }
    if (unstable) { on = false; ff = 0; X.act("run", { on: false }); for (let c = 0; c < NH; c++) TH[c] = clamp(fin(TH[c], ta), ta - 40, ta + 160);
      X.note(`Ил схем тогтворгүй боллоо: Fo = ${nf(num(P.fo, 0.2), 2)} > 1/4 үед эсийн температур шатрын хэлбэрээр хэлбэлзэн өсөв. Fo ≤ 0.25 сонгоод дахин асаана уу`, true); }
    else if (on && !trip && srcT() + pwr() * HRTIM > HTRIP) { trip = true; X.note(`Бүрэлдэхүүний их бие ${HTRIP} °C давсан — дулааны хамгаалалт тасаллаа (чадлыг багасгах эсвэл хурдыг нэмэх)`, true); }
  }
  /* --- тогтсон горим: 30 с-ийн цонхоор |dT/dt| --- */
  function track(d) {
    rT += d; if (rT < 30) return; const pt = part(), y = pt === "fin" ? TF[0] : pt === "sink" ? srcT() : TS[0];
    rate = Number.isFinite(rPrev) ? (y - rPrev) / rT * 60 : NaN; rPrev = y; rT = 0; steady = on && !trip && !unstable && simT > 120 && Math.abs(rate) < 0.05;
  }
  function advance(S, budget) {
    const pt = part();
    if (pt === "sink") {   // ил схем: алхмыг 250-аар, кадрын хугацааны төсөв (мс) хэтэрвэл үлдсэнийг хаяна (симуляц удааширна, гацахгүй)
      if (unstable) return S; const dts = sinkDt(), t0 = performance.now(); sAcc += S; let n = Math.floor(sAcc / dts), done = 0;
      while (n > 0 && !unstable) { const q = Math.min(n, 250); sinkRun(q, dts); n -= q; done += q; if (done >= budget || performance.now() - t0 > (ff > 0 ? 14 : 8)) break; }
      sAcc = n > 0 ? 0 : sAcc - done * dts; if (done) { simT += done * dts; track(done * dts); } return done * dts; }
    let done = 0, k = 0; const h = Math.min(pt === "fin" ? 2 : 1, Math.max(0.02, S / 6));
    while (done < S - 1e-9 && k++ < budget) { const d = Math.min(h, S - done); if (pt === "fin") { finStep(d); simT += d; track(d); } else { lumpStep(d); simT += d; if (on && !inOven) sample(d); } done += d; }
    return done;
  }
  /* --- вандан, салхин суваг, сэнс --- */
  const bench = X.rbox(12.4, 1.9, 3.6, 0.1, "#6b7f95", { r: 0.55 }); X.add(bench, 0, 0, 0); X.tag(bench, "Дулаан дамжуулалтын лабораторийн ширээ");
  const acr = X.mat("#cfe6f7", { op: 0.22, r: 0.08, side: 2 });
  const fh = X.rbox(DW + 0.5, 0.96, 2 * DZ + 0.5, 0.08, "#334155", { m: 0.3, r: 0.5 }); X.add(fh, DXC, 1.94, 0); X.tag(fh, "Радиаль сэнс, давтамжийн хувиргагчтай: сувгийн хурд 0–10 м/с, урсгал дээш чиглэлтэй");
  const [rcv, rcx] = canvas(256, 256); rcx.translate(128, 128); rcx.fillStyle = "#0f172a"; rcx.beginPath(); rcx.arc(0, 0, 126, 0, TAU); rcx.fill(); rcx.fillStyle = "#94a3b8";
  for (let i = 0; i < 7; i++) { rcx.rotate(TAU / 7); rcx.beginPath(); rcx.ellipse(0, -66, 22, 56, 0.5, 0, TAU); rcx.fill(); } rcx.fillStyle = "#cbd5e1"; rcx.beginPath(); rcx.arc(0, 0, 26, 0, TAU); rcx.fill();
  const rtex = ctex(rcv), rotM = own(X, "#ffffff", { map: rtex, r: 0.5, m: 0.3 }), rotor = new T.Mesh(new T.CircleGeometry(0.36, 36), rotM); rotor.position.set(DXC, 2.42, DZ + 0.26); X.g.add(rotor);
  const grl = new T.Mesh(new T.TorusGeometry(0.37, 0.035, 8, 40), X.mat("#cbd5e1", { m: 0.7, r: 0.3 })); grl.position.copy(rotor.position); X.g.add(grl);
  const [wcv, wcx] = canvas(512, 512); wcx.fillStyle = "#eef2f6"; wcx.fillRect(0, 0, 512, 512); wcx.strokeStyle = "#cbd5e1"; wcx.lineWidth = 2;
  for (let i = 0; i <= 16; i++) { const p = i * 32; wcx.beginPath(); wcx.moveTo(p, 0); wcx.lineTo(p, 512); wcx.moveTo(0, p); wcx.lineTo(512, p); wcx.stroke(); }
  txt(wcx, "↑ АГААР", 256, 482, { f: F(30, 800), c: "#64748b", a: "center" });
  const wtex = ctex(wcv), backM = own(X, "#ffffff", { map: wtex, r: 0.8 }), back = new T.Mesh(new T.PlaneGeometry(DW, DH), backM); back.position.set(DXC, DY0 + DH / 2, -DZ); X.g.add(back);
  [-1, 1].forEach((s) => X.add(X.box(0.1, DH, 2 * DZ + 0.1, "#9aa6b2", { m: 0.5, r: 0.4 }), DXC + s * (DW / 2 + 0.05), DY0, 0));
  const front = X.box(DW + 0.2, DH, 0.03, acr); X.add(front, DXC, DY0, DZ + 0.03); front.renderOrder = 5; X.tag(front, "Акрил ажиглалтын хана; суваг 380 × 150 мм");
  const hcb = X.box(DW, 0.16, 2 * DZ, "#cbd5e1", { op: 0.5 }); X.add(hcb, DXC, DY0, 0); X.tag(hcb, "Урсгал жигдрүүлэгч (зөгийн сархинаг) — турбулент эрчмийг бууруулна");
  X.add(X.box(DW + 0.2, 0.05, 2 * DZ + 0.1, "#64748b", { op: 0.6 }), DXC, DY0 + DH, 0);
  /* --- саваа сэрвээ, халаагч, термопарууд --- */
  const gF = new T.Group(); X.g.add(gF);
  const jack = X.rbox(0.7, 0.9, 0.9, 0.1, "#7c2d12", { r: 0.7 }); jack.position.set(XR0 - 0.45, YR - 0.45, 0); gF.add(jack);
  X.tag(jack, "Зэс халаагчийн блок (C ≈ 46 Ж/K) дулаалгатай; хэт халалтын хамгаалалт 130 °C — дарж асаах/унтраах", () => I.onAction("run"));
  const rodG = new T.CylinderGeometry(0.06, 0.06, 3.5, 16, FRN, false), rodN = rodG.attributes.position.count, rodC = new Float32Array(rodN * 3), rodI = new Uint8Array(rodN);
  for (let i = 0; i < rodN; i++) rodI[i] = clamp(Math.round((rodG.attributes.position.getY(i) + 1.75) / 0.1), 0, FRN);
  rodG.setAttribute("color", new T.BufferAttribute(rodC, 3)); const rodM = own(X, "#ffffff", { vc: true, m: 0.55, r: 0.35 });
  const rod = new T.Mesh(rodG, rodM); rod.rotation.z = -Math.PI / 2; rod.position.set(XR0 + 1.75, YR, 0); gF.add(rod); X.tag(rod, "Саваа сэрвээ Ø10 × 350 мм, хөндлөн урсгалд (өнгө — температур)");
  const tcIM = new T.InstancedMesh(new T.SphereGeometry(0.04, 12, 8), X.mat("#facc15", { r: 0.4, m: 0.3 }), 8);
  FTCX.forEach((x, i) => { m4.makeTranslation(XR0 + x / 100, YR + 0.06, 0); tcIM.setMatrixAt(i, m4); }); gF.add(tcIM); X.tag(tcIM, "K-төрлийн термопарууд T1…T8: x = 0, 50 … 350 мм (тохируулсан, ±0.2 K)");
  for (let i = 0; i < 8; i++) { const x = XR0 + FTCX[i] / 100; gF.add(X.tube([[x, YR + 0.08, 0], [x, YR + 0.4, -0.3], [x + 0.05, YR + 0.7, -DZ + 0.05]], 0.012, "#a16207", { seg: 12 })); }
  X.add(X.tube([[XR0 + 1.6, YR + 0.75, -DZ - 0.06], [-0.1, YR + 0.3, -1.1], [1.4, 2.5, 0.1], [2.1, 2.3, 0.62]], 0.05, "#a16207", { seg: 32 }));
  /* --- бөмбөрцөг (×2 харагдац), халаах хавтан --- */
  const gL = new T.Group(); X.g.add(gL);
  const sphM = own(X, "#ffffff", { m: 0.6, r: 0.3 }), sph = new T.Mesh(new T.SphereGeometry(0.25, 32, 20), sphM); gL.add(sph); X.tag(sph, "Ø25 мм бөмбөрцөг (харагдац ×2), төвдөө K-төрлийн термопартай");
  const sting = X.cyl(0.025, 0.025, DW / 2 - 0.25, "#9ca3af", { m: 0.8, seg: 10 }); sting.rotation.z = -Math.PI / 2; sting.position.set(DXC + 0.25, YR, 0); gL.add(sting);
  const hp = X.hotplate(); hp.g.scale.setScalar(0.55); X.add(hp.g, 4.9, 1.94, 0.85); X.tag(hp.g, "Халаах хавтан + бүрхүүл: бөмбөрцгийг 90 °C-т тогтвортой барина", () => { if (part() === "lump") I.onAction("run"); });
  const OV = [4.9, 1.94 + 0.68 * 0.55 + 0.25, 0.85], DU = [DXC, YR, 0];
  /* --- хавиргатай радиатор: эс бүр нэг instance (instanceColor) --- */
  const gS = new T.Group(); X.g.add(gS);
  const hsM = own(X, "#ffffff", { m: 0.35, r: 0.45 }), hsIM = new T.InstancedMesh(new T.BoxGeometry(VSZ, 2.5, VSZ), hsM, NH);
  for (let c = 0; c < NH; c++) { m4.makeTranslation(DXC + (hij[2 * c] - (HX - 1) / 2) * VSZ, YR, -DZ + (hij[2 * c + 1] + 0.5) * VSZ); hsIM.setMatrixAt(c, m4); hsIM.setColorAt(c, cc.setRGB(0.6, 0.6, 0.65)); }
  gS.add(hsIM); X.tag(hsIM, "Хавиргатай радиатор (харагдац ×2.5): суурь 78 × 6 мм, 7 сэрвээ 2 × 40 мм, урт 100 мм; өнгө — 2D FTCS температур");
  /* --- хэмжүүрүүд --- */
  const prb = X.cyl(0.015, 0.015, 1.4, "#475569", { m: 0.7, seg: 8 }); prb.rotation.z = Math.PI / 2; X.add(prb, DXC + DW / 2, DY0 + 0.6, 0.2); X.tag(prb, "Термоанемометрийн датчик (туршилтын объектоос урсгалын эсрэг талд)");
  const an = X.device({ w: 1.4, h: 0.85, d: 0.6, color: "#1f2937", screen: { w: 1.25, h: 0.5, y: 0.55, px: 300, bg: "#04121f" }, label: "ТЕРМОАНЕМОМЕТР", labelColor: "#94a3b8", labelY: 0.13 });
  X.add(an.g, 0.35, 1.94, 1.3, -0.25); X.tag(an.g, "Термоанемометр: ±(2 % + 0.05 м/с)");
  const lg = X.device({ w: 2.4, h: 1.45, d: 0.8, color: "#e2e8f0", screen: { w: 2.2, h: 1.0, y: 0.85, px: 440, bg: "#06121f" }, label: "ӨГӨГДӨЛ ЦУГЛУУЛАГЧ 8 × K", labelColor: "#334155", labelY: 0.14 });
  X.add(lg.g, 2.35, 1.94, 1.0, -0.12); X.tag(lg.g, "8 сувгийн термопарын өгөгдөл цуглуулагч (хүйтэн үзүүрийн нөхөлттэй, 0.1 °C)");
  const hcD = X.device({ w: 1.6, h: 0.95, d: 0.7, color: "#1e293b", screen: { w: 1.45, h: 0.55, y: 0.6, px: 320, bg: "#160b02" }, label: "ХАЛААГЧ 0–40 ВТ", labelColor: "#fbbf24", labelY: 0.14 });
  X.add(hcD.g, 4.6, 1.94, -0.75, -0.2); X.tag(hcD.g, "Халаагчийн тэжээл (R = 45 Ом), чадлын хэмжүүр — дарж асаах/унтраах", () => I.onAction("run"));
  const bd = board(X, 4.6, 2.8, { y: 3.5, px: 1024 }); X.add(bd.g, 2.9, 0, -2.3); X.tag(bd.g, "Самбар: температурын профайл, хөргөлтийн муруй, радиаторын 2D дулааны зураг");
  const lbl = X.label("", [DXC, DY0 + DH + 0.45, 0], { cls: "big" });
  /* --- агаарын бөөмс: урсгал + дулааны хөвөх урсгал (дүрслэл) --- */
  const NPp = LOW() ? 1000 : 2200, fl = dots(X, NPp, { a: 0.55 }), px = new Float32Array(NPp), py = new Float32Array(NPp), pz = new Float32Array(NPp);
  for (let i = 0; i < NPp; i++) { px[i] = XR0 + 0.06 + RV() * (DW - 0.12); py[i] = DY0 + 0.12 + RV() * (DH - 0.2); pz[i] = -DZ + 0.06 + RV() * (2 * DZ - 0.12); }
  function particles(dt, pt) {
    const V = vAct(), w0 = V > 0.02 ? 0.3 + 0.45 * V : 0, ta = Ta(), yT = DY0 + DH - 0.05, lam = 0.5 + 0.3 * V, thS = pt === "fin" ? TF[0] - ta : pt === "lump" ? TS[BNR] - ta : hMx - ta, isc = 1 / Math.max(8, thS), hw = HX * VSZ / 2 + 0.05, zf = -DZ + HZ * VSZ + 0.05;
    for (let i = 0; i < NPp; i++) {
      const s = py[i] - YR, sp = Math.max(0, s); let th = 0;
      if (pt === "fin") { const xr = px[i] - XR0; if (xr > 0 && xr < 3.5 && s > -0.1) { const w = 0.07 + 0.09 * Math.sqrt(sp) / (1 + 0.2 * V); th = (TF[Math.min(FRN, Math.round(xr * 10))] - ta) * Math.exp(-(pz[i] * pz[i]) / (w * w) - sp / lam); } }
      else if (pt === "lump") { if (mv > 0.98 && s > -0.3) { const dx = px[i] - DXC, w = 0.2 + 0.1 * Math.sqrt(sp) / (1 + 0.2 * V); th = (TS[BNR] - ta) * Math.exp(-(dx * dx + pz[i] * pz[i]) / (w * w) - sp / lam - (s < 0 ? 40 * s * s : 0)); } }
      else if (Math.abs(px[i] - DXC) < hw && pz[i] < zf && py[i] > YR - 1.25) { const u = py[i] - YR - 1.25; th = (hMean - ta) * (u < 0 ? clamp((u + 2.5) / 2.5, 0, 1) : Math.exp(-u / lam)); }
      py[i] += (w0 + 0.8 * Math.sqrt(Math.max(0, th) * 0.02)) * dt;
      if (py[i] > yT) { py[i] = DY0 + 0.12; px[i] = XR0 + 0.06 + RV() * (DW - 0.12); pz[i] = -DZ + 0.06 + RV() * (2 * DZ - 0.12); }
      const k = clamp(th * isc, 0, 1); fl.P[i * 3] = px[i]; fl.P[i * 3 + 1] = py[i]; fl.P[i * 3 + 2] = pz[i];
      heatS(0.12 + 0.88 * k, o3); fl.C[i * 3] = o3[0]; fl.C[i * 3 + 1] = o3[1]; fl.C[i * 3 + 2] = o3[2]; fl.S[i] = 0.018 + 0.034 * k;
    }
    fl.upd(dt);
  }
  /* --- өнгө (≤ 8 Гц) --- */
  function paint() {
    const pt = part(), ta = Ta();
    hp.set(pt === "lump" && !inOven ? 0.25 : 1);
    if (pt === "fin") { const sc = 1 / Math.max(15, TF[0] - ta); for (let i = 0; i < rodN; i++) { heatS((TF[rodI[i]] - ta) * sc, o3); rodC[i * 3] = o3[0] * o3[0]; rodC[i * 3 + 1] = o3[1] * o3[1]; rodC[i * 3 + 2] = o3[2] * o3[2]; } rodG.attributes.color.needsUpdate = true; }
    else if (pt === "lump") { heatS((TS[BNR] - ta) / Math.max(10, 90 - ta), o3); sphM.color.setRGB(o3[0] * o3[0], o3[1] * o3[1], o3[2] * o3[2]); }
    else { let mx = ta + 10, sm = 0; for (let c = 0; c < NH; c++) { mx = Math.max(mx, TH[c]); sm += TH[c]; } hMx = mx; hMean = sm / NH; const sc = 1 / (mx - ta);
      for (let c = 0; c < NH; c++) { heatS((TH[c] - ta) * sc, o3); hsIM.setColorAt(c, cc.setRGB(o3[0] * o3[0], o3[1] * o3[1], o3[2] * o3[2])); } if (hsIM.instanceColor) hsIM.instanceColor.needsUpdate = true; }
  }
  const coshPts = (mm) => { const Lc = FRL + FRD / 4, out = []; for (let x = 0; x <= 350; x += 10) out.push([x, +(Math.cosh(mm * (Lc - x / 1000)) / Math.cosh(mm * Lc)).toFixed(4)]); return out; };
  /* --- самбар, дэлгэцүүд --- */
  function drawBoard() {
    const pt = part(), ta = taM(), m = mt();
    if (pt === "lump") biNow = hSph(TS[BNR], Ta(), vAct(), epsV(), hk) * (BSD / 6) / m.k;
    bd.scr.set((c, W, H) => {
      const R = (s, i, col, x = 676) => txt(c, s, x, 92 + i * 40, { f: F(20, 700), c: col || "#0f172a" });
      if (pt === "fin") {
        txt(c, `Саваа сэрвээ (${m.s}): θ(x) = T(x) − T∞`, 22, 30, { f: F(26, 800) });
        const tb = tcR(0) - ta, S = [{ pts: FTCX.map((x, i) => [x, tcR(i) - ta]), c: "#e11d48", dots: 7, line: false }];
        if (fitF && fitF.mat === P.mat) S.push({ pts: coshPts(fitF.mf).map(([x, r]) => [x, r * tb]), c: "#2563eb", w: 3 }, { pts: coshPts(fitF.mth).map(([x, r]) => [x, r * tb]), c: "#94a3b8", w: 2, dash: [8, 6] });
        gplot(c, 6, 50, 650, H - 56, S, { xr: [0, 350], yr: [0, Math.max(10, tb * 1.12)], xl: "x, мм", yl: "θ, K", fs: 18 });
        [[`V = ${nf(vAct(), 2)} м/с`], [`P = ${nf(pwr(), 1)} Вт`], [`θ_b = ${nf(tb, 1)} K`], [`θ_L = ${nf(tcR(7) - ta, 1)} K`], [`dT/dt = ${nf(rate, 2)} K/мин`], [trip ? "ХАМГААЛАЛТ!" : steady ? "ТОГТСОН ГОРИМ" : "шилжилтийн горим", trip ? "#dc2626" : steady ? "#059669" : "#b45309"]].forEach(([s, col], i) => R(s, i, col));
        if (fitF) [`m = ${nf(fitF.mf, 2)} 1/м`, `h = ${nf(fitF.h, 1)} Вт/(м²·K)`, `η_f = ${nf(fitF.eta, 3)}`, `Q_f = ${nf(fitF.Q, 2)} Вт`].forEach((s, i) => R(s, i + 6, "#1d4ed8"));
      } else if (pt === "lump") {
        txt(c, `Бөмбөрцөг Ø25 мм (${m.s}): ln(θ/θ₀) – t`, 22, 30, { f: F(26, 800) });
        const pts = [], tE = Math.max(60, lsN ? lsT[lsN - 1] : 60);
        if (Number.isFinite(l0)) { const st = Math.max(1, Math.ceil(lsN / 200)); for (let i = 0; i < lsN; i += st) { const r = (lsY[i] - ta) / l0; if (r > 0.01) pts.push([lsT[i], Math.log(r)]); } }
        const S = [{ pts, c: "#e11d48", w: 3 }]; if (Number.isFinite(lTau) && Number.isFinite(l0)) S.push({ pts: [[0, 0], [tE, -tE / lTau]], c: "#94a3b8", w: 2, dash: [8, 6] });
        gplot(c, 6, 50, 600, H - 56, S, { xr: [0, tE], yr: [-3.6, 0.2], xl: "t, с", yl: "ln(θ/θ₀)", fs: 18 });
        const cx = 820, cy = 205, rad = 135; for (let i = BNR; i >= 0; i--) { c.fillStyle = heatCss((TS[i] - Ta()) / Math.max(10, 90 - Ta())); c.beginPath(); c.arc(cx, cy, rad * (i + 0.5) / (BNR + 0.5), 0, TAU); c.fill(); }
        c.fillStyle = "#facc15"; c.beginPath(); c.arc(cx, cy, 7, 0, TAU); c.fill(); txt(c, "огтлол · термопар төвд", cx, cy + rad + 22, { f: F(17, 700), c: "#475569", a: "center" });
        [[`T төв = ${nf(TS[0], 1)} °C`], [`T гадаргуу = ${nf(TS[BNR], 1)} °C`], [`ΔT дотоод = ${nf(TS[0] - TS[BNR], 2)} K`], [`Bi = hL_c/k = ${nf(biNow, 3)}`, biNow < 0.1 ? "#059669" : "#dc2626"]].forEach(([s, col], i) => txt(c, s, 630, 418 + i * 44, { f: F(21, 800), c: col || "#0f172a" }));
      } else {
        txt(c, `Радиаторын 2D зүсэлт (${m.s}) — ил FTCS, Δx = 2 мм`, 22, 30, { f: F(26, 800) });
        const s = 16, ox = 22, oy = 70 + HZ * s, lo = Ta(), hi = Math.max(lo + 10, hMx);
        for (let q = 0; q < NH; q++) { c.fillStyle = heatCss((TH[q] - lo) / (hi - lo)); c.fillRect(ox + hij[2 * q] * s, oy - (hij[2 * q + 1] + 1) * s, s - 1, s - 1); }
        c.fillStyle = "#111827"; c.fillRect(ox + HS0 * s, oy + 2, NSRC * s, 18); txt(c, `TO-247 · ${nf(pwr(), 1)} Вт`, ox + (HS0 + NSRC / 2) * s, oy + 36, { f: F(18, 800), a: "center", c: "#334155" });
        for (let i = 0; i < 40; i++) { c.fillStyle = heatCss(1 - i / 39); c.fillRect(672, 70 + i * 9, 24, 9); }
        txt(c, `${nf(hi, 1)}`, 702, 76, { f: F(18, 700) }); txt(c, `${nf(lo, 1)} °C`, 702, 424, { f: F(18, 700) });
        const p = pwr(), Rth = p > 0.2 ? (srcT() - Ta()) / p : NaN;
        [`T эх = ${nf(srcT(), 1)} °C`, `T max = ${nf(hMx, 1)} °C`, `R_th = ${nf(Rth, 3)} K/Вт`, `h = ${nf(hS, 1)} Вт/(м²·K)`, `Fo = ${nf(num(P.fo, 0.2), 2)}`, `Δt = ${nf(sinkDt() * 1000, 2)} мс`].forEach((t2, i) => R(t2, i, 0, 790));
        R(unstable ? "ТОГТВОРГҮЙ!" : steady ? "ТОГТСОН" : "шилжилтийн", 6, unstable ? "#dc2626" : steady ? "#059669" : "#b45309", 790);
        txt(c, "Fo ≤ 1/4 — дотоод эсийн тогтвортой байдлын нөхцөл", 22, H - 30, { f: F(18, 700), c: "#475569" });
      }
    });
  }
  function drawLog() {
    const pt = part();
    lg.scr.set((c, W, H) => {
      const row = (n, v, i, j = 0) => { const x = j ? W / 2 + 8 : 12, y = 24 + i * 38; txt(c, n, x, y, { f: FM(18, 800), c: "#94a3b8" }); txt(c, v, x + 196, y, { f: FM(23, 800), c: "#7dffb2", a: "right" }); };
      if (pt === "fin") for (let i = 0; i < 8; i++) row(`T${i + 1}`, nf(tcR(i), 1), i % 4, i >= 4);
      else if (pt === "lump") { row("T төв", nf(lsN && on ? lsY[lsN - 1] : TS[0] + tcOff[0], 1), 0); row("θ/θ₀", Number.isFinite(l0) && lsN ? nf((lsY[lsN - 1] - taM()) / l0, 3) : "—", 1); row("t", clock(lt), 2); row("Bi", nf(biNow, 3), 3); }
      else { let tp = 0; for (const i of HFC) tp += TH[HI[(HZ - 1) * HX + i]]; row("T эх", nf(srcT(), 1), 0); row("T max", nf(hMx, 1), 1); row("T үзүүр", nf(tp / HFC.length, 1), 2); row("алхам", String(hSteps), 3); }
      txt(c, `T∞ ${nf(taM(), 1)} °C   t ${clock(simT)}`, 12, H - 18, { f: FM(17, 700), c: "#fde68a" });
    });
  }
  function drawDev() {
    const p = pwr(), U = Math.sqrt(p * 45), v = vAct();
    hcD.scr.set((c, W) => { txt(c, part() === "lump" ? "ХАВТАН 90 °C" : trip ? "ХАМГААЛАЛТ!" : on ? "АЖИЛЛАЖ БАЙНА" : "УНТРААЛТТАЙ", W / 2, 22, { f: F(18, 800), c: trip ? "#f87171" : on ? "#fde047" : "#94a3b8", a: "center" });
      txt(c, `${nf(p, 1)} Вт`, W / 2, 62, { f: FM(32, 800), c: "#fbbf24", a: "center" }); txt(c, `${nf(U, 1)} В · ${nf(U / 45, 2)} А`, W / 2, 100, { f: FM(18, 700), c: "#fcd34d", a: "center" }); });
    an.scr.set((c, W, H) => { txt(c, `${nf(v, 2)} м/с`, W / 2, H * 0.42, { f: FM(34, 800), c: "#7dd3fc", a: "center" }); txt(c, `T ${nf(taM(), 1)} °C`, W / 2, H * 0.82, { f: FM(18, 700), c: "#94a3b8", a: "center" }); });
  }
  const status = () => { const pt = part(); if (pt === "lump") return inOven ? `Бөмбөрцөг халаах хавтан дээр: ${nf(TS[0], 1)} °C` : `Хөргөлт: T төв = ${nf(TS[0], 1)} °C · t = ${clock(lt)}${lDone ? " · дууссан" : ""}`;
    return `${trip ? "ХАМГААЛАЛТ ТАСАРСАН" : on ? `P = ${nf(pwr(), 1)} Вт` : "Халаагч унтраалттай"} · V = ${nf(vAct(), 2)} м/с · ${unstable ? "ТОГТВОРГҮЙ" : steady ? "тогтсон" : "шилжилтийн"}${ff > 0 ? " · ≫" : ""}`; };
  /* --- график --- */
  function histAdd() {
    const pt = part(), t = +(simT / 60).toFixed(2), a = +(pt === "fin" ? tcR(0) : pt === "lump" ? TS[0] : srcT()).toFixed(2), b = +(pt === "fin" ? tcR(7) : pt === "lump" ? TS[BNR] : hMx).toFixed(2), h0 = hist[0];
    if (h0.length && h0[h0.length - 1][0] === t) return;
    hist[0].push([t, a]); hist[1].push([t, b]); if (h0.length > 600) { hist[0].shift(); hist[1].shift(); }
    if (P.cv === "hist") { X.plot(0, t, a); X.plot(1, t, b); }
  }
  function chartLive() {
    if ((P.cv || "prof") !== "prof") return; const pt = part(), ta = taM();
    if (pt === "fin") { const tb = tcR(0) - ta; if (tb > 0.5) X.plotSet(0, FTCX.map((x, i) => [x, +((tcR(i) - ta) / tb).toFixed(4)])); }
    else if (pt === "lump") { if (on && lsN && lsN !== lastPl && Number.isFinite(l0)) { lastPl = lsN; const r = (lsY[lsN - 1] - ta) / l0; if (r > 0.01) X.plot(0, Math.round(lsT[lsN - 1]), +Math.log(r).toFixed(4)); } }
    else { const b = [], tp = []; for (let i = 0; i < HX; i++) b.push([i * 2 + 1, +TH[HI[i]].toFixed(2)]); for (const i of HFC) tp.push([i * 2 + 1, +TH[HI[(HZ - 1) * HX + i]].toFixed(2)]); X.plotSet(0, b); X.plotSet(1, tp); }
  }
  function setChart() {
    const pt = part(), cv = P.cv || "prof", byV = (a) => a.slice().sort((p, q) => p.V - q.V);
    if (cv === "hist") { const nm = pt === "fin" ? ["T суурь (T1)", "T үзүүр (T8)"] : pt === "lump" ? ["T төв", "T гадаргуу"] : ["T эх үүсвэр", "T max"];
      X.chartCfg({ x: "t, мин", y: "T, °C", type: "line", fit: false, series: [{ n: nm[0], c: "#e11d48" }, { n: nm[1], c: "#2563eb" }] }); X.plotSet(0, hist[0]); X.plotSet(1, hist[1]); return; }
    if (pt === "fin") {
      if (cv === "prof") { X.chartCfg({ x: "x, мм", y: "θ/θ_b", type: "both", fit: false, series: [{ n: "Термопар", c: "#e11d48" }, { n: "cosh тохируулга", c: "#2563eb" }, { n: "Онол (корреляц)", c: "#94a3b8" }] });
        if (fitF) { X.plotSet(0, fitF.th.map((v, i) => [FTCX[i], +(v / fitF.tb).toFixed(4)])); X.plotSet(1, coshPts(fitF.mf)); X.plotSet(2, coshPts(fitF.mth)); } else chartLive(); }
      else { X.chartCfg({ x: "lg Re_D", y: "lg Nu", type: "both", fit: true, series: [{ n: "Хэмжсэн (тогтсон)", c: "#e11d48" }, { n: "Хилперт·Pr^⅓", c: "#94a3b8" }, { n: "Ч–Б ⊕ чөлөөт", c: "#16a34a" }] });
        const s = dataF.filter((d) => d.V > 0.2 && d.st).sort((p, q) => p.Re - q.Re), hl = [];
        X.plotSet(0, s.map((d) => [+Math.log10(d.Re).toFixed(4), +Math.log10(d.Nu).toFixed(4)])); X.plotSet(2, s.map((d) => [+Math.log10(d.Re).toFixed(4), +Math.log10(d.NuT).toFixed(4)]));
        for (let e = 1.6; e <= 3.81; e += 0.2) { const Re = 10 ** e, H = hilp(Re); hl.push([+e.toFixed(2), +Math.log10(H[2] * Re ** H[3] * 0.708 ** (1 / 3)).toFixed(4)]); } X.plotSet(1, hl); }
    } else if (pt === "lump") {
      if (cv === "prof") { X.chartCfg({ x: "t, с", y: "ln(θ/θ₀)", type: "line", fit: false, series: [{ n: "Төвийн термопар", c: "#e11d48" }, { n: "Бөөгнөрсөн (h онол)", c: "#94a3b8" }, { n: "Шулуун тохируулга", c: "#2563eb" }] });
        const pts = [], ta = taM(); if (Number.isFinite(l0)) { const st = Math.max(1, Math.ceil(lsN / 400)); for (let i = 0; i < lsN; i += st) { const r = (lsY[i] - ta) / l0; if (r > 0.01) pts.push([Math.round(lsT[i]), +Math.log(r).toFixed(4)]); } }
        X.plotSet(0, pts); lastPl = lsN; const tE = Math.max(60, lsN ? lsT[lsN - 1] : 60);
        if (Number.isFinite(lTau)) X.plotSet(1, [[0, 0], [Math.round(tE), +(-tE / lTau).toFixed(4)]]);
        if (lFit) X.plotSet(2, [[Math.round(lFit.t1), +(lFit.a * lFit.t1 + lFit.b).toFixed(4)], [Math.round(lFit.t2), +(lFit.a * lFit.t2 + lFit.b).toFixed(4)]]); }
      else { X.chartCfg({ x: "V, м/с", y: "h, Вт/(м²·K)", type: "both", fit: false, series: [{ n: "h Хейслер (хэмж.)", c: "#e11d48" }, { n: "h бөөгнөрсөн", c: "#f59e0b" }, { n: "h онол", c: "#94a3b8" }] });
        const s = byV(dataL); X.plotSet(0, s.filter((d) => Number.isFinite(d.hH)).map((d) => [+d.V.toFixed(2), +d.hH.toFixed(2)])); X.plotSet(1, s.map((d) => [+d.V.toFixed(2), +d.hl.toFixed(2)])); X.plotSet(2, s.map((d) => [+d.V.toFixed(2), +d.hT.toFixed(2)])); }
    } else {
      if (cv === "prof") { X.chartCfg({ x: "x, мм", y: "T, °C", type: "both", fit: false, series: [{ n: "Суурийн доод тал", c: "#e11d48" }, { n: "Сэрвээний үзүүр", c: "#2563eb" }] }); chartLive(); }
      else { X.chartCfg({ x: "V, м/с", y: "R_th, K/Вт", type: "both", fit: false, series: [{ n: "R_th 2D FTCS", c: "#e11d48" }, { n: "R_th аналит (η_f)", c: "#94a3b8" }] });
        const s = byV(dataS.filter((d) => d.st)); X.plotSet(0, s.map((d) => [+d.V.toFixed(2), +d.Rth.toFixed(4)])); X.plotSet(1, s.map((d) => [+d.V.toFixed(2), +d.Ran.toFixed(4)])); }
    }
  }
  /* --- бүртгэл --- */
  const rowOf = (pt, d) => (pt === "fin" ? [d.ms, +d.V.toFixed(2), Math.round(d.Re), +d.tb.toFixed(1), +d.mf.toFixed(2), +d.h.toFixed(1), +d.hc.toFixed(1), +d.Nu.toFixed(2), +d.NuT.toFixed(2), +d.eta.toFixed(3), +d.Q.toFixed(2), d.st ? "тийм" : "үгүй"]
    : pt === "lump" ? [d.ms, +d.V.toFixed(2), Math.round(d.Re), +d.tau.toFixed(1), +d.r2.toFixed(4), +d.hl.toFixed(1), +d.Bi.toFixed(4), Number.isFinite(d.hH) ? +d.hH.toFixed(1) : "—", +d.hT.toFixed(1), +d.Nu.toFixed(2), d.ok ? "хүчинтэй" : "Bi > 0.1"]
      : [d.ms, +d.V.toFixed(2), d.fo, +d.dt.toFixed(2), +d.h.toFixed(1), +d.ts.toFixed(1), +d.mx.toFixed(1), +d.Rth.toFixed(3), +d.Ran.toFixed(3), +d.eta.toFixed(3), d.st ? "тийм" : "үгүй"]);
  function recF() {
    if (!on || trip) { X.note("Халаагч асаалттай, хамгаалалт тасраагүй байх ёстой", true); return; }
    const m = mt(), ta = taM(), th = FTCX.map((x, i) => Math.round((tcR(i) - ta) * 10) / 10), tb = th[0];
    if (tb < 3) { X.note("θ_b < 3 K — тогтворжихыг хүлээх эсвэл чадлыг нэмнэ үү", true); return; }
    const Lc = FRL + FRD / 4, sse = (mm) => { let s = 0; for (let i = 1; i < 8; i++) { const e = th[i] / tb - Math.cosh(mm * (Lc - FTCX[i] / 1000)) / Math.cosh(mm * Lc); s += e * e; } return s; };
    const mf = golden(sse, 0.3, 300), h = mf * mf * m.k * FRD / 4, mL = mf * Lc, eta = Math.tanh(mL) / mL, Q = Math.sqrt(h * Math.PI * FRD * m.k * Math.PI * FRD * FRD / 4) * tb * Math.tanh(mL);
    const Tm = ta + th.reduce((s, v) => s + v, 0) / 8, V = vAct(), hT = hCyl(Tm, Ta(), V, epsV()), NuT = AP.Nu, hr = AP.hr, hc = Math.max(0.1, h - hr); airP((Tm + ta) / 2 + 273.15, AQ);
    const d = { mat: P.mat, ms: m.s, V, Re: V * FRD / AQ.nu, tb, mf, h, hc, hr, Nu: hc * FRD / AQ.k, NuT, eta, Q, Pw: num(P.Pw, 10), Pr: AQ.Pr, mth: Math.sqrt(4 * hT / (m.k * FRD)), st: steady, th };
    dataF.push(d); if (dataF.length > 30) dataF.shift(); fitF = d; X.row(rowOf("fin", d)); X.step(2);
    if (new Set(dataF.filter((q) => q.st && q.V > 0.2).map((q) => q.V.toFixed(1))).size >= 4) X.step(3);
    setChart(); drawBoard(); const eb = d.Pw > 0.5 ? (Q + FGB * tb - d.Pw) / d.Pw * 100 : NaN;
    X.result(`<b>Сэрвээ (${esc(m.n)}):</b> cosh профилоор m = ${nf(mf, 2)} 1/м → h = m²kD/4 = <b>${nf(h, 1)} Вт/(м²·K)</b> (цацраг h<sub>r</sub> ≈ ${nf(hr, 1)}, конвекц h<sub>c</sub> = ${nf(hc, 1)}); mL<sub>c</sub> = ${nf(mL, 2)}, η<sub>f</sub> = <b>${nf(eta, 3)}</b>, Q<sub>f</sub> = ${nf(Q, 2)} Вт. Re<sub>D</sub> = ${nf(d.Re, 0)}, Nu = ${nf(d.Nu, 2)} (онол ${nf(NuT, 2)}).` +
      (Number.isFinite(eb) ? ` Энергийн баланс (Q<sub>f</sub> + G<sub>b</sub>θ<sub>b</sub> − P)/P = ${sg(eb, 1)} %.` : "") + (steady ? "" : " <b>Анхаар:</b> тогтсон горимд хүрээгүй — профайл бүрэн хөгжөөгүй."));
  }
  function recL() {
    if (inOven || !Number.isFinite(l0) || lsN < 20) { X.note("Хөргөлтийн муруй алга — бөмбөрцгийг урсгалд оруулж хөргөнө үү", true); return; }
    const ta = taM(), pts = []; let sR = 0;
    for (let i = 0; i < lsN; i++) { const r = (lsY[i] - ta) / l0; if (r <= 0.8 && r >= 0.1) { pts.push([lsT[i], Math.log(r)]); sR += r; } }
    if (pts.length < 15 || (lsY[lsN - 1] - ta) / l0 > 0.2) { X.note("θ/θ₀ 0.2-оос доош буутал хөргөнө үү (эсвэл «түргэвчлэх»)", true); return; }
    const f = X.linfit(pts); if (!f || !(f.a < 0)) { X.note("Шулуун тохируулга амжилтгүй", true); return; }
    const m = mt(), tau = -1 / f.a, hl = m.rho * m.c * BSD / (6 * tau), Bi = hl * (BSD / 6) / m.k, lam = bR * Math.sqrt(-f.a * m.rho * m.c / m.k), hH = lam < Math.PI - 1e-3 ? (1 - lam / Math.tan(lam)) * m.k / bR : NaN;
    const Tm = Ta() + l0 * sR / pts.length, V = vAct(), hT = hSph(Tm, Ta(), V, epsV()), Re = AP.Re, hr = AP.hr; airP(Ta() + 273.15, AQ);
    const d = { mat: P.mat, ms: m.s, V, Re, tau, r2: f.r2, hl, Bi, hH, hT, Nu: Math.max(0, (Number.isFinite(hH) ? hH : hl) - hr) * BSD / AQ.k, ok: Bi < 0.1 };
    dataL.push(d); if (dataL.length > 30) dataL.shift(); lFit = { a: f.a, b: f.b, t1: pts[0][0], t2: pts[pts.length - 1][0] }; X.row(rowOf("lump", d)); X.step(4); setChart();
    X.result(`<b>Бөөгнөрсөн хөргөлт (${esc(m.n)}):</b> ln(θ/θ₀) налалт ${nf(f.a * 1000, 3)}·10⁻³ 1/с (R² = ${f.r2.toFixed(4)}) → τ = ${nf(tau, 1)} с, h = ρcD/(6τ) = <b>${nf(hl, 1)} Вт/(м²·K)</b>, Bi = hL<sub>c</sub>/k = <b>${nf(Bi, 4)}</b> ` +
      (Bi < 0.1 ? "&lt; 0.1 — бөөгнөрсөн загвар хүчинтэй." : "≥ 0.1 — дотоод градиент их, бөөгнөрсөн аргаар h дутуу гарна.") + ` Хейслерийн нэг гишүүнт шийдээр h = ${nf(hH, 1)}; онол (Уитакер ⊕ Черчилль + цацраг) ${nf(hT, 1)} Вт/(м²·K).`);
  }
  function recS() {
    if (!on || trip || unstable) { X.note("Халаагч ажиллаж, схем тогтвортой байх ёстой", true); return; }
    const p = pwr(); if (p < 0.5) { X.note("Чадал хэт бага (≥ 0.5 Вт)", true); return; }
    let sm0 = 0, cn0 = 0; for (let c = 0; c < NH; c++) if (hEx[c]) { sm0 += TH[c]; cn0++; }
    const m = mt(), ta = Ta(), ts = srcT(), Rth = (ts - ta) / p, h = hSink(sm0 / cn0, ta, vAct(), epsV()), t = 0.002, Lc = 0.040 + t / 2, mfn = Math.sqrt(2 * h / (m.k * t)), etaA = Math.tanh(mfn * Lc) / (mfn * Lc), Ran = 1 / (h * (0.076 + 7 * etaA * 2 * Lc)) / HLZ;
    let s = 0, n = 0, mx = -Infinity; for (let j = HB; j < HZ; j++) { s += TH[HI[j * HX + 19]] - ta; n++; } for (let c = 0; c < NH; c++) mx = Math.max(mx, TH[c]);
    const eta = s / n / Math.max(1e-6, TH[hRoot] - ta), d = { mat: P.mat, ms: m.s, V: vAct(), fo: num(P.fo, 0.2), dt: sinkDt() * 1000, h, ts, mx, Rth, Ran, eta, st: steady };
    dataS.push(d); if (dataS.length > 30) dataS.shift(); X.row(rowOf("sink", d)); X.step(5); setChart();
    X.result(`<b>Радиатор (${esc(m.n)}):</b> R<sub>th</sub> = (T<sub>эх</sub> − T<sub>∞</sub>)/P = <b>${nf(Rth, 3)} K/Вт</b>; аналит 1/[h(A<sub>b</sub> + Nη<sub>f</sub>A<sub>f</sub>)] = ${nf(Ran, 3)} K/Вт — зөрүү нь 22 мм эх үүсвэрээс суурь руу тархах (spreading) эсэргүүцэл. Төв сэрвээний η = ${nf(eta, 3)} (аналит ${nf(etaA, 3)}), бүрэлдэхүүний их бие ≈ ${nf(ts + p * HRTIM, 1)} °C (R<sub>TIM</sub> = ${HRTIM} K/Вт).` + (steady ? "" : " <b>Анхаар:</b> тогтсон горимд хүрээгүй."));
  }
  function evaluate() {
    if (!dataF.length && !dataL.length && !dataS.length) { X.note("Эхлээд хэмжилт бүртгэнэ үү", true); return; }
    const mean = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN); let sc = 20, html = "";
    if (dataF.length) {
      const fv = dataF.filter((d) => d.V > 0.2 && d.st), nat = dataF.filter((d) => d.V <= 0.2), f = fv.length >= 3 ? X.linfit(fv.map((d) => [Math.log10(d.Re), Math.log10(d.Nu)])) : null;
      const Rs = fv.map((d) => d.Re), span = Rs.length ? Math.max(...Rs) / Math.max(1, Math.min(...Rs)) : 1, H = hilp(Rs.length ? Math.sqrt(Math.min(...Rs) * Math.max(...Rs)) : 1000), Pr = fv.length ? fv[0].Pr : 0.71;
      const dev = mean(dataF.map((d) => Math.abs(d.Nu - d.NuT) / d.NuT * 100)), eb = mean(dataF.filter((d) => d.Pw > 0.5 && d.st).map((d) => (d.Q + FGB * d.tb - d.Pw) / d.Pw * 100));
      html += `<b>Саваа сэрвээ (${dataF.length} хэмжилт, тогтсон ${dataF.filter((d) => d.st).length}):</b>` + tbl(["Үзүүлэлт", "Хэмжсэн", "Онол / стандарт"], [
        ["Nu = C·Reⁿ", f ? `C = ${nf(10 ** f.b, 3)}, n = ${nf(f.a, 3)}; R² = ${f.r2.toFixed(3)}` : "≥ 3 хурдад тогтсон хэмжилт хэрэгтэй", `Хилперт (Re ${H[0]}–${H[1]}): C·Pr<sup>⅓</sup> = ${nf(H[2] * Pr ** (1 / 3), 3)}, n = ${H[3]}`],
        ["|Nu − Nu<sub>онол</sub>| дундаж", `${nf(dev, 1)} %`, "Черчилль–Бернштейн ⊕ Черчилль–Чу (Nu³)"],
        ["η<sub>f</sub> (дундаж)", nf(mean(dataF.map((d) => d.eta)), 3), "tanh(mL<sub>c</sub>)/(mL<sub>c</sub>)"],
        ["Энергийн баланс", Number.isFinite(eb) ? `${sg(eb, 1)} %` : "—", "Q<sub>f</sub> + G<sub>b</sub>θ<sub>b</sub> = P (тогтсон үед)"],
        ["Чөлөөт конвекц (V = 0)", nat.length ? `h<sub>c</sub> = ${nf(mean(nat.map((d) => d.hc)), 1)} Вт/(м²·K)` : "хэмжээгүй", nat.length ? `цацрагийн хувь ${nf(mean(nat.map((d) => d.hr / d.h * 100)), 0)} % (ε-ээс хамаарна)` : "V = 0-д хэмжиж цацрагийг ялга"]]);
      sc += Math.min(25, fv.length * 5) + (span >= 3 ? 5 : 0) + (nat.length ? 5 : 0);
    }
    if (dataL.length) {
      const ok = dataL.filter((d) => d.ok), bad = dataL.filter((d) => !d.ok);
      html += `<b>Бөөгнөрсөн хөргөлт (${dataL.length}):</b>` + tbl(["Материал", "Bi", "h: бөөгн. / Хейслер / онол", "Дүгнэлт"], dataL.slice(-4).map((d) => [esc(d.ms), nf(d.Bi, 4), `${nf(d.hl, 1)} / ${nf(d.hH, 1)} / ${nf(d.hT, 1)}`, d.ok ? "Bi &lt; 0.1 — загвар хүчинтэй" : "Bi ≥ 0.1 — дотоод градиент, h дутуу"]));
      sc += (ok.length ? 10 : 0) + (bad.length ? 5 : 0);
    }
    if (dataS.length) {
      const st = dataS.filter((d) => d.st), nV = new Set(st.map((d) => d.V.toFixed(1))).size;
      html += `<b>2D радиатор (${dataS.length}):</b>` + tbl(["V, м/с", "R<sub>th</sub> FTCS", "R<sub>th</sub> аналит", "Fo"], dataS.slice(-4).map((d) => [nf(d.V, 2), nf(d.Rth, 3), nf(d.Ran, 3), nf(d.fo, 2)])) +
        `Ил схем Fo ≤ 1/4 үед тогтвортой; ${sawU ? "Fo &gt; 1/4 үед тогтворгүй болохыг ажигласан. " : "Fo = 0.30-ийг туршиж тогтворгүй байдлыг ажиглаарай. "}`;
      sc += (st.length ? 10 : 0) + (nV >= 2 ? 5 : 0) + (sawU ? 5 : 0);
    }
    const all = dataF.concat(dataS); if (all.length && all.every((d) => d.st)) sc += 10;
    sc = clamp(Math.round(sc), 0, 100); X.step(6); X.result(html + `<b>Оноо: ${sc}/100.</b>`);
  }
  /* --- төлөв --- */
  function initField() { const ta = Ta(); TF.fill(ta); TH.fill(ta); TS.fill(90); inOven = true; mv = 0; lt = 0; l0 = NaN; lsN = 0; lsLast = -1; lDone = false; lFit = null; unstable = false; hS = 10; hT = 0; sAcc = 0; rPrev = NaN; rate = NaN; rT = 0; steady = false; wasSt = false; }
  function stopAll() { on = false; ff = 0; trip = false; X.act("run", { on: false }); }
  function focus() {
    const pt = part(); gF.visible = pt === "fin"; gL.visible = pt === "lump"; gS.visible = pt === "sink"; sph.position.set(OV[0], OV[1], OV[2]);
    X.act("run", { on, n: pt === "lump" ? "Бөмбөрцгийг урсгалд оруулах / буцаах" : "Халаагч асаах / унтраах" }); X.act("ff", { n: pt === "lump" ? "Хөргөлт / халаалтыг түргэвчлэх" : "Тогтсон горим хүртэл түргэвчлэх" });
  }
  function emitRows() { const pt = part(), D = pt === "fin" ? dataF : pt === "lump" ? dataL : dataS; I.cols = COLS[pt]; X.clearRows(); D.forEach((d) => X.row(rowOf(pt, d))); }
  function run() {
    const pt = part();
    if (pt === "lump") {
      if (!on) { if (TS[0] < 89 || TS[BNR] < 89) { X.note(`Бөмбөрцөг халаах хавтан дээр халж байна: төв ${nf(TS[0], 1)} °C (≥ 89 °C болтол хүлээх эсвэл «түргэвчлэх»)`, true); return; }
        on = true; inOven = false; lt = 0; lsN = 0; lsLast = -1; lDone = false; l0 = NaN; lastPl = -1; lFit = null; simT = 0; hist = [[], []];
        const m = mt(), hm = hSph((90 + Ta()) / 2, Ta(), vAct(), epsV()); lTau = m.rho * m.c * BSD / (6 * hm);
        X.note(`Бөмбөрцгийг урсгалд оруулав. Онолын τ ≈ ${nf(lTau, 0)} с (h ≈ ${nf(hm, 1)} Вт/(м²·K))`); }
      else { on = false; inOven = true; X.note("Бөмбөрцгийг халаах хавтан руу буцаав"); }
      X.act("run", { on }); X.step(0); setChart(); return;
    }
    if (!on) {
      if (trip && (pt === "fin" ? TF[0] > FTRIP - 20 : srcT() > HTRIP - 20)) { X.note("Хамгаалалт тасарсан — 20 K-ээр хөрөхийг хүлээнэ үү", true); return; }
      if (unstable) { TH.fill(Ta()); unstable = false; hS = 10; hT = 0; sAcc = 0; }
      trip = false; on = true; rPrev = NaN; rT = 0; steady = false; X.step(0); if (num(P.Pw, 10) <= 0) X.note("Халаагчийн чадал 0 Вт — объект орчны температурт үлдэнэ");
    } else { on = false; steady = false; }
    X.act("run", { on });
  }
  function fastF() {
    const pt = part(); if (ff > 0) { ff = 0; X.note("Түргэвчлэлтийг зогсоов"); return; }
    if (pt === "sink" && unstable) { X.note("Схем тогтворгүй — Fo ≤ 0.25 сонгоод дахин асаана уу", true); return; }
    ff = 4 * 3600; X.note(pt === "lump" ? (on ? "Хөргөлтийг түргэвчилж байна…" : "Бөмбөрцгийг 90 °C хүртэл түргэн халааж байна…") : "Тогтсон горим хүртэл түргэвчилж байна (|dT/dt| < 0.05 K/мин)…");
  }
  const I = {
    title: "Дулаан дамжуулалт: сэрвээ, албадмал ба чөлөөт конвекц, бөөгнөрсөн хөргөлт, 2D радиатор",
    goal: "Салхин сувагт <b>саваа сэрвээний</b> 8 термопарын тогтсон профайлаас m = √(hP/kA<sub>c</sub>)-г тодорхойлж <b>h, η<sub>f</sub>, Q<sub>f</sub></b>-г олох, агаарын хурдаар <b>Nu = C·Reⁿ</b>-г Черчилль–Бернштейн, Хилперттэй тулгах, чөлөөт конвекц (V = 0) ба цацрагийн хувийг ялгах; бөмбөрцгийн хөргөлтөөр (ln θ – t) h-г олж <b>Bi &lt; 0.1</b> бөөгнөрсөн загварын хязгаарыг Хейслерийн шийдтэй харьцуулах; <b>хавиргатай радиаторын 2D ил ялгаврын</b> загвараар Fo ≤ 1/4 тогтвортой байдал ба дулааны эсэргүүцэл R<sub>th</sub>-г судлах.",
    kit: ["Салхин суваг 380 × 150 мм, радиаль сэнс + инвертор (0–10 м/с)", "Термоанемометр ±(2 % + 0.05 м/с)", "Саваа сэрвээ Ø10 × 350 мм (Cu, CuZn37, Al 6082, AISI 304, POM), 8 K-төрлийн термопар", "Зэс халаагчийн блок 0–40 Вт (алдагдал G_b ≈ 0.025 Вт/K — паспортын утга), хэт халалтын хамгаалалт 130 °C", "Ø25 мм бөмбөрцөг төвдөө термопартай, 90 °C халаах хавтан", "Хавиргатай радиатор 78 × 46 × 100 мм, TO-247 халаагч", "8 сувгийн өгөгдөл цуглуулагч (0.1 °C)"],
    theory: "<p><b>Саваа сэрвээ:</b> d²θ/dx² − m²θ = 0, m = √(hP/(kA<sub>c</sub>)) = √(4h/(kD)), θ = T − T<sub>∞</sub>. Үзүүрийн конвекцийг залруулсан урт L<sub>c</sub> = L + D/4-тэй шийд θ/θ<sub>b</sub> = cosh m(L<sub>c</sub> − x)/cosh mL<sub>c</sub>; Q<sub>f</sub> = √(hPkA<sub>c</sub>)·θ<sub>b</sub>·tanh mL<sub>c</sub>, η<sub>f</sub> = tanh(mL<sub>c</sub>)/(mL<sub>c</sub>). 8 термопарын профайлаар m-ийг хамгийн бага квадратаар олж h = m²kD/4. Загвар: 35 эстэй 1D далд ялгавар, эс бүрт h(T).</p>" +
      "<p><b>Конвекц:</b> хөндлөн урсгал дахь цилиндр — Черчилль–Бернштейн: Nu = 0.3 + 0.62Re<sup>½</sup>Pr<sup>⅓</sup>/[1 + (0.4/Pr)<sup>⅔</sup>]<sup>¼</sup>·[1 + (Re/282000)<sup>⅝</sup>]<sup>⅘</sup>; чөлөөт (хэвтээ цилиндр) — Черчилль–Чу: Nu = {0.60 + 0.387Ra<sup>⅙</sup>/[1 + (0.559/Pr)<sup>9/16</sup>]<sup>8/27</sup>}²; хосолсон Nu³ = Nu<sub>F</sub>³ + Nu<sub>N</sub>³ (дээш урсгал хөвөх хүчийг дэмжинэ). Цацраг h<sub>r</sub> = εσ(T<sub>s</sub>² + T<sub>∞</sub>²)(T<sub>s</sub> + T<sub>∞</sub>). Хилперт: Nu = C·Reⁿ·Pr<sup>⅓</sup> (40 &lt; Re &lt; 4000: C = 0.683, n = 0.466). Агаарын шинж — Сазерландын томьёо, p = 86.5 кПа (Улаанбаатар).</p>" +
      "<p><b>Бөөгнөрсөн багтаамж:</b> Bi = hL<sub>c</sub>/k &lt; 0.1 (L<sub>c</sub> = V/A = D/6) үед θ/θ<sub>0</sub> = exp(−t/τ), τ = ρcV/(hA) — ln θ – t шулуун. Bi ≥ 0.1 үед дотоод градиент үүсч, төвийн муруйгаар бөөгнөрсөн аргаар олсон h дутуу гарна; Хейслерийн нэг гишүүнт шийд θ<sub>0</sub>/θ<sub>i</sub> = C<sub>1</sub>e<sup>−λ₁²Fo</sup>, 1 − λ₁cot λ₁ = Bi<sub>R</sub>. Бөмбөрцөг — Уитакер: Nu = 2 + (0.4Re<sup>½</sup> + 0.06Re<sup>⅔</sup>)Pr<sup>0.4</sup>(μ/μ<sub>s</sub>)<sup>¼</sup>; чөлөөт — Черчилль: Nu = 2 + 0.589Ra<sup>¼</sup>/[1 + (0.469/Pr)<sup>9/16</sup>]<sup>4/9</sup>.</p>" +
      "<p><b>2D ил (FTCS) схем:</b> T<sup>n+1</sup> = T<sup>n</sup> + Fo·Σ(T<sub>хөрш</sub> − T) + Fo·Bi<sub>Δ</sub>·(T<sub>∞</sub> − T) + q′Δt/(ρcΔx²), Fo = αΔt/Δx². Тогтвортой байх нөхцөл: дотоод эсэд Fo ≤ 1/4 (гадаргуугийн эсэд Fo(4 + 2Bi<sub>Δ</sub>) ≤ 1 гэх мэт); зөрчвөл шийд шатрын хэлбэрээр хэлбэлзэн өснө. R<sub>th</sub> = (T<sub>эх</sub> − T<sub>∞</sub>)/P; аналит үнэлгээ R = 1/[h(A<sub>b</sub> + Nη<sub>f</sub>A<sub>f</sub>)] — тархалтын эсэргүүцлийг тооцдоггүй.</p>",
    safety: "Халаагчийн блок ба саваа 130 °C хүртэл халах тул термопарыг зөвхөн хөргөсний дараа шилжүүлнэ; 90 °C-ийн бөмбөрцгийг хавчуургаар барина; сэнсний сараалжгүй үед гар оруулахгүй; халаагчийг газардуулгатай залгуурт залгана; хэт халалтын хамгаалалтыг хэзээ ч хаахгүй.",
    steps: ["Материал, агаарын хурд, халаагчийн чадлыг тохируулж эхлүүлнэ", "Тогтсон горимд (|dT/dt| < 0.05 K/мин) хүрэхийг хүлээнэ", "Термопарын профайлаас m, h, η_f-г тодорхойлно", "4+ хурдад давтаж Nu = C·Reⁿ-г Хилперттэй тулгана", "Бөмбөрцгийн хөргөлт: ln θ – t, Bi < 0.1 шалгуур", "2D радиатор: Fo-ийн тогтвортой байдал, R_th", "Дүгнэлт: корреляцтай тулгах"],
    params: [
      { k: "part", n: "Туршилтын объект", opts: [["fin", "Саваа сэрвээ Ø10 × 350 мм"], ["lump", "Бөмбөрцөг Ø25 мм — хөргөлт"], ["sink", "Хавиргатай радиатор (2D FTCS)"]], v: "fin" },
      { k: "mat", n: "Материал", opts: [["cu", "Зэс (k = 386)"], ["br", "Гууль (k = 110)"], ["al", "Хөнгөн цагаан 6082 (k = 170)"], ["ss", "Зэвэрдэггүй ган 304 (k = 16.2)"], ["pom", "POM хуванцар (k = 0.31)"]], v: "al" },
      { k: "V", n: "Агаарын хурд (сэнс)", u: "м/с", min: 0, max: 10, step: 0.5, v: 3 },
      { k: "Pw", n: "Халаагчийн чадал", u: "Вт", min: 0, max: 40, step: 0.5, v: 10 },
      { k: "eps", n: "Гадаргуу", opts: [["0.1", "Өнгөлсөн (ε ≈ 0.10)"], ["0.85", "Хар будаг / анодласан (ε ≈ 0.85)"]], v: "0.1" },
      { k: "Ta", n: "Орчны агаарын температур", u: "°C", min: 10, max: 30, step: 1, v: 20 },
      { k: "fo", n: "2D схемийн Fo (радиатор)", opts: [[0.1, "Fo = 0.10"], [0.2, "Fo = 0.20"], [0.25, "Fo = 0.25 (хязгаар)"], [0.3, "Fo = 0.30 (> 1/4)"]], v: 0.2 },
      { k: "acc", n: "Хугацааны хурдасгал", u: "×", min: 1, max: 200, step: 1, v: 40 },
      { k: "cv", n: "График", opts: [["prof", "Профайл / ln θ – t / T(x)"], ["corr", "Корреляц: Nu–Re, h–V, R_th–V"], ["hist", "Цагийн түүх"]], v: "prof" },
    ],
    actions: [{ k: "run", n: "Халаагч асаах / унтраах", icon: "play", pri: true }, { k: "ff", n: "Тогтсон горим хүртэл түргэвчлэх", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "eval", n: "Дүгнэлт", icon: "board" }, { k: "clr", n: "Бүртгэл цэвэрлэх", icon: "reset" }],
    chart: { x: "x, мм", y: "θ/θ_b", type: "both", series: [{ n: "Термопар", c: "#e11d48" }, { n: "cosh тохируулга", c: "#2563eb" }, { n: "Онол (корреляц)", c: "#94a3b8" }] },
    cols: COLS.fin,
    view: { pos: [0.8, 7.0, 13.6], target: [0.2, 4.2, 0] },
    reset() {
      seed = newSeed(); R1 = rng(seed); RN = rng(seed ^ 0x3c6ef372); RV = rng(seed ^ 0x1b873593); initRand();
      dataF = []; dataL = []; dataS = []; fitF = null; sawU = false; hist = [[], []]; simT = 0; hSteps = 0; lTau = NaN; biNow = NaN;
      stopAll(); initField(); I.cols = COLS[part()]; focus(); paint(); setChart(); X.result(null); drawBoard(); drawLog(); drawDev();
    },
    onParam(k) {
      if (k === "part") { stopAll(); initField(); simT = 0; hist = [[], []]; emitRows(); focus(); const pt = part();
        X.look(pt === "lump" ? [0.4, 3.9, 0] : [DXC + 1.2, YR, 0], pt === "lump" ? 12 : pt === "fin" ? 10 : 8.5); paint(); setChart(); drawBoard(); }
      else if (k === "mat") { stopAll(); initField(); simT = 0; X.note(`Материал: ${mt().n} — загварыг эхний төлөвөөс эхлүүлэв`); paint(); drawBoard(); }
      else if (k === "Ta") { if (!on) { const ta = Ta(); TF.fill(ta); TH.fill(ta); } }
      else if (k === "cv") setChart();
      else if (k === "fo" && part() === "sink") { sAcc = 0; if (num(P.fo, 0.2) > 0.25) X.note("Fo > 1/4: ил схемийн тогтвортой байдлын нөхцөл зөрчигдөнө — асаахад шийд хэлбэлзэн тэсэрнэ"); }
      if (k === "V" || k === "Pw" || k === "eps") { rPrev = NaN; rT = 0; steady = false; }
    },
    onAction(k) {
      if (k === "run") run(); else if (k === "ff") fastF();
      else if (k === "rec") { const pt = part(); if (pt === "fin") recF(); else if (pt === "lump") recL(); else recS(); }
      else if (k === "eval") evaluate();
      else if (k === "clr") { const pt = part(); if (pt === "fin") { dataF = []; fitF = null; } else if (pt === "lump") { dataL = []; lFit = null; } else dataS = []; X.clearRows(); setChart(); X.result(null); }
    },
    tick(dt) {
      dt = Math.min(dt, 0.05);   // кадрын алхмын хязгаар (таб буцаж ирэх үед үсрэхгүй)
      const pt = part();
      if (ff > 0) {
        ff -= Math.max(1, advance(600, pt === "sink" ? 1e6 : 700));
        const end = pt === "lump" ? (on ? lDone : TS[0] >= 89.5 && TS[BNR] >= 89.5) : steady || unstable || trip || (!on && simT > 300 && Math.abs(rate) < 0.02);
        if (end || ff <= 0) { ff = 0; if (!unstable && !trip) X.note(pt === "lump" ? (on ? "Хөргөлт дууслаа — «Бүртгэх»" : "Бөмбөрцөг 90 °C хүртэл халлаа") : steady ? `Тогтсон горимд хүрэв (t = ${clock(simT)})` : "Түргэвчлэлт дууслаа"); setChart(); }
      } else advance(dt * num(P.acc, 40, 1, 200), pt === "sink" ? 2500 : 300);
      if (steady && !wasSt) X.step(1); wasSt = steady;
      if (pt === "lump") { mv = clamp(mv + (on ? dt : -dt) / 1.2, 0, 1); const e = mv * mv * (3 - 2 * mv); sph.position.set(lerp(OV[0], DU[0], e), lerp(OV[1], DU[1], e) + Math.sin(e * Math.PI) * 1.3, lerp(OV[2], DU[2], e)); }
      rotor.rotation.z -= dt * vAct() * 4;
      particles(dt, pt);
      if (gV(dt)) paint();
      if (gB(dt)) { drawBoard(); drawLog(); setL(lbl, status()); }
      if (gC(dt)) { chartLive(); drawDev(); }
      if (gH(dt) && (pt !== "lump" || on)) histAdd();
    },
    read() {
      const pt = part();
      if (pt === "fin") return [["V (анемометр)", nf(vAct(), 2), "м/с"], ["T1 / T8", `${nf(tcR(0), 1)} / ${nf(tcR(7), 1)}`, "°C"], ["Халаагч", trip ? "ХАМГААЛАЛТ" : on ? nf(pwr(), 1) : "унтраалттай", on && !trip ? "Вт" : ""], ["dT/dt", nf(rate, 2), "K/мин"], ["Төлөв", steady ? "тогтсон" : "шилжилтийн", ""], ["Хугацаа", clock(simT), ""]];
      if (pt === "lump") return [["T төв / гадаргуу", `${nf(TS[0], 1)} / ${nf(TS[BNR], 1)}`, "°C"], ["Байрлал", inOven ? "халаах хавтан" : "урсгалд", ""], ["θ/θ₀", Number.isFinite(l0) && lsN ? nf((lsY[lsN - 1] - taM()) / l0, 3) : "—", ""], ["t", clock(lt), ""], ["Bi (одоо)", nf(biNow, 3), ""]];
      const p = pwr(); return [["T эх / max", `${nf(srcT(), 1)} / ${nf(hMx, 1)}`, "°C"], ["R_th", p > 0.2 ? nf((srcT() - Ta()) / p, 3) : "—", "K/Вт"], ["Fo / Δt", `${nf(num(P.fo, 0.2), 2)} / ${nf(sinkDt() * 1000, 2)} мс`, ""], ["2D алхам", String(hSteps), ""], ["Төлөв", unstable ? "ТОГТВОРГҮЙ" : steady ? "тогтсон" : "шилжилтийн", ""]];
    },
    busy: () => on || ff > 0,
    snap: () => ({ seed, sawU, dataF: dataF.slice(-20), dataL: dataL.slice(-20), dataS: dataS.slice(-20) }),
    load(s) {
      if (!s) return; seed = num(s.seed, seed) >>> 0; R1 = rng(seed); RN = rng(seed ^ 0x3c6ef372); RV = rng(seed ^ 0x1b873593); initRand(); sawU = !!s.sawU;
      const san = (a, keys) => (Array.isArray(a) ? a.filter((d) => d && keys.every((q) => Number.isFinite(d[q]))).slice(-20).map((d) => Object.assign({}, d, { mat: FMAT[d.mat] ? d.mat : "al", ms: (FMAT[d.mat] || FMAT.al).s, st: !!d.st })) : []);
      dataF = san(s.dataF, ["V", "Re", "tb", "mf", "h", "hc", "hr", "Nu", "NuT", "eta", "Q", "Pw", "Pr", "mth"]).map((d) => Object.assign(d, { th: Array.isArray(d.th) && d.th.length === 8 && d.th.every(Number.isFinite) ? d.th : null }));
      dataL = san(s.dataL, ["V", "Re", "tau", "r2", "hl", "Bi", "hT", "Nu"]).map((d) => Object.assign(d, { ok: d.Bi < 0.1, hH: Number.isFinite(d.hH) ? d.hH : NaN }));
      dataS = san(s.dataS, ["V", "fo", "dt", "h", "ts", "mx", "Rth", "Ran", "eta"]);
      fitF = dataF.filter((d) => d.th).pop() || null; setChart(); drawBoard();
    },
    dispose() { [rtex, wtex].forEach((t) => t.dispose()); [rotM, backM, rodM, sphM, hsM].forEach((m) => m.dispose()); rodG.dispose(); hsIM.geometry.dispose(); tcIM.geometry.dispose(); },
  };
  return I;
};

L.sim("mtlab", (X, mode, sub) => (M[mode] || M.som)(X, sub));
})();
