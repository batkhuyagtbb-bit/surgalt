/* surgalt.mn — сансар судлалын хөдөлгүүр «nex»: «Сансрын орон зай ба мананцар» салбарын сүүлийн 6 лаборатори (nebula-7 … nebula-12).
   Kit: lab-sim-spk.js (SGSpace). Мананцрыг lab-sim-neb.js-ийн эзэлхүүнт шейдерийг (цацраг алхуулах, давтагддаг 64³ Перлин шуугиан)
   хуулж өргөтгөсөн шейдерээр зурна — дотуур нь нисэж болно. Нэмсэн загварууд: багана (гадаргын ионжилт + сүүдэр), од хоорондын
   хийн фазууд, гэрлийн цуурай (тэнцүү саатлын параболоидыг аналитик огтлолоор), эх одны дугтуй + тийрэлтэт урсгал, Хавчны утаслаг.
     m01 — баганан мананцар (M16): хүрээний Hα тодрол → ионжуулагч урсгал, фото-ууршилтын масс алдалт, баганын нас
     m02 — молекулын үүл: CO(1–0) шугамын радио зураглал → X_CO-оор масс, шугамын өргөнөөр вириалын масс
     m03 — од хоорондын хий: 21 см шугамын цацаргалт + шингээлт → эргэлтийн температур, нягт, фазуудын даралтын тэнцвэр
     m04 — сансрын тоос: гэрлийн цуурайн цагираг → гэрлээс «хурдан» тэлэлт, тоосны давхаргын байрлал (3D томограф)
     m05 — од үүсэх процесс: эх одны тийрэлтэт урсгалын (Хербиг–Аро) зангилааны хувийн хөдөлгөөн → хурд, динамик нас
     m06 — спектрийн шинжилгээ: [O III], [S II] шугамын харьцаа → T_e, n_e; Бальмерын харьцаа → улайлт; мананцрын төрөл
   Эх сурвалж (тайлбар доторх тоонууд):
     M16: Q ≈ 2×10⁵⁰ с⁻¹, n_i ≈ 4000 см⁻³ — Hester нар 1996 (AJ 111, 2349); нийт масс ≈ 200 M☉, масс алдалт ≈ 70 M☉/сая жил,
       нас ≈ 3 сая жил — McLeod нар 2015 (MNRAS 450, 1057). α_B = 2.59×10⁻¹³ см³/с — Osterbrock & Ferland 2006.
     X_CO = 2×10²⁰ см⁻² (K км/с)⁻¹, α_CO = 4.3 M☉ (K км/с пк²)⁻¹ — Bolatto, Wolfire & Leroy 2013 (ARA&A 51, 207);
       M_vir = 210·R·Δv² (нэгэн төрлийн бөмбөрцөг) — MacLaren, Richardson & Wolfendale 1988 (ApJ 333, 821).
     21 см: N_HI = 1.823×10¹⁸ ∫T_B dv; фазуудын T, n — Draine 2011 «Physics of the Interstellar and Intergalactic Medium», хүснэгт 1.3;
       P/k ≈ 3800 K·см⁻³ — Jenkins & Tripp 2011 (ApJ 734, 65).
     V838 Mon: зай 6.1 ± 0.6 кпк — Sparks нар 2008 (AJ 135, 605). Цуурайн геометр: Couderc 1939.
     HH 34: зай ≈ 414 пк (Орион; Menten нар 2007), хувийн хөдөлгөөн ≈ 200 км/с, хазайлт ≈ 30° — Reipurth нар 2002 (AJ 123, 362) — ойролцоо.
     [O III]: (I4959 + I5007) / I4363 = 7.90·exp(32 900/T) / (1 + 4.5×10⁻⁴ n/√T) — Osterbrock & Ferland 2006, (5.4);
       [S II]: 6716/6731 = 1.49 (1 + 3.77x) / (1 + 12.8x), x = 0.01 n/√T — McCall 1984 (MNRAS 208, 253);
       улайлтын муруй — Cardelli, Clayton & Mathis 1989 (R_V = 3.1). Орион: T ≈ 8300 K, n_e ≈ 8900 см⁻³ — Esteban нар 2004;
       Хавч: E(B−V) ≈ 0.52 — Miller 1973; утаслагийн T, n — Fesen & Kirshner 1982 (ойролцоо). */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { C, fmt, TAU, D2R, clamp, lerp, esc } = SP;
const PCCM = 3.0857e18, MH = 1.6726e-24, MSUN = 1.989e33, YRS = 3.156e7, ALPHA_B = 2.59e-13, RSUN_PC = 2.2546e-8, RSUN_AU = 0.00465, CKMS = 299792.458;
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hsh = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7 + 1.3) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };   // тогтмол «багажийн шуугиан» −1…1
const lg = (x) => Math.log10(x);
const asset = (n) => { try { return window.SGPro.asset("space/" + n + ".webp"); } catch { return ""; } };
const pic = (n) => { const a = n ? asset(n) : ""; return a ? '<img src="' + esc(a) + '" width="150" alt="">' : ""; };
const dim = (b, s, k) => { const u = b.glint?.material?.uniforms; if (u) { u.uS.value *= s; u.uK.value = k; } return b; };
const onTop = (ln, order) => { ln.renderOrder = order || 9; ln.material.depthTest = false; ln.frustumCulled = false; return ln; };
const tr = (a, b) => "<tr><td>" + a + "</td><td>" + b + "</td></tr>";

/* ======================= давтагддаг 3D шуугиан (Перлин, 64³ RGBA) — lab-sim-neb.js-тэй ижил =======================
   R — fbm, G — хяртай (ridged) fbm: утаслаг бүтэц, B — бие даасан fbm, A — нарийн ширхэгтэй fbm. */
let NZD = null;
function noiseData() {
  if (NZD) return NZD;
  const N = 64, rnd = SP.rng(77031), perm = new Uint8Array(512), p0 = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p0[i] = i;
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), t = p0[i]; p0[i] = p0[j]; p0[j] = t; }
  for (let i = 0; i < 512; i++) perm[i] = p0[i & 255];
  const GX = [1, -1, 1, -1, 1, -1, 1, -1, 0, 0, 0, 0], GY = [1, 1, -1, -1, 0, 0, 0, 0, 1, -1, 1, -1], GZ = [0, 0, 0, 0, 1, 1, -1, -1, 1, 1, -1, -1];
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const pn = (x, y, z, P, s) => {
    const xf = Math.floor(x), yf = Math.floor(y), zf = Math.floor(z), a = x - xf, b = y - yf, c = z - zf;
    const X0 = xf % P, Y0 = yf % P, Z0 = zf % P, X1 = (X0 + 1) % P, Y1 = (Y0 + 1) % P, Z1 = (Z0 + 1) % P, u = fade(a), v = fade(b), w = fade(c);
    const A0 = perm[(X0 + s) & 255], A1 = perm[(X1 + s) & 255];
    let h = perm[perm[A0 + Y0] + Z0] % 12; const n000 = GX[h] * a + GY[h] * b + GZ[h] * c;
    h = perm[perm[A1 + Y0] + Z0] % 12; const n100 = GX[h] * (a - 1) + GY[h] * b + GZ[h] * c;
    h = perm[perm[A0 + Y1] + Z0] % 12; const n010 = GX[h] * a + GY[h] * (b - 1) + GZ[h] * c;
    h = perm[perm[A1 + Y1] + Z0] % 12; const n110 = GX[h] * (a - 1) + GY[h] * (b - 1) + GZ[h] * c;
    h = perm[perm[A0 + Y0] + Z1] % 12; const n001 = GX[h] * a + GY[h] * b + GZ[h] * (c - 1);
    h = perm[perm[A1 + Y0] + Z1] % 12; const n101 = GX[h] * (a - 1) + GY[h] * b + GZ[h] * (c - 1);
    h = perm[perm[A0 + Y1] + Z1] % 12; const n011 = GX[h] * a + GY[h] * (b - 1) + GZ[h] * (c - 1);
    h = perm[perm[A1 + Y1] + Z1] % 12; const n111 = GX[h] * (a - 1) + GY[h] * (b - 1) + GZ[h] * (c - 1);
    const x00 = n000 + u * (n100 - n000), x10 = n010 + u * (n110 - n010), x01 = n001 + u * (n101 - n001), x11 = n011 + u * (n111 - n011), y0 = x00 + v * (x10 - x00), y1 = x01 + v * (x11 - x01);
    return y0 + w * (y1 - y0);
  };
  const d = new Uint8Array(N * N * N * 4), FQ = [4, 8, 16, 32], AM = [0.5, 0.25, 0.125, 0.0625], AF = [0, 0.5, 0.3, 0.2]; let o = 0;
  for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let q = 0; q < 4; q++) {
      const f = FQ[q], x = (i + 0.5) / N * f, y = (j + 0.5) / N * f, z = (k + 0.5) / N * f;
      r += AM[q] * pn(x, y, z, f, 11 + q * 17);
      const nb = pn(x, y, z, f, 71 + q * 29); g += AM[q] * (1 - Math.min(1, Math.abs(nb) * 3.2)); a += AF[q] * nb;
      b += AM[q] * pn(x, y, z, f, 149 + q * 13);
    }
    d[o++] = clamp(0.5 + 1.5 * r, 0, 1) * 255; d[o++] = clamp(g / 0.9375, 0, 1) * 255; d[o++] = clamp(0.5 + 1.5 * b, 0, 1) * 255; d[o++] = clamp(0.5 + 1.9 * a, 0, 1) * 255;
  }
  return (NZD = { d, N });
}
function noiseTex(S) {
  if (S._nexNz) return S._nexNz;
  const T = S.T, z = noiseData(), t = new T.Data3DTexture(z.d, z.N, z.N, z.N);
  t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.generateMipmaps = false; t.needsUpdate = true;
  S.onDispose(() => { try { t.dispose(); } catch {} }); S._nexNz = t; return t;
}
// CPU дээр текстурийг шейдертэй яг ижлээр (гурван шугаман, давтагдах) уншина: хэмжилтийн загвар зурагтай таарна
function nz(x, y, z, o) {
  const D = noiseData(), N = D.N, d = D.d;
  let fx = x * N - 0.5, fy = y * N - 0.5, fz = z * N - 0.5;
  const ix = Math.floor(fx), iy = Math.floor(fy), iz = Math.floor(fz); fx -= ix; fy -= iy; fz -= iz;
  const x0 = ((ix % N) + N) % N, y0 = ((iy % N) + N) % N, z0 = ((iz % N) + N) % N, x1 = (x0 + 1) % N, y1 = (y0 + 1) % N, z1 = (z0 + 1) % N;
  const a = (x0 + N * (y0 + N * z0)) * 4, b = (x1 + N * (y0 + N * z0)) * 4, c = (x0 + N * (y1 + N * z0)) * 4, e = (x1 + N * (y1 + N * z0)) * 4;
  const f = (x0 + N * (y0 + N * z1)) * 4, g = (x1 + N * (y0 + N * z1)) * 4, h = (x0 + N * (y1 + N * z1)) * 4, i = (x1 + N * (y1 + N * z1)) * 4;
  for (let q = 0; q < 4; q++) {
    const p0 = d[a + q] + fx * (d[b + q] - d[a + q]), p1 = d[c + q] + fx * (d[e + q] - d[c + q]), p2 = d[f + q] + fx * (d[g + q] - d[f + q]), p3 = d[h + q] + fx * (d[i + q] - d[h + q]);
    const q0 = p0 + fy * (p1 - p0), q1 = p2 + fy * (p3 - p2); o[q] = (q0 + fz * (q1 - q0)) / 255;
  }
}

/* ======================= эзэлхүүнт мананцрын шейдер =======================
   Объектын огторгуйд нэгж бөмбөрцөг (|p| ≤ 1). uCam — камерын байрлал объектын координатаар.
   field(p) → em (нэгж уртад ялгаруулах гэрэл), sg (шингээлтийн коэффициент, өнгө тус бүрээр). Урдаас хойш нийлбэрчилнэ.
   MODE 0 — H II муж + молекулын үүл (+ CO-ийн радио дүрслэл) · 3 — гаригийн мананцрын бүрхүүл · 5 — баганууд
   MODE 6 — од хоорондын хийн фазууд · 7 — гэрлийн цуурай (аналитик) · 8 — эх одны дугтуй + тийрэлтэт урсгал · 9 — Хавчны мананцар. */
const VS_VOL = "varying vec3 vO; void main(){ vO = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const FS_VOL = `
precision highp float; precision highp sampler3D;
uniform sampler3D uN; uniform vec3 uCam; uniform float uGain; uniform float uTau; uniform vec3 uSeed; uniform vec4 uA; uniform vec4 uB; uniform vec4 uC; uniform vec4 uD;
uniform vec3 uCa; uniform vec3 uCb; uniform float uT;
uniform vec4 uL[NL]; uniform vec3 uLc[NL];
#if NK > 0
uniform vec4 uK[NK]; uniform vec4 uKs[NK];
#endif
varying vec3 vO;
const vec3 HA = vec3(1.0, 0.15, 0.2), O3 = vec3(0.1, 0.85, 0.6), DUST = vec3(0.75, 1.0, 1.32);
float jit(){ return fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); }
#if MODE == 0
// uA: x — ионжилтын фронтын радиус, y — [O III]-ийн жин, z — фронтын тэгш бус байдал · uB: x — үүлний босго, y — сарнилын жин, z — од хоорондын гэрлийн сарнил
// uC: x — CO шугамын радио дүрслэлийн жин, y — хурдны градиентын өнгөний масштаб, z — үзэгдэх гэрлийн (ялгаруулалт + тоосны шингээлт) жин
vec3 vcol(float s){ return s < 0.5 ? mix(vec3(0.08, 0.32, 1.0), vec3(0.95, 0.8, 0.42), s * 2.0) : mix(vec3(0.95, 0.8, 0.42), vec3(1.0, 0.16, 0.05), s * 2.0 - 1.0); }
void field(vec3 p, vec3 rd, out vec3 em, out vec3 sg){
  float r = length(p);
  vec4 a = texture(uN, p * 0.37 + uSeed);
  vec4 b = texture(uN, (p + (a.xyz - 0.5) * 0.3) * 1.45 + uSeed.yzx);
  float env = 1.0 - smoothstep(0.72, 1.0, r);
  float d = clamp((a.r * 0.62 + b.g * 0.38 + (b.a - 0.5) * 0.35 - uB.x - 0.55 * smoothstep(0.5, 1.0, r)) * 3.2, 0.0, 1.0);
  vec3 dl = p - uL[0].xyz; float dist = length(dl);
  float q = dist / max(uA.x * (1.0 - 0.5 * uA.z + uA.z * a.b), 1e-4);
  float ion = (1.0 - smoothstep(0.88, 1.02, q)) * step(1e-3, uA.x);
  float cav = smoothstep(0.06, 0.5, q);
  float dn = d * (1.0 - ion), di = (0.22 + 0.9 * min(d, 1.0)) * env;
  float rim = exp(-pow((q - 0.96) / 0.07, 2.0)) * (0.25 + min(d, 1.0)) * env * step(1e-3, uA.x);
  em = HA * (ion * cav * di * di * 1.6 + rim * 1.5) + O3 * (uA.y * ion * (1.0 - smoothstep(0.2, 0.78, q)) * (0.2 + di) * 1.3);
  for (int i = 0; i < NL; i++) { vec3 v = p - uL[i].xyz; em += uLc[i] * (uL[i].w * uB.y * dn / (dot(v, v) + 0.012)); }
  em += vec3(0.105, 0.068, 0.048) * (uB.z * dn * (0.25 + 1.5 * b.g * b.g));
  em = em * uC.z + vcol(clamp(0.5 + p.x * uC.y + (a.b - 0.5) * 0.9, 0.0, 1.0)) * (uC.x * dn * (0.3 + 1.1 * b.g));
  sg = DUST * (dn + 0.03 * ion * d) * uC.z;
}
#elif MODE == 3
// uA: x — бүрхүүлийн радиус, y — экваторын цагиргийн жин, z — туйл руу сунасан байдал, w — радиал зангилаа · uB: x — дотоод [O III], y — бүрхүүлийн зузаан, z — гадна хүрээ, w — туйлын дэлбээ
void field(vec3 p, vec3 rd, out vec3 em, out vec3 sg){
  float r = length(p); vec3 dir = p / max(r, 1e-4); float mu = dir.y, s2 = 1.0 - mu * mu;
  float rs = uA.x * (1.0 + uA.z * mu * mu);
  vec4 a = texture(uN, p * 1.1 + uSeed);
  vec4 b = texture(uN, dir * 1.7 + uSeed.zxy);
  float x = (r - rs * (1.0 + 0.12 * (b.r - 0.5))) / uB.y;
  float shell = exp(-x * x);
  float eq = mix(1.0, s2 * s2 * 1.7 + 0.06, uA.y);
  float dS = shell * eq * (0.3 + 1.4 * a.g);
  float inner = 1.0 - smoothstep(rs * 0.45, rs * 0.98, r);
  float kn = smoothstep(0.6, 0.8, b.a) * 1.2 * smoothstep(rs * 0.72, rs * 0.96, r) * (1.0 - smoothstep(rs, rs * 1.28, r)) * uA.w * eq;
  float halo = uB.z * exp(-max(r - rs, 0.0) * 7.0) * step(rs, r) * (0.4 + a.r) * 0.14 * (1.0 - smoothstep(0.85, 1.0, r));
  float lob = uB.w * (1.0 - smoothstep(0.5, 0.95, r / (uA.x * (1.0 + 0.6 * mu * mu)))) * (0.35 + a.b);
  em = HA * (dS * 1.5 + kn + halo * 0.6) + O3 * (uB.x * inner * (0.3 + 0.9 * a.r) + dS * 0.3 + lob * 0.5) + vec3(0.22, 0.4, 1.0) * ((1.0 - smoothstep(0.0, rs * 0.45, r)) * 0.4 * uB.x);
  sg = vec3(kn * 0.5);
}
#elif MODE == 5
// Баганууд. uK[k]: (суурийн x, суурийн z, оройн y, радиус) · uKs[k]: (оройн хазайлт x, z) · uL[0]: ионжуулагч бөөгнөрлийн байрлал, w — харьцангуй урсгал
// uA: x — үүлний суурийн y, y — дэвсгэр ионжсон хийн туяа (хөндийн арын хана: uD.xyz-ийн эсрэг талд тод), z — ууршиж буй урсгалын жин · uCa — ионжилтын хүрээний өнгө, uCb — дэвсгэрийн өнгө
float gA;
float sdP(vec3 p, out float n1){
  vec4 a = texture(uN, vec3(p.x, p.y * 0.45, p.z) * 0.95 + uSeed);
  vec4 b = texture(uN, vec3(p.x, p.y * 0.5, p.z) * 2.7 + uSeed.yzx);
  n1 = b.a; gA = a.g;
  float sd = p.y - uA.x - 0.18 * (a.b - 0.5) - 0.22 * smoothstep(0.3, 1.0, length(p.xz));
  for (int k = 0; k < NK; k++) {
    vec3 A = vec3(uK[k].x, uA.x - 0.12, uK[k].y), ab = vec3(uKs[k].x, uK[k].z - uA.x + 0.12, uKs[k].y);
    float tt = clamp(dot(p - A, ab) / dot(ab, ab), 0.0, 1.0);
    float rr = uK[k].w * (1.75 - 0.95 * tt + 0.4 * exp(-pow((tt - 0.9) / 0.1, 2.0)));
    float s = length(p - A - ab * tt) - rr;
    float hh = clamp(0.5 + 0.5 * (sd - s) / 0.1, 0.0, 1.0); sd = mix(sd, s, hh) - 0.1 * hh * (1.0 - hh);
  }
  return sd - (a.r - 0.5) * 0.13 - (b.g - 0.5) * 0.06;
}
void field(vec3 p, vec3 rd, out vec3 em, out vec3 sg){
  float r = length(p), n1, n2;
  float sd = sdP(p, n1);
  vec3 l = uL[0].xyz - p; float dl = length(l); l /= dl;
  float sd2 = sdP(p + l * 0.075, n2);
  float d = 1.0 - smoothstep(-0.03, 0.03, sd);
  float lit = smoothstep(-0.015, 0.045, sd2);
  float env = 1.0 - smoothstep(0.56 + 0.34 * gA, 0.8 + 0.22 * gA, r);
  float back = 0.1 + 0.9 * smoothstep(0.3, -0.55, dot(p, uD.xyz));
  float F = pow(clamp(uL[0].w / (dl * dl), 0.0, 6.0), 0.55);
  float skin = smoothstep(-0.11, -0.015, sd) * (1.0 - smoothstep(0.0, 0.06, sd));
  float flow = exp(-max(sd, 0.0) / 0.09) * step(0.0, sd) * (0.3 + 0.9 * n1);
  em = uCa * ((skin * 2.6 + flow * uA.z * 0.5) * lit * F * env) + uCb * (uA.y * back * (1.0 - d) * (0.3 + 0.55 * n2) * env) + vec3(0.09, 0.06, 0.045) * (d * 0.25 * env);
  sg = DUST * (d * env);
}
#elif MODE == 6
// Од хоорондын хийн фазууд. uD — халуун бөмбөлөг (төв, радиус) · uL[0] — H II муж (төв, радиус) · uK[k] — хүйтэн үүл (төв, радиус), uKs[k].x — нягт
// uB — дүрслэлийн жин: x — 21 см (саармаг устөрөгч), y — Hα (ионжсон хий), z — рентген (халуун хий)
void field(vec3 p, vec3 rd, out vec3 em, out vec3 sg){
  float r = length(p);
  vec4 a = texture(uN, p * 0.42 + uSeed);
  vec3 w = p + (a.xyz - 0.5) * 0.4;
  vec4 b = texture(uN, w * 1.7 + uSeed.yzx);
  float env = 1.0 - smoothstep(0.74, 1.0, r);
  float db = length(p - uD.xyz) / uD.w * (1.0 + 0.22 * (a.b - 0.5));
  float outb = smoothstep(0.9, 1.02, db);
  float warm = (0.25 + 1.1 * a.r) * env * outb;
  float cold = smoothstep(0.66, 0.9, b.g) * smoothstep(0.42, 0.64, a.r) * env * outb;
#if NK > 0
  for (int k = 0; k < NK; k++) { vec3 dk = p - uK[k].xyz; cold += exp(-dot(dk, dk) / (uK[k].w * uK[k].w)) * uKs[k].x * (0.12 + smoothstep(0.3, 0.8, b.g)); }
#endif
  float shell = exp(-pow((db - 1.0) / 0.08, 2.0)) * (0.25 + 1.3 * b.g) * env;
  float hot = (1.0 - outb) * (0.5 + 0.7 * b.r) * env;
  float qh = length(p - uL[0].xyz) / uL[0].w * (0.85 + 0.3 * b.r);
  float hii = (1.0 - smoothstep(0.55, 1.0, qh)) * (0.4 + b.b);
  em = uB.x * (vec3(1.0, 0.62, 0.26) * (cold * 1.8 + shell * 0.9) + vec3(0.2, 0.3, 0.75) * (warm * 0.14))
     + uB.y * HA * (hii * 2.4 + warm * 0.05 + shell * 0.2 * (1.0 - smoothstep(0.95, 1.05, db)))
     + uB.z * vec3(0.5, 0.3, 1.0) * (hot * 0.55);
  sg = vec3(0.0);
}
#elif MODE == 7
// Гэрлийн цуурай. uD.xyz — ажиглагч (Дэлхий) рүү чиглэсэн нэгж вектор · uT — c·t (объектын нэгжээр) · uA: x — гэрлийн дөлийн зузаан c·τ,
// y — 1-р давхаргын z, z — давхаргын зузаан, w — 2-р давхаргын z · uB: x — 1-р давхарга, y — үүл, z — 2-р давхарга, w — бүх тоосыг бүдэг харуулах · uC.x — үүлний радиус
float dens7(vec3 p){
  float r = length(p);
  vec4 a = texture(uN, p * 0.55 + uSeed);
  vec4 b = texture(uN, (p + (a.xyz - 0.5) * 0.35) * 1.7 + uSeed.yzx);
  float env = 1.0 - smoothstep(0.82, 1.0, r);
  float z = dot(p, uD.xyz);
  float sh = exp(-pow((z - uA.y) / uA.z, 2.0)) * uB.x + exp(-pow((z - uA.w) / uA.z, 2.0)) * uB.z;
  float cl = clamp((a.r * 0.55 + b.g * 0.6 - 0.43) * 3.0, 0.0, 1.0) * (1.0 - smoothstep(uC.x * 0.94, uC.x, r)) * uB.y;
  return (sh * (0.25 + 2.2 * b.g * a.r) + cl) * env;
}
#elif MODE == 8
// Эх од: тоосон дугтуй + хөндий (ойлтын мананцар) + тийрэлтэт урсгал (Y тэнхлэгээр). uA: x — нумын цохилтын y, y — нумын радиус, z — дугтуйн радиус, w — хөндийн өргөн
// uB: x — ойлтын жин, y — нумын цохилтын тодрол, z — урсгалын тодрол, w — урсгалын хагас өргөн · uK[k]: (зангилааны y, тодрол, толгойн өргөн, сүүлний урт)
float jetI(float y, out float w){
  float ay = abs(y);
  w = uB.w * (1.0 + 2.2 * ay);
  float I = 0.2 * exp(-ay / 0.4) * smoothstep(0.004, 0.03, ay);
#if NK > 0
  for (int k = 0; k < NK; k++) {
    float yk = uK[k].x; if (yk * y <= 0.0) continue;
    float dy = (y - yk) * sign(yk);
    float f = dy > 0.0 ? exp(-pow(dy / uK[k].z, 2.0)) : exp(dy / uK[k].w);
    I += uK[k].y * f; w += uB.w * 1.5 * uK[k].y * (dy > 0.0 ? exp(-pow(dy / uK[k].z, 2.0)) : exp(dy / (uK[k].w * 0.45)));
  }
#endif
  return I * (y > 0.0 ? 1.0 : 0.5) * (1.0 - smoothstep(uA.x - 0.03, uA.x + 0.03, ay));
}
void field(vec3 p, vec3 rd, out vec3 em, out vec3 sg){
  float r = length(p), rc = length(p.xz), ay = abs(p.y);
  vec4 a = texture(uN, p * 1.3 + uSeed);
  vec4 b = texture(uN, p * 3.1 + uSeed.yzx);
  float env = 1.0 - smoothstep(0.8, 1.0, r);
  float q2 = rc * rc + p.y * p.y * 2.4;
  float dens = 1.3 * exp(-q2 / (uA.z * uA.z)) * (0.45 + 1.1 * a.r) + clamp((a.r * 0.6 + b.g * 0.5 - 0.66) * 3.0, 0.0, 1.0) * 0.22 * env;
  float rcav = rc / (0.012 + uA.w * pow(ay, 0.75));
  float dn = dens * smoothstep(0.75, 1.15, rcav);
  float wall = dens * exp(-pow((rcav - 1.05) / 0.3, 2.0));
  em = uLc[0] * (uB.x * (wall + dn * 0.1) * 0.006 / (r * r + 0.008) * smoothstep(0.06, 0.3, ay / max(r, 1e-4)));
  vec3 v = vec3(p.x, ay - (uA.x - uA.y), p.z); float rb = length(v) / uA.y, up = v.y / max(length(v), 1e-4);
  float bow = exp(-rb * rb * 1.4) * (0.35 + 0.9 * smoothstep(-0.3, 0.8, up) * smoothstep(0.35, 1.0, rb)) * (0.4 + 1.3 * b.g);
  em += mix(HA, O3, 0.55 * smoothstep(0.3, 0.95, up)) * (uB.y * bow * (p.y > 0.0 ? 1.0 : 0.45));
  sg = DUST * dn;
}
#else
// Хавчны мананцар (пульсарын салхины мананцар). uA: x — синхротрон цацрагийн жин, y — утаслагийн жин, z — пульсарын орчмын гэрэл
void field(vec3 p, vec3 rd, out vec3 em, out vec3 sg){
  vec3 pe = p / vec3(0.66, 0.9, 0.66); float q = length(pe);
  vec4 a = texture(uN, p * 0.5 + uSeed);
  vec3 w = p + (a.xyz - 0.5) * 0.3;
  vec4 b = texture(uN, w * 0.62 + uSeed.yzx);
  vec4 c = texture(uN, w * 1.35 + uSeed.zxy);
  float edge = 1.0 - smoothstep(0.86 + 0.12 * a.b, 1.0 + 0.12 * a.b, q);
  float syn = edge * (1.0 - smoothstep(0.1, 0.95, q)) * (0.35 + 0.9 * a.r);
  float fil = max(smoothstep(0.6, 0.85, b.g), 0.75 * smoothstep(0.64, 0.88, c.g)) * smoothstep(0.25, 0.6, q) * edge;
  vec3 fc = mix(mix(vec3(1.0, 0.22, 0.1), vec3(1.0, 0.6, 0.14), smoothstep(0.4, 0.6, c.r)), vec3(0.18, 0.95, 0.5), smoothstep(0.5, 0.66, b.b));
  em = vec3(0.5, 0.66, 1.0) * (uA.x * (syn * 0.4 + exp(-q * q * 40.0) * 3.0 * uA.z)) + fc * (uA.y * fil * 3.6);
  sg = vec3(fil * 0.25);
}
#endif
#if MODE == 7
void main(){
  vec3 rd = normalize(vO - uCam);
  float bq = dot(uCam, rd), oo = dot(uCam, uCam), cq = oo - 1.0, h = bq * bq - cq;
  if (h <= 0.0) discard;
  h = sqrt(h); float t0 = max(-bq - h, 0.0), t1 = -bq + h; if (t1 <= t0) discard;
  vec3 col = vec3(0.0);
  float Bq = dot(rd, uD.xyz), oe = dot(uCam, uD.xyz), qa = max(1.0 - Bq * Bq, 1e-5);
  // тэнцүү саатлын гадаргуу |p| − p·ô = c·t: цацраг дээр квадрат тэгшитгэл; дөлийн зузааныг 8 (пиксел бүрд шилжүүлсэн) давхаргаар төлөөлүүлнэ; тодролын 1/r² уналтыг бага зэрэг шахсан
  float jt = jit();
  for (int j = 0; j < 8; j++) {
    float ct = uT - uA.x * (float(j) + jt) * 0.125;
    if (ct <= 0.0) continue;
    float A = oe + ct, qb = bq - A * Bq, qc = oo - A * A, disc = qb * qb - qa * qc;
    if (disc < 0.0) continue;
    float qq = -(qb + (qb < 0.0 ? -1.0 : 1.0) * sqrt(disc));
    for (int s = 0; s < 2; s++) {
      float t = s == 0 ? qq / qa : qc / (abs(qq) > 1e-9 ? qq : 1e-9);
      if (t < t0 || t > t1 || A + t * Bq < 0.0) continue;
      vec3 p = uCam + rd * t; float r = max(length(p), 1e-3);
      float dd = abs(dot(p, rd) / r - Bq), mu = -dot(p, rd) / r, g = 0.45;
      float ph = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5);
      col += uLc[0] * (dens7(p) * ph * uA.x / (8.0 * max(dd, 0.12)) * pow(r * r + 0.06, -0.45));
    }
  }
  if (uB.w > 0.0) {
    float ds = (t1 - t0) / float(STEPS), t = t0 + ds * jit();
    for (int i = 0; i < STEPS; i++) { col += vec3(0.085, 0.066, 0.055) * (dens7(uCam + rd * t) * uB.w * ds * 0.9); t += ds; }
  }
  gl_FragColor = vec4(col * uGain, 0.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
#else
void main(){
  vec3 rd = normalize(vO - uCam);
  float bq = dot(uCam, rd), cq = dot(uCam, uCam) - 1.0, h = bq * bq - cq;
  if (h <= 0.0) discard;
  h = sqrt(h); float t0 = max(-bq - h, 0.0), t1 = -bq + h; if (t1 <= t0) discard;
  float ds = (t1 - t0) / float(STEPS);
  float t = t0 + ds * jit();
  vec3 col = vec3(0.0), Tr = vec3(1.0), em, sg;
#if MODE == 8
  // нарийн урсгалыг алхмаар биш аналитикаар: цацраг Y тэнхлэгт хамгийн ойртох цэг дээрх Гауссын хоолойн интеграл
  vec2 op = uCam.xz, dp = rd.xz; float dd2 = max(dot(dp, dp), 0.03);
  float tj = -dot(op, dp) / dd2, wj; vec2 cp = op + dp * tj;
  float Ij = jetI(uCam.y + rd.y * tj, wj);
  vec3 jem = mix(vec3(1.0, 0.3, 0.1), vec3(1.0, 0.74, 0.62), clamp(Ij * 0.55, 0.0, 1.0)) * (Ij * exp(-dot(cp, cp) / (wj * wj)) * 1.772 * wj / sqrt(dd2) * uB.z);
  bool jd = tj < t0 || tj > t1;
#endif
  for (int i = 0; i < STEPS; i++) {
#if MODE == 8
    if (!jd && t >= tj) { col += Tr * jem; jd = true; }
#endif
    field(uCam + rd * t, rd, em, sg);
    col += Tr * em * ds; Tr *= exp(-sg * (uTau * ds)); t += ds;
    if (max(Tr.r, max(Tr.g, Tr.b)) < 0.006) break;
  }
#if MODE == 8
  if (!jd && max(Tr.r, max(Tr.g, Tr.b)) >= 0.006) col += Tr * jem;
#endif
  gl_FragColor = vec4(col * uGain, 1.0 - dot(Tr, vec3(0.3333)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
#endif`;
// volume(S, {mode, R, pos, nl, nk, steps, gain, tau, seed}) → {mesh, u, setR}
function volume(S, o) {
  const T = S.T, NL = o.nl || 1, NK = o.nk || 0, steps = o.steps || (S.lo ? 22 : 48), sd = o.seed || [0.13, 0.57, 0.31];
  const u = { uN: { value: noiseTex(S) }, uCam: { value: new T.Vector3(0, 0, 3) }, uGain: { value: o.gain ?? 1 }, uTau: { value: o.tau ?? 1 }, uSeed: { value: new T.Vector3(sd[0], sd[1], sd[2]) },
    uA: { value: new T.Vector4() }, uB: { value: new T.Vector4() }, uC: { value: new T.Vector4(0, 0, 1, 0) }, uD: { value: new T.Vector4(0, 0, 1, 1) }, uCa: { value: new T.Vector3(1, 0.3, 0.3) }, uCb: { value: new T.Vector3(0.3, 0.5, 0.6) }, uT: { value: 0 },
    uL: { value: Array.from({ length: NL }, () => new T.Vector4(0, 0, 0, 0)) }, uLc: { value: Array.from({ length: NL }, () => new T.Vector3(1, 1, 1)) } };
  if (NK) { u.uK = { value: Array.from({ length: NK }, () => new T.Vector4(0, 0, 0, 0.05)) }; u.uKs = { value: Array.from({ length: NK }, () => new T.Vector4(0, 0, 0, 0)) }; }
  const mat = new T.ShaderMaterial({ vertexShader: VS_VOL, fragmentShader: FS_VOL, uniforms: u, defines: { MODE: o.mode, STEPS: steps, NL, NK }, side: T.BackSide, transparent: true, depthTest: false, depthWrite: false,
    blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor });
  const mesh = new T.Mesh(new T.IcosahedronGeometry(1.08, 3), mat), v = new T.Vector3();
  mesh.frustumCulled = false; mesh.renderOrder = o.order ?? 6; mesh.scale.setScalar(o.R || 1); if (o.pos) mesh.position.set(o.pos[0], o.pos[1], o.pos[2]);
  mesh.onBeforeRender = (r, sc, cam) => { v.copy(cam.position); mesh.worldToLocal(v); u.uCam.value.copy(v); };
  S.root.add(mesh);
  return { mesh, u, mat, setR(R) { mesh.scale.setScalar(R); S.V.wake(); } };
}
// жижиг, бодит хэмжээтэй «зангуу» биет (шошго, дарж очих, нислэгийн хурдны тулгуур)
function anchor(S, k, n, pos, ext, color, prio, glint) { const b = S.body({ k, n, r: ext * 2e-5, pos, proc: "flat", flat: true, color: color || "#ffe6b8", prio: prio || 0 }); b.rExt = ext; if (glint != null) dim(b, 1, glint); return b; }
// дэвсгэр/бөөгнөрлийн одод
function field(S, n, seed, f, po) {
  const rnd = SP.rng(seed), pos = new Float32Array(n * 3), pc = new Float32Array(n * 3), sz = new Float32Array(n), o = [0, 0, 0, 1, 1, 1, 1];
  for (let i = 0; i < n; i++) { f(o, rnd, i); pos[i * 3] = o[0]; pos[i * 3 + 1] = o[1]; pos[i * 3 + 2] = o[2]; pc[i * 3] = o[3]; pc[i * 3 + 1] = o[4]; pc[i * 3 + 2] = o[5]; sz[i] = o[6]; }
  return S.points(pos, pc, sz, po || {});
}
const rdir = (rnd, o) => { const c = rnd() * 2 - 1, s = Math.sqrt(1 - c * c), a = rnd() * TAU; o[0] = s * Math.cos(a); o[1] = c; o[2] = s * Math.sin(a); };
// бөмбөрцөг давхаргад тархсан дэвсгэр одод (төвөөс r0…r1 зайд)
const shellStars = (S, n, seed, r0, r1, po) => field(S, n, seed, (o, rnd) => { rdir(rnd, o); const R = r0 + rnd() * (r1 - r0); o[0] *= R; o[1] *= R; o[2] *= R; const c = SP.tempRGB(3800 + Math.pow(rnd(), 1.6) * 6000), k = 0.35 + Math.pow(rnd(), 3) * 2; o[3] = c[0] * k; o[4] = c[1] * k; o[5] = c[2] * k; o[6] = R * (0.0022 + rnd() * 0.002); }, po || { gain: 1, clamp: [1.2, 3.6], floor: 0.6, order: 2 });

const MODES = {};

/* ======================= m01 — Баганан бүтэцтэй мананцар: фото-ууршилт ======================= */
// [түлхүүр, нэр, суурийн (x, z), оройн y, зурах радиус, оройн хазайлт (x, z), толгойн радиус пк, масс M☉] — байрлал объектын нэгжээр (1 = 1.7 пк).
// Нийт ≈ 200 M☉ (McLeod нар 2015); багана тус бүрийн хуваарилалт, толгойн радиус — ойролцоо жишээ утга.
const PIL = [["I", "Багана I", [-0.28, 0.05], 0.3, 0.075, [0.03, 0], 0.12, 100], ["II", "Багана II", [0.03, -0.06], 0.12, 0.065, [-0.02, 0.02], 0.1, 60], ["III", "Багана III", [0.3, 0.08], -0.07, 0.05, [0.02, -0.01], 0.07, 40]];
const fIon = (dpc, lgQ) => Math.pow(10, lgQ) / (4 * Math.PI * Math.pow(dpc * PCCM, 2));          // см⁻² с⁻¹
const nIon = (F, rpc) => Math.sqrt(F / (ALPHA_B * rpc * PCCM));                                    // см⁻³: F ≈ α_B·n²·r
const mDot = (F, rpc) => Math.PI * Math.pow(rpc * PCCM, 2) * 1.4 * MH * nIon(F, rpc) * 1e6 * YRS * 1e6 / MSUN;   // M☉/сая жил, c_i = 10 км/с
MODES.m01 = { title: "Баганан бүтэцтэй мананцар", scene: { unit: C.PC, sun: false, sky: { mw: 0.5, gain: 0.8 }, nearMax: 1e-4, clock: { show: true, rate: 0 }, bloom: 0.7 }, make(S, X) {
  const T = S.T, RC = 1.7, BASE = -0.5, DIR = new T.Vector3(-0.2, 1, 0.35).normalize();
  const vol = volume(S, { mode: 5, R: RC, nk: 3, nl: 1, tau: 45, gain: S.lo ? 1.0 : 0.8, steps: S.lo ? 34 : 60, seed: [0.21, 0.47, 0.83] });
  const tip0 = new T.Vector3(PIL[0][2][0] + PIL[0][5][0], PIL[0][3], PIL[0][2][1] + PIL[0][5][1]), Lp = new T.Vector3();
  const star = S.star({ k: "cl", n: "NGC 6611-ийн O одод", r: 12 * RSUN_PC, pos: [0, 3, 0], temp: 42000, light: false, corona: false, prio: 9 }); star.rExt = 0.4;
  const cg = new T.Group(); S.root.add(cg);
  field(S, S.lo ? 30 : 70, 17, (o, rnd) => { rdir(rnd, o); const r = Math.pow(rnd(), 0.6) * 0.55; o[0] *= r; o[1] *= r * 0.7; o[2] *= r; const c = SP.tempRGB(7000 + rnd() * rnd() * 30000), k = 0.5 + rnd() * 1.4; o[3] = c[0] * k; o[4] = c[1] * k; o[5] = c[2] * k; o[6] = 0.008 + rnd() * 0.01; }, { parent: cg, gain: 1, clamp: [1.3, 5], order: 9 });
  const tips = PIL.map(() => new T.Vector3()), anch = PIL.map((p, i) => { const b = anchor(S, "p" + i, p[1], [0, 0, 0], 0.3, "#ffcf8a", 8 - i, 0); b.pi = i; return b; });
  S.target({ k: "wall", n: "Молекулын үүлний хана", pos: [0, BASE * RC, 0], r: RC * 0.6 });
  const ap = onTop(S.circle(0.11, { normal: [0, 0, 1], color: "#7dd3fc", opacity: 1, n: 48 })), apPos = new T.Vector3();
  S.mark(() => apPos, "Hα фотометр", { color: "#7dd3fc" });
  const srcPos = new T.Vector3(); S.mark(() => srcPos, "↑ O одод руу", { color: "#cfe0ff" });
  let f = [1, 1, 1], t = 0, run = false, sel = 0, nRec = 0;
  const lgQ = () => +X.p.lgQ, dOf = (k) => star.pos.distanceTo(tips[k]), Fof = (k) => fIon(dOf(k), lgQ());
  function upd() {
    Lp.copy(DIR).multiplyScalar(+X.p.d / RC).add(tip0);
    vol.u.uL.value[0].set(Lp.x, Lp.y, Lp.z, Math.pow(10, lgQ() - 50.301) * Math.pow(2 / RC, 2));
    star.pos.set(Lp.x * RC, Lp.y * RC, Lp.z * RC); cg.position.copy(star.pos);
    for (let k = 0; k < 3; k++) { const p = PIL[k], h = BASE + (p[3] - BASE) * f[k];
      vol.u.uK.value[k].set(p[2][0], p[2][1], h, p[4] * (0.5 + 0.5 * f[k])); vol.u.uKs.value[k].set(p[5][0] * f[k], p[5][1] * f[k], 0, 0);
      tips[k].set((p[2][0] + p[5][0] * f[k]) * RC, h * RC, (p[2][1] + p[5][1] * f[k]) * RC); anch[k].pos.copy(tips[k]); }
    srcPos.set((tip0.x + DIR.x * 0.2) * RC + 0.6, (tip0.y + DIR.y * 0.2) * RC, (tip0.z + DIR.z * 0.2) * RC); ap.position.copy(tips[sel]); apPos.set(tips[sel].x, tips[sel].y + 0.17, tips[sel].z); S.V.wake();
  }
  function pal() { const hub = X.p.pal !== "nat"; if (hub) { vol.u.uCa.value.set(1.0, 0.72, 0.22); vol.u.uCb.value.set(0.1, 0.4, 0.75); } else { vol.u.uCa.value.set(1.0, 0.3, 0.3); vol.u.uCb.value.set(0.5, 0.22, 0.28); } vol.u.uA.value.set(BASE, hub ? 1.0 : 0.85, 1, 0); S.V.wake(); }
  function card() {
    const p = PIL[sel], F = Fof(sel), md = mDot(F, p[6]);
    S.card("<h5>" + p[1] + " · Бүргэдийн мананцар (M16)</h5>" + pic("img_pillars") + "<table>" + tr("Оддоос орой хүртэл d", fmt.num(dOf(sel), 3) + " пк") + tr("Толгойн радиус r", p[6] + " пк") + tr("Үлдсэн масс", fmt.num(p[7] * f[sel], 3) + " M☉") + tr("Ионжуулагч урсгал F", fmt.sci(F, 2) + " см⁻²с⁻¹") + tr("Масс алдалт", fmt.num(md, 3) + " M☉/сая жил") + "</table><small>Зураг: NASA / ESA / STScI (Хаббл, 1995). " + (X.p.pal !== "nat" ? "Хабблын палитр: алтлаг — [S II] + Hα хүрээ, цэнхэр — [O III]." : "Байгалийн өнгө: улаан ягаан — Hα.") + "</small>");
  }
  function pick(i) { sel = clamp(i | 0, 0, 2); upd(); card(); }
  const view = (sec) => S.frame({ center: [0, -0.12 * RC, 0], w: RC * 1.9, h: RC * 1.5, dir: [0.1, 0.1, 1] }, sec);
  S.nav.onPick = (b) => { if (b && b.pi != null) { X.setParam("pil", PIL[b.pi][0]); pick(b.pi); } };
  S.clock.text = () => "t = " + fmt.num(t, 3) + " сая жил";
  return {
    goal: "Бүргэдийн мананцрын «Бүтээлийн баганууд» бол залуу O оддын хэт ягаан туяанд <b>ууршиж элэгдэж буй</b> хүйтэн молекулын үүлний үлдэгдэл. Баганын оройн гэрэлтэх хүрээний <b>Hα тодролыг</b> хэмжиж, <b>ионжуулагч урсгал F</b>, хүрээн дэх хийн нягт, <b>масс алдах хурд</b>-ыг тооцоод баганууд хэдэн сая жил оршин тогтнохыг олно.",
    kit: ["M16-ийн гурван баганын эзэлхүүнт загвар (өндөр ≈ 1.3 пк) — хооронд нь нисэж болно", "NGC 6611 бөөгнөрлийн O одод: Q ≈ 2×10⁵⁰ фотон/с (Hester нар 1996)", "Hα фотометр: ялгаруулалтын хэмжигдэхүүн EM (±3%)", "Цаг: сая жилээр; Хабблын болон байгалийн өнгөний палитр"],
    theory: "Одноос d зайд ионжуулагч фотоны урсгал <b>F = Q / (4π·d²)</b>. Q = 2×10⁵⁰ с⁻¹, d = 2 пк үед F ≈ 4×10¹¹ см⁻²·с⁻¹.<br>Баганын нягт гадаргад тусах фотон бүр гадаргаас ууршиж буй ионжсон урсгал дахь нэг рекомбинацыг нөхнө: <b>F ≈ α<sub>B</sub>·∫n²dl = α<sub>B</sub>·EM</b>. Hα-ийн тодрол EM-тэй пропорциональ тул тодролыг хэмжээд F-ийг олно.<br>Урсгалын зузаан ≈ толгойн радиус r тул хүрээн дэх нягт <b>n<sub>i</sub> ≈ (F / (α<sub>B</sub>·r))<sup>1/2</sup></b> ≈ 2000–4000 см⁻³.<br>Ионжсон хий дууны хурдаар (c<sub>i</sub> ≈ 10 км/с) холдоно: <b>Ṁ ≈ π·r²·μ·m<sub>H</sub>·n<sub>i</sub>·c<sub>i</sub></b>, μ = 1.4. Баганын нас <b>t ≈ M / Ṁ</b>.<br>Hester нар (1996) n<sub>i</sub> ≈ 4000 см⁻³, McLeod нар (2015) Ṁ ≈ 70 M☉/сая жил, нас ≈ 3 сая жил гэж хэмжсэн.",
    safety: "Гэрэл гадаргад эгц тусна, тоос фотон шингээхгүй, толгойн радиус тогтмол гэж авсан ойролцоо загвар (Bertoldi 1989). Гурван баганын масс, толгойн радиус жишээ утга. Баганын өндрийг масстай пропорциональ багасгаж зурсан; бодит элэгдэл жигд биш. Хүрээний тодролыг харагдахуйц байлгахын тулд F<sup>0.55</sup>-аар шахаж зурсан — тоон утгыг фотометрээс ав.",
    steps: ["Баганын оддын зүг харсан тал гэрэлтэж, ар тал нь харанхуй байгааг ажигла; «Багана хооронд нисэх» дар.", "Багана I-ийн оройд «Тодролыг хэмжих» дар — EM, F, n<sub>i</sub>, Ṁ, насыг хүснэгтээс унш.", "Багана II, III-ыг сонгож хэмж: одноос хол орой бүдэг байна уу?", "Оддын зай d-г өөрчилж 3-аас доошгүй удаа хэмж; график дээр lg EM – lg d шулууны налалт −2 гарахыг шалга.", "«Цагийг гүйлгэх» дарж баганууд хэрхэн элэгдэж богиносохыг үз; аль нь түрүүлж алга болох вэ?"],
    params: [
      { k: "pil", n: "Хэмжих багана", opts: PIL.map((p) => [p[0], p[1] + " — " + p[7] + " M☉"]), v: "I" },
      { k: "d", n: "O оддоос багана I-ийн орой хүртэл d", u: "пк", min: 1, max: 5, step: 0.1, v: 2 },
      { k: "lgQ", n: "Ионжуулагч фотон lg Q", u: "lg с⁻¹", min: 49, max: 50.6, step: 0.1, v: 50.3 },
      { k: "pal", n: "Өнгөний палитр", opts: [["hub", "Хабблын палитр ([S II], Hα, [O III])"], ["nat", "Байгалийн өнгө"]], v: "hub" },
      { k: "rate", n: "Цагийн хурд", opts: [[0.3, "0.3 сая жил/с"], [0.1, "0.1 сая жил/с"], [1, "1 сая жил/с"]], v: 0.3 },
    ],
    actions: [{ k: "rec", n: "Тодролыг хэмжих", pri: true, icon: "plus" }, { k: "run", n: "Цагийг гүйлгэх", icon: "play" }, { k: "in", n: "Багана хооронд нисэх", icon: "arrow" }, { k: "view", n: "Бүхэлд нь харах", icon: "eye" }],
    chart: { x: "lg d (пк)", y: "lg EM (пк·см⁻⁶)", type: "scatter", fit: true, series: [{ n: "Хэмжилт", c: "#e11d48" }] },
    cols: ["Багана", "d, пк", "lg Q", "EM, 10⁵ пк·см⁻⁶", "F, 10¹¹ см⁻²с⁻¹", "n_i, см⁻³", "Ṁ, M☉/сая жил", "Нас M/Ṁ, сая жил"],
    reset() { f = [1, 1, 1]; t = 0; run = false; nRec = 0; sel = Math.max(0, PIL.findIndex((p) => p[0] === X.p.pil)); X.act("run", { n: "Цагийг гүйлгэх" }); pal(); upd(); card(); view(0); },
    onParam(k, v) { if (k === "pil") { pick(PIL.findIndex((p) => p[0] === v)); return; } if (k === "pal") pal(); upd(); card(); },
    onAction(k) {
      if (k === "view") { view(1.2); return; }
      if (k === "in") { S.view({ pos: [0.1 * RC, -0.22 * RC, 0.46 * RC], target: [-0.26 * RC, 0.16 * RC, 0] }, 2); X.step(0); return; }
      if (k === "run") { if (t > 0 && f.every((q) => q <= 0.02)) { f = [1, 1, 1]; t = 0; } run = !run; X.act("run", { n: run ? "Түр зогсоох" : "Цагийг гүйлгэх" }); if (run) X.step(4); return; }
      const p = PIL[sel], d = dOf(sel);
      if (f[sel] <= 0.02) { X.note(p[1] + " бүрэн ууршсан байна — «Эхнээс» дарж сэргээнэ үү."); return; }
      const EM = fIon(d, lgQ()) / ALPHA_B / PCCM * (1 + 0.03 * hsh(nRec, sel + 1)), F = EM * PCCM * ALPHA_B, md = mDot(F, p[6]); nRec++;
      X.row([p[1], +d.toFixed(2), lgQ(), +(EM / 1e5).toPrecision(3), +(F / 1e11).toPrecision(3), +nIon(F, p[6]).toPrecision(3), +md.toPrecision(3), +(p[7] * f[sel] / md).toPrecision(3)]); X.plot(0, +lg(d).toFixed(3), +lg(EM).toFixed(3)); X.step(sel ? 2 : 1);
      const same = X.rows.filter((r) => r[2] === lgQ());
      if (same.length >= 3) { const ft = X.linfit(same.map((r) => [lg(r[1]), lg(r[3])])), tot = PIL.reduce((s, q, i) => s + (f[i] > 0.02 ? mDot(Fof(i), q[6]) : 0), 0); if (new Set(same.map((r) => r[1])).size >= 3) X.step(3);
        X.result("lg Q = " + lgQ() + " үеийн " + same.length + " хэмжилтээр lg EM – lg d шулууны налалт <b>" + (ft ? fmt.num(ft.a, 2) : "—") + "</b> (онолоор −2): хүрээний тодрол <b>EM = Q / (4π·d²·α<sub>B</sub>)</b> — урвуу квадратын хууль. Одоогийн нөхцөлд гурван багана нийлээд <b>≈ " + fmt.num(tot, 2) + " M☉/сая жил</b> масс алдаж байна (McLeod нар 2015: ≈ 70), үлдэх нас ердөө хэдэн сая жил. Ионжсон хүрээний нягт n<sub>i</sub> ~ 10³ см⁻³ — багана доторх молекулын хийнээс (~10⁵ см⁻³) зуу дахин сийрэг ч 10⁴ K халуун тул даралт нь баганыг шахаж, оройд нь шинэ од төрөхөд тусалдаг."); }
    },
    tick(dt) {
      if (!run) return; const h = Math.min(dt, 0.1) * (+X.p.rate || 0.3); t += h;
      for (let k = 0; k < 3; k++) if (f[k] > 0) f[k] = Math.max(0, f[k] - h * mDot(Fof(k), PIL[k][6]) / PIL[k][7]);
      upd(); if (Math.floor(t * 10) !== Math.floor((t - h) * 10)) card();
      if (f.every((q) => q <= 0.02) || t > 12) { run = false; X.act("run", { n: "Дахин эхлүүлэх" }); }
    },
    read() { const p = PIL[sel], F = Fof(sel); return [["Цаг", fmt.num(t, 3), "сая жил"], [p[1] + ": зай d", fmt.num(dOf(sel), 3), "пк"], ["Урсгал F", fmt.sci(F, 2), "см⁻²с⁻¹"], ["Хүрээний нягт n_i", fmt.num(nIon(F, p[6]), 3), "см⁻³"], ["Масс алдалт Ṁ", fmt.num(mDot(F, p[6]), 3), "M☉/сая жил"], ["Үлдсэн масс (3 багана)", fmt.num(PIL.reduce((s, q, i) => s + q[7] * f[i], 0), 3), "M☉"]]; },
    busy: () => run,
    snap: () => ({ t: +t.toFixed(3), f: f.map((q) => +q.toFixed(3)), run }),
    load(s) { if (Number.isFinite(s.t) && s.t >= 0 && s.t < 20 && Array.isArray(s.f) && s.f.length === 3 && s.f.every((q) => Number.isFinite(q) && q >= 0 && q <= 1)) { t = s.t; f = s.f.slice(); run = !!s.run; upd(); card(); } },
  };
} };

/* ======================= m02 — Молекулын үүл: CO шугамын радио зураглал ======================= */
// [түлхүүр, нэр, зай пк, загварын радиус пк, масс M☉, σ₀ км/с, турбулентын далайц км/с, хурдны градиент км/с/пк, v_LSR км/с, үр, үүлний босго] — жишээ үүлс (ойролцоо, ердийн утгууд)
const CLD = [["a", "Үүл A (Үхрийн ордны үүл төст)", 140, 6, 3000, 0.45, 0.7, 0.12, 6.2, [0.13, 0.57, 0.31], 0.36],
  ["b", "Үүл B (сийрэг, турбулент)", 300, 8, 2500, 1.3, 2.5, 0.2, -3.5, [0.71, 0.19, 0.44], 0.4],
  ["c", "Үүл C (нягт, авсаархан)", 414, 4, 3000, 0.7, 1.1, 0.3, 9, [0.37, 0.83, 0.12], 0.33]];
const ACO = 4.36, XCO = 2e20;   // M☉ (K км/с пк²)⁻¹ (гелийг тооцсон) ба см⁻² (K км/с)⁻¹
MODES.m02 = { title: "Молекулын үүл", scene: { unit: C.PC, sun: false, sky: { mw: 0.9, gain: 1 }, nearMax: 1e-4, clock: false, bloom: 0.7 }, make(S, X) {
  const T = S.T, NG = 9, GS = 0.18, NV = 81, DV = 0.25, A4 = [0, 0, 0, 0], B4 = [0, 0, 0, 0];
  const vol = volume(S, { mode: 0, R: 6, nl: 1, tau: 7, gain: S.lo ? 1.0 : 0.8, seed: CLD[0][9] });
  shellStars(S, S.lo ? 2500 : 8000, 61, 60, 200);
  const cen = anchor(S, "mc", "Молекулын үүл", [0, 0, 0], 4, "#c98a6a", 9, 0);
  const beam = onTop(S.circle(1, { normal: [0, 0, 1], color: "#fde047", opacity: 1, n: 48 })), los = onTop(S.line([[0, 0, -1], [0, 0, 1]], { color: "#fde047", opacity: 0.35 }), 8), bPos = new T.Vector3();
  S.mark(() => bPos, "радио дурангийн цацраг", { color: "#fde047" });
  const cv = document.createElement("canvas"); cv.width = cv.height = 135; cv.style.cssText = "display:block;margin:6px auto 2px;border-radius:4px"; const cx = cv.getContext("2d");
  let cl = CLD[0], K = 1, R = 6, vab = 0.5, Wm = new Float32Array(NG * NG), mapI = -1, mapAcc = 0, mapDone = false, mean = new Float32Array(NV), prof = new Float32Array(NV), nPt = 0, lastPt = null, mres = null;
  function dens(x, y, z) {   // шейдерийн MODE 0-ийн нягт (ионжилтгүй) — яг ижил томьёо
    const sd = cl[9];
    nz(x * 0.37 + sd[0], y * 0.37 + sd[1], z * 0.37 + sd[2], A4); vab = A4[2];
    nz((x + (A4[0] - 0.5) * 0.3) * 1.45 + sd[1], (y + (A4[1] - 0.5) * 0.3) * 1.45 + sd[2], (z + (A4[2] - 0.5) * 0.3) * 1.45 + sd[0], B4);
    return clamp((A4[0] * 0.62 + B4[1] * 0.38 + (B4[3] - 0.5) * 0.35 - cl[10] - 0.55 * sst(0.5, 1, Math.hypot(x, y, z))) * 3.2, 0, 1);
  }
  function column(x, y, pf) {   // харах шугамын дагуух ∫d·ds (пк); pf — хурдны профиль (нэгж талбайтай Гауссын нийлбэр)
    const zm = Math.sqrt(Math.max(0, 1 - x * x - y * y)), n = 40, ds = 2 * zm / n, sg = cl[5], kk = 1 / (sg * Math.sqrt(TAU)); let s = 0;
    for (let i = 0; i < n; i++) { const z = -zm + (i + 0.5) * ds, d = dens(x, y, z); if (d <= 0) continue; s += d * ds;
      if (pf) { const vc = cl[7] * x * R + cl[6] * (vab * 2 - 1) * 1.5, w = d * ds * R * kk; for (let j = 0; j < NV; j++) { const u = ((j - 40) * DV - vc) / sg; if (u > -4 && u < 4) pf[j] += w * Math.exp(-0.5 * u * u); } } }
    return s * R;
  }
  function observe(x, y, sidx, acc) {   // нэг цэгийн спектр: T(v) = Σ/α_CO·φ(v) + шуугиан (σ ≈ 0.15 K)
    prof.fill(0); column(x, y, prof); let W = 0, s0 = 0, s1 = 0, s2 = 0, pk = 0; const pts = [];
    for (let j = 0; j < NV; j++) { const Tv = prof[j] * K / ACO + 0.25 * hsh(j + 0.37 * sidx, sidx * 0.61 + 3); prof[j] = Tv; if (acc) acc[j] += Tv; W += Tv * DV; if (Tv > pk) pk = Tv; pts.push([+((j - 40) * DV + cl[8]).toFixed(2), +Tv.toFixed(2)]); }
    const th = Math.max(0.4, 0.2 * pk); for (let j = 0; j < NV; j++) { const Tv = prof[j]; if (Tv > th) { const v = (j - 40) * DV; s0 += Tv; s1 += Tv * v; s2 += Tv * v * v; } }
    const ok = W > 0.8 && s0 > 1.5, vc = ok ? s1 / s0 : NaN, fw = ok ? 2.355 * Math.sqrt(Math.max(0.01, s2 / s0 - vc * vc)) : NaN;
    return { pts, W, pk, vc: vc + cl[8], fw, ok };
  }
  function build(full) {
    cl = CLD.find((c) => c[0] === X.p.cloud) || CLD[0]; R = cl[3]; vol.setR(R); vol.u.uSeed.value.set(cl[9][0], cl[9][1], cl[9][2]); vol.u.uB.value.set(cl[10], 0, 2.0, 0); cen.rExt = R * 0.7;
    let sum = 0; for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++) sum += column((i - 4) * GS, (j - 4) * GS, null);
    K = cl[4] / (sum * Math.pow(GS * R, 2));   // M☉/пк³: гадаргын нягт Σ = K·∫d·ds
    Wm.fill(NaN); mapI = -1; mapDone = false; mres = null; lastPt = null; nPt = 0; mean.fill(0); X.clearRows(); X.plotClear(); X.act("map", { n: "Зураглал хийх (9×9)" });
    beam.scale.setScalar(GS * R * 0.5); los.scale.set(1, 1, R * 1.25); band(); setBeam(+X.p.bx * GS, +X.p.by * GS); drawMap(); card();
    if (full !== 2) S.frame({ center: [0, 0, 0], w: R * 2.3, h: R * 1.8, dir: [0, 0, 1] }, full ? 0 : 0.8);
  }
  function band() { const co = X.p.band !== "opt"; vol.u.uC.value.set(co ? 0.5 : 0, cl[7] * R * 0.9, co ? 0.1 : 1, 0); S.V.wake(); }
  function setBeam(x, y) { beam.position.set(x * R, y * R, 0); los.position.set(x * R, y * R, 0); bPos.set(x * R, y * R + GS * R * 0.75, 0); S.V.wake(); }
  function drawMap() {
    let mx = 1; for (let i = 0; i < Wm.length; i++) if (Wm[i] > mx) mx = Wm[i];
    cx.fillStyle = "#0b1220"; cx.fillRect(0, 0, 135, 135);
    for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++) { const w = Wm[j * NG + i]; if (!(w === w)) continue; const q = clamp(w / mx, 0, 1); cx.fillStyle = "rgb(" + Math.round(40 + 215 * Math.pow(q, 0.6)) + "," + Math.round(20 + 200 * q * q + 30 * q) + "," + Math.round(90 * (1 - q) + 30) + ")"; cx.fillRect(i * 15, (NG - 1 - j) * 15, 14, 14); }
    const bi = Math.round(+X.p.bx + 4), bj = Math.round(+X.p.by + 4); cx.strokeStyle = "#fde047"; cx.lineWidth = 1.5; cx.strokeRect(bi * 15 + 0.5, (NG - 1 - bj) * 15 + 0.5, 13, 13);
  }
  function card() {
    const el = S.card("<h5>" + esc(cl[1]) + "</h5><table>" + tr("Зай", "≈ " + cl[2] + " пк") + tr("Цацрагийн өргөн", fmt.num(GS * R, 2) + " пк (" + fmt.num(GS * R / cl[2] * 3437.75, 2) + "′)") + tr("Дүрслэл", X.p.band !== "opt" ? "¹²CO(1–0), 2.6 мм" : "үзэгдэх гэрэл") + (mres ? tr("M (CO-оор)", fmt.num(mres.M, 3) + " M☉") + tr("M вириал", fmt.num(mres.Mv, 3) + " M☉") : "") + "</table><small>W<sub>CO</sub>-ийн зураг (9×9 цэг, шар — одоогийн цацраг)." + (X.p.band !== "opt" ? " Өнгө: цэнхэр — бидэн рүү, улаан — биднээс холдож буй хий." : " Үүл гэрэл гаргахгүй, цаад оддыг халхална.") + "</small>");
    el.append(cv);
  }
  function finish() {
    let sw = 0, nd = 0, s0 = 0, s1 = 0, s2 = 0, pk = 0; for (let i = 0; i < Wm.length; i++) if (Wm[i] > 0.8) { sw += Wm[i]; nd++; }
    const pts = []; for (let j = 0; j < NV; j++) { const Tv = mean[j] / Wm.length, v = (j - 40) * DV; pts.push([+(v + cl[8]).toFixed(2), +Tv.toFixed(3)]); if (Tv > pk) pk = Tv; if (Tv > 0.08) { s0 += Tv; s1 += Tv * v; s2 += Tv * v * v; } }
    const dA = Math.pow(GS * R, 2), vc = s1 / s0, fw = 2.355 * Math.sqrt(Math.max(0.01, s2 / s0 - vc * vc)), M = ACO * sw * dA, Re = Math.sqrt(nd * dA / Math.PI), Mv = 210 * Re * fw * fw, al = Mv / M;
    mres = { M, Mv, Re, fw, al }; X.plotSet(1, pts);
    X.row(["зураглал", nd + " цэг", +pk.toFixed(2), +(vc + cl[8]).toFixed(2), +fw.toFixed(2), +(sw / Math.max(nd, 1)).toFixed(1), +(XCO * sw / Math.max(nd, 1) / 1e21).toFixed(2)]); X.step(3); card();
    X.result("<b>" + esc(cl[1]) + ":</b> шугам илэрсэн " + nd + " цэгийн W<sub>CO</sub>-г нийлбэрчлэхэд <b>M = α<sub>CO</sub>·ΣW·ΔA ≈ " + fmt.num(M, 3) + " M☉</b> (загварын үнэн утга " + fmt.num(cl[4]) + " M☉). Үр дүнтэй радиус R ≈ " + fmt.num(Re, 2) + " пк, дундаж шугамын өргөн Δv ≈ " + fmt.num(fw, 2) + " км/с → вириалын масс <b>M<sub>vir</sub> = 210·R·Δv² ≈ " + fmt.num(Mv, 3) + " M☉</b>, харьцаа α = M<sub>vir</sub> / M ≈ <b>" + fmt.num(al, 2) + "</b>. " + (al < 2 ? "α ≲ 2: таталцал турбулент хөдөлгөөнийг барьж чадна — үүл <b>холбоотой</b>, цаашид нурж од үүсгэх боломжтой." : "α ≫ 2: хийн хөдөлгөөний энерги таталцлаас хамаагүй их — үүл <b>холбоогүй</b>, гадны даралтгүй бол сарнина.") + " Хүйтэн H₂ өөрөө радио долгион цацруулдаггүй тул молекулын үүлийг CO-оор нь «жинлэдэг».");
  }
  const view = (sec) => S.frame({ center: [0, 0, 0], w: R * 2.3, h: R * 1.8, dir: [0, 0, 1] }, sec);
  return {
    goal: "Молекулын үүлний үндсэн бодис болох хүйтэн H₂ бараг цацруулдаггүй тул түүнийг <b>CO молекулын 2.6 мм-ийн радио шугамаар</b> судалдаг. Радио дурангаар үүлийг цэг цэгээр зураглаж шугамын <b>интеграл эрчим W<sub>CO</sub></b>, <b>өргөн Δv</b>, хурдыг хэмжээд үүлний <b>массыг</b> олж, таталцлаараа холбоотой эсэхийг (<b>вириалын масс</b>) тогтооно.",
    kit: ["Молекулын үүлний эзэлхүүнт загвар (3 үүл) — дотуур нь нисэж болно", "Радио дуран: ¹²CO(1–0) 115.27 ГГц, сувгийн өргөн 0.25 км/с, шуугиан ≈ 0.15 K", "9×9 цэгийн зураглал (алхам = цацрагийн өргөн)", "CO-ийн радио дүрслэл: өнгө нь харах шугамын хурдыг заана"],
    theory: "CO-ийн шугамын интеграл эрчим <b>W<sub>CO</sub> = ∫T·dv</b> (K·км/с) нь H₂-ийн баганын нягттай пропорциональ: <b>N(H₂) = X<sub>CO</sub>·W<sub>CO</sub></b>, X<sub>CO</sub> ≈ 2×10²⁰ см⁻²·(K·км/с)⁻¹ (Bolatto нар 2013).<br>Масс: <b>M = α<sub>CO</sub>·ΣW<sub>CO</sub>·ΔA</b>, α<sub>CO</sub> ≈ 4.3 M☉·(K·км/с·пк²)⁻¹ (гелийг тооцсон), ΔA — нэг цэгийн талбай (пк²).<br>Шугамын өргөн нь хийн дулааны хөдөлгөөнөөс (10 K-д ≈ 0.1 км/с) хавьгүй их — <b>турбулент</b> хөдөлгөөнийг харуулна. Шугамын төвийн хурд үүлний нэг захаас нөгөөд жигд өөрчлөгдвөл үүл эргэж байна.<br>Таталцал ба хөдөлгөөний тэнцвэр (вириалын теорем): <b>M<sub>vir</sub> = 210·R·Δv²</b> M☉ (R пк-ээр, Δv км/с-ээр; нэгэн төрлийн бөмбөрцөг).<br><b>α = M<sub>vir</sub> / M</b>: α ≲ 2 бол үүл таталцлаар холбоотой, α ≫ 2 бол сарнина.",
    safety: "Спектрийг W<sub>CO</sub> ∝ N(H₂) байхаар (оптик зузааныг шууд тооцолгүй) загварчилсан; бодит ¹²CO шугам ханадаг тул X<sub>CO</sub> нь зөвхөн дундаж утгаар зөв. Гурван үүл нь ердийн утгатай жишээ загвар. Вириалын коэффициент нягтын тархалтаас хамаарна (1/r² бол 126).",
    steps: ["Дүрслэлийг «Үзэгдэх гэрэл» болгож үүл оддыг халхалсан харанхуй толбо болохыг, дараа нь CO-оор «гэрэлтэхийг» харьцуул.", "Цацрагийг Δx, Δy-ээр шилжүүлж 3-аас доошгүй цэгт «Спектр авах» дар: T, Δv, W<sub>CO</sub>, N(H₂)-г унш.", "Зүүн, баруун захын шугамын төвийн хурдыг харьцуул — үүл эргэж байна уу?", "«Зураглал хийх» дарж 81 цэгийн W<sub>CO</sub> зураг, дундаж спектрийг ав.", "Дүгнэлтээс CO-ийн масс ба вириалын массыг харьцуулж, өөр үүл сонгон давт."],
    params: [
      { k: "cloud", n: "Үүл", opts: CLD.map((c) => [c[0], c[1]]), v: "a" },
      { k: "band", n: "Дүрслэл", opts: [["co", "CO-ийн радио шугам (2.6 мм)"], ["opt", "Үзэгдэх гэрэл"]], v: "co" },
      { k: "bx", n: "Цацрагийн шилжилт Δx", u: "алхам", min: -4, max: 4, step: 0.5, v: 0 },
      { k: "by", n: "Цацрагийн шилжилт Δy", u: "алхам", min: -4, max: 4, step: 0.5, v: 0 },
    ],
    actions: [{ k: "rec", n: "Спектр авах", pri: true, icon: "plus" }, { k: "map", n: "Зураглал хийх (9×9)", icon: "zap" }, { k: "in", n: "Үүлэн дотор нисэх", icon: "arrow" }, { k: "view", n: "Дэлхийгээс харах", icon: "eye" }],
    chart: { x: "v_LSR, км/с", y: "T, K", type: "line", series: [{ n: "Цэгийн спектр", c: "#2563eb" }, { n: "Зураглалын дундаж спектр", c: "#e11d48" }] },
    cols: ["Δx, пк", "Δy, пк", "T оргил, K", "v төв, км/с", "Δv, км/с", "W_CO, K·км/с", "N(H₂), 10²¹ см⁻²"],
    reset() { build(true); },
    onParam(k) { if (k === "cloud") build(false); else if (k === "band") { band(); card(); X.step(0); } else if (mapI < 0) { setBeam(+X.p.bx * GS, +X.p.by * GS); drawMap(); } },
    onAction(k) {
      if (k === "view") { view(1.2); return; }
      if (k === "in") { S.view({ pos: [0.12 * R, 0.05 * R, 0.3 * R], target: [-0.3 * R, 0.1 * R, -0.4 * R] }, 2.2); return; }
      if (k === "map") { if (mapI >= 0) return; Wm.fill(NaN); mean.fill(0); mapI = 0; mapAcc = 0; mapDone = false; mres = null; X.act("map", { n: "Зураглаж байна…", disabled: true }); return; }
      if (mapI >= 0) { X.note("Зураглал дуустал хүлээнэ үү."); return; }
      const x = +X.p.bx * GS, y = +X.p.by * GS, o = observe(x, y, ++nPt, null); X.plotSet(0, o.pts);
      const prev = lastPt; lastPt = o.ok ? [x * R, o.vc] : lastPt;
      X.row([+(x * R).toFixed(2), +(y * R).toFixed(2), +o.pk.toFixed(2), o.ok ? +o.vc.toFixed(2) : "—", o.ok ? +o.fw.toFixed(2) : "—", +o.W.toFixed(1), +(XCO * Math.max(o.W, 0) / 1e21).toFixed(2)]); X.step(1);
      if (!o.ok) X.note("Энэ цэгт CO шугам илэрсэнгүй (W < 3σ) — үүлний гадна байна.");
      else if (prev && Math.abs(prev[0] - x * R) > R * 0.5) X.step(2);
    },
    tick(dt) {
      if (mapI < 0) return; mapAcc += Math.min(dt, 0.1) * 14;
      while (mapAcc >= 1 && mapI < NG * NG) { mapAcc -= 1; const i = mapI % NG, j = Math.floor(mapI / NG), ii = j % 2 ? NG - 1 - i : i, o = observe((ii - 4) * GS, (j - 4) * GS, 100 + mapI, mean); Wm[j * NG + ii] = Math.max(o.W, 0); setBeam((ii - 4) * GS, (j - 4) * GS); mapI++; }
      drawMap();
      if (mapI >= NG * NG) { mapI = -1; mapDone = true; X.act("map", { n: "Зураглалыг давтах", disabled: false }); setBeam(+X.p.bx * GS, +X.p.by * GS); finish(); drawMap(); }
    },
    read() { const o = mres; return [["Цацраг Δx, Δy", fmt.num(+X.p.bx * GS * R, 2) + ", " + fmt.num(+X.p.by * GS * R, 2), "пк"], ["Зураглал", mapI >= 0 ? mapI + " / 81" : mapDone ? "дууссан" : "—"], ["M (CO-оор)", o ? fmt.num(o.M, 3) : "—", "M☉"], ["M вириал", o ? fmt.num(o.Mv, 3) : "—", "M☉"], ["α = M_vir / M", o ? fmt.num(o.al, 2) : "—"]]; },
    busy: () => mapI >= 0,
    snap: () => ({}), load() {},
  };
} };

/* ======================= m03 — Сансрын хий: 21 см шугам ба фазуудын даралтын тэнцвэр ======================= */
// [түлхүүр, нэр, байрлал (объектын нэгж, 1 = 60 пк), зурах радиус, фаз, T K, N_HI см⁻², зузаан L пк, турбулентын өргөн (FWHM) км/с, v₀ км/с]
// T, n-ийн утгууд — фаз бүрийн ердийн муж (Draine 2011, хүснэгт 1.3); тодорхой үүлс биш, жишээ загвар.
const SIGHT = [["a", "Хүйтэн үүл A", [-0.5, 0.28, 0.1], 0.09, "c", 70, 2.2e20, 2, 1.8, -4],
  ["b", "Хүйтэн үүл B", [0.05, 0.5, -0.2], 0.12, "c", 110, 3.4e20, 4, 2.2, 3],
  ["c", "Нягт хүйтэн үүл C", [-0.15, -0.42, 0.25], 0.07, "c", 45, 4.2e20, 1.6, 1.4, 8],
  ["w", "Үүл хоорондын дулаан хий", [-0.68, -0.2, 0], 0, "w", 7000, 1.5e20, 100, 9, 0],
  ["h", "Халуун бөмбөлөг", [0.42, -0.1, 0], 0, "h", 1e6, 3e19, 45, 9, 0]];
const KHI = 1.823e18, thFW = (Tk) => 0.2139 * Math.sqrt(Tk);   // см⁻² (K·км/с)⁻¹; дулааны FWHM, км/с
MODES.m03 = { title: "Сансрын хий", scene: { unit: C.PC, sun: false, sky: { mw: 0.35, gain: 0.8 }, nearMax: 1e-3, clock: false, bloom: 0.7 }, make(S, X) {
  const T = S.T, R = 60, BUB = [0.42, -0.1, 0, 0.36], HII = [0.2, -0.62, -0.3, 0.13];
  const vol = volume(S, { mode: 6, R, nk: 3, nl: 1, tau: 0, gain: S.lo ? 1.0 : 0.8, seed: [0.53, 0.29, 0.77] });
  vol.u.uD.value.set(BUB[0], BUB[1], BUB[2], BUB[3]); vol.u.uL.value[0].set(HII[0], HII[1], HII[2], HII[3]);
  SIGHT.slice(0, 3).forEach((s, i) => { vol.u.uK.value[i].set(s[2][0], s[2][1], s[2][2], s[3]); vol.u.uKs.value[i].set(1.5, 0, 0, 0); });
  const anc = SIGHT.map((s, i) => anchor(S, "s" + s[0], s[1], s[2].map((v) => v * R), s[4] === "c" ? s[3] * R : s[4] === "h" ? BUB[3] * R * 0.8 : 12, s[4] === "h" ? "#b79cff" : "#ffcf8a", 8 - i, 0));
  anchor(S, "hii", "H II муж (залуу халуун од)", [HII[0] * R, HII[1] * R, HII[2] * R], HII[3] * R, "#ff8fa0", 2, 0.5);
  { const pos = new Float32Array(15), pc = new Float32Array(15), sz = new Float32Array(5); SIGHT.forEach((s, i) => { pos[i * 3] = s[2][0] * R; pos[i * 3 + 1] = s[2][1] * R; pos[i * 3 + 2] = -1.3 * R; pc[i * 3] = 0.7; pc[i * 3 + 1] = 0.85; pc[i * 3 + 2] = 1.3; sz[i] = 0.9; }); S.points(pos, pc, sz, { gain: 1.2, clamp: [3, 6], floor: 1, order: 9 }); }
  const los = onTop(S.line([[0, 0, -1.3 * R], [0, 0, 0.95 * R]], { color: "#fde047", opacity: 0.55 }), 8), src = new T.Vector3();
  S.mark(() => src, "радио үүсгүүр (квазар)", { color: "#fde047" });
  let sg = SIGHT[0], obs = null, done = new Map(), nObs = 0;
  const comps = (s) => (s[4] === "c" ? [{ T: s[5], N: s[6], fw: Math.hypot(thFW(s[5]), s[8]), v0: s[9] }, { T: 7000, N: 1.2e20, fw: 20, v0: 0 }] : [{ T: 7000, N: s[6], fw: 20, v0: 0 }]);
  const tau0 = (c) => c.N / (KHI * c.T * 1.0645 * c.fw);
  function setSight() { sg = SIGHT.find((s) => s[0] === X.p.sight) || SIGHT[0]; los.position.set(sg[2][0] * R, sg[2][1] * R, 0); src.set(sg[2][0] * R, sg[2][1] * R + 4, -1.3 * R); obs = null; X.plotClear(); card(); S.V.wake(); }
  function band() { const b = X.p.band; vol.u.uB.value.set(b === "all" || b === "h1" ? 1 : 0, b === "all" ? 0.8 : b === "ha" ? 1.3 : 0, b === "all" ? 0.55 : b === "x" ? 1.0 : 0, 0); S.V.wake(); }
  function card() {
    const ph = sg[4] === "c" ? "хүйтэн саармаг (CNM)" : sg[4] === "w" ? "дулаан саармаг (WNM)" : "халуун ионжсон (HIM)";
    S.card("<h5>" + esc(sg[1]) + "</h5><table>" + tr("Фаз", ph) + tr("Харах шугам дахь зузаан L", sg[7] + " пк") + tr("Интеграцын хугацаа", X.p.tint + " мин") + (obs ? tr("T<sub>B</sub> оргил", fmt.num(obs.TB, 3) + " K") + tr("Шингээлт τ", obs.det ? fmt.num(obs.tau, 2) : "илрээгүй (< 3σ)") + tr("Температур", obs.Ttxt + " K") : "") + "</table><small>" + (sg[4] === "h" ? "Бөмбөлөг доторх хий ионжсон тул 21 см шугам бараг алга; температур, нягтыг рентген спектрээс авна." : sg[4] === "w" ? "Дулаан хийн шингээлт маш сул (τ ~ 10⁻³): илрүүлэхийн тулд удаан интеграц хэрэгтэй." : "Нарийн оргил — хүйтэн үүл; доорх өргөн суурь — үүлийг тойрсон дулаан хий.") + "</small>");
  }
  function observe() {
    const t = +X.p.tint, cs = comps(sg), sT = 0.5 / Math.sqrt(t), sA = 0.0068 / Math.sqrt(t), em = [], ab = []; nObs++;
    for (let j = 0; j <= 160; j++) { const v = -40 + j * 0.5; let tb = 0, tt = 0; for (const c of cs) { const tv = tau0(c) * Math.exp(-2.7726 * Math.pow((v - c.v0) / c.fw, 2)); tb += c.T * (1 - Math.exp(-tv)); tt += tv; }
      em.push([v, +(tb + sT * hsh(j, nObs + 0.5)).toFixed(3)]); ab.push([v, +((1 - Math.exp(-tt) + sA * hsh(j + 0.5, nObs * 1.7)) * 100).toFixed(3)]); }
    const c = cs[0], t0 = tau0(c), sInt = sA * 0.58 / Math.sqrt(c.fw / 0.5), det = t0 > 3 * sInt, e1 = hsh(nObs, 7), e2 = hsh(nObs, 11);
    const fw = c.fw * (1 + 0.03 * e1), TB = c.T * (1 - Math.exp(-t0)) * (1 + 0.02 * e2) + 0.3 * sT * e1, tau = det ? Math.max(t0 + sInt * e2, 1e-5) : 0;
    const o = { em, ab, fw, TB, tau, det, ph: sg[4], k: sg[0] };
    if (sg[4] === "h") { o.T = 1e6 * (1 + 0.05 * e1); o.n = 0.002 * (1 + 0.04 * e2); o.N = KHI * Math.max(TB, 0) * 1.0645 * fw; o.P = 1.9 * o.n * o.T; o.Ttxt = fmt.sci(o.T, 2) + " (рентген)"; o.det = false; }
    else if (det) { o.T = TB / (1 - Math.exp(-tau)); o.N = KHI * o.T * tau * 1.0645 * fw; o.Ttxt = fmt.num(o.T, 3); }
    else { o.T = 21.86 * fw * fw; o.N = KHI * TB * 1.0645 * fw; o.Ttxt = "> " + fmt.num(TB / (3 * sInt), 2) + ", ≤ " + fmt.num(o.T, 2); }
    if (sg[4] !== "h") { o.n = o.N / (sg[7] * PCCM); o.P = o.n * o.T; }
    obs = o; X.plotSet(0, em); X.plotSet(1, ab); card();
  }
  const view = (sec) => S.frame({ center: [0, 0, 0], w: R * 2.3, h: R * 1.8, dir: [0.1, 0.12, 1] }, sec);
  return {
    goal: "Одод хоорондын зай хоосон биш — тэнд хүйтэн үүл, дулаан сийрэг хий, сая градусын халуун бөмбөлөг зэрэгцэн оршино. Саармаг устөрөгчийн <b>21 см-ийн радио шугамыг</b> цацаргалтаар ба алсын радио үүсгүүрийн өмнөх <b>шингээлтээр</b> хэмжиж, хийн <b>температур, баганын нягт, нягт</b>-ыг олоод эдгээр эрс өөр фазууд <b>бараг ижил даралттай</b> болохыг тогтооно.",
    kit: ["Од хоорондын орчны 120 пк хэсгийн эзэлхүүнт загвар: хүйтэн үүлс, дулаан хий, халуун бөмбөлөг, H II муж", "Радио дуран: H I 21 см (1420.4 МГц), сувгийн өргөн 0.5 км/с", "5 харах шугам, тус бүрийн ард радио үүсгүүр (квазар)", "Рентген дуран (халуун бөмбөлөгт)", "21 см / Hα / рентген дүрслэл"],
    theory: "Устөрөгчийн атомын электроны спин эргэхэд 21.1 см долгион цацарна. Цацаргалтын тодролын температур: <b>T<sub>B</sub> = T<sub>s</sub>·(1 − e<sup>−τ</sup>)</b>; тод радио үүсгүүрийн өмнө шугам <b>e<sup>−τ</sup></b> дахин шингэнэ. Хоёуланг хэмжвэл <b>T<sub>s</sub> = T<sub>B</sub> / (1 − e<sup>−τ</sup>)</b> — хийн температур.<br>Баганын нягт: <b>N<sub>HI</sub> = 1.823×10¹⁸·T<sub>s</sub>·∫τ·dv</b> см⁻² (сийрэг үед 1.823×10¹⁸·∫T<sub>B</sub>·dv). Гауссын шугамд ∫ = 1.064·оргил·Δv.<br>Шугамын өргөн дулааны хөдөлгөөнөөс багагүй: <b>T ≤ 21.86·Δv²</b> K (Δv км/с-ээр) — температурын дээд хязгаар.<br>Нягт: <b>n = N<sub>HI</sub> / L</b>; даралт: <b>P/k = n·T</b> (ионжсон хийд ≈ 1.9·n<sub>e</sub>·T).<br>Хүйтэн хий τ ∝ N / (T·Δv) тул хүчтэй шингээнэ; дулаан хийн τ мянга дахин бага.",
    safety: "Хүйтэн үүлсийг харагдахуйц болгохын тулд ≈ 5 дахин томруулж зурсан (бодит зузаан L-ийг картаас ав). Үүлний зузааныг хөндлөн хэмжээтэй нь тэнцүү гэж үзсэн. Гауссын задаргааг багаж автоматаар хийнэ; хүснэгтэд гол бүрэлдэхүүний утга орно. Фазуудын T, n нь ердийн утгатай жишээ загвар; бодит орчинд тогтворгүй завсрын хий ч их байдаг.",
    steps: ["Дүрслэлийг 21 см, Hα, рентген болгон сольж фаз бүр хаана байгааг ажигла; бөмбөлөг дотор нис.", "«Хүйтэн үүл A» чиглэлд «Спектр авах» дарж нарийн оргил ба өргөн суурийг графикаас ол; «Бүртгэх» дар.", "Бусад хүйтэн үүл, дулаан хийг хэмж. Дулаан хийн шингээлт илрэхгүй бол интеграцын хугацааг 20 минутаас дээш болго.", "Халуун бөмбөлгийн чиглэлд хэмжиж 21 см шугам бараг байхгүйг хар.", "Хүснэгтийн P/k баганыг харьцуул: T нь 10 000 дахин, n нь 10 000 дахин ялгаатай ч үржвэр нь ойролцоо."],
    params: [
      { k: "sight", n: "Харах шугам", opts: SIGHT.map((s) => [s[0], s[1]]), v: "a" },
      { k: "tint", n: "Интеграцын хугацаа", u: "мин", min: 1, max: 60, step: 1, v: 5 },
      { k: "band", n: "Дүрслэл", opts: [["all", "Нийлмэл (21 см + Hα + рентген)"], ["h1", "21 см — саармаг устөрөгч"], ["ha", "Hα — ионжсон хий"], ["x", "Рентген — халуун хий"]], v: "all" },
    ],
    actions: [{ k: "spec", n: "Спектр авах (ON + OFF)", icon: "zap" }, { k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "in", n: "Бөмбөлөг дотор нисэх", icon: "arrow" }, { k: "view", n: "Бүхэлд нь харах", icon: "eye" }],
    chart: { x: "v_LSR, км/с", y: "T_B, K · шингээлт, %", type: "line", xr: [-40, 40], series: [{ n: "Цацаргалт T_B, K", c: "#2563eb" }, { n: "Шингээлт, %", c: "#e11d48" }] },
    cols: ["Чиглэл", "T_B, K", "Δv, км/с", "τ", "T, K", "N_HI, 10²⁰ см⁻²", "L, пк", "n, см⁻³", "P/k, K·см⁻³"],
    reset() { done = new Map(); nObs = 0; band(); setSight(); view(0); },
    onParam(k) { if (k === "sight") setSight(); else if (k === "band") { band(); X.step(0); } else card(); },
    onAction(k) {
      if (k === "view") { view(1.2); return; }
      if (k === "in") { S.view({ pos: [BUB[0] * R, BUB[1] * R, 0.12 * R], target: [-0.2 * R, 0.25 * R, -0.3 * R] }, 2.2); X.step(0); return; }
      if (k === "spec") { observe(); return; }
      if (!obs || obs.k !== sg[0]) observe();
      const o = obs;
      X.row([sg[1], +o.TB.toFixed(2), +o.fw.toFixed(1), o.det ? +o.tau.toPrecision(2) : (o.ph === "h" ? "—" : "< 3σ"), o.ph === "h" ? fmt.sci(o.T, 2) : (o.det ? +o.T.toPrecision(3) : "≤ " + +o.T.toPrecision(2)), +(o.N / 1e20).toPrecision(3), sg[7], +o.n.toPrecision(2), +o.P.toPrecision(3)]);
      done.set(sg[0], o); X.step(sg[4] === "c" ? 1 : sg[4] === "w" ? 2 : 3);
      if (done.size >= 3) { const ps = [...done.values()].map((q) => q.P), mn = Math.min(...ps), mx = Math.max(...ps), Ts = [...done.values()].map((q) => q.T); X.step(4);
        X.result("Хэмжсэн " + done.size + " чиглэлд температур <b>" + fmt.num(Math.min(...Ts), 2) + " K</b>-ээс <b>" + fmt.sci(Math.max(...Ts), 2) + " K</b> хүртэл ялгаатай боловч даралт <b>P/k = n·T ≈ " + fmt.num(mn, 2) + "–" + fmt.num(mx, 2) + " K·см⁻³</b> мужид (Сүүн замын дундаж ≈ 3800; Jenkins & Tripp 2011). Хүйтэн нягт үүл, дулаан сийрэг хий, халуун бөмбөлөг нь <b>даралтын тэнцвэрт</b> байгаа нэг орчны гурван фаз: n ∝ 1/T. Хүйтэн хий τ ∝ N/(T·Δv) тул шингээлтээр амархан илэрдэг бол дулаан хийн температурыг зөвхөн удаан интегралаар эсвэл шугамын өргөнөөс (T ≤ 21.86·Δv²) хязгаарлаж чадна."); }
    },
    read() { const o = obs && obs.k === sg[0] ? obs : null; return [["Чиглэл", sg[1]], ["T_B оргил", o ? fmt.num(o.TB, 3) : "—", "K"], ["Шугамын өргөн Δv", o ? fmt.num(o.fw, 3) : "—", "км/с"], ["Шингээлт τ", o ? (o.det ? fmt.num(o.tau, 2) : "< 3σ") : "—"], ["N_HI", o ? fmt.sci(o.N, 2) : "—", "см⁻²"], ["P/k", o ? fmt.num(o.P, 3) : "—", "K·см⁻³"]]; },
    busy: () => false, snap: () => ({}), load() {},
  };
} };

/* ======================= m04 — Сансрын тоос: гэрлийн цуурай ======================= */
// [түлхүүр, нэр, 1-р давхарга, үүл, 2-р давхарга, z₁ г.ж., z₂ г.ж., үүлний радиус г.ж.] — тоосны гурван жишээ бүтэц (загвар)
const ECHO = [["a", "Тоосны давхарга A (одны урд)", 1, 0, 0, 4.2, 0, 0], ["b", "Давхар давхарга B", 1, 0, 1, 2, 5.5, 0], ["c", "Одыг бүрхсэн үүл C (V838 Mon төст)", 0, 1, 0, 0, 0, 7]];
MODES.m04 = { title: "Сансрын тоос", scene: { unit: C.LY, sun: false, sky: { mw: 0.5, gain: 0.9 }, nearMax: 1e-3, clock: { show: true, rate: 0 }, bloom: 0.8 }, make(S, X) {
  const T = S.T, RV = 12, DPC = 6100, LYAS = DPC / 63241.1, PW = 0.25, TMAX = 5, NP = 81;   // Sparks нар 2008: d = 6.1 кпк; 1″ = 0.0965 г.ж.; дөлийн үргэлжлэх хугацаа ≈ 3 сар
  const vol = volume(S, { mode: 7, R: RV, steps: S.lo ? 12 : 22, gain: S.lo ? 2.2 : 2.5, seed: [0.44, 0.15, 0.68] });
  vol.u.uLc.value[0].set(0.88, 0.94, 1.12); vol.u.uD.value.set(0, 0, 1, 0);
  const star = S.star({ k: "v838", n: "Дөл гаргасан од", r: 1.2e-4, pos: [0, 0, 0], temp: 4600, light: false, corona: false, prio: 9 }); star.rExt = 3;
  const ring = onTop(S.circle(1, { normal: [0, 0, 1], color: "#fde047", opacity: 0.95, n: 160 })), tip = new T.Vector3(), mk = S.mark(() => (side ? null : tip), "ρ", { color: "#fde047" });
  const para = onTop(S.line(Array.from({ length: NP }, () => [0, 0, 0]), { color: "#7dd3fc", opacity: 0.9 }), 8), pTip = new T.Vector3(0, -0.8, RV * 0.98), eTip = new T.Vector3();
  S.mark(() => (side ? pTip : null), "← Дэлхий рүү", { color: "#e2e8f0" }); S.mark(() => (side ? eTip : null), "тэнцүү саатлын параболоид", { color: "#7dd3fc" });
  let ge = ECHO[0], t = 0.2, play = true, side = false, lastS = -1;
  const zOut = () => (ge[4] ? ge[6] : ge[5]);
  const rhoTrue = (ct) => (ge[7] ? Math.sqrt(Math.max(0, ct * (2 * ge[7] - ct))) : Math.sqrt(ct * (2 * zOut() + ct)));
  function setT() {
    vol.u.uT.value = t / RV; const pa = para.geometry.attributes.position, xm = Math.sqrt(Math.max(0, t * (2 * RV - t))) * 0.999;
    for (let i = 0; i < NP; i++) { const x = (i / (NP - 1) * 2 - 1) * xm; pa.array[i * 3] = 0; pa.array[i * 3 + 1] = x; pa.array[i * 3 + 2] = (x * x - t * t) / (2 * t); }
    pa.needsUpdate = true; eTip.set(0, xm * 0.72, (xm * xm * 0.5184 - t * t) / (2 * t)); S.V.wake();
  }
  function setRing() { const r = +X.p.ring; ring.scale.setScalar(r); tip.set(r * 0.72, r * 0.72, 0); mk.set("ρ = " + fmt.num(r, 3) + " г.ж. (" + fmt.num(r / LYAS, 3) + "″)"); S.V.wake(); }
  function build() {
    ge = ECHO.find((e) => e[0] === X.p.geo) || ECHO[0];
    vol.u.uA.value.set(PW / RV, ge[5] / RV, 0.03, ge[6] / RV); vol.u.uB.value.set(ge[2], ge[3], ge[4], X.p.dust ? 1 : 0); vol.u.uC.value.x = Math.max(ge[7], 0.1) / RV;
    X.clearRows(); X.plotClear(); card(); S.V.wake();
  }
  function card() {
    S.card("<h5>" + esc(ge[1]) + "</h5><table>" + tr("Од хүртэлх зай", "≈ 6.1 кпк") + tr("1″ нь", fmt.num(LYAS, 3) + " г.ж.") + tr("Дөлөөс хойш t", fmt.num(t, 3) + " жил") + tr("Гэрлийн туулсан зам c·t", fmt.num(t, 3) + " г.ж.") + tr("Цагираг ρ", fmt.num(+X.p.ring, 3) + " г.ж.") + "</table><small>" + (ge[7] ? "Үүл одыг бүх талаас нь бүрхсэн: цуурайн гадна ирмэгийг хэмж." : ge[4] ? "Одны урд хоёр нимгэн давхарга: гадна (том) цагиргийг хэмж." : "Одны урд нэг нимгэн тоосны давхарга: цагиргийн гадна ирмэгийг хэмж.") + " Тоос өөрөө хөдлөхгүй — зөвхөн гэрлийн дөл түүн дээгүүр «гүйнэ».</small>");
  }
  const view = (sec) => { side = false; para.visible = false; S.frame({ center: [0, 0, 0], w: RV * 2.05, h: RV * 1.65, dir: [0, 0, 1] }, sec); };
  S.clock.text = () => "дөлөөс хойш t = " + fmt.num(t, 3) + " жил";
  return {
    goal: "Од хоорондын тоос харанхуй тул бараг харагддаггүй. Харин од гэнэт дүрэлзэхэд гэрлийн дөл тоосыг дараалан гэрэлтүүлж <b>гэрлийн цуурай</b> үүсгэнэ. Цуурайн цагиргийн радиусыг хэд хэдэн удаа хэмжиж, цагираг <b>гэрлээс хурдан тэлж буй мэт</b> харагдахын учрыг олж, тоос одны урд <b>хэдэн гэрлийн жилд</b>, ямар хэлбэртэй байгааг тогтооно.",
    kit: ["Одны эргэн тойрны тоосны эзэлхүүнт загвар (радиус 12 г.ж., 3 бүтэц)", "Гэрлийн дөл: үргэлжлэх хугацаа ≈ 3 сар", "Өнцгийн хэмжигч цагираг (г.ж. ба ″; зай 6.1 кпк)", "Хажуугаас харах горим: тэнцүү саатлын параболоид", "ρ²/(c·t) – c·t график"],
    theory: "Одноос шууд ирсэн гэрлээс t хугацаагаар хоцорч ирэх гэрэл нь <b>r − z = c·t</b> нөхцөлийг хангасан тоосноос сарнина (r — одноос тоос хүртэл, z — харах шугамын дагуу бидэн рүү чиглэсэн координат). Энэ бол фокус нь од дээр байх <b>параболоид</b>: z = (ρ² − c²t²) / (2ct).<br>Одны урд z₀ зайд орших нимгэн давхарга параболоидтой огтлолцож цагираг үүсгэнэ: <b>ρ² = 2·z₀·ct + (ct)²</b> → ρ²/(ct) = 2z₀ + ct (налалт +1).<br>Одыг бүрхсэн R радиустай бөмбөлөг үүлний гадна ирмэг: <b>ρ² = 2·R·ct − (ct)²</b> → ρ²/(ct) = 2R − ct (налалт −1).<br>Цагиргийн тэлэх хурд dρ/dt = c·(z₀ + ct)/ρ нь <b>c-ээс их</b> — гэхдээ юу ч гэрлээс хурдан хөдлөөгүй: бид өөр өөр тоосыг дараалан харж байна.<br>Тоос гэрлийг урагш нь илүү сарниулдаг тул одны урд талын тоос тод харагдана. V838 Mon-ийн 2002 оны дөлийн цуурайг Хаббл яг ингэж олон жил зурагласан.",
    safety: "Гурван тоосны бүтэц нь загвар (V838 Mon-ийн бодит тоос илүү төвөгтэй). Дөлийг 3 сар үргэлжилсэн тэгш өнцөгт импульс гэж авсан. Камер хаана ч байсан цуурайг Дэлхийгээс харагдах саатлаар зурна — хажуугаас харахад параболоид хэлбэр нь ил болно. Цуурайн тодрол одноос холдох тусам 1/r²-аар буурахыг харагдахуйц байлгахын тулд бага зэрэг шахаж зурсан.",
    steps: ["Цуурай хэрхэн тэлэхийг ажигла; «Хажуугаас харах» дарж гэрэлтэж буй хэсэг параболоид дээр байгааг хар.", "Ажиглалтын хугацаа t-г сонгож, хэмжигч цагиргийг цуурайн гадна ирмэгтэй давхцуулаад «Цагиргийг бүртгэх» дар.", "t-ийн 4-өөс доошгүй утгад давт. ρ/(ct) баганаас цагираг гэрлээс хурдан тэлж буйг хар.", "Графикийн налалт (+1 эсвэл −1) ба огтлолоос тоосны хэлбэр, зайг ол.", "Өөр тоосны бүтэц сонгож давт; «Бүх тоосыг харуулах» асааж цуурай бол бүхэл үүлний нимгэн зүсэлт гэдгийг хар."],
    params: [
      { k: "geo", n: "Тоосны бүтэц", opts: ECHO.map((e) => [e[0], e[1]]), v: "a" },
      { k: "t", n: "Дөлөөс хойших хугацаа t", u: "жил", min: 0.2, max: TMAX, step: 0.1, v: 0.2 },
      { k: "ring", n: "Хэмжигч цагиргийн радиус ρ", u: "г.ж.", min: 0.5, max: 11, step: 0.05, v: 3 },
      { k: "rate", n: "Тоглуулах хурд", opts: [[0.35, "0.35 жил/с"], [0.1, "0.1 жил/с"], [1, "1 жил/с"]], v: 0.35 },
      { k: "dust", n: "Бүх тоосыг бүдэг харуулах", bool: true, v: false },
    ],
    actions: [{ k: "rec", n: "Цагиргийг бүртгэх", pri: true, icon: "plus" }, { k: "play", n: "Дөлийг дахин гаргах", icon: "zap" }, { k: "side", n: "Хажуугаас харах", icon: "arrow" }, { k: "view", n: "Дэлхийгээс харах", icon: "eye" }],
    chart: { x: "c·t, г.ж.", y: "ρ² / (c·t), г.ж.", type: "scatter", fit: true, series: [{ n: "Хэмжилт", c: "#e11d48" }] },
    cols: ["t, жил", "ρ, г.ж.", "θ, ″", "ρ / (c·t)", "ρ² / (c·t), г.ж."],
    reset() { t = 0.2; play = true; lastS = -1; build(); setRing(); setT(); view(0); },
    onParam(k, v) { if (k === "geo") { build(); t = 0.2; play = true; setT(); } else if (k === "t") { t = +v; play = false; setT(); card(); } else if (k === "ring") { setRing(); card(); } else if (k === "dust") { vol.u.uB.value.w = v ? 1 : 0; S.V.wake(); X.step(4); } },
    onAction(k) {
      if (k === "view") { view(1.2); return; }
      if (k === "side") { side = true; para.visible = true; S.frame({ center: [0, 0, 0], w: RV * 2.3, h: RV * 1.8, dir: [1, 0.14, 0.1] }, 1.2); X.step(0); return; }
      if (k === "play") { t = 0.05; play = true; setT(); return; }
      const r = +X.p.ring, tt = +t.toFixed(2);
      X.row([tt, r, +(r / LYAS).toFixed(1), +(r / tt).toFixed(2), +(r * r / tt).toFixed(2)]); X.plot(0, tt, +(r * r / tt).toFixed(2)); X.step(1);
      const ds = [...new Map(X.rows.map((q) => [q[0], q])).values()];
      if (ds.length >= 3) X.step(2);
      if (ds.length >= 4) { const f = X.linfit(ds.map((q) => [q[0], q[4]])); if (!f) return; X.step(3); const sh = f.a > 0, val = f.b / 2, tru = ge[7] || zOut();
        X.result("Таны " + ds.length + " хэмжилтээр ρ²/(ct) – ct шулууны налалт <b>" + fmt.num(f.a, 2) + "</b>, огтлол " + fmt.num(f.b, 3) + " г.ж. → " + (sh ? "тоос бол одны <b>урд z₀ ≈ " + fmt.num(val, 2) + " г.ж.</b> зайд орших нимгэн давхарга (налалт +1)" : "тоос бол одыг бүрхсэн <b>R ≈ " + fmt.num(val, 2) + " г.ж.</b> радиустай үүл (налалт −1)") + "; загварын үнэн утга " + tru + " г.ж. Цагираг дунджаар ρ/t ≈ <b>" + fmt.num(ds[ds.length - 1][3], 2) + " c</b> хурдтай тэлсэн мэт харагдана — гэвч юу ч гэрлээс хурдан хөдлөөгүй: гэрлийн дөл параболоид гадаргаар өөр өөр тоосыг дараалан гэрэлтүүлж байгаа юм. Ингэж цуурайн дараалсан зургуудаас харанхуй тоосны 3D бүтцийг сэргээдэг."); }
    },
    tick(dt) {
      if (!play) return; t = Math.min(TMAX, t + Math.min(dt, 0.1) * (+X.p.rate || 0.35)); setT();
      const s = Math.round(t * 10); if (s !== lastS) { lastS = s; X.setParam("t", clamp(s / 10, 0.2, TMAX)); card(); }
      if (t >= TMAX) play = false;
    },
    read() { const r = +X.p.ring; return [["Хугацаа t", fmt.num(t, 3), "жил"], ["Цагираг ρ", fmt.num(r, 3), "г.ж."], ["Өнцгийн радиус θ", fmt.num(r / LYAS, 3), "″"], ["Харагдах дундаж хурд ρ/t", fmt.num(r / Math.max(t, 0.05), 3), "c"], ["Онолын ирмэг (шалгах)", X.rows.length >= 4 ? fmt.num(rhoTrue(t), 3) : "4 хэмжилтийн дараа", X.rows.length >= 4 ? "г.ж." : ""]]; },
    busy: () => play,
    snap: () => ({ t: +t.toFixed(2), play }), load(s) { if (Number.isFinite(s.t) && s.t > 0 && s.t <= TMAX) { t = s.t; play = !!s.play; setT(); } },
  };
} };

/* ======================= m05 — Од үүсэх процесс: эх одны тийрэлтэт урсгал ======================= */
// Зангилаа: [нэр, 1994 оны өнцгийн зай ″, тэнгэрийн хавтгай дахь хурд км/с] — HH 34 маягийн урсгалын ердийн утгууд (Reipurth нар 2002; ойролцоо, загвар)
const KNOT = [["A", 6, 210, 1], ["B", 13.5, 195, 0.9], ["C", 21, 180, 0.75], ["D", 28.5, 160, 0.6]];
const KCOL = ["#e11d48", "#f59e0b", "#0d9488", "#2563eb"];
MODES.m05 = { title: "Од үүсэх процесс", scene: { unit: C.AU, sun: false, sky: { mw: 0.5, gain: 0.9 }, nearMax: 2, clock: { show: true, rate: 0 }, bloom: 0.8 }, make(S, X) {
  const T = S.T, RV = 22000, DPC = 414, INC = 30 * D2R, CI = Math.cos(INC), Y0 = 1994, LAM = 6562.8, K474 = 4.74047;
  const ax = new T.Vector3(CI, 0, Math.sin(INC)), s2y = (th) => th * DPC / CI, MU = KNOT.map((k) => k[2] / (K474 * DPC));
  const vol = volume(S, { mode: 8, R: RV, nk: 6, nl: 1, tau: 9, gain: S.lo ? 1.0 : 0.8, steps: S.lo ? 24 : 48, seed: [0.62, 0.35, 0.18] });
  vol.mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), ax);
  vol.u.uB.value.set(8, 3, 55, 0.006); vol.u.uLc.value[0].set(1.0, 0.84, 0.64);
  const src = S.star({ k: "src", n: "Эх од (I ангилал)", r: 3 * RSUN_AU, pos: [0, 0, 0], temp: 4000, light: false, corona: false, prio: 9 }); src.rExt = 2500;
  const dk = S.disk({ in: 30, out: 330, hot: "#ffe2b0", cool: "#a8481a", gain: 1.3, pos: [0, 0, 0] }); dk.g.quaternion.copy(vol.mesh.quaternion);
  const bowB = anchor(S, "bow", "Нумын цохилт (HH биет)", [0, 0, 0], 2500, "#ff9db0", 3, 0);
  const kp = KNOT.map(() => new T.Vector3()), cur = onTop(S.circle(330, { normal: [0, 0, 1], color: "#7dd3fc", opacity: 1, n: 40 })), tick = onTop(S.line([[0, -1100, 0], [0, 1100, 0]], { color: "#7dd3fc", opacity: 0.8 }), 8), cPos = new T.Vector3();
  KNOT.forEach((k, i) => S.mark(() => kp[i], k[0], { color: "#ffd9a8" }));
  const cm = S.mark(() => cPos, "θ", { color: "#7dd3fc" });
  let yr = Y0, blink = 0, ob = KNOT.map(() => []), vr = KNOT.map(() => null), res = KNOT.map(() => null);
  const thOf = (i, y) => KNOT[i][1] + MU[i] * (y - Y0), ki = () => Math.max(0, KNOT.findIndex((k) => k[0] === X.p.knot));
  function setYr(y) {
    yr = y; const U = vol.u.uK.value;
    KNOT.forEach((k, i) => { const s = s2y(thOf(i, y)); U[i].set(s / RV, k[3], 0.013, 0.055); kp[i].copy(ax).multiplyScalar(s); kp[i].y -= 1500; });
    U[4].set(-s2y(9 + 0.095 * (y - Y0)) / RV, 0.8, 0.013, 0.055); U[5].set(-s2y(19.5 + 0.09 * (y - Y0)) / RV, 0.6, 0.013, 0.055);
    const sb = s2y(36 + 0.08 * (y - Y0)); vol.u.uA.value.set(sb / RV, 0.075, 0.17, 0.3); bowB.pos.copy(ax).multiplyScalar(sb - 800); S.V.wake();
  }
  function setCur() { const th = +X.p.cur, s = s2y(th); cur.position.copy(ax).multiplyScalar(s); tick.position.copy(cur.position); cPos.copy(cur.position); cPos.y -= 3500; cm.set("θ = " + fmt.num(th, 4) + "″"); S.V.wake(); }
  function card() {
    const i = ki(), r = res[i], v = vr[i];
    S.card("<h5>Хербиг–Арогийн урсгал (HH 34 төст)</h5><table>" + tr("Зай d", "≈ " + DPC + " пк (Орион)") + tr("1″ нь", DPC + " а.н.") + tr("Ажиглалтын он", Math.round(yr)) + tr("Зангилаа " + KNOT[i][0] + ": μ", r ? fmt.num(r.mu, 3) + " ″/жил" : "—") + tr("v<sub>t</sub> = 4.74·μ·d", r ? fmt.num(r.vt, 3) + " км/с" : "—") + tr("v<sub>r</sub> (Hα Доплер)", v != null ? fmt.num(v, 3) + " км/с" : "—") + "</table><small>Улбар улаан — [S II] + Hα гэрэлтэх урсгал, цайвар хоёр дэлбээ — эх одны гэрлийг сарниулсан тоосон дугтуйн хөндий. Баруун дэлбээ бидэн рүү ≈ 30° хазайсан.</small>");
  }
  const view = (sec) => S.frame({ center: [RV * 0.06, 0, 0], w: RV * 1.82, h: RV * 1.0, dir: [0, 0, 1] }, sec);
  S.clock.text = () => Math.round(yr) + " он";
  return {
    goal: "Шинээр төрж буй од эргэн тойрны дискээс бодис татахын зэрэгцээ туйлуудаараа <b>хэт дууны хурдтай нарийн урсгал</b> шиднэ. Урсгалын тод зангилаануудын байрлалыг олон жилийн зайтай зургуудаас хэмжиж <b>хувийн хөдөлгөөн μ</b>, <b>хурд</b>, зангилаа бүр <b>хэдэн жилийн өмнө шидэгдсэнийг</b> олж, од тасалдан «хооллодгийг» тогтооно.",
    kit: ["Эх од, диск, тоосон дугтуй, хоёр талын тийрэлтэт урсгалын эзэлхүүнт загвар (урт ≈ 0.2 пк)", "1994–2024 оны зургууд (Хаббл маягийн нарийвчлал 0.05″)", "Урсгалын дагуух байрлал хэмжигч (″)", "Hα 6562.8 Å шугамын спектрограф (Доплер)", "θ – он график"],
    theory: "Тэнгэр дэх шилжилт: <b>μ = Δθ / Δt</b> (″/жил). Зай d (пк) мэдэгдэж байвал тэнгэрийн хавтгай дахь хурд: <b>v<sub>t</sub> = 4.74·μ·d</b> км/с. d = 414 пк, μ = 0.1 ″/жил → v<sub>t</sub> ≈ 196 км/с.<br>Харах шугамын дагуух хурд Доплерийн шилжилтээс: <b>v<sub>r</sub> = c·Δλ / λ₀</b>. Бүтэн хурд <b>v = (v<sub>t</sub>² + v<sub>r</sub>²)<sup>1/2</sup></b>, хазайлт tan i = |v<sub>r</sub>| / v<sub>t</sub>.<br>Зангилааны <b>динамик нас t = θ / μ</b> — эх одноос гарснаас хойших хугацаа. Зангилаанууд ойролцоо тэнцүү зайтай бол од тогтмол хугацааны зайтай дүрэлзэж (аккрецийн дэлбэрэлт) бодис шидсэн гэсэн үг.<br>Урсгалын хурд ~200–300 км/с нь эх одны гадаргаас зугтах хурдтай ойролцоо: v<sub>зугтах</sub> = (2GM/R)<sup>1/2</sup> (M = 0.5 M☉, R = 3 R☉ → ≈ 250 км/с) — урсгал одны ойроос, дискний дотоод захаас гардаг.",
    safety: "Зангилааны байрлал, хурд нь HH 34 маягийн урсгалын ердийн утгатай загвар; хурдыг тогтмол гэж авсан (бодитоор зангилаанууд аажим удааширна). Диск (≈ 330 а.н.) ба урсгалын өргөнийг харагдахуйц байлгахын тулд томруулсан. 1″ = 414 а.н.",
    steps: ["Урсгал, нумын цохилтын долгион, тоосон дугтуйг ажигла; «Эх од руу ойртох» дарж дискийг хар.", "1994 онд хэмжигчийг A зангилааны хамгийн тод цэгтэй давхцуулж «Байрлалыг бүртгэх» дар.", "Оныг 2004, 2014, 2024 болгож A зангилааг дахин хэмж — μ, v<sub>t</sub> хүснэгтэд гарна.", "«Спектр авах» дарж Hα шугамын Доплерийн шилжилтээс v<sub>r</sub>-ийг ол.", "B, C, D зангилааг хэмжиж динамик насыг харьцуул: дэлбэрэлт хэдэн жил тутам болсон бэ?"],
    params: [
      { k: "knot", n: "Хэмжих зангилаа", opts: KNOT.map((k) => [k[0], "Зангилаа " + k[0]]), v: "A" },
      { k: "yr", n: "Ажиглалтын он", u: "он", min: Y0, max: 2024, step: 1, v: Y0 },
      { k: "cur", n: "Хэмжигчийн байрлал θ", u: "″", min: 0, max: 40, step: 0.05, v: 6 },
    ],
    actions: [{ k: "rec", n: "Байрлалыг бүртгэх", pri: true, icon: "plus" }, { k: "spec", n: "Спектр авах", icon: "zap" }, { k: "blink", n: "30 жилийг тоглуулах", icon: "play" }, { k: "in", n: "Эх од руу ойртох", icon: "arrow" }, { k: "view", n: "Дэлхийгээс харах", icon: "eye" }],
    chart: { x: "Он", y: "θ, ″", type: "both", xr: [1992, 2026], series: KNOT.map((k, i) => ({ n: "Зангилаа " + k[0], c: KCOL[i] })) },
    cols: ["Зангилаа", "Он", "θ, ″", "μ, ″/жил", "v_t, км/с", "v_r, км/с", "Нас θ/μ, жил"],
    reset() { blink = 0; ob = KNOT.map(() => []); vr = KNOT.map(() => null); res = KNOT.map(() => null); setYr(+X.p.yr || Y0); setCur(); card(); view(0); },
    onParam(k, v) { if (k === "yr") { blink = 0; setYr(+v); card(); } else if (k === "cur") setCur(); else card(); },
    onAction(k) {
      if (k === "view") { view(1.2); return; }
      if (k === "in") { S.view({ pos: [-1500, 2600, 6500], target: [600, 0, 0] }, 2.2); X.step(0); return; }
      if (k === "blink") { blink = 1e-4; return; }
      const i = ki();
      if (k === "spec") { vr[i] = -KNOT[i][2] * Math.tan(INC) * (1 + 0.03 * hsh(i, 5)); X.note("Зангилаа " + KNOT[i][0] + ": Hα шугам Δλ = " + fmt.num(LAM * vr[i] / CKMS, 3) + " Å шилжсэн → v_r = " + fmt.num(vr[i], 3) + " км/с (бидэн рүү)."); X.step(3); card(); fin(i); return; }
      if (blink > 0) { X.note("Тоглуулж дуустал хүлээнэ үү."); return; }
      const y = Math.round(yr), th = +X.p.cur, o = ob[i].filter((q) => q[0] !== y); o.push([y, th]); o.sort((a, b) => a[0] - b[0]); ob[i] = o; X.plotSet(i, o);
      let r = null; if (o.length >= 2 && o[o.length - 1][0] - o[0][0] >= 5) { const f = X.linfit(o); if (f && f.a > 0) r = { mu: f.a, vt: K474 * f.a * DPC, age: th / f.a }; }
      res[i] = r;
      X.row(["Зангилаа " + KNOT[i][0], y, th, r ? +r.mu.toFixed(3) : "—", r ? +r.vt.toFixed(0) : "—", vr[i] != null ? +vr[i].toFixed(0) : "—", r ? +r.age.toFixed(0) : "—"]); X.step(r ? 2 : 1); card(); fin(i);
    },
    tick(dt) { if (blink > 0) { blink += Math.min(dt, 0.1) / 4; const ph = blink % 1; setYr(Y0 + 30 * ph); if (blink >= 2) { blink = 0; setYr(+X.p.yr); } } },
    read() { const i = ki(), r = res[i]; return [["Он", Math.round(yr)], ["Хэмжигч θ", fmt.num(+X.p.cur, 4), "″"], ["Зангилаа " + KNOT[i][0] + ": μ", r ? fmt.num(r.mu, 3) : "—", "″/жил"], ["v_t", r ? fmt.num(r.vt, 3) : "—", "км/с"], ["Динамик нас", r ? fmt.num(r.age, 3) : "—", "жил"], ["Одноос зай (тэнгэрт)", fmt.num(+X.p.cur * DPC, 3), "а.н."]]; },
    busy: () => blink > 0,
    snap: () => ({}), load() {},
  };
  function fin(i) {
    const r = res[i]; if (!r) return; const dn = res.map((q, j) => (q ? [KNOT[j][0], q] : null)).filter(Boolean); let txt = "";
    if (vr[i] != null) { const v = Math.hypot(r.vt, vr[i]); txt += " Доплерийн v<sub>r</sub> = " + fmt.num(vr[i], 3) + " км/с-тэй нийлүүлбэл бүтэн хурд <b>v ≈ " + fmt.num(v, 3) + " км/с</b>, урсгал тэнгэрийн хавтгайгаас <b>" + fmt.num(Math.atan(Math.abs(vr[i]) / r.vt) / D2R, 2) + "°</b> хазайсан."; }
    if (dn.length >= 2) { const ages = dn.map((q) => q[1].age).sort((a, b) => a - b); let s = 0; for (let j = 1; j < ages.length; j++) s += ages[j] - ages[j - 1]; txt += " Хэмжсэн " + dn.length + " зангилааны нас " + ages.map((a) => fmt.num(a, 2)).join(", ") + " жил — дунджаар <b>≈ " + fmt.num(s / (ages.length - 1), 2) + " жил тутам</b> нэг дэлбэрэлт: од бодисыг жигд биш, тасалдан татдаг."; X.step(4); }
    X.result("<b>Зангилаа " + KNOT[i][0] + ":</b> хувийн хөдөлгөөн μ = " + fmt.num(r.mu, 3) + " ″/жил → <b>v<sub>t</sub> = 4.74·μ·d ≈ " + fmt.num(r.vt, 3) + " км/с</b> (загварын утга " + KNOT[i][2] + "), динамик нас θ/μ ≈ <b>" + fmt.num(r.age, 2) + " жил</b>." + txt + " Ийм хурд нь эх одны гадаргын ойролцоох зугтах хурдтай тэнцүү — урсгал дискний хамгийн дотоод хэсгээс соронзон орноор шидэгддэг бөгөөд илүүдэл өнцгийн моментийг зөөж, од өсөх боломж олгодог.");
  }
} };

/* ======================= m06 — Мананцрын спектрийн шинжилгээ ======================= */
// [түлхүүр, нэр, төрөл, зай пк, E(B−V), зураг, завсрын дагуух радиус пк] — E(B−V): Орион ≈ 0.35, Хеликс ≈ 0.03, Хавч ≈ 0.52 (Miller 1973) — ойролцоо
const NEB6 = [["ori", "Орионы мананцар (M42)", "H II муж", 414, 0.35, "img_orion", 2], ["hel", "Хеликс (NGC 7293)", "гаригийн мананцар", 200, 0.03, "img_helix", 0.36], ["crab", "Хавчны мананцар (M1)", "суперновагийн үлдэгдэл", 2000, 0.52, "img_crab", 1.25]];
// төвөөс r (радиусын хувь) зайд хийн төлөв ба шугамын харьцангуй хүч — ердийн утгад тулгуурласан загвар (Орион: Esteban нар 2004; Хавч: Fesen & Kirshner 1982 — ойролцоо)
const NMOD = {
  ori: (r) => ({ T: 8300 + 1100 * r, n: 8000 * Math.exp(-2 * r), o3: 3.6 - 2 * r, n2: 0.08 + 0.3 * r, s2: 0.015 + 0.07 * r, he2: 0, he1: 3.6, cont: 0.6, v: 0 }),
  hel: (r) => ({ T: 11500 - 2200 * r, n: 110 - 60 * r, o3: 8.5 - 5 * r, n2: 0.25 + 1.6 * r, s2: 0.03 + 0.13 * r, he2: 32 * (1 - r) * (1 - r), he1: 4, cont: 0.12, v: 0 }),
  crab: (r) => ({ T: 14500 + 1500 * Math.sin(5 * r), n: 1300 - 400 * Math.cos(4 * r), o3: 9 + 3 * Math.sin(7 * r), n2: 0.9 + 0.3 * Math.cos(6 * r), s2: 0.75 + 0.2 * Math.sin(4 * r + 1), he2: 18, he1: 9, cont: 2.6, v: 900 * Math.cos(3.3 * r + 0.5) }) };
const LNS = [[4340.5, "Hγ"], [4363.2, "[O III] 4363"], [4685.7, "He II"], [4861.3, "Hβ"], [4958.9, "[O III]"], [5006.8, "[O III] 5007"], [6548.1, "[N II]"], [6562.8, "Hα"], [6583.4, "[N II]"], [6678.2, "He I"], [6716.4, "[S II] 6716"], [6730.8, "[S II] 6731"]];
const RO3 = (Tk, n) => 7.9 * Math.exp(32900 / Tk) / (1 + 4.5e-4 * n / Math.sqrt(Tk));
const RS2 = (Tk, n) => { const x = 0.01 * n / Math.sqrt(Tk); return 1.49 * (1 + 3.77 * x) / (1 + 12.8 * x); };
function kccm(lam) {   // Cardelli, Clayton & Mathis 1989, оптик муж: k(λ) = A_λ / E(B−V), R_V = 3.1
  const y = 1e4 / lam - 1.82, y2 = y * y, y3 = y2 * y, y4 = y3 * y, y5 = y4 * y, y6 = y5 * y, y7 = y6 * y;
  return 3.1 * (1 + 0.17699 * y - 0.50447 * y2 - 0.02427 * y3 + 0.72085 * y4 + 0.01979 * y5 - 0.7753 * y6 + 0.32999 * y7) + (1.41338 * y + 2.28305 * y2 + 1.07233 * y3 - 5.38434 * y4 - 0.62251 * y5 + 5.3026 * y6 - 2.09002 * y7);
}
const KL = LNS.map((l) => kccm(l[0])), KHB = KL[3], KHA = KL[7];
MODES.m06 = { title: "Мананцрын спектрийн шинжилгээ", scene: { unit: C.PC, sun: false, sky: { mw: 0.4, gain: 0.8 }, nearMax: 1e-5, clock: false, bloom: 0.7 }, make(S, X) {
  const T = S.T, Yv = new T.Vector3(0, 1, 0), av = new T.Vector3();
  const vols = {
    ori: volume(S, { mode: 0, R: 4, nl: 1, tau: 4, gain: S.lo ? 0.72 : 0.6, seed: [0.41, 0.17, 0.73] }),
    hel: volume(S, { mode: 3, R: 0.36 / 0.55, tau: 1, gain: S.lo ? 0.55 : 0.45, seed: [0.33, 0.71, 0.19] }),
    crab: volume(S, { mode: 9, R: 1.9, tau: 2, gain: S.lo ? 0.75 : 0.6, steps: S.lo ? 26 : 56, seed: [0.27, 0.66, 0.48] }) };
  vols.ori.u.uA.value.set(0.5, 0.8, 0.6, 0); vols.ori.u.uB.value.set(0.36, 0.05, 1.6, 0); vols.ori.u.uL.value[0].set(0, 0, 0, 1); vols.ori.u.uLc.value[0].set(0.7, 0.82, 1);
  vols.hel.u.uA.value.set(0.55, 0.8, 0.08, 1); vols.hel.u.uB.value.set(1, 0.085, 1, 0); vols.hel.mesh.quaternion.setFromUnitVectors(Yv, av.set(0.28, 0.37, 0.88).normalize());
  vols.crab.u.uA.value.set(1, 1, 1, 0); vols.crab.mesh.quaternion.setFromUnitVectors(Yv, av.set(0.5, 0.8, 0.3).normalize());
  const stars = {
    ori: S.star({ k: "tra", n: "Трапецийн O од (θ¹ Ori C)", r: 10 * RSUN_PC, pos: [0, 0, 0], temp: 39000, light: false, corona: false, prio: 9 }),
    hel: S.star({ k: "wd", n: "Төвийн цагаан одой", r: 0.02 * RSUN_PC, pos: [0, 0, 0], temp: 40000, light: false, corona: false, prio: 9 }),
    crab: anchor(S, "psr", "Хавчны пульсар", [0, 0, 0], 1, "#cfe0ff", 9, 0.9) };
  const slit = onTop(S.line([[-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0]], { color: "#fde047", opacity: 1, closed: true })), sPos = new T.Vector3();
  S.mark(() => sPos, "спектрографын завсар", { color: "#fde047" });
  let ob = NEB6[0], sp = null, nSp = 0, done = new Set();
  const cut = (v) => clamp(v, 0, 1);
  function setSlit() { const R = ob[6], r = +X.p.r; slit.scale.set(R * 0.04, R * 0.3, 1); slit.position.set(r * R, 0, 0); sPos.set(r * R, R * 0.2, 0); S.V.wake(); }
  function build(full) {
    ob = NEB6.find((o) => o[0] === X.p.obj) || NEB6[0];
    for (const k in vols) { vols[k].mesh.visible = k === ob[0]; stars[k].show(k === ob[0]); }
    stars[ob[0]].rExt = ob[6] * 0.8; sp = null; X.plotClear(); setSlit(); card();
    S.frame({ center: [0, 0, 0], w: ob[6] * 3.6, h: ob[6] * 2.9, dir: [0, 0, 1] }, full ? 0 : 0.8);
  }
  function take() {
    const r = +X.p.r, t = +X.p.texp, m = NMOD[ob[0]](r), ro = RO3(m.T, m.n), rs = RS2(m.T, m.n), E = ob[4], sF = 0.5 / Math.sqrt(t); nSp++;
    const i07 = 100 * m.o3, i59 = i07 / 2.98, s = 286 * m.s2, n83 = 286 * m.n2;
    const I0 = [46.8, (i07 + i59) / ro, m.he2, 100, i59, i07, n83 / 2.94, 286, n83, m.he1, s * rs / (1 + rs), s / (1 + rs)];
    const F = I0.map((v, i) => Math.max(0, v * Math.pow(10, -0.4 * E * (KL[i] - KHB)) * (1 + 0.01 * hsh(i, nSp)) + sF * hsh(i + 0.5, nSp * 1.3)));
    const hahb = F[7] / F[3], Em = Math.max(0, 2.5 / (KHB - KHA) * lg(hahb / 2.86)), dr = (i) => F[i] * Math.pow(10, 0.4 * Em * (KL[i] - KHB));
    sp = { k: ob[0], r, F, hahb, E: Em, ro: F[1] > 2.5 * sF * 0.58 ? (dr(4) + dr(5)) / dr(1) : NaN, rs: F[10] / Math.max(F[11], 1e-6), s2ha: (F[10] + F[11]) / F[7], he2: F[2] / F[3], cont: m.cont, v: m.v, t };
    plot(); card();
  }
  function plot() {
    if (!sp) return; const red = X.p.win === "r", l0 = red ? 6520 : 4300, dl = red ? 0.8 : 2.5, sgm = 2.1, kk = 1 / (sgm * Math.sqrt(TAU)), sN = 0.25 / Math.sqrt(sp.t), pts = [];
    for (let j = 0; j <= 300; j++) { const lam = l0 + j * dl; let y = sp.cont * (1 + 0.04 * Math.sin(lam / 90));
      for (let i = 0; i < LNS.length; i++) { const u = (lam - LNS[i][0] * (1 + sp.v / CKMS)) / sgm; if (u > -5 && u < 5) y += sp.F[i] * kk * Math.exp(-0.5 * u * u); }
      pts.push([+lam.toFixed(1), +Math.max(0.03, y + sN * hsh(j, nSp + (red ? 40 : 0))).toFixed(3)]); }
    X.plotSet(0, pts);
    X.chartCfg({ lines: LNS.filter((l) => (red ? l[0] > 6000 : l[0] < 6000) && /4363|Hβ|5007|Hα|6716|He II/.test(l[1])).map((l) => ({ x: +(l[0] * (1 + sp.v / CKMS)).toFixed(1), n: l[1].replace(" 6716", ""), c: "#94a3b8" })) });
  }
  const Tm = () => +X.p.Te, nm = () => Math.pow(10, +X.p.lgn);
  const solveT = (ro, n) => { let Tk = 10000; for (let i = 0; i < 30; i++) Tk = 32900 / Math.log(ro * (1 + 4.5e-4 * n / Math.sqrt(Tk)) / 7.9); return Tk; };
  const solveN = (rs, Tk) => { const x = (1.49 - rs) / (12.8 * rs - 1.49 * 3.77); return x > 0 ? x * Math.sqrt(Tk) / 0.01 : NaN; };
  const cls = () => (sp.s2ha > 0.4 ? "цохилт / синхротрон (SNR)" : sp.he2 > 0.1 ? "гаригийн мананцар" : "H II муж");
  function card() {
    const q = sp && sp.k === ob[0] ? sp : null;
    S.card("<h5>" + esc(ob[1]) + "</h5>" + pic(ob[5]) + "<table>" + tr("Төрөл", ob[2]) + tr("Зай", "≈ " + fmt.num(ob[3]) + " пк") + tr("Завсрын байрлал", fmt.num(+X.p.r * ob[6], 2) + " пк") + (q ? tr("Hα / Hβ", fmt.num(q.hahb, 3)) + tr("[O III] 5007 / Hβ", fmt.num(q.F[5] / q.F[3], 3)) + tr("[S II] / Hα", fmt.num(q.s2ha, 2)) + tr("He II 4686 / Hβ", q.he2 < 0.02 ? "илрээгүй" : fmt.num(q.he2, 2)) : "") + "</table><small>Зураг: NASA / ESA / STScI / JPL-Caltech. Улаан — Hα, ногоон цэнхэр — [O III]." + (ob[0] === "crab" ? " Цэнхэр туяа — пульсарын салхины синхротрон цацраг." : "") + "</small>");
  }
  return {
    goal: "Мананцрын гэрлийг спектрт задлахад тасралтгүй солонго биш, цөөн тод <b>ялгаруулалтын шугам</b> харагдана. Шугамуудын <b>эрчмийн харьцаанаас</b> хийн <b>электроны температур T<sub>e</sub></b> ([O III]), <b>нягт n<sub>e</sub></b> ([S II]), тоосны <b>улайлт</b> (Hα/Hβ)-ыг хэмжиж, H II муж, гаригийн мананцар, суперновагийн үлдэгдлийг спектрээр нь ялгана.",
    kit: ["3 мананцрын эзэлхүүнт загвар: Орион (H II муж), Хеликс (гаригийн мананцар), Хавч (суперновагийн үлдэгдэл)", "Урт завсартай спектрограф: 4300–5050 Å ба 6520–6760 Å, нарийвчлал ≈ 5 Å", "Шугамын эрчмийн хэмжилт (Hβ = 100)", "T<sub>e</sub>, n<sub>e</sub>-ийн онолын харьцааны загвар"],
    theory: "<b>Температур.</b> O⁺⁺ ионы 4363 Å шугам өндөр түвшнээс гардаг тул зөвхөн халуун хийд өдөөгдөнө: <b>(I<sub>4959</sub> + I<sub>5007</sub>) / I<sub>4363</sub> = 7.90·e<sup>32 900/T</sup> / (1 + 4.5×10⁻⁴·n<sub>e</sub>/√T)</b>. T = 10 000 K → ≈ 212; 8 000 K → ≈ 480.<br><b>Нягт.</b> S⁺-ийн 6716, 6731 Å шугамын харьцаа мөргөлдөөний давтамжаас хамаарна: сийрэг хийд ≈ 1.45, нягт хийд ≈ 0.44; <b>R = 1.49·(1 + 3.77x) / (1 + 12.8x)</b>, x = 0.01·n<sub>e</sub>/√T.<br><b>Улайлт.</b> Рекомбинацын онолоор Hα/Hβ = 2.86 (T = 10⁴ K). Тоос цэнхэр гэрлийг илүү шингээдэг тул харьцаа өснө: <b>E(B−V) = 2.33·lg[(Hα/Hβ) / 2.86]</b>. Бусад шугамыг энэ утгаар засна.<br><b>Төрөл.</b> [S II]/Hα > 0.4 бол хий одны гэрлээр биш, цохилтын долгион эсвэл хатуу цацрагаар өдөөгдсөн (суперновагийн үлдэгдэл); He II 4686 Å хүчтэй бол төвийн од 60 000 K-ээс халуун (гаригийн мананцар).",
    safety: "[O III], [S II]-ийн томьёо нь ойролцоо (Osterbrock & Ferland 2006; McCall 1984). Мананцар бүрийн T<sub>e</sub>, n<sub>e</sub>, шугамын хүч нь нийтлэгдсэн ердийн утгад тулгуурласан загвар бөгөөд байрлалаас жигд хамаарна гэж авсан. Хавчны утаслагууд ±1000 км/с хүртэл хурдтай тул шугамууд нь шилжинэ. Сул 4363 Å шугамыг найдвартай хэмжихэд урт экспоз хэрэгтэй.",
    steps: ["Мананцрыг сонгож, улаан Hα ба ногоон цэнхэр [O III] бүсийн байрлалыг ажигла; дотор нь нис.", "Завсрыг байрлуулж «Спектр авах» дар; цэнхэр, улаан цонхыг сольж шугамуудыг тань.", "Гүйлгэгчээр T<sub>e</sub>, n<sub>e</sub>-г өөрчилж загварын харьцааг хэмжсэн [O III], [S II] харьцаатай тэнцүүл.", "«Бүртгэх» дарж T<sub>e</sub>, n<sub>e</sub>, улайлт, төрлийг хүснэгтэд оруул.", "Гурван мананцрыг хэмжиж харьцуул: аль нь хамгийн нягт, аль нь хамгийн халуун бэ?", "Экспозыг 1 мин болгож 4363 Å шугам шуугианд дарагдахыг хар."],
    params: [
      { k: "obj", n: "Мананцар", opts: NEB6.map((o) => [o[0], o[1]]), v: "ori" },
      { k: "r", n: "Завсрын байрлал r / R", min: 0.1, max: 0.95, step: 0.05, v: 0.3 },
      { k: "texp", n: "Экспозын хугацаа", u: "мин", min: 1, max: 60, step: 1, v: 20 },
      { k: "win", n: "Спектрийн цонх", opts: [["b", "Цэнхэр: 4300–5050 Å (Hγ, [O III], Hβ)"], ["r", "Улаан: 6520–6760 Å (Hα, [N II], [S II])"]], v: "b" },
      { k: "Te", n: "Загвар: T_e", u: "K", min: 5000, max: 20000, step: 100, v: 10000 },
      { k: "lgn", n: "Загвар: lg n_e", u: "lg см⁻³", min: 1, max: 4.5, step: 0.05, v: 2 },
    ],
    actions: [{ k: "spec", n: "Спектр авах", icon: "zap" }, { k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "in", n: "Дотогш нисэх", icon: "arrow" }, { k: "view", n: "Дэлхийгээс харах", icon: "eye" }],
    chart: { x: "λ, Å", y: "Эрчим (харьцангуй, lg хуваарь)", type: "line", logy: true, series: [{ n: "Спектр", c: "#0d9488" }] },
    cols: ["Мананцар", "r / R", "Hα/Hβ", "E(B−V)", "[O III] харьцаа", "T_e, K", "[S II] харьцаа", "n_e, см⁻³", "[S II]/Hα", "Төрөл"],
    reset() { done = new Set(); nSp = 0; build(true); },
    onParam(k) { if (k === "obj") build(false); else if (k === "r") { setSlit(); card(); } else if (k === "win") plot(); else if ((k === "Te" || k === "lgn") && sp) X.step(2); },
    onAction(k) {
      if (k === "view") { S.frame({ center: [0, 0, 0], w: ob[6] * 3.6, h: ob[6] * 2.9, dir: [0, 0, 1] }, 1.2); return; }
      if (k === "in") { const R = ob[6]; S.view({ pos: [0.3 * R, 0.12 * R, 0.4 * R], target: [-R, 0.25 * R, -R] }, 2.2); X.step(0); return; }
      if (k === "spec") { take(); X.step(1); return; }
      if (!sp || sp.k !== ob[0] || sp.r !== +X.p.r) take();
      const q = sp, Tk = Tm(), n = nm(), okO = q.ro === q.ro, dO = okO ? RO3(Tk, n) / q.ro - 1 : NaN, dS = RS2(Tk, n) / q.rs - 1;
      X.row([ob[1].split(" (")[0], q.r, +q.hahb.toFixed(2), +q.E.toFixed(2), okO ? +q.ro.toPrecision(3) : "4363 илрээгүй", Tk, +q.rs.toFixed(2), +n.toPrecision(2), +q.s2ha.toFixed(2), cls()]); X.step(3);
      if (!okO) { X.note("[O III] 4363 Å шугам шуугианаас ялгарсангүй — экспозын хугацааг уртасгана уу."); return; }
      if (Math.abs(dO) > 0.1 || Math.abs(dS) > 0.07) { X.note("Загвар хэмжилттэй таарахгүй байна: [O III] харьцаа " + (dO > 0 ? "их — T_e-г өсгө" : dO < -0.1 ? "бага — T_e-г бууруул" : "таарсан") + "; [S II] харьцаа " + (dS > 0.07 ? "их — n_e-г өсгө" : dS < -0.07 ? "бага — n_e-г бууруул" : "таарсан") + "."); return; }
      done.add(ob[0]); if (done.size >= 2) X.step(4);
      const nS = solveN(q.rs, Tk), tS = solveT(q.ro, n);
      X.result("<b>" + esc(ob[1]) + "</b> (r = " + q.r + " R): Hα/Hβ = " + fmt.num(q.hahb, 3) + " → <b>E(B−V) ≈ " + fmt.num(q.E, 2) + "</b>; улайлтыг зассан [O III] харьцаа " + fmt.num(q.ro, 3) + " → <b>T<sub>e</sub> ≈ " + fmt.num(Tk) + " K</b> (нарийн шийд " + fmt.num(tS, 3) + " K); [S II] 6716/6731 = " + fmt.num(q.rs, 2) + " → <b>n<sub>e</sub> ≈ " + fmt.num(n, 2) + " см⁻³</b>" + (nS === nS ? " (нарийн шийд " + fmt.num(nS, 2) + ")" : "") + ". [S II]/Hα = " + fmt.num(q.s2ha, 2) + ", He II/Hβ = " + fmt.num(q.he2, 2) + " → спектрээр: <b>" + cls() + "</b>. " + (done.size >= 2 ? "Бүх мананцар ≈ 10⁴ K орчим температуртай (хориотой шугамууд хийг хөргөж «термостат» болдог) боловч нягт нь хэдэн арваас хэдэн мянган см⁻³ хүртэл зуу дахин ялгаатай." : "Өөр мананцар хэмжиж харьцуул."));
    },
    read() { const q = sp && sp.k === ob[0] ? sp : null, Tk = Tm(), n = nm(); return [["[O III] харьцаа: хэмжсэн", q ? (q.ro === q.ro ? fmt.num(q.ro, 3) : "илрээгүй") : "—"], ["[O III] харьцаа: загвар", fmt.num(RO3(Tk, n), 3)], ["[S II] 6716/6731: хэмжсэн", q ? fmt.num(q.rs, 3) : "—"], ["[S II] 6716/6731: загвар", fmt.num(RS2(Tk, n), 3)], ["E(B−V)", q ? fmt.num(q.E, 2) : "—", "хэмжээ"], ["n_e (загвар)", fmt.num(n, 2), "см⁻³"]]; },
    busy: () => false, snap: () => ({}), load() {},
  };
} };

L.sim("nex", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
