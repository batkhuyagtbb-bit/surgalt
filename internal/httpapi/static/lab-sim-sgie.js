/* surgalt.mn — лабораторийн хөдөлгүүр «sgie»: ухаалаг цахилгаан системийн мэдээллийн инженерчлэл (ангилал «smartgrid»), 13 горим.
   circ  — хэлхээний сургалтын самбар: зангилааны хүчдэлийн арга (комплекс Y-матриц, Гауссын арга), Тевенин/Нортоны эквивалент (U_oc, I_sc),
           хамгийн их чадал (R_L шүүрдэлт, Z_L = Z_th*), RL/RLC шилжилтийн процесс (RK4, ζ, хэт хазайлт, тогтох хугацаа), фазор ба чадлын гурвалжин
   mach  — 10/0.4 кВ-ын хоёр трансформаторын зэрэгцээ ажиллагаа (u_k, хүчин чадал, салаалагч, холболтын бүлгийн зөрүү → ачааллын хуваарилалт,
           эргэлтийн гүйдэл) ба тэдгээрээс тэжээгдэх 250 кВт насосны асинхрон хөдөлгүүрийг DOL / Y–Δ / зөөлөн эхлүүлэгч / VFD-ээр асаах:
           гүн ховилын T-орлуулах схем, шины хүчдэлийн уналт, хурдасгах хугацаа, I²t
   trans — 220 кВ-ын 5 шинтэй, 7 шугамтай системийн Ньютон–Рафсоны чадлын урсгал (аналитик Якобиан, PV шины Q хязгаар), N−1 тасралтын
           шинжилгээ (шугам, генератор; PI эрэмбэ, хүчдэлийн нуралт), LODF/PTDF хурдан үнэлгээ ↔ AC, V–Q мэдрэмж (J_R) ба Q–V муруйгаар
           SVC/STATCOM-ийн байршил, хэмжээ (Q = B·U² ↔ I·U), HVDC ↔ HVAC зардлын тэнцэх зай
   sub   — 220/35 кВ дэд станцын 3D: нэг шин (секцтэй), хоёр шин + холбогч, 1½ таслуурын схем — N−1 (шин, таслуур гацах) ба хүлээгдэх
           тасралт, IEC 61850 логик зангилаа (XCBR, XSWI, PTOC, MMXU, TCTR, TVTR), SCL мод, процессын шин дахь SV (9-2LE) ачаалал
   grid  — агрегатор ба виртуал цахилгаан станц: TOU / CPP / RTP тариф, өөрийн ба шилжүүлэх үнийн уян хатан чанар, rebound, батарей ба EV-ийн
           нөөц, VPP-ийн P90 санал ба торгууль
   scada — DNP3 мастер–RTU: Class 0 / үйл явдлын санал асуулга ↔ unsolicited, deadband, фреймийн байт ба сувгийн дүүргэлт, скан мөчлөг,
           SOE-ийн цагийн тэмдэг (IRIG-B / PTP / NTP / DNP3 цаг тааруулга) ба дарааллын алдаа, select-before-operate (SBO)
   iot   — тоолуурын өгөгдлийн гинж: G3-PLC mesh (үсрэлт, давталт), DCU → head-end → MDM, VEE дүрэм (баталгаажуулах, нөхөх), MQTT QoS 0/1/2,
           батарейт мэдрэгчийн ажлын мөчлөг ба насжилт, PLC сувгийн дүүргэлт
   relay — генераторын блок: 32 урвуу чадал, 40 өдөөлт алдах (R–X офсет мо), 46 сөрөг дараалал I₂²t, шины өндөр эсэргүүцлийн 87B (Vs, Rst,
           Metrosil), 50BF — тохиргоог хоёрдогч утга руу шилжүүлэх, хоёрдогч тарилтын сорил (ажиллах утга, мо тойргийн хил, хугацааны
           муруй, хүлцэл, нууц тохиргооны согог), ажиллах логикийн матриц, системийн үйл явдлын сценари
   data  — 15 минутын тоолуурын өгөгдлийн сан (баганан хадгалалт, Delta/Gorilla шахалт, хуваалт, гранул, скан хурд), ачааллын профайлын
           Уордын шаталсан кластерчлал, STL маягийн задаргаа + робаст z гажиг илрүүлэлт, бүрэн байдал
   bms   — 3 давхар оффисын BMS: BACnet объектууд, бүсийн RC дулааны загвар, AHU, оновчтой эхлэлт, байршил/өдрийн гэрлийн мэдрэгч,
           дэд тоолуур, 15 мин оргилын хязгаарлалт, ISO 50001 EnPI ба HDD суурь шугам
   stab  — SMIB түр зуурын тогтвортой байдал (2H/ω·d²δ/dt² = Pm − Pe, тэнцүү талбай, CCT) ба P–V хамар муруй, OLTC-ийн ачаалал сэргээлт → хүчдэлийн нуралт
   cps   — кибер-физик систем (зөвхөн хамгаалалтын сургалт): Purdue/IEC 62443 бүс, Modbus функц кодын whitelist ба IDS дүрэм, хуурамч
           таслах үйл явдлын физик нөлөө (фидерийн ачаалал шилжих), сегментчилэл, хариу арга хэмжээний дасгал (MTTD, MTTR, ENS)
   twin  — эд хөрөнгийн дижитал ихэр: 8 трансформаторын флотын эрүүл мэндийн индекс (DGA, тос, 2-FAL → DP, нас, ачаалал, засварын түүхийн
           жинлэлт), PoF × CoF эрсдэл, нөхцөлд суурилсан засварын эрэмбэ (төсөв), RTF/TBM/CBM 10 жилийн what-if, IEEE 738 шугамын
           динамик даац ба утасны температур → унжилт
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (дэд станц, шугамыг масштабтай диорамаар), тооцоо — SI ба p.u.
   Санамсаргүй тоо — зөвхөн seed-тэй mulberry32; кадр бүрд геометр, материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед ≤ 10 Гц зурна.
   Норматив тоо, тоног төхөөрөмжийн өгөгдөл нь «сургалтын утга». */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, SQ3 = Math.sqrt(3), D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const grp = (v) => Number.isFinite(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.vc) m.vertexColors = true; if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
// хамтрагчаас ирсэн утгыг шүүх: тоо → муж, түлхүүр → жагсаалт, seed
const lnum = (v, a, b, d) => { const x = +v; return Number.isFinite(x) ? clamp(x, a, b) : d; };
const lkey = (v, list, d) => (typeof v === "string" && list.includes(v)) ? v : d;
const lseed = (v, d) => (+v >>> 0) || d;
const ok = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);

/* ---------- комплекс тоо ба шугаман систем ---------- */
const cx = (re = 0, im = 0) => ({ re, im });
const cadd = (a, b) => cx(a.re + b.re, a.im + b.im), csub = (a, b) => cx(a.re - b.re, a.im - b.im), csc = (a, k) => cx(a.re * k, a.im * k);
const cmul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const cdiv = (a, b) => { const d = b.re * b.re + b.im * b.im || 1e-30; return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
const cinv = (a) => cdiv(cx(1, 0), a), cabs = (a) => Math.hypot(a.re, a.im), carg = (a) => Math.atan2(a.im, a.re), cconj = (a) => cx(a.re, -a.im);
const cpol = (m, t) => cx(m * Math.cos(t), m * Math.sin(t)), csqrt = (a) => cpol(Math.sqrt(cabs(a)), carg(a) / 2), cexp = (a) => cpol(Math.exp(a.re), a.im);
const csinh = (a) => csc(csub(cexp(a), cexp(csc(a, -1))), 0.5), ccosh = (a) => csc(cadd(cexp(a), cexp(csc(a, -1))), 0.5);
// Гауссын арга (хэсэгчилсэн тулгуур элемент) — A n×n (хуулбарлана), b n
function solve(A, b) {
  const n = b.length, M = A.map((r, i) => r.concat([b[i]]));
  for (let k = 0; k < n; k++) {
    let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
    const t = M[k]; M[k] = M[p]; M[p] = t; const d = M[k][k] || 1e-12;
    for (let i = k + 1; i < n; i++) { const f = M[i][k] / d; if (f) for (let j = k; j <= n; j++) M[i][j] -= f * M[k][j]; }
  }
  const x = new Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = fin(s / (M[i][i] || 1e-12)); } return x;
}
// комплекс систем Y·V = I → [[Re −Im], [Im Re]] бодит 2n систем
function csolve(Y, I) {
  const n = I.length, A = [], b = [];
  for (let i = 0; i < n; i++) { const r1 = [], r2 = []; for (let j = 0; j < n; j++) { r1.push(Y[i][j].re, -Y[i][j].im); r2.push(Y[i][j].im, Y[i][j].re); } A.push(r1, r2); b.push(I[i].re, I[i].im); }
  const x = solve(A, b), V = []; for (let i = 0; i < n; i++) V.push(cx(x[2 * i], x[2 * i + 1])); return V;
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.mw) { const w = c.measureText(s).width; if (w > o.mw) c.font = (o.f || F(18)).replace(/(\d+)px/, (m, p) => Math.max(12, Math.floor(p * o.mw / w)) + "px"); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
// тэнхлэг: ax(ctx, x, y, w, h, [x0,x1], [y0,y1], {xl, yl, nx, ny, fx, fy}) → {x(v), y(v)}
function ax(c, x0, y0, w, h, xr, yr, o = {}) {
  const sx = (v) => x0 + (v - xr[0]) / ((xr[1] - xr[0]) || 1) * w, sy = (v) => y0 + h - (clamp(v, yr[0] - (yr[1] - yr[0]) * 0.05, yr[1] + (yr[1] - yr[0]) * 0.05) - yr[0]) / ((yr[1] - yr[0]) || 1) * h;
  const nx = o.nx ?? 4, ny = o.ny ?? 4; c.lineWidth = 1; c.strokeStyle = "#1e293b";
  for (let i = 0; i <= nx; i++) { const v = lerp(xr[0], xr[1], i / nx), X = sx(v); c.beginPath(); c.moveTo(X, y0); c.lineTo(X, y0 + h); c.stroke(); txt(c, (o.fx || nf)(v), X, y0 + h + 15, { f: F(16, 600), c: "#94a3b8", a: "center" }); }
  for (let i = 0; i <= ny; i++) { const v = lerp(yr[0], yr[1], i / ny), Y = sy(v); c.beginPath(); c.moveTo(x0, Y); c.lineTo(x0 + w, Y); c.stroke(); txt(c, (o.fy || nf)(v), x0 - 6, Y, { f: F(16, 600), c: "#94a3b8", a: "right" }); }
  c.strokeStyle = "#475569"; c.lineWidth = 2; c.strokeRect(x0, y0, w, h);
  if (o.xl) txt(c, o.xl, x0 + w, y0 + h + 36, { f: F(16, 700), c: "#cbd5e1", a: "right" }); if (o.yl) txt(c, o.yl, x0, y0 - 14, { f: F(16, 700), c: "#cbd5e1" });
  return { x: sx, y: sy };
}
function pl(c, m, pts, col, lw = 3, dash, cnt) { if (!pts || pts.length < 1) return; c.strokeStyle = col; c.lineWidth = lw; c.setLineDash(dash || []); c.beginPath(); const n = Math.min(pts.length, cnt ?? pts.length); for (let i = 0; i < n; i++) { const X = m.x(pts[i][0]), Y = m.y(pts[i][1]); i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.stroke(); c.setLineDash([]); }
const kv = (c, rows, x, y, w, dy = 34, f = 19) => rows.forEach(([n, v, col], k) => { txt(c, n, x, y + k * dy, { f: F(f, 600), c: "#94a3b8", mw: w * 0.58 }); txt(c, v, x + w, y + k * dy, { f: F(f, 800), c: col || "#f1f5f9", a: "right", mw: w * 0.42 }); });

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, UPV = T ? new T.Vector3(0, 1, 0) : null, _e = T ? new T.Euler() : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = true; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rz = 0) { _e.set(0, ry, rz); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
const cylG = (r, h, x = 0, y = 0, z = 0, seg = 14, r2) => { const g = new T.CylinderGeometry(r, r2 ?? r, h, seg); g.translate(x, y + h / 2, z); return g; };
// хоёр цэгийн хоорондох саваа (торон тулгуур, хүрээ)
function bar(a, b, r = 0.015, seg = 4) {
  const va = new T.Vector3(...a), vb = new T.Vector3(...b), d = vb.clone().sub(va), len = d.length() || 1e-3, g = new T.CylinderGeometry(r, r, len, seg, 1);
  g.applyMatrix4(new T.Matrix4().compose(va.add(vb).multiplyScalar(0.5), new T.Quaternion().setFromUnitVectors(UPV, d.normalize()), new T.Vector3(1, 1, 1))); return g;
}
// шаазан тусгаарлагч (хавиргатай Lathe): h — өндөр, r — их бие, n — хавирга
function insG(h, r = 0.04, n = 7, x = 0, y = 0, z = 0) {
  const p = [new T.Vector2(0.001, 0), new T.Vector2(r * 1.4, 0), new T.Vector2(r * 1.4, h * 0.05)];
  for (let i = 0; i < n; i++) { const y0 = h * (0.08 + 0.86 * i / n), y1 = h * (0.08 + 0.86 * (i + 0.5) / n); p.push(new T.Vector2(r, y0), new T.Vector2(r * 2.3, y0 + h * 0.02), new T.Vector2(r * 2.3, y0 + h * 0.035), new T.Vector2(r, y1)); }
  p.push(new T.Vector2(r * 1.3, h * 0.96), new T.Vector2(r * 1.3, h), new T.Vector2(0.001, h)); const g = new T.LatheGeometry(p, 12); g.translate(x, y, z); return g;
}
// нэгтгэх (vertex color — нэг draw call): gs[i] геометр, cols[i] THREE.Color
function mergeG(gs, cols) {
  let nv = 0, ni = 0; for (const g of gs) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = cols ? new Float32Array(nv * 3) : null, idx = new Uint32Array(ni); let ov = 0, oi = 0;
  gs.forEach((g, gi) => {
    const n = g.attributes.position.count; pos.set(g.attributes.position.array, ov * 3); nor.set(g.attributes.normal.array, ov * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, ov * 2);
    if (col) { const c = cols[gi]; for (let k = 0; k < n; k++) { col[(ov + k) * 3] = c.r; col[(ov + k) * 3 + 1] = c.g; col[(ov + k) * 3 + 2] = c.b; } }
    if (g.index) { const a = g.index.array; for (let k = 0; k < a.length; k++) idx[oi + k] = a[k] + ov; oi += a.length; } else { for (let k = 0; k < n; k++) idx[oi + k] = ov + k; oi += n; }
    ov += n; g.dispose();
  });
  const m = new T.BufferGeometry(); m.setAttribute("position", new T.BufferAttribute(pos, 3)); m.setAttribute("normal", new T.BufferAttribute(nor, 3)); m.setAttribute("uv", new T.BufferAttribute(uv, 2));
  if (col) m.setAttribute("color", new T.BufferAttribute(col, 3)); m.setIndex(new T.BufferAttribute(idx, 1)); return m;
}
// өнгөтэй хэсгүүдээс нэг геометр: parts = [[geo, "#hex"], …]
const kit = (X, parts) => mergeG(parts.map((p) => p[0]), parts.map((p) => X.col(p[1])));
// цахилгааны тоног төхөөрөмж (масштабтай загвар, суурь y=0)
const PORC = "#8a4b2f", STEEL = "#9aa3ad", GALV = "#b8c0c8";
function gXfmr(X, s = 1, fans = false) {
  const P = [[boxG(1.7 * s, 0.12 * s, 1.0 * s), "#4b5563"], [boxG(1.5 * s, 1.25 * s, 0.85 * s, 0, 0.12 * s), "#6b7a89"], [boxG(1.56 * s, 0.07 * s, 0.9 * s, 0, 1.37 * s), "#5b6876"]];
  for (let i = 0; i < 7; i++) for (const zs of [-1, 1]) P.push([boxG(0.035 * s, 1.0 * s, 0.32 * s, (-0.6 + i * 0.2) * s, 0.2 * s, zs * 0.6 * s), "#7b8794"]);
  const con = new T.CylinderGeometry(0.17 * s, 0.17 * s, 1.0 * s, 14); con.rotateZ(Math.PI / 2); con.translate(0.15 * s, 1.95 * s, -0.25 * s); P.push([con, "#6b7a89"], [boxG(0.05 * s, 0.55 * s, 0.05 * s, 0.5 * s, 1.44 * s, -0.25 * s), "#4b5563"]);
  for (let k = 0; k < 3; k++) { P.push([insG(0.75 * s, 0.045 * s, 6, (-0.45 + k * 0.45) * s, 1.44 * s, 0.18 * s), PORC], [insG(0.38 * s, 0.035 * s, 3, (-0.45 + k * 0.45) * s, 1.44 * s, -0.05 * s), PORC]); }
  if (fans) for (const zs of [-1, 1]) for (let i = 0; i < 2; i++) { const f = new T.CylinderGeometry(0.16 * s, 0.16 * s, 0.06 * s, 16); f.rotateX(Math.PI / 2); f.translate((-0.35 + i * 0.7) * s, 0.55 * s, zs * 0.8 * s); P.push([f, "#334155"]); }
  return kit(X, P);
}
// SF6 таслуурын нэг туйл (тулгуур тусгаарлагч + унтраах камер) ба механизмын шүүгээ
const gCBpole = (X, s = 1) => kit(X, [[cylG(0.05 * s, 0.75 * s, 0, 0, 0, 8), GALV], [insG(0.75 * s, 0.045 * s, 6, 0, 0.75 * s), PORC], [cylG(0.08 * s, 0.14 * s, 0, 1.5 * s, 0, 10), "#94a3b8"], [insG(0.5 * s, 0.05 * s, 4, 0, 1.64 * s), "#a3a3a3"]]);
const gDSpole = (X, s = 1) => kit(X, [[cylG(0.04 * s, 0.8 * s, 0, 0, 0, 8), GALV], [insG(0.6 * s, 0.035 * s, 5, 0, 0.8 * s, -0.22 * s), PORC], [insG(0.6 * s, 0.035 * s, 5, 0, 0.8 * s, 0.22 * s), PORC], [boxG(0.08 * s, 0.05 * s, 0.6 * s, 0, 0.8 * s), GALV]]);
const gCT = (X, s = 1) => kit(X, [[cylG(0.04 * s, 0.75 * s, 0, 0, 0, 8), GALV], [insG(0.75 * s, 0.05 * s, 6, 0, 0.75 * s), PORC], [cylG(0.12 * s, 0.2 * s, 0, 1.5 * s, 0, 14), "#64748b"]]);
// торон тулгуур (220 кВ маягийн, H өндөр)
function gTower(X, H = 2.4, W = 0.5) {
  const gs = [], lv = [0, 0.3, 0.55, 0.72, 0.88, 1].map((t) => t * H), wAt = (y) => lerp(W / 2, W * 0.1, Math.pow(y / H, 0.75)), C = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  for (let i = 0; i < lv.length - 1; i++) { const a = wAt(lv[i]), b = wAt(lv[i + 1]);
    for (let k = 0; k < 4; k++) { const [sx, sz] = C[k], [tx, tz] = C[(k + 1) % 4]; gs.push(bar([sx * a, lv[i], sz * a], [sx * b, lv[i + 1], sz * b], 0.018));
      gs.push(bar([sx * a, lv[i], sz * a], [tx * b, lv[i + 1], tz * b], 0.008)); gs.push(bar([tx * a, lv[i], tz * a], [sx * b, lv[i + 1], sz * b], 0.008)); } }
  for (const [y, A] of [[lv[3], W * 1.25], [lv[4], W * 0.95], [H * 0.995, W * 0.45]]) { gs.push(bar([-A, y, 0], [A, y, 0], 0.016)); gs.push(bar([-A, y, 0], [0, y + H * 0.07, 0], 0.008)); gs.push(bar([A, y, 0], [0, y + H * 0.07, 0], 0.008)); }
  return mergeG(gs);
}
// тулгуурын утас дүүжлэх цэгүүд (локал): [[x, y, z], …] — 3 фаз + аянгын хамгаалалтын утас
const towerArms = (H = 2.4, W = 0.5) => [[-W * 1.15, H * 0.72 - 0.12, 0], [W * 1.15, H * 0.72 - 0.12, 0], [-W * 0.85, H * 0.88 - 0.12, 0], [W * 0.85, H * 0.88 - 0.12, 0]];
// байшин (хана + гурвалжин дээвэр)
function gHouse(X, w = 0.6, h = 0.45, d = 0.5, wall = "#e7e5e4", roof = "#9f1239") {
  const r = new T.CylinderGeometry(d * 0.62, d * 0.62, w * 1.08, 3); r.rotateZ(Math.PI / 2); r.rotateX(-Math.PI / 2); r.scale(1, 0.62, 1); r.translate(0, h + d * 0.18, 0);
  return kit(X, [[boxG(w, h, d), wall], [r, roof], [boxG(w * 0.2, h * 0.5, 0.01, -w * 0.2, 0, d / 2 + 0.003), "#78350f"], [boxG(w * 0.22, h * 0.25, 0.01, w * 0.22, h * 0.4, d / 2 + 0.003), "#7dd3fc"]]);
}
// цахилгааны шүүгээ / самбар
const gCab = (X, w = 0.8, h = 2, d = 0.6, c = "#cbd5e1") => kit(X, [[boxG(w, 0.08, d), "#334155"], [boxG(w, h, d, 0, 0.08), c], [boxG(w * 0.9, h * 0.88, 0.01, 0, 0.08 + h * 0.06, d / 2 + 0.003), "#e2e8f0"], [boxG(0.04, 0.2, 0.03, w * 0.38, 0.08 + h * 0.5, d / 2 + 0.015), "#475569"]]);
// урьдчилан хуваарилсан шугамын хэсгүүд (LineSegments, vertex color): begin() → seg(a, b, col) / curve(pts, col) → end()
function segs(X, nmax) {
  const g = new T.BufferGeometry(), pos = new Float32Array(nmax * 6), col = new Float32Array(nmax * 6);
  g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("color", new T.BufferAttribute(col, 3)); g.setDrawRange(0, 0);
  const ln = new T.LineSegments(g, new T.LineBasicMaterial({ vertexColors: true, toneMapped: false })); ln.frustumCulled = false; ln.renderOrder = 2; X.g.add(ln);
  let n = 0; const S = {
    ln, begin() { n = 0; return S; },
    seg(a, b, c) { if (n >= nmax) return S; const o = n * 6; pos[o] = a[0]; pos[o + 1] = a[1]; pos[o + 2] = a[2]; pos[o + 3] = b[0]; pos[o + 4] = b[1]; pos[o + 5] = b[2]; for (let k = 0; k < 2; k++) { col[o + k * 3] = c.r; col[o + k * 3 + 1] = c.g; col[o + k * 3 + 2] = c.b; } n++; return S; },
    curve(p, c) { for (let i = 1; i < p.length; i++) S.seg(p[i - 1], p[i], c); return S; },
    end() { g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; g.setDrawRange(0, n * 2); return S; } };
  return S;
}
// унжсан утас (парабол ойролцоо): a, b — төгсгөл, sag — дунд цэгийн унжилт
function sagPts(a, b, sag, n = 10) { const p = []; for (let i = 0; i <= n; i++) { const t = i / n; p.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 4 * sag * t * (1 - t), lerp(a[2], b[2], t)]); } return p; }
// урсгалын бөөмс (чадал, өгөгдлийн пакет): set([{p:[[x,y,z],…], w, v (дм/с, ±), c: THREE.Color}]), tick(dt)
function flow(X, n, size = 0.11) {
  const g = new T.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("color", new T.BufferAttribute(col, 3));
  const pts = new T.Points(g, new T.PointsMaterial({ size, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false })); pts.frustumCulled = false; pts.renderOrder = 5; X.g.add(pts);
  const P = new Int16Array(n).fill(-1), U = new Float32Array(n); let paths = [];
  for (let i = 0; i < n; i++) { pos[i * 3 + 1] = -50; U[i] = (i * 0.6180339) % 1; }
  return {
    pts,
    set(list) {
      paths = list.filter((q) => q && q.p && q.p.length > 1 && q.w > 0).map((q) => { const cum = [0]; for (let i = 1; i < q.p.length; i++) cum.push(cum[i - 1] + Math.hypot(q.p[i][0] - q.p[i - 1][0], q.p[i][1] - q.p[i - 1][1], q.p[i][2] - q.p[i - 1][2])); return { p: q.p, cum, L: cum[cum.length - 1] || 1, v: fin(q.v), c: q.c, w: q.w }; });
      const W = paths.reduce((a, q) => a + q.w, 0); let k = 0, acc = 0;
      for (let i = 0; i < n; i++) { if (!paths.length) { P[i] = -1; pos[i * 3 + 1] = -50; continue; } const u = (i + 0.5) / n * W; while (k < paths.length - 1 && u > acc + paths[k].w) { acc += paths[k].w; k++; } P[i] = k; const c = paths[k].c; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      g.attributes.color.needsUpdate = true; this.tick(0);
    },
    tick(dt) {
      for (let i = 0; i < n; i++) {
        const k = P[i]; if (k < 0) continue; const q = paths[k]; let u = U[i] + dt * q.v / q.L; u -= Math.floor(u); U[i] = u;
        const d = u * q.L; let j = 1; while (j < q.cum.length - 1 && q.cum[j] < d) j++; const t = (d - q.cum[j - 1]) / ((q.cum[j] - q.cum[j - 1]) || 1), a = q.p[j - 1], b = q.p[j];
        pos[i * 3] = a[0] + (b[0] - a[0]) * t; pos[i * 3 + 1] = a[1] + (b[1] - a[1]) * t; pos[i * 3 + 2] = a[2] + (b[2] - a[2]) * t;
      }
      g.attributes.position.needsUpdate = true;
    },
  };
}
// хүрээтэй дэлгэц (хана/тавиур): {g, scr}
function wall(X, w, h, x, y, z, o = {}) {
  const G = new T.Group(), scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#0b1220" });
  const fr = X.box(w + 0.14, h + 0.14, 0.06, "#1f2937", { r: 0.5 }); fr.position.set(0, -h / 2 - 0.07, -0.04); G.add(fr, scr.mesh);
  if (o.leg) { const lg = X.cyl(0.05, 0.06, y - h / 2, "#475569", { m: 0.5 }); lg.position.set(0, -y, -0.08); G.add(lg); }
  G.position.set(x, y, z); G.rotation.y = o.ry || 0; X.g.add(G); return { g: G, scr };
}
// заагчийн цохилт: ptr.hit(obj) — сүүлийн даралтын туяагаар InstancedMesh-ийн instanceId-г олно
function ptrTrack(X) {
  const P = { e: null, rc: new T.Raycaster() }, h = (e) => { P.e = { clientX: e.clientX, clientY: e.clientY }; };
  addEventListener("pointerdown", h, true); addEventListener("pointerup", h, true);
  P.hit = (obj) => { if (!P.e) return null; const r = X.ray(P.e); if (!r) return null; P.rc.ray.copy(r); return P.rc.intersectObject(obj, false)[0] || null; };
  P.off = () => { removeEventListener("pointerdown", h, true); removeEventListener("pointerup", h, true); };
  return P;
}
// өнгөний шатлал: pal(X, [..], n)(t∈[0,1]) → THREE.Color (дахин ашиглагдана)
function pal(X, stops, n = 48) { const cs = stops.map((h) => X.col(h)), out = []; for (let i = 0; i < n; i++) { const t = i / (n - 1) * (cs.length - 1), k = Math.min(cs.length - 2, Math.floor(t)); out.push(cs[k].clone().lerp(cs[k + 1], t - k)); } return (t) => out[clamp(Math.round(fin(t) * (n - 1)), 0, n - 1)]; }
const LOADC = ["#22c55e", "#84cc16", "#facc15", "#f97316", "#ef4444"];
// суурь хавтан (газар) — тавцан дээр
const ground = (X, w, d, c = "#cbd5c0", y = 0) => { const m = X.box(w, 0.05, d, c, { r: 0.95 }); m.receiveShadow = true; X.add(m, 0, y, 0); return m; };

const M = {};

/* ======================= circ — хэлхээний загварчлалын самбар ======================= */
M.circ = (X) => {
  const P = X.p, BX = -1.0, BZ = 0.5, BY = 0.12, R1 = 2, R2 = 20, R4 = 15, R5 = 8, CW = 1440, CH = 600;
  const W = (u, v, y = BY + 0.02) => [BX + u, y, BZ + v];
  // самбар (сургалтын стенд): канвас дээр хэлхээний зураг, дээр нь 3D эд анги
  X.add(X.box(7.6, 0.1, 3.3, "#334155", { r: 0.7 }), BX, 0, BZ);
  const [bcv, bc] = canvas(CW, CH), btex = ctex(bcv), bu = (u) => (u + 3.6) / 7.2 * CW, bv = (v) => (v + 1.5) / 3.0 * CH;
  const brd = new T.Mesh(new T.PlaneGeometry(7.2, 3.0), new T.MeshStandardMaterial({ map: btex, roughness: 0.8 })); brd.rotation.x = -Math.PI / 2; brd.position.set(BX, BY + 0.005, BZ); X.g.add(brd);
  function drawBoard(Vn) {
    bc.fillStyle = "#e8eef5"; bc.fillRect(0, 0, CW, CH); bc.strokeStyle = "#1e3a8a"; bc.lineWidth = 7; bc.lineCap = "round";
    const L2 = (a, b) => { bc.beginPath(); bc.moveTo(bu(a[0]), bv(a[1])); bc.lineTo(bu(b[0]), bv(b[1])); bc.stroke(); };
    L2([-3.2, -1.0], [3.2, -1.0]); L2([-3.2, 1.2], [3.2, 1.2]); for (const u of [-3.2, -1.6, 0, 0.9, 2.3]) L2([u, -1.0], [u, 1.2]);
    for (const [u, n] of [[-1.6, "1"], [0, "2"], [0.9, "2"], [2.3, "3"]]) { bc.fillStyle = "#0f172a"; bc.beginPath(); bc.arc(bu(u), bv(-1.0), 11, 0, TAU); bc.fill(); txt(bc, n, bu(u) + 14, bv(-1.0) - 26, { f: F(28, 800), c: "#b91c1c" }); }
    const lab = [[-2.6, -1.3, `R₁ ${R1} Ом`], [-1.95, 0.1, `R₂ ${R2} Ом`], [-0.8, -1.3, `R₃ ${nf(+P.R3, 1)} Ом`], [-0.35, -0.45, `R₄ ${R4}`], [-0.35, 0.65, `L₄ ${nf(+P.L4, 0)} мГн`], [1.6, -1.3, `R₅ ${R5} Ом`], [1.95, 0.25, `C₆ ${nf(+P.C6, 0)} мкФ`], [1.25, 0.7, `I_s ${nf(+P.Is, 1)} А`], [-3.0, 0.75, P.src === "ac" ? `U_s ${nf(+P.Vs, 1)} В~` : `U_s ${nf(+P.Vs, 1)} В`]];
    for (const [u, v, s] of lab) txt(bc, s, bu(u), bv(v), { f: F(24, 800), c: "#0f172a", a: "center" });
    txt(bc, "a", bu(3.35), bv(-1.0), { f: F(30, 800), c: "#b91c1c" }); txt(bc, "b", bu(3.35), bv(1.2), { f: F(30, 800), c: "#b91c1c" }); txt(bc, "0 — газар (лавлах зангилаа)", bu(-1.2), bv(1.38), { f: F(22, 800), c: "#334155" });
    if (Vn) Vn.forEach((v, i) => txt(bc, `U${i + 1} = ${nf(cabs(v), 2)} В`, bu([-1.6, 0.45, 2.3][i]) + (i === 1 ? 0 : 10), bv(-0.62), { f: F(22, 800), c: "#047857", a: i === 1 ? "center" : "left" }));
    btex.needsUpdate = true;
  }
  // эд анги: резистор (инстанс), ороомог, конденсатор, эх үүсвэр, гүйдлийн эх үүсвэр, терминал
  const resG = kit(X, [[(() => { const g = new T.CylinderGeometry(0.08, 0.08, 0.5, 14); g.rotateZ(Math.PI / 2); g.translate(0, 0.1, 0); return g; })(), "#d6c29a"], ...[-0.15, -0.07, 0.01, 0.13].map((x, k) => { const g = new T.CylinderGeometry(0.083, 0.083, 0.03, 14); g.rotateZ(Math.PI / 2); g.translate(x, 0.1, 0); return [g, ["#78350f", "#111827", "#dc2626", "#ca8a04"][k]]; }), [bar([-0.25, 0.1, 0], [-0.4, 0.02, 0], 0.012), "#cbd5e1"], [bar([0.25, 0.1, 0], [0.4, 0.02, 0], 0.012), "#cbd5e1"]]);
  const res = imesh(X, resG, own(X, "#ffffff", { vc: true, r: 0.5 }), 5), RP = [[-2.6, -1.0, 0], [-1.6, 0.1, Math.PI / 2], [-0.8, -1.0, 0], [0, -0.45, Math.PI / 2], [1.6, -1.0, 0]];
  RP.forEach(([u, v, ry], i) => put(res, i, BX + u, BY, BZ + v, 1, 1, 1, ry)); res.instanceMatrix.needsUpdate = true; X.tag(res, "Резисторууд R₁…R₅ (металл хальсан, ±1 %)");
  const hel = []; for (let i = 0; i <= 160; i++) { const a = i / 160 * TAU * 9; hel.push([BX + 0.12 * Math.cos(a), BY + 0.14 + 0.12 * Math.sin(a), BZ + 0.35 + i / 160 * 0.55]); }
  X.tag(X.add(X.tube(hel, 0.018, "#b45309", { seg: 200 })), "Ороомог L₄ (зэс утас, ферритэн зүрхэвч)");
  const cap = X.add(X.cyl(0.16, 0.16, 0.42, "#1d4ed8", { r: 0.4 }), BX + 2.3, BY, BZ + 0.25); X.tag(cap, "Конденсатор C₆ (электролит)");
  const src = X.add(X.rbox(0.6, 0.3, 0.6, 0.05, "#0f766e"), BX - 3.2, BY, BZ + 0.1); X.tag(src, "Хүчдэлийн эх үүсвэр U_s (дотоод эсэргүүцэл R₁-ийн өмнө)");
  X.tag(X.add(X.rbox(0.5, 0.26, 0.5, 0.05, "#7c3aed"), BX + 0.9, BY, BZ + 0.1), "Гүйдлийн эх үүсвэр I_s (2-р зангилаа руу)");
  const term = imesh(X, cylG(0.07, 0.16, 0, 0, 0, 12), own(X, "#b91c1c", { m: 0.4, r: 0.35 }), 2); put(term, 0, BX + 3.2, BY, BZ - 1.0); put(term, 1, BX + 3.2, BY, BZ + 1.2); X.tag(term, "Терминал a–b (ачаалал эсвэл хэмжих багаж)");
  // ачааллын декад хайрцаг, мультиметр, осциллограф, хананы дэлгэц
  const dec = X.device({ w: 1.6, h: 0.9, d: 1.1, color: "#e5e7eb", screen: { w: 1.2, h: 0.36, px: 512, bg: "#0b1220", y: 0.62 }, knobs: [[-0.4, 0.22], [0.4, 0.22]] }); X.add(dec.g, BX + 5.0, 0, BZ - 0.2, -0.3); X.tag(dec.g, "Ачааллын декад хайрцаг R_L + jX_L");
  const dmm = X.device({ w: 1.0, h: 1.5, d: 0.35, color: "#facc15", screen: { w: 0.8, h: 0.42, px: 512, bg: "#c7d2c0", y: 1.15 }, knobs: [[0, 0.55, "#111827"]] }); X.add(dmm.g, BX + 5.5, 0, BZ + 1.7, -0.55); X.tag(dmm.g, "Мультиметр — U_ab");
  const osc = X.device({ w: 2.4, h: 1.5, d: 1.2, color: "#cbd5e1", screen: { w: 1.7, h: 1.0, px: 768, bg: "#05140f", y: 0.82, x: -0.25 }, knobs: [[0.95, 1.1], [0.95, 0.7], [0.95, 0.3]] }); X.add(osc.g, BX + 5.0, 0, BZ - 2.4, -0.35); X.tag(osc.g, "Осциллограф: шилжилтийн процесс / фазорын диаграмм");
  const wl = wall(X, 6.4, 2.6, BX, 2.75, -3.3, { leg: true }); X.tag(wl.scr.mesh, "Зангилааны тэгшитгэл Y·U = I, Тевенины эквивалент");
  const leadA = X.wire(W(3.2, -1.0, BY + 0.16), [BX + 4.5, 0.55, BZ - 0.0], "#dc2626", { sag: 0.3 }), leadB = X.wire(W(3.2, 1.2, BY + 0.16), [BX + 4.6, 0.5, BZ + 0.15], "#111827", { sag: 0.3 });
  const fl = flow(X, isLow() ? 160 : 320, 0.09), lbl = [X.label("", W(-1.6, -1.0, 0.6)), X.label("", W(0.45, -1.0, 0.6)), X.label("", W(2.3, -1.0, 0.6))];
  const cI = X.col("#f59e0b"), cIs = X.col("#a855f7"), cL = X.col("#ef4444");
  const BR = [[[-3.2, 1.2], [-3.2, -1.0], [-1.6, -1.0]], [[-1.6, -1.0], [-1.6, 1.2]], [[-1.6, -1.0], [0, -1.0]], [[0, -1.0], [0, 1.2]], [[0.9, 1.2], [0.9, -1.0]], [[0.9, -1.0], [2.3, -1.0]], [[2.3, -1.0], [2.3, 1.2]], [[2.3, -1.0], [3.2, -1.0]]];

  let S = null, TH = null, sw = null, swp = null, an = -1, view = "ph", mode = "load", ndone = 0;
  const ac = () => P.src === "ac", w0 = () => ac() ? TAU * 50 : 0;
  // Y-матриц (3 зангилаа), load — ачааллын Z (эсвэл null), zero — эх үүсвэрүүдийг тэглэх
  function ymat(w, load) {
    const y = [cinv(cx(R1)), cinv(cx(R2)), cinv(cx(+P.R3)), cinv(cx(R4, w * +P.L4 / 1000)), cinv(cx(R5))], y6 = cx(0, w * +P.C6 * 1e-6);
    const Y = [[cadd(cadd(y[0], y[1]), y[2]), csc(y[2], -1), cx()], [csc(y[2], -1), cadd(cadd(y[2], y[3]), y[4]), csc(y[4], -1)], [cx(), csc(y[4], -1), cadd(y[4], y6)]];
    if (load) Y[2][2] = cadd(Y[2][2], cinv(load)); return { Y, y };
  }
  const zl = () => cx(+P.RL, ac() ? +P.XL : 0);
  function thev(w) { const { Y } = ymat(w, null), I = [cx(+P.Vs / R1), cx(+P.Is), cx()], Voc = csolve(Y, I)[2], Zth = csolve(Y, [cx(), cx(), cx(1)])[2]; return { Voc, Zth, Isc: cdiv(Voc, Zth) }; }
  function compute() {
    const w = w0(), m = ymat(w, mode === "open" ? null : mode === "short" ? cx(1e-6) : zl()), I = [cx(+P.Vs / R1), cx(+P.Is), cx()], V = csolve(m.Y, I);
    const br = [csc(csub(cx(+P.Vs), V[0]), 1 / R1), cmul(V[0], m.y[1]), cmul(csub(V[0], V[1]), m.y[2]), cmul(V[1], m.y[3]), cx(+P.Is), cmul(csub(V[1], V[2]), m.y[4]), cmul(V[2], cx(0, w * +P.C6 * 1e-6))];
    const IL = mode === "open" ? cx() : mode === "short" ? csc(V[2], 1e6) : cdiv(V[2], zl()); br.push(IL);
    const kcl = cabs(csub(cadd(br[2], br[4]), cadd(br[3], br[5]))), SL = cmul(V[2], cconj(IL)), Ss = cadd(cmul(cx(+P.Vs), cconj(br[0])), cmul(V[1], cconj(cx(+P.Is))));
    S = { V, I, Y: m.Y, br, IL, SL, Ss, kcl, w }; TH = thev(w); draw();
  }
  function setFlow() {
    if (!S) return; const mx = Math.max(0.05, ...S.br.map(cabs));
    fl.set(S.br.map((I, k) => { const a = cabs(I), sgn = (ac() ? Math.sign(Math.cos(carg(I))) : Math.sign(I.re)) || 1, p = BR[k].map(([u, v]) => W(u, v, BY + 0.05)); return { p: sgn > 0 ? p : p.slice().reverse(), w: a / mx + 0.02, v: 0.4 + 1.6 * a / mx, c: k === 4 ? cIs : k === 7 ? cL : cI }; }));
  }
  const cs = (z, d = 3) => ac() ? `${nf(z.re, d)}${z.im < 0 ? "−" : "+"}j${nf(Math.abs(z.im), d)}` : nf(z.re, d);
  function draw() {
    drawBoard(S.V); setFlow(); S.V.forEach((v, i) => setL(lbl[i], `U${i + 1} = ${nf(cabs(v), 2)} В${ac() ? ` ∠${nf(carg(v) / D2R, 1)}°` : ""}`));
    const Uab = mode === "open" ? TH.Voc : S.V[2];
    dmm.scr.set([mode === "short" ? `${nf(cabs(TH.Isc), 3)} A` : `${nf(cabs(Uab), 3)} V`, ac() ? "AC rms" : "DC"]);
    dec.scr.set([mode === "open" ? "САЛГАСАН" : mode === "short" ? "БОГИНО" : `${nf(+P.RL, 1)}${ac() ? (+P.XL < 0 ? "−" : "+") + "j" + nf(Math.abs(+P.XL), 1) : ""} Ом`]);
    wl.scr.set((c, Wd, Hd) => {
      txt(c, `ЗАНГИЛААНЫ АРГА: Y·U = I   (${ac() ? "ω = 314 рад/с, Сименс" : "DC, Сименс"})`, 24, 30, { f: F(24, 800), c: "#93c5fd" });
      for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) txt(c, cs(S.Y[i][j]), 40 + j * 190, 80 + i * 40, { f: F(19, 700), c: i === j ? "#fde68a" : "#e2e8f0", mw: 180 });
        txt(c, `U${i + 1} = ${cs(S.V[i], 2)} В`, 630, 80 + i * 40, { f: F(19, 800), c: "#86efac", mw: 250 }); txt(c, `I${i + 1} = ${cs(S.I[i], 2)} А`, 890, 80 + i * 40, { f: F(19, 700), c: "#c4b5fd", mw: 130 }); }
      txt(c, `Кирхгоф-1, 2-р зангилаа: |I₃ + I_s − I₄ − I₅| = ${S.kcl.toExponential(1)} А`, 24, 215, { f: F(18, 700), c: S.kcl < 1e-6 ? "#86efac" : "#fca5a5", mw: 980 });
      kv(c, [["Тевенин U_th (U_oc)", `${nf(cabs(TH.Voc), 3)} В${ac() ? ` ∠${nf(carg(TH.Voc) / D2R, 1)}°` : ""}`, "#fde68a"], ["Z_th", `${cs(TH.Zth, 2)} Ом`, "#fde68a"], ["Нортон I_N = I_sc", `${nf(cabs(TH.Isc), 3)} А`], ["P_max = |U_th|²/(4R_th)", `${nf(cabs(TH.Voc) ** 2 / (4 * Math.max(1e-6, TH.Zth.re)), 2)} Вт`, "#86efac"]], 24, 262, 470, 36, 19);
      kv(c, [["Ачаалал Z_L", mode === "load" ? `${cs(zl(), 1)} Ом` : mode === "open" ? "салгасан" : "богино"], ["P_L / Q_L", `${nf(S.SL.re, 2)} Вт / ${nf(S.SL.im, 2)} вар`, "#86efac"], ["S_L, cos φ", `${nf(cabs(S.SL), 2)} ВА, ${nf(cabs(S.SL) > 1e-9 ? S.SL.re / cabs(S.SL) : 1, 3)}`], ["η = P_L / P_эх", `${nf(S.Ss.re > 1e-9 ? 100 * S.SL.re / S.Ss.re : 0, 1)} %`]], 530, 262, 470, 36, 19);
    });
    drawOsc();
  }
  function drawOsc() {
    osc.scr.set((c, Wd, Hd) => {
      if (view === "tr" && sw) {
        const n = an < 0 ? sw.u.length : Math.max(2, Math.floor(an * sw.u.length)), ymax = Math.max(1e-6, ...sw.u) * 1.1, m = ax(c, 70, 40, Wd - 100, Hd - 100, [0, sw.t1 * 1000], [0, ymax], { xl: "t, мс", yl: sw.rl ? "i, А" : "u_C, В" });
        const pts = []; for (let k = 0; k < n; k += 4) pts.push([sw.t[k] * 1000, sw.u[k]]); pl(c, m, pts, "#22d3ee", 3); pl(c, m, [[0, sw.fin], [sw.t1 * 1000, sw.fin]], "#f59e0b", 2, [8, 6]);
        txt(c, sw.rl ? `RL: τ = ${nf(sw.tau * 1000, 2)} мс` : `ζ = ${nf(sw.z, 3)}  ${sw.z < 1 ? "сааралттай хэлбэлзэл" : sw.z < 1.0001 ? "критик" : "апериод"}`, 80, 22, { f: F(20, 800), c: "#fde68a" }); return;
      }
      if (!S) return; const ph = [["U₁", S.V[0], "#22d3ee"], ["U₂", S.V[1], "#a3e635"], ["U₃", S.V[2], "#f472b6"], ["U_s", cx(+P.Vs), "#e2e8f0"]], mx = Math.max(1e-6, ...ph.map((p) => cabs(p[1]))), cxp = Wd * 0.36, cyp = Hd * 0.55, rad = Hd * 0.4;
      c.strokeStyle = "#1e3a2f"; c.lineWidth = 1; c.beginPath(); c.arc(cxp, cyp, rad, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(cxp - rad, cyp); c.lineTo(cxp + rad, cyp); c.moveTo(cxp, cyp - rad); c.lineTo(cxp, cyp + rad); c.stroke();
      ph.forEach(([n, v, col], k) => { const x = cxp + v.re / mx * rad, y = cyp - v.im / mx * rad; c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.moveTo(cxp, cyp); c.lineTo(x, y); c.stroke(); txt(c, n, x + 6, y - 10 - k * 4, { f: F(20, 800), c: col }); });
      const s = S.SL, sm = Math.max(1e-6, cabs(s)), bx = Wd * 0.72, by = Hd * 0.8, k = Hd * 0.5 / sm;
      c.strokeStyle = "#f59e0b"; c.lineWidth = 4; c.beginPath(); c.moveTo(bx - 70, by); c.lineTo(bx - 70 + s.re * k, by); c.lineTo(bx - 70 + s.re * k, by - s.im * k); c.closePath(); c.stroke();
      txt(c, "Чадлын гурвалжин (ачаалал)", Wd * 0.56, 26, { f: F(18, 800), c: "#fde68a" }); txt(c, `P ${nf(s.re, 1)} Вт`, bx - 70, by + 22, { f: F(17, 700), c: "#f8fafc" }); txt(c, `Q ${nf(s.im, 1)} вар`, Wd * 0.56, 60, { f: F(17, 700), c: "#f8fafc" });
    });
  }
  // RK4: L·di/dt = U − R·i − u_C, C·du_C/dt = i
  function transient() {
    const th = thev(0), U = cabs(th.Voc), R = Math.max(0.05, th.Zth.re), Lh = +P.Lt / 1000, C = +P.Ct * 1e-6, rl = P.tr === "rl";
    const wn = 1 / Math.sqrt(Lh * C), z = R / 2 * Math.sqrt(C / Lh), sg = R / (2 * Lh), tau = Lh / R;
    const slow = rl ? 1 / tau : z < 1 ? sg : sg - Math.sqrt(Math.max(0, sg * sg - wn * wn)), t1 = clamp(rl ? 6 * tau : Math.max(6 / Math.max(slow, 1e-6), z < 1 ? 3 * TAU / (wn * Math.sqrt(1 - z * z)) : 0), 1e-4, 60);
    const N = 1600, sub = 12, h = t1 / (N * sub), t = new Float32Array(N + 1), u = new Float32Array(N + 1); let i = 0, q = 0;
    const f = (ii, qq) => [(U - R * ii - (rl ? 0 : qq)) / Lh, rl ? 0 : ii / C];
    for (let k = 0; k <= N; k++) { t[k] = k * h * sub; u[k] = rl ? i : q; if (k === N) break; for (let s = 0; s < sub; s++) { const a = f(i, q), b = f(i + h / 2 * a[0], q + h / 2 * a[1]), c = f(i + h / 2 * b[0], q + h / 2 * b[1]), d = f(i + h * c[0], q + h * c[1]); i += h / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0]); q += h / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1]); } }
    const fv = rl ? U / R : U; let mx = 0, tp = 0, ts = 0, t63 = 0; for (let k = 0; k <= N; k++) { if (u[k] > mx) { mx = u[k]; tp = t[k]; } if (Math.abs(u[k] - fv) > 0.02 * fv) ts = t[k]; if (!t63 && u[k] >= 0.632 * fv) t63 = t[k]; }
    sw = { t, u, t1, fin: fv, rl, z, wn, tau, R, U, os: fv > 0 ? Math.max(0, (mx - fv) / fv * 100) : 0, osT: !rl && z < 1 ? 100 * Math.exp(-Math.PI * z / Math.sqrt(1 - z * z)) : 0, tp, ts, t63 };
  }
  function chartTr() { view = "tr"; X.bars(null); X.chartCfg({ x: "t, мс", y: sw.rl ? "i, А" : "u_C, В", type: "line", series: [{ n: sw.rl ? "i(t)" : "u_C(t)", c: "#0891b2" }], lines: [{ y: sw.fin, n: "Тогтсон утга", c: "#f59e0b" }], xr: null, yr: null, logy: false }); const pts = []; for (let k = 0; k < sw.u.length; k += 8) pts.push([+(sw.t[k] * 1000).toFixed(3), +sw.u[k].toFixed(4)]); X.plotSet(0, pts); }
  function sweep() {
    const w = w0(), th = thev(w), Rt = Math.max(0.05, th.Zth.re), Xc = ac() ? -th.Zth.im : 0, pts = [], ef = []; let best = [0, 0];
    for (let k = 0; k <= 80; k++) { const RL = Rt * Math.pow(10, -1 + 2 * k / 80), I = cdiv(th.Voc, cadd(th.Zth, cx(RL, Xc))), p = cabs(I) ** 2 * RL; pts.push([+(RL / Rt).toFixed(4), +p.toFixed(4)]); ef.push([+(RL / Rt).toFixed(4), +(100 * RL / (RL + Rt)).toFixed(2)]); if (p > best[1]) best = [RL, p]; }
    swp = { Rt, Xc, best, pmax: cabs(th.Voc) ** 2 / (4 * Rt) }; view = "ph";
    X.bars(null); X.chartCfg({ x: "R_L / R_th", y: "P_L, Вт · η, %", type: "line", series: [{ n: "P_L", c: "#dc2626" }, { n: "η (Тевенины загвараар), %", c: "#16a34a" }], lines: [{ x: 1, n: "R_L = R_th", c: "#f59e0b" }], xr: [0.1, 10], yr: null, logy: false }); X.plotSet(0, pts); X.plotSet(1, ef);
  }
  const zstr = () => ac() ? `${nf(+P.RL, 1)}${+P.XL < 0 ? "−" : "+"}j${nf(Math.abs(+P.XL), 1)}` : nf(+P.RL, 1);
  function rec(tag) { X.row([tag, ac() ? "AC" : "DC", +nf(cabs(S.V[0]), 3), +nf(cabs(S.V[1]), 3), +nf(cabs(S.V[2]), 3), +nf(cabs(TH.Voc), 3), +nf(cabs(TH.Isc), 3), cs(TH.Zth, 2), zstr(), +nf(S.SL.re, 3), "—"]); }
  function leads() { leadA.visible = leadB.visible = mode !== "open"; }

  return {
    title: "Хэлхээний загварчлал: зангилааны хүчдэлийн арга, Тевенин/Нортоны эквивалент, хамгийн их чадал, RL/RLC шилжилт",
    goal: "Сургалтын самбар дээрх 3 зангилаат хэлхээнд <b>зангилааны хүчдэлийн аргаар</b> (комплекс Y-матриц) U₁…U₃-ыг бодож мультиметрээр шалгах; a–b терминалаас харсан <b>Тевенин/Нортоны эквивалентыг</b> U_oc, I_sc хэмжилтээр тодорхойлох; R_L шүүрдэж <b>хамгийн их чадал дамжуулах</b> нөхцөлийг (DC: R_L = R_th, AC: Z_L = Z_th*) батлах; Тевенины эквивалентад L–C залгаж <b>шилжилтийн процессын</b> сааралтыг (ζ) судлах.",
    kit: ["Хэлхээний сургалтын стенд: R₁…R₅, L₄, C₆, U_s, I_s", "Ачааллын декад хайрцаг R_L + jX_L", "Дижитал мультиметр (True RMS)", "Хоёр сувагт осциллограф (шилжилт, фазор)", "Зангилааны тэгшитгэлийн дэлгэц"],
    theory: "<p><b>Зангилааны арга:</b> Y·U = I, Y<sub>ii</sub> = Σ y (i-д холбогдсон), Y<sub>ij</sub> = −y<sub>ij</sub>; хүчдэлийн эх үүсвэрийг Нортон болгоно: I = U<sub>s</sub>/R₁. Комплекс системийг [Re −Im; Im Re] бодит 2n системээр, хэсэгчилсэн тулгууртай Гауссын аргаар бодно. Z<sub>L</sub> = jωL, Z<sub>C</sub> = 1/(jωC).</p>" +
      "<p><b>Тевенин:</b> U<sub>th</sub> = U<sub>oc</sub>; Z<sub>th</sub> — эх үүсвэрүүдийг тэглээд a зангилаанд 1 А шахахад үүсэх хүчдэл; I<sub>N</sub> = I<sub>sc</sub> = U<sub>oc</sub>/Z<sub>th</sub>. <b>Хамгийн их чадал:</b> P<sub>L</sub> = |U<sub>th</sub>|²R<sub>L</sub>/|Z<sub>th</sub> + Z<sub>L</sub>|²; DC: R<sub>L</sub> = R<sub>th</sub>, AC: Z<sub>L</sub> = Z<sub>th</sub>* → P<sub>max</sub> = |U<sub>th</sub>|²/(4R<sub>th</sub>), энэ үед Тевенины загварын η = 50 %.</p>" +
      "<p><b>Шилжилт:</b> L·di/dt + R·i + u<sub>C</sub> = U, ω<sub>n</sub> = 1/√(LC), ζ = (R/2)·√(C/L); ζ &lt; 1 — сааралттай хэлбэлзэл, хэт хазайлт M<sub>p</sub> = e<sup>−πζ/√(1−ζ²)</sup>; ζ ≥ 1 — апериод. RL: i = (U/R)(1 − e<sup>−t/τ</sup>), τ = L/R. Тоон интеграл — RK4.</p>",
    safety: "Сургалтын стенд 48 В хүртэлх хамгаалалтын бага хүчдэлтэй (SELV). Хэлхээг өөрчлөхөөс өмнө эх үүсвэрийг салга; электролит конденсаторыг туйлшралтай залгаж, салгасны дараа цэнэгийг гадагшлуул; индукцтай хэлхээг гэнэт таслахад үүсэх хэт хүчдэлээс (L·di/dt) болгоомжил; мультиметрийн гүйдлийн оролтоор хүчдэл бүү хэмж.",
    steps: ["Зангилааны Y-матриц бүрдүүлж U₁…U₃-ыг бод, Кирхгофын 1-р хуулиар шалга", "Ачааллыг салгаж U_oc, богино залгаж I_sc хэмжин Z_th = U_oc/I_sc тодорхойл", "R_L-ийг шүүрдэж P_L(R_L) муруйгаас хамгийн их чадлыг ол", "AC горимд Z_L = Z_th* тааруулж P_max-тай харьцуул", "RLC шилжилт: ζ < 1 (сааралттай хэлбэлзэл)-ийг бүртгэ", "ζ ≥ 1 ба RL (τ = L/R) тохиолдлыг бүртгэж харьцуул"],
    params: [
      { k: "src", n: "Эх үүсвэр", opts: [["dc", "Тогтмол гүйдэл (DC)"], ["ac", "Хувьсах 50 Гц (фазор)"]], v: "dc" },
      { k: "Vs", n: "U_s", u: "В", min: 5, max: 48, step: 0.5, v: 24 },
      { k: "Is", n: "I_s", u: "А", min: 0, max: 3, step: 0.1, v: 0.5 },
      { k: "R3", n: "R₃", u: "Ом", min: 2, max: 50, step: 0.5, v: 10 },
      { k: "L4", n: "L₄", u: "мГн", min: 0, max: 200, step: 1, v: 40 },
      { k: "C6", n: "C₆", u: "мкФ", min: 0, max: 500, step: 5, v: 100 },
      { k: "RL", n: "R_L", u: "Ом", min: 0.5, max: 100, step: 0.5, v: 10 },
      { k: "XL", n: "X_L (зөвхөн AC)", u: "Ом", min: -50, max: 50, step: 0.5, v: 0 },
      { k: "tr", n: "Шилжилтийн хэлхээ", opts: [["rlc", "RLC цуваа (u_C)"], ["rl", "RL (i)"]], v: "rlc" },
      { k: "Lt", n: "L (шилжилт)", u: "мГн", min: 1, max: 500, step: 1, v: 50 },
      { k: "Ct", n: "C (шилжилт)", u: "мкФ", min: 10, max: 2000, step: 10, v: 220 },
    ],
    actions: [{ k: "solve", n: "Зангилааны аргаар бодох", pri: true, icon: "check" }, { k: "thev", n: "U_oc ба I_sc хэмжих (Тевенин)", icon: "search" }, { k: "sweep", n: "R_L шүүрдэх (P_max)", icon: "timer" }, { k: "match", n: "Z_L = Z_th* тааруулах", icon: "zap" }, { k: "sw", n: "Түлхүүр залгах (шилжилт)", icon: "bolt" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "R_L / R_th", y: "P_L, Вт", type: "line", series: [{ n: "P_L" }] },
    cols: ["Хэмжилт", "Төрөл", "|U₁|, В", "|U₂|, В", "|U₃|, В", "U_oc, В", "I_sc, А", "Z_th, Ом", "Z_L, Ом", "P_L, Вт", "ζ / τ"],
    view: { pos: [0.9, 7.8, 11.8], target: [0.4, 1.1, -0.5] },
    reset() { mode = "load"; sw = null; swp = null; an = -1; view = "ph"; ndone = 0; leads(); compute(); sweep(); X.result(null); },
    onParam(k) { if (k === "tr" || k === "Lt" || k === "Ct") { if (sw) { transient(); chartTr(); drawOsc(); } return; } compute(); if (view !== "tr") sweep(); },
    onAction(k) {
      if (k === "solve") { mode = "load"; leads(); compute(); rec("Зангилааны арга"); X.step(0); X.result(`<b>Y·U = I:</b> U₁ = ${nf(cabs(S.V[0]), 3)} В, U₂ = ${nf(cabs(S.V[1]), 3)} В, U₃ = U_ab = ${nf(cabs(S.V[2]), 3)} В. 2-р зангилааны Кирхгофын үлдэгдэл ${S.kcl.toExponential(1)} А ≈ 0 — шийд зөв. Мультиметр U_ab-г ${nf(cabs(S.V[2]), 3)} В заана.`); }
      else if (k === "thev") { mode = "open"; leads(); compute(); const uoc = cabs(TH.Voc); mode = "short"; compute(); const isc = cabs(TH.Isc); mode = "load"; leads(); compute(); rec("Тевенин (U_oc, I_sc)"); X.step(1);
        X.result(`<b>Тевенин/Нортон:</b> U_oc = ${nf(uoc, 3)} В, I_sc = ${nf(isc, 3)} А → |Z_th| = U_oc/I_sc = ${nf(uoc / Math.max(1e-9, isc), 3)} Ом (тооцоогоор Z_th = ${cs(TH.Zth, 3)} Ом). Нортон: I_N = ${nf(isc, 3)} А ∥ Y_N = 1/Z_th.`); }
      else if (k === "sweep") { sweep(); X.step(2); X.result(`<b>R_L шүүрдэлт:</b> оргил P_L = ${nf(swp.best[1], 3)} Вт нь R_L ≈ ${nf(swp.best[0], 2)} Ом (R_th = ${nf(swp.Rt, 2)} Ом)${ac() ? `, X_L = −X_th = ${nf(swp.Xc, 2)} Ом үед` : ""}; онол P_max = U_th²/(4R_th) = ${nf(swp.pmax, 3)} Вт. Энэ үед η = 50 % — дамжуулах сүлжээнд харин η-г өндөр барихын тулд R_L ≫ R_th байлгадаг.`); }
      else if (k === "match") { const th = TH; X.setParam("RL", clamp(Math.round(th.Zth.re * 2) / 2, 0.5, 100)); if (ac()) X.setParam("XL", clamp(Math.round(-th.Zth.im * 2) / 2, -50, 50)); mode = "load"; leads(); compute(); rec(ac() ? "Z_L = Z_th*" : "R_L = R_th"); if (ac()) X.step(3);
        X.result(`<b>Тааруулалт:</b> Z_L = ${zstr()} Ом → P_L = ${nf(S.SL.re, 3)} Вт (P_max = ${nf(cabs(TH.Voc) ** 2 / (4 * Math.max(1e-6, TH.Zth.re)), 3)} Вт; самбарын 0.5 Ом алхмаар бөөрөнхийлсөн).${ac() ? "" : " AC горимд комплекс хосмог тааруулалтыг туршина уу."}`); }
      else if (k === "sw") { transient(); an = 0; chartTr(); drawOsc(); X.act("sw", { n: "Шилжилт явагдаж байна…", disabled: true });
        X.row([`Шилжилт ${sw.rl ? "RL" : "RLC"}`, "DC", "—", "—", "—", +nf(sw.U, 3), "—", nf(sw.R, 2), sw.rl ? `L ${+P.Lt} мГн` : `L ${+P.Lt} мГн, C ${+P.Ct} мкФ`, "—", sw.rl ? `τ ${nf(sw.tau * 1000, 2)} мс` : `ζ ${nf(sw.z, 3)}`]);
        if (sw.rl || sw.z >= 1) { ndone |= 2; } else ndone |= 1; X.step(ndone & 1 ? 4 : 5); if ((ndone & 3) === 3) X.step(5);
        X.result(sw.rl ? `<b>RL:</b> τ = L/R = ${nf(sw.tau * 1000, 2)} мс, хэмжсэн 63.2 %-ийн хугацаа ${nf(sw.t63 * 1000, 2)} мс; I_∞ = U_th/R_th = ${nf(sw.fin, 3)} А.` :
          `<b>RLC (R = R_th = ${nf(sw.R, 2)} Ом):</b> ω_n = ${nf(sw.wn, 1)} рад/с, ζ = ${nf(sw.z, 3)} — ${sw.z < 1 ? `хэт хазайлт ${nf(sw.os, 1)} % (онол ${nf(sw.osT, 1)} %), оргилын хугацаа ${nf(sw.tp * 1000, 2)} мс` : "апериод, хэт хазайлтгүй"}; 2 %-ийн тогтох хугацаа ${nf(sw.ts * 1000, 1)} мс.`); }
      else if (k === "rec") { rec(mode === "load" ? "Ачаалалтай" : "—"); X.result(`<b>Бүртгэв:</b> Z_L = ${zstr()} Ом, P_L = ${nf(S.SL.re, 3)} Вт, Q_L = ${nf(S.SL.im, 3)} вар.`); }
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); fl.tick(dt); if (an >= 0) { an += dt / 2.2; if (an >= 1) { an = -1; X.act("sw", { n: "Түлхүүр залгах (шилжилт)", disabled: false }); } drawOsc(); } },
    read() { if (!S) return []; return [["U₁", nf(cabs(S.V[0]), 3), "В"], ["U₂", nf(cabs(S.V[1]), 3), "В"], ["U_ab", nf(cabs(mode === "open" ? TH.Voc : S.V[2]), 3), "В"], ["U_th", nf(cabs(TH.Voc), 3), "В"], ["Z_th", cs(TH.Zth, 2), "Ом"], ["P_L", nf(S.SL.re, 3), "Вт"], ["Шилжилт ζ", sw && !sw.rl ? nf(sw.z, 3) : "—"]]; },
    busy: () => an >= 0,
    snap: () => ({ mode, sw: !!sw }),
    load(s) { if (!s) return; mode = lkey(s.mode, ["load", "open", "short"], "load"); leads(); compute(); if (s.sw && !sw) { transient(); chartTr(); drawOsc(); } },
    dispose() {},
  };
};

/* ======================= mach — трансформаторын зэрэгцээ ажиллагаа ба хөдөлгүүрийн асаалт ======================= */
M.mach = (X) => {
  const P = X.p, SB = 1000, IB = SB / (SQ3 * 0.4), SN = 299, IN = SN / (SQ3 * 0.4), TN = 0.85, SNOM = 0.0105, VGS = { Dyn11: 0, Yyn0: 30, Dyn5: 180 };
  const MN = { dol: "Шууд (DOL)", yd: "Од–гурвалжин (Y–Δ)", soft: "Зөөлөн эхлүүлэгч", vfd: "Давтамж хувиргагч (VFD)" };
  ground(X, 16.2, 7.2, "#cfd4d8");
  // трансформаторууд, 0.4 кВ-ын гол самбар (MDB), шины суваг, хөдөлгүүр + насос
  const tg = gXfmr(X, 1.05), tm = [own(X, "#ffffff", { vc: true, m: 0.3, r: 0.5 }), own(X, "#ffffff", { vc: true, m: 0.3, r: 0.5 })];
  const TR = [[-6.0, -1.5], [-6.0, 1.5]].map(([x, z], i) => { const m = new T.Mesh(tg, tm[i]); m.castShadow = true; m.rotation.y = Math.PI / 2; X.add(m, x, 0.05, z, Math.PI / 2); X.tag(m, `T${i + 1}: 10/0.4 кВ тосон трансформатор`); return m; });
  tm.forEach((m) => { m.emissive = X.col("#ef4444"); m.emissiveIntensity = 0; });
  const cab = imesh(X, gCab(X, 0.8, 2.1, 0.6), own(X, "#ffffff", { vc: true, r: 0.5 }), 5); for (let i = 0; i < 5; i++) put(cab, i, -3.2, 0.05, -1.7 + i * 0.85, 1, 1, 1, Math.PI / 2); X.tag(cab, "0.4 кВ-ын гол хуваарилах самбар (MDB): ACB-T1, ACB-T2, секц, тэжээгч");
  const cu = own(X, "#b87333", { m: 0.8, r: 0.3 });
  for (const z of [-1.5, 1.5]) { X.add(new T.Mesh(new T.BoxGeometry(2.4, 0.12, 0.3), cu), -4.55, 2.15, z); }
  X.add(new T.Mesh(new T.BoxGeometry(0.3, 0.12, 4.2), cu), -3.2, 2.32, 0);
  const st = X.add(new T.Mesh(gCab(X, 0.9, 2.0, 0.6, "#94a3b8"), own(X, "#ffffff", { vc: true, r: 0.5 })), -1.2, 0.05, 2.5); X.tag(st, "Асаагчийн шүүгээ: контактор KM1–KM3 (Y–Δ), тиристорын зөөлөн эхлүүлэгч, VFD");
  const mot = new T.Group(); X.add(mot, 2.6, 0.05, 0.6);
  { const body = X.cyl(0.55, 0.55, 1.6, "#1d4ed8", { m: 0.3, r: 0.45 }); body.rotation.z = Math.PI / 2; body.position.set(0.8, 0.75, 0); mot.add(body);
    const fins = imesh(X, new T.TorusGeometry(0.57, 0.025, 4, 28), own(X, "#1e40af", { m: 0.3 }), 10, mot); for (let i = 0; i < 10; i++) { _e.set(0, Math.PI / 2, 0); _q.setFromEuler(_e); _m4.compose(_v.set(0.1 + i * 0.15, 0.75, 0), _q, _s.set(1, 1, 1)); fins.setMatrixAt(i, _m4); }
    const mb = X.box(1.5, 0.2, 1.0, "#334155"); mb.position.x = 0.8; mot.add(mb); const tb = X.box(0.4, 0.3, 0.4, "#1e3a8a"); tb.position.set(0.8, 1.28, 0); mot.add(tb);
    const pump = X.cyl(0.62, 0.62, 0.45, "#b91c1c", { m: 0.3 }); pump.rotation.z = Math.PI / 2; pump.position.set(2.2, 0.75, 0); mot.add(pump); const pb = X.box(0.9, 0.2, 1.0, "#334155"); pb.position.set(2.0, 0, 0); mot.add(pb); }
  const shaft = new T.Group(); X.add(shaft, 4.0, 0.8, 0.6);
  { const sh = X.cyl(0.07, 0.07, 1.0, "#cbd5e1", { m: 0.8, r: 0.25 }); sh.rotation.z = Math.PI / 2; sh.position.x = 0.5; shaft.add(sh); for (let k = 0; k < 4; k++) { const b = X.box(0.05, 0.42, 0.1, "#f59e0b"); b.position.set(0.5, 0, 0); b.rotation.x = k * Math.PI / 4; b.geometry.translate(0, -0.21, 0); shaft.add(b); } }
  X.tag(mot, "250 кВт, 0.4 кВ, 4 туйлт асинхрон хөдөлгүүр + төвөөс зугтах насос");
  X.add(X.tube([[-3.2, 0.1, 1.9], [-2.2, 0.08, 2.4], [-1.2, 0.08, 2.4]], 0.06, "#111827"));
  X.add(X.tube([[-1.2, 0.08, 2.1], [0.5, 0.08, 1.5], [3.4, 0.08, 0.6], [3.4, 1.3, 0.6]], 0.07, "#111827"));
  X.add(X.tube([[5.1, 0.8, 0.6], [5.8, 0.8, 0.6], [5.8, 0.8, -1.5], [6.6, 1.4, -2.2]], 0.16, "#64748b"));
  const wl = wall(X, 5.2, 2.5, 1.6, 2.7, -3.3, { leg: true }); X.tag(wl.scr.mesh, "HMI: шины хүчдэл, трансформаторын ачаалал, асаалтын тренд");
  const fl = flow(X, isLow() ? 140 : 260, 0.1), cF = X.col("#f59e0b"), cM = X.col("#22d3ee"), lb = [X.label("", [-6.0, 2.6, -1.5]), X.label("", [-6.0, 2.6, 1.5]), X.label("", [-3.2, 2.9, 0]), X.label("", [3.4, 2.0, 0.6])];
  const pth = [[[-5.0, 2.2, -1.5], [-3.3, 2.2, -1.5], [-3.2, 2.38, -0.2]], [[-5.0, 2.2, 1.5], [-3.3, 2.2, 1.5], [-3.2, 2.38, 0.2]], [[-3.2, 0.15, 1.9], [-1.2, 0.15, 2.4], [0.5, 0.15, 1.5], [3.4, 0.15, 0.6]]];

  let sim = null, ss = null, trip2 = false, hist = [], ang = 0, last = null;
  const H = () => +P.J * 0.04126;
  const TL = (w) => TN * (0.08 + 0.92 * w * w);
  function ymot(s) { s = clamp(s, 1e-4, 1.2); const R2 = 0.012 + 0.05 * s, Z2 = cx(R2 / s, 0.10 - 0.04 * s), Zm = cx(0, 3.0), Zp = cdiv(cmul(Zm, Z2), cadd(Zm, Z2)); return { Y: cinv(cadd(cx(0.015, 0.09), Zp)), k2: cdiv(Zm, cadd(Zm, Z2)), R2, s }; }
  const torque = (m, u) => { const i2 = cabs(m.Y) * u * cabs(m.k2); return i2 * i2 * m.R2 / m.s; };
  const zt = (uk, S) => csc(cx(0.15, 0.99), uk / 100 * SB / S);
  // HV (H) ба LV (B) зангилаа: үл ялгах харьцаа k = (1 + tap)∠−θ; Yl — шины ачааллын адмиттанс (системийн p.u.)
  function net(Yl) {
    const y1 = cinv(zt(+P.uk1, +P.S1)), y2 = trip2 ? cx() : cinv(zt(+P.uk2, +P.S2)), Sk = +P.Ssc * 1000, yg = cinv(cx(0.1 * SB / Sk, SB / Sk));
    const k1 = cx(1, 0), k2 = cpol(1 + +P.tap2 / 100, -(ok(VGS, P.vg2) ? VGS[P.vg2] : 0) * D2R), kk = (k) => k.re * k.re + k.im * k.im;
    const A = [[cadd(yg, cadd(csc(y1, kk(k1)), csc(y2, kk(k2)))), csc(cadd(cmul(cconj(k1), y1), cmul(cconj(k2), y2)), -1)], [csc(cadd(cmul(k1, y1), cmul(k2, y2)), -1), cadd(cadd(y1, y2), Yl)]];
    const [VH, VB] = csolve(A, [yg, cx()]), I1 = cmul(y1, csub(cmul(k1, VH), VB)), I2 = cmul(y2, csub(cmul(k2, VH), VB));
    return { VH, VB, I1, I2, S1: cabs(cmul(VB, cconj(I1))) * SB / +P.S1, S2: cabs(cmul(VB, cconj(I2))) * SB / +P.S2 };
  }
  const Yb = () => csc(cx(1, -0.484), +P.base / SB);
  function steady(run) {
    let n = net(Yb()), s = SNOM, Ym = cx();
    if (run) for (let it = 0; it < 4; it++) { const u = cabs(n.VB); let a = 1e-4, b = 0.25; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (torque(ymot(m), u) < TL(1 - m)) a = m; else b = m; } s = (a + b) / 2;
      Ym = P.meth === "vfd" ? csc(cx(1, -0.1), torque(ymot(s), u) * (1 - s) / 0.96 * SN / SB / (u * u)) : csc(ymot(s).Y, SN / SB); n = net(cadd(Yb(), Ym)); }
    return { ...n, s, run };
  }
  function share() {
    ss = steady(!!(last && last.ok)); const th1 = +P.S1 / +P.uk1, th2 = +P.S2 / +P.uk2, c0 = net(cx()), ic = cabs(c0.I1) * IB;
    const ld = ss.S1 * +P.S1 + ss.S2 * +P.S2;
    if (!trip2 && (ss.S2 > 1.5 || ss.S1 > 1.5)) { trip2 = true; X.note("T2-ийн хэт гүйдлийн хамгаалалт (51) ажиллаж ACB-T2 тасарлаа", true); ss = steady(!!(last && last.ok)); }
    return { th: [th1 / (th1 + th2), th2 / (th1 + th2)], ic, icp: ic / (+P.S1 / (SQ3 * 0.4)) * 100, ld };
  }
  function vis() {
    const n = sim ? sim.n : ss; if (!n) return; const l1 = n.S1, l2 = trip2 ? 0 : n.S2;
    tm[0].emissiveIntensity = clamp((l1 - 0.8) * 1.2, 0, 0.8); tm[1].emissiveIntensity = trip2 ? 0.9 : clamp((l2 - 0.8) * 1.2, 0, 0.8);
    setL(lb[0], `T1 ${nf(l1 * 100, 0)} %`); setL(lb[1], trip2 ? "T2 ТАСАРСАН" : `T2 ${nf(l2 * 100, 0)} %`); setL(lb[2], `U_ш = ${nf(cabs(n.VB) * 400, 0)} В`);
    const im = sim ? sim.il : (ss && ss.run ? 1 : 0); setL(lb[3], sim ? `${nf(sim.w * 1500, 0)} эрг/мин · ${nf(im, 2)} I_n` : ss && ss.run ? "≈ 1485 эрг/мин" : "Зогссон");
    fl.set([{ p: pth[0], w: l1 + 0.05, v: 0.6 + l1 * 1.5, c: cF }, { p: pth[1], w: l2 + 0.02, v: 0.6 + l2 * 1.5, c: cF }, { p: pth[2], w: im > 0 ? 0.6 : 0, v: 0.5 + Math.min(3, im) * 0.6, c: cM }]);
  }
  function hmi() {
    const n = sim ? sim.n : ss; if (!n) return;
    wl.scr.set((c, Wd, Hd) => {
      txt(c, "0.4 кВ ШИН · HMI", 22, 28, { f: F(24, 800), c: "#93c5fd" }); txt(c, `${MN[P.meth] || ""}`, Wd - 22, 28, { f: F(20, 700), c: "#fde68a", a: "right" });
      const bars = [["T1", n.S1, "#22c55e"], ["T2", trip2 ? 0 : n.S2, trip2 ? "#ef4444" : "#22c55e"]];
      bars.forEach(([nm, v, col], k) => { const y = 70 + k * 56; txt(c, nm, 22, y + 16, { f: F(22, 800), c: "#e2e8f0" }); c.fillStyle = "#1e293b"; c.fillRect(70, y, 300, 32); c.fillStyle = v > 1 ? "#ef4444" : col; c.fillRect(70, y, 300 * clamp(v / 1.5, 0, 1), 32); c.strokeStyle = "#f59e0b"; c.beginPath(); c.moveTo(270, y - 4); c.lineTo(270, y + 36); c.stroke(); txt(c, `${nf(v * 100, 0)} %`, 380, y + 16, { f: F(20, 800), c: "#f8fafc" }); });
      kv(c, [["U_ш", `${nf(cabs(n.VB) * 400, 0)} В (${nf(cabs(n.VB) * 100, 1)} %)`, cabs(n.VB) < 0.9 ? "#fca5a5" : "#86efac"], ["Эргэлтийн гүйдэл (сул)", `${grp(cabs(net(cx()).I1) * IB)} А`], ["Хөдөлгүүр", sim ? `${nf(sim.il, 2)} I_n · ${nf(sim.te / TN, 2)} T_n` : ss && ss.run ? "ажиллаж байна" : "зогссон"]], 22, 210, 440, 36, 19);
      const x0 = 520, w = Wd - x0 - 24, h = Hd - 120, tmax = Math.max(5, hist.length ? hist[hist.length - 1][0] : 5), m = ax(c, x0, 60, w, h, [0, tmax], [0, 8], { xl: "t, с", yl: "I/I_n (шар) · U_ш, % (цэнхэр: 0–8 = 60–100 %)", nx: 4, ny: 4 });
      pl(c, m, hist.map((q) => [q[0], q[1]]), "#f59e0b", 3); pl(c, m, hist.map((q) => [q[0], clamp((q[2] - 60) / 5, 0, 8)]), "#38bdf8", 3); pl(c, m, [[0, (90 - 60) / 5], [tmax, (90 - 60) / 5]], "#ef4444", 1, [6, 6]);
    });
  }
  function start() {
    if (sim) return; hist = []; const n0 = net(Yb());
    sim = { t: 0, w: 0, ph: P.meth === "yd" ? "Y" : "R", tg: 0, a: 0.35, n: n0, il: 0, te: 0, imax: 0, umin: 1, i2t: 0, tacc: 0, g: 0, vb: cabs(n0.VB), done: false };
    X.chartCfg({ x: "t, с", y: "I/I_n, T/T_n, U_ш (p.u.)", type: "line", series: [{ n: "I/I_n", c: "#f59e0b" }, { n: "T_e/T_n", c: "#16a34a" }, { n: "U_ш, p.u.", c: "#0284c7" }], lines: [{ y: 0.9, n: "U = 0.9", c: "#ef4444" }], xr: null, yr: null, logy: false });
    X.act("start", { disabled: true }); X.note(`${MN[P.meth]} асаалт эхэллээ`);
  }
  function stepSim(h) {
    const S = sim, s = 1 - S.w, m = ymot(s), yd = cabs(m.Y), sc = SN / SB, met = P.meth; let Ym = cx(), u = 0, il = 0, te = 0;
    if (met === "vfd") {
      const wr = Math.min(1 - SNOM * TL(S.w) / TN, S.t / +P.tr), dw = (S.t < +P.tr ? 1 / +P.tr : 0) + 20 * (wr - S.w); te = clamp(TL(S.w) + 2 * H() * dw, 0, 1.5 * TN); S.w = clamp(S.w + h * (te - TL(S.w)) / (2 * H()), 0, 1);
      const p = te * S.w / 0.96 + 0.01; Ym = csc(cx(1, -0.1), p * sc / (S.vb * S.vb)); il = p / Math.max(0.3, S.vb) * Math.hypot(1, 0.1) + 0.0;
      const n = net(cadd(Yb(), Ym)); S.n = n; S.vb = cabs(n.VB);
    } else {
      let a = 1, yk = 1;
      if (met === "yd") { if (S.ph === "Y") { a = 1 / SQ3; yk = 1 / 3; if (S.w >= +P.ysw / 100) { S.ph = "G"; S.tg = 0.06; } } else if (S.ph === "G") { a = 0; yk = 0; S.tg -= h; if (S.tg <= 0) S.ph = "D"; } }
      if (met === "soft") { if (S.ph === "R") { a = Math.min(1, 0.35 + 0.65 * S.t / +P.tr, +P.ilim / Math.max(1e-6, S.vb * yd)); if (a >= 0.999 || S.w > 0.97) S.ph = "B"; } }
      Ym = csc(m.Y, sc * (met === "yd" ? yk : a)); const n = net(cadd(Yb(), Ym)); S.n = n; S.vb = cabs(n.VB);
      u = S.vb * a; te = torque(m, u); il = met === "yd" && S.ph !== "D" ? yd * u / SQ3 : yd * u;
      S.w = clamp(S.w + h * (te - TL(S.w)) / (2 * H()), 0, 0.9999);
    }
    S.t += h; S.il = il; S.te = te; S.imax = Math.max(S.imax, il); S.umin = Math.min(S.umin, S.vb); S.i2t += il * il * h;
    if (!S.tacc && S.w >= 0.95 * (1 - SNOM)) S.tacc = S.t;
  }
  function finish(okk) {
    const S = sim; sim = null; X.act("start", { disabled: false });
    last = { ok: okk, m: P.meth, imax: S.imax, du: (1 - S.umin / cabs(net(Yb()).VB)) * 100, du0: S.umin, tacc: S.tacc, i2t: S.i2t };
    const sh = share(); vis(); hmi();
    X.row([`Асаалт: ${MN[last.m]}`, +nf(ss.S1 * 100, 1), +nf(trip2 ? 0 : ss.S2 * 100, 1), grp(sh.ic), MN[last.m], +nf(S.imax, 2), +nf(last.du, 1), okk ? +nf(S.tacc, 2) : "—", +nf(S.i2t, 1), okk ? (S.umin < 0.85 ? "ΔU их" : "OK") : "Гацсан — хамгаалалт"]);
    X.step(3); const mset = new Set((X.rows || []).filter((r) => String(r[0]).startsWith("Асаалт")).map((r) => r[4])); if (mset.size >= 3) X.step(4); if (okk && S.umin >= 0.88 && last.m !== "dol") X.step(5);
    X.result(okk ? `<b>${MN[last.m]}:</b> I_max = ${nf(S.imax, 2)} I_n (${grp(S.imax * IN)} А), шины хүчдэлийн хамгийн бага утга ${nf(S.umin * 100, 1)} % (ΔU ≈ ${nf(last.du, 1)} %), хурдасгах хугацаа ${nf(S.tacc, 2)} с, ∫(I/I_n)²dt = ${nf(S.i2t, 1)} с (түгжигдсэн роторын тэсвэр ≈ 6²·15 = 540 с). ${S.umin < 0.85 ? "Шины хүчдэл 85 %-иас доош унаж бусад хэрэглэгчийн контактор тасрах, гэрэлтүүлэг анивчих эрсдэлтэй." : "Шины хүчдэлийн уналт зөвшөөрөгдөх хэмжээнд."}` :
      `<b>${MN[last.m]}:</b> 30 с-д нэрлэсэн хурдад хүрсэнгүй — хөдөлгүүрийн момент ачааллын моментоос бага (U² буурсан). Хэт ачааллын хамгаалалт (49/51LR) ажиллав. Эхлэх хүчдэл/гүйдлийн хязгаарыг нэмэгдүүл.`);
  }
  function rec(kind) {
    const sh = share(); vis(); hmi();
    X.row([kind, +nf(ss.S1 * 100, 1), +nf(trip2 ? 0 : ss.S2 * 100, 1), grp(sh.ic), ss.run ? "ажиллаж буй" : "зогссон", "—", "—", "—", "—", `онол: ${nf(sh.th[0] * 100, 0)}/${nf(sh.th[1] * 100, 0)} %`]);
    return sh;
  }

  return {
    title: "Машин ба трансформатор: хоёр трансформаторын зэрэгцээ ажиллагаа, асинхрон хөдөлгүүрийн асаалтын аргууд ба шины хүчдэлийн уналт",
    goal: "10/0.4 кВ-ын хоёр трансформаторыг <b>зэрэгцээ</b> ажиллуулж u<sub>k</sub>, хүчин чадал, салаалагч, холболтын бүлгийн зөрүүгээс хамаарах <b>ачааллын хуваарилалт ба эргэлтийн гүйдлийг</b> тооцох; тэдгээрээс тэжээгдэх 250 кВт насосны хөдөлгүүрийг <b>DOL, Y–Δ, зөөлөн эхлүүлэгч, VFD</b>-ээр асааж гүйдэл, шины хүчдэлийн уналт, хурдасгах хугацааг харьцуулах.",
    kit: ["2 × тосон трансформатор 10/0.4 кВ (630–1600 кВА)", "0.4 кВ MDB: ACB-T1, ACB-T2, секцийн таслуур", "Асаагч: Y–Δ контактор, тиристорын зөөлөн эхлүүлэгч, VFD", "250 кВт 4 туйлт хөдөлгүүр + төвөөс зугтах насос", "HMI тренд"],
    theory: "<p><b>Зэрэгцээ ажиллагаа:</b> нөхцөл — ижил хувиргалтын харьцаа, ижил холболтын бүлэг (IEC 60076-1), ойролцоо u<sub>k</sub> (±10 %), хүчин чадлын харьцаа ≤ 3:1. Ачааллын хуваарилалт S<sub>i</sub> = S·(S<sub>ri</sub>/u<sub>ki</sub>) / Σ(S<sub>rj</sub>/u<sub>kj</sub>) — u<sub>k</sub> бага нь эрт хэт ачаалагдана. Эргэлтийн гүйдэл I<sub>c</sub> = |E₁ − E₂∠θ| / |Z₁ + Z₂|; θ = 30° (Yyn0 ↔ Dyn11) үед |ΔE| = 2·sin15° ≈ 0.52 p.u. — ихэвчлэн нэрлэсэн гүйдлээс хэд дахин их. Загвар: HV/LV хоёр зангилааны комплекс тэгшитгэл, үл ялгах харьцаа k = (1 + Δn)∠−θ.</p>" +
      "<p><b>Хөдөлгүүр:</b> T-орлуулах схем, гүн ховилын R₂′(s) = 0.012 + 0.05s, X₂′(s) = 0.10 − 0.04s p.u.; T = |I₂′|²R₂′/s; 2H·dω/dt = T<sub>e</sub> − T<sub>L</sub>, насос T<sub>L</sub> = T<sub>n</sub>(0.08 + 0.92ω²), H = Jω<sub>m</sub>²/(2S<sub>n</sub>). Y–Δ: гүйдэл ба момент 1/3; зөөлөн эхлүүлэгч: U = α·U<sub>ш</sub>, I ≤ I<sub>лим</sub>; VFD: U/f тогтмол, оролтын чадал P = Tω/η. Шины хүчдэлийн уналтын зөвлөмж ≤ 10–15 % (сургалтын утга).</p>",
    safety: "Зэрэгцээ залгахын өмнө фазын дараалал, холболтын бүлэг, салаалагчийн байрлалыг заавал шалга (фазировка). Холболтын бүлэг зөрсөн трансформаторыг зэрэгцээ залгахыг хориглоно. Хөдөлгүүрийг асаахаас өмнө насосны хавхлага, эргэх хэсгийн хамгаалалт, газардуулгыг шалга; VFD-ийн DC холбоосын конденсатор унтраасны дараа хэдэн минут цэнэгтэй байна.",
    steps: ["Ижил u_k, хүчин чадалтай хоёр трансформаторын ачааллын хуваарилалтыг бүртгэ", "u_k, хүчин чадлын зөрүүтэй үед хуваарилалт ба хэт ачааллыг шалга", "Салаалагч / холболтын бүлгийн зөрүүгээс үүсэх эргэлтийн гүйдлийг хэмж", "Хөдөлгүүрийг шууд (DOL) асааж гүйдэл, хүчдэлийн уналт, хурдасгах хугацааг бүртгэ", "Y–Δ, зөөлөн эхлүүлэгч, VFD-ээр давтаж харьцуул", "Шины хүчдэлийн уналтыг 12 %-иас бага байлгах аргыг сонго"],
    params: [
      { k: "S1", n: "T1 хүчин чадал", opts: [["630", "630 кВА"], ["1000", "1000 кВА"], ["1600", "1600 кВА"]], v: "1000" },
      { k: "uk1", n: "T1 u_k", u: "%", min: 4, max: 8, step: 0.1, v: 6 },
      { k: "S2", n: "T2 хүчин чадал", opts: [["630", "630 кВА"], ["1000", "1000 кВА"], ["1600", "1600 кВА"]], v: "1000" },
      { k: "uk2", n: "T2 u_k", u: "%", min: 4, max: 8, step: 0.1, v: 6 },
      { k: "tap2", n: "T2 салаалагч Δn", u: "%", min: -5, max: 5, step: 2.5, v: 0 },
      { k: "vg2", n: "T2 холболтын бүлэг (T1 = Dyn11)", opts: [["Dyn11", "Dyn11"], ["Yyn0", "Yyn0 (30°)"], ["Dyn5", "Dyn5 (180°)"]], v: "Dyn11" },
      { k: "Ssc", n: "10 кВ сүлжээний S_бз", u: "МВА", min: 20, max: 500, step: 10, v: 150 },
      { k: "base", n: "Бусад ачаалал", u: "кВт", min: 0, max: 1200, step: 20, v: 600 },
      { k: "meth", n: "Асаах арга", opts: [["dol", "Шууд (DOL)"], ["yd", "Од–гурвалжин (Y–Δ)"], ["soft", "Зөөлөн эхлүүлэгч"], ["vfd", "Давтамж хувиргагч (VFD)"]], v: "dol" },
      { k: "J", n: "Инерц J (хөдөлгүүр + насос + ус)", u: "кг·м²", min: 4, max: 60, step: 1, v: 20 },
      { k: "ysw", n: "Y → Δ шилжих хурд", u: "%", min: 60, max: 98, step: 1, v: 90 },
      { k: "ilim", n: "Зөөлөн эхлүүлэгчийн гүйдлийн хязгаар", u: "× I_n", min: 2, max: 5, step: 0.1, v: 3.5 },
      { k: "tr", n: "Налуу (зөөлөн / VFD)", u: "с", min: 2, max: 30, step: 1, v: 10 },
    ],
    actions: [{ k: "share", n: "Ачааллын хуваарилалт хэмжих", pri: true, icon: "board" }, { k: "circ", n: "Эргэлтийн гүйдэл (сул ажиллагаа)", icon: "search" }, { k: "start", n: "Хөдөлгүүр асаах", icon: "play" }, { k: "stop", n: "Хөдөлгүүр зогсоох", icon: "stop" }, { k: "reset2", n: "ACB-T2 дахин залгах", icon: "reset" }],
    chart: { x: "t, с", y: "I/I_n, T/T_n, U_ш (p.u.)", type: "line", series: [{ n: "I/I_n" }, { n: "T_e/T_n" }, { n: "U_ш, p.u." }] },
    cols: ["Туршилт", "T1, %", "T2, %", "I_эргэлт, А", "Арга / төлөв", "I_max/I_n", "ΔU_max, %", "t_хурдасгах, с", "∫(I/I_n)²dt, с", "Дүгнэлт"],
    view: { pos: [0.3, 7.7, 12], target: [-0.6, 1.1, -0.4] },
    reset() { sim = null; trip2 = false; last = null; hist = []; ss = steady(false); vis(); hmi(); X.act("start", { disabled: false }); X.result(null); },
    onParam(k) { if (["S1", "S2", "uk1", "uk2", "tap2", "vg2"].includes(k)) trip2 = false; if (!sim) { ss = steady(!!(last && last.ok)); vis(); hmi(); } },
    onAction(k) {
      if (k === "share") { const sh = rec("Ачааллын хуваарилалт"); const eq = Math.abs(+P.uk1 - +P.uk2) < 0.05 && P.S1 === P.S2 && +P.tap2 === 0 && P.vg2 === "Dyn11"; X.step(eq ? 0 : 1);
        X.result(`<b>Хуваарилалт:</b> T1 ${nf(ss.S1 * 100, 1)} %, T2 ${trip2 ? "тасарсан" : nf(ss.S2 * 100, 1) + " %"} (өөрийн хүчин чадлаас). Онолын (S_r/u_k) хуваарилалт ${nf(sh.th[0] * 100, 0)} / ${nf(sh.th[1] * 100, 0)} % (нийт ачааллаас). ${ss.S1 > 1 || ss.S2 > 1 ? "Нэг трансформатор хэт ачаалагдсан — нийт даацыг бүрэн ашиглах боломжгүй." : ""}`); }
      else if (k === "circ") { const sh = rec("Эргэлтийн гүйдэл (ачаалалгүй)"); X.step(2);
        X.result(`<b>Эргэлтийн гүйдэл:</b> I_c = ${grp(sh.ic)} А = T1-ийн нэрлэсэн гүйдлийн ${nf(sh.icp, 0)} % (Δn = ${nf(+P.tap2, 1)} %, θ = ${ok(VGS, P.vg2) ? VGS[P.vg2] : 0}°). ${sh.icp > 100 ? "Холболтын бүлэг зөрсөн — зэрэгцээ ажиллуулах боломжгүй, хэт гүйдлийн хамгаалалт ажиллана." : sh.icp > 10 ? "Салаалагчийн зөрүү ачаалалгүй үед ч алдагдал, халалт нэмнэ." : "Бага — зэрэгцээ ажиллагаанд тохиромжтой."}`); }
      else if (k === "start") { if (ss && ss.run && !sim) { X.note("Хөдөлгүүр ажиллаж байна — эхлээд зогсоо"); return; } start(); }
      else if (k === "stop") { if (sim) { sim = null; X.act("start", { disabled: false }); } last = null; ss = steady(false); vis(); hmi(); X.note("Хөдөлгүүрийг зогсоолоо"); }
      else if (k === "reset2") { trip2 = false; ss = steady(!!(last && last.ok)); vis(); hmi(); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); fl.tick(dt);
      if (sim) { const S = sim; for (let k = 0; k < 15; k++) stepSim(dt / 15);
        if ((S.g += dt) > 0.1) { S.g = 0; hist.push([+S.t.toFixed(2), S.il, S.vb * 100]); X.plot(0, +S.t.toFixed(2), +S.il.toFixed(3)); X.plot(1, +S.t.toFixed(2), +(S.te / TN).toFixed(3)); X.plot(2, +S.t.toFixed(2), +S.vb.toFixed(4)); vis(); hmi(); }
        if (S.tacc && S.t > S.tacc + 1.0) finish(true); else if (S.t > 30) finish(false); }
      const w = sim ? sim.w : ss && ss.run ? 1 - SNOM : 0; ang += dt * w * 9; shaft.rotation.x = ang;
    },
    read() { const n = sim ? sim.n : ss; if (!n) return []; return [["U_ш", nf(cabs(n.VB) * 400, 0), "В"], ["T1 ачаалал", nf(n.S1 * 100, 1), "%"], ["T2 ачаалал", trip2 ? "тасарсан" : nf(n.S2 * 100, 1), "%"], ["Хөдөлгүүрийн гүйдэл", sim ? nf(sim.il * IN, 0) : "—", "А"], ["Хурд", sim ? nf(sim.w * 1500, 0) : ss && ss.run ? "1484" : "0", "эрг/мин"], ["Хугацаа", sim ? nf(sim.t, 1) : "—", "с"]]; },
    busy: () => !!sim,
    snap: () => ({ run: !!(last && last.ok), trip2 }),
    load(s) { if (!s || sim) return; trip2 = !!s.trip2; if (s.run && !(last && last.ok)) last = { ok: true, m: P.meth, imax: 0, du: 0, tacc: 0, i2t: 0 }; if (!s.run) last = null; ss = steady(!!(last && last.ok)); vis(); hmi(); },
    dispose() {},
  };
};

/* ======================= trans — 5 шинтэй дамжуулах систем: Ньютон–Рафсон, N−1 тасралтын шинжилгээ ба LODF, SVC/STATCOM-ийн байршил, хэмжээ, HVDC ↔ HVAC ======================= */
M.trans = (X) => {
  const P = X.p, ZB = 484, SB = 100, RK = 0.075, XK = 0.42, BK = 2.7e-6, PG2 = 1.8, Q2 = [-0.8, 1.0];
  const BN = ["1 · ТЦС (slack)", "2 · ЦС-2 (PV)", "3 · Хот (ачаалал)", "4 · Уурхай (ачаалал)", "5 · Говийн салхин парк"], BPOS = [[-6.4, -1.6], [-3.2, 2.0], [-1.6, -1.9], [2.4, 0.6], [6.6, -1.3]];
  // шугам: [i, j, км, I_дул А] — ACSR 400/51 (825 А) ба 300/39 (690 А)
  const LN = [[0, 1, 120, 825], [0, 2, 90, 825], [1, 2, 80, 690], [1, 3, 200, 690], [2, 3, 160, 825], [3, 4, 250, 690], [2, 4, 300, 690]];
  const RAT = LN.map((l) => SQ3 * 220 * l[3] / 1000 / SB), LNM = LN.map(([i, j]) => `${i + 1}–${j + 1}`), PDc = [0, 0, 2.5, 1.8, 0], QDc = [0, 0, 0.85, 0.6, 0];
  const CS = [0, 1, 2, 3, 4, 5, 6, 7], CNM = (k) => (k < 7 ? `Шугам ${LNM[k]}` : "G2 зогссон"), DPOS = { 2: [-0.5, -2.75], 3: [2.7, 1.75], 4: [6.95, 0.2] };
  // газрын зураг (тал хээр → говь), дэд станцууд, тулгуур, утас
  const [mcv, mc] = canvas(1024, 448), mtex = ctex(mcv); { const g = mc.createLinearGradient(0, 0, 1024, 0); g.addColorStop(0, "#a3b88a"); g.addColorStop(0.55, "#c2c08f"); g.addColorStop(1, "#dcc79a"); mc.fillStyle = g; mc.fillRect(0, 0, 1024, 448);
    const r = rng(7); for (let i = 0; i < 260; i++) { mc.fillStyle = `rgba(${90 + r() * 60 | 0},${100 + r() * 50 | 0},${60 + r() * 30 | 0},0.12)`; mc.beginPath(); mc.arc(r() * 1024, r() * 448, 6 + r() * 26, 0, TAU); mc.fill(); }
    mc.fillStyle = "rgba(100,116,139,0.45)"; mc.fillRect(380, 20, 140, 80); mtex.needsUpdate = true; }
  const gm = new T.Mesh(new T.PlaneGeometry(16, 7), new T.MeshStandardMaterial({ map: mtex, roughness: 0.95 })); gm.rotation.x = -Math.PI / 2; gm.position.y = 0.01; gm.receiveShadow = true; X.g.add(gm);
  const subG = kit(X, [[boxG(1.1, 0.04, 0.9), "#9ca3af"], [boxG(0.5, 0.4, 0.32, 0.15, 0.04, 0.1), "#6b7a89"], [bar([-0.45, 0.04, -0.35], [-0.45, 0.75, -0.35], 0.02), GALV], [bar([0.45, 0.04, -0.35], [0.45, 0.75, -0.35], 0.02), GALV], [bar([-0.45, 0.75, -0.35], [0.45, 0.75, -0.35], 0.02), GALV], [insG(0.28, 0.025, 3, -0.2, 0.04, 0.25), PORC], [insG(0.28, 0.025, 3, 0.0, 0.04, 0.25), PORC], [insG(0.28, 0.025, 3, 0.2, 0.04, 0.25), PORC]]);
  const subs = imesh(X, subG, own(X, "#ffffff", { vc: true, r: 0.6 }), 5); BPOS.forEach(([x, z], i) => put(subs, i, x, 0, z)); subs.instanceMatrix.needsUpdate = true;
  const ptr = ptrTrack(X); X.tag(subs, "Дэд станц (шин) — дарж хүчдэл, чадлыг харах", () => { const h = ptr.hit(subs); if (h && S) { const i = h.instanceId; X.note(`${BN[i]}: U = ${nf(S.V[i], 4)} p.u. (${nf(S.V[i] * 220, 1)} кВ), θ = ${nf(S.th[i] / D2R, 2)}°, P = ${nf(S.P[i] * SB, 1)} МВт, Q = ${nf(S.Q[i] * SB, 1)} Мвар`); } });
  const vcol = imesh(X, cylG(0.09, 1, 0, 0, 0, 10), own(X, "#ffffff", { r: 0.4, e: "#111111", ei: 0.2 }), 5); X.tag(vcol, "Шины хүчдэлийн багана: ногоон — хязгаарт, улаан — их, цэнхэр — бага");
  const TH = 1.15, NTW = 64, tw = imesh(X, gTower(X, TH, 0.24), own(X, GALV, { m: 0.6, r: 0.4 }), NTW), arms = towerArms(TH, 0.24).slice(0, 3);
  // SVC (TCR + TSC, хавхлагын байр) ба STATCOM (VSC контейнер, хөргөгч) + холбох трансформатор
  const dg = new T.Group(); X.add(dg, 0, 0, 0);
  const svcM = new T.Mesh(kit(X, [[boxG(0.5, 0.32, 0.36, -0.22, 0, -0.18), "#e5e7eb"], [boxG(0.54, 0.03, 0.4, -0.22, 0.32, -0.18), "#64748b"], [boxG(0.1, 0.16, 0.01, -0.22, 0, 0.005), "#475569"],
    ...[0, 1, 2].flatMap((k) => [[cylG(0.012, 0.18, 0.22, 0, -0.32 + k * 0.17, 6), PORC], [cylG(0.07, 0.12, 0.22, 0.18, -0.32 + k * 0.17, 14), "#57534e"]]),
    [boxG(0.44, 0.02, 0.2, -0.2, 0.12, 0.25), GALV], ...[0, 1].flatMap((r) => [0, 1, 2, 3].map((c) => [boxG(0.07, 0.12, 0.06, -0.37 + c * 0.11, 0.14, 0.2 + r * 0.1), "#f1f5f9"])), [boxG(0.02, 0.12, 0.02, -0.4, 0, 0.25), GALV], [boxG(0.02, 0.12, 0.02, 0.0, 0, 0.25), GALV]]), own(X, "#ffffff", { vc: true, r: 0.5 }));
  const stcM = new T.Mesh(kit(X, [[boxG(0.62, 0.26, 0.24, -0.2, 0, -0.26), "#f8fafc"], [boxG(0.62, 0.26, 0.24, -0.2, 0, 0.04), "#f8fafc"], [boxG(0.63, 0.03, 0.245, -0.2, 0.2, -0.26), "#0ea5e9"], [boxG(0.63, 0.03, 0.245, -0.2, 0.2, 0.04), "#0ea5e9"],
    [boxG(0.2, 0.14, 0.2, 0.28, 0, -0.2), "#94a3b8"], [cylG(0.07, 0.02, 0.28, 0.14, -0.2, 14), "#334155"], ...[0, 1, 2].map((k) => [cylG(0.04, 0.1, 0.28, 0.02, 0.05 + k * 0.1, 12), "#57534e"])]), own(X, "#ffffff", { vc: true, r: 0.5 }));
  const cpl = new T.Mesh(gXfmr(X, 0.24), own(X, "#ffffff", { vc: true, r: 0.5, m: 0.3 })); cpl.position.set(0.08, 0, 0.42); dg.add(svcM, stcM, cpl);
  X.tag(svcM, "SVC: тиристорын удирдлагатай реактор (TCR) + сэлгэх конденсатор (TSC), Q = B·U²"); X.tag(stcM, "STATCOM: хүчдэлийн эх үүсвэрийн хувиргуур (VSC), Q = I·U — бага хүчдэлд илүү реактив чадал"); X.tag(cpl, "Холбох трансформатор 220/20 кВ");
  const anc = new T.Object3D(); anc.position.set(0, 1.0, 0); dg.add(anc); const dlb = X.label("", anc);
  // таслагдсан шугамын тэмдэг
  const xmk = new T.Mesh(kit(X, [[(() => { const g = boxG(0.55, 0.06, 0.07, 0, -0.03, 0); g.rotateY(Math.PI / 4); return g; })(), "#ef4444"], [(() => { const g = boxG(0.55, 0.06, 0.07, 0, -0.03, 0); g.rotateY(-Math.PI / 4); return g; })(), "#ef4444"]]), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); X.g.add(xmk); xmk.visible = false; X.tag(xmk, "Таслагдсан элемент (N−1 тохиолдол)");
  const cnd = segs(X, 3000), fl = flow(X, isLow() ? 220 : 420, 0.12), pc = pal(X, LOADC), cP = X.col("#f59e0b"), cOk = X.col("#22c55e"), cBad = X.col("#ef4444"), cLo = X.col("#3b82f6"), cOff = X.col("#64748b");
  BPOS.forEach(([x, z], i) => X.label(BN[i], [x, 1.35, z]));
  const wl = wall(X, 6.6, 2.4, 0, 2.6, -3.4, { leg: true }); X.tag(wl.scr.mesh, "Диспетчерийн дэлгэц: чадлын урсгал ба N−1 тасралтын хүснэгт");

  let S = null, an = -1, aIt = 0, view = "conv", spans = [], C = null, ci = -1, ct = 0, QV = null;
  const outSel = () => (P.out === "n" ? -1 : +P.out), devO = () => (P.dev === "none" || !(+P.dq > 0) ? null : { b: +P.db, t: P.dev, q: +P.dq / SB });
  // шугамын π загвар (урт шугамд гиперболын засвартай), p.u.
  const PIS = LN.map((l) => { const z = cx(RK, XK), y = cx(0, BK), Zc = csqrt(cdiv(z, y)), gl = csc(csqrt(cmul(z, y)), l[2]), Zs = cmul(Zc, csinh(gl)), Yh = cdiv(cdiv(csinh(csc(gl, 0.5)), ccosh(csc(gl, 0.5))), Zc); return { ys: cinv(csc(Zs, 1 / ZB)), yh: csc(Yh, ZB) }; });
  function ybus(out) {
    const Y = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => cx()));
    LN.forEach(([i, j], k) => { if (k === out) return; const { ys, yh } = PIS[k]; Y[i][i] = cadd(Y[i][i], cadd(ys, yh)); Y[j][j] = cadd(Y[j][j], cadd(ys, yh)); Y[i][j] = csub(Y[i][j], ys); Y[j][i] = csub(Y[j][i], ys); });
    return Y;
  }
  // аналитик Якобиан (H N / M L блок): rows = [["P"|"Q", i]], cols = [["t"|"v", k]]
  function jac(G, B, V, th, Pc, Qc, rows, cols) {
    return rows.map(([r, i]) => cols.map(([cc, k]) => { const a = th[i] - th[k], c = Math.cos(a), s = Math.sin(a);
      if (r === "P") return cc === "t" ? (i === k ? -Qc[i] - B[i][i] * V[i] * V[i] : V[i] * V[k] * (G[i][k] * s - B[i][k] * c)) : (i === k ? Pc[i] / V[i] + G[i][i] * V[i] : V[i] * (G[i][k] * c + B[i][k] * s));
      return cc === "t" ? (i === k ? Pc[i] - G[i][i] * V[i] * V[i] : -V[i] * V[k] * (G[i][k] * c + B[i][k] * s)) : (i === k ? Qc[i] / V[i] - B[i][i] * V[i] : V[i] * (G[i][k] * s - B[i][k] * c)); }));
  }
  // Ньютон–Рафсон: o.out — таслагдсан шугам, o.g2out — G2 зогссон, o.dev — {b, t, q}, o.qv — {b, v} (Q–V муруйн зохиомол компенсатор)
  function nr(o = {}) {
    const out = o.out ?? -1, g2 = !o.g2out, ld = o.ld ?? +P.ld, dev = o.dev === undefined ? devO() : o.dev, Y = ybus(out), G = Y.map((r) => r.map((c) => c.re)), B = Y.map((r) => r.map((c) => c.im));
    const Qd = QDc.map((v) => v * ld), Psp = [0, (g2 ? PG2 : 0), -PDc[2] * ld, -PDc[3] * ld, +P.Pw / SB], Qsp = Qd.map((v) => -v), V = [+P.V1, 1, 1, 1, 1], th = [0, 0, 0, 0, 0], pv = [], mh = [];
    if (g2) pv.push({ i: 1, vs: 1.02, lo: () => Q2[0], hi: () => Q2[1], lim: 0 });
    if (dev) { const f = dev.t === "svc" ? (v) => v * v : (v) => v; pv.push({ i: dev.b, vs: 1.0, lo: (v) => -dev.q * f(v), hi: (v) => dev.q * f(v), dq: (v) => dev.q * (dev.t === "svc" ? 2 * v : 1), lim: 0, d: true }); }
    if (o.qv) pv.push({ i: o.qv.b, vs: o.qv.v, lo: () => -99, hi: () => 99, lim: 0 });
    if (o.init) for (let i = 1; i < 5; i++) { V[i] = o.init.V[i]; th[i] = o.init.th[i]; }
    for (const p of pv) V[p.i] = p.vs;
    const calc = () => { const Pc = [], Qc = []; for (let i = 0; i < 5; i++) { let p = 0, q = 0; for (let k = 0; k < 5; k++) { const a = th[i] - th[k], c = Math.cos(a), s = Math.sin(a); p += V[k] * (G[i][k] * c + B[i][k] * s); q += V[k] * (G[i][k] * s - B[i][k] * c); } Pc.push(V[i] * p); Qc.push(V[i] * q); } return [Pc, Qc]; };
    let it = 0, mis = 1, Pc = null, Qc = null; const ta = [1, 2, 3, 4];
    for (it = 0; it < 30; it++) {
      for (const p of pv) if (p.lim) Qsp[p.i] = -Qd[p.i] + (p.lim > 0 ? p.hi(V[p.i]) : p.lo(V[p.i]));
      [Pc, Qc] = calc(); const va = ta.filter((i) => !pv.some((p) => p.i === i && !p.lim)), f = ta.map((i) => Psp[i] - Pc[i]).concat(va.map((i) => Qsp[i] - Qc[i]));
      mis = Math.max(...f.map(Math.abs)); if (!Number.isFinite(mis)) { mis = 9; break; } mh.push([mh.length, +Math.log10(Math.max(mis, 1e-14)).toFixed(3)]);
      if (mis < 1e-8) { let ch = false; for (const p of pv) if (!p.lim) { const qg = Qc[p.i] + Qd[p.i]; if (qg > p.hi(V[p.i]) + 1e-7) { p.lim = 1; ch = true; } else if (qg < p.lo(V[p.i]) - 1e-7) { p.lim = -1; ch = true; } } if (!ch) break; continue; }
      const J = jac(G, B, V, th, Pc, Qc, ta.map((i) => ["P", i]).concat(va.map((i) => ["Q", i])), ta.map((i) => ["t", i]).concat(va.map((i) => ["v", i])));
      for (const p of pv) if (p.d && p.lim) { const r = ta.length + va.indexOf(p.i); J[r][r] -= p.lim * p.dq(V[p.i]); } // хязгаарт: Q_sp(U) — Якобианд ∂Q_sp/∂U
      const dx = solve(J, f);
      ta.forEach((i, k) => (th[i] += dx[k])); va.forEach((i, k) => (V[i] = clamp(V[i] + dx[ta.length + k], 0.3, 1.6)));
    }
    [Pc, Qc] = calc(); const Vc = V.map((v, i) => cpol(v, th[i]));
    const fl2 = LN.map(([i, j], k) => { if (k === out) return null; const q = PIS[k], Iij = cadd(cmul(q.ys, csub(Vc[i], Vc[j])), cmul(q.yh, Vc[i])), Iji = cadd(cmul(q.ys, csub(Vc[j], Vc[i])), cmul(q.yh, Vc[j])), Sij = cmul(Vc[i], cconj(Iij)), Sji = cmul(Vc[j], cconj(Iji));
      return { k, i, j, Sij, Sji, loss: Sij.re + Sji.re, ld: Math.max(cabs(Sij), cabs(Sji)) / RAT[k] }; });
    const pd = pv.find((p) => p.d), pg = pv.find((p) => p.i === 1 && !p.d);
    return { V, th, P: Pc, Q: Qc, G, B, it: mh.length, mis, mh, fl: fl2, out, g2, conv: mis < 1e-6 && Math.min(...V) > 0.5, loss: fl2.reduce((a, l) => a + (l ? l.loss : 0), 0), pq: ta.filter((i) => !pv.some((p) => p.i === i && !p.lim)),
      dq: pd ? (Qc[pd.i] + Qd[pd.i]) * SB : 0, dlim: pd ? pd.lim : 0, q2lim: pg ? pg.lim : 0, qv: o.qv ? (Qc[o.qv.b] + Qd[o.qv.b]) * SB : 0 };
  }
  // N−1 шалгуур: тасралтын дараа U 0.90–1.10, ачаалал ≤ 100 %; хэвийн горимд 0.95–1.05; PI = Σ(S/S_max)²/2 + Σ((U − 1)/0.1)²/2
  function judge(s, n1) {
    const lo = n1 ? 0.9 : 0.95, hi = n1 ? 1.1 : 1.05, vi = []; let vmin = 9, vb = 0, vmax = 0, mx = 0, ml = -1, PI = 0;
    s.V.forEach((v, i) => { if (v < vmin) { vmin = v; vb = i; } vmax = Math.max(vmax, v); PI += ((v - 1) / 0.1) ** 2 / 2; if (v < lo || v > hi) vi.push(`U${i + 1} ${nf(v, 3)}`); });
    s.fl.forEach((l, k) => { if (!l) return; if (l.ld > mx) { mx = l.ld; ml = k; } PI += l.ld * l.ld / 2; if (l.ld > 1) vi.push(`${LNM[k]} ${nf(l.ld * 100, 0)} %`); });
    if (!s.conv) return { vmin: NaN, vb: -1, vmax: NaN, mx: NaN, ml: -1, PI: 99, vi: ["шийдгүй — хүчдэлийн нуралт"] }; return { vmin, vb, vmax, mx, ml, PI, vi };
  }
  const runCase = (k, b) => { const s = nr({ out: k < 7 ? k : -1, g2out: k === 7, init: b }); return { k, s, j: judge(s, true) }; };
  const runN1 = () => { const b = nr({}); return CS.map((k) => runCase(k, b.conv ? b : null)); };
  const worst = () => (C ? C.filter((c) => c.k < 8).reduce((a, c) => (c.j.vi.length > a.j.vi.length || (c.j.vi.length === a.j.vi.length && c.j.PI > a.j.PI) ? c : a), C[0]) : null);
  const worstC = () => (C ? C.filter((c) => c.s.conv).reduce((a, c) => (!a || c.j.PI > a.j.PI ? c : a), null) : null);
  const vtx = (j) => (j.vb >= 0 ? `${nf(j.vmin, 3)} (${j.vb + 1})` : "—"), mtx = (j) => (j.ml >= 0 ? `${nf(j.mx * 100, 0)} (${LNM[j.ml]})` : "—");
  // DC загвар: B′ (slack-гүй) → X = B′⁻¹; PTDF ба LODF
  const DC = (() => { const xl = LN.map((l) => XK * l[2] / ZB), Bm = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
    LN.forEach(([i, j], k) => { const b = 1 / xl[k]; if (i) Bm[i - 1][i - 1] += b; if (j) Bm[j - 1][j - 1] += b; if (i && j) { Bm[i - 1][j - 1] -= b; Bm[j - 1][i - 1] -= b; } });
    const Xm = Array.from({ length: 5 }, () => [0, 0, 0, 0, 0]); for (let c = 0; c < 4; c++) { const col = solve(Bm, [0, 1, 2, 3].map((r) => (r === c ? 1 : 0))); for (let r = 0; r < 4; r++) Xm[r + 1][c + 1] = col[r]; }
    const ptdf = (l, a, b) => { const [i, j] = LN[l]; return (Xm[i][a] - Xm[i][b] - Xm[j][a] + Xm[j][b]) / xl[l]; }; return { ptdf }; })();
  function lodf(k) {
    const b = nr({}), a = k < 7 ? nr({ out: k }) : nr({ g2out: true }), f0 = b.fl.map((l) => l.Sij.re), out = [];
    for (let l = 0; l < 7; l++) { if (l === k) continue; let est;
      if (k < 7) { const [ik, jk] = LN[k], d = 1 - DC.ptdf(k, ik, jk); est = Math.abs(d) < 1e-6 ? NaN : f0[l] + DC.ptdf(l, ik, jk) / d * f0[k]; } else est = f0[l] + PG2 * DC.ptdf(l, 0, 1);
      out.push({ l, ac: a.conv && a.fl[l] ? a.fl[l].Sij.re * SB : NaN, dc: est * SB, base: f0[l] * SB }); }
    const err = Math.max(0, ...out.map((q) => (Number.isFinite(q.ac) && Number.isFinite(q.dc) ? Math.abs(q.ac - q.dc) : 0))); return { k, out, err, conv: a.conv };
  }
  // V–Q мэдрэмж: J_R = L − M·H⁻¹·N, dU/dQ = diag(J_R⁻¹) (PQ шинүүд)
  function vqs(s) {
    const ta = [1, 2, 3, 4], va = s.pq, H = jac(s.G, s.B, s.V, s.th, s.P, s.Q, ta.map((i) => ["P", i]), ta.map((i) => ["t", i])), Nm = jac(s.G, s.B, s.V, s.th, s.P, s.Q, ta.map((i) => ["P", i]), va.map((i) => ["v", i]));
    const Mm = jac(s.G, s.B, s.V, s.th, s.P, s.Q, va.map((i) => ["Q", i]), ta.map((i) => ["t", i])), Lm = jac(s.G, s.B, s.V, s.th, s.P, s.Q, va.map((i) => ["Q", i]), va.map((i) => ["v", i]));
    const HN = va.map((_, c) => solve(H, Nm.map((r) => r[c]))), JR = va.map((_, r) => va.map((__, c) => Lm[r][c] - Mm[r].reduce((a, m, q) => a + m * HN[c][q], 0)));
    const cols = va.map((_, c) => solve(JR, va.map((__, r) => (r === c ? 1 : 0)))); return { va, S: (r, c) => cols[c][r] };
  }
  function qvCurve(k, b) { const pts = []; for (let v = 0.8; v <= 1.101; v += 0.02) { const s = nr({ out: k < 7 ? k : -1, g2out: k === 7, dev: null, qv: { b, v } }); if (s.conv) pts.push([+v.toFixed(2), +s.qv.toFixed(1)]); } return pts; }
  // 3D: тулгуурууд, утас (унжилттай), бөөмс
  function buildLines() {
    let t = 0; spans = [];
    LN.forEach(([i, j], k) => { const a = BPOS[i], b = BPOS[j], dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz), n = Math.max(2, Math.round(d / 1.3)), ry = Math.atan2(-dz, dx) + Math.PI / 2, pts = [];
      for (let m = 0; m <= n; m++) { const u = 0.08 + 0.84 * m / n, x = a[0] + dx * u, z = a[1] + dz * u; if (t < NTW) put(tw, t++, x, 0, z, 1, 1, 1, ry); pts.push([x, z]); }
      spans.push({ k, pts, ry }); });
    for (; t < NTW; t++) hide(tw, t); tw.instanceMatrix.needsUpdate = true;
  }
  function draw3d() {
    const s = S; cnd.begin();
    for (const sp of spans) { const l = s ? s.fl[sp.k] : null, off = s && s.out === sp.k, c = off ? cOff : s && !s.conv ? cBad : l ? pc(clamp(l.ld / 1.2, 0, 1)) : cOk, cs = Math.cos(sp.ry), sn = Math.sin(sp.ry), sag = off ? 0.05 : 0.12 + (l ? 0.08 * clamp(l.ld, 0, 1.4) : 0);
      for (let m = 1; m < sp.pts.length; m++) for (const [ax0, ay] of arms) { const ox = ax0 * cs, oz = -ax0 * sn, p0 = [sp.pts[m - 1][0] + ox, ay, sp.pts[m - 1][1] + oz], p1 = [sp.pts[m][0] + ox, ay, sp.pts[m][1] + oz]; cnd.curve(sagPts(p0, p1, sag, 6), c); } }
    cnd.end(); if (!s) return;
    fl.set(!s.conv ? [] : s.fl.filter(Boolean).map((l) => { const sp = spans[l.k], p = sp.pts.map(([x, z]) => [x, TH * 0.72 - 0.1, z]), pw = l.Sij.re; return { p: pw >= 0 ? p : p.slice().reverse(), w: Math.abs(pw) + 0.05, v: 0.5 + Math.abs(pw) * 0.6, c: l.ld > 1 ? cBad : cP }; }));
    const n1 = s.out >= 0 || !s.g2, lo = n1 ? 0.9 : 0.95, hi = n1 ? 1.1 : 1.05;
    for (let i = 0; i < 5; i++) { const v = s.V[i]; put(vcol, i, BPOS[i][0] - 0.75, 0, BPOS[i][1], 1, clamp((v - 0.85) * 6, 0.05, 2.2), 1); vcol.setColorAt(i, v > hi ? cBad : v < lo ? cLo : cOk); }
    vcol.instanceMatrix.needsUpdate = true; if (vcol.instanceColor) vcol.instanceColor.needsUpdate = true;
    if (s.out >= 0) { const sp = spans[s.out], m = sp.pts[sp.pts.length >> 1]; xmk.position.set(m[0], TH + 0.25, m[1]); xmk.visible = true; } else if (!s.g2) { xmk.position.set(BPOS[1][0], 1.0, BPOS[1][1]); xmk.visible = true; } else xmk.visible = false;
    const d = devO(); dg.visible = !!d; if (d) { const p = DPOS[d.b]; dg.position.set(p[0], 0.02, p[1]); svcM.visible = d.t === "svc"; stcM.visible = d.t === "stc"; setL(dlb, `${d.t === "svc" ? "SVC" : "STATCOM"} ±${+P.dq} Мвар: Q ${nf(s.dq, 0)}${s.dlim ? " (хязгаарт)" : ""}`); }
    dlb.show(!!d);
  }
  function scr() {
    wl.scr.set((c, Wd, Hd) => {
      if (!S) return;
      if (view === "n1" && C) {
        txt(c, `N−1 ТАСРАЛТЫН ШИНЖИЛГЭЭ · ачаалал ${nf(+P.ld, 2)}× · салхи ${+P.Pw} МВт · ${devO() ? (P.dev === "svc" ? "SVC" : "STATCOM") + ` ${+P.dq} Мвар (${+P.db + 1}-р шин)` : "компенсацгүй"}`, 22, 28, { f: F(22, 800), c: "#93c5fd", mw: Wd - 40 });
        ["Тасралт", "U_min (шин)", "Max ачаалал", "PI", "Зөрчил"].forEach((h, k) => txt(c, h, [22, 250, 430, 640, 730][k], 64, { f: F(17, 800), c: "#93c5fd" }));
        const n = ci >= 0 ? ci : C.length, w = worst();
        for (let q = 0; q < Math.min(n, C.length); q++) { const r = C[q], y = 94 + q * 30, bad = r.j.vi.length > 0, col = bad ? "#fca5a5" : "#86efac";
          txt(c, CNM(r.k), 22, y, { f: F(17, 700), c: w && w.k === r.k && ci < 0 ? "#fde68a" : "#e2e8f0", mw: 220 }); txt(c, vtx(r.j), 250, y, { f: F(17, 700), c: !(r.j.vmin >= 0.9) ? "#fca5a5" : "#e2e8f0" });
          txt(c, r.j.ml >= 0 ? `${nf(r.j.mx * 100, 0)} % (${LNM[r.j.ml]})` : "—", 430, y, { f: F(17, 700), c: !(r.j.mx <= 1) ? "#fca5a5" : "#e2e8f0" }); txt(c, nf(r.j.PI, 2), 640, y, { f: F(17, 700), c: "#cbd5e1" });
          txt(c, bad ? r.j.vi.join(", ") : "OK", 730, y, { f: F(16, 700), c: col, mw: Wd - 750 }); }
        if (ci < 0 && w) txt(c, `Хамгийн хүнд: ${CNM(w.k)} — ${w.j.vi.length ? w.j.vi.join(", ") : "зөрчилгүй"} · зөрчилтэй ${C.filter((r) => r.j.vi.length).length}/8`, 22, Hd - 22, { f: F(17, 700), c: "#fde68a", mw: Wd - 40 });
        return;
      }
      txt(c, `НЬЮТОН–РАФСОН · ${S.conv ? `нийлсэн: ${S.it} давталт` : "нийлээгүй!"} · max|ΔP,ΔQ| = ${S.mis.toExponential(1)}${S.out >= 0 ? ` · ${LNM[S.out]} таслагдсан` : !S.g2 ? " · G2 зогссон" : ""}`, 22, 28, { f: F(22, 800), c: S.conv ? "#86efac" : "#fca5a5", mw: Wd - 40 });
      ["Шин", "U, p.u.", "θ, °", "P, МВт", "Q, Мвар"].forEach((h, k) => txt(c, h, [22, 330, 470, 600, 750][k], 66, { f: F(17, 800), c: "#93c5fd" }));
      const n1 = S.out >= 0 || !S.g2;
      for (let i = 0; i < 5; i++) { const y = 96 + i * 30, v = S.V[i], bad = n1 ? v > 1.1 || v < 0.9 : v > 1.05 || v < 0.95; txt(c, BN[i], 22, y, { f: F(17, 700), c: "#e2e8f0", mw: 290 }); txt(c, nf(v, 4), 330, y, { f: F(17, 800), c: bad ? "#fca5a5" : "#86efac" }); txt(c, nf(S.th[i] / D2R, 2), 470, y, { f: F(17, 700), c: "#e2e8f0" }); txt(c, nf(S.P[i] * SB, 1), 600, y, { f: F(17, 700), c: "#e2e8f0" }); txt(c, nf(S.Q[i] * SB, 1), 750, y, { f: F(17, 700), c: "#e2e8f0" }); }
      S.fl.forEach((l, k) => { const y = 252 + (k % 4) * 23, x = k < 4 ? 22 : 520; txt(c, l ? `${LNM[k]}: ${nf(l.Sij.re * SB, 0)} МВт, ${nf(l.ld * 100, 0)} % (${LN[k][3]} А)` : `${LNM[k]}: таслагдсан`, x, y, { f: F(16, 700), c: !l ? "#94a3b8" : l.ld > 1 ? "#fca5a5" : "#cbd5e1", mw: 480 }); });
      txt(c, `Нийт алдагдал ${nf(S.loss * SB, 2)} МВт${S.g2 ? ` · G2 Q ${nf((S.Q[1] + QDc[1]) * SB, 0)} Мвар${S.q2lim ? " (хязгаарт → PQ)" : ""}` : ""}${devO() ? ` · ${P.dev === "svc" ? "SVC" : "STATCOM"} Q ${nf(S.dq, 0)} Мвар${S.dlim ? " (хязгаарт)" : ""}` : ""}`, 22, Hd - 18, { f: F(16, 700), c: "#fde68a", mw: Wd - 40 });
    });
  }
  function chart() {
    X.bars(null);
    if (view === "n1" && C) { X.chartCfg({ x: "Тасралт", y: "Max ачаалал, %", type: "line", series: [{ n: "N−1" }], lines: [{ y: 100, n: "100 %", c: "#dc2626" }], xr: null, yr: null, logy: false });
      X.bars(C.slice(0, ci >= 0 ? ci : C.length).map((r) => [CNM(r.k), Number.isFinite(r.j.mx) ? +(r.j.mx * 100).toFixed(0) : 200, r.j.vi.length ? "#dc2626" : "#16a34a"])); }
    else if (view === "lodf") { const k = outSel() >= 0 ? outSel() : (worstC() || { k: 1 }).k, r = lodf(k); X.chartCfg({ x: "Шугам", y: "P, МВт (тасралтын дараа)", type: "line", series: [{ n: "AC ↔ LODF" }], lines: [], xr: null, yr: null, logy: false });
      X.bars(r.out.flatMap((q) => [Number.isFinite(q.ac) ? [`${LNM[q.l]} AC`, +q.ac.toFixed(0), "#2563eb"] : null, Number.isFinite(q.dc) ? [`${LNM[q.l]} LODF`, +q.dc.toFixed(0), "#f59e0b"] : null].filter(Boolean))); }
    else if (view === "qv" && QV) { const q = +P.dq, cap = (f) => QV.pts.map(([v]) => [v, +(q * f(v)).toFixed(1)]);
      X.chartCfg({ x: "U, p.u.", y: "Q, Мвар", type: "line", series: [{ n: `Q–V (${QV.b + 1}-р шин, ${CNM(QV.k)})`, c: "#7c3aed" }, { n: "SVC: q·U²", c: "#0891b2" }, { n: "STATCOM: q·U", c: "#dc2626" }], lines: [{ y: 0, n: "Q = 0", c: "#64748b" }], xr: [0.8, 1.1], yr: null, logy: false });
      X.plotSet(0, QV.pts); X.plotSet(1, cap((v) => v * v)); X.plotSet(2, cap((v) => v)); }
    else if (view === "dc") { const c = dccost(); X.chartCfg({ x: "Зай, км", y: "Нийт өртөг (NPV), сая $", type: "line", series: [{ n: "HVAC 500 кВ", c: "#2563eb" }, { n: "HVDC ±500 кВ", c: "#dc2626" }], lines: c.be ? [{ x: c.be, n: "Тэнцэх зай", c: "#f59e0b" }] : [], xr: null, yr: null, logy: false }); X.plotSet(0, c.ac); X.plotSet(1, c.dc); }
    else { X.chartCfg({ x: "Давталт", y: "log₁₀ max|ΔP, ΔQ|", type: "both", series: [{ n: "Үл тохирол", c: "#7c3aed" }], lines: [{ y: -6, n: "10⁻⁶", c: "#16a34a" }], xr: null, yr: null, logy: false }); X.plotSet(0, S ? S.mh.slice(0, an >= 0 ? aIt + 1 : 99) : []); }
  }
  // HVDC ↔ HVAC зардал (сургалтын утга): терминал + шугам + завсрын компенсац + алдагдлын NPV (4000 ц, 60 $/МВт·ц, 20 жил, 8 %)
  function dccost() {
    const Pd = +P.Pd, lv = 4000 * 60 * 9.82 / 1e6, ac = [], dc = []; let be = 0, prev = null;
    for (let d = 0; d <= 1500; d += 25) { const a = Pd * (0.04 + 0.0006 * d + 0.012 * Math.floor(d / 300)) + Pd * 0.065 * d / 1000 * lv, b = Pd * (0.25 + 0.0004 * d) + Pd * (0.015 + 0.03 * d / 1000) * lv; ac.push([d, +a.toFixed(1)]); dc.push([d, +b.toFixed(1)]); if (prev && prev < 0 && a - b >= 0 && !be) be = d; prev = a - b; }
    return { ac, dc, be };
  }
  function run(anim) { const b = nr({}), init = b.conv ? b : null; S = P.out === "n" ? b : P.out === "7" ? nr({ g2out: true, init }) : nr({ out: +P.out, init }); if (anim) { an = 0; aIt = 0; view = "conv"; } draw3d(); scr(); chart(); }
  const recRow = (name, s, j) => X.row([name, +nf(+P.ld, 2), +P.Pw, devO() ? `${P.dev === "svc" ? "SVC" : "STATCOM"} ${+P.dq} Мвар, ${+P.db + 1}-р шин` : "—", vtx(j), mtx(j), +nf(j.PI, 2), j.vi.length ? j.vi.join(", ") : "OK"]);
  function n1Done() {
    ci = -1; const w = worst(), nb = C.filter((r) => r.j.vi.length).length; view = "n1"; run(false); X.step(1); if (devO() && C.every((r) => r.s.conv && r.j.vmin >= 0.9 && r.j.vmax <= 1.1)) X.step(4);
    C.forEach((r) => recRow(CNM(r.k), r.s, r.j)); X.act("n1", { disabled: false }); const dl = devO() ? C.filter((r) => r.s.conv && r.s.dlim > 0) : [];
    X.result(`<b>N−1 шинжилгээ (8 тохиолдол):</b> ${nb ? `${nb} тохиолдолд зөрчилтэй` : "бүх тохиолдол шалгуурыг хангав"}. Хамгийн хүнд нь <b>${CNM(w.k)}</b> ${w.s.conv ? `(PI ${nf(w.j.PI, 2)}): U_min ${vtx(w.j)} p.u., хамгийн их ачаалал ${mtx(w.j)} %` : "— <b>чадлын урсгалын шийдгүй</b> (хүчдэлийн нуралт): энэ ачаалалд тасралтыг даахгүй, урьдчилан ачаалал хязгаарлах эсвэл реактив нөөц шаардлагатай"}. ${nb ? "Зөрчлийг арилгах: ачааллыг шилжүүлэх/хязгаарлах, шугамын даацыг нэмэх, эсвэл реактив чадлын компенсац (SVC/STATCOM) — V–Q мэдрэмжээр шинийг сонго." : devO() ? `${P.dev === "svc" ? "SVC" : "STATCOM"} ${+P.dq} Мвар-аар N−1 шалгуур хангагдав.` : ""}${dl.length ? ` Төхөөрөмж хязгаартаа хүрсэн: ${dl.map((r) => `${CNM(r.k)} (Q ${nf(r.s.dq, 0)} Мвар, U${+P.db + 1} ${nf(r.s.V[+P.db], 3)})`).join(", ")} — ${P.dev === "svc" ? "SVC-ийн Q = B·U² хүчдэлийн квадратаар буурдаг" : "STATCOM-ийн Q = I·U шугаман буурдаг"}.` : ""}`);
  }

  return {
    title: "Дамжуулах систем: Ньютон–Рафсоны чадлын урсгал, N−1 тасралтын шинжилгээ (LODF), SVC/STATCOM-ийн байршил ба хэмжээ, HVDC ↔ HVAC",
    goal: "220 кВ-ын 5 шинтэй, 7 шугамтай системд <b>Ньютон–Рафсоны</b> аргаар (аналитик Якобиан, PV шины Q хязгаар) чадлын урсгалыг бодох; шугам бүр ба генераторын тасралтын <b>N−1 шинжилгээгээр</b> хэт ачаалал, хүчдэлийн зөрчлийг илрүүлж <b>PI</b>-ээр эрэмбэлэх, <b>LODF</b> хурдан үнэлгээг бүтэн AC тооцоотой харьцуулах; <b>V–Q мэдрэмж (dU/dQ)</b> ба Q–V муруйгаар <b>SVC/STATCOM</b>-ийн байршил, хэмжээг сонгож N−1-ийг дахин баталгаажуулах; <b>HVDC ↔ HVAC</b>-ийн эдийн засгийн тэнцэх зайг тооцох.",
    kit: ["5 шин: ТЦС (slack), ЦС-2 (PV, Q −80…+100 Мвар), хот, уурхай, Говийн салхин парк", "7 шугам 220 кВ: ACSR 400/51 (825 А) ба 300/39 (690 А), r = 0.075, x = 0.42 Ом/км, b = 2.7 мкСм/км", "SVC (TCR + TSC) ба STATCOM (VSC) — 220/20 кВ холбох трансформатортой", "Диспетчерийн дэлгэц: чадлын урсгал, N−1 хүснэгт"],
    theory: "<p><b>Ньютон–Рафсон:</b> P<sub>i</sub> = V<sub>i</sub>ΣV<sub>k</sub>(G<sub>ik</sub>cosθ<sub>ik</sub> + B<sub>ik</sub>sinθ<sub>ik</sub>), Q<sub>i</sub> = V<sub>i</sub>ΣV<sub>k</sub>(G<sub>ik</sub>sinθ<sub>ik</sub> − B<sub>ik</sub>cosθ<sub>ik</sub>); [ΔP; ΔQ] = J·[Δθ; ΔV], J = [H N; M L]. Нийлэлт квадрат. PV шин (генератор, SVC, STATCOM) Q хязгаарт хүрвэл PQ болно.</p>" +
      "<p><b>N−1:</b> аливаа нэг элемент (шугам, генератор) тасрахад ачаалал ≤ 100 % ба U = 0.90–1.10 p.u. байх ёстой (хэвийн горимд 0.95–1.05). Эрэмбэлэх индекс PI = Σ(S<sub>l</sub>/S<sub>max</sub>)²/2 + Σ((U<sub>i</sub> − 1)/ΔU)²/2. <b>Хурдан үнэлгээ (DC):</b> PTDF<sub>l,ab</sub> = (X<sub>ia</sub> − X<sub>ib</sub> − X<sub>ja</sub> + X<sub>jb</sub>)/x<sub>l</sub>, LODF<sub>l,k</sub> = PTDF<sub>l,k</sub>/(1 − PTDF<sub>k,k</sub>), P<sub>l</sub>′ = P<sub>l</sub> + LODF<sub>l,k</sub>·P<sub>k</sub> — реактив чадал, алдагдал, хүчдэлийг үл тооцдог тул эцсийн шийдвэрийг AC тооцоогоор баталгаажуулна.</p>" +
      "<p><b>V–Q мэдрэмж:</b> J<sub>R</sub> = L − M·H⁻¹·N, ΔU = J<sub>R</sub>⁻¹·ΔQ — dU/dQ их шин нь сул (компенсацын хамгийн үр ашигтай байршил). <b>Q–V муруй</b>: шинийн хүчдэлийг барих зохиомол компенсаторын Q; муруйн доод цэг — реактив нөөц. <b>SVC</b> хязгаарт хүрвэл тогтмол B: Q = B<sub>max</sub>U² (хүчдэл унахад квадратаар буурна); <b>STATCOM</b> — тогтмол гүйдэл: Q = I<sub>max</sub>U. <b>HVDC:</b> хувиргуурын станц үнэтэй, шугам ба алдагдал хямд — тэнцэх зай ≈ 600–800 км (сургалтын утга).</p>",
    safety: "Диспетчерийн аливаа сэлгэлтийг N−1 шалгуураар урьдчилан шалгана; LODF-ийн хурдан үнэлгээгээр зөвшөөрөл өгөхгүй — AC урсгалаар баталгаажуул. SVC/STATCOM-ийг залгахад хүчдэлийн огцом өөрчлөлт, гармоник шүүлтүүрийн резонанс, хамгаалалтын тохиргоог шалгана.",
    steps: ["Оргил ачаалалд Ньютон–Рафсоныг гүйлгэж нийлэлт, шины хүчдэл, шугамын ачааллыг бүртгэ", "N−1: 7 шугам ба G2-ийн тасралтыг дараалан шинжилж зөрчилтэй тохиолдлыг ол", "Хүнд тасралтад LODF-ийн тооцоог бүтэн AC урсгалтай харьцуул", "V–Q мэдрэмж (dU/dQ) ба Q–V муруйгаар компенсацын шин, хэмжээг сонго", "SVC ба STATCOM-ийг ижил хэмжээгээр (жишээ нь ±60 Мвар) суулгаж N−1-ийг дахин шалгаж хүчдэлийн зөрчлийг арилга", "HVDC ↔ HVAC-ийн тэнцэх зайг ол"],
    params: [
      { k: "ld", n: "Ачааллын түвшин (суурь оргилоос)", u: "×", min: 0.5, max: 1.3, step: 0.05, v: 1.1 },
      { k: "Pw", n: "Салхин паркийн чадал", u: "МВт", min: 0, max: 300, step: 10, v: 100 },
      { k: "V1", n: "Slack шины хүчдэл", u: "p.u.", min: 0.98, max: 1.06, step: 0.005, v: 1.03 },
      { k: "out", n: "Тасралт (N−1 тохиолдол)", opts: [["n", "Бүх элемент ажиллаж байна (N)"], ...CS.map((k) => [String(k), CNM(k)])], v: "n" },
      { k: "dev", n: "Компенсацын төхөөрөмж", opts: [["none", "Байхгүй"], ["svc", "SVC (TCR + TSC)"], ["stc", "STATCOM (VSC)"]], v: "none" },
      { k: "db", n: "Төхөөрөмжийн шин", opts: [["2", "3 · Хот"], ["3", "4 · Уурхай"], ["4", "5 · Салхин парк"]], v: "3" },
      { k: "dq", n: "Төхөөрөмжийн хэмжээ", u: "±Мвар", min: 0, max: 250, step: 10, v: 100 },
      { k: "Pd", n: "HVDC/HVAC харьцуулах чадал", u: "МВт", min: 500, max: 4000, step: 100, v: 2000 },
      { k: "cv", n: "График", opts: [["conv", "Нийлэлт (log үл тохирол)"], ["n1", "N−1: max ачаалал"], ["lodf", "LODF ↔ AC"], ["qv", "Q–V муруй"], ["dc", "HVDC ↔ HVAC өртөг"]], v: "conv" },
    ],
    actions: [{ k: "nr", n: "Ньютон–Рафсон гүйлгэх", pri: true, icon: "play" }, { k: "n1", n: "N−1 шинжилгээ", icon: "search" }, { k: "lodf", n: "LODF ↔ AC", icon: "board" }, { k: "vq", n: "V–Q мэдрэмж, хэмжээ сонгох", icon: "zap" }, { k: "dc", n: "HVDC ↔ HVAC харьцуулах", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Давталт", y: "log₁₀ max|ΔP, ΔQ|", type: "both", series: [{ n: "Үл тохирол" }] },
    cols: ["Тохиолдол", "Ачаалал, ×", "P_салхи, МВт", "Компенсац", "U_min, p.u. (шин)", "Max ачаалал, % (шугам)", "PI", "Зөрчил"],
    view: { pos: [0, 9.3, 11.4], target: [0, 0.7, -0.6] },
    reset() { an = -1; ci = -1; C = null; QV = null; view = P.cv || "conv"; if (view === "n1" || view === "qv") view = "conv"; buildLines(); run(false); X.act("nr", { disabled: false }); X.act("n1", { disabled: false }); X.result(null); },
    onParam(k) {
      if (k === "cv") { view = P.cv; if (view === "n1" && !C) C = runN1(); if (view === "qv" && !QV) { const w = worst() || { k: outSel() < 0 ? 1 : outSel() }; QV = { k: w.k, b: +P.db, pts: qvCurve(w.k, +P.db) }; } chart(); scr(); if (view === "dc") X.step(5); return; }
      if (k === "Pd") { if (view === "dc") chart(); return; }
      if (an >= 0) { an = -1; X.act("nr", { disabled: false }); }
      if (ci >= 0) { ci = -1; X.act("n1", { disabled: false }); }
      if (k !== "out") { C = C ? runN1() : null; if (QV && (k === "db" || k === "ld" || k === "Pw" || k === "V1")) QV = { k: QV.k, b: +P.db, pts: qvCurve(QV.k, +P.db) }; }
      run(false);
    },
    onAction(k) {
      if (k === "nr") { if (ci >= 0) return; run(true); X.act("nr", { disabled: true }); X.step(0); }
      else if (k === "n1") { if (an >= 0 || ci >= 0) return; C = runN1(); ci = 0; ct = 0; view = "n1"; X.setParam("cv", "n1"); X.act("n1", { disabled: true }); S = C[0].s; draw3d(); scr(); chart(); }
      else if (k === "lodf") { if (ci >= 0) return; if (!C) C = runN1(); const kk = outSel() >= 0 ? outSel() : (worstC() || { k: 1 }).k, r = lodf(kk); view = "lodf"; X.setParam("cv", "lodf"); chart(); X.step(2);
        const big = r.out.reduce((a, q) => (Math.abs(fin(q.ac) - fin(q.dc)) > Math.abs(fin(a.ac) - fin(a.dc)) ? q : a), r.out[0]);
        if (!r.conv) X.result(`<b>LODF ↔ AC (${CNM(kk)}):</b> LODF нь шугамуудын идэвхтэй чадлыг дахин хуваарилж «хэвийн» гэж үнэлсэн боловч бүтэн AC урсгал <b>шийдгүй</b> (хүчдэлийн нуралт) — DC загвар реактив чадал, хүчдэлийг тооцдоггүй тул ийм тохиолдлыг алгасдаг. Шүүлтийг үргэлж AC шинжилгээгээр баталгаажуул.`); else
        X.result(`<b>LODF ↔ AC (${CNM(kk)}):</b> DC хурдан үнэлгээ ба бүтэн AC урсгалын хамгийн их зөрүү ${nf(r.err, 1)} МВт (${LNM[big.l]}: AC ${nf(big.ac, 0)}, LODF ${nf(big.dc, 0)} МВт). LODF нь шугамын идэвхтэй чадлын дахин хуваарилалтыг матрицын нэг үржвэрээр үнэлдэг тул олон мянган тохиолдлыг секундэд шүүнэ; харин хүчдэлийн зөрчил, реактив урсгал, алдагдлыг харахгүй — шүүлтээр сэжигтэй гарсан тохиолдлыг AC-аар дахин бодно.`); }
      else if (k === "vq") { if (an >= 0 || ci >= 0) return; if (!C) C = runN1(); const w = worst(), wc = worstC() || { k: 0 }, kk = (q) => ({ out: q < 7 ? q : -1, g2out: q === 7 });
        const s0 = nr({ ...kk(wc.k), dev: null }), vs = vqs(s0), vb = s0.V.indexOf(Math.min(...s0.V.slice(2))), rb = Math.max(0, vs.va.indexOf(vb)), sv = vs.va.map((i, c) => ({ i, s: vs.S(c, c), e: vs.S(rb, c) })).filter((q) => q.i >= 2), best = sv.reduce((a, q) => (q.e > a.e ? q : a), sv[0]);
        const need = nr({ ...kk(w.k), dev: null, qv: { b: best.i, v: 1.0 } }), qn = need.conv ? Math.min(250, Math.max(10, Math.ceil(Math.max(0, need.qv) * 1.15 / 10) * 10)) : 250;
        X.setParam("db", String(best.i)); X.setParam("dq", qn); QV = { k: w.k, b: best.i, pts: qvCurve(w.k, best.i) }; view = "qv"; X.setParam("cv", "qv"); C = runN1(); run(false); X.step(3);
        const qmin = QV.pts.length ? QV.pts.reduce((a, p) => (p[1] < a[1] ? p : a), QV.pts[0]) : null;
        X.result(`<b>V–Q мэдрэмж (${CNM(wc.k)}):</b> dU/dQ: ${sv.map((q) => `${q.i + 1}-р шин ${nf(q.s * 10, 2)} %/10 Мвар`).join(", ")}; хамгийн бага хүчдэлтэй ${vb + 1}-р шинд хамгийн их нөлөөтэй (∂U${vb + 1}/∂Q ${nf(best.e * 10, 2)} %/10 Мвар) нь <b>${best.i + 1}-р шин</b>. ${need.conv ? `${CNM(w.k)} тохиолдолд Q–V муруйгаар U = 1.0 p.u. барихад ${nf(need.qv, 0)} Мвар шаардлагатай → нөөцтэй (×1.15) <b>±${qn} Мвар</b> сонгов` : `${CNM(w.k)} тохиолдолд зохиомол компенсатор ч шийд олсонгүй — компенсац дангаар хангалтгүй, ачаалал хязгаарлах шаардлагатай (±${qn} Мвар-аар туршина)`}${qmin ? `; Q–V муруйн доод цэг U = ${nf(qmin[0], 2)} p.u.-д Q = ${nf(qmin[1], 0)} Мвар` : ""}. Одоо SVC эсвэл STATCOM-ийг сонгож N−1-ийг дахин гүйлгэ: хүчдэл унах үед STATCOM-ийн Q = I·U нь SVC-ийн B·U²-оос их.`); }
      else if (k === "dc") { view = "dc"; X.setParam("cv", "dc"); chart(); X.step(5); const c = dccost();
        X.result(`<b>HVDC ↔ HVAC (${+P.Pd} МВт, сургалтын өртгийн загвар):</b> тэнцэх зай ≈ ${c.be ? c.be + " км" : "1500 км-ээс их"}. Түүнээс урт зайд HVDC (хувиргуурын станц өндөр боловч км тутмын өртөг ба алдагдал бага) ашигтай. Реактив чадал, асинхрон холболт, тасралтын үед чадлын удирдлага зэрэг техникийн давуу талыг тусад нь үнэл.`); }
      else if (k === "rec") { if (!S) return; const j = judge(S, S.out >= 0 || !S.g2); recRow(P.out === "n" ? "Хэвийн (N)" : CNM(+P.out), S, j); X.step(0);
        X.result(`<b>Бүртгэв:</b> ${S.it} давталт, U_min ${vtx(j)} p.u., хамгийн их ачаалал ${mtx(j)} %, алдагдал ${nf(S.loss * SB, 2)} МВт${j.vi.length ? ` — зөрчил: ${j.vi.join(", ")}` : ""}.`); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); fl.tick(dt);
      if (an >= 0) { an += dt; const k = Math.floor(an / 0.45); if (k !== aIt) { aIt = k; chart(); } if (S && aIt >= S.mh.length - 1) { an = -1; X.act("nr", { disabled: false }); chart();
        X.result(`<b>Ньютон–Рафсон:</b> ${S.conv ? `${S.it} давталтаар нийлэв` : "30 давталтад нийлсэнгүй (ачаалал хэт их — хүчдэлийн тогтворгүй муж)"}; үл тохирлын log₁₀: ${S.mh.map((m) => nf(m[1], 1)).join(" → ")} — квадрат нийлэлт${S.q2lim ? "; G2 Q хязгаарт хүрч PQ болсон тул үл тохирол нэг удаа өссөн" : ""}. Хамгийн бага хүчдэл ${nf(Math.min(...S.V), 3)} p.u., алдагдал ${nf(S.loss * SB, 2)} МВт.`); } }
      if (ci >= 0 && C) { ct += dt; if (ct >= 0.6) { ct = 0; ci++; if (ci >= C.length) n1Done(); else { S = C[ci].s; draw3d(); scr(); chart(); } } }
    },
    read() { if (!S) return []; const j = judge(S, S.out >= 0 || !S.g2); return [["U_min", nf(j.vmin, 4), "p.u."], ["Max ачаалал", nf(j.mx * 100, 0), "%"], ["Нийт алдагдал", nf(S.loss * SB, 2), "МВт"], ["Slack P", nf(S.P[0] * SB, 1), "МВт"], ["Давталт", String(S.it)], ["Компенсацын Q", devO() ? nf(S.dq, 0) : "—", "Мвар"]]; },
    busy: () => an >= 0 || ci >= 0,
    snap: () => ({ view, n1: !!C, qv: QV ? [QV.k, QV.b] : null }),
    load(s) { if (!s || an >= 0 || ci >= 0) return; let d = false; const v = lkey(s.view, ["conv", "n1", "lodf", "qv", "dc"], view);
      if (s.n1 && !C) { C = runN1(); d = true; } else if (!s.n1 && C) { C = null; d = true; }
      if (Array.isArray(s.qv)) { const k = lnum(s.qv[0], 0, 7, 0) | 0, b = lnum(s.qv[1], 2, 4, 3) | 0; if (!QV || QV.k !== k || QV.b !== b) { QV = { k, b, pts: qvCurve(k, b) }; d = true; } } else if (QV) { QV = null; d = true; }
      if (v !== view) { view = v; d = true; } if ((view === "n1" && !C) || (view === "qv" && !QV)) view = "conv"; if (d) { run(false); } },
    dispose() { ptr.off(); },
  };
};


/* ======================= sub — дэд станцын 3D: шины схем, N−1, IEC 61850, процессын шин ======================= */
M.sub = (X) => {
  const P = X.p, S = 0.75, PH = 0.3, TOP = { cb: 1.6, ds: 1.05, ct: 1.28, vt: 1.28 }, BY = 1.5, CIR = ["L1", "L2", "T1", "T2", "L3", "L4"];
  const SN = { sb: "Нэг шин, секцтэй", db: "Хоёр шин + холбогч", bh: "1½ таслуур" };
  ground(X, 16.2, 7.2, "#b9bfa8");
  const gr = X.add(X.box(15.4, 0.02, 6.4, "#a8a29e", { r: 1 }), 0, 0.05, 0); gr.receiveShadow = true;
  const mt = () => own(X, "#ffffff", { vc: true, r: 0.5, m: 0.2 });
  const cbm = imesh(X, gCBpole(X, S), mt(), 27), dsm = imesh(X, gDSpole(X, S), mt(), 72), ctm = imesh(X, gCT(X, S), mt(), 27), vtm = imesh(X, gCT(X, S * 0.95), mt(), 6);
  const bld = imesh(X, boxG(0.6 * S, 0.035, 0.05), own(X, "#d1d5db", { m: 0.8, r: 0.3 }), 72), post = imesh(X, insG(BY - 0.06, 0.035, 6), own(X, PORC, { r: 0.5 }), 40);
  const bus = imesh(X, (() => { const g = new T.CylinderGeometry(0.045, 0.045, 1, 10); g.rotateZ(Math.PI / 2); return g; })(), own(X, "#cbd5e1", { m: 0.85, r: 0.25 }), 12);
  const gan = imesh(X, kit(X, [[bar([-0.75, 0, 0], [-0.75, 2.1, 0], 0.04), GALV], [bar([0.75, 0, 0], [0.75, 2.1, 0], 0.04), GALV], [bar([-0.85, 2.05, 0], [0.85, 2.05, 0], 0.035), GALV], [bar([-0.75, 1.2, 0], [0.75, 2.05, 0], 0.012), GALV]]), mt(), 8);
  const kio = imesh(X, gCab(X, 0.45, 0.8, 0.35, "#e2e8f0"), mt(), 10), mu = imesh(X, boxG(0.22, 0.18, 0.14), own(X, "#0ea5e9", { r: 0.4, e: "#0369a1", ei: 0.3 }), 15);
  const xg = gXfmr(X, 0.62), xf = [0, 1].map(() => { const m = new T.Mesh(xg, own(X, "#ffffff", { vc: true, r: 0.5, m: 0.3 })); m.castShadow = true; X.g.add(m); return m; });
  const house = X.add(X.box(2.0, 1.1, 1.0, "#e7e5e4", { r: 0.8 }), 6.9, 0.05, 2.7); X.tag(house, "Релейн байр: станцын шин (IEC 61850-8-1 MMS/GOOSE), SCADA шлюз, GPS цаг (PTP)");
  const cnd = segs(X, 900), fib = segs(X, 60), ptr = ptrTrack(X), wl = wall(X, 5.6, 2.3, -4.6, 2.75, -3.45, { leg: true });
  X.tag(wl.scr.mesh, "IEC 61850 SCL / N−1 дэлгэц");
  const cW = X.col("#ffffff"), cOpen = X.col("#fbbf24"), cF = X.col("#ef4444"), cSel = X.col("#38bdf8"), cC = X.col("#64748b"), cLost = X.col("#ef4444"), cFib = X.col("#f97316");
  const lbls = []; for (let i = 0; i < 7; i++) lbls.push(X.label("", [0, -10, 0]));

  let L = null, sel = -1, cont = [], ci = -1, ct = 0, st = null, tourI = 0;
  const LNT = { cb: ["XCBR1 — таслуур (Pos, BlkOpn, OpCnt)", "CSWI1 — удирдлага (SBO, Pos.ctlVal)", "CILO1 — блоклол (EnaOpn, EnaCls)", "RBRF1 — 50BF (OpEx)"], ds: ["XSWI1 — салгуур (Pos, SwTyp)", "CSWI2 — удирдлага", "CILO2 — блоклол"], ct: ["TCTR1..3 — гүйдлийн трансформатор (Amp — SV)", "MMXU1 — хэмжилт (A, TotW, TotVAr, Hz)", "PTOC1 — 50/51 хэт гүйдэл (Str, Op)", "PDIF1 — 87 дифференциал"], vt: ["TVTR1..3 — хүчдэлийн трансформатор (Vol — SV)", "MMXU2 — хэмжилт (PhV, PPV)", "PTUV1/PTOV1 — 27/59"] };
  // схемийн байршил: devs {t, id, x, z, ry, bay}, bus {x0, x1, z, id}, gan/xf/ct, cond (фазын полилинийн дараалал)
  function layout(sc) {
    const D = [], B = [], G = [], XF = [], C = [], K = [], add = (t, id, x, z, ry, bay) => (D.push({ t, id, x, z, ry, bay }), D.length - 1);
    if (sc === "bh") {
      [-4.5, 0, 4.5].forEach((x, d) => {
        const n = `D${d + 1}`, up = [CIR[[0, 1, 3][d]], CIR[[2, 4, 5][d]]], seq = [["ds", "a1", -2.25], ["cb", "a", -1.7], ["ds", "a2", -1.15], ["tee", 0, -0.75], ["ds", "m1", -0.4], ["cb", "m", 0], ["ds", "m2", 0.4], ["tee", 1, 0.75], ["ds", "b1", 1.15], ["cb", "b", 1.7], ["ds", "b2", 2.25]];
        const ch = [[x, -2.7]]; for (const [t, id, z] of seq) { if (t === "tee") { ch.push([x, z]); const sx = id ? 1 : -1, cn = up[id]; add("ds", `Q9-${cn}`, x + sx * 0.85, z, Math.PI / 2, cn); if (cn[0] === "T") XF.push([x + sx * 1.85, z, cn]); else { G.push([x + sx * 1.7, z, Math.PI / 2]); add("vt", `CVT-${cn}`, x + sx * 1.3, z + 0.55, 0, cn); } C.push({ seq: [[x, z, 1.25], [x + sx * 0.85, z, TOP.ds], [x + sx * 1.6, z, 1.9]], ax: "z" }); K.push([x + sx * 1.1, z - 0.7 * sx]); continue; }
          add(t, `Q${t === "cb" ? "0" : "S"}-${n}${id}`, x, z, 0, t === "cb" ? `${n} (${id === "m" ? "дунд" : id === "a" ? "1-р шин тал" : "2-р шин тал"})` : n); ch.push([x, z]); }
        ch.push([x, 2.7]); C.push({ seq: ch.map(([xx, zz], k) => [xx, zz, k === 0 || k === ch.length - 1 ? BY : 1.25]), ax: "x" });
      });
      B.push({ x0: -5.4, x1: 5.4, z: -2.7, id: "BB1" }, { x0: -5.4, x1: 5.4, z: 2.7, id: "BB2" });
    } else {
      const xs = CIR.map((_, b) => -6 + b * 2.0), zb = sc === "db" ? [-1.4, -2.3] : [-1.6];
      xs.forEach((x, b) => { const cn = CIR[b], sec = b < 3 ? 0 : 1, bb = sc === "db" ? b % 2 : 0;
        if (sc === "db") { add("ds", `Q1-${cn}`, x - 0.0, -0.75, 0, cn); add("ds", `Q2-${cn}`, x + 0.0, -1.85, 0, cn); } else add("ds", `Q1-${cn}`, x, -0.6, 0, cn);
        add("cb", `Q0-${cn}`, x, 0.35, 0, cn); add("ct", `T1-${cn}`, x, 1.15, 0, cn); add("ds", `Q9-${cn}`, x, 1.95, 0, cn);
        if (cn[0] === "T") XF.push([x, 2.75, cn]); else { G.push([x, 2.75, 0]); add("vt", `CVT-${cn}`, x + 0.75, 2.4, 0, cn); }
        K.push([x + 0.75, 0.8]); void sec; void bb;
        C.push({ seq: sc === "db" ? [[x, zb[0], BY], [x, -0.75, TOP.ds], [x, 0.35, TOP.cb], [x, 1.15, TOP.ct], [x, 1.95, TOP.ds], [x, 2.75, 1.95]] : [[x, zb[0], BY], [x, -0.6, TOP.ds], [x, 0.35, TOP.cb], [x, 1.15, TOP.ct], [x, 1.95, TOP.ds], [x, 2.75, 1.95]], ax: "x" });
        if (sc === "db") C.push({ seq: [[x, zb[1], BY], [x, -1.85, TOP.ds], [x, -0.75, TOP.ds]], ax: "x" }); });
      if (sc === "sb") { B.push({ x0: -6.5, x1: -1.45, z: -1.6, id: "A" }, { x0: -0.55, x1: 4.5, z: -1.6, id: "B" }); add("cb", "Q0-секц", -1.0, -1.6, Math.PI / 2, "Секц"); K.push([-1.0, -0.9]); }
      else { B.push({ x0: -6.5, x1: 6.8, z: -1.4, id: "BB1" }, { x0: -6.5, x1: 6.8, z: -2.3, id: "BB2" }); add("ds", "Q1-холб", 6.2, -0.75, 0, "Холбогч"); add("ds", "Q2-холб", 6.6, -1.85, 0, "Холбогч"); add("cb", "Q0-холб", 6.4, -0.1, 0, "Холбогч");
        C.push({ seq: [[6.2, -1.4, BY], [6.2, -0.75, TOP.ds], [6.4, -0.1, TOP.cb], [6.6, -0.75, 1.3], [6.6, -1.85, TOP.ds], [6.6, -2.3, BY]], ax: "x" }); K.push([5.6, 0.2]); }
    }
    return { D, B, G, XF, C, K };
  }
  function build() {
    L = layout(P.sc); const D = L.D; let nc = 0, nd = 0, nt = 0, nv = 0; L.map = { cb: [], ds: [], ct: [], vt: [] };
    D.forEach((d, i) => { const along = d.ry ? "z" : "x"; for (let p = 0; p < 3; p++) { const o = (p - 1) * PH, x = d.x + (along === "x" ? o : 0), z = d.z + (along === "z" ? o : 0);
      if (d.t === "cb") { put(cbm, nc, x, 0.05, z); L.map.cb[nc++] = i; } else if (d.t === "ds") { put(dsm, nd, x, 0.05, z, 1, 1, 1, d.ry); L.map.ds[nd] = i; d.bl = d.bl || []; d.bl[p] = nd; nd++; } else if (d.t === "ct") { put(ctm, nt, x, 0.05, z); L.map.ct[nt++] = i; } else if (d.t === "vt" && p === 1) { put(vtm, nv, x, 0.05, z); L.map.vt[nv++] = i; } } });
    for (let k = nc; k < 27; k++) hide(cbm, k); for (let k = nd; k < 72; k++) { hide(dsm, k); hide(bld, k); } for (let k = nt; k < 27; k++) hide(ctm, k); for (let k = nv; k < 6; k++) hide(vtm, k);
    L.B.forEach((b, k) => { for (let p = 0; p < 3; p++) put(bus, k * 3 + p, (b.x0 + b.x1) / 2, BY + 0.05 + p * 0.0, b.z + (p - 1) * PH, b.x1 - b.x0, 1, 1); });
    for (let k = L.B.length * 3; k < 12; k++) hide(bus, k);
    let np = 0; L.B.forEach((b) => { for (let x = b.x0 + 0.3; x <= b.x1 - 0.2 && np < 40; x += 2.0) for (let p = 0; p < 3 && np < 40; p++) put(post, np++, x, 0.05, b.z + (p - 1) * PH); }); for (; np < 40; np++) hide(post, np);
    L.G.forEach(([x, z, ry], k) => put(gan, k, x, 0.05, z, 1, 1, 1, ry)); for (let k = L.G.length; k < 8; k++) hide(gan, k);
    xf.forEach((m, k) => { const q = L.XF[k]; m.visible = !!q; if (q) m.position.set(q[0], 0.05, q[1]); });
    L.K.forEach(([x, z], k) => put(kio, k, x, 0.05, z)); for (let k = L.K.length; k < 10; k++) hide(kio, k);
    [cbm, dsm, ctm, vtm, bus, post, gan, kio].forEach((m) => (m.instanceMatrix.needsUpdate = true));
    const ex = []; L.D.forEach((d) => { if (d.t === "ds" && d.id.startsWith("Q9")) ex.push([d.x + (d.ry ? 0 : 0), d.z, d.bay]); });
    lbls.forEach((l, k) => { if (k < ex.length) { l.show(true); l.pos = [ex[k][0], 2.5, ex[k][1] + (P.sc === "bh" ? 0 : 0.6)]; setL(l, ex[k][2]); l.el.style.color = ""; } else l.show(false); });
    sel = -1; st = { open: norm(), fault: -1, lost: new Set() }; paint(); svdraw();
  }
  // төлөвийн өнгө, DS ирний байрлал, дамжуулагч
  function paint() {
    const D = L.D, col = (i) => i === st.fault ? cF : st.open.has(i) ? cOpen : i === sel ? cSel : cW;
    L.map.cb.forEach((i, k) => cbm.setColorAt(k, col(i))); L.map.ct.forEach((i, k) => ctm.setColorAt(k, col(i))); L.map.vt.forEach((i, k) => vtm.setColorAt(k, col(i)));
    L.map.ds.forEach((i, k) => { dsm.setColorAt(k, col(i)); const d = D[i], p = d.bl.indexOf(k), o = (p - 1) * PH, x = d.x + (d.ry ? 0 : o), z = d.z + (d.ry ? o : 0), opn = st.open.has(i);
      put(bld, k, x, (0.8 + 0.6) * S + 0.02, z, 1, 1, 1, (d.ry || 0) + Math.PI / 2 + (opn ? Math.PI / 2 * 0.9 : 0)); });
    [cbm, dsm, ctm, vtm].forEach((m) => { if (m.instanceColor) m.instanceColor.needsUpdate = true; }); bld.instanceMatrix.needsUpdate = true;
    cnd.begin(); for (const c of L.C) { for (let p = 0; p < 3; p++) { const o = (p - 1) * PH, pts = c.seq.map(([x, z, y]) => c.ax === "x" ? [x + o, y, z] : [x, y, z + o]); cnd.curve(pts, cC); } }
    for (const b of L.B) for (let p = 0; p < 3; p++) { const lost = st.lost.has(b.id); if (lost) cnd.seg([b.x0, BY + 0.12, b.z + (p - 1) * PH], [b.x1, BY + 0.12, b.z + (p - 1) * PH], cLost); }
    cnd.end();
  }
  // SV ачаалал: MU тоо × түүвэрлэлт × фрейм
  const isMU = (d) => d.t === "ct" || d.t === "vt" || (P.sc === "bh" && d.t === "cb");
  function svmu() {
    const n = L.D.filter(isMU).length, fs = { "80": 4000, "96": 4800, "256": 12800 }[P.sv] || 4000, asdu = P.sv === "256" ? 8 : 1;
    const mbps = n * fs / asdu * (186 + (asdu - 1) * 64) * 8 / 1e6, link = +P.link || 100; return { n, fs, mbps, link, util: mbps / link * 100 };
  }
  function svdraw() {
    fib.begin(); let k = 0; L.D.forEach((d) => { if (isMU(d) && k < 15) { put(mu, k, d.x + 0.35, 0.05, d.z - 0.2); fib.seg([d.x + 0.35, 0.12, d.z - 0.2], [6.9, 0.12, 2.2], cFib); k++; } }); for (; k < 15; k++) hide(mu, k); fib.end(); mu.instanceMatrix.needsUpdate = true;
    mu.visible = fib.ln.visible = !!P.pb;
  }
  // хэвийн төлөв: хоёр шинд хэлхээг ээлжлэн (тэгш — BB1, сондгой — BB2)
  function norm() { const o = new Set(); if (P.sc === "db") L.D.forEach((d, i) => { const b = CIR.indexOf(d.bay); if (b >= 0 && ((b % 2 === 0 && d.id.startsWith("Q2")) || (b % 2 === 1 && d.id.startsWith("Q1")))) o.add(i); }); return o; }
  // N−1 тохиолдлууд (сургалтын хялбаршуулсан дүрэм)
  function contingencies() {
    const sc = P.sc, D = L.D, id = (s) => D.findIndex((d) => d.id === s), cbOf = (cn) => id(`Q0-${cn}`), r = [];
    if (sc === "sb") {
      r.push({ n: "Шин A-гийн гэмтэл (87B)", f: -1, bus: "A", trip: ["L1", "L2", "T1"].map(cbOf).concat([id("Q0-секц")]), lost0: ["L1", "L2", "T1"], lost1: ["L1", "L2", "T1"] });
      r.push({ n: "L1 шугамын гэмтэл, Q0-L1 гацсан (50BF)", f: cbOf("L1"), bus: "A", trip: ["L2", "T1"].map(cbOf).concat([id("Q0-секц")]), lost0: ["L1", "L2", "T1"], lost1: ["L1"] });
      r.push({ n: "Секцийн таслуурын дотоод гэмтэл", f: id("Q0-секц"), bus: "AB", trip: CIR.map(cbOf), lost0: CIR.slice(), lost1: [] });
      r.push({ n: "Q0-L3 таслуурын төлөвлөгөөт засвар", f: -1, bus: "", trip: [cbOf("L3")], lost0: ["L3"], lost1: ["L3"] });
    } else if (sc === "db") {
      const on1 = CIR.filter((_, b) => b % 2 === 0);
      r.push({ n: "BB1 шины гэмтэл (87B)", f: -1, bus: "BB1", trip: on1.map(cbOf).concat([id("Q0-холб")]), lost0: on1, lost1: [] });
      r.push({ n: "L1 шугамын гэмтэл, Q0-L1 гацсан (50BF)", f: cbOf("L1"), bus: "BB1", trip: ["T1", "L3"].map(cbOf).concat([id("Q0-холб")]), lost0: on1, lost1: ["L1"] });
      r.push({ n: "Холбогч таслуурын дотоод гэмтэл", f: id("Q0-холб"), bus: "BB1BB2", trip: CIR.map(cbOf), lost0: CIR.slice(), lost1: [] });
      r.push({ n: "Q0-L3 таслуурын төлөвлөгөөт засвар", f: -1, bus: "", trip: [cbOf("L3")], lost0: ["L3"], lost1: ["L3"] });
    } else {
      const q = (s) => id(`Q0-${s}`);
      r.push({ n: "BB1 шины гэмтэл (87B)", f: -1, bus: "BB1", trip: [q("D1a"), q("D2a"), q("D3a")], lost0: [], lost1: [] });
      r.push({ n: "L1 шугамын гэмтэл, дунд таслуур Q0-D1m гацсан (50BF)", f: q("D1m"), bus: "", trip: [q("D1a"), q("D1b")], lost0: ["L1", "T1"], lost1: ["L1"] });
      r.push({ n: "Q0-D2m дунд таслуурын дотоод гэмтэл", f: q("D2m"), bus: "", trip: [q("D2a"), q("D2b")], lost0: ["L2", "L3"], lost1: [] });
      r.push({ n: "Q0-D2m таслуурын төлөвлөгөөт засвар", f: -1, bus: "", trip: [q("D2m")], lost0: [], lost1: [] });
    }
    return r;
  }
  // жилийн хүлээгдэх тасралт (хэлхээ·цаг/жил) — сургалтын λ
  function reli(sc) {
    const lbb = +P.lbb, lcb = +P.lcb, ts = +P.tsw, rc = 30, rb = 10, ps = 0.01, lln = 0.8, tm = 8;
    const ncb = sc === "bh" ? 9 : 7, nds = sc === "bh" ? 24 : sc === "db" ? 20 : 14;
    let un = 0, pl = 0; if (sc === "sb") { un = 2 * lbb * 3 * rb + 6 * lcb * (3 * ts + rc) + lcb * 6 * ts + 4 * lln * ps * 2 * ts; pl = 6 * tm; }
    else if (sc === "db") { un = 2 * lbb * 3 * ts + 6 * lcb * (3 * ts + rc) + lcb * 6 * ts + 4 * lln * ps * 2 * ts; pl = 6 * tm; }
    else { un = 6 * lcb * ts + 3 * lcb * 2 * ts + 4 * lln * ps * 0.5 * ts; pl = 0; }
    return { ncb, nds, un, pl, cost: ncb * 1 + nds * 0.15 };
  }
  function scr() {
    const R = reli(P.sc), sv = svmu(), d = sel >= 0 ? L.D[sel] : null, c = ci >= 0 ? cont[ci] : null;
    wl.scr.set((g, Wd, Hd) => {
      txt(g, `${SN[P.sc]} · ${R.ncb} таслуур, ${R.nds} салгуур · өртгийн индекс ${nf(R.cost, 1)}`, 20, 26, { f: F(21, 800), c: "#93c5fd", mw: Wd - 40 });
      kv(g, [["Төлөвлөгдөөгүй тасралт", `${nf(R.un, 2)} хэлхээ·ц/жил`, "#fde68a"], ["Төлөвлөгөөт (засвар)", `${nf(R.pl, 0)} хэлхээ·ц/жил`], [`SV: ${sv.n} MU × ${sv.fs} Гц`, `${nf(sv.mbps, 1)} Мбит/с = ${nf(sv.util, 0)} % (${sv.link} Мбит/с)`, sv.util > 60 ? "#fca5a5" : "#86efac"]], 20, 66, 560, 32, 18);
      if (c) { txt(g, `N−1: ${c.n}`, 20, 176, { f: F(19, 800), c: "#fca5a5", mw: Wd - 40 }); txt(g, `Цэвэрлэх үед тасарсан: ${c.lost0.length ? c.lost0.join(", ") : "байхгүй"} · сэлгэсний дараа: ${c.lost1.length ? c.lost1.join(", ") : "бүгд сэргэв"}`, 20, 206, { f: F(18, 700), c: "#e2e8f0", mw: Wd - 40 }); }
      if (d) { txt(g, `SCL: E1${d.bay.replace(/\W/g, "").slice(0, 4)}_BCU / LD0 / ${d.id}`, 20, 250, { f: F(19, 800), c: "#86efac", mw: Wd - 40 }); (LNT[d.t] || []).forEach((s, k) => txt(g, "• " + s, 30, 282 + k * 28, { f: F(17, 700), c: "#cbd5e1", mw: Wd - 60 }));
        txt(g, d.t === "cb" ? `Pos.stVal = ${st.open.has(sel) ? "off (01)" : "on (10)"}, q = good, t = UTC (PTP)` : d.t === "ds" ? `Pos.stVal = ${st.open.has(sel) ? "off" : "on"}, SwTyp = Disconnector` : "SV: 9-2LE, smpSynch = global (1588)", 30, Hd - 20, { f: F(17, 700), c: "#fde68a", mw: Wd - 60 }); }
      else if (!c) txt(g, "3D дээр таслуур, салгуур, ГТ, ХТ-ыг дарж логик зангилааг харна", 20, 260, { f: F(18, 700), c: "#94a3b8", mw: Wd - 40 });
    });
  }
  function pickDev(kind, im) { const h = ptr.hit(im); if (!h || !L) return; const i = L.map[kind][h.instanceId]; if (i == null) return; sel = i; const d = L.D[i]; paint(); scr(); X.step(3); X.note(`${d.id} (${d.bay}): ${(LNT[d.t] || [])[0] || ""}`); }
  X.tag(cbm, "SF6 таслуур Q0 — дарж IEC 61850 XCBR/CSWI-г харах", () => pickDev("cb", cbm)); X.tag(dsm, "Салгуур Q1/Q2/Q9 — XSWI", () => pickDev("ds", dsm)); X.tag(ctm, "Гүйдлийн трансформатор — TCTR, MMXU, PTOC", () => pickDev("ct", ctm)); X.tag(vtm, "Багтаамжийн хүчдэлийн трансформатор (CVT) — TVTR", () => pickDev("vt", vtm));
  X.tag(kio, "Хашааны (bay) IED шүүгээ: BCU + хамгаалалт, GOOSE"); X.tag(mu, "Merging unit (IEC 61869-9 / 9-2LE): аналог → SV"); X.tag(bus, "Цуглуулах шин (хоолойн дамжуулагч)"); X.tag(gan, "Шугамын портал"); xf.forEach((m) => X.tag(m, "Хүчний трансформатор 220/35 кВ"));
  function showC(k) {
    ci = k; const c = cont[k]; st.open = norm(); c.trip.forEach((i) => { if (i >= 0) st.open.add(i); }); st.fault = c.f; st.lost = new Set(c.bus ? (c.bus === "AB" ? ["A", "B"] : c.bus === "BB1BB2" ? ["BB1", "BB2"] : [c.bus]) : []); paint(); scr();
    lbls.forEach((l) => { const t = l._s || ""; const nm = t.split(" ")[0]; if (nm) l.el.style.color = c.lost0.includes(nm) ? "#dc2626" : ""; });
  }
  function rowC(c) { X.row([SN[P.sc], c.n, c.trip.length, c.lost0.length, c.lost1.length, c.lost0.join(", ") || "—"]); }

  return {
    title: "Дэд станцын 3D: шины схем ба N−1 найдвартай байдал, IEC 61850 логик зангилаа, SCL, процессын шин (SV)",
    goal: "220 кВ-ын задгай (AIS) дэд станцын <b>нэг шин (секцтэй), хоёр шин + холбогч, 1½ таслуурын</b> схемийг 3D-ээр угсарч харьцуулах; шины гэмтэл, таслуур гацах (50BF), таслуурын засвар зэрэг <b>N−1 тохиолдолд</b> тасрах хэлхээг тоолж жилийн хүлээгдэх тасралтыг тооцох; тоног төхөөрөмжийг дарж <b>IEC 61850</b> логик зангилаа (XCBR, XSWI, TCTR, TVTR, MMXU, PTOC), SCL замыг таних; процессын шины <b>SV</b> урсгалын ачааллыг тооцох.",
    kit: ["6 хэлхээ: L1–L4 (220 кВ шугам), T1–T2 (220/35 кВ)", "SF6 таслуур, төвөөс нээгддэг салгуур, ГТ, CVT, хоолойн шин", "Хашааны IED шүүгээ, релейн байр, merging unit", "SCL / N−1 дэлгэц"],
    theory: "<p><b>Шины схем:</b> нэг шин — хямд, шины гэмтэлд секцийн бүх хэлхээ засвар дуустал тасарна; хоёр шин + холбогч — шины гэмтлийн дараа хэлхээг эрүүл шинд сэлгэж (t<sub>сэлг</sub>) сэргээнэ; 1½ таслуур — 2 хэлхээнд 3 таслуур, шины гэмтэл ба таслуурын засвар хэлхээ тасалдуулахгүй. Хүлээгдэх тасралт U = Σ λ<sub>k</sub>·(n<sub>0</sub>·t<sub>сэлг</sub> + n<sub>1</sub>·r<sub>k</sub>) [хэлхээ·ц/жил]; λ, r — сургалтын утга (шин 0.02, таслуур 0.006 /жил, гацах магадлал 0.01, засвар 30 ц).</p>" +
      "<p><b>IEC 61850:</b> IED → логик төхөөрөмж (LD) → логик зангилаа (LN: XCBR, XSWI, CSWI, CILO, TCTR, TVTR, MMXU, PTOC, PDIF, RBRF) → өгөгдлийн объект (Pos) → атрибут (stVal, q, t). SCL (IEC 61850-6): SSD (схем), ICD/CID (IED), SCD (станц) — нэг загвараас тохиргоо үүснэ. <b>Процессын шин:</b> merging unit нь ГТ/ХТ-ын түүврийг SV (9-2LE: 80 түүвэр/үе → 4000 фрейм/с, ~186 байт) болгон multicast-аар дамжуулна; ачаалал = N<sub>MU</sub>·f<sub>s</sub>·байт·8.</p>",
    safety: "Салгуурыг ачаалалтай гүйдлээр сэлгэхгүй — эхлээд таслуурыг тасална (блоклол CILO); засварын өмнө хоёр талаас харагдахуйц салгаж, газардуулж, хүчдэлгүйг шалгана. 220 кВ-ын аюулгүй зай, хашааны дүрэм, SF6 хийн даралтын дохиоллыг мөрд. Процессын шинд VLAN, multicast шүүлтүүр, PTP цагийн синхрончлол шаардлагатай.",
    steps: ["Нэг шины схемийг угсарч N−1 тохиолдлуудыг гүйлгэ", "Хоёр шин + холбогч схемтэй харьцуул", "1½ таслуурын схемд шины гэмтэл, таслуурын засварын нөлөөг шалга", "Таслуур, салгуур, ГТ-ыг дарж IEC 61850 LN, SCL замыг тодорхойл", "Процессын шины SV ачааллыг 100 / 1000 Мбит/с холбоосоор үнэл", "Найдвартай байдал ба өртгийг харьцуулсан дүгнэлт гарга"],
    params: [
      { k: "sc", n: "Шины схем", opts: [["sb", "Нэг шин, секцтэй"], ["db", "Хоёр шин + холбогч"], ["bh", "1½ таслуур"]], v: "sb" },
      { k: "lbb", n: "Шины гэмтлийн давтамж λ_ш", u: "/жил", min: 0.005, max: 0.1, step: 0.005, v: 0.02 },
      { k: "lcb", n: "Таслуурын гэмтлийн давтамж λ_т", u: "/жил", min: 0.002, max: 0.03, step: 0.001, v: 0.006 },
      { k: "tsw", n: "Сэлгэлтийн хугацаа", u: "ц", min: 0.25, max: 4, step: 0.25, v: 1 },
      { k: "pb", n: "Процессын шин (merging unit) харуулах", bool: true, v: true },
      { k: "sv", n: "SV түүвэрлэлт", opts: [["80", "9-2LE хамгаалалт: 80/үе (4000 Гц)"], ["96", "IEC 61869-9: 4800 Гц"], ["256", "Хэмжилт: 256/үе (12.8 кГц, 8 ASDU)"]], v: "80" },
      { k: "link", n: "Процессын шины холбоос", opts: [["100", "100 Мбит/с"], ["1000", "1 Гбит/с"]], v: "100" },
    ],
    actions: [{ k: "n1", n: "N−1 тохиолдлуудыг гүйлгэх", pri: true, icon: "play" }, { k: "cmp", n: "Гурван схемийг харьцуулах", icon: "board" }, { k: "tour", n: "Дараагийн хашаа (аялал)", icon: "eye" }, { k: "sv", n: "SV ачаалал тооцох", icon: "zap" }, { k: "clr", n: "Хэвийн төлөв", icon: "reset" }],
    chart: { x: "Схем", y: "Хүлээгдэх тасралт, хэлхээ·ц/жил", type: "line", series: [{ n: "U" }] },
    cols: ["Схем", "Тохиолдол", "Тасарсан таслуур", "Тасарсан хэлхээ (эхэнд)", "Сэлгэсний дараа", "Хэлхээ"],
    view: { pos: [1.2, 9.4, 12.6], target: [0.4, 0.9, -0.4] },
    reset() { ci = -1; ct = 0; build(); cont = contingencies(); scr(); X.bars(null); X.result(null); },
    onParam(k) { if (k === "sc") { ci = -1; build(); cont = contingencies(); } else if (k === "pb" || k === "sv" || k === "link") svdraw(); scr(); },
    onAction(k) {
      if (k === "n1") { cont = contingencies(); ct = 0; showC(0); rowC(cont[0]); X.act("n1", { disabled: true }); X.step(P.sc === "sb" ? 0 : P.sc === "db" ? 1 : 2); }
      else if (k === "cmp") { const R = ["sb", "db", "bh"].map((s) => [s, reli(s)]); X.chartCfg({ x: "Схем", y: "Хэлхээ·ц/жил", type: "line", series: [{ n: "U" }], lines: [] });
        X.bars(R.flatMap(([s, r]) => [[`${SN[s]} — төлөвлөгдөөгүй`, +r.un.toFixed(3), "#dc2626"], [`${SN[s]} — засвар`, +r.pl.toFixed(1), "#f59e0b"]])); X.step(5);
        X.result(`<b>Харьцуулалт (хэлхээ·ц/жил):</b> ${R.map(([s, r]) => `${SN[s]}: ${nf(r.un, 2)} + засвар ${nf(r.pl, 0)}, ${r.ncb} таслуур`).join("; ")}. 1½ таслуурын схем ${nf(R[2][1].ncb / R[0][1].ncb * 100 - 100, 0)} %-иар илүү таслууртай боловч шины гэмтэл, таслуурын засвар хэлхээ тасалдуулахгүй — 220 кВ-ын системийн чухал зангилаанд сонгогдоно.`); }
      else if (k === "tour") { const pts = L.D.filter((d) => d.t === "cb"); const d = pts[(tourI++) % pts.length]; X.look([d.x, 1.0, d.z], 6); sel = L.D.indexOf(d); paint(); scr(); X.step(3); X.note(`${d.id} — ${d.bay}`); }
      else if (k === "sv") { const sv = svmu(); X.step(4); X.row([SN[P.sc], `SV ${sv.fs} Гц`, "—", "—", "—", `${sv.n} MU, ${nf(sv.mbps, 1)} Мбит/с (${nf(sv.util, 0)} %)`]);
        X.result(`<b>Процессын шин:</b> ${sv.n} merging unit × ${sv.fs} Гц → ${nf(sv.mbps, 1)} Мбит/с, ${sv.link} Мбит/с холбоосын ${nf(sv.util, 0)} %. ${sv.util > 60 ? "Хэт их — 1 Гбит/с, VLAN-аар хуваах эсвэл хашаа тус бүрт тусдаа процессын шин хэрэгтэй." : "Хангалттай нөөцтэй; GOOSE ба PTP-д зурвас үлдэнэ."}`); }
      else if (k === "clr") { ci = -1; X.act("n1", { disabled: false }); st = { open: norm(), fault: -1, lost: new Set() }; paint(); scr(); lbls.forEach((l) => (l.el.style.color = "")); }
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05);
      if (ci >= 0 && cont.length) { ct += dt; if (ct > 1.6) { ct = 0; if (ci + 1 < cont.length) { showC(ci + 1); rowC(cont[ci]); } else { ci = -1; X.act("n1", { disabled: false }); const R = reli(P.sc); X.result(`<b>${SN[P.sc]} — N−1:</b> ${cont.map((c) => `${c.n}: ${c.lost0.length} хэлхээ тасарч, ${c.lost1.length} нь сэлгэсний дараа ч тасархай`).join("; ")}. Жилийн хүлээгдэх тасралт ${nf(R.un, 2)} хэлхээ·ц, засварын ${nf(R.pl, 0)} хэлхээ·ц.`); } } }
      if (st && st.fault >= 0) { const on = (performance.now() / 300 | 0) % 2; const k = L.map.cb.indexOf(st.fault); if (k >= 0) { cbm.setColorAt(k, on ? cF : cW); cbm.setColorAt(k + 1, on ? cF : cW); cbm.setColorAt(k + 2, on ? cF : cW); if (cbm.instanceColor) cbm.instanceColor.needsUpdate = true; } } },
    read() { if (!L) return []; const R = reli(P.sc), sv = svmu(); return [["Схем", SN[P.sc]], ["Таслуур / салгуур", `${R.ncb} / ${R.nds}`], ["Төлөвлөгдөөгүй тасралт", nf(R.un, 2), "хэлхээ·ц/жил"], ["Засварын тасралт", nf(R.pl, 0), "хэлхээ·ц/жил"], ["SV ачаалал", nf(sv.mbps, 1), "Мбит/с"], ["Сонгосон", sel >= 0 ? L.D[sel].id : "—"]]; },
    busy: () => ci >= 0,
    snap: () => ({ sel, ci }),
    load(s) { if (!s || !L) return; const ns = Number.isInteger(+s.sel) ? clamp(+s.sel | 0, -1, L.D.length - 1) : -1; if (ns !== sel) { sel = ns; paint(); scr(); } },
    dispose() { ptr.off(); },
  };
};

/* ======================= grid — агрегатор, үнэд суурилсан эрэлтийн хариу, виртуал цахилгаан станц ======================= */
M.grid = (X) => {
  const P = X.p, N = 300, NT = 96, DT = 0.25, NH = 30, TN = { flat: "Нэг тариф", tou: "TOU (3 бүс)", cpp: "CPP (оргилын үйл явдал)", rtp: "RTP (цагийн үнэ)" };
  const hh = (h) => 0.55 + 0.35 * Math.exp(-((h - 8) ** 2) / 3) + 0.95 * Math.exp(-((h - 19.5) ** 2) / 5) + 0.25 * Math.exp(-((h - 13) ** 2) / 8) - 0.15 * Math.exp(-((h - 3.5) ** 2) / 4);
  ground(X, 16.2, 7.2, "#c7d2b4");
  // хороолол: байшин (30, нэг бүр 10 айлыг төлөөлнө), цонхны гэрэл, EV, батарей, трансформатор, агрегаторын төв
  const hp = []; { const r = rng(3); for (let i = 0; i < NH; i++) { const row = i / 10 | 0, col = i % 10; hp.push([-2.4 + col * 1.0 + (r() - 0.5) * 0.2, row === 0 ? -1.5 : row === 1 ? 0.2 : 1.9]); } }
  const hs = imesh(X, gHouse(X, 0.62, 0.42, 0.5), own(X, "#ffffff", { vc: true, r: 0.7 }), NH); hp.forEach(([x, z], i) => put(hs, i, x, 0.05, z)); hs.instanceMatrix.needsUpdate = true;
  const win = imesh(X, (() => { const g = new T.PlaneGeometry(0.4, 0.14); g.translate(0, 0.25, 0.26); return g; })(), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), NH); hp.forEach(([x, z], i) => put(win, i, x, 0.05, z)); win.instanceMatrix.needsUpdate = true; win.castShadow = false;
  const car = imesh(X, kit(X, [[boxG(0.42, 0.12, 0.22, 0, 0.04), "#e5e7eb"], [boxG(0.24, 0.09, 0.2, -0.03, 0.16), "#93c5fd"], ...[-0.13, 0.13].flatMap((x) => [-0.11, 0.11].map((z) => { const g = new T.CylinderGeometry(0.05, 0.05, 0.03, 10); g.rotateX(Math.PI / 2); g.translate(x, 0.05, z); return [g, "#111827"]; }))]), own(X, "#ffffff", { vc: true, r: 0.4 }), 10);
  const chg = imesh(X, boxG(0.08, 0.32, 0.08), own(X, "#ffffff", { r: 0.4, e: "#ffffff", ei: 0.35 }), 10), bat = imesh(X, boxG(0.18, 0.3, 0.12), own(X, "#ffffff", { r: 0.5, e: "#ffffff", ei: 0.3 }), 10);
  for (let k = 0; k < 10; k++) { const [x, z] = hp[k * 3 + 1]; put(car, k, x + 0.42, 0.05, z + 0.55, 1, 1, 1, Math.PI / 2); put(chg, k, x + 0.2, 0.05, z + 0.38); const [bx, bz] = hp[k * 3 + 2]; put(bat, k, bx + 0.38, 0.05, bz - 0.1); }
  [car, chg, bat].forEach((m) => (m.instanceMatrix.needsUpdate = true));
  X.tag(hs, "Айл өрхүүд (1 байшин = 10 хэрэглэгч, ухаалаг тоолуур, гэрийн энергийн менежмент)"); X.tag(car, "Цахилгаан машин (7 кВт цэнэглэгч)"); X.tag(chg, "EV цэнэглэгч — ногоон: цэнэглэж буй"); X.tag(bat, "Гэрийн батарей 10 кВт·ц / 5 кВт — ногоон: цэнэглэх, улбар: өгөх");
  const pole = new T.Mesh(gXfmr(X, 0.5), own(X, "#ffffff", { vc: true, r: 0.5, m: 0.3 })); X.add(pole, -4.0, 0.05, 0.2); X.tag(pole, "10/0.4 кВ дэд станц — хорооллын фидерийн толгой (PCC)");
  const cc = X.add(X.box(2.2, 1.6, 1.5, "#cbd5e1", { r: 0.7 }), -6.4, 0.05, -1.6); X.tag(cc, "Агрегатор / VPP удирдлагын төв (OpenADR 2.0b VTN, зах зээлийн санал)");
  const ant = X.add(X.cyl(0.03, 0.05, 1.4, "#64748b", { m: 0.6 }), -6.9, 1.65, -1.9); void ant;
  const wl = wall(X, 6.8, 2.5, 2.6, 2.7, -3.35, { leg: true }); X.tag(wl.scr.mesh, "Агрегаторын дэлгэц: 24 цагийн ачаалал, үнэ, VPP санал");
  const ccs = X.screen(1.8, 0.7, { px: 512, bg: "#0b1220" }); ccs.mesh.position.set(-6.4, 1.05, -0.84); X.g.add(ccs.mesh);
  const fl = flow(X, isLow() ? 120 : 220, 0.09), cSig = X.col("#a855f7"), cTel = X.col("#22d3ee"), cW = X.col("#fde68a"), cDk = X.col("#334155"), cG = X.col("#22c55e"), cO = X.col("#f97316"), cI = X.col("#94a3b8"), cWh = X.col("#ffffff"), tmpC = X.col("#000000");
  fl.set(hp.filter((_, i) => i % 3 === 0).flatMap(([x, z]) => [{ p: [[-6.4, 1.7, -1.6], [-4, 2.2, -0.6], [x, 0.9, z]], w: 1, v: 1.6, c: cSig }, { p: [[x, 0.6, z], [-4, 1.6, 0.2], [-6.4, 1.3, -1.6]], w: 0.6, v: 1.2, c: cTel }]));
  const cur = X.label("", [-6.4, 2.4, -1.6]);

  let seed = 1, D = null, R = null, an = -1, bid = null;
  const hr = (t) => t * DT;
  function gen() {
    const r = rng(seed), base = new Float64Array(NT), rtp = new Float64Array(NT), plug = [], g0 = r.g() * 0.04;
    for (let t = 0; t < NT; t++) base[t] = N * hh(hr(t) + 0.125) * (1 + g0 + 0.035 * r.g());
    for (let t = 0; t < NT; t++) rtp[t] = 70 + 210 * Math.max(0, hh(hr(t)) - 0.45) + 18 * r.g() + (hr(t) >= 18 && hr(t) < 21 && r() < 0.4 ? 260 * r() : 0);
    for (let k = 0; k < 100; k++) plug.push({ a: clamp(17.5 + 1.2 * r.g(), 16, 22), e: 10 + 10 * r(), hh: (r() * NH) | 0 });
    D = { base, rtp, plug, pr: Array.from({ length: 400 }, () => [r.g(), r.g(), r.g()]) };
  }
  function price() {
    const p = new Float64Array(NT), tf = P.tariff, c0 = +P.cpp;
    for (let t = 0; t < NT; t++) { const h = hr(t); if (tf === "flat") p[t] = 200; else if (tf === "rtp") p[t] = D.rtp[t] + 70; else { p[t] = h < 6 || h >= 23 ? 110 : h < 17 ? 200 : 360; if (tf === "cpp" && h >= c0 && h < c0 + 3) p[t] = 1000; } }
    return p;
  }
  const evWin = () => { const c0 = P.tariff === "cpp" ? +P.cpp : 18; return [c0, c0 + 3]; };
  function compute() {
    const p = price(), b = D.base, eps = +P.eps, fx = +P.flex / 100, rb = +P.reb, nev = +P.nev | 0, nbat = +P.nbat | 0; let pm = 0, wsum = 0;
    for (let t = 0; t < NT; t++) { pm += p[t] * b[t]; wsum += b[t]; } pm /= wsum;
    const L1 = new Float64Array(NT), cut = new Float64Array(NT), back = new Float64Array(NT), ev0 = new Float64Array(NT), ev = new Float64Array(NT), bt = new Float64Array(NT), soc = new Float64Array(NT);
    for (let t = 0; t < NT; t++) { L1[t] = b[t] * (1 - fx) * Math.pow(p[t] / pm, eps); cut[t] = p[t] > pm * 1.05 ? b[t] * fx * clamp(p[t] / pm - 1, 0, 1) : 0; }
    // эргэн сэргэлт: өндөр үнийн блок бүрийн дараа хасагдсан энергийн rb хэсэг (τ = 0.5 ц эсвэл сарниулсан 2 ц)
    for (let t = 0; t < NT; t++) if (cut[t] > 0 && (t === NT - 1 || cut[t + 1] === 0)) { let e = 0, s = t; while (s >= 0 && cut[s] > 0) e += cut[s--]; e *= rb; const tau = P.stag ? 2 / DT : 0.5 / DT; let w = 0; const ws = [];
      for (let k = 1; k <= 16; k++) { const v = P.stag ? (k <= 8 ? 1 : 0) : Math.exp(-(k - 1) / tau); ws.push(v); w += v; } ws.forEach((v, k) => { back[(t + 1 + k) % NT] += e * v / w; }); }
    // EV: энгийн (залгасан даруйд) ба ухаалаг (хамгийн хямд интервал, флотын хязгаар 35 %)
    const cap = Math.max(7, nev * 7 * 0.35), load = new Float64Array(NT);
    for (let k = 0; k < nev; k++) { const q = D.plug[k], a = Math.floor(q.a / DT); let need = q.e; for (let t = a; need > 0 && t < a + 56; t++) { const e = Math.min(7 * DT, need); ev0[t % NT] += e / DT; need -= e; }
      if (!P.sev || P.tariff === "flat") { need = q.e; for (let t = a; need > 0 && t < a + 56; t++) { const e = Math.min(7 * DT, need); ev[t % NT] += e / DT; need -= e; } continue; }
      const idx = []; for (let t = a; t < a + 52; t++) idx.push(t); idx.sort((u, v) => p[u % NT] - p[v % NT] || u - v); need = q.e;
      for (const t of idx) { if (need <= 0) break; const room = Math.min(7, cap - load[t % NT]); if (room <= 0.1) continue; const e = Math.min(room * DT, need); load[t % NT] += e / DT; ev[t % NT] += e / DT; need -= e; } }
    // батарей: хямдад цэнэглэх, үнэтэй / үйл явдлын үед өгөх (SoC 10–90 %, η 0.95 нэг чиглэлд)
    const sorted = Array.from(p).sort((u, v) => u - v), lo = sorted[Math.floor(NT * 0.3)], hi = sorted[Math.floor(NT * 0.85)], E = nbat * 10, Pw = nbat * 5; let s = 0.5 * E; const [e0, e1] = evWin();
    for (let t = 0; t < NT; t++) { const h = hr(t); let x = 0; if (P.tariff !== "flat") { if ((p[t] >= hi && p[t] > lo * 1.2) || (P.tariff === "cpp" && h >= e0 && h < e1)) x = -Math.min(Pw, (s - 0.1 * E) * 0.95 / DT); else if (p[t] <= lo) x = Math.min(Pw, (0.9 * E - s) / 0.95 / DT); }
      s += x > 0 ? x * DT * 0.95 : x * DT / 0.95; bt[t] = x; soc[t] = E ? s / E : 0; }
    const net = new Float64Array(NT), ref = new Float64Array(NT); let pk0 = 0, pk1 = 0, bill0 = 0, bill1 = 0, sh = 0, rbk = 0, rbt = 0, red = 0, nred = 0;
    for (let t = 0; t < NT; t++) { ref[t] = b[t] + ev0[t]; net[t] = L1[t] + b[t] * fx - cut[t] + back[t] + ev[t] + bt[t]; pk0 = Math.max(pk0, ref[t]); pk1 = Math.max(pk1, net[t]); bill0 += ref[t] * 200 * DT; bill1 += net[t] * p[t] * DT; sh += cut[t] * DT; const h = hr(t); if (h >= e0 && h < e1) { red += ref[t] - net[t]; nred++; } if (back[t] > rbk) { rbk = back[t]; rbt = h; } }
    const ser = (a) => Array.from(a, (v, t) => [hr(t), v]), pmx = Math.max(...p);
    R = { p, pm, net, ref, ev, bt, soc, cut, back, pk0, pk1, bill0, bill1, sh, rbk, rbt, red: red / Math.max(1, nred), e0, e1, peakT: hr(net.indexOf(pk1)), sRef: ser(ref), sNet: ser(net), sP: Array.from(p, (v, t) => [hr(t), v / pmx]) }; bid = null;
  }
  // VPP санал: оролцоо, уян хатан байдлын тодорхойгүй байдлыг 400 seed-тэй хувилбараар → P50, P90
  function vpp() {
    const r0 = Math.max(0, R.red), bat = Math.max(0, -R.bt.slice(R.e0 / DT, R.e1 / DT).reduce((a, v) => a + v, 0) / Math.max(1, (R.e1 - R.e0) / DT)), flex = Math.max(0, r0 - bat);
    const d = D.pr.map(([g1, g2, g3]) => Math.max(0, flex * clamp(0.82 + 0.12 * g1, 0.3, 1.1) * (1 + 0.2 * g2) + bat * clamp(0.93 + 0.05 * g3, 0.5, 1))).sort((a, b) => a - b);
    const p50 = d[200], p90 = d[40], cp = 30000, ev = (q) => { let s = 0; for (const v of d) s += q * cp - 2 * cp * Math.max(0, q - v); return s / d.length; };
    const mx = d[d.length - 1] || 1, hist = new Array(20).fill(0); d.forEach((v) => hist[Math.min(19, Math.floor(v / mx * 20))]++);
    bid = { d, p50, p90, r50: ev(p50), r90: ev(p90), mean: d.reduce((a, v) => a + v, 0) / d.length, mx, hist, hm: Math.max(...hist) }; return bid;
  }
  function vis(ti) {
    const t = clamp(ti | 0, 0, NT - 1), lv = R.net[t] / Math.max(1, R.pk0);
    for (let i = 0; i < NH; i++) win.setColorAt(i, tmpC.copy(cDk).lerp(cW, clamp(lv * (0.8 + 0.4 * ((i * 37) % 10) / 10), 0, 1))); if (win.instanceColor) win.instanceColor.needsUpdate = true;
    const nev = +P.nev | 0; for (let k = 0; k < 10; k++) { const on = k < Math.ceil(nev / 10) && R.ev[t] > 1; chg.setColorAt(k, on ? cG : cI); car.setColorAt(k, k < Math.ceil(nev / 10) ? cWh : cDk); }
    const nb = +P.nbat | 0; for (let k = 0; k < 10; k++) bat.setColorAt(k, k >= Math.ceil(nb / 10) ? cDk : R.bt[t] > 0.5 ? cG : R.bt[t] < -0.5 ? cO : cI);
    [chg, car, bat].forEach((m) => { if (m.instanceColor) m.instanceColor.needsUpdate = true; });
    const h = hr(t); setL(cur, `${String(h | 0).padStart(2, "0")}:${String(Math.round((h % 1) * 60)).padStart(2, "0")} · ${nf(R.p[t], 0)} ₮/кВт·ц · ${nf(R.net[t], 0)} кВт`);
    ccs.set((c, W, H) => { txt(c, "OpenADR 2.0b → VEN", 16, 28, { f: F(22, 800), c: "#c4b5fd" }); txt(c, `${TN[P.tariff]}`, 16, 66, { f: F(20, 700), c: "#e2e8f0", mw: W - 30 }); txt(c, `Үнэ ${nf(R.p[t], 0)} ₮`, 16, 104, { f: F(24, 800), c: R.p[t] > R.pm * 1.5 ? "#fca5a5" : "#86efac" }); });
  }
  function scr(ti) {
    wl.scr.set((c, W, H) => {
      txt(c, `24 ЦАГ · ${TN[P.tariff]} · ε = ${nf(+P.eps, 2)} · шилжих ${+P.flex} %`, 20, 26, { f: F(21, 800), c: "#93c5fd", mw: W * 0.62 });
      const ymax = Math.max(R.pk0, R.pk1) * 1.1, m = ax(c, 70, 56, W * 0.58, H - 120, [0, 24], [0, ymax], { xl: "цаг", yl: "кВт", nx: 6, ny: 4, fx: (v) => nf(v, 0), fy: (v) => nf(v, 0) });
      const [e0, e1] = [R.e0, R.e1]; c.fillStyle = "rgba(239,68,68,0.15)"; c.fillRect(m.x(e0), 56, m.x(e1) - m.x(e0), H - 120);
      pl(c, m, R.sRef, "#94a3b8", 3, [8, 6]); pl(c, m, R.sNet, "#22d3ee", 3);
      c.strokeStyle = "#f59e0b"; c.lineWidth = 2; c.beginPath(); R.sP.forEach(([h, v], k) => (k ? c.lineTo(m.x(h), m.y(v * ymax * 0.95)) : c.moveTo(m.x(h), m.y(v * ymax * 0.95)))); c.stroke();
      if (ti >= 0) { c.strokeStyle = "#f8fafc"; c.lineWidth = 2; c.beginPath(); c.moveTo(m.x(hr(ti)), 56); c.lineTo(m.x(hr(ti)), H - 64); c.stroke(); }
      txt(c, "саарал — суурь+энгийн EV · цэнхэр — DR-тэй · шар — үнэ (масштаб)", 70, H - 18, { f: F(16, 700), c: "#94a3b8", mw: W * 0.58 });
      const x0 = W * 0.66; kv(c, [["Оргил: суурь → DR", `${nf(R.pk0, 0)} → ${nf(R.pk1, 0)} кВт`, R.pk1 < R.pk0 ? "#86efac" : "#fca5a5"], ["Оргилын бууралт", `${nf((1 - R.pk1 / R.pk0) * 100, 1)} %`], ["Шилжүүлсэн энерги", `${nf(R.sh, 0)} кВт·ц`], ["Rebound оргил", `${nf(R.rbk, 0)} кВт @ ${nf(R.rbt, 1)} ц`, R.rbk > 40 ? "#fde68a" : "#e2e8f0"], ["Хэрэглэгчийн төлбөр", `${nf((R.bill1 / R.bill0 - 1) * 100, 1)} %`], ["Үйл явдлын бууралт", `${nf(R.red, 0)} кВт`]], x0, 70, W - x0 - 20, 34, 18);
      if (bid) { const y0 = 300, hb = H - y0 - 30, w2 = W - x0 - 20, mx = bid.mx, nb = 20, hm = bid.hm;
        bid.hist.forEach((v, k) => { c.fillStyle = "#6366f1"; c.fillRect(x0 + k * w2 / nb, y0 + hb - v / hm * hb, w2 / nb - 2, v / hm * hb); }); [[bid.p90, "#ef4444", "P90"], [bid.p50, "#22c55e", "P50"]].forEach(([v, col, n]) => { const x = x0 + v / mx * w2; c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y0 + hb); c.stroke(); txt(c, n, x + 4, y0 + 12, { f: F(16, 800), c: col }); }); }
    });
  }
  function chart() { X.bars(null); X.chartCfg({ x: "Цаг", y: "Ачаалал, кВт", type: "line", series: [{ n: "Суурь + энгийн EV", c: "#64748b" }, { n: "Эрэлтийн хариутай", c: "#0891b2" }, { n: "Батарей (+ цэнэглэх)", c: "#16a34a" }], lines: [{ x: R.e0, n: "Үйл явдал", c: "#dc2626" }, { x: R.e1, n: "", c: "#dc2626" }], xr: [0, 24], yr: null, logy: false });
    const s = (a) => Array.from(a, (v, t) => [hr(t), +v.toFixed(1)]); X.plotSet(0, s(R.ref)); X.plotSet(1, s(R.net)); X.plotSet(2, s(R.bt)); }
  function refresh() { compute(); chart(); vis(an >= 0 ? an : 76); scr(an >= 0 ? an | 0 : -1); }

  return {
    title: "Ухаалаг сүлжээ ба VPP: TOU, CPP, RTP тарифын эрэлтийн хариу, үнийн уян хатан чанар, rebound, агрегаторын санал",
    goal: "300 айлын хорооллын <b>агрегатор</b> болж OpenADR дохиогоор <b>TOU, CPP, RTP</b> тариф илгээх; хэрэглэгчийн <b>өөрийн үнийн уян хатан чанар</b> ε ба ачаалал шилжүүлэх хувиас хамааран оргилын бууралт, хэрэглэгчийн төлбөр, <b>rebound</b> оргилыг тооцох; гэрийн батарей, ухаалаг EV цэнэглэлтийг <b>виртуал цахилгаан станц</b> болгон нэгтгэж, тодорхойгүй байдлыг харгалзан <b>P90 чадлын санал</b> гаргах.",
    kit: ["30 байшин (300 айл), ухаалаг тоолуур, гэрийн энергийн менежмент (VEN)", "100 хүртэл EV (7 кВт), 100 хүртэл гэрийн батарей (10 кВт·ц / 5 кВт)", "Агрегаторын VTN сервер, 10/0.4 кВ дэд станц", "24 цагийн дэлгэц, VPP-ийн тархалт"],
    theory: "<p><b>Үнийн хариу:</b> шилжихгүй хэсэг L′ = L·(1 − φ)·(p/p̄)<sup>ε</sup> (тогтмол уян хатан чанар, ε ≈ −0.05…−0.4); шилжих хэсэг φ·L нь p &gt; p̄ үед (p/p̄ − 1) хувиар хасагдаж, блок дууссаны дараа r хэсэг нь эргэн сэргэнэ (rebound, τ ≈ 0.5 ц) — сарниулсан сэргээлт (staggered) оргилыг бууруулна. TOU: 23–06 цаг 110, 06–17 цаг 200, 17–23 цаг 360 ₮/кВт·ц; CPP: 3 цагийн үйл явдалд 1000 ₮ (сургалтын утга).</p>" +
      "<p><b>VPP:</b> батарей (SoC 10–90 %, η ≈ 0.95) хямдад цэнэглэж үнэтэй үед өгнө; ухаалаг EV — явах цаг хүртэлх хамгийн хямд интервал, флотын хязгаар 35 %. Агрегаторын бууралт тодорхойгүй (оролцоо, ε-ийн тархалт) тул 400 хувилбараар тархалт гаргаж <b>P90</b> (90 % магадлалтай биелэх) хэмжээгээр санал өгнө: орлого = Q·c<sub>p</sub> − 2c<sub>p</sub>·E[max(0, Q − R)].</p>",
    safety: "Эрэлтийн хариуны хөтөлбөр хэрэглэгчийн зөвшөөрөл, тав тухын хязгаар (дулаан, гэрэлтүүлэг), эмнэлгийн төхөөрөмж зэрэг чухал ачааллыг хасах дүрэмтэй байна. Хувийн өгөгдлийг (15 минутын ачаалал) нууцлах; OpenADR холболтыг TLS, гэрчилгээгээр хамгаална. Батарей, EV цэнэглэгчийг IEC 62196 / IEC 61851-ийн дагуу суурилуулна.",
    steps: ["Нэг тарифын суурь ачаалал, оргилыг бүртгэ", "TOU ба CPP тарифаар оргилын бууралт, төлбөрийг харьцуул", "RTP-д уян хатан чанар ε-ийн нөлөөг шалга", "CPP-ийн дараах rebound оргилыг сарниулсан сэргээлтээр бууруул", "Батарей ба ухаалаг EV-г нэмж VPP-ийн чадлыг нэмэгдүүл", "P50 ба P90 саналын хүлээгдэх орлогыг харьцуулж санал өг"],
    params: [
      { k: "tariff", n: "Тариф", opts: [["flat", "Нэг тариф"], ["tou", "TOU (3 бүс)"], ["cpp", "CPP (оргилын үйл явдал)"], ["rtp", "RTP (цагийн үнэ)"]], v: "tou" },
      { k: "eps", n: "Үнийн уян хатан чанар ε", min: -0.6, max: -0.02, step: 0.01, v: -0.15 },
      { k: "flex", n: "Шилжүүлж болох ачаалал φ", u: "%", min: 0, max: 30, step: 1, v: 12 },
      { k: "reb", n: "Эргэн сэргэх хэсэг r", min: 0, max: 1, step: 0.05, v: 0.8 },
      { k: "stag", n: "Сэргээлтийг сарниулах (staggered)", bool: true, v: false },
      { k: "cpp", n: "CPP үйл явдлын эхлэл", u: "цаг", min: 16, max: 20, step: 1, v: 18 },
      { k: "nev", n: "Цахилгаан машин", u: "ш", min: 0, max: 100, step: 5, v: 40 },
      { k: "sev", n: "Ухаалаг EV цэнэглэлт", bool: true, v: false },
      { k: "nbat", n: "Гэрийн батарей", u: "ш", min: 0, max: 100, step: 5, v: 20 },
    ],
    actions: [{ k: "run", n: "24 цаг гүйлгэх", pri: true, icon: "play" }, { k: "bid", n: "VPP санал (P50 ↔ P90)", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "seed", n: "Шинэ хэрэглэгчид", icon: "shuffle" }],
    chart: { x: "Цаг", y: "Ачаалал, кВт", type: "line", series: [{ n: "Суурь" }, { n: "DR" }, { n: "Батарей" }] },
    cols: ["Тариф", "ε", "φ, %", "EV / батарей", "Оргил суурь, кВт", "Оргил DR, кВт", "Бууралт, %", "Rebound, кВт", "Төлбөр, %", "P90 санал, кВт"],
    view: { pos: [0.7, 8.8, 12.9], target: [0.2, 0.9, -0.4] },
    reset() { seed = newSeed(); an = -1; gen(); refresh(); X.result(null); },
    onParam() { if (!D) return; refresh(); },
    onAction(k) {
      if (k === "run") { an = 0; X.act("run", { disabled: true }); }
      else if (k === "bid") { const b = vpp(); scr(an >= 0 ? an | 0 : -1); X.step(5); X.row([TN[P.tariff], +P.eps, +P.flex, `${+P.nev} / ${+P.nbat}`, +nf(R.pk0, 0), +nf(R.pk1, 0), +nf((1 - R.pk1 / R.pk0) * 100, 1), +nf(R.rbk, 0), +nf((R.bill1 / R.bill0 - 1) * 100, 1), +nf(b.p90, 0)]);
        X.result(`<b>VPP санал (${nf(R.e0, 0)}–${nf(R.e1, 0)} цаг):</b> хүлээгдэх бууралт ${nf(b.mean, 0)} кВт, P50 = ${nf(b.p50, 0)} кВт, P90 = ${nf(b.p90, 0)} кВт. Хүлээгдэх орлого (30 000 ₮/кВт, дутуу биелэлтэд 2× торгууль): P50 саналаар ${grp(b.r50)} ₮, P90 саналаар ${grp(b.r90)} ₮ — ${b.r90 >= b.r50 ? "P90 нь торгуулийн эрсдэлийг бууруулж илүү ашигтай." : "энэ тохиолдолд тархалт нарийн тул P50 ойролцоо орлоготой."}`); }
      else if (k === "rec") { X.row([TN[P.tariff], +P.eps, +P.flex, `${+P.nev}${P.sev ? " ухаалаг" : ""} / ${+P.nbat}`, +nf(R.pk0, 0), +nf(R.pk1, 0), +nf((1 - R.pk1 / R.pk0) * 100, 1), +nf(R.rbk, 0), +nf((R.bill1 / R.bill0 - 1) * 100, 1), bid ? +nf(bid.p90, 0) : "—"]);
        const tf = P.tariff; X.step(tf === "flat" ? 0 : tf === "rtp" ? 2 : 1); if (tf === "cpp" && P.stag) X.step(3); if (+P.nbat > 0 && P.sev) X.step(4);
        X.result(`<b>${TN[tf]}:</b> оргил ${nf(R.pk0, 0)} → ${nf(R.pk1, 0)} кВт (${nf(R.peakT, 1)} цагт), шилжүүлсэн ${nf(R.sh, 0)} кВт·ц, rebound ${nf(R.rbk, 0)} кВт (${nf(R.rbt, 1)} ц), хэрэглэгчийн төлбөр ${nf((R.bill1 / R.bill0 - 1) * 100, 1)} %. ${R.pk1 > R.pk0 * 0.98 && tf !== "flat" ? "Шинэ оргил үүсэв — rebound эсвэл энгийн EV цэнэглэлт нөлөөлж байна." : ""}`); }
      else if (k === "seed") { seed = newSeed(); gen(); refresh(); }
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); fl.tick(dt); if (an >= 0) { const a0 = an | 0; an += dt * 4; if (an >= NT) { an = -1; X.act("run", { disabled: false }); vis(76); scr(-1); X.step(0); } else if ((an | 0) !== a0) { vis(an); scr(an | 0); } } },
    read() { if (!R) return []; const t = an >= 0 ? an | 0 : 76; return [["Цаг", nf(hr(t), 2)], ["Үнэ", nf(R.p[t], 0), "₮/кВт·ц"], ["Ачаалал", nf(R.net[t], 0), "кВт"], ["Батарейн SoC", nf(R.soc[t] * 100, 0), "%"], ["Оргилын бууралт", nf((1 - R.pk1 / R.pk0) * 100, 1), "%"]]; },
    busy: () => an >= 0,
    snap: () => ({ seed }),
    load(s) { if (!s) return; const ns = lseed(s.seed, seed); if (ns !== seed || !D) { seed = ns; gen(); } refresh(); },
    dispose() {},
  };
};

/* ======================= scada — DNP3 мастер–RTU, deadband, SOE цаг, SBO ======================= */
M.scada = (X) => {
  const P = X.p, NS = 8, MODE = { c0: "Class 0 (статик) санал асуулга", poll: "Үйл явдлын (Class 1/2/3) санал асуулга", unsol: "Unsolicited (өөрөө илгээх)" };
  const LINK = { r96: { n: "UHF радио 9600 бит/с", bps: 9600, ta: 0.06, hd: true }, s192: { n: "Шилэн модем 19 200 бит/с", bps: 19200, ta: 0.008, hd: true }, ip: { n: "IP/MPLS 10 Мбит/с (TCP)", bps: 1e7, ta: 0.03, hd: false } };
  const SYNC = { irig: { n: "IRIG-B (GPS)", s: 0.00001, d: 0 }, ptp: { n: "PTP IEEE 1588 / 61850-9-3", s: 0.000002, d: 0 }, ntp: { n: "NTP (WAN)", s: 0.003, d: 0.002 }, dnp: { n: "DNP3 g50 цаг тааруулга (1 ц)", s: 0.008, d: 0.03 } };
  ground(X, 16.2, 7.2, "#c8ccb8");
  // диспетчерийн төв: ширээ, 3 монитор, видео хана; RTU станцууд (шүүгээ + Yagi антен), мастерын радио цамхаг
  X.add(X.box(3.0, 0.08, 1.2, "#e7e5e4"), -5.2, 0.75, 1.2); X.add(X.box(2.9, 0.75, 1.1, "#475569"), -5.2, 0, 1.2);
  const mon = [0, 1, 2].map((k) => { const s = X.screen(0.9, 0.55, { px: 512, bg: "#0b1220" }); s.mesh.position.set(-6.15 + k * 0.95, 1.2, 0.85); s.mesh.rotation.y = (1 - k) * 0.18; X.g.add(s.mesh); return s; });
  X.tag(mon[0].mesh, "Операторын HMI: нэг шугамын схем, таслуурын төлөв, SBO"); X.tag(mon[1].mesh, "Дохиолол / SOE жагсаалт"); X.tag(mon[2].mesh, "Холбооны сувгийн статистик");
  const wl = wall(X, 5.4, 2.3, -3.6, 2.75, -3.35, { leg: true }); X.tag(wl.scr.mesh, "Видео хана: DNP3 сувгийн загвар, скан мөчлөг, хоцрогдол");
  const twr = X.add(X.cyl(0.05, 0.12, 3.2, "#94a3b8", { m: 0.6 }), -2.4, 0.05, 0.8); X.tag(twr, "Мастерын радио цамхаг (UHF, хагас дуплекс)");
  const sp = []; { const r = rng(11); for (let i = 0; i < NS; i++) { const a = -0.6 + i / (NS - 1) * 1.9, rad = 4.2 + r() * 1.6; sp.push([1.2 + Math.cos(a) * rad * 0.95, clamp(Math.sin(a) * rad * 0.62, -3.0, 3.0)]); } }
  const rtu = imesh(X, kit(X, [[boxG(0.9, 0.06, 0.7), "#9ca3af"], [boxG(0.5, 0.9, 0.35, -0.12, 0.06), "#e2e8f0"], [cylG(0.025, 1.6, 0.25, 0.06, 0, 6), "#94a3b8"], [boxG(0.5, 0.02, 0.02, 0.25, 1.55), "#64748b"], [boxG(0.02, 0.02, 0.32, 0.25, 1.58), "#64748b"]]), own(X, "#ffffff", { vc: true, r: 0.5 }), NS);
  const brk = imesh(X, gCBpole(X, 0.45), own(X, "#ffffff", { vc: true, r: 0.5 }), NS); sp.forEach(([x, z], i) => { put(rtu, i, x, 0.05, z); put(brk, i, x - 0.35, 0.05, z + 0.5); });
  rtu.instanceMatrix.needsUpdate = brk.instanceMatrix.needsUpdate = true; X.tag(rtu, "RTU (DNP3 outstation): 32–128 аналог, 64 дискрет цэг, SOE буфер"); X.tag(brk, "Таслуур (дискрет оролт g1/g2, удирдлага g12 CROB)");
  const lbl = sp.map(([x, z], i) => X.label(`RTU-${i + 1}`, [x, 2.0, z])), fl = flow(X, 60, 0.16), cReq = X.col("#60a5fa"), cRsp = X.col("#22c55e"), cUn = X.col("#f59e0b"), cOn = X.col("#ef4444"), cOff = X.col("#22c55e"), cDim = X.col("#475569"), cWh = X.col("#ffffff");

  let hmiG = -1, seed = 1, M0 = null, run = -1, cyc = 0, rIdx = 0, soe = null, sbo = null, brkS = new Uint8Array(NS).fill(1), tq = 0, lastRes = null;
  const nAct = () => Math.min(NS, +P.N | 0);
  // DNP3 фреймийн байт: хэрэглээний U байт → link фрейм (10 толгой + 16 байтын блок бүрд 2 CRC, ≤ 250 өгөгдөл)
  function wire(U) { let rem = U + 1, b = 0; while (rem > 0) { const d = Math.min(250, rem); b += 10 + d + 2 * Math.ceil(d / 16); rem -= d; } return b; }
  const tx = (bytes, L) => bytes * (L.bps > 1e5 ? 8 : 10) / L.bps + (L.hd ? 0.04 : 0);
  function model(o = {}) {
    const md = o.md || P.mode, L = LINK[P.link] || LINK.r96, N = +P.N | 0, Na = +P.Na | 0, Nb = 64, db = (o.db ?? +P.db) / 100, sg = +P.sig / 100, ra = sg * sg / (db * db), lam = Na * ra + Nb * 0.001, ev = 13, proc = 0.02;
    const req = wire(md === "c0" ? 5 : 11), stat = wire(4 + 7 + Na * 3 + 7 + Nb), a = tx(wire(5), L) + tx(wire(4 + 9), L) + 2 * L.ta + proc, bpe = ev * (L.bps > 1e5 ? 8 : 10) / L.bps;
    let Tc, lat, occ, ok2 = true, coll = 0, msgs = 0;
    if (md === "c0") { const tau = tx(req, L) + tx(stat, L) + 2 * L.ta + proc; Tc = Math.max(+P.tpoll, N * tau); lat = Tc / 2 + tau; occ = N * tau / Tc; }
    else if (md === "poll") { const den = 1 - N * bpe * lam; if (den <= 0.02) { ok2 = false; Tc = 999; } else Tc = Math.max(+P.tpoll, N * a / den); lat = Tc / 2 + a + bpe * lam * Tc; occ = Math.min(1, (N * a + N * bpe * lam * Tc) / Tc); }
    else { const hold = 0.5, m = lam > 0 ? 1 / (hold + 1 / lam) : 0, bytes = wire(4 + 9 + lam * (hold + 1 / Math.max(lam, 1e-6)) * ev), tm = tx(bytes, L) + tx(wire(2), L) + 2 * L.ta, G = N * m * tm + N * tx(stat, L) / 900;
      msgs = m; coll = L.hd ? 1 - Math.exp(-2 * G) : 0; ok2 = G < 0.45; Tc = 900; lat = hold / 2 + tm + (coll / Math.max(0.05, 1 - coll)) * 0.75; occ = G; }
    const pay = N * lam * ev * 8 / L.bps;
    return { L, N, Na, lam, ra, Tc, lat, occ, pay, ok: ok2, coll, msgs, stat, req, a };
  }
  // SOE: шугамын гэмтлийн үнэн дараалал (4 RTU), RTU бүрийн цагийн алдаа (seed) + 1 мс нарийвчлал
  function soeRun() {
    const r = rng(seed ^ 0x51), sy = SYNC[P.sync] || SYNC.dnp, off = [0, 1, 2, 3].map(() => sy.s * r.g() + sy.d * (r() * 2 - 1));
    const E = [[0, 0.0182, "RTU-1: 21 зай хамгаалалт ажиллав (Z1)"], [1, 0.0251, "RTU-2: 21 зай хамгаалалт (телехамгаалалт POTT)"], [0, 0.0583, "RTU-1: таслуур Q0 тасрав"], [2, 0.0402, "RTU-3: 27 хүчдэл буурсан дохио"], [1, 0.0652, "RTU-2: таслуур Q0 тасрав"],
      [3, 0.0718, "RTU-4: трансформаторын хийн реле (дохио)"], [2, 0.0905, "RTU-3: хүчдэл сэргэв"], [0, 1.0583, "RTU-1: АДЗ (79) дахин залгав"], [1, 1.0702, "RTU-2: АДЗ (79) дахин залгав"], [3, 1.1, "RTU-4: дохио арилав"]];
    const st = E.map(([k, t, n], i) => ({ i, k, t, n, s: Math.floor((t + off[k]) * 1000) / 1000 })), ord = st.slice().sort((a, b) => a.s - b.s || a.i - b.i), tru = st.slice().sort((a, b) => a.t - b.t);
    let inv = 0; for (let a = 0; a < st.length; a++) for (let b = a + 1; b < st.length; b++) if ((st[a].t - st[b].t) * (st[a].s - st[b].s) < 0) inv++;
    soe = { st, ord, tru, inv, maxe: Math.max(...off.map(Math.abs)), sy }; return soe;
  }
  function hmi() {
    const m = M0, now = performance.now() / 1000;
    mon[0].set((c, W, H) => { txt(c, "HMI · RTU-1 110 кВ", 14, 26, { f: F(22, 800), c: "#93c5fd" }); const on = brkS[0];
      c.strokeStyle = "#e2e8f0"; c.lineWidth = 4; c.beginPath(); c.moveTo(60, 80); c.lineTo(60, 140); c.moveTo(60, 200); c.lineTo(60, 260); c.stroke(); c.fillStyle = on ? "#ef4444" : "#22c55e"; c.fillRect(35, 140, 50, 60);
      txt(c, on ? "Q0 ЗАЛГААТАЙ" : "Q0 ТАСАРХАЙ", 110, 160, { f: F(22, 800), c: on ? "#fca5a5" : "#86efac" });
      if (sbo) txt(c, sbo.st === "sel" ? `SELECT ✓ — ${nf(Math.max(0, 10 - (now - sbo.t0)), 1)} с дотор OPERATE` : sbo.st === "op" ? `OPERATE илгээв — хариу хүлээж байна` : sbo.msg || "", 110, 210, { f: F(18, 700), c: "#fde68a", mw: W - 120 }); });
    mon[1].set((c, W, H) => { txt(c, `SOE · ${soe ? soe.sy.n : "—"}`, 14, 24, { f: F(20, 800), c: "#93c5fd", mw: W - 20 }); if (!soe) return;
      soe.ord.slice(0, 8).forEach((e, k) => txt(c, `${nf(e.s * 1000, 0).padStart(5, " ")} мс  ${e.n}`, 14, 58 + k * 28, { f: F(16, 700), c: e.i !== soe.tru[k].i ? "#fca5a5" : "#e2e8f0", mw: W - 24 })); });
    mon[2].set((c, W, H) => { if (!m) return; txt(c, m.L.n, 14, 24, { f: F(18, 800), c: "#93c5fd", mw: W - 20 }); kv(c, [["Мөчлөг", m.ok ? `${nf(m.Tc, 1)} с` : "хэт ачаалал"], ["Хоцрогдол", `${nf(m.lat, 2)} с`], ["Дүүргэлт", `${nf(m.occ * 100, 0)} %`], ["Үйл явдал/с", nf(m.lam * m.N, 2)]], 14, 62, W - 28, 30, 17); });
  }
  function scr() {
    const m = M0; wl.scr.set((c, W, H) => {
      txt(c, `DNP3 · ${MODE[P.mode]} · ${m.L.n}`, 20, 26, { f: F(21, 800), c: "#93c5fd", mw: W - 40 });
      kv(c, [["RTU × аналог цэг", `${m.N} × ${m.Na}`], ["Deadband / σ", `${nf(+P.db, 2)} % / ${nf(+P.sig, 2)} %/√с`], ["Аналог үйл явдал (цэг)", `${nf(m.ra * 3600, 1)} /ц  (σ²/d²)`], ["Integrity хариу", `${m.stat} байт = ${nf(tx(m.stat, m.L) * 1000, 0)} мс`], ["Скан мөчлөг", m.ok ? `${nf(m.Tc, 2)} с` : "ТОГТВОРГҮЙ — суваг хэт ачаалалтай", m.ok ? "#86efac" : "#fca5a5"], ["Дундаж хоцрогдол", `${nf(m.lat, 2)} с`, m.lat > 4 ? "#fca5a5" : "#e2e8f0"], ["Сувгийн дүүргэлт", `${nf(m.occ * 100, 0)} %`], ["Ашигт өгөгдөл", `${nf(m.pay * 100, 1)} %`], ...(P.mode === "unsol" ? [["Мөргөлдөх магадлал", `${nf(m.coll * 100, 1)} %`, m.coll > 0.2 ? "#fca5a5" : "#e2e8f0"]] : [])], 20, 66, W - 40, 32, 18);
      if (soe) txt(c, `SOE: ${soe.sy.n} — цагийн max алдаа ${nf(soe.maxe * 1000, 2)} мс, дараалал зөрсөн хос ${soe.inv}`, 20, H - 22, { f: F(18, 800), c: soe.inv ? "#fca5a5" : "#86efac", mw: W - 40 });
    });
  }
  function visRtu() { const n = nAct(); for (let i = 0; i < NS; i++) { rtu.setColorAt(i, i < n ? cWh : cDim); brk.setColorAt(i, i >= n ? cDim : brkS[i] ? cOn : cOff); lbl[i].show(i < n); } if (rtu.instanceColor) rtu.instanceColor.needsUpdate = true; if (brk.instanceColor) brk.instanceColor.needsUpdate = true; }
  const ant = (i) => [sp[i][0] + 0.25, 1.6, sp[i][1]], mst = [-2.4, 3.1, 0.8];
  function pkt(i, kind) { fl.set([{ p: kind === "req" ? [mst, ant(i)] : [ant(i), mst], w: 1, v: P.link === "ip" ? 14 : 6, c: kind === "req" ? cReq : kind === "un" ? cUn : cRsp }]); }
  function refresh() { M0 = model(); scr(); hmi(); visRtu(); }
  const dbCurve = () => { const pts = []; for (let d = 0.2; d <= 5.001; d += 0.2) { const m = model({ db: d }); pts.push([+d.toFixed(1), m.ok ? +Math.min(30, m.lat).toFixed(3) : 30]); } return pts; };
  function rowM(tag, m, md) { X.row([tag, MODE[md || P.mode], m.L.n, m.N, +nf(+P.db, 2), m.ok ? +nf(m.Tc, 2) : "∞", +nf(m.lat, 2), +nf(m.occ * 100, 0), (md || P.mode) === "unsol" ? +nf(m.coll * 100, 1) : "—", soe ? soe.inv : "—"]); }

  return {
    title: "SCADA ба алсын удирдлага: DNP3 санал асуулга ↔ unsolicited, deadband, SOE цагийн тэмдэг, сувгийн ачаалал, SBO",
    goal: "Диспетчерийн мастер станцаас <b>DNP3</b> протоколоор 2–30 RTU-г радио, шилэн модем, IP сувгаар удирдах; <b>Class 0 / үйл явдлын санал асуулга / unsolicited</b> горимд фреймийн байт, скан мөчлөг, өгөгдлийн хоцрогдол, сувгийн дүүргэлтийг тооцох; аналог цэгийн <b>deadband</b>-ыг үйл явдлын урсгалаар оновчлох; <b>SOE</b>-ийн цагийн тэмдгийг IRIG-B, PTP, NTP, DNP3 цаг тааруулгаар харьцуулах; таслуурыг <b>select-before-operate</b> аргаар алсаас удирдах.",
    kit: ["Мастер станц (HMI, SOE жагсаалт, видео хана)", "UHF радио (9600 бит/с, хагас дуплекс) / шилэн модем / IP-MPLS", "8 RTU загвар (DNP3 outstation, SOE буфер, CROB)", "GPS цагийн эх үүсвэр: IRIG-B, PTP, NTP"],
    theory: "<p><b>DNP3 фрейм</b> (IEEE 1815): link толгой 10 байт, өгөгдлийн 16 байт тутамд 2 байт CRC, ≤ 250 байт/фрейм; транспорт 1 байт; хэрэглээний толгой 2 (хүсэлт) / 4 (хариу, IIN). Объект: g30v2 аналог 3 байт, g1v2 дискрет 1 байт, g32v3 аналог үйл явдал цагтай 11 + 2 байт индекс. Цуваа суваг 10 бит/байт, радио — түлхүүрдэх саатал ~40 мс.</p>" +
      "<p><b>Санал асуулга:</b> T<sub>c</sub> = N·a / (1 − N·b·λ) (a — нэг гүйлгээний тогтмол хугацаа, b — нэг үйл явдлын дамжуулах хугацаа, λ — RTU-ийн үйл явдлын урсгал); N·b·λ → 1 үед суваг тогтворгүй. Хоцрогдол ≈ T<sub>c</sub>/2 + a. <b>Deadband:</b> санамсаргүй тэнүүлэх дохиоллын |Δx| = d хүрэх дундаж хугацаа d²/σ² → λ<sub>a</sub> = σ²/d². <b>Unsolicited:</b> хоцрогдол бага боловч хагас дуплекс радиод ALOHA маягийн мөргөлдөөн P ≈ 1 − e<sup>−2G</sup>.</p>" +
      "<p><b>SOE:</b> RTU бүрийн цагийн алдаа (IRIG-B ≈ 10 мкс, PTP ≈ 1 мкс, NTP ≈ мс, DNP3 g50 цаг тааруулга + 20 ppm шилжилт) нь өөр станцын үйл явдлын дарааллыг солиж болно. <b>SBO:</b> Select (FC 3) → хариу → Operate (FC 4) хугацаа хэтрэхээс өмнө (≈ 10 с) → таслуурын төлөвийн үйл явдлаар баталгаажна.</p>",
    safety: "Алсын удирдлагаас өмнө тухайн хэсэгт засварын ажил, газардуулга байхгүйг диспетчерийн журам (наряд, зөвшөөрөл)-аар шалгана; SBO-гүй шууд удирдлагыг зөвхөн чухал биш цэгт хэрэглэнэ. DNP3 Secure Authentication (SAv5/v6) эсвэл TLS-ээр командыг баталгаажуулна; холбоо тасрахад RTU орон нутгийн горимд шилжинэ.",
    steps: ["Class 0 санал асуулгаар скан мөчлөг, хоцрогдлыг бүртгэ", "Үйл явдлын санал асуулгад deadband-ыг өөрчилж сувгийн дүүргэлтийг харьцуул", "Unsolicited горимын хоцрогдол ба мөргөлдөөнийг үнэл", "Шугамын гэмтлийн SOE-г 4 цаг тааруулах аргаар харьцуул", "Таслуурыг SBO-оор тасалж, төлөвийн баталгааг хүлээ", "Сувгийн төрөл, RTU-ийн тоогоор хамгийн тохиромжтой тохиргоог сонго"],
    params: [
      { k: "mode", n: "Мэдээлэл авах арга", opts: [["c0", "Class 0 (статик) санал асуулга"], ["poll", "Үйл явдлын санал асуулга"], ["unsol", "Unsolicited"]], v: "poll" },
      { k: "link", n: "Холбооны суваг", opts: [["r96", "UHF радио 9600 бит/с"], ["s192", "Шилэн модем 19 200 бит/с"], ["ip", "IP/MPLS 10 Мбит/с"]], v: "r96" },
      { k: "N", n: "RTU-ийн тоо", min: 2, max: 30, step: 1, v: 8 },
      { k: "Na", n: "RTU тутмын аналог цэг", min: 8, max: 128, step: 8, v: 32 },
      { k: "db", n: "Deadband", u: "% хүрээ", min: 0.1, max: 5, step: 0.1, v: 1 },
      { k: "sig", n: "Хэмжилтийн хэлбэлзэл σ", u: "%/√с", min: 0.02, max: 0.5, step: 0.01, v: 0.1 },
      { k: "tpoll", n: "Санал асуулгын хамгийн бага мөчлөг", u: "с", min: 1, max: 60, step: 1, v: 2 },
      { k: "sync", n: "RTU-ийн цаг тааруулга", opts: [["irig", "IRIG-B (GPS)"], ["ptp", "PTP IEEE 1588"], ["ntp", "NTP (WAN)"], ["dnp", "DNP3 g50 (1 цаг тутам)"]], v: "dnp" },
    ],
    actions: [{ k: "run", n: "Санал асуулга гүйлгэх", pri: true, icon: "play" }, { k: "cmp", n: "3 горимыг харьцуулах", icon: "board" }, { k: "fault", n: "Шугамын гэмтэл → SOE", icon: "bolt" }, { k: "sel", n: "Select (Q0 тасла)", icon: "check" }, { k: "op", n: "Operate", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Deadband, %", y: "Хоцрогдол, с", type: "line", series: [{ n: "Хоцрогдол" }] },
    cols: ["Туршилт", "Горим", "Суваг", "RTU", "Deadband, %", "Мөчлөг, с", "Хоцрогдол, с", "Дүүргэлт, %", "Мөргөлдөөн, %", "SOE зөрүү, хос"],
    view: { pos: [-0.3, 8.5, 12.9], target: [-0.6, 1, -0.4] },
    reset() { seed = newSeed(); run = -1; soe = null; sbo = null; brkS.fill(1); lastRes = null; refresh();
      X.chartCfg({ x: "Deadband, %", y: "Хоцрогдол, с (30 = тогтворгүй)", type: "line", series: [{ n: "Хоцрогдол", c: "#7c3aed" }], lines: [], xr: null, yr: null }); X.plotSet(0, dbCurve()); X.result(null); },
    onParam(k) { refresh(); if (["mode", "link", "N", "Na", "sig", "tpoll"].includes(k)) X.plotSet(0, dbCurve()); if (k === "sync" && soe) { soeRun(); hmi(); scr(); } },
    onAction(k) {
      if (k === "run") { if (run >= 0) { run = -1; X.act("run", { n: "Санал асуулга гүйлгэх", on: false }); fl.set([]); return; } run = 0; cyc = 0; rIdx = 0; tq = 0; X.act("run", { n: "Зогсоох", on: true }); X.step(P.mode === "c0" ? 0 : P.mode === "poll" ? 1 : 2); }
      else if (k === "cmp") { const res = ["c0", "poll", "unsol"].map((md) => { const m = model({ md }); rowM("Харьцуулалт", m, md); return [md, m]; }); X.step(0); X.step(1); X.step(2);
        X.result(`<b>Горимууд (${M0.L.n}, ${M0.N} RTU):</b> ${res.map(([md, m]) => `${MODE[md].split(" (")[0]}: мөчлөг ${m.ok ? nf(m.Tc, 1) + " с" : "∞"}, хоцрогдол ${nf(m.lat, 2)} с, дүүргэлт ${nf(m.occ * 100, 0)} %`).join("; ")}. Class 0 бүх цэгийг давтан дамжуулж сувгийг дүүргэнэ; үйл явдлын санал асуулга deadband-аас хамаарна; unsolicited хоцрогдол бага ч радио суваг дээр мөргөлдөөн өснө.`); }
      else if (k === "fault") { const s = soeRun(); hmi(); scr(); brkS[0] = 0; brkS[1] = 0; visRtu(); X.step(3); rowM("SOE", M0);
        X.result(`<b>SOE (${s.sy.n}):</b> RTU-уудын цагийн хамгийн их алдаа ${nf(s.maxe * 1000, 2)} мс, 1 мс-ийн нарийвчлалтай тэмдэглэхэд ${s.inv} хос үйл явдлын дараалал зөрөв. ${s.inv ? "RTU-1 ба RTU-2-ын хамгаалалт, таслуурын дарааллыг буруу дүгнэх эрсдэлтэй — GPS-ийн IRIG-B эсвэл PTP хэрэглэ." : "Дараалал зөв — гэмтлийн шинжилгээнд найдвартай."}`); }
      else if (k === "sel") { sbo = { st: "sel", t0: performance.now() / 1000 }; hmi(); X.note("SELECT (FC 3) илгээв — RTU-1 echo хариу өгөв; 10 с дотор OPERATE"); }
      else if (k === "op") { const now = performance.now() / 1000; if (!sbo || sbo.st !== "sel") { X.note("Эхлээд SELECT хий (select-before-operate)", true); return; }
        if (now - sbo.t0 > 10) { sbo = { st: "x", msg: "Сонголтын хугацаа дууссан — OPERATE татгалзав (IIN: хүлээгдээгүй)" }; hmi(); X.note(sbo.msg, true); return; }
        sbo = { st: "op", t0: now, fb: now + Math.max(0.3, M0.lat) }; hmi(); X.note(`OPERATE (FC 4) илгээв; төлөвийн баталгаа ≈ ${nf(M0.lat, 1)} с-ийн дараа`); }
      else if (k === "rec") { rowM("Бүртгэл", M0); if (M0.ok && M0.lat < 2 && M0.occ < 0.7) X.step(5);
        X.result(`<b>${MODE[P.mode]}, ${M0.L.n}:</b> мөчлөг ${M0.ok ? nf(M0.Tc, 2) + " с" : "тогтворгүй"}, хоцрогдол ${nf(M0.lat, 2)} с, дүүргэлт ${nf(M0.occ * 100, 0)} %, ашигт өгөгдөл ${nf(M0.pay * 100, 1)} %. ${M0.ok ? "" : "Deadband-ыг томруулах, RTU-г өөр сувагт хуваах эсвэл илүү хурдан суваг хэрэгтэй."}`); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); fl.tick(dt);
      if (sbo && sbo.st === "op" && performance.now() / 1000 >= sbo.fb) { brkS[0] = 0; sbo = { st: "x", msg: "Q0 тасарлаа — g2 үйл явдлаар баталгаажив" }; visRtu(); hmi(); X.step(4); X.result(`<b>SBO:</b> Select → Operate → таслуурын төлөвийн үйл явдал (g2v2) ${nf(M0.lat, 2)} с-ийн хоцрогдолтой ирж HMI шинэчлэгдэв.`); }
      if (run >= 0 && M0) { run += dt; tq += dt; const n = nAct(), per = clamp(M0.ok ? M0.Tc / Math.max(1, M0.N) : 2, 0.25, 2.5) * (P.mode === "unsol" ? 1.2 : 1);
        if (tq >= per) { tq = 0; const i = rIdx % n; if (P.mode === "unsol") pkt(i, "un"); else { cyc ^= 1; pkt(i, cyc ? "req" : "rsp"); if (!cyc) rIdx++; } }
        if (run > 24) { run = -1; X.act("run", { n: "Санал асуулга гүйлгэх", on: false }); fl.set([]); rowM("Гүйлгэлт", M0); } }
      if (sbo && sbo.st === "sel") { const g = performance.now() / 1000 | 0; if (g !== hmiG) { hmiG = g; hmi(); } }
    },
    read() { if (!M0) return []; return [["Скан мөчлөг", M0.ok ? nf(M0.Tc, 2) : "∞", "с"], ["Хоцрогдол", nf(M0.lat, 2), "с"], ["Сувгийн дүүргэлт", nf(M0.occ * 100, 0), "%"], ["Үйл явдал", nf(M0.lam * M0.N, 2), "/с"], ["Q0 (RTU-1)", brkS[0] ? "залгаатай" : "тасархай"]]; },
    busy: () => run >= 0 || !!(sbo && sbo.st === "op"),
    snap: () => ({ seed, b0: brkS[0], b1: brkS[1], soe: !!soe }),
    load(s) { if (!s) return; const ns = lseed(s.seed, seed); const ch = ns !== seed; seed = ns; brkS[0] = s.b0 ? 1 : 0; brkS[1] = s.b1 ? 1 : 0; if (s.soe && (ch || !soe)) soeRun(); refresh(); },
    dispose() {},
  };
};

/* ======================= iot — тоолуурын өгөгдлийн гинж: G3-PLC → DCU → head-end → MDM, VEE, MQTT, батарей ======================= */
M.iot = (X) => {
  const P = X.p, NV = 24, ND = 7, NI = 96, DCU = [-3.4, 0.2], QN = ["QoS 0 (хамгийн ихдээ нэг)", "QoS 1 (дор хаяж нэг)", "QoS 2 (яг нэг)"];
  ground(X, 16.2, 7.2, "#c9d1bd");
  X.add(X.box(10.4, 0.02, 0.7, "#57534e", { r: 0.9 }), 0.6, 0.05, -0.55); X.add(X.box(10.4, 0.02, 0.7, "#57534e", { r: 0.9 }), 0.6, 0.05, 1.45);
  const mp = []; for (let i = 0; i < NV; i++) { const row = i % 4, col = i / 4 | 0; mp.push([-2.2 + col * 1.6 + (row % 2) * 0.5, [-1.6, 0.5, 0.95, 2.5][row]]); }
  const hs = imesh(X, gHouse(X, 0.55, 0.4, 0.45, "#f5f5f4", "#475569"), own(X, "#ffffff", { vc: true, r: 0.7 }), NV); mp.forEach(([x, z], i) => put(hs, i, x, 0.05, z, 1, 1, 1, i % 4 === 1 || i % 4 === 3 ? Math.PI : 0)); hs.instanceMatrix.needsUpdate = true;
  const mt = imesh(X, boxG(0.12, 0.16, 0.06), own(X, "#ffffff", { r: 0.4, e: "#ffffff", ei: 0.4 }), NV); mp.forEach(([x, z], i) => { const f = i % 4 === 1 || i % 4 === 3 ? -1 : 1; put(mt, i, x + 0.15, 0.18, z + f * 0.25); }); mt.instanceMatrix.needsUpdate = true;
  X.tag(hs, "Айл өрх (1 байшин ≈ N/24 тоолуур)"); X.tag(mt, "Ухаалаг тоолуур (DLMS/COSEM, G3-PLC модем) — ногоон уншигдсан, шар — нөхсөн, улаан — уншигдаагүй");
  const tr = new T.Mesh(gXfmr(X, 0.5), own(X, "#ffffff", { vc: true, r: 0.5, m: 0.3 })); X.add(tr, DCU[0] - 0.6, 0.05, DCU[1]); X.tag(tr, "10/0.4 кВ трансформатор");
  const dcu = X.add(X.box(0.4, 0.5, 0.25, "#0f766e", { r: 0.4 }), DCU[0], 0.05, DCU[1] + 0.6); X.tag(dcu, "Өгөгдөл төвлөрүүлэгч (DCU): G3-PLC координатор + LTE модем, MQTT клиент");
  const cell = X.add(X.cyl(0.05, 0.12, 3.0, "#94a3b8", { m: 0.6 }), -5.6, 0.05, -1.8); X.tag(cell, "LTE базын станц (backhaul)");
  const rk = imesh(X, kit(X, [[boxG(0.6, 1.6, 0.7), "#1f2937"], ...[0, 1, 2, 3, 4, 5].map((k) => [boxG(0.5, 0.18, 0.02, 0, 0.15 + k * 0.23, 0.351), "#334155"])]), own(X, "#ffffff", { vc: true, r: 0.5 }), 3); [[-6.8, -0.2], [-6.8, 0.6], [-6.8, 1.4]].forEach(([x, z], k) => put(rk, k, x, 0.05, z, 1, 1, 1, Math.PI / 2)); rk.instanceMatrix.needsUpdate = true;
  X.tag(rk, "Head-end систем (MQTT брокер) ба MDM (тоолуурын өгөгдлийн удирдлага, VEE)");
  const sen = X.add(X.box(0.16, 0.12, 0.1, "#f59e0b", { r: 0.4 }), DCU[0] - 0.6, 1.0, DCU[1] + 0.46); X.tag(sen, "Батарейт IoT мэдрэгч (трансформаторын тосны температур, NB-IoT)");
  const wl = wall(X, 6.4, 2.4, 2.6, 2.7, -3.35, { leg: true }); X.tag(wl.scr.mesh, "MDM дэлгэц: VEE төлөв (24 тоолуур × 96 интервал), уншилтын статистик");
  const hop = segs(X, 80), fl = flow(X, isLow() ? 120 : 240, 0.09), cOk = X.col("#22c55e"), cEst = X.col("#f59e0b"), cBad = X.col("#ef4444"), cIdle = X.col("#94a3b8"), cH = X.col("#38bdf8"), cPk = X.col("#a78bfa");

  let seed = 1, D = null, top = null, rd = null, V = null, Q = null, B = null, an = -1, view = "hop";
  // топологи: шуугианаас хамаарсан үсрэлтийн хүрээ → эцэг зангилаа (DCU руу ойртох хамгийн ойр), гүн = үсрэлт
  function topo() {
    const rng0 = clamp(4.2 - (+P.noise - 40) * 0.075, 1.0, 4.2), par = new Int16Array(NV).fill(-2), h = new Int8Array(NV); let fr = [-1], lvl = 0; const pos = (i) => (i < 0 ? DCU : mp[i]);
    while (fr.length && lvl < 12) { lvl++; const nx = []; for (let i = 0; i < NV; i++) if (par[i] === -2) { let best = -3, bd = 1e9; for (const f of fr) { const d = Math.hypot(mp[i][0] - pos(f)[0], mp[i][1] - pos(f)[1]); if (d <= rng0 && d < bd) { bd = d; best = f; } } if (best !== -3) { par[i] = best; h[i] = lvl; nx.push(i); } } fr = nx; }
    for (let i = 0; i < NV; i++) if (par[i] === -2) { par[i] = -1; h[i] = 12; }
    const per = clamp(1 / (1 + Math.exp(-(+P.noise - 62) / 4)), 0.01, 0.9), pr = 1 - Math.pow(per, (+P.retry | 0) + 1);
    top = { par, h, rng0, per, pr, hm: h.reduce((a, v) => a + v, 0) / NV };
    hop.begin(); for (let i = 0; i < NV; i++) { const a = mp[i], b = pos(par[i]); hop.curve(sagPts([a[0] + 0.15, 0.35, a[1]], [b[0] + (par[i] < 0 ? 0 : 0.15), 0.35, b[1] + (par[i] < 0 ? 0.6 : 0)], -0.35, 6), cH); } hop.end();
  }
  // 7 хоногийн 15 минутын бодит хэрэглээ + өгөгдлийн алдаа (seed)
  function gen() {
    const r = rng(seed), tru = [], obs = [], tag = [];
    for (let m = 0; m < NV; m++) { const base = 0.15 + 0.25 * r(), pk = 0.4 + 0.8 * r(), tr0 = new Float32Array(ND * NI);
      for (let t = 0; t < ND * NI; t++) { const h = (t % NI) / 4; tr0[t] = Math.max(0.02, base + pk * (Math.exp(-((h - 8) ** 2) / 3) * 0.6 + Math.exp(-((h - 19.5) ** 2) / 5)) * (1 + 0.2 * r.g()) * 0.25); }
      tru.push(tr0); obs.push(Float32Array.from(tr0)); tag.push(new Uint8Array(ND * NI)); }
    D = { tru, obs, tag, r0: r() * 1e9 >>> 0 }; inject();
  }
  // 1 — дутуу, 2 — огцом өсөлт, 3 — сөрөг, 4 — тэг (гацсан), 5 — цаг шилжсэн, 6 — давхардал
  function inject() {
    const r = rng(D.r0), q = +P.dq / 100; for (let m = 0; m < NV; m++) { const o = D.obs[m], g = D.tag[m]; o.set(D.tru[m]); g.fill(0);
      for (let t = 0; t < ND * NI; t++) { const u = r(); if (u < q * 0.45) { const L = 1 + (r() < 0.3 ? (r() * 20) | 0 : (r() * 6) | 0); for (let k = 0; k < L && t + k < ND * NI; k++) { o[t + k] = NaN; g[t + k] = 1; } t += L; }
        else if (u < q * 0.6) { o[t] *= 8 + r() * 6; g[t] = 2; } else if (u < q * 0.68) { o[t] = -o[t]; g[t] = 3; } else if (u < q * 0.8) { const L = 8 + ((r() * 10) | 0); for (let k = 0; k < L && t + k < ND * NI; k++) { o[t + k] = 0; g[t + k] = 4; } t += L; }
        else if (u < q * 0.88) { g[t] = 6; } } }
  }
  // VEE: баталгаажуулах дүрэм → нөхөх (≤ 2 ц шугаман, урт — түүхэн профайл, нийлбэрийг регистрт тааруулах)
  function vee() {
    const est = P.est, res = { n: 0, val: 0, est: 0, fail: 0, err: 0, ne: 0, rule: [0, 0, 0, 0, 0, 0, 0], st: [] };
    for (let m = 0; m < NV; m++) { const o = D.obs[m], tr0 = D.tru[m], v = Float32Array.from(o), s = new Uint8Array(ND * NI), med = new Float32Array(NI);
      for (let i = 0; i < NI; i++) { const a = []; for (let d = 0; d < ND; d++) { const x = o[d * NI + i]; if (Number.isFinite(x) && x > 0) a.push(x); } a.sort((p, q) => p - q); med[i] = a.length ? a[a.length >> 1] : 0.2; }
      for (let t = 0; t < ND * NI; t++) { const x = o[t], i = t % NI; let bad = 0;
        if (!Number.isFinite(x)) bad = 1; else if (x < 0) bad = 3; else if (x > 4 * med[i] + 0.3) bad = 2; else if (D.tag[m][t] === 6) { res.rule[6]++; }
        if (!bad && x === 0) { let k = t; while (k < ND * NI && o[k] === 0) k++; let j = t; while (j > 0 && o[j - 1] === 0) j--; if (k - j >= 8) bad = 4; }
        if (bad) { s[t] = 1; res.rule[bad]++; } }
      for (let t = 0; t < ND * NI; t++) if (s[t] === 1) { let j = t; while (j < ND * NI && s[j] === 1) j++; const L = j - t, a = t > 0 ? v[t - 1] : NaN, b = j < ND * NI ? v[j] : NaN, lin = (est === "lin" || (est === "auto" && L <= 8)) && Number.isFinite(a) && Number.isFinite(b);
        for (let k = t; k < j; k++) { v[k] = lin ? a + (b - a) * (k - t + 1) / (L + 1) : med[k % NI]; s[k] = 2; res.err += Math.abs(v[k] - tr0[k]); res.ne += tr0[k]; } t = j; }
      for (let t = 0; t < ND * NI; t++) { res.n++; if (s[t] === 2) res.est++; else res.val++; } res.st.push(s); }
    res.mape = res.ne > 0 ? res.err / res.ne * 100 : 0; V = res; return res;
  }
  // өдрийн уншилт: замын амжилт pr^h, DCU-гийн давталт (3 оролдлого); PLC дүүргэлт; MQTT (QoS) backhaul
  function readDay() {
    const N = +P.N, att = 3, ok = [], bytes = 96 * 2 * 9 + 80, eff = 9000 / Math.max(1, top.hm); let succ = 0;
    for (let i = 0; i < NV; i++) { const e2e = Math.pow(top.pr, top.h[i]), p = top.h[i] >= 12 ? 0 : 1 - Math.pow(1 - e2e, att); ok.push(p); succ += p; }
    const tread = N * bytes * 8 / eff / 3600 * (1 + (1 - top.pr) * 2), fill = tread / 4;
    rd = { ok, succ: succ / NV, tread, fill, bytes, eff }; return rd;
  }
  function mqtt(qo) {
    const q = +P.loss / 100, rtt = 0.12, n = +P.N, qs = clamp(qo ?? (+P.qos | 0), 0, 2), pk = [1, 2, 4][qs], deliv = qs === 0 ? 1 - q : 1 - Math.pow(q, 5), dup = qs === 1 ? q * (1 - q) : 0, lat = rtt * (qs === 2 ? 2 : 1) * (1 + q * (qs ? 3 : 0)), ovh = pk * 40 + 1900;
    const r = { qs, deliv, dup, lat, ovh, per: n * ovh / 1024 }; if (qo == null) Q = r; return r;
  }
  function battery() {
    const C = 19000, Isl = 0.005, Itx = +P.itx, ttx = 1.5, Irx = 15, trx = 2, life = (T) => { const Ia = (Itx * ttx + Irx * trx + Isl * Math.max(0, T - ttx - trx)) / T; return Math.min(20, C * 0.9 / (Ia * 8760 + C * 0.015)); }, pts = [];
    for (const mn of [1, 2, 5, 10, 15, 30, 60, 120, 240]) pts.push([mn, +life(mn * 60).toFixed(2)]);
    const T = +P.rep * 60; B = { life: life(T), Ia: (Itx * ttx + Irx * trx + Isl * (T - ttx - trx)) / T * 1000, pts }; return B;
  }
  function vis(prog) {
    for (let i = 0; i < NV; i++) { const p = rd ? rd.ok[i] : 0, done = prog == null || prog >= top.h[i] / 12; mt.setColorAt(i, !rd || !done ? cIdle : p > 0.95 ? cOk : p > 0.6 ? cEst : cBad); } if (mt.instanceColor) mt.instanceColor.needsUpdate = true;
  }
  function scr() {
    wl.scr.set((c, W, H) => {
      txt(c, `ТООЛУУРЫН ӨГӨГДЛИЙН ГИНЖ · ${+P.N} тоолуур · шуугиан ${+P.noise} дБмкВ`, 20, 26, { f: F(21, 800), c: "#93c5fd", mw: W - 40 });
      kv(c, [["Үсрэлтийн хүрээ / дундаж үсрэлт", `${nf(top.rng0 * 40, 0)} м / ${nf(top.hm, 2)}`], ["Нэг үсрэлтийн PER → давталттай", `${nf(top.per * 100, 1)} % → ${nf(top.pr * 100, 2)} %`], ["Өдрийн уншилтын амжилт", rd ? `${nf(rd.succ * 100, 2)} %` : "—", rd && rd.succ < 0.98 ? "#fca5a5" : "#86efac"], ["Уншилтын хугацаа / 4 ц цонх", rd ? `${nf(rd.tread, 2)} ц (${nf(rd.fill * 100, 0)} %)` : "—", rd && rd.fill > 1 ? "#fca5a5" : "#e2e8f0"],
        ["MQTT " + (Q ? QN[Q.qs].split(" (")[0] : ""), Q ? `хүргэлт ${nf(Q.deliv * 100, 2)} %, давхардал ${nf(Q.dup * 100, 2)} %` : "—"], ["Батарейт мэдрэгч", B ? `${nf(B.life, 1)} жил (I_дундаж ${nf(B.Ia, 1)} мкА)` : "—"]], 20, 64, W * 0.47, 32, 17);
      if (V) { const x0 = W * 0.53, w = W - x0 - 20, h = H - 110, cw = w / NI, ch = h / NV; for (let m = 0; m < NV; m++) for (let i = 0; i < NI; i++) { const s = V.st[m][NI * (ND - 1) + i]; c.fillStyle = s === 2 ? "#f59e0b" : "#16a34a"; c.fillRect(x0 + i * cw, 64 + m * ch, Math.ceil(cw), Math.ceil(ch)); }
        txt(c, `VEE (сүүлийн өдөр): ногоон — хүчинтэй, шар — нөхсөн; MAPE ${nf(V.mape, 1)} %`, x0, H - 26, { f: F(17, 700), c: "#e2e8f0", mw: w }); }
    });
  }
  function chart() {
    X.bars(null);
    if (view === "hop") { const by = new Map(); for (let i = 0; i < NV; i++) { const h = top.h[i]; const a = by.get(h) || [0, 0]; a[0] += rd ? rd.ok[i] : 0; a[1]++; by.set(h, a); }
      X.chartCfg({ x: "Үсрэлтийн тоо", y: "Уншилтын амжилт, %", type: "line", series: [{ n: "Амжилт" }], lines: [{ y: 99.5, n: "Зорилт 99.5 %", c: "#16a34a" }], xr: null, yr: null }); X.bars([...by.entries()].sort((a, b) => a[0] - b[0]).map(([h, [s, n]]) => [h >= 12 ? "холбогдоогүй" : `${h} үсрэлт (${n})`, +(s / n * 100).toFixed(2), h >= 12 ? "#dc2626" : "#0284c7"])); }
    else if (view === "vee") { X.chartCfg({ x: "Дүрэм", y: "Тохиолдол", type: "line", series: [{ n: "VEE" }], lines: [], xr: null, yr: null }); X.bars([["Дутуу", V.rule[1], "#64748b"], ["Огцом өсөлт", V.rule[2], "#dc2626"], ["Сөрөг", V.rule[3], "#7c3aed"], ["Тэг (гацсан)", V.rule[4], "#f59e0b"], ["Давхардал", V.rule[6], "#0ea5e9"]]); }
    else if (view === "qos") { const r = [0, 1, 2].map((q) => mqtt(q)); X.chartCfg({ x: "QoS", y: "%", type: "line", series: [{ n: "QoS" }], lines: [], xr: null, yr: null }); X.bars(r.flatMap((m, k) => [[`QoS ${k} хүргэлт`, +(m.deliv * 100).toFixed(3), "#16a34a"], [`QoS ${k} давхардал ×100`, +(m.dup * 1e4).toFixed(2), "#f59e0b"]])); }
    else { X.chartCfg({ x: "Илгээх давтамж, мин", y: "Батарейн насжилт, жил", type: "line", series: [{ n: "Насжилт", c: "#16a34a" }], lines: [{ x: +P.rep, n: "Сонгосон", c: "#f59e0b" }], xr: null, yr: null }); X.plotSet(0, B.pts); }
  }
  function refresh() { topo(); readDay(); mqtt(); battery(); vis(); scr(); chart(); }

  return {
    title: "IoT мэдрэгч ба ухаалаг тоолуур: G3-PLC mesh, DCU → head-end → MDM, VEE дүрэм, MQTT QoS, батарейн насжилт",
    goal: "Хорооллын ухаалаг тоолуурын <b>өгөгдлийн гинжийг</b> (тоолуур → G3-PLC mesh → DCU → LTE/MQTT → head-end → MDM) загварчилж: шуугиан ба давталтаас хамаарах <b>уншилтын амжилт</b>, PLC сувгийн <b>дүүргэлт</b>; 15 минутын өгөгдлийн алдааг <b>VEE</b> (баталгаажуулах, тооцоолж нөхөх, засварлах) дүрмээр цэвэрлэж нөхөлтийн алдааг үнэлэх; <b>MQTT QoS</b> 0/1/2-ийн хүргэлт ба давхардлыг харьцуулах; батарейт мэдрэгчийн <b>ажлын мөчлөгөөс</b> насжилтыг тооцох.",
    kit: ["24 төлөөлөх тоолуур (DLMS/COSEM, G3-PLC CENELEC-A)", "DCU: PLC координатор (LOADng чиглүүлэлт), LTE, MQTT клиент", "Head-end (MQTT брокер), MDM (VEE, аудитын бүртгэл)", "Li-SOCl₂ 19 А·ц батарейт NB-IoT мэдрэгч"],
    theory: "<p><b>G3-PLC</b> (ITU-T G.9903): OFDM, 35.9–90.6 кГц, ~33 кбит/с түүхий; хүрээ нь шуугиан, кабелийн сулралаас хамаарч mesh (LOADng)-ээр үсэрнэ. Замын амжилт P = (1 − PER<sup>r+1</sup>)<sup>h</sup>, DCU-гийн 3 оролдлогоор 1 − (1 − P)³. Хүчинтэй дамжуулалт ≈ 9 кбит/с ÷ h̄; өдрийн load profile ≈ 96 × 2 суваг × 9 байт + 80 байт.</p>" +
      "<p><b>VEE</b> (Validation, Estimation, Editing): дутуу, хүрээ (сөрөг), огцом өсөлт (&gt; 4 × тухайн интервалын медиан), тэгийн урт цуваа (≥ 2 ц), давхардал; нөхөлт — ≤ 2 ц завсарт шугаман интерполяц, урт завсарт түүхэн профайл; нөхсөн утгыг тэмдэглэж, аудитын бүртгэл хөтөлнө. <b>MQTT</b>: QoS 0 — 1 пакет, алдагдана; QoS 1 — PUBLISH/PUBACK, давхардал гарна; QoS 2 — 4 пакет, яг нэг удаа.</p>" +
      "<p><b>Батарей:</b> I<sub>дундаж</sub> = (I<sub>tx</sub>t<sub>tx</sub> + I<sub>rx</sub>t<sub>rx</sub> + I<sub>унт</sub>(T − t<sub>tx</sub> − t<sub>rx</sub>))/T; насжилт = 0.9C / (I<sub>дундаж</sub>·8760 + өөрөө цэнэгээ алдах ≈ 1.5 %/жил) (сургалтын утга).</p>",
    safety: "Тоолуур, DCU-г 0.4 кВ-ын сүлжээнд хүчдэлгүй үед, тусгаарласан багажаар суурилуулна. Хэрэглэгчийн 15 минутын өгөгдөл хувийн мэдээлэл — дамжуулахдаа шифрлэж (DLMS HLS, TLS), MDM-д хандах эрхийг хязгаарлана. Литийн батарейг халаах, богино залгахаас сэргийл.",
    steps: ["Шуугианы түвшинг өөрчилж PLC mesh-ийн үсрэлт ба уншилтын амжилтыг бүртгэ", "Давталт (retry) ба тоолуурын тоогоор уншилтын цонхны дүүргэлтийг шалга", "VEE-г ажиллуулж алдааны төрөл, нөхөлтийн MAPE-г бүртгэ", "Шугаман ба түүхэн профайлын нөхөлтийг харьцуул", "MQTT QoS 0/1/2-ийн хүргэлт, давхардлыг харьцуул", "Мэдрэгчийн илгээх давтамжаар батарейн насжилтыг ≥ 10 жил болго"],
    params: [
      { k: "N", n: "DCU-д холбогдсон тоолуур", min: 50, max: 500, step: 10, v: 200 },
      { k: "noise", n: "PLC шуугианы түвшин", u: "дБмкВ", min: 40, max: 80, step: 1, v: 58 },
      { k: "retry", n: "MAC давталт", min: 0, max: 3, step: 1, v: 1 },
      { k: "dq", n: "Өгөгдлийн алдааны давтамж", u: "%", min: 0, max: 10, step: 0.5, v: 3 },
      { k: "est", n: "Нөхөх арга", opts: [["auto", "Автомат (≤ 2 ц шугаман, бусад түүхэн)"], ["lin", "Зөвхөн шугаман"], ["hist", "Зөвхөн түүхэн профайл"]], v: "auto" },
      { k: "qos", n: "MQTT QoS", opts: [["0", "QoS 0"], ["1", "QoS 1"], ["2", "QoS 2"]], v: "1" },
      { k: "loss", n: "LTE пакет алдагдал", u: "%", min: 0, max: 20, step: 0.5, v: 2 },
      { k: "rep", n: "Мэдрэгчийн илгээх давтамж", u: "мин", min: 1, max: 240, step: 1, v: 15 },
      { k: "itx", n: "Мэдрэгчийн дамжуулах гүйдэл", u: "мА", min: 50, max: 250, step: 5, v: 120 },
    ],
    actions: [{ k: "read", n: "Өдрийн уншилт эхлүүлэх", pri: true, icon: "play" }, { k: "vee", n: "VEE ажиллуулах", icon: "check" }, { k: "qos", n: "QoS харьцуулах", icon: "board" }, { k: "bat", n: "Батарейн насжилт", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "seed", n: "Шинэ өгөгдөл", icon: "shuffle" }],
    chart: { x: "Үсрэлт", y: "Амжилт, %", type: "line", series: [{ n: "Амжилт" }] },
    cols: ["Туршилт", "Тоолуур", "Шуугиан, дБмкВ", "Дундаж үсрэлт", "Уншилт, %", "Цонхны дүүргэлт, %", "VEE нөхсөн, %", "Нөхөлтийн MAPE, %", "MQTT хүргэлт, %", "Батарей, жил"],
    view: { pos: [-0.6, 8.8, 12.5], target: [-0.6, 0.9, -0.2] },
    reset() { seed = newSeed(); an = -1; view = "hop"; gen(); V = null; refresh(); X.result(null); },
    onParam(k) { if (!D) return; if (k === "dq") { inject(); if (V) vee(); } if (k === "est" && V) vee(); refresh(); if (k === "rep" || k === "itx") { view = "bat"; chart(); } },
    onAction(k) {
      const row = (t) => X.row([t, +P.N, +P.noise, +nf(top.hm, 2), +nf(rd.succ * 100, 2), +nf(rd.fill * 100, 0), V ? +nf(V.est / V.n * 100, 2) : "—", V ? +nf(V.mape, 1) : "—", +nf(Q.deliv * 100, 2), +nf(B.life, 1)]);
      if (k === "read") { an = 0; X.act("read", { disabled: true }); view = "hop"; vis(0); fl.set(mp.filter((_, i) => i % 2 === 0).map((a, i) => { const pts = [[a[0] + 0.15, 0.4, a[1]]]; let j = i * 2, g = 0; while (top.par[j] >= 0 && g++ < 12) { j = top.par[j]; pts.push([mp[j][0] + 0.15, 0.4, mp[j][1]]); } pts.push([DCU[0], 0.6, DCU[1] + 0.6], [-5.6, 2.9, -1.8], [-6.8, 1.6, 0.6]); return { p: pts, w: 1, v: 2.2, c: cPk }; })); }
      else if (k === "vee") { vee(); view = "vee"; refresh(); X.step(2); if (P.est !== "auto") X.step(3); row("VEE");
        X.result(`<b>VEE (${NV} тоолуур × 7 хоног × 96):</b> дутуу ${V.rule[1]}, огцом өсөлт ${V.rule[2]}, сөрөг ${V.rule[3]}, гацсан тэг ${V.rule[4]}, давхардал ${V.rule[6]} тохиолдол; ${nf(V.est / V.n * 100, 2)} % интервалыг нөхөв, нөхөлтийн алдаа MAPE ${nf(V.mape, 1)} %. Урт завсарт шугаман интерполяц оргилыг алгасдаг тул түүхэн профайл илүү нарийвчлалтай.`); }
      else if (k === "qos") { view = "qos"; chart(); X.step(4); row(`MQTT ${QN[Q.qs].split(" (")[0]}`);
        X.result(`<b>MQTT (${+P.loss} % алдагдал):</b> ${QN[Q.qs]}: хүргэлт ${nf(Q.deliv * 100, 2)} %, давхардал ${nf(Q.dup * 100, 2)} %, хоцрогдол ≈ ${nf(Q.lat * 1000, 0)} мс. QoS 1-ийн давхардлыг MDM-ийн «давхардал» дүрэм (тоолуур + цагийн тэмдэг) шүүнэ; QoS 2 нь 4 пакеттай тул LTE-ийн трафик, батарейг илүү зарцуулна.`); }
      else if (k === "bat") { view = "bat"; battery(); chart(); if (B.life >= 10) X.step(5); row("Батарей");
        X.result(`<b>Мэдрэгч:</b> ${+P.rep} минут тутам ${+P.itx} мА × 1.5 с дамжуулахад дундаж гүйдэл ${nf(B.Ia, 1)} мкА → насжилт ≈ ${nf(B.life, 1)} жил (19 А·ц). ${B.life < 10 ? "10 жилээс бага — илгээх давтамжийг багасгах (тренд / босгоор илгээх) эсвэл дамжуулах хугацааг богиносго." : "Хангалттай."}`); }
      else if (k === "rec") { row("Бүртгэл"); X.step(1); }
      else if (k === "seed") { seed = newSeed(); gen(); if (V) vee(); refresh(); }
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); fl.tick(dt);
      if (an >= 0) { const a0 = an; an += dt / 6; if (Math.floor(a0 * 12) !== Math.floor(an * 12)) vis(an); if (an >= 1) { an = -1; X.act("read", { disabled: false }); fl.set([]); readDay(); vis(); scr(); chart(); X.step(0);
        X.row(["Уншилт", +P.N, +P.noise, +nf(top.hm, 2), +nf(rd.succ * 100, 2), +nf(rd.fill * 100, 0), V ? +nf(V.est / V.n * 100, 2) : "—", V ? +nf(V.mape, 1) : "—", +nf(Q.deliv * 100, 2), +nf(B.life, 1)]);
        X.result(`<b>Өдрийн уншилт:</b> дундаж ${nf(top.hm, 2)} үсрэлт, нэг үсрэлтийн PER ${nf(top.per * 100, 1)} % (давталттай алдах магадлал ${nf((1 - top.pr) * 100, 2)} %), амжилт ${nf(rd.succ * 100, 2)} %. ${+P.N} тоолуурын load profile-ыг унших хугацаа ${nf(rd.tread, 2)} ц — 4 цагийн шөнийн цонхны ${nf(rd.fill * 100, 0)} %. ${rd.fill > 1 ? "Цонхонд багтахгүй — DCU нэмэх эсвэл тоолуурыг хуваах." : ""}`); } } },
    read() { if (!top) return []; return [["Дундаж үсрэлт", nf(top.hm, 2)], ["Уншилтын амжилт", rd ? nf(rd.succ * 100, 2) : "—", "%"], ["Цонхны дүүргэлт", rd ? nf(rd.fill * 100, 0) : "—", "%"], ["VEE нөхсөн", V ? nf(V.est / V.n * 100, 2) : "—", "%"], ["Батарей", B ? nf(B.life, 1) : "—", "жил"]]; },
    busy: () => an >= 0,
    snap: () => ({ seed, vee: !!V }),
    load(s) { if (!s) return; const ns = lseed(s.seed, seed); if (ns !== seed || !D) { seed = ns; gen(); V = null; } if (s.vee && !V) vee(); refresh(); },
    dispose() {},
  };
};

/* ======================= relay — генераторын блок ба шины хамгаалалт: 32, 40, 46, 87B, 50BF — хоёрдогч тарилтын сорил, ажиллах логик, системийн сценари ======================= */
M.relay = (X) => {
  const P = X.p, W = TAU * 50, XD = 1.8, XDP = 0.25, XE = 0.25, H = 4.0, CTG = 10000, VTR = 15750 / 110, ZBS = 15.75 * 15.75 / 235 * CTG / VTR, INS = 8615 / CTG, PNS = 200e6 / (CTG * VTR), UPH = 110 / SQ3;
  const CTR = 2000, VK = 400, RCT = 5, RR = 1, IS87 = 0.1, MC = 450, MB = 0.25, NCT = 5, FK = ["32", "40", "46", "87B", "50BF"];
  const SCN = { "32": "32 — урвуу чадал", "40": "40 — өдөөлт алдах (R–X)", "46": "46 — сөрөг дараалал I₂²t", "87B": "87B — шины өндөр эсэргүүцлийн дифференциал", "50BF": "50BF — таслуур гацах" };
  const OUT = { "32": "52G + 41", "40": "52G + 41", "46": "52G", "87B": "шины 4 таслуур", "50BF": "зэргэлдээ + DTT" };
  const DEF = { none: "согоггүй", "32p": "32: ГТ-ын туйлшрал урвуу тохируулагдсан (чадлын чиглэл эсрэг)", "40o": "40: офсетийг анхдагч Ом-оор оруулсан (хоёрдогч Ом биш)", "46k": "46: K = 1 с гэж оруулсан (10 дахин бага)", "87r": "87B: R_st тохируулагчийг 50 %-ийн салаанд холбосон", "bfr": "50BF: гүйдлийн илрүүлэгчийн буцах хугацаа удаан (42 мс)" };
  const DFN = { "32p": "32", "40o": "40", "46k": "46", "87r": "87B", bfr: "50BF" };
  ground(X, 16.2, 7.2, "#cbd5e1");
  // турбогенератор, өдөөгч, блок трансформатор, 220 кВ шин (4 фидер), релейн самбар
  const gen = new T.Group(); X.add(gen, -5.6, 0.05, -0.6);
  { const st = X.cyl(0.75, 0.75, 2.6, "#1d4ed8", { m: 0.4, r: 0.4 }); st.rotation.z = Math.PI / 2; st.position.set(0, 0.95, 0); gen.add(st); const ex = X.cyl(0.4, 0.4, 0.7, "#64748b", { m: 0.4 }); ex.rotation.z = Math.PI / 2; ex.position.set(1.75, 0.95, 0); gen.add(ex);
    const tb = X.cyl(0.6, 0.9, 1.6, "#94a3b8", { m: 0.5 }); tb.rotation.z = Math.PI / 2; tb.position.set(-2.1, 0.95, 0); gen.add(tb); gen.add(X.box(5.6, 0.18, 1.4, "#334155")); }
  X.tag(gen, "Турбогенератор 235 МВА, 15.75 кВ (x_d 1.8, x′_d 0.25 p.u.) + өдөөгч + уурын турбин; ГТ 10000/1 А, ХТ 15750/110 В");
  const gsu = new T.Mesh(gXfmr(X, 0.9), own(X, "#ffffff", { vc: true, r: 0.5, m: 0.3 })); X.add(gsu, -2.2, 0.05, -0.6, Math.PI / 2); X.tag(gsu, "Блок трансформатор 15.75/220 кВ");
  const cbm = imesh(X, gCBpole(X, 0.7), own(X, "#ffffff", { vc: true, r: 0.5 }), 15), ctm = imesh(X, gCT(X, 0.7), own(X, "#ffffff", { vc: true, r: 0.5 }), 5);
  const bayX = [-0.4, 1.4, 2.8, 4.2, 5.6]; bayX.forEach((x, b) => { for (let p = 0; p < 3; p++) put(cbm, b * 3 + p, x + (p - 1) * 0.3, 0.05, b ? 0.6 : -0.6); put(ctm, b, x, 0.05, b ? 1.5 : 0.3); }); cbm.instanceMatrix.needsUpdate = ctm.instanceMatrix.needsUpdate = true;
  X.add(X.box(6.6, 0.08, 0.08, "#cbd5e1", { m: 0.8 }), 2.6, 1.7, -0.1); X.tag(cbm, "220 кВ таслуурууд: генераторын блок (52G) + 4 фидер"); X.tag(ctm, "ГТ 2000/1, PX анги (R_ct = 5 Ом, U_k = 400 В) — 87B");
  const pan = imesh(X, gCab(X, 0.8, 2.1, 0.6, "#cbd5e1"), own(X, "#ffffff", { vc: true, r: 0.5 }), 3); [[-6.4, 2.6], [-5.5, 2.6], [-4.6, 2.6]].forEach(([x, z], k) => put(pan, k, x, 0.05, z, 1, 1, 1, Math.PI)); pan.instanceMatrix.needsUpdate = true; X.tag(pan, "Хамгаалалтын самбар: генераторын тоон реле (32, 40, 46), 87B, 50BF, туршилтын блок");
  const led = imesh(X, new T.SphereGeometry(0.06, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), 5); FK.forEach((_, k) => put(led, k, -5.5 + (k - 2) * 0.32, 1.7, 2.28)); led.instanceMatrix.needsUpdate = true; X.tag(led, "Ажилласан LED: 32 · 40 · 46 · 87B · 50BF");
  const rx = X.screen(1.6, 1.1, { px: 640, bg: "#05140f" }); rx.mesh.position.set(-5.5, 1.05, 2.27); rx.mesh.rotation.y = Math.PI; X.g.add(rx.mesh); X.tag(rx.mesh, "Релейн дэлгэц: тохиргоо, R–X, I₂²t, сорилын төлөв");
  const wl = wall(X, 6.6, 2.4, 1.9, 2.75, -3.35, { leg: true }); X.tag(wl.scr.mesh, "Сорилын протокол: тарилтын цэг, хүлээгдэх ба хэмжсэн утга, хүлцэл · ажиллах логикийн матриц");
  // хоёрдогч тарилтын төхөөрөмж (3U + 3I) тэрэг дээр, туршилтын блок руу утас
  X.add(X.box(1.1, 0.5, 0.75, "#475569", { r: 0.6 }), -3.3, 0.05, 2.9);
  const tset = X.device({ w: 1.0, h: 0.45, d: 0.7, color: "#e5e7eb", screen: { w: 0.8, h: 0.3, y: 0.27, px: 384, bg: "#04110c" } }); X.add(tset.g, -3.3, 0.55, 2.9); X.tag(tset.g, "Хоёрдогч тарилтын төхөөрөмж: 3 гүйдэл + 3 хүчдэл, хугацаа хэмжигч, ажиллах контактын оролт");
  X.tag(X.add(X.tube([[-3.62, 0.78, 2.6], [-4.0, 0.45, 2.5], [-4.42, 1.0, 2.32]], 0.02, "#dc2626")), "Туршилтын утас → туршилтын блок (trip link салгасан)"); X.add(X.tube([[-3.5, 0.78, 2.6], [-3.95, 0.4, 2.45], [-4.36, 0.9, 2.32]], 0.02, "#111827"));
  const cOn = X.col("#ef4444"), cOff = X.col("#22c55e"), cDk = X.col("#334155"), cSel = X.col("#f59e0b"), spark = flow(X, 40, 0.14), cSp = X.col("#fde047");

  let R = null, an = -1, ledS = [0, 0, 0, 0, 0], cbOpen = new Uint8Array(5), seed = 1, def = "none", TP = null, ti = -1, tt = 0, view = "tst";
  const fx = () => FK.indexOf(P.sc), pickDef = () => { const r = rng((seed ^ 0x51ed) >>> 0); def = Object.keys(DEF)[Math.floor(r() * 6) % 6]; };
  // хоёрдогч тарилтын төлөвлөгөө: {n, inj, exp, m (null — ажиллаагүй), u, d, tr, ta, k: val|max|no, cx}
  function plan(fn) {
    const r = rng((seed ^ Math.imul(FK.indexOf(fn) + 1, 0x9e3779b1)) >>> 0), e = (a = 0.012) => (r() * 2 - 1) * a, tm = (t) => t * (1 + e(0.004)) + 0.008 + r() * 0.01, pts = [];
    const add = (n, inj, exp, m, u, d, tr, ta, k, cx0) => pts.push({ n, inj, exp, m, u, d, tr, ta, k, cx: cx0 });
    if (fn === "32") { const Ps = +P.p32 / 100 * PNS, I0 = Ps / (3 * UPH) * 1000, rev = def === "32p";
      add("Ажиллах гүйдэл, φ = 180°", `U ${nf(UPH, 1)} В, I↑ ∠180°`, I0, rev ? null : I0 * (1 + e()), "мА", 2, 0.05, 0.3, "val", 180);
      add("Ажиллах гүйдэл, φ = 120°", `U ${nf(UPH, 1)} В, I↑ ∠120°`, 2 * I0, rev ? null : 2 * I0 * (1 + e()), "мА", 2, 0.05, 0.3, "val", 120);
      add("Хугацаа, 2·I_ажил, φ = 180°", `I ${nf(2 * I0, 1)} мА ∠180°`, 5, rev ? null : tm(5), "с", 2, 0.01, 0.02, "val");
      add("Шууд чадал φ = 0°: ажиллахгүй", `I ${nf(INS, 3)} А ∠0°`, null, rev ? tm(5) : null, "с", 2, 0, 0, "no"); }
    else if (fn === "40") { const off = XDP / 2 * ZBS, D1 = ZBS, offA = def === "40o" ? XDP / 2 * 15.75 * 15.75 / 235 : off;
      const bnd = (o, D, ph) => { const m = o + D / 2, s = Math.sin(ph * D2R), q = m * m * s * s - o * (o + D); return q < 0 ? [NaN, NaN] : [-m * s - Math.sqrt(q), -m * s + Math.sqrt(q)]; };
      for (const ph of [270, 240]) { const [a, b] = bnd(off, D1, ph), [ma, mb] = bnd(offA, D1, ph);
        add(`Z1 дотор хил, ∠${ph}°`, `Z хайлт ∠${ph}°`, a, ma * (1 + e()), "Ом", 1, 0.05, 0.3, "val", ph); add(`Z1 гадна хил, ∠${ph}°`, `Z хайлт ∠${ph}°`, b, mb * (1 + e()), "Ом", 1, 0.05, 0.3, "val", ph); }
      add("Z1 хугацаа (тойргийн төвд)", `Z ${nf(offA + D1 / 2, 1)} Ом ∠270°`, 0.1, tm(0.1), "с", 3, 0.01, 0.02, "val");
      add("Z2 хугацаа, U = 0.85·U_n", `Z ${nf(off + 1.4 * ZBS, 0)} Ом ∠270°`, 1.0, tm(1.0), "с", 2, 0.01, 0.02, "val");
      add("Z2, U = U_n: U< блоклоно", `Z ${nf(off + 1.4 * ZBS, 0)} Ом, U ${nf(UPH, 1)} В`, null, null, "с", 2, 0, 0, "no"); }
    else if (fn === "46") { const K = +P.k46, Kr = def === "46k" ? 1 : K, i2p = +P.i2p / 100;
      add("I₂> ажиллах (ACB дараалал)", `I₂↑, U ${nf(UPH, 1)} В`, i2p * INS, i2p * INS * (1 + e()), "А", 4, 0.05, 0.002, "val");
      for (const m of [0.2, 0.3, 0.5]) add(`Хугацаа, I₂ = ${m}·I_n`, `I₂ ${nf(m * INS, 3)} А (ACB)`, K / (m * m - i2p * i2p), tm(Kr / (m * m - i2p * i2p)), "с", 1, 0.05, 0.1, "val", m); }
    else if (fn === "87B") { const Vs = +P.Vs, Rst = Math.max(0, Vs / IS87 - RR), Rm = def === "87r" ? Rst * 0.5 : Rst, Vop = IS87 * (Rm + RR);
      add("R_st хэмжилт (DC, 2 утас)", "R_st салаа, релей салгасан", Rst, Rm * (1 + e(0.006)), "Ом", 0, 0.02, 1, "val");
      add("Ажиллах хүчдэл (U↑)", "U↑ релей + R_st", Vs, Vop * (1 + e()), "В", 1, 0.05, 0.5, "val", 0);
      add("Ажиллах гүйдэл I_s", "U = U_ажил үед", IS87 * 1000, IS87 * 1000 * (1 + e()), "мА", 1, 0.05, 1, "val", Vop);
      add("Metrosil гүйдэл U_s-д", `U ${nf(Vs, 0)} В (Metrosil)`, 30, Math.pow(Vs / MC, 1 / MB) * 1000 * (1 + e(0.05)), "мА", 1, 0, 0, "max", Vs);
      add("Ажиллах хугацаа, 2·U_s", `U ${nf(2 * Vs, 0)} В`, 0.025, 0.012 + r() * 0.008, "с", 3, 0, 0, "max"); }
    else { const tb = +P.tbf / 1000, rs = def === "bfr" ? 0.042 : 0.011 + r() * 0.003;
      add("I> ажиллах (гүйдлийн илрүүлэгч)", "I↑ + BF эхлүүлэх", 0.2, 0.2 * (1 + e()), "А", 3, 0.05, 0.005, "val");
      add("Backtrip хугацаа, 2·I_n", "I 2.0 А + BF эхлүүлэх", tb, tm(tb), "с", 3, 0.01, 0.02, "val");
      add("I> буцах хугацаа", "I 2.0 А → 0", 0.015, rs, "с", 3, 0, 0, "max");
      add("I нь t_BF − 30 мс-д тасарна: backtrip-гүй", "BF эхлүүлэх + I 2.0 А", null, rs > 0.03 ? tm(tb) : null, "с", 3, 0, 0, "no"); }
    if (fn === "87B" && pts[1].m != null) pts[2].cx = pts[1].m;
    for (const q of pts) q.ok = q.k === "no" ? q.m == null : q.m != null && Number.isFinite(q.m) && (q.k === "max" ? q.m <= q.exp : Math.abs(q.m - q.exp) <= q.tr * Math.abs(q.exp) + q.ta);
    return { fn, pts, n: 0 };
  }
  const fE = (p) => (p.k === "no" ? "ажиллахгүй" : `${p.k === "max" ? "≤ " : ""}${nf(p.exp, p.d)} ${p.u}`);
  const fM = (p) => (p.m == null ? "ажиллаагүй" : `${p.k === "no" ? "ажилласан " : ""}${nf(p.m, p.d)} ${p.u}`);
  const fErr = (p) => (p.k === "val" && p.m != null && p.exp ? `${p.m >= p.exp ? "+" : ""}${nf((p.m - p.exp) / p.exp * 100, 1)} %` : "—");
  const fTol = (p) => (p.k === "val" ? `±${p.tr * 100} %${p.ta ? ` ±${p.ta}` : ""}` : p.k === "max" ? "дээд хязгаар" : "логик");
  // 87B-ийн тооцоо: тогтворжилт, R_st, анхдагч ажиллах гүйдэл, дотоод гэмтлийн оргил хүчдэл
  const e87 = () => { const If = +P.If * 1000, Rb = RCT + 2 * +P.Rl, Vs = +P.Vs, need = If / CTR * Rb, Rst = Math.max(0, Vs / IS87 - RR), Vop = IS87 * ((def === "87r" ? Rst / 2 : Rst) + RR), ie = (v) => 0.03 * Math.pow(v / VK, 1.6);
    const iop = CTR * (IS87 + NCT * ie(Vs) + Math.pow(Vs / MC, 1 / MB)), vf = (If / CTR) * (Rst + RR), vp = 2 * Math.SQRT2 * Math.sqrt(VK * Math.max(0, vf - VK)); return { need, Vs, Vop, Rst, iop, vp, ok: Vs >= need * 1.1, ext: Vop < need, vk: VK >= 2 * Vs, Rb }; };
  // системийн сценари (үйл явдал → реле)
  function sim() {
    const sc = P.sc; let r = { sc, trip: -1, tr: [], rx: [], ext: {} };
    if (sc === "32") { const dl = +P.ang / 60 * D2R, set = -(+P.p32) / 100, Q = 0.35, sg = def === "32p" ? -1 : 1; let t32 = -1, tr = -1;
      for (let t = 0; t <= 12; t += 0.05) { const Pm = t < 0.5 ? 0.85 : -0.02 + 0.87 * Math.exp(-(t - 0.5) / 0.4), Pmeas = sg * (Pm * Math.cos(dl) + Q * Math.sin(dl)); if (Pmeas < set) { if (t32 < 0) t32 = t; if (tr < 0 && t - t32 >= 5) tr = t; } else t32 = -1; r.tr.push([+t.toFixed(2), +(Pm * 100).toFixed(2), +(Pmeas * 100).toFixed(2)]); }
      r.trip = tr; r.ext = { set, err: Q * Math.sin(dl) * 100 }; }
    else if (sc === "40") { const Tdz = 6 * (XDP + XE) / (XD + XE), oa = def === "40o" ? 0.0018 : XDP / 2; let Ep = 1.18, d = 0.62, w = 0, tr = -1, t1 = -1;
      const zp = (Ep, d) => { const E = cpol(Ep, d), I = cdiv(csub(E, cx(1, 0)), cx(0, XDP + XE)), Vt = cadd(cx(1, 0), cmul(cx(0, XE), I)); return { I, Vt, Z: cdiv(Vt, I) }; };
      for (let k = 0, t = 0; t <= 5; k++, t = k * 0.001) { if (t > 0.2) Ep = Math.max(0.12, Ep - 0.001 * Ep / Tdz); const pe = Ep / (XDP + XE) * Math.sin(d); w += 0.001 * (0.85 - pe) / (2 * H) * W; d += 0.001 * w;
        if (k % 20 === 0) { const s = zp(Ep, d), Z = s.Z, in1 = Math.hypot(Z.re, Z.im + oa + 0.5) < 0.5, in2 = Math.hypot(Z.re, Z.im + oa + XD / 2) < XD / 2;
          r.rx.push([Z.re, Z.im]); r.tr.push([+t.toFixed(2), +cabs(s.Vt).toFixed(3), +(w / W * 50).toFixed(3)]); if (in1) { if (t1 < 0) t1 = t; if (tr < 0 && t - t1 >= 0.1) tr = t; } else if (in2 && tr < 0 && t > 1.2 && cabs(s.Vt) < 0.9) tr = t; } }
      r.trip = tr; }
    else if (sc === "46") { const I2 = 0.42, i2p = +P.i2p / 100, K = def === "46k" ? 1 : +P.k46; let acc = 0, tr = -1;
      for (let t = 0; t <= 200; t += 0.5) { const i2 = t < 1 ? 0 : I2; acc = Math.max(0, acc + (i2 * i2 - i2p * i2p) * 0.5); if (tr < 0 && acc >= K) tr = t; r.tr.push([t, +(acc / K * 100).toFixed(2), +(i2 * 100).toFixed(1)]); }
      r.trip = tr; r.ext = { I2, tt: +P.k46 / Math.max(1e-6, I2 * I2 - i2p * i2p) }; }
    else if (sc === "87B") { const e = e87(); r.trip = e.ext ? 0.07 : 0.47; r.ext = e; for (let k = 0; k <= 40; k += 2) r.tr.push([k, +(k * 1000 / CTR * e.Rb).toFixed(1), 0]); }
    else { const tb = +P.tbf / 1000, tcb = 0.05, cct = 0.22, clr = 0.07 + tb + tcb;
      r.trip = 0.07 + tb; r.ext = { tb, tcb, clr, cct, ok: clr - 0.05 <= cct, marg: tb - tcb - 0.015, mok: tb - tcb - 0.015 >= 0.02 }; }
    r.p1 = r.tr.map((q) => [q[0], q[1]]); r.p2 = r.tr.map((q) => [q[0], q[2]]); R = r; return r;
  }
  function sheet() {
    wl.scr.set((c, Wd, Hd) => {
      if (!TP) return; const q = TP.pts, pass = q.slice(0, TP.n).filter((p) => p.ok).length, cx0 = [20, 48, 305, 505, 625, 745, 825, 930];
      txt(c, `ХОЁРДОГЧ ТАРИЛТЫН СОРИЛ · ${SCN[TP.fn]}`, 20, 26, { f: F(21, 800), c: "#93c5fd", mw: Wd - 40 });
      ["#", "Сорил", "Тарилт", "Хүлээгдэх", "Хэмжсэн", "Алдаа", "Хүлцэл", "Дүгнэлт"].forEach((h, k) => txt(c, h, cx0[k], 58, { f: F(16, 800), c: "#93c5fd" }));
      q.forEach((p, k) => { const y = 86 + k * 30, dn = k < TP.n; if (ti >= 0 && k === TP.n) { c.fillStyle = "rgba(250,204,21,0.14)"; c.fillRect(14, y - 14, Wd - 28, 28); }
        txt(c, String(k + 1), cx0[0], y, { f: F(16, 700), c: "#94a3b8" }); txt(c, p.n, cx0[1], y, { f: F(16, 700), c: "#e2e8f0", mw: 250 }); txt(c, p.inj, cx0[2], y, { f: F(15, 600), c: "#cbd5e1", mw: 190 });
        txt(c, fE(p), cx0[3], y, { f: F(16, 700), c: "#e2e8f0", mw: 115 }); txt(c, dn ? fM(p) : "—", cx0[4], y, { f: F(16, 800), c: dn ? "#f8fafc" : "#64748b", mw: 115 }); txt(c, dn ? fErr(p) : "", cx0[5], y, { f: F(16, 700), c: "#cbd5e1", mw: 75 });
        txt(c, fTol(p), cx0[6], y, { f: F(15, 600), c: "#94a3b8", mw: 100 }); if (dn) txt(c, p.ok ? "ТЭНЦСЭН" : "ТЭНЦЭЭГҮЙ", cx0[7], y, { f: F(16, 800), c: p.ok ? "#86efac" : "#fca5a5", mw: 84 }); });
      txt(c, `${TP.n}/${q.length} цэг шалгасан · ${pass} тэнцсэн${TP.n === q.length && pass < q.length ? " — тохиргоо ба холболтыг шалга" : ""}`, 20, Hd - 60, { f: F(17, 700), c: TP.n === q.length && pass < q.length ? "#fca5a5" : "#fde68a", mw: Wd - 40 });
      const w = (Wd - 40) / 5; FK.forEach((f, k) => { const x = 20 + k * w; c.fillStyle = f === TP.fn ? "rgba(59,130,246,0.45)" : "rgba(30,41,59,0.95)"; rr(c, x + 2, Hd - 42, w - 4, 30, 6); c.fill(); txt(c, `${f} → ${OUT[f]}`, x + w / 2, Hd - 27, { f: F(15, 700), c: "#e2e8f0", a: "center", mw: w - 12 }); });
    });
  }
  function tsScr() {
    tset.scr.set((c, Wd, Hd) => { const p = TP && ti >= 0 ? TP.pts[Math.min(TP.n, TP.pts.length - 1)] : null;
      txt(c, p ? `${TP.fn} · цэг ${TP.n + 1}/${TP.pts.length}` : "3U + 3I · бэлэн", 12, 20, { f: F(20, 800), c: "#7dffb2" });
      txt(c, p ? p.inj : "Trip link салгасан · туршилтын блок", 12, Hd / 2 + 4, { f: F(21, 800), c: "#e2e8f0", mw: Wd - 24 }); txt(c, p ? "Тарилт явагдаж байна…" : `Сорил: ${TP ? TP.pts.slice(0, TP.n).filter((q) => q.ok).length : 0}/${TP ? TP.pts.length : 0} тэнцсэн`, 12, Hd - 18, { f: F(17, 700), c: "#fde68a", mw: Wd - 24 }); });
  }
  function relayScr() {
    rx.set((c, Wd, Hd) => {
      const fn = P.sc, scn = view === "scn" && R && R.sc === fn;
      if (fn === "40") { const m = ax(c, 70, 30, Wd - 100, Hd - 80, [-1.6, 1.6], [-2.4, 0.8], { xl: "R, p.u.", yl: "X, p.u.", nx: 4, ny: 4 }), oa = XDP / 2, cir = (cxx, cyy, rr0, col) => { c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); for (let k = 0; k <= 48; k++) { const a = k / 48 * TAU, X0 = m.x(cxx + rr0 * Math.cos(a)), Y0 = m.y(cyy + rr0 * Math.sin(a)); k ? c.lineTo(X0, Y0) : c.moveTo(X0, Y0); } c.stroke(); };
        cir(0, -oa - 0.5, 0.5, "#ef4444"); cir(0, -oa - XD / 2, XD / 2, "#f59e0b"); txt(c, "Z1 (Ø1.0)", m.x(0.55), m.y(-0.6), { f: F(16, 700), c: "#fca5a5" }); txt(c, "Z2 (Ø x_d)", m.x(0.95), m.y(-1.6), { f: F(16, 700), c: "#fcd34d" });
        if (scn) pl(c, m, R.rx, "#22d3ee", 3, null, an >= 0 ? Math.floor(an * R.rx.length) : R.rx.length);
        if (TP && TP.fn === "40") TP.pts.slice(0, TP.n).forEach((p) => { if (p.cx == null || p.m == null || p.u !== "Ом") return; const z = p.m / ZBS, a = p.cx * D2R, X0 = m.x(z * Math.cos(a)), Y0 = m.y(z * Math.sin(a)); c.strokeStyle = p.ok ? "#86efac" : "#fca5a5"; c.lineWidth = 3; c.beginPath(); c.moveTo(X0 - 7, Y0 - 7); c.lineTo(X0 + 7, Y0 + 7); c.moveTo(X0 + 7, Y0 - 7); c.lineTo(X0 - 7, Y0 + 7); c.stroke(); });
        return; }
      if (scn && (fn === "32" || fn === "46")) { const ser = R.tr, n = an >= 0 ? Math.floor(an * ser.length) : ser.length, tm = ser[ser.length - 1][0];
        if (fn === "32") { const m = ax(c, 70, 30, Wd - 100, Hd - 80, [0, tm], [-5, 90], { xl: "t, с", yl: "P, % P_n", nx: 4 }); pl(c, m, R.p1, "#94a3b8", 2, null, n); pl(c, m, R.p2, "#22d3ee", 3, null, n); pl(c, m, [[0, R.ext.set * 100], [tm, R.ext.set * 100]], "#ef4444", 2, [6, 5]); }
        else { const m = ax(c, 70, 30, Wd - 100, Hd - 80, [0, tm], [0, 110], { xl: "t, с", yl: "∫(I₂² − I₂ₚ²)dt / K, %", nx: 4 }); pl(c, m, R.p1, "#f59e0b", 3, null, n); pl(c, m, [[0, 100], [tm, 100]], "#ef4444", 2, [6, 5]); }
        return; }
      const pass = TP ? TP.pts.slice(0, TP.n).filter((q) => q.ok).length : 0, st = TP && TP.n ? [`Сорил ${TP.n}/${TP.pts.length}`, `${pass} тэнцсэн`, pass === TP.n ? "#86efac" : "#fca5a5"] : ["Сорил", "хийгээгүй", "#94a3b8"];
      let rows;
      if (fn === "32") rows = [["P< тохиргоо", `−${+P.p32} % P_n`], ["Хоёрдогч", `−${nf(+P.p32 / 100 * PNS, 2)} Вт (3ф)`], ["Хугацаа", "5.0 с"], ["P_n хоёрдогч", `${nf(PNS, 1)} Вт`], ["ГТ / ХТ", "10000/1 А · 15750/110 В"]];
      else if (fn === "46") rows = [["I₂p (тасралтгүй)", `${+P.i2p} % = ${nf(+P.i2p / 100 * INS, 3)} А`], ["K (I₂²t)", `${+P.k46} с`], ["Хугацааны муж", "1…1000 с"], ["Гаралт", OUT["46"]]];
      else if (fn === "87B") { const e = e87(); rows = [["U_s ≥ I_f·(R_ct + 2R_L)", `${nf(e.need, 0)} В`], ["Тохируулсан U_s", `${nf(e.Vs, 0)} В`, e.ok ? "#86efac" : "#fca5a5"], ["R_st = U_s/I_s − R_r", `${nf(e.Rst, 0)} Ом`], ["Анхдагч ажиллах гүйдэл", `${nf(e.iop, 0)} А`], ["Дотоод гэмтлийн оргил U_p", `${nf(e.vp / 1000, 2)} кВ${e.vp > 3000 ? " → Metrosil" : ""}`]]; }
      else { const tb = +P.tbf; rows = [["I> (илрүүлэгч)", "0.20 А (0.2·I_n)"], ["t_BF (backtrip)", `${tb} мс`], ["Retrip", "0 мс (өөрийн таслуур)"], ["Гаралт", "зэргэлдээ таслуур + DTT"], ["Нөөц t_BF − t_CB − 15", `${tb - 65} мс`, tb - 65 >= 20 ? "#86efac" : "#fca5a5"]]; }
      txt(c, `РЕЛЕ · ${SCN[fn]}`, 20, 22, { f: F(19, 800), c: "#7dffb2", mw: Wd - 40 }); kv(c, rows.concat([st]), 20, 64, Wd - 40, 54, 19);
    });
  }
  function leds() { const k = fx(); for (let i = 0; i < 5; i++) led.setColorAt(i, ledS[i] ? cOn : i === k ? cSel : cDk); if (led.instanceColor) led.instanceColor.needsUpdate = true;
    for (let b = 0; b < 5; b++) for (let p = 0; p < 3; p++) cbm.setColorAt(b * 3 + p, cbOpen[b] ? cOff : cOn); if (cbm.instanceColor) cbm.instanceColor.needsUpdate = true; }
  function chart() {
    X.bars(null); const fn = P.sc;
    if (view === "scn" && R && R.sc === fn) {
      if (fn === "32") { X.chartCfg({ x: "t, с", y: "P, % P_n", type: "line", series: [{ n: "Бодит P", c: "#64748b" }, { n: "Хэмжсэн P (ХТ/ГТ өнцгийн алдаатай)", c: "#0891b2" }], lines: [{ y: R.ext.set * 100, n: "32 тохиргоо", c: "#dc2626" }], xr: null, yr: null, logy: false }); X.plotSet(0, R.p1); X.plotSet(1, R.p2); }
      else if (fn === "40") { X.chartCfg({ x: "R, p.u.", y: "X, p.u.", type: "scatter", series: [{ n: "Z траектор", c: "#0891b2" }], lines: [{ y: -XDP / 2, n: "−x′_d/2", c: "#ef4444" }], xr: [-1.6, 1.6], yr: [-2.4, 0.8], logy: false }); X.plotSet(0, R.rx.map((q) => [+q[0].toFixed(3), +q[1].toFixed(3)])); }
      else if (fn === "46") { X.chartCfg({ x: "t, с", y: "Дулааны хуримтлал, % K", type: "line", series: [{ n: "∫(I₂² − I₂ₚ²)dt / K", c: "#f59e0b" }], lines: [{ y: 100, n: "Таслах", c: "#dc2626" }], xr: null, yr: null, logy: false }); X.plotSet(0, R.p1); }
      else if (fn === "87B") { X.chartCfg({ x: "Гадны гэмтлийн гүйдэл, кА", y: "Релейн хүчдэл (ГТ ханасан), В", type: "line", series: [{ n: "I_f·(R_ct + 2R_L)/N", c: "#0891b2" }], lines: [{ y: R.ext.Vs, n: "U_s", c: "#dc2626" }, { x: +P.If, n: "I_f", c: "#f59e0b" }], xr: null, yr: null, logy: false }); X.plotSet(0, R.p1); }
      else { const e = R.ext; X.chartCfg({ x: "Үе шат", y: "Хугацаа, мс", type: "line", series: [{ n: "50BF" }], lines: [{ y: e.cct * 1000, n: "CCT", c: "#dc2626" }], xr: null, yr: null, logy: false });
        X.bars([["Хамгаалалт ажиллах", 20, "#64748b"], ["Таслуурын дохио", 70, "#64748b"], ["t_BF", +(e.tb * 1000).toFixed(0), "#f59e0b"], ["Зэргэлдээ таслуур", 50, "#64748b"], ["Нийт арилах", +((e.clr - 0.05) * 1000).toFixed(0), e.ok ? "#16a34a" : "#dc2626"]]); }
      return; }
    const done = TP ? TP.pts.slice(0, TP.n) : [];
    if (fn === "32") { const I0 = +P.p32 / 100 * PNS / (3 * UPH) * 1000, th = []; for (let a = 110; a <= 250; a += 5) th.push([a, +(I0 / Math.abs(Math.cos((a - 180) * D2R))).toFixed(2)]);
      X.chartCfg({ x: "φ (гүйдэл–хүчдэлийн өнцөг), °", y: "Ажиллах гүйдэл, мА", type: "line", series: [{ n: "Онол: I₀/|cos(φ − 180°)|", c: "#64748b" }, { n: "Хэмжсэн", c: "#dc2626", type: "scatter" }], lines: [], xr: [110, 250], yr: null, logy: false });
      X.plotSet(0, th); X.plotSet(1, done.filter((p) => p.cx != null && p.m != null).map((p) => [p.cx, +p.m.toFixed(2)])); }
    else if (fn === "40") { const c1 = [], c2 = [], oa = XDP / 2 * ZBS; for (let k = 0; k <= 48; k++) { const a = k / 48 * TAU; c1.push([+(0.5 * ZBS * Math.cos(a)).toFixed(1), +(-oa - 0.5 * ZBS + 0.5 * ZBS * Math.sin(a)).toFixed(1)]); c2.push([+(XD / 2 * ZBS * Math.cos(a)).toFixed(1), +(-oa - XD / 2 * ZBS + XD / 2 * ZBS * Math.sin(a)).toFixed(1)]); }
      X.chartCfg({ x: "R, Ом (хоёрдогч)", y: "X, Ом (хоёрдогч)", type: "line", series: [{ n: "Z1 (Ø 1.0 p.u.)", c: "#dc2626" }, { n: "Z2 (Ø x_d)", c: "#f59e0b" }, { n: "Хэмжсэн хил", c: "#0f172a", type: "scatter" }], lines: [], xr: [-80, 80], yr: [-150, 20], logy: false });
      X.plotSet(0, c1); X.plotSet(1, c2); X.plotSet(2, done.filter((p) => p.u === "Ом" && p.m != null && p.cx != null).map((p) => [+(p.m * Math.cos(p.cx * D2R)).toFixed(1), +(p.m * Math.sin(p.cx * D2R)).toFixed(1)])); }
    else if (fn === "46") { const K = +P.k46, i2p = +P.i2p / 100, th = []; for (let m = Math.max(0.1, i2p * 1.4); m <= 0.6; m += 0.02) th.push([+m.toFixed(2), +(K / (m * m - i2p * i2p)).toFixed(2)]);
      X.chartCfg({ x: "I₂, p.u.", y: "Ажиллах хугацаа, с", type: "line", series: [{ n: "t = K/(I₂² − I₂ₚ²)", c: "#64748b" }, { n: "Хэмжсэн", c: "#dc2626", type: "scatter" }], lines: [], xr: null, yr: null, logy: true });
      X.plotSet(0, th); X.plotSet(1, done.filter((p) => p.cx != null && p.m != null && p.u === "с").map((p) => [p.cx, +p.m.toFixed(2)])); }
    else if (fn === "87B") { const Vs = +P.Vs, Rst = Math.max(0, Vs / IS87 - RR), a = [], b = []; for (let k = 0; k <= 20; k++) { const v = 2 * Vs * k / 20; a.push([+v.toFixed(1), +(v / (Rst + RR) * 1000).toFixed(1)]); b.push([+v.toFixed(1), +(Math.pow(v / MC, 1 / MB) * 1000).toFixed(1)]); }
      X.chartCfg({ x: "U, В", y: "I, мА", type: "line", series: [{ n: "Релей + R_st", c: "#0891b2" }, { n: "Metrosil (U = C·I^β)", c: "#7c3aed" }, { n: "Хэмжсэн", c: "#dc2626", type: "scatter" }], lines: [{ x: Vs, n: "U_s", c: "#dc2626" }, { y: 30, n: "30 мА", c: "#f59e0b" }], xr: null, yr: null, logy: false });
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, done.filter((p) => p.cx != null && p.m != null && p.u === "мА").map((p) => [+p.cx.toFixed(1), +p.m.toFixed(1)])); }
    else { X.chartCfg({ x: "Сорил", y: "Хугацаа, мс", type: "line", series: [{ n: "50BF" }], lines: [], xr: null, yr: null, logy: false });
      X.bars(done.filter((p) => p.u === "с" && p.m != null).flatMap((p) => [[`${p.n}: хүлээгдэх`, +(p.exp * 1000).toFixed(0), "#64748b"], [`${p.n}: хэмжсэн`, +(p.m * 1000).toFixed(1), p.ok ? "#16a34a" : "#dc2626"]])); }
  }
  function verdict() {
    const r = R; ledS = [0, 0, 0, 0, 0]; cbOpen.fill(0); let html = "";
    if (r.sc === "32") { if (r.trip >= 0) { ledS[0] = 1; cbOpen[0] = 1; } html = r.trip >= 0 ? `<b>32:</b> турбин зогссоны дараа генератор хөдөлгүүрийн горимд (−2 % P_n) орж, хэмжсэн P тохиргоо ${nf(r.ext.set * 100, 1)} %-аас бага болсноос 5 с-ийн дараа (t = ${nf(r.trip, 2)} с) 52G ба өдөөлтийн автомат (41) тасрав.` : `<b>32 ажиллаагүй:</b> ${def === "32p" ? "ГТ-ын туйлшрал урвуу тул реле урвуу чадлыг шууд чадал гэж харав — хоёрдогч тарилтаар илрүүлж засах ёстой." : `ХТ/ГТ-ын өнцгийн алдаа ${+P.ang}′ үед Q = 0.35 p.u. нь ${nf(r.ext.err, 2)} % P_n хэмжилтийн алдаа үүсгэж урвуу чадлыг далдлав — тохиргоог алдаанаас их, хэмжилтийн ангийг 0.2 болго.`}`; }
    else if (r.sc === "40") { if (r.trip >= 0) { ledS[1] = 1; cbOpen[0] = 1; } html = `<b>40:</b> өдөөлт тасарсны дараа E′ буурч, эсэргүүцлийн траектор 4-р квадрат руу орж ${r.trip >= 0 ? `t = ${nf(r.trip, 2)} с-д мо тойрогт хүрч 52G + 41 тасрав` : "тойрогт хүрсэнгүй"}; генератор синхронизм алдаж сүлжээнээс реактив чадал (≈ ${nf(1 / (XDP + XE), 1)} p.u. хүртэл) авна.`; }
    else if (r.sc === "46") { if (r.trip >= 0) { ledS[2] = 1; cbOpen[0] = 1; } html = `<b>46:</b> I₂ = ${nf(r.ext.I2 * 100, 0)} % I_n, K = ${+P.k46} с → онолын хугацаа ${nf(r.ext.tt, 1)} с; реле ${r.trip >= 0 ? nf(r.trip, 1) + " с-д тасрав" : "200 с-д хүрсэнгүй"}${def === "46k" && r.trip >= 0 ? " — онолоос хэт эрт: K-ийн тохиргоог шалга" : ""}. Роторын гадаргуугийн 100 Гц-ийн эргүүлгийн гүйдлийн халаалтыг I₂²t хэмжинэ.`; }
    else if (r.sc === "87B") { const e = r.ext; if (r.trip >= 0) { ledS[3] = 1; for (let b = 1; b < 5; b++) cbOpen[b] = 1; } html = `<b>87B:</b> гадны гэмтэлд (I_f = ${+P.If} кА) нэг ГТ бүрэн ханахад релейн салаанд ${nf(e.need, 0)} В үүснэ; ажиллах хүчдэл ${nf(e.Vop, 0)} В ${e.ext ? "— <b>гадны гэмтэлд буруу ажиллаж шинийг тасалсан!</b> U_s-ийг нэмэгдүүл" : e.ok ? "хангалттай (≥ 1.1×) — тогтвортой; дотоод гэмтэлд 20 мс орчимд шины 4 таслуурыг тасалсан" : "нөөц бага (< 1.1×)"}. Анхдагч ажиллах гүйдэл ≈ ${nf(e.iop, 0)} А.`; }
    else { const e = r.ext; ledS[4] = 1; for (let b = 1; b < 5; b++) cbOpen[b] = 1; html = `<b>50BF:</b> гэмтэл ${nf((e.clr - 0.05) * 1000, 0)} мс-д арилав (CCT ${nf(e.cct * 1000, 0)} мс) — ${e.ok ? "тогтвортой байдал хадгалагдана" : "<b>CCT-ээс урт — генераторууд синхронизм алдах эрсдэл</b>"}. t_BF-ийн нөөц ${nf(e.marg * 1000, 0)} мс ${e.mok ? "(≥ 20 мс — хэвийн таслуурт BF ажиллахгүй)" : "— хэт бага: удаан тасарсан хэвийн таслуурт ч BF ажиллаж шинийг бүхэлд нь тасална"}.`; }
    leds(); return html;
  }
  function redraw() { leds(); sheet(); tsScr(); relayScr(); chart(); }
  function newPlan() { TP = plan(P.sc); ti = -1; }
  function stopAll() { if (an >= 0) { an = -1; spark.set([]); X.act("run", { disabled: false }); } if (ti >= 0) { ti = -1; X.act("inj", { disabled: false }); } }
  function run() { sim(); an = 0; view = "scn"; ledS = [0, 0, 0, 0, 0]; cbOpen.fill(0); X.act("run", { disabled: true }); redraw();
    spark.set(R.sc === "87B" ? [{ p: [[3.0, 1.7, -0.1], [2.8, 0.2, 0.6]], w: 1, v: 3, c: cSp }] : R.sc === "50BF" ? [{ p: [[1.4, 1.2, 0.6], [1.4, 1.9, 1.8]], w: 1, v: 3, c: cSp }] : []); }
  function testDone() {
    ti = -1; X.act("inj", { disabled: false }); const q = TP.pts, bad = q.filter((p) => !p.ok), k = fx();
    q.forEach((p) => X.row([TP.fn, p.n, p.inj, fE(p), fM(p), fErr(p), p.ok ? "тэнцсэн" : "тэнцээгүй"])); if (!bad.length) X.step(k);
    const hint = DFN[def] === TP.fn ? ` Шалтгаан: <b>${DEF[def]}</b> — «Тохиргоо засах»-аар засаж сорилыг давт.` : " Тохиргооны файл, туршилтын холболтыг дахин шалга.";
    X.result(`<b>Хоёрдогч тарилтын сорил (${SCN[TP.fn]}):</b> ${q.length} цэгээс ${q.length - bad.length} тэнцэв.${bad.length ? ` Тэнцээгүй: ${bad.map((p) => `${p.n} (${fM(p)}, хүлээгдэх ${fE(p)})`).join("; ")}.${hint}` : " Тохиргоо ба ажиллах хугацаа хүлцэлд багтсан — хамгаалалтыг ашиглалтад оруулж болно (trip link-ийг сэргээж, таслах хэлхээг шалгана)."}${TP.fn === "87B" ? ` Анхдагч ажиллах гүйдэл I_op = N·(I_s + n·I_e + I_m) ≈ ${nf(e87().iop, 0)} А.` : ""}`);
  }

  return {
    title: "Системийн реле хамгаалалт: генераторын 32, 40, 46; шины 87B; 50BF — хоёрдогч тарилтын сорил ба ажиллах логик",
    goal: "235 МВА генераторын блок ба 220 кВ шинийн <b>урвуу чадал (32)</b>, <b>өдөөлт алдах (40, R–X офсет мо)</b>, <b>сөрөг дараалал (46, I₂²t)</b>, <b>шины өндөр эсэргүүцлийн дифференциал (87B)</b>, <b>таслуур гацах (50BF)</b> хамгаалалтын тохиргоог хоёрдогч утга руу шилжүүлж, <b>хоёрдогч тарилтын сорилоор</b> (ажиллах утга, мо тойргийн хил, хугацааны муруй, R_st ба Metrosil, буцах хугацаа) хүлцэлтэй тулгаж тохиргооны согогийг илрүүлэх; системийн үйл явдлын сценариар ажиллах логик (52G, 41, шины таслуур, DTT)-ийг баталгаажуулах.",
    kit: ["Турбогенератор 235 МВА, 15.75 кВ; ГТ 10000/1 А, ХТ 15750/110 В; блок трансформатор 15.75/220 кВ", "220 кВ шин: генераторын блок + 4 фидер, ГТ 2000/1 (PX, U_k 400 В, R_ct 5 Ом)", "Генераторын тоон реле, 87B (R_st, Metrosil C = 450, β = 0.25), 50BF", "Хоёрдогч тарилтын төхөөрөмж 3U + 3I, туршилтын блок"],
    theory: "<p><b>Хоёрдогч утга:</b> Z<sub>сек</sub> = Z<sub>анх</sub>·n<sub>ГТ</sub>/n<sub>ХТ</sub>, Z<sub>b</sub> = U²/S = 1.056 Ом анхдагч → " + nf(ZBS, 1) + " Ом хоёрдогч; P<sub>n</sub> хоёрдогч = " + nf(PNS, 1) + " Вт. <b>32:</b> P = 3·U·I·cos φ; ажиллах гүйдэл I = P<sub>s</sub>/(3U·|cos(φ − 180°)|); хугацаа 2–10 с. <b>40:</b> офсет мо: төв −(x′<sub>d</sub>/2 + D/2), D = 1.0 p.u. (Z1, 0.1 с) ба D = x<sub>d</sub> (Z2, 1 с, U &lt; 0.9 нөхцөл) — IEEE C37.102; ∠φ чиглэлийн хил r = −m·sin φ ± √(m²sin²φ − a(a + D)). <b>46:</b> t = K/(I₂² − I₂ₚ²), K ≈ 5–10 с.</p>" +
      "<p><b>87B (өндөр эсэргүүцэл):</b> гадны гэмтэлд нэг ГТ бүрэн ханасан гэж үзвэл U<sub>s</sub> ≥ K·I<sub>f</sub>′·(R<sub>ct</sub> + 2R<sub>L</sub>); R<sub>st</sub> = U<sub>s</sub>/I<sub>s</sub> − R<sub>r</sub>; U<sub>k</sub> ≥ 2U<sub>s</sub>; анхдагч ажиллах гүйдэл I<sub>op</sub> = N(I<sub>s</sub> + n·I<sub>e</sub> + I<sub>m</sub>); Metrosil U = C·I<sup>β</sup> — U<sub>s</sub>-д гүйдэл ≤ 30 мА байх ёстой (эс тэгвээс мэдрэмж буурна). <b>50BF:</b> t<sub>BF</sub> ≥ t<sub>CB</sub> + t<sub>буцах</sub> + нөөц; нийт арилах хугацаа ≤ CCT. <b>Сорилын хүлцэл:</b> ажиллах утга ±5 %, хугацаа ±1 % ± 20 мс (IEC 60255-ийн ангиллын жишээ, сургалтын утга).</p>",
    safety: "Хоёрдогч тарилтын өмнө туршилтын блокоор таслах гаралтыг (trip link) салгаж, ГТ-ын хоёрдогчийг богино залгаж, ХТ-ын хоёрдогчийг тусгаарлана — ажиллаж буй хэлхээ рүү хүчдэл буцааж тэжээхгүй. 87B-ийн салаанд дотоод гэмтлийн үед кВ-ын хүчдэл үүсэх тул Metrosil-гүй бүү ажиллуул. Сорил дууссаны дараа холболтыг сэргээж, таслах хэлхээг анхдагч таслуураар шалгана.",
    steps: ["32: φ = 180°, 120°-д ажиллах гүйдэл, хугацаа, шууд чадлын блоклолыг тарилтаар шалга", "40: мо тойргийн хилийг ∠270°, ∠240°-д хайж Z1/Z2 хугацаа ба U< блоклолыг шалга", "46: I₂> ажиллах гүйдэл ба I₂²t хугацааг 3 цэгт онолтой тулга", "87B: R_st, ажиллах хүчдэл/гүйдэл, Metrosil-ийн гүйдлийг хэмжиж анхдагч ажиллах гүйдлийг тооцо", "50BF: гүйдлийн илрүүлэгч, backtrip ба буцах хугацааг шалга", "Системийн сценариар ажиллах логикийг (52G, 41, шины таслуур, DTT) баталгаажуул"],
    params: [
      { k: "sc", n: "Хамгаалалтын функц", opts: Object.entries(SCN), v: "40" },
      { k: "p32", n: "32 тохиргоо", u: "% P_n", min: 0.5, max: 5, step: 0.1, v: 1.5 },
      { k: "ang", n: "ХТ/ГТ-ын өнцгийн алдаа (сценари)", u: "′", min: 0, max: 120, step: 5, v: 10 },
      { k: "k46", n: "46: K (I₂²t)", u: "с", min: 5, max: 30, step: 1, v: 10 },
      { k: "i2p", n: "46: зөвшөөрөгдөх I₂", u: "%", min: 5, max: 12, step: 0.5, v: 8 },
      { k: "If", n: "87B: гадны гэмтлийн гүйдэл", u: "кА", min: 5, max: 40, step: 1, v: 25 },
      { k: "Rl", n: "87B: холбох утасны R_L (нэг тал)", u: "Ом", min: 0.5, max: 5, step: 0.1, v: 1.5 },
      { k: "Vs", n: "87B: тогтворжилтын хүчдэл U_s", u: "В", min: 20, max: 250, step: 5, v: 120 },
      { k: "tbf", n: "50BF хугацаа t_BF", u: "мс", min: 60, max: 300, step: 5, v: 120 },
    ],
    actions: [{ k: "inj", n: "Хоёрдогч тарилтын сорил", pri: true, icon: "play" }, { k: "fix", n: "Тохиргоо засах", icon: "check" }, { k: "run", n: "Системийн сценари", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "rst", n: "Реле сэргээх (reset)", icon: "reset" }, { k: "seed", n: "Шинэ реле (нууц согог)", icon: "shuffle" }],
    chart: { x: "R, Ом", y: "X, Ом", type: "line", series: [{ n: "Z1" }] },
    cols: ["Функц", "Сорил / сценари", "Тарилт / нөхцөл", "Хүлээгдэх", "Хэмжсэн", "Алдаа", "Дүгнэлт"],
    view: { pos: [-0.7, 8.3, 13.1], target: [-0.4, 1.1, -0.2] },
    reset() { stopAll(); seed = newSeed(); pickDef(); view = "tst"; R = null; ledS = [0, 0, 0, 0, 0]; cbOpen.fill(0); newPlan(); spark.set([]); redraw(); X.act("run", { disabled: false }); X.act("inj", { disabled: false }); X.result(null); },
    onParam(k) { stopAll(); if (k === "sc") { view = "tst"; ledS = [0, 0, 0, 0, 0]; cbOpen.fill(0); } if (k === "sc" || ["p32", "k46", "i2p", "Vs", "tbf"].includes(k)) newPlan(); if (view === "scn") sim(); redraw(); },
    onAction(k) {
      if (k === "inj") { if (an >= 0 || ti >= 0) return; newPlan(); ti = 0; tt = 0; view = "tst"; ledS = [0, 0, 0, 0, 0]; cbOpen.fill(0); X.act("inj", { disabled: true }); redraw(); }
      else if (k === "run") { if (an >= 0 || ti >= 0) return; run(); }
      else if (k === "fix") { if (ti >= 0) return; if (def !== "none") { const f = DFN[def], was = DEF[def]; def = "none"; newPlan(); redraw(); X.result(`<b>Засвар:</b> ${was} — тохиргоог зассан (${f}). Сорилыг дахин хийж бүх цэг тэнцэхийг баталгаажуул.`); } else X.note("Засах согог бүртгэгдээгүй — эхлээд сорил хий"); }
      else if (k === "rec") { if (view === "scn" && R) X.row([R.sc, "Сценари", R.sc === "32" ? `${+P.p32} %, ${+P.ang}′` : R.sc === "46" ? `K ${+P.k46}, I₂ₚ ${+P.i2p} %` : R.sc === "87B" ? `U_s ${+P.Vs} В, I_f ${+P.If} кА` : R.sc === "50BF" ? `t_BF ${+P.tbf} мс` : "Z1 Ø1.0 / Z2 Ø x_d", "—", R.trip >= 0 ? `${nf(R.trip, 3)} с` : "ажиллаагүй", "—", R.sc === "87B" ? (R.ext.ext ? "гадны гэмтэлд буруу" : "тогтвортой") : R.sc === "50BF" ? (R.ext.ok && R.ext.mok ? "OK" : "засах") : R.trip >= 0 ? "OK" : "ажиллаагүй"]);
        else if (TP) { const pass = TP.pts.slice(0, TP.n).filter((q) => q.ok).length; X.row([TP.fn, "Сорилын нэгтгэл", `${TP.n}/${TP.pts.length} цэг`, "—", `${pass} тэнцсэн`, "—", TP.n === TP.pts.length && pass === TP.n ? "ашиглалтад бэлэн" : "дутуу / засах"]); } }
      else if (k === "rst") { ledS = [0, 0, 0, 0, 0]; cbOpen.fill(0); leds(); }
      else if (k === "seed") { stopAll(); seed = newSeed(); pickDef(); newPlan(); ledS = [0, 0, 0, 0, 0]; cbOpen.fill(0); view = "tst"; redraw(); X.result(null); X.note("Шинэ реле суурилуулсан: тохиргоонд согог байж магадгүй — функц бүрийг сорь"); }
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); spark.tick(dt);
      if (an >= 0) { const a0 = an; an += dt / 3.5; if (Math.floor(a0 * 10) !== Math.floor(an * 10)) relayScr(); if (an >= 1) { an = -1; X.act("run", { disabled: false }); spark.set([]); const html = verdict(); relayScr(); X.result(html); X.step(5);
        X.row([R.sc, "Сценари", "системийн үйл явдал", "—", R.trip >= 0 ? `${nf(R.trip, 3)} с` : "ажиллаагүй", "—", R.trip >= 0 ? `ажилласан → ${OUT[R.sc]}` : "ажиллаагүй"]); } }
      if (ti >= 0 && TP) { tt += dt; if (tt >= 0.7) { tt = 0; const p = TP.pts[TP.n]; TP.n++; ledS[fx()] = p && p.m != null && p.u === "с" ? 1 : 0; if (TP.n >= TP.pts.length) testDone(); redraw(); } } },
    read() { const pass = TP ? TP.pts.slice(0, TP.n).filter((q) => q.ok).length : 0, last = TP && TP.n ? TP.pts[TP.n - 1] : null; return [["Функц", SCN[P.sc].split(" — ")[0]], ["Сорил", TP ? `${TP.n}/${TP.pts.length}` : "—"], ["Тэнцсэн", String(pass)], ["Сүүлийн хэмжилт", last ? fM(last) : "—"], ["Сценари", R && R.sc === P.sc ? (R.trip >= 0 ? nf(R.trip, 3) + " с" : "ажиллаагүй") : "—"]]; },
    busy: () => an >= 0 || ti >= 0,
    snap: () => ({ seed, def, n: TP ? TP.n : 0, led: ledS.slice(), cb: Array.from(cbOpen) }),
    load(s) { if (!s || an >= 0 || ti >= 0) return; let d = false; const ns = lseed(s.seed, seed), nd = ok(DEF, s.def) ? s.def : def;
      if (ns !== seed || nd !== def || !TP || TP.fn !== P.sc) { seed = ns; def = nd; newPlan(); d = true; }
      const n = lnum(s.n, 0, TP.pts.length, TP.n) | 0; if (n !== TP.n) { TP.n = n; d = true; }
      if (Array.isArray(s.led)) { const l = [0, 1, 2, 3, 4].map((i) => (s.led[i] ? 1 : 0)); if (l.join() !== ledS.join()) { ledS = l; d = true; } }
      if (Array.isArray(s.cb)) for (let b = 0; b < 5; b++) { const v = s.cb[b] ? 1 : 0; if (cbOpen[b] !== v) { cbOpen[b] = v; d = true; } }
      if (d) redraw(); },
    dispose() {},
  };
};


/* ======================= data — эрчим хүчний өгөгдлийн аналитик: баганан сан, кластер, гажиг ======================= */
M.data = (X) => {
  const P = X.p, NC = 120, ND = 56, NI = 96, NR = 16, TY = ["Орон сууц", "Гэр хороолол (цахилгаан халаагуур)", "Оффис", "Худалдаа, үйлчилгээ", "Үйлдвэр (2 ээлж)"], TC = ["#2563eb", "#dc2626", "#16a34a", "#f59e0b", "#7c3aed"];
  const CODEC = { none: ["Шахалтгүй", 1], lz4: ["LZ4", 3.2], zstd: ["ZSTD(3)", 5.0], dz: ["Delta + ZSTD", 7.2], gor: ["DoubleDelta + Gorilla (тооцоолсон)", 0] };
  const QN = { q1: "Нэг тоолуур, 1 сар (15 мин)", q2: "Бүх тоолуур, 1 өдрийн нийлбэр", q3: "5 % тоолуур (хороолол), 1 жилийн оргил" };
  X.add(X.box(16, 0.04, 7, "#cbd5e1", { r: 0.9 }), 0, 0, 0);
  // өгөгдлийн төвийн тавиурууд (LED-тэй), 3D өгөгдлийн «куб» (56 өдөр × 48 хагас цаг), дэлгэцүүд
  const rk = imesh(X, kit(X, [[boxG(0.62, 2.0, 0.9), "#111827"], [boxG(0.54, 1.8, 0.01, 0, 0.1, 0.451), "#1f2937"]]), own(X, "#ffffff", { vc: true, r: 0.5, m: 0.3 }), NR);
  for (let i = 0; i < NR; i++) put(rk, i, -7.0 + (i % 8) * 0.66, 0.05, i < 8 ? -2.6 : -0.9, 1, 1, 1, i < 8 ? 0 : Math.PI); rk.instanceMatrix.needsUpdate = true; X.tag(rk, "ClickHouse кластер: 4 shard × 2 реплик, NVMe; MergeTree хүснэгт meter_readings");
  const ledN = NR * 6, led = imesh(X, boxG(0.4, 0.03, 0.02), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), ledN); for (let i = 0; i < ledN; i++) { const r = i / 6 | 0, k = i % 6; put(led, i, -7.0 + (r % 8) * 0.66, 0.35 + k * 0.28, r < 8 ? -2.6 + 0.47 : -0.9 - 0.47); } led.instanceMatrix.needsUpdate = true;
  const NB = ND * 48, cube = imesh(X, boxG(0.07, 1, 0.07), own(X, "#ffffff", { r: 0.6 }), NB); cube.castShadow = false; X.tag(cube, "Сонгосон тоолуурын 56 өдөр × 48 хагас цаг: өндөр — хэрэглээ, улаан — илэрсэн гажиг, саарал — дутуу");
  const cx0 = 0.6, cz0 = -1.4, cdx = 0.09, cdz = 0.105, ptr = ptrTrack(X);
  X.tag(cube, "Өгөгдлийн куб: дарж тухайн өдөр, цагийн утгыг харах", () => { const h = ptr.hit(cube); if (!h || !A) return; const d = h.instanceId / 48 | 0, j = h.instanceId % 48, t = d * NI + j * 2, v = A.x[t]; X.note(`${d + 1}-р өдөр ${String(j / 2 | 0).padStart(2, "0")}:${j % 2 ? "30" : "00"} — ${Number.isFinite(v) ? nf(v * 4, 2) + " кВт" : "дутуу"}${A.flag[t] ? " · гажиг (|z| > k)" : ""}${A.tru[t] ? " · бодит гажиг" : ""}`); });
  const wq = wall(X, 4.8, 2.3, -4.6, 2.75, -3.4, { leg: true }), wc = wall(X, 5.6, 2.3, 2.6, 2.75, -3.4, { leg: true }); X.tag(wq.scr.mesh, "Хүсэлтийн төлөвлөгөө: хуваалт, гранул, уншсан байт"); X.tag(wc.scr.mesh, "Ачааллын профайлын кластер (Уордын арга), гажгийн тайлан");
  const hp = pal(X, ["#0ea5e9", "#22c55e", "#facc15", "#f97316"]), cA = X.col("#ef4444"), cM = X.col("#94a3b8"), cLo = X.col("#1e293b"), cHi = X.col("#38bdf8");

  let seed = 1, G = null, Qr = null, C = null, A = null, view = "q", qa = -1;
  const prof = (ty, h, r) => { const e = (c, w) => Math.exp(-((h - c) ** 2) / w);
    return ty === 0 ? 0.35 + 0.35 * e(8, 2) + 0.9 * e(20, 4) : ty === 1 ? 0.5 + 1.1 * (h < 6 || h >= 22 ? 1 : 0) + 0.6 * e(19, 3) : ty === 2 ? 0.15 + 1.0 * (h >= 8.5 && h < 18 ? 1 : 0) * (0.9 + 0.1 * r) : ty === 3 ? 0.25 + 0.9 * (h >= 10 && h < 21 ? 1 : 0) : 0.4 + 0.9 * (h >= 7 && h < 23 ? 1 : 0) - 0.2 * e(12.5, 0.5); };
  function gen() {
    const r = rng(seed), cus = []; for (let i = 0; i < NC; i++) { const ty = i % 5, p = new Float64Array(24), sc = 0.6 + r() * 0.8, sh = (r() - 0.5) * 1.2; for (let h = 0; h < 24; h++) p[h] = Math.max(0.02, prof(ty, (h + 0.5 + sh + 24) % 24, r()) * sc * (1 + 0.08 * r.g())); cus.push({ ty, p }); }
    // нэг тоолуурын 8 долоо хоног (15 мин) + гажиг: огцом өсөлт, хулгай (−45 %), гацсан утга, тэг, дутуу
    const x = new Float64Array(ND * NI), tru = new Uint8Array(ND * NI), base = 0.55 + r() * 0.3;
    for (let t = 0; t < ND * NI; t++) { const d = t / NI | 0, h = (t % NI) / 4, we = d % 7 >= 5 ? 1.15 : 1; x[t] = Math.max(0.01, base * prof(0, h, 0.5) * we / 4 * (1 + 0.12 * r.g())); }
    const thS = 30 + ((r() * 8) | 0); for (let t = thS * NI; t < (thS + 6) * NI; t++) { x[t] *= 0.55; tru[t] = 1; }
    for (let k = 0; k < 9; k++) { const t = (r() * ND * NI) | 0; x[t] *= 5 + r() * 4; tru[t] = 1; }
    { const t0 = ((12 + r() * 6) | 0) * NI + 40; for (let t = t0; t < t0 + 30; t++) { x[t] = x[t0]; tru[t] = 1; } }
    { const t0 = ((45 + r() * 6) | 0) * NI + 10; for (let t = t0; t < t0 + 24; t++) { x[t] = 0; tru[t] = 1; } }
    for (let k = 0; k < 14; k++) { const t = (r() * ND * NI) | 0, L = 1 + ((r() * 6) | 0); for (let q = t; q < Math.min(ND * NI, t + L); q++) x[q] = NaN; }
    G = { cus, x, tru, thS };
  }
  // Gorilla XOR + DoubleDelta битийн тоо (жинхэнэ тооцоо, Float32)
  function gorBits() {
    const f = new Float32Array(1), u = new Uint32Array(f.buffer), x = G.x; let prev = 0, pl = 33, pt = 33, bits = 64, n = 0;
    for (let t = 0; t < x.length; t++) { if (!Number.isFinite(x[t])) continue; f[0] = x[t]; const v = u[0], xr = (v ^ prev) >>> 0; prev = v; n++; if (!xr) { bits += 1; continue; }
      const lz = Math.clz32(xr), tz = 31 - Math.clz32(xr & -xr); if (lz >= pl && tz >= pt && pl < 33) bits += 2 + (32 - pl - pt); else { bits += 2 + 5 + 6 + (32 - lz - tz); pl = lz; pt = tz; } }
    const ts = n * 1 + 64, val = bits; return { bpv: (val + ts) / Math.max(1, n), ratio: (n * 8 * 8) / (val + ts + n * 0.2) };
  }
  // хүсэлт: хуваалт (partition pruning) ба ORDER BY (primary index, 8192 мөрийн гранул)-аар уншсан мөр → хугацаа
  function query(o = {}) {
    const N = +P.N, yr = +P.yr, part = o.part || P.part, q = P.q, om = P.ord === "mt", rows = N * NI * 365 * yr, gr = 8192, gb = gorBits();
    const rt = P.codec === "gor" ? gb.ratio * (om ? 1 : 0.55) : (CODEC[P.codec] || CODEC.lz4)[1] * (om ? 1 : 0.6), comp = rows * 13 / rt;
    const parts = part === "day" ? 365 * yr : part === "month" ? 12 * yr : 64, perY = rows / yr; let rr, po, by;
    if (q === "q1") { by = 9; po = part === "day" ? 30 : 1; rr = om ? po * gr * Math.ceil(NI * 30 / po / gr + 1) : part === "hash" ? rows / 64 / (12 * yr) : rows * 30 / (365 * yr); }
    else if (q === "q2") { by = 8; po = part === "hash" ? 64 : 1; rr = om ? (part === "day" ? rows / (365 * yr) : part === "month" ? rows / (12 * yr) : Math.min(rows, N * gr)) : rows / (365 * yr) + po * gr; }
    else { by = 9; po = part === "day" ? 365 : part === "month" ? 12 : 64; rr = om ? Math.min(perY, 0.05 * N * (part === "hash" ? 6 : part === "month" ? 24 : 365) * gr) : perY; }
    rr = Math.min(rows, rr); const fr = rr / rows, rd = rr * by / rt, t = rd / 2e9 + rr * by / 9.6e9 + po * 0.0004 + 0.005;
    const r = { rows, comp, rt, parts, fr, rd, t, gb, warn: parts > 1000, rr }; if (!o.part) Qr = r; return r;
  }
  // Уордын шаталсан кластерчлал (Ланс–Уильямс), нормчилсон 24 цагийн профайл
  function ward() {
    const v = G.cus.map((c) => { const s = c.p.reduce((a, b) => a + b, 0); return Array.from(c.p, (q) => q / s * 24); }), n = v.length, Dm = Array.from({ length: n }, () => new Float64Array(n)), sz = new Array(n).fill(1), act = new Array(n).fill(true), mem = v.map((_, i) => [i]), mg = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { let s = 0; for (let h = 0; h < 24; h++) s += (v[i][h] - v[j][h]) ** 2; Dm[i][j] = Dm[j][i] = s; }
    for (let it = 0; it < n - 1; it++) { let bi = -1, bj = -1, bd = Infinity; for (let i = 0; i < n; i++) if (act[i]) for (let j = i + 1; j < n; j++) if (act[j] && Dm[i][j] < bd) { bd = Dm[i][j]; bi = i; bj = j; }
      mg.push([bi, bj, bd, mem[bi].length + mem[bj].length]); for (let k = 0; k < n; k++) if (act[k] && k !== bi && k !== bj) { const a = sz[bi], b = sz[bj], c = sz[k]; Dm[bi][k] = Dm[k][bi] = ((a + c) * Dm[bi][k] + (b + c) * Dm[bj][k] - c * bd) / (a + b + c); }
      sz[bi] += sz[bj]; act[bj] = false; mem[bi] = mem[bi].concat(mem[bj]); mem[bj] = null; if (n - 1 - it === +P.k) C = { cl: mem.filter(Boolean).map((m) => m.slice()) }; }
    if (+P.k <= 1) C = { cl: [v.map((_, i) => i)] };
    let pur = 0; C.cl.forEach((m) => { const cnt = [0, 0, 0, 0, 0]; m.forEach((i) => cnt[G.cus[i].ty]++); pur += Math.max(...cnt); }); C.pur = pur / n; C.mg = mg; C.v = v;
    C.mean = C.cl.map((m) => { const a = new Array(24).fill(0); m.forEach((i) => v[i].forEach((q, h) => (a[h] += q / m.length))); const cnt = [0, 0, 0, 0, 0]; m.forEach((i) => cnt[G.cus[i].ty]++); return { a, n: m.length, ty: cnt.indexOf(Math.max(...cnt)) }; });
    C.jump = mg.slice(-8).map((q) => q[2]); return C;
  }
  // гажиг: улирлын медиан профайл (ажлын/амралтын өдөр × 96) → үлдэгдэл → 7 хоногийн гулсах робаст z (медиан, 1.4826·MAD) + өдрийн CUSUM
  function anom() {
    const x = G.x, n = x.length, s = new Float64Array(n), z = new Float64Array(n), flag = new Uint8Array(n), k = +P.zk;
    for (let i = 0; i < NI; i++) for (const we of [0, 1]) { const a = []; for (let d = 0; d < ND; d++) if ((d % 7 >= 5 ? 1 : 0) === we && Number.isFinite(x[d * NI + i])) a.push(x[d * NI + i]); a.sort((p, q) => p - q); const m = a.length ? a[a.length >> 1] : 0; for (let d = 0; d < ND; d++) if ((d % 7 >= 5 ? 1 : 0) === we) s[d * NI + i] = m; }
    const r = Array.from(x, (v, t) => Number.isFinite(v) ? v - s[t] : NaN), med = (a) => { const b = a.filter(Number.isFinite).sort((p, q) => p - q); return b.length ? b[b.length >> 1] : 0; };
    for (let d = 0; d < ND; d++) { const lo = Math.max(0, d - 7) * NI, hi = Math.min(ND, d + 1) * NI, w = r.slice(lo, hi), m = med(w), mad = med(w.map((q) => Math.abs(q - m))) * 1.4826 || 1e-3;
      for (let t = d * NI; t < (d + 1) * NI; t++) { z[t] = Number.isFinite(r[t]) ? (r[t] - m) / mad : 0; if (Math.abs(z[t]) > k) flag[t] = 1; } }
    for (let t = 1; t < n - 1; t++) if (Number.isFinite(x[t]) && x[t] === x[t - 1] && x[t] === x[t + 1] && x[t] > 0) flag[t] = 1;
    const day = []; for (let d = 0; d < ND; d++) { let a = 0, b = 0; for (let t = d * NI; t < (d + 1) * NI; t++) if (Number.isFinite(x[t])) { a += x[t]; b += s[t]; } day.push(a / Math.max(1e-6, b)); }
    let cs = 0, cd = -1; for (let d = 7; d < ND; d++) { cs = Math.max(0, cs + (1 - day[d]) - 0.12); if (cs > 0.8 && cd < 0) cd = d; } if (cd >= 0) for (let d = Math.max(0, cd - 2); d < Math.min(ND, cd + 6); d++) if (day[d] < 0.8) for (let t = d * NI; t < (d + 1) * NI; t++) flag[t] = 1;
    let tp = 0, fp = 0, fn = 0, miss = 0; for (let t = 0; t < n; t++) { if (!Number.isFinite(x[t])) { miss++; continue; } if (flag[t] && G.tru[t]) tp++; else if (flag[t]) fp++; else if (G.tru[t]) fn++; }
    A = { x, s, z, flag, tru: G.tru, tp, fp, fn, prec: tp / Math.max(1, tp + fp), rec: tp / Math.max(1, tp + fn), miss, comp: 1 - miss / n, cd }; return A;
  }
  function drawCube() {
    const a = A || { x: G.x, flag: null }, mx = 0.6; for (let d = 0; d < ND; d++) for (let j = 0; j < 48; j++) { const i = d * 48 + j, t = d * NI + j * 2, v = (a.x[t] + a.x[t + 1]) / 2, ok2 = Number.isFinite(v);
      put(cube, i, cx0 + d * cdx, 0.05, cz0 + j * cdz, 1, ok2 ? clamp(v / mx * 1.4, 0.02, 2.2) : 0.04, 1); cube.setColorAt(i, !ok2 ? cM : a.flag && (a.flag[t] || a.flag[t + 1]) ? cA : hp(clamp(v / mx, 0, 1))); }
    cube.instanceMatrix.needsUpdate = true; if (cube.instanceColor) cube.instanceColor.needsUpdate = true;
  }
  function scrQ() { const q = Qr; wq.scr.set((c, W, H) => {
    txt(c, `meter_readings · ${nf(q.rows / 1e9, 2)} млрд мөр`, 18, 26, { f: F(21, 800), c: "#93c5fd", mw: W - 36 });
    kv(c, [["ORDER BY", P.ord === "mt" ? "(meter_id, ts)" : "(ts, meter_id)"], ["PARTITION BY", { month: "toYYYYMM(ts)", day: "toDate(ts)", hash: "meter_id % 64" }[P.part]], ["Кодек", CODEC[P.codec][0]], ["Шахалт", `×${nf(q.rt, 1)} → ${nf(q.comp / 1e12, 2)} ТБ`], ["Gorilla бит/утга", nf(q.gb.bpv, 1)], ["Хуваалт (part)", `${grp(q.parts)}${q.warn ? " — хэт олон!" : ""}`, q.warn ? "#fca5a5" : "#e2e8f0"], [QN[P.q], ""], ["Уншсан (шахсан)", `${nf(q.rd / 1e9, 3)} ГБ (${nf(q.fr * 100, 3)} %)`], ["Хугацаа", `${nf(q.t * 1000, 0)} мс`, q.t > 1 ? "#fca5a5" : "#86efac"]], 18, 62, W - 36, 30, 17); }); }
  function scrC() { wc.scr.set((c, W, H) => {
    if (view === "a" && A) { txt(c, `ГАЖИГ · робаст z (k = ${+P.zk}) + CUSUM`, 18, 26, { f: F(21, 800), c: "#fca5a5" }); const m = ax(c, 70, 50, W - 100, H - 110, [0, ND], [-8, 8], { xl: "өдөр", yl: "z", nx: 8, ny: 4 }); c.fillStyle = "#38bdf8";
      for (let t = 0; t < ND * NI; t += 2) { const v = clamp(A.z[t], -8, 8); c.fillStyle = A.flag[t] ? "#ef4444" : "#38bdf8"; c.fillRect(m.x(t / NI), m.y(v), 2, 2); }
      txt(c, `нарийвчлал ${nf(A.prec * 100, 1)} % · бүрэн илрүүлэлт ${nf(A.rec * 100, 1)} % · бүрэн байдал ${nf(A.comp * 100, 2)} %`, 70, H - 16, { f: F(17, 700), c: "#e2e8f0", mw: W - 90 }); return; }
    if (!C) { txt(c, "«Кластерчлах»-ыг дар", 18, 40, { f: F(22, 700), c: "#94a3b8" }); return; }
    txt(c, `УОРДЫН КЛАСТЕР · k = ${C.cl.length} · цэвэр байдал ${nf(C.pur * 100, 1)} %`, 18, 26, { f: F(21, 800), c: "#93c5fd" }); const m = ax(c, 70, 52, W * 0.62, H - 110, [0, 24], [0, 3], { xl: "цаг", yl: "норм. ачаалал", nx: 6, ny: 3, fx: (v) => nf(v, 0) });
    C.mean.forEach((q, k) => { pl(c, m, q.a.map((v, h) => [h + 0.5, v]), TC[q.ty], 3); txt(c, `${k + 1}: ${TY[q.ty]} (${q.n})`, W * 0.62 + 90, 70 + k * 28, { f: F(16, 700), c: TC[q.ty], mw: W * 0.38 - 100 }); }); }); }
  function leds(t) { const busy = qa >= 0 ? clamp(Qr.fr * 40 + 0.15, 0.15, 1) : 0.05; for (let i = 0; i < ledN; i++) led.setColorAt(i, ((i * 7919 + (t * 12 | 0)) % 97) / 97 < busy ? cHi : cLo); if (led.instanceColor) led.instanceColor.needsUpdate = true; }
  function chart() {
    X.bars(null);
    if (view === "q") { const out = ["month", "day", "hash"].map((pt) => [`${{ month: "сараар", day: "өдрөөр", hash: "хэшээр" }[pt]}`, +(query({ part: pt }).t * 1000).toFixed(1), pt === P.part ? "#f59e0b" : "#0284c7"]); X.chartCfg({ x: "Хуваалт", y: `${QN[P.q]}, мс`, type: "line", series: [{ n: "t" }], lines: [], xr: null, yr: null }); X.bars(out); }
    else if (view === "c") { X.chartCfg({ x: "Нэгтгэлийн алхам (сүүлийн 8)", y: "Уордын зай ΔESS", type: "both", series: [{ n: "Үсрэлт", c: "#7c3aed" }], lines: [], xr: null, yr: null }); X.plotSet(0, C.jump.map((v, i) => [8 - i, +v.toFixed(3)])); }
    else { const pts = []; for (let t = 0; t < ND * NI; t += 8) if (Number.isFinite(A.x[t])) pts.push([+(t / NI).toFixed(2), +(A.x[t] * 4).toFixed(3)]); X.chartCfg({ x: "Өдөр", y: "Ачаалал, кВт", type: "line", series: [{ n: "Хэмжсэн", c: "#0891b2" }], lines: G ? [{ x: G.thS, n: "Хулгай эхлэв (бодит)", c: "#dc2626" }] : [], xr: null, yr: null }); X.plotSet(0, pts); }
  }
  function refresh() { query(); scrQ(); scrC(); drawCube(); chart(); leds(0); }

  return {
    title: "Эрчим хүчний өгөгдлийн аналитик: 15 минутын тоолуурын сан, шахалт ба хуваалт, ачааллын профайлын кластер, гажиг илрүүлэлт",
    goal: "Олон сая ухаалаг тоолуурын <b>15 минутын өгөгдлийн баганан санг</b> (MergeTree: ORDER BY, PARTITION BY, кодек) зохиож хэмжээ, хүсэлтийн хурдыг тооцох; Gorilla/DoubleDelta шахалтын битийг бодит өгөгдөл дээр тоолох; 120 хэрэглэгчийн <b>ачааллын профайлыг Уордын шаталсан аргаар</b> кластерчилж хэрэглэгчийн төрлийг таних; нэг тоолуурын 8 долоо хоногийн цувааг <b>улирлын задаргаа + робаст z + CUSUM</b>-аар шинжилж хулгай, гацсан, огцом өсөлтийг илрүүлэх, <b>бүрэн байдлыг</b> үнэлэх.",
    kit: ["ClickHouse маягийн кластер (4 shard × 2 реплик, NVMe)", "meter_readings: meter_id UInt32, ts DateTime, kwh Float32, q UInt8 (13 байт/мөр)", "120 хэрэглэгчийн өдрийн профайл (5 төрөл)", "Нэг тоолуурын 56 хоног × 96 интервал, тарьсан гажигтай"],
    theory: "<p><b>Хадгалалт:</b> мөр = N × 96 × 365 × жил; баганан шахалт — ORDER BY (meter_id, ts) үед meter_id урт давталттай, ts тогтмол алхамтай (DoubleDelta ≈ 1 бит), утга Gorilla XOR (өмнөх утгатай XOR, тэргүүлэх/төгсгөлийн тэгийг алгасна). Primary index гранул 8192 мөр — хүсэлт гранул ба хуваалтыг (partition pruning) алгасах тусам бага уншина. Хуваалт хэт олон (&gt; 1000) бол merge, метадата, insert удааширна (сургалтын хурд: диск 2 ГБ/с, CPU 8 × 1.2 ГБ/с).</p>" +
      "<p><b>Уордын арга:</b> алхам бүрд ESS-ийн өсөлт хамгийн бага хоёр кластерыг нэгтгэнэ, Ланс–Уильямс: d(k, i∪j) = [(n<sub>i</sub>+n<sub>k</sub>)d<sub>ik</sub> + (n<sub>j</sub>+n<sub>k</sub>)d<sub>jk</sub> − n<sub>k</sub>d<sub>ij</sub>]/(n<sub>i</sub>+n<sub>j</sub>+n<sub>k</sub>); профайлыг өдрийн нийлбэрээр нормчилно (хэлбэр харьцуулах). Цэвэр байдал = Σ max(ангийн тоо)/n.</p>" +
      "<p><b>Гажиг:</b> s(t) — ажлын/амралтын өдрийн интервал бүрийн медиан; r = x − s; z = (r − med)/(1.4826·MAD) 7 хоногийн цонхонд; |z| &gt; k → гажиг; гацсан утга (3 дараалсан ижил), өдрийн харьцааны CUSUM (хулгай — түвшний бууралт). Нарийвчлал TP/(TP+FP), бүрэн илрүүлэлт TP/(TP+FN).</p>",
    safety: "15 минутын ачааллын өгөгдлөөс өрхийн амьдралын хэв маяг (гэртээ байгаа эсэх) таагдана — хувийн мэдээллийн хуулийн дагуу нэрийг нууцлах (псевдоним), хандалтын эрх, аудит, хадгалах хугацааг тогтооно. Хулгайн сэжиг нь зөвхөн газар дээрх шалгалтын жагсаалт — хэрэглэгчийг автоматаар буруутгахгүй.",
    steps: ["Хадгалалтын хэмжээ, шахалтыг кодекоор харьцуул", "Хуваалт ба ORDER BY-аар 3 төрлийн хүсэлтийн хугацааг тооцоол", "120 профайлыг Уордын аргаар кластерчилж цэвэр байдлыг бүртгэ", "k-г өөрчилж нэгтгэлийн үсрэлтээс оновчтой тоог сонго", "Робаст z ба CUSUM-аар гажгийг илрүүлж нарийвчлал/бүрэн илрүүлэлтийг үнэл", "Өгөгдлийн бүрэн байдал (дутуу интервал)-ыг тайлагна"],
    params: [
      { k: "N", n: "Тоолуурын тоо", opts: [["10000", "10 000"], ["100000", "100 000"], ["500000", "500 000"], ["1000000", "1 000 000"]], v: "500000" },
      { k: "yr", n: "Хадгалах хугацаа", u: "жил", min: 1, max: 5, step: 1, v: 3 },
      { k: "codec", n: "Кодек", opts: Object.entries(CODEC).map(([k, v]) => [k, v[0]]), v: "gor" },
      { k: "part", n: "PARTITION BY", opts: [["month", "Сараар"], ["day", "Өдрөөр"], ["hash", "meter_id % 64"]], v: "month" },
      { k: "ord", n: "ORDER BY", opts: [["mt", "(meter_id, ts)"], ["tm", "(ts, meter_id)"]], v: "mt" },
      { k: "q", n: "Хүсэлт", opts: Object.entries(QN), v: "q1" },
      { k: "k", n: "Кластерын тоо k", min: 2, max: 8, step: 1, v: 5 },
      { k: "zk", n: "Гажгийн босго |z| > k", min: 2, max: 8, step: 0.5, v: 4 },
    ],
    actions: [{ k: "query", n: "Хүсэлт ажиллуулах", pri: true, icon: "search" }, { k: "clus", n: "Кластерчлах (Уорд)", icon: "board" }, { k: "anom", n: "Гажиг илрүүлэх", icon: "eye" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "seed", n: "Шинэ өгөгдөл", icon: "shuffle" }],
    chart: { x: "Хуваалт", y: "мс", type: "line", series: [{ n: "t" }] },
    cols: ["Туршилт", "Тохиргоо", "Хэмжээ / k / босго", "Шахалт / цэвэр", "Уншсан / нарийвчлал", "Хугацаа / бүрэн илрүүлэлт", "Тайлбар"],
    view: { pos: [-0.1, 8.3, 13.2], target: [-0.6, 1, -0.6] },
    reset() { seed = newSeed(); C = null; A = null; view = "q"; qa = -1; gen(); refresh(); X.result(null); },
    onParam(k) { if (!G) return; if (k === "k" && C) { ward(); view = "c"; } if (k === "zk" && A) { anom(); view = "a"; } refresh(); },
    onAction(k) {
      if (k === "query") { query(); qa = 0; view = "q"; refresh(); X.step(0); X.step(1); X.row(["Хүсэлт", `${QN[P.q]}; ${P.part}; ${P.ord === "mt" ? "(meter, ts)" : "(ts, meter)"}`, `${nf(Qr.rows / 1e9, 2)} млрд мөр`, `×${nf(Qr.rt, 1)} → ${nf(Qr.comp / 1e12, 2)} ТБ`, `${nf(Qr.rd / 1e9, 3)} ГБ`, `${nf(Qr.t * 1000, 0)} мс`, Qr.warn ? "хуваалт хэт олон" : CODEC[P.codec][0]]);
        X.result(`<b>${QN[P.q]}:</b> ${nf(Qr.rows / 1e9, 2)} млрд мөр (${nf(Qr.rows * 13 / 1e12, 2)} ТБ түүхий) → ${CODEC[P.codec][0]} ×${nf(Qr.rt, 1)} = ${nf(Qr.comp / 1e12, 2)} ТБ. Хуваалт ба индексээр ${grp(Math.round(Qr.rr))} мөр (${(Qr.fr * 100).toPrecision(2)} %) уншиж ≈ ${nf(Qr.t * 1000, 0)} мс. ${Qr.warn ? "Өдрөөр хуваахад part хэт олон — сараар хувааж ORDER BY-аар хайлтыг хурдасга." : ""} Gorilla: ${nf(Qr.gb.bpv, 1)} бит/утга (бодит цуваан дээр тоолсон).`); }
      else if (k === "clus") { ward(); view = "c"; refresh(); X.step(2); if (+P.k !== 5) X.step(3); X.row(["Кластер (Уорд)", `k = ${C.cl.length}`, `${NC} профайл`, `${nf(C.pur * 100, 1)} %`, "—", "—", C.mean.map((q) => `${TY[q.ty].split(" ")[0]} ${q.n}`).join(", ")]);
        X.result(`<b>Уордын кластер (k = ${C.cl.length}):</b> цэвэр байдал ${nf(C.pur * 100, 1)} %. ${C.mean.map((q, i) => `${i + 1}) ${TY[q.ty]} — ${q.n}`).join("; ")}. Нэгтгэлийн сүүлийн алхмуудын ΔESS-ийн огцом үсрэлт (графикт) оновчтой k-г заана; гэр хороолол (шөнийн халаагуур) ба оффис хэлбэрээрээ тод ялгарна.`); }
      else if (k === "anom") { anom(); view = "a"; refresh(); X.step(4); X.step(5); X.row(["Гажиг", `|z| > ${+P.zk}`, `${ND} хоног`, "—", `${nf(A.prec * 100, 1)} %`, `${nf(A.rec * 100, 1)} %`, `бүрэн байдал ${nf(A.comp * 100, 2)} %, TP ${A.tp}, FP ${A.fp}, FN ${A.fn}`]);
        X.result(`<b>Гажиг илрүүлэлт:</b> нарийвчлал ${nf(A.prec * 100, 1)} %, бүрэн илрүүлэлт ${nf(A.rec * 100, 1)} % (TP ${A.tp}, FP ${A.fp}, FN ${A.fn}). CUSUM ${A.cd >= 0 ? `${A.cd + 1}-р өдөр түвшний бууралт (хулгай) илрүүлэв (бодит ${G.thS + 1}-р өдөр)` : "түвшний бууралт илрүүлсэнгүй"}. Бүрэн байдал ${nf(A.comp * 100, 2)} % — дутуу ${A.miss} интервал. k-г бууруулбал бүрэн илрүүлэлт өсөж, хуурамч дохио нэмэгдэнэ.`); }
      else if (k === "rec") { X.row(["Бүртгэл", `${P.part}/${P.ord}/${P.codec}`, `${nf(Qr.rows / 1e9, 2)} млрд`, C ? `${nf(C.pur * 100, 1)} %` : "—", A ? `${nf(A.prec * 100, 1)} %` : "—", A ? `${nf(A.rec * 100, 1)} %` : "—", `${nf(Qr.t * 1000, 0)} мс`]); }
      else if (k === "seed") { seed = newSeed(); gen(); if (C) ward(); if (A) anom(); refresh(); }
    },
    tick(dt, t) { dt = clamp(fin(dt), 0, 0.05); if (qa >= 0) { qa += dt; if ((qa * 8 | 0) !== ((qa - dt) * 8 | 0)) leds(qa); if (qa > clamp(Qr.t, 0.6, 4)) { qa = -1; leds(0); } } },
    read() { if (!Qr) return []; return [["Мөр", nf(Qr.rows / 1e9, 2), "млрд"], ["Шахсан хэмжээ", nf(Qr.comp / 1e12, 2), "ТБ"], ["Хүсэлтийн хугацаа", nf(Qr.t * 1000, 0), "мс"], ["Кластерын цэвэр байдал", C ? nf(C.pur * 100, 1) : "—", "%"], ["Гажгийн нарийвчлал", A ? nf(A.prec * 100, 1) : "—", "%"]]; },
    busy: () => qa >= 0,
    snap: () => ({ seed, c: !!C, a: !!A }),
    load(s) { if (!s) return; const ns = lseed(s.seed, seed); if (ns !== seed || !G) { seed = ns; gen(); C = null; A = null; } if (s.c && !C) ward(); if (s.a && !A) anom(); refresh(); },
    dispose() { ptr.off(); },
  };
};

/* ======================= bms — 3 давхар оффисын BMS: BACnet цэг, бүсийн RC загвар, AHU, оновчтой эхлэлт, гэрэлтүүлэг, оргил хязгаар, ISO 50001 ======================= */
M.bms = (X) => {
  const P = X.p, NZ = 12, NM = 1440, BX = -3.0, BZ = -0.7, W = 6.0, D = 3.4, FH = 1.0, Y0 = 0.05, NEV = 8, ZC = 9e6, QMX = 15000, VD = 0.18, RCP = 1.2 * 1005;
  const ON = ["Хойд", "Зүүн", "Өмнөд", "Баруун"], RECT = [[-3, 3, -1.7, -0.75], [1.5, 3, -0.75, 0.75], [-3, 3, 0.75, 1.7], [-3, -1.5, -0.75, 0.75]], DF = [0.02, 0.03, 0.04, 0.03];
  const UA = []; for (let z = 0; z < NZ; z++) UA.push([118, 104, 96, 104][z & 3] + ((z >> 2) === 2 ? 45 : 0) + ((z >> 2) === 0 ? 25 : 0));
  const HDDN = [1228, 969, 787, 504, 301, 110, 60, 100, 282, 574, 888, 1153], CTL = { none: "Байнга 21 °C", fix: "Тогтмол хуваарь", opt: "Оновчтой эхлэлт/зогсолт" }, LIT = { man: "Гар (07–20 цаг)", occ: "Байршил мэдрэгч", day: "Байршил + өдрийн гэрэл" };
  ground(X, 16.2, 7.2, "#c9d1bd");
  // барилга: хучилт, арын/хажуу хана, гол хэсэг (шат, лифт), фасадын хүрээ + шилэн фасад
  const bk = []; for (let f = 0; f <= 3; f++) bk.push([boxG(W + 0.1, 0.08, D + 0.1, 0, f * FH), f === 3 ? "#64748b" : "#d6d3d1"]);
  bk.push([boxG(W, 3 * FH, 0.08, 0, 0, -D / 2), "#e7e5e4"], [boxG(0.08, 3 * FH, D, -W / 2, 0, 0), "#e7e5e4"], [boxG(0.08, 3 * FH, D, W / 2, 0, 0), "#e7e5e4"], [boxG(2.9, 3 * FH, 1.4, 0, 0, 0), "#a8a29e"]);
  for (const x of [-3, -1.5, 0, 1.5, 3]) bk.push([boxG(0.05, 3 * FH, 0.05, x, 0, D / 2 + 0.03), "#334155"]);
  const bld = X.add(new T.Mesh(kit(X, bk), own(X, "#ffffff", { vc: true, r: 0.8 })), BX, Y0, BZ); X.tag(bld, "3 давхар оффис (1800 м², 12 бүс: давхар бүрд хойд, зүүн, өмнөд, баруун + гол хэсэг)");
  X.add(new T.Mesh(boxG(W, 3 * FH, 0.02, 0, 0, D / 2 + 0.05), own(X, "#bae6fd", { op: 0.14, r: 0.1, m: 0.2 })), BX, Y0, BZ);
  const tl = imesh(X, boxG(1, 0.025, 1), own(X, "#ffffff", { r: 0.85 }), NZ), lum = imesh(X, boxG(0.42, 0.02, 0.18), new T.MeshBasicMaterial({ color: X.col("#ffffff") }), NZ * 4);
  const ppl = imesh(X, kit(X, [[cylG(0.045, 0.2, 0, 0, 0, 8), "#1e40af"], [new T.SphereGeometry(0.045, 8, 6).translate(0, 0.25, 0), "#f5d0a9"]]), own(X, "#ffffff", { vc: true }), NZ * 3);
  const zc = []; for (let z = 0; z < NZ; z++) { const f = z >> 2, [x0, x1, z0, z1] = RECT[z & 3], cx = BX + (x0 + x1) / 2, cz = BZ + (z0 + z1) / 2, sx = x1 - x0, sz = z1 - z0, y = Y0 + f * FH + 0.08; zc.push([cx, y, cz, sx, sz]);
    put(tl, z, cx, y, cz, sx - 0.06, 1, sz - 0.06); for (let k = 0; k < 4; k++) put(lum, z * 4 + k, cx + ((k & 1) - 0.5) * sx / 2, y + FH - 0.13, cz + ((k >> 1) - 0.5) * sz / 2); }
  tl.instanceMatrix.needsUpdate = lum.instanceMatrix.needsUpdate = true;
  const selM = X.add(new T.Mesh(boxG(1, 0.012, 1), own(X, "#ffffff", { op: 0.35, e: "#ffffff", ei: 0.7 })), 0, 0, 0);
  X.tag(lum, "LED гэрэлтүүлэг 8 Вт/м² (DALI): тод — бүрэн, бүдэг — өдрийн гэрлээр бууруулсан"); X.tag(ppl, "Ажилтнууд — PIR байршил мэдрэгч ба CO₂-оор агааржуулалтыг удирдана");
  // дээвэр: AHU (дулаан сэргээх ротор, VFD сэнс)
  const RY = Y0 + 3 * FH + 0.08, AX = BX + 0.6, AZ = BZ - 0.8;
  const ahu = X.add(new T.Mesh(kit(X, [[boxG(2.6, 0.08, 1.1), "#475569"], [boxG(2.4, 0.55, 0.95, 0, 0.08), "#cbd5e1"], [boxG(0.5, 0.4, 0.4, -1.5, 0, 0.2), "#94a3b8"], [boxG(0.04, 0.45, 0.85, 0.45, 0.13, 0), "#64748b"]]), own(X, "#ffffff", { vc: true, r: 0.5, m: 0.3 })), AX, RY, AZ);
  X.tag(ahu, "Агаар бэлтгэх төхөөрөмж (AHU): шүүлтүүр, дулаан сэргээх ротор, халаах калорифер, VFD-тэй нийлүүлэх/сорох сэнс");
  const bl = (k) => { const g = boxG(0.34, 0.012, 0.07, 0.17, 0, 0); g.rotateY(k * Math.PI / 2); return g; }, fanG = kit(X, [[cylG(0.05, 0.05, 0, 0, 0, 10), "#1f2937"], ...[0, 1, 2, 3].map((k) => [bl(k), "#475569"])]), fanM = own(X, "#ffffff", { vc: true, r: 0.5, m: 0.4 });
  const fans = [-0.55, 0.55].map((dx) => X.add(new T.Mesh(fanG, fanM), AX + dx, RY + 0.64, AZ));
  const whG = new T.CylinderGeometry(0.3, 0.3, 0.05, 20); whG.rotateX(Math.PI / 2);
  const wheel = X.add(new T.Mesh(kit(X, [[whG, "#a16207"], [boxG(0.58, 0.03, 0.02, 0, -0.015, 0.03), "#1f2937"], [boxG(0.03, 0.58, 0.02, 0, -0.29, 0.03), "#1f2937"]]), own(X, "#ffffff", { vc: true, r: 0.6, m: 0.3 })), AX - 0.3, RY + 0.36, AZ + 0.5);
  X.tag(wheel, "Дулаан сэргээх ротор: T_hr = T_г + η(T_буц − T_г); −15 °C-аас доош хөлдөлтөөс хамгаалж η буурна");
  // ИТП (дулааны төвийн цэг), гол самбар + BMS контроллер, EV зогсоол
  const itp = X.add(new T.Mesh(kit(X, [[boxG(0.9, 0.06, 1.2), "#475569"], [boxG(0.28, 0.75, 0.5, -0.2, 0.06, -0.2), "#94a3b8"], [cylG(0.09, 0.22, 0.2, 0.06, 0.2), "#1d4ed8"], [cylG(0.09, 0.22, 0.2, 0.06, -0.25), "#1d4ed8"], [cylG(0.04, 0.9, -0.38, 0.06, 0.35), "#dc2626"], [cylG(0.04, 0.9, -0.38, 0.06, 0.5), "#2563eb"], [boxG(0.18, 0.22, 0.08, 0.25, 0.6, -0.5), "#0f766e"]]), own(X, "#ffffff", { vc: true, r: 0.5, m: 0.3 })), BX - W / 2 - 0.75, Y0, BZ + 0.2);
  X.tag(itp, "Дулааны төвийн цэг (ИТП): хавтант дулаан солилцуур, VFD циркуляцын насос, дулааны тоолуур (Гкал)");
  const cab = imesh(X, gCab(X, 0.5, 1.1, 0.35), own(X, "#ffffff", { vc: true, r: 0.5 }), 5); for (let i = 0; i < 5; i++) { put(cab, i, 1.1 + i * 0.56, Y0, -2.45); cab.setColorAt(i, X.col(i === 4 ? "#93c5fd" : "#ffffff")); } cab.instanceMatrix.needsUpdate = true;
  X.tag(cab, "Гол хуваарилах самбар: дэд тоолуур (гэрэл, залгуур, HVAC, EV, бусад) Modbus RTU → BACnet gateway; цэнхэр — BMS контроллер (B-BC)");
  X.add(X.box(6.4, 0.02, 1.9, "#475569", { r: 0.9 }), 4.0, 0.05, 2.15);
  const post = imesh(X, kit(X, [[boxG(0.16, 0.6, 0.12), "#e5e7eb"], [boxG(0.12, 0.12, 0.02, 0, 0.32, 0.061), "#0f172a"]]), own(X, "#ffffff", { vc: true, r: 0.5 }), NEV), led = imesh(X, boxG(0.1, 0.05, 0.13), new T.MeshBasicMaterial({ color: X.col("#ffffff") }), NEV);
  const car = imesh(X, kit(X, [[boxG(0.44, 0.15, 0.8, 0, 0.05), "#ffffff"], [boxG(0.38, 0.13, 0.42, 0, 0.2, 0.05), "#334155"]]), own(X, "#ffffff", { vc: true, r: 0.35, m: 0.3 }), NEV);
  const evx = (i) => 1.3 + i * 0.75, CARC = ["#dc2626", "#2563eb", "#e2e8f0", "#64748b", "#16a34a", "#f59e0b", "#0f172a", "#7c3aed"]; CARC.forEach((c, i) => car.setColorAt(i, X.col(c)));
  X.tag(post, "EV цэнэглэгч 11 кВт (OCPP): ногоон — цэнэглэж байна, шар — оргил хязгаарлалтаар бууруулсан, цэнхэр — дууссан");
  const wl = wall(X, 6.6, 2.6, 4.0, 2.85, -3.3, { leg: true, px: 1280 }); X.tag(wl.scr.mesh, "BMS операторын дэлгэц: давхрын зураг, BACnet объект, priority array, дэд тоолуур");
  const lb = X.label("", [BX, 4.3, BZ]), fl = flow(X, isLow() ? 80 : 160, 0.09), ptr = ptrTrack(X), g10 = gate(10), g4 = gate(4);
  X.tag(tl, "Бүс (дарж сонго): шалны өнгө — агаарын температур: цэнхэр < 18, ногоон ≈ 21, шар-улаан > 23 °C", () => { const hh = ptr.hit(tl); if (!hh || hh.instanceId == null || !R) return; sel = hh.instanceId; selMark(); scr(curM()); if (view === "day") chart(); X.step(1); });
  const tc = pal(X, ["#1d4ed8", "#38bdf8", "#22c55e", "#22c55e", "#facc15", "#ef4444"]), lc = pal(X, ["#334155", "#fde68a", "#fffbeb"]), cG = X.col("#22c55e"), cA = X.col("#f59e0b"), cB = X.col("#38bdf8"), cI = X.col("#475569"), cP = X.col("#facc15");
  const tcss = (t) => `hsl(${(t < 0.5 ? 230 - 220 * t : 120 - 240 * (t - 0.5)) | 0},70%,52%)`;

  let seed = 1, PR = null, R = null, EN = null, CM = null, ovr = false, sel = 8, an = -1, view = "day", lm = -1, ran = false;
  const fanP = (k, vt, ahu) => (ahu ? 0.3 + 6.5 * Math.pow(k * vt / (NZ * VD), 3) : 0);
  const Tout = (h) => +P.tout + 6 * Math.cos(TAU * (h - 15) / 24), sun = (h) => (h > 8.7 && h < 17.3 ? Math.sin(Math.PI * (h - 8.7) / 8.6) : 0);
  const sol = (o, h) => { const s = sun(h); return o === 0 ? 250 * s : o === 2 ? 3200 * Math.pow(s, 1.3) : o === 1 ? (h < 13 ? 2200 * sun(8.7 + (h - 8.7) * 2) : 300 * s) : (h > 13 ? 2200 * sun(17.3 - (17.3 - h) * 2) : 300 * s); };
  // өдрийн профайл (seed): бүсийн ажилтны тоо, ирэх/явах, хурал (бүс хоосон), үүлшил, EV ирэлт ба хэрэгцээ
  function prof() {
    const r = rng(seed), occ = new Uint8Array(NZ * NM), n0 = [], ev = [];
    for (let z = 0; z < NZ; z++) { const a = 8 + 0.3 * r.g(), d = 17.6 + 0.5 * r.g(), n = 7 + (r() * 6 | 0), v1 = 9 + r() * 7, l1 = 0.5 + r(), v2 = 9 + r() * 7, l2 = 0.5 + r(); n0.push(n);
      for (let m = 0; m < NM; m++) { const h = m / 60; let k = h >= a && h < d ? n : 0; if (k && h >= 12 && h < 13) k = Math.round(n * 0.4); if (k && z % 3 && ((h >= v1 && h < v1 + l1) || (h >= v2 && h < v2 + l2))) k = 0; occ[z * NM + m] = k; } }
    for (let i = 0; i < NEV; i++) ev.push({ t: Math.round((8 + r() * 1.5) * 60), e: 10 + r() * 22 });
    PR = { occ, n0, ev, cl: 0.35 + 0.65 * r(), r2: r() * 1e9 >>> 0 };
  }
  // оновчтой эхлэлт (03:00): чөлөөт хөргөлт (шөнийн тохируулгаас доош буухгүй)-ийн дараа QMX-ээр 21 °C-т 07:45-д хүрэх хамгийн хожуу эхлэл
  function optStart(Tn, st, sb) { const to = Tout(5), qg = 350;
    for (let z = 0; z < NZ; z++) { const tau = ZC / UA[z], Ti = to + (QMX + qg) / UA[z], Tf0 = to + qg / UA[z]; st[z] = 3;
      for (let ts = 7.75; ts >= 3; ts -= 1 / 12) { const Tf = Math.max(Math.min(sb, Tn[z]), Tf0 + (Tn[z] - Tf0) * Math.exp(-(ts - 3) * 3600 / tau)), need = Tf >= 21 ? 0 : tau * Math.log((Ti - Tf) / (Ti - 21)) / 3600 * 1.1; if (ts + need <= 7.75) { st[z] = ts; break; } } } }
  // оновчтой зогсолт (16:00): ачаалал + агааржуулалттай чөлөөт хөргөлтөөр 18:00-д ≥ 20.2 °C байх хамгийн эрт зогсолт
  function optStop(sp0) { const to = Tout(17);
    for (let z = 0; z < NZ; z++) { const g = PR.n0[z] * 80 + 1500 + 1200, G = UA[z] + RCP * VD, Ti = (UA[z] * to + RCP * VD * 18 + g) / G, tau = ZC / G; sp0[z] = Ti >= 20.2 ? 16.5 : 18 - Math.min(1.5, tau * Math.log((21 - Ti) / (20.2 - Ti)) / 3600); } }
  // 1 минутын алхамтай 2 өдөр (эхнийх нь дулааны масс тогтворжуулах), 2 дахь өдрийг бүртгэнэ
  function sim(o = {}) {
    const ctl = o.ctl || P.ctl, lit = o.lit || P.lit, sb = +P.sb, eta = +P.hrv / 100, dcv = !!P.dcv, dl = o.dl ?? !!P.dl, lim = +P.dlim, nev = +P.nev | 0, ov = o.ovr ?? ovr, occ = PR.occ;
    const Tz = new Float32Array(NZ * NM), Sp = new Float32Array(NZ * NM), Lv = new Float32Array(NZ * NM), Qh = new Float32Array(NZ * NM), Pt = new Float32Array(NM), Pu = new Float32Array(NM), Pl = new Float32Array(NM), Pg = new Float32Array(NM), Ph = new Float32Array(NM), Pe = new Float32Array(NM), Ff = new Float32Array(NM), Pr = new Float32Array(NM), Qc = new Float32Array(NM), P15 = new Float32Array(96), Es = new Uint8Array(NEV * NM);
    const Tn = new Float64Array(NZ).fill(21), I = new Float64Array(NZ).fill(3000), last = new Int32Array(NZ).fill(-9999), st = new Float64Array(NZ).fill(+P.fst), sp0 = new Float64Array(NZ).fill(18), lv = new Float64Array(NZ), vz = new Float64Array(NZ), pr = new Float64Array(NEV);
    const E = { heat: 0, coil: 0, light: 0, plug: 0, hvac: 0, ev: 0, base: 0, kh: 0, exc: 0, shed: 0, miss: 0, pk: 0 }; let qprev = 60;
    for (let day = 0; day < 2; day++) { const evE = PR.ev.map((e) => e.e), rec = day === 1; let win = 0;
      for (let m = 0; m < NM; m++) { const h = m / 60, to = Tout(h), am = day * NM + m, ext = 28000 * sun(h) * (0.4 + 0.6 * PR.cl), ahu = h >= 7 && h < 19;
        if (ctl === "opt" && m === 180) optStart(Tn, st, sb); if (ctl === "opt" && m === 960) optStop(sp0);
        let pl = 0, pg = 0, vt = 0, pe = 0;
        for (let z = 0; z < NZ; z++) { const n = occ[z * NM + m]; if (n) last[z] = am; const pres = n > 0 || am - last[z] < 15;
          lv[z] = lit === "man" ? (h >= 7 && h < 20 ? 1 : 0) : pres ? (lit === "day" ? clamp((500 - DF[z & 3] * ext) / 500, 0.15, 1) : 1) : 0;
          pl += 1.2 * lv[z]; pg += 0.35 + 1.15 * Math.min(1, n / PR.n0[z]); vz[z] = ahu ? (dcv ? Math.max(0.3 * VD, n * 0.0108) : VD) : 0; vt += vz[z]; }
        for (let i = 0; i < NEV; i++) { pr[i] = i < nev && m >= PR.ev[i].t && h < 18 && evE[i] > 0 ? Math.min(11, evE[i] * 60) : 0; pe += pr[i]; }
        const base = 6 + (h >= 8 && h < 19 ? 4 : 0), pump = 0.4 + 1.1 * Math.min(1.5, qprev / 120), pu = base + pl + pg + fanP(1, vt, ahu) + pump + pe;
        // оргил хязгаарлалт (BACnet priority 10): 15 мин цонхны төсөөлсөн дундаж > хязгаар бол EV → сэнс 75 % → гэрэл 80 %
        let ef = 1, ff = 1, lf = 1, need = 0; const rem = 15 - (m % 15), proj = (win + pu * rem) / 15;
        if (dl && proj > lim) { need = (proj - lim) * 15 / rem; const n0 = need;
          if (!ov && pe > 0) { const c = Math.min(need, pe); ef = 1 - c / pe; need -= c; }
          if (need > 0 && ahu) { need -= fanP(1, vt, ahu) - fanP(0.75, vt, ahu); ff = 0.75; }
          if (need > 0 && pl > 0) { need -= 0.2 * pl; lf = 0.8; }
          if (rec) E.shed += (n0 - Math.max(0, need)) / 60; }
        const fp = fanP(ff, vt, ahu), pt = base + pl * lf + pg + fp + pump + pe * ef; win += pt;
        let qs = 0, tm = 0;
        for (let z = 0; z < NZ; z++) { const o2 = z & 3, n = occ[z * NM + m], sp = ctl === "none" ? 21 : h >= st[z] && h < (ctl === "opt" ? sp0[z] : 18) ? 21 : sb;
          const gain = n * 80 + (0.35 + 1.15 * Math.min(1, n / PR.n0[z])) * 1000 + 1200 * lv[z] * lf + sol(o2, h) * (0.3 + 0.7 * PR.cl), vent = RCP * vz[z] * ff * (Tn[z] - 18), e = sp - Tn[z], u = 4000 * e + I[z], q = clamp(u, 0, QMX);
          if (u > 0 && u < QMX) I[z] = clamp(I[z] + 4000 / 1200 * e * 60, 0, QMX);
          Tn[z] += 60 / ZC * (q + gain - UA[z] * (Tn[z] - to) - vent); qs += q; tm += Tn[z];
          if (rec) { const j = z * NM + m; Tz[j] = Tn[z]; Sp[j] = sp; Lv[j] = lv[z] * lf; Qh[j] = q / 1000; if (n && Tn[z] < 20) E.kh += (20 - Tn[z]) / 60; } }
        const et = eta * (to < -15 ? 0.85 : 1), thr = to + et * (tm / NZ - to), qc = ahu ? RCP * vt * ff * Math.max(0, 18 - thr) / 1000 : 0; qprev = qs / 1000 + qc;
        for (let i = 0; i < NEV; i++) { const p = pr[i] * ef; evE[i] -= p / 60; if (rec) Es[i * NM + m] = i >= nev ? 0 : pr[i] > 0 ? (ef < 0.999 ? 2 : 1) : m >= PR.ev[i].t && evE[i] <= 0 ? 3 : 0; }
        if (rec) { Pt[m] = pt; Pu[m] = pu; Pl[m] = pl * lf; Pg[m] = pg; Ph[m] = fp + pump; Pe[m] = pe * ef; Pr[m] = pe; Ff[m] = ahu ? ff * vt / (NZ * VD) : 0; Qc[m] = qc;
          E.heat += qs / 6e4; E.coil += qc / 60; E.light += pl * lf / 60; E.plug += pg / 60; E.hvac += (fp + pump) / 60; E.ev += pe * ef / 60; E.base += base / 60; }
        if (m % 15 === 14) { if (rec) { const a = win / 15; P15[m / 15 | 0] = a; E.pk = Math.max(E.pk, a); if (a > lim + 0.05) E.exc += 15; } win = 0; } }
      if (rec) E.miss = evE.slice(0, nev).reduce((a, v) => a + Math.max(0, v), 0); }
    E.th = E.heat + E.coil; E.el = E.light + E.plug + E.hvac + E.ev + E.base;
    return { Tz, Sp, Lv, Qh, Pt, Pu, Pl, Pg, Ph, Pe, Pr, Ff, Qc, P15, Es, E, st, sp0 };
  }
  // ISO 50001 / 50006: HDD-ийн суурь шугам (OLS), R², CV(RMSE), тайлант оны хүлээгдэх ↔ бодит, хэмнэлт, CUSUM
  function enpi() {
    const r = rng(PR.r2), hd = Math.max(1, 18 - +P.tout), b0 = CM.none.E.th / hd, s = R.E.th / CM.none.E.th, a0 = 3600, B = [], Rp = [];
    for (let i = 0; i < 12; i++) B.push([HDDN[i], (a0 * (1 + 0.04 * r.g()) + b0 * HDDN[i] * (1 + 0.07 * r.g())) / 1000]);
    for (let i = 0; i < 12; i++) { const h = HDDN[i] * (1 + 0.07 * r.g()); Rp.push([h, (a0 * (1 + 0.04 * r.g()) + b0 * s * h * (1 + 0.07 * r.g())) / 1000]); }
    const n = 12, mx = B.reduce((a, p) => a + p[0], 0) / n, my = B.reduce((a, p) => a + p[1], 0) / n; let sxy = 0, sxx = 0, sse = 0, sst = 0;
    for (const [x, y] of B) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; } const b = sxy / sxx, a = my - b * mx;
    for (const [x, y] of B) { sse += (y - a - b * x) ** 2; sst += (y - my) ** 2; }
    let cus = 0; const cu = Rp.map(([x, y], i) => [i + 1, +(cus += a + b * x - y).toFixed(2)]), pred = Rp.reduce((q, [x]) => q + a + b * x, 0), act = Rp.reduce((q, p) => q + p[1], 0);
    EN = { a, b, r2: 1 - sse / sst, cv: Math.sqrt(sse / (n - 2)) / my * 100, pred, act, sav: pred - act, sp: (pred - act) / pred * 100, B, Rp, cu, s }; return EN;
  }
  function compare() { CM = {}; for (const c of ["none", "fix", "opt"]) CM[c] = sim({ ctl: c }); for (const l of ["man", "occ", "day"]) CM["L" + l] = sim({ lit: l }); return CM; }
  const curM = () => (an >= 0 ? Math.min(NM - 1, an * NM | 0) : clamp(Math.round(+P.tm * 60), 0, NM - 1));
  const hhmm = (m) => `${String(m / 60 | 0).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  function selMark() { const [cx, y, cz, sx, sz] = zc[sel]; selM.position.set(cx, y + 0.03, cz); selM.scale.set(sx - 0.02, 1, sz - 0.02); }
  function vis(m) {
    for (let z = 0; z < NZ; z++) { const j = z * NM + m, [cx, y, cz, sx, sz] = zc[z], n = PR.occ[j], nv = n ? Math.ceil(3 * n / PR.n0[z]) : 0; tl.setColorAt(z, tc((R.Tz[j] - 14) / 12));
      for (let k = 0; k < 4; k++) lum.setColorAt(z * 4 + k, lc(R.Lv[j])); for (let k = 0; k < 3; k++) (k < nv ? put(ppl, z * 3 + k, cx + (k - 1) * sx * 0.27, y, cz + (k % 2 ? 0.16 : -0.16) * sz) : hide(ppl, z * 3 + k)); }
    const nev = +P.nev | 0; for (let i = 0; i < NEV; i++) { const s = R.Es[i * NM + m], here = i < nev && m >= PR.ev[i].t && m < 1080;
      if (i < nev) { put(post, i, evx(i), 0.07, 2.95); put(led, i, evx(i), 0.57, 2.95); } else { hide(post, i); hide(led, i); } here ? put(car, i, evx(i), 0.07, 2.15) : hide(car, i); led.setColorAt(i, s === 1 ? cG : s === 2 ? cA : s === 3 ? cB : cI); }
    tl.instanceColor.needsUpdate = lum.instanceColor.needsUpdate = led.instanceColor.needsUpdate = true; ppl.instanceMatrix.needsUpdate = post.instanceMatrix.needsUpdate = led.instanceMatrix.needsUpdate = car.instanceMatrix.needsUpdate = true;
    setL(lb, `${hhmm(m)} · гадна ${nf(Tout(m / 60), 1)} °C · ${nf(R.Pt[m], 0)} кВт`);
  }
  function scr(m) {
    const z = sel, j = z * NM + m, n = PR.occ[j], f = z >> 2, o = z & 3, dcv = !!P.dcv, h = m / 60, ahu = h >= 7 && h < 19, vz = ahu ? (dcv ? Math.max(0.3 * VD, n * 0.0108) : VD) * (R.Ff[m] > 0 ? 1 : 0) : 0, co2 = vz > 0 ? 420 + n * 5.2 / vz : null, w15 = R.P15[m / 15 | 0], lim = +P.dlim;
    const p10 = !P.dl || ovr || R.Pr[m] <= 0 || R.Pe[m] > R.Pr[m] - 0.01 ? null : clamp(R.Pe[m] / R.Pr[m] * 100, 0, 100);
    wl.scr.set((c, Wd, H) => {
      txt(c, `BMS · ${hhmm(m)} · гадна ${nf(Tout(h), 1)} °C · халаалт: ${CTL[P.ctl]} · гэрэл: ${LIT[P.lit]}`, 20, 24, { f: F(21, 800), c: "#93c5fd", mw: Wd - 40 });
      for (let fl2 = 0; fl2 < 3; fl2++) { const y0 = 52 + (2 - fl2) * 146, x0 = 90, w = 360, hh = 128, rc = [[0, 0, w, hh * 0.3], [w * 0.75, hh * 0.3, w * 0.25, hh * 0.4], [0, hh * 0.7, w, hh * 0.3], [0, hh * 0.3, w * 0.25, hh * 0.4]];
        txt(c, `${fl2 + 1}-р`, 20, y0 + hh / 2, { f: F(18, 800), c: "#cbd5e1" }); c.fillStyle = "#334155"; c.fillRect(x0 + w * 0.25, y0 + hh * 0.3, w * 0.5, hh * 0.4); txt(c, "гол хэсэг", x0 + w / 2, y0 + hh / 2, { f: F(16, 600), c: "#94a3b8", a: "center" });
        for (let k = 0; k < 4; k++) { const zz = fl2 * 4 + k, [rx, ry, rw, rh] = rc[k], t = R.Tz[zz * NM + m]; c.fillStyle = tcss(clamp((t - 14) / 7, 0, 0.5) + clamp((t - 21) / 10, 0, 0.5)); c.fillRect(x0 + rx + 2, y0 + ry + 2, rw - 4, rh - 4);
          if (zz === z) { c.strokeStyle = "#f8fafc"; c.lineWidth = 4; c.strokeRect(x0 + rx + 3, y0 + ry + 3, rw - 6, rh - 6); } txt(c, `${nf(t, 1)}°${PR.occ[zz * NM + m] ? " •" : ""}`, x0 + rx + rw / 2, y0 + ry + rh / 2, { f: F(17, 800), c: "#0f172a", a: "center" }); } }
      const xm = 480, wm = 380; txt(c, `Бүс ${f + 1}-${ON[o]} · BACnet Device ${1000 + f + 1}`, xm, 64, { f: F(19, 800), c: "#fde68a", mw: wm });
      kv(c, [[`AI:${z * 10 + 1} Агаарын темп.`, `${nf(R.Tz[j], 1)} °C`], [`AV:${z * 10 + 2} Тохируулга`, `${nf(R.Sp[j], 1)} °C`], [`BI:${z * 10 + 3} Байршил (PIR)`, n ? `active (${n})` : "inactive"], [`AO:${z * 10 + 4} Халаалтын хавхлага`, `${nf(R.Qh[j] / QMX * 1e5, 0)} %`],
        [`AO:${z * 10 + 5} Гэрэл (DALI)`, `${nf(R.Lv[j] * 100, 0)} %`], [`AI:${z * 10 + 6} CO₂`, co2 ? `${nf(co2, 0)} ppm` : "AHU зогссон", co2 > 1000 ? "#fca5a5" : null]], xm, 100, wm, 30, 17);
      txt(c, "AO:3001 EV чадлын хязгаар — priority array", xm, 292, { f: F(17, 800), c: "#fde68a", mw: wm });
      kv(c, [["P8 оператор (гар)", ovr ? "100 %" : "NULL", ovr ? "#fca5a5" : "#64748b"], ["P10 оргил хязгаарлалт", p10 == null ? "NULL" : `${nf(p10, 0)} %`, p10 == null ? "#64748b" : "#fcd34d"], ["P16 relinquish default", "100 %"], ["Present_Value", `${ovr ? 100 : p10 == null ? 100 : nf(p10, 0)} %`, "#86efac"]], xm, 322, wm, 30, 17);
      const xr = 900, wr = Wd - xr - 20; txt(c, "Дэд тоолуур, кВт / өдрийн кВт·ц", xr, 64, { f: F(18, 800), c: "#93c5fd", mw: wr });
      kv(c, [["Гэрэлтүүлэг", `${nf(R.Pl[m], 1)} / ${grp(R.E.light)}`], ["Залгуур", `${nf(R.Pg[m], 1)} / ${grp(R.E.plug)}`], ["HVAC (сэнс, насос)", `${nf(R.Ph[m], 1)} / ${grp(R.E.hvac)}`], ["EV цэнэглэгч", `${nf(R.Pe[m], 1)} / ${grp(R.E.ev)}`], ["Бусад (сервер, лифт)", `${grp(R.E.base)} кВт·ц`], ["Дулаан (Гкал)", `${nf(R.E.th / 1163, 2)} Гкал/өдөр`, "#fca5a5"]], xr, 96, wr, 30, 17);
      const by = 300, bw = wr, sc = bw / Math.max(lim * 1.4, R.E.pk * 1.1); txt(c, `15 мин дундаж: ${nf(w15, 1)} кВт (хязгаар ${lim})`, xr, by, { f: F(17, 700), c: w15 > lim + 0.05 ? "#fca5a5" : "#e2e8f0", mw: wr });
      c.fillStyle = "#1e293b"; c.fillRect(xr, by + 18, bw, 26); c.fillStyle = w15 > lim + 0.05 ? "#dc2626" : "#16a34a"; c.fillRect(xr, by + 18, Math.min(bw, w15 * sc), 26); c.fillStyle = "#facc15"; c.fillRect(xr + lim * sc - 2, by + 12, 4, 38);
      txt(c, `Оргил ${nf(R.E.pk, 1)} кВт · давсан ${R.E.exc} мин · EV дутуу ${nf(R.E.miss, 1)} кВт·ц`, xr, by + 72, { f: F(16, 600), c: "#cbd5e1", mw: wr });
      txt(c, `Тав тухгүй (< 20 °C): ${nf(R.E.kh, 1)} К·ц`, xr, by + 102, { f: F(16, 600), c: R.E.kh > 2 ? "#fca5a5" : "#cbd5e1", mw: wr });
    });
  }
  function chart() {
    X.bars(null); const z = sel;
    if (view === "dem") { const a = [], b = [], u = []; for (let m = 0; m < NM; m += 3) { a.push([+(m / 60).toFixed(2), +R.Pt[m].toFixed(1)]); u.push([+(m / 60).toFixed(2), +R.Pu[m].toFixed(1)]); }
      for (let k = 0; k < 96; k++) b.push([k / 4, +R.P15[k].toFixed(1)], [(k + 1) / 4, +R.P15[k].toFixed(1)]);
      X.chartCfg({ x: "Цаг", y: "Цахилгааны чадал, кВт", type: "line", series: [{ n: "Хязгаарлалтгүй хүсэлт", c: "#94a3b8" }, { n: "Бодит (1 мин)", c: "#0284c7" }, { n: "15 мин дундаж", c: "#dc2626" }], lines: [{ y: +P.dlim, n: "Оргил хязгаар", c: "#f59e0b" }], xr: [0, 24], yr: null });
      X.plotSet(0, u); X.plotSet(1, a); X.plotSet(2, b); }
    else if (view === "cmp" && CM) { const h0 = CM.none.E.th, l0 = CM.Lman.E.light; X.chartCfg({ x: "Стратеги", y: "Суурьтай харьцуулсан, %", type: "line", series: [{ n: "%" }], lines: [{ y: 100, n: "Суурь", c: "#64748b" }], xr: null, yr: null });
      X.bars([...["none", "fix", "opt"].map((k) => [`Дулаан: ${CTL[k]}`, +(CM[k].E.th / h0 * 100).toFixed(1), "#dc2626"]), ...["man", "occ", "day"].map((k) => [`Гэрэл: ${LIT[k]}`, +(CM["L" + k].E.light / l0 * 100).toFixed(1), "#f59e0b"])]); }
    else if (view === "enpi" && EN) { const x1 = 1300; X.chartCfg({ x: "HDD (18 °C суурь), K·өдөр/сар", y: "Дулааны хэрэглээ, МВт·ц/сар", type: "line", series: [{ n: "Суурь он", c: "#64748b", type: "scatter" }, { n: "Тайлант он (BMS)", c: "#16a34a", type: "scatter" }, { n: `Суурь шугам E = ${nf(EN.a, 2)} + ${EN.b.toFixed(4)}·HDD`, c: "#0f172a" }], lines: [], xr: [0, x1], yr: null });
      X.plotSet(0, EN.B.map(([x, y]) => [x, +y.toFixed(2)])); X.plotSet(1, EN.Rp.map(([x, y]) => [+x.toFixed(0), +y.toFixed(2)])); X.plotSet(2, [[0, +EN.a.toFixed(2)], [x1, +(EN.a + EN.b * x1).toFixed(2)]]); }
    else { const t = [], s = [], q = []; for (let m = 0; m < NM; m += 3) { const j = z * NM + m, hx = +(m / 60).toFixed(2); t.push([hx, +R.Tz[j].toFixed(2)]); s.push([hx, R.Sp[j]]); q.push([hx, +R.Qh[j].toFixed(2)]); }
      X.chartCfg({ x: "Цаг", y: "°C  ·  кВт", type: "line", series: [{ n: `Бүс ${(z >> 2) + 1}-${ON[z & 3]} температур`, c: "#dc2626" }, { n: "Тохируулга", c: "#16a34a" }, { n: "Халаалтын чадал, кВт", c: "#f59e0b" }], lines: [{ y: 20, n: "EN 16798-1 II доод 20 °C", c: "#0284c7" }], xr: [0, 24], yr: [0, 24] });
      X.plotSet(0, t); X.plotSet(1, s); X.plotSet(2, q); }
  }
  function refresh(re = true) { if (re) R = sim(); const m = curM(); lm = m; vis(m); scr(m); chart(); }
  const row = (t) => X.row([t, +P.tout, CTL[P.ctl], LIT[P.lit], grp(R.E.th), grp(R.E.el), +nf(R.E.pk, 1), R.E.exc, +nf(R.E.kh, 1), +nf(R.E.miss, 1)]);
  const flows = () => { const nev = +P.nev | 0, list = []; for (let i = 0; i < nev; i++) list.push({ p: [[2.2, 0.15, -2.2], [2.2, 0.15, 1.5], [evx(i), 0.15, 1.5], [evx(i), 0.45, 2.88]], w: 1, v: 2.5, c: cP }); return list; };

  return {
    title: "Ухаалаг барилгын BMS: BACnet цэгүүд, бүсийн дулааны загвар, оновчтой эхлэлт, гэрэлтүүлэг, оргил чадал, ISO 50001",
    goal: "Улаанбаатарын өвлийн нөхцөлд 3 давхар оффисын <b>барилгын удирдлагын систем (BMS)</b>-ийг загварчилж: бүсийн RC дулааны загвараар халаалтын <b>хуваарь</b> (байнга / тогтмол / оновчтой эхлэлт-зогсолт)-ын эрчим хүч ба тав тухыг харьцуулах; AHU-ийн <b>дулаан сэргээлт</b>, CO₂-оор агааржуулалт; <b>байршил ба өдрийн гэрлийн</b> мэдрэгчтэй гэрэлтүүлэг; <b>дэд тоолуур</b>; BACnet <b>priority array</b>-аар 15 минутын <b>оргил чадлыг</b> хязгаарлах; ISO 50001-ийн <b>HDD суурь шугам, EnPI</b>, хэмнэлтийг тооцох.",
    kit: ["BACnet/IP барилгын контроллер (B-BC) ба бүсийн контроллер (B-ASC), ISO 16484-5", "AHU: дулаан сэргээх ротор, халаах калорифер, VFD сэнс, CO₂ мэдрэгч", "ИТП: хавтант дулаан солилцуур, циркуляцын насос, дулааны тоолуур", "DALI гэрэлтүүлэг, PIR байршил ба гэрэлтүүлгийн мэдрэгч", "Дэд тоолуур (Modbus RTU → BACnet gateway)", "EV цэнэглэгч 11 кВт × 8 (OCPP)"],
    theory: "<p><b>Бүсийн RC загвар:</b> C·dT/dt = UA(T<sub>г</sub> − T) + Q<sub>х</sub> + Q<sub>дотоод</sub> + Q<sub>нар</sub> − ρc<sub>p</sub>V̇(T − T<sub>нийл</sub>), τ = C/UA (энд C = 9 МЖ/К, UA = 96–163 Вт/К, Q<sub>max</sub> = 15 кВт). PI тохируулагч: Q<sub>х</sub> = K<sub>p</sub>e + K<sub>i</sub>∫e dt (anti-windup). <b>Оновчтой эхлэлт:</b> T<sub>∞</sub> = T<sub>г</sub> + (Q<sub>max</sub> + Q<sub>g</sub>)/UA, t<sub>сэргээх</sub> = τ·ln((T<sub>∞</sub> − T<sub>0</sub>)/(T<sub>∞</sub> − T<sub>тох</sub>)); <b>оновчтой зогсолт</b> — дулааны массын инерцээр 18:00 хүртэл ≥ 20 °C хадгалах.</p>" +
      "<p><b>AHU:</b> T<sub>hr</sub> = T<sub>г</sub> + η(T<sub>буц</sub> − T<sub>г</sub>), калорифер Q = ρc<sub>p</sub>V̇(T<sub>нийл</sub> − T<sub>hr</sub>); CO₂-оор агааржуулалт V̇ = N·G/(C<sub>тох</sub> − C<sub>г</sub>) (G = 5.2 л/ц·хүн, C<sub>тох</sub> = 900 ppm); сэнсний ижил төстэй хууль P ∝ n³. <b>Гэрэл:</b> E<sub>өдөр</sub> = DF·E<sub>гадна</sub>, бууруулах түвшин = (500 − E<sub>өдөр</sub>)/500 (≥ 15 %).</p>" +
      "<p><b>Оргил хязгаарлалт:</b> цонхны төсөөлсөн дундаж P̄ = (E<sub>одоо</sub> + P·t<sub>үлдсэн</sub>)/15 мин; P̄ &gt; P<sub>хяз</sub> бол бууруулах чадал (P̄ − P<sub>хяз</sub>)·15/t<sub>үлдсэн</sub>. BACnet командын объектын Present_Value = priority array (1–16)-ийн хамгийн өндөр эрэмбийн NULL биш утга: оператор P8 нь хязгаарлагч P10-ыг давамгайлна. <b>ISO 50001 / 50006:</b> суурь шугам E = a + b·HDD (OLS), R² ≥ 0.75, CV(RMSE) ≤ 15 % (ASHRAE Guideline 14, сарын өгөгдөл); хэмнэлт = Σ(E<sub>хүлээгдэх</sub> − E<sub>бодит</sub>), EnPI = E<sub>бодит</sub>/E<sub>хүлээгдэх</sub>, CUSUM.</p>",
    safety: "BMS-ийн гар удирдлагын (P8) бичилтийг зөвхөн эрхтэй оператор хийж, ажлын дараа заавал чөлөөлнө (relinquish) — мартагдсан override нь хязгаарлалт, хуваарийг хүчингүй болгодог. Галын дохиоллын үед утаа зайлуулах горим (P1–P2) бүх командыг давамгайлна. Дэд тоолуурын CT-ийг суурилуулахдаа хэлхээг хүчдэлгүй болгож, CT-ийн хоёрдогчийг задгай орхихгүй. Хөлдөлтөөс хамгаалах термостат (калорифер) -аас AHU-г хэзээ ч тойруулж болохгүй.",
    steps: ["Өдрийн симуляцийг ажиллуулж бүсийн температур, чадлыг ажигла", "3D шалан дээр бүс сонгож BACnet объект, тохируулгыг шалга", "Байнгын, тогтмол, оновчтой эхлэлтийн халаалтыг эрчим хүч ба тав тухаар харьцуул", "Гэрэлтүүлгийг «байршил + өдрийн гэрэл» болгож дэд тоолуурын хэмнэлтийг бүртгэ", "Оргил хязгаарлалт ба операторын P8 гар удирдлагын нөлөөг шалга", "ISO 50001: HDD суурь шугам, R², CV(RMSE), хэмнэлт ба EnPI-г тооц"],
    params: [
      { k: "tout", n: "Гадна агаарын хоногийн дундаж", u: "°C", min: -35, max: 10, step: 1, v: -22 },
      { k: "ctl", n: "Халаалтын хуваарь", opts: [["none", CTL.none], ["fix", CTL.fix], ["opt", CTL.opt]], v: "fix" },
      { k: "fst", n: "Тогтмол хуваарийн эхлэх цаг", u: "ц", min: 3, max: 7.5, step: 0.25, v: 5 },
      { k: "sb", n: "Шөнийн бууруулсан тохируулга", u: "°C", min: 12, max: 20, step: 0.5, v: 16 },
      { k: "hrv", n: "Дулаан сэргээлтийн ашигт үйл", u: "%", min: 0, max: 85, step: 5, v: 70 },
      { k: "dcv", n: "CO₂-оор агааржуулалт (DCV)", bool: true, v: true },
      { k: "lit", n: "Гэрэлтүүлгийн удирдлага", opts: [["man", LIT.man], ["occ", LIT.occ], ["day", LIT.day]], v: "man" },
      { k: "nev", n: "EV цэнэглэгч", min: 0, max: 8, step: 1, v: 5 },
      { k: "dl", n: "Оргил хязгаарлалт", bool: true, v: true },
      { k: "dlim", n: "15 минутын оргил хязгаар", u: "кВт", min: 50, max: 200, step: 5, v: 85 },
      { k: "tm", n: "Харах цаг", u: "ц", min: 0, max: 23.75, step: 0.25, v: 10 },
    ],
    actions: [{ k: "run", n: "Өдрийг ажиллуулах", pri: true, icon: "play" }, { k: "cmp", n: "Стратеги харьцуулах", icon: "board" }, { k: "ovr", n: "P8 гар удирдлага", icon: "zap" }, { k: "enpi", n: "ISO 50001 EnPI", icon: "check" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "seed", n: "Шинэ өдөр", icon: "shuffle" }],
    chart: { x: "Цаг", y: "°C", type: "line", series: [{ n: "Температур" }] },
    cols: ["Туршилт", "Гадна, °C", "Халаалт", "Гэрэлтүүлэг", "Дулаан, кВт·ц", "Цахилгаан, кВт·ц", "Оргил 15 мин, кВт", "Хязгаар давсан, мин", "Тав тухгүй, К·ц", "EV дутуу, кВт·ц"],
    view: { pos: [-0.6, 8.2, 12.8], target: [-0.4, 1.2, -0.5] },
    reset() { seed = newSeed(); an = -1; view = "day"; sel = 8; ovr = false; ran = false; EN = null; CM = null; fl.set([]); prof(); X.act("ovr", { on: false }); selMark(); refresh(); X.result(null); },
    onParam(k) { if (!PR) return; if (k === "tm") { if (an < 0) refresh(false); return; }
      if (k === "dlim" || k === "dl" || k === "nev") view = "dem"; else if (view !== "enpi" && view !== "cmp") view = "day"; if (k === "nev" && an >= 0) fl.set(flows());
      R = sim(); if (CM || EN) { compare(); if (EN) enpi(); } refresh(false); if (k === "lit" && P.lit === "day" && ran) X.step(3); },
    onAction(k) {
      if (k === "run") { an = 0; X.act("run", { disabled: true }); view = "day"; chart(); fl.set(flows()); }
      else if (k === "cmp") { compare(); view = "cmp"; chart(); X.step(2); const c = CM, h0 = c.none.E.th;
        X.result(`<b>Халаалт (${+P.tout} °C):</b> байнга 21 °C — ${grp(h0)} кВт·ц; тогтмол ${hhmm(+P.fst * 60)}–18:00 — ${grp(c.fix.E.th)} (${nf((1 - c.fix.E.th / h0) * 100, 1)} % хэмнэлт, тав тухгүй ${nf(c.fix.E.kh, 1)} К·ц); оновчтой — ${grp(c.opt.E.th)} (${nf((1 - c.opt.E.th / h0) * 100, 1)} %, ${nf(c.opt.E.kh, 1)} К·ц), эхлэлт ${hhmm(Math.min(...c.opt.st) * 60 | 0)}–${hhmm(Math.max(...c.opt.st) * 60 | 0)}. Гэрэл: гар ${grp(c.Lman.E.light)} → байршил ${grp(c.Locc.E.light)} → + өдрийн гэрэл ${grp(c.Lday.E.light)} кВт·ц/өдөр. Оновчтой эхлэлт бүс бүрийн τ = C/UA, гадна темп ба өглөөний температураар эхлэх цагийг тооцно: дээд давхрын хойд бүс хамгийн эрт, өмнөд бүс хамгийн хожуу.`); row("Харьцуулалт"); }
      else if (k === "ovr") { ovr = !ovr; X.act("ovr", { on: ovr }); R = sim(); view = "dem"; refresh(false); X.step(4); const nr = sim({ ovr: !ovr });
        X.result(`<b>AO:3001 EV хязгаар:</b> ${ovr ? "оператор P8-д 100 % бичив — P10 (оргил хязгаарлагч) дарагдаж EV-г бууруулж чадахгүй; зөвхөн сэнс, гэрлээр бууруулна." : "P8-г чөлөөлөв (NULL) — P10 дахин хүчинтэй."} Оргил 15 мин: ${nf(R.E.pk, 1)} кВт (нөгөө тохиолдолд ${nf(nr.E.pk, 1)}), хязгаар давсан ${R.E.exc} мин, EV дутуу ${nf(R.E.miss, 1)} кВт·ц.`); row(ovr ? "P8 override" : "P8 чөлөөлсөн"); }
      else if (k === "enpi") { if (!CM) compare(); enpi(); view = "enpi"; chart(); X.step(5); const e = EN, okb = e.r2 >= 0.75 && e.cv <= 15;
        X.result(`<b>ISO 50001 суурь шугам:</b> E = ${nf(e.a, 2)} + ${e.b.toFixed(4)}·HDD МВт·ц/сар (b = ${nf(e.b * 1000, 1)} кВт·ц/К·өдөр), R² = ${nf(e.r2, 3)}, CV(RMSE) = ${nf(e.cv, 1)} % — ${okb ? "ASHRAE Guideline 14-ийн шалгуурыг хангана" : "шалгуур хангахгүй (хувьсагч нэмэх, сарын бус өдрийн өгөгдөл)"}. Тайлант он: хүлээгдэх ${nf(e.pred, 0)}, бодит ${nf(e.act, 0)} МВт·ц → хэмнэлт ${nf(e.sav, 0)} МВт·ц (${nf(e.sp, 1)} %, ≈ ${grp(e.sav * 1000 / 1163)} Гкал), EnPI = ${nf(e.act / e.pred, 3)}.`); row("EnPI"); }
      else if (k === "rec") row("Бүртгэл");
      else if (k === "seed") { seed = newSeed(); prof(); R = sim(); if (CM) compare(); if (EN) enpi(); refresh(false); }
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); const m = an >= 0 ? curM() : lm, ff = R ? R.Ff[m] || 0 : 0; fl.tick(dt);
      for (const f of fans) f.rotation.y += dt * 22 * ff; if (ff > 0 && +P.hrv > 0) wheel.rotation.z += dt * 2.5;
      if (an >= 0) { an += dt / 14; const a10 = g10(dt), a4 = g4(dt), mm = curM(); if (a10 && mm !== lm) { lm = mm; vis(mm); } if (a4) scr(mm);
        if (an >= 1) { an = -1; ran = true; X.act("run", { disabled: false }); fl.set([]); refresh(false); X.step(0); row("Өдөр"); const st = R.st;
          X.result(`<b>Өдөр (${+P.tout} °C, ${CTL[P.ctl]}):</b> дулаан ${grp(R.E.th)} кВт·ц (${nf(R.E.th / 1163, 2)} Гкал; үүнээс AHU калорифер ${grp(R.E.coil)}), цахилгаан ${grp(R.E.el)} кВт·ц (гэрэл ${grp(R.E.light)}, залгуур ${grp(R.E.plug)}, HVAC ${grp(R.E.hvac)}, EV ${grp(R.E.ev)}). Оргил 15 мин ${nf(R.E.pk, 1)} кВт (хязгаар ${+P.dlim}, давсан ${R.E.exc} мин, бууруулсан ${nf(R.E.shed, 1)} кВт·ц). Тав тухгүй ${nf(R.E.kh, 1)} К·ц.${P.ctl === "opt" ? ` Оновчтой эхлэлт ${hhmm(Math.min(...st) * 60 | 0)}–${hhmm(Math.max(...st) * 60 | 0)}.` : ""}`); } } },
    read() { if (!R) return []; const m = curM(), j = sel * NM + m; return [["Цаг", hhmm(m)], [`Бүс ${(sel >> 2) + 1}-${ON[sel & 3]}`, nf(R.Tz[j], 1), "°C"], ["Цахилгаан", nf(R.Pt[m], 1), "кВт"], ["15 мин дундаж", nf(R.P15[m / 15 | 0], 1), "кВт"], ["Дулаан (өдөр)", nf(R.E.th / 1163, 2), "Гкал"]]; },
    busy: () => an >= 0,
    snap: () => ({ seed, ovr, sel, en: !!EN, cm: !!CM }),
    load(s) { if (!s) return; const ns = lseed(s.seed, seed), no = !!s.ovr, nsel = lnum(s.sel, 0, NZ - 1, sel) | 0, ch = ns !== seed || !PR || no !== ovr; let d = ch || nsel !== sel;
      if (ns !== seed || !PR) { seed = ns; prof(); } ovr = no; sel = nsel; if (ch || !R) R = sim(); if ((s.cm || s.en) && (ch || !CM)) { compare(); d = true; } if (s.en && (ch || !EN)) { enpi(); d = true; } else if (!s.en && EN) { EN = null; d = true; }
      if (d) { X.act("ovr", { on: ovr }); selMark(); refresh(false); } },
    dispose() { ptr.off(); },
  };
};

/* ======================= stab — SMIB түр зуурын тогтвортой байдал (тэнцүү талбай, CCT, АДЗ) ба P–V хамар муруй, OLTC → хүчдэлийн нуралт ======================= */
M.stab = (X) => {
  const P = X.p, WS = TAU * 50, XD = 0.3, XT = 0.15, XL = 0.6, EB = 1, TEND = 3, DT = 0.001, TDEAD = 0.5, VT = 300, XV0 = 0.2, XV1 = 0.45, TTRIP = 20, E0 = 1.05, QM = 0.8, XS = 1.2, NMIN = 0.85, NMAX = 1.15;
  const FT = { f3: "3 фазын (K⁽³⁾)", f2g: "2 фаз–газар (K⁽¹·¹⁾)", f1g: "1 фаз–газар (K⁽¹⁾)" }, AR = { none: "Байхгүй", ok: "Түр гэмтэл — амжилттай", fail: "Тогтвортой гэмтэл — бүтэлгүй" }, TAP = { norm: "Ердийн OLTC", blk: "OLTC хориглох (U₁ 0.9-өөс доош)", uvls: "OLTC + бага хүчдэлийн ачаалал салгалт" };
  ground(X, 16.2, 7.2, "#c9d1bd");
  // цахилгаан станц: хөргөх цамхаг, турбин–генератор (тэнхлэг z-ээр), ротор диск (строб), GSU
  const ct = X.add(X.lathe([[0.9, 0], [0.7, 0.9], [0.55, 1.6], [0.62, 2.1]].map(([r, y]) => [r, y]), "#d6d3d1", { side: 2 }), -6.9, 0.05, -2.3); X.tag(ct, "Хөргөх цамхаг (дулааны цахилгаан станц)");
  const tg = X.add(new T.Mesh(kit(X, [[boxG(0.9, 0.35, 2.6), "#64748b"], ...[[0.32, -0.9, 0.55], [0.42, -0.25, 0.6], [0.36, 0.45, 0.7], [0.18, 1.0, 0.3]].map(([r, z, l]) => { const g = new T.CylinderGeometry(r, r, l, 20); g.rotateX(Math.PI / 2); g.translate(0, 0.35 + 0.42, z); return [g, z > 0.8 ? "#475569" : z > 0 ? "#0f766e" : "#9ca3af"]; })]), own(X, "#ffffff", { vc: true, r: 0.45, m: 0.4 })), -6.2, 0.05, 0.4);
  X.tag(tg, "Турбогенератор 600 МВА: турбин (саарал), генератор (ногоон), өдөөгч — сонгодог загвар E′ = const, X′_d = 0.3 p.u.");
  const rG = new T.CylinderGeometry(0.42, 0.42, 0.05, 28); rG.rotateX(Math.PI / 2);
  const rotor = X.add(new T.Mesh(kit(X, [[rG, "#1f2937"], [boxG(0.07, 0.38, 0.02, 0, 0, 0.03), "#facc15"]]), own(X, "#ffffff", { vc: true, r: 0.4 })), -6.2, 0.82, 1.78);
  X.add(X.box(0.06, 0.12, 0.03, "#ef4444", { e: "#ef4444", ei: 0.6 }), -6.2, 1.28, 1.78); X.tag(rotor, "Ротор (строб харагдац): шар тэмдэг — роторын өнцөг δ, улаан — синхрон тэнхлэгийн лавлагаа");
  const gsu = X.add(new T.Mesh(gXfmr(X, 0.75), own(X, "#ffffff", { vc: true, r: 0.5, m: 0.3 })), -4.7, 0.05, 0.4); X.tag(gsu, "Блокийн трансформатор 20/220 кВ, x_T = 0.15 p.u.");
  // хоёр хэлхээт 220 кВ шугам: тулгуур (z тэнхлэгт мөртэй), 4 таслуур × 3 туйл, төлвийн гэрэл
  const TX = [-3.2, -2.0, -0.8, 0.4], TH = 1.5, TW = 0.3, tw = imesh(X, gTower(X, TH, TW), own(X, GALV, { m: 0.6, r: 0.4 }), 7); TX.forEach((x, i) => put(tw, i, x, 0.05, 0, 1, 1, 1, Math.PI / 2));
  const TV = [3.4, 4.3, 5.2]; TV.forEach((x, i) => put(tw, 4 + i, x, 0.05, 0.9, 1, 1, 1, Math.PI / 2)); tw.instanceMatrix.needsUpdate = true; X.tag(tw, "220 кВ хоёр хэлхээт шугам (x_L = 0.6 p.u. нэг хэлхээ) ба ачааллын төв рүү радиал шугам");
  const CBX = [-3.9, 1.3], cbp = imesh(X, gCBpole(X, 0.45), own(X, "#ffffff", { vc: true, r: 0.5 }), 12), lamp = imesh(X, boxG(0.12, 0.12, 0.12), new T.MeshBasicMaterial({ color: X.col("#ffffff") }), 4);
  for (let c = 0; c < 2; c++) for (let e = 0; e < 2; e++) { const b = c * 2 + e, z0 = c ? -0.45 : 0.45; for (let k = 0; k < 3; k++) put(cbp, b * 3 + k, CBX[e], 0.05, z0 + (k - 1) * 0.14); put(lamp, b, CBX[e], 1.12, z0); }
  cbp.instanceMatrix.needsUpdate = lamp.instanceMatrix.needsUpdate = true; X.tag(lamp, "Таслуурын төлөв: улаан — залгаатай, ногоон — тасарсан (2-р хэлхээний хамгаалалт 21 + 79 АДЗ)");
  const sysB = X.add(new T.Mesh(kit(X, [[boxG(0.08, 1.2, 0.08, 0, 0, -1.2), GALV], [boxG(0.08, 1.2, 0.08, 0, 0, 1.2), GALV], [boxG(0.06, 0.06, 2.5, 0, 1.15), "#cbd5e1"], [boxG(1.1, 0.06, 2.4, 0.4, 0), "#94a3b8"]]), own(X, "#ffffff", { vc: true, m: 0.4 })), 2.2, 0.05, 0.1);
  X.tag(sysB, "Системийн 220 кВ шин — хязгааргүй шин (E_B = 1.0 p.u., давтамж тогтмол)");
  const oltc = X.add(new T.Mesh(gXfmr(X, 0.55), own(X, "#ffffff", { vc: true, r: 0.5, m: 0.3 })), 6.0, 0.05, 0.9); X.tag(oltc, "220/35 кВ OLTC трансформатор: ±12 × 1.25 %, эхний хугацаа 30 с, дараагийнх 10 с");
  const NB = 14, city = imesh(X, kit(X, [[boxG(0.5, 1, 0.5), "#e2e8f0"], [boxG(0.4, 0.8, 0.01, 0, 0.1, 0.255), "#ffffff"]]), own(X, "#ffffff", { vc: true, r: 0.6, e: "#fde68a", ei: 0.0 }), NB), cityW = imesh(X, boxG(0.4, 1, 0.012, 0, 0, 0.262), new T.MeshBasicMaterial({ color: X.col("#ffffff") }), NB);
  const crng = rng(77); for (let i = 0; i < NB; i++) { const x = 6.9 + (i % 4) * 0.45, z = -1.4 + (i / 4 | 0) * 0.7, h = 0.5 + crng() * 1.2; put(city, i, x, 0.05, z, 0.8, h, 0.8); put(cityW, i, x, 0.05 + h * 0.1, z, 0.8, h * 0.8, 0.8); }
  city.instanceMatrix.needsUpdate = cityW.instanceMatrix.needsUpdate = true; X.tag(cityW, "Ачааллын төв (хот): цонхны гэрэл U₂²-оор бүдгэрнэ — хүчдэлийн уналтыг харуулна");
  const arc = X.add(X.sphere(0.12, "#ffffff", { e: "#fde047", ei: 2 }), 0, -5, 0); X.tag(arc, "Гэмтлийн цэг (нум)");
  const cnd = segs(X, 160), fl = flow(X, isLow() ? 100 : 200, 0.1), cOn = X.col("#94a3b8"), cF = X.col("#ef4444"), cOff = X.col("#334155"), cRed = X.col("#dc2626"), cGrn = X.col("#16a34a"), cP = X.col("#f59e0b"), cV = X.col("#38bdf8"), wc = pal(X, ["#1f2937", "#fde68a", "#fffbeb"]);
  const wl = wall(X, 7.0, 2.6, -0.6, 2.95, -3.35, { leg: true, px: 1280 }); X.tag(wl.scr.mesh, "Тогтвортой байдлын дэлгэц: P–δ (тэнцүү талбай) эсвэл P–V хамар муруй");
  const lbD = X.label("", [-6.2, 1.75, 1.78]), lbV = X.label("", [6.0, 1.7, 0.9]);
  const armP = (c, x, zt) => { const s = c ? -1 : 1; return [[x, TH * 0.72 - 0.12, zt + s * TW * 1.15], [x, TH * 0.88 - 0.12, zt + s * TW * 0.85]]; }, gt = gate(10);

  let N = null, S = null, C = null, HS = null, V = null, an = -1, view = "swing", mode = "tr";
  // сүлжээ: урьдчилсан, гэмтлийн (Кроны бууруулалт, тэгш бус гэмтэлд ΔZ = X₂ ∥ X₀ эсвэл X₂ + X₀), гэмтлийн дараах P_max
  function net(o = {}) {
    const P0 = o.P0 ?? +P.P0, a = clamp(o.loc ?? +P.loc / 100, 0.01, 0.99), ft = o.ft || P.ft, Xg = XD + XT, Xe = XT + XL / 2;
    const th = Math.asin(clamp(P0 * Xe, -0.99, 0.99)), Vt = cpol(1, th), I = cdiv(csub(Vt, cx(EB, 0)), cx(0, Xe)), Ep = cadd(Vt, cmul(cx(0, XD), I)), E = cabs(Ep), d0 = carg(Ep);
    const yEA = 1 / Xg, yAB = 1 / XL, yAF = 1 / (a * XL), yFB = 1 / ((1 - a) * XL), YAA = yEA + yAB + yAF, YFF = yAF + yFB, XF = YAA / (YAA * YFF - yAF * yAF), kf = { f3: 0, f2g: 2 / 3, f1g: 3 }[ft] ?? 0, yF = kf ? 1 / (kf * XF) : 1e7;
    const B = [[yEA, -yEA, 0, 0], [-yEA, YAA, -yAF, -yAB], [0, -yAF, YFF + yF, -yFB], [0, -yAB, -yFB, yAB + yFB]];
    for (const k of [2, 1]) { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (i !== k && j !== k) B[i][j] -= B[i][k] * B[k][j] / B[k][k]; }
    const X1 = Xg + XL / 2, X3 = Xg + XL, X2 = Math.abs(B[0][3]) > 1e-9 ? -1 / B[0][3] : Infinity;
    return { P0, E, d0, X1, X2, X3, P1: E * EB / X1, P2: Number.isFinite(X2) ? E * EB / X2 : 0, P3: E * EB / X3, XF, a };
  }
  // савлалтын тэгшитгэл RK4 (dt = 1 мс): dδ/dt = ω_s·Δω, 2H·dΔω/dt = P_m − P_max(t)·sin δ − D·Δω
  function swing(o = {}) {
    const n = o.N || N, H = o.H ?? +P.H, tc = (o.tc ?? +P.tc) / 1000, ar = o.ar || P.ar, D = o.D ?? 1, rec = !o.fast, Pm = n.P0, ta = tc + TDEAD;
    const pmx = (t) => (t < tc ? n.P2 : ar === "ok" && t >= ta ? n.P1 : ar === "fail" && t >= ta ? (t < ta + tc ? n.P2 : n.P3) : n.P3);
    const f = (d, w, pm) => (Pm - pm * Math.sin(d) - D * w) / (2 * H); let d = n.d0, w = 0, t = 0, dmax = d, tu = -1, dc = d; const pts = rec ? [[0, +(d / D2R).toFixed(2)]] : null, ws = rec ? [[0, 0]] : null;
    while (t < TEND - 1e-9) { const pm = pmx(t + DT / 2);
      const k1d = WS * w, k1w = f(d, w, pm), k2d = WS * (w + k1w * DT / 2), k2w = f(d + k1d * DT / 2, w + k1w * DT / 2, pm), k3d = WS * (w + k2w * DT / 2), k3w = f(d + k2d * DT / 2, w + k2w * DT / 2, pm), k4d = WS * (w + k3w * DT), k4w = f(d + k3d * DT, w + k3w * DT, pm);
      d += DT / 6 * (k1d + 2 * k2d + 2 * k3d + k4d); w += DT / 6 * (k1w + 2 * k2w + 2 * k3w + k4w); t += DT; if (Math.abs(t - tc) < DT / 2) dc = d;
      if (d > dmax) dmax = d; if (tu < 0 && d > Math.PI) { tu = t; if (!rec) break; } if (rec && Math.round(t / DT) % 5 === 0) { pts.push([+t.toFixed(3), +(Math.min(d, 4 * Math.PI) / D2R).toFixed(2)]); ws.push([+t.toFixed(3), w * 50]); } }
    return { pts, ws, st: tu < 0, dmax, tu, dc, tc };
  }
  // CCT: тэнцүү талбайн шалгуур (D = 0) ба тоон хоёртын хайлт (D = 1)
  function cct(o = {}) {
    const n = o.N || N, H = o.H ?? +P.H, Pm = n.P0; if (n.P3 <= Pm) return { eac: 0, num: 0, dcr: NaN, dmx: NaN, noeq: true };
    const dmx = Math.PI - Math.asin(Pm / n.P3); if (n.P2 >= Pm) return { eac: Infinity, num: swing({ N: n, H, tc: 1000, ar: "none", fast: true }).st ? Infinity : 0, dcr: dmx, dmx };
    const cdc = (Pm * (dmx - n.d0) + n.P3 * Math.cos(dmx) - n.P2 * Math.cos(n.d0)) / (n.P3 - n.P2), dcr = Math.acos(clamp(cdc, -1, 1)); let eac;
    if (n.P2 < 1e-6) eac = Math.sqrt(4 * H * (dcr - n.d0) / (WS * Pm)); else { let d = n.d0, w = 0, t = 0; while (d < dcr && t < 2) { const a = (Pm - n.P2 * Math.sin(d)) / (2 * H); w += a * DT; d += WS * w * DT; t += DT; } eac = d >= dcr ? t : Infinity; }
    let lo = 0, hi = 1.0; if (swing({ N: n, H, tc: hi * 1000, ar: "none", fast: true }).st) return { eac, num: Infinity, dcr, dmx };
    for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (swing({ N: n, H, tc: m * 1000, ar: "none", fast: true }).st) lo = m; else hi = m; }
    return { eac, num: lo, dcr, dmx };
  }
  const hsweep = () => { const out = []; for (let h = 1; h <= 10; h++) { const r = cct({ H: h }); out.push([h, Number.isFinite(r.num) ? +(r.num * 1000).toFixed(0) : 1000, Number.isFinite(r.eac) ? +(r.eac * 1000).toFixed(0) : 1000]); } return out; };
  const areas = (n, dc) => { const dmx = Math.PI - Math.asin(clamp(n.P0 / n.P3, -1, 1)); return { A1: n.P0 * (dc - n.d0) + n.P2 * (Math.cos(dc) - Math.cos(n.d0)), A2: n.P3 * (Math.cos(dc) - Math.cos(dmx)) - n.P0 * (dmx - dc), dmx }; };
  // хүчдэлийн тогтвортой байдал: алдагдалгүй шугам (PX)² + (QX + U²)² = E²U²; ачаалал P = P₀U₂, Q = Q₀U₂² (U₂ = nU₁), конденсатор −bU₂²;
  // генераторын реактив хязгаар (OXL, 10 с): Q_г > Q_max бол E′ = |E + jX_s·I| тогтмол, X_s цаана → сүлжээ сулрана
  function pv(X0, pf, b, E = E0) { const k = Math.tan(Math.acos(pf)), out = []; for (let U = 1.15; U >= 0.25; U -= 0.01) { const c = 1 - b * X0, a2 = X0 * X0 * (1 + k * k), b2 = 2 * k * X0 * U * U * c, c2 = U ** 4 * c * c - E * E * U * U, dis = b2 * b2 - 4 * a2 * c2; if (dis >= 0) { const p = (-b2 + Math.sqrt(dis)) / (2 * a2); if (p >= 0) out.push([+p.toFixed(4), +U.toFixed(3)]); } } return out; }
  const nose = (pts) => pts.reduce((a, p) => (p[0] > a[0] ? p : a), [0, 1]);
  function vsim(o = {}) {
    const Pl = o.Pl ?? +P.Pl, k = Math.tan(Math.acos(+P.pf)), b = (o.qc ?? +P.qc) / 100, md = o.tap || P.tap, out = []; let E = E0, Xa = 0;
    const solveU = (n, X, sh) => { const XX = X + Xa, f = (U) => { const U2 = n * U, Pp = Pl * U2 * (1 - sh), Q = (k * Pl * (1 - sh) - b) * U2 * U2; return (Pp * XX) ** 2 + (Q * XX + U * U) ** 2 - E * E * U * U; };
      let hi = 1.5; if (f(hi) <= 0) return NaN; for (let U = 1.49; U >= 0.2; U -= 0.01) { if (f(U) <= 0) { let lo = U; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; f(m) > 0 ? (hi = m) : (lo = m); } return (lo + hi) / 2; } hi = U; } return NaN; };
    let n = 1, U1 = solveU(1, XV0, 0) || 1, shed = 0, tt = 0, first = true, lowT = 0, col = -1, taps = 0, oxl = -1, oxT = 0, low = 0, qg = 0;
    for (let it = 0; it < 4; it++) { n = clamp(1 + Math.round((1 / U1 - 1) / 0.0125) * 0.0125, NMIN, NMAX); U1 = solveU(n, XV0, 0) || U1; }
    for (let s = 0; s <= VT * 10; s++) { const t = s / 10, Xn = t < TTRIP ? XV0 : XV1, U = solveU(n, Xn, shed);
      if (!Number.isFinite(U) || U < 0.5) { col = t; break; } U1 = U; const U2 = n * U1, Pp = Pl * U2 * (1 - shed), Ql = (k * Pl * (1 - shed) - b) * U2 * U2, I2 = (Pp * Pp + Ql * Ql) / (U1 * U1); qg = Ql + Xn * I2;
      if (oxl < 0) { if (qg > QM) { oxT += 0.1; if (oxT >= 10) { oxl = t; const ir = Pp / E, ii = -qg / E; E = Math.hypot(E - XS * ii, XS * ir); Xa = XS; } } else oxT = 0; }
      const blk = md === "blk" && U1 < 0.9; if (U2 < 0.99 && n < NMAX - 1e-9 && !blk) { tt += 0.1; if (tt >= (first ? 30 : 10)) { n += 0.0125; tt = 0; first = false; taps++; } } else if (U2 >= 0.99) { tt = 0; first = true; }
      if (md === "uvls" && U2 < 0.92 && shed < 0.3 - 1e-9) { lowT += 0.1; if (lowT >= 5) { shed += 0.1; lowT = 0; } } else lowT = 0;
      if (s % 10 === 0) out.push([t, U1, U2, n, Pp, qg]); if (U1 < 0.7) { low += 0.1; if (low >= 10) { col = t; break; } } else low = 0; }
    const last = out[out.length - 1] || [0, 1, 1, 1, Pl, 0]; return { out, col, taps, shed, oxl, Eox: E, U1: last[1], U2: last[2], n: last[3], Pe: last[4], qg: last[5] };
  }
  function vis(t) {
    const tr = mode === "tr", tc = +P.tc / 1000, ta = tc + TDEAD, ar = P.ar, inF = tr && t != null && (t < tc || (ar === "fail" && t >= ta && t < ta + tc)), open = tr ? t != null && t >= tc && !(ar === "ok" && t >= ta) && !(ar === "fail" && t >= ta && t < ta + tc) : t != null && t >= TTRIP;
    for (let b = 0; b < 4; b++) lamp.setColorAt(b, b >= 2 && open ? cGrn : cRed); lamp.instanceColor.needsUpdate = true;
    const xF = lerp(CBX[0], CBX[1], N.a); arc.position.set(xF, inF ? TH * 0.72 - 0.2 : -5, -TW * 1.15); arc.scale.setScalar(inF ? 0.8 + 0.4 * Math.abs(Math.sin((t || 0) * 300)) : 1);
    cnd.begin(); for (let c = 0; c < 2; c++) { const pts = [[CBX[0], 1.0, c ? -0.45 : 0.45]]; for (const x of TX) pts.push(armP(c, x, 0)[0]); pts.push([CBX[1], 1.0, c ? -0.45 : 0.45]); const col = c === 1 ? (inF ? cF : open ? cOff : cOn) : cOn;
      for (let i = 1; i < pts.length; i++) cnd.curve(sagPts(pts[i - 1], pts[i], 0.08, 6), col); }
    const vp = [[2.6, 1.0, 0.9], ...TV.map((x) => [x, TH * 0.72 - 0.12, 0.9 - TW * 1.15]), [5.6, 1.0, 0.9]], vc = mode === "volt" && V ? (V.U1 < 0.9 ? cF : cV) : cOn; for (let i = 1; i < vp.length; i++) cnd.curve(sagPts(vp[i - 1], vp[i], 0.08, 6), vc); cnd.end();
  }
  function cityV(U2) { const c = wc(clamp(fin(U2, 0) ** 2 - 0.2, 0, 1)); for (let i = 0; i < NB; i++) cityW.setColorAt(i, c); cityW.instanceColor.needsUpdate = true; }
  function setFlows() { const list = []; if (mode === "tr") for (let c = 0; c < 2; c++) { const p = [[-4.3, 0.9, 0.4], [CBX[0], 1.0, c ? -0.45 : 0.45], ...TX.map((x) => armP(c, x, 0)[0]), [CBX[1], 1.0, c ? -0.45 : 0.45], [2.2, 1.2, 0.1]]; list.push({ p, w: 1, v: 2.4, c: cP }); }
    else list.push({ p: [[2.2, 1.2, 0.1], [2.6, 1.0, 0.9], ...TV.map((x) => [x, TH * 0.72 - 0.12, 0.9 - TW * 1.15]), [5.6, 1.0, 0.9], [7.4, 0.6, -0.6]], w: 1, v: 2.4, c: cV }); fl.set(list); }
  function scr(t) {
    wl.scr.set((c, Wd, H) => {
      if (mode === "tr") { const n = N, sw = S, tc = +P.tc / 1000; let k = sw ? Math.min(sw.pts.length - 1, Math.round((t ?? TEND) / 0.005)) : 0; const d = sw ? sw.pts[k][1] * D2R : n.d0, dc = sw ? sw.dc : n.d0, A = areas(n, dc), pmax = Math.max(n.P1, 0.5) * 1.12;
        txt(c, `P–δ · ТЭНЦҮҮ ТАЛБАЙН ШАЛГУУР · ${FT[P.ft]} · шугамын ${+P.loc} %-д · t_таслах = ${+P.tc} мс · H = ${+P.H} с`, 20, 24, { f: F(20, 800), c: "#93c5fd", mw: Wd - 40 });
        const m = ax(c, 80, 60, 760, H - 120, [0, 180], [0, pmax], { xl: "δ, °", yl: "P, p.u.", nx: 6, ny: 4, fx: (v) => v.toFixed(0), fy: (v) => v.toFixed(2) });
        const shade = (from, to, fa, fb, col) => { c.fillStyle = col; c.beginPath(); for (let g = from; g <= to; g += 0.5 * D2R) c.lineTo(m.x(g / D2R), m.y(fa(g))); for (let g = to; g >= from; g -= 0.5 * D2R) c.lineTo(m.x(g / D2R), m.y(fb(g))); c.closePath(); c.fill(); };
        shade(n.d0, Math.min(dc, Math.PI), () => n.P0, (g) => n.P2 * Math.sin(g), "rgba(239,68,68,0.45)"); if (A.dmx > dc) shade(dc, A.dmx, (g) => n.P3 * Math.sin(g), () => n.P0, "rgba(34,197,94,0.35)");
        for (const [pm, col] of [[n.P1, "#e2e8f0"], [n.P2, "#f87171"], [n.P3, "#4ade80"]]) { c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); for (let g = 0; g <= 180; g += 2) { const X0 = m.x(g), Y0 = m.y(pm * Math.sin(g * D2R)); g ? c.lineTo(X0, Y0) : c.moveTo(X0, Y0); } c.stroke(); }
        c.strokeStyle = "#facc15"; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(m.x(0), m.y(n.P0)); c.lineTo(m.x(180), m.y(n.P0)); c.stroke(); c.setLineDash([]);
        const tt = t ?? 0, pe = (tt < tc ? n.P2 : n.P3) * Math.sin(d); c.fillStyle = "#f8fafc"; c.beginPath(); c.arc(m.x(Math.min(180, d / D2R)), m.y(pe), 9, 0, TAU); c.fill();
        kv(c, [["P_max урьдчилсан / гэмтэл / дараах", `${nf(n.P1, 2)} / ${nf(n.P2, 2)} / ${nf(n.P3, 2)}`], ["δ₀ → δ_таслах", `${nf(n.d0 / D2R, 1)}° → ${nf(dc / D2R, 1)}°`], ["δ_max (гэмтлийн дараах)", `${nf(A.dmx / D2R, 1)}°`], ["Хурдатгах талбай A₁", nf(A.A1, 3), "#fca5a5"], ["Боломжит тоормослох A₂", nf(A.A2, 3), A.A2 >= A.A1 ? "#86efac" : "#fca5a5"],
          ["δ(t) / Δf", sw ? `${nf(d / D2R, 1)}° / ${nf(sw.ws[k][1], 2)} Гц` : "—"], ["CCT (тэнцүү талбай / тоон)", C ? `${Number.isFinite(C.eac) ? nf(C.eac * 1000, 0) : "∞"} / ${Number.isFinite(C.num) ? nf(C.num * 1000, 0) : "> 1000"} мс` : "«CCT» товч"], ["Дүгнэлт", sw ? (sw.st ? "тогтвортой" : `синхронизм алдав (${nf(sw.tu * 1000, 0)} мс)`) : "—", sw && !sw.st ? "#fca5a5" : "#86efac"]], 880, 80, Wd - 900, 40, 18);
        txt(c, "цагаан — урьдчилсан, улаан — гэмтлийн үеийн, ногоон — гэмтлийн дараах P_max·sin δ; шар — P_m", 80, H - 22, { f: F(16, 600), c: "#94a3b8", mw: 760 }); }
      else { const v = V, k = v ? Math.min(v.out.length - 1, Math.floor(t ?? 1e9)) : 0, r = v && v.out[k], pre = pv(XV0, +P.pf, +P.qc / 100), post = pv(XV1, +P.pf, +P.qc / 100), ox = v && v.oxl >= 0 && r && r[0] >= v.oxl ? pv(XV1 + XS, +P.pf, +P.qc / 100, v.Eox) : null, xm = Math.max(nose(pre)[0], +P.Pl) * 1.1;
        txt(c, `P–V «ХАМАР» МУРУЙ · cos φ = ${+P.pf} · ачаалал ${+P.Pl} p.u. · C = ${+P.qc} Мвар · ${TAP[P.tap]}`, 20, 24, { f: F(20, 800), c: "#93c5fd", mw: Wd - 40 });
        const m = ax(c, 80, 60, 760, H - 120, [0, xm], [0.3, 1.15], { xl: "P, p.u.", yl: "U₁, p.u.", nx: 5, ny: 5, fx: (q) => q.toFixed(2), fy: (q) => q.toFixed(2) });
        const nn = r ? r[3] : V ? V.out[0][3] : 1, lc2 = []; for (let U = 0.3; U <= 1.15; U += 0.02) lc2.push([+P.Pl * nn * U, U]);
        pl(c, m, pre, "#4ade80", 3); pl(c, m, post, "#f87171", 3); if (ox) pl(c, m, ox, "#c084fc", 3); pl(c, m, lc2, "#facc15", 3, [8, 6]);
        if (r) { c.fillStyle = "#f8fafc"; c.beginPath(); c.arc(m.x(r[4]), m.y(r[1]), 9, 0, TAU); c.fill(); }
        kv(c, [["Хамрын цэг: 2 хэлхээ / 1 хэлхээ", `${nf(nose(pre)[0], 3)} / ${nf(nose(post)[0], 3)} p.u.`], ["Хугацаа", r ? `${r[0]} с ${r[0] >= TTRIP ? "(1 хэлхээ тасарсан)" : ""}` : "—"], ["U₁ (220 кВ) / U₂ (35 кВ)", r ? `${nf(r[1], 3)} / ${nf(r[2], 3)}` : "—", r && r[1] < 0.9 ? "#fca5a5" : null], ["OLTC харьцаа", r ? `${nf(r[3], 4)} (${Math.round((r[3] - 1) / 0.0125)} алхам)` : "—"],
          ["Ачаалал P / генератор Q", r ? `${nf(r[4], 3)} / ${nf(r[5], 2)} p.u.` : "—"], ["OXL (Q_max = " + QM + ")", v && v.oxl >= 0 && r && r[0] >= v.oxl ? `хязгаарлав (${v.oxl} с)` : "хэвийн", v && v.oxl >= 0 && r && r[0] >= v.oxl ? "#fca5a5" : null], ["Дүгнэлт", v ? (v.col >= 0 ? `нуралт t = ${nf(v.col, 0)} с` : `тогтвортой, ${v.taps} алхам${v.shed ? `, салгасан ${nf(v.shed * 100, 0)} %` : ""}`) : "—", v && v.col >= 0 ? "#fca5a5" : "#86efac"]], 880, 80, Wd - 900, 38, 18);
        txt(c, "ногоон — 2 хэлхээ, улаан — 1 хэлхээ, ягаан — OXL-ийн дараа; шар тасархай — ачааллын шинж P = P₀·n·U₁", 80, H - 22, { f: F(16, 600), c: "#94a3b8", mw: 760 }); }
    });
  }
  function chart() {
    X.bars(null);
    if (view === "hsw" && HS) { X.chartCfg({ x: "Инерцийн тогтмол H, с", y: "CCT, мс", type: "line", series: [{ n: "Тоон (D = 1)", c: "#0284c7" }, { n: "Тэнцүү талбай (D = 0)", c: "#f59e0b" }], lines: [{ y: +P.tc, n: "t_таслах", c: "#dc2626" }], xr: [1, 10], yr: null }); X.plotSet(0, HS.map((h) => [h[0], h[1]])); X.plotSet(1, HS.map((h) => [h[0], h[2]])); }
    else if (view === "pv") { const b = +P.qc / 100, s = [[XV0, +P.pf, "2 хэлхээ"], [XV1, +P.pf, "1 хэлхээ"], [XV1, 1, "1 хэлхээ, cos φ = 1"], [XV1, 0.9, "1 хэлхээ, cos φ = 0.9"]];
      X.chartCfg({ x: "P, p.u.", y: "U₁, p.u.", type: "line", series: s.map(([, , nm], i) => ({ n: nm, c: ["#16a34a", "#dc2626", "#7c3aed", "#f59e0b"][i] })), lines: [{ x: +P.Pl, n: "Ачаалал", c: "#0f172a" }, { y: 0.9, n: "0.9 p.u.", c: "#64748b" }], xr: null, yr: [0.3, 1.15] }); s.forEach(([x0, pf], i) => X.plotSet(i, pv(x0, pf, b))); }
    else if (mode === "volt") { X.chartCfg({ x: "Хугацаа, с", y: "p.u.", type: "line", series: [{ n: "U₁ (220 кВ)", c: "#0284c7" }, { n: "U₂ (35 кВ)", c: "#16a34a" }, { n: "OLTC харьцаа", c: "#f59e0b" }, { n: "Ачааллын P", c: "#7c3aed" }, { n: "Генераторын Q", c: "#dc2626" }], lines: [{ x: TTRIP, n: "Шугам тасрав", c: "#dc2626" }, { y: QM, n: "Q_max", c: "#fca5a5" }, { y: 0.9, n: "0.9", c: "#64748b" }], xr: [0, VT], yr: null });
      if (V) for (let i = 0; i < 5; i++) X.plotSet(i, V.out.map((r) => [r[0], +r[i + 1].toFixed(4)])); else X.plotClear(); }
    else { X.chartCfg({ x: "Хугацаа, с", y: "δ, °", type: "line", series: [{ n: "Роторын өнцөг δ", c: "#dc2626" }, { n: "Δf × 100, Гц", c: "#0284c7" }], lines: [{ y: 180, n: "180°", c: "#64748b" }, { x: +P.tc / 1000, n: "таслав", c: "#f59e0b" }], xr: [0, TEND], yr: null });
      if (S) { X.plotSet(0, S.pts.filter((_, i) => i % 2 === 0)); X.plotSet(1, S.ws.filter((_, i) => i % 2 === 0).map(([t, w]) => [t, +(w * 100).toFixed(2)])); } else X.plotClear(); }
  }
  function setRot(d, lab = true) { rotor.rotation.z = -(d - N.d0); if (lab) setL(lbD, `δ = ${nf(d / D2R, 1)}°`); }
  function idle() { mode = P.study; N = net(); vis(null); setRot(N.d0); cityV(V ? V.U2 : 1); setL(lbV, V ? `n = ${nf(V.n, 4)} · U₂ = ${nf(V.U2, 3)}` : "OLTC n = 1.0000"); scr(null); chart(); }
  const rowT = (t) => X.row([t, FT[P.ft], +P.loc, +P.H, +P.P0, +P.tc, S ? (S.st ? "тогтвортой" : "алдав") : "—", C ? (Number.isFinite(C.num) ? +nf(C.num * 1000, 0) : "> 1000") : "—", "—", "—"]);
  const rowV = (t) => X.row([t, "P–V", "—", "—", +P.Pl, "—", V ? (V.col >= 0 ? "нуралт" : "тогтвортой") : "—", "—", V ? +nf(V.U1, 3) : "—", V ? V.taps : "—"]);
  const fin2 = () => {
    if (mode === "tr") { const A = areas(N, S.dc); X.step(S.st ? 1 : 0); rowT("Гэмтэл");
      X.result(`<b>${FT[P.ft]}, шугамын ${+P.loc} %, t = ${+P.tc} мс, АДЗ: ${AR[P.ar]}:</b> δ₀ = ${nf(N.d0 / D2R, 1)}°, таслах үед δ = ${nf(S.dc / D2R, 1)}°, δ_max = ${S.st ? nf(S.dmax / D2R, 1) + "°" : "&gt; 180°"}. A₁ = ${nf(A.A1, 3)}, A₂ = ${nf(A.A2, 3)} → ${S.st ? `<b>тогтвортой</b> (нөөц ${nf((A.A2 - A.A1) / Math.max(1e-6, A.A1) * 100, 0)} %)` : `<b>синхронизм алдав</b> t = ${nf(S.tu * 1000, 0)} мс — хамгаалалтыг хурдасгах, H-ийг нэмэх, эсвэл системийн тусгаарлалт (out-of-step) шаардлагатай`}. АДЗ-ийн үхэх хугацаа ${TDEAD * 1000} мс.`); }
    else { X.step(4); rowV(TAP[P.tap]);
      X.result(`<b>Хүчдэлийн тогтвортой байдал (${TAP[P.tap]}):</b> t = ${TTRIP} с-д нэг хэлхээ тасарч хамрын цэг ${nf(nose(pv(XV0, +P.pf, +P.qc / 100))[0], 3)} → ${nf(nose(pv(XV1, +P.pf, +P.qc / 100))[0], 3)} p.u. болов (ачаалал ${+P.Pl}). ${V.oxl >= 0 ? `Генераторын реактив чадал Q_max = ${QM}-аас хэтэрч ${V.oxl} с-д OXL ажиллав — хүчдэлийн тохируулга алдагдаж E′ = ${nf(V.Eox, 3)} нь X_s = ${XS}-ийн цаана үлдэв. ` : ""}${V.col >= 0 ? `OLTC ${V.taps} алхмаар U₂-ыг сэргээх тусам ачаалал (P ∝ U₂) сэргэж, сүлжээний хамараас хальж <b>t ≈ ${nf(V.col, 0)} с-д нуралт</b> (U₁ &lt; 0.7) болов — OLTC хориглох, бага хүчдэлийн ачаалал салгалт эсвэл реактив чадлын нөөц хэрэгтэй.` : `Систем тогтвортой: U₁ = ${nf(V.U1, 3)}, U₂ = ${nf(V.U2, 3)} p.u., генераторын Q = ${nf(V.qg, 2)}, OLTC ${V.taps} алхам${V.shed ? `, ачааллын ${nf(V.shed * 100, 0)} %-ийг салгав` : ""}${P.tap === "blk" ? " — OLTC хориглосноор ачаалал бага хүчдэлд «зөөлөрч» генератор хязгаарт хүрээгүй" : ""}.`}`); }
  };

  return {
    title: "Системийн тогтвортой байдал: савлалтын тэгшитгэл, тэнцүү талбайн шалгуур, CCT, P–V хамар муруй ба OLTC-ийн нөлөө",
    goal: "<b>Түр зуурын:</b> генератор–хязгааргүй шин (SMIB) системд хоёр хэлхээт шугамын нэгд гэмтэл гарахад савлалтын тэгшитгэлийг (RK4) бодож роторын өнцгийн муруйг гаргах; <b>тэнцүү талбайн шалгуураар</b> критик таслах өнцөг ба хугацааг (CCT) тооцож тоон хайлттай харьцуулах; гэмтлийн төрөл, байршил, инерц H, автомат дахин залгалтын (АДЗ) нөлөөг судлах. <b>Хүчдэлийн:</b> P–V «хамар» муруй, хэлхээ тасрах үеийн ачаалал сэргэлт ба <b>OLTC</b>-ийн алхмаас үүдэх хүчдэлийн нуралт, түүнийг OLTC хориглох, ачаалал салгах, конденсатороор сэргийлэх.",
    kit: ["600 МВА турбогенератор (H = 2–10 с, X′_d = 0.3 p.u.), блокийн трансформатор", "220 кВ хоёр хэлхээт шугам, зайн хамгаалалт (21) + АДЗ (79)", "Системийн шин (хязгааргүй шин)", "220/35 кВ OLTC трансформатор ±12 × 1.25 %", "Генераторын өдөөлтийн хязгаарлагч (OXL), Q_max = 0.8 p.u.", "Шунт конденсаторын батарей, бага хүчдэлийн ачаалал салгах реле (27)"],
    theory: "<p><b>Савлалтын тэгшитгэл:</b> (2H/ω<sub>s</sub>)·d²δ/dt² = P<sub>m</sub> − P<sub>max</sub>·sin δ − D·Δω; P<sub>max</sub> = E′E<sub>B</sub>/X<sub>шилж</sub> гурван үед өөр: урьдчилсан X₁ = X′<sub>d</sub> + x<sub>T</sub> + x<sub>L</sub>/2, гэмтлийн X₂ (Кроны бууруулалт; тэгш бус гэмтэлд гэмтлийн цэгт ΔZ = Z₂∥Z₀ (K⁽¹·¹⁾) эсвэл Z₂ + Z₀ (K⁽¹⁾) шунт), дараах X₃ = X′<sub>d</sub> + x<sub>T</sub> + x<sub>L</sub>.</p>" +
      "<p><b>Тэнцүү талбай:</b> хурдатгах A₁ = ∫<sub>δ₀</sub><sup>δc</sup>(P<sub>m</sub> − P₂sin δ)dδ ≤ тоормослох A₂ = ∫<sub>δc</sub><sup>δmax</sup>(P₃sin δ − P<sub>m</sub>)dδ, δ<sub>max</sub> = π − arcsin(P<sub>m</sub>/P₃). cos δ<sub>cr</sub> = [P<sub>m</sub>(δ<sub>max</sub> − δ₀) + P₃cos δ<sub>max</sub> − P₂cos δ₀]/(P₃ − P₂); P₂ = 0 үед t<sub>cr</sub> = √(4H(δ<sub>cr</sub> − δ₀)/(ω<sub>s</sub>P<sub>m</sub>)). Тоон CCT — RK4 + хоёртын хайлт.</p>" +
      "<p><b>Хүчдэл:</b> алдагдалгүй шугамд (PX)² + (QX + U²)² = E²U²; хамрын цэг P<sub>max</sub> = E²/(2X(tan φ + √(1 + tan²φ))). Ачаалал хүчдэлээс хамаарна: P = P₀U₂, Q = Q₀U₂² (U₂ = n·U₁). Хэлхээ тасрахад ачаалал буурч түр тогтворжино; OLTC (30 с, дараа нь 10 с тутам 1.25 %) U₂-ыг сэргээх тусам ачаалал сэргэж, генераторын реактив чадал Q<sub>max</sub>-аас хэтэрвэл <b>OXL</b> (10 с) ажиллаж E′ = |E + jX<sub>s</sub>I| тогтмол, X<sub>s</sub>-ийн цаана үлдэнэ — хамар огцом буурч <b>нуралт</b> (CIGRE / IEEE ангилал: урт хугацааны хүчдэлийн тогтворгүй байдал).</p>",
    safety: "Тогтвортой байдлын судалгааг (IEEE/CIGRE тодорхойлолт, сүлжээний дүрэм) системийн оператор баталсан загвараар хийнэ. Out-of-step нөхцөлд генераторын хамгаалалт (78) болон системийн тусгаарлалт ажиллах ёстой. АДЗ-г тогтвортой гэмтэл дээр давтан залгахаас (генераторын гол, тэнхлэгт мушгих ачаалал) сэргийлж, генераторт ойрын шугамд хугацаа хойшлуулсан эсвэл фаз сонгосон АДЗ хэрэглэнэ.",
    steps: ["3 фазын гэмтэл, t = 100 мс-ээр савлалтыг ажиллуулж δ(t)-г бүртгэ", "Таслах хугацааг нэмэгдүүлж синхронизм алдах хил ба A₁ = A₂-ийг ажигла", "CCT-г тэнцүү талбай ба тоон аргаар тооцож харьцуул", "H-ийн нөлөө (CCT–H муруй), гэмтлийн төрөл, байршлыг харьцуул", "Хүчдэлийн судалгаанд хэлхээ тасрах үеийн OLTC-ийн нөлөөг ажигла", "OLTC хориглох, ачаалал салгах, конденсатороор нуралтаас сэргийлэх"],
    params: [
      { k: "study", n: "Судалгаа", opts: [["tr", "Түр зуурын (SMIB, CCT)"], ["volt", "Хүчдэлийн (P–V, OLTC)"]], v: "tr" },
      { k: "ft", n: "Гэмтлийн төрөл", opts: Object.entries(FT), v: "f3" },
      { k: "loc", n: "Гэмтлийн байршил (станцаас)", u: "%", min: 1, max: 99, step: 1, v: 10 },
      { k: "tc", n: "Гэмтэл таслах хугацаа", u: "мс", min: 40, max: 600, step: 10, v: 100 },
      { k: "H", n: "Инерцийн тогтмол H", u: "с", min: 1, max: 10, step: 0.5, v: 4 },
      { k: "P0", n: "Генераторын чадал P_m", u: "p.u.", min: 0.2, max: 1.1, step: 0.05, v: 0.8 },
      { k: "ar", n: "Автомат дахин залгалт (АДЗ)", opts: Object.entries(AR), v: "none" },
      { k: "Pl", n: "Ачааллын төвийн P₀ (U = 1 үед)", u: "p.u.", min: 0.4, max: 1.6, step: 0.05, v: 1.0 },
      { k: "pf", n: "Ачааллын cos φ (индуктив)", min: 0.8, max: 1, step: 0.01, v: 0.95 },
      { k: "qc", n: "Шунт конденсатор (35 кВ)", u: "Мвар", min: 0, max: 60, step: 5, v: 0 },
      { k: "tap", n: "OLTC / хамгаалалт", opts: Object.entries(TAP), v: "norm" },
    ],
    actions: [{ k: "run", n: "Ажиллуулах", pri: true, icon: "play" }, { k: "cct", n: "CCT тооцох", icon: "timer" }, { k: "hsw", n: "CCT–H муруй", icon: "board" }, { k: "pv", n: "P–V муруйнууд", icon: "eye" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Хугацаа, с", y: "δ, °", type: "line", series: [{ n: "δ" }] },
    cols: ["Туршилт", "Гэмтэл", "Байршил, %", "H, с", "P, p.u.", "t_таслах, мс", "Дүгнэлт", "CCT, мс", "U₁ эцсийн, p.u.", "OLTC алхам"],
    view: { pos: [0, 7.4, 11.6], target: [0, 1.2, -0.4] },
    reset() { an = -1; S = null; C = null; HS = null; V = null; view = "swing"; fl.set([]); idle(); X.result(null); },
    onParam(k) { if (an >= 0) { an = -1; X.act("run", { disabled: false }); fl.set([]); }
      if (k === "study") { view = P.study === "tr" ? "swing" : "volt"; } else if (["ft", "loc", "H", "P0"].includes(k)) { C = null; HS = null; } if (["Pl", "pf", "qc", "tap"].includes(k)) V = null; if (["ft", "loc", "tc", "H", "P0", "ar"].includes(k)) S = null; idle(); },
    onAction(k) {
      mode = P.study;
      if (k === "run") { if (mode === "tr") { S = swing(); view = "swing"; } else { V = vsim(); view = "volt"; } an = 0; X.act("run", { disabled: true }); setFlows(); chart(); }
      else if (k === "cct") { if (mode !== "tr") { X.setParam("study", "tr"); mode = "tr"; } N = net(); C = cct(); view = "swing"; idle(); X.step(2);
        X.result(C.noeq ? "<b>Гэмтлийн дараах тэнцвэр байхгүй</b> (P₃ ≤ P_m) — нэг хэлхээ тасрахад генератор P_m-г дамжуулж чадахгүй; чадлыг бууруул." : `<b>CCT:</b> тэнцүү талбайн шалгуур (D = 0) — δ_cr = ${nf(C.dcr / D2R, 1)}°, t_cr = ${Number.isFinite(C.eac) ? nf(C.eac * 1000, 0) + " мс" : "∞ (гэмтлийн үед ч тэнцвэр бий)"}; тоон (RK4, D = 1, хоёртын хайлт) — ${Number.isFinite(C.num) ? nf(C.num * 1000, 0) + " мс" : "> 1000 мс"}. Хамгаалалт + таслуурын нийт хугацаа ${+P.tc} мс ${C.num * 1000 > +P.tc ? "&lt; CCT — тогтвортой" : "≥ CCT — тогтворгүй"}. Зайн хамгаалалтын 1-р бүс + таслуур ≈ 60–100 мс, 2-р бүс ≈ 350–450 мс.`); rowT("CCT"); }
      else if (k === "hsw") { if (mode !== "tr") { X.setParam("study", "tr"); mode = "tr"; } N = net(); HS = hsweep();
        view = "hsw"; chart(); X.step(3); X.result(`<b>CCT–H:</b> H = 1 с-д ${HS[0][1]} мс, H = 4 с-д ${HS[3][1]} мс, H = 10 с-д ${HS[9][1]} мс — CCT ≈ √H-тэй пропорциональ (P₂ = 0 үед яг). Инверторт эх үүсвэрийн эзлэх хувь өсөхөд системийн инерц буурч, хамгаалалт илүү хурдан ажиллах шаардлагатай.`); }
      else if (k === "pv") { view = "pv"; chart(); X.step(4); const a = nose(pv(XV1, +P.pf, +P.qc / 100))[0], b1 = nose(pv(XV1, 1, +P.qc / 100))[0], b9 = nose(pv(XV1, 0.9, +P.qc / 100))[0];
        X.result(`<b>P–V (1 хэлхээ, X = ${XV1}):</b> хамрын цэг cos φ = 1 — ${nf(b1, 3)}, cos φ = ${+P.pf} — ${nf(a, 3)}, cos φ = 0.9 — ${nf(b9, 3)} p.u. Ачаалал ${+P.Pl} p.u. → нөөц ${nf((a - +P.Pl) / +P.Pl * 100, 0)} %. Шунт конденсатор (${+P.qc} Мвар) хамрыг баруун тийш, гэхдээ өндөр хүчдэл рүү шилжүүлдэг тул хамрын хүчдэл «хэвийн» мэт харагдаж болно.`); rowV("P–V"); }
      else if (k === "rec") mode === "tr" ? rowT("Бүртгэл") : rowV("Бүртгэл");
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); fl.tick(dt);
      if (an >= 0) { an += dt / 12; const tr = mode === "tr", t = tr ? Math.min(TEND, an * TEND) : Math.min(VT, an * VT);
        const g10 = gt(dt); if (tr) { const k = Math.min(S.pts.length - 1, Math.round(t / 0.005)); setRot(S.pts[k][1] * D2R, g10); }
        if (g10) { vis(tr ? t : null); if (!tr && V) { const r = V.out[Math.min(V.out.length - 1, Math.floor(t))]; cityV(r[2]); setL(lbV, `t = ${r[0]} с · n = ${nf(r[3], 4)} · U₂ = ${nf(r[2], 3)}`); } scr(t); }
        if (an >= 1 || (!tr && V.col >= 0 && t >= V.col)) { an = -1; X.act("run", { disabled: false }); fl.set([]); if (!tr && V.col >= 0) cityV(0); fin2(); } } },
    read() { if (!N) return []; return mode === "tr" ? [["P_max (1/2/3)", `${nf(N.P1, 2)} / ${nf(N.P2, 2)} / ${nf(N.P3, 2)}`, "p.u."], ["δ₀", nf(N.d0 / D2R, 1), "°"], ["CCT", C && Number.isFinite(C.num) ? nf(C.num * 1000, 0) : "—", "мс"], ["δ_max", S ? nf(S.dmax / D2R, 1) : "—", "°"]] : [["Хамар (1 хэлхээ)", nf(nose(pv(XV1, +P.pf, +P.qc / 100))[0], 3), "p.u."], ["U₁", V ? nf(V.U1, 3) : "—", "p.u."], ["OLTC алхам", V ? V.taps : "—"]]; },
    busy: () => an >= 0,
    snap: () => ({ s: !!S, v: !!V, c: !!C, h: !!HS }),
    load(s) { if (!s) return; let d = !N || mode !== P.study; mode = P.study; if (d) N = net();
      if (s.s && mode === "tr" && !S) { S = swing(); d = true; } else if (!s.s && S && an < 0) { S = null; d = true; }
      if (s.v && !V) { V = vsim(); d = true; } else if (!s.v && V && an < 0) { V = null; d = true; }
      if (s.c && !C) { C = cct(); d = true; } else if (!s.c && C) { C = null; d = true; } if (s.h && !HS) { HS = hsweep(); d = true; } else if (!s.h && HS) { HS = null; d = true; } if (d) idle(); },
    dispose() {},
  };
};

/* ======================= cps — кибер-физик систем (зөвхөн хамгаалалтын сургалт): Purdue/IEC 62443 бүс, Modbus FC whitelist ба IDS, физик нөлөө, хариу арга хэмжээ ======================= */
// Зөвхөн хамгаалалтын загвар: халдлагыг хийсвэр үйл явдал (эх үүсвэр, функц код, үр дүн)-аар дүрсэлнэ; пакет, команд, багаж агуулахгүй.
M.cps = (X) => {
  const P = X.p, TM = 60, T0 = 10, CAP = 10, LB = [6, 8, 5];
  const SC = { recon: "Тагнуул (төхөөрөмж таних асуулга)", trip: "Хуурамч таслах команд (FC 05)", flood: "Хэт ачаалах асуулга (DoS)" }, SEG = { flat: "Хавтгай сүлжээ (IT = OT)", fw: "IT/OT галт хана (гэрээт VPN дүрэмтэй)", dmz: "IEC 62443 бүс/суваг + DMZ, MFA jump host" };
  const IDS = { none: "IDS байхгүй", fc: "FC whitelist (тохируулаагүй)", fct: "FC whitelist (legacy үл хамаарал)", full: "FC + эх үүсвэр + HMI корреляц + хурд" }, FL = { none: "Гар сэргээлт", blind: "FLISR — чадал шалгахгүй", cap: "FLISR — чадлын шалгалттай" }, SOC = { soc: "24/7 SOC + playbook", bh: "Ажлын цаг, playbook-гүй" };
  const TIER = [["L0 Процесс (таслуур, CT/VT)", 2.55, 0.0, "#d9f99d"], ["L1 Үндсэн хяналт (RTU, IED)", 1.6, 0.25, "#bbf7d0"], ["L2 Хяналт (HMI, инженерийн станц)", 0.65, 0.5, "#a7f3d0"], ["L3 Үйл ажиллагаа (SCADA, historian)", -0.3, 0.75, "#bae6fd"], ["L3.5 DMZ", -1.25, 1.0, "#fde68a"], ["L4–5 Бизнес сүлжээ, интернет", -2.2, 1.25, "#e9d5ff"]];
  const ND = [["RTU-1", 1, -6.2], ["RTU-2", 1, -4.8], ["RTU-3", 1, -3.4], ["Gateway", 1, -2.0], ["HMI", 2, -5.6], ["ИНЖ-1", 2, -3.8], ["SCADA-1", 3, -6.0], ["SCADA-2", 3, -5.0], ["Historian", 3, -3.6], ["Jump host", 4, -5.4], ["Historian хуулбар", 4, -3.8], ["Patch сервер", 4, -2.4], ["PC-1", 5, -6.0], ["PC-2", 5, -4.8], ["Гэрээт VPN зөөврийн", 5, -3.4], ["ERP", 5, -2.0]], CX = -0.7, ty = (t) => TIER[t][2] + 0.06, tz = (t) => TIER[t][1];
  ground(X, 16.2, 7.2, "#cbd5c0");
  const sl = imesh(X, boxG(8.4, 1, 0.86), own(X, "#ffffff", { r: 0.9 }), 6); TIER.forEach(([, z, y, c], i) => { put(sl, i, -3.4, 0.03, z, 1, y + 0.03, 1); sl.setColorAt(i, X.col(c)); }); sl.instanceMatrix.needsUpdate = true; X.tag(sl, "Purdue загварын түвшин (IEC 62443 бүс): урдаас хойш L0 → L5");
  TIER.forEach(([n, z, y]) => X.label(n, [-7.9, y + 0.35, z]));
  const nd = imesh(X, kit(X, [[boxG(0.42, 0.3, 0.3), "#ffffff"], [boxG(0.34, 0.18, 0.01, 0, 0.07, 0.151), "#0f172a"], [boxG(0.44, 0.03, 0.32), "#334155"]]), own(X, "#ffffff", { vc: true, r: 0.5 }), ND.length);
  ND.forEach(([, t, x], i) => put(nd, i, x, ty(t), tz(t) - 0.1)); nd.instanceMatrix.needsUpdate = true; X.tag(nd, "Сүлжээний зангилаа (RTU, HMI, SCADA, DMZ сервер, оффисын PC) — улаан: халдлагын эх үүсвэр, шар: дохиолол");
  const cb0 = imesh(X, gCBpole(X, 0.35), own(X, "#ffffff", { vc: true, r: 0.5 }), 3); for (let i = 0; i < 3; i++) put(cb0, i, -6.2 + i * 1.4, ty(0), tz(0)); cb0.instanceMatrix.needsUpdate = true; X.tag(cb0, "L0: фидерийн таслуурын механизм ба ороомог (RTU-ээс удирдана)");
  const fw = imesh(X, kit(X, [[boxG(0.5, 0.36, 0.34), "#b91c1c"], [boxG(0.4, 0.06, 0.01, 0, 0.22, 0.171), "#fca5a5"]]), own(X, "#ffffff", { vc: true, r: 0.4 }), 3), FWP = [[3, (tz(3) + tz(4)) / 2], [4, (tz(4) + tz(5)) / 2], [4, tz(4)]];
  const wallM = imesh(X, boxG(8.4, 1, 0.03), own(X, "#ef4444", { op: 0.16, side: true }), 2); X.tag(fw, "Галт хана / суваг (conduit): бүс хоорондын зөвшөөрсөн урсгалын жагсаалт"); X.tag(wallM, "Бүсийн хил (IEC 62443 zone boundary)");
  const sid = X.add(X.box(0.22, 0.14, 0.22, "#7c3aed", { e: "#7c3aed", ei: 0.4 }), CX + 0.45, ty(2), tz(2) + 0.1); X.tag(sid, "IDS мэдрэгч (L2 свичийн SPAN порт — идэвхгүй хяналт, inline үед IPS)");
  // физик тал: 35 кВ шин, 3 фидер, NOP холбогч, ачаалал
  const FZ = [-0.9, 0.5, 1.9], bus = X.add(X.box(0.12, 1.2, 3.4, "#94a3b8", { m: 0.5 }), 2.5, 0.05, 0.5); X.tag(bus, "35/10 кВ дэд станцын 10 кВ шин — 3 фидер (10 МВт даац)");
  const lamp = imesh(X, boxG(0.16, 0.16, 0.16), new T.MeshBasicMaterial({ color: X.col("#ffffff") }), 4); FZ.forEach((z, i) => put(lamp, i, 3.0, 1.25, z)); put(lamp, 3, 7.15, 1.0, 1.2); lamp.instanceMatrix.needsUpdate = true; X.tag(lamp, "Таслуурын төлөв (улаан — залгаатай, ногоон — тасарсан); баруун — NOP холбогч");
  const NB = 9, ld = imesh(X, kit(X, [[boxG(0.5, 1, 0.5), "#e2e8f0"]]), own(X, "#ffffff", { vc: true, r: 0.7 }), NB), lw = imesh(X, boxG(0.42, 1, 0.012, 0, 0, 0.256), new T.MeshBasicMaterial({ color: X.col("#ffffff") }), NB), rq = rng(91);
  for (let i = 0; i < NB; i++) { const f = i / 3 | 0, x = 5.4 + (i % 3) * 0.6, h = 0.5 + rq() * 0.8; put(ld, i, x, 0.05, FZ[f] - 0.45, 0.85, h, 0.85); put(lw, i, x, 0.15, FZ[f] - 0.45, 0.85, h * 0.8, 0.85); } ld.instanceMatrix.needsUpdate = lw.instanceMatrix.needsUpdate = true; X.tag(lw, "Фидерийн хэрэглэгчид: F1 6 МВт, F2 8 МВт, F3 5 МВт (ачааллын түвшингээр)");
  const ln = segs(X, 200), fl = flow(X, isLow() ? 120 : 240, 0.1), wl = wall(X, 7.0, 2.6, 3.9, 2.95, -3.35, { leg: true, px: 1280 }); X.tag(wl.scr.mesh, "SOC дэлгэц: Purdue диаграм, трафикийн бүртгэл (IDS шийдвэр), фидерийн төлөв, KPI");
  const cN = TIER.map((t) => X.col(t[3]).multiplyScalar(0.55)), cAtk = X.col("#ef4444"), cAl = X.col("#facc15"), cOk = X.col("#60a5fa"), cR = X.col("#dc2626"), cG = X.col("#16a34a"), cL = pal(X, LOADC), cOff = X.col("#334155"), wc = pal(X, ["#1f2937", "#fde68a"]), cW = X.col("#ffffff"), cS = X.col("#0f766e"), cB = X.col("#475569"), gt = gate(10);
  const lb = X.label("", [3.2, 1.9, 0.5]);

  let seed = 1, R = null, E = null, an = -1, view = "load";
  const isFw = (k) => (P.seg === "dmz" ? k < 2 : P.seg === "fw" ? k === 2 : false);
  // хийсвэр үйл явдлын гинж: хүрэх эсэх (сегментчилэл) → IDS дүрэм → IPS → физик үр дагавар → MTTD/MTTR, ENS
  function scen(o = {}) {
    const sc = o.sc || P.scen, seg = P.seg, ids = P.ids, ips = !!P.ips, fl2 = P.flisr, soc = P.soc, kL = +P.load / 100, L = LB.map((v) => v * kL);
    const reach = seg !== "dmz", fwlog = seg !== "flat";
    const rule = !reach ? (fwlog ? "DMZ сувгийн галт хана: зөвшөөрөгдөөгүй холболт (хаагдсан)" : null) : sc === "recon" ? (ids === "full" ? "R2 бүртгэлгүй эх үүсвэр + R1 FC 17" : ids !== "none" ? "R1 FC 17 (whitelist-д байхгүй)" : null) : sc === "trip" ? (ids === "full" ? "R2 бүртгэлгүй эх үүсвэр + R3 HMI үйлдэлгүй бичилт" : null) : (ids === "full" ? "R4 асуулгын хурд × 40 + R2" : null);
    const det = !!rule, inline = ips && reach && det, tri = soc === "soc" ? 2 : 40, an2 = soc === "soc" ? 8 : 45, cont = seg === "dmz" ? 2 : seg === "fw" ? 10 : 30, rec = seg === "flat" ? 60 : 10;
    const tAl = det ? T0 + (sc === "flood" ? 0.5 : 0.1) : sc === "trip" && reach ? T0 + 120 : sc === "flood" && reach ? T0 + 65 : Infinity, mttd = tAl - T0 + (det ? tri : 0), tRes = T0 + mttd + an2 + cont + rec;
    const ev = [[0, "Ердийн SCADA асуулга (FC 03/04, 1 с) — бүх дүрэмд нийцнэ"], [T0, `${SC[sc]}: эх үүсвэр «Гэрээт VPN зөөврийн» (L4)`]];
    if (!reach) ev.push([T0 + 0.02, "DMZ галт хана: L4 → L1 шууд холболт хориотой — урсгал хаагдав, jump host MFA шаардана"]); else if (seg === "fw") ev.push([T0 + 0.02, "IT/OT галт хана: гэрээт VPN-ийн «any → OT:502» дүрэм нэвтрүүлэв"]);
    if (det) ev.push([tAl, `IDS/галт хана дохиолол: ${rule}`]); if (inline) ev.push([tAl + 0.01, "IPS: зөрчилтэй урсгалыг хаав (inline)"]);
    let trip2 = -1, trip3 = -1, xfer = 0; const phys = reach && !inline && sc === "trip";
    if (phys) { trip2 = T0 + 0.05; ev.push([trip2, "F2 таслуур тасрав — 8 МВт хэрэглэгч тасарсан"]);
      if (fl2 !== "none") { const want = L[1], room = Math.max(0, CAP - L[2]); xfer = fl2 === "blind" ? want : Math.floor(Math.min(want, room) / (want / 4) + 1e-9) * want / 4; ev.push([trip2 + 1, `FLISR: NOP хаагдаж ${nf(xfer, 1)} МВт F3 руу шилжив`]);
        const r = (L[2] + xfer) / CAP; if (r > 1.0) { const ts = 0.14 * 0.4 / (Math.pow(r, 0.02) - 1); trip3 = trip2 + 1 + ts / 60; ev.push([trip3, `F3 хэт ачаалал ${nf(r * 100, 0)} % → 51 реле ${nf(ts, 1)} с-д таслав (каскад)`]); } } }
    if (Number.isFinite(tRes) && (phys || sc === "flood") && reach && !inline) ev.push([tRes, "Сэргээлт: эх үүсвэрийг тусгаарлаж, бүрэн бүтэн байдлыг шалгаад таслууруудыг залгав"]);
    const N = TM * 6 + 1, f1 = [], f2 = [], f3 = [], lost = new Float32Array(N), blind = sc === "flood" && reach && !inline; let ens = 0, blindM = 0;
    for (let i = 0; i < N; i++) { const t = i / 6, rs = t >= tRes; let a = L[0], b = L[1], c = L[2], lo = 0;
      if (phys && t >= trip2 && !rs) { b = 0; lo = L[1]; if (fl2 !== "none" && t >= trip2 + 1) { c = L[2] + xfer; lo = L[1] - xfer; } if (trip3 >= 0 && t >= trip3) { c = 0; lo = L[1] + L[2]; } }
      f1.push([+t.toFixed(2), +(a / CAP * 100).toFixed(1)]); f2.push([+t.toFixed(2), +(b / CAP * 100).toFixed(1)]); f3.push([+t.toFixed(2), +(c / CAP * 100).toFixed(1)]); lost[i] = lo; if (blind && t >= T0 && !rs) blindM += 1 / 6; }
    const tEnd = phys ? tRes : 0, lostMW = phys ? (trip3 >= 0 ? L[1] + L[2] : L[1] - (fl2 !== "none" ? xfer : 0)) : 0;
    if (phys) ens = (fl2 === "none" ? L[1] * (tRes - trip2) : L[1] * 1 + (trip3 >= 0 ? (L[1] - xfer) * (trip3 - trip2 - 1) + (L[1] + L[2]) * (tRes - trip3) : (L[1] - xfer) * (tRes - trip2 - 1))) / 60;
    if (sc === "flood" && reach && !inline) blindM = (Number.isFinite(tRes) ? tRes : TM) - T0;
    return { sc, reach, det, rule, inline, mttd, mttr: an2 + cont + rec, tri, an2, cont, rec, tAl, tRes, ev: ev.sort((p, q) => p[0] - q[0]), f1, f2, f3, lost, ens, lostMW, cust: Math.round(lostMW * 420), trip2, trip3, xfer, blindM, phys, tEnd };
  }
  // 24 цагийн ердийн трафик (seed) + 3 сценар дээр дүрмийн багцын TP / FP
  function evalIds() {
    const r = rng(seed), wr = 30 + (r() * 20 | 0), late = Math.round(wr * (0.03 + 0.04 * r())), mb = 1 + (r() * 3 | 0), out = {};
    for (const k of ["none", "fc", "fct", "full"]) { const tp = k === "none" ? 0 : k === "full" ? 3 : 1, fp = k === "fc" ? 96 : k === "fct" ? 0 : k === "full" ? 1 + late + mb : 0; out[k] = { tp, fn: 3 - tp, fp, prec: tp + fp ? tp / (tp + fp) : 0, rec: tp / 3 }; }
    E = { out, wr, late, mb, reads: 6 * 86400 }; return E;
  }
  function vis(t) {
    const r = R, open2 = r.phys && t != null && t >= r.trip2 && t < r.tRes, open3 = r.trip3 >= 0 && t != null && t >= r.trip3 && t < r.tRes, tie = r.phys && P.flisr !== "none" && t != null && t >= r.trip2 + 1 && t < r.tRes, atk = t != null && t >= T0 && t < (r.inline ? r.tAl + 0.2 : Number.isFinite(r.tRes) ? r.tRes : TM), al = r.det && t != null && t >= r.tAl;
    for (let i = 0; i < ND.length; i++) nd.setColorAt(i, i === 14 && atk ? cAtk : al && (i === 1 || i === 9 || i === 14) ? cAl : i === 14 ? cB : ND[i][1] === 4 ? cS : cW); nd.instanceColor.needsUpdate = true;
    lamp.setColorAt(0, cR); lamp.setColorAt(1, open2 ? cG : cR); lamp.setColorAt(2, open3 ? cG : cR); lamp.setColorAt(3, tie && !open3 ? cR : cG); lamp.instanceColor.needsUpdate = true;
    const on = [true, !open2, !open3]; for (let i = 0; i < NB; i++) { const f = i / 3 | 0, live = on[f] || (f === 1 && tie && !open3 && i % 3 < Math.round(3 * R.xfer / Math.max(1e-6, LB[1] * +P.load / 100))); lw.setColorAt(i, wc(live ? 1 : 0)); } lw.instanceColor.needsUpdate = true;
    for (let k = 0; k < 3; k++) { if (isFw(k)) put(fw, k, CX, ty(FWP[k][0]), FWP[k][1]); else hide(fw, k); } fw.instanceMatrix.needsUpdate = true;
    const wl2 = P.seg === "dmz" ? [3, 4] : P.seg === "fw" ? [3] : []; for (let k = 0; k < 2; k++) { if (wl2[k] != null) put(wallM, k, -3.4, 0.03, (tz(wl2[k]) + tz(wl2[k] + 1)) / 2, 1, 2.1, 1); else hide(wallM, k); } wallM.instanceMatrix.needsUpdate = true;
    ln.begin(); for (let ti = 1; ti < 6; ti++) { const y = ty(ti) + 0.34, z = tz(ti) - 0.1; ln.seg([-6.6, y, z], [CX, y, z], cN[ti]); if (ti < 5) ln.seg([CX, y, z], [CX, ty(ti + 1) + 0.34, tz(ti + 1) - 0.1], cN[ti]); }
    for (let i = 0; i < 3; i++) ln.seg([-6.2 + i * 1.4, ty(1) + 0.15, tz(1)], [-6.2 + i * 1.4, ty(0) + 0.5, tz(0)], cN[1]);
    FZ.forEach((z, i) => { const L = i === 0 ? 1 : i === 1 ? (open2 ? 0 : 1) : open3 ? 0 : 1, ld2 = i === 2 && tie && !open3 ? (LB[2] + R.xfer) / CAP : (LB[i] / CAP) * +P.load / 100; ln.seg([2.55, 1.0, z], [5.0, 1.0, z], L ? cL(clamp(ld2 - 0.3, 0, 1)) : cOff); });
    ln.seg([7.15, 1.0, FZ[1]], [7.15, 1.0, FZ[2]], tie && !open3 ? cL(0.9) : cOff); ln.end();
  }
  function setFlows(atk) { const pth = (a, b) => [[ND[a][2], ty(ND[a][1]) + 0.34, tz(ND[a][1]) - 0.1], [CX, ty(ND[a][1]) + 0.34, tz(ND[a][1]) - 0.1], ...(b ? [[CX, ty(ND[b][1]) + 0.34, tz(ND[b][1]) - 0.1], [ND[b][2], ty(ND[b][1]) + 0.34, tz(ND[b][1]) - 0.1]] : [])];
    const list = [6, 7].map((s) => ({ p: [...pth(s, null), [CX, ty(2) + 0.34, tz(2) - 0.1], [CX, ty(1) + 0.34, tz(1) - 0.1], [ND[s - 5][2], ty(1) + 0.34, tz(1) - 0.1]], w: 1, v: 2.2, c: cOk }));
    if (atk) { const p = pth(14, null); if (R.reach) p.push([CX, ty(3) + 0.34, tz(3) - 0.1], [CX, ty(2) + 0.34, tz(2) - 0.1], [CX, ty(1) + 0.34, tz(1) - 0.1], [ND[1][2], ty(1) + 0.34, tz(1) - 0.1]); else p.push([CX, ty(4) + 0.34, (tz(4) + tz(5)) / 2]); list.push({ p, w: 0.8, v: 2.6, c: cAtk }); } fl.set(list); }
  function scr(t) {
    const r = R; wl.scr.set((c, Wd, H) => {
      txt(c, `SOC · ${SC[r.sc]} · ${SEG[P.seg]} · ${IDS[P.ids]}${P.ips ? " (IPS)" : ""}`, 20, 24, { f: F(20, 800), c: "#93c5fd", mw: Wd - 40 });
      txt(c, `Хугацаа: ${t == null ? "—" : nf(t, 1) + " мин"}`, 20, 54, { f: F(18, 700), c: "#e2e8f0" });
      const ev = r.ev.filter((e) => t == null || e[0] <= t + 1e-9).slice(-9); ev.forEach(([tt, s], k) => txt(c, `${nf(tt, 2).padStart(6)}  ${s}`, 20, 90 + k * 30, { f: F(16, 600), c: /хаав|хаагдав|сэргээлт/i.test(s) ? "#86efac" : /дохиолол/i.test(s) ? "#fde047" : /тасрав|каскад|хэт/i.test(s) ? "#fca5a5" : "#cbd5e1", mw: 760 }));
      const x0 = 820, w = Wd - x0 - 20; txt(c, "KPI", x0, 90, { f: F(18, 800), c: "#93c5fd" });
      kv(c, [["Халдлага OT-д хүрсэн", r.reach ? "тийм" : "үгүй (DMZ)", r.reach ? "#fca5a5" : "#86efac"], ["Илрүүлсэн дүрэм", r.det ? "тийм" : "үгүй", r.det ? "#86efac" : "#fca5a5"], ["MTTD", Number.isFinite(r.mttd) ? `${nf(r.mttd, 1)} мин` : "илрээгүй"], ["MTTR", r.phys || (r.sc === "flood" && r.reach && !r.inline) ? `${nf(r.mttr, 0)} мин` : "—"],
        ["Тасарсан чадал / хэрэглэгч", `${nf(r.lostMW, 1)} МВт / ${grp(r.cust)}`, r.lostMW ? "#fca5a5" : null], ["ENS", `${nf(r.ens, 2)} МВт·ц`, r.ens ? "#fca5a5" : null], ["SCADA «харалган»", `${nf(r.blindM, 0)} мин`, r.blindM ? "#fcd34d" : null]], x0, 124, w, 34, 17);
    }); }
  function chart() {
    X.bars(null);
    if (view === "ids" && E) { X.chartCfg({ x: "Дүрмийн багц", y: "Тоо (24 ц + 3 сценар)", type: "line", series: [{ n: "IDS" }], lines: [], xr: null, yr: null });
      X.bars(["none", "fc", "fct", "full"].flatMap((k) => [[`${IDS[k]}: илрүүлсэн`, E.out[k].tp, "#16a34a"], [`${IDS[k]}: хуурамч/өдөр`, E.out[k].fp, "#f59e0b"]])); }
    else if (view === "drill") { const r = R; X.chartCfg({ x: "Үе шат (NIST SP 800-61)", y: "Минут", type: "line", series: [{ n: "Хугацаа" }], lines: [], xr: null, yr: null });
      X.bars([["Илрүүлэх (MTTD)", Number.isFinite(r.mttd) ? +r.mttd.toFixed(1) : 240, "#7c3aed"], ["Шинжлэх, ангилах", r.an2, "#0284c7"], ["Тусгаарлах (суваг хаах)", r.cont, "#f59e0b"], ["Сэргээх, баталгаажуулах", r.rec, "#16a34a"]]); }
    else { X.chartCfg({ x: "Хугацаа, мин", y: "Фидерийн ачаалал, %", type: "line", series: [{ n: "F1", c: "#0284c7" }, { n: "F2", c: "#dc2626" }, { n: "F3", c: "#16a34a" }], lines: [{ y: 100, n: "Даац", c: "#f59e0b" }, { x: T0, n: "Халдлага", c: "#7c3aed" }], xr: [0, TM], yr: [0, 160] });
      X.plotSet(0, R.f1); X.plotSet(1, R.f2); X.plotSet(2, R.f3); }
  }
  function refresh(t) { R = scen(); vis(t ?? null); scr(t ?? null); chart(); setL(lb, `F1 ${nf(LB[0] * +P.load / 100, 1)} · F2 ${nf(LB[1] * +P.load / 100, 1)} · F3 ${nf(LB[2] * +P.load / 100, 1)} МВт`); }
  const row = (n) => X.row([n, SC[R.sc], SEG[P.seg], IDS[P.ids] + (P.ips ? " +IPS" : ""), FL[P.flisr], R.reach ? "тийм" : "үгүй", R.det ? "тийм" : "үгүй", Number.isFinite(R.mttd) ? +nf(R.mttd, 1) : "—", +nf(R.lostMW, 1), +nf(R.ens, 2)]);
  const done = () => { const r = R; row("Сценар"); if (!r.reach) X.step(2); if (r.det) X.step(1); if (r.phys && r.trip3 >= 0) X.step(3);
    X.result(`<b>${SC[r.sc]} · ${SEG[P.seg]}:</b> ${r.reach ? "урсгал OT бүсэд хүрэв" : "DMZ сувагт хаагдаж OT-д хүрсэнгүй"}; ${r.det ? `илрүүлсэн — ${r.rule}, MTTD ${nf(r.mttd, 1)} мин` : "IDS илрүүлсэнгүй"}${r.inline ? "; IPS хаасан тул физик нөлөөгүй" : ""}. ${r.phys ? `Физик нөлөө: F2 тасарч${r.trip3 >= 0 ? `, FLISR чадал шалгалгүй ачаалал шилжүүлснээр F3 хэт ачаалагдан каскад болж ${nf(r.lostMW, 1)} МВт` : r.xfer > 0 ? `, FLISR ${nf(r.xfer, 1)} МВт-ыг F3 руу шилжүүлж үлдсэн ${nf(r.lostMW, 1)} МВт` : ` ${nf(r.lostMW, 1)} МВт`} (≈ ${grp(r.cust)} хэрэглэгч) тасарсан, ENS ${nf(r.ens, 2)} МВт·ц, MTTR ${nf(r.mttr, 0)} мин.` : r.sc === "flood" && r.reach && !r.inline ? `SCADA өгөгдөл ${nf(r.blindM, 0)} мин хоцорч оператор «харалган» болов.` : r.sc === "recon" ? "Тагнуул физик нөлөөгүй ч дараагийн үе шатны сэрэмжлүүлэг — эрт илрүүлэх нь чухал." : "Физик нөлөөгүй."} ${lesson(r)}`); };
  const lesson = (r) => !r.reach ? "Сургамж: бүс/суваг ба MFA-тай jump host нь IT-ээс OT руу шууд замыг таслав; хаагдсан оролдлогын бүртгэл нь эрт сэрэмжлүүлэг болно." : r.inline ? "Сургамж: IPS илрүүлсэн урсгалыг хаадаг ч хуурамч эерэг үед хууль ёсны операторын командыг хааж болзошгүй — зөвхөн өндөр итгэлтэй дүрэмд inline хэрэглэ." : r.sc === "trip" && !r.det ? "Сургамж: FC whitelist нь «хууль ёсны» функц кодоор (FC 05) өгсөн командыг ялгахгүй — эх үүсвэрийн жагсаалт, HMI үйлдлийн корреляц, бүсчлэл хэрэгтэй." : r.sc === "flood" ? "Сургамж: хурдны аномали ба сувгийн хурд хязгаарлалт (rate limit) SCADA-г «харалган» болохоос сэргийлнэ; RTU-д зөвхөн SCADA мастераас асуулга зөвшөөр." : r.trip3 >= 0 ? "Сургамж: автоматжуулалт (FLISR) кибер үйл явдлын нөлөөг өсгөж болно — шилжүүлэхээс өмнө даацыг шалга." : "Сургамж: эрт илрүүлэлт ба бэлэн playbook нь ENS-ийг бууруулна.";

  return {
    title: "Кибер-физик систем (хамгаалалтын сургалт): Purdue бүс, Modbus FC whitelist ба IDS, халдлагын физик нөлөө, хариу арга хэмжээ",
    goal: "Дэд станц–хяналтын төвийн <b>Purdue загварын</b> сүлжээнд (L0–L5, DMZ) хийсвэр халдлагын <b>сценар</b>-ын (тагнуул, хуурамч таслах команд, хэт ачаалах асуулга) замыг <b>сегментчилэл</b> (хавтгай / галт хана / IEC 62443 бүс + DMZ) хэрхэн хаахыг; Modbus <b>функц кодын whitelist</b> ба <b>IDS дүрмийн</b> илрүүлэлт, хуурамч дохиоллыг; хуурамч таслах командын <b>физик нөлөөг</b> (FLISR-ийн ачаалал шилжүүлэлт → каскад, ENS); <b>хариу арга хэмжээний</b> дасгалаар MTTD, MTTR-ийг үнэлэх. Зөвхөн хамгаалалтын загвар.",
    kit: ["Purdue L0–L5 + DMZ (IEC 62443-3-2 бүс ба суваг)", "Modbus/TCP RTU × 3, gateway, HMI, инженерийн станц", "SCADA × 2, historian, DMZ: jump host (MFA), historian хуулбар", "Идэвхгүй IDS (SPAN) / inline IPS", "10 кВ 3 фидер, NOP холбогч, FLISR, 51 реле"],
    theory: "<p><b>IEC 62443:</b> системийг аюулгүй байдлын түвшин (SL 1–4) бүхий <b>бүс</b>-д хувааж, бүс хоорондын харилцааг зөвхөн тодорхойлсон <b>суваг</b> (conduit — галт хана, DMZ, data diode)-аар зөвшөөрнө. Purdue: L0 процесс, L1 үндсэн хяналт (RTU/IED/PLC), L2 HMI, L3 SCADA/historian, L3.5 DMZ, L4–5 бизнес/интернет. IT → OT шууд холболтгүй; алсын хандалт — DMZ-ийн jump host + MFA.</p>" +
      "<p><b>Modbus</b> нь нэвтрэлт, шифрлэлтгүй протокол: функц код (01–04 унших, 05/06/15/16 бичих, 08 оношлогоо, 43 төхөөрөмж таних) бүхий хүсэлтийг хэнээс ч хүлээн авна. Тиймээс <b>whitelist</b> (зөвшөөрсөн FC), <b>эх үүсвэрийн жагсаалт</b>, <b>оператор үйлдэлтэй корреляц</b> (HMI-ийн команд ↔ сүлжээний бичилт ±2 с), <b>хурдны аномали</b>-аар хянана. Precision = TP/(TP + FP); хуурамч дохиолол ихсэх нь «дохиоллын ядаргаа» үүсгэнэ.</p>" +
      "<p><b>Физик нөлөө:</b> F2 тасрахад FLISR NOP-ыг хааж ачааллыг F3 руу шилжүүлнэ; чадал шалгахгүй бол I/I<sub>s</sub> &gt; 1 болж 51 реле (IEC стандарт урвуу муруй t = 0.14·TMS/((I/I<sub>s</sub>)<sup>0.02</sup> − 1)) таслан каскад болно. ENS = Σ P<sub>тасарсан</sub>·t. <b>Хариу арга хэмжээ</b> (NIST SP 800-61): илрүүлэх → шинжлэх → тусгаарлах → устгах → сэргээх → сургамж; MTTD, MTTR.</p>",
    safety: "Энэ бол зөвхөн хамгаалалтын сургалтын загвар — бодит систем рүү сканнер, тест хийхийг зөвхөн эзэмшигчийн бичгээр зөвшөөрсөн, хуваарьт цонхонд, туршилтын орчинд (IEC 62443-2-4, гэрээ) гүйцэтгэнэ. Ажиллаж буй OT сүлжээнд идэвхтэй скан хийх нь төхөөрөмжийг гацааж, тасралт үүсгэж болно. Сэргээлтийн өмнө таслуурыг орон нутгийн удирдлагаар, бүрэн бүтэн байдлыг баталгаажуулсны дараа залгана.",
    steps: ["«Хуурамч таслах команд»-ыг хавтгай сүлжээнд ажиллуулж физик нөлөөг ажигла", "IDS дүрмийн багцыг өөрчилж илрүүлэлт ба MTTD-г харьцуул", "Сегментчилэл (DMZ + MFA)-ээр халдлагын замыг хаа", "FLISR-ийн чадлын шалгалтгүй үеийн каскадыг ажиглаж засварла", "IDS дүрмийн багцын TP / FP-ийг 24 цагийн трафик дээр үнэл", "Хариу арга хэмжээний дасгалаар MTTD, MTTR, ENS-ийг бууруул"],
    params: [
      { k: "scen", n: "Сценар (хийсвэр)", opts: Object.entries(SC), v: "trip" },
      { k: "seg", n: "Сегментчилэл", opts: Object.entries(SEG), v: "flat" },
      { k: "ids", n: "IDS дүрмийн багц", opts: Object.entries(IDS), v: "fct" },
      { k: "ips", n: "Inline горим (IPS — хаах)", bool: true, v: false },
      { k: "flisr", n: "Ачаалал шилжүүлэлт", opts: Object.entries(FL), v: "blind" },
      { k: "soc", n: "Хариу арга хэмжээний чадавх", opts: Object.entries(SOC), v: "bh" },
      { k: "load", n: "Ачааллын түвшин", u: "%", min: 60, max: 120, step: 5, v: 100 },
    ],
    actions: [{ k: "run", n: "Сценар ажиллуулах", pri: true, icon: "play" }, { k: "ids", n: "IDS үнэлэх (24 ц)", icon: "search" }, { k: "drill", n: "Хариу арга хэмжээний дасгал", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "seed", n: "Шинэ трафик", icon: "shuffle" }],
    chart: { x: "Хугацаа, мин", y: "Ачаалал, %", type: "line", series: [{ n: "F1" }] },
    cols: ["Туршилт", "Сценар", "Сегментчилэл", "IDS", "FLISR", "OT-д хүрсэн", "Илрүүлсэн", "MTTD, мин", "Тасарсан, МВт", "ENS, МВт·ц"],
    view: { pos: [-2.0, 9.6, 15.2], target: [-1.6, 1.0, -0.3] },
    reset() { seed = newSeed(); an = -1; view = "load"; E = null; fl.set([]); setFlows(false); refresh(); X.result(null); },
    onParam() { if (an >= 0) { an = -1; X.act("run", { disabled: false }); } if (view !== "drill" && view !== "ids") view = "load"; if (E) evalIds(); refresh(); setFlows(false); },
    onAction(k) {
      if (k === "run") { R = scen(); view = "load"; chart(); an = 0; X.act("run", { disabled: true }); setFlows(true); X.step(0); }
      else if (k === "ids") { evalIds(); view = "ids"; chart(); X.step(4); const o = E.out;
        X.result(`<b>IDS (24 ц: ${grp(E.reads)} унших асуулга, ${E.wr} операторын бичилт):</b> FC whitelist (тохируулаагүй) — legacy тоолуурын FC 65 өдөрт 96 хуурамч дохиолол, тагнуулыг (FC 17) л илрүүлнэ; legacy үл хамааралтай — хуурамч 0, илрүүлэлт ${o.fct.tp}/3; бүрэн багц — ${o.full.tp}/3 илрүүлж, хуурамч ${o.full.fp}/өдөр (HMI бүртгэл хоцорсон ${E.late} бичилт, засварын үеийн хурдны ${E.mb} дохио), precision ${nf(o.full.prec * 100, 0)} %. Хуурамч таслах команд FC 05 нь whitelist-д байдаг тул зөвхөн эх үүсвэр + HMI корреляцаар илэрнэ.`); row("IDS үнэлгээ"); }
      else if (k === "drill") { R = scen(); view = "drill"; chart(); X.step(5);
        X.result(`<b>Хариу арга хэмжээ (${SOC[P.soc]}, ${SEG[P.seg]}):</b> илрүүлэх ${Number.isFinite(R.mttd) ? nf(R.mttd, 1) + " мин" : "— (илрээгүй)"}, шинжлэх ${R.an2}, тусгаарлах ${R.cont}, сэргээх ${R.rec} мин → MTTR ${R.mttr} мин. Сегментчилсэн сүлжээнд суваг хаахад хэдхэн минут, алсын удирдлагад итгэх боломжтой; хавтгай сүлжээнд бүх холбоог салгаж, таслуурыг газар дээр нь залгах шаардлагатай. Playbook ба 24/7 SOC нь MTTD-г хамгийн их бууруулна.`); row("Дасгал"); }
      else if (k === "rec") row("Бүртгэл");
      else if (k === "seed") { seed = newSeed(); if (E) { evalIds(); chart(); } }
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); fl.tick(dt);
      if (an >= 0) { an += dt / 12; const t = Math.min(TM, an * TM); if (gt(dt)) { vis(t); scr(t); } if (an >= 1) { an = -1; X.act("run", { disabled: false }); setFlows(false); vis(TM); scr(TM); done(); } } },
    read() { if (!R) return []; return [["OT-д хүрсэн", R.reach ? "тийм" : "үгүй"], ["Илрүүлсэн", R.det ? "тийм" : "үгүй"], ["MTTD", Number.isFinite(R.mttd) ? nf(R.mttd, 1) : "—", "мин"], ["ENS", nf(R.ens, 2), "МВт·ц"]]; },
    busy: () => an >= 0,
    snap: () => ({ seed, ids: !!E }),
    load(s) { if (!s) return; const ns = lseed(s.seed, seed); let d = ns !== seed || !R; seed = ns; if (s.ids && (d || !E)) { evalIds(); d = true; } else if (!s.ids && E) { E = null; d = true; } if (d) refresh(); },
    dispose() {},
  };
};

/* ======================= twin — эд хөрөнгийн дижитал ихэр: трансформаторын флотын эрүүл мэндийн индекс (HI), нөхцөлд суурилсан засварын эрэмбэ, IEEE 738 шугамын DLR, унжилт, what-if ======================= */
M.twin = (X) => {
  const P = X.p, NM = 1440, SN = 40, UL = 110, TR = 35, SPAN = 300, ALC = 19.3e-6, S0 = 5.6, HAT = 15.5, CLR = 7, D0 = 0.0216, R25 = 0.1204e-3, R75 = 0.1442e-3, EPS = 0.5, ABS = 0.5, HE = 1350, VOLL = 8;
  const SEA = { w: "Өвөл (UB, −22 °C орчим)", s: "Зун (UB, +22 °C орчим)" };
  // флот: [нэр, МВА, дундаж ачаалал МВт, N−1 нөөцтэй, гэмтлийн дараах тасралт ц]
  const FL = [["T1 · Төв ДС", 40, 14, 1, 2], ["T2 · Төв ДС", 40, 14, 1, 2], ["T3 · Баруун ДС", 25, 9, 1, 3], ["T4 · Баруун ДС", 25, 9, 1, 3], ["T5 · Уурхай", 63, 36, 0, 120], ["T6 · Цементийн үйлдвэр", 16, 10, 0, 48], ["T7 · Сум А", 10, 4.5, 0, 24], ["T8 · Сум Б", 6.3, 3, 0, 24]];
  const GW = [2, 3, 3, 3, 5, 1, 1], GT = [[100, 200, 300, 500, 700], [75, 125, 200, 400, 600], [65, 80, 100, 120, 150], [50, 80, 100, 150, 200], [3, 7, 35, 50, 80], [350, 700, 900, 1100, 1400], [2500, 3000, 4000, 5000, 7000]];
  const PROF = [[40, 20, 15, 10, 0.5, 250, 1800], [40, 20, 15, 10, 0.5, 250, 1800], [120, 260, 90, 220, 2, 400, 3000], [650, 90, 30, 8, 2, 300, 2200], [300, 120, 30, 160, 60, 380, 2600], [70, 40, 25, 20, 1, 1000, 6200]];
  const FN = ["DGA", "Тосны чанар", "Фуран (2-FAL)", "Нас", "Ачааллын түүх", "Засварын түүх"];
  const WS = { std: ["Стандарт (CIGRE TB 761 маягийн)", [10, 6, 8, 4, 6, 5]], dga: ["Оношилгоонд төвлөрсөн", [14, 6, 10, 2, 4, 3]], age: ["Нас, ачаалалд төвлөрсөн (уламжлалт)", [4, 3, 3, 12, 8, 4]] };
  const CAT = [[85, "Маш сайн", "#16a34a"], [70, "Сайн", "#65a30d"], [50, "Дунд", "#ca8a04"], [30, "Муу", "#ea580c"], [-1, "Маш муу", "#dc2626"]];
  const ACT = [{ k: "oil", n: "Тос сэргээх, хатаах", c: (a) => 30 + 1.2 * a.mva, f: (R) => { R[1] = 4; } }, { k: "mnt", n: "OLTC ба засвар үйлчилгээ", c: (a) => 20 + 0.8 * a.mva, f: (R) => { R[5] = 4; } },
    { k: "ovh", n: "Их засвар (идэвхтэй эх үүсвэр)", c: (a) => 120 + 5 * a.mva, f: (R) => { R[0] = 4; R[1] = 4; R[5] = 4; } }, { k: "rep", n: "Солих", c: (a) => 55 * a.mva + 100, f: (R) => { R[0] = R[1] = R[2] = R[3] = R[5] = 4; } }];
  ground(X, 16.2, 7.2, "#c9d1bd");
  // 110 кВ шугам: 3 тулгуур, цаг уурын станц
  const TWX = [-7.4, -5.6, -3.8], TH = 2.4, TW = 0.42, ARMS = towerArms(TH, TW), tw = imesh(X, gTower(X, TH, TW), own(X, GALV, { m: 0.6, r: 0.4 }), 3); TWX.forEach((x, i) => put(tw, i, x, 0.05, -1.3, 1, 1, 1, Math.PI / 2)); tw.instanceMatrix.needsUpdate = true;
  X.tag(tw, "110 кВ шугам, AC-240/32 (D = 21.6 мм), 300 м алгасал — IEEE 738 динамик даац (DLR)");
  const mast = X.add(X.cyl(0.03, 0.03, 1.9, "#94a3b8", { m: 0.6 }), -4.7, 0.05, -0.2), cups = X.add(new T.Mesh(kit(X, [[cylG(0.02, 0.06, 0, 0, 0, 6), "#1f2937"], ...[0, 1, 2].map((k) => { const g = boxG(0.24, 0.015, 0.015, 0.12, 0.05, 0); g.rotateY(k * TAU / 3); return [g, "#475569"]; }), ...[0, 1, 2].map((k) => { const g = new T.SphereGeometry(0.035, 8, 6); g.translate(0.24, 0.055, 0); g.rotateY(k * TAU / 3); return [g, "#f8fafc"]; })]), own(X, "#ffffff", { vc: true })), -4.7, 1.95, -0.2);
  const vane = X.add(X.box(0.32, 0.05, 0.02, "#ef4444"), -4.7, 1.82, -0.2); X.tag(cups, "Цаг уурын станц: салхины хурд ба чиглэл, агаарын темп., нарны цацраг (DLR-ийн оролт)"); X.tag(mast, "Цаг уурын станц");
  // дэд станц: 2 × 40 МВА 110/10 кВ (флотын T1, T2), онлайн DGA монитор
  const xg = gXfmr(X, 0.95, true), t1 = X.add(new T.Mesh(xg, own(X, "#ffffff", { vc: true, r: 0.5, m: 0.3 })), -1.6, 0.05, -1.0), t2 = X.add(new T.Mesh(xg, own(X, "#ffffff", { vc: true, r: 0.5, m: 0.3 })), 0.6, 0.05, -1.0);
  X.tag(t1, "T1 40 МВА 110/10 кВ — флотын №1 (HI, PoF дэлгэцэнд)"); X.tag(t2, "T2 40 МВА 110/10 кВ — флотын №2");
  const dga = X.add(X.box(0.16, 0.2, 0.1, "#f97316", { e: "#f97316", ei: 0.25 }), -1.6 + 0.62, 0.35, -1.0 + 0.5); X.tag(dga, "Онлайн DGA монитор (H₂, CO, C₂H₂ …) — HI-ийн оролт");
  const mk = [t1, t2].map((t) => { const m = new T.Mesh(cylG(0.13, 0.04, 0, 0, 0, 20), new T.MeshBasicMaterial({ color: X.col("#22c55e"), toneMapped: false })); m.position.set(t.position.x, 2.3, t.position.z); X.g.add(m); return m; });
  const cab = imesh(X, gCab(X, 0.45, 1.0, 0.4), own(X, "#ffffff", { vc: true, r: 0.5 }), 4); for (let i = 0; i < 4; i++) put(cab, i, 2.0 + i * 0.5, 0.05, -0.9); cab.instanceMatrix.needsUpdate = true; X.tag(cab, "10 кВ КРУ: гарах фидерүүд");
  const NB = 12, ct = imesh(X, kit(X, [[boxG(0.5, 1, 0.5), "#e2e8f0"]]), own(X, "#ffffff", { vc: true, r: 0.7 }), NB), cw = imesh(X, boxG(0.42, 1, 0.012, 0, 0, 0.256), new T.MeshBasicMaterial({ color: X.col("#ffffff") }), NB), rq = rng(55);
  for (let i = 0; i < NB; i++) { const x = 4.6 + (i % 4) * 0.7, z = 0.2 + (i / 4 | 0) * 0.85, h = 0.5 + rq() * 1.1; put(ct, i, x, 0.05, z, 0.9, h, 0.9); put(cw, i, x, 0.15, z, 0.9, h * 0.8, 0.9); } ct.instanceMatrix.needsUpdate = cw.instanceMatrix.needsUpdate = true; X.tag(cw, "Хэрэглэгчид (10 кВ фидерүүд): цонхны гэрэл — ачааллын график");
  // флотын голограмм ширээ: 8 трансформаторын загвар (өнгө — HI ангилал) + HI багана
  X.add(X.box(2.5, 0.4, 1.05, "#1e293b", { m: 0.4 }), 2.7, 0.05, 2.3); X.add(X.box(2.4, 0.02, 0.95, own(X, "#0e7490", { e: "#0891b2", ei: 0.35, op: 0.6 })), 2.7, 0.45, 2.3);
  const HPOS = Array.from({ length: 8 }, (_, i) => [1.83 + (i % 4) * 0.58, 2.08 + (i >> 2) * 0.46]);
  const mini = imesh(X, xg, new T.MeshBasicMaterial({ wireframe: true, transparent: true, opacity: 0.75, toneMapped: false }), 8), hib = imesh(X, boxG(0.05, 1, 0.05), new T.MeshBasicMaterial({ transparent: true, opacity: 0.85, toneMapped: false }), 8);
  HPOS.forEach(([x, z], i) => put(mini, i, x - 0.05, 0.47, z, 0.19, 0.19, 0.19)); mini.instanceMatrix.needsUpdate = true;
  const ring = X.add(new T.Mesh(new T.TorusGeometry(0.21, 0.012, 6, 36), new T.MeshBasicMaterial({ color: X.col("#facc15"), toneMapped: false })), 0, 0.48, 0); ring.rotation.x = -Math.PI / 2;
  const ptr = ptrTrack(X); X.tag(mini, "Флотын дижитал ихэр — дарж трансформаторыг сонгох", () => { const h = ptr.hit(mini); if (h && h.instanceId >= 0 && h.instanceId < 8) { X.setParam("as", String(h.instanceId)); refresh(false); const a = F8[h.instanceId], q = A[h.instanceId]; X.note(`${a.n}: HI ${nf(q.hi, 0)} (${q.cat[1]}), PoF ${nf(q.pof, 2)} %/жил, эрсдэл ${grp(q.risk)} сая ₮/жил`); } });
  X.tag(hib, "HI багана: өндөр — эрүүл мэндийн индекс (0–100)");
  const ln = segs(X, 160), fl = flow(X, isLow() ? 100 : 200, 0.1), wl = wall(X, 7.4, 2.6, 1.0, 2.95, -3.35, { leg: true, px: 1280 }); X.tag(wl.scr.mesh, "Дижитал ихрийн самбар: флотын HI, эрсдэл ба шугамын DLR");
  const tcl = pal(X, ["#94a3b8", "#facc15", "#ef4444"]), wcp = pal(X, ["#1f2937", "#fde68a", "#fffbeb"]), cP = X.col("#f59e0b"), gt = gate(10), g4 = gate(4);
  const lbT = X.label("", [-1.6, 2.65, -1.0]), lbL = X.label("", [-5.6, 2.75, -1.3]);
  const tr = (h, s) => (s === "w" ? -22 + 7 * Math.cos(TAU * (h - 15) / 24) : 22 + 8 * Math.cos(TAU * (h - 15) / 24));
  const ld = (h, s) => (s === "w" ? clamp(0.58 + 0.27 * Math.exp(-(((h - 9) / 2.2) ** 2)) + 0.42 * Math.exp(-(((h - 19.5) / 2.5) ** 2)), 0, 1) : clamp(0.55 + 0.3 * Math.exp(-(((h - 13.5) / 4) ** 2)) + 0.22 * Math.exp(-(((h - 21) / 2) ** 2)), 0, 1));
  const sunF = (h, s) => { const a = s === "w" ? 8.7 : 5.0, b = s === "w" ? 17.3 : 21.0; return h > a && h < b ? Math.sin(Math.PI * (h - a) / (b - a)) : 0; };

  let seed = 1, F8 = null, A = null, CB = null, WI = null, Lr = null, an = -1, view = "hi", lm = -1, hiDone = false;
  // флотын өгөгдөл (seed): нас, ууссан хий (ppm), 2-FAL, чийг, BDV, хүчил, ачааллын оргил, засвараас хойш жил, засварын дуудлага
  function fleet() {
    const r = rng((seed ^ 0x7f4a7c15) >>> 0);
    return FL.map((f, i) => { const age = clamp(Math.round(3 + r() * 45), 3, 50), old = age / 50, pk = Math.floor(r() * 6), sc = (0.5 + r() * 0.9) * (0.6 + old), pr = PROF[pk];
      return { i, n: f[0], mva: f[1], mw: f[2], red: !!f[3], hrs: f[4], age, gas: pr.map((v) => Math.round(v * sc * (0.8 + 0.4 * r()) * 10) / 10), fal: +(0.02 * Math.exp(age / 13) * (0.6 + 0.8 * r()) * (pk === 5 ? 2 : 1)).toFixed(3),
        h2o: Math.round(8 + 25 * old * (0.6 + 0.8 * r())), bdv: Math.round(clamp(78 - 40 * old * (0.6 + 0.8 * r()), 25, 80)), acid: +(0.02 + 0.2 * old * (0.5 + r())).toFixed(3), pkL: Math.round(55 + 70 * r()), ym: Math.round(r() * 11), wo: Math.floor(r() * (2 + 4 * old)) }; });
  }
  const sc = (v, th) => th.reduce((s, t) => s + (v > t ? 1 : 0), 1);
  const toR = (x, a) => (x < a[0] ? 4 : x < a[1] ? 3 : x < a[2] ? 2 : x < a[3] ? 1 : 0);
  // хүчин зүйлийн үнэлгээ 0–4 (4 — сайн): DGAF = ΣS·W/ΣW (хий бүр 1–6), тосны OQF, 2-FAL, нас, ачаалал, засвар
  function rate(a) {
    const dgaf = a.gas.reduce((s, v, k) => s + sc(v, GT[k]) * GW[k], 0) / 18, oq = (sc(a.h2o, [15, 20, 25]) * 4 + sc(-a.bdv, [-60, -50, -40]) * 3 + sc(a.acid, [0.05, 0.1, 0.15])) / 8;
    const pk = a.i < 2 ? +P.K * 100 : a.pkL, rL = pk <= 80 ? 4 : pk <= 100 ? 3 : pk <= 115 ? 2 : pk <= 130 ? 1 : 0;
    const R = [toR(dgaf, [1.2, 1.5, 2, 3]), toR(oq, [1.2, 1.5, 2, 3]), a.fal <= 0.1 ? 4 : a.fal <= 0.25 ? 3 : a.fal <= 0.5 ? 2 : a.fal <= 1 ? 1 : 0, a.age <= 15 ? 4 : a.age <= 25 ? 3 : a.age <= 35 ? 2 : a.age <= 45 ? 1 : 0, rL, Math.max(0, 4 - Math.min(4, a.wo + Math.max(0, Math.floor((a.ym - 6) / 2))))];
    return { dgaf, oq, pk, R, dp: (1.51 - Math.log10(Math.max(a.fal, 0.005))) / 0.0035 };
  }
  const wts = () => (WS[P.ws] || WS.std)[1];
  const hiOf = (R, w = wts()) => R.reduce((s, r, k) => s + r * w[k], 0) / (4 * w.reduce((s, v) => s + v, 0)) * 100;
  const catOf = (hi) => CAT.find((c) => hi >= c[0]) || CAT[4];
  const pofOf = (hi) => 0.25 * Math.exp(0.045 * (100 - hi));
  const cofOf = (a) => 55 * a.mva + 100 + a.mw * a.hrs * VOLL + 80;
  function assess() { A = F8.map((a) => { const q = rate(a), hi = hiOf(q.R), pof = pofOf(hi), cof = cofOf(a); return { ...q, hi, cat: catOf(hi), pof, cof, risk: pof / 100 * cof }; }); }
  // CBM: хөрөнгө бүрд ашиг/өртөг > 1 арга хэмжээнээс цэвэр ашиг (ΔR·5 жил − өртөг) хамгийн ихийг сонгож, ашиг/өртгөөр эрэмбэлэн төсөвт багтаана
  function bestAct(a, R0) { const r0 = pofOf(hiOf(R0)) / 100 * cofOf(a); let b = null;
    for (const ac of ACT) { const R = R0.slice(); ac.f(R); const r1 = pofOf(hiOf(R)) / 100 * cofOf(a), c = ac.c(a), q = (r0 - r1) * 5 / c, nb = (r0 - r1) * 5 - c; if (q > 1 && (!b || nb > b.nb)) b = { ac, r0, r1, c, q, nb, R }; } return b; }
  function cbm() { const L = F8.map((a, i) => ({ i, b: bestAct(a, A[i].R) })).filter((x) => x.b).sort((x, y) => y.b.q - x.b.q); let sum = 0;
    for (const x of L) { x.sel = sum + x.b.c <= +P.bud; if (x.sel) sum += x.b.c; } const r0 = A.reduce((s, q) => s + q.risk, 0), r1 = r0 - L.filter((x) => x.sel).reduce((s, x) => s + x.b.r0 - x.b.r1, 0); CB = { L, sum, r0, r1 }; return CB; }
  // 10 жилийн хувилбар: засваргүй (RTF), хугацаат (TBM, 6 жил тутам), CBM (жил бүр төсөв)
  function whatif() {
    const run = (mode) => { const S = A.map((q) => q.R.slice()), ages = F8.map((a) => a.age), ser = [[0, +A.reduce((s, q) => s + q.risk, 0).toFixed(0)]]; let tot = 0, cost = 0;
      for (let y = 1; y <= 10; y++) { let cy = 0;
        S.forEach((R, i) => { ages[i]++; R[0] = Math.max(0, R[0] - (R[0] <= 2 ? 0.35 : 0.1)); R[1] = Math.max(0, R[1] - 0.25); R[2] = Math.max(0, R[2] - (0.15 + 0.1 * (4 - R[4]) / 4)); R[3] = Math.min(R[3], ages[i] <= 15 ? 4 : ages[i] <= 25 ? 3 : ages[i] <= 35 ? 2 : ages[i] <= 45 ? 1 : 0); R[5] = Math.max(0, R[5] - 0.5);
          if (mode === "tbm" && (y + i) % 6 === 0) { ACT[0].f(R); ACT[1].f(R); cy += ACT[0].c(F8[i]) + ACT[1].c(F8[i]); } });
        if (mode === "cbm") { const L = S.map((R, i) => ({ i, b: bestAct(F8[i], R) })).filter((x) => x.b).sort((a, b) => b.b.q - a.b.q); for (const x of L) if (cy + x.b.c <= +P.bud) { cy += x.b.c; S[x.i] = x.b.R; if (x.b.ac.k === "rep") ages[x.i] = 0; } }
        const rk = S.reduce((s, R, i) => s + pofOf(hiOf(R)) / 100 * cofOf(F8[i]), 0); tot += rk; cost += cy; ser.push([y, +rk.toFixed(0)]); }
      return { ser, tot, cost, sum: tot + cost }; };
    WI = { rtf: run("rtf"), tbm: run("tbm"), cbm: run("cbm") }; return WI;
  }
  // IEEE 738: q_c (албадмал/байгалийн), q_r, q_s; R(T); даац ба утасны температур (хоёртын хайлт)
  const Rt = (T) => R25 + (R75 - R25) / 50 * (T - 25);
  function qnet(Tc, Ta, Vw, ang, Qs) { const Tf = (Tc + Ta) / 2, mu = 1.458e-6 * (Tf + 273) ** 1.5 / (Tf + 383.4), rho = (1.293 - 1.525e-4 * HE + 6.379e-9 * HE * HE) / (1 + 0.00367 * Tf), kf = 2.424e-2 + 7.477e-5 * Tf - 4.407e-9 * Tf * Tf, dT = Math.max(0, Tc - Ta);
    const Re = D0 * rho * Vw / mu, ph = ang * D2R, Ka = 1.194 - Math.cos(ph) + 0.194 * Math.cos(2 * ph) + 0.368 * Math.sin(2 * ph), qc = Math.max(Ka * (1.01 + 1.35 * Re ** 0.52) * kf * dT, Ka * 0.754 * Re ** 0.6 * kf * dT, 3.645 * Math.sqrt(rho) * D0 ** 0.75 * dT ** 1.25);
    const qr = 17.8 * D0 * EPS * (((Tc + 273) / 100) ** 4 - ((Ta + 273) / 100) ** 4), qs = ABS * Qs * D0; return { qc, qr, qs, n: qc + qr - qs }; }
  const amp = (Tm, Ta, Vw, ang, Qs) => Math.sqrt(Math.max(0, qnet(Tm, Ta, Vw, ang, Qs).n) / Rt(Tm));
  function tcond(I, Ta, Vw, ang, Qs) { let lo = Ta - 5, hi = 300; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; qnet(m, Ta, Vw, ang, Qs).n - I * I * Rt(m) > 0 ? (hi = m) : (lo = m); } return (lo + hi) / 2; }
  const sag = (Tc) => Math.sqrt(S0 * S0 + 3 * SPAN * SPAN * ALC * Math.max(-40, Tc - 15) / 8);
  function line() {
    const s = P.season, K = +P.K, Vw0 = +P.Vw, ang = +P.wa, Qm = +P.Qs, Tm = +P.Tlim, r = rng(seed ^ 0x9e37), Tcl = 15 + (Math.max(S0, HAT - CLR) ** 2 - S0 * S0) * 8 / (3 * SPAN * SPAN * ALC), st = amp(Math.min(Tm, Tcl), 35, 0.6, 90, 1000);
    const I = new Float32Array(NM), Am = new Float32Array(NM), Tc = new Float32Array(NM), Sg = new Float32Array(NM), Kk = new Float32Array(NM); let imax = 0, amin = 1e9, tmax = -99, smax = 0, over = 0, gain = 0, w = Vw0;
    for (let m = 0; m < NM; m++) { const h = m / 60, ta = tr(h, s), qs = Qm * sunF(h, s); if (m % 10 === 0) w = Math.max(0.3, Vw0 * (1 + 0.35 * r.g())); Kk[m] = K * ld(h, s); const i = (2 * SN * Kk[m] + TR * (0.7 + 0.3 * ld(h, s))) * 1e6 / (SQ3 * UL * 1e3);
      I[m] = i; Am[m] = amp(Math.min(Tm, Tcl), ta, w, ang, qs); Tc[m] = m % 5 === 0 ? tcond(i, ta, w, ang, qs) : Tc[m - 1]; Sg[m] = sag(Tc[m]);
      imax = Math.max(imax, i); amin = Math.min(amin, Am[m]); tmax = Math.max(tmax, Tc[m]); smax = Math.max(smax, Sg[m]); if (i > Am[m]) over++; gain += Am[m] / st / NM; }
    return { I, A: Am, Tc, Sg, Kk, st, imax, amin, tmax, smax, over, gain, Tcl };
  }
  function holo() {
    const s = clamp(+P.as | 0, 0, 7); A.forEach((q, i) => { const c = X.col(q.cat[2]), [x, z] = HPOS[i]; mini.setColorAt(i, c); hib.setColorAt(i, c); put(hib, i, x + 0.21, 0.47, z, 1, 0.05 + q.hi / 100 * 0.5, 1); });
    mini.instanceColor.needsUpdate = hib.instanceColor.needsUpdate = true; hib.instanceMatrix.needsUpdate = true; ring.position.set(HPOS[s][0] - 0.05, 0.48, HPOS[s][1]);
    mk.forEach((m, i) => m.material.color.copy(X.col(A[i].cat[2]))); setL(lbT, `T1 HI ${nf(A[0].hi, 0)} · ${A[0].cat[1]} · PoF ${nf(A[0].pof, 2)} %/жил`);
  }
  function vis(m) {
    m = clamp(m | 0, 0, NM - 1); const k = Lr.Kk[m]; for (let i = 0; i < NB; i++) cw.setColorAt(i, wcp(clamp(k * (0.8 + 0.4 * ((i * 7) % 5) / 4), 0, 1))); cw.instanceColor.needsUpdate = true;
    ln.begin(); const sv = Lr.Sg[m] * 0.155, col = tcl(clamp((Lr.Tc[m] - 20) / 60, 0, 1));
    for (let a = 0; a < 3; a++) { const ar = ARMS[a], zz = -1.3 - ar[0]; let prev = [-8.0, ar[1] - 0.3, zz]; for (const x of TWX) { const p = [x, ar[1], zz]; ln.curve(sagPts(prev, p, x === TWX[0] ? 0.05 : sv, 10), col); prev = p; } ln.curve(sagPts(prev, [-2.4, 1.2, -1.0 + (a - 1) * 0.3], 0.2, 6), col); }
    for (let i = 0; i < 4; i++) ln.seg([2.0 + i * 0.5, 0.6, -0.7], [4.4 + (i % 2) * 0.3, 0.3, 0.2 + i * 0.6], tcl(clamp(k - 0.3, 0, 1))); ln.end();
    setL(lbL, `I ${nf(Lr.I[m], 0)} A / DLR ${nf(Lr.A[m], 0)} A · ${nf(Lr.Tc[m], 1)} °C · унжилт ${nf(Lr.Sg[m], 2)} м`);
  }
  function scr(m) {
    m = clamp(m | 0, 0, NM - 1); wl.scr.set((c, Wd, H) => {
      const hh = `${String(m / 60 | 0).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`, sel = clamp(+P.as | 0, 0, 7);
      txt(c, `ДИЖИТАЛ ИХЭР · ${hh} · ${SEA[P.season]} · флот 8 трансформатор · жин: ${(WS[P.ws] || WS.std)[0]}`, 20, 24, { f: F(20, 800), c: "#93c5fd", mw: Wd - 40 });
      const cx0 = [20, 232, 292, 362, 492, 552, 680, 770]; ["Хөрөнгө", "Нас", "DGAF", "2-FAL / DP", "HI", "Ангилал", "PoF %/ж", "Эрсдэл"].forEach((h, k) => txt(c, h, cx0[k], 60, { f: F(16, 800), c: "#93c5fd" }));
      F8.forEach((a, i) => { const q = A[i], y = 92 + i * 31; if (i === sel) { c.fillStyle = "rgba(250,204,21,0.15)"; c.fillRect(14, y - 14, 850, 28); }
        txt(c, a.n, cx0[0], y, { f: F(16, 700), c: "#e2e8f0", mw: 205 }); txt(c, String(a.age), cx0[1], y, { f: F(16, 700), c: "#cbd5e1" }); txt(c, nf(q.dgaf, 2), cx0[2], y, { f: F(16, 700), c: q.R[0] <= 1 ? "#fca5a5" : "#cbd5e1" });
        txt(c, `${nf(a.fal, 2)} / ${nf(q.dp, 0)}`, cx0[3], y, { f: F(16, 700), c: q.dp < 300 ? "#fca5a5" : "#cbd5e1", mw: 122 }); txt(c, nf(q.hi, 0), cx0[4], y, { f: F(17, 800), c: q.cat[2] });
        txt(c, q.cat[1], cx0[5], y, { f: F(16, 800), c: q.cat[2], mw: 120 }); txt(c, nf(q.pof, 2), cx0[6], y, { f: F(16, 700), c: "#e2e8f0" }); txt(c, grp(q.risk), cx0[7], y, { f: F(16, 800), c: "#fde68a", mw: 90 }); });
      txt(c, "110 кВ шугам — IEEE 738", 890, 60, { f: F(18, 800), c: "#fde68a" });
      kv(c, [["Гүйдэл I", `${nf(Lr.I[m], 0)} A`], ["Динамик даац (DLR)", `${nf(Lr.A[m], 0)} A`, Lr.I[m] > Lr.A[m] ? "#fca5a5" : "#86efac"], ["Статик даац", `${nf(Lr.st, 0)} A`], ["Утасны темп. T_c", `${nf(Lr.Tc[m], 1)} °C`, Lr.Tc[m] > +P.Tlim ? "#fca5a5" : null], ["Унжилт / газрын зай", `${nf(Lr.Sg[m], 2)} / ${nf(HAT - Lr.Sg[m], 2)} м`, HAT - Lr.Sg[m] < CLR ? "#fca5a5" : null], ["Дундаж DLR / статик", `× ${nf(Lr.gain, 2)}`], ["Зайгаар хязгаарлах T", `${nf(Lr.Tcl, 0)} °C`]], 890, 94, 370, 34, 16);
      const tot = A.reduce((s, q) => s + q.risk, 0); txt(c, CB ? `CBM (төсөв ${grp(+P.bud)} сая ₮): ${CB.L.filter((x) => x.sel).length} ажил, ${grp(CB.sum)} сая ₮ → флотын эрсдэл ${grp(CB.r0)} → ${grp(CB.r1)} сая ₮/жил` : `Флотын нийт эрсдэл ${grp(tot)} сая ₮/жил · хүлээгдэх гэмтэл ${nf(A.reduce((s, q) => s + q.pof / 100, 0), 2)} /жил`, 20, H - 26, { f: F(17, 700), c: "#86efac", mw: 850 });
    });
  }
  function chart() {
    X.bars(null); const s = clamp(+P.as | 0, 0, 7);
    if (view === "dlr") { const a = [], b = [], t = []; for (let m = 0; m < NM; m += 5) { const h = +(m / 60).toFixed(2); a.push([h, +Lr.A[m].toFixed(0)]); b.push([h, +Lr.I[m].toFixed(0)]); t.push([h, +(Lr.Tc[m] * 10).toFixed(0)]); }
      X.chartCfg({ x: "Цаг", y: "А  (T_c × 10, °C)", type: "line", series: [{ n: "DLR даац", c: "#16a34a" }, { n: "Гүйдэл", c: "#0284c7" }, { n: "T_c × 10", c: "#f59e0b" }], lines: [{ y: +Lr.st.toFixed(0), n: "Статик даац", c: "#dc2626" }], xr: [0, 24], yr: null, logy: false }); X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, t); }
    else if (view === "fac") { X.chartCfg({ x: "Хүчин зүйл", y: "Үнэлгээ (0 — маш муу, 4 — сайн)", type: "line", series: [{ n: F8[s].n }], lines: [], xr: null, yr: [0, 4], logy: false });
      X.bars(A[s].R.map((r, k) => [`${FN[k]} (K ${wts()[k]})`, r, ["#dc2626", "#ea580c", "#ca8a04", "#65a30d", "#16a34a"][r]])); }
    else if (view === "risk") { X.chartCfg({ x: "Гэмтлийн үр дагавар CoF, сая ₮", y: "PoF, %/жил", type: "scatter", series: [{ n: "Флот (8)", c: "#7c3aed" }, { n: "Сонгосон", c: "#dc2626" }], lines: [{ y: 2, n: "PoF 2 %", c: "#f59e0b" }], xr: null, yr: null, logy: false });
      X.plotSet(0, A.map((q) => [+q.cof.toFixed(0), +q.pof.toFixed(3)])); X.plotSet(1, [[+A[s].cof.toFixed(0), +A[s].pof.toFixed(3)]]); }
    else if (view === "cbm" && CB) { X.chartCfg({ x: "Хөрөнгө", y: "Эрсдэл, сая ₮/жил", type: "line", series: [{ n: "CBM" }], lines: [], xr: null, yr: null, logy: false });
      X.bars(F8.flatMap((a, i) => { const x = CB.L.find((q) => q.i === i && q.sel); return [[`${a.n.split(" · ")[0]} одоо`, +A[i].risk.toFixed(1), "#94a3b8"], [`${a.n.split(" · ")[0]} CBM`, +(x ? x.b.r1 : A[i].risk).toFixed(1), x ? "#16a34a" : "#cbd5e1"]]; })); }
    else if (view === "wi" && WI) { X.chartCfg({ x: "Жил", y: "Флотын эрсдэл, сая ₮/жил", type: "line", series: [{ n: "Засваргүй (RTF)", c: "#dc2626" }, { n: "Хугацаат (TBM, 6 жил)", c: "#f59e0b" }, { n: `CBM (${grp(+P.bud)} сая ₮/жил)`, c: "#16a34a" }], lines: [], xr: [0, 10], yr: null, logy: false });
      X.plotSet(0, WI.rtf.ser); X.plotSet(1, WI.tbm.ser); X.plotSet(2, WI.cbm.ser); }
    else { X.chartCfg({ x: "Хөрөнгө", y: "HI (0–100)", type: "line", series: [{ n: "HI" }], lines: [{ y: 70, n: "Сайн", c: "#65a30d" }, { y: 50, n: "Дунд", c: "#ca8a04" }, { y: 30, n: "Муу", c: "#ea580c" }], xr: null, yr: [0, 100], logy: false });
      X.bars(A.map((q, i) => [F8[i].n, +q.hi.toFixed(1), q.cat[2]])); }
  }
  const curM = () => (an >= 0 ? Math.min(NM - 1, an * NM | 0) : clamp(Math.round(+P.tm * 60), 0, NM - 1));
  function refresh(re = true) { if (re) { assess(); Lr = line(); if (CB) cbm(); if (WI) whatif(); } holo(); const m = curM(); lm = m; vis(m); scr(m); chart(); }
  const lineRow = (n) => X.row([n, `${SEA[P.season]}, салхи ${+P.Vw} м/с, ${+P.wa}°`, "—", "—", "—", "—", `I max ${nf(Lr.imax, 0)} A, DLR min ${nf(Lr.amin, 0)} A, T_c max ${nf(Lr.tmax, 1)} °C, унжилт ${nf(Lr.smax, 2)} м`]);

  return {
    title: "Эд хөрөнгийн дижитал ихэр: трансформаторын эрүүл мэндийн индекс (HI), нөхцөлд суурилсан засвар, шугамын динамик даац (IEEE 738), what-if",
    goal: "Дэд станц–шугам–трансформатор–хэрэглэгчийг нэгтгэсэн <b>дижитал ихрээр</b> 8 трансформаторын флотын <b>эрүүл мэндийн индексийг (HI)</b> DGA, тосны чанар, фуран (2-FAL → DP), нас, ачааллын ба засварын түүхээс жинлэж тооцох; <b>PoF × CoF</b> эрсдэлээр <b>нөхцөлд суурилсан засварын (CBM)</b> эрэмбийг төсвийн хүрээнд гаргах; засваргүй, хугацаат, CBM стратегийг 10 жилийн <b>what-if</b>-ээр харьцуулах; 110 кВ шугамын <b>IEEE 738</b> динамик даац, утасны температур ба унжилтыг 24 цагаар үнэлэх.",
    kit: ["Флот: 2 × 40, 2 × 25, 63, 16, 10, 6.3 МВА трансформатор (110/10–35 кВ)", "Онлайн DGA монитор, тосны лабораторийн шинжилгээ (чийг, BDV, хүчил, 2-FAL)", "SCADA ачааллын түүх, засварын ажлын захиалгын (CMMS) бүртгэл", "110 кВ шугам AC-240/32, цаг уурын станц — IEEE 738"],
    theory: "<p><b>Эрүүл мэндийн индекс:</b> HI = Σ K<sub>j</sub>·HIF<sub>j</sub> / Σ 4K<sub>j</sub> × 100, HIF<sub>j</sub> ∈ {0…4} (4 — сайн). DGA хүчин зүйл DGAF = ΣS<sub>i</sub>W<sub>i</sub>/ΣW<sub>i</sub> — хий бүрийг босгоор 1–6 оноо (H₂ 2, CH₄ 3, C₂H₆ 3, C₂H₄ 3, C₂H₂ 5, CO 1, CO₂ 1 жин); тосны OQF — чийг, BDV, хүчил; фуран: DP ≈ (1.51 − log₁₀ 2-FAL)/0.0035 (Chendong), DP &lt; 200 — цаасны насжилтын төгсгөл. Ангилал: ≥ 85 маш сайн, 70–85 сайн, 50–70 дунд, 30–50 муу, &lt; 30 маш муу (Jahromi ба бусад, CIGRE TB 761 маягийн).</p>" +
      "<p><b>Эрсдэл:</b> R = PoF·CoF; PoF = 0.25·e<sup>0.045(100 − HI)</sup> %/жил (сургалтын калибровк), CoF = солих өртөг + ENS·VoLL (" + VOLL + " сая ₮/МВт·ц) + байгаль орчин; N−1 нөөцгүй хөрөнгийн ENS их. <b>CBM:</b> арга хэмжээ бүрийн ашиг = ΔR·5 жил / өртөг &gt; 1 бол төсвийн хүрээнд эрэмбээр сонгоно (ISO 55000-ын эрсдэлд суурилсан шийдвэр).</p>" +
      "<p><b>IEEE 738:</b> q<sub>c</sub> + q<sub>r</sub> = q<sub>s</sub> + I²R(T<sub>c</sub>); албадмал конвекц q<sub>c</sub> = K<sub>angle</sub>[1.01 + 1.35N<sub>Re</sub><sup>0.52</sup>]k<sub>f</sub>ΔT, байгалийн 3.645ρ<sup>0.5</sup>D<sup>0.75</sup>ΔT<sup>1.25</sup>, цацраг q<sub>r</sub> = 17.8Dε[(T<sub>c</sub>+273)⁴ − (T<sub>a</sub>+273)⁴]/100⁴, нар q<sub>s</sub> = αQD; агаарын нягт 1350 м өндөрт. <b>Унжилт:</b> S(T) ≈ √(S₀² + 3L²α(T − T₀)/8) (уян суналтгүй дээд үнэлгээ), газрын зай ≥ 7 м.</p>",
    safety: "HI нь шийдвэрийн дэмжлэг — «муу» ангилалтай трансформаторыг ашиглалтаас гаргахаас өмнө давтан сорьц, цахилгаан туршилтаар баталгаажуулна. Тосны сорьцыг хүчдэлгүй үед эсвэл зориулалтын хавхлагаар, хамгаалах хэрэгсэлтэй авна. DLR-ийг шугамын унжилт, газрын зайг бодит хэмжилтээр баталгаажуулсны дараа ашиглана; ихрийн таамаг хамгаалалтын тохиргоог орлохгүй.",
    steps: ["Флотын 8 трансформаторын DGA, тос, фуран, нас, ачаалал, засварын түүхээс HI-г тооцож ангилал тогтоо", "Жингийн хувилбарыг сольж (стандарт / оношилгоо / нас) эрэмбийн өөрчлөлтийг ажигла", "PoF × CoF эрсдэлээр нөхцөлд суурилсан засварын (CBM) эрэмбийг төсвийн хүрээнд гарга", "What-if: засваргүй, хугацаат (TBM), CBM стратегийн 10 жилийн эрсдэл ба зардлыг харьцуул", "Шугамын DLR-ийг статик даацтай харьцуулж салхи, нарны нөлөөг ажигла", "24 цагаар утасны температур → унжилт → газрын зайг шалга"],
    params: [
      { k: "as", n: "Хөрөнгө (флот)", opts: FL.map((f, i) => [String(i), f[0]]), v: "0" },
      { k: "ws", n: "HI-ийн жин", opts: Object.entries(WS).map(([k, v]) => [k, v[0]]), v: "std" },
      { k: "bud", n: "Засварын жилийн төсөв", u: "сая ₮", min: 0, max: 3000, step: 50, v: 600 },
      { k: "season", n: "Улирал", opts: Object.entries(SEA), v: "w" },
      { k: "K", n: "T1/T2 оргил ачаалал", u: "p.u.", min: 0.3, max: 1.2, step: 0.05, v: 0.7 },
      { k: "Vw", n: "Салхины хурд", u: "м/с", min: 0, max: 10, step: 0.1, v: 1.5 },
      { k: "wa", n: "Салхи–утасны өнцөг", u: "°", min: 0, max: 90, step: 5, v: 45 },
      { k: "Qs", n: "Нарны цацраг (оргил)", u: "Вт/м²", min: 0, max: 1100, step: 50, v: 600 },
      { k: "Tlim", n: "Утасны зөвшөөрөгдөх темп.", u: "°C", min: 60, max: 100, step: 5, v: 70 },
      { k: "tm", n: "Харах цаг", u: "ц", min: 0, max: 23.75, step: 0.25, v: 19.5 },
      { k: "cv", n: "График", opts: [["hi", "Флотын HI"], ["fac", "Сонгосон хөрөнгийн хүчин зүйл"], ["risk", "Эрсдэлийн матриц (PoF × CoF)"], ["cbm", "CBM: эрсдэл өмнө/дараа"], ["wi", "What-if 10 жил"], ["dlr", "Шугамын DLR"]], v: "hi" },
    ],
    actions: [{ k: "hi", n: "HI тооцох", pri: true, icon: "check" }, { k: "cbm", n: "CBM эрэмбэ", icon: "board" }, { k: "wi", n: "What-if 10 жил", icon: "timer" }, { k: "dlr", n: "Шугамын DLR", icon: "zap" }, { k: "run", n: "24 цаг ажиллуулах", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "seed", n: "Шинэ флотын өгөгдөл", icon: "shuffle" }],
    chart: { x: "Хөрөнгө", y: "HI", type: "line", series: [{ n: "HI" }] },
    cols: ["Туршилт", "Хөрөнгө / нөхцөл", "HI", "Ангилал", "PoF, %/жил", "Эрсдэл, сая ₮/жил", "Арга хэмжээ / дүгнэлт"],
    view: { pos: [-0.6, 7.6, 11.4], target: [-0.6, 1.0, -0.4] },
    reset() { seed = newSeed(); F8 = fleet(); an = -1; view = "hi"; X.setParam("cv", view); CB = null; WI = null; hiDone = false; fl.set([]); X.act("run", { disabled: false }); refresh(); X.result(null); },
    onParam(k) {
      if (k === "tm") { if (an < 0) refresh(false); return; }
      if (k === "cv") { view = lkey(P.cv, ["hi", "fac", "risk", "cbm", "wi", "dlr"], "hi"); if (view === "cbm" && !CB) cbm(); if (view === "wi" && !WI) whatif(); refresh(false); return; }
      if (k === "as") { if (view === "dlr" || view === "wi" || view === "cbm") { view = "fac"; X.setParam("cv", view); } refresh(false); return; }
      if (k === "ws") { assess(); if (CB) cbm(); if (WI) whatif(); if (view === "dlr") { view = "hi"; X.setParam("cv", view); } if (hiDone) X.step(1); refresh(false); return; }
      if (k === "bud") { if (CB) cbm(); if (WI) whatif(); refresh(false); return; }
      if (["Vw", "wa", "Qs", "Tlim", "season"].includes(k)) { view = "dlr"; X.setParam("cv", view); } refresh(); },
    onAction(k) {
      if (k === "hi") { view = "hi"; X.setParam("cv", view); hiDone = true; refresh(false); X.step(0); A.forEach((q, i) => X.row(["HI", F8[i].n, +nf(q.hi, 1), q.cat[1], +nf(q.pof, 2), +nf(q.risk, 1), `HIF ${q.R.join("/")} · DGAF ${nf(q.dgaf, 2)} · DP ≈ ${nf(q.dp, 0)}`]));
        const w = A.reduce((a, q, i) => (q.hi < A[a].hi ? i : a), 0), rk = A.reduce((a, q, i) => (q.risk > A[a].risk ? i : a), 0), tot = A.reduce((s, q) => s + q.risk, 0);
        X.result(`<b>Эрүүл мэндийн индекс (${(WS[P.ws] || WS.std)[0]}):</b> хамгийн бага HI — <b>${F8[w].n}</b> (${nf(A[w].hi, 0)}, ${A[w].cat[1]}; HIF ${A[w].R.join("/")}), хамгийн их эрсдэл — <b>${F8[rk].n}</b> (${grp(A[rk].risk)} сая ₮/жил${F8[rk].red ? "" : ", N−1 нөөцгүй тул CoF их"}). Флотын нийт эрсдэл ${grp(tot)} сая ₮/жил, хүлээгдэх гэмтэл ${nf(A.reduce((s, q) => s + q.pof / 100, 0), 2)} /жил. ${w !== rk ? "HI-ийн дараалал ба эрсдэлийн дараалал ялгаатай: засварын эрэмбийг HI биш, эрсдэлээр (PoF × CoF) тогтооно." : ""}`); }
      else if (k === "cbm") { cbm(); view = "cbm"; X.setParam("cv", view); refresh(false); X.step(2); const sel = CB.L.filter((x) => x.sel);
        sel.forEach((x) => X.row(["CBM", F8[x.i].n, `${nf(hiOf(A[x.i].R), 0)} → ${nf(hiOf(x.b.R), 0)}`, catOf(hiOf(x.b.R))[1], +nf(pofOf(hiOf(x.b.R)), 2), `${nf(x.b.r0, 1)} → ${nf(x.b.r1, 1)}`, `${x.b.ac.n} (${grp(x.b.c)} сая ₮, ашиг/өртөг ${nf(x.b.q, 1)})`]));
        X.result(`<b>CBM эрэмбэ (төсөв ${grp(+P.bud)} сая ₮):</b> ${sel.length ? sel.map((x) => `${F8[x.i].n} — ${x.b.ac.n} (${grp(x.b.c)} сая ₮)`).join("; ") : "төсөвт багтах арга хэмжээ алга"}. Нийт ${grp(CB.sum)} сая ₮, флотын эрсдэл ${grp(CB.r0)} → ${grp(CB.r1)} сая ₮/жил.${CB.L.some((x) => !x.sel) ? ` Төсөвт багтаагүй: ${CB.L.filter((x) => !x.sel).map((x) => F8[x.i].n.split(" · ")[0]).join(", ")}.` : ""} Хөрөнгө бүрд цэвэр ашиг (ΔR·5 жил − өртөг) хамгийн их арга хэмжээг сонгож, ашиг/өртгөөр эрэмбэлэв — N−1 нөөцгүй, CoF их хөрөнгө түрүүлнэ.`); }
      else if (k === "wi") { whatif(); view = "wi"; X.setParam("cv", view); refresh(false); X.step(3); const L = [["Засваргүй (RTF)", WI.rtf], ["Хугацаат (TBM)", WI.tbm], [`CBM (${grp(+P.bud)} сая ₮/жил)`, WI.cbm]], b = L.reduce((a, x) => (x[1].sum < a[1].sum ? x : a), L[0]);
        L.forEach(([n, z]) => X.row(["What-if 10 жил", n, "—", "—", "—", grp(z.tot), `зардал ${grp(z.cost)} + эрсдэл ${grp(z.tot)} = ${grp(z.sum)} сая ₮`]));
        X.result(`<b>What-if (10 жил):</b> ${L.map(([n, z]) => `${n} — эрсдэл ${grp(z.tot)} + засвар ${grp(z.cost)} = <b>${grp(z.sum)}</b> сая ₮`).join("; ")}. Хамгийн бага нийт зардал: <b>${b[0]}</b>. Хугацаат засвар эрүүл хөрөнгөд ч мөнгө зарцуулдаг; CBM нь ихрийн HI ба эрсдэлд тулгуурлан мөнгийг хамгийн их эрсдэлтэй хөрөнгөд төвлөрүүлнэ.`); }
      else if (k === "dlr") { view = "dlr"; X.setParam("cv", view); refresh(false); X.step(4); lineRow("DLR");
        X.result(`<b>IEEE 738 (${SEA[P.season]}, салхи ${+P.Vw} м/с, ${+P.wa}°):</b> статик даац ${nf(Lr.st, 0)} A, динамик даац өдрийн хамгийн бага ${nf(Lr.amin, 0)} A (дунджаар статикийн × ${nf(Lr.gain, 2)}); хамгийн их гүйдэл ${nf(Lr.imax, 0)} A, утасны темп. ${nf(Lr.tmax, 1)} °C, унжилт ${nf(Lr.smax, 2)} м → газрын зай ${nf(HAT - Lr.smax, 2)} м (≥ ${CLR} м). ${Lr.Tcl < +P.Tlim ? `Газрын зай ${nf(Lr.Tcl, 0)} °C-д хязгаарт хүрэх тул даацыг дулааны бус <b>унжилтын</b> хязгаар тодорхойлно. ` : ""}${Lr.over ? `${Lr.over} мин гүйдэл DLR-ээс давсан!` : "Гүйдэл DLR-ээс доогуур."}`); }
      else if (k === "run") { if (an >= 0) return; an = 0; X.act("run", { disabled: true }); fl.set([{ p: [[-8.0, 1.5, -1.3], [-2.4, 1.2, -1.0], [-1.6, 1.0, -1.0], [2.0, 0.6, -0.7], [5.6, 0.4, 1.0]], w: 1, v: 3, c: cP }]); }
      else if (k === "rec") { const s = clamp(+P.as | 0, 0, 7), q = A[s]; X.row(["Бүртгэл", F8[s].n, +nf(q.hi, 1), q.cat[1], +nf(q.pof, 2), +nf(q.risk, 1), `HIF ${q.R.join("/")} · CoF ${grp(q.cof)} сая ₮`]); }
      else if (k === "seed") { seed = newSeed(); F8 = fleet(); refresh(); X.note("Шинэ флотын өгөгдөл: DGA, тосны шинжилгээ, ачаалал, засварын түүх шинэчлэгдэв"); }
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); fl.tick(dt); cups.rotation.y += dt * (+P.Vw) * 1.6; vane.rotation.y = -(+P.wa) * D2R;
      if (an >= 0) { an += dt / 14; const a10 = gt(dt), a4 = g4(dt), m = curM(); if (a10 && m !== lm) { lm = m; vis(m); } if (a4) scr(m);
        if (an >= 1) { an = -1; X.act("run", { disabled: false }); fl.set([]); refresh(false); X.step(5); lineRow("24 цаг");
          X.result(`<b>24 цаг (${SEA[P.season]}, T1/T2 оргил ${nf(+P.K, 2)} p.u.):</b> шугам I max ${nf(Lr.imax, 0)} A, DLR min ${nf(Lr.amin, 0)} A, T_c max ${nf(Lr.tmax, 1)} °C, унжилт ${nf(Lr.smax, 2)} м (газрын зай ${nf(HAT - Lr.smax, 2)} м). ${Lr.over ? `${Lr.over} минутад гүйдэл динамик даацаас давсан — ачааллыг шилжүүл.` : "Гүйдэл бүх хугацаанд DLR-ээс доогуур."}`); } } },
    read() { if (!A) return []; const s = clamp(+P.as | 0, 0, 7), m = curM(); return [["HI", nf(A[s].hi, 1)], ["Ангилал", A[s].cat[1]], ["PoF", nf(A[s].pof, 2), "%/жил"], ["Эрсдэл", grp(A[s].risk), "сая ₮/жил"], ["I / DLR", `${nf(Lr.I[m], 0)} / ${nf(Lr.A[m], 0)}`, "A"], ["Унжилт", nf(Lr.Sg[m], 2), "м"]]; },
    busy: () => an >= 0,
    snap: () => ({ seed, cb: !!CB, wi: !!WI, view }),
    load(s) { if (!s || an >= 0) return; const ns = lseed(s.seed, seed), ch = ns !== seed || !F8; let d = ch; seed = ns; if (ch) { F8 = fleet(); assess(); Lr = line(); }
      if (s.cb && (ch || !CB)) { cbm(); d = true; } else if (!s.cb && CB) { CB = null; d = true; } if (s.wi && (ch || !WI)) { whatif(); d = true; } else if (!s.wi && WI) { WI = null; d = true; }
      const v = lkey(s.view, ["hi", "fac", "risk", "cbm", "wi", "dlr"], view); if (v !== view) { view = v; d = true; } if ((view === "cbm" && !CB) || (view === "wi" && !WI)) view = "hi"; if (d) refresh(false); },
    dispose() { ptr.off(); },
  };
};


L.sim("sgie", (X, mode, sub) => (M[mode] || M.circ)(X, sub));
})();
