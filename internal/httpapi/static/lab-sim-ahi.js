/* surgalt.mn — сансар судлалын хөдөлгүүр «ahi»: «Сансар судлалын түүх ба ирээдүй» салбарын эхний 8 лаборатори (spacehist-1 … spacehist-8). Kit: lab-sim-spk.js (SGSpace).
   Түүхийг цаг хугацааны шугам, хөрөг зургаар биш, тухайн үеийн ХЭМЖИЛТИЙГ өөрөө дахин хийж, гарсан тоогоо орчин үеийн утгатай жишиж судална:
     m01 — Эртний одон орон: Эратосфены аргаар Дэлхийн тойргийг үд дундын сүүдрээс; Гиппархын аргаар тэнхлэгийн прецессийг одны уртрагаас
     m02 — Монгол уламжлал: гэрийн тооноор туссан нарны толбо — цаг ба хуанли; Алтан гадсын өндрөөс өргөрөг; Мичид–Сарны тохиол (эфемеридээс)
     m03 — Нарны цаг: хэвтээ / босоо / экваторын цагийг угсарч чиглүүлэх; сүүдрийн цаг ба цагийн цагийн зөрүү → цагийн тэгшитгэл, уртрагийн засвар, аналемма
     m04 — Сарны хуанли: шинэ сарын агшнуудаас синод сар; 12 сарын жилийн гулсалт; илүү сар; Метоны 19 жилийн мөчлөгийг эфемеридээр шалгах
     m05 — Ажиглалтын түүх: Тихо Брагегийн нүдэн ажиглалт → Кеплерийн гурвалжлал: 687 хоногийн зайтай хос ажиглалтаас Ангарагийн тойрог замыг цэг цэгээр босгох
     m06 — Галилеогийн дуран (1610): Бархасбадийн нэргүй дөрвөн «од»-ыг шөнө бүр тэмдэглэж үе, радиусыг олох (T² ∝ a³); Сугарын фаз ба хэмжээ
     m07 — Хаббл: 1990 оны бөмбөлөг гажиг (толины зах 2.2 мкм) ба 1993 оны залруулга — 0.1″ доторх энергийн хувь; Гүн орон: өртөлт → галактикийн тоо
     m08 — Жеймс Уэбб: 18 сегментийг зэрэгцүүлж фазчлах (интерференцийн зураг); яагаад хэт улаан вэ — улаан шилжилт ба тоосны бүдгэрэл шүүлтүүр бүрд
   Эх сурвалж: Сар, Нарны байрлал — J. Meeus «Astronomical Algorithms» (1998) 25, 47-р бүлэг; ерөнхий прецесс 5028.796″/зуун (IAU 2006);
   хотуудын координат — орчин үеийн газарзүйн утга; Хабблын толь: R = 11.04 м, K = −1.0139 (төсөл −1.0023) — Allen нар «The Hubble Space Telescope Optical Systems Failure Report» (NASA, 1990);
   тоосны бүдгэрлийн хууль — Rieke & Lebofsky (1985); JWST: 18 сегмент, тал хоорондоо 1.32 м, нийт 6.5 м (NASA/STScI). «Ойролцоо» гэж тэмдэглэсэн утгууд — ой санамжаас. */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { B, C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const MODES = {};

/*#MATH0 — цэвэр тооцоо (node дээр тусад нь шалгасан) */
const PI = Math.PI, TAU2 = 2 * Math.PI, DR = Math.PI / 180, EPS = 23.4393 * DR, JD2000 = 2451545, AUK = 149597870.7, TROP = 365.24219, SYN = 29.530589;
// Сарын геоцентр эклиптик байрлал — Meeus «Astronomical Algorithms» 47-р бүлгийн гол гишүүд [D, M, M′, F, Σl (10⁻⁶ °), Σr (м)]
const ML = [[0,0,1,0,6288774,-20905355],[2,0,-1,0,1274027,-3699111],[2,0,0,0,658314,-2955968],[0,0,2,0,213618,-569925],[0,1,0,0,-185116,48888],[0,0,0,2,-114332,-3149],[2,0,-2,0,58793,246158],[2,-1,-1,0,57066,-152138],[2,0,1,0,53322,-170733],[2,-1,0,0,45758,-204586],[0,1,-1,0,-40923,-129620],[1,0,0,0,-34720,108743],[0,1,1,0,-30383,104755],[2,0,0,-2,15327,10321],[0,0,1,2,-12528,0],[0,0,1,-2,10980,79661],[4,0,-1,0,10675,-34782],[0,0,3,0,10034,-23210],[4,0,-2,0,8548,-21636],[2,1,-1,0,-7888,24208],[2,1,0,0,-6766,30824],[1,0,-1,0,-5163,-8379],[1,1,0,0,4987,-16675],[2,-1,1,0,4036,-12831],[2,0,2,0,3994,-10445],[4,0,0,0,3861,-11650],[2,0,-3,0,3665,14403],[0,1,-2,0,-2689,-7003],[2,0,-1,2,-2602,0],[2,-1,-2,0,2390,10056],[1,0,1,0,-2348,6322],[2,-2,0,0,2236,-9884],[0,1,2,0,-2120,5751],[0,2,0,0,-2069,0],[2,-2,-1,0,2048,-4950],[2,0,1,-2,-1773,4130],[2,0,0,2,-1595,0],[4,-1,-1,0,1215,-3958],[0,0,2,2,-1110,0],[3,0,-1,0,-892,3258],[2,1,1,0,-810,2616],[4,-1,-2,0,759,-1897],[0,2,-1,0,-713,-2117],[2,2,-1,0,-700,2354],[2,1,-2,0,691,0],[2,-1,0,-2,596,0],[4,0,1,0,549,-1423],[0,0,4,0,537,-1117],[4,-1,0,0,520,-1571],[1,0,-2,0,-487,-1739]];
const MBT = [[0,0,0,1,5128122],[0,0,1,1,280602],[0,0,1,-1,277693],[2,0,0,-1,173237],[2,0,-1,1,55413],[2,0,-1,-1,46271],[2,0,0,1,32573],[0,0,2,1,17198],[2,0,1,-1,9266],[0,0,2,-1,8822],[2,-1,0,-1,8216],[2,0,-2,-1,4324],[2,0,1,1,4200],[2,1,0,-1,-3359],[2,-1,-1,1,2463],[2,-1,0,1,2211],[2,-1,-1,-1,2065],[0,1,-1,-1,-1870],[4,0,-1,-1,1828],[0,1,0,1,-1794],[0,0,0,3,-1749],[0,1,-1,1,-1565],[1,0,0,1,-1491],[0,1,1,1,-1475],[0,1,1,-1,-1410],[0,1,0,-1,-1344],[1,0,0,-1,-1335],[0,0,3,1,1107],[4,0,0,-1,1021],[4,0,-1,1,833]];
const norm = (a) => ((a % TAU2) + TAU2) % TAU2, wrap = (a) => { a = norm(a); return a > PI ? a - TAU2 : a; };
// jd — UT; ΔT ≈ 70 с (2020-иод он; түүхэн огноонд ΔT-г тооцоогүй — зөрүү хэдэн минут)
function moonEcl(jd, out) {
  const T = (jd + 70 / 86400 - JD2000) / 36525, T2 = T * T;
  const Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T2, D = (297.8501921 + 445267.1114034 * T - 0.0018819 * T2) * DR, M = (357.5291092 + 35999.0502909 * T - 0.0001536 * T2) * DR,
    Mp = (134.9633964 + 477198.8675055 * T + 0.0087414 * T2) * DR, F = (93.272095 + 483202.0175233 * T - 0.0036539 * T2) * DR, E = 1 - 0.002516 * T,
    A1 = (119.75 + 131.849 * T) * DR, A2 = (53.09 + 479264.29 * T) * DR, A3 = (313.45 + 481266.484 * T) * DR, LpR = Lp * DR;
  let sl = 0, sr = 0, sb = 0;
  for (const q of ML) { const a = q[0] * D + q[1] * M + q[2] * Mp + q[3] * F, e = q[1] === 0 ? 1 : Math.abs(q[1]) === 1 ? E : E * E; sl += q[4] * e * Math.sin(a); sr += q[5] * e * Math.cos(a); }
  for (const q of MBT) { const a = q[0] * D + q[1] * M + q[2] * Mp + q[3] * F, e = q[1] === 0 ? 1 : Math.abs(q[1]) === 1 ? E : E * E; sb += q[4] * e * Math.sin(a); }
  sl += 3958 * Math.sin(A1) + 1962 * Math.sin(LpR - F) + 318 * Math.sin(A2);
  sb += -2235 * Math.sin(LpR) + 382 * Math.sin(A3) + 175 * Math.sin(A1 - F) + 175 * Math.sin(A1 + F) + 127 * Math.sin(LpR - Mp) - 115 * Math.sin(LpR + Mp);
  out.lon = norm((Lp + sl / 1e6) * DR); out.lat = (sb / 1e6) * DR; out.r = 385000.56 + sr / 1000; return out;
}
// Нарны геоцентр эклиптик уртраг (рад), зай (км) — Meeus 25-р бүлэг (±0.01°)
function sunEcl(jd, out) {
  const T = (jd + 70 / 86400 - JD2000) / 36525, L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T, M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * DR, e = 0.016708634 - 0.000042037 * T;
  const Cc = (1.914602 - 0.004817 * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
  out.lon = norm((L0 + Cc) * DR); out.r = (1.000001018 * (1 - e * e)) / (1 + e * Math.cos(M + Cc * DR)) * AUK; return out;
}
const _m = {}, _s = {}, _q = {};
function ecl2eq(lon, lat, out) { const sl = Math.sin(lon), cl = Math.cos(lon), sb = Math.sin(lat), cb = Math.cos(lat), se = Math.sin(EPS), ce = Math.cos(EPS); out.ra = norm(Math.atan2(sl * cb * ce - sb * se, cl * cb)); out.dec = Math.asin(sb * ce + cb * se * sl); return out; }
function eq2ecl(ra, dec, out) { const se = Math.sin(EPS), ce = Math.cos(EPS); out.lon = norm(Math.atan2(Math.sin(ra) * ce + Math.tan(dec) * se, Math.cos(ra))); out.lat = Math.asin(Math.sin(dec) * ce - Math.cos(dec) * se * Math.sin(ra)); return out; }
const gmstR = (jd) => norm((280.46061837 + 360.98564736629 * (jd - JD2000)) * DR);
// хэвтээ координатын нэгж вектор: X — зүүн, Y — дээш, −Z — хойд (H = LST − RA)
function horiz(ra, dec, lat, lst, o) { const H = lst - ra, cd = Math.cos(dec), sd = Math.sin(dec), cl = Math.cos(lat), sl = Math.sin(lat); o.x = -cd * Math.sin(H); o.y = sl * sd + cl * cd * Math.cos(H); o.z = -(cl * sd - sl * cd * Math.cos(H)); return o; }
// Нар: o.{x,y,z} хэвтээ чиглэл, H цагийн өнцөг (жинхэнэ нарны цаг = 12ц + H/15°), dec, ra, lon
function sunHor(jd, lat, lonE, o) { sunEcl(jd, _s); ecl2eq(_s.lon, 0, _q); const lst = gmstR(jd) + lonE; horiz(_q.ra, _q.dec, lat, lst, o); o.H = wrap(lst - _q.ra); o.dec = _q.dec; o.ra = _q.ra; o.lon = _s.lon; return o; }
function moonHor(jd, lat, lonE, o) { moonEcl(jd, _m); ecl2eq(_m.lon, _m.lat, _q); horiz(_q.ra, _q.dec, lat, gmstR(jd) + lonE, o); o.ra = _q.ra; o.dec = _q.dec; o.lon = _m.lon; o.lat = _m.lat; o.r = _m.r; return o; }
const elong = (jd) => { moonEcl(jd, _m); sunEcl(jd, _s); return wrap(_m.lon - _s.lon); };
function newMoonNear(jd) { let t = jd; for (let i = 0; i < 10; i++) t -= elong(t) / DR / 12.1907; return t; }
function newMoonAfter(jd) { const e = norm(elong(jd)); let t = newMoonNear(jd + (TAU2 - e) / DR / 12.1907); if (t <= jd + 1e-4) t = newMoonNear(t + SYN); return t; }
function newMoonBefore(jd) { const e = norm(elong(jd)); let t = newMoonNear(jd - e / DR / 12.1907); if (t > jd + 1e-4) t = newMoonNear(t - SYN); return t; }
// Нарны уртраг lonDeg-д хүрэх агшин (jd0-ийн ойролцоо)
function sunAt(lonDeg, jd0) { let t = jd0; for (let i = 0; i < 8; i++) { sunEcl(t, _s); t -= wrap(_s.lon - lonDeg * DR) / DR / 0.98565; } return t; }
// өнцгийн зай (рад)
const sepRD = (r1, d1, r2, d2) => Math.acos(Math.max(-1, Math.min(1, Math.sin(d1) * Math.sin(d2) + Math.cos(d1) * Math.cos(d2) * Math.cos(r1 - r2))));
// Туйлын тэнхлэгийн прецесс: ерөнхий прецесс p = 5028.796″/зуун (IAU 2006). yr оны туйлын J2000 эклиптик уртраг = 90° − p·T; одны уртраг λ(yr) = λ₂₀₀₀ + p·T
const PREC = 5028.796 / 3600;
const precT = (yr) => (yr - 2000) / 100;
function poleDist(ra, dec, yr) { eq2ecl(ra, dec, _q); const pl = (90 - PREC * precT(yr)) * DR, pb = PI / 2 - EPS; return Math.acos(Math.max(-1, Math.min(1, Math.sin(_q.lat) * Math.sin(pb) + Math.cos(_q.lat) * Math.cos(pb) * Math.cos(_q.lon - pl)))); }
// хамгийн бага квадратын шулуун y = a + b·x → [a, b]
function fitLine(p) { const n = p.length; let sx = 0, sy = 0, sxx = 0, sxy = 0; for (const [x, y] of p) { sx += x; sy += y; sxx += x * x; sxy += x * y; } const d = n * sxx - sx * sx; if (Math.abs(d) < 1e-12) return [sy / Math.max(n, 1), 0]; const b = (n * sxy - sx * sy) / d; return [(sy - b * sx) / n, b]; }
// эллипсийн тохируулга: 1/r = A + B·cosθ + C·sinθ → {a, e, w (перигелийн уртраг, рад)}
function fitEllipse(pts) { const S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], R = [0, 0, 0]; for (const [r, th] of pts) { const f = [1, Math.cos(th), Math.sin(th)], y = 1 / r; for (let i = 0; i < 3; i++) { R[i] += f[i] * y; for (let j = 0; j < 3; j++) S[i][j] += f[i] * f[j]; } }
  const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]), D = det(S); if (Math.abs(D) < 1e-9) return null;
  const sol = [0, 1, 2].map((k) => det(S.map((row, i) => row.map((v, j) => (j === k ? R[i] : v)))) / D), e = Math.hypot(sol[1], sol[2]) / sol[0], p = 1 / sol[0]; return { a: p / (1 - e * e), e, w: norm(Math.atan2(sol[2], sol[1])) }; }
// хоёр харааны шугамын огтлолцол (хавтгайд): P1 + t·(cos l1, sin l1) = P2 + s·(cos l2, sin l2) → [x, y] | null
function cross2(x1, y1, l1, x2, y2, l2) { const c1 = Math.cos(l1), s1 = Math.sin(l1), c2 = Math.cos(l2), s2 = Math.sin(l2), d = c1 * s2 - s1 * c2; if (Math.abs(d) < 1e-6) return null; const t = ((x2 - x1) * s2 - (y2 - y1) * c2) / d; return t > 0 ? [x1 + t * c1, y1 + t * s1] : null; }
// Бесселийн J0, J1 (Numerical Recipes)
function J0(x) { const ax = Math.abs(x); if (ax < 8) { const y = x * x; return (57568490574.0 + y * (-13362590354.0 + y * (651619640.7 + y * (-11214424.18 + y * (77392.33017 + y * -184.9052456))))) / (57568490411.0 + y * (1029532985.0 + y * (9494680.718 + y * (59272.64853 + y * (267.8532712 + y))))); }
  const z = 8 / ax, y = z * z, xx = ax - 0.785398164; return Math.sqrt(0.636619772 / ax) * (Math.cos(xx) * (1 + y * (-0.1098628627e-2 + y * (0.2734510407e-4 + y * (-0.2073370639e-5 + y * 0.2093887211e-6)))) - z * Math.sin(xx) * (-0.1562499995e-1 + y * (0.1430488765e-3 + y * (-0.6911147651e-5 + y * (0.7621095161e-6 - y * 0.934935152e-7))))); }
/* Цагираг нүхтэй (төвийн халхлалт eps) дурангийн радиал PSF: U(v) = 2∫ exp(2πi·W(ρ)) J0(πvρ) ρ dρ, W = w40·ρ⁴ + w20·ρ² (долгионоор), v — λ/D нэгжээр.
   → {I[] (v = i·dv; төгс нүхний оргилд нормчилсон), dv, strehl, ee(v0) — v0 радиус доторх энергийн хувь} */
function psfRad(w40, w20, eps, nV, dv) { const NR = 240, I = new Float64Array(nV), n0 = (1 - eps * eps); let tot = 0;
  for (let i = 0; i < nV; i++) { const v = i * dv; let re = 0, im = 0; for (let k = 0; k < NR; k++) { const r = eps + (1 - eps) * (k + 0.5) / NR, ph = TAU2 * (w40 * r * r * r * r + w20 * r * r), j = J0(PI * v * r) * r; re += Math.cos(ph) * j; im += Math.sin(ph) * j; } const s = 2 * (1 - eps) / NR; re *= s; im *= s; I[i] = (re * re + im * im) / (n0 * n0); }
  const cum = new Float64Array(nV); for (let i = 1; i < nV; i++) { tot += 0.5 * (I[i] * i + I[i - 1] * (i - 1)) * dv * dv; cum[i] = tot; }
  const k = PI * PI * n0 / 2; let hw = 0; for (let i = 1; i < nV; i++) if (I[i] < I[0] / 2) { hw = (i - 1 + (I[i - 1] - I[0] / 2) / Math.max(1e-12, I[i - 1] - I[i])) * dv; break; }
  return { I, dv, strehl: I[0], fwhm: 2 * hw, ee: (v0) => { const x = Math.min(nV - 1.001, v0 / dv), i = Math.floor(x); return (cum[i] + (cum[i + 1] - cum[i]) * (x - i)) * k; } }; }
// жарны тоолол: Григорийн он → [махбод, амьтан] (жилийн зааг — Цагаан сар; энд оны дугаараар)
const ANIM = ["хулгана", "үхэр", "бар", "туулай", "луу", "могой", "морь", "хонь", "бич", "тахиа", "нохой", "гахай"], ELEM = ["модон", "гал", "шороон", "төмөр", "усан"];
const yearName = (y) => ELEM[Math.floor((((y - 4) % 10) + 10) % 10 / 2)] + " " + ANIM[(((y - 4) % 12) + 12) % 12];
/*#MATH1*/

/* ======================= нийтлэг туслахууд ======================= */
const put = (par, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); if (rx || ry || rz) m.rotation.set(rx, ry, rz); par.add(m); return m; };
const info = (m, n, d) => { m.userData.pick = true; m.userData.info = [n, d]; return m; };
const flag = (m) => { m.userData.noBounds = m.userData.noPick = m.userData.noShadow = true; return m; };
const row2 = (a, b) => "<tr><td>" + a + "</td><td>" + b + "</td></tr>";
const hm = (h) => { const m = Math.round((((h % 24) + 24) % 24) * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
const nz = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + 1.3) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };   // тогтмол «багажийн» шуугиан −1…1
const f1 = (v) => (+v).toFixed(1), f2 = (v) => (+v).toFixed(2);
const sgn = (v, d = 1) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(d);
const dateLoc = (jd, zone) => { const d = SP.jdDate(jd + zone / 24); return d.getUTCFullYear() + "." + String(d.getUTCMonth() + 1).padStart(2, "0") + "." + String(d.getUTCDate()).padStart(2, "0"); };
const timeLoc = (jd, zone) => { const d = SP.jdDate(jd + zone / 24); return hm(d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600); };
const findSun = (S) => { let dl = null; S.V.scene.traverse((o) => { if (o.isDirectionalLight && !dl) dl = o; }); return dl; };
function pickInfo(S, after) { S.V.pick((ob) => { let q = ob; while (q && !q.userData.info && !q.userData.seg) q = q.parent; if (!q) return; try { S.V.highlight(q); } catch {} after?.(q); }); }
function strut(S, a, b, r, mat) { const T = S.T, d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(), m = S.hw.cyl(r, len, mat, { seg: 10 }); m.position.set(a[0], a[1], a[2]); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m; }
function torus(S, r, t, mat, arcLen) { return new S.T.Mesh(new S.T.TorusGeometry(r, t, 10, 56, arcLen || TAU), mat); }
// гэрлийн туяаны сан: нэг InstancedMesh, сегмент бүр нимгэн цилиндр (parent-ийн локал координат)
function rayPool(S, parent, n, rad) {
  const T = S.T, geo = new T.CylinderGeometry(1, 1, 1, 6, 1, true); geo.translate(0, 0.5, 0);
  const mat = new T.MeshBasicMaterial({ transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false });
  const im = flag(new T.InstancedMesh(geo, mat, n)); im.frustumCulled = false; im.renderOrder = 7; im.count = 0; parent.add(im);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), d = new T.Vector3(), s = new T.Vector3(), Y = new T.Vector3(0, 1, 0), c = new T.Color(); let k = 0;
  return { im, clear() { k = 0; },
    seg(a, b, col, r) { if (k >= n) return; d.subVectors(b, a); const len = d.length(); if (len < 1e-9) return; q.setFromUnitVectors(Y, d.divideScalar(len)); s.set(r || rad, len, r || rad); m4.compose(a, q, s); im.setMatrixAt(k, m4); im.setColorAt(k, c.set(col)); k++; },
    done() { im.count = k; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; S.V.wake(); } };
}
// «багажийн зураг» карт: S.card-ийн доор өөрийн canvas (S.card innerHTML-ийг дахин тавьдаг тул карт шинэчлэгдэх бүрд дахин залгана)
function eyeCard(S, w = 224, hgt = 224) { const cv = document.createElement("canvas"); cv.width = w; cv.height = hgt; cv.style.cssText = "display:block;width:100%;margin:6px auto 0;border-radius:8px;background:#000"; const cx = cv.getContext("2d"); let last = null;
  return { cv, cx, w, h: hgt, show(html) { if (html !== last || !cv.isConnected) { last = html; const H = S.V.dom.clientHeight || 600; cv.style.maxWidth = H < 430 ? Math.round(Math.max(90, H * 0.4) * w / hgt) + "px" : ""; S.card(html).append(cv); } }, hide() { last = null; S.card(null); } }; }
// space/<нэр>.webp зургийг w×h хэмжээний RGB Float32 массив болгон уншина (ачаалагдаагүй бол cb дуудагдахгүй — лаб процедур орлуулагчаар ажиллана)
function loadPix(S, name, w, hgt, cb) { S.tex(name, { onLoad: (tx) => { try { const cv = document.createElement("canvas"); cv.width = w; cv.height = hgt; const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(tx.image, 0, 0, w, hgt); const d = cx.getImageData(0, 0, w, hgt).data, a = new Float32Array(w * hgt * 3); for (let i = 0, j = 0; i < d.length; i += 4) { a[j++] = d[i] / 255; a[j++] = d[i + 1] / 255; a[j++] = d[i + 2] / 255; } cb(a); } catch {} } }); }
// Тэнгэрийг ажиглагчийн өргөрөг φ, орон нутгийн одны цаг LST-д тааруулан эргүүлнэ (X — зүүн, Y — дээш, −Z — хойд); dir(ra, dec, out) → нэгж вектор
function skyFrame(S) {
  const T = S.T, m = new T.Matrix4(), q = new T.Quaternion(), a = [[0, 0], [PI / 2, 0], [0, PI / 2]].map(([ra, de]) => new T.Vector3(...SP.eq2three(ra, de))), b = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  let la = 0, st = 0; const hor = (ra, dec, out) => horiz(ra, dec, la, st, out);
  return { dir: hor, set(lat, lst) { la = lat; st = lst; hor(0, 0, b[0]); hor(PI / 2, 0, b[1]); hor(0, PI / 2, b[2]);
    const e = m.elements; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) e[c * 4 + r] = b[0].getComponent(r) * a[0].getComponent(c) + b[1].getComponent(r) * a[1].getComponent(c) + b[2].getComponent(r) * a[2].getComponent(c);
    e[3] = e[7] = e[11] = e[12] = e[13] = e[14] = 0; e[15] = 1; S.sky.group.quaternion.copy(q.setFromRotationMatrix(m)); S.V.wake(); } };
}
/* Газрын ажиглалтын талбай (hardware үзэгдэл, нэгж = метр; X — зүүн, Y — дээш, −Z — хойд): шуугиант газрын диск + тэнгэрийн бөмбөгөр.
   setSun(x, y, z) — Нарны чиглэл: өдөр/бүрэнхий/шөнийн өнгө, бөмбөгөрийн тунгалагшил (шөнө kit-ийн одод харагдана), гэрлийн чиглэл ба хүч. */
function site(S, o = {}) {
  const T = S.T, R = S.V.root, RR = o.R || 3200, GL = SP.GLSL;
  const du = { uTop: { value: new T.Color("#2c68b8") }, uHor: { value: new T.Color("#b4cdea") }, uSunD: { value: new T.Vector3(0, 1, 0) }, uOp: { value: 1 }, uGl: { value: 1 } };
  const dome = flag(new T.Mesh(new T.SphereGeometry(RR, 40, 24), new T.ShaderMaterial({ uniforms: du, side: T.BackSide, transparent: true, depthWrite: false,
    vertexShader: "varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uSunD; uniform float uOp; uniform float uGl; varying vec3 vD;\nvoid main(){ vec3 d = normalize(vD); float y = clamp(d.y, 0.0, 1.0); vec3 c = mix(uHor, uTop, pow(y, 0.45)); float s = max(dot(d, uSunD), 0.0);\n c += vec3(1.0, 0.86, 0.62) * (pow(s, 40.0) * 0.22 + pow(s, 900.0) * 0.7 + smoothstep(0.99992, 0.99996, s) * 3.0) * uGl; gl_FragColor = vec4(c, uOp);" + GL.END + "}" })));
  dome.renderOrder = -500; dome.frustumCulled = false; R.add(dome);
  const gu = { uC1: { value: new T.Color(o.g1 || "#8a7a5c") }, uC2: { value: new T.Color(o.g2 || "#66783f") }, uFog: { value: new T.Color("#b4cdea") }, uL: { value: 1 }, uR: { value: RR * 0.98 }, uK: { value: o.k || 1 }, uF: { value: o.fog ?? RR * 0.8 } };
  const gm = new T.ShaderMaterial({ uniforms: gu, defines: { OCT: S.lo ? 3 : 5 }, transparent: true,
    vertexShader: "varying vec3 vW; varying vec3 vP; void main(){ vW = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uFog; uniform float uL; uniform float uR; uniform float uK; uniform float uF; varying vec3 vW; varying vec3 vP;\n" + GL.NOISE +
      "void main(){ vec2 p = vW.xy; float d = length(vP); float rr = length(p) / uR; float n = fbm(vec3(p * 0.0011 * uK, 1.0)); float n2 = fbm(vec3(p * 0.021 * uK, 5.0)); float n3 = vnoise(vec3(p * 1.7, 9.0)); float n4 = fbm(vec3(p * 0.00006 * uK, 3.0));\n" +
      "  vec3 c = mix(uC1, uC2, smoothstep(0.3, 0.7, n * 0.6 + n4 * 0.5)) * (0.72 + 0.56 * n2) * (0.88 + 0.24 * n3 * smoothstep(80.0, 6.0, d)); c *= uL; float fog = max(smoothstep(uF * 0.04, uF, d), smoothstep(0.3, 0.95, rr)); c = mix(c, uFog * (0.35 + 0.65 * uL), fog * 0.92);\n" +
      "  gl_FragColor = vec4(c, 1.0 - smoothstep(0.9, 1.0, rr));" + GL.END + "}" });
  const gd = flag(new T.Mesh(new T.CircleGeometry(RR * 0.98, 96), gm)); gd.rotation.x = -PI / 2; gd.position.y = o.y ?? -0.05; gd.renderOrder = -400; R.add(gd);
  // алсын уулсын бараан дүрс
  { const N = 160, pos = new Float32Array((N + 1) * 6), idx = [], nq = S.noise3(o.seed || 41), Rh = RR * 0.62; for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, h = (18 + 150 * nq(Math.cos(a) * 2.2 + 5, Math.sin(a) * 2.2, 0.3, 4) ** 2) * (o.hill ?? 1), x = Math.cos(a) * Rh, z = Math.sin(a) * Rh; pos.set([x, -2, z, x, h, z], i * 6); if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const hg = new T.BufferGeometry(); hg.setAttribute("position", new T.BufferAttribute(pos, 3)); hg.setIndex(idx); var hillM = new T.MeshBasicMaterial({ color: new T.Color("#5d6b58"), side: T.DoubleSide }); const hills = flag(new T.Mesh(hg, hillM)); hills.renderOrder = -390; R.add(hills); }
  const dl = findSun(S), sd = new T.Vector3(0.3, 0.8, 0.5).normalize(), ld = sd.clone(), dlI = dl ? dl.intensity : 3;
  const fix = () => { if (!dl) return; const len = Math.max(10, dl.position.distanceTo(dl.target.position)); dl.position.copy(dl.target.position).addScaledVector(ld, len); };
  S.onRender(fix); S.anim(fix);
  const cD = [new T.Color("#2c68b8"), new T.Color("#b4cdea")], cN = [new T.Color("#050a1c"), new T.Color("#141c36")], cT = new T.Color("#e8946a"), hD = new T.Color("#6f7f66"), hN = new T.Color("#04060a");
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const st = { day: 1 };
  function setSun(x, y, z) {
    sd.set(x, y, z).normalize(); S.sun.fixed.copy(sd); du.uSunD.value.copy(sd);
    const k = ss(-0.14, 0.12, sd.y), tw = clamp(1 - Math.abs(sd.y + 0.02) / 0.2, 0, 1); st.day = k;
    du.uTop.value.copy(cN[0]).lerp(cD[0], k); du.uHor.value.copy(cN[1]).lerp(cD[1], k).lerp(cT, tw * 0.55); du.uOp.value = lerp(o.nightOp ?? 0.45, 1, ss(-0.2, -0.04, sd.y)); du.uGl.value = sd.y > -0.03 ? 1 : 0;
    gu.uL.value = lerp(o.nightL ?? 0.16, 1, k); gu.uFog.value.copy(du.uHor.value); hillM.color.copy(hN).lerp(hD, k);
    if (dl) { if (sd.y > 0.02) { ld.copy(sd); dl.intensity = dlI * clamp(sd.y * 5, 0.12, 1); dl.color.setRGB(1, lerp(0.72, 1, clamp(sd.y * 3, 0, 1)), lerp(0.5, 1, clamp(sd.y * 3, 0, 1))); } else { ld.set(0.25, 0.85, 0.45).normalize(); dl.intensity = dlI * (o.moonL ?? 0.1); dl.color.set("#b8c8ff"); } fix(); }
    S.V.wake();
  }
  return { setSun, sd, st, dome, du, gu, dl };
}
// гурвалжин призм (нимгэн хавтан гномон): A, B, C — [x,y,z], w — зузаан (x тэнхлэгээр)
function triPrism(T, A, B2, Cc, w) { const g = new T.BufferGeometry(), p = [], h = w / 2; for (const s of [-h, h]) for (const v of [A, B2, Cc]) p.push(v[0] + s, v[1], v[2]);
  g.setAttribute("position", new T.BufferAttribute(new Float32Array(p), 3)); g.setIndex([0, 2, 1, 3, 4, 5, 0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4, 2, 0, 3, 2, 3, 5]); g.computeVertexNormals(); return g; }
const CITY = { ub: ["Улаанбаатар", 47.92, 106.92, 8], dz: ["Даланзадгад", 43.57, 104.42, 8], mr: ["Мөрөн", 49.63, 100.16, 8], ol: ["Өлгий", 48.97, 89.97, 7], ch: ["Чойбалсан", 48.07, 114.5, 8] };
const CITYOPT = Object.keys(CITY).map((k) => [k, CITY[k][0] + " — " + CITY[k][1].toFixed(1) + "° х.ө."]);

/* ======================= m01 — Эртний одон орон: Эратосфен (Дэлхийн тойрог), Гиппарх (прецесс) =======================
   Хотуудын координат — орчин үеийн утга (Асуан 24.09° х.ө., Александри 31.20° х.ө. г.м.). Эратосфен (МЭӨ ~240): 7.2° = тойргийн 1/50, 5000 стади → 250 000 стади;
   стадийн урт 157.5 м гэж үзвэл ≈ 39 400 км (стадийн урт маргаантай — ойролцоо). Гиппарх (МЭӨ ~128): Спика намрын тэгшитгэлийн цэгээс 6°, Тимохарисын үед (МЭӨ ~290) 8° — Птолемей «Альмагест» VII.2.
   Одны J2000 координат: Спика 13ц25м12с, −11°09.7′; Регул 10ц08м22с, +11°58.0′ (Yale BSC5). */
const ERA = { alex: ["Александри", 31.20, 29.92], memp: ["Мемфис", 29.85, 31.25], theb: ["Фивы (Луксор)", 25.69, 32.64], rhod: ["Родос", 36.44, 28.22], byz: ["Византи", 41.01, 28.98], mero: ["Мероэ", 16.94, 33.75] }, SYE = ["Сиена (Асуан)", 24.09, 32.90];
const EDATE = { sum: ["Зуны туйл (6.21)", 6, 21], equ: ["Хаврын тэгшитгэл (3.20)", 3, 20], may: ["5-р сарын 5", 5, 5], win: ["Өвлийн туйл (12.21)", 12, 21] };
const HSTAR = { spica: ["Спика (α Vir)", 201.298, -11.161], reg: ["Регул (α Leo)", 152.093, 11.967] };
const EPOCHS = [[-293, "Тимохарис"], [-128, "Гиппарх"], [138, "Птолемей"], [964, "ас-Суфи"], [1437, "Улугбек"], [1590, "Тихо Браге"], [2026, "өнөө үе"]];
const POLEN = { "Alp UMi": "Алтан гадас (α UMi)", "Alp Dra": "Тубан (α Dra)", "Alp Lyr": "Вега (α Lyr)", "Bet UMi": "Кохаб (β UMi)", "Alp Cep": "Альдерамин (α Cep)", "Gam Cep": "Эррай (γ Cep)", "Alp Cyg": "Денеб (α Cyg)" };
MODES.m01 = { title: "Эртний одон орон судлал", scene: { unit: 1e6, clock: { jd: SP.jdOf(2026, 6, 21, 10), rate: 0, show: true }, sky: { mw: 0.5 }, ambient: 0.03, nearMax: 0.02 }, make(S, X) {
  const T = S.T, RE = 6.371, AUu = 149597.87, HG = 0.03, RG = RE * 3.2, KM = RE * 1000 * PI / 180;   // HG — обелискийн өндөр (Дэлхийн радиусаар ≈ 190 км: ~6 сая дахин томруулсан); KM — меридианы 1° = 111.2 км
  const earth = S.planet("earth", { r: RE, pos: [0, 0, 0], clouds: null });
  const sun = S.star({ k: "sun", n: "Нар", r: 695.7, pos: [AUu, 0, 0], temp: 5772, spots: 0.3 });
  const q0 = earth.tiltG.quaternion.clone(), qy = new T.Quaternion(), YA = new T.Vector3(0, 1, 0), qw = new T.Quaternion(), qi = new T.Quaternion();
  const sunW = new T.Vector3(1, 0, 0), sLoc = new T.Vector3(), v = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), camL = new T.Vector3();
  const vd = new T.Vector3(); S.nav.distFmt = () => { vd.copy(S.V.camera.position).sub(S.root.position).sub(earth.pos); return fmt.dist(Math.max(0, vd.length() - RE) * 1e6, 3); };
  const loc = (lat, lon, out, k = 1) => out.set(Math.cos(lat * DR) * Math.cos(lon * DR) * k, Math.sin(lat * DR) * k, -Math.cos(lat * DR) * Math.sin(lon * DR) * k);
  const setLn = (ln, a, b) => { const p = ln.geometry.attributes.position; p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, b.x, b.y, b.z); p.needsUpdate = true; };
  function obelisk(col) {
    const g = new T.Group(), m = new T.Mesh(new T.CylinderGeometry(HG * 0.045, HG * 0.11, HG, 4), new T.MeshStandardMaterial({ color: new T.Color(col), roughness: 0.8, metalness: 0, emissive: new T.Color(col).multiplyScalar(0.25) })); m.position.y = HG / 2; g.add(m);
    const cap = new T.Mesh(new T.ConeGeometry(HG * 0.065, HG * 0.14, 4), new T.MeshBasicMaterial({ color: 0xffd166 })); cap.position.y = HG * 1.07; g.add(cap);
    const sh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0x04060a, transparent: true, opacity: 0.78, depthWrite: false, depthTest: false, side: T.DoubleSide })); sh.geometry.translate(0.5, 0, 0); sh.matrixAutoUpdate = false; sh.renderOrder = 5; sh.frustumCulled = false; earth.mesh.add(sh);
    const ray = S.line([[0, 0, 0], [0, 1, 0]], { color: "#ffd166", opacity: 0.9, parent: earth.mesh }), vert = S.line([[0, 0, 0], [0, 1, 0]], { color: "#7dd3fc", opacity: 0.85, parent: earth.mesh }); ray.frustumCulled = vert.frustumCulled = false;
    earth.mesh.add(g); const o = { g, sh, ray, vert, p: new T.Vector3(0, 1, 0), w: new T.Vector3(), lat: 0, lon: 0, z: 0, n: "", front: true }; o.mk = S.mark(() => o.w, "", { color: col }); return o;
  }
  const oS = obelisk("#fde68a"), oC = obelisk("#fca5a5"), obs = [oS, oC];
  const place = (o, n, lat, lon) => { o.n = n; o.lat = lat; o.lon = lon; loc(lat, lon, o.p); o.g.position.copy(o.p); o.g.quaternion.setFromUnitVectors(YA, o.p); o.mk.set(n); };
  // Гиппархын туршилтын эд анги: экватор, эклиптик, тэнхлэг, туйлын зурах тойрог, тэгшитгэлийн цэг, одны уртрагийн нум
  const eqRing = S.circle(RG, { color: "#38bdf8", opacity: 0.85, parent: earth.tiltG }), eclRing = S.circle(RG, { color: "#fbbf24", opacity: 0.85 });
  const axis = S.line([[0, -RE * 2.2, 0], [0, RE * 2.7, 0]], { color: "#e2e8f0", opacity: 0.9, parent: earth.tiltG });
  const coneC = S.circle(RE * 2.7 * Math.sin(EPS), { center: [0, RE * 2.7 * Math.cos(EPS), 0], color: "#94a3b8", opacity: 0.55 });
  const arcN = 64, arc = S.line(new Array(arcN + 1).fill([0, 0, 0]), { color: "#f472b6", opacity: 1 }), starLn = S.line([[0, 0, 0], [1, 0, 0]], { color: "#f472b6", opacity: 0.55 }), eqLn = S.line([[0, 0, 0], [1, 0, 0]], { color: "#38bdf8", opacity: 0.55 });
  for (const l of [eqRing, eclRing, axis, coneC, arc, starLn, eqLn]) l.frustumCulled = false;
  const eqP = new T.Vector3(), stP = new T.Vector3(), poleP = new T.Vector3(), eclM = new T.Vector3(-RG * 0.74, 0, RG * 0.74), eqM = new T.Vector3();
  const mEq = S.mark(() => eqP, "Хаврын тэгшитгэлийн цэг", { color: "#7dd3fc" }), mSt = S.mark(() => stP, "", { color: "#f9a8d4" }), mPole = S.mark(() => poleP, "Тэнгэрийн хойд туйл", { color: "#e2e8f0" }), mEcl = S.mark(() => eclM, "Эклиптик", { color: "#fbbf24" }), mEqR = S.mark(() => eqM, "Тэнгэрийн экватор", { color: "#38bdf8" });
  const hipObj = [eqRing, eclRing, axis, coneC, arc, starLn, eqLn], hipMk = [mEq, mSt, mPole, mEcl, mEqR];
  let sd = null, inv = null; SP.starData().then((d) => { sd = d; inv = {}; for (const k in d.names) inv[d.names[k]] = k; }).catch(() => {});
  let nRec = 0, ref = null, ci = 0, epi = 1, done = new Set(), pts = [], dec = 0;
  const isE = () => X.p.exp !== "hip", city = () => ERA[X.p.city] || ERA.alex, dsel = () => EDATE[X.p.date] || EDATE.sum, hour = () => (Number.isFinite(+X.p.hour) ? +X.p.hour : 12), year = () => (Number.isFinite(+X.p.year) ? +X.p.year : -128), star = () => HSTAR[X.p.star] || HSTAR.spica;
  const yrTxt = (y) => (y < 0 ? "МЭӨ " + (-y) : y) + " он";
  function noonJd(lonDeg) { const dd = dsel(); let jd = SP.jdOf(2026, dd[1], dd[2], 12 - lonDeg / 15); for (let i = 0; i < 4; i++) { sunEcl(jd, _s); ecl2eq(_s.lon, 0, _q); jd -= wrap(SP.gmst(jd) + lonDeg * DR - _q.ra) / TAU * 0.99727; } return jd; }
  const zen = (lat, h) => Math.acos(clamp(Math.sin(lat * DR) * Math.sin(dec) + Math.cos(lat * DR) * Math.cos(dec) * Math.cos((h - 12) * 15 * DR), -1, 1)) * R2D;
  const lamOf = (y) => { eq2ecl(star()[1] * DR, star()[2] * DR, _q); return norm(_q.lon + PREC * precT(y) * DR) * R2D; };
  function poleStar(y) { if (!sd) return null; let bi = -1, bd = 9; for (let i = 0; i < sd.n && sd.mag[i] < 3.9; i++) { const d = poleDist(sd.ra[i], sd.dec[i], y); if (d < bd) { bd = d; bi = i; } } const nm = inv[bi]; return bi < 0 ? null : [POLEN[nm] || nm || "нэргүй од", bd * R2D]; }
  function upd() {
    const e = isE(); for (const o of obs) { o.g.visible = e; o.ray.visible = o.vert.visible = e && !!X.p.geo; o.mk.show(e); } for (const l of hipObj) l.visible = !e; for (const m of hipMk) m.show(!e);
    if (e) {
      const c = city(); place(oS, SYE[0], SYE[1], SYE[2]); place(oC, c[0], c[1], c[2]);
      S.clock.jd = noonJd(c[2]) + (hour() - 12) / 24; earth.tiltG.quaternion.copy(q0);
    } else {
      const y = year(), a = -PREC * precT(y) * DR; earth.tiltG.quaternion.copy(qy.setFromAxisAngle(YA, a)).multiply(q0);
      eqP.set(Math.cos(a) * RG, 0, -Math.sin(a) * RG); eq2ecl(star()[1] * DR, star()[2] * DR, _q); const l0 = _q.lon, b0 = _q.lat; stP.set(Math.cos(b0) * Math.cos(l0), Math.sin(b0), -Math.cos(b0) * Math.sin(l0)).multiplyScalar(RG * 1.04);
      const lam = norm(l0 - a), p = arc.geometry.attributes.position; for (let i = 0; i <= arcN; i++) { const u = a + lam * i / arcN; p.setXYZ(i, Math.cos(u) * RG * 0.93, 0, -Math.sin(u) * RG * 0.93); } p.needsUpdate = true;
      setLn(starLn, v.set(0, 0, 0), stP); setLn(eqLn, v.set(0, 0, 0), eqP); poleP.set(0, RE * 2.85, 0).applyQuaternion(earth.tiltG.quaternion); eqM.set(-RG * 0.72, 0, -RG * 0.72).applyQuaternion(earth.tiltG.quaternion);
      mSt.set(star()[0] + " — λ = " + f1(lam * R2D) + "°"); S.clock.jd = SP.jdOf(2026, 3, 20, 12);
    }
    const jd = S.clock.jd; sunEcl(jd, _s); ecl2eq(_s.lon, 0, _q); dec = _q.dec; sunW.set(Math.cos(_s.lon), 0, -Math.sin(_s.lon)); sun.pos.copy(sunW).multiplyScalar(AUu);
    earth.spin(SP.gmst(jd)); qw.copy(earth.tiltG.quaternion).multiply(qy.setFromAxisAngle(YA, earth.mesh.rotation.y)); qi.copy(qw).invert(); sLoc.copy(sunW).applyQuaternion(qi);
    if (e) for (const o of obs) {
      const cz = clamp(o.p.dot(sLoc), -1, 1), zr = Math.acos(cz); o.zNow = zr * R2D; o.w.copy(o.p).multiplyScalar(RE * (1 + HG * 1.55)).applyQuaternion(qw);
      v.copy(o.p).multiplyScalar(1 + HG); v2.copy(v).addScaledVector(sLoc, 0.2); setLn(o.ray, v, v2); v3.copy(o.p).multiplyScalar(1 + HG * 2.4); o.mk.set(o.n + " · z = " + f1(zen(o.lat, hour())) + "°"); setLn(o.vert, o.p, v3);
      const len = Math.min(HG * Math.tan(Math.min(zr, 1.5)), HG * 6); o.shOn = cz > 0.03 && len > HG * 0.004; o.sh.visible = o.shOn && o.front;
      if (o.shOn) { v.copy(sLoc).addScaledVector(o.p, -cz).normalize().multiplyScalar(-1); v2.crossVectors(o.p, v); o.sh.matrix.makeBasis(v3.copy(v).multiplyScalar(len), v2.multiplyScalar(HG * 0.16), o.p); v.copy(o.p).multiplyScalar(1.0006); o.sh.matrix.setPosition(v); o.sh.matrixWorldNeedsUpdate = true; }
    }
    S.V.wake();
  }
  S.onRender((c) => { if (!isE()) return; camL.copy(c.position).sub(S.root.position).sub(earth.pos).applyQuaternion(qi); for (const o of obs) { const fr = o.p.dot(camL) > RE * 0.98; if (fr !== o.front) { o.front = fr; o.mk.show(fr); } o.sh.visible = !!o.shOn && fr; } });
  function home(sec = 0) {
    if (!isE()) return S.view({ focus: "earth", pos: [RE * 5.2, RE * 5.6, RE * 9.4], target: [0, RE * 0.4, 0] }, sec);
    const c = city(), la = (SYE[1] + c[1]) / 2, lo = (SYE[2] + c[2]) / 2, dl = Math.abs(c[1] - SYE[1]); loc(la, lo, v); v2.set(Math.sin(la * DR) * Math.cos(lo * DR), -Math.cos(la * DR), -Math.sin(la * DR) * Math.sin(lo * DR));   // v2 — өмнө зүг рүү шүргэгч
    v3.copy(v).multiplyScalar(RE).applyQuaternion(qw); v.addScaledVector(v2, 0.3).normalize().multiplyScalar(RE * (1.36 + 0.016 * dl)).applyQuaternion(qw);
    S.view({ focus: "earth", pos: [v.x, v.y, v.z], target: [v3.x, v3.y, v3.z] }, sec);
  }
  function card() {
    if (isE()) { const c = city(); S.card("<h5>Үд дундын сүүдэр</h5><table>" + row2(esc(SYE[0]), "z = " + f2(zen(SYE[1], hour())) + "°") + row2(esc(c[0]), "z = " + f2(zen(c[1], hour())) + "°") + row2("Хойд–өмнөд зай s", fmt.num(Math.abs(c[1] - SYE[1]) * KM, 4) + " км") + "</table><small>z — Нарны оргилоос (зенитээс) хазайх өнцөг = 30 м-ийн обелискийн сүүдрийн урт / өндрийн арктангенс. Обелискийг ~6 сая дахин томруулж үзүүлэв.</small>"); }
    else { const y = year(), ps = poleStar(y), lam = lamOf(y); S.card("<h5>" + yrTxt(y) + "</h5><table>" + row2(esc(star()[0]) + "-ийн уртраг λ", f2(lam) + "°") + row2("Намрын тэгшитгэлийн цэг хүртэл", f2(180 - lam) + "°") + row2("Туйлд ойр тод од", ps ? esc(ps[0]) + " · " + f1(ps[1]) + "°" : "…") + "</table><small>Ягаан нум — эклиптикийн дагуу хаврын тэгшитгэлийн цэгээс од хүртэлх уртраг. Цэнхэр цагираг (экватор) тэнхлэгтэй хамт эргэлдэнэ.</small>"); }
  }
  function cfg() { X.chartCfg(isE() ? { x: "Хойд–өмнөд зай s, км", y: "Сүүдрийн өнцгийн зөрүү Δz, °" } : { x: "Он", y: "Эклиптикийн уртраг λ, °" }); X.plotClear(); pts = []; done.clear(); ref = null; }
  return {
    goal: "Эртний одон орон судлаачдын хоёр алдартай хэмжилтийг <b>өөрөө давтана</b>. <b>Эратосфен</b>: хоёр хотод үд дундын сүүдрийн өнцгийг хэмжиж, зөрүүнээс нь <b>Дэлхийн тойргийн уртыг</b> гаргана. <b>Гиппарх</b>: өөр өөр зуунд хэмжсэн одны уртрагийг жишиж, Дэлхийн тэнхлэг аажим эргэлддэгийг (<b>прецесс</b>) илрүүлж, хурдыг нь олно.",
    kit: ["Бодит зурагтай Дэлхий, жинхэнэ байрлал дахь Нар (эфемерид)", "Гномон (обелиск) — Сиена ба сонгосон хотод, сүүдэр, нарны туяа, эгц шугам", "Тэнгэрийн экватор, эклиптик, тэгшитгэлийн цэг, одны уртраг хэмжигч", "Yale BSC5 одны каталог (туйлын одыг олоход)"],
    theory: "<b>Эратосфен (МЭӨ ~240).</b> Нар маш хол тул туяа нь параллель. Нэг меридиан дээрх хоёр хотод үд дунд сүүдрийн өнцөг (z) өөр байгаа нь гадарга муруй гэсэн үг: <b>Δz = Δφ</b> (өргөргийн зөрүү). Хотуудын хойд–өмнөд зай s бол <b>C = 360°·s / Δz</b>. Тэрээр Сиенад 0°, Александрид 7.2° (тойргийн 1/50), зай 5000 стади гэж аваад 250 000 стади (≈ 39–40 мянган км, стадийн урт тодорхой бус) гаргажээ.<br><b>Гиппарх (МЭӨ ~128).</b> Спика од намрын тэгшитгэлийн цэгээс 6° зайтай байхад 160 орчим жилийн өмнө Тимохарис 8° гэж хэмжсэн байв. Одод биш, <b>тэгшитгэлийн цэг</b> эклиптикийн дагуу ухарч байна: Дэлхийн тэнхлэг эргүүлэг шиг конус зурна. Одны уртраг <b>λ(t) = λ₀ + p·t</b>, орчин үеийн утга p = 1.397°/зуун, бүтэн эргэлт 360°/p ≈ 25 800 жил.<br>Үүний улмаас «туйлын од» солигдоно: МЭӨ 2700 онд Тубан, одоо Алтан гадас, 12 000 жилийн дараа Вега.",
    safety: "Обелискийг ~6 сая дахин томруулсан (жинхэнэ 30 м-ийн багана сансраас харагдахгүй). Хот бүрийн хэмжилтийг тухайн хотын нарны цагаар хийсэн гэж тооцно (Александри Сиенаас 3° баруун тул үд дунд нь 12 минутаар хожимдоно — Эратосфен үүнийг тооцоогүй). Зай s-ийг меридианы дагуу (өргөргийн зөрүүгээр) авсан. Нарны хазайлт 2026 оных; эрт үед эклиптикийн хазайлт 23.7° байсан тул Сиена яг халуун бүсийн хил дээр байв. Прецессийн хурдыг тогтмол гэж үзсэн; хэмжилтэд ±0.1° орчим нүдэн багажийн алдаа нэмсэн.",
    steps: ["Эратосфен: огноог «Зуны туйл», цагийг 12:00 болгож Сиена ба Александрийн сүүдрийг харьцуул — Сиенад сүүдэр бараг алга.", "«Хэмжиж бүртгэх» дар: Δz ба s-ээс C = 360·s/Δz гарна. «Дараагийн хот / он» товчоор өөр хотуудад давт.", "Графикт Δz нь s-ээс шулуун хамаарахыг шалга: налуу = 360°/C. Цагийг 12:00-оос өөр болгож алдаа хэрхэн өсөхийг үз.", "Туршилтыг «Гиппарх» болгож, оныг МЭӨ 293, МЭӨ 128, 138, 1437, 2026 болгон өөрчилж одны уртрагийг бүртгэ.", "Графикийн налуугаас прецессийн хурд p (°/зуун) ба бүтэн эргэлтийн хугацааг ол; оныг −2700 ба 14 000 болгож туйлын одыг хар."],
    params: [
      { k: "exp", n: "Туршилт", opts: [["erat", "Эратосфен — Дэлхийн тойрог"], ["hip", "Гиппарх — тэнхлэгийн прецесс"]], v: "erat" },
      { k: "city", n: "Хоёр дахь хот (Эратосфен)", opts: Object.keys(ERA).map((k) => [k, ERA[k][0] + " — " + ERA[k][1].toFixed(1) + "° х.ө."]), v: "alex" },
      { k: "date", n: "Огноо (Эратосфен)", opts: Object.keys(EDATE).map((k) => [k, EDATE[k][0]]), v: "sum" },
      { k: "hour", n: "Нарны цаг (Эратосфен)", u: "ц", min: 7, max: 17, step: 0.25, v: 12 },
      { k: "star", n: "Од (Гиппарх)", opts: Object.keys(HSTAR).map((k) => [k, HSTAR[k][0]]), v: "spica" },
      { k: "year", n: "Он (Гиппарх; − нь МЭӨ)", u: "он", min: -3000, max: 14000, step: 1, v: -128 },
      { k: "geo", n: "Нарны туяа ба эгц шугам", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Хэмжиж бүртгэх", pri: true, icon: "plus" }, { k: "next", n: "Дараагийн хот / он", icon: "arrow" }, { k: "home", n: "Харагдацыг сэргээх", icon: "eye" }],
    chart: { x: "Хойд–өмнөд зай s, км", y: "Сүүдрийн өнцгийн зөрүү Δz, °", type: "scatter", fit: true, series: [{ n: "Хэмжилт", c: "#e11d48" }] },
    cols: ["Объект", "Нөхцөл", "Хэмжсэн өнцөг, °", "Жиших өнцөг, °", "Зөрүү, °", "Суурь", "Үр дүн"],
    reset() { nRec = 0; ci = 0; epi = 1; cfg(); upd(); home(0); card(); S.clock.text = () => (isE() ? dsel()[0] + " · нарны цаг " + hm(hour()) : yrTxt(year())); },
    onParam(k) { if (k === "exp" || k === "star") { cfg(); upd(); if (k === "exp") home(0.8); } else { upd(); if (k === "city" || k === "date" || k === "hour") home(k === "hour" ? 0 : 0.6); } card(); if (k === "hour") X.step(2); },
    onAction(k) {
      if (k === "home") { home(0.8); return; }
      if (k === "next") { if (isE()) { const ks = Object.keys(ERA); ci = (ks.indexOf(X.p.city) + 1) % ks.length; X.setParam("city", ks[ci]); } else { epi = (epi + 1) % EPOCHS.length; X.setParam("year", EPOCHS[epi][0]); X.note(yrTxt(EPOCHS[epi][0]) + " — " + EPOCHS[epi][1] + "-ийн үе"); } upd(); if (isE()) home(0.6); card(); return; }
      if (isE()) {
        const c = city(), h = hour(), id = X.p.city + "/" + X.p.date + "/" + h; if (done.has(id)) { X.note("Энэ хэмжилт хүснэгтэд бий — хот, огноо эсвэл цагийг өөрчил."); return; } done.add(id);
        if (zen(c[1], h) > 88 || zen(SYE[1], h) > 88) { X.note("Нар хаяанд ойр байна — сүүдэр хэмжигдэхгүй."); return; }
        const zc = zen(c[1], h) + 0.08 * nz(c[1], h + dec), zs = zen(SYE[1], h) + 0.08 * nz(SYE[1], h + dec * 3), dz = Math.abs(zc - zs), s = Math.abs(c[1] - SYE[1]) * KM, Cc = dz > 0.2 ? 360 * s / dz : 0;
        X.row([c[0], dsel()[0] + " " + hm(h), +zc.toFixed(2), +zs.toFixed(2) + " (Сиена)", +dz.toFixed(2), "s = " + fmt.num(s, 4) + " км", Cc ? "C = " + fmt.num(Cc, 3) + " км" : "—"]); X.plot(0, +s.toFixed(0), +dz.toFixed(2)); nRec++; X.step(1); if (Math.abs(h - 12) < 0.01) pts.push([s, dz, X.p.city]);
        const uq = new Set(pts.map((p) => p[2])); if (uq.size >= 3) { X.step(2); const sl = pts.reduce((a, p) => a + p[0] * p[1], 0) / pts.reduce((a, p) => a + p[0] * p[0], 0), Cm = 360 / sl;
          X.result("<b>Дэлхийн тойрог ≈ " + fmt.num(Cm, 3) + " км</b> (графикийн налуу " + (sl * 1000).toFixed(3) + "°/1000 км; орчин үеийн утга 40 008 км, зөрүү " + sgn((Cm / 40008 - 1) * 100) + " %). Радиус R = C/2π ≈ " + fmt.num(Cm / TAU, 3) + " км. Хоёр саваа, нэг зай хэмжилт, параллель туяаны геометр — 2200 жилийн өмнө Эратосфен гараг дэлхийн хэмжээг ингэж олсон. Үд дундаас өөр цагт хэмжвэл Δz нь өргөргийн зөрүүтэй тэнцэхээ больж, хариу буруу гарна."); }
      } else {
        const y = year(), id = X.p.star + "/" + y; if (done.has(id)) { X.note("Энэ оны хэмжилт бий — оныг өөрчил («Дараагийн хот / он»)."); return; } done.add(id);
        const lam = lamOf(y) + 0.1 * nz(y, star()[1]); if (!ref || ref.s !== X.p.star) ref = { s: X.p.star, y, lam }; const dt = y - ref.y, dl = lam - ref.lam;
        X.row([star()[0], yrTxt(y), +lam.toFixed(2), +ref.lam.toFixed(2) + " (" + yrTxt(ref.y) + ")", +dl.toFixed(2), "Δt = " + dt + " жил", Math.abs(dt) > 20 ? (dl / dt * 100).toFixed(3) + "°/зуун" : "суурь хэмжилт"]); X.plot(0, y, +lam.toFixed(2)); pts.push([y, lam]); nRec++; X.step(3);
        if (pts.length >= 3) { const p = fitLine(pts)[1] * 100; X.step(4); X.result("<b>Прецессийн хурд p ≈ " + p.toFixed(3) + "°/зуун</b> → бүтэн эргэлт 360°/p ≈ <b>" + fmt.num(36000 / p, 3) + " жил</b> (орчин үеийн утга 1.397°/зуун, 25 770 жил). Гиппарх өөрийн ба Тимохарисын хэмжилтийн 2°-ийн зөрүүнээс «зуунд 1°-аас багагүй» гэж дүгнэсэн. Одод хөдлөөгүй — Дэлхийн тэнхлэг эргэлдэж, тэгшитгэлийн цэг ухарч байгаа тул улирал, одны зураг, «туйлын од» мянган жилээр солигддог."); }
      }
    },
    tick() {},
    read() {
      if (isE()) { const c = city(), h = hour(), zc = zen(c[1], h), zs = zen(SYE[1], h); return [["Нарны хазайлт δ", sgn(dec * R2D, 2), "°"], ["z — " + c[0], f2(zc), "°"], ["z — Сиена", f2(zs), "°"], ["Δz", f2(Math.abs(zc - zs)), "°"], ["30 м обелискийн сүүдэр", zc < 85 ? fmt.num(30 * Math.tan(zc * DR), 3) : "—", "м"], ["Бүртгэсэн", nRec]]; }
      const y = year(), lam = lamOf(y), ps = poleStar(y); return [["Он", yrTxt(y)], ["Уртраг λ", f2(lam), "°"], ["2000 оноос шилжсэн", sgn(PREC * precT(y), 2), "°"], ["Туйлд ойр од", ps ? ps[0] : "…"], ["Туйлаас зай", ps ? f1(ps[1]) : "…", "°"], ["Бүртгэсэн", nRec]];
    },
    snap: () => ({ n: nRec }), load(s) { if (Number.isFinite(s.n)) nRec = s.n; upd(); card(); },
  };
} };

/* ======================= m02 — Монголчуудын уламжлалт одон орны мэдлэг =======================
   Гэр: 5 ханатай гэрийн ойролцоо хэмжээ (голч ~5.9 м, хана 1.5 м, тооно 2.45 м өндөрт, голч 1.4 м), хаалга өмнө зүг рүү.
   Одны J2000 координат [RA цаг, Dec °] — Yale BSC5. Мичидийн оддын байрлал — ой санамжаас (ойролцоо, ±1′), зөвхөн томруулсан зурагт хэрэглэнэ.
   Сар, Нар — Meeus; Сугар (Цолмон) — kit-ийн JPL элемент. Амьтны нэрт 12 цаг: хулгана цаг 23:40–01:40 … морин цаг 11:40–13:40 (өргөн хэрэглэгддэг хуваарь, ойролцоо). */
const MSTAR = { pol: [2.5303, 89.264, "Алтан гадас"], dip: [12.9005, 55.960, "Долоон бурхан"], alc: [3.7914, 24.105, "Мичид"], ori: [5.6036, -1.202, "Гурван марал"], mw1: [20.3705, 40.257, "Тэнгэрийн заадас"], mw2: [0.9451, 60.717, "Тэнгэрийн заадас"] };
const MDATE = { sum: ["Зуны туйл (6.21)", 6, 21], aut: ["Намрын тэгшитгэл (9.23)", 9, 23], win: ["Өвлийн туйл (12.22)", 12, 22], spr: ["Хаврын тэгшитгэл (3.20)", 3, 20] };
const AHOUR = ["хулгана", "үхэр", "бар", "туулай", "луу", "могой", "морин", "хонин", "бичин", "тахиа", "нохой", "гахай"];
const animalHour = (h) => AHOUR[Math.floor((((h - 23.6667) % 24 + 24) % 24) / 2) % 12];
const PLEI = [[3.7914, 24.105, 2.87], [3.8194, 24.053, 3.63], [3.7481, 24.113, 3.70], [3.7639, 24.368, 3.87], [3.7722, 23.948, 4.18], [3.7533, 24.467, 4.30], [3.8197, 24.137, 5.09], [3.7467, 24.289, 5.46], [3.7650, 24.554, 5.76]];
function buildGer(S, G) {
  const T = S.T, h = S.hw, g = new T.Group(), { R, HW, rt, HT } = G, felt = h.paint("#ece6d6", 0.95), wood = h.paint("#c2410c", 0.6), woodD = h.paint("#7c2d12", 0.7), dark = h.paint("#2b2b2e", 0.7);
  put(g, h.cyl(R + 0.05, 0.06, h.paint("#8a6a45", 0.85), { seg: 56 })); put(g, h.cyl(1.75, 0.012, h.paint("#9f1d2c", 0.95), { seg: 40 }), 0, 0.06, 0);
  const wall = put(g, h.cyl(R, HW - 0.06, felt, { seg: 64, open: true }), 0, 0.06, 0);
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 128; const cx = cv.getContext("2d"); cx.fillStyle = "#d9cfb8"; cx.fillRect(0, 0, 256, 128); cx.strokeStyle = "#8a4b1e"; cx.lineWidth = 5;
  for (let i = -4; i < 12; i++) { cx.beginPath(); cx.moveTo(i * 32, 128); cx.lineTo(i * 32 + 128, 0); cx.stroke(); cx.beginPath(); cx.moveTo(i * 32, 0); cx.lineTo(i * 32 + 128, 128); cx.stroke(); }
  const tx = new T.CanvasTexture(cv); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(14, 1); tx.colorSpace = T.SRGBColorSpace; S.onDispose(() => tx.dispose());
  const khana = new T.Mesh(new T.CylinderGeometry(R - 0.03, R - 0.03, HW - 0.06, 64, 1, true), new T.MeshStandardMaterial({ map: tx, roughness: 0.9, side: T.BackSide })); khana.position.y = 0.06 + (HW - 0.06) / 2; g.add(khana);
  const roofM = felt.clone(); roofM.side = T.DoubleSide; const roof = new T.Mesh(new T.CylinderGeometry(rt, R, HT - HW, 64, 1, true), roofM); roof.position.y = HW + (HT - HW) / 2; g.add(roof);
  const NU = 81, ug = new T.CylinderGeometry(0.016, 0.016, 1, 6); ug.translate(0, 0.5, 0); const uni = new T.InstancedMesh(ug, wood, NU), m4 = new T.Matrix4(), q = new T.Quaternion(), a3 = new T.Vector3(), b3 = new T.Vector3(), s3 = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
  for (let i = 0; i < NU; i++) { const a = (i / NU) * TAU; a3.set(Math.cos(a) * (R - 0.07), HW - 0.05, Math.sin(a) * (R - 0.07)); b3.set(Math.cos(a) * (rt + 0.01), HT - 0.05, Math.sin(a) * (rt + 0.01)).sub(a3); const len = b3.length(); q.setFromUnitVectors(Y, b3.divideScalar(len)); m4.compose(a3, q, s3.set(1, len, 1)); uni.setMatrixAt(i, m4); } g.add(uni);
  const toono = torus(S, rt, 0.05, wood); toono.rotation.x = PI / 2; toono.position.y = HT; g.add(toono); const t2 = torus(S, 0.26, 0.03, wood); t2.rotation.x = PI / 2; t2.position.y = HT + 0.1; g.add(t2);
  for (let i = 0; i < 4; i++) { const a = i * PI / 4; put(g, h.box(2 * rt, 0.035, 0.045, wood), 0, HT - 0.01, 0, 0, a, 0); }
  for (const sx of [-1, 1]) put(g, h.cyl(0.05, HT - 0.06, wood, { seg: 14 }), sx * 0.46, 0.06, 0);
  put(g, h.box(1.02, 1.42, 0.12, woodD), 0, 0.06, R - 0.02); put(g, h.box(0.82, 1.28, 0.08, h.paint("#d97706", 0.6)), 0, 0.1, R + 0.03);
  for (const y of [0.55, 1.1]) { const b = torus(S, R + 0.012, 0.018, h.paint("#5b4630", 0.9)); b.rotation.x = PI / 2; b.position.y = y; g.add(b); }
  put(g, h.box(0.5, 0.42, 0.62, dark), 0, 0.06, 0.42); put(g, h.cyl(0.055, HT + 0.55, dark, { seg: 14 }), 0, 0.48, 0.42);
  put(g, h.box(1.25, 0.56, 0.46, h.paint("#c2410c", 0.55)), 0, 0.06, -R + 0.42); put(g, h.box(0.5, 0.36, 0.36, h.paint("#b45309", 0.55)), 0, 0.62, -R + 0.42); put(g, h.box(0.55, 0.5, 0.42, h.paint("#b45309", 0.55)), 1.0, 0.06, -R + 0.62, 0, -0.35, 0);
  for (const sx of [-1, 1]) { put(g, h.box(0.8, 0.38, 1.9, h.paint("#7c4a21", 0.7)), sx * (R - 0.66), 0.06, -0.25, 0, sx * 0.08, 0); put(g, h.box(0.78, 0.09, 1.86, h.paint(sx > 0 ? "#1d4ed8" : "#b91c1c", 0.9)), sx * (R - 0.66), 0.44, -0.25, 0, sx * 0.08, 0); }
  const pl = new T.PointLight(0xffd9a6, 2.2, 0, 2); pl.position.set(0, 1.5, -0.4); g.add(pl);
  return { g, roof, wall, pl };
}
MODES.m02 = { title: "Монголчуудын уламжлалт одон орны мэдлэг", scene: { unit: 1, hardware: true, sky: { mw: 1.0, gain: 1.35 }, fly: { max: 18 }, far: 12000, env: 0.35, clock: { jd: SP.jdOf(2026, 6, 21, 1), rate: 1 / 48, show: true } }, make(S, X) {
  const T = S.T, R0 = S.V.root, G = { R: 2.95, HW: 1.56, rt: 0.7, HT: 2.5 }, DS = 2500;
  const st = site(S, { g1: "#8d8256", g2: "#5f7a3c", seed: 17, nightOp: 0.35 }), sf = skyFrame(S), ger = buildGer(S, G); R0.add(ger.g);
  { const g2 = buildGer(S, G); g2.g.position.set(-13, 0, -17); g2.g.rotation.y = 0.2; g2.pl.intensity = 0; R0.add(g2.g); }
  S.target({ k: "ger", n: "Гэр", pos: [0, 1.3, 0], r: 3 });
  const moon = S.planet("moon", { r: 34, pos: [0, DS, 0], nav: false, pick: false, n: "Сар (×3)" });
  const ven = flag(new T.Mesh(new T.SphereGeometry(5, 12, 8), new T.MeshBasicMaterial({ color: 0xfff4d6 }))); R0.add(ven);
  // тооноор туссан толбо ба гэрлийн багана
  const NR = 4, NS = 36, pp = new Float32Array((1 + NR * NS) * 3), pix = []; for (let s = 0; s < NS; s++) pix.push(0, 1 + s, 1 + (s + 1) % NS); for (let r = 0; r < NR - 1; r++) for (let s = 0; s < NS; s++) { const a = 1 + r * NS + s, b = 1 + r * NS + (s + 1) % NS, c = a + NS, d = b + NS; pix.push(a, c, b, b, c, d); }
  const pg = new T.BufferGeometry(); pg.setAttribute("position", new T.BufferAttribute(pp, 3)); pg.setIndex(pix);
  const patch = flag(new T.Mesh(pg, new T.MeshBasicMaterial({ color: new T.Color("#fff0c2"), transparent: true, opacity: 0.92, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))); patch.frustumCulled = false; patch.renderOrder = 6; R0.add(patch);
  const sp = new Float32Array(NS * 6), six = []; for (let s = 0; s < NS; s++) { const a = s * 2, b = ((s + 1) % NS) * 2; six.push(a, a + 1, b, b, a + 1, b + 1); }
  const sg = new T.BufferGeometry(); sg.setAttribute("position", new T.BufferAttribute(sp, 3)); sg.setIndex(six);
  const shaft = flag(new T.Mesh(sg, new T.MeshBasicMaterial({ color: new T.Color("#ffe6a8"), transparent: true, opacity: 0.07, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }))); shaft.frustumCulled = false; shaft.renderOrder = 7; R0.add(shaft);
  const hv = new T.Vector3(), sunV = new T.Vector3(), pc = new T.Vector3(), tv = new T.Vector3(), sh = {}, mh = {}, vv = {};
  function hit(qx, qz, s, out) {   // тооны хавтгайн (qx, HT, qz) цэгээс −s чиглэлд гэрийн дотор гадаргатай огтлолцох цэг → бүс: 0 шал, 1 хана, 2 унь
    const y0 = 0.08, Rw = G.R - 0.1, t = (G.HT - y0) / s.y, x = qx - s.x * t, z = qz - s.z * t; if (x * x + z * z <= Rw * Rw) { out.set(x, y0, z); return 0; }
    const a = s.x * s.x + s.z * s.z, b = -2 * (qx * s.x + qz * s.z), c = qx * qx + qz * qz - Rw * Rw, tw = (-b + Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a), yw = G.HT - s.y * tw;
    if (yw <= G.HW) { out.set(qx - s.x * tw, yw, qz - s.z * tw); return 1; }
    let lo = 0, hi = tw; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2, y = G.HT - s.y * m, rr = Math.hypot(qx - s.x * m, qz - s.z * m), rho = G.rt + (Rw - G.rt) * clamp((G.HT - y) / (G.HT - G.HW), 0, 1); if (rr < rho - 0.02) lo = m; else hi = m; }
    out.set(qx - s.x * lo, G.HT - s.y * lo, qz - s.z * lo); return 2;
  }
  let zone = 0, Ap = 0, hSun = 0, lit = false;
  function beam() {
    lit = sunV.y > 0.04; patch.visible = shaft.visible = lit; if (!lit) return;
    zone = hit(0, 0, sunV, pc); pp[0] = pc.x; pp[1] = pc.y; pp[2] = pc.z; Ap = Math.atan2(pc.x, -pc.z) * R2D; hSun = Math.atan2(G.HT - pc.y, Math.hypot(pc.x, pc.z)) * R2D;
    for (let r = 0; r < NR; r++) for (let s = 0; s < NS; s++) { const a = (s / NS) * TAU, rr = G.rt * 0.93 * (r + 1) / NR, qx = Math.cos(a) * rr, qz = Math.sin(a) * rr; hit(qx, qz, sunV, hv); const o = (1 + r * NS + s) * 3; pp[o] = hv.x; pp[o + 1] = hv.y; pp[o + 2] = hv.z;
      if (r === NR - 1) { sp[s * 6] = qx; sp[s * 6 + 1] = G.HT; sp[s * 6 + 2] = qz; sp[s * 6 + 3] = hv.x; sp[s * 6 + 4] = hv.y; sp[s * 6 + 5] = hv.z; } }
    pg.attributes.position.needsUpdate = true; sg.attributes.position.needsUpdate = true;
  }
  // тэнгэрийн нэрс
  const mk = Object.keys(MSTAR).map((k) => { const o = { k, v: new T.Vector3(0, DS, 0), on: false }; o.m = S.mark(() => o.v, MSTAR[k][2], { color: k === "alc" ? "#bfdbfe" : "#fde68a" }); o.m.show(false); return o; });
  const mkV = { v: new T.Vector3(), m: S.mark(() => mkV.v, "Цолмон (Сугар)", { color: "#fff4d6" }) }, mkN = [["Хойд — хоймор", 0, -1], ["Өмнөд — хаалга", 0, 1], ["Зүүн", 1, 0], ["Баруун", -1, 0]].map(([n, x, z]) => { const p = new T.Vector3(x * (G.R - 0.15), G.HW + 0.12, z * (G.R - 0.15)); return S.mark(() => p, n, { color: "#fed7aa" }); });
  const lines = () => { try { S.sky.constellations(true, { keys: ["UMa", "UMi", "Ori", "Tau", "Cas"], color: "#7fa0d8" }); } catch {} }; lines(); SP.starData().then(lines).catch(() => {});
  const eye = eyeCard(S, 224, 200);
  let inside = true, nRec = 0, tPlot = -1, polS = [], micL = null, micN = 0, micP = [], pol0 = 0, cT = 0, conj = null;
  const city = () => CITY[X.p.place] || CITY.ub, exp = () => (X.p.exp === "pol" || X.p.exp === "mic" ? X.p.exp : "sun"), zone0 = () => city()[3];
  const solarT = () => 12 + sh.H * R2D / 15, polAlt = () => { sf.dir(MSTAR.pol[0] * 15 * DR, MSTAR.pol[1] * DR, tv); return Math.asin(clamp(tv.y, -1, 1)) * R2D; };
  function micNow() { const jd = S.clock.jd, Tc = (jd - JD2000) / 36525; moonEcl(jd, _m); const al = (59.992 + PREC * Tc) * DR, ab = 4.051 * DR, sep = sepRD(_m.lon, _m.lat, al, ab) * R2D, el = elong(jd); return { sep, age: jd - newMoonBefore(jd), k: (1 - Math.cos(el)) / 2, el }; }
  function nextConj(jd0) { const tg = (59.992 + PREC * (jd0 - JD2000) / 36525) * DR; moonEcl(jd0, _m); let t = jd0 + norm(tg - _m.lon) / DR / 13.1764; for (let i = 0; i < 6; i++) { moonEcl(t, _m); t += wrap(tg - _m.lon) / DR / 13.1764; } return t; }
  function sky() {
    const c = city(), jd = S.clock.jd, la = c[1] * DR, lo = c[2] * DR, lst = gmstR(jd) + lo; sunHor(jd, la, lo, sh); sunV.set(sh.x, sh.y, sh.z); st.setSun(sh.x, sh.y, sh.z); sf.set(la, lst);
    const Tc = (jd - JD2000) / 36525; moonEcl(jd, _m); ecl2eq(_m.lon - PREC * Tc * DR, _m.lat, _q); horiz(_q.ra, _q.dec, la, lst, mh); moon.pos.set(mh.x * DS, mh.y * DS, mh.z * DS);
    const he = SP.helio("earth", jd), hv2 = SP.helio("venus", jd), dx = hv2[0] - he[0], dy = hv2[1] - he[1], dz = hv2[2] - he[2]; ecl2eq(Math.atan2(dy, dx), Math.atan2(dz, Math.hypot(dx, dy)), _q); horiz(_q.ra, _q.dec, la, lst, vv); ven.position.set(vv.x * DS, vv.y * DS, vv.z * DS); mkV.v.copy(ven.position);
    const night = st.st.day < 0.45, nm = !!X.p.names; ven.visible = vv.y > 0.02 && st.st.day < 0.8; mkV.m.show(nm && ven.visible && !inside);
    for (const o of mk) { sf.dir(MSTAR[o.k][0] * 15 * DR, MSTAR[o.k][1] * DR, o.v); const up = o.v.y > 0.1; o.v.multiplyScalar(DS); o.on = up; o.m.show(nm && night && up && !inside); }
    if (mk[4].on && mk[5].on) (mk[4].v.y > mk[5].v.y ? mk[5] : mk[4]).m.show(false);
    for (const m of mkN) m.show(inside); beam(); ger.pl.intensity = inside ? lerp(2.4, 1.0, st.st.day) : lerp(1.6, 0, st.st.day);
  }
  function view(sec = 0) {
    if (inside) return S.view({ pos: [2.1, 1.75, 0.95], target: [-0.9, 0.3, -1.4] }, sec);
    if (exp() === "sun") return S.view({ pos: [7.5, 2.8, 10.5], target: [0, 1.5, 0] }, sec);
    if (exp() === "mic") { const d = mk[2].v, hl = Math.hypot(d.x, d.z) || 1, ux = d.x / hl, uz = d.z / hl, px = -ux * 13, pz = -uz * 13; return S.view({ pos: [px, 1.7, pz], target: [px + d.x / DS * 40, 1.7 + Math.max(0.12, d.y / DS) * 40, pz + d.z / DS * 40] }, sec); }
    return S.view({ pos: [3.5, 1.7, 15], target: [0, 12.3, 0] }, sec);
  }
  function drawMic() {
    const cx = eye.cx, W = eye.w, H = eye.h, sc = 25, jd = S.clock.jd, Tc = (jd - JD2000) / 36525; cx.fillStyle = st.st.day > 0.5 ? "#35507c" : "#050814"; cx.fillRect(0, 0, W, H);
    const ra0 = PLEI[0][0] * 15 * DR, de0 = PLEI[0][1] * DR, P = (ra, de) => [W / 2 - wrap(ra - ra0) * Math.cos(de0) * R2D * sc, H / 2 - (de - de0) * R2D * sc];
    for (const s of PLEI) { const [x, y] = P(s[0] * 15 * DR, s[1] * DR); cx.fillStyle = "#cfe0ff"; cx.beginPath(); cx.arc(x, y, Math.max(0.9, 3.6 - (s[2] - 2.8) * 0.85), 0, TAU); cx.fill(); }
    moonEcl(jd, _m); ecl2eq(_m.lon - PREC * Tc * DR, _m.lat, _q); const [mx, my] = P(_q.ra, _q.dec), mr = 0.26 * sc; sunEcl(jd, _s); const mra = _q.ra, mde = _q.dec; ecl2eq(_s.lon - PREC * Tc * DR, 0, _q);
    const th = Math.atan2(-(Math.sin(_q.dec) * Math.cos(mde) - Math.cos(_q.dec) * Math.sin(mde) * Math.cos(_q.ra - mra)), -Math.cos(_q.dec) * Math.sin(_q.ra - mra)), el = elong(jd), ck = Math.cos(el);
    cx.save(); cx.translate(mx, my); cx.rotate(th); cx.fillStyle = "#2a2f3a"; cx.beginPath(); cx.arc(0, 0, mr, 0, TAU); cx.fill(); cx.fillStyle = "#f4ecd0"; cx.beginPath(); cx.arc(0, 0, mr, -PI / 2, PI / 2); cx.ellipse(0, 0, Math.abs(ck) * mr, mr, 0, PI / 2, -PI / 2, ck > 0); cx.fill(); cx.restore();
    cx.fillStyle = "#9fb4d8"; cx.font = "11px sans-serif"; cx.fillText("Томруулсан зураг: талбай " + (W / sc).toFixed(1) + "°", 8, H - 8); cx.fillText("Мичид", W / 2 + 20, H / 2 - 18);
  }
  function card(force) {
    const e = exp(), c = city(); let html;
    if (e === "sun") html = "<h5>Тооны нарны толбо</h5><table>" + (lit ? row2("Байрлал", ["шалан дээр", "ханан дээр", "унин дээр"][zone]) + row2("Азимут (хоймроос)", sgn(Ap, 0) + "°") + row2("Нарны өндөр", f1(hSun) + "°") + row2("Нарны цаг", hm(solarT()) + " · " + animalHour(solarT()) + " цаг") : row2("Нар", "хаяанаас доор")) + "</table><small>Толбо өглөө баруун талаас орж, үд дунд хоймор талд хамгийн ойртож, орой зүүн тал руу гарна.</small>";
    else if (e === "pol") html = "<h5>Алтан гадас</h5><table>" + row2("Өндөр", f2(polAlt()) + "°") + row2("Хэмжилт", polS.length) + row2("Дундаж", polS.length ? f2(polS.reduce((a, b) => a + b, 0) / polS.length) + "°" : "—") + "</table><small>Алтан гадас туйлаас 0.7° зайтай тул хоногт жижиг тойрог зурна — шөнийн турш хэд хэмжиж дундажла.</small>";
    else { const m = micNow(); html = "<h5>Мичид ба Сар</h5><table>" + row2("Өнцгийн зай", f1(m.sep) + "°") + row2("Сарны нас", f1(m.age) + " хоног") + row2("Гэрэлтсэн хэсэг", Math.round(m.k * 100) + " %") + "</table>"; }
    if (e === "mic") { eye.show(html); drawMic(); } else S.card(html);
  }
  function cfg() { const e = exp(); X.chartCfg(e === "sun" ? { x: "Жинхэнэ нарны цаг, ц", y: "Толбоны азимут (хоймроос), °" } : e === "pol" ? { x: "Хугацаа, ц", y: "Алтан гадсын өндөр, °" } : { x: "Тохиолын дугаар", y: "Сарны нас, хоног" }); X.plotClear(); tPlot = -1; polS = []; micL = null; micN = 0; micP = []; pol0 = S.clock.jd;
    if (e === "sun") X.plotSet(1, [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19].map((h) => [h, (h - 12) * 15])); }
  function setDate(hLoc) { const d = MDATE[X.p.date] || MDATE.sum; S.clock.jd = SP.jdOf(2026, d[1], d[2], hLoc - zone0()); }
  function start() { const e = exp(); inside = e === "sun"; setDate(e === "sun" ? 10 : 22.5); if (e === "mic") { S.clock.jd = SP.jdOf(2026, 9, 1, 12); goConj(); } S.clock.rate = +X.p.rate; cfg(); sky(); view(0); card(true); }
  function goConj() { const t = nextConj(S.clock.jd + 1.5), c = city(), la = c[1] * DR, lo = c[2] * DR, o = {}, a = {}; let best = null, ba = 0.09; const Tc = (t - JD2000) / 36525;
    for (let k = -12; k <= 12; k++) { const jd = t + k / 24; sunHor(jd, la, lo, o); if (o.y > -0.14) continue; horiz(MSTAR.alc[0] * 15 * DR, MSTAR.alc[1] * DR, la, gmstR(jd) + lo, a); if (a.y - Math.abs(k) * 0.004 > ba) { ba = a.y - Math.abs(k) * 0.004; best = jd; } }
    S.clock.jd = best ?? t; conj = { t, seen: best != null }; if (best == null) X.note("Энэ тохиол өдрийн гэрэлд эсвэл хаяанаас доор болж байна — нүдэнд харагдахгүй (тооцооллоор бүртгэж болно)."); }
  S.clock.text = () => dateLoc(S.clock.jd, zone0()) + " " + timeLoc(S.clock.jd, zone0()) + " (" + city()[0] + ")" + (S.clock.rate ? "<small>1 с = " + fmt.time(S.clock.rate * 86400, 2) + "</small>" : "<small>зогссон</small>");
  return {
    goal: "Монгол гэр бол <b>одон орны багаж</b>: тооноор туссан нарны толбо хана, унь дээгүүр шилжихээр <b>цаг</b>, үд дундын байрлалаар нь <b>улирал</b> мэдэгдэнэ. Гэрийн тооноор цаг барьж, <b>Алтан гадсын</b> өндрөөс өргөргөө, <b>Мичид–Сарны тохиолоос</b> сарны тооллыг өөрөө хэмжиж, орчин үеийн тооцоотой жишнэ.",
    kit: ["Таван ханатай гэр (хаалга өмнө зүгт), тооно, унь, хана — дотор гаднаас нь үзнэ", "Монгол орны өргөрөг дэх жинхэнэ тэнгэр: Нар, Сар, Сугар (эфемерид), 9000 од", "Уламжлалт нэрс: Алтан гадас, Долоон бурхан, Мичид, Гурван марал, Тэнгэрийн заадас, Цолмон", "Өнцөг хэмжигч, Мичидийн томруулсан зураг"],
    theory: "<b>Тооны нарны цаг.</b> Гэрийн хаалга өмнө зүг рүү хардаг тул тооноор орсон нарны толбо өглөө баруун хана, унинд тусч, үд дунд хоймор тал руу хамгийн гүн орж, орой зүүн тал руу шилжинэ. Толбоны чиглэл = Нарны азимут + 180°. Үд дундын Нарны өндөр <b>h = 90° − φ + δ</b> (φ — өргөрөг, δ — Нарны хазайлт: зун +23.4°, өвөл −23.4°) тул зун толбо шалан дээр, өвөл унь, ханан дээр тусна — толбо <b>хуанли</b> болно. Малчид толбо аль унь, ханын толгойд хүрэхээр өдрийн ажлын цагийг баримжаалж ирсэн.<br><b>Алтан гадас</b> (Polaris) тэнгэрийн хойд туйлд бараг давхцах тул хоногийн турш байраа бараг өөрчлөхгүй, чиг заана; хаяанаас дээших өндөр нь ажиглагчийн <b>өргөрөгтэй тэнцүү</b>. <b>Долоон бурхан</b> түүнийг тойрон хоногт нэг эргэнэ.<br><b>Мичид–Сарны тохиол.</b> Сар одод дундуур 27.32 хоногт нэг тойрдог (одны сар) тул сар бүр Мичидтэй зэрэгцэнэ. Фаз нь 29.53 хоногт давтагддаг (синод сар) болохоор тохиол бүрд Сарны нас ≈ 2.2 хоногоор багасна. Уламжлалт яриагаар нүүдэлчид тохиол сарны хэдний өдөр болсноор улирлын явцыг баримжаалдаг байжээ.<br><b>Арван хоёр жил, жаран.</b> 12 амьтан × 5 махбод = 60 жилийн мөчлөг; өдрийг мөн амьтны нэрт 12 цагт хуваана (морин цаг — үд дунд).",
    safety: "Гэрийн хэмжээ ойролцоо; толбоны хэлбэрийг тооны хүрээгээр (цагариг, өрх, яндангүйгээр) тооцсон. Сарыг 3 дахин томруулж үзүүлсэн (томруулсан зурагт бодит харьцаатай). Амьтны цагийн зааг (… 11:40–13:40 морин цаг) ба тохиолоор улирал баримжаалах тухай нь нийтлэг уламжлалт тайлбар — нутаг нутагт ялгаатай байж болно. Жарны жилийн нэрийг Григорийн оны дугаараар гаргасан (жинхэнэ зааг нь Цагаан сар). Одны байрлал J2000 каталогийнх.",
    steps: ["Гэр дотор толбо хэрхэн шилжихийг ажигла; «Хэмжиж бүртгэх» товчоор өглөө, үд, оройн байрлалыг бүртгэ.", "«Дараагийн агшин» товчоор жинхэнэ үд дунд руу очиж, толбоноос Нарны өндөр, хазайлт δ-г гарга.", "Огноог өвлийн туйл болгож толбо шалнаас унь руу нүүснийг хар — тэнцүү өнцгийн «цаг» улирлаар хэр зөрөхийг графикаас шалга.", "Туршилтыг «Алтан гадас» болгож, «Дараагийн агшин» товчоор 3 цаг тутам 3–4 удаа өндрийг хэмжиж өргөргөө ол; байршлыг сольж давт.", "«Мичид–Сарны тохиол» туршилтад дараалсан тохиолуудыг бүртгэж, Сарны нас тохиол бүрд хэдээр багасахыг ол."],
    params: [
      { k: "exp", n: "Туршилт", opts: [["sun", "Тооно — нарны цаг ба хуанли"], ["pol", "Алтан гадас — өргөрөг"], ["mic", "Мичид–Сарны тохиол"]], v: "sun" },
      { k: "place", n: "Байршил", opts: CITYOPT, v: "ub" },
      { k: "date", n: "Огноо", opts: Object.keys(MDATE).map((k) => [k, MDATE[k][0]]), v: "sum" },
      { k: "rate", n: "Цагийн хурд", opts: [[1 / 48, "30 мин/с"], [1 / 144, "10 мин/с"], [1 / 8, "3 цаг/с"], [0, "Зогсоох"]], v: 1 / 48 },
      { k: "names", n: "Одны уламжлалт нэрс", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Хэмжиж бүртгэх", pri: true, icon: "plus" }, { k: "next", n: "Дараагийн агшин (үд · +3 ц · тохиол)", icon: "arrow" }, { k: "view", n: "Гэр дотор / гадна", icon: "eye" }],
    chart: { x: "Жинхэнэ нарны цаг, ц", y: "Толбоны азимут (хоймроос), °", type: "scatter", series: [{ n: "Хэмжилт", c: "#e11d48" }, { n: "Тэнцүү өнцгийн цаг (15°/ц)", c: "#64748b" }] },
    cols: ["Туршилт", "Огноо, цаг", "Ажигласан", "Хэмжсэн", "Тооцсон", "Жишилт"],
    reset() { nRec = 0; start(); },
    onParam(k) { if (k === "exp" || k === "date") start(); else if (k === "rate") S.clock.rate = +X.p.rate; else if (k === "place") { cfg(); sky(); } card(true); },
    onAction(k) {
      const c = city(), jd = S.clock.jd, e = exp(), when = dateLoc(jd, zone0()) + " " + timeLoc(jd, zone0());
      if (k === "view") { inside = !inside; sky(); view(0.8); return; }
      if (k === "next") {
        if (e === "sun") { let t = jd; if (sh.H > 0.02) t += 0.5; for (let i = 0; i < 4; i++) { sunHor(t, c[1] * DR, c[2] * DR, sh); t -= sh.H / TAU * 0.99727; } S.clock.jd = t; }
        else if (e === "pol") { let t = jd + 0.125; const o = {}; for (let i = 0; i < 16; i++) { sunHor(t, c[1] * DR, c[2] * DR, o); if (o.y < -0.12) break; t += 1 / 24; } S.clock.jd = t; } else goConj();
        sky(); if (e === "mic") view(0.6); card(true); X.step(1); return;
      }
      if (e === "sun") {
        if (!lit) { X.note("Нар хаяанаас доор байна — толбо алга. Цагийг гүйлгэ."); return; }
        const ts = solarT(), est = 12 + Ap / 15, a = Ap + 0.6 * nz(jd, 1), hh = hSun + 0.3 * nz(jd, 2), noon = Math.abs(sh.H) < 0.07, dl = hh - (90 - c[1]);
        X.row(["Тооно", when, ["шал", "хана", "унь"][zone] + " · азимут " + sgn(a, 0) + "°", "h = " + f1(hh) + "°", noon ? "үд: δ = h − (90° − φ) = " + sgn(dl) + "°" : "тэнцүү өнцгөөр " + hm(12 + a / 15), noon ? "бодит δ = " + sgn(sh.dec * R2D) + "°" : "нарны цаг " + hm(ts) + " · зөрүү " + sgn((est - ts) * 60, 0) + " мин"]);
        X.plot(0, +ts.toFixed(2), +a.toFixed(1)); nRec++; X.step(0); if (noon) X.step(1);
        if (nRec >= 4) X.result("Толбоны азимут нь цагтай хамт жигд өсдөггүй: үд дундын орчим зун (Нар өндөр) 15°/ц-аас хурдан, өглөө орой удаан шилжинэ — «тэнцүү өнцгийн цаг» хэдэн арван минутаар зөрнө. Тиймээс малчид нэг унь, ханын толгойг улирал бүрд өөр цагт харгалзуулж дадсан. Үд дундын толбоны байрлал h = 90° − φ + δ-ээр жилийн турш шалнаас унь хүртэл нүүж, <b>зун, өвлийн туйл, тэгшитгэлийг</b> заана: гэр бол цаг төдийгүй хуанли.");
      } else if (e === "pol") {
        if (st.st.day > 0.4) { X.note("Өдрийн гэрэлд од харагдахгүй — шөнө болтол цагийг гүйлгэ («Дараагийн агшин»)."); return; }
        const hh = polAlt() + 0.08 * nz(jd, 3); polS.push(hh); const mean = polS.reduce((a, b) => a + b, 0) / polS.length;
        X.row(["Алтан гадас", when, "хаяанаас дээших өндөр", f2(hh) + "°", "дундаж φ ≈ " + f2(mean) + "° (" + polS.length + " хэмжилт)", c[0] + ": φ = " + f2(c[1]) + "° · зөрүү " + sgn(mean - c[1], 2) + "°"]); nRec++; X.step(3);
        if (polS.length >= 3) X.result("Алтан гадсын дундаж өндөр <b>" + f2(mean) + "°</b> гарлаа; газрын зураг дээрх өргөрөг (" + esc(c[0]) + ") " + f2(c[1]) + "° — зөрүү " + f2(Math.abs(mean - c[1])) + "°. Нэг удаагийн хэмжилт ±0.7° хүртэл зөрж болно (од туйлыг тойрон жижиг тойрог зурдаг); 6 ба 12 цагийн зайтай хэмжилтүүдийг дундажлахад арилна — өвлийн урт шөнө хамгийн тохиромжтой, зуны богино шөнө зөрүү бүрэн арилахгүй. Хойш 111 км явах тутам Алтан гадас 1°-аар өндөрсөнө — нүүдэлчид, далайчид үүгээр чиг, өргөргөө барьж ирсэн.");
      } else {
        const m = micNow(), t = conj ? conj.t : jd, age = t - newMoonBefore(t), dt = micL ? t - micL.t : 0; if (micL && Math.abs(dt) < 5) { X.note("Энэ тохиол бүртгэгдсэн — «Дараагийн агшин» дарж дараагийн тохиол руу оч."); return; }
        micN += micL ? Math.round(dt / 27.32) : 0; micP.push([micN, age]);
        X.row(["Мичид–Сар", dateLoc(t, zone0()) + (conj && !conj.seen ? " (харагдахгүй)" : ""), "зай " + f1(m.sep) + "° · фаз " + Math.round(m.k * 100) + " %", "Сарны нас " + f1(age) + " хоног (≈ сарын " + (Math.floor(age) + 1) + "-ний өдөр)", micL ? "өмнөх тохиолоос " + f2(dt) + " хоног" : "эхний тохиол", micL ? "нас " + sgn(age - micL.age - (age - micL.age > 15 ? 29.53 : 0), 1) + " хоног" : "—"]);
        X.plot(0, micN, +age.toFixed(1)); micL = { t, age }; nRec++; X.step(4);
        if (micP.length >= 4) { let s = 0, n = 0; for (let i = 1; i < micP.length; i++) { let d = micP[i][1] - micP[i - 1][1]; if (d > 15) d -= 29.53; s += d / (micP[i][0] - micP[i - 1][0] || 1); n++; }
          X.result("Сар Мичидтэй дунджаар <b>27.3 хоног</b> тутам тохиож (одны сар), тохиол бүрд Сарны нас <b>" + sgn(s / n) + " хоногоор</b> өөрчлөгдөж байна (онолоор 27.32 − 29.53 = −2.2). Намар тэргэл Сар, өвөл дэлбэн, хавар нарийн хавирган Сар Мичидтэй тохионо — тохиол сарны хэдэнд болсноор жилийн аль үе болохыг хэлж болдгийн учир энэ. Тооцоог эфемеридээс хийсэн; уламжлалт тооллын нарийн дүрэм нутаг нутагт өөр."); }
      }
      card(true);
    },
    tick(dt) {
      const e = exp(); if (e === "sun" && S.clock.rate > 0 && sh.y < -0.05) S.clock.jd += dt * S.clock.rate * 7;
      sky(); const jd = S.clock.jd;
      if (e === "sun" && lit) { const q = Math.floor(jd * 48); if (q !== tPlot) { tPlot = q; X.plot(0, +solarT().toFixed(2), +Ap.toFixed(1)); } }
      else if (e === "pol" && st.st.day < 0.4) { const q = Math.floor(jd * 72); if (q !== tPlot) { tPlot = q; X.plot(0, +((jd - pol0) * 24).toFixed(2), +polAlt().toFixed(3)); } }
      cT += dt; if (cT > 0.4) { cT = 0; card(); }
    },
    read() {
      const c = city(), jd = S.clock.jd, e = exp(), yr = SP.jdDate(jd + zone0() / 24).getUTCFullYear(), base = [["Орон нутгийн цаг", timeLoc(jd, zone0())], ["Жарны жил", yearName(yr)]];
      if (e === "sun") return base.concat([["Жинхэнэ нарны цаг", hm(solarT()) + " (" + animalHour(solarT()) + " цаг)"], ["Нарны өндөр", f1(Math.asin(clamp(sh.y, -1, 1)) * R2D), "°"], ["Толбо", lit ? ["шал", "хана", "унь"][zone] + ", " + sgn(Ap, 0) + "°" : "—"], ["Бүртгэсэн", nRec]]);
      if (e === "pol") { sf.dir(MSTAR.dip[0] * 15 * DR, MSTAR.dip[1] * DR, tv); return base.concat([["Алтан гадсын өндөр", f2(polAlt()), "°"], ["Өргөрөг (газрын зураг)", f2(c[1]), "°"], ["Долоон бурхны өндөр", f1(Math.asin(clamp(tv.y, -1, 1)) * R2D), "°"], ["Бүртгэсэн", nRec]]); }
      const m = micNow(); return base.concat([["Мичид–Сарны зай", f1(m.sep), "°"], ["Сарны нас", f1(m.age), "хоног"], ["Сарны фаз", Math.round(m.k * 100), "%"], ["Бүртгэсэн", nRec]]);
    },
    snap: () => ({ n: nRec, in: inside ? 1 : 0 }), load(s) { if (Number.isFinite(s.n)) nRec = s.n; },
  };
} };

/* ======================= m03 — Нарны цаг: хэвтээ, босоо, экваторын цаг; цагийн тэгшитгэл ба аналемма =======================
   Локал тэнхлэг: x — зүүн, y — дээш, z — өмнө. Гномоны ирмэг (стиль) S тэнгэрийн туйл руу чиглэвэл сүүдрийн чиглэл зөвхөн цагийн өнцөг H-ээс хамаарна.
   Цагийн шугам: хэвтээ цагт tan θ = sin φ · tan H, өмнө зүг харсан босоо цагт tan θ = cos φ · tan H, экваторын цагт θ = H (15°/ц).
   Сүүдэр: d = S − L·(S·n)/(L·n) (L — Нар руу, n — цагийн хавтгайн нормаль). Нарны байрлал — Meeus 25 (цагийн тэгшитгэлийн туйл: −14.2 мин (2.11), +16.4 мин (11.3)). */
MODES.m03 = { title: "Нарны цаг", scene: { unit: 1, hardware: true, sky: { mw: 0.8 }, fly: { max: 10 }, far: 12000, env: 0.5, clock: { jd: SP.jdOf(2026, 6, 21, 1), rate: 1 / 96, show: true } }, make(S, X) {
  const T = S.T, R0 = S.V.root, h = S.hw, DS = 2500, YT = 0.946, GL = 0.5;
  const st = site(S, { g1: "#93865d", g2: "#6a7f45", seed: 23 }), sf = skyFrame(S);
  const stone = h.paint("#b8b2a4", 0.9), stone2 = h.paint("#8f897c", 0.9), bronze = h.paint("#c9a45a", 0.45), brD = h.paint("#6b4f22", 0.5), ink = new T.MeshBasicMaterial({ color: 0x2a1c0c }), shM = new T.MeshBasicMaterial({ color: 0x05060a, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  put(R0, h.cyl(3.4, 0.08, stone, { seg: 64 })); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; put(R0, h.box(0.22, 0.14, 0.22, stone2), Math.sin(a) * 3.05, 0.08, -Math.cos(a) * 3.05, 0, -a, 0); }
  const nMk = new T.Vector3(0, 0.45, -3.05); S.mark(() => nMk, "Хойд", { color: "#e2e8f0" });
  { const g2 = buildGer(S, { R: 2.95, HW: 1.56, rt: 0.7, HT: 2.5 }); g2.g.position.set(-11, 0, -15); g2.pl.intensity = 0; R0.add(g2.g); }
  const dg = new T.Group(); R0.add(dg); const dH = new T.Group(), dV = new T.Group(), dE = new T.Group(), ped = new T.Group(); dg.add(dH, dV, dE); R0.add(ped);
  put(ped, h.cyl(0.4, 0.12, stone2, { seg: 32 }), 0, 0.08, 0); put(ped, h.cyl(0.3, 0.74, stone, { r2: 0.24, seg: 32 }), 0, 0.2, 0);
  put(dH, h.cyl(0.56, 0.045, bronze, { seg: 64 }), 0, 0.9, 0); put(dH, torus(S, 0.55, 0.012, brD), 0, YT, 0, PI / 2, 0, 0);
  put(dV, h.box(1.5, 1.95, 0.24, stone), 0, 0.08, -0.12); put(dV, h.box(1.16, 1.2, 0.02, bronze), 0, 0.62, 0.012); put(dV, h.box(1.7, 0.1, 0.34, stone2), 0, 2.03, -0.12);
  put(dE, h.cyl(0.035, 0.42, brD, { seg: 12 }), 0, 0.92, 0); const eG = new T.Group(); eG.position.set(0, 1.34, 0); dE.add(eG); put(eG, h.cyl(0.46, 0.02, bronze, { seg: 64 }), 0, -0.01, 0); put(eG, h.cyl(0.011, 0.9, brD, { seg: 10 }), 0, -0.45, 0); put(eG, torus(S, 0.455, 0.012, brD), 0, 0, 0, PI / 2, 0, 0);
  const bar = (mat, par) => { const g = new T.BoxGeometry(1, 1, 1); g.translate(0.5, 0, 0); const m = flag(new T.Mesh(g, mat)); m.matrixAutoUpdate = false; m.frustumCulled = false; par.add(m); return m; };
  const vx = new T.Vector3(), vy = new T.Vector3(), vz = new T.Vector3(), vo = new T.Vector3(), Lw = new T.Vector3(), Ll = new T.Vector3(), Sv = new T.Vector3(), nV = new T.Vector3(), e1 = new T.Vector3(1, 0, 0), e2 = new T.Vector3(), dv = new T.Vector3(), Fp = new T.Vector3(), qd = new T.Quaternion(), YA = new T.Vector3(0, 1, 0), d2 = new T.Vector3();
  const setBar = (m, o, dir, len, w, th, nrm) => { vx.copy(dir).multiplyScalar(len); vy.copy(nrm).multiplyScalar(th); vz.crossVectors(dir, nrm).multiplyScalar(w); m.matrix.makeBasis(vx, vy, vz).setPosition(o); m.matrixWorldNeedsUpdate = true; };
  const NL = 17, lines = { h: [], v: [], e: [] }; for (let i = 0; i < NL; i++) { lines.h.push(bar(ink, dH)); lines.v.push(bar(ink, dV)); lines.e.push(bar(ink, dE), bar(ink, dE)); }
  const shadow = bar(shM, dg), shadow2 = bar(shM, dg); shadow.renderOrder = shadow2.renderOrder = 5;
  const gnoH = new T.Mesh(new T.BufferGeometry(), brD), gnoV = new T.Mesh(new T.BufferGeometry(), brD); dH.add(gnoH); dV.add(gnoV);
  const hrMk = [6, 9, 12, 15, 18].map((hr) => { const o = { hr, p: new T.Vector3() }; o.m = S.mark(() => o.p, String(hr), { color: "#fde68a" }); return o; });
  // тэнгэр: өдрийн зам, аналемма
  const pathN = 96, path = S.line(new Array(pathN + 1).fill([0, 0, 0]), { color: "#fde047", opacity: 0.75, parent: R0 }); path.frustumCulled = false;
  const anaP = new Float32Array(40 * 3), anaG = new T.BufferGeometry(); anaG.setAttribute("position", new T.BufferAttribute(anaP, 3)); anaG.setDrawRange(0, 0);
  const ana = new T.Points(anaG, new T.PointsMaterial({ color: 0xff8a3c, size: 7, sizeAttenuation: false, depthWrite: false, transparent: true })); ana.frustumCulled = false; ana.renderOrder = 5; R0.add(ana); const sunP = new T.Vector3(0, DS, 0); S.target({ k: "sun", n: "Нар", pos: sunP, r: 60 }); S.target({ k: "dial", n: "Нарны цаг", pos: [0, 1, 0], r: 1.2 });
  let nRec = 0, run = null, acc = 0, sh = {}, rd = { ok: false, t: 0, th: 0, len: 0, face: 1 }, tPlot = -1;
  const city = () => CITY[X.p.place] || CITY.ub, type = () => (X.p.type === "v" || X.p.type === "e" ? X.p.type : "h"), alpha = () => clamp(+X.p.alpha || 47.9, 5, 85) * DR, rot = () => (+X.p.rot || 0) * DR, zone = () => city()[3], lonCorr = () => 4 * (city()[2] - 15 * zone());
  const clipLen = (ty, th) => { if (ty === "e") return 0.43; if (ty === "v") return Math.min(0.55 / Math.max(1e-3, Math.abs(Math.sin(th))), 1.08 / Math.max(1e-3, Math.cos(th))); const sz = -Math.cos(th), b = 0.2 * sz; return -b + Math.sqrt(Math.max(0, b * b - 0.04 + 0.53 * 0.53)); };
  function frame(ty) {   // цагийн хавтгай: Fp (стилийн суурь), nV (нормаль), e2 (үд дундын сүүдрийн чиглэл), Sv (стиль)
    const a = alpha(); if (ty === "h") { Fp.set(0, YT + 0.004, 0.2); nV.set(0, 1, 0); e2.set(0, 0, -1); Sv.set(0, Math.sin(a), -Math.cos(a)); }
    else if (ty === "v") { Fp.set(0, 1.76, 0.026); nV.set(0, 0, 1); e2.set(0, -1, 0); Sv.set(0, -Math.sin(a), Math.cos(a)); }
    else { Fp.set(0, 1.34, 0); nV.set(0, Math.sin(a), -Math.cos(a)); e2.set(0, -Math.cos(a), -Math.sin(a)); Sv.copy(nV); }
  }
  function build() {
    const ty = type(), ph = city()[1] * DR, a = alpha(); dH.visible = ty === "h"; dV.visible = ty === "v"; dE.visible = ty === "e"; ped.visible = ty !== "v"; dg.rotation.y = -rot(); dg.updateMatrixWorld(true);
    frame(ty); eG.quaternion.setFromUnitVectors(YA, nV.set(0, Math.sin(a), -Math.cos(a))); frame(ty);
    for (let i = 0; i < NL; i++) { const hr = 4 + i, H = (hr - 12) * 15 * DR, th = ty === "h" ? Math.atan2(Math.sin(ph) * Math.sin(H), Math.cos(H)) : ty === "v" ? Math.atan2(Math.cos(ph) * Math.sin(H), Math.cos(H)) : H, big = hr % 3 === 0;
      dv.copy(e1).multiplyScalar(Math.sin(th)).addScaledVector(e2, Math.cos(th)); const len = clipLen(ty, th), on = ty === "e" || (ty === "h" ? true : Math.abs(H) <= PI / 2 + 0.01);
      if (ty === "e") { const A = lines.e[i * 2], Bm = lines.e[i * 2 + 1]; setBar(A, vo.copy(Fp).addScaledVector(nV, 0.012).addScaledVector(dv, 0.08), dv, len - 0.08, big ? 0.012 : 0.006, 0.004, nV); setBar(Bm, vo.copy(Fp).addScaledVector(nV, -0.012).addScaledVector(dv, 0.08), dv, len - 0.08, big ? 0.012 : 0.006, 0.004, nV); }
      else { const m = lines[ty][i]; m.visible = on; setBar(m, vo.copy(Fp).addScaledVector(dv, 0.03), dv, Math.max(0.01, len - 0.03), big ? 0.012 : 0.006, 0.004, nV); }
      const mk = hrMk.find((q) => q.hr === hr); if (mk) { mk.p.copy(Fp).addScaledVector(dv, len + 0.05).addScaledVector(nV, 0.03).applyAxisAngle(YA, dg.rotation.y); mk.m.show(on); } }
    if (ty === "h") { gnoH.geometry.dispose(); gnoH.geometry = triPrism(T, [0, Fp.y, Fp.z], [0, Fp.y + GL * Math.sin(a), Fp.z - GL * Math.cos(a)], [0, Fp.y, Fp.z - GL * Math.cos(a)], 0.016); }
    if (ty === "v") { gnoV.geometry.dispose(); gnoV.geometry = triPrism(T, [0, Fp.y, Fp.z], [0, Fp.y - GL * Math.sin(a), Fp.z + GL * Math.cos(a)], [0, Fp.y - GL * Math.sin(a), Fp.z], 0.016); }
    S.V.wake();
  }
  // Нарны чиглэл Lw (дэлхийн координат) → цагийн заалт rd.t (ц), сүүдрийн өнцөг, урт
  function reading(out) {
    const ty = type(), ph = city()[1] * DR; frame(ty); Ll.copy(Lw).applyQuaternion(qd.setFromAxisAngle(YA, rot())); const k = Ll.dot(nV); out.ok = false; if (Lw.y < 0.015) return out;
    if (ty === "e") { if (Math.abs(k) < 0.012) return out; dv.copy(Ll).addScaledVector(nV, -k).multiplyScalar(-1); out.face = k > 0 ? 1 : -1; out.len = 0.43; }
    else { if (k < 0.03) return out; dv.copy(Sv).addScaledVector(Ll, -Sv.dot(nV) / k); out.face = 1; out.len = dv.length() * GL; }
    const th = Math.atan2(dv.dot(e1), dv.dot(e2)), Hh = ty === "h" ? Math.atan2(Math.sin(th), Math.sin(ph) * Math.cos(th)) : ty === "v" ? Math.atan2(Math.sin(th), Math.cos(ph) * Math.cos(th)) : th;
    out.th = th; out.t = 12 + Hh * R2D / 15; out.ok = true; out.len = Math.min(out.len, clipLen(ty, th)); return out;
  }
  function sun() {
    const c = city(), jd = S.clock.jd; sunHor(jd, c[1] * DR, c[2] * DR, sh); Lw.set(sh.x, sh.y, sh.z); st.setSun(sh.x, sh.y, sh.z); sf.set(c[1] * DR, gmstR(jd) + c[2] * DR); sunP.set(sh.x * DS, sh.y * DS, sh.z * DS); reading(rd);
    const ty = type(); shadow.visible = rd.ok; shadow2.visible = rd.ok && ty !== "e";
    if (rd.ok) { frame(ty); dv.copy(e1).multiplyScalar(Math.sin(rd.th)).addScaledVector(e2, Math.cos(rd.th)); setBar(shadow, vo.copy(Fp).addScaledVector(nV, ty === "e" ? rd.face * 0.016 : 0.003), dv, rd.len, 0.02, 0.002, nV);
      if (ty !== "e") { vx.copy(dv).multiplyScalar(rd.len).add(Fp); d2.copy(dv).multiplyScalar(rd.len).add(Fp); vo.copy(Fp).addScaledVector(Sv, GL).addScaledVector(nV, -Sv.dot(nV) * GL); d2.sub(vo); const l2 = d2.length(); if (l2 > 1e-4) setBar(shadow2, vo.addScaledVector(nV, 0.003), d2.divideScalar(l2), l2, 0.02, 0.002, nV); else shadow2.visible = false; } }
  }
  function dayPath() { const c = city(), o = {}, p = path.geometry.attributes.position, j0 = Math.floor(S.clock.jd + zone() / 24 - 0.5) + 0.5 - zone() / 24; for (let i = 0; i <= pathN; i++) { sunHor(j0 + i / pathN, c[1] * DR, c[2] * DR, o); p.setXYZ(i, o.x * DS, o.y * DS, o.z * DS); } p.needsUpdate = true; }
  const clockH = () => { const d = SP.jdDate(S.clock.jd + zone() / 24); return d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600; };
  const diffMin = () => { let d = (rd.t - clockH()) * 60; if (d > 720) d -= 1440; if (d < -720) d += 1440; return d; };
  const doyJd = (doy, hLoc) => SP.jdOf(2026, 1, 1, hLoc - zone()) + doy - 1;
  function home(sec = 0) { const ty = type(); S.view(ty === "v" ? { pos: [1.7, 1.75, 3.3], target: [0, 1.2, 0] } : ty === "e" ? { pos: [1.3, 2.45, (sh.dec || 0) >= 0 ? -2.1 : 2.2], target: [0, 1.28, 0] } : { pos: [1.35, 2.3, 2.2], target: [0, 0.95, -0.05] }, sec); }
  function card() { const c = city(); S.card("<h5>" + (type() === "h" ? "Хэвтээ нарны цаг" : type() === "v" ? "Босоо нарны цаг (өмнө зүг харсан)" : "Экваторын нарны цаг") + "</h5><table>" + row2("Сүүдрийн заалт", rd.ok ? hm(rd.t) : "сүүдэр алга") + row2("Цагийн цаг (UTC+" + zone() + ")", hm(clockH())) + row2("Зөрүү", rd.ok ? sgn(diffMin(), 0) + " мин" : "—") + row2("Уртрагийн засвар", sgn(lonCorr(), 1) + " мин") + "</table><small>Гномон " + f1(alpha() * R2D) + "° · өргөрөг " + f1(c[1]) + "° · эргүүлэлт " + sgn(rot() * R2D, 1) + "°</small>"); }
  S.clock.text = () => dateLoc(S.clock.jd, zone()) + " " + timeLoc(S.clock.jd, zone()) + "<small>" + city()[0] + ", UTC+" + zone() + "</small>";
  let cT = 0;
  return {
    goal: "Нарны цагийг <b>өөрөө угсарч чиглүүлнэ</b>: гномоны өнцгийг өргөрөгтэй тэнцүүлж, хойд зүг рүү яг тааруулна. Дараа нь сүүдрийн заалтыг бугуйн цагтай жишиж, зөрүү нь хоёр хэсгээс — <b>уртрагийн засвар</b> ба жилийн турш хэлбэлзэх <b>цагийн тэгшитгэл</b>-ээс бүрддэгийг хэмжиж, тэнгэрт <b>аналемма</b>-г зурна.",
    kit: ["Хэвтээ, босоо (өмнө зүг харсан), экваторын нарны цаг — гномоны өнцөг, чиглэлийг тохируулна", "Сонгосон хотын өргөрөг, уртраг дахь жинхэнэ Нарны зам (эфемерид)", "Бүсийн цаг (UTC+8 / UTC+7), огнооны гулсуур", "Тэнгэр дэх өдрийн зам ба аналеммын тэмдэглэгч"],
    theory: "Гномоны ирмэг (стиль) <b>тэнгэрийн туйл руу</b> — хаяанаас өргөрөг φ-тэй тэнцүү өнцгөөр, яг хойд зүг рүү чиглэсэн байвал сүүдрийн чиглэл зөвхөн Нарны цагийн өнцөг H-ээс (15°/цаг) хамаарч, улирлаас үл хамаарна.<br>Цагийн шугамын өнцөг: хэвтээ цагт <b>tan θ = sin φ · tan H</b>, өмнө зүг харсан босоо цагт <b>tan θ = cos φ · tan H</b>, экваторын цагт <b>θ = H</b> (жигд 15°).<br>Нарны цаг «жинхэнэ нарны цаг»-ийг заана. Бугуйн цаг бүсийн дундаж цагийг заадаг тул: <b>нарны цаг − цагийн цаг = E + 4 мин × (λ − λ<sub>бүс</sub>)</b>. Улаанбаатар (106.9°) UTC+8 бүсийн гол меридиан 120°-аас 13.1° баруун тул засвар −52 мин: Нар жинхэнэ үд дундад бараг 13 цагт хүрнэ.<br><b>Цагийн тэгшитгэл E</b> нь Дэлхийн тойрог зам зууван, тэнхлэг хазгай байдгаас үүснэ: 2-р сарын 11-нд −14.2 мин, 11-р сарын 3-нд +16.4 мин. Өдөр бүр нэг цагт Нарны байрлалыг тэмдэглэвэл найм хэлбэрийн <b>аналемма</b> гарна.",
    safety: "Гномоны өнцөг эсвэл чиглэл буруу бол цагийн шугамууд (тухайн хотын өргөрөгт зориулан сийлсэн) сүүдэртэй тохирохгүй, алдаа нь өдөр, улирлаар өөрчлөгдөнө. Экваторын цагт тэгшитгэлийн өдрүүдэд Нар дискний хавтгайд орж сүүдэр алга болно; зун дээд, өвөл доод нүүрийг уншина. Сүүдрийг хурц ирмэгтэй зурсан (жинхэнэ сүүдрийн хагас сүүдэр 0.5°). Шөнийн цагийг хурдасгаж алгасна. Агаарын хугарлыг тооцоогүй.",
    steps: ["Сүүдэр цагийн шугамуудын дээгүүр хэрхэн шилжихийг ажигла; «Хэмжиж бүртгэх» дарж сүүдрийн заалт ба цагийн цагийн зөрүүг бүртгэ.", "Гномоны өнцгийг 30° эсвэл 60° болгож, эсвэл цагийг 10° эргүүлж заалт хэрхэн алдагдахыг үз; «Гномоныг тааруулах» товчоор зас.", "Байршлыг Өлгий (UTC+7) болгож уртрагийн засвар хэрхэн өөрчлөгдөхийг жиш.", "«Жилийн хэмжилт» дарж 10 хоног тутмын 12:00 цагийн зөрүүг хэмжүүл: графикт цагийн тэгшитгэл, тэнгэрт аналемма зурагдана.", "Цагийн төрлийг босоо, экваторын болгож шугамын байрлал яагаад өөр байгааг томьёогоор тайлбарла."],
    params: [
      { k: "place", n: "Байршил", opts: CITYOPT, v: "ub" },
      { k: "type", n: "Нарны цагийн төрөл", opts: [["h", "Хэвтээ"], ["v", "Босоо (өмнө зүг харсан)"], ["e", "Экваторын"]], v: "h" },
      { k: "alpha", n: "Гномоны өнцөг", u: "°", min: 20, max: 70, step: 0.1, v: 47.9 },
      { k: "rot", n: "Чиглэлийн алдаа (хойд зүгээс зүүн тийш)", u: "°", min: -30, max: 30, step: 0.5, v: 0 },
      { k: "doy", n: "Жилийн өдөр", u: "", min: 1, max: 365, step: 1, v: 172 },
      { k: "rate", n: "Цагийн хурд", opts: [[1 / 96, "15 мин/с"], [1 / 288, "5 мин/с"], [1 / 24, "1 цаг/с"], [0, "Зогсоох"]], v: 1 / 96 },
    ],
    actions: [{ k: "rec", n: "Хэмжиж бүртгэх", pri: true, icon: "plus" }, { k: "yr", n: "Жилийн хэмжилт (аналемма)", icon: "timer" }, { k: "fix", n: "Гномоныг тааруулах", icon: "check" }, { k: "home", n: "Цаг руу харах", icon: "eye" }],
    chart: { x: "Жилийн өдөр", y: "Зөрүү, мин", type: "scatter", series: [{ n: "Нарны цаг − цагийн цаг", c: "#e11d48" }, { n: "Цагийн тэгшитгэл E (уртрагийн засвар хассан)", c: "#2563eb" }], lines: [{ y: 0, n: "0", c: "#94a3b8" }] },
    cols: ["Огноо", "Цагийн цаг", "Сүүдрийн заалт", "Зөрүү, мин", "Уртрагийн засвар, мин", "E, мин", "Гномон / чиглэл"],
    reset() { nRec = 0; run = null; anaG.setDrawRange(0, 0); S.clock.jd = doyJd(+X.p.doy || 172, 9.5); S.clock.rate = +X.p.rate; build(); sun(); dayPath(); home(0); card(); },
    onParam(k) { if (k === "rate") S.clock.rate = +X.p.rate; else if (k === "doy") { S.clock.jd = doyJd(+X.p.doy || 1, clockH()); dayPath(); } else { build(); if (k === "place") dayPath(); if (k === "type") home(0.7); if (k === "alpha" || k === "rot") X.step(1); if (k === "place") X.step(2); if (k === "type") X.step(4); } sun(); card(); },
    onAction(k) {
      if (k === "home") { home(0.8); return; }
      if (k === "fix") { X.setParam("alpha", +city()[1].toFixed(1)); X.setParam("rot", 0); build(); sun(); card(); X.step(1); return; }
      if (k === "yr") { if (run) return; run = { i: 0, jd: S.clock.jd, n: 0, lo: [9, 0], hi: [-9, 0] }; acc = 1; X.plotClear(); anaG.setDrawRange(0, 0); return; }
      if (!rd.ok) { X.note("Сүүдэр алга (шөнө, эсвэл Нар цагийн хавтгайн ард байна)."); return; }
      const d = diffMin() + 0.4 * nz(S.clock.jd, 5), lc = lonCorr(); X.row([dateLoc(S.clock.jd, zone()), hm(clockH()), hm(rd.t), +d.toFixed(1), +lc.toFixed(1), +(d - lc).toFixed(1), f1(alpha() * R2D) + "° / " + sgn(rot() * R2D, 1) + "°"]); nRec++; X.step(0);
    },
    tick(dt) {
      if (run) { acc += dt; while (run && acc > 0.12) { acc -= 0.12; const day = 1 + run.i * 10; S.clock.jd = doyJd(day, 12); sun();
          if (rd.ok) { const d = diffMin(), lc = lonCorr(), E = d - lc; X.plot(0, day, +d.toFixed(1)); X.plot(1, day, +E.toFixed(1)); anaP.set([sunP.x, sunP.y, sunP.z], run.n * 3); run.n++; anaG.attributes.position.needsUpdate = true; anaG.setDrawRange(0, run.n); if (E < run.lo[0]) run.lo = [E, day]; if (E > run.hi[0]) run.hi = [E, day];
            if (run.i % 3 === 0) X.row([dateLoc(S.clock.jd, zone()), "12:00", hm(rd.t), +d.toFixed(1), +lc.toFixed(1), +E.toFixed(1), f1(alpha() * R2D) + "° / " + sgn(rot() * R2D, 1) + "°"]); }
          if (++run.i > 36) { const r = run; run = null; X.step(3); const md = (dd) => dateLoc(doyJd(dd, 12), zone()).slice(5);
            X.result("Жилийн турш 12:00 цагт сүүдрийн заалт цагийн цагаас <b>" + sgn(r.lo[0] + lonCorr(), 0) + " … " + sgn(r.hi[0] + lonCorr(), 0) + " мин</b>-аар зөрлөө. Тогтмол хэсэг нь уртрагийн засвар <b>" + sgn(lonCorr(), 1) + " мин</b> (" + esc(city()[0]) + " бүсийн гол меридианаас " + f1(Math.abs(city()[2] - 15 * zone())) + "° " + (lonCorr() < 0 ? "баруун" : "зүүн") + "). Үлдсэн хэлбэлзэл нь <b>цагийн тэгшитгэл</b>: хамгийн бага " + sgn(r.lo[0]) + " мин (" + md(r.lo[1]) + " орчим), хамгийн их " + sgn(r.hi[0]) + " мин (" + md(r.hi[1]) + " орчим) — лавлах утга −14.2 (02.11), +16.4 (11.03). Тэнгэрт тэмдэглэгдсэн улбар шар цэгүүд найм хэлбэрийн аналемма үүсгэв. Гномон буруу тавигдсан бол муруй гажна."); } }
        dayPath(); card(); return; }
      if (S.clock.rate > 0 && sh.y < -0.03) S.clock.jd += dt * S.clock.rate * 7;
      sun(); const q = Math.floor(S.clock.jd + zone() / 24); if (q !== tPlot) { tPlot = q; dayPath(); } cT += dt; if (cT > 0.35) { cT = 0; card(); }
    },
    read() { const c = city(), ts = 12 + sh.H * R2D / 15; return [["Цагийн цаг", hm(clockH())], ["Сүүдрийн заалт", rd.ok ? hm(rd.t) : "—"], ["Жинхэнэ нарны цаг", hm(ts)], ["Багажийн алдаа", rd.ok ? sgn((rd.t - ts) * 60, 1) : "—", "мин"], ["Нарны өндөр", f1(Math.asin(clamp(sh.y, -1, 1)) * R2D), "°"], ["Цагийн тэгшитгэл E", sgn((ts - clockH()) * 60 - lonCorr() - (ts - clockH() > 12 ? 1440 : ts - clockH() < -12 ? -1440 : 0), 1), "мин"]]; },
    busy: () => !!run,
    snap: () => ({ n: nRec }), load(s) { if (Number.isFinite(s.n)) nRec = s.n; },
  };
} };

/* ======================= m04 — Сарны хуанли: синод сар, 12 сарын жилийн гулсалт, илүү сар, Метоны мөчлөг =======================
   Шинэ сарын агшин — Meeus-ийн Сар, Нарны цуваагаар (2026.02.17 12:01 UT-тэй ±2 мин тохирно). Синод сар 29.530589 хоног, халуун орны жил 365.24219 хоног.
   Лабын «шинэ жил»-ийн дүрэм: өвлийн туйлаас хойших 2 дахь шинэ сар — ЗӨВХӨН хялбаршуулсан одон орны загвар. Монголын албан ёсны билгийн тоолол
   (Төгсбуянт зурхай) өөрийн дундаж ба жинхэнэ хөдөлгөөний тооцоотой тул Цагаан сарын өдөр энэ загвараас 1 хоног, зарим жил бүтэн сараар зөрдөг. */
MODES.m04 = { title: "Сарны хуанли", scene: { unit: 0, clock: { jd: SP.jdOf(2026, 1, 6), rate: 10, show: true }, sky: { mw: 0.5 }, ambient: 0.035, fly: { base: 40 } }, make(S, X) {
  const T = S.T, RE = 6, DM = 30, RM = 1.64, RR = 60, DSUN = 1500, ZONE = 8, NMAX = 300, REF = newMoonNear(SP.jdOf(2026, 2, 17.5));
  const earth = S.planet("earth", { r: RE, pos: [0, 0, 0] }), moon = S.planet("moon", { r: RM, pos: [DM, 0, 0], parent: earth });
  const sun = S.star({ k: "sun", n: "Нар", r: 46, pos: [DSUN, 0, 0], temp: 5772, spots: 0.2, corona: false, gain: 1.5, nav: false });
  S.circle(DM, { color: "#8fa3c4", opacity: 0.35 }); S.circle(RR, { color: "#fbbf24", opacity: 0.7 });
  const MON = ["1-р сар", "2-р сар", "3-р сар", "4-р сар", "5-р сар", "6-р сар", "7-р сар", "8-р сар", "9-р сар", "10-р сар", "11-р сар", "12-р сар"], tk = [];
  for (let m = 0; m < 12; m++) { sunEcl(SP.jdOf(2026, m + 1, 1), _s); const c = Math.cos(_s.lon), s = -Math.sin(_s.lon); tk.push([c * RR, 0, s * RR], [c * (RR + 3.5), 0, s * (RR + 3.5)]); const p = new T.Vector3(c * (RR + 7), 0, s * (RR + 7)); S.mark(() => p, MON[m], { color: "#fcd34d" }); }
  S.line(tk, { color: "#fbbf24", opacity: 0.8, segments: true });
  const sunDot = new T.Mesh(new T.SphereGeometry(1.5, 16, 12), new T.MeshBasicMaterial({ color: 0xffd166 })); S.root.add(sunDot); const sdP = new T.Vector3(); S.mark(() => sdP, "Нарны чиглэл", { color: "#ffd166" });
  const mkPts = (size) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(NMAX * 3), 3)); g.setAttribute("color", new T.BufferAttribute(new Float32Array(NMAX * 3), 3)); g.setDrawRange(0, 0); const p = new T.Points(g, new T.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, depthWrite: false, transparent: true })); p.frustumCulled = false; S.root.add(p); return p; };
  const nmP = mkPts(S.lo ? 6 : 5), nyP = mkPts(S.lo ? 12 : 10); let nNm = 0, nNy = 0;
  const addPt = (P, i, lon, r, col) => { const a = P.geometry.attributes; a.position.setXYZ(i, Math.cos(lon) * r, 0.2, -Math.sin(lon) * r); a.color.setXYZ(i, col[0], col[1], col[2]); a.position.needsUpdate = a.color.needsUpdate = true; P.geometry.setDrawRange(0, i + 1); };
  const YC = [[0.55, 0.75, 1], [0.6, 1, 0.75], [1, 0.85, 0.5], [0.9, 0.65, 1], [0.6, 0.95, 1]], v = new T.Vector3(), nyCache = {};
  const modelNY = (y) => nyCache[y] || (nyCache[y] = newMoonAfter(newMoonAfter(sunAt(270, SP.jdOf(y - 1, 12, 21.5))) + 1));   // өвлийн туйлаас хойших 2 дахь шинэ сар (загвар)
  const yOf = (jd) => SP.jdDate(jd + ZONE / 24).getUTCFullYear();
  let nmNext = 0, k = 0, kNY = -1, monthNo = 0, years = [], marks = [], nRec = 0, runEnd = 0, done = new Set(), lastNm = 0, cT = 0, k0 = -1, jd0 = 0;
  function register(t) {
    k++; lastNm = t; sunEcl(t, _s); const y = yOf(t), ny = Math.abs(t - modelNY(y)) < 0.6;
    if (ny) { if (kNY >= 0 && years.length) years[years.length - 1].months = k - kNY; years.push({ y, jd: t, months: 0 }); if (years.length > 40) years.shift(); kNY = k; monthNo = 1; if (k0 < 0) { k0 = k; jd0 = t; } if (nNy < NMAX) addPt(nyP, nNy++, _s.lon, RR - 2.5 - 0.9 * ((years.length - 1) % 20), [1, 0.3, 0.3]); }
    else if (monthNo) monthNo++;
    if (nNm < NMAX) addPt(nmP, nNm++, _s.lon, RR - 2.5 - 0.9 * (Math.max(0, years.length - 1) % 20), YC[Math.max(0, years.length - 1) % YC.length]);
  }
  function place() {
    const jd = S.clock.jd; moonEcl(jd, _m); sunEcl(jd, _s); const cb = Math.cos(_m.lat); moon.pos.set(DM * cb * Math.cos(_m.lon), DM * Math.sin(_m.lat), -DM * cb * Math.sin(_m.lon)); v.copy(moon.pos).multiplyScalar(-1); moon.spin(Math.atan2(-v.z, v.x));
    const c = Math.cos(_s.lon), s = -Math.sin(_s.lon); sun.pos.set(c * DSUN, 0, s * DSUN); sunDot.position.set(c * RR, 0, s * RR); sdP.set(c * (RR - 6), 2, s * (RR - 6));
  }
  function card() {
    const ys = years.slice(-7), drift = k0 >= 0 ? (() => { const n = Math.floor((k - k0) / 12); return n > 0 ? -(n * TROP - n * 12 * SYN) : 0; })() : 0;
    S.card("<h5>Билгийн жилийн эхлэл (загвар)</h5><table>" + (ys.length ? ys.map((q) => row2(q.y + " · " + esc(yearName(q.y)), dateLoc(q.jd, ZONE).slice(5) + " " + timeLoc(q.jd, ZONE) + (q.months ? " · <b>" + q.months + " сар</b>" : ""))).join("") : row2("—", "шинэ жилийг хүлээж байна")) + "</table><small>Улаан цэг — жилийн эхний шинэ сар (өвлийн туйлаас хойших 2 дахь). 13 сартай жил = илүү сартай жил. 12 сараар тоолсон хуанли одоогоор нарны жилээс <b>" + f1(Math.abs(drift)) + " хоногоор</b> түрүүлэв.</small>");
  }
  S.clock.text = () => dateLoc(S.clock.jd, ZONE) + (S.clock.rate ? "<small>1 с = " + fmt.time(S.clock.rate * 86400, 2) + "</small>" : "<small>зогссон</small>");
  return {
    goal: "Сарны фазаар сар тоолоход <b>12 сар нь нарны жилээс 11 хоногоор богино</b> тул хуанли улирлаас гулсана. Шинэ сарын агшнуудыг эфемеридээс ажиглаж <b>синод сар</b>-ыг хэмжиж, гулсалтыг нөхөх <b>илүү сар</b> хэдэн жилд хэд орохыг тоолж, <b>19 жил = 235 сар</b> (Метоны мөчлөг) гэсэн эртний нээлтийг өөрөө шалгана.",
    kit: ["Дэлхий, Сар (Meeus-ийн цуваа), Нарны чиглэл — шахсан масштаб", "Жилийн цагираг: Нарны чиглэлээр Григорийн сарууд тэмдэглэгдсэн", "Шинэ сар бүрийг цагираг дээр тэмдэглэгч (жил бүр нэг эгнээ дотогш)", "Мөчлөг шалгагч: N жил ↔ бүхэл тооны сар"],
    theory: "<b>Синод сар</b> (шинэ сараас шинэ сар) дунджаар <b>29.5306 хоног</b>; бодит завсар 29.27–29.83 хоногийн хооронд хэлбэлзэнэ (Сар, Дэлхийн тойрог зам зууван).<br>12 сар = 354.37 хоног, халуун орны жил = 365.24 хоног: зөрүү <b>10.88 хоног/жил</b>. Цэвэр сарны хуанли (жишээ нь исламын) 33 жилд улирлыг бүтэн тойрно.<br><b>Билгийн (сар-нарны) хуанли</b> зөрүү хуримтлагдаж нэг сар орчим болоход <b>илүү сар</b> нэмж 13 сартай жил болгоно: дунджаар 2.7 жилд нэг.<br><b>Метоны мөчлөг:</b> 19 жил = 6939.60 хоног, 235 сар = 6939.69 хоног — зөрүү ердөө 2 цаг. 235 = 19 × 12 + 7, өөрөөр хэлбэл 19 жилд 7 илүү сар.<br>Монголчуудын Цагаан сар нь билгийн тооллын хаврын тэргүүн сарын шинийн нэгэн; өмнөх өдөр нь Сар үл үзэгдэх «битүүн». Албан ёсны өдрийг <b>Төгсбуянт зурхайн</b> уламжлалт тооцоогоор тогтоодог.",
    safety: "Лабын «жилийн эхлэл»-ийн дүрэм (өвлийн туйлаас хойших 2 дахь шинэ сар) бол <b>хялбаршуулсан одон орны загвар</b>. Монголын албан ёсны билгийн тоолол өөрийн тооцооны дүрэмтэй тул Цагаан сарын өдөр энэ загвараас ихэвчлэн 0–1 хоног, зарим жил (жишээ нь 2025 онд) бүтэн сараар зөрдөг — хуанлийн өдрийг энэ лабаас бүү тогтоо. Шинэ сарын агшинг Улаанбаатарын цагаар (UTC+8) харуулсан. Дэлхий–Сарны зай, хэмжээг шахсан; Дэлхийн өөрийн эргэлтийг зогсоосон. Жарны жилийн нэрийг оны дугаараар гаргасан.",
    steps: ["Сарны фаз, цагираг дээрх шинэ сарын тэмдгүүд хэрхэн нэмэгдэхийг ажигла; «Шинэ сарыг тэмдэглэх» товчоор хэд хэдэн шинэ сарыг тэмдэглэж синод сарыг хэмж.", "Жил бүрийн тэмдгийн эгнээ өмнөх жилээс 11° орчим ухарч байгааг (12 сар < жил) ол.", "Картаас 12 ба 13 сартай жилүүдийг тоол: илүү сар хэдэн жил тутам орж байна вэ?", "«Мөчлөгийн урт N»-ийг 3, 8, 11, 19 болгож «Мөчлөгийг шалгах» дар: аль N-д шинэ сар нарны яг тэр өдөртөө буцаж ирэх вэ?", "«19 жил гүйлгэх» дарж 20 дахь эгнээ эхнийхтэй давхцахыг нүдээр батал."],
    params: [
      { k: "rate", n: "Цагийн хурд", opts: [[10, "10 хоног/с"], [2, "2 хоног/с"], [30, "30 хоног/с"], [120, "120 хоног/с"], [0, "Зогсоох"]], v: 10 },
      { k: "N", n: "Мөчлөгийн урт N", u: "жил", min: 1, max: 30, step: 1, v: 8 },
      { k: "marks", n: "Шинэ сарын тэмдэг", bool: true, v: true },
    ],
    actions: [{ k: "met", n: "Мөчлөгийг шалгах", pri: true, icon: "plus" }, { k: "nm", n: "Шинэ сарыг тэмдэглэх", icon: "timer" }, { k: "run", n: "19 жил гүйлгэх", icon: "play" }, { k: "home", n: "Бүхэлд нь харах", icon: "eye" }],
    chart: { x: "Мөчлөгийн урт N, жил", y: "Шинэ сар ба N жилийн зөрүү, хоног", type: "scatter", series: [{ n: "Зөрүү", c: "#e11d48" }], lines: [{ y: 0, n: "яг таарна", c: "#16a34a" }] },
    cols: ["N, жил", "Сарын тоо", "N жил, хоног", "Сарууд, хоног", "Зөрүү, хоног", "Илүү сар", "Дүгнэлт"],
    reset() { k = 0; kNY = -1; monthNo = 0; years = []; marks = []; nRec = 0; runEnd = 0; done.clear(); nNm = nNy = 0; k0 = -1; nmP.geometry.setDrawRange(0, 0); nyP.geometry.setDrawRange(0, 0); S.clock.jd = SP.jdOf(2026, 1, 6); S.clock.rate = +X.p.rate; nmNext = newMoonAfter(S.clock.jd); lastNm = newMoonBefore(S.clock.jd); earth.spin(2.6); place(); nmP.visible = nyP.visible = !!X.p.marks; S.frame({ center: [0, 0, 0], w: 150, h: 118, dir: [0.1, 0.95, 0.62] }); card(); },
    onParam(kk) { if (kk === "rate") { S.clock.rate = +X.p.rate; runEnd = 0; } else if (kk === "marks") nmP.visible = nyP.visible = !!X.p.marks; },
    onAction(a) {
      if (a === "home") { S.goHome(); return; }
      if (a === "run") { runEnd = S.clock.jd + 19 * TROP; S.clock.rate = 730; X.step(4); return; }
      if (a === "nm") { if (marks.length && Math.abs(marks[marks.length - 1][1] - lastNm) < 1) { X.note("Энэ шинэ сар тэмдэглэгдсэн — дараагийн шинэ сарыг хүлээ."); return; } marks.push([k, lastNm]); const n = marks.length;
        X.note(n < 2 ? "Шинэ сар: " + dateLoc(lastNm, ZONE) + " " + timeLoc(lastNm, ZONE) + ". Дараагийнхыг хүлээгээд дахин дар." : "Сүүлийн завсар " + f2((lastNm - marks[n - 2][1]) / Math.max(1, k - marks[n - 2][0])) + " хоног; дундаж синод сар " + ((lastNm - marks[0][1]) / Math.max(1, k - marks[0][0])).toFixed(3) + " хоног (" + (k - marks[0][0]) + " сараар)."); X.step(0); return; }
      const N = clamp(Math.round(+X.p.N || 8), 1, 30); if (done.has(N)) { X.note("N = " + N + " шалгагдсан — N-ийг өөрчил."); return; } done.add(N);
      const target = REF + N * TROP, tb = newMoonNear(target), mo = Math.round((tb - REF) / SYN), mis = tb - target;
      X.row([N, mo, +(N * TROP).toFixed(2), +(tb - REF).toFixed(2), +mis.toFixed(2), mo - 12 * N, Math.abs(mis) < 0.5 ? "таарч байна" : Math.abs(mis) < 2.5 ? "ойролцоо" : "таарахгүй"]); X.plot(0, N, +mis.toFixed(2)); nRec++; X.step(3);
      if (nRec >= 4) { const best = X.rows.slice().sort((p, q) => Math.abs(p[4]) / Math.sqrt(p[0]) - Math.abs(q[4]) / Math.sqrt(q[0]))[0]; X.result("Шалгасан мөчлөгүүдээс <b>N = " + best[0] + " жил = " + best[1] + " сар</b> хамгийн сайн таарлаа (зөрүү " + sgn(best[4], 2) + " хоног, " + best[5] + " илүү сар). Метоны мөчлөг: <b>19 жил = 235 сар</b>, зөрүү ≈ 0.09 хоног (2 цаг) — 19 жилийн дараа Сарны фаз жилийн яг тэр өдөртөө давтагдана. 235 = 19×12 + 7 тул 19 жилд 7 илүү сар оруулахад билгийн хуанли улиралтайгаа хөл нийлнэ. 8 жил = 99 сар (1.5 хоногийн зөрүү) нь эртний Грекийн «октаэтерис»."); }
    },
    tick(dt) {
      const jd = S.clock.jd; let guard = 0; while (jd >= nmNext && guard++ < 40) { register(nmNext); nmNext = newMoonAfter(nmNext + 1); }
      if (runEnd && jd >= runEnd) { runEnd = 0; S.clock.rate = +X.p.rate; const c13 = years.filter((q) => q.months === 13).length, c12 = years.filter((q) => q.months === 12).length; X.note("19 жил: 12 сартай " + c12 + ", 13 сартай (илүү сартай) " + c13 + " жил."); }
      place(); if (years.length >= 3) X.step(2); if (nNm > 14) X.step(1); cT += dt; if (cT > 0.5) { cT = 0; card(); }
    },
    read() { const jd = S.clock.jd, el = elong(jd), age = jd - lastNm; return [["Огноо (УБ)", dateLoc(jd, ZONE)], ["Сарны нас", f1(age), "хоног"], ["Гэрэлтсэн хэсэг", Math.round((1 - Math.cos(el)) / 2 * 100), "%"], ["Билгийн сар (загвар)", monthNo ? monthNo + "-р сар" : "—"], ["Дараагийн шинэ сар", f1(nmNext - jd), "хоногийн дараа"], ["Жил", yearName(yOf(jd))]]; },
    busy: () => runEnd > 0,
    snap: () => ({ n: nRec }), load(s) { if (Number.isFinite(s.n)) nRec = s.n; },
  };
} };

/* ======================= m05 — Ажиглалтын түүх: Тихо Брагегийн ажиглалтаас Кеплерийн гурвалжлал (Ангарагийн тойрог зам) =======================
   Кеплер «Astronomia nova» (1609): Ангараг 687 хоногийн дараа тойрог замынхаа яг тэр цэгт буцаж ирнэ, харин Дэлхий өөр газар байна — хоёр харааны шугамын огтлолцол Ангарагийн байрлал.
   Байрлал — kit-ийн JPL элемент (1800–2050 онд нарийн; 1585 он руу шугаман экстраполяци — аргыг үзүүлэхэд хангалттай). Тихогийн нарийвчлал ≈ 1–2′; түүнээс өмнөх ≈ 10′ (ойролцоо).
   Орчин үеийн элемент: a = 1.5237 а.н., e = 0.0934, перигелийн уртраг ≈ 336° (NASA Mars Fact Sheet). */
MODES.m05 = { title: "Одон орны ажиглалтын түүх", scene: { unit: 1e9, clock: { jd: SP.jdOf(1585, 1, 31), rate: 20, show: true }, sky: { mw: 0.55 } }, make(S, X) {
  const T = S.T, sys = S.system({ scale: "true", bodies: ["earth", "mars"], moons: false, sizeX: 1200, sunMaxX: 14 }), AU = sys.AU, E = sys.b.earth, M = sys.b.mars;
  const NPAIR = 14, COL = ["#f87171", "#fbbf24", "#34d399", "#60a5fa", "#c084fc", "#f472b6", "#22d3ee"], pairs = [];
  for (let i = 0; i < NPAIR; i++) { const c = COL[i % COL.length], z9 = () => new Array(9).fill([0, 0, 0]), l1 = S.line(z9(), { color: c, opacity: 0.85 }), l2 = S.line(z9(), { color: c, opacity: 0.85 }); l1.frustumCulled = l2.frustumCulled = false; l1.visible = l2.visible = false;
    const mm = new T.MeshBasicMaterial({ color: new T.Color(c) }), dot = new T.Mesh(new T.SphereGeometry(3.6, 14, 10), mm), e1 = new T.Mesh(new T.SphereGeometry(2.2, 10, 8), mm), e2 = new T.Mesh(new T.SphereGeometry(2.2, 10, 8), mm); for (const d of [dot, e1, e2]) { d.visible = false; S.root.add(d); } pairs.push({ l1, l2, dot, e1, e2 }); }
  const setRay = (ln, o, L) => { const p = ln.geometry.attributes.position; for (let i = 0; i < 9; i++) { const t = L * i / 8; p.setXYZ(i, o.x + Math.cos(o.lam) * t, 0, -(o.y + Math.sin(o.lam) * t)); } p.needsUpdate = true; ln.visible = true; };
  const mkP = new T.Vector3(), mk = S.mark(() => mkP, "", { color: "#fde68a" }); mk.show(false);
  let pts = [], pend = null, n = 0, fit = null, lastEnd = -1e9;
  const acc = () => +X.p.acc || 2, per = () => clamp(+X.p.per || 687, 600, 760);
  const obsNow = (i) => { const xe = E.pos.x, ye = -E.pos.z; return { x: xe, y: ye, lam: Math.atan2(-M.pos.z - ye, M.pos.x - xe) + (acc() / 60) * DR * nz(S.clock.jd, i + 1), jd: S.clock.jd }; };
  const helioLon = (b) => norm(Math.atan2(-b.pos.z, b.pos.x)) * R2D;
  function replot() {
    X.plotSet(0, pts.map((p) => [+(p[1] * R2D).toFixed(1), +p[0].toFixed(4)])); fit = pts.length >= 4 ? fitEllipse(pts) : null;
    if (fit && fit.e < 0.9 && fit.a > 0) { const c = []; for (let d = 0; d <= 360; d += 5) c.push([d, +(fit.a * (1 - fit.e * fit.e) / (1 + fit.e * Math.cos(d * DR - fit.w))).toFixed(4)]); X.plotSet(1, c); } else X.plotSet(1, []);
    if (pts.length) X.chartCfg({ lines: [{ y: +(pts.reduce((a, p) => a + p[0], 0) / pts.length).toFixed(3), n: "Нар төвтэй тойрог", c: "#94a3b8" }] });
  }
  function card() { S.card("<h5>Ангарагийн тойрог зам</h5><table>" + row2("Гурвалжилсан цэг", pts.length) + row2("Нарнаас зай r", pts.length ? f2(Math.min(...pts.map((p) => p[0]))) + " – " + f2(Math.max(...pts.map((p) => p[0]))) + " а.н." : "—") + row2("Эллипс: a", fit ? fit.a.toFixed(3) + " а.н." : "≥ 4 цэг хэрэгтэй") + row2("хазгай төв e", fit ? fit.e.toFixed(3) : "—") + row2("перигелийн уртраг", fit ? Math.round(fit.w * R2D) + "°" : "—") + "</table><small>Өнгөт хос шугам — " + per() + " хоногийн зайтай хоёр ажиглалтын харааны шугам; огтлолцол нь Ангарагийн байрлал.</small>"); }
  function finish() {
    const o1 = pend.o1, o2 = obsNow(n + 50), P = cross2(o1.x, o1.y, o1.lam, o2.x, o2.y, o2.lam), pr = pairs[n % NPAIR]; setRay(pr.l2, o2, 2.7 * AU); pr.e2.position.set(o2.x, 0, -o2.y); pr.e2.visible = true; pend = null; lastEnd = S.clock.jd; S.clock.rate = +X.p.rate;
    let ang = Math.abs(wrap(o1.lam - o2.lam)) * R2D; if (ang > 90) ang = 180 - ang;
    if (!P || Math.hypot(P[0], P[1]) > 3 * AU) { X.note("Хоёр харааны шугам бараг параллель байна — огтлолцол олдсонгүй. Хэдэн арван хоног хүлээгээд давт."); pr.l1.visible = pr.l2.visible = pr.e1.visible = pr.e2.visible = false; return; }
    const r = Math.hypot(P[0], P[1]) / AU, th = norm(Math.atan2(P[1], P[0])), rt = Math.hypot(M.pos.x, M.pos.z) / AU; pr.dot.position.set(P[0], 0, -P[1]); pr.dot.visible = true; mkP.set(P[0], 6, -P[1]); mk.set("r = " + r.toFixed(3) + " а.н."); mk.show(true);
    n++; pts.push([r, th]); X.row([n, fmt.date(o1.jd), fmt.date(o2.jd), +(norm(o1.lam) * R2D).toFixed(2), +(norm(o2.lam) * R2D).toFixed(2), +ang.toFixed(1), +r.toFixed(3), +(th * R2D).toFixed(1), sgn((r / rt - 1) * 100, 1) + " %"]); replot(); card(); X.step(1); if (n >= 3) X.step(2);
    if (n >= 5 && fit) { X.step(3); X.result("<b>" + n + " цэгээс:</b> Ангарагийн Нарнаас алслах зай " + f2(Math.min(...pts.map((p) => p[0]))) + "–" + f2(Math.max(...pts.map((p) => p[0]))) + " а.н.-ийн хооронд өөрчлөгдөж байна — Нар төвтэй тойрог биш. Эллипсийн тохируулга: <b>a = " + fit.a.toFixed(3) + " а.н., e = " + fit.e.toFixed(3) + "</b>, перигелийн уртраг " + Math.round(fit.w * R2D) + "° (орчин үеийн утга 1.524 а.н., 0.093, ≈ 336°). Кеплер Тихо Брагегийн 2′-ийн нарийвчлалтай ажиглалтыг тойргоор тайлбарлахад 8′-ийн зөрүү гарсныг үл тоож чадаагүйгээс эллипсийг нээсэн. Нарийвчлалыг 10′ болгож давтаад цэгүүд хэр тарахыг үз: бүдүүн хэмжилтээр эллипсийг тойргоос ялгах аргагүй."); }
  }
  S.clock.text = () => fmt.date(S.clock.jd) + (pend ? "<small>" + per() + " хоног урагшилж байна…</small>" : S.clock.rate ? "<small>1 с = " + fmt.time(S.clock.rate * 86400, 2) + "</small>" : "<small>зогссон</small>");
  return {
    goal: "Дурангаас өмнөх үеийн хамгийн нарийн ажиглагч <b>Тихо Браге</b>-гийн хэмжилтээс <b>Кеплер</b> Ангарагийн тойрог замыг хэрхэн «гурвалжилж» босгосныг өөрөө давтана: 687 хоногийн зайтай хоёр ажиглалтын харааны шугамыг огтлолцуулж Ангарагийн байрлалыг цэг цэгээр олж, тойрог зам <b>тойрог биш, эллипс</b> болохыг батална.",
    kit: ["Нар, Дэлхий, Ангарагийн бодит байрлал (JPL-ийн элемент), 1585 оноос", "Өнцөг хэмжигч (Тихогийн квадрант: 2′; өмнөх үе: 10′; орчин үе: 1″)", "Харааны шугам зурагч, огтлолцол тооцоологч", "Эллипс тохируулагч (хамгийн бага квадратын арга)"],
    theory: "Ангарагийн одны үе <b>T = 686.98 хоног</b>: энэ хугацааны дараа Ангараг тойрог замынхаа яг тэр цэгт ирнэ, харин Дэлхий 1.88 тойрог хийгээд өөр байрлалд очно.<br>Хоёр өдөр Дэлхийн байрлал (Нарны уртрагаас мэдэгдэнэ) ба Ангарагийн <b>геоцентр уртраг λ₁, λ₂</b>-ыг хэмжвэл хоёр харааны шугамын огтлолцол Ангарагийн байрлалыг өгнө — газрын хэмжилтийн гурвалжлалтай адил.<br>Эхлэх өдрийг сольж давтвал тойрог замын өөр өөр цэгүүд гарна. Нарнаас алслах зай <b>r(θ) = a(1 − e²) / (1 + e·cos(θ − ϖ))</b> хуулиар өөрчлөгдвөл зам нь фокустаа Нартай эллипс (Кеплерийн 1-р хууль).<br>Шугамуудын огтлолцох өнцөг бага бол өнцгийн жижиг алдаа зайд том алдаа болно: Тихогийн 2′ (нүдний хязгаар) нарийвчлал л эллипсийн 9 %-ийн хазгайг илрүүлэх боломж олгосон.",
    safety: "Ангарагийн тойрог замын 1.85°-ын хазайлтыг тооцолгүй эклиптикийн хавтгайд тусгасан. Дэлхийн байрлалыг яг мэдэгдэж байгаа гэж үзэв (Кеплер эхлээд Дэлхийн тойрог замыг ийм аргаар тодорхойлсон). Гаригуудыг 1200 дахин томруулсан. 1585 оны байрлал нь орчин үеийн элементийн экстраполяци тул түүхэн ажиглалттай минутын нарийвчлалаар таарахгүй. Хугацааг хурдасгаж 687 хоногийг 3 секундэд өнгөрөөнө.",
    steps: ["Дээрээс харж Дэлхий, Ангараг хоёрыг ол; Ангарагийн тойрог замын шугам нуугдсан байгааг анзаар.", "«Хос ажиглалт хийх» дар: эхний харааны шугам зурагдаж, 687 хоногийн дараа хоёр дахь нь зурагдан огтлолцлын цэг гарна.", "Хэдэн арван хоног хүлээгээд дахин дар — тойрог замын өөр цэг. 5–8 цэг цуглуул.", "Графикт r нь уртрагаас хэрхэн хамаарахыг хар: тойрог бол хэвтээ шулуун байх ёстой. Эллипсийн a, e-г орчин үеийнхтэй жиш.", "Нарийвчлалыг 10′ болгож, эсвэл буцах хугацааг 687-оос өөр болгож давтаад цэгүүд хэрхэн тарахыг үз; эцэст нь жинхэнэ тойрог замыг ил гарга."],
    params: [
      { k: "rate", n: "Цагийн хурд", opts: [[20, "20 хоног/с"], [5, "5 хоног/с"], [60, "60 хоног/с"], [0, "Зогсоох"]], v: 20 },
      { k: "acc", n: "Өнцгийн нарийвчлал", opts: [[2, "Тихо Браге — 2′"], [10, "Тихогийн өмнөх үе — 10′"], [0.02, "Орчин үе — 1″"]], v: 2 },
      { k: "per", n: "Буцах хугацаа (Ангарагийн жил)", u: "хоног", min: 660, max: 710, step: 1, v: 687 },
      { k: "orbit", n: "Жинхэнэ тойрог зам (хариу)", bool: true, v: false },
    ],
    actions: [{ k: "obs", n: "Хос ажиглалт хийх", pri: true, icon: "plus" }, { k: "clear", n: "Цэгүүдийг арилгах", icon: "reset" }, { k: "home", n: "Дээрээс харах", icon: "eye" }],
    chart: { x: "Гелиоцентр уртраг θ, °", y: "Нарнаас зай r, а.н.", type: "scatter", xr: [0, 360], series: [{ n: "Гурвалжилсан цэг", c: "#e11d48" }, { n: "Тохируулсан эллипс", c: "#2563eb" }] },
    cols: ["№", "1-р ажиглалт", "2-р ажиглалт", "λ₁, °", "λ₂, °", "Огтлолцох өнцөг, °", "r, а.н.", "θ, °", "Бодит r-ээс зөрүү"],
    reset() { pts = []; pend = null; n = 0; fit = null; lastEnd = -1e9; for (const p of pairs) p.l1.visible = p.l2.visible = p.dot.visible = p.e1.visible = p.e2.visible = false; mk.show(false); S.clock.jd = SP.jdOf(1585, 1, 31); S.clock.rate = +X.p.rate; sys.update(S.clock.jd); sys.orbits.mars.show(!!X.p.orbit); S.frame({ center: [0, 0, 0], w: 4.2 * AU, h: 4.1 * AU, dir: [0, 1, 0.3] }); replot(); card(); },
    onParam(k) { if (k === "rate") { if (!pend) S.clock.rate = +X.p.rate; } else if (k === "orbit") { sys.orbits.mars.show(!!X.p.orbit); X.step(4); } else if (k === "acc" || k === "per") X.step(4); card(); },
    onAction(k) {
      if (k === "home") { S.goHome(); return; }
      if (k === "clear") { pts = []; n = 0; fit = null; for (const p of pairs) p.l1.visible = p.l2.visible = p.dot.visible = p.e1.visible = p.e2.visible = false; mk.show(false); X.clearRows(); replot(); card(); return; }
      if (pend) { X.note("Хоёр дахь ажиглалтыг хүлээж байна…"); return; }
      if (S.clock.jd - lastEnd < 25) X.note("Ангараг өмнөх цэгтээ ойрхон байна — тойрог замын өөр цэг авахын тулд хэдэн арван хоног хүлээвэл дээр.");
      const o1 = obsNow(n), pr = pairs[n % NPAIR]; pr.dot.visible = pr.l2.visible = pr.e2.visible = false; setRay(pr.l1, o1, 2.7 * AU); pr.e1.position.set(o1.x, 0, -o1.y); pr.e1.visible = true; pend = { o1, tEnd: S.clock.jd + per() }; S.clock.rate = per() / 2.6; X.step(1);
    },
    tick() { if (pend && S.clock.jd >= pend.tEnd) { S.clock.jd = pend.tEnd; sys.update(pend.tEnd); finish(); } },
    read() { return [["Огноо", fmt.date(S.clock.jd)], ["Ангарагийн геоцентр уртраг", f2(norm(Math.atan2(-M.pos.z + E.pos.z, M.pos.x - E.pos.x)) * R2D), "°"], ["Дэлхийн гелиоцентр уртраг", f2(helioLon(E)), "°"], ["Нарийвчлал", acc() >= 1 ? acc() + "′" : "1″"], ["Цэг", n], ["Төлөв", pend ? "2-р ажиглалт хүртэл " + Math.max(0, Math.round(pend.tEnd - S.clock.jd)) + " хоног" : "бэлэн"]]; },
    busy: () => !!pend,
    snap: () => ({ n }), load() {},
  };
} };

/* ======================= m06 — Галилеогийн дуран (1610): Бархасбадийн дагуулууд, Сугарын фаз =======================
   «Sidereus Nuncius» (1610): Галилео 1610.01.07-оос Бархасбадийн дэргэдэх «одод»-ыг шөнө бүр зурж, тэд гаригийг тойрдгийг нотолсон; 1610 оны намраас Сугарын фазыг ажигласан.
   Дагуулын үе, тойрог замын радиус — SGSpace.B (NASA Fact Sheet): Ио 1.769 хоног / 421 800 км, Европа 3.551 / 671 100, Ганимед 7.155 / 1 070 400, Каллисто 16.69 / 1 882 700; R_J = B.jupiter.r.
   Харах талбай: дуранг «нарийн FOV + камерыг Дэлхий→гаригийн шугам дээр ойртуулах» аргаар дуурайв (харах чиглэл, фаз хэвээр). 1610 оны байрлал — JPL элементийн экстраполяци; дагуулын тойрог замын эхний фаз загварынх. */
MODES.m06 = { title: "Галилеогийн дурангийн нээлт", scene: { unit: 1e9, fov: 8, clock: { jd: SP.jdOf(1610, 1, 7, 17), rate: 0.2, show: true }, sky: { mw: 0.35 }, ambient: 0.004 }, make(S, X) {
  const T = S.T, MK = ["io", "europa", "ganymede", "callisto"], sys = S.system({ scale: "true", bodies: ["venus", "earth", "jupiter"], moons: { jupiter: MK }, sizeX: 1 }), E = sys.b.earth, J = sys.b.jupiter, V = sys.b.venus, MO = MK.map((k) => sys.b[k]);
  const RJ = B.jupiter.r / 1e6, AU = sys.AU, FJ = 21 / 60 * DR, FV = 1.7 / 60 * DR, GJ = C.G * 86400 * 86400 / 1e9;   // км³/(кг·хоног²)
  const u = new T.Vector3(), rt = new T.Vector3(), up = new T.Vector3(), w = new T.Vector3(), YA = new T.Vector3(0, 1, 0), fw = new T.Vector3();
  const mask = new T.Mesh(new T.RingGeometry(1, 14, 72), new T.MeshBasicMaterial({ color: 0x000000, depthTest: false, depthWrite: false, transparent: true, side: T.DoubleSide })); mask.renderOrder = 9990; mask.frustumCulled = false; S.V.scene.add(mask); { const rim = new T.Mesh(new T.RingGeometry(0.993, 1.004, 96), new T.MeshBasicMaterial({ color: 0x27334f, depthTest: false, depthWrite: false, transparent: true, side: T.DoubleSide })); rim.renderOrder = 9991; rim.frustumCulled = false; mask.add(rim); S.onDispose(() => { rim.geometry.dispose(); rim.material.dispose(); }); }
  S.nav.distFmt = (d) => (X.p.eye ? "" : fmt.dist(d * 1e9, 3)); S.onDispose(() => { S.V.scene.remove(mask); mask.geometry.dispose(); mask.material.dispose(); });
  S.onRender((c) => { mask.visible = !!X.p.eye; if (!mask.visible) return; const d = c.near * 1.3 + 1e-9, hh = d * Math.tan(c.fov * DR / 2); fw.set(0, 0, -1).applyQuaternion(c.quaternion); mask.position.copy(c.position).addScaledVector(fw, d); mask.quaternion.copy(c.quaternion); mask.scale.setScalar(hh * 0.985); });
  const mpG = new T.BufferGeometry(); mpG.setAttribute("position", new T.BufferAttribute(new Float32Array(12), 3)); const mp = new T.Points(mpG, new T.PointsMaterial({ color: 0xfff1d0, size: S.lo ? 4 : 3.5, sizeAttenuation: false, depthWrite: false, depthTest: false, transparent: true })); mp.frustumCulled = false; mp.renderOrder = 9; S.root.add(mp);
  function glints() { mp.visible = !!X.p.eye && isJ(); if (!mp.visible) return; mp.position.copy(J.pos); u.copy(J.pos).sub(E.pos).normalize(); const a = mpG.attributes.position; MO.forEach((m, i) => { w.copy(m.pos).sub(J.pos); const dz = w.dot(u), perp = Math.sqrt(Math.max(0, w.lengthSq() - dz * dz)); if (perp < RJ * 1.02 && dz > 0) a.setXYZ(i, 1e9, 1e9, 1e9); else a.setXYZ(i, w.x, w.y, w.z); }); a.needsUpdate = true; }
  const eye = eyeCard(S, 224, 190);
  let nights = [], jd0 = 0, lastObs = -1e9, run = null, acc = 0, nRec = 0, nObs = 0, best = { t0: 0, rms: 0 }, found = new Set(), vObs = [], cT = 0, kcs = [];
  const isJ = () => X.p.obj !== "ven", tgt = () => (isJ() ? J : V), Pm = () => clamp(+X.p.P || 7, 0.5, 30), Am = () => clamp(+X.p.A || 15, 1, 40);
  function aim() { const b = tgt(), f = isJ() ? FJ : FV; u.copy(b.pos).sub(E.pos); const d = u.length(); u.divideScalar(d); const dc = d * Math.tan(f / 2) / Math.tan(4 * DR); S.view({ focus: b.k, pos: [-u.x * dc, -u.y * dc, -u.z * dc], target: [0, 0, 0] }, 0, true); }
  function looks() { const e = !!X.p.eye, nm = !!X.p.names; S.labels(nm || !e); S.sky.set({ mw: e ? 0 : 0.35 }); for (const k of Object.keys(sys.orbits)) sys.orbits[k].show(nm || !e); }
  // Дэлхийгээс харагдах дагуулын байрлал: x — баруун тийш (+), R_J нэгжээр; Бархасбадийн дискний ард/урд бол харагдахгүй; ойрхон хоёр нь нэг цэг болж нийлнэ
  function dots(noise) {
    u.copy(J.pos).sub(E.pos).normalize(); rt.crossVectors(u, YA).normalize(); up.crossVectors(rt, u); const xs = [];
    MO.forEach((m, i) => { w.copy(m.pos).sub(J.pos); const x = w.dot(rt) / RJ, y = w.dot(up) / RJ; if (Math.hypot(x, y) < 1.15) return; xs.push(x + (noise ? 0.25 * nz(S.clock.jd, i + 3) : 0)); });
    xs.sort((a, b) => a - b); const out = []; for (const x of xs) { if (out.length && x - out[out.length - 1] < 0.9) out[out.length - 1] = (out[out.length - 1] + x) / 2; else out.push(x); } return out;
  }
  function fitPhase() {
    const P = Pm(), A = Am(); let bc = 1e99, bt = 0; if (!nights.length) { best = { t0: 0, rms: 0 }; return; }
    for (let i = 0; i < 144; i++) { const t0 = (i / 144) * P; let c = 0; for (const n of nights) { const xm = A * Math.sin(TAU * (n.t - t0) / P); if (Math.abs(xm) < 1.3) continue; let d = 6; for (const x of n.xs) d = Math.min(d, Math.abs(x - xm)); c += d * d; } if (c < bc) { bc = c; bt = t0; } }
    best = { t0: bt, rms: Math.sqrt(bc / nights.length) }; const tm = Math.max(12, nights[nights.length - 1].t + 1), pts = []; for (let t = 0; t <= tm; t += tm / 260) pts.push([+t.toFixed(2), +(A * Math.sin(TAU * (t - bt) / P)).toFixed(2)]); X.plotSet(1, pts);
  }
  function drawLog() {
    const cx = eye.cx, W = eye.w, H = eye.h; cx.fillStyle = "#f3ead6"; cx.fillRect(0, 0, W, H); cx.fillStyle = "#3b2f1e"; cx.font = "10px sans-serif"; cx.fillText("зүүн", 44, 11); cx.fillText("баруун", W - 40, 11);
    const ls = nights.slice(-11); ls.forEach((n, r) => { const y = 24 + r * 15.5; cx.fillStyle = "#6b5a3c"; cx.fillText(dateLoc(jd0 + n.t, 0).slice(5), 4, y + 3); cx.strokeStyle = "#3b2f1e"; cx.lineWidth = 1.2; cx.beginPath(); cx.arc(134, y, 4, 0, TAU); cx.stroke(); cx.fillStyle = "#1f160a";
      for (const x of n.xs) { const px = 134 - x * 3.1; cx.beginPath(); for (let k = 0; k < 8; k++) { const a = k * PI / 4, rr = k % 2 ? 1 : 3; cx.lineTo(px + Math.cos(a) * rr, y + Math.sin(a) * rr); } cx.fill(); } });
    if (!ls.length) { cx.fillStyle = "#6b5a3c"; cx.fillText("Ажиглалтын дэвтэр хоосон байна.", 20, H / 2); }
  }
  const venNow = () => { w.copy(V.pos).sub(E.pos); const d = w.length(), cosA = clamp(w.dot(V.pos) / (d * V.pos.length()), -1, 1), el = Math.acos(clamp(-w.dot(E.pos) / (d * E.pos.length()), -1, 1)) * R2D; return { d: d / AU, diam: 2 * Math.asin(B.venus.r / 1e6 / d) * R2D * 3600, k: (1 + cosA) / 2, el }; };
  function card() {
    if (isJ()) { eye.show("<h5>Ажиглалтын дэвтэр</h5><small>Шөнө бүрийн зураг: ○ — Бархасбадь, ✶ — дэргэдэх «одод». Загвар: T = " + f2(Pm()) + " хоног, a = " + f1(Am()) + " R<sub>J</sub>, тохирол rms = " + (nights.length ? f2(best.rms) : "—") + " R<sub>J</sub></small>"); drawLog(); }
    else { const v = venNow(); S.card("<h5>Сугар дурангаар</h5><table>" + row2("Харагдах голч", f1(v.diam) + "″") + row2("Гэрэлтсэн хэсэг k", f2(v.k)) + row2("Нарнаас өнцгийн зай", f1(v.el) + "°") + row2("Ажиглалт", vObs.length) + "</table><small>Птолемейн загварт Сугар үргэлж Нар, Дэлхий хоёрын хооронд байх тул зөвхөн хавирган (k &lt; 0.5) харагдах ёстой.</small>"); }
  }
  function observe(silent) {
    const jd = S.clock.jd;
    if (isJ()) { if (jd - lastObs < 0.4) { if (!silent) X.note("Энэ шөнийн ажиглалт бүртгэгдсэн — дараагийн шөнийг хүлээ (цаг урсаж байна)."); return false; } const xs = dots(true), t = jd - jd0; nights.push({ t, xs }); if (nights.length > 80) nights.shift(); for (const x of xs) X.plot(0, +t.toFixed(2), +x.toFixed(2)); lastObs = jd; nObs++; fitPhase(); X.step(0); if (nObs >= 8) X.step(1); return true; }
    if (jd - lastObs < 4) { if (!silent) X.note("Сугарын фаз аажим өөрчлөгдөнө — 5-аас доошгүй хоног хүлээгээд дахин хэмж."); return false; }
    const v = venNow(); lastObs = jd; if (v.el < 9) { if (!silent) X.note("Сугар Наранд хэт ойр (" + f1(v.el) + "°) — харагдахгүй."); return false; }
    const dm = v.diam * (1 + 0.04 * nz(jd, 7)), kk = clamp(v.k + 0.03 * nz(jd, 8), 0, 1); vObs.push([kk, dm]); X.plot(0, +kk.toFixed(3), +dm.toFixed(1)); nObs++;
    X.row(["Сугар", dateLoc(jd, 0), f1(dm) + "″", "k = " + f2(kk), "зай ≈ " + f2(2 * B.venus.r / (dm / 3600 * DR) / 1e6 / AU) + " а.н.", "Нарнаас " + f1(v.el) + "°", kk > 0.55 ? "гүдгэр, жижиг — Нарны цаана" : kk > 0.45 ? "хагас" : "хавирган, том — наана"]); nRec++; X.step(4);
    const hi = vObs.some((q) => q[0] > 0.8), lo = vObs.some((q) => q[0] < 0.3); if (hi && lo && vObs.length >= 6) X.result("Сугар <b>бараг бүтэн, жижиг (≈ 10–12″)</b> байхаас <b>нарийн хавирган, том (≈ 50–60″)</b> болтол өөрчлөгдлөө: голч 5–6 дахин өсөхөд гэрэлтсэн хэсэг багассан. Бүтэн шахам фаз харагдана гэдэг нь Сугар заримдаа <b>Нарны цаана</b> ордог гэсэн үг — Птолемейн Дэлхий төвт загварт (үргэлж хавирган) боломжгүй, Нар төвт загварын таамаглалтай (цэнхэр муруй) яг таарч байна. Галилео үүнийг 1610 оны сүүлчээр ажиглаж, Коперникийн системийн шууд нотолгоо болгосон.");
    return true;
  }
  function start() {
    nights = []; vObs = []; nObs = 0; lastObs = -1e9; run = null; found.clear(); kcs = []; X.plotClear(); S.clock.jd = jd0 = isJ() ? SP.jdOf(1610, 1, 7, 17) : SP.jdOf(1610, 10, 1, 17); sys.update(jd0); S.clock.rate = (isJ() ? 0.2 : 4) * (+X.p.rate);
    X.chartCfg(isJ() ? { x: "Хугацаа, хоног (1610.01.07-оос)", y: "Бархасбадиас зай (баруун +), R_J" } : { x: "Гэрэлтсэн хэсэг k", y: "Харагдах голч, ″" });
    if (!isJ()) { const c = []; for (let a = 4; a <= 176; a += 2) { const al = a * DR, r = 0.7233, dl = r * Math.cos(al) + Math.sqrt(1 - r * r * Math.sin(al) ** 2); c.push([+((1 + Math.cos(al)) / 2).toFixed(3), +(2 * B.venus.r / (dl * C.AU / 1e3) * R2D * 3600).toFixed(1)]); } X.plotSet(1, c); } else fitPhase();
    looks(); if (X.p.eye) aim(); else S.view({ focus: tgt().k, pos: isJ() ? [1.2, 0.8, 4] : [0.05, 0.03, 0.14], target: [0, 0, 0] }, 0); card();
  }
  S.clock.text = () => fmt.date(S.clock.jd) + "<small>" + (isJ() ? "ажигласан шөнө: " + nights.length : "ажиглалт: " + vObs.length) + "</small>";
  return {
    goal: "1610 онд Галилео жижиг дурангаараа харсан зүйлийг <b>өөрөө ажиглаж, өөрөө тайлна</b>. Бархасбадийн дэргэдэх нэргүй дөрвөн «од»-ыг шөнө бүр зурж, аль цэг нь аль дагуул болохыг тойрох үе <b>T</b>, зай <b>a</b>-аар ялган <b>T² ∝ a³</b> хуулийг шалгана. Сугарын фаз, хэмжээг хэмжиж Нар төвт системийг батална.",
    kit: ["20× орчим өсгөлттэй дурангийн харах талбай (Бархасбадь: 21′, Сугар: 1.7′)", "Бархасбадь ба дөрвөн том дагуул, Сугар, Дэлхий — тойрог замын бодит хэмжээ, үетэй", "Ажиглалтын дэвтэр (шөнө бүрийн зураг), микрометр (±0.25 R_J)", "Синус загвар тохируулагч: T ба a гулсуур"],
    theory: "Дугуй тойрог замыг хажуугаас нь харахад дагуул гаригийн хоёр тийш <b>x(t) = a·sin(2π(t − t₀)/T)</b> хуулиар савлана. Дөрвөн дагуулын цэгүүд графикт дөрвөн өөр синусоид болж сүлжилдэнэ — далайц нь тойрог замын радиус a, үе нь T.<br>Нэг гаригийг тойрох бүх дагуулд <b>T²/a³ = 4π²/(G·M)</b> тогтмол (Кеплерийн 3-р хууль) тул нэг дагуулаас л гаригийн массыг олно: M = 4π²a³/(G·T²).<br>Дагуул гаригийн дискний урд, ард орох үед харагдахгүй; ойрхон хоёр нь нэг цэг шиг нийлнэ — Галилео зарим шөнө 2–3-хан «од» харсан нь ийм учиртай.<br><b>Сугар.</b> Гэрэлтсэн хэсэг k = (1 + cos α)/2 (α — фазын өнцөг), харагдах голч нь зайд урвуу пропорциональ. Нар төвт загварт Сугар Нарны цаана (жижиг, бүтэн) ба наана (том, хавирган) хоёуланд нь очно.",
    safety: "Дагуулуудын тойрог замын эхний фаз загварынх тул 1610 оны жинхэнэ байрлалтай таарахгүй; үе, радиус нь бодит. Гаригийн байрлал орчин үеийн элементийн экстраполяци. Дурангийн харах талбайг камерыг гаригт ойртуулж дуурайсан (харах чиглэл, фаз, харьцаа хэвээр). Хэмжилтийн алдаа: зай ±0.25 R_J, Сугарын голч ±4 %. Галилеогийн дурангийн бүдэг дүрс, өнгөний гажгийг дуурайгаагүй.",
    steps: ["Дурангаар Бархасбадийн дэргэдэх тод цэгүүдийг ажигла; «Ажиглаж тэмдэглэх» товчоор шөнө бүрийн байрлалыг дэвтэрт буулга.", "«30 шөнө дараалан» дарж графикт синусоидууд сүлжилдэхийг хар.", "T, a гулсуурыг хөдөлгөж цэнхэр загварыг нэг эгнээ цэгтэй давхцуул (rms хамгийн бага) — «Дагуулыг бүртгэх» дар.", "Дөрвөн дагуулыг бүгдийг олж T²/a³ тогтмол эсэхийг шалга; Бархасбадийн массыг гарга.", "Объектыг Сугар болгож 20 орчим хоног тутам хэмж: голч ба фазын хамаарал аль загвартай таарах вэ?"],
    params: [
      { k: "obj", n: "Объект", opts: [["jup", "Бархасбадь ба «одод»"], ["ven", "Сугарын фаз"]], v: "jup" },
      { k: "P", n: "Загварын үе T", u: "хоног", min: 1, max: 18, step: 0.01, v: 7.2 },
      { k: "A", n: "Загварын радиус a", u: "R_J", min: 3, max: 28, step: 0.1, v: 15 },
      { k: "rate", n: "Цагийн урсгал", opts: [[1, "Хэвийн"], [3, "×3"], [0, "Зогсоох"]], v: 1 },
      { k: "eye", n: "Дурангаар харах", bool: true, v: true },
      { k: "names", n: "Нэр, тойрог замыг харуулах (хариу)", bool: true, v: false },
    ],
    actions: [{ k: "obs", n: "Ажиглаж тэмдэглэх", pri: true, icon: "plus" }, { k: "run", n: "30 шөнө дараалан", icon: "play" }, { k: "fit", n: "Дагуулыг бүртгэх (T, a)", icon: "check" }],
    chart: { x: "Хугацаа, хоног (1610.01.07-оос)", y: "Бархасбадиас зай (баруун +), R_J", type: "scatter", series: [{ n: "Ажиглалт", c: "#e11d48" }, { n: "Загвар", c: "#2563eb" }] },
    cols: ["Объект", "T, хоног · огноо", "a, R_J · голч", "T²/a³ · фаз", "Масс · зай", "Тохирол · элонгаци", "Тэмдэглэл"],
    reset() { nRec = 0; start(); },
    onParam(k) { if (k === "obj") start(); else if (k === "rate") S.clock.rate = (isJ() ? 0.2 : 4) * (+X.p.rate); else if (k === "P" || k === "A") { if (isJ()) fitPhase(); X.step(2); } else { looks(); if (k === "eye" && !X.p.eye) S.view({ focus: tgt().k, pos: isJ() ? [1.2, 0.8, 4] : [0.05, 0.03, 0.14], target: [0, 0, 0] }, 0.8); } card(); },
    onAction(k) {
      if (k === "obs") { observe(false); card(); return; }
      if (k === "run") { if (!run) { run = { n: 30 }; acc = 1; } return; }
      if (!isJ()) { X.note("Энэ товч Бархасбадийн дагуулд зориулагдсан. Сугарыг «Ажиглаж тэмдэглэх» товчоор хэмж."); return; }
      while (run && run.n > 0) { S.clock.jd += 1; sys.update(S.clock.jd); observe(true); run.n--; } run = null;
      if (nights.length < 3) { X.note("Эхлээд хэдэн шөнө ажигла."); return; }
      fitPhase(); const P = Pm(), A = Am(), kc = P * P / (A * A * A), ok = best.rms < 0.9, ak = A * B.jupiter.r, Mj = 4 * PI * PI * ak * ak * ak / (GJ * P * P); let id = -1; MK.forEach((q, i) => { if (Math.abs(P / B[q].per - 1) < 0.04 && Math.abs(A / (B[q].a / B.jupiter.r) - 1) < 0.08) id = i; });
      const tag = id + "/" + P.toFixed(1); if (found.has(tag)) { X.note("Энэ тохиргоо бүртгэгдсэн — T, a-г өөрчилж өөр эгнээ цэгтэй тааруул."); return; } found.add(tag); if (ok && id >= 0) kcs.push(kc);
      X.row(["Бархасбадийн дагуул" + (ok && id >= 0 ? " " + ["I", "II", "III", "IV"][id] : ""), +P.toFixed(2), +A.toFixed(1), +kc.toFixed(5), fmt.sci(Mj, 3) + " кг", "rms " + f2(best.rms) + " R_J", ok ? (id >= 0 ? B[MK[id]].n + " — таарлаа" : "таарч байна") : "таарахгүй — T, a-г тааруул"]); nRec++; X.step(2);
      const good = [...found].filter((q) => +q.split("/")[0] >= 0).map((q) => q.split("/")[0]), uq = new Set(good); if (uq.size >= 3) { X.step(3); X.result("<b>" + uq.size + " дагуул тодорхойлогдлоо.</b> Үе, радиус нь тус бүр өөр боловч T²/a³ ≈ " + (kcs.reduce((a, b) => a + b, 0) / Math.max(1, kcs.length)).toFixed(4) + " хоног²/R_J³ бүгдэд ижил — Кеплерийн 3-р хууль Бархасбадийн «бяцхан нарны аймагт» мөн биелнэ. Эндээс Бархасбадийн масс ≈ 1.9×10²⁷ кг (Дэлхийн 318 дахин). Бүх биет Дэлхийг тойрдог гэж үздэг байсан үед өөр гаригийг тойрох дөрвөн биет олдсон нь Галилеогийн хамгийн хүчтэй нотолгооны нэг болсон: Ио, Европа, Ганимед, Каллисто."); }
    },
    tick(dt) {
      if (run) { acc += dt; while (run && acc > 0.085) { acc -= 0.085; S.clock.jd += isJ() ? 1 : 20; sys.update(S.clock.jd); observe(true); if (--run.n <= 0) run = null; } }
      if (X.p.eye) aim(); glints(); cT += dt; if (cT > 0.4) { cT = 0; card(); }
    },
    read() {
      if (isJ()) { const P = Pm(), A = Am(); return [["Огноо", fmt.date(S.clock.jd)], ["Харагдаж буй «од»", dots(false).length], ["Ажигласан шөнө", nights.length], ["Загвар T²/a³", (P * P / (A * A * A)).toFixed(5), "хоног²/R_J³"], ["Тохирол rms", nights.length ? f2(best.rms) : "—", "R_J"], ["Бүртгэсэн", nRec]]; }
      const v = venNow(); return [["Огноо", fmt.date(S.clock.jd)], ["Харагдах голч", f1(v.diam), "″"], ["Гэрэлтсэн хэсэг k", f2(v.k)], ["Нарнаас өнцгийн зай", f1(v.el), "°"], ["Дэлхийгээс зай", f2(v.d), "а.н."], ["Ажиглалт", vObs.length]];
    },
    busy: () => !!run,
    snap: () => ({ n: nRec }), load() {},
  };
} };

/* ======================= m07 — Хаббл: 1990 оны бөмбөлөг гажиг ба 1993 оны залруулга; Хабблын гүн орон =======================
   Үндсэн толь: D = 2.4 м, муруйлтын радиус R = 11.04 м, конус тогтмол K = −1.0139 (төсөл −1.0023) → захад Δz = ΔK·r⁴/(8R³) = 2.2 мкм хавтгай (Allen нар, 1990).
   Долгионы фронтын гажиг W040 = 2Δz ≈ 4.5 мкм ≈ 8.1 λ (λ = 550 нм). Систем f/24 → ирмэгийн туяаны фокусын шилжилт 16·N²·W040 ≈ 41 мм (хэмжсэн нь ≈ 38–43 мм).
   PSF — цагираг нүхний (төвийн халхлалт 0.33) Френель–Кирхгофын интеграл (радиал Ханкелийн хувиргалт). 0.1″ радиус доторх энерги: гажигтай ≈ 15 %, төсөл ≥ 70 %.
   Гүн орон: Hubble Deep Field (1995.12.18–28, ≈ 150 тойрог, 342 зураг, UMa: 12ц36м49с, +62°13′). Зураг: kit-ийн img_deepfield (HUDF 2014) — «үнэн тэнгэр» болгон ашиглав; талбайн хэмжээ ≈ 2.4′ × 2.2′ (ойролцоо). */
function buildHST(S) {
  const T = S.T, h = S.hw, g = new T.Group(), sil = h.M.silver, alu = h.M.alu, dk = h.M.dark, yel = h.paint("#e8b923", 0.5), shell = [];
  const aft = info(put(g, h.cyl(2.14, 3.5, sil.clone(), { seg: 48 })), "Арын бүрхүүл (багажийн тасаг)", "Фокусын хавтгайн ард шинжлэх ухааны багажууд ба нарийн чиглүүлэгч мэдрэгчүүд байрлана. 1993 оны 12-р сард «Индевор» хөлгийн нисгэгчид эндэхийн нэг багажийг авч оронд нь залруулах оптик COSTAR-ыг, мөн шинэ камер WFPC2-ыг суулгасан."); shell.push(aft);
  put(g, h.cyl(2.0, 0.12, alu, { seg: 48 }), 0, -0.12, 0); put(g, h.cone(0.22, 0.4, h.M.white), 0.9, -0.12, -0.7, PI, 0, 0);
  const eq = info(put(g, h.cyl(2.14, 1.5, alu.clone(), { seg: 48 }), 0, 3.5, 0), "Тоног төхөөрөмжийн бүс", "Компьютер, гироскоп, урвалын дугуй, батарей, холбооны төхөөрөмж цагираглан байрлана. Гироскопуудыг засварын нислэг бүрд сольж байв."); shell.push(eq);
  put(g, h.cyl(2.14, 0.35, alu, { r2: 1.56, seg: 48 }), 0, 5.0, 0);
  const fwd = info(put(g, h.cyl(1.55, 7.6, sil.clone(), { seg: 48, open: true }), 0, 5.3, 0), "Урд бүрхүүл (гэрлийн хаалт)", "Дотроо хар, цагираг хаалтуудтай хоолой: Нар, Дэлхий, Сарны сарнисан гэрлийг толинд хүргэхгүй."); shell.push(fwd);
  const baf = put(g, h.cyl(1.5, 7.5, dk.clone(), { seg: 48, open: true }), 0, 5.35, 0); baf.userData.noPick = true; shell.push(baf);
  const pm = info(put(g, h.cyl(1.2, 0.12, h.M.mirror, { seg: 56 }), 0, 4.5, 0), "Үндсэн толь (2.4 м)", "Түүхэн дэх хамгийн нарийн өнгөлсөн том толь — гэхдээ буруу хэлбэрээр: шалгах багажийн нэг линз 1.3 мм зөрж суусан тул зах нь 2.2 мкм (үсний 1/50) хэт хавтгай болжээ."); put(g, h.cyl(0.3, 0.14, dk, { seg: 24 }), 0, 4.5, 0); put(g, h.cyl(0.3, 1.9, dk, { r2: 0.2, seg: 24, open: true }), 0, 4.62, 0);
  info(put(g, h.cyl(0.19, 0.3, dk, { seg: 24 }), 0, 9.5, 0), "Хоёрдогч толь (0.3 м)", "Гүдгэр гиперболоид толь: гэрлийг үндсэн толины голын нүхээр фокусын хавтгай руу буцаана. Системийн фокусын зай 57.6 м (f/24)."); put(g, h.cyl(0.15, 0.02, h.M.mirror, { seg: 24 }), 0, 9.47, 0);
  for (let i = 0; i < 4; i++) put(g, h.box(1.5, 0.09, 0.012, dk), Math.cos(i * PI / 2) * 0.75, 9.6, -Math.sin(i * PI / 2) * 0.75, 0, i * PI / 2, 0);
  info(put(g, h.cyl(1.62, 0.06, sil, { seg: 40 }), -2.1, 13.0, 0, 0, 0, -1.25), "Нүхний таг", "Нар руу санамсаргүй харвал автоматаар хаагдаж оптикийг хамгаална.");
  for (const y of [0.9, 2.7]) { const t = torus(S, 2.19, 0.035, yel, 2.6); t.rotation.set(PI / 2, 0, 2.2); t.position.y = y; g.add(t); } for (const y of [6.6, 10.2]) { const t = torus(S, 1.6, 0.03, yel, 2.2); t.rotation.set(PI / 2, 0, 2.4); t.position.y = y; g.add(t); }
  for (const a of [0.6, 2.7, 4.8]) put(g, h.box(0.9, 1.5, 0.08, h.paint("#e5e7eb", 0.5)), Math.cos(a) * 2.15, 1.0, Math.sin(a) * 2.15, 0, -a + PI / 2, 0);
  const sa = []; for (const sx of [1, -1]) { put(g, h.cyl(0.06, 1.4, alu), sx * 1.55, 7.2, 0, 0, 0, -sx * PI / 2); const pn = h.panel(2.45, 7.1, { cols: 4, rows: 12 }); pn.position.set(sx * 4.2, 7.2, 0); pn.rotation.y = sx * 0.25; g.add(pn); sa.push(pn); put(g, h.cyl(0.04, 2.6, alu), sx * 0.9, 7.9, -1.5, -1.1, 0, 0); put(g, h.dish(0.65, 0.2, h.M.white), sx * 0.9, 9.05, -3.85, -1.2, 0, 0); }
  info(sa[0], "Нарны зай", "Хоёр далавч ≈ 5 кВт чадал өгнө. 1993 оны нислэгээр чичиргээ багатай шинэ зайгаар сольсон."); put(g, h.box(0.25, 0.25, 0.4, alu), 0.6, 12.2, -1.5); put(g, h.box(0.25, 0.25, 0.4, alu), -0.6, 12.2, -1.5); put(g, h.box(0.5, 0.3, 0.2, h.M.steel), -1.2, 1.6, -1.85);
  const fp = flag(new T.Mesh(new T.CircleGeometry(0.3, 28), new T.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75, side: T.DoubleSide, depthTest: false }))); fp.rotation.x = -PI / 2; fp.position.y = 3.0; fp.renderOrder = 8; g.add(fp);
  return { g, shell, fp };
}
MODES.m07 = { title: "Хаббл дурангийн судалгаа", scene: { unit: 1, hardware: true, sky: { mw: 0.8 }, fly: { max: 30 }, env: 0.5, far: 16000, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R0 = S.V.root, W0 = 8.1, LAM = 0.0473, EXG = 15, HDF = new T.Vector3(...SP.eq2three(12.6136 * 15 * DR, 62.216 * DR)), AREA = 3.0;   // зургийн тайрсан хэсгийн талбай, кв.минут (ойролцоо)
  const earth = S.planet("earth", { r: 6371, pos: [0, -6371 - 540, 0], nav: false, label: false, pole: [0.5, 0.3, 1] });
  { const d = S.sun.fixed; S.star({ k: "sun", n: "Нар", r: 3600 * 0.00465 * 1.6, pos: [d.x * 3600, d.y * 3600, d.z * 3600], light: false, nav: false, pick: false, gain: 2.0, spots: 0, corona: { size: 7, k: 0.4, rays: 0.5 } }); const f = new T.DirectionalLight(0xc4d4ff, 0.5); f.position.set(3, 5, 10); S.V.scene.add(f); S.onDispose(() => S.V.scene.remove(f)); }
  const hst = buildHST(S); hst.g.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), HDF); R0.add(hst.g); S.target({ k: "hst", n: "Хаббл дуран", pos: [HDF.x * 6, HDF.y * 6, HDF.z * 6], r: 7 });
  const hdfP = HDF.clone().multiplyScalar(3000), mkH = S.mark(() => hdfP, "Хабблын гүн орон (Долоон бурхны дэргэд)", { color: "#93c5fd" }); const ln = () => { try { S.sky.constellations(true, { keys: ["UMa", "UMi"], color: "#7fa0d8" }); } catch {} }; ln(); SP.starData().then(ln).catch(() => {});
  const rays = rayPool(S, hst.g, 40, 0.012), va = new T.Vector3(), vb = new T.Vector3(), eye = eyeCard(S, 240, 124), ZC = ["#60a5fa", "#34d399", "#fbbf24", "#f87171"];
  let psf = null, src = null, deep = null, img = null, dirty = 0, nRec = 0, mouth = false, infoH = "", det = null, done = new Set(), tS = 0;
  loadPix(S, "img_m51", 80, 108, (a) => { const o = new Float32Array(80 * 80 * 3); for (let y = 0; y < 80; y++) for (let x = 0; x < 80 * 3; x++) o[y * 240 + x] = a[(y + 14) * 240 + x]; src = o; dirty = 0.01; });
  loadPix(S, "img_deepfield", 240, 219, (a) => { deep = a.slice(48 * 720, (48 + 124) * 720); dirty = 0.01; });
  const isF = () => X.p.exp !== "hdf", corr = () => clamp(+X.p.corr || 0, -12, 2), foc = () => clamp(+X.p.focus || 0, -14, 6), wt = () => W0 + corr(), orb = () => +X.p.orb || 1;
  function calcPsf() { psf = psfRad(wt(), foc(), 0.33, 800, 0.05); psf.ee01 = psf.ee(0.1 / LAM); }
  function drawRays() { rays.clear(); if (!X.p.rays) { rays.done(); return; } const w = wt(), f = foc();
    [0.42, 0.62, 0.82, 1].forEach((u, i) => { const yF = 3.0 - EXG * (0.0406 * (w / W0) * u * u + 0.00253 * f); for (const sx of [1, -1]) { const x = sx * u * 1.18; rays.seg(va.set(x, 14.2, 0), vb.set(x, 4.63, 0), ZC[i]); rays.seg(va.set(x, 4.63, 0), vb.set(x * 0.118, 9.46, 0), ZC[i]); const x2 = x * 0.118, t = (2.2 - 9.46) / (yF - 9.46); rays.seg(va.set(x2, 9.46, 0), vb.set(x2 * (1 - t), 2.2, 0), ZC[i]); } }); rays.done(); }
  function xray() { const on = !!X.p.xray; for (const m of hst.shell) { m.material.transparent = on; m.material.opacity = on ? 0.32 : 1; m.material.depthWrite = !on; m.material.needsUpdate = true; } }
  function render() {   // багажийн зураг
    const cx = eye.cx, W = eye.w, H = eye.h; cx.fillStyle = "#000"; cx.fillRect(0, 0, W, H);
    if (isF()) {
      const im = cx.createImageData(120, 120), d = im.data, sc = 0.025 / LAM / psf.dv; for (let y = 0; y < 120; y++) for (let x = 0; x < 120; x++) { const r = Math.hypot(x - 59.5, y - 59.5) * sc, i = Math.min(798, Math.floor(r)), I = psf.I[i] + (psf.I[i + 1] - psf.I[i]) * (r - i), v = clamp((Math.log10(Math.max(I, 1e-9)) + 4.2) / 4.2, 0, 1), o = (y * 120 + x) * 4; d[o] = 255 * Math.pow(v, 0.9); d[o + 1] = 255 * v * v; d[o + 2] = 255 * Math.pow(v, 3) + 30 * v; d[o + 3] = 255; } cx.putImageData(im, 0, 2);
      if (img) { const tc = document.createElement("canvas"); tc.width = tc.height = 80; const tx = tc.getContext("2d"), ti = tx.createImageData(80, 80); for (let i = 0, j = 0; i < 80 * 80 * 3; i += 3, j += 4) { ti.data[j] = 255 * clamp(img[i], 0, 1); ti.data[j + 1] = 255 * clamp(img[i + 1], 0, 1); ti.data[j + 2] = 255 * clamp(img[i + 2], 0, 1); ti.data[j + 3] = 255; } tx.putImageData(ti, 0, 0); cx.imageSmoothingEnabled = true; cx.drawImage(tc, 122, 2, 118, 120); }
      cx.strokeStyle = "#7dd3fc"; cx.lineWidth = 1; cx.beginPath(); cx.arc(60, 62, 0.1 / 0.025, 0, TAU); cx.stroke(); cx.fillStyle = "#cbd5e1"; cx.font = "10px sans-serif"; cx.fillText("одны дүрс (лог), 3″", 4, 12); cx.fillText("зураг", 126, 12);
    } else if (det) { cx.putImageData(det.im, 0, 0); cx.fillStyle = "#4ade80"; for (const p of det.pts) cx.fillRect(p[0] - 1, p[1] - 1, 2, 2); cx.fillStyle = "#e2e8f0"; cx.font = "10px sans-serif"; cx.fillText(orb() + " тойрог · илэрсэн " + det.n, 4, 12); }
  }
  function convolve() {   // жишээ зургийг PSF-ээр бүдгэрүүлнэ (1 px = 0.05″, цөм ±1″)
    const RK = 20, KW = 2 * RK + 1, ker = new Float32Array(KW * KW), sc = 0.05 / LAM / psf.dv; let ks = 0; for (let y = -RK; y <= RK; y++) for (let x = -RK; x <= RK; x++) { const r = Math.hypot(x, y) * sc, i = Math.min(798, Math.floor(r)), v = psf.I[i] + (psf.I[i + 1] - psf.I[i]) * (r - i); ker[(y + RK) * KW + x + RK] = v; ks += v; }
    for (let i = 0; i < ker.length; i++) ker[i] /= ks;
    const s0 = src || (() => { const a = new Float32Array(80 * 80 * 3), rnd = SP.rng(5); for (let i = 0; i < 46; i++) { const p = (Math.floor(rnd() * 76 + 2) * 80 + Math.floor(rnd() * 76 + 2)) * 3, b = 0.3 + rnd() * 3; a[p] = b; a[p + 1] = b * 0.95; a[p + 2] = b * 0.85; } return a; })(), out = new Float32Array(80 * 80 * 3);
    for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) { let r = 0, g = 0, b = 0; const y0 = Math.max(0, y - RK), y1 = Math.min(79, y + RK), x0 = Math.max(0, x - RK), x1 = Math.min(79, x + RK); for (let yy = y0; yy <= y1; yy++) { const kr = (yy - y + RK) * KW - x + RK; for (let xx = x0; xx <= x1; xx++) { const k = ker[kr + xx], p = (yy * 80 + xx) * 3; r += s0[p] * k; g += s0[p + 1] * k; b += s0[p + 2] * k; } } const o = (y * 80 + x) * 3; out[o] = r * 1.25; out[o + 1] = g * 1.25; out[o + 2] = b * 1.25; }
    img = out;
  }
  function detect() {   // гүн орон: шуугиан σ ∝ 1/√(өртөлт); 3×3 дундажласан гэрэлтэлт босгоос давсан холбоот бүсийг тоолно
    const W = 240, H = 124, n = orb(), sig = 0.42 / Math.sqrt(n), rnd = SP.rng(1000 + n), L = new Float32Array(W * H), cv = eye.cx.createImageData(W, H), d = cv.data, base = deep;
    for (let i = 0; i < W * H; i++) { const g = SP.gauss(rnd) * sig; let r, gg, b; if (base) { r = base[i * 3]; gg = base[i * 3 + 1]; b = base[i * 3 + 2]; } else { r = gg = b = 0.02; } const c1 = g + SP.gauss(rnd) * sig * 0.3; L[i] = (r + gg + b) / 3 + g; d[i * 4] = 255 * clamp(r + c1 + sig * 0.6, 0, 1); d[i * 4 + 1] = 255 * clamp(gg + g + sig * 0.6, 0, 1); d[i * 4 + 2] = 255 * clamp(b + c1 + sig * 0.6, 0, 1); d[i * 4 + 3] = 255; }
    const sm = new Float32Array(W * H); let mean = 0; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += L[(y + j) * W + x + i]; sm[y * W + x] = s / 9; mean += s / 9; } mean /= (W - 2) * (H - 2);
    const thr = 0.03 + 5 * sig / 3, seen = new Uint8Array(W * H), stack = [], pts = []; let cnt = 0;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i0 = y * W + x; if (seen[i0] || sm[i0] < thr) continue; let npx = 0, sx = 0, sy = 0; stack.push(i0); seen[i0] = 1; while (stack.length) { const i = stack.pop(), px = i % W, py = (i - px) / W; npx++; sx += px; sy += py; for (const q of [i - 1, i + 1, i - W, i + W]) { if (q > W && q < W * (H - 1) && !seen[q] && sm[q] >= thr) { seen[q] = 1; stack.push(q); } } } if (npx >= 2) { cnt++; if (pts.length < 600) pts.push([sx / npx, sy / npx]); } }
    det = { im: cv, n: cnt, pts, sig, thr };
  }
  function card() { const head = isF() ? "<h5>Одны дүрс ба зураг</h5><small>0.1″ радиус (цэнхэр тойрог) доторх энерги: <b>" + f1(psf.ee01 * 100) + " %</b> · Strehl " + psf.strehl.toFixed(3) + "</small>" : "<h5>Гүн орны зураг</h5><small>Ногоон цэг — илэрсэн галактик. Өртөлтийг уртасгахад шуугиан буурч бүдэг галактикууд гарч ирнэ.</small>"; eye.show(head + (infoH ? "<small>" + infoH + "</small>" : "")); render(); }
  function update(full) { calcPsf(); drawRays(); if (isF()) { if (full) convolve(); } else detect(); card(); }
  function view(sec = 0) { if (mouth) { S.view({ pos: [HDF.x * 26 + 2.5, HDF.y * 26 + 1.2, HDF.z * 26 + 3], target: [HDF.x * 6, HDF.y * 6, HDF.z * 6] }, sec); } else S.view({ pos: [10, 8.5, 19], target: [-2.6, 5.6, -1.6] }, sec); }
  function cfg() { X.chartCfg(isF() ? { x: "Залруулагчийн гажиг, λ", y: "0.1″ доторх энерги, %" } : { x: "Өртөлт, тойрог (lg)", y: "Илэрсэн галактик" }); X.plotClear(); done.clear(); }
  pickInfo(S, (q) => { if (q.userData.info) { infoH = "<b>" + esc(q.userData.info[0]) + ".</b> " + q.userData.info[1]; card(); X.step(0); } });
  S.clock.text = () => "Тойрог замд: өндөр 540 км · 7.59 км/с · 95 мин";
  return {
    goal: "1990 онд хөөргөсөн Хабблын анхны зургууд бүдэг гарсан: <b>үндсэн толины зах 2.2 микрометрээр хэт хавтгай</b> өнгөлөгдсөн байв. Одны дүрсийг хэмжиж гажгийн хэмжээг тогтоон, 1993 оны засварын нислэгийн <b>залруулах оптик</b>-ийг өөрөө тааруулна. Дараа нь «хоосон» тэнгэрийн нэг цэг рүү удаан өртөлт хийж <b>Хабблын гүн орон</b>-ы галактикуудыг тоолно.",
    kit: ["Хаббл сансрын дуран (2.4 м, f/24) 540 км-ийн тойрог замд — эд анги дээр дарж тайлбар уншина", "Гэрлийн туяаны зам (бүсээр өнгөлсөн), фокусын хавтгай, тунгалаг бүрхүүл", "Одны дүрс (PSF) тооцоологч: 0.1″ доторх энерги, Strehl, FWHM", "Залруулах оптик (COSTAR) ба фокусын тохируулга; гүн орны камер, галактик тоологч"],
    theory: "<b>Бөмбөлөг гажиг.</b> Толины ирмэгээс ойсон туяа төвөөс ойсноос өөр цэгт фокуслагдана: долгионы фронтын гажиг <b>W = W₀₄₀·ρ⁴</b> (ρ — нүхний харьцангуй радиус). Хабблд W₀₄₀ ≈ 8 λ (толины захын алдаа 2.2 мкм × 2), ирмэгийн туяа гол фокусаас ≈ 40 мм цаана огтлолцоно.<br>Фокусыг шилжүүлэх (W₂₀·ρ²) нь гажгийг хэсэгчлэн л нөхнө: хамгийн сайндаа гэрлийн <b>≈ 15 %</b> нь 0.1″ радиуст багтаж, үлдсэн нь 1–2″-ийн хүрээ болж тарна (төсөл: 70 %-иас дээш).<br><b>Залруулга.</b> Алдаа маш нарийн мэдэгдэж байсан тул эсрэг тэмдэгтэй ижил хэмжээний гажигтай жижиг толь (COSTAR), шинэ камер (WFPC2)-ыг гэрлийн замд тавьж нийлбэрийг тэглэсэн: W₀₄₀ + W<sub>зал</sub> = 0.<br><b>Гүн орон.</b> Тэнгэрийн дэвсгэрийн шуугиан өртөлтийн хугацааны язгуураар буурна: σ ∝ 1/√t. 1995 онд Хаббл Долоон бурхны дэргэдэх «хоосон» 2.6′-ийн талбайг 10 хоног (≈ 150 тойрог) харж ≈ 3000 галактик илрүүлсэн. Талбай дахь тоог бүх тэнгэрт (41 253 кв.градус) үржүүлбэл ажиглагдах орчлонд зуу гаруй тэрбум галактик бий гэсэн үнэлгээ гарна.",
    safety: "Туяаны фокусын зөрүүг 15 дахин томруулж зурсан (бодит ≈ 40 мм). PSF-ийг нэг долгионы урт (550 нм), төвийн халхлалт 0.33-тай цагираг нүхээр тооцсон; тулгуурын сүүдэр, чичиргээг оруулаагүй тул залруулсны дараах 0.1″ доторх энерги (≈ 89 %) бодит багажийнхаас (≈ 60–80 %) их гарна. Гүн орны туршилтад kit-ийн HUDF зургийг «үнэн тэнгэр» болгон шуугиан нэмсэн; талбайн хэмжээ, нэг тойргийн өртөлт (≈ 40 мин) ойролцоо, тоологч зөвхөн тод галактикийг барина — бүх тэнгэрийн тоо доод үнэлгээ. Дэлхийг 1:1000 масштабаар үзүүлэв.",
    steps: ["Дурангийн эргэн тойронд нисэж эд анги дээр дар; «Тунгалаг бүрхүүл»-ийг асааж туяаны замыг хар.", "Залруулагч 0 үед фокусыг өөрчилж (эсвэл «Шилдэг фокус») 0.1″ доторх энергийн хамгийн их утгыг ол — «Хэмжиж бүртгэх».", "Залруулагчийн гажгийг −2, −4, −6, −8, −10 λ болгож тус бүрд бүртгэ: графикийн оргил толины жинхэнэ гажгийг заана.", "Оргил дахь утгаас толины захын алдааг (W₀₄₀·λ/2) тооцож 2.2 мкм-тэй жиш; зураг хэрхэн хурцалсныг хар.", "Туршилтыг «Гүн орон» болгож өртөлтийг 1-ээс 600 тойрог хүртэл нэмэн галактикийг тоол."],
    params: [
      { k: "exp", n: "Туршилт", opts: [["fix", "1990–1993: бөмбөлөг гажиг ба залруулга"], ["hdf", "1995: Хабблын гүн орон"]], v: "fix" },
      { k: "corr", n: "Залруулагчийн гажиг W", u: "λ", min: -12, max: 0, step: 0.1, v: 0 },
      { k: "focus", n: "Фокусын шилжилт W₂₀", u: "λ", min: -14, max: 4, step: 0.1, v: 0 },
      { k: "orb", n: "Өртөлт (гүн орон)", opts: [[1, "1 тойрог"], [4, "4 тойрог"], [16, "16 тойрог"], [64, "64 тойрог"], [150, "150 тойрог (HDF)"], [600, "600 тойрог"]], v: 1 },
      { k: "rays", n: "Туяаны зам", bool: true, v: true },
      { k: "xray", n: "Тунгалаг бүрхүүл", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Хэмжиж бүртгэх", pri: true, icon: "plus" }, { k: "best", n: "Шилдэг фокус / дараагийн өртөлт", icon: "zap" }, { k: "view", n: "Дурангийн ам руу / буцах", icon: "eye" }],
    chart: { x: "Залруулагчийн гажиг, λ", y: "0.1″ доторх энерги, %", type: "scatter", series: [{ n: "Хэмжилт", c: "#e11d48" }] },
    cols: ["Туршилт", "Тохиргоо", "Фокус · шуугиан", "Гол хэмжилт", "Хэмжилт 2", "Хэмжилт 3", "Тайлбар"],
    reset() { nRec = 0; mouth = false; infoH = ""; tS = 0; cfg(); xray(); mkH.show(true); update(true); view(0); },
    onParam(k) { if (k === "exp") { cfg(); update(true); } else if (k === "xray") xray(); else if (k === "rays") drawRays(); else if (k === "orb") { if (!isF()) update(false); } else { update(false); dirty = 0.4; } },
    onAction(k) {
      if (k === "view") { mouth = !mouth; view(1); return; }
      if (k === "best") { if (!isF()) { const o = [1, 4, 16, 64, 150, 600], i = o.indexOf(orb()); X.setParam("orb", o[(i + 1) % o.length]); update(false); return; }
        let bf = 0, be = -1; for (let f = -14; f <= 4.001; f += 0.25) { const e = psfRad(wt(), f, 0.33, 120, 0.05).ee(0.1 / LAM); if (e > be) { be = e; bf = f; } } X.setParam("focus", +bf.toFixed(2)); update(true); X.step(1); return; }
      if (isF()) { const id = corr().toFixed(1) + "/" + foc().toFixed(1); if (done.has(id)) { X.note("Энэ тохиргоо бүртгэгдсэн — залруулагч эсвэл фокусыг өөрчил."); return; } done.add(id); convolve(); card();
        X.row(["Гажиг/залруулга", "W = 8.1 " + (corr() < 0 ? "− " + Math.abs(corr()).toFixed(1) : "+ 0") + " = " + wt().toFixed(1) + " λ", "W₂₀ = " + foc().toFixed(1) + " λ", "EE(0.1″) = " + f1(psf.ee01 * 100) + " %", "Strehl " + psf.strehl.toFixed(3), "FWHM " + (psf.fwhm * LAM).toFixed(3) + "″", psf.ee01 > 0.6 ? "хурц — төслийн шаардлага биелэв" : psf.ee01 > 0.25 ? "дунд" : "бүдэг: гэрэл хүрээнд тарсан"]); X.plot(0, +corr().toFixed(1), +(psf.ee01 * 100).toFixed(1)); nRec++; X.step(1); if (corr() < 0) X.step(2);
        const rows = X.rows.filter((r) => r[0] === "Гажиг/залруулга"); if (rows.length >= 4) { let bc = 0, bv = -1; for (const id2 of done) { if (id2[0] === "h") continue; const c = +id2.split("/")[0], f = +id2.split("/")[1], e = psfRad(W0 + c, f, 0.33, 120, 0.05).ee(0.1 / LAM); if (e > bv) { bv = e; bc = c; } }
          if (bv > 0.6) { X.step(3); X.result("Хамгийн хурц дүрс залруулагчийн гажиг <b>" + bc.toFixed(1) + " λ</b> үед гарлаа (0.1″ доторх энерги " + f1(bv * 100) + " %) — толины гажиг үүнтэй тэнцүү, эсрэг тэмдэгтэй: W₀₄₀ ≈ " + Math.abs(bc).toFixed(1) + " λ = " + (Math.abs(bc) * 0.55).toFixed(2) + " мкм, толины захын алдаа W₀₄₀/2 ≈ <b>" + (Math.abs(bc) * 0.55 / 2).toFixed(2) + " мкм</b> (бодит 2.2 мкм). Залруулгагүй үед фокусыг яаж ч тааруулсан гэрлийн ≈ 15 % л цөмд багтана. 1993 оны 12-р сард нисгэгчид таван удаа сансарт гарч COSTAR, WFPC2-ыг суурилуулснаар Хаббл төслийн хурц хараагаа олж авсан."); } }
      } else { const n = orb(); if (done.has("h" + n)) { X.note("Энэ өртөлт бүртгэгдсэн — «дараагийн өртөлт» дар."); return; } done.add("h" + n); const per = det.n / AREA, all = per * 1.485e8;
        X.row(["Гүн орон", n + " тойрог (≈ " + fmt.num(n * 40 / 60, 2) + " ц)", "σ = " + det.sig.toFixed(3), "N = " + det.n, f1(per) + " /кв.минут", "бүх тэнгэрт ≳ " + fmt.sci(all, 2), n >= 150 ? "HDF-ийн гүн" : "богино өртөлт"]); X.plot(0, +Math.log10(n).toFixed(2), det.n); nRec++; X.step(4);
        if ([...done].filter((q) => q[0] === "h").length >= 4) X.result("Өртөлтийг 1-ээс " + n + " тойрог болгоход илэрсэн галактикийн тоо олон дахин өслөө: шуугиан 1/√t-ээр буурахад улам бүдэг галактикууд босгыг давна. «Хоосон» гэж сонгосон энэ талбайд ч кв.минут тутамд " + f1(per) + "-аас доошгүй галактик байна — бүх тэнгэрт ≳ " + fmt.sci(all, 2) + ". Жинхэнэ HDF (≈ 3000 галактик / ≈ 5 кв.минут) ба түүнээс гүн зургуудын үнэлгээ: ажиглагдах орчлонд 10¹¹–10¹² галактик."); }
    },
    tick(dt) { tS += dt; earth.spin(tS * 0.012); if (dirty > 0 && (dirty -= dt) <= 0) { dirty = 0; if (isF()) { convolve(); card(); } else update(false); } },
    read() { const base = isF() ? [["Нийт гажиг W₀₄₀", wt().toFixed(1), "λ"], ["Ирмэгийн туяаны фокусын зөрүү", f1(41 * wt() / W0), "мм"], ["0.1″ доторх энерги", f1(psf.ee01 * 100), "%"], ["Strehl", psf.strehl.toFixed(3)], ["FWHM", (psf.fwhm * LAM).toFixed(3), "″"]] : [["Өртөлт", orb(), "тойрог"], ["Шуугиан σ", det ? det.sig.toFixed(3) : "—"], ["Илэрсэн галактик", det ? det.n : "—"], ["Нягт", det ? f1(det.n / AREA) : "—", "/кв.минут"]]; return base.concat([["Бүртгэсэн", nRec]]); },
    snap: () => ({ n: nRec }), load() {},
  };
} };

/* ======================= m08 — Жеймс Уэбб: 18 сегментийн зэрэгцүүлэлт ба фазчлал; яагаад хэт улаан вэ =======================
   Үндсэн толь: 18 зургаан өнцөгт бериллийн сегмент (тал хоорондоо 1.32 м), нийт 6.5 м; ашиглалтад оруулах үед (2022.02–03) HD 84406 одны 18 тусдаа дүрсийг нэгтгэж фазчилсан (NASA/STScI).
   Дүрс: сегмент бүрийн талбарыг (Гауссын бүрхүүл, FWHM = λ/d) байрлал, поршений фазтай нь нийлбэрлэж |ΣE|²-ийг тооцно (λ = 2 мкм). Фазчилсан N сегментийн оргил ∝ N², фазчлаагүй бол ∝ N.
   Шүүлтүүрийн төв долгионы урт (мкм, ойролцоо): Хаббл ACS F435W 0.43, F606W 0.59, F814W 0.81, WFC3 F125W 1.25, F160W 1.54; Уэбб NIRCam F115W 1.15, F200W 1.99, F277W 2.78, F356W 3.56, F444W 4.42.
   Тоосны бүдгэрэл: A_λ/A_V ≈ (λ/0.55 мкм)^−1.6 (ойрын хэт улаанд; Rieke & Lebofsky 1985-тай ойролцоо: K зурваст 0.11). Лайман-альфа 121.6 нм, Лайманы хязгаар 91.2 нм. */
const JF = [["F435W", 0.433, 0.10, 0], ["F606W", 0.592, 0.22, 0], ["F814W", 0.806, 0.21, 0], ["F125W", 1.25, 0.28, 0], ["F160W", 1.54, 0.27, 0], ["F115W", 1.154, 0.22, 1], ["F200W", 1.99, 0.46, 1], ["F277W", 2.78, 0.67, 1], ["F356W", 3.56, 0.78, 1], ["F444W", 4.42, 1.0, 1]];
function buildJWST(S) {
  const T = S.T, h = S.hw, g = new T.Group(), layers = [], F = 1.33, Rr = F / Math.sqrt(3), pm = new T.Group(), segs = []; pm.position.set(0, 5.1, -0.6); g.add(pm);
  for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) { if (Math.abs(-q - r) > 2 || (q === 0 && r === 0)) continue; const mat = h.M.gold.clone(), m = h.hexMirror(Rr * 0.985, mat), bx = 1.5 * Rr * q, by = F * (r + q / 2); m.rotation.z = PI / 6; m.position.set(bx, by, 0); m.userData.seg = segs.length; m.userData.pick = true; pm.add(m); segs.push({ m, mat, bx, by }); }
  put(pm, h.cyl(3.45, 0.4, h.M.dark, { seg: 6 }), 0, 0, -0.5, PI / 2, 0, 0); put(pm, h.cone(0.42, 1.5, h.M.dark), 0, 0, 0.04, PI / 2, 0, 0);
  put(pm, h.cyl(0.37, 0.06, h.M.gold, { seg: 24 }), 0, 0, 7.14, PI / 2, 0, 0); put(pm, h.cyl(0.42, 0.25, h.M.dark, { seg: 24 }), 0, 0, 7.2, PI / 2, 0, 0);
  for (const a of [[-2.65, -2.9, 0], [2.65, -2.9, 0], [0, 3.45, 0]]) pm.add(strut(S, a, [a[0] * 0.12, a[1] * 0.12, 7.3], 0.05, h.M.dark));
  put(pm, h.box(2.6, 2.3, 1.5, h.M.dark), 0, -1.6, -1.55); put(pm, h.box(2.3, 1.6, 0.06, h.M.white), 0, -0.9, -2.36); for (const sx of [1, -1]) put(pm, h.box(0.06, 1.8, 1.2, h.M.white), sx * 1.36, -1.3, -1.5);
  put(g, h.cyl(0.42, 2.3, h.M.dark, { seg: 20 }), 0, -0.1, -0.9); put(g, h.cyl(0.7, 0.2, h.M.alu, { seg: 20 }), 0, -0.1, -0.9);
  const sh = new T.Shape(); [[-2.6, 10.6], [2.6, 10.6], [7.1, 0], [2.6, -10.6], [-2.6, -10.6], [-7.1, 0]].forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]))); sh.closePath();
  for (let k = 0; k < 5; k++) { const mat = new T.MeshStandardMaterial({ color: new T.Color(k < 2 ? "#c9a3c6" : "#d2d6db"), metalness: 0.55, roughness: 0.38, side: T.DoubleSide }), geo = new T.ShapeGeometry(sh); geo.rotateX(-PI / 2); const m = new T.Mesh(geo, mat), sc = 1 - k * 0.022; m.scale.set(sc, 1, sc); m.position.y = -1.4 + k * 0.32; g.add(m); layers.push(m); }
  put(g, h.cyl(0.09, 14.2, h.M.steel, { seg: 10 }), -7.1, -0.75, 0, 0, 0, -PI / 2); for (const sg of [1, -1]) { put(g, h.box(1.9, 0.3, 8.6, h.M.alu), 0, -1.85, sg * 5.9); put(g, h.cyl(0.07, 1.3, h.M.steel, { seg: 8 }), 0, -1.6, sg * 10.4); }
  put(g, h.box(3.0, 1.5, 3.0, h.M.foil), 0, -3.4, 0); put(g, h.box(3.1, 0.06, 3.1, h.M.alu), 0, -1.92, 0); for (const sx of [1, -1]) put(g, h.box(0.05, 1.2, 2.4, h.M.white), sx * 1.53, -3.25, 0);
  put(g, h.panel(6.2, 2.3, { cols: 8, rows: 2 }), 0, -3.5, -3.3, PI / 2 - 0.35, 0, 0); put(g, h.cyl(0.05, 1.6, h.M.steel, { seg: 8 }), 0, -3.3, -1.5, -PI / 2, 0, 0);
  put(g, h.dish(0.6, 0.2, h.M.white), 0.7, -3.75, 0.9, PI, 0, 0); put(g, h.cyl(0.05, 0.4, h.M.steel, { seg: 8 }), 0.7, -3.75, 0.9); for (const sx of [1, -1]) put(g, h.cyl(0.08, 0.25, h.M.dark, { seg: 12 }), sx * 1.2, -1.9, 1.2, 0.5, 0, 0);
  for (const [x, z] of [[1.4, 1.4], [-1.4, 1.4], [1.4, -1.4], [-1.4, -1.4]]) put(g, h.nozzle(0.02, 0.07, 0.16), x, -3.4, z); put(g, h.box(1.6, 0.03, 2.2, h.M.silver), 0, -1.3, -11.6, 0.55, 0, 0);
  return { g, layers, pm, segs };
}
MODES.m08 = { title: "Жеймс Уэбб дурангийн судалгаа", scene: { unit: 1, hardware: true, sky: { mw: 0.7 }, fly: { max: 30 }, far: 9000, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R0 = S.V.root, NS = 18, LAMN = 2000, KF = TAU * 4.848e-6 / 2e-6, SA = 0.188, PXS = 0.025, NP = 160;
  const sunD = new T.Vector3(-0.3, -0.86, -0.42).normalize(); S.sun.fixed.copy(sunD); { const dl = findSun(S); if (dl) { const fix = () => { const len = Math.max(10, dl.position.distanceTo(dl.target.position)); dl.position.copy(dl.target.position).addScaledVector(sunD, len); }; S.onRender(fix); S.anim(fix); fix(); } }
  S.star({ k: "sun", n: "Нар", r: 3600 * 0.00465 * 1.6, pos: [sunD.x * 3600, sunD.y * 3600, sunD.z * 3600], light: false, nav: false, pick: false, gain: 2.0, spots: 0, corona: { size: 7, k: 0.4, rays: 0.5 } });
  { const f = new T.DirectionalLight(0xc4d4ff, 0.55); f.position.set(8, 10, 16); S.V.scene.add(f); S.onDispose(() => S.V.scene.remove(f)); }
  S.planet("earth", { r: 13, pos: [sunD.x * 3000 + 420, sunD.y * 3000 + 60, sunD.z * 3000 - 250], nav: false, n: "Дэлхий (1.5 сая км)" }); S.planet("moon", { r: 3.5, pos: [sunD.x * 3000 + 520, sunD.y * 3000 + 95, sunD.z * 3000 - 300], nav: false, pick: false, n: "Сар" });
  const tel = buildJWST(S), q0 = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, -1, 0), sunD); tel.g.quaternion.copy(q0); R0.add(tel.g); S.target({ k: "jwst", n: "Жеймс Уэбб дуран", pos: [0, 3, 0], r: 9 });
  const bore = new T.Vector3(0, 0, 1).applyQuaternion(q0), pic = S.picture("img_carina", { size: 1500, pos: [bore.x * 2800, bore.y * 2800 + 250, bore.z * 2800], opacity: 0.85, parent: R0 }), picP = new T.Vector3(bore.x * 2800, bore.y * 2800 + 700, bore.z * 2800); S.mark(() => picP, "Уэббийн хэт улаан зураг: Карина мананцар", { color: "#fdba74" });
  const rays = rayPool(S, tel.pm, 40, 0.018), va = new T.Vector3(), vb = new T.Vector3(), eye = eyeCard(S, 224, 200), tx = new Float32Array(NS), ty = new Float32Array(NS), pz = new Float32Array(NS), I = new Float32Array(NP * NP), em0 = new T.Color(0x000000), em1 = new T.Color(0x5a3a00);
  let sel = 0, dirty = 0, nRec = 0, st = { peak: 0, fwhm: 0, nok: 0 }, anim = null, queue = [], infoH = "", done = new Set();
  const isP = () => X.p.exp !== "ir", ok = (i) => Math.hypot(tx[i], ty[i]) < 0.05 && Math.abs(pz[i]) < 45, zr = () => clamp(+X.p.z || 0, 0, 25), av = () => clamp(+X.p.av || 0, 0, 60);
  function seed() { const rnd = SP.rng(84406); for (let i = 0; i < NS; i++) { const a = rnd() * TAU, r = 0.55 + rnd() * 1.0; tx[i] = +(Math.cos(a) * r).toFixed(2); ty[i] = +(Math.sin(a) * r).toFixed(2); pz[i] = Math.round((rnd() * 2 - 1) * 1200 / 5) * 5; } }
  function pose() {
    rays.clear(); tel.segs.forEach((s, i) => { s.m.rotation.set(-ty[i] * 0.07, tx[i] * 0.07, PI / 6); s.m.position.set(s.bx, s.by, pz[i] / 1500 * 0.1); s.mat.emissive.copy(i === sel && isP() ? em1 : em0);
      const c = i === sel ? "#ffffff" : ok(i) ? "#4ade80" : "#f59e0b"; rays.seg(va.set(s.bx, s.by, 0.06), vb.set(tx[i] * 0.42, ty[i] * 0.42, 7.1), c); rays.seg(va.set(tx[i] * 0.42, ty[i] * 0.42, 7.1), vb.set(tx[i] * 0.2, ty[i] * 0.2, 0.3), c); }); rays.done();
  }
  function image() {   // NIRCam-ын 2 мкм-ийн зураг: I(x) = |Σ_k A(x − o_k)·exp(i(φ_k + 2π c_k·x/λ))|²
    const ph = new Float32Array(NS); for (let k = 0; k < NS; k++) ph[k] = TAU * 2 * pz[k] / LAMN; let mx = 0; const h2 = NP / 2, s2 = 2 * SA * SA;
    for (let y = 0; y < NP; y++) { const ya = -(y - h2) * PXS; for (let x = 0; x < NP; x++) { const xa = (x - h2) * PXS; let re = 0, im = 0;
        for (let k = 0; k < NS; k++) { const dx = xa - tx[k], dy = ya - ty[k], e = (dx * dx + dy * dy) / s2; if (e > 7) continue; const a = Math.exp(-e), p = ph[k] + KF * (tel.segs[k].bx * xa + tel.segs[k].by * ya); re += a * Math.cos(p); im += a * Math.sin(p); }
        const v = re * re + im * im; I[y * NP + x] = v; if (v > mx) mx = v; } }
    const I0 = I[h2 * NP + h2]; let cnt = 0; for (let y = h2 - 24; y <= h2 + 24; y++) for (let x = h2 - 24; x <= h2 + 24; x++) if (I[y * NP + x] > I0 / 2) cnt++; let nok = 0; for (let i = 0; i < NS; i++) if (ok(i)) nok++;
    st = { peak: I0 / (NS * NS) * 100, fwhm: 2 * Math.sqrt(cnt / PI) * PXS, nok, mx };
  }
  const band = (f, z, a) => { let s = 0; for (let i = 0; i < 7; i++) { const lam = f[1] + (i / 6 - 0.5) * f[2], rest = lam / (1 + z), t = rest < 0.0912 ? 0 : rest < 0.1216 ? clamp(1 - z / 5.5, 0, 1) * 0.9 : rest > 0.4 ? 1.25 : 1; s += t * Math.pow(10, -0.4 * a * Math.pow(lam / 0.55, lam > 0.55 ? -1.6 : -1.1)); } return s / 7; };
  function draw() {
    const cx = eye.cx, W = eye.w, H = eye.h;
    if (isP()) { const im = cx.createImageData(NP, NP), d = im.data, g = 1 / Math.max(st.mx, 1e-9); for (let i = 0; i < NP * NP; i++) { const v = Math.pow(I[i] * g, 0.42), o = i * 4; d[o] = 255 * Math.min(1, v * 1.6); d[o + 1] = 255 * Math.min(1, v * v * 1.25); d[o + 2] = 255 * Math.pow(v, 4); d[o + 3] = 255; }
      cx.fillStyle = "#000"; cx.fillRect(0, 0, W, H); const tc = document.createElement("canvas"); tc.width = tc.height = NP; tc.getContext("2d").putImageData(im, 0, 0); cx.imageSmoothingEnabled = true; cx.drawImage(tc, (W - H) / 2, 0, H, H);
      const sx = (W - H) / 2 + (tx[sel] / PXS + NP / 2) * H / NP, sy = (-ty[sel] / PXS + NP / 2) * H / NP; cx.strokeStyle = "#7dd3fc"; cx.lineWidth = 1.2; cx.beginPath(); cx.arc(sx, sy, 9, 0, TAU); cx.stroke(); cx.strokeStyle = "rgba(255,255,255,.35)"; cx.beginPath(); cx.moveTo(W / 2 - 6, H / 2); cx.lineTo(W / 2 + 6, H / 2); cx.moveTo(W / 2, H / 2 - 6); cx.lineTo(W / 2, H / 2 + 6); cx.stroke();
      cx.fillStyle = "#e2e8f0"; cx.font = "10px sans-serif"; cx.fillText("2 мкм · талбай 4″", 6, 12); return; }
    cx.fillStyle = "#0b1020"; cx.fillRect(0, 0, W, H); const z = zr(), a = av(), X0 = 14, X1 = W - 8, Y0 = H - 30, Y1 = 22, lx = (l) => X0 + (Math.log(l / 0.3) / Math.log(5.6 / 0.3)) * (X1 - X0);
    for (const f of JF) { const v = band(f, z, a), x0 = lx(f[1] - f[2] / 2), x1 = lx(f[1] + f[2] / 2), hh = Math.min(1.25, v) / 1.25 * (Y0 - Y1) * 0.82; cx.fillStyle = f[3] ? "rgba(251,191,36,.28)" : "rgba(96,165,250,.28)"; cx.fillRect(x0, Y1, x1 - x0, Y0 - Y1); cx.fillStyle = v > 0.05 ? (f[3] ? "#fbbf24" : "#60a5fa") : "#475569"; cx.fillRect(x0 + 1, Y0 - Math.max(2, hh), x1 - x0 - 2, Math.max(2, hh)); }
    cx.strokeStyle = "#f8fafc"; cx.lineWidth = 1.3; cx.beginPath(); for (let i = 0; i <= 200; i++) { const lam = 0.3 * Math.pow(5.6 / 0.3, i / 200), v = band([0, lam, 0.001], z, a), y = Y0 - Math.min(1.25, v) / 1.25 * (Y0 - Y1) * 0.82; if (i) cx.lineTo(lx(lam), y); else cx.moveTo(lx(lam), y); } cx.stroke();
    const lb = 0.1216 * (1 + z); if (lb < 5.6) { cx.strokeStyle = "#f472b6"; cx.setLineDash([3, 3]); cx.beginPath(); cx.moveTo(lx(lb), Y1 - 6); cx.lineTo(lx(lb), Y0); cx.stroke(); cx.setLineDash([]); }
    cx.fillStyle = "#cbd5e1"; cx.font = "10px sans-serif"; for (const t of [0.5, 1, 2, 3, 5]) cx.fillText(String(t), lx(t) - 4, Y0 + 12); cx.fillText("долгионы урт, мкм", W / 2 - 40, H - 4); cx.fillStyle = "#60a5fa"; cx.fillText("Хаббл", 16, 12); cx.fillStyle = "#fbbf24"; cx.fillText("Уэбб", 62, 12); cx.fillStyle = "#f472b6"; cx.fillText("Lyα", Math.min(W - 26, lx(Math.min(lb, 5.4)) + 3), Y1 + 4);
  }
  function card() { const head = isP() ? "<h5>Одны дүрс: HD 84406</h5><small>Сегмент " + (sel + 1) + " (цэнхэр тойрог) · зэрэгцсэн ба фазчилсан: <b>" + st.nok + " / 18</b> · төвийн гэрэлтэлт: <b>" + (st.peak < 1 ? st.peak.toFixed(2) : f1(st.peak)) + " %</b> (төгс дүрсийн)</small>" : "<h5>Галактикийн спектр ба шүүлтүүрүүд</h5><small>z = " + f1(zr()) + " · λ(Lyα) = " + f2(0.1216 * (1 + zr())) + " мкм · A<sub>V</sub> = " + av() + "</small>"; eye.show(head + (infoH ? "<small>" + infoH + "</small>" : "")); draw(); }
  function refresh() { pose(); if (isP()) image(); card(); }
  function sync() { X.setParam("seg", sel + 1); X.setParam("tx", +tx[sel].toFixed(2)); X.setParam("ty", +ty[sel].toFixed(2)); X.setParam("p", Math.round(pz[sel])); }
  function cfg() { X.chartCfg(isP() ? { x: "Зэрэгцэж фазчилсан сегмент", y: "Төвийн гэрэлтэлт, % (төгсийн)", lines: [] } : { x: "Улаан шилжилт z", y: "Лайман-альфа завсрын λ, мкм", lines: [{ y: 1.7, n: "Хабблын хязгаар 1.7 мкм", c: "#60a5fa" }, { y: 5, n: "NIRCam 5 мкм", c: "#fbbf24" }] }); X.plotClear(); done.clear(); if (isP()) { X.plotSet(1, Array.from({ length: 19 }, (_, n) => [n, +((n / 18) ** 2 * 100).toFixed(2)])); X.plotSet(2, Array.from({ length: 19 }, (_, n) => [n, +(n / 324 * 100).toFixed(2)])); } }
  function view(sec = 0) { const p = new T.Vector3(7.5, 10.5, 16.5).applyQuaternion(q0), t = new T.Vector3(0.6, 4.4, 0.8).applyQuaternion(q0); S.view({ pos: [p.x, p.y, p.z], target: [t.x, t.y, t.z] }, sec); }
  pickInfo(S, (q) => { if (q.userData.seg != null) { sel = q.userData.seg; sync(); refresh(); X.step(0); } });
  S.clock.text = () => "Нар–Дэлхийн L2 цэг · Дэлхийгээс 1.5 сая км";
  return {
    goal: "Уэббийн 6.5 м-ийн толь пуужинд багтахгүй тул <b>18 сегмент</b> болгон эвхэж хөөргөсөн. Сансарт дэлгэгдсэний дараа сегмент бүр өөр тийш харж, нэг од 18 бүдэг толбо болж харагдсан. Сегментүүдийг <b>зэрэгцүүлж, нанометрийн нарийвчлалтай фазчилж</b> нэг толь болгох ажлыг өөрөө хийж, дүрсийн төвийн гэрэлтэлт сегментийн тооны <b>квадратаар</b> өсөхийг хэмжинэ. Мөн яагаад хэт улаанд харах ёстойг улаан шилжилт, тоосны бүдгэрлээр шалгана.",
    kit: ["Жеймс Уэбб дуран L2 цэгт: 18 алтадсан бериллийн сегмент, хоёрдогч толь, 5 давхар нарны хаалт", "Сегмент бүрийн хазайлт (2 тэнхлэг) ба поршений (нм) удирдлага — сегмент дээр дарж сонгоно", "NIRCam-ын 2 мкм-ийн зураг (интерференцийн тооцоо), оргил, FWHM хэмжигч", "Хаббл ба Уэббийн шүүлтүүрүүд (0.4–5 мкм), улаан шилжилт ба тоосны гулсуур"],
    theory: "<b>Зэрэгцүүлэлт.</b> Сегмент θ өнцгөөр хазайвал түүний дүрс фокусын хавтгайд шилжинэ. Бүх дүрсийг нэг цэгт давхарлахад (stacking) гэрэл нэмэгдэх боловч дүрсийн өргөн нэг сегментийнхээрээ (λ/d, d = 1.32 м → 0.31″) үлдэнэ.<br><b>Фазчлал.</b> Сегментүүдийн өндрийн зөрүү (поршень) p нь долгионы фронтод 2p замын зөрүү үүсгэнэ. Бүх |2p| ≪ λ болоход сегментүүдийн долгион <b>когерентээр</b> нэмэгдэж, дүрс 6.5 м толины хязгаар <b>λ/D = 0.063″</b> хүртэл нарийсна. N сегментийн оргил гэрэлтэлт: фазчилсан бол <b>∝ N²</b>, фазчлаагүй бол ∝ N — 18 сегментэд 18 дахин ялгаа. λ = 2 мкм-д p-г ±50 нм-ээс бага байлгах хэрэгтэй (үсний 1/1000).<br><b>Яагаад хэт улаан?</b> Орчлон тэлэхэд гэрлийн долгион (1 + z) дахин сунана. Эртний галактикийн гэрэл Лайман-альфа (121.6 нм)-аас богино долгионд устөрөгчид шингэдэг тул ажиглагдах завсар <b>λ = 0.1216·(1 + z) мкм</b>: z = 13-т 1.7 мкм болж Хабблын хамгийн улаан шүүлтүүрээс гарна. Тоосны бүдгэрэл A<sub>λ</sub> ≈ A<sub>V</sub>(λ/0.55)<sup>−1.6</sup> — 4 мкм-д харагдах гэрлийнхээс 25 дахин бага тул Уэбб тоосны цаадах одыг харна.<br><b>L2.</b> Нар, Дэлхийн таталцал ба төвөөс зугтах хүч тэнцэх цэг: r ≈ a·(M<sub>Д</sub>/3M<sub>Н</sub>)<sup>1/3</sup> ≈ 1.5 сая км. Тэнд Нар, Дэлхий, Сар үргэлж нэг талд байх тул нэг хаалт гурвуулангийн дулааныг хална.",
    safety: "Сегментийн дүрсийг Гауссын бүрхүүлээр ойролцоолсон (жинхэнэ зургаан өнцөгт нүхний туяа, хоёрдогч толины тулгуурын сүүдэр байхгүй); нэг долгионы урт (2 мкм). Эхний тархалтыг ±1.5″-т багтаасан (бодитоор хэдэн нуман минут байсан). Сегментийн хазайлт, шилжилтийг 3D загварт олон дахин томруулсан. Бодит ажилд сегмент бүр 7 хөдөлгүүртэй (муруйлт хүртэл), фазчлалыг тархсан спектрээр хийсэн — энд 3 чөлөөний зэрэг. Галактикийн спектр — хавтгай, Лайманы завсартай хялбар загвар; шүүлтүүрийн зурвас ойролцоо. Нарны хаалтын дулааны туршилтыг «Сансрын дуран» лабораториос үз.",
    steps: ["Толины сегмент дээр дарж сонго (эсвэл «Дараагийн сегмент»): зурагт түүний толбо цэнхэр тойрогтой.", "Хазайлт X, Y гулсуураар толбыг төвийн загалмай руу аваач, поршенийг 0 орчим болго — эсвэл «Сонгосныг зэрэгцүүлэх» дар.", "2–3 сегмент зэрэгцүүлэх тутамд «Хэмжиж бүртгэх» дар: оргил гэрэлтэлт N²-ийн муруйг дагаж байна уу?", "Нэг сегментийн поршенийг 500 нм (λ/4) болгож дүрс хэрхэн эвдрэхийг үз; «Үлдсэнийг автоматаар» дарж дуусга.", "Туршилтыг «Яагаад хэт улаан вэ» болгож z-г 2, 7, 11, 14 болгон аль шүүлтүүрт галактик «алга болох»-ыг бүртгэ; A_V-г 20 болгож тоосны нөлөөг шалга."],
    params: [
      { k: "exp", n: "Туршилт", opts: [["ph", "Толины зэрэгцүүлэлт, фазчлал"], ["ir", "Яагаад хэт улаан вэ"]], v: "ph" },
      { k: "seg", n: "Сегмент №", u: "", min: 1, max: 18, step: 1, v: 1 },
      { k: "tx", n: "Хазайлт X (дүрсийн шилжилт)", u: "″", min: -1.8, max: 1.8, step: 0.01, v: 0 },
      { k: "ty", n: "Хазайлт Y (дүрсийн шилжилт)", u: "″", min: -1.8, max: 1.8, step: 0.01, v: 0 },
      { k: "p", n: "Поршень (өндрийн зөрүү)", u: "нм", min: -1500, max: 1500, step: 5, v: 0 },
      { k: "z", n: "Улаан шилжилт z (хэт улаан туршилт)", u: "", min: 0, max: 20, step: 0.1, v: 7 },
      { k: "av", n: "Тоосны бүдгэрэл A_V", u: "маг", min: 0, max: 40, step: 1, v: 0 },
    ],
    actions: [{ k: "rec", n: "Хэмжиж бүртгэх", pri: true, icon: "plus" }, { k: "one", n: "Сонгосныг зэрэгцүүлэх", icon: "check" }, { k: "next", n: "Дараагийн сегмент", icon: "arrow" }, { k: "all", n: "Үлдсэнийг автоматаар", icon: "play" }],
    chart: { x: "Зэрэгцэж фазчилсан сегмент", y: "Төвийн гэрэлтэлт, % (төгсийн)", type: "scatter", series: [{ n: "Хэмжилт", c: "#e11d48" }, { n: "Фазчилсан: N²", c: "#2563eb" }, { n: "Фазчлаагүй: N", c: "#94a3b8" }] },
    cols: ["Объект", "Хазайлт · λ(Lyα)", "Поршень · Хаббл F160W", "Бэлэн сегмент · Уэбб F444W", "Төвийн гэрэлтэлт, % · анх илрэх", "FWHM · дүгнэлт"],
    reset() { nRec = 0; sel = 0; anim = null; queue = []; infoH = ""; seed(); cfg(); sync(); refresh(); view(0); },
    onParam(k, v) { if (k === "exp") { cfg(); refresh(); return; } if (k === "seg") { sel = clamp(Math.round(+v) - 1, 0, NS - 1); sync(); refresh(); X.step(0); return; }
      if (k === "tx") tx[sel] = +v; else if (k === "ty") ty[sel] = +v; else if (k === "p") pz[sel] = +v; if (k === "tx" || k === "ty" || k === "p") { pose(); dirty = 0.12; X.step(1); } else card(); },
    onAction(k) {
      if (k === "next") { sel = (sel + 1) % NS; sync(); refresh(); return; }
      if (k === "one") { if (!anim) anim = { i: sel, t: 0, x: tx[sel], y: ty[sel], p: pz[sel] }; X.step(1); return; }
      if (k === "all") { queue = []; for (let i = 0; i < NS; i++) if (!ok(i)) queue.push(i); if (!queue.length) X.note("Бүх сегмент зэрэгцсэн байна."); X.step(3); return; }
      if (isP()) { image(); const id = st.nok + "/" + st.peak.toFixed(2); if (done.has(id)) { X.note("Төлөв өөрчлөгдөөгүй — өөр сегмент зэрэгцүүлээд дахин бүртгэ."); return; } done.add(id);
        X.row(["Сегмент " + (sel + 1), f2(Math.hypot(tx[sel], ty[sel])) + "″", Math.round(pz[sel]) + " нм", st.nok + " / 18", +(st.peak < 1 ? st.peak.toFixed(2) : st.peak.toFixed(1)), st.fwhm.toFixed(3) + "″"]); X.plot(0, st.nok, +st.peak.toFixed(2)); nRec++; X.step(2);
        if (st.nok >= 18) X.result("<b>18 сегмент нэг толь боллоо.</b> Оргил гэрэлтэлт төгс дүрсийн " + f1(st.peak) + " %, дүрсийн өргөн " + st.fwhm.toFixed(3) + "″ — 6.5 м толины дифракцийн хязгаар λ/D = 0.063″ (2 мкм). Зөвхөн давхарласан (фазчлаагүй) бол оргил ≈ 1/18 буюу 5.6 %, өргөн нь нэг сегментийн 0.31″ хэвээр байх байв: фазчлал гэрэлтэлтийг 18, нягтралыг 5 дахин сайжруулна. 2022 оны 3-р сард Уэбб ингэж фазчлагдаж, дүрсийн чанар төслийн шаардлагаас давсан.");
        else if (nRec >= 4) X.result("Одоогоор " + st.nok + " сегмент бэлэн, оргил " + (st.peak < 1 ? st.peak.toFixed(2) : f1(st.peak)) + " %. Графикийн улаан цэгүүд цэнхэр N² муруйг дагаж байвал сегментүүд когерентээр нэмэгдэж байна гэсэн үг. Бүх 18-ыг дуусга.");
      } else { const z = zr(), a = av(), id = z + "/" + a; if (done.has(id)) { X.note("Энэ тохиргоо бүртгэгдсэн — z эсвэл A_V-г өөрчил."); return; } done.add(id); const vals = JF.map((f) => band(f, z, a)), hSee = vals.slice(0, 5).some((v) => v > 0.05), wSee = vals.slice(5).some((v) => v > 0.05), first = JF.filter((f, i) => vals[i] > 0.05).sort((p, q) => p[1] - q[1])[0];
        X.row(["z = " + f1(z) + ", A_V = " + a, f2(0.1216 * (1 + z)) + " мкм", Math.round(Math.min(1, vals[4]) * 100) + " %", Math.round(Math.min(1, vals[9]) * 100) + " %", first ? first[0] + " (" + (first[3] ? "Уэбб" : "Хаббл") + ")" : "аль нь ч биш", (hSee ? "Хаббл харна" : "Хаббл харахгүй") + " · " + (wSee ? "Уэбб харна" : "Уэбб харахгүй")]); X.plot(0, z, +(0.1216 * (1 + z)).toFixed(3)); nRec++; X.step(4);
        if ([...done].length >= 4) X.result("Лайман-альфа завсар λ = 0.1216·(1 + z) мкм шулуунаар өснө: z ≈ 6-д 0.85 мкм (харагдах гэрлээс гарна), z ≈ 13-т 1.7 мкм — <b>Хабблын хязгаар</b> (Хабблын дээд амжилт GN-z11, z ≈ 10.6). Уэббийн NIRCam 5 мкм хүртэл хардаг тул z ≈ 14 (JADES-GS-z14-0, Их тэсрэлтээс ≈ 300 сая жилийн дараа) ба түүнээс цааш галактикийг илрүүлнэ. Тоос: A_V = 20 үед харагдах гэрлийн 10⁻⁸ нь л нэвтэрнэ, харин 4.4 мкм-д ≈ 50 % — од төрж буй үүлний дотор талыг Уэбб харж чадна."); }
    },
    tick(dt) {
      if (!anim && queue.length) { const i = queue.shift(); sel = i; anim = { i, t: 0, x: tx[i], y: ty[i], p: pz[i], fast: true }; sync(); }
      if (anim) { anim.t += dt / (anim.fast ? 0.22 : 0.9); const u = Math.min(1, anim.t), e = 1 - (1 - u) * (1 - u), i = anim.i; tx[i] = anim.x * (1 - e); ty[i] = anim.y * (1 - e); pz[i] = anim.p * (1 - Math.min(1, e * 1.0)); if (u >= 1) { tx[i] = ty[i] = pz[i] = 0; anim = null; sync(); refresh(); if (!queue.length) dirty = 0.01; } else { pose(); dirty = Math.max(dirty, 0.08); } }
      if (dirty > 0 && (dirty -= dt) <= 0) { dirty = 0; if (isP()) image(); card(); }
    },
    read() { if (isP()) return [["Сонгосон сегмент", sel + 1], ["Дүрсийн шилжилт", f2(Math.hypot(tx[sel], ty[sel])), "″"], ["Поршень", Math.round(pz[sel]), "нм"], ["Бэлэн сегмент", st.nok + " / 18"], ["Төвийн гэрэлтэлт", st.peak < 1 ? st.peak.toFixed(2) : f1(st.peak), "%"], ["FWHM", st.fwhm.toFixed(3), "″"]];
      const z = zr(), a = av(); return [["Улаан шилжилт z", f1(z)], ["λ(Lyα) ажиглагдах", f2(0.1216 * (1 + z)), "мкм"], ["Хаббл F160W", Math.round(Math.min(1, band(JF[4], z, a)) * 100), "%"], ["Уэбб F444W", Math.round(Math.min(1, band(JF[9], z, a)) * 100), "%"], ["Нэвтрэлт 0.55 мкм-д", fmt.sci(Math.pow(10, -0.4 * a), 2)], ["L2 хүртэл", "1.50", "сая км"]]; },
    busy: () => !!anim || queue.length > 0,
    snap: () => ({ n: nRec, tx: Array.from(tx), ty: Array.from(ty), pz: Array.from(pz), sel }),
    load(s) { if (Array.isArray(s.tx) && s.tx.length === NS && Array.isArray(s.ty) && Array.isArray(s.pz)) for (let i = 0; i < NS; i++) { if (Number.isFinite(s.tx[i])) tx[i] = clamp(s.tx[i], -2, 2); if (Number.isFinite(s.ty[i])) ty[i] = clamp(s.ty[i], -2, 2); if (Number.isFinite(s.pz[i])) pz[i] = clamp(s.pz[i], -1500, 1500); } if (Number.isFinite(s.sel)) sel = clamp(Math.round(s.sel), 0, NS - 1); refresh(); },
  };
} };

L.sim("ahi", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
