/* surgalt.mn — лабораторийн хөдөлгүүр «rmt»: вагон, илчит тэрэгний засвар үйлчилгээ, оношилгоо 1–5 (ангилал «railmaint»).
   Депогийн дадлага, их сургуулийн «Вагоны аж ахуй», «Зүтгүүрийн засвар», «Үл эвдэх сорил» хөтөлбөрийн түвшин; 1520 мм цариг.
   Норм: ПТЭ-ийн түвшний итгэлтэй утга (прокат ≤ 9, гребень 24–33, ползун ≤ 1, обод ≥ 22, босоо зүсэгдэл ≤ 18 мм, холбогчийн өндөр 950–1080,
   хөршийн зөрүү ≤ 100, скользун Σ 4–20, шаантаг +8/−12 мм …); бусад бүх тоо — СУРГАЛТЫН УТГА (UI-д «сургалтын» гэж тэмдэглэнэ).
   insp — галт тэрэгний техникийн үзлэг (ПТО): 6–10 вагоны дагуу алхаж (замын «гүйдэг тууз» — сонгосон вагон голд ирнэ) 9 зангилааг үзэх/хэмжих
          (ползун, гребень, прокат, буксын ΔT, хажуугийн рамын ан цав, пүрш, шаантаг, холбогчийн өндөр, колодка, шплинт, тяга, люк); seed-ээр
          жинхэнэ ба хуурамч шинж; шийдвэр хэвийн / газар дээр засах / салгаж засварт; оноо — илрүүлсэн, алдсан, хуурамч, хугацаа
   whl  — дугуйн профиль: лазерын хэмжигчийн сканыг шинэ профайлтай давхарлаж Sd, Sh, qR, прокат, босоо зүсэгдэл, обод, D гаргах; зорох профайлыг
          (Sd 33/31/29) элэгдсэн профайлд «багтаах» r_т(y) ≤ r_э(y) − δ → зорох гүн, ΔD, үлдэх обод, нэг тэнхлэгийн ΔD ≤ 1 мм, цаашдын гүйлт
   axl  — тэнхлэгийн хэт авиан: 0° (дагуу долгион 5920 м/с) торцоос, 38/45/50° (хөндлөн 3230 м/с) дунд хэсгээс; A-скан, тохируулгын дээжээр c, t₀,
          мэдрэг чанар (DAC), жишиг тэнхлэгтэй харьцуулж хэлбэрийн/суултын цуурайг ан цаваас ялгах, s = c·t/2, гүн ба зай, тэнцэх/гологдох
   bog  — тэргэнцрийн засварын шугам: 7 байрлал, хөдөлмөр, такт, гацаа (ээлжийн seed-тэй симуляц); угсралтын дараах тохируулга — скользуны завсар,
          шаантагны дээшлэлт/доошлолт, холбогчийн өндөр — жийргэвч сонгож нормд оруулах
   dsl  — дизелийн засвар (16 цилиндрт V): компрессометр + тосны сорил (цагираг ↔ хавхлага), хавхлагын завсар, цацагчийн стенд (онгойх даралт,
          цацалт, дусал), тахир голын раскеп 4 байрлалд, үндсэн холхивчийн тосны завсар; шийдвэр тохируулах / засварлах / солих
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; том биетийг масштабтай диорамаар. Кадр бүрд геометр, материал үүсгэхгүй; давтагдах
   биет — InstancedMesh; санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap/load-д хадгална); канвас ≤ 10 Гц, өөрчлөгдсөн үед. */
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
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return (v < 0 ? "−" : "") + a.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const mmss = (s) => { if (!Number.isFinite(s)) return "—"; s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide;
  if (o.clip) { m.clippingPlanes = o.clip; m.clipShadows = true; }
  return m;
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
const newSeed = () => (((Date.now() % 2147483647) * 2654435761) ^ (++SEQ * 0x9E3779B9)) >>> 0 || 1;
// детерминист шуугиан [0,1): (a, b) бүхэл тооноос
const hsh = (a, b = 0) => { let h = Math.imul((a | 0) ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul((b | 0) + 0x632BE5AB, 0xC2B2AE35); h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; return (h >>> 0) / 4294967296; };
const smooth = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const digits = (s, n, max) => typeof s === "string" && s.length === n && new RegExp(`^[0-${max}]*$`).test(s) ? s : null;

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px, w = 700) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function line2(c, pts, col, lw = 2, dash) { c.strokeStyle = col; c.lineWidth = lw; c.setLineDash(dash || []); c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); c.setLineDash([]); }

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _e = T ? new T.Euler() : null;
const UPV = T ? new T.Vector3(0, 1, 0) : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m);
  const w = X.col("#ffffff"); for (let i = 0; i < Math.max(1, n); i++) { hide(m, i); m.setColorAt(i, w); } return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function put3(im, i, x, y, z, sx, sy, sz, rx, ry, rz) { _e.set(rx, ry, rz, "XYZ"); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
const cylG = (r, h, x = 0, y = 0, z = 0, seg = 12, r2b) => { const g = new T.CylinderGeometry(r, r2b ?? r, h, seg); g.translate(x, y + h / 2, z); return g; };
// тэнхлэгийн дагуух цилиндр (төв нь x,y,z): ax — "x" | "y" | "z"
const cylA = (r, len, ax, x, y, z, seg = 16) => { const g = new T.CylinderGeometry(r, r, len, seg); if (ax === "x") g.rotateZ(Math.PI / 2); else if (ax === "z") g.rotateX(Math.PI / 2); g.translate(x, y, z); return g; };
// xy хавтгайд налуу дам (x1,y1)→(x2,y2)
const beam2 = (x1, y1, x2, y2, w, d, z) => { const g = new T.BoxGeometry(Math.hypot(x2 - x1, y2 - y1), w, d); g.rotateZ(Math.atan2(y2 - y1, x2 - x1)); g.translate((x1 + x2) / 2, (y1 + y2) / 2, z); return g; };
function mergeG(gs) {
  gs = gs.filter(Boolean).map((g) => (g.index ? g : (() => { const n = g.attributes.position.count; g.setIndex(Array.from({ length: n }, (_, i) => i)); return g; })()));
  let nv = 0, ni = 0; for (const g of gs) { nv += g.attributes.position.count; ni += g.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni); let ov = 0, oi = 0;
  for (const g of gs) {
    const n = g.attributes.position.count; pos.set(g.attributes.position.array, ov * 3); if (g.attributes.normal) nor.set(g.attributes.normal.array, ov * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, ov * 2);
    const a = g.index.array; for (let k = 0; k < a.length; k++) idx[oi + k] = a[k] + ov; oi += a.length; ov += n; g.dispose();
  }
  const m = new T.BufferGeometry(); m.setAttribute("position", new T.BufferAttribute(pos, 3)); m.setAttribute("normal", new T.BufferAttribute(nor, 3));
    m.setAttribute("uv", new T.BufferAttribute(uv, 2)); m.setIndex(new T.BufferAttribute(idx, 1));
  m.computeBoundingSphere(); return m;
}
const cylX = (X, r, len, c, o = {}) => { const m = X.cyl(r, r, len, c, o); m.rotation.z = Math.PI / 2; return m; };
// манометр (1 эсвэл 2 зүүтэй): {g, set(v, v2)}
function gauge(X, o = {}) {
  const r = o.r || 0.3, lo = o.min ?? 0, hi = o.max ?? 10, stp = o.step || (hi - lo) / 5, g = new T.Group();
  const body = X.cyl(r, r, 0.12, o.body || "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const [cv, c] = canvas(256, 256); c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const ang = (v) => (-135 + 270 * (v - lo) / (hi - lo)) * D2R;
  if (o.red != null) { c.strokeStyle = "#ef4444"; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 108, ang(o.red) - Math.PI / 2, ang(hi) - Math.PI / 2); c.stroke(); }
  for (let v = lo; v <= hi + 1e-9; v += stp / 5) { const a = ang(v), maj = Math.abs((v - lo) / stp - Math.round((v - lo) / stp)) < 1e-6, l = maj ? 20 : 10; c.strokeStyle = "#111827";
    c.lineWidth = maj ? 3 : 1.4; c.beginPath(); c.moveTo(Math.sin(a) * 116, -Math.cos(a) * 116); c.lineTo(Math.sin(a) * (116 - l), -Math.cos(a) * (116 - l)); c.stroke(); }
  c.font = F(22, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = lo; v <= hi + 1e-9; v += stp) { const a = ang(v); c.fillText(String(+v.toFixed(2)), Math.sin(a) * 80, -Math.cos(a) * 80); }
  c.font = F(19, 800); c.fillStyle = "#334155"; c.fillText(o.unit || "МПа", 0, 46); if (o.title) { c.font = F(17, 700); c.fillText(o.title, 0, 72); }
  const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding;
  const face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); face.position.z = 0.063; g.add(face);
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
    vertexShader: "attribute vec3 pcol; attribute float alpha; attribute float psize; uniform float uS; varying vec3 vC; varying float vA; void main(){ vC = pcol; vA = alpha; vec4 mv =" +
      " modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(psize * uS / max(0.2, -mv.z), 1.0, 96.0); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying vec3 vC; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; gl_FragColor = vec4(vC, vA * (1.0 - r)); }" });
  const p = new T.Points(geo, m); p.frustumCulled = false; p.renderOrder = 6; (o.parent || X.g).add(p);
  return { p, pos, pc, al, sz, n, upd() { for (const k of ["position", "pcol", "alpha", "psize"]) geo.attributes[k].needsUpdate = true; } };
}
const hex3 = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
// карт (X.ui): гарчиг + мөрүүд [нэр, утга, өнгө?] — бүх текст escape хийгдэнэ
const card = (X, title, rows, foot) => X.ui(`<div style="border:1px solid #cbd5e1;border-radius:12px;padding:8px 10px;background:#f8fafc">` +
  `<div style="font-weight:800;margin-bottom:4px">${esc(title)}</div>` + rows.map(([a, b, c]) => `<div style="display:flex;gap:8px;justify-content:space-between;border-top:1px dashed #e2e8f0;padding:3px 0">` +
  `<span style="color:#475569">${esc(a)}</span><b style="text-align:right;color:${c || "#0f172a"}">${esc(b)}</b></div>`).join("") +
    (foot ? `<div style="margin-top:4px;font-size:12px;color:#334155">${esc(foot)}</div>` : "") + `</div>`);

const M = {};

/* ======================= insp — галт тэрэгний техникийн үзлэг (ПТО) ======================= */
const IS = 0.0005, ILW = 13920 * IS, IYR = 0.19, IBX = [-4325, 4325], IAX = [-5250, -3400, 3400, 5250];
const ITY = [
  { n: "Хагас вагон 12-132", sh: "Хагас вагон", c: "#5d3b29", top: 3485, d: "6" },
  { n: "Битүү вагон", sh: "Битүү вагон", c: "#7a2c1e", top: 4420, d: "2" },
  { n: "Цистерн (газрын тос)", sh: "Цистерн", c: "#2b2f35", top: 4700, d: "7" },
  { n: "Тавцант вагон (чингэлэг)", sh: "Тавцант", c: "#4a5361", top: 1770, d: "4" },
];
const INODE = [["Тэрэг 1 · дугуйн хос", "w", 0], ["Тэрэг 1 · букс", "b", 0], ["Тэрэг 1 · рам, пүрш", "f", 0], ["Тэрэг 2 · дугуйн хос", "w", 1], ["Тэрэг 2 · букс", "b", 1],
  ["Тэрэг 2 · рам, пүрш", "f", 1], ["Автомат холбогч СА-3", "c", 0], ["Тоормос, тяга, колодка", "r", 0], ["Их бие, рам, люк", "y", 0]];
const IDEC = ["—", "Хэвийн", "Газар дээр засах", "Салгаж засварт"], IDC = ["#64748b", "#15803d", "#b45309", "#b91c1c"];
const ICOST = { w: 30, b: 20, f: 40, c: 25, r: 20, y: 20 };
const IFA = { w: ["pol", "grb", "prk"], b: ["hot", "lid"], f: ["crk", "spr", "wdg"], c: ["cph", "chn"], r: ["shoe", "thin", "pin", "rod"], y: ["open", "wall"] };
const IFF = { w: ["fpol", "fgrb"], b: ["fwarm", "foil"], f: ["fpaint", "frust"], c: ["fcph"], r: ["fshoe", "fthin"], y: ["fdent"] };
const ICLS = { pol: 3, grb: 3, prk: 3, hot: 3, lid: 2, crk: 3, spr: 3, wdg: 3, cph: 3, chn: 2, shoe: 2, thin: 2, pin: 2, rod: 2, open: 2, wall: 3 };
const IFN = { pol: "ползун", grb: "гребень нимгэн", prk: "прокат их", hot: "буксын халалт", lid: "буксын тагны боолт", crk: "хажуугийн рамын ан цав", spr: "хугарсан пүрш",
  wdg: "шаантагны дээшлэлт", cph: "холбогчийн өндөр", chn: "сэлгэгчийн гинж", shoe: "колодка обод гаргасан", thin: "колодка нимгэн", pin: "шплинт алга", rod: "тяга тасарсан",
  open: "люк/хаалга түгжээгүй", wall: "их биеийн гэмтэл" };
const ILOCO = 1055; // илчит тэрэгний холбогчийн өндөр, мм (сургалтын)
// мате (хөрш) үзүүр: [вагон, үзүүр] | null — үзүүр 0 нь өмнөх (илчит тэрэг тал), 1 нь дараагийн вагон тал
const iMate = (N, i, e) => e === 0 ? (i > 0 ? [i - 1, 1] : null) : (i < N - 1 ? [i + 1, 0] : null);
function inApply(cars, N, i, n, nd, r) {
  const c = cars[i], b = INODE[n][2], rr = (a, z) => a + r() * (z - a), key = nd.f || nd.z;
  if (nd.k === "w") { nd.j = Math.floor(r() * 2); const q = (b * 2 + nd.j) * 2 + 1;
    if (key === "pol") nd.v = r1(rr(1.3, 3.2)); else if (key === "fpol") nd.v = r1(rr(0.2, 0.8));
    else if (key === "grb") c.sd[q] = nd.v = r1(rr(21.6, 23.6)); else if (key === "fgrb") c.sd[q] = nd.v = r1(rr(24.6, 26.4)); else if (key === "prk") c.pk[q] = nd.v = r1(rr(9.6, 11.5)); }
  else if (nd.k === "b") { nd.j = Math.floor(r() * 4);
    if (key === "hot") { c.dt[b * 4 + nd.j] = nd.v = Math.round(rr(55, 92)); nd.vis = r() < 0.5; }
    else if (key === "fwarm") for (let q = 0; q < 4; q++) c.dt[b * 4 + q] = Math.round(rr(27, 38)); }
  else if (nd.k === "f") { nd.j = Math.floor(r() * 2);
    if (key === "crk") nd.v = Math.round(rr(25, 60)); else if (key === "spr") nd.j = Math.floor(r() * 7); else if (key === "wdg") c.wr[b] = nd.v = r1(rr(9.5, 14)); }
  else if (nd.k === "c") {
    const e = i === 0 ? 1 : i === N - 1 ? 0 : Math.floor(r() * 2), m = iMate(N, i, e); nd.j = e;
    if (key === "cph" || key === "fcph") {
      if (c.hm[e] || (m && cars[m[0]].hm[m[1]])) { if (nd.f) nd.f = "chn"; else nd.z = null; return; }
      c.hm[e] = true; if (m) cars[m[0]].hm[m[1]] = true;
      if (key === "cph") { const h = Math.round(rr(936, 948)); c.h[e] = h; if (m) cars[m[0]].h[m[1]] = Math.round(h + rr(25, 85)); }
      else { const mh = m ? cars[m[0]].h[m[1]] : ILOCO, dd = rr(62, 88); c.h[e] = Math.round(mh - dd >= 955 ? mh - dd : Math.min(1078, mh + dd)); }
    } }
  else if (nd.k === "r") { nd.j = Math.floor(r() * 4);
    if (key === "shoe") nd.v = Math.round(rr(12, 20)); else if (key === "fshoe") nd.v = r1(rr(5, 8.5));
    else if (key === "thin") c.sh[nd.j * 2 + 1] = nd.v = Math.round(rr(8, 13)); else if (key === "fthin") c.sh[nd.j * 2 + 1] = nd.v = Math.round(rr(15, 19)); else if (key === "rod") nd.j = Math.floor(r() * 2); }
}
function inGen(seed, N, lvl) {
  const r = rng(seed), rr = (a, z) => a + r() * (z - a), pick = (a) => a[Math.floor(r() * a.length) % a.length];
  const Ta = Math.round(rr(-30, 24)), cars = [];
  for (let i = 0; i < N; i++) {
    const u = r(), ty = u < 0.42 ? 0 : u < 0.62 ? 1 : u < 0.82 ? 2 : 3, ld = r() < 0.55, hc = (ld ? 992 : 1032) + r() * 34;
    cars.push({ ty, ld, no: ITY[ty].d + String(1000000 + Math.floor(r() * 8999999)), h: [Math.round(hc + rr(-7, 7)), Math.round(hc + rr(-7, 7))], hm: [false, false],
      sd: Array.from({ length: 8 }, () => r1(rr(26.5, 32.5))), pk: Array.from({ length: 8 }, () => r1(rr(0.6, 5.5))), dt: Array.from({ length: 8 }, () => Math.round(rr(6, 21))),
      sh: Array.from({ length: 8 }, () => Math.round(rr(19, 46))), ov: Math.round(rr(1, 5)), wr: [Math.round(rr(-4, 6)), Math.round(rr(-4, 6))],
      nd: INODE.map(([, k]) => ({ k, f: null, z: null, v: 0, j: 0, vis: true })) });
  }
  const NN = N * 9, ord = Array.from({ length: NN }, (_, i) => i);
  for (let i = NN - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; }
  const nDef = [3, 5, 7][lvl] + Math.floor(r() * [2, 2, 3][lvl]), nFake = [2, 3, 4][lvl] + Math.floor(r() * [2, 2, 3][lvl]);
  let q = 0, d = 0, fk = 0;
  for (; q < NN && d < nDef; q++) {
    const i = Math.floor(ord[q] / 9), n = ord[q] % 9, nd = cars[i].nd[n];
    let list = IFA[nd.k].filter((k) => (d === 0 ? ICLS[k] === 3 : d === 1 ? ICLS[k] === 2 : true)); if (!list.length) list = IFA[nd.k];
    nd.f = pick(list); inApply(cars, N, i, n, nd, r); d++;
  }
  for (; q < NN && fk < nFake; q++) {
    const i = Math.floor(ord[q] / 9), n = ord[q] % 9, nd = cars[i].nd[n];
    nd.z = pick(IFF[nd.k]); inApply(cars, N, i, n, nd, r); if (nd.z) fk++;
  }
  return { N, Ta, cars, nDef: d, nFake: fk };
}
// зангилааны ажиглалт (look), хэмжилт (meas), жинхэнэ ангилал (tc: 1 хэвийн · 2 газар дээр · 3 салгах)
function inTxt(D, i, n) {
  const c = D.cars[i], nd = c.nd[n], b = INODE[n][2], key = nd.f || nd.z, tc = nd.f ? ICLS[nd.f] : 1;
  const ax = b * 2 + (nd.j % 2) + 1, bno = b * 4 + (nd.j % 4) + 1;
  let look = "", meas = "";
  if (nd.k === "w") {
    const w = [0, 1, 2, 3].map((q) => b * 4 + q), sd = w.map((q) => c.sd[q]), pk = w.map((q) => c.pk[q]);
    look = "Өнхрөх гадаргуу, гребень жигд — илэрхий гэмтэлгүй";
    meas = `Абсолют шаблон: Sd ${nf(Math.min(...sd), 1)}–${nf(Math.max(...sd), 1)} мм (норм 24–33), прокат ≤ ${nf(Math.max(...pk), 1)} мм (≤ 9), ползунгүй`;
    if (key === "pol" || key === "fpol") { look = `${ax}-р тэнхлэгийн дугуйн өнхрөх гадаргууд хавтгай мэт толбо`;
      meas = key === "pol" ? `${ax}-р тэнхлэг: ползун ${nf(nd.v, 1)} мм (норм ≤ 1 мм) — хэтэрсэн` : `${ax}-р тэнхлэг: гялгар толбо, гүн ${nf(nd.v, 1)} мм (≤ 1 мм) — ползун биш`; }
    else if (key === "grb" || key === "fgrb") { look = `${ax}-р тэнхлэгийн дугуйн гребень нимгэн, ирмэг хурц`;
      meas = `Абсолют шаблон, ${ax}-р тэнхлэг: Sd ${nf(nd.v, 1)} мм (норм 24–33)${key === "grb" ? " — хязгаараас бага" : " — элэгдсэн ч хязгаарт"}`; }
    else if (key === "prk") { look = `${ax}-р тэнхлэгийн дугуйн өнхрөх гадаргуу хонхойсон`; meas = `Абсолют шаблон, ${ax}-р тэнхлэг: прокат ${nf(nd.v, 1)} мм (норм ≤ 9) — хэтэрсэн`; }
  } else if (nd.k === "b") {
    const dt = [0, 1, 2, 3].map((q) => c.dt[b * 4 + q]);
    look = "Букс бүрэн, таг байрандаа; халалтыг зөвхөн термометрээр тогтооно";
    meas = `ИК термометр (агаар ${D.Ta} °C): ΔT = ${dt.join(" / ")} °C (халсан ≥ 50, сургалтын)`;
    if (key === "hot" && nd.vis) look = `№${bno} буксын тагны будаг харласан, халсан тосны үнэр`;
    else if (key === "lid") { look = `№${bno} буксын бэхэлгээний тагны боолт дутуу`; meas += "; тагны 4 боолтоос 2 алга — газар дээр сэлбэж чангална"; }
    else if (key === "fwarm") look = "Буксууд бүлээн мэт (нарны илч, тоормосны дулаан)";
    else if (key === "foil") { look = `№${bno} буксын лабиринтаас тосны ул мөр`; meas += "; ул мөр хуучин, гоожилтгүй"; }
  } else if (nd.k === "f") {
    look = "Хажуугийн рам, пүршний багц, шаантаг — илэрхий гэмтэлгүй";
    meas = `Ан цавгүй; пүрш 7/7 бүрэн; шаантагны байрлал ${c.wr[b] > 0 ? "+" : ""}${nf(c.wr[b], 1)} мм (дээш ≤ 8, доош ≤ 12)`;
    if (key === "crk" || key === "fpaint") { look = "Хажуугийн рамын буксын нүхний дотор буланд (R55) нарийн шугам";
      meas = key === "crk" ? `Будгийг хусаж томруулагчаар: металлд ${nd.v} мм ан цав — хажуугийн рам гагнахгүй, солино` : "Будгийг хусахад металл бүтэн — будгийн хальсны хагарал"; }
    else if (key === "spr") { look = "Пүршний багцад нэг пүрш намхан, ороомог салсан мэт"; meas = "Гадна пүрш хугарсан (2 хэсэг) — тэргийг өргөж солих шаардлагатай (сургалтын ангилал: салгах)"; }
    else if (key === "frust") { look = "Пүрш зэвэрсэн, шавар наалдсан"; meas = "Пүрш 7/7 бүрэн, өндөр жигд — зэв нь гэмтэл биш"; }
    else if (key === "wdg") meas = `Шаблон: шаантагны дээшлэлт ${nf(nd.v, 1)} мм (норм ≤ 8) — хэтэрсэн; шаантаг, планк солих`;
  } else if (nd.k === "c") {
    const dd = [0, 1].map((e) => { const m = iMate(D.N, i, e); return m ? Math.abs(c.h[e] - D.cars[m[0]].h[m[1]]) : (e === 0 ? Math.abs(c.h[0] - ILOCO) : null); });
    look = "СА-3 холбогдсон, түгжээ байрандаа; өндрийг хэмжиж тулгана";
    meas = `Өндөр h: ${c.h[0]} / ${c.h[1]} мм (950–1080); хөршөөс зөрүү ${dd.map((v) => (v == null ? "—" : v)).join(" / ")} мм (≤ 100)`;
    if (key === "fcph") look = "Хөрш вагоны холбогчтой өндрөөр илт зөрсөн мэт";
    else if (key === "chn") { look = "Сэлгэгчийн гинж татаатай, түгжээ баригч дээш өргөгдсөн"; meas += "; гинж хэт богино — өөрөө салах эрсдэл, газар дээр тохируулна"; }
  } else if (nd.k === "r") {
    look = "Колодкууд байрандаа, тяга, шплинт бүрэн";
    meas = `Колодкийн зузаан ${Math.min(...c.sh)}–${Math.max(...c.sh)} мм (композит ≥ 14), обод гаргалт ≤ ${c.ov} мм (≤ 10, сургалтын)`;
    if (key === "shoe" || key === "fshoe") { look = `${nd.j + 1}-р тэнхлэгийн колодка дугуйн обдоос гадагш гарсан`;
      meas = `${nd.j + 1}-р тэнхлэг: обод гаргалт ${nf(nd.v, 1)} мм (≤ 10, сургалтын)${key === "shoe" ? " — колодкийг байрлуулж/солино" : " — хязгаарт"}`; }
    else if (key === "thin" || key === "fthin") { look = `${nd.j + 1}-р тэнхлэгийн колодка нимгэн харагдана`;
      meas = `${nd.j + 1}-р тэнхлэг: колодкийн зузаан ${nd.v} мм (композит ≥ 14)${key === "thin" ? " — солих" : " — хязгаарт"}`; }
    else if (key === "pin") { look = "Босоо хөшүүргийн валикт шплинт харагдахгүй"; meas = "Шплинт алга — шинэ шплинт тавьж нугална"; }
    else if (key === "rod") { look = "Тоормосны тяга тасарч унжсан"; meas = "Тяга тасарсан — газар дээр солих; боломжгүй бол агаар хуваарилагчийг унтрааж салгана"; }
  } else {
    const t = c.ty; look = "Их бие, рам гэмтэлгүй; люк, хаалга хаалттай"; meas = "Тулгуур, хана, рам бүрэн; хаалт түгжээтэй, лацтай";
    if (key === "open") { look = ["Шалны нэг люк түгжээгүй, унжсан", "Гулсах хаалганы түгжээ, лац тавиагүй", "Доод цоргоны хамгаалах таг алга", "Хажуу бортын түгжээ тавиагүй"][t];
      meas = look + " — газар дээр хааж түгжинэ"; }
    else if (key === "wall") { look = ["Хажуу хананы тулгуур хугарсан, хана хотойсон", "Хажуу хана цоорсон, ачаа харагдана", "Цистерний доод хэсэгт нойтон толбо", "Тавцны хажуугийн дам нуруу муруйсан"][t];
      meas = ["Тулгуур хугарсан", "Хана цоорсон", "Доод цоргоны жийргээс гоожилт", "Хажуугийн дам нуруу муруйсан"][t] + " — даацын/битүүмжлэлийн гэмтэл, салгаж засварт"; }
    else if (key === "fdent") { look = "Хананд хонхор, будаг ховхорч зэвэрсэн"; meas = "Хонхор ≤ 30 мм, даацын бүтэц бүрэн — хэвийн"; }
  }
  return { look, meas, tc, key };
}

M.insp = (X) => {
  const P = X.p, S = IS, LW = ILW, NMAX = 10;
  const CLIP = [new T.Plane(new T.Vector3(1, 0, 0), 8.25), new T.Plane(new T.Vector3(-1, 0, 0), 8.25)];
  const mc = (hex, o = {}) => own(X, hex, Object.assign({ clip: CLIP }, o));
  const nOf = () => clamp(Math.round(fin(+P.n, 8)), 6, NMAX), lvOf = () => clamp(Math.round(fin(+P.lvl, 1)), 0, 2);
  let seed = newSeed(), D = null, seen = null, dec = null, tIn = 0, xs = 0, ix = 0, walk = 0;
  const cw = () => clamp(Math.round(fin(+P.car, 0)), 0, (D ? D.N : 6) - 1), cn = () => clamp(Math.round(fin(+P.node, 0)), 0, 8);

  /* ---- геометр (мм → нэгж, 1:20) ---- */
  const G = (gs) => { const g = mergeG(gs); g.scale(S, S, S); g.computeBoundingSphere(); return g; };
  const bg = [];
  for (const s of [-1, 1]) { const z = s * 1018;
    bg.push(boxG(2500, 110, 190, 0, 770, z), boxG(1250, 110, 190, 0, 290, z), beam2(560, 345, 1180, 820, 120, 190, z), beam2(-560, 345, -1180, 820, 120, 190, z),
      boxG(110, 480, 190, -380, 290, z), boxG(110, 480, 190, 380, 290, z), boxG(150, 150, 175, -275, 640, z), boxG(150, 150, 175, 275, 640, z));
    for (const x of [-1115, -735, 735, 1115]) bg.push(boxG(70, 300, 210, x, 380, z)); }
  bg.push(boxG(440, 240, 2240, 0, 640, 0), cylA(160, 40, "y", 0, 900, 0, 20), boxG(220, 60, 130, 0, 880, -760), boxG(220, 60, 130, 0, 880, 760), boxG(70, 70, 1700, -420, 430, 0), boxG(70, 70, 1700, 420, 430, 0));
  const bogG = G(bg);
  const WP = [[95, -40], [150, -40], [165, 35], [395, 35], [410, 0], [495, 0], [506, 14], [496, 30], [481, 42], [478, 130], [412, 130], [398, 85], [165, 85], [150, 165], [95, 165]];
  const wheel = (sg) => { const g = new T.LatheGeometry(WP.map(([rr, w]) => new T.Vector2(rr, w)), 20); g.rotateX(sg * Math.PI / 2); g.translate(0, 478.5, sg * 720); return g; };
  const wsG = G([wheel(1), wheel(-1), cylA(85, 2280, "z", 0, 478.5, 0, 12)]);
  const chG = G([boxG(12700, 260, 320, 0, 990, 0), boxG(12700, 200, 150, 0, 1050, -1450), boxG(12700, 200, 150, 0, 1050, 1450), boxG(180, 300, 3050, -6360, 960, 0), boxG(180, 300, 3050, 6360, 960, 0),
    boxG(460, 230, 3000, -4325, 1000, 0), boxG(460, 230, 3000, 4325, 1000, 0), boxG(260, 170, 3000, -1900, 1060, 0), boxG(260, 170, 3000, 1900, 1060, 0),
    cylA(85, 600, "x", -6750, 1040, 0, 12), cylA(85, 600, "x", 6750, 1040, 0, 12), boxG(320, 290, 400, -6830, 895, 0), boxG(320, 290, 400, 6830, 895, 0), boxG(650, 240, 300, -5900, 860, 0),
      boxG(650, 240, 300, 5900, 860, 0),
    cylA(178, 520, "x", 1500, 780, 380, 16), cylA(230, 1000, "x", -1650, 780, 430, 16), boxG(320, 320, 300, -350, 620, 430), cylA(24, 13500, "x", 0, 1000, 700, 8),
    boxG(60, 560, 60, 2050, 440, 150), boxG(60, 560, 60, -2050, 440, 150), cylA(30, 520, "y", -6650, 760, 520, 8), cylA(30, 520, "y", 6650, 760, 520, 8)]);
  const X8 = [-5600, -4000, -2400, -800, 800, 2400, 4000, 5600];
  const BG = [
    G([boxG(12700, 60, 3100, 0, 1250, 0), boxG(12700, 2120, 60, 0, 1300, -1520), boxG(12700, 2120, 60, 0, 1300, 1520), boxG(60, 2120, 3040, -6330, 1300, 0), boxG(60, 2120, 3040, 6330, 1300, 0),
      boxG(12700, 90, 140, 0, 3395, -1525), boxG(12700, 90, 140, 0, 3395, 1525), ...X8.flatMap((x) => [boxG(110, 2100, 70, x, 1300, -1585), boxG(110, 2100, 70, x, 1300, 1585)])]),
    G([boxG(12700, 60, 2950, 0, 1250, 0), boxG(12700, 2920, 50, 0, 1300, -1450), boxG(12700, 2920, 50, 0, 1300, 1450), boxG(50, 2920, 2950, -6330, 1300, 0), boxG(50, 2920, 2950, 6330, 1300, 0),
      boxG(12800, 120, 3050, 0, 4200, 0), boxG(12700, 100, 2200, 0, 4320, 0), boxG(3600, 2500, 60, 0, 1420, -1505), boxG(3600, 2500, 60, 0, 1420, 1505),
      ...X8.flatMap((x) => [boxG(90, 2900, 40, x, 1300, -1485), boxG(90, 2900, 40, x, 1300, 1485)])]),
    G([cylA(1500, 10600, "x", 0, 2950, 0, 28), (() => { const g = new T.SphereGeometry(1500, 20, 12); g.scale(0.32, 1, 1); g.translate(-5300, 2950, 0); return g; })(),
      (() => { const g = new T.SphereGeometry(1500, 20, 12); g.scale(0.32, 1, 1); g.translate(5300, 2950, 0); return g; })(), cylA(450, 450, "y", 0, 4520, 0, 18),
      boxG(700, 230, 2600, -4325, 1250, 0), boxG(700, 230, 2600, 4325, 1250, 0), boxG(12000, 40, 320, 0, 1300, -1660), boxG(12000, 40, 320, 0, 1300, 1660), cylA(120, 260, "y", 0, 1330, 0, 12)]),
    G([boxG(13300, 140, 2870, 0, 1250, 0), boxG(13300, 380, 40, 0, 1390, -1440), boxG(13300, 380, 40, 0, 1390, 1440)]),
  ];
  const CG = [(() => { const g = new T.CylinderGeometry(1450, 1450, 12400, 22); g.rotateZ(Math.PI / 2); g.scale(1, 0.26, 1); g.translate(0, 3330, 0); g.scale(S, S, S); g.computeBoundingSphere(); return g; })(),
    null, null, G([boxG(6000, 2590, 2440, -3150, 1390, 0), boxG(6000, 2590, 2440, 3150, 1390, 0)])];
  /* ---- материал ---- */
  const mDark = mc("#2a2b2f", { m: 0.35, r: 0.55 }), mSteel = mc("#8c9097", { m: 0.75, r: 0.32, side: true }), mInst = mc("#ffffff", { m: 0.3, r: 0.5 });
  const mBody = ITY.map((t) => mc(t.c, { r: 0.7, m: 0.15 })), mCg = [mc("#17171a", { r: 0.95 }), null, null, mc("#1e4f9c", { r: 0.6, m: 0.2 })];
  /* ---- зам ба «гүйдэг тууз» (W нь бүхэлдээ x-ээр гүйнэ; тавцангийн ирмэгээр тайрагдана) ---- */
  const W = new T.Group(); X.g.add(W);
  const TL0 = -2.4 * LW, TL1 = (NMAX + 1.2) * LW;
  [-1, 1].forEach((s) => W.add(new T.Mesh(boxG(TL1 - TL0, 0.09, 0.036, (TL0 + TL1) / 2, 0.1, s * 0.38), mc("#a1a1aa", { m: 0.85, r: 0.3 }))));
  const bal = new T.Mesh(boxG(TL1 - TL0, 0.05, 1.75, (TL0 + TL1) / 2, 0, 0), mc("#8a857c", { r: 0.95 })); bal.receiveShadow = true; W.add(bal);
  const NSL = Math.ceil((TL1 - TL0) / 0.27), slIM = imesh(X, boxG(1, 1, 1), mc("#6b5a4a", { r: 0.9 }), NSL, W);
  for (let i = 0; i < NSL; i++) put(slIM, i, TL0 + i * 0.27, 0.035, 0, 0.12, 0.065, 1.38); U(slIM);
  X.tag(bal, "Хүлээн авах-явуулах зам (1520 мм): галт тэрэг зогсож, үзлэгчид дагуу нь алхана");
  const walkway = X.add(X.box(16.5, 0.02, 1.4, "#b8b2a7", { r: 1 }), 0, 0, 2.0); X.tag(walkway, "Үзлэгчийн явах зам (маршрут)");
  // илчит тэрэг (толгой) — бүрэлдэхүүний эхлэл
  const loco = new T.Group(); loco.position.set(-1.18 * LW, IYR, 0); W.add(loco);
  loco.add(new T.Mesh(G([boxG(16800, 2650, 3150, 0, 1350, 0), boxG(2200, 600, 3000, -7300, 3990, 0)]), mc("#1f6b3a", { r: 0.55, m: 0.2 })), new T.Mesh(G([boxG(16900, 160, 3170, 0, 2300, 0)]), mc("#facc15", { r: 0.5 })));
  [-5600, 5600].forEach((x) => { const m = new T.Mesh(bogG, mDark); m.position.x = x * S; loco.add(m); });
  X.tag(loco.children[0], "Илчит тэрэг 2ТЭ116 (бүрэлдэхүүний толгой) — үзлэгийн өмнө тоормосны шугамыг цэнэглэсэн");
  /* ---- вагонууд ---- */
  const CAR = Array.from({ length: NMAX }, (_, i) => {
    const g = new T.Group(); g.position.set(i * LW, IYR, 0); W.add(g);
    const body = new T.Mesh(BG[0], mBody[0]), cargo = new T.Mesh(CG[0], mCg[0]), b1 = new T.Mesh(bogG, mDark), b2 = new T.Mesh(bogG, mDark);
    b1.position.x = IBX[0] * S; b2.position.x = IBX[1] * S; g.add(body, new T.Mesh(chG, mDark), cargo, b1, b2); return { g, body, cargo };
  });
  const wsIM = imesh(X, wsG, mSteel, NMAX * 4 + 4, W), abIM = imesh(X, boxG(1, 1, 1), mInst, NMAX * 8, W), spIM = imesh(X, cylG(1, 1, 0, 0, 0, 10), mInst, NMAX * 28, W);
  const shIM = imesh(X, boxG(1, 1, 1), mInst, NMAX * 8, W), rdIM = imesh(X, new T.BoxGeometry(1, 1, 1), mInst, NMAX * 2, W);
  X.tag(wsIM, "Дугуйн хос РУ1Ш-957 (Ø957 мм, дотор талын зай 1440 мм)"); X.tag(abIM, "Буксын зангилаа (2 цилиндр холхивчтой)"); X.tag(spIM, "Пүршний багц (7 давхар пүрш, тал бүрт)");
  X.tag(shIM, "Тоормосны колодка (композит)"); X.tag(rdIM, "Тоормосны тяга (хэвтээ хөшүүргээс тэрэг рүү)");
  const SPX = [[-220, -60], [0, -60], [220, -60], [-110, 60], [110, 60], [-330, 0], [330, 0]];
  // дүрслэлийн «шинж» (ползун толбо, ан цав, люк, хонхор …) — тогтмол сан
  const NCUE = 16, cueG = new T.BoxGeometry(1, 1, 1), cueM = { dk: mc("#141416", { r: 0.6 }), oil: mc("#050505", { r: 0.15, m: 0.3 }), rust: mc("#6b3a24", { r: 0.85 }) };
  const cues = Array.from({ length: NCUE }, () => { const m = new T.Mesh(cueG, cueM.dk); m.visible = false; W.add(m); return m; });
  const cC = { n: X.col("#ffffff"), box: X.col("#3b3c41"), hot: X.col("#4e2a1c"), spr: X.col("#585d66"), rust: X.col("#7a4a2c"), sh: X.col("#47423d"), rod: X.col("#2f3035") };
  /* ---- үзлэгч, сонголтын хайрцаг, дарах хайрцагнууд ---- */
  const man = new T.Group(); X.g.add(man);
  man.add(X.cyl(0.07, 0.06, 0.4, "#1e3a5f", { r: 0.8 })); const vest = X.cyl(0.11, 0.12, 0.36, "#f97316", { r: 0.7 }); vest.position.y = 0.4; man.add(vest);
  const head = X.sphere(0.075, "#d9a77a", { seg: 14 }); head.position.y = 0.84; man.add(head); const hel = X.sphere(0.085, "#facc15", { seg: 14 }); hel.position.y = 0.88; hel.scale.y = 0.62; man.add(hel);
  const tool = X.box(0.025, 0.025, 0.34, "#52525b", { m: 0.6 }); tool.position.set(0.13, 0.5, -0.12); tool.rotation.x = 0.5; man.add(tool);
  X.tag(man, "Вагон үзлэгч: алх, ИК термометр, абсолют шаблон, ползун ба холбогчийн өндөр хэмжигч");
  const selM = own(X, "#fbbf24", { op: 0.2, e: "#f59e0b", ei: 0.6 }), sel = new T.Mesh(new T.BoxGeometry(1, 1, 1), selM); sel.renderOrder = 5; X.g.add(sel);
  const hitM = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }); hitM.colorWrite = false;
  const NB = (n, ty) => { const k = INODE[n][1], bx = IBX[INODE[n][2]];
    if (k === "w") return [[bx - 925, 478, 790, 850, 900, 220], [bx + 925, 478, 790, 850, 900, 220]];
    if (k === "b") return [[bx - 925, 478, 1080, 420, 420, 360], [bx + 925, 478, 1080, 420, 420, 360]];
    if (k === "f") return [[bx, 600, 1018, 1430, 640, 280]];
    if (k === "c") return [[-6700, 1040, 0, 650, 480, 640], [6700, 1040, 0, 650, 480, 640]];
    if (k === "r") return [[0, 780, 420, 5600, 520, 900]];
    const top = ITY[ty].top; return [[0, (1300 + top) / 2, 1620, 12600, top - 1300, 240]]; };
  const hits = [];
  for (let n = 0; n < 9; n++) NB(n, 0).forEach((h, q) => { const m = new T.Mesh(cueG, hitM); X.g.add(m); hits.push({ m, n, q }); X.tag(m, INODE[n][0], () => pickNode(n)); });
  const nbH = [-1, 1].map((s) => { const m = new T.Mesh(cueG, hitM); m.position.set(s * LW, IYR + 2350 * S, 1620 * S); m.scale.set(12000 * S, 2100 * S, 240 * S); X.g.add(m);
    X.tag(m, s < 0 ? "Өмнөх вагон руу алхах" : "Дараагийн вагон руу алхах", () => goCar(cw() + s)); return m; });
  const lblCar = X.label("", [0, 2.6, 0]), lblObs = X.label("", [0, 1, 1]); lblObs.show(false);
  const lp0 = lblCar.pos, lp1 = lblObs.pos;

  /* ---- байрлуулах ---- */
  function cueAt(k, m, x, y, z, sx, sy, sz, rx = 0, rz = 0) { const c = cues[k]; if (!c) return; c.material = m; c.position.set(x, y, z); c.scale.set(sx, sy, sz); c.rotation.set(rx, 0, rz); c.visible = true; }
  function place() {
    const N = D.N; let ci = 0;
    for (let i = 0; i < NMAX; i++) { const C = CAR[i], on = i < N; C.g.userData.on = on; C.g.visible = on; if (!on) continue; const d = D.cars[i];
      C.body.geometry = BG[d.ty]; C.body.material = mBody[d.ty]; C.cargo.visible = d.ld && !!CG[d.ty]; if (CG[d.ty]) { C.cargo.geometry = CG[d.ty]; C.cargo.material = mCg[d.ty]; } }
    for (const c of cues) c.visible = false;
    for (let i = 0; i < NMAX; i++) {
      const on = i < N, d = on ? D.cars[i] : null, x0 = i * LW;
      for (let a = 0; a < 4; a++) { const id = i * 4 + a; if (on) put(wsIM, id, x0 + IAX[a] * S, IYR, 0); else hide(wsIM, id); }
      for (let a = 0; a < 4; a++) for (let s = 0; s < 2; s++) { const id = i * 8 + a * 2 + s; if (!on) { hide(abIM, id); hide(shIM, id); continue; }
        const b = a < 2 ? 0 : 1, bn = b * 4 + (a % 2) * 2 + s, nb = d.nd[b * 3 + 1], hot = nb.f === "hot" && nb.vis && (nb.j % 4) === bn - b * 4;
        put(abIM, id, x0 + IAX[a] * S, IYR + 318 * S, (s ? 1 : -1) * 1030 * S, 330 * S, 320 * S, 300 * S); abIM.setColorAt(id, hot ? cC.hot : cC.box);
        const nr = d.nd[7], sg = a === 0 || a === 2 ? -1 : 1, mine = s === 1 && nr.j === a && (nr.f === "shoe" || nr.z === "fshoe" || nr.f === "thin" || nr.z === "fthin");
        const ovr = mine && (nr.f === "shoe" || nr.z === "fshoe") ? nr.v * 6 : 0, thin = mine && (nr.f === "thin" || nr.z === "fthin") ? 0.45 : 1;
        put(shIM, id, x0 + (IAX[a] - sg * 518) * S, IYR + 290 * S, (s ? 1 : -1) * (790 + ovr) * S, 80 * S * thin, 380 * S, 90 * S); shIM.setColorAt(id, cC.sh); }
      for (let b = 0; b < 2; b++) for (let s = 0; s < 2; s++) for (let j = 0; j < 7; j++) { const id = ((i * 2 + b) * 2 + s) * 7 + j; if (!on) { hide(spIM, id); continue; }
        const nf2 = d.nd[b * 3 + 2], br = s === 1 && nf2.f === "spr" && nf2.j === j, ru = s === 1 && nf2.z === "frust", [ox, oz] = SPX[j];
        put3(spIM, id, x0 + (IBX[b] + ox) * S, IYR + 420 * S, (s ? 1 : -1) * (1018 + oz) * S, 85 * S, (br ? 150 : 230) * S, 85 * S, 0, 0, br ? 0.35 : 0); spIM.setColorAt(id, br || ru ? cC.rust : cC.spr); }
      for (let b = 0; b < 2; b++) { const id = i * 2 + b; if (!on) { hide(rdIM, id); continue; } const brk = d.nd[7].f === "rod" && d.nd[7].j === b, sx = b ? 1 : -1;
        put3(rdIM, id, x0 + sx * 2850 * S, IYR + (brk ? 430 : 640) * S, 150 * S, 2100 * S, 40 * S, 40 * S, 0, 0, brk ? sx * 0.32 : 0); rdIM.setColorAt(id, cC.rod); }
      if (!on) continue;
      // зангилааны дүрслэл
      for (let n = 0; n < 9; n++) { const nd = d.nd[n], key = nd.f || nd.z, b = INODE[n][2], bx = IBX[b]; if (!key) continue;
        if (key === "pol" || key === "fpol") cueAt(ci++, cueM.dk, x0 + IAX[b * 2 + nd.j] * S, IYR + 960 * S, 790 * S, 150 * S, 10 * S, 110 * S);
        else if (key === "foil") cueAt(ci++, cueM.oil, x0 + IAX[b * 2 + (nd.j >> 1)] * S, IYR + 210 * S, 1185 * S, 70 * S, 180 * S, 12 * S);
        else if (key === "crk" || key === "fpaint") cueAt(ci++, cueM.dk, x0 + (bx + (nd.j ? 560 : -560)) * S, IYR + 640 * S, 1118 * S, 230 * S, 22 * S, 10 * S, 0, nd.j ? -0.7 : 0.7);
        else if (key === "open") cueAt(ci++, d.ty === 0 ? cueM.dk : mBody[d.ty], x0 - 2400 * S, IYR + (d.ty === 0 ? 1000 : 1700) * S, (d.ty === 0 ? 900 : 1560) * S, 1300 * S, 40 * S,
          (d.ty === 0 ? 900 : 400) * S, d.ty === 0 ? 0.9 : 0.25);
        else if (key === "wall" || key === "fdent") cueAt(ci++, key === "wall" ? cueM.dk : cueM.rust, x0 + 1500 * S, IYR + (d.ty === 3 ? 1330 : d.ty === 2 ? 1700 : 2100) * S,
          (d.ty === 2 ? 1250 : 1600) * S, (key === "wall" ? 750 : 520) * S, (key === "wall" ? 460 : 320) * S, 30 * S);
        else if (key === "pin") cueAt(ci++, cueM.rust, x0 + 2050 * S, IYR + 1000 * S, 190 * S, 45 * S, 45 * S, 45 * S);
      }
    }
    for (let a = 0; a < 4; a++) put(wsIM, NMAX * 4 + a, -1.18 * LW + ([-5600, 5600][a >> 1] + (a & 1 ? 925 : -925)) * S, IYR, 0);
    U(wsIM); U(abIM); U(shIM); U(spIM); U(rdIM);
  }
  function placeHits() {
    const ty = D.cars[cw()].ty;
    for (const h of hits) { const [x, y, z, sx, sy, sz] = NB(h.n, ty)[h.q]; h.m.position.set(x * S, IYR + y * S, z * S); h.m.scale.set(sx * S, sy * S, sz * S); }
    const L2 = NB(cn(), ty); let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
    for (const [x, y, z, sx, sy, sz] of L2) { a = [Math.min(a[0], x - sx / 2), Math.min(a[1], y - sy / 2), Math.min(a[2], z - sz / 2)];
      b = [Math.max(b[0], x + sx / 2), Math.max(b[1], y + sy / 2), Math.max(b[2], z + sz / 2)]; }
    sel.position.set((a[0] + b[0]) / 2 * S, IYR + (a[1] + b[1]) / 2 * S, (a[2] + b[2]) / 2 * S); sel.scale.set((b[0] - a[0]) * S + 0.06, (b[1] - a[1]) * S + 0.06, (b[2] - a[2]) * S + 0.06);
    nbH[0].visible = cw() > 0; nbH[1].visible = cw() < D.N - 1;
    lp1[0] = sel.position.x; lp1[1] = sel.position.y + sel.scale.y / 2 + 0.08; lp1[2] = sel.position.z;
    lp0[1] = IYR + (ITY[ty].top + 450) * S;
  }
  function look() { const c = sel.position; X.look([clamp(c.x, -5.5, 5.5), Math.max(0.6, c.y), c.z * 0.5], P.zoom ? 5.4 : 10.2); }

  /* ---- үйлдэл ---- */
  const idx = () => cw() * 9 + cn();
  const norm = () => D.N * 150;
  function card1() {
    const i = cw(), n = cn(), d = D.cars[i], k = idx(), t = inTxt(D, i, n), sv = seen[k];
    const obs = sv >= 2 ? t.meas : sv >= 1 ? t.look : "Үзээгүй — «Үзэх» дарна уу";
    card(X, `Вагон №${i + 1} · ${d.no} · ${ITY[d.ty].n}${d.ld ? " (ачаатай)" : " (хоосон)"}`,
      [["Зангилаа", INODE[n][0]], ["Төлөв", sv >= 2 ? "хэмжсэн" : sv ? "үзсэн" : "үзээгүй", sv ? "#0f172a" : "#b45309"], ["Шийдвэр", IDEC[dec[k]], IDC[dec[k]]],
        ["Үзлэгийн хугацаа", `${mmss(tIn)} / норм ${mmss(norm())}`, tIn > norm() ? "#b91c1c" : "#0f172a"]], obs);
    lblCar.set(`№${i + 1} · ${d.no} · ${ITY[d.ty].sh}`); lblObs.set(`${INODE[n][0]} — ${sv >= 2 ? "хэмжсэн" : sv ? "үзсэн" : "үзээгүй"}`); lblObs.show(true);
  }
  function plotBoxes() {
    const pts = [];
    for (let i = 0; i < D.N; i++) for (const n of [1, 4]) if (seen[i * 9 + n] >= 2) { const b = INODE[n][2]; for (let q = 0; q < 4; q++) pts.push([i * 8 + b * 4 + q + 1, D.cars[i].dt[b * 4 + q]]); }
    X.plotSet(0, pts);
  }
  function setChart() { X.chartCfg({ x: "Буксын дугаар (галт тэрэгний дагуу)", y: "ΔT = T_букс − T_агаар, °C", type: "scatter", series: [{ n: "Хэмжсэн букс", c: "#ea580c" }],
    lines: [{ y: 50, n: "50 °C — халсан (сургалтын)", c: "#dc2626" }], xr: [0, D.N * 8 + 1], yr: [0, 100] }); plotBoxes(); }
  function regen(clear) {
    D = inGen(seed, nOf(), lvOf()); seen = new Uint8Array(D.N * 9); dec = new Uint8Array(D.N * 9); tIn = 0;
    if (cw() !== +P.car) X.setParam("car", cw());
    place(); placeHits(); setChart(); card1(); if (clear) { X.clearRows(); X.result(null); }
  }
  function pickNode(n) { X.setParam("node", n); placeHits(); look(); card1(); X.step(1); }
  function goCar(i) {
    if (!D) return; const j = clamp(Math.round(i), 0, D.N - 1), c0 = cw(); if (j === c0) return;
    tIn += 15 * Math.abs(j - c0); X.setParam("car", j); placeHits(); look(); card1();
  }
  function doLook(k, n, i, quiet) {
    if (seen[k] < 1) { seen[k] = 1; tIn += 10; } const t = inTxt(D, i, n);
    if (!quiet) { X.row([`№${i + 1}`, INODE[n][0], t.look, "үзсэн", mmss(tIn)]); X.note(t.look); }
  }
  function decide(v) {
    const i = cw(), n = cn(), k = idx();
    if (seen[k] < 1) { X.note("Эхлээд зангилааг үзнэ үү («Үзэх»)", true); return; }
    dec[k] = v; X.row([`№${i + 1}`, INODE[n][0], seen[k] >= 2 ? "хэмжилтээр" : "нүдээр", IDEC[v], mmss(tIn)]); X.step(3); card1();
  }
  function summary() {
    let D3 = 0, sc = 0, miss3 = 0, fls = 0, cov = 0; const lines = [], carDec = [];
    for (let i = 0; i < D.N; i++) { let worst = 1;
      for (let n = 0; n < 9; n++) { const k = i * 9 + n, t = inTxt(D, i, n), dv = dec[k] || (seen[k] ? 1 : 0); if (seen[k]) cov++; worst = Math.max(worst, dv);
        if (t.tc >= 2) { D3++; const g = dv === t.tc ? 1 : t.tc === 3 && dv === 2 ? 0.4 : t.tc === 2 && dv === 3 ? 0.7 : 0; sc += g; if (t.tc === 3 && dv < 2) miss3++;
          lines.push(`${g === 1 ? "✓" : g > 0 ? "≈" : "✗"} №${i + 1} ${INODE[n][0]}: <b>${esc(IFN[t.key])}</b> — зөв «${IDEC[t.tc]}», таны: «${IDEC[dv]}»`); }
        else if (dv >= 2) { fls++; lines.push(`✗ №${i + 1} ${INODE[n][0]}: хуурамч дохио — ${t.key ? esc(IFN[t.key] || "хуурамч шинж") + " биш (" + esc(t.meas) + ")" : "хэвийн зангилаа"}, таны «${IDEC[dv]}»`); } }
      carDec.push(worst); }
    const NN = D.N * 9, pDet = D3 ? 55 * sc / D3 : 55, pF = Math.max(0, 15 - 5 * fls), pC = 15 * cov / NN, pT = 15 * clamp(2 - tIn / norm(), 0, 1);
    let tot = Math.round(pDet + pF + pC + pT); if (miss3) tot = Math.min(tot, 40);
    const nU = carDec.filter((v) => v === 3).length, nF = carDec.filter((v) => v === 2).length;
    X.result(`<b>ПТО-ийн үзлэгийн дүгнэлт — ${tot}/100</b><br>${pDet >= 54.9 ? "✓" : "✗"} Илрүүлэлт: ${nf(sc, 1)}/${D3} гэмтэл зөв ангилсан → ${Math.round(pDet)}/55 · ` +
      `${fls ? "✗" : "✓"} Хуурамч дохио: ${fls} → ${pF}/15 · ${cov === NN ? "✓" : "✗"} Хамралт: ${cov}/${NN} зангилаа → ${Math.round(pC)}/15 · ` +
      `${tIn <= norm() ? "✓" : "✗"} Хугацаа ${mmss(tIn)} (норм ${mmss(norm())}, сургалтын 2.5 мин/вагон) → ${Math.round(pT)}/15<br>` +
      (miss3 ? `<b style="color:#b91c1c">✗ Салгах ёстой ${miss3} гэмтлийг алгассан — галт тэрэгийг ийм байдлаар явуулах эрхгүй (оноо ≤ 40).</b><br>` : "") +
      `Бүрэлдэхүүн: салгаж засварт <b>${nU}</b> вагон, газар дээр засах <b>${nF}</b>, хэвийн ${D.N - nU - nF}.<br>` + lines.join("<br>"));
    X.step(4);
  }

  const I = {
    title: "Галт тэрэгний техникийн үзлэг (ПТО): зангилаа бүрийн шалгалт, гэмтэл ангилах",
    goal: "Хүлээн авах-явуулах замд зогсож буй <b>6–10 вагонтой ачааны галт тэрэгийг</b> үзлэгийн журмаар (вагон бүрийн дугуйн хос → букс → тэрэг → автомат холбогч → тоормос → их бие) " +
      "алхаж шалгах; сэжигтэй шинжийг <b>хэмжилтээр</b> (абсолют шаблон, ползун хэмжигч, ИК термометр, холбогчийн өндөр хэмжигч) нормтой тулгаж, <b>жинхэнэ гэмтлийг хуурамч шинжээс</b> ялгах; " +
      "гэмтэл бүрд <b>газар дээр засах</b> эсвэл <b>салгаж засварт</b> оруулах шийдвэр гаргаж, үзлэгийг нормын хугацаанд дуусгах.",
    kit: ["Абсолют шаблон (гребень, прокат), ползун хэмжигч", "Контактгүй (ИК) термометр — буксын халалт", "Холбогчийн тэнхлэгийн өндөр хэмжигч", "Алх, гар чийдэн, томруулагч, будаг хусагч",
      "Вагоны төрөл: хагас вагон 12-132, битүү, цистерн, тавцант; тэрэг 18-100", "Сургалтын утга: буксын ΔT ≥ 50 °C — халсан; колодкийн обод гаргалт ≤ 10 мм; хугацааны норм 2.5 мин/вагон"],
    theory: "<p><b>ПТО</b> (техникийн үзлэгийн цэг) — галт тэрэг өртөөнд зогсох үед вагон бүрийн ажиллагааны аюулгүй байдлыг хангах зангилааг шалгана. Үзлэгч хоёр талаас, <b>тогтсон дарааллаар</b> алхаж, " +
      "эхлээд нүдээр (дүрс, өнгө, үнэр, тос), дараа нь сэжигтэй газрыг багажаар хэмждэг. Нэг вагонд хэт удаж үлдсэнийг алгасах нь алдааны гол шалтгаан.</p>" +
      "<p><b>Нормууд:</b> ползун ≤ 1 мм; гребенийн зузаан 24–33 мм (оройгоос 18 мм-т); прокат ≤ 9 мм; хажуугийн рамын ан цав — үл зөвшөөрнө (гагнахгүй); шаантагны дээшлэлт ≤ 8, доошлолт ≤ 12 мм; " +
      "холбогчийн тэнхлэгийн өндөр 950–1080 мм, хөрш хоёр холбогчийн зөрүү ≤ 100 мм; композит колодка (металл нуруутай) ≥ 14 мм. Буксын халалт — ΔT = T<sub>букс</sub> − T<sub>агаар</sub>, " +
      "<b>ΔT ≥ 50 °C</b> (сургалтын босго) эсвэл бусад буксаас илт өндөр бол халсан гэж үзнэ. Нар, тоормосны дулаанаар бүх букс жигд бүлээсэх нь халалт биш.</p>" +
      "<p><b>Шийдвэр:</b> бүрэлдэхүүнд нь засаж болох гэмтэл (шплинт, колодка, тяга, люк/хаалганы түгжээ, гинж, тагны боолт) — <b>газар дээр засах</b> (безотцепочный ремонт); дугуйн хос, буксын зангилаа, " +
      "хажуугийн рам, пүрш, шаантаг, холбогчийн өндөр, их биеийн даацын гэмтэл — <b>салгаж засварт</b> (текущий отцепочный ремонт). Хуурамч шинжийг (гялгар толбо, будгийн хагарал, зэв, хуучин тосны ул мөр) " +
      "хэмжилтээр үгүйсгэнэ. Ангиллыг энэ лабораторид <b>сургалтын</b> хялбаршуулсан; бодит засварт мөрдөж буй баримт бичгийг баримтална.</p>",
    safety: "Үзлэгийн өмнө замыг <b>хашиж хамгаалах</b> (дохио, «хаалттай» тэмдэг), илчит тэрэгний машинчтай холбоо тогтоосны дараа л вагоны доогуур гар хийнэ; хөдлөх дохио өгсөн бүрэлдэхүүний хооронд орохгүй; " +
      "буксыг шууд гараар биш, ИК термометрээр хэмжинэ (халсан букс 100 °C-аас давж болно); тоормосны тягыг засахдаа агаар хуваарилагчийг унтраана; цистерний доор гал, оч гаргахгүй; цацруулагч" +
        " хантааз, малгайтай ажиллана.",
    steps: ["Бүрэлдэхүүн, вагоны тоо, агаарын температур, хугацааны нормыг тэмдэглэ", "Вагон бүрийн 9 зангилааг журмаар үз (дарж эсвэл «Зангилаа» сонгож «Үзэх»)",
      "Сэжигтэй шинж, бүх букс ба холбогчийг хэмж — нормтой тулга", "Зангилаа бүрд шийдвэр: хэвийн / газар дээр засах / салгаж засварт", "Бүх вагоныг дуусгаад «Дүгнэлт»: илрүүлсэн, алдсан, хуурамч, хугацаа"],
    params: [
      { k: "car", n: "Вагон", opts: Array.from({ length: NMAX }, (_, i) => [i, `Вагон №${i + 1}`]), v: 0 },
      { k: "node", n: "Зангилаа", opts: INODE.map((q, i) => [i, q[0]]), v: 0 },
      { k: "n", n: "Бүрэлдэхүүн дэх вагоны тоо", u: "вагон", min: 6, max: NMAX, step: 1, v: 8 },
      { k: "lvl", n: "Гэмтлийн түвшин", opts: [[0, "Бага (3–4 гэмтэл)"], [1, "Дунд (5–6)"], [2, "Их (7–9)"]], v: 1 },
      { k: "zoom", n: "Сонгосон зангилаа руу ойртуулах", bool: true, v: true },
    ],
    actions: [{ k: "look", n: "Үзэх (нүдээр)", icon: "eye", pri: true }, { k: "meas", n: "Хэмжих / нарийвчлан шалгах", icon: "search" }, { k: "ok", n: "Хэвийн", icon: "check" },
      { k: "fix", n: "Газар дээр засах", icon: "tag" }, { k: "unc", n: "Салгаж засварт", icon: "stop" }, { k: "prev", n: "← Өмнөх вагон", icon: "back" }, { k: "next", n: "Дараагийн вагон →", icon: "arrow" },
      { k: "all", n: "Вагоныг бүтэн тойрох (9 зангилаа)", icon: "play" }, { k: "sum", n: "Дүгнэлт", icon: "check" }, { k: "new", n: "Шинэ галт тэрэг", icon: "shuffle" }],
    chart: { x: "Буксын дугаар", y: "ΔT, °C", type: "scatter", series: [{ n: "Хэмжсэн букс", c: "#ea580c" }] },
    cols: ["Вагон", "Зангилаа", "Ажиглалт / хэмжилт", "Шийдвэр", "Хугацаа"],
    view: { pos: [1.4, 3.6, 10.2], target: [0, 1.05, 0.2] },
    reset() { seed = newSeed(); X.setParam("car", 0); X.setParam("node", 0); regen(true); xs = 0; ix = 1.1; X.step(0); X.look([0, 1.05, 0.2], 10.2); },
    onParam(k) {
      if (k === "n" || k === "lvl") { regen(true); xs = cw() * LW; X.step(0); return; }
      if (k === "car") { const j = clamp(Math.round(fin(+P.car, 0)), 0, D.N - 1); if (j !== +P.car) { X.setParam("car", j); X.note(`Бүрэлдэхүүнд ${D.N} вагон байна`, true); } tIn += 15; }
      placeHits(); look(); card1();
    },
    onAction(k) {
      const i = cw(), n = cn(), kk = idx();
      if (k === "look") { doLook(kk, n, i, false); X.step(1); card1(); }
      else if (k === "meas") { if (seen[kk] < 2) { if (seen[kk] < 1) tIn += 10; seen[kk] = 2; tIn += ICOST[INODE[n][1]]; } const t = inTxt(D, i, n);
        X.row([`№${i + 1}`, INODE[n][0], t.meas, "хэмжсэн", mmss(tIn)]); X.note(t.meas); X.step(2); if (n === 1 || n === 4) plotBoxes(); card1(); }
      else if (k === "ok") decide(1); else if (k === "fix") decide(2); else if (k === "unc") decide(3);
      else if (k === "prev" || k === "next") { const j = i + (k === "next" ? 1 : -1); if (j < 0 || j >= D.N) X.note(j < 0 ? "Энэ бол эхний вагон (илчит тэрэгний ард)" : "Энэ бол сүүлийн вагон", true); else goCar(j); }
      else if (k === "all") { for (let q = 0; q < 9; q++) doLook(i * 9 + q, q, i, true); X.row([`№${i + 1}`, "9 зангилаа", "нүдээр тойрч үзэв", "үзсэн", mmss(tIn)]);
        X.note(`Вагон №${i + 1}-ийг тойрч үзэв — сэжигтэй зангилааг хэмжинэ үү`); X.step(1); card1(); }
      else if (k === "sum") summary();
      else if (k === "new") { seed = newSeed(); X.setParam("car", 0); X.setParam("node", 0); regen(true); xs = 0; look(); X.note("Шинэ бүрэлдэхүүн ирлээ"); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const tx = cw() * LW, dx = tx - xs;
      xs += clamp(dx, -7 * dt, 7 * dt); W.position.x = -xs; walk = Math.abs(dx) > 1e-3 ? walk + dt * 9 : 0;
      for (let i = 0; i < NMAX; i++) CAR[i].g.visible = CAR[i].g.userData.on && Math.abs(i * LW - xs) < 14;
      const mx = clamp(sel.position.x + (sel.position.x > 4 ? -1.1 : 1.1), -6.6, 6.6); ix += (mx - ix) * Math.min(1, dt * 4);
      man.position.set(ix, 0.02 + Math.abs(Math.sin(walk)) * 0.03, 1.55); man.rotation.y = (sel.position.x > ix ? 0.6 : -0.6) + Math.sin(walk) * 0.15;
      selM.opacity = 0.14 + 0.08 * Math.sin(performance.now() / 260);
    },
    read() {
      const i = cw(), d = D.cars[i], k = idx(); let sn = 0, ms = 0, fl = 0; for (let q = 0; q < seen.length; q++) { if (seen[q]) sn++; if (seen[q] >= 2) ms++; if (dec[q] >= 2) fl++; }
      return [["Вагон", `№${i + 1}/${D.N}`], ["Төрөл", ITY[d.ty].sh], ["Зангилаа", INODE[cn()][0]], ["Төлөв", seen[k] >= 2 ? "хэмжсэн" : seen[k] ? "үзсэн" : "үзээгүй"],
        ["Үзсэн / хэмжсэн", `${sn}/${D.N * 9} · ${ms}`], ["Гэмтэл гэж тэмдэглэсэн", String(fl)], ["Хугацаа", `${mmss(tIn)} / ${mmss(norm())}`], ["Агаар", `${nf(D.Ta, 0)} °C`]];
    },
    busy: () => Math.abs(cw() * LW - xs) > 1e-3,
    snap: () => ({ sd: seed, s: Array.from(seen).join(""), d: Array.from(dec).join(""), t: Math.round(tIn) }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = (num(s.sd, 1, 4294967295, seed) >>> 0) || 1; regen(false);
      const NN = D.N * 9, sv = digits(s.s, NN, 2), dv = digits(s.d, NN, 3);
      if (sv) for (let q = 0; q < NN; q++) seen[q] = +sv[q]; if (dv) for (let q = 0; q < NN; q++) dec[q] = +dv[q];
      tIn = num(s.t, 0, 1e6, 0); xs = cw() * LW; ix = clamp(sel.position.x, -6.2, 6.2); plotBoxes(); placeHits(); card1();
    },
    dispose() { cueG.dispose(); hitM.dispose(); },
  };
  return I;
};

/* ======================= whl — дугуйн профиль: лазерын хэмжилт, зорох профайл «багтаах» ======================= */
// ачааны вагоны дугуйн шинэ профайлын загвар (y — гребенийн дотор нүүрнээс, мм; h — өнхрөх тойргоос (y = 70) өндөр, мм): гребень 28 өндөр,
// оройгоос 18 мм-т зузаан 33, өнхрөх гадаргуу 1:20, гадна 1:7, фаска — СУРГАЛТЫН хялбаршуулсан хэлбэр
const WNP = [[0, 18], [1, 22], [3, 25.2], [6, 27.2], [10, 27.95], [14, 28], [18, 27.5], [21, 26.2], [24, 23.9], [27, 20.2], [30, 15.6], [33, 10], [35.5, 5.8], [37.5, 3.6], [40, 2.2],
  [42.5, 1.6], [45, 1.25], [70, 0], [100, -1.5], [124, -4.93], [127.5, -7.6], [130, -11]];
const WNY = 261, WDY = 0.5, WSC = 1 / 300, WPROF = [33, 31, 29];
const wIn = (Pp, y) => { if (y <= Pp[0][0]) return Pp[0][1]; for (let i = 1; i < Pp.length; i++) if (y <= Pp[i][0]) { const a = Pp[i - 1], b = Pp[i];
  return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); } return Pp[Pp.length - 1][1]; };
const WNEW = Float64Array.from({ length: WNY }, (_, i) => wIn(WNP, i * WDY));
const wAt = (H, y) => { const f = clamp(y / WDY, 0, WNY - 1), i = Math.min(WNY - 2, Math.floor(f)), t = f - i; return H[i] + (H[i + 1] - H[i]) * t; };
const wTauT = (y) => y < 2 ? 0 : y < 8 ? (y - 2) / 6 : y < 36 ? 1 : y < 46 ? 1 - (y - 36) / 10 : 0;   // нимгэн гребенийн профайл: хажууг дотогш
const wTauW = (y) => y < 8 ? 0 : y < 14 ? 0.3 * (y - 8) / 6 : y < 30 ? 0.3 + 0.7 * (y - 14) / 16 : y < 38 ? 1 : y < 46 ? 1 - (y - 38) / 8 : 0; // гребенийн элэгдэл
const wWin = (y) => y < 40 ? 0 : y < 60 ? smooth((y - 40) / 20) : y < 82 ? 1 : y < 118 ? 1 - smooth((y - 82) / 36) : 0;                      // прокатын цонх
function wShift(H, s, tau) { const o = new Float64Array(WNY); for (let i = 0; i < WNY; i++) { const y = i * WDY; o[i] = Math.min(H[i], wAt(H, y + s * tau(y))); } return o; }
function wTop(H) { let it = 0; for (let i = 0; i <= 80; i++) if (H[i] > H[it]) it = i; return it; }
function wCut(H, Hv, hA = 3) {
  const it = wTop(H); let yc = NaN; for (let i = it; i < WNY; i++) if (H[i] <= hA + Hv) { yc = i * WDY; break; } if (!Number.isFinite(yc)) return H;
  const o = new Float64Array(WNY); for (let i = 0; i < WNY; i++) { const y = i * WDY; o[i] = Math.min(H[i], y >= yc ? hA : hA + (yc - y) * 12); } return o;
}
function wWear(H0, Wh, Wf, Hv) { let H = Wf > 0 ? wShift(H0, Wf, wTauW) : Float64Array.from(H0); for (let i = 0; i < WNY; i++) H[i] -= Wh * wWin(i * WDY); return Hv > 0 ? wCut(H, Hv) : H; }
const wTarget = (sd) => sd >= 33 ? Float64Array.from(WNEW) : wShift(WNEW, 33 - sd, wTauT);
// профиль хэмжигчийн алгоритм: Sd (оройгоос 18 мм-т), Sh, qR (оройгоос 2 мм ба Sd цэгийн хэвтээ зай), прокат = Sh − 28, босоо зүсэгдэл (налуу ≥ 80°)
function wMeas(H) {
  const it = wTop(H), ht = H[it], h70 = wAt(H, 70), Sh = ht - h70;
  const cross = (lev) => { for (let i = it; i < WNY - 1; i++) if (H[i] >= lev && H[i + 1] < lev) return (i + (H[i] - lev) / Math.max(1e-9, H[i] - H[i + 1])) * WDY; return NaN; };
  const Sd = cross(ht - 18), y2 = cross(ht - 2);
  let hv = 0, run = 0; for (let i = it; i < Math.min(WNY - 1, it + 110); i++) { const dh = H[i] - H[i + 1]; if (dh / WDY >= 5.67) run += dh; else { hv = Math.max(hv, run); run = 0; } }
  return { Sd, Sh, qR: Sd - y2, prk: Sh - 28, hv: Math.max(hv, run), ht, yt: it * WDY, y2, h70 };
}
// зорох профайлыг байрлуулах: R_т = min_y (R + H_э(y) − T(y)) − δ (материал бүх цэгт байх ёстой)
function wFit(Hw, R, T, al) { let m = Infinity; for (let i = 0; i <= 256; i++) m = Math.min(m, R + Hw[i] - T[i]); return m - al; }
// цаашдын гүйлт (×10⁴ км): мөчлөгийн гүйлт, мөчлөг бүрийн радиал зорлого (загвараар), дахин зорох тоо
function wLife(sd, rimA, rf, rh, al) {
  const kc = Math.max(0.5, Math.min((sd - 24) / rf, 9 / rh)), T = wTarget(sd), c = Math.max(0.5, -wFit(wWear(T, rh * kc, rf * kc, 0), 0, T, al));
  const n = Math.max(0, Math.floor((rimA - 24) / c)); return { kc, c, n, tot: rimA >= 24 ? kc * (n + 1) : 0 };
}
function whGen(seed) {
  const r = rng(seed), rr = (a, b) => a + r() * (b - a), sc = Math.floor(r() * 5), m = r() < 0.5 ? 0 : 1;
  const rim0 = sc === 4 ? rr(30, 36) : rr(42, 68), R = 478.5 - (75 - rim0), W = [];
  for (let s = 0; s < 2; s++) { const mn = s === m; let Wh = rr(2, 5.5), Wf = rr(1, 4), Hv = 0;
    if (sc === 1) Wh = mn ? rr(9.6, 12) : rr(5, 8); else if (sc === 2) Wf = mn ? rr(9.6, 11.2) : rr(4, 7);
    else if (sc === 3) { if (mn) { Wf = rr(6, 8); Hv = rr(19.5, 23); } else Wf = rr(3, 6); } else if (sc === 4) { Wh = rr(4, 7.5); Wf = rr(5.5, 9); }
    W.push({ R: R + rr(-0.25, 0.25), rim0: rim0 + rr(-0.5, 0.5), Wh, Wf, Hv }); }
  return { sc, W, rf: rr(0.9, 1.5), rh: rr(0.55, 1.0) };
}
const WVIOL = (m) => [m.prk > 9 && `прокат ${nf(m.prk, 1)} > 9`, m.Sd < 24 && `Sd ${nf(m.Sd, 1)} < 24`, m.Sd > 33.05 && `Sd ${nf(m.Sd, 1)} > 33`, m.hv > 18 && `босоо зүсэгдэл ${nf(m.hv, 1)} > 18`,
  m.qR < 6.5 && `qR ${nf(m.qR, 1)} < 6.5`, m.rim < 22 && `обод ${nf(m.rim, 1)} < 22`].filter(Boolean);

// дугуйн LatheGeometry (s: 0 зүүн, 1 баруун): H — профайл, ex — хэлбэрийн хазайлтыг томруулах коэффициент
function wheelG(H, R, rim, sc, s, seg, ex = 0) {
  const rin = R - rim, d70 = H[140] - WNEW[140], pts = [[95, -40], [150, -40], [165, 35], [rin - 14, 35], [rin, 8], [rin, 0]];
  for (let i = 0; i <= 260; i += 4) { const dv = H[i] - WNEW[i]; pts.push([R + WNEW[i] + dv + ex * (dv - d70), i * WDY]); }
  pts.push([rin, 130], [rin - 14, 95], [165, 95], [150, 165], [95, 165]);
  const g = new T.LatheGeometry(pts.map(([rr, y]) => new T.Vector2(Math.max(0.01, rr * sc), y * sc)), seg);
  g.rotateZ(s ? -Math.PI / 2 : Math.PI / 2); g.translate((s ? 1 : -1) * 720 * sc, 0, 0); return g;
}
M.whl = (X) => {
  const P = X.p, low = isLow(), SC = WSC, yC = 2.55;
  let seed = newSeed(), G0 = null, HW = [null, null], scB = 0, paB = 0, cl = false, dc = null, tn = null, job = null, spin = 0, dirty = true, PL = null;
  const side = () => (+P.side === 1 ? 1 : 0), profOf = () => oneOf(+P.prof, WPROF, 33), alOf = () => num(P.al, 0.5, 2, 1);
  const bit = (s) => 1 << (s + (tn ? 2 : 0)), scanned = (s) => !!(scB & bit(s)), sideN = (s) => (s ? "Баруун" : "Зүүн");
  const worn = () => G0.W.map((w) => wWear(WNEW, w.Wh, w.Wf, w.Hv));
  function plan(al = alOf()) {
    const Hw = worn();
    return WPROF.map((p) => { const T = wTarget(p), Rt = Math.min(...G0.W.map((w, s) => wFit(Hw[s], w.R, T, al)));
      const rimA = G0.W.map((w) => w.rim0 - (w.R - Rt)), dD = G0.W.map((w, s) => 2 * (w.R + Hw[s][140] - Rt)), rA = Math.min(...rimA);
      return Object.assign({ p, Rt, rimA, dD, ok: rA >= 24 }, wLife(p, rA, G0.rf, G0.rh, al)); });
  }
  function truth() {
    const Hw = worn(), ms = G0.W.map((w, s) => Object.assign(wMeas(Hw[s]), { rim: w.rim0 + Hw[s][140] })), viol = ms.flatMap((m, s) => WVIOL(m).map((v) => `${sideN(s)}: ${v}`));
    const pl = plan(), feas = pl.filter((q) => q.ok).sort((a, b) => b.tot - a.tot || Math.max(...a.dD) - Math.max(...b.dD));
    return { v: !viol.length ? 1 : feas.length ? 2 : 3, viol, best: feas[0] ? feas[0].p : null, pl };
  }
  function geom() { HW = G0.W.map((w, s) => (tn ? wTarget(tn.p).map((v) => v - (w.R - tn.Rt)) : wWear(WNEW, w.Wh, w.Wf, w.Hv))); }
  function meas(s) {
    const w = G0.W[s], H = HW[s], ns = (seed ^ (s ? 0x51ed : 0x2b3c) ^ (tn ? 0x777 : 0)) | 0;
    const Hn = Float64Array.from(H, (v, i) => v + (hsh(ns, i) - 0.5) * 0.08), m = wMeas(Hn);
    return Object.assign(m, { rim: w.rim0 + wAt(H, 70) + (hsh(ns, 999) - 0.5) * 0.2, D: 2 * (w.R + wAt(H, 70)) + (hsh(ns, 998) - 0.5) * 0.1, Hn });
  }

  /* ---- 3D: дугуй зорох станок, дугуйн хос, профиль хэмжигч, таблет ---- */
  const bed = X.add(X.box(11.8, 0.7, 3.0, "#334155", { m: 0.35, r: 0.5 }), 0, 0, 0); X.tag(bed, "Дугуй зорох станок: дугуйн хосыг тэнхлэгийн төвөөр хавчиж эргүүлэн хоёр дугуйг зэрэг зорно");
  X.add(X.box(11.8, 0.05, 0.08, "#facc15"), 0, 0.7, 1.46);
  [-1, 1].forEach((s) => { const hs = X.add(X.rbox(1.2, 2.7, 2.3, 0.1, "#475569", { m: 0.3, r: 0.5 }), s * 5.25, 0.7, -0.1); X.tag(hs, "Толгойн бабка — дугуйн хосыг төвөөр хавчиж эргүүлнэ");
    X.add(cylX(X, 0.14, 0.62, "#cbd5e1", { m: 0.85, r: 0.25 }), s > 0 ? 4.62 : -4.0, yC, 0); });
  const WS = new T.Group(); X.add(WS, 0, yC, 0);
  const AXP = [[0, -1147], [58, -1147], [65, -1138], [65, -972], [82.5, -960], [82.5, -880], [97, -868], [97, -672], [88, -650], [86, 0]];
  const axPts = AXP.concat(AXP.slice(0, -1).reverse().map(([rr, y]) => [rr, -y])).map(([rr, y]) => new T.Vector2(rr * SC, y * SC));
  const axG = new T.LatheGeometry(axPts, 28); axG.rotateZ(-Math.PI / 2); const axle = new T.Mesh(axG, own(X, "#a3a8b0", { m: 0.85, r: 0.28 })); WS.add(axle);
  X.tag(axle, "Тэнхлэг РУ1Ш: хүзүү Ø130, дугуйн суудал, дунд хэсэг");
  const wheelM = own(X, "#9aa0a8", { m: 0.85, r: 0.3, side: true }), wheels = [null, null];
  function buildWheels() {
    for (let s = 0; s < 2; s++) {
      const w = G0.W[s], g = wheelG(HW[s], w.R, w.rim0, SC, s, low ? 40 : 64, 2);
      if (wheels[s]) { wheels[s].geometry.dispose(); wheels[s].geometry = g; } else {
        wheels[s] = new T.Mesh(g, wheelM); WS.add(wheels[s]); wheels[s].castShadow = true;
        X.tag(wheels[s], `${sideN(s)} дугуй — дарж хэмжих дугуйг сонгоно`, () => { X.setParam("side", s); onSide(); }); }
    }
  }
  // профиль хэмжигч (лазер) ба зорох хутга
  const dev = new T.Group(); X.g.add(dev);
  dev.add(X.rbox(0.42, 0.26, 0.5, 0.05, "#1f2937", { r: 0.5 })); const dh = X.box(0.08, 0.3, 0.08, "#475569"); dh.position.set(0, 0.26, 0); dev.add(dh);
  const lamp = X.box(0.06, 0.03, 0.06, "#ef4444", { e: "#ef4444", ei: 1.5 }); lamp.position.set(0, -0.02, 0.22); dev.add(lamp);
  X.tag(dev, "Лазерын профиль хэмжигч: дугуйн дотор нүүрэнд соронзоор тогтоож, өнхрөх гадаргуу ба гребенийг 0.5 мм алхмаар сканнердана");
  const lzM = own(X, "#ff2d2d", { e: "#ff2020", ei: 2.2, op: 0.9 }), lz = new T.Mesh(new T.BoxGeometry(1, 1, 1), lzM); lz.visible = false; X.g.add(lz);
  const posts = [0, 1].map((s) => { const g = new T.Group(); X.add(g, (s ? 1 : -1) * 2.6, yC - 0.2, 2.15);
    g.add(X.box(0.36, 0.28, 0.5, "#0f766e", { m: 0.4 })); const tip = X.box(0.06, 0.06, 0.3, "#fbbf24", { m: 0.7 }); tip.position.set(0, 0.11, -0.38); g.add(tip);
    X.tag(g, "Суппорт ба зорох хутга (хатуу хайлш): профайлын программаар хоёр дугуйг зэрэг зорно"); return g; });
  const chips = ptsys(X, low ? 160 : 400, { scale: 380 }), chA = new Float32Array(chips.n).fill(9), chV = new Float32Array(chips.n * 3), cr = rng(7);
  const scr = X.screen(3.6, 2.25, { px: 1024, bg: "#0b1220" }); scr.mesh.position.set(0, 5.75, -1.2); scr.mesh.rotation.x = -0.12; X.g.add(scr.mesh);
  const scrB = X.add(X.box(3.76, 2.4, 0.06, "#1f2937"), 0, 4.55, -1.27); scrB.rotation.x = -0.12; X.add(X.box(0.12, 4.6, 0.12, "#334155"), 0, 0, -1.45);
  X.tag(scr.mesh, "Хэмжигчийн таблет: шинэ (ногоон) ба хэмжсэн (улаан) профайл, зорох профайл (цэнхэр)");
  const lbl = [0, 1].map((s) => X.label(`${sideN(s)} дугуй`, [(s ? 1 : -1) * 2.6, yC - 1.75, 1.7])); let lblS = -1;

  /* ---- хэмжилтийн дэлгэц ---- */
  function drawScr() {
    const s = side(), on = scanned(s), m = on ? meas(s) : null;
    scr.set((c, W, H) => {
      const x0 = 64, x1 = W - 330, y0 = 70, y1 = H - 56, px = (y) => x0 + (x1 - x0) * y / 130, py = (h) => y1 - (y1 - y0) * (h + 14) / 46;
      txt(c, `${sideN(s)} дугуйн профайл${tn ? ` · зорсон (Sd ${tn.p})` : ""}`, 24, 34, { f: F(30, 800), c: "#e2e8f0" });
      c.strokeStyle = "#1e293b"; c.lineWidth = 1; for (let y = 0; y <= 130; y += 10) line2(c, [[px(y), y0], [px(y), y1]], "#1e293b", 1); for (let h = -10; h <= 30;
        h += 10) line2(c, [[x0, py(h)], [x1, py(h)]], h ? "#1e293b" : "#334155", h ? 1 : 2);
      const path = (A, col, lw, dash) => { const pts = []; for (let i = 0; i < WNY; i += 2) pts.push([px(i * WDY), py(A[i])]); line2(c, pts, col, lw, dash); };
      path(WNEW, "#4ade80", 3, [10, 8]);
      if (PL && !tn && on) { const q = PL.find((z) => z.p === profOf()); if (q) { const T = wTarget(q.p), sh = G0.W[s].R - q.Rt; path(T.map((v) => v - sh), "#60a5fa", 3, [4, 6]); } }
      if (on) { path(m.Hn, "#f87171", 4);
        const lv = m.ht - 18; line2(c, [[px(0), py(lv)], [px(m.Sd), py(lv)]], "#fde68a", 2); line2(c, [[px(70), py(m.h70)], [px(70), py(m.ht)]], "#fde68a", 2, [5, 5]);
        line2(c, [[px(m.y2), py(m.ht - 2)], [px(m.Sd), py(m.ht - 2)]], "#c4b5fd", 2); txt(c, "Sd", px(m.Sd / 2), py(lv) - 14, { f: F(20, 800), c: "#fde68a", a: "center" });
        txt(c, "Sh", px(70) + 8, py((m.ht + m.h70) / 2), { f: F(20, 800), c: "#fde68a" });
      } else txt(c, "Скан хийгээгүй — «Лазераар скан хийх»", (x0 + x1) / 2, (y0 + y1) / 2, { f: F(26, 700), c: "#94a3b8", a: "center" });
      const kv = [["Sd", m ? `${nf(m.Sd, 1)} мм` : "—", m && (m.Sd < 24 || m.Sd > 33.05)], ["Sh", m ? `${nf(m.Sh, 1)} мм` : "—"], ["qR", m ? `${nf(m.qR, 1)} мм` : "—", m && m.qR < 6.5],
        ["Прокат", m ? `${nf(m.prk, 1)} мм` : "—", m && m.prk > 9], ["Босоо зүсэг.", m ? `${nf(m.hv, 1)} мм` : "—", m && m.hv > 18], ["Обод", m ? `${nf(m.rim, 1)} мм` : "—", m && m.rim < 22],
          ["D", m ? `${nf(m.D, 1)} мм` : "—"]];
      kv.forEach(([a, b, bad], i) => { txt(c, a, W - 300, 100 + i * 66, { f: F(24, 700), c: "#94a3b8" }); txt(c, b, W - 24, 100 + i * 66, { f: FM(28, 800), c: bad ? "#f87171" : "#f8fafc", a: "right" }); });
    });
  }
  /* ---- график ---- */
  function chart() {
    const cv = P.cv, s = side(), on = scanned(s); X.bars(null);
    if (cv === "km") { X.chartCfg({ x: "Зорох профайл", y: "Нийт үлдэх гүйлт, ×10⁴ км", type: "line", series: [{ n: "×10⁴ км" }], lines: [], xr: null, yr: null });
      X.bars(PL ? PL.map((q) => [`Sd ${q.p}`, +nf(q.tot, 1) || 0, q.ok ? "#2563eb" : "#94a3b8"]) : []); return; }
    if (cv === "wear") { X.chartCfg({ x: "y — дотор нүүрнээс, мм", y: "Δh = хэмжсэн − шинэ, мм", type: "line", series: [{ n: "Δh", c: "#dc2626" }], lines: [{ y: 0, n: "шинэ", c: "#16a34a" }], xr: [0, 130], yr: null });
      const pts = []; if (on) { const m = meas(s); for (let i = 0; i < WNY; i += 2) pts.push([i * WDY, r2(m.Hn[i] - WNEW[i])]); } X.plotSet(0, pts); return; }
    X.chartCfg({ x: "y — дотор нүүрнээс, мм", y: "h — өнхрөх тойргоос, мм", type: "line", series: [{ n: "Шинэ профайл", c: "#16a34a" }, { n: "Хэмжсэн", c: "#dc2626" }, { n: "Зорох профайл (байрлуулсан)", c: "#2563eb" }],
      lines: [{ x: 70, n: "өнхрөх тойрог", c: "#94a3b8" }], xr: [0, 130], yr: [-16, 32] });
    const a = [], b = [], t = []; for (let i = 0; i < WNY; i += 2) a.push([i * WDY, r2(WNEW[i])]);
    if (on) { const m = meas(s); for (let i = 0; i < WNY; i += 2) b.push([i * WDY, r2(m.Hn[i])]); }
    if (on && PL && !tn) { const q = PL.find((z) => z.p === profOf()), T = wTarget(q.p), sh = G0.W[s].R - q.Rt; for (let i = 0; i < WNY; i += 2) t.push([i * WDY, r2(T[i] - sh)]); }
    X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, t);
  }
  function refresh() { PL = cl ? plan() : null; chart(); dirty = true; }
  function onSide() { refresh(); X.step(0); }
  function regen() { G0 = whGen(seed); geom(); buildWheels(); refresh(); }
  /* ---- үйлдэл ---- */
  function rowMeas(s) {
    const m = meas(s), v = WVIOL(m);
    X.row([`${sideN(s)}${tn ? " (зорсон)" : ""}`, +nf(m.Sd, 1), +nf(m.Sh, 1), +nf(m.qR, 1), +nf(m.prk, 1), +nf(m.hv, 1), +nf(m.rim, 1), +nf(m.D, 1), v.length ? "ХЯЗГААРААС ГАРСАН: " + v.join("; ") : "нормд"]);
    return v;
  }
  function doCalc() {
    if ((scB & 3) !== 3 && !tn) { X.note("Эхлээд хоёр дугуйг скан хийнэ үү (зүүн ба баруун)", true); return false; }
    if (tn) { X.note("Дугуйн хос аль хэдийн зорогдсон — «Дараагийн дугуйн хос»", true); return false; }
    cl = true; refresh(); const ms = [meas(0), meas(1)];
    for (const q of PL) X.row([`Профайл Sd ${q.p}`, q.p, 28, "—", "—", "—", +nf(Math.min(...q.rimA), 1), +nf(2 * q.Rt, 1),
      `ΔD ${nf(q.dD[0], 1)}/${nf(q.dD[1], 1)} мм; обод ${q.ok ? "≥ 24" : "< 24 — БОЛОМЖГҮЙ"}; ${nf(q.kc, 1)}×10⁴ км/мөчлөг, дахин ${q.n} удаа, нийт ${nf(q.tot, 1)}×10⁴ км`]);
    X.note(`Нэг тэнхлэгийн одоогийн ΔD = ${nf(Math.abs(ms[0].D - ms[1].D), 1)} мм; зорохдоо хоёуланг жижиг тал руу тэнцүүлнэ (≤ 1 мм)`); X.step(2); return true;
  }
  function startTurn() {
    if (job) { X.note("Станок ажиллаж байна", true); return; } if (tn) { X.note("Аль хэдийн зорсон", true); return; }
    if (!cl && !doCalc()) return; const q = PL.find((z) => z.p === profOf());
    if (!q.ok) { X.note(`Sd ${q.p} профайлаар зорвол обод ${nf(Math.min(...q.rimA), 1)} мм < 24 — зорох боломжгүй`, true); return; }
    tn = { p: q.p, a: alOf(), Rt: q.Rt }; geom(); buildWheels(); job = { k: "turn", t: 0, dur: 2.2 };
    X.row([`Зорлого Sd ${q.p}`, q.p, 28, "—", 0, 0, +nf(Math.min(...q.rimA), 1), +nf(2 * q.Rt, 1), `зорох гүн ${nf(q.dD[0] / 2, 1)}/${nf(q.dD[1] / 2, 1)} мм, δ = ${nf(alOf(), 1)} мм`]);
    X.note(`Зорж байна: D ${nf(2 * q.Rt, 1)} мм хүртэл, профайл Sd ${q.p}`); refresh(); X.step(3);
  }
  function summary() {
    const tr = truth(), ok2 = (scB & 3) === 3, okP = (paB & 3) === 3, dv = dc ? dc.v : 0, goodD = dv === tr.v;
    const pPick = tr.v !== 2 ? (goodD ? 20 : 0) : !dc || dc.v !== 2 ? 0 : dc.p === tr.best ? 20 : tr.pl.find((q) => q.p === dc.p)?.ok ? 10 : 0;
    const ver = tr.v !== 2 ? (goodD ? 10 : 0) : tn && (scB & 12) === 12 ? 10 : 0;
    const sc = (ok2 ? 15 : 0) + (okP ? 15 : 0) + (cl ? 10 : 0) + (goodD ? 30 : 0) + pPick + ver;
    const V = ["—", "ашиглалтад тэнцэнэ", "зорох", "гологдол (солих)"], bst = tr.pl.find((q) => q.p === tr.best);
    X.result(`<b>Дугуйн хосны дүгнэлт — ${sc}/100</b><br>${ok2 ? "✓" : "✗"} Хоёр дугуйг скан хийсэн (15) · ${okP ? "✓" : "✗"} Параметр гаргасан (15) · ${cl ? "✓" : "✗"} Зорох тооцоо (10) · ` +
      `${goodD ? "✓" : "✗"} Шийдвэр: таны «${V[dv]}», зөв «${V[tr.v]}» (30) · ${pPick === 20 ? "✓" : "✗"} Профайл (20) · ${ver ? "✓" : "✗"} Зорсны дараах шалгалт (10)<br>` +
      `Нормоос гарсан: ${tr.viol.length ? esc(tr.viol.join("; ")) : "үгүй"}.<br>` +
        tr.pl.map((q) => `Sd ${q.p}: ΔD ${nf(q.dD[0], 1)}/${nf(q.dD[1], 1)} мм, обод ${nf(Math.min(...q.rimA), 1)} мм ${q.ok ? "" : "(< 24 ✗)"}, нийт ${nf(q.tot, 1)}×10⁴ км`).join(" · ") +
      (bst ? `<br>Хамгийн хэмнэлттэй: <b>Sd ${bst.p}</b> — гребенийг нимгэн сэргээхэд диаметр бага «идэгдэж», цаашид олон удаа зорох нөөц үлдэнэ (гэхдээ мөчлөг богино).` : "") +
      (tn ? `<br>Зорсны дараа: D ${nf(2 * tn.Rt, 1)} мм, хоёр дугуйн ΔD ≈ 0 (≤ 1 мм).` : ""));
    X.step(4);
  }

  const g8 = gate(8);
  const I = {
    title: "Дугуйн профайл: лазерын хэмжилт, нормтой тулгах, хэмнэлттэй зорох профайл",
    goal: "Ачааны вагоны дугуйн хосыг (РУ1Ш-957) <b>лазерын профиль хэмжигчээр</b> скан хийж хэмжсэн профайлыг шинэ профайлтай давхарлан <b>гребенийн зузаан Sd, өндөр Sh, эгц байдал qR, прокат, " +
      "босоо зүсэгдэл, обод, диаметр</b>-ийг гаргах; нормтой тулгаж <b>тэнцэх / зорох / гологдох</b> шийдвэр гаргах; зорох бол профайлыг элэгдсэн профайлд «багтааж» зорох гүн, диаметрийн алдагдал, " +
      "үлдэх обод, цаашдын гүйлтийг тооцон <b>хэмнэлттэй профайл</b>-ыг сонгох, хоёр дугуйн диаметрийг тэнцүүлэх.",
    kit: ["Лазерын профиль хэмжигч (0.5 мм алхам, ±0.05 мм — сургалтын)", "Ободомер, диаметр хэмжигч", "Дугуй зорох станок (хоёр дугуйг зэрэг)", "Зорох профайл: шинэ Sd 33, ремонтын Sd 31 ба 29 (сургалтын)",
      "Элэгдлийн хурд: гребень 0.9–1.5, прокат 0.55–1.0 мм/10⁴ км (сургалтын, seed)", "Ачааны вагоны норм: прокат ≤ 9, Sd 24–33, босоо зүсэгдэл ≤ 18, обод ≥ 22 мм"],
    theory: "<p><b>Профайлын параметр:</b> Sd — гребенийн зузаан, гребенийн оройгоос <b>18 мм</b> доор дотор нүүрнээс хэмжинэ; Sh — гребенийн өндөр өнхрөх тойргоос (дотор нүүрнээс 70 мм) хэмжинэ, шинэ 28 мм; " +
      "<b>прокат = Sh − 28</b>; qR — оройгоос 2 мм доорх цэг ба Sd цэгийн хэвтээ зай (бага бол гребень эгц, хурц — сургалтын хязгаар 6.5 мм); босоо зүсэгдэл — гребенийн бараг босоо (≥ 80°) хэсгийн өндөр.</p>" +
      "<p><b>Норм (ачааны вагон, ашиглалт):</b> прокат ≤ 9 мм, Sd 24–33 мм, босоо зүсэгдэл ≤ 18 мм, ползун ≤ 1 мм, обод ≥ 22 мм; нэг тэнхлэгийн хоёр дугуйн диаметрийн зөрүү зорсны дараа ≤ 1 мм.</p>" +
      "<p><b>Зорох профайлыг багтаах:</b> зорсон гадаргуу r<sub>т</sub>(y) = R<sub>т</sub> + T(y) хаа сайгүй элэгдсэн гадаргуунаас доор байх ёстой: R<sub>т</sub> = min<sub>y</sub>[R +" +
        " h<sub>э</sub>(y) − T(y)] − δ (δ — цэвэрлэх нөөц). " +
      "Хоёр дугуйг жижиг R<sub>т</sub>-д тэнцүүлнэ. Гребенийг 1 мм зузаалж сэргээх нь хажуугийн налуугаар ≈ 2 мм радиал (≈ 4 мм диаметр) «идэнэ» тул <b>нимгэн гребенийн профайл</b> одоо бага зорох боловч " +
      "мөчлөгийн гүйлт богино: L<sub>мөч</sub> = min((Sd<sub>т</sub> − 24)/v<sub>гр</sub>, 9/v<sub>пр</sub>). Нийт гүйлт = L<sub>мөч</sub>·(n + 1), n = ⌊(обод − 24)/c⌋ — цаашдын зорлогын тоо" +
        " (c — мөчлөгийн радиал зорлого, загвараар). " +
      "Зорсны дараах обод ≥ 24 мм (сургалтын нөөц) биш бол дугуйн хосыг солино. 3D-д элэгдлийн хэлбэрийг 3 дахин томруулж харуулав.</p>",
    safety: "Станок ажиллаж байхад хаалт, хамгаалах дэлгэцийг хааж, үртэс гарах бүсэд зогсохгүй; дугуйн хосыг краноор өргөхдөө зөвхөн тэнхлэгээс (дугуйн өнхрөх гадаргуу ба гребенээс биш) барина; " +
      "лазерын туяа руу шууд харахгүй (2-р ангиллын лазер); хэмжихийн өмнө профайлыг тос, шорооноос цэвэрлэнэ; зорсон дугуйг дахин хэмжиж протоколд бүртгэнэ.",
    steps: ["Зүүн, баруун дугуйг лазераар скан хийж шинэ профайлтай давхарла", "«Параметр гаргах» — Sd, Sh, qR, прокат, босоо зүсэгдэл, обод, D-г нормтой тулга",
      "«Зорох тооцоо» — 3 профайлын ΔD, үлдэх обод, нийт гүйлтийг харьцуул", "Шийдвэр ба профайлаа сонгож бүртгэ; зорох бол «Зорох» дарна", "Зорсны дараа дахин скан хийж ΔD ≤ 1 мм-ийг баталгаажуулаад «Дүгнэлт»"],
    params: [
      { k: "side", n: "Хэмжих дугуй", opts: [[0, "Зүүн дугуй"], [1, "Баруун дугуй"]], v: 0 },
      { k: "prof", n: "Зорох профайл", opts: [[33, "Шинэ профайл, Sd 33 мм"], [31, "Ремонтын, Sd 31 мм (сургалтын)"], [29, "Нимгэн гребень, Sd 29 мм (сургалтын)"]], v: 33 },
      { k: "al", n: "Цэвэрлэх нөөц δ", u: "мм", min: 0.5, max: 2, step: 0.5, v: 1 },
      { k: "dec", n: "Шийдвэр", opts: [[0, "— сонгоогүй"], [1, "Ашиглалтад тэнцэнэ"], [2, "Зорох (профайл сэргээх)"], [3, "Гологдол — дугуйн хос солих"]], v: 0 },
      { k: "cv", n: "График", opts: [["prof", "Профайл давхарлал"], ["wear", "Элэгдэл Δh(y)"], ["km", "Профайл бүрийн нийт гүйлт"]], v: "prof" },
    ],
    actions: [{ k: "scan", n: "Лазераар скан хийх", icon: "search", pri: true }, { k: "par", n: "Параметр гаргах", icon: "tag" }, { k: "calc", n: "Зорох тооцоо (3 профайл)", icon: "zap" },
      { k: "rec", n: "Шийдвэр бүртгэх", icon: "rec" }, { k: "turn", n: "Зорох (станок)", icon: "play" }, { k: "sum", n: "Дүгнэлт", icon: "check" }, { k: "new", n: "Дараагийн дугуйн хос", icon: "shuffle" }],
    chart: { x: "y, мм", y: "h, мм", type: "line", series: [{ n: "Шинэ профайл", c: "#16a34a" }, { n: "Хэмжсэн", c: "#dc2626" }, { n: "Зорох профайл", c: "#2563eb" }] },
    cols: ["Дугуй / профайл", "Sd, мм", "Sh, мм", "qR, мм", "Прокат, мм", "Босоо зүсэг., мм", "Обод, мм", "D, мм", "Тайлбар"],
    view: { pos: [0.4, 5.4, 13.4], target: [0, 2.9, 0] },
    reset() { seed = newSeed(); scB = 0; paB = 0; cl = false; dc = null; tn = null; job = null; regen(); X.clearRows(); X.result(null); },
    onParam(k) { if (k === "al" && cl && !tn) X.note("δ өөрчлөгдсөн — тооцоо шинэчлэгдэв"); if (k === "side") onSide(); else refresh(); if (k === "dec" || k === "prof") X.step(3); },
    onAction(k) {
      const s = side();
      if (k === "scan") { if (job && job.k === "turn") { X.note("Станок ажиллаж байна", true); return; } scB |= bit(s); job = { k: "scan", s, t: 0, dur: 0.9 }; refresh(); X.step(0);
        X.note(`${sideN(s)} дугуйг скан хийв`); }
      else if (k === "par") { if (!scanned(s)) { X.note("Энэ дугуйг эхлээд скан хийнэ үү", true); return; } paB |= bit(s); const v = rowMeas(s); X.step(1);
        X.note(v.length ? `${sideN(s)}: нормоос гарсан — ${v.join("; ")}` : `${sideN(s)}: бүх параметр нормд`, !!v.length); }
      else if (k === "calc") doCalc();
      else if (k === "rec") { const v = clamp(Math.round(fin(+P.dec, 0)), 0, 3); if (!v) { X.note("«Шийдвэр» сонгоно уу", true); return; } dc = { v, p: profOf() };
        X.row(["Шийдвэр", "—", "—", "—", "—", "—", "—", "—", ["", "Ашиглалтад тэнцэнэ", `Зорох, профайл Sd ${dc.p}`, "Гологдол — дугуйн хос солих"][v]]); X.step(3); }
      else if (k === "turn") startTurn();
      else if (k === "sum") summary();
      else if (k === "new") { seed = newSeed(); scB = 0; paB = 0; cl = false; dc = null; tn = null; job = null; regen(); X.clearRows(); X.result(null); X.setParam("dec", 0); X.note("Дараагийн дугуйн хос станок дээр"); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const s = side();
      const w = G0.W[s], tx = (s ? 1 : -1) * (720 * SC - 0.22), ty = yC + (w.R + 30) * SC + 0.12;
      dev.position.set(lerp(dev.position.x || tx, tx, Math.min(1, dt * 6)), ty, 0);
      if (job) { job.t += dt; const f = clamp(job.t / job.dur, 0, 1);
        if (job.k === "scan") { const xa = (job.s ? 1 : -1) * 720 * SC, len = 130 * SC * f; lz.visible = true;
          lz.position.set(xa + (job.s ? 1 : -1) * len / 2, yC + (G0.W[job.s].R + 2) * SC, 0.05); lz.scale.set(Math.max(0.005, len), 0.012, 0.03); }
        else { spin += dt * 9; const u = 0.5 - 0.5 * Math.cos(f * TAU * 2); posts.forEach((p, q) => { p.position.x = (q ? 1 : -1) * (2.4 + 0.45 * u);
          p.position.z = 2.15 - 0.55 * Math.sin(Math.PI * Math.min(1, f * 1.2)); });
          for (let i = 0; i < chips.n; i++) { if (chA[i] > 0.7 && cr() < 0.25) { const q = i & 1; chA[i] = 0; chips.pos.set([posts[q].position.x, yC + 0.05, 1.45], i * 3);
            chV.set([(cr() - 0.5) * 1.5, cr() * 1.6, 0.6 + cr()], i * 3); } } }
        if (job.t >= job.dur) { if (job.k === "turn") posts.forEach((p, q) => p.position.set((q ? 1 : -1) * 2.6, yC - 0.2, 2.15)); job = null; lz.visible = false; dirty = true; } }
      for (let i = 0; i < chips.n; i++) { chA[i] += dt; const a = chA[i] < 0.7; if (a) { chV[i * 3 + 1] -= 6 * dt; for (let k = 0; k < 3; k++) chips.pos[i * 3 + k] += chV[i * 3 + k] * dt; }
        chips.al[i] = a ? 0.9 : 0; chips.sz[i] = 0.035; chips.pc.set([0.75, 0.6, 0.35], i * 3); }
      chips.upd(); WS.rotation.x = spin;
      if (lblS !== s) { lblS = s; lbl.forEach((l, q) => l.set(`${sideN(q)} дугуй${q === s ? " — хэмжиж байна" : ""}`)); }
      if (dirty && g8(dt)) { dirty = false; drawScr(); }
    },
    read() {
      const s = side(), on = scanned(s), m = on ? meas(s) : null, both = scanned(0) && scanned(1);
      return [["Дугуй", `${sideN(s)}${tn ? " (зорсон)" : ""}`], ["Sd", m ? nf(m.Sd, 1) : "—", "мм"], ["Sh / прокат", m ? `${nf(m.Sh, 1)} / ${nf(m.prk, 1)}` : "—", "мм"], ["qR", m ? nf(m.qR, 1) : "—", "мм"],
        ["Босоо зүсэгдэл", m ? nf(m.hv, 1) : "—", "мм"], ["Обод", m ? nf(m.rim, 1) : "—", "мм"], ["D (өнхрөх тойрог)", m ? nf(m.D, 1) : "—", "мм"], ["ΔD нэг тэнхлэгт",
          both ? nf(Math.abs(meas(0).D - meas(1).D), 1) : "—", "мм"]];
    },
    busy: () => !!job,
    snap: () => ({ sd: seed, sc: scB, pa: paB, cl, dc: dc ? [dc.v, dc.p] : null, tn: tn ? [tn.p, tn.a] : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = (num(s.sd, 1, 4294967295, seed) >>> 0) || 1; tn = null; job = null; G0 = whGen(seed);
      scB = Math.round(num(s.sc, 0, 15, 0)); paB = Math.round(num(s.pa, 0, 15, 0)); cl = s.cl === true;
      dc = Array.isArray(s.dc) ? { v: Math.round(num(s.dc[0], 1, 3, 1)), p: oneOf(+s.dc[1], WPROF, 33) } : null;
      if (Array.isArray(s.tn)) { const p = oneOf(+s.tn[0], WPROF, 33), a = num(s.tn[1], 0.5, 2, 1), Hw = worn(), T = wTarget(p); tn = { p, a, Rt: Math.min(...G0.W.map((w, q) => wFit(Hw[q], w.R, T, a))) }; }
      geom(); buildWheels(); refresh();
    },
    dispose() { for (const w of wheels) w?.geometry.dispose(); },
  };
  return I;
};

/* ======================= axl — тэнхлэгийн хэт авианы шалгалт: A-скан, тохируулга, DAC ======================= */
const AL = 2294, AC = 1147, ACV = [5.92, 3.23, 3.23, 3.23], ABETA = [0, 38, 45, 50], APN = ["0°", "38°", "45°", "50°"];
// тэнхлэгийн радиус (мм): ойрын торцоос u (тэгш хэмтэй) — хүзүү Ø130, тоосны хэсэг Ø165, дугуйн суудал Ø194, дунд хэсэг Ø172
const AXR = [[0, 58], [9, 65], [175, 65], [187, 82.5], [267, 82.5], [279, 97], [475, 97], [497, 88], [1147, 86]];
const aR = (x) => {
  const u = clamp(Math.min(x, AL - x), 0, AC);
  for (let i = 1; i < AXR.length; i++) if (u <= AXR[i][0]) { const [x0, r0] = AXR[i - 1], [x1, r1] = AXR[i]; return r0 + (r1 - r0) * (u - x0) / (x1 - x0); }
  return 86;
};
// хэлбэрийн (геометрийн) ойлгогч: u — ойрын торцоос; n0/f0 — 0° ойр/хол талаас, a — налуу ПЭП-д
const AGEO = [{ u: 175, n: "хүзүүний галтель", n0: 0.004, f0: 0.005, a: 0 }, { u: 279, n: "суудлын гадна ирмэг", n0: 0.005, f0: 0.006, a: 0 },
  { u: 475, n: "ступицын ирмэг (суулт)", n0: 0.003, f0: 0.004, a: 0.009 }, { u: 492, n: "дунд хэсгийн галтель", n0: 0.002, f0: 0.012, a: 0.004 }];
const AKREF = [0.013, 0.007, 0.007, 0.007], ASREF = [50, 60, 60, 60]; // жишиг ойлгогч (дээж дээр): 0 дБ-ийн далайц ба зай, мм
const aAtt = (pr, s) => (pr ? Math.exp(-s * 1.2e-3) / (1 + s / 500) : Math.exp(-s * 4e-4) / (1 + s / 700));
const AZN = ["Зүүн хүзүү", "Зүүн дугуйн суудал", "Дунд хэсэг (ар цуурай)", "Баруун дугуйн суудал", "Баруун хүзүү"], AZU = [90, 400, 1147, 1894, 2204];
const ACRN = { j: "хүзүүний хөндлөн ан цав", s: "дугуйн суудлын (ступицын доорх) ан цав" };
const angD = (a, b) => Math.abs((((a - b) % 360) + 540) % 360 - 180);
const pop = (b) => { let n = 0; for (; b; b &= b - 1) n++; return n; };
function axGen(seed) {
  const r = rng(seed ^ 0x6a5d), n = r() < 0.3 ? 0 : r() < 0.72 ? 1 : 2, cr = [];
  for (let i = 0; i < n; i++) {
    const t = r() < 0.55 ? "s" : "j", q = r() < 0.5 ? 0 : 1, u = t === "s" ? 425 + r() * 37 : 95 + r() * 55;
    const h = r1(t === "s" ? 3 + r() * 9 : 6 + r() * 10), pc = Math.floor(r() * 12) * 30, hw = 40 + Math.round(r() * 35);
    if (!cr.some((k) => k.t === t && k.q === q)) cr.push({ t, q, x: Math.round(q ? AL - u : u), h, pc, hw });
  }
  return { cr, hub: [0.7 + 0.7 * r(), 0.7 + 0.7 * r()] };
}
const axT0 = (isd) => { const r = rng(isd ^ 0x1f2e), q = (v) => Math.round(v * 20) / 20; return [q(1 + 2 * r()), q(6 + 6 * r()), q(6 + 6 * r()), q(6 + 6 * r())]; };
// цуурайн жагсаалт {t мкс, a — 0 дБ-ийн далайц, id, w}: id −2 импульс, −3 ар цуурай, 0..7 хэлбэрийн, 100+ ан цав, 200+ дээж
function axEch(A, t0, pr, sd, xp, phi, blk, cracks) {
  const E = [], c = ACV[pr], tt = (s) => t0 + 2 * s / c, at = (s) => aAtt(pr, s);
  E.push({ t: 0, a: 3, id: -2, w: Math.max(3, t0 * 0.8) });
  if (pr) E.push({ t: t0, a: 0.04, id: -2, w: 1.5 });
  if (blk) {
    if (!pr) for (let k = 1; k <= 3; k++) E.push({ t: tt(100 * k), a: 0.03 * 0.7 ** (k - 1) * at(100 * k), id: 200 + k });
    else E.push({ t: tt(50), a: 0.02 * at(50), id: 201 }, { t: tt(100), a: 0.014 * at(100), id: 202 }, { t: tt(150), a: 0.005 * at(150), id: 203 });
    E.push({ t: tt(ASREF[pr]), a: AKREF[pr] * at(ASREF[pr]), id: 210 });
    return E;
  }
  if (!pr) {
    E.push({ t: tt(AL), a: 0.06 * at(AL), id: -3 });
    AGEO.forEach((g, gi) => { for (let q = 0; q < 2; q++) { const x = q ? AL - g.u : g.u, s = sd ? AL - x : x;
      E.push({ t: tt(s), a: (q === sd ? g.n0 : g.f0) * (gi === 2 ? A.hub[q] : 1) * at(s), id: gi * 2 + q }); } });
    if (cracks) A.cr.forEach((k, i) => { const s = sd ? AL - k.x : k.x; E.push({ t: tt(s), a: (k.t === "j" ? 0.0016 : 0.0006) * k.h * at(s), id: 100 + i }); });
    return E;
  }
  const b = ABETA[pr] * D2R, dir = sd ? 1 : -1, tb = Math.tan(b), sb = Math.sin(b);
  const one = (x, base, h, id) => {
    const dx = (x - xp) * dir; if (dx < 15) return;
    const D = 2 * aR(x), u = (dx - (D - h / 2) * tb) / (16 + 0.12 * dx), s = dx / sb, a = base * Math.exp(-u * u) * at(s);
    if (a > 1e-7) E.push({ t: tt(s), a, id });
  };
  AGEO.forEach((g, gi) => { if (g.a) for (let q = 0; q < 2; q++) one(q ? AL - g.u : g.u, g.a * (gi === 2 ? A.hub[q] : 1) * (0.94 + 0.12 * hsh(gi * 7 + q, phi)), 4, gi * 2 + q); });
  if (cracks) A.cr.forEach((k, i) => { if (k.t === "s") one(k.x, 0.0016 * k.h * smooth(1 - angD(phi, k.pc) / k.hw), k.h, 100 + i); });
  return E;
}
// A-скан (% экран): шуугиан + цуурай бүрийн дугтуй (детектлэсэн видео дохио)
function axSig(E, Tm, n, G, gel, nsd, pr, out) {
  const g = 10 ** (G / 20), dt = Tm / (n - 1), sg = Math.max(1.1, dt * 1.2), nl = pr ? 8e-5 : 1.2e-4, nt = pr ? 150 : 400;
  for (let i = 0; i < n; i++) out[i] = nl * (1 + i * dt / nt) * g * hsh(nsd, i) * (gel ? 1 : 0.25);
  for (const e of E) {
    if (!gel && e.id !== -2) continue;
    const w = Math.max(sg, e.w || 0), i0 = Math.max(0, Math.floor((e.t - 3 * w) / dt)), i1 = Math.min(n - 1, Math.ceil((e.t + 3 * w) / dt)), a = e.a * g;
    for (let i = i0; i <= i1; i++) { const z = (i * dt - e.t) / w; out[i] += a * Math.exp(-z * z); }
  }
  for (let i = 0; i < n; i++) out[i] = Math.min(1.08, out[i]) * 100;
  return out;
}
// хаалган доторх хамгийн өндөр цуурай (аналитик — шуугиангүй, тогтвортой)
function axPeak(E, G, ga, gw, gel) {
  if (!gel) return null; const g = 10 ** (G / 20); let b = null;
  for (const e of E) if (e.id !== -2 && e.t >= ga && e.t <= ga + gw && (!b || e.a > b.a)) b = e;
  return b && b.a * g * 100 >= 5 ? { t: b.t, A: b.a * g * 100, id: b.id, a: b.a } : null;
}

M.axl = (X) => {
  const P = X.p, low = isLow(), SC = 1 / 260, yA = 2.62, AREF = { hub: [1, 1], cr: [] }, SK = ["c", "t0", "G", "ga", "gw"];
  const defS = () => [0, 1, 2, 3].map((p) => ({ c: p ? 3000 : 5600, t0: 0, G: 30, ga: p ? 40 : 30, gw: p ? 80 : 150, Gr: 0 }));
  let seed = newSeed(), isd = newSeed(), A = axGen(seed), T0 = axT0(isd), S = defS(), calB = 0, dacB = 0, covB = 0, recs = [], rv = false;
  let hold = 0, xpV = 700, dirty = true, E = [], ER = [], pk = null, tk = 0, lblK = "";
  const prOf = () => clamp(Math.round(fin(+P.pr, 0)), 0, 3), sdOf = () => (+P.side === 1 ? 1 : 0), xpOf = () => num(P.xp, 500, 1790, 700);
  const phiOf = () => Math.round(num(P.phi, 0, 330, 0) / 30) * 30, blk = () => P.blk === true, gel = () => P.gel !== false, GOf = () => num(P.G, 0, 80, 30);
  const gaOf = () => num(P.ga, 0, 850, 30), gwOf = () => num(P.gw, 4, 200, 100), Tm = () => (blk() ? (prOf() ? 100 : 120) : prOf() ? 250 : 850);
  const sOf = (pr, t) => S[pr].c / 1000 * (t - S[pr].t0) / 2; // c, м/с → мм/мкс
  const sideTxt = (pr, sd) => (pr ? (sd ? "→ баруун суудал" : "← зүүн суудал") : sd ? "баруун торц" : "зүүн торц");
  const dacA = (pr, s) => AKREF[pr] * aAtt(pr, s), refA = (pr) => 100 * dacA(pr, ASREF[pr]) * 10 ** (GOf() / 20);
  const calS = (pr) => { const c = ACV[pr], s1 = pr ? 50 : 100, s2 = pr ? 100 : 200; return [sOf(pr, T0[pr] + 2 * s1 / c), sOf(pr, T0[pr] + 2 * s2 / c), s1, s2]; };
  const xEst = (pr, sd, s) => (pr ? xpOf() + (sd ? 1 : -1) * s * Math.sin(ABETA[pr] * D2R) : sd ? AL - s : s);
  const dbDac = (pr, p) => 20 * Math.log10(p.a / dacA(pr, Math.max(1, ACV[pr] * (p.t - T0[pr]) / 2)));
  function calc() {
    const pr = prOf(), sd = sdOf(), phi = phiOf(), xp = hold ? xpV : xpOf(), bk = blk();
    E = axEch(A, T0[pr], pr, sd, xp, phi, bk, true); ER = P.ref && !bk ? axEch(AREF, T0[pr], pr, sd, xp, phi, false, false) : [];
    pk = axPeak(E, GOf(), gaOf(), gwOf(), gel());
  }
  function covNow() {
    const pr = prOf(), sd = sdOf(); if (blk() || !gel() || !((dacB >> pr) & 1) || GOf() < S[pr].Gr + 4) return 0;
    if (!pr) return (sd ? 16 : 1) | (6 * aAtt(0, AL) * 10 ** (GOf() / 20) >= 20 ? 4 : 0);
    const hit = (hold ? xpV : xpOf()) + (sd ? 1 : -1) * 192 * Math.tan(ABETA[pr] * D2R), u = sd ? AL - hit : hit;
    return u >= 420 && u <= 490 ? (sd ? 8 : 2) : 0;
  }
  const pushS = () => { const s = S[prOf()]; SK.forEach((k) => X.setParam(k, s[k])); };

  /* ---- 3D: суурь ба галзуурууд, дугуйн хос, ПЭП, кабель, дефектоскоп, дээж ---- */
  const baseG = [boxG(10.6, 0.25, 2.8)];
  [-1, 1].forEach((s) => [-0.55, 0.55].forEach((z) => { baseG.push(cylA(0.3, 0.8, "x", s * 785 * SC, 0.55, z, 20), boxG(0.9, 0.3, 0.3, s * 785 * SC, 0.25, z)); }));
  const base = new T.Mesh(mergeG(baseG), own(X, "#475569", { m: 0.45, r: 0.45 })); X.g.add(base); base.receiveShadow = true;
  X.tag(base, "Галзуурт тавиур: дугуйн хосыг эргүүлж тэнхлэгийг бүх талаас нь шалгана");
  const WA = new T.Group(); X.add(WA, 0, yA, 0);
  const half = [[0, 0]].concat(AXR), axPts = half.map(([u, r]) => new T.Vector2(Math.max(0.001, r * SC), (u - AC) * SC))
    .concat(half.slice(0, -1).reverse().map(([u, r]) => new T.Vector2(Math.max(0.001, r * SC), (AC - u) * SC)));
  const axG = new T.LatheGeometry(axPts, 32); axG.rotateZ(-Math.PI / 2);
  const axle = new T.Mesh(axG, own(X, "#a3a8b0", { m: 0.85, r: 0.3 })); WA.add(axle); axle.castShadow = true;
  X.tag(axle, "Тэнхлэг РУ1Ш: хүзүү Ø130 — тоосны хэсэг Ø165 — дугуйн суудал Ø194 — дунд хэсэг Ø172; урт 2294 мм");
  const whM = own(X, "#8f969f", { m: 0.85, r: 0.32, side: true });
  [0, 1].forEach((s) => { const w = new T.Mesh(wheelG(WNEW, 478.5, 70, SC, s, low ? 40 : 56), whM); WA.add(w); w.castShadow = true;
    X.tag(w, "Дугуй (ступица нь дугуйн суудал дээр шахалтаар суусан — суултын ирмэг хэлбэрийн цуурай өгнө)"); });
  const crM = own(X, "#ff1f1f", { e: "#ff0000", ei: 1.4 }); crM.depthTest = false;
  const crk = [0, 1].map(() => { const m = new T.Mesh(new T.BoxGeometry(1, 1, 1), crM); m.renderOrder = 12; m.visible = false; WA.add(m); return m; });
  // ПЭП
  const PR = new T.Group(); X.g.add(PR);
  const p0 = X.cyl(0.11, 0.11, 0.2, "#1e293b", { m: 0.4, r: 0.4 }); p0.position.y = -0.1; const p0g = new T.Group(); p0g.add(p0); PR.add(p0g);
  const pA = new T.Group(); PR.add(pA); pA.add(X.rbox(0.3, 0.16, 0.2, 0.03, "#1e293b", { r: 0.4 }));
  const wedge = X.box(0.3, 0.04, 0.2, "#d97706", { r: 0.5 }); wedge.position.y = -0.04; pA.add(wedge);
  const arw = new T.Mesh(new T.ConeGeometry(0.06, 0.18, 12), X.mat("#facc15", { e: "#facc15", ei: 0.6 })); arw.position.y = 0.26; pA.add(arw);
  X.tag(PR, "ПЭП (хэт авианы хувиргагч): 0° — торцоос дагуу долгион; 38/45/50° — призмтэй, хөндлөн долгион");
  const bmM = own(X, "#ff3b3b", { e: "#ff2020", ei: 1.6, op: 0.7 }); bmM.depthTest = false;
  const legs = [0, 1].map(() => { const m = new T.Mesh(new T.BoxGeometry(1, 1, 1), bmM); m.renderOrder = 11; m.visible = false; X.g.add(m); return m; });
  const setLeg = (m, x1, y1, x2, y2) => { m.visible = true; m.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0); m.rotation.z = Math.atan2(y2 - y1, x2 - x1); m.scale.set(Math.hypot(x2 - x1, y2 - y1), 0.05, 0.05); };
  // кабель — 16 хэсэг (InstancedMesh)
  const NC = 16, cab = imesh(X, new T.CylinderGeometry(0.022, 0.022, 1, 6), X.mat("#111827", { r: 0.6 }), NC), cA = new T.Vector3(), cB = new T.Vector3(), cD = new T.Vector3();
  const CEND = new T.Vector3(-1.9, 5.1, -1.72);
  function cable() {
    const p = PR.position, mx = (p.x + CEND.x) / 2, my = Math.min(p.y, CEND.y) - 0.9, mz = (p.z + CEND.z) / 2 + 0.6;
    const at = (t, v) => { const a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; v.set(a * p.x + b * mx + c * CEND.x, a * (p.y + 0.12) + b * my + c * CEND.y, a * p.z + b * mz + c * CEND.z); };
    for (let i = 0; i < NC; i++) {
      at(i / NC, cA); at((i + 1) / NC, cB); cD.subVectors(cB, cA); const len = cD.length(); cD.normalize();
      _q.setFromUnitVectors(UPV, cD); _m4.compose(cA.add(cB).multiplyScalar(0.5), _q, _s.set(1, len, 1)); cab.setMatrixAt(i, _m4);
    }
    U(cab);
  }
  // дефектоскопын дэлгэц
  const scr = X.screen(4.4, 2.6, { px: 1024, bg: "#06101c" }); scr.mesh.position.set(0, 6.35, -1.8); scr.mesh.rotation.x = -0.1; X.g.add(scr.mesh);
  const fr = X.add(X.box(4.6, 2.85, 0.08, "#1f2937"), 0, 4.93, -1.87); fr.rotation.x = -0.1; X.add(X.box(0.12, 5.0, 0.12, "#334155"), 0, 0, -2.05);
  X.tag(scr.mesh, "Хэт авианы дефектоскоп: A-скан — хэвтээ тэнхлэг хугацаа t, босоо нь далайц; шар — хаалга, улаан тасархай — DAC муруй");
  // тохируулгын дээж
  X.add(X.box(1.3, 0.35, 0.8, "#64748b", { r: 0.7 }), -1.65, 0, 2.05);
  const blkM = X.add(X.box(1.1, 0.4, 0.55, "#b8bec6", { m: 0.85, r: 0.3 }), -1.7, 0.35, 2.05);
  const arc = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.55, 20, 1, false, 0, Math.PI), own(X, "#b8bec6", { m: 0.85, r: 0.3 }));
  arc.rotation.x = Math.PI / 2; arc.position.set(-1.15, 0.55, 2.05); X.g.add(arc);
  X.tag(blkM, "Тохируулгын дээж: 0° — 100 мм зузаан (олон ар цуурай), налуу — R50/R100 нум; жишиг ховил (зарубка) — мэдрэг чанар, DAC");
  // бүсийн хавтан (5) ба бүртгэсэн шинжийн тэмдэг
  const zM = AZU.map((u, i) => { const m = new T.Mesh(new T.BoxGeometry(0.62, 0.05, 0.26), own(X, "#64748b", { r: 0.5 })); m.position.set((u - AC) * SC, 0.25, 1.2); X.g.add(m);
    X.tag(m, `Бүс: ${AZN[i]} — ногоон бол хайлтын мэдрэг чанартай хамрагдсан`); return m; });
  const NI = 24, mk = imesh(X, (() => { const g = new T.ConeGeometry(0.07, 0.2, 10); g.rotateX(Math.PI); return g; })(), X.mat("#ffffff", { r: 0.5 }), NI);
  const cR = X.col("#dc2626"), cG = X.col("#2563eb");
  const lblP = X.label("ПЭП", [0, 4, 0]), lbB = X.label("Тохируулгын дээж", [-1.65, 1.35, 2.05]);
  function updMarks() {
    for (let i = 0; i < NI; i++) { const r = recs[i]; if (!r) { hide(mk, i); continue; } const x = clamp(r.x, 0, AL);
      put(mk, i, (x - AC) * SC, yA + aR(x) * SC + 0.22, 0.22); mk.setColorAt(i, r.k ? cG : cR); }
    U(mk); zM.forEach((m, i) => m.material.color.copy(X.col((covB >> i) & 1 ? "#16a34a" : "#64748b")));
    A.cr.forEach((k, i) => { const m = crk[i]; if (!m) return; const r = aR(k.x) * SC, th = -k.pc * D2R; m.visible = rv;
      m.position.set((k.x - AC) * SC, -r * Math.cos(th), -r * Math.sin(th)); m.rotation.x = th; m.scale.set(0.03, 0.1 + k.h * SC * 4, 0.04 + k.hw / 160); });
    for (let i = A.cr.length; i < 2; i++) crk[i].visible = false;
  }

  /* ---- дэлгэц ба график ---- */
  const N = 200, sig = new Float32Array(N), sigR = new Float32Array(N), NS = low ? 360 : 600, sigS = new Float32Array(NS), sigSR = new Float32Array(NS);
  const nsd = () => (seed ^ (prOf() * 977) ^ (sdOf() * 131) ^ (phiOf() * 7) ^ (Math.round(hold ? xpV : xpOf()) * 3)) | 0;
  function chart() {
    const pr = prOf(), tm = Tm(), ga = gaOf(), gw = gwOf(), G = GOf(), ns = nsd();
    X.chartCfg({ x: "t, мкс", y: "A, % (экраны өндөр)", type: "line", xr: [0, tm], yr: [0, 110],
      series: [{ n: "A-скан", c: "#16a34a" }, { n: "Жишиг (гэмтэлгүй) тэнхлэг", c: "#94a3b8" }, { n: "DAC (жишиг түвшин)", c: "#dc2626" }],
      lines: [{ x: r1(ga), n: "хаалга", c: "#ca8a04" }, { x: r1(Math.min(tm, ga + gw)), n: "хаалганы төгсгөл", c: "#ca8a04" }] });
    axSig(E, tm, N, G, gel(), ns, pr, sig); X.plotSet(0, Array.from(sig, (v, i) => [r1(i * tm / (N - 1)), r1(v)]));
    if (ER.length) { axSig(ER, tm, N, G, gel(), ns + 1, pr, sigR); X.plotSet(1, Array.from(sigR, (v, i) => [r1(i * tm / (N - 1)), r1(v)])); } else X.plotSet(1, []);
    if ((dacB >> pr) & 1 && !blk()) {
      const d = [], g = 10 ** (G / 20), t0 = T0[pr];
      for (let i = 1; i <= 40; i++) { const t = t0 + (tm - t0) * i / 40; d.push([r1(t), r1(Math.min(110, 100 * dacA(pr, ACV[pr] * (t - t0) / 2) * g))]); }
      X.plotSet(2, d);
    } else X.plotSet(2, []);
  }
  function drawScr() {
    const pr = prOf(), tm = Tm(), G = GOf(), ga = gaOf(), gw = gwOf(), sd = sdOf(), dk = (dacB >> pr) & 1 && !blk();
    axSig(E, tm, NS, G, gel(), (tk * 7919) | 0, pr, sigS);
    scr.set((c, W, H) => {
      const x0 = 46, x1 = W - 330, y0 = 70, y1 = H - 44, px = (t) => x0 + (x1 - x0) * t / tm, py = (a) => y1 - (y1 - y0) * a / 110;
      txt(c, `ПЭП ${APN[pr]} · ${blk() ? "тохируулгын дээж" : sideTxt(pr, sd)}${gel() ? "" : " · ТОС АЛГА"}`, 20, 34, { f: F(34, 800), c: gel() ? "#e2e8f0" : "#f87171" });
      for (let k = 0; k <= 10; k++) line2(c, [[px(tm * k / 10), y0], [px(tm * k / 10), y1]], "#12233a", 1);
      for (let a = 0; a <= 100; a += 20) line2(c, [[x0, py(a)], [x1, py(a)]], a ? "#12233a" : "#334155", a ? 1 : 2);
      for (let k = 0; k <= 5; k++) txt(c, String(Math.round(tm * k / 5)), px(tm * k / 5), y1 + 22, { f: F(22, 600), c: "#64748b", a: "center" });
      if (dk) { const pts = []; for (let i = 0; i <= 60; i++) { const t = T0[pr] + (tm - T0[pr]) * i / 60; pts.push([px(t), py(Math.min(108, 100 * dacA(pr, ACV[pr] * (t - T0[pr]) / 2) * 10 ** (G / 20)))]); }
        line2(c, pts, "#f87171", 2, [8, 6]); }
      if (ER.length) { axSig(ER, tm, NS, G, gel(), (tk * 7919 + 1) | 0, pr, sigSR); const pr2 = [];
        for (let i = 0; i < NS; i++) pr2.push([px(i * tm / (NS - 1)), py(sigSR[i])]); line2(c, pr2, "#94a3b8", 2); }
      const pts = []; for (let i = 0; i < NS; i++) pts.push([px(i * tm / (NS - 1)), py(sigS[i])]); line2(c, pts, "#4ade80", 2);
      const gx0 = px(Math.min(tm, ga)), gx1 = px(Math.min(tm, ga + gw)); line2(c, [[gx0, py(20) - 8], [gx0, py(20)], [gx1, py(20)], [gx1, py(20) - 8]], "#facc15", 4);
      if (pk) { const xx = px(pk.t), yy = py(Math.min(105, pk.A)); c.fillStyle = "#facc15"; c.beginPath(); c.arc(xx, yy, 7, 0, TAU); c.fill(); }
      const s = pk ? sOf(pr, pk.t) : NaN, b = ABETA[pr] * D2R, db = pk && dk && pk.A <= 100 ? dbDac(pr, pk) : NaN;
      const kv = [["Өсгөлт", `${nf(G, 0)} дБ`], ["t", pk ? `${nf(pk.t, 1)} мкс` : "—"], ["s", pk ? `${nf(s, 1)} мм` : "—"],
        pr ? ["Гүн", pk ? `${nf(s * Math.cos(b), 0)} мм` : "—"] : ["x", pk && !blk() ? `${nf(xEst(0, sd, s), 0)} мм` : "—"],
        pr ? ["Зай", pk ? `${nf(s * Math.sin(b), 0)} мм` : "—"] : ["c", `${nf(S[0].c, 0)}`], ["A", pk ? (pk.A > 100 ? "> 100 %" : `${nf(pk.A, 0)} %`) : "—"],
        ["ΔDAC", Number.isFinite(db) ? `${db >= 0 ? "+" : ""}${nf(db, 1)} дБ` : "—", Number.isFinite(db) && db >= -6]];
      kv.forEach(([a, v, bad], i) => { txt(c, a, W - 312, 92 + i * 72, { f: F(28, 700), c: "#94a3b8" });
        txt(c, v, W - 16, 92 + i * 72, { f: FM(32, 800), c: bad ? "#f87171" : "#f8fafc", a: "right" }); });
    });
  }
  function refresh() { calc(); const nb = covB | covNow(); if (nb !== covB) { covB = nb; X.note(`Хамрагдсан бүс: ${pop(covB)}/5`); } chart(); updMarks(); dirty = true; }

  /* ---- үйлдэл ---- */
  function record(k) {
    const pr = prOf(), sd = sdOf();
    if (blk()) { X.note("ПЭП дээж дээр байна — «ПЭП тохируулгын дээж дээр»-ийг унтраана уу", true); return; }
    if (!gel()) { X.note("Контакт тосгүй — дуу тэнхлэгт орохгүй, дэлгэц дээр зөвхөн импульс", true); return; }
    if (!pk || pk.A < 10) { X.note("Хаалган дотор цуурай алга (≥ 10 %) — хаалгыг цуурай дээр байрлуулна уу", true); return; }
    if (recs.length >= NI) { X.note(`Бичлэг ${NI}-с хэтрэхгүй`, true); return; }
    const s = sOf(pr, pk.t), x = Math.round(xEst(pr, sd, s)), db = (dacB >> pr) & 1 && pk.A <= 100 ? dbDac(pr, pk) : NaN, b = ABETA[pr] * D2R;
    recs.push({ k, id: pk.id, x, p: pr });
    X.row([k ? "Хэлбэрийн цуурай" : "Ан цав (гологдлын шинж)", `${APN[pr]} ${sideTxt(pr, sd)}`, pr ? `x ${xpOf()}, φ ${phiOf()}°` : `торц, φ ${phiOf()}°`, +nf(pk.t, 1), +nf(s, 1), x,
      Math.round(Math.min(100, pk.A)), Number.isFinite(db) ? +nf(db, 1) : "—", pr ? `гүн ≈ ${nf(s * Math.cos(b), 0)} мм, зай ≈ ${nf(s * Math.sin(b), 0)} мм` : "торцоос дагуу"]);
    X.note(`Бүртгэв: ${k ? "хэлбэрийн цуурай" : "ан цав"}, x ≈ ${x} мм (зүүн торцоос)`); updMarks(); X.step(3);
  }
  function summary() {
    const cr = A.cr, fnd = cr.map((k, i) => recs.find((r) => !r.k && r.id === 100 + i && Math.abs(r.x - k.x) <= 10));
    const nF = fnd.filter(Boolean).length, fc = recs.filter((r) => !r.k && r.id < 100).length, nz = pop(covB);
    const tv = cr.length ? 2 : 1, dv = clamp(Math.round(fin(+P.dec, 0)), 0, 2), okD = dv === tv;
    const sDet = cr.length ? Math.round(25 * nF / cr.length) : fc ? 0 : 25, sF = Math.max(0, 10 - 5 * fc);
    let sc = (calB & 1 ? 10 : 0) + (calB & 14 ? 10 : 0) + (dacB & 1 ? 5 : 0) + (dacB & 14 ? 5 : 0) + 4 * nz + sDet + sF + (okD ? 15 : 0);
    if (cr.length && dv === 1) sc = Math.min(sc, 40);
    rv = true; updMarks();
    const ck = (b) => (b ? "✓" : "✗"), V = ["— сонгоогүй", "тэнцэнэ", "гологдол"];
    X.result(`<b>Тэнхлэгийн хэт авианы шалгалт — ${sc}/100</b><br>${ck(calB & 1)} 0° ПЭП-ийн тохируулга c, t₀ (10) · ${ck(calB & 14)} Налуу ПЭП-ийн тохируулга (10) · ` +
      `${ck((dacB & 1) && (dacB & 14))} Мэдрэг чанар, DAC (10) · ${ck(nz === 5)} Бүсийн хамралт ${nz}/5 (20) · ${ck(sDet === 25)} Ан цав илрүүлж байршлыг ±10 мм-т тогтоосон (25) · ` +
      `${ck(!fc)} Хуурамч ан цав: ${fc} (10) · ${ck(okD)} Шийдвэр: таны «${V[dv]}», зөв «${V[tv]}» (15)` +
      (cr.length && dv === 1 ? "<br><b>Ан цавтай тэнхлэгийг тэнцүүлсэн — оноо 40-өөс хэтрэхгүй.</b>" : "") + "<br>Жинхэнэ байдал: " +
      (cr.length ? cr.map((k, i) => `${ACRN[k.t]} — x = ${k.x} мм (${k.q ? "баруун" : "зүүн"}), гүн ≈ ${nf(k.h, 0)} мм, φ ≈ ${k.pc}° ${fnd[i] ? `✓ (таны x ${fnd[i].x})` : "✗ илрээгүй"}`).join("; ")
        : "ан цавгүй тэнхлэг") + `. Ступицын суултын цуурайн хүч: ${nf(A.hub[0], 2)} / ${nf(A.hub[1], 2)} (жишигтэй харьцуулахад). ПЭП-ийн жинхэнэ t₀: ${T0.map((v, i) => `${APN[i]} ${nf(v, 2)}`).join(", ")} мкс.`);
    X.step(4);
  }

  const g8 = gate(8);
  const I = {
    title: "Тэнхлэгийн хэт авианы шалгалт: A-скан, тохируулга, DAC, ан цав ба хэлбэрийн цуурай",
    goal: "Вагоны дугуйн хосын тэнхлэгийг (РУ1Ш) <b>хэт авианы цуурай аргаар</b> шалгах: тохируулгын дээж дээр дууны хурд c ба ПЭП-ийн саатал t₀-ийг тааруулах, " +
      "<b>мэдрэг чанар (DAC)</b> тогтоох; 0° ПЭП-ээр торцоос хүзүү ба бүх тэнхлэгийг (ар цуурай), 38/45/50° ПЭП-ээр дунд хэсгээс <b>дугуйн суудал</b>-ыг сканнердах; " +
      "цуурайн хугацаанаас <b>s = c·t/2</b>, гүн ба байршлыг тооцох; ступицын ирмэг, галтелийн <b>хэлбэрийн цуурай</b>-г ан цаваас ялгаж <b>тэнцэх / гологдох</b> шийдвэр гаргах.",
    kit: ["Хэт авианы дефектоскоп (A-скан, хаалга, DAC)", "ПЭП 0° (2.5 МГц, дагуу долгион 5920 м/с)", "Налуу ПЭП 38°, 45°, 50° (хөндлөн долгион 3230 м/с, призмтэй)",
      "Тохируулгын дээж: 100 мм зузаан, R50/R100 нум, жишиг ховил", "Контакт тос (гель)", "Жишиг (гэмтэлгүй) тэнхлэгийн бичлэг", "Галзуурт тавиур — тэнхлэгийг 30°-аар эргүүлнэ"],
    theory: "<p><b>Цуурай арга:</b> ПЭП богино импульс илгээж, ойсон цуурайг хүлээн авна. Дууны зам <b>s = c·(t − t₀)/2</b>; t₀ — ПЭП-ийн (призм, хамгаалах давхарга) саатал. " +
      "Ганд дагуу долгион <b>c<sub>L</sub> = 5920 м/с</b>, хөндлөн долгион <b>c<sub>T</sub> = 3230 м/с</b>. Налуу ПЭП-д: гүн <b>h = s·cos β</b>, гадаргын дагуух зай <b>X = s·sin β</b>.</p>" +
      "<p><b>Тохируулга:</b> мэдэгдэх зайтай хоёр цуурай (0°: 100 ба 200 мм; налуу: R50 ба R100) нь хоёр тэгшитгэл өгнө — t₀ хоёуланг нь зэрэг шилжүүлж, c масштабыг өөрчилнө. " +
      "<b>Мэдрэг чанар:</b> жишиг ховилын цуурайг экраны 50 %-д тааруулж DAC (зай–далайцын муруй) бүртгэнэ; хайлт +6 дБ-ээр (сургалтын: ≥ жишиг + 4 дБ), " +
      "DAC − 6 дБ-ээс дээш шинжийг үнэлнэ (сургалтын түвшин).</p>" +
      "<p><b>Хэлбэрийн цуурай:</b> хүзүүний галтель, суудлын ирмэг, <b>ступицын суултын ирмэг</b> нь гэмтэлгүй тэнхлэгт ч цуурай өгнө — байршил нь зураг төслөөр мэдэгдэнэ, " +
      "тэнхлэгийг эргүүлэхэд далайц бараг өөрчлөгдөхгүй, жишиг тэнхлэгт ч гарна. <b>Ан цав</b> — тодорхой өнцгийн мужид л гарч, жишигт байхгүй, ихэвчлэн ступицын ирмэгээс " +
      "10–50 мм дотор (суудлын ядаргааны ан цав) эсвэл хүзүүнд. <b>Тэнхлэгт хөндлөн ан цав илэрвэл тэнхлэг гологдол</b> — гагнах, зорж арилгахыг хориглоно.</p>" +
      "<p>0° ПЭП нь хүзүүний ан цавыг сайн илрүүлэх боловч ступицын доорх жижиг ан цавд мэдрэг чанар хүрэлцэхгүй — тиймээс дунд хэсгээс налуу ПЭП-ээр сканнердана. " +
      "Цуурайн далайц, сулрал, хуурамч шинжийн хүч — загварын (сургалтын) утга.</p>",
    safety: "Дугуйн хосыг галзуурт тавиур дээр тогтоож, эргүүлэх үед гараа дугуй–галзуурын завсарт хийхгүй; гадаргууг зэв, будгаас цэвэрлэж контакт тос түрхэнэ; " +
      "ажлын өмнө ба 4 цаг тутамд (сургалтын) тохируулгын дээжээр мэдрэг чанарыг шалгана; гологдсон тэнхлэгийг тэмдэглэж тусгаарлана.",
    steps: ["Дээж дээр: c ба t₀-ийг тааруулж «Тохируулга бүртгэх», жишиг цуурайг 50 % болгож «DAC бүртгэх» (0° ба налуу ПЭП тус бүрд)",
      "0° ПЭП-ээр хоёр торцоос хайлтын мэдрэг чанараар (DAC + 4…6 дБ) — хүзүү, ар цуурай", "Налуу ПЭП-ээр дунд хэсгээс зүүн ба баруун дугуйн суудал руу сканнердах (◀ ▶, эргэлт φ)",
      "Хаалгаар цуурайг сонгож жишиг тэнхлэг, эргэлттэй харьцуулан «Ан цав» / «Хэлбэрийн» гэж бүртгэх", "Шийдвэр сонгож «Дүгнэлт»"],
    params: [
      { k: "pr", n: "ПЭП", opts: [[0, "0° — торцоос, дагуу долгион"], [1, "38° налуу, хөндлөн долгион"], [2, "45° налуу, хөндлөн долгион"], [3, "50° налуу, хөндлөн долгион"]], v: 0 },
      { k: "side", n: "Торц / туяаны чиглэл", opts: [[0, "Зүүн"], [1, "Баруун"]], v: 0 },
      { k: "xp", n: "Налуу ПЭП-ийн байрлал (зүүн торцоос)", u: "мм", min: 500, max: 1790, step: 5, v: 700 },
      { k: "phi", n: "Тэнхлэгийн эргэлт φ", u: "°", min: 0, max: 330, step: 30, v: 0 },
      { k: "G", n: "Өсгөлт", u: "дБ", min: 0, max: 80, step: 1, v: 30 },
      { k: "c", n: "Дууны хурд c (тохиргоо)", u: "м/с", min: 2500, max: 6500, step: 5, v: 5600 },
      { k: "t0", n: "ПЭП-ийн саатал t₀ (тохиргоо)", u: "мкс", min: 0, max: 15, step: 0.05, v: 0 },
      { k: "ga", n: "Хаалга: эхлэл", u: "мкс", min: 0, max: 850, step: 1, v: 30 },
      { k: "gw", n: "Хаалга: өргөн", u: "мкс", min: 4, max: 200, step: 1, v: 150 },
      { k: "blk", n: "ПЭП тохируулгын дээж дээр", v: true },
      { k: "gel", n: "Контакт тос (гель)", v: true },
      { k: "ref", n: "Жишиг тэнхлэгийн A-скан давхарлах", v: false },
      { k: "dec", n: "Шийдвэр", opts: [[0, "— сонгоогүй"], [1, "Тэнцэнэ — ашиглалтад"], [2, "Гологдол — тэнхлэг солих"]], v: 0 },
    ],
    actions: [{ k: "cal", n: "Тохируулга бүртгэх", icon: "check", pri: true }, { k: "dac", n: "DAC бүртгэх", icon: "rec" },
      { k: "ml", n: "◀ ПЭП", icon: "arrow", hold: true }, { k: "mr", n: "ПЭП ▶", icon: "arrow", hold: true },
      { k: "rc", n: "Ан цав гэж бүртгэх", icon: "zap" }, { k: "rg", n: "Хэлбэрийн цуурай гэж бүртгэх", icon: "tag" },
      { k: "sum", n: "Дүгнэлт", icon: "check" }, { k: "new", n: "Дараагийн тэнхлэг", icon: "shuffle" }],
    chart: { x: "t, мкс", y: "A, %", type: "line", series: [{ n: "A-скан", c: "#16a34a" }, { n: "Жишиг тэнхлэг", c: "#94a3b8" }, { n: "DAC", c: "#dc2626" }] },
    cols: ["Бичлэг", "ПЭП", "Байрлал", "t, мкс", "s, мм", "x (зүүн торцоос), мм", "A, %", "DAC-аас, дБ", "Тайлбар"],
    view: { pos: [0.3, 6.2, 13.4], target: [0, 3.4, 0] },
    reset() {
      seed = newSeed(); isd = newSeed(); A = axGen(seed); T0 = axT0(isd); S = defS(); calB = dacB = covB = 0; recs = []; rv = false; hold = 0;
      pushS(); X.clearRows(); X.result(null); refresh();
    },
    onParam(k) {
      if (k === "pr") pushS(); else if (SK.includes(k)) S[prOf()][k] = num(P[k], -1e6, 1e6, S[prOf()][k]);
      if (k === "xp") xpV = xpOf();
      refresh();
      if (k === "blk" || k === "c" || k === "t0") X.step(0); else if (k === "dec") X.step(4); else if (k === "pr" || k === "side" || k === "xp" || k === "phi") X.step(prOf() ? 2 : 1);
    },
    onAction(k, on) {
      const pr = prOf();
      if (k === "ml" || k === "mr") {
        if (on === false) { if (hold) { hold = 0; X.setParam("xp", Math.round(xpV / 5) * 5); refresh(); } return; }
        if (!pr || blk()) { X.note("Налуу ПЭП-ийг тэнхлэгийн дунд хэсгээр хөдөлгөнө (ПЭП 38/45/50°, дээжээс буулгана)", true); return; }
        xpV = xpOf(); hold = k === "ml" ? -1 : 1; return;
      }
      if (k === "cal") {
        if (!blk()) { X.note("Эхлээд ПЭП-ийг тохируулгын дээж дээр тавина уу", true); return; }
        const [a, b, s1, s2] = calS(pr), ok = Math.abs(a - s1) <= 1 && Math.abs(b - s2) <= 1;
        if (ok) calB |= 1 << pr;
        X.row(["Тохируулга", APN[pr], "дээж", "—", `${nf(a, 1)} / ${nf(b, 1)}`, "—", "—", "—", `c = ${nf(S[pr].c, 0)} м/с, t₀ = ${nf(S[pr].t0, 2)} мкс — ${ok ? "✓ нормд" : `✗ (${s1}/${s2} мм ±1 байх ёстой)`}`]);
        X.note(ok ? `${APN[pr]} ПЭП тохируулагдав` : `Дээжийн цуурай ${nf(a, 1)} / ${nf(b, 1)} мм — ${s1} / ${s2} мм болтол c, t₀-ийг тааруулна уу`, !ok); X.step(0);
      } else if (k === "dac") {
        if (!blk()) { X.note("DAC-ийг тохируулгын дээжийн жишиг ховилоор бүртгэнэ — ПЭП-ийг дээж дээр тавина уу", true); return; }
        const a = refA(pr), ok = a >= 45 && a <= 55;
        if (ok) { dacB |= 1 << pr; S[pr].Gr = GOf(); }
        X.row(["DAC (мэдрэг чанар)", APN[pr], "дээж", "—", ASREF[pr], "—", Math.round(Math.min(100, a)), "—",
          ok ? `жишиг өсгөлт ${nf(GOf(), 0)} дБ; хайлт ≥ ${nf(GOf() + 4, 0)} дБ` : "✗ жишиг цуурай 45–55 % байх ёстой"]);
        X.note(ok ? `DAC бүртгэв: жишиг ${nf(GOf(), 0)} дБ — хайлтад +6 дБ` : `Жишиг ховилын цуурай ${nf(a, 0)} % — өсгөлтөөр 50 % (45–55) болгоно уу`, !ok); refresh(); X.step(0);
      } else if (k === "rc" || k === "rg") record(k === "rg" ? 1 : 0);
      else if (k === "sum") summary();
      else if (k === "new") { seed = newSeed(); A = axGen(seed); recs = []; covB = 0; rv = false; X.clearRows(); X.result(null); X.setParam("dec", 0); refresh();
        X.note("Дараагийн тэнхлэг тавиур дээр — тохируулга, DAC хадгалагдсан"); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); tk += dt; const pr = prOf(), sd = sdOf(), bk = blk(), g = g8(dt);
      if (hold) { xpV = clamp(xpV + hold * 90 * dt, 500, 1790); if (g) { X.setParam("xp", Math.round(xpV / 5) * 5); refresh(); } }
      const xp = hold ? xpV : xpOf(), k6 = Math.min(1, dt * 7);
      let tx, ty, tz = 0, rz = 0;
      if (bk) { tx = pr ? -1.8 : -2.0; ty = 0.75 + (pr ? 0.04 : 0.1); tz = 2.05; }
      else if (!pr) { tx = (sd ? 1 : -1) * (AC * SC + 0.1); ty = yA; rz = sd ? -Math.PI / 2 : Math.PI / 2; }
      else { tx = (xp - AC) * SC; ty = yA + aR(xp) * SC + 0.04; }
      PR.position.x += (tx - PR.position.x) * k6; PR.position.y += (ty - PR.position.y) * k6; PR.position.z += (tz - PR.position.z) * k6; PR.rotation.z = rz;
      p0g.visible = !pr; pA.visible = !!pr; arw.rotation.z = sd ? -Math.PI / 2 : Math.PI / 2; arw.position.x = sd ? 0.12 : -0.12; arw.position.y = 0.16;
      WA.rotation.x += (phiOf() * D2R - WA.rotation.x) * k6;
      legs.forEach((m) => (m.visible = false));
      if (!bk && gel()) {
        if (!pr) { const xe = (sd ? 1 : -1) * AC * SC; setLeg(legs[0], xe, yA, -xe, yA); }
        else { const b = ABETA[pr] * D2R, dir = sd ? 1 : -1, r0 = aR(xp), hx = xp + dir * 2 * r0 * Math.tan(b), r1b = aR(hx), x1 = (xp - AC) * SC, x2 = (hx - AC) * SC;
          setLeg(legs[0], x1, yA + r0 * SC, x2, yA - r1b * SC); setLeg(legs[1], x2, yA - r1b * SC, x2 + (x2 - x1) * 0.6, yA - r1b * SC + (r0 + r1b) * SC * 0.6); }
        bmM.opacity = 0.55 + 0.35 * (0.5 + 0.5 * Math.sin(tk * 10));
      }
      cable();
      const lk = `${pr}${sd}${bk}`; if (lk !== lblK) { lblK = lk; lblP.set(`ПЭП ${APN[pr]} · ${bk ? "дээж дээр" : sideTxt(pr, sd)}`); lbB.show(!bk); }
      lblP.pos[0] = PR.position.x; lblP.pos[1] = PR.position.y + 0.55; lblP.pos[2] = PR.position.z;
      if (g || dirty) { dirty = false; drawScr(); }
    },
    read() {
      const pr = prOf(), sd = sdOf(), bk = blk(), s = pk ? sOf(pr, pk.t) : NaN, b = ABETA[pr] * D2R, dk = (dacB >> pr) & 1;
      const db = pk && dk && !bk && pk.A <= 100 ? dbDac(pr, pk) : NaN, cs = calS(pr);
      return [["ПЭП", `${APN[pr]} · ${bk ? "дээж" : sideTxt(pr, sd)}`], ["Байрлал", bk ? "тохируулгын дээж" : pr ? `x ${nf(hold ? xpV : xpOf(), 0)} мм · φ ${phiOf()}°` : `торц · φ ${phiOf()}°`],
        ["Өсгөлт", `${nf(GOf(), 0)}${dk ? ` (жишиг ${nf(S[pr].Gr, 0)})` : ""}`, "дБ"], ["Хаалганд t", pk ? nf(pk.t, 1) : "—", "мкс"], ["s = c(t−t₀)/2", pk ? nf(s, 1) : "—", "мм"],
        pr ? ["Гүн / зай", pk ? `${nf(s * Math.cos(b), 0)} / ${nf(s * Math.sin(b), 0)}` : "—", "мм"] : ["x (зүүн торцоос)", pk && !bk ? nf(xEst(0, sd, s), 0) : "—", "мм"],
        bk ? ["Жишиг ховил", `${nf(Math.min(108, refA(pr)), 0)} %`] : ["Далайц", pk ? (pk.A > 100 ? "> 100 %" : `${nf(pk.A, 0)} %${Number.isFinite(db) ? ` · DAC ${db >= 0 ? "+" : ""}${nf(db, 1)}` : ""}`) : "—"],
        bk ? ["Дээж s₁ / s₂", `${nf(cs[0], 1)} / ${nf(cs[1], 1)}`, "мм"] : ["Хамрагдсан бүс", `${pop(covB)}/5`],
        ["Тохируулга / DAC", `0° ${calB & 1 ? "✓" : "✗"}/${dacB & 1 ? "✓" : "✗"} · нал. ${calB & 14 ? "✓" : "✗"}/${dacB & 14 ? "✓" : "✗"}`]];
    },
    busy: () => hold !== 0,
    snap: () => ({ sd: seed, is: isd, S: S.map((s) => [s.c, s.t0, s.G, s.ga, s.gw, s.Gr]), cb: calB, db: dacB, cv: covB, rc: recs.map((r) => [r.k, r.id, r.x, r.p]), rv }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = (num(s.sd, 1, 4294967295, seed) >>> 0) || 1; isd = (num(s.is, 1, 4294967295, isd) >>> 0) || 1; A = axGen(seed); T0 = axT0(isd); hold = 0;
      const lim = [[2500, 6500], [0, 15], [0, 80], [0, 850], [4, 200], [0, 80]], d = defS();
      S = d.map((q, i) => { const a = Array.isArray(s.S) && Array.isArray(s.S[i]) ? s.S[i] : []; const v = ["c", "t0", "G", "ga", "gw", "Gr"].map((kk, j) => num(a[j], lim[j][0], lim[j][1], q[kk]));
        return { c: v[0], t0: v[1], G: v[2], ga: v[3], gw: v[4], Gr: v[5] }; });
      calB = Math.round(num(s.cb, 0, 15, 0)); dacB = Math.round(num(s.db, 0, 15, 0)); covB = Math.round(num(s.cv, 0, 31, 0)); rv = s.rv === true;
      recs = (Array.isArray(s.rc) ? s.rc.slice(0, NI) : []).filter(Array.isArray)
        .map((r) => ({ k: r[0] === 1 ? 1 : 0, id: Math.round(num(r[1], -3, 210, -1)), x: Math.round(num(r[2], -500, 2800, 0)), p: Math.round(num(r[3], 0, 3, 0)) }));
      pushS(); xpV = xpOf(); refresh();
    },
    dispose() {},
  };
  return I;
};

/* ======================= bog — тэргэнцрийн (18-100) засварын шугам ба угсралтын дараах тохируулга ======================= */
const BNM = ["Угаах", "Задлах", "Эд анги шалгах", "Засварлах", "Угсрах", "Хэмжих, тохируулах", "Будах"];
const BSH = ["Угаах", "Задлах", "Шалгах", "Засвар", "Угсрах", "Хэмжих", "Будах"];
const BNH = [0.5, 1.5, 1.0, 2.0, 1.8, 0.6, 0.5]; // хүн·цаг / тэргэнцэр (сургалтын)
const BJ = 40, BW = 8, BTS = 30; // ажлын тоо; халаалт, цаг (ээлжийн эхэнд шугам дүүрэн); 1 ээлж = 30 с хөдөлгөөн
const BSM = [new Float64Array(BJ * 7), new Float64Array(BJ * 7), new Float64Array(BJ * 7)];
function bogJobs(seed) {
  const r = rng(seed ^ 0x3b0c), J = [];
  for (let j = 0; j < BJ; j++) {
    const f = BNH.map(() => 0.85 + 0.35 * r()), x = [0, 0, 0, 0, 0, 0, 0], fd = [];
    if (r() < 0.3) { x[3] += 0.8; fd.push("дугуйн хос солих"); }
    if (r() < 0.12) { x[3] += 1.5; x[4] += 0.4; fd.push("хажуугийн рам солих"); }
    if (r() < 0.2) { x[4] += 0.3; fd.push("пүрш солих"); }
    J.push({ p: f.map((v, i) => BNH[i] * v + x[i]), fd });
  }
  return J;
}
// цуваа шугам, байрлал хоорондын буфер B (үйлчилгээний дараах блоклолт): S эхлэх, C дуусах, D гарах (цаг; ээлж [0, H])
function bogRun(J, w, B, H, M = BSM) {
  const [S, C, D] = M; let out = 0;
  for (let j = 0; j < BJ; j++) for (let i = 0; i < 7; i++) {
    const k = j * 7 + i, arr = i ? D[k - 1] : -BW, free = j ? D[k - 7] : -BW;
    S[k] = Math.max(arr, free); C[k] = S[k] + J[j].p[i] / w[i];
    D[k] = i < 6 && j - B - 1 >= 0 ? Math.max(C[k], S[(j - B - 1) * 7 + i + 1]) : C[k];
    if (i === 6 && C[k] > 0 && C[k] <= H) out++;
  }
  return out;
}
function bogTask(seed) {
  const r = rng(seed ^ 0x77aa), J = bogJobs(seed), crew = 11 + Math.floor(r() * 4), H = r() < 0.6 ? 8 : 12, byW = new Array(22).fill(0), w = [1, 1, 1, 1, 1, 1, 1];
  for (let k = 0; k < 2187; k++) {
    let q = k, sw = 0; for (let i = 0; i < 7; i++) { w[i] = 1 + (q % 3); q = Math.floor(q / 3); sw += w[i]; }
    if (sw <= crew) byW[sw] = Math.max(byW[sw], bogRun(J, w, 1, H));
  }
  for (let i = 8; i < 22; i++) byW[i] = Math.max(byW[i], byW[i - 1]);
  const dem = Math.max(3, byW[crew] - (r() < 0.5 ? 0 : 1)); let minW = crew; for (let i = 7; i <= crew; i++) if (byW[i] >= dem) { minW = i; break; }
  const mnh = BNH.map((_, i) => J.reduce((a, j) => a + j.p[i], 0) / BJ);
  return { J, crew, H, dem, minW, mnh };
}
function bogAdj(seed) {
  const r = rng(seed ^ 0x5e11), D = Math.round(880 + r() * 60), sp = r1(r() * 6), wc = r1(r() * 4);
  const e = [0, 1, 2, 3].map(() => (r() < 0.3 ? (r() < 0.5 ? Math.round(9 + r() * 4) : -Math.round(13 + r() * 4)) : Math.round(-6 + r() * 11)));
  return { D, sp, wc, H0: Math.round(1060 - (957 - D) / 2 - sp - wc), g: [Math.round(4 + r() * 10), Math.round(4 + r() * 10)], e, en: e.map(() => Math.round(-3 + r() * 6)) };
}
const hhmm = (h) => { if (!Number.isFinite(h)) return "—"; const m = Math.max(0, Math.round(h * 60)); return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
const wOk = (v) => v <= 8 && v >= -12, sgn = (v) => (v > 0 ? "+" : "") + nf(v, 0);

M.bog = (X) => {
  const P = X.p, low = isLow(), ZL = -2.35, SX = BSH.map((_, i) => -6 + i * 2), KB = 0.002, ZB = 0.6, YR = 0.3, YW = YR + 478 * KB, EX = 4 * KB;
  const SM = [new Float64Array(BJ * 7), new Float64Array(BJ * 7), new Float64Array(BJ * 7)];
  let seed = newSeed(), TK = bogTask(seed), AD = bogAdj(seed), al = [1, 1, 1, 1, 1, 1, 1], run = null, out = 0, rp = 0, e = AD.e.slice(), me = false, mv = false, rowsDone = false, dirty = true;
  const stOf = () => clamp(Math.round(fin(+P.st, 0)), 0, 6), bufOf = () => clamp(Math.round(fin(+P.buf, 1)), 0, 2), ph = () => (+P.ph === 1 ? 1 : 0);
  const cpOf = () => clamp(Math.round(fin(+P.cp, 0) / 2) * 2, 0, 12), slOf = () => clamp(Math.round(fin(+P.sl, 0)), 0, 12), srOf = () => clamp(Math.round(fin(+P.sr, 0)), 0, 12);
  const wdOf = () => clamp(Math.round(fin(+P.wd, 0)), 0, 3), sumW = () => al.reduce((a, b) => a + b, 0);
  const pSt = (i) => TK.mnh[i] / al[i], bott = () => { let b = 0; for (let i = 1; i < 7; i++) if (pSt(i) > pSt(b)) b = i; return b; };
  const Hc = () => AD.H0 + cpOf(), gap = (s) => AD.g[s] + cpOf() - (s ? srOf() : slOf());
  const sched = () => { out = bogRun(TK.J, al, bufOf(), TK.H, SM); dirty = true; };
  function startRun(t = 0) { sched(); run = { t: clamp(t, 0, TK.H) }; rowsDone = run.t >= TK.H; }
  const doneAt = (t) => { let n = 0; for (let j = 0; j < BJ; j++) { const c = SM[1][j * 7 + 6]; if (c > 0 && c <= t) n++; } return n; };

  /* ---- 3D: А — засварын шугам (жижиг масштаб 1:25) ---- */
  const GL = new T.Group(); X.g.add(GL);
  const lg = [boxG(15.8, 0.04, 2.0, 0, 0, ZL)]; SX.forEach((x) => lg.push(boxG(1.6, 0.07, 1.4, x, 0.04, ZL)));
  [-7.2, 7.2].forEach((x) => lg.push(boxG(0.18, 2.6, 0.18, x, 0, ZL - 0.9), boxG(0.18, 2.6, 0.18, x, 0, ZL + 0.9)));
  lg.push(boxG(14.6, 0.16, 0.16, 0, 2.6, ZL - 0.9), boxG(14.6, 0.16, 0.16, 0, 2.6, ZL + 0.9));
  SX.forEach((x) => lg.push(boxG(0.05, 1.2, 0.05, x + 0.8, 0, ZL - 0.75)));
  const line = new T.Mesh(mergeG(lg), own(X, "#475569", { m: 0.35, r: 0.55 })); GL.add(line); line.receiveShadow = true;
  X.tag(line, "Тэргэнцрийн засварын урсгал шугам: 7 байрлал, кран-балк; тэргэнцэр зүүнээс баруун тийш шилжинэ");
  const booth = new T.Mesh(new T.BoxGeometry(1.7, 1.5, 1.5), own(X, "#7dd3fc", { op: 0.16 })); booth.position.set(SX[0], 0.8, ZL); GL.add(booth);
  const pbooth = new T.Mesh(new T.BoxGeometry(1.7, 1.5, 1.5), own(X, "#fde68a", { op: 0.16 })); pbooth.position.set(SX[6], 0.8, ZL); GL.add(pbooth);
  const KM = 0.0004, mg = [];
  [-1, 1].forEach((sx) => { mg.push(cylA(0.035, 2294 * KM, "z", sx * 925 * KM, 0.19, 0, 10)); [-1, 1].forEach((sz) => mg.push(cylA(478 * KM, 0.06, "z", sx * 925 * KM, 0.19, sz * 790 * KM, 18))); });
  [-1, 1].forEach((sz) => mg.push(boxG(1.05, 0.16, 0.07, 0, 0.16, sz * 0.41))); mg.push(boxG(0.24, 0.12, 0.95, 0, 0.24, 0));
  const mini = imesh(X, mergeG(mg), X.mat("#ffffff", { m: 0.5, r: 0.5 }), 26, GL), CST = ["#6b4f3a", "#7c8591", "#7c8591", "#8a939d", "#8a939d", "#8a939d", "#20262e"].map((c) => X.col(c));
  const NWK = 21, wB = imesh(X, cylG(0.1, 0.5), X.mat("#f97316", { r: 0.6 }), NWK, GL), wH = imesh(X, new T.SphereGeometry(0.1, 12, 8), X.mat("#f2c9a0", { r: 0.7 }), NWK, GL);
  const lamp = imesh(X, new T.SphereGeometry(0.11, 12, 8), new T.MeshBasicMaterial({ color: 0xffffff }), 7, GL), LC = ["#16a34a", "#f59e0b", "#dc2626", "#64748b"].map((c) => X.col(c));
  const selB = new T.Mesh(new T.BoxGeometry(1.75, 0.03, 1.55), own(X, "#38bdf8", { e: "#38bdf8", ei: 1.2, op: 0.55 })); GL.add(selB);
  const lblS = SX.map((x, i) => X.label(BSH[i], [x, 1.75, ZL - 0.5])), lblT = X.label("", [0, 3.25, ZL]);
  const hitS = SX.map((x, i) => { const h = new T.Mesh(new T.BoxGeometry(1.8, 1.4, 1.8), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); h.position.set(x, 0.7, ZL); GL.add(h);
    X.tag(h, `${BNM[i]}: ${BNH[i]} хүн·цаг/тэргэнцэр (сургалтын) — дарж сонгоно`, () => { X.setParam("st", i); onSel(); }); return h; });

  /* ---- 3D: Б — угсарсан тэргэнцэр тохируулгын байранд (1:5, жийргэвч ба завсрыг 4 дахин томруулав) ---- */
  const GB = new T.Group(); X.g.add(GB);
  const steel = own(X, "#3b424c", { m: 0.55, r: 0.5 });
  const gr = []; [-1, 1].forEach((s) => gr.push(boxG(7.8, YR, 0.15, 0, 0, ZB + s * 760 * KB)));
  GB.add(new T.Mesh(mergeG(gr), own(X, "#8b9099", { m: 0.8, r: 0.35 })));
  const gw = []; [-1, 1].forEach((sx) => { const x = sx * 925 * KB; gw.push(cylA(0.09, 2294 * KB, "z", x, YW, ZB, 16));
    [-1, 1].forEach((sz) => { gw.push(cylA(478 * KB, 0.26, "z", x, YW, ZB + sz * 790 * KB, 36), cylA(478 * KB + 0.056, 0.05, "z", x, YW, ZB + sz * 705 * KB, 36), boxG(0.42, 0.4, 0.36, x, YW - 0.2,
      ZB + sz * 1018 * KB)); }); });
  const wsM = new T.Mesh(mergeG(gw), own(X, "#9aa0a8", { m: 0.85, r: 0.3 })); GB.add(wsM); X.tag(wsM, "Дугуйн хос ба букс (1:5)");
  const gf = []; [-1, 1].forEach((sz) => { const z = ZB + sz * 1018 * KB;
    [-1, 1].forEach((s) => gf.push(beam2(s * 2.3, YW + 0.32, s * 0.6, YW + 0.66, 0.18, 0.3, z), beam2(s * 2.05, YW + 0.05, s * 0.6, 0.71, 0.16, 0.3, z), boxG(0.14, 1.22, 0.3, s * 0.6, 0.66, z),
      boxG(0.5, 0.24, 0.3, s * 1.85, YW + 0.2, z)));
    gf.push(boxG(1.34, 0.1, 0.32, 0, 0.66, z), boxG(1.34, 0.16, 0.3, 0, YW + 0.58, z)); });
  const sfM = new T.Mesh(mergeG(gf), steel); GB.add(sfM); X.tag(sfM, "Хажуугийн рам (2): цонхонд пүршний багц ба шаантаг; ан цавтай бол солино (гагнахыг хориглоно)");
  const hel = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * TAU * 6; hel.push(new T.Vector3(Math.cos(a) * 0.075, i / 96, Math.sin(a) * 0.075)); }
  const spr = imesh(X, new T.TubeGeometry(new T.CatmullRomCurve3(hel), low ? 96 : 160, 0.018, 6, false), X.mat("#6b7280", { m: 0.6, r: 0.4 }), 14, GB);
  let si = 0; [-1, 1].forEach((sz) => [[-0.36, -0.1], [0, -0.1], [0.36, -0.1], [-0.36, 0.1], [0, 0.1], [0.36, 0.1], [0, 0]].forEach(([x, dz]) => put(spr, si++, x, 0.76, ZB + sz * 1018 * KB + dz, 1, 0.5, 1))); U(spr);
  const gbo = [boxG(0.8, 0.36, 4.5, 0, 1.27, ZB), boxG(0.8, 0.14, 2.0, 0, 1.13, ZB), cylG(0.3, 0.05, 0, 1.63, ZB, 28)];
  const bolM = new T.Mesh(mergeG(gbo), own(X, "#4b5563", { m: 0.5, r: 0.5 })); GB.add(bolM);
  X.tag(bolM, "Рессор дээрх дам (надрессорная балка): төв тулгуур (подпятник) ба хоёр скользун");
  const wdgM = [0, 1, 2, 3].map((i) => { const g = new T.CylinderGeometry(0.15, 0.15, 0.28, 3); g.rotateX(Math.PI / 2); g.rotateZ(i % 2 ? -Math.PI / 2 : Math.PI / 2);
    const m = new T.Mesh(g, own(X, "#b45309", { m: 0.4, r: 0.5 })); GB.add(m); X.tag(m, `Шаантаг ${i + 1} (фрикцийн): дээшлэлт ≤ 8, доошлолт ≤ 12 мм — дарж сонгоно`, () => { X.setParam("wd", i);
      dirty = true; }); return m; });
  const cpS = new T.Mesh(cylG(0.28, 1, 0, 0, 0, 28), own(X, "#facc15", { m: 0.6, r: 0.4 })); cpS.position.set(0, 1.68, ZB); GB.add(cpS);
  const sbS = [0, 1].map((s) => { const m = new T.Mesh(boxG(0.3, 1, 0.2), own(X, "#facc15", { m: 0.6, r: 0.4 })); m.position.set(0, 0, ZB + (s ? 1 : -1) * 762 * KB); GB.add(m); return m; });
  const sbH = [0, 1].map((s) => { const m = new T.Mesh(boxG(0.3, 1, 0.2), steel); m.position.set(0, 1.63, ZB + (s ? 1 : -1) * 762 * KB); GB.add(m); return m; });
  const sbC = [0, 1].map((s) => { const m = new T.Mesh(boxG(0.34, 0.05, 0.24), own(X, "#94a3b8", { m: 0.7, r: 0.3 })); m.position.z = ZB + (s ? 1 : -1) * 762 * KB; GB.add(m);
    X.tag(m, `Скользуны таг (${s ? "баруун" : "зүүн"}): завсар Σ 4–20 мм`); return m; });
  const BD = new T.Group(); GB.add(BD);
  const bd = [boxG(6.6, 0.5, 0.45, 0, 0, ZB), boxG(0.5, 0.3, 4.4, 0, 0, ZB), cylG(0.26, 0.25, 0, -0.25, ZB, 24)];
  [-1, 1].forEach((sz) => bd.push(boxG(0.36, 0.1, 0.26, 0, -0.1, ZB + sz * 762 * KB))); bd.push(boxG(0.6, 0.28, 0.4, 3.45, 0.06, ZB));
  const bdM = new T.Mesh(mergeG(bd), own(X, "#7a2c1e", { m: 0.3, r: 0.6, op: 0.55 })); BD.add(bdM); X.tag(bdM, "Вагоны их биеийн рам: төв дам, шкворны дам, пятник ба скользуны хавтан");
  const flr = new T.Mesh(new T.BoxGeometry(6.6, 0.05, 5.0), own(X, "#7a2c1e", { op: 0.16 })); flr.position.set(0, 0.53, ZB); BD.add(flr);
  const cpl = X.rbox(0.34, 0.3, 0.36, 0.05, "#374151", { m: 0.6, r: 0.4 }); BD.add(cpl);
  X.tag(cpl, "Автомат холбогч СА-3: тэнхлэгийн өндөр рельсийн толгойноос 1020–1080 мм (засварын дараа, сул вагон — сургалтын)");
  const rl = new T.Mesh(new T.BoxGeometry(0.05, 2.5, 0.12), own(X, "#fef3c7", { r: 0.8 })); rl.position.set(4.1, YR + 1.25, ZB); GB.add(rl);
  const ptr = new T.Mesh(new T.ConeGeometry(0.07, 0.2, 10), own(X, "#dc2626", { e: "#dc2626", ei: 0.8 })); ptr.rotation.z = Math.PI / 2; GB.add(ptr);
  const lbH = X.label("", [4.1, 2.6, ZB]), lbG = [0, 1].map((s) => X.label("", [(s ? 1 : -1) * 1.3, 2.85, ZB + (s ? 1 : -1) * 1.52])), lbW = X.label("", [0, 1.2, ZB]);

  function place() {
    const cp = cpOf(), yb = 1.93 + cp * EX;
    BD.position.y = yb; cpS.scale.y = Math.max(0.001, cp * EX); cpS.visible = cp > 0; cpS.position.y = 1.68;
    cpl.position.set(3.55, YR + (AD.H0 + cp) * KB - yb - 0.15 + 0.0, ZB); ptr.position.set(4.25, YR + (AD.H0 + cp) * KB, ZB);
    for (let s = 0; s < 2; s++) { const sh = s ? srOf() : slOf(), hb = 1.78 - AD.g[s] * EX; sbH[s].scale.y = Math.max(0.01, hb - 1.63);
      sbS[s].position.y = hb; sbS[s].scale.y = Math.max(0.001, sh * EX); sbS[s].visible = sh > 0; sbC[s].position.y = hb + sh * EX; }
    wdgM.forEach((m, i) => { const sz = i < 2 ? -1 : 1; m.position.set((i % 2 ? 1 : -1) * 0.5, 1.45 + e[i] * EX, ZB + sz * 1018 * KB);
      m.material.color.copy(X.col(me && !wOk(e[i]) ? "#dc2626" : (rp >> i) & 1 ? "#16a34a" : "#b45309")); m.material.emissive.copy(X.col(i === wdOf() ? "#f59e0b" : "#000000")); });
    const sh = me && mv, sum = gap(0) + gap(1);
    lbH.set(sh ? `Холбогч: ${Hc()} мм` : "Холбогч: хэмжинэ үү"); lbH.pos[1] = YR + Hc() * KB + 0.35;
    lbG.forEach((l, s) => l.set(sh ? `Скользун ${s ? "Б" : "З"}: ${gap(s)} мм${s ? ` · Σ ${sum}` : ""}` : `Скользун ${s ? "Б" : "З"}`));
    const w = wdOf(); lbW.set(sh ? `Шаантаг ${w + 1}: ${sgn(e[w])} мм` : `Шаантаг ${w + 1}`); lbW.pos[0] = (w % 2 ? 1 : -1) * 0.5; lbW.pos[1] = 0.55; lbW.pos[2] = ZB + (w < 2 ? -1 : 1) * 1018 * KB;
  }
  function phase() {
    const a = ph(); GL.visible = !a; GB.visible = !!a; lblS.forEach((l) => l.show(!a)); lblT.show(!a); [lbH, lbW, ...lbG].forEach((l) => l.show(!!a));
    if (a) X.look([0.7, 1.4, ZB], 12.5); else X.look([0, 1.0, ZL + 0.4], 19.5); chart();
  }
  function chart() {
    if (ph()) { X.chartCfg({ x: "Хэмжилт", y: "мм", type: "line", series: [{ n: "мм" }], lines: [], xr: null, yr: null });
      X.bars(me ? [...e.map((v, i) => [`Ш${i + 1}`, v, wOk(v) ? "#2563eb" : "#dc2626"]), ["Ск. З", gap(0), "#0d9488"], ["Ск. Б", gap(1), "#0d9488"]] : []); return; }
    X.bars(null);
    X.chartCfg({ x: "Ээлжийн цаг, ц", y: "Гарсан тэргэнцэр", type: "line", series: [{ n: "Гарсан", c: "#2563eb" }, { n: "Төлөвлөгөө", c: "#94a3b8" }], lines: [], xr: [0, TK.H], yr: [0, Math.max(TK.dem, out) + 1] });
    const pts = [[0, 0]]; if (run) { const cs = []; for (let j = 0; j < BJ; j++) { const c = SM[1][j * 7 + 6]; if (c > 0 && c <= run.t) cs.push(c);
      } cs.sort((a, b) => a - b).forEach((c, k) => pts.push([r2(c), k + 1])); pts.push([r2(run.t), cs.length]); }
    X.plotSet(0, pts); X.plotSet(1, [[0, 0], [TK.H, TK.dem]]);
  }
  /* ---- шугамын төлөв t агшинд ---- */
  const posJ = (j, t) => {
    const [S, C, D] = SM;
    if (t < S[j * 7]) return null; if (C[j * 7 + 6] <= t) return { x: 7.7, y: 0, st: 7, k: 6 };
    for (let i = 0; i < 7; i++) { const k = j * 7 + i; if (t < D[k]) return { x: SX[i], y: 0.11, st: i, k: i, blk: t >= C[k] };
      if (i < 6 && t < S[k + 1]) return { x: SX[i] + 1, y: 0, st: -1, k: i, buf: i }; }
    return null;
  };
  function drawLine() {
    const t = run ? run.t : 0, stS = [3, 3, 3, 3, 3, 3, 3], bufN = [0, 0, 0, 0, 0, 0, 0]; let n = 0, q = 0, f = 0;
    {
      for (let j = 0; j < BJ && n < 26; j++) {
        if (t < SM[0][j * 7]) { if (q < 2) { put(mini, n, -7.8, 0.04 + q++ * 0.42, ZL); mini.setColorAt(n++, CST[0]); } continue; }
        const p = posJ(j, t); if (!p) continue;
        if (p.st === 7) { if (f < 2) { put(mini, n, 7.8, 0.04 + 0.42 * (f++ % 2), ZL + 0.0); mini.setColorAt(n++, CST[6]); } continue; }
        if (p.st >= 0) { stS[p.st] = p.blk ? 2 : 0; put(mini, n, p.x, p.y, ZL); mini.setColorAt(n++, CST[p.k]); }
        else { const b = bufN[p.buf]++; put(mini, n, p.x, 0.04 + b * 0.42, ZL + 0.15); mini.setColorAt(n++, CST[p.k]); }
      }
      for (let i = 0; i < 7; i++) if (stS[i] === 3) stS[i] = 1;
    }
    for (let i = n; i < 26; i++) hide(mini, i); U(mini);
    let k = 0; for (let i = 0; i < 7; i++) for (let w = 0; w < al[i]; w++) { const bob = run && stS[i] === 0 ? Math.abs(Math.sin(run.t * 9 + w)) * 0.05 : 0, x = SX[i] - 0.45 + w * 0.45;
      put(wB, k, x, bob, ZL + 0.95); put(wH, k++, x, 0.6 + bob, ZL + 0.95); }
    for (; k < NWK; k++) { hide(wB, k); hide(wH, k); } U(wB); U(wH);
    for (let i = 0; i < 7; i++) { put(lamp, i, SX[i] + 0.8, 1.25, ZL - 0.75); lamp.setColorAt(i, LC[run ? stS[i] : 3]); } U(lamp);
    selB.position.set(SX[stOf()], 0.12, ZL); const nar = innerWidth < 760; lblS.forEach((l, i) => l.show(!ph() && (!nar || i === stOf())));
    lblT.set(run ? `Ээлж ${hhmm(run.t)} / ${hhmm(TK.H)} · гарсан ${doneAt(run.t)}/${TK.dem}` : `Даалгавар: ${TK.dem} тэргэнцэр / ${TK.H} цаг · баг ${TK.crew} хүн`);
  }
  function onSel() { dirty = true; X.step(0); }

  /* ---- үйлдэл ---- */
  function finishRows() {
    rowsDone = true; const [S, C, D] = SM, H = TK.H;
    for (let i = 0; i < 7; i++) { let bz = 0, bl = 0; for (let j = 0; j < BJ; j++) { const k = j * 7 + i; bz += Math.max(0, Math.min(C[k], H) - Math.max(S[k], 0));
      bl += Math.max(0, Math.min(D[k], H) - Math.max(C[k], 0)); }
      X.row([BNM[i], al[i], `${nf(pSt(i), 2)} ц`, `${Math.round(100 * bz / H)} %`, bl / H > 0.05 ? `дараагийнхаа хүлээж ${Math.round(100 * bl / H)} %` : bz / H < 0.7 ? "ажил хүлээсэн (сул)" : "—"]); }
    const b = bott(), ok = out >= TK.dem;
    X.row(["Ээлжийн дүн", sumW(), `${out}/${TK.dem} тэргэнцэр`, `такт ${nf(TK.H / TK.dem, 2)} ц`, `саад: ${BSH[b]} (${nf(pSt(b), 2)} ц) · ${ok ? "төлөвлөгөө биелсэн" : "БИЕЛЭЭГҮЙ"}`]);
    X.note(ok ? `Ээлж дууссан: ${out}/${TK.dem} — төлөвлөгөө биелэв (${sumW()} хүн)` : `Ээлж дууссан: ${out}/${TK.dem} — саад байрлал «${BSH[b]}»`, !ok); X.step(1);
  }
  function measure() {
    if (!me) me = true; mv = true; const sum = gap(0) + gap(1), cH = Hc(), okH = cH >= 1020 && cH <= 1080, okG = sum >= 4 && sum <= 20 && gap(0) >= 1 && gap(1) >= 1;
    X.row(["Холбогчийн өндөр", `төв: ${cpOf()} мм`, `${cH} мм`, "1020–1080 (сургалтын)", okH ? "нормд" : "НОРМООС ГАРСАН"]);
    X.row(["Скользуны завсар З / Б", `${slOf()} / ${srOf()} мм`, `${gap(0)} / ${gap(1)} мм, Σ ${sum}`, "Σ 4–20, тал бүр > 0", okG ? "нормд" : "НОРМООС ГАРСАН"]);
    X.row(["Шаантаг 1–4", rp ? `солисон: ${[0, 1, 2, 3].filter((i) => (rp >> i) & 1).map((i) => i + 1).join(", ")}` : "—", e.map(sgn).join(" / ") + " мм", "≤ +8 / ≥ −12",
      e.every(wOk) ? "нормд" : `нормоос гарсан: ${e.map((v, i) => (wOk(v) ? "" : i + 1)).filter(Boolean).join(", ")}`]);
    X.note(`Хэмжив: холбогч ${cH} мм, скользун Σ ${sum} мм, шаантаг ${e.map(sgn).join(" / ")}`, !(okH && okG && e.every(wOk))); dirty = true; chart(); X.step(okH && okG && e.every(wOk) ? 4 : 3);
  }
  function summary() {
    const ok = out >= TK.dem && run && run.t >= TK.H, sw = sumW(), sum = gap(0) + gap(1), cH = Hc();
    const sRun = run && run.t >= TK.H ? 5 : 0, sOut = run && run.t >= TK.H ? Math.round(25 * Math.min(1, out / TK.dem)) : 0, sEff = ok ? (sw <= TK.minW + 1 ? 10 : sw <= TK.minW + 2 ? 5 : 0) : 0;
    const okH = cH >= 1020 && cH <= 1080, okG = sum >= 4 && sum <= 20 && gap(0) >= 1 && gap(1) >= 1, un = [0, 1, 2, 3].filter((i) => (rp >> i) & 1 && wOk(AD.e[i])).length;
    const sW = e.every(wOk) ? Math.max(0, 15 - 5 * un) : 0, sc = sRun + sOut + sEff + (me ? 5 : 0) + (okH ? 15 : 0) + (okG ? 15 : 0) + sW + (mv ? 10 : 0), ck = (b) => (b ? "✓" : "✗");
    X.result(`<b>Тэргэнцрийн засвар — ${sc}/100</b><br>${ck(sRun)} Ээлжийг бүтэн ажиллуулсан (5) · ${ck(sOut === 25)} Төлөвлөгөө ${out}/${TK.dem} (25) · ` +
      `${ck(sEff === 10)} Багийн хэмнэлт: ${sw} хүн, хамгийн бага ${TK.minW} (10) · ${ck(me)} Анхны хэмжилт (5) · ${ck(okH)} Холбогчийн өндөр ${cH} мм (15) · ` +
      `${ck(okG)} Скользун ${gap(0)} + ${gap(1)} = ${sum} мм (15) · ${ck(sW === 15)} Шаантаг ${e.map(sgn).join(" / ")}${un ? `, шаардлагагүй солисон ${un}` : ""} (15) · ${ck(mv)} Эцсийн шалгах хэмжилт (10)` +
      `<br>Такт = ${TK.H} ц / ${TK.dem} = ${nf(TK.H / TK.dem, 2)} ц; байрлалын хугацаа = хөдөлмөр / ажилчин — хамгийн урт нь (саад) гарцыг тодорхойлно. ` +
      `Тохируулга: дугуй Ø${AD.D} мм (−${nf((957 - AD.D) / 2, 1)} мм), пүршний суулт ${nf(AD.sp, 1)}, төв тулгуурын элэгдэл ${nf(AD.wc, 1)} мм → жийргэвчгүй ${AD.H0} мм. ` +
      `Төв тулгуурын жийргэвч их биеийг өргөж скользуны завсрыг мөн нэмэгдүүлдэг.`);
    X.step(4);
  }

  const g10 = gate(10);
  const I = {
    title: "Тэргэнцрийн засварын шугам: хөдөлмөр, такт, гацаа ба угсралтын дараах тохируулга",
    goal: "Ачааны вагоны тэргэнцрийн (18-100) засварын <b>урсгал шугам</b>-ыг төлөвлөх: байрлал бүрийн <b>хөдөлмөр</b> (хүн·цаг), ажилчдын хуваарилалт, <b>такт</b> ба <b>гацаа (саад) байрлал</b>, " +
      "буфер, санамсаргүй нэмэлт ажлын (дугуйн хос, хажуугийн рам, пүрш солих) нөлөөг ээлжийн симуляцаар үнэлж төлөвлөгөөг цөөн хүнээр биелүүлэх; " +
      "угсарсан тэргэнцрийг <b>тохируулах</b>: холбогчийн өндөр (төв тулгуурын жийргэвч), <b>скользуны завсар Σ 4–20 мм</b>, <b>шаантаг +8 / −12 мм</b>.",
    kit: ["Засварын шугам: 7 байрлал, кран-балк", "Хөдөлмөрийн норм: 0.5 / 1.5 / 1.0 / 2.0 / 1.8 / 0.6 / 0.5 хүн·цаг (сургалтын)", "Байрлал бүрт 1–3 ажилчин",
      "Хэмжих хэрэгсэл: шугам, завсар хэмжигч (щуп), холбогчийн өндөр хэмжигч", "Жийргэвч: төв тулгуур 0–12 мм (2 мм алхам), скользун 0–12 мм (сургалтын)", "Шинэ фрикцийн шаантаг"],
    theory: "<p><b>Такт</b> = ээлжийн хугацаа / төлөвлөгөө (тэргэнцэр). <b>Байрлалын хугацаа</b> t<sub>i</sub> = хөдөлмөр<sub>i</sub> / ажилчин<sub>i</sub>. Цуваа шугамын гарц " +
      "хамгийн урт t<sub>i</sub>-тай <b>саад (гацаа) байрлал</b>-аар хязгаарлагдана: ойролцоогоор ээлж / max t<sub>i</sub>. Ажилчдыг саад байрлалд нэмж, ачаалал багатай байрлалаас хасна. " +
      "Байрлал хоорондын <b>буфер</b> нь санамсаргүй нэмэлт ажлын (жишээ нь ан цавтай рам солих) хэлбэлзлийг шингээж, «дараагийнх нь сул болтол хүлээх» (блоклолт)-ийг бууруулна. " +
      "Шугам ээлжийн эхэнд дүүрэн (дуусаагүй ажилтай) гэж үзнэ.</p>" +
      "<p><b>Тохируулга (норм):</b> скользуны завсрын нийлбэр хоёр талд <b>4–20 мм</b>; фрикцийн шаантаг рессор дээрх дамны хавтгайгаас <b>дээшлэлт ≤ 8 мм, доошлолт ≤ 12 мм</b>; " +
      "холбогчийн өндөр рельсийн толгойноос 950–1080 мм (ашиглалтад), засвараас гаргахад сул вагонд <b>1020–1080 мм</b> (сургалтын). Дугуйн диаметр багасах, пүршний суулт, " +
      "төв тулгуурын элэгдэл холбогчийг доошлуулна → <b>төв тулгуурын жийргэвч</b>-ээр нөхнө; жийргэвч их биеийг өргөх тул скользуны завсар хоёр талд мөн нэмэгдэнэ → " +
      "скользуны тагны доорх жийргэвчээр завсрыг нормд оруулна. Нормоос гарсан шаантгийг шинээр солино. 3D-д жийргэвч, завсар, шаантагны шилжилтийг 4 дахин томруулж харуулав.</p>",
    safety: "Тэргэнцрийг зөвхөн кран-балкаар, баталгаат дүүжлүүрээр зөөнө; өргөсөн ачааны доор зогсохгүй; пүршийг тусгай хэрэгслээр шахаж суулгана; " +
      "угаалгын байранд хамгаалалтын хувцас, нүдний шил; будгийн байранд агааржуулалт асааж, гал хориглоно; жийргэвч солихдоо их биеийг домкратаар өргөж тулгуур тавина.",
    steps: ["Такт ба байрлал бүрийн хугацааг харьцуулж ажилчдыг хуваарил (+1 / −1)", "«Ээлж эхлүүлэх» — саад байрлал, ачаалал, гарцыг ажигла; шаардлагатай бол дахин хуваарил",
      "«Тохируулга» хэсэгт «Хэмжих» — холбогчийн өндөр, скользуны завсар, шаантаг", "Жийргэвч сонгож, нормоос гарсан шаантгийг соль", "Дахин хэмжиж баталгаажуулаад «Дүгнэлт»"],
    params: [
      { k: "ph", n: "Хэсэг", opts: [[0, "А. Засварын шугам"], [1, "Б. Угсралтын дараах тохируулга"]], v: 0 },
      { k: "st", n: "Байрлал", opts: BNM.map((n, i) => [i, `${i + 1}. ${n} (${BNH[i]} хүн·ц)`]), v: 3 },
      { k: "buf", n: "Байрлал хоорондын буфер", opts: [[0, "Буфергүй"], [1, "1 тэргэнцэр"], [2, "2 тэргэнцэр"]], v: 1 },
      { k: "cp", n: "Төв тулгуурын жийргэвч", u: "мм", min: 0, max: 12, step: 2, v: 0 },
      { k: "sl", n: "Скользуны жийргэвч, зүүн", u: "мм", min: 0, max: 12, step: 1, v: 0 },
      { k: "sr", n: "Скользуны жийргэвч, баруун", u: "мм", min: 0, max: 12, step: 1, v: 0 },
      { k: "wd", n: "Шаантаг", opts: [[0, "1 — зүүн рам, урд"], [1, "2 — зүүн рам, хойд"], [2, "3 — баруун рам, урд"], [3, "4 — баруун рам, хойд"]], v: 0 },
    ],
    actions: [{ k: "inc", n: "+1 ажилчин", icon: "plus" }, { k: "dec", n: "−1 ажилчин", icon: "minus" }, { k: "run", n: "Ээлж эхлүүлэх", icon: "play", pri: true },
      { k: "meas", n: "Хэмжих", icon: "search" }, { k: "wrep", n: "Шаантаг солих", icon: "reset" }, { k: "sum", n: "Дүгнэлт", icon: "check" }, { k: "new", n: "Шинэ даалгавар", icon: "shuffle" }],
    chart: { x: "Ээлжийн цаг, ц", y: "Гарсан тэргэнцэр", type: "line", series: [{ n: "Гарсан", c: "#2563eb" }, { n: "Төлөвлөгөө", c: "#94a3b8" }] },
    cols: ["Хэсэг", "Ажилчин / жийргэвч", "Хугацаа / хэмжээ", "Ачаалал / норм", "Тайлбар"],
    view: { pos: [0.5, 7.6, 12.2], target: [0, 0.9, -1.2] },
    reset() {
      seed = newSeed(); TK = bogTask(seed); AD = bogAdj(seed); al = [1, 1, 1, 1, 1, 1, 1]; run = null; out = 0; rp = 0; e = AD.e.slice(); me = mv = rowsDone = false;
      X.clearRows(); X.result(null); sched(); place(); phase();
    },
    onParam(k) {
      if (k === "ph") { phase(); X.step(ph() ? 2 : 0); }
      else if (k === "buf") { if (run) { run = null; X.note("Буфер өөрчлөгдсөн — ээлжийг дахин эхлүүлнэ үү"); } sched(); chart(); }
      else if (k === "cp" || k === "sl" || k === "sr") { mv = false; X.step(3); }
      else if (k === "st") onSel();
      place(); dirty = true;
    },
    onAction(k) {
      const i = stOf();
      if (k === "inc" || k === "dec") {
        if (run && run.t < TK.H) { X.note("Ээлж явж байна — дуусахыг хүлээнэ үү", true); return; }
        if (k === "inc" && al[i] >= 3) { X.note("Нэг байрлалд 3-аас олон хүн ажиллах зайгүй", true); return; }
        if (k === "inc" && sumW() >= TK.crew) { X.note(`Баг ${TK.crew} хүнтэй — өөр байрлалаас хасна уу`, true); return; }
        if (k === "dec" && al[i] <= 1) { X.note("Байрлал бүрт дор хаяж 1 хүн", true); return; }
        al[i] += k === "inc" ? 1 : -1; run = null; sched(); chart(); X.step(0);
        X.note(`${BSH[i]}: ${al[i]} хүн → ${nf(pSt(i), 2)} ц/тэргэнцэр (такт ${nf(TK.H / TK.dem, 2)} ц)`);
      } else if (k === "run") {
        if (ph()) { X.setParam("ph", 0); phase(); }
        startRun(0); X.clearRows(); chart(); X.note(`Ээлж эхэллээ: ${sumW()} хүн, буфер ${bufOf()}`); X.step(1);
      } else if (k === "meas") { if (!ph()) { X.setParam("ph", 1); phase(); } measure(); }
      else if (k === "wrep") {
        const w = wdOf(); if (!ph()) { X.setParam("ph", 1); phase(); }
        if ((rp >> w) & 1) { X.note(`Шаантаг ${w + 1} аль хэдийн шинэ`, true); return; }
        rp |= 1 << w; e[w] = AD.en[w]; mv = false; place(); X.row([`Шаантаг ${w + 1} солив`, "—", `${sgn(AD.e[w])} → ${sgn(e[w])} мм`, "≤ +8 / ≥ −12", wOk(AD.e[w]) ? "хуучин нь нормд байсан" : "нормоос гарсныг солив"]);
        X.note(`Шаантаг ${w + 1}-ийг шинээр солив — дахин хэмжинэ үү`); X.step(3);
      } else if (k === "sum") summary();
      else if (k === "new") { I.reset(); X.note("Шинэ даалгавар: шугамын төлөвлөгөө ба өөр тэргэнцэр"); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run && run.t < TK.H) { run.t = Math.min(TK.H, run.t + dt * TK.H / BTS); dirty = true; if (run.t >= TK.H && !rowsDone) { finishRows(); chart(); } }
      if (dirty && g10(dt)) { dirty = false; drawLine(); if (run && !ph()) chart(); place(); }
    },
    read() {
      if (ph()) { const sh = me && mv, w = wdOf(), sum = gap(0) + gap(1);
        return [["Холбогчийн өндөр", sh ? Hc() : "—", "мм"], ["Скользун З / Б", sh ? `${gap(0)} / ${gap(1)}` : "—", "мм"], ["Скользун Σ", sh ? sum : "—", "мм"],
          [`Шаантаг ${w + 1}`, sh ? sgn(e[w]) : "—", "мм"], ["Шаантаг 1–4", sh ? e.map(sgn).join(" ") : "—", "мм"], ["Жийргэвч төв / З / Б", `${cpOf()} / ${slOf()} / ${srOf()}`, "мм"],
          ["Хэмжилт", !me ? "хийгээгүй" : mv ? "шинэ" : "дахин хэмжинэ үү"]]; }
      const i = stOf(), b = bott();
      return [["Даалгавар", `${TK.dem} тэрг. / ${TK.H} ц`], ["Баг", `${sumW()} / ${TK.crew} хүн`], ["Такт", nf(TK.H / TK.dem, 2), "ц"], ["Байрлал", `${BSH[i]} · ${al[i]} хүн`],
        ["Байрлалын хугацаа", nf(pSt(i), 2), "ц"], ["Саад байрлал", `${BSH[b]} ${nf(pSt(b), 2)} ц`], ["Ээлжийн цаг", run ? hhmm(run.t) : "—"], ["Гарсан", run ? `${doneAt(run.t)} / ${TK.dem}` : "—"]];
    },
    busy: () => !!run && run.t < TK.H,
    snap: () => ({ sd: seed, al: al.slice(), rt: run ? r2(run.t) : -1, rp, me, mv }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = (num(s.sd, 1, 4294967295, seed) >>> 0) || 1; TK = bogTask(seed); AD = bogAdj(seed);
      al = Array.isArray(s.al) && s.al.length === 7 ? s.al.map((v) => Math.round(num(v, 1, 3, 1))) : [1, 1, 1, 1, 1, 1, 1]; if (sumW() > TK.crew) al = [1, 1, 1, 1, 1, 1, 1];
      rp = Math.round(num(s.rp, 0, 15, 0)); e = AD.e.map((v, i) => ((rp >> i) & 1 ? AD.en[i] : v)); me = s.me === true; mv = me && s.mv === true;
      const rt = num(s.rt, -1, TK.H, -1); if (rt >= 0) startRun(rt); else { run = null; rowsDone = false; sched(); }
      place(); phase(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= dsl — илчит тэрэгний дизель хөдөлгүүрийн засвар (16 цилиндр, V) ======================= */
const DCN = Array.from({ length: 16 }, (_, i) => `${i < 8 ? "З" : "Б"}${(i % 8) + 1}`); // зүүн / баруун эгнээ
const DTS = ["Шахалтын даралт", "Цацагчийн стенд", "Хавхлагын завсар", "Тахир голын раскеп", "Үндсэн холхивч"];
const DDC = ["—", "Хэвийн — тэнцэнэ", "Поршений цагираг солих", "Хавхлага суулгах / солих", "Хавхлагын завсар тохируулах", "Цацагчийн хошуу солих",
  "Үндсэн холхивчийн вкладыш солих", "Раскеп их — тэнхлэгийн шугам, холхивч шалгах"];
const DOK = [[1, 2, 3, 4], [1, 5], [1, 4], [1, 7], [1, 6]]; // хэсэг бүрт тохирох шийдвэр
const DFT = { ring: 2, valve: 3, clr: 4 }, DSP = ["нарийн манан — сайн", "нэг урсгал — муу", "дусал гоожно — муу"], DSS = ["сайн", "урсгал", "дусал"];
const DPC = 2.75, DRK = 0.06, DVI = 0.4, DVE = 0.5, DVT = 0.05, DTH = [0, 90, 270, 180, 180, 270, 90, 0]; // норм — сургалтын
const vOk = (v, n) => Math.abs(v - n) <= DVT + 1e-9;
function dsGen(seed) {
  const r = rng(seed ^ 0x2d1e), pick = (n, k) => { const a = []; while (a.length < k) { const v = Math.floor(r() * n); if (!a.includes(v)) a.push(v); } return a; };
  const pn = Array.from({ length: 16 }, () => r2(2.95 + r() * 0.18)), pc = pn.slice(), wet = pn.map(() => r2(0.02 + r() * 0.04)), F = new Array(16).fill("");
  const vi = pn.map(() => r2(0.37 + r() * 0.06)), ve = pn.map(() => r2(0.47 + r() * 0.06));
  pick(16, 1 + Math.floor(r() * 3)).forEach((c) => {
    const t = ["ring", "valve", "clr"][Math.floor(r() * 3)]; F[c] = t;
    pc[c] = r2(t === "ring" ? 2.35 + r() * 0.25 : t === "valve" ? 2.2 + r() * 0.3 : 2.4 + r() * 0.2); wet[c] = t === "ring" ? r2(0.35 + r() * 0.15) : r2(r() * 0.04);
    if (t === "clr") { if (r() < 0.5) vi[c] = r2(0.05 + r() * 0.1); else ve[c] = r2(0.05 + r() * 0.1); }
  });
  pick(16, 2 + Math.floor(r() * 2)).forEach((c) => { if (F[c] === "clr") return;
    if (r() < 0.5) vi[c] = r2(r() < 0.5 ? 0.24 + r() * 0.08 : 0.47 + r() * 0.08); else ve[c] = r2(r() < 0.5 ? 0.34 + r() * 0.08 : 0.57 + r() * 0.08); });
  const po = pn.map(() => r1(31.4 + r() * 1.2)), sp = new Array(16).fill(0);
  pick(16, 2 + Math.floor(r() * 2)).forEach((c, i) => { if (!i) sp[c] = 1 + Math.floor(r() * 2); else po[c] = r1(r() < 0.5 ? 28.6 + r() * 2 : 33.6 + r() * 1.8); });
  const bw = 1 + Math.floor(r() * 7), th = bw - (r() < 0.5 ? 1 : 0), mb = Array.from({ length: 9 }, () => r2(0.19 + r() * 0.1));
  mb[bw] = r2(0.38 + r() * 0.08); const o = (bw + 3 + Math.floor(r() * 3)) % 9; if (o !== bw) mb[o] = r2(0.31 + r() * 0.03);
  const rk = Array.from({ length: 8 }, () => [r2((r() - 0.5) * 0.05), r2((r() - 0.5) * 0.04)]); rk[th] = [r2(0.075 + r() * 0.05), r2((r() - 0.5) * 0.03)];
  return { F, pn, pc, wet, vi, ve, po, sp, bw, th, mb, rk };
}

M.dsl = (X) => {
  const P = X.p, low = isLow(), XK = (k) => (k - 3.5) * 0.9, XM = (m) => (m - 4) * 0.9, YC = 1.4, VA = 25 * D2R;
  let seed = newSeed(), G = dsGen(seed), adj = new Array(16).fill(0), vo = {}, dec = {}, ri = 0, mc = 0, mw = 0, mvB = 0, mi = 0, mr = 0, mbm = 0;
  let pump = null, pres = 0, crA = null, dirty = true, tk = 0, look = "";
  const tsOf = () => clamp(Math.round(fin(+P.ts, 0)), 0, 4), cyOf = () => clamp(Math.round(fin(+P.cy, 0)), 0, 15), mbOf = () => clamp(Math.round(fin(+P.mb, 0)), 0, 8);
  const thOf = () => cyOf() % 8, bnk = (c) => (c < 8 ? -1 : 1), bit = (b, i) => (b >> i) & 1;
  const item = (ts = tsOf()) => (ts === 4 ? mbOf() : ts === 3 ? thOf() : cyOf()), itemN = (ts = tsOf(), i = item(ts)) => (ts === 4 ? `№${i + 1}` : ts === 3 ? `тохой ${i + 1}` : DCN[i]);
  const cVi = (c) => (vo[c] ? vo[c][0] : G.vi[c]), cVe = (c) => (vo[c] ? vo[c][1] : G.ve[c]);
  const cPc = (c) => (G.F[c] === "clr" && vOk(cVi(c), DVI) && vOk(cVe(c), DVE) ? G.pn[c] : G.pc[c]);
  const cPo = (c) => (bit(ri, c) ? r1(31.8 + hsh(seed, c) * 0.4) : r1(G.po[c] + 10 * adj[c])), cSp = (c) => (bit(ri, c) ? 0 : G.sp[c]);
  const rbB = (m) => dec[400 + m] === 6, cMb = (m) => (rbB(m) ? 0.22 : G.mb[m]);
  const cRk = (k) => (k === G.th && rbB(G.bw) ? [0.01, 0.004] : G.rk[k]);
  const rdg = (k) => { const [v, h] = cRk(k), n = (q) => r2((hsh(seed + k, q) - 0.5) * 0.008); return [0, r2(h / 2 + v / 2 + n(1)), r2(v + n(2)), r2(v / 2 - h / 2 + n(3))]; }; // Н Л В П
  const okPo = (c) => Math.abs(cPo(c) - 32) <= 1 + 1e-9 && !cSp(c), cnt = (b, n) => [...Array(n).keys()].filter((i) => bit(b, i)).length;
  const cWet = (c) => (G.F[c] === "clr" && cPc(c) === G.pn[c] ? 0.03 : G.wet[c]);

  /* ---- 3D: хөдөлгүүр (1:5), тахир гол, холхивчийн таг, цацагчийн стенд ---- */
  const hA = [], hB = [];
  [-1, 1].forEach((s) => { const g = new T.BoxGeometry(8.2, 1.3, 0.95); g.rotateX(s * VA); g.translate(0, YC + 1.55 * Math.cos(VA), s * 1.55 * Math.sin(VA)); hA.push(g); });
  hA.push(cylA(0.25, 8.2, "x", 0, YC + 2.15, 0, 16), cylA(0.5, 0.7, "x", 4.75, 3.0, 0, 24), cylA(0.95, 0.4, "x", -4.6, YC, 0, 32), boxG(9.4, 0.25, 0.3, 0, 0, -1.0), boxG(9.4, 0.25, 0.3, 0, 0, 1.0));
  const eng = new T.Mesh(mergeG(hA), own(X, "#4d6656", { m: 0.4, r: 0.55 })); X.g.add(eng); eng.castShadow = true;
  X.tag(eng, "Дизель хөдөлгүүр, 16 цилиндр V (эгнээ хоорондын өнцөг 50°): цилиндрийн блок, яндангийн коллектор, турбо үлээгч, маховик");
  hB.push(boxG(8.6, 1.5, 2.2, 0, 0.7, 0), boxG(8.0, 0.45, 1.7, 0, 0.25, 0));
  const cmO = own(X, "#4d6656", { m: 0.4, r: 0.55 }), cmT = own(X, "#4d6656", { m: 0.4, r: 0.55, op: 0.18 });
  const crc = new T.Mesh(mergeG(hB), cmO); X.g.add(crc); X.tag(crc, "Тахир голын хайрцаг ба тосны ваан (раскеп, холхивч шалгахад тунгалаг харагдана)");
  const heads = imesh(X, new T.BoxGeometry(0.82, 0.42, 1.0), X.mat("#ffffff", { m: 0.4, r: 0.5 }), 16), inj = imesh(X, cylG(0.05, 0.36, 0, 0, 0, 10), X.mat("#ffffff", { m: 0.7, r: 0.3 }), 16);
  const hP = (c, d) => { const s = bnk(c); return [XK(c % 8), YC + d * Math.cos(VA), s * d * Math.sin(VA)]; };
  for (let c = 0; c < 16; c++) { const [x, y, z] = hP(c, 2.45), [x2, y2, z2] = hP(c, 2.64); put3(heads, c, x, y, z, 1, 1, 1, bnk(c) * VA, 0, 0); put3(inj, c, x2, y2, z2, 1, 1, 1, bnk(c) * VA, 0, 0); }
  const hitH = new T.Mesh(new T.BoxGeometry(8.2, 1.2, 3.2), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); hitH.position.set(0, YC + 2.3, 0); X.g.add(hitH);
  X.tag(hitH, "Цилиндрийн толгой (16): дээрээ цацагч, хавхлага; сонгосон цилиндр — шар");
  const CS = new T.Group(); X.add(CS, 0, YC, 0); const cg = [];
  for (let m = 0; m < 9; m++) cg.push(cylA(0.17, 0.42, "x", XM(m), 0, 0, 18));
  for (let k = 0; k < 8; k++) { const a = DTH[k] * D2R; [-0.2, 0.2].forEach((dx) => { const w = new T.BoxGeometry(0.1, 0.66, 0.44); w.translate(XK(k) + dx, 0.15, 0); w.rotateX(a); cg.push(w); });
    const pin = cylA(0.14, 0.32, "x", XK(k), 0.32, 0, 16); pin.rotateX(a); cg.push(pin); }
  const crk = new T.Mesh(mergeG(cg), own(X, "#c0c6cd", { m: 0.9, r: 0.25 })); CS.add(crk); X.tag(crk, "Тахир гол: 9 үндсэн хүзүү, 8 тохой (тохой бүрт хоёр шатун — V хөдөлгүүр)");
  const ind = new T.Group(); ind.add(X.cyl(0.07, 0.07, 0.3, "#facc15", { m: 0.5, r: 0.4 })); ind.children[0].position.y = -0.15; ind.children[0].rotation.z = Math.PI / 2; CS.add(ind);
  const caps = imesh(X, new T.BoxGeometry(0.36, 0.22, 0.6), X.mat("#ffffff", { m: 0.6, r: 0.4 }), 9);
  for (let m = 0; m < 9; m++) put(caps, m, XM(m), YC - 0.3, 0); U(caps);
  // компрессометр, щуп, цацагчийн стенд
  const cmp = gauge(X, { r: 0.28, min: 0, max: 5, step: 1, title: "Шахалт" }); X.g.add(cmp.g);
  const feel = X.box(0.5, 0.012, 0.12, "#eab308", { m: 0.8, r: 0.3 }); X.g.add(feel);
  X.add(X.box(2.0, 0.9, 1.1, "#64748b", { r: 0.7 }), 5.7, 0, 2.3); X.add(X.box(0.08, 1.1, 0.08, "#334155"), 5.1, 0.9, 2.3);
  const bg = gauge(X, { r: 0.3, min: 0, max: 40, step: 10, red: 33, title: "Цацагч" }); bg.g.position.set(5.1, 2.25, 2.36); X.g.add(bg.g);
  const injB = X.add(X.cyl(0.07, 0.04, 0.55, "#94a3b8", { m: 0.8, r: 0.3 }), 6.0, 1.42, 2.3); X.tag(injB, "Цацагч стенд дээр: гар насосоор даралт өгч онгойх даралт, цацалт, дуслыг шалгана");
  const gls = new T.Mesh(new T.BoxGeometry(0.7, 0.5, 0.7), own(X, "#bae6fd", { op: 0.25 })); gls.position.set(6.0, 1.15, 2.3); X.g.add(gls);
  const lev = new T.Group(); lev.position.set(6.45, 1.0, 2.3); X.g.add(lev); const lb = X.box(0.08, 0.7, 0.08, "#b91c1c", { r: 0.5 }); lev.add(lb);
  const spr = ptsys(X, low ? 120 : 300, { scale: 300 }), sA = new Float32Array(spr.n).fill(9), sV = new Float32Array(spr.n * 3), sr = rng(11);
  const lbl = X.label("", [0, 4, 0]), lbB = X.label("Цацагчийн стенд", [5.7, 2.8, 2.3]);

  function look3() {
    const ts = tsOf(), c = cyOf(), k = thOf(), m = mbOf(), key = `${ts}:${ts === 4 ? m : ts === 3 ? k : c}`;
    if (key === look) return; const first = !look; look = key; if (first) return;
    if (ts === 1) X.look([5.4, 1.5, 2.2], 7); else if (ts >= 3) X.look([ts === 4 ? XM(m) : XK(k), 1.3, 0.4], 9.5); else { const [x, y, z] = hP(c, 2.4); X.look([x, y, z * 0.4], 10.5); }
  }
  function scene() {
    const ts = tsOf(), c = cyOf(), k = thOf(), m = mbOf(), A = X.col("#f59e0b"), W = X.col("#8ca39a"), Gn = X.col("#16a34a"), Rd = X.col("#dc2626");
    for (let i = 0; i < 16; i++) { heads.setColorAt(i, (ts === 0 || ts === 2) && i === c ? A : W); inj.setColorAt(i, bit(ri, i) ? Gn : ts === 1 && i === c ? A : X.col("#cbd5e1")); }
    for (let i = 0; i < 9; i++) caps.setColorAt(i, rbB(i) ? Gn : ts === 4 && i === m ? A : bit(mbm, i) && cMb(i) > 0.35 ? Rd : X.col("#9ca3af"));
    U(heads); U(inj); U(caps); crc.material = ts >= 3 ? cmT : cmO;
    cmp.g.visible = ts === 0; feel.visible = ts === 2; ind.visible = ts === 3;
    const [x, y, z] = hP(c, 3.05); cmp.g.position.set(x, y + 0.25, z + 0.35 * bnk(c)); const [fx, fy, fz] = hP(c, 2.72); feel.position.set(fx + 0.3, fy, fz);
    const a = DTH[k] * D2R + Math.PI; ind.position.set(XK(k), 0.22 * Math.cos(a), 0.22 * Math.sin(a)); ind.rotation.x = a;
    const t = ts === 0 ? `${DCN[c]} · ${bit(mc, c) ? `${nf(cPc(c), 2)} МПа` : "хэмжээгүй"}` : ts === 2 ? `${DCN[c]} · ${bit(mvB, c) ? `${nf(cVi(c), 2)} / ${nf(cVe(c), 2)} мм` : "хэмжээгүй"}`
      : ts === 3 ? `Тохой ${k + 1} · ${bit(mr, k) ? `Δ ${nf(rdg(k)[2] - rdg(k)[0], 2)} мм` : "хэмжээгүй"}` : ts === 4 ? `Холхивч ${m + 1} · ${bit(mbm, m) ? `${nf(cMb(m), 2)} мм` : "хэмжээгүй"}` : `Цацагч ${DCN[c]}`;
    lbl.set(t); const lp = ts === 4 ? [XM(m), YC - 0.9, 0.9] : ts === 3 ? [XK(k), YC + 0.9, 1.2] : ts === 1 ? [6.0, 2.05, 2.3] : hP(c, 3.6);
    lbl.pos[0] = lp[0]; lbl.pos[1] = lp[1]; lbl.pos[2] = lp[2]; lbB.show(ts !== 1); look3();
  }
  function chart() {
    const ts = tsOf(); X.bars(null);
    if (ts === 1) { X.chartCfg({ x: "t, с", y: "Даралт, МПа", type: "line", series: [{ n: "Стендийн даралт", c: "#dc2626" }], lines: [{ y: 31, n: "31", c: "#94a3b8" }, { y: 33, n: "33",
      c: "#94a3b8" }], xr: null, yr: [0, 40] }); return; }
    if (ts === 2) { X.chartCfg({ x: "Цилиндр (1–8 зүүн, 9–16 баруун)", y: "Завсар, мм", type: "line", series: [{ n: "Сорох", c: "#2563eb" }, { n: "Яндан", c: "#dc2626" }],
      lines: [{ y: 0.35, n: "сорох 0.35–0.45", c: "#93c5fd" }, { y: 0.45, n: "", c: "#93c5fd" }, { y: 0.55, n: "яндан ≤ 0.55", c: "#fca5a5" }], xr: [1, 16], yr: [0, 0.75] });
      const a = [], b = []; for (let c = 0; c < 16; c++) if (bit(mvB, c)) { a.push([c + 1, cVi(c)]); b.push([c + 1, cVe(c)]); } X.plotSet(0, a); X.plotSet(1, b); return; }
    X.chartCfg({ x: ["Цилиндр", "", "", "Тохой", "Үндсэн холхивч"][ts], y: ["Шахалт, МПа", "", "", "Раскеп Δбосоо, мм", "Тосны завсар, мм"][ts], type: "line", series: [{ n: "мм" }], lines: [], xr: null, yr: null });
    if (ts === 0) X.bars(DCN.map((n, c) => [n, bit(mc, c) ? cPc(c) : 0, bit(mc, c) && cPc(c) < DPC ? "#dc2626" : "#2563eb"]));
    else if (ts === 3) X.bars(DTH.map((_, k) => { const d = bit(mr, k) ? r2(rdg(k)[2] - rdg(k)[0]) : 0; return [`${k + 1}`, d, Math.abs(d) > DRK ? "#dc2626" : "#2563eb"]; }));
    else X.bars(G.mb.map((_, i) => [`${i + 1}`, bit(mbm, i) ? cMb(i) : 0, bit(mbm, i) && cMb(i) > 0.35 ? "#dc2626" : bit(mbm, i) && cMb(i) > 0.3 ? "#f59e0b" : "#2563eb"]));
  }
  function refresh() { scene(); chart(); dirty = true; }

  /* ---- үйлдэл ---- */
  function measure() {
    const ts = tsOf(), c = cyOf(), k = thOf(), m = mbOf();
    if (ts === 1) { X.note("Цацагчийг «Шахах» товчийг дарж байж шалгана", true); return; }
    if (ts === 0) { mc |= 1 << c; const p = cPc(c); crA = { t: 0, dur: 2 }; X.row([DTS[0], DCN[c], `${nf(p, 2)} МПа`, "—", `≥ ${DPC} МПа`, p < DPC ? "БАГА — тосны сорил хий" : "хэвийн"]); }
    else if (ts === 2) { mvB |= 1 << c; const a = cVi(c), b = cVe(c);
      X.row([DTS[2], DCN[c], `сорох ${nf(a, 2)}`, `яндан ${nf(b, 2)}`, "0.40 / 0.50 ± 0.05", vOk(a, DVI) && vOk(b, DVE) ? "нормд" : "ТОХИРУУЛАХ"]); }
    else if (ts === 3) { mr |= 1 << k; const q = rdg(k), dv = r2(q[2] - q[0]), dh = r2(q[1] - q[3]); crA = { t: 0, dur: 2.4 };
      X.row([DTS[3], `тохой ${k + 1}`, `Н 0 · Л ${nf(q[1], 2)} · В ${nf(q[2], 2)} · П ${nf(q[3], 2)}`, `Δб ${nf(dv, 2)} · Δх ${nf(dh, 2)}`, `≤ ${DRK} мм`, Math.max(Math.abs(dv), Math.abs(dh)) > DRK ? "ИХ" : "нормд"]); }
    else { mbm |= 1 << m; const v = cMb(m); X.row([DTS[4], `№${m + 1}`, `${nf(v, 2)} мм`, "—", "0.18–0.30; хязгаар 0.35", v > 0.35 ? "ХЯЗГААРААС ИХ" : v > 0.3 ? "элэгдсэн, ашиглаж болно" : "нормд"]); }
    X.step(ts === 1 ? 1 : ts === 4 ? 3 : ts === 3 ? 3 : ts === 2 ? 2 : 0); refresh();
  }
  function record() {
    const ts = tsOf(), i = item(ts), v = clamp(Math.round(fin(+P.dg, 0)), 0, 7);
    if (!v) { X.note("«Шийдвэр»-ийг сонгоно уу", true); return; }
    if (!DOK[ts].includes(v)) { X.note(`«${DTS[ts]}» хэсэгт тохирох шийдвэр: ${DOK[ts].map((q) => DDC[q]).join(" / ")}`, true); return; }
    const was = [bit(mc, i), bit(mi, i), bit(mvB, i), bit(mr, i), bit(mbm, i)][ts];
    if (!was) { X.note("Эхлээд хэмжиж (шалгаж) байж шийдвэр гаргана", true); return; }
    dec[ts * 100 + i] = v;
    if (ts === 1 && v === 5) { ri |= 1 << i; adj[i] = 0; mi &= ~(1 << i); }
    X.row(["Шийдвэр", itemN(ts, i), DTS[ts], "—", "—", DDC[v]]); X.note(`${itemN(ts, i)}: ${DDC[v]}`); X.step(4); refresh();
  }
  function summary() {
    const ck = (b) => (b ? "✓" : "✗"), FC = []; G.F.forEach((f, c) => f && FC.push(c));
    const cOk = FC.filter((c) => dec[c] === DFT[G.F[c]]).length, cFa = Object.keys(dec).filter((q) => q < 100 && [2, 3, 4].includes(dec[q]) && !G.F[q]).length;
    const sC = Math.max(0, Math.round(25 * cOk / Math.max(1, FC.length)) - 5 * cFa);
    const IB = []; for (let c = 0; c < 16; c++) if (G.sp[c] || Math.abs(G.po[c] - 32) > 1) IB.push(c);
    const iFx = IB.filter((c) => okPo(c) && (!G.sp[c] || bit(ri, c))).length, iUn = [...Array(16).keys()].filter((c) => bit(ri, c) && !IB.includes(c)).length;
    const iBr = [...Array(16).keys()].filter((c) => !IB.includes(c) && !okPo(c)).length, sI = Math.max(0, Math.round(20 * iFx / Math.max(1, IB.length)) - 5 * (iUn + iBr));
    let vB0 = 0, vB1 = 0; for (let c = 0; c < 16; c++) { if (!vOk(G.vi[c], DVI) || !vOk(G.ve[c], DVE)) vB0++; if (!vOk(cVi(c), DVI) || !vOk(cVe(c), DVE)) vB1++; }
    const sV = vB1 ? Math.max(0, Math.round(20 * (1 - vB1 / Math.max(1, vB0)))) : 20;
    const rkF = Object.keys(dec).filter((q) => q >= 300 && q < 400 && dec[q] === 7 && +q - 300 !== G.th).length, sR = Math.max(0, (dec[300 + G.th] === 7 ? 15 : 0) - 5 * rkF);
    const bF = Object.keys(dec).filter((q) => q >= 400 && dec[q] === 6 && +q - 400 !== G.bw).length, sB = Math.max(0, (dec[400 + G.bw] === 6 ? 20 : 0) - 5 * bF);
    const sc = sC + sI + sV + sR + sB, T = { ring: "цагираг", valve: "хавхлага", clr: "хавхлагын завсар бага" };
    X.result(`<b>Дизелийн засвар — ${sc}/100</b><br>${ck(sC === 25)} Шахалт: ${cOk}/${FC.length} зөв онош, хуурамч ${cFa} (25) · ${ck(sI === 20)} Цацагч: ${iFx}/${IB.length} засагдсан` +
      `${iUn ? `, шаардлагагүй сольсон ${iUn}` : ""}${iBr ? `, нормоос гаргасан ${iBr}` : ""} (20) · ${ck(sV === 20)} Хавхлагын завсар: нормоос гарсан ${vB1} (анх ${vB0}) (20) · ` +
      `${ck(sR === 15)} Раскеп — тохой ${G.th + 1} (15) · ${ck(sB === 20)} Үндсэн холхивч №${G.bw + 1} солих (20)<br>Жинхэнэ байдал: шахалт бага — ` +
      `${FC.map((c) => `${DCN[c]} (${T[G.F[c]]})`).join(", ")}; цацагч — ${IB.map((c) => `${DCN[c]} (${G.sp[c] ? DSS[G.sp[c]] : `${nf(G.po[c], 1)} МПа`})`).join(", ")}; ` +
      `холхивч №${G.bw + 1} ${nf(G.mb[G.bw], 2)} мм → тохой ${G.th + 1}-ийн раскеп ${nf(G.rk[G.th][0], 2)} мм. Тосны сорил: цагираг бол даралт ≥ 0.3 МПа өснө, хавхлага бол бараг өсөхгүй.`);
    X.step(4);
  }

  const g10 = gate(10);
  const I = {
    title: "Дизелийн засвар: шахалт, цацагч, хавхлагын завсар, раскеп, үндсэн холхивч",
    goal: "Илчит тэрэгний 16 цилиндрт V хэлбэрийн дизелийг засварт оношлох: <b>шахалтын даралт</b>-ыг цилиндр бүрт хэмжиж, бага гарсан цилиндрт <b>тосны сорил</b> хийн " +
      "<b>цагираг / хавхлага / завсар</b>-ыг ялгах; <b>цацагч</b>-ийг стенд дээр онгойх даралт, цацалт, дуслаар шалгаж жийргэвчээр тохируулах эсвэл солих; " +
      "<b>хавхлагын завсар</b>-ыг тохируулах; тахир голын <b>раскеп</b>-ийг 4 байрлалд хэмжиж, <b>үндсэн холхивчийн тосны завсар</b>-тай холбож шийдвэр гаргах.",
    kit: ["Компрессометр 0–5 МПа", "Цацагчийн стенд (гар насос, манометр 0–40 МПа)", "Щуп (завсар хэмжигч) 0.05–1.00 мм", "Раскепомер (индикатор 0.01 мм)",
      "Микрометр, нутромер (холхивчийн завсар)", "Норм (сургалтын): шахалт ≥ 2.75 МПа; цацагч 32 ± 1 МПа; завсар сорох 0.40, яндан 0.50 ± 0.05 мм; раскеп ≤ 0.06 мм; холхивч 0.18–0.30 (хязгаар 0.35) мм"],
    theory: "<p><b>Шахалт:</b> цилиндрийн нягтралыг шахалтын төгсгөлийн даралтаар үнэлнэ. Бага бол цилиндрт бага зэрэг тос хийж дахин хэмжинэ (<b>тосны сорил</b>): тос цагираг–цилиндрийн " +
      "завсрыг түр битүүмжилдэг тул даралт ≥ 0.3 МПа өсвөл <b>цагираг</b> (элэгдсэн, наалдсан), өсөхгүй бол <b>хавхлага</b> (суудал битүүмжгүй) гоожно. Хавхлагын завсар хэт бага бол " +
      "хавхлага бүрэн хаагдахгүй — даралт бага, завсрыг тохируулахад сэргэнэ.</p>" +
      "<p><b>Цацагч:</b> онгойх даралт пүршний урьдчилсан шахалтаар тодорхойлогдоно; жийргэвч +0.1 мм ≈ +1 МПа (сургалтын). Цацалт нарийн мананцар, конус жигд, онгойхын өмнө дусал " +
      "гоожихгүй байх ёстой; урсгал (jet) эсвэл дусал бол хошууг (распылитель) солино.</p>" +
      "<p><b>Раскеп</b> — тахир голыг эргүүлэхэд тохойн хацрын хоорондох зай өөрчлөгдөх хэмжээ: индикаторыг Н (доод, тэг), Л, В (дээд), П байрлалд уншина; Δбосоо = В − Н, " +
      "Δхэвтээ = Л − П. Их раскеп нь <b>үндсэн холхивчийн тэнхлэгийн шугам</b> алдагдсаныг (элэгдсэн вкладыш) заана — хөрш холхивчийн тосны завсрыг хэмжинэ " +
      "(завсар = нүх − хүзүү). Хязгаараас их бол вкладышийг солино; хэт их раскеп тахир голын ядаргааны хугаралд хүргэнэ. Тоон утга — сургалтын.</p>",
    safety: "Хөдөлгүүрийг зогсоож, хөргөж, эхлүүлэх хэлхээг салгаж «Ажил хийж байна» хаяг өлгөнө; тахир голыг зөвхөн эргүүлэх төхөөрөмжөөр эргүүлнэ; цацагчийн шахуургын цацалт " +
      "арьсанд нэвтэрч гэмтээнэ — гараа ойртуулахгүй, хамгаалалтын шил, бээлий; түлш, тосны асгаралтыг шингээгчээр цэвэрлэнэ.",
    steps: ["Шахалтыг 16 цилиндрт хэмжиж, бага гарсанд тосны сорил хийх", "Цацагч бүрийг стенд дээр шалгаж жийргэвчээр тохируулах / солих",
      "Хавхлагын завсрыг хэмжиж нормд тохируулах (дараа нь шахалтыг дахин шалга)", "Раскепийг 8 тохойд, үндсэн холхивчийн завсрыг хэмжих", "Шийдвэр бүрийг бүртгэж «Дүгнэлт»"],
    params: [
      { k: "ts", n: "Хэсэг", opts: DTS.map((n, i) => [i, `${i + 1}. ${n}`]), v: 0 },
      { k: "cy", n: "Цилиндр / цацагч (тохой = цилиндрийн № 1–8)", opts: DCN.map((n, i) => [i, `${n} (${i < 8 ? "зүүн" : "баруун"} эгнээ ${(i % 8) + 1})`]), v: 0 },
      { k: "mb", n: "Үндсэн холхивч", opts: Array.from({ length: 9 }, (_, i) => [i, `№${i + 1}`]), v: 0 },
      { k: "sh", n: "Цацагчийн жийргэвч Δ", u: "мм", min: -0.3, max: 0.3, step: 0.05, v: 0.1 },
      { k: "vi", n: "Тохируулах завсар — сорох", u: "мм", min: 0.2, max: 0.7, step: 0.01, v: 0.35 },
      { k: "ve", n: "Тохируулах завсар — яндан", u: "мм", min: 0.2, max: 0.7, step: 0.01, v: 0.35 },
      { k: "dg", n: "Шийдвэр", opts: DDC.map((n, i) => [i, n]), v: 0 },
    ],
    actions: [{ k: "meas", n: "Хэмжих", icon: "search", pri: true }, { k: "oil", n: "Тосны сорил", icon: "drop" }, { k: "pump", n: "Шахах (стенд)", icon: "drop", hold: true },
      { k: "shim", n: "Жийргэвч тавих", icon: "plus" }, { k: "adj", n: "Завсар тохируулах", icon: "zap" }, { k: "rec", n: "Шийдвэр бүртгэх", icon: "rec" },
      { k: "sum", n: "Дүгнэлт", icon: "check" }, { k: "new", n: "Дараагийн хөдөлгүүр", icon: "shuffle" }],
    chart: { x: "Цилиндр", y: "Шахалт, МПа", type: "line", series: [{ n: "МПа" }] },
    cols: ["Хэсэг", "Цилиндр / №", "Хэмжилт 1", "Хэмжилт 2", "Норм (сургалтын)", "Тайлбар"],
    view: { pos: [2.0, 8.0, 14.8], target: [1.0, 1.9, 0.6] },
    reset() {
      seed = newSeed(); G = dsGen(seed); adj = new Array(16).fill(0); vo = {}; dec = {}; ri = mc = mw = mvB = mi = mr = mbm = 0; pump = null; pres = 0; crA = null; look = "";
      X.clearRows(); X.result(null); refresh();
    },
    onParam(k) {
      if (k === "ts") { pump = null; pres = 0; X.step([0, 1, 2, 3, 3][tsOf()]); }
      if (k !== "sh" && k !== "vi" && k !== "ve") refresh();
    },
    onAction(k, on) {
      const ts = tsOf(), c = cyOf();
      if (k === "pump") {
        if (on === false) { if (pump) { if (pump.op) { mi |= 1 << pump.c; const p = cPo(pump.c), s = cSp(pump.c);
          X.row([DTS[1], DCN[pump.c], `${nf(p, 1)} МПа`, DSP[s], "32 ± 1 МПа, манан", okPo(pump.c) ? "нормд" : s ? "ХОШУУ СОЛИХ" : "ЖИЙРГЭВЧЭЭР ТОХИРУУЛАХ"]); refresh(); }
          pump = null; } return; }
        if (ts !== 1) { X.setParam("ts", 1); refresh(); }
        pump = { c, t: 0, op: false, pk: 0 }; pres = 0; X.plotClear(); X.step(1); return;
      }
      if (k === "meas") measure();
      else if (k === "oil") {
        if (ts !== 0) { X.note("Тосны сорил — «Шахалтын даралт» хэсэгт", true); return; }
        if (!bit(mc, c)) { X.note("Эхлээд шахалтыг хуурай хэмжинэ", true); return; }
        mw |= 1 << c; const p = cPc(c), w = cWet(c), p2 = r2(p + w); crA = { t: 0, dur: 2 };
        X.row(["Тосны сорил", DCN[c], `${nf(p, 2)} → ${nf(p2, 2)} МПа`, `+${nf(w, 2)}`, "≥ +0.3 → цагираг", w >= 0.3 ? "цагираг (поршений)" : p < DPC ? "хавхлага эсвэл завсар" : "хэвийн"]); X.step(0);
      } else if (k === "shim") {
        if (ts !== 1) { X.note("Жийргэвч — «Цацагчийн стенд» хэсэгт", true); return; }
        if (bit(ri, c)) { X.note("Шинэ хошуу тохируулагдсан ирдэг", true); return; }
        const d = r2(num(P.sh, -0.3, 0.3, 0)); adj[c] = r2(clamp(adj[c] + d, -1, 1)); mi &= ~(1 << c);
        X.row(["Жийргэвч", DCN[c], `${d >= 0 ? "+" : ""}${nf(d, 2)} мм`, `нийт ${adj[c] >= 0 ? "+" : ""}${nf(adj[c], 2)} мм`, "+0.1 мм ≈ +1 МПа", "дахин шалгана"]);
          X.note(`${DCN[c]}: жийргэвч өөрчлөв — стенд дээр дахин шалгана уу`);
      } else if (k === "adj") {
        if (ts !== 2) { X.note("Завсар тохируулах — «Хавхлагын завсар» хэсэгт", true); return; }
        if (!bit(mvB, c)) { X.note("Эхлээд щупаар хэмжинэ", true); return; }
        const a = r2(num(P.vi, 0.2, 0.7, 0.4)), b = r2(num(P.ve, 0.2, 0.7, 0.5)); vo[c] = [a, b];
        X.row(["Завсар тохируулав", DCN[c], `сорох ${nf(a, 2)}`, `яндан ${nf(b, 2)}`, "0.40 / 0.50 ± 0.05", vOk(a, DVI) && vOk(b, DVE) ? "нормд" : "НОРМООС ГАДУУР"]); X.step(2); refresh();
      } else if (k === "rec") record();
      else if (k === "sum") summary();
      else if (k === "new") { I.reset(); X.note("Дараагийн хөдөлгүүр засварт ирлээ"); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); tk += dt; const ts = tsOf(), c = cyOf(), g = g10(dt);
      if (crA) { crA.t += dt; CS.rotation.x = TAU * clamp(crA.t / crA.dur, 0, 1); if (crA.t >= crA.dur) crA = null; }
      if (ts === 0) { const p = bit(mc, c) ? cPc(c) : 0, f = crA ? 1 - Math.exp(-3 * crA.t) : 1; cmp.set(p * f); }
      let burst = 0;
      if (pump) { pump.t += dt; const po = cPo(pump.c), s = cSp(pump.c); pres += dt * 14; lev.rotation.z = 0.5 * Math.sin(pump.t * 9);
        if (pres >= po) { pump.op = true; pump.pk = po; burst = 1; pres = po - 3; } else if (s === 2 && pres > po - 4 && sr() < 0.2) burst = 2;
        if (g) X.plot(0, r1(pump.t), r1(pres)); }
      else pres = Math.max(0, pres - dt * 6);
      bg.set(pres);
      const s = pump ? cSp(pump.c) : 0, n0 = burst === 2 ? 2 : burst ? (low ? 30 : 80) : 0; let made = 0;
      for (let i = 0; i < spr.n; i++) {
        if (made < n0 && sA[i] > 0.6) { made++; sA[i] = 0; spr.pos.set([6.0, 1.4, 2.3], i * 3); const w = s === 1 ? 0.15 : burst === 2 ? 0.05 : 1.1;
          sV.set([(sr() - 0.5) * w, -2.6 - sr(), (sr() - 0.5) * w], i * 3); }
        sA[i] += dt; const a = sA[i] < 0.6; if (a) for (let q = 0; q < 3; q++) spr.pos[i * 3 + q] += sV[i * 3 + q] * dt * (spr.pos[i * 3 + 1] < 0.95 ? 0 : 1);
        spr.al[i] = a ? 0.75 * (1 - sA[i] / 0.6) : 0; spr.sz[i] = 0.03; spr.pc.set([0.95, 0.85, 0.55], i * 3);
      }
      spr.upd();
      if (dirty && g) { dirty = false; scene(); }
    },
    read() {
      const ts = tsOf(), c = cyOf(), k = thOf(), m = mbOf(), d = dec[ts * 100 + item(ts)];
      const base = [["Хэсэг", DTS[ts]], ["Шийдвэр", d ? DDC[d] : "—"]];
      if (ts === 0) return [...base, ["Цилиндр", DCN[c]], ["Шахалт", bit(mc, c) ? nf(cPc(c), 2) : "—", "МПа"], ["Тосны сорил", bit(mw, c) ? `+${nf(cWet(c), 2)}` : "—", "МПа"],
        ["Норм", `≥ ${DPC}`, "МПа"], ["Хэмжсэн", `${cnt(mc, 16)}/16`]];
      if (ts === 1) return [...base, ["Цацагч", `${DCN[c]}${bit(ri, c) ? " (шинэ)" : ""}`], ["Стендийн даралт", nf(pres, 1), "МПа"], ["Онгойсон", bit(mi, c) ? nf(cPo(c),
        1) : pump && pump.op ? nf(pump.pk, 1) : "—", "МПа"],
        ["Цацалт", bit(mi, c) ? DSS[cSp(c)] : "—"], ["Жийргэвч нийт", `${adj[c] >= 0 ? "+" : ""}${nf(adj[c], 2)}`, "мм"], ["Шалгасан", `${cnt(mi, 16)}/16`]];
      if (ts === 2) return [...base, ["Цилиндр", DCN[c]], ["Сорох / яндан", bit(mvB, c) ? `${nf(cVi(c), 2)} / ${nf(cVe(c), 2)}` : "—", "мм"], ["Норм", "0.40 / 0.50 ± 0.05", "мм"],
        ["Тохируулах утга", `${nf(num(P.vi, 0.2, 0.7, 0.4), 2)} / ${nf(num(P.ve, 0.2, 0.7, 0.5), 2)}`, "мм"], ["Хэмжсэн", `${cnt(mvB, 16)}/16`]];
      if (ts === 3) { const q = rdg(k), on = bit(mr, k);
        return [...base, ["Тохой", `${k + 1} (${DCN[k]}, ${DCN[k + 8]})`], ["Н / Л / В / П", on ? q.map((v) => nf(v, 2)).join(" / ") : "—", "мм"],
          ["Δбосоо / Δхэвтээ", on ? `${nf(q[2] - q[0], 2)} / ${nf(q[1] - q[3], 2)}` : "—", "мм"], ["Норм", `≤ ${DRK}`, "мм"], ["Хэмжсэн", `${cnt(mr, 8)}/8`]]; }
      return [...base, ["Холхивч", `№${m + 1}${rbB(m) ? " (шинэ)" : ""}`], ["Тосны завсар", bit(mbm, m) ? nf(cMb(m), 2) : "—", "мм"], ["Норм", "0.18–0.30 (≤ 0.35)", "мм"], ["Хэмжсэн", `${cnt(mbm, 9)}/9`]];
    },
    busy: () => !!pump || !!crA,
    snap: () => ({ sd: seed, aj: adj.slice(), vo: Object.keys(vo).map((c) => [+c, vo[c][0], vo[c][1]]), dc: Object.keys(dec).map((q) => [+q, dec[q]]), b: [ri, mc, mw, mvB, mi, mr, mbm] }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = (num(s.sd, 1, 4294967295, seed) >>> 0) || 1; G = dsGen(seed); pump = null; pres = 0; crA = null; look = "";
      adj = Array.from({ length: 16 }, (_, i) => r2(num(Array.isArray(s.aj) ? s.aj[i] : 0, -1, 1, 0)));
      vo = {}; (Array.isArray(s.vo) ? s.vo.slice(0, 16) : []).forEach((q) => { if (Array.isArray(q)) { const c = Math.round(num(q[0], 0, 15, 0));
        vo[c] = [r2(num(q[1], 0.2, 0.7, 0.4)), r2(num(q[2], 0.2, 0.7, 0.5))]; } });
      dec = {}; (Array.isArray(s.dc) ? s.dc.slice(0, 60) : []).forEach((q) => { if (!Array.isArray(q)) return; const key = Math.round(num(q[0], 0, 499, -1)), v = Math.round(num(q[1], 1, 7, 1));
        const ts = Math.floor(key / 100), i = key % 100; if (key >= 0 && ts <= 4 && i < [16, 16, 16, 8, 9][ts] && DOK[ts].includes(v)) dec[key] = v; });
      const b = Array.isArray(s.b) ? s.b : [], lim = [65535, 65535, 65535, 65535, 65535, 255, 511];
      [ri, mc, mw, mvB, mi, mr, mbm] = lim.map((l, i) => Math.round(num(b[i], 0, l, 0)));
      refresh();
    },
    dispose() {},
  };
  return I;
};

/* ======================= бүртгэл ======================= */
L.sim("rmt", (X, mode, sub) => (M[mode] || M.insp)(X, sub));
})();
