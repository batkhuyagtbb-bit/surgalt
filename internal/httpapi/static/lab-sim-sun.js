/* surgalt.mn — сансар судлалын хөдөлгүүр «sun»: «Нар судлал» салбарын эхний 9 лаборатори (sunlab-1 … sunlab-9). Kit: lab-sim-spk.js (SGSpace).
     m01 — дотоод бүтэц (зүсэлттэй Нар, зондоор T, ρ, P, M(r))      m06 — хромосфер (Hα ирмэг, спикулын өндөр–хугацаа, налуу)
     m02 — цөмийн бүтэц (бүрхүүлээр ε(r), ΔL, ΣL-ийг интегралдах)    m07 — титэм (коронограф, Nₑ(r) → титмийн температур)
     m03 — цөмийн нэгдэл (pp гинжийг 6 протоноос угсрах, Гамов)       m08 — толбо (толбыг мөшгөж ялгаварт эргэлтийг хэмжих)
     m04 — цацрагийн үүсэл (фотоны санамсаргүй алхалт, N ∝ (R/ℓ)²)   m09 — соронзон орон (Бабкокийн загвар, 11/22 жилийн мөчлөг)
     m05 — фотосфер (ирмэгийн харанхуйлал, грануляц)
   Тоон өгөгдөл: Нарны стандарт загвар (Bahcall, Serenelli, Basu 2005 — ойролцоо хүснэгт), VAL-C хромосферийн загвар (Vernazza, Avrett, Loeser 1981),
   ирмэгийн харанхуйллын коэффициент (Allen's Astrophysical Quantities), ялгаварт эргэлт (Snodgrass & Ulrich 1990), цөмийн масс (AME2020). */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { B, C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const RS = 695.7;                    // Нарны радиус, 1000 км-ээр (unit: 1e6)
const MODES = {};
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };   // тогтсон «багажийн шуугиан» 0…1

/* ---- Нарны стандарт загвар (BS05-ын ойролцоо): r/R → T (сая K), ρ (г/см³), M(r)/M, L(r)/L ---- */
const SMR = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.7, 0.713, 0.8, 0.9, 0.95, 0.98, 1];
const SMT = [15.7, 14.9, 13.1, 11.2, 9.4, 7.9, 6.8, 5.1, 3.9, 3.1, 2.3, 2.18, 1.37, 0.60, 0.27, 0.10, 0.005772];
const SMD = [152, 118, 86, 56, 35.5, 20.5, 12.2, 3.9, 1.3, 0.50, 0.20, 0.19, 0.09, 0.026, 0.0085, 0.002, 2e-7];
const SMM = [0, 0.011, 0.075, 0.19, 0.34, 0.49, 0.61, 0.79, 0.90, 0.945, 0.975, 0.977, 0.990, 0.998, 0.9995, 0.9999, 1];
const sm = (arr, r, lg) => { r = clamp(r, 0, 1); let i = 1; while (i < SMR.length - 1 && SMR[i] < r) i++; const f = (r - SMR[i - 1]) / (SMR[i] - SMR[i - 1]); return lg ? Math.exp(lerp(Math.log(arr[i - 1]), Math.log(arr[i]), f)) : lerp(arr[i - 1], arr[i], f); };
const smT = (r) => sm(SMT, r, true) * 1e6, smD = (r) => sm(SMD, r, true), smM = (r) => sm(SMM, r);
const smX = (r) => 0.715 - 0.375 * Math.exp(-Math.pow(r / 0.11, 2));     // устөрөгчийн массын хувь (төвд 0.34 — 4.6 тэрбум жилд шатсан)
const smP = (r) => { const x = smX(r), mu = 1 / (2 * x + 0.75 * (0.98 - x) + 0.01); return smD(r) * 1e3 * C.k * smT(r) / (mu * 1.6726e-27); };   // Па (идеал хий)
// энерги ялгаралт: ε ∝ ρ²·X²·Tⁿ; цэвэр pp-I-д n ≈ 4, pp-II/III салаа ба CNO-г оруулсан үр дүнтэй n ≈ 6 (ингэхэд ε(0) ≈ 287 Вт/м³, L-ийн 99% нь 0.24 R дотор — BS05-тай таарна); интеграл нь L☉ байхаар хэвийн болгосон
const EPS = (() => {
  const f = (r) => Math.pow(smD(r), 2) * Math.pow(smX(r), 2) * Math.pow(smT(r) / 1e6, 6), N = 1000, RM = 0.5, cum = new Float64Array(N + 1), R = C.Rsun;
  for (let i = 0; i < N; i++) { const r = (i + 0.5) / N * RM; cum[i + 1] = cum[i] + 4 * Math.PI * r * r * f(r) * (RM / N); }
  const K = C.Lsun / (cum[N] * R * R * R);
  return { vol: (r) => K * f(r), frac: (r) => { const x = clamp(r / RM, 0, 1) * N, i = Math.min(N - 1, Math.floor(x)); return lerp(cum[i], cum[i + 1], x - i) / cum[N]; } };
})();
const ZONES = [
  { k: "core", n: "Цөм", a: 0, b: 0.25, tr: "Термоядролын нэгдэл — Нарны бүх энерги энд үүснэ." },
  { k: "rad", n: "Цацрагийн бүс", a: 0.25, b: 0.713, tr: "Энергийг фотон зөөнө: шингээгдэж, дахин цацагдсаар гадагш нэвчинэ." },
  { k: "conv", n: "Конвекцийн бүс", a: 0.713, b: 0.997, tr: "Энергийг халуун хийн урсгал зөөнө: халсан хий хөөрч, хөрсөн нь живнэ." },
  { k: "phot", n: "Фотосфер", a: 0.997, b: 1.01, tr: "Харагдах гадарга: гэрэл эндээс сансарт чөлөөтэй гарна." }];
const zoneOf = (r) => ZONES.find((z) => r < z.b) || ZONES[3];
const tStr = (Tk) => (Tk >= 1e6 ? fmt.num(Tk / 1e6, 3) + " сая K" : fmt.num(Tk, 3) + " K");

/* ---- шэйдер ---- */
const VS = "varying vec3 vN; varying vec3 vP; varying vec3 vO; void main(){ vO = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }";
const VS_BILL = "uniform float uSize; varying vec2 vQ; void main(){ vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * uSize; vQ = position.xy; gl_Position = projectionMatrix * c; }";
// Нарны гадарга: Вороной грануляц (2 түвшин, зайгаар солигдоно: супергрануль ≈ 30 000 км → грануль ≈ 1 000 км), ирмэгийн харанхуйлал (Allen-ий u, v),
// тодорхой байрлалтай толбо (сүүдэр, хагас сүүдрийн ширхэглэг), бамбар (facula), Hα горим, шаантаг зүсэлт (uCut)
const FS_SURF = `
uniform vec3 uCol; uniform float uTime; uniform float uGain; uniform vec2 uLD; uniform vec3 uTint; uniform vec4 uF; uniform vec4 uSpot[8]; uniform float uHa; uniform vec3 uHaCol; uniform float uCut; uniform float uDet;
varying vec3 vN; varying vec3 vP; varying vec3 vO;
${SP.GLSL.NOISE}
vec3 worley(vec3 p){ vec3 i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0, id = 0.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(float(x), float(y), float(z)); vec3 c = i + g;
    vec3 h = vec3(h31(c), h31(c + 17.3), h31(c + 41.7)); h = 0.5 + 0.4 * sin(uTime * 0.3 * (0.5 + h.yzx) + 6.2831 * h); vec3 r = g + h - f; float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; id = h31(c + 5.5); } else if (d < d2) d2 = d; }
  return vec3(sqrt(d1), sqrt(d2), id); }
// ойрын харагдац (uDet → 1): зөөлөн ирмэгтэй гүдгэр грануль, өргөн бараан суваг, грануль доторх ширхэглэг, «дэлбэрч буй» том гранулын бараан төв, суваг дахь тод цэгүүд
float gran(vec3 p){ vec3 p0 = p; p += 0.34 * (vec3(vnoise(p * 1.9), vnoise(p * 1.9 + 31.0), vnoise(p * 1.9 + 67.0)) - 0.5); vec3 w = worley(p); float e = w.y - w.x;
  float gfar = smoothstep(0.0, 0.2, e) * (0.52 + 0.42 * w.z + 0.34 * (1.0 - w.x)); if (uDet < 0.01) return gfar;
  float soft = smoothstep(0.01, 0.24, e), dome = 1.0 - 0.6 * w.x * w.x, tex = fbm(p0 * 4.7 + vec3(w.z * 9.0, uTime * 0.04, 0.0));
  float nr = soft * (0.72 + 0.36 * w.z) * (0.74 + 0.5 * dome) * (0.8 + 0.4 * tex);
  nr *= 1.0 - 0.3 * smoothstep(0.6, 0.92, w.z) * (1.0 - smoothstep(0.0, 0.3, w.x));
  nr += 0.3 * (1.0 - smoothstep(0.0, 0.1, e)) * smoothstep(0.68, 0.9, vnoise(p0 * 2.6 + 3.0));
  return mix(gfar, nr, uDet); }
void main(){ vec3 o = normalize(vO);
  if (uCut > 0.0) { float az = atan(vO.z, vO.x); if (az > 0.0 && az < uCut) discard; }
  float mu = max(dot(normalize(vN), normalize(-vP)), 0.0);
  float g = 0.94 + 0.12 * fbm(o * 5.0 + vec3(3.1, uTime * 0.01, 7.7));
  float gf = 1.0;
  if (uF.z > 0.02) g *= mix(1.0, 0.36 + 0.76 * gran(o * uF.x), uF.z);
  if (uF.w > 0.02) { gf = 0.36 + 0.76 * gran(o * uF.y + 11.0); g *= mix(1.0, gf, uF.w); }
  float ld = max(1.0 - uLD.x * (1.0 - mu) - uLD.y * (1.0 - mu * mu), 0.03);
  float sb = 1.0, fac = 0.0;
  for (int i = 0; i < 8; i++) { vec4 s = uSpot[i]; if (s.w <= 0.0) continue; float cd = dot(o, s.xyz); if (cd < 0.9) continue;
    vec3 e = o - s.xyz * cd; vec3 t1 = normalize(cross(s.xyz, vec3(0.0, 1.0, 0.001))); vec3 t2 = cross(s.xyz, t1); float ang = atan(dot(e, t2), dot(e, t1));
    float n = fbm(o * 38.0 + float(i) * 7.3); float d = acos(min(cd, 1.0)) / s.w * (0.8 + 0.4 * n * (1.0 + 0.25 * sin(ang * 3.0 + float(i))));
    float um = 1.0 - smoothstep(0.38, 0.47, d), pen = 1.0 - smoothstep(0.92, 1.02, d);
    float fil = 0.74 + 0.26 * sin(ang * 44.0 + 9.0 * n + d * 5.0);
    sb *= mix(mix(1.0, 0.64 * fil, pen), 0.13 + 0.06 * n, um); fac += smoothstep(3.2, 1.1, d) * (1.0 - pen) * smoothstep(0.45, 0.75, fbm(o * 60.0 + 5.0)); }
  vec3 col = uCol * g * ld * uTint; col = mix(col, col * vec3(1.0, 0.6, 0.3), (1.0 - mu) * 0.75 * clamp(uLD.x, 0.0, 1.0));
  if (uDet > 0.01) col *= mix(vec3(1.0), mix(vec3(1.0, 0.8, 0.6), vec3(1.03, 1.04, 1.06), smoothstep(0.4, 1.15, gf)), uDet * uF.w);   // суваг — хүйтэн (улаавтар), гранулын төв — халуун
  col *= sb; col += uCol * fac * (0.10 + 0.5 * (1.0 - mu));
  if (uHa > 0.0) { float fb = fbm(vec3(o.x * 46.0, o.y * 16.0, o.z * 46.0) + vec3(0.0, uTime * 0.02, 0.0)); float fb2 = fbm(vec3(o.x * 520.0, o.y * 170.0, o.z * 520.0) + vec3(uTime * 0.03, 0.0, 0.0)); float net = fbm(o * 24.0 + 9.0);
    vec3 ha = uHaCol * (0.05 + 0.3 * fb + 0.42 * fb2 * fb2 + 0.3 * smoothstep(0.55, 0.8, net) + 1.3 * fac) * (0.25 + 0.75 * sb) * (0.8 + 0.2 * mu) * (0.7 + 0.3 * g); col = mix(col, ha, uHa); }
  gl_FragColor = vec4(col * uGain, 1.0);${SP.GLSL.END}}`;
// Тунгалаг бүрхүүл (Френель ирмэг) — «шилэн» бөмбөрцөг
const FS_SHELL = `uniform vec3 uCol; uniform float uK; uniform float uPow; varying vec3 vN; varying vec3 vP;
void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(-vP))); gl_FragColor = vec4(uCol * pow(f, uPow) * uK, 1.0);${SP.GLSL.END}}`;
const FS_GLOW = `uniform vec3 uCol; uniform float uK; varying vec2 vQ; void main(){ float r = length(vQ); float I = pow(max(1.0 - r, 0.0), 2.2); gl_FragColor = vec4(uCol * I * uK, 1.0);${SP.GLSL.END}}`;

// surf(S, {uCol, uTime, uGain}) → {mat, u, lod(зай, радиус)} — Нарны гадаргын материал
function surf(S, o = {}) {
  const T = S.T, c = SP.tempRGB(5772);
  const u = { uCol: o.uCol || { value: new T.Color(c[0], c[1], c[2]) }, uTime: o.uTime || { value: 0 }, uGain: o.uGain || { value: 1.0 }, uLD: { value: new T.Vector2(0.93, -0.23) }, uTint: { value: new T.Vector3(1.0, 0.62, 0.22) },
    uF: { value: new T.Vector4(24, 72, 0.5, 0) }, uSpot: { value: Array.from({ length: 8 }, () => new T.Vector4(0, 1, 0, 0)) }, uHa: { value: 0 }, uHaCol: { value: new T.Vector3(1.0, 0.2, 0.13) }, uCut: { value: 0 }, uDet: { value: 0 } };
  const mat = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS_SURF, uniforms: u, defines: { OCT: S.lo ? 3 : 4 } });
  const lod = (dist, R) => { const h = Math.max(dist - R, R * 0.0015), f = R / (h * 0.02), Lv = clamp(Math.log(f / 8) / Math.log(3), 0, 4), k = Math.min(3, Math.floor(Lv)), fr = Lv - k, fa = 8 * Math.pow(3, k);
    u.uF.value.set(fa, fa * 3, (1 - fr) * 0.16, fr * (k === 3 ? 1 : 0.16)); u.uDet.value = k === 3 ? 1 - ss(R * 0.045, R * 0.16, h) : 0; };
  return { mat, u, lod };
}
// sunBody(S, opts) → kit-ийн од + өөрийн гадаргын шэйдер (kit-ийн FS_STAR-д бодит масштабын грануляц, удирдлагатай толбо байхгүй)
function sunBody(S, o = {}) {
  const star = S.star({ k: "sun", n: "Нар", r: RS, temp: 5772, spots: 0, gain: 0.85, data: B.sun, ...o });
  const sf = surf(S, { uCol: star.u.uCol, uTime: star.u.uTime, uGain: star.u.uGain }), old = star.mesh.material; star.mesh.material = sf.mat; S.onDispose(() => { try { old.dispose(); } catch {} });
  S.onRender(() => sf.lod(star.dist, star.r)); star.sf = sf.u; return star;
}
function shell(S, r, color, k, pw, parent) {
  const T = S.T, m = new T.Mesh(new T.SphereGeometry(1, S.lo ? 40 : 72, S.lo ? 24 : 40), new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS_SHELL, uniforms: { uCol: { value: S.col(color) }, uK: { value: k }, uPow: { value: pw || 2.5 } }, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
  m.scale.setScalar(r); m.renderOrder = 6; (parent || S.root).add(m); return m;
}
const drop = (o) => { if (!o) return; o.parent?.remove(o); o.geometry?.dispose(); o.material?.dispose(); };

/* ======================= m01 — Нарны дотоод бүтэц (зүсэлт + зонд) ======================= */
const FS_FACE = `
uniform float uTime; uniform float uProbe; uniform vec2 uHi; varying vec3 vO;
${SP.GLSL.NOISE}
void main(){ float r = length(vO.xy); float th = atan(vO.y, vO.x); vec3 col; float k;
  if (r < 0.25) { float f = fbm(vec3(vO.xy * 16.0, uTime * 0.35)); col = mix(vec3(1.0, 0.98, 0.9), vec3(1.0, 0.8, 0.36), smoothstep(0.1, 0.25, r)); k = 2.5 - 3.2 * r + 0.5 * f; }
  else if (r < 0.713) { float t = (r - 0.25) / 0.463; float sp = fbm(vec3(vO.xy * 70.0, uTime * 0.9)); col = mix(vec3(1.0, 0.74, 0.24), vec3(1.0, 0.46, 0.08), t); k = 1.5 - 0.65 * t + 0.4 * (sp - 0.5); }
  else { float t = (r - 0.713) / 0.287; float cx = (th / 3.14159 + 0.5) * 10.0; float ci = floor(cx); vec2 q = vec2(fract(cx) - 0.5, t - 0.5); float dir = mod(ci, 2.0) * 2.0 - 1.0;
    float al = atan(q.y, q.x), rr = length(q); float arm = 0.5 + 0.5 * sin(al * 3.0 + rr * 9.0 + dir * uTime * 1.7); float hot = 0.5 + 0.5 * cos(3.14159 * cx);
    float tb = fbm(vec3(vO.xy * 34.0, uTime * 0.5));
    col = mix(vec3(0.72, 0.12, 0.02), vec3(1.0, 0.5, 0.1), hot * 0.75 + 0.25 * tb); k = 0.78 + 0.5 * arm * smoothstep(0.02, 0.2, rr) * smoothstep(0.62, 0.4, rr) + 0.3 * (tb - 0.5); }
  col += vec3(1.0, 0.9, 0.6) * smoothstep(0.006, 0.0, abs(r - 0.713)) * 0.9;
  if (r > 0.993) { col = vec3(1.0, 0.86, 0.5); k = 1.7; }
  if (uHi.y > 0.0 && (r < uHi.x || r > uHi.y)) k *= 0.5;
  vec3 c = col * k + vec3(0.45, 0.95, 1.0) * smoothstep(0.0045, 0.001, abs(r - uProbe)) * 2.2;
  gl_FragColor = vec4(c, 1.0);${SP.GLSL.END}}`;
MODES.m01 = { title: "Нарны дотоод бүтэц", scene: { unit: 1e6, sky: { mw: 0.4 }, nearMax: 4, extent: 2400 }, make(S, X) {
  const T = S.T, R = RS, BETA = 16 * D2R;
  const core = S.star({ k: "core", n: "Цөм (0.25 R)", r: 0.25 * R, color: "#fff0c2", gain: 1.45, spots: 0, gran: 7, limb: 0.3, corona: false, data: null });
  const sf = surf(S), outer = new T.Mesh(new T.SphereGeometry(1, S.lo ? 64 : 128, S.lo ? 40 : 80), sf.mat); outer.scale.setScalar(R); S.root.add(outer);
  const fu = { uTime: sf.u.uTime, uProbe: { value: 0.5 }, uHi: { value: new T.Vector2(0, 0) } };
  const fmat = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS_FACE, uniforms: fu, side: T.DoubleSide, defines: { OCT: S.lo ? 3 : 4 } });
  const fgeo = new T.CircleGeometry(1, 128, -Math.PI / 2, Math.PI), f0 = new T.Mesh(fgeo, fmat), f1 = new T.Mesh(fgeo, fmat); f0.scale.setScalar(R); f1.scale.setScalar(R); S.root.add(f0, f1);
  const pg = S.glow([0, 0, 0], { size: 30, color: "#8ff3ff", k: 3.2, fall: 2.2 }), pv = new T.Vector3(), pmark = S.mark(() => pv, "", { color: "#9ff4ff" }); pg.material.depthTest = false; pg.renderOrder = 9;
  const zt = ZONES.map((z) => ({ z, pos: new T.Vector3(), tg: null, mk: null })), tach = { pos: new T.Vector3() };
  for (const q of zt) { if (q.z.k !== "core") q.tg = S.target({ k: q.z.k, n: q.z.n, pos: q.pos, r: Math.max(40, (Math.min(q.z.b, 1) - q.z.a) * R * 0.6), dist: 4.5 }); q.mk = q.z.k === "core" ? null : S.mark(() => q.pos, q.z.n, { color: "#ffe9b8" }); }
  const tmk = S.mark(() => tach.pos, "Тахоклин (0.713 R)", { color: "#ffd98a" });
  let cut = 110 * D2R, dive = 0, lastRow = -1, lastPl = -1, seen = new Set(), zones = new Set(), curZone = "";
  function setCut() {
    cut = clamp(+X.p.cut || 110, 30, 175) * D2R; sf.u.uCut.value = cut; f1.rotation.y = -cut;
    const cx = Math.cos(cut), sx = Math.sin(cut), rr = [0.0, 0.48, 0.86, 1.03], el = [0.62, 0.5, 0.42, 0.3];
    zt.forEach((q, i) => q.pos.set(cx * Math.cos(el[i]) * rr[i] * R, Math.sin(el[i]) * rr[i] * R + (i === 0 ? 0.27 * R : 0), sx * Math.cos(el[i]) * rr[i] * R));
    tach.pos.set(cx * Math.cos(-0.35) * 0.713 * R, Math.sin(-0.35) * 0.713 * R, sx * Math.cos(-0.35) * 0.713 * R);
    for (const q of zt) if (q.tg) q.tg.dir = [Math.cos(cut * 0.5), 0.3, Math.sin(cut * 0.5)];
  }
  function setProbe() {
    const r = clamp(+X.p.r, 0, 1); fu.uProbe.value = r; pv.set(Math.cos(BETA) * r * R, Math.sin(BETA) * r * R, 4); pg.position.copy(pv);
    pmark.set("Зонд: r = " + r.toFixed(2) + " R · " + tStr(smT(r)));
    const z = zoneOf(r); if (z.k !== curZone) { curZone = z.k; fu.uHi.value.set(z.a, z.k === "phot" ? 1.2 : z.b);
      S.card("<h5>" + esc(z.n) + "</h5><table><tr><td>Хязгаар</td><td>" + z.a.toFixed(3) + " – " + Math.min(1, z.b).toFixed(3) + " R</td></tr><tr><td>Зузаан</td><td>" + fmt.num((Math.min(1, z.b) - z.a) * B.sun.r, 3) + " км</td></tr><tr><td>Температур</td><td>" + tStr(smT(z.a)) + " → " + tStr(smT(Math.min(1, z.b))) + "</td></tr></table><small>" + esc(z.tr) + "</small>"); }
  }
  /* Графикийн цэгийг r-ээр эрэмбэлж, давхардлыг арилгаж хадгална — давтан бүртгэл/шумбалт нэг муруй зурна (зигзаг үгүй). */
  const PT = new Map(), PD = new Map();
  function addPt(r) { const x = +r.toFixed(3); PT.set(x, +(smT(r) / 1e6).toPrecision(3)); if (smD(r) > 1e-4) PD.set(x, +smD(r).toPrecision(3));
    const srt = (m) => [...m].sort((a, b) => a[0] - b[0]); X.plotSet(0, srt(PT)); X.plotSet(1, srt(PD)); }
  function record(r) {
    const key = r.toFixed(2); if (seen.has(key)) { X.note("r = " + key + " R-д аль хэдийн хэмжсэн. Зондоо өөр гүнд аваач."); return; } seen.add(key);
    const z = zoneOf(r), Tk = smT(r), d = smD(r); zones.add(z.k);
    X.row([key, z.n, Tk >= 1e6 ? +(Tk / 1e6).toFixed(2) + " сая" : fmt.num(Tk, 3), d >= 0.01 ? +d.toPrecision(3) : fmt.sci(d, 2), fmt.sci(smP(r), 2), +(smM(r) * 100).toFixed(1)]);
    addPt(r); X.step(2);
    if (seen.size >= 6 && zones.size >= 3) { X.step(3); X.step(4); X.result("Нарны төвд <b>15.7 сая K</b>, нягт <b>152 г/см³</b> (алтнаас 8 дахин нягт), даралт ≈ 2.3×10¹⁶ Па. Гадагшлах тусам бүгд огцом буурна: цөм (0–0.25 R) Нарны эзэлхүүний ердөө 1.6%-ийг эзлэх ч массын тал орчмыг агуулна. 0.713 R-ээс дээш хий хэт тунгалаг биш болж, энерги <b>конвекцээр</b> зөөгдөнө; гадарга дээр T ердөө 5 772 K."); }
  }
  return {
    goal: "Нарыг «зүсэж» дотор талыг нь харна: <b>цөм, цацрагийн бүс, тахоклин, конвекцийн бүс, фотосфер</b>. Зондыг төв рүү шумбуулж температур, нягт, даралт, доторх массыг гүн бүрд хэмжин, давхарга бүр энергийг хэрхэн зөөдгийг тогтооно.",
    kit: ["Шаантаг хэлбэрээр зүссэн Нарны 3D загвар (1 нэгж = 1 000 км, R☉ = 695 700 км)", "Гүний зонд (гелиосейсмологийн стандарт загварын утгыг уншина)", "Давхаргын шошго, «Очих газар»-ын жагсаалт", "T(r), ρ(r)-ийн логарифм график"],
    theory: "Нар бол өөрийн таталцлаар баригдсан халуун плазмын бөмбөлөг: давхарга бүрд дээрх бодисын жинг хийн даралт тэнцвэржүүлнэ (гидростатик тэнцвэр): dP/dr = −G·M(r)·ρ / r².<br>Идеал хий: <b>P = ρ·k·T / (μ·m<sub>H</sub>)</b>, μ ≈ 0.6 (ионжсон устөрөгч, гелий).<br><b>Цөм</b> (r &lt; 0.25 R): T &gt; 8 сая K — термоядролын нэгдэл. <b>Цацрагийн бүс</b> (0.25–0.713 R): энергийг фотон зөөнө. <b>Тахоклин</b>: хатуу биетэй адил эргэдэг дотор хэсэг ба ялгаварт эргэлттэй гадна хэсгийн нимгэн зааг — соронзон орны «динамо». <b>Конвекцийн бүс</b> (0.713–1 R): хий буцалж буй ус шиг эргэлдэнэ.<br>Дотоод бүтцийг шууд харах боломжгүй — Нарны гадаргын 5 минутын хэлбэлзлийг (гелиосейсмологи) хэмжиж тодорхойлсон.",
    safety: "Өнгө, тод байдал нөхцөлт: бодит Нарны дотор тал тунгалаг биш, цөмийн цацраг нь рентген туяа. Конвекцийн эргүүлгийн тоо, хэмжээг томруулж үзүүлсэн. Тоон утга — стандарт загварын (BS05) ойролцоо хүснэгтээс шугаман интерполяцаар.",
    steps: ["Зүссэн Нарыг эргүүлж, «Нисэх» горимоор шаантаг дотуур нисэн давхаргуудыг ажигла.", "«Зондын байрлал»-ыг өөрчилж цэнхэр цагираг аль давхаргад байгааг карт дээрээс унш.", "Давхарга бүрд дор хаяж нэг удаа «Бүртгэх» товчоор T, ρ, P, M(r)-ийг хүснэгтэд оруул.", "«Зондыг шумбуулах» товчоор гадаргаас төв хүртэлх бүтэн зүсэлтийг авч графикийг ажигла.", "T ба ρ төв рүү хэдэн дахин өсөж байгааг, массын тал нь аль радиуст багтаж байгааг дүгнэ."],
    params: [{ k: "r", n: "Зондын байрлал r / R", min: 0, max: 1, step: 0.01, v: 0.5 }, { k: "cut", n: "Зүсэлтийн өнцөг", u: "°", min: 40, max: 170, step: 5, v: 110 }, { k: "lab", n: "Давхаргын шошго", bool: true, v: true }],
    actions: [{ k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "dive", n: "Зондыг шумбуулах", icon: "arrow" }],
    chart: { x: "r / R", y: "T (сая K) · ρ (г/см³)", type: "both", logy: true, series: [{ n: "T, сая K", c: "#e11d48" }, { n: "ρ, г/см³", c: "#2563eb" }] },
    cols: ["r / R", "Давхарга", "T, K", "ρ, г/см³", "P, Па", "M(r), %"],
    reset() { seen = new Set(); zones = new Set(); PT.clear(); PD.clear(); dive = 0; lastRow = lastPl = -1; curZone = ""; setCut(); setProbe(); S.frame({ focus: "core", center: [0, 0, 0], w: 2.25 * R, h: 2.1 * R, dir: [Math.cos(cut * 0.34), 0.3, Math.sin(cut * 0.34)] }, 0); },
    onParam(k, v) { if (k === "r") { setProbe(); X.step(1); } else if (k === "cut") setCut(); else if (k === "lab") { for (const q of zt) q.mk?.show(!!v); tmk.show(!!v); } },
    onAction(k) { if (k === "rec") record(clamp(+X.p.r, 0, 1)); else { dive = 1; lastRow = lastPl = 99; X.setParam("r", 1); setProbe(); X.note("Зонд фотосферээс төв рүү шумбаж байна…"); } },
    tick(dt) {
      sf.u.uTime.value = S.t; sf.lod(S.V.camera.position.distanceTo(S.root.position), R);
      if (dive) { const r = Math.max(0, +X.p.r - dt * 0.17); X.setParam("r", +r.toFixed(3)); setProbe(); const i = Math.floor(r * 10 + 1e-6);
        const pl = Math.floor(r * 50); if (pl !== lastPl) { lastPl = pl; if (!seen.has(r.toFixed(2))) addPt(r); }
        if (i < lastRow) { lastRow = i; record((i + 1) / 10 > 1 ? 1 : +((i + 1) / 10).toFixed(2)); }
        if (r <= 0) { dive = 0; X.setParam("r", 0); setProbe(); record(0); X.step(3); } }
    },
    read() { const r = clamp(+X.p.r, 0, 1), z = zoneOf(r); return [["Зонд", r.toFixed(2) + " R = " + fmt.num(r * B.sun.r, 3), "км"], ["Давхарга", z.n], ["Температур", tStr(smT(r))], ["Нягт", smD(r) >= 0.01 ? fmt.num(smD(r), 3) : fmt.sci(smD(r), 2), "г/см³"], ["Даралт", fmt.sci(smP(r), 2), "Па"], ["Доторх масс M(r)", (smM(r) * 100).toFixed(1), "%"]]; },
    busy: () => !!dive, snap: () => ({ r: +X.p.r }), load(s) { if (Number.isFinite(s.r)) { X.setParam("r", clamp(s.r, 0, 1)); setProbe(); } },
  };
} };

/* ======================= m02 — Нарны цөмийн бүтэц (бүрхүүлээр энергийг интегралдах) ======================= */
MODES.m02 = { title: "Нарны цөмийн бүтэц", scene: { unit: 1e6, sky: { mw: 0.25 }, sun: { pos: [0, 0, 0], r: 60, color: "#fff1d0" }, nearMax: 2, ambient: 0.05, extent: 1200, fly: { base: 150 } }, make(S, X) {
  const T = S.T, R = RS, RC = 0.25 * R, rnd = SP.rng(77), tc = new T.Color();
  const pal = (t) => (t < 0.5 ? tc.setRGB(0.72, 0.86, 1.0).lerp(new T.Color(1.0, 0.93, 0.7), t * 2) : tc.setRGB(1.0, 0.93, 0.7).lerp(new T.Color(1.0, 0.42, 0.1), (t - 0.5) * 2));
  const e0 = EPS.vol(0);
  S.puffs({ n: S.lo ? 420 : 1300, seed: 5, gain: 0.34, fade: [0.15, 0.9], at: () => { const a = rnd() * TAU, c = rnd() * 2 - 1, s = Math.sqrt(1 - c * c), q = Math.pow(rnd(), 0.62) * 0.34, rr = q * R, e = EPS.vol(q) / e0;
    return { p: [s * Math.cos(a) * rr, c * rr, s * Math.sin(a) * rr], s: 16 + 46 * q / 0.34 * (0.6 + 0.8 * rnd()), c: pal(clamp(q / 0.3, 0, 1)).clone(), a: 0.035 + 0.3 * Math.pow(e, 0.6) }; } });
  S.glow([0, 0, 0], { size: 90, color: "#dff0ff", k: 1.1, fall: 2.6 });
  const tg = S.target({ k: "core", n: "Нарны цөм", pos: [0, 0, 0], r: RC, dist: 3.2 });
  for (const nrm of [[0, 1, 0], [1, 0, 0], [0, 0, 1]]) S.circle(RC, { normal: nrm, color: "#ffd166", opacity: 0.32, n: 200 });
  S.mark(new T.Vector3(0, RC * 1.04, 0), "Цөмийн хил: 0.25 R☉ = 174 000 км", { color: "#ffd98a" });
  const jup = S.planet("jupiter", { r: B.jupiter.r / 1000, pos: [RC + 150, -40, 90] }), ear = S.planet("earth", { r: B.earth.r / 1000, pos: [RC + 60, -60, 150] });
  S.rename(jup, "Бархасбадь (масштабаар)"); S.rename(ear, "Дэлхий (масштабаар)");
  const shA = shell(S, 10, "#56e0ff", 0.5, 3.5), shB = shell(S, 10, "#56e0ff", 0.3, 3.5), shM = shell(S, 1, "#7dffb0", 0.2, 4), mv = new T.Vector3(), mk = S.mark(() => mv, "", { color: "#9ff4ff" });
  let done = new Set(), sum = 0, auto = 0, acc = 0, rMax = 0, said = false;
  const dR = () => +X.p.dr || 0.02, idx = () => Math.max(0, Math.round(clamp(+X.p.r, 0, 0.5) / dR() - 0.5)), mid = () => (idx() + 0.5) * dR();
  function place() { const r = mid(), d = dR(); shA.scale.setScalar(Math.max(0.5, (r + d / 2) * R)); shB.scale.setScalar(Math.max(0.3, (r - d / 2) * R)); shB.visible = r - d / 2 > 0.002; shM.scale.setScalar(Math.max(0.1, rMax * R)); shM.visible = rMax > 0;
    mv.set(0.7 * (r + d / 2) * R, 0.72 * (r + d / 2) * R, 0); mk.set("r = " + r.toFixed(3) + " R · ε = " + fmt.num(EPS.vol(r), 3) + " Вт/м³"); }
  function measure() {
    const i = idx(), d = dR(), a = i * d, b = a + d, r = a + d / 2; if (done.has(i)) { X.note("Энэ бүрхүүлийг аль хэдийн хэмжсэн — дараагийнх руу шилжинэ."); return false; }
    done.add(i); const dL = EPS.frac(b) - EPS.frac(a); sum += dL; rMax = Math.max(rMax, b);
    X.row([r.toFixed(3), +(smT(r) / 1e6).toFixed(2), +smD(r).toPrecision(3), smX(r).toFixed(3), +EPS.vol(r).toPrecision(3), (dL * 100).toFixed(2), (sum * 100).toFixed(1)]);
    X.plot(0, +r.toFixed(3), +(EPS.vol(r) / e0 * 100).toFixed(1)); X.plot(1, +r.toFixed(3), +(dL / d * 0.02 * 100 * 4).toFixed(1)); X.plot(2, +b.toFixed(3), +(sum * 100).toFixed(1)); X.step(1);
    if (done.size >= 4) X.step(2);
    if (sum >= 0.9 && !said && done.size === Math.round(rMax / d)) { said = true; X.step(3); X.step(4);
      X.result("Нарны гэрэлтэлтийн <b>90%</b> нь r ≤ " + rMax.toFixed(2) + " R дотор (Нарны эзэлхүүний ердөө " + fmt.num(Math.pow(rMax, 3) * 100, 2) + "%) үүснэ; 0.25 R-ээс гадна бараг юу ч үүсэхгүй — энэ бол «цөм»-ийн хил. Нэгж эзэлхүүний хүч ε төвд хамгийн их (≈ " + fmt.num(e0, 3) + " Вт/м³ — бордооны овоолгоос бага!) боловч бүрхүүлийн эзэлхүүн 4πr²Δr өсдөг тул хамгийн их энерги <b>r ≈ 0.09 R</b>-ийн бүрхүүлээс гарна. Төвд устөрөгч 71%-иас 34% болтол шатаж, гелий хуримтлагджээ."); }
    return true;
  }
  return {
    goal: "Нарны цөмийг <b>нимгэн бөмбөрцөг бүрхүүлүүдэд</b> хувааж, бүрхүүл бүрийн температур, нягт, устөрөгчийн хувь, энерги ялгаралтыг хэмжин нийлбэрлэнэ. Нарны гэрэлтэлтийн 50%, 90%, 99% нь ямар радиус дотор үүсдгийг — өөрөөр хэлбэл цөмийн хил хаана байгааг өөрөө тогтооно.",
    kit: ["Цөмийн эзэлхүүнт загвар (дотуур нь нисэж болно; 1 нэгж = 1 000 км)", "Хэмжих бүрхүүл (цэнхэр): радиус r, зузаан Δr", "Бархасбадь, Дэлхий — масштабын харьцуулалтад", "Нийлбэрлэгч: ΔL = 4πr²·Δr·ε(r)"],
    theory: "Энерги ялгаралт: <b>ε ∝ ρ²·X²·Tⁿ</b> (Вт/м³) — X нь устөрөгчийн массын хувь; цэвэр pp гинжид n ≈ 4, гинжийн салаа ба CNO мөчлөгийг оруулбал үр дүнтэй n ≈ 6. Температур ердөө 20% буурахад ε ≈ 4 дахин унана.<br>r радиустай, Δr зузаантай бүрхүүлийн хүч: <b>ΔL = 4π·r²·Δr·ε(r)</b>; гэрэлтэлт L(r) = ΣΔL.<br>Төвд ε ≈ 280 Вт/м³ — нэг килограмм бодис ердөө ≈ 0.002 Вт өгнө (хүний бие ≈ 1.2 Вт/кг). Нар асар том учраас л нийт L☉ = 3.83×10²⁶ Вт болдог.<br>4.6 тэрбум жилийн турш төвийн устөрөгч X = 0.71 → 0.34 болж, оронд нь гелий хуримтлагдсан; цөмд хольц холилдохгүй (конвекцгүй).",
    safety: "ε(r)-ийг ρ²X²T⁶ ойролцоо хуулиар стандарт загварын хүснэгтээс тооцож, нийт интеграл нь L☉ байхаар хэвийн болгосон. Үүлний өнгө, тод байдал нөхцөлт — бодит цөм тунгалаг биш.",
    steps: ["Цөм рүү ойртож, дотуур нь нис; хажууд байгаа Бархасбадь, Дэлхийтэй хэмжээг нь жиш.", "Бүрхүүлийн радиусыг r = 0.01 R-ээс эхлүүлж «Бүрхүүлийг хэмжих» товчийг дар — бүрхүүл автоматаар дараагийнх руу шилжинэ.", "Төвөөс гадагш дараалан хэмжиж ΣL 50% давах радиусыг тэмдэглэ.", "ΣL 90% хүртэл үргэлжлүүл (эсвэл «Автоматаар сканнердах»).", "Графикаас ε(r) ба бүрхүүлийн хүч ΔL/Δr хаана оргилдоо хүрч байгааг харьцуул."],
    params: [{ k: "r", n: "Бүрхүүлийн радиус r / R", min: 0.01, max: 0.4, step: 0.01, v: 0.01 }, { k: "dr", n: "Бүрхүүлийн зузаан Δr", opts: [[0.01, "0.01 R (6 957 км)"], [0.02, "0.02 R (13 914 км)"], [0.04, "0.04 R (27 828 км)"]], v: 0.02 }],
    actions: [{ k: "rec", n: "Бүрхүүлийг хэмжих", pri: true, icon: "plus" }, { k: "clr", n: "Хэмжилтийг арилгах", icon: "reset" }, { k: "auto", n: "Автоматаар сканнердах", icon: "play" }],
    chart: { x: "r / R", y: "%", type: "both", series: [{ n: "ε(r) / ε(0), %", c: "#e11d48" }, { n: "Бүрхүүлийн хүч ΔL/Δr (харьц.)", c: "#f59e0b" }, { n: "ΣL / L☉, %", c: "#2563eb" }] },
    cols: ["r / R", "T, сая K", "ρ, г/см³", "X (устөрөгч)", "ε, Вт/м³", "ΔL, %", "ΣL, %"],
    reset() { done = new Set(); sum = 0; auto = 0; rMax = 0; said = false; place(); S.frame({ center: [70, -10, 0], w: 3.4 * RC, h: 2.5 * RC, dir: [0.25, 0.3, 1] }, 0); },
    onParam(k) { if (k === "dr" && done.size) { done = new Set(); sum = 0; rMax = 0; said = false; X.clearRows(); X.plotClear(); X.note("Зузаан өөрчлөгдсөн — хэмжилтийг эхнээс нь хийнэ."); } place(); X.step(0); },
    onAction(k) {
      if (k === "clr") { done = new Set(); sum = 0; rMax = 0; said = false; auto = 0; X.clearRows(); X.plotClear(); X.setParam("r", 0.01); place(); return; }
      if (k === "auto") { auto = 1; acc = 0; let i = 0; while (done.has(i)) i++; X.setParam("r", +((i + 0.5) * dR()).toFixed(3)); place(); return; }
      if (measure()) { let i = idx() + 1; while (done.has(i)) i++; const nr = (i + 0.5) * dR(); if (nr <= 0.4) X.setParam("r", +nr.toFixed(3)); place(); }
    },
    tick(dt) { if (!auto) return; acc += dt; let n = 0; while (acc >= 0.22 && auto && n++ < 4) { acc -= 0.22; measure(); let i = idx() + 1; while (done.has(i)) i++; const nr = (i + 0.5) * dR(); if (sum >= 0.992 || nr > 0.4) { auto = 0; } else X.setParam("r", +nr.toFixed(3)); place(); } },
    read() { const r = mid(); return [["Бүрхүүл", r.toFixed(3) + " R = " + fmt.num(r * B.sun.r, 3), "км"], ["Температур", fmt.num(smT(r) / 1e6, 3), "сая K"], ["Нягт", fmt.num(smD(r), 3), "г/см³"], ["Устөрөгч X", smX(r).toFixed(3)], ["ε", fmt.num(EPS.vol(r), 3), "Вт/м³"], ["ΣL / L☉", (sum * 100).toFixed(1), "%"]]; },
    busy: () => !!auto, snap: () => ({ r: +X.p.r }), load(s) { if (Number.isFinite(s.r)) { X.setParam("r", clamp(s.r, 0.01, 0.4)); place(); } },
  };
} };

/* ======================= m03 — Цөмийн нэгдлийн процесс (pp гинж, Гамовын оргил) ======================= */
// Цөмийн масс (u, электронгүй; AME2020): p 1.007276, d 2.013553, ³He 3.014932, ⁴He 4.001506, e 0.000549; 1 u = 931.494 МэВ. EG — Гамовын энерги (кэВ) = 2μc²(παZ₁Z₂)²
const NUC = { p: [1, 0, "p"], d: [1, 1, "d (²H)"], h3: [2, 1, "³He"], h4: [2, 2, "⁴He"] };
const RX = {
  pp: { n: "p + p → d + e⁺ + ν", a: "p", b: "p", out: "d", m0: 2 * 1.007276, m1: 2.013553 + 0.000549, EG: 493.1, Z: 1, ex: 1.022, life: "≈ 9 тэрбум жил (сул харилцан үйлчлэл)" },
  dp: { n: "d + p → ³He + γ", a: "d", b: "p", out: "h3", m0: 2.013553 + 1.007276, m1: 3.014932, EG: 657.4, Z: 1, ex: 0, life: "≈ 1–4 секунд" },
  hh: { n: "³He + ³He → ⁴He + 2p", a: "h3", b: "h3", out: "h4", m0: 2 * 3.014932, m1: 4.001506 + 2 * 1.007276, EG: 23620, Z: 4, ex: 0, life: "≈ 100 000 жил" } };
const gam = (rx, Tm) => { const kT = 0.08617 * Tm, E0 = Math.cbrt(rx.EG * kT * kT / 4), tau = 3 * E0 / kT; return { kT, E0, tau, P: Math.exp(-Math.sqrt(rx.EG / E0)), rc: rx.Z * 1440 / E0, lg: (-2 / 3 * Math.log(Tm) - tau) / Math.LN10, nu: (tau - 2) / 3 }; };
MODES.m03 = { title: "Цөмийн нэгдлийн процесс", scene: { unit: 0, sky: false, sun: { pos: [-70, 110, 140], r: 4, color: "#fff2dd" }, ambient: 0.3, fly: { base: 14, max: 30 }, extent: 220, nearMax: 0.05, bloom: 0.9 }, make(S, X) {
  const T = S.T, geo = new T.SphereGeometry(0.86, 28, 18), mP = new T.MeshStandardMaterial({ color: 0xe8483c, roughness: 0.42, metalness: 0.05, emissive: 0x7a1408, emissiveIntensity: 0.9 }), mN = new T.MeshStandardMaterial({ color: 0x7f93b8, roughness: 0.5, metalness: 0.05, emissive: 0x152238, emissiveIntensity: 0.9 });
  const mE = new T.MeshBasicMaterial({ color: new T.Color(0.4, 2.2, 2.6) }), eGeo = new T.SphereGeometry(0.26, 14, 10);
  const OFF = { 1: [[0, 0, 0]], 2: [[-0.72, 0, 0], [0.72, 0, 0]], 3: [[-0.74, -0.42, 0], [0.74, -0.42, 0], [0, 0.85, 0]], 4: [[-0.74, -0.5, 0.42], [0.74, -0.5, 0.42], [0, 0.72, 0.42], [0, 0, -0.78]] };
  function nucleus(kind) { const [z, n] = NUC[kind], g = new T.Group(), A = z + n; for (let i = 0; i < A; i++) { const m = new T.Mesh(geo, i % 2 === 0 && i / 2 < z || i >= 2 * n ? mP : mN); m.position.set(...OFF[A][i]); g.add(m); } g.userData.kind = kind; S.root.add(g); return g; }
  const rnd = SP.rng(909), bg = (() => { const n = S.lo ? 500 : 1500, pos = new Float32Array(n * 3), pc = new Float32Array(n * 3), sz = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = rnd() * TAU, c = rnd() * 2 - 1, s = Math.sqrt(1 - c * c), r = 16 + 70 * Math.pow(rnd(), 0.7); pos[i * 3] = s * Math.cos(a) * r; pos[i * 3 + 1] = c * r * 0.8; pos[i * 3 + 2] = s * Math.sin(a) * r; const e = rnd() < 0.5;
      pc[i * 3] = e ? 0.3 : 1.0; pc[i * 3 + 1] = e ? 0.75 : 0.35; pc[i * 3 + 2] = e ? 1.0 : 0.25; sz[i] = e ? 0.16 : 0.38; } return S.points(pos, pc, sz, { gain: 0.9 }); })();
  S.puffs({ n: S.lo ? 26 : 60, seed: 3, gain: 0.5, at: (i, r) => { const a = r() * TAU, c = r() * 2 - 1, s = Math.sqrt(1 - c * c), q = 30 + 50 * r(); return { p: [s * Math.cos(a) * q, c * q * 0.7, s * Math.sin(a) * q], s: 30 + 30 * r(), c: [1.0, 0.5 + 0.3 * r(), 0.2], a: 0.05 + 0.05 * r() }; } });
  S.target({ k: "rx", n: "Мөргөлдөөний цэг", pos: [0, 0, 0], r: 5, dist: 4 });
  const bar = shell(S, 4, "#5aa8ff", 0.4, 3.2), flash = S.glow([0, 0, 0], { size: 26, color: "#fff3c4", k: 0, fall: 2.0 });
  const eM = new T.Mesh(eGeo, mE), nuG = S.glow([0, 0, 0], { size: 1.6, color: "#e8f0ff", k: 2.5, fall: 2 }), gG = S.glow([0, 0, 0], { size: 3.2, color: "#ffe14a", k: 3.5, fall: 2 }); S.root.add(eM);
  const wave = S.line(Array.from({ length: 80 }, (_, i) => [Math.sin(i * 0.9) * 0.55 * Math.min(1, i / 8), -i * 0.16, 0]), { color: "#ffe14a", opacity: 0.95 }), nuL = S.line([[0, 0, 0], [0, -9, 0]], { color: "#cfd8ff", opacity: 0.45 });
  const lbA = S.mark(() => (gA ? gA.position : null), ""), lbB = S.mark(() => (gB ? gB.position : null), ""), lbP = S.mark(() => (gP && gP.visible ? gP.position : null), "", { color: "#ffe9a8" }), lbBar = S.mark(new T.Vector3(0, 4.4, 0), "Кулоны саад", { color: "#8ec5ff" });
  const D_E = new T.Vector3(0.5, 0.7, 0.45).normalize(), D_N = new T.Vector3(-0.6, 0.35, 0.72).normalize(), D_G = new T.Vector3(0.35, -0.6, 0.72).normalize(), D_P = new T.Vector3(0.8, 0.2, 0.56).normalize(), YV = new T.Vector3(0, 1, 0);
  let gA = null, gB = null, gP = null, gX = [], rxk = "pp", inv = { p: 6, d: 0, h3: 0, h4: 0 }, Etot = 0, ph = "idle", tt = 0, xs = 4, bounces = 0, fus = 0, tries = 0, xNow = 13;
  const rx = () => RX[rxk] || RX.pp, G = () => gam(rx(), +X.p.T || 15.7);
  function card() { S.card("<h5>Бөөмийн нөөц</h5><table><tr><td>Протон p</td><td>" + inv.p + "</td></tr><tr><td>Дейтерий d</td><td>" + inv.d + "</td></tr><tr><td>Гелий-3</td><td>" + inv.h3 + "</td></tr><tr><td>Гелий-4</td><td>" + inv.h4 + "</td></tr><tr><td>Ялгарсан энерги</td><td>" + Etot.toFixed(2) + " МэВ</td></tr></table><small>" + esc(rx().n) + " · хүлээх дундаж хугацаа: " + esc(rx().life) + "</small>"); }
  function build() {
    for (const g of [gA, gB, gP, ...gX]) if (g) S.root.remove(g); gX = []; const r = rx(); gA = nucleus(r.a); gB = nucleus(r.b); gP = nucleus(r.out); gP.visible = false;
    if (rxk === "hh") gX = [nucleus("p"), nucleus("p")]; for (const g of gX) g.visible = false;
    lbA.set(NUC[r.a][2]); lbB.set(NUC[r.b][2]); lbP.set(NUC[r.out][2]); idle(); card();
  }
  function idle() { ph = "idle"; tt = 0; xNow = 13; pose(); eM.visible = nuG.visible = gG.visible = wave.visible = nuL.visible = false; flash.material.uniforms.uK.value = 0; gA.visible = gB.visible = true; if (gP) gP.visible = false; for (const g of gX) g.visible = false; setBar(); }
  function setBar() { const g = G(); xs = clamp(2.6 + 1.5 * Math.log10(g.rc / 10), 3.2, 7.5); bar.scale.setScalar(xs); lbBar.pos.set(0, xs + 0.5, 0); lbBar.set("Кулоны саад · эргэх цэг " + fmt.num(g.rc, 3) + " фм"); }
  function pose() { gA.position.set(-xNow, 0, 0); gB.position.set(xNow, 0, 0); gA.rotation.set(S.t * 0.7, S.t * 0.4, 0); gB.rotation.set(-S.t * 0.5, S.t * 0.6, 0.4); }
  function row(tag) { const r = rx(), g = G(), dm = r.m0 - r.m1, E = dm * 931.494 + r.ex; X.row([r.n, +(+X.p.T).toFixed(1), dm.toFixed(6), E.toFixed(3), +g.E0.toFixed(2), fmt.sci(g.P, 2), (g.lg - gam(r, 15.7).lg).toFixed(2)]);
    X.plot(rxk === "pp" ? 0 : rxk === "dp" ? 1 : 2, +(+X.p.T).toFixed(1), +(g.lg - gam(r, 15.7).lg).toFixed(3)); if (tag) X.step(3); }
  function fuse() {
    const r = rx(); inv[r.a]--; inv[r.b]--; inv[r.out]++; if (rxk === "hh") inv.p += 2; const E = (r.m0 - r.m1) * 931.494 + r.ex; Etot += E; fus++; card(); row(false); X.step(1);
    if (rxk === "dp") X.step(2); if (inv.h4 >= 1) { X.step(4); X.result("6 протоноос <b>1 гелий-4</b> + 2 протон үлдлээ: үр дүнд нь 4p → ⁴He + 2e⁺ + 2ν. Массын алдагдал Δm = 0.0287 u (0.71%) нь <b>E = Δm·c² = 26.73 МэВ</b> энерги болж хувирав. Сонгодог физикээр протонууд " + fmt.num(G().rc, 3) + " фм-ээс ойртож чадахгүй (цөмийн хүч ≈ 1 фм-т л үйлчилнэ) — нэгдэл зөвхөн <b>квант туннелийн</b> ачаар явагдана. Нар секунд тутам 3.8×10²⁶ Вт / 26.73 МэВ ≈ 9×10³⁷ ийм гинж гүйцээж, 4.3 сая тонн массаа энерги болгодог."); }
  }
  return {
    goal: "Нарны цөмд устөрөгч гелий болж хувирдаг <b>протон–протоны гинжийг</b> өөрийн гараар угсарна: 6 протоноос эхэлж гурван шатны урвалаар гелий-4 гаргаж, шат бүрийн <b>массын алдагдал Δm</b> ба ялгарах энергийг хэмжинэ. Температур урвалын хурдад хэрхэн нөлөөлдгийг (Гамовын оргил) графикаар тогтооно.",
    kit: ["Бөөмийн «мөргөлдүүлэгч»: протон (улаан), нейтрон (хөх саарал)-оос тогтсон цөмүүд", "Кулоны саадын бүрхүүл (цэнхэр), туннелийн магадлалын тооцоолуур", "Бүтээгдэхүүн: позитрон e⁺ (цэнхэр ногоон), нейтрино ν (цагаан), гамма квант γ (шар долгион)", "Масс-спектрометр: Δm = m(өмнө) − m(дараа), E = Δm·931.494 МэВ"],
    theory: "<b>pp-I гинж</b>: (1) p + p → d + e⁺ + ν (0.42 МэВ; e⁺ устахад +1.02 МэВ) · (2) d + p → ³He + γ (5.49 МэВ) · (3) ³He + ³He → ⁴He + 2p (12.86 МэВ). 1 ба 2-р шат хоёр удаа явагдана: нийт <b>26.73 МэВ</b>.<br>Кулоны түлхэлт: цөмүүд E энергитэй бол r = Z₁Z₂·1.44 МэВ·фм / E зайд зогсоно. Цөмд kT ≈ 1.35 кэВ тул r ≈ 1 000 фм ≫ 1 фм.<br>Туннелийн магадлал P ≈ exp(−√(E<sub>G</sub>/E)), E<sub>G</sub> = 2μc²(παZ₁Z₂)² (pp-д 493 кэВ). Максвеллийн тархалттай үржүүлбэл урвал <b>Гамовын оргил</b> E₀ = (E<sub>G</sub>(kT)²/4)<sup>1/3</sup> орчим явагдана.<br>Урвалын хурд ∝ T<sup>−2/3</sup>·exp(−3E₀/kT): 15 сая K орчим pp урвал ≈ T⁴, ³He+³He ≈ T¹⁶ хуулиар өснө.",
    safety: "Масштаб нөхцөлт: эргэх цэг (хэдэн зуун фм)-ийг логарифмаар шахсан. Загварт туннелийн магадлалыг ≈ 0.5 болгож асар их өсгөсөн — бодит утгыг «Туннелийн магадлал» заалтаас харна; үүн дээр p + p урвалд сул харилцан үйлчлэлийн ≈ 10⁻²² хүчин зүйл нэмэгдэж, нэг протон дунджаар 9 тэрбум жил хүлээдэг.",
    steps: ["«p + p» урвалыг сонгож «Мөргөлдүүлэх» товчийг дар: протонууд Кулоны саад дээр ойж буцах уу, туннелдэж нэгдэх үү?", "Хоёр дейтерий гаргаж ав (p + p урвалыг 2 удаа амжилттай хий).", "«d + p» урвалаар хоёр ³He гарга; γ квант ялгарахыг ажигла.", "«³He + ³He» урвалаар гелий-4 гаргаж, хүснэгтээс Δm ба E-г шат бүрээр нэмж 26.73 МэВ гарахыг шалга.", "Температурыг 8, 12, 16, 20, 30 сая K болгож «Хурдыг бүртгэх» товчоор урвалын хурдны T-хамаарлыг графикт буулга."],
    params: [{ k: "rx", n: "Урвал", opts: [["pp", "p + p → d + e⁺ + ν"], ["dp", "d + p → ³He + γ"], ["hh", "³He + ³He → ⁴He + 2p"]], v: "pp" }, { k: "T", n: "Температур", u: "сая K", min: 4, max: 40, step: 0.5, v: 15.5 }, { k: "slow", n: "Удаашруулсан бичлэг", bool: true, v: false }],
    actions: [{ k: "go", n: "Мөргөлдүүлэх", pri: true, icon: "zap" }, { k: "rate", n: "Хурдыг бүртгэх", icon: "plus" }, { k: "new", n: "Шинэ 6 протон", icon: "reset" }],
    chart: { x: "T, сая K", y: "lg (хурд / хурд₁₅.₇)", type: "both", series: [{ n: "p + p", c: "#e11d48" }, { n: "d + p", c: "#2563eb" }, { n: "³He + ³He", c: "#16a34a" }] },
    cols: ["Урвал", "T, сая K", "Δm, u", "E, МэВ", "E₀, кэВ", "P туннель", "lg хурд"],
    reset() { rxk = "pp"; inv = { p: 6, d: 0, h3: 0, h4: 0 }; Etot = 0; bounces = fus = tries = 0; build(); S.frame({ center: [0, 0.6, 0], w: 31, h: 14, dir: [0.12, 0.26, 1] }, 0); },
    onParam(k, v) { if (k === "rx") { rxk = RX[v] ? v : "pp"; build(); } else if (k === "T") { if (ph === "idle") setBar(); } },
    onAction(k) {
      if (k === "new") { inv = { p: 6, d: 0, h3: 0, h4: 0 }; Etot = 0; idle(); card(); return; }
      if (k === "rate") { row(true); return; }
      if (ph !== "idle" && ph !== "done") return; const r = rx(), need = r.a === r.b ? 2 : 1;
      if (inv[r.a] < need || inv[r.b] < 1) { X.note(rxk === "dp" ? (inv.d < 1 ? "Дейтерий алга: эхлээд «p + p» урвалыг хий." : "Протон дууслаа: «Шинэ 6 протон» товчийг дар.") : rxk === "hh" ? "Хоёр ³He хэрэгтэй: эхлээд «d + p» урвалыг 2 удаа хий." : "Протон дууслаа: «Шинэ 6 протон» товчийг дар."); return; }
      idle(); ph = "in"; tt = 0; tries++; X.step(0);
    },
    tick(dt) {
      bg.points.rotation.y = S.t * 0.03; const k = X.p.slow ? 0.35 : 1; let rem = Math.min(dt, 0.5) * k;
      while (rem > 0) { const h = Math.min(rem, 1 / 60); rem -= h; tt += h;
        if (ph === "in") { const u = Math.min(1, tt / 1.0); xNow = lerp(13, xs + 0.9, 1 - (1 - u) * (1 - u)); if (u >= 1) { const ok = bounces >= 1 || rnd() < 0.5; if (ok) { ph = "tun"; bounces = 0; } else { ph = "back"; bounces++; X.note("Кулоны түлхэлт: цөмүүд ойж буцлаа (сонгодог физик). Дахин оролд."); } tt = 0; } }
        else if (ph === "back") { const u = Math.min(1, tt / 0.8); xNow = lerp(xs + 0.9, 13, u * u); if (u >= 1) { ph = "idle"; xNow = 13; } }
        else if (ph === "tun") { const u = Math.min(1, tt / 0.45); xNow = lerp(xs + 0.9, 0.6, u); if (u >= 1) { ph = "out"; tt = 0; fuse(); gA.visible = gB.visible = false; gP.visible = true; gP.position.set(0, 0, 0); gP.scale.setScalar(0.3);
          eM.visible = nuG.visible = nuL.visible = rxk === "pp"; gG.visible = wave.visible = rxk === "dp"; for (const g of gX) g.visible = true; X.note(rx().n + " — нэгдэл явагдлаа!"); } }
        else if (ph === "out") { const u = tt; flash.material.uniforms.uK.value = 5 * Math.exp(-u * 3.5); gP.scale.setScalar(Math.min(1, 0.3 + u * 2.5)); gP.rotation.set(S.t * 0.5, S.t * 0.35, 0);
          if (rxk === "pp") { eM.position.copy(D_E).multiplyScalar(1 + u * 7); nuG.position.copy(D_N).multiplyScalar(1 + u * 26); nuL.position.copy(nuG.position); nuL.quaternion.setFromUnitVectors(YV, D_N); }
          if (rxk === "dp") { gG.position.copy(D_G).multiplyScalar(1 + u * 22); wave.position.copy(gG.position); wave.quaternion.setFromUnitVectors(YV, D_G); }
          if (rxk === "hh") { gX[0].position.copy(D_P).multiplyScalar(1.5 + u * 9); gX[1].position.copy(D_P).multiplyScalar(-1.5 - u * 9); }
          if (u > 2.6) { ph = "done"; flash.material.uniforms.uK.value = 0; eM.visible = nuG.visible = gG.visible = wave.visible = nuL.visible = false; } }
      }
      if (ph === "idle" || ph === "in" || ph === "back" || ph === "tun") pose();
    },
    read() { const g = G(); return [["Дулааны энерги kT", fmt.num(g.kT, 3), "кэВ"], ["Гамовын оргил E₀", fmt.num(g.E0, 3), "кэВ"], ["Сонгодог эргэх цэг", fmt.num(g.rc, 3), "фм"], ["Туннелийн магадлал", fmt.sci(g.P, 2)], ["Хурд ∝ Tⁿ, n", fmt.num(g.nu, 3)], ["Оролдлого / нэгдэл", tries + " / " + fus]]; },
    busy: () => ph === "in" || ph === "tun" || ph === "back" || ph === "out",
    snap: () => ({ rx: rxk, inv, E: Etot }), load(s) { if (RX[s.rx] && s.inv && ["p", "d", "h3", "h4"].every((q) => Number.isFinite(s.inv[q]))) { const ch = s.rx !== rxk; rxk = s.rx; inv = { p: s.inv.p | 0, d: s.inv.d | 0, h3: s.inv.h3 | 0, h4: s.inv.h4 | 0 }; if (Number.isFinite(s.E)) Etot = s.E; if (ch) build(); else card(); } },
  };
} };

/* ======================= m04 — Нарны цацрагийн үүсэл (фотоны санамсаргүй алхалт) ======================= */
const bandOf = (nm) => (nm < 0.01 ? "гамма" : nm < 10 ? "рентген" : nm < 380 ? "хэт ягаан" : nm < 750 ? "үзэгдэх гэрэл" : "нил улаан");
const bandRGB = (nm, out) => { const t = clamp((Math.log10(nm) + 0.75) / 3.45, 0, 1); if (t < 0.55) { const u = t / 0.55; out[0] = lerp(0.62, 0.25, u); out[1] = lerp(0.36, 0.7, u); out[2] = 1.0; } else { const u = (t - 0.55) / 0.45; out[0] = lerp(0.25, 1.0, u); out[1] = lerp(0.7, 0.92, u); out[2] = lerp(1.0, 0.42, u); } return out; };
MODES.m04 = { title: "Нарны цацрагийн үүсэл", scene: { unit: 1e6, sky: { mw: 0.4 }, nearMax: 2, extent: 2600, fly: { base: 300 } }, make(S, X) {
  const T = S.T, R = RS, MAXV = S.lo ? 3000 : 6000, rnd = SP.rng(4242), rgb = [1, 1, 1];
  shell(S, R, "#ffb347", 0.42, 4.0); shell(S, 0.713 * R, "#ff7a2a", 0.2, 4.0); shell(S, 0.25 * R, "#fff0c0", 0.3, 3.2);
  S.glow([0, 0, 0], { size: 0.4 * R, color: "#fff2cc", k: 0.5, fall: 2.4 }); S.glow([0, 0, 0], { size: 3 * R, color: "#ff9a3c", k: 0.1, fall: 3 });
  S.target({ k: "sun", n: "Нар (тунгалаг загвар)", pos: [0, 0, 0], r: R, dist: 2.9 }); S.target({ k: "core", n: "Цөм — фотон төрөх газар", pos: [0, 0, 0], r: 0.25 * R, dist: 3.5 });
  S.mark(new T.Vector3(0, 0.27 * R, 0), "Цөм (0.25 R)", { color: "#fff0c0" }); S.mark(new T.Vector3(0, 0.5 * R, 0), "Цацрагийн бүс", { color: "#ffd9a0" }); S.mark(new T.Vector3(0, 0.86 * R, 0), "Конвекцийн бүс", { color: "#ffb070" }); S.mark(new T.Vector3(0, 1.03 * R, 0), "Фотосфер", { color: "#ffcf80" });
  const pa = new Float32Array(MAXV * 3), ca = new Float32Array(MAXV * 3), geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pa, 3)); geo.setAttribute("color", new T.BufferAttribute(ca, 3)); geo.setDrawRange(0, 0);
  const line = new T.Line(geo, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: T.AdditiveBlending })); line.frustumCulled = false; line.renderOrder = 7; S.root.add(line);
  let px = 0, py = 0, pz = 0, N = 0, nv = 0, stride = 1, run = false, fly = 0, bud = 0, ex = 0, ey = 0, ez = 0, last = null, nRows = 0;
  const head = S.glow([0, 0, 0], { size: 46, color: "#ffffff", k: 4, fall: 2.2 }), hv = new T.Vector3(), hmark = S.mark(() => (run || fly > 0 ? hv : null), "Фотон");
  const ell = () => clamp(+X.p.l || 0.06, 0.01, 0.3), Rg = () => (X.p.conv ? 0.713 : 1);
  function push() { if (nv >= MAXV) { for (let i = 0; i < MAXV / 2; i++) { pa[i * 3] = pa[i * 6]; pa[i * 3 + 1] = pa[i * 6 + 1]; pa[i * 3 + 2] = pa[i * 6 + 2]; ca[i * 3] = ca[i * 6]; ca[i * 3 + 1] = ca[i * 6 + 1]; ca[i * 3 + 2] = ca[i * 6 + 2]; } nv = MAXV / 2; stride *= 2; }
    const r = Math.min(1, Math.hypot(px, py, pz)); bandRGB(2.8978e6 / smT(r), rgb); pa[nv * 3] = px * R; pa[nv * 3 + 1] = py * R; pa[nv * 3 + 2] = pz * R; ca[nv * 3] = rgb[0]; ca[nv * 3 + 1] = rgb[1]; ca[nv * 3 + 2] = rgb[2]; nv++; }
  // нэг алхам: цацрагийн бүсэд чиглэл бүрэн санамсаргүй (st[3] тоолно); конвекцийн бүсэд (сонгосон бол) хөөрөх урсгалтай хамт гадагш (st[4])
  function step(l, st) { const r = Math.hypot(st[0], st[1], st[2]); let dx, dy, dz;
    if (X.p.conv && r >= 0.713) { dx = st[0] / r + (rnd() - 0.5) * 0.9; dy = st[1] / r + (rnd() - 0.5) * 0.9; dz = st[2] / r + (rnd() - 0.5) * 0.9; const q = Math.hypot(dx, dy, dz); dx /= q; dy /= q; dz /= q; st[4]++; }
    else { const a = rnd() * TAU, c = rnd() * 2 - 1, s = Math.sqrt(1 - c * c); dx = s * Math.cos(a); dy = c; dz = s * Math.sin(a); st[3]++; }
    st[0] += dx * l; st[1] += dy * l; st[2] += dz * l; return Math.hypot(st[0], st[1], st[2]) >= 1; }
  const st = [0, 0, 0, 0, 0];
  function launch() { px = py = pz = 0; N = 0; nv = 0; stride = 1; run = true; fly = 0; bud = 0; st[0] = st[1] = st[2] = st[3] = st[4] = 0; push(); geo.setDrawRange(0, 1); hmark.set("Фотон"); X.step(0); }
  function finish() {
    run = false; fly = 1e-6; const r = Math.hypot(px, py, pz); ex = px / r; ey = py / r; ez = pz / r; const l = ell(), k = Math.max(1, +X.p.n | 0); let sumN = st[3];
    const s2 = [0, 0, 0, 0, 0]; for (let j = 1; j < k; j++) { s2[0] = s2[1] = s2[2] = s2[3] = s2[4] = 0; let g = 0; while (!step(l, s2) && g++ < 400000); sumN += s2[3]; }
    const Nm = sumN / k, q = Rg() / l; last = { Nm, q }; nRows++;
    X.row([l.toFixed(3), +q.toFixed(1), k, Math.round(Nm), +(Nm / (q * q)).toFixed(2), +(Nm * l).toFixed(1)]); X.plot(0, +Math.log10(q).toFixed(3), +Math.log10(Math.max(1, Nm)).toFixed(3)); X.step(1); if (nRows >= 2) X.step(2);
    if (nRows >= 4) { X.step(3); X.step(4); X.result("Алхмын тоо <b>N ≈ (R / ℓ)²</b> — графикийн налуу ≈ 2: чөлөөт зам 10 дахин богиносвол гарах хугацаа 100 дахин уртасна. Бодит Нарны цацрагийн бүсэд ℓ ≈ 1 мм тул N ≈ (5×10⁸ м / 10⁻³ м)² ≈ 2.5×10²³ алхам, туулах зам N·ℓ ≈ 2.5×10²⁰ м, хугацаа t = N·ℓ / c ≈ <b>30 000 жил</b>. Энэ хугацаанд цөмийн рентген фотон сая сая дахин шингэж, дахин цацагдсаар үзэгдэх гэрэл болон фотосферээс гарч, Дэлхийд ердөө 8 мин 19 с-д хүрнэ. Харин нейтрино Нарыг 2.3 секундэд нэвт гардаг."); }
  }
  return {
    goal: "Цөмд төрсөн энерги гадаргад хэрхэн хүрдгийг судална: фотон плазм дотор <b>санамсаргүй алхалтаар</b> нэвчдэг. Чөлөөт замын урт ℓ-ийг өөрчилж, гарах хүртэлх алхмын тоо N-ийг хэмжин <b>N ∝ (R/ℓ)²</b> хуулийг графикаас гаргаж, бодит Наранд гэрэл хэдэн мянган жил «түгжигддэгийг» тооцно.",
    kit: ["Тунгалаг Нарны загвар: цөм, цацрагийн бүс, конвекцийн бүсийн хил (дотуур нь нисэж болно)", "Фотоны мөр: өнгө нь орчны температурт харгалзах долгионы уртыг заана (рентген → хэт ягаан → үзэгдэх)", "Алхам тоологч, замын урт хэмжигч", "lg N – lg (R/ℓ) график (шулууны налуу)"],
    theory: "Нягт плазмд фотон ℓ зай туулаад электронд сарнина; чиглэл нь санамсаргүй өөрчлөгдөнө. N алхмын дараах дундаж шилжилт: <b>⟨r²⟩ = N·ℓ²</b>, иймд R зайд хүрэхэд <b>N ≈ (R/ℓ)²</b> алхам хэрэгтэй.<br>Туулсан зам s = N·ℓ = R²/ℓ, хугацаа <b>t = R² / (ℓ·c)</b>. Шулуун замаар бол R/c = 2.3 с л болно.<br>Фотоны дундаж долгионы урт орчны температураас хамаарна (Вин): λ = 2.898×10⁶ нм·K / T. Цөмд (15.7 сая K) λ ≈ 0.18 нм — рентген; гадаргад (5 772 K) λ ≈ 500 нм — үзэгдэх гэрэл. Нэг рентген фотоны энерги гарах замдаа ≈ 2 700 үзэгдэх фотон болж хуваагдана.<br>0.713 R-ээс дээш энергийг конвекц (хийн урсгал) хэдхэн долоо хоногт гадаргад гаргана.",
    safety: "Загварт ℓ = 0.02–0.2 R (бодитоос 10¹⁰ дахин урт), эс бөгөөс тооцоолол дуусахгүй. Нэг «фотон» гэдэг нь бодитоор шингэж дахин цацагдах олон үеийн фотоны энергийн зам юм. Чөлөөт замыг бүх гүнд ижил гэж авсан.",
    steps: ["«Фотон гаргах» товчийг дарж, цөмөөс гарсан фотоны мөрийг ажигла; «Нисэх» горимоор Нарны дотуур дага.", "Фотон гадаргад гарахад алхмын тоо N хүснэгтэд бичигдэнэ. Мөрийн өнгө хэрхэн өөрчлөгдөж байгааг тайлбарла.", "ℓ-ийг 0.2, 0.1, 0.05, 0.025 R болгож тус бүрд давт («Фотоны тоо»-г 20 болговол дундаж утга тогтворжино).", "Графикийн шулууны налуу 2 орчим гарч байгааг шалга: N ∝ (R/ℓ)².", "ℓ = 1 мм гэж үзэн бодит Наранд гэрэл гарах хугацааг t = R²/(ℓc)-ээр тооцож, шулуун замын 2.3 с-тэй харьцуул."],
    params: [{ k: "l", n: "Чөлөөт зам ℓ / R", min: 0.02, max: 0.2, step: 0.005, v: 0.06 }, { k: "n", n: "Фотоны тоо (дундажлах)", opts: [[1, "1"], [5, "5"], [20, "20"], [100, "100"]], v: 5 }, { k: "speed", n: "Алхмын хурд", opts: [[20, "20 алхам/с"], [80, "80 алхам/с"], [400, "400 алхам/с"], [3000, "3 000 алхам/с"]], v: 80 }, { k: "conv", n: "Конвекцийн бүс (0.713 R-ээс дээш)", bool: true, v: true }],
    actions: [{ k: "go", n: "Фотон гаргах", pri: true, icon: "zap" }, { k: "clr", n: "Мөрийг арилгах", icon: "reset" }],
    chart: { x: "lg (R / ℓ)", y: "lg N", type: "scatter", fit: true, series: [{ n: "Хэмжилт", c: "#e11d48" }] },
    cols: ["ℓ / R", "Rг / ℓ", "Фотон", "N (дундаж)", "N / (Rг/ℓ)²", "Зам, R"],
    reset() { run = false; fly = 0; nv = 0; N = 0; nRows = 0; last = null; geo.setDrawRange(0, 0); head.visible = false; S.frame({ center: [0, 0, 0], w: 2.5 * R, h: 2.3 * R, dir: [0.3, 0.25, 1] }, 0); launch(); },
    onParam() {},
    onAction(k) { if (k === "clr") { run = false; fly = 0; nv = 0; geo.setDrawRange(0, 0); head.visible = false; return; } launch(); },
    tick(dt) {
      if (run) { bud += (+X.p.speed || 80) * Math.min(dt, 0.25); const l = ell(); let g = 0, out = false; st[0] = px; st[1] = py; st[2] = pz;
        while (bud >= 1 && g++ < 6000) { bud--; out = step(l, st); px = st[0]; py = st[1]; pz = st[2]; N++; if (N % stride === 0 || out) push(); if (out) break; }
        geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.setDrawRange(0, nv);
        hv.set(px * R, py * R, pz * R); head.position.copy(hv); head.visible = true; const r = Math.min(1, Math.hypot(px, py, pz)); bandRGB(2.8978e6 / smT(r), rgb); head.material.uniforms.uCol.value.setRGB(rgb[0], rgb[1], rgb[2]);
        if (out) finish(); }
      else if (fly > 0) { fly += dt; const d = 1 + fly * 0.9; hv.set(ex * d * R, ey * d * R, ez * d * R); head.position.copy(hv); hmark.set("Гэрэл: Дэлхий хүртэл 8 мин 19 с"); if (fly > 2.2) { fly = 0; head.visible = false; } }
    },
    read() { const r = Math.min(1, Math.hypot(px, py, pz)), Tk = smT(r), nm = 2.8978e6 / Tk; return [["Алхам N", fmt.num(st[3] + st[4], 6)], ["Төвөөс зай", r.toFixed(3), "R"], ["Туулсан зам", fmt.num(N * ell(), 4), "R"], ["Орчны температур", tStr(Tk)], ["Фотоны долгионы урт", fmt.num(nm, 3) + " нм (" + bandOf(nm) + ")"], ["Сүүлийн N / (Rг/ℓ)²", last ? fmt.num(last.Nm / (last.q * last.q), 3) : "—"]]; },
    busy: () => run, snap: () => ({ n: nRows }), load() {},
  };
} };

/* ======================= m05 — Нарны фотосфер (ирмэгийн харанхуйлал, грануляц) ======================= */
// I(μ)/I(1) = 1 − u(1 − μ) − v(1 − μ²) (Allen's Astrophysical Quantities, 4-р хэвлэл, §14.7-ийн ойролцоо утга); сүүлийн тоо — дискийн төвийн гэрэлтэлтийн температур
const FILT = { 0: [0.93, -0.23, [1.0, 0.62, 0.22], "Цагаан гэрэл", 550, 6300], 450: [0.99, -0.17, [0.5, 0.72, 1.3], "450 нм (хөх)", 450, 6350], 550: [0.93, -0.23, [0.72, 1.12, 0.55], "550 нм (ногоон)", 550, 6300], 650: [0.84, -0.23, [1.25, 0.6, 0.4], "650 нм (улаан)", 650, 6230], 1000: [0.64, -0.20, [1.1, 0.74, 0.66], "1 000 нм (нил улаан)", 1000, 6050] };
const FSER = { 450: 0, 550: 1, 0: 1, 650: 2, 1000: 3 };
MODES.m05 = { title: "Нарны фотосфер", scene: { unit: 1e6, sky: { mw: 0.4 }, bloom: 0.7 }, make(S, X) {
  const T = S.T, R = RS, sun = sunBody(S, { corona: { size: 2.2, k: 0.07, rays: 0.3 }, gain: 0.85 });
  const ring = S.circle(15, { color: "#7df9ff", opacity: 0.95, n: 64 }), ring2 = S.circle(2.5, { color: "#7df9ff", opacity: 0.9, n: 24 }), pv = new T.Vector3(), nv = new T.Vector3(), YV = new T.Vector3(0, 1, 0), mk = S.mark(() => pv, "", { color: "#9ff4ff" });
  S.line([[-0.5, 3, R * 1.0006], [0.5, 3, R * 1.0006]], { color: "#ffffff", opacity: 0.95 }); const gmp = new T.Vector3(0, 3.3, R * 1.0006), gmk = S.mark(() => (sun.dist < R * 1.2 ? gmp : null), "1 000 км — нэг грануль"), gT = S.target({ k: "gran", n: "Грануляц (ойроос)", pos: [0, 0, R], r: 12, dir: [0, 0.12, 1], dist: 2.2 });
  let scan = 0, acc = 0, seen = new Set(), fl = new Set(), near = false;
  const F = () => FILT[X.p.f] || FILT[0], xr = () => clamp(+X.p.x, 0, 0.99);
  const I = (x, f) => { const mu = Math.sqrt(1 - x * x); return (1 - f[0] * (1 - mu) - f[1] * (1 - mu * mu)) * (1 + (hash(x * 113 + f[4]) - 0.5) * 0.012); };
  const Tb = (ratio, f) => { const a = 1.4388e7 / f[4]; return a / Math.log(1 + (Math.exp(a / f[5]) - 1) / ratio); };
  function place() { const x = xr(); nv.set(x, 0, Math.sqrt(1 - x * x)); pv.copy(nv).multiplyScalar(R * 1.004); ring.position.copy(pv); ring.quaternion.setFromUnitVectors(YV, nv); ring2.position.copy(pv); ring2.quaternion.copy(ring.quaternion); mk.set("Фотометр: I / I₀ = " + I(x, F()).toFixed(3)); S.V.wake(); }
  function filt() { const f = F(); sun.sf.uLD.value.set(f[0], f[1]); sun.sf.uTint.value.set(f[2][0], f[2][1], f[2][2]); S.V.wake(); }
  function record() {
    const x = xr(), f = F(), key = X.p.f + ":" + x.toFixed(2); if (seen.has(key)) return false; seen.add(key); fl.add(f[4]);
    const mu = Math.sqrt(1 - x * x), v = I(x, f); X.row([f[3], x.toFixed(2), mu.toFixed(3), +(Math.acos(mu) * R2D).toFixed(1), v.toFixed(3), Math.round(Tb(v, f) / 10) * 10]); X.plot(FSER[X.p.f] ?? 1, +mu.toFixed(3), +v.toFixed(3)); X.step(1);
    if (seen.size >= 5) X.step(2); if (fl.size >= 2) X.step(3);
    if (seen.size >= 8 && fl.size >= 2) { X.result("Нарны диск ирмэг рүүгээ <b>харанхуйлна</b>: 550 нм-т ирмэгийн гэрэлтэлт төвийнхөөс ≈ 3 дахин бага, хөх гэрэлд (450 нм) бүр их, нил улаанд бага. Шалтгаан: төв рүү эгц харахад бид гүн, халуун давхаргыг (≈ 6 300 K), ирмэг рүү ташуу харахад өндөр, хүйтэн давхаргыг (≈ 5 000 K) хардаг. Иймд фотосферийн температур <b>өндрөөр буурдаг</b> — ердөө ≈ 400 км зузаан давхаргад 1 300 K-ээр. I(μ) хамаарал нь оддын агаар мандлын бүтцийг хэмжих үндсэн арга."); }
    return true;
  }
  return {
    goal: "Нарны харагдах гадарга — <b>фотосферийг</b> шүүлтүүртэй дурангаар судална. Фотометрийг дискийн төвөөс ирмэг рүү шилжүүлж гэрэлтэлт I(μ)-г хэмжин, <b>ирмэгийн харанхуйллын хууль</b>-ийг долгионы урт бүрд гаргаж, фотосферийн температур гүнээр хэрхэн өөрчлөгддөгийг тогтооно. Гадаргад ойртож буцалж буй грануляцийг ажиглана.",
    kit: ["Нарны бүтэн диск (бодит масштаб: 1 нэгж = 1 000 км), ойртоход ≈ 1 000 км-ийн грануль харагдана", "Шүүлтүүр: 450, 550, 650, 1 000 нм ба цагаан гэрэл", "Фотометрийн нүх (цэнхэр цагираг, ≈ 30 000 км)", "I/I₀ – μ график"],
    theory: "Фотосфер бол Нарны гэрэл сансарт гардаг ≈ 400 км зузаан давхарга; T<sub>eff</sub> = 5 772 K (Стефан–Больцман: L = 4πR²σT⁴).<br>Дискийн төвөөс r/R зайд харах шугам гадаргын нормальтай θ өнцөг үүсгэнэ: <b>μ = cos θ = √(1 − (r/R)²)</b>.<br>Ирмэгийн харанхуйлал: <b>I(μ)/I(1) = 1 − u(1 − μ) − v(1 − μ²)</b>; 550 нм-т u ≈ 0.93, v ≈ −0.23.<br>Эддингтон–Барбьерийн дүрэм: I(μ) ≈ B<sub>λ</sub>(T(τ = μ)) — бид үргэлж оптик гүн τ ≈ 1 хүртэл хардаг тул ташуу харахад илүү өндөр давхарга харагдана. Планкийн томьёогоор I-г гэрэлтэлтийн температур T<sub>b</sub> болгоно.<br><b>Грануляц</b>: конвекцийн бүсийн оройн эс; төв нь халуун хий хөөрөх тод хэсэг, зах нь хөрсөн хий живэх бараан суваг. Хэмжээ ≈ 1 000–1 500 км, амьдрах хугацаа 8–10 мин.",
    safety: "Коэффициентууд ойролцоо (Allen); гэрэлтэлтийн температурыг дискийн төвийн T<sub>b</sub> ≈ 6 300 K гэж авч тооцсон. Грануляцийн хөдөлгөөнийг хурдасгасан; алсаас харагдах том эсүүд нь супергрануляцийн (≈ 30 000 км) тодосгосон дүрс. Нарыг дурангаар зөвхөн тусгай шүүлтүүртэй ажиглана — хамгаалалтгүй харвал нүд гэмтэнэ!",
    steps: ["Шүүлтүүрээ сонго. Дискний ирмэг төвөөсөө бараан харагдаж буйг ажигла.", "«Фотометрийн байрлал»-ыг 0-ээс 0.98 хүртэл өөрчилж, байрлал бүрд «Бүртгэх» (эсвэл «Төвөөс ирмэг рүү скан»).", "Нэг шүүлтүүрээр дор хаяж 5 цэг авч I/I₀ – μ графикийг байгуул.", "Өөр шүүлтүүрээр (450 ба 1 000 нм) давтаж, аль өнгөнд харанхуйлал хүчтэйг харьцуул.", "«Гранул руу ойртох» товчоор гадаргад бууж, гранулын хэмжээг 1 000 км-ийн шугамтай жиш."],
    params: [{ k: "f", n: "Шүүлтүүр", opts: [[0, "Цагаан гэрэл"], [450, "450 нм (хөх)"], [550, "550 нм (ногоон)"], [650, "650 нм (улаан)"], [1000, "1 000 нм (нил улаан)"]], v: 0 }, { k: "x", n: "Фотометрийн байрлал r / R", min: 0, max: 0.98, step: 0.02, v: 0.5 }],
    actions: [{ k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "scan", n: "Төвөөс ирмэг рүү скан", icon: "play" }, { k: "zoom", n: "Гранул руу ойртох", icon: "eye" }],
    chart: { x: "μ = cos θ", y: "I / I₀", type: "both", series: [{ n: "450 нм", c: "#3b82f6" }, { n: "550 нм / цагаан", c: "#16a34a" }, { n: "650 нм", c: "#e11d48" }, { n: "1 000 нм", c: "#7c3aed" }] },
    cols: ["Шүүлтүүр", "r / R", "μ", "θ, °", "I / I₀", "T_b, K"],
    reset() { seen = new Set(); fl = new Set(); scan = 0; near = false; filt(); place(); S.frame({ focus: "sun", center: [0, 0, 0], w: 2.45 * R, h: 2.25 * R, dir: [0, 0, 1] }, 0); },
    onParam(k) { if (k === "f") { filt(); X.step(0); } place(); },
    onAction(k) {
      if (k === "rec") { if (!record()) X.note("Энэ цэгийг энэ шүүлтүүрээр хэмжсэн. Байрлал эсвэл шүүлтүүрээ соль."); }
      else if (k === "scan") { scan = 1; acc = 0.3; }
      else { near = !near; if (near) { S.goto(gT, { sec: 2.6 }); X.step(4); X.note("Грануль бүр Монгол орны хэмжээтэй; 8–10 минутад шинэчлэгдэнэ."); } else S.goHome(); X.act("zoom", { n: near ? "Бүтэн диск рүү буцах" : "Гранул руу ойртох" }); }
    },
    tick(dt) { if (!scan) return; acc += dt; const xs = [0, 0.3, 0.5, 0.7, 0.8, 0.9, 0.96, 0.98]; let g = 0; while (acc >= 0.3 && scan && g++ < 8) { acc -= 0.3; X.setParam("x", xs[scan - 1]); place(); record(); scan++; if (scan > xs.length) scan = 0; } },
    read() { const x = xr(), f = F(), mu = Math.sqrt(1 - x * x), v = I(x, f); return [["Шүүлтүүр", f[3]], ["Байрлал", x.toFixed(2) + " R = " + fmt.num(x * B.sun.r, 3), "км"], ["μ = cos θ", mu.toFixed(3) + " (θ = " + (Math.acos(mu) * R2D).toFixed(1) + "°)"], ["I / I₀", v.toFixed(3)], ["Гэрэлтэлтийн температур", fmt.num(Math.round(Tb(v, f) / 10) * 10, 4), "K"], ["Камерын өндөр", fmt.num(Math.max(0, sun.dist - R) * 1000, 3), "км"]]; },
    busy: () => !!scan, snap: () => ({ x: +X.p.x, f: +X.p.f }), load(s) { if (Number.isFinite(s.x)) X.setParam("x", clamp(s.x, 0, 0.98)); if (FILT[s.f]) { X.setParam("f", s.f); filt(); } place(); },
  };
} };

/* ======================= m06 — Нарны хромосфер (Hα ирмэг, спикул) ======================= */
// VAL-C загвар (Vernazza, Avrett, Loeser 1981), ойролцоо: өндөр км, T K, n_H см⁻³
const VALC = [[0, 6420, 1.2e17], [250, 4780, 2.4e16], [515, 4170, 2.1e15], [755, 5030, 4.2e14], [1065, 6040, 5e13], [1380, 6390, 1e13], [1750, 6690, 1.4e12], [2020, 7360, 2e11], [2110, 8400, 1.2e11], [2200, 24000, 3.5e10], [2300, 100000, 8e9], [2550, 450000, 2e9], [3000, 800000, 1.1e9]];
const valc = (h, j) => { h = clamp(h, 0, 3000); let i = 1; while (i < VALC.length - 1 && VALC[i][0] < h) i++; const f = (h - VALC[i - 1][0]) / (VALC[i][0] - VALC[i - 1][0]); return Math.exp(lerp(Math.log(VALC[i - 1][j]), Math.log(VALC[i][j]), f)); };
const VS_CHR = "varying vec3 vP; varying vec3 vC; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; vC = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; gl_Position = projectionMatrix * mv; }";
// хромосферийн бүрхүүл: харах шугамын дагуух замын уртыг аналитикаар бодно → ирмэг дээр тод улаан цагираг
const FS_CHR = `uniform vec3 uCol; uniform float uR; uniform float uH; uniform float uK; varying vec3 vP; varying vec3 vC;
void main(){ vec3 d = normalize(vP); float b = dot(vC, d); float c2 = dot(vC, vC); float Ro = uR + uH; float dO = b * b - c2 + Ro * Ro; if (dO <= 0.0) discard;
  float sO = sqrt(dO); float t0 = max(b - sO, 0.0), t1 = b + sO; if (t1 <= 0.0) discard; float path = t1 - t0; float dI = b * b - c2 + uR * uR;
  if (dI > 0.0) { float sI = sqrt(dI); if (b - sI > 0.0) path = b - sI - t0; else if (b + sI > 0.0) path = 0.0; }
  float I = 1.0 - exp(-path / (uH * 14.0)); gl_FragColor = vec4(uCol * I * uK, 1.0);${SP.GLSL.END}}`;
const VS_SPI = `attribute vec3 iDir; attribute vec3 iLean; attribute vec4 iPar; attribute float iK; uniform float uTime; uniform float uR; uniform float uW; varying vec2 vUv; varying float vA;
void main(){ float f = fract(uTime / iPar.y + iPar.z); float u = min(f / iPar.w, 1.0); float len = iPar.x * 4.0 * u * (1.0 - u);
  vec4 mb = modelViewMatrix * vec4(iDir * uR, 1.0); vec3 ax = normalize((modelViewMatrix * vec4(normalize(iDir + iLean), 0.0)).xyz); vec3 sd = normalize(cross(ax, normalize(mb.xyz)));
  float w = uW * (0.6 + 0.4 * iK) * (1.0 - 0.8 * position.y); vec3 p = mb.xyz + ax * (len * position.y) + sd * (position.x * w);
  vUv = vec2(position.x + 0.5, position.y); vA = iK * step(f, iPar.w) * smoothstep(0.0, 0.06, u) * smoothstep(1.0, 0.92, u); gl_Position = projectionMatrix * vec4(p, 1.0); }`;
const FS_SPI = `uniform vec3 uCol; uniform float uK; varying vec2 vUv; varying float vA;
void main(){ float a = pow(max(1.0 - abs(vUv.x * 2.0 - 1.0), 0.0), 1.4) * (1.0 - 0.55 * vUv.y) * vA; gl_FragColor = vec4(uCol * a * uK, 1.0);${SP.GLSL.END}}`;
const GSUN = 274;   // м/с²
// мөшгөх 6 спикул: [v₀ км/с, соронзон хоолойн налуу θ°] → a = g·cos θ, L = v₀²/2a (км), τ = 2v₀/a (с) — налуу хоолойн дагуух баллистик хөдөлгөөн
const SPIC = [[20, 40], [24, 55], [28, 65], [32, 72], [25, 60], [30, 50]].map(([v, th], i) => { const a = GSUN * Math.cos(th * D2R); return { i, v, th, a, L: v * v * 1e3 / (2 * a), life: 2 * v * 1e3 / a, x: (i - 2.5) * 4.4, sg: i % 2 ? 1 : -1 }; });
const HA = { ha: ["Hα 656.3 нм", [1.0, 0.17, 0.14]], cak: ["Ca II K 393.4 нм", [0.46, 0.26, 1.0]], white: ["Цагаан гэрэл", [1, 1, 1]] };
MODES.m06 = { title: "Нарны хромосфер", scene: { unit: 1e6, sky: { mw: 0.3 }, bloom: 0.8 }, make(S, X) {
  const T = S.T, R = RS, HC = 2.1, ZL = -22.5, sun = sunBody(S, { corona: false, gain: 0.72 }), rnd = SP.rng(606);
  const cu = { uCol: { value: new T.Vector3(1, 0.17, 0.14) }, uR: { value: R }, uH: { value: HC }, uK: { value: 0.9 } };
  const chr = new T.Mesh(new T.SphereGeometry(R + HC, S.lo ? 64 : 128, S.lo ? 40 : 80), new T.ShaderMaterial({ vertexShader: VS_CHR, fragmentShader: FS_CHR, uniforms: cu, transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, side: T.BackSide })); chr.renderOrder = 5; chr.frustumCulled = false; sun.g.add(chr);
  // спикулын «ой»: +Y орчмын 17°-ийн малгайд (камерын харах ирмэг), GPU дээр хөдөлнө
  const NS = S.lo ? 2600 : 8000, base = new T.PlaneGeometry(1, 1, 1, 5); base.translate(0, 0.5, 0); const ig = new T.InstancedBufferGeometry(); ig.index = base.index; ig.setAttribute("position", base.attributes.position); ig.instanceCount = NS;
  const aD = new Float32Array(NS * 3), aL = new Float32Array(NS * 3), aP = new Float32Array(NS * 4), aK = new Float32Array(NS), v = new T.Vector3(), w = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3();
  for (let i = 0; i < NS; i++) {
    let vel, th, life, len, k = 0.55 + 0.5 * rnd(), ph = rnd(), az = rnd() * TAU, fa = 0.5 + 0.4 * rnd();
    if (i < 6) { const s = SPIC[i]; v.set(s.x, R, ZL).normalize(); th = s.th; len = s.L / 1e3; life = s.life; k = 2.0; az = s.sg > 0 ? 0 : Math.PI; fa = life / (life + 40); ph = 0.8 - i * 0.11; }
    else { const c = 1 - rnd() * (1 - Math.cos((i % 5 < 3 ? 7 : 17) * D2R)), sn = Math.sqrt(1 - c * c), a = rnd() * TAU; v.set(sn * Math.cos(a), c, sn * Math.sin(a)); vel = 16 + 20 * rnd(); th = 15 + 60 * rnd(); const acc = GSUN * Math.cos(th * D2R); len = vel * vel / (2 * acc); life = 2 * vel * 1e3 / acc; }
    e1.set(1, 0, 0).addScaledVector(v, -v.x).normalize(); e2.crossVectors(v, e1); w.copy(e1).multiplyScalar(Math.cos(az)).addScaledVector(e2, Math.sin(az)).multiplyScalar(Math.tan(th * D2R));
    aD.set([v.x, v.y, v.z], i * 3); aL.set([w.x, w.y, w.z], i * 3); aP.set([len, life / fa, ph, fa], i * 4); aK[i] = k;
  }
  ig.setAttribute("iDir", new T.InstancedBufferAttribute(aD, 3)); ig.setAttribute("iLean", new T.InstancedBufferAttribute(aL, 3)); ig.setAttribute("iPar", new T.InstancedBufferAttribute(aP, 4)); ig.setAttribute("iK", new T.InstancedBufferAttribute(aK, 1));
  const su = { uTime: { value: 0 }, uR: { value: R * 1.0005 }, uW: { value: 0.26 }, uCol: { value: new T.Vector3(1, 0.16, 0.13) }, uK: { value: 0.4 } };
  const spi = new T.Mesh(ig, new T.ShaderMaterial({ vertexShader: VS_SPI, fragmentShader: FS_SPI, uniforms: su, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); spi.frustumCulled = false; spi.renderOrder = 7; sun.g.add(spi);
  // протуберанц: ирмэгийн цаана өргөгдсөн хүйтэн (≈ 8 000 K) хийн нум
  const pc = new T.Vector3(-30, R, -64).normalize(), prom = S.puffs({ n: S.lo ? 170 : 420, seed: 21, gain: 0.42, fade: [0.1, 0.6], at: (i, r) => { const s = r(), hang = r() < 0.45 ? r() : 1, hgt = 30 * Math.pow(Math.sin(Math.PI * s), 0.7) * hang + 1, x = -30 + (s - 0.5) * 50; v.set(x + SP.gauss(r) * 1.4, R, -64 + SP.gauss(r) * 2.2).normalize().multiplyScalar(R + hgt + SP.gauss(r) * 1.2);
    return { p: [v.x, v.y, v.z], s: 2.4 + 3.6 * r(), c: [1.0, 0.16 + 0.1 * r(), 0.18], a: 0.07 + 0.12 * r() }; } });
  S.target({ k: "prom", n: "Протуберанц", pos: [pc.x * (R + 14), pc.y * (R + 14), pc.z * (R + 14)], r: 30, dist: 3.4, dir: [0.1, 0.2, 1] }); S.target({ k: "limb", n: "Спикулын ой (ирмэг)", pos: [0, R, ZL], r: 14, dist: 3.6, dir: [0, 0.05, 1] });
  S.mark(new T.Vector3(pc.x * (R + 36), pc.y * (R + 36), pc.z * (R + 36)), "Протуберанц (≈ 30 000 км өндөр)", { color: "#ff9aa0" });
  const bases = SPIC.map((s) => new T.Vector3(s.x, R, ZL).normalize()), axes = SPIC.map((s, i) => { e1.set(1, 0, 0).addScaledVector(bases[i], -bases[i].x).normalize(); return bases[i].clone().addScaledVector(e1, s.sg * Math.tan(s.th * D2R)).normalize(); });
  const tips = SPIC.map(() => new T.Vector3()); SPIC.forEach((s, i) => S.mark(() => tips[i], "№" + (i + 1), { color: "#ffd6d6" })); const ruler = S.line([[0, 0, 0], [0, 1, 0]], { color: "#ffe066", opacity: 0.95 });
  const hv = new T.Vector3(), hmk = S.mark(() => hv, "", { color: "#9ff4ff" }), hline = S.line([[0, 0, 0], [1, 0, 0]], { color: "#7df9ff", opacity: 0.9 });
  let t = 0, meas = null, lastS = -1, got = new Set(), Lnow = 0;
  const PH = (s) => 0.8 - s.i * 0.11, cyc = (s, tt) => tt / (s.life + 40) + PH(s), lenOf = (s, tt) => { const c = cyc(s, tt), f = c - Math.floor(c), fa = s.life / (s.life + 40); if (f >= fa) return 0; const u = f / fa; return s.L * 4 * u * (1 - u); };
  const sel = () => SPIC[clamp((+X.p.s | 0) - 1, 0, 5)];
  function filt() { const f = HA[X.p.f] || HA.ha, wl = X.p.f === "white"; sun.sf.uHa.value = wl ? 0 : 1; sun.sf.uHaCol.value.set(f[1][0], f[1][1] + 0.03, f[1][2]); cu.uCol.value.set(f[1][0], f[1][1], f[1][2]); cu.uK.value = wl ? 0.03 : 0.9; su.uCol.value.set(f[1][0], f[1][1] + 0.03, f[1][2] + 0.03); su.uK.value = wl ? 0.02 : 0.4; prom.u.uGain.value = wl ? 0.015 : 0.42; S.V.wake(); }
  function probe() { const h = clamp(+X.p.h, 0, 3000), y = h / 1000 - 0.17; hv.set(15.6, R + y, ZL); hmk.set("h = " + fmt.num(h, 4) + " км · T = " + fmt.num(valc(h, 1), 3) + " K"); const p = hline.geometry.attributes.position; p.setXYZ(0, 12.6, R + y, ZL); p.setXYZ(1, 15.2, R + y, ZL); p.needsUpdate = true; hline.geometry.computeBoundingSphere(); S.V.wake(); }
  S.clock.text = () => "Хугацаа: " + fmt.time(t);
  return {
    goal: "Фотосферийн дээрх нимгэн улаан давхарга — <b>хромосферийг</b> Hα шүүлтүүрээр Нарны ирмэг дээр ажиглана. Хий оргилж буй <b>спикулын</b> урт–хугацааны муруйг хэмжиж хурд, удаашрал, соронзон хоолойн налууг тооцон, зондоор температур өндрөөр хэрхэн «эсрэгээр» өсдгийг тогтооно.",
    kit: ["Нарны ирмэгийн ойрын зураг (1 нэгж = 1 000 км): хромосфер ≈ 2 100 км зузаан", "Нарийн зурвасын шүүлтүүр: Hα 656.3 нм, Ca II K 393.4 нм, цагаан гэрэл", "Мөшгөх 6 спикул (№1–6), урт хэмжигч шар шугам, секунд хэмжигч", "Өндрийн зонд: VAL-C загварын T(h), n(h)"],
    theory: "Хромосфер (грек. «өнгөт бүрхүүл») фотосферээс 10⁴ дахин сийрэг тул цагаан гэрэлд харагдахгүй; зөвхөн бүтэн хиртэлтийн үед эсвэл устөрөгчийн <b>Hα (656.3 нм)</b> шугамаар улаан өнгөөр харагдана.<br>Температур эхлээд буурч h ≈ 500 км-т <b>4 170 K</b> (минимум) болоод дээшээ дахин өсөж, h ≈ 2 100–2 300 км-ийн нимгэн шилжилтийн давхаргад 10 000 K-ээс 1 сая K руу үсэрнэ.<br><b>Спикул</b> — соронзон хоолойн дагуу 15–35 км/с хурдтай оргилох хийн тийрэлт; Наран дээр аль ч агшинд ≈ 10⁵–10⁶ ширхэг бий.<br>Хоолойн дагуух баллистик хөдөлгөөн: L(t) = v₀t − a·t²/2. Хэмжсэн L<sub>max</sub> ба амьдрах хугацаа τ-аас: <b>v₀ = 4L<sub>max</sub>/τ</b>, <b>a = 8L<sub>max</sub>/τ²</b>. Хоолой босоо тэнхлэгээс θ өнцгөөр налсан бол a = g☉·cos θ, g☉ = 274 м/с².",
    safety: "Спикулыг налуу соронзон хоолойн дагуух цэвэр баллистик хөдөлгөөнөөр загварчилсан (бодитоор цохилтын долгион, соронзон хүч нэмж оролцоно). Мөшгөх спикулыг тод, өргөн болгосон. T(h), n(h) — VAL-C загварын ойролцоо утга.",
    steps: ["Hα шүүлтүүрээр ирмэг дээрх улаан цагираг, спикулын ой, протуберанцыг ажигла; цагаан гэрэлд шилжүүлж юу алга болохыг хар.", "Спикулаа сонгоод «Спикулыг хэмжих» товчийг дар: дараагийн оргилолтын L(t) муруй графикт зурагдана.", "Хүснэгтээс v₀, a-г уншиж a-г g☉ = 274 м/с²-тэй харьцуул; θ = arccos(a/g☉) нь спикулын харагдах налуутай таарч байна уу?", "Дор хаяж 4 спикулыг хэмж.", "«Зондын өндөр»-ийг 0-ээс 3 000 км хүртэл өөрчилж температурын минимум ба огцом үсрэлтийн өндрийг ол."],
    params: [{ k: "f", n: "Шүүлтүүр", opts: [["ha", "Hα 656.3 нм"], ["cak", "Ca II K 393.4 нм"], ["white", "Цагаан гэрэл"]], v: "ha" }, { k: "s", n: "Мөшгөх спикул", opts: SPIC.map((s) => [s.i + 1, "№" + (s.i + 1)]), v: 1 }, { k: "rate", n: "Цагийн хурд", opts: [[15, "15 с/с"], [30, "30 с/с"], [60, "1 мин/с"], [120, "2 мин/с"]], v: 60 }, { k: "h", n: "Зондын өндөр", u: "км", min: 0, max: 3000, step: 50, v: 500 }],
    actions: [{ k: "meas", n: "Спикулыг хэмжих", pri: true, icon: "timer" }, { k: "home", n: "Ирмэг рүү буцах", icon: "eye" }],
    chart: { x: "Хугацаа, с", y: "Урт L, км", type: "both", series: [{ n: "L(t)", c: "#e11d48" }] },
    cols: ["Спикул", "L max, км", "τ, с", "v₀, км/с", "a, м/с²", "a / g☉", "θ, °"],
    reset() { t = 0; meas = null; got = new Set(); filt(); probe(); S.view({ focus: "sun", pos: [0, R + 2.6, 30], target: [0, R + 4.2, ZL] }, 0); },
    onParam(k) { if (k === "f") { filt(); X.step(0); } else if (k === "h") { probe(); X.step(4); } else if (k === "s") meas = null; },
    onAction(k) { if (k === "home") { S.goHome(); return; } const s = sel(), c0 = cyc(s, t), want = ((Math.ceil(c0) - c0) * (s.life + 40) + s.life) / 6, rt = [15, 30, 60, 120].reduce((p, c) => (Math.abs(Math.log(c / want)) < Math.abs(Math.log(p / want)) ? c : p)); X.setParam("rate", rt);
      meas = { s, c0: Math.floor(c0), on: false, max: 0 }; X.plotClear(); lastS = -1; X.note("№" + (s.i + 1) + " спикулын дараагийн оргилолтыг хүлээж байна…"); },
    tick(dt) {
      let rem = Math.min(dt, 0.5) * (+X.p.rate || 60);
      while (rem > 0) { const h = Math.min(rem, 4); rem -= h; t += h;
        if (meas) { const s = meas.s, c = cyc(s, t), ci = Math.floor(c);
          if (!meas.on && ci > meas.c0) { meas.on = true; meas.ci = ci; meas.t0 = (ci - PH(s)) * (s.life + 40); }
          if (meas.on) { const el = t - meas.t0, Lm = lenOf(s, t), k = Math.floor(el / (s.life / 18));
            if (ci === meas.ci && el < s.life) { if (k !== lastS) { lastS = k; const Lv = Math.max(0, Lm + (hash(k * 7 + s.i) - 0.5) * 50); meas.max = Math.max(meas.max, Lv); X.plot(0, Math.round(el), Math.round(Lv)); } }
            else { const tau = s.life + (hash(s.i * 3.3) - 0.5) * 6, Lx = Math.max(meas.max, s.L * (0.985 + 0.02 * hash(s.i * 9.1))), v0 = 4 * Lx / tau, a = 8 * Lx * 1e3 / (tau * tau); meas = null;
              X.row(["№" + (s.i + 1), Math.round(Lx / 10) * 10, Math.round(tau), v0.toFixed(1), Math.round(a), (a / GSUN).toFixed(2), a < GSUN ? Math.round(Math.acos(a / GSUN) * R2D) : 0]); got.add(s.i); X.step(1); X.step(2);
              if (got.size >= 4) { X.step(3); X.result("Спикулууд <b>15–35 км/с</b> хурдтай оргилж 3–12 минут амьдарна, урт нь 1 000–6 000 км. Хэмжсэн удаашрал a нь Нарны таталцлын хурдатгал g☉ = 274 м/с²-ээс <b>үргэлж бага</b>: хий босоо биш, <b>налуу соронзон хоолойн</b> дагуу хөдөлдөг тул a = g☉·cos θ. Их налуутай спикул удаан амьдарч, хол хүрнэ. Зондын хэмжилт: температур 500 км-т 4 170 K хүртэл буураад дээшээ өсөж, ≈ 2 200 км-т сая K руу үсэрдэг — хромосфер, титмийг халаах механизм өнөөг хүртэл бүрэн тайлагдаагүй."); } } } }
      }
      su.uTime.value = t;
      for (let i = 0; i < 6; i++) { const Lk = lenOf(SPIC[i], t) / 1e3; tips[i].copy(bases[i]).multiplyScalar(R).addScaledVector(axes[i], Lk + 0.5); }
      const s = sel(); Lnow = lenOf(s, t); const p = ruler.geometry.attributes.position; v.copy(bases[s.i]).multiplyScalar(R * 1.0005); w.copy(v).addScaledVector(axes[s.i], Lnow / 1e3); p.setXYZ(0, v.x + 0.25, v.y, v.z); p.setXYZ(1, w.x + 0.25, w.y, w.z); p.needsUpdate = true; ruler.geometry.computeBoundingSphere();
    },
    read() { const h = clamp(+X.p.h, 0, 3000), s = sel(); return [["Спикул №" + (s.i + 1) + " урт", fmt.num(Math.round(Lnow), 4), "км"], ["Төлөв", meas ? (meas.on ? "хэмжиж байна…" : "оргилолтыг хүлээж байна") : Lnow > 0 ? "оргилж байна" : "амарч байна"], ["Зондын өндөр", fmt.num(h, 4), "км"], ["Температур T(h)", fmt.num(valc(h, 1), 3), "K"], ["Устөрөгчийн нягт", fmt.sci(valc(h, 2), 2), "см⁻³"], ["Давхарга", h < 500 ? "фотосферийн орой" : h < 2100 ? "хромосфер" : h < 2400 ? "шилжилтийн давхарга" : "титэм"]]; },
    busy: () => !!meas, snap: () => ({ t }), load(s) { if (Number.isFinite(s.t)) t = s.t; },
  };
} };

/* ======================= m07 — Нарны корона (коронограф, Nₑ(r) → температур) ======================= */
// Титмийн дүрс: экваторын стример, туйлын цацраг (plume); радиал уналт — Baumbach-ийн томьёо (K+F титэм, 10⁻⁶ B☉ нэгжээр)
const FS_COR = `uniform vec3 uCol; uniform float uTime; uniform float uK; uniform float uAct; uniform float uRel; uniform float uRim; uniform vec2 uPole; varying vec2 vQ;
${SP.GLSL.NOISE}
void main(){ float r = length(vQ) * uRel; if (r < 0.985) discard; vec2 dn = vQ / max(length(vQ), 1e-5); float cl = abs(dot(dn, uPole));
  float belt = exp(-pow(cl / mix(0.42, 1.7, uAct), 2.0));
  float n1 = fbm(vec3(dn * 2.3, 3.0 + uTime * 0.012)); float n2 = fbm(vec3(dn * 7.0, r * 0.3 + uTime * 0.02)); float n3 = fbm(vec3(dn * 24.0, r * 0.5 + 5.0));
  float str = belt * (0.25 + 1.5 * n1 * n1) * (0.55 + 0.9 * n2); float plume = (1.0 - uAct) * smoothstep(0.7, 0.97, cl) * n3 * n3 * 1.3;
  float Bm = 0.0532 * pow(r, -2.5) + 1.425 * pow(r, -7.0) + 2.565 * pow(r, -17.0);
  float reach = mix(1.0, 0.2, smoothstep(1.15, 4.0, r) * (1.0 - belt));
  float I = Bm * (0.22 + 1.7 * str + plume) * reach * (0.75 + 0.5 * n3) * smoothstep(uRel, uRel * 0.55, r);
  vec3 col = uCol * pow(I, 0.42) * uK + vec3(1.0, 0.22, 0.3) * uRim * exp(-pow((r - 1.004) / 0.012, 2.0)) * 1.6;
  gl_FragColor = vec4(col, 1.0);${SP.GLSL.END}}`;
const CREG = { eq: { n: "Экваторын стример", pa: 90, n0: 3.6e8, T: 1.5 }, mid: { n: "Дунд өргөрөг (45°)", pa: 45, n0: 2.3e8, T: 1.3 }, pole: { n: "Туйлын титмийн нүх", pa: 0, n0: 0.9e8, T: 1.0 } };
const LAMBDA0 = C.G * C.Msun * 0.6 * 1.6726e-27 / (C.k * C.Rsun) / 1e6;   // GMμm_H/(kR) = 13.9 сая K (μ = 0.6)
MODES.m07 = { title: "Нарны корона", scene: { unit: 1e6, sky: { mw: 0.35 }, bloom: 1.1 }, make(S, X) {
  const T = S.T, R = RS, REL = 9, sun = sunBody(S, { corona: false, gain: 0.9 });
  const occ = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ vertexShader: VS_BILL, fragmentShader: "varying vec2 vQ; void main(){ if (length(vQ) > 1.0) discard; gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); }", uniforms: { uSize: { value: R * 1.002 } }, transparent: true, depthTest: false, depthWrite: false })); occ.frustumCulled = false; occ.renderOrder = 8; sun.g.add(occ);
  const cu = { uCol: { value: new T.Vector3(0.93, 0.96, 1.0) }, uTime: sun.u.uTime, uK: { value: 1 }, uAct: { value: 0 }, uRel: { value: REL }, uRim: { value: 1 }, uPole: { value: new T.Vector2(0, 1) }, uSize: { value: REL * R } };
  const cor = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ vertexShader: VS_BILL, fragmentShader: FS_COR, uniforms: cu, defines: { OCT: 3 }, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); cor.frustumCulled = false; cor.renderOrder = 9; sun.g.add(cor);
  const pvv = new T.Vector3(); cor.onBeforeRender = (r, sc, cam) => { pvv.set(0, 1, 0).transformDirection(cam.matrixWorldInverse); const l = Math.hypot(pvv.x, pvv.y); if (l > 0.05) cu.uPole.value.set(pvv.x / l, pvv.y / l); };
  const NP = S.lo ? 260 : 700, NST = 10, puffs = S.puffs({ n: NP, seed: 8, gain: 0.2, fade: [0.2, 1.2] }), wind = S.wind({ n: S.lo ? 500 : 1800, rMin: 1.3 * R, rMax: 9 * R, speed: 0.07, color: "#fff4e0", size: R * 0.02, gain: 0.45 });
  function streamers() { const act = X.p.act === "max" ? 1 : 0, rr = SP.rng(31 + act), dirs = []; for (let i = 0; i < NST; i++) { const la = (rr() - 0.5) * 2 * (act ? 70 : 16) * D2R, lo = (i + rr() * 0.6) / NST * TAU; dirs.push([Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)]); }
    for (let i = 0; i < NP; i++) { const d = dirs[i % NST], r = 1.12 + 4.6 * Math.pow(rr(), 1.5), j = (0.04 + 0.05 * r) * R; puffs.set(i, { p: [d[0] * r * R + SP.gauss(rr) * j, d[1] * r * R + SP.gauss(rr) * j * 0.6, d[2] * r * R + SP.gauss(rr) * j], s: (0.22 + 0.2 * r) * R, c: [0.95, 0.96, 1.0], a: 0.16 * Math.pow(r, -1.9) }); } puffs.commit(); }
  const pp = new T.Vector3(), ring = S.circle(0.07 * R, { normal: [0, 0, 1], color: "#7df9ff", opacity: 0.95, n: 48 }), pg = S.glow([0, 0, 0], { size: 0.12 * R, color: "#7df9ff", k: 1.6, fall: 2 }), pmk = S.mark(() => pp, "", { color: "#9ff4ff" }), slit = S.line([[0, 0, 0], [1, 0, 0]], { color: "#7df9ff", opacity: 0.3 });
  S.target({ k: "cor", n: "Титэм (стример)", pos: [3 * R, 0, 0], r: R, dist: 3 });
  let data = {}, scan = 0, acc = 0, fitT = 0, fitS = 0, doneReg = new Set();
  const reg = () => CREG[X.p.reg] || CREG.eq, act = () => (X.p.act === "max" ? 1 : 0), rr0 = () => clamp(+X.p.r, 1.05, 3.6);
  const model = () => { const g = reg(), a = act(), m = CREG.mid; let n0 = g.n0, Tm = g.T + (X.p.reg === "pole" ? 0 : 0.45 * a); if (X.p.reg === "pole" && a) { n0 = lerp(g.n0, m.n0, 0.8); Tm = lerp(g.T, m.T + 0.45, 0.8); } if (a) n0 *= 1.6; return { n0, Tm }; };
  const ne = (r) => { const m = model(); return m.n0 * Math.exp(-(LAMBDA0 / m.Tm) * (1 - 1 / r)) * (1 + (hash(r * 71 + reg().pa + act() * 13) - 0.5) * 0.08); };
  const baum = (r) => (0.0532 * Math.pow(r, -2.5) + 1.425 * Math.pow(r, -7) + 2.565 * Math.pow(r, -17)) * 1e-6;
  function place() { const g = reg(), r = rr0(), a = g.pa * D2R; pp.set(Math.sin(a) * r * R, Math.cos(a) * r * R, 0); ring.position.copy(pp); pg.position.copy(pp); pmk.set("Фотометр: r = " + r.toFixed(2) + " R☉");
    const p = slit.geometry.attributes.position; p.setXYZ(0, Math.sin(a) * 1.05 * R, Math.cos(a) * 1.05 * R, 0); p.setXYZ(1, Math.sin(a) * 3.7 * R, Math.cos(a) * 3.7 * R, 0); p.needsUpdate = true; slit.geometry.computeBoundingSphere(); S.V.wake(); }
  function look() { const on = !!X.p.occ; occ.visible = on; sun.u.uGain.value = on ? 0 : 0.9; cu.uK.value = on ? 0.8 : 0.03; cu.uRim.value = on ? 1 : 0; cu.uAct.value = act(); puffs.u.uGain.value = on ? 0.2 : 0.015; wind.u.uGain.value = on ? 0.4 : 0.03; S.V.wake(); }
  const key = () => X.p.reg + ":" + X.p.act;
  function fit() { const a = data[key()] || []; fitT = fitS = 0; if (a.length < 3) { X.plotSet(3, []); return; } let sx = 0, sy = 0, sxx = 0, sxy = 0; for (const q of a) { sx += q[0]; sy += q[1]; sxx += q[0] * q[0]; sxy += q[0] * q[1]; } const n = a.length, d = n * sxx - sx * sx; if (Math.abs(d) < 1e-12) return;
    fitS = (n * sxy - sx * sy) / d; const b = (sy - fitS * sx) / n; fitT = LAMBDA0 / fitS; X.plotSet(3, [[0.27, +(fitS * 0.27 + b).toFixed(3)], [0.95, +(fitS * 0.95 + b).toFixed(3)]]); }
  function record() {
    const r = rr0(), k = key(), a = data[k] || (data[k] = []); if (a.some((q) => Math.abs(q[0] - 1 / r) < 1e-4)) return false; const v = ne(r); a.push([+(1 / r).toFixed(4), +Math.log(v).toFixed(3)]); a.sort((p, q) => p[0] - q[0]);
    X.row([reg().n + (act() ? " (макс.)" : " (мин.)"), r.toFixed(2), (1 / r).toFixed(3), fmt.sci(v, 3), Math.log(v).toFixed(2), fmt.sci(baum(r), 2)]); X.plotSet(X.p.reg === "eq" ? 0 : X.p.reg === "mid" ? 1 : 2, a); fit(); X.step(2);
    if (a.length >= 4 && fitT > 0) { X.step(3); doneReg.add(k); const m = fitT;
      X.result("«" + reg().n + "» мужид ln Nₑ нь 1/r-ээс шугаман хамаарч, налуу = " + fitS.toFixed(1) + " → <b>T ≈ " + m.toFixed(2) + " сая K</b>. Титэм фотосферээс (5 772 K) ≈ " + Math.round(m * 1e6 / 5772) + " дахин халуун! Дулаан халуунаас хүйтэн рүү урсдаг атал гадна давхарга нь дотроосоо халуун байгаа нь «титмийн халалтын асуудал» — соронзон долгион ба бичил дэлбэрэлт (нанофлер) халаадаг гэж үздэг." + (doneReg.size >= 2 ? " Титмийн нүх нь стримерээс сийрэг, хүйтэн: тэндээс хурдан нарны салхи (≈ 750 км/с) урсана." : "")); if (doneReg.size >= 2) X.step(4); }
    return true;
  }
  return {
    goal: "Нарны хамгийн гадна, сая градусын халуун агаар мандал — <b>титмийг</b> коронографаар (хиймэл хиртэлт) ажиглана. Фотометрээр электроны нягт Nₑ-г төвөөс янз бүрийн зайд хэмжиж, <b>ln Nₑ – 1/r</b> шулууны налуугаас титмийн температурыг өөрөө гаргана.",
    kit: ["Коронограф: Нарны дискийг халхалж, 10⁶ дахин бүдэг титмийг ил гаргана", "Туйлшруулагч фотометр (цэнхэр цагираг) — K-титмийн гэрэлтэлтээс Nₑ-г тооцно", "Гурван муж: экваторын стример, дунд өргөрөг, туйлын титмийн нүх", "ln Nₑ – 1/r график, шугаман тохируулга"],
    theory: "Титмийн гэрэл нь фотосферийн гэрэл чөлөөт электронд сарнисан гэрэл (K-титэм) тул гэрэлтэлт нь электроны нягтыг заана.<br>Изотерм, гидростатик тэнцвэртэй агаар мандалд: <b>Nₑ(r) = N₀·exp[−(G·M·μ·m<sub>H</sub> / k·T·R)·(1 − R/r)]</b>.<br>Иймд ln Nₑ нь R/r-ээс шугаман хамаарна; налуу нь <b>s = G·M·μ·m<sub>H</sub> / (k·T·R) = 13.9 сая K / T</b> (μ = 0.6). Эндээс <b>T = 13.9 сая K / s</b>.<br>Титмийн гэрэлтэлт дискнийхээс 10⁶ дахин бага (r = 1.1 R-т) тул зөвхөн бүтэн хиртэлт эсвэл коронографаар харагдана. Идэвхжлийн минимумд стример экваторын дагуу сунаж, туйлд титмийн нүх нээгдэнэ; максимумд стример бүх чиглэлд тархана.",
    safety: "Изотерм гидростатик загвар 1.1–3.5 R☉-т ойролцоогоор хүчинтэй; цаашаа титэм нарны салхи болон тэлнэ. Титмийн тод байдлыг дэлгэцэнд логарифмаар шахсан. Хэмжилтэд ±4% шуугиан нэмсэн. Бүтэн хиртэлтийг зөвхөн бүтэн фазын үед л нүцгэн нүдээр харж болно!",
    steps: ["«Коронографын халхавч»-ийг унтрааж асаа: халхавчгүйгээр титэм яагаад харагдахгүй байна вэ?", "Мужаа сонгож, фотометрийг r = 1.1 R☉-т тавиад «Бүртгэх».", "r-ийг 3.5 R☉ хүртэл алхмаар нэмж дор хаяж 4 цэг ав (эсвэл «Радиал скан»).", "Графикийн шулууны налуугаас гарсан температурыг унш: T = 13.9 сая K / налуу.", "Туйлын титмийн нүх ба идэвхжлийн максимумд давтаж, нягт, температурыг харьцуул."],
    params: [{ k: "reg", n: "Муж", opts: [["eq", "Экваторын стример"], ["mid", "Дунд өргөрөг (45°)"], ["pole", "Туйлын титмийн нүх"]], v: "eq" }, { k: "r", n: "Фотометрийн зай r", u: "R☉", min: 1.1, max: 3.5, step: 0.05, v: 1.5 }, { k: "act", n: "Нарны идэвхжил", opts: [["min", "Минимум"], ["max", "Максимум"]], v: "min" }, { k: "occ", n: "Коронографын халхавч", bool: true, v: true }],
    actions: [{ k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "scan", n: "Радиал скан", icon: "play" }],
    chart: { x: "R☉ / r", y: "ln Nₑ (см⁻³)", type: "both", series: [{ n: "Стример", c: "#e11d48" }, { n: "45°", c: "#f59e0b" }, { n: "Титмийн нүх", c: "#2563eb" }, { n: "Шугаман тохируулга", c: "#64748b" }] },
    cols: ["Муж", "r, R☉", "R☉ / r", "Nₑ, см⁻³", "ln Nₑ", "B / B☉"],
    reset() { data = {}; scan = 0; fitT = fitS = 0; doneReg = new Set(); streamers(); look(); place(); S.frame({ focus: "sun", center: [0, 0, 0], w: 9.5 * R, h: 7 * R, dir: [0, 0, 1] }, 0); },
    onParam(k) { if (k === "occ") { look(); X.step(0); } else if (k === "act") { streamers(); look(); fit(); } else if (k === "reg") { fit(); X.step(1); } place(); },
    onAction(k) { if (k === "rec") { if (!record()) X.note("Энэ зайд хэмжсэн. Фотометрийн зайг өөрчил."); } else { scan = 1; acc = 0.3; } },
    tick(dt) { if (!scan) return; acc += dt; const rs = [1.1, 1.2, 1.35, 1.5, 1.75, 2.0, 2.5, 3.0, 3.5]; let g = 0; while (acc >= 0.3 && scan && g++ < 9) { acc -= 0.3; X.setParam("r", rs[scan - 1]); place(); record(); scan++; if (scan > rs.length) scan = 0; } },
    read() { const r = rr0(), v = ne(r); return [["Муж", reg().n], ["Зай", r.toFixed(2) + " R☉ = " + fmt.num(r * B.sun.r / 1e6, 3), "сая км"], ["Электроны нягт Nₑ", fmt.sci(v, 3), "см⁻³"], ["K-титмийн гэрэлтэлт", fmt.sci(baum(r), 2), "B☉"], ["Налуу d ln Nₑ / d(R/r)", fitS ? fitS.toFixed(2) : "—"], ["Титмийн температур", fitT ? fitT.toFixed(2) : "—", "сая K"]]; },
    busy: () => !!scan, snap: () => ({ r: +X.p.r }), load(s) { if (Number.isFinite(s.r)) { X.setParam("r", clamp(s.r, 1.1, 3.5)); place(); } },
  };
} };

/* ======================= m08 — Нарны толбоны судалгаа (ялгаварт эргэлт) ======================= */
// Од зүйн эргэлтийн хурд (°/хоног), Snodgrass & Ulrich (1990): ω = 14.713 − 2.396·sin²φ − 1.787·sin⁴φ
const OMEGA = (lat) => { const s = Math.sin(lat * D2R), s2 = s * s; return 14.713 - 2.396 * s2 - 1.787 * s2 * s2; };
const SPOTS = [[8, 0.024, -38], [-14, 0.032, 12], [22, 0.027, -70], [-27, 0.021, 40], [35, 0.024, -15], [3, 0.019, 100], [-40, 0.017, 170]];   // өргөрөг °, өнцгийн радиус рад, эхний уртраг °
MODES.m08 = { title: "Нарны толбоны судалгаа", scene: { unit: 1e6, sky: { mw: 0.35 }, clock: { jd: SP.jdOf(2026, 3, 1), rate: 3, show: true }, bloom: 0.7 }, make(S, X) {
  const T = S.T, R = RS, sun = sunBody(S, { corona: { size: 2.2, k: 0.07, rays: 0.3 }, gain: 0.85 }), jd0 = S.clock.jd, NSP = SPOTS.length, YV = new T.Vector3(0, 1, 0);
  const gp = [], gm = []; for (let la = -75; la <= 75; la += 15) { const c = Math.cos(la * D2R), s = Math.sin(la * D2R); for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, b = (i + 1) / 72 * TAU; (la === 0 ? gm : gp).push([c * Math.sin(a), s, c * Math.cos(a)], [c * Math.sin(b), s, c * Math.cos(b)]); } }
  for (let lo = 0; lo < 360; lo += 15) for (let i = 0; i < 36; i++) { const a = (-90 + i * 5) * D2R, b = (-85 + i * 5) * D2R; (lo === 0 ? gm : gp).push([Math.cos(a) * Math.sin(lo * D2R), Math.sin(a), Math.cos(a) * Math.cos(lo * D2R)], [Math.cos(b) * Math.sin(lo * D2R), Math.sin(b), Math.cos(b) * Math.cos(lo * D2R)]); }
  const grid = S.line(gp, { color: "#20304a", opacity: 0.4, segments: true }), grid2 = S.line(gm, { color: "#0b1e40", opacity: 0.75, segments: true }); grid.scale.setScalar(R * 1.0015); grid2.scale.setScalar(R * 1.0018);
  const P = SPOTS.map(() => new T.Vector3()), tg = SPOTS.map((s, i) => S.target({ k: "sp" + i, n: "Толбо №" + (i + 1) + " (φ = " + (s[0] > 0 ? "+" : "") + s[0] + "°)", pos: P[i], r: 26, dist: 5 }));
  const mks = SPOTS.map((s, i) => S.mark(() => (cmd(i) > -88 && cmd(i) < 88 ? P[i] : null), "№" + (i + 1), { color: "#dff6ff" }));
  const ec = S.circle(B.earth.r / 1000, { color: "#4aa3ff", opacity: 1, n: 40 }), ev = new T.Vector3(), en = new T.Vector3(), emk = S.mark(() => (cmd(si()) > -80 && cmd(si()) < 80 ? ev : null), "Дэлхийн хэмжээ", { color: "#8ecbff" });
  let t = 0, meas = null, got = new Set(), lastTxt = "";
  const lonOf = (i) => SPOTS[i][2] + OMEGA(SPOTS[i][0]) * t, cmd = (i) => { let l = lonOf(i) % 360; if (l > 180) l -= 360; if (l < -180) l += 360; return l; };
  const si = () => clamp((+X.p.s | 0) - 1, 0, NSP - 1), arc = () => +X.p.arc || 40, nz = (i, k) => (hash(i * 17.3 + k * 5.1 + got.size) - 0.5) * 0.5;
  const Iu = (i) => 0.34 - 4 * SPOTS[i][1] + (hash(i * 2.7) - 0.5) * 0.02;
  function place() {
    const spin = OMEGA(0) * t * D2R; sun.spin(spin);
    for (let i = 0; i < NSP; i++) { const la = SPOTS[i][0] * D2R, lo = lonOf(i) * D2R, c = Math.cos(la); P[i].set(c * Math.sin(lo), Math.sin(la), c * Math.cos(lo)).multiplyScalar(R * 1.002); const lo2 = lo - spin; sun.sf.uSpot.value[i].set(c * Math.sin(lo2), Math.sin(la), c * Math.cos(lo2), SPOTS[i][1]); }
    const i = si(), la = SPOTS[i][0] * D2R + (SPOTS[i][1] + 0.022) * (SPOTS[i][0] >= 0 ? 1 : -1), lo = lonOf(i) * D2R; en.set(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)); ev.copy(en).multiplyScalar(R * 1.002); ec.position.copy(ev); ec.quaternion.setFromUnitVectors(YV, en);
    const tx = "№" + (i + 1) + " · λ = " + cmd(i).toFixed(0) + "°"; if (tx !== lastTxt) { lastTxt = tx; for (let j = 0; j < NSP; j++) mks[j].set(j === i ? tx : "№" + (j + 1)); }
  }
  function finish(l) {
    const i = meas.i, l2 = l + nz(i, 2), dl = l2 - meas.l1, dtm = t - meas.t1, om = dl / dtm, la = SPOTS[i][0], tu = B.sun.Teff * Math.pow(Iu(i), 0.25); meas = null;
    X.row(["№" + (i + 1), (la > 0 ? "+" : "") + la, dl.toFixed(1), dtm.toFixed(2), om.toFixed(2), (360 / om).toFixed(1), Math.round(tu / 10) * 10]); X.plot(0, +Math.pow(Math.sin(la * D2R), 2).toFixed(4), +om.toFixed(3)); got.add(i); X.step(2);
    X.note("№" + (i + 1) + ": ω = " + om.toFixed(2) + " °/хоног → эргэх үе " + (360 / om).toFixed(1) + " хоног");
    if (got.size >= 3) X.step(3);
    if (got.size >= 5) { X.step(4); X.result("Нар <b>хатуу биет шиг эргэдэггүй</b>: экваторын толбо ≈ 14.7 °/хоног (үе ≈ 24.5 хоног), 40° өргөрөгийнх ≈ 13.4 °/хоног (≈ 27 хоног) хурдтай. График дээр ω нь sin²φ-ээс бараг шугаман буурна: <b>ω ≈ 14.7 − 3·sin²φ</b> °/хоног — үүнийг ялгаварт эргэлт гэнэ. Энэ л соронзон орны шугамыг ороож, 11 жилийн мөчлөгийг үүсгэдэг. Толбоны сүүдэр ≈ 4 000–4 200 K: хүчтэй соронзон орон (≈ 0.3 Тл) конвекцийг дарж, дулааныг дээш гаргахгүй тул эргэн тойрноосоо 1 500 K-ээр хүйтэн, бараан харагдана."); }
  }
  return {
    goal: "Галилейн аргаар Нарны эргэлтийг хэмжинэ: өөр өөр өргөрөгт байгаа <b>толбуудыг</b> хэдэн өдрийн турш мөшгөж, уртрагийн шилжилтээс өнцөг хурд ω, эргэх үеийг олно. Нар экватор дээрээ туйл орчмоосоо хурдан эргэдгийг (<b>ялгаварт эргэлт</b>) график дээр баталж, толбоны сүүдрийн температурыг гэрэлтэлтээс нь тооцно.",
    kit: ["Нарны диск, гелиограф координатын тор (15° алхамтай; төв голдол, экватор — тод)", "7 толбо (№1–7) өөр өөр өргөрөгт; сүүдэр, хагас сүүдэр нь ойртоход харагдана", "Уртраг хэмжигч (±0.25°), хуанли цаг", "Фотометр: сүүдрийн гэрэлтэлт I/I₀ → T = T☉·(I/I₀)^¼", "Дэлхийн хэмжээний цагираг (масштаб)"],
    theory: "Толбо бол фотосферийн хүчтэй соронзон оронтой (0.2–0.4 Тл) муж; конвекц дарагдсан тул хүйтэн (≈ 4 000 K) бөгөөд бараан харагдана. Төвийн бараан хэсэг — <b>сүүдэр</b> (umbra), түүнийг тойрсон ширхэглэг хэсэг — <b>хагас сүүдэр</b> (penumbra).<br>Толбо Нартай хамт эргэнэ. Төв голдлоос хэмжсэн уртраг λ нь Δt хугацаанд Δλ-аар өөрчлөгдвөл <b>ω = Δλ / Δt</b>, эргэх үе <b>P = 360° / ω</b>.<br>Ялгаварт эргэлтийн хууль: <b>ω(φ) = A + B·sin²φ + C·sin⁴φ</b>; A = 14.71, B = −2.40, C = −1.79 °/хоног (од зүйн).<br>Стефан–Больцманы хуулиар гэрэлтэлт ∝ T⁴ тул <b>T<sub>сүүдэр</sub> = 5 772 K·(I/I₀)<sup>1/4</sup></b>.",
    safety: "Ажиглагчийг оддын хувьд хөдөлгөөнгүй гэж авсан (од зүйн үе). Дэлхийгээс харахад Дэлхий өөрөө Нарыг тойрдог тул синодик үе ≈ 2 хоногоор урт (экваторт ≈ 26.2 хоног). Нарны тэнхлэгийн 7.25°-ийн хазайлтыг тооцоогүй; толбуудыг хэмжилтийн турш өөрчлөгдөхгүй гэж үзсэн (бодит толбо хэдэн хоногоос хэдэн сар амьдарна).",
    steps: ["Толбууд зүүнээс баруун тийш шилжихийг ажигла; тор асаалттай үед ижил хугацаанд аль өргөрөгийн толбо хол явж байна вэ?", "Толбоо сонгоод «Толбыг мөшгөх» товчийг дар: толбо сонгосон нумыг туулахад Δλ, Δt бүртгэгдэнэ.", "ω ба эргэх үе P хүснэгтэд гарна. Өөр өргөрөгийн 3-аас доошгүй толбыг хэмж.", "ω – sin²φ графикийн шулууныг ажигла: экватор дахь ω (огтлолцол) ба налууг унш.", "«Толбо руу ойртох» товчоор сүүдэр, хагас сүүдрийг ойроос харж Дэлхийн хэмжээтэй жиш."],
    params: [{ k: "s", n: "Толбо", opts: SPOTS.map((s, i) => [i + 1, "№" + (i + 1) + " (φ = " + (s[0] > 0 ? "+" : "") + s[0] + "°)"]), v: 2 }, { k: "rate", n: "Цагийн хурд", opts: [[0.5, "12 цаг/с"], [1, "1 хоног/с"], [3, "3 хоног/с"], [6, "6 хоног/с"]], v: 3 }, { k: "arc", n: "Мөшгөх нум Δλ", opts: [[20, "20°"], [40, "40°"], [60, "60°"]], v: 40 }, { k: "grid", n: "Координатын тор", bool: true, v: true }],
    actions: [{ k: "meas", n: "Толбыг мөшгөх", pri: true, icon: "timer" }, { k: "zoom", n: "Толбо руу ойртох", icon: "eye" }, { k: "home", n: "Бүтэн диск", icon: "reset" }],
    chart: { x: "sin² φ", y: "ω, °/хоног", type: "scatter", fit: true, series: [{ n: "Хэмжилт", c: "#e11d48" }] },
    cols: ["Толбо", "φ, °", "Δλ, °", "Δt, хоног", "ω, °/хоног", "P, хоног", "T сүүдэр, K"],
    reset() { t = 0; meas = null; got = new Set(); lastTxt = ""; S.clock.jd = jd0; S.clock.rate = +X.p.rate || 3; place(); S.frame({ focus: "sun", center: [0, 0, 0], w: 2.45 * R, h: 2.25 * R, dir: [0, 0, 1] }, 0); },
    onParam(k, v) { if (k === "rate") S.clock.rate = +v; else if (k === "grid") { grid.visible = grid2.visible = !!v; S.V.wake(); } else if (k === "s") { meas = null; lastTxt = ""; place(); X.step(0); } },
    onAction(k) {
      if (k === "home") { S.goHome(); return; } const i = si();
      if (k === "zoom") { S.goto(tg[i], { sec: 2.4 }); X.note("Сүүдрийн диаметр ≈ " + fmt.num(2 * 0.42 * SPOTS[i][1] * B.sun.r, 2) + " км; цэнхэр цагираг — Дэлхий."); return; }
      meas = { i, st: "wait", t1: 0, l1: 0 }; X.step(1); if ((+X.p.rate || 3) < 3) { X.setParam("rate", 3); S.clock.rate = 3; } const l = cmd(i); if (!(l > -70 && l < 45)) X.note("№" + (i + 1) + " толбо хэмжих талбайд (λ = −70° … +45°) орж ирэхийг хүлээж байна…");
    },
    tick() {
      t = S.clock.jd - jd0; place(); if (!meas) return; const l = cmd(meas.i);
      if (meas.st === "wait") { if (l > -70 && l < 45) { meas.st = "run"; meas.t1 = t; meas.l1 = l + nz(meas.i, 1); } }
      else if (l - meas.l1 >= arc() || l > 72 || l < meas.l1 - 5) finish(l);
    },
    read() { const i = si(), l = cmd(i), iu = Iu(i); return [["Толбо", "№" + (i + 1) + ", φ = " + (SPOTS[i][0] > 0 ? "+" : "") + SPOTS[i][0] + "°"], ["Уртраг λ (төв голдлоос)", (Math.abs(l) < 90 ? l.toFixed(1) + "°" : "ар талд")], ["Толбоны диаметр", fmt.num(2 * SPOTS[i][1] * B.sun.r, 2), "км"], ["Сүүдрийн гэрэлтэлт I/I₀", iu.toFixed(2)], ["Сүүдрийн температур", fmt.num(Math.round(B.sun.Teff * Math.pow(iu, 0.25) / 10) * 10, 4), "K"], ["Мөшгөлт", meas ? (meas.st === "wait" ? "хүлээж байна" : "Δλ = " + (l - meas.l1).toFixed(1) + "°, Δt = " + (t - meas.t1).toFixed(2) + " хоног") : "—"]]; },
    busy: () => !!meas, snap: () => ({}), load() {},
  };
} };

/* ======================= m09 — Нарны соронзон орон (Бабкокийн загвар, 22 жилийн мөчлөг) ======================= */
const VS_WIND = "attribute vec2 aLL; uniform float uW; uniform float uR; void main(){ float s = sin(aLL.x); float s2 = s * s; float lon = aLL.y + uW * 6.2831853 * (1.0 - (2.396 * s2 + 1.787 * s2 * s2) / 4.183); float c = cos(aLL.x); gl_Position = projectionMatrix * modelViewMatrix * vec4(uR * vec3(c * sin(lon), s, c * cos(lon)), 1.0); }";
const FS_FLAT = `uniform vec3 uCol; uniform float uOp; void main(){ gl_FragColor = vec4(uCol, uOp);${SP.GLSL.END}}`;
const CYC = 11, TMAX = 4.2, POS = "#ff4a3d", NEG = "#3d8bff";
const cycState = (t) => { const hc = Math.floor(t / CYC), tau = t - hc * CYC, sgn = hc % 2 === 0 ? 1 : -1, u = tau < TMAX ? 0.5 * tau / TMAX : 0.5 + 0.5 * (tau - TMAX) / (CYC - TMAX), f = Math.pow(Math.sin(Math.PI * u), 2);
  return { hc, tau, sgn, f, Bp: 6.2 * sgn * Math.cos(Math.PI * u), ssn: 175 * (0.75 + 0.5 * hash(hc + 3)) * Math.pow(f, 1.25), W: tau < TMAX ? 4.24 * tau : 4.24 * TMAX * Math.pow(1 - (tau - TMAX) / (CYC - TMAX), 1.5), lat: 30 - 22 * tau / CYC,
    ph: tau < 0.8 || tau > 10.2 ? "минимум" : tau < TMAX - 0.7 ? "өсөлт" : tau < TMAX + 0.9 ? "максимум" : "бууралт" }; };
MODES.m09 = { title: "Нарны соронзон орон", scene: { unit: 1e6, sky: { mw: 0.35 }, clock: { jd: C.J2000, rate: 0, show: true }, bloom: 0.8 }, make(S, X) {
  const T = S.T, R = RS, sun = sunBody(S, { corona: { size: 4, k: 0.14, rays: 0.5 }, gain: 0.9 }), YV = new T.Vector3(0, 1, 0);
  const dip = S.dipole({ r: R, L: [1.7, 2.3, 3.1, 4.2], lon: 10, color: "#ffffff", opacity: 0.5, parent: sun }), dmat = dip.children[0].material;
  // ороогдсон (тороид) шугамууд — шэйдерт ялгаварт эргэлтээр мушгина
  const wu = { uW: { value: 0 }, uR: { value: R * 1.004 }, uCol: { value: new T.Vector3(0.6, 0.02, 0.08) }, uOp: { value: 0.9 } }, wmat = new T.ShaderMaterial({ vertexShader: VS_WIND, fragmentShader: FS_FLAT, uniforms: wu, transparent: true, depthWrite: false }), wg = new T.Group(); sun.tiltG.add(wg);
  { const n = S.lo ? 180 : 360; for (let j = 0; j < 8; j++) { const a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = (-82 + 164 * i / (n - 1)) * D2R; a[i * 2 + 1] = j / 8 * TAU; } const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("aLL", new T.BufferAttribute(a, 2)); const l = new T.Line(g, wmat); l.frustumCulled = false; l.renderOrder = 2; wg.add(l); } }
  // 4 хос толбо (N хагаст 2, S хагаст 2) + тэдгээрийг холбосон гогцоо
  const PAIRS = [[1, 20, 0], [1, 205, 5], [-1, 110, 2], [-1, 300, 6]].map(([hem, lon, dl], pi) => { const g = new T.Group(); g.rotation.order = "YXZ"; sun.mesh.add(g); const yl = -0.014 * hem, yf = 0.014 * hem, A = [], Bf = [];
    [[0.05, 0], [0.09, 0.02], [0.14, -0.02], [0.2, 0.0]].forEach(([hk, fan]) => { let prev = null; for (let i = 0; i <= 24; i++) { const s = i / 24, an = Math.PI * s, v = new T.Vector3(0.058 * Math.cos(an), lerp(yl, yf, s) + fan * Math.sin(an), 1).normalize().multiplyScalar(1.003 + hk * Math.sin(an)); if (prev) (i <= 12 ? A : Bf).push(prev, v); prev = v; } });
    const la = S.line(A, { color: POS, opacity: 0.95, segments: true, parent: g }), lb = S.line(Bf, { color: NEG, opacity: 0.95, segments: true, parent: g });
    return { hem, lon: lon * D2R, dl, g, la, lb, lead: new T.Vector3(0.058, yl, 1).normalize(), fol: new T.Vector3(-0.058, yf, 1).normalize() }; });
  const aN = S.arrow([0, 1.06 * R, 0], [0, 1.6 * R, 0], { color: POS, width: 9 }), aS = S.arrow([0, -1.6 * R, 0], [0, -1.06 * R, 0], { color: POS, width: 9 });
  const nmk = S.mark(new T.Vector3(0, 1.72 * R, 0), "N туйл"), smk = S.mark(new T.Vector3(0, -1.66 * R, 0), "S туйл");
  const mp = new T.Vector3(), mn = new T.Vector3(), mring = S.circle(22, { color: "#7df9ff", opacity: 0.95, n: 48 }), mmk = S.mark(() => mp, "", { color: "#9ff4ff" }), tv = new T.Vector3();
  let t = 0, paused = false, target = 0, lastPl = -1, nExt = 0, lastSgn = 0, lastB = "";
  const Bat = (st, lat) => { const s = Math.sin(lat * D2R); return st.Bp * s * s * s + (hash(Math.round(lat) * 3.1 + Math.floor(t * 4)) - 0.5) * 0.5; };
  function apply() {
    const st = cycState(t), pos = st.sgn > 0;
    if (st.sgn !== lastSgn) { lastSgn = st.sgn; wu.uCol.value.set(pos ? 0.62 : 0.03, 0.03, pos ? 0.08 : 0.62); for (const p of PAIRS) { const lp = p.hem * st.sgn > 0; p.la.material.color.set(lp ? POS : NEG); p.lb.material.color.set(lp ? NEG : POS); } }
    const bp = st.Bp, k = Math.abs(bp) / 6.2; dmat.color.set(bp > 0 ? "#ffb38a" : "#8ab8ff"); dmat.opacity = 0.08 + 0.55 * k; aN.mat.color.set(bp > 0 ? POS : NEG); aS.mat.color.copy(aN.mat.color); aN.mat.opacity = aS.mat.opacity = 0.25 + 0.7 * k;
    const len = (0.12 + 0.5 * k) * R; if (bp > 0) { aN.set([0, 1.06 * R, 0], [0, 1.06 * R + len, 0]); aS.set([0, -1.06 * R - len, 0], [0, -1.06 * R, 0]); } else { aN.set([0, 1.06 * R + len, 0], [0, 1.06 * R, 0]); aS.set([0, -1.06 * R, 0], [0, -1.06 * R - len, 0]); }
    const bt = (bp > 0 ? "+" : "") + bp.toFixed(1); if (bt !== lastB) { lastB = bt; nmk.set("N туйл: " + bt + " Гс"); smk.set("S туйл: " + (bp > 0 ? "−" : "+") + Math.abs(bp).toFixed(1) + " Гс"); }
    wu.uW.value = st.W * 0.22; wu.uOp.value = 0.25 + 0.65 * Math.min(1, st.W / 6);
    PAIRS.forEach((p, i) => { const la = Math.max(4, st.lat - p.dl) * p.hem, vis = st.f > 0.05; p.g.visible = vis; p.g.rotation.x = -la * D2R; p.g.rotation.y = p.lon; const w = vis ? 0.034 * Math.sqrt(st.f) * (1 - 0.12 * i) : 0;
      tv.copy(p.lead).applyEuler(p.g.rotation); sun.sf.uSpot.value[i * 2].set(tv.x, tv.y, tv.z, w); tv.copy(p.fol).applyEuler(p.g.rotation); sun.sf.uSpot.value[i * 2 + 1].set(tv.x, tv.y, tv.z, w * 0.8); p.la.material.opacity = p.lb.material.opacity = 0.3 + 0.65 * st.f; });
    return st;
  }
  function probe() { const lat = clamp(+X.p.lat, -90, 90), st = cycState(t); mn.set(0, Math.sin(lat * D2R), Math.cos(lat * D2R)); mp.copy(mn).multiplyScalar(R * 1.004); mring.position.copy(mp); mring.quaternion.setFromUnitVectors(YV, mn); const b = Bat(st, lat); mmk.set("Соронзон хэмжигч: B = " + (b > 0 ? "+" : "") + b.toFixed(1) + " Гс"); }
  function record(ext) { const st = cycState(t); X.row([t.toFixed(1), ext || st.ph, (st.Bp > 0 ? "+" : "") + st.Bp.toFixed(1), Math.round(st.ssn), st.f > 0.05 ? (st.sgn > 0 ? "N (+)" : "S (−)") : "—", st.W.toFixed(1)]); X.step(2);
    if (ext) { nExt++; if (nExt >= 2) X.step(3); if (nExt >= 4) { X.step(4); X.result("Толбоны тоо <b>≈ 11 жилийн</b> үетэй хэлбэлзэнэ, харин соронзон туйл нь максимум бүрийн үед <b>урвадаг</b> тул анхны төлөвтөө <b>22 жилд</b> л буцна (Хейлийн мөчлөг). Минимумд орон нь энгийн диполь (туйлд ≈ ±6 Гс); ялгаварт эргэлт хүчний шугамыг экваторын дагуу хэдэн арван удаа ороож тороид орон болгоно; хүчирхэгжсэн хоолой гадаргад хөвж гарч <b>хос толбо</b> үүсгэнэ (толбонд ≈ 3 000 Гс). Тэргүүлэх толбоны туйл хойд, өмнөд хагаст эсрэг бөгөөд мөчлөг бүрд солигдоно (Хейлийн хууль); толбууд мөчлөгийн явцад 30°-аас экватор руу шилжинэ (Шпөрерийн хууль)."); } } }
  S.clock.text = () => "Мөчлөгийн он: " + t.toFixed(1);
  return {
    goal: "Нарны <b>соронзон орон</b> 11 жилд хэрхэн өөрчлөгдөж, 22 жилд бүтэн эргэдгийг (Бабкокийн загвар) судална: диполь орны шугам ялгаварт эргэлтээр ороогдож, хос толбо болон гадаргад гарч, туйл урвахыг ажиглан туйлын орон, толбоны тоо, тэргүүлэх толбоны туйлыг минимум, максимум бүрд бүртгэнэ.",
    kit: ["Нар ба түүний диполь орны хүчний шугам (улбар — N туйл эерэг үед, цэнхэр — сөрөг үед)", "Гадаргын доорх ороогдсон (тороид) шугамууд", "Хос толбо ба тэдгээрийг холбосон соронзон гогцоо: улаан — эерэг (N), цэнхэр — сөрөг (S) туйл", "Соронзон хэмжигч (магнитограф) — сонгосон өргөрөгийн дундаж орон", "Туйлын орон ба Вольфын тооны график"],
    theory: "<b>Бабкокийн загвар</b>: (1) минимумд орон нь туйлаас туйл руу чиглэсэн <b>полоид (диполь)</b> орон. (2) Плазм соронзон шугамыг «царцаан» авч явдаг; экватор туйлаас хурдан эргэдэг (ялгаварт эргэлт) тул шугам экваторын дагуу жилд ≈ 4 удаа ороогдож, хүчтэй <b>тороид</b> орон үүснэ. (3) Соронзон хоолой хөнгөн тул хөвж гадаргыг цоолон гарч <b>хос толбо</b> үүсгэнэ: нэг нь N, нөгөө нь S туйлтай. (4) Хосын хойно дагах толбоны орон туйл руу зөөгдөж хуучин туйлын орныг саармагжуулан <b>эсрэг тэмдэгтэй</b> шинэ диполь үүсгэнэ.<br>Толбоны тооны үе ≈ 11 жил, соронзон мөчлөг ≈ 22 жил. Вольфын тоо: R = k·(10·g + f), g — бүлгийн, f — толбоны тоо.<br>Орны хэмжээ: туйлд 5–10 Гс, толбонд 2 000–4 000 Гс (Дэлхийнх ≈ 0.5 Гс). 1 Гс = 10⁻⁴ Тл.",
    safety: "Мөчлөгийг яг 11 жил, хэлбэрийг жигд гэж хялбарчилсан (бодит мөчлөг 9–14 жил, далайц нь өөр өөр). Шугамын ороолтыг харагдахуйц байлгахын тулд ≈ 4.5 дахин сийрэгжүүлж зурсан — бодит тоог «Ороолтын тоо» заана. Нарны тэнхлэгээ эргэх хөдөлгөөн цагийн масштабтай тохирохгүй (удаашруулсан).",
    steps: ["Минимум (0 он): диполь орны шугам, туйлын сум аль зүг рүү чиглэж байгааг ажигла.", "Цагийг гүйлгэж шугамууд хэрхэн ороогдож, 30° орчим өргөрөгт хос толбо гарч ирэхийг ажигла.", "«Дараагийн экстремум» товчоор максимум, минимум бүрд зогсож хүснэгтэд бүртгэ.", "Дор хаяж 2 максимум, 2 минимумыг бүртгэж, туйлын орны тэмдэг ба тэргүүлэх толбоны туйл хэрхэн солигдсоныг харьцуул.", "Графикаас толбоны тооны үе ба соронзон орны бүтэн үеийг тодорхойл."],
    params: [{ k: "rate", n: "Цагийн хурд", opts: [[0.25, "3 сар/с"], [0.5, "6 сар/с"], [1, "1 жил/с"], [2, "2 жил/с"]], v: 1 }, { k: "lat", n: "Соронзон хэмжигчийн өргөрөг", u: "°", min: -90, max: 90, step: 5, v: 75 }, { k: "lines", n: "Диполь орны шугам", bool: true, v: true }, { k: "tor", n: "Ороогдсон шугам ба гогцоо", bool: true, v: true }],
    actions: [{ k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "run", n: "Зогсоох", icon: "stop" }, { k: "next", n: "Дараагийн экстремум", icon: "arrow" }],
    chart: { x: "Хугацаа, жил", y: "Гс · R/20", type: "line", series: [{ n: "N туйлын орон, Гс", c: "#2563eb" }, { n: "Вольфын тоо / 20", c: "#e11d48" }] },
    cols: ["t, жил", "Үе шат", "B туйл (N), Гс", "Вольфын тоо", "Тэргүүлэх толбо (N хагас)", "Ороолт"],
    reset() { t = 0; paused = false; target = 0; lastPl = -1; nExt = 0; lastSgn = 0; lastB = ""; apply(); probe(); X.act("run", { n: "Зогсоох", icon: "stop" }); S.frame({ focus: "sun", center: [0, 0, 0], w: 8.6 * R, h: 5.6 * R, dir: [0.3, 0.2, 1] }, 0); },
    onParam(k, v) { if (k === "lat") probe(); else if (k === "lines") { dip.visible = aN.obj.visible = aS.obj.visible = !!v; } else if (k === "tor") { wg.visible = !!v; for (const p of PAIRS) p.la.visible = p.lb.visible = !!v; } S.V.wake(); },
    onAction(k) {
      if (k === "rec") { record(""); return; }
      if (k === "run") { paused = !paused; target = 0; X.act("run", { n: paused ? "Үргэлжлүүлэх" : "Зогсоох", icon: paused ? "play" : "stop" }); return; }
      const hc = Math.floor(t / CYC + 1e-9), tau = t - hc * CYC; target = tau < TMAX - 1e-6 ? hc * CYC + TMAX : (hc + 1) * CYC; paused = false; X.act("run", { n: "Зогсоох", icon: "stop" }); X.step(1);
    },
    tick(dt) {
      sun.spin(S.t * 0.12);
      if (!paused) { let rem = Math.min(dt, 0.5) * (+X.p.rate || 1);
        while (rem > 1e-9) { const h = Math.min(rem, 0.05); rem -= h; t += h; const pl = Math.floor(t * 5); if (pl !== lastPl) { lastPl = pl; const st = cycState(t); X.plot(0, +t.toFixed(2), +st.Bp.toFixed(2)); X.plot(1, +t.toFixed(2), +(st.ssn / 20).toFixed(2)); }
          if (target && t >= target) { t = target; const mx = Math.abs(t / CYC - Math.round(t / CYC)) > 0.01; target = 0; paused = true; rem = 0; apply(); probe(); record(mx ? "максимум" : "минимум"); X.act("run", { n: "Үргэлжлүүлэх", icon: "play" }); X.note(mx ? "Максимум: туйлын орон тэг орчим — туйл урваж байна." : "Минимум: шинэ диполь орон тогтлоо — тэмдэг нь өмнөхөөс эсрэг."); } }
        apply(); if (Math.floor(t * 4) !== Math.floor((t - 0.05) * 4)) probe(); }
    },
    read() { const st = cycState(t), lat = clamp(+X.p.lat, -90, 90), belt = st.f > 0.05 && Math.abs(Math.abs(lat) - st.lat) < 7; return [["Үе шат", st.ph + " (мөчлөгийн " + st.tau.toFixed(1) + " дахь жил)"], ["N туйлын орон", (st.Bp > 0 ? "+" : "") + st.Bp.toFixed(1), "Гс"], ["Вольфын тоо", Math.round(st.ssn)], ["Толбоны өргөрөг", st.f > 0.05 ? "±" + Math.round(st.lat) + "°" : "толбогүй"], ["Ороолтын тоо (экватор–туйл)", st.W.toFixed(1)], ["Хэмжигч (" + lat + "°)", belt ? "идэвхтэй муж: толбонд ≈ 3 000 Гс" : (Bat(st, lat) > 0 ? "+" : "") + Bat(st, lat).toFixed(1) + " Гс"]]; },
    busy: () => !!target, snap: () => ({ t, p: paused }), load(s) { if (Number.isFinite(s.t)) { t = Math.max(0, s.t); paused = !!s.p; lastSgn = 0; apply(); probe(); } },
  };
} };

L.sim("sun", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
