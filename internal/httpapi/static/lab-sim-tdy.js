/* surgalt.mn — лабораторийн хөдөлгүүр «tdy»: «Вагон, илчит тэрэгний хөдөлгөөний динамик» салбарын 1–4-р лаборатори (их сургуулийн «Галт
   тэрэгний зүтгэлтийн онол», «Хөдлөх бүрэлдэхүүний динамик», «Галт тэрэгний тоормос» хөтөлбөрийн түвшин; 1520 мм цариг, ПТР — галт тэрэгний
   зүтгэлтийн тооцооны дүрмийн зарчим). Тоон өгөгдөл бүр — СУРГАЛТЫН УТГА (2ТЭ116, ТЭМ2, ачаатай хагас вагон, купе вагоны жишээгээр).
   trac — динамометрийн вагоны сорил: илчит тэрэг + вагон-лаборатори + Q т бүрэлдэхүүн хэвтээ/өгсүүр замаар; позиц бүрд хурд тогтворжтол
          туршиж дэгээн дээрх хүч F_д-г (seed-тэй шуугиантай) хэмжинэ → F_к = F_д + P(w₀′ + i)g; тоормослогч илчит тэрэгний ачаалал B-ээр
          хурдыг өөрчилж бүрэн позицийн шинжийг байгуулан паспорттой тулгана (бодит чадлын коэффициент k_P — далд, seed), хурдатгах сорил
          t(0 → v) ба тэнцвэрийн хурд Q-ээс хамаарах (locop.trac-ийн барьцалдалт, жингийн нормыг давтахгүй)
   mot  — хувийн тэнцүүлэгч хүчний диаграмм: f_к(v), w₀ = (P·w₀′ + Q·w₀″)/(P + Q), b_т = 1000·ϑ_р·φ_кр; зүтгэлт f_к − w₀, гүйлт −w_ox,
          тоормос −(w_ox + 0.5b_т); dv/dt = ζ(r − i), ζ = 120 км/ц²/(Н/кН) (γ ≈ 0.06); диаграммаас уншсан утгыг шалгуулах, Δv аргаар t, s
   wr   — дугуй–рельсийн хүрэлцээ: Герцийн эллипс (бүрэн эллипс интеграл — AGM), a, b, p₀, τ_max ба түүний гүн; шугаман гулсалтын хүч →
          ханалт, гулсалтын хурдаар үрэлт буурах; гадаргуу, хурд, элсээр барьцалдалт ψ; дугуйн хосыг моментоор ачаалж хий эргэлт эхлэх цэгийг
          тогтооно (дугуйн эргэлтийн тэгшитгэл — шугамчилсан далд Эйлерийн дэд алхам). railm.safety-ийн Y/Q-г давтахгүй
   brk  — тоормосны зам: S_т = S_п + S_д, t_п (тэнхлэгийн тоо, i), S_д = Σ 4.17(v_н² − v_к²)/(1000ϑ_рφ_кр + w_ox + i) (Δv = 10 км/ц), чугун ба
          композит колодк; S(v₀) ба нормын зайд (сургалтын 1000/1200 м) зогсох зөвшөөрөгдөх хурд v_доп(i); 3D тоормосны сорил (шугамын
          дүүргэлт, seed-тэй хазайлт), зам дагуух пикет ба хэмжилтийн тэмдэг
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; том биетийг масштабтай диорамаар. Кадр бүрд геометр, материал үүсгэхгүй; давтагдах
   биет — InstancedMesh; санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap/load-д хадгална); канвас ≤ 10 Гц. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE; if (!T) return;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, GW = 9.81, ZETA = 120;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const oneOf = (v, list, d) => list.includes(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v), s = a.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); return (v < 0 && +s !== 0 ? "−" : "") + s; };
const cell = (v, d = 1) => Number.isFinite(v) ? (+v.toFixed(d) || 0) : "—";
const r1 = (v) => Math.round(fin(v) * 10) / 10, r3 = (v) => Math.round(fin(v) * 1000) / 1000;
const mmss = (s) => { if (!Number.isFinite(s)) return "—"; const t = Math.max(0, Math.round(s)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
const mean = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, vertexColors: !!o.vc });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
let SEQ = 0;
const newSeed = () => ((((Date.now() % 2147483647) + 7919 * ++SEQ) * 2654435761) >>> 0) || 1;
const sub = (sd, i) => ((sd ^ Math.imul(i + 1, 0x9E3779B1)) >>> 0) || 1; // seed-ээс хамааралгүй дэд урсгал (хэмжилт бүрд)
const seedOf = (v) => (Math.floor(num(v, 1, 4294967295, 1)) >>> 0) || 1;
function root(f, a, b) { let fa = f(a); for (let n = 0; n < 50; n++) { const m = (a + b) / 2, fm = f(m); if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; }
function kill(o) { if (!o) return; o.parent?.remove(o); o.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) if (!mm.userData?.shared) { mm.map?.dispose?.(); mm.dispose?.(); } }); }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function box2(c, x, y, w, h, fill, stroke, lw = 2) { if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.strokeRect(x, y, w, h); } }
function line2(c, pts, col, lw = 2, dash) { c.strokeStyle = col; c.lineWidth = lw; c.setLineDash(dash || []); c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
  c.stroke(); c.setLineDash([]); }
function dot(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }

/* ---------- 3D туслах ---------- */
const _m4 = new T.Matrix4(), _v = new T.Vector3(), _q = new T.Quaternion(), _q2 = new T.Quaternion(), _s = new T.Vector3();
const UPV = new T.Vector3(0, 1, 0), XV = new T.Vector3(1, 0, 0), ZV = new T.Vector3(0, 0, 1);
function imesh(X, geo, mt, n, parent, col) { const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m);
  for (let i = 0; i < Math.max(1, n); i++) hide(m, i); if (col) { const c = X.col(col); for (let i = 0; i < Math.max(1, n); i++) m.setColorAt(i, c); } return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
// дугуй: нэгж цилиндрийн тэнхлэг z-ийн дагуу, ang — эргэлтийн өнцөг (рад)
function putW(im, i, x, y, z, r, w, ang) { _q.setFromAxisAngle(ZV, -ang); _q2.setFromAxisAngle(XV, Math.PI / 2); _q.multiply(_q2); _m4.compose(_v.set(x, y, z), _q, _s.set(r, w, r)); im.setMatrixAt(i, _m4); }
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
const cylG = (r, h, x = 0, y = 0, z = 0, seg = 12, r2) => { const g = new T.CylinderGeometry(r, r2 ?? r, h, seg); g.translate(x, y + h / 2, z); return g; };
function mergeG(gs) {
  let nv = 0, ni = 0; for (const g of gs) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni); let ov = 0, oi = 0;
  for (const g of gs) {
    const n = g.attributes.position.count; pos.set(g.attributes.position.array, ov * 3); nor.set(g.attributes.normal.array, ov * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, ov * 2);
    if (g.index) { const a = g.index.array; for (let k = 0; k < a.length; k++) idx[oi + k] = a[k] + ov; oi += a.length; } else { for (let k = 0; k < n; k++) idx[oi + k] = ov + k; oi += n; }
    ov += n; g.dispose();
  }
  const m = new T.BufferGeometry(); m.setAttribute("position", new T.BufferAttribute(pos, 3)); m.setAttribute("normal", new T.BufferAttribute(nor, 3)); m.setAttribute("uv", new T.BufferAttribute(uv, 2));
    m.setIndex(new T.BufferAttribute(idx, 1)); return m;
}
// канвас хавтан (өөрийн текстур): draw(fn) — өөрчлөгдсөн үед л дуудна
function board(X, w, h, px = 1024, o = {}) {
  const W = px, H = Math.round(px * h / w), [cv, c] = canvas(W, H), tex = ctex(cv);
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: !!o.clear }));
  mesh.userData.zoom = cv; // дарахад томоор
  return { mesh, cv, c, W, H, draw(fn) { c.setTransform(1, 0, 0, 1, 0, 0); if (o.clear) c.clearRect(0, 0, W, H); else { c.fillStyle = o.bg || "#0b1220"; c.fillRect(0, 0, W, H); } fn(c, W, H); tex.needsUpdate = true; } };
}
// хөлтэй самбар: {g, b}
function standB(X, w, h, y0, px = 1024) {
  const g = new T.Group(), b = board(X, w, h, px);
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  b.mesh.position.set(0, y0 + h / 2, 0); g.add(b.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.set(s * w * 0.38, 0, -0.06); g.add(leg); });
  return { g, b };
}
// сум (хүч): гол + үзүүр, урт ба чиглэлийг тохируулна (геометр нэг удаа)
function arrow(X, hex, r = 0.025, parent) {
  const g = new T.Group(), m = own(X, hex, { e: hex, ei: 0.45, r: 0.4 });
  const sh = new T.Mesh(cylG(r, 1), m), hd = new T.Mesh(new T.ConeGeometry(r * 2.6, 1, 14), m); g.add(sh, hd); (parent || X.g).add(g);
  return { g, set(x, y, z, dx, dy, dz, len) {
    const l = Math.max(1e-3, len); g.position.set(x, y, z); _v.set(dx, dy, dz); if (_v.lengthSq() < 1e-9) _v.set(0, 1, 0); _v.normalize(); g.quaternion.setFromUnitVectors(UPV, _v);
    const hl = Math.min(l * 0.4, r * 7); sh.scale.set(1, Math.max(1e-3, l - hl), 1); hd.scale.set(1, hl, 1); hd.position.y = l - hl / 2; g.visible = len > 1e-3; } };
}
// бөөмсийн систем (ShaderMaterial, GLSL ES 1.0): нэг draw call
function ptsys(X, n, o = {}) {
  const geo = new T.BufferGeometry(), pos = new Float32Array(n * 3), pc = new Float32Array(n * 3), al = new Float32Array(n), sz = new Float32Array(n);
  geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("pcol", new T.BufferAttribute(pc, 3)); geo.setAttribute("alpha", new T.BufferAttribute(al, 1)); geo.setAttribute("psize",
    new T.BufferAttribute(sz, 1));
  const m = new T.ShaderMaterial({ uniforms: { uS: { value: o.scale || 700 } }, transparent: true, depthWrite: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending,
    vertexShader: "attribute vec3 pcol; attribute float alpha; attribute float psize; uniform float uS; varying vec3 vC; varying float vA; " +
      "void main(){ vC = pcol; vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(psize * uS / max(0.2, -mv.z), 1.0, 96.0); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying vec3 vC; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; gl_FragColor = vec4(vC, vA * (1.0 - r)); }" });
  const p = new T.Points(geo, m); p.frustumCulled = false; p.renderOrder = 6; (o.parent || X.g).add(p);
  const age = new Float32Array(n).fill(99), vel = new Float32Array(n * 3);
  return { p, pos, pc, al, sz, n, age, vel, upd() { for (const k of ["position", "pcol", "alpha", "psize"]) geo.attributes[k].needsUpdate = true; } };
}
const hex3 = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
// дугуйн текстур: диск, 6 нүх, улаан тэмдэг — эргэлт ба хий эргэлт харагдана
function wheelTex() {
  const [cv, c] = canvas(128, 128); c.fillStyle = "#3f4650"; c.fillRect(0, 0, 128, 128); dot(c, 64, 64, 63, "#a7b0ba"); dot(c, 64, 64, 53, "#525b66");
  for (let k = 0; k < 6; k++) { const a = k * TAU / 6; dot(c, 64 + Math.cos(a) * 32, 64 + Math.sin(a) * 32, 8, "#1f2937"); }
  dot(c, 64, 64, 13, "#cbd5e1"); c.fillStyle = "#ef4444"; c.fillRect(59, 4, 10, 18); return ctex(cv);
}

/* ---------- төмөр замын диорам ---------- */
// урт зам: газар, далан, балласт, «гүйдэг» дэр мод, пикет, шон. k — дм/м; рельсийн толгой y = 0.6k. move(off) — харагдах шилжилт (дм)
function runway(X, par, k, low, o = {}) {
  const x0 = o.x0 ?? -34, len = o.len ?? 100, yr = 0.6 * k, ga = 0.76 * k;
  const add = (m, x, y, z) => { m.position.set(x, y, z); par.add(m); return m; };
  add(X.box(len + 20, 0.04, 22, o.gc || "#b8ac8c", { r: 1 }), x0, -1.3 * k - 0.04, -2);
  add(X.box(len, 1.3 * k, 9 * k, "#8d7f6a", { r: 0.95 }), x0, -1.3 * k, 0);
  const bal = add(X.box(len, 0.25 * k, 4.2 * k, "#8b857a", { r: 0.95 }), x0, 0, 0);
  for (const s of [-1, 1]) add(X.box(len, 0.18 * k, 0.075 * k, "#a1a1aa", { m: 0.85, r: 0.3 }), x0, 0.42 * k, s * ga);
  const sp = (low ? 1.6 : 0.9) * k, n = Math.ceil(len / sp), SL = new T.Group(); par.add(SL);
  const sl = imesh(X, boxG(0.26 * k, 0.17 * k, 2.75 * k), own(X, "#5b4636", { r: 0.9 }), n, SL); for (let i = 0; i < n; i++) put(sl, i, x0 + len / 2 - i * sp, 0.25 * k, 0); U(sl);
  const pk = 100 * k, PK = new T.Group(); par.add(PK); const npk = Math.ceil(len / pk) + 1;
  const pim = imesh(X, boxG(0.25 * k, 1.6 * k, 0.25 * k), own(X, "#f1f5f9", { r: 0.5 }), npk, PK); for (let i = 0; i < npk; i++) put(pim, i, x0 + len / 2 - i * pk, 0, 3.4 * k); U(pim);
  const pl = 50 * k, PL = new T.Group(); par.add(PL); const npl = Math.ceil(len / pl) + 1;
  const pol = imesh(X, cylG(0.13 * k, 8 * k), own(X, "#6b4f3a", { r: 0.85 }), npl, PL); for (let i = 0; i < npl; i++) put(pol, i, x0 + len / 2 - i * pl, -1.3 * k, -6.5 * k); U(pol);
  X.tag(bal, "Балласт призм, дэр мод — галт тэрэг хөдлөхөд зам «гүйж» харагдана (харагдах хурдыг удаашруулсан)");
  X.tag(pim, "Пикетийн багана — 100 м тутам"); X.tag(pol, "Холбооны шон — 50 м тутам");
  return { yr, ga, move(off) { SL.position.x = -(((off % sp) + sp) % sp); PK.position.x = -(((off % pk) + pk) % pk); PL.position.x = -(((off % pl) + pl) % pl); } };
}
// илчит тэрэгний секц (2ТЭ116 маягийн, схемчилсэн): k — дм/м, dir = 1 — кабин +x талд; суурь y = 0 — рельсийн толгой
function locoSec(X, k, o = {}) {
  const g = new T.Group(), ln = (o.len || 18.15) * k, w = 3.1 * k, yb = 1.5 * k, h = 3.35 * k, dir = o.dir || 1, bm = own(X, o.c || "#166534", { r: 0.45, m: 0.25 });
  const add = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
  add(X.box(ln * 0.99, 0.32 * k, w * 0.94, "#1f2937", { r: 0.6, m: 0.3 }), 0, yb - 0.32 * k, 0);
  const body = add(X.rbox(ln * 0.95, h, w, 0.22 * k, bm), 0, yb, 0);
  add(X.box(ln * 0.952, 0.26 * k, w * 1.012, "#facc15", { r: 0.5 }), 0, yb + h * 0.34, 0);
  add(X.rbox(ln * 0.84, 0.3 * k, w * 0.84, 0.1 * k, "#4b5563", { r: 0.6, m: 0.35 }), -dir * ln * 0.05, yb + h - 0.06 * k, 0);
  const xf = dir * ln * 0.476, gl = X.mat("#1b3150", { r: 0.12, m: 0.6 });
  add(X.box(0.06 * k, 0.95 * k, w * 0.8, gl), xf, yb + h * 0.56, 0);
  for (const s of [-1, 1]) {
    add(X.box(1.5 * k, 0.8 * k, 0.05 * k, gl), xf - dir * 1.25 * k, yb + h * 0.58, s * w * 0.505);
    add(X.box(ln * 0.36, h * 0.36, 0.05 * k, "#0f3d22", { r: 0.7 }), -dir * ln * 0.16, yb + h * 0.48, s * w * 0.505);
    for (const b of [-1, 1]) add(X.box(5.0 * k, 0.42 * k, 0.16 * k, "#111827", { r: 0.6, m: 0.4 }), b * ln * 0.3, 0.42 * k, s * 1.02 * k);
  }
  add(X.rbox(4.6 * k, 0.8 * k, w * 0.7, 0.1 * k, "#374151"), 0, 0.42 * k, 0);
  add(X.sphere(0.17 * k, X.mat("#fff7d6", { e: "#fde68a", ei: 1.4 })), xf + dir * 0.03 * k, yb + h * 0.9, 0);
  add(X.box(0.12 * k, 0.45 * k, w * 0.9, "#b91c1c"), dir * ln * 0.497, yb - 0.3 * k, 0);
  add(X.cyl(0.18 * k, 0.2 * k, 0.45 * k, "#1f2937"), -dir * ln * 0.08, yb + h + 0.2 * k, 0);
  const axles = []; for (const b of [-1, 1]) for (const j of [-1, 0, 1]) axles.push(b * ln * 0.3 + j * 1.85 * k);
  return { g, ln, axles, r: 0.525 * k, body, bm, ex: [-dir * ln * 0.08, yb + h + 0.7 * k] };
}
// динамометрийн вагон-лаборатори (зорчигчийн вагоны их биетэй)
function dynCar(X, k) {
  const g = new T.Group(), ln = 24.5 * k, w = 3.1 * k, yb = 1.3 * k, h = 3.05 * k;
  const add = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
  add(X.box(ln * 0.98, 0.3 * k, w * 0.9, "#1f2937", { r: 0.6 }), 0, yb - 0.3 * k, 0);
  const body = add(X.rbox(ln * 0.97, h, w, 0.25 * k, "#1e3a8a", { r: 0.45, m: 0.2 }), 0, yb, 0);
  add(X.rbox(ln * 0.94, 0.4 * k, w * 0.9, 0.15 * k, "#94a3b8", { r: 0.5, m: 0.3 }), 0, yb + h - 0.08 * k, 0);
  const sd = board(X, ln * 0.9, h * 0.62, 1024);
  sd.draw((c, W, H) => {
    c.fillStyle = "#1e3a8a"; c.fillRect(0, 0, W, H); c.fillStyle = "#f8fafc"; c.fillRect(0, H * 0.62, W, H * 0.12);
    for (let j = 0; j < 11; j++) { const x = W * 0.06 + j * W * 0.083; c.fillStyle = "#0f1d33"; c.fillRect(x, H * 0.12, W * 0.06, H * 0.38); c.strokeStyle = "#cbd5e1"; c.lineWidth = 3; c.strokeRect(x,
      H * 0.12, W * 0.06, H * 0.38); }
    txt(c, "ДИНАМОМЕТРИЙН ВАГОН-ЛАБОРАТОРИ", W / 2, H * 0.87, { f: F(Math.round(H * 0.17), 800), c: "#fde68a", a: "center" });
  });
  sd.mesh.position.set(0, yb + h * 0.48, w / 2 + 0.004); g.add(sd.mesh);
  const s2 = sd.mesh.clone(); s2.rotation.y = Math.PI; s2.position.z = -w / 2 - 0.004; g.add(s2);
  for (const b of [-1, 1]) for (const s of [-1, 1]) add(X.box(3.2 * k, 0.4 * k, 0.14 * k, "#111827", { r: 0.6, m: 0.4 }), b * ln * 0.36, 0.38 * k, s * 0.98 * k);
  add(X.cyl(0.1 * k, 0.1 * k, 1.2 * k, "#cbd5e1", { m: 0.7 }), ln * 0.3, yb + h, 0);
  const axles = []; for (const b of [-1, 1]) for (const j of [-1, 1]) axles.push(b * ln * 0.36 + j * 1.2 * k);
  return { g, ln, axles, r: 0.475 * k, body };
}
// хагас вагоны их бие (нэгж хэмжээ, суурь y = 0)
function gonG() {
  const g = [boxG(1, 0.08, 1), boxG(1, 1, 0.05, 0, 0, 0.475), boxG(1, 1, 0.05, 0, 0, -0.475), boxG(0.04, 1, 1, 0.48), boxG(0.04, 1, 1, -0.48)];
  for (let j = 0; j < 9; j++) { const x = -0.44 + j * 0.11; g.push(boxG(0.022, 0.96, 0.03, x, 0, 0.5), boxG(0.022, 0.96, 0.03, x, 0, -0.5)); }
  return mergeG(g);
}
// бүрэлдэхүүн: илчит тэрэгний секцүүд + [вагон-лаборатори] + хагас вагонууд (InstancedMesh); бүх дугуй нэг InstancedMesh-д
function consist(X, par, k, yr, o = {}) {
  const g = new T.Group(); par.add(g); const nSec = o.nSec ?? 2, nWag = o.nWag ?? 8, gp = 1.0 * k, wl = []; let x = o.xh ?? 7;
  const secs = []; for (let j = 0; j < nSec; j++) { const s = locoSec(X, k, { dir: j % 2 ? -1 : 1, c: o.c, len: o.secLen }); s.g.position.set(x - s.ln / 2, yr, 0); g.add(s.g);
    for (const ax of s.axles) wl.push([x - s.ln / 2 + ax, s.r]); secs.push(s); x -= s.ln + gp * 0.2; }
  const xLoco = x + gp * 0.2; let dyn = null;
  if (o.dyn) { x -= o.gap ?? gp; dyn = dynCar(X, k); dyn.g.position.set(x - dyn.ln / 2, yr, 0); g.add(dyn.g); for (const ax of dyn.axles) wl.push([x - dyn.ln / 2 + ax, dyn.r]); x -= dyn.ln; }
  const nLD = wl.length, Lw = 13.92 * k, W = 3.1 * k, xs = [];
  const gon = imesh(X, gonG(), own(X, "#ffffff", { r: 0.75, m: 0.15 }), nWag, g), load = imesh(X, boxG(1, 1, 1), own(X, "#1c1917", { r: 0.95 }), nWag, g);
  const bog = imesh(X, boxG(1, 1, 1), own(X, "#1f2937", { r: 0.6, m: 0.4 }), nWag * 4, g);
  const cA = X.col("#7c4a2d"), cB = X.col("#6b2f24"); for (let j = 0; j < nWag; j++) gon.setColorAt(j, j % 3 === 1 ? cB : cA);
  for (let j = 0; j < nWag; j++) { x -= gp * 0.3; const xc = x - Lw / 2; xs.push(xc); for (const b of [-1, 1]) for (const a of [-1, 1]) wl.push([xc + b * 4.3 * k + a * 0.925 * k, 0.475 * k]); x -= Lw; }
  const wi = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 18), new T.MeshStandardMaterial({ map: wheelTex(), roughness: 0.45, metalness: 0.55 }), wl.length * 2);
  wi.instanceMatrix.setUsage(T.DynamicDrawUsage); wi.frustumCulled = false; g.add(wi);
  X.tag(gon, "Ачааны бүрэлдэхүүн: ачаатай хагас вагон 12-132 (93 т брутто, 4 тэнхлэг, тэрэг 18-100) — InstancedMesh"); X.tag(wi, "Дугуйн хос (илчит тэрэг Ø1050, вагон Ø950 мм)");
  const C = { g, secs, dyn, xLoco, xTail: x, xs, gon, load, bog, wi, nWag, nVis: nWag, dist: 0,
    show(n, empty) { C.nVis = clamp(n, 0, nWag);
      for (let j = 0; j < nWag; j++) { const xc = xs[j];
        if (j >= C.nVis) { hide(gon, j); hide(load, j); for (let q = 0; q < 4; q++) hide(bog, j * 4 + q); continue; }
        put(gon, j, xc, yr + 1.25 * k, 0, Lw * 0.97, 2.2 * k, W); if (empty) hide(load, j); else put(load, j, xc, yr + 2.95 * k, 0, Lw * 0.93, 0.5 * k, W * 0.88);
        let q = 0; for (const b of [-1, 1]) for (const s of [-1, 1]) put(bog, j * 4 + q++, xc + b * 4.3 * k, yr + 0.3 * k, s * 0.98 * k, 2.5 * k, 0.5 * k, 0.12 * k); }
      U(gon); U(load); U(bog); C.spin(0); },
    spin(dd) { C.dist += dd; const lim = nLD + C.nVis * 8;
      for (let i = 0; i < wl.length; i++) { const [xw, r] = wl[i]; for (let s = 0; s < 2; s++) { if (i >= lim) hide(wi, i * 2 + s); else putW(wi, i * 2 + s, xw, yr + r, (s ? 1 : -1) * 0.76 * k, r,
        0.15 * k, C.dist / r); } }
      U(wi); } };
  C.show(nWag, false); return C;
}

/* ======================= зүтгэлтийн нийтлэг загвар (ПТР-ийн зарчим, сургалтын утга) ======================= */
// P — масс (т), ax — тэнхлэг, F_кр/v_р — тооцоот зүтгэх хүч (кН) ба хурд (км/ц), F_тр — хөдлөх үеийн хүч, np — позицийн тоо, len — урт (м)
const LOCS = {
  te116: { n: "2ТЭ116 (2 секц, 2 × 2250 кВт)", sh: "2ТЭ116", P: 276, ax: 12, Fkr: 506, vr: 24.2, Ftr: 795, vmax: 100, np: 15, len: 36.3, sec: 2 },
  tem2: { n: "ТЭМ2 (883 кВт)", sh: "ТЭМ2", P: 120, ax: 6, Fkr: 206, vr: 11, Ftr: 353, vmax: 100, np: 8, len: 17.0, sec: 1 },
};
// позиц k-ийн зүтгэх шинж (кН): гүйдлийн хязгаар · тогтмол чадлын гипербол; kP, kI — бодит/паспортын харьцаа (trac-ийн далд утга)
function Fk(Lc, v, k, kP = 1, kI = 1) {
  if (k <= 0) return 0; const u = clamp(k / Lc.np, 0, 1), pf = Math.pow(0.35 + 0.65 * u, 2.3), uf = 0.3 + 0.7 * u, vv = Math.max(v, 0.5);
  const Fh = Lc.Fkr * Lc.vr / vv * pf * kP * (1 - 0.0018 * Math.max(0, v - Lc.vr)), Fi = Lc.Ftr * uf * kI * (1 - 0.006 * v);
  return Math.max(0, Math.min(Fh, Fi));
}
// үндсэн хувийн эсэргүүцэл, Н/кН (= кгс/т), үеэр холбосон зам
const wLoc = (v) => 1.9 + 0.01 * v + 0.0003 * v * v;                       // w₀′ — илчит тэрэг зүтгэлтэд
const wLocX = (v) => 2.4 + 0.011 * v + 0.00035 * v * v;                    // w_x — сул явалт (тоормос, гүйлт)
const wFr = (v, q0) => q0 > 6 ? 0.7 + (3 + 0.1 * v + 0.0025 * v * v) / q0 : 1.0 + 0.044 * v + 0.00024 * v * v; // w₀″ — 4 тэнхлэгт ачааны вагон (булт холхивч)
const wPas = (v, q0) => 0.7 + (8 + 0.18 * v + 0.003 * v * v) / q0;         // зорчигчийн вагон
const phiK = (v, pad) => pad === "ci" ? 0.27 * (v + 100) / (5 * v + 100) : 0.36 * (v + 150) / (2 * v + 150); // φ_кр — чугун / композит
// бэлтгэлийн хугацаа t_п (ПТР): ачааны ≤ 200 тэнхлэг 7 − 10i/b_т, 200–300: 10 − 15i/b_т, > 300: 12 − 18i/b_т; зорчигчийн 4 − 5i/b_т
const tPrep = (ax, i, bt, pas) => Math.max(1, pas ? 4 - 5 * i / bt : ax <= 200 ? 7 - 10 * i / bt : ax <= 300 ? 10 - 15 * i / bt : 12 - 18 * i / bt);

const M = {};

/* ======================= trac — динамометрийн вагоны зүтгэлтийн сорил ======================= */
M.trac = (X) => {
  const P = X.p, low = isLow(), Lc = LOCS.te116, KS = 0.18, MD = 56, Q0D = 14, GAM = 0.06, A_ST = 0.0012, T_ST = 40, EXG = 10, TP = 300;
  let sd = 1, kP = 1, kI = 1, nr = 0, recs = [], accs = [], est = null, acc = null, off = 0, dirty = true;
  const S = { v: 0, s: 0, t: 0, a: 0, run: false, st: 0, Fd: 0, F: 0 };
  const tapeV = new Float32Array(TP), tapeF = new Float32Array(TP); let tH = 0, tN = 0;
  const C = () => { const Q = num(P.Q, 1500, 6000, 4500), nW = Math.max(1, Math.round(Q / 93));
    return { Q, nW, q0: Q / nW / 4, i: num(P.i, 0, 9, 0), B: num(P.B, 0, 400, 0), k: Math.round(num(P.k, 0, 15, 15)), m: Lc.P + MD + Q }; };
  const hid = () => { const r = rng(sub(sd, 1)); kP = 0.9 + 0.12 * r(); kI = 0.96 + 0.06 * r(); };
  const wRest = (c, v) => (MD * wPas(v, Q0D) + c.Q * wFr(v, c.q0)) * GW / 1000; // вагон-лаборатори + бүрэлдэхүүн, кН
  function dyn(c, v, on) {
    const F = on ? Fk(Lc, v, c.k, kP, kI) : 0, WL = Lc.P * (on && c.k > 0 ? wLoc(v) : wLocX(v)) * GW / 1000, WR = wRest(c, v), Gi = c.m * c.i * GW / 1000,
      Bf = on ? c.B * Math.min(1, v / 3) : 0;
    let a = (F - WL - WR - Gi - Bf) / (c.m * (1 + GAM)); if (!on && v > 0) a -= 0.3; if (v <= 0 && a < 0) a = 0;
    return { F, a, Fd: on ? F - WL - Lc.P * c.i * GW / 1000 - Lc.P * (1 + GAM) * a : 0 };
  }
  function vEq(c, k, B, kp = 1, ki = 1) {
    const f = (v) => Fk(Lc, v, k, kp, ki) - Lc.P * wLoc(v) * GW / 1000 - wRest(c, v) - c.m * c.i * GW / 1000 - B;
    if (k <= 0 || f(3) <= 0) return null; if (f(Lc.vmax) > 0) return Lc.vmax; return root(f, 3, Lc.vmax);
  }
  // хурдатгах хугацаа Δv аргаар (паспортын шинж, 15-р позиц, B = 0): Δt = 30·Δv/r, r — Н/кН
  function accCalc(c, vt) {
    let t = 0; for (let v = 0; v < vt - 1e-9; v += 5) { const dv = Math.min(5, vt - v), vm = v + dv / 2;
      const r = (Fk(Lc, vm, 15) - Lc.P * wLoc(vm) * GW / 1000 - wRest(c, vm)) * 1000 / (c.m * GW) - c.i; if (r <= 0.05) return -1; t += 30 * dv / r; }
    return t;
  }
  function pushTape() { tapeV[tH] = S.v; tapeF[tH] = S.Fd; tH = (tH + 1) % TP; tN = Math.min(TP, tN + 1); }
  function step(c, h) {
    const d = dyn(c, S.v, S.run); S.a = d.a; S.F = d.F; S.Fd = d.Fd; const t0 = S.t;
    S.v = Math.max(0, S.v + d.a * 3.6 * h); S.s += S.v / 3.6 * h; S.t += h;
    if (S.run && Math.abs(d.a) < A_ST && S.v > 1) S.st += h; else S.st = 0;
    if (Math.floor(S.t) !== Math.floor(t0)) pushTape();
    if (acc) { if (S.v >= acc.vt) finishAcc(c); else if (S.t - acc.t0 > 1800) { X.note("Хурдатгах сорил 30 минутад дуусаагүй — галт тэрэг тэр хурдад хүрэхгүй",
      true); acc = null; } }
  }

  /* ---- 3D: зам (гүйдэг), 2ТЭ116, динамометр, вагон-лаборатори, бүрэлдэхүүн, бичигч ---- */
  const SC = new T.Group(); X.g.add(SC);
  const RW = runway(X, SC, KS, low), YR = RW.yr;
  const CS = consist(X, SC, KS, YR, { nSec: 2, nWag: low ? 8 : 14, xh: 7.4, dyn: true, gap: 0.26 });
  X.tag(CS.secs[0].body, "2ТЭ116 — А секц: 16 цилиндрт дизель 2250 кВт, синхрон генератор, 6 зүтгэх мотор ЭД-118А (араа 75/17, дугуй Ø1050)");
  X.tag(CS.secs[1].body, "2ТЭ116 — Б секц (СМЕ-ээр А секцээс удирдана); 2 секцийн масс P = 276 т");
  X.tag(CS.dyn.body, "Динамометрийн вагон-лаборатори: холбогч дахь хүч хэмжигч, туузан бичигч, хурд, замын тоолуур");
  const xc = CS.xLoco - 0.13, cy = YR + 1.06 * KS;
  const dm = X.cyl(0.042, 0.042, 0.12, "#f59e0b", { m: 0.5, r: 0.35 }); dm.rotation.z = Math.PI / 2; dm.position.set(xc + 0.06, cy, 0); SC.add(dm);
  const spring = new T.Group(); spring.position.set(xc - 0.06, cy, 0); SC.add(spring);
  const ringG = new T.TorusGeometry(0.035, 0.007, 6, 16), ringM = X.mat("#cbd5e1", { m: 0.8, r: 0.3 }), rings = [];
  for (let j = 0; j < 5; j++) { const r = new T.Mesh(ringG, ringM); r.rotation.y = Math.PI / 2; spring.add(r); rings.push(r); }
  X.tag(dm, "Динамометр (холбогч дахь хүч хэмжигч): дэгээн дээрх татах хүч F_д — пүршний суналт ба тензо мэдрэгчээр");
  const aF = arrow(X, "#dc2626", 0.022, SC);
  const anc = (x, y) => { const o = new T.Object3D(); o.position.set(x, y, 0); SC.add(o); return o; };
  const lbF = X.label("", anc(xc, YR + 1.45)), lbL = X.label("", anc(7.4 - 3.3, YR + 1.2)), lbQ = X.label("", anc(CS.xs[1], YR + 0.95));
  const sign = board(X, 0.7, 0.42, 256, { bg: "#f8fafc" }); sign.mesh.position.set(5.3, 0.62, 0.95); SC.add(sign.mesh);
  const post = X.box(0.05, 0.42, 0.05, "#f8fafc"); post.position.set(5.3, 0, 0.95); SC.add(post); X.tag(sign.mesh, "Налуу заагч: замын налуу i, ‰");
  const BD = standB(X, 8.4, 2.76, 1.3, 1024); BD.g.position.set(-1.6, 0, -2.6); X.g.add(BD.g); X.tag(BD.b.mesh,
    "Динамометрийн вагоны бичигч: F_д(t) ба v(t) тууз, шууд заалт");
  const smk = ptsys(X, low ? 50 : 140, { scale: 420, parent: SC }), smC = hex3("#6b7280");
  const exs = CS.secs.map((s) => [s.g.position.x + s.ex[0], YR + s.ex[1]]); let smI = 0, smT = 0;
  const g10 = gate(10), g8 = gate(8);

  function drawSign(i) { sign.draw((c, W, H) => { c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); line2(c, i > 0 ? [[20, H - 28], [W - 20, 28]] : [[20,
    H / 2], [W - 20, H / 2]], "#0f172a", 8);
    txt(c, i > 0 ? `${i} ‰` : "0 ‰", W * 0.3, H * 0.28, { f: F(44, 800), a: "center" }); txt(c, "1500", W * 0.72, H * 0.8, { f: F(34, 800), a: "center" }); }); }
  function setScene() { const c = C(); SC.rotation.z = Math.atan(c.i * EXG / 1000); CS.show(Math.min(c.nW, CS.nWag), false);
    lbQ.set(`Q = ${c.Q} т · ${c.nW} хагас вагон${c.B ? ` · сүүлд тоормослогч B = ${c.B} кН` : ""}`); drawSign(c.i); dirty = true; }
  function drawBoard() {
    const c = C(), Fn = S.Fd, Fkd = S.run && S.v > 0.5 ? S.Fd + Lc.P * (wLoc(S.v) + c.i) * GW / 1000 : NaN;
    BD.b.draw((g, W, H) => {
      txt(g, "Динамометрийн бичигч", 22, 28, { f: F(28, 800), c: "#fde68a" });
      txt(g, `Q = ${c.Q} т · i = ${c.i} ‰ · B = ${c.B} кН · ×${num(P.kt, 1, 60, 30)} хурдасгал`, W - 22, 28, { f: F(20, 700), c: "#cbd5e1", a: "right" });
      const x0 = 64, y0 = H - 34, pw = 600, ph = H - 92; box2(g, x0, y0 - ph, pw, ph, "#0f172a", "#334155", 2);
      for (let j = 0; j <= 4; j++) { const y = y0 - ph * j / 4; line2(g, [[x0, y], [x0 + pw, y]], "#1e293b", 1); txt(g, String(j * 200), x0 - 6, y, { f: F(15,
        700), a: "right", c: "#f87171" });
        txt(g, String(j * 25), x0 + pw + 6, y, { f: F(15, 700), c: "#60a5fa" }); }
      for (let j = 0; j <= 5; j++) { const x = x0 + pw * j / 5; line2(g, [[x, y0 - ph], [x, y0]], "#1e293b", 1); txt(g, j === 5 ? "0" : `−${5 - j} мин`, x,
        y0 + 16, { f: F(14, 700), a: "center", c: "#94a3b8" }); }
      txt(g, "F_д, кН", x0 + 4, y0 - ph - 12, { f: F(15, 800), c: "#f87171" }); txt(g, "v, км/ц", x0 + pw - 4, y0 - ph - 12, { f: F(15, 800), c: "#60a5fa", a: "right" });
      const pF = [], pV = []; for (let j = 0; j < tN; j++) { const id = (tH - tN + j + TP) % TP, x = x0 + pw * (TP - tN + j) / TP;
        pF.push([x, y0 - ph * clamp(tapeF[id] / 800, -0.02, 1.02)]); pV.push([x, y0 - ph * clamp(tapeV[id] / 100, 0, 1.02)]); }
      if (pF.length > 1) { line2(g, pF, "#f87171", 3); line2(g, pV, "#60a5fa", 3); }
      const rx = 735, st = S.st >= T_ST, L2 = [[`v  ${nf(S.v, 1)} км/ц`, "#93c5fd"], [`F_д  ${nf(Fn, 0)} кН`, "#fca5a5"], [`F_к  ${nf(Fkd, 0)} кН`, "#86efac"],
        [`a  ${nf(S.a * 216, 2)} км/ц/мин`, "#e2e8f0"], [`Позиц  ${c.k}/15`, "#fde68a"], [!S.run ? "ЗОГСОЛТ" : st ? "ТОГТВОРЖСОН ✓" : "тогтворжиж байна…",
          !S.run ? "#94a3b8" : st ? "#4ade80" : "#fbbf24"]];
      L2.forEach(([s, cc], j) => txt(g, s, rx, 78 + j * 38, { f: F(j < 3 ? 27 : 23, 800), c: cc }));
      if (acc) txt(g, `Хурдатгах сорил 0 → ${acc.vt}: ${mmss(S.t - acc.t0)}`, rx, H - 22, { f: F(19, 800), c: "#fbbf24" });
    });
  }
  function updVis(c) {
    const f = Math.max(0, S.Fd); aF.set(xc - 0.4, YR + 1.12, 0, 1, 0, 0, S.run ? clamp(f / 320, 0, 2.6) : 0);
    rings.forEach((r, j) => { r.position.x = (j - 2) * 0.026 * (1 + clamp(f / 900, 0, 0.8)); });
    lbF.set(S.run ? `Динамометр: F_д = ${nf(S.Fd, 0)} кН` : "Динамометр (холбогчид)"); lbL.set(`2ТЭ116 · позиц ${c.k}/15 · v = ${nf(S.v, 1)} км/ц`);
  }
  function smoke(dt, c) {
    const rate = S.run ? (0.15 + c.k / 15) * (low ? 25 : 60) : 4; smT += dt * rate; const vx = S.v / 3.6 * KS * 0.6;
    while (smT >= 1) { smT -= 1; const e = exs[smI % exs.length], i = smI % smk.n; smI++; smk.age[i] = 0; smk.pos[i * 3] = e[0]; smk.pos[i * 3 + 1] = e[1];
      smk.pos[i * 3 + 2] = 0; smk.vel[i * 3] = -0.05;
      smk.vel[i * 3 + 1] = 0.35; }
    for (let i = 0; i < smk.n; i++) { const a = smk.age[i]; if (a > 3) { smk.al[i] = 0; continue; } smk.age[i] = a + dt;
      smk.pos[i * 3] += (smk.vel[i * 3] - vx) * dt; smk.pos[i * 3 + 1] += smk.vel[i * 3 + 1] * dt * (1 - a / 4); smk.sz[i] = 0.06 + a * 0.12; smk.al[i] = 0.42 * (1 - a / 3);
      smk.pc[i * 3] = smC[0]; smk.pc[i * 3 + 1] = smC[1]; smk.pc[i * 3 + 2] = smC[2]; }
    smk.upd();
  }

  /* ---- хэмжилт, шинжилгээ ---- */
  function record() {
    const c = C(); if (!S.run || S.v < 2) { X.note("Галт тэрэг позицоор явж байх үед бүртгэнэ — «Хөдлөх»", true); return; }
    if (c.k <= 0) { X.note("0-р позицод зүтгэх хүч алга — позицийг нэмнэ үү", true); return; }
    const r = rng(sub(sd, 100 + nr)); nr++;
    const vm = S.v + 0.15 * r.g(), Fdm = S.Fd * (1 + 0.012 * r.g()) + 2.5 * r.g(), wl = Lc.P * (wLoc(vm) + c.i) * GW / 1000, Fkm = Fdm + wl, Fc = Fk(Lc, vm,
      c.k), ok = S.st >= T_ST;
    recs.push([c.k, r1(vm), r1(Fdm), r1(Fkm), ok ? 1 : 0, c.Q, c.i, c.B]); if (recs.length > 60) recs.shift();
    X.row([c.k, cell(vm, 1), cell(Fdm, 0), cell(wl, 1), cell(Fkm, 0), cell(Fc, 0), cell((Fkm - Fc) / Fc * 100, 1), ok ? "тогтворжсон" : "тогтворжоогүй!"]);
    if (!ok) X.note("Хурд тогтворжоогүй: F_д-д инерцийн хүч P(1 + γ)a орсон — энэ цэгийг шинжид оруулахгүй (≫ товчоор тогтворжуул)", true);
    else X.step(2);
    setChart();
  }
  function compare() {
    const pts = recs.filter((q) => q[0] === 15 && q[4] && q[1] > Lc.vr * 1.15);
    if (pts.length < 3) { X.note("Бүрэн (15-р) позицоор v > 28 км/ц-д тогтворжсон 3-аас доошгүй цэг хэрэгтэй — B, Q, i-г өөрчилж хурдыг өөрчил", true); return; }
    const kk = pts.map((q) => q[3] / Fk(Lc, q[1], 15)), m = mean(kk), sdv = Math.sqrt(mean(kk.map((x) => (x - m) ** 2)));
    const lo = recs.filter((q) => q[0] === 15 && q[4] && q[1] < Lc.vr * 0.85);
    est = { kP: r3(m), sd: r3(sdv), n: pts.length, kI: lo.length ? r3(mean(lo.map((q) => q[3] / Fk(Lc, q[1], 15)))) : null };
    X.step(3); setChart();
    X.note(`Бодит/паспортын чадал k_P = ${nf(est.kP, 3)} (${est.n} цэг, σ = ${nf(est.sd, 3)}) → обод дээрх чадал ≈ ${nf(est.kP * Lc.Fkr * Lc.vr / 3.6, 0)} кВт`);
  }
  function startAcc() {
    X.setParam("k", 15); X.setParam("B", 0); const c = C(), ve = vEq(c, 15, 0);
    if (!ve) { X.note("Энэ Q ба өгсүүрт галт тэрэг хөдөлж чадахгүй — Q эсвэл i-г багасга", true); return; }
    const vt = clamp(Math.floor(Math.min(50, 0.85 * ve) / 5) * 5, 10, 50);
    Object.assign(S, { v: 0, st: 0, run: true, a: 0 }); acc = { vt, t0: S.t, Q: c.Q, i: c.i };
    X.act("go", { n: "Зогсоох", on: true, icon: "stop" }); setScene(); setChart(); X.step(0);
    X.note(`Хурдатгах сорил: зогсолтоос 15-р позиц, B = 0, 0 → ${vt} км/ц хүртэлх хугацааг бичигч хэмжинэ`);
  }
  function finishAcc(c) {
    const tm = S.t - acc.t0, tc = accCalc(c, acc.vt), ve = vEq(c, 15, 0, kP, kI);
    accs.push([acc.Q, acc.i, acc.vt, r1(tm), r1(tc), r1(ve ?? 0)]); if (accs.length > 20) accs.shift();
    X.note(`Хурдатгах сорил: 0 → ${acc.vt} км/ц ${mmss(tm)} (Δv аргаар ${tc < 0 ? "∞" : mmss(tc)}); тэнцвэрийн хурд ≈ ${nf(ve, 1)} км/ц`);
    acc = null; drawUI(); X.step(4);
  }
  function ff() {
    if (!S.run) { X.note("Эхлээд «Хөдлөх» — позицоор явж байхад тогтворжтол гүйлгэнэ", true); return; }
    const c = C(); let n = 0; while (n < 18000 && (acc || S.st < T_ST) && S.run) { step(c, 0.2); n++; }
    X.note(S.st >= T_ST ? `Тогтворжлоо: v = ${nf(S.v, 1)} км/ц, F_д = ${nf(S.Fd, 0)} кН` : "Хурд 60 минутад тогтворжсонгүй", S.st < T_ST); X.step(1); dirty = true;
  }
  function drawUI() {
    const rows = accs.map((a) => `<tr><td>${a[0]}</td><td>${a[1]}</td><td>0→${a[2]}</td><td>${mmss(a[3])}</td><td>${a[4] < 0 ? "∞" : mmss(a[4])}</td><td>${nf(a[5], 1)}</td></tr>`).join("");
    X.ui(`<div style="font-weight:800;margin:2px 0 4px">Хурдатгах сорил (15-р позиц, B = 0)</div>` + (accs.length
      ? `<table style="width:100%;border-collapse:collapse;font-size:12px"><tr style="color:#64748b"><td>Q, т</td><td>i, ‰</td><td>v, км/ц</td><td>t хэмж.</td><td>t тооц. (Δv)</td><td>v_тэнц</td></tr>${rows}</table>`
      : `<div style="font-size:12px;color:#64748b">Сорил хийгдээгүй — «Хурдатгах сорил»-ыг 2-оос доошгүй Q-д давтаж хугацаа, тэнцвэрийн хурдыг харьцуул.</div>`));
  }
  function setChart() {
    const c = C(), a = [], w = [], kb = [];
    for (let v = 0; v <= 100; v += 5) { a.push([v, r1(Fk(Lc, v, 15))]); if (v >= 5) w.push([v, r1(wRest(c, v) + (MD + c.Q) * c.i * GW / 1000 + c.B)]);
      if (est) kb.push([v, r1(Fk(Lc, v, 15, est.kP, est.kI || 1))]); }
    X.chartCfg({ x: "v, км/ц", y: "F, кН", type: "both", xr: [0, 100], yr: [0, 850], lines: [{ x: Lc.vr, n: "v_р", c: "#64748b" }],
      series: [{ n: "F_к пасп.", c: "#dc2626" }, { n: "F_к хэмж.", c: "#16a34a" }, { n: "F_д", c: "#2563eb" }, { n: "W+B", c: "#94a3b8" }, { n: "F_к бодит",
        c: "#7c3aed" }] });
    const ok = recs.filter((q) => q[4]); X.plotSet(0, a); X.plotSet(1, ok.map((q) => [q[1], q[3]])); X.plotSet(2, ok.map((q) => [q[1], q[2]])); X.plotSet(3,
      w); X.plotSet(4, kb);
  }
  function summary() {
    const full = recs.filter((q) => q[0] === 15 && q[4]), vs = full.map((q) => q[1]), span = vs.length ? Math.max(...vs) - Math.min(...vs) : 0;
    const npos = new Set(recs.filter((q) => q[4]).map((q) => q[0])).size, nq = new Set(accs.map((a) => a[0])).size, bad = recs.filter((q) => !q[4]).length;
    const e = est ? Math.abs(est.kP - kP) / kP : 1;
    const p1 = Math.min(20, full.length * 4) + (span >= 25 ? 5 : 0), p2 = npos >= 3 ? 15 : npos === 2 ? 8 : 0, p3 = est ? 10 : 0,
      p4 = !est ? 0 : e <= 0.03 ? 20 : e <= 0.06 ? 10 : 0;
    const p5 = nq >= 2 ? 20 : nq ? 10 : 0, p6 = recs.length && !bad ? 10 : 0, sc = p1 + p2 + p3 + p4 + p5 + p6, ok = (b) => b ? "✓" : "✗";
    const at = accs.map((a) => `Q = ${a[0]} т, i = ${a[1]} ‰: 0 → ${a[2]} км/ц ${mmss(a[3])} (Δv: ${a[4] < 0 ? "∞" : mmss(a[4])}), v_тэнц ≈ ${nf(a[5], 1)} км/ц`).join("; ");
    X.result(`<b>Динамометрийн сорил — ${sc}/100</b><br>${ok(p1 >= 20)} Бүрэн позицийн тогтворжсон цэг ${full.length} (хурдны муж ${nf(span, 0)} км/ц; ≥ 5 цэг, ≥ 25 км/ц) — ${p1}/25<br>` +
      `${ok(p2 === 15)} Позицийн тоо ${npos} (≥ 3) — ${p2}/15 · ${ok(!bad && recs.length)} Тогтворжоогүй цэг ${bad} — ${p6}/10<br>` +
      `${ok(est)} Паспорттой харьцуулалт — ${p3}/10; k<sub>P</sub> тогтоосон ${est ? nf(est.kP, 3) : "—"}, ` +
      `жинхэнэ (далд, сургалтын) ${nf(kP, 3)} — алдаа ${est ? nf(e * 100, 1) + " %" : "—"} ${ok(p4 === 20)} — ${p4}/20<br>` +
      `Обод дээрх бодит чадал ≈ ${nf(kP * Lc.Fkr * Lc.vr / 3.6, 0)} кВт (паспорт ${nf(Lc.Fkr * Lc.vr / 3.6, 0)} кВт)${kP < 0.95 ? " — дизель-генераторын тохируулга шалгах шаардлагатай" : ""}.<br>` +
      `${ok(nq >= 2)} Хурдатгах сорил ${accs.length} (ялгаатай Q: ${nq}) — ${p5}/20${at ? ": " + at : ""}. Q өсөхөд хурдатгах хугацаа уртасч, тэнцвэрийн хурд буурна.`);
    X.step(5);
  }

  const I = {
    title: "Динамометрийн вагоны сорил: зүтгэх шинж F_к(v), хурдатгах хугацаа, тэнцвэрийн хурд",
    goal: "Илчит тэрэг 2ТЭ116 + <b>динамометрийн вагон-лаборатори</b> + Q т ачааны бүрэлдэхүүнийг хэвтээ ба өгсүүр замаар явуулж, хянагчийн позиц бүрд хурд тогтворжсон " +
      "үед <b>дэгээн дээрх татах хүч F<sub>д</sub></b>-г хэмжих; F<sub>к</sub> = F<sub>д</sub> + P(w′<sub>0</sub> + i)g-ээр обод дээрх <b>зүтгэх шинжийг туршилтаар байгуулж</b> " +
      "паспортын шинжтэй харьцуулан бодит чадлыг тогтоох; бүрэлдэхүүний жин Q-ээс <b>хурдатгах хугацаа t(0 → v)</b> ба <b>тэнцвэрийн хурд</b> хэрхэн хамаарахыг тодорхойлох.",
    kit: ["Илчит тэрэг 2ТЭ116: 2 секц, 2 × 2250 кВт, 12 тэнхлэг, P = 276 т; паспорт F<sub>кр</sub> = 506 кН, v<sub>р</sub> = 24.2 км/ц, F<sub>тр</sub> = 795 кН (сургалтын)",
      "Динамометрийн вагон-лаборатори (56 т): холбогч дахь хүч хэмжигч, туузан бичигч, хурд ба замын тоолуур",
      "Ачааны бүрэлдэхүүн: ачаатай хагас вагон 12-132 (93 т, 4 тэнхлэг), Q = 1500…6000 т",
      "Тоормослогч илчит тэрэг (бүрэлдэхүүний сүүлд, реостат тоормосоор ачаалал B = 0…400 кН үүсгэнэ)",
      "Замын хэсэг: хэвтээ ба өгсүүр 0…9 ‰, үеэр холбосон зам", "Хэмжилтийн шуугиан: хурд ±0.15 км/ц, хүч ±1.2 % ± 2.5 кН (seed-тэй, сургалтын)"],
    theory: "<p><b>Дэгээн дээрх хүч.</b> Обод дээрх зүтгэх хүч F<sub>к</sub>-ийн нэг хэсэг илчит тэрэгний өөрийнх нь эсэргүүцэл, өгсүүрт зарцуулагдаж, үлдсэн нь холбогчоор дамжина: " +
      "F<sub>д</sub> = F<sub>к</sub> − P(w′<sub>0</sub> + i)g − P(1 + γ)a. Хурд тогтворжсон (a ≈ 0) үед <b>F<sub>к</sub> = F<sub>д</sub> + P(w′<sub>0</sub> + i)g</b>; " +
      "w′<sub>0</sub> = 1.9 + 0.01v + 0.0003v² Н/кН (ПТР, зүтгэлтийн горим), γ ≈ 0.06 — эргэлдэх хэсгийн инерцийн коэффициент.</p>" +
      "<p><b>Тэнцвэрийн хурд</b>: F<sub>к</sub>(v) = W′(v) + W″(v) + B + (P + m<sub>в</sub> + Q)·i·g; ачааны вагон w″<sub>0</sub> = 0.7 + (3 + 0.1v + 0.0025v²)/q<sub>0</sub>, " +
      "вагон-лаборатори w<sub>0</sub> = 0.7 + (8 + 0.18v + 0.003v²)/q<sub>0</sub>. Тоормослогч илчит тэрэгний ачаалал B-ээр нэг позицод өөр өөр хурдад тогтворжуулж шинжийн олон цэг авна.</p>" +
      "<p><b>Паспортын шинж</b>: гүйдлийн хязгаар F = F<sub>тр</sub>(1 − 0.006v) ба тогтмол чадлын гипербол F = 3.6·P<sub>к</sub>/v, P<sub>к</sub> = F<sub>кр</sub>v<sub>р</sub>/3.6 ≈ 3400 кВт. " +
      "Бодит чадлын коэффициент k<sub>P</sub> = F<sub>к,хэмж</sub>/F<sub>к,пасп</sub> (v &gt; 1.15v<sub>р</sub>, гиперболын мужид).</p>" +
      "<p><b>Хурдатгах хугацаа</b> (Δv арга): Δt = 30·Δv/r<sub>ср</sub> с, r = f<sub>к</sub> − w<sub>0</sub> − i (Н/кН), ζ = 120 км/ц²/(Н/кН). Бүх тоо — сургалтын.</p>",
    safety: "Динамометрийн сорилыг хаалттай хэсэгт, хөдөлгөөний захиалгаар (цонхоор) хийнэ; явж байхад вагон-лабораторийн ажилтнууд тамбурт, холбогчийн ойр зогсохгүй; " +
      "тоормослогч илчит тэрэгтэй радио холбоог тасралтгүй баримтална; дэгээн дээрх хүч холбогчийн зөвшөөрөгдөх ачааллаас (сургалтын 1000 кН) хэтрэхгүй; хий эргэлт " +
      "гарвал позицийг бууруулна; өгсүүрт зогсвол бүрэлдэхүүнийг тоормосоор барина.",
    steps: ["Q, i-г сонгож «Хөдлөх» — галт тэрэг позицоор хурдсана; бичигч дээр F<sub>д</sub>(t), v(t)-г ажигла",
      "Хурд тогтворжтол хүлээ (≫) — тогтворжсон үед инерцийн хүч ≈ 0 тул F<sub>к</sub> = F<sub>д</sub> + P(w′<sub>0</sub> + i)g",
      "15-р позицоор тоормослогч ачаалал B, Q, i-г өөрчилж 5-аас доошгүй хурдад, мөн өөр 2 позицод хэмжилт бүртгэ",
      "«Паспорттой харьцуулах» — бүрэн позицийн бодит шинж, чадлын коэффициент k<sub>P</sub>-г тогтоо",
      "2-оос доошгүй Q-д «Хурдатгах сорил» t(0 → v) хийж Δv аргын тооцоо, тэнцвэрийн хурдтай харьцуул", "«Дүгнэлт» — оноо, бодит чадал, Q-ийн нөлөө"],
    params: [
      { k: "Q", n: "Бүрэлдэхүүний жин Q", opts: [[1500, "1500 т (16 вагон)"], [3000, "3000 т (32 вагон)"], [4500, "4500 т (48 вагон)"], [6000,
        "6000 т (65 вагон)"]], v: 4500 },
      { k: "i", n: "Замын налуу (өгсүүр) i", u: "‰", min: 0, max: 9, step: 1, v: 0 },
      { k: "k", n: "Хянагчийн позиц", min: 0, max: 15, step: 1, v: 15 },
      { k: "B", n: "Тоормослогч ачаалал B", u: "кН", min: 0, max: 400, step: 10, v: 0 },
      { k: "kt", n: "Хугацааны хурдасгал", opts: [[1, "×1 (бодит)"], [10, "×10"], [30, "×30"], [60, "×60"]], v: 30 },
    ],
    actions: [{ k: "go", n: "Хөдлөх", icon: "play", pri: true }, { k: "ff", n: "Тогтворжтол гүйлгэх ≫", icon: "timer" }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec" },
      { k: "acc", n: "Хурдатгах сорил 0 → v", icon: "zap" }, { k: "cmp", n: "Паспорттой харьцуулах", icon: "board" }, { k: "sum", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "v, км/ц", y: "F, кН", type: "both", series: [{ n: "F_к пасп." }] },
    cols: ["Позиц", "v, км/ц", "F_д, кН", "P(w₀′+i)g, кН", "F_к, кН", "F_к пасп., кН", "Δ, %", "Төлөв"],
    view: { pos: [1.4, 5.2, 15.0], target: [0.8, 1.6, -0.8] },
    reset() {
      sd = newSeed(); hid(); nr = 0; recs = []; accs = []; est = null; acc = null; Object.assign(S, { v: 0, s: 0, t: 0, a: 0, run: false, st: 0, Fd: 0, F: 0 });
      tH = 0; tN = 0; tapeV.fill(0); tapeF.fill(0); X.act("go", { n: "Хөдлөх", on: false, icon: "play" }); X.clearRows(); X.result(null); setScene();
        setChart(); drawUI(); dirty = true;
    },
    onParam(k) { if (k !== "kt") { S.st = 0; if (acc && (k === "k" || k === "B")) { acc = null; X.note("Хурдатгах сорил тасарлаа (позиц/ачаалал өөрчлөгдсөн)",
      true); } } setScene(); setChart();
      if (k === "B" || k === "Q" || k === "i") X.step(2); },
    onAction(k) {
      if (k === "go") { S.run = !S.run; S.st = 0; if (!S.run) acc = null; X.act("go", { n: S.run ? "Зогсоох" : "Хөдлөх", on: S.run,
        icon: S.run ? "stop" : "play" }); if (S.run) X.step(0); dirty = true; }
      else if (k === "ff") ff(); else if (k === "rec") record(); else if (k === "acc") startAcc(); else if (k === "cmp") compare(); else if (k === "sum") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const c = C(); let h = dt * num(P.kt, 1, 60, 30);
      while (h > 1e-9) { const st = Math.min(0.05, h); step(c, st); h -= st; }
      const dd = S.v / 3.6 * KS * dt; off += dd; RW.move(off); if (S.v > 0.01 || dirty) CS.spin(dd);
      smoke(dt, c); if (g10(dt)) updVis(c); if (g8(dt) && (S.run || dirty || S.v > 0)) { drawBoard(); dirty = false; }
    },
    read() {
      const c = C(), ve = vEq(c, c.k, c.B), on = S.run && S.v > 0.5, Fkd = on ? S.Fd + Lc.P * (wLoc(S.v) + c.i) * GW / 1000 : NaN;
      return [
        ["Хурд v", nf(S.v, 1), "км/ц"], ["Хурдатгал", nf(S.a * 216, 2), "км/ц/мин"], ["Позиц", `${c.k}/15`], ["F_д (динамометр)", nf(S.Fd, 0), "кН"],
        ["F_к = F_д + P(w₀′+i)g", on ? nf(Fkd, 0) : "—", "кН"],
        // обод дээрх чадал N_к = F_к·v/3.6 (кН·м/с = кВт) — дизелийн 2×2250 кВт-тай харьцуулж дамжуулгын АҮК-г үнэлнэ
        ["N_к = F_к·v/3.6 (обод)", on ? nf(Fkd * S.v / 3.6, 0) : "—", "кВт"],
        ["Төлөв", !S.run ? (S.v > 0.1 ? "зогсож байна" : "зогсолт") : S.st >= T_ST ? "тогтворжсон ✓" : `тогтворжиж байна (${nf(S.st, 0)}/${T_ST} с)`],
        ["v_тэнц (паспортоор)", ve == null ? "—" : nf(ve, 1), "км/ц"], ["Хугацаа · зам", `${mmss(S.t)} · ${nf(S.s / 1000, 2)} км`]];
    },
    busy: () => S.run,
    snap: () => ({ sd, nr, S: { ...S }, recs, accs, est, acc }),
    load(s) {
      if (!s || typeof s !== "object") return;
      sd = seedOf(s.sd); hid(); nr = Math.round(num(s.nr, 0, 1e6, 0)); const q = s.S && typeof s.S === "object" ? s.S : {};
      Object.assign(S, { v: num(q.v, 0, 120, 0), s: num(q.s, 0, 1e7, 0), t: num(q.t, 0, 1e7, 0), a: num(q.a, -5, 5, 0), run: q.run === true, st: num(q.st, 0,
        1e5, 0), Fd: num(q.Fd, -2000, 2000, 0),
        F: num(q.F, 0, 2000, 0) });
      recs = (Array.isArray(s.recs) ? s.recs : []).slice(-60).filter(Array.isArray).map((r) => [Math.round(num(r[0], 0, 15, 15)), num(r[1], 0, 120, 0),
        num(r[2], -2000, 2000, 0), num(r[3], -2000, 2000, 0),
        r[4] ? 1 : 0, num(r[5], 0, 9000, 0), num(r[6], 0, 9, 0), num(r[7], 0, 400, 0)]);
      accs = (Array.isArray(s.accs) ? s.accs : []).slice(-20).filter(Array.isArray).map((a) => [num(a[0], 0, 9000, 0), num(a[1], 0, 9, 0), num(a[2], 0, 100,
        0), num(a[3], 0, 1e5, 0), num(a[4], -1, 1e5,
        -1), num(a[5], 0, 120, 0)]);
      const e = s.est && typeof s.est === "object" ? s.est : null;
      est = e ? { kP: num(e.kP, 0.5, 1.5, 1), sd: num(e.sd, 0, 1, 0), n: Math.round(num(e.n, 0, 60, 0)), kI: e.kI == null ? null : num(e.kI, 0.5, 1.5, 1) } : null;
      const a = s.acc && typeof s.acc === "object" ? s.acc : null; acc = a ? { vt: num(a.vt, 10, 50, 20), t0: num(a.t0, 0, 1e7, 0), Q: num(a.Q, 0, 9000, 0),
        i: num(a.i, 0, 9, 0) } : null;
      X.act("go", { n: S.run ? "Зогсоох" : "Хөдлөх", on: S.run, icon: S.run ? "stop" : "play" }); setScene(); setChart(); drawUI(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= mot — хувийн тэнцүүлэгч хүчний диаграмм, хөдөлгөөний тэгшитгэл ======================= */
M.mot = (X) => {
  const P = X.p, low = isLow(), KS = 0.12, EXG = 14, MDS = { tr: "Зүтгэлт", cs: "Гүйлт", br: "Тоормослолт" }, MDK = ["tr", "cs", "br"];
  let sd = 1, qs = null, ans = { a1: "", a2: "", a3: "" }, chk = null, tab = false, dv = null, log = [], runs = [], off = 0, dirty = true, CS = null, curLoco = "";
  const S = { v: 0, s: 0, t: 0, run: false, g: 0, q: 0, tx: -1, v0: 0 };
  const C = () => { const lk = oneOf(P.loco, ["te116", "tem2"], "te116"), Lc = LOCS[lk], Q = num(P.Q, 1000, 7000, 4000), emp = P.wag === "ge";
    return { lk, Lc, Q, emp, q0: emp ? 5.8 : 23.3, pad: P.pad === "ci" ? "ci" : "co", th: num(P.th, 0.2, 0.6, 0.33), m: Lc.P + Q, i: num(P.i, -12, 12, 0),
      md: oneOf(P.md, MDK, "tr"), v0: num(P.v0, 0, 100, 0) }; };
  const fk = (c, v) => Fk(c.Lc, v, c.Lc.np) * 1000 / (c.m * GW);                 // f_к, Н/кН
  const w0 = (c, v) => (c.Lc.P * wLoc(v) + c.Q * wFr(v, c.q0)) / c.m;            // зүтгэлтийн үеийн w₀
  const wox = (c, v) => (c.Lc.P * wLocX(v) + c.Q * wFr(v, c.q0)) / c.m;          // сул явалтын w_ox
  const bt = (c, v) => 1000 * c.th * phiK(v, c.pad);                             // b_т
  const rOf = (c, v, md) => md === "tr" ? fk(c, v) - w0(c, v) : md === "cs" ? -wox(c, v) : -(wox(c, v) + 0.5 * bt(c, v));
  // тэнцвэрийн хурд: v₀-оос r(v) − i-ийн тэмдгийн дагуу хөдөлж хүрэх эхний тэг (зогсвол 0, хязгаарт хүрвэл v_max)
  function eqFrom(c, md, i, v0) {
    const g = (v) => rOf(c, Math.max(v, 0.01), md) - i, vm = c.Lc.vmax; let v = clamp(v0, 0, vm), gv = g(v); if (gv === 0) return v;
    const st = gv > 0 ? 0.5 : -0.5;
    for (let n = 0; n < 400; n++) { const vn = v + st; if (vn > vm) return vm; if (vn < 0) return 0; const gn = g(vn);
      if ((gn > 0) !== (gv > 0)) return root(g, v, vn); v = vn; gv = gn; }
    return v;
  }
  function mkQ() { const r = rng(sub(sd, 3)), pick = (a) => a[Math.floor(r() * a.length)]; qs = { i1: pick([4, 5, 6, 7, 8]), vA: pick([20, 30, 40, 50]),
    i3: -pick([2, 4, 6, 8]), vB: pick([40, 50, 60, 70]) }; }
  const expect = (c) => [rOf(c, 1, "tr") - qs.i1 > 0 ? eqFrom(c, "tr", qs.i1, 0) : 0, 2 * rOf(c, qs.vA, "tr"), 2 * (wox(c, qs.vB) + 0.5 * bt(c, qs.vB) + qs.i3)];

  /* ---- 3D: зам (гүйдэг), галт тэрэг, хүчний сум, диаграммын самбар ---- */
  const SC = new T.Group(); X.g.add(SC);
  const RW = runway(X, SC, KS, low), YR = RW.yr;
  function build() {
    const c = C(); if (CS && curLoco === c.lk) return; kill(CS?.g); curLoco = c.lk; const t = c.lk === "tem2";
    CS = consist(X, SC, KS, YR, { nSec: t ? 1 : 2, nWag: 6, xh: 6.6, c: t ? "#1d4ed8" : "#166534", secLen: t ? 17 : 18.15 });
    X.tag(CS.secs[0].body, `${c.Lc.n}: P = ${c.Lc.P} т, F_кр = ${c.Lc.Fkr} кН, v_р = ${c.Lc.vr} км/ц (сургалтын)`); dirty = true;
  }
  build();
  const aF = arrow(X, "#16a34a", 0.03, SC), aW = arrow(X, "#dc2626", 0.03, SC), aI = arrow(X, "#f59e0b", 0.03, SC), aB = arrow(X, "#7c3aed", 0.03, SC);
  const anc = () => { const o = new T.Object3D(); SC.add(o); return o; }, oF = anc(), oW = anc(), oI = anc(), oB = anc();
  const lF = X.label("", oF), lW = X.label("", oW), lI = X.label("", oI), lB = X.label("", oB);
  const BD = standB(X, 9.6, 3.6, 1.25, 1024); BD.g.position.set(-0.4, 0, -2.6); X.g.add(BD.g);
  X.tag(BD.b.mesh, "Хувийн тэнцүүлэгч хүчний диаграмм r(v): ногоон — зүтгэлт, цэнхэр — гүйлт, улаан — тоормослолт; шар шугам — замын налуу i");
  const g10 = gate(10), g5 = gate(5), g4 = gate(4);
  function drawDia() {
    const c = C(), vm = 100; let rmax = 4, rmin = -4;
    for (let v = 0; v <= vm; v += 5) { const vv = Math.max(v, 0.5); rmax = Math.max(rmax, rOf(c, vv, "tr")); rmin = Math.min(rmin, rOf(c, vv, "br")); }
    rmax = Math.ceil(Math.max(rmax, c.i + 2) / 5) * 5; rmin = Math.floor(Math.min(rmin, c.i - 2) / 5) * 5; const step = rmax - rmin > 60 ? 10 : 5;
    BD.b.draw((g, W, H) => {
      txt(g, `Хувийн тэнцүүлэгч хүч r(v), Н/кН — ${c.Lc.sh} + Q = ${c.Q} т${c.emp ? " (хоосон)" : ""}, ϑ_р = ${nf(c.th, 2)}, ${c.pad === "ci" ? "чугун" : "композит"} колодк`, 22, 26, { f: F(23, 800), c: "#fde68a" });
      const x0 = 70, x1 = W - 20, y0 = 52, y1 = H - 34, Xv = (v) => x0 + (x1 - x0) * v / vm, Yr = (r) => y1 - (y1 - y0) * (r - rmin) / (rmax - rmin);
      box2(g, x0, y0, x1 - x0, y1 - y0, "#0f172a", "#334155", 2);
      for (let r = rmin; r <= rmax + 1e-9; r += step) { line2(g, [[x0, Yr(r)], [x1, Yr(r)]], r === 0 ? "#94a3b8" : "#1e293b", r === 0 ? 2 : 1); txt(g,
        String(r), x0 - 6, Yr(r), { f: F(15, 700),
        a: "right", c: "#94a3b8" }); }
      for (let v = 0; v <= vm; v += 10) { line2(g, [[Xv(v), y0], [Xv(v), y1]], "#1e293b", 1); if (v < vm) txt(g, String(v), Xv(v), y1 + 15, { f: F(15, 700),
        a: "center", c: "#94a3b8" }); }
      txt(g, `${vm} км/ц`, x1, y1 + 15, { f: F(15, 800), a: "right", c: "#cbd5e1" });
      for (const [md, col] of [["tr", "#4ade80"], ["cs", "#60a5fa"], ["br", "#f87171"]]) { const p = []; for (let v = 0; v <= vm; v += 1) p.push([Xv(v),
        Yr(rOf(c, Math.max(v, 0.5), md))]); line2(g, p,
        col, md === c.md ? 5 : 3); }
      line2(g, [[x0, Yr(c.i)], [x1, Yr(c.i)]], "#fbbf24", 2, [10, 7]); txt(g, `i = ${c.i} ‰`, x1 - 8, Yr(c.i) - 13, { f: F(18, 800), a: "right", c: "#fbbf24" });
      const ve = eqFrom(c, c.md, c.i, S.run ? S.v : c.v0); if (ve > 0.5 && ve < vm) { const rt = Xv(ve) > x1 - 170; dot(g, Xv(ve), Yr(c.i), 8, "#fbbf24");
        txt(g, `v_тэнц ${nf(ve, 1)}`, Xv(ve) + (rt ? -10 : 10), Yr(c.i) + 16, { f: F(17, 800), c: "#fde68a", a: rt ? "right" : "left" }); }
      if (S.run || S.t > 0) { dot(g, Xv(Math.min(S.v, vm)), Yr(rOf(c, Math.max(S.v, 0.5), c.md)), 10, "#ffffff"); }
      txt(g, `${MDS[c.md]} · v = ${nf(S.v, 1)} км/ц · dv/dt = ${nf(2 * S.g, 2)} км/ц/мин`, x0 + 10, y0 + 18, { f: F(19, 800), c: "#e2e8f0" });
    });
  }
  function updVis(c) {
    const v = Math.max(S.v, 0.5), xL = CS.secs[0].g.position.x, xm = (CS.xLoco + CS.xTail) / 2, y = YR + 0.85, k = 0.12;
    const f = c.md === "tr" ? fk(c, v) : 0, w = c.md === "tr" ? w0(c, v) : wox(c, v), b = c.md === "br" ? 0.5 * bt(c, v) : 0;
    aF.set(xL - 1.4, y, 0, 1, 0, 0, clamp(f * k, 0, 3)); oF.position.set(xL - 1.4 + clamp(f * k, 0, 3) / 2, y + 0.3, 0); lF.set(`f_к = ${nf(f, 2)}`); lF.show(f > 0);
    aW.set(xm + 0.6, y, 0, -1, 0, 0, clamp(w * k * 2, 0, 3)); oW.position.set(xm + 0.6, y + 0.3, 0); lW.set(`${c.md === "tr" ? "w₀" : "w_ox"} = ${nf(w, 2)}`);
    aI.set(xm - 2.4, y, 0, c.i > 0 ? -1 : 1, 0, 0, clamp(Math.abs(c.i) * k, 0, 3)); oI.position.set(xm - 2.4, y + 0.3, 0); lI.set(`i = ${c.i} ‰`); lI.show(c.i !== 0);
    aB.set(CS.xTail + 2.2, YR + 0.1, 0.45, -1, 0, 0, clamp(b * k * 0.4, 0, 3)); oB.position.set(CS.xTail + 2.2, YR + 0.45, 0.45);
      lB.set(`0.5b_т = ${nf(b, 1)}`); lB.show(b > 0);
  }

  /* ---- тооцоо ---- */
  function table() {
    const c = C(); X.clearRows();
    for (let v = 0; v <= c.Lc.vmax; v += 10) { const vv = Math.max(v, 0.5);
      X.row([v, cell(Fk(c.Lc, vv, c.Lc.np), 0), cell(fk(c, vv), 2), cell(w0(c, vv), 2), cell(fk(c, vv) - w0(c, vv), 2), cell(wox(c, vv), 2), cell(phiK(v,
        c.pad), 3), cell(bt(c, vv), 1), cell(wox(c,
        vv) + 0.5 * bt(c, vv), 1)]); }
    tab = true; X.step(0); X.note("Диаграммын хүснэгт: v бүрд хувийн хүч (Н/кН = кгс/т) — графикт гурван муруй");
  }
  function dvCalc() {
    const c = C(), rows = []; let v = c.v0, t = 0, s = 0; const ve = eqFrom(c, c.md, c.i, c.v0), up = ve > v;
    if (Math.abs(ve - v) < 1) { X.note("v₀ тэнцвэрийн хурдтай ойролцоо — v₀, горим эсвэл i-г өөрчил", true); return; }
    const end = up ? (ve >= c.Lc.vmax ? ve : ve - 1) : (ve > 0 ? ve + 1 : 0);
    for (let n = 0; n < 20 && (up ? v < end - 1e-6 : v > end + 1e-6); n++) {
      const vk = up ? Math.min(end, Math.floor(v / 10 + 1e-9) * 10 + 10) : Math.max(end, Math.ceil(v / 10 - 1e-9) * 10 - 10), r = rOf(c, Math.max((v + vk) / 2,
        0.5), c.md) - c.i;
      if (Math.abs(r) < 0.02 || (r > 0) !== up) break;
      const dt = 30 * (vk - v) / r, ds = 4.17 * (vk * vk - v * v) / r; t += dt; s += ds; rows.push([r1(v), r1(vk), r3(r), r1(dt), r1(ds), r1(t), r1(s)]); v = vk;
    }
    dv = { md: c.md, i: c.i, v0: c.v0, up, rows }; X.step(3); drawUI(); setChart();
    if (rows.length) X.note(`Δv арга: ${r1(c.v0)} → ${rows[rows.length - 1][1]} км/ц, t = ${mmss(t)}, s = ${nf(s / 1000, 2)} км`);
  }
  function check() {
    const c = C(), e = expect(c), u = ["a1", "a2", "a3"].map((k) => { const x = parseFloat(String(ans[k]).replace(",", ".").replace("−", "-"));
      return Number.isFinite(x) ? x : null; });
    if (u.every((x) => x == null)) { X.note("Диаграммаас уншсан утгаа нүдэнд оруулна уу", true); return; }
    const tol = [Math.max(2, 0.05 * e[0]), Math.max(0.15, 0.1 * Math.abs(e[1])), Math.max(0.15, 0.1 * Math.abs(e[2]))];
    chk = { e: e.map(r3), u, ok: u.map((x, j) => x != null && Math.abs(x - e[j]) <= tol[j]) }; X.step(2); drawUI();
      X.note(`Хариу: ${chk.ok.filter(Boolean).length}/3 зөв`, !chk.ok.every(Boolean));
  }
  function startRun() { const c = C(); Object.assign(S, { v: c.v0, s: 0, t: 0, run: true, g: 0, q: 0, tx: -1, v0: c.v0 }); log = [[0, r1(c.v0), 0]];
    X.act("run", { n: "Зогсоох", on: true, icon: "stop" });
    X.step(4); setChart(); }
  function stopRun(msg, bad) {
    S.run = false; X.act("run", { n: "Хөдлөх", on: false, icon: "play" }); if (!msg) return;
    const c = C(); runs.push([MDK.indexOf(c.md), c.i, S.v0, r1(S.t), Math.round(S.s), r1(S.v), r1(S.tx)]); if (runs.length > 20) runs.shift();
    const cmp = dv && dv.rows.length && S.tx >= 0 ? ` Δv аргаар ${mmss(dv.rows[dv.rows.length - 1][5])}, загварчлалаар ${mmss(S.tx)} (${dv.rows[dv.rows.length - 1][1]} км/ц хүрэх).` : "";
    X.note(msg + cmp, bad); setChart();
  }
  function step(c, h) {
    const g = rOf(c, Math.max(S.v, 0.01), c.md) - c.i, t0 = S.t; S.g = g;
    S.v = clamp(S.v + g * ZETA / 3600 * h, 0, c.Lc.vmax); S.s += S.v / 3.6 * h; S.t += h;
    if (dv && S.tx < 0 && dv.rows.length && dv.md === c.md && dv.i === c.i && dv.v0 === S.v0) { const ve = dv.rows[dv.rows.length - 1][1];
      if (dv.up ? S.v >= ve : S.v <= ve) S.tx = S.t; }
    if (Math.floor(S.t / 5) !== Math.floor(t0 / 5)) { log.push([r1(S.t), r1(S.v), Math.round(S.s)]); if (log.length > 240) log.splice(0, log.length - 240); }
    S.q = Math.abs(2 * g) < 0.05 ? S.q + h : 0;
    if (S.v <= 0 && g <= 0) stopRun(`Галт тэрэг зогслоо: t = ${mmss(S.t)}, s = ${nf(S.s, 0)} м.`);
    else if (S.v >= c.Lc.vmax && g > 0) stopRun(`Бүтцийн хурдад (${c.Lc.vmax} км/ц) хүрлээ — цаашид тоормосоор барина.`, true);
    else if (S.q > 60) stopRun(`Тэнцвэрийн хурдад хүрлээ: v = ${nf(S.v, 1)} км/ц (t = ${mmss(S.t)}, s = ${nf(S.s / 1000, 2)} км).`);
    else if (S.t > 5400) stopRun("90 минутын загварчлал дууслаа.");
  }
  function setChart() {
    const c = C(), cv = oneOf(P.cv, ["dia", "vt", "vs"], "dia");
    if (cv === "dia") { const a = [], b = [], d = []; for (let v = 0; v <= 100; v += 10) { const vv = Math.max(v, 0.5); a.push([v, r3(rOf(c, vv, "tr"))]);
      b.push([v, r3(rOf(c, vv, "cs"))]); d.push([v,
      r3(rOf(c, vv, "br"))]); }
      X.chartCfg({ x: "v, км/ц", y: "r, Н/кН", type: "both", xr: [0, 100], yr: null, lines: [{ y: c.i, n: `i = ${c.i}`, c: "#f59e0b" }],
        series: [{ n: "f_к − w₀", c: "#16a34a" }, { n: "−w_ox", c: "#2563eb" }, { n: "−(w_ox+0.5b_т)", c: "#dc2626" }, { n: "Одоо", c: "#0f172a" }] });
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, d); X.plotSet(3, S.run || S.t > 0 ? [[r1(S.v), r3(rOf(c, Math.max(S.v, 0.5), c.md))]] : []); return; }
    const isT = cv === "vt"; X.chartCfg({ x: isT ? "t, мин" : "s, км", y: "v, км/ц", type: "line", xr: null, yr: [0, 100], lines: [],
      series: [{ n: "Загварчлал", c: "#2563eb" }, { n: "Δv арга", c: "#dc2626" }] });
    X.plotSet(0, log.map((q) => [isT ? r3(q[0] / 60) : r3(q[2] / 1000), q[1]]));
    X.plotSet(1, dv && dv.rows.length ? [[0, dv.v0]].concat(dv.rows.map((r) => [isT ? r3(r[5] / 60) : r3(r[6] / 1000), r[1]])) : []);
  }
  function drawUI() {
    if (!qs) return;
    const f = (k, lab, u) => `<label style="display:grid;gap:2px;margin-top:6px"><span>${lab}</span><span style="display:flex;gap:6px;align-items:center">` +
      `<input type="number" inputmode="decimal" step="0.1" data-h="${k}" value="${esc(ans[k])}" ` +
      `style="font:inherit;padding:6px 8px;min-height:36px;width:100%;border:1px solid #cbd5e1;border-radius:8px"><span>${u}</span></span></label>`;
    const res = chk ? `<div style="margin-top:6px;font-size:12px">` +
      ["v<sub>р</sub>", "dv/dt", "удаашрал"].map((n,
        j) => `${chk.ok[j] ? "✓" : "✗"} ${n}: таны ${chk.u[j] == null ? "—" : nf(chk.u[j], 2)}, зөв ${nf(chk.e[j], 2)}`).join("<br>") + "</div>" : "";
    const rows = dv ? dv.rows.map((r) => `<tr><td>${nf(r[0], 1)}→${nf(r[1], 1)}</td><td>${nf(r[2], 2)}</td><td>${nf(r[3], 0)}</td>` +
      `<td>${nf(r[4], 0)}</td><td>${mmss(r[5])}</td><td>${nf(r[6] / 1000, 2)}</td></tr>`).join("") : "";
    const dvt = dv ? `<div style="font-weight:800;margin:10px 0 2px">Δv аргын тооцоо — ${MDS[dv.md]}, i = ${dv.i} ‰, v₀ = ${dv.v0} км/ц</div>` + (rows
      ? `<table style="width:100%;border-collapse:collapse;font-size:12px">` +
        `<tr style="color:#64748b"><td>v, км/ц</td><td>r − i</td><td>Δt, с</td><td>Δs, м</td><td>Σt</td><td>Σs, км</td></tr>${rows}</table>` : "<div>Хурд өөрчлөгдөхгүй</div>") : "";
    const box = X.ui(`<div style="font-size:12.5px;line-height:1.4"><b>Даалгавар — диаграммаас уншина</b> (одоогийн бүрэлдэхүүнээр; dv/dt = ζ·r/60 = 2r км/ц/мин)` +
      f("a1", `1) i = +${qs.i1} ‰ өгсүүрт бүрэн позицоор тэнцвэрийн хурд v<sub>р</sub> (өгсөж чадахгүй бол 0)`, "км/ц") +
      f("a2", `2) v = ${qs.vA} км/ц-д хэвтээ замд зүтгэлтийн хурдатгал dv/dt`, "км/ц/мин") +
      f("a3", `3) i = −${-qs.i3} ‰ уруудаа v = ${qs.vB} км/ц-д үйлчилгээний тоормослолтын удаашрал`, "км/ц/мин") +
      `<div style="margin-top:8px"><button type="button" class="lab-btn" data-act="ans"><span>Хариуг шалгах</span></button></div>${res}${dvt}</div>`);
    box.oninput = (e) => { const t = e.target; if (t && t.dataset && t.dataset.h && Object.hasOwn(ans,
      t.dataset.h)) { ans[t.dataset.h] = String(t.value).slice(0, 12); X.sync(); } };
  }
  function summary() {
    const nm = new Set(runs.map((r) => r[0])).size, na = chk ? chk.ok.filter(Boolean).length : 0;
    const p1 = tab ? 10 : 0, p2 = na * 20, p3 = dv && dv.rows.length ? 10 : 0, p4 = runs.length ? 10 : 0, p5 = nm >= 2 ? 10 : 0, sc = p1 + p2 + p3 + p4 + p5,
      ok = (b) => b ? "✓" : "✗";
    const rr = runs.map((r) => `${MDS[MDK[r[0]]] || "—"} (i = ${r[1]} ‰, v₀ = ${r[2]}): ${mmss(r[3])}, ${nf(r[4] / 1000, 2)} км → ${nf(r[5], 1)} км/ц`).join("; ");
    X.result(`<b>Хувийн тэнцүүлэгч хүчний диаграмм — ${sc}/100</b><br>${ok(tab)} Диаграммын хүснэгт — ${p1}/10<br>` +
      `${ok(na === 3)} Диаграммаас уншсан утга ${na}/3 зөв — ${p2}/60` +
      `${chk ? ` (зөв: v<sub>р</sub> = ${nf(chk.e[0], 1)} км/ц, dv/dt = ${nf(chk.e[1], 2)}, удаашрал = ${nf(chk.e[2], 2)} км/ц/мин)` : " — «Хариуг шалгах»"}<br>` +
      `${ok(p3)} Δv аргын тооцоо — ${p3}/10 · ${ok(p4)} Хөдөлгөөний загварчлал — ${p4}/10 · ${ok(p5)} 2-оос доошгүй горим — ${p5}/10${rr ? "<br>" + rr : ""}<br>` +
      `Хөдөлгөөний тэгшитгэл dv/dt = ζ(r − i), ζ = 120 км/ц²/(Н/кН) — γ = 0.06 эргэлтийн инерцийг тооцсон. Тэнцвэрийн хурд — муруй i-ийн шугамыг огтлох цэг; ` +
      "тоормослолтод b<sub>т</sub> хурд буурах тусам өсөх тул удаашрал зогсохын өмнө нэмэгдэнэ.");
    X.step(5);
  }

  const I = {
    title: "Хувийн тэнцүүлэгч хүчний диаграмм ба хөдөлгөөний тэгшитгэл",
    goal: "Галт тэрэгний (илчит тэрэг + Q т бүрэлдэхүүн) <b>хувийн тэнцүүлэгч хүчний диаграммыг</b> гурван горимд — <b>зүтгэлт</b> f<sub>к</sub> − w<sub>0</sub>, <b>гүйлт</b> −w<sub>ox</sub>, " +
      "<b>тоормослолт</b> −(w<sub>ox</sub> + 0.5b<sub>т</sub>) — байгуулах; диаграммаас тэнцвэрийн хурд, хурдатгал, удаашралыг уншиж шалгуулах; хөдөлгөөний тэгшитгэл " +
      "dv/dt = ζ(r − i)-г Δv аргаар болон загварчлалаар интегралчилж хугацаа, замыг тодорхойлох.",
    kit: ["Илчит тэрэг 2ТЭ116 (P = 276 т, 15 позиц) эсвэл ТЭМ2 (P = 120 т, 8 позиц) — паспортын зүтгэх шинж (сургалтын)",
      "Ачааны бүрэлдэхүүн Q = 1000…7000 т: ачаатай (q<sub>0</sub> = 23.3 т/тэнхлэг) эсвэл хоосон (5.8 т/тэнхлэг) хагас вагон",
      "Колодк: композит φ<sub>кр</sub> = 0.36(v + 150)/(2v + 150), чугун φ<sub>кр</sub> = 0.27(v + 100)/(5v + 100); тооцоот тоормосны коэффициент ϑ<sub>р</sub>",
      "Замын профайл: −12…+12 ‰", "Диаграммын самбар (3D), график, Δv аргын хүснэгт"],
    theory: "<p><b>Хувийн хүч</b> (Н/кН = кгс/т): f<sub>к</sub> = F<sub>к</sub>/((P + Q)g); w<sub>0</sub> = (P·w′<sub>0</sub> + Q·w″<sub>0</sub>)/(P + Q), w′<sub>0</sub> = 1.9 + 0.01v + 0.0003v², " +
      "w″<sub>0</sub> = 0.7 + (3 + 0.1v + 0.0025v²)/q<sub>0</sub> (q<sub>0</sub> &gt; 6 т); сул явалтад илчит тэрэг w<sub>x</sub> = 2.4 + 0.011v + 0.00035v²; " +
      "тоормосны хувийн хүч b<sub>т</sub> = 1000·ϑ<sub>р</sub>·φ<sub>кр</sub>(v). (ПТР-ийн хэлбэрийн томьёо, коэффициент — сургалтын.)</p>" +
      "<p><b>Гурван горим:</b> зүтгэлт r = f<sub>к</sub> − w<sub>0</sub>; гүйлт r = −w<sub>ox</sub>; үйлчилгээний тоормослолт r = −(w<sub>ox</sub> + 0.5b<sub>т</sub>) (яаралтайд b<sub>т</sub> бүтнээр). " +
      "Замын налуу i-г тэгшитгэлд хасна: <b>dv/dt = ζ(r − i)</b>, ζ = 3.6·3600·g/(1000(1 + γ)) ≈ 120 км/ц²/(Н/кН), γ ≈ 0.06. Хэрэглээнд dv/dt ≈ 2(r − i) км/ц/мин.</p>" +
      "<p><b>Тэнцвэрийн хурд</b> — r(v) = i (диаграммын муруй i-ийн хэвтээ шугамыг огтлох цэг). <b>Δv арга:</b> Δt = 30Δv/(r − i)<sub>ср</sub> с, Δs = 4.17(v<sub>к</sub>² − v<sub>н</sub>²)/(r − i)<sub>ср</sub> м.</p>",
    safety: "Тооцоонд хурдны хязгаар (бүтцийн, замын, дохиоллын) болон хэт ачааллын (ТЭД-ийн гүйдэл, удаан хугацааны горим v ≥ v<sub>р</sub>) нөхцөлийг заавал шалгана; " +
      "уруудаа гүйлтийн горимд хурд тэнцвэрийн хурдаас өндөр болж болзошгүй тул тоормосоор урьдчилан барина; тоормосны тооцоонд ϑ<sub>р</sub>-ийг бодит тоормосны " +
      "шалгалтын (тоормосны гэрчилгээ) утгаар авна.",
    steps: ["Бүрэлдэхүүнийг (илчит тэрэг, Q, вагон, колодк, ϑ<sub>р</sub>) сонгож «Диаграммын хүснэгт» — v бүрд f<sub>к</sub>, w<sub>0</sub>, w<sub>ox</sub>, b<sub>т</sub>",
      "Гурван горимын муруйг ажиглаж, i-ийн хэвтээ шугамтай огтлолцох тэнцвэрийн хурдыг ол", "Даалгаврын гурван утгыг диаграммаас уншиж оруулаад «Хариуг шалгах»",
      "Горим, i, v₀-г сонгож «Δv аргаар тооцох» — хугацаа ба зам",
        "«Хөдлөх» — хөдөлгөөний тэгшитгэлийн загварчлалыг Δv аргын үр дүнтэй харьцуул (v(t), v(s) график)", "«Дүгнэлт»"],
    params: [
      { k: "loco", n: "Илчит тэрэг", opts: [["te116", "2ТЭ116 (2 секц)"], ["tem2", "ТЭМ2"]], v: "te116" },
      { k: "Q", n: "Бүрэлдэхүүний жин Q", u: "т", min: 1000, max: 7000, step: 100, v: 4000 },
      { k: "wag", n: "Вагон", opts: [["gl", "Ачаатай хагас вагон (q₀ = 23.3 т)"], ["ge", "Хоосон хагас вагон (q₀ = 5.8 т)"]], v: "gl" },
      { k: "pad", n: "Колодк", opts: [["co", "Композит"], ["ci", "Чугун"]], v: "co" },
      { k: "th", n: "Тооцоот тоормосны коэффициент ϑ_р", min: 0.2, max: 0.6, step: 0.01, v: 0.33 },
      { k: "md", n: "Горим (загварчлал, Δv)", opts: [["tr", "Зүтгэлт (бүрэн позиц)"], ["cs", "Гүйлт (сул явалт)"], ["br", "Үйлчилгээний тоормослолт (0.5b_т)"]], v: "tr" },
      { k: "i", n: "Замын налуу i (+ өгсүүр, − уруу)", u: "‰", min: -12, max: 12, step: 0.5, v: 0 },
      { k: "v0", n: "Анхны хурд v₀", u: "км/ц", min: 0, max: 100, step: 5, v: 0 },
      { k: "kt", n: "Хугацааны хурдасгал", opts: [[10, "×10"], [30, "×30"], [60, "×60"]], v: 30 },
      { k: "cv", n: "График", opts: [["dia", "Диаграмм r(v)"], ["vt", "v(t)"], ["vs", "v(s)"]], v: "dia" },
    ],
    actions: [{ k: "tab", n: "Диаграммын хүснэгт", icon: "board" }, { k: "run", n: "Хөдлөх", icon: "play", pri: true }, { k: "dv", n: "Δv аргаар тооцох",
      icon: "timer" }, { k: "sum", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "v, км/ц", y: "r, Н/кН", type: "both", series: [{ n: "f_к − w₀" }] },
    cols: ["v, км/ц", "F_к, кН", "f_к", "w₀", "f_к − w₀", "w_ox", "φ_кр", "b_т", "w_ox + 0.5b_т"],
    view: { pos: [0.3, 5.6, 15.2], target: [0, 2.0, -1] },
    reset() {
      sd = newSeed(); mkQ(); ans = { a1: "", a2: "", a3: "" }; chk = null; tab = false; dv = null; log = []; runs = []; Object.assign(S, { v: 0, s: 0, t: 0,
        run: false, g: 0, q: 0, tx: -1, v0: 0 });
      X.act("run", { n: "Хөдлөх", on: false, icon: "play" }); X.clearRows(); X.result(null); build(); SC.rotation.z = Math.atan(C().i * EXG / 1000); CS.show(6,
        C().emp); setChart(); drawUI(); dirty = true;
    },
    onParam(k) {
      const c = C(); if (k === "loco") build(); if (k === "wag" || k === "loco") CS.show(6, c.emp); SC.rotation.z = Math.atan(c.i * EXG / 1000);
      if (k !== "cv" && k !== "kt" && k !== "md" && k !== "i" && k !== "v0") tab = false;
      setChart(); dirty = true; if (k === "i" || k === "md") X.step(1);
    },
    onAction(k) {
      if (k === "tab") table(); else if (k === "run") { if (S.run) stopRun(); else startRun(); } else if (k === "dv") dvCalc(); else if (k === "ans") check();
        else if (k === "sum") summary();
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const c = C();
      if (S.run) { let h = dt * num(P.kt, 10, 60, 30); while (h > 1e-9 && S.run) { const st = Math.min(0.05, h); step(c, st); h -= st; } }
      const dd = S.v / 3.6 * KS * dt * 0.6; off += dd; RW.move(off); if (S.v > 0.01 || dirty) CS.spin(dd);
      if (g10(dt)) updVis(c); if (g5(dt) && (S.run || dirty)) { drawDia(); dirty = false; } if (S.run && g4(dt)) setChart();
    },
    read() {
      const c = C(), v = Math.max(S.v, 0.5), ve = eqFrom(c, c.md, c.i, S.run ? S.v : c.v0);
      return [["Хурд v", nf(S.v, 1), "км/ц"], ["Горим", MDS[c.md]], ["r(v) − i", nf(rOf(c, v, c.md) - c.i, 2), "Н/кН"], ["dv/dt = 2(r − i)", nf(2 * (rOf(c, v,
        c.md) - c.i), 2), "км/ц/мин"],
        ["f_к · w₀ · w_ox", `${nf(fk(c, v), 2)} · ${nf(w0(c, v), 2)} · ${nf(wox(c, v), 2)}`, "Н/кН"], ["b_т (1000ϑ_рφ_кр)", nf(bt(c, v), 1), "Н/кН"],
        ["v_тэнц (энэ горим, i)", ve <= 0.05 ? "0 (зогсоно)" : nf(ve, 1), "км/ц"], ["t · s", `${mmss(S.t)} · ${nf(S.s / 1000, 2)} км`]];
    },
    busy: () => S.run,
    snap: () => ({ sd, ans, chk, tab, dv, log, runs, S: { ...S } }),
    load(s) {
      if (!s || typeof s !== "object") return;
      sd = seedOf(s.sd); mkQ(); const a = s.ans && typeof s.ans === "object" ? s.ans : {};
      for (const k of ["a1", "a2", "a3"]) { const x = String(a[k] ?? "").slice(0, 12); ans[k] = /^[-−]?\d{0,6}([.,]\d{0,4})?$/.test(x) ? x : ""; }
      const ck = s.chk && typeof s.chk === "object" && Array.isArray(s.chk.e) ? s.chk : null;
      chk = ck ? { e: [0, 1, 2].map((j) => num(ck.e[j], -1e4, 1e4, 0)), u: [0, 1,
        2].map((j) => (Array.isArray(ck.u) && ck.u[j] != null && Number.isFinite(+ck.u[j]) ? +ck.u[j] : null)), ok: [0, 1,
        2].map((j) => !!(Array.isArray(ck.ok) && ck.ok[j])) } : null;
      tab = s.tab === true; const d = s.dv && typeof s.dv === "object" && Array.isArray(s.dv.rows) ? s.dv : null;
      dv = d ? { md: oneOf(d.md, MDK, "tr"), i: num(d.i, -12, 12, 0), v0: num(d.v0, 0, 100, 0), up: d.up === true, rows: d.rows.slice(0,
        20).filter(Array.isArray).map((r) => [0, 1, 2, 3, 4, 5,
        6].map((j) => num(r[j], -1e6, 1e6, 0))) } : null;
      log = (Array.isArray(s.log) ? s.log : []).slice(-240).filter(Array.isArray).map((q) => [num(q[0], 0, 1e5, 0), num(q[1], 0, 200, 0), num(q[2], 0, 1e7, 0)]);
      runs = (Array.isArray(s.runs) ? s.runs : []).slice(-20).filter(Array.isArray).map((r) => [Math.round(num(r[0], 0, 2, 0)), num(r[1], -12, 12, 0),
        num(r[2], 0, 100, 0), num(r[3], 0, 1e5, 0), num(r[4],
        0, 1e7, 0), num(r[5], 0, 200, 0), num(r[6], -1, 1e5, -1)]);
      const q = s.S && typeof s.S === "object" ? s.S : {};
      Object.assign(S, { v: num(q.v, 0, 120, 0), s: num(q.s, 0, 1e7, 0), t: num(q.t, 0, 1e5, 0), run: q.run === true, g: num(q.g, -200, 200, 0), q: num(q.q, 0,
        1e5, 0), tx: num(q.tx, -1, 1e5, -1),
        v0: num(q.v0, 0, 100, 0) });
      X.act("run", { n: S.run ? "Зогсоох" : "Хөдлөх", on: S.run, icon: S.run ? "stop" : "play" }); build(); CS.show(6, C().emp);
        SC.rotation.z = Math.atan(C().i * EXG / 1000); setChart(); drawUI(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= wr — дугуй–рельсийн хүрэлцээ: Герц, гулсалт, барьцалдалт, хий эргэлт ======================= */
const ES = 113900, GSH = 82000; // E* = E/(2(1 − ν²)) ба G, Н/мм² (ган: E = 210 ГПа, ν = 0.28)
// бүрэн эллипс интеграл K(k), E(k) — арифметик-геометр дундаж (AGM)
function ellKE(k) {
  let a = 1, b = Math.sqrt(Math.max(0, 1 - k * k)), c = k, sum = 0.5 * k * k, p = 1;
  for (let n = 0; n < 30 && Math.abs(c) > 1e-15; n++) { const an = (a + b) / 2; c = (a - b) / 2; b = Math.sqrt(a * b); a = an; p *= 2; sum += 0.5 * p * c * c; }
  const K = Math.PI / (2 * a); return [K, K * (1 - sum)];
}
// Герцийн хүрэлцээ: Rw — өнхрөх радиус, Rpw — дугуйн хөндлөн профайлын радиус (0 — конус, сөрөг — хотгор), Rr — рельсийн толгойн радиус (мм), Qn — Н
// → ax (замын дагуу), by (хөндлөн) хагас тэнхлэг, мм; p0 — МПа; e — эксцентриситет
function hertz(Rw, Rpw, Rr, Qn) {
  const A = 1 / (2 * Rw), B = Math.max(0.5 * (1 / Rr + (Rpw ? 1 / Rpw : 0)), A * 0.02), lo = Math.min(A, B), ratio = Math.max(A, B) / lo;
  let e2 = 0, amaj;
  if (ratio < 1.0005) amaj = Math.cbrt(3 * Qn / (8 * ES * lo));
  else {
    const f = (e) => { const [k, ee] = ellKE(e); return (ee / (1 - e * e) - k) / (k - ee); }; let a0 = 0.01, a1 = 0.9999;
    for (let n = 0; n < 60; n++) { const m = (a0 + a1) / 2; if (f(m) < ratio) a0 = m; else a1 = m; }
    const e = (a0 + a1) / 2, [K, E] = ellKE(e); e2 = e * e; amaj = Math.cbrt(3 * Qn * (K - E) / (2 * Math.PI * ES * lo * e2));
  }
  const bmin = amaj * Math.sqrt(1 - e2), kk = bmin / amaj, ax = A <= B ? amaj : bmin, by = A <= B ? bmin : amaj, p0 = 3 * Qn / (2 * Math.PI * ax * by);
  return { A, B, ax, by, p0, pm: p0 * 2 / 3, tau: p0 * (0.30 + 0.01 * kk), z: bmin * (0.786 - 0.306 * kk), e: Math.sqrt(e2), kk };
}
// шугаман гулсалтын коэффициент C₁₁ (ν ≈ 0.28) — g = a/b (замын дагуу/хөндлөн), сургалтын ойролцоолол
const C11 = (g) => g >= 1 ? 4.12 * Math.pow(Math.min(g, 3), 0.31) : 4.12 * Math.pow(Math.max(g, 0.3), 0.19);
M.wr = (X) => {
  const P = X.p, low = isLow(), WS = 0.004, JW = 300, VR = 1.0, VF = 0.02, XW = -3.0, RY = 0.95;
  const SURF = { dry: ["Хуурай, цэвэр", 0.38], wet: ["Нойтон (бороо, шүүдэр)", 0.24], leaf: ["Навч, бохирдол", 0.09], oil: ["Тос", 0.07] }, SK = Object.keys(SURF);
  const PROF = { cone: ["Шинэ конус 1:20 (R′ = ∞)", 0, "конус"], w1000: ["Элэгдсэн хотгор R′ = 1000 мм", -1000, "R′ 1000"], w600: ["Элэгдсэн хотгор R′ = 600 мм", -600, "R′ 600"] };
  let sd = 1, dev = {}, hz = [], slips = [], off = 0, th = 0, c = null, dirty = true, lastS = -1;
  const S = { w: 0, M: 10, hold: false, spin: false, Mon: -1, xi: 0, T: 0, sv: 0, ev: 0 };
  const muSurf = (sf, sand, d) => { const m = SURF[sf][1] * d; return sand ? Math.min(0.44, m + 0.14) : m; };
  function ctx() {
    const sf = oneOf(P.surf, SK, "dry"), pf = oneOf(P.prof, Object.keys(PROF), "cone"), D = num(P.D, 850, 1250, 1050), Rr = oneOf(+P.rr, [80, 300, 500], 300), Qk = num(P.Q, 40, 160, 112.5), v = num(P.v, 0, 120, 40);
    const h = hertz(D / 2, PROF[pf][1], Rr, Qk * 1000), kv = 0.72 + 0.28 * Math.exp(-v / 50), sand = !!P.sand;
    return { sf, pf, D, R: D / 2000, Rr, Qk, Qn: Qk * 1000, v, V: v / 3.6, h, sand, c11: C11(h.ax / h.by), mu: muSurf(sf, sand, dev[sf] || 1) * kv, muRef: muSurf(sf, sand, 1) * kv, kv };
  }
  // нэг дугуйн тангенциал хүч T(ξ), Н: шугаман гулсалт G·a·b·C₁₁·ξ → ханалт μQ; гулсалтын хурдаар μ буурна
  const Tq = (q, xi, mu0) => { const sv = xi * Math.max(q.V, VR), mu = mu0 * (0.6 * Math.exp(-0.6 * Math.abs(sv)) + 0.4), u = GSH * q.h.ax * q.h.by * q.c11 * Math.abs(xi) / (mu * q.Qn);
    return Math.sign(xi) * mu * q.Qn * (u < 3 ? u - u * u / 3 + u * u * u / 27 : 1); };
  const peak = (q, mu0) => { let best = 0, bx = 0; for (let j = 0; j <= 160; j++) { const xi = 1e-5 * Math.pow(10, j / 40), t = Tq(q, xi, mu0) / q.Qn; if (t > best) { best = t; bx = xi; } } return [best, bx]; };
  function step(h) {
    if (S.hold) S.M = Math.min(80, S.M + 5 * h);
    const R = c.R, Vr = Math.max(c.V, VR), xi = (S.w * R - c.V) / Vr, T0 = Tq(c, xi, c.mu), dT = (Tq(c, xi + 1e-6, c.mu) - T0) / 1e-6;
    const den = 1 + h * Math.max(0, dT) * R * R / (Vr * JW);
    S.w = clamp(S.w + h * (S.M * 500 - T0 * R) / JW / den, 0, (c.V + 4) / R); S.xi = xi; S.T = T0; S.sv = S.w * R - c.V;
    const was = S.spin; if (!S.spin && S.sv > 0.5) S.spin = true; else if (S.spin && S.sv < 0.1) S.spin = false;
    if (S.spin && !was) { S.Mon = r1(S.M * 10) / 10; S.ev++; X.note(`ХИЙ ЭРГЭЛТ эхэллээ: M = ${nf(S.Mon, 1)} кН·м — «Хий эргэлтийг бүртгэх», дараа нь моментыг бууруул`, true); X.step(3); }
  }

  /* ---- 3D: рельс (Р65 огтлол), дугуйн хос, ТЭД, томруулсан хүрэлцээний толбо (даралтын «уул»), огтлолын самбар ---- */
  X.add(X.box(16, 0.2, 5.6, "#8b857a", { r: 0.95 }), -2, -0.2, -0.8);
  const SLG = new T.Group(); X.g.add(SLG); const slI = imesh(X, boxG(1.0, 0.23, 4.4), own(X, "#5b4636", { r: 0.9 }), 9, SLG); for (let j = 0; j < 9; j++) put(slI, j, -10 + j * 2.16, 0, -1.2); U(slI);
  const sh = new T.Shape(), rp = [[-0.3, 0], [0.3, 0], [0.3, 0.045], [0.08, 0.11], [0.036, 0.16], [0.036, 0.5], [0.15, 0.56], [0.15, 0.68]];
  sh.moveTo(rp[0][0], rp[0][1]); rp.slice(1).forEach((p) => sh.lineTo(p[0], p[1])); for (let j = 1; j <= 10; j++) { const a = j / 10; sh.lineTo(0.15 - 0.3 * a, 0.68 + 0.04 * Math.sin(a * Math.PI)); }
  [[-0.15, 0.56], [-0.036, 0.5], [-0.036, 0.16], [-0.08, 0.11], [-0.3, 0.045]].forEach((p) => sh.lineTo(p[0], p[1]));
  const rg = new T.ExtrudeGeometry(sh, { depth: 14, bevelEnabled: false }); rg.rotateY(Math.PI / 2); rg.translate(-10, 0.23, 0);
  const rail = new T.Mesh(rg, own(X, "#a1a1aa", { m: 0.85, r: 0.3 })); X.g.add(rail); X.tag(rail, "Р65 рельс (толгойн өргөн 75 мм, өндөр 180 мм; толгойн дугуйрал R = 300 мм — дунд хэсэгт)");
  const WG = new T.Group(); WG.position.set(XW, RY + 2.1, 0); X.g.add(WG);
  const R0 = 2.1, wpart = (m, z) => { m.rotation.x = Math.PI / 2; m.position.z = z; WG.add(m); return m; };
  const tread = wpart(X.cyl(R0 - 0.028, R0, 0.56, "#aeb6bf", { m: 0.75, r: 0.32, seg: 48 }), -0.28);
  wpart(X.cyl(R0 + 0.112, R0 + 0.112, 0.12, "#8f98a3", { m: 0.7, r: 0.35, seg: 48 }), -0.4);
  wpart(X.cyl(0.42, 0.42, 0.8, "#64748b", { m: 0.6 }), -0.62); wpart(X.cyl(0.24, 0.24, 4.2, "#94a3b8", { m: 0.7, r: 0.3 }), -4.6);
  const face = new T.Mesh(new T.CircleGeometry(R0 * 0.985, 48), new T.MeshStandardMaterial({ map: wheelTex(), roughness: 0.45, metalness: 0.5 })); face.position.z = 0.282; WG.add(face);
  X.tag(tread, "Дугуйн хос (Ø1050 мм, илчит тэрэгний): өнхрөх гадаргуу конус 1:20, хяр — дотор талд"); X.tag(face, "Дугуйн диск — улаан тэмдгээр эргэлт, хий эргэлтийг ажигла");
  const motor = X.cyl(1.15, 1.15, 2.6, "#334155", { m: 0.45, r: 0.5 }); motor.rotation.x = Math.PI / 2; X.add(motor, XW + 1.7, RY + 2.25, -3.9); X.tag(motor,
    "Зүтгэх мотор ЭД-118А (тэнхлэгт тулгуурласан), араа 75/17 — дугуйн хосыг моментоор ачаална");
  X.add(X.rbox(1.3, 1.5, 0.5, 0.1, "#475569", { r: 0.5 }), XW + 0.6, RY + 1.4, -1.05);
  const box = X.add(X.rbox(0.9, 0.85, 0.6, 0.08, "#1f2937", { r: 0.5 }), XW, RY + 1.7, 0.62); X.tag(box, "Буксын зангилаа: тэнхлэгийн ачаалал 2Q дугуйнд хуваарилагдана");
  const frm = X.add(X.box(6.2, 0.35, 0.4, "#111827", { r: 0.55, m: 0.35 }), XW - 0.55, RY + 4.4, 0.62), spr = X.add(X.cyl(0.15, 0.15, 1, "#94a3b8", { m: 0.6, r: 0.35 }), XW, RY + 2.5, 0.62);
  X.tag(frm, "Тэргэнцрийн рам (хажуугийн дам нуруу)"); X.tag(spr, "Буксын пүрш — рамын ачааллыг буксад дамжуулна");
  const sandP = X.tube([[XW + 2.6, RY + 3.2, 0.15], [XW + 2.4, RY + 1.2, 0.1], [XW + 1.25, RY + 0.12, 0.0]], 0.07, "#78716c"); X.g.add(sandP); X.tag(sandP, "Элсний хоолой — дугуйн доор элс цацна");
  const aQ = arrow(X, "#2563eb", 0.05), aT = arrow(X, "#16a34a", 0.05);
  const anQ = new T.Object3D(); anQ.position.set(XW, RY + 6.3, 0.62); X.g.add(anQ); const lQ = X.label("", anQ), lT = X.label("", [XW + 1.2, RY + 0.45, 0.4]), lM = X.label("", [XW + 0.4, RY + 2.9, 0.6]);
  // томруулсан хүрэлцээний толбо
  const PX = 3.3, PZ = 0.8; X.add(X.rbox(3.9, 0.22, 3.0, 0.08, "#e2e8f0", { r: 0.6 }), PX, 0, PZ);
  const NR = 16, NS = 48, pos = [0, 1, 0], colA = [1, 1, 1], ix = [];
  for (let i = 1; i <= NR; i++) { const rho = i / NR; for (let j = 0; j < NS; j++) { const a = j / NS * TAU; pos.push(rho * Math.cos(a), Math.sqrt(Math.max(0, 1 - rho * rho)), rho * Math.sin(a)); colA.push(1, 1, 1); } }
  for (let j = 0; j < NS; j++) ix.push(0, 1 + (j + 1) % NS, 1 + j);
  for (let i = 1; i < NR; i++) for (let j = 0; j < NS; j++) { const a = 1 + (i - 1) * NS + j, b = 1 + (i - 1) * NS + (j + 1) % NS; ix.push(a, b, b + NS, a, b + NS, a + NS); }
  const dg = new T.BufferGeometry(); dg.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); dg.setAttribute("color", new T.Float32BufferAttribute(colA, 3)); dg.setIndex(ix); dg.computeVertexNormals();
  if (dg.attributes.normal.getY(0) < 0) { for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; } dg.setIndex(ix); dg.computeVertexNormals(); }
  const dome = new T.Mesh(dg, own(X, "#ffffff", { vc: true, side: true, r: 0.55 })); dome.position.set(PX, 0.225, PZ); X.g.add(dome);
  X.tag(dome, "Хүрэлцээний толбо (томруулсан): өндөр — даралт p(x, y) = p₀√(1 − x²/a² − y²/b²); цэнхэр — наалдсан бүс, улбар — гулсах бүс");
  const rimG = new T.BufferGeometry().setFromPoints(Array.from({ length: NS }, (_, j) => new T.Vector3(Math.cos(j / NS * TAU), 0, Math.sin(j / NS * TAU))));
  const rim = new T.LineLoop(rimG, new T.LineBasicMaterial({ color: X.col("#0f172a") })); rim.position.set(PX, 0.228, PZ); X.g.add(rim);
  const aR = arrow(X, "#0f172a", 0.025); aR.set(PX - 1.2, 0.25, PZ - 1.25, 1, 0, 0, 1.0);
  const anA = new T.Object3D(), anB = new T.Object3D(), anP = new T.Object3D(); X.g.add(anA, anB, anP);
  const lA = X.label("", anA), lB = X.label("", anB), lP = X.label("", anP), lD = X.label("Өнхрөх чиглэл → (томруулсан)", [PX - 1.7, 0.45, PZ - 1.25]);
  if (low) lD.show(false); // утсанд шошго давхцахаас сэргийлнэ
  const BD = standB(X, 6.0, 3.26, 2.35, 1024); BD.g.position.set(PX + 0.1, 0, -2.1); X.g.add(BD.g); X.tag(BD.b.mesh, "Хөндлөн огтлол: дугуйн профайл ба рельсийн толгой, хүрэлцээний эллипс, төлөв");
  const sp = ptsys(X, low ? 40 : 120, { add: true, scale: 380 }), spC = hex3("#fb923c"), snd = ptsys(X, low ? 30 : 90, { scale: 380 }), sdC = hex3("#d6b98c");
  const g10 = gate(10), g6 = gate(6), g5 = gate(5); let spT = 0, spI = 0, sdT = 0, sdI = 0;
  function domeScale() {
    const MS = Math.min(0.16, 1.55 / Math.max(c.h.ax, c.h.by)), HS = 0.001, sx = c.h.ax * MS, sz = c.h.by * MS, sy = c.h.p0 * HS;
    dome.scale.set(sx, sy, sz); rim.scale.set(sx, 1, sz); anA.position.set(PX + sx + 0.15, 0.3, PZ); anB.position.set(PX, 0.3, PZ + sz + 0.2); anP.position.set(PX, 0.32 + sy, PZ);
    lA.set(`a = ${nf(c.h.ax, 2)} мм`); lB.set(`b = ${nf(c.h.by, 2)} мм`); lP.set(`p₀ = ${nf(c.h.p0, 0)} МПа`);
  }
  function domeColor(sf) { // sf — наалдсан бүсийн харьцангуй урт (0…1)
    const ca = dg.attributes.color, xs = 1 - 2 * sf;
    for (let k = 0; k < ca.count; k++) { const x = dg.attributes.position.getX(k), y = dg.attributes.position.getY(k), slip = x < xs;
      if (slip) ca.setXYZ(k, 0.95, 0.35 + 0.45 * (1 - y), 0.12); else ca.setXYZ(k, 0.1 + 0.2 * y, 0.45 + 0.4 * (1 - y), 0.95); }
    ca.needsUpdate = true;
  }
  function drawBoard() {
    const pf = PROF[c.pf], Rp = pf[1], pk = peak(c, c.muRef)[0];
    BD.b.draw((g, W, H) => {
      txt(g, "Хөндлөн огтлол (босоо ×8)", 20, 30, { f: F(30, 800), c: "#fde68a" });
      const cx = 235, cy = 270, s = 2.9, ex = 8, y = (z, R) => R ? cy - ex * s * (R - Math.sqrt(Math.max(0, R * R - z * z))) : cy;
      const rh = []; for (let z = -37; z <= 37; z += 1) rh.push([cx + z * s, y(z, c.Rr) + 4]); rh.push([cx + 37 * s, cy + 130], [cx - 37 * s, cy + 130]);
      g.fillStyle = "#9ca3af"; g.beginPath(); rh.forEach((p, j) => (j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill();
      const wp = []; for (let z = -60; z <= 70; z += 1) {
        const yy = Rp ? cy - ex * s * (Math.abs(Rp) - Math.sqrt(Math.max(0, Rp * Rp - z * z))) : cy - z * s / 20 * 0.4; wp.push([cx + z * s, yy - 2]); }
      wp.push([cx + 70 * s, cy - 140], [cx - 60 * s, cy - 140], [cx - 60 * s, cy + 40], [cx - 47 * s, cy + 40]);
      g.fillStyle = "rgba(148,163,184,.55)"; g.beginPath(); wp.forEach((p, j) => (j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill();
      dot(g, cx, cy + 1, 8, "#f97316"); txt(g, `R_р = ${c.Rr} мм`, cx, cy + 92, { f: F(28, 800), a: "center", c: "#111827" });
      txt(g, `дугуй: ${pf[0]}`, 20, cy - 175, { f: F(24, 700), c: "#e2e8f0" }); txt(g, "хяр", cx - 54 * s, cy + 22, { f: F(22, 700), a: "center", c: "#e2e8f0" });
      const ex2 = 760, ey = 170, k = 62 / Math.max(c.h.ax, c.h.by, 1); g.strokeStyle = "#f97316"; g.lineWidth = 4; g.beginPath(); g.ellipse(ex2, ey, c.h.by * k, c.h.ax * k, 0, 0, TAU); g.stroke();
      line2(g, [[ex2, ey - c.h.ax * k], [ex2, ey + c.h.ax * k]], "#94a3b8", 2, [6, 5]); line2(g, [[ex2 - c.h.by * k, ey], [ex2 + c.h.by * k, ey]], "#94a3b8", 2, [6, 5]);
      txt(g, `2a = ${nf(2 * c.h.ax, 1)} мм ↕ (замын дагуу)`, ex2, ey - c.h.ax * k - 20, { f: F(23, 700), a: "center", c: "#e2e8f0" });
      txt(g, `2b = ${nf(2 * c.h.by, 1)} мм ↔`, ex2, ey + c.h.ax * k + 22, { f: F(23, 700), a: "center", c: "#e2e8f0" });
      const L2 = [[`p₀ = ${nf(c.h.p0, 0)} МПа · p_m = ${nf(c.h.pm, 0)}`, "#fca5a5"], [`τ_max = ${nf(c.h.tau, 0)} МПа, гүн ${nf(c.h.z, 1)} мм`, "#fdba74"],
        [`ξ = ${nf(S.xi * 100, 3)} % · T/Q = ${nf(S.T / c.Qn, 3)}`, "#93c5fd"], [`ψ лавлах = ${nf(pk, 3)} (${SURF[c.sf][0].split(/[ ,(]/)[0].toLowerCase()}${c.sand ? " + элс" : ""})`, "#86efac"],
        [S.spin ? "ХИЙ ЭРГЭЛТ!" : "барьцалдсан", S.spin ? "#ef4444" : "#4ade80"]];
      L2.forEach(([t, cc], j) => txt(g, t, 500, 312 + j * 50, { f: F(j === 4 ? 36 : 29, 800), c: cc }));
    });
  }
  function frameY() {
    const k = c.D / 1050, yc = RY + R0 * k, yf = RY + 2 * (R0 + 0.112) * k + 0.12; frm.position.y = yf; box.position.y = yc - 0.425;
    spr.position.y = yc + 0.425; spr.scale.y = Math.max(0.05, yf - yc - 0.425); aQ.set(XW, yf + 1.3, 0.62, 0, -1, 0, 0.95); anQ.position.y = yf + 1.55;
  }
  function apply() { const old = c; c = ctx(); if (!old || old.v !== c.v) S.w = c.V / c.R; WG.scale.setScalar(c.D / 1050); WG.position.y = RY + R0 * c.D / 1050; frameY(); domeScale(); lastS = -1;
    setChart(); dirty = true; }
  function setChart() {
    const a = [], b = [], dry = Object.assign({}, c); dry.mu = muSurf("dry", false, 1) * c.kv;
    for (let j = 0; j <= 60; j++) { const xi = j * 0.0005; a.push([r3(xi * 100), r3(Tq(c, xi, c.muRef) / c.Qn)]); b.push([r3(xi * 100), r3(Tq(dry, xi, dry.mu) / c.Qn)]); }
    X.chartCfg({ x: "Гулсалт ξ, %", y: "T/Q", type: "line", xr: [0, 3], yr: [0, 0.5], lines: [], series: [{ n: "Лавлах (одоогийн)", c: "#dc2626" }, { n: "Хуурай (лавлах)", c: "#94a3b8" },
      { n: "Ажлын цэг", c: "#2563eb" }] });
    X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, [[r3(clamp(S.xi * 100, 0, 3)), r3(S.T / c.Qn)]]);
  }
  function recHz() {
    hz.push(`${c.pf}|${c.Rr}`); if (hz.length > 40) hz.shift();
    X.row([c.D, PROF[c.pf][2], c.Rr, cell(c.Qk, 1), cell(c.h.ax, 2), cell(c.h.by, 2), cell(c.h.p0, 0), cell(c.h.tau, 0), cell(c.h.z, 2)]);
    X.step(0); if (new Set(hz).size >= 2) X.step(1);
  }
  function recSlip() {
    if (S.Mon < 0) { X.note("Хий эргэлт хараахан гараагүй — «Момент нэмэх»-ийг дарж барин моментыг аажмаар өсгө", true); return; }
    const r = rng(sub(sd, 40 + slips.length)), Mm = S.Mon * (1 + 0.01 * r.g()), psi = Mm * 500 / (c.R * c.Qn);
    slips.push([SK.indexOf(c.sf), c.sand ? 1 : 0, c.v, c.Qk, r1(Mm * 10) / 10, r3(psi), r3(peak(c, c.muRef)[0]), r3(peak(c, c.mu)[0])]); if (slips.length > 16) slips.shift();
    S.Mon = -1; drawUI(); X.step(3); if (new Set(slips.map((q) => q[0] * 2 + q[1])).size >= 2) X.step(4);
    X.note(`ψ = M/(2RQ) = ${nf(Mm, 1)}/(2·${nf(c.R, 3)}·${nf(c.Qk, 1)}) = ${nf(psi, 3)} (лавлах ${nf(peak(c, c.muRef)[0], 3)})`);
  }
  function drawUI() {
    const rows = slips.map((q) => `<tr><td>${esc(SURF[SK[q[0]]]?.[0] || "—")}${q[1] ? " + элс" : ""}</td><td>${q[2]}</td>` +
      `<td>${nf(q[3], 1)}</td><td>${nf(q[4], 1)}</td><td>${nf(q[5], 3)}</td><td>${nf(q[6], 3)}</td></tr>`).join("");
    X.ui(`<div style="font-weight:800;margin:2px 0 4px">Хий эргэлтийн сорил: ψ = M<sub>хий</sub>/(2RQ)</div>` + (rows
      ? `<table style="width:100%;border-collapse:collapse;font-size:12px"><tr style="color:#64748b"><td>Гадаргуу</td><td>v</td><td>Q, кН</td><td>M, кН·м</td><td>ψ хэмж.</td><td>ψ лавл.</td></tr>${rows}</table>`
      : `<div style="font-size:12px;color:#64748b">Сорил бүртгэгдээгүй. «Момент нэмэх»-ийг дарж барьж хий эргэлт эхлэх мөчид зогсоод «Хий эргэлтийг бүртгэх».</div>`));
  }
  function summary() {
    const ncfg = new Set(hz).size, nsf = new Set(slips.map((q) => q[0] * 2 + q[1])).size, err = slips.length ? mean(slips.map((q) => Math.abs(q[5] - q[7]) / Math.max(0.01, q[7]))) : 1;
    const bySf = {}; slips.forEach((q) => { const k = q[0] * 2 + q[1]; (bySf[k] = bySf[k] || new Set()).add(q[2]); }); const spd = Object.values(bySf).some((s) => s.size >= 2);
    const p1 = ncfg >= 3 ? 25 : ncfg === 2 ? 12 : 0, p2 = slips.length ? 15 : 0, p3 = nsf >= 3 ? 20 : nsf === 2 ? 10 : 0, p4 = slips.length && err <= 0.05 ? 20 : slips.length && err <= 0.1 ? 10 : 0, p5 = spd ? 20 : 0;
    const sc = p1 + p2 + p3 + p4 + p5, ok = (b) => b ? "✓" : "✗", rows = X.rows.slice(-6).map((r) => `${r[1]}, R_р ${r[2]}: ${r[4]}×${r[5]} мм, p₀ ${r[6]} МПа`).join("; ");
    X.result(`<b>Дугуй–рельсийн хүрэлцээ — ${sc}/100</b><br>${ok(p1 === 25)} Герцийн тооцоо: ялгаатай профайл/рельсийн хослол ${ncfg} (≥ 3) — ${p1}/25${rows ? " — " + esc(rows) : ""}<br>` +
      `${ok(p2)} Хий эргэлтийн сорил ${slips.length} — ${p2}/15 · ${ok(p3 === 20)} Гадаргуун нөхцөл ${nsf} (≥ 3) — ${p3}/20<br>` +
      `${ok(p4 === 20)} Хэмжсэн ψ бодит (далд, seed) утгаас дунджаар ${slips.length ? nf(err * 100, 1) + " %" : "—"} зөрүүтэй (≤ 5 %) — ${p4}/20 · ${ok(spd)} Нэг гадаргууд 2 хурд — ${p5}/20<br>` +
      "Конус профайл рельсийн дунд хэсэгт: эллипс замын дагуу сунасан, p₀ ≈ 1.1–1.4 ГПа; хажуу (R 80 мм) — толбо нарийсч p₀ огцом өснө; элэгдсэн хотгор профайл " +
      "давхцаж (конформ) толбо томорч p₀ буурна. Барьцалдалт ψ нь гулсалтын муруйн оргил: нойтон, навч, тосонд огцом буурч, хурд нэмэгдэхэд багасна; элс ψ-г сэргээнэ.");
    X.step(5);
  }

  const I = {
    title: "Герцийн хүрэлцээ, гулсалт–барьцалдалт, хий эргэлт эхлэх цэг",
    goal: "Дугуй–рельсийн <b>хүрэлцээний толбыг Герцийн онолоор</b> (эллипсийн хагас тэнхлэг a, b, хамгийн их даралт p<sub>0</sub>, шүргэх хүчдэлийн оргил τ<sub>max</sub> ба түүний гүн) " +
      "дугуйн радиус, профайл, рельсийн толгойн радиус, ачааллаас хамааруулан тооцоолох; гулсалт ξ-ээс тангенциал хүч T(ξ) өсөж ханах, гадаргуу ба хурдаар барьцалдалт ψ " +
      "өөрчлөгдөхийг судлах; дугуйн хосыг моментоор ачаалж <b>хий эргэлт эхлэх цэгийг</b> тогтоон ψ-г туршилтаар тодорхойлох.",
    kit: ["Дугуйн хос Ø850…1250 мм (илчит тэрэг Ø1050), профайл: шинэ конус 1:20 эсвэл элэгдсэн хотгор", "Р65 рельс: толгойн дунд хэсэг R 300 мм, хажуу R 80 мм, элэгдсэн R 500 мм",
      "Дугуйн ачаалал Q = 40…160 кН (23 т тэнхлэгт ≈ 112.5 кН)", "Зүтгэх мотор + араа: тэнхлэгийн момент 0…80 кН·м; дугуйн хосын эргэлтийн инерц ≈ 600 кг·м² (сургалтын)",
      "Ган: E = 210 ГПа, ν = 0.28 → E* = 113.9 ГПа, G = 82 ГПа", "Гадаргуу: хуурай, нойтон, навч, тос; элс цацагч (μ-ийн лавлах утга — сургалтын, бодит зам ±8 % хэлбэлзэнэ)"],
    theory: "<p><b>Герцийн хүрэлцээ.</b> Харьцангуй муруйлт A = 1/(2R<sub>д</sub>) (замын дагуу), B = ½(1/R<sub>р</sub> + 1/R′<sub>д</sub>) (хөндлөн; хотгор профайлд R′ сөрөг). " +
      "Эллипсийн эксцентриситет e-г B/A = [(a/b)²E(e) − K(e)]/[K(e) − E(e)]-ээс, хагас тэнхлэг a³ = 3Q(K − E)/(2πE*·A·e²), b = a√(1 − e²); " +
      "<b>p<sub>0</sub> = 3Q/(2πab)</b>, p<sub>m</sub> = ⅔p<sub>0</sub>; τ<sub>max</sub> ≈ 0.30–0.31p<sub>0</sub> гадаргуугаас 0.48–0.79b гүнд (K, E — бүрэн эллипс интеграл, AGM-аар).</p>" +
      "<p><b>Гулсалт ба тангенциал хүч.</b> ξ = (ωR − V)/V; бага гулсалтад T = G·a·b·C<sub>11</sub>·ξ (шугаман онол, C<sub>11</sub> ≈ 3.5–5), " +
      "их гулсалтад ханана: T/(μQ) = u − u²/3 + u³/27, u = G·a·b·C<sub>11</sub>ξ/(μQ). Наалдсан бүсийн урт ≈ (1 − T/μQ)<sup>1/3</sup>. Гулсалтын хурд ихсэхэд μ буурна: " +
      "μ = μ<sub>0</sub>[0.6e<sup>−0.6Δv</sup> + 0.4] — муруйн оргилоос цааш тогтворгүй (хий эргэлт). Барьцалдалт <b>ψ = T<sub>max</sub>/Q</b>.</p>" +
      "<p><b>Хий эргэлт:</b> J·dω/dt = M/2 − T·R; M/(2R) &gt; ψQ болмогц ω огцом өснө. Хэмжилтээр ψ = M<sub>хий</sub>/(2RQ). Бүх μ ба коэффициент — сургалтын.</p>",
    safety: "Хий эргэлт үүсвэл позицийг (моментыг) нэн даруй бууруулж, хий эргэлтийн хамгаалалтын ажиллагааг шалгана — удаан хий эргэлт рельсийн толгойг түлж (сорви), " +
      "дугуйн бандажийг хэт халаана; элсийг зөвхөн хий эргэлтийн аюултай үед, сумын (стрелка) хэсэгт цацахгүй; тос, навчтай хэсэгт хурдыг бууруулж, тоормосны зайг нэмж тооцно.",
    steps: ["Дугуйн диаметр, профайл, рельсийн толгойн радиус, ачааллыг сонгож «Хүрэлцээг бүртгэх» — a, b, p<sub>0</sub>, τ<sub>max</sub>",
      "Шинэ конус ба элэгдсэн хотгор профайл, рельсийн дунд ба хажуу хэсгийг харьцуулж p<sub>0</sub>-ийн өөрчлөлтийг тэмдэглэ",
      "«Момент нэмэх»-ийг дарж барьж гулсалт ξ, T/Q өсөх, наалдсан бүс багасахыг (3D толбо) ажигла",
      "Хий эргэлт эхэлмэгц зогсоож «Хий эргэлтийг бүртгэх» — ψ = M<sub>хий</sub>/(2RQ); моментыг бууруулж барьцалдалтыг сэргээ",
      "Гадаргуу (нойтон, навч, тос), элс, хурдыг өөрчилж сорилыг давт", "«Дүгнэлт»"],
    params: [
      { k: "D", n: "Дугуйн диаметр D", u: "мм", min: 850, max: 1250, step: 10, v: 1050 },
      { k: "prof", n: "Дугуйн профайл", opts: Object.entries(PROF).map(([k, q]) => [k, q[0]]), v: "cone" },
      { k: "rr", n: "Рельсийн толгойн радиус R_р", opts: [[300, "300 мм — Р65 дунд хэсэг"], [80, "80 мм — толгойн хажуу (хярын ойр)"], [500, "500 мм — элэгдсэн, хавтгайрсан"]], v: 300 },
      { k: "Q", n: "Дугуйн ачаалал Q", u: "кН", min: 40, max: 160, step: 2.5, v: 112.5 },
      { k: "surf", n: "Рельсийн гадаргуу", opts: SK.map((k) => [k, SURF[k][0]]), v: "dry" },
      { k: "sand", n: "Элс цацах", bool: true, v: false },
      { k: "v", n: "Хурд v", u: "км/ц", min: 0, max: 120, step: 5, v: 40 },
      { k: "M", n: "Тэнхлэгийн момент M", u: "кН·м", min: 0, max: 80, step: 0.5, v: 10 },
    ],
    actions: [{ k: "hz", n: "Хүрэлцээг бүртгэх", icon: "rec" }, { k: "up", n: "Момент нэмэх (дарж барих)", icon: "plus", hold: true, pri: true },
      { k: "zero", n: "Моментыг 0 болгох", icon: "minus" }, { k: "slip", n: "Хий эргэлтийг бүртгэх", icon: "zap" }, { k: "sum", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Гулсалт ξ, %", y: "T/Q", type: "line", series: [{ n: "Лавлах (одоогийн)" }] },
    cols: ["D, мм", "Профайл", "R_р, мм", "Q, кН", "a, мм", "b, мм", "p₀, МПа", "τ_max, МПа", "z(τ), мм"],
    view: { pos: [0.2, 7.4, 14.8], target: [-0.2, 2.3, -0.6] },
    reset() {
      sd = newSeed(); const r = rng(sub(sd, 2)); dev = {}; for (const k of SK) dev[k] = r3(1 + 0.08 * clamp(r.g(), -2, 2)); hz = []; slips = [];
      Object.assign(S, { M: num(P.M, 0, 80, 10), hold: false, spin: false, Mon: -1, xi: 0, T: 0, sv: 0, ev: 0 }); c = null; apply(); X.clearRows(); X.result(null); drawUI();
    },
    onParam(k, v) { if (k === "M") S.M = num(v, 0, 80, 0); else apply(); if (k === "surf" || k === "sand" || k === "v") X.step(4); if (k === "prof" || k === "rr") X.step(1); },
    onAction(k, down) {
      if (k === "up") { S.hold = down !== false; if (down == null) { S.hold = false; S.M = Math.min(80, S.M + 2); X.setParam("M", Math.round(S.M * 2) / 2); } if (!S.hold) X.setParam("M",
        Math.round(S.M * 2) / 2); X.step(2); }
      else if (k === "zero") { S.M = 0; S.hold = false; X.setParam("M", 0); }
      else if (k === "hz") recHz(); else if (k === "slip") recSlip(); else if (k === "sum") summary();
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!c) return; const n = Math.max(1, Math.ceil(dt * 400)); for (let j = 0; j < n; j++) step(dt / n);
      th += S.w * dt * VF; WG.rotation.z = -th; off += c.V * dt * VF * 4; SLG.position.x = -(off % 2.16);
      if (S.hold && g5(dt)) X.setParam("M", Math.round(S.M * 2) / 2);
      const mu = Math.max(1e-3, c.mu), sf = S.spin ? 0 : Math.pow(clamp(1 - Math.abs(S.T) / (mu * c.Qn), 0, 1), 1 / 3);
      if (Math.abs(sf - lastS) > 0.01) { lastS = sf; domeColor(sf); }
      // оч (хий эргэлт), элс
      spT += dt * (S.spin ? (low ? 40 : 120) : 0);
      while (spT >= 1) { spT -= 1; const i = spI++ % sp.n; sp.age[i] = 0; sp.pos[i * 3] = XW; sp.pos[i * 3 + 1] = RY + 0.05; sp.pos[i * 3 + 2] = 0.1; sp.vel[i * 3] = -1.5 - 2 * ((i * 37) % 10) / 10;
        sp.vel[i * 3 + 1] = 0.6 + ((i * 53) % 10) / 8; sp.vel[i * 3 + 2] = (((i * 71) % 10) - 5) / 8; }
      for (let i = 0; i < sp.n; i++) { const a = sp.age[i]; if (a > 0.7) { sp.al[i] = 0; continue; } sp.age[i] = a + dt; sp.vel[i * 3 + 1] -= 6 * dt;
        for (let q = 0; q < 3; q++) sp.pos[i * 3 + q] += sp.vel[i * 3 + q] * dt; sp.sz[i] = 0.05; sp.al[i] = 1 - a / 0.7; sp.pc[i * 3] = spC[0]; sp.pc[i * 3 + 1] = spC[1]; sp.pc[i * 3 + 2] = spC[2]; }
      sp.upd(); sdT += dt * (c.sand ? (low ? 25 : 70) : 0);
      while (sdT >= 1) { sdT -= 1; const i = sdI++ % snd.n; snd.age[i] = 0; snd.pos[i * 3] = XW + 1.2; snd.pos[i * 3 + 1] = RY + 0.15; snd.pos[i * 3 + 2] = (((i * 29) % 10) - 5) / 40;
        snd.vel[i * 3] = -0.8; snd.vel[i * 3 + 1] = -0.3; }
      for (let i = 0; i < snd.n; i++) { const a = snd.age[i]; if (a > 0.5) { snd.al[i] = 0; continue; } snd.age[i] = a + dt; snd.pos[i * 3] += snd.vel[i * 3] * dt; snd.pos[i * 3 + 1] = Math.max(RY + 0.01,
        snd.pos[i * 3 + 1] + snd.vel[i * 3 + 1] * dt);
        snd.sz[i] = 0.035; snd.al[i] = 0.9 * (1 - a / 0.5); snd.pc[i * 3] = sdC[0]; snd.pc[i * 3 + 1] = sdC[1]; snd.pc[i * 3 + 2] = sdC[2]; }
      snd.upd();
      if (g10(dt)) { const tq = S.T / c.Qn; aT.set(XW + 0.25, RY + 0.12, 0.4, 1, 0, 0, clamp(Math.abs(tq) * 5, 0, 2.6)); lT.set(`T = ${nf(S.T / 1000, 1)} кН (T/Q = ${nf(tq, 3)})`); lQ.set(`Q = ${nf(c.Qk, 1)} кН`);
        lM.set(`M = ${nf(S.M, 1)} кН·м${S.spin ? " · ХИЙ ЭРГЭЛТ" : ""}`); X.plotSet(2, [[r3(clamp(S.xi * 100, 0, 3)), r3(S.T / c.Qn)]]); }
      if (g6(dt) || dirty) { drawBoard(); dirty = false; }
    },
    read() {
      if (!c) return [];
      return [["Хүрэлцээ 2a × 2b", `${nf(2 * c.h.ax, 1)} × ${nf(2 * c.h.by, 1)}`, "мм"], ["p₀ · p_m", `${nf(c.h.p0, 0)} · ${nf(c.h.pm, 0)}`, "МПа"], ["τ_max · гүн", `${nf(c.h.tau, 0)} МПа · ${nf(c.h.z, 1)} мм`],
        ["Момент M (тэнхлэг)", nf(S.M, 1), "кН·м"], ["Гулсалт ξ", nf(S.xi * 100, 3), "%"], ["T/Q (нэг дугуй)", nf(S.T / c.Qn, 3)], ["ψ лавлах (муруйн оргил)", nf(peak(c, c.muRef)[0], 3)],
        ["Төлөв", S.spin ? "ХИЙ ЭРГЭЛТ" : "барьцалдсан"], ["Хий эргэлт эхэлсэн M", S.Mon >= 0 ? nf(S.Mon, 1) : "—", "кН·м"]];
    },
    busy: () => S.hold || S.spin,
    snap: () => ({ sd, dev, hz, slips, S: { w: S.w, M: S.M, spin: S.spin, Mon: S.Mon, xi: S.xi, T: S.T, sv: S.sv, ev: S.ev } }),
    load(s) {
      if (!s || typeof s !== "object") return;
      sd = seedOf(s.sd); const d = s.dev && typeof s.dev === "object" ? s.dev : {}; dev = {}; for (const k of SK) dev[k] = num(d[k], 0.8, 1.2, 1);
      hz = (Array.isArray(s.hz) ? s.hz : []).slice(-40).map((x) => String(x).slice(0, 20)).filter((x) => /^[a-z0-9]{1,8}\|\d{1,4}$/.test(x));
      slips = (Array.isArray(s.slips) ? s.slips : []).slice(-16).filter(Array.isArray).map((q) => [Math.round(num(q[0], 0, SK.length - 1, 0)), q[1] ? 1 : 0, num(q[2], 0, 120, 0), num(q[3], 0, 200, 0),
        num(q[4], 0, 100, 0), num(q[5], 0, 2, 0), num(q[6], 0, 2, 0), num(q[7], 0, 2, 0)]);
      c = null; apply(); const q = s.S && typeof s.S === "object" ? s.S : {};
      Object.assign(S, { w: num(q.w, 0, 1e4, c.V / c.R), M: num(q.M, 0, 80, 0), hold: false, spin: q.spin === true, Mon: num(q.Mon, -1, 100, -1), xi: num(q.xi, -10, 1e3, 0), T: num(q.T, -1e6, 1e6, 0),
        sv: num(q.sv, -100, 100, 0), ev: Math.round(num(q.ev, 0, 1e4, 0)) });
      lastS = -1; drawUI(); setChart(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= brk — тоормосны зам, зөвшөөрөгдөх хурд ======================= */
M.brk = (X) => {
  const P = X.p, low = isLow(), EXG = 5, X0 = -5.0, XL = 12.2, NV = low ? 16 : 28, PL = 276;
  const TRS = {
    fl: { n: "Ачааны, ачаатай (хагас вагон 93 т)", q: 93, pas: false, q0: 23.25, th: 0.33, col: "#7c4a2d" },
    fe: { n: "Ачааны, хоосон (хагас вагон 23 т)", q: 23, pas: false, q0: 5.75, th: 0.55, col: "#a16207" },
    ps: { n: "Зорчигчийн (купе вагон 58 т)", q: 58, pas: true, q0: 14.5, th: 0.6, col: "#1e3a8a" },
  }, TK = Object.keys(TRS);
  let sd = 1, nrun = 0, runs = [], calc = null, svd = false, ans = "", chk = null, KSc = 0.01, dirty = true;
  const R = { on: false, ph: 0, v: 0, s: 0, t: 0, tb: 0, kt: 1, kf: 1, v0: 0, tp: 7, Sc: 0, log: [] };
  const C = () => {
    const tk = oneOf(P.tr, TK, "fl"), t = TRS[tk], n0 = Math.round(num(P.n, 5, 90, 60)), n = t.pas ? Math.min(n0, 24) : n0;
    return { tk, t, n, Q: n * t.q, ax: 12 + 4 * n, pad: P.pad === "ci" ? "ci" : "co", th: num(P.th, 0.2, 0.8, 0.33), i: num(P.i, -12, 6, -6), v0: num(P.v0, 20, 140, 70), m: PL + n * t.q };
  };
  const wox = (c, v) => (PL * wLocX(v) + c.Q * (c.t.pas ? wPas(v, c.t.q0) : wFr(v, c.t.q0))) / c.m;
  const snOf = (i) => P.Sn === "auto" || P.Sn == null ? (i < -6 ? 1200 : 1000) : num(+P.Sn, 600, 2000, 1000);
  const Sn = (c) => snOf(c.i);
  // ПТР-ийн интервалын арга: S_т = S_п + Σ 4.17(v_н² − v_к²)/(1000ϑ_рφ_кр + w_ox + i), Δv = 10 км/ц
  function brake(c, v0) {
    const bt0 = 1000 * c.th * phiK(v0, c.pad), tp = tPrep(c.ax, c.i, bt0, c.t.pas), Sp = v0 * tp / 3.6, rows = []; let Sd = 0;
    for (let vh = v0; vh > 1e-9; vh -= 10) {
      const vk = Math.max(0, vh - 10), vm = (vh + vk) / 2, ph = phiK(vm, c.pad), b = 1000 * c.th * ph, w = wox(c, vm), den = b + w + c.i;
      const ds = den > 0.2 ? 4.17 * (vh * vh - vk * vk) / den : Infinity; rows.push([vh, vk, vm, ph, b, w, den, ds]); Sd += ds;
    }
    return { tp, Sp, Sd, St: Sp + Sd, bt0, rows };
  }
  function vdop(c, S) {
    if (!(brake(c, 5).St <= S)) return 0; let lo = 5, hi = 160;
    for (let n = 0; n < 40; n++) { const m = (lo + hi) / 2; if (brake(c, m).St <= S) lo = m; else hi = m; } return lo;
  }

  /* ---- 3D: налуу зам, пикет, тоормослох цэг, S_п/S_д зурвас, нормын тэмдэг, бүдүүвч галт тэрэг, v(s) самбар ---- */
  const SC = new T.Group(); X.g.add(SC); const YR = 0.07;
  const add = (m, x, y, z) => { m.position.set(x, y, z); SC.add(m); return m; };
  add(X.box(18, 1.6, 1.3, "#8d7f6a", { r: 0.95 }), 0, -1.6, 0);
  const bal = add(X.box(18, 0.03, 0.55, "#8b857a", { r: 0.95 }), 0, 0, 0); X.tag(bal, "Туршилтын хэсэг: уруу/өгсүүр i (налууг 5 дахин томруулж харуулсан)");
  for (const z of [-0.07, 0.07]) add(X.box(18, 0.025, 0.018, "#a1a1aa", { m: 0.85, r: 0.3 }), 0, 0.045, z);
  const nSl = low ? 70 : 130, slI = imesh(X, boxG(0.035, 0.015, 0.24), own(X, "#5b4636", { r: 0.9 }), nSl, SC);
  for (let j = 0; j < nSl; j++) put(slI, j, -9 + (j + 0.5) * 18 / nSl, 0.03, 0); U(slI);
  const NP = 21, pk = imesh(X, boxG(0.05, 0.4, 0.05), own(X, "#f1f5f9", { r: 0.5 }), NP, SC); X.tag(pk, "Пикетийн багана — тоормослох цэгээс 100 м тутам");
  const pkT = Array.from({ length: 11 }, (_, j) => { const t = X.text(`${j * 200} м`, { w: 0.46, size: 44, color: "#0f172a", bg: "#f8fafc" }); SC.add(t); return t; });
  const stM = (hex) => { const m = X.box(14, 0.012, 0.12, "#ffffff", { r: 0.6 }); m.material = own(X, hex, { r: 0.6, e: hex, ei: 0.25 }); m.geometry.translate(7, 0, 0); return add(m, 0, 0.032, 0.34); };
  const stP = stM("#facc15"), stD = stM("#ef4444");
  X.tag(stP, "S_п — бэлтгэлийн зам: тоормосны шугам хоослогдож, цилиндр дүүрэх хооронд тоормосгүй явсан зам"); X.tag(stD, "S_д — бодит тоормосны зам");
  const signB = (bg) => {
    const g = new T.Group(), b = board(X, 0.66, 0.38, 256, { bg }); b.mesh.position.y = 0.74; g.add(b.mesh);
    const p = X.box(0.035, 0.55, 0.035, "#e2e8f0"); g.add(p); g.position.z = 0.6; SC.add(g); return { g, b };
  };
  const sgT = signB("#f8fafc"), sgN = signB("#fef2f2");
  sgT.b.draw((c, W, H) => { txt(c, "ТООРМОС", W / 2, H * 0.36, { f: F(42, 800), a: "center", c: "#b91c1c" }); txt(c, "эхлэх цэг", W / 2, H * 0.74, { f: F(32, 700), a: "center" }); });
  X.tag(sgT.b.mesh, "Тоормослох цэг (s = 0): жолоочийн кранаар бүрэн албаны тоормослолт хийх мөч");
  X.tag(sgN.b.mesh, "Нормын тоормосны зам S_н (сургалтын утга)");
  const flagC = add(X.cyl(0, 0.08, 0.26, "#dc2626"), 0, 0.03, -0.36), flagM = add(X.cyl(0, 0.08, 0.26, "#16a34a"), 0, 0.03, -0.36); flagM.visible = false;
  X.tag(flagC, "Тооцоот зогсох цэг S_т (интервалын арга)"); X.tag(flagM, "Сорилоор хэмжсэн зогсох цэг");
  const trI = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.6, m: 0.15 }), NV + 2, SC, "#ffffff");
  X.tag(trI, "Галт тэрэг (бүдүүвч; толгойн байрлал масштабтай)");
  const COL = { loco: X.col("#166534") }; TK.forEach((k) => { COL[k] = X.col(TRS[k].col); });
  const anH = new T.Object3D(); SC.add(anH);
  const lH = X.label("", anH), lN = X.label("", sgN.g), lS = X.label("", flagC);
  const BD = standB(X, 13, 3.0, 1.2, 2048); BD.g.position.set(0.4, 0, -1.6); X.g.add(BD.g);
  X.tag(BD.b.mesh, "v(s): тооцоот (улаан) ба сорилын (цэнхэр) хурд-замын муруй — хэвтээ тэнхлэг нь зам дээрх байрлалтай давхцана");
  const g10 = gate(10), g6 = gate(6);
  const xOf = (s) => X0 + s * KSc;

  function placeTrain(c, s) {
    const xh = xOf(s), wc = COL[c.tk]; let x = xh;
    for (let j = 0; j < NV + 2; j++) {
      const loco = j < 2, l = loco ? 0.5 : 0.4, xc = x - l / 2; x -= l;
      if (j - 2 >= c.n || xc < -8.8) { hide(trI, j); continue; }
      put(trI, j, xc, YR, 0, l * 0.94, loco ? 0.32 : 0.27, 0.24); trI.setColorAt(j, loco ? COL.loco : wc);
    }
    U(trI); anH.position.set(xh - 0.25, 0.72, 0);
  }
  function layout() {
    const c = C(), b = brake(c, c.v0), sn = Sn(c), okB = Number.isFinite(b.St);
    KSc = XL / Math.max(sn * 1.12, okB ? Math.min(b.St, 4000) * 1.06 : sn * 1.5, 400);
    SC.rotation.z = Math.atan(c.i * EXG / 1000); SC.position.y = 9 * Math.abs(c.i * EXG / 1000);
    for (let j = 0; j < NP; j++) { const x = xOf(j * 100); if (x > 8.7) hide(pk, j); else put(pk, j, x, 0, 0.46); } U(pk);
    pkT.forEach((t, j) => { const x = xOf(j * 200); t.visible = x <= 8.4; t.position.set(x, 0.52, 0.46); });
    const sp = b.Sp * KSc, sdl = okB ? Math.min(b.Sd, 6000) * KSc : 20;
    stP.position.x = X0; stP.scale.x = Math.max(1e-3, sp / 14); stD.position.x = X0 + sp; stD.scale.x = Math.max(1e-3, Math.min(sdl, 9 - X0 - sp) / 14);
    sgT.g.position.x = X0; sgN.g.position.x = xOf(sn); flagC.position.x = okB ? Math.min(xOf(b.St), 8.8) : 8.8;
    sgN.b.draw((cc, W, H) => { cc.strokeStyle = "#dc2626"; cc.lineWidth = 10; cc.strokeRect(5, 5, W - 10, H - 10); txt(cc, `S_н ${sn} м`, W / 2, H / 2, { f: F(46, 800), a: "center", c: "#991b1b" }); });
    lN.set(`Норм S_н = ${sn} м`); lS.set(okB ? `S_т = ${nf(b.St, 0)} м` : "S_т = ∞ (зогсохгүй)");
    if (!R.on) placeTrain(c, R.v0 ? R.s : -Math.max(40, c.v0 * 0.7));
    if (!R.on && R.log.length) flagM.position.x = Math.min(xOf(R.s), 8.8); dirty = true;
  }
  function vCurve(c, b) { // тооцоот v(s): S_п хүртэл v₀, дараа нь интервал бүрд v² = v_н² − 4.17⁻¹(s − s_н)·(b_т + w_ox + i)
    const pts = [[0, c.v0], [b.Sp, c.v0]]; let s0 = b.Sp;
    for (const r of b.rows) {
      if (!Number.isFinite(r[7])) break;
      for (let k = 1; k <= 4; k++) { const v = r[0] - (r[0] - r[1]) * k / 4; pts.push([s0 + 4.17 * (r[0] * r[0] - v * v) / r[6], v]); }
      s0 += r[7];
    }
    return pts;
  }
  function drawBoard() {
    const c = C(), b = brake(c, c.v0), sn = Sn(c), vmx = Math.max(c.v0, R.v0 || 0, 20) * 1.15;
    BD.b.draw((g, W, H) => {
      const px = (s) => (xOf(s) - 0.4 + 6.5) / 13 * W, y0 = H - 30, y1 = 84, Yv = (v) => y0 - (y0 - y1) * clamp(v / vmx, 0, 1.05);
      txt(g, `v(s) · v₀ = ${c.v0} км/ц · i = ${nf(c.i, 1)} ‰ · ϑр = ${nf(c.th, 2)} · ${c.pad === "ci" ? "чугун" : "композит"} колодк · ${c.ax} тэнхлэг`, 24, 38, { f: F(40, 800), c: "#fde68a" });
      txt(g, "━ тооцоот", W - 250, 38, { f: F(36, 800), c: "#f87171", a: "right" }); txt(g, "━ сорил", W - 24, 38, { f: F(36, 800), c: "#60a5fa", a: "right" });
      for (let v = 0; v <= vmx; v += 20) { line2(g, [[0, Yv(v)], [W, Yv(v)]], "#1e293b", 2); txt(g, `${v} км/ц`, 10, Yv(v) - 18, { f: F(28, 700), c: "#94a3b8" }); }
      line2(g, [[px(0), y1], [px(0), y0]], "#e2e8f0", 3); line2(g, [[px(sn), y1], [px(sn), y0]], "#f87171", 5, [14, 10]);
      txt(g, `S_н ${sn} м`, Math.min(px(sn) + 10, W - 230), y1 + 18, { f: F(36, 800), c: "#fca5a5" });
      if (Number.isFinite(b.St)) {
        line2(g, vCurve(c, b).map(([s, v]) => [px(s), Yv(v)]), "#f87171", 6); line2(g, [[px(b.Sp), y1 + 40], [px(b.Sp), y0]], "#facc15", 3, [8, 8]);
        txt(g, `S_п ${nf(b.Sp, 0)} м`, px(b.Sp) + 10, y1 + 56, { f: F(32, 700), c: "#fde68a" });
        txt(g, `S_т ${nf(b.St, 0)} м`, Math.min(px(b.St) + 10, W - 250), y0 - 24, { f: F(36, 800), c: "#fca5a5" });
      }
      if (R.log.length > 1) {
        line2(g, R.log.map(([s, v]) => [px(s), Yv(v)]), "#60a5fa", 6);
        if (!R.on) txt(g, `сорил ${nf(R.s, 0)} м`, Math.min(px(R.s) + 10, W - 280), y0 - 70, { f: F(36, 800), c: "#93c5fd" });
      }
    });
  }

  /* ---- тооцоо, сорил, шалгалт ---- */
  function rowOf(c, v0, Sm) {
    const b = brake(c, v0);
    X.row([v0, c.i, cell(c.th, 2), cell(b.tp, 1), cell(b.Sp, 0), cell(b.Sd, 0), cell(b.St, 0), Sm == null ? "—" : Sm < 0 ? "зогссонгүй" : cell(Sm, 0), Sn(c)]); return b;
  }
  function doCalc() {
    const c = C(), b = rowOf(c, c.v0, null);
    calc = { v0: c.v0, i: c.i, th: r3(c.th), tp: r1(b.tp), Sp: r1(b.Sp),
      rows: b.rows.map((r) => [r1(r[0]), r1(r[1]), r3(r[3]), r1(r[4]), r3(r[5]), r3(r[6]), Number.isFinite(r[7]) ? r1(r[7]) : -1]) };
    X.step(0); drawUI();
    if (Number.isFinite(b.St)) X.note(`S_т = S_п + S_д = ${nf(b.Sp, 0)} + ${nf(b.Sd, 0)} = ${nf(b.St, 0)} м (t_п = ${nf(b.tp, 1)} с)`);
    else X.note("Тоормосны хүч уруугийн бүрдвэрээс бага — галт тэрэг зогсохгүй!", true);
  }
  function doSv() {
    const c = C(), vm = c.t.pas ? 140 : 100; for (let v = 30; v <= vm; v += 10) rowOf(c, v, null);
    svd = true; X.setParam("cv", "sv"); setChart(); X.step(1); X.note(`S(v₀) хүснэгт гарлаа: S_н = ${Sn(c)} м-ийн шугамтай огтлолцох цэгээс v_доп-ийг тогтооно`);
  }
  function startRun() {
    const c = C(), r = rng(sub(sd, 50 + nrun)), b = brake(c, c.v0); nrun++;
    Object.assign(R, { on: true, ph: 0, v: c.v0, s: -Math.max(40, c.v0 * 0.7), t: 0, tb: 0, kt: 0.9 + 0.25 * r(), kf: 0.93 + 0.14 * r(), v0: c.v0, tp: b.tp,
      Sc: Number.isFinite(b.St) ? r1(b.St) : -1, log: [] });
    flagM.visible = false; X.act("run", { n: "Зогсоох", on: true, icon: "stop" }); X.step(2); dirty = true;
  }
  function abort() { R.on = false; R.log = []; R.v0 = 0; X.act("run", { n: "Тоормосны сорил", on: false, icon: "play" }); layout(); X.note("Сорилыг зогсоосон — бүртгэгдээгүй"); }
  function finish(ok) {
    const c = C(), Sm = ok ? R.s : -1; R.on = false; X.act("run", { n: "Тоормосны сорил", on: false, icon: "play" });
    runs.push([R.v0, c.i, r3(c.th), TK.indexOf(c.tk), c.pad === "ci" ? 1 : 0, R.Sc, r1(Sm), Sn(c)]); if (runs.length > 30) runs.shift();
    rowOf(c, R.v0, Sm); flagM.visible = ok; flagM.position.x = Math.min(xOf(R.s), 8.8); setChart(); dirty = true;
    if (!ok) { X.note("Галт тэрэг зогсож чадсангүй — тоормосны хүч хүрэлцэхгүй!", true); return; }
    const dv = R.Sc > 0 ? ` (зөрүү ${nf((R.s - R.Sc) / R.Sc * 100, 1)} %)` : "";
    X.note(`Сорил: ${nf(R.s, 0)} м-т зогслоо, тооцоо ${R.Sc > 0 ? nf(R.Sc, 0) : "∞"} м${dv}`, R.s > Sn(c));
  }
  function step(c, h) {
    let f = 0; if (R.ph === 1) f = clamp((R.t - R.tb - 0.35 * R.tp * R.kt) / (1.3 * R.tp * R.kt), 0, 1);
    const t0 = R.t; R.t += h;
    if (R.ph === 0) { R.s += R.v / 3.6 * h; if (R.s >= 0) { R.ph = 1; R.tb = R.t; R.log.push([r1(R.s), r1(R.v)]); } return; }
    const den = f * 1000 * c.th * phiK(R.v, c.pad) * R.kf + wox(c, R.v) + c.i; R.v = Math.max(0, R.v - den / 30 * h); R.s += R.v / 3.6 * h;
    if (Math.floor(t0) !== Math.floor(R.t) && R.log.length < 400) R.log.push([r1(R.s), r1(R.v)]);
    if (R.v <= 0) { R.log.push([r1(R.s), 0]); finish(true); } else if (R.t - R.tb > 600 || R.s > 6000) finish(false);
  }
  function check() {
    const c = C(), u = parseFloat(String(ans).replace(",", ".")), vd = vdop(c, Sn(c));
    if (!Number.isFinite(u)) { X.note("Зөвшөөрөгдөх хурдаа км/ц-аар оруулна уу", true); return; }
    const ok = Math.abs(u - vd) <= 3 || (u <= vd && u === Math.floor(vd / 5) * 5);
    chk = { u: r1(u), e: r1(vd), ok, i: c.i, sn: Sn(c), th: r3(c.th) }; drawUI(); X.step(3);
    X.note(ok ? `✓ Зөв: v_доп = ${nf(vd, 1)} км/ц` : `✗ Тооцоот v_доп = ${nf(vd, 1)} км/ц`, !ok);
  }
  function drawUI() {
    const c = C(), sn = Sn(c), td = (a) => a.map((x) => `<td>${x}</td>`).join("");
    const rows = calc ? calc.rows.map((r) => `<tr>${td([`${nf(r[0], 0)}→${nf(r[1], 0)}`, nf(r[2], 3), nf(r[3], 1), nf(r[4], 2), nf(r[5], 1), r[6] < 0 ? "∞" : nf(r[6], 0)])}</tr>`).join("") : "";
    const res = chk ? `<div style="margin-top:6px">${chk.ok ? "✓" : "✗"} Таны v<sub>доп</sub> = ${nf(chk.u, 1)}, тооцоот ${nf(chk.e, 1)} км/ц ` +
      `(i = ${nf(chk.i, 1)} ‰, S<sub>н</sub> = ${chk.sn} м, ϑ<sub>р</sub> = ${nf(chk.th, 2)})</div>` : "";
    const tab = calc ? `<div style="font-weight:800;margin:10px 0 2px">Интервалын тооцоо — v₀ = ${calc.v0} км/ц, i = ${nf(calc.i, 1)} ‰, ϑ<sub>р</sub> = ${nf(calc.th, 2)}: ` +
      `t<sub>п</sub> = ${nf(calc.tp, 1)} с, S<sub>п</sub> = ${nf(calc.Sp, 0)} м</div><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px">` +
      `<tr style="color:#64748b">${td(["v, км/ц", "φ<sub>кр</sub>", "b<sub>т</sub>", "w<sub>ox</sub>", "b<sub>т</sub>+w<sub>ox</sub>+i", "ΔS, м"])}</tr>${rows}</table></div>` : "";
    const box = X.ui(`<div style="font-size:12.5px;line-height:1.4"><b>Даалгавар:</b> одоогийн галт тэрэг i = ${nf(c.i, 1)} ‰-д S<sub>н</sub> = ${sn} м-т зогсох ` +
      `<b>зөвшөөрөгдөх хурд v<sub>доп</sub></b>-ийг S(v₀) муруйгаас тогтоож оруул (5 км/ц-аар доош бөөрөнхийлж болно).` +
      `<label style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:6px"><span>v<sub>доп</sub> =</span>` +
      `<input type="number" inputmode="decimal" step="1" min="0" max="160" data-h="vd" value="${esc(ans)}" aria-label="Зөвшөөрөгдөх хурд, км/ц" ` +
      `style="font:inherit;padding:6px 8px;min-height:36px;width:7em;border:1px solid #cbd5e1;border-radius:8px"><span>км/ц</span>` +
      `<button type="button" class="lab-btn" data-act="ans"><span>Шалгах</span></button></label>${res}${tab}</div>`);
    box.oninput = (e) => { const t = e.target; if (t && t.dataset && t.dataset.h === "vd") { ans = String(t.value).slice(0, 8); X.sync(); } };
  }
  function setChart() {
    const c = C(), sn = Sn(c), vd = vdop(c, sn);
    if (oneOf(P.cv, ["sv", "vi"], "sv") === "vi") {
      const ths = [Math.max(0.2, c.th - 0.05), c.th, Math.min(0.8, c.th + 0.05)];
      X.chartCfg({ x: "Замын налуу i, ‰ (уруу −)", y: "v_доп, км/ц", type: "both", xr: [-12, 0], yr: [0, c.t.pas ? 160 : 120], lines: [{ x: c.i, n: "одоо", c: "#64748b" }],
        series: ths.map((th, j) => ({ n: `ϑр ${nf(th, 2)}`, c: ["#94a3b8", "#dc2626", "#2563eb"][j] })) });
      ths.forEach((th, j) => { const a = []; for (let i = 0; i >= -12; i -= 1) a.push([i, r1(vdop(Object.assign({}, c, { th, i }), snOf(i)))]); X.plotSet(j, a); });
      return;
    }
    const a = [], b = [], vm = c.t.pas ? 140 : 110;
    for (let v = 20; v <= vm; v += 5) { const r = brake(c, v); if (Number.isFinite(r.St)) { a.push([v, r1(Math.min(r.St, 4000))]); b.push([v, r1(r.Sp)]); } }
    X.chartCfg({ x: "v₀, км/ц", y: "S, м", type: "both", xr: [20, vm], yr: [0, Math.max(sn * 1.6, 600)],
      lines: [{ y: sn, n: `S_н ${sn} м`, c: "#dc2626" }].concat(vd > 5 ? [{ x: r1(vd), n: "v_доп", c: "#7c3aed" }] : []),
      series: [{ n: "S_т тооц.", c: "#dc2626" }, { n: "S_п", c: "#f59e0b" }, { n: "Сорил", c: "#2563eb" }] });
    const same = (r) => r[6] > 0 && r[1] === c.i && Math.abs(r[2] - r3(c.th)) < 1e-6 && r[3] === TK.indexOf(c.tk) && r[4] === (c.pad === "ci" ? 1 : 0);
    X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, runs.filter(same).map((r) => [r[0], r[6]]));
  }
  function summary() {
    const ok = (b) => b ? "✓" : "✗", good = runs.filter((r) => r[6] > 0), nv = new Set(good.map((r) => r[0])).size, c = C(), vd = vdop(c, Sn(c));
    const atV = !!chk && chk.ok && good.some((r) => r[0] <= chk.e + 0.5 && r[0] >= chk.e - 8 && r[6] <= r[7]);
    const p1 = calc ? 15 : 0, p2 = svd ? 15 : 0, p3 = good.length ? 10 : 0, p4 = nv >= 2 ? 10 : 0, p5 = chk && chk.ok ? 30 : 0, p6 = atV ? 20 : 0;
    const dl = good.slice(-4).map((r) => `v₀ = ${r[0]}: сорил ${nf(r[6], 0)} м / тооцоо ${r[5] > 0 ? nf(r[5], 0) : "∞"} м (${r[5] > 0 ? nf((r[6] - r[5]) / r[5] * 100, 1) : "—"} %)`).join("; ");
    X.result(`<b>Тоормосны зам — ${p1 + p2 + p3 + p4 + p5 + p6}/100</b><br>${ok(p1)} Интервалын тооцоо (S<sub>п</sub> + ΣΔS) — ${p1}/15 · ${ok(p2)} S(v₀) хүснэгт, график — ${p2}/15<br>` +
      `${ok(p3)} Тоормосны сорил — ${p3}/10 · ${ok(p4)} 2-оос доошгүй v₀-д — ${p4}/10${dl ? "<br>" + dl : ""}<br>` +
      `${ok(p5)} Зөвшөөрөгдөх хурд — ${p5}/30: ${chk ? `таны ${nf(chk.u, 1)}, тооцоот ${nf(chk.e, 1)} км/ц` : "шалгуулаагүй"} (одоогийн нөхцөлд v<sub>доп</sub> = ${nf(vd, 1)} км/ц)<br>` +
      `${ok(p6)} v<sub>доп</sub>-д ойр хурдаар сорьж нормын зайд зогссон — ${p6}/20<br>` +
      "Уруу эгц болох тусам t<sub>п</sub> уртасч, хуваарь (1000ϑ<sub>р</sub>φ<sub>кр</sub> + w<sub>ox</sub> + i) буурдаг тул зам уртасна; чугун колодкийн φ<sub>кр</sub> өндөр хурдад огцом буурдаг " +
      "тул композит колодк давуутай. Сорилын зам тооцооноос шугамын дүүргэлт, колодкийн төлөвөөс хамаарч хэдэн хувиар зөрнө.");
    X.step(4);
  }

  const I = {
    title: "Тоормосны зам S_т = S_п + S_д ба зөвшөөрөгдөх хурд",
    goal: "Галт тэрэгний <b>тоормосны замыг</b> бэлтгэлийн S<sub>п</sub> ба бодит S<sub>д</sub> хэсгээр интервалын аргаар (Δv = 10 км/ц) тооцоолж, колодкийн үрэлтийн " +
      "коэффициент φ<sub>кр</sub>-ийн хурдаас хамаарал (чугун ↔ композит), тооцоот тоормосны коэффициент ϑ<sub>р</sub>, уруугийн нөлөөг судлах; S<sub>т</sub>(v₀) муруйгаар " +
      "<b>нормын зайд зогсох зөвшөөрөгдөх хурд v<sub>доп</sub></b>-ийг тогтоож, 3D тоормосны сорилоор тооцоог шалгах.",
    kit: ["Галт тэрэг: 2ТЭ116 (276 т, 12 тэнхлэг) + ачаатай/хоосон хагас вагон эсвэл купе вагон",
      "Автомат тоормос: агаар хуваарилагч, жолоочийн кран; тоормосны шугамын даралт 0.50–0.52 МПа (сургалтын)",
      "Колодк: чугун φ<sub>кр</sub> = 0.27(v + 100)/(5v + 100), композит φ<sub>кр</sub> = 0.36(v + 150)/(2v + 150)",
      "Тооцоот тоормосны коэффициент ϑ<sub>р</sub> = ΣK<sub>р</sub>/(P + Q): 0.20…0.80",
      "Туршилтын хэсэг: уруу 0…−12 ‰ (өгсүүр +6 ‰ хүртэл), 100 м тутам пикет",
      "Нормын тоормосны зам: уруу ≤ 6 ‰ — 1000 м, &gt; 6 ‰ — 1200 м (сургалтын утга)"],
    theory: "<p><b>Тоормосны зам</b> S<sub>т</sub> = S<sub>п</sub> + S<sub>д</sub>. Бэлтгэлийн зам S<sub>п</sub> = v<sub>0</sub>·t<sub>п</sub>/3.6 — тоормосны шугам хоослогдож, цилиндр " +
      "дүүргэгдэх хугацаанд галт тэрэг тоормосгүй явсанд тооцно. t<sub>п</sub>: ачааны ≤ 200 тэнхлэгт 7 − 10i<sub>c</sub>/b<sub>т</sub>, 200–300: 10 − 15i<sub>c</sub>/b<sub>т</sub>, " +
      "&gt; 300: 12 − 18i<sub>c</sub>/b<sub>т</sub>; зорчигчийн 4 − 5i<sub>c</sub>/b<sub>т</sub> (b<sub>т</sub> — v<sub>0</sub>-д; уруу i<sub>c</sub> &lt; 0 тул t<sub>п</sub> уртасна).</p>" +
      "<p><b>Бодит тоормосны зам</b> — 10 км/ц-ийн интервалаар: <b>S<sub>д</sub> = Σ 4.17(v<sub>н</sub>² − v<sub>к</sub>²)/(1000ϑ<sub>р</sub>φ<sub>кр</sub> + w<sub>ox</sub> + i<sub>c</sub>)</b>; " +
      "φ<sub>кр</sub> ба w<sub>ox</sub>-ийг интервалын дундаж хурдад авна; w<sub>ox</sub> = (P·w<sub>x</sub> + Q·w″<sub>0</sub>)/(P + Q), Н/кН.</p>" +
      "<p><b>Зөвшөөрөгдөх хурд</b> v<sub>доп</sub> — S<sub>т</sub>(v<sub>0</sub>) = S<sub>н</sub> болох хурд (S(v₀) муруй нормын шугамыг огтлох цэг); замын хэсгийн хамгийн эгц уруугаар " +
      "тогтооно. Сорилын загварт тоормосны хүч шугамын дүүргэлтээр аажим өсөж (сааталт 0.35t<sub>п</sub>, өсөлт 1.3t<sub>п</sub>), колодкийн төлөв сорил бүрд хэдэн хувиар хэлбэлзэнэ. " +
      "Бүх норм — сургалтын.</p>",
    safety: "Тоормосны сорилыг хаалттай хэсэгт, хөдөлгөөний захиалгаар хийж, хэсгийн төгсгөлд хамгаалах зай үлдээнэ; сорилын өмнө тоормосны бүрэн шалгалт хийж, ϑ<sub>р</sub>-ийг " +
      "тоормосны гэрчилгээнээс авна; v<sub>доп</sub>-оос хэтэрсэн хурдаар уруудахыг хориглоно; уруудаа шугамыг цэнэглэх хугацааг харгалзан шаталсан тоормослолт хийнэ.",
    steps: ["Галт тэрэг, колодк, ϑ<sub>р</sub>, уруу i, v₀-г сонгож «Тоормосны замыг тооцох» — t<sub>п</sub>, S<sub>п</sub> ба интервал бүрийн ΔS",
      "«S(v₀) хүснэгт» — 30…100 км/ц-д S<sub>т</sub>-г тооцож нормын шугамтай харьцуул",
      "«Тоормосны сорил» — 3D-д галт тэрэг тоормослож зогсох замыг хэмжиж тооцоотой тулга (2-оос доошгүй v₀)",
      "v<sub>доп</sub>-ийг тогтоож оруулаад «Шалгах»; тэр хурдаар сорьж нормын зайд зогсохыг батал",
      "«Дүгнэлт» (v<sub>доп</sub>(i) номограммыг «График»-аас үз)"],
    params: [
      { k: "tr", n: "Галт тэрэг", opts: TK.map((k) => [k, TRS[k].n]), v: "fl" },
      { k: "n", n: "Вагоны тоо (зорчигчийн ≤ 24)", min: 5, max: 90, step: 1, v: 60 },
      { k: "pad", n: "Колодк", opts: [["co", "Композит"], ["ci", "Чугун"]], v: "co" },
      { k: "th", n: "Тооцоот тоормосны коэффициент ϑ_р", min: 0.2, max: 0.8, step: 0.01, v: 0.33 },
      { k: "i", n: "Замын налуу i (− уруу)", u: "‰", min: -12, max: 6, step: 0.5, v: -6 },
      { k: "v0", n: "Тоормослох үеийн хурд v₀", u: "км/ц", min: 20, max: 140, step: 5, v: 70 },
      { k: "Sn", n: "Нормын тоормосны зам", opts: [["auto", "Автомат: уруу ≤ 6 ‰ — 1000 м, > 6 ‰ — 1200 м"], ["1000", "1000 м"], ["1200", "1200 м"], ["1600", "1600 м"]], v: "auto" },
      { k: "kt", n: "Хугацааны хурдасгал", opts: [[1, "×1"], [5, "×5"], [20, "×20"]], v: 5 },
      { k: "cv", n: "График", opts: [["sv", "S_т(v₀) ба норм"], ["vi", "v_доп(i) — номограмм"]], v: "sv" },
    ],
    actions: [
      { k: "calc", n: "Тоормосны замыг тооцох", icon: "board" }, { k: "sv", n: "S(v₀) хүснэгт", icon: "rec" },
      { k: "run", n: "Тоормосны сорил", icon: "play", pri: true }, { k: "sum", n: "Дүгнэлт", icon: "check" },
    ],
    chart: { x: "v₀, км/ц", y: "S, м", type: "both", series: [{ n: "S_т тооц." }] },
    cols: ["v₀, км/ц", "i, ‰", "ϑ_р", "t_п, с", "S_п, м", "S_д, м", "S_т тооц., м", "S сорил, м", "S_н, м"],
    view: { pos: [0.2, 6.0, 15.0], target: [0.2, 1.4, -0.6] },
    reset() {
      sd = newSeed(); nrun = 0; runs = []; calc = null; svd = false; ans = ""; chk = null;
      Object.assign(R, { on: false, ph: 0, v: 0, s: 0, t: 0, tb: 0, kt: 1, kf: 1, v0: 0, tp: 7, Sc: 0, log: [] });
      flagM.visible = false; X.act("run", { n: "Тоормосны сорил", on: false, icon: "play" }); X.clearRows(); X.result(null); layout(); setChart(); drawUI();
    },
    onParam(k, v) {
      if (k === "tr") { const t = TRS[oneOf(v, TK, "fl")]; X.setParam("th", t.th); if (t.pas && +P.n > 24) X.setParam("n", 18); }
      if (k === "kt") return;
      layout(); setChart(); if (k !== "cv") drawUI();
    },
    onAction(k) {
      if (k === "calc") doCalc(); else if (k === "sv") doSv(); else if (k === "ans") check(); else if (k === "sum") summary();
      else if (k === "run") { if (R.on) abort(); else startRun(); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const c = C();
      if (R.on) { let h = dt * num(P.kt, 1, 20, 5); while (h > 1e-9 && R.on) { const st = Math.min(0.05, h); step(c, st); h -= st; } placeTrain(c, R.s); }
      if (g10(dt)) lH.set(R.on || R.log.length ? `v = ${nf(R.v, 1)} км/ц · s = ${nf(R.s, 0)} м` : `v₀ = ${c.v0} км/ц`);
      if (g6(dt) && (R.on || dirty)) { drawBoard(); dirty = false; }
    },
    read() {
      const c = C(), b = brake(c, c.v0), sn = Sn(c), fs = (v) => Number.isFinite(v) ? nf(v, 0) : "∞";
      return [["t_п (бэлтгэлийн хугацаа)", nf(b.tp, 1), "с"], ["S_п = v₀·t_п/3.6", nf(b.Sp, 0), "м"], ["S_д (интервалаар)", fs(b.Sd), "м"], ["S_т = S_п + S_д", fs(b.St), "м"],
        ["Норм S_н", String(sn), "м"], ["v_доп (S_т = S_н)", nf(vdop(c, sn), 1), "км/ц"], ["φ_кр(v₀) / b_т(v₀)", `${nf(phiK(c.v0, c.pad), 3)} / ${nf(b.bt0, 1)}`, "— / Н/кН"],
        ["Сорил: v / s", R.on || R.log.length ? `${nf(R.v, 1)} / ${nf(R.s, 0)}` : "—", "км/ц / м"]];
    },
    busy: () => R.on,
    snap: () => ({ sd, nrun, runs, calc, svd, ans, chk, R: { ...R } }),
    load(s) {
      if (!s || typeof s !== "object") return;
      sd = seedOf(s.sd); nrun = Math.round(num(s.nrun, 0, 1e5, 0)); svd = s.svd === true;
      runs = (Array.isArray(s.runs) ? s.runs : []).slice(-30).filter(Array.isArray).map((r) => [num(r[0], 0, 160, 0), num(r[1], -12, 6, 0), num(r[2], 0.2, 0.8, 0.33),
        Math.round(num(r[3], 0, 2, 0)), r[4] ? 1 : 0, num(r[5], -1, 1e5, -1), num(r[6], -1, 1e5, -1), num(r[7], 0, 2000, 1000)]);
      const a = String(s.ans ?? "").slice(0, 8); ans = /^\d{0,3}([.,]\d{0,2})?$/.test(a) ? a : "";
      const k = s.chk && typeof s.chk === "object" ? s.chk : null;
      chk = k ? { u: num(k.u, 0, 200, 0), e: num(k.e, 0, 200, 0), ok: k.ok === true, i: num(k.i, -12, 6, 0), sn: num(k.sn, 0, 2000, 1000), th: num(k.th, 0.2, 0.8, 0.33) } : null;
      const q = s.calc && typeof s.calc === "object" && Array.isArray(s.calc.rows) ? s.calc : null;
      calc = q ? { v0: num(q.v0, 0, 160, 0), i: num(q.i, -12, 6, 0), th: num(q.th, 0.2, 0.8, 0.33), tp: num(q.tp, 0, 100, 0), Sp: num(q.Sp, 0, 1e4, 0),
        rows: q.rows.slice(0, 20).filter(Array.isArray).map((r) => [0, 1, 2, 3, 4, 5, 6].map((j) => num(r[j], -1, 1e5, 0))) } : null;
      const r = s.R && typeof s.R === "object" ? s.R : {};
      Object.assign(R, { on: r.on === true, ph: r.ph === 1 ? 1 : 0, v: num(r.v, 0, 200, 0), s: num(r.s, -1000, 1e4, 0), t: num(r.t, 0, 1e5, 0), tb: num(r.tb, 0, 1e5, 0),
        kt: num(r.kt, 0.8, 1.3, 1), kf: num(r.kf, 0.8, 1.2, 1), v0: num(r.v0, 0, 160, 0), tp: num(r.tp, 1, 100, 7), Sc: num(r.Sc, -1, 1e5, 0),
        log: (Array.isArray(r.log) ? r.log : []).slice(-400).filter(Array.isArray).map((p) => [num(p[0], -1000, 1e4, 0), num(p[1], 0, 200, 0)]) });
      X.act("run", { n: R.on ? "Зогсоох" : "Тоормосны сорил", on: R.on, icon: R.on ? "stop" : "play" });
      const last = runs[runs.length - 1]; flagM.visible = !R.on && R.log.length > 0 && !!last && last[6] > 0;
      layout(); if (R.on) placeTrain(C(), R.s); setChart(); drawUI(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

L.sim("tdy", (X, mode, sub) => (M[mode] || M.trac)(X, sub));
})();
