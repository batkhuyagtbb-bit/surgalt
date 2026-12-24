/* surgalt.mn — сансар судлалын хөдөлгүүр «sph»: «Сансрын үзэгдэл» салбарын эхний 9 лаборатори (spacephen-1 … spacephen-9). Kit: lab-sim-spk.js (SGSpace).
   Бусад салбарт байгаа ижил сэдэвтэй лабаас (emx m02/m03, ssz m08–m10, sux, bhx m02/m06, gax m09, neb m06) өөр өнцгөөр:
     m01 — Нар хиртэлт: яагаад сар бүр болдоггүй вэ — шинэ сар бүрд сүүдрийн тэнхлэгийн зөрүү γ-г хэмжиж хиртэлтийн улирлыг олно (2026–2028 оны бодит огноо)
     m02 — Сар хиртэлт: яагаад улаан бэ — Дэлхийн агаар мандлаар хугарсан гэрлийг R, G, B шүүлтүүрээр хэмжинэ (Рэлей, озон, галт уулын аэрозол, Данжоны шатлал)
     m03 — Солирын бороо: газраас шөнийн тэнгэрт 1 цагийн тооллого хийж, радиантын өндрөөс хамаарах хуулиар ZHR-ийг гаргана
     m04 — Сүүлт одны үзэгдэл: Дэлхийгээс харагдах хэмжээ m = H + 5 lg Δ + 2.5 n lg r-ийн H, n-ийг фотометрээр тогтооно (Галлей, Хейл–Бопп, NEOWISE)
     m05 — Туйлын туяа: хоёр станцаас өнцөг хэмжиж өндрийг гурвалжлах; электроны энерги → нэвтрэх гүн → өнгө; дэд шуурга
     m06 — Супернова: дэлбэрэлтийн гэрлийн муруйг хэмжиж, сүүлийн налуугаас ⁵⁶Co-ийн хагас задралын үе ба ⁵⁶Ni-ийн массыг олно
     m07 — Гамма цацрагийн тэсрэлт: нарийн тийрэлтэт урсгал; T90, флюенс, улаан шилжилтээс E_iso ба жинхэнэ энерги, харагдах магадлал
     m08 — Гравитацийн линз: бичил линзийн үзэгдэл — өсгөлтийн муруй A(u), Эйнштейний хугацаа t_E ∝ √M, гаригийн «шовх»
     m09 — Гравитацийн долгион: лазер интерферометрийн гарын уртын өөрчлөлт ΔL = ½hL, далайц ∝ 1/r, антенны чиглэлийн диаграмм
   Эх сурвалж: Сар, Нарны байрлал — J. Meeus «Astronomical Algorithms» (1998) 25, 47-р бүлэг (товчилсон цуваа); хиртэлтийн γ-г NASA-гийн каталог (F. Espenak)-тай тулгасан;
   Рэлейн сарнил — Hansen & Travis (1974); озоны Шаппюи зурвас — ойролцоо; сүүлт одны элемент — JPL Small-Body Database (ойролцоолсон), фотометрийн H, n — ойролцоо;
   солирын бороо — IMO Meteor Shower Calendar; агаар мандлын нягт — U.S. Standard Atmosphere 1976; электроны нэвтрэх зам — Rees (1989);
   ⁵⁶Ni/⁵⁶Co-ийн энерги ялгарал — Nadyozhin (1994); GRB-ийн импульс — Norris нар (1996, 2005); Эйнштейний өнцөг κ = 8.144 мсек/M☉ (Gould 2000);
   LIGO: гарын урт 4 км, GW150914 — Abbott нар (2016). */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { B, C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const PI = Math.PI, lg = Math.log10;
const MODES = {};

/*#MATH0 — цэвэр тооцоо (node дээр тусад нь шалгасан) */
const REK = 6378.137, RMK = 1737.4, RSK = 695700, AUK = 149597870.7, EPS = 23.4393 * Math.PI / 180;
// Сарын геоцентр эклиптик байрлал — Meeus 47-р бүлгийн гол гишүүд [D, M, M′, F, Σl (10⁻⁶ °), Σr (м)] → уртраг ±0.003°, өргөрөг ±0.002° орчим
const ML = [[0,0,1,0,6288774,-20905355],[2,0,-1,0,1274027,-3699111],[2,0,0,0,658314,-2955968],[0,0,2,0,213618,-569925],[0,1,0,0,-185116,48888],[0,0,0,2,-114332,-3149],[2,0,-2,0,58793,246158],[2,-1,-1,0,57066,-152138],[2,0,1,0,53322,-170733],[2,-1,0,0,45758,-204586],[0,1,-1,0,-40923,-129620],[1,0,0,0,-34720,108743],[0,1,1,0,-30383,104755],[2,0,0,-2,15327,10321],[0,0,1,2,-12528,0],[0,0,1,-2,10980,79661],[4,0,-1,0,10675,-34782],[0,0,3,0,10034,-23210],[4,0,-2,0,8548,-21636],[2,1,-1,0,-7888,24208],[2,1,0,0,-6766,30824],[1,0,-1,0,-5163,-8379],[1,1,0,0,4987,-16675],[2,-1,1,0,4036,-12831],[2,0,2,0,3994,-10445],[4,0,0,0,3861,-11650],[2,0,-3,0,3665,14403],[0,1,-2,0,-2689,-7003],[2,0,-1,2,-2602,0],[2,-1,-2,0,2390,10056],[1,0,1,0,-2348,6322],[2,-2,0,0,2236,-9884],[0,1,2,0,-2120,5751],[0,2,0,0,-2069,0],[2,-2,-1,0,2048,-4950],[2,0,1,-2,-1773,4130],[2,0,0,2,-1595,0],[4,-1,-1,0,1215,-3958],[0,0,2,2,-1110,0],[3,0,-1,0,-892,3258],[2,1,1,0,-810,2616],[4,-1,-2,0,759,-1897],[0,2,-1,0,-713,-2117],[2,2,-1,0,-700,2354],[2,1,-2,0,691,0],[2,-1,0,-2,596,0],[4,0,1,0,549,-1423],[0,0,4,0,537,-1117],[4,-1,0,0,520,-1571],[1,0,-2,0,-487,-1739]];
const MBT = [[0,0,0,1,5128122],[0,0,1,1,280602],[0,0,1,-1,277693],[2,0,0,-1,173237],[2,0,-1,1,55413],[2,0,-1,-1,46271],[2,0,0,1,32573],[0,0,2,1,17198],[2,0,1,-1,9266],[0,0,2,-1,8822],[2,-1,0,-1,8216],[2,0,-2,-1,4324],[2,0,1,1,4200],[2,1,0,-1,-3359],[2,-1,-1,1,2463],[2,-1,0,1,2211],[2,-1,-1,-1,2065],[0,1,-1,-1,-1870],[4,0,-1,-1,1828],[0,1,0,1,-1794],[0,0,0,3,-1749],[0,1,-1,1,-1565],[1,0,0,1,-1491],[0,1,1,1,-1475],[0,1,1,-1,-1410],[0,1,0,-1,-1344],[1,0,0,-1,-1335],[0,0,3,1,1107],[4,0,0,-1,1021],[4,0,-1,1,833]];
const DR = Math.PI / 180;
// jd — UT; ΔT ≈ 70 с (2020-иод он)
function moonEcl(jd, out) {
  const T = (jd + 70 / 86400 - 2451545) / 36525, T2 = T * T;
  const Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T2, D = (297.8501921 + 445267.1114034 * T - 0.0018819 * T2) * DR, M = (357.5291092 + 35999.0502909 * T - 0.0001536 * T2) * DR,
    Mp = (134.9633964 + 477198.8675055 * T + 0.0087414 * T2) * DR, F = (93.272095 + 483202.0175233 * T - 0.0036539 * T2) * DR, E = 1 - 0.002516 * T,
    A1 = (119.75 + 131.849 * T) * DR, A2 = (53.09 + 479264.29 * T) * DR, A3 = (313.45 + 481266.484 * T) * DR, LpR = Lp * DR;
  let sl = 0, sr = 0, sb = 0;
  for (const q of ML) { const a = q[0] * D + q[1] * M + q[2] * Mp + q[3] * F, e = q[1] === 0 ? 1 : Math.abs(q[1]) === 1 ? E : E * E; sl += q[4] * e * Math.sin(a); sr += q[5] * e * Math.cos(a); }
  for (const q of MBT) { const a = q[0] * D + q[1] * M + q[2] * Mp + q[3] * F, e = q[1] === 0 ? 1 : Math.abs(q[1]) === 1 ? E : E * E; sb += q[4] * e * Math.sin(a); }
  sl += 3958 * Math.sin(A1) + 1962 * Math.sin(LpR - F) + 318 * Math.sin(A2);
  sb += -2235 * Math.sin(LpR) + 382 * Math.sin(A3) + 175 * Math.sin(A1 - F) + 175 * Math.sin(A1 + F) + 127 * Math.sin(LpR - Mp) - 115 * Math.sin(LpR + Mp);
  out.lon = (Lp + sl / 1e6) * DR; out.lat = (sb / 1e6) * DR; out.r = 385000.56 + sr / 1000; out.F = F; out.node = (125.0445479 - 1934.1362891 * T) * DR; return out;
}
// Нарны геоцентр эклиптик уртраг (рад), зай (км) — Meeus 25-р бүлэг (±0.01°)
function sunEcl(jd, out) {
  const T = (jd + 70 / 86400 - 2451545) / 36525, L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T, M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * DR, e = 0.016708634 - 0.000042037 * T;
  const Cc = (1.914602 - 0.004817 * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
  out.lon = (L0 + Cc) * DR; out.r = (1.000001018 * (1 - e * e)) / (1 + e * Math.cos(M + Cc * DR)) * AUK; return out;
}
const _m = {}, _s = {};
// Сарны сүүдрийн тэнхлэг Дэлхийн төвөөс хэр зөрж өнгөрөх вэ: → {g (Дэлхийн радиусаар, хойд тал +), D (Сар → үндсэн хавтгай, км), dms, lat (Сарын өргөрөг, рад), el (Нар–Сарын уртрагийн зөрүү, рад)}
function axisMiss(jd, kLat, out) {
  moonEcl(jd, _m); sunEcl(jd, _s); const b = _m.lat * kLat, cb = Math.cos(b);
  const mx = _m.r * cb * Math.cos(_m.lon), my = _m.r * cb * Math.sin(_m.lon), mz = _m.r * Math.sin(b), sx = _s.r * Math.cos(_s.lon), sy = _s.r * Math.sin(_s.lon);
  let dx = mx - sx, dy = my - sy, dz = mz; const dl = Math.hypot(dx, dy, dz); dx /= dl; dy /= dl; dz /= dl;
  const t = -(mx * dx + my * dy + mz * dz), px = mx + dx * t, py = my + dy * t, pz = mz + dz * t, zq = py * Math.sin(EPS) + pz * Math.cos(EPS);
  out.g = (Math.hypot(px, py, pz) / REK) * (zq >= 0 ? 1 : -1); out.D = t; out.dms = dl; out.lat = b; let el = (_m.lon - _s.lon) % (2 * Math.PI); if (el > Math.PI) el -= 2 * Math.PI; if (el < -Math.PI) el += 2 * Math.PI; out.el = el; out.px = px; out.py = py; out.pz = pz; return out;
}
// jd-д хамгийн ойрын шинэ сар (уртрагаар нийлэх агшин)
function newMoonNear(jd) { const o = {}; let t = jd; for (let i = 0; i < 8; i++) { axisMiss(t, 1, o); t -= (o.el * 180 / Math.PI) / 12.1907; } return t; }
// шинэ сарын орчимд хамгийн их хиртэлтийн агшин ба ангилал
function eclipseAt(jdNew, kLat) {
  const o = {}; let bt = jdNew, bg = 1e9;
  for (let i = -72; i <= 72; i++) { const t = jdNew + i / 288; axisMiss(t, kLat, o); if (Math.abs(o.g) < bg) { bg = Math.abs(o.g); bt = t; } }
  for (let st = 1 / 288, k = 0; k < 12; k++) { st /= 2; for (const t of [bt - st, bt + st]) { axisMiss(t, kLat, o); if (Math.abs(o.g) < bg) { bg = Math.abs(o.g); bt = t; } } }
  axisMiss(bt, kLat, o); const g = o.g, ag = Math.abs(g), pen = (RMK + (o.D * (RSK + RMK)) / o.dms) / REK;
  let type = "none";
  if (ag < 1 + pen) { type = "partial"; if (ag < 0.9972) { const dSurf = o.D - Math.sqrt(1 - ag * ag) * REK, u = RMK - (dSurf * (RSK - RMK)) / o.dms; type = u > 0 ? "total" : "annular"; } }
  return { jd: bt, g, type, lat: o.lat, pen, mag: type === "partial" ? clamp01((1 + pen - ag) / (2 * pen - 0.02)) : type === "none" ? 0 : 1 };
}
const clamp01 = (x) => Math.max(0, Math.min(1, x));

/* Сар хиртэлтийн умбрын гэрэлтүүлэг (ойролцоо загвар). Нарны дискийн a (′) зурвасаас гарч, h өндөрт шүргэсэн туяа хугарлаар δ(h) = δ₀·e^(−h/H) нугарч,
   Сарны зайд тэнхлэгээс σ = π(1 + h/R) − δ(h) + a зайд буна. Гэрэлтүүлэг = Σ жин · нэвтрүүлэлт T_λ(h) · радиал сийрэгжилт · тойргийн төвлөрөл.
   T: Рэлей τ(λ) (Hansen & Travis 1974), шүргэх замын агаарын масс √(2πR/H); озон (Шаппюи), тропосферийн ба галт уулын аэрозол, үүл. */
const UMB = { piM: 57.0, sS: 16.0, d0: 70.0, H: 8.0, tauR: [0.0493, 0.0973, 0.2213], tauO: [0.030, 0.030, 0.004], aerK: [0.85, 1.0, 1.22] };
function umbraHeight(v) { // π(1 + h/R) − δ₀e^(−h/H) = v → h (км); шийдгүй бол −1
  const g = (h) => UMB.piM * (1 + h / REK) - UMB.d0 * Math.exp(-h / UMB.H); if (v < g(0)) return -1; let a = 0, b = 4 * REK;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (g(m) < v) a = m; else b = m; } return (a + b) / 2;
}
function umbraT(h, c, o) { // c: 0 улаан (650 нм), 1 ногоон (550), 2 цэнхэр (450)
  const X = Math.sqrt((2 * Math.PI * REK) / UMB.H) * Math.exp(-h / UMB.H); let tau = UMB.tauR[c] * X;
  tau += 0.12 * UMB.aerK[c] * Math.sqrt((2 * Math.PI * REK) / 1.5) * Math.exp(-h / 1.5);                              // тропосферийн аэрозол (босоо τ = 0.12, масштабын өндөр 1.5 км)
  const slab = (z, w) => (h < z - w ? 2 / Math.sqrt((2 * (z - h)) / REK) : h < z + w ? (2 / Math.sqrt((2 * w) / REK)) * ((z + w - h) / (2 * w)) : 0);   // нимгэн давхаргыг ташуу нэвтрэх
  if (o.oz) tau += UMB.tauO[c] * slab(22, 5);
  if (o.aer > 0) tau += o.aer * UMB.aerK[c] * slab(21, 4);
  const cloud = 1 - 0.55 * clamp01((7 - h) / 5);                                                                       // хөвөөний тал орчим нь үүлтэй (оройн өндөр ≤ 7 км)
  return Math.exp(-tau) * cloud;
}
function umbraI(sig, o, out) { // σ (′) → out[0..2] = харьцангуй гэрэлтүүлэг (1 = хиртээгүй); out[3] = гол туяаны дундаж өндөр; out[4] = шууд (хугараагүй) хэсэг
  const N = 24, cap = 40; let sw = 0, geo = 0, hw = 0, hs = 0; out[0] = out[1] = out[2] = 0;
  for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N * 2 - 1) * UMB.sS, w = Math.sqrt(1 - (a / UMB.sS) ** 2); sw += w;
    if (sig - a >= UMB.piM) geo += w;
    for (const v of [sig - a, -sig - a]) { const h = umbraHeight(v); if (h < 0) continue;
      const dil = 1 / (1 + ((UMB.d0 * REK) / (UMB.piM * UMB.H)) * Math.exp(-h / UMB.H)), foc = Math.min((UMB.piM * (1 + h / REK)) / Math.max(Math.abs(v), 1e-3), cap), k = w * dil * foc;
      for (let c = 0; c < 3; c++) out[c] += k * umbraT(h, c, o); const kk = k * umbraT(h, 0, o); hw += kk; hs += kk * h; } }
  for (let c = 0; c < 3; c++) out[c] = Math.min(1, out[c] / sw); out[3] = hw > 0 ? hs / hw : 0; out[4] = geo / sw; return out;
}

/* U.S. Standard Atmosphere 1976: [өндөр км, нягт кг/м³] → өндрөөс дээших баганын масс; электроны нэвтрэх зам R(E) = 4.30×10⁻⁷ + 5.36×10⁻⁶·E^1.67 г/см² (E — кэВ; Rees 1989) */
const USSA = [[80, 1.846e-5], [90, 3.416e-6], [100, 5.604e-7], [110, 9.708e-8], [120, 2.222e-8], [130, 8.152e-9], [140, 3.831e-9], [150, 2.076e-9], [160, 1.233e-9], [180, 5.194e-10], [200, 2.541e-10], [250, 6.073e-11], [300, 1.916e-11], [400, 2.803e-12]];
const COLM = (() => { const n = USSA.length, col = new Array(n); let c = USSA[n - 1][1] * 60e3; col[n - 1] = c;
  for (let i = n - 2; i >= 0; i--) { const [z1, r1] = USSA[i], [z2, r2] = USSA[i + 1], Hs = ((z2 - z1) * 1e3) / Math.log(r1 / r2); c += Hs * (r1 - r2); col[i] = c; } return col; })();
function auroraHeight(EkeV, frac) { // нэвтрэх замын frac хувийг туулах өндөр (км): frac = 1 — доод хил, ≈ 0.45 — хамгийн тод давхарга
  const R = (4.3e-7 + 5.36e-6 * Math.pow(EkeV, 1.67)) * 10 * (frac || 1); const n = USSA.length; if (R >= COLM[0]) return USSA[0][0]; if (R <= COLM[n - 1]) return USSA[n - 1][0];
  for (let i = 0; i < n - 1; i++) if (R <= COLM[i] && R >= COLM[i + 1]) { const f = Math.log(COLM[i] / R) / Math.log(COLM[i] / COLM[i + 1]); return USSA[i][0] + f * (USSA[i + 1][0] - USSA[i][0]); }
  return 100;
}

// Кеплерийн тэгшитгэл (их хазгай төвд тогтвортой) ба сүүлт одны гелиоцентр эклиптик байрлал (а.н.): el = {q, e, i, node, w (рад), T (JD)}
function keplerHi(M, e) { M = ((M + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; let E = Math.abs(M) < 0.3 && e > 0.8 ? Math.sign(M) * Math.cbrt(6 * Math.abs(M)) : M + e * Math.sin(M);
  for (let i = 0; i < 60; i++) { const f = E - e * Math.sin(E) - M, d = 1 - e * Math.cos(E), dE = f / Math.max(d, 1e-9); E -= Math.max(-0.5, Math.min(0.5, dE)); if (Math.abs(dE) < 1e-13) break; } return E; }
function cometPos(el, jd, out) {
  const a = el.q / (1 - el.e), n = 0.01720209895 / Math.pow(a, 1.5), E = keplerHi(n * (jd - el.T), el.e), xp = a * (Math.cos(E) - el.e), yp = a * Math.sqrt(1 - el.e * el.e) * Math.sin(E);
  const cw = Math.cos(el.w), sw = Math.sin(el.w), cn = Math.cos(el.node), sn = Math.sin(el.node), ci = Math.cos(el.i), si = Math.sin(el.i);
  out[0] = (cw * cn - sw * sn * ci) * xp + (-sw * cn - cw * sn * ci) * yp; out[1] = (cw * sn + sw * cn * ci) * xp + (-sw * sn + cw * cn * ci) * yp; out[2] = sw * si * xp + cw * si * yp; return out;
}
// Гэрэлтэлтийн зай d_L(z), Мпк — хавтгай ΛCDM, H₀ = 67.7 км/с/Мпк, Ωm = 0.31 (Planck 2018)
function lumDist(z) { const H0 = 67.7, Om = 0.31; let s = 0; const N = 200; for (let i = 0; i < N; i++) { const x = ((i + 0.5) / N) * z; s += 1 / Math.sqrt(Om * (1 + x) ** 3 + 1 - Om); } return ((299792.458 / H0) * s * z) / N * (1 + z); }
/*#MATH1*/

/* ======================= нийтлэг туслахууд ======================= */
const row2 = (a, b) => "<tr><td>" + a + "</td><td>" + b + "</td></tr>";
const hm = (h) => { const m = Math.round((((h % 24) + 24) % 24) * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
const VS_BILL = "uniform float uSize; varying vec2 vQ; void main(){ vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * uSize; vQ = position.xy; gl_Position = projectionMatrix * c; }";
const setLine = (ln, pts) => { const p = ln.geometry.attributes.position; for (let i = 0; i < pts.length; i++) p.setXYZ(i, pts[i][0], pts[i][1], pts[i][2]); p.needsUpdate = true; ln.geometry.computeBoundingSphere(); };
const flag = (m) => { m.userData.noBounds = m.userData.noPick = m.userData.noShadow = true; return m; };
const stdMat = (S) => (hex, rough = 0.6, metal = 0.1) => new S.T.MeshStandardMaterial({ color: new S.T.Color(hex), roughness: rough, metalness: metal });
// seed-тэй Пуассоны тоо
function poisson(mean, rnd) { if (mean <= 0) return 0; if (mean > 40) return Math.max(0, Math.round(mean + Math.sqrt(mean) * SP.gauss(rnd))); const Lm = Math.exp(-mean); let k = 0, p = 1; do { k++; p *= rnd(); } while (p > Lm); return k - 1; }
/* Газраас харах шөнийн үзэгдэл (нэгж = 1 км; X — зүүн, Y — дээш, −Z — хойд): шуугиант газрын диск + алсын толгод.
   o = {R, c1, c2, y} → {u (uGlow — тэнгэрийн гэрлээр гэрэлтэх өнгө), mesh} */
function nightGround(S, o = {}) {
  const T = S.T, RR = o.R || 1500, haze = new T.Color(o.haze || "#121a26"), u = { uC1: { value: new T.Color(o.c1 || "#10151c") }, uC2: { value: new T.Color(o.c2 || "#1b232d") }, uGlow: { value: new T.Color(0, 0, 0) }, uR: { value: RR }, uHaze: { value: haze } };
  // газар: одны гэрэлд бүдэг харагдах тал — өвсний бут, чулуу (ойрын 100 м), машины хос мөр, алсдаа манан
  const m = new T.ShaderMaterial({ uniforms: u, defines: { OCT: S.lo ? 3 : 4 },
    vertexShader: "varying vec3 vW; varying vec3 vP; void main(){ vW = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uGlow; uniform vec3 uHaze; uniform float uR; varying vec3 vW; varying vec3 vP;\n" + SP.GLSL.NOISE +
      "void main(){ vec2 p = vW.xy; float d = length(vP); float n = fbm(vec3(p * 0.9, 1.0)); float n2 = fbm(vec3(p * 14.0, 5.0)); float n3 = vnoise(vec3(p * 160.0, 9.0)); float nk = 1.0 - smoothstep(0.02, 0.6, d);\n" +
      "  vec3 c = mix(uC1, uC2, smoothstep(0.3, 0.7, n)) * (0.75 + 0.5 * n2) * (0.85 + 0.3 * n3 * nk);\n" +
      "  float tuft = smoothstep(0.5, 0.85, vnoise(vec3(p * 900.0, 3.0))) * (1.0 - smoothstep(0.008, 0.11, d)); float bare = smoothstep(0.6, 0.9, vnoise(vec3(p * 420.0, 7.0))) * nk; c *= 1.0 + 1.1 * tuft - 0.4 * bare;\n" +
      "  float tq = p.x * 0.82 + p.y * 0.57 + 0.004 * sin(p.x * 55.0 - p.y * 80.0) + 0.011; float rut = 1.0 - smoothstep(0.00025, 0.0007, abs(abs(tq) - 0.0009)); c = mix(c, (uC1 + uC2) * 1.4, rut * 0.6 * (1.0 - smoothstep(0.1, 1.0, d)));\n" +
      "  c *= 1.7; c += uGlow * (0.35 + 0.65 * n2); float fog = smoothstep(1.0, 160.0, d); gl_FragColor = vec4(mix(c, uGlow * 0.25 + uHaze, fog), 1.0);" + SP.GLSL.END + "}" });
  const gd = new T.Mesh(new T.CircleGeometry(RR, 72), m); gd.rotation.x = -PI / 2; gd.position.y = o.y ?? 0; gd.renderOrder = -400; S.root.add(gd);
  // хаяаны дүрс: гурван давхар уулс (хол байх тусмаа манантаж цайвар) + ойрын модны шугам (шинэсэн төгөл)
  const hc = new T.Color(o.hillC || "#05070a"), Rh = o.hillR || 60, hk = o.hill ?? 1, sd = o.seed || 77;
  const ridge = (Rr, amp, base, seed, col, order, N, fq, extra) => { const nz = S.noise3(seed), pos = new Float32Array((N + 1) * 6), idx = [];
    for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, ca = Math.cos(a), sa = Math.sin(a), h = base + amp * nz(ca * fq + 5, sa * fq, 0.3, 4) ** 2 * 2.2 + (extra ? extra(i % N, ca, sa) : 0), x = ca * Rr, z = sa * Rr; pos.set([x, -0.0009 * Rr, z, x, h, z], i * 6); if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const hg = new T.BufferGeometry(); hg.setAttribute("position", new T.BufferAttribute(pos, 3)); hg.setIndex(idx); const ms = new T.Mesh(hg, new T.MeshBasicMaterial({ color: col, side: T.DoubleSide })); ms.renderOrder = order; S.root.add(ms); return ms; };
  ridge(Rh * 1.7, 5.2 * hk, 1.0 * hk, sd + 11, hc.clone().lerp(haze, 0.75), -394, 240, 2.7);
  const hills = ridge(Rh, 2.6 * hk, 0.6 * hk, sd, hc.clone().lerp(haze, 0.35), -392, 240, 2.2);
  ridge(Rh * 0.2, 0.42 * hk, 0.03, sd + 23, hc.clone().lerp(haze, 0.1), -391, 480, 3.3);
  { const fz = S.noise3(sd + 41), hs = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
    ridge(0.55, 0, -0.004, sd + 5, new T.Color("#030405"), -390, 1440, 1, (i, ca, sa) => { const f = fz(ca * 2.6 + 3, sa * 2.6, 0.7, 3), cell = Math.floor(i / 4), ph = (i % 4) / 4; return f > 0.5 ? 0.0045 + (0.008 + 0.011 * hs(cell)) * (1 - Math.abs(2 * ph - 1)) * Math.min(1, (f - 0.5) * 12) : 0; }); }
  // хаяаны гэрэлтэлт: агаарын өөрийн гэрэл (airglow) + алсын суурингийн бүдэг туяа (o.town = [азимут рад, өргөн рад, хүч])
  if (o.glow !== false) { const gc = new T.Color(o.glow || "#27406a"), cg = new T.CylinderGeometry(800, 800, 150, 96, 8, true), p = cg.attributes.position, cs = [], tw = o.town;
    for (let i = 0; i < p.count; i++) { const yy = (p.getY(i) + 75) / 150, k = Math.pow(1 - yy, 2.4); let r = gc.r * k, g = gc.g * k, b = gc.b * k;
      if (tw) { let da = Math.abs(Math.atan2(p.getZ(i), p.getX(i)) - tw[0]); if (da > PI) da = TAU - da; const tk = Math.exp(-(da * da) / (2 * tw[1] * tw[1])) * Math.pow(1 - yy, 3.4) * tw[2]; r += tk; g += 0.6 * tk; b += 0.3 * tk; } cs.push(r, g, b); }
    cg.setAttribute("color", new T.Float32BufferAttribute(cs, 3)); const gm = new T.Mesh(cg, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); gm.position.y = 73; gm.renderOrder = -890; gm.frustumCulled = false; S.root.add(gm); }
  return { u, mesh: gd, hills };
}
// Ажиглалтын талбайн ойрын бараан дүрсүүд (нэгж км): шинэсэн төгөл, цахилгааны шон, фургон машин, штативтай дуран, ажиглагч
function nightProps(S) {
  const T = S.T, g = new T.Group(), K = 0.001, rnd = SP.rng(4711), dk = new T.MeshBasicMaterial({ color: new T.Color("#06080b") }), dk2 = new T.MeshBasicMaterial({ color: new T.Color("#10141a") }), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3();
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, par = g) => { const ms = new T.Mesh(geo, mat); ms.position.set(x * K, y * K, z * K); ms.rotation.set(rx, ry, rz); ms.scale.setScalar(K); par.add(ms); return ms; };
  // мод: хоёр давхар конус (инстанс)
  const NT = S.lo ? 36 : 64, cone = new T.ConeGeometry(1, 1, 7); cone.translate(0, 0.5, 0); const trees = new T.InstancedMesh(cone, dk, NT * 2), CL = [[-0.9, 95], [0.35, 140], [1.5, 80], [2.6, 170], [-2.3, 120]];
  for (let i = 0; i < NT; i++) { const c = CL[i % CL.length], a = c[0] + (rnd() - 0.5) * 0.55, d = c[1] * (0.75 + rnd() * 0.7), x = Math.sin(a) * d, z = -Math.cos(a) * d, hh = 8 + rnd() * 10, w = hh * 0.17;
    trees.setMatrixAt(i * 2, m4.compose(v.set(x * K, hh * 0.1 * K, z * K), q.identity(), sc.set(w * 1.3 * K, hh * 0.7 * K, w * 1.3 * K))); trees.setMatrixAt(i * 2 + 1, m4.compose(v.set(x * K, hh * 0.42 * K, z * K), q, sc.set(w * 0.85 * K, hh * 0.58 * K, w * 0.85 * K))); }
  trees.instanceMatrix.needsUpdate = true; trees.frustumCulled = false; g.add(trees);
  // цахилгааны шугам
  const NP = 8, pole = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), dk, NP * 2), wp = [];
  for (let i = 0; i < NP; i++) { const x = -190 + i * 55, z = -75 - i * 9, hh = 9; pole.setMatrixAt(i * 2, m4.compose(v.set(x * K, hh * 0.5 * K, z * K), q.identity(), sc.set(0.22 * K, hh * K, 0.22 * K))); pole.setMatrixAt(i * 2 + 1, m4.compose(v.set(x * K, (hh - 0.7) * K, z * K), q.setFromEuler(e.set(0, 0.16, 0)), sc.set(0.14 * K, 0.14 * K, 2.4 * K)));
    if (i) for (const dz of [-1.1, 1.1]) for (let j = 0; j < 6; j++) { const f1 = j / 6, f2 = (j + 1) / 6, sag = (f) => 1.1 * 4 * f * (1 - f), x0 = x - 55, z0 = z + 9; wp.push((x0 + 55 * f1) * K, (hh - 0.6 - sag(f1)) * K, (z0 - 9 * f1 + dz) * K, (x0 + 55 * f2) * K, (hh - 0.6 - sag(f2)) * K, (z0 - 9 * f2 + dz) * K); } }
  pole.instanceMatrix.needsUpdate = true; pole.frustumCulled = false; g.add(pole);
  { const wg = new T.BufferGeometry(); wg.setAttribute("position", new T.Float32BufferAttribute(wp, 3)); const wl = new T.LineSegments(wg, new T.LineBasicMaterial({ color: new T.Color("#0a0d11") })); wl.frustumCulled = false; g.add(wl); }
  // фургон (УАЗ маягийн)
  { const car = new T.Group(); car.position.set(-9.5 * K, 0, -15 * K); car.rotation.y = 0.5; g.add(car); add(new T.BoxGeometry(4.3, 1.5, 1.9), dk2, 0, 1.25, 0, 0, 0, 0, car); add(new T.BoxGeometry(3.9, 0.5, 1.8), dk, 0, 2.15, 0, 0, 0, 0, car); add(new T.BoxGeometry(0.06, 0.55, 1.5), new T.MeshBasicMaterial({ color: new T.Color("#1d2633") }), 2.16, 1.75, 0, 0, 0, 0, car);
    for (const [x, z] of [[-1.35, 0.95], [1.35, 0.95], [-1.35, -0.95], [1.35, -0.95]]) add(new T.CylinderGeometry(0.42, 0.42, 0.25, 12), dk, x, 0.42, z, PI / 2, 0, 0, car); }
  // дуран + ажиглагч
  { const t0 = [-3.4, -6.6]; for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; add(new T.CylinderGeometry(0.025, 0.025, 1.35, 5), dk, t0[0] + Math.cos(a) * 0.3, 0.62, t0[1] + Math.sin(a) * 0.3, Math.sin(a) * 0.42, 0, -Math.cos(a) * 0.42); }
    add(new T.BoxGeometry(0.16, 0.3, 0.16), dk2, t0[0], 1.35, t0[1]); add(new T.CylinderGeometry(0.11, 0.11, 0.95, 12), dk2, t0[0], 1.62, t0[1] - 0.12, -0.75, 0, 0); add(new T.CylinderGeometry(0.03, 0.03, 0.22, 6), dk, t0[0] + 0.14, 1.52, t0[1] + 0.2, -0.75, 0, 0);
    const px = t0[0] + 0.75, pz = t0[1] + 0.5; for (const s of [-1, 1]) add(new T.CylinderGeometry(0.07, 0.06, 0.86, 6), dk, px + s * 0.1, 0.43, pz); add(new T.CylinderGeometry(0.17, 0.15, 0.62, 8), dk, px, 1.17, pz); add(new T.SphereGeometry(0.115, 10, 8), dk, px, 1.63, pz - 0.03); for (const s of [-1, 1]) add(new T.CylinderGeometry(0.045, 0.04, 0.6, 5), dk, px + s * 0.22, 1.16, pz, 0, 0, s * 0.12); }
  S.root.add(g); return g;
}
// Тэнгэрийг ажиглагчийн өргөрөг φ, орон нутгийн одны цаг LST-д тааруулан эргүүлнэ; dir(ra, dec, out) → үзэгдлийн чиглэл (нэгж вектор)
function skyFrame(S) {
  const T = S.T, m = new T.Matrix4(), q = new T.Quaternion(), a = [[0, 0], [PI / 2, 0], [0, PI / 2]].map(([ra, de]) => new T.Vector3(...SP.eq2three(ra, de))), b = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  let la = 0, st = 0;
  const hor = (ra, dec, out) => { const H = st - ra, cd = Math.cos(dec), sd = Math.sin(dec), cl = Math.cos(la), sl = Math.sin(la); return out.set(-cd * Math.sin(H), sl * sd + cl * cd * Math.cos(H), -(cl * sd - sl * cd * Math.cos(H))); };
  return { dir: hor, set(lat, lst) { la = lat; st = lst; hor(0, 0, b[0]); hor(PI / 2, 0, b[1]); hor(0, PI / 2, b[2]);
    const e = m.elements; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) e[c * 4 + r] = b[0].getComponent(r) * a[0].getComponent(c) + b[1].getComponent(r) * a[1].getComponent(c) + b[2].getComponent(r) * a[2].getComponent(c);
    e[3] = e[7] = e[11] = e[12] = e[13] = e[14] = 0; e[15] = 1; S.sky.group.quaternion.copy(q.setFromRotationMatrix(m)); S.V.wake(); } };
}
// Монгол гэр (нэгж км; харанхуйд бүдэг, хаалганаас дулаан гэрэл)
function ger(S, x, z, rot = 0) {
  const T = S.T, g = new T.Group(), felt = new T.MeshBasicMaterial({ color: new T.Color("#3a3f47") }), dark = new T.MeshBasicMaterial({ color: new T.Color("#23262b") });
  const wall = new T.Mesh(new T.CylinderGeometry(0.003, 0.003, 0.0016, 24), felt); wall.position.y = 0.0008; g.add(wall);
  const roof = new T.Mesh(new T.ConeGeometry(0.0031, 0.0011, 24), dark); roof.position.y = 0.00215; g.add(roof);
  const door = new T.Mesh(new T.PlaneGeometry(0.0009, 0.0013), new T.MeshBasicMaterial({ color: new T.Color("#ffb05a") })); door.position.set(0, 0.00068, 0.00302); g.add(door);
  g.position.set(x, 0, z); g.rotation.y = rot; S.root.add(g); S.glow([x + Math.sin(rot) * 0.0034, 0.0008, z + Math.cos(rot) * 0.0034], { size: 0.004, color: "#ff9a3c", k: 0.5, fall: 2.2 }); return g;
}

/* ======================= m01 — Нар хиртэлт: яагаад сар бүр болдоггүй вэ =======================
   Сар, Нарны байрлалыг Meeus-ийн цуваагаар огноо бүрд тооцно (дээрх moonEcl / sunEcl). γ — Сарны сүүдрийн тэнхлэг Дэлхийн төвөөс зөрөх хамгийн бага зай
   (Дэлхийн экваторын радиусаар). |γ| < 0.997 — төв (бүтэн/цагираг) хиртэлт, |γ| < 1 + хагас сүүдрийн радиус ≈ 1.55 — хэсэгчилсэн. NASA-гийн каталог (Espenak)-тай
   2023–2029 оны 9 хиртэлтээр тулгахад γ-ийн зөрүү ≤ 0.003. Лавлах жагсаалт (NASA Five Millennium Catalog of Solar Eclipses). */
const NASA_SE = [["2026.02.17", "цагираг", -0.974], ["2026.08.12", "бүтэн", 0.898], ["2027.02.06", "цагираг", -0.295], ["2027.08.02", "бүтэн", 0.142], ["2028.01.26", "цагираг", 0.390], ["2028.07.22", "бүтэн", -0.606], ["2029.01.14", "хэсэгчилсэн", 1.055]];
const SE_NAME = { none: "болохгүй", partial: "хэсэгчилсэн", total: "бүтэн", annular: "цагираг хэлбэрийн" };
MODES.m01 = { title: "Нар хиртэлт", scene: { unit: 1e6, clock: { jd: SP.jdOf(2026, 8, 12, 16.9), rate: 1 / 96, show: true }, sky: { mw: 0.5 }, ambient: 0.02 }, make(S, X) {
  const T = S.T, JD0 = SP.jdOf(2026, 8, 12, 16.9), NM0 = newMoonNear(JD0), SYN = 29.530589, SID = 27.321662;
  const earth = S.planet("earth", { r: 6.371 }), moon = S.planet("moon", { r: 1.7374, parent: earth }), sun = S.star({ k: "sun", n: "Нар", r: 695.7, pos: [-149600, 0, 0], temp: 5772 });
  earth.occ = [moon]; moon.occ = [earth];
  const mo = {}, so = {}, ax = {}, tv = new T.Vector3(), sd = new T.Vector3(), ad = new T.Vector3(), pp = new T.Vector3(), nA = new T.Vector3(), nD = new T.Vector3(), Yv = new T.Vector3(0, 1, 0);
  const kLat = () => (X.p.flat ? 0 : 1);
  const moonAt = (jd, out) => { moonEcl(jd, mo); const b = mo.lat * kLat(), r = mo.r / 1000, cb = Math.cos(b); return out.set(r * cb * Math.cos(mo.lon), r * Math.sin(b), -r * cb * Math.sin(mo.lon)); };
  const orb = S.orbit({ n: S.lo ? 90 : 150, color: "#9fb3c8", opacity: 0.6, trail: 0.75, anchor: () => (S.clock.jd - JD0) / SID, at: (u) => moonAt(JD0 + u * SID, tv) });
  S.circle(384.4, { color: "#f5b324", opacity: 0.28, n: 180 });                                   // эклиптикийн хавтгай (Сарны дундаж зайд)
  const nodeLn = S.line([[0, 0, 0], [1, 0, 0]], { color: "#4ade80", opacity: 0.55 }), axis = S.line([[0, 0, 0], [1, 0, 0]], { color: "#ef4444", opacity: 0.9 });
  const axB = S.beam([0, 0, 0], [1, 0, 0], { color: "#ff4a4a", r: 0.07, k: 1.1, opacity: 0.8 });
  const lim = S.circle(1, { color: "#fbbf24", opacity: 0.7, n: 120 }), limU = S.circle(6.371 * 0.997, { color: "#ef4444", opacity: 0.45, n: 120 });
  S.mark(() => nA, "Өгсөх зангилаа ☊", { color: "#86efac" }); S.mark(() => nD, "Уруудах зангилаа ☋", { color: "#86efac" });
  const mAx = S.mark(() => pp, "Сүүдрийн тэнхлэг", { color: "#fca5a5" });
  let side = false, done = new Map(), cur = null, lastKey = 0, nowG = 9, nowEl = 9, nowLat = 0, hit = false;
  function place(jd) {
    moonAt(jd, moon.pos); sunEcl(jd, so); const sr = so.r / 1000; sun.pos.set(sr * Math.cos(so.lon), 0, -sr * Math.sin(so.lon)); sd.copy(sun.pos).normalize();
    earth.spin(SP.gmst(jd)); moon.spin(Math.atan2(moon.pos.z, -moon.pos.x));
    ad.copy(moon.pos).sub(sun.pos).normalize(); const t = -moon.pos.dot(ad); pp.copy(moon.pos).addScaledVector(ad, t);                    // тэнхлэг үндсэн хавтгайг огтлох цэг
    axisMiss(jd, kLat(), ax); nowG = ax.g; nowEl = ax.el; nowLat = ax.lat; const near = Math.abs(ax.el) < 0.3;
    hit = near && Math.abs(ax.g) < 1 + (RMK + (ax.D * (RSK + RMK)) / ax.dms) / REK;
    { const dd = pp.length(), stop = dd < 6.371 ? t - Math.sqrt(6.371 * 6.371 - dd * dd) : Math.max(t, 0) + 60; tv.copy(moon.pos).addScaledVector(ad, stop); } setLine(axis, [[moon.pos.x, moon.pos.y, moon.pos.z], [tv.x, tv.y, tv.z]]); axis.visible = near; axB.obj.visible = near; if (near) axB.set(moon.pos, tv); mAx.show(near && pp.length() > 7.5);
    const pen = 6.371 + 1.7374 + (384.4 * (695.7 + 1.7374)) / sr; lim.scale.setScalar(pen); lim.quaternion.setFromUnitVectors(Yv, ad); limU.quaternion.copy(lim.quaternion);
    moonEcl(jd, mo); const nd = mo.node; nA.set(Math.cos(nd), 0, -Math.sin(nd)).multiplyScalar(420); nD.copy(nA).negate(); setLine(nodeLn, [[nA.x, 0, nA.z], [nD.x, 0, nD.z]]); nodeLn.visible = !X.p.flat;
  }
  function view(sec) {
    place(S.clock.jd); const s = sd, px = -s.z, pz = s.x;                                                                                   // px, pz — эклиптикийн хавтгайд Нарны чиглэлд перпендикуляр
    if (side) S.frame({ center: [s.x * 190, 0, s.z * 190], w: 470, h: 150, dir: [px + s.x * 0.12, 0.1, pz + s.z * 0.12] }, sec);
    else S.frame({ center: [0, 0, 0], w: 58, h: 43, dir: [s.x + px * 0.42, 0.36, s.z + pz * 0.42] }, sec);
  }
  function card() { S.card("<h5>NASA-гийн каталог: Нар хиртэлт 2026–2029</h5><table>" + NASA_SE.map((q) => row2(q[0] + " · " + q[1], "γ = " + (q[2] > 0 ? "+" : "−") + Math.abs(q[2]).toFixed(3))).join("") + "</table><small>Өөрийн хэмжилтээ энэ жагсаалттай тулга. Улаан шугам — Сарны сүүдрийн тэнхлэг; шар цагираг дотуур өнгөрвөл хиртэлт болно.</small>"); }
  function jump(dir) { const nm = newMoonNear(newMoonNear(S.clock.jd) + dir * SYN); S.clock.jd = nm - 1.2 / 24; view(0.8); X.step(2); }
  S.clock.text = () => fmt.dateTime(S.clock.jd) + " UT";
  return {
    goal: "Шинэ сар 29.5 хоног тутам болдог ч <b>Нар хиртэлт жилд 2–5 удаа л</b> тохиодог. Яагаад? Шинэ сар бүрд Сарны сүүдрийн тэнхлэг Дэлхийн төвөөс хэр зөрж өнгөрөхийг (γ) хэмжиж, <b>хиртэлтийн улирал</b> 173 хоног тутам давтагддагийг графикаас олно. Огноо, байрлал бүгд бодит.",
    kit: ["Дэлхий–Сар–Нарны бодит масштабын загвар (1 нэгж = 1000 км)", "Сар, Нарны байрлалын тооцоо (Meeus-ийн цуваа, ±0.003°)", "Сүүдрийн тэнхлэгийн шугам, хагас сүүдрийн хязгаарын цагираг", "γ ба эклиптикийн өргөрөг хэмжигч, NASA-гийн лавлах жагсаалт"],
    theory: "Сарны тойрог зам эклиптикт <b>i = 5.145°</b> хазгай. Шинэ сар болох үед Сар эклиптикээс β өргөрөгт байвал сүүдрийн тэнхлэг Дэлхийн төвөөс <b>γ ≈ d·sin β / R⊕</b> зайд өнгөрнө (d ≈ 384 400 км): β = 1° бол γ ≈ 1.05.<br>Хиртэлт болох нөхцөл: <b>|γ| &lt; 1.55</b> (хагас сүүдэр Дэлхийд хүрнэ), <b>|γ| &lt; 0.997</b> бол төв хиртэлт — Сар ойр үед бүтэн, хол үед цагираг хэлбэрийн. Иймд шинэ сар зангилаанаас ±17° дотор тохиох ёстой.<br>Нар зангилааны шугам дээр <b>173.3 хоног</b> тутам ирнэ (зангилаа 18.6 жилд нэг эргэдэг тул хагас жилээс богино) — энэ бол хиртэлтийн улирал; улирал бүр 31–37 хоног үргэлжилж, 1–2 шинэ сар багтана.<br>Хэрэв i = 0° байсан бол шинэ сар бүрд Нар, тэргэл сар бүрд Сар хиртэх байв.",
    safety: "Загвар Дэлхийн төвөөс хардаг (геоцентр): тодорхой хотод харагдах эсэх нь сүүдрийн мөрөөс хамаарна. γ-ийн алдаа ≈ ±0.003. Дэлхийн гадаргад харагдах сүүдрийн толбыг kit-ийн хагас сүүдэртэй гэрэлтүүлгээр зурсан. Жинхэнэ хиртэлтийг хамгаалалтын шилгүйгээр хэзээ ч бүү хар.",
    steps: ["2026.08.12-ны бүтэн хиртэлт: Сарны сүүдэр Дэлхийн хойд хэсгээр гулсахыг ажигла.", "«Хэмжих» дарж энэ шинэ сарын β, γ-г бүртгэ.", "«Дараагийн шинэ сар» дарж улаан тэнхлэг шар цагиргийн дотуур уу, гадуур уу өнгөрөхийг харж, тус бүрд хэмж (12–13 шинэ сар).", "«Хажуугаас харах»-аар Сар эклиптикийн дээр, доор байгааг ажигла.", "Графикаас γ хэдэн шинэ сар тутам тэгийг огтолж байгааг тоолж, хиртэлтийн улирлын үеийг ол; NASA-гийн жагсаалттай тулга.", "«Сарны замыг эклиптикт хэвтүүлэх»-ийг асааж, i = 0° үед юу болохыг шалга."],
    params: [
      { k: "speed", n: "Цагийн хурд", opts: [[1 / 96, "15 мин/с"], [1 / 24, "1 цаг/с"], [0.5, "12 цаг/с"], [3, "3 хоног/с"], [0, "Зогсоох"]], v: 1 / 96 },
      { k: "flat", n: "Сарны замыг эклиптикт хэвтүүлэх (i = 0°)", bool: true, v: false },
      { k: "orbit", n: "Сарны зам, зангилааны шугам", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Хэмжих", pri: true, icon: "plus" }, { k: "next", n: "Дараагийн шинэ сар", icon: "play" }, { k: "view", n: "Хажуугаас / Нарны талаас харах", icon: "eye" }],
    chart: { x: "Шинэ сарын дугаар (2026.08.12 = 0)", y: "γ, Дэлхийн радиусаар", type: "scatter", series: [{ n: "Хиртэлтгүй", c: "#64748b" }, { n: "Нар хиртэлт", c: "#e11d48" }], lines: [{ y: 1.55, n: "хязгаар +1.55", c: "#f59e0b" }, { y: -1.55, n: "−1.55", c: "#f59e0b" }] },
    cols: ["Шинэ сар (UT)", "Сарын өргөрөг β, °", "Зангилаанаас, °", "γ", "Нар хиртэлт"],
    reset() { done = new Map(); side = false; S.clock.jd = JD0; S.clock.rate = +X.p.speed; view(0); card(); orb.show(X.p.orbit !== false); orb.update(true); },
    onParam(k, v) { if (k === "speed") S.clock.rate = +v; else if (k === "flat") { orb.update(true); place(S.clock.jd); X.step(5); } else if (k === "orbit") { orb.show(!!v); nodeLn.visible = !!v && !X.p.flat; } },
    onAction(k) {
      if (k === "view") { side = !side; view(0.9); X.step(3); return; }
      if (k === "next") { jump(1); return; }
      const nm = newMoonNear(S.clock.jd); if (Math.abs(S.clock.jd - nm) > 1.5) { X.note("Одоо шинэ сар биш (Нар–Сарын өнцөг " + Math.abs(nowEl * R2D).toFixed(0) + "°). «Дараагийн шинэ сар» дарна уу."); return; }
      const key = Math.round((nm - NM0) / SYN) + (X.p.flat ? 1000 : 0); if (done.has(key)) { X.note("Энэ шинэ сарыг аль хэдийн хэмжсэн."); return; }
      const e = eclipseAt(nm, kLat()); moonEcl(e.jd, mo); let fn = (((mo.F * R2D) % 180) + 180) % 180; if (fn > 90) fn -= 180;
      done.set(key, e.type); X.row([fmt.dateTime(e.jd), +(e.lat * R2D).toFixed(3), X.p.flat ? "—" : +fn.toFixed(1), +e.g.toFixed(3), SE_NAME[e.type]]); X.plot(e.type === "none" ? 0 : 1, key % 1000, +e.g.toFixed(3)); X.step(1);
      const real = [...done.entries()].filter((q) => q[0] < 1000), ne = real.filter((q) => q[1] !== "none").length;
      if (real.length >= 7) { X.step(4); X.result("<b>" + real.length + " шинэ сараас " + ne + "-д нь л Нар хиртэв.</b> γ нь ±5.4-ийн хооронд хэлбэлзэж, зангилааны ойролцоо шинэ сараас шинэ сарт ≈ 2.9-өөр шилжинэ; тэгийг 6 (заримдаа 5) шинэ сар тутам огтолно — энэ нь <b>173 хоногийн хиртэлтийн улирал</b>. Зөвхөн |γ| &lt; 1.55 буюу шинэ сар зангилаанаас ±17°-ын дотор тохиосон үед сүүдэр Дэлхийд хүрнэ. Сарны зам 5.1° хазгай биш байсан бол сар бүр хиртэлт болох байлаа."); }
      else if (X.p.flat && [...done.keys()].filter((q) => q >= 1000).length >= 2) X.result("i = 0° үед γ ≈ 0: <b>шинэ сар бүрд төв хиртэлт</b> болно. Бодит Сарны замын 5.1°-ын хазайлт л хиртэлтийг ховор үзэгдэл болгодог.");
    },
    tick() { const jd = S.clock.jd; if (jd !== lastKey) { lastKey = jd; place(jd); if (jd > JD0 + 0.04) X.step(0); } },
    read() { const near = Math.abs(nowEl) < 0.3; return [["Огноо (UT)", fmt.dateTime(S.clock.jd)], ["Нар–Сарын өнцөг", (nowEl * R2D).toFixed(1), "°"], ["Сарын өргөрөг β", (nowLat * R2D).toFixed(2), "°"], ["Тэнхлэгийн зөрүү", near ? Math.abs(nowG).toFixed(2) : "—", "R⊕"], ["Сүүдэр", !near ? "шинэ сар биш" : hit ? "Дэлхийд тусаж байна" : "зөрж өнгөрч байна"], ["Хэмжсэн", done.size]]; },
    snap: () => ({ done: [...done.entries()], side }),
    load(s) { if (Array.isArray(s.done)) done = new Map(s.done.filter((q) => Array.isArray(q) && Number.isFinite(q[0]) && SE_NAME[q[1]])); side = !!s.side; },
  };
} };

/* ======================= m02 — Сар хиртэлт: яагаад улаан бэ =======================
   Умбрын гэрэлтүүлгийн загвар — дээрх umbraI (ойролцоо). Сарны сүүдэртэй харьцангуй хурд ≈ 30.5′/цаг; умбрын радиус 41′, пенумбрынх 73′ (Сарны дундаж зайд).
   Данжоны шатлал L (0 — бараг харагдахгүй … 4 — тод зэс улбар) — A. Danjon (1921); L-ийг Сарны нийт хэмжээтэй холбосон нь ойролцоо. */
const DANJON = [[-3.5, 4], [-2.5, 3], [-1, 2], [1, 1], [3, 0]];
MODES.m02 = { title: "Сар хиртэлт", scene: { unit: 1e6, clock: { show: true, rate: 0 }, sky: { mw: 0.45 }, ambient: 0.004 }, make(S, X) {
  const T = S.T, DM = 384.4, K = (DM * D2R) / 60, VREL = 30.5, RMA = 15.5, AU6 = 149600, RU = 6.371 - (DM * (695.7 - 6.371)) / AU6, RP = 6.371 + (DM * (695.7 + 6.371)) / AU6;
  const earth = S.planet("earth", { r: 6.371 }), moon = S.planet("moon", { r: 1.7374, parent: earth, pos: [DM, 0, 0] }); S.star({ k: "sun", n: "Нар", r: 695.7, pos: [-AU6, 0, 0], temp: 5772 });
  moon.occ = [earth];
  // умбрын өнгөний профайл: 128 цэг (0…100′), суваг бүрд lg I-г 8 битээр (−8…0)
  const NP = 128, prof = new Uint8Array(NP * 4), ptx = new T.DataTexture(prof, NP, 1, T.RGBAFormat); ptx.minFilter = ptx.magFilter = T.LinearFilter; ptx.wrapS = ptx.wrapT = T.ClampToEdgeWrapping;
  const tmp = [0, 0, 0, 0, 0], opt = () => ({ oz: X.p.oz !== false, aer: +X.p.aer || 0 });
  function buildProf() { const o = opt(); for (let i = 0; i < NP; i++) { umbraI((i / (NP - 1)) * 100, o, tmp); for (let c = 0; c < 3; c++) { const v = tmp[4] > 0 ? 1e-8 : Math.max(tmp[c], 1e-8); prof[i * 4 + c] = Math.round(clamp((lg(v) + 8) / 8, 0, 1) * 255); } prof[i * 4 + 3] = 255; } ptx.needsUpdate = true; }
  const ou = { uMap: { value: S.tex("moon") }, uProf: { value: ptx }, uE: { value: new T.Vector3() }, uD: { value: new T.Vector3(1, 0, 0) }, uK: { value: K }, uExp: { value: 2000 } };
  const ov = new T.Mesh(moon.mesh.geometry, new T.ShaderMaterial({ uniforms: ou, transparent: true, blending: T.AdditiveBlending, depthWrite: false,
    vertexShader: "varying vec3 vP; varying vec2 vUv; varying vec3 vN; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform sampler2D uMap; uniform sampler2D uProf; uniform vec3 uE; uniform vec3 uD; uniform float uK; uniform float uExp; varying vec3 vP; varying vec2 vUv; varying vec3 vN;\nvoid main(){ vec3 w = vP - uE; float sg = length(w - dot(w, uD) * uD) / uK; vec3 e = texture2D(uProf, vec2(clamp(sg / 100.0, 0.004, 0.996), 0.5)).rgb; vec3 I = pow(vec3(10.0), e * 8.0 - 8.0) * step(0.004, e);\n float lam = 0.8 + 0.2 * max(dot(normalize(vN), -uD), 0.0); vec3 tx = texture2D(uMap, vUv).rgb; vec3 Lc = I * uExp * 2.2; float mx = max(Lc.r, max(Lc.g, Lc.b)); Lc *= 1.15 / (1.0 + mx); gl_FragColor = vec4(tx * 1.7 * Lc * lam, 1.0);" + SP.GLSL.END + "}" }));
  ov.scale.setScalar(1.003); moon.mesh.add(ov);
  // Дэлхийг тойрсон «бүх нар жаргалтын цагираг» (шөнийн талаас, сүүдрийн тэнхлэгийн ойролцоогоос харагдана)
  const ru = { uSize: { value: 6.371 * 1.1 }, uCol: { value: new T.Color(1, 0.3, 0.1) }, uK: { value: 0 }, uSide: { value: new T.Vector2(0, 0) } };
  const ring = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: ru, defines: { OCT: 3 }, transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, vertexShader: VS_BILL,
    fragmentShader: "uniform vec3 uCol; uniform float uK; uniform vec2 uSide; varying vec2 vQ;\n" + SP.GLSL.NOISE + "void main(){ float r = length(vQ) * 1.1; float g = exp(-pow((r - 1.004) / 0.008, 2.0)) + 0.25 * exp(-pow((r - 1.012) / 0.03, 2.0)) * step(1.0, r); vec2 d = vQ / max(length(vQ), 1e-4);\n float cl = 0.35 + 0.65 * smoothstep(0.3, 0.62, fbm(vec3(d * 3.4, 2.0))); float sd = 0.55 + 0.45 * clamp(dot(d, uSide) * 3.0 + 0.5, 0.0, 1.6); gl_FragColor = vec4(uCol * g * cl * sd * uK, 1.0);" + SP.GLSL.END + "}" }));
  ring.frustumCulled = false; earth.g.add(ring);
  const cv = new T.Vector3();
  S.onRender((c) => { ov.renderOrder = (moon.mesh.renderOrder || 0) + 1; ring.renderOrder = (earth.mesh.renderOrder || 0) + 2; ou.uE.value.copy(earth.pos).add(S.root.position).applyMatrix4(c.matrixWorldInverse); ou.uD.value.set(1, 0, 0).transformDirection(c.matrixWorldInverse);
    cv.copy(c.position).sub(S.root.position).sub(earth.pos); const dl = cv.length() || 1; ru.uK.value = 0.95 * sm(0.93, 0.995, cv.x / dl) * ringK; ru.uSide.value.set(cv.z, -cv.y).multiplyScalar(Math.min(1, Math.hypot(cv.y, cv.z) / (dl * 0.06)) / Math.max(Math.hypot(cv.y, cv.z), 1e-6)); });
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  S.circle(RU, { normal: [1, 0, 0], center: [DM, 0, 0], color: "#ef4444", opacity: 0.75, n: 160 }); S.circle(RP, { normal: [1, 0, 0], center: [DM, 0, 0], color: "#fbbf24", opacity: 0.55, n: 160 });
  const track = S.line([[DM, 0, -12], [DM, 0, 12]], { color: "#9fb3c8", opacity: 0.45 });
  S.mark(new T.Vector3(DM, RU * 1.05, 0), "Бүтэн сүүдэр (умбра) · 41′", { color: "#fca5a5" }); S.mark(new T.Vector3(DM, -RP * 1.04, 0), "Хагас сүүдэр (пенумбра) · 73′", { color: "#fde68a" });
  S.target({ k: "umbra", n: "Дэлхийн сүүдэр (Сарны зайд)", pos: [DM, 0, 0], r: RU });
  const DISC = [[0, 0]]; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; DISC.push([0.5 * Math.cos(a), 0.5 * Math.sin(a)], [0.87 * Math.cos(a + 0.5), 0.87 * Math.sin(a + 0.5)]); }
  let th = -1.6, fromMoon = false, lastPlot = -99, n = 0, ringK = 1; const cur = { sig: 0, I: [1, 1, 1], h: 0, dm: [0, 0, 0], L: null };
  const dmag = (I) => -2.5 * lg(Math.max(I, 1e-12));
  function photo() { const o = opt(), b = +X.p.b, u = VREL * th; let r = 0, g = 0, bl = 0; for (const q of DISC) { umbraI(Math.hypot(u + q[0] * RMA, b + q[1] * RMA), o, tmp); r += tmp[0]; g += tmp[1]; bl += tmp[2]; }
    cur.I[0] = r / DISC.length; cur.I[1] = g / DISC.length; cur.I[2] = bl / DISC.length; cur.sig = Math.hypot(u, b); umbraI(cur.sig, o, tmp); cur.h = tmp[3]; for (let c = 0; c < 3; c++) cur.dm[c] = dmag(cur.I[c]);
    const tot = cur.sig + RMA < 41.1; cur.L = null; if (tot) { const m = -12.7 + cur.dm[1]; let Lv = 0; if (m <= DANJON[0][0]) Lv = 4; else { for (let i = 1; i < DANJON.length; i++) if (m <= DANJON[i][0]) { const a = DANJON[i - 1], c2 = DANJON[i]; Lv = a[1] + ((m - a[0]) / (c2[0] - a[0])) * (c2[1] - a[1]); break; } } cur.L = Lv; }
    const rc = tmp.slice(0, 3).map((v, c) => Math.pow(Math.max(v - tmp[4], 1e-9), 0.45)), mx = Math.max(rc[0], rc[1], rc[2], 1e-9); ru.uCol.value.setRGB(rc[0] / mx, rc[1] / mx, rc[2] / mx); ringK = clamp((lg(Math.max(tmp[0], 1e-9)) + 7.5) / 3.5, 0.15, 1); }
  function place() { const b = +X.p.b, u = VREL * th; moon.pos.set(DM, b * K, u * K); setLine(track, [[DM, b * K, -100 * K], [DM, b * K, 100 * K]]); photo(); if (fromMoon) camMoon(0); }
  const phase = () => { const s = cur.sig; return s - RMA > 73.1 ? "Сүүдрийн гадна" : s + RMA > 73.1 ? "Хагас сүүдэрт орж/гарч байна" : s - RMA > 41.1 ? "Хагас сүүдэрт" : s + RMA > 41.1 ? "Хэсэгчилсэн хиртэлт" : "Бүтэн хиртэлт"; };
  const colName = () => { if (cur.sig - RMA > 41.1) return cur.sig - RMA > 73.1 ? "хэвийн" : "бүдгэрсэн шаргал"; if (cur.sig + RMA > 41.1) return "ирмэг нь гэрэлтэй"; const q = cur.I[0] / Math.max(cur.I[1], 1e-12); return cur.dm[0] > 13.5 ? "бараг хар, саарал хүрэн" : q > 12 ? "хүрэн улаан" : q > 5 ? "тоосгон улаан" : "зэс улбар шар"; };
  function camMoon(sec) { const kk = (6.371 - 36 * 0.004608) / 41.1 / K; S.view({ pos: [36, moon.pos.y * kk, moon.pos.z * kk], target: [0, 0, 0] }, sec, true); }
  function view(sec) { if (fromMoon) camMoon(sec); else S.frame({ center: [DM, 0, 0], w: 21, h: 16.5, dir: [-1, 0.1, 0.22] }, sec); }
  S.clock.text = () => "Хамгийн их фазаас " + (th < 0 ? "−" : "+") + hm(Math.abs(th)) + " · " + phase();
  return {
    goal: "Бүтэн хиртэлтийн үед Сар алга болдоггүй, <b>зэс улаан</b> болдог. Учрыг нь хэмжинэ: Дэлхийн агаар мандлаар хугарч сүүдэр рүү орсон гэрлийг <b>улаан, ногоон, цэнхэр</b> шүүлтүүрээр хэмжиж, Рэлейн сарнил, озон, галт уулын тоос Сарны өнгө, гэрэлтэлтийг (Данжоны шатлал) хэрхэн тодорхойлдгийг тогтооно.",
    kit: ["Дэлхий, Сар, Нарны бодит масштабын загвар", "Гурван шүүлтүүртэй (R 650 нм, G 550 нм, B 450 нм) фотометр", "Агаар мандлын хугарал, нэвтрүүлэлтийн загвар (Рэлей + озон + аэрозол)", "Камер: умбрын бүдэг гэрлийг өсгөх өртөлт"],
    theory: "Дэлхийн геометр сүүдэр (умбра) Сарны зайд 41′ радиустай — Сар (15.5′) бүтнээрээ багтана. Гэвч агаар мандал линз мэт: Дэлхийн хөвөөг h өндөрт шүргэсэн туяа <b>δ ≈ 70′·e<sup>−h/8 км</sup></b> өнцгөөр нугарч сүүдэр рүү орно. Сүүдрийн төвд хүрэхэд δ ≈ 57′ буюу h ≈ 2–5 км-ийн туяа хэрэгтэй.<br>Тийм намхан туяа ~70 агаарын масс туулна. Рэлейн сарнил <b>τ ∝ λ<sup>−4</sup></b>: цэнхэр (450 нм) нь улаанаас (650 нм) 4.5 дахин хүчтэй сарнина → сүүдэрт бараг зөвхөн улаан гэрэл хүрнэ. Сар бол дэлхий дээрх бүх нар мандах, жаргах туяагаар гэрэлтэж буй хэрэг.<br>Умбрын ирмэгт 10–20 км-ээр өнгөрсөн туяа давамгайлна: Рэлей сул, харин <b>озоны давхарга</b> улбар улаан гэрлийг шингээдэг тул ирмэг цэнхэрдүү туяатай.<br>Гэрэлтэлтийн уналт <b>Δm = −2.5·lg(I/I₀)</b>. Стратосферт галт уулын аэрозол их бол хиртэлт маш бараан (Пинатубо, 1992: L ≈ 0–1).",
    safety: "Умбрын доторх гэрэл хэвийн Сарнаас 10 000–1 000 000 дахин бүдэг тул зураг дээр өртөлтөөр өсгөсөн (нарны шууд гэрэлтэй хэсэг өсөөгүй). Загвар ойролцоо: үүл, аэрозолын тархалтыг дундчилсан, озоны шингээлт баримжаа. «Сарнаас харах» горимд камер Дэлхийгээс 36 000 км-т (Сар 384 000 км) — Дэлхий том харагдуулахын тулд ойртуулсан.",
    steps: ["Сар умбрад орохыг ажигла: ирмэг нь бараан саарал, гүнд зэс улаан болно.", "Бүтэн хиртэлтийн дунд үед «Хэмжих» дарж R, G, B гурван шүүлтүүрийн Δm-ийг бүртгэ.", "Графикаас аль өнгө хамгийн их унаж байгааг харьцуул (λ⁻⁴).", "«Сарнаас харах» товчоор Дэлхийг тойрсон улаан цагиргийг — бүх нар жаргалтыг — хар.", "Галт уулын аэрозолыг 0.05–0.15 болгож, хиртэлт хэрхэн харанхуйлахыг (Данжоны L) хэмж.", "Замын зайг 30–45′ болгож умбрын ирмэгийн өнгийг озонтой, озонгүй харьцуул."],
    params: [
      { k: "b", n: "Сарны зам сүүдрийн төвөөс", u: "′", min: 0, max: 70, step: 1, v: 12 },
      { k: "aer", n: "Галт уулын аэрозол (τ, 550 нм)", min: 0, max: 0.15, step: 0.01, v: 0 },
      { k: "oz", n: "Озоны давхарга", bool: true, v: true },
      { k: "exp", n: "Камерын өртөлт", opts: [[2000, "×2000 (харанхуйд дассан нүд)"], [200, "×200"], [20000, "×20 000 (урт өртөлт)"]], v: 2000 },
      { k: "speed", n: "Цагийн хурд", opts: [[20, "20 мин/с"], [5, "5 мин/с"], [60, "1 цаг/с"], [0, "Зогсоох"]], v: 20 },
    ],
    actions: [{ k: "rec", n: "Хэмжих", pri: true, icon: "plus" }, { k: "view", n: "Сарнаас / Дэлхийгээс харах", icon: "eye" }, { k: "restart", n: "Умбрад орох мөчөөс", icon: "reset" }],
    chart: { x: "Хамгийн их фазаас, цаг", y: "lg (I / I₀)", type: "line", xr: [-3.5, 3.5], yr: [-7, 0.3], series: [{ n: "Улаан 650 нм", c: "#ef4444" }, { n: "Ногоон 550 нм", c: "#22c55e" }, { n: "Цэнхэр 450 нм", c: "#3b82f6" }] },
    cols: ["t, ц:мин", "σ, ′", "Туяаны өндөр h, км", "Δm улаан", "Δm ногоон", "Δm цэнхэр", "Аэрозол τ", "Өнгө · Данжон L"],
    reset() { th = -1.6; fromMoon = false; lastPlot = -99; n = 0; ou.uExp.value = +X.p.exp || 2000; buildProf(); place(); view(0); S.card(null); },
    onParam(k, v) { if (k === "exp") ou.uExp.value = +v; else if (k === "oz" || k === "aer") { buildProf(); photo(); X.plotClear(); lastPlot = -99; X.step(k === "aer" ? 4 : 5); } else if (k === "b") { place(); X.plotClear(); lastPlot = -99; } S.V.wake(); },
    onAction(k) {
      if (k === "view") { fromMoon = !fromMoon; view(0.9); X.step(3); return; }
      if (k === "restart") { th = -(Math.sqrt(Math.max(56.6 * 56.6 - X.p.b * X.p.b, 0)) / VREL) - 0.05; lastPlot = -99; X.plotClear(); place(); return; }
      const inU = cur.sig < 41.1; n++; X.row([(th < 0 ? "−" : "+") + hm(Math.abs(th)), +cur.sig.toFixed(1), inU ? +cur.h.toFixed(1) : "—", +cur.dm[0].toFixed(2), +cur.dm[1].toFixed(2), +cur.dm[2].toFixed(2), +(+X.p.aer).toFixed(2), colName() + (cur.L != null ? " · L ≈ " + cur.L.toFixed(1) : "")]); X.step(1);
      if (cur.L != null) X.step(2);
      if (n >= 4) X.result("Умбрын гүнд улаан гэрэл ≈ " + fmt.num(Math.pow(10, cur.dm[0] / 2.5), 2) + " дахин, ногоон ≈ " + fmt.num(Math.pow(10, cur.dm[1] / 2.5), 2) + " дахин, цэнхэр ≈ " + fmt.sci(Math.pow(10, cur.dm[2] / 2.5), 2) + " дахин суларсан. Сүүдэр рүү зөвхөн агаар мандлын доод 2–15 км-ээр хугарч өнгөрсөн гэрэл хүрэх бөгөөд тэр замд <b>Рэлейн сарнил (∝ λ⁻⁴)</b> богино долгионыг бараг бүрэн зайлуулна — Сар улаан харагдахын шалтгаан. Стратосферийн аэрозол нэмэгдэхэд бүх өнгө суларч, Данжоны L буурна; тиймээс Сар хиртэлтийн өнгө бол Дэлхийн агаар мандлын «цэвэршилтийн хэмжүүр» юм.");
    },
    tick(dt) { const sp = +X.p.speed; if (sp > 0) { th += (dt * sp) / 60; if (th > 3.4) { th = -3.4; X.plotClear(); lastPlot = -99; } place(); if (Math.abs(th - lastPlot) >= 0.05) { lastPlot = th; for (let c = 0; c < 3; c++) X.plot(c, +th.toFixed(3), Math.max(-7, lg(Math.max(cur.I[c], 1e-9)))); } if (cur.sig + RMA < 41.1) X.step(0); } },
    read() { const inU = cur.sig < 41.1; return [["Төвөөс зай σ", cur.sig.toFixed(1), "′"], ["Шүргэх туяаны өндөр", inU ? cur.h.toFixed(1) : "—", "км"], ["Δm улаан", cur.dm[0].toFixed(2), "хэмжээ"], ["Δm ногоон", cur.dm[1].toFixed(2), "хэмжээ"], ["Δm цэнхэр", cur.dm[2].toFixed(2), "хэмжээ"], ["Данжоны L", cur.L != null ? cur.L.toFixed(1) : "—"]]; },
    snap: () => ({ th, fromMoon, n }), load(s) { if (Number.isFinite(s.th)) th = clamp(s.th, -3.4, 3.4); fromMoon = !!s.fromMoon; if (Number.isFinite(s.n)) n = s.n; place(); view(0); },
  };
} };

/* ======================= m03 — Солирын бороо: газраас тоолж ZHR-ийг гаргах =======================
   IMO (International Meteor Organization) Meteor Shower Calendar: радиант (α, δ), v∞, ZHR, популяцийн индекс r — эх сурвалж: IMO 2026 Meteor Shower Calendar, 5-р хүснэгт (ZHR жилээс жилд хэлбэлзэнэ).
   Харагдах тоо: N = ZHR · sin h_R · r^(lm − 6.5) (h_R — радиантын өндөр, lm — нүдэнд харагдах хязгаарын одны хэмжээ). Спорадик дэвсгэр ≈ 10 ц⁻¹ (r ≈ 3.0). */
const SHOWERS = [
  { k: "per", n: "Персейд (8-р сарын 12–13)", con: "Персей", md: [8, 13], ra: 48, dec: 58, v: 59, zhr: 100, r: 2.2, par: "109P/Свифт–Туттль сүүлт од" },
  { k: "gem", n: "Геминид (12-р сарын 14)", con: "Ихэр", md: [12, 14], ra: 112, dec: 33, v: 35, zhr: 150, r: 2.6, par: "(3200) Фаэтон астероид" },
  { k: "qua", n: "Квадрантид (1-р сарын 3–4)", con: "Үхэрчин", md: [1, 4], ra: 230, dec: 49, v: 41, zhr: 80, r: 2.1, par: "2003 EH1 астероид" },
  { k: "lyr", n: "Лирид (4-р сарын 22)", con: "Ятга", md: [4, 22], ra: 271, dec: 34, v: 49, zhr: 18, r: 2.1, par: "C/1861 G1 Тэтчер сүүлт од" },
  { k: "eta", n: "Эта-Акварид (5-р сарын 6)", con: "Хумх", md: [5, 6], ra: 338, dec: -1, v: 66, zhr: 50, r: 2.4, par: "1P/Галлей сүүлт од" },
  { k: "leo", n: "Леонид (11-р сарын 18)", con: "Арслан", md: [11, 18], ra: 152, dec: 22, v: 71, zhr: 15, r: 2.5, par: "55P/Темпель–Туттль сүүлт од" },
];
MODES.m03 = { title: "Солирын бороо", scene: { unit: 1000, clock: { show: true, rate: 0 }, sky: { mw: 0.9, limit: 6.5 }, sun: false, nearMax: 0.002, extent: 1200, fov: 62, fly: { k: 0.6 } }, make(S, X) {
  const T = S.T, LAT = 47.9 * D2R, LON = 106.9 * D2R, NM = S.lo ? 40 : 64, rnd = SP.rng(8129), PIV = [0, 0.004, 0];
  const gr = nightGround(S, { c1: "#141c18", c2: "#222b22", hillR: 55, seed: 31, town: [-0.5, 0.42, 0.075] }), sf = skyFrame(S); nightProps(S);
  ger(S, -0.016, -0.026, 0.6); ger(S, 0.03, -0.034, -0.4);
  // бүх тэнгэрийн камер (тоологч багаж) — навигацийн тулгуур биет
  S.body({ k: "cam", n: "Бүх тэнгэрийн камер", r: 0.00013, pos: [0.0045, 0.0017, -0.006], color: "#3b424c", flat: true, label: false });
  { const tm = new T.MeshBasicMaterial({ color: new T.Color("#2a2f36") }); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU, leg = new T.Mesh(new T.CylinderGeometry(0.00003, 0.00003, 0.0017, 5), tm); leg.position.set(0.0045 + Math.cos(a) * 0.0003, 0.0008, -0.006 + Math.sin(a) * 0.0003); leg.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); S.root.add(leg); } }
  // хотын гэрлийн бохирдол: хаяанаас дээш бүдгэрэх бөмбөгөр
  const dome = (() => { const sg = new T.SphereGeometry(900, 32, 16, 0, TAU, 0, PI / 2), p = sg.attributes.position, cs = []; for (let i = 0; i < p.count; i++) { const yy = clamp(p.getY(i) / 900, 0, 1), k = 0.25 + 0.75 * Math.pow(1 - yy, 3); cs.push(1.0 * k, 0.62 * k, 0.36 * k); }
    sg.setAttribute("color", new T.Float32BufferAttribute(cs, 3)); const m = new T.Mesh(sg, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, opacity: 0 })); m.renderOrder = -900; m.frustumCulled = false; S.root.add(m); return m; })();
  // солирын мөр: слот бүр 4 оройтой тууз (дэлгэцийн орон зайд өргөсгөнө)
  const aA = new Float32Array(NM * 12), aB = new Float32Array(NM * 12), aQ = new Float32Array(NM * 8), aT = new Float32Array(NM * 16), ix = [];
  for (let i = 0; i < NM; i++) { aQ.set([0, -1, 0, 1, 1, -1, 1, 1], i * 8); ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); for (let j = 0; j < 4; j++) aT[(i * 4 + j) * 4] = -1e6, aT[(i * 4 + j) * 4 + 1] = 1; }
  const mg = new T.BufferGeometry(); mg.setAttribute("position", new T.BufferAttribute(new Float32Array(NM * 12), 3)); const bA = new T.BufferAttribute(aA, 3), bB = new T.BufferAttribute(aB, 3), bT = new T.BufferAttribute(aT, 4); mg.setAttribute("aA", bA); mg.setAttribute("aB", bB); mg.setAttribute("aQ", new T.BufferAttribute(aQ, 2)); mg.setAttribute("aT", bT); mg.setIndex(ix);
  const mu = { uTime: { value: 0 }, uRes: { value: new T.Vector2(1360, 820) }, uGain: { value: S.lo ? 2.6 : 1.3 } };
  const met = new T.Mesh(mg, new T.ShaderMaterial({ uniforms: mu, transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, side: T.DoubleSide,
    vertexShader: "attribute vec3 aA; attribute vec3 aB; attribute vec2 aQ; attribute vec4 aT; uniform float uTime; uniform vec2 uRes; varying float vAl; varying float vSd; varying float vI; varying float vHue;\nvoid main(){ float p = (uTime - aT.x) / aT.y; float hp = clamp(p, 0.0, 1.0); float tp = p < 1.0 ? clamp(p - 0.75, 0.0, 1.0) : clamp(0.25 + (p - 1.0) * 0.25, 0.0, 0.9);\n vec4 ca = projectionMatrix * modelViewMatrix * vec4(mix(aA, aB, tp), 1.0); vec4 cb = projectionMatrix * modelViewMatrix * vec4(mix(aA, aB, hp), 1.0); vec4 c = mix(ca, cb, aQ.x);\n vec2 d = (cb.xy / max(cb.w, 1e-6) - ca.xy / max(ca.w, 1e-6)) * uRes; d = length(d) > 1e-3 ? normalize(d) : vec2(1.0, 0.0); float fade = (p < 0.0 || aT.x < -1e5) ? 0.0 : 1.0 - smoothstep(1.0, 3.4, p); float w = (1.8 + 3.2 * aT.z) * (0.25 + 0.75 * aQ.x);\n c.xy += vec2(-d.y, d.x) * aQ.y * w / uRes * 2.0 * c.w; if (ca.w <= 0.0 || cb.w <= 0.0 || fade <= 0.0) c = vec4(2.0, 2.0, 2.0, 1.0); gl_Position = c; vAl = aQ.x; vSd = aQ.y; vI = aT.z * fade * (p < 1.0 ? 1.0 : 0.6); vHue = aT.w; }",
    fragmentShader: "uniform float uGain; varying float vAl; varying float vSd; varying float vI; varying float vHue;\nvoid main(){ float e = 1.0 - vSd * vSd; vec3 head = mix(vec3(1.0, 0.82, 0.5), vec3(0.62, 1.0, 0.86), vHue); vec3 col = mix(vec3(1.0, 0.42, 0.18), head, vAl) * e * (0.12 + 0.88 * vAl * vAl) + vec3(1.0) * exp(-(1.0 - vAl) * 30.0) * e; gl_FragColor = vec4(col * vI * uGain, 1.0);" + SP.GLSL.END + "}" }));
  met.frustumCulled = false; met.renderOrder = 9; S.root.add(met);
  const tracePts = new Float32Array(NM * 6), tg = new T.BufferGeometry(); tg.setAttribute("position", new T.BufferAttribute(tracePts, 3));
  const trace = new T.LineSegments(tg, new T.LineBasicMaterial({ color: new T.Color("#fbbf24"), transparent: true, opacity: 0.17, depthWrite: false, depthTest: false })); trace.frustumCulled = false; trace.renderOrder = 8; S.root.add(trace);
  S.onRender(() => { mu.uRes.value.set(S.F.W, S.F.H); });
  const rad = new T.Vector3(0, 1, 0), radP = new T.Vector3(), d = new T.Vector3(), a0 = new T.Vector3(), tv = new T.Vector3();
  const mRad = S.mark(() => radP, "Радиант", { color: "#fde68a" });
  S.target({ k: "zen", n: "Оргил (зенит)", pos: [0, 100, 0], r: 30 });
  let sh = SHOWERS[0], tl = -1.5, tr = 0, slot = 0, sess = null, nRows = 0, last = { nS: 0, nP: 0 }, sinH = 0, zSum = 0, zN = 0, actTxt = "";
  const lm = () => +X.p.lm || 6.5, jdOf = () => SP.jdOf(2026, sh.md[0], sh.md[1], 0) - 8 / 24 + tl / 24;
  const rateS = () => sh.zhr * Math.max(0, sinH) * Math.pow(sh.r, lm() - 6.5), rateP = () => 10 * Math.pow(3.0, lm() - 6.5);
  function sky() { sf.set(LAT, SP.gmst(jdOf()) + LON); sf.dir(sh.ra * D2R, sh.dec * D2R, rad); sinH = rad.y; radP.copy(rad).multiplyScalar(500); mRad.show(!!X.p.guide && rad.y > -0.02); }
  function spawn(spo) {
    const i = slot; slot = (slot + 1) % NM; let rx = rad.x, ry = rad.y, rz = rad.z;
    if (spo) { const az = rnd() * TAU, al = (12 + rnd() * 70) * D2R; rx = Math.cos(al) * Math.sin(az); ry = Math.sin(al); rz = -Math.cos(al) * Math.cos(az); }
    const rr = 320 * Math.pow(rnd(), 0.7), an = rnd() * TAU, h0 = 104 + rnd() * 10, h1 = 84 + rnd() * 8, len = Math.min((h0 - h1) / Math.max(ry, 0.12), 170);
    a0.set(rr * Math.cos(an), h0, rr * Math.sin(an)); d.set(-rx, -ry, -rz); tv.copy(a0).addScaledVector(d, len);
    const m = lm() + Math.log(Math.max(rnd(), 1e-4)) / Math.log(spo ? 3.0 : sh.r), br = clamp(1.3 - 0.17 * m, 0.3, 1.9) * clamp(180 / Math.hypot(a0.x, a0.y, a0.z), 0.45, 1.25), v = spo ? 25 + rnd() * 40 : sh.v, dur = clamp((len / v) * 1.5, 0.35, 1.6);
    for (let j = 0; j < 4; j++) { const o = (i * 4 + j) * 3, q = (i * 4 + j) * 4; aA[o] = a0.x; aA[o + 1] = a0.y; aA[o + 2] = a0.z; aB[o] = tv.x; aB[o + 1] = tv.y; aB[o + 2] = tv.z; aT[q] = tr; aT[q + 1] = dur; aT[q + 2] = br; aT[q + 3] = clamp((v - 30) / 40, 0, 1); }
    tracePts.set([a0.x, a0.y, a0.z, a0.x + rx * 700, a0.y + ry * 700, a0.z + rz * 700], i * 6);
  }
  function card() { S.card("<h5>" + esc(sh.n) + "</h5><table>" + row2("Радиант", "α = " + sh.ra + "°, δ = " + (sh.dec > 0 ? "+" : "") + sh.dec + "° (" + sh.con + ")") + row2("Оролтын хурд v∞", sh.v + " км/с") + row2("ZHR (каталог)", "≈ " + sh.zhr) + row2("Популяцийн индекс r", sh.r) + row2("Эх биет", esc(sh.par)) + "</table><small>Ажиглалтын цэг: Монгол, 47.9° х.ө., 106.9° з.у. Шар тасархай шугам — солир бүрийн мөрийг арагш сунгасан нь.</small>"); }
  function look(sec) { const az = Math.atan2(rad.x, -rad.z), al = clamp(Math.asin(clamp(rad.y, -1, 1)) * 0.55 + 0.2, 0.3, 0.62), dx = Math.cos(al) * Math.sin(az), dy = Math.sin(al), dz = -Math.cos(al) * Math.cos(az), k = 0.004; S.view({ pos: [PIV[0] - dx * k, PIV[1] - dy * k, PIV[2] - dz * k], target: PIV }, sec); }
  function light() { const v = lm(), k = clamp((6.5 - v) / 3, 0, 1); S.sky.set({ limit: v, mw: 0.9 * Math.pow(1 - k, 2.2) }); dome.material.opacity = 0.02 + 0.3 * k; gr.u.uGlow.value.setRGB(0.05 * k + 0.004, 0.035 * k + 0.005, 0.02 * k + 0.006); }
  function setSh() { sh = SHOWERS.find((q) => q.k === X.p.sh) || SHOWERS[0]; mRad.set("Радиант · " + sh.con); sess = null; act(); sky(); card(); }
  function act() { const t = sess ? "Тоолж байна… " + Math.floor(sess.el / 60) + " / 60 мин" : "1 цагийн тооллого эхлүүлэх"; if (t !== actTxt) { actTxt = t; X.act("count", { n: t, disabled: !!sess }); X.act("skip", { disabled: !!sess }); } }
  S.clock.text = () => "2026." + String(sh.md[0]).padStart(2, "0") + "." + String(sh.md[1]).padStart(2, "0") + " шөнө · орон нутгийн цаг " + hm(tl);
  try { S.sky.constellations(true, { opacity: 0.4 }); } catch { /* одны каталог ачаалагдаагүй */ }
  return {
    goal: "Солирын борооны шөнө тал нутгаас тэнгэр ажиглаж, <b>1 цагт харагдах солирыг тоолно</b>. Тоо нь радиантын өндрөөс (sin h) шугаман хамаардгийг графикаар баталж, налуугаас <b>ZHR</b> (оргил дээрх цагийн тоо)-ийг гаргана. Гэрлийн бохирдол тооллогыг хэд дахин бууруулдгийг хэмжинэ.",
    kit: ["Бодит одот тэнгэр (Yale BSC5 каталог), Улаанбаатарын өргөрөг", "Бүх тэнгэрийн камер — солир тоологч (борооных / спорадик гэж ялгана)", "Цаг, радиантын өндөр хэмжигч", "IMO-гийн солирын борооны каталог"],
    theory: "Сүүлт одны замд үлдсэн тоосны урсгалыг Дэлхий огтлоход ширхгүүд <b>зэрэгцээ замаар</b> агаар мандалд 11–72 км/с хурдтай орж, 110–85 км өндөрт шатна. Зэрэгцээ мөрүүд алсад нэг цэгээс — <b>радиантаас</b> — гарч байгаа мэт харагдана (төмөр замын зураас шиг).<br>Радиант хаяанаас h өндөрт байхад урсгал газрын гадаргад ташуу тусах тул нэгж талбайд орох тоо <b>sin h</b> дахин бага: <b>N = ZHR · sin h · r<sup>lm − 6.5</sup></b>.<br><b>ZHR</b> — радиант яг оргилд, тэнгэр төгс харанхуй (lm = 6.5) үед нэг ажиглагчийн 1 цагт харах тоо. r (2.0–3.0) — нэг хэмжээгээр бүдэг солир хэд дахин олон болохыг заана: lm 1-ээр буурахад тоо r дахин цөөрнө.<br>Санамсаргүй үйл явдал тул N солир тоолоход алдаа ≈ √N (Пуассон).",
    safety: "Солир бүрийг бодит хугацаагаар (0.3–1.5 с) үзүүлж, зөвхөн шөнийн цагийг хурдасгасан тул хурдан горимд тэнгэр бодит байдлаас «шигүү» харагдана. Газрыг хавтгай, шөнийг 22:00–04:30 гэж авсан (нар, сарны гэрлийг тооцоогүй). ZHR оргил үеийн дундаж — жил бүр өөр байж болно.",
    steps: ["Солирууд тэнгэрийн нэг хэсгээс цацарч байгааг ажигла; шар шугамууд огтлолцох цэг нь радиант.", "«1 цагийн тооллого эхлүүлэх» дарж, дуустал хүлээ — мөр хүснэгтэд нэмэгдэнэ.", "«2 цаг урагшлуулах» дарж радиант өндөрсөх үед дахин тоол (3–4 удаа).", "Графикийн шулууны налуугаас ZHR-ийг уншиж каталогийн утгатай харьцуул.", "Тэнгэрийн харанхуйг «Хотын зах», «Улаанбаатарын төв» болгож дахин тоол: хэд дахин цөөрөв?", "Өөр бороо (Геминид, Эта-Акварид) сонгож радиантын байрлал, хурдны ялгааг ажигла."],
    params: [
      { k: "sh", n: "Солирын бороо", opts: SHOWERS.map((q) => [q.k, q.n]), v: "per" },
      { k: "lm", n: "Тэнгэрийн харанхуй (хязгаарын хэмжээ lm)", opts: [[6.5, "Хөдөө, тал нутаг (6.5)"], [5.5, "Сумын төв (5.5)"], [4.5, "Хотын зах (4.5)"], [3.5, "Улаанбаатарын төв (3.5)"]], v: 6.5 },
      { k: "speed", n: "Шөнийн цагийн хурд", opts: [[360, "6 мин/с"], [60, "1 мин/с"], [1200, "20 мин/с"], [10, "10 с/с"]], v: 360 },
      { k: "guide", n: "Радиант, мөрийн сунгалт, одны орд", bool: true, v: true },
    ],
    actions: [{ k: "count", n: "1 цагийн тооллого эхлүүлэх", pri: true, icon: "timer" }, { k: "look", n: "Радиант руу харах", icon: "eye" }, { k: "skip", n: "2 цаг урагшлуулах", icon: "play" }],
    chart: { x: "sin h (радиантын өндөр)", y: "1 цагт тоолсон солир N", type: "scatter", fit: true, xr: [0, 1], series: [{ n: "Тооллого", c: "#f59e0b" }] },
    cols: ["Цаг", "h, °", "sin h", "lm", "N (борооных)", "Спорадик", "ZHR ≈ N / (sin h · r^(lm−6.5))"],
    reset() { tl = -1.5; tr = 0; slot = 0; sess = null; nRows = 0; zSum = 0; zN = 0; actTxt = ""; for (let i = 0; i < NM * 4; i++) aT[i * 4] = -1e6; bT.needsUpdate = true; tracePts.fill(0); tg.attributes.position.needsUpdate = true; setSh(); light(); trace.visible = !!X.p.guide; look(0); },
    onParam(k, v) { if (k === "sh") { setSh(); look(0.8); X.plotClear(); zSum = 0; zN = 0; X.step(5); } else if (k === "lm") { light(); if (+v < 6.5) X.step(4); } else if (k === "guide") { trace.visible = !!v; mRad.show(!!v && rad.y > -0.02); try { S.sky.constellations(!!v); } catch { /* */ } } },
    onAction(k) {
      if (k === "look") { look(0.8); return; }
      if (k === "skip") { if (sess) return; tl += 2; if (tl > 4.5) tl = -2 + (tl - 4.5); sky(); X.step(2); return; }
      if (sess) return; sess = { el: 0, nS: 0, nP: 0, hs: 0, t0: tl, lm: lm() }; act();
    },
    tick(dt) {
      const sp = +X.p.speed || 360, ds = dt * sp; tr += dt; mu.uTime.value = tr; tl += ds / 3600;
      if (tl > 4.5) { tl = -2; if (sess) { sess = null; X.note("Үүр цайлаа — тооллого тасарлаа. Шөнийн эхнээс дахин эхлүүлнэ үү."); } }
      sky(); const nS = poisson((rateS() * ds) / 3600, rnd), nP = poisson((rateP() * ds) / 3600, rnd); let vis = 0;
      for (let i = 0; i < nS && vis < 5; i++, vis++) spawn(false); for (let i = 0; i < nP && vis < 6; i++, vis++) spawn(true);
      if (nS + nP > 0) { bA.needsUpdate = bB.needsUpdate = bT.needsUpdate = true; tg.attributes.position.needsUpdate = true; X.step(0); }
      if (sess) { const w = Math.min(ds, 3600 - sess.el) / Math.max(ds, 1e-9); sess.el += ds; sess.nS += Math.round(nS * w); sess.nP += Math.round(nP * w); sess.hs += sinH * ds;
        if (sess.el >= 3600) { const sh0 = clamp(sess.hs / sess.el, -1, 1), hDeg = Math.asin(sh0) * R2D, z = sh0 > 0.08 ? sess.nS / (sh0 * Math.pow(sh.r, sess.lm - 6.5)) : null; last = sess; sess = null; nRows++;
          X.row([hm(last.t0) + "–" + hm(tl), +hDeg.toFixed(1), +sh0.toFixed(3), last.lm, last.nS, last.nP, z != null ? Math.round(z) : "—"]); if (last.lm === 6.5 && sh0 > 0) X.plot(0, +sh0.toFixed(3), last.nS); if (z != null) { zSum += z; zN++; } X.step(1);
          if (zN >= 3) { X.step(3); X.result("<b>" + zN + " тооллогын дундаж: ZHR ≈ " + Math.round(zSum / zN) + "</b> (каталогт ≈ " + sh.zhr + "). Тоолсон тоо радиантын өндрийн синустай шууд пропорциональ — графикийн шулууны налуу нь ZHR. Зөрүү нь санамсаргүй (Пуассоны) хэлбэлзэл: N солирт ±√N. Гэрлийн бохирдол lm-ийг 1-ээр бууруулахад тоо r = " + sh.r + " дахин цөөрдөг тул хотоос солирын бороо бараг харагдахгүй."); } }
        act(); }
    },
    read() { return [["Орон нутгийн цаг", hm(tl)], ["Радиантын өндөр h", (Math.asin(clamp(sinH, -1, 1)) * R2D).toFixed(1), "°"], ["Хүлээгдэх тоо", rateS().toFixed(0), "ц⁻¹"], ["Спорадик дэвсгэр", rateP().toFixed(1), "ц⁻¹"], ["Энэ тооллогод", sess ? sess.nS + " + " + sess.nP : last.nS + " + " + last.nP], ["Тооллого", sess ? Math.floor(sess.el / 60) + " мин" : "зогссон"]]; },
    busy: () => !!sess,
    snap: () => ({ tl, nRows }), load(s) { if (Number.isFinite(s.tl)) tl = clamp(s.tl, -2, 4.5); if (Number.isFinite(s.nRows)) nRows = s.nRows; sky(); },
  };
} };

/* ======================= m04 — Сүүлт одны үзэгдэл: Дэлхийгээс харагдах гэрэлтэлтийн хууль =======================
   Тойрог замын элемент — JPL Small-Body Database (эклиптик J2000; ойролцоолсон): q (а.н.), e, i, Ω, ω (°), T (перигелийн агшин).
   Шалгалт (энэ файлын cometPos + Meeus-ийн Нар): Дэлхийд хамгийн ойртсон нь NEOWISE 2020.07.23 — 0.69 а.н., Галлей 1986.04.11 — 0.42 а.н., Хейл–Бопп 1997.03.22 — 1.32 а.н. (бодит утгатай таарна).
   Фотометрийн параметр H, K = 2.5n — нийтлэгдсэн гэрлийн муруйд ойролцоолсон баримжаа утга (ICQ/COBS төрлийн тохируулга). */
const COMETS = [
  { k: "neo", n: "C/2020 F3 (NEOWISE)", yr: 2020, q: 0.29478, e: 0.99918, i: 128.9375, node: 61.0097, w: 37.2767, T: SP.jdOf(2020, 7, 3, 16.34), H: 6.5, K: 10, lead: 30, span: 110 },
  { k: "hal", n: "1P/Галлей", yr: 1986, q: 0.5871036, e: 0.967276, i: 162.2422, node: 58.8601, w: 111.8657, T: SP.jdOf(1986, 2, 9, 11.01), H: 5.5, K: 8, lead: 80, span: 200 },
  { k: "hb", n: "C/1995 O1 (Хейл–Бопп)", yr: 1997, q: 0.914142, e: 0.995068, i: 89.43, node: 282.4707, w: 130.5887, T: SP.jdOf(1997, 4, 1, 3.3), H: -1.0, K: 7.5, lead: 130, span: 300 },
];
MODES.m04 = { title: "Сүүлт одны үзэгдэл", scene: { unit: 1e9, clock: { jd: COMETS[0].T - 30, rate: 2, show: true }, sky: { mw: 0.6 } }, make(S, X) {
  const T = S.T, sys = S.system({ scale: "true", bodies: ["mercury", "venus", "earth", "mars"], moons: false }), AUu = sys.AU, E = sys.b.earth;
  const com = S.comet({ k: "comet", n: "Сүүлт од", r: 0.00002, pos: [100, 0, 0], coma: 9, tail: 115 });
  S.onRender(() => { com.ion.u.uGain.value = S.lo ? 1.0 : 0.6; com.dust.u.uGain.value = S.lo ? 0.9 : 0.55; });
  const p3 = [0, 0, 0], v0 = new T.Vector3(), v1 = new T.Vector3(), mid1 = new T.Vector3(), mid2 = new T.Vector3(), peri = new T.Vector3(), rnd = SP.rng(1986);
  const lnR = S.line([[0, 0, 0], [1, 0, 0]], { color: "#fbbf24", opacity: 0.55 }), lnD = S.line([[0, 0, 0], [1, 0, 0]], { color: "#60a5fa", opacity: 0.6 });
  const mR = S.mark(() => mid1, "r", { color: "#fde68a" }), mD = S.mark(() => mid2, "Δ", { color: "#93c5fd" }), mP = S.mark(() => peri, "Перигелий", { color: "#7dd3fc" });
  let cm = COMETS[0], el = null, orb = null, fromEarth = false, pts = [], lastJd = 0, tR = "", tD = "";
  /* Өмнөх сүүлт одны цэгүүд саарал цуваанд үлдэнэ (хүснэгттэй адил хуримтлагдана); тохируулга зөвхөн сонгосон сүүлт одных. */
  function park() { for (const p of pts) X.plot(1, +p[0].toFixed(4), +p[1].toFixed(3)); pts = []; X.plotSet(0, []); }
  const cur = { r: 1, D: 1, m: 0, mh: 0, elong: 0, v: 0 };
  const posAt = (jd, out) => { cometPos(el, jd, p3); return out.set(p3[0] * AUu, p3[2] * AUu, -p3[1] * AUu); };
  function setComet() {
    cm = COMETS.find((q) => q.k === X.p.comet) || COMETS[0]; el = { q: cm.q, e: cm.e, i: cm.i * D2R, node: cm.node * D2R, w: cm.w * D2R, T: cm.T };
    S.rename(com, cm.n); if (orb) orb.remove(); const SPAN = cm.span * 1.6;
    orb = S.orbit({ n: S.lo ? 200 : 320, closed: false, color: "#7dd3fc", opacity: 0.6, at: (s) => { const x = 2 * s - 1; return posAt(cm.T + SPAN * Math.sign(x) * Math.pow(Math.abs(x), 2.2), v1); } });
    posAt(cm.T, peri); mP.set("Перигелий · q = " + cm.q.toFixed(2) + " а.н."); S.clock.jd = cm.T - cm.lead; park(); upd(true); card(); view(0);
  }
  function upd(force) {
    const jd = S.clock.jd; if (!force && jd === lastJd) return; lastJd = jd; sys.update(jd); posAt(jd, com.pos); posAt(jd + 0.05, v0); com.vel.copy(v0).sub(com.pos);
    const r = com.pos.length() / AUu, D = v0.copy(com.pos).sub(E.pos).length() / AUu; cur.r = r; cur.D = D; cur.mh = cm.H + cm.K * lg(r); cur.m = cur.mh + 5 * lg(D);
    cur.elong = Math.acos(clamp(v0.normalize().dot(v1.copy(E.pos).negate().normalize()), -1, 1)) * R2D; cur.v = 29.785 * Math.sqrt(Math.max(2 / r - (1 - cm.e) / cm.q, 0));
    com.activity = clamp(0.62 * Math.pow(1.5 / r, 1.3), 0.05, 1);
    setLine(lnR, [[0, 0, 0], [com.pos.x, com.pos.y, com.pos.z]]); setLine(lnD, [[E.pos.x, E.pos.y, E.pos.z], [com.pos.x, com.pos.y, com.pos.z]]); mid1.copy(com.pos).multiplyScalar(0.5); mid1.y += 9; mid2.copy(com.pos).add(E.pos).multiplyScalar(0.5);
    const a = "r = " + r.toFixed(2) + " а.н.", b = "Δ = " + D.toFixed(2) + " а.н."; if (a !== tR) mR.set(tR = a); if (b !== tD) mD.set(tD = b);
    if (fromEarth) camEarth(0);
  }
  function camEarth(sec) { v0.copy(com.pos).sub(E.pos).normalize(); S.view({ focus: "earth", pos: [-v0.x * 0.085 + 0.004, -v0.y * 0.085 + 0.02, -v0.z * 0.085 + 0.004], target: [v0.x * 0.4, v0.y * 0.4 + 0.02, v0.z * 0.4] }, sec, true); }
  function view(sec) { if (fromEarth) camEarth(sec); else { const w = Math.max(2.6, cm.q * 2 + 2.2) * AUu; S.frame({ center: [0, 0, 0], w, h: w * 0.7, dir: [0.15, 0.85, 0.55] }, sec); } }
  const seen = () => (cur.m > 6 ? "зөвхөн дурангаар" : cur.elong < 18 ? "Нарны туяанд далд" : cur.m < 2 ? "нүдэнд тод харагдана" : "нүдээр харагдана");
  function card() { const a = cm.q / (1 - cm.e), P = Math.pow(a, 1.5); S.card("<h5>" + esc(cm.n) + " · " + cm.yr + " он</h5><table>" + row2("Перигелийн зай q", cm.q.toFixed(3) + " а.н.") + row2("Хазгай төв e", cm.e) + row2("Хазайлт i", cm.i.toFixed(1) + "°") + row2("Их хагас тэнхлэг a", fmt.num(a, 3) + " а.н.") + row2("Тойрох үе", P < 1000 ? fmt.num(P, 3) + " жил" : "≈ " + fmt.num(Math.round(P / 100) * 100, 3) + " жил") + "</table><small>Шар шугам — Нарнаас зай r, цэнхэр — Дэлхийгээс зай Δ. Кома, сүүлийг ≈10 дахин томруулж зурсан.</small>"); }
  function fitLine() { const n = pts.length; let sx = 0, sy = 0, sxx = 0, sxy = 0; for (const p of pts) { sx += p[0]; sy += p[1]; sxx += p[0] * p[0]; sxy += p[0] * p[1]; } const den = n * sxx - sx * sx; if (n < 3 || Math.abs(den) < 1e-9) return null; const k = (n * sxy - sx * sy) / den; return [k, (sy - k * sx) / n]; }
  S.clock.text = () => fmt.date(S.clock.jd) + " · перигелиэс " + (S.clock.jd < cm.T ? "−" : "+") + Math.abs(S.clock.jd - cm.T).toFixed(0) + " хоног";
  return {
    goal: "Сүүлт од Наранд ойртоход яагаад огцом тод болдгийг хэмжинэ. Бодит гурван сүүлт одны тэнгэрт харагдах <b>одны хэмжээ m</b>-г фотометрээр хэмжиж, <b>m = H + 5 lg Δ + 2.5 n lg r</b> хуулийн <b>идэвхжлийн илтгэгч n</b> ба үнэмлэхүй хэмжээ <b>H</b>-г графикийн шулуунаас гаргана. Хэзээ, тэнгэрийн аль хэсэгт харагдахыг Дэлхийгээс харж шалгана.",
    kit: ["Дотоод Нарны аймгийн бодит масштабын загвар (JPL-ийн элемент)", "Сүүлт одны тойрог зам: NEOWISE (2020), Галлей (1986), Хейл–Бопп (1997)", "Фотометр (алдаа ±0.1 хэмжээ), зай ба элонгацийн хэмжигч", "Дэлхийгээс харах дуран"],
    theory: "Астероид зөвхөн нарны гэрлийг ойлгодог: гэрэлтэлт ∝ 1/(r²Δ²), өөрөөр хэлбэл <b>m = H + 5 lg Δ + 5 lg r</b> (n = 2).<br>Сүүлт одны мөс Наранд ойртох тусам хүчтэй ууршиж, хий, тоосны <b>кома</b> өөрөө томорно. Иймд гэрэлтэлт ∝ 1/(r<sup>n</sup>Δ²): <b>m = H + 5 lg Δ + 2.5 n lg r</b>, ихэнх сүүлт одод n ≈ 3–5.<br>Δ-гийн нөлөөг хасвал <b>гелиоцентр хэмжээ m − 5 lg Δ = H + 2.5 n · lg r</b> — lg r-ээс шугаман. Налуу = 2.5 n, r = 1 а.н. дээрх утга = H.<br><b>Элонгаци</b> — тэнгэрт сүүлт од ба Нарны хоорондох өнцөг: 18°-аас бага бол үүр, үдшийн гэгээнд далдлагдана. Хурд: v = √(GM☉(2/r − 1/a)).",
    safety: "H, n нь бодит ажиглалтад ойролцоолсон баримжаа утга; жинхэнэ сүүлт од гэнэт тодрох, задрах зэргээр хуулиас гаждаг. Тоосны урагш сарнилтаас үүсэх нэмэлт тодролыг тооцоогүй. Кома, сүүлний хэмжээг харагдуулахын тулд ≈10 дахин томруулсан; гаригууд бодит хэмжээтэй тул цэг мэт.",
    steps: ["Сүүлт од Наранд ойртох тусам сүүл нь уртсаж, үргэлж Нарны эсрэг зүг чиглэхийг ажигла.", "«Фотометрээр хэмжих» товчийг 10–15 хоногийн зайтай 6-аас доошгүй удаа дар (перигелийн өмнө ба хойно).", "Графикийн шулууны налуунаас n-ийг, lg r = 0 дээрх утгаас H-г ол.", "«Дэлхийгээс харах» дарж сүүлт од Нартай хэр ойр харагдахыг (элонгаци) шалга.", "Өөр сүүлт од сонгож n, H-г харьцуул: аль нь «том» (H бага) сүүлт од вэ?"],
    params: [
      { k: "comet", n: "Сүүлт од", opts: COMETS.map((q) => [q.k, q.n + ", " + q.yr]), v: "neo" },
      { k: "speed", n: "Цагийн хурд", opts: [[2, "2 хоног/с"], [0.5, "12 цаг/с"], [6, "6 хоног/с"], [20, "20 хоног/с"], [0, "Зогсоох"]], v: 2 },
      { k: "orbits", n: "Тойрог замын шугам", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Фотометрээр хэмжих", pri: true, icon: "plus" }, { k: "view", n: "Дэлхийгээс / дээрээс харах", icon: "eye" }, { k: "again", n: "Ойртох үеэс эхлүүлэх", icon: "reset" }],
    chart: { x: "lg r (r — Нарнаас зай, а.н.)", y: "m − 5 lg Δ", type: "scatter", fit: true, series: [{ n: "Сонгосон сүүлт од", c: "#0ea5e9" }, { n: "Өмнөх сүүлт одод", c: "#94a3b8" }] },
    cols: ["Огноо", "r, а.н.", "Δ, а.н.", "m (хэмжсэн)", "Элонгаци, °", "m − 5 lg Δ", "Харагдах байдал"],
    reset() { fromEarth = false; pts = []; S.clock.rate = +X.p.speed; setComet(); for (const k of Object.keys(sys.orbits)) sys.orbits[k].show(X.p.orbits !== false); orb.show(X.p.orbits !== false); },
    onParam(k, v) { if (k === "speed") S.clock.rate = +v; else if (k === "comet") { setComet(); X.step(4); } else if (k === "orbits") { for (const q of Object.keys(sys.orbits)) sys.orbits[q].show(!!v); orb.show(!!v); } },
    onAction(k) {
      if (k === "view") { fromEarth = !fromEarth; view(0.9); X.step(3); return; }
      if (k === "again") { S.clock.jd = cm.T - cm.lead; upd(true); return; }
      const m = cur.m + 0.1 * SP.gauss(rnd), y = m - 5 * lg(cur.D), x = lg(cur.r); pts.push([x, y]);
      X.row([fmt.date(S.clock.jd), +cur.r.toFixed(3), +cur.D.toFixed(3), +m.toFixed(2), +cur.elong.toFixed(1), +y.toFixed(2), seen()]); X.plot(0, +x.toFixed(4), +y.toFixed(3)); X.step(1);
      const f = fitLine(), xs = pts.map((p) => p[0]);
      if (f && pts.length >= 5 && Math.max(...xs) - Math.min(...xs) > 0.12) { X.step(2); X.result("<b>Шулууны налуу ≈ " + f[0].toFixed(1) + " → n ≈ " + (f[0] / 2.5).toFixed(1) + "</b>, r = 1 а.н. дээрх утга <b>H ≈ " + f[1].toFixed(1) + "</b>. Астероидод n = 2 (налуу 5) байх ёстой; " + esc(cm.n) + "-ийн гэрэлтэлт r<sup>−" + (f[0] / 2.5).toFixed(1) + "</sup>-ээр өсөж байгаа нь мөсний ууршилтаар кома өөрөө томордгийг харуулна. Гэвч хамгийн тод үе нь Наранд хамгийн ойр, элонгаци бага үед таардаг тул сүүлт одыг ажиглах цонх богино байдаг."); }
    },
    tick() { upd(false); if (cur.r < cm.q * 1.3) X.step(0); },
    read() { return [["Нарнаас r", cur.r.toFixed(3), "а.н."], ["Дэлхийгээс Δ", cur.D.toFixed(3), "а.н."], ["Хурд", cur.v.toFixed(1), "км/с"], ["Одны хэмжээ m", cur.m.toFixed(1)], ["Элонгаци", cur.elong.toFixed(0), "°"], ["Тэнгэрт", seen()]]; },
    snap: () => ({ fromEarth }), load(s) { fromEarth = !!s.fromEarth; upd(true); view(0); },
  };
} };

/* ======================= m05 — Туйлын туяа: өндрийг гурвалжлах, электроны энерги → өндөр, өнгө =======================
   Доод хилийн өндөр — дээрх auroraHeight (USSA-1976-ийн нягт + Rees 1989-ийн нэвтрэх зам; ойролцоо). Гурвалжлах арга — К. Стёрмер (1910-аад он, Норвеги).
   Шугамууд: O 557.7 нм (ногоон, 100–200 км), O 630.0 нм (улаан, > 200 км: ¹D төлөв 110 с амьдардаг тул нягт давхаргад мөргөлдөөнөөр унтарна), N₂/N₂⁺ (ягаан, хөх; < 100 км).
   Гэрэлтэлт: ≈ 1 кР (557.7 нм) тутамд ≈ 1 мВт/м² (баримжаа); IBC I–IV = 1, 10, 100, 1000 кР. */
MODES.m05 = { title: "Туйлын туяа", scene: { unit: 1000, clock: { show: true, rate: 0 }, sky: { mw: 0.7, limit: 6.3 }, sun: false, nearMax: 0.002, extent: 1500, fov: 60, fly: { k: 0.6 } }, make(S, X) {
  const T = S.T, D0 = 150, NU = S.lo ? 300 : 440, NV = 10, NA = 3, rnd = SP.rng(557);
  const gr = nightGround(S, { c1: "#1a222c", c2: "#2b3644", hillR: 70, hill: 1.3, seed: 12, hillC: "#080b10" }), sf = skyFrame(S); sf.set(69.6 * D2R, 2.1);
  const cabin = (x, z) => { const g = new T.Group(), w = new T.Mesh(new T.BoxGeometry(0.006, 0.003, 0.004), new T.MeshBasicMaterial({ color: new T.Color("#2c1f1a") })); w.position.y = 0.0015; g.add(w);
    const rf = new T.Mesh(new T.CylinderGeometry(0.0001, 0.0031, 0.0016, 4), new T.MeshBasicMaterial({ color: new T.Color("#3d444d") })); rf.position.y = 0.0038; rf.rotation.y = PI / 4; rf.scale.set(1.35, 1, 1); g.add(rf);
    const wn = new T.Mesh(new T.PlaneGeometry(0.0012, 0.001), new T.MeshBasicMaterial({ color: new T.Color("#ffb75e") })); wn.position.set(0.001, 0.0017, 0.00201); g.add(wn); g.position.set(x, 0, z); S.root.add(g); return g; };
  cabin(-0.03, -0.045); const cabB = cabin(-0.03, 100 - 0.045);
  const stA = S.body({ k: "sta", n: "А станц (теодолит)", r: 0.0003, pos: [0.003, 0.0015, -0.004], color: "#aab4c2", flat: true, label: false }), stB = S.body({ k: "stb", n: "Б станц (теодолит)", r: 0.0003, pos: [0.003, 0.0015, 100 - 0.004], color: "#aab4c2", flat: true, label: false });
  // туяаны хөшиг: нуман бүр u (зүүн–баруун), v (босоо) тортой; хэлбэр, өнгийг шейдерт тооцно
  const ap = new Float32Array(NA * (NU + 1) * (NV + 1) * 3), ix = []; let o = 0;
  for (let a = 0; a < NA; a++) { const base = a * (NU + 1) * (NV + 1); for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { ap[o++] = i / NU; ap[o++] = Math.pow(j / NV, 1.6); ap[o++] = a; if (i < NU && j < NV) { const p = base + i * (NV + 1) + j, q = p + NV + 1; ix.push(p, q, p + 1, p + 1, q, q + 1); } } }
  const ag = new T.BufferGeometry(); ag.setAttribute("position", new T.BufferAttribute(new Float32Array(ap.length), 3)); ag.setAttribute("aP", new T.BufferAttribute(ap, 3)); ag.setIndex(ix);
  const au = { uT: { value: 0 }, uD: { value: D0 }, uH0: { value: 110 }, uHt: { value: 90 }, uFold: { value: 1 }, uLen: { value: 1300 }, uSpread: { value: 48 }, uW: { value: 8 }, uRed: { value: 0.3 }, uPink: { value: 0 }, uGain: { value: 1 }, uRay: { value: 0.33 } };
  const aur = new T.Mesh(ag, new T.ShaderMaterial({ uniforms: au, defines: { OCT: 3 }, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide,
    vertexShader: "attribute vec3 aP; uniform float uT; uniform float uD; uniform float uH0; uniform float uHt; uniform float uFold; uniform float uLen; uniform float uSpread; varying float vX; varying float vV; varying float vY; varying float vA;\nvoid main(){ float x = (aP.x - 0.5) * uLen; float ph = aP.z * 2.1; float f = uFold * (14.0 * sin(x * 0.021 + uT * 0.13 + ph) + 7.0 * sin(x * 0.057 - uT * 0.21 + ph * 2.0) + 3.5 * sin(x * 0.16 + uT * 0.5 + ph));\n float z = -(uD + aP.z * uSpread) + f; float y = uH0 + aP.z * 4.0 + aP.y * uHt; vX = x; vV = aP.y; vY = y; vA = aP.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(x, y, z, 1.0); }",
    fragmentShader: "uniform float uT; uniform float uH0; uniform float uW; uniform float uRed; uniform float uPink; uniform float uGain; uniform float uRay; uniform float uLen; varying float vX; varying float vV; varying float vY; varying float vA;\n" + SP.GLSL.NOISE +
      "void main(){ float hh = max(vY - uH0 - vA * 4.0, 0.0); float g = (hh / uW) * exp(1.0 - hh / uW) * smoothstep(0.0, uW * 0.15, hh); float red = smoothstep(165.0, 250.0, vY) * exp(-max(vY - 240.0, 0.0) / 110.0) * uRed; float pk = exp(-hh / 2.2) * uPink * smoothstep(0.0, 0.4, hh);\n" +
      " float rays = 0.3 + 1.6 * pow(vnoise(vec3(vX * uRay + uT * 0.35, uT * 0.22, 3.0 + vA * 7.0)), 1.6); float pch = 0.4 + 1.2 * vnoise(vec3(vX * 0.011 - uT * 0.04, 1.7 + uT * 0.02, vA * 5.0)); float ry = mix(1.0, rays, smoothstep(0.0, uW * 1.5, hh));\n" +
      " float ends = smoothstep(0.0, 0.1, 0.5 - abs(vX / uLen)) * (1.0 - smoothstep(0.82, 1.0, vV)); float ga = vA < 0.5 ? 1.0 : (vA < 1.5 ? 0.5 : 0.3);\n" +
      " vec3 col = (vec3(0.2, 1.0, 0.4) * g + vec3(1.0, 0.08, 0.1) * red + vec3(1.0, 0.28, 0.75) * pk) * ry * pch * ends * ga * uGain; float mxc = max(col.r, max(col.g, col.b)); col *= 0.8 / (1.0 + 0.7 * mxc); gl_FragColor = vec4(col, 1.0);" + SP.GLSL.END + "}" }));
  aur.frustumCulled = false; aur.renderOrder = 7; S.root.add(aur);
  const sA = S.line([[0, 0, 0], [0, 1, 0]], { color: "#fbbf24", opacity: 0.8 }), sB = S.line([[0, 0, 0], [0, 1, 0]], { color: "#60a5fa", opacity: 0.8 }), base = S.line([[0, 0.01, 0], [0, 0.01, 100]], { color: "#e2e8f0", opacity: 0.6 });
  const glA = S.glow([0, 0.5, 0], { size: 9, color: "#fbbf24", k: 0.9, fall: 2.4 }), glB = S.glow([0, 0.5, 100], { size: 9, color: "#60a5fa", k: 0.9, fall: 2.4 });
  const pA = new T.Vector3(0, 6, 0), pB = new T.Vector3(0, 6, 100), pP = new T.Vector3(0, 110, -150);
  const mA = S.mark(() => pA, "А станц", { color: "#fde68a" }), mB = S.mark(() => pB, "Б станц", { color: "#93c5fd" }), mP = S.mark(() => pP, "Доод хил", { color: "#bbf7d0" });
  const tgt = S.target({ k: "arc", n: "Туяаны нум (доод хил)", pos: pP, r: 40 });
  let tr = 0, sub = -1, vw = 0, n = 0, es = new Set(), al = 0, be = 0, hTrue = 110, tA = "", tB = "", subs = 0;
  const env = () => (sub < 0 ? 0 : sub < 4 ? -0.25 * (sub / 4) : sub < 5.5 ? -0.25 + 1.25 * ((sub - 4) / 1.5) : sub < 17 ? 1 : sub < 34 ? 1 - (sub - 17) / 17 : 0);
  const Ee = () => +X.p.E * (1 + 1.2 * Math.max(env(), 0)), Qe = () => { const e = env(); return +X.p.Q * (e < 0 ? 1 + 1.6 * e : 1 + 5 * e); };
  const colName = (h) => (h > 170 ? "улаан (O 630 нм)" : h < 99 ? "ногоон + ягаан доод хөвөө (N₂)" : "ногоон (O 557.7 нм)");
  const phase = () => (sub < 0 ? "тайван нум" : sub < 4 ? "дэд шуурга: хуримтлалын үе" : sub < 17 ? "дэд шуурга: тэсрэлт, өргөжих үе" : "дэд шуурга: сэргэх үе");
  function upd() {
    const e = env(), E = Ee(), Q = Qe(), d = +X.p.d, h0 = auroraHeight(E, 1), w = clamp(auroraHeight(E, 0.45) - h0, 4, 40), fold = 1 + 1.3 * Math.max(e, 0), D = D0 - 28 * clamp(sub < 0 ? 0 : sub / 4, 0, 1) * (sub < 17 ? 1 : Math.max(0, 1 - (sub - 17) / 17));
    au.uT.value = tr * (1 + 2.5 * Math.max(e, 0)); au.uD.value = D; au.uH0.value = h0; au.uW.value = w; au.uHt.value = 6 * w + 45; au.uFold.value = fold; au.uSpread.value = 48 + 40 * Math.max(e, 0); au.uRed.value = clamp(2.2 / E, 0.06, 2.2); au.uPink.value = clamp((E - 11) / 10, 0, 1.3);
    au.uGain.value = (S.lo ? 1.25 : 0.7) * Math.pow(Math.max(Q, 0.2) / 8, 0.45); const k = Math.pow(Math.max(Q, 0.2) / 8, 0.5); gr.u.uGlow.value.setRGB(0.006 * k, 0.03 * k, 0.014 * k);
    const t = au.uT.value, f0 = fold * (14 * Math.sin(t * 0.13) + 7 * Math.sin(-t * 0.21) + 3.5 * Math.sin(t * 0.5)), zP = -D + f0; hTrue = h0; pP.set(0, h0, zP); al = Math.atan2(h0, -zP); be = Math.atan2(h0, d - zP);
    setLine(sA, [[0, 0.002, 0], [0, h0, zP]]); setLine(sB, [[0, 0.002, d], [0, h0, zP]]); setLine(base, [[0, 0.01, 0], [0, 0.01, d]]); pB.set(0, 6, d); glB.position.set(0, 0.5, d); stB.pos.set(0.003, 0.0015, d - 0.004); cabB.position.z = d - 0.045;
    const a = "А станц · α = " + (al * R2D).toFixed(1) + "°", b = "Б станц · β = " + (be * R2D).toFixed(1) + "°"; if (a !== tA) mA.set(tA = a); if (b !== tB) mB.set(tB = b);
  }
  function view(sec) { const d = +X.p.d, over = vw === 2; glA.visible = glB.visible = base.visible = over; mA.show(over || vw === 1); mB.show(over || vw === 0);
    if (over) S.frame({ center: [0, 70, (d - D0) / 2], w: D0 + d + 170, h: 230, dir: [1, 0.1, 0.42] }, sec);
    else { const z = vw === 1 ? d : 0, el = 0.5, k = 0.004; S.view({ pos: [0, 0.004 - Math.sin(el) * k, z + Math.cos(el) * k], target: [0, 0.004, z] }, sec); } }
  S.clock.text = () => "Тромсё, 69.6° х.ө. · " + phase();
  return {
    goal: "Туйлын туяа хэр өндөрт асдаг вэ? Хоёр станцаас туяаны доод хилийн өнцгийг хэмжиж <b>өндрийг гурвалжлан</b> олно. Электроны энергийг өөрчилж, <b>энерги их байх тусам туяа гүн нэвтэрч</b> (доод хил намсаж), өнгө нь улаан → ногоон → ягаан хөвөөтэй болдгийг тогтооно. Дэд шуургыг асааж нум хэрхэн «тэсрэхийг» ажиглана.",
    kit: ["Хойд туйлын бүсийн хоёр ажиглалтын станц (А ба Б), хооронд нь d суурь", "Теодолит: туяаны доод хилийн өндрийн өнцөг (±0.15°)", "Соронзон мандлаас орж ирэх электроны багц (энерги, урсгал тохируулна)", "Агаар мандлын нягтын стандарт загвар (USSA-1976)"],
    theory: "Соронзон мандлын электронууд орны шугам дагаж уруудан агаар мандлын атомыг мөргөж өдөөнө. Электрон замдаа <b>R(E) ≈ 5.4×10⁻⁶·E<sup>1.67</sup> г/см²</b> (E — кэВ) бодис туулаад зогсдог тул энерги их бол илүү гүн нэвтэрнэ: 1 кэВ → ≈ 150 км, 10 кэВ → ≈ 100 км.<br><b>Гурвалжлах:</b> А станцаас α, түүнээс d зайд орших Б станцаас β өнцгөөр харагдвал <b>h = d·tg α·tg β / (tg α − tg β)</b>.<br><b>Өнгө:</b> хүчилтөрөгчийн атомын 557.7 нм ногоон шугам 100–200 км-т давамгай; 630 нм улаан шугамын өдөөгдсөн төлөв 110 с амьдардаг тул зөвхөн сийрэг (> 200 км) давхаргад гэрэлтэнэ; 100 км-ээс доош азотын молекулын ягаан, хөх зурвас гарна.<br><b>Дэд шуурга:</b> соронзон сүүлд хуримтлагдсан энерги гэнэт чөлөөлөгдөхөд нум хэдхэн минутад 5–10 дахин тодорч, атираатаж, туйл руу тэлнэ.",
    safety: "Газрыг хавтгай гэж авсан (150 км-т муруйлтын засвар ≈ 1.8 км). Хөшигийг нимгэн хавтгай гэрэлтэгч гадаргаар зурсан; бодит туяа эзэлхүүнтэй. Дэд шуургын явцыг хэдэн арван секундэд шахсан (бодитоор 30–60 мин). Энергийн спектрийг нэг утгаар төлөөлүүлсэн.",
    steps: ["А станцаас хойд тэнгэр дэх туяаг ажигла: доод хил тод, дээшээ туяа болж сунана.", "«Өндрийг гурвалжлан хэмжих» дарж α, β, тооцсон h-г бүртгэ.", "«Станц солих» товчоор Б станц, дараа нь хажуугийн харагдац руу шилжиж гурвалжныг хар.", "Электроны энергийг 1, 3, 10, 25 кэВ болгож тус бүрд хэмж — өндөр ба өнгө хэрхэн өөрчлөгдөв?", "Суурийг 20 км болгож хэмжилтийн алдаа яагаад өсдгийг тайлбарла.", "«Дэд шуурга эхлүүлэх» дарж тэсрэлтийн үед дахин хэмж."],
    params: [
      { k: "E", n: "Электроны энерги", u: "кэВ", min: 0.5, max: 30, step: 0.5, v: 5 },
      { k: "Q", n: "Энергийн урсгал", u: "мВт/м²", min: 1, max: 60, step: 1, v: 8 },
      { k: "d", n: "Суурийн урт А–Б", u: "км", min: 20, max: 200, step: 10, v: 100 },
    ],
    actions: [{ k: "rec", n: "Өндрийг гурвалжлан хэмжих", pri: true, icon: "plus" }, { k: "sub", n: "Дэд шуурга эхлүүлэх", icon: "zap" }, { k: "view", n: "Станц солих: А → Б → хажуугаас", icon: "eye" }],
    chart: { x: "Электроны энерги E, кэВ", y: "Доод хилийн өндөр h, км", type: "scatter", xr: [0, 70], yr: [70, 200], series: [{ n: "Гурвалжилсан өндөр", c: "#16a34a" }] },
    cols: ["E, кэВ", "d, км", "α (А), °", "β (Б), °", "h (гурвалжилсан), км", "h (загвар), км", "Өнгө"],
    reset() { tr = 0; sub = -1; vw = 0; n = 0; es = new Set(); subs = 0; upd(); view(0); S.card(null); X.act("sub", { disabled: false }); },
    onParam(k) { upd(); if (k === "d" && vw === 1) view(0.6); if (k === "E") X.step(3); if (k === "d" && +X.p.d <= 30) X.step(4); S.V.wake(); },
    onAction(k) {
      if (k === "view") { vw = (vw + 1) % 3; view(0.9); X.step(2); return; }
      if (k === "sub") { if (sub >= 0) return; sub = 0; subs++; X.act("sub", { disabled: true }); X.step(5); return; }
      const d = +X.p.d, a = al + 0.15 * D2R * SP.gauss(rnd), b = be + 0.15 * D2R * SP.gauss(rnd), ta = Math.tan(a), tb = Math.tan(b), h = ta - tb > 1e-4 ? (d * ta * tb) / (ta - tb) : NaN, E = Ee();
      n++; es.add(Math.round(E)); X.row([+E.toFixed(1), d, +(a * R2D).toFixed(2), +(b * R2D).toFixed(2), Number.isFinite(h) ? +h.toFixed(1) : "—", +hTrue.toFixed(1), colName(hTrue)]); if (Number.isFinite(h)) X.plot(0, +E.toFixed(1), clamp(+h.toFixed(1), 70, 200)); X.step(1);
      if (n >= 4 && es.size >= 3) X.result("<b>Энерги өсөхөд доод хил намсана:</b> ≈ 1 кэВ-ийн зөөлөн электрон 150 км орчимд зогсож улаан (630 нм) өндөр туяа өгдөг бол 5–10 кэВ-ийнх 100–110 км хүрч тод ногоон (557.7 нм) нум үүсгэнэ; 20 кэВ-ээс дээш бол 95 км-ээс доош нэвтэрч азотын ягаан хөвөө гарна. Агаар мандлын нягт өндөр буурах тутам экспоненциалаар өсдөг тул энерги 10 дахин өсөхөд гүн ердөө ~45 км-ээр л нэмэгдэнэ. Суурь богино бол tg α − tg β бага болж, өнцгийн 0.15°-ын алдаа өндрийг хэдэн км-ээр хазайлгана.");
    },
    tick(dt) { tr += dt; if (sub >= 0) { sub += dt; if (sub > 34) { sub = -1; X.act("sub", { disabled: false }); } } upd(); if (tr > 4) X.step(0); },
    read() { const Q = Qe(), kR = 1.0 * Q; return [["Үе шат", phase()], ["Электроны энерги", Ee().toFixed(1), "кэВ"], ["Гэрэлтэлт (557.7 нм)", fmt.num(kR, 2), "кР"], ["IBC анги", kR < 3 ? "I (Сүүн зам шиг)" : kR < 30 ? "II (сарны гэрэлт үүл шиг)" : kR < 300 ? "III (тод)" : "IV (сүүдэр тусгана)"], ["α (А станц)", (al * R2D).toFixed(1), "°"], ["β (Б станц)", (be * R2D).toFixed(1), "°"]]; },
    busy: () => sub >= 0,
    snap: () => ({ sub, vw, tr }), load(s) { if (Number.isFinite(s.sub)) sub = clamp(s.sub, -1, 34); if (Number.isFinite(s.tr)) tr = s.tr; if ([0, 1, 2].includes(s.vw) && s.vw !== vw) { vw = s.vw; view(0); } upd(); },
  };
} };

/* ======================= m06 — Супернова дэлбэрэлт: гэрлийн муруй ба цацраг идэвхт сүүл =======================
   ⁵⁶Ni → ⁵⁶Co → ⁵⁶Fe: τ(Ni) = 8.8 хоног, τ(Co) = 111.3 хоног (t½ = 77.2 хоног); энерги ялгарал ε(Ni) = 6.45×10⁴³, ε(Co) = 1.45×10⁴³ эрг/с нэг M☉ тутамд (Nadyozhin 1994).
   II-P: цохилтын долгионы гаралт (T ~ 10⁵ K, хэдэн цаг) → тэгш үе ≈ 100 хоног (L ≈ 1.2×10⁴² эрг/с, T ≈ 5500 K — устөрөгчийн рекомбинаци) → ⁵⁶Co-ийн сүүл.
   Ia: Арнеттийн дүрэм — оргил дээр L ≈ тухайн агшны задралын чадал; хожуу үед γ-цацраг алдагдана (гүнийн хугацаа t₀ ≈ 35 хоног). Параметрчилсэн ойролцоо загвар. */
const SN = { Ls: 3.828e33, AUkm: 1.495979e8, sig: 5.670374e-8 };
function snDecay(t, ni) { return ni * (6.45e43 * Math.exp(-t / 8.8) + 1.45e43 * (Math.exp(-t / 111.3) - Math.exp(-t / 8.8))); }
function snLum(type, t, ni) { // эрг/с; t — дэлбэрэлтээс хойших хоног
  if (t <= 0) return type === "Ia" ? 0.01 * SN.Ls : 1.0e5 * SN.Ls;
  if (type === "Ia") { const dep = 0.035 + 0.965 * (1 - Math.exp(-((35 / t) ** 2))); return snDecay(t, ni) * dep * (1 - Math.exp(-((t / 11) ** 2))) + 0.01 * SN.Ls; }
  const tp = 100, s = 1 / (1 + Math.exp(-(t - tp) / 4)); return 3e44 * Math.exp(-t / 0.15) + 8e42 * Math.exp(-t / 6) + 1.2e42 * (1 - 0.25 * Math.min(t / tp, 1)) * (1 - s) + snDecay(t, ni) * s;
}
function snPhot(type, t, ni, out) { // фотосферийн радиус (а.н.), температур (K), хаягдлын гадна радиус (а.н.)
  const Lw = snLum(type, t, ni) * 1e-7, R0 = type === "Ia" ? 0.00005 : 2.33, v0 = type === "Ia" ? 10000 : 6000, Tf = type === "Ia" ? 6000 : 5500, tt = Math.max(t, 0);
  const Rfree = R0 + (v0 * 86400 * tt) / SN.AUkm, Rrec = Math.sqrt(Lw / (4 * PI * SN.sig * Tf ** 4)) / (SN.AUkm * 1e3), R = t <= 0 ? R0 : Math.max(Math.min(Rfree, Rrec), R0 * 0.02);
  out.R = R; out.T = t <= 0 ? (type === "Ia" ? 25000 : 3500) : Math.pow(Lw / (4 * PI * SN.sig * (R * SN.AUkm * 1e3) ** 2), 0.25); out.Rej = R0 + ((type === "Ia" ? 22000 : 10000) * 86400 * tt) / SN.AUkm; return out;
}
// Аварга одны гадарга (kit-ийн FS_STAR-ыг орлуулна): Бетельгейзе маягийн цөөн тооны асар том конвекцийн эс, бараан хүйтэн суваг, хүчтэй ирмэгийн харанхуйлал.
// uConv: 1 — улаан хэт аварга, ≈ 0.25 — тэлж буй галт бөмбөлгийн фотосфер (бараг жигд)
const VS_SURF = "varying vec3 vN; varying vec3 vP; varying vec3 vO; void main(){ vO = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }";
const FS_GIANT = `uniform vec3 uCol; uniform float uTime; uniform float uGain; uniform float uLimb; uniform float uConv; varying vec3 vN; varying vec3 vP; varying vec3 vO;
${SP.GLSL.NOISE}
vec2 wcell(vec3 p){ vec3 i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(float(x), float(y), float(z)); vec3 c = i + g; vec3 hh = vec3(h31(c), h31(c + 17.3), h31(c + 41.7));
    hh = 0.5 + 0.42 * sin(uTime * 0.05 * (0.5 + hh.yzx) + 6.2831 * hh); vec3 r = g + hh - f; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
  return vec2(sqrt(d1), sqrt(d2)); }
void main(){ vec3 o = normalize(vO); float mu = max(dot(normalize(vN), normalize(-vP)), 0.0);
  vec3 q = o * 1.7 + 0.85 * (vec3(fbm(o * 2.3 + 3.0), fbm(o * 2.3 + 17.0), fbm(o * 2.3 + 41.0)) - 0.5);
  vec2 w = wcell(q); float cell = smoothstep(0.0, 0.6, w.y - w.x) * (1.0 - 0.35 * w.x);
  float mid = fbm(o * 6.0 + vec3(uTime * 0.01, 0.0, 5.0)), fine = fbm(o * 30.0 - vec3(0.0, uTime * 0.02, 0.0));
  float Tm = clamp(0.24 + 0.52 * cell + 0.55 * (mid - 0.5) + 0.26 * (fine - 0.5), 0.0, 1.0);
  float k = mix(1.0, 0.42 + 0.9 * Tm, uConv); vec3 tint = mix(vec3(1.0), mix(vec3(0.8, 0.42, 0.22), vec3(1.08, 0.94, 0.72), smoothstep(0.15, 0.9, Tm)), uConv);
  float lim = uLimb * mix(0.4, 1.0, uConv), ld = 1.0 - lim * (1.0 - pow(mu, 0.6)); vec3 col = uCol * k * tint * ld; col = mix(col, col * vec3(1.0, 0.6, 0.36), (1.0 - mu) * 0.6 * lim);
  gl_FragColor = vec4(col * uGain * (1.0 - 0.5 * uConv), 1.0);${SP.GLSL.END}}`;
function giantSurf(S, star, conv) {
  const u = { uCol: star.u.uCol, uTime: star.u.uTime, uGain: star.u.uGain, uLimb: star.u.uLimb || { value: 0.6 }, uConv: { value: conv } }, old = star.mesh.material;
  star.mesh.material = new S.T.ShaderMaterial({ vertexShader: VS_SURF, fragmentShader: FS_GIANT, uniforms: u, defines: { OCT: S.lo ? 3 : 4 } }); S.onDispose(() => { try { old.dispose(); } catch {} }); return u;
}
MODES.m06 = { title: "Супернова дэлбэрэлт", scene: { unit: C.AU, clock: { show: true, rate: 0 }, sky: { mw: 0.6 }, ambient: 0.02, bloom: 0.8 }, make(S, X) {
  const T = S.T, NPF = S.lo ? 170 : 420, rnd = SP.rng(1987), ph = {};
  const star = S.star({ k: "sn", n: "Улаан хэт аварга", r: 2.33, temp: 3400, gain: 1.6, spots: 0.12, corona: { size: 2.4, k: 0.35, rays: 0.3 } });
  const comp = S.star({ k: "comp", n: "Хамтрагч улаан аварга", r: 0.35, pos: [1.5, 0, 0], temp: 3900, light: false, gain: 1.1, corona: false });
  const gsu = giantSurf(S, star, 1); giantSurf(S, comp, 0.85);
  const flash = S.glow(star, { size: 10, color: "#cfe0ff", k: 0, fall: 2.2 });
  const dirs = [], fr = []; for (let i = 0; i < NPF; i++) { const u = rnd() * 2 - 1, a = rnd() * TAU, s = Math.sqrt(1 - u * u); dirs.push([s * Math.cos(a), u, s * Math.sin(a)]); fr.push(0.55 + 0.45 * Math.pow(rnd(), 0.6)); }
  const pf = S.puffs({ n: NPF, seed: 87, gain: S.lo ? 0.42 : 0.24, at: (i) => ({ p: [0, 0, 0], s: 0.01, c: [1, 0.6, 0.3], a: 0 }) });
  const RING_R = [5.2, 30, 120, 600], rings = [[5.2, "Бархасбадийн тойрог замын хэмжээ · 5.2 а.н."], [30, "Далайн вангийн тойрог замын хэмжээ · 30 а.н."], [120, "Гелиопаузын зай · 120 а.н."], [600, "600 а.н."]].map(([r, n]) => { S.circle(r, { color: "#7f9cc4", opacity: 0.5, n: 160 }); return S.mark(new T.Vector3(r * 0.72, 0, r * 0.7), n, { color: "#9fb8e0" }); });
  let t = -1, type = "II", n = 0, lastPlot = -9, recs = [], Lnow = 1, tc = [0, 0, 0];
  const ni = () => clamp(+X.p.ni || 0.07, 0.01, 1.2), dMpc = () => +X.p.d || 10;
  const Mabs = (Lv) => 4.74 - 2.5 * lg(Lv / SN.Ls), mapp = (Lv) => Mabs(Lv) + 25 + 5 * lg(dMpc());
  const phase = () => (t < 0 ? (type === "Ia" ? "цагаан одой бодис хуримтлуулж байна" : "улаан хэт аварга (дэлбэрэхийн өмнө)") : type === "Ia" ? (t < 14 ? "гэрэлтэлт өсөж байна" : t < 25 ? "оргил үе" : t < 60 ? "уналт" : "сүүл: γ-цацраг алдагдаж байна") : t < 0.6 ? "цохилтын долгион гадаргад гарав" : t < 18 ? "халуун бөмбөлөг тэлж, хөрч байна" : t < 100 ? "тэгш үе (устөрөгчийн рекомбинаци)" : t < 118 ? "тэгш үе дуусав" : "цацраг идэвхт сүүл (⁵⁶Co → ⁵⁶Fe)");
  function draw() {
    snPhot(type, t, ni(), ph); Lnow = snLum(type, t, ni()); const R = type === "Ia" && t <= 0 ? 0.02 : Math.max(ph.R, 0.012); star.setR(R); star.setTemp(clamp(ph.T, 2500, 40000));
    const lk = clamp((lg(Lnow / SN.Ls) - 5) / 6, 0, 1); flash.material.uniforms.uSize.value = R * (3 + 5 * lk); flash.material.uniforms.uK.value = t <= 0 ? 0 : (S.lo ? 0.22 : 0.5) * lk * lk * (0.3 + 3.2 * Math.exp(-Math.max(t, 0) / 0.4));
    const c = SP.tempRGB(clamp(ph.T, 3000, 30000)); flash.material.uniforms.uCol.value.setRGB(c[0], c[1], c[2]); star.u.uGain.value = t <= 0 ? 1.6 : 0.95 + 0.45 * lk; if (star.u.uLimb) star.u.uLimb.value = t <= 0 ? 0.6 : 0.9; gsu.uConv.value = t <= 0 ? (type === "Ia" ? 0.12 : 1) : 0.26;
    const Rej = ph.Rej, on = t > 0.02, age = clamp(t / 140, 0, 1), fadeA = on ? clamp(0.5 - 0.3 * age, 0.12, 0.5) * clamp(t / 1.5, 0, 1) : 0;
    for (let i = 0; i < NPF; i++) { const f = fr[i], d = dirs[i], rr = Rej * f, hot = clamp(1 - t / 25, 0, 1) * (1 - f * 0.5);
      tc[0] = 1.0; tc[1] = lerp(type === "Ia" ? 0.42 : 0.28, 0.85, hot); tc[2] = lerp(type === "Ia" ? 0.2 : 0.16, 0.8, hot); pf.set(i, { p: [d[0] * rr, d[1] * rr, d[2] * rr], s: Math.max(Rej * (0.075 + 0.08 * f), 0.02), c: tc, a: fadeA * (0.5 + 0.5 * f) * (type === "Ia" ? 0.7 : 1) }); }
    pf.commit(); comp.show(type === "Ia" && t < 0.3);
  }
  function cam(sec) { const w = t <= 0 ? (type === "Ia" ? 5.5 : 20) : Math.max(type === "Ia" ? 5.5 : 20, ph.Rej * 2.9), d = S.fit(w, w * 0.62), k = d / Math.hypot(0.32, 0.3, 1); S.view({ pos: [0.32 * k, 0.3 * k, k], target: [type === "Ia" && t <= 0 ? 0.6 : 0, 0, 0] }, sec, t > 0); rings.forEach((m, i) => m.show(RING_R[i] > w * 0.09 && RING_R[i] < w * 0.62 && RING_R[i] > ph.R * 1.25)); }
  function setType() { type = X.p.type === "Ia" ? "Ia" : "II"; S.rename(star, type === "Ia" ? "Цагаан одой (томруулсан)" : t > 0 ? "Супернова" : "Улаан хэт аварга"); t = -1; n = 0; recs = []; lastPlot = -9; X.plotClear(); draw(); cam(0); card(); X.act("boom", { n: "Дэлбэлэх" }); }
  function card() { S.card(type === "Ia" ? "<h5>Ia төрөл — цагаан одойн дулаан цөмийн дэлбэрэлт</h5><table>" + row2("Эх биет", "C–O цагаан одой, ≈ 1.4 M☉") + row2("Хаягдлын хурд", "≈ 10 000–22 000 км/с") + row2("⁵⁶Ni", "≈ 0.6 M☉ (0.1–1.0)") + row2("Үлдэгдэл", "үлдэхгүй") + "</table><small>Цагаан одойг харагдуулахын тулд ≈ 400 дахин томруулсан.</small>"
    : "<h5>II-P төрөл — цөм нурсан аварга од</h5><table>" + row2("Эх биет", "улаан хэт аварга, 15 M☉, 500 R☉") + row2("Хаягдлын хурд", "≈ 6 000–10 000 км/с") + row2("⁵⁶Ni", "≈ 0.07 M☉ (0.01–0.3)") + row2("Үлдэгдэл", "нейтрон од") + "</table><small>Цагиргууд — Нарны аймгийн хэмжээний харьцуулалт.</small>"); }
  S.clock.text = () => (t < 0 ? "Дэлбэрэлтийн өмнө" : "Дэлбэрэлтээс хойш " + (t < 2 ? (t * 24).toFixed(1) + " цаг" : t.toFixed(0) + " хоног")) + " · " + phase();
  return {
    goal: "Одыг дэлбэлж, <b>гэрлийн муруйг</b> өөрөө хэмжинэ: цохилтын долгионы гялбаа, тэлж буй галт бөмбөлөг, тэгш үе, эцэст нь <b>цацраг идэвхт сүүл</b>. Сүүлийн налуугаас <b>⁵⁶Co-ийн хагас задралын үе</b>-ийг, гэрэлтэлтээс дэлбэрэлтэд нийлэгжсэн <b>⁵⁶Ni-ийн массыг</b> тодорхойлно — супернова хүнд элементийг яг үйлдвэрлэж байгаагийн шууд баталгаа.",
    kit: ["Эх од: 15 M☉ улаан хэт аварга (II-P) эсвэл 1.4 M☉ цагаан одой (Ia)", "Болометр фотометр (алдаа ±0.03 хэмжээ), зайн тохируулга", "Фотосферийн радиус, температур хэмжигч (спектрээс)", "Нарны аймгийн хэмжээний жишиг цагиргууд"],
    theory: "<b>II-P:</b> төмрийн цөм нурж нейтрон од болоход гарсан цохилтын долгион одыг ≈ 10⁵¹ эрг энергиэр задална. Бүрхүүл 6 000–10 000 км/с хурдаар тэлж, устөрөгч 5500 K-д рекомбинацлах хүртэл гэрэлтэлт бараг тогтмол (≈ 100 хоногийн <b>тэгш үе</b>).<br><b>Ia:</b> цагаан одой Чандрасекарын хязгаарт (1.4 M☉) хүрч бүхлээрээ дулаан цөмийн урвалаар шатна; оргил гэрэлтэлт ⁵⁶Ni-ийн массаар тодорхойлогдоно.<br><b>Сүүл:</b> ⁵⁶Ni (t½ = 6.1 хоног) → ⁵⁶Co (t½ = 77.2 хоног) → ⁵⁶Fe. Задралын энерги бүрэн шингэвэл <b>L = 1.45×10⁴³·(M<sub>Ni</sub>/M☉)·e<sup>−t/111.3</sup> эрг/с</b> — lg L хугацаанаас шугаман буурна: 100 хоногт 0.98 хэмжээ.<br>Хоёр хэмжилтээс: <b>t½ = ln 2·(t₂ − t₁) / ln(L₁/L₂)</b>.<br>Хэмжээ: M = 4.74 − 2.5 lg(L/L☉), m = M + 5 lg(d/10 пк).",
    safety: "Гэрлийн муруйг параметрчилсэн томьёогоор ойролцоолсон (бодит супернова бүр өөр). Эхний 2 хоногт цагийн хурдыг автоматаар удаашруулж цохилтын долгионы гялбааг харуулна. Хаягдлын үүлний тод байдлыг харагдуулахын тулд өсгөсөн. Ia-ийн цагаан одой, хамтрагчийн зайг томруулсан.",
    steps: ["Дэлбэрэхийн өмнөх одыг хэмжиж бүртгэ (жишиг).", "«Дэлбэлэх» дарж гялбаа, тэлэлтийг ажигла: галт бөмбөлөг Далайн вангийн тойрог замыг хэдэн хоногт давах вэ?", "Тэгш үед 2–3 удаа, 125 хоногоос хойш сүүл дээр 20–30 хоногийн зайтай 3-аас доошгүй удаа (эхний ба сүүлийн хэмжилтийн зай ≥ 40 хоног) «Хэмжилт бүртгэх» дар.", "Үр дүнд гарах t½-ийг ⁵⁶Co-ийн 77.2 хоногтой харьцуул.", "⁵⁶Ni-ийн массыг өөрчилж сүүлийн түвшин хэрхэн шилжихийг хар.", "Ia төрлийг сонгож давт: оргил хэд дахин тод вэ, сүүл яагаад илүү огцом унадаг вэ?"],
    params: [
      { k: "type", n: "Суперновагийн төрөл", opts: [["II", "II-P — аварга одны цөм нурах"], ["Ia", "Ia — цагаан одойн дэлбэрэлт"]], v: "II" },
      { k: "ni", n: "Нийлэгжсэн ⁵⁶Ni-ийн масс", u: "M☉", min: 0.02, max: 1, step: 0.01, v: 0.07 },
      { k: "d", n: "Галактик хүртэлх зай", opts: [[10, "10 Мпк"], [0.05, "50 кпк (Магелланы Их үүл)"], [100, "100 Мпк"]], v: 10 },
      { k: "speed", n: "Цагийн хурд", opts: [[5, "5 хоног/с"], [1, "1 хоног/с"], [15, "15 хоног/с"], [40, "40 хоног/с"], [0, "Зогсоох"]], v: 5 },
      { k: "follow", n: "Камер тэлэлтийг дагах", bool: true, v: true },
    ],
    actions: [{ k: "boom", n: "Дэлбэлэх", icon: "zap" }, { k: "rec", n: "Хэмжилт бүртгэх", pri: true, icon: "plus" }],
    chart: { x: "Дэлбэрэлтээс хойш, хоног", y: "lg (L / L☉)", type: "line", series: [{ n: "Гэрлийн муруй", c: "#f59e0b" }, { n: "Бүртгэсэн хэмжилт", c: "#2563eb" }] },
    cols: ["t, хоног", "m (хэмжсэн)", "M", "lg (L/L☉)", "R фотосфер, а.н.", "T, K", "Үе шат"],
    reset() { t = -1; setType(); },
    onParam(k, v) { if (k === "type") { X.setParam("ni", v === "Ia" ? 0.6 : 0.07); setType(); X.step(5); } else if (k === "ni") { draw(); if (t > 0) { X.plotClear(); lastPlot = -9; recs = []; } X.step(4); } else if (k === "follow" && v) cam(0.6); },
    onAction(k) {
      if (k === "boom") { t = 0; n = 0; recs = []; lastPlot = -9; X.plotClear(); S.rename(star, "Супернова"); X.act("boom", { n: "Дахин дэлбэлэх" }); draw(); cam(0); X.step(1); return; }
      const m = mapp(Lnow) + 0.03 * SP.gauss(rnd), M = m - 25 - 5 * lg(dMpc()), Lm = SN.Ls * Math.pow(10, (4.74 - M) / 2.5), tt = Math.max(t, -1);
      n++; X.row([t < 0 ? "өмнө" : +t.toFixed(t < 3 ? 2 : 1), +m.toFixed(2), +M.toFixed(2), +lg(Lm / SN.Ls).toFixed(3), +ph.R.toPrecision(3), Math.round(ph.T / 10) * 10, phase()]); if (t >= 0) X.plot(1, +t.toFixed(2), +lg(Lm / SN.Ls).toFixed(3)); X.step(t < 0 ? 0 : 2);
      const t0 = type === "Ia" ? 60 : 125; if (tt > t0) recs.push([tt, Lm]);
      if (recs.length >= 2) { const a = recs[0], b = recs[recs.length - 1]; if (b[0] - a[0] >= 40 && a[1] > b[1]) { const half = (Math.LN2 * (b[0] - a[0])) / Math.log(a[1] / b[1]), mNi = b[1] / (1.45e43 * Math.exp(-b[0] / 111.3)); X.step(3);
        X.result(type === "Ia" ? "<b>Сүүлийн налуугаас «хагас задралын үе» ≈ " + half.toFixed(0) + " хоног</b> — ⁵⁶Co-ийн 77.2 хоногоос богино. Шалтгаан: Ia-ийн хаягдал хөнгөн (1.4 M☉), хурдан тэлдэг тул γ-цацраг шингэлгүй гадагш алдагдана. Оргил гэрэлтэлт ≈ " + fmt.sci(snLum("Ia", 17, ni()), 2) + " эрг/с нь ⁵⁶Ni-ийн массаар (" + ni().toFixed(2) + " M☉) тодорхойлогдох тул Ia төрөл бол орчлонгийн зайг хэмжих «стандарт лаа» юм."
          : "<b>Сүүлийн налуугаас t½ ≈ " + half.toFixed(0) + " хоног</b> (⁵⁶Co: 77.2 хоног) — супернова цацраг идэвхт кобальтын задралаар гэрэлтэж байна. Гэрэлтэлтээс <b>M(⁵⁶Ni) ≈ " + mNi.toFixed(3) + " M☉</b> (тохируулсан утга " + ni().toFixed(2) + " M☉) буюу Дэлхийн массаас ≈ " + fmt.num(mNi * 333000, 2) + " дахин их никель нэг дэлбэрэлтээр нийлэгжиж, эцэстээ төмөр болно. Бидний цусан дахь төмөр ийм дэлбэрэлтээс гаралтай."); } }
    },
    tick(dt) { const sp = +X.p.speed; if (t >= 0 && sp > 0) { let rem = dt; while (rem > 1e-6) { const h = Math.min(rem, 0.02); t += h * sp * clamp(0.02 + t / 2.5, 0.02, 1); rem -= h; } draw(); if (X.p.follow !== false) cam(0);
        if (t - lastPlot >= Math.max(0.03, t * 0.02)) { lastPlot = t; X.plot(0, +t.toFixed(2), +lg(Lnow / SN.Ls).toFixed(3)); } } },
    read() { return [["Үе шат", phase()], ["Гэрэлтэлт L", fmt.sci(Lnow / SN.Ls, 3), "L☉"], ["Үнэмлэхүй хэмжээ M", Mabs(Lnow).toFixed(2)], ["Харагдах хэмжээ m", mapp(Lnow).toFixed(2)], ["Фотосферийн радиус", ph.R < 0.1 ? fmt.num(ph.R * 215, 3) + " R☉" : fmt.num(ph.R, 3) + " а.н."], ["Температур", fmt.num(Math.round(ph.T / 10) * 10, 4), "K"]]; },
    busy: () => t >= 0 && t < 3,
    snap: () => ({ t, type }), load(s) { type = X.p.type === "Ia" ? "Ia" : "II"; if (Number.isFinite(s.t)) t = clamp(s.t, -1, 5000); draw(); cam(0); },
  };
} };

/* ======================= m07 — Гамма цацрагийн тэсрэлт: нарийн тийрэлт, T90, E_iso =======================
   Урт GRB (T90 > 2 с) — коллапсар: хурдан эргэдэг Вольф–Райегийн одны цөм хар нүх болж нурахад туйлаас релятив тийрэлт (Γ ~ 100–1000) гарна; богино GRB (T90 < 2 с) — нейтрон оддын нэгдэл
   (GRB 170817A / GW170817). Импульсийн хэлбэр — огцом өсөж, экспоненциалаар унах (FRED; Norris нар 1996). Тийрэлтийн жинхэнэ энерги ≈ 10⁵¹ эрг (урт), ≈ 3×10⁴⁹ эрг (богино) — Frail нар (2001),
   Fong нар (2015)-ийн баримжаа. Детектор: үр ашигтай талбай 1000 см², дэвсгэр 6000 имп/с, фотоны дундаж энерги 200 кэВ (загварын тохируулга). d_L — дээрх lumDist. */
// m07: тийрэлтийн үргэлжилсэн гол (конус гадаргуу; харах шугамын дагуух зузаанаар гэрэлтэнэ) — хөдөлгүүрийн импульс бүр гадагш явах тод давхарга (дотоод цохилт),
// суурийн ойролцоо дахин шахалтын зангилаанууд, толгойн цохилтын долгион; FS_COC — тийрэлт одыг нэвтлэхэд хөөрөх халуун кокон (ирмэгээрээ тод бүрхүүл)
const VS_JET = "uniform float uLen; uniform float uTan; uniform float uS0; uniform float uW; varying float vS; varying float vNV; varying vec2 vXZ;\nvoid main(){ float s = position.y * uLen; float w = uTan * (s + uS0) * uW; vec4 mv = modelViewMatrix * vec4(position.x * w, s + uS0, position.z * w, 1.0); vec3 n = normalize(normalMatrix * vec3(position.x, 0.0, position.z)); vNV = abs(dot(n, normalize(-mv.xyz))); vS = s; vXZ = position.xz; gl_Position = projectionMatrix * mv; }";
const FS_JET = `uniform float uT; uniform float uLen; uniform float uV; uniform float uDur; uniform float uAft; uniform float uS0; uniform float uGain; uniform float uCore; uniform sampler2D uProf; uniform vec3 uCol;
varying float vS; varying float vNV; varying vec2 vXZ;
${SP.GLSL.NOISE}
void main(){ float u = vS / uLen; float te = uT - vS / uV;
  float act = (te < 0.0 || te > uDur) ? 0.0 : max(texture2D(uProf, vec2(clamp(te / uDur, 0.002, 0.998), 0.5)).r, 0.16);
  act = max(act * act * 1.5 + act * 0.3, uAft * 0.16);
  float knots = mix(1.0, 0.4 + 1.2 * pow(0.5 + 0.5 * cos(13.0 * log(1.0 + vS / uS0)), 2.0), exp(-u * 3.2));
  float tur = 0.55 + 0.9 * fbm(vec3(vXZ.x * 1.3, u * 26.0 - uT * uV / uLen * 26.0, vXZ.y * 1.3));
  float hq = (vS - uT * uV) / (0.028 * uLen); float hd = (uT > 0.0 && uT * uV < uLen) ? 2.4 * exp(-hq * hq) : 0.0;
  float fall = (0.35 + 0.65 * exp(-u / 0.6)) * (1.0 - smoothstep(0.86, 1.0, u)) * smoothstep(0.0, 0.015, u);
  float I = (act * knots * tur + hd) * fall * pow(vNV, uCore);
  gl_FragColor = vec4(uCol * I * uGain, 1.0);${SP.GLSL.END}}`;
const VS_COC = "uniform float uTime; varying vec3 vN; varying vec3 vP; varying vec3 vO; void main(){ vO = position; float a = atan(position.z, position.x); vec3 p = position * (1.0 + 0.16 * sin(position.y * 6.0 + uTime * 0.7) * sin(a * 3.0 + 1.0) + 0.09 * sin(position.y * 11.0 - uTime + a * 2.0)); vec4 mv = modelViewMatrix * vec4(p, 1.0); vP = mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }";
const FS_COC = `uniform vec3 uCol; uniform float uK; uniform float uTime; varying vec3 vN; varying vec3 vP; varying vec3 vO;
${SP.GLSL.NOISE}
void main(){ float nv = abs(dot(normalize(vN), normalize(-vP))); vec3 o = normalize(vO);
  float n = fbm(o * 3.2 + vec3(0.0, -uTime * 0.35, 0.0)), n2 = fbm(o * 9.0 + vec3(2.0, -uTime * 0.6, 0.0));
  float I = pow(nv, 1.6) * (0.2 + 1.4 * n) * (0.55 + 0.9 * n2) * (1.0 - 0.8 * smoothstep(-0.8, 1.0, o.y));
  gl_FragColor = vec4(mix(uCol, vec3(1.0, 0.82, 0.6), n * n2) * I * uK, 1.0);${SP.GLSL.END}}`;
MODES.m07 = { title: "Гамма цацрагийн тэсрэлт", scene: { unit: C.Rsun || 6.957e8, clock: { show: true, rate: 0 }, sky: { mw: 0.6 }, ambient: 0.03, bloom: 0.9 }, make(S, X) {
  const T = S.T, NJ = S.lo ? 2600 : 7000, CU = 299792458 / 6.957e8, NB = 200, AEFF = 1000, BG = 6000, EPH = 3.2e-7, MPC = 3.0857e24;
  const wr = S.star({ k: "wr", n: "Вольф–Райегийн од (≈ 1.6 R☉)", r: 1.6, temp: 36000, gain: 1.1, spots: 0.15, corona: { size: 2.6, k: 0.3, rays: 0.4 } });
  const ns1 = S.star({ k: "ns1", n: "Нейтрон од A", r: 0.16, temp: 30000, light: false, gain: 1.4, corona: false }), ns2 = S.star({ k: "ns2", n: "Нейтрон од B", r: 0.14, temp: 26000, light: false, gain: 1.4, corona: false });
  const kn = S.star({ k: "kn", n: "Нэгдлийн үлдэгдэл (килонова)", r: 0.3, temp: 9000, light: false, gain: 1.2, corona: false });
  // тийрэлтийн бөөмс: байрлалыг шейдерт тооцно — s зайд байгаа бөөм te = t − s/v агшинд гарсан тул хөдөлгүүрийн импульс гадагш «давхарга» болж явна
  const aD = new Float32Array(NJ * 3), aPh = new Float32Array(NJ * 2), rnd = SP.rng(970508);
  for (let i = 0; i < NJ; i++) { const rr = Math.sqrt(rnd()), an = rnd() * TAU; aD[i * 3] = rr * Math.cos(an); aD[i * 3 + 1] = rr * Math.sin(an); aD[i * 3 + 2] = i % 2 ? 1 : -1; aPh[i * 2] = rnd(); aPh[i * 2 + 1] = 0.6 + rnd() * 0.9; }
  const prof = new Uint8Array(256 * 4), ptx = new T.DataTexture(prof, 256, 1, T.RGBAFormat); ptx.minFilter = ptx.magFilter = T.LinearFilter; ptx.needsUpdate = true;
  const jg = new T.BufferGeometry(); jg.setAttribute("position", new T.BufferAttribute(new Float32Array(NJ * 3), 3)); jg.setAttribute("aD", new T.BufferAttribute(aD, 3)); jg.setAttribute("aPh", new T.BufferAttribute(aPh, 2));
  const ju = { uT: { value: -1 }, uLen: { value: 16 }, uTan: { value: 0.1 }, uV: { value: CU }, uS0: { value: 1.5 }, uDur: { value: 36 }, uProf: { value: ptx }, uPx: { value: 800 }, uGain: { value: S.lo ? 0.3 : 0.55 }, uSz: { value: 0.22 }, uAft: { value: 0 } };
  const jets = new T.Points(jg, new T.ShaderMaterial({ uniforms: ju, transparent: true, blending: T.AdditiveBlending, depthWrite: false,
    vertexShader: "attribute vec3 aD; attribute vec2 aPh; uniform float uT; uniform float uLen; uniform float uTan; uniform float uV; uniform float uS0; uniform float uDur; uniform sampler2D uProf; uniform float uPx; uniform float uSz; uniform float uAft; varying float vI; varying float vC;\nvoid main(){ float s = fract(aPh.x + uT * uV / uLen) * uLen; float te = uT - s / uV; float act = (te < 0.0 || te > uDur) ? 0.0 : max(texture2D(uProf, vec2(clamp(te / uDur, 0.002, 0.998), 0.5)).r, 0.14); act = max(act, uAft * 0.12);\n float w = uTan * (s + uS0); vec3 p = vec3(aD.x * w, (s + uS0) * aD.z, aD.y * w); vec4 mv = modelViewMatrix * vec4(p, 1.0); float core = 1.0 - 0.6 * dot(aD.xy, aD.xy); vI = act * core * (0.35 + 0.65 * exp(-s / (uLen * 0.6))) * (1.0 - smoothstep(0.86, 1.0, s / uLen)); vC = core;\n gl_PointSize = clamp(uSz * aPh.y * (0.7 + 0.6 * s / uLen) * uPx / max(-mv.z, 1e-4), 3.0, 72.0); gl_Position = projectionMatrix * mv; if (vI < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }",
    fragmentShader: "uniform float uGain; varying float vI; varying float vC;\nvoid main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float f = max(1.0 - dot(q, q), 0.0); vec3 col = mix(vec3(0.45, 0.35, 1.0), vec3(0.75, 0.9, 1.0), vC); gl_FragColor = vec4(col * f * f * vI * uGain, 1.0);" + SP.GLSL.END + "}" }));
  jets.frustumCulled = false; jets.renderOrder = 7; S.root.add(jets);
  // тийрэлтийн гол (гадна бүрхүүл + тод цөм) ба кокон — дээрх VS_JET / FS_JET / FS_COC
  { const jcg = new T.CylinderGeometry(1, 1, 1, 40, 56, true); jcg.translate(0, 0.5, 0);
    const jetMat = (w, core, col, gain) => new T.ShaderMaterial({ uniforms: { uT: ju.uT, uLen: ju.uLen, uTan: ju.uTan, uV: ju.uV, uS0: ju.uS0, uDur: ju.uDur, uProf: ju.uProf, uAft: ju.uAft, uW: { value: w }, uCore: { value: core }, uCol: { value: new T.Vector3(col[0], col[1], col[2]) }, uGain: { value: gain } },
      vertexShader: VS_JET, fragmentShader: FS_JET, defines: { OCT: 3 }, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
    for (const mt of [jetMat(2.3, 2.4, [0.36, 0.28, 0.9], 0.13), jetMat(1, 1.5, [0.46, 0.34, 1.0], 0.42), jetMat(0.42, 0.9, [0.72, 0.88, 1.0], 0.75)]) for (const sg of [1, -1]) { const c = new T.Mesh(jcg, mt); c.scale.y = sg; c.frustumCulled = false; c.renderOrder = 7; S.root.add(c); }
    const cocU = { uCol: { value: new T.Vector3(1.0, 0.5, 0.26) }, uK: { value: 0 }, uTime: { value: 0 } }, csg = new T.SphereGeometry(1, 40, 28);
    const cocM = new T.ShaderMaterial({ uniforms: cocU, vertexShader: VS_COC, fragmentShader: FS_COC, defines: { OCT: 3 }, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
    const cocs = [1, -1].map((sg) => { const ms = new T.Mesh(csg, cocM); ms.frustumCulled = false; ms.renderOrder = 6; ms.visible = false; ms.userData.sg = sg; S.root.add(ms); return ms; });
    S.anim(() => { const tt = ju.uT.value, Lj = ju.uLen.value, s0 = ju.uS0.value, on = (st === "burst" || st === "after") && tt > 0, lc = on ? clamp(0.42 * ju.uV.value * tt, 0.01, 0.46 * Lj) : 0;
      cocU.uK.value = on ? (S.lo ? 0.34 : 0.24) * clamp(lc / (0.06 * Lj), 0, 1) * (st === "after" ? ju.uAft.value : 1) : 0; cocU.uTime.value = tReal;
      for (const ms of cocs) { ms.visible = cocU.uK.value > 0.003; if (!ms.visible) continue; const a = 0.26 * lc + 0.55 * s0, sg = ms.userData.sg; ms.scale.set(a, sg * (lc * 0.5 + s0 * 0.3), a); ms.position.set(0, sg * (s0 * 0.75 + lc * 0.5), 0); } }); }
  S.onRender((c, r) => { ju.uPx.value = S.F.px * (r?.getPixelRatio ? r.getPixelRatio() : 1); });
  const cone = S.line(Array.from({ length: 16 }, () => [0, 0, 0]), { color: "#a78bfa", opacity: 0.45, segments: true }), obsLn = S.line([[0, 0, 0], [0, 1, 0]], { color: "#4ade80", opacity: 0.85 });
  const pObs = new T.Vector3(0, 20, 0), mObs = S.mark(() => pObs, "Дэлхий рүү", { color: "#86efac" }), pJet = new T.Vector3(0, 14, 0), mJet = S.mark(() => pJet, "Тийрэлт", { color: "#c4b5fd" });
  const bh = S.glow([0, 0, 0], { size: 3, color: "#bcd0ff", k: 0, fall: 2.4 });
  let type = "long", st = "idle", pre = 0, tb = 0, burstNo = 0, pulses = [], Tdur = 36, bins = new Float32Array(NB), binI = -1, want = false, res = null, nRows = 0, rate = BG, tReal = 0, lastBin = -1, brng = SP.rng(1);
  const thj = () => +X.p.thj * D2R, thv = () => +X.p.thv * D2R, zz = () => +X.p.z || 1;
  const vis = () => { const d = (thv() - thj()) * R2D; return d <= 0 ? 1 : Math.exp(-((d / 0.6) ** 2)); };
  const Etrue = () => (type === "long" ? 1e51 : 3e49), Eiso = () => Etrue() / (1 - Math.cos(thj()));
  const tScale = () => (Tdur * 1.25) / 7.5;                                   // үзүүлэнгийн 1 с = эх үүсвэрийн хэдэн секунд
  const engine = (t) => { let s = 0; for (const p of pulses) { const x = t - p.tp; s += p.A * (x < 0 ? Math.exp(-((x / p.tr) ** 2)) : Math.exp(-x / p.td)); } return s; };
  function newBurst() {
    burstNo++; brng = SP.rng(4242 + burstNo * 7919 + (type === "long" ? 0 : 500)); const r = brng; pulses = [];
    if (type === "long") { Tdur = 24 + r() * 26; const K = 5 + Math.floor(r() * 6); for (let i = 0; i < K; i++) pulses.push({ tp: Tdur * (0.04 + 0.72 * r()), tr: 0.25 + r() * 0.9, td: 1 + r() * 3.5, A: 0.35 + r() }); }
    else { Tdur = 0.25 + r() * 0.55; const K = 1 + Math.floor(r() * 3); for (let i = 0; i < K; i++) pulses.push({ tp: Tdur * (0.06 + 0.5 * r()), tr: 0.008 + r() * 0.02, td: 0.03 + r() * 0.1, A: 0.4 + r() }); }
    let mx = 1e-9, sum = 0; const N = 2000, dtt = Tdur / N; for (let i = 0; i < N; i++) { const v = engine((i + 0.5) * dtt); mx = Math.max(mx, v); sum += v * dtt; } for (const p of pulses) { p.A /= mx; } sum /= mx;
    for (let i = 0; i < 256; i++) { const v = engine(((i + 0.5) / 256) * Tdur); prof[i * 4] = prof[i * 4 + 1] = prof[i * 4 + 2] = Math.round(clamp(v, 0, 1) * 255); prof[i * 4 + 3] = 255; } ptx.needsUpdate = true;
    bins.fill(0); binI = -1; lastBin = -1; res = null; X.plotClear(); geo(); return sum;                    // sum = ∫I dt (оргил = 1 үед) → оргил урсгалыг флюенсээс тооцно
  }
  let integ = 1;
  function geo() { const tj = Math.tan(thj()), Lj = type === "long" ? CU * Tdur * 1.25 : 16, s0 = type === "long" ? 1.5 : 0.35; ju.uLen.value = Lj; ju.uTan.value = tj; ju.uS0.value = s0; ju.uDur.value = Tdur; ju.uV.value = type === "long" ? CU : Lj / (Tdur * 1.25); ju.uSz.value = Lj * 0.02;
    const pts = [], Lc = Lj + s0; for (const sg of [1, -1]) for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) pts.push([0, 0, 0], [x * tj * Lc, sg * Lc, z * tj * Lc]); setLine(cone, pts);
    const tv = thv(), on = vis() > 0.5; setLine(obsLn, [[0, 0, 0], [Math.sin(tv) * Lc * 1.15, Math.cos(tv) * Lc * 1.15, 0]]); obsLn.material.color.set(on ? "#4ade80" : "#94a3b8"); pObs.set(Math.sin(tv) * Lc * 1.0, Math.cos(tv) * Lc * 1.0, 0); pJet.set(-tj * Lc * 0.6 - Lc * 0.05, Lc * 0.62, 0);
    mObs.set(on ? "Дэлхий рүү · тийрэлт дотор" : "Дэлхий рүү · тийрэлтээс гадуур"); mObs.el.style.color = on ? "#86efac" : "#cbd5e1"; }
  function setType() { type = X.p.type === "short" ? "short" : "long"; const lg0 = type === "long"; S.unit = lg0 ? 6.957e8 : 0; wr.show(lg0); ns1.show(!lg0); ns2.show(!lg0); kn.show(false); st = "pre"; pre = 0; tb = 0; ju.uT.value = -1; ju.uAft.value = 0; integ = newBurst(); wr.setR(1.6); wr.u.uGain.value = 1.1; bh.material.uniforms.uK.value = 0; frame(0); card(); }
  function frame(sec) { const Lc = ju.uLen.value + ju.uS0.value; S.frame({ center: [0, 0, 0], w: Lc * 1.7, h: Lc * 2.2, dir: [0.25, 0.18, 1] }, sec); }
  function card() { S.card(type === "long" ? "<h5>Урт GRB — коллапсар</h5><table>" + row2("Эх биет", "Вольф–Райегийн од") + row2("Хугацаа", "2 с – минут") + row2("Энерги", "≈ 10⁵¹ эрг") + row2("Дагалдах", "Ic супернова") + "</table><small>Тийрэлтийн бөөмс гэрлийн хурдаар явна: 1 R☉-ийг 2.3 с-д туулна (бодит масштаб).</small>"
    : "<h5>Богино GRB — нейтрон оддын нэгдэл</h5><table>" + row2("Эх биет", "2 нейтрон од") + row2("Хугацаа", "&lt; 2 с") + row2("Энерги", "≈ 3×10⁴⁹ эрг") + row2("Дагалдах", "килонова") + "</table><small>Бүдүүвч масштаб (нейтрон од ≈ 12 км).</small>"); }
  function finish() { // детекторын бүртгэлээс T90, флюенс
    const zf = 1 + zz(), dtb = (Tdur * 1.25 * zf) / NB; let tot = 0; const net = new Float32Array(NB); for (let i = 0; i < NB; i++) { net[i] = bins[i] - BG * dtb; tot += net[i]; }
    const det = tot > 6 * Math.sqrt(BG * dtb * NB); let c = 0, t5 = 0, t95 = 0, f5 = false; if (det) for (let i = 0; i < NB; i++) { c += net[i]; if (!f5 && c >= 0.05 * tot) { f5 = true; t5 = i * dtb; } if (c >= 0.95 * tot) { t95 = (i + 1) * dtb; break; } }
    const Sf = (tot * EPH) / AEFF, dL = lumDist(zz()) * MPC, Ei = (4 * PI * dL * dL * Sf) / zf; res = { det, T90: t95 - t5, S: Sf, Ei, Et: Ei * (1 - Math.cos(thj())) };
    if (want) record();
  }
  function record() { want = false; if (!res) return; nRows++; const fb = (1 - Math.cos(thj())) * 100;
    X.row([type === "long" ? "коллапсар" : "нэгдэл", zz(), +X.p.thj, +X.p.thv, res.det ? +res.T90.toPrecision(3) : "илрээгүй", res.det ? fmt.sci(res.S, 2) : "—", res.det ? fmt.sci(res.Ei, 2) : "—", res.det ? fmt.sci(res.Et, 2) : "—", +fb.toFixed(2)]); X.step(2);
    if (nRows >= 3) X.result("<b>E_iso нь тийрэлт нарийсах тусам огцом өснө, харин E_iso·(1 − cos θ<sub>j</sub>) ≈ " + fmt.sci(Etrue(), 1) + " эрг хэвээр.</b> «Бүх чиглэлд жигд» гэж тооцвол 10⁵³–10⁵⁴ эрг (Нарны массыг бүхэлд нь энерги болгосонтой тэнцэх) гарах боловч энерги нарийн тийрэлтэд төвлөрсөн тул жинхэнэ утга 100–1000 дахин бага. Үүний төлөөс: θ<sub>j</sub> = " + X.p.thj + "° үед тэсрэлтийн ердөө " + ((1 - Math.cos(thj())) * 100).toFixed(2) + "%-ийг л харна — тэнгэрт өдөрт ≈ 1 GRB бүртгэгддэг бол орчлонд хэдэн зуу дахин олон тэсэрч байна. T90 &gt; 2 с бол коллапсар, &lt; 2 с бол нейтрон оддын нэгдэл.");
  }
  S.clock.text = () => (st === "pre" ? (type === "long" ? "Цөм нурж байна…" : "Нейтрон одод ойртон эргэлдэж байна…") : st === "burst" ? "Тэсрэлт · t = " + (tb < 1 ? (tb * 1000).toFixed(0) + " мс" : tb.toFixed(1) + " с") + (type === "long" ? " (×" + tScale().toFixed(1) + " хурдасгасан)" : " (" + (1 / tScale()).toFixed(0) + " дахин удаашруулсан)") : st === "after" ? "Дараах гэрэлтэлт (афтерглоу)" : "Бэлэн");
  return {
    goal: "Орчлонгийн хамгийн хүчтэй дэлбэрэлтийг «асааж», гамма детекторын тоолуураар <b>гэрлийн муруй</b>, <b>T90</b>, <b>флюенс</b>-ийг хэмжинэ. Улаан шилжилтээс <b>E<sub>iso</sub></b>-г тооцож, тийрэлтийн өнцгийг өөрчлөхөд жинхэнэ энерги хэвээр байгааг, мөн яагаад тэсрэлтийн дийлэнхийг бид огт хардаггүйг тогтооно.",
    kit: ["Коллапсар (Вольф–Райегийн од) эсвэл нейтрон оддын хос", "Гамма детектор: 1000 см², 15–350 кэВ, дэвсгэр 6000 имп/с", "Улаан шилжилт z → гэрэлтэлтийн зай d_L (ΛCDM, H₀ = 67.7)", "Тийрэлтийн өнцөг θj ба харах өнцөг θv-ийн тохируулга"],
    theory: "Хар нүх үүсэх агшинд туйлын дагуу гэрлийн хурдны 99.99%-иар (Γ ~ 100–1000) хөдлөх <b>хоёр нарийн тийрэлт</b> гарна. Тийрэлтийн доторх давхаргууд мөргөлдөж гамма цацраг үүсгэнэ — хөдөлгүүрийн импульс бүр муруйд нэг оргил өгнө.<br>Релятив хөдөлгөөний улмаас цацраг ердөө θ ≈ 1/Γ өнцөгт шахагдах тул <b>зөвхөн θ<sub>v</sub> &lt; θ<sub>j</sub></b> ажиглагч л тэсрэлтийг харна. Харагдах хувь: <b>f = 1 − cos θ<sub>j</sub></b>.<br><b>T90</b> — нийт тооллогын 5%-иас 95% хүртэлх хугацаа; ажиглагчид (1 + z) дахин сунана.<br><b>Флюенс</b> S = ∫F dt (эрг/см²). Бүх чиглэлд жигд гэж үзсэн энерги: <b>E<sub>iso</sub> = 4π d<sub>L</sub>² S / (1 + z)</b>; жинхэнэ энерги: <b>E<sub>γ</sub> = E<sub>iso</sub>·(1 − cos θ<sub>j</sub>)</b>.",
    safety: "Тийрэлтийн өнцгийг бодит ажиглалтад дараах гэрэлтэлтийн муруйн «хугарлаас» олдог — энд шууд тохируулна. Тийрэлтийн ирмэгийг огцом гэж авсан. Урт GRB-ийн горимд зай, гэрлийн хурд бодит; богино GRB бүдүүвч. Гамма цацраг нүдэнд харагдахгүй — бөөмсийн гэрэлтэлт нь хөдөлгүүрийн идэвхжлийг дүрсэлнэ. Ойрын (хэдэн мянган г.ж.) GRB озоны давхаргыг гэмтээж чадна.",
    steps: ["Тийрэлт одыг нэвтлэн гарч, импульсууд давхарга болон гадагшлахыг ажигла.", "Тэсрэлт дуусмагц «Бүртгэх» дарж T90, флюенс, E_iso-г хүснэгтэд оруул.", "θj-г 3°, 6°, 12° болгож тус бүрд шинэ тэсрэлт эхлүүлэн бүртгэ: E_iso ба E_iso·(1 − cos θj)-г харьцуул.", "Харах өнцөг θv-г θj-ээс их болго: детектор юу бүртгэв?", "Богино GRB сонгож T90-ийг харьцуул; z-г өөрчилж флюенс d_L-ээс хэрхэн хамаарахыг шалга."],
    params: [
      { k: "type", n: "Эх үүсвэр", opts: [["long", "Урт GRB — коллапсар"], ["short", "Богино GRB — нейтрон оддын нэгдэл"]], v: "long" },
      { k: "thj", n: "Тийрэлтийн хагас өнцөг θj", u: "°", min: 2, max: 20, step: 1, v: 6 },
      { k: "thv", n: "Харах өнцөг θv (тэнхлэгээс)", u: "°", min: 0, max: 40, step: 1, v: 2 },
      { k: "z", n: "Улаан шилжилт", opts: [[1, "z = 1 (d_L ≈ 6.8 Гпк)"], [0.1, "z = 0.1 (0.48 Гпк)"], [0.5, "z = 0.5 (2.9 Гпк)"], [2, "z = 2 (15.9 Гпк)"]], v: 1 },
    ],
    actions: [{ k: "boom", n: "Тэсрэлт эхлүүлэх", icon: "zap" }, { k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }],
    chart: { x: "Ажиглагчийн хугацаа, с", y: "Тоолуурын хурд, 10³ имп/с", type: "line", series: [{ n: "Гамма детектор", c: "#7c3aed" }] },
    cols: ["Төрөл", "z", "θj, °", "θv, °", "T90, с", "Флюенс, эрг/см²", "E_iso, эрг", "E_iso·(1 − cos θj), эрг", "Харагдах хувь, %"],
    reset() { burstNo = 0; nRows = 0; want = false; tReal = 0; setType(); },
    onParam(k) { if (k === "type") { setType(); X.step(4); } else { geo(); if (k === "thj" && st !== "idle") { st = "pre"; pre = 0.6; tb = 0; ju.uT.value = -1; integ = newBurst(); } if (k === "thv" && thv() > thj()) X.step(3); if (k === "z") X.step(4); } S.V.wake(); },
    onAction(k) {
      if (k === "boom") { st = "pre"; pre = 0; tb = 0; ju.uT.value = -1; ju.uAft.value = 0; want = false; integ = newBurst(); kn.show(false); if (type === "short") { ns1.show(true); ns2.show(true); } wr.setR(1.6); wr.u.uGain.value = 1.1; bh.material.uniforms.uK.value = 0; return; }
      if (res) record(); else { want = true; X.note("Тэсрэлт дуусмагц автоматаар бүртгэнэ."); }
    },
    tick(dt) {
      tReal += dt;
      if (st === "pre") { pre += dt; const f = clamp(pre / 1.0, 0, 1);
        if (type === "short") { const a = 1.5 * (1 - 0.86 * f * f), ph = 3 * tReal + 14 * f * f * f; ns1.pos.set(Math.cos(ph) * a * 0.48, 0, Math.sin(ph) * a * 0.48); ns2.pos.set(-Math.cos(ph) * a * 0.52, 0, -Math.sin(ph) * a * 0.52); }
        else wr.u.uGain.value = 1.1 + 0.5 * f * Math.abs(Math.sin(tReal * 14));
        if (pre >= 1.0) { st = "burst"; tb = 0; if (type === "short") { ns1.show(false); ns2.show(false); kn.show(true); kn.setR(0.3); kn.setTemp(9000); } X.step(0); } }
      else if (st === "burst") { const ts = tScale(), zf = 1 + zz(), total = Tdur * 1.25, dtb = (total * zf) / NB, dLc = lumDist(zz()) * MPC, Speak = ((Eiso() * zf) / (4 * PI * dLc * dLc)) / integ;   // эрг/см²/с (эх үүсвэрийн оргил дээр)
        let rem = dt * ts; const hmax = total / 400; while (rem > 1e-9 && tb < total) { const h = Math.min(rem, hmax); tb += h; rem -= h; const bi = Math.min(NB - 1, Math.floor((tb / total) * NB)), F = (Speak / zf) * engine(tb) * vis(); rate = BG + (F / EPH) * AEFF;
          if (bi !== binI) { if (binI >= 0 && binI !== lastBin) { const mean = bins[binI], obs = poisson(mean, brng); bins[binI] = obs; X.plot(0, +((binI + 0.5) * dtb).toPrecision(4), +(obs / dtb / 1000).toFixed(2)); lastBin = binI; } binI = bi; } bins[bi] += rate * h * zf; }
        ju.uT.value = tb; bh.material.uniforms.uK.value = (S.lo ? 0.5 : 0.3) * (0.4 + engine(tb)); if (type === "short") { kn.setR(0.3 + 0.5 * (tb / total)); }
        if (tb >= total) { if (binI >= 0 && binI !== lastBin) { bins[binI] = poisson(bins[binI], brng); } st = "after"; pre = 0; finish(); X.step(1); } }
      else if (st === "after") { pre += dt; ju.uAft.value = Math.max(0, 1 - pre / 6); ju.uT.value = tb + pre * tScale(); bh.material.uniforms.uK.value = 0.25 * Math.max(0, 1 - pre / 6);
        if (type === "long") { wr.setR(1.6 + 0.5 * clamp(pre / 8, 0, 1)); wr.u.uGain.value = 1.1 + 0.9 * clamp(pre / 8, 0, 1); } else { kn.setR(0.8 + 0.6 * clamp(pre / 8, 0, 1)); kn.setTemp(9000 - 5000 * clamp(pre / 8, 0, 1)); }
        if (pre > 8) st = "idle"; }
    },
    read() { const on = vis() > 0.5; return [["Төлөв", st === "burst" ? "тэсэрч байна" : st === "pre" ? "нурж байна" : res ? (res.det ? "бүртгэгдсэн" : "илрээгүй") : "—"], ["Тоолуурын хурд", fmt.num(Math.round(st === "burst" ? rate : BG), 4), "имп/с"], ["Ажиглагч", on ? "тийрэлт дотор" : "тийрэлтээс гадуур"], ["Харагдах магадлал", ((1 - Math.cos(thj())) * 100).toFixed(2), "%"], ["T90", res && res.det ? res.T90.toPrecision(3) : "—", "с"], ["E_iso", res && res.det ? fmt.sci(res.Ei, 2) : "—", "эрг"]]; },
    busy: () => st === "burst" || st === "pre",
    snap: () => ({ nRows }), load(s) { if (Number.isFinite(s.nRows)) nRows = s.nRows; },
  };
} };

/* ======================= m08 — Гравитацийн линз: бичил линзийн үзэгдэл =======================
   Цэгэн линз: дүрсийн байрлал θ± = (u ± √(u² + 4))/2 (θ_E нэгжээр), өсгөлт A(u) = (u² + 2)/(u√(u² + 4)) (Paczyński 1986).
   θ_E = √(κ·M·π_rel), κ = 4G/(c²·а.н.) = 8.144 мсек/M☉, π_rel = 1/D_L − 1/D_S (кпк⁻¹ → мсек) (Gould 2000). Эх од: Галактикийн төвийн товгорын аварга, D_S = 8 кпк, R = 10 R☉.
   Линз–эх одны харьцангуй хувийн хөдөлгөөн μ = 5 мсек/жил (диск–товгорын ердийн утга). Гаригийн нөлөө: гол дүрс гаригийн хажуугаар өнгөрөхөд гаригийг бие даасан жижиг линз
   (θ_E,p = √q·θ_E) гэж үзсэн ойролцоолол (Gould & Loeb 1992); үргэлжлэх хугацаа ≈ 2·t_E·√q. */
const ML_LENS = [[0.3, "Улаан одой · 0.3 M☉", 3300, 0.5], [1, "Нар шиг од · 1 M☉", 5800, 1], [0.05, "Хүрэн одой · 0.05 M☉", 2300, 0.12], [8, "Хар нүх · 8 M☉ (харагдахгүй)", 0, 0]];
MODES.m08 = { title: "Гравитацийн линз", scene: { unit: 0, clock: { show: true, rate: 0 }, sky: { mw: 0.9 }, sun: { pos: [300, 160, 220], r: 5 }, ambient: 0.04 }, make(S, X) {
  const T = S.T, REV = 12, ZL = -220, ZS = -440, KAPPA = 8.144, DS = 8, MU = 5, QP = 1e-3, TAU_P = 0.6, rnd = SP.rng(1986);
  const earth = S.planet("earth", { r: 1 }); const src = S.star({ k: "src", n: "Эх од (товгорын аварга, 8 кпк)", r: 7, pos: [0, 0, ZS], temp: 4700, light: false, gain: 1.2, corona: { size: 3, k: 0.3, rays: 0.4 } });
  const lens = S.star({ k: "lens", n: "Линз од", r: 3.5, pos: [-26, 0, ZL], temp: 3300, light: false, gain: 1.05, corona: false });
  const glow = S.glow(src, { size: 40, color: "#ffe2a8", k: 0, fall: 2.3 });
  const rayP = S.line([[0, 0, ZS], [0, 0, ZL], [0, 0, 0]], { color: "#fde68a", opacity: 0.8 }), rayM = S.line([[0, 0, ZS], [0, 0, ZL], [0, 0, 0]], { color: "#fca5a5", opacity: 0.5 }), axisL = S.line([[0, 0, ZS], [0, 0, 0]], { color: "#64748b", opacity: 0.35 });
  const ring = S.circle(REV, { normal: [0, 0, 1], color: "#60a5fa", opacity: 0.5, n: 96 });
  const su = { uU: { value: new T.Vector2(2, 0.3) }, uRho: { value: 0.12 }, uLens: { value: 0.5 }, uLcol: { value: new T.Color(1, 0.5, 0.3) }, uPl: { value: new T.Vector3(0, 0, 0) } };
  const scr = new T.Mesh(new T.PlaneGeometry(6.6, 6.6), new T.ShaderMaterial({ uniforms: su,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform vec2 uU; uniform float uRho; uniform float uLens; uniform vec3 uLcol; uniform vec3 uPl; varying vec2 vUv;\nfloat h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nvoid main(){ vec2 th = vUv * 2.7; float r2 = max(dot(th, th), 1e-5); vec2 be = th - th / r2; if (uPl.z > 0.0) { vec2 dp = th - uPl.xy; be -= uPl.z * dp / max(dot(dp, dp), 1e-7); }\n float d = length(be - uU) / uRho; float s = 1.0 - smoothstep(0.82, 1.0, d); vec3 col = vec3(1.0, 0.84, 0.52) * s * (0.55 + 0.45 * sqrt(max(1.0 - d * d, 0.0))) * 1.5;\n float rr = sqrt(r2); col += vec3(0.16, 0.3, 0.6) * (1.0 - smoothstep(0.0, 0.035, abs(rr - 1.0))) * step(0.5, fract(atan(th.y, th.x) * 5.1)) * 0.5; col += uLcol * uLens * exp(-r2 / 0.012);\n if (uPl.z > 0.0) col += vec3(0.3, 0.9, 0.5) * exp(-dot(th - uPl.xy, th - uPl.xy) / 0.002);\n vec2 g = floor((vUv + 1.0) * 46.0); float st = step(0.985, h2(g)) * (0.25 + 0.6 * h2(g + 3.0)); vec2 f = fract((vUv + 1.0) * 46.0) - 0.5; col += vec3(0.8, 0.85, 1.0) * st * exp(-dot(f, f) * 30.0) * 0.5;\n float edge = max(abs(vUv.x), abs(vUv.y)); col = mix(col + vec3(0.004, 0.006, 0.012), vec3(0.25, 0.32, 0.45), smoothstep(0.965, 0.98, edge)); gl_FragColor = vec4(col, 1.0);" + SP.GLSL.END + "}" }));
  scr.position.set(6.4, 3.3, -10); scr.lookAt(0, 3.2, 10); S.root.add(scr);
  const pScr = new T.Vector3(6.4, 7.1, -10), pL = new T.Vector3(), pRing = new T.Vector3(0, REV * 1.12, ZL);
  S.mark(() => pScr, "Дурангийн дүрс (өнцгийг ≈ 10⁸ дахин өсгөсөн)", { color: "#cbd5e1" }); const mL = S.mark(() => pL, "Линз", { color: "#fdba74" }); S.mark(() => pRing, "Эйнштейний цагираг θ_E", { color: "#93c5fd" });
  S.target({ k: "scr", n: "Дурангийн дүрс", pos: [6.4, 3.3, -10], r: 4 });
  let tau = -2.2, run = true, M = 0.3, thE = 0.5, tE = 30, rho = 0.01, samples = [], lastS = -9, res = null, want = false, n = 0, ms = new Set(), A = 1, uNow = 2, pp = [0, 0];
  const u0 = () => +X.p.u0, Ap = (u) => { const x = Math.max(u, 1e-4); return (x * x + 2) / (x * Math.sqrt(x * x + 4)); };
  function magn(t, pl) { const b = u0(), u = Math.hypot(t, b); let a = 0;
    if (u < 8 * rho) { a = Ap(u); for (let i = 0; i < 8; i++) { const an = (i / 8) * TAU; a += Ap(Math.hypot(t + 0.7 * rho * Math.cos(an), b + 0.7 * rho * Math.sin(an))); } a /= 9; } else a = Ap(u);
    if (pl) { const tp = (u + Math.sqrt(u * u + 4)) / 2, ix = (-t / u) * tp, iy = (b / u) * tp, dd = Math.hypot(ix - pp[0], iy - pp[1]), up = Math.sqrt(dd * dd + rho * rho) / Math.sqrt(QP); a = (a - 1) / 2 + ((a + 1) / 2) * Ap(up); }
    return a; }
  function phys() { const q = ML_LENS.find((l) => l[0] === +X.p.M) || ML_LENS[0]; M = q[0]; const DL = +X.p.DL, prel = 1 / DL - 1 / DS; thE = Math.sqrt(KAPPA * M * prel); tE = (thE / MU) * 365.25; rho = (10 * 0.00465047) / DS / thE;   // θ* = R/D: 10 R☉ = 0.0465 а.н. → 8 кпк-д 0.0058 мсек
    if (q[2]) { lens.show(true); lens.setTemp(q[2]); lens.setR(M >= 1 ? 4 : M < 0.1 ? 2.2 : 3.2); } else lens.show(false); S.rename(lens, q[1]); mL.set(q[1]); mL.show(!q[2]); su.uLens.value = q[3]; const c = SP.tempRGB(q[2] || 3000); su.uLcol.value.setRGB(c[0], c[1], c[2]);
    const b = u0(), up = Math.hypot(TAU_P, b), tp = (up + Math.sqrt(up * up + 4)) / 2; pp = [(-TAU_P / up) * tp, (b / up) * tp]; su.uPl.value.set(pp[0], pp[1], X.p.planet ? QP : 0); }
  function place() { const b = u0(), lx = tau * REV, ly = -b * REV; lens.pos.set(lx, ly, ZL); ring.position.set(lx, ly, ZL); pL.set(lx, ly - 6, ZL); pRing.set(lx, ly + REV * 1.12, ZL);
    const u = Math.hypot(tau, b), ux = -tau / u, uy = b / u, tp = (u + Math.sqrt(u * u + 4)) / 2, tm = (u - Math.sqrt(u * u + 4)) / 2; uNow = u; A = magn(tau, !!X.p.planet);
    setLine(rayP, [[0, 0, ZS], [lx + ux * tp * REV, ly + uy * tp * REV, ZL], [0, 0, 0]]); setLine(rayM, [[0, 0, ZS], [lx + ux * tm * REV, ly + uy * tm * REV, ZL], [0, 0, 0]]);
    rayP.material.opacity = clamp(0.35 + 0.5 * ((A + 1) / (2 * A)), 0.3, 0.9); rayM.material.opacity = clamp(0.9 * ((A - 1) / (2 * A)) * 2, 0.04, 0.85);
    su.uU.value.set(-tau, b); glow.material.uniforms.uK.value = (S.lo ? 0.22 : 0.12) * Math.min(A - 1, 6); src.u.uGain.value = 1.2 + 0.25 * Math.min(A - 1, 4); }
  function start() { tau = -2.2; run = true; samples = []; lastS = -9; res = null; X.plotClear(); phys(); place(); }
  function finish() { run = false; let mx = 0, t1 = null, t2 = null; for (let i = 0; i < samples.length; i++) { const s = samples[i]; if (s[1] > mx) mx = s[1]; if (i > 0) { const p = samples[i - 1]; if (p[1] < 1.342 && s[1] >= 1.342 && t1 == null) t1 = p[0] + ((1.342 - p[1]) / (s[1] - p[1])) * (s[0] - p[0]); if (p[1] >= 1.342 && s[1] < 1.342) t2 = p[0] + ((1.342 - p[1]) / (s[1] - p[1])) * (s[0] - p[0]); } }
    // гаригийн «шовх»: цэгэн линзийн тэгш хэмт муруйгаас 4%-иас их зөрсөн хугацаа (оргилын нөгөө талын толин цэгтэй харьцуулна)
    let pd = 0; if (X.p.planet) { const at = (t) => { let lo = 0, hi = samples.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (samples[m][0] < t) lo = m; else hi = m; } return samples[lo][1]; }; for (let i = 1; i < samples.length; i++) { const s = samples[i]; if (s[0] > 0.2 * tE && s[1] / at(-s[0]) > 1.04) pd += s[0] - samples[i - 1][0]; } }
    const uo = mx > 1.0001 ? Math.sqrt(Math.max(2 * mx / Math.sqrt(mx * mx - 1) - 2, 0)) : NaN, tEm = t1 != null && t2 != null && uo < 0.98 ? (t2 - t1) / (2 * Math.sqrt(1 - uo * uo)) : NaN, thm = (MU * tEm) / 365.25, DL = +X.p.DL, Mm = (thm * thm) / (KAPPA * (1 / DL - 1 / DS));
    res = { mx, uo, tEm, thm, Mm, pd, q: pd > 0 && Number.isFinite(tEm) ? (pd / (2 * tEm)) ** 2 : 0 }; if (want) record(); X.step(1); }
  function record() { want = false; if (!res) return; n++; ms.add(M); const ok = Number.isFinite(res.tEm);
    X.row([(ML_LENS.find((l) => l[0] === M) || ML_LENS[0])[1], +X.p.DL, +res.mx.toFixed(2), Number.isFinite(res.uo) ? +res.uo.toFixed(2) : "—", ok ? +res.tEm.toFixed(1) : "—", ok ? +res.thm.toFixed(3) : "—", ok ? +res.Mm.toPrecision(2) : "—", X.p.planet ? (res.q > 0 && ok ? "шовх " + res.pd.toFixed(1) + " хоног → q ≈ " + fmt.sci(res.q, 1) + " (≈ " + (res.q * res.Mm * 1047).toPrecision(2) + " M♃)" : "илрээгүй") : "—"]); X.step(2);
    if (n >= 3 && ms.size >= 2) X.result("<b>t<sub>E</sub> ∝ √M:</b> хүрэн одой (0.05 M☉) долоо хоногийн, улаан одой сарын, хар нүх (8 M☉) хагас жилийн үзэгдэл үүсгэнэ. Линз өөрөө огт гэрэлтдэггүй байсан ч (хар нүх, тэнүүчлэгч гариг) зөвхөн таталцлаар нь массыг «жинлэж» болно — харанхуй биетийг илрүүлэх цөөн аргын нэг. Оргил өсгөлт зөвхөн u₀-оос хамаарна (A ≈ 1/u₀), өнгөнөөс үл хамаарна. Гариг хэдхэн цаг–хоногийн богино «шовх» үүсгэх ба түүний үргэлжлэх хугацаа √q-тай пропорциональ."); }
  S.clock.text = () => "Оргилоос " + (tau < 0 ? "−" : "+") + Math.abs(tau * tE).toFixed(tE < 20 ? 1 : 0) + " хоног · u = " + uNow.toFixed(2) + " · A = " + A.toFixed(2);
  return {
    goal: "Алсын одны яг урдуур өөр од (эсвэл хар нүх) өнгөрөхөд таталцал нь линз болж, арын од <b>түр зуур тодорно</b>. Энэ бичил линзийн үзэгдлийн гэрлийн муруйг хэмжиж, <b>оргил өсгөлтөөс u₀</b>-г, <b>үргэлжлэх хугацаанаас Эйнштейний өнцөг ба линзийн массыг</b> гаргана. Линзэнд гариг байвал муруйд гарах богино «шовх»-ийг илрүүлнэ.",
    kit: ["Эх од: Галактикийн товгорын аварга (8 кпк)", "Линз: улаан одой, Нар шиг од, хүрэн одой эсвэл хар нүх", "Фотометр (алдаа ±1%), өдөр тутмын ажиглалт", "Дурангийн өсгөсөн дүрс: хоёр дүрс ба Эйнштейний цагираг"],
    theory: "M масстай биет хажуугаар нь b зайд өнгөрөх гэрлийг <b>α = 4GM/(c²b)</b> өнцгөөр нугална. Эх од, линз, ажиглагч нэг шулуунд орвол дүрс <b>Эйнштейний цагираг</b> болно: <b>θ<sub>E</sub> = √(κ·M·π<sub>rel</sub>)</b>, κ = 8.144 мсек/M☉, π<sub>rel</sub> = 1/D<sub>L</sub> − 1/D<sub>S</sub>.<br>Бага зэрэг зөрвөл хоёр дүрс үүснэ: θ<sub>±</sub> = (u ± √(u² + 4))/2. Одны хувьд θ<sub>E</sub> ≈ 0.001″ тул дуранд салж харагдахгүй, зөвхөн нийт гэрэл өснө: <b>A(u) = (u² + 2) / (u·√(u² + 4))</b>; u = 1 үед A = 1.34, u → 0 үед A ≈ 1/u.<br>Линз μ хурдаар шилжихэд u(t) = √(u₀² + (t/t<sub>E</sub>)²), <b>t<sub>E</sub> = θ<sub>E</sub>/μ</b> — Эйнштейний хугацаа. Иймд <b>t<sub>E</sub> ∝ √M</b>.<br>q = m<sub>гариг</sub>/M харьцаатай гариг ≈ 2·t<sub>E</sub>·√q үргэлжлэх шовх өгнө.",
    safety: "3D үзэгдэл бүдүүвч: бодит хазайлтын өнцөг ≈ 0.001″ тул туяаны нугаралт, оддын хэмжээг асар их томруулсан. Дурангийн дүрсэнд эх одны дискийг ρ = 0.12 θ_E болгож томруулсан (бодитоор ≈ 0.01). Гаригийн шовхыг ойролцоо загвараар тооцсон; гариг гол дүрсний замд байрлана гэж үзсэн. μ = 5 мсек/жил тогтмол.",
    steps: ["Линз эх одны урдуур өнгөрөхөд дурангийн дүрсэнд хоёр нум үүсэж, гэрлийн муруй өсөхийг ажигла.", "Үзэгдэл дуусмагц «Бүртгэх» дарж A_max, t_E, тооцсон массыг хүснэгтэд оруул.", "Линзийг хар нүх, хүрэн одой болгож дахин өнгөрүүл: t_E хэрхэн өөрчлөгдөв?", "u₀-г 0.05 ба 1.0 болгож оргил өсгөлтийг харьцуул (A ≈ 1/u₀).", "«Линзэнд гариг бий» гэж асааж, муруйн баруун талд гарах шовхын үргэлжлэх хугацаанаас q-г ол."],
    params: [
      { k: "M", n: "Линз", opts: ML_LENS.map((l) => [l[0], l[1]]), v: 0.3 },
      { k: "DL", n: "Линз хүртэлх зай D_L", u: "кпк", min: 1, max: 7.5, step: 0.5, v: 4 },
      { k: "u0", n: "Хамгийн бага зөрүү u₀", u: "θ_E", min: 0.05, max: 1.5, step: 0.05, v: 0.3 },
      { k: "planet", n: "Линзэнд гариг бий (q = 10⁻³)", bool: true, v: false },
      { k: "speed", n: "Үзүүлэх хурд", opts: [[1, "Хэвийн"], [0.35, "Удаан"], [3, "Хурдан"]], v: 1 },
    ],
    actions: [{ k: "go", n: "Линзийг өнгөрүүлэх", icon: "play" }, { k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }],
    chart: { x: "Оргилоос хойш, хоног", y: "Өсгөлт A = F / F₀", type: "line", series: [{ n: "Фотометр", c: "#f59e0b" }] },
    cols: ["Линз", "D_L, кпк", "A_max", "u₀ (A_max-аас)", "t_E, хоног", "θ_E = μ·t_E, мсек", "M, M☉", "Гариг"],
    reset() { n = 0; ms = new Set(); want = false; start(); S.view({ pos: [0, 3.2, 10], target: [2.8, 2.0, -60] }, 0); S.card(null); },
    onParam(k) { if (k !== "speed") { start(); if (k === "M") X.step(2); if (k === "u0") X.step(3); if (k === "planet") X.step(4); } },
    onAction(k) { if (k === "go") { start(); return; } if (res) record(); else { want = true; X.note("Үзэгдэл дуусмагц автоматаар бүртгэнэ."); } },
    tick(dt) { if (!run) return; const sp = +X.p.speed || 1; let rem = dt * 0.55 * sp; const pl = !!X.p.planet;
      while (rem > 1e-9 && tau < 2.2) { const near = pl && Math.abs(tau - TAU_P) < 0.14, h = Math.min(rem, near ? 0.004 : 0.02); tau += h; rem -= h; if (tau - lastS >= (near ? 0.004 : 0.02) - 1e-9) { lastS = tau; const a = magn(tau, pl) * (1 + 0.01 * SP.gauss(rnd)); samples.push([tau * tE, a]); X.plot(0, +(tau * tE).toFixed(2), +a.toFixed(3)); } }
      place(); if (A > 1.34) X.step(0); if (tau >= 2.2) finish(); },
    read() { return [["Зөрүү u", uNow.toFixed(2), "θ_E"], ["Өсгөлт A", A.toFixed(2), "дахин"], ["Тодрол", (2.5 * lg(A)).toFixed(2), "хэмжээ"], ["Эйнштейний өнцөг θ_E", thE.toFixed(3), "мсек"], ["Эйнштейний радиус", (thE * (+X.p.DL)).toFixed(2), "а.н."], ["Төлөв", run ? "ажиглаж байна" : "дууссан"]]; },
    busy: () => run,
    snap: () => ({ tau, n }), load(s) { if (Number.isFinite(s.tau)) tau = clamp(s.tau, -2.2, 2.2); if (Number.isFinite(s.n)) n = s.n; place(); },
  };
} };

/* ======================= m09 — Гравитацийн долгион: лазер интерферометр =======================
   LIGO: Майкельсоны интерферометр, гарын урт L = 4 км, туршилтын масс (толь) 40 кг, лазер 1064 нм (Abbott нар 2016, PRL 116, 061102). GW150914: 36 + 29 M☉, ≈ 410 Мпк, оргил h ≈ 10⁻²¹.
   Долгионы хэлбэр (ньютоны ойролцоолол): f(τ) = (1/π)·(5/(256τ))^(3/8)·(GM_c/c³)^(−5/8); h₀ = (4/r)·(GM_c/c²)^(5/3)·(πf/c)^(2/3); h₊ = h₀(1 + cos²ι)/2·cos Φ, h× = h₀·cos ι·sin Φ;
   нийлсний дараах «хонхны дуу» — унтрах синус (давтамж, унтралтыг массаар масштаблсан баримжаа). Детекторын хариу: ΔL_x = ½h_xx·L, ΔL_y = ½h_yy·L, h = (ΔL_x − ΔL_y)/L. */
/* ---- хүний дүрс: үе мөчтэй, пропорцтой бие; бүх хэсгийг материал бүрээр нэг геометр болгон нэгтгэнэ (S.V.merge → 5–7 draw call).
   Дүрс +Z рүү харна, хамгийн доод цэг нь y = 0. Поз: hip/knee/sh/el — [зүүн, баруун] нугалах өнцөг (рад), ab — гараа хажуу тийш өргөх өнцөг. ---- */
const FIG_POSE = {
  stand: { hip: [0.04, -0.03], knee: [0.06, 0.02], sh: [0.1, -0.06], ab: 0.13, el: [0.28, 0.2] },
  relax: { hip: [0.22, 0.12], knee: [0.38, 0.25], sh: [0.4, 0.3], ab: 0.2, el: [0.95, 0.8] },
  float: { hip: [0.6, 0.45], knee: [0.95, 0.75], sh: [0.8, 0.65], ab: 0.3, el: [1.2, 1.0] },
  squat: { hip: [2.0, 2.0], knee: [2.4, 2.4], sh: [0.5, 0.55], ab: 0.14, el: [1.05, 0.95] },
  swim: { hip: [-0.12, 0.3], knee: [0.12, 0.4], sh: [0.55, 0.35], ab: 0.25, el: [0.5, 0.7] },
  run: { hip: [0.55, -0.3], knee: [0.35, 0.75], sh: [-0.45, 0.55], ab: 0.12, el: [1.35, 1.3] },
  eva: { hip: [0.1, 0.06], knee: [0.16, 0.1], sh: [0.4, 0.34], ab: 0.36, el: [0.75, 0.65] },
};
function figParts(S) {
  const T = S.T, B = {}, m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), va = new T.Vector3(), vb = new T.Vector3(), vs = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
  const push = (k, geo) => { (B[k] || (B[k] = [])).push(geo); };
  const ell = (k, c, sx, sy, sz, rx = 0, geo) => { geo = geo || new T.SphereGeometry(1, 14, 10); geo.applyMatrix4(m4.compose(va.set(c[0], c[1], c[2]), q.setFromEuler(e.set(rx, 0, 0)), vs.set(sx, sy, sz))); push(k, geo); };
  const box = (k, c, w, hh, d, rx = 0) => ell(k, c, 1, 1, 1, rx, new T.BoxGeometry(w, hh, d));
  const seg = (k, a, b, ra, rb, caps = 3) => { va.set(a[0], a[1], a[2]); vb.set(b[0], b[1], b[2]); const d = vb.clone().sub(va), len = d.length(), mid = va.clone().add(vb).multiplyScalar(0.5), geo = new T.CylinderGeometry(rb, ra, len, 12, 1, true);
    geo.applyMatrix4(m4.compose(mid, q.setFromUnitVectors(Y, d.normalize()), vs.set(1, 1, 1))); push(k, geo); if (caps & 1) ell(k, a, ra, ra, ra); if (caps & 2) ell(k, b, rb, rb, rb); };
  const build = (g, M) => { let lo = 1e9; const inner = new T.Group(); for (const k in B) { const geo = S.V.merge(B[k]); for (const s of B[k]) s.dispose(); geo.computeBoundingBox(); lo = Math.min(lo, geo.boundingBox.min.y); inner.add(new T.Mesh(geo, M[k])); } inner.position.y = -lo; g.add(inner); return g; };
  return { ell, box, seg, build };
}
const l3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// хүн (1.8 м). mat — цамцны материал; o = {pose, seed, suit (усны хувцас: бүх бие нэг өнгө, маск), long (урт ханцуй), pants}
function human(S, mat, o = {}) {
  const T = S.T, h = S.hw, g = new T.Group(), sd = o.seed ?? 1, P = FIG_POSE[o.pose] || FIG_POSE.stand, F = figParts(S), pl = (hex, r) => S.V.M.plastic(hex, r);
  const shirt = mat || h.paint("#e2542c", 0.6), M = { shirt, pants: o.suit ? shirt : pl(o.pants || ["#27303f", "#3a3f36", "#2b2f3a"][sd % 3], 0.85), skin: pl(["#eec3a0", "#d9a983", "#c48e68", "#f0cfb2"][sd % 4], 0.75), hair: o.suit ? shirt : pl(["#2a1d14", "#141414", "#5a4226", "#3b2b20", "#7a5a34"][(sd * 3) % 5], 0.9), shoe: pl("#16181c", 0.7) };
  const arm = o.suit || o.long ? "shirt" : "skin";
  for (const s of [0, 1]) {
    const sx = s ? 0.092 : -0.092, a1 = P.hip[s], a2 = a1 - P.knee[s], hp = [sx, 0.93, 0], kn = [sx * 1.05, 0.93 - 0.44 * Math.cos(a1), 0.44 * Math.sin(a1)], an = [sx * 1.05, kn[1] - 0.42 * Math.cos(a2), kn[2] + 0.42 * Math.sin(a2)];
    F.seg("pants", hp, kn, 0.082, 0.06); F.seg("pants", kn, an, 0.058, 0.043, 0);
    F.ell("shoe", [an[0], an[1] - 0.035 * Math.cos(a2) + 0.06 * Math.sin(a2), an[2] + 0.035 * Math.sin(a2) + 0.06 * Math.cos(a2)], 0.05, 0.042, 0.125, -a2);
    const ax = s ? 1 : -1, s1 = P.sh[s], ab = P.ab, s2 = s1 + P.el[s], sh = [ax * 0.2, 1.43, 0], el = [sh[0] + ax * 0.29 * Math.sin(ab), sh[1] - 0.29 * Math.cos(s1) * Math.cos(ab), 0.29 * Math.sin(s1) * Math.cos(ab)], wr = [el[0] - ax * 0.05, el[1] - 0.25 * Math.cos(s2), el[2] + 0.25 * Math.sin(s2)];
    F.seg("shirt", sh, el, 0.058, 0.046); F.seg(arm, el, wr, 0.044, 0.034, 0); F.ell("skin", [wr[0], wr[1] - 0.06 * Math.cos(s2), wr[2] + 0.06 * Math.sin(s2)], 0.036, 0.062, 0.04, -s2);
    F.ell("shoe", [ax * 0.034, 1.705, 0.103], 0.011, 0.009, 0.008);
  }
  F.ell("pants", [0, 0.95, 0], 0.165, 0.115, 0.112); F.ell("shoe", [0, 1.02, 0], 0.158, 0.02, 0.108);
  F.ell("shirt", [0, 1.1, 0], 0.155, 0.16, 0.104); F.ell("shirt", [0, 1.3, 0.005], 0.185, 0.19, 0.118); F.seg("shirt", [-0.2, 1.43, 0], [0.2, 1.43, 0], 0.064, 0.064, 0);
  F.seg("skin", [0, 1.47, 0], [0, 1.6, 0.012], 0.05, 0.046, 0); F.ell("skin", [0, 1.688, 0.016], 0.09, 0.113, 0.102); F.ell("skin", [0, 1.675, 0.118], 0.013, 0.02, 0.015);
  F.ell("hair", [0, 1.692, 0.01], 0.097, 0.121, 0.109, -0.5, new T.SphereGeometry(1, 14, 8, 0, TAU, 0, Math.PI * 0.52));
  if (o.suit) F.box("shoe", [0, 1.705, 0.1], 0.15, 0.06, 0.04);
  return F.build(g, M);
}
function hwLight(S) { let dl = null; S.V.scene.traverse((o) => { if (o.isDirectionalLight && !dl) dl = o; }); return dl; }
function hwSunDir(S, x, y, z) { const d = new S.T.Vector3(x, y, z).normalize(), dl = hwLight(S); const fix = () => { if (!dl) return; const len = Math.max(10, dl.position.distanceTo(dl.target.position)); dl.position.copy(dl.target.position).addScaledVector(d, len); }; if (S.sun.fixed) S.sun.fixed.copy(d); S.onRender(fix); S.anim(fix); fix(); return dl; }
function hwGround(S, o = {}) {
  const T = S.T, RR = o.R || 4000, u = { uC1: { value: new T.Color(o.c1 || "#6b5a48") }, uC2: { value: new T.Color(o.c2 || "#8a7558") }, uFog: { value: new T.Color(o.fog || "#000000") }, uR: { value: RR }, uF: { value: o.fogD ?? RR * 0.8 } };
  const m = new T.ShaderMaterial({ uniforms: u, defines: { OCT: S.lo ? 3 : 5 },
    vertexShader: "varying vec3 vW; varying vec3 vP; void main(){ vW = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uFog; uniform float uR; uniform float uF; varying vec3 vW; varying vec3 vP;\n" + SP.GLSL.NOISE +
      "void main(){ vec2 p = vW.xy; float d = length(vP); float n = fbm(vec3(p * 0.013, 1.0)); float n2 = fbm(vec3(p * 0.21, 5.0)); float n3 = vnoise(vec3(p * 2.3, 9.0)); vec3 c = mix(uC1, uC2, smoothstep(0.3, 0.7, n)) * (0.7 + 0.6 * n2) * (0.86 + 0.28 * n3 * (1.0 - smoothstep(4.0, 60.0, d)));\n" +
      "  float fog = max(smoothstep(uF * 0.03, uF, d), smoothstep(0.5, 0.98, length(vW.xy) / uR)); gl_FragColor = vec4(mix(c, uFog, fog), 1.0);" + SP.GLSL.END + "}" });
  const gd = flag(new T.Mesh(new T.CircleGeometry(RR, 96), m)); gd.rotation.x = -PI / 2; gd.position.y = o.y ?? -0.02; S.V.root.add(gd); return gd;
}
function hwDome(S, o = {}) {
  const T = S.T, RR = o.R || 4100, sg = new T.SphereGeometry(RR, 32, 20), p = sg.attributes.position, cs = [], c1 = new T.Color(o.hor || "#b4cdea"), c2 = new T.Color(o.top || "#2c68b8"), c = new T.Color();
  for (let i = 0; i < p.count; i++) { const yy = clamp(p.getY(i) / RR, -0.15, 1); c.copy(c1).lerp(c2, Math.pow(Math.max(0, yy), 0.55)); cs.push(c.r, c.g, c.b); }
  sg.setAttribute("color", new T.Float32BufferAttribute(cs, 3));
  const dome = flag(new T.Mesh(sg, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, transparent: true, depthWrite: false, opacity: o.opacity ?? 1 }))); dome.renderOrder = -500; S.V.root.add(dome); return dome;
}
const GW_SRC = [["bbh", "Хар нүхний хос 36 + 29 M☉ (GW150914 маягийн)", 36, 29], ["big", "Хүнд хос 85 + 66 M☉ (GW190521 маягийн)", 85, 66], ["small", "Хөнгөн хос 12 + 8 M☉", 12, 8]];
MODES.m09 = { title: "Гравитацийн долгион", scene: { unit: 1, hardware: true, sky: { mw: 0.5 }, far: 9000, fly: { max: 30 }, env: 0.45 }, make(S, X) {
  const T = S.T, R = S.V.root, mk = stdMat(S), LA = 70, BH = 2.2, TSUN = 4.925491e-6, RSUNG = 1476.625, MPCm = 3.0857e22, LREAL = 4000, EXG = 1.5e19, rnd = SP.rng(150914);
  hwGround(S, { R: 3200, c1: "#3d4a36", c2: "#56603f", fog: "#1a2233", fogD: 1500, y: -0.45 }); hwDome(S, { R: 3600, hor: "#40557a", top: "#0a1020", opacity: 0.55 });
  const dl = hwSunDir(S, -0.45, 0.7, 0.55); if (dl) { dl.color.set("#e6ecff"); dl.intensity = 2.6; }
  const conc = mk("#b9b6ad", 0.85, 0), steel = mk("#aeb4bd", 0.35, 0.7), white = mk("#e9ecef", 0.6, 0.05), blue = mk("#2f5d9c", 0.55, 0.1), dark = mk("#2a2e35", 0.7, 0.2), gold = mk("#c9a03a", 0.3, 0.8);
  const glassM = new T.MeshStandardMaterial({ color: new T.Color("#bfe3ff"), roughness: 0.08, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false }), silica = new T.MeshStandardMaterial({ color: new T.Color("#d9f0ff"), roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.75 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, par = R) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); par.add(m); return m; };
  // ---- барилга байгууламж: зүсэж харуулсан (өндөр хана зөвхөн баруун ба хойд талд, бусад нь зүсэгдсэн суурь хана; дээвэргүй) ----
  const cvTex = (w, hh, draw) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = hh; draw(cv.getContext("2d"), w, hh); const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.anisotropy = 4; return tx; };
  const clad = new T.MeshStandardMaterial({ roughness: 0.6, metalness: 0.25, map: cvTex(64, 64, (c, w, hh) => { for (let i = 0; i < 8; i++) { const g = c.createLinearGradient(i * 8, 0, i * 8 + 8, 0); g.addColorStop(0, "#c3c9cf"); g.addColorStop(0.5, "#f1f3f5"); g.addColorStop(1, "#aab1b9"); c.fillStyle = g; c.fillRect(i * 8, 0, 8, hh); } c.fillStyle = "rgba(60,70,80,.3)"; c.fillRect(0, 0, w, 2); }) });
  const floorM = new T.MeshStandardMaterial({ roughness: 0.8, metalness: 0, map: cvTex(512, 512, (c, w) => { c.fillStyle = "#b5b3ab"; c.fillRect(0, 0, w, w); const r = SP.rng(77);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const vv = 170 + Math.floor(r() * 18); c.fillStyle = "rgb(" + vv + "," + (vv - 2) + "," + (vv - 9) + ")"; c.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); }
    c.strokeStyle = "rgba(70,72,76,.55)"; c.lineWidth = 1; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, w); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); }
    c.strokeStyle = "#d9a91c"; c.lineWidth = 5; c.strokeRect(20, 20, w - 40, w - 40);
    for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * w, rr = 6 + r() * 30, g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, "rgba(60,60,58," + (0.04 + r() * 0.08) + ")"); g.addColorStop(1, "rgba(60,60,58,0)"); c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, rr * 2); } }) });
  const wall = (w, hh, d, x, y, z) => { const geo = new T.BoxGeometry(w, hh, d), uv = geo.attributes.uv, k = Math.max(w, d) / 2.4; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * k, uv.getY(i) * hh / 4.5); return add(geo, clad, x, y, z); };
  const stub = (w, d, x, z) => { wall(w, 1.1, d, x, 0.55, z); add(new T.BoxGeometry(w + 0.02, 0.06, d + 0.02), dark, x, 1.13, z); };
  // төв станц
  add(new T.BoxGeometry(34, 0.45, 34), floorM, 2, -0.22, -2); wall(0.5, 9, 34, -15, 4.5, -2); add(new T.BoxGeometry(0.62, 1.2, 34.1), blue, -15, 9.3, -2);
  for (let i = 0; i < 7; i++) add(new T.BoxGeometry(0.45, 9.6, 0.4), steel, -14.55, 4.8, -18.6 + i * 5.53); add(new T.BoxGeometry(0.5, 0.45, 34), steel, -14.45, 8.3, -2);
  stub(13.8, 0.5, -8.1, -18.75); stub(17.4, 0.5, 10.3, -18.75); stub(0.5, 17, 18.75, -10.5); stub(0.5, 13, 18.75, 8.5); stub(34, 0.5, 2, 14.75);
  { const rk = new T.InstancedMesh(new T.BoxGeometry(0.8, 2.1, 1.1), dark, 8), ld = new T.InstancedMesh(new T.BoxGeometry(0.03, 0.07, 0.8), new T.MeshBasicMaterial({ color: new T.Color("#4ade80") }), 16), tm = new T.Matrix4();
    for (let i = 0; i < 8; i++) { const z = -8.2 + i * 1.32; rk.setMatrixAt(i, tm.makeTranslation(-14.3, 1.05, z)); ld.setMatrixAt(i * 2, tm.makeTranslation(-13.89, 1.75, z)); ld.setMatrixAt(i * 2 + 1, tm.makeTranslation(-13.89, 1.2 + (i % 3) * 0.14, z)); } R.add(rk); R.add(ld); }
  // шиберэн хаалт (gate valve) — хоолой станцаас гарах, орох хэсэгт
  for (const [x, z, ax] of [[9.7, 0, 1], [LA - 2.7, 0, 1], [0, -9.7, 0], [0, -(LA - 2.7), 0]]) { add(new T.CylinderGeometry(1.0, 1.0, 0.4, 24), steel, x, BH, z, ax ? 0 : PI / 2, 0, ax ? PI / 2 : 0); add(new T.BoxGeometry(0.5, 1.5, 0.5), steel, x, BH + 1.5, z); add(new T.BoxGeometry(0.45, BH - 0.9, 0.45), conc, x, (BH - 0.9) / 2, z); }
  // төгсгөлийн станцууд + техникийн байр
  const bldM = mk("#c5c9ce", 0.85, 0), lit = new T.MeshBasicMaterial({ color: new T.Color("#ffcf87") });
  for (const [x, z] of [[LA, 0], [0, -LA]]) { add(new T.BoxGeometry(14, 0.45, 14), floorM, x, -0.22, z);
    if (x) { wall(0.5, 7, 14, x + 7, 3.5, z); wall(14, 7, 0.5, x, 3.5, -7); add(new T.BoxGeometry(0.62, 1.0, 14.1), blue, x + 7, 7.4, z); add(new T.BoxGeometry(14.6, 1.0, 0.62), blue, x, 7.4, -7); stub(0.5, 5.2, x - 6.75, -4.4); stub(0.5, 5.2, x - 6.75, 4.4); stub(14, 0.5, x, 6.75);
      add(new T.BoxGeometry(7, 4, 6), bldM, x + 10.8, 1.55, -3); add(new T.BoxGeometry(7.4, 0.25, 6.4), dark, x + 10.8, 3.65, -3); add(new T.PlaneGeometry(1.1, 2.1), dark, x + 10.8, 0.65, 0.02); add(new T.PlaneGeometry(1.6, 0.8), lit, x + 12.6, 2.2, 0.02); }
    else { wall(14, 7, 0.5, x, 3.5, z - 7); wall(0.5, 7, 14, 7, 3.5, z); add(new T.BoxGeometry(14.1, 1.0, 0.62), blue, x, 7.4, z - 7); add(new T.BoxGeometry(0.62, 1.0, 14.6), blue, 7, 7.4, z); stub(5.2, 0.5, -4.4, z + 6.75); stub(5.2, 0.5, 4.4, z + 6.75); stub(0.5, 14, -6.75, z);
      add(new T.BoxGeometry(6, 4, 7), bldM, 3, 1.55, z - 10.8); add(new T.BoxGeometry(6.4, 0.25, 7.4), dark, 3, 3.65, z - 10.8); add(new T.PlaneGeometry(1.1, 2.1), dark, -0.02, 0.65, z - 10.8, 0, -PI / 2, 0); add(new T.PlaneGeometry(1.6, 0.8), lit, -0.02, 2.2, z - 12.6, 0, -PI / 2, 0); } }
  // вакуум камер (шилэн болгож дотрыг харуулсан), гэрлийн хоолой
  const chamber = (x, z, n) => { const g = new T.Group(); g.position.set(x, 0, z); R.add(g); add(new T.CylinderGeometry(1.7, 1.7, 4.6, 28, 1, true), glassM, 0, 2.5, 0, 0, 0, 0, g); add(new T.SphereGeometry(1.7, 28, 10, 0, TAU, 0, PI / 2), glassM, 0, 4.8, 0, 0, 0, 0, g).scale.y = 0.45; add(new T.CylinderGeometry(1.85, 1.85, 0.3, 28), steel, 0, 0.15, 0, 0, 0, 0, g); add(new T.TorusGeometry(1.72, 0.09, 8, 36), steel, 0, 4.8, 0, PI / 2, 0, 0, g); return g; };
  chamber(0, 0); chamber(7, 0); chamber(0, -7); chamber(LA, 0); chamber(0, -LA); chamber(-7, 0); chamber(0, 7);
  const tubeG = new T.CylinderGeometry(0.62, 0.62, 1, 20, 1, true);
  add(tubeG, glassM, (8.7 + LA - 1.7) / 2, BH, 0, 0, 0, PI / 2).scale.y = LA - 1.7 - 8.7; add(tubeG, glassM, 0, BH, -(8.7 + LA - 1.7) / 2, PI / 2, 0, 0).scale.y = LA - 1.7 - 8.7;
  { const hoopG = new T.TorusGeometry(0.66, 0.07, 6, 20), nH = 2 * 14, im = new T.InstancedMesh(hoopG, steel, nH), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(1, 1, 1);
    for (let i = 0; i < 14; i++) { const s = 10 + (i * (LA - 13)) / 13; im.setMatrixAt(i, m4.compose(v.set(s, BH, 0), q.setFromEuler(e.set(0, PI / 2, 0)), sc)); im.setMatrixAt(14 + i, m4.compose(v.set(0, BH, -s), q.setFromEuler(e.set(0, 0, 0)), sc)); } im.instanceMatrix.needsUpdate = true; R.add(im);
    const legG = new T.BoxGeometry(0.25, BH - 0.6, 0.25), lm = new T.InstancedMesh(legG, conc, nH); for (let i = 0; i < 14; i++) { const s = 10 + (i * (LA - 13)) / 13; lm.setMatrixAt(i, m4.compose(v.set(s, (BH - 0.6) / 2, 0), q.identity(), sc)); lm.setMatrixAt(14 + i, m4.compose(v.set(0, (BH - 0.6) / 2, -s), q, sc)); } lm.instanceMatrix.needsUpdate = true; R.add(lm); }
  // оптик: толь (туршилтын масс) дүүжин дээр
  const optic = (x, z, alongX) => { const g = new T.Group(); g.position.set(x, 0, z); R.add(g); const m = add(new T.CylinderGeometry(0.5, 0.5, 0.32, 32), silica, 0, BH, 0, alongX ? 0 : PI / 2, 0, alongX ? PI / 2 : 0, g);
    add(new T.BoxGeometry(1.5, 0.14, 1.5), steel, 0, 4.1, 0, 0, 0, 0, g); for (const s of [-1, 1]) { add(new T.CylinderGeometry(0.012, 0.012, 4.1 - BH - 0.45, 4), gold, alongX ? 0 : s * 0.42, (4.1 + BH + 0.45) / 2, alongX ? s * 0.42 : 0, 0, 0, 0, g); add(new T.BoxGeometry(0.1, 4.1, 0.1), steel, alongX ? s * 0.7 : s * 0.7, 2.05, alongX ? s * 0.7 : -s * 0.7, 0, 0, 0, g); } return g; };
  const itmx = optic(7, 0, true), itmy = optic(0, -7, false), etmx = optic(LA, 0, true), etmy = optic(0, -LA, false);
  add(new T.CylinderGeometry(0.55, 0.55, 0.07, 32), silica, 0, BH, 0, PI / 2, 0, PI / 4).rotation.set(PI / 2, 0, PI / 4); add(new T.CylinderGeometry(0.06, 0.06, BH - 0.5, 8), steel, 0, (BH - 0.5) / 2, 0);
  add(new T.BoxGeometry(3.2, 1.0, 1.6), dark, -7, 1.0, 0); add(new T.BoxGeometry(2.4, 0.7, 0.8), white, -7, BH - 0.1, 0); add(new T.CylinderGeometry(0.12, 0.12, 0.5, 12), gold, -5.6, BH, 0, 0, 0, PI / 2);
  add(new T.BoxGeometry(1.6, 1.0, 3.2), dark, 0, 1.0, 7); add(new T.BoxGeometry(0.8, 0.8, 0.9), dark, 0, BH, 7.2); const pdL = add(new T.CylinderGeometry(0.28, 0.28, 0.12, 20), new T.MeshBasicMaterial({ color: new T.Color("#400808") }), 0, BH, 6.7, PI / 2, 0, 0);
  { const hu = human(S, S.hw.paint("#2563eb", 0.7), { seed: 2, long: true }); hu.position.set(-4.5, 0, 4.2); hu.rotation.y = -2.6; R.add(hu); }
  // гэрлийн хоолойн бетон нуман хучилт (бодит LIGO-гийн гар бүхэлдээ ийм хучилттай) — станцуудын ойролцоо хоолойг ил үлдээв; доор нь үргэлжилсэн суурь
  { const TH = 1.97, NS = 13, s0c = 22, ag = new T.CylinderGeometry(2.6, 2.6, 2.94, 20, 1, true, -TH, 2 * TH), concC = new T.MeshStandardMaterial({ color: new T.Color("#a8a59c"), roughness: 0.92, metalness: 0, side: T.DoubleSide }), tm = new T.Matrix4();
    const bx = new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0)), bz = new T.Matrix4().makeBasis(new T.Vector3(-1, 0, 0), new T.Vector3(0, 0, 1), new T.Vector3(0, 1, 0)), im = new T.InstancedMesh(ag, concC, NS * 2);
    for (let i = 0; i < NS; i++) { const s = s0c + 1.5 + i * 3.02; im.setMatrixAt(i, tm.makeTranslation(s, 1.0, 0).multiply(bx)); im.setMatrixAt(NS + i, tm.makeTranslation(0, 1.0, -s).multiply(bz)); } im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; R.add(im);
    const rg = new T.RingGeometry(1.05, 2.6, 28, 1, PI / 2 - TH, 2 * TH); for (const s of [s0c, s0c + NS * 3.02]) { add(rg, concC, s, 1.0, 0, 0, PI / 2, 0); add(rg, concC, 0, 1.0, -s); }
    add(new T.BoxGeometry(LA - 26, 0.45, 5.6), conc, 19 + (LA - 26) / 2, -0.225, 0); add(new T.BoxGeometry(5.6, 0.45, LA - 26), conc, 0, -0.225, -19 - (LA - 26) / 2); }
  // ---- талбай: үйлчилгээний зам, оффисын байр, зогсоол, гэрэлтүүлэг, шарилжны бут, алсын уулын хяр ----
  { const asph = mk("#25272b", 0.95, 0), tm = new T.Matrix4(), tq = new T.Quaternion(), te = new T.Euler(), tp = new T.Vector3(), tsc = new T.Vector3(), r = SP.rng(909);
    flag(add(new T.BoxGeometry(LA + 6, 0.1, 4.2), asph, 19 + (LA + 6) / 2, -0.4, 10.2)); flag(add(new T.BoxGeometry(4.2, 0.1, LA + 6), asph, 10.2, -0.4, -19 - (LA + 6) / 2)); flag(add(new T.BoxGeometry(20, 0.1, 30), asph, -27, -0.4, 6)); flag(add(new T.BoxGeometry(420, 0.1, 5), asph, -247, -0.4, 18));
    // оффис (цонхнууд нь гэрэлтэй)
    const win = (em) => cvTex(128, 64, (c, w, hh) => { const rr = SP.rng(5); c.fillStyle = em ? "#000000" : "#b4b9bf"; c.fillRect(0, 0, w, hh); for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { const on = rr() < 0.45; c.fillStyle = on ? "#ffd58a" : em ? "#000000" : "#18202b"; c.fillRect(i * 16 + 3, j * 32 + 8, 10, 14); } });
    add(new T.BoxGeometry(12, 6, 24), new T.MeshStandardMaterial({ map: win(false), emissiveMap: win(true), emissive: new T.Color("#ffffff"), emissiveIntensity: 0.9, roughness: 0.85, metalness: 0 }), -25, 2.55, -6); add(new T.BoxGeometry(12.4, 0.3, 24.4), dark, -25, 5.7, -6);
    { const cg = S.V.merge([[4.4, 0.75, 1.8, 0.55], [2.3, 0.6, 1.6, 1.2]].map(([w, hh, d, y]) => { const g = new T.BoxGeometry(w, hh, d); g.translate(0, y, 0); return g; })), cars = new T.InstancedMesh(cg, mk("#55606e", 0.5, 0.4), 5);
      for (let i = 0; i < 5; i++) cars.setMatrixAt(i, tm.compose(tp.set(-31 + (i % 2) * 6.5, -0.35, -3 + i * 3.4), tq.setFromEuler(te.set(0, (i % 2) * PI + 0.04 * i, 0)), tsc.set(1, 1, 1))); R.add(cars); }
    // гэрлийн шон: шон, толгой, чийдэн, туяа (billboard), газар дээрх гэрлийн толбо
    const LP = [[27, 7.4], [45, 7.4], [63, 12.9], [7.4, -27], [7.4, -45], [12.9, -63], [-19, 16], [-33, -4]], n = LP.length, pole = new T.InstancedMesh(new T.CylinderGeometry(0.07, 0.09, 6.5, 6), steel, n), head = new T.InstancedMesh(new T.BoxGeometry(0.9, 0.12, 0.34), dark, n), bulb = new T.InstancedMesh(new T.SphereGeometry(0.17, 8, 6), lit, n);
    const pool = new T.InstancedMesh(new T.CircleGeometry(8, 24), new T.ShaderMaterial({ uniforms: { uCol: { value: new T.Vector3(1.0, 0.62, 0.3) }, uK: { value: S.lo ? 0.16 : 0.1 } }, transparent: true, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform vec3 uCol; uniform float uK; varying vec2 vUv; void main(){ float rr = length(vUv - 0.5) * 2.0; float I = pow(max(1.0 - rr, 0.0), 1.7); gl_FragColor = vec4(uCol * I * uK, 1.0);" + SP.GLSL.END + "}" }), n);
    const halo = new T.InstancedMesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { uSize: { value: 2.4 }, uCol: { value: new T.Vector3(1.0, 0.66, 0.34) }, uK: { value: S.lo ? 0.7 : 0.45 } }, transparent: true, blending: T.AdditiveBlending, depthWrite: false,
      vertexShader: "uniform float uSize; varying vec2 vQ; void main(){ vec4 c = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * uSize; vQ = position.xy; gl_Position = projectionMatrix * c; }",
      fragmentShader: "uniform vec3 uCol; uniform float uK; varying vec2 vQ; void main(){ float rr = length(vQ); float I = pow(max(1.0 - rr, 0.0), 2.6); gl_FragColor = vec4(uCol * I * uK, 1.0);" + SP.GLSL.END + "}" }), n);
    LP.forEach(([x, z], i) => { pole.setMatrixAt(i, tm.makeTranslation(x, 2.8, z)); head.setMatrixAt(i, tm.makeTranslation(x, 6.05, z)); bulb.setMatrixAt(i, tm.makeTranslation(x, 5.93, z)); halo.setMatrixAt(i, tm.makeTranslation(x, 5.93, z)); pool.setMatrixAt(i, tm.compose(tp.set(x, x < -14 || Math.abs(z - 10.2) < 4 || Math.abs(x - 10.2) < 4 ? -0.33 : -0.43, z), tq.setFromEuler(te.set(-PI / 2, 0, 0)), tsc.set(1, 1, 1))); });
    for (const ms of [pole, head, bulb, pool, halo]) { ms.frustumCulled = false; flag(ms); R.add(ms); } pool.renderOrder = 2; halo.renderOrder = 7;
    // шарилжны бут
    const NBu = S.lo ? 140 : 300, bush = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), mk("#3b4631", 1, 0), NBu); let nb = 0, guard = 0;
    while (nb < NBu && guard++ < 6000) { const a = r() * TAU, d = 14 + r() * 150, x = Math.cos(a) * d + 22, z = Math.sin(a) * d - 22;
      if ((x > -17 && x < 21 && z > -21 && z < 17) || (Math.abs(z) < 4 && x > 0 && x < LA + 9) || (Math.abs(x) < 4 && z < 0 && z > -LA - 9) || (Math.abs(z - 10.2) < 3.2 && x > 15) || (Math.abs(x - 10.2) < 3.2 && z < -15) || (x < -14 && x > -39 && z > -20 && z < 23) || (x < -30 && Math.abs(z - 18) < 4) || (x > LA - 8 && x < LA + 16 && Math.abs(z) < 9) || (z < -LA + 8 && z > -LA - 16 && Math.abs(x) < 9)) continue;
      const s = 0.45 + r() * 0.8; bush.setMatrixAt(nb++, tm.compose(tp.set(x, -0.45 + s * 0.28, z), tq.setFromEuler(te.set(0, r() * 6, 0)), tsc.set(s, s * 0.62, s))); }
    bush.count = nb; bush.instanceMatrix.needsUpdate = true; bush.frustumCulled = false; flag(bush); R.add(bush);
    // алсын уулын хяр (бараан дүрс)
    const N = 200, nz = S.noise3(41), pos = new Float32Array((N + 1) * 6), idx = [];
    for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, hh = 30 + 330 * nz(Math.cos(a) * 2.4 + 5, Math.sin(a) * 2.4, 0.3, 4) ** 2, x = Math.cos(a) * 2700, z = Math.sin(a) * 2700; pos.set([x, -3, z, x, hh, z], i * 6); if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const hg = new T.BufferGeometry(); hg.setAttribute("position", new T.BufferAttribute(pos, 3)); hg.setIndex(idx); R.add(flag(new T.Mesh(hg, new T.MeshBasicMaterial({ color: new T.Color("#0c121d"), side: T.DoubleSide })))); }
  // лазер туяа
  const beamM = (c, k) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false }), bg = new T.CylinderGeometry(0.05, 0.05, 1, 8, 1, true);
  const mkBeam = (mat) => { const m = new T.Mesh(bg, mat); m.renderOrder = 6; R.add(m); return m; }, bIn = mkBeam(beamM("#ff3020", 1.6)), bX = mkBeam(beamM("#ff3020", 1.6)), bY = mkBeam(beamM("#ff3020", 1.6)), outM = beamM("#ff3020", 1.6), bOut = mkBeam(outM);
  const setBeam = (m, x1, z1, x2, z2) => { const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz); m.position.set((x1 + x2) / 2, BH, (z1 + z2) / 2); m.scale.set(1, len, 1); m.rotation.set(PI / 2, 0, -Math.atan2(dx, dz)); };
  setBeam(bIn, -5.4, 0, 0, 0); setBeam(bOut, 0, 0, 0, 6.7);
  // чөлөөт массын цагираг + долгионы фронт (эх үүсвэрийн чиглэлд)
  const NR = 28, ringM = new T.InstancedMesh(new T.SphereGeometry(0.3, 12, 10), new T.MeshBasicMaterial({ color: new T.Color("#67e8f9") }), NR); ringM.frustumCulled = false; R.add(ringM);
  const ringLn = new T.LineLoop(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array(NR * 3), 3)), new T.LineBasicMaterial({ color: new T.Color("#67e8f9"), transparent: true, opacity: 0.6 })); ringLn.frustumCulled = false; R.add(ringLn);
  const frontM = new T.MeshBasicMaterial({ color: new T.Color("#8b5cf6"), transparent: true, opacity: 0.1, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }), fronts = [0, 1, 2].map(() => { const m = new T.Mesh(new T.RingGeometry(5, 9.5, 48), frontM); m.renderOrder = 5; R.add(m); return m; });
  const srcLn = new T.Line(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array(6), 3)), new T.LineBasicMaterial({ color: new T.Color("#c4b5fd"), transparent: true, opacity: 0.7 })); srcLn.frustumCulled = false; R.add(srcLn);
  // хяналтын дэлгэц (осциллограф): h(t)
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 224; const cx = cv.getContext("2d"), ctex = new T.CanvasTexture(cv); ctex.colorSpace = T.SRGBColorSpace;
  const scope = add(new T.PlaneGeometry(11, 4.8), new T.MeshBasicMaterial({ map: ctex }), -14.6, 5.2, -3, 0, PI / 2, 0); add(new T.BoxGeometry(0.2, 5.3, 11.5), dark, -14.75, 5.2, -3);
  const kv = new T.Vector3(), nv = new T.Vector3(0, 1, 0), pv = new T.Vector3(), qv = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3(), rc = new T.Vector3(), tv = new T.Vector3(), m4 = new T.Matrix4(), Yv = new T.Vector3(0, 1, 0), Zv = new T.Vector3(0, 0, 1), pSrc = new T.Vector3();
  S.mark(new T.Vector3(-7, 3.4, 0), "Лазер 1064 нм", { color: "#fca5a5" }); S.mark(new T.Vector3(0, 6.2, 0), "Цацраг хуваагч", { color: "#e2e8f0" }); const mEx = S.mark(new T.Vector3(LA, 6.3, 0), "X гарын толь", { color: "#bae6fd" }), mEy = S.mark(new T.Vector3(0, 6.3, -LA), "Y гарын толь", { color: "#bae6fd" });
  S.mark(new T.Vector3(0, 3.6, 7.6), "Фотодетектор", { color: "#fca5a5" }); const mRing = S.mark(() => rc, "Чөлөөт массын цагираг", { color: "#a5f3fc" }), mSrc = S.mark(() => pSrc, "Эх үүсвэр рүү", { color: "#ddd6fe" }); S.mark(new T.Vector3(-14.4, 8.4, -3), "Хяналтын дэлгэц: h(t)", { color: "#cbd5e1" });
  S.target({ k: "corner", n: "Төв станц (цацраг хуваагч)", pos: [0, 2.5, 0], r: 6 }); S.target({ k: "ex", n: "X гарын төгсгөл", pos: [LA, 2.5, 0], r: 5 }); S.target({ k: "ey", n: "Y гарын төгсгөл", pos: [0, 2.5, -LA], r: 5 }); S.target({ k: "ring", n: "Чөлөөт массын цагираг", pos: rc, r: 9 }); S.target({ k: "scope", n: "Хяналтын дэлгэц", pos: [-13, 5.2, -3], r: 5 });
  let st = "wait", tw = 0, ts = 0, src = GW_SRC[0], Mc = 28, tc = 1e-4, tau0 = 0.17, fPk = 150, tRd = 0.004, fRd = 250, hPkPhase = 0, Ttot = 0.2, trace = [], hp = 0, hx = 0, hdet = 0, dLx = 0, dLy = 0, peak = 0, res = null, want = false, n = 0, rs = new Set(), lastTr = -1, fNow = 0, dirty = true, wavePh = 0;
  const geom = { Fp: 1, Fx: 0, xx: [0, 0], yy: [0, 0] };
  function setup() { src = GW_SRC.find((q) => q[0] === X.p.src) || GW_SRC[0]; const m1 = src[2], m2 = src[3], Mt = m1 + m2; Mc = Math.pow(m1 * m2, 0.6) / Math.pow(Mt, 0.2); tc = Mc * TSUN; tau0 = 1245 * tc; fPk = 150 * (65 / Mt); fRd = 250 * (62 / (Mt * 0.95)); tRd = 0.004 * ((Mt * 0.95) / 62);
    Ttot = tau0 + 6 * tRd; angles(); }
  const fOf = (tau) => (1 / PI) * Math.pow(5 / (256 * Math.max(tau, 1e-9)), 0.375) * Math.pow(tc, -0.625), h0Of = (f) => (4 / (+X.p.r * MPCm)) * Math.pow(Mc * RSUNG, 5 / 3) * Math.pow((PI * f) / 299792458, 2 / 3);
  const tauPk = () => (5 / 256) * Math.pow(PI * fPk, -8 / 3) * Math.pow(tc, -5 / 3), phOf = (tau) => 2 * Math.pow(tau / (5 * tc), 0.625);
  function angles() { const th = +X.p.th * D2R, ph = +X.p.ph * D2R, ps = +X.p.psi * D2R; nv.set(Math.sin(th) * Math.cos(ph), Math.cos(th), -Math.sin(th) * Math.sin(ph)); kv.copy(nv).negate();
    if (Math.abs(kv.y) > 0.999) e1.set(1, 0, 0); else e1.crossVectors(kv, Yv).normalize(); e2.crossVectors(kv, e1).normalize(); pv.copy(e1).multiplyScalar(Math.cos(ps)).addScaledVector(e2, Math.sin(ps)); qv.copy(e1).multiplyScalar(-Math.sin(ps)).addScaledVector(e2, Math.cos(ps));
    geom.xx[0] = pv.x * pv.x - qv.x * qv.x; geom.xx[1] = 2 * pv.x * qv.x; geom.yy[0] = pv.z * pv.z - qv.z * qv.z; geom.yy[1] = 2 * pv.z * qv.z; geom.Fp = 0.5 * (geom.xx[0] - geom.yy[0]); geom.Fx = 0.5 * (geom.xx[1] - geom.yy[1]);
    rc.set(0, BH + 3, 0).addScaledVector(nv, 13); pSrc.copy(rc).addScaledVector(nv, 9); const p = srcLn.geometry.attributes.position; p.setXYZ(0, rc.x, rc.y, rc.z); p.setXYZ(1, rc.x + nv.x * 400, rc.y + nv.y * 400, rc.z + nv.z * 400); p.needsUpdate = true;
    mSrc.set("Эх үүсвэр рүү · r = " + fmt.num(+X.p.r, 4) + " Мпк"); dirty = true; }
  function wave(t) { // t — цонхны эхнээс (с) → hp, hx (эх үүсвэрийн h₊, h×), давтамж
    const ci = Math.cos(+X.p.inc * D2R), ap = (1 + ci * ci) / 2, tpk = tauPk(), tin = tau0 - tpk;
    if (t <= tin) { const tau = tau0 - t, f = fOf(tau), h0 = h0Of(f), P = hPkPhase - phOf(tau); fNow = f; hp = h0 * ap * Math.cos(P); hx = h0 * ci * Math.sin(P); }
    else { const x = t - tin, h0 = h0Of(fPk) * Math.exp(-x / tRd), fr = fPk + (fRd - fPk) * (1 - Math.exp(-x / (tRd * 0.6))), P = hPkPhase - phOf(tpk) + TAU * (fPk * x + (fRd - fPk) * (x + tRd * 0.6 * (Math.exp(-x / (tRd * 0.6)) - 1))); fNow = fr; hp = h0 * ap * Math.cos(P); hx = h0 * ci * Math.sin(P); }
    const hxx = hp * geom.xx[0] + hx * geom.xx[1], hyy = hp * geom.yy[0] + hx * geom.yy[1]; dLx = 0.5 * hxx * LREAL; dLy = 0.5 * hyy * LREAL; hdet = 0.5 * (hxx - hyy); }
  function pose() { const gx = clamp(dLx / LREAL * LA * EXG, -4, 4), gy = clamp(dLy / LREAL * LA * EXG, -4, 4); etmx.position.x = LA + gx; etmy.position.z = -LA - gy; setBeam(bX, 0, 0, LA + gx - 0.2, 0); setBeam(bY, 0, 0, 0, -LA - gy + 0.2);
    const sig = clamp(Math.abs(hdet) / 1e-21, 0, 1.5); outM.opacity = 0.12 + 0.6 * sig; pdL.material.color.setRGB(0.25 + 1.2 * sig, 0.03 + 0.15 * sig, 0.03); bOut.scale.x = bOut.scale.z = 0.6 + 1.2 * sig;
    const sP = clamp((hp / 1e-21) * 0.3, -0.6, 0.6), sX = clamp((hx / 1e-21) * 0.3, -0.6, 0.6), RR = 6, p = ringLn.geometry.attributes.position;
    for (let i = 0; i < NR; i++) { const a = (i / NR) * TAU, ca = Math.cos(a), sa = Math.sin(a), cp = ca + 0.5 * (sP * ca + sX * sa), cq = sa + 0.5 * (-sP * sa + sX * ca); tv.copy(rc).addScaledVector(pv, cp * RR).addScaledVector(qv, cq * RR); p.setXYZ(i, tv.x, tv.y, tv.z); ringM.setMatrixAt(i, m4.makeTranslation(tv.x, tv.y, tv.z)); }
    p.needsUpdate = true; ringM.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 3; i++) { const s = ((wavePh + i / 3) % 1) * 26, f = fronts[i]; f.position.copy(rc).addScaledVector(nv, 14 - s); f.quaternion.setFromUnitVectors(Zv, nv); } frontM.opacity = (st === "run" ? 0.05 + 0.13 * clamp(Math.hypot(hp, hx) / 1.5e-21, 0, 1) : 0.025) * (S.lo ? 1 : 0.5); }
  function drawScope() { const W = 512, H = 224, sc = Math.max(peakScale(), 0.25e-21); cx.fillStyle = "#06101c"; cx.fillRect(0, 0, W, H); cx.strokeStyle = "#1e3a5f"; cx.lineWidth = 1; cx.beginPath(); for (let i = 1; i < 8; i++) { cx.moveTo((i * W) / 8, 0); cx.lineTo((i * W) / 8, H); } for (let i = 1; i < 4; i++) { cx.moveTo(0, (i * H) / 4); cx.lineTo(W, (i * H) / 4); } cx.stroke();
    cx.strokeStyle = "#4ade80"; cx.lineWidth = 2; cx.beginPath(); for (let i = 0; i < trace.length; i++) { const x = (trace[i][0] / Ttot) * W, y = H / 2 - (trace[i][1] / sc) * (H * 0.42); if (i) cx.lineTo(x, y); else cx.moveTo(x, y); } cx.stroke();
    cx.fillStyle = "#cbd5e1"; cx.font = "16px sans-serif"; cx.fillText("h(t) · ±" + (sc * 1e21).toFixed(2) + "×10⁻²¹", 10, 20); cx.fillText((Ttot * 1000).toFixed(0) + " мс", W - 70, H - 10); if (fNow > 0 && st === "run") cx.fillText("f = " + fNow.toFixed(0) + " Гц", W - 110, 20); ctex.needsUpdate = true; }
  const peakScale = () => { const ci = Math.cos(+X.p.inc * D2R); return h0Of(fPk) * Math.max(Math.hypot(geom.Fp * (1 + ci * ci) / 2, geom.Fx * ci), 0.08) * 1.25 + 2.5e-22; };
  function begin() { st = "run"; ts = 0; trace = []; peak = 0; lastTr = -1; hPkPhase = rnd() * TAU; res = null; }
  function finish() { st = "done"; tw = 0; const ci = Math.cos(+X.p.inc * D2R), tru = h0Of(fPk) * Math.hypot(geom.Fp * (1 + ci * ci) / 2, geom.Fx * ci), meas = Math.abs(tru + 4e-23 * SP.gauss(rnd)); res = { h: meas, dL: meas * LREAL, snr: tru / 5e-23, r: +X.p.r }; hp = hx = hdet = dLx = dLy = 0; pose(); if (want) record(); X.step(0); }
  function record() { want = false; if (!res) return; n++; rs.add(res.r); const det = res.snr >= 8;
    X.row([src[1].split(" (")[0], res.r, +X.p.th, +X.p.ph, +X.p.psi, +X.p.inc, +(res.dL * 1e18).toFixed(2), +(res.h * 1e21).toFixed(3), +(res.h * 1e21 * res.r / 1000).toFixed(3), det ? "SNR ≈ " + res.snr.toFixed(0) : "шуугианд далд (SNR " + res.snr.toFixed(1) + ")"]); X.plot(0, +(1000 / res.r).toFixed(3), +(res.h * 1e21).toFixed(3)); X.step(1);
    if (n >= 4 && rs.size >= 3) { X.step(2); X.result("<b>h ∝ 1/r:</b> график шулуун гарч, h·r үржвэр тогтмол байна. Гэрлийн урсгал 1/r²-аар сулардаг бол детектор долгионы <b>далайцыг</b> хэмждэг тул дохио зөвхөн 1/r-ээр буурна — мэдрэмжийг 2 дахин сайжруулбал 2 дахин хол, 8 дахин их эзэлхүүнийг «сонсоно». 410 Мпк-ийн хос хар нүх 4 км гарыг ердөө ≈ " + (res.dL * 1e18).toFixed(1) + "×10⁻¹⁸ м-ээр (протоны диаметрийн ~1/400) өөрчилнө. Долгион гарын тэгш хуваагчийн дагуу (φ = 45°, хэвтээ чиглэлээс) ирвэл хоёр гар адил сунаж дохио алга болно — тиймээс дэлхий даяар хэд хэдэн детектор хэрэгтэй."); } }
  let vw = 0; function view(sec) { if (vw) S.frame({ center: [LA * 0.42, 4, -LA * 0.42], w: LA * 1.75, h: 62, dir: [-0.55, 0.55, 1] }, sec); else S.view({ pos: [-5, 8, 34], target: [2, 9, -4] }, sec); }
  S.clock.text = () => (st === "run" ? "Долгион өнгөрч байна · t = " + (ts * 1000).toFixed(0) + " мс · f = " + fNow.toFixed(0) + " Гц (" + fmt.num(9 / Ttot, 2) + " дахин удаашруулсан)" : "Детектор хүлээж байна — зөвхөн шуугиан");
  return {
    goal: "Гравитацийн долгионыг <b>яаж барьдаг вэ?</b> LIGO маягийн лазер интерферометрээр долгион өнгөрөхөд хоёр гарын урт хэрхэн ээлжлэн сунаж агшихыг харж, <b>h = ΔL/L</b>-ийг хэмжинэ. Эх үүсвэрийн зайг өөрчилж <b>далайц 1/r-ээр</b> буурдгийг графикаар баталж, долгионы ирэх чиглэл, туйлшрал детекторын хариуд хэрхэн нөлөөлдгийг (антенны диаграмм) судална.",
    kit: ["Майкельсоны интерферометр: лазер, цацраг хуваагч, дүүжлэгдсэн 4 толь (туршилтын масс), фотодетектор", "Вакуум хоолойт хоёр гар (бодитоор 4 км; загварт 70 м болгож шахсан)", "Чөлөөт массын цагираг — долгионы орон зайг сунгах үйлдлийг харуулна (×10¹⁹ өсгөсөн)", "Хяналтын дэлгэц: h(t) дохио, шуугиан"],
    theory: "Гравитацийн долгион бол орон зайн <b>сунал–агшилтын</b> долгион: тархах чиглэлд хөндлөн нэг тэнхлэгээр сунгахдаа перпендикуляр тэнхлэгээр шахна. Харьцангуй өөрчлөлт <b>h = ΔL/L</b>; хоёр туйлшрал: h₊ ба h× (45° эргэсэн).<br>Интерферометрийн хоёр гар эсрэгээр өөрчлөгдөх тул буцаж нийлсэн гэрлийн фазын зөрүү гарч, харанхуй гаралтад гэрэл нэвчинэ: <b>h = (ΔL<sub>x</sub> − ΔL<sub>y</sub>)/L</b>.<br>Нийлж буй хосын далайц: <b>h₀ = (4/r)·(GM<sub>c</sub>/c²)<sup>5/3</sup>·(πf/c)<sup>2/3</sup></b> — зайд урвуу пропорциональ. M<sub>c</sub> = (m₁m₂)<sup>3/5</sup>/(m₁+m₂)<sup>1/5</sup>.<br>Ойртох тусам давтамж, далайц өсөх «жиргээ» (чирп): f ∝ τ<sup>−3/8</sup>.<br>Детекторын хариу чиглэлээс хамаарна: h = F₊h₊ + F×h×, оройгоос (θ = 0) ирэхэд хамгийн их, гарын тэгш хуваагчийн дагуу хэвтээ ирэхэд тэг.",
    safety: "Гарыг 4 км-ээс 70 м болгож шахсан, толь, туяаг томруулсан; толины шилжилт, цагиргийн хэв гажилтыг ≈ 10¹⁹ дахин өсгөсөн (бодит ΔL ≈ 10⁻¹⁸ м). Лазер нь хэт улаан туяа — нүдэнд харагдахгүй, энд улаанаар зурав. Долгионы хэлбэр ньютоны ойролцоолол + унтрах «хонхны дуу». Шуугианы түвшинг нэг тоогоор (5×10⁻²³) төлөөлүүлсэн. Гарын доторх Фабри–Перогийн резонаторыг зураагүй.",
    steps: ["Долгион өнгөрөхөд цагираг зууван болж, хоёр гарын төгсгөлийн толь ээлжлэн холдож ойртохыг ажигла.", "«Бүртгэх» дарж ΔL, h-ийн оргил утгыг хүснэгтэд оруул.", "Эх үүсвэрийн зайг 200, 800, 1600, 3000 Мпк болгож тус бүрд бүртгэ — графикаас h ∝ 1/r-ийг шалга.", "Зенитийн өнцөг θ = 90°, азимут φ = 45° болгож дохио яагаад алга болохыг тайлбарла.", "Туйлшралын өнцөг ψ, хазайлт ι-г өөрчилж цагиргийн хэв гажилт ба дохионы хэмжээг харьцуул.", "Хүнд, хөнгөн хосын дохионы давтамж, үргэлжлэх хугацааг дэлгэц дээр харьцуул."],
    params: [
      { k: "src", n: "Эх үүсвэр", opts: GW_SRC.map((q) => [q[0], q[1]]), v: "bbh" },
      { k: "r", n: "Эх үүсвэр хүртэлх зай", u: "Мпк", min: 100, max: 3000, step: 50, v: 400 },
      { k: "th", n: "Ирэх чиглэл: зенитийн өнцөг θ", u: "°", min: 0, max: 90, step: 5, v: 30 },
      { k: "ph", n: "Азимут φ (X гараас)", u: "°", min: 0, max: 90, step: 5, v: 0 },
      { k: "psi", n: "Туйлшралын өнцөг ψ", u: "°", min: 0, max: 90, step: 5, v: 0 },
      { k: "inc", n: "Тойрог замын хазайлт ι", u: "°", min: 0, max: 90, step: 5, v: 0 },
    ],
    actions: [{ k: "go", n: "Долгион илгээх", icon: "zap" }, { k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "view", n: "Төв станц / бүхэлд нь харах", icon: "eye" }],
    chart: { x: "1 / r, Гпк⁻¹", y: "Оргил h, ×10⁻²¹", type: "scatter", fit: true, series: [{ n: "Хэмжилт", c: "#7c3aed" }] },
    cols: ["Эх үүсвэр", "r, Мпк", "θ, °", "φ, °", "ψ, °", "ι, °", "ΔL, 10⁻¹⁸ м", "h, 10⁻²¹", "h·r, 10⁻²¹·Гпк", "Илрүүлэлт"],
    reset() { n = 0; rs = new Set(); want = false; st = "wait"; tw = 0.4; vw = 0; setup(); hp = hx = hdet = dLx = dLy = 0; trace = []; pose(); drawScope(); view(0); S.card(null); },
    onParam(k) { setup(); pose(); if (k === "r") X.step(2); if (k === "th" || k === "ph") X.step(3); if (k === "psi" || k === "inc") X.step(4); if (k === "src") X.step(5); if (st !== "run") { st = "wait"; tw = 0.9; } S.V.wake(); },
    onAction(k) { if (k === "go") { begin(); return; } if (k === "view") { vw = 1 - vw; view(0.9); return; } if (res && st !== "run") record(); else { want = true; X.note("Долгион өнгөрч дуусмагц автоматаар бүртгэнэ."); } },
    tick(dt) { wavePh = (wavePh + dt * 0.35) % 1;
      if (st === "wait") { tw += dt; if (tw > 1.3) begin(); if (dirty) { dirty = false; pose(); } }
      else if (st === "run") { let rem = (dt * Ttot) / 9; const hs = Ttot / 900; while (rem > 1e-12 && ts < Ttot) { const h = Math.min(rem, hs); ts += h; rem -= h; wave(ts); const i = Math.floor((ts / Ttot) * 600); if (i !== lastTr) { lastTr = i; trace.push([ts, hdet + 5e-23 * SP.gauss(rnd)]); } }
        pose(); drawScope(); if (ts >= Ttot) finish(); }
      else { tw += dt; if (tw > 3.5) { st = "wait"; tw = 0; } }
    },
    read() { const ci = Math.cos(+X.p.inc * D2R), F = Math.hypot(geom.Fp * (1 + ci * ci) / 2, geom.Fx * ci); return [["Чирп масс M_c", Mc.toFixed(1), "M☉"], ["Давтамж f", st === "run" ? fNow.toFixed(0) : "—", "Гц"], ["Агшны h", (hdet * 1e21).toFixed(3), "×10⁻²¹"], ["ΔL_x − ΔL_y", ((dLx - dLy) * 1e18).toFixed(2), "×10⁻¹⁸ м"], ["Антенны коэффициент", F.toFixed(2)], ["Сүүлийн оргил h", res ? (res.h * 1e21).toFixed(3) : "—", "×10⁻²¹"]]; },
    busy: () => st === "run",
    snap: () => ({ n, vw }), load(s) { if (Number.isFinite(s.n)) n = s.n; if ((s.vw === 0 || s.vw === 1) && s.vw !== vw) { vw = s.vw; view(0); } },
  };
} };

/*__NEXT__*/

L.sim("sph", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
