/* surgalt.mn — лабораторийн хөдөлгүүр «drx»: галт тэрэгний жолоодлого, удирдлага 5–8 (ангилал «traindrive»); 1520 мм цариг, 2ТЭ116.
   Норм, тоон утга бүр — СУРГАЛТЫН УТГА (ПТР, тоормосны засвар үйлчилгээний дүрмийн зарчмаар; албан ёсны тоо биш).
   cons — бүрэлдэхүүн угсрах: паркийн вагонуудаас (seed: төрөл, ачаа, жин, хүрэх өртөө, аюултай ачаа, нуугдмал гэмтэл) даалгаврын дагуу
          сонгож дараалуулах, СА-3-аар холбох, хоолой ба төгсгөлийн кран, агаар хуваарилагчийн горимыг тэнхлэгийн ачааллаар, θ = ΣK/ΣQ,
          жин/урт/тэнхлэгийн шалгалт, аюултай ачааны тусгаарлалт, бүрэн тоормосны сорил (цэнэглэх → нягт → тоормослох → суллах)
   trk  — замын нөхцөл: seed-тэй 15–25 км профайл (өгсүүр, уруу, муруй), 2ТЭ116 + Q т; хянагч, кран №395-ын шатлал, туслах тоормос, элс;
          хүрээ: өгсүүрийн өмнө хурд авах, уруу замд зохицуулах тоормослолт (нөөц савны цэнэг шавхагдах), муруйн хурдны хязгаар (бүх
          бүрэлдэхүүнээр), өгсүүрт суух; жишиг жолоочтой (автомат) харьцуулсан хугацаа, түлш; 3D — эргэлдэх профайлын диорам
   wx   — цаг агаар: хуурай, бороо, манан, цас (хунгар), хүйтэн −40 °C, навч/тос — барьцалдалт ψ, дохио харагдах зай, тоормосны бэлтгэл
          хугацаа, шугамын нягт; S_т = S_р + S_п + S_д ≤ харагдах + блок → аюулгүй хурд; хэрэглэгч хурд сонгож туршина (3D бөөмс, манан)
   emg  — онцгой нөхцөл: seed-ээр 6–7 сценари (шугам тасрах, гал, гарам дээр саад, буксын халалт, хориглосон дохио өнгөрөх, тоормос
          сулрах уруу, туслах өвдөх); хугацаатай хариу үйлдлийн дараалал, буруу шийдвэрийн үр дагавар 3D-д
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; бүрэлдэхүүнийг масштабтай диорамаар. Кадр бүрд геометр, материал,
   канвас үүсгэхгүй; давтагдах биет — InstancedMesh; санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap/load-д хадгална); канвас ≤ 10 Гц. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, GW = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const int = (v, a, b, d) => Math.round(num(v, a, b, d));
const oneOf = (v, list, d) => list.includes(v) ? v : d;
const arr = (v, n) => Array.isArray(v) ? v.slice(0, n) : [];
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return (v < 0 ? "−" : "") + a.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const grp = (v) => Number.isFinite(v) ? (v < 0 ? "−" : "") + String(Math.round(Math.abs(v))).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const smooth = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const isLow = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.i = (a, b) => a + Math.floor(f() * (b - a + 1));
  return f;
}
let SEQ = 0;
const newSeed = () => (((Date.now() & 0x7fffffff) ^ Math.imul(++SEQ, 0x9E3779B1)) >>> 0) || 1;
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
const ok = (b) => b ? "✓" : "✗";
const okc = (b) => b ? "#4ade80" : "#f87171";

/* ---------- 2D канвас ---------- */
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function line(c, x1, y1, x2, y2, col, w = 2, dash) { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]); }

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null;
const _e = T ? new T.Euler() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
function imesh(X, geo, mt, n, parent, col) {
  const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m);
  for (let i = 0; i < Math.max(1, n); i++) hide(m, i);
  if (col) { const c = X.col(col); for (let i = 0; i < Math.max(1, n); i++) m.setColorAt(i, c); }
  return m;
}
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function put3(im, i, x, y, z, sx, sy, sz, rx, ry, rz) { _e.set(rx, ry, rz, "YZX"); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
const gB = (w, h, d, x, y, z) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
const gCx = (r, l, x, y, z, seg = 14) => { const g = new T.CylinderGeometry(r, r, l, seg); g.rotateZ(Math.PI / 2); g.translate(x, y, z); return g; };
const gCz = (r, l, x, y, z, seg = 14) => { const g = new T.CylinderGeometry(r, r, l, seg); g.rotateX(Math.PI / 2); g.translate(x, y, z); return g; };
const gCy = (r, h, x, y, z, seg = 12) => { const g = new T.CylinderGeometry(r, r, h, seg); g.translate(x, y + h / 2, z); return g; };
function mergeG(gs) {
  let nv = 0, ni = 0; for (const g of gs) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni); let ov = 0, oi = 0;
  for (const g of gs) {
    const n = g.attributes.position.count; pos.set(g.attributes.position.array, ov * 3); nor.set(g.attributes.normal.array, ov * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, ov * 2);
    if (g.index) { const a = g.index.array; for (let k = 0; k < a.length; k++) idx[oi + k] = a[k] + ov; oi += a.length; } else { for (let k = 0; k < n; k++) idx[oi + k] = ov + k; oi += n; }
    ov += n; g.dispose();
  }
  const m = new T.BufferGeometry(); m.setAttribute("position", new T.BufferAttribute(pos, 3)); m.setAttribute("normal", new T.BufferAttribute(nor, 3));
  m.setAttribute("uv", new T.BufferAttribute(uv, 2)); m.setIndex(new T.BufferAttribute(idx, 1)); m.computeBoundingSphere(); m.userData.keep = true; return m;
}
// хуваалцсан (keep) геометр, shared материалыг устгахгүйгээр объектыг салгана
function kill(o) { if (!o) return; o.parent?.remove(o); o.traverse((m) => { if (m.geometry && !m.geometry.userData.keep) m.geometry.dispose();
  for (const mm of [].concat(m.material || [])) if (!mm.userData?.shared && !mm.userData?.keep) { mm.map?.dispose?.(); mm.dispose?.(); } }); }
// манометр (1 зүүтэй): {g, set(v)}
function gauge(X, o = {}) {
  const r = o.r || 0.3, lo = o.min ?? 0, hi = o.max ?? 10, st = o.step || (hi - lo) / 5, g = new T.Group();
  const body = X.cyl(r, r, 0.12, o.body || "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const [cv, c] = canvas(256, 256); c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const ang = (v) => (-135 + 270 * (v - lo) / (hi - lo)) * Math.PI / 180;
  if (o.red != null) { c.strokeStyle = "#ef4444"; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 108, ang(o.red) - Math.PI / 2, ang(hi) - Math.PI / 2); c.stroke(); }
  for (let v = lo; v <= hi + 1e-9; v += st / 5) { const a = ang(v), maj = Math.abs((v - lo) / st - Math.round((v - lo) / st)) < 1e-6, l = maj ? 20 : 10; c.strokeStyle = "#111827";
    c.lineWidth = maj ? 3 : 1.4; c.beginPath(); c.moveTo(Math.sin(a) * 116, -Math.cos(a) * 116); c.lineTo(Math.sin(a) * (116 - l), -Math.cos(a) * (116 - l)); c.stroke(); }
  c.font = F(22, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = lo; v <= hi + 1e-9; v += st) { const a = ang(v); c.fillText(String(+v.toFixed(2)), Math.sin(a) * 80, -Math.cos(a) * 80); }
  c.font = F(19, 800); c.fillStyle = "#334155"; c.fillText(o.unit || "бар", 0, 46); if (o.title) { c.font = F(17, 700); c.fillText(o.title, 0, 72); }
  const face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.063; g.add(face);
  const ng = new T.BoxGeometry(0.02, r * 0.8, 0.006); ng.translate(0, r * 0.3, 0); const n1 = new T.Mesh(ng, X.mat(o.c1 || "#dc2626", { r: 0.4 })); n1.position.z = 0.072; g.add(n1);
  return { g, set(v) { n1.rotation.z = -ang(clamp(fin(v, lo), lo - 0.02 * (hi - lo), hi * 1.04)); } };
}
// бөөмсийн систем (ShaderMaterial, GLSL ES 1.0): нэг draw call, бөөм бүр өөрийн өнгө, тунгалаг, хэмжээтэй
function ptsys(X, n, o = {}) {
  const geo = new T.BufferGeometry(), pos = new Float32Array(n * 3), pc = new Float32Array(n * 3), al = new Float32Array(n), sz = new Float32Array(n);
  geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("pcol", new T.BufferAttribute(pc, 3)); geo.setAttribute("alpha", new T.BufferAttribute(al, 1));
    geo.setAttribute("psize", new T.BufferAttribute(sz, 1));
  const m = new T.ShaderMaterial({ uniforms: { uS: { value: o.scale || 700 } }, transparent: true, depthWrite: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending,
    vertexShader: "attribute vec3 pcol; attribute float alpha; attribute float psize; uniform float uS; varying vec3 vC; varying float vA; " +
      "void main(){ vC = pcol; vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(psize * uS / max(0.2, -mv.z), 1.0, 96.0); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying vec3 vC; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; gl_FragColor = vec4(vC, vA * (1.0 - r)); }" });
  const p = new T.Points(geo, m); p.frustumCulled = false; p.renderOrder = 6; (o.parent || X.g).add(p);
  return { p, pos, pc, al, sz, n, upd() { for (const k of ["position", "pcol", "alpha", "psize"]) geo.attributes[k].needsUpdate = true; } };
}
const hex3 = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
// хөлтэй дэлгэц: {g, scr}
function stand(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.set(s * w * 0.38, 0, -0.06); g.add(leg); });
  return { g, scr };
}
// төмөр зам (диорам): seg(x1,z1,x2,z2) хэрчмүүд → зам төмөр + балласт (merged), дэр мод (InstancedMesh)
function railKit(X, o = {}) {
  const ga = o.ga ?? 0.14, sp = o.sp ?? 0.065, y0 = o.y ?? 0, rails = [], bal = [], sl = [], rh = o.rh ?? 0.016;
  return {
    seg(x1, z1, x2, z2) {
      const dx = x2 - x1, dz = z2 - z1, Ln = Math.hypot(dx, dz); if (Ln < 1e-4) return;
      const ry = Math.atan2(-dz, dx), nx = -dz / Ln, nz = dx / Ln, cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
      for (const s of [-1, 1]) { const g = new T.BoxGeometry(Ln + 0.01, rh, 0.012); g.rotateY(ry); g.translate(cx + nx * s * ga / 2, y0 + 0.026 + rh / 2, cz + nz * s * ga / 2); rails.push(g); }
      const b = new T.BoxGeometry(Ln + 0.04, 0.02, ga * 2.4); b.rotateY(ry); b.translate(cx, y0 + 0.01, cz); bal.push(b);
      const n = Math.max(1, Math.floor(Ln / sp)); for (let i = 0; i < n; i++) { const f = (i + 0.5) / n; sl.push([lerp(x1, x2, f), lerp(z1, z2, f), ry]); }
    },
    done() {
      const rm = new T.Mesh(mergeG(rails), X.mat(o.rail || "#a1a1aa", { m: 0.8, r: 0.35 })), bm = new T.Mesh(mergeG(bal), X.mat(o.bal || "#8b857a", { r: 0.95 }));
      bm.receiveShadow = true; X.g.add(rm, bm);
      const sm = new T.InstancedMesh(new T.BoxGeometry(0.026, 0.01, ga * 1.8), X.mat("#5b4636", { r: 0.9 }), Math.max(1, sl.length));
      sl.forEach(([x, z, ry], i) => put(sm, i, x, y0 + 0.02, z, 1, 1, 1, ry)); U(sm); X.g.add(sm);
      return { rm, bm, sm };
    } };
}

/* ======================= бүрэлдэхүүний 3D (метрээр барьж бүлгийг S-ээр масштаблана; x — урт, +x — урд) ======================= */
// Вагон (сургалтын): Lc — автосцепкийн тэнхлэг хоорондын урт, Lb — их биеийн урт, bc — тэрэгний төвийн зай/2, tare — өөрийн жин, cap — даац
const WG = {
  gon: { n: "Хагас вагон 12-132", sh: "Хагас вагон", Lc: 13.92, Lb: 12.7, bc: 4.33, tare: 23, cap: 70, c: "#7c3f22", pre: "6" },
  box: { n: "Битүү вагон", sh: "Битүү", Lc: 14.73, Lb: 13.8, bc: 5.0, tare: 24, cap: 70, c: "#8a4b2a", pre: "2" },
  flat: { n: "Тавцант вагон (контейнер)", sh: "Тавцант", Lc: 14.62, Lb: 13.4, bc: 4.9, tare: 21, cap: 71, c: "#4b5563", pre: "4" },
  tank: { n: "Цистерн", sh: "Цистерн", Lc: 12.02, Lb: 11.0, bc: 3.9, tare: 24, cap: 67, c: "#27272a", pre: "7" },
};
const LOCO = { n: "2ТЭ116", P: 276, ax: 12, len: 36.3, sec: 18.15 };
function stockKit(X) {
  const cache = {}, M = {
    dark: X.mat("#24272c", { r: 0.7, m: 0.35 }), wheel: X.mat("#3b3f46", { m: 0.75, r: 0.35 }), glass: X.mat("#1e293b", { r: 0.15, m: 0.4 }),
    green: X.mat("#2f6b3a", { r: 0.5, m: 0.2 }), yel: X.mat("#e8b923", { r: 0.5 }), roof: X.mat("#4b5563", { r: 0.6, m: 0.3 }), red: X.mat("#b91c1c", { r: 0.5 }),
    coal: X.mat("#18181b", { r: 0.95 }), hoseM: X.mat("#111111", { r: 0.8 }), cOpen: X.mat("#16a34a", { r: 0.4, e: "#16a34a", ei: 0.35 }), cShut: X.mat("#dc2626", { r: 0.4, e: "#dc2626", ei: 0.35 }),
    lamp: X.mat("#fff7d6", { e: "#fff3b0", ei: 1.4 }),
  };
  // тэрэг (2 эсвэл 3 тэнхлэг) + автосцепка — dark жагсаалтад
  function bogies(dark, wheels, bc, nAx, base, r) {
    for (const bx of [-bc, bc]) {
      dark.push(gB(base * (nAx - 1) + 1.1, 0.36, 0.2, bx, r + 0.15, 0.84), gB(base * (nAx - 1) + 1.1, 0.36, 0.2, bx, r + 0.15, -0.84), gB(0.42, 0.3, 2.0, bx, r + 0.26, 0));
      for (let i = 0; i < nAx; i++) { const ax = bx + (i - (nAx - 1) / 2) * base; wheels.push(gCz(r, 0.13, ax, r, 0.77, 16), gCz(r, 0.13, ax, r, -0.77, 16), gCz(0.08, 1.6, ax, r, 0, 8)); }
    }
  }
  function couplers(dark, h) { for (const s of [-1, 1]) dark.push(gB(0.62, 0.2, 0.3, s * (h + 0.31), 1.06, 0), gB(0.22, 0.34, 0.46, s * (h + 0.58), 1.06, 0)); }
  function wagonGeo(kind) {
    if (cache[kind]) return cache[kind];
    const D = WG[kind], h = D.Lb / 2, dark = [], wh = [], body = [], load = [], ld2 = [];
    dark.push(gB(D.Lb, 0.32, 2.7, 0, 1.12, 0)); bogies(dark, wh, D.bc, 2, 1.85, 0.475); couplers(dark, h);
    if (kind === "gon") {
      for (const s of [-1, 1]) { body.push(gB(D.Lb, 2.06, 0.1, 0, 2.31, s * 1.5), gB(D.Lb, 0.12, 0.18, 0, 3.38, s * 1.52), gB(0.12, 2.06, 3.0, s * (h - 0.06), 2.31, 0));
        for (let i = 0; i <= 8; i++) body.push(gB(0.12, 2.0, 0.08, -h + 0.6 + i * (D.Lb - 1.2) / 8, 2.31, s * 1.57)); }
      body.push(gB(D.Lb, 0.1, 3.0, 0, 1.33, 0)); load.push(gB(D.Lb - 0.4, 1.6, 2.9, 0, 2.6, 0), gB(D.Lb - 1.6, 0.4, 2.2, 0, 3.55, 0), gB(D.Lb - 4, 0.3, 1.4, 0, 3.85, 0));
    } else if (kind === "box") {
      body.push(gB(D.Lb, 2.8, 3.1, 0, 2.68, 0), gB(D.Lb + 0.1, 0.16, 3.22, 0, 4.14, 0), gB(D.Lb, 0.14, 2.2, 0, 4.28, 0));
      for (const s of [-1, 1]) { dark.push(gB(3.8, 2.4, 0.05, 0, 2.55, s * 1.57)); for (let i = 0; i <= 10; i++) { const x = -h + 0.4 + i * (D.Lb - 0.8) / 10;
        if (Math.abs(x) > 2.1) body.push(gB(0.1, 2.7, 0.06, x, 2.68, s * 1.57)); } }
    } else if (kind === "flat") {
      body.push(gB(D.Lb, 0.3, 2.87, 0, 1.4, 0)); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) dark.push(gB(0.12, 0.35, 0.1, -h + 0.6 + i * (D.Lb - 1.2) / 6, 1.55, s * 1.42));
      load.push(gB(6.06, 2.59, 2.44, -3.25, 2.85, 0)); ld2.push(gB(6.06, 2.59, 2.44, 3.25, 2.85, 0));
    } else {
      body.push(gCx(1.5, D.Lb - 0.7, 0, 2.95, 0, 22), gCx(1.38, 0.35, h - 0.3, 2.95, 0, 22), gCx(1.38, 0.35, -h + 0.3, 2.95, 0, 22), gCy(0.5, 0.55, 0, 4.35, 0, 16));
      dark.push(gB(3.0, 0.06, 0.9, 0, 4.47, 0), gB(0.5, 1.2, 2.4, -h + 1.1, 1.7, 0), gB(0.5, 1.2, 2.4, h - 1.1, 1.7, 0));
    }
    const res = { dark: mergeG(dark), wh: mergeG(wh), body: mergeG(body), load: load.length ? mergeG(load) : null, ld2: ld2.length ? mergeG(ld2) : null };
    cache[kind] = res; return res;
  }
  function locoGeo() {
    if (cache.loco) return cache.loco;
    const L2 = LOCO.sec / 2, dark = [], wh = [], body = [], yel = [], gl = [], roof = [], red = [];
    dark.push(gB(17.4, 0.45, 3.0, 0, 1.3, 0), gB(5.6, 1.0, 2.6, -0.3, 0.95, 0)); bogies(dark, wh, 4.6, 3, 1.85, 0.525); couplers(dark, 8.7);
    body.push(gB(14.6, 3.15, 3.12, -1.45, 3.1, 0), gB(2.3, 3.45, 3.3, 7.45, 3.25, 0), gB(0.6, 2.2, 3.1, 8.75, 2.7, 0));
    gl.push(gB(0.1, 0.95, 2.7, 8.63, 4.25, 0)); for (const s of [-1, 1]) { gl.push(gB(1.15, 0.85, 0.06, 7.55, 4.1, s * 1.66)); for (let i = 0; i < 5; i++) dark.push(gB(1.7, 0.9, 0.04, -7.5 + i * 2.3, 3.6, s * 1.57)); }
    yel.push(gB(17.35, 0.28, 3.36, 0, 2.15, 0)); red.push(gB(0.12, 0.5, 3.0, 9.05, 1.35, 0));
    roof.push(gB(14.6, 0.2, 2.9, -1.45, 4.78, 0), gB(5.2, 0.32, 2.6, -5.2, 4.95, 0), gB(2.4, 0.2, 3.1, 7.45, 5.05, 0), gCy(0.35, 0.5, 1.2, 4.85, 0, 12));
    for (let i = 0; i < 6; i++) dark.push(gB(0.5, 0.06, 2.4, -7.3 + i * 0.85, 5.13, 0));
    const res = { dark: mergeG(dark), wh: mergeG(wh), body: mergeG(body), yel: mergeG(yel), gl: mergeG(gl), roof: mergeG(roof), red: mergeG(red), lampG: gCx(0.28, 0.12, 9.08, 4.75, 0, 16) };
    res.lampG.userData.keep = true; cache.loco = res; return res;
  }
  // хоолой (рукав) ба төгсгөлийн кран: дүүжлэгдсэн ↔ холбогдсон
  function hoseKit(g, s, h, zs = 1) {
    const pv = new T.Group(); pv.position.set(s * (h + 0.05), 0.92, 0.42 * zs); g.add(pv);
    const hm = new T.Mesh(cache.hoseG || (cache.hoseG = (() => { const q = gCy(0.06, 0.78, 0, -0.78, 0, 8); q.userData.keep = true; return q; })()), M.hoseM); pv.add(hm);
    const ck = new T.Mesh(cache.ckG || (cache.ckG = (() => { const q = gB(0.34, 0.07, 0.07, 0, 0, 0); q.userData.keep = true; return q; })()), M.cShut); ck.position.set(s * (h - 0.12), 0.98, 0.62 * zs); g.add(ck);
    return { pv, ck, set(conn, open) { pv.rotation.z = s * (conn ? 0.95 : 0.12); ck.rotation.y = open ? 0 : Math.PI / 2; ck.material = open ? M.cOpen : M.cShut; } };
  }
  const K = {
    M,
    // wagon(kind, {c, loaded}) → {g, L (м), hoseF, hoseR, load, ld2, plates:[]}; бүлэг S-ээр масштаблагдана
    wagon(kind, o = {}) {
      const D = WG[kind], G = wagonGeo(kind), g = new T.Group(), h = D.Lb / 2;
      g.add(new T.Mesh(G.dark, M.dark), new T.Mesh(G.wh, M.wheel), new T.Mesh(G.body, X.mat(o.c || D.c, { r: 0.6, m: 0.15 })));
      let load = null, ld2 = null;
      if (G.load) { load = new T.Mesh(G.load, kind === "gon" ? M.coal : X.mat(o.lc || "#1d4ed8", { r: 0.55 })); g.add(load); }
      if (G.ld2) { ld2 = new T.Mesh(G.ld2, X.mat(o.lc2 || "#b91c1c", { r: 0.55 })); g.add(ld2); }
      if (kind === "tank" && o.band) { const b = new T.Mesh(cache.bandG || (cache.bandG = (() => { const q = gCx(1.52, 0.5, 0, 2.95, 0, 22); q.userData.keep = true; return q; })()), M.red); g.add(b); }
      const W = { g, L: D.Lc, h, load, ld2, hoseF: hoseKit(g, 1, h), hoseR: hoseKit(g, -1, h) };
      W.hoseF.set(false, false); W.hoseR.set(false, false); return W;
    },
    // locoSec() → бүлэг (1 секц, бүхээг +x тийш)
    locoSec() {
      const G = locoGeo(), g = new T.Group(), lm = new T.Mesh(G.lampG, M.lamp);
      g.add(new T.Mesh(G.dark, M.dark), new T.Mesh(G.wh, M.wheel), new T.Mesh(G.body, M.green), new T.Mesh(G.yel, M.yel), new T.Mesh(G.gl, M.glass), new T.Mesh(G.roof, M.roof), new T.Mesh(G.red, M.red), lm);
      return { g, lamp: lm };
    },
    // loco2() → 2 секцтэй 2ТЭ116 (урд нь +x), {g, L, rear: hoseKit}
    loco2() {
      const g = new T.Group(), a = K.locoSec(), b = K.locoSec(); a.g.position.x = LOCO.sec / 2; b.g.position.x = -LOCO.sec / 2; b.g.rotation.y = Math.PI; g.add(a.g, b.g);
      const rear = hoseKit(g, -1, LOCO.sec - 0.4, -1); rear.set(false, false);
      return { g, L: LOCO.len, rear, lamps: [a.lamp, b.lamp] };
    },
  };
  // кэшийн (keep) геометрийг туршилт хаагдахад чөлөөлнө — X.g-д ороогүй (ашиглагдаагүй) төрлийнх ч
  K.free = () => { const fr = (v) => { if (v && v.isBufferGeometry) v.dispose(); else if (v && typeof v === "object" && !v.isObject3D && !v.isMaterial) Object.values(v).forEach((x) => x && x.isBufferGeometry && x.dispose()); };
    Object.values(cache).forEach(fr); };
  return K;
}
// аюултай ачааны тэмдэг (сургалтын): ромб + оранж хавтан — нэг удаа зурна
function hazTex(cls) {
  const [cv, c] = canvas(256, 160); c.fillStyle = "#ffffff"; c.fillRect(0, 0, 256, 160);
  c.save(); c.translate(70, 80); c.rotate(Math.PI / 4); c.fillStyle = cls === 2 ? "#16a34a" : "#dc2626"; c.fillRect(-44, -44, 88, 88); c.strokeStyle = "#111"; c.lineWidth = 3; c.strokeRect(-40, -40, 80, 80); c.restore();
  txt(c, String(cls), 70, 102, { f: F(40, 900), c: "#fff", a: "center" });
  c.fillStyle = "#f97316"; c.fillRect(132, 22, 116, 116); c.strokeStyle = "#111"; c.lineWidth = 5; c.strokeRect(132, 22, 116, 116); line(c, 132, 80, 248, 80, "#111", 4);
  txt(c, cls === 2 ? "23" : "33", 190, 52, { f: F(36, 900), a: "center" }); txt(c, cls === 2 ? "1978" : "1203", 190, 110, { f: F(34, 900), a: "center" });
  return ctex(cv);
}

/* ======================= галт тэрэгний хөдөлгөөний физик (ПТР-ийн зарчим, сургалтын утга) ======================= */
// 2ТЭ116: P — масс (т), Fkr/vr — тооцоот зүтгэх хүч ба хурд, Ftr — хөдлөх үеийн, Pd — дизелийн чадал (кВт), np — позиц, K — тооцоот шахалт (тс), ge — хувийн түлш
const TE = { P: 276, Fkr: 506, vr: 24.2, Ftr: 795, vmax: 100, Pd: 4500, np: 15, K: 132, ge: 0.205, gx: 32, aux: 150, eta: 0.8 };
const QW = 93, LW = 13.92, THR = 0.33; // ачаатай хагас вагон (т, м), галт тэрэгний тооцоот тоормосны коэффициент
function Fnotch(v, k) {
  if (k <= 0) return 0; const u = clamp(k / TE.np, 0, 1), pf = Math.pow(0.35 + 0.65 * u, 2.3), vv = Math.max(v, 0.5), Pk = TE.Fkr * TE.vr / 3.6 * pf;
  const Fh = Pk * 3.6 / vv * (1 - 0.0018 * Math.max(0, v - TE.vr)), Fi = TE.Ftr * (0.3 + 0.7 * u) * (1 - 0.006 * v);
  return Math.max(0, Math.min(Fh, Fi));
}
const wLoco = (v) => 1.9 + 0.01 * v + 0.0003 * v * v, wIdle = (v) => 2.4 + 0.011 * v + 0.00035 * v * v; // Н/кН
const wCar = (v, q0 = QW / 4) => 0.7 + (3 + 0.1 * v + 0.0025 * v * v) / q0;
const psiK = (v) => 0.118 + 5 / (27.5 + v); // зүтгэлтийн барьцалдалт (дизель, ПТР)
const phiK = (v) => 0.27 * (v + 100) / (5 * v + 100); // колодкийн тооцоот үрэлт (чугун)
// муруйн хурдны хязгаар (сургалтын): a_нп ≤ 0.3 м/с², гадна төмрийн өргөлт h = 60 мм → 5 км/ц-аар доош бүхэлчилнэ
const vCurve = (R) => Math.min(80, Math.floor(3.6 * Math.sqrt(R * (0.3 + GW * 60 / 1600)) / 5) * 5);

const M = {};

/* ======================= cons — галт тэрэгний бүрэлдэхүүн угсрах, тоормосны бүрэн сорил ======================= */
const STN = ["Дархан", "Сүхбаатар", "Зүүнхараа", "Эрдэнэт"], STC = ["#2563eb", "#16a34a", "#9333ea", "#ea580c"];
const MODES = ["Хоосон", "Дунд", "Ачаатай"], KAX = [3.5, 7.0, 8.5], PCM = [1.6, 3.2, 4.2]; // тс/тэнхлэг; ТЦ-ийн дээд даралт, бар (сургалтын)
const modeFor = (qa) => qa <= 6 ? 0 : qa <= 20 ? 1 : 2;
const HZN = { 2: "2-р анги — шахсан хий", 3: "3-р анги — шатамхай шингэн" };
const TH_MIN = 0.33, LEAK_MAX = 0.2, NMAX = 9;
M.cons = (X) => {
  const P = X.p, S = 0.09, K = stockKit(X), low = isLow();
  const XH = -7.85, ZF = 2.15, ZD = 0.75, A35 = 35 * Math.PI / 180, CA = Math.cos(A35), SA = Math.sin(A35);
  const XJ = (i) => -6.2 + i * 1.11; // салаа замын уулзвар (татах зам дээр)
  const parkPos = (i) => [XJ(i) - 1.05 * CA, ZD - 1.05 * SA];
  /* ---- 3D: суурь, зам ---- */
  X.add(X.box(16.4, 0.03, 7.0, "#a8a091", { r: 1 }), 0, -0.02, 0);
  const rk = railKit(X, { ga: 1.52 * S });
  rk.seg(-8.1, ZF, 8.1, ZF); rk.seg(-7.2, ZD, 6.5, ZD); rk.seg(6.5, ZD, 7.75, ZF);
  for (let i = 0; i < 12; i++) rk.seg(XJ(i), ZD, XJ(i) - 2.05 * CA, ZD - 2.05 * SA);
  const trk = rk.done(); X.tag(trk.bm, "Сургалтын парк: 12 салаа зам (вагон хүлээлгэх), татах зам, хөдлөх зам (бүрэлдэхүүн угсрах)");
  for (let i = 0; i < 12; i++) { const st = X.box(0.12, 0.08, 0.2, "#dc2626"); X.add(st, XJ(i) - 2.1 * CA, 0, ZD - 2.1 * SA, A35); }
  const lbF = X.text("Хөдлөх зам (бүрэлдэхүүн)", { w: 2.4, size: 44, color: "#f8fafc", bg: "#0f766e" }); lbF.rotation.x = -Math.PI / 2; X.add(lbF, 1.2, 0.03, ZF + 0.62); lbF.rotation.x = -Math.PI / 2;
  const lbP = X.text("Парк (вагонууд)", { w: 1.7, size: 44, color: "#f8fafc", bg: "#334155" }); lbP.rotation.x = -Math.PI / 2; X.add(lbP, -6.6, 0.03, ZD + 0.45); lbP.rotation.x = -Math.PI / 2;
  // илчит тэрэг
  const LC = K.loco2(); LC.g.scale.setScalar(S); LC.g.rotation.y = Math.PI; X.add(LC.g, XH + LOCO.len * S / 2, 0, ZF, Math.PI);
  X.tag(LC.g, "Илчит тэрэг 2ТЭ116 (2 секц, 276 т, 12 тэнхлэг): галт тэрэгний толгой. Арын төгсгөлийн кран — 1-р вагонтой холбоно");
  // самбар, манометр
  const brd = stand(X, 5.6, 2.55, 0.25, { px: 1024 }); X.add(brd.g, 4.2, 0, -2.55, -0.12); X.tag(brd.scr.mesh, "Даалгаврын хуудас (натурный лист) ба шалгалтын самбар");
  const gH = gauge(X, { r: 0.42, max: 10, step: 2, red: 8, title: "ТМ — толгой" }), gT = gauge(X, { r: 0.42, max: 10, step: 2, red: 8, title: "ТМ — сүүл" });
  const gp = X.box(1.0, 2.2, 0.1, "#334155"); X.add(gp, 0.6, 0, -2.6); X.add(gH.g, 0.6, 1.65, -2.5); X.add(gT.g, 0.6, 0.75, -2.5);
  X.tag(gp, "Тоормосны шугамын (ТМ) даралт: толгой (илчит тэрэг) ба сүүлийн вагон — бүрэн сорилын үед");
  // тоормосны заагч (вагон бүрийн дээр), осмотрщик
  const ind = imesh(X, new T.SphereGeometry(1, 12, 8), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), NMAX, null, "#94a3b8");
  X.tag(ind, "Тоормосны заагч: саарал — агааргүй, цэнхэр — цэнэглэгдсэн/суллагдсан, улаан — тоормослосон, шар — тоормослоогүй (гэмтэл!)");
  const insp = new T.Group(); insp.add(X.cyl(0.07, 0.08, 0.26, "#f97316")); const hd = X.sphere(0.06, "#f1c27d"); hd.position.y = 0.32; insp.add(hd); X.add(insp, 0, 0, ZF + 0.42); insp.visible = false;
  X.tag(insp, "Вагоны үзлэгч (осмотрщик): тоормос ажилласныг вагон бүрээр шалгана");
  const tex2 = hazTex(2), tex3 = hazTex(3), hzG = new T.PlaneGeometry(2.4, 1.5), hzM = { 2: new T.MeshBasicMaterial({ map: tex2, toneMapped: false }), 3: new T.MeshBasicMaterial({ map: tex3, toneMapped: false }) };
  hzG.userData.keep = true; hzM[2].userData.keep = hzM[3].userData.keep = true;
  /* ---- төлөв ---- */
  let seed = 1, W = [], WO = [], task = null, sel = [], ph = "plan", hose = false, ck = [], md = [], cut = [], mv = null, test = null, res = null, dirty = true;
  const lbl = [];
  const C = { cIdle: X.col("#94a3b8"), cChg: X.col("#3b82f6"), cBrk: X.col("#ef4444"), cBad: X.col("#facc15") };
  function gen() {
    const r = rng(seed), d = shuffle([0, 1, 2, 3], r), A = d[0], B = d[1], dst = [A, A, A, A, B, B, B, d[2], d[2], d[3], d[3], r() < 0.5 ? d[2] : d[3]];
    if (r() < 0.5) dst[3] = B; // 4+3 эсвэл 3+4
    const kinds = ["gon", "gon", "box", "flat", "gon", "box"], out = [];
    for (let i = 0; i < 12; i++) {
      let kind = kinds[r.i(0, kinds.length - 1)], hz = 0;
      const u = r(), net = u < 0.3 ? 0 : u < 0.62 ? Math.round(lerp(18, 48, r())) : WG[kind].cap - r.i(0, 3);
      out.push({ kind, net, hz, dst: dst[i] });
    }
    // аюултай ачаа: A бүлэгт 1 цистерн (3-р анги), B бүлэгт 1 цистерн (2/3), бусдад 1
    const ia = dst.findIndex((x) => x === A), ib = dst.findIndex((x) => x === B), io = dst.findIndex((x) => x !== A && x !== B);
    [[ia + 1, 3], [ib + 1, r() < 0.5 ? 2 : 3], [io, 3]].forEach(([i, cls]) => { out[i].kind = "tank"; out[i].hz = cls; out[i].net = WG.tank.cap - r.i(0, 4); });
    out.forEach((w) => { const D = WG[w.kind]; if (w.net > D.cap) w.net = D.cap; w.q = D.tare + w.net; w.qa = w.q / 4; w.num = D.pre + String(r.i(1000000, 9999999)); w.def = false; });
    const tgt = out.map((w, i) => i).filter((i) => out[i].dst === A || out[i].dst === B), cand = tgt.filter((i) => !out[i].hz);
    out[cand[r.i(0, cand.length - 1)]].def = true; // агаар хуваарилагч гэмтэлтэй (нуугдмал)
    const ord = shuffle(out.map((_, i) => i), r); W = ord.map((i) => out[i]); // паркт холино
    const Qt = W.filter((w) => w.dst === A || w.dst === B).reduce((a, w) => a + w.q, 0), Lt = LOCO.len + W.filter((w) => w.dst === A || w.dst === B).reduce((a, w) => a + WG[w.kind].Lc, 0);
    task = { A, B, Qn: Math.ceil((Qt + 40) / 50) * 50, Ln: Math.ceil((Lt + 8) / 5) * 5, ps: +(5.0 + r.i(0, 4) * 0.05).toFixed(2), leak: +(0.05 + r() * 0.09).toFixed(3) };
    md = W.map((w) => r() < 0.5 ? modeFor(w.qa) : (modeFor(w.qa) + r.i(1, 2)) % 3);
    cut = W.map(() => false);
  }
  function build() {
    WO.forEach((o) => kill(o.g)); WO = []; lbl.forEach((l) => l.show(false));
    W.forEach((w, i) => {
      const o = K.wagon(w.kind, { c: w.kind === "tank" && w.hz === 2 ? "#d4d4d8" : undefined, band: w.kind === "tank" && w.hz === 2, lc: i % 2 ? "#1d4ed8" : "#0f766e", lc2: i % 3 ? "#b91c1c" : "#a16207" });
      o.g.scale.setScalar(S); X.g.add(o.g);
      if (o.load) o.load.visible = w.net > 0; if (o.ld2) o.ld2.visible = w.net > 40;
      if (w.kind === "flat" && w.net > 0 && w.net <= 40 && o.load) o.load.position.x = 3.25;
      if (w.hz) for (const s of [-1, 1]) { const pl = new T.Mesh(hzG, hzM[w.hz]); pl.position.set(-3.2, w.kind === "tank" ? 2.95 : 2.8, s * (w.kind === "tank" ? 1.53 : 1.62));
        if (s < 0) pl.rotation.y = Math.PI; o.g.add(pl); }
      const pt = X.text(`${STN[w.dst]}\n${w.q} т`, { w: 3.6, size: 40, color: "#fff", bg: STC[w.dst] }); pt.position.set(2.6, w.kind === "flat" ? 1.95 : 3.0, 1.62); o.g.add(pt);
      const pt2 = pt.clone(); pt2.position.z = -1.62; pt2.rotation.y = Math.PI; o.g.add(pt2);
      const an = new T.Object3D(); an.position.y = 5.2; o.g.add(an);
      X.tag(o.g, "", () => pick(i)); o.i = i; WO.push(o);
      if (!lbl[i]) lbl[i] = X.label("", an); else lbl[i].obj = an;
    });
  }
  const wName = (i) => { const w = W[i]; return `№${w.num} · ${WG[w.kind].sh}${w.hz ? " ⚠" + w.hz : ""}`; };
  function tagOf(i) {
    const w = W[i], k = sel.indexOf(i);
    return `${wName(i)} — ${WG[w.kind].n}: брутто ${w.q} т (тара ${WG[w.kind].tare} + ачаа ${w.net} т), тэнхлэгт ${nf(w.qa, 1)} т, урт ${WG[w.kind].Lc} м; хүрэх: ${STN[w.dst]}` +
      `${w.hz ? "; аюултай ачаа " + HZN[w.hz] : ""}; агаар хуваарилагчийн горим: ${MODES[md[i]]}${cut[i] ? " (тоормос унтраасан)" : ""}${k >= 0 ? `; бүрэлдэхүүнд ${k + 1}-р байр` : ""}`;
  }
  // байрлал
  const slotX = () => { const xs = []; let x = XH + LOCO.len * S; for (const i of sel) { const Lw = WG[W[i].kind].Lc * S; xs.push(x + Lw / 2); x += Lw; } return xs; };
  function placePark(i) { const [x, z] = parkPos(i); const g = WO[i].g; g.position.set(x, 0, z); g.rotation.set(0, A35, 0); }
  function placeAll() {
    const xs = slotX();
    W.forEach((_, i) => { const k = sel.indexOf(i); if (ph !== "plan" && k >= 0 && !(mv && mv.k <= k)) { WO[i].g.position.set(xs[k], 0, ZF); WO[i].g.rotation.set(0, 0, 0); } else placePark(i); });
    hoses(); dirty = true;
  }
  function hoses() {
    const n = sel.length, con = ph === "asm" && hose;
    LC.rear.set(con && n > 0, n > 0 && ph === "asm" && ck[0]);
    W.forEach((_, i) => { const k = sel.indexOf(i), o = WO[i]; if (k < 0 || ph !== "asm") { o.hoseF.set(false, false); o.hoseR.set(false, false); return; }
      o.hoseR.set(con, ck[k]); o.hoseF.set(con && k < n - 1, ck[k + 1]); });
  }
  /* ---- шалгуур ---- */
  function calc() {
    const tr = sel.map((i) => W[i]), Q = tr.reduce((a, w) => a + w.q, 0), Lm = LOCO.len + tr.reduce((a, w) => a + WG[w.kind].Lc, 0), ax = LOCO.ax + tr.length * 4;
    const work = (k) => !cut[sel[k]] && !(W[sel[k]].def && test && test.done);
    const Kt = sel.reduce((a, i, k) => a + (cut[i] ? 0 : 4 * KAX[md[i]]), 0), Kw = sel.reduce((a, i, k) => a + (work(k) ? 4 * KAX[md[i]] : 0), 0);
    const th = Q > 0 ? Kt / Q : 0, thw = Q > 0 ? Kw / Q : 0;
    const grpOk = (() => { let seenB = false; for (const w of tr) { if (w.dst === task.B) seenB = true; else if (w.dst === task.A && seenB) return false; } return true; })();
    const setT = W.map((w, i) => i).filter((i) => W[i].dst === task.A || W[i].dst === task.B), miss = setT.filter((i) => !sel.includes(i)), extra = sel.filter((i) => !setT.includes(i));
    const selOk = !extra.length && (!miss.length || (miss.length === 1 && W[miss[0]].def));
    const hzErr = []; tr.forEach((w, k) => { if (!w.hz) return; if (k < 2) hzErr.push(`${k + 1}-р байр (илчит тэрэгт ойр)`); if (k === tr.length - 1) hzErr.push("сүүлийн вагон");
      if (k > 0 && tr[k - 1].hz && tr[k - 1].hz !== w.hz) hzErr.push(`${k}–${k + 1}: өөр ангийн аюултай ачаа зэрэгцсэн`); });
    const mdErr = sel.filter((i) => md[i] !== modeFor(W[i].qa));
    const last2 = tr.length >= 2 ? [tr.length - 1, tr.length - 2].every((k) => work(k)) : tr.length === 1 && work(0);
    return { n: tr.length, Q, Lm, ax, Kt, th, thw, grpOk, selOk, miss, extra, hzErr, mdErr, last2 };
  }
  function cocksOk() { const n = sel.length; if (!n) return false; for (let j = 0; j < n; j++) if (!ck[j]) return false; return !ck[n]; }
  /* ---- сонголт, угсралт ---- */
  function pick(i) {
    if (ph === "plan") return toggle(i);
    X.note(tagOf(i));
  }
  function toggle(i) {
    if (ph !== "plan" || !W[i]) return;
    const k = sel.indexOf(i);
    if (k >= 0) sel.splice(k, 1); else { if (sel.length >= NMAX) { X.note(`Сургалтын бүрэлдэхүүнд дээд тал нь ${NMAX} вагон`, true); return; } sel.push(i); }
    invalidate(); X.step(0); if (sel.length > 1) X.step(1); ui(); labels();
  }
  function invalidate() { test = null; res = null; dirty = true; }
  function assemble() {
    if (ph !== "plan") { X.note(ph === "move" ? "Угсралт явагдаж байна" : "Аль хэдийн угсарсан — өөрчлөх бол «Задлах»", true); return; }
    if (!sel.length) { X.note("Эхлээд паркаас вагон сонгоно уу (3D дээр дарж эсвэл жагсаалтаас)", true); return; }
    ph = "move"; hose = false; ck = sel.map(() => false).concat([false]); invalidate();
    const xs = slotX(); mv = { k: 0, t: 0, xs, pts: null, len: 0 }; startMove(); ui(); X.step(1);
  }
  function startMove() {
    const k = mv.k, i = sel[k]; if (i == null) { ph = "asm"; mv = null; placeAll(); X.note(`Угсарлаа: ${sel.length} вагон СА-3 автосцепкоор холбогдлоо. Одоо хоолой холбож, кранууд нээнэ`); X.step(2); ui(); return; }
    const [x0, z0] = parkPos(i), pts = [[x0, z0], [XJ(i), ZD], [6.5, ZD], [7.75, ZF], [mv.xs[k] + 0.05, ZF], [mv.xs[k], ZF]];
    let len = 0; for (let j = 1; j < pts.length; j++) len += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]);
    mv.pts = pts; mv.len = len; mv.t = 0;
  }
  function moveStep(dt) {
    if (!mv) return; const T0 = 0.5 + mv.len / 11; mv.t += dt; const u = smooth(Math.min(1, mv.t / T0)), d = u * mv.len, i = sel[mv.k], g = WO[i].g;
    let acc = 0, x = mv.pts[0][0], z = mv.pts[0][1], ry = A35;
    for (let j = 1; j < mv.pts.length; j++) { const a = mv.pts[j - 1], b = mv.pts[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d <= acc + l || j === mv.pts.length - 1) { const f = l > 0 ? clamp((d - acc) / l, 0, 1) : 1; x = lerp(a[0], b[0], f); z = lerp(a[1], b[1], f); let yaw = Math.atan2(-(b[1] - a[1]),
        b[0] - a[0]); if (Math.abs(yaw) > Math.PI / 2) yaw += yaw > 0 ? -Math.PI : Math.PI; ry = l > 1e-3 ? yaw : 0; break; }
      acc += l; }
    g.position.set(x, 0, z); g.rotation.set(0, ry, 0);
    if (mv.t >= T0) { g.position.set(mv.xs[mv.k], 0, ZF); g.rotation.set(0, 0, 0); mv.bump = 0.25; mv.k++; startMove(); }
    dirty = true;
  }
  function undo() {
    if (ph === "plan") { X.note("Бүрэлдэхүүн угсраагүй байна"); return; }
    ph = "plan"; mv = null; hose = false; ck = []; invalidate(); placeAll(); ui(); labels(); X.note("Бүрэлдэхүүнийг задлав — вагонууд паркдаа буцлаа");
  }
  function connect() {
    if (ph !== "asm") { X.note("Эхлээд вагонуудыг угсарна уу («Угсрах, холбох»)", true); return; }
    hose = true; for (let j = 0; j < sel.length; j++) ck[j] = true; invalidate(); hoses(); ui(); X.step(2);
    X.note("Тоормосны хоолой холбогдож, завсрын төгсгөлийн кранууд нээгдлээ. Сүүлийн вагоны арын кран хаалттай эсэхийг шалга");
  }
  /* ---- бүрэн тоормосны сорил: ТМ-ийн зангилааны загвар (0 — илчит тэрэг, 1..n — вагон) ---- */
  const PH = ["", "Цэнэглэх (кран II)", "Нягт шалгах (кран IV, 1 мин)", "Тоормослох (V → IV, ΔP = 0.65 бар)", "Барих (5 мин, үзлэг)", "Суллах (кран II)", "Дууссан"];
  function startTest() {
    if (ph !== "asm") { X.note("Эхлээд бүрэлдэхүүнийг угсарна уу", true); return; }
    if (!hose) { X.note("Тоормосны хоолой холбоогүй — «Хоолой холбох» хийнэ үү", true); return; }
    const n = sel.length; X.plotClear(); X.step(4);
    test = { ph: 1, t: 0, tt: 0, p: new Array(n + 1).fill(0), pa: new Array(n + 1).fill(0), pc: new Array(n + 1).fill(0), crane: 2, fail: [], leak: NaN, p0: 0, done: false, gt: 0, ws: [] };
    test.p[0] = task.ps; res = null; dirty = true; X.note("Бүрэн сорил эхэллээ: шугамыг цэнэглэж байна");
  }
  function testSub(h) {
    const Tn = test, n = sel.length, p = Tn.p, ps = task.ps, kJ = 40, kS = 4.5, kL = task.leak / 7.65 + 0.0005 * n, kT = 7;
    const tgt = Tn.crane === 2 ? ps : Tn.crane === 5 ? ps - 0.65 : null;
    const dp = new Array(n + 1).fill(0);
    if (tgt != null) dp[0] += kS * (tgt - p[0]) * (n + 1) / 3;
    for (let j = 0; j < n; j++) if (hose && ck[j]) { const f = kJ * (p[j] - p[j + 1]); dp[j] -= f; dp[j + 1] += f; }
    for (let j = 0; j <= n; j++) dp[j] -= kL * p[j];
    if (ck[n]) dp[n] -= kT * p[n];
    for (let j = 0; j <= n; j++) p[j] = Math.max(0, p[j] + dp[j] * h);
    for (let k = 1; k <= n; k++) {
      const i = sel[k - 1]; if (p[k] > Tn.pa[k]) Tn.pa[k] = Math.min(p[k], Tn.pa[k] + 2.5 * h);
      const on = !cut[i] && !W[i].def && Tn.pa[k] > 3.5, d = Tn.pa[k] - p[k];
      const tg = on ? (d > 0.3 ? Math.min(PCM[md[i]], 2.5 * d) : d < 0.15 ? 0 : Tn.pc[k]) : 0;
      Tn.pc[k] += (tg - Tn.pc[k]) * Math.min(1, h * (tg > Tn.pc[k] ? 2.2 : 2.0));
    }
  }
  const DUR = [0, 4.0, 1.5, 2.6, 2.2, 2.8];
  function testStep(dt) {
    const Tn = test; if (!Tn || Tn.done) return; const n = sel.length;
    for (let h = dt; h > 1e-6; h -= 0.005) testSub(Math.min(0.005, h));
    Tn.t += dt; Tn.tt += dt;
    if (Tn.ph === 2 && Tn.t > 0.05 && !Tn.p0) Tn.p0 = Tn.p[0];
    if (Tn.ph === 3 && Tn.t > 1.0) Tn.crane = 4;
    if (Tn.ph === 4) { const f = clamp(Tn.t / DUR[4], 0, 1); insp.visible = true; insp.position.set(XH + LOCO.len * S + f * (slotX().slice(-1)[0] - XH - LOCO.len * S + 0.6), 0, ZF + 0.42); }
    if (Tn.t < DUR[Tn.ph]) return;
    const p = Tn.p, ps = task.ps;
    if (Tn.ph === 1) {
      if (ck[n]) Tn.fail.push(`Сүүлийн вагоны арын төгсгөлийн кран нээлттэй — агаар гадагшилж, шугам цэнэглэгдэхгүй (сүүлд ${nf(p[n], 2)} бар)`);
      else { const j = p.findIndex((v, k) => k > 0 && v < ps - 0.6);
        if (j > 0) Tn.fail.push(`${j}-р вагоноос хойш ТМ цэнэглэгдээгүй (${nf(p[j], 2)} бар) — ${j === 1 ? "илчит тэрэг ↔ 1-р вагон" : `${j - 1}–${j}-р вагоны`} хооронд кран хаалттай`); }
      if (Tn.fail.length) return finish();
      Tn.crane = 4;
    } else if (Tn.ph === 2) {
      Tn.leak = (Tn.p0 - p[0]) * 60 / (DUR[2] * 40); if (Tn.leak > LEAK_MAX) { Tn.fail.push(`Нягт ${nf(Tn.leak, 2)} бар/мин > ${LEAK_MAX}`); return finish(); }
      Tn.crane = 5;
    } else if (Tn.ph === 3) {
      Tn.ws = sel.map((i, k) => !cut[i] && Tn.pc[k + 1] < 0.6 ? k + 1 : 0).filter(Boolean);
      if (Tn.ws.length) Tn.fail.push(`Тоормослоогүй вагон: ${Tn.ws.map((k) => `${k}-р (№${W[sel[k - 1]].num})`).join(", ")} — агаар хуваарилагч гэмтэлтэй байж болзошгүй`);
    } else if (Tn.ph === 4) { insp.visible = false; Tn.crane = 2; }
    else if (Tn.ph === 5) {
      const stuck = sel.map((i, k) => Tn.pc[k + 1] > 0.3 ? k + 1 : 0).filter(Boolean); if (stuck.length) Tn.fail.push(`Суллагдаагүй: ${stuck.join(", ")}-р вагон`);
      return finish();
    }
    Tn.ph++; Tn.t = 0; dirty = true; ui();
  }
  function finish() {
    const Tn = test; Tn.done = true; Tn.ph = 6; insp.visible = false; Tn.crane = 2; const c = calc();
    const pass = !Tn.fail.length; res = { pass, th: c.thw, Q: c.Q, n: c.n };
    X.row([`#${X.rows.length + 1}`, c.n, c.Q, c.ax, Math.round(c.Lm), +nf(c.Kt, 1), +c.thw.toFixed(3), Number.isFinite(Tn.leak) ? +Tn.leak.toFixed(3) : "—", pass ? "✓ тэнцсэн" : "✗ " + (Tn.fail[0] || "").slice(0, 60)]);
    X.note(pass ? `Бүрэн сорил амжилттай: θ = ${nf(c.thw, 3)}, нягт ${nf(Tn.leak, 2)} бар/мин — тоормосны гэрчилгээ (ВУ-45) бичигдэнэ` : `Сорил тэнцсэнгүй: ${Tn.fail.join("; ")}`, !pass);
    dirty = true; ui(); X.sync();
  }
  /* ---- дүгнэлт ---- */
  function score() {
    const c = calc(), tp = !!(test && test.done && !test.fail.length), defIn = sel.find((i) => W[i].def), defOk = defIn == null || cut[defIn];
    const R = [
      ["Сонголт: зөвхөн даалгаврын 2 өртөөний вагон", c.selOk, 15],
      ["Дараалал: эхний өртөөний бүлэг илчит тэрэгний ард", c.grpOk && c.n > 0, 10],
      ["Аюултай ачаа: ≥ 3-р байр, сүүлд биш, өөр анги зэрэгцээгүй", c.n > 0 && !c.hzErr.length, 10],
      [`Жин ${c.Q} ≤ ${task.Qn} т, урт ${Math.round(c.Lm)} ≤ ${task.Ln} м`, c.n > 0 && c.Q <= task.Qn && c.Lm <= task.Ln, 10],
      ["Холболт: угсарсан, хоолой холбосон", ph === "asm" && hose, 5],
      ["Кран: завсрынх нээлттэй, сүүлийнх хаалттай", ph === "asm" && cocksOk(), 10],
      [`Горим: вагон бүр тэнхлэгийн ачааллаар (${c.mdErr.length} алдаа)`, c.n > 0 && !c.mdErr.length, 15],
      [`θ = ${nf(c.thw, 3)} ≥ ${TH_MIN}, сүүлийн 2 вагон тоормостой`, c.n > 0 && c.thw >= TH_MIN - 1e-9 && c.last2, 10],
      ["Бүрэн сорил тэнцсэн (гэмтэлтэй тоормос унтраасан/хассан)", tp && defOk, 15],
    ];
    return { R, sc: R.reduce((a, r) => a + (r[1] ? r[2] : 0), 0), c };
  }
  function summary() {
    const { R, sc, c } = score(); X.step(5);
    X.result(`<b>Бүрэлдэхүүн угсралтын дүгнэлт — ${sc}/100</b> (${STN[task.A]} → ${STN[task.B]}, ${c.n} вагон, Q = ${grp(c.Q)} т, ${c.ax} тэнхлэг, ${Math.round(c.Lm)} м)<br>` +
      R.map((r) => `${ok(r[1])} ${esc(r[0])} — ${r[1] ? r[2] : 0}/${r[2]}`).join("<br>") +
      (c.hzErr.length ? `<br>Аюултай ачааны алдаа: ${esc(c.hzErr.join("; "))}` : "") +
      (c.mdErr.length ? `<br>Горим буруу: ${esc(c.mdErr.map((i) => `№${W[i].num} (${nf(W[i].qa, 1)} т/тэнхл. → ${MODES[modeFor(W[i].qa)]})`).join(", "))}` : "") +
      `<br><small>Норм (сургалтын): θ ≥ ${TH_MIN} (ΣK чугун колодкт шилжүүлсэн: хоосон 3.5, дунд 7.0, ачаатай 8.5 тс/тэнхлэг); ` +
      `горим — ≤ 6 т/тэнхл. хоосон, 6–20 дунд, &gt; 20 ачаатай; нягт ≤ ${LEAK_MAX} бар/мин.</small>`);
    return sc;
  }
  /* ---- UI ---- */
  const btn = (k, n, o = {}) => `<button type="button" class="lab-btn${o.on ? " on" : ""}" data-act="${k}" style="min-height:34px;padding:5px 9px;font-size:12.5px"` +
    `${o.dis ? " disabled" : ""}${o.lab ? ` aria-label="${esc(o.lab)}"` : ""}${o.pr != null ? ` aria-pressed="${o.pr}"` : ""}><span>${n}</span></button>`;
  function ui() {
    if (!task) return; const c = calc(), sty = "font:600 12.5px/1.45 Manrope,system-ui,sans-serif;color:#334155";
    let h = `<div style="${sty}"><b>Даалгавар (натурный лист):</b> 2ТЭ116 + <b style="color:${STC[task.A]}">${STN[task.A]}</b>, дараа нь <b style="color:${STC[task.B]}">${STN[task.B]}</b> өртөөний бүх вагон; ` +
      `жин ≤ ${grp(task.Qn)} т, урт ≤ ${task.Ln} м, θ ≥ ${TH_MIN}.<br>Сонгосон: ${c.n} вагон · Q ${grp(c.Q)} т · ${Math.round(c.Lm)} м · θ ${nf(c.thw, 3)}</div>`;
    if (ph === "plan") {
      h += `<div style="${sty};margin-top:6px"><b>Парк</b> — дарж сонгоно (дараалал = сонгосон дараалал):</div><div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:4px">` +
        W.map((w, i) => { const k = sel.indexOf(i); return btn("w" + i,
          `${k >= 0 ? `<b>${k + 1}.</b> ` : ""}${esc(WG[w.kind].sh)}${w.hz ? " ⚠" + w.hz : ""} · ${w.q} т · <span style="color:${STC[w.dst]}">${esc(STN[w.dst])}</span>`, { on: k >= 0,
          pr: k >= 0 }); }).join("") + "</div>";
      if (sel.length) h += `<div style="${sty};margin-top:6px"><b>Бүрэлдэхүүн</b> (илчит тэрэгнээс):</div><ol style="margin:4px 0 0;padding-left:20px;${sty}">` +
        sel.map((i, k) => `<li style="margin:2px 0">${esc(wName(i))} · ${W[i].q} т · ${esc(STN[W[i].dst])} ${k ? btn("u" + k, "↑", { lab: "Дээш" }) : ""} ${btn("x" + k, "✕", { lab: "Хасах" })}</li>`).join("") + "</ol>";
    } else if (ph === "move") h += `<div style="${sty};margin-top:6px">Угсарч байна… ${mv ? mv.k : sel.length}/${sel.length}</div>`;
    else {
      h += `<div style="${sty};margin-top:6px"><b>Вагон бүрийн тохиргоо</b> (горим — тэнхлэгийн ачааллаар; кран — тухайн вагоны арын холболт):</div>` +
        `<div style="${sty};margin:4px 0">Илчит тэрэг ↔ 1-р вагон: ${btn("c0", "Кран: " + (ck[0] ? "нээлттэй" : "ХААЛТТАЙ"), { on: !ck[0] })}</div>` +
        sel.map((i, k) => `<div style="${sty};margin:4px 0;padding-top:4px;border-top:1px solid #e2e8f0"><b>${k + 1}.</b> ${esc(wName(i))} · ${W[i].q} т (${nf(W[i].qa, 1)} т/тэнхл.)` +
          (test && test.ws.includes(k + 1) ? ` <b style="color:#b91c1c">тоормослоогүй!</b>` : "") +
          `<br>${btn("m" + k, "Горим: " + MODES[md[i]])} ${btn("b" + k, cut[i] ? "Тоормос: УНТРААСАН" : "Тоормос: асаалттай", { on: cut[i] })} ` +
          `${btn("c" + (k + 1), (k === sel.length - 1 ? "Сүүлийн кран: " : "Арын кран: ") + (ck[k + 1] ? "нээлттэй" : "хаалттай"), { on: k === sel.length - 1 ? ck[k + 1] : !ck[k + 1] })}</div>`).join("");
    }
    X.ui(h);
  }
  function labels() {
    W.forEach((w, i) => { const k = sel.indexOf(i), L0 = lbl[i]; if (!L0) return; L0.show(k >= 0); if (k >= 0) L0.set(`${k + 1}`); });
    W.forEach((w, i) => WO[i] && (WO[i].g.userData.tag = tagOf(i)));
  }
  /* ---- самбар ---- */
  function drawBoard() {
    if (!dirty || !task) return; dirty = false; const c = calc(), Tn = test;
    brd.scr.set((g, Wd, H) => {
      txt(g, "Даалгаврын хуудас (сургалтын)", 24, 34, { f: F(30, 800), c: "#93c5fd" });
      txt(g, `2ТЭ116 → ${STN[task.A]} → ${STN[task.B]}`, Wd - 24, 34, { f: F(26, 800), c: "#fde68a", a: "right" });
      let y = 84; const kv = (a, b, good) => { txt(g, a, 24, y, { f: F(23, 700), c: "#cbd5e1" }); txt(g, b, Wd - 24, y, { f: F(24, 800), c: good == null ? "#f8fafc" : okc(good), a: "right" }); y += 36; };
      kv("Вагон / тэнхлэг", `${c.n} / ${c.ax}`); kv(`Брутто жин (норм ≤ ${grp(task.Qn)} т)`, `${grp(c.Q)} т ${ok(c.Q <= task.Qn)}`, c.Q <= task.Qn && c.n > 0);
      kv(`Урт (ашигтай урт ≤ ${task.Ln} м)`, `${nf(c.Lm, 1)} м ${ok(c.Lm <= task.Ln)}`, c.Lm <= task.Ln && c.n > 0);
      kv(`Тоормосны коэфф. θ = ΣK/ΣQ (≥ ${TH_MIN})`, `${nf(c.Kt, 0)} тс / ${grp(c.Q)} т = ${nf(c.thw, 3)}`, c.n > 0 && c.thw >= TH_MIN);
      kv("Бүлэглэлт · аюултай ачаа", `${c.grpOk ? "✓" : "✗"} · ${c.hzErr.length ? "✗ " + c.hzErr.length : "✓"}`, c.grpOk && !c.hzErr.length);
      kv("Горимын алдаа (тэнхлэгийн ачаалал)", ph === "plan" ? "угсарсны дараа" : `${c.mdErr.length}`, ph === "plan" ? null : !c.mdErr.length);
      kv("Холболт · хоолой · кран", ph === "asm" ? `${ok(true)} · ${ok(hose)} · ${ok(cocksOk())}` : ph === "move" ? "угсарч байна…" : "—", ph === "asm" ? hose && cocksOk() : null);
      const st = Tn ? (Tn.done ? (Tn.fail.length ? "✗ ТЭНЦЭЭГҮЙ" : `✓ ТЭНЦСЭН · нягт ${nf(Tn.leak, 2)} бар/мин`) : `${Tn.ph}/5 ${PH[Tn.ph]}`) : "хийгээгүй";
      kv("Бүрэн тоормосны сорил", st, Tn && Tn.done ? !Tn.fail.length : null);
      if (Tn && Tn.fail.length) txt(g, Tn.fail[0].slice(0, 70), 24, y + 4, { f: F(19, 700), c: "#fca5a5" });
    });
  }
  function draw3D(dt) {
    const Tn = test, n = sel.length;
    gH.set(Tn ? Tn.p[0] : (ph === "asm" ? task.ps : 0)); gT.set(Tn ? Tn.p[n] : 0);
    const xs = ph === "asm" ? slotX() : null;
    for (let k = 0; k < NMAX; k++) {
      if (!xs || k >= n) { hide(ind, k); continue; }
      put(ind, k, xs[k], 0.48, ZF, 0.05, 0.05, 0.05);
      const i = sel[k], pc = Tn ? Tn.pc[k + 1] : 0, pl = Tn ? Tn.p[k + 1] : 0;
      ind.setColorAt(k, Tn && Tn.ws.includes(k + 1) && !cut[i] ? C.cBad : !Tn || pl < 1 ? C.cIdle : pc > 0.6 ? C.cBrk : C.cChg);
    }
    U(ind);
  }
  const g4 = gate(4), g6 = gate(6);
  const I = {
    title: "Галт тэрэгний бүрэлдэхүүн угсрах: сонголт, дараалал, холболт, тоормосны горим, бүрэн сорил",
    goal: "Паркт зогсож буй вагонуудаас <b>даалгаврын хуудасны (натурный лист)</b> дагуу хоёр өртөөний вагоныг сонгож, <b>бүлэглэн дараалуулж</b> 2ТЭ116 илчит тэрэгт угсрах; " +
      "<b>СА-3</b> автосцепкоор холбож, <b>тоормосны хоолой</b> ба <b>төгсгөлийн кранг</b> зөв байрлуулах; вагон бүрийн <b>агаар хуваарилагчийн горимыг</b> тэнхлэгийн ачааллаар тохируулах; " +
      "жин, урт, тэнхлэг, <b>тоормосны коэффициент θ</b>, аюултай ачааны тусгаарлалтыг шалгаад <b>бүрэн тоормосны сорилоор</b> гэмтэлтэй тоормосыг илрүүлж шийдвэр гаргах.",
    kit: ["Сургалтын парк: 12 салаа зам, татах зам, хөдлөх зам (1520 мм, масштаб ≈ 1:110)", "Илчит тэрэг 2ТЭ116 (2 секц, 276 т, 12 тэнхлэг)",
      "Вагон: хагас вагон 12-132, битүү, тавцант (контейнер), цистерн; тэрэг 18-100",
      "Автосцепка СА-3, тоормосны хоолой (рукав), төгсгөлийн кран", "Агаар хуваарилагч №483 (хоосон/дунд/ачаатай горим), машинистын кран №395", "Тоормосны шугамын манометр (толгой, сүүл)",
      "Норм (сургалтын): θ ≥ 0.33, нягт ≤ 0.2 бар/мин, ТМ 5.0–5.2 бар"],
    theory: "<p><b>Тоормосны коэффициент:</b> θ = ΣK/ΣQ, ΣK — колодкийн тооцоот шахалтын нийлбэр (тс), ΣQ — вагонуудын брутто жин (т). Чугун колодкт шилжүүлсэн тооцоот шахалт (сургалтын): " +
      "хоосон 3.5, дунд 7.0, ачаатай 8.5 тс/тэнхлэг. Ачааны галт тэрэгт θ ≥ 0.33 (100 т жинд 33 тс). Тоормос нь унтраасан эсвэл ажиллаагүй вагон ΣK-д орохгүй, жин нь ΣQ-д орсоор.</p>" +
      "<p><b>Агаар хуваарилагчийн горим</b> (композит колодк, сургалтын): тэнхлэгийн ачаалал q<sub>0</sub> = Q/4 ≤ 6 т — хоосон, 6–20 т — дунд, &gt; 20 т — ачаатай. " +
      "Ачаатай вагон хоосон горимд — тоормос сул (зам уртсана); " +
      "хоосон вагон ачаатай горимд — дугуй гулсаж (юз) хавтгайрна. ТЦ-ийн дээд даралт: 1.4–1.8 / 3.0–3.4 / 3.9–4.5 бар.</p>" +
      "<p><b>Бүрэн сорил:</b> ТМ-ийг 5.0–5.2 бар хүртэл цэнэглэх (сүүлд даралт хүрсэн эсэх) → кран IV-д нягт (1 мин-д ≤ 0.2 бар буурах) " +
      "→ кран V-аар 0.6–0.7 бар бууруулж IV → 5 мин дотор бүх вагон тоормослож, өөрөө суллагдахгүй байх (үзлэгч вагон бүрийг шалгана) → кран II-оор суллах. " +
      "Үр дүнгээр <b>тоормосны гэрчилгээ (справка ВУ-45)</b> бичнэ. Завсрын кран хаалттай бол түүнээс хойших вагонууд цэнэглэгдэхгүй, тоормослохгүй — хамгийн аюултай алдаа.</p>" +
      "<p><b>Бүлэглэлт:</b> хэд хэдэн өртөөнд салгах (сборный) галт тэрэгт эхний өртөөний бүлгийг илчит тэрэгний ард байрлуулна. " +
      "<b>Аюултай ачаа</b> (сургалтын дүрэм): илчит тэрэгнээс дор хаяж 2 вагоноор тусгаарлах (≥ 3-р байр), сүүлийн вагон байж болохгүй, өөр ангийн аюултай ачааг зэрэгцүүлэхгүй.</p>",
    safety: "Вагон холбох, хоолой салгах/холбохдоо бүрэлдэхүүнийг зогсоож, илчит тэрэгийг тоормосонд байлгана; вагоны хооронд орохын өмнө машинисттай харилцан мэдээлэл солилцоно. " +
      "Хоолой салгахын өмнө төгсгөлийн кранг хаана (агаарын цохилт). Аюултай ачаатай цистерний ойролцоо гал, оч гаргахгүй; ачааны тэмдэг (ромб, оранж хавтан) бүтэн байх ёстой. " +
      "Тоормос нь ажиллаагүй вагоныг сорилын актад тэмдэглэж, θ-г дахин тооцно — норм хангахгүй бол галт тэрэгийг явуулахгүй.",
    steps: ["Даалгаврын хуудсыг уншиж, хоёр өртөөний вагоныг паркаас сонго (3D дээр дарж эсвэл жагсаалтаас)", "Дарааллыг тогтоо: эхний өртөөний бүлэг илчит тэрэгний ард, аюултай ачааг тусгаарла; «Угсрах»",
      "Хоолой холбож завсрын кранууд нээ; сүүлийн вагоны кран хаалттай эсэхийг шалга", "Вагон бүрийн тэнхлэгийн ачааллаар агаар хуваарилагчийн горимыг тохируул",
      "Бүрэн тоормосны сорил: цэнэглэх → нягт → тоормослох → суллах; ажиллаагүй тоормосыг илрүүлж шийдвэр гарга", "θ, жин, уртыг шалгаад «Дүгнэлт»"],
    params: [{ k: "cv", n: "График", opts: [["p", "Сорил: ТМ ба ТЦ-ийн даралт"], ["th", "Вагон бүрийн K ба q₀"]], v: "p" }],
    actions: [{ k: "asm", n: "Угсрах, холбох (СА-3)", icon: "play", pri: true }, { k: "hose", n: "Хоолой холбох, завсрын кран нээх", icon: "plus" },
      { k: "test", n: "Бүрэн тоормосны сорил", icon: "timer" }, { k: "undo", n: "Задлах (паркад буцаах)", icon: "back" }, { k: "chk", n: "Дүгнэлт", icon: "check" }, { k: "new", n: "Шинэ даалгавар", icon: "shuffle" }],
    chart: { x: "Сорилын хугацаа, с (бодит)", y: "Даралт, бар", type: "line", series: [{ n: "ТМ толгой", c: "#2563eb" }, { n: "ТМ сүүл", c: "#0891b2" }, { n: "ТЦ (их)", c: "#dc2626" }], yr: [0, 6] },
    cols: ["Сорил", "Вагон", "Q, т", "Тэнхлэг", "Урт, м", "ΣK, тс", "θ", "Нягт, бар/мин", "Үр дүн"],
    view: { pos: [-0.5, 13.4, 14.4], target: [-0.5, 0, -0.1] },
    reset() { seed = newSeed(); fresh(); X.clearRows(); X.plotClear(); X.result(null); },
    onParam(k) { if (k === "cv") setChart(); },
    onAction(k) {
      const m = /^([wuxmbc])(\d+)$/.exec(k);
      if (m) { const j = +m[2];
        if (m[1] === "w") return toggle(j);
        if (ph === "plan" && m[1] === "u" && j > 0 && j < sel.length) { const t = sel[j - 1]; sel[j - 1] = sel[j]; sel[j] = t; invalidate(); X.step(1); ui(); labels(); return; }
        if (ph === "plan" && m[1] === "x" && j < sel.length) { sel.splice(j, 1); invalidate(); ui(); labels(); return; }
        if (ph !== "asm" || (test && !test.done)) { if (test && !test.done) X.note("Сорил явагдаж байна — дуусахыг хүлээнэ үү", true); return; }
        if (m[1] === "m" && j < sel.length) { md[sel[j]] = (md[sel[j]] + 1) % 3; X.step(3); }
        else if (m[1] === "b" && j < sel.length) cut[sel[j]] = !cut[sel[j]];
        else if (m[1] === "c" && j <= sel.length) { ck[j] = !ck[j]; if (!hose && j < sel.length) X.note("Хоолой холбоогүй байна — кран нээх нь хангалтгүй", true); }
        else return;
        invalidate(); hoses(); ui(); labels(); setChart(); return;
      }
      if (test && !test.done && k !== "chk") { X.note("Сорил явагдаж байна — дуусахыг хүлээнэ үү", true); return; }
      if (k === "asm") assemble(); else if (k === "hose") connect(); else if (k === "test") startTest(); else if (k === "undo") undo(); else if (k === "chk") summary();
      else if (k === "new") { I.reset(); X.note("Шинэ даалгавар: паркийн вагонууд солигдлоо"); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!task) return;
      if (ph === "move") moveStep(dt);
      if (test && !test.done) { testStep(dt); if (g6(dt)) { const n = sel.length, pcM = Math.max(0, ...test.pc); X.plot(0, +test.tt.toFixed(2), +test.p[0].toFixed(3)); X.plot(1,
        +test.tt.toFixed(2), +test.p[n].toFixed(3)); X.plot(2, +test.tt.toFixed(2), +pcM.toFixed(3)); } dirty = true; }
      draw3D(dt); if (g4(dt)) drawBoard();
    },
    read() {
      if (!task) return [];
      const c = calc(), Tn = test, n = sel.length;
      return [["Вагон / тэнхлэг", `${c.n} / ${c.ax}`], ["Брутто жин Q", grp(c.Q), "т"], ["Урт", nf(c.Lm, 1), "м"], ["Тоормосны коэфф. θ", nf(c.thw, 3)],
        ["ТМ толгой / сүүл", Tn ? `${nf(Tn.p[0], 2)} / ${nf(Tn.p[n], 2)}` : "—", "бар"], ["Нягт", Tn && Number.isFinite(Tn.leak) ? nf(Tn.leak, 2) : "—", "бар/мин"],
        ["Шат", ph === "plan" ? "сонголт" : ph === "move" ? "угсралт" : Tn ? (Tn.done ? (Tn.fail.length ? "сорил ✗" : "сорил ✓") : PH[Tn.ph]) : hose ? "хоолой холбосон" : "угсарсан"]];
    },
    busy: () => ph === "move" || !!(test && !test.done),
    snap() {
      const td = !!(test && test.done); // хэлбэр тогтмол: сорил явагдаж байхад хоосон
      return { seed, sel: sel.slice(), ph: ph === "move" ? "asm" : ph, hose, ck: ck.slice(), md: md.slice(), cut: cut.slice(),
        t: { done: td, fail: td ? test.fail.slice(0, 4) : [], leak: td && Number.isFinite(test.leak) ? +test.leak.toFixed(4) : -1, ws: td ? test.ws.slice() : [],
          p: td ? test.p.map((v) => +v.toFixed(4)) : [], pc: td ? test.pc.map((v) => +v.toFixed(4)) : [] } };
    },
    load(s) {
      if (!s || typeof s !== "object") return;
      const sd = int(s.seed, 1, 4294967295, seed); if (sd !== seed || !W.length) { seed = sd; fresh(); }
      const n = W.length, sl = [];
      for (const v of arr(s.sel, NMAX)) { const i = int(v, 0, n - 1, -1); if (i >= 0 && !sl.includes(i)) sl.push(i); }
      sel = sl; ph = oneOf(s.ph, ["plan", "asm"], "plan"); if (!sel.length) ph = "plan"; mv = null;
      hose = ph === "asm" && s.hose === true; ck = []; if (ph === "asm") for (let j = 0; j <= sel.length; j++) ck.push(arr(s.ck, NMAX + 1)[j] === true);
      const m0 = arr(s.md, n), c0 = arr(s.cut, n); for (let i = 0; i < n; i++) { if (m0[i] != null) md[i] = int(m0[i], 0, 2, md[i]); cut[i] = c0[i] === true; }
      test = null; res = null; insp.visible = false;
      if (s.t && typeof s.t === "object" && s.t.done === true && ph === "asm") {
        const nn = sel.length, pa = arr(s.t.p, nn + 1), pc = arr(s.t.pc, nn + 1);
        test = { ph: 6, t: 0, tt: 0, done: true, crane: 2, fail: arr(s.t.fail, 4).map((x) => String(x).slice(0, 200)), leak: !(+s.t.leak >= 0) ? NaN : num(s.t.leak, 0, 9, 0), ws: arr(s.t.ws,
          NMAX).map((v) => int(v, 1, NMAX, 1)),
          p: Array.from({ length: nn + 1 }, (_, j) => num(pa[j], 0, 9, 0)), pa: new Array(nn + 1).fill(0), pc: Array.from({ length: nn + 1 }, (_, j) => num(pc[j], 0, 9, 0)), p0: 0, gt: 0 };
        res = { pass: !test.fail.length };
      }
      placeAll(); ui(); labels(); setChart(); dirty = true;
    },
    dispose() { tex2.dispose(); K.free(); tex3.dispose(); hzG.dispose(); hzM[2].dispose(); hzM[3].dispose(); X.ui(""); },
  };
  function fresh() { gen(); sel = []; ph = "plan"; hose = false; ck = []; mv = null; test = null; res = null; insp.visible = false; build(); placeAll(); ui(); labels(); setChart(); dirty = true; }
  function setChart() {
    if (P.cv === "th") {
      X.chartCfg({ x: "Байр (илчит тэрэгнээс)", y: "тс / т", type: "line", series: [{ n: "K, тс" }], lines: [], yr: null });
      X.bars(sel.map((i, k) => [`${k + 1}`, cut[i] ? 0 : 4 * KAX[md[i]], md[i] === modeFor(W[i].qa) ? "#16a34a" : "#dc2626"])); return;
    }
    X.bars(null); X.chartCfg({ x: "Сорилын хугацаа, с (бодит)", y: "Даралт, бар", type: "line", series: [{ n: "ТМ толгой", c: "#2563eb" }, { n: "ТМ сүүл", c: "#0891b2" }, { n: "ТЦ (их)",
      c: "#dc2626" }], lines: [{ y: 5.0, n: "ТМ 5.0", c: "#94a3b8" }], yr: [0, 6] });
  }
  return I;
};

/* ======================= trk — замын нөхцөлийн симулятор: профайл дээр жолоодох техник ======================= */
const VL = 80, LLOC = 36.3;
function genProf(kind, seed) {
  const r = rng((seed ^ (kind === "pass" ? 0x51ed27 : kind === "wave" ? 0x2a7b91 : 0x6c1f43)) >>> 0), el = [], cv = [];
  let s = 0; const add = (len, i) => { len = Math.round(len / 50) * 50; el.push({ s0: s, s1: s + len, i }); s += len; };
  const curve = (s0, len, R) => cv.push({ s0: Math.round(s0 / 50) * 50, s1: Math.round((s0 + len) / 50) * 50, R, v: vCurve(R) });
  let heavy = -1;
  if (kind === "pass") {
    add(1000 + r.i(0, 4) * 100, 0); add(2400 + r.i(0, 6) * 100, -(4 + r.i(0, 2))); add(700 + r.i(0, 4) * 100, 0);
    heavy = el.length; add(1500 + r.i(0, 6) * 100, 12 + r.i(0, 1)); add(800 + r.i(0, 4) * 100, 6); add(500, 0);
    const dn = el.length; add(3400 + r.i(0, 8) * 100, -(9 + r.i(0, 1))); add(800, -3); add(1300 + r.i(0, 5) * 100, 4 + r.i(0, 2)); add(900, 0); add(1400, -5);
    const e = el[dn]; curve(e.s0 + 700 + r.i(0, 4) * 100, 450 + r.i(0, 3) * 50, [450, 500, 550][r.i(0, 2)]); curve(e.s0 + 2300 + r.i(0, 4) * 100, 400 + r.i(0, 3) * 50, [400, 450, 600][r.i(0, 2)]);
    curve(el[1].s0 + 300, 400, 650 + r.i(0, 3) * 50);
  } else if (kind === "wave") {
    add(1000 + r.i(0, 5) * 100, 0);
    for (let k = 0; k < 14 && s < 17000; k++) { add(700 + r.i(0, 8) * 100, (k % 2 ? -1 : 1) * (5 + r.i(0, 4))); if (r() < 0.3) add(300 + r.i(0, 4) * 100, 0); }
    let p = 2500; while (p < s - 2000) { p += 1400 + r.i(0, 16) * 100; if (p > s - 1500) break; const len = 350 + r.i(0, 6) * 50; curve(p, len, [450, 500, 600, 700, 800][r.i(0, 4)]); p += len; }
  } else {
    add(1200 + r.i(0, 4) * 100, 0);
    const G = [-7, -5, -3, 0, 3, 5, 7, 8];
    for (let k = 0; k < 14 && s < 17000; k++) add(800 + r.i(0, 10) * 100, G[r.i(0, G.length - 1)]);
    let p = 1700; while (p < s - 1800) { p += 700 + r.i(0, 10) * 100; if (p > s - 1500) break; const len = 300 + r.i(0, 8) * 50; curve(p, len, [300, 350, 400, 450, 500, 600, 700][r.i(0, 6)]); p += len; }
  }
  add(Math.max(1200, 19000 + r.i(0, 30) * 100 - s), 0);
  let z = 0; for (const e of el) { e.z0 = z; z += e.i * (e.s1 - e.s0) / 1000; }
  if (heavy < 0) { let mx = 9; el.forEach((e, k) => { if (e.i > mx) { mx = e.i; heavy = k; } }); }
  return { el, cv, L: s, heavy };
}
const elIx = (pr, s) => { const E = pr.el; let k = 0; while (k < E.length - 1 && s >= E[k].s1) k++; return k; };
const zAt = (pr, s) => { if (s <= 0) return 0; const e = pr.el[elIx(pr, s)]; return e.z0 + e.i * (s - e.s0) / 1000; };
const limTrain = (pr, sh, st) => { let v = VL; for (const c of pr.cv) if (c.s1 > st && c.s0 < sh) v = Math.min(v, c.v); return v; };
const wrTrain = (pr, sh, st) => { let w = 0; for (const c of pr.cv) { const o = Math.min(sh, c.s1) - Math.max(st, c.s0); if (o > 0) w += 700 / c.R * o; } return w / Math.max(1, sh - st); };
function trkState(pr) {
  return { s: pr.Ltr + 20, v: 0, t: 0, fuel: 0, k: 0, r: 0, emg: false, aux: false, sand: false, pl: 5.0, par: 5.0, pc: 0, pcl: 0, app: false, slip: false,
    done: false, stalled: false, nv: 0, ov: false, dov: 0, nex: 0, vmH: 999, F: 0, B: 0, iE: 0, wr: 0, lim: VL, a: 0, ht: 0, trip: false };
}
// нэг алхам: кран №395 → ТМ → агаар хуваарилагч (нөөц сав → ТЦ, шавхагдал), зүтгэлт ба барьцалдалт, эсэргүүцэл, өгсүүр, муруй, тоормос
function trkStep(S, pr, h) {
  const v = S.v, Pm = TE.P, Q = pr.Q, m = Pm + Q;
  const plT = S.emg ? 0 : 5.0 - S.r;
  S.pl += (plT - S.pl) * Math.min(1, h / (plT < S.pl ? (S.emg ? 0.6 : 2.5) : 10));
  if (S.pl < S.par - 0.2 || (S.app && S.pl < S.par - 0.02)) { S.app = true; if (S.pc < 4.2) { const d = (S.par - S.pl) * Math.min(1, h / (S.emg ? 1.2 : 4)); S.par -= d; S.pc = Math.min(4.2, S.pc + 2.5 * d); } }
  else if (S.pl > S.par + 0.08) { S.app = false; S.par += (S.pl - S.par) * Math.min(1, h / 35); S.pc += -S.pc * Math.min(1, h / 18); }
  S.pcl += (Math.max(S.aux ? 3.8 : 0, S.pc * 0.9) - S.pcl) * Math.min(1, h / 2.5);
  const k = S.pc > 0.3 || S.emg ? 0 : S.k, Fd = Math.min(Fnotch(v, k), S.trip ? 0.75 * TE.Fkr : 1e9), Fa = psiK(v) * (S.sand ? 1.2 : 1) * Pm * GW;
  S.slip = Fd > Fa; const F = S.slip ? 0.85 * Fa : Fd;
  // ТЭД-ийн халалт: тооцоот хүчнээс (F_кр — удаан ажиллах гүйдэл) их хүчээр явах хугацаа хязгаартай (τ = 150 с, сургалтын)
  const Fr = F / TE.Fkr; S.ht = Math.max(0, S.ht + (Fr > 1 ? Fr * Fr - 1 : -0.4 * (1 - Fr)) * h / 150); if (S.ht >= 1) S.trip = true; else if (S.ht < 0.6) S.trip = false;
  const st = S.s - pr.Ltr, iE = (zAt(pr, S.s) - zAt(pr, st)) / pr.Ltr * 1000, wr = wrTrain(pr, S.s, st);
  const w0 = (Pm * (k > 0 ? wLoco(v) : wIdle(v)) + Q * wCar(v)) / m + (v < 3 ? 28 / (QW / 4 + 7) * Q / m : 0);
  const bt = 1000 * phiK(v) * (THR * Q * S.pc / 4.2 + TE.K * S.pcl / 3.8) / m;
  const gF = -iE * m * GW / 1000, res = (w0 + wr + bt) * m * GW / 1000;
  let a = 0;
  if (v < 0.05 && F + gF <= res) {
    S.v = 0;
    const Fmax = Math.min(Fnotch(0.5, TE.np), S.trip ? 0.75 * TE.Fkr : 1e9, psiK(0) * 1.2 * Pm * GW), r0 = (w0 + wr) * m * GW / 1000;
    if (iE > 1 && S.pc < 0.3 && !S.aux && Fmax + gF < r0) S.stalled = true;
  } else { a = (F + gF - res) / (m * 1.06); S.v = Math.max(0, v + a * 3.6 * h); }
  S.s += (v + S.v) / 2 / 3.6 * h; S.t += h;
  const Pw = k > 0 ? Math.min(TE.Pd, F * Math.max(S.v, 3) / 3.6 / TE.eta + TE.aux) : 0;
  S.fuel += (k > 0 ? TE.ge * Pw : TE.gx) / 3600 * h;
  S.F = F; S.B = bt * m * GW / 1000; S.iE = iE; S.a = a; S.wr = wr;
  const lim = limTrain(pr, S.s, st); S.lim = lim;
  if (S.v > lim + 3) { if (!S.ov) { S.ov = true; S.nv++; } S.dov += S.v / 3.6 * h; } else if (S.v <= lim) S.ov = false;
  if (pr.heavy >= 0) { const e = pr.el[pr.heavy]; if (S.s > e.s0 && S.s < e.s1) S.vmH = Math.min(S.vmH, S.v); }
  if (S.s >= pr.L || S.stalled) S.done = true;
}
// жишиг жолооч (автомат): хязгаараас 3 км/ц доош, муруйн өмнө урьдчилан, уруу замд нэг шатаар зохицуулна
function refRun(pr) {
  const S = trkState(pr), h = 0.5, vs = []; let nxt = 0, lastB = -99;
  for (let it = 0; it < 40000 && !S.done; it++) {
    const v = S.v, lim = limTrain(pr, S.s, S.s - pr.Ltr); let tgt = lim - 3;
    for (const c of pr.cv) { const d = c.s0 - S.s; if (d > 0 && d < 3000) { const dec = ((v / 3.6) ** 2 - ((c.v - 3) / 3.6) ** 2) / (2 * d); if (dec > 0.05 || (d < 1200 && S.iE < -4)) tgt = Math.min(tgt, c.v - 3); } }
    const dn = S.iE < -4;
    if (v > tgt - (dn ? 1.5 : -1)) { S.k = Math.max(0, S.k - 1); if (v > tgt + (dn ? -1 : 2.5) && S.r === 0 && S.par > (dn ? 4.72 : 4.85)) { S.r = 0.6; lastB = S.t;
      } else if (S.r > 0 && S.r < 1.2 && v > tgt + 2 && S.t - lastB > 12) { S.r += 0.3; lastB = S.t; } }
    else if (S.r > 0) { if (v < tgt - (dn ? 14 : 4) || (S.a < -0.05 && v < tgt - (dn ? 10 : 1))) S.r = 0; }
    else if (v < tgt - 0.5 && S.pc < 0.3) S.k = Math.min(TE.np, S.k + 1);
    trkStep(S, pr, h);
    if (S.s >= nxt) { vs.push([+(S.s / 1000).toFixed(2), +S.v.toFixed(1)]); nxt += 250; }
  }
  return { t: S.t, fuel: S.fuel, vs, ok: S.done && !S.stalled, nv: S.nv };
}
M.trk = (X) => {
  const P = X.p, low = isLow();
  const KX = 1 / 120, KY = 0.075, XHd = 1.6, ZF = 0.75, ZB = -0.75, Y0 = 1.2, NC = low ? 103 : 153, X0 = -7.6, DX = 15.2 / (NC - 1), NR = 6;
  /* ---- 3D: эргэлдэх профайлын диорам (баганын оройг кадр бүрд шинэчилнэ, геометр шинээр үүсгэхгүй) ---- */
  const eg = new T.BufferGeometry(), ep = new Float32Array(NC * NR * 3), en = new Float32Array(NC * NR * 3), ec = new Float32Array(NC * NR * 3), ix = [];
  for (let c = 0; c < NC - 1; c++) for (const r0 of [0, 2, 4]) { const a = c * NR + r0, b = (c + 1) * NR + r0; ix.push(a, b, b + 1, a, b + 1, a + 1); }
  eg.setAttribute("position", new T.BufferAttribute(ep, 3)); eg.setAttribute("normal", new T.BufferAttribute(en, 3)); eg.setAttribute("color", new T.BufferAttribute(ec, 3)); eg.setIndex(ix);
  const em = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), earth = new T.Mesh(eg, em); earth.frustumCulled = false; X.g.add(earth);
  X.tag(earth, "Замын профайлын диорам (босоо масштаб ≈ ×5): зурвас — улаан хүрэн өгсүүр, цэнхэр уруу, ногоон тэгш; шар хайрга — муруй");
  const rgN = new T.BufferGeometry(), rp = new Float32Array(NC * 4 * 3), rn = new Float32Array(NC * 4 * 3), rix = [];
  for (let c = 0; c < NC - 1; c++) for (const r0 of [0, 2]) { const a = c * 4 + r0, b = (c + 1) * 4 + r0; rix.push(a, b, b + 1, a, b + 1, a + 1); }
  for (let i = 0; i < NC * 4; i++) rn[i * 3 + 2] = 1;
  rgN.setAttribute("position", new T.BufferAttribute(rp, 3)); rgN.setAttribute("normal", new T.BufferAttribute(rn, 3)); rgN.setIndex(rix);
  const rails = new T.Mesh(rgN, own(X, "#9ca3af", { m: 0.8, r: 0.35, side: true })); rails.frustumCulled = false; X.g.add(rails);
  const slp = imesh(X, boxG(0.045, 0.016, 0.34), X.mat("#5b4636", { r: 0.9 }), NC);
  const NCAR = 72, cars = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.55, m: 0.15 }), NCAR, null, "#7c3f22");
  X.tag(cars, "Галт тэрэг: 2ТЭ116 (ногоон) + ачаатай хагас вагонууд (диорамд урт нь бодит масштабаар, өндөр нь томруулсан)");
  const cLoco = X.col("#2f6b3a"), cWag = X.col("#7c3f22"), cWag2 = X.col("#6b3a20");
  const CE = { up: hex3("#b4532a"), dn: hex3("#2563eb"), lv: hex3("#65a30d"), soil: hex3("#6b5240"), soil2: hex3("#4a382b"), bal: hex3("#8b857a"), cur: hex3("#d4b45a") };
  for (const k in CE) CE[k] = CE[k].map((x) => Math.pow(x, 2.2));
  // тэмдгийн сан: налуу заагч, муруй/хурдны хязгаар, км багана
  const NS = 16, SG = [], postG = boxG(0.04, 0.5, 0.04), plG = new T.PlaneGeometry(0.62, 0.4);
  for (let i = 0; i < NS; i++) {
    const g = new T.Group(), [cv, c] = canvas(192, 124), tex = ctex(cv), pm = new T.MeshBasicMaterial({ map: tex, toneMapped: false });
    const post = new T.Mesh(postG, X.mat("#e5e7eb")), pl = new T.Mesh(plG, pm); pl.position.y = 0.66; g.add(post, pl); g.visible = false; X.g.add(g);
    SG.push({ g, cv, c, tex, id: -1 });
  }
  // самбар (профайл + v(s)), пульт (хурд, ТМ, ТЦ)
  const brd = stand(X, 7.6, 2.0, 2.65, { px: 1024 }); X.add(brd.g, 0.2, 0, -2.7); X.tag(brd.scr.mesh, "Хэсгийн профайл (доор), хурдны муруй v(s) ба хязгаар (дээр)");
  const pult = X.rbox(3.1, 0.95, 0.5, 0.06, "#1f2937", { r: 0.5 }); X.add(pult, 0.2, 0, 2.85);
  const gV = gauge(X, { r: 0.36, max: 120, step: 20, red: VL, unit: "км/ц", title: "Хурд" }), gL = gauge(X, { r: 0.36, max: 6, step: 1, unit: "бар", title: "ТМ" }), gC = gauge(X, { r: 0.36, max: 6,
    step: 1, red: 4.5, unit: "бар", title: "ТЦ" });
  [gV, gL, gC].forEach((q, i) => { q.g.rotation.x = -0.35; X.add(q.g, -0.82 + i * 1.02, 1.12, 2.92); }); X.tag(pult, "Машинистын пульт: хурд хэмжүүр, тоормосны шугам (ТМ), тоормосны цилиндр (ТЦ)");
  const hdA = new T.Object3D(); X.g.add(hdA); const hl = X.label("", hdA);
  /* ---- төлөв ---- */
  let seed = 1, pr = null, S = null, ref = null, run = false, trace = [], defs = [], zRef = 0, dirty = true, lastNv = 0, warnT = 0, endN = 0;
  const g3 = gate(5), g10 = gate(12), gL5 = gate(4);
  const KIND = ["pass", "wave", "curve"], KN = { pass: "Даваа: хүнд өгсүүр + урт уруу", wave: "Долгионт: өгсүүр, уруу ээлжилнэ", curve: "Муруйтай уулын хэсэг" };
  function setup() {
    const kind = oneOf(P.prof, KIND, "pass"), Q = num(P.Q, 2000, 6000, 5000);
    pr = genProf(kind, seed); pr.kind = kind; pr.nW = Math.max(10, Math.round(Q / QW)); pr.Q = pr.nW * QW; pr.Ltr = LLOC + pr.nW * LW;
    ref = refRun(pr); S = trkState(pr); run = false; trace = new Array(Math.ceil(pr.L / 100) + 1).fill(-1); lastNv = 0; endN = 0;
    defs = [];
    pr.el.forEach((e, k) => { if (k) defs.push({ s: e.s0, t: "g", i: e.i, len: e.s1 - e.s0 }); });
    pr.cv.forEach((c) => defs.push({ s: c.s0, t: "c", R: c.R, v: c.v }));
    for (let s = 1000; s < pr.L; s += 1000) defs.push({ s, t: "k", km: s / 1000 });
    defs.sort((a, b) => a.s - b.s || (a.t < b.t ? -1 : 1)); defs.forEach((d, k) => { d.id = k; d.z = d.t === "k" ? 0.5 : d.t === "c" ? -0.25 : -0.55; });
    SG.forEach((q) => { q.id = -1; q.g.visible = false; });
    zRef = zAt(pr, S.s - pr.Ltr / 2); X.plotClear(); setChart(); dirty = true;
  }
  function setChart() {
    X.chartCfg({ x: "s, км", y: "v, км/ц", type: "line", series: [{ n: "v (жолоодлого)", c: "#2563eb" }, { n: "Хурдны хязгаар", c: "#dc2626" }, { n: "Жишиг (автомат)", c: "#94a3b8" }], xr: [0,
      +(pr.L / 1000).toFixed(1)], yr: [0, 100], lines: [] });
    const lp = []; for (let s = 0; s <= pr.L; s += 100) lp.push([+(s / 1000).toFixed(2), limTrain(pr, s, s)]);
    X.plotSet(1, lp); const tp = []; trace.forEach((v, j) => { if (v >= 0) tp.push([+(j / 10).toFixed(2), v]); }); X.plotSet(0, tp);
    X.plotSet(2, S && S.done ? ref.vs : []);
  }
  const sOf = (x) => S.s + (x - XHd) / KX, xOf = (s) => XHd + (s - S.s) * KX;
  const yOf = (s) => clamp(Y0 + KY * (zAt(pr, s) - zRef), 0.2, 2.6);
  const ys = new Float32Array(NC);
  function drawSign(q, d) {
    const c = q.c, W = 192, H = 124; c.clearRect(0, 0, W, H);
    if (d.t === "g") { c.fillStyle = "#f8fafc"; rr(c, 4, 4, W - 8, H - 8, 10); c.fill(); c.strokeStyle = "#0f172a"; c.lineWidth = 4; c.stroke();
      line(c, 20, d.i > 0 ? H - 30 : d.i < 0 ? 30 : H / 2, W - 20, d.i > 0 ? 30 : d.i < 0 ? H - 30 : H / 2, "#0f172a", 7);
      txt(c, d.i ? `${d.i > 0 ? "+" : "−"}${Math.abs(d.i)}‰` : "0", W * 0.3, d.i < 0 ? H * 0.72 : H * 0.3, { f: F(34, 900), a: "center", c: d.i > 0 ? "#9a3412" : d.i < 0 ? "#1d4ed8" : "#0f172a" });
      txt(c, `${d.len} м`, W * 0.7, d.i < 0 ? H * 0.28 : H * 0.74, { f: F(26, 800), a: "center" }); }
    else if (d.t === "c") { c.fillStyle = "#fde68a"; rr(c, 4, 4, W - 8, H - 8, 10); c.fill(); c.strokeStyle = "#b91c1c"; c.lineWidth = 6; c.stroke();
      txt(c, `R ${d.R} м`, W / 2, 36, { f: F(30, 900), a: "center" }); txt(c, `${d.v} км/ц`, W / 2, 86, { f: F(34, 900), a: "center", c: "#b91c1c" }); }
    else { c.fillStyle = "#ffffff"; rr(c, 40, 10, W - 80, H - 20, 8); c.fill(); c.strokeStyle = "#0f172a"; c.lineWidth = 4; c.stroke(); txt(c, `${d.km}`, W / 2, H / 2, { f: F(48, 900), a: "center" }); }
    q.tex.needsUpdate = true;
  }
  function draw3D(dt) {
    if (!pr) return;
    zRef += (zAt(pr, S.s - pr.Ltr / 2) - zRef) * Math.min(1, dt * 2);
    for (let c = 0; c < NC; c++) ys[c] = yOf(sOf(X0 + c * DX));
    for (let c = 0; c < NC; c++) {
      const x = X0 + c * DX, s = sOf(x), y = ys[c], e = s < 0 ? null : pr.el[elIx(pr, s)], gi = e ? e.i : 0, band = gi > 1 ? CE.up : gi < -1 ? CE.dn : CE.lv;
      let inC = false; for (const q of pr.cv) if (s >= q.s0 && s < q.s1) { inC = true; break; }
      const top = inC ? CE.cur : CE.bal, dy = (ys[Math.min(NC - 1, c + 1)] - ys[Math.max(0, c - 1)]) / (2 * DX), nl = Math.hypot(dy, 1);
      for (let r = 0; r < NR; r++) {
        const o = (c * NR + r) * 3, yy = r === 0 ? 0.02 : r < 3 ? y - 0.1 : y, cc = r === 0 ? CE.soil2 : r === 1 ? CE.soil : r < 4 ? band : top;
        ep[o] = x; ep[o + 1] = yy; ep[o + 2] = r === 5 ? ZB : ZF; ec[o] = cc[0]; ec[o + 1] = cc[1]; ec[o + 2] = cc[2];
        if (r < 4) { en[o] = 0; en[o + 1] = 0; en[o + 2] = 1; } else { en[o] = -dy / nl; en[o + 1] = 1 / nl; en[o + 2] = 0; }
      }
      for (let rl = 0; rl < 2; rl++) { const zr = rl ? 0.09 : -0.09, o = (c * 4 + rl * 2) * 3; rp[o] = x; rp[o + 1] = y + 0.004; rp[o + 2] = zr; rp[o + 3] = x; rp[o + 4] = y + 0.04; rp[o + 5] = zr; }
    }
    eg.attributes.position.needsUpdate = eg.attributes.normal.needsUpdate = eg.attributes.color.needsUpdate = true; rgN.attributes.position.needsUpdate = true;
    // дэр мод (12 м тутам, зам дагуу гүйнэ)
    const s0 = Math.ceil(sOf(X0) / 12) * 12;
    for (let k = 0; k < NC; k++) { const s = s0 + k * 12, x = xOf(s); if (x > X0 + 15.2) { hide(slp, k); continue; } const sl = Math.atan(KY / KX * (zAt(pr, s + 6) - zAt(pr, s - 6)) / 12);
      put3(slp, k, x, yOf(s) - 0.004, 0, 1, 1, 1, 0, 0, sl); }
    U(slp);
    // галт тэрэг
    let off = 0;
    for (let j = 0; j < NCAR; j++) {
      const isL = j < 2, len = isL ? LLOC / 2 : LW; if (!isL && j - 2 >= pr.nW) { hide(cars, j); continue; }
      const sc = S.s - off - len / 2; off += len; const x = xOf(sc);
      if (x < X0 - 0.1 || x > X0 + 15.3) { hide(cars, j); continue; }
      const sl = Math.atan(KY / KX * (zAt(pr, sc + len / 2) - zAt(pr, sc - len / 2)) / len);
      put3(cars, j, x, yOf(sc) + 0.035, 0, len * KX * 0.93, isL ? 0.2 : 0.15, isL ? 0.2 : 0.18, 0, 0, sl); cars.setColorAt(j, isL ? cLoco : j % 2 ? cWag : cWag2);
    }
    U(cars); hdA.position.set(xOf(S.s), yOf(S.s) + 0.3, 0);
    // тэмдгүүд
    const sL = sOf(X0 - 0.2), sR = sOf(X0 + 15.4);
    for (const d of defs) {
      if (d.s < sL || d.s > sR) continue; const q = SG[d.id % NS];
      if (q.id !== d.id) { q.id = d.id; drawSign(q, d); }
      q.g.visible = true; q.g.position.set(xOf(d.s), yOf(d.s), d.z);
    }
    for (const q of SG) { const d = defs[q.id]; if (!d || d.s < sL || d.s > sR) q.g.visible = false; }
    gV.set(S.v); gL.set(S.pl); gC.set(S.pc);
  }
  function drawBoard() {
    if (!pr) return;
    brd.scr.set((c, W, H) => {
      const L0 = 60, R0 = W - 20, xs = (s) => L0 + (R0 - L0) * s / pr.L, vT = 44, vB = H * 0.56, pT = H * 0.64, pB = H - 34;
      let zmin = 0, zmax = 0; for (const e of pr.el) { const z1 = e.z0 + e.i * (e.s1 - e.s0) / 1000; zmin = Math.min(zmin, e.z0, z1); zmax = Math.max(zmax, e.z0, z1); }
      const yz = (z) => pB - (pB - pT) * (z - zmin) / Math.max(1, zmax - zmin), yv = (v) => vB - (vB - vT) * v / 100;
      txt(c, `${KN[pr.kind]} · ${nf(pr.L / 1000, 1)} км · Q ${grp(pr.Q)} т (${pr.nW} вагон, ${Math.round(pr.Ltr)} м)`, L0, 22, { f: F(22, 800), c: "#93c5fd" });
      for (let v = 0; v <= 100; v += 20) { line(c, L0, yv(v), R0, yv(v), "rgba(148,163,184,.18)", 1); txt(c, `${v}`, L0 - 8, yv(v), { f: F(15, 700), c: "#94a3b8", a: "right" }); }
      pr.cv.forEach((q) => { c.fillStyle = "rgba(212,180,90,.2)"; c.fillRect(xs(q.s0), vT, Math.max(2, xs(q.s1) - xs(q.s0)), pB - vT); });
      c.strokeStyle = "#ef4444"; c.lineWidth = 3; c.beginPath(); for (let s = 0; s <= pr.L; s += 50) { const y = yv(limTrain(pr, s, s)); s ? c.lineTo(xs(s), y) : c.moveTo(xs(s), y); } c.stroke();
      if (S.done && ref) { c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath(); ref.vs.forEach(([sk, v], j) => j ? c.lineTo(xs(sk * 1000),
        yv(v)) : c.moveTo(xs(sk * 1000), yv(v))); c.stroke(); c.setLineDash([]); }
      c.strokeStyle = "#38bdf8"; c.lineWidth = 3; c.beginPath(); let on = false; trace.forEach((v, j) => { if (v < 0) { on = false; return; } const x = xs(j * 100), y = yv(v); if (on) c.lineTo(x,
        y); else c.moveTo(x, y); on = true; }); c.stroke();
      c.fillStyle = "rgba(100,116,139,.45)"; c.beginPath(); c.moveTo(xs(0), pB); for (const e of pr.el) c.lineTo(xs(e.s0), yz(e.z0)); const eL = pr.el[pr.el.length - 1];
      c.lineTo(xs(eL.s1), yz(eL.z0 + eL.i * (eL.s1 - eL.s0) / 1000)); c.lineTo(xs(pr.L), pB); c.closePath(); c.fill();
      pr.el.forEach((e) => { if (Math.abs(e.i) >= 5 && (e.s1 - e.s0) > 600) txt(c, `${e.i > 0 ? "+" : "−"}${Math.abs(e.i)}`, xs((e.s0 + e.s1) / 2), yz(e.z0 + e.i * (e.s1 - e.s0) / 2000) - 14,
        { f: F(16, 800), c: e.i > 0 ? "#fdba74" : "#93c5fd", a: "center" }); });
      const xh = xs(S.s), xt = xs(Math.max(0, S.s - pr.Ltr)); c.fillStyle = "#facc15"; c.fillRect(xt, pB - 6, Math.max(3, xh - xt), 8); line(c, xh, vT, xh, pB, "rgba(250,204,21,.7)", 2);
      txt(c, "v, км/ц", L0 + 4, vT + 12, { f: F(15, 700), c: "#94a3b8" }); txt(c, "профайл, ‰", L0 + 4, pT + 4, { f: F(15, 700), c: "#94a3b8" });
      txt(c, `${nf(S.s / 1000, 2)} км · ${nf(S.v, 0)} км/ц · хязгаар ${S.lim} · iэ ${nf(S.iE, 1)}‰`, R0, H - 14, { f: F(18, 800), c: "#fde68a", a: "right" });
    });
  }
  /* ---- удирдлага ---- */
  function notch(d) { if (d > 0 && (S.pc > 0.3 || S.r > 0 || S.emg)) { X.note("Тоормос суллаагүй үед хянагчийг нэмэхгүй (зүтгэлт ба тоормос зэрэг хориотой)", true); return; } S.k = clamp(S.k + d, 0, TE.np); X.step(1); }
  function brake(stage) {
    if (stage < 0) { S.r = 0; S.emg = false; X.note("Кран II: сулласан — ачааны галт тэрэг удаан суллагдаж, нөөц сав ~1 мин цэнэглэгдэнэ"); return; }
    S.emg = false; S.k = 0;
    if (S.r === 0 && S.par < 4.75) { S.nex++; X.note(`Нөөц сав бүрэн цэнэглэгдээгүй (${nf(S.par, 2)} бар) — тоормос сул байна (шавхагдал)`, true); }
    S.r = S.r === 0 ? 0.6 : Math.min(1.5, +(S.r + 0.3).toFixed(1)); X.step(2);
  }
  function startStop() {
    if (S.done) { S = trkState(pr); trace.fill(-1); X.plotSet(0, []); X.plotSet(2, []); lastNv = 0; endN = 0; X.result(null); }
    run = !run; if (run) X.step(0); X.note(run ? "Явж байна — хянагчаар хурд авч, профайлын дагуу жолоодоорой" : "Түр зогсоолоо");
  }
  function finish() {
    run = false; const sc = score();
    X.row([`#${X.rows.length + 1}`, KN[pr.kind].split(":")[0], pr.Q, S.stalled ? "суусан" : +nf(S.t / 60, 1), +nf(ref.t / 60, 1), Math.round(S.fuel), Math.round(ref.fuel), S.nv, S.nex, sc.sc]);
    X.note(S.stalled ? "Галт тэрэг өгсүүрт суулаа — туслах илчит тэрэг шаардлагатай. Өгсүүрийн өмнө хурдаа авах хэрэгтэй" :
      `Хэсгийг туулав: ${nf(S.t / 60, 1)} мин, түлш ${Math.round(S.fuel)} кг (жишиг ${nf(ref.t / 60, 1)} мин, ${Math.round(ref.fuel)} кг)`, S.stalled);
    setChart(); dirty = true; X.step(4); X.sync();
  }
  function score() {
    const fin1 = S.done && !S.stalled, tr = fin1 ? S.t / Math.max(1, ref.t) : 9, fr = fin1 ? S.fuel / Math.max(1, ref.fuel) : 9;
    const R = [["Хэсгийг суулгүй туулсан", fin1, 30], [`Хурдны хязгаар зөрчөөгүй (${S.nv} удаа)`, S.done && S.nv === 0, 25, S.done && S.nv === 1 ? 12 : 0],
      [`Хугацаа ≤ жишгийн 110% (${fin1 ? nf(tr * 100, 0) : "—"}%)`, tr <= 1.1, 15, tr <= 1.25 ? 7 : 0], [`Түлш ≤ жишгийн 110% (${fin1 ? nf(fr * 100, 0) : "—"}%)`, fr <= 1.1, 15, fr <= 1.25 ? 7 : 0],
      [`Хүнд өгсүүрийг ≥ 15 км/ц-аар давсан (бага хурд ${S.vmH < 999 ? nf(S.vmH, 0) : "—"})`, fin1 && (pr.heavy < 0 || S.vmH >= 15), 10],
      [`Тоормосны нөөц шавхаагүй (${S.nex} удаа)`, S.done && S.nex === 0, 5]];
    return { R, sc: R.reduce((a, r) => a + (r[1] ? r[2] : r[3] || 0), 0) };
  }
  function summary() {
    if (!S.done) { X.note("Эхлээд хэсгийг бүрэн туулна уу — дүгнэлт аяллын дараа гарна", true); return; }
    const { R, sc } = score(); X.step(4);
    X.result(`<b>Замын нөхцөлийн дүгнэлт — ${sc}/100</b> (${esc(KN[pr.kind])}, ${nf(pr.L / 1000, 1)} км, Q = ${grp(pr.Q)} т)<br>` +
      R.map((r) => `${ok(r[1])} ${esc(r[0])} — ${r[1] ? r[2] : r[3] || 0}/${r[2]}`).join("<br>") +
      `<br>Хугацаа ${nf(S.t / 60, 1)} мин (жишиг ${nf(ref.t / 60, 1)}), түлш ${Math.round(S.fuel)} кг (жишиг ${Math.round(ref.fuel)}), хязгаараас дээш явсан зам ${Math.round(S.dov)} м.` +
      `<br><small>Жишиг — автомат жолооч: хязгаараас 3 км/ц доош, муруйн өмнө урьдчилан бууруулна, уруу замд нэг шатаар (0.6 бар) зохицуулна (сургалтын).</small>`);
  }
  const I = {
    title: "Замын нөхцөлийн симулятор: өгсүүр, уруу, муруй дээр жолоодох техник",
    goal: "15–25 км-ийн <b>замын профайл</b> (өгсүүр, уруу, муруй) дээр ачааны галт тэрэг жолоодож: <b>хүнд өгсүүрийн өмнө хурд авч</b> кинетик энергиэр давах, <b>урт уруу замд</b> " +
      "зохицуулах (шатлалтай) тоормослолтоор хурдыг барих, <b>муруйн хурдны хязгаарыг</b> бүх бүрэлдэхүүнээр сахих; хугацаа, түлшээ автомат жишиг жолоочтой харьцуулах.",
    kit: ["Илчит тэрэг 2ТЭ116 (2×2250 кВт, Fкр = 506 кН, vр = 24.2 км/ц — сургалтын)", "Ачаатай хагас вагон 93 т, Q = 2000–6000 т",
      "Машинистын кран №395 (II — суллах, V — тоормослох, IV — барих, VI — яаралтай), туслах кран №254",
      "Агаар хуваарилагч (тэгш горим), тооцоот θр = 0.33", "Замын профайл: налуу заагч, муруйн хурдны хязгаар, км багана", "Хурд хэмжүүр, ТМ, ТЦ-ийн манометр"],
    theory: "<p><b>Хөдөлгөөний тэгшитгэл:</b> dv/dt = (F<sub>к</sub> − W − B)/(m(1 + γ)), W = (P·w<sub>0</sub>′ + Q·w<sub>0</sub>″ + (P + Q)(i<sub>э</sub> + w<sub>r</sub>))·g; " +
      "i<sub>э</sub> — бүрэлдэхүүний уртаар дундажласан налуу (‰), w<sub>r</sub> = 700/R. " +
      "Зүтгэх хүч барьцалдалтаар хязгаарлагдана: F ≤ ψ<sub>к</sub>·P·g, ψ<sub>к</sub> = 0.118 + 5/(27.5 + v) (элсээр ≈ +20%).</p>" +
      "<p><b>Хүнд өгсүүр:</b> тооцоот өгсүүрээс их налуутай хэсгийг тэнцвэрийн хурдаар давж чадахгүй — " +
      "кинетик энерги Δh = (v<sub>1</sub>² − v<sub>2</sub>²)(1 + γ)/2g-ийг ашиглана: өмнөх тэгш, уруу хэсэгт хязгаарт ойр хурд авч, өгсүүрт бүрэн позицоор орно. " +
      "Хурд ≈ 0 болж, хөдлөх хүч (элстэй) хүрэлцэхгүй бол галт тэрэг <b>сууна</b>.</p>" +
      "<p><b>Уруу зам:</b> i &lt; −w<sub>0</sub> үед галт тэрэг өөрөө хурдална. " +
      "Зохицуулах тоормослолт: эхний шат 0.6–0.7 бар, дараагийнх 0.3 бар; суллахад ачааны галт тэрэг удаан суллагдаж, нөөц сав ~1 мин цэнэглэгдэнэ. " +
      "Хэтэрхий эрт дахин тоормослоход нөөц сав дутуу цэнэгтэй — ТЦ-ийн даралт бага (<b>шавхагдал</b>, истощение). Урт уруу замд уулын горимтой агаар хуваарилагчаар шатлан суллана (энд тэгш горим).</p>" +
      "<p><b>Муруй:</b> v<sub>max</sub> = √(R(a<sub>нп</sub> + g·h/s)) (сургалтын: a<sub>нп</sub> ≤ 0.3 м/с², h = 60 мм, s = 1600 мм); хязгаар галт тэрэгний сүүл муруйгаас гартал үйлчилнэ. " +
      "Тоормосны хүч B = 1000·φ<sub>кр</sub>·θ<sub>р</sub>·β, φ<sub>кр</sub> = 0.27(v + 100)/(5v + 100). Бүх тоо — сургалтын.</p>",
    safety: "Хурдны хязгаарыг (муруй, хэсгийн) галт тэрэгний сүүл хүртэл сахина. Зүтгэлттэй үед галт тэрэгний тоормос хэрэглэхгүй — эхлээд хянагчийг 0 болгоно. " +
      "Уруу замд нөөц сав цэнэглэгдэх хугацааг хүлээлгүйгээр дахин тоормослохгүй; хурд хязгаараас хэтэрч эхэлбэл даруй гүнзгий тоормослож, шаардлагатай бол яаралтай тоормос (VI). " +
      "Өгсүүрт суусан бол галт тэрэгийг бэхэлж, туслах илчит тэрэг дуудна — ухрахгүй.",
    steps: ["Профайлыг самбараас уншиж хүнд өгсүүр, урт уруу, муруйг тодорхойл; «Эхлүүлэх»", "Хянагчаар хурд авч, хүнд өгсүүрийн өмнө хязгаарт ойр хурдтай ор (кинетик энерги)",
      "Урт уруу замд эхний шат 0.6 бар, шаардлагатай бол нэмэх; суллаад нөөц сав цэнэглэгдэхийг хүлээ", "Муруйн өмнө хурдаа урьдчилан бууруулж, сүүл гартал хязгаарыг сахи",
        "Хэсгийг туулаад жишигтэй харьцуулж «Дүгнэлт»"],
    params: [{ k: "prof", n: "Профайл", opts: KIND.map((k) => [k, KN[k]]), v: "pass" }, { k: "Q", n: "Бүрэлдэхүүний жин Q", u: "т", min: 2000, max: 6000, step: 100, v: 5000 },
      { k: "spd", n: "Хугацааны хурдасгал", u: "×", min: 1, max: 12, step: 1, v: 6 }],
    actions: [{ k: "go", n: "Эхлүүлэх / түр зогсоох", icon: "play", pri: true }, { k: "n+", n: "Хянагч +", icon: "plus" }, { k: "n-", n: "Хянагч −", icon: "minus" }, { k: "n0", n: "Хянагч 0", icon: "stop" },
      { k: "b+", n: "Тоормос: шат (кран V → IV)", icon: "arrow" }, { k: "b0", n: "Суллах (кран II)", icon: "reset" }, { k: "emg", n: "Яаралтай (VI)", icon: "zap" },
      { k: "aux", n: "Туслах тоормос №254", icon: "stop", hold: true }, { k: "sand", n: "Элс", icon: "drop", hold: true }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "s, км", y: "v, км/ц", type: "line", series: [{ n: "v (жолоодлого)", c: "#2563eb" }, { n: "Хурдны хязгаар", c: "#dc2626" }, { n: "Жишиг (автомат)", c: "#94a3b8" }] },
    cols: ["Аялал", "Профайл", "Q, т", "Хугацаа, мин", "Жишиг, мин", "Түлш, кг", "Жишиг, кг", "Хэтрэлт", "Шавхагдал", "Оноо"],
    view: { pos: [0.2, 7.6, 12.4], target: [0.2, 1.4, -0.4] },
    reset() { seed = newSeed(); setup(); X.clearRows(); X.result(null); },
    onParam(k) { if (k === "prof" || k === "Q") { setup(); X.note(`Шинэ хэсэг: ${KN[pr.kind]}, ${nf(pr.L / 1000, 1)} км, Q ${grp(pr.Q)} т`); } },
    onAction(k, down) {
      if (!S) return;
      if (k === "aux") { S.aux = down !== false; return; } if (k === "sand") { S.sand = down !== false; return; }
      if (k === "go") return startStop(); if (k === "chk") return summary();
      if (S.done) { X.note("Аялал дууссан — «Эхлүүлэх»-ээр дахин эхлүүлнэ", true); return; }
      if (k === "n+") notch(1); else if (k === "n-") notch(-1); else if (k === "n0") S.k = 0;
      else if (k === "b+") brake(1); else if (k === "b0") brake(-1); else if (k === "emg") { S.emg = true; S.k = 0; X.note("Яаралтай тоормос (VI): ТМ хоосорно — зогссоны дараа кран II-оор суллана", true); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!pr) return;
      if (run && !S.done) {
        const sim = dt * num(P.spd, 1, 12, 6), n = Math.max(1, Math.ceil(sim / 0.1));
        for (let i = 0; i < n && !S.done; i++) { trkStep(S, pr, sim / n); const j = Math.floor(S.s / 100); if (j >= 0 && j < trace.length && trace[j] < 0) trace[j] = +S.v.toFixed(1); }
        if (S.nv > lastNv) { lastNv = S.nv; X.note(`Хурдны хязгаар хэтрэв: ${nf(S.v, 0)} > ${S.lim} км/ц`, true); }
        if (S.slip && (warnT -= dt) < 0) { warnT = 3; X.note("Хий эргэлт (боксование) — позицийг бууруулж элс цацна уу", true); }
        if (S.done && !endN) { endN = 1; finish(); }
        if (gL5(dt)) { const tp = []; trace.forEach((v, j) => { if (v >= 0) tp.push([+(j / 10).toFixed(2), v]); }); X.plotSet(0, tp); }
        dirty = true;
      }
      draw3D(dt);
      if (g10(dt)) hl.set(`${nf(S.v, 0)} / ${S.lim} км/ц · ПК ${S.k}${S.pc > 0.2 ? ` · ТЦ ${nf(S.pc, 1)}` : ""}`);
      if (dirty && g3(dt)) { dirty = false; drawBoard(); }
    },
    read() {
      if (!S) return [];
      return [["Хурд / хязгаар", `${nf(S.v, 1)} / ${S.lim}`, "км/ц"], ["Хянагчийн позиц", `${S.k} / ${TE.np}`], ["ТМ / ТЦ", `${nf(S.pl, 2)} / ${nf(S.pc, 2)}`, "бар"], ["Нөөц сав", nf(S.par, 2), "бар"],
        ["Налуу iэ / муруй wr", `${nf(S.iE, 1)} / ${nf(S.wr, 2)}`, "‰"], ["Зам", `${nf(S.s / 1000, 2)} / ${nf(pr.L / 1000, 1)}`, "км"], ["Хугацаа", nf(S.t / 60, 1), "мин"],
        ["Түлш", nf(S.fuel, 0), "кг"], ["Зөрчил · шавхагдал", `${S.nv} · ${S.nex}`]];
    },
    busy: () => run,
    snap() {
      const R = (v, d = 6) => +(+v).toFixed(d);
      return { seed, run, S: { s: R(S.s), v: R(S.v), t: R(S.t), fuel: R(S.fuel), k: S.k, r: S.r, emg: S.emg, pl: R(S.pl), par: R(S.par), pc: R(S.pc), pcl: R(S.pcl), app: S.app,
        done: S.done, st: S.stalled, nv: S.nv, ov: S.ov, dov: R(S.dov), nex: S.nex, vmH: R(Math.min(S.vmH, 999)) }, tr: trace.map((v) => Math.round(v)) };
    },
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.seed, 1, 4294967295, seed); setup();
      const q = s.S && typeof s.S === "object" ? s.S : {};
      Object.assign(S, { s: num(q.s, 0, pr.L + 50, S.s), v: num(q.v, 0, 140, 0), t: num(q.t, 0, 1e6, 0), fuel: num(q.fuel, 0, 1e6, 0), k: int(q.k, 0, TE.np, 0), r: num(q.r, 0, 1.5, 0), emg: q.emg === true,
        pl: num(q.pl, 0, 5.5, 5), par: num(q.par, 0, 5.5, 5), pc: num(q.pc, 0, 4.5, 0), pcl: num(q.pcl, 0, 4.5, 0), app: q.app === true, done: q.done === true, stalled: q.st === true,
        nv: int(q.nv, 0, 999, 0), ov: q.ov === true, dov: num(q.dov, 0, 1e6, 0), nex: int(q.nex, 0, 999, 0), vmH: num(q.vmH, 0, 999, 999) });
      const tr = arr(s.tr, trace.length); for (let j = 0; j < trace.length; j++) trace[j] = j < tr.length ? num(tr[j], -1, 140, -1) : -1;
      lastNv = S.nv; endN = S.done ? 1 : 0; run = s.run === true && !S.done; zRef = zAt(pr, S.s - pr.Ltr / 2);
      const st = S.s - pr.Ltr; S.lim = limTrain(pr, S.s, st); S.iE = (zAt(pr, S.s) - zAt(pr, st)) / pr.Ltr * 1000; S.wr = wrTrain(pr, S.s, st);
      setChart(); dirty = true;
    },
    dispose() { SG.forEach((q) => q.tex.dispose()); },
  };
  return I;
};

/* ======================= wx — цаг агаарын нөхцөл: барьцалдалт, харагдах зай → тоормосны зай, аюулгүй хурд ======================= */
const WXK = ["dry", "rain", "fog", "snow", "cold", "leaf"];
const WXN = { dry: "Хуурай, цэлмэг", rain: "Бороо, нойтон төмөр зам", fog: "Өтгөн манан", snow: "Цасан шуурга, хунгар", cold: "Хүйтэн −40 °C", leaf: "Навч, тосон бохирдол" };
const WXS = { dry: "Хуурай", rain: "Бороо", fog: "Манан", snow: "Цас", cold: "−40 °C", leaf: "Навч/тос" };
// ψ — тоормослох үеийн барьцалдалт; vis — дохио харагдах зай [мин, макс] м (seed); mv — агаарын харагдац (0 → vis); sh — колодкийн үрэлтийн коэфф.;
// tp — тоормос бэлтгэх нэмэлт хугацаа (с); ws — нэмэлт эсэргүүцэл (хунгар, өтгөрсөн тос; Н/кН); th — θр-ийн коэфф. (шугамын нягтрал муудсан) — бүгд сургалтын утга
const WXP = {
  dry: { psi: 0.22, vis: [1000, 1400], mv: 30000, sh: 1, tp: 0, ws: 0, th: 1, T: 15, bg: "#a8a091", fc: "#dfe6ec" },
  rain: { psi: 0.1, vis: [600, 900], mv: 2500, sh: 0.85, tp: 0, ws: 0, th: 1, T: 8, bg: "#7a756c", fc: "#a9b4bf" },
  fog: { psi: 0.14, vis: [120, 300], mv: 0, sh: 0.95, tp: 0, ws: 0, th: 1, T: 3, bg: "#8f8b83", fc: "#d3d9de" },
  snow: { psi: 0.08, vis: [200, 450], mv: 0, sh: 0.8, tp: 1, ws: 1.5, th: 1, T: -12, bg: "#e4e9ee", fc: "#eef2f6" },
  cold: { psi: 0.18, vis: [700, 1000], mv: 4000, sh: 0.95, tp: 3, ws: 0.4, th: 0.88, T: -40, bg: "#d3dce4", fc: "#e2e9ef" },
  leaf: { psi: 0.035, vis: [900, 1200], mv: 30000, sh: 1, tp: 0, ws: 0, th: 1, T: 9, bg: "#9b8462", fc: "#dfe6ec" },
};
const WTR = 3; // жолоочийн хариу үйлдэл, с (сургалтын)
// тоормосны зай (ПТР-ийн интервалын арга, 1 км/ц алхам): bт > барьцалдалт → юз (гулсалт), bт = 0.75·1000·ψ
function wxStop(c, v0, ic) {
  const P = WXP[c] || WXP.dry, th = THR * P.th;
  const bAt = (v) => { const bd = 1000 * th * phiK(v) * P.sh, bl = 1000 * P.psi * (1.15 - 0.0035 * v); return bd <= bl ? [bd, 0] : [0.75 * bl, 1]; };
  const b0 = bAt(v0)[0], tp = clamp(7 - 10 * ic / Math.max(5, b0), 4, 14) + P.tp, Sp = v0 / 3.6 * (WTR + tp);
  let Sd = 0, t = WTR + tp, sl = 0; const pts = [[0, 0, v0], [t, Sp, v0]];
  for (let v = Math.round(v0); v > 0; v--) {
    const vk = v - 1, [b, s] = bAt(v - 0.5), den = Math.max(1, b + wCar(v - 0.5) + P.ws + ic);
    Sd += 4.17 * (v * v - vk * vk) / den; t += (1 / 3.6) / (den * GW / 1060); sl |= s; pts.push([t, Sp + Sd, vk]);
  }
  return { Sp, Sd, St: Sp + Sd, tp, sl: !!sl, pts };
}
function wxSafe(c, D, ic) { let vs = 0; for (let v = 10; v <= 100; v += 5) { if (wxStop(c, v, ic).St > D) break; vs = v; } return vs; }
const ubtn = (k, n, o = {}) => `<button type="button" class="lab-btn${o.on ? " on" : ""}" data-act="${k}" style="min-height:34px;padding:5px 9px;font-size:12.5px"` +
  `${o.pr != null ? ` aria-pressed="${o.pr}"` : ""}><span>${n}</span></button>`;
M.wx = (X) => {
  const P = X.p, low = isLow(), K = stockKit(X), S = 0.1, NWG = 2, ZT = 0.35, XF = -0.4, GA = 1.52 * S, LN = Math.log(1 + 3800 / 80);
  // зай (м) → x: урагш логарифм масштаб, хэтэрсэн бол галт тэрэгний дагуу шахаж харуулна
  const mp = (d) => d >= 0 ? XF + 0.2 + 6.7 * Math.log(1 + d / 80) / LN : d > -30 ? XF + 0.2 + d * S : XF - 0.1 - 5.6 * (1 - Math.exp((d + 30) / 250));
  const imp = (x) => 80 * (Math.exp(Math.max(0, x - XF - 0.2) * LN / 6.7) - 1);
  const wrap = (x, L) => ((x % L) + L) % L, rv = rng(0x5eed77);
  /* ---- 3D: суурь, зам, мод ---- */
  const gm = own(X, "#a8a091", { r: 0.95 }); X.add(new T.Mesh(boxG(16.4, 0.03, 7.0), gm), 0, -0.03, 0);
  X.add(X.box(16.4, 0.02, GA * 2.6, "#8b857a", { r: 0.95 }), 0, 0, ZT);
  for (const s of [-1, 1]) X.add(X.box(16.4, 0.016, 0.012, "#a1a1aa", { m: 0.8, r: 0.35 }), 0, 0.026, ZT + s * GA / 2);
  const NSL = 252, SP = 0.065, slp = imesh(X, boxG(0.026, 0.01, GA * 1.8), X.mat("#5b4636", { r: 0.9 }), NSL);
  const NT = low ? 18 : 30, crG = new T.ConeGeometry(0.26, 0.72, 7); crG.translate(0, 0.6, 0);
  const crown = imesh(X, crG, own(X, "#ffffff", { r: 0.85 }), NT, null, "#3f7a3a"), trunk = imesh(X, gCy(0.035, 0.26, 0, 0, 0, 6), X.mat("#5b4030", { r: 0.9 }), NT);
  const TRS = []; for (let i = 0; i < NT; i++) { const fr = i % 4 === 3; TRS.push({ x: rv() * 16.2, z: fr ? 2.0 + rv() * 1.0 : -1.15 - rv() * 1.3, s: fr ? 0.4 + rv() * 0.2 : 0.75 + rv() * 0.55 }); }
  X.tag(crown, "Замын дагуух мод — хөдөлгөөний хурдыг харуулна");
  const NDR = 30, drf = imesh(X, new T.SphereGeometry(0.3, 10, 6), X.mat("#f8fafc", { r: 0.9 }), NDR), DR = [];
  for (let i = 0; i < NDR; i++) { const on = i % 5 === 0; DR.push({ x: rv() * 16.2, z: on ? ZT : ZT + (rv() < 0.5 ? -1 : 1) * (0.25 + rv() * 0.4), sx: 0.8 + rv(), sy: on ? 0.12 : 0.2 + rv() * 0.15,
    sz: on ? 0.9 : 0.6 + rv() * 0.5 }); }
  X.tag(drf, "Цасан хунгар: хөдөлгөөний нэмэлт эсэргүүцэл, барьцалдалт буурна");
  const NLV = low ? 90 : 170, lfG = new T.CircleGeometry(0.055, 5); lfG.rotateX(-Math.PI / 2);
  const lvs = imesh(X, lfG, own(X, "#ffffff", { r: 0.8, side: true }), NLV, null, "#c2410c"), LV = [];
  for (let i = 0; i < NLV; i++) { LV.push({ x: rv() * 16.2, z: ZT + (rv() - 0.5) * (i % 3 ? 0.3 : 1.4), r: rv() * TAU }); lvs.setColorAt(i, X.col(["#c2410c", "#d97706", "#a16207", "#7c2d12"][i % 4])); }
  X.tag(lvs, "Төмөр замын толгой дээрх навч, тосон бохирдол: барьцалдалт эрс буурч, тоормослоход юз (гулсалт) үүснэ");
  const NPD = 16, pdG = new T.CircleGeometry(0.22, 18); pdG.rotateX(-Math.PI / 2);
  const pud = imesh(X, pdG, own(X, "#475569", { r: 0.08, m: 0.5, op: 0.7 }), NPD), PD = [];
  for (let i = 0; i < NPD; i++) PD.push({ x: rv() * 16.2, z: ZT + (rv() < 0.5 ? -1 : 1) * (0.35 + rv() * 1.2), s: 0.6 + rv() * 1.2 });
  // галт тэрэг: 2ТЭ116 + хагас вагонууд
  const LC = K.loco2(); LC.g.scale.setScalar(S); X.add(LC.g, XF - LOCO.len * S / 2, 0, ZT);
  X.tag(LC.g, "Ачааны галт тэрэг: 2ТЭ116 + ачаатай вагонууд (θр = 0.33, чугун колодк — сургалтын)");
  for (let j = 0; j < NWG; j++) { const w = K.wagon("gon"); w.g.scale.setScalar(S); X.add(w.g, XF - LOCO.len * S - (j + 0.5) * LW * S, 0, ZT); }
  const WX0 = []; // дугуйн x (оч гаргах)
  for (const sc of [-1, 1]) for (const b of [-4.6, 4.6]) for (const a of [-1.85, 0, 1.85]) WX0.push(XF - LOCO.len * S / 2 + (sc * LOCO.sec / 2 + b + a) * S);
  for (let j = 0; j < NWG; j++) for (const b of [-4.33, 4.33]) for (const a of [-0.925, 0.925]) WX0.push(XF - LOCO.len * S - (j + 0.5) * LW * S + (b + a) * S);
  const hdA = new T.Object3D(); hdA.position.set(XF - 0.9, 0.78, ZT); X.g.add(hdA); const hl = X.label("", hdA);
  // дохио: шар (анхааруулах) ба улаан (хориглох); гэрэлтэлт — sprite (манан дундуур харагдана)
  const lensG = new T.SphereGeometry(0.05, 14, 10), glowTex = (() => {
    const [cv, c] = canvas(128, 128), g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.22, "rgba(255,255,255,.6)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); return ctex(cv);
  })();
  function mkSig(hex, name, ay) {
    const g = new T.Group(), mast = X.cyl(0.03, 0.04, 1.0, "#e5e7eb", { m: 0.3, r: 0.5 }), head = X.rbox(0.16, 0.38, 0.14, 0.04, "#111827");
    head.position.y = 0.98; g.add(mast, head);
    const lm = own(X, hex, { e: hex, ei: 0.2 }), lens = new T.Mesh(lensG, lm); lens.position.set(-0.08, 1.25, 0); g.add(lens);
    const dark = new T.Mesh(lensG, X.mat("#1f2937")); dark.position.set(-0.08, 1.1, 0); g.add(dark);
    const gl = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: X.col(hex), blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
    gl.position.set(-0.12, 1.25, 0); gl.scale.setScalar(0.5); gl.renderOrder = 9; gl.visible = false; g.add(gl);
    const an = new T.Object3D(); an.position.y = ay; g.add(an); g.scale.setScalar(1.35); X.g.add(g); X.tag(head, name);
    return { g, lm, gl, lb: X.label("", an) };
  }
  const sgY = mkSig("#facc15", "Анхааруулах дохио (шар): дараагийн дохио хаалттай — зогсоход бэлтгэ", 1.45);
  const sgR = mkSig("#ef4444", "Хориглох дохио (улаан): галт тэрэг үүнээс өмнө зогсох ёстой", 1.85);
  const vmk = X.box(0.035, 0.012, 1.3, "#f8fafc", { e: "#f8fafc", ei: 0.5 }); X.add(vmk, 0, 0.012, ZT);
  const vmA = new T.Object3D(); vmA.position.set(0, 0.05, ZT + 0.75); X.g.add(vmA); const vml = X.label("", vmA);
  X.tag(vmk, "Харагдах зайн хил: дохио үүнээс ойр ирэхэд л жолоочид харагдана");
  // манан/харагдац: камерт харсан тунгалаг хавтгайнууд, зайгаар нягтрал өснө (ширээний масштаб — логарифм)
  const NP = 4, fogG = new T.PlaneGeometry(8.4, 3.0), FP = [];
  for (let k = 0; k < NP; k++) {
    const [cv, c] = canvas(256, 64), tex = ctex(cv), m = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide });
    const pl = new T.Mesh(fogG, m); pl.position.set(XF + 4.2, 1.5, 1.45 - k * 0.95); pl.renderOrder = 5; X.g.add(pl); FP.push({ pl, c, tex });
  }
  // самбар
  const brd = stand(X, 6.4, 2.45, 1.35, { px: 1024 }); X.add(brd.g, -3.55, 0, -2.85);
  X.tag(brd.scr.mesh, "Нөхцөлийн карт: барьцалдалт, харагдах зай, тоормосны зайн тооцоо (Sт = Sп + Sд), батлагдсан хурд");
  // бөөмс: цас, бороо, мөсөн талст, утаа/уур, навч, оч
  const NS = low ? 450 : 1000, pS = ptsys(X, NS), sS = new Float32Array(NS);
  for (let i = 0; i < NS; i++) { pS.pos.set([rv() * 16.4 - 8.2, rv() * 3.4, rv() * 7 - 3.5], i * 3); pS.pc.set([1, 1, 1], i * 3); pS.al[i] = 0.85; pS.sz[i] = 0.04 + rv() * 0.04; sS[i] = rv(); }
  const NR = low ? 350 : 800, rpos = new Float32Array(NR * 6), rg = new T.BufferGeometry(); rg.setAttribute("position", new T.BufferAttribute(rpos, 3));
  const rain = new T.LineSegments(rg, new T.LineBasicMaterial({ color: X.col("#b6c4d6"), transparent: true, opacity: 0.55, depthWrite: false })); rain.frustumCulled = false; X.g.add(rain);
  const RD = new Float32Array(NR * 3); for (let i = 0; i < NR; i++) RD.set([rv() * 16.4 - 8.2, rv() * 3.6, rv() * 7 - 3.5], i * 3);
  const NI = low ? 120 : 260, pI = ptsys(X, NI, { add: true }), sI = new Float32Array(NI);
  for (let i = 0; i < NI; i++) { pI.pos.set([rv() * 16.4 - 8.2, 0.2 + rv() * 3, rv() * 7 - 3.5], i * 3); pI.pc.set([0.85, 0.93, 1], i * 3); pI.sz[i] = 0.03 + rv() * 0.02; sI[i] = rv() * 9; }
  const NE = 90, pE = ptsys(X, NE), lE = new Float32Array(NE).fill(-1);
  const NL = low ? 80 : 160, pL = ptsys(X, NL), sL = new Float32Array(NL);
  for (let i = 0; i < NL; i++) { pL.pos.set([rv() * 16.4 - 8.2, rv() * 3, rv() * 7 - 3.5], i * 3); pL.pc.set(hex3(["#c2410c", "#d97706", "#a16207"][i % 3]), i * 3); pL.al[i] = 0.95; pL.sz[i] = 0.06; sL[i] = rv() * 9; }
  const NK = low ? 60 : 140, pK = ptsys(X, NK, { add: true }), lK = new Float32Array(NK).fill(-1), vK = new Float32Array(NK * 2);
  /* ---- төлөв ---- */
  let seed = 1, VIS = [], BLK = 1200, cf = [], ts = [], lt = null, an = null, off = 0, dirty = true, dIdle = 1500, tt = 0, lastPh = -1, kAcc = 0;
  const g3 = gate(4), g10 = gate(10), memo = new Map();
  const cond = () => oneOf(P.cond, WXK, "dry"), ciOf = (c) => Math.max(0, WXK.indexOf(c)), sigI = () => P.sig === "sight" ? 1 : 0;
  const vNow = () => Math.round(num(P.v, 10, 100, 80) / 5) * 5, icNow = () => int(P.ic, -8, 4, 0);
  const Dof = (ci, si) => VIS[ci] + (si ? 0 : BLK);
  const stop = (c, v, ic) => { const k = `${c},${v},${ic}`; if (!memo.has(k)) { if (memo.size > 400) memo.clear(); memo.set(k, wxStop(c, v, ic)); } return memo.get(k); };
  function gen() { const r = rng(seed); VIS = WXK.map((k) => { const [a, b] = WXP[k].vis; return Math.round(lerp(a, b, r()) / 10) * 10; }); BLK = 1000 + r.i(0, 8) * 50; }
  const idleD = () => { const c = cond(); return Math.max(Dof(ciOf(c), sigI()), stop(c, vNow(), icNow()).St) + 250; };
  function plan(L) {
    const [ci, v, si, ic] = L, c = WXK[ci], pl = stop(c, v, ic), D = Dof(ci, si), dr0 = Math.max(D, pl.St) + 250, tPre = (dr0 - D) / (v / 3.6);
    return { ci, c, v, si, ic, pl, D, dr0, tPre, T: tPre + pl.pts[pl.pts.length - 1][0] };
  }
  function at(q, t) { // → [улаан хүртэлх зай м, хурд км/ц, үе: 0 ойртох · 1 харсан · 2 тоормос · 3 зогссон]
    if (t < q.tPre) return [q.dr0 - q.v / 3.6 * t, q.v, 0];
    const u = t - q.tPre, A = q.pl.pts; if (u >= A[A.length - 1][0]) return [q.D - q.pl.St, 0, 3];
    let j = 1; while (j < A.length - 1 && A[j][0] < u) j++;
    const a = A[j - 1], b = A[j], f = clamp((u - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1);
    return [q.D - lerp(a[1], b[1], f), lerp(a[2], b[2], f), u < WTR ? 1 : 2];
  }
  function startTest() {
    if (an && an.ph === 1) { X.note("Туршилт явагдаж байна — дуусахыг хүлээнэ үү", true); return; }
    const c = cond(), ci = ciOf(c), v = vNow(), ic = icNow(), si = sigI();
    lt = [ci, v, si, ic]; const q = plan(lt); an = Object.assign(q, { ph: 1, t: 0, kT: clamp(q.T / 9, 1, 60) }); lastPh = 0;
    ts.push(lt.slice()); if (ts.length > 40) ts.shift();
    X.step(1); dirty = true; X.note(`Туршилт: ${WXN[c]}, v₀ = ${v} км/ц — дохио ${VIS[ci]} м-ээс харагдана, харсны дараа ${WTR} с-д кран шилжүүлнэ`);
  }
  function finish() {
    const q = an; q.ph = 2; q.t = q.T; const m = q.D - q.pl.St, good = m >= 0;
    X.row([ts.length, WXS[q.c], q.si ? "харагдах зай" : "автоблок", q.v, q.ic, Math.round(q.pl.Sp), Math.round(q.pl.Sd), Math.round(q.pl.St), q.D, Math.round(m), q.pl.sl ? "юз" : "—"]);
    X.note(good ? `Улаан дохионы өмнө ${Math.round(m)} м-т зогслоо: Sт = ${Math.round(q.pl.St)} м ≤ D = ${q.D} м` :
      `Улаан дохиог ${Math.round(-m)} м хэтэрлээ! Sт = ${Math.round(q.pl.St)} м > D = ${q.D} м — хурдаа бууруул`, !good);
    X.step(2); chart(); dirty = true; X.sync();
  }
  function confirm() {
    const c = cond(), ci = ciOf(c), v = vNow(), ic = icNow(), si = sigI();
    if (an && an.ph === 1) { X.note("Туршилт дуусахыг хүлээнэ үү", true); return; }
    if (!ts.some((t) => t[0] === ci && t[1] === v && t[2] === si && t[3] === ic)) { X.note(`Эхлээд ${v} км/ц-аар энэ нөхцөлд туршина уу («Туршилт»)`, true); return; }
    cf[ci] = [v, si, ic]; X.step(3); ui(); dirty = true; const m = Dof(ci, si) - stop(c, v, ic).St;
    X.note(`${WXN[c]}: ${v} км/ц батлагдлаа${m < 0 ? " — анхаар: энэ хурдаар улаан дохио хэтэрсэн!" : ""}`, m < 0);
  }
  function score() {
    const R = WXK.map((c, ci) => {
      const f = cf[ci]; if (!f || f.length < 3) return [`${WXN[c]}: батлаагүй`, false, 15, 0];
      const vs = wxSafe(c, Dof(ci, f[1]), f[2]), good = f[0] <= vs && f[0] >= vs - 10;
      return [`${WXN[c]}: ${f[0]} км/ц (аюулгүй дээд ${vs}; ${f[1] ? "харагдах зай" : "автоблок"}, i ${nf(f[2], 0)}‰)${f[0] > vs ? " — АЮУЛТАЙ" : good ? "" : " — хэт болгоомжтой"}`, good, 15, f[0] <= vs ? 7 : 0];
    });
    R.push(["«Харагдах зайгаар» горимд манан эсвэл цасан шуурганд туршсан", ts.some((t) => t[2] === 1 && (t[0] === 2 || t[0] === 3)), 10]);
    return { R, sc: R.reduce((a, r) => a + (r[1] ? r[2] : r[3] || 0), 0) };
  }
  function summary() {
    const { R, sc } = score(); X.step(4);
    X.result(`<b>Цаг агаарын нөхцөлийн дүгнэлт — ${sc}/100</b><br>` + R.map((r) => `${ok(r[1])} ${esc(r[0])} — ${r[1] ? r[2] : r[3] || 0}/${r[2]}`).join("<br>") +
      `<br><small>Аюулгүй хурд: Sт(v₀) ≤ D. Sт = Sп + Sд; Sп = v₀(tр + tп)/3.6, tр = ${WTR} с, tп = 7 − 10i/bт (+нөхцөлийн нэмэгдэл); ` +
      `Sд = Σ 4.17(vн² − vк²)/(1000θрφкр + w₀ + i); 1000θрφкр &gt; 1000ψ бол юз: bт = 0.75·1000ψ. Бүх тоо — сургалтын.</small>`);
  }
  function chart() {
    const c = cond(), ci = ciOf(c), si = sigI(), ic = icNow(), D = Dof(ci, si), seen = new Map();
    ts.forEach((t) => { if (t[0] === ci && t[2] === si && t[3] === ic) seen.set(t[1], Math.round(stop(c, t[1], ic).St)); });
    const tp = [...seen.entries()].sort((a, b) => a[0] - b[0]), dry = []; for (let v = 10; v <= 100; v += 10) dry.push([v, Math.round(stop("dry", v, ic).St)]);
    const ym = Math.ceil(Math.max(D, dry[dry.length - 1][1], ...tp.map((p) => p[1])) * 1.12 / 100) * 100;
    X.chartCfg({ x: "v₀, км/ц", y: "S, м", type: "line", xr: [10, 100], yr: [0, ym], lines: [{ y: D, n: `D = ${D} м`, c: "#dc2626" }],
      series: [{ n: `Sт — ${WXS[c]} (туршилт)`, c: "#2563eb", type: "both" }, { n: "Sт — хуурай (жишиг)", c: "#94a3b8" }] });
    X.plotSet(0, tp); X.plotSet(1, dry);
  }
  function ui() {
    const sty = "font:600 12.5px/1.45 Manrope,system-ui,sans-serif;color:#334155", c = cond();
    X.ui(`<div style="${sty}"><b>Нөхцөл</b> — сонгоод хурдаа туршина; аюулгүй хурдыг «Батлах»-аар бүртгэнэ:</div>` +
      `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:4px">` + WXK.map((k, i) => ubtn("c" + i, `${esc(WXS[k])}${cf[i] && cf[i].length ? ` · <b>${cf[i][0]}</b>` : ""}`,
        { on: k === c, pr: k === c })).join("") + "</div>");
  }
  function applyCond() {
    const c = cond(), p = WXP[c]; gm.color.copy(X.col(p.bg)); gm.roughness = c === "rain" ? 0.3 : 0.95; gm.metalness = c === "rain" ? 0.15 : 0;
    const tc = c === "leaf" ? ["#c2410c", "#d97706", "#a16207"] : c === "snow" || c === "cold" ? ["#e2e8f0", "#cbd5e1", "#f1f5f9"] : ["#3f7a3a", "#2f6b33", "#4d7c35"];
    for (let i = 0; i < NT; i++) crown.setColorAt(i, X.col(tc[i % 3])); U(crown);
    pS.p.visible = c === "snow"; rain.visible = c === "rain"; pI.p.visible = c === "cold"; pE.p.visible = c === "cold"; pL.p.visible = c === "leaf";
    drawFog(); const ci = ciOf(c); vmk.position.x = vmA.position.x = mp(VIS[ci]); vml.set(low ? `${VIS[ci]} м` : `харагдах зай ${VIS[ci]} м`); scrollUpd();
  }
  function drawFog() {
    const c = cond(), p = WXP[c], mv = p.mv || VIS[ciOf(c)] * 1.1, [r, g, b] = hex3(p.fc).map((x) => Math.round(x * 255)), W = 256, H = 64;
    for (const f of FP) {
      const im = f.c.createImageData(W, H), dd = im.data;
      for (let u = 0; u < W; u++) {
        const d = imp(XF + 8.4 * u / (W - 1)), A = Math.min(0.94, 1 - Math.exp(-3 * d / mv)), a1 = 1 - Math.pow(1 - A, 1 / NP), fu = smooth(Math.min(1, (u + 1) / 14));
        for (let v = 0; v < H; v++) { const o = (v * W + u) * 4; dd[o] = r; dd[o + 1] = g; dd[o + 2] = b; dd[o + 3] = Math.round(255 * a1 * fu * smooth(Math.min(1, (v + 1) / (H * 0.45)))); }
      }
      f.c.putImageData(im, 0, 0); f.tex.needsUpdate = true;
    }
  }
  function scrollUpd() {
    const c = cond();
    for (let i = 0; i < NSL; i++) put(slp, i, -8.15 + wrap(i * SP - off, NSL * SP), 0.02, ZT); U(slp);
    for (let i = 0; i < NT; i++) { const q = TRS[i], x = -8.1 + wrap(q.x - off * 0.9, 16.2); put(crown, i, x, 0, q.z, q.s, q.s, q.s); put(trunk, i, x, 0, q.z, q.s, q.s, q.s); }
    U(crown); U(trunk);
    for (let i = 0; i < NDR; i++) { if (c !== "snow") { hide(drf, i); continue; } const q = DR[i]; put(drf, i, -8.1 + wrap(q.x - off, 16.2), 0, q.z, q.sx, q.sy, q.sz); } U(drf);
    for (let i = 0; i < NLV; i++) { if (c !== "leaf") { hide(lvs, i); continue; } const q = LV[i]; put(lvs, i, -8.1 + wrap(q.x - off, 16.2), 0.04, q.z, 1, 1, 1, q.r); } U(lvs);
    for (let i = 0; i < NPD; i++) { if (c !== "rain") { hide(pud, i); continue; } const q = PD[i]; put(pud, i, -8.1 + wrap(q.x - off, 16.2), 0.003, q.z, q.s, 1, q.s * 0.6); } U(pud);
  }
  function placeSig(dr, dt) {
    const si = an ? an.si : sigI(), vis = VIS[an ? an.ci : ciOf(cond())], dy = dr - BLK, LT = LOCO.len + NWG * LW;
    const xR = mp(dr), xY = mp(dy), sR = dr <= vis, sY = dy <= vis, spad = an && an.ph === 2 && dr < 0;
    sgR.g.visible = xR < 8.1; sgR.g.position.set(xR, 0, ZT - 0.32); sgY.g.visible = !si && xY < 8.1 && dy > -LT; sgY.g.position.set(xY, 0, ZT - 0.32);
    sgR.gl.visible = sR; sgR.lm.emissiveIntensity = sR ? 2.4 : 0.2; sgR.gl.scale.setScalar(spad ? 0.5 + 0.25 * Math.abs(Math.sin(tt * 6)) : 0.5);
    sgY.gl.visible = sY && !si; sgY.lm.emissiveIntensity = sY ? 2.4 : 0.2;
    if (g10l(dt)) { sgR.lb.show(sgR.g.visible); sgY.lb.show(sgY.g.visible); sgR.lb.set(`улаан · ${Math.round(dr)} м`);
      sgY.lb.set(`шар · ${Math.round(dy)} м`); }
  }
  const g10l = gate(8);
  function particles(dt, rate, brk, slide) {
    const c = cond(), wind = 0.5 + rate * 0.9;
    if (c === "snow") { for (let i = 0; i < NS; i++) { const o = i * 3; pS.pos[o + 1] -= (0.35 + 0.4 * sS[i]) * dt; pS.pos[o] -= wind * (0.6 + sS[i]) * dt;
      if (pS.pos[o + 1] < 0) pS.pos[o + 1] += 3.4; if (pS.pos[o] < -8.2) pS.pos[o] += 16.4; } pS.upd(); }
    if (c === "rain") { for (let i = 0; i < NR; i++) { const o = i * 3; RD[o + 1] -= 7 * dt; RD[o] -= (0.6 + rate) * dt; if (RD[o + 1] < 0) RD[o + 1] += 3.6; if (RD[o] < -8.2) RD[o] += 16.4;
      const q = i * 6; rpos[q] = RD[o]; rpos[q + 1] = RD[o + 1]; rpos[q + 2] = RD[o + 2]; rpos[q + 3] = RD[o] + 0.03 + rate * 0.02; rpos[q + 4] = RD[o + 1] + 0.17; rpos[q + 5] = RD[o + 2]; }
      rg.attributes.position.needsUpdate = true; }
    if (c === "cold") {
      for (let i = 0; i < NI; i++) { const o = i * 3; pI.pos[o] -= (0.15 + rate * 0.5) * dt; if (pI.pos[o] < -8.2) pI.pos[o] += 16.4; pI.al[i] = 0.25 + 0.75 * Math.abs(Math.sin(tt * 1.7 + sI[i])); }
      pI.upd(); kAcc += dt * 22;
      for (let i = 0; i < NE; i++) {
        if (lE[i] < 0 && kAcc >= 1) { kAcc -= 1; lE[i] = 0; const sx = XF - LOCO.len * S / 2 + (i % 2 ? 1 : -1) * (LOCO.sec / 2 + 1.2) * S; pE.pos.set([sx, 0.47, ZT], i * 3); pE.pc.set([0.62, 0.66, 0.72], i * 3); }
        if (lE[i] < 0) { pE.al[i] = 0; continue; }
        lE[i] += dt / 2.6; const o = i * 3; pE.pos[o + 1] += 0.35 * dt; pE.pos[o] -= (0.2 + rate * 0.8) * dt; pE.sz[i] = 0.12 + 0.5 * lE[i]; pE.al[i] = 0.5 * (1 - lE[i]); if (lE[i] >= 1) lE[i] = -1;
      }
      pE.upd();
    }
    if (c === "leaf") { for (let i = 0; i < NL; i++) { const o = i * 3; pL.pos[o + 1] -= 0.25 * dt; pL.pos[o] -= (0.2 + rate * 0.8) * dt + Math.sin(tt * 2 + sL[i]) * 0.3 * dt;
      if (pL.pos[o + 1] < 0) pL.pos[o + 1] += 3; if (pL.pos[o] < -8.2) pL.pos[o] += 16.4; } pL.upd(); }
    let any = false; const n = brk ? (slide ? 90 : 35) * dt * (low ? 0.5 : 1) : 0; let sp = n;
    for (let i = 0; i < NK; i++) {
      if (lK[i] < 0 && sp >= rv()) { sp -= 1; lK[i] = 0; const x = WX0[(rv() * WX0.length) | 0]; pK.pos.set([x, 0.045, ZT + (rv() < 0.5 ? -1 : 1) * GA / 2], i * 3);
        vK[i * 2] = -(0.4 + rv() * 0.8); vK[i * 2 + 1] = 0.3 + rv() * 0.5; pK.pc.set(slide ? [1, 0.85, 0.4] : [1, 0.55, 0.15], i * 3); pK.sz[i] = 0.05; }
      if (lK[i] < 0) { pK.al[i] = 0; continue; }
      any = true; lK[i] += dt / 0.35; const o = i * 3; pK.pos[o] += vK[i * 2] * dt; pK.pos[o + 1] += vK[i * 2 + 1] * dt; vK[i * 2 + 1] -= 3 * dt; pK.al[i] = 1 - lK[i]; if (lK[i] >= 1) lK[i] = -1;
    }
    if (any || n) pK.upd();
  }
  function hud(dr, v, ph) {
    const st = !an ? "бэлэн — «Туршилт»" : an.ph === 2 ? (an.D - an.pl.St >= 0 ? "зогслоо ✓" : "УЛААН ДОХИО ХЭТЭРСЭН ✗") : ph === 0 ? "дохио харагдахгүй" :
      ph === 1 ? "дохио харагдлаа → кран" : an.pl.sl ? "тоормослож байна · ЮЗ!" : "тоормослож байна";
    hl.set(low ? `${nf(v, 0)} км/ц · ${grp(dr)} м` : `${nf(v, 0)} км/ц · улаан хүртэл ${grp(dr)} м · ${st}`);
  }
  function drawBoard() {
    const c = cond(), ci = ciOf(c), p = WXP[c], si = sigI(), D = Dof(ci, si), q = an || (lt ? plan(lt) : null);
    brd.scr.set((g, W, H) => {
      txt(g, c === "cold" ? WXN[c] : `${WXN[c]} · ${p.T > 0 ? "+" : p.T < 0 ? "−" : ""}${Math.abs(p.T)} °C`, 22, 30, { f: F(30, 900), c: "#93c5fd" });
      txt(g, si ? "Горим: харагдах зайгаар (АЛСН-гүй / саад)" : `Горим: автоблок · блок-участок ${BLK} м`, W - 22, 30, { f: F(19, 700), c: "#94a3b8", a: "right" });
      const L = [["Барьцалдалт ψт (тоормослох)", nf(p.psi, 3)], ["Дохио харагдах зай", `${VIS[ci]} м`], ["Колодкийн үрэлт", `× ${nf(p.sh, 2)}`], ["Тооцоот θр", nf(THR * p.th, 3)],
        ["Бэлтгэх хугацааны нэмэгдэл", `+${p.tp} с`], ["Нэмэлт эсэргүүцэл", `${nf(p.ws, 1)} Н/кН`], ["Боломжит зай D", si ? `${D} м` : `${VIS[ci]} + ${BLK} = ${D} м`]];
      L.forEach(([a, b], i) => { const y = 74 + i * 31; txt(g, a, 22, y, { f: F(19, 700), c: "#cbd5e1" }); txt(g, b, W * 0.47, y, { f: F(21, 800), c: i === 6 ? "#fde68a" : "#f8fafc", a: "right" }); });
      line(g, W * 0.5, 56, W * 0.5, 280, "rgba(148,163,184,.35)", 2); const x0 = W * 0.53;
      if (!q) txt(g, "Туршилт хийгээгүй — хурдаа сонгоод «Туршилт»", x0, 74, { f: F(20, 700), c: "#94a3b8" });
      else {
        const r = an ? at(an, an.t) : [q.D - q.pl.St, 0, 3], done = !an || an.ph === 2, m = q.D - q.pl.St;
        [[`Туршилт: ${WXS[q.c]} · v₀ ${q.v} км/ц · i ${nf(q.ic, 0)}‰`, "#93c5fd"], [`Sп = v₀(tр + tп)/3.6 = ${Math.round(q.pl.Sp)} м (tп ${nf(q.pl.tp, 1)} с)`, "#e2e8f0"],
          [`Sд (интервалын арга) = ${Math.round(q.pl.Sd)} м${q.pl.sl ? " · ЮЗ!" : ""}`, q.pl.sl ? "#fca5a5" : "#e2e8f0"], [`Sт = ${Math.round(q.pl.St)} м · D = ${q.D} м`, "#f8fafc"]]
          .forEach(([s, col], i) => txt(g, s, x0, 74 + i * 33, { f: F(i ? 19 : 20, 800), c: col }));
        if (done) txt(g, m >= 0 ? `✓ Улаан дохионы өмнө ${Math.round(m)} м-т зогслоо` : `✗ Улаан дохиог ${Math.round(-m)} м хэтэрлээ!`, x0, 214, { f: F(24, 900), c: okc(m >= 0) });
        else txt(g, `Явж байна: ${nf(r[1], 0)} км/ц · улаан хүртэл ${Math.round(r[0])} м`, x0, 214, { f: F(21, 800), c: "#fde68a" });
        txt(g, `Аюулгүй хурд — Sт ≤ D байх хамгийн их v₀`, x0, 252, { f: F(17, 700), c: "#94a3b8" });
      }
      const cw = (W - 44) / 6;
      WXK.forEach((k, i) => {
        const x = 22 + i * cw, y = H - 76, f = cf[i] && cf[i].length; g.fillStyle = k === c ? "rgba(59,130,246,.35)" : "rgba(148,163,184,.14)"; rr(g, x + 3, y, cw - 6, 62, 8); g.fill();
        txt(g, WXS[k], x + cw / 2, y + 18, { f: F(17, 800), c: "#cbd5e1", a: "center" }); txt(g, f ? `${cf[i][0]} км/ц` : "—", x + cw / 2, y + 44, { f: F(21, 900), c: f ? "#86efac" : "#64748b", a: "center" });
      });
    });
  }
  const I = {
    title: "Цаг агаарын нөхцөлийн симулятор: цас, бороо, манан, хүйтэн, навч — аюулгүй хурд",
    goal: "Нөхцөл бүрт (хуурай, бороо, манан, цасан шуурга, −40 °C, навч/тос) <b>барьцалдалт</b>, <b>дохио харагдах зай</b>, тоормосны зайг тооцож, " +
      "<b>тоормосны зай ≤ харагдах зай + блок-участок</b> байх аюулгүй хурдыг туршилтаар олж батлах.",
    kit: ["Ачааны галт тэрэг: 2ТЭ116 + ачаатай вагонууд, θр = 0.33, чугун колодк (сургалтын)", "Анхааруулах (шар) ба хориглох (улаан) дохио, автоблок",
      "Нөхцөлийн карт: ψт, харагдах зай, колодкийн үрэлт, бэлтгэх хугацаа", "Тоормосны зайн тооцоо (ПТР-ийн интервалын арга)", "Цас, бороо, манан, мөсөн талст, навчны дүрслэл"],
    theory: "<p><b>Тоормосны зай:</b> S<sub>т</sub> = S<sub>п</sub> + S<sub>д</sub>. Бэлтгэх зай S<sub>п</sub> = v<sub>0</sub>(t<sub>р</sub> + t<sub>п</sub>)/3.6: " +
      "t<sub>р</sub> — жолооч дохиог хараад кран шилжүүлэх хугацаа, t<sub>п</sub> = 7 − 10i/b<sub>т</sub> (ачааны, ≤ 200 тэнхлэг). " +
      "Жинхэнэ тоормослолтын зай S<sub>д</sub> = Σ 4.17(v<sub>н</sub>² − v<sub>к</sub>²)/(1000θ<sub>р</sub>φ<sub>кр</sub> + w<sub>0х</sub> + i).</p>" +
      "<p><b>Барьцалдалт:</b> тоормосны хүч дугуй-төмрийн барьцалдалтаас хэтэрвэл дугуй гулсана (<b>юз</b>) — хүч буурч, дугуйд хавтгай элэгдэл үүснэ. " +
      "Нойтон, цастай, навч/тосон бохирдолтой төмөрт ψ эрс буурдаг; цас, ус колодкийн үрэлтийг бууруулна (мөстөлт).</p>" +
      "<p><b>Хүйтэн −40 °C:</b> резин жийргэвч хатуурч тоормосны шугамын нягтрал муудна — тоормосны үр дүн буурч, бэлтгэх хугацаа уртасна; " +
      "тосолгоо өтгөрч эсэргүүцэл нэмэгдэнэ.</p><p><b>Харагдах зай:</b> манан, цасан шуурганд дохиог ойроос л таних тул автоблокгүй (харагдах зайгаар) явахад " +
      "S<sub>т</sub> ≤ харагдах зай, автоблоктой үед S<sub>т</sub> ≤ харагдах зай + блок-участок. Бүх тоо — сургалтын.</p>",
    safety: "Харагдац муу, гулгамтгай нөхцөлд хурдыг урьдчилан бууруулна; дохио харагдахгүй бол хамгийн муу (хаалттай) гэж үзнэ. " +
      "Юз үүсвэл тоормосны шатыг бууруулж, элс цацна. Хүйтэнд тоормосны шугамын нягтралыг заавал шалгана.",
    steps: ["Нөхцөл сонгож барьцалдалт, харагдах зайг картаас уншина", "Хурд v₀-г сонгоод «Туршилт» — дохио харагдмагц тоормослоно",
      "Sт = Sп + Sд-ийг боломжит зай D-тэй харьцуулж хурдаа тохируулна", "Аюулгүй хурдыг «Батлах» — 6 нөхцөл бүрт", "«Дүгнэлт» — хуурай нөхцөлтэй харьцуулж дүгнэнэ"],
    params: [{ k: "cond", n: "Цаг агаарын нөхцөл", opts: WXK.map((k) => [k, WXN[k]]), v: "dry" }, { k: "v", n: "Хурд v₀", u: "км/ц", min: 10, max: 100, step: 5, v: 80 },
      { k: "ic", n: "Хэсгийн налуу i", u: "‰", min: -8, max: 4, step: 1, v: 0 },
      { k: "sig", n: "Дохиолол", opts: [["ab", "Автоблок: шар → улаан (D = харагдах зай + блок)"], ["sight", "Харагдах зайгаар (АЛСН-гүй / саад)"]], v: "ab" }],
    actions: [{ k: "test", n: "Туршилт", icon: "play", pri: true }, { k: "ok", n: "Батлах (энэ нөхцөлийн хурд)", icon: "check" }, { k: "chk", n: "Дүгнэлт", icon: "info" },
      { k: "new", n: "Шинэ хэсэг (харагдах зай)", icon: "shuffle" }],
    chart: { x: "v₀, км/ц", y: "S, м", type: "line", series: [{ n: "Sт (туршилт)", c: "#2563eb" }, { n: "Sт — хуурай (жишиг)", c: "#94a3b8" }] },
    cols: ["№", "Нөхцөл", "Горим", "v₀, км/ц", "i, ‰", "Sп, м", "Sд, м", "Sт, м", "D, м", "Нөөц, м", "Юз"],
    view: { pos: [0.0, 10.8, 12.8], target: [0.0, 0.4, -0.5] },
    reset() {
      seed = newSeed(); gen(); cf = WXK.map(() => []); ts = []; lt = null; an = null; off = 0; lastPh = -1; dIdle = idleD();
      applyCond(); chart(); ui(); X.clearRows(); X.result(null); dirty = true;
    },
    onParam(k) {
      if (an && an.ph === 1) { an = null; X.note("Туршилт зогслоо — параметр өөрчлөгдсөн", true); }
      else if (an) an = null;
      dIdle = idleD(); if (k === "cond") { applyCond(); ui(); X.step(0); } chart(); dirty = true;
    },
    onAction(k) {
      if (/^c\d$/.test(k)) { const i = +k[1]; if (WXK[i] && WXK[i] !== cond()) { X.setParam("cond", WXK[i]); I.onParam("cond"); } return; }
      if (k === "test") startTest(); else if (k === "ok") confirm(); else if (k === "chk") summary();
      else if (k === "new") { I.reset(); X.note(`Шинэ хэсэг: харагдах зай, блок-участок (${BLK} м) шинэчлэгдлээ`); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); tt += dt; let dr = dIdle, v = 0, ph = -1;
      if (an) {
        if (an.ph === 1) an.t = Math.min(an.T, an.t + dt * an.kT);
        const r = at(an, an.t); dr = r[0]; v = r[1]; ph = r[2];
        if (an.ph === 1 && ph !== lastPh) { lastPh = ph; if (ph === 1) X.note(`Дохио харагдлаа (${VIS[an.ci]} м) — жолооч кран шилжүүлж байна`); }
        if (an.ph === 1 && an.t >= an.T) finish();
        if (an.ph === 1) dirty = true;
      }
      const rate = an && an.ph === 1 ? v / 3.6 * S * Math.min(an.kT, 2.5) : 0;
      if (rate > 0) { off += rate * dt; scrollUpd(); }
      placeSig(dr, dt); particles(dt, rate, ph === 2 && v > 0.5 && an.t - an.tPre > WTR + an.pl.tp * 0.5, !!(an && an.pl.sl));
      if (g10(dt)) hud(dr, v, ph);
      if (dirty && g3(dt)) { dirty = false; drawBoard(); }
    },
    read() {
      const c = cond(), ci = ciOf(c), p = WXP[c], D = Dof(ci, sigI()), q = an || (lt ? plan(lt) : null);
      const R = [["Нөхцөл", WXS[c]], ["Барьцалдалт ψт", nf(p.psi, 3)], ["Харагдах зай", VIS[ci], "м"], ["Боломжит зай D", D, "м"]];
      if (q) {
        const r = an ? at(an, an.t) : [q.D - q.pl.St, 0];
        R.push(["Сүүлийн туршилт", `${WXS[q.c]} · ${q.v} км/ц`], ["Sп / Sд / Sт", `${Math.round(q.pl.Sp)} / ${Math.round(q.pl.Sd)} / ${Math.round(q.pl.St)}`, "м"],
          ["Улаан хүртэл", Math.round(r[0]), "м"], ["Хурд (одоо)", nf(r[1], 0), "км/ц"]);
      }
      R.push(["Батлагдсан", `${cf.filter((f) => f.length).length} / 6`]); return R;
    },
    busy: () => !!(an && an.ph === 1),
    snap() { return { seed, cf: cf.map((f) => f.slice()), ts: ts.map((t) => t.slice()), lt: lt ? lt.slice() : [], an: an ? [an.ph, +an.t.toFixed(4)] : [0, 0] }; },
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.seed, 1, 4294967295, seed); gen();
      const vv = (a) => Array.isArray(a) && a.length >= 4 ? [int(a[0], 0, 5, 0), Math.round(num(a[1], 10, 100, 80) / 5) * 5, int(a[2], 0, 1, 0), int(a[3], -8, 4, 0)] : null;
      const cs = arr(s.cf, 6);
      cf = WXK.map((k, i) => { const f = cs[i]; return Array.isArray(f) && f.length >= 3 ? [Math.round(num(f[0], 10, 100, 80) / 5) * 5, int(f[1], 0, 1, 0), int(f[2], -8, 4, 0)] : []; });
      ts = arr(s.ts, 40).map(vv).filter(Boolean); lt = vv(s.lt); an = null; lastPh = -1;
      const a = arr(s.an, 2), ph = int(a[0], 0, 2, 0);
      if (lt && ph > 0) { const q = plan(lt); an = Object.assign(q, { ph, t: num(a[1], 0, q.T, 0), kT: clamp(q.T / 9, 1, 60) }); if (ph === 2 || an.t >= an.T) { an.ph = 2; an.t = an.T; } }
      dIdle = idleD(); applyCond(); chart(); ui(); dirty = true;
    },
    dispose() { FP.forEach((f) => f.tex.dispose()); glowTex.dispose(); K.free(); X.ui(""); },
  };
  return I;
};

/* ======================= emg — онцгой нөхцөл: шийдвэрийн дараалал, хариу үйлдлийн хугацаа, буруу шийдвэрийн үр дагавар ======================= */
// хариу үйлдлүүд (бүхээгийн удирдлага ба журам)
const ER = [["trac", "Зүтгэлт таслах (хянагч 0)"], ["svc", "Ажлын тоормос (кран V)"], ["emg", "Яаралтай тоормос (кран VI)"], ["rel", "Суллах (кран II)"],
  ["sand", "Элс цацах"], ["horn", "Дуут дохио"], ["radio", "Радиогоор мэдээлэх"], ["dsl", "Дизель зогсоох, түлш хаах"], ["ext", "Гал унтраагуур"],
  ["prot", "Бэхлэх, хамгаалах"], ["insp", "Бүрэлдэхүүн үзэх"], ["aid", "Анхны тусламж"], ["cont", "Үргэлжлүүлэн явах"], ["back", "Ухрах"], ["wait", "Тушаал хүлээх"]];
const ERI = Object.fromEntries(ER.map((r, i) => [r[0], i])), ERN = Object.fromEntries(ER);
// нөхцөл: g — дараалсан бүлэг (бүлэг доторх дараалал чөлөөтэй), t1 — хариу үйлдлийн хэм (с), bad — буруу шийдвэр → үр дагавар; бүгд сургалтын журам
const EMS = {
  part: { n: "Тоормосны шугам тасарсан (бүрэлдэхүүн салсан)", sh: "ТМ тасарсан", v0: 60, t1: 4, auto: 1, g: [["trac", "emg"], ["radio"], ["prot"], ["insp"]],
    cue: "ТМ-ийн даралт огцом унав (5.0 → 0 бар), галт тэрэг өөрөө тоормослож байна — бүрэлдэхүүн салсан байж болзошгүй",
    bad: { rel: "Кран II: илчит тэрэг ТМ-ийг цэнэглэж урд хэсэг суллагдлаа — салсан хэсгүүд мөргөлдлөө", cont: "Салсан бүрэлдэхүүнтэй хөдлөх хориотой", back: "Үзлэггүй ухрахад салсан хэсэгтэй мөргөлдөнө" } },
  fire: { n: "Илчит тэрэгний гал (2-р секц)", sh: "Гал", v0: 70, t1: 6, g: [["trac", "svc"], ["dsl"], ["radio"], ["ext"], ["prot"]],
    cue: "Дизелийн хэсэгт «ГАЛ» дохиолол асаж, 2-р секцээс утаа гарч байна",
    bad: { cont: "Шатаж буй илчит тэрэгийг явуулсаар гал салхилж, секц бүхэлдээ шатлаа", rel: "Зогсолгүй суллав — гал салхилж тархав", back: "Ухрах нь утгагүй — галыг унтраах цаг алдав" } },
  cross: { n: "Гарам дээр саад (машин гацсан)", sh: "Гарам", v0: 70, t1: 3, haz: [430, 560], g: [["emg", "horn"], ["sand"], ["radio"], ["prot"]],
    cue: "Урд талын гарам дээр ачааны машин гацаад байна!",
    bad: { rel: "Тоормос суллав — мөргөлдөх аюул нэмэгдэв", cont: "Саадтай гарам руу хурдаа хасахгүй явах хориотой", svc: "Ажлын тоормос хангалтгүй — яаралтай тоормос хэрэгтэй" } },
  hot: { n: "Буксын халалтын дохиолол", sh: "Букс", v0: 70, t1: 8, g: [["svc"], ["radio"], ["insp"], ["wait"]],
    cue: "Буксын халалтын хяналт: 2-р вагон, 2-р тэнхлэг, баруун тал — «ХЭТ ХАЛСАН»",
    bad: { cont: "Халсан буксыг үзэлгүй явсаар тэнхлэгийн хүзүү тасарч вагон замаас гарлаа", rel: "Зогсолгүй суллав — халалт нэмэгдэв",
      emg: "Яаралтай тоормос шаардлагагүй — дугуйд хавтгай элэгдэл, бүрэлдэхүүн доргино" } },
  spad: { n: "Хориглох дохиог хэтэрсэн", sh: "Улаан дохио", v0: 50, t1: 3, haz: [300, 380], g: [["emg"], ["radio"], ["prot"], ["wait"]],
    cue: "Аюулгүйн төхөөрөмж: хориглох (улаан) дохиог хэтэрлээ!",
    bad: { back: "Зөвшөөрөлгүй ухрах хориотой — араас ирэх галт тэрэг, сумны байрлал өөрчлөгдсөн байж болно", cont: "Зөвшөөрөлгүй цааш явах хориотой", rel: "Тоормос суллав — хажуугийн маршрут руу ойртлоо" } },
  run: { n: "Уруу замд тоормос сул ажиллаж байна", sh: "Уруу зам", v0: 65, t1: 5, grade: -14, eff: 0.6, tr0: 0, g: [["svc"], ["emg", "sand"], ["radio"], ["insp"]],
    cue: "Уруу замд (−14‰) тоормос сул ажиллаж, хурд нэмэгдсээр байна",
    bad: { rel: "Уруу замд суллахад нөөц сав цэнэглэгдэхгүй — хурд хяналтаас гарав", cont: "Тоормос сул байхад хөдөлгөөн үргэлжлүүлэх хориотой" } },
  ill: { n: "Туслах машинист өвдсөн", sh: "Өвчтэй", v0: 60, t1: 8, g: [["svc"], ["prot"], ["radio"], ["aid"]],
    cue: "Туслах машинист ухаан алдаж унав",
    bad: { cont: "Ганцаараа, мэдээлэлгүй үргэлжлүүлэх хориотой — тусламж хоцорлоо", back: "Шаардлагагүй ухрах хориотой" } },
};
const EMK = Object.keys(EMS), EOK = ["horn", "sand"], ELEAD = 1.5, ETMAX = 80;
// нэг нөхцөлийн үнэлгээ: дараалал 60, хариу хугацаа 25, аюулгүй зогсолт 15; буруу −15, шаардлагагүй −5; осол → ≤ 30
function emgEval(q) {
  const sc = EMS[q.id], done = sc.g.map(() => new Set()); let gI = 0, err = 0;
  for (const [a] of q.log) {
    const gi = sc.g.findIndex((G) => G.includes(a)); if (gi < 0 || done[gi].has(a)) continue;
    if (gi > gI) err++; done[gi].add(a); while (gI < sc.g.length && done[gI].size === sc.g[gI].length) gI++;
  }
  const full = sc.g.filter((G, i) => done[i].size === G.length).length, pO = Math.max(0, Math.round(60 * full / sc.g.length) - 8 * err);
  const pR = q.react < 0 ? 0 : q.react <= sc.t1 ? 25 : q.react <= 2 * sc.t1 ? 12 : 0, pS = !q.fail && q.v < 0.05 ? 15 : 0;
  let tot = pO + pR + pS - 15 * q.bad.length - 5 * q.extra.length; if (q.fail) tot = Math.min(tot, 30);
  return { full, n: sc.g.length, err, pO, pR, pS, tot: clamp(tot, 0, 100) };
}
function wtxt(c, s, x, y, mw, lh, o) {
  c.font = o.f; let ln = "", n = 0;
  for (const w of String(s).split(" ")) { const t = ln ? ln + " " + w : w; if (ln && c.measureText(t).width > mw) { txt(c, ln, x, y + n * lh, o); n++; ln = w; } else ln = t; }
  if (ln) txt(c, ln, x, y + n * lh, o); return n + 1;
}
M.emg = (X) => {
  const P = X.p, low = isLow(), K = stockKit(X), S = 0.1, ZT = 0.3, XF = 0.6, NWG = 3, GA = 1.52 * S, DXM = 1 / 90;
  const wrap = (x, L) => ((x % L) + L) % L, rv = rng(0x3e3a11);
  /* ---- 3D: суурь, зам, мод ---- */
  X.add(new T.Mesh(boxG(16.4, 0.03, 7.0), X.mat("#a39b8a", { r: 0.95 })), 0, -0.03, 0);
  X.add(X.box(16.4, 0.02, GA * 2.6, "#8b857a", { r: 0.95 }), 0, 0, ZT);
  for (const s of [-1, 1]) X.add(X.box(16.4, 0.016, 0.012, "#a1a1aa", { m: 0.8, r: 0.35 }), 0, 0.026, ZT + s * GA / 2);
  X.add(X.box(16.4, 0.012, 0.42, "#3f3f46", { r: 0.9 }), 0, 0, 3.2); // авто зам (түргэн тусламж)
  const NSL = 252, SP = 0.065, slp = imesh(X, boxG(0.026, 0.01, GA * 1.8), X.mat("#5b4636", { r: 0.9 }), NSL);
  const NT = low ? 14 : 22, crG = new T.ConeGeometry(0.26, 0.72, 7); crG.translate(0, 0.6, 0);
  const crown = imesh(X, crG, X.mat("#3f7a3a", { r: 0.85 }), NT), trunk = imesh(X, gCy(0.035, 0.26, 0, 0, 0, 6), X.mat("#5b4030", { r: 0.9 }), NT), TRS = [];
  for (let i = 0; i < NT; i++) TRS.push({ x: rv() * 16.2, z: -1.0 - rv() * 1.2, s: 0.7 + rv() * 0.5 });
  // галт тэрэг: 2ТЭ116 + 3 вагон (бүлэг тус бүр — салах, замаас гарах дүрслэлд)
  const LC = K.loco2(); LC.g.scale.setScalar(S); X.add(LC.g, XF - LOCO.len * S / 2, 0, ZT); X.tag(LC.g, "Илчит тэрэг 2ТЭ116 (сургалтын галт тэрэг)");
  const WGs = []; for (let j = 0; j < NWG; j++) { const w = K.wagon(j === 1 ? "tank" : "gon"); w.g.scale.setScalar(S); WGs.push(w); X.add(w.g, 0, 0, ZT); }
  const wX = (j) => XF - LOCO.len * S - (j + 0.5) * LW * S;
  WGs.forEach((w, j) => { w.g.position.x = wX(j); X.tag(w.g, `${j + 1}-р вагон`); });
  // бүхээгийн мини диорам: пульт, машинист, туслах, хэмжүүр, дохиоллын гэрэл
  const cab = new T.Group(); X.add(cab, -4.1, 0, 2.55);
  const desk = X.rbox(2.6, 0.7, 0.6, 0.05, "#1f2937", { r: 0.5 }); desk.position.z = -0.45; cab.add(desk);
  const fr = X.box(2.8, 0.06, 0.06, "#334155"); fr.position.set(0, 1.6, -0.8); cab.add(fr); const fl = X.box(2.8, 1.6, 0.04, "#0f172a", { op: 0.25 }); fl.position.set(0, 0, -0.82); cab.add(fl);
  function fig(c) { const g = new T.Group(), b = X.cyl(0.13, 0.15, 0.5, c, { r: 0.7 }), h = X.sphere(0.11, "#e0ac7e"); b.position.y = 0.35; h.position.y = 0.97; g.add(b, h); return g; }
  const drv = fig("#1e3a8a"), asst = fig("#1e3a8a"); drv.position.set(-0.6, 0, 0.15); asst.position.set(0.65, 0, 0.15); cab.add(drv, asst);
  const seatG = boxG(0.4, 0.32, 0.36); for (const x of [-0.6, 0.65]) { const st = new T.Mesh(seatG, X.mat("#475569")); st.position.set(x, 0, 0.2); cab.add(st); }
  const kit = X.box(0.18, 0.12, 0.12, "#dc2626"); kit.position.set(0.95, 0, 0.55); kit.visible = false; cab.add(kit);
  const gV = gauge(X, { r: 0.24, max: 120, step: 20, red: 100, unit: "км/ц", title: "Хурд" }), gP = gauge(X, { r: 0.24, max: 6, step: 1, unit: "бар", title: "ТМ" });
  gV.g.position.set(-0.35, 0.95, -0.3); gP.g.position.set(0.25, 0.95, -0.3); gV.g.rotation.x = gP.g.rotation.x = -0.5; cab.add(gV.g, gP.g);
  const almM = own(X, "#ef4444", { e: "#ef4444", ei: 0.1 }), alm = new T.Mesh(new T.SphereGeometry(0.08, 14, 10), almM); alm.position.set(0.85, 0.8, -0.35); cab.add(alm);
  X.tag(desk, "Бүхээг: машинист (зүүн), туслах машинист (баруун), хурд ба ТМ-ийн хэмжүүр, дохиоллын гэрэл");
  // түргэн тусламж (авто зам дээр)
  const amb = new T.Group(); amb.add(X.box(0.75, 0.36, 0.36, "#f8fafc", { r: 0.5 })); const ambL = new T.Mesh(new T.SphereGeometry(0.05, 10, 8), own(X, "#3b82f6", { e: "#3b82f6", ei: 1 }));
  ambL.position.set(0.18, 0.4, 0); amb.add(ambL); const rc = X.box(0.2, 0.06, 0.01, "#dc2626"); rc.position.set(0, 0.15, 0.185); amb.add(rc);
  const rc2 = X.box(0.06, 0.2, 0.01, "#dc2626"); rc2.position.set(0, 0.08, 0.185); amb.add(rc2); amb.visible = false; X.add(amb, 9, 0, 3.2); X.tag(amb, "Түргэн тусламжийн машин");
  // гарам ба гацсан машин
  const crs = new T.Group(); crs.add(X.box(0.55, 0.035, 6.6, "#52525b", { r: 0.9 }));
  for (const z of [-0.6, 1.2]) { const ps = X.cyl(0.03, 0.03, 0.5, "#f8fafc"); ps.position.set(z < 0 ? -0.35 : 0.35, 0, z); crs.add(ps); }
  const truck = new T.Group(); truck.add(X.box(0.32, 0.36, 0.44, "#f59e0b", { r: 0.5 })); const tb = X.box(0.85, 0.42, 0.46, "#64748b", { r: 0.6 }); tb.position.x = -0.6; truck.add(tb);
  truck.rotation.y = Math.PI / 2; truck.position.set(0, 0, ZT); crs.add(truck); crs.visible = false; X.g.add(crs); X.tag(truck, "Гарам дээр гацсан ачааны машин");
  // хориглох дохио ба хажуугийн зам (эсрэг маршрут)
  const sig = new T.Group(); sig.add(X.cyl(0.03, 0.04, 1.0, "#e5e7eb", { m: 0.3 })); const sh = X.rbox(0.16, 0.3, 0.14, 0.04, "#111827"); sh.position.y = 0.98; sig.add(sh);
  const sl = new T.Mesh(new T.SphereGeometry(0.055, 12, 8), own(X, "#ef4444", { e: "#ef4444", ei: 2.4 })); sl.position.set(-0.08, 1.15, 0); sig.add(sl);
  sig.scale.setScalar(1.3); sig.visible = false; X.g.add(sig); X.tag(sh, "Хориглох дохио (улаан)");
  const spg = new T.Group(); const A = Math.atan2(1.9, 3.2);
  for (const s of [-1, 1]) { const r = X.box(3.75, 0.016, 0.012, "#a1a1aa", { m: 0.8 }); r.rotation.y = A; r.position.set(1.6, 0.026, ZT - 0.95 + s * GA / 2); spg.add(r); }
  const oth = K.locoSec(); oth.g.scale.setScalar(S); oth.g.rotation.y = Math.PI + A; spg.add(oth.g); spg.visible = false; X.g.add(spg);
  X.tag(oth.g, "Хажуугийн замаас гарч буй галт тэрэг (эсрэг маршрут)");
  // букс (халсан) ба бөөмс
  const hb = new T.Mesh(new T.SphereGeometry(0.06, 12, 8), own(X, "#f97316", { e: "#f97316", ei: 2 })); hb.visible = false; X.g.add(hb);
  const NF = low ? 90 : 170, pF = ptsys(X, NF), lF = new Float32Array(NF).fill(-1), vF = new Float32Array(NF * 3);
  const NK = low ? 50 : 110, pK = ptsys(X, NK, { add: true }), lK = new Float32Array(NK).fill(-1), vK = new Float32Array(NK * 2);
  const hzA = new T.Object3D(); X.g.add(hzA); const hzL = X.label("", hzA), hdA = new T.Object3D(); hdA.position.set(XF - 1.2, 0.85, ZT); X.g.add(hdA); const hl = X.label("", hdA);
  const brd = stand(X, 7.8, 2.6, 1.4, { px: 1024 }); X.add(brd.g, 0.6, 0, -2.9);
  X.tag(brd.scr.mesh, "Нөхцөлийн самбар: юу болсон, хугацаа, таны үйлдлүүд; нөхцөл дууссаны дараа зөв дараалал ба үр дагавар");
  /* ---- төлөв ---- */
  let seed = 1, ord = [], k = -1, ph = 0, st = null, q = null, res = [], off = 0, tt = 0, dirty = true, fxAcc = 0, kAcc = 0;
  const g3 = gate(4), g10 = gate(10);
  function gen() { const r = rng(seed); ord = shuffle(EMK.map((_, i) => i), r).slice(0, 6); }
  function newSt(id) {
    const sc = EMS[id], r = rng((seed ^ Math.imul(k + 7, 0x2545F491)) >>> 0);
    return { t: 0, v: sc.v0, s: 0, b: 0, bf: 0, tr: sc.tr0 === 0 ? 0 : 1, sd: 0, gap: 0, fire: 0.35, hot: 0.6, tilt: 0, hit: 0, amb: 0,
      hz: sc.haz ? Math.round(lerp(sc.haz[0], sc.haz[1], r()) / 10) * 10 : 0 };
  }
  function begin() {
    if (ph === 1) { X.note("Нөхцөл явагдаж байна — шийдвэрээ гаргана уу", true); return; }
    if (k + 1 >= ord.length) { X.note("Бүх нөхцөл дууслаа — «Дүгнэлт» эсвэл «Шинэ багц»", true); return; }
    k++; const id = EMK[ord[k]]; st = newSt(id); q = { id, log: [], react: -1, fail: "", bad: [], extra: [], v: st.v, note: [] }; ph = 1; reset3D(); ui(); dirty = true; X.step(1);
    X.note(`Нөхцөл ${k + 1}/${ord.length}: хэвийн явж байна (${st.v} км/ц)… анхаарал!`);
  }
  function press(a) {
    if (ph !== 1 || !q) { X.note("Эхлээд «Дараагийн нөхцөл»-ийг эхлүүлнэ үү", true); return; }
    if (st.t < ELEAD) { X.note("Одоогоор хэвийн явж байна — юу болохыг хүлээ", true); return; }
    const sc = EMS[q.id], tc = +(st.t - ELEAD).toFixed(2); q.log.push([a, tc]); if (q.log.length > 30) q.log.shift();
    if (q.react < 0 && sc.g[0].includes(a)) q.react = tc;
    const req = sc.g.some((G) => G.includes(a));
    if (sc.bad[a] && !req && !q.bad.includes(a)) { q.bad.push(a); X.note(`✗ ${sc.bad[a]}`, true); conseq(a); }
    else if (!req && !EOK.includes(a) && !q.extra.includes(a)) q.extra.push(a);
    // хөдөлгөөнд нөлөө
    if (a === "trac") st.tr = 0; else if (a === "svc") { st.b = Math.max(st.b, 1); st.tr = 0; } else if (a === "emg") { st.b = 2; st.tr = 0; } else if (a === "rel") st.b = 0;
    else if (a === "sand") st.sd = 1; else if (a === "cont") { st.b = 0; st.tr = 1; } else if (a === "radio" && q.id === "ill") st.amb = Math.max(st.amb, 0.001);
    if (q.id === "ill" && a === "aid") kit.visible = true;
    X.step(2); ui(); dirty = true;
  }
  function conseq(a) {
    const id = q.id;
    if ((id === "part" && a === "rel") || (id === "fire" && a === "cont") || (id === "hot" && a === "cont")) failNow(EMS[id].bad[a]);
  }
  function failNow(msg) { if (q.fail) return; q.fail = msg; st.hit = 0.001; X.note(`Осол: ${msg}`, true); }
  function end(why) {
    ph = 2; q.v = st.v; const e = emgEval(q); res.push({ id: q.id, ...e, react: q.react, fail: q.fail ? 1 : 0, why });
    X.row([k + 1, EMS[q.id].sh, q.react < 0 ? "—" : +nf(q.react, 1), `${e.full}/${e.n}${e.err ? ` (${e.err} дараалал)` : ""}`, q.bad.length + q.extra.length, q.fail ? "осол" : why, e.tot]);
    X.note(`Нөхцөл ${k + 1} дууслаа: ${e.tot}/100${q.fail ? " — осол гарсан" : ""}. Самбараас зөв дарааллыг харна уу`, !!q.fail || e.tot < 60);
    X.step(3); bars(); ui(); dirty = true; X.sync();
  }
  function bars() { X.bars(res.map((r, i) => [`${i + 1}. ${EMS[r.id].sh}`, r.tot, r.tot >= 80 ? "#16a34a" : r.tot >= 50 ? "#f59e0b" : "#dc2626"])); }
  // физик (1D): тоормосны хүч (бэлтгэх хугацаатай), зүтгэлт, налуу, элс
  function stepSim(h) {
    const sc = EMS[q.id], tgt = sc.auto && st.t >= ELEAD ? 1 : st.b === 2 ? 1 : st.b === 1 ? 0.55 : 0;
    st.bf += (tgt - st.bf) * Math.min(1, h / (tgt > st.bf ? 1.6 : 4)); st.t += h;
    if (st.hit > 0) st.hit = Math.min(1, st.hit + h / 1.5);
    let a = (st.tr ? 0.12 : 0) - 0.62 * st.bf * (sc.eff || 1) - (st.sd && st.bf > 0.1 ? 0.06 : 0) - 0.02 - (sc.grade || 0) * 0.00981 * (st.t >= ELEAD ? 1 : 0);
    if (q.id === "cross" || q.id === "spad") { const d = st.hz - st.s;
      if (d <= 0 && st.v > 0.5 && !q.fail) failNow(q.id === "cross" ? "Гарам дээрх машинтай мөргөлдлөө" : "Хажуугийн замаас гарч буй галт тэрэгтэй мөргөлдлөө"); }
    if (st.hit > 0 && (q.id === "cross" || q.id === "spad")) a -= 2;
    st.v = Math.max(0, st.v + a * 3.6 * h); st.s += st.v / 3.6 * h; const tc = st.t - ELEAD;
    if (q.id === "part" && tc >= 0) st.gap = Math.min(30, st.gap + (st.v > 0 ? (st.tr ? 1.2 : 0.35) : 0) * h + (st.b === 0 && q.bad.includes("rel") ? 2 * h : 0));
    if (q.id === "run" && st.v >= 100 && !q.fail) failNow("Хурд 100 км/ц хэтэрч муруйд замаас гарлаа");
    if (q.id === "fire" && tc >= 0) { st.fire = clamp(st.fire + h * (q.log.some((l) => l[0] === "ext") ? -0.12 : q.log.some((l) => l[0] === "dsl") ? 0.004 : 0.012) + (q.bad.includes("cont") ? 0.05 * h : 0), 0, 1.6);
      if (st.fire > 1.3 && !q.fail) failNow("Гал тархаж, секц бүхэлдээ шатлаа"); }
    if (q.id === "hot" && tc >= 0) { st.hot = Math.min(1.5, st.hot + h * (st.v > 1 ? 0.008 : -0.01)); if ((st.hot >= 1.2 || (q.bad.includes("cont") && st.v > 20)) && !q.fail) failNow(EMS.hot.bad.cont); }
    if (q.fail && (q.id === "hot" || q.id === "run")) st.tilt = Math.min(1, st.tilt + h / 1.2);
    if (st.amb > 0) st.amb = Math.min(1, st.amb + h / 12);
    if (tc >= 0) {
      const G = EMS[q.id].g, all = G.every((Gr) => Gr.every((x) => q.log.some((l) => l[0] === x)));
      if (q.fail && st.hit >= 1 && (st.v < 0.05 || (q.id !== "cross" && q.id !== "spad"))) return end("осол");
      if (all && st.v < 0.05) return end("аюулгүй зогслоо");
      if (tc >= ETMAX) return end("хугацаа дууслаа");
    }
  }
  function reset3D() {
    const id = q ? q.id : ""; crs.visible = id === "cross"; spg.visible = sig.visible = id === "spad"; hb.visible = id === "hot"; amb.visible = false; kit.visible = false;
    truck.rotation.set(0, Math.PI / 2, 0); truck.position.set(0, 0, ZT); oth.g.rotation.x = 0; LC.g.rotation.set(0, 0, 0); WGs.forEach((w, j) => { w.g.rotation.set(0, 0, 0); w.g.position.set(wX(j), 0, ZT); });
    asst.rotation.set(0, 0, 0); asst.position.set(0.65, 0, 0.15); lF.fill(-1); lK.fill(-1);
  }
  function draw3D(dt) {
    const id = q ? q.id : "", run = ph === 1, v = st ? st.v : 0, tc = st ? st.t - ELEAD : -1, alarm = run && tc >= 0, tk = g10(dt);
    const rate = run ? v / 3.6 * S * 0.6 : 0; if (rate > 0) off += rate * dt;
    for (let i = 0; i < NSL; i++) put(slp, i, -8.15 + wrap(i * SP - off, NSL * SP), 0.02, ZT); U(slp);
    for (let i = 0; i < NT; i++) { const o = TRS[i], x = -8.1 + wrap(o.x - off * 0.9, 16.2); put(crown, i, x, 0, o.z, o.s, o.s, o.s); put(trunk, i, x, 0, o.z, o.s, o.s, o.s); } U(crown); U(trunk);
    almM.emissiveIntensity = alarm && !(ph === 2) && Math.sin(tt * 9) > 0 ? 2.5 : 0.1; gV.set(v); gP.set(id === "part" && tc >= 0 ? 0 : st ? 5 - 1.5 * st.bf : 5);
    hl.show(!!st); if (!st) { hzL.show(false); return; }
    const hx = XF + (st.hz - st.s) * DXM;
    if (id === "cross") { crs.position.x = hx; if (st.hit > 0) { const e = smooth(st.hit); truck.rotation.set(0.6 * e, Math.PI / 2 + 1.4 * e, 0); truck.position.set(0.9 * e, 0.1 * Math.sin(e * 3), ZT - 1.3 * e); } }
    if (id === "spad") { spg.position.x = hx; const Lo = 2.5 - 0.45 * smooth(Math.min(1, Math.max(0, tc) / 20)); oth.g.position.set(Math.cos(A) * Lo, 0, ZT - Math.sin(A) * Lo);
      const xs = XF + (18 - st.s) * DXM; sig.visible = xs > -8; sig.position.set(xs, 0, ZT - 0.35); if (st.hit > 0) oth.g.rotation.x = 0.35 * smooth(st.hit); }
    hzL.show((id === "cross" || id === "spad") && hx < 8.2); hzA.position.set(Math.min(hx, 8), 1.6, ZT - 0.4);
    if (tk) hzL.set(`${id === "cross" ? "гарам" : "хажуугийн замын уулзвар"} · ${grp(Math.max(0, st.hz - st.s))} м`);
    // салсан бүрэлдэхүүн, замаас гарсан вагон
    WGs.forEach((w, j) => { w.g.position.x = wX(j) - (id === "part" && j >= 1 ? st.gap * S * 0.25 + (tc >= 0 ? 0.06 : 0) : 0);
      w.g.rotation.x = id === "hot" && j === 1 ? -0.3 * smooth(st.tilt) : id === "run" ? -0.2 * smooth(st.tilt) : 0; });
    if (id === "run") LC.g.rotation.x = -0.18 * smooth(st.tilt);
    if (id === "hot") { hb.position.set(wX(1) - 4.33 * S - 0.9 * S, 0.06, ZT + 0.78 * S); hb.material.emissiveIntensity = 0.8 + 2 * Math.min(1, st.hot) * (0.7 + 0.3 * Math.sin(tt * 6)); }
    if (id === "ill") { const e = smooth(Math.min(1, Math.max(0, tc) / 1.2)); asst.rotation.z = -1.0 * e; asst.position.y = -0.05 * e; if (kit.visible) { asst.rotation.z = -Math.PI / 2;
      asst.position.set(0.65, 0.12, 0.55); }
      amb.visible = st.amb > 0; amb.position.x = 9 - 13 * smooth(st.amb); ambL.material.emissiveIntensity = Math.sin(tt * 10) > 0 ? 2.5 : 0.2; }
    // бөөмс: гал/утаа, оч
    const fxOn = id === "fire" && tc >= 0 ? st.fire : id === "hot" && tc >= 0 ? 0.3 * st.hot : (id === "cross" || id === "spad") && st.hit > 0 && st.hit < 1 ? 1 : 0;
    fxAcc += dt * fxOn * (low ? 45 : 95);
    const fx0 = id === "fire" ? [XF - LOCO.len * S / 2 - LOCO.sec * S / 2, 0.5, ZT] : id === "hot" ? [hb.position.x, 0.08, hb.position.z] : [XF + 0.1, 0.2, ZT];
    for (let i = 0; i < NF; i++) {
      if (lF[i] < 0 && fxAcc >= 1) { fxAcc -= 1; lF[i] = 0; pF.pos.set([fx0[0] + (rv() - 0.5) * 0.9 * (id === "fire" ? 1 : 0.3), fx0[1], fx0[2] + (rv() - 0.5) * 0.25], i * 3);
        vF.set([(rv() - 0.5) * 0.3 - rate * 0.6, 0.35 + rv() * 0.4, (rv() - 0.5) * 0.2], i * 3); }
      if (lF[i] < 0) { pF.al[i] = 0; continue; }
      lF[i] += dt / (id === "fire" ? 1.8 : 1.3); const o = i * 3, u = lF[i]; pF.pos[o] += vF[o] * dt; pF.pos[o + 1] += vF[o + 1] * dt; pF.pos[o + 2] += vF[o + 2] * dt;
      const fl = id === "fire" && u < 0.3; pF.pc.set(fl ? [1, 0.45 + u, 0.08] : id === "cross" || id === "spad" ? [0.55, 0.45, 0.35] : [0.35, 0.35, 0.38], o);
      pF.sz[i] = 0.08 + u * 0.35; pF.al[i] = (fl ? 0.9 : 0.55) * (1 - u); if (u >= 1) lF[i] = -1;
    }
    pF.upd();
    const brk = run && st.bf > 0.3 && v > 1; kAcc += brk ? dt * (st.bf > 0.8 ? 70 : 30) : 0; let any = false;
    for (let i = 0; i < NK; i++) {
      if (lK[i] < 0 && kAcc >= 1) { kAcc -= 1; lK[i] = 0; const j = (rv() * NWG) | 0; pK.pos.set([wX(j) + (rv() - 0.5) * LW * S * 0.8, 0.045, ZT + (rv() < 0.5 ? -1 : 1) * GA / 2], i * 3);
        vK[i * 2] = -(0.3 + rv() * 0.7); vK[i * 2 + 1] = 0.3 + rv() * 0.5; pK.pc.set([1, 0.6, 0.15], i * 3); pK.sz[i] = 0.05; }
      if (lK[i] < 0) { pK.al[i] = 0; continue; }
      any = true; lK[i] += dt / 0.35; const o = i * 3; pK.pos[o] += vK[i * 2] * dt; pK.pos[o + 1] += vK[i * 2 + 1] * dt; vK[i * 2 + 1] -= 3 * dt; pK.al[i] = 1 - lK[i]; if (lK[i] >= 1) lK[i] = -1;
    }
    if (any || brk) pK.upd(); else kAcc = 0;
    if (tk) hl.set(`${nf(v, 0)} км/ц${st.bf > 0.1 ? ` · тоормос ${Math.round(st.bf * 100)}%` : ""}${st.tr ? " · зүтгэлттэй" : ""}`);
  }
  function drawBoard() {
    brd.scr.set((g, W, H) => {
      if (!q) { txt(g, "Онцгой нөхцөлийн сургалт", 24, 40, { f: F(30, 900), c: "#93c5fd" });
        ["«Дараагийн нөхцөл» дарахад галт тэрэг хэвийн явж байгаад гэнэт нөхцөл үүснэ.", "Хариу үйлдлүүдийг (хажуугийн самбар) зөв дарааллаар, аль болох хурдан сонгоно.",
          `Багцад ${ord.length} нөхцөл — дараалал, хариу хугацаа, буруу шийдвэрээр үнэлнэ.`].forEach((s2, i) => txt(g, s2, 24, 100 + i * 40, { f: F(22, 700), c: "#e2e8f0" })); return; }
      const sc = EMS[q.id], tc = st.t - ELEAD, done = ph === 2, x2 = W * 0.47;
      txt(g, `Нөхцөл ${k + 1}/${ord.length} · ${tc < 0 ? "хэвийн явж байна…" : sc.n}`, 24, 30, { f: F(24, 900), c: tc < 0 ? "#86efac" : "#fca5a5" });
      txt(g, `${tc < 0 ? "0.0" : nf(Math.min(tc, ETMAX), 1)} с`, W - 24, 30, { f: F(28, 900), c: "#fde68a", a: "right" });
      if (tc >= 0) { g.fillStyle = "rgba(220,38,38,.22)"; rr(g, 18, 50, W - 36, 58, 8); g.fill(); wtxt(g, sc.cue, 30, 68, W - 60, 23, { f: F(18, 800), c: "#fecaca" }); }
      txt(g, q.fail && done ? `Үр дагавар: ${q.fail}` : `Хурд ${nf(st.v, 0)} км/ц${sc.haz ? ` · саад хүртэл ${grp(Math.max(0, st.hz - st.s))} м` : ""}${q.fail ? " · ОСОЛ" : ""}`,
        24, 130, { f: F(q.fail && done ? 17 : 20, 800), c: q.fail ? "#f87171" : "#cbd5e1" });
      txt(g, "Таны үйлдэл:", 24, 158, { f: F(18, 800), c: "#94a3b8" });
      q.log.slice(-6).forEach(([a, t], i) => {
        const okA = sc.g.some((G) => G.includes(a)), badA = !!sc.bad[a] && !okA, col = !done ? "#e2e8f0" : badA ? "#f87171" : okA ? "#86efac" : "#fbbf24";
        txt(g, `${nf(t, 1)} с · ${ERN[a]}${done ? (badA ? " ✗" : okA ? " ✓" : " ·") : ""}`, 24, 182 + i * 23, { f: F(17, 700), c: col });
      });
      if (done) {
        const e = res[res.length - 1]; txt(g, "Зөв дараалал:", x2, 158, { f: F(18, 800), c: "#94a3b8" });
        sc.g.forEach((G, i) => txt(g, `${i + 1}. ${G.map((a) => ERN[a]).join(" + ")}`, x2, 182 + i * 23, { f: F(16, 700), c: "#bfdbfe" }));
        txt(g, `Оноо ${e.tot}/100 · дараалал ${e.pO} · хариу ${e.pR} (${q.react < 0 ? "—" : nf(q.react, 1) + " с"} / хэм ${sc.t1} с) · зогсолт ${e.pS}`, 24, H - 16,
          { f: F(19, 800), c: okc(e.tot >= 60) });
      }
    });
  }
  function ui() {
    const sty = "font:600 12.5px/1.45 Manrope,system-ui,sans-serif;color:#334155", live = ph === 1 && st && st.t >= ELEAD;
    const grpH = (t, ids) => `<div style="${sty};margin-top:6px"><b>${t}</b></div><div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:3px">` +
      ids.map((a) => ubtn("r" + ERI[a], esc(ERN[a]), { on: !!(q && ph === 1 && q.log.some((l) => l[0] === a)) })).join("") + "</div>";
    X.ui(`<div style="${sty}">${ph === 1 ? (live ? `<b style="color:#b91c1c">${esc(EMS[q.id].n)}</b> — хариу үйлдлээ дарааллаар сонго` : "Хэвийн явж байна…") :
      `Нөхцөл ${Math.min(k + 1, ord.length)}/${ord.length} — «Дараагийн нөхцөл»`}</div>` +
      grpH("Тоормос ба зүтгэлт", ["trac", "svc", "emg", "rel", "sand"]) + grpH("Дохио ба холбоо", ["horn", "radio", "wait"]) +
      grpH("Аюулгүй байдал", ["prot", "insp", "dsl", "ext", "aid"]) + grpH("Хөдөлгөөн", ["cont", "back"]));
  }
  function score() {
    const n = ord.length, tot = Math.round(res.reduce((a, r) => a + r.tot, 0) / Math.max(1, n));
    return { tot, R: res.map((r, i) => [`${i + 1}. ${EMS[r.id].n}: ${r.tot}/100 (дараалал ${r.full}/${r.n}, хариу ${r.react < 0 ? "—" : nf(r.react, 1) + " с"})${r.fail ? " — осол" : ""}`, r.tot >= 70]) };
  }
  const I = {
    title: "Онцгой нөхцөлийн сургалт: аюулгүй ажиллагааны шийдвэр гаргалт",
    goal: "Санамсаргүй 6 онцгой нөхцөлд (ТМ тасрах, гал, гарам дээрх саад, буксын халалт, хориглох дохио хэтрэх, уруу замд тоормос сулрах, туслах өвдөх) " +
      "<b>зөв дарааллаар</b>, <b>хурдан</b> шийдвэр гаргаж, буруу шийдвэрийн үр дагаврыг 3D-д харах.",
    kit: ["Сургалтын галт тэрэг: 2ТЭ116 + 3 вагон", "Бүхээг: хурд, ТМ-ийн хэмжүүр, дохиоллын гэрэл, машинист ба туслах", "Хариу үйлдлийн 15 товч (тоормос, холбоо, аюулгүй байдал, хөдөлгөөн)",
      "Нөхцөлийн самбар: юу болсон, хугацаа, таны үйлдлүүд, зөв дараалал", "Гарам, хориглох дохио, хажуугийн зам, түргэн тусламж"],
    theory: "<p><b>Ерөнхий дараалал:</b> аюулыг таних → <b>хөдөлгөөнийг хамгаалах</b> (зүтгэлт таслах, тохирох тоормос) → <b>мэдээлэх</b> (ДСП, диспетчер, эсрэг/араас ирэх галт тэрэг) → " +
      "<b>бэхлэх, хамгаалах</b> → шалтгааныг шалгах → тушаалаар ажиллах.</p><p><b>Яаралтай тоормос (VI)</b> — хүн, галт тэрэгт шууд аюул (гарам дээрх саад, хориглох дохио хэтрэх, " +
      "хурд хяналтаас гарах) үед. Гал, буксын халалт, хүний өвчин зэрэгт <b>ажлын тоормосоор</b> тохиромжтой газар (гүүр, хонгилоос гадуур) зогсооно.</p>" +
      "<p><b>ТМ тасрах:</b> галт тэрэг өөрөө тоормослоно — зүтгэлтийг таслаад кран VI; суллах (II) нь салсан хэсгүүдийг мөргөлдүүлэх аюултай. " +
      "<b>Хориглох дохио хэтэрсний дараа</b> зөвшөөрөлгүй ухрах, цааш явах хориотой.</p><p>Бүх дараалал, хугацааны хэм — сургалтын; бодит журмыг байгууллагын заавраар мөрдөнө.</p>",
    safety: "Онцгой нөхцөлд эхлээд хүн, галт тэрэгний аюулгүй байдлыг хамгаалж, дараа нь мэдээлнэ. Зөвшөөрөлгүй ухрах, суллах, хөдлөхгүй. " +
      "Гал унтраахдаа дизелийг зогсоож түлшийг хаана; цахилгаан тоноглолыг усаар унтраахгүй.",
    steps: ["«Дараагийн нөхцөл» — хэвийн явж байхад анхаарлаа төвлөрүүл", "Нөхцөл үүсмэгц хариу үйлдлүүдийг зөв дарааллаар сонго",
      "Галт тэрэг зогсож, бүх алхам дуусахыг хүлээ", "Самбараас зөв дараалал, үр дагаврыг харьцуул", "6 нөхцөлийн дараа «Дүгнэлт»"],
    params: [],
    actions: [{ k: "go", n: "Дараагийн нөхцөл", icon: "play", pri: true }, { k: "chk", n: "Дүгнэлт", icon: "check" }, { k: "new", n: "Шинэ багц", icon: "shuffle" }],
    chart: { x: "Нөхцөл", y: "Оноо", type: "bar" },
    cols: ["№", "Нөхцөл", "Хариу, с", "Дараалал", "Буруу/илүү", "Үр дүн", "Оноо"],
    view: { pos: [0.0, 10.8, 12.8], target: [0.0, 0.4, -0.5] },
    reset() { seed = newSeed(); gen(); k = -1; ph = 0; st = null; q = null; res = []; off = 0; reset3D(); X.clearRows(); X.result(null); X.bars([]); ui(); dirty = true; },
    onAction(a) {
      if (/^r\d+$/.test(a)) { const r = ER[+a.slice(1)]; if (r) press(r[0]); return; }
      if (a === "go") begin();
      else if (a === "chk") {
        if (!res.length) { X.note("Эхлээд ядаж нэг нөхцөл гүйцээнэ үү", true); return; }
        const { tot, R } = score(); X.step(4);
        X.result(`<b>Онцгой нөхцөлийн дүгнэлт — ${tot}/100</b> (${res.length}/${ord.length} нөхцөл; гүйцээгээгүй нь 0)<br>` + R.map((r) => `${ok(r[1])} ${esc(r[0])}`).join("<br>") +
          "<br><small>Нөхцөл бүр: дараалал 60, хариу хугацаа 25, аюулгүй зогсолт 15; буруу шийдвэр −15, шаардлагагүй үйлдэл −5; осол гарвал ≤ 30. Журам — сургалтын.</small>");
      } else if (a === "new") { I.reset(); X.note("Шинэ багц: нөхцөлүүдийн дараалал шинэчлэгдлээ"); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); tt += dt;
      if (ph === 1) {
        const before = st.t < ELEAD, fast = q.react >= 0 ? 3 : 1, n = Math.max(1, Math.ceil(dt * fast / 0.02));
        for (let i = 0; i < n && ph === 1; i++) stepSim(dt * fast / n);
        if (before && st.t >= ELEAD) { X.note(`⚠ ${EMS[q.id].cue}`, true); ui(); }
        dirty = true;
      }
      draw3D(dt); if (dirty && g3(dt)) { dirty = false; drawBoard(); }
    },
    read() {
      const R = [["Нөхцөл", ord.length ? `${Math.max(0, k + 1)} / ${ord.length}` : "—"]];
      if (q) { R.push(["Одоогийн", EMS[q.id].sh], ["Хугацаа", nf(Math.max(0, st.t - ELEAD), 1), "с"], ["Хурд", nf(st.v, 1), "км/ц"], ["Хариу үйлдэл", q.react < 0 ? "—" : nf(q.react, 1), "с"],
        ["Үйлдэл", q.log.length], ["Төлөв", ph === 1 ? (q.fail ? "осол" : "явагдаж байна") : q.fail ? "осол" : "дууссан"]); }
      R.push(["Дундаж оноо", res.length ? Math.round(res.reduce((a, r) => a + r.tot, 0) / res.length) : "—"]); return R;
    },
    busy: () => ph === 1,
    snap() {
      const R = (v) => +(+v).toFixed(4);
      return { seed, k, ph, st: st ? Object.fromEntries(Object.entries(st).map(([a, b]) => [a, R(b)])) : {},
        q: q ? { id: q.id, log: q.log.map((l) => [ERI[l[0]], R(l[1])]), react: R(q.react), fail: q.fail, bad: q.bad.map((a) => ERI[a]), extra: q.extra.map((a) => ERI[a]), v: R(q.v) } : {},
        res: res.map((r) => [EMK.indexOf(r.id), r.tot, R(r.react), r.fail, r.full, r.n, r.err, r.pO, r.pR, r.pS, r.why]) };
    },
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.seed, 1, 4294967295, seed); gen(); k = int(s.k, -1, ord.length - 1, -1); ph = int(s.ph, 0, 2, 0); res = [];
      for (const r of arr(s.res, 7)) { if (!Array.isArray(r) || !EMK[int(r[0], 0, 6, 0)]) continue; const id = EMK[int(r[0], 0, 6, 0)], n = EMS[id].g.length;
        res.push({ id, tot: int(r[1], 0, 100, 0), react: num(r[2], -1, 999, -1), fail: int(r[3], 0, 1, 0), full: int(r[4], 0, n, 0), n, err: int(r[6], 0, 20, 0),
          pO: int(r[7], 0, 60, 0), pR: int(r[8], 0, 25, 0), pS: int(r[9], 0, 15, 0), why: oneOf(r[10], ["аюулгүй зогслоо", "хугацаа дууслаа", "осол"], "осол") }); }
      const qq = s.q && typeof s.q === "object" ? s.q : null; q = null; st = null;
      if (k >= 0 && qq && EMK.includes(qq.id) && qq.id === EMK[ord[k]]) {
        const id = qq.id, d = newSt(id), o = s.st && typeof s.st === "object" ? s.st : {};
        st = {}; for (const key of Object.keys(d)) st[key] = num(o[key], -1e5, 1e5, d[key]);
        st.v = clamp(st.v, 0, 140); st.b = int(st.b, 0, 2, 0); st.tr = int(st.tr, 0, 1, 1); st.sd = int(st.sd, 0, 1, 0); st.bf = clamp(st.bf, 0, 1); st.hit = clamp(st.hit, 0, 1); st.tilt = clamp(st.tilt, 0, 1);
        st.amb = clamp(st.amb, 0, 1); st.t = clamp(st.t, 0, ETMAX + ELEAD + 5); st.hz = d.hz;
        const ids = (a) => arr(a, 30).map((x) => ER[int(x, 0, ER.length - 1, 0)][0]);
        q = { id, log: arr(qq.log, 30).filter(Array.isArray).map((l) => [ER[int(l[0], 0, ER.length - 1, 0)][0], num(l[1], 0, 999, 0)]), react: num(qq.react, -1, 999, -1),
          fail: typeof qq.fail === "string" ? qq.fail.slice(0, 200) : "", bad: [...new Set(ids(qq.bad))], extra: [...new Set(ids(qq.extra))], v: num(qq.v, 0, 140, 0), note: [] };
      } else if (ph > 0) ph = 0;
      reset3D(); if (q && q.log.some((l) => l[0] === "aid") && q.id === "ill") kit.visible = true;
      bars(); ui(); dirty = true;
    },
    dispose() { K.free(); X.ui(""); },
  };
  return I;
};

L.sim("drx", (X, mode, sub) => (M[mode] || M.cons)(X, sub));
})();
