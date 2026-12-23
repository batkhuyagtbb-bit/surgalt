/* surgalt.mn — лабораторийн хөдөлгүүр «ilt»: илчит тэрэг (дизель зүтгүүр) 1–6 — салбар «ilchit», 2ТЭ116 төрлийн секц, 1520 мм цариг.
   Тоон утга бүр СУРГАЛТЫН УТГА (2ТЭ116, V16 дизель 2250 кВт, ЭД-118А төрлийн ТЭД-ийн жишээгээр — албан ёсны паспорт биш).
   gen  — нэг секцийн 3D (их бие тунгалаг/салгах): зангилааг 3D-д дарж таних дасгал (оноо, хугацаа); чадлын урсгал түлш → дизель →
          генератор → шулуутгагч → ТЭД → дугуй ба шат бүрийн АҮК; зангилааны масс·x → тэрэгний тулгуурын урвал, тэнхлэгийн ачаалал, тэнцвэржүүлэх
   dsl  — 4 тактын V16: томруулсан нэг цилиндрийн тахир-бүлүүр, хавхлага, цацалт; холимог циклийн p–V (ε, λ = p_z/p_c, ρ, p_k), бөөрөнхийлсөн
          индикаторын диаграммыг планиметрлэж p_i → N_i, η_m, N_e, g_e, η_e; 16 цилиндрийн эргүүлэх момент M(φ), асаах дараалал, жигд бус байдал δ
   etr  — синхрон зүтгэх генератор: E = c·n·Φ(I_f), 3 фазын долгион, 6/12 импульсийн шулуутгагч (U_d0 = 1.35·U_л, коммутацийн өнцөг μ, пульсац),
          усан реостатын сорилоор гадаад шинж U(I), өдөөлтийн автомат удирдлагаар U_max · P = U·I · I_max сонгомол шинж, АҮК
   ted  — цуваа өдөөлттэй ТЭД-ийн стенд (хоёр мотор харилцан ачаалах арга): n(I), M(I), η(I), талбар сулруулалт β, F(v) (75/17, Ø1050),
          коммутацийн (очийн) класс, ороомог ба их биеийн 2 масстай дулааны загвар — тасралтгүй ба цагийн гүйдэл, ачааллын хуваарь (155 °C)
   cool — хөргөлтийн хоёр хэлхээ (халуун: дизелийн хүрэм; хүйтэн: цэнэглэх агаар + тос), насос, радиаторын секц (ε-NTU), сэнс, хажуугийн ба дээд
          хаалт, термостат; гар / хоёр байрлалт / PI горим, −40…+40 °C, бөглөрсөн секцийг дулааны зургаар илрүүлэх
   fuel — сав → бүдүүн шүүлтүүр → насос → халаагуур → нарийн шүүлтүүр → өндөр даралтын насос → цацагч, буцах шугам (даралт барих хавхлага):
          даралт-урсгалын сүлжээ, g_e-ээр зарцуулалт, бага даралтаар чадал хязгаарлах, парафин (cloud цэг), явах зай; seed-ээр гэмтэл оношлох
   Гэрээ — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (том зангилааг масштабтай диорамаар). Кадр бүрд геометр, материал үүсгэхгүй; давтагдах биет —
   InstancedMesh; санамсаргүй тоо зөвхөн seed-тэй mulberry32 (snap/load-д хадгална); канвас ≤ 10 Гц; dt ≤ 0.05, хурдан динамикт дэд алхам. */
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
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v), k = d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2), s = a.toFixed(k); return (v < 0 && +s !== 0 ? "−" : "") + s; };
const rd = (v, k = 2) => +fin(v).toFixed(k);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LOW = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
const smooth = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const hash = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return clamp(Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()), -2.5, 2.5); };
  return f;
}
let SEQ = 0; const newSeed = () => (((Date.now() + ++SEQ * 7919) * 2654435761) >>> 0) || 1;
const ok = (b) => b ? "✓" : "✗";
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const at = (m, x = 0, y = 0, z = 0) => (m.position.set(x, y, z), m);
// x ба z тэнхлэгийн дагуух ТӨВТЭЙ цилиндр
const cx = (X, r, len, c, o = {}) => { const m = X.cyl(r, r, len, c, o); m.geometry.translate(0, -len / 2, 0); m.rotation.z = Math.PI / 2; return m; };
const cz = (X, r, len, c, o = {}) => { const m = X.cyl(r, r, len, c, o); m.geometry.translate(0, -len / 2, 0); m.rotation.x = Math.PI / 2; return m; };
// тогтмол InstancedMesh: list — [x,y,z, sx,sy,sz, rx,ry,rz]
function inst(X, geo, m, list, cols, parent) {
  const im = new T.InstancedMesh(geo, m, Math.max(1, list.length)), o = new T.Object3D();
  list.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(q[6] || 0, q[7] || 0, q[8] || 0); o.scale.set(q[3] ?? 1, q[4] ?? 1,
    q[5] ?? 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (cols) im.setColorAt(i, X.col(cols[i % cols.length])); });
  im.instanceMatrix.needsUpdate = true; (parent || X.g).add(im); return im;
}
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _e = T ? new T.Euler() : null;
const UPV = T ? new T.Vector3(0, 1, 0) : null, _a = T ? new T.Vector3() : null, _b = T ? new T.Vector3() : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  m.frustumCulled = false; (parent || X.g).add(m); for (let i = 0; i < Math.max(1, n); i++) hide(m, i); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) { _e.set(rx, ry, rz, "XYZ"); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
// a → b чиглэлтэй саваа (геометр: өндөр 1, суурь y = 0)
function rod(im, i, a, b, w = 1) { _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = Math.max(1e-4, _a.length()); _q.setFromUnitVectors(UPV,
  _a.multiplyScalar(1 / l)); _m4.compose(_v.set(a[0], a[1], a[2]), _q, _s.set(w, l, w)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
const rodG = (r, seg = 10) => { const g = new T.CylinderGeometry(r, r, 1, seg); g.translate(0, 0.5, 0); return g; };
// өнгөний палитр (X.col-оор): дулааны зураг 0 (хөх) … 1 (улаан)
const HEAT = [[0.12, 0.25, 0.85], [0.1, 0.7, 0.95], [0.2, 0.8, 0.3], [0.98, 0.85, 0.15], [0.95, 0.25, 0.1]];
function heat(u, out) { u = clamp(fin(u), 0, 1) * 4; const i = Math.min(3, Math.floor(u)), f = u - i, a = HEAT[i], b = HEAT[i + 1]; for (let k = 0; k < 3; k++) out[k] = lerp(a[k], b[k], f); return out; }
const toHex = (c) => "#" + c.map((v) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, "0")).join("");
function heatPal(X, n = 33) { const o = [0, 0, 0]; return Array.from({ length: n }, (_, i) => X.col(toHex(heat(i / (n - 1), o)))); }
const palAt = (pal, u) => pal[Math.round(clamp(fin(u), 0, 1) * (pal.length - 1))];
const hex3 = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px) => `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function line2(c, pts, col, lw = 2, dash) { c.strokeStyle = col; c.lineWidth = lw; c.setLineDash(dash || []); c.beginPath(); pts.forEach((p,
  i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); c.setLineDash([]); }
// манометр / заагч (1 эсвэл 2 зүүтэй): {g, set(v, v2)}
function gauge(X, o = {}) {
  const r = o.r || 0.3, lo = o.min ?? 0, hi = o.max ?? 10, st = o.step || (hi - lo) / 5, g = new T.Group();
  const body = X.cyl(r, r, 0.12, o.body || "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const cv = document.createElement("canvas"); cv.width = cv.height = 256; const c = cv.getContext("2d"); c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const ang = (v) => (-135 + 270 * (v - lo) / (hi - lo)) * D2R;
  if (o.red != null) { c.strokeStyle = "#ef4444"; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 108, ang(o.red) - Math.PI / 2, ang(o.redTo ?? hi) - Math.PI / 2); c.stroke(); }
  if (o.grn) { c.strokeStyle = "#22c55e"; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 108, ang(o.grn[0]) - Math.PI / 2, ang(o.grn[1]) - Math.PI / 2); c.stroke(); }
  for (let v = lo; v <= hi + 1e-9; v += st / 5) { const a = ang(v), maj = Math.abs((v - lo) / st - Math.round((v - lo) / st)) < 1e-6,
    l = maj ? 20 : 10; c.strokeStyle = "#111827"; c.lineWidth = maj ? 3 : 1.4; c.beginPath(); c.moveTo(Math.sin(a) * 116, -Math.cos(a) * 116); c.lineTo(Math.sin(a) * (116 - l), -Math.cos(a) * (116 - l)); c.stroke(); }
  c.font = F(22, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = lo; v <= hi + 1e-9; v += st) { const a = ang(v); c.fillText(String(+v.toFixed(2)), Math.sin(a) * 80, -Math.cos(a) * 80); }
  c.font = F(19, 800); c.fillStyle = "#334155"; c.fillText(o.unit || "МПа", 0, 46); if (o.title) { c.font = F(17, 700); c.fillText(o.title, 0, 72); }
  const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding;
  const face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); face.position.z = 0.063; g.add(face);
  const mk = (cc, z) => { const ng = new T.BoxGeometry(0.02 * r / 0.3, r * 0.8, 0.006); ng.translate(0, r * 0.8 / 2 - r * 0.1, 0); const n = new T.Mesh(ng, X.mat(cc, { r: 0.4 })); n.position.z = z; g.add(n); return n; };
  const n1 = mk(o.c1 || "#dc2626", 0.072), n2 = o.two ? mk(o.c2 || "#111827", 0.078) : null;
  const cl = (v) => clamp(fin(v, lo), lo - 0.02 * (hi - lo), hi + 0.04 * (hi - lo));
  return { g, set(v, v2) { n1.rotation.z = -ang(cl(v)); if (n2 && v2 != null) n2.rotation.z = -ang(cl(v2)); } };
}
// бөөмсийн систем (ShaderMaterial): нэг draw call, бөөм бүр өөрийн өнгө, тунгалаг, хэмжээтэй
function ptsys(X, n, o = {}) {
  const geo = new T.BufferGeometry(), pos = new Float32Array(n * 3), pc = new Float32Array(n * 3), al = new Float32Array(n), sz = new Float32Array(n);
  geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("pcol", new T.BufferAttribute(pc, 3)); geo.setAttribute("alpha",
    new T.BufferAttribute(al, 1)); geo.setAttribute("psize", new T.BufferAttribute(sz, 1));
  const m = new T.ShaderMaterial({ uniforms: { uS: { value: o.scale || 700 } }, transparent: true, depthWrite: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending,
    vertexShader: "attribute vec3 pcol; attribute float alpha; attribute float psize; uniform float uS; varying vec3 vC; varying float vA; void " +
      "main(){ vC = pcol; vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(psize * uS / max(0.2, -mv.z), 1.0, 96.0); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying vec3 vC; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; gl_FragColor = vec4(vC, vA * (1.0 - r)); }" });
  const p = new T.Points(geo, m); p.frustumCulled = false; p.renderOrder = 6; (o.parent || X.g).add(p);
  return { p, pos, pc, al, sz, n, upd() { for (const k of ["position", "pcol", "alpha", "psize"]) geo.attributes[k].needsUpdate = true; } };
}
// урсгалын бөөмс polyline замуудаар: upd(dt, speed(j) нэгж/с (≤ 0 — нуух), color(j, u, out3), size(j))
function mkPath(pts) { const v = pts.map((p) => new T.Vector3(p[0], p[1], p[2])), c = [0]; for (let i = 1; i < v.length; i++) c.push(c[i - 1] +
  v[i].distanceTo(v[i - 1])); return { v, c, L: Math.max(1e-6, c[c.length - 1]) }; }
function pathAt(pa, u, out) { const d = clamp(u, 0, 1) * pa.L; let i = 1; while (i < pa.c.length - 1 && pa.c[i] < d) i++;
  const t = (d - pa.c[i - 1]) / Math.max(1e-6, pa.c[i] - pa.c[i - 1]); return out.copy(pa.v[i - 1]).lerp(pa.v[i], t); }
function flowSys(X, defs, n, o = {}) {
  const ps = ptsys(X, n, { scale: o.scale || 520, add: o.add }), paths = defs.map(mkPath), tot = paths.reduce((s, p) => s + p.L, 0),
    pj = new Uint16Array(n), pu = new Float32Array(n), pt = new T.Vector3(), c3 = [0, 0, 0];
  let k = 0; paths.forEach((p, j) => { const m = j === paths.length - 1 ? n - k : Math.max(2, Math.round(n * p.L / tot)); for (let i = 0; i < m && k < n; i++, k++) { pj[k] = j; pu[k] = (i + hash(k)) / m; } });
  for (; k < n; k++) { pj[k] = k % paths.length; pu[k] = hash(k); }
  const jit = o.jit ?? 0.05;
  return { ps, paths, upd(dt, speed, color, size) {
    for (let i = 0; i < n; i++) {
      const j = pj[i], p = paths[j], s = speed(j, i);
      if (!(s > 0)) { ps.al[i] = 0; continue; }
      pu[i] = (pu[i] + s * dt / p.L) % 1; pathAt(p, pu[i], pt);
      ps.pos[i * 3] = pt.x + (hash(i * 3 + 1) - 0.5) * jit; ps.pos[i * 3 + 1] = pt.y + (hash(i * 3 + 2) - 0.5) * jit; ps.pos[i * 3 + 2] = pt.z + (hash(i * 3 + 3) - 0.5) * jit;
      c3[3] = 0.95; color(j, pu[i], c3, i); ps.pc[i * 3] = c3[0]; ps.pc[i * 3 + 1] = c3[1]; ps.pc[i * 3 + 2] = c3[2]; ps.al[i] = c3[3]; ps.sz[i] = size ? size(j, i) : 0.09;
    }
    ps.upd(); } };
}
// хөлтэй дэлгэц (X.screen) — {g, scr}
function board(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 768, bg: o.bg || "#0b1220" });
  g.add(at(X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }), 0, y0 - 0.08, -0.05)); scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) [-1, 1].forEach((s) => g.add(at(X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }), s * w * 0.38, 0, -0.06)));
  return { g, scr };
}
// сум (хүч, ачаалал): set(x, y, z, dx, dy, dz, урт)
function arrow(X, hex, r = 0.03) {
  const g = new T.Group(), m = own(X, hex, { e: hex, ei: 0.4, r: 0.4 });
  const sh = new T.Mesh(rodG(r), m), hd = new T.Mesh(new T.ConeGeometry(r * 2.6, 1, 14), m); g.add(sh, hd); X.g.add(g);
  return { g, m, set(x, y, z, dx, dy, dz, len) {
    const l = Math.max(1e-3, len); g.position.set(x, y, z); _v.set(dx, dy, dz); if (_v.lengthSq() < 1e-9) _v.set(0, 1, 0); _v.normalize(); g.quaternion.setFromUnitVectors(UPV, _v);
    const hl = Math.min(l * 0.4, r * 7); sh.scale.set(1, Math.max(1e-3, l - hl), 1); hd.scale.set(1, hl, 1); hd.position.y = l - hl / 2; g.visible = len > 1e-3; } };
}
const plate = (X, s, w, o = {}) => X.text(s, { w, size: o.size || 44, color: o.color || "#0f172a", bg: o.bg || "#f8fafc" });

const M = {};

/* ======================= gen — ерөнхий бүтэц: зангилаа таних, чадлын урсгал, жингийн хуваарилалт ======================= */
// [id, нэр, зориулалт, масс т, x м (секцийн төвөөс бүхээг тийш +)] — сургалтын утга
const GEN_PARTS = [
  ["cab", "Бүхээг (жолоочийн кабин)", "жолоодлогын удирдлага: хянагч, кран №395 ба №254, хэмжүүр, дохиолол", 3.5, 7.9],
  ["hv", "Өндөр хүчдэлийн камер", "зүтгэх хэлхээний контактор, реверсор, реле, хамгаалалт", 4.0, 5.75],
  ["rect", "Шулуутгагч (выпрямитель)", "генераторын 3 фазын гүйдлийг ТЭД-д тогтмол болгоно", 1.6, 4.6],
  ["gen", "Зүтгэх синхрон генератор", "дизелийн механик чадлыг 3 фазын цахилгаан болгоно", 16.0, 3.35],
  ["aux", "Туслах машин (стартер-генератор, өдөөгч)", "дизель асаах, 110 В-ын туслах тэжээл, генераторын өдөөлт", 2.0, 3.35],
  ["dsl", "Дизель (V16, 4 тактын)", "түлшний химийн энергийг механик ажил болгоно — 2250 кВт", 21.5, -0.6],
  ["comp", "Компрессор", "тоормос, элс цацагч, аппаратад шахсан агаар (гол резервуар)", 1.6, -4.2],
  ["cool", "Хөргөлтийн камер (радиатор, сэнс)", "дизелийн ус, тос, цэнэглэх агаарын дулааныг агаарт гаргана", 9.0, -6.9],
  ["tank", "Түлшний сав (рамын доор)", "дизель түлш хадгална (≈ 6 т)", 1.4, -0.5],
  ["bat", "Аккумуляторын батарей", "дизель асаах, удирдлагын хэлхээний нөөц тэжээл", 2.3, 1.4],
  ["bogie", "Гурван тэнхлэгт тэрэг", "жинг дугуйд хуваарилж, зүтгэх ба тоормосны хүчийг рам руу дамжуулна", 0, 0],
  ["ted", "Зүтгэх цахилгаан мотор (ТЭД)", "тогтмол гүйдлийг араагаар (75/17) дугуйн эргүүлэх момент болгоно", 0, 0],
];
const GEN_STAGE = [["Түлш", "#d97706"], ["Дизель", "#dc2626"], ["Генератор", "#eab308"], ["Шулуутгагч", "#06b6d4"], ["ТЭД", "#2563eb"], ["Дугуй", "#16a34a"]];
// хянагчийн позицоос чадлын урсгал (сургалтын): дизель P_e = 2250·(k/15)^1.6; туслах хэрэгцээ; Виллансын шугам B = 22 + 0.196·P_e кг/ц
function genFlow(k) {
  const x = clamp(k, 0, 15) / 15, Pe = k > 0 ? 2250 * Math.pow(x, 1.6) : 30, Pa = k > 0 ? 45 + 0.055 * Pe : 30, Pd = Math.max(0, Pe - Pa);
  const eg = k > 0 ? 0.955 - 0.05 * (1 - x) ** 3 : 0, er = 0.99, em = k > 0 ? 0.92 - 0.04 * (1 - x) ** 2 : 0, eh = 0.975;
  const B = 22 + 0.196 * Pe, Pf = B * 42500 / 3600, Pg = Pd * eg, Pr = Pg * er, Pm = Pr * em, Pw = Pm * eh;
  return { k, x, Pf, Pe, Pa, Pd, Pg, Pr, Pm, Pw, B, ee: Pe / Pf, eg, er, em, eh, et: Pw / Pf, st: [Pf, Pe, Pg, Pr, Pm, Pw] };
}
M.gen = (X) => {
  const P = X.p, low = LOW(), K = 0.85, S = (m) => m * K, RT = 0.22, Y = (m) => RT + S(m);
  const PART = GEN_PARTS.map((p) => ({ id: p[0], n: p[1], d: p[2], m: p[3], x: p[4] })), PID = PART.map((p) => p.id), byId = Object.fromEntries(PART.map((p) => [p.id, p]));
  const BODY = 24, BODYX = -1.5, SAND = 1.0, FUEL = 6.0, FUELX = -0.5, BOG = 22.5, BASE = 8.6, LIM = 23.5, NOM = 23, QN = 8;
  const AXX = [6.15, 4.3, 2.45, -2.45, -4.3, -6.15], TEDX = [6.77, 4.92, 3.07, -3.07, -4.92, -6.77];
  let seed = newSeed(), dev = null, quiz = null, att = 0, flowOn = true, fHi = 0, fLo = 0, recs = [], wbS = null, pf = genFlow(15), rot = 0, fan = 0, hl = 0;
  function mkDev(sd) { const r = rng(sd); return { m: PART.map(() => 1 + 0.045 * r.g()), x: PART.map(() => 0.1 * r.g()), bx: 0.36 * r.g(), bm: 1 +
    0.03 * r.g(), k: [0, 1].map(() => { const a = [1 + 0.006 * r.g(), 1 + 0.006 * r.g(), 1 + 0.006 * r.g()], s = (a[0] + a[1] + a[2]) / 3; return a.map((v) => v / s); }) }; }
  function wb() {
    let W = 0, Mx = 0; const add = (m, x) => { W += m; Mx += m * x; };
    PART.forEach((p, i) => { if (p.m > 0) add(p.m * dev.m[i], p.x + dev.x[i]); });
    add(BODY * dev.bm, BODYX + dev.bx); add(FUEL * num(P.fuel, 0, 100, 60) / 100, FUELX);
    const sd = SAND * num(P.sand, 0, 100, 100) / 100; add(sd / 2, 8.75); add(sd / 2, -8.75);
    const bm = num(P.bm, 0, 4, 0); if (bm > 0) add(bm, num(P.bx, -8.5, 8.5, 0));
    const xc = Mx / W, Rf = W * (0.5 + xc / BASE), Rr = W - Rf, tot = W + 2 * BOG, mean = tot / 6;
    const ax = [0, 1, 2].map((i) => (Rf + BOG) / 3 * dev.k[0][i]).concat([0, 1, 2].map((i) => (Rr + BOG) / 3 * dev.k[1][i]));
    return { W, tot, xc, Rf, Rr, ax, mean, dif: Math.abs(Rf - Rr) / 3 / mean * 100, max: Math.max(...ax), min: Math.min(...ax) };
  }

  /* ---- 3D: зам, рам, их бие (тунгалаг), зангилаанууд, тэрэг, жинлүүр ---- */
  X.add(X.box(16.4, 0.08, 2.3, "#8b857a", { r: 0.95 }), 0, 0, 0);
  inst(X, new T.BoxGeometry(0.2, 0.07, 2.05), X.mat("#5b4636", { r: 0.9 }), Array.from({ length: 30 }, (_, i) => [-7.83 + i * 0.54, 0.115, 0]));
  for (const z of [-0.646, 0.646]) X.add(X.box(16.4, 0.07, 0.07, "#a1a1aa", { m: 0.8, r: 0.35 }), 0, 0.15, z);
  const tagP = (o, id) => X.tag(o, `${byId[id].n} — ${byId[id].d}`, () => pickPart(id));
  const grp = (id, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); X.g.add(g); tagP(g, id); return g; };
  X.tag(X.add(X.box(S(18.0), S(0.38), S(3.0), "#303843", { m: 0.4, r: 0.55 }), 0, Y(1.37), 0), "Гол рам — бүх зангилааны жинг тэрэгний шкворень (тулгуур) руу дамжуулна");
  const FL = Y(1.75);
  // их бие (тунгалаг / салгах): хана, дээвэр, бүхээгийн хана
  const hullM = own(X, "#3d6b55", { r: 0.5, m: 0.2 }), stripeM = own(X, "#e7c14a", { r: 0.5 }), cabM = own(X, "#3d6b55", { r: 0.5, m: 0.2 });
  const hull = new T.Group(); X.g.add(hull);
  for (const s of [-1, 1]) { hull.add(at(X.box(S(15.8), S(3.25), 0.04, hullM), S(-1.2), FL, s * S(1.6))); hull.add(at(X.box(S(15.8), S(0.18), 0.05, stripeM), S(-1.2), Y(2.45), s * S(1.62))); }
  hull.add(at(X.box(S(15.8), 0.05, S(3.2), hullM), S(-1.2), Y(5.0), 0)); hull.add(at(X.box(0.05, S(3.25), S(3.2), hullM), S(-9.1), FL, 0));
  const cabG = new T.Group(); hull.add(cabG);
  for (const s of [-1, 1]) cabG.add(at(X.box(S(2.4), S(3.0), 0.04, cabM), S(7.9), FL, s * S(1.6)));
  cabG.add(at(X.box(S(2.6), 0.05, S(3.2), cabM), S(7.9), Y(4.75), 0)); cabG.add(at(X.box(0.05, S(1.4), S(3.2), cabM), S(9.15), FL, 0));
  const winM = own(X, "#0f2a3a", { op: 0.55, r: 0.1, m: 0.3 }); cabG.add(at(X.box(0.04, S(1.0), S(2.8), winM), S(9.16), Y(3.2), 0));
  for (const s of [-1, 1]) cabG.add(at(X.box(S(1.2), S(0.9), 0.03, winM), S(8.1), Y(3.3), s * S(1.62)));
  function setHull() { const v = oneOf(P.hull, ["glass", "off", "wall"], "glass"), op = v === "wall" ? 1 : 0.16;
    hull.visible = v !== "off"; for (const m of [hullM, stripeM, cabM]) { m.transparent = op < 1; m.opacity = op; m.depthWrite = op >= 1; m.needsUpdate = true; } }
  // бүхээг
  const cab = grp("cab"); cab.add(at(X.box(S(2.4), S(2.9), S(3.0), own(X, "#93c5fd", { op: 0.07 })), S(7.9), FL, 0));
  cab.add(at(X.box(S(0.7), S(1.0), S(2.6), "#334155", { r: 0.5 }), S(8.7), FL, 0)); cab.add(at(X.box(S(0.5), S(0.12), S(2.4), "#111827"), S(8.75), FL + S(1.0), 0));
  for (const s of [-1, 1]) { cab.add(at(X.box(S(0.5), S(0.5), S(0.5), "#7c2d12"), S(7.8), FL, s * S(0.85))); cab.add(at(X.box(S(0.1), S(0.6), S(0.5), "#7c2d12"), S(7.5), FL + S(0.5), s * S(0.85))); }
  // өндөр хүчдэлийн камер, шулуутгагч
  const hv = grp("hv"); hv.add(at(X.box(S(1.6), S(2.3), S(2.4), "#9aa3ad", { r: 0.5, m: 0.3 }), S(5.75), FL, 0));
  hv.add(at(plate(X, "⚡ ӨНДӨР ХҮЧДЭЛ", 0.9, { size: 40, color: "#111827", bg: "#facc15" }), S(5.75), FL + S(1.7), S(1.21) + 0.01));
  inst(X, new T.BoxGeometry(S(0.03), S(2.1), 0.01), X.mat("#4b5563"), [[S(5.35), FL + S(1.1), S(1.21) + 0.006], [S(6.15), FL + S(1.1), S(1.21) + 0.006]], null, hv);
  const rect = grp("rect"); rect.add(at(X.box(S(0.55), S(1.9), S(1.9), "#475569", { r: 0.45, m: 0.4 }), S(4.6), FL, 0));
  inst(X, new T.BoxGeometry(S(0.6), 0.025, S(1.95)), X.mat("#cbd5e1", { m: 0.7, r: 0.3 }), Array.from({ length: 8 }, (_, i) => [S(4.6), FL + S(0.3 + i * 0.2), 0]), null, rect);
  // генератор, туслах машин
  const gen = grp("gen"); gen.add(at(cx(X, S(0.95), S(1.75), "#1e3a5f", { m: 0.45, r: 0.45, seg: 36 }), S(3.35), Y(2.75), 0));
  inst(X, new T.TorusGeometry(S(0.96), 0.025, 6, 36), X.mat("#16324f", { m: 0.5 }), [0, 1, 2, 3].map((i) => [S(2.65 + i * 0.47), Y(2.75), 0, 1, 1, 1, 0, Math.PI / 2, 0]), null, gen);
  gen.add(at(X.box(S(1.5), S(0.95), S(1.6), "#273244", { m: 0.3 }), S(3.35), FL, 0));
  const aux = grp("aux"); aux.add(at(cx(X, S(0.3), S(1.1), "#64748b", { m: 0.5, r: 0.4 }), S(3.35), Y(4.05), 0)); aux.add(at(cx(X, S(0.2), S(0.4), "#94a3b8", { m: 0.6 }), S(4.05), Y(4.05), 0));
  // дизель V16
  const dsl = grp("dsl"); dsl.add(at(X.box(S(5.8), S(1.15), S(1.5), "#4b5563", { m: 0.5, r: 0.45 }), S(-0.6), FL, 0));
  for (const s of [-1, 1]) { const hd = X.box(S(5.5), S(1.0), S(0.6), "#6b7280", { m: 0.5, r: 0.4 }); hd.position.set(S(-0.6), FL + S(1.1), s * S(0.18)); hd.rotation.x = s * 0.4; dsl.add(hd);
    dsl.add(at(X.box(S(5.4), S(0.1), S(0.12), "#facc15", { m: 0.4 }), S(-0.6), FL + S(2.15), s * S(0.62))); }
  inst(X, new T.CylinderGeometry(S(0.07), S(0.07), S(0.3), 10), X.mat("#cbd5e1", { m: 0.7 }), Array.from({ length: 16 }, (_, i) => [S(-3.2 + (i >> 1) * 0.72), FL + S(2.2), (i & 1 ? 1 : -1) * S(0.5)]), null, dsl);
  const tc = cx(X, S(0.42), S(0.9), "#8b8f96", { m: 0.75, r: 0.35 }); dsl.add(at(tc, S(-3.75), FL + S(2.35), 0));
  dsl.add(at(X.cyl(S(0.2), S(0.22), S(1.2), "#4b5563", { m: 0.5 }), S(-3.75), FL + S(2.55), 0));
  // компрессор
  const comp = grp("comp"); comp.add(at(X.box(S(0.9), S(0.75), S(1.0), "#1f4e3d", { m: 0.35 }), S(-4.3), FL, S(-0.6)));
  for (const s of [-1, 1]) comp.add(at(X.cyl(S(0.17), S(0.17), S(0.55), "#2f6f57", { m: 0.4 }), S(-4.3 + s * 0.22), FL + S(0.75), S(-0.6)));
  comp.add(at(X.cyl(S(0.32), S(0.32), S(1.6), "#64748b", { m: 0.5 }), S(-4.3), FL, S(0.75)));
  // хөргөлтийн камер: радиатор, 2 сэнс
  const cool = grp("cool"); cool.add(at(X.box(S(4.3), S(0.35), S(2.6), "#1f2937"), S(-6.95), FL, 0));
  const radL = []; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) radL.push([S(-8.8 + i * 0.46), FL + S(1.8), s * S(1.35), 1, 1, 1, -s * 0.12, 0, 0]);
  inst(X, new T.BoxGeometry(S(0.4), S(2.4), S(0.12)), X.mat("#b45309", { m: 0.6, r: 0.4 }), radL, null, cool);
  const fans = [-7.85, -6.0].map((x) => { const f = new T.Group(); f.position.set(S(x), Y(4.75), 0); cool.add(f); f.add(X.cyl(S(0.15), S(0.15), S(0.15), "#334155"));
    inst(X, new T.BoxGeometry(S(0.85), 0.02, S(0.22)), X.mat("#94a3b8", { m: 0.6, r: 0.35 }), Array.from({ length: 6 }, (_,
      i) => [Math.cos(i * TAU / 6) * S(0.45), S(0.08), Math.sin(i * TAU / 6) * S(0.45), 1, 1, 1, 0, -i * TAU / 6 + 0.0, 0.3]), null, f);
    cool.add(at(X.cyl(S(0.98), S(0.98), 0.04, "#475569", { m: 0.4, seg: 32, open: true }), S(x), Y(4.72), 0)); return f; });
  // рамын доор: түлшний сав, аккумулятор, элсний хайрцаг
  const tank = grp("tank"); tank.add(at(X.rbox(S(2.7), S(0.8), S(2.5), 0.06, "#1f2937", { r: 0.55, m: 0.3 }), S(-0.5), Y(0.45), 0));
  const lvlM = own(X, "#f59e0b", { e: "#b45309", ei: 0.4 }), lvl = X.box(S(0.08), 1, S(0.06), lvlM); tank.add(at(lvl, S(0.4), Y(0.5), S(1.26)));
  tank.add(at(X.box(S(0.12), S(0.7), 0.01, "#e5e7eb"), S(0.4), Y(0.5), S(1.255)));
  const bat = grp("bat"); bat.add(at(X.rbox(S(0.8), S(0.6), S(2.2), 0.04, "#334155", { r: 0.5 }), S(1.4), Y(0.6), 0));
  bat.add(at(plate(X, "+ 75 В −", 0.42, { size: 34, color: "#111827", bg: "#fde68a" }), S(1.4), Y(0.9), S(1.11) + 0.01));
  for (const x of [8.75, -8.75]) X.tag(X.add(X.box(S(0.4), S(0.5), S(0.5), "#7c6a46"), S(x), Y(1.15), S(1.25)), "Элсний хайрцаг — барьцалдалтыг нэмэх элс (≈ 0.5 т)");
  // тэрэг (2), дугуйн хос (6, эргэнэ), ТЭД (6)
  const wsets = [];
  [4.3, -4.3].forEach((pv) => { const b = grp("bogie");
    for (const s of [-1, 1]) { b.add(at(X.box(S(4.9), S(0.42), S(0.2), "#2b2f36", { m: 0.4 }), S(pv), Y(0.82), s * S(1.05))); for (const dx of [-1.85,
      0, 1.85]) b.add(at(X.cyl(S(0.14), S(0.14), S(0.28), "#9ca3af", { m: 0.6 }), S(pv + dx), Y(1.04), s * S(1.05))); }
    b.add(at(X.box(S(0.5), S(0.35), S(2.2), "#2b2f36", { m: 0.4 }), S(pv), Y(0.85), 0));
    b.add(at(plate(X, pv > 0 ? "1-р тэрэг" : "2-р тэрэг", 0.62, { size: 34 }), S(pv), Y(1.15), S(1.17)));
  });
  AXX.forEach((x) => { const w = new T.Group(); w.position.set(S(x), Y(0.525), 0); X.g.add(w); tagP(w, "bogie");
    w.add(cz(X, S(0.09), S(1.9), "#6b7280", { m: 0.7 })); for (const s of [-1, 1]) { const wh = cz(X, S(0.525), S(0.13), "#3f3f46", { m: 0.6, r: 0.4, seg: 28 }); wh.position.z = s * S(0.78); w.add(wh);
      const sp = X.box(S(0.08), S(0.9), S(0.02), "#e5e7eb"); sp.position.set(0, -S(0.45), s * S(0.86)); w.add(sp); } wsets.push(w); });
  TEDX.forEach((x) => { const t = grp("ted"); t.add(at(cz(X, S(0.42), S(1.0), "#1f3b5a", { m: 0.45, r: 0.45, seg: 24 }), S(x), Y(0.62), S(-0.1)));
    t.add(at(X.box(S(0.3), S(0.25), S(0.9), "#273244"), S(x + (x > 0 ? 0.3 : -0.3)), Y(0.8), 0)); });
  // жинлүүр (тэнхлэг бүрийн ачаалал), хүндийн төв, балласт, тодруулга
  const scBar = imesh(X, new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), X.mat("#ffffff", { r: 0.5 }), 6); X.tag(scBar, "Тэнхлэгийн ачааллын жинлүүр: багана — 23 тс-д 1.0 нэгж; ногоон ≤ 23.5 тс, улаан — хэтэрсэн");
  const cOK = X.col("#16a34a"), cWarn = X.col("#f59e0b"), cBad = X.col("#dc2626");
  inst(X, new T.BoxGeometry(S(0.7), 0.04, S(0.5)), X.mat("#475569"), AXX.map((x) => [S(x), 0.02, S(2.25)]));
  const nomLine = X.add(X.box(16, 0.012, 0.012, "#0f172a"), 0, 0.04 + 1.0, S(2.25)); X.tag(nomLine, "23 тс — тэнхлэгийн нэрлэсэн ачаалал");
  const cgM = own(X, "#dc2626", { e: "#dc2626", ei: 0.5 }), cg = X.sphere(0.12, cgM); X.g.add(cg); X.tag(cg, "Секцийн хөдлөх хэсгийн (рамаас дээшх) хүндийн төв x_c");
  const cgL = X.add(X.box(0.02, 1, 0.02, cgM), 0, 0, 0);
  for (const pv of [4.3, -4.3]) X.tag(X.add(X.cyl(0.0, 0.16, 0.22, "#0ea5e9", { seg: 3 }), S(pv), Y(1.15), 0), "Шкворень (тэрэгний тулгуур) — их биеийн жин энд дамжина");
  const balM = own(X, "#eab308", { r: 0.4, m: 0.3 }), bal = X.box(1, 1, 1, balM); X.g.add(bal); X.tag(bal, "Тэнцвэржүүлэх балласт (ган хавтан)");
  const hlM = own(X, "#22c55e", { e: "#22c55e", ei: 0.8, op: 0.35 }), hlB = X.box(1, 1, 1, hlM); hlB.visible = false; X.g.add(hlB);
  const t0 = plate(X, "2ТЭ116 төрлийн илчит тэрэгний нэг секц · ≈1:12", 3.4, { size: 40 }); t0.rotation.x = -Math.PI / 2; X.add(t0, 0, 0.09, S(3.45));
  // чадлын урсгалын бөөмс (м → нэгж)
  const sv = (a) => a.map((p) => [S(p[0]), Y(p[1]), S(p[2])]);
  const PATHS = [[[-0.5, 0.85, 0.9], [-0.5, 1.6, 0.9], [-0.5, 3.6, 0.9], [-2.8, 3.95, 0.9]], [[-0.6, 4.05, 0], [1.4, 4.2, 0], [2.6, 3.95, 0]], [[3.9, 3.95, 0.3], [4.6, 3.75, 0.3]],
    ...TEDX.map((x) => [[4.6, 3.6, 1.15], [4.6, 1.6, 1.15], [x, 1.6, 1.15], [x, 0.9, 0.6]]), ...TEDX.map((x, i) => [[x, 0.62, 0.45], [AXX[i], 0.3, 0.85]]), [[-0.6, 4.05, -0.6], [-4.2, 3.0, -0.6], [-6.0, 4.3, -0.6]]];
  const PST = [0, 1, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 1], PC = GEN_STAGE.map((s) => hex3(s[1])).concat([hex3("#7c3aed")]);
  const fs = flowSys(X, PATHS.map(sv), low ? 220 : 520, { jit: 0.07 });
  const flab = GEN_STAGE.map((s, i) => X.label("", [S([-0.5, -0.6, 3.35, 4.6, 4.92, -4.3][i]), Y([0.2, 5.6, 5.2, 2.6, 0.1, 0.1][i]), S([1.9, 0, 0, 1.9, 1.9, 1.9][i])]));
  const hud = X.hud(""), qbox = document.createElement("div");
  qbox.style.cssText = "position:absolute;left:50%;top:10px;transform:translateX(-50%);background:rgba(15,23,42,.9);color:#fde68a;padding:7px " +
    "14px;border-radius:12px;font:800 14px/1.3 Manrope,system-ui,sans-serif;max-width:calc(100% - 24px);text-align:center;box-shadow:0 6px 16px -8px #000";
  hud.append(qbox); qbox.hidden = true;

  /* ---- таних дасгал ---- */
  const qName = (id) => byId[id]?.n || "—";
  function quizStart() { att++; const r = rng((seed ^ (att * 0x9E3779B1)) >>> 0), ids = PID.slice(); for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    quiz = { ids: ids.slice(0, QN), i: 0, t: 0, res: [], on: true }; X.step(0); syncQ(); X.note(`Таних дасгал: ${QN} зангилааг 3D загвар дээр дарж ол (хугацаа тоологдоно)`); }
  function pickPart(id) {
    if (!quiz || !quiz.on) { X.note(`${qName(id)}: ${byId[id].d}`); return; }
    const q = quiz.ids[quiz.i], good = id === q, t = rd(quiz.t, 1); quiz.res.push([q, id, t]); showHl(q);
    X.note(good ? `✓ Зөв: ${qName(q)} (${nf(t, 1)} с)` : `✗ Та «${qName(id)}»-г сонгов — «${qName(q)}» ногоон хүрээгээр тодорлоо`, !good);
    quiz.i++; quiz.t = 0; if (quiz.i >= QN) { quiz.on = false; X.step(1); const s = qScore(); X.note(`Дасгал дууслаа: ${s.n}/${QN} зөв, дундаж ${nf(s.tm, 1)} с — ${s.pts}/40 оноо`); }
    syncQ();
  }
  function qScore() { if (!quiz) return { n: 0, tm: NaN, pts: 0, done: false }; let n = 0, tm = 0, pts = 0;
    for (const [q, a, t] of quiz.res) { tm += t; if (q === a) { n++; pts += 0.6 + 0.4 * clamp(1 - t / 20, 0, 1); } }
    return { n, tm: quiz.res.length ? tm / quiz.res.length : NaN, pts: Math.round(40 * pts / QN), done: !quiz.on && quiz.res.length >= QN }; }
  const _bb = new T.Box3(), _bc = new T.Vector3();
  function showHl(id) { const objs = []; X.g.traverse((o) => { if (o.userData.tag && o.userData.pick && o.userData.tag.startsWith(byId[id].n)) objs.push(o); }); if (!objs.length) return;
    _bb.makeEmpty(); for (const o of objs) _bb.expandByObject(o); _bb.getSize(_v); _bb.getCenter(_bc); hlB.scale.set(_v.x + 0.08, _v.y + 0.08, _v.z +
      0.08); hlB.position.set(_bc.x, _bc.y - _v.y / 2 - 0.04, _bc.z); hlB.visible = true; hl = 1.6; }
  function syncQ() { const on = !!(quiz && quiz.on); qbox.hidden = !on; if (on) qbox.textContent = `🔎 Олох зангилаа (${quiz.i + 1}/${QN}): ${qName(quiz.ids[quiz.i])} — 3D дээр дарна уу`; labelsVis(); }
  function labelsVis() { const v = flowOn && !(quiz && quiz.on); flab.forEach((l) => l.show(v)); }

  /* ---- тооцоо, байрлал ---- */
  function place() {
    wbS = wb(); pf = genFlow(Math.round(num(P.pos, 0, 15, 15)));
    const f = num(P.fuel, 0, 100, 60) / 100; lvl.scale.y = Math.max(0.002, S(0.66) * f); lvl.position.y = Y(0.52);
    wbS.ax.forEach((a, i) => { put(scBar, i, S(AXX[i]), 0.04, S(2.25), S(0.42), Math.max(0.01, a / NOM), S(0.3)); scBar.setColorAt(i, a > LIM ? cBad : a > NOM ? cWarn : cOK); }); U(scBar);
    const xc = S(wbS.xc); cg.position.set(xc, Y(5.55), 0); cgL.position.set(xc, Y(1.75), 0); cgL.scale.y = Y(5.5) - Y(1.75);
    const bm = num(P.bm, 0, 4, 0), sz = Math.cbrt(bm / 7.85); bal.visible = bm > 0; if (bm > 0) { bal.scale.set(Math.max(0.1, S(sz * 1.6)),
      Math.max(0.05, S(sz * 0.5)), Math.max(0.1, S(sz * 1.25))); bal.position.set(S(num(P.bx, -8.5, 8.5, 0)), Y(1.75), S(-0.9)); }
    const nw = (X.size().w || 999) < 560; flab.forEach((l,
      i) => l.set(nw ? `${nf(pf.st[i], 0)} кВт` : `${GEN_STAGE[i][0]}: ${nf(pf.st[i], 0)} кВт${i ? ` (η ${nf(100 * pf.st[i] / Math.max(1e-6, pf.st[i - 1]), 1)}%)` : ""}`));
    labelsVis(); setChart();
  }
  function setChart() {
    if (P.cv === "pf") { X.chartCfg({ x: "Чадлын шат", y: "Чадал, кВт", series: [{ n: "кВт" }], lines: [], yr: null }); X.bars(GEN_STAGE.map((s, i) => [s[0], Math.round(pf.st[i]), s[1]])); return; }
    X.chartCfg({ x: "Тэнхлэг (1 — бүхээг тал)", y: "Тэнхлэгийн ачаалал, тс", series: [{ n: "тс" }], lines: [{ y: LIM, n: "23.5 тс хязгаар", c: "#dc2626" }, { y: NOM, n: "23 тс", c: "#64748b" }], yr: [18, 26] });
    X.bars(wbS.ax.map((a, i) => [`${i + 1}`, rd(a, 2), a > LIM ? "#dc2626" : a > NOM ? "#f59e0b" : "#16a34a"]));
  }
  function record() {
    const w = wbS, okB = w.dif <= 1.5 && w.max <= LIM, f = num(P.fuel, 0, 100, 60);
    X.row([Math.round(f), Math.round(num(P.sand, 0, 100, 100)), rd(num(P.bm, 0, 4, 0), 1), rd(num(P.bx, -8.5, 8.5, 0), 1), rd(w.tot, 1), rd(w.xc, 3),
      rd((w.Rf + BOG) / 3, 2), rd((w.Rr + BOG) / 3, 2), rd(w.max, 2), rd(w.dif, 2), okB ? "✓ тэнцвэртэй" : w.max > LIM ? "✗ тэнхлэг > 23.5" : "✗ зөрүү > 1.5%"]);
    recs.push([rd(f, 0), rd(w.dif, 2), rd(w.max, 2)]); if (recs.length > 30) recs.shift(); X.step(3); if (okB && f <= 25 && recs.some((r) => r[0] >= 90 && r[1] <= 1.5 && r[2] <= LIM)) X.step(4);
    X.note(okB ? `Тэнцвэртэй: зөрүү ${nf(w.dif, 2)}%, хамгийн их тэнхлэг ${nf(w.max, 2)} тс` : `Тэнцвэргүй: зөрүү ${nf(w.dif, 2)}%, хамгийн их тэнхлэг ${nf(w.max, 2)} тс — балласт эсвэл түлш, элсийг өөрчил`, !okB);
  }
  function summary() {
    const s = qScore(), hiB = recs.some((r) => r[0] >= 90 && r[1] <= 1.5 && r[2] <= LIM), loB = recs.some((r) => r[0] <= 25 && r[1] <= 1.5 && r[2] <= LIM);
    const sc = s.pts + (hiB ? 20 : 0) + (loB ? 15 : 0) + (fHi >= 1 ? 15 : 0) + (fLo >= 1 ? 10 : 0), f15 = genFlow(15), f6 = genFlow(6); X.step(5);
    X.result(`<b>Ерөнхий бүтэц — ${sc}/100</b><br>${ok(s.done)} Таних дасгал: ${s.n}/${QN} зөв, дундаж ${nf(s.tm, 1)} с → ${s.pts}/40${s.done ? "" : " (дуусаагүй)"}<br>` +
      `${ok(hiB)} Дүүрэн түлштэй (≥ 90%) тэнцвэр: тэрэгний зөрүү ≤ 1.5%, тэнхлэг ≤ ${LIM} тс (20)<br>${ok(loB)} Түлш ≤ 25% үед тэнцвэр хадгалагдсан (15)<br>` +
      `${ok(fHi >= 1)} Чадлын урсгал 15-р позицод: түлш ${nf(f15.Pf, 0)} → дугуй ${nf(f15.Pw, 0)} кВт, нийт η = ${nf(f15.et * 100, 1)}% (15)<br>` +
      `${ok(fLo >= 1)} Хэсэгчилсэн ачаалалд (≤ 8-р позиц) харьцуулсан: 6-р позицод η = ${nf(f6.et * 100, 1)}% — g_e өсөж, туслах хэрэгцээний хувь нэмэгдэнэ (10)<br>` +
      `Одоогийн: тэнхлэг ${nf(wbS.min, 2)}…${nf(wbS.max, 2)} тс, x_c = ${nf(wbS.xc, 3)} м, нийт ${nf(wbS.tot, 1)} т.`);
  }

  const I = {
    title: "Илчит тэрэгний ерөнхий бүтэц: зангилаа таних, чадлын урсгал, тэнхлэгийн ачаалал",
    goal: "2ТЭ116 төрлийн <b>дизель илчит тэрэгний нэг секцийн</b> зангилааг (бүхээг, өндөр хүчдэлийн камер, дизель-генератор, туслах машин, " +
      "компрессор, хөргөлтийн камер, түлшний сав, аккумулятор, тэрэг, ТЭД) байрлал, зориулалтаар нь <b>таньж олох</b>; <b>чадлын урсгал</b> түлш → " +
      "дизель → генератор → шулуутгагч → ТЭД → дугуйн шат бүрийн АҮК-ийг үнэлэх; зангилааны масс ба байрлалаас <b>тэнхлэгийн ачааллыг</b> тооцож балластаар тэнцвэржүүлэх.",
    kit: ["2ТЭ116 төрлийн секцийн 3D загвар (≈1:12), их бие тунгалаг/салгах", "Зангилааны масс, байрлалын хүснэгт (сургалтын; seed-ээр үйлдвэрлэлийн " +
      "хазайлттай)", "Тэнхлэгийн жинлүүр (6 тэнхлэг)", "Тэнцвэржүүлэх балласт 0–4 т", "Хянагч 0–15 позиц, чадлын урсгалын заагч"],
    theory: "<p><b>Чадлын урсгал.</b> Түлшний чадал P<sub>т</sub> = B·H<sub>u</sub> (H<sub>u</sub> ≈ 42.5 МДж/кг); дизель P<sub>e</sub> = " +
      "η<sub>e</sub>·P<sub>т</sub>; туслах хэрэгцээ (сэнс, компрессор, өдөөлт) хасагдаад генератор руу P<sub>д</sub>; цаашид η<sub>г</sub> ≈ 0.955, " +
      "шулуутгагч η<sub>ш</sub> ≈ 0.99, ТЭД η<sub>м</sub> ≈ 0.92, араа η<sub>р</sub> ≈ 0.975. Нийт η = P<sub>дугуй</sub>/P<sub>т</sub> ≈ 0.32 (бүтэн " +
      "чадалд). Хэсэгчилсэн ачаалалд Виллансын шугам B = B<sub>0</sub> + g·P<sub>e</sub>-ийн сул явалтын хэсгээс g<sub>e</sub> өсөж η буурна.</p>" +
      "<p><b>Жингийн хуваарилалт.</b> Рамаас дээших масс W = Σm<sub>i</sub>, хүндийн төв x<sub>c</sub> = Σm<sub>i</sub>x<sub>i</sub>/W. Шкворень " +
        "хоорондын зай 2l = 8.6 м үед тулгуурын урвал R<sub>1</sub> = W(½ + x<sub>c</sub>/2l), R<sub>2</sub> = W − R<sub>1</sub>. Тэнхлэгийн ачаалал " +
        "2P<sub>0</sub> = (R + G<sub>тэрэг</sub>)/3. Тэрэг хоорондын зөрүү ≤ 1.5%, тэнхлэг ≤ 23.5 тс (сургалтын). Түлш, элс зарцуулагдахад тэнцвэр өөрчлөгдөнө.</p>" +
      "<p>Бүх масс, байрлал — <b>сургалтын утга</b> (2ТЭ116 төрлийн, паспорт биш).</p>",
    safety: "Илчит тэрэгний их биед зөвхөн дизелийг зогсоож, хянагчийг 0 позицод, реверсорын бариулыг авч, гараар тоормослосны дараа орно. Өндөр " +
      "хүчдэлийн камерын хаалга түгжээтэй — генератор өдөөлттэй үед нээхгүй. Дизель-генераторын өрөөнд чихэвч зүүж, эргэх хэсэг, турбо, яндангийн " +
      "халуун гадаргууд хүрэхгүй. Балласт, ачааг өргөх механизмаар, хамгаалалтын гутал, малгайтай ажиллана.",
    steps: ["«Таних дасгал»-ыг эхлүүлж 8 зангилааг 3D дээр дарж ол", "Дасгалыг хурдан, алдаагүй дуусга (оноо — зөв ба хугацаа)", "Хянагчийг 15 ба 6-р " +
      "позицод тавьж чадлын урсгал, шат бүрийн АҮК-ийг харьцуул", "Түлш, элс, балластыг өөрчилж тэнхлэгийн ачааллыг жинлэж бүртгэ", "Дүүрэн ба бага түлштэй үед тэрэг хоорондын зөрүүг ≤ 1.5% болго", "Дүгнэлт гарга"],
    params: [
      { k: "hull", n: "Их бие", opts: [["glass", "Тунгалаг хана"], ["off", "Ханагүй (салгасан)"], ["wall", "Бүтэн (будагтай)"]], v: "glass" },
      { k: "pos", n: "Хянагчийн позиц", min: 0, max: 15, step: 1, v: 15 },
      { k: "fuel", n: "Түлшний сав", u: "%", min: 0, max: 100, step: 5, v: 60 },
      { k: "sand", n: "Элсний хайрцаг", u: "%", min: 0, max: 100, step: 10, v: 100 },
      { k: "bm", n: "Балластын масс", u: "т", min: 0, max: 4, step: 0.1, v: 0 },
      { k: "bx", n: "Балластын байрлал x (+ бүхээг тал)", u: "м", min: -8.5, max: 8.5, step: 0.1, v: 0 },
      { k: "ans", n: "Хариулт (жагсаалтаас — гарын товчлуураар)", opts: PART.map((p) => [p.id, p.n]), v: "cab" },
      { k: "cv", n: "График", opts: [["ax", "Тэнхлэгийн ачаалал"], ["pf", "Чадлын урсгал (шат бүр)"]], v: "ax" },
    ],
    actions: [{ k: "quiz", n: "Таних дасгал эхлүүлэх", icon: "play", pri: true }, { k: "ans", n: "Жагсаалтаас хариулах", icon: "check" }, { k: "flow", n: "Чадлын урсгал харуулах / нуух", icon: "zap" },
      { k: "rec", n: "Жинлэж бүртгэх", icon: "rec" }, { k: "chk", n: "Дүгнэлт", icon: "check" }, { k: "new", n: "Өөр секц (seed)", icon: "shuffle" }],
    chart: { x: "Тэнхлэг", y: "тс", series: [{ n: "тс" }] },
    cols: ["Түлш, %", "Элс, %", "Балласт, т", "x_б, м", "Нийт, т", "x_c, м", "Тэнхлэг (1-р тэрэг), тс", "Тэнхлэг (2-р тэрэг), тс", "Max, тс", "Зөрүү, %", "Дүгнэлт"],
    view: { pos: [1.2, 9.6, 21.0], target: [0, 1.7, 0] },
    reset() { dev = mkDev(seed); quiz = null; att = 0; flowOn = true; fHi = fLo = 0; recs = []; hlB.visible = false; X.act("flow", { on: true }); setHull(); place(); syncQ(); X.clearRows(); X.result(null); },
    onParam(k) { if (k === "hull") setHull(); if (k === "ans") return; place(); if (k === "pos") X.step(2); },
    onAction(k) {
      if (k === "quiz") quizStart();
      else if (k === "ans") { if (!quiz || !quiz.on) { X.note("Эхлээд «Таних дасгал эхлүүлэх»-ийг дарна уу", true); return; } pickPart(oneOf(P.ans, PID, "cab")); }
      else if (k === "flow") { flowOn = !flowOn; X.act("flow", { on: flowOn }); labelsVis(); }
      else if (k === "rec") record();
      else if (k === "chk") summary();
      else if (k === "new") { seed = newSeed(); dev = mkDev(seed); recs = []; X.clearRows(); X.result(null); place(); X.note("Өөр секц: зангилааны масс, байрлалын үйлдвэрлэлийн хазайлт өөр — дахин тэнцвэржүүл"); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const on = flowOn && pf.k > 0, sp = on ? 0.4 + 2.2 * pf.x : 0;
      if (quiz && quiz.on) quiz.t += dt;
      rot += dt * sp; for (const w of wsets) w.rotation.z = -rot; fan += dt * (flowOn ? 2 + 10 * pf.x : 0); fans.forEach((f, i) => (f.rotation.y = fan * (i ? 1.1 : 1)));
      if (flowOn) { if (pf.k >= 14) fHi = Math.min(9, fHi + dt); else if (pf.k > 0 && pf.k <= 8) fLo = Math.min(9, fLo + dt); }
      if (hl > 0) { hl -= dt; hlM.opacity = 0.2 + 0.25 * Math.abs(Math.sin(hl * 6)); if (hl <= 0) hlB.visible = false; }
      fs.ps.p.visible = flowOn;
      if (flowOn) fs.upd(dt, (j) => { const Pv = j === 15 ? pf.Pa * 6 : pf.st[PST[j]]; return j === 0 || j === 15 || pf.k > 0 ? 0.5 + 2.4 * Math.sqrt(Pv / 5466) : 0; },
        (j, u, c) => { const a = PC[j === 15 ? 6 : PST[j]]; c[0] = a[0]; c[1] = a[1]; c[2] = a[2]; }, () => 0.1);
    },
    read() {
      const w = wbS, s = qScore();
      return [["Секцийн жин", nf(w.tot, 1), "т"], ["Хүндийн төв x_c", nf(w.xc, 3), "м"], ["1-р / 2-р тэрэгний тэнхлэг", `${nf((w.Rf + BOG) / 3, 2)} / ${nf((w.Rr + BOG) / 3, 2)}`, "тс"],
        ["Хамгийн их тэнхлэг", `${nf(w.max, 2)} ${w.max <= LIM ? "✓" : "✗ > 23.5"}`, "тс"], ["Тэрэг хоорондын зөрүү", `${nf(w.dif, 2)} ${w.dif <= 1.5 ? "✓" : "✗"}`, "%"],
        ["Чадал: түлш → дизель → дугуй", `${nf(pf.Pf, 0)} → ${nf(pf.Pe, 0)} → ${nf(pf.Pw, 0)}`, "кВт"], ["Нийт АҮК (дизель η_e)", `${nf(pf.et * 100, 1)} (${nf(pf.ee * 100, 1)})`, "%"],
        ["Таних дасгал", quiz ? `${s.n}/${quiz.res.length} зөв${quiz.on ? ` · ${nf(quiz.t, 1)} с` : " · дууссан"}` : "эхлээгүй"], ["Олох зангилаа", quiz && quiz.on ? qName(quiz.ids[quiz.i]) : "—"]];
    },
    busy: () => !!(quiz && quiz.on),
    snap: () => ({ seed, att, fl: flowOn, fh: rd(fHi, 2), fl2: rd(fLo, 2), recs: recs.slice(-30), q: quiz ? { ids: quiz.ids, i: quiz.i, t: rd(quiz.t, 2), res: quiz.res, on: quiz.on } : null }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = num(s.seed, 0, 4294967295, seed) >>> 0;
      if (sd !== seed) { seed = sd || 1; } dev = mkDev(seed); att = Math.round(num(s.att, 0, 1e6, 0));
      flowOn = s.fl !== false; X.act("flow", { on: flowOn }); fHi = num(s.fh, 0, 9, 0); fLo = num(s.fl2, 0, 9, 0);
      recs = Array.isArray(s.recs) ? s.recs.slice(-30).filter(Array.isArray).map((r) => [num(r[0], 0, 100, 0), num(r[1], 0, 1000, 99), num(r[2], 0, 100, 99)]) : [];
      const q = s.q; quiz = null;
      if (q && typeof q === "object" && Array.isArray(q.ids)) { const ids = q.ids.slice(0, QN).map((v) => oneOf(v, PID, "cab")); if (ids.length === QN) {
        const res = (Array.isArray(q.res) ? q.res.slice(0, QN) : []).filter(Array.isArray).map((r) => [oneOf(r[0], PID, "cab"), oneOf(r[1], PID, "cab"), num(r[2], 0, 1e5, 0)]);
        quiz = { ids, i: clamp(Math.round(num(q.i, 0, QN, res.length)), 0, QN), t: num(q.t, 0, 1e5, 0), res, on: q.on === true }; if (quiz.i >= QN) quiz.on = false; } }
      place(); syncQ();
    },
    dispose() {},
  };
  return I;
};

/* ======================= dsl — V16 дизель: индикаторын диаграмм, АҮК, асаах дараалал, жигд бус байдал ======================= */
// 1А-5Д49 төрлийн (сургалтын): D = S = 260 мм, 16 цилиндр V 45°, n_н = 1000 эрг/мин, λ_ш = r/l = 0.24
const DS = { D: 0.26, S: 0.26, z: 16, ls: 0.24, nn: 1000, Hu: 42.5, R: 287, Tk: 323, etaV: 0.86, cv: 950, n1: 1.37, n2: 1.26, mj: 230, J: 900, Pn: 2250, xi: 0.78, tid: 1, dur: 38, ke: 1.3 };
DS.Vh = Math.PI / 4 * DS.D * DS.D * DS.S; DS.Ap = Math.PI / 4 * DS.D * DS.D; DS.r = DS.S / 2;
const DS_ORD = [1, 6, 2, 5, 8, 3, 7, 4]; // тохойн асаах дараалал (сургалтын)
const dsV = (th, Vc) => { const s = Math.sin(th * D2R); return Vc + DS.Vh / 2 * (1 - Math.cos(th * D2R) + (1 - Math.sqrt(1 - DS.ls * DS.ls * s * s)) / DS.ls); };
const dsG = (th) => { const a = th * D2R, s = Math.sin(a); return s + DS.ls * Math.sin(2 * a) / (2 * Math.sqrt(1 - DS.ls * DS.ls * s * s)); };
const wrap720 = (a) => (((a + 360) % 720) + 720) % 720 - 360;
// холимог цикл (Тринклер): дулааны xv хэсэг V = const, үлдсэн нь p = const. Бодит (индикаторын) диаграмм — нэг бүсийн загвар:
// dp/dφ = (R/c_v)/V·Q₁·dx/dφ − n·p/V·dV/dφ (n = n₁ шахалт, n₂ шаталт-тэлэлт), x(φ) — хоёр Вибе функц (урьдчилан холилдсон xv + диффузийн 1 − xv), гаргах хавхлага 125°. o: {n, q г, pk МПа, eps, adv °}
function dsCycle(o) {
  const eps = o.eps, Vh = DS.Vh, Vc = Vh / (eps - 1), Va = Vc + Vh, pa = 0.96 * o.pk, Ta = DS.Tk + 12, pex = 0.9 * o.pk;
  const ma = DS.etaV * pa * 1e6 * Vh / (DS.R * Ta), mf = o.q / 1000, alpha = mf > 1e-7 ? ma / (14.3 * mf) : 99;
  const xi = DS.xi * (alpha >= 1.8 ? 1 : Math.max(0.45, 1 - 0.45 * (1.8 - alpha))), Q1 = mf * DS.Hu * 1e6 * xi, n1 = DS.n1, n2 = DS.n2;
  const pc = pa * eps ** n1, Tc = Ta * eps ** (n1 - 1), mg = ma * 1.04 + mf, cp = DS.cv + DS.R, xv = clamp(0.16 + 0.015 * o.adv, 0.1, 0.6);
  const Tz1 = Tc + xv * Q1 / (mg * DS.cv), lam = Tz1 / Tc, pz = lam * pc, Tz = Tz1 + (1 - xv) * Q1 / (mg * cp), rho = Tz / Tz1, del = eps / rho;
  const piT = pc / (eps - 1) * (lam * (rho - 1) + lam * rho / (n2 - 1) * (1 - del ** (1 - n2)) - (1 - eps ** (1 - n1)) / (n1 - 1));
  const N = 720, V = new Float32Array(N), ps = new Float32Array(N), pm = new Float32Array(N), pr = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i - 360, v = dsV(t, Vc); V[i] = v;
    const mot = t >= -180 && t <= 180 ? pa * (Va / v) ** n1 : t < -180 ? pa : pex;
    let sp = mot; if (t >= 0 && t <= 180) sp = v <= rho * Vc ? pz : pz * (rho * Vc / v) ** n2;
    ps[i] = sp; pm[i] = mot; pr[i] = mot;
  }
  const t0 = -o.adv + DS.tid, wb = (t, a, d, m) => t <= a ? 0 : 1 - Math.exp(-6.908 * Math.min(1, (t - a) / d) ** (m + 1));
  const xb = (t) => xv * wb(t, t0, 14, 2) + (1 - xv) * wb(t, t0 + 3, DS.dur, 0.8);
  let p = pa * 1e6, t = -180, x0 = 0; const h = 0.5;
  for (let k = 0; k < 720; k++) {
    const v0 = dsV(t, Vc), v1 = dsV(t + h, Vc), x1 = xb(t + h), kk = x0 > 1e-3 ? n2 : n1, vm = (v0 + v1) / 2;
    p += DS.R / DS.cv / vm * Q1 * (x1 - x0) - kk * p / vm * (v1 - v0); t += h; x0 = x1;
    if (Math.abs(t - Math.round(t)) < 1e-6) { const i = Math.round(t) + 360; if (i >= 180 && i <= 540) pr[i] = p / 1e6; }
  }
  for (let i = 0; i < N; i++) { const tt = i - 360; if (tt >= 125 && tt <= 180) pr[i] = lerp(pr[i], pex, smooth((tt - 125) / 55)); if (tt < -340) pr[i] = lerp(pex, pa, smooth((tt + 360) / 20)); }
  let piR = 0, piS = 0, pzR = 0, iz = 0; for (let i = 0; i < N; i++) { const j = (i + 1) % N, dV = V[j] - V[i]; piR += (pr[i] + pr[j]) / 2 * dV;
    piS += (i === 359 ? ps[i] : (ps[i] + ps[j]) / 2) * dV; if (pr[i] > pzR) { pzR = pr[i]; iz = i - 360; } }
  piR /= Vh; piS /= Vh;
  return { o, eps, Vc, Va, pa, Ta, ma, mf, alpha, xi, Q1, pc, Tc, Tz1, lam, pz, Tz, rho, piT, piS, pi: piR, phi: piR / Math.max(1e-6, piS), pzR, thz: iz, V, ps, pr, pm, mg };
}
function dsOut(C, n, km) {
  const cm = DS.S * n / 30, pmec = km * (0.07 + 0.012 * cm), pe = C.pi - pmec, k = DS.Vh * DS.z * n / 120 * 1000;
  const Ni = C.pi * k, Ne = pe * k, B = C.mf * DS.z * n / 120 * 3600, Pf = B / 3600 * DS.Hu * 1000;
  return { cm, pmec, pe, Ni, Ne, B, ge: Ne > 5 ? B / Ne * 1000 : NaN, ee: Ne > 0 ? Ne / Pf : 0, ei: Ni / Math.max(1e-6, Pf), em: C.pi > 0 ? pe / C.pi : 0 };
}
// цилиндр бүрийн асаах фаз (°): 0..7 — зүүн (Л) эгнээний 1..8 тохой, 8..15 — баруун (П)
const dsPhase = (ord) => Array.from({ length: 16 }, (_, c) => { const pin = (c % 8) + 1, fl = 90 * DS_ORD.indexOf(pin); return c < 8 ? fl : fl + (ord === "pair" ? 0 : 45); });
const dsCylName = (c) => `${(c % 8) + 1}${c < 8 ? "Л" : "П"}`;
function dsTorque(C, n, ord, cut) {
  const w = n * TAU / 60, rj = DS.mj * DS.r * w * w, ph = dsPhase(ord), NT = 360, M = new Float32Array(NT);
  for (let c = 0; c < 16; c++) { const arr = c === cut - 1 ? C.pm : C.pr;
    for (let k = 0; k < NT; k++) { const loc = wrap720(2 * k - ph[c]), i = loc + 360, Fg = (arr[i] - 0.1) * 1e6 * DS.Ap,
      Fj = -rj * (Math.cos(loc * D2R) + DS.ls * Math.cos(2 * loc * D2R)); M[k] += (Fg + Fj) * DS.r * dsG(loc); } }
  let Mm = 0; for (let k = 0; k < NT; k++) Mm += M[k]; Mm /= NT;
  let E = 0, lo = 0, hi = 0; for (let k = 0; k < NT; k++) { E += (M[k] - Mm) * 2 * D2R; lo = Math.min(lo, E); hi = Math.max(hi, E); }
  let mx = -1e12, mn = 1e12; for (let k = 0; k < NT; k++) { mx = Math.max(mx, M[k]); mn = Math.min(mn, M[k]); }
  return { M, Mm, dE: hi - lo, del: (hi - lo) / (DS.J * w * w), mx, mn, ph };
}
M.dsl = (X) => {
  const P = X.p, low = LOW();
  let seed = newSeed(), km = 1, C = null, O = null, TQ = null, recs = [], irr = {}, th = -360, run = true, plotT = 0;
  const kmOf = (sd) => 1 + 0.07 * rng(sd).g();
  const pars = () => ({ n: num(P.n, 350, 1050, 1000), q: num(P.q, 0.1, 1.2, 0.99), pk: num(P.pk, 0.1, 0.36, 0.3), eps: num(P.eps, 11, 15, 12.5), adv: num(P.adv, 5, 25, 15) });
  /* ---- 3D: томруулсан нэг цилиндр (1:2, огтлол) ---- */
  const CX = -4.7, CY = 1.35, R1 = 0.65, L1 = R1 / DS.ls, HB = 5.37;
  X.add(X.box(3.4, 0.2, 2.2, "#374151", { m: 0.4, r: 0.6 }), CX, 0, 0);
  for (const s of [-1, 1]) X.add(X.box(0.5, CY + 0.1, 0.3, "#4b5563", { m: 0.5 }), CX, 0.2, s * 0.62);
  const crank = new T.Group(); crank.position.set(CX, CY, 0); X.g.add(crank);
  crank.add(cz(X, 0.2, 1.5, "#9ca3af", { m: 0.85, r: 0.25 }));
  for (const s of [-1, 1]) { const web = X.box(0.6, 1.25, 0.14, "#64748b", { m: 0.7, r: 0.35 }); web.position.set(0, -0.55, s * 0.24); crank.add(web); }
  crank.add(at(cz(X, 0.16, 0.62, "#b45309", { m: 0.6, r: 0.35 }), 0, R1, 0)); crank.add(at(X.box(1.1, 0.42, 0.5, "#475569", { m: 0.7 }), 0, -0.85, 0));
  X.tag(crank, "Тахир гол: үндсэн хүзүү, хацар, бүлүүрийн хүзүү, эсрэг жин (r = S/2)");
  const rodM = X.box(0.2, 1, 0.16, "#94a3b8", { m: 0.8, r: 0.3 }); X.g.add(rodM); X.tag(rodM, "Бүлүүр (шатун): поршений шулуун хөдөлгөөнийг тахир голын эргэлт болгоно, λ = r/l = 0.24");
  const pis = X.cyl(0.63, 0.63, 0.95, "#cbd5e1", { m: 0.8, r: 0.3, seg: 36 }); X.g.add(pis); X.tag(pis, "Поршень (цагирагтай) — D = 260 мм (1:2 масштаб)");
  const lin = X.cyl(0.69, 0.69, 1.62, X.glass(), { seg: 40, open: true }); lin.renderOrder = 2; X.add(lin, CX, HB - 1.62, 0); X.tag(lin, "Цилиндрийн гильз (тунгалаг огтлол)");
  const head = X.box(1.9, 0.62, 1.7, "#6b7280", { m: 0.5, r: 0.45 }); X.add(head, CX, HB, 0); X.tag(head, "Цилиндрийн толгой: сорох ба гаргах хавхлага, цацагч");
  const gasM = own(X, "#93c5fd", { op: 0.3, e: "#000000", ei: 1 }), gas = X.cyl(0.62, 0.62, 1, gasM, { seg: 32 }); X.add(gas, CX, 0, 0);
  const valve = (dx, col) => { const g = new T.Group(); g.position.set(CX + dx, HB, 0); X.g.add(g); g.add(at(X.cyl(0.21, 0.21, 0.05, col, { m: 0.7 }),
    0, 0, 0)); g.add(at(X.cyl(0.035, 0.035, 1.05, "#d1d5db", { m: 0.8 }), 0, 0.05, 0));
    const spr = X.cyl(0.13, 0.13, 1, own(X, "#71717a", { m: 0.7, r: 0.4 }), { seg: 12, open: true }); spr.position.set(CX + dx, HB + 0.62, 0); X.g.add(spr); return { g, spr }; };
  const vIn = valve(-0.33, "#3b82f6"), vEx = valve(0.33, "#ef4444");
  X.tag(vIn.g, "Сорох хавхлага (цэнэглэх агаар)"); X.tag(vEx.g, "Гаргах хавхлага (яндан хий → турбо)");
  X.add(X.cyl(0.06, 0.06, 0.9, "#111827", { m: 0.6 }), CX, HB + 0.05, 0); X.tag(X.add(X.cyl(0.09, 0.05, 0.3, "#f59e0b", { m: 0.6 }), CX, HB - 0.05, 0), "Цацагч (форсунк): түлшийг ~30–35 МПа даралтаар цацна");
  X.add(X.tube([[CX - 0.6, HB + 0.3, 0], [CX - 1.3, HB + 0.3, 0], [CX - 1.6, HB + 1.0, 0]], 0.17, "#60a5fa", { r: 0.4 }));
  X.add(X.tube([[CX + 0.6, HB + 0.3, 0], [CX + 1.3, HB + 0.3, 0], [CX + 1.6, HB + 1.0, 0]], 0.17, "#9a3412", { r: 0.45, m: 0.4 }));
  const t1 = plate(X, "Нэг цилиндр (1Л) — 1:2 огтлол", 2.6, { size: 40 }); X.add(t1, CX, 0.25, 1.25);
  const spray = ptsys(X, low ? 60 : 150, { scale: 420 }), sDir = Array.from({ length: spray.n }, (_, k) => { const a = hash(k + 3) * TAU, c = 0.25 + 0.55 * hash(k + 9); return [Math.cos(a) * c, -1, Math.sin(a) * c]; });
  const strokeL = X.label("", [CX, HB + 1.55, 0], { cls: "big" });
  /* ---- 3D: V16 тахир гол (диаграмм, 1:4) ---- */
  const VX0 = 0.8, VDX = 0.86, VY = 1.75, R2 = 0.32, L2 = R2 / DS.ls, BETA = 22.5 * D2R;
  X.add(X.box(7.6, 0.2, 2.6, "#374151", { m: 0.4, r: 0.6 }), 4.0, 0, 0);
  for (let j = 0; j <= 8; j++) X.add(X.box(0.14, VY - 0.2, 0.7, "#4b5563", { m: 0.5 }), VX0 + (j - 0.5) * VDX, 0.2, 0);
  const cs = new T.Group(); cs.position.set(0, VY, 0); X.g.add(cs); X.tag(cs, "V16 тахир гол: 8 тохой, тохой бүрт 2 бүлүүр (Л ба П эгнээ), эгнээ хоорондын өнцөг 45°");
  cs.add(at(cx(X, 0.12, VDX * 8 + 0.5, "#9ca3af", { m: 0.85, r: 0.25 }), VX0 + 3.5 * VDX, 0, 0));
  const PINA = DS_ORD.map((_, j) => 0), webL = [], pinL = [];
  for (let j = 0; j < 8; j++) { const pin = j + 1, a = (-22.5 - 90 * DS_ORD.indexOf(pin)) * D2R; PINA[j] = a; const x = VX0 + j * VDX;
    for (const s of [-1, 1]) webL.push([x + s * 0.2, Math.cos(a) * R2 / 2, Math.sin(a) * R2 / 2, 1, 1, 1, a, 0, 0]); pinL.push([x, Math.cos(a) * R2, Math.sin(a) * R2, 1, 1, 1, 0, 0, Math.PI / 2]); }
  inst(X, new T.BoxGeometry(0.1, R2 + 0.3, 0.3), X.mat("#64748b", { m: 0.7, r: 0.35 }), webL, null, cs);
  inst(X, new T.CylinderGeometry(0.1, 0.1, 0.34, 14), X.mat("#b45309", { m: 0.6, r: 0.35 }), pinL, null, cs);
  const fw = new T.Group(); fw.position.set(VX0 + 8 * VDX - 0.05, VY, 0); X.g.add(fw); fw.add(cx(X, 0.95, 0.22, "#334155", { m: 0.6, r: 0.4, seg: 40 })); fw.add(at(X.box(0.24, 0.6, 0.12, "#facc15"), 0, 0.3, 0));
  X.tag(fw, "Нисдэг дугуй ба генераторын ротор (инерцийн момент J ≈ 1500 кг·м², сургалтын) — эргэлтийн жигд бус байдлыг багасгана");
  const vp = imesh(X, new T.CylinderGeometry(0.2, 0.2, 0.34, 18), X.mat("#ffffff", { m: 0.5, r: 0.35 }), 16), vr = imesh(X, rodG(0.045, 8), X.mat("#94a3b8", { m: 0.8 }), 16);
  X.tag(vp, "V16 поршень: өнгө — цилиндр доторх даралт (хөх — бага, улаан — асах үе)");
  const bankM = own(X, "#94a3b8", { op: 0.12 });
  for (const s of [-1, 1]) { const b = X.box(VDX * 8 + 0.2, 1.35, 0.62, bankM); b.position.set(VX0 + 3.5 * VDX, VY + Math.cos(BETA) * 0.75, s * Math.sin(BETA) * 0.75); b.rotation.x = s * BETA; X.g.add(b); }
  for (let j = 0; j < 8; j++) X.add(plate(X, String(j + 1), 0.26, { size: 40 }), VX0 + j * VDX, 0.4, 1.32);
  X.add(plate(X, "Л эгнээ", 0.8, { size: 36 }), VX0 - 0.55, VY + 2.55, -1.25); X.add(plate(X, "П эгнээ", 0.8, { size: 36 }), VX0 + 7 * VDX + 0.65, VY + 2.55, 1.25);
  const t2 = plate(X, "V16 тахир гол, асаах дараалал (1:4)", 2.9, { size: 40 }); X.add(t2, 4.0, 0.25, 1.55);
  const pal = heatPal(X), brd = board(X, 2.5, 1.55, 3.35, { px: 640 }); X.add(brd.g, -1.65, 0, -1.4, 0.25); X.tag(brd.scr.mesh, "Индикаторын самбар: цилиндр 1Л-ийн даралт, температур, шат");
  /* ---- тооцоо ---- */
  function recalc() {
    const o = pars(); C = dsCycle(o); O = dsOut(C, o.n, km); TQ = dsTorque(C, o.n, oneOf(P.ord, ["even", "pair"], "even"), Math.round(num(P.cut, 0, 16, 0))); setChart();
  }
  const dec = (f) => { const a = []; for (let i = 0; i < 720; i += 4) a.push(f(i)); return a; };
  function setChart() {
    const cv = oneOf(P.cv, ["pv", "pth", "M", "ge"], "pv"); X.bars(null);
    if (cv === "pv") { X.chartCfg({ x: "Эзэлхүүн V, л", y: "Даралт p, МПа", type: "line", series: [{ n: "Онолын (холимог)", c: "#94a3b8" },
      { n: "Индикатор", c: "#dc2626" }, { n: "Одоо", c: "#2563eb" }], lines: [], xr: null, yr: null });
      X.plotSet(0, dec((i) => [rd(C.V[i] * 1000, 3), rd(C.ps[i], 3)])); X.plotSet(1, dec((i) => [rd(C.V[i] * 1000, 3), rd(C.pr[i], 3)])); return; }
    if (cv === "pth") { X.chartCfg({ x: "Тахир голын өнцөг φ, ° (0 — асах ДЦ)", y: "Даралт p, МПа", type: "line", series: [{ n: "Онолын",
      c: "#94a3b8" }, { n: "Индикатор", c: "#dc2626" }, { n: "Одоо", c: "#2563eb" }], lines: [{ x: -num(P.adv, 5, 25, 15), n: "цацалт", c: "#f59e0b" }], xr: [-360, 360], yr: null });
      X.plotSet(0, dec((i) => [i - 360, rd(C.ps[i], 3)])); X.plotSet(1, dec((i) => [i - 360, rd(C.pr[i], 3)])); return; }
    if (cv === "M") { X.chartCfg({ x: "Тахир голын өнцөг φ, °", y: "Эргүүлэх момент M, кН·м", type: "line", series: [{ n: "ΣM (16 цилиндр)",
      c: "#7c3aed" }], lines: [{ y: rd(TQ.Mm / 1000, 2), n: "M_дундаж", c: "#16a34a" }], xr: [0, 720], yr: null });
      const a = []; for (let k = 0; k < 360; k += 2) a.push([2 * k, rd(TQ.M[k] / 1000, 2)]); X.plotSet(0, a); return; }
    X.chartCfg({ x: "Эффектив чадал N_e, кВт", y: "g_e, г/(кВт·ц)", type: "both",
      series: [{ n: `n = ${Math.round(num(P.n, 350, 1050, 1000))} эрг/мин`, c: "#0891b2" }, { n: "Одоо", c: "#dc2626" }], lines: [], xr: null, yr: null });
    const o = pars(), a = []; for (let q = 0.25; q <= 1.2001; q += 0.1) { const c2 = dsCycle(Object.assign({}, o, { q })), r = dsOut(c2, o.n, km);
      if (r.Ne > 50 && Number.isFinite(r.ge)) a.push([Math.round(r.Ne), Math.round(r.ge)]); }
    X.plotSet(0, a); if (Number.isFinite(O.ge)) X.plotSet(1, [[Math.round(O.Ne), Math.round(O.ge)]]);
  }
  function record() {
    const o = pars(), r = rng((seed + recs.length * 7919 + Math.round(o.n * 13 + o.q * 977)) >>> 0), piM = C.pi * (1 + 0.012 * r.g()), NeM = O.Ne * (1 + 0.008 * r.g()), k = DS.Vh * DS.z * o.n / 120 * 1000;
    const NiM = piM * k, emM = NeM / Math.max(1e-6, NiM), geM = NeM > 5 ? O.B / NeM * 1000 : NaN, eeM = NeM > 0 ? NeM / (O.B / 3600 * DS.Hu * 1000) : 0;
    X.row([Math.round(o.n), rd(o.q, 2), rd(o.pk, 2), rd(C.alpha, 2), rd(C.lam, 2), rd(C.rho, 2), rd(piM, 3), Math.round(NiM), Math.round(NeM), rd(emM, 3), Number.isFinite(geM) ? Math.round(geM) : "—", rd(eeM, 3)]);
    recs.push({ n: Math.round(o.n), q: rd(o.q, 2), al: rd(C.alpha, 2), Ne: Math.round(NeM), em: rd(emM, 3), ge: Number.isFinite(geM) ? Math.round(geM) : 0 }); if (recs.length > 40) recs.shift();
    X.step(1); if (recs.length >= 3) X.step(2);
    X.note(`Планиметр: p_i = ${nf(piM, 3)} МПа → N_i = ${nf(NiM, 0)} кВт; тоормосоор N_e = ${nf(NeM, 0)} кВт, η_m = ${nf(emM, 3)}${C.alpha < 1.8 ? " — α < 1.8: хар утаа, ξ буурав" : ""}`, C.alpha < 1.8);
  }
  function doIrr() {
    const ord = oneOf(P.ord, ["even", "pair"], "even"), cut = Math.round(num(P.cut, 0, 16, 0)), key = cut ? "cut" : ord;
    irr[key] = { d: TQ.del, mx: rd(TQ.mx / 1000, 1), mn: rd(TQ.mn / 1000, 1) }; X.step(4); X.setParam("cv", "M"); setChart();
    const how = cut ? `Цилиндр ${dsCylName(cut - 1)} тасалсан` : ord === "pair" ? "Хоёр эгнээ зэрэг асаах" : "Зөв дараалал (45° тутам)";
    X.note(`${how}: δ = 1/${nf(1 / Math.max(1e-9, TQ.del), 0)}, M ${nf(TQ.mn / 1000, 1)}…${nf(TQ.mx / 1000, 1)} кН·м`);
  }
  function summary() {
    const dist = new Set(recs.map((r) => r.n + "|" + r.q)).size, nom = recs.find((r) => r.n >= 980 && Math.abs(r.Ne - DS.Pn) <= 0.05 * DS.Pn);
    const lc = recs.some((a) => recs.some((b) => Math.abs(a.n - b.n) <= 10 && Math.abs(a.q - b.q) >= 0.15)), ir = !!irr.even && !!(irr.pair || irr.cut), em = recs.some((r) => r.em >= 0.8 && r.em <= 0.93);
    const sc = (dist >= 3 ? 25 : 0) + (nom ? 20 : 0) + (nom && nom.al >= 1.8 ? 10 : 0) + (lc ? 15 : 0) + (ir ? 20 : 0) + (em ? 10 : 0); X.step(5);
    const gmin = recs.filter((r) => r.ge > 0).reduce((m, r) => Math.min(m, r.ge), Infinity);
    X.result(`<b>Дизелийн туршилт — ${sc}/100</b><br>${ok(dist >= 3)} Ялгаатай ${dist} горимд индикаторын диаграмм авч бүртгэсэн (≥ 3) (25)<br>` +
      `${ok(!!nom)} Нэрлэсэн горим: n ≥ 980, N_e = 2250 кВт ± 5%${nom ? ` — ${nom.Ne} кВт, g_e = ${nom.ge} г/(кВт·ц)` : ""} (20)<br>${ok(!!nom && nom.al >= 1.8)} Нэрлэсэн горимд α ≥ 1.8 (утаагүй шаталт) (10)<br>` +
      `${ok(lc)} Ачааллын шинж: нэг эргэлтэд түлшний тунг ≥ 0.15 г өөрчилсөн${Number.isFinite(gmin) ? `, хамгийн бага g_e = ${gmin}` : ""} (15)<br>` +
      `${ok(ir)} Жигд бус байдал: зөв дараалал δ = ${irr.even ? "1/" + nf(1 / irr.even.d, 0) : "—"}; ` +
      `харьцуулалт ${irr.pair ? "зэрэг асаах 1/" + nf(1 / irr.pair.d, 0) : ""} ${irr.cut ? "цилиндр тасалсан 1/" + nf(1 / irr.cut.d, 0) : ""} (20)<br>` +
      `${ok(em)} Механик АҮК η_m = p_e/p_i 0.80…0.93 мужид (10)`);
  }
  /* ---- хөдөлгөөн ---- */
  const pa3 = [0, 0, 0], pb3 = [0, 0, 0], gs = gate(8), gb = gate(4);
  function draw(dt) {
    const o = pars(); if (run) th += dt * 360 * 0.35 * o.n / 1000; if (th >= 360) th -= 720;
    const loc = wrap720(th), a = loc * D2R, sA = Math.sin(a), cA = Math.cos(a);
    // том цилиндр (1Л, фаз 0)
    crank.rotation.z = -a; const px = CX + R1 * sA, py = CY + R1 * cA, yp = CY + R1 * cA + Math.sqrt(L1 * L1 - R1 * R1 * sA * sA);
    rodM.position.set(px, py, 0); _a.set(CX - px, yp - py, 0); const lr = _a.length(); rodM.quaternion.setFromUnitVectors(UPV, _a.normalize()); rodM.scale.y = lr;
    pis.position.set(CX, yp - 0.35, 0); const top = yp + 0.6; gas.position.y = top; gas.scale.y = Math.max(0.01, HB - top);
    const lift = (t0, t1, t) => (t > t0 && t < t1 ? Math.sin(Math.PI * (t - t0) / (t1 - t0)) : 0) * 0.17;
    const li = Math.max(lift(-375, -145, loc), lift(345, 585, loc)), le = Math.max(lift(125, 375, loc), lift(-595, -345, loc));
    vIn.g.position.y = HB - li; vEx.g.position.y = HB - le; vIn.spr.scale.y = 0.55 - li * 0.8; vEx.spr.scale.y = 0.55 - le * 0.8; vIn.spr.position.y = HB + 0.62; vEx.spr.position.y = HB + 0.62;
    const i = clamp(Math.round(loc) + 360, 0, 719), p = C.pr[i], T = p * 1e6 * C.V[i] / (C.mg * DS.R);
    gasM.color.copy(palAt(pal, (T - 300) / 1900)); gasM.emissive.copy(palAt(pal, (T - 300) / 1900)); gasM.emissiveIntensity = 0.25 + 1.2 * smooth((T - 900) / 900); gasM.opacity = 0.18 + 0.45 * smooth((T - 700) / 1100);
    const adv = o.adv, dur = 10 + 20 * o.q, inj = loc > -adv && loc < -adv + dur && o.q > 0.05;
    for (let k = 0; k < spray.n; k++) { const d = sDir[k], u = ((th * 0.05 + hash(k)) % 1), l = 0.08 + u * 0.45; spray.pos[k * 3] = CX + d[0] * l;
      spray.pos[k * 3 + 1] = HB - 0.08 + d[1] * l * 0.6; spray.pos[k * 3 + 2] = d[2] * l;
      spray.pc[k * 3] = 1; spray.pc[k * 3 + 1] = 0.78; spray.pc[k * 3 + 2] = 0.3; spray.al[k] = inj ? 0.85 * (1 - u) : 0; spray.sz[k] = 0.05; }
    spray.upd();
    // V16
    cs.rotation.x = th * D2R; const ph = TQ.ph, cut = Math.round(num(P.cut, 0, 16, 0));
    for (let c = 0; c < 16; c++) { const j = c % 8, bnk = c < 8 ? -1 : 1, psi = PINA[j] + th * D2R, x = VX0 + j * VDX + (c < 8 ? -0.11 : 0.11);
      pa3[0] = x; pa3[1] = VY + R2 * Math.cos(psi); pa3[2] = R2 * Math.sin(psi);
      const ab = psi - bnk * BETA, s = R2 * Math.cos(ab) + Math.sqrt(L2 * L2 - R2 * R2 * Math.sin(ab) ** 2), dy = Math.cos(BETA), dz = bnk * Math.sin(BETA);
      pb3[0] = x; pb3[1] = VY + dy * s; pb3[2] = dz * s; rod(vr, c, pa3, pb3, 1);
      put(vp, c, x, VY + dy * (s + 0.12), dz * (s + 0.12), 1, 1, 1, bnk * BETA, 0, 0);
      const lp = wrap720(th - ph[c]), pc = (c === cut - 1 ? C.pm : C.pr)[clamp(Math.round(lp) + 360, 0, 719)]; vp.setColorAt(c, palAt(pal, Math.pow(clamp((pc - 0.1) / 11, 0, 1), 0.55))); }
    U(vp); U(vr);
    if (gb(dt)) {
      const stg = loc < -180 ? "1. Сорох" : loc < 0 ? "2. Шахах" : loc < 180 ? "3. Ажлын (тэлэх)" : "4. Гаргах"; strokeL.set(`${stg}${inj ? " · цацалт" : ""}`);
      let last = 0, best = 1e9; for (let c = 0; c < 16; c++) { const d = (((th - ph[c]) % 720) + 720) % 720; if (d < best) { best = d; last = c; } }
      const L4 = [`1Л: ${stg}`, `φ = ${nf(loc, 0)}°   p = ${nf(p, 2)} МПа`, `T = ${nf(T, 0)} K${inj ? "   ЦАЦАЛТ" : ""}`, `Сүүлд асав: ${dsCylName(last)}`, `δ = 1/${nf(1 / Math.max(1e-9, TQ.del), 0)}`];
      const key = L4.join("|"); if (key !== brd.scr._k) { brd.scr._k = key; brd.scr.set((c2, W, H) => L4.forEach((s2, k) => txt(c2, s2, 18, H * (k +
        0.5) / L4.length, { f: FM(k ? 34 : 38), c: k ? (k === 2 && inj ? "#fbbf24" : "#86efac") : "#fde68a" }))); }
    }
    if (gs(dt) && (P.cv === "pv" || P.cv === "pth")) X.plotSet(2, [[P.cv === "pv" ? rd(C.V[i] * 1000, 3) : Math.round(loc), rd(p, 3)]]);
  }
  const I = {
    title: "Дизель хөдөлгүүр: индикаторын диаграмм, АҮК, асаах дараалал",
    goal: "Дөрвөн тактын V16 дизелийн (2ТЭ116 төрлийн) <b>тахир-бүлүүрийн механизм, хавхлага, цацалтын</b> ажиллагааг нэг цилиндрийн томруулсан " +
      "огтлолоор ажиглах; <b>холимог циклийн</b> p–V диаграммыг (ε, λ = p<sub>z</sub>/p<sub>c</sub>, ρ, p<sub>k</sub>) байгуулж, индикаторын " +
      "диаграммыг планиметрлэн <b>p<sub>i</sub>, N<sub>i</sub>, η<sub>m</sub>, N<sub>e</sub>, g<sub>e</sub>, η<sub>e</sub></b>-г тодорхойлох; эргэлт " +
      "ба түлшний тунгийн нөлөө, <b>асаах дараалал ба тахир голын эргэлтийн жигд бус байдлыг</b> үнэлэх.",
    kit: ["V16 дизель 1А-5Д49 төрлийн: D × S = 260 × 260 мм, V_h = 13.8 л, ε = 12.5, n_н = 1000 эрг/мин, N_e = 2250 кВт (сургалтын)", "Цахилгаан " +
      "индикатор (даралтын мэдрэгч + тахир голын өнцгийн мэдрэгч), планиметр", "Тоормосны (генераторын) ачаалал — N_e хэмжих", "Түлшний жинлүүр/хэмжих сав — g_ц, B", "Цэнэглэлтийн манометр p_k"],
    theory: "<p><b>Холимог цикл.</b> p<sub>a</sub> ≈ 0.96·p<sub>k</sub>; шахалт n<sub>1</sub> = 1.37: p<sub>c</sub> = " +
      "p<sub>a</sub>ε<sup>n<sub>1</sub></sup>, T<sub>c</sub> = T<sub>a</sub>ε<sup>n<sub>1</sub>−1</sup>. Түлшний дулаан Q<sub>1</sub> = " +
      "ξ·g<sub>ц</sub>·H<sub>u</sub> (ξ ≈ 0.70; α &lt; 1.8 үед буурна) — хэсэг нь V = const: λ = T<sub>z′</sub>/T<sub>c</sub>, үлдсэн нь p = const: ρ " +
      "= T<sub>z</sub>/T<sub>z′</sub>; тэлэлт n<sub>2</sub> = 1.26, δ = ε/ρ.</p>" +
      "<p><b>Онолын дундаж индикаторын даралт:</b> p<sub>i</sub>′ = p<sub>c</sub>/(ε−1)·[λ(ρ−1) + λρ/(n<sub>2</sub>−1)·(1 − " +
        "1/δ<sup>n<sub>2</sub>−1</sup>) − 1/(n<sub>1</sub>−1)·(1 − 1/ε<sup>n<sub>1</sub>−1</sup>)]. Бодит диаграмм бөөрөнхий: шаталт ~40° үргэлжилнэ " +
        "(Вибегийн хууль x = 1 − e<sup>−6.9(φ/φ<sub>z</sub>)<sup>m+1</sup></sup>), гаргах хавхлага 125°-д нээгдэнэ ⇒ p<sub>i</sub> = " +
        "∮p·dV/V<sub>h</sub> = φ<sub>д</sub>·p<sub>i</sub>′, φ<sub>д</sub> &lt; 1 — диаграммын бүрэн байдлын коэффициент (энэ загварт ≈ 0.8–0.85).</p>" +
      "<p><b>Чадал:</b> N<sub>i</sub> = p<sub>i</sub>·V<sub>h</sub>·i·n/(2·60) (4 тактын); механик алдагдал p<sub>м</sub> ≈ 0.07 + " +
        "0.012·c<sub>m</sub> МПа (c<sub>m</sub> = S·n/30); p<sub>e</sub> = p<sub>i</sub> − p<sub>м</sub>, η<sub>m</sub> = " +
        "p<sub>e</sub>/p<sub>i</sub>, N<sub>e</sub> = η<sub>m</sub>N<sub>i</sub>; B = g<sub>ц</sub>·i·n/120·3600; g<sub>e</sub> = B/N<sub>e</sub>; " +
        "η<sub>e</sub> = 3600/(g<sub>e</sub>·H<sub>u</sub>). Агаарын илүүдэл α = m<sub>агаар</sub>/(14.3·g<sub>ц</sub>).</p>" +
      "<p><b>Эргүүлэх момент:</b> M = Σ(F<sub>г</sub> + F<sub>j</sub>)·r·(sin φ + λ<sub>ш</sub>sin 2φ/(2√(1−λ<sub>ш</sub>²sin²φ))), F<sub>j</sub> = " +
        "−m<sub>j</sub>rω²(cos φ + λ<sub>ш</sub>cos 2φ). V16-д 720°/16 = 45° тутам асна (дараалал 1Л-1П-6Л-6П-2Л-2П-5Л-5П-8Л-8П-3Л-3П-7Л-7П-4Л-4П — " +
        "сургалтын). Жигд бус байдал δ = ΔE<sub>max</sub>/(J·ω²). Бүх тоо — сургалтын утга.</p>",
    safety: "Индикаторын мэдрэгчийг зөвхөн дизель зогссон үед индикаторын краны дээр суулгана; ажиллаж буй дизелийн краныг нээхэд халуун хий " +
      "цацагдана — нүүрний хамгаалалт. Тахир голыг гараар эргүүлэхдээ асаах системийг салгаж, «Дизелийг бүү асаа» гэсэн тэмдэг өлгөнө. Хэт эргэлтийн " +
      "(1150 эрг/мин), тосны бага даралтын хамгаалалтыг хэзээ ч хаахгүй. Яндангийн хий, турбо 500 °C-ээс их — хүрэхгүй; чихэвч зүүнэ.",
    steps: ["Тахир-бүлүүр, хавхлага, цацалтын хөдөлгөөнийг нэг цилиндрээр ажиглаж 4 тактыг ялга", "Нэрлэсэн горимд (n = 1000, g_ц ≈ 0.99 г) " +
      "индикаторын диаграмм авч p_i, N_i, N_e, η_m, g_e-г бүртгэ", "Эргэлт ба түлшний тунг өөрчилж дахин хэмжиж, ачааллын шинжийг (g_e — N_e) " +
      "байгуул", "ε, цацалтын урьдчилал, p_k-ийн λ, ρ, p_z-д үзүүлэх нөлөөг харьцуул", "Асаах дараалал ба нэг цилиндр тасалсан үеийн эргүүлэх момент, δ-г тооцоол", "Дүгнэлт гарга"],
    params: [
      { k: "n", n: "Эргэлт n", u: "эрг/мин", min: 350, max: 1050, step: 10, v: 1000 },
      { k: "q", n: "Түлшний тун g_ц (цикл, цилиндрт)", u: "г", min: 0.1, max: 1.2, step: 0.01, v: 0.99 },
      { k: "pk", n: "Цэнэглэлтийн даралт p_k (абс.)", u: "МПа", min: 0.1, max: 0.36, step: 0.01, v: 0.3 },
      { k: "eps", n: "Шахалтын зэрэг ε", min: 11, max: 15, step: 0.5, v: 12.5 },
      { k: "adv", n: "Цацалтын урьдчилал", u: "°", min: 5, max: 25, step: 1, v: 15 },
      { k: "ord", n: "Асаах дараалал", opts: [["even", "Зөв: 45° тутам (1Л-1П-6Л-6П-…)"], ["pair", "Хоёр эгнээ зэрэг (жигд бус)"]], v: "even" },
      { k: "cut", n: "Түлш тасалсан цилиндр (0 — бүгд ажиллана)", min: 0, max: 16, step: 1, v: 0, fmt: (v) => v ? dsCylName(v - 1) : "байхгүй" },
      { k: "cv", n: "График", opts: [["pv", "p–V индикаторын диаграмм"], ["pth", "p–φ (тахир голын өнцөг)"], ["M", "ΣM(φ) эргүүлэх момент"], ["ge", "Ачааллын шинж g_e(N_e)"]], v: "pv" },
    ],
    actions: [{ k: "rec", n: "Индикатор + тоормосоор хэмжих", icon: "rec", pri: true }, { k: "irr", n: "Жигд бус байдал δ тооцох", icon: "eye" }, { k: "nom", n: "Нэрлэсэн горимд тавих", icon: "reset" },
      { k: "run", n: "Хөдөлгөөн зогсоох / үргэлжлүүлэх", icon: "timer" }, { k: "chk", n: "Дүгнэлт", icon: "check" }, { k: "new", n: "Өөр дизель (seed)", icon: "shuffle" }],
    chart: { x: "V, л", y: "p, МПа", series: [{ n: "Онолын" }, { n: "Индикатор" }, { n: "Одоо" }] },
    cols: ["n, эрг/мин", "g_ц, г", "p_k, МПа", "α", "λ", "ρ", "p_i, МПа", "N_i, кВт", "N_e, кВт", "η_m", "g_e, г/кВт·ц", "η_e"],
    view: { pos: [-0.3, 8.4, 20.4], target: [-0.3, 2.4, 0] },
    reset() { km = kmOf(seed); recs = []; irr = {}; th = -360; run = true; X.act("run", { on: true }); recalc(); X.clearRows(); X.result(null); },
    onParam(k) { recalc(); if (k === "n" || k === "q") X.step(2); if (k === "eps" || k === "adv" || k === "pk") X.step(3); },
    onAction(k) {
      if (k === "rec") record();
      else if (k === "irr") doIrr();
      else if (k === "nom") { X.setParam("n", 1000); X.setParam("q", 0.99); X.setParam("pk", 0.3); X.setParam("eps", 12.5); X.setParam("adv", 15);
        recalc(); X.note("Нэрлэсэн горим: n = 1000 эрг/мин, g_ц = 0.99 г, p_k = 0.30 МПа, ε = 12.5"); }
      else if (k === "run") { run = !run; X.act("run", { on: run }); X.step(0); }
      else if (k === "chk") summary();
      else if (k === "new") { seed = newSeed(); km = kmOf(seed); recs = []; X.clearRows(); X.result(null); recalc(); X.note("Өөр дизель: механик алдагдлын коэффициент өөр (seed) — η_m-ийг дахин тогтоо"); }
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); if (C) draw(dt); },
    read() {
      const o = pars();
      return [["α (агаарын илүүдэл)", `${nf(C.alpha, 2)}${C.alpha < 1.8 ? " ✗ утаа" : ""}`], ["p_c / p_z (бодит)",
        `${nf(C.pc, 2)} / ${nf(C.pz, 2)} (${nf(C.pzR, 2)})`, "МПа"], ["λ · ρ · δ", `${nf(C.lam, 3)} · ${nf(C.rho, 3)} · ${nf(C.eps / C.rho, 2)}`],
        ["p_i: онол → индикатор (φ)", `${nf(C.piT, 3)} → ${nf(C.pi, 3)} (${nf(C.phi, 3)})`, "МПа"], ["N_i / N_e", `${nf(O.Ni, 0)} / ${nf(O.Ne, 0)}`,
          "кВт"], ["η_m · η_i · η_e", `${nf(O.em, 3)} · ${nf(O.ei, 3)} · ${nf(O.ee, 3)}`],
        ["B / g_e", `${nf(O.B, 0)} кг/ц / ${nf(O.ge, 0)}`, "г/(кВт·ц)"], ["c_m (поршений дундаж хурд)", nf(O.cm, 2), "м/с"], ["M_дундаж · δ", `${nf(TQ.Mm / 1000, 1)} кН·м · 1/${nf(1 / Math.max(1e-9, TQ.del), 0)}`],
        ["Анимац", run ? `${nf(o.n, 0)} эрг/мин, ≈ 1:${nf(1000 / (60 * 0.35), 0)} удаашруулсан` : "зогссон"]];
    },
    busy: () => false,
    snap: () => ({ seed, run, recs: recs.slice(-40), irr }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = (num(s.seed, 0, 4294967295, seed) >>> 0) || 1; km = kmOf(seed); run = s.run !== false; X.act("run", { on: run });
      recs = Array.isArray(s.recs) ? s.recs.slice(-40).filter((r) => r && typeof r === "object").map((r) => ({ n: Math.round(num(r.n, 0, 2000, 0)),
        q: num(r.q, 0, 2, 0), al: num(r.al, 0, 99, 0), Ne: Math.round(num(r.Ne, -1e4, 1e5, 0)), em: num(r.em, -5, 5, 0), ge: Math.round(num(r.ge, 0, 1e5, 0)) })) : [];
      irr = {}; if (s.irr && typeof s.irr === "object") for (const k of ["even", "pair", "cut"]) { const v = s.irr[k]; if (v &&
        typeof v === "object") irr[k] = { d: num(v.d, 1e-9, 10, 1e-3), mx: num(v.mx, -1e5, 1e5, 0), mn: num(v.mn, -1e5, 1e5, 0) }; }
      recalc();
    },
    dispose() {},
  };
  return I;
};

/* ======================= etr — синхрон генератор, 6/12 импульсийн шулуутгагч, өдөөлтийн удирдлага, реостатын сорил ======================= */
// сургалтын утга: U_d0 = K_d·n·Φ (1000 эрг/мин, Φ_н-д 780 В), богино холболтын гүйдэл I_k ∝ Φ, I_f.н = 240 А, 2p = 12 (f = p·n/60)
const ET = { Ifn: 240, Ifm: 1.35, Kd: 0.78, Ik: 10500, R: 0.0018, Xc12: 0.0008, Xc6: 0.0032, Ud: 1.0, Umax: 700, Imax: 6300, pp: 6, tauF: 0.35, Rf: 0.22 };
const etPhi = (If) => { const x = Math.max(0, If) / ET.Ifn; return 1.3 * x / (0.3 + x); };
// одоогийн «генератор» G = {kd, ik, r} (seed-ээр ±)
function etNat(G, I, n, phi, pul) {
  const E0 = G.kd * n * phi, Ik = Math.max(1, G.ik * phi), f = ET.pp * n / 60, Xc = (pul === 6 ? ET.Xc6 : ET.Xc12) * f / 100;
  if (I >= Ik) return -1;
  return E0 * Math.sqrt(1 - (I / Ik) ** 2) - G.r * I - (pul === 6 ? 1 : 2) * 3 / Math.PI * Xc * I - (I > 0 ? (pul === 6 ? 2 : 4) * ET.Ud : 0);
}
function etOp(G, n, If, Rl, pul) { // байгалийн шинж ∩ U = I·R
  const phi = etPhi(If); if (G.kd * n * phi < 5) return { I: 0, U: 0, phi };
  let a = 0, b = G.ik * phi * 0.999; for (let k = 0; k < 44; k++) { const m = (a + b) / 2; if (etNat(G, m, n, phi, pul) > m * Rl) a = m; else b = m; }
  const I = (a + b) / 2; return { I, U: Math.max(0, I * Rl), phi };
}
function etAuto(G, n, Rl, Ps, pul) { // сонгомол шинж: U ≤ U_max, U·I ≤ P, I ≤ I_max → шаардлагатай I_f
  const It = Math.min(ET.Umax / Rl, ET.Imax, Math.sqrt(Ps * 1000 / Rl)), reg = It === ET.Imax ? "I" : It === ET.Umax / Rl ? "U" : "P";
  const hiF = ET.Ifm * ET.Ifn; if (etNat(G, It, n, etPhi(hiF), pul) < It * Rl) return { If: hiF, reg: "N", It };
  let a = 0, b = hiF; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (etNat(G, It, n, etPhi(m), pul) < It * Rl) a = m; else b = m; }
  return { If: b, reg, It };
}
// шулуутгасан хүчдэлийн хэлбэр (нэгжлэгдсэн): 6 импульс — 60° секторын шугамын хүчдэлийн дугтуй, коммутацийн μ-д хоёр фазын дундаж
const et6 = (th, mu) => { const s = (((th % 60) + 60) % 60) - 30; return s < -30 + mu ? Math.cos(30 * D2R) * Math.cos((s + 30) * D2R) : Math.cos(s * D2R); };
const etU = (th, mu, pul) => pul === 6 ? et6(th, mu) : (et6(th, mu) + et6(th + 30, mu)) / 2;
function etRip(mu, pul) { let s = 0, mx = -9, mn = 9; for (let k = 0; k < 720; k++) { const v = etU(k / 2, mu, pul); s += v; mx = Math.max(mx, v);
  mn = Math.min(mn, v); } const m = s / 720; return { m, pp: (mx - mn) / m }; }
M.etr = (X) => {
  const P = X.p, low = LOW();
  let seed = newSeed(), G = null, If = 0, S = null, th = 0, rot = 0, recs = [], magP = [], rip = {}, osc = 0;
  const mkG = (sd) => { const r = rng(sd); return { kd: ET.Kd * (1 + 0.02 * r.g()), ik: ET.Ik * (1 + 0.04 * r.g()), r: ET.R * (1 + 0.08 * r.g()), nz: sd }; };
  const pul = () => (+P.pul === 6 ? 6 : 12), nOf = () => num(P.n, 350, 1000, 1000), Rl = () => num(P.R, 0.03, 1.5, 0.15), Ps = () => num(P.Ps, 300, 2050, 2050);
  const auto = () => P.mode !== "man";
  function state(IfA) {
    const n = nOf(), pu = pul(), op = etOp(G, n, IfA, Rl(), pu), f = ET.pp * n / 60, E0 = G.kd * n * op.phi, Xc = (pu === 6 ? ET.Xc6 : ET.Xc12) * f / 100;
    const ULL = Math.max(1, E0 / (pu === 6 ? 1 : 2) / 1.35), cm = clamp(1 - 2 * Xc * op.I / (Math.SQRT2 * ULL), -1, 1), mu = Math.acos(cm) / D2R;
    const dUx = (pu === 6 ? 1 : 2) * 3 / Math.PI * Xc * op.I, dUd = op.I > 0 ? (pu === 6 ? 2 : 4) * ET.Ud : 0, Pd = op.U * op.I / 1000;
    const Pcu = G.r * op.I * op.I / 1000, Pfe = 22 * (n / 1000) ** 1.5 * op.phi ** 2, Pf = IfA * IfA * ET.Rf / 1000, Pm = 9 * (n / 1000) ** 2, Pdi = dUd * op.I / 1000;
    const Pac = Pd + Pdi, Psh = Pac + Pcu + Pfe + Pf + Pm, eg = Pac > 0.5 ? Pac / Psh : 0, er = Pac > 0.5 ? Pd / Pac : 0, R6 = etRip(mu, pu);
    const reg = op.U >= ET.Umax * 0.985 ? "U" : op.I >= ET.Imax * 0.985 ? "I" : Math.abs(Pd - Ps()) / Ps() < 0.03 ? "P" : "N";
    return { n, pu, f, If: IfA, phi: op.phi, E0, U: op.U, I: op.I, Pd, mu, dUx, dUd, Pcu, Pfe, Pf, Pm, Pdi, Psh, eg, er,
      et: eg * er * 0.995 * 0.92 * 0.975, rip: R6.pp, fr: f * pu, ULL, reg };
  }
  const REG = { U: "U_max хязгаар", P: "P = U·I гипербол", I: "I_max хязгаар", N: "байгалийн шинж" };
  /* ---- 3D: дизель (хэсэг), генератор, шулуутгагч, кабель, усан реостат, хэмжүүр, осциллограф ---- */
  X.add(X.box(7.4, 0.25, 2.6, "#3f4650", { m: 0.4, r: 0.6 }), -4.6, 0, 0);
  X.tag(X.add(X.box(1.3, 2.4, 2.0, "#4b5563", { m: 0.5, r: 0.45 }), -7.55, 0.25, 0), "Дизель (хэсэг) — генераторыг n эргэлтээр эргүүлнэ");
  const GY = 1.85, gen = new T.Group(); gen.position.set(-5.2, GY, 0); X.g.add(gen);
  gen.add(cx(X, 1.45, 2.5, own(X, "#1e3a5f", { m: 0.45, r: 0.45, op: 0.55 }), { seg: 40 }));
  inst(X, new T.TorusGeometry(1.47, 0.05, 8, 40), X.mat("#16324f", { m: 0.5 }), [-1, -0.4, 0.2, 0.8, 1.2].map((x) => [x, 0, 0, 1, 1, 1, 0, Math.PI / 2, 0]), null, gen);
  gen.add(at(cx(X, 1.15, 2.3, own(X, "#b45309", { op: 0.25 })), 0, 0, 0));
  const rotor = new T.Group(); gen.add(rotor); rotor.add(cx(X, 0.45, 2.2, "#475569", { m: 0.7 }));
  const poleM = own(X, "#9a3412", { m: 0.5, r: 0.45, e: "#f97316", ei: 0 });
  inst(X, new T.BoxGeometry(2.0, 0.42, 0.5), poleM, Array.from({ length: 12 }, (_, i) => { const a = i * TAU / 12; return [0,
    Math.cos(a) * 0.78, Math.sin(a) * 0.78, 1, 1, 1, a, 0, 0]; }), null, rotor);
  X.tag(gen, "Синхрон зүтгэх генератор (2p = 12): ротор — өдөөлтийн ороомогтой туйл, статор — хоёр 3 фазын ороомог (30° шилжсэн, 12 импульс)");
  X.add(at(cx(X, 0.14, 1.2, "#9ca3af", { m: 0.85 }), -6.95, GY, 0));
  const rings = new T.Group(); rings.position.set(-6.75, GY, 0); X.g.add(rings); rings.add(cx(X, 0.3, 0.12, "#b45309",
    { m: 0.8 })); rings.add(at(cx(X, 0.3, 0.12, "#b45309", { m: 0.8 }), 0.2, 0, 0));
  X.tag(rings, "Гулсах цагираг ба сойз — өдөөлтийн гүйдэл I_f роторт орно");
  for (const dx of [0, 0.2]) X.add(X.box(0.1, 0.25, 0.14, "#111827"), -6.75 + dx, GY + 0.3, 0);
  X.add(X.box(3.0, GY - 1.0, 1.6, "#2b323c", { m: 0.3 }), -5.2, 0.25, 0);
  // шулуутгагч
  const RX = -1.85, rc = new T.Group(); rc.position.set(RX, 0.25, -0.55); X.g.add(rc);
  rc.add(at(X.box(2.1, 3.0, 0.1, "#475569", { m: 0.4 }), 0, 0, -0.55)); for (const s of [-1, 1]) rc.add(at(X.box(0.08, 3.0, 1.2, "#475569", { m: 0.4 }), s * 1.05, 0, 0));
  rc.add(at(X.box(2.1, 0.1, 1.2, "#475569"), 0, 3.0, 0));
  const diM = X.mat("#334155", { m: 0.5, r: 0.4 }), dio = imesh(X, new T.BoxGeometry(0.26, 0.3, 0.18), X.mat("#ffffff", { r: 0.4 }), 12, rc);
  inst(X, new T.BoxGeometry(0.3, 0.06, 0.6), diM, Array.from({ length: 12 }, (_, i) => [-0.75 + (i % 6) * 0.3, 0.55 + Math.floor(i / 6) * 1.15 + 0.2, -0.15]), null, rc);
  for (let i = 0; i < 12; i++) put(dio, i, -0.75 + (i % 6) * 0.3, 0.55 + Math.floor(i / 6) * 1.15, 0.05);
  U(dio); X.tag(dio, "Шулуутгагчийн диод (2 гүүр × 6): гэрэлтсэн — одоо гүйдэл дамжуулж буй; коммутацийн үед 3 диод зэрэг");
  X.tag(rc, "Шулуутгагчийн блок (2 гүүр цуваа — 12 импульс; 6 импульсийн горимд 1 гүүр)");
  const cOn = X.col("#facc15"), cOn2 = X.col("#fb923c"), cOff = X.col("#1f2937"), cDis = X.col("#64748b");
  const t1 = plate(X, "Гүүр 2 (30°)", 0.95, { size: 34 }); X.add(t1, RX - 0.45, 2.55, 0.08); const t2 = plate(X, "Гүүр 1", 0.7, { size: 34 }); X.add(t2, RX - 0.45, 1.4, 0.08);
  // кабель
  const acA = [[-3.9, GY + 0.6, 0.6], [-3.2, 2.9, 0.6], [-2.4, 2.9, 0.2]], acB = [[-3.9, GY + 0.3, 0.9], [-3.2, 2.5, 0.9], [-2.4, 2.4, 0.3]];
  X.add(X.tube(acA, 0.07, "#111827")); X.add(X.tube(acB, 0.07, "#111827"));
  const dcP = [[-0.8, 2.6, -0.3], [0.2, 2.6, 0.2], [1.2, 2.6, 0.3]], dcN = [[-0.8, 1.2, -0.3], [0.4, 0.5, 0.5], [3.4, 0.5, 0.6], [3.6, 2.6, 0.3]];
  X.tag(X.add(X.tube(dcP, 0.08, "#dc2626", { r: 0.4 })), "Тогтмол гүйдлийн «+» шин"); X.tag(X.add(X.tube(dcN, 0.08, "#2563eb", { r: 0.4 })), "Тогтмол гүйдлийн «−» шин");
  // усан реостат
  const RHX = 2.4, rh = new T.Group(); rh.position.set(RHX, 0, 0.3); X.g.add(rh);
  const tk = X.box(3.0, 1.9, 1.6, X.glass()); tk.renderOrder = 2; rh.add(tk);
  const wM = own(X, "#38bdf8", { op: 0.4, r: 0.1 }), water = X.box(2.9, 1.5, 1.5, wM); water.position.y = 0.05; rh.add(water);
  const elM = X.mat("#9ca3af", { m: 0.8, r: 0.3 }), els = [-0.9, 0.9].map((x) => { const e = X.box(0.1, 1.8, 1.1, elM); e.position.set(x, 0, 0); rh.add(e); return e; });
  rh.add(at(X.box(3.2, 0.1, 0.3, "#475569"), 0, 2.5, 0)); X.tag(rh, "Усан реостат (ачааллын эсэргүүцэл R): электродыг усанд гүн дүрэх тусам R буурна");
  const bub = X.bubbles({ parent: rh, x: 0, z: 0, r: 0.7, y0: 0.1, y1: 1.5, size: 0.05, n: low ? 30 : 70, speed: 1.2 });
  // хэмжүүр, осциллограф
  const pnl = new T.Group(); pnl.position.set(6.1, 0, 1.4); X.g.add(pnl); pnl.add(X.box(3.4, 1.0, 0.6, "#1f2937", { r: 0.5 }));
  const gU = gauge(X, { r: 0.36, min: 0, max: 800, step: 200, unit: "В", title: "U_d", red: 700 }), gI = gauge(X, { r: 0.36,
    min: 0, max: 8000, step: 2000, unit: "А", title: "I_d", red: 6300 });
  const gF = gauge(X, { r: 0.36, min: 0, max: 400, step: 100, unit: "А", title: "I_f" }), gN = gauge(X, { r: 0.36, min: 0,
    max: 1200, step: 300, unit: "эрг/мин", title: "n" });
  [gU, gI, gF, gN].forEach((g, i) => { g.g.position.set(-1.2 + i * 0.8, 1.45, 0.2); g.g.rotation.x = -0.35; pnl.add(g.g);
    pnl.add(at(X.box(0.1, 0.5, 0.1, "#334155"), -1.2 + i * 0.8, 1.0, 0.1)); });
  X.tag(pnl, "Хэмжүүр: вольтметр U_d, амперметр I_d (шунт), өдөөлтийн амперметр I_f, тахометр n");
  const osc3 = board(X, 3.1, 1.95, 2.25, { px: 768, bg: "#04140c" }); X.add(osc3.g, 6.0, 0, -1.2, -0.3); X.tag(osc3.scr.mesh,
    "Осциллограф: фазын хүчдэл ба шулуутгасан хүчдэл u_d(t), пульсац");
  const curP = flowSys(X, [acA, acB, dcP, dcN.slice().reverse()], low ? 90 : 200, { jit: 0.05 });
  const lU = X.label("", [RHX, 2.95, 0.3]);
  /* ---- тооцоо ---- */
  function target() { return auto() ? etAuto(G, nOf(), Rl(), Ps(), pul()).If : num(P.If, 0, ET.Ifm * ET.Ifn, 200); }
  function selPts() { const a = []; for (let I = 0; I <= 7000; I += 100) { const U = Math.min(ET.Umax,
    Ps() * 1000 / Math.max(1, I)); a.push([I, I > ET.Imax ? 0 : Math.round(U)]); if (I > ET.Imax) break; } return a; }
  function natPts(IfA) { const a = [], phi = etPhi(IfA), n = nOf(); for (let k = 0; k <= 40; k++) { const I = G.ik * phi * k / 40 * 0.99, U = etNat(G,
    I, n, phi, pul()); if (U <= 0) { a.push([Math.round(I), 0]); break; } a.push([Math.round(I), Math.round(U)]); } return a; }
  function setChart() {
    const cv = oneOf(P.cv, ["ui", "mag", "wave"], "ui"); X.bars(null);
    if (cv === "ui") { X.chartCfg({ x: "Гүйдэл I_d, А", y: "Хүчдэл U_d, В", type: "line", series: [{ n: "Байгалийн шинж (I_f)", c: "#94a3b8" },
      { n: "Сонгомол шинж", c: "#16a34a" }, { n: "Бүртгэсэн", c: "#2563eb" }, { n: "Ажлын цэг", c: "#dc2626" }], lines: [], xr: [0, 8000], yr: [0, 900] });
      X.plotSet(0, natPts(S ? S.If : 0)); X.plotSet(1, selPts()); X.plotSet(2, recs.map((r) => [r.I, r.U])); return; }
    if (cv === "mag") { X.chartCfg({ x: "Өдөөлтийн гүйдэл I_f, А", y: "Сул явалтын U_d0, В", type: "line", series: [{ n: `Онолын (n = ${nOf()})`,
      c: "#94a3b8" }, { n: "Хэмжсэн", c: "#7c3aed" }], lines: [{ x: ET.Ifn, n: "I_f.н", c: "#64748b" }], xr: [0, 340], yr: null });
      const a = []; for (let f = 0; f <= 324; f += 12) a.push([f, Math.round(G.kd * nOf() * etPhi(f))]); X.plotSet(0, a);
        X.plotSet(1, magP.map((q) => [q[0], q[1]])); return; }
    X.chartCfg({ x: "Хугацаа t, мс (2 үе)", y: "Хүчдэл, В", type: "line", series: [{ n: "u_a", c: "#ef4444" }, { n: "u_b", c: "#eab308" }, { n: "u_c",
      c: "#2563eb" }, { n: "u_d", c: "#111827" }], lines: [{ y: S ? Math.round(S.U) : 0, n: "U_d", c: "#16a34a" }], xr: null, yr: null });
    const s = S, Tm = 1000 / Math.max(1, s.f), amp = s.ULL * Math.SQRT2 / Math.sqrt(3), R6 = etRip(s.mu, s.pu), A = [[], [], [], []];
    for (let k = 0; k <= 144; k++) { const e = k * 5, t = rd(e / 360 * Tm, 3); for (let p = 0; p < 3; p++) A[p].push([t,
      Math.round(amp * Math.sin((e - p * 120) * D2R))]); A[3].push([t, Math.round(s.U * etU(e, s.mu, s.pu) / R6.m)]); }
    A.forEach((a, i) => X.plotSet(i, a));
  }
  function record(r0) {
    const s = S, r = rng((seed ^ (recs.length + 1) * 0x9E37) >>> 0), U = s.U * (1 + 0.004 * r.g()), I = s.I * (1 + 0.006 * r.g());
    X.row([auto() ? "автомат" : "гар", Math.round(s.n), rd(Rl(), 3), Math.round(s.If), Math.round(U), Math.round(I),
      Math.round(U * I / 1000), rd(s.mu, 1), rd(s.rip * 100, 2), rd(s.eg * 100, 1), REG[s.reg]]);
    recs.push({ m: auto() ? "a" : "m", R: rd(Rl(), 3), U: Math.round(U), I: Math.round(I), P: Math.round(U * I / 1000),
      reg: s.reg, Ps: Ps() }); if (recs.length > 60) recs.shift(); if (!r0) { X.step(2); setChart(); }
  }
  function sweep() {
    const Rs = [1.2, 0.8, 0.5, 0.34, 0.25, 0.19, 0.14, 0.1, 0.075, 0.058, 0.045, 0.035], keep = num(P.R, 0.03, 1.5, 0.15);
    for (const R of Rs) { X.setParam("R", R); If = target(); S = state(If); record(true); }
    X.setParam("R", keep); If = target(); S = state(If); X.setParam("cv", "ui"); setChart(); X.step(2);
      X.note(`Реостатын шинж: ${Rs.length} цэг (${auto() ? "автомат өдөөлт" : "гар өдөөлт"}) — графикт`);
  }
  function magTest() {
    magP = []; const r = rng((seed ^ 0xA5A5) >>> 0);
    for (let f = 0; f <= 324; f += 36) magP.push([f, Math.round(G.kd * nOf() * etPhi(f) * (1 + 0.006 * r.g()))]);
    X.setParam("cv", "mag"); setChart(); X.step(1); X.note(`Сул явалт (I = 0): E(I_f) ${magP.length} цэг — ханалтын муруй, n = ${nOf()} эрг/мин`);
  }
  function oscMeas() { rip[S.pu] = { p: rd(S.rip * 100, 2), f: Math.round(S.fr), mu: rd(S.mu, 1) }; X.setParam("cv", "wave"); setChart(); X.step(3);
    X.note(`${S.pu} импульс: пульсац ${nf(S.rip * 100, 2)}%, давтамж ${nf(S.fr, 0)} Гц, μ = ${nf(S.mu, 1)}°`); }
  function summary() {
    const a = recs.filter((r) => r.m === "a"), regs = new Set(a.map((r) => r.reg)), hyp = a.filter((r) => r.reg === "P"),
      hypOk = hyp.length >= 2 && hyp.every((r) => Math.abs(r.P - r.Ps) / r.Ps <= 0.03);
    const man = recs.filter((r) => r.m === "m").length, eta = recs.some((r) => r.P >= 1000), both = !!rip[6] && !!rip[12];
    const sc = (a.length >= 6 && regs.has("U") && regs.has("P") && regs.has("I") ? 25 : a.length >= 6 ? 12 : 0) + (hypOk ? 20 : 0) +
      (magP.length >= 5 ? 15 : 0) + (both ? 20 : 0) + (eta ? 10 : 0) + (man >= 3 ? 10 : 0); X.step(4);
    X.result(`<b>Цахилгаан дамжуулга — ${sc}/100</b><br>${ok(a.length >= 6 && regs.size >= 3)} Реостатын сорил (автомат): ${a.length} цэг, муж: ${[...regs].map((g) => REG[g]).join(", ") || "—"} (25)<br>` +
      `${ok(hypOk)} Гиперболын мужид P = U·I = P_даалгавар ± 3% (${hyp.length} цэг) (20)<br>${ok(magP.length >= 5)} Соронзлолтын (сул явалтын) муруй E(I_f) — ханалт (15)<br>` +
      `${ok(both)} Пульсац: 6 импульс ${rip[6] ? rip[6].p + "% @ " + rip[6].f + " Гц" : "—"}; 12 импульс ${rip[12] ? rip[12].p + "% @ " + rip[12].f + " Гц" : "—"} (20)<br>` +
      `${ok(eta)} P ≥ 1000 кВт үеийн АҮК: генератор η_г = ${nf(S.eg * 100, 1)}%, шулуутгагч ${nf(S.er * 100, 2)}%, дамжуулга (дугуй хүртэл) ≈ ${nf(S.et * 100, 1)}% (10)<br>` +
      `${ok(man >= 3)} Гар өдөөлтөөр байгалийн шинжийн цэг (${man}) (10)`);
  }
  const g10 = gate(10), g3 = gate(3), pc = [0, 0, 0];
  function drawOsc() {
    const s = S, R6 = etRip(s.mu, s.pu), key = [s.pu, Math.round(s.mu), Math.round(s.U), Math.round(s.f)].join("|"); if (key === osc3.scr._k) return; osc3.scr._k = key;
    osc3.scr.set((c, W, H) => {
      c.strokeStyle = "#134e2f"; c.lineWidth = 1; for (let k = 1; k < 10; k++) line2(c, [[W * k / 10, 0], [W * k / 10, H]], "#0f3d24", 1);
        for (let k = 1; k < 8; k++) line2(c, [[0, H * k / 8], [W, H * k / 8]], "#0f3d24", 1);
      const y0 = H * 0.62, sc = H * 0.5 / 800, amp = s.ULL * Math.SQRT2 / Math.sqrt(3), cols = ["#f87171", "#facc15", "#60a5fa"];
      for (let p = 0; p < 3; p++) { const pts = []; for (let k = 0; k <= 200; k++) { const e = k / 200 * 720;
        pts.push([W * k / 200, y0 - sc * amp * Math.sin((e - p * 120) * D2R)]); } line2(c, pts, cols[p], 2); }
      const pd = []; for (let k = 0; k <= 400; k++) { const e = k / 400 * 720; pd.push([W * k / 400, y0 - sc * s.U * etU(e,
        s.mu, s.pu) / R6.m]); } line2(c, pd, "#4ade80", 3.5);
      txt(c, `u_d: ${s.pu} импульс · ${nf(s.fr, 0)} Гц · пульсац ${nf(s.rip * 100, 2)}%`, 14, 26, { f: FM(24), c: "#4ade80" }); txt(c,
        `U_d = ${nf(s.U, 0)} В   μ = ${nf(s.mu, 1)}°`, 14, H - 22, { f: FM(24), c: "#bbf7d0" });
    });
  }
  const I = {
    title: "Цахилгаан дамжуулга: синхрон генератор, шулуутгагч, өдөөлтийн удирдлага",
    goal: "Зүтгэх <b>синхрон генераторын</b> ЦХХ-ийг E = c·n·Φ(I<sub>f</sub>) хамаарлаар, <b>соронзлолтын муруйг</b> сул явалтын сорилоор тогтоох; " +
      "<b>6 ба 12 импульсийн</b> шулуутгагчийн хүчдэл U<sub>d0</sub> = 1.35·U<sub>л</sub>, коммутацийн өнцөг μ, пульсацын давтамж ба хувийг " +
      "харьцуулах; <b>усан реостатын сорилоор</b> генераторын гадаад шинж U(I)-г авч, өдөөлтийн автомат удирдлага U<sub>max</sub> · <b>P = U·I = " +
      "const</b> · I<sub>max</sub> сонгомол шинжийг хэрэгжүүлж буйг шалгах, дамжуулгын АҮК-ийг тооцох.",
    kit: ["Синхрон зүтгэх генератор (2p = 12, хоёр 3 фазын ороомог 30°) — сургалтын утга: U_d0 = 780 В (1000 эрг/мин, I_f.н = 240 А)", "Шулуутгагч: 2 " +
      "гүүр × 6 диод (цуваа — 12 импульс)", "Усан реостат R = 0.03…1.5 Ом", "Өдөөлтийн регулятор (сонгомол шинж: U_max 700 В, P_даалгавар, I_max 6300 " +
      "А)", "Вольтметр, шунт + амперметр, I_f амперметр, тахометр, осциллограф"],
    theory: "<p><b>ЦХХ:</b> E = c·n·Φ; Φ(I<sub>f</sub>) — соронзлолтын муруй (ханалттай, Φ/Φ<sub>н</sub> = 1.3x/(0.3 + x), x = " +
      "I<sub>f</sub>/I<sub>f.н</sub> — сургалтын). Давтамж f = p·n/60 (p = 6 ⇒ 1000 эрг/мин-д 100 Гц).</p>" +
      "<p><b>Шулуутгагч:</b> гурван фазын гүүр U<sub>d0</sub> = (3√2/π)·U<sub>л</sub> = 1.35·U<sub>л</sub>; 12 импульс — 30°-аар шилжсэн хоёр гүүр " +
        "цуваа. Пульсацын давтамж 6f / 12f, онолын далайц (1 − cos 30°) = 13.4% ба (1 − cos 15°) = 3.4%. Коммутаци: 1 − cos μ = " +
        "2X<sub>c</sub>I<sub>d</sub>/(√2·U<sub>л</sub>), хүчдэлийн уналт ΔU<sub>x</sub> = (3/π)·X<sub>c</sub>·I<sub>d</sub> (гүүр бүрд).</p>" +
      "<p><b>Байгалийн гадаад шинж:</b> U = U<sub>d0</sub>√(1 − (I/I<sub>k</sub>)²) − R·I − ΔU<sub>x</sub> − ΔU<sub>диод</sub> (синхрон индуктив " +
        "эсэргүүцлээс эллипс хэлбэртэй). <b>Сонгомол шинж:</b> өдөөлтийн регулятор I<sub>f</sub>-ийг өөрчилж ажлын цэгийг U ≤ U<sub>max</sub>, U·I ≤ " +
        "P (дизелийн чадлыг бүрэн, хэтрүүлэхгүй ашиглах гипербол), I ≤ I<sub>max</sub> дээр барина. Ачааллын шулуун U = R·I.</p>" +
      "<p><b>АҮК:</b> η<sub>г</sub> = P<sub>~</sub>/(P<sub>~</sub> + ΔP<sub>Cu</sub> + ΔP<sub>Fe</sub> + ΔP<sub>өдөөлт</sub> + ΔP<sub>мех</sub>), " +
        "шулуутгагч η = U<sub>d</sub>/(U<sub>d</sub> + ΔU<sub>диод</sub>); дамжуулга ≈ " +
          "η<sub>г</sub>·η<sub>ш</sub>·η<sub>кабель</sub>·η<sub>ТЭД</sub>(0.92)·η<sub>араа</sub>(0.975). Бүх тоо — сургалтын утга.</p>",
    safety: "Реостатын сорилыг зөвхөн тусгай зам дээр, зүтгүүрийг гараар тоормослож, ТЭД-ийн хэлхээг салгаж, реостатыг хашаалж хийнэ. Ус буцалж уур " +
      "ялгарах тул реостатын ойролцоо зогсохгүй; электродын шин 700 В — хүрэхгүй. Өдөөлттэй үед өндөр хүчдэлийн камерыг нээхгүй. Хэмжих хэрэгслийг " +
      "зөвхөн генератор өдөөлтгүй үед холбоно; шунтын утсыг тасалж болохгүй. Усны түвшин, температурыг байнга хянана.",
    steps: ["Сул явалтын сорил (I = 0): I_f-ийг өөрчилж E(I_f) соронзлолтын муруйг ав", "Гар өдөөлтөөр реостатын R-ийг өөрчилж байгалийн гадаад " +
      "шинжийн цэгүүдийг бүртгэ", "Автомат өдөөлтөд шилжиж R-ийг бүх мужид өөрчлөн U_max, гипербол, I_max мужийг баталгаажуул", "6 ба 12 импульсийн " +
      "горимд осциллографаар пульсац, давтамж, μ-г хэмж", "P ≥ 1000 кВт үеийн генератор, шулуутгагч, дамжуулгын АҮК-ийг тооцоолж дүгнэ"],
    params: [
      { k: "n", n: "Генераторын эргэлт n", u: "эрг/мин", min: 350, max: 1000, step: 10, v: 1000 },
      { k: "mode", n: "Өдөөлтийн удирдлага", opts: [["auto", "Автомат (сонгомол шинж)"], ["man", "Гар (I_f-ийг гараар)"]], v: "auto" },
      { k: "If", n: "Өдөөлтийн гүйдэл I_f (гар горимд)", u: "А", min: 0, max: 324, step: 2, v: 200 },
      { k: "R", n: "Усан реостат R", u: "Ом", min: 0.03, max: 1.5, step: 0.005, v: 0.15 },
      { k: "Ps", n: "Чадлын даалгавар P (гипербол)", u: "кВт", min: 300, max: 2050, step: 50, v: 2050 },
      { k: "pul", n: "Шулуутгагч", opts: [["12", "12 импульс (2 гүүр, 30°)"], ["6", "6 импульс (1 гүүр)"]], v: "12" },
      { k: "cv", n: "График", opts: [["ui", "Гадаад шинж U(I)"], ["mag", "Соронзлолтын муруй E(I_f)"], ["wave", "Долгион u(t)"]], v: "ui" },
    ],
    actions: [{ k: "rec", n: "Цэг бүртгэх", icon: "rec", pri: true }, { k: "sweep", n: "Реостатын шинж (12 R)",
      icon: "timer" }, { k: "mag", n: "Сул явалтын сорил E(I_f)", icon: "eye" },
      { k: "osc", n: "Осциллографаар пульсац хэмжих", icon: "zap" }, { k: "chk", n: "Дүгнэлт", icon: "check" }, { k: "new", n: "Өөр генератор (seed)", icon: "shuffle" }],
    chart: { x: "I_d, А", y: "U_d, В", series: [{ n: "Байгалийн" }, { n: "Сонгомол" }, { n: "Бүртгэсэн" }, { n: "Ажлын цэг" }] },
    cols: ["Өдөөлт", "n, эрг/мин", "R, Ом", "I_f, А", "U_d, В", "I_d, А", "P_d, кВт", "μ, °", "Пульсац, %", "η_г, %", "Муж"],
    view: { pos: [-0.3, 8.6, 21.4], target: [-0.3, 1.6, 0] },
    reset() { G = mkG(seed); recs = []; magP = []; rip = {}; If = target(); S = state(If); X.clearRows(); X.result(null); setChart(); },
    onParam(k) { if (k === "cv") { setChart(); return; } if (k === "mode" && !auto()) X.step(1); S = state(If);
      if (k === "pul") X.step(3); if ((P.cv || "ui") === "ui") setChart(); },
    onAction(k) {
      if (k === "rec") record(false); else if (k === "sweep") sweep(); else if (k === "mag") magTest(); else if (k === "osc") oscMeas(); else if (k === "chk") summary();
      else if (k === "new") { seed = newSeed(); G = mkG(seed); recs = []; magP = []; X.clearRows(); X.result(null); S = state(If); setChart();
        X.note("Өөр генератор (seed): c, I_k, R бага зэрэг өөр — шинжийг дахин авна"); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const tg = target(); If += (tg - If) * (1 - Math.exp(-dt / ET.tauF)); if (Math.abs(tg - If) < 0.05) If = tg; S = state(If);
      const s = S; rot += dt * s.n / 1000 * 2.2; rotor.rotation.x = rot; th = (th + dt * 360 * 0.6) % 720; poleM.emissiveIntensity = 0.8 * s.If / 300;
      // дамжуулж буй диод
      const sec = Math.floor(th / 60) % 6, mu = s.mu, inC = (th % 60) < mu;
      for (let i = 0; i < 12; i++) { const b = Math.floor(i / 6), k = i % 6, sh = b ? Math.floor(((th + 30) % 360) / 60) % 6 : sec, cm2 = b ? (((th + 30) % 60) < mu) : inC;
        const on = s.I > 1 && (k === sh || k === (sh + 1) % 6 || (cm2 && k === (sh + 5) % 6)); dio.setColorAt(i, b &&
          s.pu === 6 ? cDis : on ? (cm2 && k === (sh + 5) % 6 ? cOn2 : cOn) : cOff); }
      U(dio);
      const dep = clamp(0.06 / Math.max(0.03, Rl()), 0.05, 1); els.forEach((e) => (e.position.y = 0.6 - dep * 0.55 + 0.2)); bub.set(clamp(s.Pd / 2000, 0, 1));
      gU.set(s.U); gI.set(s.I); gF.set(s.If); gN.set(s.n);
      curP.upd(dt, (j) => s.I > 5 ? 0.4 + 2.4 * s.I / 6300 : 0, (j, u, c) => { const a = j < 2 ? [0.98, 0.85,
        0.2] : j === 2 ? [0.95, 0.3, 0.25] : [0.3, 0.6, 1]; c[0] = a[0]; c[1] = a[1]; c[2] = a[2]; }, () => 0.09);
      if (g10(dt)) { drawOsc(); lU.set(`${nf(s.U, 0)} В · ${nf(s.I, 0)} А · ${nf(s.Pd, 0)} кВт`); }
      if (g3(dt) && (P.cv || "ui") === "ui") { X.plotSet(3, [[Math.round(s.I), Math.round(s.U)]]); X.plotSet(0, natPts(s.If)); }
    },
    read() {
      const s = S; return [["n · f", `${nf(s.n, 0)} эрг/мин · ${nf(s.f, 0)} Гц`], ["I_f · Φ/Φ_н",
        `${nf(s.If, 0)} А · ${nf(s.phi, 3)}`], ["Сул явалтын U_d0", nf(s.E0, 0), "В"],
        ["U_d · I_d", `${nf(s.U, 0)} В · ${nf(s.I, 0)} А`], ["P_d", nf(s.Pd, 0), "кВт"], ["Муж", REG[s.reg]], ["μ · ΔU_x", `${nf(s.mu, 1)}° · ${nf(s.dUx, 1)} В`],
        ["Пульсац (давтамж)", `${nf(s.rip * 100, 2)}% (${nf(s.fr, 0)} Гц)`], ["η_г · η_ш", `${nf(s.eg * 100, 1)} · ${nf(s.er * 100, 2)}`, "%"],
          ["Дизелээс авах чадал", nf(s.Psh, 0), "кВт"], ["Дамжуулгын АҮК (дугуй хүртэл)", nf(s.et * 100, 1), "%"]];
    },
    busy: () => Math.abs(target() - If) > 0.5,
    snap: () => ({ seed, If: rd(If, 3), recs: recs.slice(-60), mag: magP, rip }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = (num(s.seed, 0, 4294967295, seed) >>> 0) || 1; G = mkG(seed); If = num(s.If, 0, 400, If);
      recs = Array.isArray(s.recs) ? s.recs.slice(-60).filter((r) => r && typeof r === "object").map((r) => ({ m: r.m === "m" ? "m" : "a", R: num(r.R,
        0, 2, 0.1), U: Math.round(num(r.U, 0, 2000, 0)), I: Math.round(num(r.I, 0, 20000, 0)), P: Math.round(num(r.P, 0, 1e4,
          0)), reg: oneOf(r.reg, ["U", "P", "I", "N"], "N"), Ps: num(r.Ps, 300, 2050, 2050) })) : [];
      magP = Array.isArray(s.mag) ? s.mag.slice(0, 20).filter(Array.isArray).map((q) => [num(q[0], 0, 400, 0), num(q[1], 0, 2000, 0)]) : [];
      rip = {}; if (s.rip && typeof s.rip === "object") for (const k of ["6", "12"]) { const v = s.rip[k]; if (v &&
        typeof v === "object") rip[k] = { p: num(v.p, 0, 100, 0), f: Math.round(num(v.f, 0, 5000, 0)), mu: num(v.mu, 0, 90, 0) }; }
      S = state(If); setChart();
    },
    dispose() {},
  };
  return I;
};

/* ======================= ted — цуваа өдөөлттэй ТЭД-ийн стенд: шинж, талбар сулруулалт, коммутаци, халалт ======================= */
// ЭД-118А төрлийн (сургалтын): U_н = 463 В, I∞ ≈ 720 А, n∞ ≈ 540 эрг/мин, P∞ ≈ 305 кВт; араа 75/17, дугуй Ø1050 мм; F ангийн тусгаарлагч 155 °C
const TD = { Un: 463, Iinf: 720, ka: 1.2715, Ib: 400, Ra: 0.018, Rs: 0.012, Ubr: 2, i: 75 / 17, D: 1.05, eg: 0.975, Cw: 85e3,
  Cc: 900e3, Gwa: 120, Gwc: 80, Gca: 150, Tlim: 155 };
const TD_SCH = { hill: [[1000, 6], [850, 10], [720, 20], [400, 15]], freight: [[800, 15], [650, 30], [300, 15]],
  shunt: [[1100, 2], [0, 3], [1100, 2], [0, 3], [1100, 2], [0, 3], [900, 4], [0, 6]] };
const TD_CLS = ["1", "1¼", "1½", "2", "3"], tdCls = (s) => s <= 1.0 ? 0 : s <= 1.4 ? 1 : s <= 1.9 ? 2 : s <= 2.6 ? 3 : 4;
function tdPt(Mo, U, I, beta) {
  const If = beta * I, k = Mo.ka * If / (If + TD.Ib), R = (TD.Ra + TD.Rs * beta) * Mo.rr, E = Math.max(0,
    U - I * R - (I > 0 ? TD.Ubr : 0)), n = k > 1e-4 ? Math.min(3000, E / k) : 0;
  const Pin = U * I, Pcu = I * I * R, Pbr = TD.Ubr * I, Pfe = 3700 * (n / 540) ** 1.3 * (k / 0.8174) ** 2, Pm = 2500 * (n / 540) ** 2, Pad = 0.005 * U * I, w = n * TAU / 60;
  const Mem = 9.549 * k * I, Mt = w > 1 ? Math.max(0, Mem - (Pfe + Pm + Pad) / w) : Mem * 0.97, Pout = Mt * w, eta = Pin > 1 ? Pout / Pin : 0;
  const v = n * Math.PI * TD.D / (60 * TD.i) * 3.6, F = 2 * Mt * TD.i * TD.eg / TD.D / 1000,
    sp = (I / TD.Iinf) * Math.sqrt(Math.max(n, 1) / 540) * (1 + 0.8 * (1 - beta)) * Mo.cm;
  return { U, I, beta, k, n, Mt, Pin, Pout, eta, v, F, sp, cls: tdCls(sp), Pw: Pcu + Pad + 0.5 * Pbr, Pc: Pfe + 0.3 * Pm, loss: Pin - Pout };
}
const tdG = (Mo, q) => { const f = 0.08 + 0.92 * Math.pow(clamp(q, 0, 120) / 100, 0.8); return { wa: TD.Gwa * f * Mo.g, wc: TD.Gwc * Mo.g, ca: TD.Gca * f * Mo.g }; };
function tdSS(p, G) { const s = G.ca + G.wc, x = (p.Pw + G.wc * p.Pc / s) / (G.wa + G.wc - G.wc * G.wc / s); return { x, y: (p.Pc + G.wc * x) / s }; }
function tdStep(T, p, G, Ta, h) { const qwc = G.wc * (T.w - T.c); T.w += h * (p.Pw - G.wa * (T.w - Ta) - qwc) / TD.Cw; T.c += h * (p.Pc + qwc - G.ca * (T.c - Ta)) / TD.Cc; }
M.ted = (X) => {
  const P = X.p, low = LOW();
  let seed = newSeed(), Mo = null, Th = { w: 20, c: 20 }, tm = 0, run = null, sch = [], runs = [], recs = [], cont = 0,
    contI = 0, contOk = null, Tpk = 20, rot = 0, pltT = 0, Inf = { c: NaN, h: NaN }, pt = null;
  const mkMo = (sd) => { const r = rng(sd); return { ka: TD.ka * (1 + 0.02 * r.g()), rr: 1 + 0.05 * r.g(), g: 1 + 0.06 * r.g(), cm: 1 + 0.08 * r.g() }; };
  const Ta = () => num(P.Ta, -40, 40, 20), beta = () => +oneOf(String(P.beta), ["1", "0.6", "0.36"], "1"),
    Uv = () => num(P.U, 200, 700, 463), qv = () => num(P.q, 0, 120, 100);
  const curI = () => run ? run.list[run.i][0] : num(P.I, 0, 1200, 720), acc = () => +oneOf(String(P.acc), ["1", "60", "300"], "60");
  function ratings() { // I∞ (тогтвортой T_о = 155) ба I_ч (хүйтнээс 60 мин-д 155)
    const G = tdG(Mo, qv()), b = beta(), U = Uv(), lim = TD.Tlim - Ta();
    let a = 50, c = 1600; for (let k = 0; k < 30; k++) { const m = (a + c) / 2; if (tdSS(tdPt(Mo, U, m, b), G).x < lim) a = m; else c = m; } const Ic = (a + c) / 2;
    a = Ic; c = 2400; for (let k = 0; k < 24; k++) { const m = (a + c) / 2, p = tdPt(Mo, U, m, b), T = { w: Ta(), c: Ta() }; for (let s = 0; s < 360;
      s++) tdStep(T, p, G, Ta(), 10); if (T.w < TD.Tlim) a = m; else c = m; }
    Inf = { c: Ic, h: (a + c) / 2 };
  }
  /* ---- 3D: стенд — 2 мотор (харилцан ачаалал), холбоос, коллектор, агаар, араа ба дугуй, самбар ---- */
  X.add(X.box(10.4, 0.3, 2.8, "#3f4650", { m: 0.4, r: 0.6 }), -0.6, 0, 0);
  const AY = 1.55, motors = [-1, 1].map((s) => {
    const g = new T.Group(); g.position.set(-0.6 + s * 2.35, AY, 0); X.g.add(g);
    const bm = own(X, "#1f3b5a", { m: 0.45, r: 0.45, e: "#ff3b1f", ei: 0 }); g.add(cx(X, 1.05, 2.2, bm, { seg: 36 }));
    inst(X, new T.BoxGeometry(2.0, 0.08, 0.16), X.mat("#16324f", { m: 0.5 }), Array.from({ length: 10 }, (_, i) => { const a = i * TAU / 10;
      return [0, Math.cos(a) * 1.07, Math.sin(a) * 1.07, 1, 1, 1, a, 0, 0]; }), null, g);
    g.add(at(X.box(1.6, 0.5, 1.6, "#2b323c"), 0, -AY + 0.3, 0)); g.add(at(X.box(0.7, 0.55, 0.7, "#475569", { m: 0.3 }), 0, 1.0, 0));
    const col = new T.Group(); col.position.x = s * 1.35; g.add(col); col.add(cx(X, 0.55, 0.5, "#b45309", { m: 0.85, r: 0.3, seg: 40 }));
    inst(X, new T.BoxGeometry(0.52, 0.03, 0.05), X.mat("#7c2d12", { m: 0.5 }), Array.from({ length: 24 }, (_, i) => { const a = i * TAU / 24;
      return [0, Math.cos(a) * 0.555, Math.sin(a) * 0.555, 1, 1, 1, a, 0, 0]; }), null, col);
    inst(X, new T.BoxGeometry(0.22, 0.28, 0.18), X.mat("#111827", { m: 0.4 }), [0, 1, 2, 3].map((i) => { const a = i * TAU / 4 + Math.PI / 4;
      return [s * 1.35, Math.cos(a) * 0.72, Math.sin(a) * 0.72, 1, 1, 1, a, 0, 0]; }), null, g);
    X.tag(col, "Коллектор ба сойз — коммутаци: оч гарах класс 1 … 3 (ГОСТ 183-ийн зарчмаар)");
    X.tag(g, s < 0 ? "ТЭД №1 — хөдөлгүүр горимд (сүлжээ + нэмэх машинаас тэжээгдэнэ)" : "ТЭД №2 — генератор горимд (№1-ийг ачаалж энергийг буцаана)");
    return { g, bm, col };
  });
  const shaft = new T.Group(); shaft.position.set(-0.6, AY, 0); X.g.add(shaft); shaft.add(cx(X, 0.16, 2.6, "#9ca3af", { m: 0.85, r: 0.25 }));
  shaft.add(cx(X, 0.42, 0.18, "#64748b", { m: 0.7 })); shaft.add(at(X.box(0.2, 0.5, 0.1, "#facc15"), 0, 0.15, 0.2));
    X.tag(shaft, "Холбоос: хоёр моторын голыг хатуу холбоно (n₁ = n₂)");
  // араа 75/17 ба дугуй Ø1050 (F(v) хувиргалт)
  const wx = 6.95, wz = 0.4, gear = new T.Group(); gear.position.set(wx, 1.05, wz); X.g.add(gear);
  gear.add(cz(X, 0.62, 0.12, "#71717a", { m: 0.7, r: 0.35, seg: 32 })); gear.add(at(cz(X, 0.5, 0.125, "#52525b", { m: 0.5,
    seg: 32 }), 0, 0, 0.003)); gear.add(at(cz(X, 0.07, 1.2, "#6b7280", { m: 0.7 }), 0, 0, -0.3));
  gear.add(at(cz(X, 0.45, 0.1, "#94a3b8", { m: 0.7 }), 0, 0, -0.45)); gear.add(at(X.box(0.07, 0.22, 0.03, "#facc15"), 0, 0.3, 0.07));
  inst(X, new T.BoxGeometry(0.05, 0.05, 0.1), X.mat("#cbd5e1", { m: 0.7 }), Array.from({ length: 75 }, (_, i) => { const a = i * TAU / 75;
    return [Math.cos(a) * 0.47, Math.sin(a) * 0.47, -0.45, 1, 1, 1, 0, 0, a]; }), null, gear);
  const pin = new T.Group(); pin.position.set(wx, 1.05 + 0.565, wz - 0.45); X.g.add(pin); pin.add(cz(X, 0.09, 0.12, "#94a3b8", { m: 0.7 }));
  inst(X, new T.BoxGeometry(0.05, 0.05, 0.12), X.mat("#cbd5e1", { m: 0.7 }), Array.from({ length: 17 }, (_, i) => { const a = i * TAU / 17;
    return [Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0, 1, 1, 1, 0, 0, a]; }), null, pin);
  X.add(X.box(0.55, 0.33, 0.7, "#57534e"), wx, 0, wz); X.add(X.box(1.9, 0.1, 0.16, "#9ca3af", { m: 0.8, r: 0.3 }), wx, 0.33, wz); gear.add(at(cz(X,
    0.68, 0.03, "#a1a1aa", { m: 0.8 }), 0, 0, -0.07)); X.tag(gear, "Араа 75/17 (i = 4.41) ба дугуй Ø1050 мм: F = 2·M·i·η_р/D, v = π·D·n/(60·i)");
  // тэжээл: шугам + нэмэх машин, самбар
  X.tag(X.add(X.box(1.3, 1.6, 1.0, "#334155", { r: 0.5 }), -6.4, 0.3, -0.9), "Тэжээлийн шугам (U): зөвхөн алдагдлыг нөхнө — P_шугам ≈ ΣΔP");
  X.tag(X.add(X.box(1.2, 1.1, 1.0, "#3f6212", { r: 0.5 }), -6.4, 0.3, 0.6), "Нэмэх машин (бустер): №2-ын хүчдэлийг нэмж гүйдлийг дамжуулна");
  X.add(X.tube([[-5.75, 1.5, -0.9], [-4.9, 1.7, -1.2], [-3.4, 1.5, -1.25], [-2.9, 1.3, -1.12]], 0.06, "#dc2626"));
  X.add(X.tube([[-5.8, 0.9, 0.3], [-5.3, 0.36, -1.0], [-4.0, 0.36, -1.5], [1.4, 0.36, -1.5], [1.75, 0.8, -1.25], [1.75, 1.2, -1.12]], 0.06, "#2563eb"));
  const pnl = board(X, 3.0, 1.7, 2.4, { px: 768, bg: "#081420" }); X.add(pnl.g, 5.4, 0, -1.5, -0.35); X.tag(pnl.scr.mesh,
    "Стендийн самбар: U, I, n, M, η, ороомгийн температур, коммутацийн класс");
  const gV = gauge(X, { r: 0.33, min: 0, max: 800, step: 200, unit: "В", title: "U" }), gA = gauge(X, { r: 0.33, min: 0,
    max: 1500, step: 300, unit: "А", title: "I", red: 1100 });
  const gT = gauge(X, { r: 0.33, min: 0, max: 200, step: 50, unit: "°C", title: "T_о", red: 155 });
  [gV, gA, gT].forEach((gg, i) => { gg.g.position.set(3.95 + i * 0.78, 0.95, 1.65); gg.g.rotation.x = -0.3; X.g.add(gg.g); });
  X.add(X.box(2.5, 0.7, 0.4, "#1f2937", { r: 0.5 }), 4.73, 0, 1.6);
  const air = flowSys(X, [-1, 1].map((s) => [[-0.6 + s * 2.35, AY + 2.7, 0], [-0.6 + s * 2.35, AY + 1.6, 0], [-0.6 +
    s * 2.35, AY + 0.4, 0.3]]), low ? 50 : 120, { jit: 0.35 });
  const spark = ptsys(X, low ? 50 : 120, { scale: 520, add: true });
  const lT = X.label("", [-0.6, AY + 2.2, 0]);
  /* ---- тооцоо ---- */
  function setChart() {
    const cv = oneOf(P.cv, ["n", "M", "eta", "Fv", "T"], "n"), U = Uv(); X.bars(null);
    if (cv === "T") { X.chartCfg({ x: "Хугацаа t, мин", y: "Температур, °C", type: "line", series: [{ n: "Ороомог T_о", c: "#dc2626" },
      { n: "Их бие (гол) T_г", c: "#f59e0b" }], lines: [{ y: TD.Tlim, n: "155 °C (F анги)", c: "#7f1d1d" }], xr: null, yr: null }); return; }
    const cfg = { n: ["Эргэлт n, эрг/мин", (p) => p.n], M: ["Эргүүлэх момент M, кН·м", (p) => p.Mt / 1000], eta: ["АҮК η, %",
      (p) => p.eta * 100], Fv: ["Дугуйн хүч F (1 ТЭД), кН", (p) => p.F] }[cv];
    X.chartCfg({ x: cv === "Fv" ? "Хурд v, км/ц" : "Гүйдэл I, А", y: cfg[0], type: "line", series: [{ n: "β = 1", c: "#2563eb" }, { n: "β = 0.6",
      c: "#16a34a" }, { n: "β = 0.36", c: "#f59e0b" }, { n: "Бүртгэсэн", c: "#dc2626" }],
      lines: cv === "Fv" || cv === "n" || !Number.isFinite(Inf.c) ? [] : [{ x: Math.round(Inf.c), n: "I∞", c: "#7c3aed" }], xr: null, yr: null });
    [1, 0.6, 0.36].forEach((b, si) => { const a = []; for (let I = 150; I <= 1200; I += 50) { const p = tdPt(Mo, U, I, b);
      if (cv === "Fv") { if (p.v <= 110) a.push([rd(p.v, 1), rd(cfg[1](p), 2)]); } else if (p.n <= 2600) a.push([I,
        rd(cfg[1](p), 2)]); } X.plotSet(si, cv === "Fv" ? a.reverse() : a); });
    X.plotSet(3, recs.filter((r) => r.U === Math.round(U)).map((r) => cv === "Fv" ? [r.v, r.F] : [r.I, cv === "n" ? r.n : cv === "M" ? r.M : r.eta]));
  }
  function record(quiet) {
    const p = tdPt(Mo, Uv(), curI(), beta()), r = rng((seed + recs.length * 977 + Math.round(p.I)) >>> 0),
      etaM = clamp(1 - p.loss * 2 * (1 + 0.02 * r.g()) / (2 * Math.max(1, p.Pin)), 0, 1);
    const row = { b: p.beta, U: Math.round(p.U), I: Math.round(p.I), n: Math.round(p.n * (1 + 0.003 * r.g())), M: rd(p.Mt / 1000 * (1 +
      0.006 * r.g()), 2), eta: rd(etaM * 100, 1), v: rd(p.v, 1), F: rd(p.F, 1), cls: p.cls };
    X.row([row.b, row.U, row.I, row.n, Math.round(row.M * 1000), row.eta, row.v, row.F, TD_CLS[row.cls], Math.round(Th.w)]);
      recs.push(row); if (recs.length > 60) recs.shift();
    if (!quiet) { X.step(1); setChart(); if (p.cls >= 3) X.note(`Коммутаци: класс ${TD_CLS[p.cls]} — зөвхөн богино хугацаанд зөвшөөрөгдөнө (сургалтын)`, true); }
  }
  function sweep() { const keep = num(P.I, 0, 1200, 720); for (let I = 200; I <= 1200; I += 100) { X.setParam("I", I); record(true); } X.setParam("I",
    keep); X.step(1); if (new Set(recs.map((r) => r.b)).size >= 2) X.step(2); setChart(); X.note(`Шинж: β = ${beta()}, U = ${Uv()} В — 11 цэг бүртгэгдэв`); }
  function startRun() {
    const k = oneOf(P.sch, ["hill", "freight", "shunt", "custom"], "hill"), list = k === "custom" ? sch.slice() : TD_SCH[k].map((s) => s.slice());
    if (!list.length) { X.note("Өөрийн хуваарь хоосон — «Хуваарьт хэсэг нэмэх»-ээр I ба t-г нэмнэ үү", true); return; }
    run = { k, list, i: 0, t: 0, Tmax: Th.w, t0: tm }; X.setParam("cv", "T"); setChart(); X.plotClear(); X.step(3);
      X.note(`Хуваарь «${schName(k)}» эхэллээ: ${list.length} хэсэг, нийт ${list.reduce((a, s) => a + s[1], 0)} мин (×${acc()} хурдасгал)`);
  }
  const schName = (k) => ({ hill: "Өгсүүр", freight: "Ачааны хэсэг", shunt: "Сэлгээ", custom: "Өөрийн" }[k] || k);
  function endRun() { const okR = run.Tmax <= TD.Tlim; runs.push({ k: run.k, n: run.list.length, Tm: rd(run.Tmax, 1), ok: okR }); if (runs.length > 12) runs.shift();
    X.note(`Хуваарь «${schName(run.k)}» дууслаа: T_о.max = ${nf(run.Tmax, 1)} °C ${okR ? "✓ ≤ 155" : "✗ > 155 — тусгаарлагч хэт халав"}`, !okR); if (okR &&
      run.list.length >= 3) X.step(4); run = null; }
  function summary() {
    const bs = new Set(recs.map((r) => r.b)).size, spk = recs.some((r) => r.cls >= 3), rOk = runs.some((r) => r.ok && r.n >= 3);
    const sc = (recs.length >= 5 ? 25 : 0) + (bs >= 2 ? 15 : 0) + (spk ? 10 : 0) + (rOk ? 30 : 0) + (contOk ? 20 : 0); X.step(5);
    X.result(`<b>ТЭД-ийн стенд — ${sc}/100</b><br>${ok(recs.length >= 5)} Шинжийн ${recs.length} цэг (n, M, η — харилцан ачааллын аргаар η = 1 − ΣΔP/(2UI)) (25)<br>` +
      `${ok(bs >= 2)} Талбар сулруулалт: ${bs} өөр β — β буурахад n ба v өсөж, M буурна (15)<br>${ok(spk)} Коммутацийн хязгаар: класс ≥ 2 гарсан цэг олсон (их I·n, бага β) (10)<br>` +
      `${ok(rOk)} Ачааллын хуваарь (≥ 3 хэсэг) хэт халалтгүй: ${runs.map((r) => `${schName(r.k)} ${r.Tm} °C ${r.ok ? "✓" : "✗"}`).join("; ") || "—"} (30)<br>` +
      `${ok(!!contOk)} Тасралтгүй горим (≥ 30 мин тогтмол I): ${contOk ? `I = ${contOk.I} А, T_о = ${contOk.T} °C` : "—"}; ` +
      `тооцоот I∞ = ${nf(Inf.c, 0)} А, I_ч = ${nf(Inf.h, 0)} А (U = ${Uv()} В, β = ${beta()}, агаар ${qv()}%, ${Ta()} °C) (20)`);
  }
  const g8 = gate(8), g4 = gate(4), ph = [0, 0];
  function draw(dt, p) {
    rot += dt * p.n / 1000 * 3.0; motors.forEach((m) => (m.col.rotation.x = rot)); shaft.rotation.x = rot; pin.rotation.z = -rot; gear.rotation.z = rot / TD.i;
    const u = clamp((Th.w - 60) / 110, 0, 1); motors.forEach((m) => (m.bm.emissiveIntensity = 0.6 * u * u));
    air.ps.p.visible = qv() > 1; if (qv() > 1) air.upd(dt, () => 0.6 + 2.0 * qv() / 100, (j, uu, c) => { c[0] = 0.55; c[1] = 0.8; c[2] = 1; c[3] = 0.55; }, () => 0.12);
    const ns = Math.round(spark.n * clamp((p.sp - 0.8) / 2.2, 0, 1)); ph[0] += dt;
    for (let k = 0; k < spark.n; k++) { const on = k < ns && p.n > 5, m = k % 2, sx = m ? 1 : -1, a = (k % 4) * TAU / 4 + Math.PI / 4, l = ((ph[0] * 3 + hash(k)) % 1);
      spark.pos[k * 3] = -0.6 + sx * (2.35 + 1.35); spark.pos[k * 3 + 1] = AY + Math.cos(a) * (0.58 + l * 0.25) + (hash(k + 7) - 0.5) * 0.15;
        spark.pos[k * 3 + 2] = Math.sin(a) * (0.58 + l * 0.25) + (hash(k + 5) - 0.5) * 0.15;
      spark.pc[k * 3] = 1; spark.pc[k * 3 + 1] = 0.75 + 0.25 * hash(k); spark.pc[k * 3 + 2] = 0.3; spark.al[k] = on ? 1 - l : 0; spark.sz[k] = 0.06; }
    spark.upd(); gV.set(p.U); gA.set(p.I); gT.set(Th.w);
    if (g4(dt)) { lT.set(`${nf(p.n, 0)} эрг/мин · ${nf(p.Mt / 1000, 2)} кН·м · T_о ${nf(Th.w, 0)} °C`);
      const L = [`U ${nf(p.U, 0)} В   I ${nf(p.I, 0)} А   β ${p.beta}`,
        `n ${nf(p.n, 0)} эрг/мин   M ${nf(p.Mt / 1000, 2)} кН·м`, `η ${nf(p.eta * 100, 1)}%   P_шугам ${nf(2 * p.loss / 1000, 1)} кВт`,
        `T_о ${nf(Th.w, 1)} °C   T_г ${nf(Th.c, 1)} °C`, `Оч: класс ${TD_CLS[p.cls]}   v ${nf(p.v, 1)} км/ц`,
          run ? `Хуваарь ${run.i + 1}/${run.list.length}: ${run.list[run.i][0]} А` : `t = ${nf(tm, 1)} мин`];
      const key = L.join("|"); if (key !== pnl.scr._k) { pnl.scr._k = key; pnl.scr.set((c, W, H) => L.forEach((s, k) => txt(c, s, 16, H * (k +
        0.5) / L.length, { f: FM(30), c: k === 3 && Th.w > 140 ? "#fca5a5" : k === 4 && p.cls >= 3 ? "#fbbf24" : "#86efac" }))); } }
  }
  const I = {
    title: "Зүтгэх цахилгаан мотор: стендийн туршилт, шинж, коммутаци, халалт",
    goal: "Цуваа өдөөлттэй тогтмол гүйдлийн <b>зүтгэх моторыг (ЭД-118А төрлийн)</b> хоёр моторыг харилцан ачаалах аргаар туршиж <b>n(I), M(I), " +
      "η(I)</b> шинжийг авах; <b>талбар сулруулалт</b> β = 1, 0.6, 0.36-ийн нөлөө, араа 75/17, Ø1050 дугуйгаар <b>F(v)</b> руу шилжүүлэх; " +
      "<b>коммутацийн (очийн) класс</b>-ыг үнэлэх; <b>2 масстай дулааны загвараар</b> тасралтгүй ба цагийн гүйдлийг тогтоож, " +
        "өгсөн <b>ачааллын хуваарьт</b> ороомог 155 °C-ээс хэтрэхгүйг шалгах.",
    kit: ["ЭД-118А төрлийн ТЭД × 2 (сургалтын утга: U_н = 463 В, I∞ ≈ 720 А, n∞ ≈ 540 эрг/мин, P∞ ≈ 305 кВт)", "Харилцан ачааллын стенд: тэжээлийн " +
      "шугам + нэмэх машин (бустер), хатуу холбоос", "Вольтметр, амперметр (шунт), тахометр, ороомгийн термометр " +
        "(эсэргүүцлийн аргаар)", "Хөргөх агаарын сэнс (агаарын урсгал 0–120%)", "Араа 75/17, дугуйн хос Ø1050 мм"],
    theory: "<p><b>Цуваа өдөөлттэй мотор:</b> E = c<sub>e</sub>·n·Φ(I<sub>в</sub>), I<sub>в</sub> = β·I (β — талбар сулруулах коэффициент); n = (U − " +
      "I·ΣR − ΔU<sub>щ</sub>)/(c<sub>e</sub>Φ); M = 9.55·c<sub>e</sub>Φ·I − ΔM<sub>0</sub>. Ханалтгүй үед M ∝ I², ханасан " +
        "үед M ∝ I. Талбар сулруулахад Φ буурч n өснө — илчит тэрэгний хурдны мужийг өргөтгөнө.</p>" +
      "<p><b>Харилцан ачаалах арга:</b> №1 мотор, №2 генератор (хатуу холбоос); сүлжээ ба нэмэх машин зөвхөн нийт алдагдлыг нөхнө: P<sub>шугам</sub> " +
        "≈ ΣΔP<sub>1</sub> + ΣΔP<sub>2</sub>; адил машинд η ≈ 1 − ΣΔP/(2·U·I). Алдагдал: ΔP<sub>Cu</sub> = I²R, сойз 2I, ган " +
          "∝ n<sup>1.3</sup>Φ², механик ∝ n², нэмэлт 0.5%.</p>" +
      "<p><b>Дугуй дээр:</b> F = 2·M·i·η<sub>р</sub>/D, v = π·D·n/(60·i)·3.6 (i = 75/17 = 4.41, D = 1.05 м). <b>Коммутаци:</b> реактив ЦХХ " +
        "e<sub>r</sub> ∝ I·n; β буурахад зангууны урвал харьцангуй хүчтэй ⇒ оч нэмэгдэнэ: класс 1, 1¼, 1½ (тасралтгүй), 2 " +
          "(богино хугацаанд), 3 (хориотой) — сургалтын индекс.</p>" +
      "<p><b>Дулаан (2 масс):</b> C<sub>о</sub>dT<sub>о</sub>/dt = ΔP<sub>о</sub> − G<sub>оа</sub>(T<sub>о</sub> − T<sub>а</sub>) − " +
        "G<sub>ог</sub>(T<sub>о</sub> − T<sub>г</sub>); C<sub>г</sub>dT<sub>г</sub>/dt = ΔP<sub>г</sub> + G<sub>ог</sub>(T<sub>о</sub> − " +
        "T<sub>г</sub>) − G<sub>га</sub>(T<sub>г</sub> − T<sub>а</sub>); G ∝ агаарын урсгал<sup>0.8</sup>. Тасралтгүй гүйдэл I∞ — тогтвортой " +
        "T<sub>о</sub> = 155 °C; цагийн I<sub>ч</sub> — хүйтнээс 60 мин-д 155 °C хүрэх. Бүх тоо — сургалтын утга.</p>",
    safety: "Стендийн эргэх холбоос, коллекторыг хамгаалалтын тороор хаана; ажиллаж байхад сойз солихгүй, коллекторт хүрэхгүй. Хэт эргэлтийн " +
      "хамгаалалт (n_max) ба хэт гүйдлийн автоматыг идэвхтэй байлгана — цуваа мотор ачаалалгүй үед «тэсрэх» хурдтай эргэнэ. Тусгаарлагчийн " +
      "температурыг хянаж 155 °C хүрэхээс өмнө ачааллыг бууруулна. Хэмжилтийг хүчдэлгүй, газардуулсан үед холбоно.",
    steps: ["U = 463 В, β = 1-д гүйдлийг 200…1200 А өөрчилж n, M, η-г бүртгэ", "β = 0.6 ба 0.36-д давтаж талбар сулруулалтын нөлөөг харьцуул",
      "F(v) графикт шилжүүлж, коммутацийн класс ≥ 2 гарах нөхцөлийг ол", "Тогтмол гүйдэлд ≥ 30 мин ажиллуулж ороомгийн температурын тогтворжилтыг " +
      "ажигла (I∞)", "Ачааллын хуваарь сонгож ажиллуулаад T_о ≤ 155 °C эсэхийг шалга, шаардлагатай бол агаар/хуваарийг өөрчил", "Дүгнэлт гарга"],
    params: [
      { k: "U", n: "Тэжээлийн хүчдэл U", u: "В", min: 200, max: 700, step: 10, v: 463 },
      { k: "I", n: "Ачааллын гүйдэл I", u: "А", min: 0, max: 1200, step: 10, v: 720 },
      { k: "beta", n: "Талбар сулруулалт β", opts: [["1", "β = 1 (бүтэн талбар)"], ["0.6", "β = 0.6 (ОП1)"], ["0.36", "β = 0.36 (ОП2)"]], v: "1" },
      { k: "q", n: "Хөргөх агаар", u: "%", min: 0, max: 120, step: 5, v: 100 },
      { k: "Ta", n: "Орчны температур", u: "°C", min: -40, max: 40, step: 1, v: 20 },
      { k: "acc", n: "Хугацааны хурдасгал", opts: [["60", "×60 (1 с = 1 мин)"], ["300", "×300"], ["1", "×1 (бодит)"]], v: "60" },
      { k: "sch", n: "Ачааллын хуваарь", opts: [["hill", "Өгсүүр (1000→400 А, 51 мин)"], ["freight", "Ачааны хэсэг (800→300 А, 60 мин)"], ["shunt",
        "Сэлгээ (1100 А давтамжтай)"], ["custom", "Өөрийн (нэмсэн хэсгүүд)"]], v: "hill" },
      { k: "tm", n: "Нэмэх хэсгийн хугацаа", u: "мин", min: 1, max: 60, step: 1, v: 10 },
      { k: "cv", n: "График", opts: [["n", "n(I)"], ["M", "M(I)"], ["eta", "η(I)"], ["Fv", "F(v) дугуй дээр"], ["T", "Температур T(t)"]], v: "n" },
    ],
    actions: [{ k: "rec", n: "Хэмжих (бүртгэх)", icon: "rec", pri: true }, { k: "sweep", n: "Шинж автоматаар (200…1200 А)",
      icon: "timer" }, { k: "add", n: "Хуваарьт хэсэг нэмэх (I, t)", icon: "plus" },
      { k: "run", n: "Хуваарь ажиллуулах", icon: "play" }, { k: "cool", n: "Хөргөх (T = орчин)", icon: "reset" }, { k: "chk",
        n: "Дүгнэлт", icon: "check" }, { k: "new", n: "Өөр мотор (seed)", icon: "shuffle" }],
    chart: { x: "I, А", y: "n", series: [{ n: "β = 1" }, { n: "β = 0.6" }, { n: "β = 0.36" }, { n: "Бүртгэсэн" }] },
    cols: ["β", "U, В", "I, А", "n, эрг/мин", "M, Н·м", "η, %", "v, км/ц", "F, кН", "Оч", "T_о, °C"],
    view: { pos: [0.4, 8.0, 20.6], target: [0.4, 1.5, 0] },
    reset() { Mo = mkMo(seed); Th = { w: Ta(), c: Ta() }; tm = 0; run = null; sch = []; runs = []; recs = []; cont = 0; contI = 0; contOk = null;
      ratings(); X.clearRows(); X.result(null); setChart(); pt = tdPt(Mo, Uv(), curI(), beta()); },
    onParam(k) { if (["U", "beta", "q", "Ta"].includes(k)) ratings(); if (k === "beta") X.step(2); if (k !== "tm" && k !== "sch" && k !== "acc") setChart(); },
    onAction(k) {
      if (k === "rec") record(false); else if (k === "sweep") sweep();
      else if (k === "add") { if (sch.length >= 8) { X.note("Хуваарьт хамгийн ихдээ 8 хэсэг", true); return; } sch.push([Math.round(num(P.I, 0, 1200,
        720)), Math.round(num(P.tm, 1, 60, 10))]); X.setParam("sch", "custom"); X.note(`Өөрийн хуваарь: ${sch.map((s) => `${s[0]} А × ${s[1]} мин`).join(" → ")}`); }
      else if (k === "run") startRun();
      else if (k === "cool") { run = null; Th = { w: Ta(), c: Ta() }; tm = 0; cont = 0; X.plotClear(); setChart(); X.note("Мотор орчны температурт хөргөгдөв (t = 0)"); }
      else if (k === "chk") summary();
      else if (k === "new") { seed = newSeed(); Mo = mkMo(seed); recs = []; runs = []; contOk = null; X.clearRows(); X.result(null); ratings();
        setChart(); X.note("Өөр мотор (seed): соронзлол, эсэргүүцэл, хөргөлт, коммутаци бага зэрэг өөр"); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const I0 = curI(), p = tdPt(Mo, Uv(), I0, beta()), G = tdG(Mo, qv()), ta = Ta(),
        hs = dt * acc(), n = Math.max(1, Math.ceil(hs / 5)); pt = p;
      for (let k = 0; k < n; k++) tdStep(Th, p, G, ta, hs / n);
      tm += hs / 60; if (run) { run.t += hs / 60; run.Tmax = Math.max(run.Tmax, Th.w);
        if (run.t >= run.list[run.i][1]) { run.t = 0; run.i++; if (run.i >= run.list.length) endRun(); } }
      if (!run && I0 >= 300 && Math.abs(I0 - contI) < 15) { cont += hs / 60; if (cont >= 30 && !contOk) { contOk = { I: Math.round(I0), T: rd(Th.w,
        1) }; X.step(3); X.note(`Тасралтгүй горим: ${Math.round(I0)} А-д 30 мин — T_о = ${nf(Th.w, 1)} °C ${Th.w <= TD.Tlim ? "✓" : "✗"}`, Th.w > TD.Tlim);
          } } else { cont = run ? 0 : cont * 0; contI = I0; }
      if (contOk && contOk.T > TD.Tlim) contOk = null;
      pltT += hs; if (pltT >= 30 && (P.cv || "n") === "T") { pltT = 0; X.plot(0, rd(tm, 2), rd(Th.w, 1)); X.plot(1, rd(tm, 2), rd(Th.c, 1)); } else if (pltT >= 30) pltT = 0;
      draw(dt, p);
    },
    read() {
      const p = pt || tdPt(Mo, Uv(), curI(), beta());
      return [["I · β", `${nf(p.I, 0)} А · ${p.beta}`], ["n · v", `${nf(p.n, 0)} эрг/мин · ${nf(p.v, 1)} км/ц`], ["M · F (дугуй)",
        `${nf(p.Mt / 1000, 2)} кН·м · ${nf(p.F, 1)} кН`], ["P₁ / P₂ · η", `${nf(p.Pin / 1000, 0)} / ${nf(p.Pout / 1000, 0)} кВт · ${nf(p.eta * 100, 1)}%`],
        ["Стенд: P_шугам (2·ΣΔP)", nf(2 * p.loss / 1000, 1), "кВт"], ["Коммутаци",
          `класс ${TD_CLS[p.cls]} (индекс ${nf(p.sp, 2)})`], ["T_о · T_г", `${nf(Th.w, 1)} · ${nf(Th.c, 1)}`, "°C"],
        ["I∞ · I_ч (тооцоот)", `${nf(Inf.c, 0)} · ${nf(Inf.h, 0)}`, "А"], ["Хуваарь",
          run ? `${schName(run.k)} ${run.i + 1}/${run.list.length} · max ${nf(run.Tmax, 1)} °C` : sch.length ? `өөрийн: ${sch.length} хэсэг` : "—"], ["Хугацаа", nf(tm, 1),
            "мин"]];
    },
    busy: () => !!run,
    snap: () => ({ seed, w: rd(Th.w, 4), c: rd(Th.c, 4), tm: rd(tm, 4), cont: rd(cont, 3), cI: contI, sch, runs, recs: recs.slice(-60), co: contOk,
      run: run ? { k: run.k, list: run.list, i: run.i, t: rd(run.t, 4), Tm: rd(run.Tmax, 3) } : null }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = (num(s.seed, 0, 4294967295, seed) >>> 0) || 1; Mo = mkMo(seed);
      Th = { w: num(s.w, -60, 400, Ta()), c: num(s.c, -60, 400, Ta()) }; tm = num(s.tm, 0, 1e6, 0); cont = num(s.cont, 0, 1e6, 0); contI = num(s.cI, 0, 2000, 0);
      const seg = (a) => (Array.isArray(a) ? a.slice(0, 8) : []).filter(Array.isArray).map((q) => [Math.round(num(q[0], 0, 1200, 0)), Math.round(num(q[1], 1, 60, 1))]);
      sch = seg(s.sch); runs = (Array.isArray(s.runs) ? s.runs.slice(-12) : []).filter((r) => r && typeof r === "object").map((r) => ({ k: oneOf(r.k,
        ["hill", "freight", "shunt", "custom"], "custom"), n: Math.round(num(r.n, 0, 8, 0)), Tm: num(r.Tm, -60, 999, 0), ok: r.ok === true }));
      recs = (Array.isArray(s.recs) ? s.recs.slice(-60) : []).filter((r) => r && typeof r === "object").map((r) => ({ b: +oneOf(String(r.b), ["1",
        "0.6", "0.36"], "1"), U: Math.round(num(r.U, 0, 800, 0)), I: Math.round(num(r.I, 0, 1500, 0)), n: Math.round(num(r.n, 0, 5000, 0)),
        M: num(r.M, 0, 100, 0), eta: num(r.eta, 0, 100, 0), v: num(r.v, 0, 300, 0), F: num(r.F, 0, 500, 0), cls: Math.round(num(r.cls, 0, 4, 0)) }));
      contOk = s.co && typeof s.co === "object" ? { I: Math.round(num(s.co.I, 0, 2000, 0)), T: num(s.co.T, -60, 999, 0) } : null;
      const r = s.run; run = null; if (r && typeof r === "object") { const list = seg(r.list); if (list.length) run = { k: oneOf(r.k, ["hill",
        "freight", "shunt", "custom"], "custom"), list, i: clamp(Math.round(num(r.i, 0, 7, 0)), 0, list.length - 1),
          t: num(r.t, 0, 60, 0), Tmax: num(r.Tm, -60, 999, Th.w), t0: tm }; }
      ratings(); setChart(); pt = tdPt(Mo, Uv(), curI(), beta());
    },
    dispose() {},
  };
  return I;
};

/* ======================= cool — хөргөлтийн 2 хэлхээ: радиаторын секц (ε-NTU), сэнс, хаалт, термостат, удирдлага ======================= */
// сургалтын утга: халуун хэлхээ (хүрэм) 12 секц, хүйтэн хэлхээ (цэнэглэх агаар + тос) 16 секц; q0 — бүтэн агаарт нэг секцийн агаарын C, кВт/К
const CL = { Nh: 12, Nc: 16, q0: 3.13, NTU0: 1.05, Ch: 6000, Cc: 3000, Co: 2500, kF: 25, klh: 0.4, klc: 0.2, klo: 0.15, Wh: 117, Wc: 80, Gm: 88, Kp: 0.1, Ti: 90 };
const CL_N = CL.Nh + CL.Nc, clName = (i) => i < CL.Nh ? `Х${i + 1}` : `Хү${i - CL.Nh + 1}`, CL_MODE = { man: "Гар", two: "2 байрлалт", pi: "PI" };
function clEng(pos) { const x = clamp(pos / 15, 0, 1), n = 350 + 650 * x, Pe = 2250 * Math.pow(x, 1.5), Pf = Pe / 0.42 + 200 + 100 * n / 1000;
  return { x, n, Pe, Pf, Qh: 0.18 * Pf, Qca: 0.06 * Pf * Math.pow(x, 1.2), Qo: 0.05 * Pf }; }
// нэг секц: агаарын дамжуулалт qs (кВт/К), усны урсгалын C (кВт/К) → дулаан Q, гаралтын T; ус → агаар (Cr → 0 хязгаар)
function clSec(Tin, Ta, qs, Cw) { const d = Math.max(0, Tin - Ta), k = Cw > 1e-6 ? Math.exp(-qs / Cw) : 0; return { Q: Cw * d * (1 - k), To: Ta + d * k }; }
function clRad(S, e, Ta, uf, oh, oc, fault, out) {
  const g0 = (0.03 + 0.97 * uf * e.n / 1000) * (0.06 + 0.94 * Math.max(oh, oc)), gh = g0 * (0.06 + 0.94 * oh), gc = g0 * (0.06 + 0.94 * oc),
    phi = clamp((S.h - 70) / 10, 0, 1), res = out || { sec: new Float32Array(CL_N * 3) };
  let Qh = 0, Qc = 0, Th = 0, Tc = 0;
  for (const hot of [true, false]) {
    const i0 = hot ? 0 : CL.Nh, N = hot ? CL.Nh : CL.Nc, Cw = (hot ? CL.Wh * phi : CL.Wc) * e.n / 1000, Tin = hot ? S.h : S.c, g = hot ? gh : gc;
    let ws = 0; for (let i = i0; i < i0 + N; i++) ws += fault && fault.i === i && fault.ty === "w" ? 0.04 : 1;
    let Qs = 0, Tmix = 0;
    for (let i = i0; i < i0 + N; i++) {
      const gi = g * (fault && fault.i === i && fault.ty === "a" ? 0.22 : 1), qs = CL.q0 * gi * (1 - Math.exp(-CL.NTU0 / Math.sqrt(Math.max(gi, 1e-6))));
      const w = fault && fault.i === i && fault.ty === "w" ? 0.04 : 1, Cws = Cw * w / ws, r = clSec(Tin, Ta, qs, Cws);
      res.sec[i * 3] = qs; res.sec[i * 3 + 1] = Cws; res.sec[i * 3 + 2] = gi; Qs += r.Q; Tmix += Cws * r.To;
    }
    if (hot) { Qh = Qs; Th = Cw > 1e-6 ? Tmix / Cw : Tin; } else { Qc = Qs; Tc = Cw > 1e-6 ? Tmix / Cw : Tin; }
  }
  const g = (gh * CL.Nh + gc * CL.Nc) / CL_N; return Object.assign(res, { g, gh, gc, phi, Qh, Qc, Trh: Th, Trc: Tc, mA: CL.Gm * g });
}
M.cool = (X) => {
  const P = X.p, low = LOW(), pal = heatPal(X, 41), STEEL = X.col("#9ca3af"), STEEL2 = X.col("#a8b3c2");
  let seed = newSeed(), fault = null, S = null, t = 0, hold = 0, hb = "m", got = null, diag = null, ev = null, frzOn = false,
    rm = [], pltT = 0, D = null, E = null, U0 = { uf: 0, oh: 0, oc: 0 }, rotF = 0, thermal = null;
  const mkS = () => ({ h: 60, c: 45, o: 55, Ih: 0, Ic: 0, rh: 0, rc: 0, prot: 0 }), mkFault = (sd) => { const r = rng(sd);
    return { i: Math.floor(r() * CL_N) % CL_N, ty: r() < 0.5 ? "w" : "a" }; };
  const Ta = () => num(P.Ta, -40, 40, 20), pos = () => Math.round(num(P.pos, 0, 15, 15)), mode = () => oneOf(P.ctl, ["man",
    "two", "pi"], "pi"), acc = () => +oneOf(String(P.acc), ["1", "10", "60"], "10");
  const bucket = (ta) => ta <= -20 ? "c" : ta >= 30 ? "h" : "m", BN = { c: "хүйтэн (≤ −20 °C)", m: "дунд", h: "халуун (≥ +30 °C)" };
  /* ---- 3D: дизель, насос, тос-усны солилцуур, цэнэглэх агаарын хөргөгч, хөргөх камер (секц, хаалт, сэнс) ---- */
  X.add(X.box(15.8, 0.25, 4.4, "#3f4650", { m: 0.4, r: 0.6 }), 0, 0, 0);
  X.tag(X.add(X.rbox(3.6, 1.9, 1.5, 0.12, "#475569", { m: 0.35, r: 0.5 }), -5.4, 0.25, 0), "Дизель: хүрэмийн дулаан → халуун хэлхээ (түлшний дулааны ≈ 18%)");
  [-1, 1].forEach((s) => { const b = at(X.box(3.3, 0.42, 0.5, "#64748b", { m: 0.4 }), -5.4, 2.1, s * 0.38); b.rotation.x = s * 0.4; X.g.add(b); });
  X.tag(X.add(X.cyl(0.26, 0.26, 0.55, "#b91c1c", { m: 0.5 }), -3.2, 0.25, 1.15), "Халуун хэлхээний насос (урсгал ∝ дизелийн эргэлт)");
  X.tag(X.add(X.cyl(0.26, 0.26, 0.55, "#1d4ed8", { m: 0.5 }), -3.2, 0.25, 0.15), "Хүйтэн хэлхээний насос");
  X.tag(X.add(X.box(0.9, 0.5, 0.9, "#0e7490", { m: 0.4 }), -4.25, 2.3, 0.2), "Цэнэглэх агаарын хөргөгч (хүйтэн хэлхээ)");
  X.tag(X.add(cx(X, 0.25, 1.6, "#a16207", { m: 0.5 }), -6.1, 2.6, -0.45), "Тос-усны дулаан солилцуур: тосны дулааныг хүйтэн хэлхээнд өгнө (kF ≈ 25 кВт/К)");
  const thM = own(X, "#f59e0b", { e: "#f59e0b", ei: 0.2, m: 0.3 }); X.tag(X.add(X.sphere(0.17, thM), -2.85, 2.9, 1.15),
    "Термостат: 70 °C-д нээгдэж эхэлж 80 °C-д бүрэн — түүнээс доош ус радиаторыг тойрно");
  const SX = (i) => -1.72 + i * 0.315 + (i >= CL.Nh ? 0.3 : 0), SZ = 1.3, NC = 6, CH = 0.4, Y0 = 0.55, YT = Y0 + NC * CH;
  [-2.15, 7.45].forEach((x) => [1.58, -1.45].forEach((z) => X.add(X.box(0.1, 3.5, 0.1, "#64748b"), x, 0.25, z)));
  X.add(X.box(9.7, 0.08, 0.1, "#64748b"), 2.65, 3.7, 1.58); X.add(X.box(9.7, 0.08, 0.1, "#64748b"), 2.65, 3.7, -1.45);
    X.add(X.box(9.6, 3.4, 0.06, "#b6c2cf", { r: 0.8 }), 2.65, 0.25, -1.5);
  const cells = new T.InstancedMesh(new T.BoxGeometry(0.27, CH - 0.035, 0.14), X.mat("#ffffff", { r: 0.55, m: 0.25 }), CL_N * NC); X.g.add(cells);
  for (let i = 0; i < CL_N; i++) for (let k = 0; k < NC; k++) { put(cells, i * NC + k, SX(i), YT - (k + 0.5) * CH, SZ);
    cells.setColorAt(i * NC + k, i < CL.Nh ? STEEL : STEEL2); } U(cells);
  X.tag(cells, "Радиаторын секцүүд (Х — халуун, Хү — хүйтэн): ус дээрээс доош, агаар гаднаас дотогш (ε-NTU)");
  const hdr = (a, b, y, c) => X.add(cx(X, 0.075, SX(b) - SX(a) + 0.3, c, { m: 0.5 }), (SX(a) + SX(b)) / 2, y, SZ);
  hdr(0, CL.Nh - 1, YT + 0.08, "#b91c1c"); hdr(0, CL.Nh - 1, Y0 - 0.08, "#7f1d1d"); hdr(CL.Nh, CL_N - 1, YT + 0.08, "#1d4ed8"); hdr(CL.Nh, CL_N - 1, Y0 - 0.08, "#1e3a8a");
  const shM = own(X, "#475569", { m: 0.5, r: 0.45 }), NS = 8, shW = SX(CL_N - 1) - SX(0) + 0.5, shX = (SX(0) + SX(CL_N - 1)) / 2;
  const wH = SX(CL.Nh - 1) - SX(0) + 0.32, wC = SX(CL_N - 1) - SX(CL.Nh) + 0.32, xH = (SX(0) + SX(CL.Nh - 1)) / 2, xC = (SX(CL.Nh) + SX(CL_N - 1)) / 2;
  const slH = imesh(X, new T.BoxGeometry(wH, 0.3, 0.025), shM, NS), slC = imesh(X, new T.BoxGeometry(wC, 0.3, 0.025), shM, NS);
  X.tag(slH, "Халуун хэлхээний хажуугийн хаалт (жалюзи): хаахад агаар бараг орохгүй — өвөл дулааныг хадгална"); X.tag(slC,
    "Хүйтэн хэлхээний хажуугийн хаалт (жалюзи) — тос ба цэнэглэх агаарыг хэт хөргөхөөс сэргийлнэ");
  const FX = 2.65, FY = 3.3; X.add(X.cyl(1.22, 1.22, 0.36, "#334155", { open: true, seg: 40, side: 2, m: 0.4 }), FX, FY, 0);
  const fan = new T.Group(); fan.position.set(FX, FY + 0.16, 0); X.g.add(fan); fan.add(at(X.cyl(0.2, 0.2, 0.16, "#111827", { m: 0.6 }), 0, 0, 0));
  const bg = new T.BoxGeometry(0.95, 0.03, 0.28); bg.rotateX(0.38); bg.translate(0.62, 0.08, 0);
  inst(X, bg, X.mat("#94a3b8", { m: 0.6, r: 0.35 }), Array.from({ length: 8 }, (_, i) => [0, 0, 0, 1, 1, 1, 0, -i * TAU / 8, 0]), null, fan);
    X.tag(fan, "Сэнс: эргэлт ∝ дизелийн эргэлт × удирдлагын дохио — агаарын урсгалыг дээш соруулна");
  const tops = imesh(X, new T.BoxGeometry(2.5, 0.025, 0.4), shM, 6); X.tag(tops, "Дээд хаалт (сэнсний гаралт)");
  const pipe = (pts, c) => X.add(X.tube(pts, 0.065, c)), H1 = [[-4.0, 2.15, 0.7], [-2.85, 2.9, 1.15], [-1.95, YT + 0.08, SZ], [SX(CL.Nh - 1), YT + 0.08, SZ]];
  const H2 = [[SX(CL.Nh - 1), Y0 - 0.08, SZ], [-1.95, Y0 - 0.08, SZ], [-3.2, 0.55, 1.15], [-3.9, 0.7, 0.75]], HB = [[-2.85,
    2.9, 1.15], [-2.85, 0.6, 1.15], [-3.2, 0.55, 1.15]];
  const C1 = [[-6.9, 2.6, -0.45], [-7.1, 3.5, -1.3], [7.3, 3.5, -1.3], [7.3, YT + 0.08, SZ], [SX(CL.Nh), YT + 0.08, SZ]];
  const C2 = [[SX(CL_N - 1), Y0 - 0.08, SZ], [SX(CL.Nh), Y0 - 0.08, SZ], [1.95, 0.32, 0.15], [-3.2, 0.32, 0.15], [-3.2, 2.55, 0.15], [-4.25, 2.55, 0.2], [-5.3, 2.6, -0.45]];
  pipe(H1, "#b91c1c"); pipe(H2, "#7f1d1d"); pipe(HB, "#9a3412"); pipe(C1, "#1d4ed8"); pipe(C2, "#1e3a8a");
  const wat = flowSys(X, [H1, H2, HB, C1, C2], low ? 160 : 360, { jit: 0.03 });
  const airP = Array.from({ length: 10 }, (_, j) => { const x = SX(Math.round(j * (CL_N - 1) / 9)), y = 0.8 + (j % 3) * 0.8; return [[x, y, 3.2], [x,
    y, SZ], [lerp(x, FX, 0.6), 2.3, 0.2], [FX + (hash(j) - 0.5) * 1.4, FY + 0.3, (hash(j + 3) - 0.5) * 1.2], [FX +
      (hash(j) - 0.5) * 1.8, FY + 1.6, (hash(j + 3) - 0.5) * 1.4]]; });
  const air = flowSys(X, airP, low ? 110 : 280, { jit: 0.18 });
  const pl = (s, x) => { const m = plate(X, s, 2.6, { size: 36 }); X.add(m, x, YT + 0.42, SZ + 0.12); };
  pl("Халуун хэлхээ · Х1–Х12", (SX(0) + SX(CL.Nh - 1)) / 2); pl("Хүйтэн хэлхээ · Хү1–Хү16", (SX(CL.Nh) + SX(CL_N - 1)) / 2);
  const strip = X.screen(shW, 0.2, { px: 1400, bg: "#0f172a" }); strip.mesh.position.set(shX, 0.37, 1.62); X.g.add(strip.mesh);
  strip.set((c, W, H) => { for (let i = 0; i < CL_N; i++) txt(c, clName(i), (SX(i) - shX + shW / 2) / shW * W, H / 2,
    { f: F(Math.round(H * 0.62), 800), a: "center", c: i < CL.Nh ? "#fca5a5" : "#93c5fd" }); });
  const mk = (o, x) => { const g0 = gauge(X, Object.assign({ r: 0.32, min: 0, max: 120, step: 20, unit: "°C" }, o));
    g0.g.position.set(x, 0.95, 2.0); g0.g.rotation.x = -0.3; X.g.add(g0.g); return g0; };
  const gH = mk({ title: "Халуун ус", grn: [75, 88], red: 95 }, -6.95), gC = mk({ title: "Хүйтэн ус", red: 70 }, -6.2), gO = mk({ title: "Тос", red: 80 }, -5.45);
  X.add(X.box(2.4, 0.68, 0.4, "#1f2937", { r: 0.5 }), -6.2, 0.25, 1.95);
  const pnl = board(X, 3.5, 1.9, 2.75, { px: 768, bg: "#081420" }); X.add(pnl.g, -5.3, 0, -1.75); X.tag(pnl.scr.mesh, "Хөргөлтийн удирдлагын дэлгэц");
  const lF = X.label("", [FX, FY + 1.25, 0]);
  /* ---- загвар ---- */
  function ctl(h) {
    const m = mode(); if (m === "man") return { uf: num(P.fan, 0, 100, 60) / 100, oh: num(P.shh, 0, 100, 100) / 100, oc: num(P.shc, 0, 100, 100) / 100 };
    if (m === "two") { if (S.h > 85) S.rh = 1; else if (S.h < 79) S.rh = 0; if (S.c > 62 || S.o > 78) S.rc = 1;
      else if (S.c < 56 && S.o < 72) S.rc = 0; return { uf: Math.max(S.rh, S.rc), oh: S.rh, oc: S.rc }; }
    const eh = S.h - 82, ec = Math.max(S.c - 55, S.o - 75); S.Ih = clamp(S.Ih + h * eh * CL.Kp / CL.Ti, -0.1, 1); S.Ic = clamp(S.Ic + h * ec * CL.Kp / CL.Ti, -0.1, 1);
    const uh = clamp(CL.Kp * eh + S.Ih, 0, 1), uc = clamp(CL.Kp * ec + S.Ic, 0, 1); return { uf: clamp((Math.max(uh,
      uc) - 0.15) / 0.85, 0, 1), oh: clamp(uh / 0.25, 0, 1), oc: clamp(uc / 0.25, 0, 1) };
  }
  function stepM(h) {
    const ta = Ta(); if (S.prot && S.h < 85 && S.o < 78) { S.prot = 0; X.note("Хамгаалалт буцлаа — ачаалал сэргэв"); }
    const e = clEng(S.prot ? 0 : pos()); U0 = ctl(h); D = clRad(S, e, ta, U0.uf, U0.oh, U0.oc, fault, D); E = e;
    const Qox = CL.kF * (S.o - S.c);
    S.h += h * (e.Qh - D.Qh - CL.klh * (S.h - ta)) / CL.Ch; S.c += h * (e.Qca + Qox - D.Qc - CL.klc * (S.c - ta)) / CL.Cc;
      S.o += h * (e.Qo - Qox - CL.klo * (S.o - ta)) / CL.Co;
    for (const k of ["h", "c", "o"]) S[k] = clamp(S[k], Math.max(0, ta), 140);
    if (!S.prot && (S.h > 97 || S.o > 90)) { S.prot = 1; ev.prot++;
      X.note(`Хэт халалт (${S.h > 97 ? `ус ${nf(S.h, 0)} °C` : `тос ${nf(S.o, 0)} °C`}): хамгаалалт дизелийг сул ажиллагаанд шилжүүлэв`, true); }
    const fz = S.h < 3 || S.c < 3; if (fz && !frzOn) { ev.frz++; X.note("Хөлдөх аюул: хөргөх ус 0 °C-д ойртлоо — хаалтыг " +
      "хааж, сэнсийг зогсоо (радиатор хагарна)", true); } frzOn = fz;
    const b = bucket(ta), cond = pos() >= 10 && !S.prot && S.h >= 75 && S.h <= 88 && S.o <= 80 && S.c <= 70;
    if (b !== hb) { hb = b; hold = 0; } hold = cond ? hold + h : 0;
    if (hold >= 300 && !got[b]) { got[b] = true;
      X.note(`Горим барьсан: ${BN[b]} орчинд 5 мин ус 75–88 °C, тос ≤ 80 °C (${CL_MODE[mode()]})`); if (b === "m") X.step(0); if (got.c && got.h) X.step(2); }
    t += h;
  }
  function paint() {
    const ta = Ta(), lo = ta, hi = Math.max(S.h, S.c, lo + 5), on = !!P.ti; if (!on && thermal === false) return; thermal = on;
    for (let i = 0; i < CL_N; i++) {
      const qs = D.sec[i * 3], Cw = D.sec[i * 3 + 1], gi = D.sec[i * 3 + 2], Tin = i < CL.Nh ? S.h : S.c;
      for (let k = 0; k < NC; k++) {
        if (!on) { cells.setColorAt(i * NC + k, i < CL.Nh ? STEEL : STEEL2); continue; }
        const f = (k + 0.5) / NC, Tw = ta + Math.max(0, Tin - ta) * (Cw > 1e-6 ? Math.exp(-qs * f / Cw) : 0), Ts = ta + (Tw - ta) * (1 - 0.45 * Math.sqrt(Math.min(1, gi)));
        cells.setColorAt(i * NC + k, palAt(pal, (Ts - lo) / (hi - lo)));
      }
    }
    U(cells); if (!on) thermal = false;
  }
  function setSh(oh, oc) { for (let k = 0; k < NS; k++) { put(slH, k, xH, Y0 + 0.15 + k * 0.3, 1.52, 1, 1, 1, -oh * 1.35, 0,
    0); put(slC, k, xC, Y0 + 0.15 + k * 0.3, 1.52, 1, 1, 1, -oc * 1.35, 0, 0); } U(slH); U(slC);
    const op = Math.max(oh, oc); for (let k = 0; k < 6; k++) put(tops, k, FX, FY + 0.6, -1.0 + k * 0.4, 1, 1, 1, op * 1.35, 0, 0); U(tops); }
  function setChart() {
    X.chartCfg({ x: "Хугацаа t, мин", y: "Температур, °C · сэнс, %", type: "line", series: [{ n: "Халуун ус", c: "#dc2626" },
      { n: "Хүйтэн ус", c: "#2563eb" }, { n: "Тос", c: "#a16207" }, { n: "Сэнс, %", c: "#64748b" }],
      lines: [{ y: 88, n: "88 °C", c: "#b91c1c" }, { y: 75, n: "75 °C", c: "#16a34a" }, { y: 80, n: "тос 80", c: "#a16207" }], xr: null, yr: [0, 110] });
  }
  function record() {
    const m = mode(), p = pos(); X.row([rd(t / 60, 1), Ta(), p, CL_MODE[m], Math.round(U0.uf * 100),
      `${Math.round(U0.oh * 100)}/${Math.round(U0.oc * 100)}`, rd(S.h, 1), rd(S.c, 1), rd(S.o, 1), Math.round(D.Qh + D.Qc)]);
    if (p >= 10 && !rm.includes(m)) rm.push(m); if (rm.includes("two") && rm.includes("pi")) X.step(1);
  }
  function mark() {
    const i = clamp(Math.round(num(P.sec, 1, CL_N, 1)) - 1, 0, CL_N - 1), ty = oneOf(P.ft, ["w", "a"], "w");
    if (diag && diag.okS && diag.okT) { X.note("Гэмтлийг аль хэдийн зөв тодорхойлсон"); return; } if (diag &&
      diag.n >= 3) { X.note("3 оролдлого дууссан — «Өөр гэмтэл»-ээр шинээр эхлүүлнэ үү", true); return; }
    diag = diag || { n: 0, nS: 0, okS: false, okT: false }; diag.n++; const okS = i === fault.i; if (okS &&
      !diag.okS) { diag.okS = true; diag.nS = diag.n; } if (okS) diag.okT = ty === fault.ty;
    if (okS && diag.okT) X.step(3);
    X.note(okS ? `${clName(i)} — зөв секц ✓; төрөл: ${diag.okT ? "зөв ✓" : "буруу ✗ (дулааны зургийн хүйтэн/халуун байдлыг дахин хар)"}` : `${clName(i)} — энэ секц хэвийн ✗ (${diag.n}/3)`, !okS || !diag.okT);
  }
  function summary() {
    const both = rm.includes("two") && rm.includes("pi"), clean = !ev.frz && !ev.prot && (got.m || got.c || got.h), dS = !!(diag && diag.okS), dT = !!(diag && diag.okT);
    const sc = (got.m ? 20 : 0) + (got.c ? 15 : 0) + (got.h ? 15 : 0) + (both ? 15 : 0) + (dS ? (diag.nS === 1 ? 20 : 10) : 0) + (dT ? 10 : 0) + (clean ? 5 : 0); X.step(4);
    X.result(`<b>Хөргөлтийн систем — ${sc}/100</b><br>${ok(got.m)} Дунд орчинд, позиц ≥ 10-т 5 мин ус 75–88 °C, тос ≤ 80 °C барьсан (20)<br>${ok(got.c)} −20 °C ба түүнээс хүйтэнд барьсан (15)<br>` +
      `${ok(got.h)} +30 °C ба түүнээс халуунд барьсан (15)<br>${ok(both)} Хоёр байрлалт ба PI горимыг ачаалалтай үед бүртгэж харьцуулсан (15)<br>` +
      `${ok(dS)} Гэмтэлтэй секцийг олсон${dS ? ` (${diag.nS}-р оролдлогоор)` : ""} (20/10)<br>` +
      `${ok(dT)} Гэмтлийн төрөл: ${dT ? (fault.ty === "w" ? "усны тал бөглөрсөн (хүйтэн секц)" : "агаарын тал бохирдсон (халуун секц)") : "—"} (10)<br>` +
      `${ok(clean)} Хэт халалт (${ev.prot}) ба хөлдөлтийн аюул (${ev.frz}) гараагүй (5)`);
  }
  const g5 = gate(5), g4 = gate(4), W3 = [0, 0, 0];
  function draw(dt) {
    rotF += dt * U0.uf * E.n / 1000 * 14; fan.rotation.y = rotF; setSh(U0.oh, U0.oc); thM.emissiveIntensity = 0.15 + 0.85 * D.phi;
    const ta = Ta(), sp = 1.2 * E.n / 1000, tc = (Tv) => heat((Tv - 10) / 90, W3);
    wat.upd(dt, (j) => j === 0 || j === 1 ? sp * Math.max(D.phi, 0.02) : j === 2 ? sp * (1 - D.phi) : sp, (j, u, c) => { const Tv = j === 0 ||
      j === 2 ? S.h : j === 1 ? D.Trh : j === 3 ? S.c : D.Trc; tc(Tv); c[0] = W3[0]; c[1] = W3[1]; c[2] = W3[2]; }, () => 0.09);
    const Ta2 = ta + (D.Qh + D.Qc) / Math.max(1, CL.q0 * D.g * CL_N); air.ps.p.visible = D.g > 0.004;
    if (D.g > 0.004) air.upd(dt, (j) => { const gg = j <= 3 ? D.gh : D.gc; return gg > 0.004 ? 0.4 + 4.2 * gg : 0; }, (j, u,
      c) => { if (u < 0.28) { c[0] = 0.55; c[1] = 0.8; c[2] = 1; } else { heat(clamp((Ta2 - ta) / 60, 0, 1) * 0.8 + 0.1, W3);
        c[0] = W3[0]; c[1] = W3[1]; c[2] = W3[2]; } c[3] = 0.5; }, () => 0.13);
    gH.set(S.h); gC.set(S.c); gO.set(S.o);
    if (g5(dt)) paint();
    if (g4(dt)) {
      lF.set((X.size().w ||
        999) < 560 ? `Сэнс ${nf(U0.uf * 100, 0)}% · ${nf(D.mA, 0)} кг/с` : `Сэнс ${nf(U0.uf * 100, 0)}% · хаалт Х ${nf(U0.oh * 100, 0)}% / Хү ${nf(U0.oc * 100, 0)}% · ${nf(D.mA, 0)} кг/с`);
      const L = [`Позиц ${S.prot ? "0 (хамгаалалт)" : pos()} · n ${nf(E.n, 0)} · P_e ${nf(E.Pe, 0)} кВт`,
        `Горим: ${CL_MODE[mode()]}${mode() === "two" ? ` — Х ${S.rh ? "нээлттэй" : "хаалттай"}, Хү ${S.rc ? "нээлттэй" : "хаалттай"}` : ""}   T_а ${nf(ta, 0)} °C`,
        `Q: хүрэм ${nf(E.Qh, 0)} · ц.агаар ${nf(E.Qca, 0)} · тос ${nf(E.Qo, 0)} кВт`,
        `T_х ${nf(S.h, 1)}   T_хү ${nf(S.c, 1)}   T_тос ${nf(S.o, 1)} °C`,
          `Радиатор: Х ${nf(D.Qh, 0)} · Хү ${nf(D.Qc, 0)} кВт`, `Термостат ${nf(D.phi * 100, 0)}%   t = ${nf(t / 60, 1)} мин`,
        S.prot ? "ХАМГААЛАЛТ: хэт халалт" : frzOn ? "АНХААР: хөлдөх аюул" : hold > 0 ? `Горимд: ${nf(hold / 60, 1)} / 5 мин` : "—"];
      const key = L.join("|"); if (key !== pnl.scr._k) { pnl.scr._k = key; pnl.scr.set((c, Wd, Hd) => L.forEach((s, k) => txt(c, s, 14, Hd * (k +
        0.5) / L.length, { f: FM(27), c: k === 6 && (S.prot || frzOn) ? "#fca5a5" : "#86efac" }))); }
    }
  }
  const I = {
    title: "Хөргөлтийн систем: хоёр хэлхээ, радиатор, сэнс, хаалт, термостат",
    goal: "Илчит тэрэгний <b>хөргөлтийн хоёр хэлхээ</b> (халуун — дизелийн хүрэм; хүйтэн — цэнэглэх агаар ба тос)-ний дулааны тэнцвэрийг загварчилж, " +
      "<b>сэнс, хажуугийн ба дээд хаалт, термостат</b>-аар усыг <b>75–88 °C</b>, тосыг <b>≤ 80 °C</b>-д барих; гар, <b>хоёр байрлалт</b> ба <b>PI</b> " +
      "удирдлагыг −40…+40 °C орчинд харьцуулах; <b>дулааны зургаар</b> гэмтэлтэй радиаторын секцийг илрүүлэх.",
    kit: ["Дизель (2250 кВт, сургалтын) — позиц 0–15", "Халуун хэлхээ: насос, термостат, 12 радиаторын секц", "Хүйтэн хэлхээ: насос, цэнэглэх агаарын " +
      "хөргөгч, тос-усны солилцуур, 16 секц", "Дээвэр дэх сэнс, хажуугийн ба дээд хаалт (жалюзи)", "Термометр × 3, дулааны камер"],
    theory: "<p><b>Дулааны тэнцвэр:</b> түлшний дулааны ≈ 40% ажил, ≈ 18% хүрэмийн ус, ≈ 6% цэнэглэх агаар, ≈ 5% тос, үлдсэн нь яндангаар " +
      "(сургалтын). C·dT/dt = Q<sub>орох</sub> − Q<sub>радиатор</sub> − Q<sub>алдагдал</sub>.</p>" +
      "<p><b>Секц (ε-NTU):</b> агаарын талын дамжуулалт q = ε·C<sub>агаар</sub>, ε = 1 − e<sup>−NTU</sup>, NTU ∝ G<sup>−0.5</sup>; ус → агаар: Q = " +
        "C<sub>ус</sub>(T<sub>орох</sub> − T<sub>а</sub>)(1 − e<sup>−q/C<sub>ус</sub></sup>). Агаарын урсгал G ∝ (сэнс × n<sub>д</sub>) × хаалтын нээлт².</p>" +
      "<p><b>Термостат</b> 70–80 °C-д нээгдэнэ: хүйтэн үед ус радиаторыг тойрч хурдан халдаг. <b>Хоёр байрлалт</b> удирдлага (халуун: нээх 85 / хаах " +
        "79 °C; хүйтэн: 62 / 56 °C, тос 78 / 72 °C) хэлбэлзэл үүсгэнэ; <b>PI</b> (K<sub>p</sub> = 0.1 /К, T<sub>i</sub> = 90 с; зорилт: халуун 82, " +
        "хүйтэн 55, тос ≤ 75 °C) нь хэлхээ тус бүрийн хаалт ба нийтлэг сэнсний хурдыг тасралтгүй тохируулж T-г " +
          "тогтворжуулна. Хүйтэн хэлхээний хаалтыг тусад нь хаах нь өвөл тосыг хэт хөргөхөөс сэргийлнэ.</p>" +
      "<p><b>Гэмтэл:</b> усны тал бөглөрсөн секц ус дамжуулахгүй ⇒ <i>хүйтэн</i>; агаарын тал (сэрвээ) бохирдсон секц агаар дамжуулахгүй ⇒ " +
        "<i>халуун</i> харагдана — дулааны зураг ба секцийн гаралтын температураар ялгана. Бүх тоо — сургалтын утга.</p>",
    safety: "Сэнс эргэж байхад хөргөх камерт орохгүй, дээд хаалтын дор зогсохгүй. Халуун системийн бүрхүүлийг (тагийг) нээхгүй — 80 °C-ээс дээш ус " +
      "уурших, түлэгдэх аюултай. Өвөл ажилгүй зогсох үед хаалтыг хааж, усыг хөлдөхөөс сэргийлнэ (эсвэл юүлнэ). Дулааны " +
        "камерын хэмжилтийг хаалт нээлттэй, хамгаалалтын хашлагын гаднаас хийнэ.",
    steps: ["«Гар» горимд позиц 15, +20 °C-д сэнс ба хаалтаар халуун усыг 75–88 °C-д 5 мин барь", "Хоёр байрлалт ба PI горимыг ачаалалтай үед бүртгэж " +
      "T(t) муруйн хэлбэлзлийг харьцуул", "−20 °C-аас хүйтэн ба +30 °C-аас халуун орчинд горимыг барьж, хөлдөлт ба хэт халалтаас сэргийл",
      "Дулааны зургийг асааж гэмтэлтэй секц ба гэмтлийн төрлийг тодорхойл", "Дүгнэлт гарга"],
    params: [
      { k: "pos", n: "Контроллерын позиц (ачаалал)", u: "", min: 0, max: 15, step: 1, v: 15 },
      { k: "Ta", n: "Орчны температур", u: "°C", min: -40, max: 40, step: 1, v: 20 },
      { k: "ctl", n: "Удирдлага", opts: [["pi", "PI (тасралтгүй)"], ["two", "Хоёр байрлалт (асаах/унтраах)"], ["man", "Гар"]], v: "pi" },
      { k: "fan", n: "Сэнс (гар горимд)", u: "%", min: 0, max: 100, step: 5, v: 60 },
      { k: "shh", n: "Хаалт: халуун хэлхээ (гар)", u: "%", min: 0, max: 100, step: 5, v: 100 },
      { k: "shc", n: "Хаалт: хүйтэн хэлхээ (гар)", u: "%", min: 0, max: 100, step: 5, v: 100 },
      { k: "acc", n: "Хугацааны хурдасгал", opts: [["10", "×10"], ["60", "×60 (1 с = 1 мин)"], ["1", "×1 (бодит)"]], v: "10" },
      { k: "ti", n: "Дулааны зураг (тепловизор)", bool: true, v: false },
      { k: "sec", n: "Сэжигтэй секц", u: "", min: 1, max: CL_N, step: 1, v: 1, fmt: (v) => clName(clamp(Math.round(+v || 1), 1, CL_N) - 1) },
      { k: "ft", n: "Гэмтлийн төрөл", opts: [["w", "Усны тал бөглөрсөн (хүйтэн)"], ["a", "Агаарын тал бохирдсон (халуун)"]], v: "w" },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "jump", n: "Ачаалал огцом (0 ↔ 15)", icon: "bolt" },
      { k: "mark", n: "Секцийг гэмтэлтэй гэж тэмдэглэх", icon: "tag" },
      { k: "warm", n: "Анхны төлөв (60 °C)", icon: "reset" }, { k: "chk", n: "Дүгнэлт", icon: "check" }, { k: "new", n: "Өөр гэмтэл (seed)", icon: "shuffle" }],
    chart: { x: "t, мин", y: "T, °C", series: [{ n: "Халуун ус" }, { n: "Хүйтэн ус" }, { n: "Тос" }, { n: "Сэнс, %" }] },
    cols: ["t, мин", "T_а, °C", "Позиц", "Горим", "Сэнс, %", "Хаалт Х/Хү, %", "T_х, °C", "T_хү, °C", "T_тос, °C", "Q_рад, кВт"],
    view: { pos: [0.4, 9.0, 20.8], target: [0.4, 1.9, 0] },
    reset() { fault = mkFault(seed); S = mkS(); t = 0; hold = 0; hb = bucket(Ta()); got = { c: false, m: false, h: false };
      diag = null; ev = { frz: 0, prot: 0 }; frzOn = false; rm = [];
      thermal = null; X.clearRows(); X.result(null); setChart(); stepM(0); paint(); setSh(U0.oh, U0.oc); },
    onParam(k) { if (k === "ctl") { S.Ih = S.Ic = 0; S.rh = S.rc = 0; } if (k === "ti") { shM.transparent = !!P.ti;
      shM.opacity = P.ti ? 0.22 : 1; shM.depthWrite = !P.ti; shM.needsUpdate = true; paint(); } },
    onAction(k) {
      if (k === "rec") record(); else if (k === "jump") X.setParam("pos", pos() >= 8 ? 0 : 15);
      else if (k === "mark") mark();
      else if (k === "warm") { S = mkS(); t = 0; hold = 0; frzOn = false; X.plotClear(); X.note("Анхны төлөв: ус 60/45 °C, тос 55 °C, t = 0"); }
      else if (k === "chk") summary();
      else if (k === "new") { seed = newSeed(); fault = mkFault(seed); diag = null; X.result(null); thermal = null; paint(); X.note("Өөр гэмтэл " +
        "(seed): нэг секц гэмтэлтэй — дулааны зураг эсвэл ачаалалтай үеийн температураар ол"); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const hs = dt * acc(), n = Math.max(1, Math.ceil(hs / 1.0));
      for (let k = 0; k < n; k++) stepM(hs / n);
      pltT += dt; if (pltT >= 0.25) { pltT = 0; const x = rd(t / 60, 3); X.plot(0, x, rd(S.h, 2)); X.plot(1, x, rd(S.c, 2));
        X.plot(2, x, rd(S.o, 2)); X.plot(3, x, rd(U0.uf * 100, 1)); }
      draw(dt);
    },
    read() {
      const i = clamp(Math.round(num(P.sec, 1, CL_N, 1)) - 1, 0, CL_N - 1), Tin = i < CL.Nh ? S.h : S.c, r = clSec(Tin, Ta(), D.sec[i * 3], D.sec[i * 3 + 1]);
      return [["Дизель", `позиц ${S.prot ? "0 (хамгаалалт)" : pos()} · ${nf(E.n, 0)} эрг/мин · ${nf(E.Pe, 0)} кВт`],
        ["Дулаан: хүрэм · ц.агаар · тос", `${nf(E.Qh, 0)} · ${nf(E.Qca, 0)} · ${nf(E.Qo, 0)}`, "кВт"],
        ["T халуун · хүйтэн · тос", `${nf(S.h, 1)} · ${nf(S.c, 1)} · ${nf(S.o, 1)}`, "°C"], ["Радиатор Х · Хү",
          `${nf(D.Qh, 0)} · ${nf(D.Qc, 0)}`, "кВт"], ["Буцах ус Х · Хү", `${nf(D.Trh, 1)} · ${nf(D.Trc, 1)}`, "°C"],
        ["Термостат", nf(D.phi * 100, 0), "%"], ["Сэнс · хаалт Х/Хү · агаар", `${nf(U0.uf * 100, 0)}% · ${nf(U0.oh * 100, 0)}/${nf(U0.oc * 100, 0)}% · ${nf(D.mA, 0)} кг/с`],
        [`Секц ${clName(i)}: орох → гарах`, `${nf(Tin, 1)} → ${nf(Math.min(Tin, r.To), 1)}`, "°C"], ["Горим барих",
          hold > 0 ? `${nf(hold / 60, 1)} / 5 мин` : "—"], ["Хугацаа", nf(t / 60, 1), "мин"]];
    },
    busy: () => false,
    snap: () => ({ seed, h: rd(S.h, 4), c: rd(S.c, 4), o: rd(S.o, 4), Ih: rd(S.Ih, 5), Ic: rd(S.Ic, 5), rh: S.rh, rc: S.rc,
      pr: S.prot, t: rd(t, 3), hold: rd(hold, 3), hb, got, diag, ev, rm, fz: frzOn }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = (num(s.seed, 0, 4294967295, seed) >>> 0) || 1; fault = mkFault(seed);
      S = { h: num(s.h, -40, 140, 60), c: num(s.c, -40, 140, 45), o: num(s.o, -40, 140, 55), Ih: num(s.Ih, -0.1, 1, 0),
        Ic: num(s.Ic, -0.1, 1, 0), rh: s.rh ? 1 : 0, rc: s.rc ? 1 : 0, prot: s.pr ? 1 : 0 };
      t = num(s.t, 0, 1e7, 0); hold = num(s.hold, 0, 1e7, 0); hb = oneOf(s.hb, ["c", "m", "h"], "m"); const gg = s.got &&
        typeof s.got === "object" ? s.got : {}; got = { c: gg.c === true, m: gg.m === true, h: gg.h === true };
      const d = s.diag; diag = d && typeof d === "object" ? { n: Math.round(num(d.n, 0, 3, 0)), nS: Math.round(num(d.nS, 0,
        3, 0)), okS: d.okS === true, okT: d.okT === true } : null;
      const e = s.ev && typeof s.ev === "object" ? s.ev : {}; ev = { frz: Math.round(num(e.frz, 0, 1e4, 0)), prot: Math.round(num(e.prot, 0, 1e4, 0)) }; frzOn = s.fz === true;
      rm = (Array.isArray(s.rm) ? s.rm.slice(0, 3) : []).filter((m) => ["man", "two", "pi"].includes(m)); thermal = null; setChart(); stepM(0); paint();
    },
    dispose() {},
  };
  return I;
};

/* ======================= fuel — түлшний систем: даралт-урсгалын сүлжээ, зарцуулалт, парафин, гэмтэл оношлох ======================= */
// сургалтын утга: цахилгаан араан насос Q0 = 2.1 м³/ц, хамгаалах хавхлага 0.6 МПа, даралт барих хавхлага 0.15 МПа (+1/8 МПа·ц/м³), сав 6000 кг
const FU = { Q0: 2.1, prel: 0.6, pset: 0.15, kv: 8, Rff: 0.021, Rcf: 0.0025, M: 6000, c: 2.0, UA: 0.6,
  vavg: 50, kw: 9e-5, km: 0.004, eh: 0.35, Tw: 78 };
const FU_T = { s: { n: "Зуны", cp: -5, rho: 840 }, w: { n: "Өвлийн", cp: -25, rho: 830 }, a: { n: "Арктикийн", cp: -45, rho: 815 } };
const FU_F = [["cf", "Бүдүүн шүүлтүүр бөглөрсөн"], ["ff", "Нарийн шүүлтүүр бөглөрсөн"], ["air", "Сорох шугамаар агаар орж " +
  "байна"], ["rv", "Даралт барих хавхлага онгорхой гацсан"],
  ["pump", "Түлш шахах насос элэгдсэн"], ["ffb", "Нарийн шүүлтүүрийн тойруу хавхлага онгорхой"]];
const nuF = (T, cp) => 4 * Math.exp(-0.03 * (clamp(T, -50, 90) - 20)) * (1 + 0.05 * Math.max(0, cp - T));
function fuEng(pos) { const x = clamp(pos / 15, 0, 1), n = 350 + 650 * x, Pe = 2250 * Math.pow(x, 1.5); return { x, n, Pe,
  B: Pe * 0.212 * (1 + 0.2 * (1 - x) * (1 - x)) + 18 }; }
// сүлжээ: насос Q(p_гар) · сорох вакуум (кавитац) → нарийн шүүлтүүр → коллектор (даралт барих хавхлага) → буцах; хамгаалах хавхлага p_гар ≤ 0.6
function fuNet(cc, cf, nus, nuf, Bv, fl) {
  const Q0 = FU.Q0 * (fl.pump ? 0.45 : 1) * (fl.air ? 0.65 : 1) * (fl.lvl ? 0.3 : 1),
    vacOf = (q) => FU.Rcf * q * nus / 4 * (1 + 12 * cc * cc), cav = (v) => clamp(1 - (v - 0.035) / 0.03, 0.05, 1);
  const pumpQ = (po) => { let q = Q0 * (1 - 0.12 * po / FU.prel); for (let k = 0; k < 6; k++) q = 0.5 * q +
    0.5 * Q0 * (1 - 0.12 * po / FU.prel) * cav(vacOf(q)); return q; };
  const Rf = fl.ffb ? FU.Rff * 0.08 : FU.Rff * nuf / 4 * (1 + 12 * cf * cf), kv = fl.rv ? 40 : FU.kv, ps = fl.rv ? 0.03 : FU.pset;
  const pm = (q) => q >= Bv ? ps + (q - Bv) / kv : ps * Math.pow(q / Math.max(1e-6, Bv), 2), po = (q) => pm(q) + Rf * q;
  let a = 0, b = Q0; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (pumpQ(po(m)) - m > 0) a = m;
    else b = m; } let Qf = (a + b) / 2, Qrel = 0;
  if (po(Qf) > FU.prel) { a = 0; b = Qf; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (po(m) < FU.prel) a = m;
    else b = m; } Qf = (a + b) / 2; Qrel = Math.max(0, pumpQ(FU.prel) - Qf); }
  const pout = po(Qf), Qp = pumpQ(pout), p = pm(Qf), pf = Math.min(1, Qf / Math.max(1e-6, Bv), clamp(0.35 + 0.65 * p / 0.1, 0, 1));
  return { Qp, Qf, Qr: Math.max(0, Qf - Bv), Qrel, vac: vacOf(Qp), pout, pm: p, dp: Rf * Qf, pf };
}
M.fuel = (X) => {
  const P = X.p, low = LOW(), FP = Array.from({ length: 11 }, (_, i) => X.col(toHex([lerp(0.92, 0.42, i / 10), lerp(0.9, 0.3, i / 10), lerp(0.84,
    0.16, i / 10)]))), TP = Array.from({ length: 11 }, (_, i) => X.col(toHex([lerp(0.85, 0.93, i / 10),
      lerp(0.47, 0.88, i / 10), lerp(0.04, 0.76, i / 10)])));
  let seed = newSeed(), fault = "cf", fx = false, Tt = 20, Mt = 4200, wc = 0, wf = 0, cpW = -99, t = 0, diag = null, recs = 0, rec15 = false,
    fixOk = false, wax = false, recov = false, rngOk = false, hold = 0, N = null, E = null, Tff = 20, ph = 0, pltT = 0;
  const mkF = (sd) => FU_F[Math.floor(rng(sd)() * FU_F.length) % FU_F.length][0];
  const pos = () => Math.round(num(P.pos, 0, 15, 15)), Ta = () => num(P.Ta, -40, 40, 20), fu = () => FU_T[oneOf(P.fu, ["s",
    "w", "a"], "s")], acc = () => +oneOf(String(P.acc), ["10", "60", "300"], "60");
  const flags = () => { const on = !fx; return { pump: on && fault === "pump", air: on && fault === "air", rv: on &&
    fault === "rv", ffb: on && fault === "ffb", lvl: Mt < 0.03 * FU.M }; };
  const dirt = () => ({ c: !fx && fault === "cf" ? 0.9 : 0, f: !fx && fault === "ff" ? 0.85 : 0 });
  /* ---- 3D: сав, бүдүүн шүүлтүүр, насос, халаагуур, нарийн шүүлтүүр, V16 (16 ӨДН), буцах шугам, харах шил ---- */
  X.add(X.box(15.8, 0.25, 4.4, "#3f4650", { m: 0.4, r: 0.6 }), 0, 0, 0);
  const tank = X.add(X.rbox(5.2, 1.15, 2.6, 0.1, glassBox(), {}), -5.0, 0.25, -0.2); X.tag(tank, "Түлшний сав " +
    "(6000 кг): буцах дулаан түлш савыг халаана");
  function glassBox() { return own(X, "#cbd5e1", { op: 0.22, r: 0.1, side: true }); }
  const fuM = own(X, "#d97706", { op: 0.78, r: 0.3 }), fuB = X.add(X.box(1, 1, 1, fuM), -5.0, 0.3, -0.2); fuB.renderOrder = 1;
  X.add(X.cyl(0.18, 0.18, 0.3, "#334155", { m: 0.5 }), -6.8, 1.4, 0.6);
  const cfE = own(X, "#efe6d6", { r: 0.8 }), ffE = own(X, "#efe6d6", { r: 0.8 }), ffE2 = own(X, "#efe6d6", { r: 0.8 });
  const filt = (x, r, h, el, name) => { X.add(X.cyl(r * 0.72, r * 0.72, h - 0.1, el), x, 0.3, 1.2); const s = X.add(X.cyl(r, r, h, own(X, "#94a3b8",
    { op: 0.3, r: 0.1, side: true })), x, 0.25, 1.2); X.add(X.cyl(r * 1.05, r * 1.05, 0.12, "#475569",
      { m: 0.5 }), x, 0.25 + h, 1.2); X.tag(s, name); };
  filt(-1.6, 0.3, 1.0, cfE, "Бүдүүн шүүлтүүр (сорох талд): бөглөрвөл вакуум ихсэж насос кавитацид орно");
  filt(2.2, 0.24, 1.0, ffE, "Нарийн шүүлтүүр №1: Δp ∝ Q·ν·(1 + 12c²)"); filt(2.75, 0.24, 1.0, ffE2,
    "Нарийн шүүлтүүр №2 (зэрэгцээ) ба тойруу хавхлага");
  const pg = new T.Group(); pg.position.set(-0.3, 0.25, 1.2); X.g.add(pg); pg.add(at(cx(X, 0.28, 0.8, "#1d4ed8", { m: 0.4 }),
    0, 0.42, 0)); pg.add(at(X.box(0.4, 0.5, 0.45, "#334155", { m: 0.5 }), 0.55, 0, 0));
  pg.add(at(X.box(1.2, 0.12, 0.6, "#475569"), 0.2, 0, 0)); X.tag(pg, "Түлш шахах араан насос (цахилгаан " +
    "мотортой), Q0 ≈ 2.1 м³/ц; хамгаалах хавхлага 0.6 МПа");
  const htM = own(X, "#9a3412", { e: "#f97316", ei: 0, m: 0.4 }); X.tag(X.add(X.box(0.85, 0.7, 0.55, htM), 1.0, 0.25, 1.2),
    "Түлш халаагуур: дизелийн халуун уснаас (≈ 78 °C) — нарийн шүүлтүүрийн өмнө түлшийг халаана");
  X.add(X.tube([[1.15, 0.95, 1.2], [1.4, 1.6, 0.6], [3.7, 1.6, 0.2]], 0.05, "#b91c1c")); X.add(X.tube([[0.85, 0.95, 1.2],
    [0.9, 1.75, 0.5], [3.7, 1.35, 0.0]], 0.05, "#7f1d1d"));
  X.tag(X.add(X.rbox(4.0, 1.4, 1.7, 0.12, "#475569", { m: 0.35, r: 0.5 }), 5.6, 0.25, 0), "V16 дизель: 16 өндөр даралтын " +
    "насос (ӨДН) коллектороос түлш авна; g_e ≈ 212 г/(кВт·ц)");
  [-1, 1].forEach((s) => { const b = at(X.box(3.7, 0.4, 0.55, "#64748b", { m: 0.4 }), 5.6, 1.6, s * 0.42); b.rotation.x = s * 0.42; X.g.add(b); });
  const hpL = []; for (let i = 0; i < 16; i++) hpL.push([3.95 + (i % 8) * 0.47, 1.75, (i < 8 ? -1 : 1) * 0.78, 1, 1, 1]);
  const hpM = own(X, "#0f766e", { m: 0.5, e: "#22c55e", ei: 0 }); X.tag(inst(X, new T.BoxGeometry(0.2, 0.34,
    0.2), hpM, hpL), "Өндөр даралтын насос " +
    "(ӨДН) × 16: коллекторын даралт < 0.10 МПа бол дүүргэлт буурч чадал хязгаарлагдана");
  [-1, 1].forEach((s) => X.add(cx(X, 0.06, 3.6, "#f59e0b", { m: 0.6 }), 5.6, 2.1, s * 0.78)); X.tag(X.add(X.sphere(0.14, "#ea580c"), 7.75, 2.05, 0),
    "Даралт барих хавхлага: коллекторт ≈ 0.15 МПа + илүү урсгалыг саванд буцаана");
  const sgM = own(X, "#e0f2fe", { op: 0.45, r: 0.05, side: true }); X.tag(X.add(cx(X, 0.13, 0.55, sgM), -1.6, 2.3, -1.4),
    "Харах шил (буцах шугам): урсгал ба агаарын бөмбөлгийг шууд харна");
  const S1 = [[-3.0, 0.95, 0.9], [-2.2, 0.62, 1.2], [-1.6, 0.62, 1.2], [-0.95, 0.62, 1.2], [-0.3, 0.67, 1.2], [0.5, 0.62, 1.2], [1.0, 0.62, 1.2],
    [1.6, 0.62, 1.2], [2.2, 0.62, 1.2], [2.75, 0.62, 1.2], [3.3, 1.2, 1.0], [3.8, 2.1, 0.78], [7.4, 2.1, 0.78]];
  const S2 = [[3.3, 1.2, 1.0], [3.5, 2.3, 0], [3.8, 2.1, -0.78], [7.4, 2.1, -0.78]], RT = [[7.4, 2.1, 0.78], [7.75, 2.05, 0],
    [7.9, 2.35, -1.4], [-1.6, 2.35, -1.4], [-3.4, 2.35, -1.4], [-3.4, 1.4, -1.0]];
  const RL = [[0.35, 0.72, 1.2], [0.45, 1.12, 1.4], [-0.95, 1.12, 1.4], [-0.95, 0.65, 1.2]];
  [[S1, "#b45309"], [S2, "#b45309"], [RT, "#a16207"], [RL, "#dc2626"]].forEach(([pp, c]) => X.add(X.tube(pp, 0.055, c)));
  const fl = flowSys(X, [S1, S2, RT, RL], low ? 170 : 380, { jit: 0.03 });
  const mk = (o, x, y, z) => { const g0 = gauge(X, Object.assign({ r: 0.27 }, o)); g0.g.position.set(x, y, z);
    g0.g.rotation.x = -0.25; X.g.add(g0.g); return g0; };
  const gV = mk({ min: 0, max: 0.1, step: 0.02, unit: "МПа", title: "Вакуум", red: 0.04 }, -1.6, 1.62, 1.35),
    gO = mk({ min: 0, max: 1, step: 0.2, unit: "МПа", title: "Насосны гар", red: 0.6 }, -0.3, 1.45, 1.4);
  const gM = mk({ min: 0, max: 0.6, step: 0.1, unit: "МПа", title: "Коллектор", red: 0, redTo: 0.1, grn: [0.2, 0.4] }, 3.25, 2.55, 1.15),
    gT = mk({ min: -40, max: 60, step: 20, unit: "°C", title: "Түлш (халаасны дараа)" }, 1.0, 1.4, 1.42);
  const pnl = board(X, 3.3, 1.75, 1.6, { px: 768, bg: "#081420" }); X.add(pnl.g, -5.0, 0, -1.95);
    X.tag(pnl.scr.mesh, "Түлшний системийн хяналтын дэлгэц");
  const lM = X.label("", [5.6, 2.9, 0]), lT = X.label("", [-5.0, 1.75, 0.9]);
  /* ---- загвар ---- */
  function solve() { const f = fu(), e = fuEng(pos()), d = dirt(), Tf = flags(); E = e; Tff = Tt + (P.heat ? FU.eh * Math.max(0, FU.Tw - Tt) : 0);
    N = fuNet(Math.min(1, d.c + wc), Math.min(1, d.f + wf), nuF(Tt, f.cp), nuF(Tff, f.cp), e.B / f.rho, Tf); }
  function stepM(h) {
    const f = fu(); solve(); if (h <= 0) return;
    const melt = (cw, T) => cw - h * FU.km * Math.max(0, T - cpW - 2) * cw;
    const dep = (T, Q) => h * FU.kw * Math.max(0, f.cp - T) * Q * (T < f.cp - 6 ? 3 : 1);
    const dc = dep(Tt, N.Qp), df = dep(Tff, N.Qf); if (dc + df > 0) cpW = Math.max(cpW, f.cp);
    wc = clamp(melt(wc, Tt) + dc, 0, 1); wf = clamp(melt(wf, Tff) + df, 0, 1);
    const mr = N.Qr * f.rho / 3600, Tr = Tff + 12; Tt += h * (mr * FU.c * (Tr - Tt) - FU.UA * (Tt - Ta())) / (Math.max(300, Mt) * FU.c);
    Mt = Math.max(0, Mt - h * E.B * N.pf / 3600); t += h;
    if (pos() >= 10 && N.pf < 0.95 && Tt < f.cp + 2 && !wax) { wax = true; X.step(2);
      X.note(`Парафин: ${f.n} түлш (булингартах цэг ${f.cp} °C) ${nf(Tt, 0)} °C-д шүүлтүүрийг бөглөж чадал ${nf(N.pf * 100, 0)}% болж буурав`,
        true); }
    const okR = pos() >= 15 && Ta() <= -25 && N.pf >= 0.99 && N.pm >= 0.15; hold = okR ? hold + h : 0;
    if (hold >= 300 && !recov) { recov = true; X.step(3);
      X.note(`${nf(Ta(), 0)} °C-д ${f.n.toLowerCase()} түлш${P.heat ? ", халаагууртай" : ""} — 5 мин бүтэн чадал ✓`); }
  }
  function setChart() {
    X.chartCfg({ x: "Хугацаа t, мин", y: "Даралт ×100, МПа · чадал, %", type: "line", series: [{ n: "Коллектор p_к ×100", c: "#2563eb" },
      { n: "Насосны гар ×100", c: "#dc2626" }, { n: "Чадал, %", c: "#16a34a" }, { n: "Савны T, °C", c: "#a16207" }],
      lines: [{ y: 10, n: "0.10 МПа", c: "#7f1d1d" }], xr: null, yr: null });
  }
  function record() {
    const f = fu(); X.row([rd(t / 60, 1), pos(), Ta(), f.n, P.heat ? "тийм" : "үгүй", rd(N.vac, 3), rd(N.pout, 2), rd(N.pm,
      2), rd(N.dp, 3), rd(N.Qr, 2), Math.round(E.B * N.pf), Math.round(N.pf * 100)]);
    recs++; if (pos() >= 15) rec15 = true; if (recs >= 2 && rec15) X.step(0); if (fx && pos() >= 15 && N.pm >= 0.2 &&
      N.vac < 0.035 && N.dp > 0.01) { fixOk = true; X.step(1); }
  }
  function diagnose() {
    const g = oneOf(P.dg, FU_F.map((q) => q[0]), "cf"); if (diag && diag.ok) { X.note("Гэмтлийг аль хэдийн зөв тодорхойлсон " +
      "— «Засах»"); return; } if (diag && diag.n >= 3) { X.note("3 оролдлого дууссан", true); return; }
    diag = diag || { n: 0, ok: false }; diag.n++; diag.ok = g === fault;
    X.note(diag.ok ? `Онош зөв ✓: ${FU_F.find((q) => q[0] === fault)[1]} — одоо «Засах», дараа нь позиц 15-д дахин бүртгэ`
      : `Онош буруу ✗ (${diag.n}/3): вакуум, насосны гар, коллектор, Δp, буцах урсгал ба харах шилийг дахин харьцуул`, !diag.ok);
  }
  function summary() {
    const f = fu(), healthy = pos() >= 15 && N.pm >= 0.2 && N.vac < 0.035 && N.pf >= 0.99 && N.dp > 0.01,
      dsc = diag && diag.ok ? [0, 25, 15, 5][diag.n] || 5 : 0;
    const sc = (recs >= 2 && rec15 ? 10 : 0) + dsc + (fixOk ? 10 : 0) + (wax ? 15 : 0) + (recov ? 20 : 0) +
      (rngOk ? 10 : 0) + (healthy ? 10 : 0); X.step(5);
    X.result(`<b>Түлшний систем — ${sc}/100</b><br>${ok(recs >= 2 && rec15)} Даралт, вакуум, буцах урсгалыг бүртгэсэн (позиц 15 орсон) (10)<br>` +
      `${ok(diag && diag.ok)} Гэмтэл оношлосон: ${diag && diag.ok ? `${FU_F.find((q) => q[0] === fault)[1]} (${diag.n}-р оролдлого)` : "—"} (25/15/5)<br>` +
      `${ok(fixOk)} Зассаны дараа позиц 15-д даралт хэвийн болсныг баталсан (10)<br>` +
      `${ok(wax)} Парафинжилт ба чадлын хязгаарлалтыг ажигласан (15)<br>${ok(recov)} ≤ −25 °C-д бүтэн чадлыг 5 мин хадгалсан (түлшний төрөл, халаагуур) (20)<br>` +
      `${ok(rngOk)} Савны түвшин ба зарцуулалтаас явах зайг тооцсон (10)<br>${ok(healthy)} Эцсийн төлөв позиц 15-д хэвийн: p_к ${nf(N.pm, 2)} МПа, вакуум ${nf(N.vac, 3)} МПа, чадал ${nf(N.pf * 100, 0)}% (10)`);
  }
  const g4 = gate(4), g2 = gate(2), C3 = [0, 0, 0];
  function draw(dt) {
    const f = fu(), Tf = flags(), air = Tf.air || Tf.lvl; ph += dt;
    const lv = clamp(Mt / FU.M, 0, 1); fuB.scale.set(5.0, Math.max(0.01, lv * 1.0), 2.4); fuB.visible = lv > 0.005;
    const wv = clamp((f.cp - Tt) / 15, 0, 1); htM.emissiveIntensity = P.heat ? 0.55 : 0; hpM.emissiveIntensity = 0.5 * N.pf * E.x;
    const fq = (q) => clamp(q, 0, 1) * 1.6, sp = [fq(N.Qf / 1.5), fq(N.Qf / 1.5), fq(N.Qr / 1.0), fq(N.Qrel / 0.6)];
    fl.upd(dt, (j) => sp[j] > 0.01 ? 0.15 + sp[j] : 0, (j, u, c, i) => { const b = air && (j === 0 ? u < 0.45 : j === 2) &&
      hash(i * 7) < 0.35, w = wv * (j === 0 && u < 0.3 ? 1 : 0.6);
      if (b) { c[0] = c[1] = c[2] = 1; c[3] = 0.9; } else { c[0] = lerp(0.95, 0.98, w); c[1] = lerp(0.6, 0.95, w);
        c[2] = lerp(0.12, 0.9, w); } }, (j, i) => air && hash(i * 7) < 0.35 ? 0.13 : 0.08);
    const fz = air ? 1 + 0.12 * Math.sin(ph * 8.3) * Math.sin(ph * 2.1 + 1) : 1; gV.set(N.vac); gO.set(N.pout * fz); gM.set(N.pm * fz); gT.set(Tff);
    if (g2(dt)) { cfE.color.copy(FP[Math.round(clamp(dirt().c + wc, 0, 1) * 10)]);
      ffE.color.copy(FP[Math.round(clamp(dirt().f + wf, 0, 1) * 10)]); ffE2.color.copy(ffE.color); fuM.color.copy(TP[Math.round(wv * 10)]); }
    if (g4(dt)) {
      const nw = (X.size().w || 999) < 560;
        lM.set(nw ? `p_к ${nf(N.pm, 2)} МПа · ${nf(N.pf * 100, 0)}%` : `p_к ${nf(N.pm, 2)} МПа · B ${nf(E.B * N.pf, 0)} кг/ц · чадал ${nf(N.pf * 100, 0)}%`);
      lT.set(nw ? `${nf(lv * 100, 0)}% · ${nf(Tt, 0)} °C` : `Сав ${nf(lv * 100, 0)}% · ${nf(Mt, 0)} кг · ${nf(Tt, 1)} °C`);
      const L = [`Позиц ${pos()} · P_e ${nf(E.Pe * N.pf, 0)} кВт · ${f.n} (CP ${f.cp} °C)`,
        `Вакуум ${nf(N.vac, 3)} · насос ${nf(N.pout, 2)} МПа`, `Коллектор ${nf(N.pm, 2)} · Δp_нш ${nf(N.dp, 3)} МПа`,
        `Насос ${nf(N.Qp, 2)} · буцах ${nf(N.Qr, 2)} м³/ц${N.Qrel > 0.01 ? ` · хамг.хавхлага ${nf(N.Qrel, 2)}` : ""}`,
          `Парафин: бүдүүн ${nf(wc * 100, 0)}% · нарийн ${nf(wf * 100, 0)}%`, `T сав ${nf(Tt, 1)} · халаасны дараа ${nf(Tff, 1)} °C`];
      const key = L.join("|"); if (key !== pnl.scr._k) { pnl.scr._k = key; pnl.scr.set((c, W, H) => L.forEach((s, k) => txt(c, s, 14, H * (k +
        0.5) / L.length, { f: FM(25), c: (k === 2 && N.pm < 0.1) || (k === 1 && N.vac > 0.04) ? "#fca5a5" : "#86efac" }))); }
    }
  }
  const I = {
    title: "Түлшний систем: даралт, урсгал, зарцуулалт, парафин, гэмтэл",
    goal: "Илчит тэрэгний <b>түлшний системийн</b> (сав → бүдүүн шүүлтүүр → насос → халаагуур → нарийн " +
      "шүүлтүүр → өндөр даралтын насос → буцах шугам) " +
      "<b>даралт ба урсгалын</b> тэнцвэрийг загварчилж, <b>g<sub>e</sub></b>-ээр зарцуулалт ба <b>явах " +
        "зайг</b> тооцох; коллекторын даралт буурахад " +
      "<b>чадал хязгаарлагдах</b>; өвөл <b>парафинжилт</b>-аас түлшний төрөл ба халаагуураар сэргийлэх; " +
        "манометрээр seed-тэй <b>гэмтлийг оношлох</b>.",
    kit: ["Түлшний сав 6000 кг (сургалтын)", "Бүдүүн ба 2 нарийн шүүлтүүр, араан насос (Q0 ≈ 2.1 м³/ц), " +
      "хамгаалах хавхлага 0.6 МПа", "Түлш халаагуур " +
      "(дизелийн халуун уснаас)", "Даралт барих хавхлага (≈ 0.15 МПа), буцах шугам, харах шил", "Вакуумметр, манометр × 2, " +
        "термометр", "Зуны / өвлийн / арктикийн дизель түлш"],
    theory: "<p><b>Сүлжээ:</b> насос Q(p) ≈ Q<sub>0</sub>(1 − 0.12p/p<sub>хамг</sub>); сорох талын вакуум Δp<sub>бш</sub> ∝ Q·ν·(1 + 12c²) — 0.035 " +
      "МПа-аас их бол кавитац; нарийн шүүлтүүр Δp<sub>нш</sub> ∝ Q·ν·(1 + 12c²); коллектор p<sub>к</sub> = p<sub>0</sub> + (Q − B)/k<sub>в</sub>. " +
      "ӨДН-ийн дүүргэлт p<sub>к</sub> &lt; 0.10 МПа-д буурч, чадал хязгаарлагдана (сургалтын утга).</p>" +
      "<p><b>Зарцуулалт:</b> B = g<sub>e</sub>·P<sub>e</sub> (g<sub>e</sub> ≈ 212 г/(кВт·ц) бүтэн ачаалалд, хэсэгчилсэнд их), сул ажиллагаа ≈ 18 " +
        "кг/ц. Явах хугацаа τ = M<sub>түлш</sub>/B, зай L = τ·v<sub>дундаж</sub> (сургалтын v = 50 км/ц).</p>" +
      "<p><b>Парафин:</b> булингартах цэгээс (CP) доош парафин талстжиж шүүлтүүрт хуримтлагдана; CP − 6 °C-ээс доош (шүүлтүүрээр шүүгдэх хязгаар " +
        "орчим) огцом бөглөрнө. Сургалтын CP: зуны −5, өвлийн −25, арктикийн −45 °C. ν(T) ≈ 4·e<sup>−0.03(T−20)</sup> сСт. " +
          "Халаагуур нарийн шүүлтүүрийг, буцах дулаан түлш савыг аажим халаана.</p>",
    safety: "Түлшний системд зөвхөн дизель зогссон, даралтыг буулгасан үед ажиллана; шүүлтүүр солиход асгарсан түлшийг шингээгч материалаар " +
      "цэвэрлэнэ. Ил гал, оч гаргахгүй; гал унтраагуурыг бэлэн байлгана. Өндөр даралтын шугамыг ажиллаж байхад хүрч " +
        "шалгахгүй — түлшний цацраг арьсыг нэвтэлнэ. Түлшийг арьс, нүдэнд хүргэхгүй (бээлий, нүдний шил).",
    steps: ["Позиц 0 ба 15-д вакуум, насосны гар, коллекторын даралт, Δp, буцах урсгалыг бүртгэ", "Хэвийн утгатай харьцуулж гэмтлийг оношил, " +
      "«Засах»-аар засаад позиц 15-д дахин бүртгэ", "−30 °C, зуны түлшээр ажиллуулж парафинжилт ба чадлын бууралтыг ажигла", "Түлшний төрөл, " +
      "халаагуур, элемент солих аргаар ≤ −25 °C-д бүтэн чадлыг 5 мин хадгал", "Савны түвшин ба зарцуулалтаас явах зайг тооцоол", "Дүгнэлт гарга"],
    params: [
      { k: "pos", n: "Контроллерын позиц", u: "", min: 0, max: 15, step: 1, v: 15 },
      { k: "Ta", n: "Орчны температур (савны түлш тэнцвэржинэ)", u: "°C", min: -40, max: 40, step: 1, v: 20 },
      { k: "fu", n: "Түлшний төрөл", opts: [["s", "Зуны (CP −5 °C)"], ["w", "Өвлийн (CP −25 °C)"], ["a", "Арктикийн (CP −45 °C)"]], v: "s" },
      { k: "heat", n: "Түлш халаагуур", bool: true, v: false },
      { k: "acc", n: "Хугацааны хурдасгал", opts: [["60", "×60 (1 с = 1 мин)"], ["300", "×300"], ["10", "×10"]], v: "60" },
      { k: "dg", n: "Онош", opts: FU_F.map((q) => [q[0], q[1]]), v: "cf" },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "diag", n: "Оношийг шалгах", icon: "search" },
      { k: "fix", n: "Засах", icon: "check" }, { k: "filt", n: "Шүүлтүүрийн элемент солих", icon: "reset" },
      { k: "rng", n: "Явах зай тооцох", icon: "timer" }, { k: "fill", n: "Түлш цэнэглэх (100%)", icon: "drop" }, { k: "chk",
        n: "Дүгнэлт", icon: "check" }, { k: "new", n: "Өөр гэмтэл (seed)", icon: "shuffle" }],
    chart: { x: "t, мин", y: "p ×100", series: [{ n: "Коллектор" }, { n: "Насосны гар" }, { n: "Чадал, %" }, { n: "Савны T" }] },
    cols: ["t, мин", "Позиц", "T_а, °C", "Түлш", "Халаагуур", "Вакуум, МПа", "p_насос, МПа", "p_к, МПа",
      "Δp_нш, МПа", "Q_буцах, м³/ц", "B, кг/ц", "Чадал, %"],
    view: { pos: [0.4, 8.0, 18.8], target: [0.4, 1.3, 0] },
    reset() { fault = mkF(seed); fx = false; Tt = Ta(); Mt = 0.7 * FU.M; wc = wf = 0; cpW = -99; t = 0; diag = null; recs = 0;
      rec15 = fixOk = wax = recov = rngOk = false; hold = 0; X.clearRows(); X.result(null); setChart(); solve(); },
    onParam(k) { if (k === "Ta") { Tt = Ta(); X.note(`Савны түлш ${Ta()} °C-д тэнцвэржсэн гэж үзэв (удаан зогссон)`); } solve(); },
    onAction(k) {
      if (k === "rec") record(); else if (k === "diag") diagnose();
      else if (k === "fix") { if (!(diag && diag.ok)) { X.note("Эхлээд гэмтлийг зөв оношил", true); return; } if (fx) { X.note("Аль хэдийн зассан");
        return; } fx = true; solve(); X.note("Засвар хийгдэв — позиц 15-д бүртгэж хэвийн болсныг батал"); }
      else if (k === "filt") { wc = wf = 0; cpW = -99; if (fault === "cf" || fault === "ff") fx = true; solve();
        X.note("Шүүлтүүрийн элементүүдийг солив (парафин ба бохирдол арилав)"); }
      else if (k === "rng") { const B = E.B * N.pf, h = Mt / Math.max(1, B); X.row([rd(t / 60, 1), pos(), Ta(), "Зай",
        `${nf(Mt, 0)} кг`, "—", "—", "—", "—", `${nf(h, 1)} ц`, Math.round(B), `${nf(h * FU.vavg, 0)} км`]);
        if (pos() >= 8) { rngOk = true; X.step(4);
          } X.note(`Явах зай: τ = M/B = ${nf(Mt, 0)} / ${nf(B, 0)} = ${nf(h, 1)} ц → L = τ·${FU.vavg} км/ц ≈ ${nf(h * FU.vavg, 0)} км${pos() < 8 ? " (позиц ≥ 8-д тооцвол бодит)" : ""}`); }
      else if (k === "fill") { Mt = FU.M; Tt = Ta(); solve(); X.note(`Сав дүүргэв: ${FU.M} кг ${fu().n.toLowerCase()} түлш`); }
      else if (k === "chk") summary();
      else if (k === "new") { seed = newSeed(); fault = mkF(seed); fx = false; diag = null; fixOk = false; X.result(null);
        solve(); X.note("Өөр гэмтэл (seed): манометр, харах шилээр оношилно уу"); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const hs = dt * acc(), n = Math.max(1, Math.ceil(hs / 2)); for (let k = 0; k < n; k++) stepM(hs / n);
      pltT += dt; if (pltT >= 0.25) { pltT = 0; const x = rd(t / 60, 3); X.plot(0, x, rd(N.pm * 100, 2)); X.plot(1, x,
        rd(N.pout * 100, 2)); X.plot(2, x, rd(N.pf * 100, 1)); X.plot(3, x, rd(Tt, 2)); }
      draw(dt);
    },
    read() {
      const f = fu(), B = E.B * N.pf;
      return [["Позиц · P_e", `${pos()} · ${nf(E.Pe * N.pf, 0)} кВт (${nf(N.pf * 100, 0)}%)`], ["Зарцуулалт B",
        `${nf(B, 0)} кг/ц · ${nf(B / f.rho, 3)} м³/ц`], ["Вакуум (бүдүүн шүүлтүүр)", nf(N.vac, 3), "МПа"],
        ["Насосны гар · коллектор", `${nf(N.pout, 2)} · ${nf(N.pm, 2)}`, "МПа"], ["Δp нарийн шүүлтүүр", nf(N.dp, 3), "МПа"], ["Насос · буцах · " +
          "хамг.хавхлага", `${nf(N.Qp, 2)} · ${nf(N.Qr, 2)} · ${nf(N.Qrel, 2)}`, "м³/ц"],
        ["Түлш: сав · халаасны дараа", `${nf(Tt, 1)} · ${nf(Tff, 1)} °C (CP ${f.cp})`], ["Парафин бүдүүн · " +
          "нарийн", `${nf(wc * 100, 0)} · ${nf(wf * 100, 0)}`, "%"],
        ["Сав", `${nf(Mt, 0)} кг (${nf(Mt / FU.M * 100, 0)}%)`], ["Явах хугацаа · зай",
          B > 0 ? `${nf(Mt / B, 1)} ц · ${nf(Mt / B * FU.vavg, 0)} км` : "∞"], ["Хугацаа", nf(t / 60, 1), "мин"]];
    },
    busy: () => false,
    snap: () => ({ seed, fx, Tt: rd(Tt, 4), Mt: rd(Mt, 2), wc: rd(wc, 5), wf: rd(wf, 5), cpW, t: rd(t, 2), diag, recs,
      r15: rec15, fo: fixOk, wax, rv: recov, rg: rngOk, hold: rd(hold, 2) }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = (num(s.seed, 0, 4294967295, seed) >>> 0) || 1; fault = mkF(seed); fx = s.fx === true;
      Tt = num(s.Tt, -60, 90, Ta()); Mt = num(s.Mt, 0, FU.M, 0.7 * FU.M); wc = num(s.wc, 0, 1, 0); wf = num(s.wf, 0, 1, 0);
        cpW = num(s.cpW, -99, 0, -99); t = num(s.t, 0, 1e8, 0);
      const d = s.diag; diag = d && typeof d === "object" ? { n: Math.round(num(d.n, 0, 3, 0)),
        ok: d.ok === true } : null; recs = Math.round(num(s.recs, 0, 1e4, 0));
      rec15 = s.r15 === true; fixOk = s.fo === true; wax = s.wax === true; recov = s.rv === true;
        rngOk = s.rg === true; hold = num(s.hold, 0, 1e6, 0); setChart(); solve();
    },
    dispose() {},
  };
  return I;
};

L.sim("ilt", (X, mode, sub) => (M[mode] || M.gen)(X, sub));
})();
