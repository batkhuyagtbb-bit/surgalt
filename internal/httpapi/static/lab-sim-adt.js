/* surgalt.mn — сансар судлалын хөдөлгүүр «adt»: «Одон орны тооцоолол ба өгөгдөл» салбарын эхний 8 лаборатори (astrodata-1 … astrodata-8). Kit: lab-sim-spk.js (SGSpace).
   Сэдэв нь тооцоолол боловч горим бүр нь дотуур нь нисэж болох 3D үзэгдэл бөгөөд тооцоог тэр үзэгдэлд хэмжиж хийнэ:
     m01 — Одны координат тооцоолох: шөнийн талд экваторын суурьт дурангийн хуваарьт тойргоос t, δ уншиж α = LST − t-г олоод каталогтой тулгана; (h, A), (λ, β) руу тоон хөрвүүлэлт
     m02 — Экваторын систем: гаднаас харсан тэнгэрийн бөмбөрцөг, дотор нь эргэх Дэлхий; цагийн өнцөг t өсөж α, δ тогтмол үлдэхийг хэмжинэ; прецесс — туйл 26 000 жилд тойрог зурна
     m03 — Эклиптикийн систем: Нарны жилийн зам, гаригууд эклиптикийг дагах нь; λ, β хэмжиж δ☉(λ) синусоидоос хазайлт ε = 23.44°-ыг гаргана
     m04 — Азимут ба өндөр: теодолитоор одны (A, h)-г шөнийн турш хэмжинэ; одны мөр, үл жаргах од, Алтан гадасны өндөр = өргөрөг; туйлаас экватор хүртэл өргөрөг солино
     m05 — Одны газрын зураг: бөмбөрцгөөс хавтгайд проекцлох (стереограф, тэнцүү зайт, гномон, ортограф); гажилтыг бөмбөрцөг дээрх жинхэнэ өнцөгтэй тулган хэмжинэ; планисфер
     m06 — Одны зай: Дэлхийн тойрог замаас жилийн параллаксыг дурангийн талбайд хэмжиж d = 1/p; алсын одод зайн модуль; одод руу жинхэнэ 3D байрлалаар нь нисэх
     m07 — Гэрлийн жил ба парсек: гэрлийн импульс илгээж хугацааг хэмжих (гаригаас од хүртэл), 1 а.н. 1″-ээр харагдах зайг зондоор хайж парсекийг тодорхойлох
     m08 — Гаригийн тойрог зам: Кеплерийн гурвалжлалын аргаар (нэг эргэлтийн зайтай хос ажиглалт) гаригийн байрлалыг олж эллипс тааруулан a, e, ϖ; эсрэг зогсолтыг урьдчилан тооцож эфемеридтэй тулгана
   Өгөгдөл: од — Yale BSC5 (kit starData, J2000); гариг — JPL «Approximate Positions of the Planets» (kit elementsAt); оддын зай, гэрэлтэлт — SGSpace.STARS.
   Ойролцоо (ой санамжаас) утгууд: Проксима, Барнардын од, 61 Хун A-ийн координат ба 61 Хун A-ийн d, V, T, L, R; болометрийн засвар BC(T); прецессийг эклиптикийн
   туйлыг тойрсон жигд эргэлтээр (50.29″/жил, ε тогтмол) загварчилсан. Томьёо: J. Meeus «Astronomical Algorithms» (1998) 13, 21, 30-р бүлэг. */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { B, C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const MODES = {};

/*#MATH0 — цэвэр тооцоо (node дээр тусад нь шалгасан) */
const PI = Math.PI, H2R = PI / 12, R2H = 12 / PI, EPS = 23.4392911 * PI / 180, ASEC = PI / 648000, PREC = 50.2882 * ASEC; // ерөнхий прецесс ″/жил (IAU 2006, J2000)
const sin = Math.sin, cos = Math.cos, lg = Math.log10;
const mod = (x, m) => ((x % m) + m) % m, wrapPi = (x) => mod(x + PI, 2 * PI) - PI;
// экватор (α, δ) → хэвтээ: alt, az (хойдоос зүүн тийш), H (цагийн өнцөг)
function eq2hor(ra, dec, lat, lst, o) { const H = lst - ra, sd = sin(dec), cd = cos(dec), sl = sin(lat), cl = cos(lat); o.alt = Math.asin(clamp(sl * sd + cl * cd * cos(H), -1, 1)); o.az = mod(Math.atan2(-cd * sin(H), cl * sd - sl * cd * cos(H)), 2 * PI); o.H = wrapPi(H); return o; }
function hor2eq(alt, az, lat, lst, o) { const sa = sin(alt), ca = cos(alt), sl = sin(lat), cl = cos(lat); o.dec = Math.asin(clamp(sa * sl + ca * cl * cos(az), -1, 1)); const H = Math.atan2(-ca * sin(az), cl * sa - sl * ca * cos(az)); o.H = H; o.ra = mod(lst - H, 2 * PI); return o; }
// экватор ↔ эклиптик (ε — хазайлт)
function eq2ecl(ra, dec, o, e = EPS) { o.lon = mod(Math.atan2(sin(ra) * cos(e) + Math.tan(dec) * sin(e), cos(ra)), 2 * PI); o.lat = Math.asin(clamp(sin(dec) * cos(e) - cos(dec) * sin(e) * sin(ra), -1, 1)); return o; }
function ecl2eq(lon, lat, o, e = EPS) { o.ra = mod(Math.atan2(sin(lon) * cos(e) - Math.tan(lat) * sin(e), cos(lon)), 2 * PI); o.dec = Math.asin(clamp(sin(lat) * cos(e) + cos(lat) * sin(e) * sin(lon), -1, 1)); return o; }
// прецесс (хялбар): эклиптикийн туйлыг тойрсон жигд эргэлт — yrs жилийн дараах эриний (α, δ)
function precess(ra, dec, yrs, o) { eq2ecl(ra, dec, o); return ecl2eq(o.lon + PREC * yrs, o.lat, o); }
function angSep(ra1, de1, ra2, de2) { const c = sin(de1) * sin(de2) + cos(de1) * cos(de2) * cos(ra1 - ra2); return Math.acos(clamp(c, -1, 1)); }
// геоцентр эклиптик чиглэл (J2000): key = "sun" | гаригийн түлхүүр | "moon" → {lon, lat, d (а.н.)}
function geoEcl(key, jd, o) {
  let x, y, z;
  if (key === "moon") { const m = SP.moonGeo(jd); x = m[0]; y = m[1]; z = m[2]; const d = Math.hypot(x, y, z); o.d = d / 149597870.7; }
  else { const e = SP.helio("earth", jd), p = key === "sun" ? [0, 0, 0] : SP.helio(key, jd); x = p[0] - e[0]; y = p[1] - e[1]; z = p[2] - e[2]; o.d = Math.hypot(x, y, z); }
  o.lon = mod(Math.atan2(y, x), 2 * PI); o.lat = Math.atan2(z, Math.hypot(x, y)); return o;
}
// жилийн параллаксын хүчин зүйл: одны (λ, β), Дэлхийн нар төвт байрлал E (а.н., эклиптик) → (fx, fy): шилжилт = p·(fx, fy); x — λ өсөх зүг, y — β өсөх зүг
function parFactor(lon, lat, E, o) { o.fx = -(-sin(lon) * E[0] + cos(lon) * E[1]); o.fy = -(-sin(lat) * cos(lon) * E[0] - sin(lat) * sin(lon) * E[1] + cos(lat) * E[2]); return o; }
// хавтгайд хоёр харааны шугамын огтлолцол: P = E1 + s·u1 = E2 + t·u2 (u = (cos λ, sin λ)) → {x, y, ang (шугамуудын хоорондох өнцөг)} | null
function sightX(e1, l1, e2, l2) { const ax = cos(l1), ay = sin(l1), bx = cos(l2), by = sin(l2), det = ax * (-by) + bx * ay; if (Math.abs(det) < 1e-6) return null; const dx = e2[0] - e1[0], dy = e2[1] - e1[1], s = (dx * (-by) + bx * dy) / det; return { x: e1[0] + s * ax, y: e1[1] + s * ay, ang: Math.asin(Math.min(1, Math.abs(det))), s }; }
// эллипс тааруулах (фокус нь эх дээр): 1/r = A + B cos l + C sin l → {a, e, lp (перигелийн уртраг)} | null
function fitEllipse(pts) {
  let s11 = 0, s12 = 0, s13 = 0, s22 = 0, s23 = 0, s33 = 0, b1 = 0, b2 = 0, b3 = 0;
  for (const p of pts) { const c = cos(p.l), s = sin(p.l), y = 1 / p.r; s11 += 1; s12 += c; s13 += s; s22 += c * c; s23 += c * s; s33 += s * s; b1 += y; b2 += y * c; b3 += y * s; }
  const det = s11 * (s22 * s33 - s23 * s23) - s12 * (s12 * s33 - s23 * s13) + s13 * (s12 * s23 - s22 * s13); if (Math.abs(det) < 1e-9) return null;
  const A = (b1 * (s22 * s33 - s23 * s23) - s12 * (b2 * s33 - s23 * b3) + s13 * (b2 * s23 - s22 * b3)) / det, Bc = (s11 * (b2 * s33 - s23 * b3) - b1 * (s12 * s33 - s23 * s13) + s13 * (s12 * b3 - b2 * s13)) / det,
    Cc = (s11 * (s22 * b3 - b2 * s23) - s12 * (s12 * b3 - b2 * s13) + b1 * (s12 * s23 - s22 * s13)) / det;
  if (!(A > 0)) return null; const e = Math.hypot(Bc, Cc) / A; if (!(e < 0.95)) return null; return { a: 1 / A / (1 - e * e), e, lp: mod(Math.atan2(Cc, Bc), 2 * PI) };
}
// Кеплерийн тэгшитгэлийн Ньютоны давталт (алхам бүрийг харуулахад): → [E0, E1, …]
function keplerSteps(M, e, n = 5) { M = wrapPi(M); const out = [M]; let E = M; for (let i = 0; i < n; i++) { E -= (E - e * sin(E) - M) / (1 - e * cos(E)); out.push(E); } return out; }
// болометрийн засвар BC(T) — ойролцоо хүснэгт (Flower 1996-ийн муруйг тоймлосон); M_V = M_bol − BC
const BCT = [[2600, -4.2], [3000, -3.0], [3300, -2.2], [3600, -1.6], [4000, -1.0], [4500, -0.55], [5000, -0.3], [5800, -0.08], [6500, -0.02], [7500, -0.02], [8500, -0.12], [10000, -0.36], [12000, -0.78], [15000, -1.3], [20000, -2.0], [25000, -2.5], [40000, -3.8]];
function bcOf(Tk) { if (Tk <= BCT[0][0]) return BCT[0][1]; for (let i = 1; i < BCT.length; i++) if (Tk <= BCT[i][0]) { const a = BCT[i - 1], b = BCT[i]; return a[1] + (b[1] - a[1]) * (Tk - a[0]) / (b[0] - a[0]); } return BCT[BCT.length - 1][1]; }
// проекц: туйлын зай c (рад) → зургийн төвөөс зай r / R; kr = dr/dc / R (радиал масштаб), kt = r / (R sin c) (хөндлөн масштаб)
const PROJ = {
  stereo: { n: "Стереограф", r: (c) => 2 * Math.tan(c / 2), kr: (c) => 1 / (cos(c / 2) ** 2), kt: (c) => 1 / (cos(c / 2) ** 2), cmax: 120, lamp: -1 },
  equi: { n: "Тэнцүү зайт азимутал", r: (c) => c, kr: () => 1, kt: (c) => (c < 1e-6 ? 1 : c / sin(c)), cmax: 132, lamp: null },
  gnom: { n: "Гномон (төвийн)", r: (c) => Math.tan(c), kr: (c) => 1 / (cos(c) ** 2), kt: (c) => 1 / cos(c), cmax: 62, lamp: 0 },
  ortho: { n: "Ортограф", r: (c) => sin(c), kr: (c) => cos(c), kt: () => 1, cmax: 90, lamp: Infinity },
};
/*#MATH1*/

/* ======================= нийтлэг туслахууд ======================= */
const UB = { lat: 47.92 * D2R, lon: 106.92 * D2R, n: "Улаанбаатар" };   // 47.92° х.ө., 106.92° з.у.
const hm = (rad) => { const h = mod(rad, TAU) * R2H, hh = Math.floor(h + 1e-9), mm = (h - hh) * 60; return hh + "ц " + (mm < 9.95 ? "0" : "") + mm.toFixed(1) + "м"; };
const hmS = (rad) => { const h = wrapPi(rad) * R2H, a = Math.abs(h), hh = Math.floor(a + 1e-9), mm = (a - hh) * 60; return (h < 0 ? "−" : "+") + hh + "ц " + (mm < 9.95 ? "0" : "") + mm.toFixed(1) + "м"; };
const sgn = (v, n = 2) => { const t = Math.abs(v).toFixed(n); return (v < 0 && +t !== 0 ? "−" : "+") + t; };
const dg = (rad, n = 2) => sgn(rad * R2D, n) + "°";
const d0 = (rad, n = 2) => (rad * R2D).toFixed(n) + "°";
const row2 = (a, b) => "<tr><td>" + a + "</td><td>" + b + "</td></tr>";
const lstOf = (jd, lon) => mod(SP.gmst(jd) + lon, TAU);
const RATES = (list) => list.map((v) => [v, v === 0 ? "Зогсоох" : v < 1 / 1440 + 1e-9 ? (v * 86400 < 1.5 ? "Бодит хурд" : Math.round(v * 86400) + " с/с") : v < 1 / 24 ? Math.round(v * 1440) + " мин/с" : v < 1 ? Math.round(v * 24) + " цаг/с" : v < 365 ? v + " хоног/с" : fmt.num(v / 365.25, 3) + " жил/с"]);
function cardCv(S, html, w, h) { const el = S.card(html), cv = document.createElement("canvas"); cv.width = w * 2; cv.height = h * 2; cv.style.width = "100%"; cv.style.display = "block"; cv.style.marginTop = "6px"; cv.style.borderRadius = "6px"; el.append(cv); const c = cv.getContext("2d"); c.scale(2, 2); return c; }
const setLine = (ln, n, fn, v) => { const p = ln.geometry.attributes.position; for (let i = 0; i < n; i++) { fn(i, v); p.setXYZ(i, v.x, v.y, v.z); } p.needsUpdate = true; };
// Монгол нэртэй тод одод (BSC5-ийн Байерын нэр)
const NAMED = { "Alp UMi": "Алтан гадас", "Alp Aur": "Капелла", "Alp Tau": "Альдебаран", "Alp Ori": "Бетельгейзе", "Bet Ori": "Ригель", "Alp CMa": "Сириус", "Alp CMi": "Процион", "Bet Gem": "Поллукс", "Alp Gem": "Кастор", "Alp Lyr": "Вега", "Alp Cyg": "Денеб", "Alp Aql": "Альтаир",
  "Alp UMa": "Дубхе", "Bet UMa": "Мерак", "Alp Leo": "Регул", "Alp Boo": "Арктур", "Alp Vir": "Спика", "Alp Sco": "Антарес", "Alp And": "Альферац", "Alp Per": "Мирфак", "Alp Ari": "Хамал", "Alp Dra": "Тубан", "Alp Cep": "Альдерамин", "Bet UMi": "Кохаб", "Alp Car": "Канопус",
  "Alp PsA": "Фомальгаут", "Bet Per": "Алгол", "Alp Cas": "Шедар", "Eta UMa": "Алькаид", "Bet Leo": "Денебола", "Alp Eri": "Ахернар", "Alp1 Cen": "Центаврын Альфа", "Gam Ori": "Беллатрикс", "Bet Tau": "Эльнат", "Alp Oph": "Расальхаг", "Gam Dra": "Этамин" };
// Зурхайн оршнууд (kit-ийн CONST-д байхгүйг нэмэв); зураас — Байерын нэрээр, олдоогүй одыг алгасна
const ZOD = [
  { k: "Ari", n: "Хонь", l: "Gam Ari,Bet Ari,Alp Ari,41 Ari" }, { k: "Cnc", n: "Мэлхий", l: "Alp Cnc,Del Cnc,Gam Cnc,Iot Cnc|Del Cnc,Bet Cnc" }, { k: "Vir", n: "Охин", l: "Alp Vir,Gam Vir,Eps Vir|Gam Vir,Bet Vir|Gam Vir,Eta Vir|Alp Vir,Zet Vir,Tau Vir" },
  { k: "Lib", n: "Жинлүүр", l: "Alp2 Lib,Bet Lib,Gam Lib|Alp2 Lib,Sig Lib" }, { k: "Cap", n: "Матар", l: "Alp2 Cap,Bet Cap,Psi Cap,Ome Cap,Zet Cap,Del Cap,Gam Cap,Iot Cap,The Cap,Bet Cap" }, { k: "Aqr", n: "Хумх", l: "Eps Aqr,Bet Aqr,Alp Aqr,Gam Aqr,Zet Aqr,Eta Aqr|Alp Aqr,The Aqr,Lam Aqr,Del Aqr" },
  { k: "Psc", n: "Загас", l: "Alp Psc,Omi Psc,Eta Psc,Del Psc,Eps Psc,Ome Psc,Iot Psc,The Psc,Gam Psc" },
];
const ZNAME = { Ari: "Хонь", Tau: "Үхэр", Gem: "Ихэр", Cnc: "Мэлхий", Leo: "Арслан", Vir: "Охин", Lib: "Жинлүүр", Sco: "Хилэнц", Sgr: "Нум", Cap: "Матар", Aqr: "Хумх", Psc: "Загас" };

/* Тэнгэрийн бөмбөрцөг (R нэгж радиустай загвар бөмбөгөр): бодит BSC5 одод + Сүүн зам дотор талдаа; дотроос нь ч, гаднаас нь ч харж болно.
   Гурван бүлэг: g — экваторын хүрээ (Y — тэнгэрийн хойд туйл, X — хаврын тэнцлийн цэг), gs — оддын орон (g-ийн хүүхэд; прецессээр эргэнэ), hor — хэвтээ хүрээ (X — зүүн, Y — оргил, −Z — хойд).
   setFrame(lat, lst, skyQ): skyQ байхгүй бол газар тогтмол (тэнгэр эргэнэ), байвал тэнгэр тогтмол (хаяа эргэнэ). */
function csphere(S, o = {}) {
  const T = S.T, R = o.R || 600, g = new T.Group(), gs = new T.Group(), hor = new T.Group(); g.add(gs); S.root.add(g, hor);
  const cs = { R, g, gs, hor, data: null, inside: true, lat: 0, lst: 0, onInside: null }, cbs = [], marks = [];
  const qh = new T.Quaternion(), qhi = new T.Quaternion(), m4 = new T.Matrix4(), bx = new T.Vector3(), by = new T.Vector3(), bz = new T.Vector3(), cp = new T.Vector3(), tv = new T.Vector3(), Y = new T.Vector3(0, 1, 0), POLE_E = new T.Vector3(0, cos(EPS), sin(EPS));
  cs.eq = (ra, dec, out, k = 1) => { const cd = cos(dec); return out.set(R * k * cd * cos(ra), R * k * sin(dec), -R * k * cd * sin(ra)); };
  cs.hz = (az, alt, out, k = 1) => out.set(R * k * cos(alt) * sin(az), R * k * sin(alt), -R * k * cos(alt) * cos(az));
  const hv = (ra, dec, lat, lst, out) => { const H = lst - ra, cd = cos(dec), sd = sin(dec), cl = cos(lat), sl = sin(lat); return out.set(-cd * sin(H), sl * sd + cl * cd * cos(H), -(cl * sd - sl * cd * cos(H))); };
  cs.setFrame = (lat, lst, skyQ) => { cs.lat = lat; cs.lst = lst; hv(0, 0, lat, lst, bx); hv(0, PI / 2, lat, lst, by); hv(-PI / 2, 0, lat, lst, bz); qh.setFromRotationMatrix(m4.makeBasis(bx, by, bz));
    if (skyQ) { g.quaternion.copy(skyQ); hor.quaternion.copy(qh).invert().premultiply(skyQ); } else { g.quaternion.copy(qh); hor.quaternion.identity(); } qhi.copy(hor.quaternion).invert(); S.V.wake(); };
  cs.setEpoch = (yrs) => { gs.quaternion.setFromAxisAngle(POLE_E, PREC * yrs); S.V.wake(); };
  cs.toWorld = (kind, v) => { if (kind === "hor") return v.applyQuaternion(hor.quaternion); if (kind === "gs") v.applyQuaternion(gs.quaternion); return v.applyQuaternion(g.quaternion); };
  cs.wEq = (ra, dec, out, k = 1) => cs.eq(ra, dec, out, k).applyQuaternion(g.quaternion);
  cs.wHz = (az, alt, out, k = 1) => cs.hz(az, alt, out, k).applyQuaternion(hor.quaternion);
  cs.wStar = (i, out, k = 1) => (cs.data ? cs.toWorld("gs", cs.eq(cs.data.ra[i], cs.data.dec[i], out, k)) : out.set(0, R, 0));
  // Сүүн зам (дотор гадаргад; гаднаас харахад алсын тал нь харагдана)
  const mwU = { uMap: { value: null }, uK: { value: o.mw ?? 0.55 }, uMapK: { value: 0 } };
  mwU.uMap.value = S.tex("milkyway", { onLoad: (tx) => { tx.wrapS = T.RepeatWrapping; tx.generateMipmaps = false; tx.minFilter = T.LinearFilter; tx.needsUpdate = true; mwU.uMapK.value = 1; } });
  const mw = new T.Mesh(new T.SphereGeometry(R * 1.003, 64, 32), new T.ShaderMaterial({ uniforms: mwU, side: T.BackSide, depthWrite: false,
    vertexShader: "varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform sampler2D uMap; uniform float uK; uniform float uMapK; varying vec3 vD;\nvoid main(){ vec3 d = normalize(vD); vec2 uv = vec2(0.5 - atan(-d.z, d.x) / 6.28318530718, 0.5 + asin(clamp(d.y, -1.0, 1.0)) / 3.14159265359); gl_FragColor = vec4(texture2D(uMap, uv).rgb * uMapK * uK + vec3(0.0015, 0.002, 0.004), 1.0);" + SP.GLSL.END + "}" }));
  mw.renderOrder = -900; mw.frustumCulled = false; gs.add(mw); cs.mw = mwU;
  // одод
  const stU = { uPx: { value: 1 }, uGain: { value: o.gain ?? 1 }, uLimit: { value: o.limit ?? 6.6 }, uNear: { value: o.nearK ?? 0.3 } };
  cs.stU = stU; cs.limit = (m) => { stU.uLimit.value = m; S.V.wake(); };
  const VS = "attribute float aMag; uniform float uPx; uniform float uGain; uniform float uLimit; uniform float uNear; varying vec3 vCol;\nvoid main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float s = pow(pow(10.0, -0.4 * aMag), 0.36); gl_PointSize = uPx * clamp(1.25 + 4.4 * s, 1.25, 14.0);\n vec3 n = normalize(mat3(modelViewMatrix) * position); float back = step(0.0, dot(n, normalize(mv.xyz))); vCol = color * clamp(0.2 + 1.5 * s, 0.0, 3.2) * uGain * step(aMag, uLimit) * mix(uNear, 1.0, back); }";
  const FS = "varying vec3 vCol; void main(){ vec2 d = gl_PointCoord - 0.5; float r2 = dot(d, d) * 4.0; float a = exp(-r2 * 5.5) + 0.12 * exp(-r2 * 1.4); gl_FragColor = vec4(vCol * a, 1.0);" + SP.GLSL.END + "}";
  cs.starPoints = (parent, posFn, uni = stU) => { // өөр байрлалтай (жишээ нь зураг дээрх) оддын хуулбар; posFn(i, out) → эцсийн байрлал
    const d = cs.data, n = cs.n, pos = new Float32Array(n * 3), cl = new Float32Array(n * 3), mg = new Float32Array(n);
    for (let i = 0; i < n; i++) { posFn(i, tv); pos[i * 3] = tv.x; pos[i * 3 + 1] = tv.y; pos[i * 3 + 2] = tv.z; cl.set(SP.tempRGB(SP.bv2T(d.bv[i])), i * 3); mg[i] = d.mag[i]; }
    const ge = new T.BufferGeometry(); ge.setAttribute("position", new T.BufferAttribute(pos, 3)); ge.setAttribute("color", new T.BufferAttribute(cl, 3)); ge.setAttribute("aMag", new T.BufferAttribute(mg, 1));
    const pt = new T.Points(ge, new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthTest: true, depthWrite: false, uniforms: uni }));
    pt.frustumCulled = false; pt.renderOrder = -890; pt.onBeforeRender = (r) => { stU.uPx.value = r.getPixelRatio() * (S.lo ? 1.15 : 1); }; parent.add(pt); return pt; };
  cs.find = (nm) => (cs.data ? cs.data.find(nm) : -1);
  cs.onData = (fn) => { if (cs.data) fn(cs.data); else cbs.push(fn); };
  SP.starData().then((d) => { if (S.dead) return; cs.data = d; cs.n = Math.min(d.n, S.lo ? 5200 : d.n); cs.stars = cs.starPoints(gs, (i, out) => cs.eq(d.ra[i], d.dec[i], out, 0.998)); for (const f of cbs) { try { f(d); } catch (e) { console.error(e); } } cbs.length = 0; S.V.wake(); }).catch(() => {});
  // шугам
  const mkLine = cs.mkLine = (parent, arr, color, op = 0.6, segs = false) => { const ge = new T.BufferGeometry(); ge.setAttribute("position", new T.BufferAttribute(arr, 3)); const m = new T.LineBasicMaterial({ color: S.col(color), transparent: true, opacity: op, depthWrite: false }), l = segs ? new T.LineSegments(ge, m) : new T.Line(ge, m); l.renderOrder = 1; l.frustumCulled = false; parent.add(l); return l; };
  const circPts = (ax, colat, n, k) => { const u = new T.Vector3(), w = new T.Vector3(); if (Math.abs(ax.y) < 0.9) u.set(0, 1, 0); else u.set(1, 0, 0); u.cross(ax).normalize(); w.crossVectors(ax, u);
    const a = new Float32Array((n + 1) * 3), cc = cos(colat) * R * k, sc = sin(colat) * R * k; for (let i = 0; i <= n; i++) { const t = (i / n) * TAU, c = cos(t) * sc, s = sin(t) * sc; a[i * 3] = ax.x * cc + u.x * c + w.x * s; a[i * 3 + 1] = ax.y * cc + u.y * c + w.y * s; a[i * 3 + 2] = ax.z * cc + u.z * c + w.z * s; } return a; };
  cs.circle = (parent, ax, colat, color, op, n = 180, k = 0.995) => mkLine(parent, circPts(ax.isVector3 ? ax : new T.Vector3(ax[0], ax[1], ax[2]).normalize(), colat, n, k), color, op);
  const strips2segs = (strips) => { let n = 0; for (const s of strips) n += (s.length / 3 - 1) * 2; const a = new Float32Array(n * 3); let j = 0; for (const s of strips) for (let i = 0; i + 3 < s.length; i += 3) { a.set(s.subarray(i, i + 6), j); j += 6; } return a; };
  // координатын тор: туйл ax, эхлэлийн чиглэл x0 (ax-д перпендикуляр) — параллель step°, голдын шугам nMer
  cs.grid = (parent, ax, color, op, stepDeg = 30, nMer = 6) => { const A = ax.isVector3 ? ax : new T.Vector3(ax[0], ax[1], ax[2]).normalize(), st = []; for (let d = stepDeg; d < 90; d += stepDeg) { st.push(circPts(A, (90 - d) * D2R, 120, 0.994), circPts(A, (90 + d) * D2R, 120, 0.994)); }
    const u = new T.Vector3(), w = new T.Vector3(); if (Math.abs(A.y) < 0.9) u.set(0, 1, 0); else u.set(1, 0, 0); u.cross(A).normalize(); for (let i = 0; i < nMer; i++) { w.copy(u).applyAxisAngle(A, (i / nMer) * PI); st.push(circPts(w.clone(), PI / 2, 120, 0.994)); } return mkLine(parent, strips2segs(st), color, op, true); };
  cs.arc = (parent, n, color, op = 0.95) => { const l = mkLine(parent, new Float32Array(n * 3), color, op); l.renderOrder = 3; l.material.depthTest = false; return { line: l, set(fn) { setLine(l, n, (i, v) => fn(i / (n - 1), v), tv); S.V.wake(); }, show(b) { l.visible = !!b; } }; };
  cs.reticle = (parent, color, ang = 1.5 * D2R, op = 0.95) => { const n = 40, a = [], rr = R * 0.99, s = sin(ang) * rr, c = cos(ang) * rr; for (let i = 0; i < n; i++) { const t0 = (i / n) * TAU, t1 = ((i + 1) / n) * TAU; a.push(s * cos(t0), c, s * sin(t0), s * cos(t1), c, s * sin(t1)); }
    for (let i = 0; i < 4; i++) { const t = (i / 4) * TAU; a.push(s * 0.45 * cos(t), c, s * 0.45 * sin(t), s * 1.7 * cos(t), c, s * 1.7 * sin(t)); } const l = mkLine(parent, new Float32Array(a), color, op, true); l.renderOrder = 4; l.material.depthTest = false;
    return { line: l, aim(v) { l.quaternion.setFromUnitVectors(Y, tv.copy(v).normalize()); S.V.wake(); }, show(b) { l.visible = !!b; } }; };
  // одны оршны зураас (kit CONST + зурхайн нэмэлт) → gs
  cs.constel = (keys, color = "#5f86c8", op = 0.5) => { const d = cs.data; if (!d) return null; const pts = [], pr = [], cen = {}, a = new T.Vector3(), b = new T.Vector3();
    for (const c of SP.CONST.concat(ZOD)) { if (keys && !keys.includes(c.k)) continue; let sx = 0, sy = 0, sz = 0, nn = 0; for (const seg of c.l.split("|")) { const ks = seg.split(",").map((s) => d.find(s.trim())); for (let i = 0; i + 1 < ks.length; i++) { let p = ks[i], q = ks[i + 1]; if (p < 0 || q < 0) { if (q < 0 && i + 2 < ks.length) ks[i + 1] = p; continue; }
        cs.eq(d.ra[p], d.dec[p], a, 0.996); cs.eq(d.ra[q], d.dec[q], b, 0.996); pts.push(a.x, a.y, a.z, b.x, b.y, b.z); pr.push(p, q); sx += a.x + b.x; sy += a.y + b.y; sz += a.z + b.z; nn += 2; } } if (nn) cen[c.k] = new T.Vector3(sx / nn, sy / nn, sz / nn).setLength(R * 0.99); }
    const l = mkLine(gs, new Float32Array(pts), color, op, true); l.cen = cen; l.pairs = pr; return l; };
  // шошго: kind = "g" | "gs" | "hor"; loc — тухайн бүлгийн координат дахь вектор (эсвэл түүнийг буцаах функц)
  cs.mark = (kind, loc, text, color) => { const rec = { kind, loc, w: new T.Vector3(), on: true, low: false }; rec.m = S.mark(() => rec.w, text, color ? { color } : {}); marks.push(rec);
    return { set: (t) => rec.m.set(t), show: (b) => { rec.on = !!b; }, rec }; };
  // газар (хаяаны хавтгай): дотроос — тунгалаг биш хөрс, гаднаас — хагас тунгалаг хавтан
  const gu = { uC1: { value: S.col(o.c1 || "#141b17") }, uC2: { value: S.col(o.c2 || "#232c24") }, uOp: { value: 1 }, uR: { value: R } };
  const ground = new T.Mesh(o.hole ? new T.RingGeometry(o.hole, R * 0.997, 96, 1) : new T.CircleGeometry(R * 0.997, 96), new T.ShaderMaterial({ uniforms: gu, defines: { OCT: S.lo ? 3 : 4 }, side: T.DoubleSide,
    vertexShader: "varying vec3 vW; varying vec3 vP; void main(){ vW = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform vec3 uC1; uniform vec3 uC2; uniform float uOp; uniform float uR; varying vec3 vW; varying vec3 vP;\n" + SP.GLSL.NOISE +
      "void main(){ vec2 p = vW.xy; float d = length(vP); float n = fbm(vec3(p * 0.011, 1.0)); float n2 = fbm(vec3(p * 0.13, 5.0)); float n3 = vnoise(vec3(p * 2.1, 9.0));\n  vec3 c = mix(uC1, uC2, smoothstep(0.3, 0.7, n)) * (0.75 + 0.5 * n2) * (0.85 + 0.3 * n3 * (1.0 - smoothstep(2.0, 50.0, d)));\n  float fog = smoothstep(30.0, uR * 1.1, d) * step(0.99, uOp); float rim = smoothstep(uR * 0.94, uR * 0.997, length(p)); c = mix(c, vec3(0.006, 0.009, 0.014), fog); c += vec3(0.05, 0.16, 0.09) * rim * (1.0 - step(0.99, uOp));\n  gl_FragColor = vec4(c, uOp);" + SP.GLSL.END + "}" }));
  ground.rotation.x = -PI / 2; ground.renderOrder = -400; ground.frustumCulled = false; hor.add(ground); cs.ground = ground;
  { const N = 180, pos = new Float32Array((N + 1) * 6), idx = [], nz = S.noise3(o.seed || 41), Rh = R * 0.975; for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, h = (0.004 + 0.05 * nz(cos(a) * 2.2 + 5, sin(a) * 2.2, 0.3, 4) ** 2) * R * (o.hill ?? 1), x = cos(a) * Rh, z = sin(a) * Rh; pos.set([x, -0.5, z, x, h, z], i * 6); if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const hg = new T.BufferGeometry(); hg.setAttribute("position", new T.BufferAttribute(pos, 3)); hg.setIndex(idx); const hills = new T.Mesh(hg, new T.MeshBasicMaterial({ color: S.col(o.hillC || "#05070a"), side: T.DoubleSide })); hills.renderOrder = -390; hor.add(hills); cs.hills = hills; }
  cs.plateOp = o.plate ?? 0.4;
  const setInside = (b) => { cs.inside = b; const m = ground.material, op = b && !o.plateOnly; m.transparent = !op; m.depthWrite = op; gu.uOp.value = op ? 1 : cs.plateOp; m.needsUpdate = true; cs.hills.visible = op && ground.visible; try { cs.onInside?.(b); } catch (e) { console.error(e); } };
  setInside(true);
  S.onRender((c) => { cp.copy(c.position).sub(S.root.position); const ins = cp.length() < R * 0.985; if (ins !== cs.inside) setInside(ins);
    for (const r of marks) { const l = typeof r.loc === "function" ? r.loc(tv) : tv.copy(r.loc); cs.toWorld(r.kind, r.w.copy(l)); let vis = r.on && !cs.marksOff; if (vis && cs.inside && cs.cutLow) { tv.copy(r.w).applyQuaternion(qhi); if (tv.y < -R * 0.012) vis = false; } r.m.show(vis); } });
  cs.cutLow = o.cutLow !== false;
  // харагдац
  cs.viewOut = (dir = [0.55, 0.38, 1], k = 2.75, sec = 0) => { const l = Math.hypot(dir[0], dir[1], dir[2]); return S.view({ pos: [dir[0] / l * R * k, dir[1] / l * R * k, dir[2] / l * R * k], target: [0, 0, 0] }, sec); };
  cs.viewIn = (w, sec = 0, piv = [0, 3.0, 0], back = 7.5, lo = 0.16, hi = 0.78, side = 0) => { const l = w.length() || 1, az = Math.atan2(w.x, -w.z), al = clamp(Math.asin(clamp(w.y / l, -1, 1)) * 0.6 + 0.12, lo, hi), dx = cos(al) * sin(az), dy = sin(al), dz = -cos(al) * cos(az), px = piv[0] + cos(az) * side, pz = piv[2] + sin(az) * side, bk = Math.min(back, (piv[1] - 0.45) / Math.max(dy, 0.05));
    return S.view({ pos: [px - dx * bk, piv[1] - dy * bk, pz - dz * bk], target: [px, piv[1], pz] }, sec); };
  // хэвтээ хүрээний чимэг: хаяа, голдын шугам, зүг чигийн шошго
  cs.horizon = (color = "#34d399") => { const hz = { ring: cs.circle(hor, [0, 1, 0], PI / 2, color, 0.75, 180, 0.993), mer: mkLine(hor, (() => { const a = new Float32Array(91 * 3); for (let i = 0; i <= 90; i++) { const t = (i / 90) * PI; a[i * 3] = 0; a[i * 3 + 1] = sin(t) * R * 0.993; a[i * 3 + 2] = -cos(t) * R * 0.993; } return a; })(), color, 0.55), marks: [] };
    for (const [az, t] of [[0, "Хойд"], [90, "Зүүн"], [180, "Өмнөд"], [270, "Баруун"]]) hz.marks.push(cs.mark("hor", cs.hz(az * D2R, 0.012, new T.Vector3(), 0.99), t, "#6ee7b7")); hz.zen = cs.mark("hor", new T.Vector3(0, R * 0.99, 0), "Оргил Z", "#6ee7b7");
    hz.show = (b) => { hz.ring.visible = hz.mer.visible = !!b; for (const m of hz.marks) m.show(b); hz.zen.show(b); }; return hz; };
  return cs;
}
// хуваарьт тойргийн зураг (багажны тойрог)
function dialTex(S, n, lab, colr = "#d5deea") {
  const T = S.T, cv = document.createElement("canvas"); cv.width = cv.height = 256; const c = cv.getContext("2d"); c.fillStyle = "#10151c"; c.beginPath(); c.arc(128, 128, 127, 0, TAU); c.fill(); c.strokeStyle = colr; c.fillStyle = colr; c.lineWidth = 2; c.beginPath(); c.arc(128, 128, 124, 0, TAU); c.stroke();
  for (let i = 0; i < n * 5; i++) { const a = (i / (n * 5)) * TAU, big = i % 5 === 0, r0 = big ? 102 : 113; c.lineWidth = big ? 2.4 : 1; c.beginPath(); c.moveTo(128 + r0 * cos(a), 128 + r0 * sin(a)); c.lineTo(128 + 123 * cos(a), 128 + 123 * sin(a)); c.stroke(); }
  c.font = "bold 17px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; c.fillText(lab(i), 128 + 84 * cos(a), 128 + 84 * sin(a)); }
  const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; S.onDispose(() => tx.dispose()); return tx;
}
function parts(S) {
  const T = S.T, Y = new T.Vector3(0, 1, 0);
  const mat = (c, rough = 0.55, metal = 0.12, em = 0.07) => new T.MeshStandardMaterial({ color: S.col(c), roughness: rough, metalness: metal, emissive: S.col(c).multiplyScalar(em) });
  const add = (par, geo, m, p, r) => { const me = new T.Mesh(geo, m); if (p) me.position.set(p[0], p[1], p[2]); if (r) me.rotation.set(r[0], r[1], r[2]); par.add(me); return me; };
  const cyl = (r1, r2, h, s = 20) => new T.CylinderGeometry(r1, r2, h, s), box = (w, h, d) => new T.BoxGeometry(w, h, d);
  const rod = (par, a, b, r, m) => { const va = new T.Vector3(a[0], a[1], a[2]), d = new T.Vector3(b[0], b[1], b[2]).sub(va), len = d.length(), me = new T.Mesh(cyl(r, r, len, 8), m); me.position.copy(va).addScaledVector(d, 0.5); me.quaternion.setFromUnitVectors(Y, d.divideScalar(len)); par.add(me); return me; };
  const disc = (par, r, tex, p, r3) => add(par, new T.CircleGeometry(r, 48), new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide, color: new T.Color(0.8, 0.8, 0.8) }), p, r3);
  return { mat, add, cyl, box, rod, disc };
}
/* Экваторын (Герман) суурьтай линзэн дуран: туйлын тэнхлэг нь тэнгэрийн туйл руу (өндөр = өргөрөг); цагийн өнцгийн ба хазайлтын хуваарьт тойрогтой.
   set(H, δ): хоолой (H, δ) чиглэлд. Нэгж — метр, суурь y = 0. */
function eqScope(S, lat) {
  const T = S.T, P = parts(S), g = new T.Group(), wh = P.mat("#e9e7e0", 0.45, 0.05, 0.12), dk = P.mat("#2c313a", 0.6, 0.2, 0.1), st = P.mat("#8f98a6", 0.4, 0.3, 0.1), br = P.mat("#b48d3e", 0.4, 0.35, 0.12);
  P.add(g, P.cyl(0.42, 0.5, 0.08, 24), dk, [0, 0.04, 0]); P.add(g, P.cyl(0.11, 0.14, 1.05, 20), st, [0, 0.6, 0]); P.add(g, P.cyl(0.17, 0.12, 0.1, 20), dk, [0, 1.15, 0]);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; P.rod(g, [0.12 * cos(a), 0.5, 0.12 * sin(a)], [0.66 * cos(a), 0.03, 0.66 * sin(a)], 0.03, dk); }
  const base = new T.Group(); base.position.set(0, 1.3, 0); g.add(base);
  P.add(base, P.cyl(0.085, 0.095, 0.62, 20), wh, [0, 0.08, 0]); P.disc(base, 0.25, dialTex(S, 24, (i) => String(i)), [0, -0.236, 0], [-PI / 2, 0, 0]); P.add(base, P.cyl(0.05, 0.05, 0.12, 12), st, [0, -0.3, 0]); P.add(base, P.box(0.2, 0.16, 0.2), dk, [0, -0.04, 0]);
  const ha = new T.Group(); ha.position.y = 0.45; base.add(ha);
  P.add(ha, P.cyl(0.075, 0.075, 0.6, 18), wh, [0.04, 0, 0], [0, 0, PI / 2]); P.add(ha, P.cyl(0.022, 0.022, 0.75, 10), st, [-0.62, 0, 0], [0, 0, PI / 2]);
  P.add(ha, P.cyl(0.13, 0.13, 0.09, 20), dk, [-0.7, 0, 0], [0, 0, PI / 2]); P.add(ha, P.cyl(0.13, 0.13, 0.09, 20), dk, [-0.84, 0, 0], [0, 0, PI / 2]); P.add(ha, P.cyl(0.04, 0.04, 0.03, 10), br, [-1.0, 0, 0], [0, 0, PI / 2]);
  P.disc(ha, 0.2, dialTex(S, 12, (i) => String(i * 30 > 180 ? i * 30 - 360 : i * 30)), [0.346, 0, 0], [0, PI / 2, 0]);
  const de = new T.Group(); de.position.x = 0.4; ha.add(de); const x0 = 0.2;
  P.add(de, P.box(0.09, 0.16, 0.62), dk, [0.03, 0, 0.2]);
  P.add(de, P.cyl(0.115, 0.115, 1.5, 24), wh, [x0, 0, 0.3], [PI / 2, 0, 0]); P.add(de, P.cyl(0.13, 0.13, 0.24, 24), dk, [x0, 0, 1.15], [PI / 2, 0, 0]); P.add(de, P.cyl(0.12, 0.12, 0.07, 24), dk, [x0, 0, -0.48], [PI / 2, 0, 0]);
  P.add(de, P.cyl(0.04, 0.04, 0.22, 14), st, [x0, 0, -0.62], [PI / 2, 0, 0]); P.add(de, P.box(0.08, 0.08, 0.08), dk, [x0, 0, -0.76]); P.add(de, P.cyl(0.028, 0.032, 0.13, 12), dk, [x0, 0.1, -0.76]);
  P.add(de, P.cyl(0.03, 0.03, 0.44, 12), dk, [x0, 0.185, 0.02], [PI / 2, 0, 0]); P.add(de, P.box(0.02, 0.07, 0.02), st, [x0, 0.14, -0.12]); P.add(de, P.box(0.02, 0.07, 0.02), st, [x0, 0.14, 0.16]);
  for (const z of [0.0, 0.42]) P.add(de, new T.TorusGeometry(0.122, 0.013, 8, 28), st, [x0, 0, z]);
  P.add(de, new T.CircleGeometry(0.108, 28), new T.MeshStandardMaterial({ color: S.col("#1c3157"), roughness: 0.15, metalness: 0.3, emissive: S.col("#0a1830") }), [x0, 0, 1.262]);
  const bX = new T.Vector3(1, 0, 0), bY = new T.Vector3(), bZ = new T.Vector3(), m4 = new T.Matrix4();
  const sc = { g, set(H, dec) { ha.rotation.y = -H; de.rotation.x = -dec; }, setLat(la) { bY.set(0, sin(la), -cos(la)); bZ.set(0, cos(la), sin(la)); base.quaternion.setFromRotationMatrix(m4.makeBasis(bX, bY, bZ)); },
    tip(out, z = 1.3) { return out.set(x0, 0, z).applyQuaternion(de.quaternion).add(de.position).applyQuaternion(ha.quaternion).add(ha.position).applyQuaternion(base.quaternion).add(base.position).multiplyScalar(g.scale.x).add(g.position); } };
  sc.setLat(lat); return sc;
}
/* Теодолит (хэвтээ ба босоо хуваарьт тойрогтой өнцөг хэмжигч): set(A, h) — азимут (хойдоос зүүн тийш), өндөр */
function theodolite(S, k = 1.8) {
  const T = S.T, P = parts(S), g = new T.Group(), yl = P.mat("#d9a521", 0.5, 0.1, 0.14), dk = P.mat("#272c34", 0.6, 0.2, 0.1), st = P.mat("#9aa3b0", 0.4, 0.3, 0.1), wd = P.mat("#8a6a3f", 0.8, 0, 0.08);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.52; P.rod(g, [0.07 * cos(a), 1.2, 0.07 * sin(a)], [0.62 * cos(a), 0, 0.62 * sin(a)], 0.022, wd); P.add(g, P.cyl(0.012, 0.03, 0.08, 8), st, [0.62 * cos(a), 0.03, 0.62 * sin(a)]); }
  P.add(g, P.cyl(0.11, 0.11, 0.035, 20), dk, [0, 1.21, 0]); P.add(g, P.cyl(0.085, 0.1, 0.05, 20), st, [0, 1.255, 0]);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; P.add(g, P.cyl(0.016, 0.016, 0.05, 8), dk, [0.085 * cos(a), 1.3, 0.085 * sin(a)]); }
  P.add(g, P.cyl(0.135, 0.135, 0.018, 28), dk, [0, 1.335, 0]); P.disc(g, 0.132, dialTex(S, 12, (i) => String(i * 30)), [0, 1.3455, 0], [-PI / 2, 0, 0]);
  const az = new T.Group(); az.position.y = 1.35; g.add(az);
  P.add(az, P.cyl(0.075, 0.085, 0.05, 20), yl, [0, 0.025, 0]); P.add(az, P.box(0.2, 0.02, 0.06), yl, [0, 0.055, 0]); P.add(az, P.box(0.03, 0.27, 0.085), yl, [0.085, 0.175, 0]); P.add(az, P.box(0.03, 0.27, 0.085), yl, [-0.085, 0.175, 0]); P.add(az, P.cyl(0.011, 0.011, 0.09, 8), st, [0, 0.075, 0.05], [0, 0, PI / 2]);
  const al = new T.Group(); al.position.y = 0.27; az.add(al);
  P.add(al, P.cyl(0.012, 0.012, 0.22, 8), st, null, [0, 0, PI / 2]); P.add(al, P.cyl(0.026, 0.03, 0.36, 16), dk, null, [PI / 2, 0, 0]); P.add(al, P.cyl(0.032, 0.04, 0.07, 16), yl, [0, 0, -0.2], [PI / 2, 0, 0]); P.add(al, P.cyl(0.022, 0.018, 0.06, 12), st, [0, 0, 0.2], [PI / 2, 0, 0]);
  P.disc(al, 0.1, dialTex(S, 12, (i) => String(i * 30)), [0.1035, 0, 0], [0, PI / 2, 0]); P.add(al, P.cyl(0.02, 0.02, 0.03, 10), dk, [-0.115, 0, 0], [0, 0, PI / 2]);
  g.scale.setScalar(k);
  return { g, set(A, h) { az.rotation.y = -A; al.rotation.x = h; }, tip(out) { return out.set(0, 0, -0.25).applyQuaternion(al.quaternion).add(al.position).applyQuaternion(az.quaternion).add(az.position).multiplyScalar(k).add(g.position); } };
}
// дөхөлтийн хөдөлгөөн (0…1)
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const localStr = (jd, tz = 8) => { const d = SP.jdDate(jd + tz / 24), p = (x) => String(x).padStart(2, "0"); return d.getUTCFullYear() + "." + p(d.getUTCMonth() + 1) + "." + p(d.getUTCDate()) + " " + p(d.getUTCHours()) + ":" + p(d.getUTCMinutes()); };
const starOpts = (list) => list.map((b) => [b, NAMED[b] || b]);
const GROUND_SCENE = (rate, fov = 58) => ({ unit: 0, sky: false, sun: { pos: [-500, 700, 400], r: 1, color: "#b9c8ea", intensity: 1.0 }, ambient: 0.1, nearMax: 0.2, extent: 900, fov, fly: { k: 0.55 }, clock: { jd: SP.jdOf(2026, 12, 24, 14), rate, show: true } });

/* ======================= m01 — Одны координат тооцоолох =======================
   Улаанбаатар, 2026.12.24-ний шөнө. Экваторын суурьтай дурангийн цагийн өнцгийн тойрог (t) ба хазайлтын тойрог (δ)-оос уншина; одны цаг LST = GMST + уртраг.
   α = LST − t. Каталог — BSC5 (J2000); прецессийн 27 жилийн шилжилт (≈ 0.4°)-ийг тооцоогүй: LST-г J2000-ийн тэнцлийн цэгээс тоолсон гэж үзнэ. */
const TG1 = ["Alp Tau", "Alp Aur", "Alp Ori", "Bet Ori", "Alp CMa", "Bet Gem", "Alp Per", "Alp And", "Alp Cyg", "Alp UMi", "Alp UMa", "Alp Ari"];
MODES.m01 = { title: "Одны координат тооцоолох", scene: GROUND_SCENE(1 / 360), make(S, X) {
  const T = S.T, cs = csphere(S, { R: 600, mw: 0.6, c1: "#1b241f", c2: "#2f3b31" }), sc = eqScope(S, UB.lat), rnd = SP.rng(4107); S.V.scene.background = new T.Color(0x000000); S.root.add(sc.g);
  S.body({ k: "scope", n: "Дуран", r: 0.16, pos: [0, 1.2, 0], color: "#2c313a", flat: true, label: false }); S.target({ k: "sph", n: "Тэнгэрийн бөмбөрцөг (гаднаас)", pos: [0, 0, 0], r: 600, dir: [0.55, 0.4, 1], dist: 2.75 });
  const eqg = cs.grid(cs.g, [0, 1, 0], "#4f79c9", 0.26, 30, 6), equ = cs.circle(cs.g, [0, 1, 0], PI / 2, "#60a5fa", 0.8), ecl = cs.circle(cs.g, [0, cos(EPS), sin(EPS)], PI / 2, "#fbbf24", 0.55), hz = cs.horizon();
  const mP = cs.mark("g", new T.Vector3(0, 594, 0), "Тэнгэрийн туйл P", "#93c5fd"), mEq = cs.mark("g", cs.eq(0, 0, new T.Vector3(), 0.99), "♈︎ хаврын тэнцэл (α = 0)", "#93c5fd"), mE2 = cs.mark("g", cs.eq(6 * H2R, 0, new T.Vector3(), 0.99), "Тэнгэрийн экватор", "#93c5fd");
  const ret = cs.reticle(cs.g, "#f87171", 1.6 * D2R), tgt = cs.reticle(cs.gs, "#fde047", 0.9 * D2R, 0.7), beam = S.line([[0, 0, 0], [0, 1, 0]], { color: "#f87171", opacity: 0.45 }); beam.frustumCulled = false;
  const hourC = cs.arc(cs.g, 49, "#f472b6", 0.8), tArc = cs.arc(cs.g, 49, "#22d3ee", 0.95);
  const v1 = new T.Vector3(), v2 = new T.Vector3(), tv = new T.Vector3(), o1 = {}, o2 = {}, tl = new T.Vector3(0, 600, 0);
  const mT = cs.mark("gs", tl, "", "#fde047");
  let ha = 0, dc = 0, lst = 0, slew = null, ti = -1, near = { i: -1, sep: 9 }, syncT = 0, nView = 0, last = null; const seen = new Set();
  const tname = () => NAMED[X.p.star] || X.p.star;
  function setTarget() { ti = cs.find(X.p.star); if (ti >= 0) { cs.eq(cs.data.ra[ti], cs.data.dec[ti], tl, 0.99); tgt.aim(tl); mT.set("◎ " + tname()); } tgt.show(ti >= 0); mT.show(ti >= 0); }
  function nearest() { const d = cs.data; near.i = -1; near.sep = 9; if (!d) return near; const ra = lst - ha, x = cos(dc) * cos(ra), y = cos(dc) * sin(ra), z = sin(dc); let best = -2; const n = Math.min(d.n, 1600);
    for (let i = 0; i < n; i++) { if (d.mag[i] > 4.6) break; const cd = cos(d.dec[i]), c = x * cd * cos(d.ra[i]) + y * cd * sin(d.ra[i]) + z * sin(d.dec[i]); if (c > best) { best = c; near.i = i; } } near.sep = Math.acos(clamp(best, -1, 1)); return near; }
  const nameOf = (i) => { for (const k in NAMED) if (cs.data.names[k] === i) return NAMED[k]; for (const k in cs.data.names) if (cs.data.names[k] === i) return k; return "BSC №" + (i + 1); };
  function place() { const ra = lst - ha; sc.set(ha, dc); cs.eq(ra, dc, v1); ret.aim(v1); cs.toWorld("g", v1.multiplyScalar(0.985)); sc.tip(v2); const p = beam.geometry.attributes.position; p.setXYZ(0, v2.x, v2.y, v2.z); p.setXYZ(1, v1.x, v1.y, v1.z); p.needsUpdate = true;
    hourC.set((u, out) => cs.eq(ra, (u - 0.5) * PI, out, 0.993)); tArc.set((u, out) => cs.eq(lst - ha * u, 0, out, 0.991)); }
  function sync(force) { const a = +(wrapPi(ha) * R2H).toFixed(2), b = +(dc * R2D).toFixed(1); if (force || a !== X.p.t) X.setParam("t", a); if (force || b !== X.p.dec) X.setParam("dec", b); }
  function look(sec) { if (ti >= 0) cs.wStar(ti, tv); else cs.wEq(lst - ha, dc, tv); if (tv.y < 0.05 * cs.R) cs.wEq(lst - ha, Math.max(dc, 0.2), tv); cs.viewIn(tv, sec, [0, 3.1, 0], 5.4, 0.16, 0.78, 1.0); }
  function card0() { S.card("<h5>Экваторын суурьт дуран</h5><table>" + row2("Байршил", "Улаанбаатар") + row2("Өргөрөг φ", d0(UB.lat) + " х.ө.") + row2("Уртраг", d0(UB.lon) + " з.у.") + "</table><small>Улаан загалмай — дурангийн чиглэл; шар цагираг — сонгосон од. Ягаан нум — одны цагийн тойрог, цэнхэр нум — цагийн өнцөг t (голдоос баруун тийш). α = LST − t.</small>"); }
  cs.onData(() => { setTarget(); place(); look(0); });
  S.clock.text = () => localStr(S.clock.jd) + " (УБ) · LST " + hm(lst);
  return {
    goal: "Шөнийн тэнгэрт бодит одыг дурангаар барьж, хуваарьт тойргоос <b>цагийн өнцөг t</b>, <b>хазайлт δ</b>-г уншаад <b>шулуун өгсөлт α = LST − t</b>-г тооцоолно. Үр дүнгээ одны каталогтой тулгаж, мөн (α, δ)-г хэвтээ (h, A) ба эклиптикийн (λ, β) координат руу тоон аргаар хөрвүүлнэ.",
    kit: ["Экваторын (Герман) суурьтай линзэн дуран — туйлын тэнхлэг нь тэнгэрийн туйл руу", "Цагийн өнцгийн тойрог (24ц) ба хазайлтын тойрог (±90°)", "Одны цаг (LST) заадаг цаг, цагийн хөтлөгч", "Yale BSC5 одны каталог (9096 од, J2000)", "Тэнгэрийн бөмбөрцгийн загвар: экваторын тор, эклиптик, хаяа"],
    theory: "Одны байрлалыг тэнгэрийн бөмбөрцөг дээр хоёр өнцгөөр заана. <b>Экваторын систем:</b> хазайлт δ (экватороос туйл руу, ±90°) ба шулуун өгсөлт α (хаврын тэнцлийн цэг ♈︎-ээс зүүн тийш, 0–24ц). Эдгээр нь одтой хамт эргэх тул өдөр шөнийн турш өөрчлөгдөхгүй.<br>Дуран дээр шууд хэмжигддэг нь <b>цагийн өнцөг t</b> (тэнгэрийн голдоос баруун тийш). Тэнцлийн цэгийн цагийн өнцгийг <b>одны цаг LST</b> гэнэ. Иймээс <b>α = LST − t</b>.<br><b>Хэвтээ систем рүү:</b> sin h = sin φ·sin δ + cos φ·cos δ·cos t; tg A = −cos δ·sin t / (cos φ·sin δ − sin φ·cos δ·cos t) (A — хойдоос зүүн тийш).<br><b>Эклиптикийн систем рүү:</b> sin β = sin δ·cos ε − cos δ·sin ε·sin α; tg λ = (sin α·cos ε + tg δ·sin ε) / cos α, ε = 23.44°.<br>1ц = 15°, 1м = 15′. Тойргийн уншилтын нарийвчлал: t — 0.1м, δ — 0.01°.",
    safety: "Тэнгэрийн бөмбөрцгийг 600 м радиустай бөмбөгөр болгон загварчилсан — одод үнэндээ хязгааргүй хол. Каталог J2000 эриних; 27 жилийн прецесс (≈ 0.4°), агаарын хугарал, аберрацийг тооцоогүй. Дурангийн чиглүүлэлтэд ±1.5′ санамсаргүй алдаа оруулсан.",
    steps: ["Одыг сонгоод «Од руу чиглүүлэх»-ийг дар (эсвэл t, δ тойргийг өөрөө эргүүлж улаан загалмайг шар цагирагт давхцуул).", "«Хэмжилтийг бүртгэх»-ээр t, δ, LST-г уншиж α = LST − t-г тооцоол.", "Тооцоолсон α, δ-г каталогийн утгатай тулга; картад (h, A), (λ, β) руу хөрвүүлсэн тооцоог үз.", "Хэдэн минут хүлээгээд дахин хэмж: t өссөн ч α, δ хэвээр байгааг батал.", "Өөр хоёр одыг хэмж.", "«Гаднаас харах»-аар бөмбөрцгийг гаднаас нь ажиглаж экваторын тор, хаяа хоёрын байрлалыг харьцуул."],
    params: [
      { k: "star", n: "Зорилтот од", opts: starOpts(TG1), v: TG1[0] },
      { k: "t", n: "Цагийн өнцгийн тойрог t", u: "ц", min: -12, max: 12, step: 0.01, v: -1.5 },
      { k: "dec", n: "Хазайлтын тойрог δ", u: "°", min: -90, max: 90, step: 0.1, v: 20 },
      { k: "drive", n: "Цагийн хөтлөгч (одыг дагах)", bool: true, v: true },
      { k: "rate", n: "Цагийн хурд", opts: RATES([1 / 360, 1 / 1440, 1 / 86400, 0]), v: 1 / 360 },
      { k: "grid", n: "Экваторын тор, эклиптик", bool: true, v: true },
    ],
    actions: [{ k: "aim", n: "Од руу чиглүүлэх", icon: "arrow" }, { k: "rec", n: "Хэмжилтийг бүртгэх", pri: true, icon: "plus" }, { k: "out", n: "Гаднаас / дотроос харах", icon: "eye" }],
    cols: ["Од", "LST", "t", "α = LST − t", "δ", "Каталог α / δ", "h / A", "λ / β"],
    reset() { S.clock.jd = SP.jdOf(2026, 12, 24, 14); S.clock.rate = +X.p.rate; lst = lstOf(S.clock.jd, UB.lon); cs.setFrame(UB.lat, lst); ha = +X.p.t * H2R; dc = +X.p.dec * D2R; slew = null; last = null; seen.clear(); nView = 0; setTarget(); place(); card0(); look(0); },
    onParam(k, v) {
      if (k === "rate") { S.clock.rate = +v; return; } if (k === "t") { ha = +v * H2R; slew = null; } if (k === "dec") { dc = +v * D2R; slew = null; }
      if (k === "star") { setTarget(); look(0.8); } if (k === "grid") { eqg.visible = equ.visible = ecl.visible = !!v; mEq.show(v); mE2.show(v); } place();
    },
    onAction(k) {
      if (k === "out") { if (cs.inside) { cs.viewOut([0.55, 0.4, 1], 2.75, 1.2); X.step(5); } else look(1.2); return; }
      if (k === "aim") { if (ti < 0) { X.note("Одны каталог ачаалагдаж байна…"); return; } const ra = cs.data.ra[ti], de = cs.data.dec[ti]; eq2hor(ra, de, UB.lat, lst, o1); if (o1.alt < 0) X.note(tname() + " одоогоор хаяанаас доош (h = " + dg(o1.alt, 1) + ") байна.");
        slew = { u: 0, h0: ha, d0: dc, ra: ra + SP.gauss(rnd) * 1.5 / 60 * D2R / Math.max(0.2, cos(de)), de: de + SP.gauss(rnd) * 1.5 / 60 * D2R }; if (cs.inside) look(1.0); return; }
      if (k === "rec") {
        if (!cs.data) { X.note("Одны каталог ачаалагдаж байна…"); return; } if (slew) { ha = wrapPi(lst - slew.ra); dc = slew.de; slew = null; place(); sync(); }
        nearest(); if (near.i < 0 || near.sep > 2 * D2R) { X.note("Загалмайн 2°-ын дотор тод од алга (хамгийн ойр нь " + d0(near.sep, 1) + "). Эхлээд од руу чиглүүл."); return; }
        const d = cs.data, i = near.i, tm = Math.round(wrapPi(ha) * R2H * 600) / 600 * H2R, dm = Math.round(dc * R2D * 100) / 100 * D2R, lm = Math.round(lst * R2H * 600) / 600 * H2R, am = mod(lm - tm, TAU), nm = nameOf(i);
        eq2hor(am, dm, UB.lat, lm, o1); eq2ecl(am, dm, o2); const err = angSep(am, dm, d.ra[i], d.dec[i]) * R2D * 60;
        X.row([nm, hm(lm), hmS(tm), hm(am), dg(dm), hm(d.ra[i]) + " / " + dg(d.dec[i]), dg(o1.alt, 1) + " / " + d0(o1.az, 1), d0(o2.lon, 1) + " / " + dg(o2.lat, 1)]);
        last = { nm, lm, tm, am, dm, alt: o1.alt, az: o1.az, lon: o2.lon, lat: o2.lat, err, ra: d.ra[i], dec: d.dec[i] };
        S.card("<h5>" + esc(nm) + " — тооцоолол</h5><table>" + row2("LST", hm(lm)) + row2("t (тойрог)", hmS(tm)) + row2("<b>α = LST − t</b>", "<b>" + hm(am) + "</b>") + row2("<b>δ</b> (тойрог)", "<b>" + dg(dm) + "</b>") + row2("Каталог α", hm(d.ra[i])) + row2("Каталог δ", dg(d.dec[i])) + row2("Зөрүү", err.toFixed(1) + "′") +
          row2("sin h", (sin(UB.lat) * sin(dm)).toFixed(3) + " + " + (cos(UB.lat) * cos(dm) * cos(tm)).toFixed(3)) + row2("h, A", dg(o1.alt, 1) + ", " + d0(o1.az, 1)) + row2("sin β", (sin(dm) * cos(EPS)).toFixed(3) + " − " + (cos(dm) * sin(EPS) * sin(am)).toFixed(3)) + row2("λ, β", d0(o2.lon, 1) + ", " + dg(o2.lat, 1)) + "</table>");
        const was = seen.has(i); seen.add(i); X.step(1); X.step(2); if (was) X.step(3); if (seen.size >= 3) { X.step(4); X.result("Тойргоос уншсан <b>t</b> хугацаа өнгөрөх тусам өсдөг (цагт 15°) боловч <b>α = LST − t</b> ба <b>δ</b> өөрчлөгдөхгүй — экваторын координат одтой «наалдсан» байдаг тул каталогт яг энэ хоёр тоог бичдэг. Таны хэмжилт каталогоос хэдхэн нумын минутаар зөрж байгаа нь тойргийн уншилт (0.1м ≈ 1.5′) ба чиглүүлэлтийн алдаа юм. (α, δ) мэдэгдэж байвал дурын газар (φ), дурын агшинд (LST) одны өндөр h, азимут A-г, мөн эклиптикийн λ, β-г томьёогоор тооцож болно — дуран удирдах программ яг ингэж ажилладаг."); }
      }
    },
    tick(dt) {
      const l0 = lst; lst = lstOf(S.clock.jd, UB.lon); cs.setFrame(UB.lat, lst);
      if (slew) { slew.u = Math.min(1, slew.u + dt / 1.3); const e = ease(slew.u), h1 = wrapPi(lst - slew.ra); ha = slew.h0 + wrapPi(h1 - slew.h0) * e; dc = slew.d0 + (slew.de - slew.d0) * e; if (slew.u >= 1) { slew = null; X.step(0); sync(); } }
      else if (X.p.drive) ha = wrapPi(ha + wrapPi(lst - l0));
      place(); syncT += dt; if (syncT > 0.3 && !slew) { syncT = 0; sync(); }
    },
    read() { nearest(); const sepT = ti >= 0 ? angSep(lst - ha, dc, cs.data.ra[ti], cs.data.dec[ti]) : NaN;
      return [["Одны цаг LST", hm(lst), ""], ["Цагийн өнцөг t", hmS(ha), ""], ["Хазайлт δ", dg(dc), ""], ["α = LST − t", hm(lst - ha), ""], ["Зорилтоос зөрүү", Number.isFinite(sepT) ? (sepT * R2D < 1 ? (sepT * R2D * 60).toFixed(1) + "′" : d0(sepT, 1)) : "—", ""], ["Загалмайд", near.i >= 0 && near.sep < 2 * D2R ? nameOf(near.i) : "од алга", ""]]; },
    busy: () => !!slew,
    snap: () => ({ ha, dc }), load(s) { if (Number.isFinite(s.ha) && Number.isFinite(s.dc)) { ha = s.ha; dc = clamp(s.dc, -PI / 2, PI / 2); place(); sync(true); } },
  };
} };

/* ======================= m04 — Азимут ба өндөр өнцөг =======================
   Теодолитоор одны азимут A (хойдоос зүүн тийш), өндөр h-г шөнийн турш хэмжинэ. Өргөрөг φ-г −90°…+90° хооронд сольж одны өдөр тутмын зам хэрхэн өөрчлөгдөхийг харна.
   Одны мөр — тод 300 одны сүүлийн 3 цагийн зам (хазайлтын параллелийн 45°-ын нум). */
const TG4 = ["Alp Aur", "Alp UMi", "Alp CMa", "Alp Lyr", "Alp Ori", "Alp UMa", "Alp Boo", "Alp Aql", "Alp Car", "Alp1 Cen"];
MODES.m04 = { title: "Азимут ба өндөр өнцөг", scene: GROUND_SCENE(1 / 96, 62), make(S, X) {
  const T = S.T, cs = csphere(S, { R: 600, mw: 0.55, c1: "#1a261f", c2: "#2e3b31", seed: 17 }), th = theodolite(S, 1.8); S.V.scene.background = new T.Color(0x000000); S.root.add(th.g);
  S.body({ k: "theo", n: "Теодолит", r: 0.14, pos: [0, 2.25, 0], color: "#d9a521", flat: true, label: false }); S.target({ k: "sph", n: "Тэнгэрийн бөмбөрцөг (гаднаас)", pos: [0, 0, 0], r: 600, dir: [0.55, 0.4, 1], dist: 2.75 });
  const hz = cs.horizon(), hg = cs.grid(cs.hor, [0, 1, 0], "#2f9e77", 0.25, 30, 6), equ = cs.circle(cs.g, [0, 1, 0], PI / 2, "#60a5fa", 0.5);
  cs.mark("g", new T.Vector3(0, 594, 0), "Тэнгэрийн хойд туйл", "#93c5fd"); cs.mark("g", new T.Vector3(0, -594, 0), "Тэнгэрийн өмнөд туйл", "#93c5fd"); cs.mark("g", cs.eq(0, 0, new T.Vector3(), 0.99), "Тэнгэрийн экватор", "#93c5fd");
  const ret = cs.reticle(cs.gs, "#fde047", 1.3 * D2R), beam = S.line([[0, 0, 0], [0, 1, 0]], { color: "#86efac", opacity: 0.5 }); beam.frustumCulled = false;
  const altArc = cs.arc(cs.hor, 33, "#f472b6", 0.95), azArc = cs.arc(cs.hor, 65, "#22d3ee", 0.95), par = cs.arc(cs.g, 181, "#fde047", 0.35);
  const sl = new T.Vector3(0, 600, 0), mS = cs.mark("gs", sl, "", "#fde047"), v1 = new T.Vector3(), v2 = new T.Vector3(), tv = new T.Vector3(), o1 = {};
  let trails = null, ti = -1, lst = 0, lat = UB.lat, A = 0, h = 0.5, H = 0, lastQ = 1e9, pol = [], nRow = 0; const types = new Set();
  const tname = () => NAMED[X.p.star] || X.p.star;
  const typeOf = (dec) => { const s = lat < 0 ? -1 : 1, lim = PI / 2 - Math.abs(lat); return s * dec > lim ? "үл жаргах" : s * dec < -lim ? "үл мандах" : "мандаж жаргадаг"; };
  cs.onData((d) => { // одны мөр
    const N = Math.min(d.n, S.lo ? 220 : 320), K = 12, pos = new Float32Array(N * K * 6), cl = new Float32Array(N * K * 6), a = new T.Vector3(), b = new T.Vector3();
    for (let i = 0; i < N; i++) { const c = SP.tempRGB(SP.bv2T(d.bv[i])), br = clamp(1.25 - 0.22 * d.mag[i], 0.3, 1.3); for (let j = 0; j < K; j++) { cs.eq(d.ra[i] + (j / K) * PI / 4, d.dec[i], a, 0.997); cs.eq(d.ra[i] + ((j + 1) / K) * PI / 4, d.dec[i], b, 0.997); const o = (i * K + j) * 6, f0 = br * (1 - j / K) ** 1.5 * 0.5, f1 = br * (1 - (j + 1) / K) ** 1.5 * 0.5;
      pos.set([a.x, a.y, a.z, b.x, b.y, b.z], o); cl.set([c[0] * f0, c[1] * f0, c[2] * f0, c[0] * f1, c[1] * f1, c[2] * f1], o); } }
    const ge = new T.BufferGeometry(); ge.setAttribute("position", new T.BufferAttribute(pos, 3)); ge.setAttribute("color", new T.BufferAttribute(cl, 3));
    trails = new T.LineSegments(ge, new T.LineBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); trails.frustumCulled = false; trails.renderOrder = -880; trails.visible = !!X.p.trails; cs.gs.add(trails);
    setStar(); upd(); card(); look(0); });
  function setStar() { ti = cs.find(X.p.star); if (ti >= 0) { cs.eq(cs.data.ra[ti], cs.data.dec[ti], sl, 0.99); ret.aim(sl); mS.set("◎ " + tname()); const de = cs.data.dec[ti]; par.set((u, out) => cs.eq(u * TAU, de, out, 0.992)); } ret.show(ti >= 0); mS.show(ti >= 0); par.show(ti >= 0); lastQ = 1e9; X.plotClear(); }
  function upd() {
    lst = lstOf(S.clock.jd, UB.lon); cs.setFrame(lat, lst); if (ti < 0) return; eq2hor(cs.data.ra[ti], cs.data.dec[ti], lat, lst, o1); H = o1.H;
    if (X.p.track) { A = o1.az; h = o1.alt; } const hh = Math.max(h, -0.03); th.set(A, hh); th.tip(v2); cs.hz(A, hh, v1, 0.985); const p = beam.geometry.attributes.position; p.setXYZ(0, v2.x, v2.y, v2.z); p.setXYZ(1, v1.x, v1.y, v1.z); p.needsUpdate = true;
    altArc.set((u, out) => cs.hz(A, hh * u, out, 0.99)); azArc.set((u, out) => cs.hz(A * u, 0.004, out, 0.99));
  }
  function look(sec) { if (ti >= 0 && h > -0.05) cs.wHz(A, Math.max(h, 0.1), tv); else cs.wHz(0, 0.5, tv); cs.viewIn(tv, sec, [0, 3.3, 0], 5.6, 0.2, 0.8, 1.1); }
  function card() { const de = ti >= 0 ? cs.data.dec[ti] : 0, hu = PI / 2 - Math.abs(lat - de), hl = -(PI / 2) + Math.abs(lat + de);
    S.card("<h5>" + esc(tname()) + "</h5><table>" + row2("Хазайлт δ", dg(de)) + row2("Өргөрөг φ", dg(lat, 1)) + row2("Төрөл", typeOf(de)) + row2("Дээд кульминац", "h = " + dg(hu, 1)) + row2("Доод кульминац", "h = " + dg(hl, 1)) + "</table><small>Ягаан нум — өндөр h, цэнхэр нум — азимут A (хойдоос зүүн тийш). Шар тойрог — одны өдөр тутмын зам. Тэнгэрийн туйлын өндөр = φ.</small>"); }
  S.clock.text = () => localStr(S.clock.jd) + " · LST " + hm(lst) + " · φ = " + dg(lat, 1);
  return {
    goal: "Теодолитоор одны <b>азимут A</b> ба <b>өндөр h</b>-г шөнийн турш хэмжиж, хэвтээ координат цаг, газраас хамаарч тасралтгүй өөрчлөгддөгийг харна. <b>Өргөрөг φ</b>-г туйлаас экватор хүртэл сольж, үл жаргах ба мандаж жаргадаг оддыг ялгаж, Алтан гадасны өндрөөс өргөргөө тодорхойлно.",
    kit: ["Теодолит: хэвтээ тойрог (азимут 0–360°), босоо тойрог (өндөр)", "Бодит одот тэнгэр (BSC5), одны мөр (3 цагийн зам)", "Хэвтээ координатын тор, хаяа, тэнгэрийн гол, оргил", "Одны цаг, өргөрөг сонгогч (−90° … +90°)"],
    theory: "<b>Хэвтээ систем</b> ажиглагчийн хаяа, оргилд тулгуурлана: өндөр h (хаяанаас дээш, 0…90°), азимут A (хойд цэгээс зүүн тийш, 0…360°). Оргилын зай z = 90° − h.<br>Дэлхий эргэх тул од бүр тэнгэрийн туйлыг тойрон өдөрт нэг тойрог (хазайлтын параллель) зурна: <b>sin h = sin φ·sin δ + cos φ·cos δ·cos t</b>, t — цагийн өнцөг.<br>Голд дээр (t = 0) хамгийн өндөр: <b>h<sub>дээд</sub> = 90° − |φ − δ|</b>; 12 цагийн дараа <b>h<sub>доод</sub> = |φ + δ| − 90°</b>.<br>δ &gt; 90° − φ бол од <b>хэзээ ч жаргахгүй</b>; δ &lt; −(90° − φ) бол <b>хэзээ ч мандахгүй</b> (хойд хагаст).<br>Тэнгэрийн туйлын өндөр <b>h<sub>P</sub> = φ</b>. Алтан гадас туйлаас 0.7° зайтай тул түүний өндөр ≈ өргөрөг — далайчид ингэж байрлалаа олдог байв.",
    safety: "Тэнгэрийг 600 м радиустай бөмбөгөр болгон загварчилсан. Агаарын хугарал (хаяан дээр ≈ 0.6°), прецессийг тооцоогүй; каталог J2000. Теодолитыг 1.8 дахин томруулсан.",
    steps: ["Капеллаг дагуулж 3–4 удаа «Бүртгэх» дар: A, h хэрхэн өөрчлөгдөж байна вэ? График дээр h(t) муруй зурагдана.", "«Дээд кульминацад аваачих»-ыг дарж h<sub>дээд</sub> = 90° − |φ − δ| биелэхийг шалга.", "Алтан гадасыг сонгож өндрийг нь бүртгэ: h ≈ φ.", "Өргөргийг 90° (туйл), 0° (экватор) болгож одны мөр хэрхэн өөрчлөгдөхийг ажигла; Алтан гадасыг дахин хэмж.", "Сириус (мандаж жаргадаг), Канопус (УБ-д үл мандах) одыг сонгож төрлийг нь харьцуул.", "«Гаднаас харах»-аар хаяаны хавтгай, одны параллель хоёрын огтлолцлыг үз."],
    params: [
      { k: "star", n: "Од", opts: starOpts(TG4), v: TG4[0] },
      { k: "lat", n: "Өргөрөг φ", u: "°", min: -90, max: 90, step: 0.1, v: 47.9 },
      { k: "rate", n: "Цагийн хурд", opts: RATES([1 / 96, 1 / 24, 1 / 1440, 0]), v: 1 / 96 },
      { k: "track", n: "Теодолит одыг дагах", bool: true, v: true }, { k: "trails", n: "Одны мөр (3 цаг)", bool: true, v: true }, { k: "grid", n: "Хэвтээ координатын тор", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "A, h-г бүртгэх", pri: true, icon: "plus" }, { k: "culm", n: "Дээд кульминацад аваачих", icon: "timer" }, { k: "out", n: "Гаднаас / дотроос харах", icon: "eye" }],
    chart: { x: "Цагийн өнцөг t, ц", y: "Өндөр h, °", type: "scatter", series: [{ n: "h(t)", c: "#eab308" }, { n: "Бүртгэсэн", c: "#e11d48" }], xr: [-12, 12], lines: [{ y: 0, n: "Хаяа", c: "#10b981" }] },
    cols: ["φ, °", "Од", "LST", "t", "A, °", "h, °", "Төрөл"],
    reset() { S.clock.jd = SP.jdOf(2026, 12, 24, 14); S.clock.rate = +X.p.rate; lat = +X.p.lat * D2R; pol = []; nRow = 0; types.clear(); hg.visible = !!X.p.grid; if (trails) trails.visible = !!X.p.trails; setStar(); upd(); card(); look(0); },
    onParam(k, v) {
      if (k === "rate") { S.clock.rate = +v; return; } if (k === "lat") { lat = +v * D2R; lastQ = 1e9; X.plotClear(); upd(); card(); if (cs.inside) look(0); if (Math.abs(+v) > 80 || Math.abs(+v) < 10) X.step(3); return; }
      if (k === "star") { setStar(); upd(); card(); if (cs.inside) look(0.8); return; } if (k === "trails") { if (trails) trails.visible = !!v; return; } if (k === "grid") { hg.visible = !!v; return; } upd();
    },
    onAction(k) {
      if (k === "out") { if (cs.inside) { cs.viewOut([0.6, 0.35, 1], 2.75, 1.2); X.step(5); } else look(1.2); return; }
      if (ti < 0) { X.note("Одны каталог ачаалагдаж байна…"); return; }
      if (k === "culm") { S.clock.jd += (-H / TAU) / 1.00273791; upd(); if (cs.inside) look(0.6); X.step(1); return; }
      const de = cs.data.dec[ti], Am = Math.round(o1.az * R2D * 100) / 100, hmv = Math.round(o1.alt * R2D * 100) / 100, ty = typeOf(de);
      X.row([+(lat * R2D).toFixed(1), tname(), hm(lst), hmS(H), Am.toFixed(2), sgn(hmv, 2), o1.alt < 0 ? ty + " (хаяанаас доош)" : ty]); X.plot(1, +(H * R2H).toFixed(3), hmv); nRow++; types.add(ty); X.step(0);
      if (X.p.star === "Alp UMi") { pol.push([lat * R2D, hmv]); X.step(2); }
      if (nRow >= 4) { const pl = pol.length ? " Таны хэмжилтээр Алтан гадасны өндөр " + pol.map((q) => q[1].toFixed(1) + "° (φ = " + q[0].toFixed(1) + "°)").join(", ") + " — өргөрөгтэй ±0.7°-аар таарч байна." : "";
        X.result("Хэвтээ координат (A, h) нь экваторынхаас ялгаатай нь <b>цаг ба газраас хамаарна</b>: од зүүн талаас өндөрсөж, тэнгэрийн гол дээр (t = 0) <b>h<sub>дээд</sub> = 90° − |φ − δ|</b> хүрээд баруун тийш буурна. Туйл дээр (φ = 90°) одод хаяатай зэрэгцээ тойрч, нэг нь ч жаргахгүй; экватор дээр (φ = 0°) бүх од эгц босоо мандаж жаргана. Завсрын өргөрөгт δ &gt; 90° − φ одод үл жаргана (УБ-д Капелла, Долоон бурхан), δ &lt; −(90° − φ) одод хэзээ ч харагдахгүй (Канопус)." + pl); }
    },
    tick() { upd(); if (ti >= 0) { const q = Math.floor(H * R2H * 4); if (q !== lastQ) { lastQ = q; X.plot(0, +(H * R2H).toFixed(3), +(o1.alt * R2D).toFixed(2)); } } },
    read() { const de = ti >= 0 ? cs.data.dec[ti] : 0; return [["Азимут A", d0(A, 2), ""], ["Өндөр h", dg(h), h < 0 ? "хаяанаас доош" : ""], ["Оргилын зай z", d0(PI / 2 - h, 2), ""], ["Цагийн өнцөг t", hmS(H), ""], ["Туйлын өндөр = φ", dg(lat, 1), ""], ["Одны төрөл", ti >= 0 ? typeOf(de) : "—", ""]]; },
    snap: () => ({ A, h }), load(s) { if (Number.isFinite(s.A) && Number.isFinite(s.h) && !X.p.track) { A = s.A; h = s.h; upd(); } },
  };
} };

const GOD_SCENE = (jd, rate) => ({ unit: 0, sky: false, ambient: 0.05, nearMax: 2, extent: 2600, fov: 45, fly: { k: 0.6 }, clock: { jd, rate, show: true } });
// Дэлхийн гадарга дээрх цэг (биетийн нэгж бөмбөрцгийн координат): 0° уртраг +X, зүүн уртраг −Z рүү
const surfPt = (lat, lon, out, k = 1) => out.set(k * cos(lat) * cos(lon), k * sin(lat), -k * cos(lat) * sin(lon));

/* ======================= m02 — Экваторын координатын систем =======================
   Гаднаас харсан тэнгэрийн бөмбөрцөг (туйл дээшээ), төвд нь GMST-ээр эргэх Дэлхий, Улаанбаатарын оргил ба тэнгэрийн гол (Дэлхийтэй хамт эргэнэ).
   Прецесс: оддын орныг эклиптикийн туйлыг тойруулан 50.29″/жил эргүүлнэ (ε тогтмол гэсэн хялбар загвар: мөчлөг 25 772 жил). */
const TG2 = ["Alp UMi", "Alp Lyr", "Alp Dra", "Alp Cyg", "Alp Cep", "Alp CMa", "Alp Ori", "Alp Boo", "Alp Aur"];
MODES.m02 = { title: "Экваторын координатын систем", scene: GOD_SCENE(SP.jdOf(2026, 12, 24, 14), 1 / 144), make(S, X) {
  const T = S.T, R = 600, cs = csphere(S, { R, mw: 0.5, plate: 0.26, plateOnly: true, hole: 92, cutLow: false }), QI = new T.Quaternion(); S.V.scene.background = new T.Color(0x000000);
  const earth = S.planet("earth", { r: 80, pole: [0, 1, 0] }), sun = S.star({ k: "sun", n: "Нар", r: 20, temp: 5772, corona: { size: 3.2, k: 0.4 }, gain: 1.1 });
  { const pin = new T.Mesh(new T.SphereGeometry(0.022, 12, 8), new T.MeshBasicMaterial({ color: 0xff4d4d })); surfPt(UB.lat, UB.lon, pin.position, 1.005); earth.mesh.add(pin); }
  const eqg = cs.grid(cs.g, [0, 1, 0], "#4f79c9", 0.3, 30, 6), equ = cs.circle(cs.g, [0, 1, 0], PI / 2, "#60a5fa", 0.9), ecl = cs.circle(cs.g, [0, cos(EPS), sin(EPS)], PI / 2, "#fbbf24", 0.5), hz = cs.horizon();
  const axis = S.line([[0, -R * 1.08, 0], [0, R * 1.08, 0]], { color: "#93c5fd", opacity: 0.5 }), zen = cs.mkLine(cs.hor, new Float32Array([0, 80, 0, 0, R * 0.99, 0]), "#6ee7b7", 0.6);
  const path = cs.circle(cs.gs, [0, cos(EPS), sin(EPS)], EPS, "#f59e0b", 0.8, 180, 0.99);
  const gm = [cs.mark("g", new T.Vector3(0, R * 1.09, 0), "Тэнгэрийн хойд туйл P", "#93c5fd"), cs.mark("g", new T.Vector3(0, -R * 1.09, 0), "Өмнөд туйл P′", "#93c5fd"), cs.mark("g", cs.eq(0, 0, new T.Vector3(), 1.02), "♈︎ α = 0ц", "#fde68a")];
  for (let hh = 2; hh < 24; hh += 2) gm.push(cs.mark("g", cs.eq(hh * H2R, 0, new T.Vector3(), 1.02), hh + "ц", "#93c5fd"));
  for (const dd of [-60, -30, 30, 60]) gm.push(cs.mark("g", cs.eq(0, dd * D2R, new T.Vector3(), 1.02), (dd > 0 ? "+" : "−") + Math.abs(dd) + "°", "#93c5fd"));
  cs.mark("gs", new T.Vector3(0, cos(EPS), sin(EPS)).multiplyScalar(R * 1.02), "Эклиптикийн туйл", "#fbbf24");
  const ret = cs.reticle(cs.gs, "#fde047", 2.2 * D2R), sl = new T.Vector3(0, R, 0), mS = cs.mark("gs", sl, "", "#fde047");
  const hourC = cs.arc(cs.g, 49, "#f472b6", 0.75), aArc = cs.arc(cs.g, 65, "#fde047", 1), tArc = cs.arc(cs.g, 65, "#22d3ee", 1), dArc = cs.arc(cs.g, 25, "#f472b6", 1);
  const mA = cs.mark("g", (o) => cs.eq(raD / 2, -0.035, o, 1.0), "α", "#fde047"), mTt = cs.mark("g", (o) => cs.eq(lst - H / 2, 0.035, o, 0.97), "t", "#22d3ee"), mD = cs.mark("g", (o) => cs.eq(raD + 0.03, decD / 2, o, 1.0), "δ", "#f472b6");
  const tv = new T.Vector3(), o1 = {}, o2 = {};
  let ti = -1, lst = 0, H = 0, raD = 0, decD = 0, yrs = 0, sweep = null, nRow = 0, close = false, RP = {}; const recT = {}, recY = {};
  /* Бүртгэсэн цэгүүд од бүрээр хадгалагдаж онаар эрэмбэлэгдэнэ (зигзаггүй); одоо сонгосон одных цуваа 1-д. */
  const plotRec = () => { const m = RP[X.p.star]; X.plotSet(1, m ? [...m].sort((a, b) => a[0] - b[0]) : []); };
  const tname = () => NAMED[X.p.star] || X.p.star, pd = () => PI / 2 - decD;
  // «|| 2000» нь 0 онд 2000-ыг авч муруйд үсрэлт гаргадаг байсан
  function coords() { yrs = (Number.isFinite(+X.p.yr) ? +X.p.yr : 2000) - 2000; cs.setEpoch(yrs); if (ti >= 0) { precess(cs.data.ra[ti], cs.data.dec[ti], yrs, o1); raD = o1.ra; decD = o1.dec; } }
  function setStar() { ti = cs.find(X.p.star); if (ti >= 0) { cs.eq(cs.data.ra[ti], cs.data.dec[ti], sl, 1.0); ret.aim(sl); mS.set("◎ " + tname()); } const b = ti >= 0; ret.show(b); mS.show(b); coords(); upd(); }
  function upd() {
    lst = lstOf(S.clock.jd, UB.lon); cs.setFrame(UB.lat, lst, QI); earth.spin(SP.gmst(S.clock.jd)); geoEcl("sun", S.clock.jd, o2); ecl2eq(o2.lon, o2.lat, o2); cs.wEq(o2.ra, o2.dec, sun.pos, 0.93);
    H = wrapPi(lst - raD); hourC.set((u, out) => cs.eq(raD, (u - 0.5) * PI, out, 0.994)); aArc.set((u, out) => cs.eq(raD * u, 0, out, 1.004)); tArc.set((u, out) => cs.eq(lst - H * u, 0, out, 0.975)); dArc.set((u, out) => cs.eq(raD, decD * u, out, 1.004));
  }
  function card() { S.card("<h5>" + esc(tname()) + " · " + (X.p.yr < 0 ? "МЭӨ " + (-X.p.yr) : X.p.yr) + " он</h5><table>" + row2("Шулуун өгсөлт α", hm(raD)) + row2("Хазайлт δ", dg(decD)) + row2("Туйл хүртэл", d0(pd(), 2)) + row2("J2000 α / δ", ti >= 0 ? hm(cs.data.ra[ti]) + " / " + dg(cs.data.dec[ti], 1) : "—") + "</table><small>Шар нум — α (♈︎-ээс зүүн тийш), цэнхэр — цагийн өнцөг t (УБ-ын голдоос), ягаан — δ. Улбар шар тойрог — туйлын 25 800 жилийн зам.</small>"); }
  function view(sec) { if (close && ti >= 0) { cs.wStar(ti, tv); const n = tv.clone().normalize(); S.view({ pos: [n.x * 250 + 40, n.y * 250 - 30, n.z * 250 + 60], target: [tv.x, tv.y, tv.z] }, sec); } else cs.viewOut([0.75, 0.4, 0.5], 3.05, sec); }
  cs.onData(() => { cs.constel(null, "#4d6fa8", 0.4); setStar(); card(); });
  S.clock.text = () => localStr(S.clock.jd) + " (УБ) · LST " + hm(lst);
  return {
    goal: "Тэнгэрийн бөмбөрцгийг гаднаас нь харж, <b>экваторын координат (α, δ)</b> хэрхэн тодорхойлогддогийг судална. Дэлхий эргэхэд одны <b>цагийн өнцөг t</b> цагт 15°-аар өсөх боловч α, δ тогтмол үлдэхийг хэмжинэ. Дараа нь <b>прецессээр</b> тэнгэрийн туйл 26 000 жилд тойрог зурж, «туйлын од» солигддогийг графикаар гаргана.",
    kit: ["Тэнгэрийн бөмбөрцгийн загвар: бодит 9096 од, Сүүн зам", "Экваторын тор (2ц × 30°), тэнгэрийн экватор, эклиптик, ♈︎ цэг", "Төвд эргэх Дэлхий, Улаанбаатарын оргил, тэнгэрийн гол, хаяаны хавтгай", "Эрин (он) сонгогч −13 000 … +15 000", "Одны цаг (LST)"],
    theory: "Дэлхийн экваторын хавтгайг тэнгэрт үргэлжлүүлбэл <b>тэнгэрийн экватор</b>, тэнхлэгийг үргэлжлүүлбэл <b>тэнгэрийн туйл P</b> болно. <b>Хазайлт δ</b> — экватороос туйл руу (±90°); <b>шулуун өгсөлт α</b> — хаврын тэнцлийн цэг ♈︎-ээс (эклиптик экваторыг огтлох цэг) экваторын дагуу зүүн тийш (0–24ц).<br>Ажиглагчийн <b>тэнгэрийн гол</b> (туйл–оргил–өмнөд цэг) Дэлхийтэй хамт эргэнэ. Голдоос одны цагийн тойрог хүртэлх өнцөг — <b>цагийн өнцөг t = LST − α</b>; нэг одны хоногт (23ц 56м 04с) 24ц-аар өснө.<br><b>Прецесс:</b> Нар, Сарны таталцал Дэлхийн товгор экваторыг эргүүлэх тул тэнхлэг эклиптикийн туйлыг ε = 23.44° радиустай тойргоор <b>25 800 жилд</b> нэг тойрно (50.3″/жил). ♈︎ цэг эклиптикийн дагуу ухарч, бүх одны α, δ аажим өөрчлөгдөнө — иймээс каталог бүр эринтэй (J2000).",
    safety: "Бөмбөрцөг бол загвар: одод үнэндээ янз бүрийн зайд. Дэлхий, Нарыг томруулсан. Прецессийг эклиптикийн туйлыг тойрсон жигд эргэлтээр загварчилсан (ε-ийн өөрчлөлт, нутаци, оддын хувийн хөдөлгөөнийг тооцоогүй) — хэдэн мянган жилийн цаана ±1°-ын нарийвчлалтай.",
    steps: ["Вегаг сонгоод цаг гүйж байхад «Бүртгэх»-ийг 2–3 удаа дар: t өсөж, α, δ өөрчлөгдөхгүйг хүснэгтээс хар.", "Өөр од сонгож α (шар нум), δ (ягаан нум)-г торын шошготой тулган унш.", "Эринг −2800 (пирамидын үе), +14 000 болгож туйл хаана очихыг ажигла; α, δ хэрхэн өөрчлөгдсөнийг бүртгэ.", "«26 000 жилийг гүйлгэх»-ийг дарж сонгосон од туйлд хэзээ хамгийн ойртохыг графикаас ол.", "Алтан гадас, Тубан, Вега, Денеб, Альдерамины хамгийн бага зайн оныг харьцуул."],
    params: [
      { k: "star", n: "Од", opts: starOpts(TG2), v: TG2[0] },
      { k: "yr", n: "Эрин (он)", min: -13000, max: 15000, step: 100, v: 2000 },
      { k: "rate", n: "Цагийн хурд", opts: RATES([1 / 144, 1 / 24, 1 / 1440, 0]), v: 1 / 144 },
      { k: "grid", n: "Экваторын тор", bool: true, v: true }, { k: "hor", n: "Ажиглагчийн хаяа, тэнгэрийн гол", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Координатыг бүртгэх", pri: true, icon: "plus" }, { k: "sweep", n: "26 000 жилийг гүйлгэх", icon: "play" }, { k: "view", n: "Одыг ойроос / бүтнээр харах", icon: "eye" }],
    chart: { x: "Он", y: "Тэнгэрийн туйл хүртэлх зай, °", type: "both", series: [{ n: "Прецессийн гүйлгээ", c: "#f59e0b" }, { n: "Бүртгэсэн", c: "#e11d48" }], lines: [{ y: 0, n: "Туйл", c: "#60a5fa" }] },
    cols: ["Он", "Од", "LST", "t", "α", "δ", "Туйл хүртэл, °"],
    reset() { S.clock.jd = SP.jdOf(2026, 12, 24, 14); S.clock.rate = +X.p.rate; sweep = null; nRow = 0; close = false; RP = {}; for (const k in recT) delete recT[k]; for (const k in recY) delete recY[k]; setStar(); card(); view(0); },
    onParam(k, v) {
      if (k === "rate") { S.clock.rate = +v; return; } if (k === "star") { X.plotSet(0, []); if (sweep) sweep = { u: 0, last: -1 }; plotRec(); setStar(); card(); if (close) view(0.8); return; } if (k === "yr") { coords(); upd(); card(); if (Math.abs(+v - 2000) > 1500) X.step(2); return; }
      if (k === "grid") { eqg.visible = !!v; for (const m of gm) m.show(v); return; } if (k === "hor") { hz.show(v); cs.ground.visible = zen.visible = !!v; return; }
    },
    onAction(k) {
      if (k === "view") { close = !close; view(1.2); return; } if (ti < 0) { X.note("Одны каталог ачаалагдаж байна…"); return; }
      if (k === "sweep") { if (!sweep) { X.plotSet(0, []); sweep = { u: 0, last: -1 }; } return; }
      const nm = tname(); X.row([String(X.p.yr), nm, hm(lst), hmS(H), hm(raD), dg(decD), +(pd() * R2D).toFixed(2)]); (RP[X.p.star] = RP[X.p.star] || new Map()).set(+X.p.yr, +(pd() * R2D).toFixed(2)); plotRec(); nRow++;
      (recT[nm + X.p.yr] || (recT[nm + X.p.yr] = [])).push(H); (recY[nm] || (recY[nm] = new Set())).add(+X.p.yr); if (recT[nm + X.p.yr].length >= 2) X.step(0); if (Object.keys(recY).length >= 2) X.step(1);
      if (nRow >= 4) { X.step(4); X.result("Нэг эринд одны <b>α, δ тогтмол</b>, харин <b>t = LST − α</b> Дэлхийн эргэлтээр цагт 15°-аар өснө — иймээс дурангийн хөтлөгч зөвхөн туйлын тэнхлэгийг эргүүлэхэд хангалттай. Гэвч эринг солиход α, δ өөрчлөгдөнө: туйл эклиптикийн туйлыг <b>23.44° радиустай тойргоор ≈ 25 800 жилд</b> тойрдог. МЭӨ 2800 оны орчим Тубан (Лууны α) туйлаас ≈ 0.2°-т байсан, одоо Алтан гадас 0.7°-т (2100 онд хамгийн ойр ≈ 0.5°), 14 000 онд Вега 5°-т ирнэ. Каталогийн координатыг заавал эринтэй нь (B1950, J2000) бичдэгийн учир энэ."); }
    },
    tick(dt) {
      if (sweep) { sweep.u = Math.min(1, sweep.u + dt / 6); const y = Math.round((-12900 + 25800 * sweep.u) / 300) * 300; if (y !== sweep.last) { sweep.last = y; X.setParam("yr", y); coords(); card(); X.plot(0, y, +(pd() * R2D).toFixed(2)); } if (sweep.u >= 1) { sweep = null; card(); X.step(3); if (close) view(0.6); } }
      upd();
    },
    read() { const p = pd() * R2D; return [["Одны цаг LST", hm(lst), ""], ["Цагийн өнцөг t", hmS(H), ""], ["Шулуун өгсөлт α", hm(raD), ""], ["Хазайлт δ", dg(decD), ""], ["Туйл хүртэл", p.toFixed(2), "°"], ["Эрин", X.p.yr < 0 ? "МЭӨ " + (-X.p.yr) : String(X.p.yr), "он"]]; },
    busy: () => !!sweep,
    snap: () => ({ close }), load(s) { if (typeof s.close === "boolean" && s.close !== close) { close = s.close; view(0); } },
  };
} };

/* ======================= m03 — Эклиптикийн координатын систем =======================
   Эклиптикийн хавтгай хэвтээ. Нар, Сар, гаригуудын геоцентр чиглэлийг kit-ийн эфемеридээс (JPL-ийн ойролцоо элемент, J2000 эклиптик) тооцож бөмбөрцөг дээр тавина.
   Дэлхийн тэнхлэг эклиптикийн туйлаас ε = 23.44° хазгай. */
const OB3 = [["sun", "Нар"], ["moon", "Сар"], ["mercury", "Буд"], ["venus", "Сугар"], ["mars", "Ангараг"], ["jupiter", "Бархасбадь"], ["saturn", "Санчир"]];
MODES.m03 = { title: "Эклиптикийн координатын систем", scene: GOD_SCENE(SP.jdOf(2026, 3, 1), 5), make(S, X) {
  const T = S.T, R = 600, cs = csphere(S, { R, mw: 0.5, plateOnly: true, cutLow: false }), QE = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -EPS), PE = new T.Vector3(0, cos(EPS), sin(EPS)); S.V.scene.background = new T.Color(0x000000);
  cs.ground.visible = false; cs.hills.visible = false; cs.setFrame(0, 0, QE);
  const o1 = {}, o2 = {}, tv = new T.Vector3();
  const ecv = (lon, lat, out, k = 1) => { ecl2eq(lon, lat, o1); return cs.eq(o1.ra, o1.dec, out, k); };
  const earth = S.planet("earth", { r: 56, pole: [0, cos(EPS), -sin(EPS)] }), sun = S.star({ k: "sun", n: "Нар", r: 22, temp: 5772, corona: { size: 3.2, k: 0.4 }, gain: 1.1 });
  const RB = { moon: 9, mercury: 7, venus: 9, mars: 8, jupiter: 15, saturn: 12 }, bod = { sun }; for (const k in RB) bod[k] = S.planet(k, { r: RB[k], flat: true, atm: null });
  cs.circle(cs.g, PE, PI / 2, "#fbbf24", 1); const eclg = cs.grid(cs.g, PE, "#a8842a", 0.24, 30, 6), belt = [cs.circle(cs.g, PE, (90 - 8.5) * D2R, "#fbbf24", 0.3), cs.circle(cs.g, PE, (90 + 8.5) * D2R, "#fbbf24", 0.3)];
  const equ = cs.circle(cs.g, [0, 1, 0], PI / 2, "#60a5fa", 0.75), axis = cs.mkLine(cs.g, new Float32Array([0, -R * 1.06, 0, 0, R * 1.06, 0]), "#93c5fd", 0.5), eax = cs.mkLine(cs.g, new Float32Array([-PE.x * R * 1.06, -PE.y * R * 1.06, -PE.z * R * 1.06, PE.x * R * 1.06, PE.y * R * 1.06, PE.z * R * 1.06]), "#fbbf24", 0.4);
  cs.mark("g", PE.clone().multiplyScalar(R * 1.08), "Эклиптикийн туйл", "#fde68a"); cs.mark("g", new T.Vector3(0, R * 1.08, 0), "Тэнгэрийн туйл P", "#93c5fd"); cs.mark("g", cs.eq(0, 0, new T.Vector3(), 1.03), "♈︎ λ = 0°", "#fde68a"); cs.mark("g", cs.eq(8 * H2R, 0, new T.Vector3(), 1.02), "Тэнгэрийн экватор", "#93c5fd");
  const lm = []; for (let l = 30; l < 360; l += 30) lm.push(cs.mark("g", ecv(l * D2R, -0.02, new T.Vector3(), 1.03), l + "°", "#fde68a"));
  const lArc = cs.arc(cs.g, 91, "#fde047", 1), bArc = cs.arc(cs.g, 17, "#f472b6", 1), mer = cs.arc(cs.g, 49, "#f472b6", 0.45), dArc = cs.arc(cs.g, 17, "#60a5fa", 1);
  const zl = []; let cl = null, key = "sun", lon = 0, lat = 0, ra = 0, dec = 0, dist = 1, dl = 0, lastS = -1, lastP = 1e9, nRow = 0, close = false; const sunD = [], plB = [];
  cs.onData(() => { cl = cs.constel(["Ari", "Tau", "Gem", "Cnc", "Leo", "Vir", "Lib", "Sco", "Sgr", "Cap", "Aqr", "Psc", "Ori", "UMa", "CMa"], "#5f86c8", 0.6); for (const k in ZNAME) if (cl.cen[k]) zl.push(cs.mark("gs", cl.cen[k].clone().multiplyScalar(1.03).add(tv.copy(PE).multiplyScalar(-R * 0.09)), ZNAME[k], "#8fb0e8")); for (const m of zl) m.show(!!X.p.zod); cl.visible = !!X.p.zod; });
  function upd() {
    const jd = S.clock.jd; for (const k in bod) { geoEcl(k, jd, o2); ecv(o2.lon, o2.lat, tv, 0.93); cs.toWorld("g", bod[k].pos.copy(tv)); }
    earth.spin(Math.abs(S.clock.rate) > 0.05 ? S.t * 0.25 : SP.gmst(jd));
    geoEcl(key, jd, o2); lon = o2.lon; lat = o2.lat; dist = o2.d; ecl2eq(lon, lat, o1); ra = o1.ra; dec = o1.dec; const a = geoEcl(key, jd + 0.5, {}), b = geoEcl(key, jd - 0.5, {}); dl = wrapPi(a.lon - b.lon);
    lArc.set((u, out) => ecv(lon * u, 0, out, 1.004)); bArc.set((u, out) => ecv(lon, lat * u, out, 1.004)); mer.set((u, out) => ecv(lon, (u - 0.5) * PI, out, 0.995)); dArc.set((u, out) => cs.eq(ra, dec * u, out, 0.985));
  }
  const oname = () => (OB3.find((q) => q[0] === key) || OB3[0])[1];
  function card() { S.card("<h5>" + esc(oname()) + "</h5><table>" + row2("Эклиптикийн уртраг λ", d0(lon, 2)) + row2("Эклиптикийн өргөрөг β", dg(lat, 2)) + row2("Шулуун өгсөлт α", hm(ra)) + row2("Хазайлт δ", dg(dec, 2)) + row2("Дэлхийгээс зай", key === "moon" ? fmt.num(dist * 149597870.7, 4) + " км" : fmt.num(dist, 4) + " а.н.") + "</table><small>Шар нум — λ (♈︎-ээс эклиптикийн дагуу), ягаан — β, цэнхэр — хазайлт δ. Шар бүс — зурхайн бүс (β = ±8.5°).</small>"); }
  function view(sec) { if (close) { const p = bod[key].pos, n = tv.copy(p).normalize(); S.view({ pos: [-n.x * 150, 115 - n.y * 150, -n.z * 150], target: [p.x * 0.5, p.y * 0.5, p.z * 0.5] }, sec); } else cs.viewOut([0.32, 0.4, 1], 3.05, sec); }
  let cardT = 0;
  return {
    goal: "Нар, Сар, гаригуудын тэнгэр дэх байрлалыг <b>эклиптикийн координат (λ, β)</b>-аар хэмжинэ. Нар жилд эклиптикийг нэг тойрохдоо хазайлт нь синусоидоор өөрчлөгдөхийг графикаар гаргаж, далайцаас <b>эклиптикийн хазайлт ε = 23.44°</b>-ыг тодорхойлно. Гаригууд яагаад үргэлж зурхайн бүсэд байдгийг β-гаас нь харна.",
    kit: ["Тэнгэрийн бөмбөрцгийн загвар (эклиптик хэвтээ), бодит одод", "Эклиптикийн тор (30°), зурхайн 12 оршин, зурхайн бүс ±8.5°", "Нар, Сар, Буд–Санчир гаригууд (JPL-ийн элементээр тооцсон геоцентр байрлал)", "Хазгай тэнхлэгтэй Дэлхий, тэнгэрийн экватор", "Огноо гүйлгэгч"],
    theory: "<b>Эклиптик</b> — Дэлхийн тойрог замын хавтгай тэнгэрийн бөмбөрцгийг огтлох их тойрог; Дэлхийгээс харахад Нар жилийн турш яг энэ тойргоор явна. <b>Уртраг λ</b> — ♈︎ цэгээс эклиптикийн дагуу зүүн тийш (0–360°), <b>өргөрөг β</b> — эклиптикээс туйл руу (±90°). Нарын хувьд β = 0, λ өдөрт ≈ 0.986°-аар өснө.<br>Тэнгэрийн экватор эклиптиктэй <b>ε = 23.44°</b> өнцөг үүсгэх тул Нарны хазайлт <b>sin δ = sin ε · sin λ</b>: хаврын тэнцэл (λ = 0°) δ = 0; зуны туйл (90°) δ = +ε; намрын тэнцэл (180°); өвлийн туйл (270°) δ = −ε.<br>Гаригуудын тойрог замын хавтгай эклиптикээс хэдхэн градус хазайдаг (Буд 7.0°, Сугар 3.4°, Ангараг 1.8°, Бархасбадь 1.3°, Санчир 2.5°; Сар 5.1°) тул тэд үргэлж зурхайн бүсэд харагдана. Хөрвүүлэлт: sin β = sin δ cos ε − cos δ sin ε sin α.",
    safety: "Нар, Сар, гариг, Дэлхийг бөмбөрцөг дээр томруулж тавьсан (жинхэнэ зай биш — зөвхөн чиглэл бодит). Координат J2000 эринийх (2026 онд тэнцлийн цэг ≈ 0.37° шилжсэн). Сарын байрлал ±0.3° нарийвчлалтай хялбар онолоор.",
    steps: ["Нарыг сонгож жилийн турш гүйлгэ: график дээр δ(λ) синусоид зурагдана.", "«Дараагийн тэнцэл / туйлын цэг»-ээр 4 онцгой цэгт очиж бүртгэ; зуны туйл дээрх δ = ε.", "Ангараг эсвэл Бархасбадийг сонгож λ, β-г хэд хэдэн огноонд бүртгэ: |β| хэдээс хэтрэхгүй байна вэ?", "λ буурч байвал гариг «ухарч» байна — заалтаас ажигла.", "«Дэлхийгээс харах»-аар зурхайн оршнуудын дунд гаригуудыг эгнэн байгааг хар."],
    params: [
      { k: "obj", n: "Биет", opts: OB3, v: "sun" },
      { k: "rate", n: "Цагийн хурд", opts: RATES([5, 20, 1, 0]), v: 5 },
      { k: "grid", n: "Эклиптикийн тор", bool: true, v: true }, { k: "zod", n: "Зурхайн оршнууд", bool: true, v: true }, { k: "equ", n: "Тэнгэрийн экватор", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "λ, β-г бүртгэх", pri: true, icon: "plus" }, { k: "next", n: "Дараагийн тэнцэл / туйлын цэг", icon: "timer" }, { k: "view", n: "Дэлхийгээс / гаднаас харах", icon: "eye" }],
    chart: { x: "Эклиптикийн уртраг λ, °", y: "δ ба β, °", type: "scatter", series: [{ n: "Нарны хазайлт δ(λ)", c: "#f59e0b" }, { n: "Гаригийн өргөрөг β(λ)", c: "#e11d48" }], xr: [0, 360], lines: [{ y: 23.44, n: "+ε", c: "#60a5fa" }, { y: -23.44, n: "−ε", c: "#60a5fa" }] },
    cols: ["Огноо", "Биет", "λ, °", "β, °", "α", "δ, °"],
    reset() { S.clock.jd = SP.jdOf(2026, 3, 1); S.clock.rate = +X.p.rate; key = X.p.obj; nRow = 0; close = false; lastS = -1; lastP = 1e9; sunD.length = 0; plB.length = 0; upd(); card(); view(0); },
    onParam(k, v) {
      if (k === "rate") { S.clock.rate = +v; return; } if (k === "obj") { key = v; lastP = 1e9; upd(); card(); if (close) view(0.8); return; }
      if (k === "grid") { eclg.visible = !!v; for (const m of lm) m.show(v); return; } if (k === "zod") { if (cl) cl.visible = !!v; for (const m of zl) m.show(v); belt[0].visible = belt[1].visible = !!v; return; } if (k === "equ") { equ.visible = axis.visible = !!v; return; }
    },
    onAction(k) {
      if (k === "view") { close = !close; view(1.2); X.step(4); return; }
      if (k === "next") { let jd = S.clock.jd; const s = geoEcl("sun", jd, {}), tgt = (Math.floor(s.lon / (PI / 2) + 1e-6) + 1) * (PI / 2); for (let i = 0; i < 6; i++) { const q = geoEcl("sun", jd, {}); let dlo = wrapPi(tgt - q.lon); if (i === 0 && dlo < 0) dlo += TAU; jd += dlo * R2D / 0.9856; } S.clock.jd = jd; upd(); card(); X.step(1); return; }
      X.row([fmt.date(S.clock.jd), oname(), +(lon * R2D).toFixed(2), sgn(lat * R2D, 2), hm(ra), sgn(dec * R2D, 2)]); nRow++;
      if (key === "sun") sunD.push(Math.abs(dec * R2D)); else { plB.push(Math.abs(lat * R2D)); X.step(2); }
      if (nRow >= 4) { const e = sunD.length ? Math.max(...sunD) : NaN, bm = plB.length ? Math.max(...plB) : NaN;
        X.result("Нар эклиптикийн дагуу жилд 360° явах тул β = 0, харин хазайлт нь <b>sin δ = sin ε·sin λ</b> хуулиар хэлбэлзэнэ" + (Number.isFinite(e) ? " — таны бүртгэсэн хамгийн их |δ| = <b>" + e.toFixed(2) + "°</b> (ε = 23.44°; яг туйлын цэг дээр хэмжвэл тэнцэнэ)" : "") + ". Энэ хазайлт л улирлыг үүсгэдэг. Сар, гаригуудын тойрог замын хавтгай эклиптикээс бага хазайдаг тул тэд <b>зурхайн бүсээс гардаггүй</b>" + (Number.isFinite(bm) ? " (таны хэмжсэн хамгийн их |β| = " + bm.toFixed(2) + "°)" : "") + ". Иймд Нарны аймгийн биетийн байрлалыг эклиптикийн (λ, β)-аар, оддыг экваторын (α, δ)-аар өгөх нь тохиромжтой; хооронд нь ε-ээр эргүүлэх хувиргалтаар шилжинэ."); }
    },
    tick(dt) {
      upd(); const s = geoEcl("sun", S.clock.jd, o2), q = Math.floor(s.lon * R2D / 5); if (q !== lastS) { lastS = q; ecl2eq(s.lon, 0, o1); X.plot(0, +(s.lon * R2D).toFixed(1), +(o1.dec * R2D).toFixed(2)); if (s.lon > 0.05 && nRow === 0 && q > 30) X.step(0); }
      if (key !== "sun") { const p = Math.floor(lon * R2D / 2); if (p !== lastP) { lastP = p; X.plot(1, +(lon * R2D).toFixed(1), +(lat * R2D).toFixed(2)); } if (dl < 0 && key !== "moon") X.step(3); }
      cardT += dt; if (cardT > 0.5) { cardT = 0; card(); }
    },
    read() { return [["Огноо", fmt.date(S.clock.jd), ""], ["Уртраг λ", d0(lon, 2), ""], ["Өргөрөг β", dg(lat, 2), ""], ["Хазайлт δ", dg(dec, 2), ""], ["λ-ийн өөрчлөлт", (dl * R2D).toFixed(3), "°/хоног"], ["Хөдөлгөөн", key === "sun" || key === "moon" || dl >= 0 ? "шууд (зүүн тийш)" : "ухрах", ""]]; },
    snap: () => ({ close }), load(s) { if (typeof s.close === "boolean" && s.close !== close) { close = s.close; view(0); } },
  };
} };

/* ======================= m05 — Одны газрын зураг боловсруулах =======================
   Бөмбөрцөг (R = 300) дээрх каталогийн оддыг хойд туйлд шүргэсэн хавтгайд проекцлоно: зургийн төв — тэнгэрийн хойд туйл, азимут = α, төвөөс зай r(c), c = 90° − δ.
   Стереограф — өмнөд туйлаас, гномон — төвөөс, ортограф — параллель цацрагаар (геометрийн проекц, цацраг нь шулуун); тэнцүү зайт азимутал r = R·c — тооцооллын проекц (планисферт түгээмэл).
   Зургийг доороос нь (бөмбөрцгийн талаас) харахад тэнгэр шиг зөв чиглэлтэй; дээрээс нь харвал толин тусгал болно. */
const PAIRS = [["Alp UMa", "Bet UMa"], ["Alp UMi", "Alp UMa"], ["Alp Lyr", "Alp Cyg"], ["Alp Lyr", "Alp Aql"], ["Alp Ori", "Bet Ori"], ["Alp Aur", "Alp Tau"], ["Alp CMa", "Alp CMi"], ["Alp Boo", "Alp Vir"]];
MODES.m05 = { title: "Одны газрын зураг боловсруулах", scene: { unit: 0, sky: false, sun: false, ambient: 0.05, nearMax: 2, extent: 3200, fov: 45, fly: { k: 0.6 } }, make(S, X) {
  const T = S.T, R = 300, cs = csphere(S, { R, mw: 0.42, plateOnly: true, cutLow: false, nearK: 0.5 }), QI = new T.Quaternion(); S.V.scene.background = new T.Color(0x000000);
  cs.ground.visible = false; cs.hills.visible = false;
  S.body({ k: "cen", n: "Бөмбөрцгийн төв", r: 3, color: "#3a4352", flat: true, label: false }); const lamp = S.body({ k: "lamp", n: "Проекцийн төв (гэрэл)", r: 6, pos: [0, -R, 0], color: "#ffe9a8", flat: true }); S.glow(lamp, { size: 46, color: "#ffd27a", k: 0.55, fall: 2.2 });
  S.target({ k: "chart", n: "Зургийн хавтгай", pos: [0, R, 0], r: 320, dir: [0.3, -0.5, 1] });
  cs.grid(cs.g, [0, 1, 0], "#4f79c9", 0.24, 30, 6); cs.circle(cs.g, [0, 1, 0], PI / 2, "#60a5fa", 0.7); const hz = cs.horizon("#34d399");
  cs.mark("g", new T.Vector3(0, R * 0.9, 0), "P", "#93c5fd");
  const cw = [0, 1, 2, 3].map(() => new T.Vector3()), cwM = ["Х", "З", "Ө", "Б"].map((t, i) => S.mark(() => cw[i], t, { color: "#6ee7b7" }));
  const ch = new T.Group(); ch.position.set(0, R, 0); S.root.add(ch);
  const disc = new T.Mesh(new T.CircleGeometry(1, 96), new T.MeshBasicMaterial({ color: new T.Color("#0a1730"), transparent: true, opacity: 0.6, side: T.DoubleSide, depthWrite: false })); disc.rotation.x = -PI / 2; disc.renderOrder = -6; ch.add(disc);
  const rim = cs.mkLine(ch, new Float32Array(129 * 3), "#93c5fd", 0.9), NG = 4 * 96 + 12, gArr = new Float32Array(NG * 6), cgrid = cs.mkLine(ch, gArr, "#4f79c9", 0.45, true), horL = cs.mkLine(ch, new Float32Array(181 * 3), "#34d399", 0.95);
  const NR = 18, rays = cs.mkLine(S.root, new Float32Array(NR * 6), "#ffd27a", 0.38, true), mapL = cs.mkLine(ch, new Float32Array(6), "#f87171", 1), mapG = cs.mkLine(ch, new Float32Array(33 * 3), "#fde047", 0.9), gcArc = cs.arc(cs.gs, 33, "#fde047", 1);
  mapL.renderOrder = 4; mapL.material.depthTest = false;
  const r1 = cs.reticle(cs.gs, "#fde047", 2.4 * D2R), r2 = cs.reticle(cs.gs, "#fde047", 2.4 * D2R), sA = new T.Vector3(0, R, 0), sB = new T.Vector3(0, R, 0), cA = new T.Vector3(), cB = new T.Vector3(), mA = cs.mark("gs", sA, "", "#fde047"), mB = cs.mark("gs", sB, "", "#fde047");
  const cMk = [S.mark(() => wA, "", { color: "#fca5a5" }), S.mark(() => wB, "", { color: "#fca5a5" })], wA = new T.Vector3(), wB = new T.Vector3(), tv = new T.Vector3(), tv2 = new T.Vector3(), o1 = {};
  // Тиссогийн тойргууд: бөмбөрцөг дээр 4° радиустай 32 тойрог → зураг дээр эллипс
  const TN = 32, TK = 24, tRa = new Float32Array(TN * TK), tDe = new Float32Array(TN * TK), tSph = new Float32Array(TN * TK * 6), tArr = new Float32Array(TN * TK * 6);
  { let q = 0; const c = new T.Vector3(), u = new T.Vector3(), w = new T.Vector3(), p = new T.Vector3(), rho = 4 * D2R; for (const dd of [60, 30, 0, -30]) for (let i = 0; i < 8; i++) { cs.eq((i * 3 + 1.5) * H2R, dd * D2R, c, 1 / R); u.set(0, 1, 0).cross(c).normalize(); w.crossVectors(c, u);
      for (let j = 0; j < TK; j++) { const t = (j / TK) * TAU; p.copy(c).multiplyScalar(cos(rho)).addScaledVector(u, sin(rho) * cos(t)).addScaledVector(w, sin(rho) * sin(t)); tRa[q] = Math.atan2(-p.z, p.x); tDe[q] = Math.asin(clamp(p.y, -1, 1)); q++; } }
    for (let n = 0; n < TN; n++) for (let j = 0; j < TK; j++) { const a = n * TK + j, b = n * TK + (j + 1) % TK; cs.eq(tRa[a], tDe[a], tv, 0.99); cs.eq(tRa[b], tDe[b], tv2, 0.99); tSph.set([tv.x, tv.y, tv.z, tv2.x, tv2.y, tv2.z], a * 6); } }
  const tisS = cs.mkLine(cs.gs, tSph, "#fb923c", 0.75, true), tisC = cs.mkLine(ch, tArr, "#fb923c", 0.95, true);
  let P = PROJ.stereo, cm = 2, rc = 1, lst = 3.3 * H2R, lat = UB.lat, ia = -1, ib = -1, cst = null, cline = null, cstars = null, cuni = null, printV = false, meas = null, nRow = 0; const used = new Set();
  const cpos = (ra, dec, out, y = 0.6) => { const c = PI / 2 - dec, r = P.r(Math.min(c, cm)) * R; return out.set(r * cos(ra), y, -r * sin(ra)); };
  function reproject() {
    P = PROJ[X.p.proj] || PROJ.stereo; cm = P.cmax * D2R; rc = P.r(cm) * R; disc.scale.setScalar(rc); setLine(rim, 129, (i, v) => v.set(rc * cos(i / 128 * TAU), 0.3, rc * sin(i / 128 * TAU)), tv);
    let q = 0; for (const dd of [60, 30, 0, -30]) { const c = (90 - dd) * D2R; if (c > cm + 1e-6) continue; const r = P.r(c) * R; for (let i = 0; i < 96; i++) { const a = i / 96 * TAU, b = (i + 1) / 96 * TAU; gArr.set([r * cos(a), 0.3, r * sin(a), r * cos(b), 0.3, r * sin(b)], q * 6); q++; } }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; gArr.set([0, 0.3, 0, rc * cos(a), 0.3, -rc * sin(a)], q * 6); q++; } cgrid.geometry.attributes.position.needsUpdate = true; cgrid.geometry.setDrawRange(0, q * 2);
    for (let i = 0; i < TN * TK; i++) { const n = Math.floor(i / TK), b = n * TK + ((i - n * TK) + 1) % TK, vis = PI / 2 - tDe[i] < cm && PI / 2 - tDe[b] < cm; cpos(tRa[i], tDe[i], tv, 0.8); cpos(tRa[b], tDe[b], tv2, 0.8); if (!vis) tv2.copy(tv); tArr.set([tv.x, tv.y, tv.z, tv2.x, tv2.y, tv2.z], i * 6); } tisC.geometry.attributes.position.needsUpdate = true;
    const d = cs.data; if (d && cstars) { const pa = cstars.geometry.attributes.position, ma = cstars.geometry.attributes.aMag; for (let i = 0; i < cs.n; i++) { const ok = PI / 2 - d.dec[i] <= cm; cpos(d.ra[i], d.dec[i], tv); pa.setXYZ(i, tv.x, tv.y, tv.z); ma.setX(i, ok ? d.mag[i] : 99); } pa.needsUpdate = ma.needsUpdate = true; }
    if (d && cline && cst) { const pa = cline.geometry.attributes.position; for (let k = 0; k < cst.length; k += 2) { const a = cst[k], b = cst[k + 1], ok = PI / 2 - d.dec[a] <= cm && PI / 2 - d.dec[b] <= cm; cpos(d.ra[a], d.dec[a], tv, 0.5); cpos(d.ra[b], d.dec[b], tv2, 0.5); if (!ok) tv2.copy(tv); pa.setXYZ(k, tv.x, tv.y, tv.z); pa.setXYZ(k + 1, tv2.x, tv2.y, tv2.z); } pa.needsUpdate = true; }
    lamp.show(P.lamp === -1 || P.lamp === 0); if (P.lamp === -1) lamp.pos.set(0, -R, 0); else if (P.lamp === 0) lamp.pos.set(0, 0, 0);
    const k1 = [], k2 = []; for (let c = 0; c <= P.cmax + 1e-6; c += 2) { k1.push([c, +((P.kr(c * D2R) - 1) * 100).toFixed(2)]); k2.push([c, +((P.kt(c * D2R) - 1) * 100).toFixed(2)]); } X.plotSet(0, k1); X.plotSet(1, k2);
    horizon(); pair();
  }
  function horizon() { cs.setFrame(lat, lst, QI); setLine(horL, 181, (i, v) => { hor2eq(0, i / 180 * TAU, lat, lst, o1); cpos(o1.ra, o1.dec, v, 0.9); }, tv); for (let i = 0; i < 4; i++) { hor2eq(0.02, i * PI / 2, lat, lst, o1); cpos(o1.ra, o1.dec, cw[i], 1).add(ch.position); cwM[i].show(!!X.p.lab && PI / 2 - o1.dec <= cm); } }
  function pair() {
    const d = cs.data, pr = PAIRS[+X.p.pair] || PAIRS[0]; if (!d) return; ia = d.find(pr[0]); ib = d.find(pr[1]); if (ia < 0 || ib < 0) return;
    cs.eq(d.ra[ia], d.dec[ia], sA, 1); cs.eq(d.ra[ib], d.dec[ib], sB, 1); r1.aim(sA); r2.aim(sB); mA.set(NAMED[pr[0]] || pr[0]); mB.set(NAMED[pr[1]] || pr[1]);
    const tru = sA.angleTo(sB), sn = sin(tru) || 1e-9; gcArc.set((u, out) => out.copy(sA).multiplyScalar(sin((1 - u) * tru) / sn).addScaledVector(sB, sin(u * tru) / sn).multiplyScalar(0.995));
    cpos(d.ra[ia], d.dec[ia], cA, 1); cpos(d.ra[ib], d.dec[ib], cB, 1); const okA = PI / 2 - d.dec[ia] <= cm, okB = PI / 2 - d.dec[ib] <= cm, ok = okA && okB;
    const p = mapL.geometry.attributes.position; p.setXYZ(0, cA.x, cA.y, cA.z); p.setXYZ(1, cB.x, cB.y, cB.z); p.needsUpdate = true; mapL.visible = mapG.visible = ok;
    setLine(mapG, 33, (i, v) => { const u = i / 32; tv2.copy(sA).multiplyScalar(sin((1 - u) * tru) / sn).addScaledVector(sB, sin(u * tru) / sn).normalize(); cpos(Math.atan2(-tv2.z, tv2.x), Math.asin(clamp(tv2.y, -1, 1)), v, 1); }, tv);
    wA.copy(cA).add(ch.position); wB.copy(cB).add(ch.position); cMk[0].set((NAMED[pr[0]] || pr[0]) + "′"); cMk[1].set((NAMED[pr[1]] || pr[1]) + "′"); cMk[0].show(ok && !!X.p.lab); cMk[1].show(ok && !!X.p.lab);
    const mid = tv2.copy(sA).add(sB).normalize(), cmid = Math.acos(clamp(mid.y, -1, 1)), map = cA.distanceTo(cB) / R;
    meas = ok ? { tru, map, cmid, dist: (map / tru - 1) * 100, kr: P.kr(cmid), kt: P.kt(cmid), nm: (NAMED[pr[0]] || pr[0]) + " – " + (NAMED[pr[1]] || pr[1]) } : { tru, nm: (NAMED[pr[0]] || pr[0]) + " – " + (NAMED[pr[1]] || pr[1]) };
    // проекцийн цацраг: хос + тод 16 од
    const ra = rays.geometry.attributes.position; let q = 0; const ray = (i) => { if (q >= NR || PI / 2 - d.dec[i] > cm) return; cpos(d.ra[i], d.dec[i], tv, 0.6).add(ch.position); if (P.lamp === -1) tv2.set(0, -R, 0); else if (P.lamp === 0) tv2.set(0, 0, 0); else cs.eq(d.ra[i], d.dec[i], tv2, 1); ra.setXYZ(q * 2, tv2.x, tv2.y, tv2.z); ra.setXYZ(q * 2 + 1, tv.x, tv.y, tv.z); q++; };
    if (P.lamp !== null && X.p.rays) { ray(ia); ray(ib); for (let i = 0; i < 60 && q < NR; i++) if (i !== ia && i !== ib && d.dec[i] > -0.35) ray(i); } ra.needsUpdate = true; rays.geometry.setDrawRange(0, q * 2);
    card();
  }
  function card() { const m = meas; if (!m) return; S.card("<h5>" + esc(P.n) + " проекц</h5><table>" + row2("Хос", esc(m.nm)) + row2("Бөмбөрцөг дээр", d0(m.tru, 2)) + (m.map != null ? row2("Зураг дээр", d0(m.map, 2)) + row2("<b>Гажилт</b>", "<b>" + sgn(m.dist, 1) + " %</b>") + row2("Радиал k<sub>r</sub>", m.kr.toFixed(3)) + row2("Хөндлөн k<sub>t</sub>", m.kt.toFixed(3)) : row2("Зураг дээр", "хүрээнээс гадна")) + "</table><small>Улбар шар тойргууд бөмбөрцөг дээр бүгд ижил (4°). Зураг дээр хэрхэн сунаж байгааг харьцуул. Ногоон муруй — " + d0(lat, 1) + " өргөргийн хаяа (планисфер).</small>"); }
  function view(sec) { const show = !printV; cs.g.visible = cs.hor.visible = rays.visible = show; cs.marksOff = printV; if (printV) { lamp.show(false); S.view({ pos: [0, R - S.fit(rc * 2.15, rc * 2.15), 0.01], target: [0, R, 0] }, sec); } else { lamp.show(P.lamp === -1 || P.lamp === 0); S.frame({ center: [0, R * 0.3, 0], w: Math.max(rc * 1.3, R * 2.6), h: R * 2.6, dir: [0.5, -0.34, 1] }, sec); } }
  cs.onData((d) => { const l = cs.constel(null, "#4d6fa8", 0.45); cst = l.pairs; cuni = { uPx: cs.stU.uPx, uGain: { value: 1.1 }, uLimit: cs.stU.uLimit, uNear: { value: 1 } }; cstars = cs.starPoints(ch, (i, out) => out.set(0, 0, 0), cuni); cstars.renderOrder = 2;
    cline = cs.mkLine(ch, new Float32Array(cst.length * 3), "#4d6fa8", 0.6, true); cs.limit(+X.p.lim); reproject(); });
  return {
    goal: "Бөмбөрцөг хэлбэртэй тэнгэрийг хавтгай цаасан дээр буулгахад <b>заавал гажилт үүсдэг</b>. Бодит одны каталогийг дөрвөн өөр проекцоор зураг болгож, хоёр одны хоорондох өнцгийг зураг дээр ба бөмбөрцөг дээр хэмжин <b>гажилтыг тоогоор</b> гаргана. Өөрийн өргөргийн хаяаг давхарлаж <b>планисфер</b> (эргэдэг одны зураг) бүтээнэ.",
    kit: ["Тэнгэрийн бөмбөрцөг (бодит BSC5 одод, экваторын тор)", "Хойд туйлд шүргэсэн зургийн хавтгай, проекцийн гэрлийн эх", "Дөрвөн проекц: стереограф, тэнцүү зайт, гномон, ортограф", "Тиссогийн тойргууд (гажилтын индикатор), өнцөг хэмжигч", "Хаяаны маск (өргөрөг, одны цаг)"],
    theory: "Туйлын азимутал проекцод зургийн төв нь тэнгэрийн туйл, чиглэл нь α, төвөөс зай нь туйлын зай c = 90° − δ-аас хамаарна:<br><b>Стереограф</b> r = 2R·tg(c/2) — эсрэг туйлаас тусгана; <b>өнцөг хадгална</b> (k<sub>r</sub> = k<sub>t</sub>): оршнуудын хэлбэр зөв, гэхдээ захдаа томорно. Астролябийн проекц.<br><b>Тэнцүү зайт</b> r = R·c — туйлаас зай зөв (k<sub>r</sub> = 1), хөндлөн тийш сунана (k<sub>t</sub> = c / sin c). Планисферт түгээмэл.<br><b>Гномон</b> r = R·tg c — төвөөс тусгана; <b>их тойрог бүр шулуун шугам</b> болно (солирын мөр зурахад), гэхдээ экваторт хүрэхгүй.<br><b>Ортограф</b> r = R·sin c — хязгааргүй холоос; захдаа шахагдана (k<sub>r</sub> = cos c).<br>Гажилт = (зураг дээрх зай / жинхэнэ өнцөг − 1)·100 %. Бөмбөрцгийг гажилтгүй дэлгэх боломжгүй (Гауссын теорем) — проекц бүр нэг шинжийг хадгалж, бусдыг золиосолдог.",
    safety: "Зураг дээрх зайг төвийн масштабаар (1° = πR/180) өнцөгт шилжүүлсэн. Тэнцүү зайт проекц нь геометрийн (нэг цэгээс тусгах) проекц биш тул цацраг зурахгүй. Каталог J2000; одны цаг 1 цаг/с-ээр гүйнэ.",
    steps: ["Стереограф проекцоор Дубхе – Мерак хосыг бүртгэ, дараа нь Сириус – Процион хосыг бүртгэ: гажилт туйлаас холдоход хэрхэн өсөв?", "Проекцийг сольж ижил хосыг дахин бүртгэ (дор хаяж 3 проекц).", "Тиссогийн тойргуудыг ажигла: аль проекцод тойрог хэвээр (өнцөг хадгална), алинд эллипс болж байна вэ?", "Гномон проекцод шар их тойргийн нум улаан шулуунтай давхцаж байгааг шалга.", "Одны хэмжээний хязгаар, өргөргийг тохируулаад «Хэвлэх харагдац»-аар бэлэн планисферээ хар."],
    params: [
      { k: "proj", n: "Проекц", opts: [["stereo", "Стереограф"], ["equi", "Тэнцүү зайт азимутал"], ["gnom", "Гномон (төвийн)"], ["ortho", "Ортограф"]], v: "stereo" },
      { k: "pair", n: "Хэмжих хос од", opts: PAIRS.map((p, i) => [i, (NAMED[p[0]] || p[0]) + " – " + (NAMED[p[1]] || p[1])]), v: 0 },
      { k: "lim", n: "Одны хэмжээний хязгаар", u: "m", min: 2, max: 6.5, step: 0.1, v: 5 },
      { k: "lat", n: "Планисферийн өргөрөг φ", u: "°", min: 0, max: 90, step: 0.1, v: 47.9 },
      { k: "rot", n: "Планисферийг эргүүлэх (1 цаг/с)", bool: true, v: true }, { k: "rays", n: "Проекцийн цацраг", bool: true, v: true }, { k: "tis", n: "Тиссогийн тойргууд", bool: true, v: true }, { k: "lab", n: "Зураг дээрх шошго", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Гажилтыг хэмжиж бүртгэх", pri: true, icon: "plus" }, { k: "print", n: "Хэвлэх харагдац / 3D харагдац", icon: "eye" }],
    chart: { x: "Туйлаас зай c, °", y: "Масштабын гажилт, %", type: "scatter", series: [{ n: "радиал k_r − 1", c: "#38bdf8" }, { n: "хөндлөн k_t − 1", c: "#f59e0b" }, { n: "хэмжсэн хос", c: "#e11d48" }] },
    cols: ["Проекц", "Хос", "Бөмбөрцөг дээр, °", "Зураг дээр, °", "Гажилт, %", "c, °", "k_r", "k_t"],
    reset() { lst = 3.3 * H2R; lat = +X.p.lat * D2R; printV = false; nRow = 0; used.clear(); cs.limit(+X.p.lim); tisS.visible = tisC.visible = !!X.p.tis; reproject(); view(0); },
    onParam(k, v) {
      if (k === "proj") { reproject(); view(0.8); X.step(2); return; } if (k === "pair") { pair(); return; } if (k === "lim") { cs.limit(+v); return; } if (k === "lat") { lat = +v * D2R; horizon(); card(); return; }
      if (k === "rays" || k === "lab") { pair(); horizon(); return; } if (k === "tis") { tisS.visible = tisC.visible = !!v; return; }
    },
    onAction(k) {
      if (k === "print") { printV = !printV; view(1.0); if (printV) X.step(4); return; }
      const m = meas; if (!m || !cs.data) { X.note("Одны каталог ачаалагдаж байна…"); return; } if (m.map == null) { X.note("Энэ хос " + P.n + " проекцийн хүрээнээс гадна (c > " + P.cmax + "°) байна — өөр хос эсвэл проекц сонго."); return; }
      X.row([P.n, m.nm, +(m.tru * R2D).toFixed(2), +(m.map * R2D).toFixed(2), sgn(m.dist, 1), +(m.cmid * R2D).toFixed(1), +m.kr.toFixed(3), +m.kt.toFixed(3)]); X.plot(2, +(m.cmid * R2D).toFixed(1), +m.dist.toFixed(1)); nRow++; used.add(X.p.proj); if (nRow >= 2) X.step(0); if (used.size >= 3) X.step(1); if (X.p.proj === "gnom") X.step(3);
      if (nRow >= 4) X.result("Туйлын ойролцоо (Дубхе – Мерак, c ≈ 30°) бүх проекц бараг гажилтгүй, харин туйлаас холдох тусам ялгаа огцом өснө: <b>стереограф</b> проекц хэлбэрийг хадгалдаг ч c = 90°-д зайг 2 дахин, <b>гномон</b> проекц c = 60°-д 4 дахин сунгана; <b>ортограф</b> захдаа шахна; <b>тэнцүү зайт</b> проекц радиал зайг зөв хэвээр үлдээж зөвхөн хөндлөн тийш сунгадаг тул планисферт хамгийн тохиромжтой. Хэмжсэн гажилт k<sub>r</sub>, k<sub>t</sub> хоёрын хооронд байгаа нь хосын шугам аль зүгт чиглэснээс хамаарна. Аль ч проекц бөмбөрцгийг гажилтгүй дэлгэж чадахгүй — зураг зохиогч зорилгодоо тохируулан сонгодог.");
    },
    tick(dt) { if (X.p.rot && cs.data) { lst = mod(lst + dt * H2R, TAU); horizon(); } },
    read() { const m = meas || {}; return [["Проекц", P.n, ""], ["Жинхэнэ өнцөг", m.tru != null ? (m.tru * R2D).toFixed(2) : "—", "°"], ["Зураг дээр", m.map != null ? (m.map * R2D).toFixed(2) : "—", "°"], ["Гажилт", m.dist != null ? sgn(m.dist, 1) : "—", "%"], ["Зургийн радиус", (rc / R).toFixed(2), "R"], ["Одны цаг LST", hm(lst), ""]]; },
    snap: () => ({ lst, printV }), load(s) { if (Number.isFinite(s.lst)) lst = mod(s.lst, TAU); if (typeof s.printV === "boolean" && s.printV !== printV) { printV = s.printV; view(0); } },
  };
} };

/* ======================= ойрын одод (m06, m07) =======================
   Зай d, T, L, R, V — SGSpace.STARS (kit). Чиглэл — BSC5 каталогоос (kit-ийн Байерын нэр b); доорх α (ц), δ (°) нь каталог ачаалагдах хүртэлх ба каталогт байхгүй
   (Проксима, Барнардын од, 61 Хун A) оддын ОЙРОЛЦОО J2000 координат. 61 Хун A-ийн d = 11.40 г.ж., V = 5.21, K5V, T ≈ 4526 K, L ≈ 0.153, R ≈ 0.665 — ойролцоо (RECONS / SIMBAD-аас санаж бичсэн). */
const SPOS = { acen: [14.660, -60.834], sirius: [6.7525, -16.716], procyon: [7.655, 5.225], epseri: [3.549, -9.458], tauceti: [1.734, -15.937], vega: [18.6156, 38.784], altair: [19.846, 8.868], arcturus: [14.261, 19.182], betelgeuse: [5.919, 7.407], rigel: [5.242, -8.202], deneb: [20.690, 45.280], proxima: [14.495, -62.679], barnard: [17.9635, 4.693], c61: [21.115, 38.749] };
const C61 = { k: "c61", n: "61 Хун A", d: 11.40, sp: "K5V", T: 4526, L: 0.153, R: 0.665, M: 0.70, V: 5.21 };
const starOf = (k) => { const s = k === "c61" ? C61 : SP.STARS.find((q) => q.k === k); return s ? { ...s, ra: SPOS[k][0] * H2R, dec: SPOS[k][1] * D2R } : null; };
const LY_PC = C.PC / C.LY, LY_AU = C.LY / C.AU, PC_AU = C.PC / C.AU;
// kit-ийн оддын каталогоос яг координатыг авч шинэчилнэ (b — Байерын нэртэй одод)
function refine(list, cb) { SP.starData().then((d) => { for (const s of list) { if (!s.b) continue; const i = d.find(s.b); if (i >= 0) { s.ra = d.ra[i]; s.dec = d.dec[i]; } } cb(); }).catch(() => {}); }
// S.glow-ийг одны ард (камераас цааш) байрлуулна — billboard бөмбөрцгийг зүсэхээс сэргийлнэ (lab-sim-str.js-ийн halo)
function halo(S, b, o) { const m = S.glow(b, o), v = new S.T.Vector3(); S.onRender((c) => { v.copy(b.pos).add(S.root.position).sub(c.position).normalize().multiplyScalar(b.r * 1.05); m.position.copy(v); }); return m; }
// kit-ийн гялбааны цэг (холын од) тод үед дөрвөлжин ирмэгтэй харагддаг → ирмэг рүүгээ тэг болдог фрагмент шэйдерээр солино (lab-sim-str.js-ийн softGlint)
const GLINT_FS = "uniform vec3 uCol; uniform float uK; void main(){ vec2 d = gl_PointCoord - 0.5; float r2 = dot(d, d) * 4.0; float a = (exp(-r2 * 6.0) + 0.1 * exp(-r2 * 1.5)) * smoothstep(1.0, 0.45, r2); gl_FragColor = vec4(uCol * uK * a, 1.0);" + SP.GLSL.END + "}";
function softGlint(S, b) { if (!b || !b.glint || !b.glint.material || !b.glint.material.vertexShader) return; const old = b.glint.material; b.glint.material = new S.T.ShaderMaterial({ transparent: true, blending: S.T.AdditiveBlending, depthWrite: false, uniforms: old.uniforms, vertexShader: old.vertexShader, fragmentShader: GLINT_FS }); old.dispose(); }
const arcFmt = (as) => (as >= 3600 ? (as / 3600).toFixed(2) + "°" : as >= 60 ? (as / 60).toFixed(2) + "′" : as >= 0.1 ? as.toFixed(3) + "″" : fmt.num(as, 3) + "″");

/* ======================= m06 — Одны зай тооцоолох =======================
   Нэгж — 1 а.н. Дэлхий kit-ийн элементээр Нарыг тойрно; ойрын одод жинхэнэ чиглэл, зайдаа (хэдэн зуун мянган а.н.). Дурангийн талбайд одны жилийн параллаксын
   шилжилт (Δλ·cos β, Δβ) = p·(fx, fy) + хэмжилтийн алдаа σ; хувийн хөдөлгөөнийг хассан гэж үзнэ. Тооцоо: хамгийн бага квадратаар p, d = 1/p.
   Зайн модуль: M_bol = 4.74 − 2.5 lg(L/L☉), M_V = M_bol − BC(T) (BC — ойролцоо), d = 10^((V − M_V + 5)/5) пк. */
const TG6 = ["acen", "barnard", "sirius", "c61", "procyon", "epseri", "vega", "altair", "arcturus", "betelgeuse", "rigel", "deneb"];
MODES.m06 = { title: "Одны зай тооцоолох", scene: { unit: C.AU, sky: { mw: 0.55 }, clock: { jd: SP.jdOf(2026, 1, 1), rate: 20, show: true }, ambient: 0.03, fly: { k: 0.7 } }, make(S, X) {
  const T = S.T, list = TG6.map(starOf), rnd = SP.rng(6061), STEP = 15.22;
  const sun = S.star({ k: "sun", n: "Нар", r: 0.085, temp: 5772, data: B.sun, corona: { size: 3.6, k: 0.35 } }), earth = S.planet("earth", { r: 0.06 });
  softGlint(S, sun); S.onRender(() => { if (sun.corona) sun.corona.visible = sun.px > 7; });
  let Ee = 0; const elE = () => SP.elementsAt("earth", S.clock.jd), epos = (E, out) => { const p = SP.orbitPoint(elE(), E); return out.set(p[0], p[2], -p[1]); };
  S.orbit({ at: (u) => epos(u * TAU, new T.Vector3()), anchor: () => Ee / TAU, color: "#60a5fa", opacity: 0.9, trail: 0.5, n: 240 });
  const bod = {}; for (const s of list) { const b = bod[s.k] = S.star({ k: s.k, n: s.n, r: s.R * C.Rsun / C.AU, temp: s.T, light: false, corona: false, gain: S.q === "hi" ? (s.T < 7000 ? 0.9 : 1.15) : 1.6, spots: 0.12, data: null }); softGlint(S, b); b.glint.material.uniforms.uS.value *= 0.55; b.glint.material.uniforms.uK.value *= 0.8; halo(S, b, { size: b.r * 5, color: "#ffffff", k: S.q === "hi" ? 0.1 : 0.14, fall: 3 }); }
  const place = () => { for (const s of list) { const v = SP.eq2three(s.ra, s.dec), d = s.d * LY_AU; bod[s.k].pos.set(v[0] * d, v[1] * d, v[2] * d); eq2ecl(s.ra, s.dec, o1); s.lon = o1.lon; s.lat = o1.lat; } };
  const o1 = {}, o2 = {}, tv = new T.Vector3();
  // харааны шугам: үзүүр нь хэдэн зуун мянган а.н. зайд байх хоёр оройт шугам GPU-ийн тайралтад алга болдог тул логарифм алхамтай гинжээр зурна
  const CH = [0, 0.03, 0.3, 3, 30, 300, 3000, 3e4, 3e5, 1e10], z10 = new Array(CH.length).fill([0, 0, 0]), lnE = S.line(z10, { color: "#fde047", opacity: 0.8 }), lnS = S.line(z10, { color: "#fde047", opacity: 0.7 }), lnS2 = S.line(z10, { color: "#60a5fa", opacity: 0.7 }); lnE.frustumCulled = lnS.frustumCulled = lnS2.frustumCulled = false;
  const chain = (ln, rel, cap = 1) => { const D = rel.length() || 1, p = ln.geometry.attributes.position; for (let i = 0; i < CH.length; i++) { const t = Math.min(CH[i], D * cap) / D; p.setXYZ(i, rel.x * t, rel.y * t, rel.z * t); } p.needsUpdate = true; };
  const sdir = new T.Vector3(), ndir = new T.Vector3();
  const vdir = (k) => { sdir.copy(bod[st.k].pos).normalize(); ndir.set(0, 1, 0).addScaledVector(sdir, -sdir.y).normalize(); return [sdir.x * k + ndir.x * 0.3, sdir.y * k + ndir.y * 0.3, sdir.z * k + ndir.z * 0.3]; };
  const home = (sec) => S.frame({ center: [0, 0, 0], w: 3.1, h: 2.7, dir: vdir(-1) }, sec);
  let st = list[0], pts = [], nextJd = 0, camp = null, away = false, nRow = 0, cx = null, drawT = 0, cur = { x: 0, y: 0 }, half = 1; const refs = []; { const r2 = SP.rng(99); for (let i = 0; i < 7; i++) refs.push([r2() * 2 - 1, r2() * 2 - 1, 0.5 + r2()]); }
  const sig = () => +X.p.sig || 0.02, pc = (s) => s.d / LY_PC;
  function offs(jd, out) { parFactor(st.lon, st.lat, SP.helio("earth", jd), o2); const p = 1 / pc(st); out.fx = o2.fx; out.fy = o2.fy; out.x = p * o2.fx; out.y = p * o2.fy; return out; }
  function sample(jd) { const q = offs(jd, {}); q.jd = jd; q.mx = q.x + SP.gauss(rnd) * sig(); q.my = q.y + SP.gauss(rnd) * sig(); pts.push(q); if (pts.length > 60) pts.shift();   // гүйдэг цонх: x-ийг цонхны эхнээс дахин тооцож бүтэн зурна (эх цэг шилжихэд шугам үсрэхгүй)
    const t0 = pts[0].jd, tx = (p) => +((p.jd - t0) / 365.25).toFixed(3); X.plotSet(0, pts.map((p) => [tx(p), +p.mx.toFixed(5)])); X.plotSet(1, pts.map((p) => [tx(p), +p.my.toFixed(5)])); }
  function solve() { const n = pts.length; if (n < 4) return null; let ax = 0, ay = 0, bx = 0, by = 0; for (const q of pts) { ax += q.fx; ay += q.fy; bx += q.mx; by += q.my; } ax /= n; ay /= n; bx /= n; by /= n; let sxx = 0, sxy = 0; for (const q of pts) { sxx += (q.fx - ax) ** 2 + (q.fy - ay) ** 2; sxy += (q.fx - ax) * (q.mx - bx) + (q.fy - ay) * (q.my - by); } if (sxx < 0.2) return null; return { p: sxy / sxx, sp: sig() / Math.sqrt(sxx), n, span: (pts[n - 1].jd - pts[0].jd) / 365.25 }; }
  function setStar() { st = list.find((s) => s.k === X.p.star) || list[0]; pts = []; nextJd = S.clock.jd; camp = null; X.plotClear(); half = Math.max(1.45 / pc(st), 5 * sig()) * 1.15;
    cx = cardCv(S, "<h5>" + esc(st.n) + "</h5><table>" + row2("Спектрийн анги", esc(st.sp)) + row2("Харагдах хэмжээ V", sgn(st.V, 2)) + row2("Эклиптикийн өргөрөг β", dg(st.lat, 1)) + "</table><small>Дурангийн талбай (хойд тал дээшээ, эклиптикийн дагуу хэвтээ). Цагаан — одны одоогийн байрлал, шар цэгүүд — хэмжилтүүд.</small>", 226, 150); draw(); lines(); }
  function draw() { if (!cx) return; const W = 226, Hh = 150, c = cx, k = 62 / half; c.fillStyle = "#03060c"; c.fillRect(0, 0, W, Hh); let stp = Math.pow(10, Math.floor(lg(half / 1.6))); if (half / stp > 5) stp *= 2; c.strokeStyle = "rgba(120,150,200,.22)"; c.lineWidth = 0.5; c.beginPath(); for (let g = -8; g <= 8; g++) { const x = W / 2 + g * stp * k, y = Hh / 2 + g * stp * k; c.moveTo(x, 0); c.lineTo(x, Hh); c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
    for (const r of refs) { c.fillStyle = "rgba(190,205,235," + (0.35 + 0.25 * r[2]) + ")"; c.beginPath(); c.arc(W / 2 + r[0] * W * 0.46, Hh / 2 + r[1] * Hh * 0.44, 0.7 + r[2] * 0.6, 0, TAU); c.fill(); }
    c.strokeStyle = "rgba(248,113,113,.7)"; c.lineWidth = 0.7; c.beginPath(); c.moveTo(W / 2 - 7, Hh / 2); c.lineTo(W / 2 + 7, Hh / 2); c.moveTo(W / 2, Hh / 2 - 7); c.lineTo(W / 2, Hh / 2 + 7); c.stroke();
    pts.forEach((q, i) => { c.fillStyle = "rgba(253,224,71," + (0.35 + 0.65 * (i + 1) / pts.length) + ")"; c.beginPath(); c.arc(W / 2 - q.mx * k, Hh / 2 - q.my * k, 1.6, 0, TAU); c.fill(); });
    const gx = W / 2 - cur.x * k, gy = Hh / 2 - cur.y * k, gr = c.createRadialGradient(gx, gy, 0, gx, gy, 9); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,250,230,.75)"); gr.addColorStop(1, "rgba(255,240,200,0)"); c.fillStyle = gr; c.beginPath(); c.arc(gx, gy, 9, 0, TAU); c.fill();
    c.strokeStyle = "#e5e7eb"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(10, Hh - 10); c.lineTo(10 + stp * k, Hh - 10); c.stroke(); c.fillStyle = "#e5e7eb"; c.font = "10px sans-serif"; c.fillText(fmt.num(stp, 2) + "″", 12 + stp * k, Hh - 7); c.fillText("N", W / 2 + 3, 10); c.fillText("E", 4, Hh / 2 - 3); }
  function lines() { const b = bod[st.k]; lnE.position.copy(earth.pos); chain(lnE, tv.copy(b.pos).sub(earth.pos), 0.9); lnS.position.copy(b.pos); chain(lnS, tv.copy(b.pos).negate()); lnS2.position.copy(b.pos); chain(lnS2, tv.copy(earth.pos).sub(b.pos)); lnE.visible = lnS.visible = lnS2.visible = !!X.p.line; }
  function finish() { const r = solve(); camp = null; S.clock.rate = +X.p.rate; if (!r) { X.note("Хэмжилт хангалтгүй байна."); return; }
    const ok = r.p > 3 * r.sp, d = 1 / r.p, cat = st.d;
    if (ok) X.row([st.n, "параллакс (" + r.n + " хэмжилт)", r.p.toFixed(r.sp < 0.0005 ? 5 : 4) + " ± " + fmt.num(r.sp, 1), +d.toPrecision(4), +(d * LY_PC).toPrecision(4), cat, sgn((d * LY_PC / cat - 1) * 100, 1)]);
    else X.row([st.n, "параллакс (" + r.n + " хэмжилт)", "< " + fmt.num(3 * r.sp, 2) + " (хэмжигдсэнгүй)", "> " + fmt.num(1 / (3 * r.sp), 2), "> " + fmt.num(LY_PC / (3 * r.sp), 2), cat, "—"]);
    nRow++; X.step(1); if (!ok) X.step(3); done(); }
  function done() { if (nRow >= 2) X.step(2); if (nRow >= 4) X.result("Дэлхий тойрог замаараа явахад ойрын од алсын оддын дэвсгэр дээр жижиг эллипс зурна; их хагас тэнхлэг нь <b>жилийн параллакс p</b>, зай нь <b>d (пк) = 1 / p (″)</b>. Хамгийн ойрын од ч 1″-ээс бага шилждэг (Центаврын Альфа 0.75″ — 2 км-ийн цаана байгаа зоосны хэмжээ) тул 1838 он хүртэл хэмжиж чадаагүй. Нарийвчлал σ бол зөвхөн p ≫ σ оддын зай найдвартай: 0.02″-ээр ≈ 10 пк, Hipparcos (0.001″) ≈ 300 пк, Gaia ≈ 10 000 пк хүртэл. Үүнээс цааш <b>зайн модуль m − M = 5 lg d − 5</b>-ыг ашиглана: одны жинхэнэ гэрэлтэлтийг спектрээс нь тогтоож, харагдах хэмжээтэй харьцуулна. Параллакс бол сансрын зайн шатлалын хамгийн доод, цорын ганц шууд геометрийн шат."); }
  refine(list, () => { place(); setStar(); if (!away) home(0); }); place();
  return {
    goal: "Ойрын одны <b>жилийн параллаксыг</b> Дэлхийн тойрог замын хоёр захаас хэмжиж, <b>d = 1 / p</b> томьёогоор зайг тооцоолно. Хэмжилтийн нарийвчлал хүрэхгүй алсын оддын зайг <b>зайн модулиар</b> олно. Дараа нь одод руу жинхэнэ байрлалаар нь нисэж, Нар тэндээс хэрхэн харагдахыг үзнэ.",
    kit: ["Нар, Дэлхий (тойрог зам нь JPL-ийн элементээр), жинхэнэ чиглэл, зайдаа байрлах 12 од", "Астрометрийн дуран: талбайн дүрс, микрометр (σ сонгох боломжтой)", "Фотометр: харагдах хэмжээ V, спектрийн анги", "Харааны шугам (Дэлхий → од)"],
    theory: "Дэлхий Нарыг тойрох тул ойрын од жилийн турш алсын оддын дэвсгэр дээр эллипс зурна. Түүний их хагас тэнхлэг — <b>параллакс p</b>: одноос харахад 1 а.н. (Дэлхийн тойрог замын радиус) харагдах өнцөг. <b>tg p = 1 а.н. / d</b> → <b>d (пк) = 1 / p (″)</b>; 1 пк = 206 265 а.н. = 3.26 г.ж.<br>Эллипсийн бага тэнхлэг = p·sin β (β — одны эклиптикийн өргөрөг): эклиптик дээрх од шулуун шугамаар, туйл дээрх од тойргоор хөдөлнө.<br>Хэмжилт бүр σ алдаатай; N хэмжилтээс p-ийн алдаа ≈ σ / √(N/2). p &lt; 3σ<sub>p</sub> бол зай тодорхойгүй.<br><b>Зайн модуль:</b> m − M = 5·lg d − 5, d (пк) = 10<sup>(m − M + 5)/5</sup>. Үнэмлэхүй хэмжээ M-ийг спектрийн анги, гэрэлтэлтийн ангиас тогтооно (M<sub>V</sub> = 4.74 − 2.5 lg(L/L☉) − BC).<br>Анхны параллакс: Ф. Бессель, 1838, 61 Хун — 0.31″.",
    safety: "Дэлхий, Нарыг томруулсан (зай, чиглэл бодит). Оддын хувийн хөдөлгөөн, хос одны тойрог замын хөдөлгөөнийг хассан гэж үзэв. Болометрийн засвар BC(T) ойролцоо тул зайн модулийн үр дүн 5–20 % зөрж болно. Одод өөрийн жинхэнэ хэмжээтэй — ойртоход л диск болж харагдана.",
    steps: ["Центаврын Альфаг сонгож дурангийн талбайд од жилийн турш эллипс зурахыг ажигла.", "«Жилийн хэмжилт хийх»-ийг дарж p ба d = 1/p-г гарга; каталогтой тулга.", "Барнардын од, Сириус, 61 Хун-г хэмжиж ойр од их параллакстайг батал.", "Денеб эсвэл Ригелийг σ = 0.02″-ээр хэмжиж үз — параллакс алдаандаа дарагдана. «Зайн модулиар тооцох»-ыг хэрэглэ.", "Нарийвчлалыг Hipparcos, Gaia болгож алсын одыг дахин хэмж.", "«Од руу нисэх»-ээр тэнд очиж Нар руу эргэж хар: Дэлхийн тойрог зам p өнцгөөр л харагдана."],
    params: [
      { k: "star", n: "Од", opts: TG6.map((k) => [k, starOf(k).n]), v: TG6[0] },
      { k: "sig", n: "Хэмжилтийн нарийвчлал σ", opts: [[0.02, "0.02″ — Бессель (1838)"], [0.005, "0.005″ — гэрэл зургийн хавтан"], [0.001, "0.001″ — Hipparcos"], [0.00003, "0.00003″ — Gaia"]], v: 0.02 },
      { k: "rate", n: "Цагийн хурд", opts: RATES([20, 5, 60, 0]), v: 20 },
      { k: "line", n: "Харааны шугам", bool: true, v: true },
    ],
    actions: [{ k: "camp", n: "Жилийн хэмжилт хийх", pri: true, icon: "plus" }, { k: "mod", n: "Зайн модулиар тооцох", icon: "flask" }, { k: "go", n: "Од руу нисэх / буцах", icon: "arrow" }],
    chart: { x: "Хугацаа, жил", y: "Шилжилт, ″", type: "both", series: [{ n: "Δλ·cos β", c: "#eab308" }, { n: "Δβ", c: "#38bdf8" }] },
    cols: ["Од", "Арга", "p, ″", "d, пк", "d, г.ж.", "Каталог, г.ж.", "Зөрүү, %"],
    reset() { S.clock.jd = SP.jdOf(2026, 1, 1); S.clock.rate = +X.p.rate; nRow = 0; away = false; setStar(); home(0); },
    onParam(k, v) { if (k === "rate") { if (!camp) S.clock.rate = +v; return; } if (k === "star") { setStar(); away = false; home(0.8); return; } if (k === "sig") { setStar(); if (+v < 0.01) X.step(4); return; } if (k === "line") lines(); },
    onAction(k) {
      if (k === "go") { away = !away; if (away) { S.goto(bod[st.k], { dist: 7, sec: 3.2, dir: vdir(1) }); X.step(5); } else S.goto(sun, { dist: 30, sec: 3.2, dir: vdir(-1) }).then(() => home(0)); return; }
      if (k === "mod") { const Mb = 4.74 - 2.5 * lg(st.L), Mv = Mb - bcOf(st.T), d = Math.pow(10, (st.V - Mv + 5) / 5); X.row([st.n, "зайн модуль (M = " + sgn(Mv, 2) + ")", "—", +d.toPrecision(3), +(d * LY_PC).toPrecision(3), st.d, sgn((d * LY_PC / st.d - 1) * 100, 0)]); nRow++; X.step(3); done(); return; }
      if (camp) return; pts = []; X.plotClear(); nextJd = S.clock.jd; camp = { n: 25 }; S.clock.rate = 365.25 / 3.2; X.step(0);
    },
    tick(dt) {
      const jd = S.clock.jd, el = elE(); Ee = SP.keplerE(el.M, el.e); epos(Ee, earth.pos); earth.spin(SP.gmst(jd)); sun.spin((jd - C.J2000) * TAU / 25.4);
      let g = 0; while (jd >= nextJd && g++ < 40) { sample(nextJd); nextJd += STEP; if (camp && pts.length >= camp.n) { finish(); break; } }
      offs(jd, cur); lines(); drawT += dt; if (drawT > 0.08) { drawT = 0; draw(); }
    },
    read() { const r = solve(); return [["Шилжилт Δλ·cos β", sgn(cur.x, 4), "″"], ["Шилжилт Δβ", sgn(cur.y, 4), "″"], ["Хэмжилтийн тоо", pts.length, ""], ["Параллакс p (урьдчилсан)", r ? r.p.toFixed(4) + " ± " + fmt.num(r.sp, 1) : "—", "″"], ["Зай 1 / p", r && r.p > 3 * r.sp ? fmt.num(1 / r.p, 3) + " пк = " + fmt.num(LY_PC / r.p, 3) : "—", r && r.p > 3 * r.sp ? "г.ж." : ""], ["Дэлхий–Нар", fmt.num(earth.pos.length(), 4), "а.н."]]; },
    busy: () => !!camp,
    snap: () => ({ away }), load() {},
  };
} };

// Сансрын зонд (Вояжер маягийн): тэвш антенн (−Y буюу Нар руу), 10 талт их бие, RTG-ийн гар, багажийн гар, соронзон хэмжигчийн урт гар, ташуур антеннууд. Нэгж ≈ антенны радиус.
function probeModel(S) {
  const T = S.T, P = parts(S), g = new T.Group(), wh = P.mat("#ecebe6", 0.5, 0.05, 0.16), gold = P.mat("#c9963a", 0.45, 0.3, 0.14), dk = P.mat("#30333a", 0.6, 0.2, 0.1), al = P.mat("#b4bac2", 0.4, 0.3, 0.12); wh.side = T.DoubleSide;
  const prof = []; for (let i = 0; i <= 10; i++) { const r = i / 10; prof.push(new T.Vector2(r, 0.2 * r * r)); }
  P.add(g, new T.LatheGeometry(prof, 32), wh, [0, -0.12, 0], [PI, 0, 0]); P.add(g, P.cyl(0.07, 0.1, 0.16, 12), al, [0, -0.62, 0]);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.4; P.rod(g, [0.92 * cos(a), -0.29, 0.92 * sin(a)], [0.07 * cos(a), -0.58, 0.07 * sin(a)], 0.012, al); }
  P.add(g, P.cyl(0.46, 0.46, 0.24, 10), gold, [0, 0.03, 0]); P.add(g, P.cyl(0.3, 0.34, 0.12, 10), dk, [0, 0.2, 0]); P.add(g, new T.SphereGeometry(0.2, 14, 10), gold, [0, 0.03, 0]);
  P.rod(g, [0.35, 0.08, 0], [1.75, 0.3, 0], 0.025, al); for (const x of [1.15, 1.45, 1.75]) P.add(g, P.cyl(0.1, 0.1, 0.26, 12), dk, [x, 0.08 + (x - 0.35) * 0.157, 0], [0, 0, PI / 2 - 0.156]);
  P.rod(g, [-0.35, 0.08, 0], [-1.45, 0.42, 0.25], 0.022, al); P.add(g, P.box(0.26, 0.2, 0.2), wh, [-1.5, 0.45, 0.26]); P.add(g, P.box(0.16, 0.3, 0.14), dk, [-1.36, 0.6, 0.2]); P.add(g, P.cyl(0.07, 0.07, 0.2, 10), al, [-1.62, 0.36, 0.3], [PI / 2, 0, 0]);
  P.rod(g, [0, 0.12, -0.35], [0, 0.75, -3.4], 0.014, al); P.rod(g, [0.05, 0.1, -0.35], [0, 0.75, -3.4], 0.008, al); P.add(g, P.box(0.1, 0.1, 0.16), dk, [0, 0.76, -3.45]); P.add(g, P.box(0.08, 0.08, 0.12), dk, [0, 0.45, -1.9]);
  P.rod(g, [0.2, 0.15, 0.25], [1.9, 1.0, 2.2], 0.008, al); P.rod(g, [-0.2, 0.15, 0.25], [-1.9, 1.0, 2.2], 0.008, al);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.3; P.add(g, new T.ConeGeometry(0.045, 0.1, 8), dk, [0.44 * cos(a), 0.2, 0.44 * sin(a)]); }
  return g;
}

/* ======================= m07 — Гэрлийн жил ба парсек =======================
   Нэгж — 1 сая км (kit S.system, бодит зай; биеийн хэмжээ ×400, Нар ×30). Гэрлийн хурд c = 0.2998 нэгж/с. Оддын зай — SGSpace.STARS.
   Зонд эклиптикийн хойд туйлын зүгт d зайд байрлана: тэндээс 1 а.н. θ = arctg(1 а.н. / d) өнцгөөр харагдана; θ = 1″ ⇔ d = 1 пк (тодорхойлолт). */
const TG7 = [["earth", "Дэлхий"], ["mars", "Ангараг"], ["jupiter", "Бархасбадь"], ["neptune", "Далайн ван"], ["probe", "Зонд"], ["proxima", "Центаврын Проксима"], ["acen", "Центаврын Альфа A"], ["barnard", "Барнардын од"], ["sirius", "Сириус"], ["vega", "Вега"]];
MODES.m07 = { title: "Гэрлийн жил ба парсек", scene: { unit: 1e9, sky: { mw: 0.55 }, clock: { jd: SP.jdOf(2026, 1, 1), rate: 2, show: true }, ambient: 0.03, fly: { k: 0.7 } }, make(S, X) {
  const T = S.T, sys = S.system({ scale: "true", sizeX: 400, sunMaxX: 30 }), AUu = sys.AU, CU = C.c / 1e9, LYu = C.LY / 1e9, stars = ["proxima", "acen", "barnard", "sirius", "vega"].map(starOf), bod = {};
  for (const s of stars) { const b = bod[s.k] = S.star({ k: s.k, n: s.n, r: Math.max(s.R, 0.3) * 0.6957 * 30, temp: s.T, light: false, corona: false, gain: s.T < 7000 ? 0.85 : 1.1, spots: 0.2 }); softGlint(S, b); b.glint.material.uniforms.uS.value *= 0.55; b.glint.material.uniforms.uK.value *= 0.8; halo(S, b, { size: b.r * 9, color: "#ffffff", k: S.q === "hi" ? 0.18 : 0.32, fall: 2.6 }); }
  const place = () => { for (const s of stars) { const v = SP.eq2three(s.ra, s.dec), d = s.d * LYu; bod[s.k].pos.set(v[0] * d, v[1] * d, v[2] * d); } }; place(); refine(stars, place);
  const probe = bod.probe = S.body({ k: "probe", n: "Зонд", r: 1, color: "#cbd5e1", flat: true, proc: "flat" }), pmod = probeModel(S), pulse = S.body({ k: "pulse", n: "Гэрлийн импульс", r: 1, color: "#fff3b0", flat: true, proc: "flat", nav: false }); pulse.show(false); probe.mesh.visible = false; probe.g.add(pmod); const pg = S.glow(pulse, { size: 6, color: "#ffe9a0", k: 0.9, fall: 2.2 });
  const wave = new T.Mesh(new T.IcosahedronGeometry(1, S.lo ? 3 : 4), new T.MeshBasicMaterial({ color: new T.Color("#ffe08a"), wireframe: true, transparent: true, opacity: 0.1, depthWrite: false })); wave.frustumCulled = false; wave.visible = false; wave.renderOrder = 6; S.root.add(wave);
  const trail = S.line([[0, 0, 0], [1, 0, 0]], { color: "#ffe08a", opacity: 0.85 }), needle = S.line([[0, 0, 0], [0, -1, 0], [0, 0, 0], [1, 0, 0]], { color: "#f472b6", opacity: 0.8, segments: true }); trail.frustumCulled = needle.frustumCulled = false; trail.visible = false;
  for (const k of ["earth", "mars", "jupiter", "neptune"]) bod[k] = sys.b[k];
  softGlint(S, sys.sun); S.onRender(() => { if (sys.sun.corona) sys.sun.corona.visible = sys.sun.px > 7; });
  const tv = new T.Vector3(), dir = new T.Vector3(), up = new T.Vector3();
  let pu = null, dAU = 100, atProbe = false, nRow = 0, hideT = 0; const got = new Set();
  const theta = () => Math.atan(1 / dAU) / ASEC, tname = (k) => (TG7.find((q) => q[0] === k) || TG7[0])[1];
  function setProbe() { dAU = Math.pow(10, +X.p.lgd); const d = dAU * AUu; probe.pos.set(0, d, 0); probe.setR(Math.max(0.6, d * 0.0025)); probe.mesh.visible = false; pmod.scale.setScalar(probe.r * 0.42); const p = needle.geometry.attributes.position; needle.position.copy(probe.pos); p.setXYZ(1, 0, -d, 0); p.needsUpdate = true; if (atProbe) pview(0); }
  function pview(sec) { const k = probe.r * 14; S.view({ focus: probe, pos: [0.3 * k, 0.9 * k, 0.36 * k], target: [0.13 * k, -0.1 * k, 0.15 * k] }, sec, sec === 0); }
  function row(name, dU, tS) { if (got.has(name)) { X.note("«" + name + "» хүснэгтэд бүртгэгдсэн — өөр бай эсвэл зондын өөр зай сонго."); return; } const au = dU / AUu, ly = dU / LYu, pcv = ly / LY_PC; X.row([name, fmt.num(au, 4), fmt.time(tS, 4), fmt.num(ly, 4), fmt.num(pcv, 4), arcFmt(Math.atan(1 / au) / ASEC)]); X.plot(0, +lg(au).toFixed(3), +lg(tS).toFixed(3)); nRow++; got.add(name);
    if (nRow >= 4) X.result("Гэрэл секундэд 299 792 км туулна: Нарнаас Дэлхийд <b>8 мин 19 с</b>, Далайн ванд 4 цаг гаруй, хамгийн ойрын од Проксимад <b>4.24 жил</b> явна. Иймээс оддын зайг гэрлийн туулсан хугацаагаар — <b>гэрлийн жил</b>-ээр (9.461×10¹² км = 63 241 а.н.) хэмжинэ. График дээр lg t нь lg d-ээс 1 налуутай шулуун — хурд нь тогтмол c. Харин одон орон судлаачид зайг параллаксаар хэмждэг тул <b>парсек</b>-ийг илүүд үзнэ: 1 а.н. яг 1″ өнцгөөр харагдах зай, <b>1 пк = 206 265 а.н. = 3.2616 г.ж.</b> Зондыг холдуулахад өнцөг зайтай урвуу пропорциональ буурч, 1″ болоход Нарны аймаг бүхэлдээ нэг цэг болон харагдана. Тэнгэрт харагдаж буй одны гэрэл хэдэн жил, хэдэн зуун жилийн өмнө гарсан — бид өнгөрсөн цагийг харж байна."); }
  S.nav.onSelect = (b) => { if (b && b.data && b.kind !== "star") S.cardFor(b); };
  return {
    goal: "Гэрлийн импульс илгээж гариг, од хүртэл хэдий хугацаанд хүрэхийг хэмжин <b>гэрлийн жил</b> гэдэг зайн нэгжийг биеэр мэдэрнэ. Зондыг Нарнаас холдуулж, Дэлхийн тойрог замын радиус (1 а.н.) яг <b>1″</b> өнцгөөр харагдах зайг олж <b>парсекийг</b> тодорхойлно.",
    kit: ["Нарны аймаг бодит зайгаар (JPL-ийн элемент), ойрын 5 од жинхэнэ чиглэл, зайдаа", "Гэрлийн импульсийн үүсгүүр (Нар дээр), цаг хэмжигч", "Зайг 1 а.н.-ээс 1 сая а.н. хүртэл өөрчилж болох зонд, өнцөг хэмжигч", "Импульсийг дагах камер"],
    theory: "Гэрлийн хурд <b>c = 299 792.458 км/с</b> — байгалийн тогтмол. Гэрлийн туулах хугацаа t = d / c:<br>1 а.н. = 149.6 сая км → 499 с = <b>8.317 гэрлийн минут</b>.<br><b>1 гэрлийн жил</b> = c × 365.25 хоног = 9.4607×10¹² км = <b>63 241 а.н.</b><br><b>Парсек</b> (параллакс-секунд): 1 а.н. суурь 1″ өнцгөөр харагдах зай. 1″ = 1/206 265 рад тул <b>1 пк = 206 265 а.н. = 3.0857×10¹³ км = 3.2616 г.ж.</b><br>Жижиг өнцгийн томьёо: θ (″) = 206 265 · (1 а.н. / d) = 1 / d (пк). Одны параллакс p-г хэмжвэл зай шууд d = 1/p парсек гарна — иймээс мэргэжлийн одон оронд парсек, киломарсек (кпк), мегапарсек (Мпк) хэрэглэдэг.",
    safety: "Гаригуудыг 400, Нар, оддыг 30 дахин томруулсан (зай бодит); зондыг харагдахуйц маш томоор зурсан. Импульсийн нислэгийг 4 секундэд багтаахын тулд цагийг хурдасгана — гэрэл өөрөө хурдсахгүй. Гариг руу илгээсэн импульс одоогийн байрлал руу чиглэнэ (гэрэл явах хугацаанд гариг бага зэрэг шилжинэ).",
    steps: ["Дэлхий рүү гэрлийн импульс илгээж 1 а.н.-ийг туулах хугацааг хэмж (≈ 499 с).", "Ангараг, Бархасбадь, Далайн ван руу илгээж хүснэгтийг бөглө.", "Зондын зайг ихэсгэж 1 а.н.-ийн харагдах өнцөг 1.00″ болох зайг ол, бүртгэ — энэ бол 1 парсек.", "Зонд руу импульс илгээж 1 пк-ийг гэрэл хэдэн жилд туулахыг хэмж (3.26 жил).", "Центаврын Проксима, Сириус, Вега руу илгээ; «Импульсийг дагах»-ыг асааж Нар холдохыг ажигла."],
    params: [
      { k: "tg", n: "Импульсийн зорилт", opts: TG7, v: "earth" },
      { k: "lgd", n: "Зондын зай: lg(d / а.н.)", min: 0, max: 6, step: 0.005, v: 2 },
      { k: "rate", n: "Цагийн хурд (сул үед)", opts: RATES([2, 20, 0.1, 0]), v: 2 },
      { k: "follow", n: "Импульсийг дагах", bool: true, v: false },
    ],
    actions: [{ k: "send", n: "Гэрлийн импульс илгээх", pri: true, icon: "zap" }, { k: "rec", n: "Зондын байрлалыг бүртгэх", icon: "plus" }, { k: "view", n: "Зонд руу очих / буцах", icon: "eye" }],
    chart: { x: "lg d (а.н.)", y: "lg t (с)", type: "scatter", fit: true, series: [{ n: "Гэрлийн туулсан хугацаа", c: "#f59e0b" }] },
    cols: ["Зорилт", "Зай, а.н.", "Гэрлийн хугацаа", "Зай, г.ж.", "Зай, пк", "1 а.н. харагдах өнцөг"],
    reset() { S.clock.jd = SP.jdOf(2026, 1, 1); S.clock.rate = +X.p.rate; pu = null; pulse.show(false); wave.visible = trail.visible = false; atProbe = false; nRow = 0; got.clear(); setProbe(); S.card(null); S.frame({ center: [0, 0, 0], w: 12.5 * AUu, h: 9 * AUu, dir: [0.2, 0.62, 1] }); },
    onParam(k, v) { if (k === "rate") { if (!pu) S.clock.rate = +v; return; } if (k === "lgd") { setProbe(); if (Math.abs(theta() - 1) < 0.03) X.step(2); return; } if (k === "follow" && !v && pu) S.goHome(); },
    onAction(k) {
      if (k === "view") { atProbe = !atProbe; if (atProbe) pview(1.6); else S.goHome(); return; }
      if (k === "rec") { const d = dAU * AUu; row("Зонд (" + fmt.num(dAU, 4) + " а.н.)", d, d / CU); if (Math.abs(theta() - 1) < 0.03) X.step(2); return; }
      const key = X.p.tg, b = bod[key]; if (!b) return; const D = b.pos.length(); pu = { key, t: 0, jd0: S.clock.jd, T: D / CU, s: 0, done: false }; S.clock.rate = pu.T / 4 / 86400; pulse.show(true); wave.visible = trail.visible = true; hideT = 0;
    },
    tick(dt) {
      if (pu && !pu.done) { const b = bod[pu.key], D = b.pos.length(); pu.t = (S.clock.jd - pu.jd0) * 86400; pu.s = Math.min(D, pu.t * CU); dir.copy(b.pos).normalize(); pulse.pos.copy(dir).multiplyScalar(pu.s);
        if (pu.s >= D) { pu.done = true; pu.t = D / CU; S.clock.jd = pu.jd0 + pu.t / 86400; S.clock.rate = +X.p.rate; row(tname(pu.key) + (pu.key === "probe" ? " (" + fmt.num(dAU, 4) + " а.н.)" : ""), D, pu.t); if (pu.key === "earth") X.step(0); if (got.size >= 3) X.step(1); if (pu.key === "probe") X.step(3); if (bod[pu.key].kind === "star") X.step(4); hideT = 2.5; }
        wave.scale.setScalar(Math.max(pu.s, 1e-3)); const p = trail.geometry.attributes.position; p.setXYZ(1, pulse.pos.x, pulse.pos.y, pulse.pos.z); p.needsUpdate = true;
        const a = Math.max(0.2 * pu.s, 30); pulse.setR(X.p.follow ? a * 0.02 : Math.max(0.8, pulse.dist * 0.006)); pg.material.uniforms.uSize.value = pulse.r * 4.5;
        if (X.p.follow) { up.set(0, 1, 0); if (Math.abs(dir.y) > 0.9) up.set(1, 0, 0); tv.crossVectors(dir, up).normalize(); S.view({ focus: pulse, pos: [dir.x * a + tv.x * a * 0.3 + up.x * a * 0.12, dir.y * a + tv.y * a * 0.3 + up.y * a * 0.12, dir.z * a + tv.z * a * 0.3 + up.z * a * 0.12], target: [-dir.x * a, -dir.y * a, -dir.z * a] }, 0, true); }
      } else if (pu && hideT > 0) { hideT -= dt; if (hideT <= 0) { pulse.show(false); wave.visible = trail.visible = false; pu = null; if (X.p.follow) S.goHome(); } }
      const p = needle.geometry.attributes.position; tv.copy(sys.b.earth.pos).sub(probe.pos); p.setXYZ(3, tv.x, tv.y, tv.z); p.needsUpdate = true;
    },
    read() { const th = theta(); return [["Импульсийн туулсан зам", pu ? fmt.dist(pu.s * 1e9) : "—", ""], ["Импульсийн хугацаа", pu ? fmt.time(pu.t, 4) : "—", ""], ["Зонд хүртэлх зай", fmt.num(dAU, 4) + " а.н. = " + fmt.num(dAU / PC_AU, 3), "пк"], ["1 а.н. харагдах өнцөг", arcFmt(th), ""], ["Зондод гэрэл хүрэх", fmt.time(dAU * AUu / CU, 4), ""], ["1 г.ж. / 1 пк", "63 241 / 206 265", "а.н."]]; },
    busy: () => !!(pu && !pu.done),
    snap: () => ({ atProbe }), load() {},
  };
} };

/* ======================= m08 — Гаригийн тойрог зам тооцоолох =======================
   Кеплерийн гурвалжлалын арга (Ангарагийн тойрог замыг Тихо Брагегийн ажиглалтаас тогтоосон арга): гаригийн одзүйн үе T-ийн зайтай хоёр агшинд гариг орон зайн нэг цэгт буцаж ирэх
   боловч Дэлхий өөр хоёр газраас харна → хоёр харааны шугамын огтлолцол = гаригийн байрлал. Олон цэгээс фокус нь Нар дээрх эллипсийг хамгийн бага квадратаар тааруулна
   (1/r = A + B cos l + C sin l). Ажиглалт: kit-ийн эфемерид (JPL-ийн ойролцоо элемент) + багажийн алдаа σ. Хазайлт i-г тооцохгүй (эклиптикийн хавтгай дахь проекц). */
const TG8 = [["mars", "Ангараг"], ["mercury", "Буд"], ["ceres", "Церера"], ["jupiter", "Бархасбадь"], ["venus", "Сугар"]];
MODES.m08 = { title: "Гаригийн тойрог зам тооцоолох", scene: { unit: C.AU, sky: { mw: 0.5 }, clock: { jd: SP.jdOf(2026, 1, 1), rate: 10, show: true }, ambient: 0.3, fly: { k: 0.7 } }, make(S, X) {
  const T = S.T, rnd = SP.rng(8801), sun = S.star({ k: "sun", n: "Нар", r: 0.11, temp: 5772, data: B.sun, corona: { size: 3.4, k: 0.35 } }), earth = S.planet("earth", { r: 0.07 });
  let key = "mars", pl = null, trueOrb = null, Ee = 0, Ep = 0, sc = 1, obs = null, pts = [], fit = null, cardT = 0, per = 687;
  const tv = new T.Vector3(), tv2 = new T.Vector3(), Ph = new T.Vector3(), Qh = new T.Vector3(), Cn = new T.Vector3(), o1 = {};
  const e3 = (p, out) => out.set(p[0], p[2], -p[1]), hpos = (k, E, out) => e3(SP.orbitPoint(SP.elementsAt(k, S.clock.jd), E), out);
  S.orbit({ at: (u) => hpos("earth", u * TAU, new T.Vector3()), anchor: () => Ee / TAU, color: "#60a5fa", opacity: 0.9, trail: 0.4, n: 240 });
  const sight = S.line([[0, 0, 0], [1, 0, 0], [0, 0, 0], [1, 0, 0]], { color: "#fde047", opacity: 0.9, segments: true }), live = S.line([[0, 0, 0], [1, 0, 0]], { color: "#fde047", opacity: 0.35 }), fitL = S.line(new Array(181).fill([0, 0, 0]), { color: "#f87171", opacity: 0.95 }), kepL = S.line(new Array(8).fill([0, 0, 0]), { color: "#a5b4fc", opacity: 0.8, segments: true }), aux = S.line(new Array(129).fill([0, 0, 0]), { color: "#a5b4fc", opacity: 0.4 });
  for (const l of [sight, live, fitL, kepL, aux]) l.frustumCulled = false; sight.visible = fitL.visible = false;
  const pArr = new Float32Array(40 * 3), pG = new T.BufferGeometry(); pG.setAttribute("position", new T.BufferAttribute(pArr, 3)); const dotTx = (() => { const cv = document.createElement("canvas"); cv.width = cv.height = 32; const c = cv.getContext("2d"); c.fillStyle = "#ffffff"; c.beginPath(); c.arc(16, 16, 12, 0, TAU); c.fill(); c.lineWidth = 3; c.strokeStyle = "#3b2f00"; c.stroke(); const tx = new T.CanvasTexture(cv); S.onDispose(() => tx.dispose()); return tx; })();
  const pP = new T.Points(pG, new T.PointsMaterial({ color: new T.Color("#fde047"), map: dotTx, alphaTest: 0.5, size: 13, sizeAttenuation: false, depthTest: false, transparent: true }));
  softGlint(S, sun); S.onRender(() => { if (sun.corona) sun.corona.visible = sun.px > 7; }); pP.frustumCulled = false; pP.renderOrder = 7; pG.setDrawRange(0, 0); S.root.add(pP);
  const e1v = new T.Vector3(), e2v = new T.Vector3(), prv = new T.Vector3(), m1 = S.mark(() => e1v, "Дэлхий — 1-р ажиглалт", { color: "#93c5fd" }), m2 = S.mark(() => e2v, "Дэлхий — 2-р ажиглалт (T-ийн дараа)", { color: "#93c5fd" }), mp = S.mark(() => prv, "Перигелий", { color: "#a5b4fc" }); m1.show(false); m2.show(false);
  const sg = () => (+X.p.sig || 60) * ASEC, nm = () => (TG8.find((q) => q[0] === key) || TG8[0])[1];
  const geo = (jd) => { const e = SP.helio("earth", jd), p = SP.helio(key, jd), x = p[0] - e[0], y = p[1] - e[1], z = p[2] - e[2]; return { e, p, lon: Math.atan2(y, x), lat: Math.atan2(z, Math.hypot(x, y)), d: Math.hypot(x, y, z) }; };
  function setBody() {
    key = X.p.body; if (pl) pl.remove(); if (trueOrb) trueOrb.remove(); const el = SP.elementsAt(key, S.clock.jd); sc = Math.max(1, el.a / 1.5); per = B[key].per; pl = S.planet(key, { r: 0.062 * sc * (key === "jupiter" ? 1.5 : 1) }); earth.setR(0.07 * sc); sun.setR(0.11 * sc);
    trueOrb = S.orbit({ at: (u) => hpos(key, u * TAU, new T.Vector3()), anchor: () => Ep / TAU, color: "#94a3b8", opacity: 0.6, trail: 0.3, n: 240 }); trueOrb.show(!!X.p.tru);
    pts = []; fit = null; obs = null; pG.setDrawRange(0, 0); sight.visible = fitL.visible = false; m1.show(false); m2.show(false); X.plotClear(); S.clock.rate = +X.p.rate;
    // Кеплерийн байгуулалт: туслах тойрог
    const p0 = SP.orbitPoint(el, 0), p1 = SP.orbitPoint(el, PI / 2); e3(p0, Ph).normalize(); e3(p1, Qh).addScaledVector(Ph, el.a * el.e).normalize(); Cn.copy(Ph).multiplyScalar(-el.a * el.e); prv.copy(Ph).multiplyScalar(el.a * (1 - el.e));
    setLine(aux, 129, (i, v) => { const t = i / 128 * TAU; v.copy(Cn).addScaledVector(Ph, el.a * cos(t)).addScaledVector(Qh, el.a * sin(t)); }, tv); aux.visible = kepL.visible = !!X.p.kep; mp.show(!!X.p.kep);
    upd(); S.frame({ center: [0, 0, 0], w: 2.9 * el.a * (1 + el.e) + 1.2, h: 2.5 * el.a * (1 + el.e) + 1, dir: [0.15, 0.8, 1] }, 0.8); card();
  }
  function upd() {
    const jd = S.clock.jd, ee = SP.elementsAt("earth", jd), ep = SP.elementsAt(key, jd); Ee = SP.keplerE(ee.M, ee.e); Ep = SP.keplerE(ep.M, ep.e); e3(SP.orbitPoint(ee, Ee), earth.pos); e3(SP.orbitPoint(ep, Ep), pl.pos); earth.spin(SP.gmst(jd)); pl.spin(jd * 2.1);
    let p = live.geometry.attributes.position; p.setXYZ(0, earth.pos.x, earth.pos.y, earth.pos.z); p.setXYZ(1, pl.pos.x, pl.pos.y, pl.pos.z); p.needsUpdate = true;
    if (X.p.kep) { const a = ep.a; tv.copy(Cn).addScaledVector(Ph, a * cos(Ep)).addScaledVector(Qh, a * sin(Ep)); tv2.copy(Cn).addScaledVector(Ph, a * cos(Ep)); p = kepL.geometry.attributes.position;
      p.setXYZ(0, Cn.x, Cn.y, Cn.z); p.setXYZ(1, tv.x, tv.y, tv.z); p.setXYZ(2, tv.x, tv.y, tv.z); p.setXYZ(3, tv2.x, tv2.y, tv2.z); p.setXYZ(4, 0, 0, 0); p.setXYZ(5, pl.pos.x, pl.pos.y, pl.pos.z); tv.copy(Cn).addScaledVector(Ph, -a); tv2.copy(Cn).addScaledVector(Ph, a); p.setXYZ(6, tv.x, tv.y, tv.z); p.setXYZ(7, tv2.x, tv2.y, tv2.z); p.needsUpdate = true; }
  }
  function card() { const jd = S.clock.jd, el = SP.elementsAt(key, jd), st = keplerSteps(el.M, el.e, 4), E = st[4], nu = 2 * Math.atan2(Math.sqrt(1 + el.e) * sin(E / 2), Math.sqrt(1 - el.e) * cos(E / 2)), r = el.a * (1 - el.e * cos(E)), g = geo(jd);
    S.card("<h5>" + esc(nm()) + " — элементээс байрлал руу</h5><table>" + row2("Дундаж аномали M", d0(mod(el.M, TAU), 2)) + row2("E₀ = M", d0(mod(st[0], TAU), 3)) + row2("E₁", d0(mod(st[1], TAU), 3)) + row2("E₂", d0(mod(st[2], TAU), 3)) + row2("<b>E</b> (E − e·sin E = M)", "<b>" + d0(mod(E, TAU), 3) + "</b>") + row2("Жинхэнэ аномали ν", d0(mod(nu, TAU), 2)) + row2("r = a(1 − e·cos E)", fmt.num(r, 5) + " а.н.") + row2("Дэлхийгээс: λ, β", d0(mod(g.lon, TAU), 2) + ", " + dg(g.lat, 2)) + "</table>" + (fit ? "<small>Тааруулсан: a = " + fit.a.toFixed(4) + " а.н., e = " + fit.e.toFixed(4) + ", ϖ = " + d0(fit.lp, 1) + "</small>" : "<small>Цэнхэр ягаан: туслах тойрог, төвөөс E өнцгөөр цэг аваад гол тэнхлэг рүү буулгахад гариг дээр тусна.</small>")); }
  function shot(jd) { const g = geo(jd); return { jd, e: g.e, lon: g.lon + SP.gauss(rnd) * sg(), lat: g.lat, d: g.d }; }
  function lineOf(i, o, len) { const p = sight.geometry.attributes.position, cb = cos(o.lat); p.setXYZ(i * 2, o.e[0], o.e[2], -o.e[1]); p.setXYZ(i * 2 + 1, o.e[0] + len * cb * cos(o.lon), o.e[2] + len * sin(o.lat), -(o.e[1] + len * cb * sin(o.lon))); p.needsUpdate = true; }
  function finishObs() {
    const a = obs.a, b = shot(obs.t2); S.clock.jd = obs.t2; S.clock.rate = +X.p.rate; obs = null; upd(); const Xp = sightX(a.e, a.lon, b.e, b.lon);
    e3(b.e, e2v); m2.show(true); lineOf(0, a, a.d * 1.3); lineOf(1, b, b.d * 1.3);
    if (!Xp || Xp.s <= 0 || Xp.ang < 2 * D2R) { X.note("Хоёр харааны шугам бараг параллель байна (огтлолын өнцөг " + (Xp ? d0(Xp.ang, 1) : "0°") + ") — гурвалжлал найдваргүй. Гариг өөр байрлалд очтол хүлээгээд давт."); return; }
    const r = Math.hypot(Xp.x, Xp.y), l = mod(Math.atan2(Xp.y, Xp.x), TAU); pts.push({ r, l, jd: a.jd, ang: Xp.ang }); if (pts.length > 40) pts.shift();
    pts.forEach((q, i) => { pArr[i * 3] = q.r * cos(q.l); pArr[i * 3 + 1] = 0; pArr[i * 3 + 2] = -q.r * sin(q.l); }); pG.attributes.position.needsUpdate = true; pG.setDrawRange(0, pts.length);
    X.row([pts.length, fmt.date(a.jd), d0(mod(a.lon, TAU), 3), fmt.date(b.jd), d0(mod(b.lon, TAU), 3), +r.toFixed(4), +(l * R2D).toFixed(2), +(Xp.ang * R2D).toFixed(1)]); X.plot(0, +(l * R2D).toFixed(2), +r.toFixed(4)); X.step(0); if (pts.length >= 2) X.step(1); if (pts.length >= 5) X.step(2);
  }
  // тааруулсан тойрог замаар нар төвт уртраг (jd): дундаж хөдөлгөөн n = 2π / T (T — мэдэгдэж буй одзүйн үе)
  function fitLon(jd) { const n = TAU / per, M = fit.L0 + n * (jd - fit.t0) - fit.lp, E = SP.keplerE(M, fit.e); return 2 * Math.atan2(Math.sqrt(1 + fit.e) * sin(E / 2), Math.sqrt(1 - fit.e) * cos(E / 2)) + fit.lp; }
  const trueLon = (jd) => { const p = SP.helio(key, jd); return Math.atan2(p[1], p[0]); }, earthLon = (jd) => { const p = SP.helio("earth", jd); return Math.atan2(p[1], p[0]); };
  function align(lonFn, from) { let prev = wrapPi(lonFn(from) - earthLon(from)); for (let d = 1; d < 900; d++) { const f = wrapPi(lonFn(from + d) - earthLon(from + d)); if (prev * f <= 0 && Math.abs(f) < 0.5 && Math.abs(prev) < 0.5) { let lo = from + d - 1, hi = from + d, fl = prev; for (let i = 0; i < 24; i++) { const md = (lo + hi) / 2, fm = wrapPi(lonFn(md) - earthLon(md)); if (fl * fm <= 0) hi = md; else { lo = md; fl = fm; } } return (lo + hi) / 2; } prev = f; } return NaN; }
  function doFit() {
    if (pts.length < 4) { X.note("Эллипс тааруулахад дор хаяж 4 цэг хэрэгтэй (одоо " + pts.length + "). Гаригийг өөр өөр байрлалд хүлээж «Хос ажиглалт хийх»-ийг давт."); return; }
    { const ls = pts.map((q) => q.l).sort((a, b) => a - b); let gap = ls[0] + TAU - ls[ls.length - 1]; for (let i = 1; i < ls.length; i++) gap = Math.max(gap, ls[i] - ls[i - 1]); const span = (TAU - gap) * R2D; if (span < 150) { X.note("Цэгүүд тойрог замын зөвхөн " + span.toFixed(0) + "°-ын нумыг хамарч байна. Эллипсийг найдвартай тааруулахын тулд дор хаяж 150° хэрэгтэй — гариг цааш явтал хүлээж ажиглалт нэм."); return; } }
    const f = fitEllipse(pts); if (!f) { X.note("Цэгүүд эллипс тааруулахад хангалтгүй тархсан байна — тойрог замын өөр хэсгээс нэм."); return; }
    const n = TAU / per, t0 = pts[0].jd; let sx = 0, sy = 0; for (const q of pts) { const nu = q.l - f.lp, E = 2 * Math.atan2(Math.sqrt(1 - f.e) * sin(nu / 2), Math.sqrt(1 + f.e) * cos(nu / 2)), L = E - f.e * sin(E) + f.lp - n * (q.jd - t0); sx += cos(L); sy += sin(L); } f.L0 = Math.atan2(sy, sx); f.t0 = t0; fit = f;
    setLine(fitL, 181, (i, v) => { const l = i / 180 * TAU, r = f.a * (1 - f.e * f.e) / (1 + f.e * cos(l - f.lp)); v.set(r * cos(l), 0, -r * sin(l)); }, tv); fitL.visible = true;
    const cv = [], tr = []; for (let d = 0; d <= 360; d += 5) cv.push([d, +(f.a * (1 - f.e * f.e) / (1 + f.e * cos(d * D2R - f.lp))).toFixed(4)]); for (let i = 0; i <= 72; i++) { const p = SP.helio(key, S.clock.jd + i / 72 * per); tr.push([+(mod(Math.atan2(p[1], p[0]), TAU) * R2D).toFixed(1), +Math.hypot(p[0], p[1]).toFixed(4)]); } tr.sort((a, b) => a[0] - b[0]); X.plotSet(1, cv); X.plotSet(2, tr);
    const el = SP.elementsAt(key, S.clock.jd), now = S.clock.jd, inner = el.a < 1, tp = align(fitLon, now), tt = align(trueLon, now), ev = inner ? "доод нийлэл" : "эсрэг зогсолт", aK = Math.pow(per / 365.256, 2 / 3);
    let pos = ""; if (Number.isFinite(tp)) { const e = SP.helio("earth", tp), lf = fitLon(tp), rf = f.a * (1 - f.e * f.e) / (1 + f.e * cos(lf - f.lp)), gl = Math.atan2(rf * sin(lf) - e[1], rf * cos(lf) - e[0]), g = geo(tp); pos = row2("Тэр өдрийн λ (Дэлхийгээс)", d0(mod(gl, TAU), 2) + " / эфемерид " + d0(mod(g.lon, TAU), 2)); }
    X.step(3); if (Number.isFinite(tp)) X.step(4);
    X.result("<b>" + esc(nm()) + "-ийн тойрог зам (" + pts.length + " цэгээс):</b><table>" + row2("", "<b>таны тооцоо</b> / kit-ийн элемент") + row2("Их хагас тэнхлэг a", "<b>" + f.a.toFixed(4) + "</b> / " + el.a.toFixed(4) + " а.н.") + row2("Хазгай төв e", "<b>" + f.e.toFixed(4) + "</b> / " + el.e.toFixed(4)) + row2("Перигелийн уртраг ϖ", "<b>" + d0(f.lp, 1) + "</b> / " + d0(mod(el.lp, TAU), 1)) + row2("a (Кеплерийн 3-р хуулиар T-ээс)", aK.toFixed(4) + " а.н.") +
      row2("Дараагийн " + ev, Number.isFinite(tp) ? "<b>" + fmt.date(tp) + "</b> / эфемерид " + fmt.date(tt) + " (зөрүү " + Math.abs(tp - tt).toFixed(1) + " хоног)" : "олдсонгүй") + pos + "</table>Нэг эргэлтийн зайтай хоёр ажиглалт гаригийг орон зайд «тогтоож», Дэлхийн хоёр байрлалаас гурвалжлах боломж өгдөг — Кеплер яг ингэж Ангарагийн тойрог зам тойрог биш <b>эллипс</b>, Нар нь <b>фокуст</b> оршдогийг нээсэн. Элементүүд (a, e, ϖ, эхлэлийн дундаж уртраг) мэдэгдсэн бол Кеплерийн тэгшитгэл E − e·sin E = M-ийг бодож дурын өдрийн байрлалыг урьдчилан тооцно. Багажийн алдаа σ их, харааны шугамын огтлолын өнцөг бага бол цэгүүд тарж, e, ϖ-ийн алдаа өснө.");
    card();
  }
  return {
    goal: "Гаригийг Дэлхийгээс ажиглаж <b>тойрог замын элементийг</b> (a, e, ϖ) өөрөө тодорхойлно: нэг эргэлтийн зайтай хос ажиглалтаар гаригийн байрлалыг гурвалжилж, цэгүүдэд эллипс тааруулна. Гарсан элементээсээ <b>Кеплерийн тэгшитгэлээр</b> дараагийн эсрэг зогсолтыг урьдчилан тооцож, эфемеридтэй тулгана.",
    kit: ["Нар, Дэлхий, сонгосон гариг (JPL-ийн ойролцоо элементээр тооцсон эфемерид)", "Өнцөг хэмжигч багаж: геоцентр эклиптикийн уртраг λ (алдаа σ сонгоно)", "Харааны шугамын гурвалжлал, эллипс тааруулагч (хамгийн бага квадрат)", "Кеплерийн тэгшитгэлийн бодогч (Ньютоны давталт), туслах тойргийн байгуулалт"],
    theory: "<b>Элементээс байрлал руу.</b> Дундаж аномали M = n·(t − t₀), n = 2π/T. <b>Кеплерийн тэгшитгэл E − e·sin E = M</b>-ийг давталтаар бодно: E<sub>k+1</sub> = E<sub>k</sub> − (E<sub>k</sub> − e·sin E<sub>k</sub> − M)/(1 − e·cos E<sub>k</sub>). Дараа нь r = a(1 − e·cos E), tg(ν/2) = √((1+e)/(1−e))·tg(E/2), нар төвт уртраг l = ν + ϖ.<br><b>Ажиглалтаас элемент рүү (Кеплерийн арга).</b> Гариг T хугацааны дараа орон зайн яг тэр цэгтээ буцаж ирнэ, харин Дэлхий өөр газар байна. Хоёр агшны харааны шугам (Дэлхийн байрлал + хэмжсэн λ) огтлолцох цэг нь гаригийн байрлал (r, l).<br>Фокус нь Нар дээрх эллипс: <b>1/r = [1 + e·cos(l − ϖ)] / [a(1 − e²)]</b> = A + B·cos l + C·sin l — A, B, C-д шугаман тул хамгийн бага квадратаар шууд бодогдоно: e = √(B² + C²)/A, ϖ = arctg(C/B), a = 1/[A(1 − e²)].<br>Шалгалт: Кеплерийн 3-р хууль a³ = T² (жил, а.н.).",
    safety: "Гариг, Дэлхий, Нарыг томруулсан; гаригийн шөнийн талыг харагдуулахаар нэмэлт гэрэлтүүлсэн. Тойрог замын хазайлт i-г тооцохгүй — эклиптикийн хавтгай дахь проекцыг тааруулна (Ангараг 1.85°, Буд 7.0° тул a бага зэрэг багасна). Гаригуудын харилцан таталцал (пертурбаци), гэрлийн хугацааны засварыг тооцоогүй. Одзүйн үе T-г мэдэгдэж байгаа гэж үзнэ (синод үеэс олдоно).",
    steps: ["«Хос ажиглалт хийх»-ийг дар: 1-р ажиглалт → цаг T хугацаагаар гүйнэ → 2-р ажиглалт → хоёр шугамын огтлолцол.", "Гариг тойрог замынхаа өөр хэсэгт очтол хүлээж ажиглалтаа давт (5–8 цэг; тойрог замын дор хаяж 150°-ыг хамруул, хэрэгтэй бол цагийг хурдасга).", "Цэгүүд Нарыг тойрсон муруйд эгнэж байгааг график, 3D дээр хар.", "«Тойрог замыг тодорхойлох»-оор эллипс тааруулж a, e, ϖ-г kit-ийн элементтэй тулга.", "Урьдчилан тооцсон эсрэг зогсолтын огноог эфемеридтэй харьцуул; багажийн алдааг сольж дахин туршиж нөлөөг нь үз."],
    params: [
      { k: "body", n: "Гариг", opts: TG8, v: "mars" },
      { k: "sig", n: "Багажийн алдаа σ", opts: [[60, "1′ — Тихо Браге (нүцгэн нүд)"], [10, "10″ — микрометртэй дуран"], [0.5, "0.5″ — CCD астрометр"]], v: 60 },
      { k: "rate", n: "Цагийн хурд", opts: RATES([10, 30, 100, 2, 0]), v: 10 },
      { k: "kep", n: "Кеплерийн байгуулалт (туслах тойрог)", bool: true, v: true }, { k: "tru", n: "Жинхэнэ тойрог замыг харуулах", bool: true, v: false },
    ],
    actions: [{ k: "obs", n: "Хос ажиглалт хийх", pri: true, icon: "plus" }, { k: "fit", n: "Тойрог замыг тодорхойлох", icon: "check" }],
    chart: { x: "Нар төвт уртраг l, °", y: "Нарнаас зай r, а.н.", type: "scatter", series: [{ n: "Гурвалжилсан цэг", c: "#eab308" }, { n: "Тааруулсан эллипс", c: "#e11d48" }, { n: "Эфемерид", c: "#64748b" }], xr: [0, 360] },
    cols: ["№", "Огноо 1", "λ₁", "Огноо 2 (+T)", "λ₂", "r, а.н.", "l, °", "Огтлолын өнцөг, °"],
    reset() { S.clock.jd = SP.jdOf(2026, 1, 1); setBody(); },
    onParam(k, v) { if (k === "rate") { if (!obs) S.clock.rate = +v; return; } if (k === "body") { setBody(); return; } if (k === "kep") { aux.visible = kepL.visible = !!v; mp.show(!!v); upd(); return; } if (k === "tru") { if (trueOrb) trueOrb.show(!!v); return; } },
    onAction(k) {
      if (k === "fit") { if (obs) finishObs(); doFit(); return; } if (obs) { finishObs(); return; }
      const a = shot(S.clock.jd); obs = { a, t2: a.jd + per }; e3(a.e, e1v); m1.show(true); m2.show(false); sight.visible = true; lineOf(0, a, a.d * 1.3); lineOf(1, a, 0); S.clock.rate = per / 2.4;
    },
    tick(dt) { if (obs && S.clock.jd >= obs.t2) finishObs(); upd(); cardT += dt; if (cardT > 0.5) { cardT = 0; card(); } },
    read() { const jd = S.clock.jd, g = geo(jd), el = SP.elementsAt(key, jd), r = el.a * (1 - el.e * cos(Ep)); return [["Геоцентр уртраг λ", d0(mod(g.lon, TAU), 2), ""], ["Дэлхийгээс зай", fmt.num(g.d, 4), "а.н."], ["Нарнаас зай r", fmt.num(r, 4), "а.н."], ["Одзүйн үе T", fmt.num(per, 5), "хоног"], ["Гурвалжилсан цэг", pts.length, ""], ["Ажиглалт", obs ? "T хугацааг хүлээж байна…" : "бэлэн", ""]]; },
    busy: () => !!obs,
    snap: () => ({ n: pts.length }), load() {},
  };
} };

L.sim("adt", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
