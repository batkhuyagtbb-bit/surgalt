/* surgalt.mn — лабораторийн хөдөлгүүр «idsn»: үйлдвэрлэлийн дизайн (ангилал «inddesign»), 10 горим.
   surface — NURBS гадаргуу (3-р зэргийн Безье × B-сплайн, рационал жин): G0/G1/G2 холбоосыг нэгэн төрлийн координатын β₁, β₂ нөхцлөөр,
             зебра (тусгалын судал), дундаж/Гауссын муруйлт, муруйлтын сам, хил дээрх зай/нормалын өнцөг/Δκ хэмжилт (Class-A)
   assy    — угсралт: холболтын (mate) DOF тооцоо, хэт тодорхойлолт (нүх ба ховил), AABB давхцал илрүүлэх, хүлцлийн гинж WC, RSS,
             Монте-Карло, ISO 2768-1 ерөнхий хүлцэл, хөөсний шахалтын цонх, гарц ба Cpk
   sheet   — хуудас металл: агаарын нугалалт (R ≈ c·V), DIN 6935 K-фактор, BA/BD/OSSB, хавтгай урт, нугалах дараалал, пресс хүч,
             уян буцалт K_s, туршилтын нугалалтаар K тодорхойлох, хоёр шатны гильотин үүрлэлт (nesting), ашиглалт
   ergo    — гар багажны бариул: ISO 7250-1 гарын хэмжээсийн перцентиль (хүйсийн холимог), D_opt ≈ 0.197·HL, атгах хүчний муруй,
             хуруу ороолт, бээлий, %MVC хязгаар, seed-тэй Монте-Карло хамралт
   mat     — Эшбийн график (log E–ρ, log σ–ρ), үзүүлэлтийн индекс E/ρ, E^½/ρ, E^⅓/ρ, σ/ρ…, өртөг ба CO₂ жинлэлт, хязгаарлалт,
             сорьцыг хөшүүн/бат бөхийн шаардлагаар хэмжээслэж масс, өртөг, хотойлт, SF
   am      — нэмэлт үйлдвэрлэл (ISO/ASTM 52900, 52910): FDM/SLA/SLS, чиглэлээс хамаарах унжлага, тулгуурын туяа ба эзэлхүүн, давхарга,
             хугацаа/өртөг, шатлалын Ra, Z-бат бөхийн бууралт, чиглэлийн оновчлол
   fea     — 3D H8 эзлэхүүн элементийн FEM (Гауссын 2×2×2, Якобийн PCG, tick-д хуваасан): кронштейн, бэхэлгээ, ачааллын тохиолдол,
             фон Мизесийн өнгөт талбар, хэв гажилт, SF, ESO-оор хөнгөлөх (масс–SF муруй)
   mold    — хэвэнд шахах: Дийкстрагийн дүүргэлтийн дараалал (Hele-Shaw, хурд ∝ h²), хаалганы төрөл, нийлэх шугам, агаар хуримтлал,
             power-law даралт + хөлдсөн давхарга (U муруй), дутуу цутгалт, хавчих хүч, хөргөлтийн хугацаа, цикл
   proto   — snap-fit консол дэгээ (Bayer/BASF арга): y = K·ε·L²/h, P = b·h²·E_s·ε/(6L), угсрах/салгах хүч (μ, α, α′), прототипын
             материал (FDM/SLA/SLS) ба цутгамлын ялгаа, туршилт–сайжруулалтын давталт, хүч–шилжилтийн муруй
   lca     — ISO 14040/14044 амьдралын мөчлөг: функциональ нэгж, үе шат (түүхий эд, үйлдвэрлэл, тээвэр, ашиглалт, төгсгөл), GWP100 CO₂e,
             cut-off ба avoided burden, мэдрэмж (торнадо), seed-тэй Монте-Карло, хувилбарын харьцуулалт
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; эд ангийг мм-ээр загварчилж масштабтай бүлэгт харуулна.
   Кадр бүрд геометр, материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед ≤ 10 Гц; санамсаргүй тоо — seed-тэй mulberry32 (snap/load-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, d, a, b) => clamp(fin(+v, d), a, b);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const grp = (v) => Number.isFinite(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const has = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна; f.g() — стандарт хэвийн
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
// хэвийн тархалтын функц Φ (A&S 7.1.26), урвуу Φ⁻¹ (Acklam)
function Phi(z) { const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2), p = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t, e = 1 - p * Math.exp(-z * z / 2); return z >= 0 ? 0.5 * (1 + e) : 0.5 * (1 - e); }
function zInv(p) {
  p = clamp(p, 1e-9, 1 - 1e-9);
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155211781];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const tail = (q) => (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  if (p < 0.02425) return tail(Math.sqrt(-2 * Math.log(p)));
  if (p > 1 - 0.02425) return -tail(Math.sqrt(-2 * Math.log(1 - p)));
  const q = p - 0.5, r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// хистограм: утгуудыг n хайрцагт хувааж [[x_төв, %], …]
function hist(vals, n, lo, hi) { const h = new Float64Array(n), w = (hi - lo) / n || 1; for (const v of vals) { const k = Math.floor((v - lo) / w); if (k >= 0 && k < n) h[k]++; } const N = vals.length || 1; return Array.from(h, (c, k) => [+(lo + (k + 0.5) * w).toPrecision(5), +(100 * c / N).toFixed(2)]); }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.mw) { while (c.measureText(s).width > o.mw && s.length > 4) s = s.slice(0, -2) + "…"; } c.fillStyle = o.c || "#e2e8f0"; c.fillText(s, x, y); }
function bar(c, x, y, w, h, v, col, bg = "#1e293b") { c.fillStyle = bg; rr(c, x, y, w, h, h / 2); c.fill(); c.fillStyle = col; rr(c, x, y, Math.max(h, w * clamp(fin(v), 0, 1)), h, h / 2); c.fill(); }

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _v2 = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
function own(X, hex, o = {}) {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0, flatShading: !!o.flat, vertexColors: !!o.vc });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
}
// imesh — динамик InstancedMesh; put — байрлал, эргэлт (y), масштаб; putQ — эргэлтийг _q-ээс; hide — нуух
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function putQ(im, i, x, y, z, sx, sy, sz) { _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
// a→b хооронд нэгж цилиндр (өндөр 1, төвтэй) байрлуулах
function link(im, i, ax, ay, az, bx, by, bz, r) { _v2.set(bx - ax, by - ay, bz - az); const l = _v2.length() || 1e-6; _v2.multiplyScalar(1 / l); _q.setFromUnitVectors(UPV, _v2); putQ(im, i, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, r, l, r); }
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
// урьдчилан хуваарилсан буфертэй шугам (Line): set([[x,y,z],…])
function pline(X, n, hex, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const ln = new T.Line(g, new T.LineBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, toneMapped: false })); ln.frustumCulled = false; ln.renderOrder = 2; (o.parent || X.g).add(ln);
  return { ln, a, set(pts) { const m = Math.min(n, pts.length); for (let i = 0; i < m; i++) { a[i * 3] = pts[i][0]; a[i * 3 + 1] = pts[i][1]; a[i * 3 + 2] = pts[i][2]; } g.attributes.position.needsUpdate = true; g.setDrawRange(0, m); } };
}
// хэрчмийн багц (LineSegments): begin() · seg(x0,y0,z0,x1,y1,z1) · end()
function segs(X, n, hex, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 6); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const ln = new T.LineSegments(g, new T.LineBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, toneMapped: false })); ln.frustumCulled = false; ln.renderOrder = 2; (o.parent || X.g).add(ln);
  let k = 0;
  return { ln, begin() { k = 0; }, seg(x0, y0, z0, x1, y1, z1) { if (k >= n) return; const i = k * 6; a[i] = x0; a[i + 1] = y0; a[i + 2] = z0; a[i + 3] = x1; a[i + 4] = y1; a[i + 5] = z1; k++; }, end() { g.attributes.position.needsUpdate = true; g.setDrawRange(0, k * 2); } };
}
// хөлтэй дэлгэц (X.screen): {g, scr}
function stand(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 768, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.z = -0.06; g.add(leg); const ft = X.box(Math.min(1.2, w * 0.5), 0.04, 0.5, "#334155"); ft.position.z = -0.06; g.add(ft); }
  return { g, scr };
}
// өнгөний шатлал: pal(X, ["#..",…], n) → (t ∈ [0,1]) → THREE.Color (дахин ашиглагдана)
function pal(X, stops, n = 48) {
  const cs = stops.map((h) => X.col(h)), out = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1) * (cs.length - 1), k = Math.min(cs.length - 2, Math.floor(t)); out.push(cs[k].clone().lerp(cs[k + 1], t - k)); }
  return (t) => out[clamp(Math.round(fin(t) * (n - 1)), 0, n - 1)];
}
const HEAT = ["#1e3a8a", "#0ea5e9", "#22c55e", "#facc15", "#ef4444"], DIVP = ["#1d4ed8", "#60a5fa", "#f1f5f9", "#fb923c", "#b91c1c"];
const hexOf = (c) => "#" + c.clone().convertLinearToSRGB().getHexString();

const M = {};

/* ======================= surface — NURBS гадаргуу, G0/G1/G2 тасралтгүй байдал, зебра ======================= */
const ZV = "varying vec3 vN; varying vec3 vW; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }";
const ZF = "uniform float uF; uniform float uA; uniform float uP; varying vec3 vN; varying vec3 vW;\n" +
  "void main(){ vec3 n = normalize(vN); vec3 v = normalize(vW - cameraPosition); if (dot(n, v) > 0.0) n = -n; vec3 r = reflect(v, n);\n" +
  " vec3 d = vec3(cos(uA), 0.0, sin(uA)); float s = fract(uF * atan(dot(r, d), r.y + 0.35) / 3.14159 + uP);\n" +
  " float k = smoothstep(0.44, 0.5, s) * (1.0 - smoothstep(0.94, 1.0, s)); vec3 c = mix(vec3(0.04, 0.05, 0.07), vec3(0.96), k) * (0.8 + 0.2 * abs(n.y));\n" +
  " gl_FragColor = vec4(c, 1.0); }";
M.surface = (X) => {
  const P = X.p, NU = 24, NV = 36, NB = 30, NC = 40, KV = [0, 0, 0, 0, 1 / 3, 2 / 3, 1, 1, 1, 1], TG0 = 0.005, TG1 = 0.05;
  const CN = { gap: "Тасархай", g0: "G0 — байрлал", g1: "G1 — шүргэгч", g2: "G2 — муруйлт" }, LV = ["G0 биш (тасархай)", "G0", "G1", "G2 (Class-A)"];
  const net = () => ({ P: new Float64Array(72), W: new Float64Array(24).fill(1) });
  const A = net(), B = net(), BI = net();
  const BU = new Float64Array(4), BV = new Float64Array(6), NL = new Float64Array(4), LE = new Float64Array(4), RI = new Float64Array(4);
  const t0 = [0, 0, 0], t1 = [0, 0, 0], t2 = [0, 0, 0], t3 = [0, 0, 0], cu = [0, 0, 0], cuu = [0, 0, 0], sv = [0, 0, 0], nA = [0, 0, 0], nB = [0, 0, 0], pA = [0, 0, 0];
  const ha = [0, 0, 0, 0], hb = [0, 0, 0, 0], hc = [0, 0, 0, 0], hd = [0, 0, 0, 0], E9 = Array.from({ length: 9 }, () => [0, 0, 0]);
  const Dv = { S: [0, 0, 0], u: [0, 0, 0], v: [0, 0, 0], uu: [0, 0, 0], vv: [0, 0, 0], uv: [0, 0, 0], n: [0, 0, 0], H: 0, K: 0, ku: 0 };
  let seed = 1, zrun = false, zph = 0, met = { gap: 0, ang: 0, dk: 0, kref: 1, lvl: 0 }, wbad = false; const seen = new Set();
  const cont = () => has(CN, P.cont) ? P.cont : "g0";

  /* ---- NURBS үнэлгээ: u — 3-р зэргийн Безье (4 эгнээ), v — 3-р зэргийн B-сплайн (6 багана, зангилаа KV) ---- */
  function basisV(t) { // The NURBS Book, A2.2
    let k = 3; if (t >= 1) k = 5; else while (k < 5 && t >= KV[k + 1]) k++;
    BV.fill(0); NL[0] = 1;
    for (let j = 1; j <= 3; j++) { LE[j] = t - KV[k + 1 - j]; RI[j] = KV[k + j] - t; let s = 0; for (let r = 0; r < j; r++) { const tm = NL[r] / (RI[r + 1] + LE[j - r]); NL[r] = s + RI[r + 1] * tm; s = LE[j - r] * tm; } NL[j] = s; }
    for (let j = 0; j <= 3; j++) BV[k - 3 + j] = NL[j];
  }
  function ev(N, u, v, o) {
    u = clamp(u, 0, 1); v = clamp(v, 0, 1); const a = 1 - u; BU[0] = a * a * a; BU[1] = 3 * u * a * a; BU[2] = 3 * u * u * a; BU[3] = u * u * u; basisV(v);
    let x = 0, y = 0, z = 0, w = 0;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const c = BU[i] * BV[j]; if (!c) continue; const k = i * 6 + j, cw = c * N.W[k]; x += N.P[k * 3] * cw; y += N.P[k * 3 + 1] * cw; z += N.P[k * 3 + 2] * cw; w += cw; }
    w = w || 1e-9; o[0] = x / w; o[1] = y / w; o[2] = z / w; return o;
  }
  const cr = (a, b, o) => { o[0] = a[1] * b[2] - a[2] * b[1]; o[1] = a[2] * b[0] - a[0] * b[2]; o[2] = a[0] * b[1] - a[1] * b[0]; return o; };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; a[0] /= l; a[1] /= l; a[2] /= l; return a; };
  // төв ялгавраар S_u, S_v, S_uu, S_vv, S_uv → нормаль, H, K, u чиглэлийн хэвийн муруйлт κ_u = L/E
  function der(N, u, v) {
    const h = 1e-3, uc = clamp(u, h, 1 - h), vc = clamp(v, h, 1 - h), e = E9;
    ev(N, u, v, Dv.S); ev(N, uc, vc, e[0]); ev(N, uc + h, vc, e[1]); ev(N, uc - h, vc, e[2]); ev(N, uc, vc + h, e[3]); ev(N, uc, vc - h, e[4]);
    ev(N, uc + h, vc + h, e[5]); ev(N, uc + h, vc - h, e[6]); ev(N, uc - h, vc + h, e[7]); ev(N, uc - h, vc - h, e[8]);
    for (let k = 0; k < 3; k++) { Dv.u[k] = (e[1][k] - e[2][k]) / (2 * h); Dv.v[k] = (e[3][k] - e[4][k]) / (2 * h); Dv.uu[k] = (e[1][k] - 2 * e[0][k] + e[2][k]) / (h * h); Dv.vv[k] = (e[3][k] - 2 * e[0][k] + e[4][k]) / (h * h); Dv.uv[k] = (e[5][k] - e[6][k] - e[7][k] + e[8][k]) / (4 * h * h); }
    nrm(cr(Dv.v, Dv.u, Dv.n));
    const E = dot(Dv.u, Dv.u), Fq = dot(Dv.u, Dv.v), G = dot(Dv.v, Dv.v), Lq = dot(Dv.uu, Dv.n), Mq = dot(Dv.uv, Dv.n), Nq = dot(Dv.vv, Dv.n), dd = E * G - Fq * Fq || 1e-12;
    Dv.K = (Lq * Nq - Mq * Mq) / dd; Dv.H = (E * Nq - 2 * Fq * Mq + G * Lq) / (2 * dd); Dv.ku = Lq / (E || 1e-12);
  }
  const setP = (N, i, j, x, y, z, w) => { const k = i * 6 + j; N.P[k * 3] = x; N.P[k * 3 + 1] = y; N.P[k * 3 + 2] = z; N.W[k] = w; };
  const getH = (N, i, j, o) => { const k = i * 6 + j, w = N.W[k]; o[0] = N.P[k * 3] * w; o[1] = N.P[k * 3 + 1] * w; o[2] = N.P[k * 3 + 2] * w; o[3] = w; return o; };
  const setH = (N, i, j, h) => { if (!(h[3] > 0.05)) { wbad = true; return; } setP(N, i, j, h[0] / h[3], h[1] / h[3], h[2] / h[3], h[3]); };

  /* ---- А тор (seed), Б-гийн загварын санаа (intent), хилийн нөхцөл (нэгэн төрлийн 4D координатаар) ---- */
  function build() {
    const r = rng(seed), wv = num(P.w, 1, 0.5, 2.5), kk = -num(P.kink, 8, -25, 25) * D2R, ph = (seed % 7) * 0.9;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) {
      const x = -215 + i * 70, z = -125 + j * 50, inner = i > 0 && i < 3 && j > 0 && j < 5;
      setP(A, i, j, x, 62 - 0.0012 * (x + 70) ** 2 - 0.0017 * z * z + (inner ? (r() - 0.5) * 16 : 0) + 5 * Math.sin(j * 1.3 + ph), z, i === 1 && j > 0 && j < 5 ? wv : 1);
    }
    const drop = 26 + r() * 22, curl = 6 + r() * 10, c = Math.cos(kk), s = Math.sin(kk);
    for (let j = 0; j < 6; j++) {
      const a = (18 + j) * 3, b = (12 + j) * 3, ax = A.P[a], ay = A.P[a + 1], az = A.P[a + 2], tx = ax - A.P[b], ty = ay - A.P[b + 1], rx = tx * c - ty * s, ry = tx * s + ty * c;
      setP(BI, 0, j, ax, ay, az, 1); setP(BI, 1, j, ax + rx, ay + ry, az, 1); setP(BI, 2, j, ax + 2.05 * rx, ay + 2.05 * ry - curl, az, 1);
      setP(BI, 3, j, ax + 210, ay + 3 * ry - drop - 0.0004 * az * az, az, 1);
    }
  }
  function constrain() {
    B.P.set(BI.P); B.W.set(BI.W); wbad = false;
    const c = cont(), be = num(P.beta, 1, 0.3, 3), ga = num(P.gamma, 0, -4, 4), gp = num(P.gap, 0.6, 0, 5);
    for (let j = 0; j < 6; j++) {
      getH(A, 3, j, ha); getH(A, 2, j, hb); getH(A, 1, j, hc);
      if (c === "gap") { const k = (18 + j) * 3; setP(B, 0, j, A.P[k] + gp * 0.6, A.P[k + 1] - gp * 0.8, A.P[k + 2], 1); } else setH(B, 0, j, ha);
      if (c === "g1" || c === "g2") { for (let q = 0; q < 4; q++) hd[q] = ha[q] + be * (ha[q] - hb[q]); setH(B, 1, j, hd); }
      if (c === "g2") { for (let q = 0; q < 4; q++) hd[q] = ha[q] + (2 * be + ga / 2) * (ha[q] - hb[q]) + be * be * (ha[q] - 2 * hb[q] + hc[q]); setH(B, 2, j, hd); }
    }
  }

  /* ---- 3D: дизайны тойм ширээ, гэрлийн хонгил, хоёр гадаргуу ---- */
  X.add(X.rbox(6.2, 0.32, 3.9, 0.1, "#1e293b", { r: 0.5 }), -0.1, 0, 0);
  const tun = new T.Group(); tun.position.set(0, 4.7, 0); X.g.add(tun);
  const barM = own(X, "#ffffff", { e: "#ffffff", ei: 1.3 });
  for (let i = -3; i <= 3; i++) { const b = X.box(7.5, 0.05, 0.14, barM); b.position.z = i * 0.75; tun.add(b); }
  const sg = new T.Group(); sg.scale.setScalar(0.01); sg.position.set(0, 1.05, 0); X.g.add(sg);
  const matZ = new T.ShaderMaterial({ uniforms: { uF: { value: 12 }, uA: { value: Math.PI / 2 }, uP: { value: 0 } }, vertexShader: ZV, fragmentShader: ZF, side: T.DoubleSide });
  const matC = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.05, side: T.DoubleSide });
  function grid() {
    const g = new T.BufferGeometry(), n = (NU + 1) * (NV + 1), idx = [];
    for (const k of ["position", "normal", "color"]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * 3), 3));
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setIndex(idx); return g;
  }
  const gA = grid(), gB = grid(), mA = new T.Mesh(gA, matZ), mB = new T.Mesh(gB, matZ); sg.add(mA, mB);
  X.tag(mA, "А гадаргуу — тогтмол (2 эгнээний жин w)"); X.tag(mB, "Б гадаргуу — хилийн нөхцлөөр эхний эгнээнүүд тодорхойлогдоно");
  const netA = segs(X, 38, "#60a5fa", { parent: sg }), netB = segs(X, 38, "#fb923c", { parent: sg });
  const pts = imesh(X, new T.SphereGeometry(3.4, 10, 8), new T.MeshStandardMaterial({ roughness: 0.4 }), 48, sg);
  const combA = segs(X, 2 * NC + 2, "#22d3ee", { parent: sg }), combB = segs(X, 2 * NC + 2, "#e879f9", { parent: sg }), bl = pline(X, NB + 1, "#facc15", { parent: sg });
  const cA = X.col("#3b82f6"), cW = X.col("#a855f7"), cBf = X.col("#f97316"), cBc = X.col("#22c55e"), dv = pal(X, DIVP);
  const sc = stand(X, 2.6, 1.7, 0.45, { px: 768 }); X.add(sc.g, 4.3, 0, -0.5, -0.5);
  X.label("А гадаргуу", [-1.5, 2.0, -1.35]); X.label("Б гадаргуу", [1.4, 1.75, -1.35]);

  function fill(N, geo) {
    const pa = geo.attributes.position.array, na = geo.attributes.normal.array, ca = geo.attributes.color.array, gs = P.disp === "gauss";
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
      der(N, i / NU, j / NV); const k = (i * (NV + 1) + j) * 3;
      pa[k] = Dv.S[0]; pa[k + 1] = Dv.S[1]; pa[k + 2] = Dv.S[2]; na[k] = Dv.n[0]; na[k + 1] = Dv.n[1]; na[k + 2] = Dv.n[2];
      const c = gs ? dv(0.5 + Dv.K * 1e6 / 30) : dv(0.5 - Dv.H * 1000 / 12); ca[k] = c.r; ca[k + 1] = c.g; ca[k + 2] = c.b;
    }
    for (const k of ["position", "normal", "color"]) geo.attributes[k].needsUpdate = true; geo.computeBoundingSphere();
  }
  function drawNet() {
    const on = !!P.net; netA.ln.visible = netB.ln.visible = pts.visible = on; if (!on) return;
    const c = cont(), rows = c === "g2" ? 2 : c === "g1" ? 1 : c === "g0" ? 0 : -1;
    for (const [N, S] of [[A, netA], [B, netB]]) {
      const p = N.P; S.begin();
      for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const a = (i * 6 + j) * 3, b = a + 3; S.seg(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2]); }
      for (let j = 0; j < 6; j++) for (let i = 0; i < 3; i++) { const a = (i * 6 + j) * 3, b = a + 18; S.seg(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2]); }
      S.end();
    }
    for (let n = 0; n < 48; n++) {
      const N = n < 24 ? A : B, k = n % 24, i = (k / 6) | 0, s = clamp(0.75 + 0.45 * (N.W[k] - 1), 0.5, 1.6);
      put(pts, n, N.P[k * 3], N.P[k * 3 + 1], N.P[k * 3 + 2], s, s, s);
      pts.setColorAt(n, n < 24 ? (N.W[k] !== 1 ? cW : cA) : i <= rows ? cBc : cBf);
    }
    pts.instanceMatrix.needsUpdate = true; if (pts.instanceColor) pts.instanceColor.needsUpdate = true;
  }
  // огтлол v = 0.5: муруйлтын сам (3D) ба κ(s) график
  function comb() {
    const k0 = num(P.comb, 10, 0, 40), out = [[], []]; let q2 = 0;
    for (const [N, S] of [[A, combA], [B, combB]]) {
      S.begin(); let px = 0, py = 0, pz = 0, ex0 = 0, ey0 = 0, ez0 = 0, s = 0; const o = out[q2++];
      for (let q = 0; q <= NC; q++) {
        der(N, q / NC, 0.5); const p = Dv.S, kk = Dv.ku * 1000, ex = p[0] - Dv.n[0] * kk * k0, ey = p[1] - Dv.n[1] * kk * k0, ez = p[2] - Dv.n[2] * kk * k0;
        if (q) { s += Math.hypot(p[0] - px, p[1] - py, p[2] - pz); if (k0 > 0) S.seg(ex0, ey0, ez0, ex, ey, ez); }
        if (k0 > 0 && q % 2 === 0) S.seg(p[0], p[1], p[2], ex, ey, ez);
        o.push([s, kk]); px = p[0]; py = p[1]; pz = p[2]; ex0 = ex; ey0 = ey; ez0 = ez;
      }
      S.end();
    }
    const LA = out[0][out[0].length - 1][0];
    X.plotSet(0, out[0].map(([s, k]) => [+(s - LA).toFixed(1), +k.toFixed(3)])); X.plotSet(1, out[1].map(([s, k]) => [+s.toFixed(1), +k.toFixed(3)]));
  }
  // хил дээрх хэмжилт: нэг талын ялгавар (O(h²)) — зай, нормалын өнцөг, хил огтолсон чиглэлийн хэвийн муруйлтын зөрүү
  function measure() {
    const h = 1e-3; let gm = 0, am = 0, km = 0, kr = 0;
    for (let s = 0; s <= NB; s++) {
      const v = s / NB, vc = clamp(v, h, 1 - h);
      ev(A, 1, v, t0); ev(A, 1 - h, v, t1); ev(A, 1 - 2 * h, v, t2); ev(A, 1 - 3 * h, v, t3);
      for (let k = 0; k < 3; k++) { cu[k] = (3 * t0[k] - 4 * t1[k] + t2[k]) / (2 * h); cuu[k] = (2 * t0[k] - 5 * t1[k] + 4 * t2[k] - t3[k]) / (h * h); pA[k] = t0[k]; }
      ev(A, 1, vc + h, t1); ev(A, 1, vc - h, t2); for (let k = 0; k < 3; k++) sv[k] = (t1[k] - t2[k]) / (2 * h);
      nrm(cr(sv, cu, nA)); const kA = dot(cuu, nA) / (dot(cu, cu) || 1e-12);
      ev(B, 0, v, t0); ev(B, h, v, t1); ev(B, 2 * h, v, t2); ev(B, 3 * h, v, t3);
      for (let k = 0; k < 3; k++) { cu[k] = (-3 * t0[k] + 4 * t1[k] - t2[k]) / (2 * h); cuu[k] = (2 * t0[k] - 5 * t1[k] + 4 * t2[k] - t3[k]) / (h * h); }
      ev(B, 0, vc + h, t1); ev(B, 0, vc - h, t2); for (let k = 0; k < 3; k++) sv[k] = (t1[k] - t2[k]) / (2 * h);
      nrm(cr(sv, cu, nB)); const kB = dot(cuu, nB) / (dot(cu, cu) || 1e-12);
      gm = Math.max(gm, Math.hypot(pA[0] - t0[0], pA[1] - t0[1], pA[2] - t0[2])); am = Math.max(am, Math.acos(clamp(dot(nA, nB), -1, 1)) / D2R);
      km = Math.max(km, Math.abs(kA - kB) * 1000); kr = Math.max(kr, Math.abs(kA) * 1000, Math.abs(kB) * 1000);
    }
    const tk = Math.max(0.02 * kr, 0.02), lvl = gm > TG0 ? -1 : am > TG1 ? 0 : km > tk ? 1 : 2;
    return { gap: fin(gm), ang: fin(am), dk: fin(km), kref: kr, tk, lvl };
  }
  function drawScr() {
    const m = met, c0 = cont();
    sc.scr.set((c, W, H) => {
      txt(c, "Гадаргуугийн холбоосын шинжилгээ", 28, 42, { f: F(30), mw: W - 56 });
      txt(c, `${CN[c0]}   β₁ ${nf(+P.beta, 2)}   β₂ ${nf(+P.gamma, 1)}   w ${nf(+P.w, 2)}`, 28, 88, { f: F(22, 600), c: "#94a3b8", mw: W - 56 });
      [["G0 · зай", nf(m.gap, 4) + " мм", m.lvl >= 0], ["G1 · нормалын өнцөг", nf(m.ang, 3) + "°", m.lvl >= 1], ["G2 · Δκ", nf(m.dk, 3) + " 1/м", m.lvl >= 2]].forEach(([a, b, ok], i) => {
        const y = 150 + i * 76; c.fillStyle = ok ? "#22c55e" : "#ef4444"; c.beginPath(); c.arc(48, y, 15, 0, TAU); c.fill();
        txt(c, a, 80, y, { f: F(26) }); txt(c, b, W - 30, y, { f: F(28), c: ok ? "#86efac" : "#fca5a5", a: "right" });
      });
      txt(c, "Түвшин: " + LV[m.lvl + 1], 28, H - 70, { f: F(30), c: m.lvl >= 2 ? "#4ade80" : m.lvl >= 0 ? "#fbbf24" : "#f87171" });
      txt(c, wbad ? "Жин ≤ 0 — β-г багасга" : `Хүлцэл: G0 ≤ ${TG0} мм · G1 ≤ ${TG1}° · Δκ ≤ ${nf(m.tk, 2)} 1/м`, 28, H - 26, { f: F(19, 600), c: wbad ? "#f87171" : "#64748b", mw: W - 56 });
    });
  }
  function uni() { const a = num(P.zang, 90, 0, 180) * D2R; matZ.uniforms.uF.value = num(P.freq, 12, 2, 40); matZ.uniforms.uA.value = a; tun.rotation.y = Math.PI / 2 - a; }
  function refresh() {
    build(); constrain(); const zb = P.disp !== "mean" && P.disp !== "gauss";
    mA.material = mB.material = zb ? matZ : matC; uni();
    fill(A, gA); fill(B, gB); drawNet(); comb();
    const bp = []; for (let s = 0; s <= NB; s++) bp.push(ev(A, 1, s / NB, [0, 0, 0]).slice()); bl.set(bp);
    met = measure(); drawScr();
  }
  function check() {
    met = measure(); drawScr(); const c = cont(), m = met;
    X.row([CN[c], +nf(+P.beta, 2), +nf(+P.gamma, 1), +nf(+P.w, 2), +m.gap.toFixed(4), +m.ang.toFixed(3), +m.dk.toFixed(3), LV[m.lvl + 1]]);
    seen.add(c); X.step(0); if (c === "gap" || c === "g0") X.step(1); if (c === "g1") X.step(2); if (c === "g2") X.step(3);
    if (c === "g2" && Math.abs(+P.w - 1) > 0.04 && m.lvl === 2) X.step(4); if (m.lvl === 2 && seen.size >= 3) X.step(5);
    const why = m.lvl < 0 ? "Хил дээр зай үлдсэн: зебра судал хил дээр тасарч шилжинэ, гадаргуу битүү биш (STEP экспортод нүх)." :
      m.lvl === 0 ? "Байрлал давхцсан ч нормалын өнцөг зөрсөн — судал хил дээр хугарна (kink), тусгалд ирмэг харагдана." :
      m.lvl === 1 ? "Шүргэгч тасралтгүй — судал хугаралгүй ч муруйлтын сам хил дээр үсэрч, судлын өргөн огцом өөрчлөгдөнө (гялгар будгаар харагдана)." :
      "Муруйлт тасралтгүй — судал ба сам жигд урсана: Class-A (автомашин, гар утасны гадна их бие)-ийн шаардлага.";
    X.result(`<b>${CN[c]}:</b> зай ${nf(m.gap, 4)} мм, нормалын өнцөг ${nf(m.ang, 3)}°, Δκ ${nf(m.dk, 3)} 1/м (κ<sub>max</sub> ${nf(m.kref, 2)} 1/м) → <b>${LV[m.lvl + 1]}</b>. ${why} Шалгасан нөхцөл: ${seen.size}/4.`);
  }

  return {
    title: "NURBS гадаргуу: G0/G1/G2 тасралтгүй байдал, зебра ба муруйлтын шинжилгээ",
    goal: "Бүтээгдэхүүний их биеийн хоёр <b>NURBS</b> гадаргууг (3-р зэрэг, рационал жинтэй) нийлүүлж, хилийн нөхцлийг <b>G0 → G1 → G2</b> болгон дээшлүүлэх; <b>зебра судал</b>, муруйлтын сам ба өнгөт зургаар чанарыг үнэлж, зай, нормалын өнцөг, муруйлтын зөрүүг хэмжин <b>Class-A</b> шаардлагатай тулгах.",
    kit: ["CAD-ийн гадаргуу засварлагч: 4×6 хяналтын тортой 2 нөхөөс", "Зебра шинжилгээ (тусгалын гэрлийн хонгил)", "Дундаж H ба Гауссын K муруйлтын өнгөт зураг", "Муруйлтын сам (curvature comb), хил шалгах хэрэгсэл"],
    theory: "<p><b>NURBS:</b> S(u,v) = ΣΣ N<sub>i</sub>(u)N<sub>j</sub>(v)w<sub>ij</sub>P<sub>ij</sub> / ΣΣ N<sub>i</sub>N<sub>j</sub>w<sub>ij</sub>; u — 3-р зэргийн Безье, v — 3-р зэргийн B-сплайн (зангилаа 0,0,0,0,⅓,⅔,1,1,1,1, Кокс–де Бур). Жин w нь хяналтын цэг рүү гадаргууг «татна».</p>" +
      "<p><b>Тасралтгүй байдал</b> (нэгэн төрлийн координат P<sup>w</sup> = (wP, w)-д, A₀…A₃ — А, B₀…B₃ — Б-гийн хилийг огтолсон эгнээ): G0: B₀ = A₃; G1: B₁ = A₃ + β₁(A₃ − A₂); G2: B₂ = A₃ + (2β₁ + β₂/2)(A₃ − A₂) + β₁²(A₃ − 2A₂ + A₁). Нөхцөл шугаман тул v-ийн бүх изопараметр муруйд хадгалагдана.</p>" +
      "<p><b>Хэмжилт:</b> зай |S<sub>A</sub>(1,v) − S<sub>B</sub>(0,v)|; нормалын өнцөг; хил огтолсон чиглэлийн хэвийн муруйлт κ = (S<sub>uu</sub>·n)/|S<sub>u</sub>|². Муруйлт: H = (EN − 2FM + GL)/(2(EG − F²)), K = (LN − M²)/(EG − F²). Зебра нь тусгалын чиглэл r = v − 2(v·n)n-ээс хамаарах тул G0 → судал тасарна, G1 → хугарна, G2 → жигд үргэлжилнэ. Хүлцэл (сургалтын утга, автомашины Class-A практик): G0 ≤ 0.005 мм, G1 ≤ 0.05°, Δκ ≤ 2 %.</p>",
    safety: "Компьютерийн ажил: 20-20-20 дүрмээр нүдээ амраа (20 мин тутам 6 м зайд 20 с харах), дэлгэцийн дээд ирмэг нүдний түвшинд. Гадаргуугийн чанарыг зөвхөн нэг шинжилгээгээр бус зебра, сам, өнгөт зургаар давхар шалга.",
    steps: ["Хяналтын тор ба жинг ажиглаж хилийг шалгана", "Тасархай ба G0 үед зебра судлыг харьцуулна", "G1 (β₁)-ийг хэрэглэж нормалын өнцгийг хэмжинэ", "G2 (β₂)-ийг хэрэглэж муруйлтын самыг харьцуулна", "NURBS жинг өөрчилж G2 хадгалагдаж буйг шалгана", "Class-A шаардлагад нийцсэнийг дүгнэнэ"],
    params: [
      { k: "cont", n: "Хилийн нөхцөл (Б гадаргуу)", opts: [["gap", "Тасархай (зай үлдсэн)"], ["g0", "G0 — байрлал"], ["g1", "G1 — шүргэгч (β₁)"], ["g2", "G2 — муруйлт (β₁, β₂)"]], v: "g0" },
      { k: "kink", n: "Б-гийн эхлэх налуугийн зөрүү", u: "°", min: -20, max: 20, step: 1, v: 8 },
      { k: "gap", n: "Ирмэгийн зай (тасархай үед)", u: "мм", min: 0.05, max: 3, step: 0.05, v: 0.6 },
      { k: "beta", n: "β₁ — шүргэгчийн харьцаа", min: 0.5, max: 1.6, step: 0.05, v: 1 },
      { k: "gamma", n: "β₂ — муруйлтын чөлөөт параметр", min: -2, max: 2, step: 0.1, v: 0 },
      { k: "w", n: "NURBS жин (А-гийн 2-р эгнээ)", min: 0.7, max: 2, step: 0.05, v: 1 },
      { k: "disp", n: "Шинжилгээ", opts: [["zebra", "Зебра судал"], ["mean", "Дундаж муруйлт H"], ["gauss", "Гауссын муруйлт K"]], v: "zebra" },
      { k: "freq", n: "Судлын нягт", min: 4, max: 30, step: 1, v: 12 },
      { k: "zang", n: "Судлын чиглэл", u: "°", min: 0, max: 180, step: 5, v: 90 },
      { k: "comb", n: "Муруйлтын самны масштаб", u: "мм·м", min: 0, max: 30, step: 1, v: 10 },
      { k: "net", n: "Хяналтын тор харуулах", bool: true, v: true },
    ],
    actions: [{ k: "check", n: "Хил шалгах (G0/G1/G2)", pri: true, icon: "check" }, { k: "zebra", n: "Зебра гүйлгэх", icon: "play" }, { k: "new", n: "Шинэ хэлбэр", icon: "shuffle" }],
    chart: { x: "Огтлолын урт s, мм (0 — хил)", y: "Хэвийн муруйлт κ, 1/м", type: "line", series: [{ n: "А гадаргуу", c: "#2563eb" }, { n: "Б гадаргуу", c: "#f97316" }] },
    cols: ["Нөхцөл", "β₁", "β₂", "w", "Зай max, мм", "Өнцөг max, °", "Δκ max, 1/м", "Түвшин"],
    view: { pos: [0.9, 4.4, 7.9], target: [0.8, 1.1, 0] },
    reset() { seed = newSeed(); zrun = false; zph = 0; matZ.uniforms.uP.value = 0; seen.clear(); X.act("zebra", { on: false, n: "Зебра гүйлгэх" }); X.result(null); refresh(); },
    onParam(k) { if (k === "freq" || k === "zang") uni(); else refresh(); },
    onAction(k) {
      if (k === "check") check();
      else if (k === "zebra") { zrun = !zrun; X.act("zebra", { on: zrun, n: zrun ? "Зебра зогсоох" : "Зебра гүйлгэх" }); if (zrun && P.disp !== "zebra") X.setParam("disp", "zebra"), refresh(); }
      else if (k === "new") { seed = newSeed(); seen.clear(); X.result(null); refresh(); }
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); if (zrun) { zph = (zph + dt * 0.2) % 1; matZ.uniforms.uP.value = zph; } },
    read: () => [["Нөхцөл", CN[cont()]], ["Хил дээрх зай (max)", nf(met.gap, 4), "мм"], ["Нормалын өнцөг (max)", nf(met.ang, 3), "°"], ["Δκ (max)", nf(met.dk, 3), "1/м"], ["κ max (хил)", nf(met.kref, 2), "1/м"], ["Түвшин", LV[met.lvl + 1]]],
    busy: () => zrun,
    snap: () => ({ seed }),
    load(s) { if (!s) return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; refresh(); } },
    dispose() { matZ.dispose(); matC.dispose(); },
  };
};

/* ======================= assy — угсралт: холболт (mate), давхцал илрүүлэх, хүлцлийн гинж ======================= */
M.assy = (X) => {
  const P = X.p, S = 0.03, TX = 1, TY = 2, TZ = 4, RX = 8, RY = 16, RZ = 32;
  const pc = (m) => { let c = 0; for (; m; m &= m - 1) c++; return c; };
  // ISO 2768-1: шугаман хэмжээний хязгаарын хазайлт ±, мм — хэмжээний муж 0.5–3, 3–6, 6–30, 30–120
  const I2768 = { f: [0.05, 0.05, 0.1, 0.15], m: [0.1, 0.1, 0.2, 0.3], c: [0.2, 0.3, 0.5, 0.8] };
  const cl = () => has(I2768, P.tm) ? P.tm : "m", iso = (d) => I2768[cl()][d <= 3 ? 0 : d <= 6 ? 1 : d <= 30 ? 2 : 3];
  const PN = { pcb: "PCB хавтан", bat: "Батарей + хөөс", lid: "Таг" }, PK = ["pcb", "bat", "lid"];
  const OFF0 = { pcb: [28, 46, -18, 0.5], bat: [-34, 92, 24, -0.4], lid: [8, 150, 6, 0.25] };
  const off = { pcb: OFF0.pcb.slice(), bat: OFF0.bat.slice(), lid: OFF0.lid.slice() }, hv = { pcb: 0, bat: 0, lid: 0 };
  let seed = 1, mi = 0, over = 0, anim = null, tol = null, intf = null, slotUsed = false;
  const mates = () => [
    { p: "pcb", n: "PCB: давхцал — доод тал ↔ тулгуурын орой", m: TZ | RX | RY, c: [1] },
    { p: "pcb", n: "PCB: тэнхлэг давхцал — нүх 1 ↔ тулгуур 1", m: TX | TY | RX | RY, c: [0, 2] },
    P.hole2 === "slot" ? { p: "pcb", n: "PCB: ховил нүх 2 ↔ тулгуур 2 (зөвхөн эргэлт)", m: RZ, c: [3], slot: true } : { p: "pcb", n: "PCB: тэнхлэг давхцал — нүх 2 ↔ тулгуур 2", m: TX | TY | RX | RY | RZ, c: [3] },
    { p: "bat", n: "Батарей: давхцал — хөөс ↔ PCB", m: TZ | RX | RY, c: [1] },
    { p: "bat", n: "Батарей: хашлагын 2 ирмэг (зай = 0)", m: TX | TY | RZ, c: [0, 2, 3] },
    { p: "lid", n: "Таг: давхцал — ирмэг ↔ хананы орой", m: TZ | RX | RY, c: [1] },
    { p: "lid", n: "Таг: байрлуулах 2 шон (нүх + ховил)", m: TX | TY | RZ, c: [0, 2, 3] },
  ];
  // гинжин хэмжээс: G = H_w − r − H_b − t_PCB − f − t_bat (тагны хавирга ба батарейн хоорондох завсар)
  function dims() {
    const f = num(P.f, 1.8, 0.3, 4), tb = P.tb === "s" ? 0.15 : 0.3;
    return [{ n: "Хананы өндөр H_w", v: 20, s: 1, t: iso(20), c: "#64748b" }, { n: "Тагны хавирга r", v: 1.5, s: -1, t: iso(1.5), c: "#a855f7" },
      { n: "Тулгуурын өндөр H_b", v: 5, s: -1, t: iso(5), c: "#94a3b8" }, { n: "PCB зузаан", v: 1.6, s: -1, t: 0.16, c: "#16a34a" },
      { n: "Хөөсний зузаан f", v: f, s: -1, t: +(0.15 * f).toFixed(3), c: "#f472b6" }, { n: "Батарейны зузаан", v: 10.5, s: -1, t: tb, c: "#2563eb" }];
  }
  const lim = () => { const f = num(P.f, 1.8, 0.3, 4); return [-num(P.comp, 40, 10, 70) / 100 * f, 0]; };
  const gNom = (D) => D.reduce((a, d) => a + d.s * d.v, 0);

  /* ---- 3D: их бие, тулгуур, PCB, батарей, таг (мм, масштаб S) ---- */
  const ag = new T.Group(); ag.scale.setScalar(S); ag.position.set(-1.2, 0.06, 0.3); X.g.add(ag);
  const bM = own(X, "#cbd5e1", { r: 0.45 }), wM = own(X, "#94a3b8", { op: 0.28, r: 0.3 }), add = (o, x, y, z, par = ag) => { o.position.set(x, y, z); par.add(o); return o; };
  add(new T.Mesh(boxG(124, 2, 84), bM), 0, -2, 0);
  for (const [w, d, x, z] of [[124, 2, 0, 41], [124, 2, 0, -41], [2, 80, 61, 0], [2, 80, -61, 0]]) add(new T.Mesh(boxG(w, 20, d), wM), x, 0, z);
  const BOSS = [[-50, -30], [50, 30], [-50, 30], [50, -30]];
  BOSS.forEach(([x, z], i) => X.tag(add(X.cyl(3.5, 3.8, 5, "#e2e8f0", { r: 0.4 }), x, 0, z), i < 2 ? `Байрлуулах тулгуур ${i + 1}` : "Боолтны тулгуур"));
  const pcbG = new T.Group(); ag.add(pcbG);
  X.tag(add(X.box(110, 1.6, 70, "#15803d", { r: 0.5 }), 0, 0, 0, pcbG), "PCB 1.6 мм (FR-4)");
  const hole = add(X.cyl(2.2, 2.2, 1.7, "#0f172a"), -50, 0, -30, pcbG), h2r = add(X.cyl(2.2, 2.2, 1.7, "#0f172a"), 50, 0, 30, pcbG), h2s = add(X.box(9, 1.7, 4.4, "#0f172a"), 50, 0, 30, pcbG);
  hole.scale.y = h2r.scale.y = h2s.scale.y = 1.02;
  const capM = X.tag(add(X.cyl(4, 4, 6.5, "#1d4ed8", { r: 0.3 }), 0, 1.6, 10, pcbG), "Электролит конденсатор C1 (Ø8 × 6.5 мм)");
  X.tag(add(X.box(10, 5, 8, "#f8fafc"), 48, 1.6, 0, pcbG), "USB-C холбогч J1");
  const batG = new T.Group(); ag.add(batG);
  const foam = X.tag(add(X.box(70, 1, 50, "#f9a8d4", { r: 0.9 }), -10, 0, 0, batG), "Хөөс (PU, шахалттай)");
  const bat = X.tag(add(X.rbox(70, 10.5, 50, 1.2, "#1e40af", { r: 0.35 }), -10, 1, 0, batG), "Li-ion батарей 10.5 мм");
  const lidG = new T.Group(); ag.add(lidG);
  X.tag(add(new T.Mesh(boxG(124, 2, 84), own(X, "#e2e8f0", { op: 0.35, r: 0.2 })), 0, 0, 0, lidG), "Таг (PC, тунгалаг)");
  X.tag(add(X.box(60, 1.5, 6, "#a855f7"), -10, -1.5, 0, lidG), "Тагны дарах хавирга r");
  const ovl = imesh(X, new T.BoxGeometry(1, 1, 1), own(X, "#ef4444", { op: 0.55, e: "#ef4444", ei: 0.6 }), 8, ag); for (let i = 0; i < 8; i++) hide(ovl, i);
  // хэмжээсийн гинжийн сум (баруун талд): багана A — H_w, багана B — овоолго
  const cyU = new T.CylinderGeometry(0.9, 0.9, 1, 12); cyU.translate(0, 0.5, 0);
  const gapM = own(X, "#22c55e", { e: "#16a34a", ei: 0.4 }), D0 = dims(), chain = Array.from({ length: 7 }, (_, i) => add(new T.Mesh(cyU, i === 6 ? gapM : own(X, D0[i].c, { r: 0.4 })), 0, 0, 0));
  X.tag(chain[6], "Хаалтын хэмжээс G (хавирга ↔ батарей)");
  const gLbl = X.label("G", chain[6]), sc = stand(X, 2.4, 1.6, 0.45, { px: 768 }); X.add(sc.g, 3.6, 0, -0.9, -0.45);
  const clearOvl = () => { for (let i = 0; i < 8; i++) hide(ovl, i); ovl.instanceMatrix.needsUpdate = true; };

  function place() {
    const D = dims(), f = D[4].v, h0 = 5 + 1.6;
    pcbG.position.set(off.pcb[0], 5 + off.pcb[1], off.pcb[2]); pcbG.rotation.y = off.pcb[3];
    batG.position.set(off.bat[0], h0 + off.bat[1], off.bat[2]); batG.rotation.y = off.bat[3];
    lidG.position.set(off.lid[0], 20 + off.lid[1], off.lid[2]); lidG.rotation.y = off.lid[3];
    foam.scale.y = f; bat.position.y = f;
  }
  function chainDraw() {
    const D = dims(), G = gNom(D), [lo, hi] = lim(), xa = 70, xb = 78;
    const set = (i, x, y0, y1) => { const m = chain[i]; m.position.set(x, Math.min(y0, y1), 0); m.scale.y = Math.max(0.05, Math.abs(y1 - y0)); };
    set(0, xa, 0, 20); let y = 0; for (const i of [2, 3, 4, 5]) { set(i, xb, y, y + D[i].v); y += D[i].v; }
    set(1, xb + 5, 20 - D[1].v, 20); set(6, xb + 5, y, 20 - D[1].v);
    const ok = G >= lo - 1e-9 && G <= hi + 1e-9, cc = X.col(ok ? "#22c55e" : G < lo ? "#ef4444" : "#f59e0b"); gapM.color.copy(cc); gapM.emissive.copy(cc);
    gLbl.set(`G = ${nf(G, 2)} мм`);
  }
  function bodies() {
    const f = num(P.f, 1.8, 0.3, 4), h0 = 6.6, cap = P.cap === "side" ? [38, -22] : [0, 10], B = BOSS.map(([x, z], i) => [`Тулгуур ${i + 1}`, x - 3.5, x + 3.5, z - 3.5, z + 3.5, 0, 5]);
    return B.concat([["PCB", -55, 55, -35, 35, 5, h0], ["Конденсатор C1", cap[0] - 4, cap[0] + 4, cap[1] - 4, cap[1] + 4, h0, h0 + 6.5], ["Холбогч J1", 43, 53, -4, 4, h0, h0 + 5],
      ["Хөөс", -45, 25, -25, 25, h0, h0 + f], ["Батарей", -45, 25, -25, 25, h0 + f, h0 + f + 10.5], ["Тагны хавирга", -40, 20, -3, 3, 18.5, 20], ["Таг", -62, 62, -42, 42, 20, 22]]);
  }
  function detect() {
    const Bs = bodies(), out = [], [lo] = lim();
    for (let i = 0; i < Bs.length; i++) for (let j = i + 1; j < Bs.length; j++) {
      const a = Bs[i], b = Bs[j], dx = Math.min(a[2], b[2]) - Math.max(a[1], b[1]), dz = Math.min(a[4], b[4]) - Math.max(a[3], b[3]), dy = Math.min(a[6], b[6]) - Math.max(a[5], b[5]);
      if (dx > 1e-6 && dy > 1e-6 && dz > 1e-6) out.push({ a: a[0], b: b[0], v: dx * dy * dz, d: dy, box: [(Math.max(a[1], b[1]) + Math.min(a[2], b[2])) / 2, Math.max(a[5], b[5]), (Math.max(a[3], b[3]) + Math.min(a[4], b[4])) / 2, dx, dy, dz], soft: a[0] === "Батарей" && b[0] === "Тагны хавирга" && dy <= -lo + 1e-9 });
    }
    for (let i = 0; i < 8; i++) { const o = out[i]; if (o) put(ovl, i, o.box[0], o.box[1] + o.box[4] / 2, o.box[2], o.box[3] + 0.4, o.box[4] + 0.2, o.box[5] + 0.4); else hide(ovl, i); }
    ovl.instanceMatrix.needsUpdate = true; return out;
  }
  function analyse() {
    const D = dims(), G = gNom(D), [lo, hi] = lim(), wc = D.reduce((a, d) => a + d.t, 0), rss = Math.sqrt(D.reduce((a, d) => a + d.t * d.t, 0));
    const r = rng(seed ^ 0x5a17), N = isLow() ? 8000 : 20000, uni = P.dist === "uni", g = new Float64Array(N); let s1 = 0, s2 = 0, ok = 0;
    for (let k = 0; k < N; k++) { let v = 0; for (const d of D) v += d.s * (d.v + (uni ? (r() * 2 - 1) * d.t : clamp(r.g(), -4, 4) * d.t / 3)); g[k] = v; s1 += v; s2 += v * v; if (v >= lo && v <= hi) ok++; }
    const mu = s1 / N, sd = Math.sqrt(Math.max(1e-12, s2 / N - mu * mu)), cpk = Math.min(hi - mu, mu - lo) / (3 * sd);
    tol = { G, lo, hi, wc, rss, mu, sd, cpk, y: 100 * ok / N, N, h: hist(g, 40, mu - 4.5 * sd, mu + 4.5 * sd) };
    X.chartCfg({ lines: [{ x: +lo.toFixed(3), n: "LSL", c: "#ef4444" }, { x: hi, n: "USL", c: "#ef4444" }] }); X.plotSet(0, tol.h);
    return tol;
  }
  function drawScr() {
    const D = dims(), G = gNom(D), [lo, hi] = lim(), ms = mates();
    sc.scr.set((c, W, H) => {
      txt(c, "Угсралтын мод ба чөлөөний зэрэг (DOF)", 26, 38, { f: F(27), mw: W - 52 });
      PK.forEach((p, i) => { const y = 96 + i * 58, n = 6 - pc(hv[p]); txt(c, PN[p], 26, y, { f: F(23, 600) });
        for (let k = 0; k < 6; k++) { c.fillStyle = k < n ? "#f59e0b" : "#22c55e"; rr(c, 300 + k * 40, y - 14, 32, 28, 6); c.fill(); }
        txt(c, n ? `${n} DOF` : "бэхлэгдсэн", W - 26, y, { f: F(22), a: "right", c: n ? "#fbbf24" : "#4ade80" }); });
      txt(c, `Холболт ${mi}/${ms.length}` + (mi < ms.length ? " → " + ms[mi].n : " — бүгд"), 26, 286, { f: F(19, 600), c: "#94a3b8", mw: W - 52 });
      txt(c, over ? `Хэт тодорхойлолт: ${over} чиглэл (нүх 2 дугуй)` : "Хэт тодорхойлолтгүй", 26, 326, { f: F(21), c: over ? "#f87171" : "#4ade80" });
      txt(c, `G = ${nf(G, 2)} мм   цонх [${nf(lo, 2)}; ${nf(hi, 1)}]`, 26, 380, { f: F(24), c: G >= lo && G <= hi ? "#86efac" : "#fca5a5" });
      txt(c, tol ? `WC ±${nf(tol.wc, 2)} · RSS ±${nf(tol.rss, 2)} · Cpk ${nf(tol.cpk, 2)} · гарц ${nf(tol.y, 2)} %` : "Хүлцлийн шинжилгээ хийгдээгүй", 26, 430, { f: F(21, 600), c: tol ? (tol.cpk >= 1.33 ? "#4ade80" : "#fbbf24") : "#64748b", mw: W - 52 });
      txt(c, intf ? (intf.length ? `Давхцал: ${intf.length} хос` : "Давхцал илрээгүй") : "Давхцал шалгаагүй", 26, 474, { f: F(21, 600), c: intf ? (intf.some((o) => !o.soft) ? "#f87171" : "#4ade80") : "#64748b" });
    });
  }
  function refresh() { h2r.visible = P.hole2 !== "slot"; h2s.visible = P.hole2 === "slot"; capM.position.set(P.cap === "side" ? 38 : 0, 1.6, P.cap === "side" ? -22 : 10); place(); chainDraw(); drawScr(); }
  function replay() {
    for (const p of PK) { off[p] = OFF0[p].slice(); hv[p] = 0; } over = 0; slotUsed = false; const ms = mates();
    for (let k = 0; k < mi; k++) { const m = ms[k]; over += pc(m.m & hv[m.p] & (TX | TY)); hv[m.p] |= m.m; for (const c of m.c) off[m.p][c] = 0; if (m.slot) slotUsed = true; }
  }
  function doMate() {
    const ms = mates(); if (mi >= ms.length) { X.note("Бүх холболт хийгдсэн — «Задлах» дарж дахин эхэл"); return; }
    const m = ms[mi], red = m.m & hv[m.p], ov = pc(red & (TX | TY)), b = off[m.p].slice(); for (const c of m.c) b[c] = 0;
    anim = { L: [[m.p, off[m.p].slice(), b]], t: 0 }; hv[m.p] |= m.m; over += ov; mi++; if (m.slot) slotUsed = true;
    const left = 6 - pc(hv[m.p]);
    X.result(`<b>${m.n}</b> — хязгаарласан DOF: ${pc(m.m)}${pc(red) ? ` (үүнээс ${pc(red)} нь давхардсан${ov ? ", <b>хэт тодорхойлогдсон</b>: 2 нүхний хоорондох зай 2 тулгуурынхтай яг таарах ёстой болж, хүлцлийн зөрүү (±0.1 + ±0.15 мм) нүхний завсраас их бол угсрагдахгүй. Ховил нүх (slot) нь зөвхөн эргэлтийг барина" : " боловч тэнхлэгүүд параллел тул тууштай"})` : ""}. ${PN[m.p]}: үлдсэн ${left} DOF.`);
    if (PK.every((p) => pc(hv[p]) === 6)) X.step(0); if (slotUsed && PK.every((p) => pc(hv[p]) === 6) && !over) X.step(1);
    drawScr();
  }

  return {
    title: "CAD угсралт: холболт (mate) ба DOF, давхцал илрүүлэх, хүлцлийн гинжин тооцоо (WC, RSS, Монте-Карло)",
    goal: "Ухаалаг төхөөрөмжийн их биеийн угсралтыг <b>холболтоор</b> (давхцал, тэнхлэг, ховил) тодорхойлж, эд анги бүрийн <b>чөлөөний зэргийг</b> 0 болгох, <b>хэт тодорхойлолтыг</b> илрүүлэх; эд ангийн <b>давхцлыг</b> шалгаж, тагны хавирга–батарейн завсрын <b>хүлцлийн гинжийг</b> хамгийн муу тохиолдол, RSS ба Монте-Карлогоор бодож, хөөсний шахалтын цонхонд <b>Cpk ≥ 1.33</b> болгох.",
    kit: ["Их бие (PC/ABS) 4 тулгууртай, PCB 110×70 мм", "Li-ion батарей 10.5 мм, PU хөөс, тунгалаг таг", "CAD-ийн mate, interference detection", "Хүлцлийн гинжийн хүснэгт (ISO 2768-1, IPC-6012)"],
    theory: "<p><b>DOF:</b> чөлөөт биет 6 (Tx, Ty, Tz, Rx, Ry, Rz). Хавтгайн давхцал Tz, Rx, Ry-г; тэнхлэгийн давхцал Tx, Ty, Rx, Ry-г хязгаарлана. Хоёр дахь дугуй нүх Rz-ээс гадна Tx, Ty-г <i>давтан</i> хязгаарлаж хэт тодорхойлно — үйлдвэрлэлд нэг нүх + нэг ховил (3-2-1 зарчим) хэрэглэнэ.</p>" +
      "<p><b>Давхцал:</b> биетүүдийн хүрээний хайрцгийн (AABB) огтлолцол V = Δx·Δy·Δz &gt; 0. Уян эд анги (хөөс) зориудаар шахагддаг тул CAD-д давхцал харагдаж болно.</p>" +
      "<p><b>Хүлцлийн гинж</b> (ASME Y14.5 / ISO 8015): G = H<sub>w</sub> − r − H<sub>b</sub> − t<sub>PCB</sub> − f − t<sub>bat</sub>. Хамгийн муу тохиолдол T<sub>WC</sub> = Σ|t<sub>i</sub>|; статистик T<sub>RSS</sub> = √Σt<sub>i</sub>² (t = 3σ). Монте-Карло: хэмжээс бүрийг N(μ, t/3) эсвэл U(±t) тархалтаар N = 20 000 удаа. Шаардлага: батарей хөдлөхгүй (G ≤ 0) ба хөөс зөвшөөрөх шахалтаас хэтрэхгүй (G ≥ −c·f). Cpk = min(USL − μ, μ − LSL)/(3σ); Cpk ≥ 1.33 ≈ 63 ppm.</p>",
    safety: "Li-ion батарейг шахаж, цоолж, хэт халааж болохгүй — хөөсний шахалтыг хязгаарлах нь батарей хавдах (swelling)-ын нөөц мөн. Угсралтад ESD бугуйвч зүүж PCB-ийг ирмэгээр нь барина.",
    steps: ["Холболтоор бүх эд ангийн DOF-ийг 0 болгоно", "2-р нүхийг ховил болгож хэт тодорхойлолтгүй угсарна", "Давхцал илрүүлж (конденсатор, хавирга) засна", "Хүлцлийн гинжийг WC ба RSS-ээр бодно", "Монте-Карлогоор гарц, Cpk-г тооцно", "Хөөс, хүлцлийн ангиар Cpk ≥ 1.33 болгоно"],
    params: [
      { k: "hole2", n: "PCB-ийн 2-р байрлуулах нүх", opts: [["round", "Дугуй нүх"], ["slot", "Ховил нүх (slot)"]], v: "round" },
      { k: "cap", n: "Конденсатор C1-ийн байрлал", opts: [["under", "Батарейн доор"], ["side", "Батарейн хажууд"]], v: "under" },
      { k: "f", n: "Хөөсний зузаан f", u: "мм", min: 0.5, max: 3, step: 0.05, v: 1.2 },
      { k: "comp", n: "Хөөсний зөвшөөрөх шахалт", u: "%", min: 20, max: 60, step: 5, v: 40 },
      { k: "tm", n: "Цутгамал хэсгийн хүлцэл (ISO 2768-1)", opts: [["f", "f — нарийн"], ["m", "m — дунд"], ["c", "c — бүдүүн"]], v: "m" },
      { k: "tb", n: "Батарейны зузааны хүлцэл", opts: [["n", "±0.30 мм (стандарт)"], ["s", "±0.15 мм (сонгосон)"]], v: "n" },
      { k: "dist", n: "Монте-Карлогийн тархалт", opts: [["norm", "Хэвийн (±t = 3σ)"], ["uni", "Жигд (±t)"]], v: "norm" },
    ],
    actions: [{ k: "mate", n: "Дараагийн холболт (mate)", pri: true, icon: "plus" }, { k: "intf", n: "Давхцал илрүүлэх", icon: "search" }, { k: "tol", n: "Хүлцлийн гинж (WC, RSS, МК)", icon: "chart" }, { k: "expl", n: "Задлах", icon: "reset" }],
    chart: { x: "Завсар G, мм", y: "Давтамж, %", type: "line", series: [{ n: "Монте-Карло", c: "#2563eb" }] },
    cols: ["Шалгалт", "Арга / объект", "G нэрлэсэн, мм", "G min, мм", "G max, мм", "Гарц, %", "Cpk", "Дүгнэлт"],
    view: { pos: [0.6, 5.2, 7.6], target: [0.4, 0.8, 0] },
    reset() { seed = newSeed(); mi = 0; anim = null; tol = null; intf = null; replay(); clearOvl(); X.plotClear(); X.result(null); refresh(); },
    onParam(k) { if (k === "hole2" && mi > 2) replay(); refresh(); if (intf && (k === "cap" || k === "f")) { intf = detect(); drawScr(); } },
    onAction(k) {
      if (k === "mate") doMate();
      else if (k === "expl") { anim = { L: PK.map((p) => [p, off[p].slice(), OFF0[p].slice()]), t: 0 }; mi = 0; over = 0; slotUsed = false; for (const p of PK) hv[p] = 0; clearOvl(); intf = null; drawScr(); X.result(null); }
      else if (k === "intf") {
        intf = detect(); const hard = intf.filter((o) => !o.soft), G = gNom(dims());
        X.row(["Давхцал илрүүлэх", `${intf.length} хос`, +G.toFixed(3), "—", "—", "—", "—", hard.length ? hard.map((o) => `${o.a} ↔ ${o.b}`).join("; ") : intf.length ? "Зөвхөн хөөсний шахалт" : "Давхцалгүй"]);
        X.result(intf.length ? `<b>Илэрсэн давхцал:</b> ${intf.map((o) => `${o.a} ↔ ${o.b}: ${nf(o.v, 0)} мм³ (гүн ${nf(o.d, 2)} мм)${o.soft ? " — хөөс шахагдаж шингээнэ, зөвшөөрөгдөнө" : ""}`).join("; ")}. ${hard.length ? "Хатуу биетийн давхцлыг загвараар засна (байрлал, өндөр)." : ""}` : "<b>Давхцал илрээгүй.</b> Нэрлэсэн хэмжээсээр G ≥ 0 — батарей тагтай шүргэлцэхгүй тул сэгсрэхэд хөдөлж болно (хүлцлийн шинжилгээгээр шалга).");
        if (!hard.length) X.step(2); drawScr();
      } else if (k === "tol") {
        const t = analyse(), ok = t.cpk >= 1.33, tag = P.dist === "uni" ? "МК (жигд)" : "МК (хэвийн)";
        X.row(["Хүлцлийн гинж", "Хамгийн муу (WC)", +t.G.toFixed(3), +(t.G - t.wc).toFixed(3), +(t.G + t.wc).toFixed(3), t.G - t.wc >= t.lo && t.G + t.wc <= t.hi ? 100 : "—", "—", t.G - t.wc >= t.lo && t.G + t.wc <= t.hi ? "100 % баталгаатай" : "Цонхноос гарна"]);
        X.row(["Хүлцлийн гинж", "RSS (±3σ)", +t.G.toFixed(3), +(t.G - t.rss).toFixed(3), +(t.G + t.rss).toFixed(3), "—", +(Math.min(t.hi - t.G, t.G - t.lo) / t.rss).toFixed(2), "Статистик хүлцэл"]);
        X.row(["Хүлцлийн гинж", `${tag}, N=${t.N}`, +t.mu.toFixed(3), +(t.mu - 3 * t.sd).toFixed(3), +(t.mu + 3 * t.sd).toFixed(3), +t.y.toFixed(2), +t.cpk.toFixed(2), ok ? "Cpk ≥ 1.33 — хангана" : "Cpk бага — засна"]);
        X.step(3); X.step(4); if (ok && !intf?.some((o) => !o.soft)) X.step(5);
        X.result(`<b>G<sub>нэрлэсэн</sub> = ${nf(t.G, 2)} мм</b>, шаардлагын цонх [${nf(t.lo, 2)}; 0]. WC ±${nf(t.wc, 2)} мм (бүх хэмжээс зэрэг хязгаартаа — бодит байдалд маш ховор), RSS ±${nf(t.rss, 2)} мм. Монте-Карло: μ ${nf(t.mu, 3)}, σ ${nf(t.sd, 3)} мм, гарц <b>${nf(t.y, 2)} %</b>, <b>Cpk ${nf(t.cpk, 2)}</b>. ${ok ? "Хангана." : t.mu > (t.lo + t.hi) / 2 ? "Төв нь USL руу (сул) хазайсан — хөөсийг зузаатга." : "Төв нь LSL руу (хэт шахалт) хазайсан — хөөсийг нимгэлж эсвэл шахалтын хязгаар өндөр хөөс сонго."} Хамгийн их нөлөөтэй: батарей ба хананы өндөр — хүлцлийг чангалах нь хамгийн хямд аргыг ол.`);
        drawScr();
      }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!anim) return;
      anim.t = Math.min(1, anim.t + dt / 0.8); const e = ease(anim.t);
      for (const [p, a, b] of anim.L) for (let k = 0; k < 4; k++) off[p][k] = lerp(a[k], b[k], e);
      place(); if (anim.t >= 1) anim = null;
    },
    read() { const D = dims(), G = gNom(D), [lo] = lim(); return [["Холболт", `${mi}/7`], ["PCB / батарей / таг DOF", PK.map((p) => 6 - pc(hv[p])).join(" / ")], ["Хэт тодорхойлолт", over ? over + " чиглэл" : "үгүй"], ["G нэрлэсэн", nf(G, 3), "мм"], ["Цонх (LSL…USL)", `${nf(lo, 2)} … 0`, "мм"], ["Cpk (МК)", tol ? nf(tol.cpk, 2) : "—"]]; },
    busy: () => !!anim,
    snap: () => ({ seed, mi }),
    load(s) { if (!s) return; seed = (+s.seed >>> 0) || seed; const m = clamp(+s.mi | 0, 0, 7); if (m !== mi) { mi = m; anim = null; replay(); } refresh(); },
    dispose() {},
  };
};

/* ======================= sheet — хуудас металл: задлах (K-фактор), нугалах, үүрлэх ======================= */
M.sheet = (X) => {
  const P = X.p, S = 0.012, W = 120, NPM = 48, SH = [2500, 1250], MRG = 10, NI = 400;
  const PARTS = { L: { n: "L-кронштейн", d: [40, 60], s: [1] }, U: { n: "U-суваг", d: [30, 80, 30], s: [1, 1] }, Z: { n: "Z-профиль", d: [30, 60, 30], s: [1, -1] }, hat: { n: "Ω малгай профиль", d: [20, 25, 50, 25, 20], s: [1, -1, -1, 1] } };
  // c — агаарын нугалалтын дотор радиус R ≈ c·V (сургалтын утга), pr — ₮/кг
  const MATS = { dc01: { n: "DC01 хүйтэн цувисан ган", E: 210000, sy: 210, rm: 350, c: 0.16, rho: 7.85, pr: 3200, col: "#9ca3af" }, al: { n: "AlMg3 (EN AW-5754 H22)", E: 70000, sy: 130, rm: 220, c: 0.13, rho: 2.66, pr: 14000, col: "#e5e7eb" }, ss: { n: "1.4301 (AISI 304)", E: 200000, sy: 230, rm: 600, c: 0.21, rho: 7.9, pr: 15000, col: "#cbd5e1" } };
  let seed = 1, tn = 0, anim = null, view = "fold", nr = null, cur = null, flatDone = false, bendDone = false; const tests = [], ph = new Float64Array(4);
  const PX = new Float64Array(NPM), PY = new Float64Array(NPM), PA = new Float64Array(NPM), MID = new Int16Array(4);
  function calc() {
    const pt = has(PARTS, P.part) ? PARTS[P.part] : PARTS.U, mt = has(MATS, P.mat) ? MATS[P.mat] : MATS.dc01;
    const th = num(P.t, 1.5, 0.5, 4), A = num(P.ang, 90, 20, 150) * D2R, V = num(P.vr, 8, 4, 16) * th, R = mt.c * V, nb = pt.s.length;
    const din = clamp((0.65 + 0.5 * Math.log10(R / th)) / 2, 0.25, 0.5), K = P.kmode === "man" ? num(P.k, 0.4, 0.2, 0.5) : din;
    const ossb = Math.tan(A / 2) * (R + th), ba = A * (R + K * th), bd = 2 * ossb - ba, flat = pt.d.reduce((a, b) => a + b, 0) - nb * bd;
    const seg = pt.d.map((d, i) => d - ossb * ((i > 0 ? 1 : 0) + (i < nb ? 1 : 0))), rh = R * mt.sy / (mt.E * th), Ks = clamp(4 * rh ** 3 - 3 * rh + 1, 0.5, 1);
    return { pt, mt, th, A, V, R, nb, din, K, ossb, ba, bd, flat, seg, sg: pt.s, Ks, ai: A / Ks, F: 1.42 * mt.rm * (W / 1000) * th * th / V, bad: seg.some((s) => s < 0.5 * V), neg: seg.some((s) => s < 0), mass: flat * W * th * mt.rho / 1000 };
  }
  // профилийн төв шугам: шулуун хэсэг + нугалаасын бүс (хавтгай үед BA урттай шулуун, φ өнцөгт нум) — φ_k = ph[k]
  function prof(c) {
    let x = 0, y = 0, th = 0, n = 0; const rc = c.R + c.th / 2, rn = c.R + c.K * c.th;
    const push = (a) => { if (n < NPM) { PX[n] = x; PY[n] = y; PA[n] = a; n++; } };
    push(0);
    for (let i = 0; i < c.seg.length; i++) {
      const s = Math.max(0.2, c.seg[i]); x += Math.cos(th) * s; y += Math.sin(th) * s; push(th);
      if (i >= c.nb) continue;
      const d = c.sg[i], f = ph[i], rest = Math.max(0, (c.ba - f * rn) / 2);
      x += Math.cos(th) * rest; y += Math.sin(th) * rest; push(th);
      const cx = x - d * rc * Math.sin(th), cy = y + d * rc * Math.cos(th);
      for (let m = 1; m <= 8; m++) { const a = th + d * f * m / 8; x = cx + d * rc * Math.sin(a); y = cy - d * rc * Math.cos(a); if (m === 4) MID[i] = n; push(a); }
      th += d * f; x += Math.cos(th) * rest; y += Math.sin(th) * rest; push(th);
    }
    return n;
  }

  /* ---- 3D: нугалах пресс (V матриц, пуансон), шалгах ширээ, хавтгай бэлдэц, үүрлэлтийн хуудас ---- */
  const pg = new T.Group(); pg.scale.setScalar(S); pg.position.set(-3.2, 0, 0); X.g.add(pg);
  const DT = 180, fr = own(X, "#334155", { r: 0.6, m: 0.3 }), tl = own(X, "#64748b", { m: 0.75, r: 0.3 });
  const addp = (o, x, y, z, par = pg) => { o.position.set(x, y, z); par.add(o); return o; };
  addp(new T.Mesh(boxG(360, 120, 260), fr), 0, 0, 0);
  for (const x of [-170, 170]) addp(new T.Mesh(boxG(24, 440, 220), fr), x, 0, 0);
  const dL = addp(new T.Mesh(boxG(70, 60, 240), tl), 0, 120, 0), dR = addp(new T.Mesh(boxG(70, 60, 240), tl), 0, 120, 0);
  const shG = new T.CylinderGeometry(3, 3, 240, 16); shG.rotateX(Math.PI / 2);
  const sL = addp(new T.Mesh(shG, tl), 0, DT - 3, 0), sR = addp(new T.Mesh(shG, tl), 0, DT - 3, 0);
  X.tag(dL, "V матриц (доод багаж)"); X.tag(dR, "V матриц (доод багаж)");
  const pun = new T.Group(); pg.add(pun);
  addp(new T.Mesh(boxG(300, 50, 200), fr), 0, 150, 0, pun); addp(new T.Mesh(boxG(14, 140, 230), tl), 0, 10, 0, pun);
  const tip = addp(new T.Mesh(new T.BoxGeometry(14, 14, 230), tl), 0, 10, 0, pun); tip.rotation.z = Math.PI / 4; tip.scale.set(0.7, 0.7, 1);
  X.tag(pun, "Пуансон (дээд багаж), R ≈ 1 мм");
  const geo = new T.BufferGeometry(), pos = new Float32Array((NPM * 4 + 8) * 3), idx = [], E0 = NPM * 4, E1 = E0 + 4;
  geo.setAttribute("position", new T.BufferAttribute(pos, 3));
  const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d); quad(E0, E0 + 1, E0 + 3, E0 + 2); quad(E1, E1 + 1, E1 + 3, E1 + 2);
  for (let k = 0; k < NPM - 1; k++) { const a = k * 4, b = a + 4; quad(a, b, b + 2, a + 2); quad(a + 1, a + 3, b + 3, b + 1); quad(a, a + 1, b + 1, b); quad(a + 2, b + 2, b + 3, a + 3); }
  geo.setIndex(idx);
  const outer = new T.Group(), inner = new T.Group(); pg.add(outer); outer.add(inner);
  const partM = own(X, "#9ca3af", { m: 0.7, r: 0.35, flat: true, side: true }), part = new T.Mesh(geo, partM); part.frustumCulled = false; inner.add(part);
  X.tag(part, "Хуудас металл эд анги");
  const [bc, bx] = (() => { const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 256; return [cv, cv.getContext("2d")]; })(), btex = new T.CanvasTexture(bc); btex.encoding = T.sRGBEncoding;
  const blank = addp(new T.Mesh(new T.BoxGeometry(1, 1, 1), own(X, "#a8b0bb", { m: 0.6, r: 0.4 })), -40, 0, 250), btop = addp(new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: btex, transparent: true, toneMapped: false })), -40, 0, 250);
  btop.rotation.x = -Math.PI / 2; X.tag(blank, "Хавтгай бэлдэц (задлалт)");
  const ng = new T.Group(); ng.scale.setScalar(0.0016); ng.position.set(3.4, 0.02, 0.2); X.g.add(ng);
  X.tag(addp(new T.Mesh(boxG(2500, 4, 1250), own(X, "#475569", { m: 0.6, r: 0.5 })), 0, 0, 0, ng), "Хуудас 2500 × 1250 мм");
  const nim = imesh(X, new T.BoxGeometry(1, 1, 1), own(X, "#e2e8f0", { m: 0.5, r: 0.4 }), NI, ng); for (let i = 0; i < NI; i++) hide(nim, i);
  const sc = stand(X, 2.3, 1.5, 0.4, { px: 768 }); X.add(sc.g, 3.4, 0, -1.9, -0.25);
  const cNa = X.col("#cbd5e1"), cNb = X.col("#93c5fd");

  function fillGeo(c) {
    const n = prof(c), h = c.th / 2, z0 = -W / 2, z1 = W / 2;
    const wr = (v, x, y, z) => { pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; };
    for (let k = 0; k < n; k++) { const nx = -Math.sin(PA[k]) * h, ny = Math.cos(PA[k]) * h, x = PX[k], y = PY[k], v = k * 4; wr(v, x + nx, y + ny, z0); wr(v + 1, x - nx, y - ny, z0); wr(v + 2, x + nx, y + ny, z1); wr(v + 3, x - nx, y - ny, z1); }
    for (let q = 0; q < 4; q++) { for (let e = 0; e < 3; e++) { pos[(E0 + q) * 3 + e] = pos[q * 3 + e]; pos[(E1 + q) * 3 + e] = pos[((n - 1) * 4 + q) * 3 + e]; } }
    geo.attributes.position.needsUpdate = true; geo.setDrawRange(0, 12 + (n - 1) * 24); return n;
  }
  function pose(c, n) {
    if (anim) {
      const k = anim.k, m = MID[k], dep = (c.V / 2) * Math.tan(ph[k] / 2);
      outer.position.set(0, DT + c.th / 2 - dep, 0); outer.scale.y = c.sg[k] < 0 ? -1 : 1; inner.rotation.z = -PA[m]; part.position.set(-PX[m], -PY[m], 0);
      pun.position.y = DT + c.th - dep + anim.up;
    } else {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9; for (let k = 0; k < n; k++) { x0 = Math.min(x0, PX[k]); x1 = Math.max(x1, PX[k]); y0 = Math.min(y0, PY[k]); }
      outer.position.set(330, 0, 0); outer.scale.y = 1; inner.rotation.z = 0; part.position.set(-(x0 + x1) / 2, -y0 + c.th / 2, 0); pun.position.y = DT + c.th + 70;
    }
  }
  function blankDraw(c) {
    blank.scale.set(c.flat, c.th, W); btop.scale.set(c.flat, W, 1); btop.position.y = c.th + 0.3;
    const W2 = bc.width, H2 = bc.height; bx.clearRect(0, 0, W2, H2); bx.strokeStyle = "#1e293b"; bx.lineWidth = 4; bx.setLineDash([18, 12]);
    let x = 0; for (let i = 0; i < c.nb; i++) { x += Math.max(0, c.seg[i]) + c.ba / 2; const px = x / c.flat * W2; bx.beginPath(); bx.moveTo(px, 0); bx.lineTo(px, H2); bx.stroke(); x += c.ba / 2; }
    bx.setLineDash([]); txt(bx, `L = ${nf(c.flat, 2)} мм`, W2 / 2, H2 / 2, { f: F(64), c: "#0f172a", a: "center" }); btex.needsUpdate = true;
  }
  function nest(c) {
    const g = num(P.gap, 5, 1, 30), a = c.flat + g, b = W + g, Wd = SH[0] - 2 * MRG + g, Hd = SH[1] - 2 * MRG + g, rot = !!P.rot;
    const c0 = Math.floor(Wd / a), r0 = Math.floor(Hd / b), r1 = Math.floor(Hd / a); let best = { n: 0, k: 0, k2: 0 };
    for (let k = 0; k <= c0; k++) { const k2 = rot ? Math.max(0, Math.floor((Wd - k * a) / b)) : 0, n = k * r0 + k2 * r1; if (n > best.n) best = { n, k, k2 }; }
    let i = 0;
    for (let cx = 0; cx < best.k; cx++) for (let ry = 0; ry < r0; ry++) if (i < NI) { put(nim, i, MRG + cx * a + c.flat / 2 - 1250, 4, MRG + ry * b + W / 2 - 625, c.flat, c.th * 8, W); nim.setColorAt(i++, cNa); }
    for (let cx = 0; cx < best.k2; cx++) for (let ry = 0; ry < r1; ry++) if (i < NI) { put(nim, i, MRG + best.k * a + cx * b + W / 2 - 1250, 4, MRG + ry * a + c.flat / 2 - 625, W, c.th * 8, c.flat); nim.setColorAt(i++, cNb); }
    for (; i < NI; i++) hide(nim, i); nim.instanceMatrix.needsUpdate = true; if (nim.instanceColor) nim.instanceColor.needsUpdate = true;
    const sheetKg = SH[0] * SH[1] * c.th * c.mt.rho / 1e6;
    return { n: best.n, k: best.k, k2: best.k2, u: best.n * c.flat * W / (SH[0] * SH[1]), cost: best.n ? sheetKg * c.mt.pr / best.n : NaN, g };
  }
  function chartDin() { const pts = []; for (let x = 0.3; x <= 6.01; x += 0.15) pts.push([+x.toFixed(2), +clamp((0.65 + 0.5 * Math.log10(x)) / 2, 0.25, 0.5).toFixed(4)]); X.plotSet(0, pts); X.plotSet(1, tests.slice().sort((a, b) => a[0] - b[0])); }
  function drawScr(c) {
    sc.scr.set((cx, W2, H2) => {
      txt(cx, `${c.pt.n} · ${c.mt.n}`, 24, 34, { f: F(24), mw: W2 - 48 });
      const L2 = [["T / V / R", `${nf(c.th, 2)} / ${nf(c.V, 1)} / ${nf(c.R, 2)} мм`], ["K (DIN 6935 / хэрэглэсэн)", `${nf(c.din, 3)} / ${nf(c.K, 3)}`], ["OSSB · BA · BD", `${nf(c.ossb, 2)} · ${nf(c.ba, 2)} · ${nf(c.bd, 2)} мм`],
        ["Хавтгай урт L", `${nf(c.flat, 2)} мм`], ["Пресс хүч (L = 120 мм)", `${nf(c.F, 1)} кН`], ["Уян буцалт K_s → нугалах", `${nf(c.Ks, 4)} → ${nf(c.ai / D2R, 1)}°`], ["Үүрлэлт", nr ? `${nr.n} ш · ${nf(nr.u * 100, 1)} %` : "—"]];
      L2.forEach(([a, b], i) => { const y = 84 + i * 50; txt(cx, a, 24, y, { f: F(21, 600), c: "#94a3b8" }); txt(cx, b, W2 - 24, y, { f: F(23), a: "right" }); });
      if (c.bad || c.neg) txt(cx, c.neg ? "Фланц сөрөг — хэмжээс боломжгүй" : `Фланц < V/2 (${nf(c.V / 2, 1)} мм) — матрицад тулахгүй`, 24, H2 - 22, { f: F(20), c: "#f87171", mw: W2 - 48 });
    });
  }
  function refresh(keep) {
    cur = calc(); partM.color.copy(X.col(cur.mt.col));
    if (!anim) { if (view === "flat") ph.fill(0); else for (let i = 0; i < 4; i++) ph[i] = i < cur.nb ? cur.A : 0; }
    const n = fillGeo(cur); pose(cur, n); blankDraw(cur);
    dL.position.x = -cur.V / 2 - 35; dR.position.x = cur.V / 2 + 35; sL.position.x = -cur.V / 2; sR.position.x = cur.V / 2;
    if (!keep) { nr = null; for (let i = 0; i < NI; i++) hide(nim, i); nim.instanceMatrix.needsUpdate = true; }
    drawScr(cur);
  }
  const rowOf = (tag, extra, c = cur) => X.row([tag, +c.th.toFixed(2), +c.R.toFixed(2), +c.K.toFixed(3), +c.flat.toFixed(2), +c.bd.toFixed(3), +c.F.toFixed(1), extra]);

  return {
    title: "Хуудас металл: K-фактор ба задлалт, агаарын нугалалтын дараалал, үүрлэлт (nesting)",
    goal: "Хуудас металл эд ангийн (L, U, Z, Ω профиль) <b>хавтгай задлалтыг</b> K-фактороор (DIN 6935) тооцож, <b>агаарын нугалалтын</b> V матриц, дотор радиус, пресс хүч, уян буцалтыг тодорхойлох; туршилтын нугалалтаар <b>K-г хэмжиж</b> онолтой харьцуулах; бэлдэцийг 2500 × 1250 мм хуудсанд <b>үүрлэж</b> ашиглалт ба өртгийг гаргах.",
    kit: ["Нугалах пресс (press brake), V матриц 6–12·T, пуансон", "DC01, AlMg3, 1.4301 хуудас 0.5–4 мм", "Штангенциркуль (0.02 мм), угломер", "Үүрлэлтийн программ (2 шатны гильотин)"],
    theory: "<p><b>Задлалт</b> (гадна хэмжээсээр): OSSB = tan(A/2)·(R + T); BA = A·(R + K·T) (A — рад); BD = 2·OSSB − BA; L<sub>хавтгай</sub> = ΣD<sub>i</sub> − n·BD. <b>DIN 6935:</b> k = 0.65 + 0.5·lg(R/T) (R/T &lt; 5), K = k/2 (0.25…0.5). Саармаг давхарга нь нугалаасын дотор тал руу шилжинэ.</p>" +
      "<p><b>Агаарын нугалалт:</b> дотор радиус матрицын нээлтээр тогтоно R ≈ c·V (ган ≈ 0.16, хөнгөн цагаан ≈ 0.13, зэвэрдэггүй ≈ 0.21 — сургалтын утга). Хүч F = 1.42·R<sub>m</sub>·L·T²/V (кН; L — м). Фланц ≥ V/2 байх ёстой. <b>Уян буцалт:</b> K<sub>s</sub> = 4(Rσ<sub>y</sub>/ET)³ − 3(Rσ<sub>y</sub>/ET) + 1, нугалах өнцөг A<sub>i</sub> = A/K<sub>s</sub>.</p>" +
      "<p><b>K хэмжих:</b> L<sub>0</sub> = 100 мм бэлдэцийг 90° нугалж a, b гадна фланцыг хэмжинэ: BD = a + b − L<sub>0</sub>, K = ((2·OSSB − BD)/(π/2) − R)/T. <b>Үүрлэлт:</b> бэлдэц + зай g-г багана/мөрөөр (0° ба 90° хослол) байрлуулж ашиглалт η = n·A<sub>бэлдэц</sub>/A<sub>хуудас</sub>.</p>",
    safety: "Нугалах прессийн ажлын бүсэд гараа бүү оруул: гэрлийн хаалт (light curtain), хоёр гарын удирдлага ба хөлийн дөрөөг ажиллуул (ISO 12100, EN 12622). Хурц ирмэгтэй хуудсыг зүсэлтэд тэсвэртэй бээлийтэй барина; том хуудсыг хоёулаа өргөнө.",
    steps: ["Эд анги, материал, T-г сонгож хавтгай задлалтыг тооцно", "Нугалах дарааллыг гүйцэтгэж хэлбэрийг шалгана", "Туршилтын нугалалтаар K-г хэмжинэ", "Өөр R/T-д дахин хэмжиж DIN 6935-тай харьцуулна", "Бэлдэцийг хуудсанд үүрлэнэ", "Эргүүлэлт ба зайг тааруулж ашиглалтыг ≥ 75 % болгоно"],
    params: [
      { k: "part", n: "Эд анги", opts: Object.entries(PARTS).map(([k, v]) => [k, v.n]), v: "U" },
      { k: "mat", n: "Материал", opts: Object.entries(MATS).map(([k, v]) => [k, v.n]), v: "dc01" },
      { k: "t", n: "Зузаан T", u: "мм", min: 0.5, max: 4, step: 0.1, v: 1.5 },
      { k: "ang", n: "Нугалах өнцөг A", u: "°", min: 30, max: 135, step: 5, v: 90 },
      { k: "vr", n: "V матрицын нээлт", u: "×T", min: 6, max: 12, step: 1, v: 8 },
      { k: "kmode", n: "K-фактор", opts: [["din", "DIN 6935-аар"], ["man", "Гараар оруулах"]], v: "din" },
      { k: "k", n: "K (гараар)", min: 0.25, max: 0.5, step: 0.01, v: 0.33 },
      { k: "gap", n: "Үүрлэх зай g", u: "мм", min: 2, max: 20, step: 1, v: 6 },
      { k: "rot", n: "90° эргүүлэлт зөвшөөрөх", bool: true, v: true },
    ],
    actions: [{ k: "bend", n: "Нугалах (дарааллаар)", pri: true, icon: "play" }, { k: "flat", n: "Хавтгай задлах", icon: "eye" }, { k: "ktest", n: "Туршилтын нугалалт (K)", icon: "search" }, { k: "nest", n: "Үүрлэх (nesting)", icon: "board" }],
    chart: { x: "R/T", y: "K-фактор", type: "both", series: [{ n: "DIN 6935", c: "#2563eb" }, { n: "Туршилт", c: "#ef4444" }], yr: [0.2, 0.55] },
    cols: ["Ажил", "T, мм", "R, мм", "K", "L хавтгай, мм", "BD, мм", "F, кН", "Тэмдэглэл"],
    view: { pos: [-0.4, 4.6, 8.2], target: [0, 1.2, 0] },
    reset() { seed = newSeed(); tn = 0; anim = null; view = "fold"; tests.length = 0; flatDone = bendDone = false; X.result(null); refresh(); chartDin(); },
    onParam(k) {
      if (k === "gap" || k === "rot") { if (nr) nr = nest(cur); drawScr(cur); return; }
      if (anim) { anim = null; X.act("bend", { disabled: false }); } refresh();
    },
    onAction(k) {
      const c = cur;
      if (k === "flat") { anim = null; view = view === "flat" ? "fold" : "flat"; refresh(true); if (view === "flat") { rowOf("Хавтгай задлалт", `${c.pt.n}: ${c.pt.d.join("+")} − ${c.nb}×BD`); flatDone = true; X.step(0); X.result(`<b>${c.pt.n}:</b> ΣD = ${c.pt.d.reduce((a, b) => a + b, 0)} мм, ${c.nb} нугалаас × BD ${nf(c.bd, 3)} мм → <b>L = ${nf(c.flat, 2)} мм</b> (K ${nf(c.K, 3)}, R ${nf(c.R, 2)} мм). Бэлдэцийн масс ${nf(c.mass, 1)} г.${c.bad ? " <b>Анхаар:</b> зарим фланц V/2-оос богино — өөр V сонго." : ""}`); } }
      else if (k === "bend") {
        if (c.neg) { X.note("Фланц сөрөг урттай — өнцөг/радиусыг багасга", true); return; }
        view = "fold"; ph.fill(0); anim = { k: 0, t: 0, up: 60 }; X.act("bend", { disabled: true });
      } else if (k === "ktest") {
        const r = rng(seed + 977 * ++tn), A = Math.PI / 2, ossb = c.R + c.th, Kt = clamp(c.din * (1 + 0.1 * (r() - 0.5)) + 0.008 * r.g(), 0.22, 0.5), bd = 2 * ossb - A * (c.R + Kt * c.th);
        const a = Math.round(((100 + bd) / 2 + 0.02 * r.g()) * 50) / 50, b = Math.round(((100 + bd) / 2 + 0.02 * r.g()) * 50) / 50, bdm = a + b - 100, Km = ((2 * ossb - bdm) / A - c.R) / c.th;
        tests.push([+(c.R / c.th).toFixed(3), +Km.toFixed(4)]); if (tests.length > 40) tests.shift(); chartDin();
        X.row(["K туршилт (90°, L₀ = 100)", +c.th.toFixed(2), +c.R.toFixed(2), +Km.toFixed(3), 100, +bdm.toFixed(3), +c.F.toFixed(1), `a = ${nf(a, 2)}, b = ${nf(b, 2)} мм`]);
        const rts = new Set(tests.map((q) => q[0].toFixed(1))); X.step(2); if (rts.size >= 2) X.step(3);
        X.result(`<b>Туршилт ${tn}:</b> a = ${nf(a, 2)}, b = ${nf(b, 2)} мм → BD = ${nf(bdm, 3)} мм → <b>K = ${nf(Km, 3)}</b> (R/T = ${nf(c.R / c.th, 2)}; DIN 6935: ${nf(c.din, 3)}, зөрүү ${nf((Km - c.din) / c.din * 100, 1)} %). Хэмжилтийн ±0.02 мм алдаа K-д ±${nf(0.04 / (Math.PI / 2) / c.th, 3)} нөлөөлнө — зузаан хуудсаар хэмжвэл нарийвчлал өснө.`);
      } else if (k === "nest") {
        nr = nest(c); drawScr(c); X.step(4); if (nr.u >= 0.75) X.step(5);
        rowOf("Үүрлэлт", `${nr.n} ш/хуудас (${nr.k}×0° + ${nr.k2}×90° багана), η ${nf(nr.u * 100, 1)} %`);
        X.result(`<b>Үүрлэлт:</b> бэлдэц ${nf(c.flat, 1)} × ${W} мм, зай ${nr.g} мм → <b>${nr.n} ш</b> хуудсанд, ашиглалт <b>${nf(nr.u * 100, 1)} %</b>, нэг ширхэгийн материалын өртөг ≈ ${grp(nr.cost)} ₮ (${c.mt.n}). ${nr.u < 0.75 ? "Ашиглалт бага — эргүүлэлтийг зөвшөөрөх, зайг лазерын зүсэлтийн өргөн + 1–2 мм хүртэл багасгах эсвэл бэлдэцийг хослуулж (common-line) үүрл." : "Сайн ашиглалт."}`);
      }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!anim || !cur) return;
      const c = cur, k = anim.k; anim.t += dt / 1.8; const t = anim.t;
      if (t < 0.25) { anim.up = 60 * (1 - ease(t / 0.25)); ph[k] = 0; }
      else if (t < 0.8) { anim.up = 0; ph[k] = c.ai * ease((t - 0.25) / 0.55); }
      else if (t < 1) { ph[k] = lerp(c.ai, c.A, ease((t - 0.8) / 0.2)); anim.up = 70 * ease((t - 0.8) / 0.2); }
      else { ph[k] = c.A; anim.k++; anim.t = 0; anim.up = 60; if (anim.k >= c.nb) { anim = null; X.act("bend", { disabled: false }); bendDone = true; X.step(1);
        rowOf("Нугалалт", `${c.nb} нугалаас, A ${nf(c.A / D2R, 0)}° (нугалах ${nf(c.ai / D2R, 1)}°)`);
        X.result(`<b>Нугалалт дууслаа:</b> ${c.nb} нугалаас, V = ${nf(c.V, 1)} мм, R ≈ ${nf(c.R, 2)} мм, хүч ${nf(c.F, 1)} кН. Уян буцалтын улмаас ${nf(c.ai / D2R, 1)}° хүртэл нугалж ${nf(c.A / D2R, 0)}° болгов. Ω ба U профилийн дараалал: эхлээд гадна фланц, дараа нь дотор — пуансон эд ангитай мөргөлдөхгүй байхыг шалга.`); } }
      const n = fillGeo(c); pose(c, n);
    },
    read() { const c = cur; if (!c) return []; return [["Хавтгай урт", nf(c.flat, 2), "мм"], ["K-фактор", nf(c.K, 3)], ["R / V", `${nf(c.R, 2)} / ${nf(c.V, 1)}`, "мм"], ["BD", nf(c.bd, 3), "мм"], ["Пресс хүч", nf(c.F, 1), "кН"], ["Үүрлэлт", nr ? `${nr.n} ш · ${nf(nr.u * 100, 1)} %` : "—"]]; },
    busy: () => !!anim,
    snap: () => ({ seed, tn, tests: tests.slice(-20) }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; tn = clamp(+s.tn | 0, 0, 999);
      if (Array.isArray(s.tests)) { tests.length = 0; for (const q of s.tests.slice(-20)) if (Array.isArray(q)) tests.push([num(q[0], 1, 0, 20), num(q[1], 0.3, 0, 1)]); chartDin(); }
      if (!anim) refresh(true);
    },
    dispose() { btex.dispose(); },
  };
};

/* ======================= ergo — бүтээгдэхүүний эргономик: перцентиль, бариул, атгах хүч ======================= */
M.ergo = (X) => {
  const P = X.p, S = 0.016, NPOP = 3000;
  // ISO 7250-1 хэмжээс, насанд хүрэгчид (сургалтын утга): HL — гарын урт, HB — алганы өргөн (мм), F — атгах хүчний дээд утга MVC (Н); [μ, σ]
  const POP = { m: { HL: [186, 9.5], HB: [86, 4.6], F: [430, 85] }, f: { HL: [172, 8.5], HB: [76, 4.2], F: [255, 58] } };
  const SEXN = { m: "эрэгтэй", f: "эмэгтэй" }, DUTY = { occ: [0.5, "үе үе (≤ 1/5 мин)"], freq: [0.3, "давтамжтай (≥ 2/мин)"], cont: [0.15, "удаан барих (> 1 мин)"] };
  const FL = [0.96, 1, 0.95, 0.78], PH = [0.245, 0.15, 0.1], THB = [0.2, 0.16, 0.12];
  let H = null, seed = 1, cl = 0.42, gripT = 0, hold = false, gF = 0, peak = 0, sweep = -1, sample = null, sKey = "", wrapF = 0, wrapT = 0, gapA = 0, best = null; const tested = new Set(), CP = new Float32Array(16 * 3);
  const person = () => { const sx = P.sex === "f" ? "f" : "m", p = Math.round(num(P.pct, 50, 1, 99)), z = zInv(p / 100), Q = POP[sx]; return { sx, p, HL: Q.HL[0] + z * Q.HL[1], HB: Q.HB[0] + z * Q.HB[1], F: Q.F[0] + z * Q.F[1] }; };
  const dEq = (d = num(P.d, 34, 15, 70)) => d * (P.shape === "oval" ? 1.15 : 1);
  const dOpt = (HL) => 0.197 * HL + (P.glove ? 4 : 0), fD = (HL, D) => Math.exp(-(((D - dOpt(HL)) / 16) ** 2));
  const shapeF = (HB) => P.shape === "oval" ? 1.04 : P.shape === "groove" ? (Math.abs(HB - 82) <= 5 ? 1.06 : 0.9) : 1;
  const fmax = (h, D) => h.F * fD(h.HL, D) * shapeF(h.HB) * (P.glove ? 0.85 : 1);
  const duty = () => DUTY[has(DUTY, P.duty) ? P.duty : "freq"];
  function popS() {
    const key = seed + "|" + P.tgt; if (sample && sKey === key) return sample;
    const r = rng(seed ^ 0x77e1), t = P.tgt; sample = [];
    for (let i = 0; i < NPOP; i++) { const Q = POP[t === "mix" ? (i & 1 ? "f" : "m") : t === "f" ? "f" : "m"], z1 = r.g(), z2 = r.g(), z3 = r.g();
      sample.push({ HL: Q.HL[0] + z1 * Q.HL[1], HB: Q.HB[0] + (0.7 * z1 + 0.71 * z2) * Q.HB[1], F: Math.max(40, Q.F[0] + (0.5 * z1 + 0.87 * z3) * Q.F[1]) }); }
    sKey = key; return sample;
  }
  function accom(D) {
    const s = popS(), Lh = num(P.lh, 110, 60, 170), du = duty()[0], Fr = num(P.fr, 60, 5, 300), gl = P.glove ? 8 : 0; let a = 0, b = 0, c = 0, all = 0;
    for (const h of s) { const okD = Math.abs(D - dOpt(h.HL)) <= 5.2, okL = h.HB + gl + 10 <= Lh, okF = Fr <= du * fmax(h, D); a += okD; b += okF; c += okL; all += okD && okF && okL; }
    const n = s.length || 1; return { d: 100 * a / n, f: 100 * b / n, l: 100 * c / n, all: 100 * all / n };
  }

  /* ---- 3D: гар өрөм, бариул (lathe, даралтын өнгө), гарын загвар (InstancedMesh) ---- */
  const dg = new T.Group(); dg.scale.setScalar(S); dg.position.set(-0.9, 0.7, 0); X.g.add(dg);
  const shell = own(X, "#f59e0b", { r: 0.5 }), dark = own(X, "#1f2937", { r: 0.6 }), steel = own(X, "#cbd5e1", { m: 0.85, r: 0.25 });
  const body = new T.Mesh(boxG(170, 62, 56), shell), chuck = X.cyl(15, 18, 42, steel), bit = X.cyl(3, 3, 70, steel), batt = X.rbox(92, 40, 74, 6, dark);
  chuck.rotation.z = bit.rotation.z = -Math.PI / 2; dg.add(body, chuck, bit, batt); batt.position.set(5, -40, 0);
  const trig = new T.Mesh(boxG(10, 22, 12), dark); dg.add(trig); X.tag(trig, "Гох (trigger)"); X.tag(body, "Гар өрөм — их бие"); X.tag(batt, "Батарей 18 В");
  const hM = own(X, "#ffffff", { vc: true, r: 0.7 }), hMesh = new T.Mesh(new T.BufferGeometry(), hM); dg.add(hMesh); X.tag(hMesh, "Бариул — даралтын тархалт өнгөөр");
  const skin = own(X, "#e0ac82", { r: 0.75 }), fim = imesh(X, new T.CylinderGeometry(1, 1, 1, 12), skin, 15, dg), jim = imesh(X, new T.SphereGeometry(1, 12, 10), skin, 19, dg);
  const palm = new T.Mesh(new T.SphereGeometry(0.5, 20, 14), skin), arm = new T.Mesh(new T.CylinderGeometry(30, 26, 160, 16), skin); arm.rotation.x = Math.PI / 2; dg.add(palm, arm);
  const heat = pal(X, ["#f8fafc", "#fde68a", "#f97316", "#dc2626"]), sc = stand(X, 2.3, 1.6, 0.45, { px: 768 }); X.add(sc.g, 3.1, 0, -0.8, -0.4);
  const g10 = gate(10);

  function buildHandle() {
    const Lh = num(P.lh, 110, 60, 170), R0 = num(P.d, 34, 15, 70) / 2, pit = 86 / 4, pts = [];
    for (let i = 0; i <= 40; i++) { const y = Lh * i / 40, ph = (y - (Lh - 12 - pit / 2)) / pit, gr = P.shape === "groove" && y < Lh - 10 && y > Lh - 12 - 4 * pit ? 1.8 * (0.5 + 0.5 * Math.cos(TAU * ph)) : 0; pts.push(new T.Vector2(Math.max(4, R0 - gr), y)); }
    const g = new T.LatheGeometry(pts, 28); g.setAttribute("color", new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.95), 3));
    hMesh.geometry.dispose(); hMesh.geometry = g; hMesh.scale.x = P.shape === "oval" ? 1.3 : 1;
    body.position.set(-30, Lh, 0); chuck.position.set(140, Lh + 31, 0); bit.position.set(182, Lh + 31, 0);
  }
  function handPose(c) {
    const h = H || person(), D = dEq(), gl = P.glove ? 1.6 : 0, rf = 0.1 * h.HB + gl, rho = D / 2 + rf, rc = rho + (1 - c) * 30, Lh = num(P.lh, 110, 60, 170), pit = h.HB / 4 + (P.glove ? 2 : 0);
    let ii = 0, jj = 0, cp = 0;
    const joint = (x, y, z, r) => put(jim, jj++, x, y, z, r, r, r);
    const contact = (th, y) => { if (cp < 16) { CP[cp * 3] = (D / 2) * Math.cos(th) * (P.shape === "oval" ? 1.3 : 1); CP[cp * 3 + 1] = y; CP[cp * 3 + 2] = (D / 2) * Math.sin(th); cp++; } };
    for (let k = 0; k < 4; k++) {
      const y = Lh - 12 - (k + 0.5) * pit; let th = Math.PI - 0.35, x0 = rc * Math.cos(th), z0 = rc * Math.sin(th), tot = 0; joint(x0, y, z0, rf * 1.05);
      for (let q = 0; q < 3; q++) { const l = PH[q] * h.HL * FL[k], d = 2 * Math.asin(Math.min(0.999, l / (2 * rc))); contact(th - d / 2, y); th -= d; tot += d; const x1 = rc * Math.cos(th), z1 = rc * Math.sin(th);
        link(fim, ii++, x0, y, z0, x1, y, z1, rf * (1 - 0.08 * q)); joint(x1, y, z1, rf * (0.94 - 0.08 * q)); x0 = x1; z0 = z1; }
      if (k === 1) wrapF = tot;
    }
    { const y = Lh + 3, rt = rc + 3; let th = Math.PI + 0.35, x0 = rt * Math.cos(th), z0 = rt * Math.sin(th), tot = 0; joint(x0, y, z0, rf * 1.15);
      for (let q = 0; q < 3; q++) { const l = THB[q] * h.HL, d = 2 * Math.asin(Math.min(0.999, l / (2 * rt))); contact(th + d / 2, y); th += d; tot += d; const x1 = rt * Math.cos(th), z1 = rt * Math.sin(th);
        link(fim, ii++, x0, y, z0, x1, y, z1, rf * (1.12 - 0.08 * q)); joint(x1, y, z1, rf * (1.05 - 0.08 * q)); x0 = x1; z0 = z1; }
      wrapT = tot; }
    gapA = TAU - 0.7 - wrapF - wrapT;
    const py = Lh - 12 - 2 * pit, pz = 0.34 * rho - 0.21 * h.HL;
    palm.position.set(-rho - 6 - (1 - c) * 22, py, pz); palm.scale.set(28 + gl * 2, h.HB * 1.05 + (P.glove ? 8 : 0), 0.46 * h.HL);
    arm.position.set(palm.position.x - 6, py - 10, pz - 0.2 * h.HL - 80);
    fim.instanceMatrix.needsUpdate = true; jim.instanceMatrix.needsUpdate = true;
    trig.position.set(D / 2 * (P.shape === "oval" ? 1.3 : 1) + 2 - 5 * clamp(gF / 120, 0, 1), Lh - 30, -6);
  }
  function press() {
    const g = hMesh.geometry, pa = g.attributes.position?.array, ca = g.attributes.color?.array; if (!pa || !ca) return;
    const s = gF / Math.max(60, fmax(H || person(), dEq())), sg2 = 2 * 9 * 9;
    for (let v = 0, n = pa.length / 3; v < n; v++) {
      let p = 0; const x = pa[v * 3] * hMesh.scale.x, y = pa[v * 3 + 1], z = pa[v * 3 + 2];
      for (let k = 0; k < 15; k++) { const dx = x - CP[k * 3], dy = y - CP[k * 3 + 1], dz = z - CP[k * 3 + 2]; p += Math.exp(-(dx * dx + dy * dy + dz * dz) / sg2); }
      const c = heat(clamp(p * s * 0.9, 0, 1)); ca[v * 3] = c.r; ca[v * 3 + 1] = c.g; ca[v * 3 + 2] = c.b;
    }
    g.attributes.color.needsUpdate = true;
  }
  const wrapTxt = () => gapA < -0.15 ? "хуруу эрхийтэй давхацна" : gapA > 1.3 ? "хүрэлцэхгүй (бүдүүн)" : "тохиромжтой";
  function drawScr() {
    const h = person(), D = dEq(), Fm = fmax(h, D), Fr = num(P.fr, 60, 5, 300), du = duty(), a = accom(D);
    sc.scr.set((c, W, H) => {
      txt(c, `Туршигч: ${SEXN[h.sx]} P${h.p} · HL ${nf(h.HL, 0)} · HB ${nf(h.HB, 0)} мм`, 24, 34, { f: F(22), mw: W - 48 });
      const cx = 170, cy = 250, R = 120; c.lineWidth = 22; c.strokeStyle = "#1e293b"; c.beginPath(); c.arc(cx, cy, R, Math.PI * 0.75, Math.PI * 2.25); c.stroke();
      const fr = clamp(gF / 600, 0, 1); c.strokeStyle = gF > du[0] * Fm * 1.001 && hold ? "#22c55e" : "#38bdf8"; c.beginPath(); c.arc(cx, cy, R, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * fr)); c.stroke();
      const fq = clamp(Fr / 600, 0, 1), an = Math.PI * (0.75 + 1.5 * fq); c.strokeStyle = "#f87171"; c.lineWidth = 6; c.beginPath(); c.moveTo(cx + Math.cos(an) * (R - 26), cy + Math.sin(an) * (R - 26)); c.lineTo(cx + Math.cos(an) * (R + 26), cy + Math.sin(an) * (R + 26)); c.stroke();
      txt(c, `${Math.round(gF)} Н`, cx, cy - 6, { f: F(44), a: "center" }); txt(c, `оргил ${Math.round(peak)} Н`, cx, cy + 42, { f: F(20, 600), c: "#94a3b8", a: "center" });
      const L2 = [["D / D_opt", `${nf(D, 1)} / ${nf(dOpt(h.HL), 1)} мм`], ["F_max (энэ D)", `${Math.round(Fm)} Н`], ["Шаардлага / зөвшөөрөх", `${Fr} / ${Math.round(du[0] * Fm)} Н`], ["Ороолт", wrapTxt()], ["Хамралт D · F · L", `${nf(a.d, 0)} · ${nf(a.f, 0)} · ${nf(a.l, 0)} %`], ["Нийт хамралт", `${nf(a.all, 1)} %`]];
      L2.forEach(([k, v], i) => { const y = 96 + i * 62; txt(c, k, 330, y, { f: F(19, 600), c: "#94a3b8" }); txt(c, v, W - 22, y + 26, { f: F(23), a: "right", c: i === 5 ? (a.all >= 90 ? "#4ade80" : "#fbbf24") : "#e2e8f0", mw: W - 352 }); });
    });
  }
  function refresh() { H = person(); buildHandle(); handPose(cl); press(); skin.color.copy(X.col(P.glove ? "#334155" : "#e0ac82")); drawScr(); }
  function record() {
    const h = person(), D = dEq(), Fm = fmax(h, D), Fr = num(P.fr, 60, 5, 300), du = duty(), pct = Fr / Math.max(1, Fm) * 100, okF = pct <= du[0] * 100, okW = gapA >= -0.15 && gapA <= 1.3;
    X.row([`${SEXN[h.sx]} P${h.p}${P.glove ? " + бээлий" : ""}`, Math.round(h.HL), +num(P.d, 34, 15, 70).toFixed(0), Math.round(peak), Math.round(pct), wrapTxt(), okF && okW ? "Тохирно" : !okF ? "Хүч хүрэлцэхгүй" : "Диаметр тохирохгүй"]);
    tested.add(h.sx + (h.p <= 10 ? "lo" : h.p >= 90 ? "hi" : "mid")); X.step(0); if (tested.has("flo") && tested.has("mhi")) X.step(1); if (P.glove) X.step(3);
    if (h.sx === "f" && h.p <= 10 && okF && okW) X.step(5);
    X.result(`<b>${SEXN[h.sx]} P${h.p}</b> (HL ${nf(h.HL, 0)} мм): D = ${nf(D, 1)} мм (D<sub>opt</sub> ≈ ${nf(dOpt(h.HL), 1)}), атгах хүчний оргил <b>${Math.round(peak)} Н</b>. Ажлын хүч ${Fr} Н = <b>${Math.round(pct)} % MVC</b> (${du[1]} үед ≤ ${du[0] * 100} %) — ${okF ? "хангана" : "хэт их: хүчийг багасгах эсвэл D-г тааруулах"}. Ороолт: ${wrapTxt()}. ${P.glove ? "Бээлий атгах хүчийг ~15 % бууруулж, D<sub>opt</sub>-ийг ихэсгэнэ." : ""}`);
  }

  return {
    title: "Бүтээгдэхүүний эргономик: антропометрийн перцентиль, гар багажны бариул ба атгах хүч",
    goal: "Гар өрмийн <b>бариулын</b> диаметр, урт, хэлбэрийг хэрэглэгчдийн <b>антропометрийн перцентиль</b>-д (P5 эмэгтэй – P95 эрэгтэй) тааруулах: гарын хэмжээнээс <b>оновчтой диаметр</b>, хуруу ороолт, <b>атгах хүчний</b> (MVC) хамаарлыг хэмжиж, ажлын хүчийг %MVC-ээр үнэлэн, хүн амын <b>хамралтыг</b> ≥ 90 % болгох.",
    kit: ["Гар өрөм (18 В), солигдох бариул (Ø 15–70 мм)", "Атгах хүчний динамометр (Jamar төрлийн)", "ISO 7250-1 антропометрийн мэдээлэл (эрэгтэй, эмэгтэй)", "Ажлын бээлий (EN 388)"],
    theory: "<p><b>Перцентиль:</b> x<sub>p</sub> = μ + z<sub>p</sub>·σ (z<sub>5</sub> = −1.645, z<sub>95</sub> = 1.645). Хүйсийн холимог хүн ам хэвийн тархалт биш — дизайныг P5 эмэгтэй ба P95 эрэгтэйгээр хоёр талаас шалгана. Гарын хэмжээсүүд ISO 7250-1-ийн тодорхойлолтоор.</p>" +
      "<p><b>Хүчтэй атгалтын (power grip) оновчтой диаметр:</b> D<sub>opt</sub> ≈ 0.197·HL (гарын уртын ~20 %); атгах хүч D<sub>opt</sub>-оос хазайхад унана: F(D) = F<sub>MVC</sub>·exp(−((D − D<sub>opt</sub>)/16)²) (сургалтын загвар). Зууван огтлол эргэлтийн моментыг сайжруулна; хурууны хонхор зөвхөн тохирох гарын хэмжээнд ашигтай, бусдад даралтын цэг үүсгэнэ. Бариулын урт ≥ HB<sub>P95</sub> + 10 мм (бээлийтэй +8 мм).</p>" +
      "<p><b>Хүчний хязгаар</b> (EN 1005-3-ийн санаагаар, сургалтын утга): ажлын хүч ≤ 50 % MVC (үе үе), 30 % (давтамжтай), 15 % (удаан барих). Хамралт — seed-тэй 3000 хүний Монте-Карло түүвэр (HL, HB, F хамааралтай): D, хүч, урт гурвуулаа тохирох хувь.</p>",
    safety: "Атгах хүчний туршилтыг халаалтын дараа, 3 удаа 1 минутын завсарлагатай хийнэ; гар, бугуйны өвчтэй хүнд хамгийн их хүчний туршилт хийхгүй. Чичиргээтэй багажийг удаан барих нь Рейногийн хам шинж үүсгэж болно (ISO 5349).",
    steps: ["Туршигчийн атгах хүчийг динамометрээр хэмжинэ", "P5 эмэгтэй ба P95 эрэгтэйгээр туршина", "Диаметрийг шүүрдэж хамралтын муруйг гаргана", "Бээлийтэй нөхцөлийг шалгана", "Хүн амын нийт хамралтыг ≥ 90 % болгоно", "P5 эмэгтэйд хүч ба ороолт тохирсныг баталгаажуулна"],
    params: [
      { k: "sex", n: "Туршигч — хүйс", opts: [["f", "Эмэгтэй"], ["m", "Эрэгтэй"]], v: "f" },
      { k: "pct", n: "Туршигчийн перцентиль", u: "P", min: 1, max: 99, step: 1, v: 5 },
      { k: "d", n: "Бариулын диаметр D", u: "мм", min: 20, max: 60, step: 1, v: 30 },
      { k: "lh", n: "Бариулын урт", u: "мм", min: 70, max: 150, step: 2, v: 96 },
      { k: "shape", n: "Огтлолын хэлбэр", opts: [["cyl", "Цилиндр"], ["oval", "Зууван (1.3:1)"], ["groove", "Хурууны хонхортой"]], v: "cyl" },
      { k: "glove", n: "Ажлын бээлий", bool: true, v: false },
      { k: "fr", n: "Шаардлагатай атгах хүч", u: "Н", min: 10, max: 200, step: 5, v: 70 },
      { k: "duty", n: "Ажлын горим", opts: Object.entries(DUTY).map(([k, v]) => [k, v[1]]), v: "freq" },
      { k: "tgt", n: "Зорилтот хүн ам", opts: [["mix", "Холимог (50/50)"], ["m", "Эрэгтэй"], ["f", "Эмэгтэй"]], v: "mix" },
    ],
    actions: [{ k: "grip", n: "Атгах (дарж барина)", pri: true, hold: true, icon: "hand" }, { k: "sweep", n: "Диаметр шүүрдэх (хамралт)", icon: "chart" }, { k: "pair", n: "P5 эм. / P95 эр. бэлдэх", icon: "users" }],
    chart: { x: "Бариулын диаметр D, мм", y: "Хүн амын хамралт, %", type: "line", series: [{ n: "Диаметр тохирох", c: "#2563eb" }, { n: "Хүч хүрэлцэх", c: "#16a34a" }, { n: "Бүгд (D + хүч + урт)", c: "#dc2626" }], yr: [0, 100] },
    cols: ["Туршигч", "HL, мм", "D, мм", "F оргил, Н", "Ажлын хүч, % MVC", "Ороолт", "Дүгнэлт"],
    view: { pos: [0.4, 3.6, 6.2], target: [0, 1.9, 0] },
    reset() { seed = newSeed(); cl = 0.42; hold = false; gF = peak = 0; sweep = -1; best = null; tested.clear(); X.plotClear(); X.result(null); refresh(); },
    onParam(k) { if (k === "tgt") sample = null; refresh(); },
    onAction(k, down) {
      if (k === "grip") { if (down) { hold = true; gripT = 0; peak = 0; } else if (hold) { hold = false; record(); drawScr(); } }
      else if (k === "sweep") {
        const sd = [], sf = [], sa = []; best = null;
        for (let D = 20; D <= 60; D++) { const a = accom(dEq(D)); sd.push([D, +a.d.toFixed(1)]); sf.push([D, +a.f.toFixed(1)]); sa.push([D, +a.all.toFixed(1)]); if (!best || a.all > best.all) best = { D, all: a.all }; }
        X.plotSet(0, sd); X.plotSet(1, sf); X.plotSet(2, sa); X.step(2); const cur = accom(dEq()); if (cur.all >= 90 && P.tgt === "mix") X.step(4);
        X.result(`<b>Хамралт (${P.tgt === "mix" ? "холимог" : P.tgt === "f" ? "эмэгтэй" : "эрэгтэй"} хүн ам):</b> хамгийн их нийт хамралт <b>${nf(best.all, 1)} %</b> — D ≈ ${best.D} мм. Одоогийн D = ${num(P.d, 34, 15, 70)} мм: диаметр ${nf(cur.d, 0)} %, хүч ${nf(cur.f, 0)} %, урт ${nf(cur.l, 0)} %, нийт <b>${nf(cur.all, 1)} %</b>. Нэг диаметр бүх хүнд тохирохгүй тул ±5 мм завсар, хэд хэдэн хэмжээ (S/M/L) эсвэл зөөлөн бүрээс хэрэглэнэ.`);
      }
      else if (k === "pair") { const nx = P.sex === "f" ? ["m", 95] : ["f", 5]; X.setParam("sex", nx[0]); X.setParam("pct", nx[1]); refresh(); X.note(`Туршигч: ${SEXN[nx[0]]} P${nx[1]} — «Атгах» товчийг дарж барина`); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const tg = hold ? 1 : 0.42; let ch = false;
      if (Math.abs(cl - tg) > 1e-3) { cl += clamp(tg - cl, -dt * 2.5, dt * 2.5); ch = true; }
      if (hold) { gripT += dt; gF = fmax(H || person(), dEq()) * (1 - Math.exp(-gripT / 0.35)) * (1 + 0.012 * Math.sin(gripT * 23)); peak = Math.max(peak, gF); ch = true; }
      else if (gF > 0) { gF = Math.max(0, gF - dt * 700); ch = true; }
      if (ch) { handPose(cl); if (g10(dt)) { press(); drawScr(); } }
    },
    read() { const h = person(), D = dEq(); return [["Туршигч", `${SEXN[h.sx]} P${h.p}`], ["Гарын урт HL", nf(h.HL, 0), "мм"], ["D_opt", nf(dOpt(h.HL), 1), "мм"], ["F_max (энэ D)", Math.round(fmax(h, D)), "Н"], ["Атгаж буй хүч", Math.round(gF), "Н"], ["Ороолт", wrapTxt()]]; },
    busy: () => hold,
    snap: () => ({ seed }),
    load(s) { if (!s) return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; sample = null; refresh(); } },
    dispose() {},
  };
};

/* ======================= mat — Эшбийн материал сонголтын график, үзүүлэлтийн индекс ======================= */
M.mat = (X) => {
  const P = X.p, LS = 500, WP = 300, SFR = 1.5;
  // [түлхүүр, нэр, бүлэг, E ГПа, ρ кг/м³, σ_y МПа, үнэ ₮/кг, CO₂ кг/кг, T_max °C] — сургалтын утга (Ashby, CES EduPack-ийн дундаж түвшин)
  const DB = [["s355", "Ган S355", "met", 210, 7850, 355, 3000, 1.9, 350], ["ss304", "Зэвэрдэггүй ган 304", "met", 193, 8000, 215, 12000, 5.0, 750], ["al6061", "Al 6061-T6", "met", 69, 2700, 276, 9000, 9.5, 180],
    ["az31", "Магни AZ31", "met", 45, 1780, 200, 14000, 25, 120], ["ti64", "Титан Ti-6Al-4V", "met", 114, 4430, 880, 90000, 38, 400], ["cfrp", "CFRP (квази-изотроп)", "com", 60, 1550, 550, 120000, 30, 120],
    ["gfrp", "GFRP", "com", 21, 1850, 200, 15000, 8, 120], ["pagf", "PA66-GF30", "com", 9, 1370, 150, 14000, 7.5, 130], ["abs", "ABS", "pol", 2.3, 1050, 42, 8000, 3.6, 80], ["pp", "PP", "pol", 1.4, 905, 30, 5000, 2.0, 100],
    ["pc", "PC", "pol", 2.4, 1200, 62, 11000, 6.0, 120], ["peek", "PEEK", "pol", 3.8, 1300, 95, 300000, 40, 250], ["pine", "Нарс (ширхэгийн дагуу)", "nat", 11, 520, 70, 2000, 0.4, 80], ["bamboo", "Хулс", "nat", 17, 700, 110, 3500, 0.9, 80],
    ["ply", "Хусан фанер", "nat", 9, 680, 45, 4500, 0.8, 80], ["glass", "Натрийн шил", "cer", 70, 2500, 40, 3000, 1.2, 450], ["al2o3", "Al₂O₃ керамик", "cer", 370, 3900, 300, 60000, 3.0, 1500], ["conc", "Бетон", "cer", 30, 2400, 3, 300, 0.13, 300],
    ["pufoam", "PU хатуу хөөс", "foam", 0.03, 80, 0.8, 15000, 4.5, 100], ["epdm", "EPDM резин", "ela", 0.005, 1150, 12, 9000, 3.0, 130]].map(([k, n, f, E, rho, sy, pr, co, tm]) => ({ k, n, f, E, rho, sy, pr, co, tm }));
  const FAM = { met: ["Металл", "#64748b"], com: ["Нийлмэл", "#a855f7"], pol: ["Полимер", "#2563eb"], nat: ["Байгалийн", "#65a30d"], cer: ["Керамик, шил", "#d97706"], foam: ["Хөөс", "#ec4899"], ela: ["Эластомер", "#0891b2"] };
  const DS = { tie: "Татлага (саваа)", beam: "Дам нуруу (дөрвөлжин)", panel: "Хавтан (өргөн тогтмол)" }, OBJ = { mass: "Масс", cost: "Өртөг", co2: "CO₂ (үйлдвэрлэл)" };
  let seed = 1, tst = null, ranked = null, ld = 0, ldOn = false; const done = new Set(), seenObj = new Set();
  const dsg = () => has(DS, P.dsg) ? P.dsg : "beam", obj = () => has(OBJ, P.obj) ? P.obj : "mass", stiff = () => P.lim !== "str";
  const ex = () => { const d = dsg(); return stiff() ? (d === "tie" ? 1 : d === "beam" ? 0.5 : 1 / 3) : (d === "tie" ? 1 : d === "beam" ? 2 / 3 : 0.5); };
  const wOf = (m) => { const o = obj(); return o === "cost" ? m.pr : o === "co2" ? m.co : 1; };
  const prop = (m) => stiff() ? m.E : m.sy, xOf = (m) => m.rho * wOf(m), idxOf = (m) => Math.pow(prop(m), ex()) / xOf(m);
  const ok = (m) => (P.pmax === "inf" || m.pr <= +P.pmax) && m.tm >= num(P.tmin, 0, 0, 400);
  function lineM() { const v = DB.map(idxOf), lo = Math.log10(Math.min(...v)), hi = Math.log10(Math.max(...v)); return Math.pow(10, lerp(lo, hi, num(P.lm, 60, 0, 100) / 100)); }
  function size(m) {
    const E = m.E * 1000, sy = m.sy, Sx = num(P.S, 200, 10, 5000), Fx = num(P.F, 1000, 50, 20000), d = dsg(); let a, A, Sa, sig, gov, dim;
    if (d === "tie") { const as = Sx * LS / E, af = SFR * Fx / sy; A = Math.max(as, af); gov = as >= af ? "хөшүүн" : "бат бөх"; Sa = E * A / LS; sig = Fx / A; a = Math.sqrt(A); dim = `□${nf(a, 1)} мм`; }
    else if (d === "beam") { const bs = Math.pow(Sx * LS ** 3 / (4 * E), 0.25), bf = Math.cbrt(SFR * 1.5 * Fx * LS / sy); a = Math.max(bs, bf); A = a * a; gov = bs >= bf ? "хөшүүн" : "бат бөх"; Sa = 4 * E * a ** 4 / LS ** 3; sig = 1.5 * Fx * LS / a ** 3; dim = `${nf(a, 1)} × ${nf(a, 1)} мм`; }
    else { const ts = Math.cbrt(Sx * LS ** 3 / (4 * E * WP)), tf = Math.sqrt(SFR * 1.5 * Fx * LS / (sy * WP)); a = Math.max(ts, tf); A = a * WP; gov = ts >= tf ? "хөшүүн" : "бат бөх"; Sa = 4 * E * WP * a ** 3 / LS ** 3; sig = 1.5 * Fx * LS / (WP * a * a); dim = `${WP} × ${nf(a, 2)} мм`; }
    const kg = m.rho * LS * A * 1e-9; return { m, a, A, kg, cost: kg * m.pr, co: kg * m.co, del: Fx / Sa, sf: sy / sig, gov, dim, Sa };
  }

  /* ---- 3D: Эшбийн график (дэлгэц), гурван цэгийн гулзайлтын суурь, жин ---- */
  const ch = stand(X, 4.4, 3.0, 0.35, { px: 1024, bg: "#f8fafc" }); X.add(ch.g, -2.9, 0, -0.6, 0.18);
  const rig = new T.Group(); rig.position.set(2.6, 0, 0.4); X.g.add(rig);
  const steel = own(X, "#94a3b8", { m: 0.8, r: 0.3 }), frm = own(X, "#334155", { r: 0.6 });
  const addr = (o, x, y, z) => { o.position.set(x, y, z); rig.add(o); return o; };
  addr(new T.Mesh(boxG(6.2, 0.5, 1.6), frm), 0, 0, 0);
  for (const x of [-2.5, 2.5]) { addr(new T.Mesh(boxG(0.3, 0.9, 1.4), frm), x, 0.5, 0); const c = addr(new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 1.4, 16), steel), x, 1.5, 0); c.rotation.x = Math.PI / 2; }
  const nose = new T.Group(); rig.add(nose); nose.add(new T.Mesh(boxG(0.35, 2.2, 1.2), frm));
  const nc = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 1.3, 16), steel); nc.rotation.x = Math.PI / 2; nose.add(nc);
  addr(new T.Mesh(boxG(0.5, 4.6, 0.5), frm), -3.0, 0, -0.6); addr(new T.Mesh(boxG(6.4, 0.4, 0.6), frm), 0, 4.4, -0.6);
  const spG = new T.BoxGeometry(1, 1, 1, 24, 1, 1), sp0 = Float32Array.from(spG.attributes.position.array), spM = own(X, "#64748b", { r: 0.45, m: 0.2 }), spec = addr(new T.Mesh(spG, spM), 0, 1.6, 0);
  X.tag(spec, "Сорьц (хэмжээг шаардлагаар тооцсон)"); X.tag(nose, "Ачаалах хошуу (3 цэгийн гулзайлт)");
  const scale = addr(X.rbox(1.6, 0.25, 1.2, 0.05, "#1f2937"), -3.6 + 0.0, 0, 1.6), ssc = X.screen(1.2, 0.35, { px: 320, bg: "#052e16", fg: "#4ade80" }); ssc.mesh.rotation.x = -0.6; addr(ssc.mesh, -3.6, 0.42, 2.0);
  X.tag(scale, "Жинлүүр (сорьцны масс)");
  function drawChart() {
    const st = stiff(), o = obj(), Ml = lineM(), e = ex(), xs = DB.map(xOf), ys = DB.map(prop);
    const x0 = Math.floor(Math.log10(Math.min(...xs))) - 0.2, x1 = Math.ceil(Math.log10(Math.max(...xs))) + 0.2, y0 = Math.floor(Math.log10(Math.min(...ys))) - 0.3, y1 = Math.ceil(Math.log10(Math.max(...ys))) + 0.3;
    ch.scr.set((c, W, H) => {
      const L0 = 110, R0 = W - 30, T0 = 70, B0 = H - 80, px = (v) => L0 + (Math.log10(v) - x0) / (x1 - x0) * (R0 - L0), py = (v) => B0 - (Math.log10(v) - y0) / (y1 - y0) * (B0 - T0);
      txt(c, `Эшбийн график: ${st ? "E" : "σ_y"} — ${o === "mass" ? "ρ" : o === "cost" ? "C·ρ" : "CO₂·ρ"}   (${DS[dsg()]}, M = ${st ? "E" : "σ"}^${nf(e, 2)}/${o === "mass" ? "ρ" : o === "cost" ? "Cρ" : "CO₂ρ"})`, 24, 34, { f: F(24), c: "#0f172a", mw: W - 48 });
      c.strokeStyle = "#cbd5e1"; c.lineWidth = 1;
      for (let k = Math.ceil(x0); k <= x1; k++) { const x = L0 + (k - x0) / (x1 - x0) * (R0 - L0); c.beginPath(); c.moveTo(x, T0); c.lineTo(x, B0); c.stroke(); txt(c, "10" + String(k).replace("-", "⁻").replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]), x, B0 + 24, { f: F(18, 600), c: "#475569", a: "center" }); }
      for (let k = Math.ceil(y0); k <= y1; k++) { const y = B0 - (k - y0) / (y1 - y0) * (B0 - T0); c.beginPath(); c.moveTo(L0, y); c.lineTo(R0, y); c.stroke(); txt(c, "10" + String(k).replace("-", "⁻").replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]), L0 - 10, y, { f: F(18, 600), c: "#475569", a: "right" }); }
      txt(c, o === "mass" ? "Нягт ρ, кг/м³" : o === "cost" ? "C·ρ, ₮/м³" : "CO₂·ρ, кг CO₂/м³", (L0 + R0) / 2, H - 26, { f: F(20), c: "#334155", a: "center" });
      c.save(); c.translate(30, (T0 + B0) / 2); c.rotate(-Math.PI / 2); txt(c, st ? "Юнгийн модуль E, ГПа" : "Урсалтын хязгаар σ_y, МПа", 0, 0, { f: F(20), c: "#334155", a: "center" }); c.restore();
      c.save(); c.beginPath(); c.rect(L0, T0, R0 - L0, B0 - T0); c.clip();
      const ly = (lx) => Math.pow(Ml * lx, 1 / e), xa = Math.pow(10, x0), xb = Math.pow(10, x1);
      c.fillStyle = "rgba(34,197,94,0.10)"; c.beginPath(); c.moveTo(px(xa), py(ly(xa))); c.lineTo(px(xb), py(ly(xb))); c.lineTo(R0, T0); c.lineTo(L0, T0); c.closePath(); c.fill();
      c.setLineDash([14, 10]); c.strokeStyle = "#16a34a"; c.lineWidth = 3; c.beginPath(); c.moveTo(px(xa), py(ly(xa))); c.lineTo(px(xb), py(ly(xb))); c.stroke(); c.setLineDash([]);
      for (const m of DB) { const x = px(xOf(m)), y = py(prop(m)), pass = idxOf(m) >= Ml && ok(m), col = FAM[m.f][1]; c.globalAlpha = ok(m) ? 0.55 : 0.18; c.fillStyle = col; c.beginPath(); c.ellipse(x, y, 30, 18, -0.4, 0, TAU); c.fill(); c.globalAlpha = 1; c.strokeStyle = pass ? "#15803d" : col; c.lineWidth = pass ? 4 : 2; c.stroke();
        if (pass || m.k === P.sel) txt(c, m.n, x + 32, y - 18, { f: F(17, 700), c: m.k === P.sel ? "#b91c1c" : "#0f172a" }); }
      c.restore();
      let i = 0; for (const f in FAM) { const x = L0 + 10 + (i % 4) * 210, y = T0 + 16 + Math.floor(i / 4) * 26; c.fillStyle = FAM[f][1]; c.fillRect(x, y - 8, 16, 16); txt(c, FAM[f][0], x + 22, y, { f: F(17, 600), c: "#334155" }); i++; }
    });
  }
  function place() {
    const m = DB.find((q) => q.k === P.sel) || DB[0], z = size(m), d = dsg(), vs = 0.01;
    spM.color.copy(X.col(FAM[m.f][1]));
    if (d === "panel") spec.scale.set(LS * vs * 1.08, Math.max(0.02, z.a * vs), WP * vs * 0.45); else spec.scale.set(LS * vs * 1.08, Math.max(0.02, z.a * vs), Math.max(0.02, z.a * vs));
    spec.position.y = 1.6 + spec.scale.y / 2; nose.position.set(0, spec.position.y + spec.scale.y / 2 + 0.1 + (ldOn ? 0 : 0.4), 0); nose.visible = d !== "tie";
    ssc.set([`${nf(z.kg * 1000, 0)} г`]); tst = z; return z;
  }
  function bend(fr) {
    const pa = spG.attributes.position.array, d = dsg(), dv = clamp((tst?.del || 0) * 0.02 * 40, 0, 0.6) * fr;
    for (let i = 0; i < pa.length; i += 3) { const x = sp0[i]; pa[i] = x; pa[i + 1] = sp0[i + 1]; pa[i + 2] = sp0[i + 2]; if (d !== "tie") { const u = 0.5 - Math.abs(x); pa[i + 1] -= dv * (3 * u - 4 * u * u * u) / Math.max(0.02, spec.scale.y); } else pa[i] = x * (1 + dv * 0.1); }
    spG.attributes.position.needsUpdate = true; if (d !== "tie") nose.position.y = spec.position.y + spec.scale.y / 2 + 0.1 - dv * 1;
  }
  function refresh() { drawChart(); place(); bend(ld); }

  return {
    title: "Эшбийн материал сонголт: шинж чанарын график, үзүүлэлтийн индекс, хөнгөн хөшүүн бүтээгдэхүүн",
    goal: "Бүтээгдэхүүний ачаалал даах эд ангид (татлага, дам нуруу, хавтан) <b>Эшбийн аргаар</b> материал сонгох: функц, зорилго, хязгаарлалтаас <b>үзүүлэлтийн индекс</b> (E/ρ, E<sup>½</sup>/ρ, E<sup>⅓</sup>/ρ, σ/ρ…) гаргаж, log–log график дээр <b>сонгох шугамаар</b> шүүх; масс, өртөг, CO₂-ын зорилгыг харьцуулж, сорьцыг хөшүүн/бат бөхийн шаардлагаар хэмжээслэн <b>туршиж</b> баталгаажуулах.",
    kit: ["Материалын мэдээллийн сан (20 материал, 7 бүлэг)", "Эшбийн E–ρ ба σ–ρ график", "Гурван цэгийн гулзайлтын суурь, L = 500 мм", "Электрон жинлүүр"],
    theory: "<p><b>Арга (Ashby):</b> функц → зорилго (массыг багасгах) → хязгаарлалт (хөшүүн S эсвэл бат бөх F) → чөлөөт хувьсагч (огтлол). Массын тэгшитгэлээс чөлөөт хувьсагчийг хасахад m = (геометр)·(ачаалал)·(1/M) болох ба M — <b>үзүүлэлтийн индекс</b>.</p>" +
      "<p>Хөшүүн: татлага M = E/ρ; дам нуруу (дөрвөлжин, хэмжээ чөлөөт) M = E<sup>1/2</sup>/ρ; хавтан (зузаан чөлөөт) M = E<sup>1/3</sup>/ρ. Бат бөх: σ<sub>y</sub>/ρ, σ<sub>y</sub><sup>2/3</sup>/ρ, σ<sub>y</sub><sup>1/2</sup>/ρ. Өртөг/CO₂-д ρ-г C·ρ, CO₂·ρ-ээр солино. log E = (1/e)·(log M + log ρ) тул тогтмол M-ийн шугамын налуу 1, 2, 3 — шугамаас дээшх материал илүү.</p>" +
      "<p><b>Хэмжээслэх</b> (3 цэгийн гулзайлт, L = 500 мм): S = 48EI/L³; дөрвөлжин b: I = b⁴/12; хавтан w×t: I = wt³/12; σ = M·c/I, M = FL/4; татлага S = EA/L, σ = F/A. Аюулгүйн коэффициент 1.5-аар бат бөхийн хэмжээг тооцож, их хэмжээсийг сонгоно (идэвхтэй хязгаарлалт).</p>",
    safety: "Гулзайлтын туршилтад хэврэг материал (шил, керамик, CFRP) хэлтэрхий үсэргэж болох тул хамгаалах хаалт ба нүдний шил хэрэглэнэ. Хөөс, давирхай зүсэхэд тоосны маск зүү.",
    steps: ["Зураг төслийн тохиолдол ба хязгаарлалтыг сонгоно", "Сонгох шугамыг шилжүүлж нэр дэвшигчдийг шүүнэ", "Үнэ ба температурын хязгаарлалттай эрэмбэлнэ", "Шилдэг материалын сорьцыг туршина", "Масс ба өртгийн зорилгыг харьцуулна", "3-аас доошгүй материалыг туршиж сонголтоо үндэслэнэ"],
    params: [
      { k: "dsg", n: "Эд анги (функц)", opts: Object.entries(DS), v: "beam" },
      { k: "lim", n: "Хязгаарлалт", opts: [["stiff", "Хөшүүн байдал (S)"], ["str", "Бат бөх (F)"]], v: "stiff" },
      { k: "obj", n: "Зорилго (багасгах)", opts: Object.entries(OBJ), v: "mass" },
      { k: "lm", n: "Сонгох шугамын байрлал", u: "%", min: 0, max: 100, step: 1, v: 62 },
      { k: "pmax", n: "Үнийн дээд хязгаар", opts: [["inf", "Хязгааргүй"], ["20000", "≤ 20 000 ₮/кг"], ["10000", "≤ 10 000 ₮/кг"]], v: "inf" },
      { k: "tmin", n: "Ажлын дээд темп. ≥", u: "°C", min: 0, max: 300, step: 10, v: 60 },
      { k: "S", n: "Шаардлагатай хөшүүн S", u: "Н/мм", min: 20, max: 2000, step: 10, v: 200 },
      { k: "F", n: "Туршилтын ачаалал F", u: "Н", min: 100, max: 5000, step: 50, v: 1000 },
      { k: "sel", n: "Туршиж буй материал", opts: DB.map((m) => [m.k, m.n]), v: "al6061" },
    ],
    actions: [{ k: "rank", n: "Индексээр эрэмбэлэх", pri: true, icon: "chart" }, { k: "test", n: "Сорьц туршиж бүртгэх", icon: "play" }, { k: "top", n: "Шилдгийг сонгох", icon: "check" }],
    chart: { x: "Материал", y: "Харьцангуй индекс (шилдэг = 100)", type: "line", series: [{ n: "M", c: "#2563eb" }] },
    cols: ["Материал", "M (харьц.)", "Хэмжээс", "Масс, г", "Өртөг, ₮", "CO₂, кг", "δ, мм", "SF", "Хязгаарлагч"],
    view: { pos: [0.2, 4.2, 8.6], target: [0, 1.7, 0] },
    reset() { seed = newSeed(); ld = 0; ldOn = false; ranked = null; done.clear(); seenObj.clear(); X.result(null); refresh(); },
    onParam(k) { if (k !== "sel") ranked = null; refresh(); if (k === "lm") X.step(1); if (k === "dsg" || k === "lim") X.step(0); },
    onAction(k) {
      if (k === "rank") {
        const Ml = lineM(), L2 = DB.filter((m) => ok(m)).map((m) => ({ m, M: idxOf(m) })).sort((a, b) => b.M - a.M), top = L2[0]?.M || 1;
        ranked = L2; X.bars(L2.slice(0, 8).map((q) => [q.m.n, +(100 * q.M / top).toFixed(1), FAM[q.m.f][1]])); seenObj.add(obj()); X.step(0); X.step(2); if (seenObj.size >= 2) X.step(4);
        const above = L2.filter((q) => q.M >= Ml).length, t3 = L2.slice(0, 3).map((q) => { const z = size(q.m); return `${q.m.n} (${nf(z.kg * 1000, 0)} г, ${grp(z.cost)} ₮)`; });
        X.result(`<b>${DS[dsg()]}, ${stiff() ? "хөшүүн" : "бат бөх"}, зорилго — ${OBJ[obj()]}:</b> хязгаарлалтыг давсан ${L2.length}/${DB.length}, шугамаас дээш ${above}. Шилдэг 3: ${t3.join("; ")}. ${dsg() !== "tie" && stiff() ? "Гулзайлтад нягт бага материал (мод, хулс, CFRP) давуу — E-ийн зэрэг 1-ээс бага тул нягт илүү чухал." : ""}`);
      } else if (k === "top") { const q = (ranked || DB.filter(ok).map((m) => ({ m, M: idxOf(m) })).sort((a, b) => b.M - a.M))[0]; if (q) { X.setParam("sel", q.m.k); refresh(); X.note(`Сонгосон: ${q.m.n}`); } }
      else if (k === "test") { ldOn = true; ld = 0; X.act("test", { disabled: true }); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!ldOn) return;
      ld = Math.min(1, ld + dt / 1.4); bend(ease(ld));
      if (ld >= 1) {
        ldOn = false; X.act("test", { disabled: false }); const z = tst, top = (ranked && ranked[0]?.M) || Math.max(...DB.filter(ok).map(idxOf)), rel = 100 * idxOf(z.m) / top;
        X.row([z.m.n, +rel.toFixed(1), z.dim, +(z.kg * 1000).toFixed(0), Math.round(z.cost), +z.co.toFixed(2), +z.del.toFixed(2), +z.sf.toFixed(2), z.gov]);
        done.add(z.m.k); X.step(3); if (done.size >= 3) X.step(5);
        X.result(`<b>${z.m.n}:</b> ${z.dim}, масс <b>${nf(z.kg * 1000, 0)} г</b>, өртөг ${grp(z.cost)} ₮, CO₂ ${nf(z.co, 2)} кг. F = ${num(P.F, 1000, 50, 20000)} Н-д хотойлт ${nf(z.del, 2)} мм, SF = ${nf(z.sf, 2)}; хэмжээсийг <b>${z.gov}</b>-ийн шаардлага тогтоосон.${ok(z.m) ? "" : " Энэ материал үнэ/температурын хязгаарлалтыг давахгүй."} Туршсан материал: ${done.size}.`);
      }
    },
    read() { const z = tst; if (!z) return []; return [["Индекс M", nf(idxOf(z.m), 4)], ["Шугамын M", nf(lineM(), 4)], ["Хэмжээс", z.dim], ["Масс", nf(z.kg * 1000, 0), "г"], ["Хотойлт (F)", nf(z.del, 2), "мм"], ["SF", nf(z.sf, 2)]]; },
    busy: () => ldOn,
    snap: () => ({ seed }),
    load(s) { if (!s) return; seed = (+s.seed >>> 0) || seed; if (!ldOn) refresh(); },
    dispose() {},
  };
};

/* ======================= am — нэмэлт үйлдвэрлэл: SLA/SLS/FDM, чиглэл, тулгуур, хугацаа/өртөг ======================= */
M.am = (X) => {
  const P = X.p, S = 0.03, NS = 240, BED = [300, 300];
  // th — өөрөө даах хамгийн бага өнцөг (хэвтээнээс, °); kz — Z чиглэлийн бат бөхийн харьцаа; rate ₮/ц, matp ₮/г (сургалтын утга)
  const PROC = { fdm: { n: "FDM (MEX) — PLA", th: 45, lay: [0.1, 0.3], rate: 3000, matp: 60, rho: 1.24, kz: 0.55, col: "#f97316" }, sla: { n: "MSLA (VPP) — давирхай", th: 30, lay: [0.025, 0.1], rate: 6000, matp: 150, rho: 1.15, kz: 0.92, col: "#60a5fa" }, sls: { n: "SLS (PBF) — PA12", th: 0, lay: [0.08, 0.15], rate: 40000, matp: 220, rho: 0.95, kz: 0.85, col: "#e7e5e4" } };
  const PK = ["fdm", "sla", "sls"];
  let seed = 1, res = null, run = -1, sweepD = false, optD = false; const rowsO = new Set();
  // эд анги: L кронштейн + налуу хавирга + унжсан ирмэг, 2 нүх (мм)
  const sh = new T.Shape(); [[80, 0], [80, 8], [36, 8], [14, 30], [14, 50], [40, 50], [40, 60], [0, 60]].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : (sh.moveTo(0, 0), sh.lineTo(x, y)))); sh.lineTo(0, 0);
  const h1 = new T.Path(); h1.absarc(7, 22, 4, 0, TAU, true); const h2 = new T.Path(); h2.absarc(62, 4, 2.5, 0, TAU, true); sh.holes.push(h1, h2);
  const geo = new T.ExtrudeGeometry(sh, { depth: 30, bevelEnabled: false, curveSegments: 14 }); geo.translate(-40, -30, -15);
  const P0 = Float32Array.from(geo.attributes.position.array), NT = P0.length / 9, RP = new Float32Array(P0.length), NR = new Float32Array(P0.length);
  geo.setAttribute("normal", new T.BufferAttribute(NR, 3)); geo.setAttribute("color", new T.BufferAttribute(new Float32Array(P0.length), 3)); geo.clearGroups();
  const TA = new Float32Array(NT), TN = new Float32Array(NT * 3), TC = new Float32Array(NT * 3), SUP = new Float32Array(NS * 5), _eu = new T.Euler(), _mr = new T.Matrix4();
  let V0 = 0; for (let t = 0; t < NT; t++) { const i = t * 9; V0 += (P0[i] * (P0[i + 4] * P0[i + 8] - P0[i + 5] * P0[i + 7]) - P0[i + 1] * (P0[i + 3] * P0[i + 8] - P0[i + 5] * P0[i + 6]) + P0[i + 2] * (P0[i + 3] * P0[i + 7] - P0[i + 4] * P0[i + 6])) / 6; }
  V0 = Math.abs(V0);
  const proc = (k = P.proc) => PROC[has(PROC, k) ? k : "fdm"];
  // чиглэлийн шинжилгээ: эргүүлж хавтан дээр суулгах, унжлага, тулгуурын туяа (босоо туяа — гурвалжны проекцоор), шатлал, бат бөх
  function analyze(pk, rx, rz, vis) {
    const pr = PROC[pk], lay = clamp(num(P.lay, 0.2, 0.02, 0.4), pr.lay[0], pr.lay[1]), lift = pk === "sla" ? 6 : 0, cz = Math.cos(pr.th * D2R);
    _mr.makeRotationFromEuler(_eu.set(rx * D2R, 0, rz * D2R)); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < P0.length; i += 3) { _v.set(P0[i], P0[i + 1], P0[i + 2]).applyMatrix4(_mr); RP[i] = _v.x; RP[i + 1] = _v.y; RP[i + 2] = _v.z; x0 = Math.min(x0, _v.x); x1 = Math.max(x1, _v.x); y0 = Math.min(y0, _v.y); y1 = Math.max(y1, _v.y); z0 = Math.min(z0, _v.z); z1 = Math.max(z1, _v.z); }
    const ox = (x0 + x1) / 2, oz = (z0 + z1) / 2; for (let i = 0; i < RP.length; i += 3) { RP[i] -= ox; RP[i + 1] += lift - y0; RP[i + 2] -= oz; }
    let As = 0, Ao = 0, Vs = 0, Ac = 0, ra = 0, raA = 0, ns = 0;
    for (let t = 0; t < NT; t++) {
      const i = t * 9, ax = RP[i + 3] - RP[i], ay = RP[i + 4] - RP[i + 1], az = RP[i + 5] - RP[i + 2], bx = RP[i + 6] - RP[i], by = RP[i + 7] - RP[i + 1], bz = RP[i + 8] - RP[i + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1e-9; nx /= l; ny /= l; nz /= l;
      const A = l / 2; TA[t] = A; TN[t * 3] = nx; TN[t * 3 + 1] = ny; TN[t * 3 + 2] = nz; As += A;
      const cx = (RP[i] + RP[i + 3] + RP[i + 6]) / 3, cy = (RP[i + 1] + RP[i + 4] + RP[i + 7]) / 3, cz2 = (RP[i + 2] + RP[i + 5] + RP[i + 8]) / 3; TC[t * 3] = cx; TC[t * 3 + 1] = cy; TC[t * 3 + 2] = cz2;
      const an = Math.abs(ny); if (an < 0.9998) { ra += A * 1000 * lay * (0.08 + 0.25 * an); raA += A; }
      if (pk === "sls" || ny > -cz || cy < 0.05) continue;
      let yh = 0; // тулгуур буух цэг (хавтан эсвэл эд анги)
      for (let u = 0; u < NT; u++) { if (u === t) continue; const j = u * 9, x1_ = RP[j], z1_ = RP[j + 2], x2 = RP[j + 3], z2 = RP[j + 5], x3 = RP[j + 6], z3 = RP[j + 8], d = (z2 - z3) * (x1_ - x3) + (x3 - x2) * (z1_ - z3); if (Math.abs(d) < 1e-9) continue;
        const w1 = ((z2 - z3) * (cx - x3) + (x3 - x2) * (cz2 - z3)) / d, w2 = ((z3 - z1_) * (cx - x3) + (x1_ - x3) * (cz2 - z3)) / d, w3 = 1 - w1 - w2; if (w1 < 0 || w2 < 0 || w3 < 0) continue;
        const y = w1 * RP[j + 1] + w2 * RP[j + 4] + w3 * RP[j + 7]; if (y < cy - 0.05 && y > yh) yh = y; }
      const len = cy - yh, ap = A * an; Ao += ap; Vs += ap * len; Ac += ap;
      if (vis && ns < NS) { SUP[ns * 5] = cx; SUP[ns * 5 + 1] = yh; SUP[ns * 5 + 2] = cz2; SUP[ns * 5 + 3] = len; SUP[ns * 5 + 4] = clamp(Math.sqrt(ap) * 0.55, 0.5, 3.5); ns++; }
    }
    const H = y1 - y0 + lift, nL = Math.ceil(H / lay), fp = (x1 - x0) * (z1 - z0), qty = Math.round(num(P.qty, 10, 1, 200)), inf = num(P.inf, 20, 10, 100) / 100;
    _v.set(0, 1, 0).applyMatrix4(_mr); const kz = 1 - (1 - pr.kz) * _v.y * _v.y;
    let ts, g, post;
    if (pk === "fdm") { const shl = Math.min(V0, As * 1.2), ve = shl + (V0 - shl) * inf + Vs * 0.15; ts = ve / (0.45 * lay * 50) + nL * 4; g = ve * pr.rho / 1000; post = 1500 + Ac * 3; }
    else if (pk === "sla") { const npl = clamp(Math.floor(130 * 80 / (fp * 1.4 + 1)), 1, qty); ts = nL * 8 / npl; g = (V0 + Vs * 0.1) * pr.rho * 1.1 / 1000; post = 2500 + Ac * 2; }
    else { const Hb = Math.max(H, qty * (x1 - x0) * (z1 - z0) * H / (0.35 * BED[0] * BED[1])); ts = (Hb / lay) * 9 / qty + V0 / 30; g = V0 * pr.rho * 1.5 / 1000; post = 1200; }
    const cost = ts / 3600 * pr.rate + g * pr.matp + post;
    return { pk, rx, rz, lay, H, nL, Ao, Vs, Ac, ns, ts, g, cost, kz, ra: raA ? ra / raA : 0, fp, lift };
  }

  /* ---- 3D: хэвлэгч (хавтан, хүрээ, сав/нунтаг), эд анги, тулгуур, давхаргын хавтгай ---- */
  const bg = new T.Group(); bg.position.set(0, 0.4, 0); X.g.add(bg);
  const frm = own(X, "#334155", { r: 0.5, m: 0.4 }); X.add(X.rbox(6.4, 0.4, 4.4, 0.08, "#1f2937"), 0, 0, 0);
  for (const [x, z] of [[-2.6, -1.8], [2.6, -1.8], [-2.6, 1.8], [2.6, 1.8]]) { const c = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 4.4, 10), frm); c.position.set(x, 2.2, z); bg.add(c); }
  const plate = new T.Mesh(boxG(4.6, 0.12, 3.4), own(X, "#94a3b8", { m: 0.8, r: 0.35 })); bg.add(plate); X.tag(plate, "Хэвлэх хавтан");
  const vat = new T.Mesh(boxG(4.4, 0.7, 3.2), own(X, "#3b82f6", { op: 0.3, r: 0.1 })), bed = new T.Mesh(boxG(4.4, 1, 3.2), own(X, "#f5f5f4", { op: 0.4, r: 0.9 })); bg.add(vat, bed);
  X.tag(vat, "Давирхайн сав (FEP хальс)"); X.tag(bed, "PA12 нунтгийн давхарга");
  const noz = new T.Mesh(boxG(0.3, 0.5, 0.3), own(X, "#ef4444", { m: 0.5 })), gant = new T.Mesh(boxG(5.2, 0.12, 0.16), frm); bg.add(noz, gant);
  const pg = new T.Group(); pg.scale.setScalar(S); bg.add(pg);
  const clip = new T.Plane(new T.Vector3(0, -1, 0), 1e4), partM = own(X, "#ffffff", { vc: true, r: 0.55 }); partM.clippingPlanes = [clip];
  const part = new T.Mesh(geo, partM); pg.add(part); X.tag(part, "Эд анги: кронштейн (унжлага — улаан)");
  const supM = own(X, "#fbbf24", { r: 0.8 }); supM.clippingPlanes = [clip]; const sup = imesh(X, new T.BoxGeometry(1, 1, 1), supM, NS, pg); for (let i = 0; i < NS; i++) hide(sup, i);
  const layer = new T.Mesh(new T.PlaneGeometry(4.2, 3.0), own(X, "#22d3ee", { op: 0.25, e: "#22d3ee", ei: 0.5, side: true })); layer.rotation.x = -Math.PI / 2; layer.visible = false; bg.add(layer);
  const sc = stand(X, 2.3, 1.6, 0.45, { px: 768 }); X.add(sc.g, 4.1, 0, -0.5, -0.5);
  const cOv = X.col("#ef4444"), cPl = X.col("#22c55e");
  const top = () => 3.6;
  function show(r) {
    const pr = PROC[r.pk], ca = geo.attributes.color.array, cz = Math.cos(pr.th * D2R), base = X.col(pr.col);
    for (let i = 0; i < RP.length; i++) geo.attributes.position.array[i] = RP[i];
    for (let t = 0; t < NT; t++) { const ny = TN[t * 3 + 1], ov = r.pk !== "sls" && ny <= -cz && TC[t * 3 + 1] >= 0.05, pl = TC[t * 3 + 1] < 0.05 && ny < -0.99, c = ov ? cOv : pl ? cPl : base;
      for (let v = 0; v < 3; v++) { const k = (t * 3 + v) * 3; NR[k] = TN[t * 3]; NR[k + 1] = ny; NR[k + 2] = TN[t * 3 + 2]; ca[k] = c.r; ca[k + 1] = c.g; ca[k + 2] = c.b; } }
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = geo.attributes.color.needsUpdate = true; geo.computeBoundingSphere();
    for (let i = 0; i < NS; i++) { if (i < r.ns) { const k = i * 5, w = SUP[k + 4]; put(sup, i, SUP[k], SUP[k + 1] + SUP[k + 3] / 2, SUP[k + 2], w, Math.max(0.1, SUP[k + 3]), w); } else hide(sup, i); }
    sup.instanceMatrix.needsUpdate = true;
    const sla = r.pk === "sla"; pg.rotation.x = sla ? Math.PI : 0; pg.position.y = sla ? top() : 0.12; plate.position.y = sla ? top() : 0; vat.position.y = top() - r.H * S - 0.35;
    vat.visible = sla; bed.visible = r.pk === "sls"; noz.visible = gant.visible = r.pk === "fdm"; bed.scale.y = r.H * S + 0.1; noz.position.set(0, r.H * S + 0.2, 0); gant.position.set(0, r.H * S + 0.55, 0);
  }
  function drawScr(r) {
    const pr = PROC[r.pk];
    sc.scr.set((c, W, H) => {
      txt(c, pr.n, 24, 34, { f: F(25), mw: W - 48 });
      const L2 = [["Чиглэл X / Z", `${r.rx}° / ${r.rz}°`], ["Өндөр · давхарга", `${nf(r.H, 1)} мм · ${r.nL} × ${nf(r.lay, 3)}`], ["Унжлага (проекц)", `${nf(r.Ao / 100, 1)} см²`], ["Тулгуурын эзлэхүүн", `${nf(r.Vs / 1000, 2)} см³`],
        ["Хугацаа / ширхэг", `${nf(r.ts / 3600, 2)} ц`], ["Өртөг / ширхэг", `${grp(r.cost)} ₮`], ["Ra (шатлал)", `${nf(r.ra, 1)} мкм`], ["Ачааллын чиглэлийн бат бөх", `${nf(r.kz * 100, 0)} %`]];
      L2.forEach(([a, b], i) => { const y = 84 + i * 50; txt(c, a, 24, y, { f: F(20, 600), c: "#94a3b8" }); txt(c, b, W - 24, y, { f: F(23), a: "right", c: i === 7 && r.kz < 0.75 ? "#f87171" : "#e2e8f0" }); });
    });
  }
  const cur = () => analyze(has(PROC, P.proc) ? P.proc : "fdm", Math.round(num(P.rx, 0, 0, 180)), Math.round(num(P.rz, 0, 0, 180)), true);
  function refresh() { res = cur(); show(res); drawScr(res); if (run < 0) clip.constant = 1e4; }
  const rowOf = (r) => X.row([PROC[r.pk].n.split(" —")[0], `${r.rx}° / ${r.rz}°`, +r.H.toFixed(1), r.nL, +(r.Vs / 1000).toFixed(2), +(r.ts / 3600).toFixed(2), Math.round(r.cost), +r.ra.toFixed(1), Math.round(r.kz * 100)]);

  return {
    title: "Нэмэлт үйлдвэрлэл: FDM, SLA, SLS харьцуулалт — хэвлэх чиглэл, тулгуур, хугацаа ба өртөг",
    goal: "Нэг эд ангийг (унжсан ирмэг, хэвтээ нүхтэй кронштейн) <b>FDM, MSLA, SLS</b> процессоор хэвлэхэд <b>хэвлэх чиглэлийн</b> нөлөөг шинжлэх: унжлага ба <b>тулгуурын эзлэхүүн</b>, давхаргын тоо, шатлалын <b>Ra</b>, Z чиглэлийн <b>бат бөхийн бууралт</b>, нэг ширхэгийн <b>хугацаа ба өртгийг</b> тооцож, чиглэлийг оновчлон процесс сонгох.",
    kit: ["FDM хэвлэгч (0.4 мм хушуу, PLA)", "MSLA хэвлэгч (130 × 80 мм дэлгэц, давирхай)", "SLS хэвлэгч (300 × 300 мм, PA12)", "Слайсер: тулгуур, давхарга, хугацааны тооцоо"],
    theory: "<p><b>Ангилал (ISO/ASTM 52900):</b> MEX — материал шахах (FDM), VPP — фотополимержилт (SLA/MSLA), PBF — нунтаг давхарга хайлуулах (SLS). <b>Унжлага:</b> доош харсан гадаргуу хэвтээгээс θ<sub>min</sub>-ээс бага налуутай бол тулгуур хэрэгтэй (FDM ≈ 45°, SLA ≈ 30°; SLS-д нунтаг өөрөө тулна). SLA-д эд ангийг хавтангаас 6 мм өргөж, доош харсан бүх гадаргууг тулгуурлана (bottom-up хэвлэгчид эд анги доошоо унжиж ургана).</p>" +
      "<p><b>Тулгуурын эзлэхүүн</b> V<sub>s</sub> = ΣA<sub>i</sub>|n<sub>y</sub>|·h<sub>i</sub> (h — гурвалжнаас хавтан эсвэл доорх гадаргуу хүртэлх босоо туяа). <b>Давхарга</b> N = ⌈H/t⌉. <b>Шатлал</b> (stair-step): cusp ≈ t·|cos θ|; Ra ≈ 1000·t·(0.08 + 0.25|n<sub>y</sub>|) мкм (сургалтын загвар). <b>Анизотропи:</b> σ(φ) ≈ σ<sub>xy</sub>·(1 − (1 − k<sub>z</sub>)·sin²φ), φ — ачааллын чиглэл ба хэвлэх хавтгайн өнцөг (FDM k<sub>z</sub> ≈ 0.55).</p>" +
      "<p><b>Хугацаа:</b> FDM t = V<sub>шахах</sub>/(w·t·v) + N·4 с; MSLA t = N·(гэрэлтүүлэх + өргөх) / хавтанд багтах тоо; SLS t = (H<sub>багц</sub>/t)·9 с / ширхэг + V/скан хурд. <b>Өртөг</b> = t·машины үнэлгээ + материал + дараах боловсруулалт (ISO/ASTM 52910-ийн зураг төслийн зааврын санаа).</p>",
    safety: "MSLA давирхай арьс, нүд цочроох тул нитрил бээлий, нүдний шил, агааржуулалттай орчинд ажиллаж, изопропилоор угаана. SLS нунтаг шатамхай, тоос үүсгэх тул P2 маск, газардуулга хэрэглэнэ. FDM хушуу 200 °C+.",
    steps: ["Процесс ба чиглэлийг сонгож унжлагыг ажиглана", "Хоёр өөр чиглэлийг бүртгэж тулгуурыг харьцуулна", "Өнцгийн шүүрдэлтээр өртгийн муруйг гаргана", "Чиглэлийг оновчилно (бат бөх ≥ 75 %)", "Гурван процессыг ижил чиглэлд харьцуулна", "Давхаргаар хэвлэлтийг гүйлгэж дүгнэнэ"],
    params: [
      { k: "proc", n: "Процесс", opts: PK.map((k) => [k, PROC[k].n]), v: "fdm" },
      { k: "rx", n: "Эргүүлэлт X тэнхлэгээр", u: "°", min: 0, max: 180, step: 15, v: 0 },
      { k: "rz", n: "Эргүүлэлт Z тэнхлэгээр", u: "°", min: 0, max: 180, step: 15, v: 0 },
      { k: "lay", n: "Давхаргын зузаан", u: "мм", min: 0.025, max: 0.3, step: 0.005, v: 0.2 },
      { k: "inf", n: "Дүүргэлт (FDM)", u: "%", min: 10, max: 100, step: 5, v: 25 },
      { k: "qty", n: "Захиалгын тоо", u: "ш", min: 1, max: 100, step: 1, v: 20 },
    ],
    actions: [{ k: "run", n: "Хэвлэлтийг гүйлгэх", pri: true, icon: "play" }, { k: "opt", n: "Чиглэл оновчлох", icon: "zap" }, { k: "sweep", n: "Өнцөг шүүрдэх (өртөг)", icon: "chart" }, { k: "cmp", n: "3 процессыг харьцуулах", icon: "board" }],
    chart: { x: "Эргүүлэлт X, °", y: "Өртөг, мян ₮/ш", type: "line", series: PK.map((k) => ({ n: PROC[k].n.split(" —")[0], c: PROC[k].col === "#e7e5e4" ? "#78716c" : PROC[k].col })) },
    cols: ["Процесс", "Чиглэл X/Z", "H, мм", "Давхарга", "Тулгуур, см³", "Хугацаа, ц/ш", "Өртөг, ₮/ш", "Ra, мкм", "Z-бат бөх, %"],
    view: { pos: [1.3, 4.6, 8.3], target: [1.0, 1.6, 0] },
    reset() { seed = newSeed(); run = -1; rowsO.clear(); X.act("run", { disabled: false }); layer.visible = false; X.result(null); refresh(); },
    onParam() { if (run >= 0) { run = -1; layer.visible = false; X.act("run", { disabled: false }); } refresh(); X.step(0); },
    onAction(k) {
      if (k === "run") { refresh(); run = 0; layer.visible = true; X.act("run", { disabled: true }); }
      else if (k === "opt") {
        const pk = res.pk; let best = null;
        for (let rx = 0; rx <= 180; rx += 15) for (let rz = 0; rz <= 180; rz += 15) { const r = analyze(pk, rx, rz, false), sc2 = r.cost * (r.kz < 0.75 ? 1.6 : 1); if (!best || sc2 < best.s) best = { s: sc2, r }; }
        X.setParam("rx", best.r.rx); X.setParam("rz", best.r.rz); refresh(); rowOf(res); X.step(3);
        X.result(`<b>Оновчтой чиглэл (${PROC[pk].n}):</b> X ${best.r.rx}°, Z ${best.r.rz}° — өндөр ${nf(res.H, 1)} мм, тулгуур ${nf(res.Vs / 1000, 2)} см³, ${nf(res.ts / 3600, 2)} ц, <b>${grp(res.cost)} ₮/ш</b>, бат бөх ${nf(res.kz * 100, 0)} %. Зорилгын функц: өртөг, бат бөх &lt; 75 % бол ×1.6 торгууль (13 × 13 = 169 чиглэл). ${pk === "fdm" ? "FDM-д хавтгай хэвтүүлэх нь тулгуур, хугацааг багасгавч давхарга хоорондын бат бөхийг анхаар." : pk === "sls" ? "SLS-д тулгуургүй тул чиглэл голчлон өндөр (давхаргын тоо) ба багцын нягтад нөлөөлнө." : "MSLA-д хугацаа зөвхөн өндрөөс хамаарна — намхан чиглэл ба цөөн тулгуур."}`);
      } else if (k === "sweep") {
        const rz = res.rz; for (let q = 0; q < 3; q++) { const pts = []; for (let rx = 0; rx <= 180; rx += 10) pts.push([rx, +(analyze(PK[q], rx, rz, false).cost / 1000).toFixed(2)]); X.plotSet(q, pts); }
        refresh(); X.step(2); X.result(`<b>Өнцгийн шүүрдэлт</b> (Z = ${rz}°): FDM ба MSLA-гийн өртөг унжлага/тулгуур, өндрөөс хүчтэй хамаарна; SLS бараг тогтмол (тулгуургүй, багцаар). Муруйн минимумыг «Чиглэл оновчлох»-оор баталгаажуул.`);
      } else if (k === "cmp") {
        const rs = PK.map((pk) => analyze(pk, res.rx, res.rz, false)); rs.forEach(rowOf); X.bars(rs.map((r) => [PROC[r.pk].n.split(" —")[0], Math.round(r.cost), PROC[r.pk].col === "#e7e5e4" ? "#78716c" : PROC[r.pk].col])); X.step(4); refresh();
        const b = rs.reduce((a, q) => q.cost < a.cost ? q : a);
        X.result(`<b>Харьцуулалт (X ${res.rx}°, Z ${res.rz}°, ${Math.round(num(P.qty, 10, 1, 200))} ш):</b> ${rs.map((r) => `${PROC[r.pk].n.split(" —")[0]} ${grp(r.cost)} ₮, ${nf(r.ts / 3600, 2)} ц, Ra ${nf(r.ra, 1)} мкм`).join("; ")}. Хамгийн хямд — <b>${PROC[b.pk].n}</b>. Цөөн ширхэг, функциональ туршилтад FDM; нарийн гадаргуу, жижиг онцлогт MSLA; олон ширхэг, тулгуургүй нарийн хэлбэр, изотроп бат бөхөд SLS тохирно.`);
      }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (run < 0 || !res) return;
      run = Math.min(1, run + dt / 4); const h = run * res.H, sla = res.pk === "sla", y = bg.position.y + (sla ? top() - h * S : 0.12 + h * S);
      clip.normal.set(0, sla ? 1 : -1, 0); clip.constant = sla ? -y : y; layer.position.y = y - bg.position.y; noz.position.set(Math.sin(run * 90) * 1.2, h * S + 0.2, Math.cos(run * 61) * 0.8); gant.position.y = h * S + 0.55;
      if (res.pk === "sls") bed.scale.y = h * S + 0.1;
      if (run >= 1) { run = -1; clip.constant = 1e4; clip.normal.set(0, -1, 0); layer.visible = false; X.act("run", { disabled: false }); show(res); rowOf(res); const key = res.rx + "/" + res.rz; rowsO.add(key); if (rowsO.size >= 2) X.step(1); X.step(5);
        X.result(`<b>${PROC[res.pk].n}:</b> ${res.nL} давхарга × ${nf(res.lay, 3)} мм, тулгуур ${nf(res.Vs / 1000, 2)} см³ (${res.ns} багана), ${nf(res.ts / 3600, 2)} ц/ш, ${grp(res.cost)} ₮/ш. Шатлалын Ra ≈ ${nf(res.ra, 1)} мкм; ачааллын чиглэлийн бат бөх ${nf(res.kz * 100, 0)} %${res.kz < 0.75 ? " — давхарга ачааллын дагуу хуваагдах эрсдэлтэй" : ""}.`); }
    },
    read() { const r = res; if (!r) return []; return [["Процесс", PROC[r.pk].n], ["Өндөр", nf(r.H, 1), "мм"], ["Давхарга", r.nL], ["Тулгуур", nf(r.Vs / 1000, 2), "см³"], ["Хугацаа", nf(r.ts / 3600, 2), "ц/ш"], ["Өртөг", grp(r.cost), "₮/ш"], ["Z-бат бөх", nf(r.kz * 100, 0), "%"]]; },
    busy: () => run >= 0,
    snap: () => ({ seed }),
    load(s) { if (!s) return; seed = (+s.seed >>> 0) || seed; if (run < 0) refresh(); },
    dispose() {},
  };
};

/* ======================= fea — бат бөхийн FEM: тор, ачаалал, хүчдэлийн өнгөт талбар, SF ======================= */
// 8 зангилаат шугаман эзлэхүүн элемент (H8), нэгж куб, E = 1: K (24×24), D (6×6), B₀ (төв дэх 6×24)
function keH8(nu) {
  const D = new Float64Array(36), c = 1 / ((1 + nu) * (1 - 2 * nu)); D[0] = D[7] = D[14] = c * (1 - nu); D[1] = D[2] = D[6] = D[8] = D[12] = D[13] = c * nu; D[21] = D[28] = D[35] = c * (1 - 2 * nu) / 2;
  const NS = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], K = new Float64Array(576), B = new Float64Array(144), DB = new Float64Array(144), B0 = new Float64Array(144), g = 1 / Math.sqrt(3);
  const fillB = (xi, et, ze, Bm) => { Bm.fill(0); for (let a = 0; a < 8; a++) { const [s, t, u] = NS[a], dx = 0.25 * s * (1 + t * et) * (1 + u * ze), dy = 0.25 * t * (1 + s * xi) * (1 + u * ze), dz = 0.25 * u * (1 + s * xi) * (1 + t * et), k = 3 * a;
    Bm[k] = dx; Bm[24 + k + 1] = dy; Bm[48 + k + 2] = dz; Bm[72 + k] = dy; Bm[72 + k + 1] = dx; Bm[96 + k + 1] = dz; Bm[96 + k + 2] = dy; Bm[120 + k] = dz; Bm[120 + k + 2] = dx; } };
  for (const xi of [-g, g]) for (const et of [-g, g]) for (const ze of [-g, g]) {
    fillB(xi, et, ze, B);
    for (let r = 0; r < 6; r++) for (let j = 0; j < 24; j++) { let s = 0; for (let q = 0; q < 6; q++) s += D[r * 6 + q] * B[q * 24 + j]; DB[r * 24 + j] = s; }
    for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) { let s = 0; for (let r = 0; r < 6; r++) s += B[r * 24 + i] * DB[r * 24 + j]; K[i * 24 + j] += s / 8; }
  }
  fillB(0, 0, 0, B0); return { K, D, B0 };
}
M.fea = (X) => {
  const P = X.p, LX = 100, LY = 80, LZ = 20, WT = 10, AT = 10, S = 0.035, MAXE = 30 * 24 * 6;
  const FM = { abs: { n: "ABS", E: 2200, nu: 0.35, sy: 40, rho: 1.05, sf: 2.5 }, pc: { n: "PC", E: 2400, nu: 0.37, sy: 62, rho: 1.2, sf: 2.5 }, pagf: { n: "PA66-GF30 (чийгшсэн)", E: 7500, nu: 0.36, sy: 110, rho: 1.36, sf: 2.0 }, al: { n: "Al 6061-T6", E: 69000, nu: 0.33, sy: 276, rho: 2.7, sf: 1.5 }, st: { n: "S235 ган", E: 210000, nu: 0.3, sy: 235, rho: 7.85, sf: 1.5 } };
  const SHP = { L: "L (хавиргагүй)", rib: "Төв хавиргатай", full: "Бүтэн налуу хавирга" }, LC = { v: "Босоо (тавиурын ачаалал)", z: "Хажуугийн түлхэлт", c: "Хосолсон 45°" };
  let NX = 0, NY = 0, NZ = 0, h = 5, nN = 0, nA = 0, ndof = 0, ke = null, kNu = -1, act = null, EN = null, EL = null, FX = null, FV = null, xU = null, rV = null, zV = null, pV = null, qV = null, dg = null;
  let job = null, sol = null, eso = null, seed = 1, m0 = 0, rec = false; const ue = new Float64Array(24), fe = new Float64Array(24), sv = new Float64Array(6), VM = new Float32Array(MAXE), hs = new Set(), cs = new Set();
  const mt = () => FM[has(FM, P.mat) ? P.mat : "pc"];
  const eid = (i, j, k) => i + NX * (j + NY * k), nid = (i, j, k) => i + (NX + 1) * (j + (NY + 1) * k);
  const inShape = (cx, cy, cz) => { if (cx < WT || cy < AT) return true; const tri = (cx - WT) / 60 + (cy - AT) / 50 <= 1, s = P.shp; return s === "full" ? tri : s === "rib" ? tri && Math.abs(cz - LZ / 2) < 5.01 : false; };
  const keep = (cx, cy) => cx < WT || (cy < AT && cx > LX - 30);
  function grid() { h = +P.h === 10 ? 10 : +P.h === 5 ? 5 : 10 / 3; NX = Math.round(LX / h); NY = Math.round(LY / h); NZ = Math.round(LZ / h); nN = (NX + 1) * (NY + 1) * (NZ + 1); ndof = nN * 3;
    act = new Uint8Array(NX * NY * NZ); for (let k = 0; k < NZ; k++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) act[eid(i, j, k)] = inShape((i + 0.5) * h, (j + 0.5) * h, (k + 0.5) * h) ? 1 : 0; }
  // идэвхтэй элемент, зангилаа, бэхэлгээ (2 боолтны бүс — бүх DOF, доод хэсэг хананд тулна — u_x = 0), ачаалал (гарын үзүүрийн дээд тал)
  function assemble() {
    const m = mt(); if (m.nu !== kNu) { ke = keH8(m.nu); kNu = m.nu; }
    const ids = []; for (let e = 0; e < act.length; e++) if (act[e]) ids.push(e); nA = ids.length; EL = Int32Array.from(ids); EN = new Int32Array(nA * 8);
    const used = new Uint8Array(nN);
    for (let a = 0; a < nA; a++) { const e = EL[a], i = e % NX, j = ((e / NX) | 0) % NY, k = (e / (NX * NY)) | 0, L8 = [nid(i, j, k), nid(i + 1, j, k), nid(i + 1, j + 1, k), nid(i, j + 1, k), nid(i, j, k + 1), nid(i + 1, j, k + 1), nid(i + 1, j + 1, k + 1), nid(i, j + 1, k + 1)];
      for (let q = 0; q < 8; q++) { EN[a * 8 + q] = L8[q]; used[L8[q]] = 1; } }
    FX = new Uint8Array(ndof); FV = new Float64Array(ndof); dg = new Float64Array(ndof); const lc = has(LC, P.lc) ? P.lc : "v", F = num(P.F, 300, 10, 3000), dir = lc === "v" ? [0, -1, 0] : lc === "z" ? [0, 0, 1] : [0, -Math.SQRT1_2, Math.SQRT1_2], ld = [];
    for (let k = 0; k <= NZ; k++) for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
      const n = nid(i, j, k), y = j * h, x = i * h; if (!used[n]) { FX[n * 3] = FX[n * 3 + 1] = FX[n * 3 + 2] = 1; continue; }
      if (i === 0) { if ((y >= 8 && y <= 22) || (y >= 58 && y <= 72)) FX[n * 3] = FX[n * 3 + 1] = FX[n * 3 + 2] = 1; else if (y < 30) FX[n * 3] = 1; }
      if (Math.abs(y - AT) < 1e-6 && x >= LX - 25 - 1e-6) ld.push(n);
    }
    for (const n of ld) for (let d = 0; d < 3; d++) FV[n * 3 + d] = F * dir[d] / ld.length;
    for (let a = 0; a < nA; a++) for (let q = 0; q < 8; q++) { const n = EN[a * 8 + q]; for (let d = 0; d < 3; d++) dg[n * 3 + d] += ke.K[(q * 3 + d) * 25] * m.E * h; }
    for (let d = 0; d < ndof; d++) { if (FX[d]) { FV[d] = 0; dg[d] = 1; } if (!(dg[d] > 0)) dg[d] = 1; }
    xU = new Float64Array(ndof); rV = Float64Array.from(FV); zV = new Float64Array(ndof); pV = new Float64Array(ndof); qV = new Float64Array(ndof);
    let rz = 0, f2 = 0; for (let d = 0; d < ndof; d++) { zV[d] = rV[d] / dg[d]; pV[d] = zV[d]; rz += rV[d] * zV[d]; f2 += FV[d] * FV[d]; }
    job = { it: 0, rz, fn: Math.sqrt(f2) || 1, nl: ld.length, lc, F }; sol = null; return ld.length;
  }
  function Kmul(p, q) {
    q.fill(0); const K = ke.K, sE = mt().E * h;
    for (let a = 0; a < nA; a++) { const b = a * 8; for (let i = 0; i < 8; i++) { const n = EN[b + i] * 3; ue[i * 3] = p[n]; ue[i * 3 + 1] = p[n + 1]; ue[i * 3 + 2] = p[n + 2]; }
      for (let r = 0; r < 24; r++) { let s = 0; const kr = r * 24; for (let c = 0; c < 24; c++) s += K[kr + c] * ue[c]; fe[r] = s * sE; }
      for (let i = 0; i < 8; i++) { const n = EN[b + i] * 3; q[n] += fe[i * 3]; q[n + 1] += fe[i * 3 + 1]; q[n + 2] += fe[i * 3 + 2]; } }
    for (let d = 0; d < ndof; d++) if (FX[d]) q[d] = 0;
  }
  // Якобийн урьдчилсан нөхцөлтэй хосмог градиент — нэг кадрт ≤ 7 мс
  function cg(budget) {
    const t0 = performance.now(), J = job;
    while (performance.now() - t0 < budget) {
      Kmul(pV, qV); let pq = 0; for (let d = 0; d < ndof; d++) pq += pV[d] * qV[d]; const al = J.rz / (pq || 1e-30); let rr = 0;
      for (let d = 0; d < ndof; d++) { xU[d] += al * pV[d]; rV[d] -= al * qV[d]; rr += rV[d] * rV[d]; }
      J.it++; if (Math.sqrt(rr) / J.fn < 1e-6 || J.it > 4000 || !Number.isFinite(rr)) return true;
      let rz = 0; for (let d = 0; d < ndof; d++) { zV[d] = rV[d] / dg[d]; rz += rV[d] * zV[d]; } const be = rz / (J.rz || 1e-30); J.rz = rz; for (let d = 0; d < ndof; d++) pV[d] = zV[d] + be * pV[d];
    }
    return false;
  }
  function stresses() {
    const m = mt(), D = ke.D, B0 = ke.B0; let smax = 0, dmax = 0;
    for (let a = 0; a < nA; a++) { const b = a * 8; for (let i = 0; i < 8; i++) { const n = EN[b + i] * 3; ue[i * 3] = xU[n]; ue[i * 3 + 1] = xU[n + 1]; ue[i * 3 + 2] = xU[n + 2]; }
      for (let r = 0; r < 6; r++) { let s = 0; for (let c = 0; c < 24; c++) s += B0[r * 24 + c] * ue[c]; fe[r] = s / h; }
      for (let r = 0; r < 6; r++) { let s = 0; for (let q = 0; q < 6; q++) s += D[r * 6 + q] * fe[q]; sv[r] = s * m.E; }
      const vm = Math.sqrt(0.5 * ((sv[0] - sv[1]) ** 2 + (sv[1] - sv[2]) ** 2 + (sv[2] - sv[0]) ** 2) + 3 * (sv[3] ** 2 + sv[4] ** 2 + sv[5] ** 2)); VM[a] = vm; if (vm > smax) smax = vm; }
    for (let n = 0; n < nN; n++) dmax = Math.max(dmax, Math.hypot(xU[n * 3], xU[n * 3 + 1], xU[n * 3 + 2]));
    const mass = nA * h ** 3 * m.rho / 1000;
    return { smax, dmax, mass, sf: m.sy / (smax || 1e-9), nA, it: job.it, lc: job.lc, F: job.F };
  }

  /* ---- 3D: хана, боолт, элементүүд (InstancedMesh, фон Мизесийн өнгө), ачааллын сум ---- */
  const fg = new T.Group(); fg.scale.setScalar(S); fg.position.set(-1.6, 0.9, 0); X.g.add(fg);
  X.add(new T.Mesh(boxG(0.5, 3.6, 2.6), own(X, "#cbd5e1", { r: 0.9 })), -1.85, 0, 0);
  for (const y of [15, 65]) { const b = X.cyl(4, 4, 6, "#475569", { m: 0.8 }); b.rotation.z = Math.PI / 2; b.position.set(14, y, 0); fg.add(b); }
  const heat = pal(X, HEAT), im = imesh(X, new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.55 }), MAXE, fg); im.count = 0;
  const arM = own(X, "#dc2626", { e: "#991b1b", ei: 0.5 }), arrows = [0, 1, 2].map(() => { const g = new T.Group(), c = new T.Mesh(new T.ConeGeometry(2.6, 7, 14), arM), s = new T.Mesh(new T.CylinderGeometry(0.9, 0.9, 14, 8), arM); c.rotation.x = Math.PI; c.position.y = 3.5; s.position.y = 14; g.add(c, s); fg.add(g); return g; });
  X.tag(im, "Шугаман H8 элементүүд — фон Мизесийн хүчдэл"); const sc = stand(X, 2.4, 1.7, 0.45, { px: 768 }); X.add(sc.g, 3.4, 0, -0.9, -0.45);
  function drawMesh() {
    const sm = sol ? sol.smax || 1 : 1, def = P.def && sol ? 8 / (sol.dmax || 1) : 0, cm = P.cm === "sf" ? mt().sy / mt().sf : sm;
    for (let a = 0; a < nA; a++) { const e = EL[a], i = e % NX, j = ((e / NX) | 0) % NY, k = (e / (NX * NY)) | 0; let dx = 0, dy = 0, dz = 0;
      if (def) for (let q = 0; q < 8; q++) { const n = EN[a * 8 + q] * 3; dx += xU[n]; dy += xU[n + 1]; dz += xU[n + 2]; }
      put(im, a, (i + 0.5) * h + dx / 8 * def, (j + 0.5) * h + dy / 8 * def, (k + 0.5) * h - LZ / 2 + dz / 8 * def, h * 0.93, h * 0.93, h * 0.93);
      im.setColorAt(a, sol ? heat(VM[a] / cm) : heat(0.02)); }
    im.count = nA; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    const lc = has(LC, P.lc) ? P.lc : "v", dir = lc === "v" ? [0, -1, 0] : lc === "z" ? [0, 0, 1] : [0, -Math.SQRT1_2, Math.SQRT1_2];
    _v2.set(dir[0], dir[1], dir[2]); _q.setFromUnitVectors(_s.set(0, -1, 0), _v2);
    arrows.forEach((g, q) => { g.quaternion.copy(_q); g.position.set(LX - 18 + q * 7, AT + 1, -LZ / 2 + 4 + q * 6); g.position.addScaledVector(_v2, -1); });
  }
  function drawScr() {
    const m = mt(), s = sol;
    sc.scr.set((c, W, H) => {
      txt(c, `${SHP[P.shp] || ""} · ${m.n}`, 24, 34, { f: F(24), mw: W - 48 });
      const g2 = c.createLinearGradient(24, 0, W - 24, 0); HEAT.forEach((hx, i) => g2.addColorStop(i / (HEAT.length - 1), hx)); c.fillStyle = g2; c.fillRect(24, 66, W - 48, 26);
      const top = P.cm === "sf" ? m.sy / m.sf : s ? s.smax : 0; txt(c, "0", 24, 108, { f: F(18, 600), c: "#94a3b8" }); txt(c, `${nf(top, 1)} МПа${P.cm === "sf" ? " (= σ_y/SF_шаард.)" : ""}`, W - 24, 108, { f: F(18, 600), c: "#94a3b8", a: "right" });
      const L2 = s ? [["Элемент · DOF", `${s.nA} · ${grp(ndof)}`], ["CG давталт", `${s.it}`], ["σ_vm max", `${nf(s.smax, 1)} МПа`], ["δ max", `${nf(s.dmax, 3)} мм`], ["Масс", `${nf(s.mass, 1)} г`], ["SF (шаард. ${m.sf})", nf(s.sf, 2)]] : [["Бодож байна…", job ? `CG ${job.it}` : ""]];
      L2.forEach(([a, b], i) => { const y = 150 + i * 52; txt(c, a, 24, y, { f: F(21, 600), c: "#94a3b8" }); txt(c, b, W - 24, y, { f: F(24), a: "right", c: i === 5 ? (s.sf >= m.sf ? "#4ade80" : "#f87171") : "#e2e8f0" }); });
      if (eso) txt(c, `ESO алхам ${eso.k}: масс −${nf(100 * (1 - (s ? s.mass : m0) / (m0 || 1)), 1)} %`, 24, H - 24, { f: F(20), c: "#38bdf8" });
    });
  }
  function rebuild(keepAct) { if (!keepAct) grid(); assemble(); drawMesh(); drawScr(); }
  function connected() { // хананаас (x = 0) нүүрээр холбогдсон элементүүд
    const seen = new Uint8Array(act.length), st = []; for (let k = 0; k < NZ; k++) for (let j = 0; j < NY; j++) { const e = eid(0, j, k); if (act[e]) { seen[e] = 1; st.push(e); } }
    while (st.length) { const e = st.pop(), i = e % NX, j = ((e / NX) | 0) % NY, k = (e / (NX * NY)) | 0;
      for (const [a, b, c] of [[i + 1, j, k], [i - 1, j, k], [i, j + 1, k], [i, j - 1, k], [i, j, k + 1], [i, j, k - 1]]) { if (a < 0 || b < 0 || c < 0 || a >= NX || b >= NY || c >= NZ) continue; const q = eid(a, b, c); if (act[q] && !seen[q]) { seen[q] = 1; st.push(q); } } }
    for (let e = 0; e < act.length; e++) if (act[e] && !seen[e]) act[e] = 0;
  }
  function esoStep() {
    const m = mt(), s = sol; X.plot(0, +(100 * (1 - s.mass / m0)).toFixed(2), +s.sf.toFixed(3));
    if (s.sf < m.sf || eso.k >= 14) { if (eso.prev && s.sf < m.sf) { act = eso.prev; eso.prev = null; eso.fin = true; rebuild(true); return; } finishEso(); return; }
    const rr = 0.04 + 0.02 * eso.k, cand = []; for (let a = 0; a < nA; a++) { const e = EL[a], i = e % NX, j = ((e / NX) | 0) % NY; if (!keep((i + 0.5) * h, (j + 0.5) * h) && VM[a] < rr * s.smax) cand.push([VM[a], e]); }
    cand.sort((p, q) => p[0] - q[0]); const lim = Math.max(1, Math.round(nA * 0.06)); if (!cand.length) { finishEso(); return; }
    eso.prev = act.slice(); for (let q = 0; q < Math.min(lim, cand.length); q++) act[cand[q][1]] = 0; connected(); eso.k++;
    let tip = false; for (let e = 0; e < act.length && !tip; e++) if (act[e] && ((e % NX) + 0.5) * h > LX - 30 && ((((e / NX) | 0) % NY) + 0.5) * h < AT) tip = true;
    if (!tip) { act = eso.prev; eso.prev = null; eso.fin = true; }
    rebuild(true);
  }
  function finishEso() {
    const s = sol, m = mt(), red = 100 * (1 - s.mass / m0); eso = null; X.act("eso", { disabled: false }); X.step(4); if (red >= 20 && s.sf >= m.sf) X.step(5);
    X.row([`ESO (${SHP[P.shp]})`, m.n, +h.toFixed(2), s.nA, job.F, +s.smax.toFixed(1), +s.dmax.toFixed(3), +s.mass.toFixed(1), +s.sf.toFixed(2)]);
    X.result(`<b>ESO хөнгөлөлт дууслаа:</b> масс ${nf(m0, 1)} → <b>${nf(s.mass, 1)} г</b> (−${nf(red, 1)} %), SF ${nf(s.sf, 2)} (шаардлага ${m.sf}). Бага хүчдэлтэй элементийг алхам бүрт (≤ 6 %) хасч, ачааллын зам (хавирга, налуу тулгуур) үлдэв — бүтээгдэхүүний хэлбэрийг үүнээс сэдэвлэж, цутгах/хэвлэх технологид тохируулна.`);
  }

  return {
    title: "Бүтээгдэхүүний бат бөхийн FEM: тор, бэхэлгээ, ачааллын тохиолдол, хүчдэлийн өнгөт талбар ба SF",
    goal: "Хананд бэхлэх тавиурын <b>кронштейн</b>-д 3D эзлэхүүн элементийн <b>FEM</b> шинжилгээ хийх: торын хэмжээ, хавиргын хэлбэр, материал, <b>ачааллын тохиолдол</b>-ыг (ашиглалт, хажуугийн түлхэлт) өөрчилж <b>фон Мизесийн хүчдэл</b>, хотойлт, <b>аюулгүйн коэффициент</b>-ыг тооцох; ESO аргаар бага ачаалалтай материалыг хасч <b>массыг бууруулах</b>.",
    kit: ["FEM бодогч: 8 зангилаат шугаман элемент (H8), Гауссын 2×2×2", "Якобийн урьдчилсан нөхцөлтэй хосмог градиент (PCG)", "Материалын сан: ABS, PC, PA66-GF30, Al 6061-T6, S235", "ESO (Evolutionary Structural Optimization) модуль"],
    theory: "<p><b>FEM:</b> K·u = f, K = Σ<sub>e</sub>∫B<sup>T</sup>DB dV (H8, 2×2×2 Гаусс; ижил хэмжээт куб элементэд K<sub>e</sub> = E·h·K̂(ν)). Шугаман уян, жижиг хэв гажилт. Бэхэлгээ: 2 боолтны бүс (бүх DOF = 0), хананд тулах доод хэсэг (u<sub>x</sub> = 0). Ачаалал: гарын үзүүрийн 25 мм-т жигд тархсан F.</p>" +
      "<p><b>Хүчдэл:</b> σ = D·B<sub>0</sub>·u<sub>e</sub> (элементийн төв); σ<sub>vm</sub> = √(½[(σ<sub>x</sub>−σ<sub>y</sub>)² + (σ<sub>y</sub>−σ<sub>z</sub>)² + (σ<sub>z</sub>−σ<sub>x</sub>)²] + 3(τ<sub>xy</sub>² + τ<sub>yz</sub>² + τ<sub>zx</sub>²)). <b>SF</b> = σ<sub>y</sub>/σ<sub>vm,max</sub>; хуванцарт мөлхөлт, температур, чийгийн нөлөөгөөр SF ≥ 2–2.5, металлд ≥ 1.5 (сургалтын утга). Бүдүүн торд хүчдэлийн оргил дутуу гарна — торыг нягтруулж тогтворжилтыг шалгана.</p>" +
      "<p><b>ESO</b> (Xie & Steven): σ<sub>vm</sub> &lt; RR·σ<sub>max</sub> элементүүдийг хасч, RR-ийг алхам бүрт өсгөнө; хананаас тасарсан хэсгийг арилгаж, SF шаардлагаас доош ормогц өмнөх алхамд буцна.</p>",
    safety: "FEM-ийн үр дүн нь загвар — бэхэлгээ, ачаалал, материалын таамаглалаас хамаарна; эцсийн бүтээгдэхүүнийг стандартын туршилтаар (жишээ нь тавилгад EN 16122) баталгаажуулна. Хананд бэхлэхдээ хананы материалд тохирох дюбель, боолт хэрэглэнэ.",
    steps: ["Кронштейнийг бодож σ_vm, δ, SF-ийг бүртгэнэ", "Торыг нягтруулж үр дүнгийн өөрчлөлтийг харьцуулна", "Хажуугийн/хосолсон ачааллыг шалгана", "Хуванцар материалд SF шаардлагыг хангана", "ESO-оор хөнгөлнө", "Массыг ≥ 20 % бууруулж SF-ийг хадгална"],
    params: [
      { k: "shp", n: "Хэлбэр", opts: Object.entries(SHP), v: "rib" },
      { k: "mat", n: "Материал", opts: Object.entries(FM).map(([k, v]) => [k, v.n]), v: "pc" },
      { k: "h", n: "Элементийн хэмжээ h", opts: [["10", "10 мм (бүдүүн)"], ["5", "5 мм (дунд)"], ["3.33", "3.3 мм (нарийн)"]], v: "5" },
      { k: "lc", n: "Ачааллын тохиолдол", opts: Object.entries(LC), v: "v" },
      { k: "F", n: "Ачаалал F", u: "Н", min: 20, max: 1500, step: 10, v: 250 },
      { k: "cm", n: "Өнгөний хуваарь", opts: [["vm", "σ_vm (0…max)"], ["sf", "σ_y / SF_шаард. хүртэл"]], v: "vm" },
      { k: "def", n: "Хэв гажилтыг томруулж харуулах", bool: true, v: true },
    ],
    actions: [{ k: "solve", n: "Бодож бүртгэх", pri: true, icon: "calc" }, { k: "eso", n: "ESO-оор хөнгөлөх", icon: "zap" }, { k: "reset", n: "Хэлбэрийг сэргээх", icon: "reset" }],
    chart: { x: "Хасагдсан масс, %", y: "Аюулгүйн коэффициент SF", type: "both", series: [{ n: "Хувилбар / ESO алхам", c: "#2563eb" }] },
    cols: ["Хувилбар", "Материал", "h, мм", "Элемент", "F, Н", "σ_vm max, МПа", "δ max, мм", "Масс, г", "SF"],
    view: { pos: [0.4, 3.8, 7.6], target: [0.2, 2.0, 0] },
    reset() { seed = newSeed(); eso = null; rec = false; m0 = 0; hs.clear(); cs.clear(); X.act("eso", { disabled: false }); X.plotClear(); X.result(null); rebuild(false); X.chartCfg({ lines: [{ y: mt().sf, n: "SF шаардлага", c: "#ef4444" }] }); },
    onParam(k) { if (k === "cm" || k === "def") { drawMesh(); drawScr(); return; } if (eso) { eso = null; X.act("eso", { disabled: false }); } if (k === "mat") X.chartCfg({ lines: [{ y: mt().sf, n: "SF шаардлага", c: "#ef4444" }] }); m0 = 0; rebuild(false); },
    onAction(k) {
      if (k === "solve") { rec = true; if (sol) { rec = false; recRow(); } }
      else if (k === "eso") { if (P.shp !== "full") { X.setParam("shp", "full"); rebuild(false); X.note("ESO-д бүтэн налуу хавирга (дизайны бүс) сонгов"); } eso = { k: 0, prev: null }; m0 = 0; X.plotClear(); X.act("eso", { disabled: true }); if (sol) { m0 = sol.mass; esoStep(); } }
      else if (k === "reset") { eso = null; X.act("eso", { disabled: false }); m0 = 0; rebuild(false); }
    },
    tick(dt) {
      if (!job || sol) return;
      if (cg(isLow() ? 5 : 7)) { sol = stresses(); if (eso && !m0) m0 = sol.mass; drawMesh(); drawScr(); if (rec) { rec = false; recRow(); } if (eso) { if (eso.fin) finishEso(); else esoStep(); } }
      else if (job.it % 40 < 8) drawScr();
    },
    read() { const s = sol; if (!s) return [["Төлөв", job ? `CG давталт ${job.it}` : "—"]]; return [["Элемент", s.nA], ["σ_vm max", nf(s.smax, 1), "МПа"], ["δ max", nf(s.dmax, 3), "мм"], ["SF", nf(s.sf, 2)], ["Масс", nf(s.mass, 1), "г"], ["CG давталт", s.it]]; },
    busy: () => !!eso || (!!job && !sol),
    snap: () => ({ seed }),
    load(s) { if (!s) return; seed = (+s.seed >>> 0) || seed; },
    dispose() {},
  };
  function recRow() {
    const s = sol, m = mt(); X.row([`${SHP[P.shp]}, ${LC[s.lc].split(" (")[0]}`, m.n, +h.toFixed(2), s.nA, s.F, +s.smax.toFixed(1), +s.dmax.toFixed(3), +s.mass.toFixed(1), +s.sf.toFixed(2)]);
    hs.add(h.toFixed(1)); cs.add(s.lc); X.step(0); if (hs.size >= 2) X.step(1); if (cs.size >= 2) X.step(2); if ((P.mat === "abs" || P.mat === "pc" || P.mat === "pagf") && s.sf >= m.sf) X.step(3);
    X.result(`<b>${SHP[P.shp]}, ${m.n}, ${LC[s.lc]}:</b> ${s.nA} элемент (h = ${nf(h, 2)} мм), CG ${s.it} давталт. σ<sub>vm,max</sub> = <b>${nf(s.smax, 1)} МПа</b> (боолтны бүс ба гарын суурийн булан), δ<sub>max</sub> = ${nf(s.dmax, 3)} мм, <b>SF = ${nf(s.sf, 2)}</b> ${s.sf >= m.sf ? "≥" : "<"} ${m.sf}. ${s.sf < m.sf ? "Хавирга нэмэх, материал солих эсвэл гарын өндрийг ихэсгэ." : ""} ${hs.size >= 2 ? "Торыг нягтруулахад оргил хүчдэл өсдөг — булангийн хүчдэлийн төвлөрлийг бүдүүн тор «зөөлрүүлнэ»." : ""}`);
  }
};

/* ======================= mold — хэвэнд шахах: дүүргэлт, хэвний хаалга, хөргөлт, цикл ======================= */
M.mold = (X) => {
  const P = X.p, GX = 60, GZ = 40, CS = 2, NC = GX * GZ, NM = 200;
  // power-law: n, m0 (Па·сⁿ, T_m-д), b (1/°C); α (мм²/с); T_m, T_w, T_e (°C); ρ (г/см³); үнэ ₮/кг — сургалтын утга
  const MT = { pp: { n: "PP (полипропилен)", k: 0.33, m0: 30000, b: 0.02, a: 0.09, Tm: 230, Tw: 40, Te: 90, rho: 0.9, pr: 6500 }, abs: { n: "ABS", k: 0.3, m0: 60000, b: 0.025, a: 0.11, Tm: 240, Tw: 60, Te: 95, rho: 1.05, pr: 9000 },
    pc: { n: "PC (поликарбонат)", k: 0.65, m0: 10000, b: 0.03, a: 0.13, Tm: 300, Tw: 90, Te: 130, rho: 1.2, pr: 12000 }, pa66: { n: "PA66", k: 0.6, m0: 5000, b: 0.02, a: 0.1, Tm: 285, Tw: 80, Te: 160, rho: 1.14, pr: 11000 } };
  const GT = { edge: "Захын хаалга (богино тал)", center: "Төвийн (зүү) хаалга", two: "Хоёр хаалга", fan: "Сэнсэн хаалга (бүтэн өргөн)" }, MC = { s: [60, 120, 25000, "60 т / 120 МПа"], m: [120, 160, 35000, "120 т / 160 МПа"], l: [200, 200, 50000, "200 т / 200 МПа"] };
  const dist = new Float64Array(NC), part = new Uint8Array(NC), th = new Float32Array(NC), tc = new Float32Array(NC), ord = new Int32Array(NC), HP = new Int32Array(NC * 8), HK = new Float64Array(NC * 8);
  let seed = 1, fill = -1, open = 0, openT = 0, R = null, gates = [], marks = [], gSeen = new Set(), hSeen = new Set();
  const mat = () => MT[has(MT, P.mat) ? P.mat : "pp"], mc = () => MC[has(MC, P.mach) ? P.mach : "m"], hh = () => num(P.h, 2, 0.6, 5);
  function geom() {
    const h = hh(), cx0 = 85 / CS, cz0 = 40 / CS; let n = 0;
    for (let z = 0; z < GZ; z++) for (let x = 0; x < GX; x++) { const c = z * GX + x, inH = P.hole && Math.hypot(x + 0.5 - cx0, z + 0.5 - cz0) < 11 / CS; part[c] = inH ? 0 : 1; th[c] = P.rim && (x < 2 || z < 2 || x >= GX - 2 || z >= GZ - 2) ? h * 1.35 : h; n += part[c]; }
    const g = has(GT, P.gate) ? P.gate : "edge"; gates = g === "edge" ? [19 * GX, 20 * GX] : g === "center" ? [20 * GX + 30, 19 * GX + 30] : g === "two" ? [9 * GX, 30 * GX] : Array.from({ length: GZ }, (_, z) => z * GX);
    return n;
  }
  // Дийкстра (8 хөрш, нэг алхмын «зардал» = зай / (h_дундаж/h)²) → урсгалын фронтын ирэх зай; дүүргэлтийн дараалал (эзлэхүүний хувь)
  function flow() {
    dist.fill(Infinity); let hn = 0; const h0 = hh();
    const push = (c, d) => { let i = hn++; while (i > 0) { const p = (i - 1) >> 1; if (HK[p] <= d) break; HK[i] = HK[p]; HP[i] = HP[p]; i = p; } HK[i] = d; HP[i] = c; };
    const pop = () => { const c = HP[0], last = HK[--hn], lc = HP[hn]; let i = 0; for (;;) { let k = 2 * i + 1; if (k >= hn) break; if (k + 1 < hn && HK[k + 1] < HK[k]) k++; if (HK[k] >= last) break; HK[i] = HK[k]; HP[i] = HP[k]; i = k; } HK[i] = last; HP[i] = lc; return c; };
    for (const g of gates) if (part[g]) { dist[g] = 0; push(g, 0); }
    while (hn > 0 && hn < NC * 8 - 8) { const d0 = HK[0], c = pop(); if (d0 > dist[c]) continue; const x = c % GX, z = (c / GX) | 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const X2 = x + dx, Z2 = z + dz; if (X2 < 0 || Z2 < 0 || X2 >= GX || Z2 >= GZ) continue; const q = Z2 * GX + X2; if (!part[q]) continue;
        const sp = ((th[c] + th[q]) / (2 * h0)) ** 2, nd = d0 + (dx && dz ? Math.SQRT2 : 1) * CS / sp; if (nd < dist[q]) { dist[q] = nd; push(q, nd); } } }
    let n = 0; for (let c = 0; c < NC; c++) if (part[c] && Number.isFinite(dist[c])) ord[n++] = c;
    const o = Array.from(ord.subarray(0, n)).sort((a, b) => dist[a] - dist[b]); tc.fill(2); o.forEach((c, i) => (tc[c] = (i + 1) / n));
    let Lf = 0; for (const c of o) Lf = Math.max(Lf, dist[c]); return { n, Lf };
  }
  // шахах даралт: power-law хавтгай суваг ΔP = 2·L·m·γ̇ⁿ/h_e, γ̇ = (2(2n+1)/n)·q/h_e², хөлдсөн давхарга ба бөөнийн хөргөлттэй
  function press(tf, A, Lf) {
    const m = mat(), h = hh(), Tm = m.Tm + num(P.dTm, 0, -30, 30), Tw = m.Tw + num(P.dTw, 0, -30, 30), tau = h * h / (Math.PI ** 2 * m.a), Tb = Tw + (Tm - Tw) * Math.exp(-(tf / 2) / (3 * tau));
    const mu = m.m0 * Math.exp(-m.b * (Tb - m.Tm)), he = Math.max(0.35 * h, h - 2 * 0.6 * Math.sqrt(m.a * tf / 2)), q = A * h / tf / Math.max(1, A / Math.max(1, Lf)), gam = (2 * (2 * m.k + 1) / m.k) * q / (he * he);
    return { P: 1.15 * 2 * Lf * mu * Math.pow(gam, m.k) / he / 1e6 + 3, Tb, he, gam };
  }
  function cool() { const m = mat(), h = hh(), Tm = m.Tm + num(P.dTm, 0, -30, 30), Tw = m.Tw + num(P.dTw, 0, -30, 30), r = (4 / Math.PI) * (Tm - Tw) / Math.max(1, m.Te - Tw); return { tc: r > 1 ? h * h / (Math.PI ** 2 * m.a) * Math.log(r) : NaN, Tm, Tw }; }
  function solve() {
    const A = geom() * CS * CS, f = flow(), tf = num(P.tf, 1.2, 0.1, 10), pr = press(tf, A, f.Lf), mm = mc(), ncav = +P.ncav || 1, fs = Math.min(1, mm[1] / pr.P), co = cool(), m = mat();
    const clampT = 0.5 * Math.min(pr.P, mm[1]) * A * ncav / 9810, thold = 0.3 * co.tc + 0.5, cyc = tf + thold + co.tc + 3 + 0.4 * (ncav - 1), g = A * hh() * m.rho / 1000;
    marks = []; for (let z = 1; z < GZ - 1; z++) for (let x = 1; x < GX - 1; x++) { const c = z * GX + x; if (!part[c] || dist[c] < 8 || tc[c] > fs) continue; let ridge = false, mx = true;
      for (const [a, b] of [[-1, 1], [-GX, GX], [-GX - 1, GX + 1], [-GX + 1, GX - 1]]) { const p = c + a, q = c + b; if (part[p] && part[q] && dist[p] < dist[c] - 0.6 && dist[q] < dist[c] - 0.6) ridge = true; if ((part[p] && dist[p] > dist[c]) || (part[q] && dist[q] > dist[c])) mx = false; }
      if (ridge || mx) marks.push([x, z, mx ? 1 : 0]); }
    return { A, Lf: f.Lf, tf, P: pr.P, he: pr.he, Tb: pr.Tb, fs, clampT, ok: fs >= 1 && clampT <= mm[0], flash: clampT > mm[0], tcool: co.tc, thold, cyc, pph: 3600 / cyc * ncav, cost: cyc / 3600 * mm[2] / ncav + g * m.pr / 1000, g, nw: marks.filter((q) => !q[2]).length, na: marks.filter((q) => q[2]).length };
  }

  /* ---- 3D: босоо шахах машин (суурь, хавтан, баганууд, хэвний хоёр тал), хажуугийн шахах нэгж, эд ангийн дүүргэлтийн талбар ---- */
  const steel = own(X, "#94a3b8", { m: 0.85, r: 0.3 }), body = own(X, "#1e3a8a", { r: 0.5 }), mold = own(X, "#64748b", { m: 0.7, r: 0.35 });
  X.add(new T.Mesh(boxG(5.2, 1.0, 3.4), body), 0, 0, 0); X.add(new T.Mesh(boxG(4.4, 0.3, 3.0), steel), 0, 1.0, 0);
  const bHalf = X.add(new T.Mesh(boxG(3.2, 0.7, 2.4), mold), 0, 1.3, 0); X.tag(bHalf, "Хэвний хөдөлгөөнгүй (B) тал — хөндий");
  for (const [x, z] of [[-1.9, -1.25], [1.9, -1.25], [-1.9, 1.25], [1.9, 1.25]]) X.add(X.cyl(0.09, 0.09, 4.2, "#cbd5e1", { m: 0.9, r: 0.2 }), x, 1.0, z);
  const top = new T.Group(); X.g.add(top); const aHalf = new T.Mesh(boxG(3.2, 0.7, 2.4), mold); top.add(aHalf); const upl = new T.Mesh(boxG(4.4, 0.3, 3.0), steel); upl.position.y = 0.7; top.add(upl);
  const cylc = X.cyl(0.45, 0.45, 1.2, "#334155", { m: 0.6 }); cylc.position.y = 1.0; top.add(cylc); X.tag(aHalf, "Хэвний хөдөлгөөнт (A) тал");
  X.add(X.cyl(0.32, 0.32, 0.1, "#334155"), 0, 5.2, 0);
  const inj = new T.Group(); inj.position.set(1.6, 2.0, 0); X.g.add(inj); const bar = X.cyl(0.22, 0.22, 3.2, "#475569", { m: 0.7 }); bar.rotation.z = -Math.PI / 2; inj.add(bar);
  const hop = X.lathe([[0.05, 0], [0.5, 0.7], [0.5, 0.9]], "#94a3b8", { m: 0.5, side: 2 }); hop.position.set(2.4, 0.2, 0); inj.add(hop); X.tag(bar, "Шахах нэгж: цилиндр, шнек, хушуу"); X.tag(hop, "Түүхий эдийн бункер");
  const pg = new T.Group(); pg.scale.setScalar(0.02); pg.position.set(0, 2.005, 0); X.g.add(pg);
  const pgeo = new T.PlaneGeometry(GX * CS, GZ * CS, GX, GZ); pgeo.rotateX(-Math.PI / 2); pgeo.setAttribute("color", new T.BufferAttribute(new Float32Array(pgeo.attributes.position.count * 3), 3));
  const pm = new T.Mesh(pgeo, own(X, "#ffffff", { vc: true, r: 0.6 })); pg.add(pm); X.tag(pm, "Хөндий: хайлмалын фронт (өнгө — дүүргэлтийн хугацаа)");
  const VC = new Int32Array(pgeo.attributes.position.count); for (let iy = 0; iy <= GZ; iy++) for (let ix = 0; ix <= GX; ix++) VC[iy * (GX + 1) + ix] = Math.min(iy, GZ - 1) * GX + Math.min(ix, GX - 1);
  const mk = imesh(X, new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ toneMapped: false }), NM, pg), gm = imesh(X, new T.SphereGeometry(1, 12, 8), own(X, "#f59e0b", { e: "#f59e0b", ei: 0.6 }), GZ, pg);
  const heat = pal(X, ["#1d4ed8", "#06b6d4", "#22c55e", "#facc15", "#ef4444"]), cE = X.col("#0f172a"), cH = X.col("#475569"), cS = X.col("#7f1d1d"), cW = X.col("#a855f7"), cA = X.col("#fde047");
  const sc = stand(X, 2.4, 1.7, 0.45, { px: 768 }); X.add(sc.g, -4.0, 0, -0.4, 0.45);
  function paint(fr) {
    const ca = pgeo.attributes.color.array, lim = Math.min(fr, R ? R.fs : 1);
    for (let v = 0; v < VC.length; v++) { const c = VC[v], col = !part[c] ? cH : tc[c] <= lim ? heat(tc[c]) : fr >= 1 && R && R.fs < 1 ? cS : cE; ca[v * 3] = col.r; ca[v * 3 + 1] = col.g; ca[v * 3 + 2] = col.b; }
    pgeo.attributes.color.needsUpdate = true;
  }
  function placeMarks(show) {
    for (let i = 0; i < NM; i++) { const q = marks[i]; if (show && q) { put(mk, i, (q[0] + 0.5) * CS - 60, 0.8, (q[1] + 0.5) * CS - 40, q[2] ? 2.6 : 1.6, 1.2, q[2] ? 2.6 : 1.6); mk.setColorAt(i, q[2] ? cA : cW); } else hide(mk, i); }
    mk.instanceMatrix.needsUpdate = true; if (mk.instanceColor) mk.instanceColor.needsUpdate = true;
    for (let i = 0; i < GZ; i++) { const g = gates[i]; if (g != null && i < gates.length) put(gm, i, (g % GX + 0.5) * CS - 60, 1.5, (((g / GX) | 0) + 0.5) * CS - 40, 2, 2, 2); else hide(gm, i); } gm.instanceMatrix.needsUpdate = true;
  }
  function chart() {
    const m = mat(), co = cool();
    if (P.cv === "u") { const pts = []; const A = R.A; for (let t = 0.2; t <= 8.01; t += 0.2) pts.push([+t.toFixed(1), +press(t, A, R.Lf).P.toFixed(1)]); X.chartCfg({ x: "Дүүргэлтийн хугацаа, с", y: "Шахах даралт, МПа", type: "line", series: [{ n: "Шаардлагатай даралт", c: "#2563eb" }], lines: [{ y: mc()[1], n: "Машины дээд даралт", c: "#ef4444" }, { x: R.tf, n: "Одоогийн", c: "#64748b" }] }); X.plotSet(0, pts); }
    else { const h = hh(), k = Math.PI ** 2 * m.a / (h * h), a = [], b = []; for (let t = 0; t <= Math.max(4, (co.tc || 10) * 1.6); t += Math.max(0.1, (co.tc || 10) / 40)) { a.push([+t.toFixed(2), +Math.min(co.Tm, co.Tw + (co.Tm - co.Tw) * 4 / Math.PI * Math.exp(-k * t)).toFixed(1)]); b.push([+t.toFixed(2), +(co.Tw + (co.Tm - co.Tw) * 8 / Math.PI ** 2 * Math.exp(-k * t)).toFixed(1)]); }
      X.chartCfg({ x: "Хөргөлтийн хугацаа, с", y: "Температур, °C", type: "line", series: [{ n: "Төв T(t)", c: "#dc2626" }, { n: "Дундаж T(t)", c: "#2563eb" }], lines: [{ y: m.Te, n: "Гаргах темп.", c: "#16a34a" }] }); X.plotSet(0, a); X.plotSet(1, b); }
  }
  function drawScr() {
    const r = R, m = mat(), mm = mc();
    sc.scr.set((c, W, H) => {
      txt(c, `${m.n} · h ${nf(hh(), 1)} мм · ${GT[P.gate] || ""}`, 24, 34, { f: F(22), mw: W - 48 });
      const L2 = [["Урсгалын урт L_f", `${nf(r.Lf, 0)} мм`], ["Шахах даралт", `${nf(r.P, 1)} / ${mm[1]} МПа`], ["Дүүргэлт", r.fs >= 1 ? "бүрэн" : `${nf(r.fs * 100, 0)} % — дутуу цутгалт`], ["Хавчих хүч", `${nf(r.clampT, 1)} / ${mm[0]} т`],
        ["Хөргөлт t_c", Number.isFinite(r.tcool) ? `${nf(r.tcool, 1)} с` : "T_w ≥ T_e"], ["Цикл · гарц", `${nf(r.cyc, 1)} с · ${grp(r.pph)} ш/ц`], ["Нийлэх шугам · агаар", `${r.nw} · ${r.na} нүд`]];
      L2.forEach(([a, b], i) => { const y = 84 + i * 56; txt(c, a, 24, y, { f: F(20, 600), c: "#94a3b8" }); txt(c, b, W - 24, y, { f: F(23), a: "right", c: (i === 2 && r.fs < 1) || (i === 3 && r.flash) || (i === 1 && r.P > mm[1]) ? "#f87171" : "#e2e8f0" }); });
    });
  }
  function refresh() { R = solve(); paint(fill >= 0 ? fill : 1); placeMarks(fill < 0); drawScr(); chart(); }

  return {
    title: "Хэвэнд шахах цутгалт: дүүргэлтийн симуляц, хэвний хаалга, хөргөлтийн ба циклийн хугацаа",
    goal: "Нимгэн ханатай хайрцгийн тагийг (120 × 80 мм) хэвэнд шахаж цутгах процессыг загварчлах: <b>хэвний хаалганы</b> төрөл ба байрлалаас <b>дүүргэлтийн дараалал</b>, нийлэх шугам, агаар хуримтлалыг; хананы зузаан, температур, дүүргэлтийн хугацаанаас <b>шахах даралт</b> (U муруй), дутуу цутгалт, <b>хавчих хүч</b>-ийг; <b>хөргөлтийн</b> ба <b>циклийн хугацаа</b>, цагийн гарц, өртгийг тодорхойлох.",
    kit: ["Босоо хавчих шахах машин (60/120/200 т)", "2 хөндийтэй (1/2/4) хэв, хаалганы солих оруулга", "PP, ABS, PC, PA66 мөхлөг", "Хэвний температурын төхөөрөмж, хөргөлтийн суваг"],
    theory: "<p><b>Дүүргэлт</b> (Hele-Shaw): нимгэн хөндийд фронтын хурд ∝ h² — Дийкстрагийн хамгийн богино замаар урсгалын урт L<sub>f</sub> ба дүүргэлтийн дарааллыг (эзлэхүүний хувь) олно. Хоёр фронт нийлсэн нуруу — <b>нийлэх шугам</b> (weld line, бат бөх, гадаад төрх суларна); хамгийн сүүлд дүүрэх битүү цэг — <b>агаар хуримтлал</b> (вент хэрэгтэй). Зузаан хүрээ фронтыг түрүүлж (race-tracking) агаар хаана.</p>" +
      "<p><b>Даралт</b> (power-law хавтгай суваг): γ̇<sub>w</sub> = (2(2n+1)/n)·q/h<sub>e</sub>², ΔP = 2·L<sub>f</sub>·m(T)·γ̇<sub>w</sub><sup>n</sup>/h<sub>e</sub>; m(T) = m<sub>0</sub>·e<sup>−b(T−T<sub>m</sub>)</sup>; хөлдсөн давхарга δ ≈ 0.6√(α·t<sub>f</sub>/2), h<sub>e</sub> = h − 2δ. Хурдан дүүргэлтэд шүргэлтийн хурд, удаанд хөлдөлт ба хөргөлт даралтыг өсгөж <b>U муруй</b> үүснэ. P &gt; P<sub>max</sub> бол <b>дутуу цутгалт</b>. Хавчих хүч F ≈ 0.5·P·A<sub>проекц</sub>·n<sub>хөндий</sub>.</p>" +
      "<p><b>Хөргөлт</b> (хавтгай, төв шугам): t<sub>c</sub> = h²/(π²α)·ln((4/π)·(T<sub>m</sub> − T<sub>w</sub>)/(T<sub>e</sub> − T<sub>w</sub>)) — h²-тай пропорциональ тул зузааныг 2 дахин ихэсгэвэл хөргөлт 4 дахин уртасна. <b>Цикл</b> = t<sub>дүүргэх</sub> + t<sub>барих</sub> + t<sub>c</sub> + t<sub>нээх/гаргах</sub>. Тоонууд — сургалтын утга (бодит материалд Cross-WLF загвар, Moldflow-ийн өгөгдөл).</p>",
    safety: "Хэвний бүсэд хамгаалах хаалт хаалттай үед л машин ажиллана (EN 201 / ISO 20430). Хайлмал 230–300 °C — хушууг цэвэрлэхэд (purging) нүүрний хаалт, халуунд тэсвэртэй бээлий; мөхлөгийг (PA66, PC) зааврын дагуу хатаана.",
    steps: ["Анхны тохиргоогоор шахаж дүүргэлтийг ажиглана", "Хоёр өөр хаалгыг харьцуулж нийлэх шугамыг үнэлнэ", "Дүүргэлтийн хугацааг шүүрдэж U муруйг гаргана", "Хөргөлтийн муруйгаар t_c-г тодорхойлно", "Дутуу цутгалтгүй, даралтын нөөцтэй бүрэн дүүргэлт хийнэ", "Хананы зузаан ба хөндийн тоогоор циклийг оновчилно"],
    params: [
      { k: "mat", n: "Материал", opts: Object.entries(MT).map(([k, v]) => [k, v.n]), v: "pp" },
      { k: "gate", n: "Хэвний хаалга", opts: Object.entries(GT), v: "edge" },
      { k: "h", n: "Хананы зузаан h", u: "мм", min: 0.8, max: 4, step: 0.1, v: 1.6 },
      { k: "tf", n: "Дүүргэлтийн хугацаа", u: "с", min: 0.2, max: 8, step: 0.1, v: 1.2 },
      { k: "dTm", n: "Хайлмалын темп. зөрүү", u: "°C", min: -20, max: 20, step: 5, v: 0 },
      { k: "dTw", n: "Хэвний темп. зөрүү", u: "°C", min: -20, max: 20, step: 5, v: 0 },
      { k: "hole", n: "Нүхтэй (Ø22 мм)", bool: true, v: true },
      { k: "rim", n: "Зузаан хүрээ (×1.35)", bool: true, v: false },
      { k: "ncav", n: "Хөндийн тоо", opts: [["1", "1"], ["2", "2"], ["4", "4"]], v: "2" },
      { k: "mach", n: "Машин", opts: Object.entries(MC).map(([k, v]) => [k, v[3]]), v: "m" },
      { k: "cv", n: "График", opts: [["cool", "Хөргөлтийн муруй"], ["u", "Даралт – дүүргэлтийн хугацаа (U)"]], v: "cool" },
    ],
    actions: [{ k: "inj", n: "Шахах (дүүргэх)", pri: true, icon: "play" }, { k: "sweep", n: "U муруй гаргах", icon: "chart" }, { k: "cool", n: "Хөргөөд хэв нээх", icon: "timer" }],
    chart: { x: "Хөргөлтийн хугацаа, с", y: "Температур, °C", type: "line", series: [{ n: "Төв T(t)", c: "#dc2626" }, { n: "Дундаж T(t)", c: "#2563eb" }] },
    cols: ["Материал", "h, мм", "Хаалга", "t_дүүр, с", "P, МПа", "Хавчих, т", "t_c, с", "Цикл, с", "Ш/ц", "Дүгнэлт"],
    view: { pos: [0.6, 6.6, 7.8], target: [-0.4, 2.0, 0] },
    reset() { seed = newSeed(); fill = -1; open = 0; openT = 0; top.position.y = 2.0; gSeen.clear(); hSeen.clear(); X.act("inj", { disabled: false }); X.result(null); refresh(); },
    onParam(k) { if (fill >= 0) { fill = -1; X.act("inj", { disabled: false }); } refresh(); if (k === "cv" && P.cv === "u") X.step(2); },
    onAction(k) {
      if (k === "inj") { refresh(); fill = 0; open = 0; top.position.y = 2.0; placeMarks(false); X.act("inj", { disabled: true }); }
      else if (k === "sweep") { X.setParam("cv", "u"); chart(); X.step(2); const pts = []; let best = null; for (let t = 0.2; t <= 8.01; t += 0.1) { const p = press(t, R.A, R.Lf).P; if (!best || p < best.p) best = { t, p }; }
        X.result(`<b>U муруй (${mat().n}, h ${nf(hh(), 1)} мм):</b> хамгийн бага даралт <b>${nf(best.p, 1)} МПа</b> — дүүргэлтийн хугацаа ≈ ${nf(best.t, 1)} с. Хурдан дүүргэлтэд шүргэлтийн хурд (γ̇), удаанд хөлдсөн давхарга ба хайлмалын хөргөлт даралтыг өсгөнө. Процессын цонх: P ≤ ${mc()[1]} МПа-ийн 80 % байх хугацааны муж.`); }
      else if (k === "cool") { X.setParam("cv", "cool"); chart(); open = 1; openT = 0; X.step(3); const co = cool(), m = mat();
        X.result(Number.isFinite(co.tc) ? `<b>Хөргөлт:</b> h = ${nf(hh(), 1)} мм, α = ${m.a} мм²/с, T<sub>m</sub> ${co.Tm} °C, T<sub>w</sub> ${co.Tw} °C, T<sub>e</sub> ${m.Te} °C → <b>t<sub>c</sub> = ${nf(co.tc, 1)} с</b> (циклийн ${nf(co.tc / R.cyc * 100, 0)} %). Зузааныг ${nf(hh(), 1)} → ${nf(hh() * 0.75, 1)} мм болговол t<sub>c</sub> ≈ ${nf(co.tc * 0.5625, 1)} с. Хэвийн температурыг бууруулахад хөргөлт хурдасна, гэхдээ гадаргын чанар, дотоод хүчдэл муудна.` : "<b>Хэвний температур гаргах температураас өндөр</b> — эд анги хатуурахгүй. Хэвний температурыг бууруул."); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (fill >= 0 && R) { fill = Math.min(1, fill + dt / 2.6); paint(fill); if (fill >= 1) { fill = -1; X.act("inj", { disabled: false }); placeMarks(true); const r = R, m = mat();
        const vd = r.fs < 1 ? "Дутуу цутгалт" : r.flash ? "Хавчих хүч хүрэлцэхгүй (flash)" : r.P > 0.8 * mc()[1] ? "Даралтын нөөц бага" : "Хэвийн";
        X.row([m.n.split(" (")[0], +hh().toFixed(1), (GT[P.gate] || "").split(" (")[0], +r.tf.toFixed(1), +r.P.toFixed(1), +r.clampT.toFixed(1), Number.isFinite(r.tcool) ? +r.tcool.toFixed(1) : "—", +r.cyc.toFixed(1), Math.round(r.pph), vd]);
        gSeen.add(P.gate); hSeen.add(hh().toFixed(1)); X.step(0); if (gSeen.size >= 2) X.step(1); if (vd === "Хэвийн") X.step(4); if (vd === "Хэвийн" && hSeen.size >= 2 && r.cyc <= 25) X.step(5);
        X.result(`<b>${vd}:</b> L<sub>f</sub> ${nf(r.Lf, 0)} мм, P = <b>${nf(r.P, 1)} МПа</b> (h<sub>e</sub> ${nf(r.he, 2)} мм, бөөн ${nf(r.Tb, 0)} °C), ${r.fs < 1 ? `зөвхөн ${nf(r.fs * 100, 0)} % дүүрэв — хаалгыг ойртуул, h эсвэл T-г ихэсгэ, ` : ""}хавчих ${nf(r.clampT, 1)} т. Нийлэх шугам ${r.nw} нүд (ягаан), агаар хуримтлал ${r.na} (шар — вент гарга). Цикл ${nf(r.cyc, 1)} с (хөргөлт ${nf(r.tcool, 1)} с) → ${grp(r.pph)} ш/ц, ${grp(r.cost)} ₮/ш.`); } }
      if (open) { openT = Math.min(1, openT + dt / 1.6); top.position.y = 2.0 + 1.4 * ease(openT); pg.position.y = 2.005 + 0.25 * ease(clamp(openT * 2 - 1, 0, 1)); if (openT >= 1) open = 0; }
      else if (fill >= 0 && top.position.y > 2.0) { top.position.y = Math.max(2.0, top.position.y - dt * 3); pg.position.y = 2.005; }
    },
    read() { const r = R; if (!r) return []; return [["Урсгалын урт", nf(r.Lf, 0), "мм"], ["Шахах даралт", nf(r.P, 1), "МПа"], ["Дүүргэлт", nf(r.fs * 100, 0), "%"], ["Хавчих хүч", nf(r.clampT, 1), "т"], ["Хөргөлт", nf(r.tcool, 1), "с"], ["Цикл", nf(r.cyc, 1), "с"]]; },
    busy: () => fill >= 0 || !!open,
    snap: () => ({ seed }),
    load(s) { if (!s) return; seed = (+s.seed >>> 0) || seed; if (fill < 0) refresh(); },
    dispose() {},
  };
};

/* ======================= proto — прототип: snap-fit дэгээ, туршилт–сайжруулалтын давталт ======================= */
M.proto = (X) => {
  const P = X.p, S = 0.07, GAP = 0.1, WMAX = 30, RMIN = 40;
  // ea — нэг удаагийн угсралтын зөвшөөрөх суналт %, eb — хугарах суналт %, Es — секант модуль МПа, μ — үрэлт, sy — МПа (Bayer/BASF гарын авлагын түвшин, сургалтын утга)
  const SN = { fdm: { n: "FDM ABS прототип (Z давхарга)", ea: 1.2, eb: 1.8, Es: 1800, mu: 0.6, sy: 22, col: "#f97316", proto: 1 }, sla: { n: "SLA стандарт давирхай", ea: 1.5, eb: 2.6, Es: 2300, mu: 0.5, sy: 45, col: "#94a3b8", proto: 1 },
    sls: { n: "SLS PA12 прототип", ea: 4, eb: 9, Es: 1500, mu: 0.45, sy: 45, col: "#e7e5e4", proto: 1 }, abs: { n: "ABS цутгамал", ea: 2.5, eb: 5, Es: 2100, mu: 0.6, sy: 42, col: "#e2e8f0" },
    pc: { n: "PC цутгамал", ea: 4, eb: 8, Es: 2000, mu: 0.5, sy: 62, col: "#bfdbfe" }, pom: { n: "POM цутгамал", ea: 6, eb: 12, Es: 1500, mu: 0.3, sy: 65, col: "#fef3c7" } };
  const g10 = gate(10); let seed = 1, it = 0, run = null, last = null; const geoSeen = new Set();
  const mt = () => SN[has(SN, P.mat) ? P.mat : "sla"];
  function dsn() {
    const L = num(P.L, 16, 6, 40), h = num(P.h, 1.6, 0.6, 4), b = num(P.b, 6, 2, 16), tp = num(P.tp, 1, 0.5, 1), yu = num(P.yu, 1.2, 0.3, 3), al = num(P.al, 30, 10, 60), ar = num(P.ar, 90, 30, 90), m = mt();
    const K = lerp(1.09, 0.67, (tp - 0.5) / 0.5), d = Math.max(0, yu - GAP), eps = d * h / (K * L * L), Pd = b * h * h / 6 * m.Es * eps / L, ta = Math.tan(al * D2R), tr = Math.tan(Math.min(89.9, ar) * D2R);
    const W = Pd * (m.mu + ta) / Math.max(0.05, 1 - m.mu * ta), lock = ar > 89.5 || 1 - m.mu * tr <= 0, Wr = lock ? 0.6 * m.sy * b * h * tp : Pd * (m.mu + tr) / (1 - m.mu * tr);
    const yr = Math.abs(ar - 90) < 0.5 ? 0 : yu / tr, hw = yr + 0.4 + yu / ta, yb = L - hw;
    return { L, h, b, tp, yu, al, ar, K, d, eps: eps * 100, Pd, W, Wr, lock, yr, hw, yb, m, ypm: K * (m.ea / 100) * L * L / h };
  }
  const protr = (D, y) => y < D.yb || y > D.L ? 0 : y <= D.yb + D.yr ? (D.yr < 1e-6 ? D.yu : D.yu * (y - D.yb) / D.yr) : y <= D.yb + D.yr + 0.4 ? D.yu : D.yu * (D.L - y) / Math.max(1e-6, D.L - D.yb - D.yr - 0.4);

  /* ---- 3D: их бие (A) + консол дэгээ, таг (B) + түгжих ирмэг ---- */
  const sg = new T.Group(); sg.scale.setScalar(S); sg.position.set(-0.6, 0.05, 0); X.g.add(sg);
  const baseM = own(X, "#94a3b8", { r: 0.55 }), base = new T.Mesh(boxG(60, 20, 30), baseM); base.position.x = 0; sg.add(base); X.tag(base, "Их бие (A хэсэг)");
  const hk = new T.Group(); hk.position.set(20, 20, 0); sg.add(hk);
  const hM = own(X, "#ffffff", { vc: true, r: 0.5 }), hook = new T.Mesh(new T.BufferGeometry(), hM); hk.add(hook); X.tag(hook, "Консол snap-fit дэгээ (өнгө — суналт)");
  const wg = new T.Group(); hk.add(wg); const wedge = new T.Mesh(new T.BufferGeometry(), baseM); wg.add(wedge); X.tag(wedge, "Түгжих шаант (α — оруулах, α′ — барих өнцөг)");
  const lid = new T.Group(); sg.add(lid); const lidM = own(X, "#38bdf8", { op: 0.55, r: 0.3 });
  const latch = new T.Mesh(new T.BoxGeometry(1, 1, 1), lidM), wallU = new T.Mesh(new T.BoxGeometry(1, 1, 1), lidM), plate = new T.Mesh(new T.BoxGeometry(1, 1, 1), lidM); lid.add(latch, wallU, plate); X.tag(latch, "Тагны түгжих ирмэг (B хэсэг)");
  const heat = pal(X, ["#22c55e", "#facc15", "#f97316", "#dc2626"]); let H0 = null, D = null;
  const sc = stand(X, 2.3, 1.6, 0.45, { px: 768 }); X.add(sc.g, 3.2, 0, -0.8, -0.4);
  function build() {
    D = dsn(); const { L, h, b, tp } = D, g = new T.BoxGeometry(h, L, b, 1, 16, 1); g.translate(0, L / 2, 0);
    const pa = g.attributes.position.array; for (let i = 0; i < pa.length; i += 3) { const xi = clamp(pa[i + 1] / L, 0, 1), t = h * (1 - (1 - tp) * xi); pa[i] = h / 2 - (h / 2 - pa[i]) * t / h; }
    g.setAttribute("color", new T.BufferAttribute(new Float32Array(pa.length).fill(0.9), 3)); H0 = Float32Array.from(pa); hook.geometry.dispose(); hook.geometry = g;
    const s = new T.Shape(); s.moveTo(0, D.yb); s.lineTo(D.yu, D.yb + D.yr); s.lineTo(D.yu, D.yb + D.yr + 0.4); s.lineTo(0, L); s.lineTo(0, D.yb);
    const wgeo = new T.ExtrudeGeometry(s, { depth: b, bevelEnabled: false }); wgeo.translate(h / 2, 0, -b / 2); wedge.geometry.dispose(); wedge.geometry = wgeo;
    const xL = h / 2 + GAP; latch.scale.set(2.5, 3, b + 8); latch.position.set(20 + xL + 1.25, -1.5, 0);
    const wh = D.hw + 2; wallU.scale.set(2.5, 30, b + 8); wallU.position.set(20 + xL + 1.25, wh + 15, 0); plate.scale.set(64, 2.5, 34); plate.position.set(0, wh + 30, 0);
    baseM.color.copy(X.col(D.m.col)); lid.position.y = yStart(); hk.rotation.z = 0; hk.position.set(20, 20, 0); bendTo(0);
  }
  const yStart = () => 20 + D.L + 5, yEnd = () => 20 + D.yb - 0.5;
  function bendTo(d) {
    const pa = hook.geometry.attributes.position?.array, ca = hook.geometry.attributes.color?.array; if (!pa || !H0) return; const L = D.L, e = d * D.h / (D.K * L * L) * 100, fr = e / D.m.ea;
    for (let i = 0; i < pa.length; i += 3) { const xi = clamp(H0[i + 1] / L, 0, 1); pa[i] = H0[i] - d * xi * xi * (3 - xi) / 2; const loc = (1 - xi) / (1 - (1 - D.tp) * xi) ** 2, c = heat(clamp(fr * loc, 0, 1)); ca[i] = c.r; ca[i + 1] = c.g; ca[i + 2] = c.b; }
    hook.geometry.attributes.position.needsUpdate = true; hook.geometry.attributes.color.needsUpdate = true;
    const xm = clamp((D.yb + L) / 2 / L, 0, 1); wg.position.set(-d * xm * xm * (3 - xm) / 2, 0, 0);
  }
  // латчийн [y_e − 3, y_e] мужид шаантны цухуйлтын хамгийн их утга → дэгээний хазайлт
  function defl(ye) { let p = 0; const y0 = ye - 3 - 20, y1 = ye - 20; for (let k = 0; k <= 8; k++) p = Math.max(p, protr(D, lerp(y0, y1, k / 8))); for (const yk of [D.yb + D.yr, D.yb + D.yr + 0.4]) if (yk >= y0 && yk <= y1) p = Math.max(p, protr(D, yk)); return Math.max(0, p - GAP); }
  function drawScr() {
    const d = D, n = it;
    sc.scr.set((c, W, H) => {
      txt(c, `Давталт ${n} · ${d.m.n}`, 24, 34, { f: F(23), mw: W - 48 });
      const L2 = [["L / h / b, мм", `${nf(d.L, 1)} / ${nf(d.h, 2)} / ${nf(d.b, 1)}`], ["Шаантаг y · α · α′", `${nf(d.yu, 2)} мм · ${d.al}° · ${d.ar}°`], ["ε max / зөвшөөрөх", `${nf(d.eps, 2)} / ${d.m.ea} %`], ["Хазайлт y / y_зөвш.", `${nf(d.d, 2)} / ${nf(d.ypm, 2)} мм`],
        ["Угсрах хүч W", `${nf(last?.W ?? d.W, 1)} Н (≤ ${WMAX})`], ["Салгах хүч W′", d.lock ? "түгжигдэнэ" : `${nf(last?.Wr ?? d.Wr, 1)} Н (≥ ${RMIN})`]];
      L2.forEach(([a, b2], i) => { const y = 88 + i * 60; txt(c, a, 24, y, { f: F(20, 600), c: "#94a3b8" }); txt(c, b2, W - 24, y, { f: F(24), a: "right", c: (i === 2 && d.eps > d.m.ea) || (i === 4 && (last?.W ?? d.W) > WMAX) ? "#f87171" : "#e2e8f0" }); });
      if (run) bar(c, 24, H - 40, W - 48, 18, run.t / 2, "#38bdf8");
    });
  }
  function refresh() { build(); drawScr(); }
  function verdict(r) {
    const d = D, sep = !!P.sep, f = [];
    if (r.broke) f.push("дэгээ хугарав (ε > ε_хугарах)"); else if (d.eps > d.m.ea) f.push("ε > ε_зөвшөөрөх — хуванцар суулт, бариц сулрана");
    if (r.W > WMAX) f.push(`угсрах хүч ${nf(r.W, 0)} Н > ${WMAX} Н`); if (!d.lock && r.Wr < RMIN) f.push(`салгах хүч ${nf(r.Wr, 0)} Н < ${RMIN} Н`); if (sep && d.lock) f.push("салгагдахгүй (α′ ≈ 90° эсвэл өөрөө түгжигдэнэ)");
    return f;
  }

  return {
    title: "Прототип: snap-fit дэгээний хазайлт, угсрах/салгах хүч, туршилт–сайжруулалтын давталт",
    goal: "Батарейн тагны <b>консол snap-fit дэгээ</b>-г зохион бүтээх: зөвшөөрөх суналтаас <b>хазайлт</b> y = K·ε·L²/h, <b>хазайлтын хүч</b>, <b>угсрах/салгах хүчийг</b> (α, α′, μ) тооцож; прототипыг хэвлэн <b>туршиж</b> (хүч–шилжилтийн муруй), хугарал, суулт, хэт их хүчийг илрүүлэн <b>давталтаар</b> сайжруулж, эцэст нь цутгамал материалд баталгаажуулах.",
    kit: ["Их бие + таг (батарейн тасалгаа)", "Прототип: FDM, SLA, SLS; цутгамал: ABS, PC, POM", "Татах-шахах туршилтын машин (хүч–шилжилт)", "Bayer/BASF snap-fit тооцооны арга"],
    theory: "<p><b>Консол дэгээ</b> (тэгш өнцөгт огтлол): зөвшөөрөх хазайлт y = K·ε·L²/h; K = 0.67 (тогтмол зузаан), 1.09 (үзүүр рүү h/2 хүртэл нимгэрэх — суналт жигд тархаж y өснө). Хазайлтын хүч P = (b·h²/6)·E<sub>s</sub>·ε/L (E<sub>s</sub> — секант модуль).</p>" +
      "<p><b>Угсрах хүч</b> W = P·(μ + tan α)/(1 − μ·tan α); <b>салгах</b> W′ — α′-аар. 1 − μ·tan α′ ≤ 0 эсвэл α′ = 90° бол дэгээ <b>өөрөө түгжигдэж</b> зөвхөн эвдэрч салгагдана. Олон удаа угсрах бол ε-ийг ~60 % хүртэл бууруулна.</p>" +
      "<p><b>Прототип ба үйлдвэрлэл:</b> FDM-д давхарга хоорондын бат бөх сул (ε<sub>хугарах</sub> ≈ 1.5–2 %), SLA давирхай хэврэг; SLS PA12 цутгамал материалтай ойр. Прототипын туршилтаар геометрийг шалгаж, эцсийн материалын ε-ээр дахин бодно. Шаардлага (сургалтын): W ≤ 30 Н (гараар угсрах), W′ ≥ 40 Н, ε ≤ ε<sub>зөвш.</sub>, засварт салгагдах.</p>",
    safety: "Туршилтын машинд дэгээ хугарахад хэлтэрхий үсэрч болох тул хамгаалах хаалт, нүдний шил хэрэглэнэ. SLA давирхайн эд ангийг бүрэн хатаасны (UV) дараа гараар барина.",
    steps: ["Анхны дизайныг тооцоогоор шалгана", "Прототипыг хэвлэж угсрах/салгах туршилт хийнэ", "Гэмтэл (хугарал, суулт, их хүч)-ийн шалтгааныг тогтооно", "Геометрийг өөрчилж давтан туршина", "Бүх шаардлагыг хангана", "Цутгамал материалд баталгаажуулна"],
    params: [
      { k: "mat", n: "Материал / прототип", opts: Object.entries(SN).map(([k, v]) => [k, v.n]), v: "sla" },
      { k: "L", n: "Дэгээний урт L", u: "мм", min: 6, max: 30, step: 0.5, v: 10 },
      { k: "h", n: "Үндсэн зузаан h", u: "мм", min: 0.8, max: 3, step: 0.1, v: 2 },
      { k: "b", n: "Өргөн b", u: "мм", min: 3, max: 14, step: 0.5, v: 8 },
      { k: "tp", n: "Үзүүрийн зузаан / үндсэн", min: 0.5, max: 1, step: 0.05, v: 1 },
      { k: "yu", n: "Шаантгийн өндөр (undercut) y", u: "мм", min: 0.4, max: 2.5, step: 0.1, v: 1.2 },
      { k: "al", n: "Оруулах өнцөг α", u: "°", min: 15, max: 50, step: 1, v: 35 },
      { k: "ar", n: "Барих өнцөг α′", u: "°", min: 35, max: 90, step: 1, v: 90 },
      { k: "sep", n: "Засварт салгагдах шаардлагатай", bool: true, v: true },
    ],
    actions: [{ k: "test", n: "Прототип хэвлэж туршилт", pri: true, icon: "play" }, { k: "calc", n: "Тооцоогоор шалгах", icon: "calc" }],
    chart: { x: "Тагны шилжилт s, мм", y: "Хүч F, Н (+ угсрах, − салгах)", type: "line", series: [{ n: "Угсрах", c: "#2563eb" }, { n: "Салгах", c: "#dc2626" }] },
    cols: ["Давталт", "Материал", "L/h/b, мм", "y, мм", "α/α′, °", "ε, %", "W угсрах, Н", "W′ салгах, Н", "Дүгнэлт"],
    view: { pos: [0.6, 3.4, 6.2], target: [0.4, 1.6, 0] },
    reset() { seed = newSeed(); it = 0; run = null; last = null; geoSeen.clear(); X.act("test", { disabled: false }); X.plotClear(); X.result(null); refresh(); },
    onParam() { if (run) { run = null; X.act("test", { disabled: false }); } last = null; refresh(); },
    onAction(k) {
      if (k === "calc") { const d = D, f = verdict({ W: d.W, Wr: d.Wr, broke: d.eps > d.m.eb });
        X.step(0); X.result(`<b>Тооцоо (${d.m.n}):</b> K = ${nf(d.K, 2)}, хазайлт ${nf(d.d, 2)} мм → ε = <b>${nf(d.eps, 2)} %</b> (зөвшөөрөх ${d.m.ea} %, y<sub>зөвш.</sub> = ${nf(d.ypm, 2)} мм). P = ${nf(d.Pd, 1)} Н, W = <b>${nf(d.W, 1)} Н</b>, W′ = ${d.lock ? "түгжигдэнэ (≈ " + nf(d.Wr, 0) + " Н-д эвдэрнэ)" : nf(d.Wr, 1) + " Н"}. ${f.length ? "Асуудал: " + f.join("; ") + "." : "Бүх шаардлага хангагдана."}`); }
      else if (k === "test") { if (!D) return; build(); last = null; it++; X.plotClear(); run = { t: 0, W: 0, Wr: 0, broke: false, s0: yStart(), s1: yEnd(), pk: 0, set: false }; lid.position.y = run.s0; X.act("test", { disabled: true }); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!run || !D) return; const r = run, d = D, m = d.m; r.t += dt / 2.2;
      if (r.t < 1) { // угсрах
        const ye = lerp(r.s0, r.s1, r.t), dl = r.broke ? 0 : defl(ye), on = ye - 3 - 20 <= d.L && ye - 20 >= d.yb + d.yr + 0.4, e = dl * d.h / (d.K * d.L * d.L) * 100;
        const Pd = d.h * d.h * d.b / 6 * m.Es * (e / 100) / d.L, W = dl <= 0 ? 0 : on ? Pd * (m.mu + Math.tan(d.al * D2R)) / Math.max(0.05, 1 - m.mu * Math.tan(d.al * D2R)) : m.mu * Pd;
        if (!r.broke && e > m.eb) { r.broke = true; hk.rotation.z = 0.5; hk.position.x = 24; X.note("Дэгээ хугарлаа!", true); } if (e > m.ea) r.set = true;
        r.W = Math.max(r.W, W); lid.position.y = ye; bendTo(r.broke ? 0 : dl); X.plot(0, +(r.s0 - ye).toFixed(2), +(r.broke ? 0 : W).toFixed(2));
      } else if (r.t < 2 && !r.broke) { // салгах (татах)
        const u = r.t - 1, sep = !d.lock, Wr = d.Wr * (r.set ? 0.55 : 1), F2 = sep ? Wr * Math.min(1, u / 0.6) : Wr * Math.min(1, u / 0.8), mv = sep && u > 0.6 ? (u - 0.6) / 0.4 * (d.yu + 3) : 0;
        r.Wr = Math.max(r.Wr, F2); lid.position.y = r.s1 + mv; bendTo(sep && u > 0.6 ? defl(lid.position.y) : 0); X.plot(1, +(r.s0 - r.s1 - mv).toFixed(2), +(-F2).toFixed(2));
        if (!sep && u > 0.8 && !r.lk) { r.lk = true; X.note("Салгах боломжгүй — дэгээ түгжигдсэн (зөвхөн эвдэрч салгагдана)"); }
      } else {
        run = null; X.act("test", { disabled: false }); const f = verdict({ W: r.W, Wr: r.Wr, broke: r.broke });
        last = { W: r.W, Wr: r.Wr }; const ok = !f.length;
        X.row([it, m.n.split(" (")[0], `${nf(d.L, 1)}/${nf(d.h, 1)}/${nf(d.b, 1)}`, +d.yu.toFixed(2), `${d.al}/${d.ar}`, +d.eps.toFixed(2), +r.W.toFixed(1), d.lock ? "түгжигдэнэ" : +r.Wr.toFixed(1), ok ? "Тэнцэв" : f[0]]);
        geoSeen.add([d.L, d.h, d.b, d.tp, d.yu, d.al, d.ar].join("|")); X.step(1); if (!ok) X.step(2); if (geoSeen.size >= 2) X.step(3); if (ok) X.step(4); if (ok && !m.proto) X.step(5);
        X.result(`<b>Давталт ${it} — ${ok ? "шаардлага хангав" : "тэнцээгүй"}:</b> W<sub>max</sub> = ${nf(r.W, 1)} Н, ${d.lock ? "салгах боломжгүй (түгжигдэнэ)" : `W′ = ${nf(r.Wr, 1)} Н`}, ε = ${nf(d.eps, 2)} % (${m.n}: зөвш. ${m.ea} %, хугарах ${m.eb} %). ${ok ? (m.proto ? "Геометр батлагдлаа — одоо цутгамал материалыг сонгож баталгаажуул." : "Үйлдвэрлэлийн материалд баталгаажлаа.") : "Шалтгаан: " + f.join("; ") + ". Санал: ε их бол L-ийг уртасгах, h-ийг нимгэлэх, нимгэрдэг (taper) дэгээ; W их бол α-г багасгах; W′ бага бол α′-ийг ихэсгэх, y-г өсгөх."}`);
      }
      if (!run || g10(dt)) drawScr();
    },
    read() { const d = D; if (!d) return []; return [["Давталт", it], ["ε max", nf(d.eps, 2), "%"], ["Хазайлт", nf(d.d, 2), "мм"], ["Угсрах хүч (тооцоо)", nf(d.W, 1), "Н"], ["Салгах хүч", d.lock ? "түгжигдэнэ" : nf(d.Wr, 1), d.lock ? "" : "Н"], ["K", nf(d.K, 2)]]; },
    busy: () => !!run,
    snap: () => ({ seed, it }),
    load(s) { if (!s) return; seed = (+s.seed >>> 0) || seed; it = clamp(+s.it | 0, 0, 999); if (!run) refresh(); },
    dispose() {},
  };
};

/* ============================================================
   10. lca — ISO 14040/14044: цахилгаан данхны амьдралын мөчлөг (GWP100)
   ============================================================ */
M.lca = (X) => {
  const P = X.p, FACT = 0.58, NMC = isLow() ? 2000 : 5000; // FACT — үйлдвэрлэгч орны (Хятад) сүлжээ, кг CO₂e/кВт·ц
  // кг CO₂e/кг (cradle-to-gate, ecoinvent/IPCC түвшний сургалтын утга): v — анхдагч, r — дахин боловсруулсан, lf — хогийн цэг, q — орлуулалтын чанар, y — гарц, e — боловсруулах цахилгаан кВт·ц/кг
  const MT = { pp: { v: 1.95, r: 0.45, lf: 0.04, q: 0.6, y: 0.97, e: 2.2 }, ss: { v: 6.15, r: 1.6, lf: 0.02, q: 0.95, y: 0.85, e: 2.8 }, cu: { v: 4.2, r: 0.9, lf: 0.02, q: 0.9, y: 0.95, e: 1.0 },
    el: { v: 60, r: 60, lf: 0.1, q: 0, y: 1, e: 0 }, ot: { v: 3.0, r: 3.0, lf: 0.05, q: 0, y: 1, e: 0.5 }, cb: { v: 1.05, r: 0.65, lf: 0.9, q: 0.85, y: 1, e: 0 } };
  // inv — кг; life — жил; eta — ашигт үйлийн коэф.; ovf — илүү дүүргэлт; rb — дахин буцалгах хувь; t80 — 80 °C горимын хувь; sb — зогсолтын чадал, Вт
  const VR = [{ k: "A", n: "A — PP хуванцар", inv: { pp: 0.62, ss: 0.18, cu: 0.09, ot: 0.08, cb: 0.30 }, life: 3, eta: 0.84, ovf: 1.35, rb: 0.25, t80: 0, sb: 0, d: "хуванцар их бие, усны цонхтой, 3 жил" },
    { k: "B", n: "B — Зэвэрдэггүй ган", inv: { ss: 0.95, pp: 0.22, cu: 0.09, ot: 0.08, cb: 0.38 }, life: 7, eta: 0.79, ovf: 1.40, rb: 0.25, t80: 0, sb: 0, d: "ган их бие (дулаан багтаамж их), цонхгүй, 7 жил" },
    { k: "C", n: "C — Давхар хана + тохируулга", inv: { ss: 0.70, pp: 0.48, cu: 0.10, ot: 0.08, el: 0.025, cb: 0.40 }, life: 6, eta: 0.88, ovf: 1.10, rb: 0.08, t80: 0.35, sb: 0.4, d: "давхар хана, аяганы тэмдэг, 80 °C горим, 0.4 Вт зогсолт, 6 жил" }];
  const GR = { mn: ["Монгол (нүүрсний ТЭЦ) 1.05", 1.05, "МН"], eu: ["ЕХ дундаж 0.25", 0.25, "ЕХ"], re: ["Сэргээгдэх (салхи, нар) 0.04", 0.04, "СЭХ"] };
  const TR = { rail: ["Авто 450 + төмөр зам 2300 км", [[0.105, 450], [0.028, 2300]]], road: ["Зөвхөн авто 2750 км", [[0.105, 2750]]], air: ["Агаар 1800 + авто 450 км", [[1.1, 1800], [0.105, 450]]] };
  const ST = ["mat", "mfg", "tr", "use", "eol"], STN = ["Түүхий эд", "Үйлдвэр", "Тээвэр", "Ашиглалт", "Төгсгөл"], STC = ["#f59e0b", "#a855f7", "#06b6d4", "#ef4444", "#22c55e"];
  const BX = [-1.9, 0, 1.9], SY = 0.95, F1 = { g: 1, u: 1, l: 1, m: 1, t: 1, e: 0, o: 0 }, FS = Object.assign({}, F1), R = [{}, {}, {}], cfgSeen = new Set();
  const VK = ["A", "B", "C"], sel = () => clamp(VK.indexOf(P.var), 0, 2), fmt = (v) => Math.abs(v) >= 1000 ? nf(v / 1000, 2) + " т" : nf(v, 1) + " кг";
  let seed = 1, view = "tot", did = new Set(), mcR = null;
  function cfg() {
    return { yrs: num(P.yrs, 5, 1, 10), n: num(P.n, 4, 1, 12), V: num(P.vol, 1, 0.25, 1.7), tin: num(P.tin, 8, 2, 25), rc: num(P.rc, 0, 0, 80) / 100, col: num(P.eol, 20, 0, 90) / 100,
      av: P.alloc === "avoid", gr: GR[has(GR, P.grid) ? P.grid : "mn"], tr: TR[has(TR, P.tr) ? P.tr : "rail"] };
  }
  // нэг хувилбарын ФН-д ногдох CO₂e үе шатаар; f — тодорхойгүй байдлын үржүүлэгч (g сүлжээ, u хэрэглээ, l наслалт, m материал EF, t тээвэр, e Δη, o Δдүүргэлт)
  function calc(v, c, f, o) {
    const nU = c.yrs / (v.life * f.l); let mat = 0, mfg = 0.6 * FACT, eol = 0, mP = 0, mT = 0, tkm = 0;
    for (const k in v.inv) { const m = v.inv[k], q = MT[k], mi = m / q.y, ev = q.v * f.m, er = q.r * f.m;
      mat += mi * (c.av || !q.q ? ev : c.rc * er + (1 - c.rc) * ev); mfg += mi * q.e * FACT; mT += m; if (k !== "cb") mP += m;
      eol += m * ((1 - c.col) * q.lf + c.col * 0.03) - (c.av ? c.col * m * q.q * (ev - er) : 0); }
    for (const [e, d] of c.tr[1]) tkm += e * d;
    const ovf = Math.max(1, v.ovf + f.o), eta = clamp(v.eta + f.e, 0.5, 0.97), dT = (100 - c.tin) * (1 - v.t80) + (80 - c.tin) * v.t80;
    const Eb = c.V * ovf * 4.186 * dT / eta / 3600, kwh = (c.n * f.u * 365 * Eb * (1 + 0.6 * v.rb) + v.sb * 8.76) * c.yrs;
    o.mat = mat * nU; o.mfg = mfg * nU; o.tr = tkm * mT * 1.15 / 1000 * f.t * nU; o.use = kwh * c.gr[1] * f.g; o.eol = eol * nU;
    o.pos = o.mat + o.mfg + o.tr + o.use + Math.max(0, o.eol); o.tot = o.pos + Math.min(0, o.eol); o.kwh = kwh; o.nU = nU; o.mP = mP; o.Eb = Eb; o.eta = eta; o.ovf = ovf;
    return o;
  }
  function compute() { const c = cfg(); VR.forEach((v, i) => calc(v, c, F1, R[i])); return c; }
  const TOR = [["Сүлжээ EF", "g", 0.7, 1.3], ["Хэрэглээ", "u", 0.5, 1.5], ["Наслалт", "l", 0.6, 1.4], ["Материал", "m", 0.7, 1.3], ["Тээвэр", "t", 0.5, 2], ["η ±0.05", "e", -0.05, 0.05], ["Дүүргэлт", "o", -0.2, 0.2]];
  function tornado() {
    const c = cfg(), v = VR[sel()], t = {};
    return TOR.map(([n, k, lo, hi]) => { Object.assign(FS, F1); FS[k] = lo; const a = calc(v, c, FS, t).tot; FS[k] = hi; const z = calc(v, c, FS, t).tot; return { n, a, z, s: Math.abs(z - a) }; }).sort((p, q) => q.s - p.s);
  }
  // Монте-Карло: лог-хэвийн үржүүлэгч (медиан 1); сүлжээ, хэрэглэгч, материал, тээвэр — бүх хувилбарт нийтлэг (хамааралтай харьцуулалт)
  function monte() {
    const c = cfg(), r = rng(seed), S = [new Float64Array(NMC), new Float64Array(NMC), new Float64Array(NMC)], o = {}, fv = Object.assign({}, F1); let pCA = 0, pBA = 0, pCB = 0;
    for (let s = 0; s < NMC; s++) {
      const g = Math.exp(0.1 * r.g()), u = Math.exp(0.3 * r.g()), m = Math.exp(0.2 * r.g()), t = Math.exp(0.4 * r.g());
      for (let i = 0; i < 3; i++) { fv.g = g; fv.u = u; fv.m = m; fv.t = t; fv.l = Math.exp(0.25 * r.g()); fv.e = 0.02 * r.g(); fv.o = 0.08 * r.g(); S[i][s] = calc(VR[i], c, fv, o).tot; }
      if (S[2][s] < S[0][s]) pCA++; if (S[1][s] < S[0][s]) pBA++; if (S[2][s] < S[1][s]) pCB++;
    }
    const q = S.map((a) => { const b = Float64Array.from(a).sort(); return { p5: b[Math.floor(0.05 * NMC)], p50: b[Math.floor(0.5 * NMC)], p95: b[Math.floor(0.95 * NMC)], lo: b[Math.floor(0.005 * NMC)], hi: b[Math.floor(0.995 * NMC)] }; });
    const lo = Math.min(...q.map((x) => x.lo)), hi = Math.max(...q.map((x) => x.hi));
    return { q, h: S.map((a) => hist(a, 36, lo, hi)), pCA: pCA / NMC, pBA: pBA / NMC, pCB: pCB / NMC };
  }

  /* ---- 3D: гурван данх, үе шатын давхар багана ---- */
  const pl = X.rbox(6.2, 0.06, 2.6, 0.02, "#d6d3d1", { r: 0.8 }); X.add(pl, 0, 0, 0.1);
  const kM = [own(X, "#f8fafc", { r: 0.35 }), own(X, "#cbd5e1", { r: 0.18, m: 0.95 }), own(X, "#334155", { r: 0.75 })], darkM = own(X, "#1f2937", { r: 0.6 });
  const winM = own(X, "#7dd3fc", { op: 0.65, e: "#38bdf8", ei: 0.4 }), ledM = own(X, "#22d3ee", { e: "#22d3ee", ei: 1.6 }), rimM = own(X, "#e2e8f0", { m: 0.9, r: 0.2 });
  VR.forEach((v, i) => {
    const g = new T.Group(); X.add(g, BX[i], 0.06, 0.6, 0);
    const base = new T.Mesh(new T.CylinderGeometry(0.4, 0.42, 0.07, 36), darkM); base.position.y = 0.035; g.add(base);
    const body = X.lathe([[0, 0], [0.33, 0], [0.35, 0.04], [0.34, 0.42], [0.29, 0.6], [0.2, 0.66], [0, 0.67]], kM[i], { seg: 40 }); body.position.y = 0.07; g.add(body);
    const hd = new T.Mesh(new T.TorusGeometry(0.2, 0.035, 10, 24, Math.PI), i === 1 ? darkM : kM[i]); hd.rotation.z = -Math.PI / 2; hd.position.set(0.3, 0.45, 0); g.add(hd);
    const sp = new T.Mesh(new T.ConeGeometry(0.07, 0.22, 14, 1, true), kM[i]); sp.rotation.z = Math.PI / 2 - 0.5; sp.position.set(-0.38, 0.56, 0); g.add(sp);
    if (i === 0) { const w = new T.Mesh(new T.BoxGeometry(0.07, 0.3, 0.02), winM); w.position.set(0, 0.3, 0.345); g.add(w); }
    if (i === 2) { const d = new T.Mesh(new T.BoxGeometry(0.16, 0.035, 0.02), ledM); d.position.set(0, 0.035, 0.42); g.add(d); const rim = X.lathe([[0.2, 0.655], [0.235, 0.66], [0.235, 0.675]], rimM); rim.position.y = 0.07; g.add(rim); }
    X.tag(body, `${v.n}: ${v.d}, η ≈ ${Math.round(v.eta * 100)} %`);
  });
  const ring = new T.Mesh(new T.TorusGeometry(0.5, 0.022, 8, 48), own(X, "#facc15", { e: "#facc15", ei: 1.2 })); ring.rotation.x = Math.PI / 2; ring.position.set(BX[0], 0.075, 0.6); X.g.add(ring);
  const shelf = new T.Mesh(boxG(6, 0.03, 0.8), own(X, "#e2e8f0", { op: 0.35 })); shelf.position.set(0, SY - 0.03, -0.55); X.g.add(shelf);
  [-2.95, 2.95].forEach((x) => X.add(X.cyl(0.03, 0.03, SY - 0.03, "#94a3b8", { m: 0.6 }), x, 0.06, -0.55));
  const bG = boxG(0.5, 1, 0.5), sM = STC.map((c, k) => own(X, c, k === 4 ? { op: 0.7 } : { r: 0.5 })), bars = [], lblO = [], lbl = [];
  for (let i = 0; i < 3; i++) { for (let k = 0; k < 5; k++) { const m = new T.Mesh(bG, sM[k]); m.position.set(BX[i], SY, -0.55); m.scale.y = 1e-4; X.g.add(m); X.tag(m, `${VR[i].k}: ${STN[k]} үе шат`); bars.push(m); }
    const o = new T.Object3D(); o.position.set(BX[i], SY + 0.15, -0.55); X.g.add(o); lblO.push(o); lbl.push(X.label("", o)); }
  const cur = new Float32Array(15), tgt = new Float32Array(15); let anim = false;
  const sc = stand(X, 2.2, 1.5, 0.5, { px: 768 }); X.add(sc.g, 4.25, 0, -0.3, -0.5);
  function place() {
    for (let i = 0; i < 3; i++) { let y = SY;
      for (let k = 0; k < 5; k++) { const j = i * 5 + k, h = Math.abs(cur[j]), m = bars[j]; m.scale.y = Math.max(1e-4, h); if (k === 4 && cur[j] < 0) m.position.y = SY - 0.03 - h; else { m.position.y = y; y += h; } }
      lblO[i].position.y = y + 0.15; }
  }
  function targets() {
    const kH = 1.6 / Math.max(1e-9, ...R.map((r) => r.pos));
    R.forEach((r, i) => ST.forEach((s, k) => { tgt[i * 5 + k] = r[s] * kH; })); R.forEach((r, i) => lbl[i].set(`${VR[i].k}: ${fmt(r.tot)} CO₂e`)); anim = true;
  }
  function drawScr(c0) {
    const si = sel();
    sc.scr.set((c, W, H) => {
      txt(c, `ФН: ${c0.yrs} жил · өдөрт ${c0.n} × ${nf(c0.V, 2)} л буцалгах (${grp(c0.yrs * 365 * c0.n * c0.V)} л)`, 24, 30, { f: F(22), mw: W - 48 });
      txt(c, `${c0.gr[0]} кг/кВт·ц · ${c0.av ? "орлуулалт (0:100)" : "cut-off (100:0)"} · ${c0.tr[0]}`, 24, 62, { f: F(17, 600), c: "#94a3b8", mw: W - 48 });
      const mx = Math.max(1e-9, ...R.map((r) => r.pos)), bw = W - 48;
      R.forEach((r, i) => { const y = 104 + i * 118; let x = 24;
        txt(c, VR[i].n, 24, y, { f: F(21), c: i === si ? "#fde68a" : "#e2e8f0", mw: W * 0.62 }); txt(c, `${fmt(r.tot)} CO₂e`, W - 24, y, { f: F(22), a: "right" });
        for (let k = 0; k < 5; k++) { const v = r[ST[k]]; if (v <= 0) continue; const w = bw * v / mx; c.fillStyle = STC[k]; c.fillRect(x, y + 18, w, 30); x += w; }
        if (r.eol < 0) { const w = bw * -r.eol / mx; c.fillStyle = "#16a34a"; c.fillRect(Math.max(24, x - w), y + 52, Math.min(w, x - 24), 8); }
        txt(c, `ашиглалт ${nf(100 * r.use / r.pos, 1)} % · ${grp(r.kwh)} кВт·ц · ${nf(r.nU, 2)} ширхэг/ФН`, 24, y + 76, { f: F(17, 600), c: "#94a3b8", mw: W - 48 }); });
      STN.forEach((n, k) => { const x = 24 + k * (W - 48) / 5; c.fillStyle = STC[k]; c.fillRect(x, H - 36, 18, 18); txt(c, n, x + 24, H - 27, { f: F(16, 600), mw: (W - 48) / 5 - 28 }); });
    });
  }
  function chart() {
    const si = sel();
    if (view === "mc" && mcR) { X.plotClear(); X.chartCfg({ x: "Нийт, кг CO₂e / ФН", y: "Давтамж, %", type: "line", series: VR.map((v, i) => ({ n: v.k, c: ["#2563eb", "#64748b", "#0f766e"][i] })), lines: [] }); mcR.h.forEach((h, i) => X.plotSet(i, h)); return; }
    X.plotClear();
    if (view === "stg") { X.chartCfg({ x: `${VR[si].k} хувилбарын үе шат`, y: "кг CO₂e / ФН", lines: [] }); X.bars(ST.map((s, k) => [STN[k], +R[si][s].toPrecision(4), STC[k]])); }
    else if (view === "tor") { const t = tornado(); X.chartCfg({ x: `Мэдрэмж (${VR[si].k}): параметрийн муж`, y: "Нийтийн хэлбэлзэл, кг CO₂e", lines: [] }); X.bars(t.map((e) => [e.n, +e.s.toPrecision(4), "#6366f1"])); return t; }
    else { X.chartCfg({ x: "Хувилбар", y: "Нийт, кг CO₂e / ФН", lines: [] }); X.bars(VR.map((v, i) => [v.k, +R[i].tot.toPrecision(4), ["#2563eb", "#64748b", "#0f766e"][i]])); }
    return null;
  }
  function refresh() { const c = compute(); targets(); drawScr(c); if (view === "mc") mcR = monte(); chart(); return c; }

  return {
    title: "Амьдралын мөчлөгийн үнэлгээ (ISO 14040/14044): цахилгаан данхны CO₂e, үе шат, хувилбарын харьцуулалт",
    goal: "Цахилгаан данхны гурван дизайны хувилбарыг <b>функциональ нэгж</b>-ээр (T жил, өдөрт n удаа V л буцалгах) <b>cradle-to-grave</b> харьцуулах: түүхий эд, үйлдвэрлэл, тээвэр, ашиглалт, төгсгөлийн <b>GWP100 CO₂e</b>, гол цэг (hotspot), хуваарилалтын арга, <b>мэдрэмж</b> ба <b>Монте-Карло</b> тодорхойгүй байдал.",
    kit: ["3 хувилбарын материалын жагсаалт (BOM)", "Ваттметр (энерги тоолуур), термометр, жин", "Тооллогын мэдээллийн сан (сургалтын EF утгууд)", "ISO 14040/14044, ISO 14067 стандарт"],
    theory: "<p><b>ISO 14040/14044</b> — 4 үе шат: (1) зорилго, хамрах хүрээ: <b>функциональ нэгж</b> (ФН), системийн хил (cradle-to-grave), тасдах шалгуур; (2) <b>тооллого (LCI)</b>; (3) <b>нөлөөллийн үнэлгээ (LCIA)</b> — уур амьсгалын өөрчлөлт GWP100 (IPCC AR6: CH₄ чулуужсан 29.8, N₂O 273); (4) <b>тайлбар</b> — гол цэг, мэдрэмж, тодорхойгүй байдал, гүйцэд байдал.</p>" +
      "<p><b>Ашиглалт:</b> E = ρ·V·k<sub>д</sub>·c·ΔT/(η·3600) кВт·ц/удаа (c = 4.186 кЖ/кг·К, k<sub>д</sub> — илүү дүүргэлт), дахин буцалгалт r: ×(1 + 0.6·r), зогсолт P<sub>sb</sub>·8760 ц (IEC 62301); CO₂e = кВт·ц × EF<sub>сүлжээ</sub>. <b>Наслалт:</b> ФН-д ногдох бүтээгдэхүүн N = T<sub>ФН</sub>/T<sub>наслалт</sub>; түүхий эд, үйлдвэрлэл, тээвэр, төгсгөлийг N-ээр үржүүлнэ.</p>" +
      "<p><b>Материал:</b> (m/гарц)·EF; <b>хуваарилалт</b> (ISO 14044 4.3.4): cut-off (100:0) — дахин боловсруулсан агуулга R₁ бага EF-тэй, төгсгөлд кредитгүй; орлуулалт (0:100) — бүх түүхий эд анхдагч EF-ээр, төгсгөлд −R₂·m·Q·(EF<sub>v</sub> − EF<sub>r</sub>) кредит. Хоёр аргыг холих нь давхар тооцоо. <b>Тээвэр:</b> т·км × EF (авто 0.105, төмөр зам 0.028, агаар 1.1 кг CO₂e/т·км).</p>" +
      "<p><b>Тодорхойгүй байдал:</b> лог-хэвийн үржүүлэгч (GSD — педигри матрицын арга); сүлжээ, хэрэглэгчийн зан, материалын EF бүх хувилбарт нийтлэг тул харьцуулалтыг P(C &lt; A) хэлбэрээр илэрхийлнэ. Харьцуулсан мэдэгдлийг олон нийтэд гаргахад ISO 14044-ийн шүүмжлэлтэй хяналт (critical review) заавал.</p>",
    safety: "Ашиглалтын энергийг хэмжихдээ данхыг газардуулгатай залгуурт ваттметрээр холбож, хуурай гараар ажиллана; буцалж буй ус, уураас түлэгдэхээс болгоомжил. EF утгууд сургалтын — бодит тайланд баталгаажсан мэдээллийн сан (ecoinvent, улсын сүлжээний EF) хэрэглэнэ.",
    steps: ["Зорилго, хамрах хүрээ, функциональ нэгжийг тогтооно", "Тооллого ба GWP100 үнэлгээ — бүх хувилбар", "Үе шатын хувиар гол цэгийг тодорхойлно", "Мэдрэмжийн шинжилгээ (tornado)", "Тодорхойгүй байдал — Монте-Карло", "Сүлжээ эсвэл хуваарилалтын аргыг өөрчилж дахин үнэлнэ", "ISO 14044-ийн дагуу харьцуулсан дүгнэлт гаргана"],
    params: [
      { k: "var", n: "Сонгосон хувилбар", opts: VR.map((v) => [v.k, v.n]), v: "A" },
      { k: "grid", n: "Ашиглалтын сүлжээний EF, кг CO₂e/кВт·ц", opts: Object.entries(GR).map(([k, v]) => [k, v[0]]), v: "mn" },
      { k: "alloc", n: "Дахин боловсруулалтын хуваарилалт", opts: [["cut", "Cut-off (100:0)"], ["avoid", "Орлуулалт (0:100)"]], v: "cut" },
      { k: "tr", n: "Тээврийн горим (үйлдвэр → УБ)", opts: Object.entries(TR).map(([k, v]) => [k, v[0]]), v: "rail" },
      { k: "yrs", n: "ФН хугацаа", u: "жил", min: 1, max: 10, step: 1, v: 5 },
      { k: "n", n: "Өдөрт буцалгах удаа", min: 1, max: 12, step: 1, v: 4 },
      { k: "vol", n: "Нэг удаад хэрэгтэй ус", u: "л", min: 0.25, max: 1.7, step: 0.05, v: 1 },
      { k: "tin", n: "Усны анхны температур", u: "°C", min: 2, max: 25, step: 1, v: 8 },
      { k: "rc", n: "Дахин боловсруулсан агуулга", u: "%", min: 0, max: 80, step: 5, v: 0 },
      { k: "eol", n: "Дахин боловсруулалтад цуглуулах", u: "%", min: 0, max: 90, step: 5, v: 20 },
    ],
    actions: [{ k: "run", n: "LCA тооцоо (тооллого + GWP)", pri: true, icon: "calc" }, { k: "stg", n: "Үе шатын хувь", icon: "chart" }, { k: "tor", n: "Мэдрэмжийн шинжилгээ", icon: "search" }, { k: "mc", n: "Монте-Карло", icon: "shuffle" }],
    chart: { x: "Хувилбар", y: "Нийт, кг CO₂e / ФН", type: "line", series: [{ n: "A", c: "#2563eb" }, { n: "B", c: "#64748b" }, { n: "C", c: "#0f766e" }] },
    cols: ["Хувилбар", "Сүлжээ / арга", "Түүхий эд", "Үйлдвэр", "Тээвэр", "Ашиглалт", "Төгсгөл", "Нийт, кг CO₂e", "Ашиглалт, %"],
    view: { pos: [1.4, 2.9, 7.9], target: [1.3, 1.1, 0] },
    reset() { seed = newSeed(); view = "tot"; mcR = null; did = new Set(); cfgSeen.clear(); cur.fill(0); X.result(null); refresh(); X.step(0); },
    onParam() { refresh(); },
    onAction(k) {
      const si = sel(), v = VR[si];
      if (k === "run") {
        const c = refresh(), key = `${P.grid}|${P.alloc}`; cfgSeen.add(key); did.add("run");
        R.forEach((r, i) => X.row([VR[i].n.replace(" — ", " "), `${c.gr[2]} / ${c.av ? "0:100" : "100:0"}`, +r.mat.toFixed(2), +r.mfg.toFixed(2), +r.tr.toFixed(2), +r.use.toFixed(1), +r.eol.toFixed(2), +r.tot.toFixed(1), +(100 * r.use / r.pos).toFixed(1)]));
        const ord = [0, 1, 2].sort((a, b) => R[a].tot - R[b].tot), r = R[si], hot = ST.reduce((a, s) => (r[s] > r[a] ? s : a), "mat");
        X.step(0); X.step(1); if (cfgSeen.size >= 2) X.step(5);
        X.result(`<b>GWP100, ФН-д:</b> ${VR.map((w, i) => `${w.k} = ${fmt(R[i].tot)}`).join(", ")} CO₂e → эрэмбэ <b>${ord.map((i) => VR[i].k).join(" &lt; ")}</b>. ${v.k}-ийн гол цэг: <b>${STN[ST.indexOf(hot)]}</b> (${nf(100 * r[hot] / r.pos, 1)} %); нэг удаа буцалгахад ${nf(r.Eb * 1000, 0)} Вт·ц (η = ${nf(r.eta, 2)}, дүүргэлт ×${nf(r.ovf, 2)}). C нь A-аас ${nf(100 * (1 - R[2].tot / R[0].tot), 1)} % ${R[2].tot <= R[0].tot ? "бага" : "их"}.`);
      } else if (k === "stg") {
        view = "stg"; refresh(); did.add("stg"); X.step(2); const r = R[si];
        X.result(`<b>${v.n} — үе шатын хувь:</b> ${ST.map((s, j) => `${STN[j]} ${nf(100 * r[s] / r.pos, 1)} %`).join(", ")}. ${r.eol < 0 ? `Төгсгөлийн кредит ${fmt(r.eol)} (орлуулалтын арга). ` : ""}Ашиглалт давамгайлж байвал дизайны хөшүүрэг нь η, илүү дүүргэлт (усны түвшний тэмдэг, бага хэмжээ), дулаалга; цэвэр сүлжээнд материал, наслалтын жин өснө.`);
      } else if (k === "tor") {
        view = "tor"; refresh(); const t = tornado(); did.add("tor"); X.step(3);
        X.result(`<b>Мэдрэмж (${v.k}, нийт ${fmt(R[si].tot)}):</b> ` + t.slice(0, 4).map((e) => `${e.n}: ${fmt(e.a)} … ${fmt(e.z)}`).join("; ") + `. Хамгийн их нөлөөтэй нь <b>${t[0].n}</b> — энэ өгөгдлийн чанарыг эхэлж сайжруулна (ISO 14044 — мэдрэмжийн шалгалт).`);
      } else if (k === "mc") {
        view = "mc"; refresh(); did.add("mc"); X.step(4); const q = mcR.q;
        X.result(`<b>Монте-Карло (${NMC} түүвэр):</b> ${VR.map((w, i) => `${w.k}: медиан ${fmt(q[i].p50)}, 90 % муж ${fmt(q[i].p5)} – ${fmt(q[i].p95)}`).join("; ")}. P(C &lt; A) = <b>${nf(100 * mcR.pCA, 1)} %</b>, P(B &lt; A) = ${nf(100 * mcR.pBA, 1)} %, P(C &lt; B) = ${nf(100 * mcR.pCB, 1)} %. ${mcR.pCA >= 0.95 ? "C нь A-аас бага гэсэн дүгнэлт тодорхойгүй байдлыг тооцоод ч хүчинтэй." : "Ялгаа тодорхойгүй байдлын мужид багтаж байна — дүгнэлтийг болгоомжтой гаргана."}`);
      }
      if (did.has("run") && did.has("mc") && did.has("tor") && cfgSeen.size >= 2) X.step(6);
    },
    tick(dt) {
      if (!anim) return; dt = clamp(fin(dt), 0, 0.05); const a = 1 - Math.exp(-dt * 6); let mv = false;
      for (let j = 0; j < 15; j++) { const d = tgt[j] - cur[j]; if (Math.abs(d) > 1e-4) { cur[j] += d * a; mv = true; } else cur[j] = tgt[j]; }
      const rx = BX[sel()], dx = rx - ring.position.x; if (Math.abs(dx) > 1e-3) { ring.position.x += dx * a; mv = true; } else ring.position.x = rx;
      place(); anim = mv;
    },
    read() { const si = sel(), r = R[si]; if (r.tot == null) return []; return [["Нийт (" + VR[si].k + ")", fmt(r.tot), "CO₂e/ФН"], ["Ашиглалтын хувь", nf(100 * r.use / r.pos, 1), "%"], ["Цахилгаан / ФН", grp(r.kwh), "кВт·ц"], ["Нэг удаа буцалгах", nf(r.Eb * 1000, 0), "Вт·ц"], ["Бүтээгдэхүүн / ФН", nf(r.nU, 2), "ш"], ["Бүтээгдэхүүний масс", nf(r.mP, 2), "кг"]]; },
    busy: () => anim,
    snap: () => ({ seed, view, cs: [...cfgSeen].slice(0, 12), did: [...did] }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; if (typeof s.view === "string" && ["tot", "stg", "tor", "mc"].includes(s.view)) view = s.view;
      if (Array.isArray(s.cs)) s.cs.slice(0, 12).forEach((x) => { if (typeof x === "string" && x.length <= 24) cfgSeen.add(x); });
      if (Array.isArray(s.did)) s.did.slice(0, 8).forEach((x) => { if (["run", "stg", "tor", "mc"].includes(x)) did.add(x); });
      refresh();
    },
    dispose() {},
  };
};

L.sim("idsn", (X, mode, sub) => (M[mode] || M.surface)(X, sub));
})();
