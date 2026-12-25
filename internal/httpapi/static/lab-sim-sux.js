/* surgalt.mn — сансар судлалын хөдөлгүүр «sux»: «Нар судлал» салбарын 2-р хагас (sunlab-10 … sunlab-18). Kit: lab-sim-spk.js (SGSpace).
     m01 — дэлбэрэлт (соронзон нумын чөлөөт энерги → GOES рентген муруй, анги)   m06 — гэрэлтэлт (пиргелиометр, S ∝ 1/d² → L☉, T, массын алдагдал)
     m02 — CME (коронографын өндөр–хугацаа → хурд; чирэгдлийн загвараар Дэлхийд хүрэх)   m07 — TSI-ийн өөрчлөлт (толбо + бамбарын дамжилт, радиометрийн муруй)
     m03 — нарны салхи (Паркерын мушгиа, бөөний нислэгийн хугацаа, n ∝ r⁻²)       m08 — геосоронзон шуурга (Dst-ийн загвар, Kp ба туйлын туяаны цагираг, бодит шуургууд)
     m04 — идэвхжлийн мөчлөг (Вольфын тоо 1954–2024, эрвээхэй диаграмм, Хейл)      m09 — сансрын цаг агаар (рентген → протон → CME, NOAA-гийн R/S/G зэрэг)
     m05 — спектр (Фраунгоферын шугам, Доплерийн шилжилтээр эргэлт, таталцлын улаан шилжилт)
   Тоон өгөгдөл: жилийн дундаж Вольфын тоо — SILSO (WDC-SILSO, Royal Observatory of Belgium, v2.0, ойролцоо); Фраунгоферын шугам — NIST ASD / Moore et al. (1966);
   Dst-ийн загвар — O'Brien & McPherron (2000), туяаны хил — NOAA SWPC; чирэгдлийн загвар — Vršnak et al. (2013); TSI = 1361 Вт/м² (Kopp & Lean 2011); толбо/бамбарын фотометрийн индекс —
   Foukal (1981), Chapman et al.; NOAA-гийн сансрын цаг агаарын зэрэглэл (R, S, G); Нарны эргэлт — Snodgrass & Ulrich (1990). */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { B, C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const RS = 695.7;                    // Нарны радиус, 1000 км-ээр (unit: 1e6)
const RSU = 0.6957, AUU = 149.6;     // Нарны радиус, 1 а.н. — сая км-ээр (unit: 1e9)
const MP = 1.6726e-27, MU0 = 4e-7 * Math.PI;
const OMS = TAU / (25.38 * 86400);   // Нарны од зүйн эргэлтийн өнцөг хурд (Каррингтон), рад/с
const MODES = {};
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };   // тогтсон «багажийн шуугиан» 0…1
const linfit = (pts) => { let sx = 0, sy = 0, sxx = 0, sxy = 0; const n = pts.length; for (const q of pts) { sx += q[0]; sy += q[1]; sxx += q[0] * q[0]; sxy += q[0] * q[1]; } const d = n * sxx - sx * sx; if (n < 2 || Math.abs(d) < 1e-12) return null; const a = (n * sxy - sx * sy) / d; return { a, b: (sy - a * sx) / n, n }; };
const sgn = (v, d = 0) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(d);
const hm = (min) => { const m = Math.round(min); return m < 60 ? m + " мин" : Math.floor(m / 60) + " ц " + String(m % 60).padStart(2, "0") + " мин"; };

/* ---- шэйдер (sun хөдөлгүүрийн гадаргын шэйдерийн өргөтгөл: NS толбо, туйлшрал/магнитограмм, бамбарын талбай, дэлбэрэлтийн тууз) ---- */
const VS = "varying vec3 vN; varying vec3 vP; varying vec3 vO; varying vec2 vUv; void main(){ vO = position; vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }";
const FS_SURF = `
uniform vec3 uCol; uniform float uTime; uniform float uGain; uniform vec2 uLD; uniform vec3 uTint; uniform vec4 uF; uniform vec4 uSpot[NS]; uniform float uPol[NS]; uniform float uMag;
uniform vec4 uFacC; uniform float uFacK; uniform vec3 uRibA; uniform vec3 uRibB; uniform vec3 uRibT; uniform vec3 uRib;
varying vec3 vN; varying vec3 vP; varying vec3 vO;
${SP.GLSL.NOISE}
vec3 worley(vec3 p){ vec3 i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0, id = 0.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(float(x), float(y), float(z)); vec3 c = i + g;
    vec3 h = vec3(h31(c), h31(c + 17.3), h31(c + 41.7)); h = 0.5 + 0.4 * sin(uTime * 0.3 * (0.5 + h.yzx) + 6.2831 * h); vec3 r = g + h - f; float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; id = h31(c + 5.5); } else if (d < d2) d2 = d; }
  return vec3(sqrt(d1), sqrt(d2), id); }
float gran(vec3 p){ p += 0.34 * (vec3(vnoise(p * 1.9), vnoise(p * 1.9 + 31.0), vnoise(p * 1.9 + 67.0)) - 0.5); vec3 w = worley(p); return smoothstep(0.0, 0.2, w.y - w.x) * (0.52 + 0.42 * w.z + 0.34 * (1.0 - w.x)); }
void main(){ vec3 o = normalize(vO);
  float mu = max(dot(normalize(vN), normalize(-vP)), 0.0);
  float g = 0.94 + 0.12 * fbm(o * 5.0 + vec3(3.1, uTime * 0.01, 7.7));
  if (uF.z > 0.02) g *= mix(1.0, 0.36 + 0.76 * gran(o * uF.x), uF.z);
  if (uF.w > 0.02) g *= mix(1.0, 0.36 + 0.76 * gran(o * uF.y + 11.0), uF.w);
  float ld = max(1.0 - uLD.x * (1.0 - mu) - uLD.y * (1.0 - mu * mu), 0.03);
  float n = fbm(o * 38.0), fn = smoothstep(0.42, 0.72, fbm(o * 60.0 + 5.0));
  float sb = 1.0, fac = 0.0, pol = 0.0;
  for (int i = 0; i < NS; i++) { vec4 s = uSpot[i]; if (s.w <= 0.0) continue; float cd = dot(o, s.xyz); if (cd < 0.9) continue;
    vec3 e = o - s.xyz * cd; vec3 t1 = normalize(cross(vec3(0.0, 1.0, 0.001), s.xyz)); vec3 t2 = cross(s.xyz, t1); float ang = atan(dot(e, t2), dot(e, t1));
    float d = acos(min(cd, 1.0)) / s.w * (0.8 + 0.4 * n * (1.0 + 0.25 * sin(ang * 3.0 + float(i))));
    float um = 1.0 - smoothstep(0.38, 0.47, d), pen = 1.0 - smoothstep(0.92, 1.02, d);
    float fil = 0.74 + 0.26 * sin(ang * 44.0 + 9.0 * n + d * 5.0);
    sb *= mix(mix(1.0, 0.64 * fil, pen), 0.13 + 0.06 * n, um); fac += smoothstep(3.2, 1.1, d) * (1.0 - pen) * fn;
    pol += uPol[i] * clamp(dot(e, t1) / s.w * 1.1, -1.0, 1.0) * exp(-d * d * 0.2); }
  if (uFacC.w > 0.0) { float fd = acos(clamp(dot(o, uFacC.xyz), -1.0, 1.0)); fac += smoothstep(uFacC.w, uFacC.w * 0.45, fd) * fn * (0.35 + 0.65 * fbm(o * 14.0 + 2.0)) * uFacK; }
  vec3 col = uCol * g * ld * uTint; col = mix(col, col * vec3(1.0, 0.6, 0.3), (1.0 - mu) * 0.75 * clamp(uLD.x, 0.0, 1.0));
  col *= sb; col += uCol * uTint * fac * (0.10 + 0.5 * (1.0 - mu));
  if (uRib.x > 0.0) { vec3 ea = o - uRibA, eb = o - uRibB; float aa = dot(ea, uRibT), ab = dot(eb, uRibT); vec3 pa = ea - uRibT * aa, pb = eb - uRibT * ab;
    float ra = exp(-aa * aa / (uRib.y * uRib.y) - dot(pa, pa) / (uRib.z * uRib.z)), rb = exp(-ab * ab / (uRib.y * uRib.y) - dot(pb, pb) / (uRib.z * uRib.z));
    col += vec3(1.0, 0.93, 0.86) * uRib.x * (ra + rb) * (0.45 + n); }
  if (uMag > 0.0) { float m = clamp(pol, -1.0, 1.0) + (fbm(o * 90.0) - 0.5) * 0.14; col = mix(col, vec3(0.5 + 0.5 * m) * (0.8 + 0.2 * mu) * 0.75, uMag); }
  gl_FragColor = vec4(col * uGain, 1.0);${SP.GLSL.END}}`;
const FS_SHELL = `uniform vec3 uCol; uniform float uK; uniform float uPow; varying vec3 vN; varying vec3 vP;
void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(-vP))); gl_FragColor = vec4(uCol * pow(f, uPow) * uK, 1.0);${SP.GLSL.END}}`;
const FS_TUBE = `uniform vec3 uCol; uniform float uK; varying vec3 vN; varying vec3 vP;
void main(){ float f = abs(dot(normalize(vN), normalize(-vP))); gl_FragColor = vec4(uCol * uK * (0.2 + 0.8 * f * f), 1.0);${SP.GLSL.END}}`;

// sunBody(S, opts, ns) → kit-ийн од + өөрийн гадаргын шэйдер (kit-ийн FS_STAR-д бодит масштабын грануляц, удирдлагатай толбо, магнитограмм байхгүй)
//   star.sf — uniform-ууд; star.spot(i, чиглэл Vector3 (биеийн координат), өнцгийн радиус рад, туйлшрал ±1); star.clearSpots()
function sunBody(S, o = {}, ns = 4) {
  const T = S.T, star = S.star({ k: "sun", n: "Нар", r: RS, temp: 5772, spots: 0, gain: 0.85, data: B.sun, ...o });
  const u = { uCol: star.u.uCol, uTime: star.u.uTime, uGain: star.u.uGain, uLD: { value: new T.Vector2(0.93, -0.23) }, uTint: { value: new T.Vector3(1.0, 0.62, 0.22) }, uF: { value: new T.Vector4(24, 72, 0.5, 0) },
    uSpot: { value: Array.from({ length: ns }, () => new T.Vector4(0, 1, 0, 0)) }, uPol: { value: new Array(ns).fill(0) }, uMag: { value: 0 }, uFacC: { value: new T.Vector4(0, 1, 0, 0) }, uFacK: { value: 1 },
    uRibA: { value: new T.Vector3(0, 1, 0) }, uRibB: { value: new T.Vector3(0, 1, 0) }, uRibT: { value: new T.Vector3(1, 0, 0) }, uRib: { value: new T.Vector3(0, 0.05, 0.01) } };
  const mat = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS_SURF, uniforms: u, defines: { OCT: S.lo ? 3 : 4, NS: ns } }), old = star.mesh.material; star.mesh.material = mat; S.onDispose(() => { try { old.dispose(); } catch {} });
  const lod = (dist, R) => { const h = Math.max(dist - R, R * 0.0015), f = R / (h * 0.02), Lv = clamp(Math.log(f / 8) / Math.log(3), 0, 4), k = Math.min(3, Math.floor(Lv)), fr = Lv - k, fa = 8 * Math.pow(3, k); u.uF.value.set(fa, fa * 3, (1 - fr) * 0.16, fr * (k === 3 ? 1 : 0.16)); };
  S.onRender(() => lod(star.dist, star.r)); star.sf = u;
  star.spot = (i, d, w, pol = 0) => { if (i < ns) { u.uSpot.value[i].set(d.x, d.y, d.z, w); u.uPol.value[i] = pol; } };
  star.clearSpots = () => { for (let i = 0; i < ns; i++) { u.uSpot.value[i].w = 0; u.uPol.value[i] = 0; } };
  return star;
}
function shell(S, r, color, k, pw, parent) {
  const T = S.T, m = new T.Mesh(new T.SphereGeometry(1, S.lo ? 40 : 72, S.lo ? 24 : 40), new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS_SHELL, uniforms: { uCol: { value: S.col(color) }, uK: { value: k }, uPow: { value: pw || 2.5 } }, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
  m.scale.setScalar(r); m.renderOrder = 6; m.frustumCulled = false; (parent || S.root).add(m); return m;
}
const setLine = (ln, pts) => { const p = ln.geometry.attributes.position; for (let i = 0; i < pts.length && i < p.count; i++) p.setXYZ(i, pts[i][0], pts[i][1], pts[i][2]); p.needsUpdate = true; ln.geometry.computeBoundingSphere(); };

/* ---- CME-ийн үүл (m02, m09): тэнхлэг +X, урд ирмэг r = 1; бүлгийг масштаблаж өөртэйгөө төстэй тэлэлтийг үзүүлнэ ---- */
function cmeCloud(S, seed) {
  const T = S.T, g = new T.Group(); S.root.add(g); const N = S.lo ? 260 : 800, pf = S.puffs({ n: N, seed, gain: 0.5, parent: g, fade: [0.05, 0.6] });
  const shape = (wd) => { const rr = SP.rng(seed + 3), wm = wd * D2R, sz = 0.5 + wm;
    for (let i = 0; i < N; i++) { const kind = i % 10; let r, th;
      if (kind < 6) { r = 0.86 + 0.14 * rr(); th = wm * Math.sqrt(rr()); }                                         // урд талын нягт бүрхүүл
      else if (kind < 8) { r = 0.22 + 0.66 * rr(); th = wm * (0.86 + 0.14 * rr()) * Math.min(1, r / 0.9 + 0.2); }  // хажуугийн «хөл»
      else { r = 0.42 + 0.22 * rr(); th = wm * 0.32 * rr(); }                                                      // тод цөм (протуберанцын бодис)
      const ph = rr() * TAU, st = Math.sin(th); pf.set(i, { p: [r * Math.cos(th), r * st * Math.cos(ph), r * st * Math.sin(ph)], s: (kind < 8 ? 0.15 + 0.12 * rr() : 0.1) * sz, c: kind < 8 ? [0.9, 0.93, 1.0] : [1.0, 0.72, 0.5], a: kind < 6 ? 0.5 : kind < 8 ? 0.26 : 0.8 }); }
    pf.commit(); };
  const set = (h, gain) => { g.scale.setScalar(Math.max(h, 1e-6)); pf.u.uScale.value = Math.max(h, 1e-6); pf.u.uGain.value = gain; };
  return { g, pf, shape, set };
}
// Чирэгдлийн загвар (Vršnak et al. 2013): dv/dt = −γ·(v − w)·|v − w|; st = {r км, v км/с}, w — салхины хурд км/с, gam — км⁻¹, dts — с
const dragStep = (st, w, gam, dts) => { let rem = dts, g = 0; while (rem > 1e-9 && g++ < 4000) { const h = Math.min(rem, 600), dv = st.v - w; st.v -= gam * dv * Math.abs(dv) * h; st.r += st.v * h; rem -= h; } };
// Геосоронзон идэвхжлийн ойролцоо үнэлгээ: E_y = v·B_s (мВ/м), Kp ≈ 0.6 + 1.1·E_y^0.8 + 0.25·√P (эмпирик, ±1 нэгж)
const eyOf = (v, bz) => v * Math.max(0, -bz) * 1e-3;
const kpEst = (v, n, bz) => clamp(0.6 + 1.1 * Math.pow(eyOf(v, bz), 0.8) + 0.25 * Math.sqrt(1.6726e-6 * n * v * v), 0, 9);
const gScale = (kp) => (kp >= 8.7 ? 5 : kp >= 7.7 ? 4 : kp >= 6.7 ? 3 : kp >= 5.7 ? 2 : kp >= 4.7 ? 1 : 0);

/* ======================= m01 — Нарны дэлбэрэлт (соронзон нумын чөлөөт энерги, GOES рентген муруй) ======================= */
const goes = (F) => { const k = clamp(Math.floor(Math.log10(F) + 1e-9), -8, -4); return "ABCMX"[k + 8] + (F / Math.pow(10, k)).toFixed(1); };
const BANDS = { 171: { n: "EUV 171 Å (≈ 1 сая K)", lc: [1.0, 0.72, 0.25], tint: [0.95, 0.6, 0.15], gain: 0.4, ld: [-0.4, 0] }, 131: { n: "EUV 131 Å (≈ 10 сая K)", lc: [0.3, 0.95, 0.88], tint: [0.16, 0.6, 0.6], gain: 0.34, ld: [-0.4, 0] }, wl: { n: "Цагаан гэрэл", lc: [1, 1, 1], tint: [1.0, 0.62, 0.22], gain: 0.8, ld: [0.93, -0.23] } };
MODES.m01 = { title: "Нарны дэлбэрэлт (Solar flare)", scene: { unit: 1e6, sky: { mw: 0.3 }, nearMax: 3, bloom: 0.9, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = RS, sun = sunBody(S, { corona: { size: 2, k: 0.05, rays: 0.3 }, gain: 0.8 }, 4), sf = sun.sf;
  const c = new T.Vector3(0.1, 0.95, 0.3).normalize(), e1 = new T.Vector3(0, 1, 0).cross(c).normalize(), e2 = new T.Vector3().crossVectors(c, e1);   // идэвхтэй мужийн төв, баруун, хойд
  const NL = S.lo ? 9 : 14, grp = new T.Group(); S.root.add(grp);
  const loops = []; for (let i = 0; i < NL; i++) { const u = { uCol: { value: new T.Vector3(1, 0.72, 0.25) }, uK: { value: 0.2 } };
    loops.push({ u, s: 0.4 + 0.6 * ((i * 5) % NL) / (NL - 1), y: hash(i * 3.7) - 0.5, m: null, mat: new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS_TUBE, uniforms: u, transparent: true, blending: T.AdditiveBlending, depthWrite: false }) }); }
  const pv = new T.Vector3(), apex = new T.Vector3(), glow = S.glow([0, 0, 0], { size: 30, color: "#d6ecff", k: 0, fall: 2.2, order: 8 }), BG = 1.0e-7;
  const onS = (a, b, h, out) => out.copy(c).addScaledVector(e1, a / R).addScaledVector(e2, b / R).normalize().multiplyScalar(R + h);
  S.target({ k: "ar", n: "Идэвхтэй муж (соронзон нумууд)", pos: apex, r: 45, dist: 4, dir: [0.5, 0.25, 1] }); const amk = S.mark(() => apex, "", { color: "#ffe9b0" });
  let t = 0, fl = null, nfl = 0, nrow = 0, close = true, lastTxt = "";
  const phys = () => { const Bt = +X.p.B * 1e-4, Lm = +X.p.L * 1e6, u = Bt * Bt / (2 * MU0), V = 0.3 * Lm * Lm * Lm, f = 0.3 * Math.pow(Math.sin(+X.p.sh * D2R), 2), E = u * V * f; return { u, Em: u * V, f, E, F: 1e-4 * Math.pow(E / 1e25, 1.3), tr: 1.5 + 0.04 * +X.p.L, td: 4 + 0.25 * +X.p.L }; };
  const shape = (x, f) => (x <= 0 ? 0 : (Math.exp(-x / f.td) - Math.exp(-x / f.tr)) / f.gm);
  const flux = (tt) => BG * (1 + 0.1 * (hash(Math.floor(tt * 2) * 0.731) - 0.5)) + (fl ? fl.F * shape(tt - fl.t0, fl) : 0);
  function build() {
    const Lk = +X.p.L, ps = +X.p.sh * D2R, cs = Math.cos(ps), sn = Math.sin(ps);
    for (const l of loops) { if (l.m) { grp.remove(l.m); l.m.geometry.dispose(); }
      const h = l.s * Lk / 2, H = l.s * Lk * 0.5 * (1 - 0.45 * sn), y = l.y * 0.8 * Lk, pts = [];
      for (let j = 0; j <= 24; j++) { const a = j / 24 * Math.PI, q = -Math.cos(a) * h; pts.push(onS(q * cs, y + q * sn, 0.2 + Math.pow(Math.sin(a), 0.8) * H, new T.Vector3())); }
      l.m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), S.lo ? 36 : 56, 0.2 + 0.011 * Lk * (0.6 + 0.4 * l.s), 6, false), l.mat); l.m.renderOrder = 7; l.m.frustumCulled = false; grp.add(l.m); }
    onS(0, 0, Lk * 0.5 * (1 - 0.45 * sn) * 1.12, apex); glow.position.copy(apex); glow.material.uniforms.uSize.value = Lk * 0.45;
    const w = 0.012 + 0.00004 * +X.p.B + 0.00013 * Lk; sun.spot(0, onS(-0.36 * Lk * cs, -0.36 * Lk * sn, 0, pv).normalize(), w, 1); sun.spot(1, onS(0.36 * Lk * cs, 0.36 * Lk * sn, 0, pv).normalize(), w * 0.85, -1);
    sf.uRibT.value.copy(e2); sf.uRib.value.y = 0.42 * Lk / R; sf.uRib.value.z = 0.03 * Lk / R; look();
  }
  function band() { const b = BANDS[X.p.band] || BANDS[171]; for (const l of loops) l.u.uCol.value.set(b.lc[0], b.lc[1], b.lc[2]); sf.uTint.value.set(b.tint[0], b.tint[1], b.tint[2]); sun.u.uGain.value = b.gain; sf.uLD.value.set(b.ld[0], b.ld[1]); look(); }
  function look() {
    const bd = String(X.p.band), x = fl ? t - fl.t0 : -1, amp = fl ? clamp(0.6 + 0.4 * (Math.log10(fl.F) + 6), 0.3, 2.2) : 0, Lk = +X.p.L;
    for (const l of loops) { let k = bd === "171" ? 0.2 : bd === "131" ? 0.02 : 0;
      if (fl && x > 0) { const xe = x - l.s * 2.2 * fl.tr; if (xe > 0) { const Tm = 1 + 19 * Math.exp(-xe / (0.6 * fl.td)), em = (1 - Math.exp(-xe / fl.tr)) * Math.exp(-xe / (1.6 * fl.td)) * amp;
        k += bd === "171" ? 2.4 * em * Math.exp(-Math.pow((Tm - 1) / 2.5, 2)) : bd === "131" ? 2.8 * em * ss(4, 9, Tm) : 0; } }
      l.u.uK.value = k; }
    const hx = fl && x > 0 ? clamp((shape(x + 0.3, fl) - shape(x - 0.3, fl)) / 0.6 * fl.tr * 1.6, 0, 1) * amp : 0, sx = fl && x > 0 ? shape(x, fl) * amp : 0;
    const ar = (0.1 + 0.16 * (fl ? clamp(x / (fl.tr * 4), 0, 1) : 0)) * Lk;
    sf.uRibA.value.copy(onS(-ar, 0, 0, pv)).normalize(); sf.uRibB.value.copy(onS(ar, 0, 0, pv)).normalize();
    sf.uRib.value.x = (hx * 2.2 + sx * 0.5) * (bd === "wl" ? 0.22 : 1); glow.material.uniforms.uK.value = bd === "wl" ? 0 : hx * 2.4 + sx * 0.5;
    const tx = fl && x > 0 ? "Дэлбэрэлт: " + goes(flux(t)) + " · T + " + x.toFixed(1) + " мин" : "Идэвхтэй муж · B = " + X.p.B + " Гс"; if (tx !== lastTxt) { lastTxt = tx; amk.set(tx); }
    S.V.wake();
  }
  function cam(sec) { const Lk = +X.p.L;
    if (close) { const p = pv.copy(c).multiplyScalar(R + 0.45 * Lk + 10).addScaledVector(e1, 1.9 * Lk + 10).addScaledVector(e2, -1.25 * Lk - 15), q = c.clone().multiplyScalar(R + 0.28 * Lk); S.view({ focus: "sun", pos: [p.x, p.y, p.z], target: [q.x, q.y, q.z] }, sec); }
    else S.frame({ focus: "sun", center: [0, 0, 0], w: 2.5 * R, h: 2.3 * R, dir: [0, 0.75, 1] }, sec); }
  function trigger() {
    const p = phys(); if (p.F < 2 * BG) { X.note("Чөлөөт энерги хэт бага (" + fmt.sci(p.E, 2) + " Ж): рентген өсөлт дэвсгэрээс ялгарахгүй. B, L эсвэл шилжилтийн өнцгийг нэм."); return; }
    const tpk = Math.log(p.td / p.tr) * p.td * p.tr / (p.td - p.tr);
    fl = { ...p, t0: t, tpk, gm: Math.exp(-tpk / p.td) - Math.exp(-tpk / p.tr), max: 0, tmax: 0, rec: false, ser: nfl % 3, B: +X.p.B, L: +X.p.L, sh: +X.p.sh, last: -1 }; nfl++; X.plotSet(fl.ser, []); X.step(1);
    if ((+X.p.rate || 5) > 5) X.setParam("rate", 5);
  }
  function record(xs) {
    fl.rec = true; nrow++; X.row([fl.B, fl.L, fl.sh, fmt.sci(fl.E, 2), fmt.sci(fl.max, 2), goes(fl.max), fl.tmax.toFixed(1), (xs - fl.tmax).toFixed(1)]); X.step(2); if (nrow >= 2) X.step(3);
    X.note(goes(fl.max) + " ангийн дэлбэрэлт: оргил " + fmt.sci(fl.max, 2) + " Вт/м², " + fl.tmax.toFixed(1) + " мин-д оргилдоо хүрэв.");
    if (nrow >= 3) { X.step(4); X.result("Дэлбэрэлтийн энерги нь мушгирсан (шилжсэн) соронзон орны <b>чөлөөт энерги</b> E ≈ f·(B²/2μ₀)·V-ээс гарна: B-г 2 дахин өсгөхөд энерги 4 дахин, нумын хэмжээг 2 дахин өсгөхөд 8 дахин (V ∝ L³) өснө; шилжилтгүй (потенциал) оронд чөлөөт энерги байхгүй тул дэлбэрэлт болохгүй. Рентген урсгал хэдхэн минутад 10–1000 дахин өсөж (C → M → X анги), нум том байх тусам удаан унтарна. Халуун (10–20 сая K) нум эхлээд 131 Å-д, хөрөхдөө 171 Å-д гэрэлтдэг; цагаан гэрэлд бараг харагдахгүй. Рентген цацраг Дэлхийд 8 мин 19 с-д хүрч, ионосферийг ионжуулан богино долгионы радио холбоог тасалдуулна."); }
  }
  return {
    goal: "Нарны идэвхтэй мужийн <b>соронзон нумуудад</b> хуримтлагдсан энерги хэдхэн минутад чөлөөлөгдөх — <b>нарны дэлбэрэлтийг</b> өдөөж, GOES хиймэл дагуулын рентген муруйгаар ангилна (A, B, C, M, X). Соронзон орны хүч B, нумын хэмжээ L, шилжилтийн өнцөг ψ-ээс дэлбэрэлтийн энерги хэрхэн хамаарахыг хэмжилтээр тогтооно.",
    kit: ["Идэвхтэй муж: хос толбо (N, S туйл), тэдгээрийг холбосон титмийн соронзон нумын аркад", "SDO/AIA маягийн шүүлтүүр: 171 Å (1 сая K), 131 Å (10 сая K), цагаан гэрэл", "GOES рентген монитор (1–8 Å): урсгал Вт/м², 30 с тутам", "Секунд хэмжигч: оргилд хүрэх ба e дахин буурах хугацаа"],
    theory: "Соронзон орны энергийн нягт <b>u = B² / 2μ₀</b> (B = 0.03 Тл бол 358 Ж/м³). Нумын аркадын эзлэхүүн V ≈ 0.3·L³. Толбуудын хөдөлгөөн нумын хөлийг шилжүүлж орныг мушгина; потенциал орноос илүү гарсан хэсэг нь <b>чөлөөт энерги E ≈ f·u·V</b>, f ≈ 0.3·sin²ψ.<br>Соронзон шугамууд <b>дахин холбогдоход</b> (reconnection) энэ энерги бөөмсийг хурдасгаж, плазмыг 10–20 сая K хүртэл халаана. Хурдассан электрон нумын хөлд мөргөж <b>тууз</b> (ribbon) гэрэлтүүлж, ууршсан халуун плазм нумыг дүүргэн зөөлөн рентген цацруулна.<br>GOES анги нь 1–8 Å мужийн оргил урсгалаар: <b>A &lt; 10⁻⁷, B &lt; 10⁻⁶, C &lt; 10⁻⁵, M &lt; 10⁻⁴, X ≥ 10⁻⁴ Вт/м²</b> (X2 = 2×10⁻⁴). Эмпирик хамаарал: F ≈ 10⁻⁴·(E / 10²⁵ Ж)<sup>1.3</sup> Вт/м².<br>Рентген муруй хурдан өсөж, удаан (экспоненциал) буурна; буурах хугацаа нь нумын хөрөх хугацаа тул L-тэй хамт уртасна.",
    safety: "Энерги–рентген урсгалын хамаарал, өсөх/буурах хугацаа нь эмпирик ойролцоолол (бодит дэлбэрэлт бүр өөр). f ≈ 0.3·sin²ψ нь чөлөөт энергийн хялбарчилсан үнэлгээ. Нумын зузаан, гэрэлтэлтийг харагдахуйц болгож томруулсан. 10⁻⁷ Вт/м² нь тайван Нарны дэвсгэр түвшин (B1).",
    steps: ["Шүүлтүүрийг 171 Å ↔ 131 Å ↔ цагаан гэрэл болгож сольж, нумууд аль долгионд харагдахыг ажигла.", "«Дэлбэрэлт өдөөх» товчийг дарж, рентген муруй (lg F) өсөж буурахыг ажигла: оргилын дараа урсгал e дахин буурахад хэмжилт бүртгэгдэнэ.", "Хүснэгтээс оргил урсгал, GOES анги, өсөх ба буурах хугацааг унш.", "B-г 2 дахин өсгөж дахин өдөө: энерги, анги хэрхэн өөрчлөгдөв? Дараа нь L, ψ-г өөрчил.", "Гурваас доошгүй дэлбэрэлтийг харьцуулж E ∝ B²·L³·sin²ψ хамаарлыг шалга."],
    params: [{ k: "B", n: "Титмийн соронзон орон B", u: "Гс", min: 50, max: 400, step: 10, v: 300 }, { k: "L", n: "Нумын хэмжээ L", u: "мян. км", min: 20, max: 100, step: 5, v: 60 }, { k: "sh", n: "Шилжилтийн өнцөг ψ", u: "°", min: 0, max: 80, step: 5, v: 50 },
      { k: "band", n: "Шүүлтүүр", opts: [["171", "EUV 171 Å (1 сая K)"], ["131", "EUV 131 Å (10 сая K)"], ["wl", "Цагаан гэрэл"]], v: "171" }, { k: "rate", n: "Цагийн хурд", opts: [[5, "5 мин/с"], [2, "2 мин/с"], [0.5, "30 с/с"], [15, "15 мин/с"]], v: 5 }],
    actions: [{ k: "flare", n: "Дэлбэрэлт өдөөх", pri: true, icon: "zap" }, { k: "view", n: "Бүтэн диск / ойрын зураг", icon: "eye" }],
    chart: { x: "t, мин", y: "lg F (Вт/м²)", type: "line", series: [{ n: "Дэлбэрэлт 1", c: "#e11d48" }, { n: "Дэлбэрэлт 2", c: "#2563eb" }, { n: "Дэлбэрэлт 3", c: "#f59e0b" }], lines: [{ y: -4, n: "X", c: "#b91c1c" }, { y: -5, n: "M", c: "#d97706" }, { y: -6, n: "C", c: "#65a30d" }] },
    cols: ["B, Гс", "L, мян. км", "ψ, °", "E чөлөөт, Ж", "F оргил, Вт/м²", "Анги", "t өсөх, мин", "t буурах, мин"],
    reset() { t = 0; fl = null; nfl = 0; nrow = 0; close = true; lastTxt = ""; S.clock.text = () => (fl ? "Дэлбэрэлт · T + " + (t - fl.t0).toFixed(1) + " мин" : "GOES ажиглалт · " + t.toFixed(0) + " мин"); build(); band(); cam(0); },
    onParam(k) { if (k === "band") { band(); X.step(0); } else if (k === "B" || k === "L" || k === "sh") build(); },
    onAction(k) { if (k === "flare") { if (fl && !fl.rec) X.note("Дэлбэрэлт үргэлжилж байна — хэмжилт дуусахыг хүлээ."); else trigger(); } else { close = !close; cam(1.6); } },
    tick(dt) {
      t += dt * (+X.p.rate || 5);
      if (fl) { const x = t - fl.t0, k = Math.floor(x / 0.5); let g = 0;
        while (fl.last < k && g++ < 2000) { fl.last++; const xs = fl.last * 0.5, Fv = flux(fl.t0 + xs); X.plot(fl.ser, xs, +Math.log10(Fv).toFixed(3)); if (Fv > fl.max) { fl.max = Fv; fl.tmax = xs; } else if (!fl.rec && xs > fl.tmax + 0.4 && Fv < fl.max / Math.E) record(xs); }
        if (x > fl.tpk + 7 * fl.td && fl.rec) fl = null; }
      look();
    },
    read() { const p = phys(), F = flux(t), x = fl ? t - fl.t0 : -1; return [["Энергийн нягт B²/2μ₀", fmt.num(p.u, 3), "Ж/м³"], ["Чөлөөт энерги E", fmt.sci(p.E, 2) + " Ж ≈ " + fmt.sci(p.E / 4.184e15, 2), "Мт тротил"], ["Таамагласан анги", p.F < 2 * BG ? "дэлбэрэхгүй" : goes(p.F)], ["Рентген урсгал (1–8 Å)", fmt.sci(F, 2), "Вт/м²"], ["Одоогийн түвшин", goes(F)], ["Плазмын температур", fl && x > 0 ? (1 + 19 * Math.exp(-x / (0.6 * fl.td))).toFixed(1) : "1.0", "сая K"]]; },
    busy: () => !!fl && !fl.rec, snap: () => ({ close }), load(s) { if (typeof s.close === "boolean" && s.close !== close) { close = s.close; cam(0); } },
  };
} };

/* ======================= m02 — Титмийн массын цацрал (коронографын өндөр–хугацаа, чирэгдлийн загвар) ======================= */
MODES.m02 = { title: "Титмийн массын цацрал (CME)", scene: { unit: 1e9, sky: { mw: 0.35 }, clock: { rate: 0, show: true }, bloom: 1.0, extent: 600 }, make(S, X) {
  const T = S.T, R = RSU, sun = sunBody(S, { r: R, corona: { size: 7, k: 0.35, rays: 0.8 }, gain: 0.9 }, 2);
  const earth = S.planet("earth", { r: 0.006371, pos: [AUU, 0, 0] }); S.planet("venus", { r: 0.006052, pos: [108.2 * Math.cos(2.2), 0, -108.2 * Math.sin(2.2)] }); S.planet("mercury", { r: 0.00244, pos: [57.9 * Math.cos(-1.1), 0, -57.9 * Math.sin(-1.1)] });
  S.circle(AUU, { color: "#4f8fe0", opacity: 0.4, n: 240 }); S.circle(108.2, { color: "#b89a6a", opacity: 0.25, n: 200 }); S.circle(57.9, { color: "#8f8f8f", opacity: 0.25, n: 160 });
  S.circle(30 * R, { color: "#7df9ff", opacity: 0.55, n: 120 }); S.mark(new T.Vector3(0, 0, 30 * R), "Коронографын талбай (30 R☉)", { color: "#9ff4ff" }); S.line([[0, 0, 0], [AUU, 0, 0]], { color: "#6f8fb8", opacity: 0.3 });
  S.wind({ n: S.lo ? 500 : 1800, rMin: 1.5 * R, rMax: 60, speed: 0.06, color: "#ffeccc", size: 0.22, gain: 0.4, flat: 0.25 });
  const cme = cmeCloud(S, 77), front = new T.Vector3(), fmk = S.mark(() => (st && st.r > 5 * R_KM ? front : null), "", { color: "#dfe8ff" }), eg = S.glow(earth, { size: 3, color: "#7dffb0", k: 0, fall: 2 });
  S.target({ k: "cme", n: "CME-ийн урд ирмэг", pos: front, r: 4, dist: 6, dir: [0, 1, 0.5] });
  let st = null, th = 0, ncme = 0, wide = false, lastTxt = "", hit = 0;
  const R_KM = 695700, AU_KM = 1.495979e8, gam = () => (+X.p.gam || 1) * 1e-8, mass = () => 1.6e12 * Math.pow(+X.p.wd / 30, 2);
  function launch() {
    const wd = +X.p.wd, lon = +X.p.lon; cme.shape(wd); cme.g.rotation.y = lon * D2R; cme.g.visible = true; th = 0; hit = 0; eg.material.uniforms.uK.value = 0;
    st = { r: 1.5 * R_KM, v: +X.p.v0, w: +X.p.w, gam: gam(), wd, lon, pts: [], last: 0, vc: 0, done: false, n: ++ncme }; X.plotClear(); wide = false; X.step(0);
    if ((+X.p.rate || 6) < 2) X.setParam("rate", 6);
    S.frame({ center: [0, 0, 0], w: 66 * R, h: 44 * R, dir: [0, 1, 0.45] }, 1.2);
  }
  function place() {
    if (!st) { cme.g.visible = false; return; } const h = st.r / 1e6; cme.set(h, clamp(0.085 * Math.pow(4 * R / h, 0.4), 0.022, 0.085) * (S.lo ? 1.5 : 1)); const a = st.lon * D2R; front.set(h * Math.cos(a), 0, -h * Math.sin(a));
    const tx = "CME №" + st.n + " · " + (st.r < 40 * R_KM ? (st.r / R_KM).toFixed(1) + " R☉" : (st.r / AU_KM).toFixed(2) + " а.н.") + " · " + fmt.num(st.v, 3) + " км/с"; if (tx !== lastTxt) { lastTxt = tx; fmk.set(tx); }
  }
  function arrive() {
    st.done = true; const on = Math.abs(st.lon) <= st.wd, tc = (AU_KM - 1.5 * R_KM) / (st.vc || +X.p.v0) / 3600, Ek = 0.5 * mass() * Math.pow((st.vc || st.v) * 1e3, 2);
    X.row([st.n, st.vc ? fmt.num(st.vc, 3) : "—", st.wd, sgn(st.lon), fmt.sci(Ek, 2), on ? th.toFixed(1) : "өнгөрсөн", on ? fmt.num(st.v, 3) : "—", tc.toFixed(1)]); X.step(3);
    if (on) { hit = 1; X.note("CME Дэлхийд " + th.toFixed(1) + " цагт хүрлээ (хурд " + fmt.num(st.v, 3) + " км/с). Тогтмол хурдаар бол " + tc.toFixed(1) + " ц байх байв."); } else X.note("CME Дэлхийн хажуугаар өнгөрлөө: чиглэл " + sgn(st.lon) + "° нь хагас өргөн " + st.wd + "°-аас их.");
    if (X.rows.length >= 2) { X.step(4); X.result("Коронографын өндөр–хугацааны шулууны налуу нь CME-ийн <b>анхны хурд</b>. Гэвч замдаа CME нарны салхитай харилцан үйлчилж, <b>чирэгдлийн хүчээр</b> салхины хурд руу тэмүүлнэ: хурдан CME (v &gt; w) удааширч, удаан нь хурдасна. Иймд тогтмол хурдаар тооцсон хугацаа хурдан CME-д дутуу гарна. Ердийн CME Дэлхийд <b>1–4 хоногт</b> хүрдэг тул гэрлийн хурдаар 8 минутад ирэх дэлбэрэлтээс ялгаатай нь урьдчилан сэрэмжлүүлэх боломжтой. Зөвхөн Дэлхий рүү чиглэсэн («гало») CME л соронзон шуурга үүсгэнэ; кинетик энерги нь 10²³–10²⁵ Ж."); }
  }
  return {
    goal: "Нарны титмээс тэрбум тонн плазм шидэгдэх <b>титмийн массын цацрал (CME)</b>-ыг хөөргөж, коронографын зураг дээрх урд ирмэгийн өндрийг хугацаатай нь хэмжин <b>хурдыг</b> тодорхойлно. Дараа нь нарны салхины чирэгдлийг тооцож Дэлхийд хүрэх хугацааг урьдчилан таамаглаж, бодит хүрэх хугацаатай харьцуулна.",
    kit: ["Коронограф (SOHO/LASCO C3 маягийн): 2–30 R☉ талбайд 15 минут тутам урд ирмэгийн өндрийг хэмжинэ (±0.12 R☉)", "CME-ийн гурван хэсэгт бүтэц: урд бүрхүүл, хөндий, тод цөм", "Нарны салхи (дэвсгэр урсгал), Дэлхий, Сугар, Буд гаригийн тойрог зам — бодит масштаб", "Өндөр–хугацааны график, шугаман тохируулга"],
    theory: "CME-ийн урд ирмэгийн төвөөс алслах зай h(t)-г коронографын дараалсан зургаас хэмжинэ. Налуу нь хурд: <b>v = Δh / Δt</b> (1 R☉/цаг = 193 км/с). Ажиглагдсан хурд 100–3 000 км/с, масс 10¹²–10¹³ кг, кинетик энерги <b>E = m·v²/2</b>.<br>Гариг хоорондын орчинд CME нарны салхинд (хурд w) чирэгдэнэ: <b>dv/dt = −γ·(v − w)·|v − w|</b>, γ ≈ (0.1–2)×10⁻⁷ км⁻¹ (нягт, том масстай CME-д бага). Шийд нь: v(t) = w + (v₀ − w) / (1 + γ·(v₀ − w)·t).<br>CME нь өргөсөх конус хэлбэртэй тэлнэ (өөртэйгөө төстэй тэлэлт). Дэлхий конус дотор орвол (|чиглэл| ≤ хагас өргөн) цохилт болно; тэгэхэд CME-ийн соронзон орон өмнө зүг рүү (Bz &lt; 0) чиглэсэн бол хүчтэй соронзон шуурга үүснэ.",
    safety: "CME-г тогтмол өнцгийн өргөнтэй конус гэж, чирэгдлийн коэффициент γ, салхины хурд w-г замын турш тогтмол гэж авсан. Эхний хурдатгалын үе (1.5 R☉ хүртэл)-ийг орхисон. Үүлний гэрэлтэлтийг алсад харагдахуйц байлгасан (бодит нягт r⁻³-ээр буурна). Массыг өргөнөөр нь үнэлсэн: m ≈ 1.6×10¹² кг·(ω/30°)².",
    steps: ["Анхны хурд, өргөн, чиглэлийг сонгоод «CME хөөргөх» товчийг дар.", "Урд ирмэг 2–30 R☉ талбайг туулах үед график дээр h(t) цэгүүд нэмэгдэнэ; шулууны налуугаас хурдыг унш.", "CME 30 R☉-оос гарахад тогтмол хурдаар Дэлхийд хүрэх хугацааг таамагла (самбарт гарна).", "Дэлхийн тойрог замд хүрэхэд бодит хугацаа, хурд бүртгэгдэнэ: таамагтай харьцуул.", "Удаан (400 км/с) ба маш хурдан (2 500 км/с) CME-г, мөн салхины хурд, γ-г өөрчилж давт."],
    params: [{ k: "v0", n: "Анхны хурд v₀", u: "км/с", min: 300, max: 3000, step: 50, v: 1500 }, { k: "wd", n: "Хагас өргөн ω", u: "°", min: 15, max: 60, step: 5, v: 35 }, { k: "lon", n: "Чиглэл (Дэлхийгээс)", u: "°", min: -90, max: 90, step: 5, v: 0 },
      { k: "w", n: "Нарны салхины хурд w", u: "км/с", min: 300, max: 700, step: 50, v: 400 }, { k: "gam", n: "Чирэгдэл γ", opts: [[1, "0.1×10⁻⁷ км⁻¹ (нягт CME)"], [2, "0.2×10⁻⁷ км⁻¹"], [5, "0.5×10⁻⁷ км⁻¹"], [0, "0 (чирэгдэлгүй)"]], v: 1 }, { k: "rate", n: "Цагийн хурд", opts: [[6, "6 цаг/с"], [2, "2 цаг/с"], [0.5, "30 мин/с"], [12, "12 цаг/с"]], v: 6 }],
    actions: [{ k: "go", n: "CME хөөргөх", pri: true, icon: "zap" }, { k: "view", n: "Коронограф / Нар–Дэлхий", icon: "eye" }],
    chart: { x: "t, цаг", y: "h, R☉", type: "both", fit: true, series: [{ n: "Урд ирмэгийн өндөр", c: "#e11d48" }] },
    cols: ["№", "v коронограф, км/с", "ω, °", "Чиглэл, °", "E кин., Ж", "Хүрсэн хугацаа, ц", "Хүрэх үеийн v, км/с", "Тогтмол хурдаар, ц"],
    reset() { st = null; th = 0; ncme = 0; wide = false; lastTxt = ""; hit = 0; eg.material.uniforms.uK.value = 0; S.clock.text = () => (st ? "T + " + th.toFixed(1) + " ц" : "CME хөөргөхөд бэлэн"); place(); S.frame({ center: [0, 0, 0], w: 66 * R, h: 44 * R, dir: [0, 1, 0.45] }, 0); },
    onParam() {},
    onAction(k) { if (k === "go") launch(); else { wide = !wide; if (wide) S.frame({ center: [74, 0, 0], w: 172, h: 70, dir: [0, 1, 0.5] }, 1.6); else S.frame({ center: [0, 0, 0], w: 66 * R, h: 44 * R, dir: [0, 1, 0.45] }, 1.6); } },
    tick(dt) {
      if (hit > 0) { hit = Math.max(0, hit - dt * 0.12); eg.material.uniforms.uK.value = hit * 1.6; S.V.wake(); }
      if (!st || st.done) { if (st && st.r < 1.5 * AU_KM) { dragStep(st, st.w, st.gam, dt * (+X.p.rate || 6) * 3600); place(); S.V.wake(); } return; }
      let rem = dt * (+X.p.rate || 6), g = 0;
      while (rem > 1e-9 && !st.done && g++ < 2000) { const h = Math.min(rem, 0.05); rem -= h; dragStep(st, st.w, st.gam, h * 3600); th += h;
        const hr = st.r / R_KM;
        if (hr >= 2 && hr <= 30 && th - st.last >= 0.25) { st.last = th; const hm2 = hr + (hash(st.n * 31 + st.pts.length * 7.7) - 0.5) * 0.24; st.pts.push([+th.toFixed(2), +hm2.toFixed(2)]); X.plot(0, +th.toFixed(2), +hm2.toFixed(2)); const f = linfit(st.pts); if (f && st.pts.length >= 3) { st.vc = f.a * R_KM / 3600; X.step(1); } }
        if (hr > 30 && !st.out) { st.out = true; X.step(2); if (!wide && !S.nav.moved) { wide = true; S.frame({ center: [74, 0, 0], w: 172, h: 70, dir: [0, 1, 0.5] }, 2.2); } }
        if (st.r >= AU_KM) arrive(); }
      place(); S.V.wake();
    },
    read() { const v = st ? st.v : +X.p.v0, Ek = 0.5 * mass() * v * v * 1e6; return [["Урд ирмэгийн зай", st ? (st.r / R_KM).toFixed(1) + " R☉ = " + (st.r / AU_KM).toFixed(3) : "—", st ? "а.н." : ""], ["Одоогийн хурд", fmt.num(v, 4), "км/с"], ["Коронографын хурд (налуу)", st && st.vc ? fmt.num(st.vc, 3) : "—", "км/с"], ["Тогтмол хурдаар хүрэх", st && st.vc ? ((AU_KM - 1.5 * R_KM) / st.vc / 3600).toFixed(1) : "—", "ц"], ["Масс (үнэлгээ)", fmt.sci(mass(), 2), "кг"], ["Кинетик энерги", fmt.sci(Ek, 2), "Ж"]]; },
    busy: () => !!st && !st.done, snap: () => ({}), load() {},
  };
} };

/* ======================= m03 — Нарны салхины хөдөлгөөн (Паркерын мушгиа, бөөний нислэгийн хугацаа) ======================= */
// бөөм бүр радиусын дагуу тогтмол хурдаар нисэх ба эх үүсвэр нь Нартай хамт эргэнэ: уртраг = λ₀ + Ω·t − (Ω/v)·(r − r₀) → Архимедийн мушгиа
const VS_PARK = `attribute vec4 aP; uniform float uPh; uniform float uSpin; uniform float uK; uniform vec2 uRange; uniform float uPx; uniform float uSize; varying float vA;
void main(){ float kk = aP.w < 0.9 ? 32.0 : (aP.w < 1.2 ? 4.0 : 1.0); float f = fract(aP.z + uPh * kk); float r = uRange.x + (uRange.y - uRange.x) * f / kk; float lon = aP.x + uSpin - uK * (r - uRange.x); float cl = cos(aP.y);
  vec4 mv = modelViewMatrix * vec4(r * cl * cos(lon), r * sin(aP.y), -r * cl * sin(lon), 1.0); float s = uSize * aP.w * uPx / max(-mv.z, 1e-9); gl_PointSize = clamp(s, 1.4, 5.0);
  vA = smoothstep(0.0, 0.02, f) * smoothstep(1.0, 0.85, f) * min(1.0, s / 1.4); gl_Position = projectionMatrix * mv; }`;
const FS_PARK = `uniform vec3 uCol; uniform float uGain; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r2 = dot(d, d) * 4.0; if (r2 > 1.0) discard; gl_FragColor = vec4(uCol * uGain * vA * (1.0 - r2), 1.0);${SP.GLSL.END}}`;
const WPL = { psp: ["Parker Solar Probe (перигелий)", 0.0459], mercury: ["Буд", 0], venus: ["Сугар", 0], earth: ["Дэлхий", 0], mars: ["Ангараг", 0], jupiter: ["Бархасбадь", 0] };
MODES.m03 = { title: "Нарны салхины хөдөлгөөн", scene: { unit: 1e9, sky: { mw: 0.35 }, clock: { jd: SP.jdOf(2026, 3, 1), rate: 1, show: true }, bloom: 1.0, extent: 2000 }, make(S, X) {
  const T = S.T, jd0 = S.clock.jd, sys = S.system({ bodies: ["mercury", "venus", "earth", "mars", "jupiter"], scale: "true", sunOpts: { corona: { size: 6, k: 0.4, rays: 0.8 } } });
  const RMIN = 1.5 * RSU, RMAX = 6 * AUU, N = S.lo ? 2600 : 9000, rr = SP.rng(303), aP = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { aP[i * 4] = rr() * TAU; aP[i * 4 + 1] = SP.gauss(rr) * 6 * D2R; aP[i * 4 + 2] = rr(); aP[i * 4 + 3] = 0.6 + 0.9 * rr(); }
  const pg = new T.BufferGeometry(); pg.setAttribute("position", new T.BufferAttribute(new Float32Array(N * 3), 3)); pg.setAttribute("aP", new T.BufferAttribute(aP, 4));
  const pu = { uPh: { value: 0 }, uSpin: { value: 0 }, uK: { value: 0 }, uRange: { value: new T.Vector2(RMIN, RMAX) }, uPx: { value: 800 }, uSize: { value: 1 }, uCol: { value: new T.Vector3(1.0, 0.86, 0.6) }, uGain: { value: 0.85 } };
  const pts = new T.Points(pg, new T.ShaderMaterial({ vertexShader: VS_PARK, fragmentShader: FS_PARK, uniforms: pu, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); pts.frustumCulled = false; pts.renderOrder = 6; S.root.add(pts);
  const sz = new T.Vector2(); pts.onBeforeRender = (r, sc, cam) => { pu.uPx.value = r.getDrawingBufferSize(sz).y / (2 * Math.tan(cam.fov * D2R / 2)); };
  const NSL = 8, NPT = 140, spg = new T.Group(); S.root.add(spg); const spl = []; for (let k = 0; k < NSL; k++) spl.push(S.line(Array.from({ length: NPT }, () => [0, 0, 0]), { color: k % 4 < 2 ? "#ff8a78" : "#78b4ff", opacity: 0.5, parent: spg }));
  const psp = new T.Vector3(WPL.psp[1] * AUU * Math.cos(0.7), 0, -WPL.psp[1] * AUU * Math.sin(0.7)); S.target({ k: "psp", n: "Parker Solar Probe", pos: psp, r: 0.6, dist: 8, dir: [0, 1, 0.5] });
  const pp = new T.Vector3(), rh = new T.Vector3(), ph = new T.Vector3(), q1 = new T.Vector3(), q2 = new T.Vector3(), bl = new T.Vector3();
  const aR = S.arrow([0, 0, 0], [1, 0, 0], { color: "#ffd166" }), aB = S.arrow([0, 0, 0], [1, 0, 0], { color: "#5eead4" }), pmk = S.mark(() => pp, "", { color: "#b9fff2" });
  const blob = S.glow([0, 0, 0], { size: 1, color: "#fff3c4", k: 0, fall: 2 }), bmk = S.mark(() => (pc ? bl : null), "Плазмын бөөн", { color: "#fff3c4" });
  let pc = null, got = new Set(), data = [], lastTxt = "", fw = 0;
  const v = () => +X.p.v || 400, place = () => (WPL[X.p.at] ? X.p.at : "earth"), posOf = (k) => (k === "psp" ? psp : sys.b[k].pos), rAU = () => posOf(place()).length() / AUU;
  const tanPsi = (r) => OMS * r * C.AU / 1e3 / v();                       // Ω·r / v
  const model = (r) => { const tp = tanPsi(r), n = 7 * (400 / v()) / (r * r), Br = 3.3 / (r * r); return { n, Bm: Br * Math.sqrt(1 + tp * tp), psi: Math.atan(tp) * R2D, P: 1.6726e-6 * n * v() * v(), tt: r * C.AU / 1e3 / v() / 86400 }; };
  function spiral() { const k = OMS / v() * 1e6; pu.uK.value = k; for (let j = 0; j < NSL; j++) { const l0 = j / NSL * TAU, p = spl[j].geometry.attributes.position; for (let i = 0; i < NPT; i++) { const r = RMIN + (RMAX - RMIN) * Math.pow(i / (NPT - 1), 2), lo = l0 - k * (r - RMIN); p.setXYZ(i, r * Math.cos(lo), 0, -r * Math.sin(lo)); } p.needsUpdate = true; spl[j].geometry.computeBoundingSphere(); }
    const fast = ss(380, 720, v()); pu.uCol.value.set(lerp(1.0, 0.62, fast), lerp(0.8, 0.86, fast), lerp(0.5, 1.0, fast)); S.V.wake(); }
  function frame(sec) { const r = rAU() * AUU; fw = Math.max(2.7 * r, 14); pu.uSize.value = fw * 0.0042; S.frame({ center: [0, 0, 0], w: fw, h: fw * 0.72, dir: [0, 1, 0.5] }, sec); }
  function autoRate() { const tt = model(rAU()).tt, want = tt / 5.5, o = [0.05, 0.25, 1, 3]; let best = o[0]; for (const q of o) if (Math.abs(Math.log(q / want)) < Math.abs(Math.log(best / want))) best = q; X.setParam("rate", best); S.clock.rate = best; }
  function probe() {
    const p = posOf(place()); const r = p.length(), tp = tanPsi(r / AUU), a = Math.max(0.2 * r, 1.2); rh.copy(p).divideScalar(r); ph.set(rh.z, 0, -rh.x);   // φ̂ — уртраг өсөх чиглэл
    q1.copy(p).addScaledVector(rh, a); aR.set(p, q1); pp.copy(q1); q2.copy(rh).addScaledVector(ph, -tp).normalize().multiplyScalar(a).add(p); aB.set(p, q2);
    const tx = WPL[place()][0] + " · r = " + (r / AUU).toFixed(3) + " а.н. · ψ = " + (Math.atan(tp) * R2D).toFixed(0) + "°"; if (tx !== lastTxt) { lastTxt = tx; pmk.set(tx); }
  }
  function arrive() {
    const k = pc.at, r = pc.rT / AUU, dtm = (S.clock.jd - pc.t0) * (1 + (hash(data.length * 3.3 + r) - 0.5) * 0.01), m = model(r), nz = (i) => 1 + (hash(data.length * 7.1 + i * 2.3 + r * 5) - 0.5) * 0.08, vm = r * C.AU / 1e3 / (dtm * 86400), nm = m.n * nz(1);
    X.row([WPL[k][0], r.toFixed(3), dtm < 1 ? (dtm * 24).toFixed(1) + " ц" : dtm.toFixed(2) + " хоног", fmt.num(vm, 3), fmt.num(nm, 3), fmt.num(m.Bm * nz(2), 3), (m.psi + (hash(data.length * 1.9 + r) - 0.5) * 2).toFixed(0), fmt.num(m.P * nz(3), 3)]);
    data.push([+Math.log10(r).toFixed(3), +Math.log10(nm).toFixed(3)]); X.plot(0, data[data.length - 1][0], data[data.length - 1][1]); got.add(k); pc = null; blob.material.uniforms.uK.value = 0; X.step(2);
    X.note(WPL[k][0] + ": бөөн " + fmt.time(dtm * 86400) + "-д ирлээ → v = " + fmt.num(vm, 3) + " км/с.");
    if (got.size >= 2) X.step(3);
    if (got.size >= 3) { const f = linfit(data); X.step(4); X.result("Нарны салхи бол титмээс бүх зүг рүү <b>дуунаас хурдан</b> (300–800 км/с) урсах плазм. Бөөний нислэгийн хугацаанаас хурд нь замын турш бараг тогтмол байгааг харлаа. Нягт нь зайн квадратаар буурна: lg n – lg r шулууны налуу <b>" + (f ? f.a.toFixed(2).replace("-", "−") : "−2") + " ≈ −2</b> (бодисын урсгал n·v·4πr² хадгалагдана). Плазм шулуун нисэх боловч Нар эргэдэг тул соронзон шугам <b>Паркерын мушгиа</b> болж ороогдоно: tg ψ = Ω·r / v. Дэлхийн орчимд ψ ≈ 45°, Бархасбадийн орчимд бараг 80° (тойрог шахуу). Хурдан салхинд мушгиа шулуун, удаанд илүү ороолттой болно."); }
  }
  return {
    goal: "Нарнаас тасралтгүй урсах плазмын урсгал — <b>нарны салхийг</b> судална: тэмдэглэсэн плазмын бөөнийг зонд хүртэл мөшгөж нислэгийн хугацаанаас хурдыг, зонд дээр нягт, соронзон орныг хэмжинэ. Нягт зайнаас хэрхэн хамаарах, Нарны эргэлтээс болж соронзон шугам яагаад <b>мушгиа</b> хэлбэртэй болдгийг тогтооно.",
    kit: ["Нарны аймгийн дотоод хэсэг — бодит масштаб, бодит тойрог зам (2026 он)", "Салхины бөөмс ба гариг хоорондын соронзон шугам (улаан/цэнхэр — эсрэг чиглэлтэй секторууд)", "Зонд: плазмын анализатор (v, n) ба магнитометр (|B|, чиглэл); байрлалыг сонгоно", "Шар сум — радиус чиглэл (салхины хурд), ногоон сум — соронзон орны чиглэл; тэдгээрийн хоорондох өнцөг ψ"],
    theory: "Титэм сая градус халуун тул Нарны таталцал түүнийг барьж чадахгүй: плазм гадагш тэлж, хэдхэн R☉-д дууны хурдыг давна (Паркер, 1958). Цааш хурд бараг тогтмол: удаан салхи ≈ 400 км/с (экваторын стример), хурдан салхи ≈ 750 км/с (титмийн нүх).<br>Бодис хадгалагдах тул <b>n·v·r² = тогтмол</b> → <b>n ∝ 1/r²</b>; Дэлхийн орчимд n ≈ 5–10 см⁻³.<br>Плазм соронзон шугамыг «хөлдөөж» авч явна. Бөөм бүр радиусаар шулуун ниснэ, харин эх үүсвэр нь Ω = 2π / 25.4 хоног хурдаар эргэнэ — услагч шүршигчийн ус шиг. Шугамын радиустай үүсгэх өнцөг: <b>tg ψ = Ω·r / v</b>.<br>Орны бүрэлдэхүүн: B<sub>r</sub> ∝ 1/r², B<sub>φ</sub> ∝ 1/r. Динамик даралт <b>P = n·m<sub>p</sub>·v²</b> (Дэлхийд ≈ 2 нПа) нь гаригийн соронзон мандлыг шахна.",
    safety: "Салхийг бүх чиглэлд ижил, тогтмол хурдтай гэж авсан (бодит салхи хурдан, удаан урсгалын холимог; тэдгээр мөргөлдөж нягтарсан муж үүсгэнэ). 1 а.н. дахь утга: n = 7 см⁻³·(400/v), B<sub>r</sub> = 3.3 нТл. Хэмжилтэд ±4% шуугиан нэмсэн. Бөөмсийн тоо, хэмжээ нь бодит нягтыг биш урсгалын хэлбэрийг үзүүлнэ.",
    steps: ["Салхины бөөмс радиусаар шулуун нисэж байхад соронзон шугам мушгиа үүсгэж буйг ажигла.", "Зондын байрлалыг сонгоод «Бөөн илгээж хэмжих» товчийг дар: бөөн Нарнаас гарч зонд хүртэл ниснэ.", "Ирэх хугацаанаас гарсан хурд v = r / Δt, нягт, орон, ψ өнцөг хүснэгтэд бүртгэгдэнэ.", "Өөр 2–3 зайд (Буд … Бархасбадь) давтаж, lg n – lg r графикийн налууг унш.", "Салхины хурдыг 750 км/с болгож ψ өнцөг ба мушгианы хэлбэр хэрхэн өөрчлөгдөхийг харьцуул."],
    params: [{ k: "at", n: "Зондын байрлал", opts: [["earth", "Дэлхий (1 а.н.)"], ["psp", "Parker Solar Probe (0.046 а.н.)"], ["mercury", "Буд (0.39 а.н.)"], ["venus", "Сугар (0.72 а.н.)"], ["mars", "Ангараг (1.52 а.н.)"], ["jupiter", "Бархасбадь (5.2 а.н.)"]], v: "earth" },
      { k: "v", n: "Салхины хурд v", u: "км/с", min: 300, max: 800, step: 25, v: 400 }, { k: "rate", n: "Цагийн хурд", opts: [[1, "1 хоног/с"], [0.25, "6 цаг/с"], [0.05, "1.2 цаг/с"], [3, "3 хоног/с"]], v: 1 }, { k: "fl", n: "Соронзон шугам", bool: true, v: true }],
    actions: [{ k: "go", n: "Бөөн илгээж хэмжих", pri: true, icon: "timer" }, { k: "home", n: "Зондыг төвлөрүүлэх", icon: "eye" }],
    chart: { x: "lg r (а.н.)", y: "lg n (см⁻³)", type: "scatter", fit: true, series: [{ n: "Протоны нягт", c: "#e11d48" }] },
    cols: ["Байрлал", "r, а.н.", "Δt", "v = r/Δt, км/с", "n, см⁻³", "|B|, нТл", "ψ, °", "P, нПа"],
    reset() { pc = null; got = new Set(); data = []; lastTxt = ""; blob.material.uniforms.uK.value = 0; S.clock.jd = jd0; S.clock.rate = +X.p.rate || 1; sys.update(jd0); spiral(); probe(); frame(0); },
    onParam(k, val) { if (k === "rate") S.clock.rate = +val; else if (k === "fl") { spg.visible = !!val; S.V.wake(); } else if (k === "v") { spiral(); probe(); } else if (k === "at") { pc = null; blob.material.uniforms.uK.value = 0; probe(); frame(1.4); X.step(1); } },
    onAction(k) {
      if (k === "home") { frame(1.2); return; } if (pc) { X.note("Бөөн нисэж байна — зонд хүртэл хүлээ."); return; }
      const p = posOf(place()); pc = { at: place(), dir: p.clone().normalize(), r: RSU, rT: p.length(), t0: S.clock.jd, v: v() }; blob.material.uniforms.uSize.value = Math.max(fw * 0.035, 0.5); blob.material.uniforms.uK.value = 2.2; autoRate(); X.step(1);
    },
    tick(dt) {
      const td = S.clock.jd - jd0; pu.uSpin.value = spg.rotation.y = (OMS * td * 86400) % TAU; pu.uPh.value = (pu.uPh.value + dt * S.clock.rate * 86400 * v() / 1e6 / (RMAX - RMIN)) % 1; probe();
      if (pc) { pc.r = RSU + (S.clock.jd - pc.t0) * 86400 * pc.v / 1e6; if (pc.r >= pc.rT) { pc.r = pc.rT; bl.copy(pc.dir).multiplyScalar(pc.r); arrive(); } else { bl.copy(pc.dir).multiplyScalar(pc.r); blob.position.copy(bl); } }
    },
    read() { const r = rAU(), m = model(r); return [["Зонд", WPL[place()][0] + ", r = " + r.toFixed(3), "а.н."], ["Протоны нягт n", fmt.num(m.n, 3), "см⁻³"], ["Соронзон орон |B|", fmt.num(m.Bm, 3), "нТл"], ["Мушгианы өнцөг ψ", m.psi.toFixed(1), "°"], ["Нарнаас нисэх хугацаа", fmt.time(m.tt * 86400)], ["Динамик даралт P", fmt.num(m.P, 3), "нПа"]]; },
    busy: () => !!pc, snap: () => ({}), load() {},
  };
} };

/* ======================= m04 — Нарны идэвхжлийн мөчлөг (Вольфын тоо, Шпёрерийн хууль, Хейлийн хууль) ======================= */
// Жилийн дундаж олон улсын толбоны тоо (SILSO v2.0, 1954–2024; ойролцоо утга), мөчлөгийн минимумын он (19–25-р мөчлөг)
const SSN0 = 1954, SSN = [6.6, 54.2, 200.7, 269.3, 261.7, 225.1, 159.0, 76.4, 53.4, 39.9, 15.0, 22.0, 66.8, 132.9, 150.0, 149.4, 148.0, 94.4, 97.6, 54.1, 49.2, 22.5, 18.4, 39.3, 131.0, 220.1, 218.9, 198.9, 162.4, 91.0, 60.5, 20.6, 14.8, 33.9, 123.0, 211.1, 191.8, 203.3, 133.0, 76.1, 44.9, 25.1, 11.6, 28.9, 88.3, 136.3, 173.9, 170.4, 163.6, 99.3, 65.3, 45.8, 24.7, 12.6, 4.2, 4.8, 24.9, 80.8, 84.5, 94.0, 113.3, 69.8, 39.8, 21.7, 7.0, 3.6, 8.8, 29.6, 83.2, 125.5, 154.7];
const CMIN = [1954.3, 1964.8, 1976.2, 1986.7, 1996.6, 2008.9, 2019.9, 2030.9];
const cycOf = (y) => { let i = 0; while (i < CMIN.length - 2 && y + 0.5 >= CMIN[i + 1]) i++; return { no: 19 + i, p: clamp((y + 0.5 - CMIN[i]) / (CMIN[i + 1] - CMIN[i]), 0, 1) }; };
MODES.m04 = { title: "Нарны идэвхжлийн мөчлөг", scene: { unit: 1e6, sky: { mw: 0.35 }, bloom: 0.7, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = RS, NSP = 32, NMK = 20, sun = sunBody(S, { corona: { size: 2.4, k: 0.08, rays: 0.4 }, gain: 0.85 }, NSP), dv = new T.Vector3();
  const gl = []; for (const la of [-45, -30, -15, 0, 15, 30, 45]) { const cz = Math.cos(la * D2R), sn = Math.sin(la * D2R); for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, b = (i + 1) / 72 * TAU; gl.push([cz * Math.sin(a), sn, cz * Math.cos(a)], [cz * Math.sin(b), sn, cz * Math.cos(b)]); } }
  const grid = S.line(gl, { color: "#12284a", opacity: 0.55, segments: true }); grid.scale.setScalar(R * 1.0015);
  for (const la of [-30, 0, 30]) S.mark(new T.Vector3(-Math.cos(la * D2R) * R * 1.03, Math.sin(la * D2R) * R * 1.03, 0), (la > 0 ? "+" : "") + la + "°", { color: "#9db7dd" });
  const P = Array.from({ length: NMK }, () => new T.Vector3()); let vis = [], shown = false, obs = {}, auto = false, acc = 0, said = 0;
  const mks = P.map((p, i) => S.mark(() => (shown && i < vis.length ? p : null), "", { color: "#e8fbff" }));
  const yr = () => clamp(Math.round(+X.p.year || 1958), SSN0, SSN0 + SSN.length - 1);
  function gen() {
    const y = yr(), Rv = SSN[y - SSN0], cy = cycOf(y), rr = SP.rng(y * 7 + 11), g = Math.min(18, Math.round(Rv / 15)), F = Math.max(g, Math.round(Rv - 10 * g)), wts = [], all = []; let ws = 0;
    for (let i = 0; i < g; i++) { const w = 0.3 + rr(); wts.push(w); ws += w; }
    const put = (lo0, lo1, f) => { let la = 0, lo = 0, old = false, sg = 1;
      for (let k = 0; k < 10; k++) { old = cy.p < 0.12 && rr() < 0.45; sg = rr() < 0.5 ? 1 : -1; la = sg * clamp((old ? 6 : 30 - 24 * cy.p) + SP.gauss(rr) * (old ? 2.5 : 5), 2, 42); lo = lerp(lo0, lo1, rr()); if (!all.some((q) => Math.hypot(q.la - la, (q.lo - lo) * Math.cos(la * D2R)) < 9)) break; }
      all.push({ la, lo, f, w: Math.min(0.05, 0.013 + 0.0026 * f), pol: (cy.no % 2 ? 1 : -1) * sg * (old ? -1 : 1) }); };
    for (let i = 0; i < g; i++) put(-70, 70, 1 + Math.round((F - g) * wts[i] / ws));
    vis = all.slice(); const nb = Math.min(NSP - g, Math.round(g * 0.8)); for (let i = 0; i < nb; i++) put(110, 250, 1 + Math.floor(rr() * 6));
    sun.clearSpots(); all.forEach((q, i) => { const la = q.la * D2R, lo = q.lo * D2R; dv.set(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)); sun.spot(i, dv, q.w, q.pol); if (i < vis.length && i < NMK) { P[i].copy(dv).multiplyScalar(R * 1.004); mks[i].set(String(q.f)); } });
    shown = false; S.V.wake();
  }
  const tally = () => { let f = 0, sl = 0; for (const q of vis) { f += q.f; sl += Math.abs(q.la); } return { g: vis.length, f, R: 10 * vis.length + f, lat: vis.length ? sl / vis.length : NaN }; };
  function count() {
    const y = yr(), c = tally(), cy = cycOf(y), np = (cy.no % 2 ? 1 : -1) > 0 ? "N (+)" : "S (−)"; shown = true;
    if (obs[y]) return false; obs[y] = c; X.row([y, cy.no, c.g, c.f, c.R, Number.isFinite(c.lat) ? c.lat.toFixed(1) : "—", np]);
    const ys = Object.keys(obs).map(Number).sort((a, b) => a - b); X.plotSet(0, ys.map((q) => [q, obs[q].R])); X.plotSet(1, ys.filter((q) => Number.isFinite(obs[q].lat)).map((q) => [q, +(obs[q].lat * 5).toFixed(1)])); X.step(1);
    if (ys.length >= 6) X.step(2);
    const pk = []; for (const q of ys) { const a = obs[q - 1], b = obs[q + 1], o = obs[q]; if (a && b && o.R > 90 && o.R >= a.R && o.R > b.R) { const l = pk[pk.length - 1]; if (l && q - l[0] < 6) { if (o.R > l[1]) pk[pk.length - 1] = [q, o.R]; } else pk.push([q, o.R]); } }
    if (pk.length >= 2 && pk.length !== said) { said = pk.length; X.step(3); X.step(4); const per = (pk[pk.length - 1][0] - pk[0][0]) / (pk.length - 1);
      X.result("Вольфын тооны максимум <b>" + pk.map((q) => q[0]).join(", ") + "</b> онд тохиосон: дундаж үе <b>" + per.toFixed(1) + " жил</b> (≈ 11 жилийн мөчлөг; бодит мөчлөг 9–14 жил үргэлжилнэ). Мөчлөг бүр өөр өндөртэй: 19-р мөчлөг (1957–58) түүхэн дэх хамгийн хүчтэй нь, 24-р мөчлөг (2014) зуун жилд байгаагүй сул нь. Мөчлөгийн эхэнд толбо ±30° өргөрөгт гарч, төгсгөл рүү экватор руу ойртоно (<b>Шпёрерийн хууль</b>, «эрвээхэй диаграмм»). Магнитограмм дээр тэргүүлэх толбоны туйл хоёр хагас бөмбөрцөгт эсрэг, мөчлөг бүрд солигдоно (<b>Хейлийн хууль</b>) — соронзон мөчлөг бүтнээрээ 22 жил."); }
    return true;
  }
  return {
    goal: "Нарны дискэн дээрх толбыг жил жилээр тоолж <b>Вольфын тоо R = 10·g + f</b>-ийг тодорхойлон, 1954–2024 оны бодит өгөгдлөөр <b>идэвхжлийн мөчлөгийн үе</b>, өндрийг өөрөө гаргана. Толбоны өргөрөг мөчлөгийн явцад хэрхэн шилжих, соронзон туйлшрал мөчлөг бүрд яаж солигдохыг ажиглана.",
    kit: ["Нарны диск (тухайн оны ердийн нэг өдрийн зураг), өргөрөгийн тор 15° алхамтай", "Толбоны бүлгүүд: тоолоход бүлэг бүрийн толбоны тоо f шошгонд гарна", "Магнитограмм: цагаан — N (+) туйл, хар — S (−) туйл", "Жилийн дундаж Вольфын тоо: SILSO (Бельгийн Хааны обсерватори), 19–25-р мөчлөг"],
    theory: "Р. Вольф (1848) идэвхжлийг нэг тоогоор илэрхийлсэн: <b>R = k·(10·g + f)</b>; g — толбоны бүлгийн тоо, f — бүх толбоны тоо, k — ажиглагчийн коэффициент (энд k = 1). Бүлгийг 10-аар үржүүлдэг нь жижиг дуранд бүлэг харагдаж, доторх толбо нь ялгарахгүй байж болдогтой холбоотой.<br>Г. Швабе (1843): R нь ≈ <b>11 жилийн</b> үетэй хэлбэлзэнэ. Максимумд диск дээр 10–20 бүлэг, минимумд хэдэн долоо хоногоор толбогүй байна.<br><b>Шпёрерийн хууль:</b> шинэ мөчлөгийн толбо ±30…35° өргөрөгт гарч эхлээд, мөчлөгийн төгсгөлд ±5…8° хүртэл экватор руу шилжинэ.<br><b>Хейлийн хууль:</b> бүлгийн тэргүүлэх (баруун) ба дагах толбо эсрэг туйлтай; хойд, өмнөд хагаст дараалал нь эсрэг; дараагийн мөчлөгт бүгд урвана → соронзон мөчлөг ≈ 22 жил.",
    safety: "Диск дээрх толбоны байрлал нь тухайн оны жилийн дундаж R-д тааруулсан санамсаргүй (тогтмол үртэй) түгэлт — тодорхой өдрийн бодит зураг биш. Нэг өдрийн тоо жилийн дунджаас ±30% зөрж болно. Бүлэг бүрийг нэг том толбоор дүрсэлж, доторх толбоны тоог шошгоор өгсөн. Дискэн дээр дээд тал нь 18 бүлэг багтаасан.",
    steps: ["Оныг сонгоод дискэн дээрх толбоны бүлгийг ажигла; «Магнитограмм» горимд туйлшралыг хар.", "«Толбыг тоолох» товчийг дар: g, f, R = 10g + f хүснэгтэд бүртгэгдэнэ.", "«Жил бүр ажиглах» товчоор он дараалан автоматаар тоолуулж, R(он) графикийг бүтээ.", "Графикаас максимумуудын хоорондох хугацааг (мөчлөгийн үе) тодорхойл.", "Дундаж өргөрөгийн муруй (×5) мөчлөг бүрд хэрхэн буурч байгааг ажигла — эрвээхэй диаграмм."],
    params: [{ k: "year", n: "Он", min: SSN0, max: SSN0 + SSN.length - 1, step: 1, v: 1958 }, { k: "view", n: "Зураг", opts: [["wl", "Цагаан гэрэл"], ["mag", "Магнитограмм"]], v: "wl" }, { k: "grid", n: "Өргөрөгийн тор", bool: true, v: true }],
    actions: [{ k: "cnt", n: "Толбыг тоолох", pri: true, icon: "plus" }, { k: "auto", n: "Жил бүр ажиглах", icon: "play" }],
    chart: { x: "Он", y: "R; өргөрөг ×5", type: "both", series: [{ n: "Вольфын тоо R", c: "#e11d48" }, { n: "Дундаж |φ| × 5, °", c: "#2563eb" }] },
    cols: ["Он", "Мөчлөг №", "Бүлэг g", "Толбо f", "R = 10g + f", "Дундаж |φ|, °", "Хойд хагасын тэргүүлэх туйл"],
    reset() { obs = {}; auto = false; acc = 0; said = 0; shown = false; S.clock.text = () => yr() + " он · " + cycOf(yr()).no + "-р мөчлөг"; sun.sf.uMag.value = X.p.view === "mag" ? 1 : 0; grid.visible = X.p.grid !== false; gen(); X.act("auto", { n: "Жил бүр ажиглах" }); S.frame({ focus: "sun", center: [0, 0, 0], w: 2.5 * R, h: 2.3 * R, dir: [0, 0, 1] }, 0); },
    onParam(k, v) { if (k === "year") { gen(); X.step(0); } else if (k === "view") { sun.sf.uMag.value = v === "mag" ? 1 : 0; S.V.wake(); X.step(0); } else if (k === "grid") { grid.visible = !!v; S.V.wake(); } },
    onAction(k) { if (k === "cnt") { if (!count()) X.note(yr() + " оныг тоолсон. Өөр он сонго."); S.V.wake(); } else { auto = !auto; acc = 0.4; X.act("auto", { n: auto ? "Зогсоох" : "Жил бүр ажиглах" }); } },
    tick(dt) { if (!auto) return; acc += dt; let g = 0; while (acc >= 0.4 && auto && g++ < 80) { acc -= 0.4; count(); const y = yr(); if (y >= SSN0 + SSN.length - 1) { auto = false; X.act("auto", { n: "Жил бүр ажиглах" }); } else { X.setParam("year", y + 1); gen(); shown = true; } } S.V.wake(); },
    read() { const y = yr(), c = tally(), cy = cycOf(y); return [["Он", y + " (" + cy.no + "-р мөчлөгийн " + Math.round(cy.p * 100) + "%)"], ["Харагдах бүлэг g", c.g], ["Толбоны тоо f", c.f], ["Вольфын тоо R = 10g + f", c.R], ["Жилийн дундаж (SILSO)", SSN[y - SSN0].toFixed(1)], ["Дундаж өргөрөг |φ|", Number.isFinite(c.lat) ? c.lat.toFixed(1) : "—", "°"]]; },
    busy: () => auto, snap: () => ({}), load() {},
  };
} };

/* ======================= m05 — Нарны спектрийн шинжилгээ (Фраунгоферын шугам, Доплерийн шилжилт) ======================= */
// [Фраунгоферын тэмдэг, элемент, λ₀ нм (агаарт), гүн, бүтэн өргөн (FWHM) нм, 1 = Дэлхийн агаарын шугам]
const FRL = [["K", "Ca II (кальци)", 393.366, 0.92, 0.30, 0], ["H", "Ca II (кальци)", 396.847, 0.90, 0.28, 0], ["h", "H I — Hδ (устөрөгч)", 410.174, 0.66, 0.06, 0], ["G", "Fe I (төмөр)", 430.790, 0.78, 0.05, 0], ["G′", "H I — Hγ (устөрөгч)", 434.047, 0.72, 0.07, 0],
  ["F", "H I — Hβ (устөрөгч)", 486.134, 0.80, 0.08, 0], ["b₂", "Mg I (магни)", 517.270, 0.86, 0.035, 0], ["b₁", "Mg I (магни)", 518.362, 0.88, 0.04, 0], ["E", "Fe I (төмөр)", 526.954, 0.80, 0.03, 0], ["D₂", "Na I (натри)", 588.995, 0.92, 0.03, 0], ["D₁", "Na I (натри)", 589.592, 0.90, 0.028, 0],
  ["Fe", "Fe I 630.2 (төмөр)", 630.250, 0.66, 0.014, 0], ["C", "H I — Hα (устөрөгч)", 656.281, 0.82, 0.12, 0], ["B", "O₂ — Дэлхийн агаар", 686.72, 0.62, 0.05, 1], ["A", "O₂ — Дэлхийн агаар", 759.37, 0.85, 0.08, 1]];
const FS_SPEC = `uniform vec3 uLn[NLN]; uniform float uTel[NLN]; uniform vec4 uWin; uniform float uVc; uniform float uCur; uniform float uForest; varying vec2 vUv;
vec3 wl2rgb(float w){ vec3 c; if (w < 440.0) c = vec3((440.0 - w) / 60.0, 0.0, 1.0); else if (w < 490.0) c = vec3(0.0, (w - 440.0) / 50.0, 1.0); else if (w < 510.0) c = vec3(0.0, 1.0, (510.0 - w) / 20.0); else if (w < 580.0) c = vec3((w - 510.0) / 70.0, 1.0, 0.0); else if (w < 645.0) c = vec3(1.0, (645.0 - w) / 65.0, 0.0); else c = vec3(1.0, 0.0, 0.0);
  float f = w < 420.0 ? 0.3 + 0.7 * (w - 380.0) / 40.0 : (w > 700.0 ? 0.3 + 0.7 * (780.0 - w) / 80.0 : 1.0); return c * clamp(f, 0.14, 1.0); }
void main(){ float w = uWin.x + vUv.x * uWin.y; float I = 1.0;
  for (int i = 0; i < NLN; i++) { vec3 l = uLn[i]; float wd = max(l.z * 0.6, uWin.w); float dx = (w - l.x * (1.0 + uVc * (1.0 - uTel[i]))) / wd; I *= 1.0 - l.y * exp(-dx * dx); }
  if (uForest > 0.0) { float q = w * uForest; float h = fract(sin(floor(q) * 91.7) * 43758.5453); float fr = fract(q) - 0.5; I *= 1.0 - 0.5 * smoothstep(0.72, 1.0, h) * exp(-fr * fr * 14.0) * h; }
  float pl = pow(502.0 / w, 5.0) * (exp(1.438777e7 / (502.0 * 5772.0)) - 1.0) / (exp(1.438777e7 / (w * 5772.0)) - 1.0);
  vec3 col = wl2rgb(w) * pl * I * 0.95;
  float e = min(vUv.y, 1.0 - vUv.y); if (abs(w - uCur) < uWin.y * 0.0016 && e < 0.16) col = vec3(0.55, 1.0, 1.0);
  gl_FragColor = vec4(col, 1.0);${SP.GLSL.END}}`;
const VEQ = 1.93, VGR = 0.636, CKM = 299792.458;   // экваторын синодик эргэлтийн хурд, таталцлын улаан шилжилт GM/(Rc) — км/с
MODES.m05 = { title: "Нарны спектрийн шинжилгээ", scene: { unit: 1e6, sky: { mw: 0.3 }, bloom: 0.6 }, make(S, X) {
  const T = S.T, R = RS, NLN = FRL.length, sun = sunBody(S, { corona: { size: 1.8, k: 0.05, rays: 0.3 }, gain: 0.85 }, 2), W0 = 380, WS = 390, PW = 3.3 * R, PH = 0.36 * R, Y1 = -1.44 * R, Y2 = -1.98 * R, HW = 0.12;
  const lnU = FRL.map((l) => new T.Vector3(l[2], l[3], l[4])), telU = FRL.map((l) => l[5]);
  const mk = (y, win, forest) => { const u = { uLn: { value: lnU }, uTel: { value: telU }, uWin: { value: new T.Vector4(win[0], win[1], 0, win[2]) }, uVc: { value: 0 }, uCur: { value: 0 }, uForest: { value: forest } };
    const m = new T.Mesh(new T.PlaneGeometry(PW, PH), new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS_SPEC, uniforms: u, defines: { NLN }, side: T.DoubleSide })); m.position.set(0, y, 0); S.root.add(m);
    const fr = S.line([[-PW / 2, y - PH / 2, 0], [PW / 2, y - PH / 2, 0], [PW / 2, y + PH / 2, 0], [-PW / 2, y + PH / 2, 0]], { color: "#8fb4e8", opacity: 0.7, closed: true }); return u; };
  const u1 = mk(Y1, [W0, WS, 0.55], 2.6), u2 = mk(Y2, [656.281 - HW, 2 * HW, 0], 0);
  const lx = (w) => -PW / 2 + PW * (w - W0) / WS;
  for (const [tx, w] of [["K H", 395.1], ["G", 431.5], ["F", 486.1], ["b E", 521.5], ["D", 589.3], ["C", 656.3], ["B", 686.7], ["A", 759.4]]) S.mark(new T.Vector3(lx(w), Y1 - PH / 2 - 0.15 * R, 0), tx, { color: "#cfe3ff" });
  S.mark(new T.Vector3(-PW / 2, Y1 + PH / 2 + 0.07 * R, 0), "380 нм", { color: "#b79cff" }); S.mark(new T.Vector3(PW / 2, Y1 + PH / 2 + 0.07 * R, 0), "770 нм", { color: "#ff8f8f" });
  const zv = new T.Vector3(0, Y2 - PH / 2 - 0.2 * R, 0), zmk = S.mark(() => zv, "", { color: "#b9fff2" }), sv = new T.Vector3(), smk = S.mark(() => sv, "", { color: "#9ff4ff" });
  const slit = S.line([[0, 0, 0], [0, 1, 0]], { color: "#7df9ff", opacity: 1 }), link = S.line([[0, 0, 0], [0, 1, 0]], { color: "#7df9ff", opacity: 0.28 });
  S.target({ k: "spec", n: "Спектрограф (спектрийн зурвас)", pos: [0, (Y1 + Y2) / 2, 0], r: 1.3 * R, dist: 2.2, dir: [0, 0, 1] });
  let pts = [], seen = new Set(), scan = 0, acc = 0, nrow = 0, lastTxt = "";
  const li = () => clamp(+X.p.ln | 0, 0, NLN - 1), xs = () => clamp(+X.p.x, -0.95, 0.95), vOf = (i, x) => (FRL[i][5] ? 0 : VEQ * x + VGR);
  function place() {
    const i = li(), l = FRL[i], x = xs(), z = Math.sqrt(1 - x * x) * R * 1.003, v = vOf(i, x);
    setLine(slit, [[x * R, -0.09 * R, z], [x * R, 0.09 * R, z]]); setLine(link, [[x * R, -0.09 * R, z], [0, Y1 + PH / 2, 0]]); sv.set(x * R, 0.14 * R, z);
    u1.uCur.value = l[2]; u2.uWin.value.x = l[2] - HW; u2.uCur.value = l[2]; u1.uVc.value = u2.uVc.value = VEQ * x / CKM + VGR / CKM;
    const tx = "Ангархай x = " + sgn(x, 2) + " R"; if (tx !== lastTxt) { lastTxt = tx; smk.set(tx); }
    zmk.set(l[0] + " · " + l[1] + " · λ₀ = " + l[2].toFixed(3) + " нм (цэнхэр тэмдэг) · цонх ±" + HW + " нм · Δλ = " + sgn(l[2] * v / CKM * 1000, 2) + " пм"); S.V.wake();
  }
  function record() {
    const i = li(), l = FRL[i], x = xs(), key = i + ":" + x.toFixed(2); if (seen.has(key)) return false; seen.add(key); nrow++;
    const lam = l[2] * (1 + vOf(i, x) / CKM) + (hash(i * 13.7 + x * 91 + 3) - 0.5) * 0.0003, dl = lam - l[2], vm = dl / l[2] * CKM;
    X.row([l[0], l[1], sgn(x, 2), l[2].toFixed(3), lam.toFixed(4), sgn(dl * 1000, 2), sgn(vm, 2)]); X.plot(l[5] ? 1 : 0, +x.toFixed(2), +vm.toFixed(3)); X.step(1); if (l[5]) X.step(4); else pts.push([x, vm]);
    const f = linfit(pts), span = pts.length ? Math.max(...pts.map((q) => q[0])) - Math.min(...pts.map((q) => q[0])) : 0; if (pts.length >= 3) X.step(2);
    if (f && pts.length >= 4 && span >= 1) { X.step(3); const Psyn = TAU * B.sun.r / f.a / 86400, Psid = 1 / (1 / Psyn + 1 / 365.256);
      X.result("Шугамын хурд дискийн дагуу шугаман өөрчлөгдөнө: зүүн ирмэг бидэн рүү ойртож (хөх шилжилт), баруун ирмэг холдоно (улаан шилжилт). Налуу нь экваторын эргэлтийн хурд <b>v = " + f.a.toFixed(2) + " км/с</b> → Дэлхийгээс харахад эргэх үе P = 2πR / v ≈ <b>" + Psyn.toFixed(1) + " хоног</b> (синодик), оддын хувьд ≈ " + Psid.toFixed(1) + " хоног. Дискийн төвд ч шугам <b>" + sgn(f.b, 2) + " км/с</b>-ээр улаан тийш шилжсэн нь Эйнштейний <b>таталцлын улаан шилжилт</b> GM/(Rc) = 0.636 км/с. O₂-ийн A, B зурвас огт шилждэггүй — тэд Нарных биш, Дэлхийн агаар мандлын шингээлт. Шугам бүр тодорхой элементийн «хурууны хээ»: Нарны агаар мандалд H, Ca, Na, Mg, Fe байгааг ингэж тогтоосон."); }
    return true;
  }
  return {
    goal: "Нарны гэрлийг спектрографаар задалж, тасралтгүй спектр дээрх бараан <b>Фраунгоферын шугамуудаар</b> Нарны агаар мандлын химийн найрлагыг тодорхойлно. Ангархайг дискийн зүүн ирмэгээс баруун ирмэг рүү шилжүүлэн шугамын <b>Доплерийн шилжилтийг</b> хэмжиж, Нарны эргэлтийн хурд, үеийг гаргана.",
    kit: ["Спектрографын ангархай (цэнхэр зураас) — дискийн экваторын дагуу шилжинэ", "Дээд зурвас: үзэгдэх спектр 380–770 нм, Фраунгоферын тэмдэглэгээ (K, H, G, F, b, E, D, C, B, A)", "Доод зурвас: сонгосон шугамын орчмын ±0.12 нм-ийн өндөр нарийвчлалтай спектр; цэнхэр тэмдэг — лабораторийн λ₀", "Долгионы уртын хэмжилт ±0.00015 нм (±0.07 км/с)"],
    theory: "Халуун, нягт фотосфер тасралтгүй (хар биеийн, T = 5 772 K) спектр цацруулна; Виний хуулиар оргил нь <b>λ<sub>max</sub> = 2.898×10⁶ нм·K / T ≈ 502 нм</b>. Дээрх сэрүүн хийн атомууд өөрийн шилжилтэд тохирох долгионыг шингээж бараан шугам үүсгэнэ (Кирхгофын хууль). Шугамын долгионы урт нь элементийг заана: Hα 656.281 нм, Na D 588.995 / 589.592 нм, Ca II K 393.366 нм …<br><b>Доплерийн шилжилт:</b> Δλ / λ₀ = v / c. Нарны экваторын хурд ≈ 2 км/с тул 600 нм-д Δλ ≈ ±0.004 нм (4 пм) л байна.<br>Экваторын дагуу харааны шугамын хурд: <b>v(x) = v<sub>экв</sub>·(x/R) + v<sub>тат</sub></b>; эргэх үе <b>P = 2πR / v<sub>экв</sub></b>.<br>Таталцлын улаан шилжилт: фотон Нарны таталцлын «худгаас» гарахдаа энергиэ алдана: <b>v<sub>тат</sub> = G·M / (R·c) = 0.636 км/с</b>.",
    safety: "Ангархайг экватор дээр, Нарны тэнхлэгийг харааны шугамд перпендикуляр гэж авсан. Грануляцийн конвекцийн хөх шилжилт (≈ −0.3 км/с), ирмэгийн эффектийг тооцоогүй. Дээд зурваст шугамуудыг харагдахуйц болгож өргөсгөсөн (бодит өргөн 0.01–0.3 нм), сул шугамын «ой» нь тойм дүрслэл. Доод зурваст өргөн, шилжилт бодит харьцаатай.",
    steps: ["Шугамаа сонго: дээд зурвас дээрх тэмдэг тухайн шугам руу шилжиж, доод зурваст томруулсан дүрс гарна. Аль элемент вэ?", "Ангархайг дискийн төвд (x = 0) тавьж «Хэмжих»: λ, Δλ, v бүртгэгдэнэ.", "Ангархайг зүүн (x < 0), баруун (x > 0) тийш шилжүүлж 4-өөс доошгүй цэг хэмж (эсвэл «Дискийг скан хийх»).", "v – x графикийн налуугаас эргэлтийн хурд, огтлолцлоос таталцлын улаан шилжилтийг унш.", "O₂-ийн A эсвэл B зурвасыг сонгож давт: яагаад шилжихгүй байна вэ?"],
    params: [{ k: "ln", n: "Шугам", opts: [12, 9, 10, 5, 6, 7, 8, 11, 3, 4, 2, 0, 1, 13, 14].map((i) => [i, FRL[i][0] + " — " + FRL[i][1] + ", " + FRL[i][2].toFixed(1) + " нм"]), v: 12 }, { k: "x", n: "Ангархайн байрлал x / R", min: -0.95, max: 0.95, step: 0.05, v: 0 }],
    actions: [{ k: "rec", n: "Хэмжих", pri: true, icon: "plus" }, { k: "scan", n: "Дискийг скан хийх", icon: "play" }],
    chart: { x: "x / R", y: "v, км/с", type: "scatter", fit: true, series: [{ n: "Нарны шугам", c: "#e11d48" }, { n: "O₂ (Дэлхийн агаар)", c: "#2563eb" }] },
    cols: ["Шугам", "Элемент", "x / R", "λ₀, нм", "λ хэмжсэн, нм", "Δλ, пм", "v, км/с"],
    reset() { pts = []; seen = new Set(); scan = 0; nrow = 0; lastTxt = ""; place(); S.frame({ focus: "sun", center: [0, -0.7 * R, 0], w: 3.6 * R, h: 3.75 * R, dir: [0, 0, 1] }, 0); },
    onParam(k) { place(); if (k === "ln") X.step(0); },
    onAction(k) { if (k === "rec") { if (!record()) X.note("Энэ шугамыг энэ байрлалд хэмжсэн. Ангархайг шилжүүл."); } else { scan = 1; acc = 0.35; } },
    tick(dt) { if (!scan) return; acc += dt; const q = [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9]; let g = 0; while (acc >= 0.35 && scan && g++ < 9) { acc -= 0.35; X.setParam("x", q[scan - 1]); place(); record(); scan++; if (scan > q.length) scan = 0; } },
    read() { const i = li(), l = FRL[i], x = xs(), v = vOf(i, x), f = linfit(pts); return [["Шугам", l[0] + " — " + l[1]], ["Лабораторийн λ₀", l[2].toFixed(3), "нм"], ["Харааны шугамын хурд", sgn(v, 2), "км/с"], ["Шилжилт Δλ", sgn(l[2] * v / CKM * 1000, 2), "пм"], ["Налуу (v экв.)", f && pts.length >= 3 ? f.a.toFixed(2) : "—", "км/с"], ["Огтлолцол (x = 0)", f && pts.length >= 3 ? sgn(f.b, 2) : "—", "км/с"]]; },
    busy: () => !!scan, snap: () => ({}), load() {},
  };
} };

/* ======================= m06 — Нарны гэрэлтэлт ба энерги (пиргелиометр, урвуу квадратын хууль) ======================= */
const LPL = { earth: 1, mercury: 1, venus: 1, mars: 1, jupiter: 1, saturn: 1, uranus: 1, neptune: 1 };
MODES.m06 = { title: "Нарны гэрэлтэлт ба энерги", scene: { unit: 1e9, sky: { mw: 0.45 }, fov: 60, bloom: 1.0 }, make(S, X) {
  const T = S.T, sun = sunBody(S, { r: RSU, corona: { size: 6, k: 0.45, rays: 0.7 }, gain: 1.0 }, 2), A = 1e-3, CTH = 0.020 * 385;   // шингээгч: 10 см², 20 г зэс (c = 385 Ж/(кг·K))
  const rings = [[0, 1, 0], [0, 0, 1], [0, 1, 1], [0, 1, -1]].map((n) => S.circle(1, { normal: n, color: "#5aa0ff", opacity: 0.3, n: 240 }));
  const dp = new T.Vector3(), dmk = S.mark(() => dp, "Пиргелиометр", { color: "#9ff4ff" }), dg = S.glow([0, 0, 0], { size: 1, color: "#9ff4ff", k: 1.4, fall: 2 });
  let pl = null, key = "", ms = null, seen = new Set(), data = [], Ls = [], lastCard = "", last = null;
  const dM = () => B[key].a * C.AU, Strue = () => C.Lsun / (4 * Math.PI * dM() * dM()), theta = () => 2 * Math.asin(B.sun.r * 1e3 / dM()) * R2D * 60;
  function card() {
    const dT = ms ? ms.dT * Math.min(1, ms.t / 3) : last && last.key === key ? last.dT : 0, tx = ms ? Math.min(ms.ex, ms.ex * ms.t / 3) : last && last.key === key ? last.ex : 0;
    const h = "<h5>Пиргелиометр · " + esc(B[key].n) + "</h5><table><tr><td>Шингээгчийн температур</td><td><b>" + (20 + dT).toFixed(3) + " °C</b></td></tr><tr><td>Өсөлт ΔT</td><td>" + dT.toFixed(3) + " K</td></tr><tr><td>Өртөлт t</td><td>" + tx.toFixed(0) + " с</td></tr>" +
      (last && last.key === key && !ms ? "<tr><td>S = C·ΔT / (A·t)</td><td><b>" + fmt.num(last.S, 4) + " Вт/м²</b></td></tr>" : "") + "</table><small>" + (ms ? "Хаалт нээлттэй — хэмжиж байна…" : "Хаалт хаалттай. A = 10 см², C = 7.7 Ж/K") + "</small>";
    if (h !== lastCard) { lastCard = h; S.card(h); }
  }
  function setPlanet() {
    const k = LPL[X.p.at] ? X.p.at : "earth"; if (!pl || k !== key) { if (pl) pl.remove(); key = k; const d = B[k].a * AUU; pl = S.planet(k, { r: B[k].r / 1e6, pos: [d, 0, 0] }); for (const c of rings) c.scale.setScalar(d); }
    const r = pl.r; dp.set(pl.pos.x - 2.4 * r, 1.5 * r, 1.4 * r); dg.position.copy(dp); dg.material.uniforms.uSize.value = 0.14 * r; ms = null;
    S.view({ focus: pl, pos: [2.9 * r, 0.7 * r, 5.4 * r], target: [-5.67 * r, 0.04 * r, 0.29 * r] }, 0); card();
  }
  function finish() {
    const m = ms; ms = null; const Sm = CTH * m.dT / (A * m.ex), d = dM(), Lm = 4 * Math.PI * d * d * Sm; last = { key, dT: m.dT, ex: m.ex, S: Sm };
    X.row([B[key].n, B[key].a.toFixed(3), m.ex, String(+m.dT.toPrecision(3)), fmt.num(Sm, 4), fmt.sci(Lm, 3), theta().toFixed(theta() < 10 ? 2 : 1)]); seen.add(key); X.step(2);
    if (m.dT >= 0.1) { data.push([+Math.log10(B[key].a).toFixed(4), +Math.log10(Sm).toFixed(4)]); X.plot(0, data[data.length - 1][0], data[data.length - 1][1]); Ls.push(Lm); }
    else X.note("ΔT = " + m.dT.toFixed(3) + " K нь термометрийн нарийвчлал (±0.005 K)-тай ойролцоо — өртөлтийг уртасгаж дахин хэмж.");
    card(); if (seen.size >= 2) X.step(3);
    if (seen.size >= 3 && Ls.length >= 3) { const Lm2 = Ls.reduce((a, b) => a + b, 0) / Ls.length, Te = Math.pow(Lm2 / (4 * Math.PI * C.Rsun * C.Rsun * C.sigma), 0.25), md = Lm2 / (C.c * C.c), f = linfit(data); X.step(4);
      X.result("Урсгал зайн квадратад урвуу буурна: lg S – lg d шулууны налуу <b>" + (f ? f.a.toFixed(2).replace("-", "−") : "−2") + " ≈ −2</b>. Иймд бүх зайд 4πd²·S ижил гарч байна — энэ нь Нарны <b>гэрэлтэлт L☉ ≈ " + fmt.sci(Lm2, 3) + " Вт</b> (жинхэнэ утга 3.828×10²⁶ Вт). Стефан–Больцманы хуулиар гадаргын температур T = (L / 4πR²σ)<sup>1/4</sup> ≈ <b>" + fmt.num(Te, 4) + " K</b>. Энэ энерги цөмийн нэгдлээс гарах тул Нар секунд тутам m = L/c² ≈ <b>" + fmt.sci(md, 3) + " кг</b> (≈ 4 сая тонн) массаа гэрэл болгон алдана; 10 тэрбум жилийн турш ч массынхаа ердөө 0.07%-ийг алдана. Дэлхий үүний хоёр тэрбумны нэгийг л хүлээн авдаг."); }
  }
  return {
    goal: "Нарны нийт цацруулах чадал — <b>гэрэлтэлт L☉</b>-ийг хэмжинэ. Пуйегийн пиргелиометрээр (нарны гэрэлд халах зэс шингээгч) гаригуудын тойрог зам дээр урсгал <b>S</b>-ийг хэмжиж, S ∝ 1/d² хуулийг шалган, L = 4πd²·S-ээс гэрэлтэлт, гадаргын температур, Нарны массын алдагдлыг тооцно.",
    kit: ["Пиргелиометр: харлуулсан зэс шингээгч (талбай A = 10 см², дулаан багтаамж C = 7.7 Ж/K), термометр ±0.005 K, хаалт", "Өртөлтийн хугацаа: 60 с, 600 с, 3 600 с", "Гаригуудын тойрог зам (Буд … Далайн ван) — бодит масштаб; цэнхэр тойргууд нь d радиустай бөмбөрцгийг заана", "Нарны харагдах өнцгийн диаметр хэмжигч"],
    theory: "Нар бүх чиглэлд жигд цацруулна. d зайд энэ чадал 4πd² талбайтай бөмбөрцөгт тархах тул нэгж талбайд ноогдох урсгал: <b>S = L / (4πd²)</b>. Дэлхийн зайд S = 1 361 Вт/м² — <b>нарны тогтмол</b>.<br>Пиргелиометр: хаалтыг t хугацаанд нээхэд шингээгч Q = S·A·t энерги авч ΔT-ээр хална: <b>S = C·ΔT / (A·t)</b>.<br>Гэрэлтэлтээс үр дүнтэй температур: <b>L = 4πR²·σ·T⁴</b> → T = 5 772 K (σ = 5.67×10⁻⁸ Вт/(м²·K⁴), R = 695 700 км).<br>Эйнштейний E = m·c²-аар Нарны массын алдагдал: <b>dm/dt = L / c²</b> ≈ 4.26×10⁹ кг/с. Устөрөгчийн нэгдэлд массын 0.7% нь энерги болдог тул цөм дэх түлш (массын ≈ 10%) ≈ 10 тэрбум жил хүрнэ.",
    safety: "Шингээгчийг төгс хар, дулаан алдагдалгүй гэж авсан (бодит багажид алдагдлыг сүүдэрт хөрөх хурдаар залруулдаг). Хэмжилтийг агаар мандлын гадна хийж байна; Дэлхийн гадарга дээр агаар мандал ≈ 25–30%-ийг сулруулна. Гаригийг тойрог замын дундаж зайд (их хагас тэнхлэг) байрлуулсан. Хэмжилтийн 3 секунд нь бодит өртөлтийг хурдасгаж үзүүлнэ.",
    steps: ["Гаригаа сонго: тэндээс Нар хэр том, хэр тод харагдаж байна вэ? Өнцгийн диаметрийг унш.", "«Хэмжих» товчоор хаалтыг нээж ΔT-г хэмж; S = C·ΔT/(A·t) хүснэгтэд гарна.", "Өөр 2–3 гариг дээр давт. Алсын гаригт ΔT хэт бага бол өртөлтийг 600 эсвэл 3 600 с болго.", "lg S – lg d графикийн налууг унш: урвуу квадратын хууль биелж байна уу?", "L = 4πd²·S бүх гариг дээр ижил гарч буйг хүснэгтээс шалга."],
    params: [{ k: "at", n: "Хэмжих газар", opts: [["earth", "Дэлхий (1.000 а.н.)"], ["mercury", "Буд (0.387 а.н.)"], ["venus", "Сугар (0.723 а.н.)"], ["mars", "Ангараг (1.524 а.н.)"], ["jupiter", "Бархасбадь (5.20 а.н.)"], ["saturn", "Санчир (9.54 а.н.)"], ["uranus", "Тэнгэрийн ван (19.2 а.н.)"], ["neptune", "Далайн ван (30.1 а.н.)"]], v: "earth" },
      { k: "ex", n: "Өртөлтийн хугацаа", opts: [[60, "60 с"], [600, "600 с (10 мин)"], [3600, "3 600 с (1 цаг)"]], v: 60 }, { k: "sph", n: "d радиустай бөмбөрцөг", bool: true, v: true }],
    actions: [{ k: "meas", n: "Хэмжих", pri: true, icon: "plus" }, { k: "sun", n: "Нар руу харах / буцах", icon: "eye" }],
    chart: { x: "lg d (а.н.)", y: "lg S (Вт/м²)", type: "scatter", fit: true, series: [{ n: "Нарны урсгал", c: "#e11d48" }] },
    cols: ["Газар", "d, а.н.", "t, с", "ΔT, K", "S, Вт/м²", "L = 4πd²S, Вт", "Нарны диаметр, ′"],
    reset() { ms = null; seen = new Set(); data = []; Ls = []; last = null; lastCard = ""; for (const c of rings) c.visible = X.p.sph !== false; setPlanet(); },
    onParam(k, v) { if (k === "at") { setPlanet(); X.step(0); } else if (k === "sph") { for (const c of rings) c.visible = !!v; S.V.wake(); } },
    onAction(k) {
      if (k === "sun") { const r = pl.r; if (S.nav.focus === pl) S.frame({ focus: "sun", center: [0, 0, 0], w: 3.2 * RSU, h: 2.6 * RSU, dir: [1, 0.12, 0.5] }, 0); else S.view({ focus: pl, pos: [2.9 * r, 0.7 * r, 5.4 * r], target: [-5.67 * r, 0.04 * r, 0.29 * r] }, 0); return; }
      if (ms) return; const ex = +X.p.ex || 60, dT = Strue() * A * ex / CTH; if (dT > 150) { X.note("Шингээгч хэт хална (ΔT > 150 K) — өртөлтийн хугацааг богиносго."); return; }
      ms = { t: 0, ex, dT: Math.max(0, dT + (hash(seen.size * 9.1 + ex * 0.01 + B[key].a * 3 + data.length) - 0.5) * 0.01) }; X.step(1);
    },
    tick(dt) { if (!ms) return; ms.t += dt; if (ms.t >= 3) finish(); else card(); },
    read() { return [["Газар", B[key].n + ", d = " + B[key].a.toFixed(3), "а.н."], ["Нар хүртэл", fmt.num(B[key].a * AUU, 4), "сая км"], ["Нарны харагдах диаметр", theta() >= 10 ? theta().toFixed(1) + "′" : theta().toFixed(2) + "′ = " + (theta() * 60).toFixed(0) + "″"], ["Гэрэл ирэх хугацаа", fmt.time(dM() / C.c)], ["Сүүлийн S", last ? fmt.num(last.S, 4) : "—", "Вт/м²"], ["Дундаж L☉", Ls.length ? fmt.sci(Ls.reduce((a, b) => a + b, 0) / Ls.length, 3) : "—", "Вт"]]; },
    busy: () => !!ms, snap: () => ({}), load() {},
  };
} };

/* ======================= m07 — Нарны эрчим хүчний өөрчлөлт (TSI: толбоны харанхуйлал, бамбарын гэрэлтүүлэлт) ======================= */
// Фотометрийн индекс: толбо ΔS/S = −α·A_s·μ(3μ+2)/2 (α = 0.32, A — хагас бөмбөрцгийн хэсэг), бамбар ΔS/S = +A_f·μ(3μ+2)/2·[0.005 + 0.03·(1/μ − 1)]
const TSI0 = 1361, OMSYN = 13.2;   // Вт/м²; идэвхтэй өргөрөгийн синодик эргэлт °/хоног
MODES.m07 = { title: "Нарны эрчим хүчний өөрчлөлт", scene: { unit: 1e6, sky: { mw: 0.35 }, bloom: 0.7, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = RS, sun = sunBody(S, { corona: { size: 2.2, k: 0.07, rays: 0.3 }, gain: 0.85 }, 3), sf = sun.sf, gp = new T.Vector3(), dv = new T.Vector3(), LON0 = -100;
  const gmk = S.mark(() => (mu0() > 0.03 ? gp : null), "", { color: "#e8fbff" }), tg = S.target({ k: "ar", n: "Идэвхтэй муж (толбо + бамбар)", pos: gp, r: 60, dist: 5 });
  let t = 0, run = null, nrow = 0, lastCard = "", lastTxt = "", zoomed = false;
  const lon = () => { let l = (LON0 + OMSYN * t) % 360; if (l > 180) l -= 360; return l; }, lat = () => +X.p.lat || 0, As = () => +X.p.As * 1e-6, Af = () => As() * (+X.p.ratio || 0);
  const muAt = (dl) => Math.cos(lat() * D2R) * Math.cos((lon() + dl) * D2R), mu0 = () => muAt(0), W = (m) => m * (3 * m + 2) / 2;
  function dS() {   // [нийт, толбо, бамбар] — харьцангуй өөрчлөлт
    const a = As(), r1 = Math.sqrt(1.2 * a), sep = r1 * 2.5 * R2D, m1 = Math.max(0, muAt(sep * 0.5)), m2 = Math.max(0, muAt(-sep * 0.5)), sp = -0.32 * a * (0.6 * W(m1) + 0.4 * W(m2));
    const rf = Math.sqrt(2 * Af()), m = mu0(), vis = ss(-rf * 0.8, rf * 0.8 + 1e-6, m), me = Math.max(m, 0.08), fc = Af() * vis * W(me) * (0.005 + 0.03 * (1 / me - 1));
    return [sp + fc, sp, fc];
  }
  function place() {
    const a = As(), r1 = Math.sqrt(1.2 * a), r2 = Math.sqrt(0.8 * a), sep = r1 * 2.5, la = lat() * D2R, spin = OMSYN * t * D2R, o = (dl) => dv.set(Math.cos(la) * Math.sin(LON0 * D2R + dl), Math.sin(la), Math.cos(la) * Math.cos(LON0 * D2R + dl));
    sun.spin(spin); sun.spot(0, o(sep * 0.5), r1, 1); sun.spot(1, o(-sep * 0.5), r2, -1); o(0); sf.uFacC.value.set(dv.x, dv.y, dv.z, Math.sqrt(2 * Af())); const lw = lon() * D2R; gp.set(Math.cos(la) * Math.sin(lw), Math.sin(la), Math.cos(la) * Math.cos(lw)).multiplyScalar(R * 1.01);
    const tx = "Идэвхтэй муж · μ = " + Math.max(0, mu0()).toFixed(2); if (tx !== lastTxt) { lastTxt = tx; gmk.set(tx); }
  }
  function band() { const ca = X.p.band === "cak"; sf.uTint.value.set(ca ? 0.5 : 1.0, ca ? 0.42 : 0.62, ca ? 1.0 : 0.22); sf.uFacK.value = ca ? 5 : 1.5; sf.uLD.value.set(ca ? 0.75 : 0.93, ca ? 0 : -0.23); sun.u.uGain.value = ca ? 0.6 : 0.85; S.V.wake(); }
  function card() { const d = dS(), v = TSI0 * (1 + d[0]) + (run ? run.nz : 0), h = "<h5>Радиометр (TSI)</h5><table><tr><td>Нийт урсгал</td><td><b>" + v.toFixed(2) + " Вт/м²</b></td></tr><tr><td>Толбо</td><td>" + sgn(TSI0 * d[1], 2) + "</td></tr><tr><td>Бамбар</td><td>" + sgn(TSI0 * d[2], 2) + "</td></tr></table><small>Тайван Нар: 1 361.00 Вт/м²</small>"; if (h !== lastCard) { lastCard = h; S.card(h); } }
  function finish() {
    const r = run; run = null; nrow++; const net = r.sum * 0.25;
    X.row([X.p.As, X.p.ratio, lat(), sgn(r.min, 2), sgn(r.min / TSI0 * 100, 3), sgn(r.max, 2), sgn(net, 2), net > 0.05 ? "гэрэлтүүлсэн" : net < -0.05 ? "харанхуйлсан" : "тэнцсэн"]); X.step(2); if (nrow >= 2) X.step(3);
    X.note("Дамжилт дууслаа: хамгийн их уналт " + sgn(r.min, 2) + " Вт/м² (" + sgn(r.min / TSI0 * 100, 2) + "%), 15 хоногийн нийлбэр " + sgn(net, 2) + " Вт/м²·хоног.");
    if (nrow >= 3) { X.step(4); X.result("Том толбо дискийн төвөөр өнгөрөхөд Нарны нийт цацраг (TSI) <b>0.1–0.3%</b>-иар буурдаг (2003 оны 10-р сард −0.34%). Харин толбыг тойрсон <b>бамбар</b> (facula) фотосферээс халуун бөгөөд ирмэг орчимд тод харагдах тул муж диск рүү орох, гарах үед TSI-г өсгөнө — муруйн хоёр «мөр». Бамбарын талбай толбоныхоос ≈ 15–20 дахин их, бас удаан оршдог тул идэвхжлийн максимумд Нар дунджаар <b>≈ 0.1% (1.4 Вт/м²) илүү тод</b> байдаг. Энэ бага хэлбэлзэл Дэлхийн уур амьсгалд 0.1 °C орчим л нөлөөлнө — сүүлийн үеийн дулаарлыг тайлбарлаж чадахгүй."); }
  }
  return {
    goal: "Нарны «тогтмол» үнэндээ тогтмол биш: толбо, бамбар нь Нарны нийт цацраг <b>(TSI ≈ 1 361 Вт/м²)</b>-ийг мянганы хэдэн хувиар өөрчилдөг. Идэвхтэй мужийг дискээр дамжуулан өнгөрүүлж, хиймэл дагуулын радиометрийн муруйг бүртгэн, <b>толбоны харанхуйлал</b> ба <b>бамбарын гэрэлтүүлэлт</b> аль нь давамгайлахыг хэмжинэ.",
    kit: ["Сансрын радиометр (SORCE/TIM маягийн): TSI-г ±0.02 Вт/м² нарийвчлалтай, 6 цаг тутам", "Идэвхтэй муж: хос толбо (талбай — хагас бөмбөрцгийн саяны хэсгээр), түүнийг тойрсон бамбарын талбай", "Шүүлтүүр: цагаан гэрэл / Ca II K 393 нм (бамбар тод харагдана)", "ΔS(t) график: нийт, толбоны, бамбарын хувь нэмэр"],
    theory: "Толбоны сүүдэр ≈ 4 000 K, фотосфер 5 772 K тул толбоны гэрэлтэлт ≈ 3 дахин бага (дундаж ялгаа α ≈ 0.32). Дискийн төвөөс μ = cos θ байрлалд орших A<sub>s</sub> талбайтай толбо: <b>ΔS/S = −α·A<sub>s</sub>·μ·(3μ + 2)/2</b> — μ нь проекц, (3μ + 2) нь ирмэгийн харанхуйллыг тооцно.<br>Бамбар — жижиг соронзон хоолойнуудын тод «хана»; төвд бараг харагдахгүй, ирмэг рүү тодорно: ялгаа <b>C<sub>f</sub>(μ) ≈ 0.005 + 0.03·(1/μ − 1)</b>, ΔS/S = +A<sub>f</sub>·μ·(3μ + 2)/2·C<sub>f</sub>.<br>Нар ≈ 27 хоногт (Дэлхийгээс харахад) нэг эргэх тул муж дискийг ≈ 13.6 хоногт туулна.<br>11 жилийн мөчлөгийн далайц: TSI ≈ 1 360.5 (минимум) … 1 361.9 Вт/м² (максимум), өөрөөр хэлбэл ≈ 0.1%. Хэт ягаан цацраг харин хэдэн арван хувиар өөрчлөгддөг.",
    safety: "Толбо, бамбарын талбайг дамжилтын турш өөрчлөгдөхгүй гэж авсан (бодит толбо хоногоор, бамбар сараар задарна). Бамбарын ялгааны томьёо нь эмпирик ойролцоолол. Зураг дээр бамбарын тодролыг харагдахуйц болгож бага зэрэг өсгөсөн; радиометрийн тоо бодит харьцаатай. Радиометрийн шуугиан ±0.02 Вт/м².",
    steps: ["Идэвхтэй муж дискээр шилжихэд радиометрийн заалт өөрчлөгдөхийг ажигла; Ca II K шүүлтүүрээр бамбарыг хар.", "«Дамжилтыг хэмжих» товчийг дар: муж зүүн ирмэгээс орж баруун ирмэгээр гартал ΔS(t) бүртгэгдэнэ.", "Муруйгаас төв дэх уналт ба ирмэг дэх өсөлтийг (хоёр «мөр») унш.", "Бамбар/толбоны талбайн харьцааг 0 болон 25 болгож давт: нийлбэр нөлөө хэзээ эерэг болох вэ?", "Толбоны талбайг өөрчилж уналтын гүн талбайд шууд пропорциональ эсэхийг шалга."],
    params: [{ k: "As", n: "Толбоны талбай A", u: "сая⁻¹ х.б.", min: 500, max: 5000, step: 250, v: 2500 }, { k: "ratio", n: "Бамбар / толбоны талбай", min: 0, max: 30, step: 1, v: 16 }, { k: "lat", n: "Өргөрөг", u: "°", min: 0, max: 40, step: 2, v: 12 },
      { k: "band", n: "Шүүлтүүр", opts: [["wl", "Цагаан гэрэл"], ["cak", "Ca II K 393 нм"]], v: "wl" }, { k: "rate", n: "Цагийн хурд", opts: [[2, "2 хоног/с"], [1, "1 хоног/с"], [0.25, "6 цаг/с"], [4, "4 хоног/с"]], v: 2 }],
    actions: [{ k: "run", n: "Дамжилтыг хэмжих", pri: true, icon: "timer" }, { k: "zoom", n: "Муж руу ойртох / бүтэн диск", icon: "eye" }],
    chart: { x: "t, хоног", y: "ΔS, Вт/м²", type: "line", series: [{ n: "Нийт (радиометр)", c: "#e11d48" }, { n: "Толбо", c: "#475569" }, { n: "Бамбар", c: "#f59e0b" }] },
    cols: ["A, сая⁻¹", "Бамбар/толбо", "φ, °", "Уналт, Вт/м²", "Уналт, %", "Өсөлт, Вт/м²", "∫ΔS dt, Вт/м²·хоног", "Нийт нөлөө"],
    reset() { t = 5.2; run = null; nrow = 0; lastCard = lastTxt = ""; zoomed = false; S.clock.text = () => (run ? "Дамжилт: " + (t - run.t0).toFixed(1) + " хоног" : "Ажиглалт · " + t.toFixed(1) + " хоног"); band(); place(); card(); S.frame({ focus: "sun", center: [0, 0, 0], w: 2.5 * R, h: 2.3 * R, dir: [0, 0, 1] }, 0); },
    onParam(k) { if (k === "band") { band(); X.step(0); } else if (k !== "rate") { place(); card(); } },
    onAction(k) {
      if (k === "zoom") { zoomed = !zoomed; if (zoomed && mu0() > 0.15) S.goto(tg, { sec: 2 }); else { zoomed = false; S.frame({ focus: "sun", center: [0, 0, 0], w: 2.5 * R, h: 2.3 * R, dir: [0, 0, 1] }, 1.2); } return; }
      if (run) { X.note("Дамжилтын хэмжилт үргэлжилж байна."); return; } t = 0; run = { t0: 0, last: -1, min: 0, max: 0, sum: 0, nz: 0 }; X.plotClear(); X.step(1); if ((+X.p.rate || 2) < 1) X.setParam("rate", 2);
    },
    tick(dt) {
      let rem = dt * (+X.p.rate || 2), g = 0;
      while (rem > 1e-9 && g++ < 4000) { const h = Math.min(rem, 0.05); rem -= h; t += h;
        if (run) { const k = Math.floor((t - run.t0) / 0.25); while (run && run.last < k) { run.last++; const ts = run.last * 0.25, t1 = t; t = run.t0 + ts; const d = dS(); t = t1; run.nz = (hash(run.last * 5.3 + nrow * 17) - 0.5) * 0.04; const v = TSI0 * d[0] + run.nz;
            X.plot(0, ts, +v.toFixed(3)); X.plot(1, ts, +(TSI0 * d[1]).toFixed(3)); X.plot(2, ts, +(TSI0 * d[2]).toFixed(3)); run.min = Math.min(run.min, v); run.max = Math.max(run.max, v); run.sum += TSI0 * d[0]; if (ts >= 200 / OMSYN) finish(); } } }
      place(); card(); S.V.wake();
    },
    read() { const d = dS(); return [["TSI", (TSI0 * (1 + d[0])).toFixed(2), "Вт/м²"], ["Өөрчлөлт ΔS/S", sgn(d[0] * 100, 3), "%"], ["Толбоны хувь нэмэр", sgn(TSI0 * d[1], 2), "Вт/м²"], ["Бамбарын хувь нэмэр", sgn(TSI0 * d[2], 2), "Вт/м²"], ["Мужийн байрлал μ = cos θ", mu0() > 0 ? mu0().toFixed(2) : "ар талд"], ["Төв голдлоос", Math.abs(lon()) < 90 ? sgn(lon(), 0) + "°" : "—"]]; },
    busy: () => !!run, snap: () => ({}), load() {},
  };
} };

/* ======================= m08 — Нарны Дэлхийн соронзон оронд үзүүлэх нөлөө (геосоронзон шуурга: Dst, туйлын туяаны цагираг) ======================= */
// Соронзон мандлын хилийн (магнитопаузын) туршилт — lab-sim-plt.js m08; энд шуурганы үеийн цагираг гүйдэл (Dst) ба туйлын туяаны цагиргийн тэлэлтийг хэмжинэ.
// Dst-ийн загвар — O'Brien & McPherron (2000, JGR 105, 7707): dDst*/dt = Q − Dst*/τ, Q = −4.4·(E_y − 0.49) нТл/ц (E_y = v·B_s, мВ/м), τ = 2.40·exp(9.74 / (4.69 + E_y)) ц,
//   Dst = Dst* + 7.26·√P − 11 (P — нПа). Цагираг гүйдлийн энерги — Десслер–Паркер–Скопке: E ≈ 4.0×10¹³ Ж/нТл. Орох чадал — Акасофугийн ε = (4π/μ₀)·v·B²·sin⁴(θ/2)·l₀², l₀ = 7 R⊕.
// Туяаны цагиргийн экватор талын хил (геосоронзон өргөрөг) Λ ≈ 66.5° − 2.04°·Kp — NOAA SWPC-ийн Kp–өргөргийн хүснэгт. Геосоронзон туйл 80.65° х.ө., 72.68° б.у. (IGRF-13, 2020).
// Бодит шуурганы хамгийн бага Dst — WDC Kyoto (2015-03-17: −234; 2003-11-20: −422; 2024-05-11: −412 (урьдчилсан); 1989-03-14: −589 нТл). Шуурга тус бүрийн v, n, Bz, үргэлжлэх хугацаа —
//   ACE/Wind-ийн хэмжилтийн гол үеийн дундаж, ой санамжаас тоймлосон — ойролцоо.
const RE = 6.371;   // Дэлхийн радиус, 1000 км
const dynP = (n, v) => 1.6726e-6 * n * v * v;   // нПа (n см⁻³, v км/с)
const GM_POLE = [80.65, -72.68], AUR_H = 11.5;   // AUR_H: 250 км өндрийн туяа тэнгэрийн хаяанаас 5° дээр харагдах төв өнцөг, °
const GS_CITY = [["ub", "Улаанбаатар", 47.92, 106.92], ["tromso", "Тромсё (Норвеги)", 69.65, 18.96], ["yakutsk", "Якутск", 62.03, 129.73], ["moscow", "Москва", 55.75, 37.62], ["edmonton", "Эдмонтон (Канад)", 53.55, -113.49], ["beijing", "Бээжин", 39.90, 116.41]];
const GS_STORM = { custom: null, s2015: { n: "2015.03.17", v: 600, nn: 12, bz: -18, dur: 12, dst: -234, kp: "8−" }, s2003: { n: "2003.11.20", v: 650, nn: 12, bz: -45, dur: 9, dst: -422, kp: "9−" }, s2024: { n: "2024.05.10–11", v: 750, nn: 20, bz: -40, dur: 10, dst: -412, kp: "9" } };
const gsQ = (ey) => (ey > 0.49 ? -4.4 * (ey - 0.49) : 0), gsTau = (ey) => 2.4 * Math.exp(9.74 / (4.69 + ey));
const gsLL = (lat, lon) => [Math.cos(lat * D2R) * Math.cos(lon * D2R), Math.sin(lat * D2R), -Math.cos(lat * D2R) * Math.sin(lon * D2R)];   // биеийн координат (kit-ийн зураглал: 0° уртраг +X)
const gsMagLat = (lat, lon) => { const a = gsLL(lat, lon), p = gsLL(GM_POLE[0], GM_POLE[1]); return Math.asin(clamp(a[0] * p[0] + a[1] * p[1] + a[2] * p[2], -1, 1)) * R2D; };
const VS_AUR = `uniform vec3 uAx; uniform vec3 uB1; uniform vec3 uB2; uniform vec2 uCo; uniform vec2 uH; uniform float uKind; uniform float uT; varying vec2 vQ; varying vec3 vP; varying vec3 vNv; varying vec3 vC; varying float vR;
void main(){ float ph = position.x * 6.2831853; float co; float rr;
  if (uKind < 0.5) { co = mix(uCo.x, uCo.y, position.y); rr = uH.x; } else { co = mix(uCo.x, uCo.y, uKind > 1.5 ? 0.8 : 0.45) + 0.012 * sin(ph * 9.0 + uT * 0.3 + uKind * 2.0); rr = mix(uH.x, uH.y, position.y); }
  vec3 n = uAx * cos(co) + (uB1 * cos(ph) + uB2 * sin(ph)) * sin(co);
  vec4 mv = modelViewMatrix * vec4(n * rr, 1.0); vP = mv.xyz; vNv = normalize(normalMatrix * n); vC = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vR = length((modelViewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz); vQ = position.xy; gl_Position = projectionMatrix * mv; }`;
const FS_AUR = `uniform vec3 uSun; uniform float uT; uniform float uI; uniform float uKind; uniform float uRed; varying vec2 vQ; varying vec3 vP; varying vec3 vNv; varying vec3 vC; varying float vR;
void main(){ vec3 d = normalize(vP); float ts = dot(vC, d); float c2 = dot(vC, vC) - ts * ts; float R2 = vR * vR; if (ts > 0.0 && c2 < R2 && ts - sqrt(R2 - c2) < length(vP) - vR * 0.006) discard;   // Дэлхийн ард орсон хэсэг
  float night = 0.2 + 0.8 * smoothstep(0.3, -0.15, dot(normalize(vNv), normalize(uSun - vP)));
  float ph = vQ.x * 6.2831853; float ray = 0.55 + 0.45 * sin(ph * 61.0 + 2.6 * sin(ph * 13.0 + uT * 0.6) + uT * 0.9); ray *= 0.75 + 0.25 * sin(ph * 7.0 - uT * 0.35);
  vec3 col; float a;
  if (uKind < 0.5) { a = pow(sin(3.14159 * vQ.y), 1.3) * (0.5 + 0.5 * ray); col = mix(vec3(0.12, 1.0, 0.42), vec3(1.0, 0.2, 0.32), uRed * smoothstep(0.5, 1.0, vQ.y)); }
  else { a = ray * (1.0 - vQ.y) * (0.3 + 0.7 * smoothstep(0.0, 0.12, vQ.y)) * 0.8; col = mix(vec3(0.18, 1.0, 0.5), vec3(1.0, 0.18, 0.36), smoothstep(0.3, 0.95, vQ.y) * (0.35 + 0.65 * uRed)); }
  gl_FragColor = vec4(col * a * night * uI, 1.0);${SP.GLSL.END}}`;
const VS_RC = `attribute vec4 aQ; uniform float uT; uniform float uR; varying float vA; void main(){ float an = aQ.y * 6.2831853 - uT * 0.22 / aQ.x; vec4 mv = modelViewMatrix * vec4(aQ.x * uR * cos(an), aQ.z * uR, aQ.x * uR * sin(an), 1.0); vA = aQ.w; gl_Position = projectionMatrix * mv; gl_PointSize = 2.8; }`;
MODES.m08 = { title: "Нарны дэлхийн соронзон оронд үзүүлэх нөлөө", scene: { unit: 1e6, sky: { mw: 0.4 }, bloom: 0.9, nearMax: 2, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, earth = S.planet("earth", { r: RE, pos: [0, 0, 0], label: false }); S.star({ k: "sun", n: "Нар", r: 695.7, pos: [-149600, 0, 0], temp: 5772, spots: 0.3 });
  const pole = new T.Vector3(...gsLL(GM_POLE[0], GM_POLE[1])), b1 = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), pole).normalize(), b2 = new T.Vector3().crossVectors(pole, b1).normalize(), poleS = pole.clone().negate();
  // ---- туйлын туяа: гадаргын тууз (kind 0) + босоо хөшиг (kind 1, 2), хойд ба өмнөд цагираг; Дэлхийтэй хамт эргэнэ (геосоронзон туйлд төвлөрсөн)
  const NU = S.lo ? 120 : 220, NV = 5, gp = new Float32Array((NU + 1) * (NV + 1) * 3), gi = []; { let q = 0; for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { gp[q++] = i / NU; gp[q++] = j / NV; gp[q++] = 0; }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1; gi.push(a, b, a + 1, b, b + 1, a + 1); } }
  const ag = new T.BufferGeometry(); ag.setAttribute("position", new T.BufferAttribute(gp, 3)); ag.setIndex(gi);
  const auT = { value: 0 }, auI = { value: 1 }, auRed = { value: 0 }, auCo = { value: new T.Vector2(0.3, 0.4) }, auH = { value: new T.Vector2(1.017, 1.07) };
  const aur = []; for (const ax of [pole, poleS]) for (const kind of [0, 1, 2]) { const m = new T.Mesh(ag, new T.ShaderMaterial({ vertexShader: VS_AUR, fragmentShader: FS_AUR, transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, side: T.DoubleSide,
    uniforms: { uAx: { value: ax }, uB1: { value: b1 }, uB2: { value: b2 }, uCo: auCo, uH: auH, uKind: { value: kind }, uT: auT, uI: auI, uRed: auRed, uSun: { value: new T.Vector3() } } })); m.frustumCulled = false; m.renderOrder = 8; S.lit(m); earth.mesh.add(m); aur.push(m); }
  // ---- цагираг гүйдэл: L = 2.5–5 R⊕ дэх ионууд баруун тийш дрейфлэнэ (экваторын хавтгайд — диполийн 9.4° хазайлтыг тооцоогүй)
  const NR = S.lo ? 2600 : 7000, rq = SP.rng(515), rA = new Float32Array(NR * 4); for (let i = 0; i < NR; i++) { const Lv = clamp(3.5 + 0.55 * SP.gauss(rq), 2.3, 5.2); rA[i * 4] = Lv; rA[i * 4 + 1] = rq(); rA[i * 4 + 2] = SP.gauss(rq) * 0.13 * Lv / 3; rA[i * 4 + 3] = 0.5 + 0.5 * rq(); }
  const rg = new T.BufferGeometry(); rg.setAttribute("position", new T.BufferAttribute(new Float32Array(NR * 3), 3)); rg.setAttribute("aQ", new T.BufferAttribute(rA, 4));
  const ru = { uT: auT, uR: { value: RE }, uCol: { value: new T.Vector3(1.0, 0.42, 0.2) }, uGain: { value: 0.2 } };
  const rc = new T.Points(rg, new T.ShaderMaterial({ vertexShader: VS_RC, fragmentShader: FS_PARK, uniforms: ru, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); rc.frustumCulled = false; rc.renderOrder = 6; earth.tiltG.add(rc);
  // ---- хот: тэмдэг, туяа харагдах хүрээ (AUR_H° радиустай тойрог), геосоронзон туйл
  const dot = new T.Mesh(new T.SphereGeometry(0.014, 12, 8), new T.MeshBasicMaterial({ color: S.col("#7df9ff") })); earth.mesh.add(dot);
  const hor = S.circle(1, { parent: earth.mesh, color: "#7df9ff", opacity: 0.9, n: 96 }), pdot = new T.Mesh(new T.SphereGeometry(0.012, 10, 8), new T.MeshBasicMaterial({ color: S.col("#fca5a5") })); pdot.position.copy(pole).multiplyScalar(1.004); earth.mesh.add(pdot);
  const cW = new T.Vector3(), pW = new T.Vector3(), cL = new T.Vector3(), Yv = new T.Vector3(0, 1, 0), tv = new T.Vector3(), cam = new T.Vector3(), aF = new T.Vector3(), aTo = new T.Vector3(), bzP = new T.Vector3(-3.3 * RE, 0, 0);
  const toW = (loc, out) => out.copy(loc).applyAxisAngle(Yv, earth.mesh.rotation.y).applyQuaternion(earth.tiltG.quaternion).multiplyScalar(RE * 1.01);   // биеийн координат → орчлонгийн координат
  const cmk = S.mark(() => cW, "", { color: "#9ff4ff" }), pmk = S.mark(() => pW, "Геосоронзон туйл", { color: "#fca5a5" }), bmk = S.mark(() => bzP, "", { color: "#fde68a" });
  const arr = S.arrow([bzP.x, 0, 0], [bzP.x, RE, 0], { color: "#fde68a", width: 0.14, head: 3 });
  let city = GS_CITY[0], mlat = 0, tH = 0, spin0 = 0, run = null, dstS = 0, kpD = 3, cur = null, rows = 0, nSt = 0, seen = new Set(), vis = [], lastC = "", lastB = "", acc = 0;
  const stormKey = () => (GS_STORM[X.p.storm] ? X.p.storm : "custom");
  const eff = () => (run && run.t >= run.dur ? { v: 420, n: 5, bz: 2 } : { v: +X.p.v, n: +X.p.n, bz: +X.p.bz });
  const bound = (kp) => 66.5 - 2.04 * kp;
  const seeOf = (kp) => { const L = bound(kp), a = Math.abs(mlat); return a >= L ? 2 : a >= L - AUR_H ? 1 : 0; }, SEE = ["харагдахгүй", "хойд тэнгэрийн хаяанд", "орой дээр"];
  function setCity() {
    city = GS_CITY.find((c) => c[0] === X.p.city) || GS_CITY[0]; mlat = gsMagLat(city[2], city[3]); cL.set(...gsLL(city[2], city[3])); dot.position.copy(cL).multiplyScalar(1.004);
    const ps = AUR_H * D2R; hor.scale.setScalar(Math.sin(ps) * 1.006); hor.position.copy(cL).multiplyScalar(Math.cos(ps) * 1.006); hor.quaternion.setFromUnitVectors(Yv, cL);
    // хотыг шөнийн тал руу (камерын өмнө) эргүүлнэ
    const g = camDir().multiplyScalar(0.8).add(tv.set(1, 0, 0)).normalize(); let best = -2, ba = 0; for (let i = 0; i < 360; i++) { const a = i * D2R, d = tv.copy(cL).applyAxisAngle(Yv, a).applyQuaternion(earth.tiltG.quaternion).dot(g); if (d > best) { best = d; ba = a; } } spin0 = ba - TAU * tH / 23.934; lastC = "";
  }
  function apply() {
    const e = eff(), ey = eyOf(e.v, e.bz), kp = kpEst(e.v, e.n, e.bz), P = dynP(e.n, e.v); if (!run) kpD = kp;
    const dst = dstS + 7.26 * Math.sqrt(P) - 11, th = e.bz < 0 ? 1 : 0, eps = 1e7 * e.v * 1e3 * Math.pow(Math.abs(e.bz) * 1e-9, 2) * th * Math.pow(7 * 6.371e6, 2);   // Вт
    cur = { ...e, ey, kp, P, dst, eps, L: bound(kpD), see: seeOf(kpD) };
    const co = (90 - cur.L) * D2R, wd = (3.5 + 0.55 * kpD) * D2R; auCo.value.set(Math.max(co - wd, 0.05), co); auI.value = clamp(0.35 + kpD / 9 * 0.6, 0.35, 0.95) * (S.q === "hi" ? 0.8 : 1.1); auRed.value = clamp((kpD - 5) / 4, 0, 1); auH.value.y = 1.05 + 0.03 * kpD / 9;
    ru.uGain.value = clamp(0.1 + Math.abs(Math.min(dstS, 0)) / 300, 0.1, 1.5) * (S.q === "hi" ? 0.7 : 1);
    const len = RE * clamp(0.35 + Math.abs(e.bz) / 22, 0.35, 2.6) * (e.bz < 0 ? -1 : 1); aF.set(bzP.x, -len / 2, 0); aTo.set(bzP.x, len / 2, 0); arr.set(aF, aTo);
    const bt = "Гариг хоорондын орон Bz = " + sgn(e.bz, 0) + " нТл (" + (e.bz < 0 ? "өмнө зүг — холбогдоно" : "хойд зүг — хаалттай") + ")"; if (bt !== lastB) { lastB = bt; bmk.set(bt); }
    const ct = city[1] + " (" + Math.abs(mlat).toFixed(1) + "° гс.ө.) · туяа " + SEE[cur.see]; if (ct !== lastC) { lastC = ct; cmk.set(ct); } S.V.wake();
  }
  function record(tag, dmin, obs) {
    const c = cur, e = run ? { v: +X.p.v, n: +X.p.n, bz: +X.p.bz } : c, ey = eyOf(e.v, e.bz), kp = kpEst(e.v, e.n, e.bz), g = gScale(kp), s = seeOf(kp);
    X.row([tag, fmt.num(e.v, 3), sgn(e.bz, 0), ey.toFixed(1), kp.toFixed(1) + (g ? " (G" + g + ")" : ""), bound(kp).toFixed(1), city[1] + ": " + SEE[s], dmin == null ? "—" : Math.round(dmin), obs == null ? "—" : obs]); rows++; vis.push({ kp, s, c: city[0] }); X.step(1);
    if (s > 0 && city[0] === "ub") X.step(4); conclude();
  }
  function conclude() {
    if (rows < 3 || !nSt) return; const kmin = (66.5 - (Math.abs(mlat) + AUR_H)) / 2.04, mine = vis.filter((q) => q.c === city[0]), yes = mine.filter((q) => q.s > 0).map((q) => q.kp), no = mine.filter((q) => q.s === 0).map((q) => q.kp);
    X.result("Гариг хоорондын орон <b>өмнө зүг рүү</b> (B<sub>z</sub> &lt; 0) эргэхэд л Нарны салхины энерги соронзон мандалд нэвтэрнэ: E<sub>y</sub> = v·B<sub>s</sub> их байх тусам цагираг гүйдэл хүчтэй болж экваторын соронзон орон <b>Dst</b>-ээр сулардаг (1 нТл ≈ 4×10¹³ Ж). Dst-ийн муруйд гурван үе ялгарна: даралтын огцом өсөлтөөс эерэг үсрэлт, хэдэн цагийн гол үе, ≈ 10–20 цагийн сэргэлт. Загварын хамгийн бага Dst бодит шуургуудтай ±20 %-д тохирч байна (2015: −234, 2003: −422, 2024: −412 нТл; 1989 оны 3-р сарын түүхэн дээд амжилт −589 нТл). Kp нэгжээр өсөх бүрд туйлын туяаны цагираг экватор руу ≈ 2°-аар түрнэ. <b>" + esc(city[1]) + "</b> геосоронзон " + Math.abs(mlat).toFixed(1) + "° өргөрөгт оршдог тул туяа тэнгэрийн хаяанд харагдахад " + (kmin > 9 ? "Kp = 9 ч хүрэлцэхгүй" : kmin <= 0 ? "бараг ямар ч үед хангалттай" : "<b>Kp ≥ " + kmin.toFixed(1) + "</b> хэрэгтэй") + (yes.length || no.length ? " (таны хэмжилт: " + (no.length ? "Kp " + Math.max(...no).toFixed(1) + "-д харагдаагүй" : "") + (yes.length && no.length ? ", " : "") + (yes.length ? "Kp " + Math.min(...yes).toFixed(1) + "-д харагдсан" : "") + ")" : "") + ". Монгол газарзүйн 48°-д байвч геосоронзон туйл Канадын талд оршдог тул геосоронзон өргөрөг нь ердөө ≈ 39° — туйлын туяа зөвхөн 2024 оны 5-р сарынх шиг онцгой хүчтэй (G4–G5) шуурганаар харагддаг.");
  }
  S.clock.text = () => (run ? "Шуурга эхэлснээс +" + run.t.toFixed(1) + " ц · Dst " + Math.round(cur ? cur.dst : 0) + " нТл" : "Kp ≈ " + (cur ? cur.kp.toFixed(1) : "—") + (cur && gScale(cur.kp) ? " · G" + gScale(cur.kp) + " шуурга" : " · тайван"));
  const camDir = () => new T.Vector3(0, 1, 0).applyQuaternion(earth.tiltG.quaternion).multiplyScalar(0.8).add(new T.Vector3(0.62, 0, 0.12)).normalize();   // хойд туйлын дээрээс, шөнийн талаас
  const frame = (sec) => { const d = camDir(); S.frame({ focus: "earth", center: [0, 0, 0], w: 7.6 * RE, h: 4.6 * RE, dir: [d.x, d.y, d.z] }, sec); };
  return {
    goal: "Нарны салхи Дэлхийн соронзон оронд юу хийдгийг <b>геосоронзон шуурга</b>-аар судална. Салхины хурд, гариг хоорондын орны B<sub>z</sub>-г өөрчилж <b>туйлын туяаны цагираг</b> хэдэн градус өргөрөг хүртэл тэлэхийг хэмжиж, шуурганы үед экваторын соронзон орны уналт <b>Dst</b>-ийг бичиж авч бодит шуургуудтай (2015, 2003, 2024 он) тулган, Монголоос туйлын туяа харагдах нөхцөлийг тогтооно.",
    kit: ["Дэлхий (шөнийн тал), геосоронзон туйлд төвлөрсөн туйлын туяаны хойд ба өмнөд цагираг (100–400 км өндөр, бодит масштаб)", "Цагираг гүйдлийн ионууд (2.5–5 R⊕) — тод байдал нь |Dst|", "L1 цэгийн салхины хэмжигч: v, n, B<sub>z</sub> (шар сум)", "Экваторын соронзон хэмжигчүүд: Dst индекс (график)", "Сонгосон хот ба туяа харагдах хүрээ (цэнхэр тойрог, ≈ 1300 км)"],
    theory: "Гариг хоорондын орон өмнө зүг рүү чиглэвэл (B<sub>z</sub> &lt; 0) Дэлхийн оронтой <b>дахин холбогдож</b>, соронзон мандал руу орох цахилгаан орон <b>E<sub>y</sub> = v·B<sub>s</sub></b> (мВ/м) үүснэ.<br>Нэвтэрсэн ионууд Дэлхийг тойрон <b>цагираг гүйдэл</b> үүсгэж, экваторын соронзон орныг сулруулна. Энэ уналтыг <b>Dst</b> (нТл) гэнэ: dDst*/dt = Q − Dst*/τ, Q = −4.4·(E<sub>y</sub> − 0.49) нТл/ц, τ = 2.4·e<sup>9.74/(4.69 + E<sub>y</sub>)</sup> ц; Dst = Dst* + 7.26·√P − 11 (O'Brien & McPherron 2000). Dst &lt; −50 — дунд, &lt; −100 — хүчтэй, &lt; −250 — маш хүчтэй шуурга.<br><b>Kp</b> индекс (0–9) дэлхий даяарх идэвхжлийг илэрхийлнэ; Kp ≥ 5 — шуурга (G1…G5). Туйлын туяаны цагиргийн экватор талын хил: <b>Λ ≈ 66.5° − 2°·Kp</b> (геосоронзон өргөрөг).<br>Туяа 100–400 км өндөрт гэрэлтдэг тул хилээс ≈ 11° (1300 км) урагш орших газраас <b>хойд тэнгэрийн хаяанд</b> харагдана.<br>Геосоронзон өргөрөг: sin φ<sub>m</sub> = sin φ·sin φ<sub>p</sub> + cos φ·cos φ<sub>p</sub>·cos(λ − λ<sub>p</sub>), туйл φ<sub>p</sub> = 80.65°, λ<sub>p</sub> = −72.68°.",
    safety: "Kp-ийн үнэлгээ эмпирик (±1 нэгж), Dst-ийн загвар ±20–30 %. Бодит шуургуудын салхины өгөгдлийг гол үеийн нэг дундаж утгаар (ойролцоо) орлуулсан — бодит B<sub>z</sub> минут тутам хэлбэлздэг. Туяаны цагиргийг геосоронзон туйлд төвлөрсөн тойрог гэж авсан (бодитоор шөнийн тал руу ≈ 4° шилжсэн зууван); өдрийн талд бүдгэрүүлж харуулсан. Цагираг гүйдлийг экваторын хавтгайд зурсан. Туяа харагдах эсэхэд үүл, сарны гэрэл, хотын гэрлийг тооцоогүй.",
    steps: ["B<sub>z</sub>-г +10-аас −30 нТл хүртэл өөрчилж туйлын туяаны цагираг хэрхэн өргөсөхийг ажигла (хойд зүгийн орон — нам гүм).", "«Нөхцөлийг бүртгэх» дарж Kp ба туяаны хилийн өргөргийг 3-аас доошгүй өөр B<sub>z</sub>, v-д бүртгэ.", "«Шуурга эхлүүлэх» дар: Dst-ийн муруйгаас гэнэтийн эхлэл, гол үе, сэргэх үеийг ялгаж хамгийн бага Dst-г тэмдэглэ.", "Бодит шуургуудыг (2015, 2003, 2024) сонгож ажиллуулаад загварын Dst-г ажигласан утгатай харьцуул.", "Улаанбаатарыг сонгож туйлын туяа тэнгэрийн хаяанд харагдах хамгийн бага Kp-г ол."],
    params: [
      { k: "storm", n: "Шуурга", opts: [["custom", "Өөрийн тохиргоо"], ["s2015", "2015.03.17 — Гэгээн Патрикийн өдрийн шуурга"], ["s2003", "2003.11.20 — их шуурга"], ["s2024", "2024.05.10 — Ганноны шуурга"]], v: "custom" },
      { k: "v", n: "Салхины хурд v", u: "км/с", min: 300, max: 1000, step: 10, v: 500 }, { k: "n", n: "Нягт n", u: "см⁻³", min: 1, max: 40, step: 1, v: 10 },
      { k: "bz", n: "Гариг хоорондын орон Bz", u: "нТл", min: -50, max: 20, step: 1, v: -10 }, { k: "dur", n: "Өмнө зүгийн орны үргэлжлэх хугацаа", u: "ц", min: 2, max: 24, step: 1, v: 9 },
      { k: "city", n: "Ажиглах хот", opts: GS_CITY.map((c) => [c[0], c[1]]), v: "ub" },
    ],
    actions: [{ k: "rec", n: "Нөхцөлийг бүртгэх", pri: true, icon: "plus" }, { k: "go", n: "Шуурга эхлүүлэх", icon: "zap" }, { k: "home", n: "Бүхэлд нь харах", icon: "eye" }],
    chart: { x: "Шуурга эхэлснээс хойш, цаг", y: "Dst, нТл", type: "line", series: [{ n: "Dst (загвар)", c: "#e11d48" }], lines: [{ y: -50, n: "дунд зэрэг", c: "#f59e0b" }, { y: -250, n: "маш хүчтэй", c: "#7c3aed" }] },
    cols: ["Нөхцөл", "v, км/с", "Bz, нТл", "E_y, мВ/м", "Kp ≈", "Туяаны хил, °", "Хотоос", "Dst мин, нТл", "Ажигласан Dst"],
    reset() { run = null; dstS = 0; tH = 0; rows = 0; nSt = 0; seen = new Set(); vis = []; lastC = ""; lastB = ""; acc = 0; setCity(); apply(); frame(0); },
    onParam(k, v) {
      if (k === "storm") { const s = GS_STORM[v]; if (s && !run) { X.setParam("v", s.v); X.setParam("n", s.nn); X.setParam("bz", s.bz); X.setParam("dur", s.dur); X.step(3); } apply(); return; }
      if (k === "city") { setCity(); apply(); if (v === "ub") X.step(4); return; }
      if (k !== "dur" && !run && GS_STORM[X.p.storm]) { const s = GS_STORM[X.p.storm]; if (+X.p.v !== s.v || +X.p.n !== s.nn || +X.p.bz !== s.bz) X.setParam("storm", "custom"); }
      apply(); if (k === "bz") X.step(0);
    },
    onAction(k) {
      if (k === "home") { frame(0.8); return; } if (run) { if (k === "rec") X.note("Шуурга дуустал хүлээнэ үү."); return; }
      if (k === "rec") { const key = [X.p.v, X.p.n, X.p.bz, city[0]].join(":"); if (seen.has(key)) { X.note("Энэ нөхцөлийг бүртгэсэн — v, Bz эсвэл хотоо өөрчил."); return; } seen.add(key); record("тогтсон нөхцөл", null, null); return; }
      const sk = stormKey(), s = GS_STORM[sk]; run = { t: 0, dur: +X.p.dur, end: +X.p.dur + 30, min: 0, last: -1, tag: s ? s.n : "туршилт " + (nSt + 1), obs: s ? s.dst : null }; dstS = 0; X.plotClear(); X.step(2);
      X.note("Титмийн массын цацралын үүл ирлээ: " + X.p.dur + " цагийн турш Bz = " + sgn(+X.p.bz, 0) + " нТл");
    },
    tick(dt) {
      const d = Math.min(dt, 0.1); auT.value = (auT.value + d) % 3600;
      if (run) { let rem = d * run.end / 6.2; tH += rem; while (rem > 1e-9) { const h = Math.min(rem, 0.05), e = eff(), ey = eyOf(e.v, e.bz); dstS += (gsQ(ey) - dstS / gsTau(ey)) * h; run.t += h; rem -= h; kpD += (kpEst(e.v, e.n, e.bz) - kpD) * Math.min(1, h / 1.2); }
        apply(); if (cur.dst < run.min) run.min = cur.dst; const ix = Math.floor(run.t * 2); if (ix !== run.last) { run.last = ix; X.plot(0, +run.t.toFixed(1), +cur.dst.toFixed(1)); }
        if (run.t >= run.end) { const r = run; run = null; nSt++; apply(); record("шуурга " + r.tag, r.min, r.obs); X.note("Шуурга намжлаа: хамгийн бага Dst = " + Math.round(r.min) + " нТл" + (r.obs ? " (ажигласан " + r.obs + " нТл)" : "")); } }
      else { tH += d * 0.25; if (Math.abs(dstS) > 0.5) { dstS -= dstS * Math.min(1, d * 0.5); acc += d; if (acc > 0.1) { acc = 0; apply(); } } }
      earth.spin(spin0 + TAU * tH / 23.934); toW(cL, cW); toW(pole, pW); cam.copy(S.V.camera.position).sub(S.root.position); cmk.show(tv.copy(cam).sub(cW).dot(cW) > 0); pmk.show(tv.copy(cam).sub(pW).dot(pW) > 0);
    },
    read() { const c = cur, g = gScale(c.kp); return [["Цахилгаан орон E_y = v·Bs", c.ey.toFixed(1), "мВ/м"], ["Kp (үнэлгээ)", c.kp.toFixed(1) + (g ? " — G" + g + " шуурга" : " — тайван")], ["Туяаны цагиргийн хил", c.L.toFixed(1) + "° (геосоронзон өргөрөг)"], [city[1] + " (" + Math.abs(mlat).toFixed(1) + "°)", "туяа " + SEE[c.see]], ["Dst", Math.round(c.dst) + " нТл" + (run ? " (хамгийн бага " + Math.round(run.min) + ")" : "")], ["Цагираг гүйдлийн энерги", dstS < -0.5 ? fmt.sci(-dstS * 4e13, 2) + " Ж" : "≈ 0"], ["Орох чадал ε", fmt.num(c.eps / 1e9, 3), "ГВт"]]; },
    busy: () => !!run, snap: () => ({}), load() {},
  };
} };

/* ======================= m09 — Нарны идэвхжил ба сансрын цаг агаар (рентген → протон → CME; NOAA-гийн R, S, G зэрэг) ======================= */
const FS_PT = `uniform vec3 uCol; uniform float uGain; void main(){ vec2 d = gl_PointCoord - 0.5; float r2 = dot(d, d) * 4.0; if (r2 > 1.0) discard; gl_FragColor = vec4(uCol * uGain * (1.0 - r2), 1.0);${SP.GLSL.END}}`;
const R_FX = ["нөлөөгүй", "Нарлаг талд богино долгионы холбоо бага зэрэг сулрана", "Богино долгионы холбоо хэдэн арван минут тасалдана", "Нарлаг талд богино долгионы холбоо ≈ 1 цаг тасарна; навигацийн дохио алдагдана", "Богино долгионы холбоо 1–2 цаг бүрэн тасарна", "Нарлаг талд бүх богино долгионы холбоо хэдэн цагаар тасарна"];
const S_FX = ["босгоос доогуур — аюулгүй", "Туйлын замын богино долгионы холбоо бага зэрэг сулрана", "Туйл дайрах нислэгт цацрагийн тун нэмэгдэнэ; дагуулын электроникт алдаа гарч болно", "Сансрын нисгэгчид хоргодно; дагуулын нарны зай хөгширнө", "Сансрын нисгэгчид, туйлын нислэгт цацрагийн аюултай; дагуулын санах ой гэмтэнэ", "Сансрын нисгэгчдэд маш аюултай; дагуулууд ажиллагаагүй болж болно"];
const G_FX = ["геосоронзон орон тайван", "Эрчим хүчний сүлжээнд сул хэлбэлзэл; туйлын туяа өндөр өргөрөгт", "Өндөр өргөрөгийн трансформаторт ачаалал; туйлын туяа ≈ 55° хүртэл", "Хүчдэлийн залруулга шаардлагатай; GPS-ийн алдаа; туйлын туяа ≈ 50° хүртэл", "Эрчим хүчний сүлжээнд өргөн хүрээний асуудал; туйлын туяа ≈ 45° хүртэл", "Сүлжээ унах, трансформатор шатах аюултай; туйлын туяа Монголд ч харагдана"];
MODES.m09 = { title: "Нарны идэвхжил ба сансрын цаг агаар", scene: { unit: 1e9, sky: { mw: 0.35 }, clock: { rate: 0, show: true }, bloom: 1.0, extent: 600 }, make(S, X) {
  const T = S.T, R = RSU, sun = sunBody(S, { r: R, corona: { size: 7, k: 0.4, rays: 0.8 }, gain: 0.9 }, 2), earth = S.planet("earth", { r: 0.006371, pos: [AUU, 0, 0] });
  S.circle(AUU, { color: "#4f8fe0", opacity: 0.4, n: 240 }); S.line([[0, 0, 0], [AUU, 0, 0]], { color: "#6f8fb8", opacity: 0.25 });
  // Дэлхийтэй холбогдсон Паркерын шугам (w = 400 км/с): уртраг(r) = (Ω/w)·(1 а.н. − r), баруун тийш эерэг; хүснэгт — нумын урт
  const KS = OMS / 400 * 1e6, NS2 = 160, RSP = 1.7 * AUU, sp = [], sl = [0]; for (let i = 0; i < NS2; i++) { const r = R + (RSP - R) * i / (NS2 - 1), lo = KS * (AUU - r); sp.push([r * Math.cos(lo), 0, -r * Math.sin(lo)]); if (i) sl.push(sl[i - 1] + Math.hypot(sp[i][0] - sp[i - 1][0], sp[i][2] - sp[i - 1][2])); }
  S.line(sp, { color: "#ffb86b", opacity: 0.55 }); const LONC = KS * (AUU - R) * R2D; let sE = 0; { const f = (AUU - R) / (RSP - R) * (NS2 - 1), i = Math.floor(f); sE = lerp(sl[i], sl[i + 1], f - i); }
  S.mark(new T.Vector3(sp[18][0], 0, sp[18][2]), "Дэлхийтэй холбогдсон соронзон шугам (хөл нь W" + LONC.toFixed(0) + "°)", { color: "#ffcf9a" });
  const NPR = S.lo ? 50 : 90, ppos = new Float32Array(NPR * 3), pgm = new T.BufferGeometry(); pgm.setAttribute("position", new T.BufferAttribute(ppos, 3));
  const pum = { uCol: { value: new T.Vector3(1.0, 0.55, 0.3) }, uGain: { value: 0 } }, prot = new T.Points(pgm, new T.ShaderMaterial({ vertexShader: "void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = 5.0; }", fragmentShader: FS_PT, uniforms: pum, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); prot.frustumCulled = false; prot.renderOrder = 7; S.root.add(prot);
  const beta = Array.from({ length: NPR }, (q, i) => 0.145 + 0.285 * hash(i * 1.37)), offs = Array.from({ length: NPR }, (q, i) => hash(i * 4.1 + 2));
  const wave = shell(S, 1, "#9fd0ff", 0.0, 2.6), cme = cmeCloud(S, 91), fpos = new T.Vector3(), fg = S.glow([0, 0, 0], { size: 3, color: "#fff2c0", k: 0, fall: 2.2 }), eg = S.glow(earth, { size: 4, color: "#7dffb0", k: 0, fall: 2 });
  const cfront = new T.Vector3(), wv = new T.Vector3(), cmk = S.mark(() => (ev && ev.st.r > 1.6e7 && ev.st.r < 2.6e8 ? cfront : null), "", { color: "#dfe8ff" }), wmk = S.mark(() => (ev && ev.tm < 14 ? wv : null), "Рентген, хэт ягаан (гэрлийн хурд)", { color: "#bfe0ff" }), epos = new T.Vector3(AUU, 0, 9), fm = new T.Vector3(), emk = S.mark(() => epos, "", { color: "#b8ffd6" }), fmk = S.mark(() => fm, "", { color: "#fff2c0" });
  S.target({ k: "cme", n: "CME-ийн урд ирмэг", pos: cfront, r: 5, dist: 6, dir: [0, 1, 0.5] });
  const AU_KM = 1.495979e8, C_UPM = 299792.458 * 60 / 1e6, TX = AU_KM / 299792.458 / 60;   // гэрлийн хурд (сая км/мин), гэрэл Дэлхийд хүрэх хугацаа (мин)
  let ev = null, lastE = "", lastC = "", near = false;
  const rLvl = (F) => (F >= 2e-3 ? 5 : F >= 1e-3 ? 4 : F >= 1e-4 ? 3 : F >= 5e-5 ? 2 : F >= 1e-5 ? 1 : 0);
  const clk = (m) => (m < 1 ? "T + " + Math.round(m * 60) + " с" : m < 120 ? "T + " + Math.floor(m) + " мин " + String(Math.floor((m % 1) * 60)).padStart(2, "0") + " с" : "T + " + (m / 60).toFixed(1) + " ц");
  function site() { const lo = +X.p.lon * D2R; fpos.set(Math.cos(lo), 0, -Math.sin(lo)).multiplyScalar(R * 1.03); fg.position.copy(fpos); fm.copy(fpos).multiplyScalar(near ? 2.6 : 13 / R); fmk.set("Дэлбэрэлтийн голомт " + (+X.p.lon >= 0 ? "W" : "E") + Math.abs(+X.p.lon) + "°"); S.V.wake(); }
  function eText(tx) { if (tx !== lastE) { lastE = tx; emk.set(tx); } }
  function start() {
    const F = +X.p.cls, lon = +X.p.lon, v0 = +X.p.vc, bz = +X.p.bz, conn = Math.exp(-Math.pow((lon - LONC) / 40, 2)), pfu = Math.pow(10, 1.5 + 1.5 * (Math.log10(F) + 4)) * conn * Math.pow(v0 / 1000, 2);
    ev = { F, lon, v0, bz, pfu, R: rLvl(F), Sl: clamp(Math.floor(Math.log10(Math.max(pfu, 1))), 0, 5), tm: 0, st: { r: 1.5 * 695700, v: v0 }, hit: Math.abs(lon) <= 45, tp: sE * 1e6 / (0.145 * 299792.458) / 60, tp1: sE * 1e6 / (0.43 * 299792.458) / 60, tc: 0, G: 0, kp: 0, dst: 0, rowX: false, rowP: false, rowC: false, done: false, lx: -9 };
    cme.shape(45); cme.g.rotation.y = lon * D2R; cme.g.visible = true; X.plotClear(); X.step(0); eText("Дэлхий: тайван"); eg.material.uniforms.uK.value = 0;
  }
  const xray = (m) => { const x = m - TX; return x <= 0 ? 0 : (1 - Math.exp(-x / 4)) * Math.exp(-x / 45); }, prof = (m, t0, tr, td) => { const x = m - t0; return x <= 0 ? 0 : (1 - Math.exp(-x / tr)) * Math.exp(-x / td); };
  function show() {
    if (!ev) { wave.visible = false; cme.g.visible = false; pum.uGain.value = 0; fg.material.uniforms.uK.value = 0; return; }
    const m = ev.tm, rw = C_UPM * m; wave.visible = rw < 2.2 * AUU; wave.scale.setScalar(Math.max(rw, 0.01)); wave.material.uniforms.uK.value = clamp(0.9 * Math.pow(20 / Math.max(rw, 20), 0.7), 0.08, 0.9) * (0.5 + 0.1 * ev.R); wv.set(rw * 0.7, 0, rw * 0.7);
    fg.material.uniforms.uK.value = 3 * Math.exp(-m / 40) + 0.3;
    const on = ev.pfu >= 1 ? clamp(0.5 + 0.25 * Math.log10(ev.pfu), 0.4, 1.6) * Math.exp(-m / 1500) : 0.12 * Math.exp(-m / 600); pum.uGain.value = on;
    for (let i = 0; i < NPR; i++) { const smax = sl[NS2 - 1], s = (beta[i] * 299792.458 * 60 * m / 1e6 + (m > ev.tp1 * 2 ? offs[i] * smax : 0)) % (m > ev.tp1 * 2 ? smax : 1e12); let j = 1; if (s >= smax) { ppos[i * 3] = sp[NS2 - 1][0]; ppos[i * 3 + 1] = 0; ppos[i * 3 + 2] = sp[NS2 - 1][2]; continue; } while (j < NS2 - 1 && sl[j] < s) j++; const f = (s - sl[j - 1]) / (sl[j] - sl[j - 1]); ppos[i * 3] = lerp(sp[j - 1][0], sp[j][0], f); ppos[i * 3 + 1] = (offs[i] - 0.5) * 0.9; ppos[i * 3 + 2] = lerp(sp[j - 1][2], sp[j][2], f); }
    pgm.attributes.position.needsUpdate = true;
    const h = ev.st.r / 1e6, a = ev.lon * D2R; cme.set(h, clamp(0.085 * Math.pow(4 * R / h, 0.4), 0.022, 0.085) * (S.lo ? 1.5 : 1)); cme.g.visible = h < 1.5 * AUU; cfront.set(h * Math.cos(a), 0, -h * Math.sin(a));
    const tx = "CME · " + (ev.st.r / AU_KM).toFixed(2) + " а.н. · " + fmt.num(ev.st.v, 3) + " км/с"; if (tx !== lastC) { lastC = tx; cmk.set(tx); } S.V.wake();
  }
  function rows() {
    const m = ev.tm;
    if (!ev.rowX && m >= TX) { ev.rowX = true; X.row(["Рентген, хэт ягаан цацраг", "c = 299 792 км/с", "8 мин 19 с", "R" + ev.R + " (" + goes(ev.F) + ")", R_FX[ev.R]]); X.step(1); eText("Дэлхий: R" + ev.R + " — радио тасалдал"); eg.material.uniforms.uCol.value.set(0.6, 0.8, 1.0); eg.material.uniforms.uK.value = 0.4 + 0.3 * ev.R; }
    if (!ev.rowP && m >= ev.tp) { ev.rowP = true; X.row(["Энергитэй протон (≥ 10 МэВ)", "0.15–0.43 c", hm(ev.tp), "S" + ev.Sl + " (≈ " + fmt.num(Math.max(ev.pfu, 0.1), 2) + " pfu)", ev.Sl ? S_FX[ev.Sl] : "Урсгал " + S_FX[0] + (Math.abs(ev.lon - LONC) > 50 ? " (голомт соронзон шугамтай холбогдоогүй)" : "")]); X.step(2); if (ev.Sl) { eText("Дэлхий: S" + ev.Sl + " — цацрагийн шуурга"); eg.material.uniforms.uCol.value.set(1.0, 0.6, 0.35); eg.material.uniforms.uK.value = 0.4 + 0.3 * ev.Sl; } }
    if (!ev.rowC && ev.st.r >= AU_KM) { ev.rowC = true; ev.tc = m; const th = m / 60;
      if (ev.hit) { ev.kp = kpEst(ev.st.v, 15, ev.bz); ev.G = gScale(ev.kp); ev.dst = -15 - 15 * eyOf(ev.st.v, ev.bz); X.row(["Титмийн массын цацрал (плазм)", "дундаж " + fmt.num((AU_KM - 1.5 * 695700) / (m * 60), 3) + " км/с", th.toFixed(1) + " ц", "G" + ev.G + " (Kp ≈ " + ev.kp.toFixed(0) + ")", "Dst ≈ " + fmt.num(ev.dst, 2) + " нТл. " + G_FX[ev.G]]); eText("Дэлхий: G" + ev.G + " — соронзон шуурга"); eg.material.uniforms.uCol.value.set(0.45, 1.0, 0.65); eg.material.uniforms.uK.value = 0.5 + 0.5 * ev.G; }
      else { X.row(["Титмийн массын цацрал (плазм)", fmt.num(ev.st.v, 3) + " км/с", th.toFixed(1) + " ц (1 а.н.)", "G0", "Дэлхийг оноогүй: голомт " + Math.abs(ev.lon) + "° хазгай, CME-ийн хагас өргөн 45°"]); eText("Дэлхий: CME өнгөрөв"); }
      X.step(3); X.step(4); X.result("Нэг дэлбэрэлтийн нөлөө Дэлхийд <b>гурван давалгаагаар</b> ирнэ. 1) Рентген, хэт ягаан цацраг гэрлийн хурдаар <b>8 мин 19 с</b>-д — урьдчилан мэдэх боломжгүй; ионосферийг ионжуулж радио холбоог тасална (R зэрэг). 2) Хурдассан протон соронзон шугамыг даган <b>20 минутаас хэдэн цагт</b> — Нарны баруун хагасын (W40–70°) голомт Дэлхийтэй хамгийн сайн холбогддог (S зэрэг). 3) CME-ийн плазм <b>15 цагаас 4 хоногт</b> — соронзон орон нь өмнө зүг рүү (Bz &lt; 0) чиглэсэн бол соронзон шуурга, туйлын туяа үүсгэнэ (G зэрэг). Иймд сансрын цаг агаарын урьдчилсан мэдээ CME-ийн хурд, чиглэлийг коронографаар хэмжиж 1–3 хоногийн өмнө сэрэмжлүүлдэг; харин Bz-г L1 цэгийн дагуулаар ирэхээс ердөө 30–60 минутын өмнө л мэднэ."); }
  }
  return {
    goal: "Нарны нэг том дэлбэрэлтийн дараа Дэлхийд <b>гурван өөр хурдтай</b> аюул дараалан ирдгийг мөшгөнө: рентген цацраг, энергитэй протон, титмийн массын цацрал. Тус бүрийн ирэх хугацааг бүртгэж, NOAA-гийн <b>R (радио тасалдал), S (цацрагийн шуурга), G (соронзон шуурга)</b> зэрэглэлээр үнэлэн, сансрын цаг агаарын урьдчилсан мэдээ хэдий хугацааны өмнө гарах боломжтойг тогтооно.",
    kit: ["Нар – Дэлхийн систем (бодит масштаб), Дэлхийтэй холбогдсон Паркерын соронзон шугам", "GOES рентген монитор (R зэрэг), протоны тоолуур ≥ 10 МэВ (S зэрэг; 1 pfu = 1 протон/(см²·с·ср))", "L1 цэгийн салхины зонд + магнитометр (G зэрэг, Kp, Dst)", "Логарифм цаг: эхний минутууд удаан, дараа нь цаг, хоногоор хурдасна"],
    theory: "<b>R зэрэг</b> — рентген оргил урсгалаар: R1 = M1, R2 = M5, R3 = X1, R4 = X10, R5 = X20. Гэрэл 1 а.н.-ийг 499 с-д туулна.<br><b>S зэрэг</b> — ≥ 10 МэВ протоны урсгалаар: S1 ≥ 10, S2 ≥ 10², S3 ≥ 10³, S4 ≥ 10⁴, S5 ≥ 10⁵ pfu. 10 МэВ протоны хурд 0.145 c, 100 МэВ-ийнх 0.43 c; тэд шулуун биш, <b>Паркерын мушгиа</b>г дагаж (зам ≈ 1.15 а.н.) ирнэ. Дэлхийтэй холбогдсон шугамын хөл Нарны баруун W55–60° орчимд байдаг.<br><b>G зэрэг</b> — Kp индексээр: G1 = Kp 5 … G5 = Kp 9. CME-ийн хүрэх хугацааг чирэгдлийн загвараар тооцно: dv/dt = −γ·(v − w)·|v − w|. Шуурганы хүч E<sub>y</sub> = v·B<sub>s</sub>-ээс хамаарна; Dst ≈ −15 − 15·E<sub>y</sub> нТл.<br>1859 оны Каррингтоны үйл явдал: CME ердөө 17.6 цагт ирж, Dst ≈ −900 нТл, туйлын туяа халуун бүсэд харагдсан.",
    safety: "Протоны урсгал, Kp, Dst-ийн томьёо нь эмпирик үнэлгээ (бодит үйл явдал нэг эрэмбээр зөрж болно). CME-ийн хагас өргөнийг 45°, салхийг 400 км/с, γ = 0.1×10⁻⁷ км⁻¹ гэж тогтмол авсан. Цаг логарифм хурдаар урсана (секунд тутам ≈ 3 дахин). Рентген долгионы бүрхүүл, протоны цэгүүд нь тойм дүрслэл.",
    steps: ["Дэлбэрэлтийн анги, CME-ийн хурд, голомтын уртраг, Bz-г сонгоод «Үйл явдлыг эхлүүлэх» товчийг дар.", "Рентген долгион (цэнхэр бүрхүүл) Дэлхийд хүрэх хугацаа ба R зэргийг хүснэгтээс унш.", "Протонууд мушгиа шугамыг даган ирэхийг ажигла: S зэрэг голомтын уртрагаас хэрхэн хамаарч байна вэ?", "CME Дэлхийд хүрэх хугацаа, G зэргийг бүртгэ. Bz-г эерэг болгож давт.", "Голомтыг E60° ба W60° болгож харьцуул: аль нь протоны, аль нь соронзон шуурга үүсгэх вэ?"],
    params: [{ k: "cls", n: "Дэлбэрэлтийн анги", opts: [[1e-4, "X1"], [1e-3, "X10"], [2e-3, "X20 (онцгой)"], [5e-5, "M5"], [1e-5, "M1"]], v: 1e-4 }, { k: "vc", n: "CME-ийн хурд", u: "км/с", min: 500, max: 3000, step: 100, v: 1500 },
      { k: "lon", n: "Голомтын уртраг (W +, E −)", u: "°", min: -90, max: 90, step: 5, v: 20 }, { k: "bz", n: "CME-ийн орон Bz", u: "нТл", min: -40, max: 20, step: 1, v: -15 }],
    actions: [{ k: "go", n: "Үйл явдлыг эхлүүлэх", pri: true, icon: "zap" }, { k: "view", n: "Нар / бүтэн зураг", icon: "eye" }],
    chart: { x: "lg t (мин)", y: "NOAA зэрэг × хэлбэр", type: "line", series: [{ n: "Рентген (R)", c: "#2563eb" }, { n: "Протон (S)", c: "#f59e0b" }, { n: "Соронзон шуурга (G)", c: "#16a34a" }] },
    cols: ["Үзэгдэл", "Хурд", "Ирсэн хугацаа", "NOAA зэрэг", "Дэлхийд үзүүлэх нөлөө"],
    reset() { ev = null; lastE = lastC = ""; near = false; S.clock.text = () => (ev ? clk(ev.tm) : "Нар тайван — үйл явдлыг эхлүүл"); eText("Дэлхий: тайван"); eg.material.uniforms.uK.value = 0; site(); show(); S.frame({ center: [76, 0, -8], w: 186, h: 118, dir: [0, 1, 0.4] }, 0); },
    onParam(k) { if (k === "lon") site(); },
    onAction(k) { if (k === "go") { if (ev && !ev.done) X.note("Үйл явдал үргэлжилж байна."); else start(); } else { near = !near; site(); if (near) S.frame({ focus: "sun", center: [0, 0, 0], w: 26 * R, h: 16 * R, dir: [0.3, 1, 0.6] }, 1.5); else S.frame({ center: [76, 0, -8], w: 186, h: 118, dir: [0, 1, 0.4] }, 1.5); } },
    tick(dt) {
      if (!ev) return; if (ev.done) { eg.material.uniforms.uK.value *= Math.exp(-dt * 0.15); S.V.wake(); return; }
      let rem = dt, g = 0;
      while (rem > 1e-9 && !ev.done && g++ < 400) { const h = Math.min(rem, 0.02); rem -= h; let dm = Math.max(0.45, 1.1 * ev.tm) * h;
        if (!ev.rowX && ev.tm < TX && ev.tm + dm > TX) dm = TX - ev.tm + 1e-6; else if (!ev.rowP && ev.tm < ev.tp && ev.tm + dm > ev.tp) dm = ev.tp - ev.tm + 1e-6;
        const r0 = ev.st.r, v0 = ev.st.v; dragStep(ev.st, 400, 1e-8, dm * 60); if (!ev.rowC && ev.st.r > AU_KM) { const f = (AU_KM - r0) / (ev.st.r - r0); dm *= f; ev.st.r = AU_KM; ev.st.v = lerp(v0, ev.st.v, f); }
        ev.tm += dm; rows();
        const lx = Math.log10(Math.max(ev.tm, 0.3)); if (lx - ev.lx >= 0.025) { ev.lx = lx; X.plot(0, +lx.toFixed(3), +(ev.R * xray(ev.tm) / 0.78).toFixed(3)); X.plot(1, +lx.toFixed(3), +(ev.Sl * prof(ev.tm, ev.tp1, 90, 900) / 0.72).toFixed(3)); X.plot(2, +lx.toFixed(3), +(ev.rowC && ev.hit ? ev.G * prof(ev.tm, ev.tc, 180, 1200) / 0.63 : 0).toFixed(3)); }
        if (ev.rowC && (ev.tm > ev.tc * 1.5 + 300 || ev.st.r > 1.5 * AU_KM && !ev.hit)) ev.done = true; if (ev.tm > 60 * 240) ev.done = true; }
      show();
    },
    read() { const e = ev; return [["Дэлбэрэлт", e ? goes(e.F) + " → R" + e.R : goes(+X.p.cls) + " → R" + rLvl(+X.p.cls)], ["Соронзон холбоос", "голомт " + (+X.p.lon >= 0 ? "W" : "E") + Math.abs(+X.p.lon) + "°, шугамын хөл W" + LONC.toFixed(0) + "°"], ["Протоны урсгал (≥ 10 МэВ)", e ? fmt.num(Math.max(e.pfu, 0.1), 2) + " pfu → S" + e.Sl : "—"], ["CME", e ? (e.st.r / AU_KM).toFixed(2) + " а.н., " + fmt.num(e.st.v, 3) + " км/с" : "—"], ["Соронзон шуурга", e && e.rowC ? (e.hit ? "G" + e.G + ", Kp ≈ " + e.kp.toFixed(0) + ", Dst ≈ " + fmt.num(e.dst, 2) + " нТл" : "оноогүй") : "—"], ["Сэрэмжлүүлэх хугацаа", e && e.rowC && e.hit ? (e.tc / 60).toFixed(1) + " ц" : "—"]]; },
    busy: () => !!ev && !ev.done, snap: () => ({}), load() {},
  };
} };

L.sim("sux", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
