/* surgalt.mn — лабораторийн хөдөлгүүр «rmx»: төмөр замын засвар үйлчилгээ, оношилгоо 6–10 (ангилал «railmaint»). Депогийн засварчин, техникийн
   хяналтын инженерийн дадлагын түвшин; 1520 мм цариг, 2ТЭ116 төрлийн дизель илчит тэрэг, ачааны вагоны жишээгээр. Тоон утга бүр СУРГАЛТЫН УТГА —
   «норм» гэж тэмдэглэснээс бусад нь албан ёсны тоо биш.
   elr — цахилгаан тоноглолын засвар: 75 В-ын туслах хэлхээний 4 салаа (гэрэлтүүлэг, түлшний насос, тос шахах насос, удирдлага) — мультиметрээр
         хүчдэлийн уналтын арга ба эсэргүүцэл, мегаомметр 500/1000/2500 В; seed-ээр нэг гэмтэл (гал хамгаалагч, муу контакт, ороомог тасарсан,
         газардлага, чийгтэй тусгаарлагч). ТЭД-ийн стенд: ороомгийн эсэргүүцэл (20 °C-д шилжүүлэх), R15/R60 ба шингээлтийн коэффициент,
         коллекторын цохилт индикатороор. Хэмжилт бүр цаг зарцуулна. (loco.circuit — зүтгэх хэлхээний бүлэглэл; энд засварын хэмжилт.)
   brk — тоормосны засвар: агаар хуваарилагчийн туршилтын стенд (цэнэглэлт, зөөлөн байдал, мэдрэг байдал, цилиндр дүүргэх, суллах, нягт) —
         ажлын камер / нөөц резервуар / цилиндрийн хийн загвар, seed-ээр гэмтэл (диафрагм, золотник, жийрэг, дроссель); вагон дээр шугамын нягт,
         ишний гаралтыг тохируулагчаар тохируулах, колодкийн зузаан ба солих. (prb — ажиллагааны 3D; энд засварын сорил ба норм.)
   pm  — урьдчилан сэргийлэх үйлчилгээ: ТО-2…КР мөчлөг, 12–20 илчит тэрэгний паркийн 1 жилийн Гант хуваарь (депогийн байрны багтаамж, дараалал),
         бэлэн байдал, зардал; Вейбулл (β, η) → насны орлуулалтын бодлого C(T), оновчтой T*, β ≤ 1 үед урьдчилан солих утгагүй.
   flt — гэмтлийн симулятор: 5 бүлэг шинж тэмдэг, 20 гэмтэл (илчит тэрэг ба вагон), 20 шалгалт (цаг, зардал), гэмтлийн мод, FMEA (S×O×D = RPN).
   ctr — техникийн хяналтын төв: 48 вагон + 10 илчит тэрэг; ПТО, буксын халалт илрүүлэгч, дугуйн цохилтын мэдрэгч, бортын оношилгоо (seed);
         самбар (эрэмбэлэх, шүүх), дохиоллын босго → хуурамч ба алдсан дохио, ROC муруй, салгах шийдвэрийн зардал.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (том тоног төхөөрөмж — масштабтай диорам). Кадр бүрд геометр, материал, канвас
   үүсгэхгүй; давтагдах биет — InstancedMesh; санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap-д хадгална); канвас ≤ 10 Гц, өөрчлөгдсөн үед. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const oneOf = (v, list, d) => list.includes(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v), s = a.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); return (v < 0 && +s !== 0 ? "−" : "") + s; };
const grp = (v) => Number.isFinite(v) ? (v < 0 ? "−" : "") + String(Math.round(Math.abs(v))).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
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
let SEQ = 0;
const newSeed = () => ((Math.imul((Date.now() % 2147483647) | 0, 2654435761) ^ Math.imul(++SEQ, 0x9E3779B1)) >>> 0) || 1;
const pickI = (r, n) => Math.min(n - 1, Math.floor(r() * n));
const seedOf = (v) => (num(v, 1, 4294967295, 1) >>> 0) || 1;
const strs = (a, n, re) => Array.isArray(a) ? a.filter((x) => typeof x === "string" && re.test(x)).slice(0, n) : [];
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px) => `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function line2(c, pts, col, lw = 2, dash) { c.strokeStyle = col; c.lineWidth = lw; c.setLineDash(dash || []); c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
  c.stroke(); c.setLineDash([]); }
function box2(c, x, y, w, h, fill, stroke, lw = 2) { if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.strokeRect(x, y, w, h); } }
const fit = (c, s, w) => { s = String(s); if (c.measureText(s).width <= w) return s; while (s.length > 1 && c.measureText(s + "…").width > w) s = s.slice(0, -1); return s + "…"; };

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
function imesh(X, geo, mt, n, parent, col) {
  const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m);
  for (let i = 0; i < Math.max(1, n); i++) hide(m, i); if (col) { const c = X.col(col); for (let i = 0; i < Math.max(1, n); i++) m.setColorAt(i, c); } return m;
}
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
const cylG = (r, h, x = 0, y = 0, z = 0, seg = 12, r2) => { const g = new T.CylinderGeometry(r, r2 ?? r, h, seg); g.translate(x, y + h / 2, z); return g; };
// x тэнхлэгийн дагуух төвтэй цилиндр
const cylC = (X, r, len, c, o = {}, seg = 24) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, len, seg), typeof c === "string" ? X.mat(c, o) : c); m.rotation.z = Math.PI / 2; return m; };
// нэгж цилиндрийг (тэнхлэг y, суурь 0) a → b хооронд сунгана (утас, туйвуур) — геометр үүсгэхгүй
function stretch(m, a, b) { _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = Math.max(1e-4, _v.length()); _v.multiplyScalar(1 / l); m.position.set(a[0], a[1], a[2]);
  m.quaternion.setFromUnitVectors(UPV, _v); m.scale.set(1, l, 1); }
// манометр (1 эсвэл 2 зүүтэй): {g, set(v, v2)}
function gauge(X, o = {}) {
  const r = o.r || 0.3, lo = o.min ?? 0, hi = o.max ?? 10, st = o.step || (hi - lo) / 5, g = new T.Group();
  const body = X.cyl(r, r, 0.12, o.body || "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const [cv, c] = canvas(256, 256); c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const ang = (v) => (-135 + 270 * (v - lo) / (hi - lo)) * D2R;
  if (o.red != null) { c.strokeStyle = "#ef4444"; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 108, ang(o.red) - Math.PI / 2, ang(hi) - Math.PI / 2); c.stroke(); }
  for (let v = lo; v <= hi + 1e-9; v += st / 5) { const a = ang(v), maj = Math.abs((v - lo) / st - Math.round((v - lo) / st)) < 1e-6, l = maj ? 20 : 10; c.strokeStyle = "#111827";
    c.lineWidth = maj ? 3 : 1.4; c.beginPath(); c.moveTo(Math.sin(a) * 116, -Math.cos(a) * 116); c.lineTo(Math.sin(a) * (116 - l), -Math.cos(a) * (116 - l)); c.stroke(); }
  c.font = F(22, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = lo; v <= hi + 1e-9; v += st) { const a = ang(v); c.fillText(String(+v.toFixed(2)), Math.sin(a) * 80, -Math.cos(a) * 80); }
  c.font = F(19, 800); c.fillStyle = "#334155"; c.fillText(o.unit || "кгс/см²", 0, 46); if (o.title) { c.font = F(18, 800); c.fillText(o.title, 0, 74); }
  const face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.063; g.add(face);
  const mk = (cc, z) => { const ng = new T.BoxGeometry(0.02, r * 0.8, 0.006); ng.translate(0, r * 0.8 / 2 - r * 0.1, 0); const n = new T.Mesh(ng, X.mat(cc, { r: 0.4 })); n.position.z = z; g.add(n); return n; };
  const n1 = mk(o.c1 || "#dc2626", 0.072), n2 = o.two ? mk(o.c2 || "#111827", 0.078) : null;
  const cl = (v) => clamp(fin(v, lo), lo - 0.02 * (hi - lo), hi * 1.04);
  return { g, set(v, v2) { n1.rotation.z = -ang(cl(v)); if (n2 && v2 != null) n2.rotation.z = -ang(cl(v2)); } };
}
// бөөмсийн систем (ShaderMaterial): нэг draw call, бөөм бүр өөрийн өнгө, тунгалаг, хэмжээтэй
function ptsys(X, n, o = {}) {
  const geo = new T.BufferGeometry(), pos = new Float32Array(n * 3), pc = new Float32Array(n * 3), al = new Float32Array(n), sz = new Float32Array(n);
  geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("pcol", new T.BufferAttribute(pc, 3)); geo.setAttribute("alpha", new T.BufferAttribute(al, 1));
    geo.setAttribute("psize", new T.BufferAttribute(sz, 1));
  const m = new T.ShaderMaterial({ uniforms: { uS: { value: o.scale || 700 } }, transparent: true, depthWrite: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending,
    vertexShader: "attribute vec3 pcol; attribute float alpha; attribute float psize; uniform float uS; varying vec3 vC; varying float vA; void main(){ vC = pcol; vA = alpha; vec4 mv = modelViewMatrix " +
      "* vec4(position, 1.0); gl_PointSize = clamp(psize * uS / max(0.2, -mv.z), 1.0, 96.0); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying vec3 vC; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; gl_FragColor = vec4(vC, vA * (1.0 - r)); }" });
  const p = new T.Points(geo, m); p.frustumCulled = false; p.renderOrder = 6; (o.parent || X.g).add(p);
  return { p, pos, pc, al, sz, n, upd() { for (const k of ["position", "pcol", "alpha", "psize"]) geo.attributes[k].needsUpdate = true; } };
}
const hex3 = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
// хөлтэй дэлгэц (X.screen): {g, scr}
function stand(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.set(s * w * 0.38, 0, -0.06); g.add(leg); }); }
  return { g, scr };
}
// z тэнхлэгийн дагуух төвтэй цилиндр
const cylZ = (X, r, len, c, o = {}, seg = 24) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, len, seg), typeof c === "string" ? X.mat(c, o) : c); m.rotation.x = Math.PI / 2; return m; };
// дугуйн хос (z тэнхлэгийн дагуу, төв 0): тэнхлэг + 2 дугуй (гребеньтэй)
function wheelset(X, parent, x, y, gw, r, o = {}) {
  const g = new T.Group(); g.position.set(x, y, 0); parent.add(g); const tw = r * 0.22;
  g.add(cylZ(X, r * 0.16, gw + r * 0.9, o.axle || "#52525b", { m: 0.7, r: 0.35 }, 12));
  for (const s of [-1, 1]) { const w = cylZ(X, r, tw, o.wheel || "#3f3f46", { m: 0.75, r: 0.35 }, 28); w.position.z = s * gw / 2; g.add(w);
    const fl = cylZ(X, r * 1.08, r * 0.05, "#27272a", { m: 0.7, r: 0.4 }, 28); fl.position.z = s * (gw / 2 - tw / 2 - r * 0.025); g.add(fl); }
  return g;
}

const M = {};

/* ======================= elr — цахилгаан тоноглолын засвар: туслах хэлхээ 75 В ба ТЭД-ийн хэмжилт ======================= */
const ELR = {
  U0: 75, Rs: 0.012, Rf: 0.015, Rc: 0.008, Rw: 0.035,
  BR: [
    { n: "Гэрэлтүүлэг", RL: 4.7, Rdc: 0.52, kind: "lamp" }, { n: "Түлшний насос", RL: 9.4, Rdc: 1.15, kind: "motor" },
    { n: "Тос шахах насос", RL: 2.6, Rdc: 0.31, kind: "motor" }, { n: "Удирдлагын хэлхээ", RL: 22, Rdc: 21.5, kind: "coil" },
  ],
  FT: ["fuse", "contact", "open", "ground", "damp"],
  FN: { fuse: "Гал хамгаалагч тасарсан", contact: "Муу контакт (шилжилтийн эсэргүүцэл их)", open: "Ачааллын ороомог тасарсан", ground: "Газардлага (их биед холбогдсон)", damp: "Тусгаарлагч чийгтэй" },
  TM: { V: 2, R: 4, M: 6, W: 8, MT: 5, I: 1.5 }, // хэмжилт бүрийн хугацаа, мин (сургалтын)
  W: { a: ["Якорийн ороомог", 0.0121], m: ["Гол туйлын ороомог", 0.0094], d: ["Нэмэлт туйлын ороомог", 0.0068] },
  EL: { f: "гал хамгаалагч", c: "контакт", l: "ачаалал" }, TED: { ok: "ok", damp: "dry", turn: "rewind", runout: "turn" },
};
const elrSym = (ft, b) => ft === "fuse" || ft === "open" ? `«${b.n}» огт ажиллахгүй` : ft === "contact" ? (b.kind === "lamp" ? "Гэрэл бүдэг, анивчдаг" : `«${b.n}» сул, тасалдаж ажилладаг`)
  : ft === "ground" ? "Газардлагын реле ажилласан (салаа тодорхойгүй)" : "Чийглэг үед газардлагын дохио үе үе гардаг (салаа тодорхойгүй)";
function elrGen(sd) {
  const r = rng(sd), ft = ELR.FT[pickI(r, 5)], fb = pickI(r, 4), ted = ["ok", "damp", "turn", "runout"][pickI(r, 4)], tm = Math.round(12 + r() * 16);
  const iso = [0, 1, 2, 3].map(() => 6 + r() * 34), rc = [0, 1, 2, 3].map(() => ELR.Rc * (0.8 + r() * 0.5));
  if (ft === "ground") iso[fb] = 0.004 + r() * 0.02; if (ft === "damp") iso[fb] = 0.12 + r() * 0.24; if (ft === "contact") rc[fb] = 0.7 + r() * 1.5;
  const dev = { a: (r() - 0.5) * 0.03, m: (r() - 0.5) * 0.03, d: (r() - 0.5) * 0.03 }; if (ted === "turn") dev[r() < 0.5 ? "m" : "d"] = -(0.09 + r() * 0.07);
  const k = ted === "damp" ? 1.04 + r() * 0.18 : 1.45 + r() * 0.75, r60 = ted === "damp" ? 0.9 + r() * 1.6 : 12 + r() * 50;
  const ro = ted === "runout" ? 0.085 + r() * 0.06 : 0.012 + r() * 0.02, ph = r() * TAU, b2 = 0.15 + r() * 0.25, ind = [];
  for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4; ind.push(0.1 + ro / 2 * Math.cos(a - ph) + b2 * ro / 2 * Math.cos(2 * a + ph * 1.7)); }
  return { ft, fb, ted, tm, iso, rc, dev, k, r60, ind };
}
function elrSolve(Rm, on) {
  const br = ELR.BR.map(() => ({ I: 0, f: 0, c: 0, l: 0 })); let Ub = on ? ELR.U0 : 0;
  if (!on) return { Ub, br };
  for (let it = 0; it < 3; it++) {
    let It = 0;
    ELR.BR.forEach((b, i) => {
      const me = Rm.fb === i, fu = me && Rm.ft === "fuse", op = me && Rm.ft === "open", Rt = ELR.Rf + Rm.rc[i] + b.RL + ELR.Rw, I = fu || op ? 0 : Ub / Rt; It += I;
      br[i] = { I, f: fu ? Ub : I * ELR.Rf, c: I * Rm.rc[i], l: op ? Ub : I * b.RL };
    });
    Ub = ELR.U0 - ELR.Rs * It;
  }
  return { Ub, br };
}
M.elr = (X) => {
  const P = X.p, BR = ELR.BR, NB = BR.length;
  let seed = 1, Rm = elrGen(1), sol = elrSolve(Rm, true), st = null, dirty = true, dirtyT = true;
  const fresh = () => ({ t: 0, n: 0, viol: 0, meth: 0, keys: [], last: "", meg: null, ip: 0, done: false, sc: -1 });
  st = fresh();
  const bi = () => P.br === "T" ? -1 : clamp((parseInt(P.br, 10) || 1) - 1, 0, NB - 1);
  const sym = () => elrSym(Rm.ft, BR[Rm.fb]);
  const runout = () => { if (st.ip < 8) return NaN; const a = Rm.ind; return Math.max(...a) - Math.min(...a); };
  const megN = () => Math.log(Rm.k) / Math.log(4), megR = (t, mv) => Rm.r60 * Math.pow(Math.max(t, 1) / 60, megN()) * (mv === 500 ? 1.08 : 1);
  const rOf = (i, e) => { const me = Rm.fb === i; if (e === "f") return me && Rm.ft === "fuse" ? Infinity : ELR.Rf; if (e === "c") return Rm.rc[i]; return me && Rm.ft === "open" ? Infinity : BR[i].Rdc; };
  const ohm = (v) => !Number.isFinite(v) ? "∞ (тасархай)" : v < 1 ? nf(v * 1000, 0) + " мОм" : nf(v, 2) + " Ом";

  /* ---- 3D: самбар (4 салаа), тэжээл, мультиметр, схемийн дэлгэц, ТЭД-ийн стенд ---- */
  const BZ = -2.3, RY = [3.75, 2.85, 1.95, 1.05], EX = { f: -6.9, c: -5.65, l: -4.3 }, TPX = [-7.45, -6.35, -5.0, -3.55];
  X.add(X.rbox(6.8, 4.5, 0.16, 0.05, "#cbd5e1", { r: 0.7 }), -4.6, 0.05, BZ);
  X.add(X.box(0.14, 3.7, 0.08, "#b45309", { m: 0.7, r: 0.35 }), -7.75, 0.7, BZ + 0.13); X.add(X.box(0.14, 3.7, 0.08, "#1d4ed8", { m: 0.6, r: 0.35 }), -3.3, 0.7, BZ + 0.13);
  const src = X.add(X.rbox(1.3, 0.9, 0.8, 0.06, "#334155", { r: 0.5 }), -7.3, 0, -1.2); X.tag(src, "Туслах генератор / аккумулятор — 75 В тогтмол (сургалтын)");
  const srcT = X.text("75 В", { w: 0.7, size: 60, color: "#f8fafc", bg: "#334155" }); X.add(srcT, -7.3, 0.5, -0.79);
  const wireM = X.mat("#a16207", { m: 0.6, r: 0.4 }), tpM = X.mat("#ef4444", { r: 0.4, e: "#7f1d1d", ei: 0.4 });
  const lampM = [], spin = [], relay = [], elG = [];
  RY.forEach((y, i) => {
    const w = new T.Mesh(boxG(4.45, 0.035, 0.03), wireM); w.position.set(-5.5, y - 0.02, BZ + 0.14); X.g.add(w);
    const fg = new T.Group(); fg.position.set(EX.f, y, BZ + 0.3); X.g.add(fg);
    fg.add(cylC(X, 0.11, 0.5, "#f8fafc", { r: 0.3 })); for (const s of [-1, 1]) { const cap = cylC(X, 0.13, 0.09, "#cbd5e1", { m: 0.8, r: 0.3 }); cap.position.x = s * 0.26; fg.add(cap); }
    const cg = new T.Group(); cg.position.set(EX.c, y - 0.25, BZ + 0.3); X.g.add(cg);
    cg.add(X.rbox(0.62, 0.5, 0.36, 0.04, "#1f2937", { r: 0.5 })); const cb = X.box(0.4, 0.05, 0.08, "#d97706", { m: 0.8, r: 0.3 }); cb.position.set(0, 0.52, 0.06); cg.add(cb);
    const lg = new T.Group(); lg.position.set(EX.l, y, BZ + 0.32); X.g.add(lg); let lm = null;
    if (BR[i].kind === "lamp") { lm = own(X, "#fef9c3", { e: "#facc15", ei: 0, r: 0.3 }); const b = new T.Mesh(new T.SphereGeometry(0.24, 20, 14), lm); lg.add(b); const base = cylC(X, 0.1, 0.2,
      "#9ca3af", { m: 0.7 }); base.position.x = -0.28; lg.add(base); }
    else if (BR[i].kind === "motor") { lg.add(cylC(X, 0.26, 0.62, "#0f766e", { r: 0.5, m: 0.3 })); const sh = new T.Group(); sh.position.x = 0.36; lg.add(sh);
      for (let k = 0; k < 3; k++) { const bl = X.box(0.03, 0.22, 0.07, "#e5e7eb", { m: 0.5 }); bl.rotation.x = k * TAU / 3; sh.add(bl); } spin[i] = sh; }
    else { lg.add(X.rbox(0.5, 0.46, 0.34, 0.04, "#475569", { r: 0.5 })); const coil = X.cyl(0.11, 0.11, 0.3, "#b45309", { m: 0.6 }); coil.position.set(-0.08, 0.08, 0.1); lg.add(coil);
      const arm = X.box(0.32, 0.04, 0.12, "#9ca3af", { m: 0.7 }); arm.position.set(0.04, 0.42, 0.1); lg.add(arm); relay[i] = arm; lg.position.y = y - 0.23; }
    lampM[i] = lm; elG[i] = { f: fg, c: cg, l: lg };
    TPX.forEach((x) => { const tp = new T.Mesh(new T.SphereGeometry(0.06, 12, 8), tpM); tp.position.set(x, y, BZ + 0.2); X.g.add(tp); });
    const nm = X.text(`${i + 1}. ${BR[i].n}`, { w: 1.55, size: 40, color: "#0f172a", bg: "#f8fafc" }); X.add(nm, -2.2, y, BZ + 0.1);
    for (const e of ["f", "c", "l"]) X.tag(elG[i][e], `Салаа ${i + 1} «${BR[i].n}» — ${ELR.EL[e]} (дарж хэмжинэ)`, () => pickEl(i, e));
  });
  const earthM = own(X, "#7f1d1d", { e: "#ef4444", ei: 0, r: 0.4 }), earth = new T.Mesh(new T.SphereGeometry(0.14, 16, 12), earthM); earth.position.set(-3.0, 4.75, BZ + 0.2); X.g.add(earth);
  X.tag(earth, "Газардлагын реле — тусгаарлагч их биед холбогдвол гэрэлтэнэ");
  const sch = stand(X, 3.7, 2.35, 2.05, { px: 1024 }); X.add(sch.g, 0.55, 0, -2.1); X.tag(sch.scr.mesh, "Туслах хэлхээний схем — хэмжсэн утгууд");
  X.add(X.box(1.9, 1.15, 1.1, "#64748b", { r: 0.7 }), 0.55, 0, 0.9);
  const mm = X.device({ w: 1.3, h: 0.85, d: 0.45, color: "#facc15", screen: { w: 1.0, h: 0.36, y: 0.6, bg: "#0b1f14", fg: "#7dffb2", px: 360 } }); X.add(mm.g, 0.55, 1.15, 0.95); X.tag(mm.g,
    "Мультиметр (V, Ω) — сонгосон багажийн заалт");
  const prR = X.cyl(0.015, 0.05, 0.32, "#dc2626", { r: 0.4 }), prB = X.cyl(0.015, 0.05, 0.32, "#111827", { r: 0.4 }); prR.rotation.x = prB.rotation.x = -Math.PI / 2; X.g.add(prR, prB);
  const leadG = new T.CylinderGeometry(0.018, 0.018, 1, 6); leadG.translate(0, 0.5, 0);
  const leadR = new T.Mesh(leadG, X.mat("#dc2626", { r: 0.5 })), leadB = new T.Mesh(leadG, X.mat("#111827", { r: 0.5 })); X.g.add(leadR, leadB);
  // ТЭД-ийн стенд
  const TX = 5.3, TZ = -0.4, TY = 1.75;
  X.add(X.box(4.6, 0.42, 2.4, "#475569", { r: 0.7, m: 0.2 }), TX - 0.2, 0, TZ);
  for (const s of [-1, 1]) X.add(X.box(0.5, 0.55, 1.6, "#334155", { r: 0.6 }), TX + s * 1.0, 0.42, TZ);
  const ted = cylC(X, 1.15, 2.8, "#14532d", { r: 0.55, m: 0.3 }, 36); X.add(ted, TX + 0.45, TY, TZ); X.tag(ted, "ТЭД (ЭД-118А төрлийн, цуваа өдөөлттэй) — ороомгийн эсэргүүцэл, тусгаарлагчийг хэмжинэ", () => pickTed());
  for (const s of [-1, 1]) X.add(cylC(X, 1.2, 0.14, "#1f2937", { m: 0.5 }, 36), TX + 0.45 + s * 1.42, TY, TZ);
  const comm = new T.Group(); comm.position.set(TX - 1.35, TY, TZ); X.g.add(comm);
  comm.add(cylC(X, 0.7, 0.55, "#b87333", { m: 0.85, r: 0.3 }, 40)); const shaft = cylC(X, 0.17, 1.1, "#9ca3af", { m: 0.8, r: 0.3 }); shaft.position.x = -0.5; comm.add(shaft);
  const bars = imesh(X, new T.BoxGeometry(0.56, 0.03, 0.05), X.mat("#3f2a14", { r: 0.6 }), 24, comm);
  for (let k = 0; k < 24; k++) { const a = k * TAU / 24; _q.setFromAxisAngle(_s.set(1, 0, 0), a); _m4.compose(_v.set(0, Math.cos(a) * 0.705, Math.sin(a) * 0.705), _q, _s.set(1, 1, 1));
    bars.setMatrixAt(k, _m4); } U(bars);
  X.tag(comm, "Коллектор — дарахад 45° эргүүлж индикатороор уншина", () => rot());
  for (const z of [-0.35, 0.35]) X.add(X.box(0.2, 0.32, 0.16, "#111827", { r: 0.6 }), TX - 1.3, TY + 0.7, TZ + z);
  X.add(X.rbox(0.8, 0.35, 0.5, 0.04, "#1f2937", { r: 0.5 }), TX + 1.3, TY + 1.0, TZ + 0.55);
  X.add(X.cyl(0.05, 0.05, 2.4, "#9ca3af", { m: 0.8 }), TX - 1.35, 0.42, TZ + 1.15); X.add(X.box(0.06, 0.06, 0.9, "#9ca3af", { m: 0.8 }), TX - 1.35, 2.78, TZ + 0.75);
  const dial = gauge(X, { r: 0.34, min: 0, max: 0.2, step: 0.05, unit: "мм" }); X.add(dial.g, TX - 1.35, 3.25, TZ + 0.75); X.tag(dial.g, "Индикатор (0.01 мм) — коллекторын цохилт");
  X.add(X.cyl(0.02, 0.02, 0.36, "#d1d5db", { m: 0.8 }), TX - 1.35, TY + 0.68, TZ + 0.0);
  const meg = X.device({ w: 1.25, h: 0.8, d: 0.7, color: "#dc2626", screen: { w: 0.95, h: 0.34, y: 0.56, bg: "#111827", fg: "#fde68a", px: 360 } }); X.add(meg.g, 7.2, 0, 1.4, -0.4); X.tag(meg.g,
    "Мегаомметр 500 / 1000 / 2500 В");
  const tsc = stand(X, 2.6, 1.35, 3.35, { px: 768 }); X.add(tsc.g, TX + 0.6, 0, TZ - 1.5); X.tag(tsc.scr.mesh, "ТЭД: R(t), коллекторын цохилт");
  let angV = 0, prevMM = "";

  function pickEl(i, e) { X.setParam("br", String(i + 1)); X.setParam("el", e); if (P.inst === "W") X.setParam("inst", P.pwr ? "V" : "R"); measure(); }
  function pickTed() { X.setParam("br", "T"); if (P.inst !== "W" && P.inst !== "M") X.setParam("inst", "W"); measure(); }
  const cost = (m) => { st.t += m; st.n++; dirty = true; };
  const rec = (k) => { if (!st.keys.includes(k) && st.keys.length < 80) st.keys.push(k); };
  function measure() {
    const inst = P.inst, i = bi();
    if (inst === "V") {
      if (i < 0) return X.note("ТЭД стенд дээр хүчдэл хэмжих цэггүй — микроомметр, мегаомметр, индикатор хэрэглэнэ", true);
      if (!P.pwr) return X.note("Хүчдэлийн уналтын аргад хэлхээнд 75 В өгч, ачааллыг асаасан байх ёстой", true);
      const e = P.el, v = sol.br[i][e], ok = e === "l" ? v >= 70 : v <= 0.5; rec("V" + (i + 1) + e); cost(ELR.TM.V);
      st.last = `U ${i + 1}·${ELR.EL[e]} = ${nf(v, 2)} В`;
      X.row(["Хүчдэлийн уналт (V)", `${i + 1} · ${ELR.EL[e]}`, `${nf(v, 2)} В`, e === "l" ? "≥ 70 В" : "≤ 0.5 В", ok ? "хэвийн" : "хэвийн бус", ELR.TM.V]); X.step(1);
    } else if (inst === "R") {
      if (P.pwr) { st.viol++; dirty = true; return X.note("Хүчдэлтэй хэлхээнд Ом-метр хэрэглэхгүй! Эхлээд 75 В-ыг тасал (аюулгүй ажиллагааны зөрчил)", true); }
      if (i < 0) return X.note("ТЭД-ийн ороомгийн бага эсэргүүцлийг микроомметрээр хэмжинэ", true);
      const e = P.el, v = rOf(i, e), ok = e === "l" ? Number.isFinite(v) && Math.abs(v / BR[i].Rdc - 1) <= 0.15 : v <= 0.05; rec("R" + (i + 1) + e); cost(ELR.TM.R);
      st.last = `R ${i + 1}·${ELR.EL[e]} = ${ohm(v)}`;
      X.row(["Эсэргүүцэл (Ω)", `${i + 1} · ${ELR.EL[e]}`, ohm(v), e === "l" ? `≈ ${nf(BR[i].Rdc, 2)} Ом` : "≤ 50 мОм", ok ? "хэвийн" : "хэвийн бус", ELR.TM.R]); X.step(2);
    } else if (inst === "M") {
      if (P.pwr) { st.viol++; dirty = true; return X.note("Хүчдэлтэй хэлхээнд мегаомметр хэрэглэхгүй! 75 В-ыг тасалж, хэлхээг салга (зөрчил)", true); }
      const mv = +P.mv;
      if (i < 0) {
        if (st.meg && st.meg.on) return X.note("R15/R60 хэмжилт явагдаж байна — 60 с хүлээ");
        if (mv === 2500) { st.viol++; dirty = true; return X.note("ТЭД-ийн (≤ 1000 В) тусгаарлагчийг 2500 В-оор шалгахгүй — 1000 В сонго (зөрчил)", true); }
        if (mv === 500) { st.meth++; X.note("ТЭД-ийн тусгаарлагчийг 1000 В-ын мегаомметрээр хэмжинэ — 500 В-ын заалт өндөр гарч, чийгийг нууна", true); }
        st.meg = { on: true, t: 0, mv, a: 0, b: 0 }; X.plotClear(); cost(ELR.TM.MT); rec("MT" + mv); st.last = `R15/R60 — ${mv} В, хэмжиж байна…`; dirtyT = true;
      } else {
        if (mv === 2500) { st.viol++; X.note("75 В-ын хэлхээнд 2500 В хэрэглэхгүй — хагас дамжуулагч, конденсатор эвдэрнэ (зөрчил)", true); }
        else if (mv === 1000) { st.meth++; X.note("75 В-ын хэлхээний тусгаарлагчийг 500 В-оор хэмжинэ", true); }
        const v = Rm.iso[i] * (mv === 500 ? 1 : 0.97), ok = v >= 0.5; rec("M" + (i + 1)); cost(ELR.TM.M);
        const vs = v < 1 ? `${nf(v * 1000, 0)} кОм` : `${nf(v, 1)} МОм`; st.last = `R_тусг ${i + 1} = ${vs} (${mv} В)`;
        X.row(["Тусгаарлагч (МОм)", `${i + 1} · ${BR[i].n}`, vs, "≥ 0.5 МОм", ok ? "хэвийн" : "хэвийн бус", ELR.TM.M]); X.step(2);
      }
    } else {
      if (i >= 0) return X.note("Микроомметр — ТЭД-ийн ороомогт («Хэмжих объект»: ТЭД)", true);
      const w = P.wnd, [nm, R20] = ELR.W[w], kT = 1 + 0.004 * (Rm.tm - 20), Rt = R20 * (1 + Rm.dev[w]) * kT, Rc = Rt / kT, d = (Rc / R20 - 1) * 100;
      rec("W" + w); cost(ELR.TM.W); st.last = `${nm}: ${nf(Rt * 1000, 2)} мОм → R₂₀ ${nf(Rc * 1000, 2)}`;
      X.row(["Ороомгийн R (мкОм-метр)", nm, `${nf(Rt * 1000, 2)} мОм (${Rm.tm} °C) → R₂₀ = ${nf(Rc * 1000, 2)} мОм (${d >= 0 ? "+" : ""}${nf(d, 1)} %)`, `${nf(R20 * 1000, 2)} мОм ±5 %`,
        Math.abs(d) <= 5 ? "хэвийн" : "хэвийн бус", ELR.TM.W]);
      X.step(3); dirtyT = true;
    }
  }
  function rot() {
    if (st.ip >= 8) { X.note("8 байрлал уншигдсан — коллекторын цохилт тодорхойлогдлоо"); return; }
    const j = st.ip; rec("I" + j); cost(ELR.TM.I); st.ip++; st.last = `Индикатор ${j * 45}° — ${nf(Rm.ind[j], 3)} мм`; dirtyT = true;
    if (st.ip === 8) { const ro = runout(); X.row(["Коллекторын цохилт", "8 байрлал (45°)", `${nf(ro, 3)} мм`, "≤ 0.05 мм", ro <= 0.05 ? "хэвийн" : "хэвийн бус", 8 * ELR.TM.I]); X.step(4); }
  }
  function score() {
    const okB = +P.dBr === Rm.fb + 1, okT = P.dTy === Rm.ft, tAns = ELR.TED[Rm.ted], okE = P.dTed === tAns;
    const nW = ["a", "m", "d"].filter((w) => st.keys.includes("W" + w)).length, megOk = st.keys.includes("MT1000") && st.meg && !st.meg.on && st.meg.mv === 1000, indOk = st.ip >= 8;
    const opt = (["fuse", "contact", "open"].includes(Rm.ft) ? 3 * ELR.TM.V + ELR.TM.R : 3 * ELR.TM.M) + 3 * ELR.TM.W + ELR.TM.MT + 8 * ELR.TM.I;
    const sT = st.t <= 1.3 * opt ? 15 : st.t <= 2 * opt ? 8 : 3, sS = Math.max(0, 15 - 5 * st.viol - 2 * st.meth), sC = Math.round(nW / 3 * 4) + (megOk ? 3 : 0) + (indOk ? 3 : 0);
    const sc = (okB ? 15 : 0) + (okT ? 20 : 0) + (okE ? 25 : 0) + sS + sC + sT; st.sc = sc; st.done = true; dirty = dirtyT = true; X.step(5);
    const ck = (b) => b ? "✓" : "✗", tedN = { ok: "хэвийн", dry: "хатаах", rewind: "ороомгийн засвар", turn: "коллектор зорох" };
    const k = st.meg && st.meg.a > 0 && st.meg.b > 0 ? st.meg.b / st.meg.a : NaN;
    X.result(`<b>Цахилгаан тоноглолын засвар — ${sc}/100</b><br>` +
      `${ck(okB && okT)} Туслах хэлхээ: жинхэнэ гэмтэл — <b>салаа ${Rm.fb + 1} «${esc(BR[Rm.fb].n)}», ${esc(ELR.FN[Rm.ft])}</b>; таны ` +
        `дүгнэлт: салаа ${+P.dBr || "—"}, ${esc(ELR.FN[P.dTy] || "—")} (${okB ? 15 : 0} + ${okT ? 20 : 0}/35)<br>` +
      `${ck(okE)} ТЭД: төлөв — <b>${esc(tedN[tAns])}</b>; таны дүгнэлт: ${esc(tedN[P.dTed] || "—")} (${okE ? 25 : 0}/25). ` +
        `R₆₀ = ${nf(st.meg && st.meg.b ? st.meg.b : NaN, 1)} МОм, k = R₆₀/R₁₅ = ${nf(k, 2)} (норм ≥ 3 МОм, k ≥ 1.3); цохилт ${nf(runout(), 3)} мм (≤ 0.05)<br>` +
      `${ck(sS === 15)} Арга, аюулгүй ажиллагаа: зөрчил ${st.viol}, аргын алдаа ${st.meth} (${sS}/15) · ${ck(sC === 10)} ТЭД-ийн хэмжилтийн бүрэн ` +
        `байдал: ороомог ${nW}/3, R15/R60 (1000 В) ${megOk ? "✓" : "✗"}, цохилт ${indOk ? "✓" : "✗"} (${sC}/10)<br>` +
      `${ck(sT === 15)} Хугацаа: ${nf(st.t, 1)} мин, хэмжилт ${st.n}; оновчтой ≈ ${nf(opt, 0)} мин (${sT}/15). Хүчдэлийн уналтын арга гал хамгаалагч / контакт / ачааллыг 3 хэмжилтээр ялгадаг; ` +
        `газардлагыг салаа тус бүрийн тусгаарлагчаар.`);
  }
  function recalc() { sol = elrSolve(Rm, !!P.pwr); dirty = true; }
  function drawSch() {
    sch.scr.set((c, W, H) => {
      txt(c, "Туслах хэлхээ 75 В — хүчдэлийн уналтын арга", 24, 34, { f: F(30, 800), c: "#93c5fd" });
      c.font = F(24, 700); txt(c, fit(c, "Гомдол: " + sym(), W - 60), 24, 76, { f: F(24, 700), c: "#fde68a" });
      const x0 = 80, x1 = 950, y0 = 130, dy = 118, sel = bi(), hl = st.done;
      line2(c, [[x0, y0 - 20], [x0, y0 + 3 * dy + 30]], P.pwr ? "#f59e0b" : "#64748b", 6); line2(c, [[x1, y0 - 20], [x1, y0 + 3 * dy + 30]], "#60a5fa", 6);
      txt(c, "+", x0 - 30, y0 - 10, { f: F(30, 800), c: "#f59e0b" }); txt(c, "−", x1 + 14, y0 - 10, { f: F(30, 800), c: "#60a5fa" });
      BR.forEach((b, i) => {
        const y = y0 + i * dy, on = sol.br[i].I > 0.3, cw = on ? "#4ade80" : "#64748b";
        line2(c, [[x0, y], [x1, y]], cw, 4);
        const bad = (e) => hl && Rm.fb === i && ((e === "f" && Rm.ft === "fuse") || (e === "c" && Rm.ft === "contact") || (e === "l" && Rm.ft === "open"));
        const el = (e, x, w) => { if (sel === i && P.el === e) { c.strokeStyle = "#facc15"; c.lineWidth = 3; c.strokeRect(x - 10, y - 34, w + 20, 68); } return bad(e) ? "#ef4444" : "#e2e8f0"; };
        let col = el("f", 170, 90); box2(c, 170, y - 16, 90, 32, "#0b1220", col, 4); line2(c, [[176, y], [254, y]], col, 2);
        col = el("c", 400, 90); c.fillStyle = "#0b1220"; c.fillRect(398, y - 12, 94, 24); line2(c, [[400, y], [430, y]], cw, 4); line2(c, [[430, y], [490,
          y - (st.done && Rm.fb === i && Rm.ft === "contact" ? 22 : 6)]], col, 4); line2(c, [[488, y], [492, y]], cw, 4);
        col = el("l", 640, 80); c.fillStyle = "#0b1220"; c.beginPath(); c.arc(680, y, 32, 0, TAU); c.fill(); c.strokeStyle = col; c.lineWidth = 4; c.stroke();
        txt(c, b.kind === "lamp" ? "✕" : b.kind === "motor" ? "M" : "K", 680, y + 1, { f: F(30, 800), c: col, a: "center" });
        txt(c, `${i + 1}. ${b.n}`, 760, y - 30, { f: F(20, 700), c: "#cbd5e1" });
        if (st.keys.includes("M" + (i + 1))) txt(c, `R_тусг ${Rm.iso[i] < 1 ? nf(Rm.iso[i] * 1000, 0) + " кОм" : nf(Rm.iso[i], 1) + " МОм"}`, 760, y + 30, { f: F(19, 700), c: Rm.iso[i] < 0.5 ? "#f87171" : "#86efac" });
        for (const [e, x] of [["f", 215], ["c", 445], ["l", 680]]) {
          const vk = st.keys.includes("V" + (i + 1) + e), rk = st.keys.includes("R" + (i + 1) + e), s = [];
          if (vk) s.push(nf(sol.br[i][e], 1) + " В"); if (rk) s.push(ohm(rOf(i, e)).replace(" (тасархай)", ""));
          if (s.length) txt(c, s.join(" · "), x, y + 44, { f: F(19, 800), c: "#fbbf24", a: "center" });
        }
      });
      const gr = P.pwr && (Rm.ft === "ground" || Rm.ft === "damp");
      txt(c, `Газардлагын реле: ${gr ? (Rm.ft === "ground" ? "АЖИЛЛАСАН" : "үе үе ажиллана") : "хэвийн"}  ·  Ub = ${nf(sol.Ub, 1)} В  ·  ${nf(st.t, 0)} мин`, 24, H - 26, { f: F(22, 700), c: gr ? "#f87171" : "#94a3b8" });
    });
  }
  function drawTed() {
    tsc.scr.set((c, W, H) => {
      txt(c, `ТЭД · ${Rm.tm} °C`, 18, 26, { f: F(26, 800), c: "#93c5fd" });
      const m = st.meg; txt(c, m ? `R15/R60 · ${m.mv} В · t = ${nf(m.t, 0)} с` : "R15/R60 — хэмжээгүй", W - 18, 26, { f: F(20, 700), c: "#fde68a", a: "right" });
      const gx = 30, gy = 60, gw = W / 2 - 50, gh = H - 100; box2(c, gx, gy, gw, gh, "#0f172a", "#334155", 2);
      if (m) { const rmax = megR(60, m.mv) * 1.15, pts = []; for (let t = 1; t <= m.t; t += 1) pts.push([gx + gw * t / 60, gy + gh - gh * megR(t, m.mv) / rmax]); if (pts.length > 1) line2(c, pts, "#60a5fa", 3);
        if (m.a) txt(c, `R15 ${nf(m.a, 1)}`, gx + 8, gy + 18, { f: F(18, 700), c: "#cbd5e1" }); if (m.b) txt(c, `R60 ${nf(m.b, 1)} · k ${nf(m.b / m.a, 2)}`, gx + 8, gy + 42, { f: F(18, 700),
          c: m.b / m.a >= 1.3 && m.b >= 3 ? "#86efac" : "#f87171" }); }
      txt(c, "R(t), МОм", gx + gw / 2, H - 22, { f: F(18, 700), c: "#94a3b8", a: "center" });
      const bx = W / 2 + 10, bw = W / 2 - 40, bh = gh; box2(c, bx, gy, bw, bh, "#0f172a", "#334155", 2);
      const mid = gy + bh / 2, sc = bh / 2 / 0.09; line2(c, [[bx, mid], [bx + bw, mid]], "#475569", 1);
      for (let j = 0; j < st.ip; j++) { const v = Rm.ind[j] - 0.1, x = bx + 10 + j * (bw - 20) / 8; c.fillStyle = "#f59e0b"; c.fillRect(x, Math.min(mid, mid - v * sc), (bw - 20) / 8 - 6, Math.abs(v * sc)); }
      const ro = runout(); txt(c, Number.isFinite(ro) ? `Цохилт ${nf(ro, 3)} мм` : `Индикатор ${st.ip}/8`, bx + bw / 2, H - 22, { f: F(18, 700),
        c: Number.isFinite(ro) ? (ro <= 0.05 ? "#86efac" : "#f87171") : "#94a3b8", a: "center" });
    });
  }
  const PRB = { f: [-0.3, 0.3], c: [-0.35, 0.35], l: [-0.3, 0.3] };
  function probes() {
    const i = bi(); let a, b;
    if (i < 0) { a = [TX + 1.1, TY + 1.3, TZ + 0.9]; b = [TX + 1.5, TY + 1.3, TZ + 0.9]; }
    else if (P.inst === "M") { a = [TPX[2], RY[i], BZ + 0.3]; b = [-7.95, 0.45, BZ + 0.3]; }
    else { const x = EX[P.el], d = PRB[P.el]; a = [x + d[0], RY[i], BZ + 0.45]; b = [x + d[1], RY[i], BZ + 0.45]; }
    prR.position.set(a[0], a[1], a[2] + 0.34); prB.position.set(b[0], b[1], b[2] + 0.34);
    const o = i < 0 ? [7.0, 0.75, 1.5] : [0.45, 1.6, 1.15]; stretch(leadR, o, [a[0], a[1], a[2] + 0.34]); stretch(leadB, [o[0] + 0.2, o[1], o[2]], [b[0], b[1], b[2] + 0.34]);
  }
  const g10 = gate(8);
  const I = {
    title: "Цахилгаан тоноглолын засвар: туслах хэлхээний гэмтэл хайх, ТЭД-ийн хэмжилт",
    goal: "Илчит тэрэгний <b>75 В-ын туслах хэлхээний</b> (гэрэлтүүлэг, түлшний насос, тос шахах насос, удирдлага) гомдлоос эхлэн мультиметрээр <b>хүчдэлийн уналтын арга</b>, хүчдэлгүй үед эсэргүүцэл, " +
      "<b>мегаомметрээр</b> тусгаарлагчийг хэмжиж гэмтэлтэй салаа, гэмтлийн төрлийг тогтоох; засварт орсон <b>зүтгэх цахилгаан моторын</b> ороомгийн эсэргүүцэл (20 °C-д шилжүүлсэн), " +
      "R<sub>15</sub>/R<sub>60</sub>, коллекторын цохилтыг хэмжиж шийдвэр гаргах. Хэмжилт бүр цаг зарцуулна — үр ашигтай хайлт хий.",
    kit: ["Туслах хэлхээний самбар 75 В: 4 салаа (гал хамгаалагч, контактор, ачаалал), газардлагын реле", "Мультиметр (тогтмол хүчдэл, бага эсэргүүцэл — 4 утсан)", "Мегаомметр 500 / 1000 / 2500 В",
      "Микроомметр (ороомгийн эсэргүүцэл), термометр", "Индикатор 0.01 мм соронзон тавиуртай", "ТЭД ЭД-118А төрлийн (сургалтын утгууд), стенд"],
    theory: "<p><b>Хүчдэлийн уналтын арга:</b> ачаалал ажиллаж байхад элемент бүр дээрх уналт U = I·R. Бүтэн гал хамгаалагч, контакт дээр уналт ≈ 0 (≤ 0.5 В, сургалтын), ачаалал дээр ≈ тэжээлийн " +
      "хүчдэл. <b>Тасархай</b> элемент дээр гүйдэл 0 тул бүх хүчдэл тэр элемент дээр унана (75 В), бусад дээр 0. <b>Муу контакт</b> дээр уналт хэдэн В-оос хэдэн арван В (шилжилтийн эсэргүүцэл " +
      "R<sub>к</sub> ≫ 10 мОм), ачааллын хүчдэл буурна.</p>" +
      "<p><b>Эсэргүүцлийг</b> зөвхөн хүчдэлгүй, салгасан хэлхээнд хэмжинэ. <b>Тусгаарлагч:</b> 100 В хүртэлх хэлхээнд 500 В-ын мегаомметр, ≥ 0.5 МОм (сургалтын); газардлага бол кОм-ын түвшин, чийгтэй " +
        "бол 0.1–0.4 МОм. Газардлагын реле аль салаа гэдгийг заадаггүй тул салаа бүрийн тусгаарлагчийг ээлжлэн хэмжинэ.</p>" +
      "<p><b>ТЭД:</b> ороомгийн эсэргүүцлийг 20 °C-д шилжүүлнэ: R<sub>20</sub> = R<sub>t</sub>/(1 + α(t − 20)), α = 0.004 1/°C (зэс); үйлдвэрийн утгаас ±5 % (сургалтын) — ороодос хоорондын богино " +
        "холболт R-ийг бууруулна. Тусгаарлагч 1000 В-оор: R<sub>60</sub> ≥ 3 МОм, <b>шингээлтийн коэффициент</b> k = R<sub>60</sub>/R<sub>15</sub> ≥ 1.3 — хуурай (сургалтын); чийгтэй тусгаарлагчийн " +
        "шингээлтийн гүйдэл хурдан унтардаг тул k ≈ 1. Загвар: R(t) = R<sub>60</sub>·(t/60)<sup>n</sup>, n = lg k / lg 4. <b>Коллекторын цохилт</b> — 8 байрлалын индикаторын заалтын max − min ≤ 0.05 " +
        "мм (сургалтын); их бол сойз үсэрч оч гарна → коллекторыг зорох.</p>",
    safety: "Эсэргүүцэл, тусгаарлагчийг зөвхөн хүчдэлгүй, ачааллаас салгасан хэлхээнд хэмжинэ; аккумуляторыг салгаж, «Хүн ажиллаж байна» хаяг өлгөнө. Мегаомметрийн хэмжилтийн дараа ороомгийг " +
      "<b>газардуулж цэнэгийг гаргана</b> (ТЭД-ийн багтаамж аюултай цэнэг хадгална). 75 В-ын хэлхээнд 2500 В хэрэглэхгүй — электрон блок, конденсатор эвдэрнэ. Эргэлдэж буй коллектор дээр гараар " +
      "ажиллахгүй; индикаторыг тогтвортой тавиурт бэхэлнэ.",
    steps: ["Гомдлыг уншиж, хэлхээнд 75 В өгөөд салаа бүрийн ажиллагааг (чийдэн, насос, реле) 3D-д ажигла",
      "Сэжигтэй салааны гал хамгаалагч, контакт, ачаалал дээрх хүчдэлийн уналтыг мультиметрээр хэмж",
      "75 В-ыг тасалж Ом-метр эсвэл 500 В-ын мегаомметрээр баталгаажуул (газардлага бол салаа бүрийн тусгаарлагч)", "ТЭД: гурван ороомгийн эсэргүүцлийг микроомметрээр хэмжиж 20 °C-д шилжүүл",
      "ТЭД: 1000 В-оор R15/R60 → k; коллекторын цохилтыг 8 байрлалд индикатороор хэмж", "Дүгнэлтийн 3 параметрийг сонгоод «Дүгнэлт» — оноо, хугацаа"],
    params: [
      { k: "inst", n: "Багаж", opts: [["V", "Мультиметр — хүчдэл (V)"], ["R", "Мультиметр — эсэргүүцэл (Ω)"], ["M", "Мегаомметр (тусгаарлагч)"], ["W", "Микроомметр — ТЭД-ийн ороомог"]], v: "V" },
      { k: "br", n: "Хэмжих объект", opts: [["1", "1 — Гэрэлтүүлэг"], ["2", "2 — Түлшний насос"], ["3", "3 — Тос шахах насос"], ["4", "4 — Удирдлагын хэлхээ"], ["T", "ТЭД (стенд)"]], v: "1" },
      { k: "el", n: "Салааны элемент", opts: [["f", "Гал хамгаалагч"], ["c", "Контакт (контактор)"], ["l", "Ачаалал (чийдэн, мотор, ороомог)"]], v: "f" },
      { k: "wnd", n: "ТЭД-ийн ороомог", opts: [["a", "Якорь"], ["m", "Гол туйл"], ["d", "Нэмэлт туйл"]], v: "a" },
      { k: "mv", n: "Мегаомметрийн хүчдэл", opts: [[500, "500 В"], [1000, "1000 В"], [2500, "2500 В"]], v: 500 },
      { k: "pwr", n: "Туслах хэлхээнд 75 В өгсөн", bool: true, v: true },
      { k: "dBr", n: "Дүгнэлт: гэмтэлтэй салаа", opts: [[0, "— сонгоогүй"], [1, "1 — Гэрэлтүүлэг"], [2, "2 — Түлшний насос"], [3, "3 — Тос шахах насос"], [4, "4 — Удирдлагын хэлхээ"]], v: 0 },
      { k: "dTy", n: "Дүгнэлт: гэмтлийн төрөл", opts: [["-", "— сонгоогүй"]].concat(ELR.FT.map((f) => [f, ELR.FN[f]])), v: "-" },
      { k: "dTed", n: "Дүгнэлт: ТЭД", opts: [["-", "— сонгоогүй"], ["ok", "Хэвийн — ашиглалтад"], ["dry", "Тусгаарлагчийг хатаах"], ["rewind", "Ороомгийг засварлах"], ["turn", "Коллекторыг зорох"]], v: "-" },
    ],
    actions: [{ k: "meas", n: "Хэмжих", icon: "zap", pri: true }, { k: "rot", n: "Коллекторыг 45° эргүүлж унших", icon: "reset" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "t, с", y: "R тусгаарлагч, МОм", type: "line", series: [{ n: "ТЭД R(t)", c: "#2563eb" }], xr: [0, 60], lines: [{ y: 3, n: "R60 ≥ 3 МОм", c: "#dc2626" }, { x: 15, n: "15 с", c: "#94a3b8" }] },
    cols: ["Хэмжилт", "Объект", "Утга", "Норм", "Дүгнэлт", "Хугацаа, мин"],
    view: { pos: [0.1, 6.8, 18.2], target: [0.1, 2.0, -0.8] },
    reset() { seed = newSeed(); Rm = elrGen(seed); st = fresh(); angV = 0; comm.rotation.x = 0; X.clearRows(); X.result(null); X.plotClear(); recalc(); dirtyT = true; },
    onParam(k) { if (k === "pwr") { recalc(); X.step(0); } dirty = true; },
    onAction(k) { if (k === "meas") measure(); else if (k === "rot") rot(); else if (k === "chk") score(); },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05);
      const m = st.meg;
      if (m && m.on) { const t0 = m.t; m.t = Math.min(60, m.t + dt * 10);
        for (let s = Math.floor(t0 / 2) * 2 + 2; s <= m.t + 1e-9; s += 2) X.plot(0, s, +megR(s, m.mv).toFixed(3));
        if (t0 < 15 && m.t >= 15) m.a = +megR(15, m.mv).toFixed(4);
        if (m.t >= 60) { m.on = false; m.b = +megR(60, m.mv).toFixed(4); const k = m.b / m.a, ok = k >= 1.3 && m.b >= 3;
          st.last = `R15 ${nf(m.a, 2)} · R60 ${nf(m.b, 2)} МОм · k ${nf(k, 2)}`; X.row(["R15 / R60 (" + m.mv + " В)", "ТЭД", `${nf(m.a, 2)} / ${nf(m.b, 2)} МОм, k = ${nf(k, 2)}`,
            "R60 ≥ 3 МОм, k ≥ 1.3", ok ? "хэвийн" : "хэвийн бус", ELR.TM.MT]); X.step(4); dirty = true; }
        dirtyT = true; }
      const tgt = st.ip * Math.PI / 4; angV += (tgt - angV) * Math.min(1, dt * 5); comm.rotation.x = angV;
      dial.set(Rm.ind[((Math.round(angV / (Math.PI / 4)) % 8) + 8) % 8]);
      BR.forEach((b, i) => { const x = sol.br[i], fr = x.l / 74;
        if (lampM[i]) lampM[i].emissiveIntensity = x.I > 0 ? clamp(fr * fr, 0, 1.2) * 1.6 * (Rm.ft === "contact" && Rm.fb === i ? 0.75 + 0.25 * Math.sin(t * 31) : 1) : 0;
        if (spin[i] && x.I > 0) spin[i].rotation.x += dt * 25 * fr * (Rm.ft === "contact" && Rm.fb === i ? 0.6 + 0.4 * Math.sin(t * 9) : 1);
        if (relay[i]) relay[i].rotation.z = x.I > 0 && fr > 0.6 ? 0 : 0.18; });
      earthM.emissiveIntensity = P.pwr && Rm.ft === "ground" ? 1.6 : P.pwr && Rm.ft === "damp" ? (Math.sin(t * 1.9) > 0.6 ? 1.4 : 0) : 0;
      if (g10(dt)) {
        probes();
        if (dirty) { dirty = false; drawSch(); }
        if (dirtyT) { dirtyT = false; drawTed(); }
        const ms = (P.inst === "V" || P.inst === "R") && /^[UR] \d/.test(st.last) ? st.last.split("= ").pop() : "—"; const mmS = (P.inst === "V" ? "V  " : P.inst === "R" ? "Ω  " : "") + ms;
        if (mmS !== prevMM) { prevMM = mmS; mm.scr.set(mmS.slice(0, 16)); }
        const mg = st.meg ? (st.meg.on ? `${st.meg.mv} В  ${nf(megR(st.meg.t, st.meg.mv), 1)} МОм` : `${st.meg.mv} В  R60 ${nf(st.meg.b, 1)}`) : `${+P.mv} В  —`;
        if (mg !== meg._s) { meg._s = mg; meg.scr.set(mg); }
      }
    },
    read() {
      const m = st.meg, k = m && m.a > 0 && m.b > 0 ? m.b / m.a : NaN, ro = runout();
      return [["Гомдол", sym()], ["Сүүлийн хэмжилт", st.last || "—"], ["Зарцуулсан хугацаа", nf(st.t, 1), "мин"], ["Хэмжилтийн тоо", String(st.n)], ["Зөрчил / аргын алдаа", `${st.viol} / ${st.meth}`],
        ["Газардлагын реле", P.pwr && Rm.ft === "ground" ? "ажилласан" : P.pwr && Rm.ft === "damp" ? "үе үе" : "хэвийн"], ["ТЭД-ийн температур", String(Rm.tm), "°C"],
        ["R15 / R60, k", m ? (m.on ? `хэмжиж байна ${nf(m.t, 0)} с` : `${nf(m.a, 2)} / ${nf(m.b, 2)} МОм, k = ${nf(k, 2)}`) : "—"], ["Коллекторын цохилт", Number.isFinite(ro) ? nf(ro,
          3) : `${st.ip}/8 байрлал`, Number.isFinite(ro) ? "мм" : ""],
        ["Оноо", st.sc >= 0 ? `${st.sc}/100` : "—"]];
    },
    busy: () => !!(st.meg && st.meg.on),
    snap: () => ({ sd: seed, t: +st.t.toFixed(2), n: st.n, v: st.viol, m: st.meth, k: st.keys.slice(), l: st.last, ip: st.ip, d: st.done, sc: st.sc,
      mg: st.meg ? { on: st.meg.on, t: +st.meg.t.toFixed(2), mv: st.meg.mv, a: st.meg.a, b: st.meg.b } : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = seedOf(s.sd); Rm = elrGen(seed); st = fresh();
      st.t = num(s.t, 0, 1e5, 0); st.n = num(s.n, 0, 1e5, 0) | 0; st.viol = num(s.v, 0, 999, 0) | 0; st.meth = num(s.m, 0, 999, 0) | 0;
      st.keys = strs(s.k, 80, /^[A-Z]{1,2}[0-9a-z]{0,5}$/); st.last = typeof s.l === "string" ? s.l.slice(0, 90) : ""; st.ip = num(s.ip, 0, 8, 0) | 0; st.done = s.d === true; st.sc = num(s.sc, -1, 100, -1) | 0;
      const g = s.mg && typeof s.mg === "object" ? s.mg : null;
      if (g) st.meg = { on: g.on === true, t: num(g.t, 0, 60, 0), mv: oneOf(+g.mv, [500, 1000, 2500], 1000), a: num(g.a, 0, 1e4, 0), b: num(g.b, 0, 1e4, 0) };
      angV = st.ip * Math.PI / 4; comm.rotation.x = angV; recalc(); dirtyT = true;
    },
    dispose() {},
  };
  return I;
};

/* ---------- агаар / утааны жижиг бөөмс (харагдац) ---------- */
function puffs(X, n, o = {}) {
  const ps = ptsys(X, n, { scale: o.scale || 520 }), life = new Float32Array(n), vel = new Float32Array(n * 3), r = rng(o.seed || 7), c = hex3(o.c || "#e2e8f0");
  let k = 0;
  return { ps, emit(x, y, z, dx, dy, dz, sp = 1, cc) {
    const i = k++ % n; life[i] = 1; ps.pos[i * 3] = x; ps.pos[i * 3 + 1] = y; ps.pos[i * 3 + 2] = z; const q = cc || c;
    vel[i * 3] = (dx + (r() - 0.5) * 0.5) * sp; vel[i * 3 + 1] = (dy + (r() - 0.5) * 0.5) * sp; vel[i * 3 + 2] = (dz + (r() - 0.5) * 0.5) * sp; ps.pc.set(q, i * 3); },
    upd(dt, grow = 0.6, fade = 1.2) { for (let i = 0; i < n; i++) { if (life[i] <= 0) { ps.al[i] = 0; continue; } life[i] -= dt * fade;
      ps.pos[i * 3] += vel[i * 3] * dt; ps.pos[i * 3 + 1] += vel[i * 3 + 1] * dt; ps.pos[i * 3 + 2] += vel[i * 3 + 2] * dt; ps.al[i] = Math.max(0, life[i]) * 0.55; ps.sz[i] = 0.05 + (1 - life[i]) * grow * 0.12; }
      ps.upd(); }, clear() { life.fill(0); ps.al.fill(0); ps.upd(); } };
}

/* ======================= brk — тоормосны засвар: агаар хуваарилагчийн стенд, вагоны шугам, ишний гаралт, колодка ======================= */
const BRK = {
  pCh: 5.0, thr: 0.15, kT: 2.9, tzc: 6, Vtc: 8, Vzr: 78,
  MODE: { e: ["Хоосон", 1.6, [1.4, 1.8]], m: ["Дунд", 3.1, [2.8, 3.2]], l: ["Ачаатай", 4.1, [3.9, 4.5]] },
  FT: ["none", "diaph", "choke", "spool", "gask", "chg"],
  FN: { none: "Гэмтэлгүй", diaph: "Диафрагм цоорсон", choke: "Ажлын камерын дроссель бөглөрсөн", spool: "Золотник (хавхлага) гацсан", gask: "Цилиндрийн жийрэг, манжет нягт биш", chg: "Цэнэглэх нүх бөглөрсөн" },
  VR: { none: "Тэнцсэн — вагонд тавина", diaph: "Диафрагм солих", choke: "Ажлын камерын дросселийг цэвэрлэх", spool: "Золотникийг цэвэрлэж тослох", gask: "Жийрэг, манжет солих", chg: "Цэнэглэх нүхийг цэвэрлэх" },
  TS: ["ch", "soft", "sens", "fill", "tight", "rel"], PTS: { ch: 5, soft: 6, sens: 6, fill: 6, tight: 6, rel: 6 },
  TN: { ch: "Цэнэглэлт", soft: "Зөөлөн байдал", sens: "Мэдрэг байдал", fill: "Цилиндр дүүргэх", tight: "Цилиндрийн нягт", rel: "Суллалт", leak: "Вагоны шугамын нягт" },
  NORM: { ch: "0 → 4.8: 150–210 с", soft: "0.3 кгс/см²/мин-д ажиллахгүй", sens: "0.5 / 6 с-д ≤ 10 с-д ажиллана", fill: "18–30 с", tight: "≤ 0.1 кгс/см² / 3 мин", rel: "≤ 0.4 хүртэл 35–60 с",
    leak: "≤ 0.1 кгс/см² / 5 мин" },
};
function brkGen(sd) {
  const r = rng(sd), f = BRK.FT[pickI(r, 6)], comp = r() < 0.65, lim = comp ? 14 : 12, nw = comp ? 65 : 75, j = () => 0.92 + r() * 0.16;
  const th = [0, 1, 2, 3].map(() => +(lim + 6 + r() * 34).toFixed(1)); if (r() < 0.75) th[pickI(r, 4)] = +(lim - 1 - r() * 4).toFixed(1);
  const leakF = r() < 0.5, lk = leakF ? 0.28 + r() * 0.25 : 0.02 + r() * 0.05, off = Math.round(-10 + r() * 36);
  const k = { tz: f === "diaph" ? 1.5 : f === "choke" ? 75 : 20 * j(), tch: f === "chg" ? 95 : 52 * j(), tf: f === "spool" ? 30 : 9 * j(), tr: f === "spool" ? 55 : 19 * j(), lk: f === "gask" ? 2.5e-3 : 0.6e-4 };
  return { f, comp, lim, nw, th, leakF, lk, off, k };
}
function brkStep(S, k, mx, h) {
  if (S.ctl === "ch") S.pM += (BRK.pCh - S.pM) * Math.min(1, h / 1.5);
  else if (S.ctl === "red") S.pM = Math.max(S.tgt, S.pM - S.rate * h);
  if (!S.br) S.pZK += (S.pM - S.pZK) * Math.min(1, h / (S.pM > S.pZK ? BRK.tzc : k.tz));
  else if (k.tz < 5) S.pZK += (S.pM - S.pZK) * Math.min(1, h / 3); // цоорсон диафрагм: тоормосны үед ч ажлын камер шугам руу алдана
  const d = S.pZK - S.pM;
  if (!S.br && d > BRK.thr && S.pZR > 1) S.br = true; else if (S.br && d < 0.05) S.br = false;
  if (!S.br && S.pM > S.pZR) S.pZR += (S.pM - S.pZR) * h / k.tch;
  if (S.br) { const tg = Math.min(mx, BRK.kT * Math.max(0, d - 0.1)); if (tg > S.pTC && S.pZR > S.pTC) { const dp = (tg - S.pTC) * Math.min(1, h / k.tf); S.pTC += dp; S.pZR -= dp * BRK.Vtc / BRK.Vzr; } }
  else S.pTC -= S.pTC * Math.min(1, h / k.tr);
  S.pTC = Math.max(0, S.pTC - k.lk * S.pTC * h); S.t += h;
}
M.brk = (X) => {
  const P = X.p;
  let seed = 1, G = brkGen(1), S = null, TS = null, res = {}, W = null, sc = -1, rodA = 0, rodT = 0;
  const bench0 = () => ({ t: 0, pM: 0, pZK: 0, pZR: 0, pTC: 0, br: false, ctl: "idle", rate: 0, tgt: 0 });
  const w0 = () => ({ p: 5, run: false, t: 0, fixed: false, th: G.th.slice(), rep: 0, shM: false, rod: null, lres: -1, nfix: 0 });
  S = bench0(); W = w0();
  const mx = () => BRK.MODE[P.mode][1];
  const charged = () => S.pZR >= 4.75 && !S.br && S.pTC < 0.3 && Math.abs(S.pM - BRK.pCh) < 0.06;
  const lkNow = () => G.leakF && !W.fixed ? G.lk : 0.03;
  const trav = () => Math.max(20, Math.round(42 + 0.9 * (G.nw - W.th.reduce((a, b) => a + b, 0) / 4) + G.off - (+P.adj)));
  const tnorm = () => G.comp ? [50, 100] : [75, 125];
  const okT = (id, v = res[id]) => v == null ? null : id === "ch" ? v >= 150 && v <= 210 : id === "soft" ? v === 0 : id === "sens" ? v >= 0
    : id === "fill" ? v >= 18 && v <= 30 : id === "tight" ? v >= 0 && v <= 0.1 : id === "rel" ? v >= 35 && v <= 60 : null;
  const vtx = (id, v = res[id]) => v == null ? "—" : id === "soft" ? (v ? "ажилласан" : "ажиллаагүй") : id === "sens" ? (v >= 0 ? `${nf(v, 1)} с-д ажилласан` : "ажиллаагүй")
    : id === "tight" ? (v < 0 ? "тоормослогдсонгүй" : `−${nf(v, 3)} кгс/см²`) : v < 0 ? "хүрээгүй" : `${nf(v, 1)} с`;

  /* ---- 3D: туршилтын стенд (зүүн), вагоны тоормосны хэсэг (баруун) ---- */
  X.add(X.box(7.4, 1.4, 2.7, "#64748b", { r: 0.7 }), -4.3, 0, 0.2); X.add(X.rbox(7.4, 2.7, 0.14, 0.04, "#cbd5e1", { r: 0.7 }), -4.3, 1.4, -1.1);
  const GX = [-7.1, -5.6, -4.1, -2.6], GN = ["М — шугам", "ЗК — ажлын камер", "ЗР — нөөц 78 л", "ТЦ — цилиндр"], gs = GX.map((x, i) => { const g = gauge(X, { r: 0.5, min: 0, max: 8, step: 1,
    title: ["М", "ЗК", "ЗР", "ТЦ"][i], red: i === 3 ? 4.5 : null }); X.add(g.g, x, 3.15, -0.98); X.tag(g.g, GN[i] + " (кгс/см²)"); return g; });
  const ad = new T.Group(); ad.position.set(-4.4, 1.4, 0.35); X.g.add(ad);
  ad.add(X.rbox(2.2, 0.95, 0.7, 0.06, "#1e293b", { r: 0.5 })); const mp = X.rbox(0.95, 0.85, 0.75, 0.06, "#475569", { r: 0.45, m: 0.2 }); mp.position.set(-0.75, 0.95, 0); ad.add(mp);
  const lp = X.rbox(0.85, 0.75, 0.7, 0.06, "#334155", { r: 0.45, m: 0.2 }); lp.position.set(0.7, 0.95, 0); ad.add(lp);
  const adT = X.text("№483", { w: 0.7, size: 52, color: "#f8fafc", bg: "#1e293b" }); adT.position.set(0, 0.5, 0.36); ad.add(adT);
  X.tag(ad, "Агаар хуваарилагч №483: гол хэсэг (диафрагм, золотник, тоормослох/суллах хавхлага), шугамын хэсэг, хоёр камерт сав (ажлын камер ЗК)");
  const zr = cylC(X, 0.5, 2.0, "#374151", { m: 0.4, r: 0.5 }, 28); X.add(zr, -6.75, 1.95, 0.45); X.tag(zr, "Нөөц резервуар (ЗР) 78 л");
  const zrT = X.text("ЗР 78 л", { w: 0.8, size: 48, color: "#f8fafc", bg: "#374151" }); X.add(zrT, -6.75, 1.95, 0.97);
  const tc = X.cyl(0.36, 0.36, 1.05, "#7f1d1d", { m: 0.3, r: 0.5 }); X.add(tc, -2.05, 1.4, 0.45); X.tag(tc, "Цилиндрийн орлуулга сав 8 л (ТЦ)");
  const vb = X.cyl(0.18, 0.2, 0.25, "#111827"); X.add(vb, -1.25, 1.4, 1.05); const vh = new T.Group(); vh.position.set(-1.25, 1.7, 1.05); X.g.add(vh);
  const hnd = X.box(0.7, 0.07, 0.1, "#dc2626", { r: 0.4 }); hnd.position.x = 0.3; vh.add(hnd); X.tag(vb, "Стендийн кран: цэнэглэх / бууруулах (хурдыг тохируулна) / хаалт");
  X.add(X.tube([[-7.6, 1.55, -0.6], [-6.75, 1.9, -0.2], [-5.6, 2.0, 0.0]], 0.05, "#111827"), 0, 0, 0); X.add(X.tube([[-3.2, 1.9, 0.3], [-2.6, 1.9, 0.6], [-2.05, 2.45, 0.45]], 0.05, "#111827"), 0, 0, 0);
  X.add(X.tube([[-1.25, 1.6, 0.9], [-1.9, 1.6, 0.2], [-3.4, 1.75, 0.0]], 0.05, "#111827"), 0, 0, 0);
  const stT = X.text("Агаар хуваарилагчийн туршилтын стенд", { w: 3.6, size: 44, color: "#0f172a", bg: "#f8fafc" }); X.add(stT, -4.3, 3.95, -1.02);
  // вагон: зам, тэрэг (2 дугуйн хос), колодка, триангель, тоормосны цилиндр, хөшүүрэг, тохируулагч, шугам
  const RZ = 2.28, WR = 1.44, WY = 0.15 + WR, WX = [1.8, 6.9];
  for (const z of [-RZ, RZ]) X.add(X.box(8.2, 0.15, 0.2, "#a1a1aa", { m: 0.8, r: 0.35 }), 4.4, 0, z);
  const ties = imesh(X, boxG(0.45, 0.06, 5.8), X.mat("#57534e", { r: 0.9 }), 10); for (let i = 0; i < 10; i++) put(ties, i, 0.7 + i * 0.85, -0.04, 0); U(ties);
  const wsets = WX.map((x) => wheelset(X, X.g, x, WY, RZ * 2, WR));
  const fr = X.box(7.4, 0.5, 0.45, "#1f2937", { r: 0.6, m: 0.3 }); X.add(fr, 4.35, 1.35, -2.85); X.tag(fr, "Тэргэнцрийн хажуугийн рам (ойрын талыг харагдахуйц болгож авсан)");
  const shoes = [], shoeM = X.mat("#78350f", { r: 0.8 }), shoeBad = X.mat("#dc2626", { r: 0.7, e: "#7f1d1d", ei: 0.4 });
  for (let i = 0; i < 4; i++) { const wx = WX[i >> 1], s = i >> 1 ? -1 : 1, z = (i & 1 ? -1 : 1) * RZ; const m = new T.Mesh(boxG(1, 0.9, 0.36), shoeM); m.position.set(wx + s * WR, WY - 0.45, z);
    X.g.add(m); shoes.push({ m, s, wx });
    X.tag(m, `Колодка ${i + 1} — зузааныг хэмжинэ (томруулсан)`); }
  for (const i of [0, 2]) { const tb = X.box(0.18, 0.18, RZ * 2, "#334155", { m: 0.4 }); tb.position.set(4.4, WY - 0.09, 0); X.g.add(tb); X.tag(tb, "Триангель — колодкийг дугуйд шахна"); shoes[i].tri = tb; }
  X.add(X.box(7.6, 0.35, 0.6, "#111827", { r: 0.6 }), 4.5, 4.35, -1.4);
  const bc = cylC(X, 0.62, 1.5, "#1f2937", { m: 0.4, r: 0.45 }, 28); X.add(bc, 1.6, 3.6, -1.4); X.tag(bc, "Тоормосны цилиндр Ø356 мм (масштаб 0.35)");
  const rod = cylC(X, 0.07, 1, "#d1d5db", { m: 0.85, r: 0.25 }, 12); X.g.add(rod);
  const lev = X.box(0.16, 1.7, 0.16, "#52525b", { m: 0.6 }); lev.position.set(4.0, 2.75, -1.4); X.g.add(lev); X.tag(lev, "Хэвтээ хөшүүрэг (хөшүүргийн дамжуулга)");
  const reg = cylC(X, 0.2, 1.7, "#0f766e", { m: 0.4, r: 0.45 }, 18); X.add(reg, 5.1, 3.6, -1.4); X.tag(reg, "Автомат тохируулагч (тяга) — «Тохируулагч» параметрээр уртыг өөрчилнө");
  const tie = cylC(X, 0.05, 2.2, "#71717a", { m: 0.7 }, 10); X.add(tie, 6.9, 3.6, -1.4);
  const [rcv, rc] = canvas(512, 96); rc.fillStyle = "#fef3c7"; rc.fillRect(0, 0, 512, 96); rc.strokeStyle = "#111827"; rc.fillStyle = "#111827"; rc.font = F(22, 800); rc.textAlign = "center";
  for (let mm = 0; mm <= 150; mm += 5) { const x = 16 + mm * 3.2; rc.lineWidth = mm % 25 ? 1.5 : 3; rc.beginPath(); rc.moveTo(x, 0); rc.lineTo(x, mm % 25 ? 26 : 42); rc.stroke();
    if (!(mm % 25)) rc.fillText(String(mm), x, 66); }
  rc.font = F(18, 700); rc.fillText("мм — ишний гаралт", 256, 88);
  const ruler = new T.Mesh(new T.PlaneGeometry(1.6, 0.3), new T.MeshBasicMaterial({ map: ctex(rcv), toneMapped: false })); ruler.position.set(3.35, 3.05, -0.75); X.g.add(ruler); X.tag(ruler, "Ишний гаралтын шугам (мм)");
  const tipM = X.box(0.04, 0.38, 0.04, "#dc2626"); X.g.add(tipM);
  const pipe = cylC(X, 0.09, 7.4, "#111827", { r: 0.6 }, 12); X.add(pipe, 4.4, 3.95, 1.1); X.tag(pipe, "Тоормосны шугам (магистраль) — нягтын сорил");
  X.add(X.tube([[8.1, 3.95, 1.1], [8.3, 3.5, 1.2], [8.1, 2.9, 1.3], [7.75, 2.75, 1.35]], 0.08, "#0f172a"), 0, 0, 0);
  const ec = X.box(0.25, 0.25, 0.25, "#b91c1c", { r: 0.5 }); X.add(ec, 8.0, 3.85, 1.1); X.tag(ec, "Төгсгөлийн кран ба холбох хоолой (жийрэг) — гоожилтын түгээмэл байр");
  const wg = gauge(X, { r: 0.42, min: 0, max: 8, step: 1, title: "Шугам" }); X.add(wg.g, 6.9, 4.9, 1.1); X.tag(wg.g, "Вагоны шугамын манометр");
  const wT = X.text("Вагон дээрх шалгалт", { w: 2.2, size: 44, color: "#0f172a", bg: "#f8fafc" }); X.add(wT, 4.4, 5.6, -1.4);
  const air = puffs(X, isLow() ? 30 : 70, { c: "#e2e8f0", seed: 5 });
  let prevKey = "", wheelA = 0;

  function begin(id) {
    if (TS || W.run) return X.note("Сорил явагдаж байна — дуусахыг хүлээ", true);
    TS = { id, ph: "m", t0: S.t, s0: S.t, trig: -1, p0: 0, fill: -1, rel: -1 };
    if (id === "ch") { const t = S.t; S = Object.assign(bench0(), { t }); enter("m"); }
    else if (id === "tight" || id === "rel") { if (S.br && S.pTC >= 1.2) enter("m"); else enter(charged() ? "a" : "c"); }
    else enter(charged() ? "m" : "c");
    X.plotClear(); X.step(BRK.TS.indexOf(id) < 3 ? 0 : 1);
  }
  function enter(ph) {
    TS.ph = ph; TS.t0 = S.t; TS.trig = -1; const id = TS.id;
    if (ph === "c" || ph === "p") S.ctl = "ch";
    else if (ph === "a") { S.ctl = "red"; S.rate = 0.25; S.tgt = 3.5; }
    else if (id === "soft") { S.ctl = "red"; S.rate = 0.3 / 60; S.tgt = 4.7; }
    else if (id === "sens") { S.ctl = "red"; S.rate = 0.5 / 6; S.tgt = 4.5; }
    else if (id === "fill") { S.ctl = "red"; S.rate = 0.25; S.tgt = 3.5; }
    else if (id === "tight") { S.ctl = "hold"; TS.p0 = S.pTC; }
    else S.ctl = "ch";
  }
  function row(id) { const ok = okT(id); X.row([BRK.TN[id], vtx(id), BRK.NORM[id], ok ? "✓ тэнцсэн" : "✗ тэнцээгүй"]); }
  function finish() { TS = null; S.ctl = "idle"; }
  function prog() {
    const e = S.t - TS.t0, id = TS.id;
    if (TS.ph === "c") { if (charged() && e > 3) enter(id === "tight" || id === "rel" ? "a" : "m"); else if (e > 900) finish(); return; }
    if (TS.ph === "a") { if (e >= 45) enter("m"); return; }
    if (TS.ph === "p") { if ((charged() && e > 3) || e > 900) finish(); return; }
    if (S.br && TS.trig < 0) TS.trig = e;
    if (id === "ch") { if (S.pZR >= 4.8 || e >= 400) { res.ch = S.pZR >= 4.8 ? +e.toFixed(1) : -1; row(id); finish(); } }
    else if (id === "soft") { if (e >= 60 && S.ctl === "red") S.ctl = "hold"; if (e >= 90) { res.soft = TS.trig >= 0 ? 1 : 0; row(id); enter("p"); } }
    else if (id === "sens") { if (e >= 15) { res.sens = TS.trig >= 0 && TS.trig <= 10 ? +TS.trig.toFixed(1) : -1; row(id); enter("p"); } }
    else if (id === "fill") { const thr = P.mode === "l" ? 3.5 : 0.9 * mx(); if (TS.fill < 0 && S.pTC >= thr) TS.fill = e;
      if (e >= 45) { res.fill = TS.fill >= 0 ? +TS.fill.toFixed(1) : -1; res.pmax = +S.pTC.toFixed(2); res.mode = P.mode; row(id);
        const rg = BRK.MODE[P.mode][2]; X.row([`ТЦ-ийн дээд даралт (${BRK.MODE[P.mode][0]})`, `${nf(res.pmax, 2)} кгс/см²`, `${rg[0]}–${rg[1]}`,
          res.pmax >= rg[0] && res.pmax <= rg[1] ? "✓ тэнцсэн" : "✗ тэнцээгүй"]); finish(); } }
    else if (id === "tight") { if (e < 0.2 && S.pTC < 1.0) { res.tight = -1; row(id); finish(); } else if (e >= 180) { res.tight = +(TS.p0 - S.pTC).toFixed(3); row(id); finish(); } }
    else if (id === "rel") { if (e < 0.2 && S.pTC < 1.0) { res.rel = -1; row(id); finish(); } else { if (S.pTC <= 0.4 && TS.rel < 0) TS.rel = e;
      if (TS.rel >= 0 || e >= 240) { res.rel = TS.rel >= 0 ? +TS.rel.toFixed(1) : -1; row(id); finish(); } } }
  }
  function wagon(k) {
    if (k === "leak") { if (TS || W.run) return X.note("Сорил явагдаж байна — дуусахыг хүлээ", true); W.run = true; W.t = 0; W.p = 5.0; X.plotClear(); X.plot(0, 0, 5); X.step(2); }
    else if (k === "fix") { if (W.lres < 0) return X.note("Эхлээд шугамын нягтын сорил хийж гоожилтыг тогтоо", true);
      W.fixed = true; W.nfix++; W.lres = -1; X.note(G.leakF ? "Холбох хоолойн жийрэг, төгсгөлийн кранг сольсон — нягтын сорилыг давт" : "Жийрэг сольсон (шаардлагагүй байсан) — нягтын сорилыг давт", !G.leakF); }
    else if (k === "shoe") { W.shM = true; W.th.forEach((t, i) => X.row([`Колодка ${i + 1} (${G.comp ? "композит" : "чугун"})`, `${nf(t, 1)} мм`, `≥ ${G.lim} мм (норм)`,
      t >= G.lim ? "✓ тэнцсэн" : "✗ солих"])); X.step(3); }
    else if (k === "rep") { if (!W.shM) return X.note("Эхлээд колодкийн зузааныг хэмж", true); let n = 0; W.th = W.th.map((t) => t < G.lim ? (n++, G.nw) : t);
      if (!n) return X.note("Бүх колодка нормд — солих шаардлагагүй"); W.rep++; X.note(`${n} колодка сольсон (шинэ ${G.nw} мм) — ишний гаралтыг дахин хэмжиж тохируул`); X.step(3); }
    else if (k === "rod") { const v = trav(), nr = tnorm(); W.rod = { v, adj: +P.adj, rep: W.rep }; rodT = 3.5; X.row(["Ишний гаралт (бүрэн тоормос)", `${v} мм`,
      `${nr[0]}–${nr[1]} мм (${G.comp ? "композит" : "чугун"})`, v >= nr[0] && v <= nr[1] ? "✓ тэнцсэн" : "✗ тохируулах"]); X.step(4); }
   
  }
  function score() {
    const nb = BRK.TS.filter((id) => res[id] != null), sB = nb.reduce((a, id) => a + BRK.PTS[id], 0), vOk = P.vrd === G.f;
    const lDone = W.lres >= 0, lOk = lDone && W.lres <= 0.1, shOk = W.th.every((t) => t >= G.lim), nr = tnorm(), rOk = !!W.rod && W.rod.adj === +P.adj && W.rod.rep === W.rep && W.rod.v >= nr[0] && W.rod.v <= nr[1];
    sc = sB + (vOk ? 25 : 0) + (lDone ? 5 : 0) + (lOk ? 5 : 0) + (W.shM ? 5 : 0) + (shOk ? 10 : 0) + (rOk ? 15 : 0); X.step(5);
    const ck = (b) => b ? "✓" : "✗";
    X.result(`<b>Тоормосны засвар — ${sc}/100</b><br>` +
      `Стендийн сорил ${nb.length}/6 (${sB}/35): ${BRK.TS.map((id) => `${esc(BRK.TN[id])} ${res[id] == null ? "—" : ck(okT(id)) + " " + esc(vtx(id))}`).join("; ")}<br>` +
      `${ck(vOk)} Агаар хуваарилагч: жинхэнэ төлөв — <b>${esc(BRK.FN[G.f])}</b>; таны шийдвэр: ${esc(BRK.VR[P.vrd] || "—")} (${vOk ? 25 : 0}/25)<br>` +
      `${ck(lOk)} Вагоны шугамын нягт: ${lDone ? `−${nf(W.lres, 3)} кгс/см² / 5 мин` : "сүүлийн сорил алга"} (норм ≤ 0.1; ${lDone ? 5 : 0} + ${lOk ? 5 : 0}/10)` +
        `${G.leakF && !W.fixed ? " — холбох хоолойн жийрэг гоожиж байна" : ""}<br>` +
      `${ck(shOk && W.shM)} Колодка: ${W.th.map((t) => nf(t, 0)).join(", ")} мм, хязгаар ${G.lim} мм (${(W.shM ? 5 : 0) + (shOk ? 10 : 0)}/15)<br>` +
      `${ck(rOk)} Ишний гаралт: ${W.rod ? W.rod.v + " мм" : "хэмжээгүй"}${W.rod && (W.rod.adj !== +P.adj || W.rod.rep !== W.rep) ? " (сүүлийн өөрчлөлтийн дараа дахин хэмжээгүй)" : ""}, ` +
        `норм ${nr[0]}–${nr[1]} мм (${rOk ? 15 : 0}/15). Одоогийн тохиргоонд ${trav()} мм.`);
  }
  function drawGauges() { gs[0].set(S.pM); gs[1].set(S.pZK); gs[2].set(S.pZR); gs[3].set(S.pTC); wg.set(W.p); }
  const g10 = gate(10);
  const I = {
    title: "Тоормосны засвар: агаар хуваарилагчийн стенд, шугамын нягт, ишний гаралт, колодка",
    goal: "Засварт ирсэн ачааны вагоны <b>агаар хуваарилагчийг (№483 төрлийн) туршилтын стенд</b> дээр цэнэглэлт, <b>зөөлөн байдал</b> (удаан бууралтад ажиллахгүй), <b>мэдрэг байдал</b> (хурдан " +
      "бууралтад ажиллах), цилиндр дүүргэх, нягт, суллалтын хугацаагаар шалгаж гэмтэлтэй хэсгийг тогтоох; вагон дээр <b>тоормосны шугамын нягт</b>, <b>колодкийн зузаан</b> (солих), <b>ишний " +
      "гаралтыг</b> тохируулагчаар нормд оруулах.",
    kit: ["Агаар хуваарилагчийн туршилтын стенд: шугам (М), ажлын камер (ЗК), нөөц резервуар 78 л (ЗР), цилиндрийн орлуулга сав 8 л (ТЦ), 4 манометр, удирдах кран, секундомер",
      "Агаар хуваарилагч №483 төрлийн (гол ба шугамын хэсэг, хоёр камерт сав)", "Вагоны тэрэг (18-100 төрлийн), тоормосны цилиндр Ø356 мм, хөшүүргийн дамжуулга, автомат тохируулагч",
      "Колодкийн зузаан хэмжигч, ишний гаралтын шугам (мм)", "Тоормосны шугамын манометр, холбох хоолой, төгсгөлийн кран"],
    theory: "<p><b>Ажиллагааны зарчим:</b> агаар хуваарилагчийн гол бүлүүр (диафрагм) ажлын камер ЗК ба шугам М-ийн даралтын зөрүүгээр Δp = p<sub>ЗК</sub> − p<sub>М</sub> ажиллана. ЗК шугамтай " +
      "дроссельээр холбогдсон тул <b>удаан</b> бууралтад (r·τ &lt; Δp<sub>ажил</sub>, τ ≈ 20 с) ЗК дагаж буурч тоормослохгүй — <b>зөөлөн байдал</b> (0.3 кгс/см²/мин); <b>хурдан</b> бууралтад Δp хурдан " +
      "өсч ≈ 0.15 кгс/см²-аас (сургалтын) тоормослоно — <b>мэдрэг байдал</b> (0.5 кгс/см²-ыг 6 с-д). Тоормослоход ЗК тусгаарлагдаж, ТЦ-ийн даралт ≈ 2.9·(Δp − 0.1)-ээр горимын дээд хэмжээгээр " +
      "хязгаарлагдана (хоосон 1.4–1.8, дунд 2.8–3.2, ачаатай 3.9–4.5 кгс/см², сургалтын).</p>" +
      "<p><b>Гэмтэл ба шинж:</b> диафрагм цоорсон — ЗК шугам руу алдаж мэдрэг байдал алдагдана, тоормос өөрөө суллагдана; ажлын камерын дроссель бөглөрсөн — удаан бууралтад ч тоормослоно (зөөлөн " +
        "байдал алдагдсан); золотник (хавхлага) гацсан — дүүргэх, суллах хугацаа уртасна; жийрэг, манжет нягт биш — ТЦ-ийн даралт хадгалагдахгүй; цэнэглэх нүх бөглөрсөн — ЗР цэнэглэх хугацаа уртасна. " +
        "Стендийн бүх хугацаа, норм — сургалтын.</p>" +
      "<p><b>Вагон дээр:</b> шугамын нягт — цэнэглэсэн шугамыг салгаад 5 мин-ийн даралтын бууралт ≤ 0.1 кгс/см² (сургалтын). Колодкийн доод хязгаар (норм): чугун 12 мм, төмөр нуруутай композит 14 мм. " +
        "Ишний гаралт L ≈ L<sub>0</sub> + n·δ — колодка элэгдэхэд (δ өсөх) гаралт нэмэгдэнэ, шинэ колодка тавихад буурна; тохируулагчийн тягын уртаар нормд (композит 50–100, чугун 75–125 мм, сургалтын) оруулна.</p>",
    safety: "Стенд дээр агаар хуваарилагчийг суурилуулах, салгахын өмнө бүх савыг хоослож, манометр 0 заасныг шалгана. Вагон дээр ажиллахдаа салгах кранг хааж, нөөц резервуарын агаарыг гаргана; тэрэг, " +
      "хөшүүргийн дамжуулгын доор гар оруулахгүй — ишний гаралтыг зөвхөн шугам цэнэглэгдсэн, хүн аюулгүй бүсэд байхад хэмжинэ. Колодка солихдоо гар тоормосыг суллаж, дугуйг гулсахаас бэхэлнэ. Холбох " +
      "хоолойг даралттай үед салгахгүй.",
    steps: ["Стенд: цэнэглэлтийн хугацаа, дараа нь зөөлөн байдал ба мэдрэг байдлын сорил", "Стенд: бүрэн тоормослолт — дүүргэх хугацаа, ТЦ-ийн дээд даралт; цилиндрийн нягт ба суллалтын хугацаа",
      "Вагон: шугамын нягтын сорил; гоожвол жийрэг солиод давт", "Вагон: колодкийн зузааныг хэмжиж хязгаараас нимгэнийг солих",
      "Вагон: ишний гаралтыг хэмжиж тохируулагчаар нормд оруулаад дахин хэмж", "Агаар хуваарилагчийн шийдвэрийг сонгоод «Дүгнэлт»"],
    params: [
      { k: "mode", n: "Ачааллын горим (стенд)", opts: [["e", "Хоосон"], ["m", "Дунд"], ["l", "Ачаатай"]], v: "l" },
      { k: "spd", n: "Стендийн хурдасгал", opts: [[1, "×1 (бодит)"], [10, "×10"], [30, "×30"]], v: 10 },
      { k: "adj", n: "Тохируулагчийн тягын урт (өөрчлөлт)", u: "мм", min: -30, max: 30, step: 2, v: 0 },
      { k: "vrd", n: "Агаар хуваарилагчийн шийдвэр", opts: [["-", "— сонгоогүй"]].concat(BRK.FT.map((f) => [f, BRK.VR[f]])), v: "-" },
    ],
    actions: [{ k: "ch", n: "1. Цэнэглэлт", icon: "play", pri: true }, { k: "soft", n: "2. Зөөлөн байдал", icon: "timer" }, { k: "sens", n: "3. Мэдрэг байдал", icon: "zap" }, { k: "fill",
      n: "4. Бүрэн тоормослолт", icon: "stop" },
      { k: "tight", n: "5. Цилиндрийн нягт", icon: "timer" }, { k: "rel", n: "6. Суллалт", icon: "reset" }, { k: "leak", n: "Вагоны шугамын нягт", icon: "eye" }, { k: "fix",
        n: "Холбох хоолойн жийрэг солих", icon: "tag" },
      { k: "shoe", n: "Колодкийн зузаан хэмжих", icon: "search" }, { k: "rep", n: "Колодка солих", icon: "plus" }, { k: "rod", n: "Ишний гаралт хэмжих", icon: "arrow" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "t, с (сорилын эхнээс)", y: "Даралт, кгс/см²", type: "line", series: [{ n: "М / шугам", c: "#2563eb" }, { n: "ЗК", c: "#7c3aed" }, { n: "ЗР", c: "#16a34a" }, { n: "ТЦ", c: "#dc2626" }], yr: [0, 6] },
    cols: ["Сорил / хэмжилт", "Үр дүн", "Норм (сургалтын)", "Дүгнэлт"],
    view: { pos: [0.3, 8.6, 22.4], target: [0.3, 2.1, -0.6] },
    reset() { seed = newSeed(); G = brkGen(seed); S = bench0(); W = w0(); TS = null; res = {}; sc = -1; rodT = 0; X.clearRows(); X.result(null); X.plotClear(); air.clear(); },
    onParam(k) { if (k === "adj") X.step(4); },
    onAction(k) { if (BRK.TS.includes(k)) begin(k); else if (k === "chk") score(); else wagon(k); },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); const sp = +P.spd || 10, mxv = mx();
      if (TS) { let h = dt * sp; const n = Math.max(1, Math.ceil(h / 0.1)); h /= n; const t0 = S.t;
        for (let i = 0; i < n && TS; i++) { brkStep(S, G.k, mxv, h); prog(); }
        if (TS) { const e = S.t - TS.s0, pe = t0 - TS.s0; if (Math.floor(e / 2) !== Math.floor(pe / 2)) { X.plot(0, +e.toFixed(1), +S.pM.toFixed(3)); X.plot(1, +e.toFixed(1), +S.pZK.toFixed(3));
          X.plot(2, +e.toFixed(1), +S.pZR.toFixed(3)); X.plot(3, +e.toFixed(1), +S.pTC.toFixed(3)); } } }
      if (W.run) { const t0 = W.t; W.t = Math.min(300, W.t + dt * sp * 2); W.p = 5 - lkNow() * W.t / 300;
        if (Math.floor(W.t / 10) !== Math.floor(t0 / 10)) X.plot(0, Math.round(W.t), +W.p.toFixed(3));
        if (W.t >= 300) { W.run = false; W.lres = +(5 - W.p).toFixed(3); X.row([BRK.TN.leak, `−${nf(W.lres, 3)} кгс/см²`, BRK.NORM.leak, W.lres <= 0.1 ? "✓ тэнцсэн" : "✗ гоожилт"]); X.step(2); } }
      // харагдац
      drawGauges(); vh.rotation.y = S.ctl === "ch" ? 0.6 : S.ctl === "red" ? -0.6 : 0;
      const rel = !S.br && S.pTC > 0.35 && TS, red = S.ctl === "red" && S.pM > S.tgt + 0.01 && TS, lk = G.leakF && !W.fixed;
      if (g10(dt)) { if (rel) for (let i = 0; i < 3; i++) air.emit(-3.7, 2.0, 0.75, 0.6, 0.4, 0.5, 1.2); if (red) air.emit(-1.25, 1.85, 1.15, 0, 1, 0.3, 0.9);
        if (lk) air.emit(7.85, 2.75, 1.4, 0.4, -0.2, 0.6, 0.7); }
      air.upd(dt);
      const tAim = rodT > 0 ? trav() : 0; rodT = Math.max(0, rodT - dt); rodA += (tAim - rodA) * Math.min(1, dt * 3);
      const end = 2.6 + rodA * 0.01; rod.scale.set(1, end - 2.0, 1); rod.position.set((end + 2.0) / 2, 3.6, -1.4); tipM.position.set(end, 2.86, -0.72); lev.rotation.z = -rodA * 0.0035;
      for (let i = 0; i < 4; i++) { const sh = shoes[i], th = W.th[i], d = 0.77 * th / 65, x = sh.wx + sh.s * (WR + d / 2 + 0.02 - Math.min(0.02, rodA * 0.001));
        sh.m.scale.set(d, 1, 1); sh.m.position.x = x; sh.m.material = W.shM && th < G.lim ? shoeBad : shoeM; if (sh.tri) sh.tri.position.x = sh.wx + sh.s * (WR + d + 0.13); }
    },
    read() {
      const nb = BRK.TS.filter((id) => res[id] != null).length, nr = tnorm();
      const phN = TS ? (TS.ph === "c" ? "урьдчилан цэнэглэж байна" : TS.ph === "a" ? "бүрэн тоормослолт (бэлтгэл)" : TS.ph === "p" ? "дахин цэнэглэж байна" : "хэмжиж байна") : "";
      return [["Сорил", TS ? `${BRK.TN[TS.id]} — ${phN} ${nf(S.t - TS.t0, 0)} с` : W.run ? `Шугамын нягт ${nf(W.t, 0)} / 300 с` : "—"],
        ["М / ЗК", `${nf(S.pM, 2)} / ${nf(S.pZK, 2)}`, "кгс/см²"], ["ЗР / ТЦ", `${nf(S.pZR, 2)} / ${nf(S.pTC, 2)}`, "кгс/см²"], ["Агаар хуваарилагч", S.br ? "тоормослосон" : "суллагдсан"],
        ["Стендийн сорил", `${nb}/6`], ["Вагоны шугам", nf(W.p, 3), "кгс/см²"], ["Колодка", `${G.comp ? "композит" : "чугун"}, хязгаар ${G.lim} мм${W.shM ? ", хамгийн нимгэн " + nf(Math.min(...W.th), 1) + " мм" : ""}`],
        ["Ишний гаралт", W.rod ? `${W.rod.v} мм (норм ${nr[0]}–${nr[1]})` : "хэмжээгүй"], ["Оноо", sc >= 0 ? `${sc}/100` : "—"]];
    },
    busy: () => !!TS || W.run,
    snap: () => ({ sd: seed, S: { t: +S.t.toFixed(3), pM: +S.pM.toFixed(5), pZK: +S.pZK.toFixed(5), pZR: +S.pZR.toFixed(5), pTC: +S.pTC.toFixed(5), br: S.br, ctl: S.ctl, rate: S.rate, tgt: S.tgt },
      TS: TS ? { id: TS.id, ph: TS.ph, t0: +TS.t0.toFixed(3), s0: +TS.s0.toFixed(3), trig: +TS.trig.toFixed(2), p0: +TS.p0.toFixed(4), fill: +TS.fill.toFixed(2), rel: +TS.rel.toFixed(2) } : null, res: { ...res },
      W: { p: +W.p.toFixed(4), run: W.run, t: +W.t.toFixed(2), fixed: W.fixed, th: W.th.slice(), rep: W.rep, shM: W.shM, rod: W.rod, lres: W.lres, nfix: W.nfix }, sc }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = seedOf(s.sd); G = brkGen(seed); S = bench0(); W = w0(); TS = null; res = {};
      const a = s.S && typeof s.S === "object" ? s.S : {};
      S.t = num(a.t, 0, 1e6, 0); for (const k of ["pM", "pZK", "pZR", "pTC"]) S[k] = num(a[k], 0, 10, 0); S.br = a.br === true; S.ctl = oneOf(a.ctl, ["idle", "ch", "red", "hold"], "idle");
        S.rate = num(a.rate, 0, 1, 0); S.tgt = num(a.tgt, 0, 6, 0);
      const b = s.TS && typeof s.TS === "object" ? s.TS : null;
      if (b && BRK.TS.includes(b.id)) TS = { id: b.id, ph: oneOf(b.ph, ["c", "a", "m", "p"], "m"), t0: num(b.t0, 0, 1e6, 0), s0: num(b.s0, 0, 1e6, 0), trig: num(b.trig, -1, 1e4, -1), p0: num(b.p0, 0,
        10, 0), fill: num(b.fill, -1, 1e4, -1), rel: num(b.rel, -1, 1e4, -1) };
      const r = s.res && typeof s.res === "object" ? s.res : {};
      for (const id of BRK.TS) if (r[id] != null) res[id] = num(r[id], -1, 1e4, -1);
      if (r.pmax != null) res.pmax = num(r.pmax, 0, 10, 0); if (r.mode != null) res.mode = oneOf(r.mode, ["e", "m", "l"], "l");
      const w = s.W && typeof s.W === "object" ? s.W : {};
      W.p = num(w.p, 0, 6, 5); W.run = w.run === true; W.t = num(w.t, 0, 300, 0); W.fixed = w.fixed === true; W.rep = num(w.rep, 0, 99, 0) | 0; W.shM = w.shM === true; W.lres = num(w.lres, -1, 6,
        -1); W.nfix = num(w.nfix, 0, 99, 0) | 0;
      if (Array.isArray(w.th) && w.th.length === 4) W.th = w.th.map((v, i) => num(v, 0, 90, G.th[i]));
      W.rod = w.rod && typeof w.rod === "object" ? { v: num(w.rod.v, 0, 400, 0) | 0, adj: num(w.rod.adj, -30, 30, 0), rep: num(w.rod.rep, 0, 99, 0) | 0 } : null;
      sc = num(s.sc, -1, 100, -1) | 0;
    },
    dispose() {},
  };
  return I;
};

/* ======================= pm — урьдчилан сэргийлэх үйлчилгээ: засварын мөчлөг, паркийн Гант хуваарь, Вейбуллын орлуулалт ======================= */
const PMX = {
  L: ["ТО-3", "ТР-1", "ТР-2", "ТР-3", "ДР", "КР"], INT0: [12500, 50000, 150000, 300000, 600000, 1200000],
  DUR: [0.5, 1.5, 4, 8, 18, 30], COST: [1.2, 6, 22, 55, 160, 380], STALL: [false, true, true, true, false, false], // хоног, сая ₮ (сургалтын)
  COL: ["#38bdf8", "#f59e0b", "#f97316", "#ef4444", "#a855f7", "#7c3aed"], TO2: { h: 2, every: 72, cost: 0.15 },
  COMP: { tc: ["Турбокомпрессорын холхивч", 2.6, 180, 8], inj: ["Цацагч", 1.8, 90, 5], shoe: ["Тоормосны колодка", 3.5, 60, 4], el: ["Электрон удирдлагын блок", 0.8, 300, 6] },
};
function gammaF(z) {
  const p = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gammaF(1 - z));
  z -= 1; let x = p[0]; for (let i = 1; i < 9; i++) x += p[i] / (z + i); const t = z + 7.5; return Math.sqrt(TAU) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
}
// Вейбулл: C(T) = (Cp·R(T) + Cf·F(T)) / ∫₀ᵀR dt, Cp = 1 (нэгж), Cf = cr; T — мянган км
function wbCurve(beta, eta, cr) {
  const Tm = Math.max(3 * eta, 60), n = 400, h = Tm / n, pts = []; let I = 0, pr = 1, best = { T: Tm, C: Infinity };
  for (let k = 1; k <= n; k++) { const t = k * h, R = Math.exp(-Math.pow(t / eta, beta)); I += (pr + R) / 2 * h; pr = R; const C = (R + cr * (1 - R)) / I; pts.push([t, C]); if (C < best.C) best = { T: t, C }; }
  const mttf = eta * gammaF(1 + 1 / beta), Cinf = cr / mttf, interior = beta > 1.02 && best.T < Tm * 0.97 && best.C < Cinf * 0.995;
  return { pts, best, Cinf, mttf, interior, Tm };
}
function wbC(T, beta, eta, cr) { const n = 300, h = T / n; let I = 0, pr = 1, R = 1; for (let k = 1; k <= n; k++) { R = Math.exp(-Math.pow(k * h / eta, beta)); I += (pr + R) / 2 * h; pr = R;
  } return (R + cr * (1 - R)) / Math.max(I, 1e-9); }
function pmFleet(sd) {
  const r = rng(sd); return Array.from({ length: 20 }, (_, i) => ({ no: `2ТЭ116-${String(1040 + i * 37 + pickI(r, 30)).padStart(4, "0")}`, u: r() * 1.2e6, f: 0.85 + r() * 0.3 }));
}
function pmSim(fl, N, P) {
  const INT = [+P.k3, +P.k1, PMX.INT0[2], PMX.INT0[3], PMX.INT0[4], PMX.INT0[5]], cap = +P.stl, daily = +P.run / 30;
  const L = fl.slice(0, N).map((q) => ({ c: PMX.INT0.map((v) => q.u % v), busy: -1, f: q.f })), ev = [], queue = [], stalls = new Array(cap).fill(-1);
  let wait = 0, down = 0, cost = 0, nT = [0, 0, 0, 0, 0, 0], use = 0, qmax = 0;
  for (let d = 0; d < 365; d++) {
    for (let k = 0; k < cap; k++) if (stalls[k] >= 0 && ev[stalls[k]].e <= d) stalls[k] = -1;
    L.forEach((l) => { if (l.busy >= 0 && ev[l.busy].e <= d) l.busy = -1; });
    for (let k = 0; k < cap && queue.length; k++) if (stalls[k] < 0) { const j = queue.shift(), e = ev[j]; e.s = d; e.e = d + PMX.DUR[e.L]; e.k = k; stalls[k] = j; wait += d - e.q; }
    qmax = Math.max(qmax, queue.length); use += stalls.filter((x) => x >= 0).length;
    L.forEach((l, i) => {
      if (l.busy >= 0) return; const km = daily * l.f; for (let k = 0; k < 6; k++) l.c[k] += km;
      let lv = -1; for (let k = 5; k >= 0; k--) if (l.c[k] >= INT[k]) { lv = k; break; } if (lv < 0) return;
      for (let k = 0; k <= lv; k++) l.c[k] = 0; nT[lv]++; cost += PMX.COST[lv];
      const e = { i, L: lv, q: d, s: d, e: d + PMX.DUR[lv] + (lv >= 4 ? 3 : 0), k: -1 }; ev.push(e); l.busy = ev.length - 1;
      if (PMX.STALL[lv]) { const k = stalls.indexOf(-1); if (k >= 0) { e.k = k; stalls[k] = l.busy; } else { e.s = e.e = Infinity; queue.push(l.busy); } }
    });
  }
  for (const j of queue) { const e = ev[j]; wait += 365 - e.q; e.s = 365; e.e = 365; }
  for (const e of ev) down += Math.max(0, Math.min(365, e.e) - Math.min(365, e.q));
  const to2 = N * 365 * 24 / PMX.TO2.every, dTo2 = to2 * PMX.TO2.h / 24; cost += to2 * PMX.TO2.cost;
  const avail = 1 - (down + dTo2) / (N * 365);
  return { ev, wait, down, cost, nT, avail, util: use / (365 * cap), qmax, to2: Math.round(to2), INT };
}
M.pm = (X) => {
  const P = X.p;
  let seed = 1, fl = pmFleet(1), S = null, W = null, st = null, dirtyG = true, setting = false;
  const fresh = () => ({ day: 0, play: false, plans: 0, low: false, sc: -1, done: false });
  st = fresh();
  const sim = () => { S = pmSim(fl, +P.N, P); dirtyG = true; };
  const wbNow = () => { W = wbCurve(+P.beta, +P.eta, +P.cr); };

  /* ---- 3D: депо (4 засварын байр), ТО-3 цэг, хүлээх зам, үйлдвэр рүү, паркийн зам, Гант самбар ---- */
  const SZ = [-2.6, -1.7, -0.8, 0.1], HX = -4.5;
  X.add(X.box(6.9, 0.05, 4.3, "#d6d3d1", { r: 0.9 }), -4.45, 0, -1.15);
  X.add(X.box(6.9, 3.0, 0.15, "#94a3b8", { r: 0.8 }), -4.45, 0, -3.3);
  const cols = imesh(X, boxG(0.18, 3.0, 0.18), X.mat("#64748b", { m: 0.3, r: 0.6 }), 8); [-7.8, -5.6, -3.4, -1.1].forEach((x, i) => { put(cols, i * 2, x, 0, -3.2); put(cols, i * 2 + 1, x, 0, 0.9); }); U(cols);
  const beams = imesh(X, boxG(0.14, 0.18, 4.2), X.mat("#64748b", { m: 0.3, r: 0.6 }), 4); [-7.8, -5.6, -3.4, -1.1].forEach((x, i) => put(beams, i, x, 3.0, -1.15)); U(beams);
  X.add(X.box(6.9, 0.18, 0.14, "#64748b", { m: 0.3 }), -4.45, 3.0, 0.9);
  const pitM = X.mat("#334155", { r: 0.8 }), railM = X.mat("#a1a1aa", { m: 0.8, r: 0.35 });
  const stallG = SZ.map((z, k) => { const g = new T.Group(); g.position.set(HX, 0.05, z); X.g.add(g); const pit = new T.Mesh(boxG(5.6, 0.02, 0.5), pitM); g.add(pit);
    for (const s of [-1, 1]) { const rl = new T.Mesh(boxG(6.2, 0.05, 0.05), railM); rl.position.z = s * 0.19; g.add(rl); }
    const nm = X.text(`Байр ${k + 1}`, { w: 0.75, size: 44, color: "#0f172a", bg: "#f8fafc" }); nm.position.set(-3.3, 0.35, 0); g.add(nm); return g; });
  const trackLine = (x, z, len, label) => { for (const s of [-1, 1]) X.add(X.box(len, 0.05, 0.05, "#a1a1aa", { m: 0.8, r: 0.35 }), x, 0.02, z + s * 0.19);
    if (label) { const t = X.text(label, { w: 1.9, size: 40, color: "#0f172a", bg: "#f8fafc" }); t.rotation.x = -Math.PI / 2; X.add(t, x - len / 2 + 1.0, 0.03, z + 0.42); t.rotation.x = -Math.PI / 2; } };
  trackLine(-4.45, 1.45, 6.9, "ТО-3 цэг"); trackLine(-4.45, 2.35, 6.9, "Хүлээх зам (ТР)"); trackLine(-4.45, 3.2, 6.9, "Үйлдвэрт (ДР, КР)");
  const PZ = [-0.9, 0.0, 0.9, 1.8]; PZ.forEach((z, k) => trackLine(4.2, z, 7.8, k === 3 ? "Ашиглалтад" : ""));
  const NL = 20, body = imesh(X, boxG(1.45, 0.34, 0.36), own(X, "#ffffff", { r: 0.5, m: 0.2 }), NL, null, "#16a34a"), roof = imesh(X, boxG(0.9, 0.06, 0.16), X.mat("#334155", { r: 0.6 }), NL);
  const bog = imesh(X, boxG(0.42, 0.12, 0.3), X.mat("#1f2937", { r: 0.6 }), NL * 2);
  X.tag(body, "Илчит тэрэг: ногоон — ашиглалтад, цэнхэр — ТО-3, шар/улбар/улаан — ТР-1/2/3, ягаан — ДР/КР үйлдвэрт, саарал — байр хүлээж байна");
  const gnt = stand(X, 6.6, 3.1, 1.0, { px: 1024, bg: "#0b1220" }); X.add(gnt.g, 4.4, 0, -2.6); X.tag(gnt.scr.mesh, "Паркийн засварын Гант хуваарь (1 жил)");
  const dayL = X.label("", [-4.45, 3.6, -1.2]);
  const cS = PMX.COL.map((h) => X.col(h)), cA = X.col("#16a34a"), cW = X.col("#9ca3af");

  function stateAt(day) {
    const N = +P.N, out = Array.from({ length: N }, () => null);
    for (const e of S.ev) { if (e.q <= day && day < Math.max(e.e, e.s)) out[e.i] = e; }
    return out;
  }
  function place() {
    const N = +P.N, cur = stateAt(st.day); let nTo = 0, nQ = 0, nPl = 0;
    for (let i = 0; i < NL; i++) {
      if (i >= N) { hide(body, i); hide(roof, i); hide(bog, i * 2); hide(bog, i * 2 + 1); continue; }
      const e = cur[i]; let x, z, c;
      if (!e) { x = 0.95 + Math.floor(i / 4) * 1.6; z = PZ[i % 4]; c = cA; }
      else if (e.s > st.day) { x = -7.2 + (nQ++ % 4) * 1.6; z = 2.35; c = cW; }
      else if (e.L === 0) { x = -7.2 + (nTo++ % 4) * 1.6; z = 1.45; c = cS[0]; }
      else if (e.L >= 4) { x = -7.2 + (nPl++ % 4) * 1.6; z = 3.2; c = cS[e.L]; }
      else { x = HX; z = SZ[Math.max(0, e.k)]; c = cS[e.L]; }
      put(body, i, x, 0.14, z); put(roof, i, x, 0.48, z); put(bog, i * 2, x - 0.45, 0.04, z); put(bog, i * 2 + 1, x + 0.45, 0.04, z); body.setColorAt(i, c);
    }
    U(body); U(roof); U(bog);
    stallG.forEach((g, k) => { g.visible = k < +P.stl; });
    setL(dayL, `Өдөр ${Math.floor(st.day)} / 365`);
  }
  function drawG() {
    gnt.scr.set((c, W2, H) => {
      const N = +P.N, x0 = 150, x1 = W2 - 20, y0 = 96, rh = Math.min(22, (H - y0 - 34) / N), dx = (x1 - x0) / 365;
      txt(c, `Засварын хуваарь — ${N} илчит тэрэг, ${+P.stl} байр`, 18, 22, { f: F(24, 800), c: "#93c5fd" });
      txt(c, `Бэлэн байдал ${nf(S.avail * 100, 1)} % · зардал ${nf(S.cost, 0)} сая ₮ · хүлээлт ${nf(S.wait, 0)} тэрэг-хоног`, 18, 50, { f: F(20, 700), c: S.avail >= 0.9 ? "#86efac" : "#fca5a5" });
      PMX.L.forEach((n, k) => { c.fillStyle = PMX.COL[k]; c.fillRect(x0 + k * 110, 70, 14, 14); txt(c, n, x0 + k * 110 + 20, 77, { f: F(16, 700), c: "#cbd5e1" }); });
      c.fillStyle = "#9ca3af"; c.fillRect(x0 + 6 * 110, 70, 14, 14); txt(c, "хүлээлт", x0 + 6 * 110 + 20, 77, { f: F(16, 700), c: "#cbd5e1" });
      for (let m = 0; m <= 12; m++) { const x = x0 + m * 365 / 12 * dx; line2(c, [[x, y0], [x, y0 + rh * N]], "#1e293b", 1); if (m < 12) txt(c, String(m + 1), x + 365 / 24 * dx, y0 + rh * N + 14,
        { f: F(15, 700), c: "#64748b", a: "center" }); }
      for (let i = 0; i < N; i++) { const y = y0 + i * rh; if (i % 2) { c.fillStyle = "#0f172a"; c.fillRect(x0, y, x1 - x0, rh); } txt(c, fl[i].no, 14, y + rh / 2, { f: F(Math.min(16, rh * 0.75), 700), c: "#cbd5e1" }); }
      for (const e of S.ev) { const y = y0 + e.i * rh + 2, h = rh - 4;
        if (e.s > e.q) { c.fillStyle = "#9ca3af"; c.fillRect(x0 + e.q * dx, y, Math.max(1.5, (Math.min(365, e.s) - e.q) * dx), h); }
        if (e.s < 365) { c.fillStyle = PMX.COL[e.L]; c.fillRect(x0 + e.s * dx, y, Math.max(2, (Math.min(365, e.e) - e.s) * dx), h); } }
      const cx = x0 + st.day * dx; line2(c, [[cx, y0 - 6], [cx, y0 + rh * N + 4]], "#fde047", 2);
    });
  }
  function setChart() {
    if (P.cv === "m") {
      X.chartCfg({ x: "Сар", y: "Засварт байсан тэрэг-хоног", type: "line", series: [{ n: "тэрэг-хоног" }], lines: [], xr: null, yr: null });
      const mo = new Array(12).fill(0); for (const e of S.ev) { const a = Math.min(365, e.q), b = Math.min(365, e.e); for (let d = Math.floor(a); d < Math.ceil(b); d++) mo[Math.min(11,
        Math.floor(d / (365 / 12)))] += Math.min(b, d + 1) - Math.max(a, d); }
      X.bars(mo.map((v, i) => [String(i + 1), +v.toFixed(1), v > +P.N * 30 * 0.12 ? "#ef4444" : "#2563eb"])); return;
    }
    X.bars(null); const top = Math.max(W.Cinf, W.best.C) * 2.6, lines = [{ y: +W.Cinf.toFixed(4), n: "C(∞) — эвдэртэл", c: "#dc2626" }, { x: +P.T, n: "T", c: "#64748b" }];
    if (st.done && W.interior) lines.push({ x: +W.best.T.toFixed(1), n: "T*", c: "#16a34a" });
    X.chartCfg({ x: "Солих нас T, мянган км", y: "C(T), нэгж / мянган км", type: "line", series: [{ n: "C(T)", c: "#2563eb" }], lines, xr: [0, Math.round(W.Tm)], yr: [0, +top.toPrecision(3)] });
    const step = Math.max(1, Math.floor(W.pts.length / 160)); X.plotSet(0, W.pts.filter((_, k) => k % step === 0).map(([t, v]) => [+t.toFixed(2), +Math.min(v, top * 1.5).toPrecision(5)]));
  }
  function plan() {
    st.plans++; const pr = S.nT;
    X.row(["Хуваарь", `N ${+P.N}, ${+P.run} км/сар, ТО-3 ${+P.k3 / 1000}k, ТР-1 ${+P.k1 / 1000}k, байр ${+P.stl}`, `бэлэн ${nf(S.avail * 100, 1)} %, хүлээлт ${nf(S.wait, 0)} хоног`,
      `${nf(S.cost, 0)} сая ₮; ТО-3 ${pr[0]}, ТР-1 ${pr[1]}, ТР-2 ${pr[2]}, ТР-3 ${pr[3]}, ДР/КР ${pr[4] + pr[5]}`]); X.step(st.plans >= 2 ? 2 : 1);
  }
  function policy() {
    const b = +P.beta, C = wbC(+P.T, b, +P.eta, +P.cr), gain = 1 - C / W.Cinf; if (b <= 1) st.low = true;
    X.row(["Вейбулл", `${PMX.COMP[P.comp] ? PMX.COMP[P.comp][0] : "Өөрийн"}: β ${nf(b, 1)}, η ${+P.eta}k км, Cf/Cp ${+P.cr}`,
      `${P.pol === "age" ? "насаар T = " + (+P.T) + "k км" : "эвдэртэл ажиллуулах"}: C = ${nf(P.pol === "age" ? C : W.Cinf, 4)}`,
      `C(∞) = ${nf(W.Cinf, 4)}; насаар солих хэмнэлт ${nf(gain * 100, 1)} %`]); X.step(b <= 1 ? 4 : 3);
  }
  function score() {
    st.done = true; const aOk = S.avail >= 0.9, wOk = S.wait <= 10, pOk = st.plans >= 2, b = +P.beta, C = wbC(+P.T, b, +P.eta, +P.cr), r = C / W.best.C;
    const wbOk = W.interior ? P.pol === "age" && r <= 1.05 : P.pol === "rtf", sc = (aOk ? 25 : 0) + (wOk ? 15 : 0) + (pOk ? 10 : 0) + (wbOk ? 35 : 0) + (st.low ? 15 : 0); st.sc = sc; X.step(5); setChart();
    const ck = (q) => q ? "✓" : "✗";
    const wbT = W.interior
      ? `оновчтой T* ≈ <b>${nf(W.best.T, 0)} мянган км</b>, C(T*) = ${nf(W.best.C, 4)}, эвдэртэл C(∞) = ${nf(W.Cinf, 4)} (хэмнэлт ${nf((1 - W.best.C / W.Cinf) * 100, 1)} %); ` +
        `таны ${P.pol === "age" ? `T = ${+P.T}k км → C/C* = ${nf(r, 3)} (≤ 1.05)` : "бодлого — эвдэртэл ажиллуулах"}`
      : "β ≤ 1 (эсвэл Cf/Cp бага) — C(T) буурсаар, <b>урьдчилан солих утгагүй</b>; эвдэртэл ажиллуулж, нөхцөлөөр (оношилгоогоор) хянах нь зөв; " +
        `таны бодлого: ${P.pol === "age" ? "насаар солих ✗" : "эвдэртэл ✓"}`;
    X.result(`<b>Урьдчилан сэргийлэх үйлчилгээ — ${sc}/100</b><br>` +
      `${ck(aOk)} Паркийн бэлэн байдал ${nf(S.avail * 100, 1)} % (зорилт ≥ 90 %, сургалтын) · ${ck(wOk)} байр хүлээсэн ${nf(S.wait, 0)} тэрэг-хоног (≤ 10), ` +
        `байрны ачаалал ${nf(S.util * 100, 0)} %, дараалал хамгийн ихдээ ${S.qmax} · ${ck(pOk)} хувилбарын бүртгэл ${st.plans} (≥ 2)<br>` +
      `Жилийн засвар: ТО-2 ≈ ${S.to2}, ТО-3 ${S.nT[0]}, ТР-1 ${S.nT[1]}, ТР-2 ${S.nT[2]}, ТР-3 ${S.nT[3]}, ДР ${S.nT[4]}, КР ${S.nT[5]}; зардал ${nf(S.cost, 0)} сая ₮<br>` +
      `${ck(wbOk)} Вейбулл (β = ${nf(b, 1)}, η = ${+P.eta}k км, Cf/Cp = ${+P.cr}): ${wbT} (${wbOk ? 35 : 0}/35)<br>` +
      `${ck(st.low)} β ≤ 1 (эрт гэмтлийн / санамсаргүй) тохиолдлыг шалгаж бүртгэсэн (${st.low ? 15 : 0}/15). MTTF = ${nf(W.mttf, 0)} мянган км.`);
  }
  const g8 = gate(8);
  const I = {
    title: "Урьдчилан сэргийлэх үйлчилгээ: засварын мөчлөг, паркийн хуваарь, Вейбуллын оновчтой солих хугацаа",
    goal: "Илчит тэрэгний <b>техникийн үйлчилгээ ба засварын мөчлөгийн</b> (ТО-2, ТО-3, ТР-1, ТР-2, ТР-3, ДР, КР) бүтцээр 12–20 тэрэгтэй паркийн <b>1 жилийн Гант хуваарийг</b> депогийн байрны " +
      "багтаамжтай загварчилж бэлэн байдал, зардал, дарааллыг үнэлэх; эд ангийн <b>Вейбуллын</b> (β, η) найдвартай байдлаар насны орлуулалтын бодлогын нэгж хугацааны зардал C(T)-г шинжилж <b>оновчтой " +
      "T*</b>-г олох, β ≤ 1 үед урьдчилан солих утгагүйг харуулах.",
    kit: ["Засварын мөчлөгийн хүснэгт (гүйлт, зогсолт, зардал — сургалтын)", "Паркийн бүртгэл: илчит тэрэг бүрийн мөчлөг дэх гүйлт, сарын гүйлт (seed)",
      "Депо: ТР-ийн 1–4 байр, ТО-3 цэг, үйлдвэрийн засвар (ДР, КР)", "Гант хуваарийн самбар", "Эд ангийн гэмтлийн статистик → Вейбуллын β, η", "Зардлын харьцаа Cf/Cp (гэнэтийн эвдрэл ÷ төлөвлөгөөт солилт)"],
    theory: "<p><b>Мөчлөг:</b> үйлчилгээ гүйлтээр (км) хуваарилагдана: ТО-3 → ТР-1 → ТР-2 → ТР-3 → ДР → КР (сургалтын: 12.5k, 50k, 150k, 300k, 600k, 1.2 сая км); өндөр түвшний засвар доод түвшнийхийг " +
      "орлоно. ТО-2 — 72 ц тутам (2 ц). ТР нь депогийн байр шаардана — байр хүрэлцэхгүй бол тэрэг <b>хүлээж</b>, бэлэн байдал буурна. Бэлэн байдал K<sub>б</sub> = 1 − Σ(засвар + хүлээлт)/(N·365).</p>" +
      "<p><b>Насны орлуулалт:</b> R(t) = exp(−(t/η)<sup>β</sup>), F = 1 − R. Нэгж гүйлтэд ногдох зардал C(T) = (C<sub>p</sub>·R(T) + C<sub>f</sub>·F(T)) / ∫<sub>0</sub><sup>T</sup>R(t)dt; T → ∞ үед " +
        "C(∞) = C<sub>f</sub>/MTTF, MTTF = η·Γ(1 + 1/β). β &gt; 1 (элэгдлийн) ба C<sub>f</sub>/C<sub>p</sub> хангалттай их үед C(T) минимумтай — <b>T*</b>. β ≤ 1 үед эрсдэлийн функц h(t) = " +
        "(β/η)(t/η)<sup>β−1</sup> буурдаг/тогтмол тул шинэ эд анги хуучнаасаа найдвартай биш — урьдчилан солих нь зөвхөн зардал нэмнэ.</p>",
    safety: "Хуваарь гаргахдаа аюулгүй байдлын шалгалтыг (тоормос, явах анги, хамгаалалт) «хэмнэлтийн» хувьсагч болгохгүй — интервалыг уртасгах нь бэлэн байдлыг нэмэх боловч гэнэтийн эвдрэл, осолд " +
      "хүргэж болно. Засварын байранд илчит тэрэг оруулахдаа зогсоох тормоз, хаалт, «Хүн ажиллаж байна» тэмдэг; суваг (канав) дээр ажиллахад гэрэлтүүлэг, бүс хамгаалалт.",
    steps: ["Паркийн хэмжээ, сарын гүйлтийг тохируулж Гант хуваарь, бэлэн байдлыг үз («Жилийг тоглуулах»)", "ТО-3/ТР-1 интервал ба байрны тоог өөрчилж хувилбарыг бүртгэ (≥ 2)",
      "Бэлэн байдал ≥ 90 %, хүлээлт ≤ 10 тэрэг-хоног болгох тохиргоог ол", "Эд ангийн Вейбуллын C(T) муруйгаас минимумыг тодорхойлж бодлогыг бүртгэ", "β ≤ 1 (электрон блок) тохиолдлыг шалгаж бүртгэ",
      "«Дүгнэлт» — T*, оноо"],
    params: [
      { k: "N", n: "Паркийн хэмжээ", u: "тэрэг", min: 12, max: 20, step: 1, v: 16 },
      { k: "run", n: "Сарын гүйлт (дундаж)", u: "км", min: 6000, max: 14000, step: 500, v: 10000 },
      { k: "k3", n: "ТО-3-ын интервал", u: "км", min: 8000, max: 20000, step: 500, v: 12500 },
      { k: "k1", n: "ТР-1-ийн интервал", u: "км", min: 30000, max: 80000, step: 5000, v: 50000 },
      { k: "stl", n: "Депогийн ТР-ийн байр", opts: [[1, "1 байр"], [2, "2 байр"], [3, "3 байр"], [4, "4 байр"]], v: 2 },
      { k: "comp", n: "Эд анги (Вейбулл)", opts: Object.keys(PMX.COMP).map((k) => [k, `${PMX.COMP[k][0]} (β ${PMX.COMP[k][1]})`]).concat([["cu", "Өөрийн утга"]]), v: "tc" },
      { k: "beta", n: "Хэлбэрийн параметр β", min: 0.5, max: 4, step: 0.1, v: 2.6 },
      { k: "eta", n: "Масштаб η", u: "мянган км", min: 20, max: 400, step: 10, v: 180 },
      { k: "cr", n: "Зардлын харьцаа Cf/Cp", min: 2, max: 20, step: 1, v: 8 },
      { k: "pol", n: "Бодлого", opts: [["age", "Насаар солих (T-д)"], ["rtf", "Эвдэртэл ажиллуулах"]], v: "age" },
      { k: "T", n: "Солих нас T", u: "мянган км", min: 5, max: 600, step: 5, v: 120 },
      { k: "cv", n: "График", opts: [["w", "Вейбулл: C(T)"], ["m", "Сар бүрийн засварын ачаалал"]], v: "w" },
    ],
    actions: [{ k: "play", n: "Жилийг тоглуулах", icon: "play", pri: true }, { k: "plan", n: "Хуваарийг бүртгэх", icon: "rec" }, { k: "wb", n: "Бодлогыг бүртгэх", icon: "rec" }, { k: "chk",
      n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Солих нас T, мянган км", y: "C(T)", type: "line", series: [{ n: "C(T)", c: "#2563eb" }] },
    cols: ["Бүртгэл", "Оролт", "Үр дүн", "Харьцуулалт"],
    view: { pos: [-0.5, 13.4, 19.2], target: [-0.5, 0.4, -0.3] },
    reset() { seed = newSeed(); fl = pmFleet(seed); st = fresh(); sim(); wbNow(); X.clearRows(); X.result(null); setChart(); place(); dirtyG = true; },
    onParam(k, v) {
      if (k === "comp" && PMX.COMP[v] && !setting) { const c = PMX.COMP[v]; setting = true; X.setParam("beta", c[1]); X.setParam("eta", c[2]); X.setParam("cr", c[3]); setting = false; }
      else if ((k === "beta" || k === "eta" || k === "cr") && !setting && P.comp !== "cu") { const c = PMX.COMP[P.comp]; if (!c || c[1] !== +P.beta || c[2] !== +P.eta || c[3] !== +P.cr) X.setParam("comp", "cu"); }
      if (["N", "run", "k3", "k1", "stl"].includes(k)) { sim(); X.step(k === "stl" || k === "k1" || k === "k3" ? 1 : 0); }
      if (["beta", "eta", "cr", "comp"].includes(k)) wbNow();
      if (k === "T" || k === "pol") X.step(3);
      setChart(); place(); dirtyG = true;
    },
    onAction(k) {
      if (k === "play") { st.play = !st.play; if (st.play && st.day >= 365) st.day = 0; X.act("play", { n: st.play ? "Зогсоох" : "Жилийг тоглуулах", on: st.play }); X.step(0); }
      else if (k === "plan") plan(); else if (k === "wb") policy(); else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (st.play) { st.day = Math.min(365, st.day + dt * 30); if (st.day >= 365) { st.play = false; X.act("play", { n: "Жилийг тоглуулах", on: false }); } dirtyG = true; }
      if (g8(dt)) { if (dirtyG) { dirtyG = false; drawG(); place(); } }
    },
    read() {
      const b = +P.beta, C = wbC(+P.T, b, +P.eta, +P.cr), n = S.nT;
      return [["Бэлэн байдал", nf(S.avail * 100, 1), "%"], ["Засварын зардал", nf(S.cost, 0), "сая ₮/жил"], ["Байр хүлээсэн", nf(S.wait, 0), "тэрэг-хоног"], ["Байрны ачаалал", nf(S.util * 100, 0), "%"],
        ["Засварын тоо", `ТО-3 ${n[0]} · ТР-1 ${n[1]} · ТР-2 ${n[2]} · ТР-3 ${n[3]} · ДР/КР ${n[4] + n[5]}`], ["Өдөр", String(Math.floor(st.day)), "/ 365"],
        ["MTTF (Вейбулл)", nf(W.mttf, 0), "мянган км"], ["C(T) / C(∞)", `${nf(C, 4)} / ${nf(W.Cinf, 4)}`], ["Оноо", st.sc >= 0 ? `${st.sc}/100` : "—"]];
    },
    busy: () => st.play,
    snap: () => ({ sd: seed, day: +st.day.toFixed(2), pl: st.play, n: st.plans, lo: st.low, sc: st.sc, d: st.done }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = seedOf(s.sd); fl = pmFleet(seed); st = fresh(); st.day = num(s.day, 0, 365, 0); st.play = s.pl === true; st.plans = num(s.n, 0, 999, 0) | 0; st.low = s.lo === true; st.sc = num(s.sc, -1,
        100, -1) | 0; st.done = s.d === true;
      sim(); wbNow(); setChart(); place(); X.act("play", { n: st.play ? "Зогсоох" : "Жилийг тоглуулах", on: st.play }); dirtyG = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= flt — гэмтлийн симулятор: шинж тэмдэг → шалгалт → шалтгаан, гэмтлийн мод, FMEA ======================= */
const FLT = {
  G: [["A", "Дизель утаатай, чадал буурсан", ["tc", "inj", "cac", "ffl", "rng"]], ["B", "Хөргөх усны температур өндөр — хамгаалалт ажилласан", ["wlk", "thm", "fan", "jal"]],
    ["C", "Тосны даралт бага — дохио", ["opm", "ofl", "brg", "sen"]], ["D", "Цахилгаан хамгаалалт, дохио ажилласан", ["gnd", "chg", "tfn"]], ["E",
      "Вагоны гэмтлийн дохио (замын дагуух хяналт, бригад)", ["bpl", "hot", "flt", "stk"]]],
  // n, S, O, D, засварын хугацаа (мин), зардал (мянган ₮), шинж тэмдэг
  F: {
    tc: ["Турбокомпрессорын холхивч элэгдсэн", 8, 4, 5, 960, 12000, "Хар утаа их, чадал 70 % хүртэл буурсан"], inj: ["Цацагч гоожиж, бөглөрсөн", 6, 6, 4, 120, 800, "Хар утаа үе үе, чичиргээ ихэссэн"],
    cac: ["Цэнэглэх агаарын хөргөгч бохирдсон", 5, 5, 5, 360, 1500, "Бараан утаа, чадал 85 %, цэнэглэх агаар халуун"], ffl: ["Түлшний нарийн шүүлтүүр бөглөрсөн", 5, 7, 3, 60, 300,
      "Утаа бага, ачаалал авахгүй — чадал 75 %"],
    rng: ["Поршений цагираг элэгдсэн", 7, 3, 6, 2400, 18000, "Хөх саарал утаа, тосны зарцуулалт өссөн"],
    wlk: ["Хөргөлтийн системээс ус алдагдсан", 7, 5, 3, 180, 900, "Усны T 98 °C, тэлэх савны түвшин буурсан"], thm: ["Термостат хаалттай гацсан", 6, 4, 5, 120, 400, "Усны T 97 °C, радиаторын секц хүйтэн"],
    fan: ["Хөргөлтийн сэнсний хөтлөгч гэмтсэн", 7, 3, 4, 480, 3500, "Усны T 98 °C, ачаалалтай үед огцом өснө"], jal: ["Жалюзийн хөтлөгч ажиллахгүй", 5, 4, 3, 90, 250, "Усны T 96 °C, ачаалалтай үед өснө"],
    opm: ["Тосны насос элэгдсэн", 8, 3, 6, 600, 4200, "Тосны даралт 2.1 кгс/см², халуун үед улам буурна"], ofl: ["Тосны шүүлтүүр бөглөрсөн", 6, 5, 3, 90, 350, "Тосны даралт 2.6 кгс/см², тос солих хугацаа хэтэрсэн"],
    brg: ["Үндсэн холхивчийн завсар ихэссэн", 9, 2, 7, 2880, 22000, "Тосны даралт 2.3 кгс/см², чичиргээ өөрчлөгдсөн"], sen: ["Тосны даралтын мэдрэгч гэмтсэн (хуурамч дохио)", 3, 4, 4, 45, 180,
      "Тосны даралтын дохио 1.1 — дизель тогтвортой ажиллана"],
    gnd: ["ТЭД-ийн хэлхээнд газардлага", 8, 4, 5, 720, 5200, "Газардлагын реле ажиллаж зүтгэлт тасарсан"], chg: ["Туслах генераторын тохируулагч гэмтсэн (цэнэглэхгүй)", 5, 5, 3, 120, 900,
      "Аккумуляторын хүчдэл буурч, гэрэл бүдгэрнэ"],
    tfn: ["ТЭД-ийн хөргөлтийн сэнс ажиллахгүй", 7, 3, 4, 240, 1600, "ТЭД-ийн хэт халалтын дохио, чадал хязгаарлагдсан"],
    bpl: ["Вагоны тоормосны шугам нягт биш", 7, 6, 3, 60, 150, "Шугамын даралт буурч, компрессор ойр ойрхон асна"], hot: ["Буксын холхивч гэмтсэн (халалт)", 9, 3, 2, 600, 2500,
      "Замын дагуух илрүүлэгч: буксын халалтын дохио"],
    flt: ["Ползун — дугуйн өнхрөх гадаргуу хавтгайрсан", 7, 4, 4, 480, 1800, "Цохилтын мэдрэгч: дугуйн цохилтын ачаалал их"], stk: ["Тоормос суллагдахгүй (колодка гацсан)", 6, 5, 4, 90, 300,
      "Вагоны дугуй халуун, галт тэрэг хурд авахад хүнд"],
  },
  // шалгалт: k, нэр, мин, мянган ₮, 3D байршил, {гэмтэл: хэвийн бус үр дүн (q — seed-ийн утгууд)}, хэвийн үр дүн
  C: [
    ["ext", "Яндангийн хийн T цилиндр бүрээр", 15, 20, "eng", { tc: () => "бүгд 480–510 °C — өндөр", inj: (q) => `${q.cyl}-р цилиндр 290 °C, бусад 420±15`, cac: () => "бүгд 460–480 °C — өндөр",
      ffl: () => "бүгд 350–370 °C — бага" }, "400–430 °C, жигд"],
    ["bst", "Цэнэглэлтийн агаарын даралт ба T", 10, 10, "tc", { tc: () => "0.9 кгс/см² (норм 1.6–1.9)", cac: () => "1.7 кгс/см², T 95 °C (≤ 65)", ffl: () => "1.3 кгс/см² — бага" }, "1.75 кгс/см², 55 °C"],
    ["tcr", "Турбо роторыг гараар эргүүлж, тэнхлэгийн завсар хэмжих", 45, 30, "tc", { tc: () => "ротор шүргэлцэнэ, завсар 0.45 мм (≤ 0.25)" }, "чөлөөтэй, 0.15 мм"],
    ["inj", "Сэжигтэй цацагчийг стенд дээр шалгах", 60, 40, "eng", { inj: () => "онгойх даралт 24 МПа (32 ± 1), дусалтай" }, "32.4 МПа, цацалт жигд"],
    ["fue", "Түлшний даралт, нарийн шүүлтүүрийн Δp", 15, 10, "fuel", { ffl: () => "Δp 1.6 кгс/см² (≤ 0.8)" }, "Δp 0.4 кгс/см²"],
    ["crk", "Картерийн хийн даралт", 15, 10, "eng", { rng: () => "+25 мм ус.б (хэвийн үед сөрөг)" }, "−15 мм ус.б"],
    ["cpt", "Хөргөлтийн системийн даралтын сорил, усны түвшин", 30, 20, "cool", { wlk: () => "түвшин 40 л дутуу, радиаторын секцээс дусал" }, "нягт, түвшин хэвийн"],
    ["thm", "Термостат: радиаторын өмнө ба хойно усны T", 25, 15, "cool", { thm: () => "радиатор руу урсгал алга (ΔT ≈ 0)", fan: () => "ΔT 3 °C — агаар дутуу", jal: () => "ΔT 4 °C — агаар дутуу" }, "ΔT 9 °C"],
    ["fan", "Хөргөлтийн сэнсний эргэлт, хөтлөгч", 20, 15, "fan", { fan: () => "350 эрг/мин (тушаал 1100)" }, "1100 эрг/мин"],
    ["jal", "Жалюзийн хөтлөгч (пневмо цилиндр)", 15, 10, "jal", { jal: () => "дээд жалюзи нээгдэхгүй" }, "бүгд нээгдэнэ"],
    ["oil", "Тосны даралт гар манометрээр, шүүлтүүрийн Δp", 15, 10, "oil", { opm: () => "2.1 кгс/см² (≥ 3.0), Δp 0.5", ofl: () => "2.6 кгс/см², Δp 2.2 (≤ 1.0)", brg: () => "2.3 кгс/см², Δp 0.5" },
      "4.2 кгс/см², Δp 0.5 (мэдрэгчээс өөр!)"],
    ["opu", "Тосны насосны бүтээмж (стенд)", 60, 40, "oil", { opm: () => "68 % (≥ 85 %)" }, "96 %"],
    ["brg", "Үндсэн холхивчийн завсар (картер нээх)", 120, 120, "oil", { brg: () => "0.32 мм (норм 0.12–0.22)" }, "0.16 мм"],
    ["meg", "Тусгаарлагч мегаомметрээр (хэсэглэн)", 40, 15, "ted", { gnd: (q) => `ТЭД-${q.ted} хэлхээ 0.02 МОм` }, "бүгд ≥ 5 МОм"],
    ["aux", "Туслах генераторын хүчдэл, тохируулагч", 20, 10, "bat", { chg: () => "62 В (норм 75 ± 1)" }, "75 В"],
    ["tdt", "ТЭД-ийн T ба хөргөх агаарын даралт", 15, 10, "ted", { tfn: () => "ТЭД 165 °C, агаар 20 мм ус.б (≥ 120)" }, "110 °C, 160 мм ус.б"],
    ["bpl", "Вагоны тоормосны шугамын нягтын сорил", 20, 10, "bp", { bpl: () => "1.0 кгс/см²/мин (≤ 0.2)" }, "0.1 кгс/см²/мин"],
    ["box", "Буксын T, тэнхлэгийг гараар эргүүлэх", 20, 10, "box", { hot: (q) => `${q.box}-р букс 92 °C (орчноос +70)`, stk: () => "букс хэвийн, дугуйн обод халуун" }, "орчноос +15 °C"],
    ["whl", "Дугуйн өнхрөх гадаргууг үзэж хэмжих", 15, 5, "wheel", { flt: (q) => `${q.ax}-р тэнхлэг ползун 2.1 мм (≤ 1)`, stk: () => "өнхрөх гадаргуу халж хөхөрсөн" }, "гэмтэлгүй"],
    ["brk", "Тоормос суллагдах эсэх (колодкийн завсар)", 15, 5, "brk", { stk: () => "суллахад колодка дугуйд шахагдсан хэвээр" }, "суллагдана, завсар 6 мм"],
  ],
};
const FLT_ALL = FLT.G.flatMap((g) => g[2]), FLT_GRP = Object.fromEntries(FLT.G.flatMap((g, i) => g[2].map((f) => [f, i])));
const fltAbn = (c, f) => !!FLT.C[c][5][f];
function fltGen(sd) { const r = rng(sd), gi = pickI(r, 5), list = FLT.G[gi][2], f = list[pickI(r, list.length)]; return { gi, f, q: { cyl: 1 + pickI(r, 16), ted: 1 + pickI(r, 6), box: 1 + pickI(r,
  8), ax: 1 + pickI(r, 4) } }; }
// хамгийн бага хугацаа/зардлын шалгалтын багц, жинхэнэ гэмтлийг бүлгийн бусдаас ялгах
function fltOpt(gi, f) {
  const cand = FLT.G[gi][2], rel = FLT.C.map((_, c) => c).filter((c) => cand.some((x) => fltAbn(c, x))); let bt = Infinity, bc = Infinity;
  for (let m = 1; m < 1 << rel.length; m++) { let t = 0, cc = 0; const sel = rel.filter((_, j) => m >> j & 1); sel.forEach((c) => { t += FLT.C[c][2]; cc += FLT.C[c][3]; });
    if (cand.every((x) => x === f || sel.some((c) => fltAbn(c, x) !== fltAbn(c, f)))) { bt = Math.min(bt, t); bc = Math.min(bc, cc); } }
  return { t: bt, c: bc };
}
// илчит тэрэгний секц (2ТЭ116 төрлийн, масштаб s дм/м) — хэсгүүд ба холбогдох цэгүүд
function locoModel(X, x0, s) {
  const g = new T.Group(); g.position.x = x0; X.g.add(g); const Lb = 17.2 * s, yb = 0.62, H = 2.3;
  const frame = X.box(18 * s, 0.2, 3.0 * s, "#1f2937", { r: 0.6, m: 0.3 }); frame.position.y = yb - 0.2; g.add(frame);
  const body = X.box(Lb, H - yb, 3.0 * s, "#166534", { r: 0.55, m: 0.15 }); body.position.y = yb; g.add(body);
  const stripe = X.box(Lb + 0.01, 0.12, 3.0 * s + 0.01, "#facc15", { r: 0.5 }); stripe.position.y = yb + 0.25; g.add(stripe);
  const roofM = X.box(Lb - 0.2, 0.08, 2.6 * s, "#14532d", { r: 0.6 }); roofM.position.y = H; g.add(roofM);
  const win = X.box(0.04, 0.32, 2.4 * s, "#0f172a", { r: 0.2, m: 0.5 }); win.position.set(-Lb / 2 - 0.01, H - 0.55, 0); g.add(win);
  for (const z of [-1, 1]) { const sw = X.box(0.5, 0.3, 0.02, "#0f172a", { r: 0.2, m: 0.5 }); sw.position.set(-Lb / 2 + 0.45, H - 0.55, z * (1.5 * s + 0.01)); g.add(sw); }
  const stack = X.cyl(0.11, 0.13, 0.28, "#111827", { m: 0.4 }); stack.position.set(1.0, H, 0); g.add(stack);
  const fans = [1.95, 2.95].map((fx) => { const ring = X.cyl(0.42, 0.42, 0.05, "#334155", { open: true, seg: 28 }); ring.position.set(fx, H + 0.02, 0); g.add(ring);
    const rot = new T.Group(); rot.position.set(fx, H + 0.05, 0); g.add(rot); for (let b = 0; b < 4; b++) { const bl = X.box(0.75, 0.015, 0.1, "#9ca3af", { m: 0.6 }); bl.position.y = 0;
      bl.rotation.y = b * Math.PI / 4; rot.add(bl); } return rot; });
  const slats = new T.Group(); slats.position.set(Lb / 2 - 1.2, 1.55, 1.5 * s + 0.02); g.add(slats); const sl = [];
  for (let i = 0; i < 6; i++) { const m = X.box(1.4, 0.1, 0.02, "#0f172a", { r: 0.5, m: 0.3 }); m.position.y = i * 0.12; slats.add(m); sl.push(m); }
  const bogies = [-1, 1].map((sd) => { const bg = new T.Group(); bg.position.x = sd * 8.6 / 2 * s; g.add(bg); const fr = X.box(4.6 * s, 0.18, 2.4 * s, "#27272a", { r: 0.6 }); fr.position.y = 0.2; bg.add(fr);
    for (const ax of [-1.85, 0, 1.85]) wheelset(X, bg, ax * s, 0.06 + 0.525 * s, 1.52 * s, 0.525 * s); return bg; });
  const tank = X.box(3.2, 0.42, 2.2 * s, "#374151", { r: 0.6 }); tank.position.y = 0.06; g.add(tank);
  return { g, stack: [x0 + 1.0, H + 0.3, 0], fans, sl, bogies, Lb, H, slats };
}
function gondolaModel(X, x0, s) {
  const g = new T.Group(); g.position.x = x0; X.g.add(g); const Lb = 13.0 * s, yb = 0.6, H = 3.48 * s + 0.06;
  const frame = X.box(13.9 * s, 0.14, 2.9 * s, "#1f2937", { r: 0.6 }); frame.position.y = yb - 0.12; g.add(frame);
  const body = X.box(Lb, H - yb, 3.13 * s, "#7c2d12", { r: 0.7 }); body.position.y = yb; g.add(body);
  const inn = X.box(Lb - 0.12, 0.02, 3.13 * s - 0.12, "#292524", { r: 0.9 }); inn.position.y = H + 0.001; g.add(inn);
  const ribs = imesh(X, boxG(0.05, H - yb, 3.13 * s + 0.04), X.mat("#57534e", { r: 0.7 }), 9, g); for (let i = 0; i < 9; i++) put(ribs, i, -Lb / 2 + 0.2 + i * (Lb - 0.4) / 8, yb, 0); U(ribs);
  const boxM = X.mat("#334155", { r: 0.6, m: 0.3 }), axles = [];
  const bogies = [-1, 1].map((sd) => { const bg = new T.Group(); bg.position.x = sd * 8.65 / 2 * s; g.add(bg); const fr = X.box(2.6 * s, 0.16, 2.3 * s, "#27272a", { r: 0.6 }); fr.position.y = 0.16; bg.add(fr);
    for (const ax of [-0.925, 0.925]) { wheelset(X, bg, ax * s, 0.06 + 0.4785 * s, 1.52 * s, 0.4785 * s); axles.push(x0 + sd * 8.65 / 2 * s + ax * s); } return bg; });
  const boxes = []; axles.forEach((ax) => { for (const z of [-1, 1]) { const b = new T.Mesh(boxG(0.16, 0.14, 0.12), boxM); b.position.set(ax, 0.06 + 0.4785 * s - 0.07, z * (1.52 * s / 2 + 0.17));
    X.g.add(b); boxes.push(b); } });
  return { g, axles, boxes, Lb, H, bogies };
}
M.flt = (X) => {
  const P = X.p, S5 = 0.45, LX = -3.75, WX = 4.0;
  let seed = 1, Q = fltGen(1), st = null, dirty = true;
  const fresh = () => ({ done: [], t: 0, c: 0, tries: [], fixed: false, sc: -1, first: "" });
  st = fresh();
  const cand = () => FLT.G[Q.gi][2];
  const consistent = (f) => st.done.every((c) => fltAbn(c, f) === fltAbn(c, Q.f)) && !st.tries.includes(f);
  const resTxt = (c) => { const fn = FLT.C[c][5][Q.f]; return st.fixed || !fn ? FLT.C[c][6] : fn(Q.q); };

  /* ---- 3D: зам, илчит тэрэгний секц, вагон, бортын дэлгэц, гэмтлийн мод, тэмдэглэгээ ---- */
  for (const z of [-0.342, 0.342]) X.add(X.box(16.2, 0.06, 0.06, "#a1a1aa", { m: 0.8, r: 0.35 }), 0, 0, z);
  const ties = imesh(X, boxG(0.12, 0.03, 1.1), X.mat("#57534e", { r: 0.9 }), 40); for (let i = 0; i < 40; i++) put(ties, i, -7.9 + i * 0.405, -0.02, 0); U(ties);
  X.add(X.box(16.4, 0.02, 1.6, "#8b857a", { r: 0.95 }), 0, -0.03, 0);
  const lo = locoModel(X, LX, S5), wg = gondolaModel(X, WX, S5);
  X.tag(lo.g, "Дизель илчит тэрэг (2ТЭ116 төрлийн нэг секц, масштаб 1:22)"); X.tag(wg.g, "Хагас вагон 12-132 төрлийн, тэрэг 18-100");
  X.add(X.box(0.62, 0.1, 0.12, "#111827", { m: 0.5 }), 0.585, 0.45, 0);
  const bort = stand(X, 6.9, 2.7, 2.65, { px: 1024, bg: "#06140f" }); X.add(bort.g, -4.0, 0, -2.3); X.tag(bort.scr.mesh, "Бортын оношилгооны дэлгэц — мэдрэгчийн заалт");
  const tree = stand(X, 7.1, 2.7, 2.65, { px: 1024, bg: "#0b1220" }); X.add(tree.g, 3.9, 0, -2.3); X.tag(tree.scr.mesh, "Гэмтлийн мод: гомдол → боломжит шалтгаан (OR)");
  const mk = new T.Group(); X.g.add(mk);
  const ring = new T.Mesh(new T.TorusGeometry(0.28, 0.035, 8, 32), own(X, "#facc15", { e: "#facc15", ei: 1.2 })); ring.rotation.x = Math.PI / 2; mk.add(ring);
  const arw = new T.Mesh(new T.ConeGeometry(0.12, 0.3, 14), own(X, "#facc15", { e: "#f59e0b", ei: 1 })); arw.rotation.x = Math.PI; arw.position.y = 0.55; mk.add(arw); mk.visible = false;
  const AN = { eng: [LX - 0.4, 1.5, 0.75], tc: [LX + 1.0, 2.65, 0], fuel: [LX, 0.35, 0.65], cool: [LX + 3.0, 1.4, 0.75], fan: [LX + 2.45, 2.55, 0], jal: [LX + 2.7, 1.85, 0.75], oil: [LX - 0.6, 0.85, 0.72],
    ted: [LX - 1.94, 0.4, 0.62], bat: [LX - 3.0, 0.5, 0.62], bp: [WX + 3.25, 0.75, 0.35], brk: [WX, 0.45, 0.55] };
  const anc = (k) => k === "box" ? [wg.boxes[(Q.q.box - 1) % 8].position.x, 0.35, 0.55] : k === "wheel" ? [wg.axles[(Q.q.ax - 1) % 4], 0.35, 0.55] : AN[k] || AN.eng;
  const hotM = own(X, "#7f1d1d", { e: "#ef4444", ei: 0, r: 0.5 }), rimM = own(X, "#3f3f46", { e: "#f97316", ei: 0, r: 0.4, m: 0.6 });
  const rims = wg.axles.map((ax) => { const r = new T.Mesh(new T.TorusGeometry(0.2, 0.025, 6, 24), rimM); r.position.set(ax, 0.06 + 0.4785 * S5, 0.36); X.g.add(r); return r; });
  const gndL = new T.Mesh(new T.SphereGeometry(0.09, 12, 8), own(X, "#7f1d1d", { e: "#ef4444", ei: 0 })); gndL.position.set(LX - 3.4, 2.0, 0.72); X.g.add(gndL); X.tag(gndL, "Газардлагын релений дохио");
  const smoke = puffs(X, isLow() ? 40 : 110, { seed: 3, scale: 640 }), drip = puffs(X, isLow() ? 16 : 40, { c: "#60a5fa", seed: 4, scale: 380 });
  let fanA = 0, slA = 0;

  function check() {
    const c = +P.chk; if (st.fixed) return X.note("Гэмтэл засагдсан — «Дүгнэлт»-ийг үз");
    if (st.done.includes(c)) return X.note("Энэ шалгалтыг аль хэдийн хийсэн — хүснэгтээс үз", true);
    if (st.done.length >= 20) return; const C = FLT.C[c]; st.done.push(c); st.t += C[2]; st.c += C[3]; if (!st.first) st.first = C[0];
    const abn = fltAbn(c, Q.f); X.row([C[1], resTxt(c), abn ? "хэвийн бус" : "хэвийн", C[2], C[3]]); X.step(abn ? 2 : 1); dirty = true; ui();
    const left = cand().filter(consistent); if (left.length === 1) X.note(`Үлдсэн цорын ганц шалтгаан: ${FLT.F[left[0]][0]}`);
  }
  function repair() {
    const f = P.cause; if (st.fixed) return X.note("Гэмтэл аль хэдийн засагдсан");
    if (!FLT.F[f]) return X.note("Засах шалтгаанаа сонго", true);
    if (st.tries.length >= 20) return; const F0 = FLT.F[f]; st.t += F0[4]; st.c += F0[5];
    if (f === Q.f) { st.tries.push(f); st.fixed = true; X.row([`Засвар: ${F0[0]}`, "шинж тэмдэг арилсан", "✓ зөв", F0[4], F0[5]]); X.note("Засвар амжилттай — шинж тэмдэг арилсан"); X.step(4); score(); }
    else { st.tries.push(f); X.row([`Засвар: ${F0[0]}`, "шинж тэмдэг хэвээр", "✗ буруу засвар", F0[4], F0[5]]); X.note("Шинж тэмдэг арилсангүй — засварын зардал дэмий гарлаа", true); X.step(3); }
    dirty = true; ui();
  }
  function score() {
    const o = fltOpt(Q.gi, Q.f), opT = o.t + FLT.F[Q.f][4], opC = o.c + FLT.F[Q.f][5], n = st.tries.length, nOwn = st.done.filter((c) => cand().some((x) => fltAbn(c, x))).length,
      i1 = FLT.C.findIndex((C) => C[0] === st.first);
    const sF = st.fixed ? (n <= 1 ? 40 : n === 2 ? 25 : 10) : 0, sT = st.t <= 1.25 * opT ? 25 : st.t <= 2 * opT ? 15 : 5, sC = st.c <= 1.3 * opC ? 15 : st.c <= 2 * opC ? 8 : 3;
    const firstOk = i1 >= 0 && cand().some((x) => fltAbn(i1, x)), focus = st.done.length > 0 && nOwn === st.done.length;
    const sc = sF + (st.fixed ? sT + sC : 0) + (firstOk ? 10 : 0) + (focus ? 10 : 0); st.sc = sc; X.step(5); dirty = true;
    const ck = (b) => b ? "✓" : "✗", F0 = FLT.F[Q.f];
    X.result(`<b>Гэмтлийн оношилгоо — ${sc}/100</b><br>${ck(st.fixed)} Жинхэнэ шалтгаан: <b>${esc(F0[0])}</b> (S ${F0[1]}, O ${F0[2]}, D ${F0[3]}, RPN ${F0[1] * F0[2] * F0[3]}); засварын оролдлого ${n} (${sF}/40)<br>` +
      `${ck(sT === 25)} Хугацаа ${grp(st.t)} мин (шалгалт ${st.done.length}); оновчтой ≈ ${grp(opT)} мин (шалгалт ${grp(o.t)} + засвар ${grp(F0[4])}) (${st.fixed ? sT : 0}/25)<br>` +
      `${ck(sC === 15)} Зардал ${grp(st.c)} мянган ₮; оновчтой ≈ ${grp(opC)} (${st.fixed ? sC : 0}/15) · ${ck(firstOk)} эхний шалгалт гомдолд ` +
        `хамааралтай (${firstOk ? 10 : 0}/10) · ${ck(focus)} гомдолд хамааралгүй шалгалтгүй (${focus ? 10 : 0}/10)<br>` +
      `Зөвлөмж: эхлээд RPN өндөр ба хямд, ялгах чадвартай шалгалт; нэг шалгалт хэд хэдэн шалтгааныг зэрэг үгүйсгэвэл илүү.`);
  }
  function ui() {
    const box = X.ui(`<div class="lab-theory"><b>FMEA — «${esc(FLT.G[Q.gi][1])}»</b><table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr><th style="text-align:left">Гэмтлийн ` +
      `хэлбэр</th><th>S</th><th>O</th><th>D</th><th>RPN</th><th>Төлөв</th></tr></thead><tbody>` +
      cand().slice().sort((a, b) => FLT.F[b][1] * FLT.F[b][2] * FLT.F[b][3] - FLT.F[a][1] * FLT.F[a][2] * FLT.F[a][3]).map((f) => { const F0 = FLT.F[f], ok = consistent(f), fx = st.fixed && f === Q.f;
        const td = (v) => `<td style="text-align:center">${v}</td>`;
        return `<tr><td>${esc(F0[0])}</td>${td(F0[1])}${td(F0[2])}${td(F0[3])}${td(`<b>${F0[1] * F0[2] * F0[3]}</b>`)}${td(fx ? "✓ засагдсан" : ok ? "? боломжтой" : "✗ үгүйсгэв")}</tr>`; }).join("") +
      `</tbody></table><small>S — ноцтой байдал, O — тохиолдох давтамж, D — илрүүлэхэд хэцүү (1–10, сургалтын); RPN = S×O×D.</small></div>`);
    return box;
  }
  const sensors = () => {
    const f = st.fixed ? "" : Q.f, g = st.fixed ? -1 : Q.gi;
    return [["Чадал", g === 0 ? ({ tc: 70, inj: 88, cac: 85, ffl: 75, rng: 90 })[f] : g === 1 ? 55 : g === 3 && f !== "chg" ? 40 : 100, "%", (v) => v >= 95],
      ["Усны T", g === 1 ? ({ wlk: 98, thm: 97, fan: 98, jal: 96 })[f] : 82, "°C", (v) => v <= 88], ["Тосны даралт", g === 2 ? ({ opm: 2.1, ofl: 2.6, brg: 2.3, sen: 1.1 })[f] : 4.2, "кгс/см²", (v) => v >= 3],
      ["Тосны T", f === "opm" || f === "brg" ? 86 : 74, "°C", (v) => v <= 80], ["Цэнэглэх агаар", f === "tc" ? 0.9 : f === "cac" ? 1.7 : f === "ffl" ? 1.3 : 1.75, "кгс/см²", (v) => v >= 1.6],
      ["Яндангийн T (дундаж)", f === "tc" ? 495 : f === "cac" ? 470 : f === "ffl" ? 360 : 415, "°C", (v) => v <= 450 && v >= 380], ["Аккумулятор", f === "chg" ? 62 : 75, "В", (v) => v >= 72],
      ["ТЭД-ийн T", f === "tfn" ? 165 : 110, "°C", (v) => v <= 140], ["Газардлагын реле", f === "gnd" ? 1 : 0, "", (v) => !v], ["Шугамын бууралт", f === "bpl" ? 1.0 : 0.1, "кгс/см²/мин", (v) => v <= 0.2],
      ["Буксын T (илрүүлэгч)", f === "hot" ? 92 : f === "stk" ? 48 : 22, "°C", (v) => v <= 60], ["Дугуйн цохилт", f === "flt" ? 320 : 140, "кН", (v) => v <= 250]];
  };
  function drawBort() {
    bort.scr.set((c, W, H) => {
      txt(c, "Бортын оношилгоо · хяналтын төв", 22, 30, { f: F(28, 800), c: "#86efac" }); txt(c, st.fixed ? "ХЭВИЙН" : "ДОХИО", W - 22, 30, { f: F(28, 800), c: st.fixed ? "#86efac" : "#f87171", a: "right" });
      c.font = F(22, 700); txt(c, fit(c, "Гомдол: " + FLT.G[Q.gi][1], W - 44), 22, 68, { f: F(22, 700), c: "#fde68a" });
      sensors().forEach(([n, v, u, ok], i) => { const x = 22 + (i % 4) * ((W - 44) / 4), y = 96 + Math.floor(i / 4) * 98, w = (W - 44) / 4 - 12, good = ok(v);
        rr(c, x, y, w, 86, 10); c.fillStyle = good ? "#0f2a1d" : "#3b0d0d"; c.fill(); c.strokeStyle = good ? "#166534" : "#dc2626"; c.lineWidth = 2; c.stroke();
        c.font = F(18, 700); txt(c, fit(c, n, w - 20), x + 10, y + 22, { f: F(18, 700), c: "#a7f3d0" }); txt(c, n === "Газардлагын реле" ? (v ? "АЖИЛЛАСАН" : "хэвийн") : `${v} ${u}`, x + 10, y + 60,
          { f: FM(u.length > 6 ? 21 : 26), c: good ? "#f0fdf4" : "#fecaca" }); });
    });
  }
  function drawTree() {
    tree.scr.set((c, W, H) => {
      const list = cand(), n = list.length, top = FLT.G[Q.gi][1];
      rr(c, W / 2 - 330, 10, 660, 54, 12); c.fillStyle = "#1e3a8a"; c.fill(); c.font = F(23, 800); txt(c, fit(c, top, 630), W / 2, 38, { f: F(23, 800), c: "#f8fafc", a: "center" });
      c.beginPath(); c.moveTo(W / 2 - 34, 122); c.quadraticCurveTo(W / 2, 66, W / 2 + 34, 122); c.quadraticCurveTo(W / 2, 102, W / 2 - 34, 122); c.fillStyle = "#475569"; c.fill(); txt(c, "OR", W / 2,
        106, { f: F(17, 800), c: "#e2e8f0", a: "center" });
      line2(c, [[W / 2, 64], [W / 2, 82]], "#94a3b8", 3);
      const bw = (W - 40) / n - 14;
      list.forEach((f, i) => { const x = 20 + i * (bw + 14), y = 150, F0 = FLT.F[f], ok = consistent(f), fx = st.fixed && f === Q.f, rpn = F0[1] * F0[2] * F0[3];
        line2(c, [[W / 2, 122], [x + bw / 2, y]], "#64748b", 2);
        const sup = st.done.some((cc) => fltAbn(cc, f) && fltAbn(cc, Q.f));
        rr(c, x, y, bw, 178, 12); c.fillStyle = fx ? "#14532d" : !ok ? "#1f2937" : sup ? "#78350f" : "#1e293b"; c.fill();
          c.strokeStyle = fx ? "#4ade80" : !ok ? "#374151" : sup ? "#f59e0b" : "#64748b"; c.lineWidth = 3; c.stroke();
        c.font = F(19, 700); const words = F0[0].split(" "), lines = []; let cur = "";
        for (const w of words) { const t = cur ? cur + " " + w : w; if (c.measureText(t).width > bw - 20 && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur);
        lines.slice(0, 4).forEach((l, k) => txt(c, l, x + bw / 2, y + 24 + k * 23, { f: F(19, 700), c: !ok ? "#64748b" : "#f1f5f9", a: "center" }));
        txt(c, `RPN ${rpn}`, x + bw / 2, y + 124, { f: F(20, 800), c: !ok ? "#475569" : "#93c5fd", a: "center" });
        txt(c, fx ? "✓ баталгаажсан" : !ok ? "✗ үгүйсгэв" : sup ? "! сэжигтэй" : "? шалгаагүй", x + bw / 2, y + 156, { f: F(19, 800), c: fx ? "#86efac" : !ok ? "#6b7280" : sup ? "#fbbf24" : "#cbd5e1", a: "center" }); });
      txt(c, `Шалгалт ${st.done.length} · ${grp(st.t)} мин · ${grp(st.c)} мянган ₮ · засварын оролдлого ${st.tries.length}`, W / 2, H - 22, { f: F(21, 700), c: "#cbd5e1", a: "center" });
    });
  }
  const g8 = gate(8), g20 = gate(14);
  const I = {
    title: "Гэмтлийн симулятор: шинж тэмдгээс шалтгаан хүртэл — гэмтлийн мод, FMEA",
    goal: "Илчит тэрэг ба вагоны <b>шинж тэмдгээс</b> (бортын дэлгэц, утааны өнгө, ус дусал, халалт, дохио) эхлэн <b>шалгалтуудыг</b> (цаг, зардалтай) зөв дарааллаар хийж <b>гэмтлийн модны</b> " +
      "боломжит шалтгаануудыг үгүйсгэж, жинхэнэ шалтгааныг тогтоох, засвар сонгох; <b>FMEA</b>-ийн эрсдэлийн тоогоор (RPN = S×O×D) шалгалтын эрэмбийг төлөвлөх. Оновчтой оношилгоо = хамгийн бага " +
      "хугацаа, зардал, нэг удаагийн зөв засвар.",
    kit: ["Бортын оношилгооны систем (мэдрэгчийн заалт, дохио)", "Гар манометр, термопар, хэт улаан туяаны термометр", "Мегаомметр, мультиметр", "Цацагчийн стенд, тосны насосны стенд",
      "Холхивчийн завсар хэмжих хавтгай утас, завсар хэмжигч", "Тоормосны шугамын манометр, дугуйн хэмжигч", "Гэмтлийн мод, FMEA-ийн хүснэгт (S, O, D — сургалтын)"],
    theory: "<p><b>Гэмтлийн мод (FTA):</b> дээд үйл явдал (гомдол) ← OR хаалга ← боломжит шалтгаанууд. Шалгалт бүр хэвийн/хэвийн бус үр дүн өгнө; шалтгаан f нь бүх хийсэн шалгалтын хүлээгдэх үр дүнтэй " +
      "нийцэхгүй бол <b>үгүйсгэгдэнэ</b>. Ялгах чадвартай (хэд хэдэн шалтгааныг нэг дор ялгах) хямд шалгалтаас эхлэх нь хугацааг багасгана. Жишээ: тосны даралт бага — гар манометр хэвийн заавал " +
      "мэдрэгчийн гэмтэл (хуурамч дохио); шүүлтүүрийн Δp их — шүүлтүүр; бүтээмж бага — насос.</p>" +
      "<p><b>FMEA:</b> гэмтлийн хэлбэр бүрд S — үр дагаврын ноцтой байдал, O — тохиолдох давтамж, D — илрүүлэхэд хэцүү байдал (1–10); <b>RPN = S × O × D</b> — анхаарах эрэмбэ, урьдчилан сэргийлэх арга " +
        "хэмжээний тэргүүлэх чиглэл. D-г бууруулах (илүү сайн хяналт, мэдрэгч) нь RPN-ийг бууруулна. Утааны өнгө: хар — түлш их/агаар дутуу (турбо, цацагч), хөх саарал — тос шатаж буй (цагираг), " +
        "цагаан — ус/уур. Бүх тоо — сургалтын.</p>",
    safety: "Дизель ажиллаж байхад эргэлдэх хэсэг (сэнс, турбо, гол)-д ойртохгүй; турбо роторыг зөвхөн дизель зогсож, хөрсний дараа гараар эргүүлнэ. Хөргөлтийн систем халуун үед тагийг нээхгүй — уур, " +
      "буцалсан ус. Цахилгаан хэлхээнд ажиллахаас өмнө хүчдэл тасалж, газардуулна. Вагоны доор ажиллахад галт тэрэгний хөдөлгөөнийг хааж, хамгаалах дохио тавина.",
    steps: ["Гомдол, бортын дэлгэц ба 3D шинж тэмдгийг (утаа, ус, сэнс, жалюзи, халалт) ажигла", "FMEA-ийн RPN ба гэмтлийн модоор эхний шалгалтаа сонгож хий",
      "Үр дүнгээр боломжит шалтгааныг үгүйсгэж, ялгах дараагийн шалгалтыг сонго", "Цорын ганц шалтгаан үлдсэн үед засвар сонгож хий (буруу засвар — зардал)",
      "Засвар амжилттай — шинж тэмдэг арилсныг шалга", "«Дүгнэлт» — хугацаа, зардлыг оновчтойтой харьцуул"],
    params: [
      { k: "chk", n: "Шалгалт (мин · мянган ₮)", opts: FLT.C.map((C, i) => [i, `${C[1]} (${C[2]} мин · ${C[3]})`]), v: 0 },
      { k: "cause", n: "Засах шалтгаан", opts: [["-", "— сонгоогүй"]].concat(FLT_ALL.map((f) => [f, FLT.F[f][0]])), v: "-" },
    ],
    actions: [{ k: "chk", n: "Шалгалт хийх", icon: "search", pri: true }, { k: "fix", n: "Засвар хийх", icon: "tag" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: null,
    cols: ["Шалгалт / засвар", "Үр дүн", "Дүгнэлт", "Хугацаа, мин", "Зардал, мянган ₮"],
    view: { pos: [0, 6.4, 20.5], target: [0, 2.4, -0.6] },
    reset() { seed = newSeed(); Q = fltGen(seed); st = fresh(); X.clearRows(); X.result(null); smoke.clear(); drip.clear(); ui(); dirty = true; },
    onParam(k) { if (k === "chk") { const C = FLT.C[+P.chk]; if (C) { const a = anc(C[4]); mk.position.set(a[0], a[1], a[2]); mk.visible = true; } } dirty = true; },
    onAction(k) { if (k === "chk") check(); else if (k === "fix") repair(); else if (k === "res") { if (st.fixed) score(); else { score(); X.note("Гэмтэл засагдаагүй — оношилгоогоо үргэлжлүүл", true); } } },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); const f = st.fixed ? "" : Q.f;
      fanA += dt * (f === "fan" ? 1.2 : 14); lo.fans.forEach((r, i) => (r.rotation.y = fanA * (i ? 1 : 1.07)));
      const open = f === "jal" ? 0 : 1; slA += (open - slA) * Math.min(1, dt * 3); lo.sl.forEach((m) => (m.rotation.x = -slA * 0.9));
      mk.rotation.y += dt * 2; arw.position.y = 0.55 + Math.sin(t * 4) * 0.08;
      if (g20(dt)) {
        const sm = f === "tc" ? ["#111111", 3, 1.2] : f === "inj" ? ["#1f1f1f", Math.sin(t * 2.5) > 0.3 ? 3 : 0, 1] : f === "cac" ? ["#3f3f46", 2, 1] : f === "rng" ? ["#7c8aa5", 2, 1] : ["#d4d4d8", 1, 0.6];
        const c3 = hex3(sm[0]); for (let i = 0; i < sm[1]; i++) smoke.emit(lo.stack[0], lo.stack[1], lo.stack[2], 0.6, 1.4, 0, sm[2], c3);
        if (f === "wlk") { drip.emit(LX + 3.0, 0.62, 0.3, 0, -1.2, 0, 0.6); smoke.emit(LX + 3.0, 2.4, 0.5, 0, 1, 0.2, 0.8, hex3("#f8fafc")); }
        if (f === "bpl") drip.emit(WX + 3.25, 0.7, 0.3, 0.6, 0.2, 0.5, 0.7, hex3("#e2e8f0"));
        if (f === "hot") smoke.emit(anc("box")[0], 0.45, 0.6, 0, 0.8, 0.2, 0.5, hex3("#a8a29e"));
      }
      smoke.upd(dt, 1.4, 0.35); drip.upd(dt, 0.3, 1.4);
      hotM.emissiveIntensity = f === "hot" ? 1.2 + 0.4 * Math.sin(t * 5) : 0; rimM.emissiveIntensity = f === "stk" ? 0.9 + 0.3 * Math.sin(t * 3) : 0;
        gndL.material.emissiveIntensity = f === "gnd" ? (Math.sin(t * 6) > 0 ? 1.6 : 0.2) : 0;
      wg.boxes.forEach((b, i) => { const want = f === "hot" && i === (Q.q.box - 1) % 8 ? hotM : null; if (want && b.material !== hotM) { b.userData.m0 = b.userData.m0 || b.material;
        b.material = hotM; } else if (!want && b.userData.m0) { b.material = b.userData.m0; } });
      rims.forEach((r, i) => (r.visible = f === "stk" && i < 2));
      if (g8(dt) && dirty) { dirty = false; drawBort(); drawTree(); }
    },
    read() {
      const left = cand().filter(consistent).length;
      return [["Гомдол", FLT.G[Q.gi][1]], ["Шинж тэмдэг", st.fixed ? "арилсан" : FLT.F[Q.f][6]], ["Боломжит шалтгаан", `${left} / ${cand().length}`], ["Шалгалт", String(st.done.length)],
        ["Зарцуулсан хугацаа", grp(st.t), "мин"],
        ["Зардал", grp(st.c), "мянган ₮"], ["Засварын оролдлого", String(st.tries.length)], ["Төлөв", st.fixed ? "засагдсан" : "оношилж байна"], ["Оноо", st.sc >= 0 ? `${st.sc}/100` : "—"]];
    },
    busy: () => false,
    snap: () => ({ sd: seed, d: st.done.slice(), t: st.t, c: st.c, tr: st.tries.slice(), fx: st.fixed, sc: st.sc, f1: st.first }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = seedOf(s.sd); Q = fltGen(seed); st = fresh();
      st.done = Array.isArray(s.d) ? [...new Set(s.d.map((v) => num(v, 0, FLT.C.length - 1, 0) | 0))].slice(0, 20) : []; st.t = num(s.t, 0, 1e6, 0); st.c = num(s.c, 0, 1e8, 0);
      st.tries = strs(s.tr, 20, /^[a-z]{2,4}$/).filter((f) => FLT.F[f]); st.fixed = s.fx === true && st.tries.includes(Q.f); st.sc = num(s.sc, -1, 100, -1) | 0;
      st.first = typeof s.f1 === "string" && FLT.C.some((C) => C[0] === s.f1) ? s.f1 : ""; ui(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= ctr — техникийн хяналтын төв: паркийн өгөгдөл, дохиоллын босго, ROC, салгах шийдвэр ======================= */
const CTR = {
  NW: 48, NL: 10, TY: ["Хагас вагон", "Битүү вагон", "Цистерн", "Тавцант"], DT: ["hot", "flat", "crack", "brake"],
  DN: { hot: "Буксын халалт", flat: "Ползун", crack: "Хажуугийн рамын ан цав", brake: "Тоормосны гэмтэл", loco: "Депогийн засвар шаардлагатай" },
  FN: { hot: 40, flat: 12, crack: 30, brake: 8, loco: 20 }, FPW: 1.5, FPL: 3, // сая ₮ — алдсан дохионы хүлээгдэх зардал, хуурамч салгалтын зардал (сургалтын)
  PTO: { hot: 0.4, flat: 0.5, crack: 0.75, brake: 0.75 }, PTOF: 0.03, PH: 0.015, PF: 0.02, NH: 2400,
  WZ: [-2.5, -1.7, -0.9, -0.1, 0.7, 1.5], LZ: 2.3, OZ: 3.1,
};
function ctrGen(sd) {
  const r = rng(sd), W = [], nDef = 4 + pickI(r, 3), defs = new Set(); while (defs.size < nDef) defs.add(pickI(r, CTR.NW));
  const hbdOk = () => { let m = 0; for (let k = 0; k < 8; k++) m = Math.max(m, 14 + 5 * r.g()); if (r() < 0.06) m = 30 + r() * 18; return Math.max(0, m); };
  const wildOk = () => Math.max(80, 150 + 30 * r.g() + (r() < 0.05 ? 70 + r() * 60 : 0));
  for (let i = 0; i < CTR.NW; i++) {
    const def = defs.has(i) ? CTR.DT[pickI(r, 4)] : ""; let dT = hbdOk();
    if (def === "hot") dT = Math.max(dT, 52 + 15 * r.g()); if (def === "brake" && r() < 0.5) dT = Math.max(dT, 30 + r() * 14);
    const kn = def === "flat" ? Math.max(170, 320 + 70 * r.g()) : wildOk(), pto = def ? r() < CTR.PTO[def] : r() < CTR.PTOF;
    W.push({ no: `${5 + pickI(r, 2)}${String(pickI(r, 9999999)).padStart(7, "0")}`, ty: pickI(r, 4), ld: r() < 0.6, def, dT: +Math.max(0, dT).toFixed(1), kn: Math.round(kn), pto });
  }
  const Lc = [], bads = new Set(), nb = 1 + pickI(r, 2); while (bads.size < nb) bads.add(pickI(r, CTR.NL));
  for (let j = 0; j < CTR.NL; j++) { const bad = bads.has(j); Lc.push({ no: `2ТЭ116-${String(1100 + j * 53 + pickI(r, 40))}`, bad, hi: Math.round(clamp(bad ? 55 + 12 * r.g() : 84 + 7 * r.g(), 10,
    99)), codes: bad ? 3 + pickI(r, 6) : pickI(r, 3) }); }
  const hH = [], hW = [];
  for (let k = 0; k < CTR.NH; k++) { const a = r() < CTR.PH; hH.push([a ? Math.max(15, 52 + 15 * r.g()) : hbdOk(), a]); const b = r() < CTR.PF; hW.push([b ? Math.max(170, 320 + 70 * r.g()) : wildOk(), b]); }
  const roc = (h, lo, hi, s) => { const Pn = h.filter((x) => x[1]).length, Nn = h.length - Pn, out = []; for (let t = hi; t >= lo - 1e-9; t -= s) { let tp = 0, fp = 0; for (const [v,
    l] of h) if (v >= t) l ? tp++ : fp++; out.push([t, tp / Math.max(1, Pn), fp / Math.max(1, Nn)]); } return { pts: out, p: Pn / h.length, Pn, Nn }; };
  return { W, Lc, rH: roc(hH, 10, 100, 1), rW: roc(hW, 100, 600, 5) };
}
M.ctr = (X) => {
  const P = X.p, NI = CTR.NW + CTR.NL;
  let seed = 1, D = ctrGen(1), st = null, dirty = true;
  const fresh = () => ({ out: new Set(), seen: new Set(), reg: 0, sc: -1, done: false });
  st = fresh();
  const al = (i) => { if (i >= CTR.NW) return D.Lc[i - CTR.NW].hi <= +P.thL ? ["индекс"] : []; const w = D.W[i], a = []; if (w.dT >= +P.thT) a.push("ΔT"); if (w.kn >= +P.thF) a.push("кН");
    if (w.pto) a.push("ПТО"); return a; };
  const risk = (i) => i >= CTR.NW ? (100 - D.Lc[i - CTR.NW].hi) / Math.max(1, 100 - +P.thL) : Math.max(D.W[i].dT / +P.thT, D.W[i].kn / +P.thF, D.W[i].pto ? 1.0 : 0);
  const opAt = (R, th) => { let b = R.pts[0]; for (const q of R.pts) if (Math.abs(q[0] - th) < Math.abs(b[0] - th)) b = q; return b; };
  const ecost = (R, q, fnC, fpC) => 1000 * (R.p * (1 - q[1]) * fnC + (1 - R.p) * q[2] * fpC);
  const best = (R, fnC, fpC) => { let b = null; for (const q of R.pts) { const e = ecost(R, q, fnC, fpC); if (!b || e < b.e) b = { t: q[0], e, q }; } return b; };
  const sel = () => clamp((+P.sel | 0) - 1, 0, NI - 1);
  const name = (i) => i >= CTR.NW ? D.Lc[i - CTR.NW].no : `№ ${D.W[i].no}`;
  const info = (i) => { if (i >= CTR.NW) { const l = D.Lc[i - CTR.NW]; return `${l.no}: индекс ${l.hi}, код ${l.codes}`; } const w = D.W[i];
    return `#${i + 1} ${w.no}: ΔT ${nf(w.dT, 0)} °C, ${w.kn} кН${w.pto ? ", ПТО" : ""}`; };

  /* ---- 3D: өртөөний парк (6 вагоны зам, илчит тэрэгний зам, салгах зам), гол зам дахь илрүүлэгчид, хяналтын самбар ---- */
  const lines = CTR.WZ.concat([CTR.LZ, CTR.OZ]);
  lines.forEach((z, k) => { X.add(X.box(16.2, 0.03, 0.42, k === 7 ? "#a8a29e" : "#8b857a", { r: 0.95 }), 0, 0, z); for (const s of [-1, 1]) X.add(X.box(16.2, 0.05, 0.035, "#a1a1aa", { m: 0.8,
    r: 0.35 }), 0, 0.03, z + s * 0.12); });
  X.add(X.box(16.2, 0.03, 0.42, "#8b857a", { r: 0.95 }), 0, 0, -3.35); for (const s of [-1, 1]) X.add(X.box(16.2, 0.05, 0.035, "#a1a1aa", { m: 0.8 }), 0, 0.03, -3.35 + s * 0.12);
  const lab = (t, x, z, w = 2.2) => { const m = X.text(t, { w, size: 40, color: "#0f172a", bg: "#f8fafc" }); m.rotation.x = -Math.PI / 2; X.add(m, x, 0.04, z); m.rotation.x = -Math.PI / 2; return m; };
  lab("Илчит тэрэгний зам", -6.6, CTR.LZ + 0.42); lab("Салгах (засварын) зам", -6.4, CTR.OZ + 0.4, 2.5);
  const hbd = X.rbox(0.6, 0.9, 0.5, 0.05, "#1e3a8a", { r: 0.5 }); X.add(hbd, -6.6, 0, -2.95); X.tag(hbd, "Буксын халалт илрүүлэгч (замын дагуух хэт улаан туяа): букс бүрийн ΔT орчноос");
  for (const s of [-1, 1]) X.add(X.box(0.2, 0.14, 0.12, "#facc15", { r: 0.4 }), -6.0, 0.03, -3.35 + s * 0.26);
  const wild = X.box(1.4, 0.07, 0.3, "#2563eb", { r: 0.4, m: 0.3 }); X.add(wild, 6.3, 0.02, -3.35); X.tag(wild, "Дугуйн цохилтын ачааллын мэдрэгч (тензо хэмжүүртэй зам төмөр): дугуй бүрийн динамик ачаалал, кН");
  const t1 = X.text("Буксын халалт илрүүлэгч", { w: 2.0, size: 40, color: "#f8fafc", bg: "#1e3a8a" }); X.add(t1, -6.6, 1.15, -2.95);
  const t2 = X.text("Цохилтын мэдрэгч", { w: 1.6, size: 40, color: "#f8fafc", bg: "#1d4ed8" }); X.add(t2, 6.3, 0.45, -3.1);
  const dash = stand(X, 8.6, 3.4, 1.25, { px: 1024, bg: "#0b1220" }); X.add(dash.g, 0, 0, -3.6); X.tag(dash.scr.mesh, "Техникийн хяналтын төвийн самбар — дарж томруулна");
  const wb = imesh(X, boxG(1.7, 0.42, 0.44), own(X, "#ffffff", { r: 0.6, m: 0.15 }), CTR.NW, null, "#64748b"), wbg = imesh(X, boxG(0.32, 0.1, 0.34), X.mat("#1f2937", { r: 0.6 }), CTR.NW * 2);
  const lb = imesh(X, boxG(1.35, 0.5, 0.42), own(X, "#ffffff", { r: 0.5, m: 0.2 }), CTR.NL, null, "#15803d"), lcab = imesh(X, boxG(0.3, 0.18, 0.44), X.mat("#0f172a", { r: 0.3, m: 0.4 }), CTR.NL);
  X.tag(wb, "Вагон: саарал — хэвийн, шар — дохиотой, улаан — салгасан (засварын замд)"); X.tag(lb, "Илчит тэрэг: ногоон — хэвийн, шар — бортын индекс босгоос доош, ягаан — депод үлдээсэн");
  const mk = new T.Group(); X.g.add(mk); const ring = new T.Mesh(new T.TorusGeometry(0.5, 0.04, 8, 32), own(X, "#facc15", { e: "#facc15", ei: 1.3 })); ring.rotation.x = Math.PI / 2; mk.add(ring);
  const pin = new T.Mesh(new T.ConeGeometry(0.12, 0.32, 12), own(X, "#facc15", { e: "#f59e0b", ei: 1 })); pin.rotation.x = Math.PI; pin.position.y = 0.95; mk.add(pin);
  const selL = X.label("", [0, 1.4, 0]);
  const cG = X.col("#64748b"), cA = X.col("#f59e0b"), cR = X.col("#dc2626"), cL = X.col("#15803d"), cH = X.col("#7c3aed");
  const pos = (i) => { if (i >= CTR.NW) { const j = i - CTR.NW; return [-6.9 + j * 1.52, CTR.LZ]; } if (st.out.has(i)) { const k = [...st.out].filter((q) => q < CTR.NW).sort((a,
    b) => a - b).indexOf(i); return [-6.9 + (k % 8) * 1.9, CTR.OZ + Math.floor(k / 8) * 0.0]; } return [-6.65 + (i % 8) * 1.9, CTR.WZ[Math.floor(i / 8)]]; };
  function place() {
    for (let i = 0; i < CTR.NW; i++) { const [x, z] = pos(i), k = st.out.has(i) ? [...st.out].filter((q) => q < CTR.NW).sort((a, b) => a - b).indexOf(i) : -1;
      if (k >= 8) { hide(wb, i); hide(wbg, i * 2); hide(wbg, i * 2 + 1); continue; }
      put(wb, i, x, 0.14, z); put(wbg, i * 2, x - 0.55, 0.04, z); put(wbg, i * 2 + 1, x + 0.55, 0.04, z); wb.setColorAt(i, st.out.has(i) ? cR : al(i).length ? cA : cG); }
    for (let j = 0; j < CTR.NL; j++) { const [x, z] = pos(CTR.NW + j), i = CTR.NW + j; put(lb, j, x, 0.06, z); put(lcab, j, x - 0.55, 0.42, z); lb.setColorAt(j, st.out.has(i) ? cH : al(i).length ? cA : cL); }
    U(wb); U(wbg); U(lb); U(lcab);
    const i = sel(), [x, z] = pos(i); mk.position.set(x, 0.75, z); selL.pos[0] = x; selL.pos[1] = 1.95; selL.pos[2] = z; setL(selL, info(i));
  }
  function list() {
    const f = P.flt; let ids = Array.from({ length: NI }, (_, i) => i);
    if (f === "alarm") ids = ids.filter((i) => al(i).length); else if (f === "loco") ids = ids.filter((i) => i >= CTR.NW); else if (f === "wag") ids = ids.filter((i) => i < CTR.NW);
    const s = P.sort; if (s === "risk") ids.sort((a, b) => risk(b) - risk(a)); else if (s === "dt") ids.sort((a, b) => (b < CTR.NW ? D.W[b].dT : -1) - (a < CTR.NW ? D.W[a].dT : -1));
      else if (s === "kn") ids.sort((a, b) => (b < CTR.NW ? D.W[b].kn : -1) - (a < CTR.NW ? D.W[a].kn : -1));
    return ids;
  }
  function drawDash() {
    dash.scr.set((c, W, H) => {
      const ids = list(), nA = Array.from({ length: NI }, (_, i) => i).filter((i) => al(i).length), cnt = (k) => nA.filter((i) => al(i).includes(k)).length;
      txt(c, "Техникийн хяналтын төв", 18, 24, { f: F(24, 800), c: "#93c5fd" });
      txt(c, `Дохио: ΔT ${cnt("ΔT")} · кН ${cnt("кН")} · ПТО ${cnt("ПТО")} · илчит тэрэг ${cnt("индекс")} · салгасан ${st.out.size}`, W - 18, 24, { f: F(19, 700), c: "#fde68a", a: "right" });
      const cx = [14, 62, 200, 330, 450, 560, 640, 830], hd = ["#", "Дугаар", "Төрөл", "ΔT max", "Цохилт", "ПТО", "Дохио", "Шийдвэр"];
      c.fillStyle = "#1e293b"; c.fillRect(8, 44, W - 16, 26); hd.forEach((h, k) => txt(c, h, cx[k], 57, { f: F(17, 800), c: "#cbd5e1" }));
      const rh = 25, max = Math.floor((H - 78) / rh), si = sel();
      ids.slice(0, max).forEach((i, r) => { const y = 74 + r * rh, a = al(i), o = st.out.has(i);
        if (i === si) { c.fillStyle = "#334155"; c.fillRect(8, y, W - 16, rh); } else if (r % 2) { c.fillStyle = "#0f172a"; c.fillRect(8, y, W - 16, rh); }
        const col = o ? "#fca5a5" : a.length ? "#fcd34d" : "#e2e8f0", f = F(17, 700), y2 = y + rh / 2;
        txt(c, String(i + 1), cx[0], y2, { f, c: "#94a3b8" }); txt(c, i >= CTR.NW ? D.Lc[i - CTR.NW].no : D.W[i].no, cx[1], y2, { f: FM(16), c: col });
        if (i >= CTR.NW) { const l = D.Lc[i - CTR.NW]; txt(c, "Илчит тэрэг", cx[2], y2, { f, c: col }); txt(c, `индекс ${l.hi}`, cx[3], y2, { f, c: col }); txt(c, `код ${l.codes}`, cx[4], y2, { f, c: col }); }
        else { const w = D.W[i]; txt(c, CTR.TY[w.ty] + (w.ld ? "" : " (х)"), cx[2], y2, { f, c: col }); txt(c, `${nf(w.dT, 0)} °C`, cx[3], y2, { f, c: w.dT >= +P.thT ? "#f87171" : col }); txt(c,
          `${w.kn} кН`, cx[4], y2, { f, c: w.kn >= +P.thF ? "#f87171" : col }); txt(c, w.pto ? "!" : "—", cx[5], y2, { f, c: w.pto ? "#f87171" : col }); }
        txt(c, a.join(", ") || "—", cx[6], y2, { f, c: a.length ? "#fbbf24" : "#64748b" }); txt(c, o ? (i >= CTR.NW ? "депод үлдээх" : "САЛГАХ") : "явуулах", cx[7], y2, { f: F(17, 800),
          c: o ? "#f87171" : "#86efac" }); });
      if (ids.length > max) txt(c, `… бас ${ids.length - max}`, W - 18, H - 10, { f: F(16, 700), c: "#94a3b8", a: "right" });
      if (!ids.length) txt(c, "Шүүлтүүрт тохирох мөр алга", W / 2, H / 2, { f: F(22, 700), c: "#94a3b8", a: "center" });
    });
  }
  function ui() {
    const ids = Array.from({ length: NI }, (_, i) => i).filter((i) => al(i).length || st.out.has(i)).sort((a, b) => risk(b) - risk(a)), sh = ids.slice(0, 12);
    const box = X.ui(`<div class="lab-theory"><b>Дохиолол ба шийдвэр (${ids.length})</b>${sh.length ? "" : "<p>Одоогийн босгоор дохио алга.</p>"}<ul style="list-style:none;padding:0;margin:6px 0 0">` +
      sh.map((i) => `<li style="display:flex;gap:6px;align-items:center;justify-content:space-between;padding:3px 0;border-bottom:1px solid ` +
        `rgba(148,163,184,.3)"><span>${esc(info(i))}${al(i).length ? " · " + esc(al(i).join(", ")) : ""}</span>` +
        `<span style="display:flex;gap:4px"><button type="button" class="lab-mini" data-v="${i}">Харах</button><button type="button" ` +
          `class="lab-mini" data-o="${i}" aria-pressed="${st.out.has(i)}">${st.out.has(i) ? "Буцаах" : i >= CTR.NW ? "Депод" : "Салгах"}</button></span></li>`).join("") +
      `</ul>${ids.length > sh.length ? `<small>… бас ${ids.length - sh.length} — самбарт эрэмбэлж харна</small>` : ""}</div>`);
    box.onclick = (e) => { const b = e.target.closest?.("button"); if (!b) return; if (b.dataset.v != null) { X.setParam("sel", +b.dataset.v + 1); look();
      } else if (b.dataset.o != null) toggle(+b.dataset.o); X.sync(); };
  }
  function look() { const i = sel(); st.seen.add(i); X.step(1); dirty = true; }
  function toggle(i) { i = clamp(i | 0, 0, NI - 1); if (st.out.has(i)) st.out.delete(i); else st.out.add(i); st.seen.add(i); X.step(3); dirty = true; ui(); }
  function setChart() {
    const cut = (R) => R.pts.filter((q) => q[2] <= 0.3).map((q) => [+q[2].toFixed(4), +q[1].toFixed(4)]);
    X.plotSet(0, [[0, 0]].concat(cut(D.rH))); X.plotSet(1, [[0, 0]].concat(cut(D.rW)));
    const a = opAt(D.rH, +P.thT), b = opAt(D.rW, +P.thF); X.plotSet(2, [[+a[2].toFixed(4), +a[1].toFixed(4)]]); X.plotSet(3, [[+b[2].toFixed(4), +b[1].toFixed(4)]]);
  }
  function reg() {
    st.reg++; const a = opAt(D.rH, +P.thT), b = opAt(D.rW, +P.thF), nH = D.W.filter((w) => w.dT >= +P.thT).length, nW = D.W.filter((w) => w.kn >= +P.thF).length;
    X.row(["Буксын халалт (ΔT)", `${+P.thT} °C`, nf(a[1], 2), nf(a[2], 3), nH, nf(ecost(D.rH, a, CTR.FN.hot, CTR.FPW), 1)]);
    X.row(["Дугуйн цохилт", `${+P.thF} кН`, nf(b[1], 2), nf(b[2], 3), nW, nf(ecost(D.rW, b, CTR.FN.flat, CTR.FPW), 1)]); X.step(2);
  }
  function evalD() {
    let cost = 0, none = 0, tp = 0, fp = 0, fn = 0, lok = 0;
    D.W.forEach((w, i) => { const o = st.out.has(i); if (w.def) { none += CTR.FN[w.def]; if (o) tp++; else { fn++; cost += CTR.FN[w.def]; } } else if (o) { fp++; cost += CTR.FPW; } });
    D.Lc.forEach((l, j) => { const o = st.out.has(CTR.NW + j); if (o === l.bad) lok++; if (l.bad) { none += CTR.FN.loco; if (!o) { fn++; cost += CTR.FN.loco; } else tp++; } else if (o) { fp++; cost += CTR.FPL; } });
    return { cost, none, tp, fp, fn, lok };
  }
  function score() {
    const e = evalD(), bH = best(D.rH, CTR.FN.hot, CTR.FPW), bW = best(D.rW, CTR.FN.flat, CTR.FPW), eH = ecost(D.rH, opAt(D.rH, +P.thT), CTR.FN.hot, CTR.FPW), eW = ecost(D.rW, opAt(D.rW, +P.thF), CTR.FN.flat, CTR.FPW);
    const okH = eH <= bH.e * 1.15 + 0.5, okW = eW <= bW.e * 1.15 + 0.5, sCost = Math.round(40 * clamp(1 - e.cost / Math.max(1e-6, e.none), 0, 1)), sL = Math.round(10 * e.lok / CTR.NL);
    const sc = sCost + (okH ? 15 : 0) + (okW ? 15 : 0) + (st.reg >= 2 ? 10 : 0) + (st.seen.size >= 6 ? 10 : 0) + sL; st.sc = sc; st.done = true; X.step(4); dirty = true;
    const ck = (b) => b ? "✓" : "✗", miss = D.W.map((w, i) => w.def && !st.out.has(i) ? `#${i + 1} ${CTR.DN[w.def]}` : "").filter(Boolean);
    X.result(`<b>Техникийн хяналтын шийдвэр — ${sc}/100</b><br>` +
      `${ck(e.fn === 0)} Салгалт: зөв ${e.tp}, хуурамч ${e.fp}, алдсан ${e.fn}${miss.length ? " (" + esc(miss.join("; ")) + ")" : ""}; зардал ${nf(e.cost, 1)} сая ₮ (юу ч ` +
        `хийхгүй бол ${nf(e.none, 1)}) → ${sCost}/40<br>` +
      `${ck(okH)} Буксын халалтын босго ${+P.thT} °C: хүлээгдэх зардал ${nf(eH, 1)} / 1000 вагон; оновчтой ≈ ${bH.t} °C (${nf(bH.e, 1)}) — ${okH ? 15 : 0}/15<br>` +
      `${ck(okW)} Цохилтын босго ${+P.thF} кН: ${nf(eW, 1)} / 1000; оновчтой ≈ ${bW.t} кН (${nf(bW.e, 1)}) — ${okW ? 15 : 0}/15<br>` +
      `${ck(st.reg >= 2)} босгын хувилбар бүртгэсэн ${st.reg} (≥ 2) · ${ck(st.seen.size >= 6)} дэлгэрэнгүй үзсэн ${st.seen.size} (≥ 6) · ${ck(e.lok === CTR.NL)} илчит тэрэгний шийдвэр ${e.lok}/${CTR.NL} (${sL}/10)<br>` +
      `Анхаар: ПТО-оор л илрэх гэмтэл (ан цав, тоормос) байдаг — нэг мэдрэгчид найдахгүй. Алдсан дохионы зардал хуурамчаас хэд дахин их тул босгыг ROC-ийн «өнцөг»-өөс бага зэрэг доош авдаг.`);
  }
  const g8 = gate(8);
  const I = {
    title: "Техникийн хяналтын төв: илрүүлэгчийн өгөгдөл, дохиоллын босго, ROC, салгах шийдвэр",
    goal: "Өртөөнд ирсэн <b>48 вагон, 10 илчит тэрэгний</b> ПТО-ийн үзлэг, замын дагуух <b>буксын халалт илрүүлэгч</b>, <b>дугуйн цохилтын мэдрэгч</b>, бортын оношилгооны өгөгдлийг нэг самбарт нэгтгэж " +
      "эрэмбэлэх, шүүх; түүхэн өгөгдлийн <b>ROC муруйгаар</b> дохиоллын босгыг хуурамч ба алдсан дохионы зардлыг тэнцвэржүүлж сонгох; вагоныг <b>салгах</b>, илчит тэрэгийг депод үлдээх шийдвэр гаргаж зардлыг үнэлэх.",
    kit: ["Буксын халалт илрүүлэгч (хэт улаан туяа, букс бүрийн ΔT)", "Дугуйн цохилтын ачааллын мэдрэгч (тензо, кН)", "ПТО-ийн үзлэгийн бүртгэл",
      "Илчит тэрэгний бортын оношилгоо (эрүүл мэндийн индекс, алдааны код)", "Түүхэн өгөгдөл: 2400 вагоны гүйлт (ROC)", "Зардал: алдсан гэмтэл ба хуурамч салгалт (сургалтын)"],
    theory: "<p><b>Босго ба алдаа:</b> заалт ≥ θ үед дохио. <b>TPR</b> = TP/(TP+FN) — гэмтэлтэйг илрүүлэх хувь, <b>FPR</b> = FP/(FP+TN) — хэвийнийг хуурамчаар дохиолох хувь. θ-г бууруулахад TPR ба FPR " +
      "хоёулаа өснө — <b>ROC муруй</b>. Гэмтлийн давтамж p бага (1.5–2 %) тул FPR бага ч хуурамч дохионы тоо их байж болно.</p>" +
      "<p><b>Хүлээгдэх зардал</b> (1000 вагонд): E(θ) = 1000·[p·(1 − TPR)·C<sub>FN</sub> + (1 − p)·FPR·C<sub>FP</sub>]; оновчтой θ* нь ROC дээр налуу (1 − p)·C<sub>FP</sub> / (p·C<sub>FN</sub>)-тэй " +
        "шүргэгч цэг. Буксын халалт (C<sub>FN</sub> ≈ 40 сая ₮ — гал, тэнхлэг хугарах эрсдэл) ба ползун (≈ 12) — сургалтын утга; хуурамч салгалт ≈ 1.5 сая ₮ (саатал, үзлэг).</p>" +
      "<p><b>Нэгтгэх:</b> мэдрэгч бүр өөр гэмтэл илрүүлнэ — ан цав, тоормосны гэмтэл ихэвчлэн ПТО-оор л илэрнэ; бортын индекс бага, алдааны код олон илчит тэрэгийг депод үлдээнэ. Нарны халалт, " +
        "тоормосны дулаан зэрэг нь буксын халалт илрүүлэгчийн хуурамч дохионы түгээмэл шалтгаан.</p>",
    safety: "Буксын халалтын дохиогоор галт тэрэгийг аюулгүй газар зогсоож, буксыг хэт улаан туяаны термометрээр давхар шалгана; халалт батлагдвал вагоныг салгаж, хурдыг хязгаарлан засварын замд " +
      "оруулна. Дохиог «хуурамч» гэж батлахгүйгээр үл тоомсорлохгүй. Вагоны доор үзлэг хийхэд хамгаалах дохио тавьж, хөдөлгөөнийг хаана.",
    steps: ["Самбарыг эрэмбэлж (эрсдэл, ΔT, кН), шүүж дохиотой вагон, илчит тэрэгийг ол", "Сонирхсон мөрүүдийг «Харах»-аар 3D-д сонгож дэлгэрэнгүйг үз (≥ 6)",
      "ROC муруйгаар буксын халалт ба цохилтын босгыг өөрчилж хүлээгдэх зардлыг бүртгэ (≥ 2 хувилбар)", "Вагоныг салгах, илчит тэрэгийг депод үлдээх шийдвэр гарга (ПТО-ийн тэмдэглэлийг ч тооц)",
      "«Дүгнэлт» — зардал, алдсан ба хуурамч дохио, оновчтой босго"],
    params: [
      { k: "thT", n: "Буксын халалтын босго ΔT", u: "°C", min: 20, max: 80, step: 2, v: 40 },
      { k: "thF", n: "Дугуйн цохилтын босго", u: "кН", min: 150, max: 450, step: 10, v: 300 },
      { k: "thL", n: "Илчит тэрэг: эрүүл мэндийн индексийн босго", min: 30, max: 90, step: 5, v: 60 },
      { k: "sort", n: "Самбарыг эрэмбэлэх", opts: [["pos", "Байрлалаар"], ["risk", "Эрсдэлээр"], ["dt", "ΔT-ээр"], ["kn", "Цохилтоор"]], v: "risk" },
      { k: "flt", n: "Шүүлтүүр", opts: [["all", "Бүгд"], ["alarm", "Зөвхөн дохиотой"], ["wag", "Вагон"], ["loco", "Илчит тэрэг"]], v: "all" },
      { k: "sel", n: "Сонгосон мөр (#)", min: 1, max: 58, step: 1, v: 1 },
    ],
    actions: [{ k: "out", n: "Сонгосныг салгах / буцаах", icon: "tag", pri: true }, { k: "all", n: "Дохиотой бүгдийг салгах", icon: "zap" }, { k: "reg", n: "Босгыг бүртгэх", icon: "rec" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "FPR — хуурамч дохионы хувь", y: "TPR — илрүүлэлт", type: "line", series: [{ n: "ΔT (букс)", c: "#dc2626" }, { n: "Цохилт (ползун)", c: "#2563eb" }, { n: "ΔT босго", c: "#7f1d1d" },
      { n: "кН босго", c: "#1e3a8a" }], xr: [0, 0.3], yr: [0, 1] },
    cols: ["Илрүүлэгч", "Босго", "TPR", "FPR", "Өнөөдрийн дохио", "Хүлээгдэх зардал / 1000, сая ₮"],
    view: { pos: [0, 13.2, 17.4], target: [0, 0.8, -0.6] },
    reset() { seed = newSeed(); D = ctrGen(seed); st = fresh(); X.clearRows(); X.result(null); setChart(); place(); ui(); dirty = true; },
    onParam(k) { if (k === "thT" || k === "thF") { setChart(); X.step(2); } if (k === "sel") look(); if (k === "sort" || k === "flt") X.step(0); place();
      if (k !== "sel" && k !== "sort" && k !== "flt") ui(); dirty = true; },
    onAction(k) {
      if (k === "out") toggle(sel());
      else if (k === "all") { let n = 0; for (let i = 0; i < NI; i++) if (al(i).length && !st.out.has(i)) { st.out.add(i); n++;
        } X.note(`${n} шинэ салгалт (дохиотой бүгд) — хуурамч дохиог шалгаж буцаа`); X.step(3); ui(); dirty = true; }
      else if (k === "reg") reg(); else if (k === "chk") score();
    },
    tick(dt, t) { dt = clamp(fin(dt), 0, 0.05); mk.rotation.y += dt * 1.6; pin.position.y = 0.95 + Math.sin(t * 4) * 0.08; if (g8(dt) && dirty) { dirty = false; place(); drawDash(); } },
    read() {
      const nA = (k) => Array.from({ length: NI }, (_, i) => i).filter((i) => al(i).includes(k)).length, a = opAt(D.rH, +P.thT), b = opAt(D.rW, +P.thF);
      return [["Вагон / илчит тэрэг", `${CTR.NW} / ${CTR.NL}`], ["Дохио: ΔT · кН · ПТО", `${nA("ΔT")} · ${nA("кН")} · ${nA("ПТО")}`], ["Илчит тэрэг (индекс ≤ босго)", String(nA("индекс"))],
        ["Салгасан / үлдээсэн", String(st.out.size)],
        ["Сонгосон", info(sel())], ["ΔT: TPR / FPR", `${nf(a[1], 2)} / ${nf(a[2], 3)}`], ["Цохилт: TPR / FPR", `${nf(b[1], 2)} / ${nf(b[2], 3)}`],
        ["Хүлээгдэх зардал / 1000", `${nf(ecost(D.rH, a, CTR.FN.hot, CTR.FPW) + ecost(D.rW, b, CTR.FN.flat, CTR.FPW), 1)}`, "сая ₮"], ["Оноо", st.sc >= 0 ? `${st.sc}/100` : "—"]];
    },
    busy: () => false,
    snap: () => ({ sd: seed, o: [...st.out].sort((a, b) => a - b), s: [...st.seen].sort((a, b) => a - b), r: st.reg, sc: st.sc, d: st.done }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = seedOf(s.sd); D = ctrGen(seed); st = fresh();
      const ints = (a) => Array.isArray(a) ? a.slice(0, NI).map((v) => num(v, 0, NI - 1, 0) | 0) : [];
      st.out = new Set(ints(s.o)); st.seen = new Set(ints(s.s)); st.reg = num(s.r, 0, 999, 0) | 0; st.sc = num(s.sc, -1, 100, -1) | 0; st.done = s.d === true;
      setChart(); place(); ui(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

L.sim("rmx", (X, mode, sub) => (M[mode] || M.elr)(X, sub));
})();
