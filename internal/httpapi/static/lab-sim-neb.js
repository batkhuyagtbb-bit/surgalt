/* surgalt.mn — сансар судлалын хөдөлгүүр «neb»: «Сансрын орон зай ба мананцар» салбарын эхний 6 лаборатори (nebula-1 … nebula-6).
   Kit: lab-sim-spk.js (SGSpace). Мананцрыг kit-ийн хөвсгөр (billboard) үүлээр биш, ӨӨРИЙН эзэлхүүнт шейдерээр зурна:
   хязгаарлах бөмбөрцөг дотор цацраг алхуулж (raymarch), давтагддаг 64³ 3D шуугианы текстурээс нягтыг уншина —
   Hα (улаан), [O III] (ногоон цэнхэр), одны гэрлийн сарнил (цэнхэр), тоосны шингээлт (улаан талдаа сул). Дотуур нь нисэж болно.
     m01 — од үүсэх бүс: Жинсийн масс, чөлөөт уналтын хугацаа, цөмүүдийн нуралт
     m02 — эмиссион мананцар: Стрёмгрений бөмбөрцгийн радиус (Q, n)
     m03 — ойлтын мананцар: сарнисан гэрлийн өнгө, λ^−α хууль, тоосны ширхгийн хэмжээ
     m04 — харанхуй мананцар (Барнард 68): улайлт E(B−V) → A_V → баганын нягт → масс
     m05 — гаригийн мананцар: өнцгийн радиус + [O III] шугамын хуваагдал → тэлэлтийн нас
     m06 — суперновагийн үлдэгдэл: тэсрэлтийн долгионы R(t) — чөлөөт тэлэлт, Седов–Тейлор (t^0.4), цацрагийн үе
   Эх сурвалж (тайлбар доторх тоонууд):
     O оддын T_eff, lg Q(H), масс — Martins, Schaerer & Hillier 2005 (A&A 436, 1049), хүснэгт 1; B0 V — ойролцоо.
     α_B = 2.59×10⁻¹³ см³/с (T = 10⁴ K) — Osterbrock & Ferland, «Astrophysics of Gaseous Nebulae».
     N_H / E(B−V) = 5.8×10²¹ см⁻² — Bohlin, Savage & Drake 1978; A_V = 15.9·E(H−K), A_J,H,K / A_V = 0.282, 0.175, 0.112 — Rieke & Lebofsky 1985.
     Барнард 68: d ≈ 125 пк, R ≈ 12 500 а.н., M ≈ 2.1 M☉, төвд A_V ≈ 35 — Alves, Lada & Lada 2001 (Nature 409, 159).
     Хеликс: O'Dell, McCullough & Meixner 2004 (AJ 128, 2339); M27: O'Dell нар 2002; M57: O'Dell нар 2007, 2013 — өнцөг, хурд ойролцоо.
     Седов–Тейлор: R = 1.15 (E t² / ρ)^(1/5); цацрагийн үе: t ≈ 2.9×10⁴ E₅₁^(4/17) n^(−9/17) жил — Blondin нар 1998.
     Cas A: d = 3.4 кпк (Reed нар 1995), дэлбэрэлт ≈ 1681 он (Fesen нар 2006); Хунгийн гогцоо: d = 735 пк (Fesen нар 2018). */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { C, fmt, TAU, D2R, clamp, lerp, esc } = SP;
const PCCM = 3.0857e18, MH = 1.6726e-24, KB = 1.3807e-16, GG = 6.674e-8, MSUN = 1.989e33, YRS = 3.156e7, ALPHA_B = 2.59e-13;
const RSUN_PC = 2.2546e-8, ASEC = 206265, PC_KMS_YR = 977813;   // 1 пк / (1 км/с) = 977 813 жил
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hsh = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7 + 1.3) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };   // тогтмол «багажийн шуугиан» −1…1
const lg = (x) => Math.log10(x);
const asset = (n) => { try { return window.SGPro.asset("space/" + n + ".webp"); } catch { return ""; } };
const pic = (n) => { const a = n ? asset(n) : ""; return a ? '<img src="' + esc(a) + '" width="150" alt="">' : ""; };
const dim = (b, s, k) => { const u = b.glint?.material?.uniforms; if (u) { u.uS.value *= s; u.uK.value = k; } return b; };
const onTop = (ln, order) => { ln.renderOrder = order || 9; ln.material.depthTest = false; return ln; };

/* ======================= давтагддаг 3D шуугиан (Перлин, 64³ RGBA) =======================
   R — fbm, G — хяртай (ridged) fbm: утаслаг бүтэц, B — бие даасан fbm, A — нарийн ширхэгтэй fbm. Хуудсанд нэг л удаа тооцно. */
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
  if (S._nebNz) return S._nebNz;
  const T = S.T, z = noiseData(), t = new T.Data3DTexture(z.d, z.N, z.N, z.N);
  t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.generateMipmaps = false; t.needsUpdate = true;
  S.onDispose(() => { try { t.dispose(); } catch {} }); S._nebNz = t; return t;
}

/* ======================= эзэлхүүнт мананцрын шейдер =======================
   Объектын огторгуйд нэгж бөмбөрцөг (|p| ≤ 1). uCam — камерын байрлал объектын координатаар (render бүрд CPU дээр тооцно).
   field(p) → em (нэгж уртад ялгаруулах гэрэл), sg (шингээлтийн коэффициент, өнгө тус бүрээр). Урдаас хойш нийлбэрчилнэ.
   MODE 0 — H II муж + молекулын үүл (+ NK нягт цөм) · 1 — ойлтын тоос (HG фазын функц) · 2 — харанхуй бөөм (үржүүлэх холимог)
   MODE 3 — гаригийн мананцрын бүрхүүл · 4 — суперновагийн үлдэгдлийн бүрхүүл. */
const VS_VOL = "varying vec3 vO; void main(){ vO = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const FS_VOL = `
precision highp float; precision highp sampler3D;
uniform sampler3D uN; uniform vec3 uCam; uniform float uGain; uniform float uTau; uniform vec3 uSeed; uniform vec4 uA; uniform vec4 uB; uniform vec3 uExt;
uniform vec4 uL[NL]; uniform vec3 uLc[NL];
#if NK > 0
uniform vec4 uK[NK]; uniform vec4 uKs[NK];
#endif
varying vec3 vO;
const vec3 HA = vec3(1.0, 0.15, 0.2), O3 = vec3(0.1, 0.85, 0.6), DUST = vec3(0.75, 1.0, 1.32);
#if MODE == 0
// uA: x — ионжилтын фронтын радиус, y — [O III]-ийн жин, z — фронтын тэгш бус байдал · uB: x — үүлний босго, y — сарнилын жин, z — од хоорондын гэрлийн сарнил (үүлний бүдэг туяа)
void field(vec3 p, vec3 rd, out vec3 em, out vec3 sg){
  float r = length(p);
  vec4 a = texture(uN, p * 0.37 + uSeed);
  vec4 b = texture(uN, (p + (a.xyz - 0.5) * 0.3) * 1.45 + uSeed.yzx);
  float env = 1.0 - smoothstep(0.72, 1.0, r);
  float d = clamp((a.r * 0.62 + b.g * 0.38 + (b.a - 0.5) * 0.35 - uB.x - 0.55 * smoothstep(0.5, 1.0, r)) * 3.2, 0.0, 1.0);
  vec3 e = vec3(0.0);
#if NK > 0
  for (int k = 0; k < NK; k++) { vec3 dk = p - uK[k].xyz; float d2 = dot(dk, dk); d += exp(-d2 / (uK[k].w * uK[k].w)) * uKs[k].x;
    e += mix(vec3(1.0, 0.5, 0.2), vec3(0.62, 0.78, 1.0), uKs[k].z) * (uKs[k].y * 0.012 / (d2 + 0.0015)); }
  e *= 0.06 + min(d, 1.5);
#endif
  vec3 dl = p - uL[0].xyz; float dist = length(dl);
  float q = dist / max(uA.x * (1.0 - 0.5 * uA.z + uA.z * a.b), 1e-4);
  float ion = (1.0 - smoothstep(0.88, 1.02, q)) * step(1e-3, uA.x);
  float cav = smoothstep(0.06, 0.5, q);
  float dn = d * (1.0 - ion), di = (0.22 + 0.9 * min(d, 1.0)) * env;
  float rim = exp(-pow((q - 0.96) / 0.07, 2.0)) * (0.25 + min(d, 1.0)) * env * step(1e-3, uA.x);
  em = HA * (ion * cav * di * di * 1.6 + rim * 1.5) + O3 * (uA.y * ion * (1.0 - smoothstep(0.2, 0.78, q)) * (0.2 + di) * 1.3) + e;
  for (int i = 0; i < NL; i++) { vec3 v = p - uL[i].xyz; em += uLc[i] * (uL[i].w * uB.y * dn / (dot(v, v) + 0.012)); }
  em += vec3(0.105, 0.068, 0.048) * (uB.z * dn * (0.25 + 1.5 * b.g * b.g));
  sg = DUST * (dn + 0.03 * ion * d);
}
#elif MODE == 1
// uA: x — α (сарнил ∝ λ^−α), y — HG-ийн g · uB: x — үүлний босго, y — Hα-ийн жин (халуун од)
void field(vec3 p, vec3 rd, out vec3 em, out vec3 sg){
  float r = length(p);
  vec4 a = texture(uN, p * 0.3 + uSeed);
  vec3 w = p + (a.xyz - 0.5) * 0.5;
  vec4 b = texture(uN, vec3(w.x * 0.5 + w.y * 0.4, w.y * 2.7 - w.x * 0.7, w.z * 1.1) + uSeed.zxy);
  float d = clamp((a.r * 0.5 + b.g * 0.62 + (b.a - 0.5) * 0.4 - uB.x - 0.6 * smoothstep(0.45, 1.0, r)) * 3.0, 0.0, 1.0);
  vec3 kc = pow(vec3(0.9016, 1.0, 1.1828), vec3(uA.x));
  float g = uA.y, g2 = g * g; em = vec3(0.0);
  for (int i = 0; i < NL; i++) { vec3 v = p - uL[i].xyz; float d2 = dot(v, v) + 0.004; float mu = -dot(rd, v) * inversesqrt(d2);
    float ph = (1.0 - g2) / pow(1.0 + g2 - 2.0 * g * mu, 1.5);
    em += (uLc[i] * kc * ph + HA * uB.y * exp(-d2 * 30.0) * 3.0) * (uL[i].w * 0.011 * d / d2); }
  sg = DUST * d * 0.6;
}
#elif MODE == 2
// uA: x — цөмийн радиус r0, y — захын радиус, w — сэмэрсэн захын жин · uExt — өнгө тус бүрийн шингээлт
void field(vec3 p, vec3 rd, out vec3 em, out vec3 sg){
  float r = length(p);
  vec4 a = texture(uN, p * 0.8 + uSeed); vec4 b = texture(uN, p * 2.3 + uSeed.yzx);
  float prof = 1.0 / (1.0 + r * r / (uA.x * uA.x));
  float re = length(p + (a.xyz - 0.5) * 0.3);
  float edge = 1.0 - smoothstep(uA.y * (0.72 + 0.35 * b.g), uA.y * (1.0 + 0.35 * b.g), re);
  float wisp = clamp((a.g * 0.6 + b.a * 0.5 - 0.6) * 3.0, 0.0, 1.0) * (1.0 - smoothstep(0.55, 1.0, r)) * uA.w;
  em = vec3(0.0); sg = uExt * (prof * edge * (0.7 + 0.6 * b.r) + wisp * 0.012);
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
#else
// uA: x — цохилтын долгионы радиус, y — ирмэгийн зузаан, z — атираа · uB: x — шидэгдсэн бодис, y — рентген (халуун хий), z — оптик утаслаг, w — гялбаа
void field(vec3 p, vec3 rd, out vec3 em, out vec3 sg){
  float r = length(p); vec3 dir = p / max(r, 1e-4);
  vec4 a = texture(uN, dir * 0.9 + uSeed);
  vec4 b = texture(uN, p * 2.1 + uSeed.yzx);
  vec4 c = texture(uN, dir * 2.3 + vec3(r * 1.6) + uSeed.zxy);
  float rs = uA.x * (1.0 + uA.z * (a.r - 0.5));
  float x = (r - rs) / uA.y; float rim = exp(-x * x);
  float fil = smoothstep(0.55, 0.9, c.g);
  float sh2 = exp(-pow((r - rs * 0.96) / (uA.y * 1.1), 2.0));
  float inside = 1.0 - smoothstep(rs * 0.96, rs, r);
  float hot = inside * (0.1 + 0.9 * pow(r / rs, 6.0)) * (0.5 + b.r);
  float ej = smoothstep(0.54, 0.74, b.a * 0.6 + c.a * 0.4) * (1.0 - smoothstep(rs * 0.6, rs * 0.86, r)) * smoothstep(rs * 0.15, rs * 0.42, r);
  vec3 ejc = mix(vec3(1.0, 0.42, 0.1), vec3(0.2, 1.0, 0.42), smoothstep(0.35, 0.65, b.b));
  em = uB.x * ejc * ej * 3.2 + uB.y * (vec3(0.2, 0.36, 1.0) * hot * 0.3 + vec3(0.5, 0.72, 1.0) * rim * 1.3)
     + uB.z * sh2 * fil * (HA * 4.5 * (0.3 + b.r) + O3 * 3.0 * b.b) + vec3(1.0, 0.9, 0.75) * (uB.w * exp(-r * r * 40.0) * 20.0);
  sg = vec3(0.0);
}
#endif
void main(){
  vec3 rd = normalize(vO - uCam);
  float bq = dot(uCam, rd), cq = dot(uCam, uCam) - 1.0, h = bq * bq - cq;
  if (h <= 0.0) discard;
  h = sqrt(h); float t0 = max(-bq - h, 0.0), t1 = -bq + h; if (t1 <= t0) discard;
  float ds = (t1 - t0) / float(STEPS);
  float t = t0 + ds * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  vec3 col = vec3(0.0), Tr = vec3(1.0), em, sg;
  for (int i = 0; i < STEPS; i++) {
    field(uCam + rd * t, rd, em, sg);
    col += Tr * em * ds; Tr *= exp(-sg * (uTau * ds)); t += ds;
    if (max(Tr.r, max(Tr.g, Tr.b)) < 0.006) break;
  }
#if MODE == 2
  gl_FragColor = vec4(Tr, 1.0);
#else
  gl_FragColor = vec4(col * uGain, 1.0 - dot(Tr, vec3(0.3333)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
#endif
}`;
// volume(S, {mode, R, pos, nl, nk, steps, gain, tau, seed}) → {mesh, u, setR}
function volume(S, o) {
  const T = S.T, NL = o.nl || 1, NK = o.nk || 0, steps = o.steps || (S.lo ? 22 : 48), mul = o.mode === 2, sd = o.seed || [0.13, 0.57, 0.31];
  const u = { uN: { value: noiseTex(S) }, uCam: { value: new T.Vector3(0, 0, 3) }, uGain: { value: o.gain ?? 1 }, uTau: { value: o.tau ?? 1 }, uSeed: { value: new T.Vector3(sd[0], sd[1], sd[2]) },
    uA: { value: new T.Vector4() }, uB: { value: new T.Vector4() }, uExt: { value: new T.Vector3(0.75, 1, 1.32) },
    uL: { value: Array.from({ length: NL }, () => new T.Vector4(0, 0, 0, 0)) }, uLc: { value: Array.from({ length: NL }, () => new T.Vector3(1, 1, 1)) } };
  if (NK) { u.uK = { value: Array.from({ length: NK }, () => new T.Vector4(0, 0, 0, 0.05)) }; u.uKs = { value: Array.from({ length: NK }, () => new T.Vector4(0, 0, 0, 0)) }; }
  const mat = new T.ShaderMaterial({ vertexShader: VS_VOL, fragmentShader: FS_VOL, uniforms: u, defines: { MODE: o.mode, STEPS: steps, NL, NK }, side: T.BackSide, transparent: true, depthTest: false, depthWrite: false,
    blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: mul ? T.ZeroFactor : T.OneFactor, blendDst: mul ? T.SrcColorFactor : T.OneMinusSrcAlphaFactor,
    blendSrcAlpha: mul ? T.ZeroFactor : T.OneFactor, blendDstAlpha: mul ? T.OneFactor : T.OneMinusSrcAlphaFactor });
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

const MODES = {};

/* ======================= m01 — Од үүсэх бүс: Жинсийн масс ба нуралт ======================= */
// Молекулын үүлний 7 нягт цөм: [нэр, масс M☉, H₂-ийн нягт см⁻³, байрлал (үүлний радиусын хувиар)]. Масс, нягт — нягт цөмүүдийн ердийн муж (жишээ утга).
const CORES = [["A", 0.6, 2e5, [-0.44, 0.22, 0.24]], ["B", 1.5, 1e5, [0.36, 0.32, 0.26]], ["C", 3, 6e4, [-0.14, -0.34, 0.36]], ["D", 6, 4e4, [0.48, -0.16, -0.04]], ["E", 12, 2.5e4, [-0.36, -0.2, -0.3]], ["F", 30, 1.2e4, [0.14, 0.42, -0.2]], ["G", 80, 6e3, [0.04, 0.0, 0.06]]];
const MJeans = (Tk, n) => Math.pow(5 * KB * Tk / (GG * 2.33 * MH), 1.5) * Math.sqrt(3 / (4 * Math.PI * 2.33 * MH * n)) / MSUN;   // M☉
const tFF = (n) => Math.sqrt(3 * Math.PI / (32 * GG * 2.33 * MH * n)) / YRS / 1e3;   // мянган жил
MODES.m01 = { title: "Од үүсэх бүс", scene: { unit: C.PC, sun: false, sky: { mw: 0.7, gain: 0.8 }, nearMax: 1e-4, clock: { show: true, rate: 0 }, bloom: 0.7 }, make(S, X) {
  const RC = 4, NC = CORES.length, OP = [-0.72, 0.3, -0.36];
  const vol = volume(S, { mode: 0, R: RC, nk: NC, nl: 1, tau: 5, gain: S.lo ? 1.0 : 0.8, seed: [0.13, 0.57, 0.31] });
  vol.u.uA.value.set(0.52, 0.75, 0.9, 0); vol.u.uB.value.set(0.38, 0.08, 2.2, 0);
  vol.u.uL.value[0].set(OP[0], OP[1], OP[2], 1); vol.u.uLc.value[0].set(0.7, 0.82, 1.0);
  S.star({ k: "ost", n: "Өмнө үүссэн O од", r: 10 * RSUN_PC, pos: OP.map((v) => v * RC), temp: 38000, light: false, corona: false, prio: 3 });
  field(S, S.lo ? 40 : 90, 31, (o, rnd) => { rdir(rnd, o); const r = Math.pow(rnd(), 0.6) * 1.1; o[0] = OP[0] * RC + o[0] * r; o[1] = OP[1] * RC + o[1] * r * 0.8; o[2] = OP[2] * RC + o[2] * r; const c = SP.tempRGB(6000 + rnd() * rnd() * 24000), k = 0.5 + rnd() * 1.4; o[3] = c[0] * k; o[4] = c[1] * k; o[5] = c[2] * k; o[6] = 0.012 + rnd() * 0.012; }, { gain: 1, clamp: [1.3, 5], order: 9 });
  const cloud = anchor(S, "cloud", "Молекулын үүл", [0, -0.4 * RC, 0], RC, "#c98a6a", 1, 0);
  const cores = CORES.map((c, i) => { const b = anchor(S, "c" + i, "Цөм " + c[0] + " (" + c[1] + " M☉)", c[3].map((v) => v * RC), 0.25, "#ffb070", 8 - i * 0.2, 0); b.ci = i; return b; });
  const selPos = new S.T.Vector3(), selMark = S.mark(() => selPos, "▲ сонгосон", { color: "#7dd3fc" });
  let t = 0, run = false, started = false, sel = 6, fate = [], formed = 0, measured = new Set(), tc = new S.T.Color();
  const comp = () => +X.p.comp || 1, nOf = (i) => CORES[i][2] * comp();
  const mStar = (i) => 0.3 * CORES[i][1], tStar = (i) => clamp(5772 * Math.pow(mStar(i), 0.55), 3000, 34000);
  function upd() {
    formed = 0;
    for (let i = 0; i < NC; i++) {
      const c = CORES[i], n = nOf(i), rd0 = Math.max(0.05, Math.cbrt(3 * c[1] * MSUN / (4 * Math.PI * 2.33 * MH * n)) / PCCM / RC), K = vol.u.uK.value[i], Ks = vol.u.uKs.value[i];
      let boost = 0.9, rad = rd0, lum = 0;
      if (started && fate[i]) { const s = t / tFF(n), q = Math.min(s, 1); boost = 0.9 * (1 + 2.5 * q * q) * (1 - 0.72 * clamp((s - 1) / 1.5, 0, 1)); rad = rd0 * (1 - 0.6 * Math.pow(q, 1.5)) * (1 + 0.9 * clamp((s - 1) / 1.5, 0, 1));
        if (s >= 1) { lum = clamp((s - 1) / 0.25, 0, 1) * (0.25 + 0.45 * lg(1 + mStar(i) * 3)); formed++; } }
      else if (started) { const q = clamp(t / 500, 0, 1); boost = 0.9 * (1 - 0.55 * q); rad = rd0 * (1 + 0.6 * q); }
      K.set(c[3][0], c[3][1], c[3][2], rad); Ks.set(boost, lum, sst(4500, 20000, tStar(i)), 0);
      const g = cores[i].glint?.material?.uniforms; if (g) { g.uK.value = lum > 0 ? 1.2 + lum * 1.6 : 0; if (lum > 0) { const cc = SP.tempRGB(tStar(i)); tc.setRGB(cc[0], cc[1], cc[2]); g.uCol.value.copy(tc); } }
    }
    S.V.wake();
  }
  function pick(i) { sel = clamp(i | 0, 0, NC - 1); const c = CORES[sel][3]; selPos.set(c[0] * RC, c[1] * RC + 0.32, c[2] * RC); card(); }
  function card() {
    const c = CORES[sel], n = nOf(sel), mj = MJeans(+X.p.T, n);
    S.card("<h5>Цөм " + c[0] + "</h5><table><tr><td>Масс M</td><td>" + c[1] + " M☉</td></tr><tr><td>Нягт n(H₂)</td><td>" + fmt.sci(n, 2) + " см⁻³</td></tr><tr><td>Температур</td><td>" + X.p.T + " K</td></tr><tr><td>Жинсийн масс</td><td>" + fmt.num(mj, 3) + " M☉</td></tr><tr><td>Чөлөөт уналт</td><td>" + fmt.num(tFF(n), 3) + " мян. жил</td></tr></table><small>" + (c[1] > mj ? "M > M<sub>J</sub>: таталцал даралтыг дийлнэ" : "M < M<sub>J</sub>: даралт тэсэж үлдэнэ") + "</small>");
  }
  function restart(note) { t = 0; run = false; started = false; fate = CORES.map(() => false); X.act("run", { n: "Хувьслыг эхлүүлэх" }); upd(); if (note) X.note(note); }
  S.nav.onPick = (b) => { if (b && b.ci != null) { X.setParam("core", b.ci); pick(b.ci); X.step(0); } };
  S.clock.text = () => "t = " + fmt.num(t, 3) + " мянган жил";
  return {
    goal: "Молекулын үүлний нягт цөмүүдийн алийг нь таталцал нурааж <b>од болгох</b>, алийг нь хийн даралт тогтоон барихыг тогтооно. Цөм бүрийн масс, нягт, температурыг хэмжиж <b>Жинсийн масс M<sub>J</sub></b> ба <b>чөлөөт уналтын хугацаа t<sub>ff</sub></b>-ийг тооцоод, цагийг гүйлгэж таамгаа шалгана.",
    kit: ["Молекулын үүлний эзэлхүүнт 3D загвар (радиус 4 пк) — дотуур нь нисэж болно", "7 нягт цөм (0.6–80 M☉)", "Радио дуран: CO, NH₃ шугамаар масс, нягт, температур (±5%)", "Цаг: мянган жилээр"],
    theory: "Үүлний хэсэг өөрийн таталцлаар нурахын тулд масс нь <b>Жинсийн массаас</b> их байх ёстой:<br><b>M<sub>J</sub> = (5kT / (G·μ·m<sub>H</sub>))<sup>3/2</sup> · (3 / (4πρ))<sup>1/2</sup></b>, μ = 2.33 (H₂ + He), ρ = μ·m<sub>H</sub>·n.<br>T = 10 K, n = 10⁵ см⁻³ үед M<sub>J</sub> ≈ 1.7 M☉. Хүйтэн, нягт хий амархан нурна: M<sub>J</sub> ∝ T<sup>3/2</sup>·n<sup>−1/2</sup>.<br>Нуралтын хугацаа зөвхөн нягтаас хамаарна: <b>t<sub>ff</sub> = (3π / (32·G·ρ))<sup>1/2</sup></b> — n = 10⁵ см⁻³ үед ≈ 107 мянган жил.<br>Ойролцоох суперновагийн цохилт эсвэл халуун одны H II муж хийг шахахад n өсөж, M<sub>J</sub> буурна — «өдөөгдсөн од үүсэлт».",
    safety: "Жижиг цөмүүдийг харагдахуйц томруулсан (бодит радиус 0.02–0.4 пк). Соронзон орон, эргэлт, турбулентыг тооцоогүй — бодит үүлэнд эдгээр нь нуралтыг удаашруулна. Цөмийн массын ≈30% нь од болно гэж авсан (ойролцоо); одны температур M<sup>0.55</sup>-ийн ойролцоо хамаарлаар.",
    steps: ["Цөм дээр дарж (эсвэл жагсаалтаас) сонгоод ойртон ажигла.", "«Хэмжих» товчоор масс, нягт, M<sub>J</sub>, t<sub>ff</sub>-ийг хүснэгтэд бүртгэ — 7 цөмийг бүгдийг.", "Аль цөм нурахыг таамаглаад «Хувьслыг эхлүүлэх» дар.", "Үүссэн оддыг тоолж таамагтайгаа тулга; хамгийн нягт цөм түрүүлж нурсныг ажигла.", "Температурыг өсгөх эсвэл гадны шахалтыг ×10 болгоод дахин туршиж, үр дүн хэрхэн өөрчлөгдөхийг тайлбарла."],
    params: [
      { k: "T", n: "Хийн температур T", u: "K", min: 8, max: 50, step: 1, v: 10 },
      { k: "comp", n: "Гадны шахалт (нягт)", opts: [[1, "×1 (тайван үүл)"], [3, "×3"], [10, "×10 (цохилтын долгион)"]], v: 1 },
      { k: "core", n: "Цөм", opts: [6, 0, 1, 2, 3, 4, 5].map((i) => [i, "Цөм " + CORES[i][0] + " — " + CORES[i][1] + " M☉"]), v: 6 },
      { k: "rate", n: "Цагийн хурд", opts: [[50, "50 мян. жил/с"], [10, "10 мян. жил/с"], [200, "200 мян. жил/с"]], v: 50 },
    ],
    actions: [{ k: "rec", n: "Хэмжих", pri: true, icon: "plus" }, { k: "run", n: "Хувьслыг эхлүүлэх", icon: "play" }, { k: "view", n: "Бүхэлд нь харах", icon: "eye" }],
    chart: { x: "lg n (см⁻³)", y: "lg t_ff (жил)", type: "scatter", fit: true, series: [{ n: "Хэмжсэн цөмүүд", c: "#e11d48" }] },
    cols: ["Цөм", "M, M☉", "n, см⁻³", "T, K", "M_J, M☉", "t_ff, мян. жил", "Таамаг"],
    reset() { measured = new Set(); restart(); pick(+X.p.core); S.frame({ center: [0, 0, 0], w: RC * 2.2, h: RC * 1.75, dir: [0.12, 0.18, 1] }, 0); },
    onParam(k, v) { if (k === "core") { pick(+v); X.step(0); } else if (k === "T" || k === "comp") { if (started) restart("Нөхцөл өөрчлөгдлөө — хувьслыг эхнээс нь эхлүүлнэ үү."); else upd(); card(); } },
    onAction(k) {
      if (k === "view") { S.frame({ center: [0, 0, 0], w: RC * 2.2, h: RC * 1.75, dir: [0.12, 0.18, 1] }, 1.2); return; }
      if (k === "run") { if (!started) { started = true; t = 0; fate = CORES.map((c, i) => c[1] > MJeans(+X.p.T, nOf(i))); run = true; X.step(2); } else run = !run; X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх" }); return; }
      const c = CORES[sel], Tk = +X.p.T, Mm = c[1] * (1 + 0.04 * hsh(sel, 1)), nm = nOf(sel) * (1 + 0.05 * hsh(sel, 2)), mj = MJeans(Tk, nm), tf = tFF(nm);
      X.row(["Цөм " + c[0], +Mm.toFixed(2), +nm.toPrecision(3), Tk, +mj.toFixed(2), +tf.toFixed(0), Mm > mj ? "нурна" : "тогтвортой"]); X.plot(0, +lg(nm).toFixed(3), +lg(tf * 1e3).toFixed(3)); measured.add(sel + ":" + comp()); X.step(1);
      if (measured.size >= 4) { const nC = CORES.filter((q, i) => q[1] > MJeans(Tk, nOf(i))).length;
        X.result("T = " + Tk + " K, шахалт ×" + comp() + " үед 7 цөмийн <b>" + nC + "</b> нь Жинсийн массаас хүнд тул нурж од болно. График дээр lg t<sub>ff</sub> – lg n шулууны налалт ≈ <b>−0.5</b>: t<sub>ff</sub> ∝ n<sup>−1/2</sup> — нягт цөм хурдан нурна. Температурыг өсгөхөд M<sub>J</sub> ∝ T<sup>3/2</sup> өсөж цөөн цөм нурна; шахалт нягтыг өсгөж M<sub>J</sub>-ийг бууруулна — иймээс од үүсэлт хүйтэн, нягт үүлэнд явагдаж, цохилтын долгионоор өдөөгддөг."); }
    },
    tick(dt) { if (!run) return; t += Math.min(dt, 0.1) * (+X.p.rate || 50); upd(); if (formed > 0) X.step(3); if (t > 1400) { run = false; X.act("run", { n: "Үргэлжлүүлэх" }); } },
    read() { const n = nOf(sel), mj = MJeans(+X.p.T, n); return [["Цаг", fmt.num(t, 3), "мян. жил"], ["Сонгосон цөм", CORES[sel][0] + " · " + CORES[sel][1] + " M☉"], ["Жинсийн масс M_J", fmt.num(mj, 3), "M☉"], ["Чөлөөт уналт t_ff", fmt.num(tFF(n), 3), "мян. жил"], ["Үүссэн од", formed]]; },
    busy: () => run,
    snap: () => ({ t: +t.toFixed(1), run, started }),
    load(s) { if (Number.isFinite(s.t) && s.t >= 0 && s.t < 5000) { started = !!s.started; run = !!s.run && started; t = started ? s.t : 0; fate = CORES.map((c, i) => started && c[1] > MJeans(+X.p.T, nOf(i))); upd(); } },
  };
} };

/* ======================= m02 — Эмиссион мананцар: Стрёмгрений бөмбөрцөг ======================= */
// [түлхүүр, анги, T_eff K, lg Q(H) с⁻¹, масс M☉, радиус R☉] — Martins, Schaerer & Hillier 2005 (онолын T_eff шатлал); B0 V — ойролцоо
const OST = [["o5", "O5 V", 41540, 49.26, 37.3, 11.1], ["o3", "O3 V", 44616, 49.63, 58.3, 13.8], ["o7", "O7 V", 35531, 48.63, 26.5, 9.4], ["o9", "O9 V", 31524, 47.9, 18.0, 7.7], ["b0", "B0 V (ойролцоо)", 29500, 47.4, 15, 7]];
const stromgren = (lgQ, n) => Math.cbrt(3 * Math.pow(10, lgQ) / (4 * Math.PI * n * n * ALPHA_B)) / PCCM;   // пк
MODES.m02 = { title: "Эмиссион мананцар", scene: { unit: C.PC, sun: false, sky: { mw: 0.3, gain: 0.7 }, nearMax: 1e-4, clock: { show: true, rate: 0 }, bloom: 0.7 }, make(S, X) {
  const vol = volume(S, { mode: 0, R: 30, nl: 1, tau: 1.5, gain: S.lo ? 1.0 : 0.8, seed: [0.41, 0.17, 0.73] });
  vol.u.uB.value.set(0.25, 0.012, 1.0, 0);
  let star = null, st = OST[0], n = 30, Rs = 8, RC = 30, trec = 4000, t = 0, cur = 0, done = new Set();
  const ring = onTop(S.circle(1, { normal: [0, 0, 1], color: "#7dd3fc", opacity: 0.95, n: 160 })), tip = new S.T.Vector3();
  const mk = S.mark(() => tip, "R", { color: "#7dd3fc" });
  function setRing() { const r = +X.p.ring; ring.scale.setScalar(r); tip.set(r * 0.72, r * 0.72, 0); mk.set("R = " + fmt.num(r, 3) + " пк"); S.V.wake(); }
  function front() { cur = Rs * Math.cbrt(1 - Math.exp(-t / trec)); vol.u.uA.value.set(cur / RC, clamp((st[2] - 29000) / 13000, 0.04, 1), 0.22, 0); S.V.wake(); }
  function build(full) {
    st = OST.find((o) => o[0] === X.p.star) || OST[0]; n = Math.pow(10, +X.p.lgn); Rs = stromgren(st[3], n); trec = 1 / (n * ALPHA_B) / YRS;
    const rc = [3, 10, 30, 60].find((r) => Rs <= 0.45 * r) || 60;
    if (star && star.k !== "st_" + st[0]) { star.remove(); star = null; }
    if (!star) { star = S.star({ k: "st_" + st[0], n: st[1] + " од", r: st[5] * RSUN_PC, pos: [0, 0, 0], temp: st[2], light: false, corona: false, prio: 9 }); const c = SP.tempRGB(st[2]); vol.u.uLc.value[0].set(c[0], c[1], c[2]); vol.u.uL.value[0].set(0, 0, 0, 1); }
    star.rExt = rc * 0.5;
    if (rc !== RC || full) { RC = rc; vol.setR(RC); S.frame({ center: [0, 0, 0], w: RC * 1.3, h: RC * 1.05, dir: [0, 0, 1] }, full ? 0 : 0.8); }
    t = 8 * trec; front(); card();
  }
  function card() {
    S.card("<h5>" + esc(st[1]) + " од</h5><table><tr><td>T<sub>eff</sub></td><td>" + fmt.num(st[2]) + " K</td></tr><tr><td>Масс</td><td>" + st[4] + " M☉</td></tr><tr><td>Ионжуулагч фотон Q</td><td>10<sup>" + st[3] + "</sup> с⁻¹</td></tr><tr><td>Хийн нягт n</td><td>" + fmt.num(n, 3) + " см⁻³</td></tr><tr><td>Рекомбинацын хугацаа</td><td>" + fmt.num(trec, 3) + " жил</td></tr></table><small>Улаан — Hα (ионжсон устөрөгч), ногоон цэнхэр — [O III]. Зургийн талбайн радиус " + RC + " пк.</small>");
  }
  S.clock.text = () => "t = " + fmt.num(Math.min(t, 8 * trec), 3) + " жил";
  return {
    goal: "Халуун O од хэт ягаан туяагаараа эргэн тойрныхоо устөрөгчийг ионжуулж, улаан Hα гэрлээр гэрэлтэх <b>H II муж</b> үүсгэнэ. Ионжсон бөмбөрцгийн радиусыг хэмжих цагиргаар хэмжиж, одны <b>ионжуулагч фотоны урсгал Q</b>, хийн <b>нягт n</b>-ээс хэрхэн хамаарахыг (Стрёмгрений радиус) тогтооно.",
    kit: ["O3–B0 ангийн 5 од (Martins нар 2005-ын Q, T_eff)", "Нэгэн төрлийн шахуу хийн үүлний эзэлхүүнт загвар", "Хэмжих цагираг (пк)", "Hα, [O III] шүүлтүүрт дүрслэл"],
    theory: "13.6 эВ-оос их энергитэй фотон бүр нэг устөрөгчийн атомыг ионжуулна. Тэнцвэрт байдалд секундэд ионжих тоо = рекомбинацын тоо:<br><b>Q = (4/3)·π·R<sub>S</sub>³·n²·α<sub>B</sub></b> → <b>R<sub>S</sub> = (3Q / (4π·n²·α<sub>B</sub>))<sup>1/3</sup></b>, α<sub>B</sub> = 2.59×10⁻¹³ см³/с (T = 10⁴ K).<br>Жишээ: O5 V (Q = 10<sup>49.26</sup> с⁻¹), n = 30 см⁻³ → R<sub>S</sub> ≈ 8.6 пк.<br>Фронт асахдаа R(t) = R<sub>S</sub>·(1 − e<sup>−t/t_rec</sup>)<sup>1/3</sup>, t<sub>rec</sub> = 1 / (n·α<sub>B</sub>) ≈ 122 000 / n жил.<br>Зах нь огцом: фронтын зузаан ≈ 1 / (n·σ) ≪ R<sub>S</sub>. Халуун одны эргэн тойронд O⁺⁺ ион үүсэж [O III] 5007 Å ногоон цэнхэр шугам гэрэлтэнэ.",
    safety: "Хий нэгэн төрлийн нягттай, тоосгүй гэж авсан; ионжсон хийн даралтаар цааш тэлэх (D хэлбэрийн фронт, ~10 км/с) үеийг оруулаагүй. Одны өгөгдөл өөрчлөгдөхөд зургийн масштаб (3, 10, 30, 60 пк) автоматаар солигдоно — цагиргийн тоон утгыг хар. Фронтын тэгш бус ирмэгийг харагдахуйц болгохын тулд бага зэрэг шуугиантай зурсан.",
    steps: ["Улаан гэрэлтэх мужийн захыг ажигла; дотогш нисэж ногоон цэнхэр [O III] бүсийг ол.", "Хэмжих цагиргийн радиусыг ионжилтын фронтын захтай давхцуулаад «Радиусыг бүртгэх» дар.", "Одны ангийг сольж (Q өөрчлөгдөнө) дахин хэмж — дор хаяж 3 од.", "Нягтыг өөрчилж дахин хэмж: n 10 дахин өсөхөд R хэд дахин багасах вэ?", "«Одыг асаах» товчоор фронт хэрхэн тэлж тогтохыг ажигла.", "Графикийн налалт 1/3 гарч буйг шалга."],
    params: [
      { k: "star", n: "Ионжуулагч од", opts: OST.map((o) => [o[0], o[1] + " — " + fmt.num(o[2]) + " K"]), v: "o5" },
      { k: "lgn", n: "Хийн нягт lg n", u: "lg см⁻³", min: 1, max: 2.5, step: 0.1, v: 1.5 },
      { k: "ring", n: "Хэмжих цагиргийн радиус", u: "пк", min: 0.2, max: 30, step: 0.1, v: 8.5 },
    ],
    actions: [{ k: "rec", n: "Радиусыг бүртгэх", pri: true, icon: "plus" }, { k: "ign", n: "Одыг асаах", icon: "zap" }, { k: "view", n: "Бүхэлд нь харах", icon: "eye" }],
    chart: { x: "lg (Q / n²)", y: "lg R (пк)", type: "scatter", fit: true, series: [{ n: "Хэмжилт", c: "#e11d48" }] },
    cols: ["Од", "lg Q", "n, см⁻³", "R хэмжсэн, пк", "R_S томьёо, пк", "Зөрүү, %", "Ионжсон масс, M☉"],
    reset() { done = new Set(); build(true); setRing(); },
    onParam(k) { if (k === "ring") { setRing(); X.step(1); } else build(false); },
    onAction(k) {
      if (k === "view") { S.frame({ center: [0, 0, 0], w: RC * 1.3, h: RC * 1.05, dir: [0, 0, 1] }, 1); return; }
      if (k === "ign") { t = 0; front(); X.step(4); return; }
      const r = +X.p.ring, M = (4 / 3) * Math.PI * Math.pow(r * PCCM, 3) * n * 1.4 * MH / MSUN;
      X.row([st[1], st[3], +n.toPrecision(3), r, +Rs.toPrecision(3), +((r / Rs - 1) * 100).toFixed(0), +M.toPrecision(3)]); X.plot(0, +(st[3] - 2 * lg(n)).toFixed(2), +lg(r).toFixed(3)); done.add(st[0] + ":" + X.p.lgn); X.step(2);
      if (new Set([...done].map((s) => s.split(":")[0])).size >= 2) X.step(3);
      if (done.size >= 4) { const f = X.linfit(X.rows.map((q) => [q[1] - 2 * lg(q[2]), lg(q[3])]));
        X.result("Таны " + X.rows.length + " хэмжилтээр lg R – lg(Q/n²) шулууны налалт <b>" + (f ? fmt.num(f.a, 2) : "—") + "</b> (онолоор 1/3 = 0.33): <b>R<sub>S</sub> ∝ Q<sup>1/3</sup>·n<sup>−2/3</sup></b>. Q 10 дахин өсөхөд радиус ердөө 2.15 дахин, харин нягт 10 дахин өсөхөд 4.6 дахин багасна. O5 одны эргэн тойрон дахь " + fmt.num(Rs, 2) + " пк радиустай бөмбөрцөгт хэдэн мянган Нарны масстай хий ионжсон байдаг — Орионы мананцар, Лагун зэрэг эмиссион мананцар ийм гаралтай."); }
    },
    tick(dt) { if (t < 8 * trec) { t += Math.min(dt, 0.1) * trec / 1.1; front(); } },
    read() { return [["Од", st[1]], ["lg Q", st[3], "с⁻¹"], ["Нягт n", fmt.num(n, 3), "см⁻³"], ["Цагиргийн радиус", fmt.num(+X.p.ring, 3), "пк"], ["Өнцгийн диаметр (Орионы зай 414 пк-ээс)", fmt.num(2 * +X.p.ring / 414 * 57.2958, 3), "°"], ["Фронтын төлөв", t < 4 * trec ? "тэлж байна" : "тэнцвэрт"]]; },
    busy: () => t < 8 * trec,
    snap: () => ({ k: +(t / trec).toFixed(2) }), load(s) { if (Number.isFinite(s.k) && s.k >= 0 && s.k <= 9) { t = s.k * trec; front(); } },
  };
} };

/* ======================= m03 — Ойлтын мананцар: сарнисан гэрлийн өнгө ======================= */
// Плеядын 5 тод од (нэр бодит; байрлал бүдүүвч, пк). Шүүлтүүр: B 440, V 550, R 650, I 800 нм.
const PLE = [["alc", "Альциона", [0.05, 0.1, -0.12], 1.0], ["mer", "Меропа", [-0.2, -0.45, 0.12], 0.6], ["maia", "Майя", [0.42, 0.46, 0.02], 0.62], ["ele", "Электра", [0.68, -0.2, -0.14], 0.66], ["atl", "Атлас", [-0.8, 0.14, 0.06], 0.72]];
const FILT = [["B", 440], ["V", 550], ["R", 650], ["I", 800]];
const alphaOf = (a) => 4 / (1 + Math.pow(TAU * a / 0.55, 2));   // ойролцоо загвар: жижиг ширхэг → Рэлей (α = 4), том ширхэг → саарал (α → 0)
MODES.m03 = { title: "Ойлтын мананцар", scene: { unit: C.PC, sun: false, sky: { mw: 0.3, gain: 0.7 }, nearMax: 1e-5, clock: false, bloom: 0.7 }, make(S, X) {
  const RC = 1.6, vol = volume(S, { mode: 1, R: RC, nl: PLE.length, tau: 2.2, gain: S.lo ? 1.0 : 0.8, seed: [0.27, 0.63, 0.09] });
  vol.u.uB.value.set(0.36, 0, 0, 0);
  PLE.forEach((p, i) => vol.u.uL.value[i].set(p[2][0] / RC, p[2][1] / RC, p[2][2] / RC, p[3]));
  let stars = [], Tst = 0, alpha = 1.7, last = null, combos = new Set();
  const mer = PLE[1][2], ap = onTop(S.circle(0.035, { normal: [0, 0, 1], color: "#fde047", opacity: 1, n: 48 })), apPos = new S.T.Vector3();
  const lnk = onTop(S.line([[mer[0], mer[1], mer[2]], [mer[0] + 1, mer[1], mer[2]]], { color: "#fde047", opacity: 0.5 }), 8);
  S.mark(() => apPos, "фотометрийн нүх", { color: "#fde047" });
  S.target({ k: "cl", n: "Мичидийн тоосон үүл", pos: [0, 0, 0], r: RC * 0.8 });
  field(S, S.lo ? 50 : 120, 53, (o, rnd) => { rdir(rnd, o); const r = Math.pow(rnd(), 0.5) * 1.5; o[0] *= r; o[1] *= r; o[2] *= r * 0.8; const c = SP.tempRGB(4500 + rnd() * rnd() * 7000), k = 0.35 + rnd() * 0.8; o[3] = c[0] * k; o[4] = c[1] * k; o[5] = c[2] * k; o[6] = 0.004 + rnd() * 0.004; }, { gain: 1, clamp: [1.2, 4], order: 9 });
  function build() {
    const Tn = +X.p.temp;
    if (Tn !== Tst) { for (const b of stars) b.remove(); Tst = Tn; stars = PLE.map((p, i) => S.star({ k: p[0], n: p[1], r: 6 * RSUN_PC * p[3], pos: p[2], temp: Tn, light: false, corona: false, prio: 9 - i })); const c = SP.tempRGB(Tn); for (const v of vol.u.uLc.value) v.set(c[0], c[1], c[2]); }
    alpha = alphaOf(+X.p.grain); vol.u.uA.value.set(alpha, 0.15 + 0.55 * (1 - alpha / 4), 0, 0); vol.u.uB.value.y = Tn >= 28000 ? 0.5 : 0;
    const r = +X.p.r; apPos.set(mer[0] + r, mer[1] + 0.06, mer[2]); ap.position.set(mer[0] + r, mer[1], mer[2]); lnk.scale.set(r, 1, 1); lnk.position.set(mer[0] * (1 - r), 0, 0);
    card(); S.V.wake();
  }
  const ratio = (lam, r, j) => 1.6e-7 * Math.pow(lam / 550, -alpha) * Math.pow(0.2 / r, 2) * (1 + 0.25 * Math.sin(7 * r + 1)) * (1 + 0.025 * hsh(j + r * 37, lam + alpha));   // I неб (1″² тутам) / F од; Меропын мананцар ≈ 21 хэмжээ/″² (ойролцоо)
  function card() {
    S.card("<h5>Мичид (M45) төст бөөгнөрөл</h5><table><tr><td>Одны T</td><td>" + fmt.num(Tst) + " K</td></tr><tr><td>Тоосны ширхэг a</td><td>" + X.p.grain + " мкм</td></tr><tr><td>Хэмжих цэг</td><td>Меропагаас " + fmt.num(+X.p.r, 2) + " пк</td></tr><tr><td>Хэмжсэн α</td><td>" + (last ? fmt.num(last.a, 3) : "—") + "</td></tr><tr><td>Δ(B−V)</td><td>" + (last ? fmt.num(last.dbv, 2) : "—") + "</td></tr></table><small>" + (Tst >= 28000 ? "Ийм халуун од хийг ионжуулж эхэлнэ: одны ойр улаан Hα гэрэл нэмэгдэнэ." : "Од хийг ионжуулах хэмжээнд халуун биш — үүл зөвхөн одны гэрлийг сарниулна.") + "</small>");
  }
  return {
    goal: "Ойлтын мананцар өөрөө гэрэл гаргадаггүй — тоос нь ойролцоох одны гэрлийг <b>сарниулна</b>. Мананцрын гэрлийг 4 шүүлтүүрээр хэмжиж, одныхтой харьцуулан <b>сарнил долгионы уртаас хэрхэн хамаарахыг (∝ λ<sup>−α</sup>)</b>, мананцар яагаад одноосоо цэнхэр байдгийг, тоосны ширхгийн хэмжээг тогтооно.",
    kit: ["Мичид (Плеяд) бөөгнөрлийн 5 тод од ба тоосон үүлний эзэлхүүнт загвар (радиус 1.6 пк)", "Фотометр: B (440 нм), V (550), R (650), I (800), нүх 1″²", "Тоосны ширхгийн хэмжээ 0.03–0.5 мкм", "lg–lg график"],
    theory: "Жижиг ширхэг (a ≪ λ) гэрлийг Рэлейн хуулиар сарниулна: <b>I ∝ λ<sup>−4</sup></b> — цэнхэр гэрэл улаанаас (650/440)⁴ ≈ 4.8 дахин хүчтэй сарнина (тэнгэр цэнхэр байдагтай ижил). Ширхэг томрох тусам (2πa/λ ≳ 1) хамаарал сулардаг: α → 0 (саарал).<br>Мананцрын гадаргын тодрол: <b>I<sub>неб</sub>(λ) / F<sub>од</sub>(λ) ∝ λ<sup>−α</sup> / r²</b>. lg–lg графикт шулуун, налалт нь −α.<br>Өнгөний зөрүү: Δ(B−V) = (B−V)<sub>неб</sub> − (B−V)<sub>од</sub> = −2.5·α·lg(550/440) ≈ −0.24·α.<br>Тоос гэрлийг голдуу урагш нь сарниулдаг тул од ба ажиглагчийн хооронд байгаа тоос илүү тод харагдана — эргэн тойрон нисэж шалга.<br>Од 25 000–30 000 K-ээс халуун бол хийг ионжуулж эмиссион мананцар болно.",
    safety: "α(a) = 4 / (1 + (2πa/λ)²) — Ми-гийн онолын ойролцоо загвар; бодит од хоорондын тоос олон хэмжээний ширхгийн холимог (α ≈ 1–2). Оддын байрлал бүдүүвч; бүх одыг ижил температуртай гэж авсан. Гадаргын тодролын үнэмлэхүй утга ойролцоо.",
    steps: ["Мананцрын өнгийг оддын өнгөтэй харьцуулж ажигла; үүлийг тойрон нисэж аль талаас тод харагдахыг шалга.", "«Фотометрээр хэмжих» дарж 4 шүүлтүүрийн харьцааг бүртгэ; графикийн налалтаас α-г ол.", "Тоосны ширхгийг 0.03 мкм, дараа нь 0.5 мкм болгож дахин хэмж — өнгө, α хэрхэн өөрчлөгдөв?", "Одны температурыг сольж, мананцрын өнгө одны өнгийг дагаж өөрчлөгдөхийг ажигла.", "Хэмжих цэгийг одноос холдуулж тодрол 1/r²-аар буурахыг шалга."],
    params: [
      { k: "grain", n: "Тоосны ширхэг a", opts: [[0.1, "0.1 мкм (ердийн)"], [0.03, "0.03 мкм (маш жижиг)"], [0.05, "0.05 мкм"], [0.2, "0.2 мкм"], [0.5, "0.5 мкм (том)"]], v: 0.1 },
      { k: "temp", n: "Одны температур", opts: [[13000, "13 000 K (Мичидийн B од)"], [4000, "4 000 K (улаан аварга)"], [6000, "6 000 K (Нар шиг)"], [9000, "9 000 K"], [20000, "20 000 K"], [30000, "30 000 K (O–B0)"]], v: 13000 },
      { k: "r", n: "Одноос хэмжих цэг хүртэл r", u: "пк", min: 0.05, max: 0.8, step: 0.01, v: 0.2 },
    ],
    actions: [{ k: "rec", n: "Фотометрээр хэмжих", pri: true, icon: "plus" }, { k: "view", n: "Дэлхийгээс харах", icon: "eye" }, { k: "side", n: "Хажуугаас харах", icon: "arrow" }],
    chart: { x: "lg λ (нм)", y: "lg (I неб / F од)", type: "both", fit: true, series: [{ n: "Сүүлийн хэмжилт", c: "#2563eb" }, { n: "Өмнөх хэмжилтүүд", c: "#94a3b8" }] },
    cols: ["T од, K", "a, мкм", "r, пк", "Шүүлтүүр", "λ, нм", "I неб / F од, ×10⁻⁷"],
    reset() { last = null; combos = new Set(); Tst = 0; build(); S.frame({ center: [0, 0, 0], w: RC * 1.75, h: RC * 1.4, dir: [0, 0, 1] }, 0); },
    onParam() { build(); },
    onAction(k) {
      if (k === "view") { S.frame({ center: [0, 0, 0], w: RC * 1.75, h: RC * 1.4, dir: [0, 0, 1] }, 1.2); return; }
      if (k === "side") { S.frame({ center: [0, 0, 0], w: RC * 1.75, h: RC * 1.4, dir: [1, 0.15, 0.1] }, 1.2); X.step(0); return; }
      const r = +X.p.r, j = X.rows.length, pts = FILT.map(([f, lam], i) => { const q = ratio(lam, r, j + i); X.row([Tst, +X.p.grain, r, f, lam, +(q * 1e7).toPrecision(3)]); return [+lg(lam).toFixed(4), +lg(q).toFixed(4)]; });
      if (last) { X.plot(1, NaN, NaN); for (const p of last.pts) X.plot(1, p[0], p[1]); }   // NaN = шинэ хэрчим: өмнөх хэмжилт бүр тусдаа шугам
      X.plotSet(0, pts); const f = X.linfit(pts); last = { pts, a: f ? -f.a : alpha, dbv: -2.5 * (pts[0][1] - pts[1][1]) }; combos.add(X.p.grain + ":" + Tst); X.step(1); if (new Set([...combos].map((s) => s.split(":")[0])).size >= 2) X.step(2); if (new Set([...combos].map((s) => s.split(":")[1])).size >= 2) X.step(3); card();
      if (combos.size >= 2) X.result("Сүүлийн хэмжилтээр сарнилын илтгэгч <b>α = " + fmt.num(last.a, 3) + "</b> (ширхэг a = " + X.p.grain + " мкм), мананцар одноосоо Δ(B−V) = <b>" + fmt.num(last.dbv, 2) + "</b> хэмжээгээр цэнхэр. Жижиг ширхэг (a ≪ λ) Рэлейн λ<sup>−4</sup> хуулиар хүчтэй цэнхэрлүүлнэ; том ширхэг бүх өнгийг ижил сарниулж мананцар одны өнгөтэй болно. Мичидийн мананцрын цэнхэр өнгө нь халуун B оддын гэрэл + жижиг тоосны сарнилын үр дүн бөгөөд тоосны ширхгийн хэмжээг ингэж өнгөөр нь тогтоодог.");
    },
    read() { return [["Тоосны ширхэг a", X.p.grain, "мкм"], ["Хэмжсэн α", last ? fmt.num(last.a, 3) : "—"], ["Δ(B−V) мананцар − од", last ? fmt.num(last.dbv, 2) : "—", "хэмжээ"], ["V тодрол / од", fmt.num(ratio(550, +X.p.r, 0) * 1e7, 3), "×10⁻⁷ /″²"], ["Одны T", fmt.num(Tst), "K"]]; },
    busy: () => false, snap: () => ({}), load() {},
  };
} };

/* ======================= m04 — Харанхуй мананцар: Барнард 68-ын улайлт ба масс ======================= */
MODES.m04 = { title: "Харанхуй мананцар", scene: { unit: C.AU, sun: false, sky: { mw: 1.1, gain: 1.2 }, nearMax: 5, far: 6e6, extent: 2.5e6, clock: false, bloom: 0.6 }, make(S, X) {
  const RB = 12500, DPC = 125, YE = 0.55, R0 = 0.14, RM = RB / YE;   // Alves, Lada & Lada 2001: R ≈ 12 500 а.н., d ≈ 125 пк
  const vol = volume(S, { mode: 2, R: RM, steps: S.lo ? 26 : 56, seed: [0.61, 0.23, 0.47] });
  vol.u.uA.value.set(R0, YE, 0, 1);
  // шуугиангүй профиль (CPU): n ∝ 1 / (1 + r²/r0²), зах R-т таслагдана — баганын интеграл
  const prof = (r) => (1 / (1 + r * r / (R0 * R0))) * (1 - sst(YE * 0.925, YE * 1.125, r));
  const colI = (b) => { let s = 0; const dz = 0.004; for (let z = dz / 2; z < 1; z += dz) s += prof(Math.hypot(b, z)); return 2 * s * dz; };
  const AV0 = 35, tauK = AV0 / 1.086 / colI(0); vol.u.uTau.value = tauK;
  const AVof = (bAU) => 1.086 * tauK * colI(bAU / RM);
  field(S, S.lo ? 3500 : 11000, 91, (o, rnd) => { rdir(rnd, o); const R = 5e5 + rnd() * 9e5; o[0] *= R; o[1] *= R; o[2] *= R; const c = SP.tempRGB(3700 + Math.pow(rnd(), 1.6) * 4200), k = 0.35 + Math.pow(rnd(), 3) * 2.2; o[3] = c[0] * k; o[4] = c[1] * k; o[5] = c[2] * k; o[6] = R * (0.0022 + rnd() * 0.002); }, { gain: 1.1, clamp: [1.2, 3.6], floor: 0.6, order: 2 });
  anchor(S, "b68", "Барнард 68", [0, 0, 0], RB, "#000000", 9, 0);
  const ap = onTop(S.circle(450, { normal: [0, 0, 1], color: "#fde047", opacity: 1, n: 48 })), apPos = new S.T.Vector3();
  const los = onTop(S.line([[0, 0, -40000], [0, 0, 60000]], { color: "#fde047", opacity: 0.35 }), 8);
  S.mark(() => (X.p.aper ? apPos : null), "хэмжих од", { color: "#fde047" });
  let det = [], nRec = 0;
  function setAp() { const b = +X.p.b; ap.position.set(b, 0, 0); los.position.set(b, 0, 0); apPos.set(b, 900, 0); ap.visible = los.visible = !!X.p.aper; S.V.wake(); }
  function setBand() { const ir = X.p.band === "ir"; if (ir) vol.u.uExt.value.set(0.112, 0.175, 0.282); else vol.u.uExt.value.set(0.75, 1, 1.32); S.sky.set({ mw: ir ? 1.5 : 1.1 }); card(); S.V.wake(); }
  function card() { const ir = X.p.band === "ir";
    S.card("<h5>Барнард 68 (Бокийн бөөм)</h5><table><tr><td>Зай</td><td>≈ " + DPC + " пк</td></tr><tr><td>Радиус</td><td>≈ " + fmt.num(RB) + " а.н. (" + RB / DPC + "″)</td></tr><tr><td>Температур</td><td>≈ 16 K</td></tr><tr><td>Дүрслэл</td><td>" + (ir ? "J, H, K (1.2–2.2 мкм)" : "B, V, R (үзэгдэх гэрэл)") + "</td></tr></table><small>" + (ir ? "Хэт улаан туяанд тоос 9 дахин тунгалаг (A<sub>K</sub> = 0.112·A<sub>V</sub>): үүлний цаадах одод нэвт харагдана." : "Үүл гэрэл гаргахгүй — зөвхөн цаадах оддын гэрлийг шингээж, захаараа улайлгана.") + "</small>"); }
  const view = (sec) => S.frame({ center: [0, 0, 0], w: RB * 4.4, h: RB * 3.3, dir: [0, 0, 1] }, sec);
  return {
    goal: "Харанхуй мананцар бол цаадах оддын гэрлийг халхалсан хүйтэн, тоостой молекулын үүл. Үүлний цаадах оддын <b>улайлтыг</b> (өнгөний илүүдэл) төвөөс янз бүрийн зайд хэмжиж, <b>шингээлт A<sub>V</sub></b>, устөрөгчийн <b>баганын нягт N<sub>H</sub></b>-ийг олж, үүлний <b>массыг</b> тооцно — Alves нар 2001 онд Барнард 68-ыг яг ингэж «жинлэсэн».",
    kit: ["Барнард 68-ын эзэлхүүнт загвар — тоосны шингээлт өнгө бүрд өөр (улайлт бодитоор зурагдана)", "Үүлний цаадах оддын талбай", "Фотометр: B, V (үзэгдэх) ба H, K (ойрын хэт улаан)", "Харах шугамын дагуух хэмжих нүх"],
    theory: "Тоос богино долгионыг илүү шингээдэг тул үүлийг нэвтэрсэн одны гэрэл <b>бүдгэрч, улайна</b>. Өнгөний илүүдэл: <b>E(B−V) = (B−V)<sub>ажигласан</sub> − (B−V)<sub>жинхэнэ</sub></b>.<br>Нийт шингээлт: <b>A<sub>V</sub> = 3.1·E(B−V)</b>; хэт улаанд <b>A<sub>V</sub> = 15.9·E(H−K)</b> (Rieke & Lebofsky 1985).<br>Тоос ба хий хамт байдаг: <b>N<sub>H</sub> = 1.87×10²¹·A<sub>V</sub> см⁻²</b> (Bohlin нар 1978).<br>Масс: <b>M = μ·m<sub>H</sub>·∫ N<sub>H</sub>·2πb·db</b>, μ = 1.4 (гелийг тооцсон).<br>A<sub>V</sub> = 1 гэдэг нь гэрэл 2.5 дахин сулрахыг хэлнэ; A<sub>V</sub> = 35 бол 10¹⁴ дахин — төв хэсэгт үзэгдэх гэрлээр нэг ч од харагдахгүй, харин A<sub>K</sub> = 0.112·A<sub>V</sub> ≈ 4 тул хэт улаанд хэмжиж болно.",
    safety: "Нягтын профилийг n ∝ 1/(1 + r²/r₀²) (Боннор–Эбертийн бөмбөрцгийн ойролцоо) гэж авсан; төвийн A<sub>V</sub> ≈ 35. Цаадах одыг бүгд ижил жинхэнэ өнгөтэй гэж үзсэн: (B−V)₀ = 0.65, (H−K)₀ = 0.13. Дэвсгэр одод бодит каталог биш; үзэгдэлд тэд үүлэнд бодитоос ойр байрлана.",
    steps: ["Үүлний захад одод улаан шаргал болж бүдгэрч, төвд бүрэн алга болохыг ажигла.", "Хэмжих нүхийг үүлний гадна (b > 14 000 а.н.) тавьж «Одыг хэмжих» дар — шингээлтгүй жишиг.", "Нүхийг төв рүү алхам алхмаар шилжүүлж хэмж; од харагдахгүй болох зайг тэмдэглэ.", "Шүүлтүүрийг «Ойрын хэт улаан» болгож төв хүртэл (b = 0) хэмжилтээ үргэлжлүүл.", "6-аас дээш цэг хэмжсэний дараа A<sub>V</sub>(b) графикаас массыг тооцсон дүгнэлтийг унш.", "«Үүлэн дотор орох» товчоор дотроос нь тэнгэрийг хар."],
    params: [
      { k: "b", n: "Төвөөс хэмжих цэг хүртэл b", u: "а.н.", min: 0, max: 20000, step: 250, v: 11000 },
      { k: "band", n: "Шүүлтүүр", opts: [["opt", "Үзэгдэх гэрэл (B, V)"], ["ir", "Ойрын хэт улаан (H, K)"]], v: "opt" },
      { k: "aper", n: "Хэмжих нүх, харах шугам", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Одыг хэмжих", pri: true, icon: "plus" }, { k: "view", n: "Дэлхийгээс харах", icon: "eye" }, { k: "in", n: "Үүлэн дотор орох", icon: "arrow" }],
    chart: { x: "Төвөөс зай b, мянган а.н.", y: "Шингээлт A_V, хэмжээ", type: "scatter", series: [{ n: "B, V-ээр", c: "#2563eb" }, { n: "H, K-аар", c: "#e11d48" }] },
    cols: ["b, а.н.", "θ, ″", "Шүүлтүүр", "Өнгө (ажигласан)", "E", "A_V", "N_H, 10²¹ см⁻²"],
    reset() { det = []; nRec = 0; setAp(); setBand(); view(0); },
    onParam(k) { if (k === "band") { setBand(); if (X.p.band === "ir") X.step(3); } else setAp(); },
    onAction(k) {
      if (k === "view") { view(1.2); return; }
      if (k === "in") { S.view({ pos: [9000, 600, 3500], target: [30000, 3000, -9000] }, 2.5); X.step(5); return; }
      const b = +X.p.b, ir = X.p.band === "ir", av = AVof(b) * (1 + 0.04 * hsh(b, nRec + (ir ? 9 : 0))), th = +(b / DPC).toFixed(0); nRec++;
      if (!ir && av > 8) { X.row([b, th, "B, V", "харагдахгүй", "—", "> 8", "—"]); X.note("Энэ цэгт од үзэгдэх гэрлээр харагдахгүй (V > 25 хэмжээ). Хэт улаан шүүлтүүрээр хэмжинэ үү."); X.step(2); return; }
      const e = ir ? av / 15.9 + 0.008 * hsh(b, 3 + nRec) : av / 3.1 + 0.015 * hsh(b, 5 + nRec), E = Math.max(0, e), avm = E * (ir ? 15.9 : 3.1);
      X.row([b, th, ir ? "H, K" : "B, V", (ir ? "H−K = " : "B−V = ") + ((ir ? 0.13 : 0.65) + E).toFixed(2), +E.toFixed(2), +avm.toFixed(1), +(avm * 1.87).toFixed(1)]); X.plot(ir ? 1 : 0, b / 1e3, +avm.toFixed(2));
      det = det.filter((d) => d[0] !== b); det.push([b, avm]); det.sort((p, q) => p[0] - q[0]); X.step(b > 14000 ? 1 : 2);
      if (det.length >= 6 && det[0][0] <= 1500) { let M = 0; const pts = det[0][0] > 0 ? [[0, det[0][1]]].concat(det) : det;
        for (let i = 0; i + 1 < pts.length; i++) { const b1 = pts[i][0] * C.AU * 100, b2 = pts[i + 1][0] * C.AU * 100; M += Math.PI * (b2 * b2 - b1 * b1) * 0.5 * (pts[i][1] + pts[i + 1][1]) * 1.87e21 * 1.4 * MH; }
        X.step(4); X.result("Таны " + det.length + " цэгийн A<sub>V</sub>(b) профилийг цагиргуудаар нийлбэрчлэхэд үүлний масс <b>M ≈ " + fmt.num(M / MSUN, 2) + " M☉</b> (Alves нар 2001: ≈ 2.1 M☉). Төвд A<sub>V</sub> ≈ " + fmt.num(det[0][1], 2) + " хэмжээ → N<sub>H</sub> ≈ " + fmt.sci(det[0][1] * 1.87e21, 2) + " см⁻². Нарнаас ердөө 2 дахин хүнд энэ жижиг үүл 16 K-ийн даралт, таталцлын тэнцвэрийн ирмэг дээр байгаа бөгөөд ирээдүйд нурж Нар шиг од төрүүлж магадгүй."); }
      else if (det.length >= 6) X.note("Массыг тооцохын тулд төвийн ойролцоо (b ≤ 1 500 а.н.) хэт улаан шүүлтүүрээр хэмжинэ үү.");
    },
    read() { const b = +X.p.b; return [["Хэмжих цэг b", fmt.num(b), "а.н."], ["Өнцгийн зай (125 пк-ээс)", fmt.num(b / DPC, 3), "″"], ["Шүүлтүүр", X.p.band === "ir" ? "H, K" : "B, V"], ["Хэмжсэн цэг", det.length], ["Төвийн хамгийн их A_V", det.length ? fmt.num(Math.max(...det.map((d) => d[1])), 3) : "—", "хэмжээ"]]; },
    busy: () => false, snap: () => ({}), load() {},
  };
} };

/* ======================= m05 — Гаригийн мананцар: тэлэлтийн хурд ба нас ======================= */
// [түлхүүр, нэр, зай пк, бүрхүүлийн өнцгийн радиус ″, тэлэлтийн хурд км/с, тэнхлэгийн чиглэл, uA (цагираг, суналт, зангилаа), uB (дотоод O III, зузаан, хүрээ, дэлбээ), зураг]
// Хеликс: d ≈ 200 пк (Gaia), гадна цагираг ≈ 371″, 32 км/с (O'Dell нар 2004); M57: d ≈ 790 пк, 43″, ≈ 22 км/с; M27: d ≈ 389 пк, ≈ 170″, ≈ 32 км/с (O'Dell нар 2002) — бүгд ойролцоо.
const PNE = [["helix", "Хеликс (NGC 7293)", 200, 371, 32, [0.28, 0.37, 0.88], [0.8, 0.08, 1.0], [1.0, 0.085, 1, 0], "img_helix"],
  ["ring", "Цагираг (M57)", 790, 43, 22, [0.15, 0.2, 0.97], [0.6, 0.3, 0.25], [1.2, 0.1, 0.7, 0.3], ""],
  ["dumb", "Гантель (M27)", 389, 170, 32, [0.96, 0.26, 0.1], [0.92, 0.1, 0.35], [0.6, 0.11, 0.8, 1.6], ""]];
const LAM0 = 5006.84, CKMS = 299792.458;
MODES.m05 = { title: "Гаригийн мананцар", scene: { unit: C.PC, sun: false, sky: { mw: 0.35, gain: 0.8 }, nearMax: 1e-6, clock: { show: true, rate: 0 }, bloom: 0.7 }, make(S, X) {
  const T = S.T, YR0 = 0.55, vol = volume(S, { mode: 3, R: 1, tau: 1, gain: S.lo ? 0.55 : 0.45, seed: [0.33, 0.71, 0.19] }), Y = new T.Vector3(0, 1, 0), ax = new T.Vector3();
  const wd = S.star({ k: "wd", n: "Төвийн од (цагаан одой)", r: 0.02 * RSUN_PC, pos: [0, 0, 0], temp: 40000, light: false, corona: false, prio: 9 });
  const ring = onTop(S.circle(1, { normal: [0, 0, 1], color: "#fde047", opacity: 0.95, n: 160 })), tip = new T.Vector3(), mk = S.mark(() => tip, "θ", { color: "#fde047" });
  const slit = onTop(S.line([[-1, 0, 0], [1, 0, 0]], { color: "#7dd3fc", opacity: 0.8 }), 8);
  let ob = PNE[0], Rt = 0.36, obs = null, rew = 0, done = new Set();
  const Rring = () => +X.p.th / ASEC * ob[2], dl = (v) => LAM0 * v / CKMS;
  const prof = (x, v) => { const s = LAM0 * 8 / CKMS, d = dl(v); return Math.exp(-Math.pow((x + d) / s, 2) / 2) + 0.82 * Math.exp(-Math.pow((x - d) / s, 2) / 2); };
  const xs = Array.from({ length: 61 }, (q, i) => +(-1.5 + i * 0.05).toFixed(2));
  function model() { const v = +X.p.v, d = dl(v); if (obs) { X.plotSet(1, xs.map((x) => [x, +prof(x, v).toFixed(3)])); } X.chartCfg({ lines: [{ x: -d, n: "−Δλ", c: "#e11d48" }, { x: d, n: "+Δλ", c: "#e11d48" }] }); }
  const rms = () => (obs ? Math.sqrt(obs.reduce((s, p) => s + Math.pow(p[1] - prof(p[0], +X.p.v), 2), 0) / obs.length) : NaN);
  function setRing() { const r = Rring(); ring.scale.setScalar(r); tip.set(r * 0.72, r * 0.72, 0); mk.set("θ = " + X.p.th + "″"); S.V.wake(); }
  function build() {
    ob = PNE.find((o) => o[0] === X.p.obj) || PNE[0]; Rt = ob[3] / ASEC * ob[2]; obs = null; rew = 0; X.plotClear();
    vol.u.uA.value.set(YR0, ob[6][0], ob[6][1], ob[6][2]); vol.u.uB.value.set(ob[7][0], ob[7][1], ob[7][2], ob[7][3]);
    vol.mesh.quaternion.setFromUnitVectors(Y, ax.set(ob[5][0], ob[5][1], ob[5][2]).normalize()); vol.setR(Rt / YR0); wd.rExt = Rt * 1.3;
    slit.scale.setScalar(Rt * 0.12); setRing(); model(); card();
    S.frame({ center: [0, 0, 0], w: Rt * 3.9, h: Rt * 3.1, dir: [0, 0, 1] }, 0);
  }
  function card() { S.card("<h5>" + esc(ob[1]) + "</h5>" + pic(ob[8]) + "<table><tr><td>Зай d</td><td>≈ " + ob[2] + " пк</td></tr><tr><td>Хэмжсэн θ</td><td>" + X.p.th + "″</td></tr><tr><td>Радиус R = θ·d</td><td>" + fmt.num(Rring(), 3) + " пк</td></tr><tr><td>Загварын v</td><td>" + X.p.v + " км/с</td></tr><tr><td>Нас R / v</td><td>" + fmt.num(Rring() * PC_KMS_YR / +X.p.v, 3) + " жил</td></tr></table><small>" + (ob[8] ? "Зураг: NASA / ESA / STScI. " : "") + "Ногоон цэнхэр — [O III], улаан — Hα + [N II].</small>"); }
  S.clock.text = () => (rew > 0 ? "t = −" + fmt.num((1 - Math.abs(Math.cos(Math.PI * rew))) * Rt * PC_KMS_YR / ob[4], 3) + " жил" : "Одоо");
  return {
    goal: "Нар шиг од амьдралынхаа төгсгөлд гадна давхаргаа хаяж <b>гаригийн мананцар</b> үүсгэнэ. Бүрхүүлийн <b>өнцгийн радиусыг</b> хэмжиж бодит хэмжээг, [O III] шугамын <b>Доплерийн хуваагдлаас тэлэлтийн хурдыг</b> олоод, мананцар хэдэн жилийн өмнө хаягдсаныг (<b>кинематик нас</b>) тооцно.",
    kit: ["3 гаригийн мананцрын эзэлхүүнт загвар (Хеликс, Цагираг M57, Гантель M27)", "Өнцгийн хэмжигч цагираг (″)", "Төвийн нарийн завсартай спектрограф: [O III] 5006.84 Å", "Загвар шугамын профиль (v-ээр тохируулна)"],
    theory: "Алсын биетийн бодит хэмжээ: <b>R = θ·d</b> (θ радианаар; 1″ = 1/206 265 рад).<br>Тунгалаг, тэлж буй бүрхүүлийн төвийг харахад бидэн рүү ирж буй урд тал ба холдож буй хойд тал нэг дор харагдана — шугам хоёр салаална: <b>Δλ = ±λ₀·v / c</b>. v = 30 км/с үед 5007 Å шугам ±0.50 Å-ээр хуваагдана.<br>Хурд тогтмол гэж үзвэл <b>нас t = R / v</b>; 1 пк / (1 км/с) = 977 800 жил.<br>Гаригийн мананцар ердөө ~10–20 мянган жил гэрэлтээд сарнина — одны 10 тэрбум жилийн амьдралд нүд ирмэхийн зуур. Төвд нь 100 000 K-ээс халуун цагаан одой үлдэнэ.",
    safety: "Бүрхүүлийг жигд хурдтай тэлдэг гэж авсан (бодитоор хурд өөрчлөгддөг тул кинематик нас ойролцоо утга). Зай, өнцөг, хурдны лавлах утгууд ойролцоо. Хэлбэрүүд нь ерөнхий загвар: цагираг/торус, туйлын дэлбээ, радиал зангилаа.",
    steps: ["Мананцрыг Дэлхийн талаас ажиглаад, дотор нь нисэж бүрхүүлийн хэлбэрийг судал.", "Хэмжигч цагиргийг тод бүрхүүлийн гол хэсэгтэй давхцуулж θ-г ол.", "«Спектр авах» дарж [O III] шугамын хоёр оргилыг хар.", "Загварын хурд v-г өөрчилж улаан муруй, босоо шугамуудыг ажигласан оргилуудтай давхцуул.", "«Бүртгэх» дарж R, v, насыг хүснэгтэд оруул; өөр мананцар сонгож давт.", "«Тэлэлтийг эргүүлэх» товчоор бүрхүүл од руугаа буцаж хумигдахыг үз."],
    params: [
      { k: "obj", n: "Мананцар", opts: PNE.map((o) => [o[0], o[1]]), v: "helix" },
      { k: "th", n: "Хэмжигч цагиргийн өнцгийн радиус θ", u: "″", min: 10, max: 600, step: 1, v: 300 },
      { k: "v", n: "Загварын тэлэлтийн хурд v", u: "км/с", min: 5, max: 60, step: 0.5, v: 20 },
    ],
    actions: [{ k: "spec", n: "Спектр авах", icon: "zap" }, { k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "back", n: "Тэлэлтийг эргүүлэх", icon: "timer" }, { k: "view", n: "Дэлхийгээс харах", icon: "eye" }],
    chart: { x: "λ − 5006.84, Å", y: "Эрчим (харьцангуй)", type: "line", xr: [-1.5, 1.5], series: [{ n: "Ажигласан [O III]", c: "#0d9488" }, { n: "Загвар (v)", c: "#e11d48" }] },
    cols: ["Мананцар", "d, пк", "θ, ″", "R, пк", "2Δλ, Å", "v, км/с", "Нас, жил"],
    reset() { done = new Set(); build(); },
    onParam(k) { if (k === "obj") build(); else if (k === "th") { setRing(); card(); X.step(1); } else { model(); card(); if (obs && rms() < 0.06) X.step(3); } },
    onAction(k) {
      if (k === "view") { S.frame({ center: [0, 0, 0], w: Rt * 3.9, h: Rt * 3.1, dir: [0, 0, 1] }, 1.2); return; }
      if (k === "back") { if (rew <= 0) { rew = 1e-4; X.step(5); } return; }
      if (k === "spec") { const j = PNE.indexOf(ob); obs = xs.map((x, i) => [x, +(prof(x, ob[4]) + 0.03 * hsh(i, j + 2)).toFixed(3)]); X.plotSet(0, obs); model(); X.step(2); return; }
      if (!obs) { X.note("Эхлээд «Спектр авах» товчоор [O III] шугамыг хэмжинэ үү."); return; }
      const v = +X.p.v, R = Rring(), age = R * PC_KMS_YR / v;
      X.row([ob[1], ob[2], +X.p.th, +R.toPrecision(3), +(2 * dl(v)).toFixed(2), v, +age.toPrecision(3)]); done.add(ob[0]); X.step(4);
      if (rms() > 0.08) X.note("Загвар муруй ажигласан оргилуудтай сайн давхцаагүй байна (тохирцын алдаа " + fmt.num(rms(), 2) + ") — v-г нарийвчилна уу.");
      else if (Math.abs(Math.log10(age / (Rt * PC_KMS_YR / ob[4]))) > 0.3) X.result("<b>" + esc(ob[1]) + ":</b> θ = " + X.p.th + "″, v = " + v + " км/с → нас ≈ " + fmt.num(age, 2) + " жил, харин лавлах тооцоо ≈ " + fmt.num(Rt * PC_KMS_YR / ob[4], 2) + " жил — " + fmt.num(Math.max(age / (Rt * PC_KMS_YR / ob[4]), (Rt * PC_KMS_YR / ob[4]) / age), 2) + " дахин " + (age > Rt * PC_KMS_YR / ob[4] ? "их" : "бага") + " гарлаа. " + (Math.abs(+X.p.th / ob[3] - 1) > 0.25 ? "Хэмжигч цагираг мананцрын тод хүрээтэй таарахгүй байна: θ-г мананцрын ирмэгт давхцуулж дахин бүртгэ." : "Тэлэлтийн хурд v-г ажигласан хоёр оргилд нарийн тааруулж дахин бүртгэ."));   // буруу хэмжилтэд «бүгд ~10⁴ жил» гэсэн дүгнэлт гаргахгүй
      else X.result("<b>" + esc(ob[1]) + ":</b> θ = " + X.p.th + "″, d ≈ " + ob[2] + " пк → R = " + fmt.num(R, 3) + " пк; шугамын хуваагдал 2Δλ = " + fmt.num(2 * dl(v), 3) + " Å → v = " + v + " км/с → <b>нас ≈ " + fmt.num(age, 2) + " жил</b> (лавлах тооцоо ≈ " + fmt.num(Rt * PC_KMS_YR / ob[4], 2) + " жил). " + (done.size >= 2 ? "Хэмжсэн мананцрууд бүгд ~10⁴ жилийн настай: гаригийн мананцар бол одны амьдралын маш богино үе шат." : "Өөр мананцар хэмжиж насыг нь харьцуул."));
    },
    tick(dt) { if (rew > 0) { rew += Math.min(dt, 0.1) / 7; const f = Math.max(0.02, Math.abs(Math.cos(Math.PI * Math.min(rew, 1)))); vol.setR(Rt / YR0 * f); if (rew >= 1) { rew = 0; vol.setR(Rt / YR0); } } },
    read() { const R = Rring(), v = +X.p.v; return [["Радиус R = θ·d", fmt.num(R, 3), "пк"], ["Хуваагдал 2Δλ (загвар)", fmt.num(2 * dl(v), 3), "Å"], ["Тохирцын алдаа", obs ? fmt.num(rms(), 2) : "—"], ["Кинематик нас R / v", fmt.num(R * PC_KMS_YR / v, 3), "жил"], ["Төвийн одны T", "> 100 000", "K"]]; },
    busy: () => rew > 0,
    snap: () => ({ sp: !!obs }), load(s) { if (s.sp && !obs) { const j = PNE.indexOf(ob); obs = xs.map((x, i) => [x, +(prof(x, ob[4]) + 0.03 * hsh(i, j + 2)).toFixed(3)]); X.plotSet(0, obs); model(); } },
  };
} };

/* ======================= m06 — Суперновагийн үлдэгдэл: тэсрэлтийн долгионы R(t) ======================= */
// [түлхүүр, нэр, радиус пк, нас жил, тайлбар, зураг] — Cas A: θ ≈ 2.5′, d = 3.4 кпк; Тихо (SN 1572): θ ≈ 4.2′, d ≈ 2.8 кпк; Хунгийн гогцоо: θ ≈ 1.5°, d = 735 пк (ойролцоо)
const SNRS = [["none", "— (харьцуулахгүй)", 0, 0, "", ""], ["casa", "Кассиопея A", 2.5, 345, "II төрөл; ≈1681 онд дэлбэрсэн", "img_casa"], ["tycho", "Тихогийн супернова (1572)", 3.4, 454, "Ia төрөл; M ≈ 1.4 M☉", ""], ["cyg", "Хунгийн гогцоо", 19, 21000, "хөгшин үлдэгдэл, сийрэг орчин", ""]];
MODES.m06 = { title: "Суперновагийн үлдэгдэл", scene: { unit: C.PC, sun: false, sky: { mw: 0.45, gain: 0.9 }, nearMax: 1e-4, clock: { show: true, rate: 0 }, bloom: 0.8 }, make(S, X) {
  const YR0 = 0.8, vol = volume(S, { mode: 4, R: 1, steps: S.lo ? 26 : 56, gain: S.lo ? 0.5 : 0.4, seed: [0.19, 0.43, 0.67] });
  const cen = anchor(S, "snr", "Дэлбэрэлтийн төв", [0, 0, 0], 2, "#bcd4ff", 9, 0.6);
  const refRing = onTop(S.circle(1, { normal: [0, 0, 1], color: "#fde047", opacity: 0.9, n: 160 })), tip = new S.T.Vector3(), mk = S.mark(() => (ref[2] ? tip : null), "", { color: "#fde047" });
  let t = 300, R = 1, v = 0, fw = 0, ref = SNRS[0], crossed = false, nS = 0, last = 0;
  const E = () => +X.p.E, n0 = () => Math.pow(10, +X.p.lgn), Mej = () => +X.p.mej;
  const v0 = () => 0.010227 * Math.sqrt(E() / Mej());                    // пк/жил: √(2E/M), E — 10⁵¹ эрг, M — M☉
  const kS = () => 0.3145 * Math.pow(E() / n0(), 0.2);                  // Седов: R = kS·t^0.4 (пк, жил), ρ = 1.4·m_H·n
  const tST = () => Math.pow(kS() / v0(), 1 / 0.6), tRad = () => 2.9e4 * Math.pow(E(), 4 / 17) * Math.pow(n0(), -9 / 17);
  const Rb = (q) => Math.pow(Math.pow(v0() * q, -3) + Math.pow(kS() * Math.pow(q, 0.4), -3), -1 / 3);
  const Rof = (q) => { const tr = tRad(); return q <= tr ? Rb(q) : Rb(tr) * Math.pow(q / tr, 2 / 7); };
  const phase = (q) => (q > tRad() ? 3 : q > 2.5 * tST() ? 2 : q > 0.6 * tST() ? 1 : 0), PH = ["Чөлөөт тэлэлт", "Шилжилт", "Седов–Тейлор", "Цацрагийн үе"];
  function upd() {
    const q = Math.max(t, 0.5); R = Rof(q); v = (Rof(q * 1.005) - Rof(q * 0.995)) / (q * 0.01) / 1.0227e-6;
    const x1 = sst(0.5 * tST(), 2.5 * tST(), q), x2 = sst(0.6 * tRad(), 1.5 * tRad(), q);
    vol.u.uA.value.set(YR0, (S.lo ? 0.06 : 0.04) * (1 + 0.6 * x2), 0.08 + 0.1 * x2, 0);
    vol.u.uB.value.set(((1 - x1) + 0.1) * (1 - x2), (0.55 + 0.45 * x1) * (1 - 0.8 * x2), 0.04 + 0.96 * x2, Math.exp(-q / 12));
    vol.setR(R / YR0); cen.rExt = R;
    if (X.p.follow && (R * 2.7 > fw || R * 2.7 < fw * 0.25)) { fw = R * 2.7 * 1.55; S.frame({ center: [0, 0, 0], w: fw, h: fw * 0.8, dir: [0.18, 0.22, 1] }, 0.6); }
  }
  function setRef() { ref = SNRS.find((s) => s[0] === X.p.ref) || SNRS[0]; refRing.visible = !!ref[2]; if (ref[2]) { refRing.scale.setScalar(ref[2]); tip.set(ref[2] * 0.72, ref[2] * 0.72, 0); mk.set(ref[1] + ": R ≈ " + ref[2] + " пк"); } crossed = R >= ref[2]; card(); S.V.wake(); }
  function card() {
    S.card("<h5>" + (ref[2] ? esc(ref[1]) : "Тэсрэлтийн долгион") + "</h5>" + (ref[2] ? pic(ref[5]) : "") + "<table>" + (ref[2] ? "<tr><td>Радиус</td><td>≈ " + ref[2] + " пк</td></tr><tr><td>Бодит нас</td><td>≈ " + fmt.num(ref[3]) + " жил</td></tr>" : "") + "<tr><td>Седовын үе эхлэх</td><td>≈ " + fmt.num(2.5 * tST(), 2) + " жил</td></tr><tr><td>Цацрагийн үе эхлэх</td><td>≈ " + fmt.num(tRad(), 2) + " жил</td></tr><tr><td>Анхны хурд</td><td>" + fmt.num(v0() / 1.0227e-6, 3) + " км/с</td></tr></table><small>" + (ref[2] ? esc(ref[4]) + ". Долгион шар цагирагт хүрэх хугацааг бодит настай тулга." : "Цэнхэр — рентген туяат халуун хий, улбар/ногоон — шидэгдсэн бодис, улаан — хөрсөн утаслаг (Hα).") + "</small>");
  }
  function rec(tag) {
    const ph = phase(t), Rm = R * (1 + 0.012 * hsh(nS, 1)), vm = v * (1 + 0.02 * hsh(nS, 2)); nS++;
    X.row([(tag ? tag + " " : "") + +t.toPrecision(3), +Rm.toPrecision(3), +vm.toPrecision(3), fmt.sci(1.36e5 * Math.pow(vm / 100, 2), 2), PH[ph], +(0.1448 * n0() * R * R * R).toPrecision(3)]);
    X.plot(ph === 2 ? 0 : ph === 3 ? 2 : 1, +lg(t).toFixed(3), +lg(Rm).toFixed(3)); X.step(1);
    const sed = X.rows.filter((r) => r[4] === PH[2]);
    if (sed.length >= 3) { const f = X.linfit(sed.map((r) => [lg(parseFloat(String(r[0]).replace(/^\D+/, ""))), lg(r[1])])); X.step(3);
      X.result("Седов–Тейлорын үеийн " + sed.length + " хэмжилтээр lg R – lg t-ийн налалт <b>" + (f ? fmt.num(f.a, 2) : "—") + "</b> (онолоор 2/5 = 0.40): <b>R ∝ (E·t² / ρ)<sup>1/5</sup></b>. Эхний үед шидэгдсэн бодис саадгүй тэлнэ (R ∝ t, налалт 1); шүүрдсэн хийн масс шидэгдсэн массаас давмагц долгион удааширч, ~" + fmt.num(tRad(), 2) + " жилийн дараа хий хөрч оптик утаслаг (Хунгийн гогцоо шиг) үүсгэнэ. Радиус, насыг хэмжээд E/ρ-г олох боломжтой — анхны атомын тэсрэлтийн энергийг Тейлор яг ингэж тооцсон."); }
  }
  S.clock.text = () => "t = " + fmt.num(t, 3) + " жил";
  return {
    goal: "Супернова дэлбэрэхэд 10⁵¹ эрг энерги од хоорондын хийд цохилтын долгион болон тархана. Долгионы <b>радиус R, хурд v</b>-г цаг хугацааны турш хэмжиж, тэлэлтийн гурван үе шатыг (чөлөөт тэлэлт → <b>Седов–Тейлор R ∝ t<sup>2/5</sup></b> → цацрагийн үе) ялгаж, бодит үлдэгдлийн настай тулгана.",
    kit: ["Үлдэгдлийн эзэлхүүнт загвар: цохилтын долгион, шидэгдсэн бодис, утаслаг", "Дэлбэрэлтийн энерги, шидэгдсэн масс, орчны нягтын тохируулга", "Радиус (±1%), хурд (±2%) хэмжигч", "Бодит үлдэгдлийн жишиг цагираг (Cas A, Тихо, Хунгийн гогцоо)", "lg R – lg t график"],
    theory: "<b>1. Чөлөөт тэлэлт:</b> шидэгдсэн бодис v₀ = (2E / M)<sup>1/2</sup> ≈ 10 000 км/с хурдтай (E = 10⁵¹ эрг, M = 1 M☉) саадгүй тэлнэ: R = v₀·t.<br><b>2. Седов–Тейлор:</b> шүүрдсэн масс (4/3)πR³ρ шидэгдсэн массаас давахад энерги хадгалагдсан тэсрэлтийн долгион: <b>R = 1.15·(E·t² / ρ)<sup>1/5</sup></b> ≈ 0.31·(E₅₁ / n)<sup>1/5</sup>·t<sup>2/5</sup> пк (t жилээр), v = (2/5)·R / t.<br>Цохилтын ард хийн температур: <b>T = 3μm<sub>H</sub>v² / (16k)</b> ≈ 1.4×10⁵ K·(v / 100 км/с)² — мянга мянган км/с хурдтай үед сая сая градус, рентген туяа цацруулна.<br><b>3. Цацрагийн үе:</b> t ≈ 2.9×10⁴·E₅₁<sup>4/17</sup>·n<sup>−9/17</sup> жилийн дараа хий хурдан хөрч, нягт хүйтэн бүрхүүл үүснэ: R ∝ t<sup>2/7</sup>.<br>Шүүрдсэн масс: M<sub>sw</sub> ≈ 0.145·n·R³ M☉ (R пк-ээр).",
    safety: "Үе шатуудыг гөлгөр залгасан ойролцоо загвар (бодит шилжилт: Truelove & McKee 1999). Орчны хий нэгэн төрлийн, дэлбэрэлт бөмбөрцөг тэгш хэмтэй гэж авсан. Цагийн хурд логарифм: үлдэгдэл хөгшрөх тусам цаг хурдан гүйнэ. Хавчны мананцар шиг пульсарын салхиар тэлдэг үлдэгдэлд энэ хууль үйлчлэхгүй.",
    steps: ["«Дэлбэлэх» товчоор шинэ дэлбэрэлт эхлүүл; дотор нь нисэж шидэгдсэн бодисын бөөмсийг хар.", "Тэлэх явцад «Хэмжих» товчийг 8–10 удаа дарж t, R, v-г бүртгэ (үе шат бүрд).", "Орчны нягтыг 10 дахин өсгөж дахин дэлбэл — Седовын үе хэзээ эхлэх вэ?", "График дээр Седовын үеийн цэгүүдийн налалт 0.4 гарахыг шалга.", "Жишиг үлдэгдэл сонгож, долгион шар цагирагт хүрэх хугацаа бодит настай таарах E, n, M-ийг ол."],
    params: [
      { k: "E", n: "Дэлбэрэлтийн энерги E", u: "×10⁵¹ эрг", min: 0.3, max: 3, step: 0.1, v: 1 },
      { k: "mej", n: "Шидэгдсэн масс M", u: "M☉", min: 1, max: 15, step: 0.2, v: 1.4 },
      { k: "lgn", n: "Орчны нягт lg n", u: "lg см⁻³", min: -2, max: 1, step: 0.1, v: 0 },
      { k: "ref", n: "Жишиг үлдэгдэл", opts: SNRS.map((s) => [s[0], s[1]]), v: "none" },
      { k: "speed", n: "Цагийн хурд", opts: [[1, "Хэвийн"], [0.3, "Удаан"], [3, "Хурдан"], [0, "Зогсоох"]], v: 1 },
      { k: "follow", n: "Камер үлдэгдлийг дагах", bool: true, v: true },
    ],
    actions: [{ k: "boom", n: "Дэлбэлэх", icon: "zap" }, { k: "rec", n: "Хэмжих", pri: true, icon: "plus" }, { k: "view", n: "Бүхэлд нь харах", icon: "eye" }],
    chart: { x: "lg t (жил)", y: "lg R (пк)", type: "scatter", fit: true, series: [{ n: "Седов–Тейлор", c: "#2563eb" }, { n: "Чөлөөт тэлэлт / шилжилт", c: "#f59e0b" }, { n: "Цацрагийн үе", c: "#e11d48" }] },
    cols: ["t, жил", "R, пк", "v, км/с", "T цохилт, K", "Үе шат", "Шүүрдсэн масс, M☉"],
    reset() { t = 300; nS = 0; fw = 0; last = 0; upd(); setRef(); },
    onParam(k) { if (k === "ref") setRef(); else if (k !== "speed" && k !== "follow") { upd(); crossed = R >= ref[2]; card(); X.step(2); } else if (k === "follow" && X.p.follow) { fw = 0; upd(); } },
    onAction(k) {
      if (k === "view") { fw = R * 2.7 * 1.55; S.frame({ center: [0, 0, 0], w: fw, h: fw * 0.8, dir: [0.18, 0.22, 1] }, 1); return; }
      if (k === "boom") { t = 0; fw = 0; crossed = false; upd(); X.step(0); return; }
      if (t < 1) { X.note("Долгион дөнгөж эхэлж байна — хэдэн секунд хүлээгээд хэмжинэ үү."); return; }
      rec("");
    },
    tick(dt) {
      const sp = +X.p.speed; if (!sp || t > 3e5 || (t > 100 && v < 15)) return;
      let rem = Math.min(dt, 0.1) * sp; while (rem > 1e-6) { const h = Math.min(rem, 0.02); t += h * Math.max(15, t * 0.45); rem -= h; }
      upd();
      if (ref[2] && !crossed && R >= ref[2]) { crossed = true; rec("◎"); X.step(4); X.note(ref[1] + "-ийн радиуст (" + ref[2] + " пк) t ≈ " + fmt.num(t, 3) + " жилд хүрлээ; бодит нас ≈ " + fmt.num(ref[3]) + " жил."); }
      if (Math.abs(t - last) > last * 0.08 + 5) { last = t; card(); }
    },
    read() { return [["Цаг t", fmt.num(t, 3), "жил"], ["Радиус R", fmt.num(R, 3), "пк"], ["Долгионы хурд v", fmt.num(v, 3), "км/с"], ["Цохилтын ард T", fmt.sci(1.36e5 * Math.pow(v / 100, 2), 2), "K"], ["Шүүрдсэн масс", fmt.num(0.1448 * n0() * R * R * R, 3), "M☉"], ["Үе шат", PH[phase(t)]]]; },
    busy: () => +X.p.speed > 0 && t < 3e5,
    snap: () => ({ t: +t.toPrecision(5) }), load(s) { if (Number.isFinite(s.t) && s.t >= 0 && s.t <= 3.1e5) { t = s.t; upd(); } },
  };
} };

L.sim("neb", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
