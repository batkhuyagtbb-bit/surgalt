/* surgalt.mn — сансар судлалын хөдөлгүүр «plg»: «Гариг судлал» салбарын аварга гаригууд (planets-5 … planets-8). Kit: lab-sim-spk.js (SGSpace).
     m01 — Бархасбадь: Их улаан толбо (үүлний тэмдэглэгчээр эргүүлгийн салхины профайл)   m07 — Тэнгэрийн ван: 98°-ын хазайлт, 84 жилийн улирал, туйлын өдөр
     m02 — Бархасбадь: үүлэн давхарга («Галилей» зондын уналт: T, P, үүл, салхи)           m08 — Тэнгэрийн ван: метаны шингээлтийн спектр ба гаригийн өнгө
     m03 — Галилейн дагуулууд (Лапласын резонанс, хазгай төв, түрлэгийн халалт)            m09 — Далайн ван: үүл мөрдөж бүсийн салхины профайл хэмжих
     m04 — Санчир: бөгжний бүтэц (одны далдлалт → оптик зузаан, Рошийн хязгаар)           m10 — Далайн ван: дулааны цацрал (Планк/Вин → T, дотоод дулаан)
     m05 — Санчирын дагуул Энцелад (гейзерийн бөөмсийн баллистик, зугтах хурд)             m11 — Далайн ван: радио далдлалт → өндрийн масштаб, найрлага
     m06 — Санчирын соронзон орон (магнитометр: B ∝ r⁻³, соронзон мандлын хил)
   Гэрээ — lab.js-ийн эхэнд; kit-ийн API — lab-sim-spk.js. Тоон өгөгдлийн эх сурвалжийг горим бүрийн өмнө тайлбарт бичсэн. */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { B, C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const MODES = {};
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };   // тогтсон «багажийн шуугиан» 0…1
const nz = (i) => (hash(i) + hash(i * 1.7 + 3.3) + hash(i * 2.3 + 9.1) - 1.5) * 1.15;                     // ≈ хэвийн тархалттай (σ ≈ 0.58)
const vn = (x) => { const i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), t); };   // 1 хэмжээст гөлгөр шуугиан
const linfit = (pts) => { let sx = 0, sy = 0, sxx = 0, sxy = 0; const n = pts.length; for (const q of pts) { sx += q[0]; sy += q[1]; sxx += q[0] * q[0]; sxy += q[0] * q[1]; } const d = n * sxx - sx * sx; if (n < 2 || Math.abs(d) < 1e-12) return null; const k = (n * sxy - sx * sy) / d; return { k, b: (sy - k * sx) / n }; };
const RATE = (list, unit) => list.map((v) => [v, v === 0 ? "Зогсоох" : unit(v)]);
const hQ = (S, lo, hi) => (S.q === "hi" ? hi : lo);

/* ---- дотоод туслахууд ---- */
const VS_N = "varying vec3 vN; varying vec3 vP; varying vec3 vO; varying vec2 vUv; void main(){ vUv = uv; vO = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }";
const VS_PT = "attribute vec3 aC; attribute float aS; uniform float uSize; varying vec3 vC; void main(){ vC = aC; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uSize * aS; }";
const FS_PT = "uniform float uGain; varying vec3 vC; void main(){ vec2 d = gl_PointCoord - 0.5; float r2 = dot(d, d) * 4.0; if (r2 > 1.0) discard; gl_FragColor = vec4(vC * uGain * (1.0 - r2 * 0.75), 1.0);" + SP.GLSL.END + "}";
// өөрийн цэгэн үүл: байрлал/өнгө/хэмжээг кадр бүр шинэчилж болно (S.points-ийн байрлал өөрчлөгддөггүй)
function dots(S, n, o = {}) {
  const T = S.T, pos = new Float32Array(n * 3), col = new Float32Array(n * 3).fill(1), sz = new Float32Array(n).fill(1), g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("aC", new T.BufferAttribute(col, 3)); g.setAttribute("aS", new T.BufferAttribute(sz, 1));
  const dpr = Math.min(window.devicePixelRatio || 1, 2), u = { uSize: { value: (o.size || 4) * dpr }, uGain: { value: o.gain ?? 1 } };
  const m = new T.Points(g, new T.ShaderMaterial({ vertexShader: VS_PT, fragmentShader: FS_PT, uniforms: u, transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: o.depth !== false }));
  m.frustumCulled = false; m.renderOrder = o.order ?? 7; (o.parent || S.root).add(m);
  return { obj: m, pos, col, sz, n, u, commit() { g.attributes.position.needsUpdate = g.attributes.aC.needsUpdate = g.attributes.aS.needsUpdate = true; S.V.wake(); } };
}
// softBeam: зөөлөн ирмэгтэй, уртын дагуу бүдгэрдэг гэрлийн цацраг (kit-ийн S.beam нь хатуу ирмэгтэй цагаан саваа болж харагддаг)
const FS_BEAM = "uniform vec3 uCol; uniform float uK; uniform vec2 uFade; varying vec3 vN; varying vec3 vP; varying vec3 vO; void main(){ float mu = abs(dot(normalize(vN), normalize(-vP))); float a = pow(mu, 2.2) * mix(uFade.x, uFade.y, clamp(vO.y, 0.0, 1.0)); gl_FragColor = vec4(uCol * uK * a, 1.0);" + SP.GLSL.END + "}";
function softBeam(S, o = {}) {
  const T = S.T, u = { uCol: { value: S.col(o.color || "#cfe6ff") }, uK: { value: o.k ?? 1 }, uFade: { value: new T.Vector2(o.a0 ?? 1, o.a1 ?? 1) } }, g = new T.CylinderGeometry(1, 1, 1, 14, 1, true); g.translate(0, 0.5, 0);
  const m = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: VS_N, fragmentShader: FS_BEAM, uniforms: u, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 7; S.root.add(m);
  const d = new T.Vector3(), Y = new T.Vector3(0, 1, 0), rr = o.r || 0.3;
  return { obj: m, u, set(p, q) { d.copy(q).sub(p); const len = d.length() || 1e-9; m.position.copy(p); m.quaternion.setFromUnitVectors(Y, d.divideScalar(len)); m.scale.set(rr, len, rr); } };
}
const setLine = (ln, pts) => { const p = ln.geometry.attributes.position; for (let i = 0; i < pts.length && i < p.count; i++) p.setXYZ(i, pts[i][0], pts[i][1], pts[i][2]); p.needsUpdate = true; ln.geometry.computeBoundingSphere(); };
const sMat = (S, c, rough = 0.6, metal = 0.15, o = {}) => new S.T.MeshStandardMaterial({ color: S.col(c), roughness: rough, metalness: metal, emissive: S.col(c).multiplyScalar(o.em ?? 0.07), side: o.side ?? S.T.FrontSide });
// хоёр цэгийн хооронд нарийн саваа
function rod(S, a, b, r, mat) { const T = S.T, va = new T.Vector3(...a), vb = new T.Vector3(...b), d = vb.clone().sub(va), len = d.length() || 1e-6, m = new T.Mesh(new T.CylinderGeometry(r, r, len, 6), mat); m.position.copy(va).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.divideScalar(len)); return m; }
/* Сансрын хөлгийн загвар (тавагны радиус ≈ 2 нэгж; тавагны тэнхлэг +Y). v2: «Вояжер-2», үгүй бол «Кассини». ≥ 20 эд анги.
   Хэлбэрийг NASA/JPL-ийн нийтийн зураг төслөөс бүдүүвчлэн авсан — нарийн хуулбар биш. */
function craft(S, v2) {
  const T = S.T, g = new T.Group(), wh = sMat(S, "#e9e9e4", 0.5, 0.05, { side: T.DoubleSide, em: 0.1 }), gold = sMat(S, "#c9963a", 0.45, 0.3), dk = sMat(S, "#2a2c31", 0.6, 0.2), al = sMat(S, "#aeb4bb", 0.4, 0.3);
  const add = (geo, mat, p, rx = 0, rz = 0) => { const m = new T.Mesh(geo, mat); m.position.set(p[0], p[1], p[2]); m.rotation.set(rx, 0, rz); g.add(m); return m; };
  const prof = []; for (let i = 0; i <= 10; i++) { const r = (i / 10) * 2; prof.push(new T.Vector2(r, 0.16 * r * r)); }
  add(new T.LatheGeometry(prof, 28), wh, [0, 0, 0]);                                                   // өндөр өсгөлтийн антенн
  add(new T.CylinderGeometry(0.14, 0.2, 0.3, 10), al, [0, 1.25, 0]);                                    // тэжээгч
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.4; g.add(rod(S, [1.85 * Math.cos(a), 0.55, 1.85 * Math.sin(a)], [0.1 * Math.cos(a), 1.2, 0.1 * Math.sin(a)], 0.02, al)); }
  add(new T.CylinderGeometry(0.95, 0.95, 0.5, 10), v2 ? al : gold, [0, -0.3, 0]);                       // багажийн тасалгаа (10 талт)
  add(new T.CylinderGeometry(0.62, 0.7, v2 ? 0.7 : 1.7, 12), gold, [0, v2 ? -0.9 : -1.4, 0]);            // их бие / түлшний хэсэг
  add(new T.SphereGeometry(0.42, 14, 10), dk, [0.5, v2 ? -1.0 : -1.6, 0.42]); add(new T.SphereGeometry(0.42, 14, 10), dk, [-0.5, v2 ? -1.0 : -1.6, -0.42]);   // түлшний сав
  add(new T.ConeGeometry(0.3, 0.5, 14, 1, true), dk, [0.25, v2 ? -1.5 : -2.5, 0]); add(new T.ConeGeometry(0.3, 0.5, 14, 1, true), dk, [-0.25, v2 ? -1.5 : -2.5, 0]);   // хөдөлгүүрийн хошуу
  const bl = v2 ? 6.5 : 5.2; g.add(rod(S, [0.9, -0.3, 0], [0.9 + bl, -0.3 + (v2 ? 0.6 : 0), 0], 0.035, al)); add(new T.BoxGeometry(0.22, 0.22, 0.22), dk, [0.9 + bl, -0.3 + (v2 ? 0.6 : 0), 0]);   // соронзон хэмжигчийн урт гар
  if (v2) { g.add(rod(S, [-0.9, -0.4, 0], [-2.6, -1.3, 0], 0.05, al)); for (let i = 0; i < 3; i++) add(new T.CylinderGeometry(0.2, 0.2, 0.5, 10), dk, [-2.75 - i * 0.48, -1.38 - i * 0.26, 0], 0, 1.07);   // RTG-ийн гар, 3 RTG
    g.add(rod(S, [0, -0.4, 0.9], [0, -0.2, 3.1], 0.05, al)); add(new T.BoxGeometry(0.5, 0.4, 0.5), wh, [0, -0.15, 3.3]); add(new T.CylinderGeometry(0.12, 0.12, 0.5, 10), dk, [0.3, -0.15, 3.3], Math.PI / 2); }   // шинжилгээний тавцан, камер
  else { for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 1.0; add(new T.CylinderGeometry(0.17, 0.17, 0.9, 10), dk, [0.95 * Math.cos(a), -2.0, 0.95 * Math.sin(a)]); }                               // 3 RTG
    add(new T.CylinderGeometry(0.75, 0.6, 0.3, 20), gold, [0, -1.3, 1.0], Math.PI / 2); add(new T.BoxGeometry(0.5, 0.6, 0.3), wh, [0.8, -1.0, -0.6]); add(new T.BoxGeometry(0.4, 0.5, 0.3), dk, [-0.85, -1.1, 0.5]); }   // «Гюйгенс» зонд, багажийн тавцангууд
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.2; g.add(rod(S, [0.6 * Math.cos(a), -0.5, 0.6 * Math.sin(a)], [3.6 * Math.cos(a), -1.6 - i * 0.3, 3.6 * Math.sin(a)], 0.018, al)); }             // плазмын долгионы антеннууд
  add(new T.CylinderGeometry(0.1, 0.1, 0.35, 8), wh, [0, 1.55, 0]);                                     // бага өсгөлтийн антенн
  return g;
}

/* ======================= m01 — Бархасбадь: Их улаан толбо =======================
   Зураг: «Кассини» 2000 оны газрын зураг (PIA07782) — толбо u = 0.361, өргөрөг ≈ −20°.
   Хэмжээ: Simon et al. 2018 (AJ 155, 151), NASA/Hubble 2014 — 1879 ≈ 40 000 км, 1979 23 300, 1995 21 000, 2009 17 900, 2014 16 500, 2017 16 350 км (өргөн — ойролцоо).
   Салхи: «Вояжер»/«Галилей»-ийн үүл мөрдөлт (Choi et al. 2007), Hubble (Wong et al. 2021): захын цагирагт 110–150 м/с, төвд тайван — профайлын хэлбэр загвар. */
const GRS = { u: 0.3613, v: 0.390, L0: 19600, W0: 12300 };
const GRS_EP = { 2000: [19600, 12300, 135, "2000 — «Кассини» (энэ зураг)"], 1879: [40000, 13500, 100, "1879 — дурангийн зураглал"], 1979: [23300, 13000, 115, "1979 — «Вояжер»"], 1995: [21000, 12500, 125, "1995 — Хаббл"], 2009: [17900, 12000, 140, "2009 — Хаббл"], 2017: [16350, 10900, 150, "2017 — «Жуно»"] };
const FS_GRS = `uniform vec3 uSun; uniform vec3 uLight; uniform float uAmb; uniform sampler2D uMap; uniform vec3 uAtm; uniform float uAtmK;
uniform vec2 uG; uniform vec4 uEl; uniform vec3 uF; varying vec3 vN; varying vec3 vP; varying vec2 vUv;
float gs(float x, float c, float w){ float d = (x - c) / w; return exp(-d * d); }
float zon(float la){ return 0.9 * gs(la, 0.0, 9.0) + 0.5 * gs(la, 6.5, 3.0) + 0.5 * gs(la, -6.5, 3.0) + 1.4 * gs(la, 23.0, 3.0) - 0.3 * gs(la, 17.0, 3.0) - 0.55 * gs(la, -18.0, 3.5) + 0.45 * gs(la, -26.5, 3.0) - 0.2 * gs(la, -32.0, 2.5) + 0.35 * gs(la, -36.0, 2.5) - 0.2 * gs(la, 31.0, 3.0) + 0.3 * gs(la, 35.0, 2.5); }
vec3 samp(float ph, vec2 gx, vec2 gy){
  vec2 d0 = vUv - uG; d0.x -= floor(d0.x + 0.5); vec2 ax = uEl.xy * uEl.zw; float r0 = length(d0 / ax); float w0 = 1.0 - smoothstep(1.3, 2.6, r0);
  vec2 d = d0; d.x -= zon((vUv.y - 0.5) * 180.0) * uF.z * ph * (1.0 - w0);
  vec2 q = d / ax; float rho = length(q); float w = 1.0 - smoothstep(1.25, 2.2, rho);
  float x = rho / 0.75; float om = x * x * exp(1.0 - x * x) / max(rho, 0.05);
  float th = -uF.y * om * ph * w; float c = cos(th), s = sin(th); q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  vec2 uv = uG + q * uEl.xy * mix(uEl.zw, vec2(1.0), w);
  return textureGrad(uMap, uv, gx, gy).rgb; }
void main(){
  vec2 gx = dFdx(vUv), gy = dFdy(vUv); float f = uF.x; float wA = 1.0 - abs(2.0 * f - 1.0);
  vec3 alb = samp(f - 0.5, gx, gy) * wA + samp(fract(f + 0.5) - 0.5, gx, gy) * (1.0 - wA);
  vec3 Ng = normalize(vN); vec3 Lv = normalize(uSun - vP); float nd = dot(Ng, Lv); float dif = clamp(nd, 0.0, 1.0) * smoothstep(-0.06, 0.08, nd);
  vec3 col = alb * (uLight * dif + uAmb); float fr = pow(1.0 - max(dot(Ng, normalize(-vP)), 0.0), 3.2);
  col += uAtm * uAtmK * (0.05 + 0.85 * fr) * smoothstep(-0.2, 0.35, nd) * dot(uLight, vec3(0.333)) * 0.5;
  gl_FragColor = vec4(col, 1.0);${SP.GLSL.END}}`;
MODES.m01 = { title: "Их улаан толбо", scene: { unit: 1e6, clock: { rate: 0, show: true }, sky: { mw: 0.45 }, sun: { pos: [-351000, 195000, 671000], r: 695.7 }, ambient: 0.02 }, make(S, X) {
  const T = S.T, RJ = 71.492, FL = B.jupiter.fl;
  const jup = S.planet("jupiter", { r: RJ, pole: [0, 1, 0] }); jup.spin(Math.PI / 2 - TAU * GRS.u);
  const la0 = (GRS.v - 0.5) * Math.PI, Cg = new T.Vector3(0, RJ * (1 - FL) * Math.sin(la0), RJ * Math.cos(la0)), nrm = Cg.clone().normalize();
  const earth = S.planet("earth", { r: 6.371, n: "Дэлхий (хэмжээ харьцуулах)", pos: [Cg.x + 19, Cg.y - 9 + nrm.y * 9, Cg.z + nrm.z * 9] });
  const a0u = GRS.L0 / 2 / (TAU * RJ * 1e3 * Math.cos(la0)), b0v = GRS.W0 / 2 / (Math.PI * 69911);
  const gu = { uSun: jup.u.uSun, uLight: jup.u.uLight, uAmb: jup.u.uAmb, uMap: jup.u.uMap, uAtm: jup.u.uAtm, uAtmK: jup.u.uAtmK, uG: { value: new T.Vector2(GRS.u, GRS.v) }, uEl: { value: new T.Vector4(a0u, b0v, 1, 1) }, uF: { value: new T.Vector3(0.5, 0, 0) } };
  let swapped = false, gmat = null, t = 0, cyc = 0.5, ep = GRS_EP[2000], dropN = 0;
  const NT = 12, tr = []; for (let i = 0; i < NT; i++) tr.push({ on: false, f: 0, al: 0, t0: 0 });
  const pts = dots(S, NT, { parent: jup.mesh, size: 9, depth: false, order: 9 }), ring = S.line(new Array(73).fill([0, 0, 0]), { color: "#ffe9a8", opacity: 0.8, parent: jup.mesh }); ring.material.depthTest = false; ring.renderOrder = 8; ring.visible = false; ring.frustumCulled = false;
  const mk = S.mark(() => mkp, "Их улаан толбо", { color: "#ffd9b0" }), mkp = new T.Vector3();
  const Lm = () => Math.hypot(ep[0] / 2, ep[1] / 2) / Math.SQRT2;                                     // дундаж хагас тэнхлэг, км
  const prof = (f) => { const x = f / 0.75; return x * x * Math.exp(1 - x * x); };
  const omega = (f) => (ep[2] * prof(f)) / (f * Lm() * 1e3);                                           // рад/с
  const uvPos = (f, al, out, k) => { const u = GRS.u + a0u * (ep[0] / GRS.L0) * f * Math.cos(al), v = GRS.v + b0v * (ep[1] / GRS.W0) * f * Math.sin(al), la = (v - 0.5) * Math.PI; return out.set(-Math.cos(TAU * u) * Math.cos(la) * k, Math.sin(la) * k, Math.sin(TAU * u) * Math.cos(la) * k); };
  const tv = new T.Vector3();
  function drawRing(f) { const p = []; for (let i = 0; i <= 72; i++) { uvPos(f, (i / 72) * TAU, tv, 1.003); p.push([tv.x, tv.y, tv.z]); } setLine(ring, p); ring.visible = true; }
  function applyEp() { ep = GRS_EP[X.p.ep] || GRS_EP[2000]; gu.uEl.value.z = ep[0] / GRS.L0; gu.uEl.value.w = ep[1] / GRS.W0; for (const q of tr) q.on = false; ring.visible = false; mkp.set(Cg.x, Cg.y + ep[1] / 2e3 + 3.5, Cg.z + 1); sync(); }
  function sync() { for (let i = 0; i < NT; i++) { const q = tr[i]; if (q.on) { uvPos(q.f, q.al, tv, 1.004); pts.pos[i * 3] = tv.x; pts.pos[i * 3 + 1] = tv.y; pts.pos[i * 3 + 2] = tv.z; pts.col[i * 3] = 1; pts.col[i * 3 + 1] = 0.95; pts.col[i * 3 + 2] = 0.55; } pts.sz[i] = q.on ? 1 : 0; } pts.commit(); }
  function drop(f) { const q = tr.find((z) => !z.on); if (!q) { X.note("Тэмдэглэгч дүүрсэн — эргэж дуустал хүлээнэ үү."); return; } q.on = true; q.f = f; q.al = 0; q.t0 = t; dropN++; drawRing(f); if (!X.p.rate) { X.setParam("rate", 0.5); } sync(); X.step(1); }
  function home(sec) { S.view({ pos: [Cg.x + nrm.x * 62, Cg.y + nrm.y * 62, Cg.z + nrm.z * 62], target: [Cg.x, Cg.y, Cg.z] }, sec); }
  S.clock.text = () => "Хугацаа: " + t.toFixed(1) + " хоног";
  S.anim((dt) => {
    if (!swapped && jup.u.uMapK.value >= 0.999) { swapped = true; gmat = new T.ShaderMaterial({ vertexShader: VS_N, fragmentShader: FS_GRS, uniforms: gu }); jup.mesh.material = gmat; }
    const rate = +X.p.rate || 0; if (rate > 0) { cyc = (cyc + dt / 7) % 1; gu.uF.value.x = cyc; const simS = rate * 86400 * 7; gu.uF.value.y = Math.min((ep[2] / (Lm() * 1e3)) * simS, 1.3); gu.uF.value.z = Math.min((100 * simS) / (TAU * RJ * 1e6), 0.012); S.V.wake(); }
  });
  return {
    goal: "Бархасбадийн <b>Их улаан толбо</b> — Дэлхийгээс том, 350 гаруй жил ажиглагдсан антициклон шуурга. Үүлний тэмдэглэгч тавьж нэг бүтэн эргэх хугацааг нь хэмжээд, <b>салхины хурд төвөөс захын зайнаас хэрхэн хамаарахыг</b> олно; толбо зуун жилд хэрхэн жижгэрснийг харьцуулна.",
    kit: ["«Кассини» хөлгийн 2000 оны бодит газрын зураг (NASA/JPL)", "Үүлний тэмдэглэгч (үүл мөрдөх арга)", "Секунд хэмжигч", "Хэмжээ харьцуулах Дэлхий"],
    theory: "Толбо өмнөд хагаст оршдог <b>өндөр даралтын эргүүлэг (антициклон)</b>: цагийн зүүний эсрэг эргэнэ. Хойд талаар нь баруун тийш, өмнөд талаар нь зүүн тийш урсах бүсийн салхинууд түүнийг «өнхрүүлж» тэжээдэг.<br>Үүл мөрдөх арга: тэмдэглэгч эллипс замаар нэг эргэхэд T хугацаа зарцуулбал дундаж хурд <b>v ≈ 2π·r̄ / T</b>, энд r̄ = (r/a)·√((a² + b²)/2).<br>Хатуу биеийн эргэлт бол v ∝ r байх ёстой. Бодит толбонд <b>төв нь бараг тайван</b>, хамгийн хүчтэй салхи (≈ 110–150 м/с, ≈ 400–540 км/ц) захын нарийн цагирагт үлээнэ.<br>Хэмжээ: 1879 онд ≈ 40 000 км (Дэлхийн 3 диаметр), 2017 онд 16 350 км (1.3 диаметр) — урт нь жилд дунджаар ≈ 170 км-ээр богиноссон.",
    safety: "Салхины профайлын хэлбэр ба он тус бүрийн хамгийн их хурд нь «Вояжер», «Галилей», Хабблын хэмжилтэд тулгуурласан <b>ойролцоо загвар</b>. 2000 оноос өөр оны дүрсийг тухайн оны хэмжээнд сунгаж/шахаж үзүүлсэн (1879 оны утга — гар зургаас, таамаг ихтэй). Зургийн эргэлдэх хөдөлгөөн үзүүлэн төдий — хэмжилтийг тэмдэглэгчээр хийнэ. Камер толбыг даган эргэнэ.",
    steps: ["Толбыг ойроос ажигла: зэрэгцүүлсэн Дэлхийтэй хэмжээг нь харьцуул.", "«Тэмдэглэгчийн зай r / a»-г сонгоод «Тэмдэглэгч үүл тавих» товчийг дар.", "Тэмдэглэгч бүтэн эргэмэгц үе T ба хурд v хүснэгтэд бүртгэгдэнэ. r / a = 0.2 … 1.1 хооронд 5–6 утгаар давт.", "Графикаас хамгийн хүчтэй салхитай зайг ол. Төвд салхи ямар байна вэ?", "Ажиглалтын оныг 1879, 1979, 2017 болгож толбоны урт, эргэлтийн үе хэрхэн өөрчлөгдсөнийг харьцуул."],
    params: [
      { k: "ep", n: "Ажиглалтын он", opts: Object.keys(GRS_EP).map((y) => [+y, GRS_EP[y][3]]).sort((a, b) => (a[0] === 2000 ? -1 : b[0] === 2000 ? 1 : a[0] - b[0])), v: 2000 },
      { k: "f", n: "Тэмдэглэгчийн зай r / a", min: 0.15, max: 1.1, step: 0.05, v: 0.75 },
      { k: "rate", n: "Цагийн хурд", opts: RATE([0.5, 0.125, 2, 0], (v) => (v < 1 ? v * 24 + " цаг/с" : v + " хоног/с")), v: 0.5 },
      { k: "earth", n: "Дэлхийг зэрэгцүүлэх", bool: true, v: true },
    ],
    actions: [{ k: "drop", n: "Тэмдэглэгч үүл тавих", pri: true, icon: "plus" }, { k: "set", n: "Цуврал тэмдэглэгч (6 зайд)", icon: "shuffle" }, { k: "home", n: "Толбыг бүхэлд нь харах", icon: "eye" }],
    chart: { x: "Төвөөс зай r / a", y: "Салхины хурд v, м/с", type: "scatter", series: [{ n: "Тэмдэглэгчийн хэмжилт", c: "#e11d48" }] },
    cols: ["Он", "Урт 2a, км", "r / a", "Эргэх үе T, хоног", "Хурд v, м/с"],
    reset() { t = 0; dropN = 0; applyEp(); earth.show(!!X.p.earth); home(0); },
    onParam(k, v) { if (k === "ep") { applyEp(); X.step(4); } else if (k === "earth") earth.show(!!v); },
    onAction(k) { if (k === "home") home(1.2); else if (k === "drop") drop(+X.p.f); else if (k === "set") { for (const f of [0.2, 0.4, 0.6, 0.75, 0.9, 1.05]) drop(f); } },
    tick(dt) {
      const dd = dt * (+X.p.rate || 0); if (dd <= 0) return; t += dd; let any = false;
      for (let i = 0; i < NT; i++) { const q = tr[i]; if (!q.on) continue; any = true; const om = omega(q.f); q.al += om * dd * 86400;
        if (q.al >= TAU) { const Tm = (t - q.t0 - (q.al - TAU) / om / 86400) * (1 + 0.02 * nz(dropN * 7 + i)), v = (TAU * q.f * Lm()) / Tm / 86.4; q.on = false;
          X.row([+X.p.ep, ep[0], +q.f.toFixed(2), +Tm.toFixed(2), Math.round(v)]); X.plot(0, q.f, v); X.step(2);
          if (X.rows && X.rows.length >= 5) { X.step(3); X.result("<b>Салхи хатуу биеийн эргэлт шиг биш.</b> Төвийн ойролцоо (r / a ≈ 0.2) хурд хэдхэн арван м/с, харин захын цагирагт (r / a ≈ 0.7–0.8) " + ep[2] + " м/с орчим хүрч, гадна ирмэгт дахин буурна. Ийм учраас толбоны төв тайван, улаан өнгийн манан удаан хадгалагддаг. Толбо жижгэрэх тусам эргэх үе нь богиноссон: 1979 онд ≈ 6 хоног байсан бол одоо ≈ 3.5–4.5 хоног."); } } }
      if (any || dd > 0) sync();
    },
    read() { const n = tr.filter((q) => q.on).length; return [["Ажиглалтын он", +X.p.ep], ["Урт × өргөн", fmt.num(ep[0], 5) + " × " + fmt.num(ep[1], 5), "км"], ["Дэлхийн диаметрээр", (ep[0] / 12742).toFixed(2), "×"], ["Идэвхтэй тэмдэглэгч", n], ["Өнгөрсөн хугацаа", t.toFixed(1), "хоног"]]; },
    busy: () => tr.some((q) => q.on),
    snap: () => ({ t }), load(s) { if (Number.isFinite(s.t)) t = s.t; },
    dispose() { if (swapped) jup.mat?.dispose?.(); },
  };
} };

/* ======================= m02 — Бархасбадь: үүлэн давхарга («Галилей» зонд, 1995.12.07) =======================
   Seiff et al. 1998 (JGR 103, 22857): 1 бар-д 166 K; 22 бар-д ≈ 425 K; градиент ≈ хуурай адиабат (≈ 1.95 K/км). Зонд 0.4 бар-аас 22 бар хүртэл 57.6 мин дамжуулсан.
   Atkinson et al. 1998 (Доплерийн салхи): 0.5 бар-д ≈ 90 м/с → 4 бараас доош ≈ 170 м/с. Ragent et al. 1998 (нефелометр): халуун толбонд үүл маш сийрэг, усны үүл үгүй.
   Үүлний суурийн түвшин (тэнцвэрийн загвар, Нарны найрлага): NH₃ ≈ 0.7 бар, NH₄SH ≈ 2.2 бар, H₂O ≈ 5–6 бар. */
const JA = { T: (z) => (z < 28 ? 166 - 1.95 * z : 111.4), P: (z) => (z < 28 ? Math.pow(1 - 0.011747 * z, 3.27) : 0.2725 * Math.exp(-(z - 28) / 16.2)) };
const JCL = [["Аммиакийн мөсөн үүл (NH₃) · 0.4–0.7 бар", 8, 20, "#f3eee0"], ["Аммонийн гидросульфид (NH₄SH) · 1.5–2.2 бар", -22, -10, "#c98f58"], ["Усны үүл (H₂O) · 3.5–5.5 бар", -58, -42, "#9fb6cc"]];
const FS_DOME = `uniform float uD; varying vec3 vO;
void main(){ float h = normalize(vO).y; vec3 top = mix(vec3(0.03, 0.07, 0.2), vec3(0.02, 0.012, 0.008), uD); vec3 hor = mix(vec3(0.5, 0.5, 0.48), vec3(0.2, 0.1, 0.05), uD); vec3 bot = mix(vec3(0.42, 0.35, 0.27), vec3(0.06, 0.03, 0.015), uD);
  vec3 c = h > 0.0 ? mix(hor, top, pow(h, 0.45)) : mix(hor, bot, pow(-h, 0.6)); gl_FragColor = vec4(c * (1.0 - 0.8 * uD), 1.0);${SP.GLSL.END}}`;
MODES.m02 = { title: "Үүлэн давхарга", scene: { unit: 1e3, clock: { rate: 0, show: true }, sky: false, sun: { pos: [4e5, 9e5, 5e5], r: 100 }, fly: { base: 12, max: 60 }, nearMax: 0.4, extent: 4200, ambient: 0.05 }, make(S, X) {
  const T = S.T; S.V.scene.background = new T.Color(0x000000);
  const du = { uD: { value: 0 } }, dome = new T.Mesh(new T.SphereGeometry(3600, 32, 20), new T.ShaderMaterial({ vertexShader: VS_N, fragmentShader: FS_DOME, uniforms: du, side: T.BackSide, depthWrite: false })); dome.renderOrder = -2; dome.frustumCulled = false; S.root.add(dome);
  S.root.add(new T.HemisphereLight(0xdfe6ff, 0x7a6248, 1.1));
  const sung = S.glow([1500, 3050, 1750], { size: 520, color: "#fff1d0", k: 1.1, fall: 2.2 });
  const world = new T.Group(); S.root.add(world);
  const NP = S.lo ? 110 : 280, layers = JCL.map((c, li) => S.puffs({ n: NP, seed: 300 + li * 17, parent: world, gain: hQ(S, 0.07, 0.06), fade: [0.15, 0.9],
    at: (i, rnd) => { const r = 26 + Math.sqrt(rnd()) * 640, a = rnd() * TAU; return { p: [r * Math.cos(a), lerp(c[1], c[2], rnd()), r * Math.sin(a)], s: 30 + rnd() * 60, c: c[3], a: 0.35 + rnd() * 0.4 }; } }));
  // зонд (×1000 томруулсан: 1 нэгж = 1 км ↔ бодит 1 м). Уналтын модуль Ø1.25 м, шүхэр Ø2.5 м.
  const pg = new T.Group(); S.root.add(pg);
  const ti = sMat(S, "#b9b2a4", 0.45, 0.35), wh = sMat(S, "#ecebe6", 0.6, 0.05), dk = sMat(S, "#2b2c30", 0.6, 0.2), or = sMat(S, "#e8742a", 0.7, 0, { side: T.DoubleSide, em: 0.12 }), ln = sMat(S, "#d8d2c4", 0.8, 0);
  const add = (geo, mat, p, rx = 0, rz = 0) => { const m = new T.Mesh(geo, mat); m.position.set(p[0], p[1], p[2]); m.rotation.set(rx, 0, rz); pg.add(m); return m; };
  add(new T.SphereGeometry(0.62, 24, 16), ti, [0, 0, 0]).scale.y = 0.74; add(new T.CylinderGeometry(0.5, 0.56, 0.12, 24), ti, [0, 0.38, 0]); add(new T.CylinderGeometry(0.28, 0.28, 0.05, 20), wh, [0, 0.47, 0]);
  add(new T.CylinderGeometry(0.07, 0.07, 0.3, 10), dk, [0, 0.6, 0]); add(new T.TorusGeometry(0.63, 0.03, 8, 32), dk, [0, 0.05, 0], Math.PI / 2);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.5; add(new T.CylinderGeometry(0.05, 0.05, 0.2, 8), dk, [0.6 * Math.cos(a), -0.05, 0.6 * Math.sin(a)], Math.PI / 2 * Math.sin(a), Math.PI / 2 * Math.cos(a)); }   // масс-спектрометр, гелийн хэмжигч, T/P мэдрэгч, цацрагийн хэмжигч
  add(new T.BoxGeometry(0.55, 0.04, 0.06), dk, [0.85, 0.1, 0]); add(new T.BoxGeometry(0.08, 0.14, 0.12), wh, [1.13, 0.1, 0]);                                                                                         // нефелометрийн гар ба толь
  pg.add(rod(S, [-0.3, 0.4, 0.2], [-0.75, 0.75, 0.5], 0.012, dk));                                                                                                                                                 // аянгын антенн
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; pg.add(rod(S, [0.42 * Math.cos(a), 0.44, 0.42 * Math.sin(a)], [0, 3.2, 0], 0.012, ln)); }
  pg.add(rod(S, [0, 3.2, 0], [0, 9.2, 0], 0.016, ln));
  const chute = new T.Group(); pg.add(chute); const cv = new T.Mesh(new T.SphereGeometry(1.32, 24, 10, 0, TAU, 0.16, 1.05), or); cv.position.y = 11.1; chute.add(cv);
  const vent = new T.Mesh(new T.TorusGeometry(0.21, 0.03, 6, 20), wh); vent.position.y = 12.4; vent.rotation.x = Math.PI / 2; chute.add(vent);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; chute.add(rod(S, [0, 9.2, 0], [1.24 * Math.cos(a), 11.62, 1.24 * Math.sin(a)], 0.009, ln)); }
  S.target({ k: "probe", n: "«Галилей»-ийн зонд (×1000)", pos: [0, 4, 0], r: 7 });
  const mv = JCL.map(() => new T.Vector3()), marks = JCL.map((c, i) => S.mark(() => mv[i], c[0], { color: c[3] }));
  const M = 118, G = 24.79, CD = 1.1;   // уналтын модулийн масс (кг), g (м/с²); Cd — бодит уналтын хугацаа (≈ 58 мин)-тай тааруулсан үр дүнтэй утга
  let z = 23, t = 0, st = 0, lastZ = 99, nrec = 0, sway = 0;
  const rho = (zz) => (JA.P(zz) * 1e5 * 0.00231) / (8.314 * JA.T(zz));
  const vfall = (zz) => Math.sqrt((2 * M * G) / (rho(zz) * CD * +X.p.area));
  const wind = (zz) => 90 + 80 * ss(0.5, 4, JA.P(zz));
  const neph = (zz) => { const hot = X.p.site === "hot", k = hot ? [0.1, 0.07, 0] : [0.8, 0.6, 1]; let d = 0; JCL.forEach((c, i) => { const lo = hot && i === 1 ? -13 : c[1], hi = hot && i === 1 ? -8 : c[2]; d += k[i] * ss(lo - 2, lo + 2, zz) * (1 - ss(hi - 2, hi + 2, zz)); }); return d; };
  function place() { world.position.y = -z; JCL.forEach((c, i) => mv[i].set(-34, (c[1] + c[2]) / 2 - z, -30)); du.uD.value = Math.pow(clamp((23 - z) / 156, 0, 1), 0.8); sung.material.uniforms.uK.value = 1.1 * (1 - du.uD.value) ** 2; S.V.wake(); }
  function site() { const hot = X.p.site === "hot", k = hot ? [0.22, 0.1, 0] : [1, 1, 1]; layers.forEach((l, i) => { l.u.uGain.value = hQ(S, 0.07, 0.06) * k[i]; l.mesh.visible = k[i] > 0; }); JCL.forEach((c, i) => marks[i].set(c[0] + (hot && i === 2 ? " — энд үгүй" : hot ? " — маш сийрэг" : ""))); }
  const meas = () => { const n = nrec * 13 + 1; return { T: JA.T(z) + 0.3 * nz(n), P: JA.P(z) * (1 + 0.005 * nz(n + 1)), v: vfall(z) * (1 + 0.01 * nz(n + 2)), w: wind(z) + 3 * nz(n + 3), c: Math.max(0, neph(z) + 0.01 * nz(n + 4)) }; };
  S.clock.text = () => "Шүхэр нээгдсэнээс: " + Math.floor(t / 60) + " мин " + String(Math.floor(t % 60)).padStart(2, "0") + " с";
  S.nav.distFmt = () => "";
  return {
    goal: "1995 онд «Галилей» хөлгийн зонд Бархасбадийн агаар мандал руу шүхрээр буусан. Тэр туршилтыг давтаж, <b>гүн рүү температур, даралт, салхи, үүлний нягт хэрхэн өөрчлөгдөхийг</b> хэмжээд, гурван үүлэн давхаргыг олж, температурын градиентыг (K/км) тодорхойлно.",
    kit: ["Уналтын зонд (×1000 томруулсан загвар), шүхэр", "Температур, даралтын мэдрэгч (ASI)", "Нефелометр — үүлний бөөмийн нягт", "Доплерийн салхи хэмжигч", "Секунд хэмжигч"],
    theory: "Гүн рүү хий шахагдаж халдаг: конвекцтэй давхаргад <b>хуурай адиабатын градиент Γ = g / c<sub>p</sub></b>. Бархасбадьд g = 24.8 м/с², c<sub>p</sub> ≈ 12 700 Ж/(кг·K) (H₂ + He) → Γ ≈ <b>1.95 K/км</b>.<br>Даралт: P = P₀·(T / T₀)<sup>c<sub>p</sub>/R</sup>, c<sub>p</sub>/R ≈ 3.27; 1 бар түвшинд T₀ = 166 K (−107 °C).<br>Үүл нь хий хөрж <b>конденсацлах</b> түвшинд үүснэ: NH₃ мөс (≈ 0.7 бар, −130 °C), NH₄SH (≈ 2.2 бар, −60 °C), ус (≈ 5–6 бар, 0 °C орчим).<br>Шүхэртэй уналтын тогтсон хурд: <b>v = √(2mg / (ρ·C<sub>d</sub>·A))</b> — гүнд хий нягтрах тусам зонд удааширна.",
    safety: "Зонд ба шүхрийг 1000 дахин томруулсан; үүлний давхаргын байрлал — тэнцвэрийн загварын утга. Бодит зонд санамсаргүйгээр <b>«халуун толбо»</b> (үүлгүй, хуурай цонх)-д унасан тул үүл бараг илрүүлээгүй — «Орох газар» сонголтоор хоёр тохиолдлыг харьцуулна. Стратосферийг изотерм гэж хялбарчилсан. 22 бар, ≈ 150 °C-д бодит зондын дохио тасарсан.",
    steps: ["«Орох газар»-ыг сонго: ердийн үүлтэй бүс эсвэл «Галилей»-ийн унасан халуун толбо.", "«Зондыг хаях» товчийг дар. Чирж эргүүлэн шүхэр, зонд, үүлэн давхаргуудыг ажигла.", "Уналтын үеэр 6-аас доошгүй өөр гүнд «Хэмжилтийг бүртгэх» товчийг дар.", "Үүлний нягт огцом өсөх гурван түвшний даралт, температурыг тэмдэглэ.", "Графикийн шулууны налалтаас температурын градиентыг (K/км) ол; g / c<sub>p</sub>-тэй харьцуул.", "Шүхрийн талбайг өөрчилж уналтын хурд, нийт хугацаа хэрхэн өөрчлөгдөхийг шалга."],
    params: [
      { k: "site", n: "Орох газар", opts: [["zone", "Ердийн үүлтэй бүс"], ["hot", "Халуун толбо («Галилей», 1995)"]], v: "zone" },
      { k: "area", n: "Шүхрийн талбай A", u: "м²", min: 2, max: 12, step: 0.1, v: 4.9 },
      { k: "rate", n: "Цагийн хурд", opts: [[120, "2 мин/с"], [30, "30 с/с"], [300, "5 мин/с"]], v: 120 },
    ],
    actions: [{ k: "go", n: "Зондыг хаях", icon: "play" }, { k: "rec", n: "Хэмжилтийг бүртгэх", pri: true, icon: "plus" }],
    chart: { x: "Өндөр z, км (1 бар = 0)", y: "Температур T, K", type: "line", fit: true, series: [{ n: "T(z)", c: "#e11d48" }] },
    cols: ["t, мин", "z, км", "P, бар", "T, K", "Уналт, м/с", "Салхи, м/с", "Үүлний нягт"],
    reset() { z = 23; t = 0; st = 0; lastZ = 99; nrec = 0; site(); place(); X.act?.("go", { n: "Зондыг хаях" }); S.view({ pos: [15, 9, 27], target: [0, 5.5, 0] }, 0); },
    onParam(k) { if (k === "site") site(); },
    onAction(k) {
      if (k === "go") { if (st === 2) { z = 23; t = 0; lastZ = 99; X.plotClear(); place(); } st = 1; X.step(1); return; }
      const m = meas(); nrec++; X.row([+(t / 60).toFixed(1), +z.toFixed(1), +m.P.toFixed(m.P < 2 ? 3 : 2), +m.T.toFixed(1), +m.v.toFixed(1), Math.round(m.w), +m.c.toFixed(2)]); X.step(2);
      if (m.c > 0.3) X.step(3);
      if (X.rows && X.rows.length >= 6) { X.step(4); X.result("<b>Гүн рүү 1 км тутамд ≈ 1.95 K халж байна</b> — энэ нь g / c<sub>p</sub> = 24.8 / 12 700 ≈ 1.95 K/км буюу хуурай адиабаттай таарна: агаар мандал конвекцээр холилддог. Даралт 0.4-өөс 22 бар хүртэл 55 дахин өсөхөд температур −160 °C-аас +150 °C хүрнэ. Үүл гурван давхарга үүсгэнэ (NH₃, NH₄SH, H₂O), харин халуун толбонд доошоо урсах хуурай агаар тэднийг арилгасан байдаг — «Галилей»-ийн зонд яг ийм газар унасан."); }
    },
    tick(dt) {
      sway += dt; pg.rotation.z = 0.05 * Math.sin(sway * 0.9); pg.rotation.x = 0.04 * Math.sin(sway * 0.63 + 1);
      if (st !== 1) return; let rem = dt * +X.p.rate;
      while (rem > 0 && st === 1) { const h = Math.min(rem, 5); rem -= h; z -= vfall(z) * 1e-3 * h; t += h; if (JA.P(z) >= 22) { st = 2; X.note("22 бар, " + Math.round(JA.T(z) - 273) + " °C: зондын дохио тасарлаа (бодит зонд 57.6 минут ажилласан)."); X.step(5); } }
      if (lastZ - z >= 2) { lastZ = z; X.plot(0, z, JA.T(z) + 0.3 * nz(Math.round(z) + 500)); }
      place();
    },
    read() { const P = JA.P(z), Tk = JA.T(z); return [["Өндөр (1 бар = 0)", z.toFixed(1), "км"], ["Даралт", P.toFixed(P < 2 ? 3 : 2), "бар"], ["Температур", Tk.toFixed(1) + " K (" + (Tk - 273.15).toFixed(0) + " °C)"], ["Уналтын хурд", vfall(z).toFixed(1), "м/с"], ["Салхи", Math.round(wind(z)), "м/с"], ["Үүлний нягт", neph(z).toFixed(2)]]; },
    busy: () => st === 1,
    snap: () => ({ z, t, st }), load(s) { if (Number.isFinite(s.z) && Number.isFinite(s.t)) { z = clamp(s.z, -140, 23); t = Math.max(0, s.t); st = s.st === 1 || s.st === 2 ? s.st : 0; place(); } },
  };
} };

/* ======================= m03 — Галилейн дагуулууд: резонанс ба түрлэгийн халалт =======================
   Тойрог замын өгөгдөл — SGSpace.B (JPL). Лапласын резонанс: n₁ − 3n₂ + 2n₃ = 0, λ₁ − 3λ₂ + 2λ₃ = 180°.
   Түрлэгийн халалт (синхрон эргэлттэй дагуул): P = (21/2)·(k₂/Q)·n⁵R⁵e²/G. Ио: k₂/Q = 0.015 (Lainey et al. 2009, Nature 459, 957) → ≈ 9×10¹³ Вт, ≈ 2.2 Вт/м².
   Европа, Ганимед, Каллистогийн k₂/Q = 0.0005 — загварын таамаг утга (хэмжигдээгүй). */
const GM4 = ["io", "europa", "ganymede", "callisto"], K2Q = { io: 0.015, europa: 0.0005, ganymede: 0.0005, callisto: 0.0005 }, L0G = { io: Math.PI, europa: 0, ganymede: 0, callisto: 1.3 };
const tideFlux = (k, e) => { const d = B[k], n = TAU / (d.per * 86400), R = d.r * 1e3; return (10.5 * K2Q[k] * Math.pow(n, 5) * Math.pow(R, 5) * e * e) / C.G / (4 * Math.PI * R * R); };
MODES.m03 = { title: "Галилейн дагуулууд", scene: { unit: 1e6, clock: { rate: 0, show: true }, sky: { mw: 0.55 }, sun: { pos: [-700000, 90000, 340000], r: 695.7 }, ambient: 0.02 }, make(S, X) {
  const T = S.T, jup = S.planet("jupiter", { r: 69.911, pole: [0, 1, 0] }), moon = {}, orb = {}, st = {};
  for (const k of GM4) { moon[k] = S.planet(k, { r: B[k].r / 1e3, parent: jup, pole: [0, 1, 0] }); orb[k] = S.line(new Array(181).fill([0, 0, 0]), { color: k === "io" ? "#ffd166" : "#7f9cc4", opacity: 0.5 }); orb[k].frustumCulled = false; st[k] = { r: 0, lon: 0 }; }
  const NPL = 16, plume = S.puffs({ n: NPL, seed: 91, parent: moon.io.g, gain: hQ(S, 0.5, 0.09), fade: [0.05, 0.5], at: (i, rnd) => { const a = rnd() * TAU, c = rnd() * 1.6 - 0.8, s = Math.sqrt(1 - c * c), h = 1.04 + (i % 4) * 0.07; return { p: [s * Math.cos(a) * h, c * h, s * Math.sin(a) * h], s: 0.22 - (i % 4) * 0.03, c: i % 3 ? "#ffd9a0" : "#a8c8ff", a: 0.8 }; } });
  const conj = S.line([[0, 0, 0], [1, 0, 0]], { color: "#ffffff", opacity: 0.9 }); conj.frustumCulled = false; conj.visible = false;
  const link = S.line([[0, 0, 0], [1, 0, 0]], { color: "#ff9d5c", opacity: 0.7 }); link.frustumCulled = false;
  let t = 0, meas = null, nconj = 0, wasConj = false, conjLon = 0, nrow = 0;
  const eOf = (k) => (k === "io" ? +X.p.e : B[k].e), aOf = (k) => B[k].a / 1e3;
  function posAt(k, tt, out) { const e = eOf(k), a = aOf(k), M = L0G[k] + (TAU * tt) / B[k].per, E = SP.keplerE(((M % TAU) + TAU) % TAU, e), x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E); out.r = Math.hypot(x, y); out.lon = Math.atan2(y, x); out.x = x; out.z = -y; return out; }
  function drawOrbit(k) { const p = [], e = eOf(k), a = aOf(k); for (let i = 0; i <= 180; i++) { const E = (i / 180) * TAU; p.push([a * (Math.cos(E) - e), 0, -a * Math.sqrt(1 - e * e) * Math.sin(E)]); } setLine(orb[k], p); }
  function scale() { const x = X.p.big ? 8 : 1; for (const k of GM4) moon[k].setR((B[k].r / 1e3) * x); plume.u.uScale.value = moon.io.r; plume.mesh.scale.setScalar(moon.io.r); }
  function heat() { const f = tideFlux("io", +X.p.e) / 2.2; plume.u.uGain.value = hQ(S, 0.5, 0.09) * clamp(f, 0, 4); plume.mesh.visible = f > 0.02; }
  function place() {
    for (const k of GM4) { const s = posAt(k, t, st[k]); moon[k].pos.set(s.x, 0, s.z); moon[k].spin(s.lon + Math.PI / 2); }
    jup.spin((TAU * t) / (B.jupiter.rot / 24));
    const m = moon[X.p.sel] || moon.io; setLine(link, [[0, 0, 0], [m.pos.x, 0, m.pos.z]]);
    let d = st.io.lon - st.europa.lon; d = Math.atan2(Math.sin(d), Math.cos(d)); const c = Math.abs(d) < 0.06;
    if (c && !wasConj) { nconj++; conjLon = st.io.lon; const u = aOf("europa") * 1.12; setLine(conj, [[0, 0, 0], [u * Math.cos(conjLon), 0, -u * Math.sin(conjLon)]]); } wasConj = c; conj.visible = c;
  }
  const top = () => S.frame({ center: [0, 0, 0], w: 2500, h: 2300, dir: [0, 1, 0.02] }, 1.2);
  S.clock.text = () => "Хугацаа: " + t.toFixed(2) + " хоног";
  S.nav.distFmt = (d) => (X.p.big ? "" : fmt.dist(d * 1e6, 3));
  return {
    goal: "Ио, Европа, Ганимед гурвын тойрох үе <b>1 : 2 : 4</b> харьцаатай (Лапласын резонанс). Энэ резонанс Иогийн тойрог замыг бага зэрэг зууван байлгаж, Бархасбадийн <b>түрлэгийн хүч</b> дотор нь халаадаг. Дагуул бүрийн үе, хазгай төвийг хэмжиж, түрлэгийн дулаан e²-аас хэрхэн хамаарахыг олно.",
    kit: ["Бархасбадь ба 4 дагуул — NASA-гийн бодит гадаргын зураг", "Зай хэмжигч (перицентр, апоцентр)", "Секунд хэмжигч", "Түрлэгийн дулааны тооцоолуур"],
    theory: "<b>Резонанс:</b> T<sub>Европа</sub> ≈ 2·T<sub>Ио</sub>, T<sub>Ганимед</sub> ≈ 4·T<sub>Ио</sub>. Ио ба Европа үргэлж тойрог замын <b>нэг л цэгт</b> зэрэгцдэг тул Европагийн таталт давтагдан хуримтлагдаж, Иогийн хазгай төвийг e ≈ 0.0041 дээр «албадан» барина.<br><b>Хазгай төв:</b> e = (r<sub>a</sub> − r<sub>p</sub>) / (r<sub>a</sub> + r<sub>p</sub>).<br><b>Түрлэгийн халалт:</b> зууван замд дагуул ойртох, холдох бүрд түрлэгийн товгор нь сунаж агшин, үрэлтээр дулаан ялгарна: <b>P = (21/2)·(k₂/Q)·n⁵R⁵e² / G</b>, n = 2π/T. Иод P ≈ 9×10¹³ Вт, гадаргын нэгж талбайд ≈ 2.2 Вт/м² — Дэлхийн дотоод дулааны урсгалаас (0.09 Вт/м²) 25 дахин их. Иймээс Ио бол Нарны аймгийн хамгийн идэвхтэй галт уултай биет.<br>e = 0 бол халалт зогсоно.",
    safety: "Дагуулуудыг анхдагчаар 8 дахин томруулж үзүүлсэн (зай бодит). Бүх тойрог замыг нэг хавтгайд, перицентрүүдийг нэг чиглэлд гэж хялбарчилсан. Европа, Ганимед, Каллистогийн k₂/Q нь хэмжигдээгүй — <b>таамаг утга</b>; тэдний дулааны урсгал зөвхөн эрэмбийн үнэлгээ. Иогийн галт уулын цацралыг тодруулж зурсан.",
    steps: ["Системийг дээрээс ажигла: Ио 4 эргэхэд Европа 2, Ганимед 1 эргэнэ. Цагаан шугам — Ио, Европагийн зэрэгцэл.", "Дагуул сонгоод «Нэг тойргийг хэмжих» товчийг дар: үе, перицентр, апоцентр, e бүртгэгдэнэ.", "Дөрвөн дагуулыг бүгдийг хэмжиж T / T(Ио) харьцааг харьцуул.", "Иог сонгож «Иогийн хазгай төв»-ийг 0, 0.002, 0.008, 0.016 болгон тус бүрд хэмж.", "Графикаас дулааны урсгал e-ээс хэрхэн хамаарахыг (парабол) тодорхойл.", "«Дагуул руу очих» товчоор Иогийн галт уулын цацрал e-ээс хамаарч хэрхэн өөрчлөгдөхийг ойроос хар."],
    params: [
      { k: "sel", n: "Дагуул", opts: GM4.map((k) => [k, B[k].n]), v: "io" },
      { k: "e", n: "Иогийн хазгай төв e", min: 0, max: 0.02, step: 0.0005, v: 0.0041 },
      { k: "rate", n: "Цагийн хурд", opts: RATE([0.25, 1 / 12, 1, 4, 0], (v) => (v < 1 ? Math.round(v * 24) + " цаг/с" : v + " хоног/с")), v: 0.25 },
      { k: "big", n: "Дагуулыг ×8 томруулах", bool: true, v: true },
    ],
    actions: [{ k: "meas", n: "Нэг тойргийг хэмжих", pri: true, icon: "timer" }, { k: "goto", n: "Дагуул руу очих", icon: "eye" }, { k: "top", n: "Системийг дээрээс харах", icon: "eye" }],
    chart: { x: "Хазгай төв e × 1000", y: "Түрлэгийн дулааны урсгал, Вт/м²", type: "scatter", series: [{ n: "Ио", c: "#e11d48" }, { n: "Бусад дагуул", c: "#2563eb" }] },
    cols: ["Дагуул", "T, хоног", "T / T(Ио)", "Перицентр, км", "Апоцентр, км", "e", "Дулаан, Вт/м²"],
    reset() { t = 0; meas = null; nconj = 0; wasConj = false; nrow = 0; for (const k of GM4) drawOrbit(k); scale(); heat(); place(); S.frame({ center: [0, 0, 0], w: 1750, h: 1150, dir: [0.1, 0.8, 1] }, 0); },
    onParam(k) { if (k === "e") { drawOrbit("io"); heat(); if (meas && meas.k === "io") meas = null; } else if (k === "big") scale(); else if (k === "sel") meas = null; place(); },
    onAction(k) {
      if (k === "top") { top(); X.step(0); return; }
      if (k === "goto") { S.goto(moon[X.p.sel] || moon.io, { dist: 5 }); X.step(5); return; }
      if (!+X.p.rate) X.setParam("rate", 0.25);
      const s = st[X.p.sel]; meas = { k: X.p.sel, t0: t, rmin: s.r, rmax: s.r }; X.note(B[X.p.sel].n + ": нэг бүтэн тойргийг хэмжиж байна…"); X.step(1);
    },
    tick(dt) {
      let rem = dt * (+X.p.rate || 0); if (rem <= 0) return;
      while (rem > 0) { const h = Math.min(rem, 0.01); rem -= h; t += h;
        if (meas) { const s = posAt(meas.k, t, st[meas.k]); meas.rmin = Math.min(meas.rmin, s.r); meas.rmax = Math.max(meas.rmax, s.r);
          if (t - meas.t0 >= B[meas.k].per) { const k = meas.k, n = ++nrow, rp = meas.rmin * 1e3 + 0.4 * nz(n * 3), ra = meas.rmax * 1e3 + 0.4 * nz(n * 3 + 1), e = Math.max(0, (ra - rp) / (ra + rp)), Tm = B[k].per * (1 + 0.0005 * nz(n * 3 + 2)), fl = tideFlux(k, e);
            X.row([B[k].n, +Tm.toFixed(4), +(Tm / B.io.per).toFixed(3), Math.round(rp), Math.round(ra), +e.toFixed(4), fl >= 0.01 ? +fl.toFixed(3) : fl.toExponential(1)]); X.plot(k === "io" ? 0 : 1, e * 1000, fl); meas = null; X.step(k === "io" ? 3 : 2);
            if (X.rows && X.rows.length >= 4) { X.step(4); X.result("<b>Үеүүд 1 : 2 : 4 (Каллисто ≈ 9.4) харьцаатай</b> — Ио, Европа, Ганимед резонанст «түгжигдсэн», Каллисто биш. Иогийн дулааны урсгал e²-тай пропорционал өснө: e = 0.0041 үед ≈ 2.2 Вт/м² (нийт ≈ 9×10¹³ Вт), e = 0 бол тэг. Резонансгүй байсан бол түрлэгийн үрэлт Иогийн замыг хэдхэн сая жилд дугуйруулж, галт уулс нь унтрах байв. Европад ч мөн адил бага хэмжээний халалт мөсөн дор шингэн далайг хадгалдаг."); } } }
      }
      place();
    },
    read() { const k = X.p.sel, s = st[k]; let la = (st.io.lon - 3 * st.europa.lon + 2 * st.ganymede.lon) * R2D; const e = eOf(k), ML = (L0G.io + (TAU * t) / B.io.per - 3 * (L0G.europa + (TAU * t) / B.europa.per) + 2 * (L0G.ganymede + (TAU * t) / B.ganymede.per)) * R2D; la = ((ML % 360) + 360) % 360;
      return [[B[k].n + " — Бархасбадь хүртэл", fmt.num(s.r * 1e3, 7), "км"], ["Хазгай төв e", e.toFixed(4)], ["Түрлэгийн дулаан", (() => { const f = tideFlux(k, e); return f >= 0.01 ? f.toFixed(2) : f.toExponential(1); })(), "Вт/м²"], ["Ио–Европын зэрэгцэл", nconj + (nconj ? " (уртраг " + Math.round(((conjLon * R2D) % 360 + 360) % 360) + "°)" : "")], ["Лапласын өнцөг λ₁−3λ₂+2λ₃", la.toFixed(1), "°"], ["Хэмжилт", meas ? Math.round(((t - meas.t0) / B[meas.k].per) * 100) + " %" : "—"]]; },
    busy: () => !!meas,
    snap: () => ({ t }), load(s) { if (Number.isFinite(s.t)) { t = s.t; place(); } },
  };
} };

/* ======================= m04 — Санчир: бөгжний бүтэц (одны далдлалт) =======================
   Бөгжний хил, завсрууд (км, төвөөс): Colwell et al. 2009, «The Structure of Saturn's Rings» (Saturn from Cassini-Huygens, ch. 13):
   D 66 900–74 510 · C 74 658–92 000 · B 92 000–117 580 · Кассинийн завсар –122 170 · A –136 775 · Энке 133 589 · Килер 136 505 · F 140 180.
   Оптик зузааны түвшин (C ≈ 0.05–0.35, B ≈ 1–5, Кассинийн завсар ≈ 0.05–0.15, A ≈ 0.4–1) — мөн тэндээс; нарийн бүтэц нь загварын шуугиан.
   GM(Санчир) = 3.7931×10⁷ км³/с² (JPL). Рошийн хязгаар (шингэн бие): d = 2.456·R·(ρ_гариг / ρ_бөөм)^⅓. */
const RS_KM = 60268, GM_SAT = 3.7931e7;
function tauRing(r) {
  const n1 = vn(r / 41), n2 = vn(r / 430 + 7), n3 = vn(r / 1700 + 3);
  if (r < 66900) return 0;
  if (r < 74510) return 0.0006 + 0.0008 * n2;
  if (r < 74658) return 0.0004;
  if (r < 92000) { if (Math.abs(r - 77870) < 75 || Math.abs(r - 87491) < 135) return 0.002; let q = 0.05 + 0.06 * n2; if (r > 84750 && r < 90600 && n3 > 0.5) q = 0.32 + 0.1 * n1; if (r > 90600) q = lerp(q, 0.22, (r - 90600) / 1400); return q; }
  if (r < 117580) { const b = r < 99000 ? 0.9 + 0.5 * n2 : r < 104500 ? 1.3 + 1.7 * n2 : r < 110000 ? 3.0 + 1.6 * n2 : 1.8 + 1.4 * n2; return b * (0.85 + 0.3 * n1); }
  if (r < 118080) return r < 117680 ? 0.3 : 0.002;
  if (r < 122170) return r > 120900 ? lerp(0.1, 0.3, (r - 120900) / 1270) : 0.05 + 0.08 * n2;
  if (r < 136775) { if (Math.abs(r - 133589) < 162 || Math.abs(r - 136505) < 20) return 0.0005; const b = r < 124500 ? lerp(1.1, 0.65, (r - 122170) / 2330) : 0.45 + 0.2 * n3 + (r > 134000 ? 0.15 : 0); return b * (0.88 + 0.24 * n1); }
  if (r < 139380) return 0.0003;
  return 0.35 * Math.exp(-(((r - 140180) / 70) ** 2));
}
const ringName = (r) => (Math.abs(r - 133589) < 165 ? "Энкегийн завсар" : Math.abs(r - 87491) < 140 ? "Максвеллийн завсар" : r >= 117680 && r < 118080 ? "Гюйгенсийн завсар" : Math.abs(r - 140180) < 160 ? "F бөгж" :
  r < 66900 ? "Бөгжгүй" : r < 74510 ? "D бөгж" : r < 74658 ? "D–C зааг" : r < 92000 ? "C бөгж" : r < 117580 ? "B бөгж" : r < 122170 ? "Кассинийн завсар" : r < 136775 ? "A бөгж" : r < 139380 ? "Рошийн завсар" : "Бөгжний гадна");
const keplerH = (rkm) => (TAU * Math.sqrt((rkm * rkm * rkm) / GM_SAT)) / 3600;   // цаг
MODES.m04 = { title: "Бөгжний бүтэц", scene: { unit: 1e6, clock: { rate: 0, show: true }, sky: { mw: 0.5 }, sun: { pos: [-715000, 543000, 1115000], r: 695.7 }, ambient: 0.02 }, make(S, X) {
  const T = S.T, RS = RS_KM / 1e3, sat = S.planet("saturn", { r: RS, pole: [0, 1, 0] }), PH0 = 120 * D2R, N0 = 4000, BK = S.q === "hi" ? 0.8 : 1.1;
  const MO = [["mimas", "Мимас", 185539, 198.2, 0.4], ["pan", "Пан (Энкегийн завсарт)", 133584, 14, 2.1], ["prom", "Прометей (F-ийн дотор хоньчин)", 139380, 43, 4.0], ["pand", "Пандора (F-ийн гадна хоньчин)", 141720, 40, 5.3]];
  const moons = MO.map((m) => (m[0] === "mimas" ? S.planet("mimas", { r: 0.1982, parent: sat }) : S.body({ k: m[0], n: m[1], r: m[3] / 1e3, proc: "ice", color: "#cfcfd2", parent: sat })));
  const Pr = new T.Vector3(), Pc = new T.Vector3(), Ps = new T.Vector3(), dh = new T.Vector3(), mkS = new T.Vector3(), mkR = new T.Vector3();
  const bIn = softBeam(S, { color: "#bfe0ff", r: 0.5, k: BK, a0: 0, a1: 1 }), bOut = softBeam(S, { color: "#bfe0ff", r: 0.5, k: BK, a0: 1, a1: 0.75 }), mkC = new T.Vector3();   // одны гэрэл: алсаас (бүдгэрч) орж ирээд бөгжийг нэвтлэн хөлөгт хүрнэ
  const hit = S.glow([0, 0, 0], { size: 3.2, color: "#dff0ff", k: 0.8, fall: 2.4 });
  const cg = craft(S, false); cg.scale.setScalar(3.3); cg.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(0.35, 0.2, 0.92).normalize()); S.root.add(cg);
  S.target({ k: "cas", n: "«Кассини» (×10⁶ томруулсан)", pos: Pc, r: 9 });
  const roche = S.circle(1, { color: "#ff6b6b", opacity: 0.85, n: 200 }); S.circle(116.883, { color: "#7dd3fc", opacity: 0.55, n: 200 });
  const mRoche = S.mark(() => mkR, "Рошийн хязгаар", { color: "#ff8f8f" }); S.mark(new T.Vector3(116.883 * Math.cos(0.55), 0, 116.883 * Math.sin(0.55)), "Мимастай 2 : 1 резонанс", { color: "#9bdcff" });
  const lab = [["D", 70.7, 180], ["C", 83.3, 180], ["B", 104.8, 180], ["A", 129.5, 180], ["F", 140.2, 168], ["Кассинийн завсар", 119.9, 208], ["Энкегийн завсар", 133.6, 150]].map((q) => S.mark(new T.Vector3(q[1] * Math.cos(q[2] * D2R), 0.5, q[1] * Math.sin(q[2] * D2R)), q[0], { color: "#ffe9b8" }));
  S.mark(() => mkS, "Одны гэрэл", { color: "#cfe6ff" }); S.mark(() => mkC, "«Кассини»", { color: "#ffe9b8" });
  let t = 0, scan = null, nrec = 0;
  const detect = (r, seed) => { const mu = Math.sin(+X.p.B * D2R), I = Math.exp(-tauRing(r) / mu), cnt = Math.max(0, Math.round(N0 * I + Math.sqrt(N0 * I + 9) * nz(seed) + 3)); return { mu, I, ratio: cnt / N0, cnt }; };
  const rocheKm = () => 2.456 * RS_KM * Math.cbrt(B.saturn.rho / +X.p.rho);
  function geom() {
    const r = +X.p.r / 1e3, Bq = +X.p.B * D2R; Pr.set(r * Math.cos(PH0), 0, r * Math.sin(PH0)); dh.set(-0.7 * Math.cos(Bq), Math.sin(Bq), -0.714 * Math.cos(Bq));   // dh — бөгжний цэгээс од руу (хавтгайгаас B өндөрт, зүүн-ар тийш); хөлөг эсрэг талд, хавтгайн доор
    Pc.copy(Pr).addScaledVector(dh, -(40 + Math.max(0, 110 - r) * 0.5)); Ps.copy(Pr).addScaledVector(dh, 150); cg.position.copy(Pc); bIn.set(Ps, Pr); bOut.set(Pr, Pc); mkC.copy(Pc); mkC.y -= 11;
    const I = Math.exp(-tauRing(+X.p.r) / Math.sin(Bq)); bOut.u.uK.value = BK * (0.06 + 0.94 * I); hit.position.copy(Pr); hit.material.uniforms.uK.value = 0.3 + 0.9 * (1 - I); mkS.copy(Pr).addScaledVector(dh, 104);
    const d = rocheKm() / 1e3; roche.scale.setScalar(d); mkR.set(d * Math.cos(-0.62), 0, d * Math.sin(-0.62)); mRoche.set("Рошийн хязгаар (ρ = " + (+X.p.rho).toFixed(1) + " г/см³)"); S.V.wake();
  }
  function place() { MO.forEach((m, i) => { const a = m[4] + Math.sqrt(GM_SAT / m[2] ** 3) * 3600 * t, rr = m[2] / 1e3; moons[i].pos.set(rr * Math.cos(a), 0, -rr * Math.sin(a)); }); sat.spin((TAU * t) / B.saturn.rot); }
  const home = (sec) => S.frame({ center: [0, -8, 8], w: 372, h: 206, dir: [0.15, 0.5, 1] }, sec);
  S.clock.text = () => "Хугацаа: " + t.toFixed(1) + " ц";
  S.nav.distFmt = (d, b) => (b && b.k === "cas" ? "" : fmt.dist(d * 1e6, 3));
  return {
    goal: "Санчирын бөгж цул биш — тэрбум тэрбум мөсөн бөөмөөс тогтсон, завсар зайтай олон бөгж. «Кассини»-гийн аргаар <b>бөгжний цаагуур өнгөрөх одны гэрлийг</b> хэмжиж, бөгж бүрийн <b>оптик зузаан τ</b>-г тодорхойлон, D, C, B, A, F бөгж ба Кассинийн завсрыг олно. Рошийн хязгаар бөгжийг яагаад тэнд байлгадгийг шалгана.",
    kit: ["«Кассини» хөлгийн фотометр (UVIS) — загвар", "Алсын од (гэрлийн эх үүсвэр)", "Бөгжний радиусын дагуух сканнер", "Рошийн хязгаарын тооцоолуур", "Хоньчин дагуулууд: Пан, Прометей, Пандора; Мимас"],
    theory: "<b>Далдлалт:</b> бөгжний цаадах одны гэрэл I = I₀·e<sup>−τ/μ</sup> хуулиар сулрана; μ = sin B — харааны шугам бөгжний хавтгайтай үүсгэх өнцгийн синус. Эндээс <b>τ = −μ·ln(I / I₀)</b>.<br>τ ≪ 1 — бараг тунгалаг (C бөгж, Кассинийн завсар), τ > 1 — бараг тунгалаг бус (B бөгж).<br><b>Рошийн хязгаар:</b> d = 2.456·R·(ρ<sub>гариг</sub>/ρ<sub>бөөм</sub>)<sup>1/3</sup>. Үүнээс дотогш гаригийн түрлэгийн хүч бөөмсийн харилцан таталцлаас давж, тэд нэгдэж дагуул болж чадахгүй — бөгж хэвээр үлдэнэ.<br><b>Резонанс:</b> бөгжний бөөмийн үе T = 2π√(r³/GM). T = ½·T<sub>Мимас</sub> байх зайд (≈ 116 900 км) Мимасын давтагдах таталт бөөмсийг түлхэн B бөгжний гадна ирмэг, Кассинийн завсрыг бий болгодог. Энкегийн завсрыг дотор нь тойрох Пан дагуул цэвэрлэдэг.",
    safety: "Хөлгийг сая дахин томруулсан; бөгжний зузаан (бодитоор ≈ 10 м) ба бөөмс харагдахгүй. Оптик зузааны нарийн бүтэц нь бодит түвшинд тааруулсан <b>загварын шуугиан</b> — тодорхой нягтын долгион бүрийг дүрслээгүй. F бөгжийг бага зэрэг өргөсгөсөн. Фотон тоологчийн шуугиантай тул τ > 3 үед зөвхөн доод хязгаар гарна.",
    steps: ["«Бөгжийг сканнердах» товчоор одыг бөгжний цаагуур бүтнээр нь өнгөрүүл — график дээр I / I₀ профайл зурагдана.", "Сканнерын радиусыг гараар тааруулж C, B, A бөгж, Кассинийн завсар, Энкегийн завсар тус бүрд «Хэмжилтийг бүртгэх».", "Одны өндөр B-г өөрчлөхөд I / I₀ өөрчлөгдөх боловч τ хэвээр байгааг шалга.", "Бөөмийн нягтыг 0.9 (мөс) ба 3 (чулуу) болгож Рошийн хязгаарыг харьцуул: A бөгжний гадна ирмэг хаана байна?", "Кассинийн завсрын дотор ирмэгт T / T(Мимас) харьцааг ол."],
    params: [
      { k: "r", n: "Сканнерын радиус r", u: "км", min: 66000, max: 142000, step: 50, v: 120000 },
      { k: "B", n: "Одны өндөр бөгжний хавтгайгаас B", u: "°", min: 10, max: 80, step: 5, v: 30 },
      { k: "rho", n: "Бөөмийн нягт ρ", u: "г/см³", min: 0.3, max: 3, step: 0.1, v: 0.9 },
      { k: "rate", n: "Цагийн хурд", opts: RATE([1, 0.25, 4, 0], (v) => (v < 1 ? v * 60 + " мин/с" : v + " цаг/с")), v: 1 },
      { k: "lab", n: "Бөгжний нэрс", bool: true, v: true },
    ],
    actions: [{ k: "scan", n: "Бөгжийг сканнердах", icon: "play" }, { k: "rec", n: "Хэмжилтийг бүртгэх", pri: true, icon: "plus" }, { k: "home", n: "Бүхэлд нь харах", icon: "eye" }],
    chart: { x: "Төвөөс зай r, мянган км", y: "Одны гэрэл I / I₀", type: "scatter", series: [{ n: "Скан", c: "#2563eb" }, { n: "Бүртгэсэн", c: "#e11d48" }] },
    cols: ["r, км", "Бүс", "I / I₀", "τ (эгц)", "Тойрох үе, ц", "T / T(Мимас)"],
    reset() { t = 0; scan = null; nrec = 0; geom(); place(); lab.forEach((m) => m.show(!!X.p.lab)); home(0); },
    onParam(k, v) { if (k === "lab") lab.forEach((m) => m.show(!!v)); else if (k !== "rate") { geom(); if (k === "rho") X.step(3); if (k === "B") X.step(2); } },
    onAction(k) {
      if (k === "home") { home(1.2); return; }
      if (k === "scan") { scan = { r: 66000, next: 66000 }; X.plotSet(0, []); return; }
      const r = +X.p.r, d = detect(r, ++nrec * 17), lim = d.ratio < 0.004, tau = -d.mu * Math.log(Math.max(d.ratio, 0.004)), Th = keplerH(r);
      X.row([r, ringName(r), +d.ratio.toFixed(3), (lim ? "> " : "") + tau.toFixed(tau < 0.1 ? 3 : 2), +Th.toFixed(2), +(Th / (B.mimas.per * 24)).toFixed(3)]); X.plot(1, r / 1e3, d.ratio); X.step(1);
      if (X.rows && X.rows.length >= 5) { X.step(4); X.result("<b>Бөгж бүр өөр нягттай.</b> C бөгж ба Кассинийн завсар бараг тунгалаг (τ ≈ 0.05–0.15), B бөгж хамгийн нягт (τ > 1 — одны гэрэл бараг нэвтрэхгүй), A бөгж дунд зэрэг (τ ≈ 0.5). B бөгжний гадна ирмэг (117 580 км)-т бөөмийн үе Мимасын үеийн яг тал орчим — 2 : 1 резонанс Кассинийн завсрыг нээсэн. Мөсөн бөөмийн (ρ ≈ 0.9 г/см³) Рошийн хязгаар ≈ " + fmt.num(Math.round(2.456 * RS_KM * Math.cbrt(B.saturn.rho / 0.9) / 100) * 100, 6) + " км нь A бөгжний гадна ирмэг (136 775 км)-тэй бараг давхцана: үүнээс дотогш бөөмс дагуул болж нэгдэж чадахгүй."); }
    },
    tick(dt) {
      t += dt * (+X.p.rate || 0); place();
      if (scan) { scan.r += (76000 / 9) * dt; while (scan.next <= Math.min(scan.r, 142000)) { X.plot(0, scan.next / 1e3, detect(scan.next, scan.next).ratio); scan.next += 250; }
        const rv = Math.min(142000, Math.round(scan.r / 50) * 50); if (rv !== +X.p.r) { X.setParam("r", rv); geom(); } if (scan.r >= 142000) { scan = null; X.step(0); } }
    },
    read() { const r = +X.p.r, d = detect(r, Math.floor(S.t * 2) + 1), Th = keplerH(r), dR = rocheKm(); return [["Бүс", ringName(r)], ["Фотон тоолуур", d.cnt + " / " + N0], ["I / I₀", d.ratio.toFixed(3)], ["τ = −sin B · ln(I/I₀)", d.ratio < 0.004 ? "> " + (-d.mu * Math.log(0.004)).toFixed(1) : (-d.mu * Math.log(d.ratio)).toFixed(3)], ["Бөөмийн тойрох үе", Th.toFixed(2), "ц"], ["Рошийн хязгаар", fmt.num(Math.round(dR / 100) * 100, 6) + " км" + (r < dR ? " (дотор)" : " (гадна)")]]; },
    busy: () => !!scan,
    snap: () => ({ t }), load(s) { if (Number.isFinite(s.t)) { t = s.t; place(); } },
  };
} };

/* ======================= m05 — Санчирын дагуул Энцелад: гейзер ба зугтах хурд =======================
   «Кассини» (2005–2017): өмнөд туйлын 4 «барын судал» (≈ 130 км урт, ≈ 35 км зайтай)-аас усны уур, мөсөн бөөм цацардаг (Porco et al. 2006).
   Уурын зарцуулалт ≈ 200 кг/с (Hansen et al. 2006, 2011); цацралт апоцентрт перицентрээс ≈ 3 дахин хүчтэй (Hedman et al. 2013).
   GM = 7.21 км³/с² (m = 1.08×10²⁰ кг), R = 252.1 км → g = 0.113 м/с², v_зугтах = 239 м/с. Хиллийн радиус r_H = a·(m/3M)^⅓ ≈ 948 км.
   Бөөмсийн хурдны тархалт (Рэлей) — загвар; мөсөн бөөмийн дийлэнх нь буцаж унадаг гэсэн «Кассини»-гийн дүгнэлттэй чанарын хувьд таарна. */
const EN = { R: 252.1, GM: 7.208, VE: 239.1, RH: 948 };
MODES.m05 = { title: "Дагуулууд", scene: { unit: 1e3, clock: { rate: 0, show: true }, sky: { mw: 0.5 }, sun: { pos: [8.6e8, 2.1e8, 1.12e9], r: 695700 }, ambient: 0.02, nearMax: 5 }, make(S, X) {
  const T = S.T, SATP = [-180000, 0, -155600], enc = S.planet("enceladus", { r: EN.R, pole: [0, 1, 0] }), sat = S.planet("saturn", { r: RS_KM, pos: SATP, pole: [0, 1, 0] });
  [["mimas", 2.2], ["tethys", 0.5], ["dione", 4.4], ["rhea", 3.3], ["titan", 5.6]].forEach(([k, a]) => S.planet(k, { parent: sat, pos: [SATP[0] + B[k].a * Math.cos(a), 0, SATP[2] + B[k].a * Math.sin(a)] }));
  const gs = new T.Group(); gs.position.set(SATP[0], 0, SATP[2]); S.root.add(gs);
  S.belt({ n: S.lo ? 1500 : 5000, rIn: 180000, rOut: 330000, thick: 0.012, color: "#8fbcff", size: 700, parent: gs, gain: 0.45, v: 0 });   // E бөгж — Энцеладын гейзерээс тэжээгддэг
  const sl = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = ((i - 1.5) * 35) / EN.R, z = (j ? 65 : -65) / EN.R; sl.push([x * 1.004, -Math.sqrt(1 - x * x - z * z) * 1.004, z * 1.004]); }
  S.line(sl, { color: "#63d2ff", opacity: 0.9, segments: true, parent: enc.mesh });
  const N = S.lo ? 500 : 1400, P = dots(S, N + 1, { size: 3, gain: hQ(S, 0.95, 0.5), parent: enc.g, order: 7 }), px = new Float32Array((N + 1) * 6), life = new Float32Array(N + 1), rnd = SP.rng(505);
  const haze = S.puffs({ n: S.lo ? 24 : 60, seed: 77, parent: enc.g, gain: hQ(S, 0.16, 0.03), fade: [0.1, 0.6], at: (i, r) => { const h = 15 + r() * 200; return { p: [(r() - 0.5) * (90 + h * 0.5), -EN.R - h, (r() - 0.5) * (120 + h * 0.5)], s: 30 + h * 0.35, c: "#cfe6ff", a: 0.5 * (1 - h / 260) }; } });
  let t = 0, nFell = 0, nEsc = 0, test = null, nrow = 0, act = N;
  function spawn(i) {
    const s = Math.floor(rnd() * 4), x = (s - 1.5) * 35 + SP.gauss(rnd) * 2, z = (rnd() - 0.5) * 130, y = -Math.sqrt(EN.R * EN.R - x * x - z * z), o = i * 6;
    const v = (+X.p.v0 * 1.128 * Math.sqrt(-Math.log(1 - rnd() * 0.9999))) / 1e3; const dx = x / EN.R + SP.gauss(rnd) * 0.22, dy = y / EN.R, dz = z / EN.R + SP.gauss(rnd) * 0.22, dl = Math.hypot(dx, dy, dz);
    px[o] = x; px[o + 1] = y; px[o + 2] = z; px[o + 3] = (dx / dl) * v; px[o + 4] = (dy / dl) * v; px[o + 5] = (dz / dl) * v; life[i] = 1; const b = 0.45 + rnd() * 0.55; P.col[i * 3] = 0.75 * b; P.col[i * 3 + 1] = 0.88 * b; P.col[i * 3 + 2] = b;
  }
  function restart() { nFell = nEsc = 0; act = X.p.ph === "apo" ? N : Math.round(N / 3); for (let i = 0; i < N; i++) { life[i] = i < act ? -rnd() * 2500 : -1e12; P.sz[i] = 0; } haze.u.uGain.value = hQ(S, 0.16, 0.03) * (X.p.ph === "apo" ? 1 : 0.4) * clamp(+X.p.v0 / 120, 0.4, 1.6); }
  function step(i, h) { const o = i * 6, x = px[o], y = px[o + 1], z = px[o + 2], r2 = x * x + y * y + z * z, r = Math.sqrt(r2), a = (-EN.GM / (r2 * r)) * h; px[o + 3] += x * a; px[o + 4] += y * a; px[o + 5] += z * a; px[o] += px[o + 3] * h; px[o + 1] += px[o + 4] * h; px[o + 2] += px[o + 5] * h; return Math.hypot(px[o], px[o + 1], px[o + 2]); }
  function launch() { const o = N * 6; px[o] = 0; px[o + 1] = -EN.R; px[o + 2] = 0; px[o + 3] = 0; px[o + 4] = -(+X.p.v0) / 1e3; px[o + 5] = 0; test = { v0: +X.p.v0, t0: t, hmax: 0 }; P.col[N * 3] = 1; P.col[N * 3 + 1] = 0.85; P.col[N * 3 + 2] = 0.3; P.sz[N] = 4; }
  function finish(esc) { const f = nEsc + nFell > 20 ? (100 * nEsc) / (nEsc + nFell) : NaN; nrow++; const h = test.hmax * (1 + 0.004 * nz(nrow * 5));
    X.row([test.v0, esc ? "> " + (EN.RH - EN.R).toFixed(0) : +h.toFixed(1), fmt.time(t - test.t0, 3), esc ? "зугтсан → E бөгж" : "буцаж унасан", Number.isFinite(f) ? +f.toFixed(1) : "—"]); X.plot(esc ? 1 : 0, test.v0, esc ? EN.RH - EN.R : h); test = null; P.sz[N] = 0; X.step(2);
    if (X.rows && X.rows.length >= 5) { X.step(4); X.result("<b>Өндөр h = R·v₀² / (v<sub>e</sub>² − v₀²)</b> хуулиар өсөж, v₀ → 239 м/с үед хязгааргүй болно: энэ бол Энцеладын зугтах хурд (Дэлхийнх 11 200 м/с!). Ийм сул таталцалтай учраас хэдхэн зуун м/с хурдтай гейзер сансарт гардаг. Гэхдээ мөсөн бөөмийн дийлэнх нь 239 м/с-ээс удаан — буцаж унаж гадаргыг цасаар хучна (Энцелад бол Нарны аймгийн хамгийн цагаан биет), үлдсэн хэдэн хувь нь Санчирын E бөгжийг тэжээнэ."); } }
  const home = (sec) => S.view({ focus: "enceladus", pos: [430, -330, 900], target: [0, -150, 0] }, sec);
  S.clock.text = () => "Хугацаа: " + fmt.time(t, 3);
  return {
    goal: "2005 онд «Кассини» Санчирын жижиг дагуул <b>Энцелад</b>ын өмнөд туйлаас мөсөн гейзер оргилж байгааг илрүүлсэн — мөсөн дор шингэн далай бий. Туршилтын бөөмийг өөр өөр хурдаар хөөргөж <b>хүрэх өндөр хурднаас хэрхэн хамаарахыг</b> хэмжээд, Энцеладын <b>зугтах хурд</b>ыг олж, цацралтын хэдэн хувь нь E бөгжид очдогийг тооцно.",
    kit: ["Энцелад — «Кассини»-гийн бодит газрын зураг; ард нь Санчир, E бөгж", "Гейзерийн бөөмсийн баллистик загвар (таталцал бодит)", "Туршилтын бөөм хөөргөгч", "Өндөр, хугацаа хэмжигч; бөөмсийн тоолуур"],
    theory: "Бөөмийн энерги хадгалагдана: ½v₀² − GM/R = −GM/(R + h). Эндээс <b>h = R·v₀² / (v<sub>e</sub>² − v₀²)</b>, энд <b>v<sub>e</sub> = √(2GM/R)</b> — зугтах хурд.<br>Энцелад: R = 252 км, M = 1.08×10²⁰ кг → g = 0.113 м/с² (Дэлхийнхээс 87 дахин бага), v<sub>e</sub> = 239 м/с.<br>Дагуулын төвөөс ≈ 948 км (Хиллийн бөмбөрцөг)-ээс цааш Санчирын таталцал давамгайлна — тэнд хүрсэн бөөм Санчирыг тойрох <b>E бөгж</b>ийн нэг хэсэг болно.<br>Гейзерийн эх үүсвэр — Санчирын түрлэгээр халсан далай; цацралт тойрог замын апоцентрт (хагарал тэлэх үед) ≈ 3 дахин хүчтэй.",
    safety: "Бөөмсийг том цэгээр, цацралтыг бодитоос тод үзүүлсэн (бодит бөөм — микрометрийн мөсөн талст). Бөөмсийн хурдны тархалт нь <b>загвар</b>; усны уурын молекул (≈ 400–600 м/с) бараг бүгд зугтдаг бол мөсөн бөөмс удаан. Хиллийн бөмбөрцгийн дотор Санчирын түрлэгийг тооцоогүй. Дагуулуудын байрлал тогтмол.",
    steps: ["Энцеладын өмнөд туйлын цацралтыг ажигла; цэнхэр зураас — «барын судал» хагарлууд.", "v₀ = 60 м/с тавьж «Туршилтын бөөм хөөргөх»: шар бөөм дээш гараад буцаж унана, өндөр нь бүртгэгдэнэ.", "v₀-г 100, 150, 200, 230, 250 м/с болгон давт.", "Графикаас өндөр огцом өсөх хурдыг — зугтах хурдыг тодорхойл.", "«Зугтсан хувь» баганаас v₀-ээс хамаарч E бөгжид очих бөөмийн хувь хэрхэн өсөхийг хар; байрлалыг перицентр болгож цацралтыг харьцуул."],
    params: [
      { k: "v0", n: "Бөөмийн дундаж хурд v₀", u: "м/с", min: 40, max: 400, step: 10, v: 120 },
      { k: "ph", n: "Тойрог зам дахь байрлал", opts: [["apo", "Апоцентр (цацралт хүчтэй)"], ["peri", "Перицентр (сул)"]], v: "apo" },
      { k: "rate", n: "Цагийн хурд", opts: [[600, "10 мин/с"], [120, "2 мин/с"], [1800, "30 мин/с"]], v: 600 },
    ],
    actions: [{ k: "go", n: "Туршилтын бөөм хөөргөх", pri: true, icon: "play" }, { k: "home", n: "Гейзерийг харах", icon: "eye" }, { k: "sat", n: "Санчир, E бөгжийг харах", icon: "eye" }],
    chart: { x: "Анхны хурд v₀, м/с", y: "Хүрсэн өндөр h, км", type: "scatter", series: [{ n: "Буцаж унасан", c: "#2563eb" }, { n: "Зугтсан (Хиллийн хил)", c: "#e11d48" }] },
    cols: ["v₀, м/с", "Өндөр h, км", "Нислэг", "Төгсгөл", "Цацралтаас зугтсан, %"],
    reset() { t = 0; test = null; nrow = 0; P.sz[N] = 0; restart(); home(0); },
    onParam(k) { if (k !== "rate") restart(); },
    onAction(k) { if (k === "home") home(1.2); else if (k === "sat") { S.view({ focus: "enceladus", pos: [9000, 2600, 16000], target: [-3000, 0, -3000] }, 1.4); } else { if (test) { X.note("Өмнөх бөөм нисэж байна."); return; } launch(); X.step(1); } },
    tick(dt) {
      const rem = dt * +X.p.rate, ns = Math.min(12, Math.max(1, Math.ceil(rem / 10))), h = rem / ns; t += rem;
      for (let i = 0; i < act; i++) {
        if (life[i] <= 0) { life[i] += rem; if (life[i] > 0) spawn(i); else { P.sz[i] = 0; continue; } }
        let r = 0; for (let s = 0; s < ns; s++) { r = step(i, h); if (r < EN.R || r > EN.RH) break; }
        if (r < EN.R) { nFell++; life[i] = -rnd() * 600; P.sz[i] = 0; } else if (r > EN.RH) { nEsc++; life[i] = -rnd() * 600; P.sz[i] = 0; } else { const o = i * 6; P.pos[i * 3] = px[o]; P.pos[i * 3 + 1] = px[o + 1]; P.pos[i * 3 + 2] = px[o + 2]; P.sz[i] = 1; }
      }
      if (test) { let r = 0, end = 0; for (let s = 0; s < ns && !end; s++) { r = step(N, h); test.hmax = Math.max(test.hmax, r - EN.R); if (r < EN.R - 0.01) end = 1; else if (r > EN.RH) end = 2; }
        const o = N * 6; P.pos[N * 3] = px[o]; P.pos[N * 3 + 1] = px[o + 1]; P.pos[N * 3 + 2] = px[o + 2]; if (end) finish(end === 2); }
      P.commit();
    },
    read() { const tot = nEsc + nFell, v0 = +X.p.v0, hT = v0 < EN.VE ? (EN.R * v0 * v0) / (EN.VE * EN.VE - v0 * v0) : Infinity; return [["Туршилтын бөөмийн өндөр", test ? (Math.hypot(px[N * 6], px[N * 6 + 1], px[N * 6 + 2]) - EN.R).toFixed(1) : "—", "км"], ["Онолын h (v₀)", Number.isFinite(hT) ? fmt.num(hT, 4) : "∞", "км"], ["Буцаж унасан", nFell], ["Зугтсан (E бөгж рүү)", nEsc + (tot > 20 ? " (" + ((100 * nEsc) / tot).toFixed(1) + " %)" : "")], ["Цацралтын хүч", X.p.ph === "apo" ? "×3 (апоцентр)" : "×1 (перицентр)"]]; },
    busy: () => !!test,
    snap: () => ({ t }), load(s) { if (Number.isFinite(s.t)) t = s.t; },
  };
} };

/* ======================= m06 — Санчирын соронзон орон =======================
   «Кассини» (Dougherty et al. 2018, Science 362): экваторын гадаргын орон g₁₀ ≈ 21 140 нТ, диполь эргэлтийн тэнхлэгтэй < 0.01° давхцана; талбар хойд туйлаас гарна.
   Соронзон мандлын хил (Kanani et al. 2010, JGR 115): R_mp ≈ 10.3·P^(−0.2) R_S (P — нарны салхины динамик даралт, нПа), хэлбэр r = R_mp·(2/(1+cos θ))^0.7 (ойролцоо).
   Титан 20.3 R_S, Энцелад 3.95 R_S. Гаднах талбар (нарны салхины орон ≈ 0.5 нТ) — эрэмбийн утга. */
const SATB0 = 21140;
MODES.m06 = { title: "Соронзон орон", scene: { unit: 1e6, sky: { mw: 0.45 }, sun: { pos: [1380000, 330000, 180000], r: 695.7 }, ambient: 0.02, extent: 9000 }, make(S, X) {
  const T = S.T, RS = RS_KM / 1e3, FLS = B.saturn.fl, sat = S.planet("saturn", { r: RS, pole: [0, 1, 0] });
  const LS = [2.5, 4, 6, 9, 13, 18], fl = LS.map((Lv) => { const p = [], lm = Math.acos(Math.sqrt(1 / Lv)), n = 40; for (let j = 0; j < 8; j++) { const a = (j / 8) * TAU; let pv = null; for (let i = 0; i <= n; i++) { const la = -lm + (2 * lm * i) / n, rr = Lv * RS * Math.cos(la) ** 2, q = [rr * Math.cos(la) * Math.cos(a), rr * Math.sin(la), rr * Math.cos(la) * Math.sin(a)]; if (pv) p.push(pv, q); pv = q; } } return S.line(p, { color: "#6fd0ff", opacity: 0.42, segments: true }); });
  const NMP = 8, NTH = 44, mp = S.line(new Array(NMP * NTH * 2).fill([0, 0, 0]), { color: "#ffb86b", opacity: 0.5, segments: true }); mp.frustumCulled = false;
  const mpR = (th, r0) => r0 * Math.pow(2 / (1 + Math.cos(th)), 0.7), r0Of = () => 10.3 * Math.pow(+X.p.psw, -0.2);
  const lx = new Float32Array(64), lr = new Float32Array(64);
  function mpBuild() { const r0 = r0Of() * RS, p = []; for (let j = 0; j < NMP; j++) { const a = (j / NMP) * TAU; let pv = null; for (let i = 0; i <= NTH; i++) { const th = (i / NTH) * 2.25, r = mpR(th, r0), q = [r * Math.cos(th), r * Math.sin(th) * Math.cos(a), r * Math.sin(th) * Math.sin(a)]; if (pv) p.push(pv, q); pv = q; } } setLine(mp, p);
    for (let i = 0; i < 64; i++) { const th = (i / 63) * 2.4, r = mpR(th, r0); lx[i] = r * Math.cos(th); lr[i] = r * Math.sin(th); } LS.forEach((Lv, i) => { fl[i].visible = Lv < r0Of() * 0.92; }); }
  const rhoMp = (x) => { if (x >= lx[0]) return 0; for (let i = 0; i < 63; i++) if (x <= lx[i] && x > lx[i + 1]) return lerp(lr[i], lr[i + 1], (lx[i] - x) / (lx[i] - lx[i + 1])); return lr[63] + (lx[63] - x) * 0.6; };
  const NW = S.lo ? 260 : 600, W = dots(S, NW, { size: 2.6, gain: hQ(S, 0.8, 0.45) }), wy = new Float32Array(NW), wz = new Float32Array(NW), wp = new Float32Array(NW), rw = SP.rng(61);
  for (let i = 0; i < NW; i++) { const r = Math.sqrt(rw()) * 3000, a = rw() * TAU; wy[i] = r * Math.cos(a); wz[i] = r * Math.sin(a); wp[i] = rw(); W.col[i * 3] = 1; W.col[i * 3 + 1] = 0.82; W.col[i * 3 + 2] = 0.45; }
  const NA = 150, A = dots(S, NA * 2, { size: 3.2, gain: 1, parent: sat.tiltG }); for (let i = 0; i < NA * 2; i++) { const a = (i / NA) * TAU, s = i < NA ? 1 : -1, la = 75 * D2R; A.pos[i * 3] = RS * 1.012 * Math.cos(la) * Math.cos(a); A.pos[i * 3 + 1] = s * RS * (1 - FLS) * 1.012 * Math.sin(la); A.pos[i * 3 + 2] = RS * 1.012 * Math.cos(la) * Math.sin(a); A.col[i * 3] = 0.7; A.col[i * 3 + 1] = 0.45; A.col[i * 3 + 2] = 1; }
  S.circle(20.27 * RS, { color: "#d9a441", opacity: 0.4, n: 200 }); S.circle(3.95 * RS, { color: "#e5eef7", opacity: 0.4, n: 120 });
  S.planet("titan", { r: 2.575, parent: sat, pos: [20.27 * RS * Math.cos(0.5), 0, 20.27 * RS * Math.sin(0.5)] }); S.planet("enceladus", { r: 0.2521, parent: sat, pos: [3.95 * RS * Math.cos(2.2), 0, 3.95 * RS * Math.sin(2.2)] });
  const cg = craft(S, false); cg.scale.setScalar(5); S.root.add(cg); const Pp = new T.Vector3(), Pe = new T.Vector3(), mpp = new T.Vector3(), swp = new T.Vector3();
  S.target({ k: "cas", n: "«Кассини»-гийн магнитометр (томруулсан)", pos: Pp, r: 18 }); S.target({ k: "mp", n: "Соронзон мандлын хил", pos: mpp, r: 300, dir: [0.2, 0.3, 1] });
  const arrow = S.arrow([0, 0, 0], [1, 0, 0], { color: "#7CFC9A", width: 1.6 });
  S.mark(() => mpp, "Соронзон мандлын хил (магнитопауз)", { color: "#ffc98a" }); S.mark(() => swp, "← Нарны салхи", { color: "#ffd98a" });
  let wt = 0, nrec = 0; const eq = [];
  function field() { const r = +X.p.r, la = +X.p.lat * D2R, day = X.p.side === "day", sx = day ? 1 : -1, cx = sx * Math.cos(la), cy = Math.sin(la), th = Math.acos(clamp(cx, -1, 1)), rmp = mpR(Math.min(th, 2.6), r0Of()), inside = r < rmp;
    const k = SATB0 / (r * r * r), Br = 2 * k * Math.sin(la), Bt = k * Math.cos(la); return { r, la, sx, cx, cy, rmp, inside, Br, Bt, Bm: inside ? Math.hypot(Br, Bt) : 0.5 }; }
  function probe() { const f = field(), R = f.r * RS; Pp.set(R * f.cx, R * f.cy, 0); cg.position.copy(Pp); const bx = f.Br * f.cx + f.Bt * f.sx * f.cy, by = f.Br * f.cy - f.Bt * Math.cos(f.la), bl = Math.hypot(bx, by) || 1; Pe.set(Pp.x + (bx / bl) * 46, Pp.y + (by / bl) * 46, 0);
    arrow.obj.visible = f.inside; if (f.inside) arrow.set(Pp, Pe); S.V.wake(); }
  function sw() { mpBuild(); const r0 = r0Of() * RS; mpp.set(r0, 0, 0); swp.set(r0 + 520, 330, 0); const g = clamp(Math.sqrt(+X.p.psw / 0.02), 0.4, 2.6); A.u.uGain.value = hQ(S, 0.9, 0.5) * g; probe(); }
  const home = (sec) => S.frame({ center: [150, 0, 0], w: 1050, h: 600, dir: [0.4, 0.3, 1] }, sec), far = (sec) => S.frame({ center: [-700, 0, 0], w: 6800, h: 4300, dir: [0.15, 0.35, 1] }, sec);
  S.anim((dt) => { wt += dt; for (let i = 0; i < NW; i++) { const x = 3200 - (((wp[i] + wt * 0.09) % 1) * 7600), rm = rhoMp(x), r0 = Math.hypot(wy[i], wz[i]) || 1, k = Math.sqrt(r0 * r0 + rm * rm) / r0; W.pos[i * 3] = x; W.pos[i * 3 + 1] = wy[i] * k; W.pos[i * 3 + 2] = wz[i] * k; }
    for (let i = 0; i < NA * 2; i++) A.sz[i] = 0.55 + 0.6 * vn(i * 0.21 + wt * 1.7 + (i < NA ? 0 : 40)); W.commit(); A.commit(); sat.spin(wt * 0.12); });
  return {
    goal: "«Кассини» хөлгийн соронзон хэмжигчээр <b>Санчирын соронзон орон зайнаас хэрхэн хамаарахыг</b> хэмжиж, диполийн хууль B ∝ r⁻³-ыг шалган, гадаргын орныг тодорхойлно. Нарны салхины даралтыг өөрчилж <b>соронзон мандлын хил</b> хаана байхыг, Титан хэзээ хамгаалалтаас гардгийг олно.",
    kit: ["«Кассини» — соронзон хэмжигч (11 м урт гар дээрх магнитометр)", "Диполь орны хүчний шугам, туйлын туяаны цагираг", "Нарны салхины урсгал, соронзон мандлын хилийн загвар", "Титан, Энцеладын тойрог зам"],
    theory: "Диполь орон: <b>B<sub>r</sub> = 2B₀(R/r)³·sin λ</b>, <b>B<sub>θ</sub> = B₀(R/r)³·cos λ</b>, |B| = B₀(R/r)³·√(1 + 3sin²λ); λ — соронзон өргөрөг. Экваторт lg|B| = lg B₀ − 3·lg(r/R): лог–лог графикт налалт <b>−3</b>.<br>Санчир: B₀ ≈ 21 100 нТ (Дэлхийнхээс бага зэрэг сул), гэхдээ диполийн момент B₀R³ ≈ 4.6×10¹⁸ Тл·м³ — Дэлхийнхээс ≈ 580 дахин их. Диполийн тэнхлэг эргэлтийн тэнхлэгтэй <b>бараг яг давхцдаг</b> (< 0.01°) — динамогийн онолд тайлагдаагүй оньсого.<br><b>Соронзон мандлын хил:</b> нарны салхины даралт соронзон орны даралттай тэнцэх зай R<sub>mp</sub> ≈ 10.3·P<sup>−0.2</sup> R<sub>S</sub> (P нПа-аар). Хилээс гадна хэмжигч зөвхөн нарны салхины сул орныг (≈ 0.5 нТ) заана.<br>Туйлын туяа: орны шугам дагаж орсон цэнэгт бөөмс ≈ 75° өргөрөгт агаар мандлын устөрөгчийг гэрэлтүүлнэ.",
    safety: "Хөлгийг томруулсан. Орныг цэвэр диполь гэж авсан: шөнийн талын сунасан сүүл, цагираг гүйдэл, хилийн ойролцоох шахалтыг тооцоогүй. Хилийн хэлбэр ба гаднах орны утга <b>ойролцоо</b>. Туйлын туяа бодитоор хэт ягаан туяанд тод — энд харагдахаар өнгө өгсөн.",
    steps: ["Өргөрөг λ = 0 үед зайг r = 2, 3, 5, 8, 12, 16 R_S болгон тус бүрд «Хэмжилтийг бүртгэх».", "Лог–лог графикийн шулууны налалтыг (≈ −3) шалга.", "r = 5 R_S дээр λ-г 0°-оос 60° хүртэл өөрчил: |B| хэд дахин өсөв? Сумны чиглэл хэрхэн эргэв?", "«Соронзон мандлыг бүхэлд нь харах» товчийг дарж, зайг хилээс гартал нэмэгдүүл — |B| огцом унахыг бүртгэ.", "Нарны салхины даралтыг 0.005-аас 0.1 нПа болгож хил хаашаа шилжихийг, Титан дотор уу гадна уу гэдгийг ажигла."],
    params: [
      { k: "r", n: "Төвөөс зай r", u: "R_S", min: 1.5, max: 40, step: 0.5, v: 5 },
      { k: "lat", n: "Соронзон өргөрөг λ", u: "°", min: -60, max: 60, step: 5, v: 0 },
      { k: "side", n: "Тал", opts: [["day", "Өдрийн тал (Нар руу)"], ["night", "Шөнийн тал"]], v: "day" },
      { k: "psw", n: "Нарны салхины даралт P", u: "нПа", min: 0.005, max: 0.2, step: 0.005, v: 0.02 },
    ],
    actions: [{ k: "rec", n: "Хэмжилтийг бүртгэх", pri: true, icon: "plus" }, { k: "wide", n: "Соронзон мандлыг бүхэлд нь харах", icon: "eye" }, { k: "home", n: "Гаригийн ойрыг харах", icon: "eye" }],
    chart: { x: "lg (r / R_S)", y: "lg (|B| / нТ)", type: "scatter", fit: true, series: [{ n: "Экватор (λ = 0)", c: "#2563eb" }, { n: "λ ≠ 0", c: "#f59e0b" }, { n: "Хилийн гадна", c: "#e11d48" }] },
    cols: ["r, R_S", "λ, °", "Тал", "|B|, нТ", "B_r, нТ", "B_θ, нТ", "Бүс"],
    reset() { nrec = 0; eq.length = 0; sw(); home(0); },
    onParam(k) { if (k === "psw") { sw(); X.step(4); } else { probe(); if (k === "lat") X.step(2); } },
    onAction(k) {
      if (k === "wide") { far(1.4); X.step(3); return; } if (k === "home") { home(1.2); return; }
      const f = field(), n = ++nrec * 11, Bm = f.inside ? f.Bm * (1 + 0.012 * nz(n)) + 0.1 * nz(n + 1) : 0.5 + 0.2 * nz(n), Br = f.inside ? f.Br * (1 + 0.012 * nz(n + 2)) : 0.3 * nz(n + 3), Bt = f.inside ? f.Bt * (1 + 0.012 * nz(n + 4)) : 0.3 * nz(n + 5), fx = (v) => (Math.abs(v) >= 100 ? Math.round(v) : +v.toFixed(Math.abs(v) >= 10 ? 1 : 2));
      X.row([f.r, +X.p.lat, f.sx > 0 ? "өдөр" : "шөнө", fx(Math.max(Bm, 0.05)), fx(Br), fx(Bt), f.inside ? "соронзон мандал" : "нарны салхи"]); X.plot(f.inside ? (+X.p.lat === 0 ? 0 : 1) : 2, Math.log10(f.r), Math.log10(Math.max(Bm, 0.05))); X.step(0);
      if (f.inside && +X.p.lat === 0) eq.push([Math.log10(f.r), Math.log10(Bm)]);
      const ft = eq.length >= 4 ? linfit(eq) : null; if (ft) { X.step(1); X.result("<b>Налалт = " + ft.k.toFixed(2) + "</b> (диполийн онол: −3). Шулууныг r = R_S хүртэл үргэлжлүүлбэл гадаргын экваторын орон B₀ ≈ " + fmt.num(Math.pow(10, ft.b), 3) + " нТ (хэмжсэн утга: 21 140 нТ). Зай 2 дахин өсөхөд орон 8 дахин сулардаг тул 20 R_S дээрх Титанд ердөө ≈ 3 нТ үлдэнэ. Нарны салхи хүчтэй үед (P ≳ 0.035 нПа) хил 20 R_S-ээс дотогш орж, Титан соронзон хамгаалалтгүй үлддэг — «Кассини» 2013 онд үүнийг шууд ажигласан."); }
    },
    read() { const f = field(), r0 = r0Of(); return [["|B| (диполь)", f.inside ? fmt.num(f.Bm, 4) : "≈ 0.5", "нТ"], ["B_r / B_θ", f.inside ? fmt.num(f.Br, 3) + " / " + fmt.num(f.Bt, 3) : "—", "нТ"], ["Соронзон мандлын хил (үд)", r0.toFixed(1), "R_S"], ["Хөлөг", f.inside ? "соронзон мандал дотор" : "нарны салхинд"], ["Титан (20.3 R_S)", r0 > 20.27 ? "хамгаалалт дотор" : "хилийн гадна — нарны салхинд"], ["Туйлын туяа", (clamp(Math.sqrt(+X.p.psw / 0.02), 0.4, 2.6) * 100).toFixed(0), "%"]]; },
    snap: () => ({}), load() {},
  };
} };

/* ======================= m07 — Тэнгэрийн ван: тэнхлэгийн хазайлт ба улирал =======================
   Хазайлт 97.77°, тойрох үе 84.02 жил, e = 0.0463, хоног 17.24 ц (NASA fact sheet). Тэнцэл 2007.12.07, перигелий ≈ 2050 оны 8-р сар (JPL Horizons, ойролцоо)
   → Кеплерийн тэгшитгэлээр туйлын зун: өмнөд ≈ 1985.8 («Вояжер-2» 1986.01.24-нд өмнөд туйл Нар руу харсан байв), хойд ≈ 2030.
   Өргөрөгийг IAU-ийн тодорхойлолтоор (хойд туйл — тойрог замын хавтгайн хойд талд) авсан. */
const UR = { per: 84.0205, e: 0.0463, a: 19.19, tp: 2050.65, teq: 2007.93, rot: 17.24 };
const urAt = (yr) => { const M = (TAU * (yr - UR.tp)) / UR.per, E = SP.keplerE(((M % TAU) + TAU) % TAU, UR.e); return { nu: 2 * Math.atan2(Math.sqrt(1 + UR.e) * Math.sin(E / 2), Math.sqrt(1 - UR.e) * Math.cos(E / 2)), r: UR.a * (1 - UR.e * Math.cos(E)) }; };
const UR_NU0 = urAt(UR.teq).nu;
MODES.m07 = { title: "Тэнхлэгийн хазайлт ба улирал", scene: { unit: 1e6, clock: { rate: 0, show: true }, sky: { mw: 0.5 }, ambient: 0.025 }, make(S, X) {
  const T = S.T, RU = 25.559, FLU = B.uranus.fl, AUU = 149597.87, Y = new T.Vector3(0, 1, 0);
  const sun = S.star({ k: "sun", n: "Нар", r: 695.7, pos: [2.87e6, 0, 0], temp: 5772, corona: false });
  const ura = S.planet("uranus", { r: RU, pole: [0, 1, 0] }), MK = ["miranda", "ariel", "umbriel", "titania", "oberon"], moons = MK.map((k) => S.planet(k, { r: B[k].r / 1e3, parent: ura }));
  S.line([[0, -RU * 1.7, 0], [0, RU * 1.7, 0]], { color: "#9ad1ff", opacity: 0.8, parent: ura.tiltG });
  const latc = S.circle(1, { color: "#ffd166", opacity: 0.95, n: 140, parent: ura.tiltG }), obs = dots(S, 1, { size: 10, parent: ura.tiltG, gain: 1.2 }); obs.col[0] = 1; obs.col[1] = 0.85; obs.col[2] = 0.3;
  const Nv = new T.Vector3(0, 1, 0), sv = new T.Vector3(1, 0, 0), e1 = new T.Vector3(), mN = new T.Vector3(), mS = new T.Vector3(), a0 = new T.Vector3(), a1 = new T.Vector3();
  const arrow = S.arrow([0, 0, 0], [1, 0, 0], { color: "#ffd166", width: 0.9 }); S.mark(() => mN, "Хойд туйл", { color: "#bfe3ff" }); S.mark(() => mS, "Нар руу", { color: "#ffe08a" });
  let year = 1986, wt = 0, lastPlot = -1e9, st = { d: 0, r: 19, Ls: 0 };
  const epsE = () => { const i = +X.p.tilt; return (i <= 90 ? i : 180 - i) * D2R; };
  const dayFrac = (phi, d) => { const x = -Math.tan(phi) * Math.tan(d); return x >= 1 ? 0 : x <= -1 ? 1 : Math.acos(x) / Math.PI; };
  const dayOf = () => { const ph = clamp(+X.p.lat, -89.9, 89.9) * D2R; return dayFrac(ph, st.d) * UR.rot; };
  function update() {
    const o = urAt(year), Ls = (((o.nu - UR_NU0) % TAU) + TAU) % TAU, th = Ls + Math.PI / 2, ee = epsE(); st.r = o.r; st.Ls = Ls;
    Nv.set(-Math.sin(ee), Math.cos(ee), 0); ura.tiltG.quaternion.setFromUnitVectors(Y, Nv); sv.set(Math.cos(th), 0, Math.sin(th)); sun.pos.copy(sv).multiplyScalar(o.r * AUU);
    st.d = Math.asin(clamp(Nv.dot(sv), -1, 1)); e1.set(Math.cos(ee), Math.sin(ee), 0);
    const ph = +X.p.lat * D2R; latc.scale.setScalar(Math.max(RU * Math.cos(ph) * 1.004, 0.3)); latc.position.y = RU * (1 - FLU) * Math.sin(ph) * 1.004;
    mN.copy(Nv).multiplyScalar(RU * 1.8); a0.copy(sv).multiplyScalar(RU * 1.35); a1.copy(sv).multiplyScalar(RU * 2.5); arrow.set(a0, a1); mS.copy(sv).multiplyScalar(RU * 2.6); S.V.wake();
  }
  function spin() { const dir = +X.p.tilt > 90 ? -1 : 1, a = dir * wt * 0.35, ph = +X.p.lat * D2R; ura.spin(a); obs.pos[0] = RU * 1.008 * Math.cos(ph) * Math.cos(a); obs.pos[1] = RU * (1 - FLU) * 1.008 * Math.sin(ph); obs.pos[2] = -RU * 1.008 * Math.cos(ph) * Math.sin(a); obs.commit();
    MK.forEach((k, i) => { const aa = B[k].a / 1e3, f = i * 1.3 + (dir * wt * 30) / B[k].per / 6; moons[i].pos.set(aa * (e1.x * Math.cos(f)), aa * (e1.y * Math.cos(f)), aa * Math.sin(f)); }); }
  const stateOf = () => { const f = dayOf() / UR.rot; return f >= 1 ? "туйлын өдөр (Нар жаргахгүй)" : f <= 0 ? "туйлын шөнө (Нар мандахгүй)" : "өдөр, шөнө ээлжилнэ"; };
  const gap = (y) => { if (Math.abs(y - year) > 0.3) X.plot(0, NaN, NaN); };   // он үсрэхэд шугамыг тасална (буцах зураасгүй)
  const jump = (y) => { gap(y); year = y; X.setParam("year", Math.round(y * 4) / 4); lastPlot = -1e9; update(); };
  S.clock.text = () => Math.floor(year) + " он";
  S.anim((dt) => { wt += dt; spin(); });
  return {
    goal: "Тэнгэрийн ван «хажуу тийшээ хэвтэж» Нарыг тойрдог: тэнхлэг нь <b>98°</b> хазайсан. Тойрог замын 84 жилийн турш <b>Нарны туяа аль өргөрөгт эгц тусахыг</b>, сонгосон өргөрөгт өдрийн урт хэрхэн өөрчлөгдөхийг хэмжиж, туйл орчимд <b>42 жил үргэлжлэх өдөр, 42 жил үргэлжлэх шөнө</b> болдгийг батална.",
    kit: ["Тэнгэрийн ван, бөгж, 5 том дагуул (экваторын хавтгайд)", "Кеплерийн тэгшитгэлээр тооцсон тойрог замын байрлал (1986–2070)", "Өргөрөгийн тойрог ба ажиглагч (шар цэг)", "Нарны өндөр, өдрийн урт хэмжигч"],
    theory: "Нарны туяа эгц тусах өргөрөг (Нарны хазайлт): <b>sin δ = sin ε · sin L<sub>s</sub></b>; ε — тэнхлэгийн хазайлт, L<sub>s</sub> — тэнцлээс хойш тойрог замаар туулсан өнцөг. Дэлхийд δ = ±23.4°, Тэнгэрийн ванд <b>±82°</b> хүрнэ.<br>φ өргөрөгт өдрийн хагас нумын цагийн өнцөг: <b>cos H = −tan φ · tan δ</b>; өдрийн урт = (H/π)·17.24 ц. |tan φ · tan δ| ≥ 1 бол Нар жаргахгүй (туйлын өдөр) эсвэл мандахгүй (туйлын шөнө).<br>Үд дундын Нарны өндөр: h = 90° − |φ − δ|.<br>Он цагийн хэлхээс: 1985–86 — өмнөд туйлын зун («Вояжер-2»), 2007 — тэнцэл, <b>2030 — хойд туйлын зун</b>, 2049–50 — тэнцэл. Тойрог зам зууван (e = 0.046) тул улирлууд яг тэнцүү биш.",
    safety: "Гаригийн эргэлт (17.24 ц) ба дагуулуудын хөдөлгөөнийг цагийн хурдаас үл хамааран удаашруулж үзүүлсэн. 97.77°-ыг гулсуур дээр 98° гэж бүхэлтгэсэн; 90°-аас их хазайлтад гариг буцах чиглэлд эргэнэ. Тэнцэл, перигелийн огноо ойролцоо тул туйлын зуны огноо ±1 жилийн нарийвчлалтай. Агаар мандлын хугарлыг тооцоогүй.",
    steps: ["Цагийг гүйлгэж шар сум (Нар руу) гаригийг тойрон эргэхэд гэрэлтсэн тал хэрхэн солигдохыг ажигла.", "Өргөрөг φ = 60°-д 1986, 2007, 2030, 2050 онд «Хэмжилтийг бүртгэх»: өдрийн урт, үд дундын Нарны өндөр.", "Графикаас φ = 60°-д туйлын шөнө, туйлын өдөр хэдэн жил үргэлжлэхийг тодорхойл.", "φ-г 0°, 30°, 90° болгож графикийг харьцуул: экваторт юу болж байна?", "Хазайлтыг 23° (Дэлхий шиг) болгоод ижил өргөрөгт графикийг дахин зур — ялгааг тайлбарла."],
    params: [
      { k: "year", n: "Он", min: 1986, max: 2070, step: 0.25, v: 1986 },
      { k: "lat", n: "Ажиглагчийн өргөрөг φ", u: "°", min: -90, max: 90, step: 5, v: 60 },
      { k: "tilt", n: "Тэнхлэгийн хазайлт ε (бодит 97.77°)", u: "°", min: 0, max: 98, step: 1, v: 98 },
      { k: "rate", n: "Цагийн хурд", opts: RATE([2, 0.5, 8, 0], (v) => v + " жил/с"), v: 2 },
    ],
    actions: [{ k: "rec", n: "Хэмжилтийг бүртгэх", pri: true, icon: "plus" }, { k: "sol", n: "2030 — хойд туйлын зун", icon: "arrow" }, { k: "eq", n: "2007 — тэнцэл", icon: "arrow" }],
    chart: { x: "Он", y: "Өдрийн урт, ц (хоног = 17.24 ц)", type: "line", series: [{ n: "Сонгосон өргөрөгт", c: "#f59e0b" }] },
    cols: ["Он", "Нарны хазайлт δ, °", "φ, °", "Өдрийн урт, ц", "Үд дундын Нарны өндөр, °", "Төлөв"],
    reset() { year = 1986; wt = 0; lastPlot = -1e9; update(); spin(); S.view({ pos: [72, 52, 128], target: [0, 0, 0] }, 0); },
    onParam(k, v) { if (k === "year") { gap(+v); year = +v; lastPlot = -1e9; } else if (k === "lat" || k === "tilt") { X.plotClear(); lastPlot = -1e9; X.step(k === "lat" ? 3 : 4); } update(); },
    onAction(k) {
      if (k === "sol") { jump(2030.25); return; } if (k === "eq") { jump(2008); return; }
      const d = st.d * R2D, h = 90 - Math.abs(+X.p.lat - d), dl = dayOf();
      X.row([+year.toFixed(1), +d.toFixed(1), +X.p.lat, +dl.toFixed(2), h >= 0 ? +h.toFixed(1) : "хаяанаас доор", stateOf()]); X.step(1);
      if (X.rows && X.rows.length >= 4) { X.step(2); X.result("<b>Нарны хазайлт −82°-аас +82° хүртэл хэлбэлзэнэ</b> (Дэлхийд ±23.4°). Иймээс 60° өргөрөгт ч Нар хэдэн арван жил жаргахгүй, дараа нь хэдэн арван жил мандахгүй; туйлд өдөр, шөнө тус бүр 42 жил үргэлжилнэ. Экваторт л өдөр шөнө үргэлж тэнцүү (8.6 ц), гэхдээ туйлын зуны үед Нар тэнгэрийн хаяаг дагаж явна. 1986 онд «Вояжер-2» өмнөд туйлын зуныг, 2028–2030 онд бид хойд туйлын зуныг харж байна."); }
    },
    tick(dt) {
      const rate = +X.p.rate || 0; if (rate <= 0) return; year += rate * dt; if (year > 2070) { year = 1986; X.plot(0, NaN, NaN); lastPlot = -1e9; }
      const q = Math.round(year * 4) / 4; if (q !== +X.p.year) X.setParam("year", q); update();
      if (Math.abs(year - lastPlot) >= 0.5) { lastPlot = year; X.plot(0, +year.toFixed(2), dayOf()); X.step(0); }
    },
    read() { const dl = dayOf(); return [["Он", year.toFixed(1)], ["Нарны хазайлт δ", (st.d * R2D).toFixed(1), "°"], ["L_s (тэнцлээс)", (st.Ls * R2D).toFixed(0), "°"], ["Нарнаас зай", st.r.toFixed(2), "а.н."], ["φ = " + X.p.lat + "°-д өдрийн урт", dl.toFixed(2) + " / 17.24", "ц"], ["Төлөв", stateOf()]]; },
    snap: () => ({ year }), load(s) { if (Number.isFinite(s.year)) { year = clamp(s.year, 1986, 2070); update(); } },
  };
} };

/* ======================= m08 — Тэнгэрийн ван: агаар мандал (метаны шингээлт ба өнгө) =======================
   Метаны шингээлтийн зурвасын төв ба хүч (км-амагат⁻¹): Karkoschka 1994 (Icarus 111, 174)-ийн хүснэгтийн гол оргилууд — 543, 619, 727, 790, 864, 889 нм (утгыг бүхэлтгэсэн).
   Тусгалын загвар (үүлний дээрх метаны багана + Рэлейн сарнилт + манан) нь хялбарчилсан — Тэнгэрийн вангийн бодит альбедо (0.5–0.6 @ 450–550 нм, ≈ 0.25 @ 619, < 0.1 @ 727, ≈ 0.01 @ 889 нм)-той чанарын хувьд таарна.
   Метан: гүн давхаргад ≈ 2.3 % (Lindal et al. 1987, «Вояжер-2»-ын радио далдлалт); туйл орчимд метан ≈ 2 дахин бага (Karkoschka & Tomasko 2009; Sromovsky et al. 2014). Манан: Irwin et al. 2022. */
const CH4B = [[486, 0.003, 6], [543, 0.012, 7], [576, 0.008, 6], [597, 0.01, 6], [619, 0.24, 7], [668, 0.06, 8], [703, 0.18, 7], [727, 3.2, 9], [790, 1.1, 9], [842, 0.5, 9], [864, 2.4, 9], [889, 27, 11], [985, 5, 16]];
const kCH4 = (l) => { let k = 0.03 * Math.exp((l - 500) / 55); for (const b of CH4B) k += b[1] * Math.exp(-(((l - b[0]) / b[2]) ** 2)); return k; };
const reflU = (l, u, h) => { const k = kCH4(l); return (1 - h) * (0.08 * Math.pow(450 / l, 4) * Math.exp(-k * u) + 0.72 * Math.exp(-2 * k * u)) + h * 0.5 * Math.exp(-0.05 * k * u); };
// CIE 1931 өнгө тааруулах функцийн Гауссын ойролцоолол (Wyman, Sloan & Shirley 2013) → шугаман sRGB
const cieXYZ = (l) => [1.065 * Math.exp(-0.5 * ((l - 595.8) / 33.33) ** 2) + 0.366 * Math.exp(-0.5 * ((l - 446.8) / 19.44) ** 2), 1.014 * Math.exp(-0.5 * ((Math.log(l) - Math.log(556.3)) / 0.075) ** 2), 1.839 * Math.exp(-0.5 * ((Math.log(l) - Math.log(449.8)) / 0.051) ** 2)];
const specRGB = (fn) => { let X1 = 0, Y1 = 0, Z1 = 0, Xw = 0, Yw = 0, Zw = 0; for (let l = 390; l <= 720; l += 5) { const c = cieXYZ(l), r = fn(l); X1 += c[0] * r; Y1 += c[1] * r; Z1 += c[2] * r; Xw += c[0]; Yw += c[1]; Zw += c[2]; }
  const m = (x, y, z) => [3.2406 * x - 1.5372 * y - 0.4986 * z, -0.9689 * x + 1.8758 * y + 0.0415 * z, 0.0557 * x - 0.204 * y + 1.057 * z], a = m(X1, Y1, Z1), w = m(Xw, Yw, Zw); return a.map((v, i) => clamp(v / w[i], 0, 1)); };
const waveRGB = (l) => { let r = 0, g = 0, b = 0; if (l < 440) { r = (440 - l) / 60; b = 1; } else if (l < 490) { g = (l - 440) / 50; b = 1; } else if (l < 510) { g = 1; b = (510 - l) / 20; } else if (l < 580) { r = (l - 510) / 70; g = 1; } else if (l < 645) { r = 1; g = (645 - l) / 65; } else r = 1;
  const f = l < 420 ? 0.3 + 0.7 * (l - 380) / 40 : l > 700 ? Math.max(0.18, 0.3 + 0.7 * (780 - l) / 80) : 1; return [r * f, g * f, b * f]; };
const FS_CAP = `uniform vec3 uSun; uniform vec3 uLight; uniform vec3 uCol; varying vec3 vN; varying vec3 vP; varying vec3 vO;
void main(){ float s = smoothstep(0.68, 0.95, normalize(vO).y); vec3 Ng = normalize(vN); vec3 Lv = normalize(uSun - vP); float nd = dot(Ng, Lv); float dif = clamp(nd, 0.0, 1.0) * smoothstep(-0.06, 0.08, nd);
  gl_FragColor = vec4(uCol * (uLight * dif + 0.02), s);${SP.GLSL.END}}`;
const UFILT = { vis: [0, 1], 619: [619, 1.5], 727: [727, 6], 889: [889, 20] };
MODES.m08 = { title: "Агаар мандал", scene: { unit: 1e6, sky: { mw: 0.5 }, sun: { pos: [5.5e5, 7e5, 2.7e6], r: 695.7 }, ambient: 0.02 }, make(S, X) {
  const T = S.T, RU = 25.559, FLU = B.uranus.fl, Np = new T.Vector3(0.35, 0.75, 0.56).normalize(), Y = new T.Vector3(0, 1, 0);
  const ura = S.planet("uranus", { r: RU, pole: [Np.x, Np.y, Np.z] });
  const cu = { uSun: { value: new T.Vector3() }, uLight: { value: new T.Color(1, 1, 1) }, uCol: { value: new T.Color(1, 1, 1) } };
  const cap = new T.Mesh(new T.SphereGeometry(1.004, 64, 32), new T.ShaderMaterial({ vertexShader: VS_N, fragmentShader: FS_CAP, uniforms: cu, transparent: true, depthWrite: false })); cap.scale.set(RU, RU * (1 - FLU), RU); cap.renderOrder = 6; ura.tiltG.add(cap); S.lit(cap);
  const Q = new T.Quaternion().setFromUnitVectors(Y, Np), Qi = Q.clone().invert(), cl = new T.Vector3(0, 0.16, 1).normalize().applyQuaternion(Qi), lonC = Math.atan2(cl.z, cl.x);
  const slit = S.line(new Array(15).fill([0, 0, 0]), { color: "#ff9d1c", opacity: 1, parent: ura.tiltG }); slit.material.depthTest = false; slit.renderOrder = 9; slit.frustumCulled = false;
  const mkv = new T.Vector3(), mk = S.mark(() => mkv, "Спектрометрийн завсар", { color: "#ffe08a" });
  let scan = null, nscan = 0, nrec = 0, cvs = null;
  const uCol = (phi) => +X.p.ch4 * 0.75 * (1 - 0.55 * ss(43, 72, Math.abs(phi))), hz = (phi) => clamp(+X.p.haze + 0.25 * ss(43, 72, phi), 0, 0.95);
  const R = (l, phi) => reflU(l, uCol(phi), hz(phi));
  function colors() {
    const f = UFILT[X.p.filt] || UFILT.vis; let ce, cp;
    if (!f[0]) { ce = specRGB((l) => R(l, 0)); cp = specRGB((l) => R(l, 80)); } else { const a = clamp(R(f[0], 0) * f[1], 0, 1), b = clamp(R(f[0], 80) * f[1], 0, 1); ce = [a, a, a]; cp = [b, b, b]; }
    ura.u.uC1.value.setRGB(ce[0], ce[1], ce[2]); ura.u.uC2.value.setRGB(ce[0] * 0.94, ce[1] * 0.95, ce[2] * 0.96); ura.u.uC3.value.setRGB(ce[0] * 1.04, ce[1] * 1.03, ce[2] * 1.02); ura.u.uC4.value.setRGB(ce[0], ce[1], ce[2]); cu.uCol.value.setRGB(cp[0], cp[1], cp[2]);
    ura.u.uAtm.value.setRGB(ce[0], ce[1], ce[2]); ura.u.uGain.value = 0.72; cu.uCol.value.multiplyScalar(0.72); S.V.wake(); return ce;
  }
  function slitPos() { const ph = +X.p.lat * D2R, p = [], w = Math.min(0.5, 0.2 / Math.max(Math.cos(ph), 0.15)); for (let i = 0; i < 15; i++) { const lo = lonC + (i / 14 - 0.5) * 2 * w; p.push([RU * 1.01 * Math.cos(ph) * Math.cos(lo), RU * (1 - FLU) * 1.01 * Math.sin(ph), RU * 1.01 * Math.cos(ph) * Math.sin(lo)]); } setLine(slit, p);
    mkv.set(RU * 1.04 * Math.cos(ph) * Math.cos(lonC), RU * 1.04 * Math.sin(ph), RU * 1.04 * Math.cos(ph) * Math.sin(lonC)).applyQuaternion(Q); mk.set("Спектрометрийн завсар, φ = " + X.p.lat + "°"); }
  function draw() {
    if (!cvs) { const el = S.card("<h5>Туссан гэрлийн спектр</h5><small>цагаан — экватор · шар — завсрын өргөрөг · босоо зураас — CH₄-ийн зурвас</small>"); cvs = document.createElement("canvas"); cvs.width = 300; cvs.height = 120; cvs.style.cssText = "width:100%;max-width:300px;display:block;margin-top:4px;border-radius:4px"; el.append(cvs); }
    const g = cvs.getContext("2d"), W = 300, H = 120, phi = +X.p.lat; g.fillStyle = "#0b1020"; g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x++) { const l = 400 + (x / W) * 600, c = waveRGB(l), r = Math.sqrt(clamp(R(l, phi) / 0.7, 0, 1)); g.fillStyle = "rgb(" + Math.round(c[0] * r * 255) + "," + Math.round(c[1] * r * 255) + "," + Math.round(c[2] * r * 255) + ")"; g.fillRect(x, 0, 1, 26); }
    g.strokeStyle = "rgba(255,255,255,0.25)"; g.lineWidth = 1; g.fillStyle = "#9fb0c8"; g.font = "9px sans-serif"; for (const b of [543, 619, 727, 790, 864, 889]) { const x = ((b - 400) / 600) * W; g.beginPath(); g.moveTo(x + 0.5, 28); g.lineTo(x + 0.5, H - 12); g.stroke(); g.fillText(String(b), x - 9, H - 2); }
    const curve = (ph, col) => { g.strokeStyle = col; g.lineWidth = 1.4; g.beginPath(); for (let x = 0; x <= W; x += 2) { const y = H - 14 - (clamp(R(400 + (x / W) * 600, ph), 0, 0.75) / 0.75) * (H - 46); if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); };
    curve(0, "#ffffff"); if (phi !== 0) curve(phi, "#ffd166");
  }
  function all() { colors(); slitPos(); draw(); }
  const home = (sec) => S.view({ pos: [0, 17, 106], target: [0, 0, 0] }, sec);
  return {
    goal: "Тэнгэрийн ван яагаад цайвар ногоон-цэнхэр вэ? Гаригаас ойсон нарны гэрлийн <b>спектрийг</b> хэмжиж, <b>метан (CH₄)</b>-ы шингээлтийн зурвасуудыг олж, зурвасын гүнээс метаны хэмжээг тооцно. Экватор ба туйлыг харьцуулж, метан ба манан өнгийг хэрхэн өөрчилдгийг туршина.",
    kit: ["Тэнгэрийн ван (өнгийг спектрээс тооцож будна), бөгж", "Завсартай спектрометр (400–1000 нм)", "Нарийн зурвасын шүүлтүүртэй камер: 619, 727, 889 нм", "Метан ба манангийн загвар"],
    theory: "Агаар мандал: ≈ 83 % H₂, ≈ 15 % He, <b>≈ 2.3 % CH₄</b>. Метан улаан ба ойрын хэт улаан туяаг (619, 727, 790, 864, 889 нм) шингээж, хөх-ногоон гэрлийг нэвтрүүлдэг тул үүлнээс ойсон гэрэлд улаан өнгө дутна.<br>Бугер–Ламбертийн хууль: гэрэл метаны u баганыг доош, дээш хоёр удаа туулна — <b>I = I₀·e<sup>−2k(λ)·u</sup></b>. Зурвасын гүн <b>D = 1 − I(619)/I(600)</b>, эндээс u ≈ −ln(1 − D) / (2·Δk).<br>Хүчтэй зурвас (889 нм)-т гэрэл гүн нэвтрэхгүй — зөвхөн өндөрт орших манан, үүл л гэрэлтэж харагдана. Ингэж долгионы урт сонгон <b>өөр өөр гүнийг</b> хардаг.<br>Туйл орчимд метан бага, манан зузаан тул Тэнгэрийн ван туйлаараа цайвар «малгайтай» харагдана. Далайн ван ижил найрлагатай боловч манан нь нимгэн тул илүү хөх.",
    safety: "Тусгалын загвар хялбарчилсан (нэг үүлэн давхарга + жигд манан); шингээлтийн коэффициентүүд бүхэлтгэсэн утга. Манан зурвасын гүнийг бууруулдаг тул зурвасын гүнээс тооцсон метаны багана бодит утгаас <b>бага гарна</b> — энэ бол бодит ажиглалтын ч бэрхшээл. 727, 889 нм-ийн зургийг тодруулсан (×6, ×20).",
    steps: ["«Спектр скан хийх» товчийг дарж экваторын спектрийг ав: аль долгионы уртад гэрэл дутаж байна вэ?", "«Зурвасын гүнийг бүртгэх» товчоор φ = 0° дээр 619 нм зурвасын гүнийг хэмж.", "Завсрыг φ = 30°, 60°, 80° руу шилжүүлэн давт — метаны багана өргөрөгөөс хэрхэн хамаарч байна?", "Метаны хувийг 0 % ба 5 % болгож гаригийн өнгө хэрхэн өөрчлөгдөхийг ажигла.", "Шүүлтүүрийг 889 нм болго: гаригийн аль хэсэг тод харагдаж байна, яагаад?", "Мананг 0.05 (Далайн ван шиг) ба 0.6 болгож өнгийг харьцуул."],
    params: [
      { k: "lat", n: "Завсрын өргөрөг φ", u: "°", min: -30, max: 90, step: 5, v: 0 },
      { k: "ch4", n: "Метан (гүн давхаргад)", u: "%", min: 0, max: 5, step: 0.1, v: 2.3 },
      { k: "haze", n: "Манангийн бүрхэлт", min: 0, max: 0.8, step: 0.05, v: 0.25 },
      { k: "filt", n: "Камерын шүүлтүүр", opts: [["vis", "Харагдах гэрэл (бодит өнгө)"], ["619", "619 нм — сул зурвас"], ["727", "727 нм — дунд зурвас (×6)"], ["889", "889 нм — хүчтэй зурвас (×20)"]], v: "vis" },
    ],
    actions: [{ k: "scan", n: "Спектр скан хийх", icon: "play" }, { k: "rec", n: "Зурвасын гүнийг бүртгэх", pri: true, icon: "plus" }, { k: "home", n: "Гаригийг бүхэлд нь харах", icon: "eye" }],
    chart: { x: "Долгионы урт λ, нм", y: "Тусгал I / F", type: "line", series: [{ n: "Скан A", c: "#2563eb" }, { n: "Скан B", c: "#f59e0b" }] },
    cols: ["φ, °", "CH₄, %", "Манан", "I/F (600 нм)", "I/F (619 нм)", "Гүн D, %", "u, км-амагат"],
    reset() { scan = null; nscan = 0; nrec = 0; all(); home(0); },
    onParam(k) { if (k === "filt") { colors(); X.step(4); } else { all(); if (k === "ch4") X.step(3); if (k === "haze") X.step(5); } },
    onAction(k) {
      if (k === "home") { home(1.2); return; }
      if (k === "scan") { scan = { l: 400, next: 400, s: nscan++ % 2, phi: +X.p.lat }; X.plotSet(scan.s, []); return; }
      const phi = +X.p.lat, n = ++nrec * 9, r6 = R(600, phi) * (1 + 0.008 * nz(n)), r9 = R(619, phi) * (1 + 0.008 * nz(n + 1)), D = 1 - r9 / r6, u = -Math.log(Math.max(1 - D, 1e-3)) / (2 * (kCH4(619) - kCH4(600)));
      X.row([phi, +X.p.ch4, +X.p.haze, +r6.toFixed(3), +r9.toFixed(3), +(D * 100).toFixed(1), +u.toFixed(2)]); X.step(Math.abs(phi) >= 30 ? 2 : 1);
      if (X.rows && X.rows.length >= 4) X.result("<b>619 нм зурвасын гүн экваторт хамгийн их, туйл руу багасна</b> — туйл орчмын дээд давхаргад метан ≈ 2 дахин бага. Улаан гэрлийг метан шингээдэг тул гариг ногоон-цэнхэр; метангүй бол бараг цагаан, метан их бол гүн хөх болно. 889 нм-т метан бараг бүх гэрлийг шингээдэг тул зөвхөн өндрийн манан (туйлын «малгай») ба бөгж л гэрэлтэнэ. Зурвасын гүнээс тооцсон u бодит баганаас (" + (uCol(0)).toFixed(2) + " км-амагат) бага гарч байгаа нь манангийн нөлөө.");
    },
    tick(dt) { if (!scan) return; scan.l += 150 * dt; while (scan.next <= Math.min(scan.l, 1000)) { X.plot(scan.s, scan.next, R(scan.next, scan.phi) * (1 + 0.006 * nz(scan.next + scan.s * 7))); scan.next += 5; } if (scan.l >= 1000) { scan = null; X.step(0); } },
    read() { const phi = +X.p.lat, c = specRGB((l) => R(l, phi)); return [["Метаны багана u (φ)", uCol(phi).toFixed(2), "км-амагат"], ["I/F @ 550 нм", R(550, phi).toFixed(3)], ["I/F @ 619 нм", R(619, phi).toFixed(3)], ["I/F @ 727 нм", R(727, phi).toFixed(3)], ["I/F @ 889 нм", R(889, phi).toFixed(3)], ["Өнгө (R, G, B)", c.map((v) => Math.round(Math.pow(v, 1 / 2.2) * 255)).join(", ")]]; },
    busy: () => !!scan,
    snap: () => ({}), load() {},
    dispose() { cvs = null; },
  };
} };

/* ======================= m09 — Далайн ван: салхи ба шуурга (үүл мөрдөх) =======================
   «Вояжер-2» (1989): бүсийн салхины профайл u(φ) ≈ −398 + 0.188·φ² − 1.2×10⁻⁵·φ⁴ м/с (Sromovsky et al. 1993-ын олон гишүүнт ойролцоолол; φ градусаар, + нь зүүн тийш).
   Дотоод (радио) эргэлтийн үе 16.11 ц. Их хар толбо: 22° ө.ө., ≈ 13 000 × 6 600 км, үе ≈ 18.3 ц; «Скутер» 42° ө.ө., ≈ 16.8 ц; Хар толбо-2 55° ө.ө., ≈ 16.0 ц (Smith et al. 1989, Science 246). */
const NEP = { R: 24764, rot: 16.11 };
const nepU = (la) => -398 + 0.188 * la * la - 1.2e-5 * la ** 4;
const NFEAT = { cl: ["Өргөрөгийн үүл (гулсуураар)", null], gds: ["Их хар толбо (22° ө.ө.)", -22], sc: ["«Скутер» үүл (42° ө.ө.)", -42], d2: ["Хар толбо-2 (55° ө.ө.)", -55] };
MODES.m09 = { title: "Салхи ба шуурга", scene: { unit: 1e6, clock: { rate: 0, show: true }, sky: { mw: 0.5 }, sun: { pos: [-1.9e6, 0.2e6, 4.0e6], r: 695.7 }, ambient: 0.02 }, make(S, X) {
  const T = S.T, RN = NEP.R / 1e3, nep = S.planet("neptune", { r: RN, pole: [0, 1, 0] }); S.planet("triton", { r: 1.3534, parent: nep, pos: [-290, 90, -170] });
  const gt = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, "#fff"); gr.addColorStop(0.55, "#ddd"); gr.addColorStop(1, "#000"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const tx = new T.CanvasTexture(c); S.onDispose(() => tx.dispose()); return tx; })();
  const disc = new T.CircleGeometry(1, 32), mx = new T.Matrix4();
  function patch(piv, lat, a, b, color, op) { const ph = lat * D2R, m = new T.Mesh(disc, new T.MeshLambertMaterial({ color: S.col(color), alphaMap: gt, transparent: true, opacity: op, depthWrite: false })); m.position.set(RN * 1.003 * Math.cos(ph), RN * 1.003 * Math.sin(ph), 0);
    mx.makeBasis(new T.Vector3(0, 0, -1), new T.Vector3(-Math.sin(ph), Math.cos(ph), 0), new T.Vector3(Math.cos(ph), Math.sin(ph), 0)); m.quaternion.setFromRotationMatrix(mx); m.scale.set(a, b, 1); m.renderOrder = 6; piv.add(m); return m; }
  const piv = {}; for (const k of ["gds", "sc", "d2", "cl"]) { piv[k] = new T.Group(); nep.tiltG.add(piv[k]); }
  patch(piv.gds, -22, 6.5, 3.3, "#07123a", 0.85); patch(piv.gds, -29.5, 3.6, 0.55, "#f4f8ff", 0.9); patch(piv.sc, -42, 1.7, 0.8, "#f4f8ff", 0.95); patch(piv.d2, -55, 2.3, 1.6, "#0a1640", 0.8); patch(piv.d2, -55, 0.7, 0.45, "#f4f8ff", 0.9);
  let cloud = patch(piv.cl, 0, 1.6, 0.55, "#ffffff", 0.95); const halo = dots(S, 1, { size: 13, parent: piv.cl, gain: 0.9 }); halo.col[0] = 1; halo.col[1] = 0.8; halo.col[2] = 0.25;
  const mer = []; for (let i = 0; i <= 32; i++) { const la = (-80 + i * 5) * D2R; mer.push([Math.cos(la) * 1.003, Math.sin(la) * 1.003, 0]); } S.line(mer, { color: "#ffffff", opacity: 0.55, parent: nep.mesh });
  const mkv = new T.Vector3(), mkm = new T.Vector3(); const mkOn = [true, true]; S.mark(() => (mkOn[0] ? mkv : null), "Мөрдөж буй үүл", { color: "#ffe08a" }); S.mark(() => (mkOn[1] ? mkm : null), "Тулгуур голдол (дотоод эргэлт)", { color: "#dfe8ff" });
  const OM = TAU / NEP.rot;   // рад/цаг
  let t = 0, tOff = 0, lam = 0, lat = -10, meas = null, nrow = 0; const L0 = { gds: 0.6, sc: 2.2, d2: 4.0 }, FL = { gds: -22, sc: -42, d2: -55 };
  const drift = (la) => (nepU(la) * 3.6) / (NEP.R * Math.cos(la * D2R));   // рад/цаг (дотоод эргэлттэй харьцангуй)
  const fLon = (k) => L0[k] + drift(FL[k]) * t;
  function setLat() { const f = X.p.feat; lat = f === "cl" ? +X.p.lat : FL[f]; piv.cl.remove(cloud); cloud.material.dispose(); cloud = patch(piv.cl, lat, 1.6, 0.55, "#ffffff", f === "cl" ? 0.95 : 0); const ph = lat * D2R; halo.pos[0] = RN * 1.012 * Math.cos(ph); halo.pos[1] = RN * 1.012 * Math.sin(ph); halo.pos[2] = 0; halo.commit(); lam = f === "cl" ? 0 : fLon(f); meas = null; }
  function place() { const sp = -Math.PI / 2 + OM * (t - tOff); nep.spin(sp); for (const k of ["gds", "sc", "d2"]) piv[k].rotation.y = sp + fLon(k); piv.cl.rotation.y = sp + lam; const ph = lat * D2R, a = sp + lam;
    mkv.set(RN * 1.07 * Math.cos(ph) * Math.cos(a), RN * 1.07 * Math.sin(ph), -RN * 1.07 * Math.cos(ph) * Math.sin(a)); mkm.set(RN * 1.05 * Math.cos(sp) * 0.94, RN * 0.36, -RN * 1.05 * Math.sin(sp) * 0.94);
    const cam = S.V.camera.position, rp = S.root.position, vis = (v) => (v.x * (cam.x - rp.x) + v.y * (cam.y - rp.y) + v.z * (cam.z - rp.z) > RN * RN); mkOn[0] = vis(mkv); mkOn[1] = vis(mkm); }
  const home = (sec) => S.view({ pos: [22, -36, 94], target: [0, -2, 0] }, sec);
  S.clock.text = () => "Хугацаа: " + t.toFixed(1) + " ц (" + (t / NEP.rot).toFixed(2) + " эргэлт)";
  return {
    goal: "Далайн ван Нарнаас Дэлхийгээс 900 дахин бага энерги авдаг атлаа <b>Нарны аймгийн хамгийн хүчтэй салхитай</b>. «Вояжер-2»-ын аргаар үүлийг хэд хэдэн эргэлтийн турш мөрдөж, гаригийн дотоод эргэлтээс хэр хоцорч/түрүүлж байгаагаас <b>өргөрөг бүрийн салхины хурдыг</b> хэмжинэ.",
    kit: ["Далайн ван: Их хар толбо, «Скутер», Хар толбо-2 (1989 оны байдал)", "Тулгуур голдол — дотоод (радио) эргэлт 16.11 ц", "Мөрдөх үүл (шар цэгээр тэмдэглэсэн)", "Уртраг, хугацаа хэмжигч"],
    theory: "Гаригийн <b>дотоод эргэлтийн үе</b> (соронзон орны радио долгионоор хэмжсэн) T₀ = 16.11 ц. Үүл T ≠ T₀ үеэр эргэж байвал агаар мандал дотоод хэсэгтэй харьцангуй хөдөлж байна гэсэн үг — энэ бол салхи.<br>Δt хугацаанд үүл тулгуур голдлоос Δλ өнцгөөр шилжвэл: <b>u = Δλ·(π/180)·R·cos φ / Δt</b>, R = 24 764 км. Δλ < 0 — баруун тийш (эргэлтийн эсрэг) салхи.<br>«Вояжер-2»: экваторт <b>≈ −400 м/с</b> (баруун тийш), 50° орчимд тэг, 70° ө.ө.-т ≈ +250 м/с. Их хар толбоны орчим салхи 2 000 км/ц-д хүрнэ — дууны хурдтай ойролцоо.<br>Яагаад ийм хүчтэй вэ? Агаар мандал маш хүйтэн, зуурамтгай чанар бага тул үрэлт бараг үгүй; хөдөлгөгч нь гаригийн <b>дотоод дулаан</b>.",
    safety: "Салхины профайл — «Вояжер-2»-ын хэмжилтийн олон гишүүнт ойролцоолол (±75°-ын дотор хүчинтэй). Шуурганы толбуудыг 1989 оны байдлаар, энгийн зууван толбоор дүрсэлсэн (Их хар толбо 1994 онд алга болсон). Гаригийн тэнхлэгийн хазайлтыг (28°) үзүүлээгүй. Ажиглалт эхлэхэд тулгуур голдол камерын өмнө ирж «үсэрнэ».",
    steps: ["Гаригийг ажигла: толбууд дотоод эргэлтээс (цагаан голдол) хоцорч баруун тийш гулсаж байна уу?", "Өргөрөг φ-г сонгож «Ажиглалт эхлүүлэх» дар: үүл голдол дээрээс гараад N эргэлтийн дараа шилжилт Δλ бүртгэгдэнэ.", "φ = 0°, ±20°, ±40°, −60°, −70°-д давтаж графикт u(φ) профайлыг гарга.", "Салхи тэг болох өргөрөг, чиглэл солигдох цэгийг ол.", "«Ажиглах биет»-ээс Их хар толбо, «Скутер», Хар толбо-2-ыг сонгон үеийг нь хэмж: аль нь гаригийг хамгийн хурдан тойрдог вэ?"],
    params: [
      { k: "feat", n: "Ажиглах биет", opts: Object.keys(NFEAT).map((k) => [k, NFEAT[k][0]]), v: "cl" },
      { k: "lat", n: "Үүлний өргөрөг φ", u: "°", min: -75, max: 75, step: 5, v: -10 },
      { k: "nrot", n: "Ажиглалтын хугацаа", opts: [[1, "1 эргэлт (16.1 ц)"], [2, "2 эргэлт"], [4, "4 эргэлт"]], v: 1 },
      { k: "rate", n: "Цагийн хурд", opts: RATE([4, 1, 16, 0], (v) => v + " цаг/с"), v: 4 },
    ],
    actions: [{ k: "go", n: "Ажиглалт эхлүүлэх", pri: true, icon: "timer" }, { k: "home", n: "Гаригийг бүхэлд нь харах", icon: "eye" }],
    chart: { x: "Өргөрөг φ, °", y: "Салхины хурд u, м/с (+ зүүн тийш)", type: "scatter", series: [{ n: "Үүл мөрдөлт", c: "#2563eb" }, { n: "Томоохон шуурга", c: "#e11d48" }] },
    cols: ["Биет", "φ, °", "Δt, ц", "Шилжилт Δλ, °", "Салхи u, м/с", "Үүлний үе, ц"],
    reset() { t = 0; tOff = 0; nrow = 0; setLat(); place(); home(0); },
    onParam(k) { if (k === "feat" || k === "lat") { if (k === "feat" && X.p.feat !== "cl") X.setParam("lat", FL[X.p.feat]); setLat(); place(); } },
    onAction(k) {
      if (k === "home") { home(1.2); return; }
      if (!+X.p.rate) X.setParam("rate", 4);
      if (X.p.feat === "cl") { tOff = t; lam = 0; } else { lam = fLon(X.p.feat); tOff = t + lam / OM; }   // ажиглах биет камерын өмнө ирж эхэлнэ
      meas = { t0: t, lam0: lam, dur: +X.p.nrot * NEP.rot }; X.note("Ажиглалт: " + X.p.nrot + " эргэлт…"); X.step(1); place();
    },
    tick(dt) {
      const dd = dt * (+X.p.rate || 0); if (dd <= 0) { place(); return; } t += dd; lam += drift(lat) * dd;
      if (meas && t - meas.t0 >= meas.dur) { const meas0 = meas.lam0, over = t - meas.t0 - meas.dur, n = ++nrow * 7, dl = (lam - drift(lat) * over - meas.lam0) * R2D + 0.4 * nz(n), Dt = meas.dur, u = (dl * D2R * NEP.R * Math.cos(lat * D2R)) / Dt / 3.6, Tc = 360 / (360 / NEP.rot + dl / Dt), f = X.p.feat;
        X.row([f === "cl" ? "үүл" : NFEAT[f][0], lat, +Dt.toFixed(1), +dl.toFixed(1), Math.round(u), +Tc.toFixed(2)]); X.plot(f === "cl" ? 0 : 1, lat, u); meas = null; X.step(f === "cl" ? 2 : 4);
        // ажиглалт дуусахад яг N эргэлтийн агшинд зогсооно: үүл/толбо камерын өмнө, тулгуур голдлоос Δλ-аар шилжсэн нь харагдана (хэт их шилжсэн бол хоёуланг нь кадрт багтаана)
        t -= over; lam -= drift(lat) * over; { const w = (lam - meas0) - TAU * Math.round((lam - meas0) / TAU); if (Math.abs(w) > 1.3) tOff += w / 2 / OM; } X.setParam("rate", 0); X.note("Ажиглалт дууслаа: Δλ = " + dl.toFixed(1) + "°. Цагийн хурдыг сонгож эсвэл дахин ажиглаж үргэлжлүүл.");
        if (X.rows && X.rows.length >= 5) { X.step(3); X.result("<b>Экватор орчимд салхи баруун тийш ≈ 400 м/с (≈ 1 400 км/ц)</b> — гаригийн эргэлтийн эсрэг; өргөрөг өсөхөд сулран ≈ 50° орчимд тэг болж, 70° ө.ө.-т зүүн тийш ≈ 250 м/с болно. Их хар толбо дотоод эргэлтээс эргэлт бүрд ≈ 40°-аар хоцорч 18.3 цагт нэг тойрдог. Харьцуулбал: Далайн вангийн агаар мандлын дууны хурд ≈ 560 м/с, Дэлхийн хамгийн хүчтэй хар салхи ≈ 90 м/с. Нарны гэрэл бага ч үрэлт бараг үгүй, дотоод дулаан ихтэй тул салхи ингэж хурдасдаг."); } }
      place();
    },
    read() { const u = nepU(lat); return [["Өргөрөг φ", lat, "°"], ["Үүлний шилжилт Δλ", meas ? ((lam - meas.lam0) * R2D).toFixed(1) : "—", "°"], ["Ажиглалт", meas ? Math.round(((t - meas.t0) / meas.dur) * 100) + " %" : "—"], ["Энэ өргөрөгийн тойрог", fmt.num(TAU * NEP.R * Math.cos(lat * D2R), 4), "км"], ["Дууны хурд (H₂, 60 K)", "≈ 560", "м/с"], ["Салхи / дууны хурд", meas ? "…" : (Math.abs(u) / 560).toFixed(2)]]; },
    busy: () => !!meas,
    snap: () => ({ t }), load(s) { if (Number.isFinite(s.t)) { t = s.t; place(); } },
  };
} };

/* ======================= m10 — Далайн ван: температур (дулааны цацрал ба дотоод дулаан) =======================
   «Вояжер» IRIS: үр дүнтэй температур T_eff ба Бондын альбедо A — Далайн ван 59.3 K, 0.290 (Pearl & Conrath 1991); Тэнгэрийн ван 59.1 K, 0.300 (Pearl et al. 1990);
   Санчир 95.0 K, 0.342 (Hanel et al. 1983); Бархасбадь 124.4 K, 0.343 (Hanel et al. 1981). Нарны тогтмол 1361 Вт/м². Планкийн хууль, Вин: λ_max·T = 2897.8 мкм·K. */
const GIANTS = { neptune: [30.07, 0.29, 59.3, "#4f77e6"], uranus: [19.19, 0.3, 59.1, "#22b8c4"], saturn: [9.537, 0.342, 95.0, "#d8a94a"], jupiter: [5.203, 0.343, 124.4, "#c0623a"] }, GK = Object.keys(GIANTS);
const planckF = (l, Tk) => (3.7418e8 / Math.pow(l, 5) / (Math.exp(14387.8 / (l * Tk)) - 1)) * 1e3;   // π·B_λ, мВт/(м²·мкм); λ мкм
const FS_IR = `uniform float uT; varying vec3 vN; varying vec3 vP; varying vec3 vO;
vec3 ramp(float x){ x = clamp(x, 0.0, 1.0); vec3 c = mix(vec3(0.02, 0.0, 0.08), vec3(0.3, 0.03, 0.42), smoothstep(0.0, 0.3, x)); c = mix(c, vec3(0.95, 0.2, 0.1), smoothstep(0.25, 0.55, x)); c = mix(c, vec3(1.0, 0.75, 0.1), smoothstep(0.5, 0.8, x)); return mix(c, vec3(1.0, 1.0, 0.85), smoothstep(0.8, 1.0, x)); }
void main(){ float mu = max(dot(normalize(vN), normalize(-vP)), 0.0); float y = normalize(vO).y; float tt = uT * (1.0 + 0.035 * sin(y * 16.0) + 0.02 * sin(y * 41.0 + 1.3)) * (0.9 + 0.1 * pow(mu, 0.3));
  gl_FragColor = vec4(ramp((tt - 35.0) / 100.0) * (0.3 + 0.7 * mu), 1.0);${SP.GLSL.END}}`;
MODES.m10 = { title: "Температур", scene: { unit: 1e6, sky: { mw: 0.5 }, ambient: 0.02 }, make(S, X) {
  const T = S.T, AUU = 149597.87, SD = new T.Vector3(-0.42, 0.22, 0.88).normalize();
  const sun = S.star({ k: "sun", n: "Нар", r: 695.7, pos: [SD.x * 4.5e6, SD.y * 4.5e6, SD.z * 4.5e6], temp: 5772, corona: false });
  const iu = { uT: { value: 59 } }, ir = new T.Mesh(new T.SphereGeometry(1.004, 64, 32), new T.ShaderMaterial({ vertexShader: VS_N, fragmentShader: FS_IR, uniforms: iu })); ir.visible = false;
  const cg = craft(S, true); S.root.add(cg); const Pc = new T.Vector3(), Pt = new T.Vector3(); S.target({ k: "voy", n: "«Вояжер-2» — хэт улаан туяаны спектрометр (томруулсан)", pos: Pc, r: 3 });
  const beam = S.beam([0, 0, 0], [1, 0, 0], { color: "#ff7a59", r: 0.06, k: 1.3, opacity: 0.55 });
  let body = null, key = "", scan = null, pend = false, nrec = 0; const peak = {}, done = new Set();
  function build() {
    key = GIANTS[X.p.pl] ? X.p.pl : "neptune"; if (body) { ir.parent?.remove(ir); body.remove(); } const d = GIANTS[key];
    body = S.planet(key, { r: B[key].r / 1e3, pole: [0.25, 0.94, 0.2] }); sun.pos.copy(SD).multiplyScalar(d[0] * AUU); const r = body.r, fl = B[key].fl || 0; ir.scale.set(r, r * (1 - fl), r); body.tiltG.add(ir); iu.uT.value = d[2];
    Pc.set(r * 1.55, r * 0.55, r * 0.45); cg.position.copy(Pc); cg.scale.setScalar(r * 0.05); cg.lookAt(0, 0, 0); cg.rotateX(Math.PI / 2); Pt.copy(Pc).multiplyScalar(0.585); beam.set(Pc, Pt); beam.obj.scale.x = beam.obj.scale.z = r * 0.004; filt(); home(0);
  }
  function filt() { const on = X.p.filt === "ir"; ir.visible = on; if (body.ring) body.ring.material.uniforms.uOp.value = on ? 0.25 : 1; S.V.wake(); }
  const home = (sec) => { const r = body.r, w = Math.max((body.rExt || r) * 2.5, r * 4.3); S.frame({ center: [r * 0.4, 0, 0], w, h: r * 2.9, dir: [0.25, 0.2, 1] }, sec); };
  const fluxes = (k, Tk) => { const d = GIANTS[k], em = C.sigma * Tk ** 4, ab = (1361 / (d[0] * d[0])) * (1 - d[1]) / 4; return { em, ab, ratio: em / ab }; };
  function record() { const p = peak[key]; if (!p) return; const Tk = 2897.8 / p, f = fluxes(key, Tk), d = GIANTS[key]; X.row([B[key].n, d[0], +p.toFixed(1), +Tk.toFixed(1), +f.em.toFixed(f.em < 1 ? 3 : 2), +f.ab.toFixed(f.ab < 1 ? 3 : 2), +f.ratio.toFixed(2)]); X.step(2);
    done.add(key); if (done.has("neptune") && done.has("uranus")) { X.step(4); X.result("<b>Далайн ван Нарнаас авснаасаа ≈ 2.6 дахин их дулаан цацруулдаг.</b> Тэнгэрийн ван Нарнаас 1.5 дахин ойр атлаа бараг ижил температуртай (≈ 59 K): түүний харьцаа ≈ 1.06 — дотоод дулаан бараг үгүй. Далайн ван (мөн Бархасбадь ≈ 1.7, Санчир ≈ 1.8) үүссэн цагийнхаа дулааныг аажим агшиж одоо ч ялгаруулсаар байна. Энэ дотоод дулаан нь Далайн вангийн хүчтэй салхи, шуургыг тэжээдэг; Тэнгэрийн ван яагаад «хүйтэн» болох нь одоо ч тайлагдаагүй."); } else if (X.rows && X.rows.length >= 1) X.step(3); }
  return {
    goal: "Далайн ван Нарнаас 30 а.н. зайд — нарны гэрэл Дэлхийнхээс 900 дахин сул. Гэтэл тооцоолсноос дулаан! «Вояжер-2»-ын хэт улаан туяаны спектрометрээр <b>гаригийн дулааны цацралын спектрийг</b> хэмжиж, Вины хуулиар <b>температурыг</b> олоод, цацруулж буй энергийг Нарнаас шингээсэнтэй харьцуулан <b>дотоод дулааны эх үүсвэр</b>ийг илрүүлнэ.",
    kit: ["«Вояжер-2» — хэт улаан туяаны спектрометр IRIS (загвар)", "Дулааны камер (хуурамч өнгө)", "Аварга гаригууд: Далайн ван, Тэнгэрийн ван, Санчир, Бархасбадь", "Энергийн балансын тооцоолуур"],
    theory: "Биет бүр температураасаа хамаарсан дулааны цацрал гаргана (Планкийн хууль). Спектрийн оргил: <b>λ<sub>max</sub> = 2898 / T</b> мкм (Вины хууль) — 59 K-д ≈ 49 мкм (алсын хэт улаан туяа).<br>Нийт цацруулах урсгал: <b>F<sub>гарах</sub> = σT⁴</b>, σ = 5.67×10⁻⁸ Вт/(м²·K⁴).<br>Нарнаас шингээх дундаж урсгал: <b>F<sub>орох</sub> = S₀(1 − A) / (4a²)</b>; S₀ = 1361 Вт/м², a — зай (а.н.), A — Бондын альбедо; 4 — бөмбөрцгийн гадарга дугуй огтлолоос 4 дахин их.<br>Зөвхөн Нарны гэрлээр халсан бол F<sub>гарах</sub> = F<sub>орох</sub>, T<sub>тэнцвэр</sub> = [S₀(1 − A)/(4σa²)]<sup>1/4</sup> — Далайн ванд 46.6 K. Хэмжсэн T үүнээс өндөр бол гариг <b>өөрийн дотоод дулаантай</b>.",
    safety: "Гаригийг бүх чиглэлд жигд цацруулдаг хар биет гэж авсан (бодит спектрт H₂-ын шингээлтийн өргөн зурвас бий). Дулааны камерын өнгө хуурамч: тод шар — дулаан, хар ягаан — хүйтэн; зурвасын ялгааг тодруулсан. Хөлгийг томруулсан. Багажийн шуугиан ≈ 1 % тул T ±1 K нарийвчлалтай гарна.",
    steps: ["«Камер»-ыг «Дулааны хэт улаан туяа» болго: шөнийн тал ч адилхан гэрэлтэж байгааг ажигла — энэ бол гаригийн өөрийн цацрал.", "«Спектрийг скан хийх» дарж Далайн вангийн дулааны спектрийг ав; оргил хаана байна?", "«Оргилыг бүртгэх»: λ<sub>max</sub> → T → F<sub>гарах</sub> / F<sub>орох</sub> харьцаа хүснэгтэд орно.", "Гаригийг Тэнгэрийн ван болгож давт. Аль нь Наранд ойр вэ? Аль нь дулаан бэ?", "Санчир, Бархасбадийг нэмж хэмжээд дөрвөн гаригийн харьцааг жиш."],
    params: [
      { k: "pl", n: "Гариг", opts: GK.map((k) => [k, B[k].n + " (" + GIANTS[k][0] + " а.н.)"]), v: "neptune" },
      { k: "filt", n: "Камер", opts: [["vis", "Харагдах гэрэл"], ["ir", "Дулааны хэт улаан туяа"]], v: "vis" },
      { k: "lam", n: "Спектрометрийн долгионы урт λ", u: "мкм", min: 5, max: 300, step: 1, v: 100 },
    ],
    actions: [{ k: "scan", n: "Спектрийг скан хийх", icon: "play" }, { k: "rec", n: "Оргилыг бүртгэх", pri: true, icon: "plus" }, { k: "home", n: "Гаригийг харах", icon: "eye" }],
    chart: { x: "Долгионы урт λ, мкм", y: "Спектрийн урсгал, мВт/(м²·мкм)", type: "line", logy: true, series: GK.map((k) => ({ n: B[k].n, c: GIANTS[k][3] })) },
    cols: ["Гариг", "a, а.н.", "λ_max, мкм", "T = 2898/λ_max, K", "F гарах, Вт/м²", "F орох, Вт/м²", "Харьцаа"],
    reset() { scan = null; pend = false; nrec = 0; for (const k of GK) delete peak[k]; done.clear(); build(); },
    onParam(k) { if (k === "pl") { scan = null; pend = false; build(); } else if (k === "filt") { filt(); X.step(0); } },
    onAction(k) {
      if (k === "home") { home(1.2); return; }
      if (k === "scan") { scan = { x: 0, next: 0, k: key, pts: [], s: GK.indexOf(key), id: ++nrec, pk: planckF(2897.8 / GIANTS[key][2], GIANTS[key][2]) }; X.plotSet(scan.s, []); return; }
      if (scan) { pend = true; X.note("Скан дуусмагц оргилыг бүртгэнэ."); return; } if (!peak[key]) { X.note("Эхлээд «Спектрийг скан хийх» товчийг дарна уу."); return; } record();
    },
    tick(dt) {
      if (!scan) return; scan.x += dt / 4; const NS = 64;
      while (scan.next <= Math.min(scan.x, 1) * NS) { const l = 5 * Math.pow(60, scan.next / NS), v = planckF(l, GIANTS[scan.k][2]) * (1 + 0.01 * nz(scan.next * 3 + scan.id * 31)); scan.pts.push([l, v]); if (v > 0.02 * scan.pk) X.plot(scan.s, +l.toFixed(1), v); scan.next++; }
      const lv = Math.round(5 * Math.pow(60, Math.min(scan.x, 1))); if (lv !== +X.p.lam) X.setParam("lam", clamp(lv, 5, 300));
      if (scan.x >= 1) { let im = 1; for (let i = 1; i < scan.pts.length - 1; i++) if (scan.pts[i][1] > scan.pts[im][1]) im = i; const a = scan.pts[im - 1], b = scan.pts[im], c = scan.pts[im + 1], x1 = Math.log(a[0]), x2 = Math.log(b[0]), x3 = Math.log(c[0]), dn = (x1 - x2) * (x1 - x3) * (x2 - x3), A = (x3 * (b[1] - a[1]) + x2 * (a[1] - c[1]) + x1 * (c[1] - b[1])) / dn, Bq = (x3 * x3 * (a[1] - b[1]) + x2 * x2 * (c[1] - a[1]) + x1 * x1 * (b[1] - c[1])) / dn;
        peak[scan.k] = A < 0 ? Math.exp(-Bq / (2 * A)) : b[0]; scan = null; X.step(1); if (pend) { pend = false; record(); } }
    },
    read() { const d = GIANTS[key], l = +X.p.lam, p = peak[key], Teq = Math.pow((1361 * (1 - d[1])) / (4 * C.sigma * d[0] * d[0]), 0.25); return [["Нарны урсгал энд", (1361 / (d[0] * d[0])).toFixed(2), "Вт/м²"], ["Дохио (λ = " + l + " мкм)", fmt.num(planckF(l, d[2]), 3), "мВт/(м²·мкм)"], ["Сканы оргил λ_max", p ? p.toFixed(1) : "—", "мкм"], ["T (Вин)", p ? (2897.8 / p).toFixed(1) : "—", "K"], ["T тэнцвэр (зөвхөн Нар)", Teq.toFixed(1), "K"], ["Бондын альбедо A", d[1]]]; },
    busy: () => !!scan,
    snap: () => ({}), load() {},
  };
} };

/* ======================= m11 — Далайн ван: агаар мандал (радио далдлалт → өндрийн масштаб, найрлага) =======================
   «Вояжер-2» 1989.08.25: радио дохио (S 2.3 ГГц, X 8.4 ГГц) агаар мандлаар хугарч Дэлхийд ирсэн (Lindal 1992, AJ 103, 967; Tyler et al. 1989).
   Хугарлын өнцөг (изотерм давхарга): α(z) = ν(z)·√(2πR/H), ν = ν₀·e^(−z/H). H₂/He-ийн радио хугарал (амагат тутам): 1.36×10⁻⁴ / 0.35×10⁻⁴.
   He-ийн моль хувь 0.19 ± 0.03 (Conrath et al. 1991, IRIS + радио далдлалт). Стратосферийн доод хэсгийг T = 60 K изотерм гэж авсан (хялбарчлал); g = 11.15 м/с². D = 8000 км — загварын утга. */
const NA_ = { R: 24764, g: 11.15, T: 60, D: 8000, mu: 0.81 * 2.016 + 0.19 * 4.003 }, NGAS = { h2: ["Цэвэр H₂ (μ = 2.02)", 2.016], h2he: ["H₂ 81 % + He 19 % (μ = 2.39)", 2.394], he: ["Цэвэр He (μ = 4.00)", 4.003], ch4: ["Метан CH₄ (μ = 16.0)", 16.04], n2: ["Азот N₂ (μ = 28.0)", 28.01] };
const hScale = (mu) => (C.k * NA_.T) / (mu * 1.66054e-27 * NA_.g) / 1e3;   // км
MODES.m11 = { title: "Агаар мандал", scene: { unit: 1e3, sky: { mw: 0.5 }, sun: { pos: [4.0e9, 1.6e9, 1.6e9], r: 695700 }, ambient: 0.02, nearMax: 20 }, make(S, X) {
  const T = S.T, R = NA_.R, H = hScale(NA_.mu), NU0 = 1.168e-4 * (1e5 / (C.k * NA_.T)) / 2.6868e25, KA = Math.sqrt((TAU * R) / H);
  const nep = S.planet("neptune", { r: R, pole: [0, 1, 0] }), cg = craft(S, true); cg.scale.setScalar(110); cg.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(1, 0.05, 0).normalize()); S.root.add(cg);
  const Pc = new T.Vector3(), Pt = new T.Vector3(), Pe = new T.Vector3(), mkE = new T.Vector3(); S.target({ k: "voy", n: "«Вояжер-2» (томруулсан)", pos: Pc, r: 500 }); S.target({ k: "limb", n: "Цацраг агаар мандлыг шүргэх цэг", pos: Pt, r: 400, dir: [0, 0.1, 1] });
  const b1 = S.beam([0, 0, 0], [1, 0, 0], { color: "#7dffb0", r: 18, k: 1.4, opacity: 0.8 }), b2 = S.beam([0, 0, 0], [1, 0, 0], { color: "#7dffb0", r: 18, k: 1.4, opacity: 0.8 });
  const geoL = S.line([[0, 0, 0], [1, 0, 0]], { color: "#ffffff", opacity: 0.35 }); geoL.frustumCulled = false;
  const mT = S.mark(() => Pt, "", { color: "#b8ffd0" }); S.mark(() => mkE, "Дэлхий рүү →", { color: "#b8ffd0" });
  let run = null, nrec = 0; const pts = [];
  const alpha = (z) => NU0 * Math.exp(-z / H) * KA, sig = (a) => 1 / (1 + (NA_.D * a) / H);
  function geom() { const z = +X.p.z, a = alpha(z); Pt.set(0, R + z, 0); Pc.set(-NA_.D, R + z - NA_.D * Math.tan(a), 0); Pe.set(9000, R + z, 0); mkE.set(8200, R + z + 250, 0); cg.position.copy(Pc); b1.set(Pc, Pt); b2.set(Pt, Pe);
    const s = Math.sqrt(sig(a)); b1.mat.opacity = b2.mat.opacity = 0.12 + 0.7 * s; setLine(geoL, [[Pc.x, Pc.y, 0], [9000, Pc.y + (NA_.D + 9000) * Math.tan(a), 0]]); mT.set("z = " + z + " км · α = " + (a * 1e3).toFixed(a > 1e-3 ? 2 : 3) + " мрад"); S.V.wake(); }
  function theory() { const g = NGAS[X.p.gas] || NGAS.h2, Hg = hScale(g[1]), y0 = Math.log(alpha(0) * 1e3); X.plotSet(1, [[0, y0], [Math.min(200, 9 * Hg), y0 - Math.min(200, 9 * Hg) / Hg]]); }
  const home = (sec) => S.frame({ center: [-2600, R + 150, 0], w: 12500, h: 5200, dir: [0, 0.04, 1] }, sec);
  return {
    goal: "1989 онд «Вояжер-2» Далайн вангийн ард орж, радио дохио нь <b>агаар мандлаар нэвтрэн хугарч</b> Дэлхийд ирсэн. Энэ туршилтыг давтаж, цацрагийн хугарлын өнцөг өндрөөс хэрхэн хамаарахыг хэмжээд, <b>өндрийн масштаб H</b>-ийг олж, эндээс агаар мандал ямар хийнээс тогтдогийг (дундаж молийн масс μ) тодорхойлно.",
    kit: ["«Вояжер-2» — 3.7 м антенн, S ба X зурвасын дамжуулагч (загвар)", "Дэлхий дээрх 70 м-ийн хүлээн авагч (чиглэл)", "Доплерийн давтамж хэмжигч → хугарлын өнцөг α", "Найрлагын онолын шулуун (сонгосон хийгээр)"],
    theory: "Хийн нягт өндрөөр экспоненциал буурна: <b>n(z) = n₀·e<sup>−z/H</sup></b>, өндрийн масштаб <b>H = kT / (μ·m<sub>u</sub>·g)</b>.<br>Радио цацраг нягт давхарга руу нугарна; хугарлын өнцөг <b>α(z) ≈ ν(z)·√(2πR/H)</b>, ν = n − 1 ∝ нягт. Тэгэхээр ln α нь z-ээс шугаман хамаарна: <b>налалт = −1/H</b>.<br>T-г хэт улаан туяаны хэмжилтээс мэдвэл (≈ 60 K): <b>μ = kT / (H·m<sub>u</sub>·g)</b>. H₂ (μ = 2.02) ба He (μ = 4.00)-ийн холимогт He-ийн моль хувь x = (μ − 2.016) / 1.987.<br>Саармаг хийн хугарал давтамжаас хамаардаггүй — S ба X зурвас ижил α өгнө (ионосферт бол α ∝ 1/f²).<br>Цацраг сарнихаас гадна хугарлаас болж «тархаж» сулардаг: I/I₀ ≈ 1 / (1 + D·α/H).",
    safety: "Давхаргыг изотерм (T = 60 K) гэж хялбарчилсан — бодит хэмжилтэд T(z)-г Абелийн хувиргалтаар сэргээдэг. Хөлгийг томруулсан, лимбээс хөлөг хүртэлх зай D = 8 000 км нь загварын утга; хугарлын өнцгийг <b>бодит хэмжээгээр</b> зурсан (1 бар түвшинд ≈ 2.7°); лимбийг харагдуулахын тулд Нарны гэрлийн чиглэлийг бага зэрэг өөрчилсөн. z = 0 нь 1 бар даралтын түвшин. Аммиакийн шингээлтийг тооцоогүй.",
    steps: ["Цацрагийн өндөр z = 160 км-ээс эхэл: цацраг бараг шулуун. «Хэмжилтийг бүртгэх».", "z-г 140, 120, 100, 80, 60, 40 км болгон бүртгэ — хөлөг гаригийн ард гүн орох тусам цацраг илүү нугарч, дохио сулрахыг ажигла.", "Графикийн шулууны налалтаас H = −1 / налалт-ыг ол.", "«Таамаглах хий»-г сольж онолын улаан шулууныг хэмжилттэйгээ зэрэгцүүл: аль хийн шулуун параллель байна?", "μ = kT / (H·m_u·g)-ээс гелийн хувийг тооцоол.", "S ба X зурвасаар ижил z-д хэмжиж α ижил эсэхийг шалга."],
    params: [
      { k: "z", n: "Цацрагийн хамгийн бага өндөр z", u: "км", min: 0, max: 200, step: 2, v: 120 },
      { k: "band", n: "Радио зурвас", opts: [["X", "X зурвас — 8.4 ГГц (3.6 см)"], ["S", "S зурвас — 2.3 ГГц (13 см)"]], v: "X" },
      { k: "gas", n: "Таамаглах хий (онолын шулуун)", opts: Object.keys(NGAS).map((k) => [k, NGAS[k][0]]), v: "h2" },
    ],
    actions: [{ k: "rec", n: "Хэмжилтийг бүртгэх", pri: true, icon: "plus" }, { k: "run", n: "Далдлалтыг тоглуулах", icon: "play" }, { k: "home", n: "Лимбийг харах", icon: "eye" }],
    chart: { x: "Цацрагийн өндөр z, км", y: "ln (α / мрад)", type: "both", fit: true, series: [{ n: "Хэмжилт", c: "#2563eb" }, { n: "Онол (сонгосон хий)", c: "#e11d48" }] },
    cols: ["z, км", "Зурвас", "α, мрад", "ln α", "Дохио, дБ", "Даралт, мбар"],
    reset() { run = null; nrec = 0; pts.length = 0; geom(); theory(); home(0); },
    onParam(k) { if (k === "gas") { theory(); X.step(3); } else if (k === "z") geom(); },
    onAction(k) {
      if (k === "home") { home(1.2); return; } if (k === "run") { run = { z: 200 }; return; }
      const z = +X.p.z, n = ++nrec * 13, sb = X.p.band === "S", a = alpha(z) * (1 + 0.02 * nz(n)) + (sb ? 6e-7 : 2e-7) * nz(n + 1); if (a <= 1e-7) { X.note("Хугарал багажийн шуугианаас бага — цацрагийг доошлуул."); return; }
      const la = Math.log(a * 1e3); X.row([z, sb ? "S" : "X", +(a * 1e3).toFixed(a > 1e-3 ? 3 : 4), +la.toFixed(3), +(10 * Math.log10(sig(a))).toFixed(1), +(1000 * Math.exp(-z / H)).toFixed(z > 100 ? 2 : 1)]); pts.push([z, la]); X.plotSet(0, pts.slice().sort((p, q) => p[0] - q[0])); X.step(1);
      const ft = pts.length >= 4 ? linfit(pts) : null; if (ft && ft.k < 0) { const Hm = -1 / ft.k, mu = (C.k * NA_.T) / (Hm * 1e3 * 1.66054e-27 * NA_.g), xhe = (mu - 2.016) / 1.987; X.step(2); X.step(4);
        X.result("<b>Налалт = " + ft.k.toFixed(4) + " км⁻¹ → H = " + Hm.toFixed(1) + " км.</b> T = 60 K, g = 11.15 м/с² гэвэл μ = kT/(H·m<sub>u</sub>·g) = <b>" + mu.toFixed(2) + "</b>. Энэ нь цэвэр устөрөгч (2.02)-өөс хүнд, гели (4.00)-ээс хөнгөн — H₂ ба He-ийн холимог, гелийн моль хувь ≈ " + Math.round(clamp(xhe, 0, 1) * 100) + " % («Вояжер-2»: 19 ± 3 %). Метан, азотын агаар мандал байсан бол H ердөө 2–3 км байж, цацраг хэдхэн км-т бүрэн унтрах байв. Харьцуулбал Дэлхийн H ≈ 8.5 км (μ = 29, T = 290 K)."); }
    },
    tick(dt) { if (!run) return; run.z -= 22 * dt; const zv = clamp(Math.round(run.z / 2) * 2, 0, 200); if (zv !== +X.p.z) { X.setParam("z", zv); geom(); } if (run.z <= 0) run = null; },
    read() { const z = +X.p.z, a = alpha(z), g = NGAS[X.p.gas] || NGAS.h2; return [["Хугарлын өнцөг α", (a * 1e3).toFixed(a > 1e-3 ? 3 : 4), "мрад"], ["Цацрагийн хазайлт D·α", fmt.num(NA_.D * a, 3), "км"], ["Дохионы сулралт", (10 * Math.log10(sig(a))).toFixed(1), "дБ"], ["Даралт (z)", fmt.num(1000 * Math.exp(-z / H), 3), "мбар"], ["Онолын H (" + g[0].split(" (")[0] + ")", hScale(g[1]).toFixed(1), "км"], ["Хэмжилтийн тоо", pts.length]]; },
    busy: () => !!run,
    snap: () => ({}), load() {},
  };
} };

L.sim("plg", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
