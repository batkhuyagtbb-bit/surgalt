/* surgalt.mn — сансар судлалын лабораториудын нийтлэг kit (window.SGSpace): lab-pro.js (SGPro, three r187) дээр суурилна.
   lab.js: SF {spk: "lab-sim-spk"}, SD {spk: "prok", ssy: "spk", …} — сансрын хөдөлгүүр бүрийн өмнө ачаалагдана.
   Юу өгдөг вэ:
     · сансрын үзэгдэл — жинхэнэ оддын тэнгэр (Yale BSC5, 9096 од), Сүүн зам (NASA SVS Deep Star Maps 2020), bloom, хар фон;
     · чөлөөт нислэг — WASD/QE + хулгана, утсанд дэлгэцийн жойстик; «очих» (биет рүү зөөлөн нисэх), тойрон эргэх горим;
       хурд нь хамгийн ойрын биет хүртэлх зайд тохирно (метрээс гэрлийн жил хүртэл), хөвөгч эх (floating origin);
     · бодит биетүүд — NASA/USGS-ийн нийтийн өмчийн зурагтай гариг, дагуул (static/space/*.webp), агаар мандлын гэрэлтэлт,
       өдөр/шөнийн зааг, хотын гэрэл, үүл, цагирагийн сүүдэр, хиртэлтийн сүүдэр; процедурын гариг (чулуун, хийн, мөсөн, лаав,
       дэлхий төст), одны гадаргуу (грануляц, ирмэгийн харанхуйлал, титэм), мананцар, галактик, хар нүхний линз, сүүлт од,
       астероид, тойрог зам, нарны салхи, соронзон орны шугам, пуужин/хиймэл дагуулын эд анги;
     · физик өгөгдөл — тогтмолууд, гариг/дагуул/одны хүснэгт, Кеплерийн тэгшитгэл, цаг (JD), монгол нэгжийн форматлагч.
   API-ийн бүрэн тайлбар — доорх «SGSpace.scene» ба хэсэг бүрийн толгойд; хөдөлгүүрийн жишээ — lab-sim-ssy.js.
   Координат: three-ийн Y тэнхлэг = эклиптикийн хойд туйл; эклиптик (x, y, z) → three (x, z, −y); X — хаврын тэнцлийн цэг.
   Санамсаргүй тоо — зөвхөн seed-тэй (SGSpace.rng): хамтрагчид ижил үзэгдэл харна.
   v2 (2026-12-24, бодит харагдацын шинэчлэл; API хэвээр): одны гадаргуу lo/hi-д ижил ханасан өнгө + ирмэгийн харанхуйлал + хэмжээнд
     тохирсон грануляц (S.star: sat, look: "classic"); бүх цэгэн sprite дугуй зөөлөн; lo-д нэмэгдэх гэрэлтэлт «screen» нийлүүлэлтээр
     (S.ADD) ханана; гариг/дагуул — ойрын ширхэг (uGrain), DEM-ийн налуугийн зураг (moon_nrm, mars_nrm), hi-д 4k зураг (залхуу ачаалал);
     техник — хагас гялгар будаг, дүүргэгч гэрэл (fill, env); S.arrow-ийн дэлгэцийн бүдүүний хязгаар, S.mark-ийн халхлалт/зайлалт,
     S.card-ийн жижиг дэлгэцийн горим, HUD-ийн жинхэнэ зай; үзүүлэн (demos) зөвхөн ?labdev-тэй. */
(() => {
"use strict";
if (window.SGSpace) return;
const L = window.SGLab, P = window.SGPro, G3 = window.SG3D, CUR = { S: null };
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function rng(seed) { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// gauss(rnd) — хэвийн тархалттай тоо (Box–Muller)
const gauss = (rnd) => Math.sqrt(-2 * Math.log(1 - rnd() * 0.999999)) * Math.cos(TAU * rnd());
const coarse = () => { try { return matchMedia("(pointer: coarse)").matches; } catch { return false; } };

/* ======================= тогтмол ======================= */
const C = {
  G: 6.6743e-11, c: 299792458, AU: 1.495978707e11, LY: 9.4607304725808e15, PC: 3.0856775814913673e16,
  DAY: 86400, YEAR: 365.25 * 86400, sigma: 5.670374419e-8, k: 1.380649e-23, h: 6.62607015e-34, wien: 2.897771955e-3,
  Msun: 1.98847e30, Rsun: 6.957e8, Lsun: 3.828e26, Tsun: 5772, Mearth: 5.9722e24, Rearth: 6.371e6, Mjup: 1.8982e27, Rjup: 6.9911e7,
  g0: 9.80665, OBL: 23.4392911 * D2R, J2000: 2451545.0,
};

/* ======================= өгөгдөл ======================= */
// Гаригийн тойрог замын элемент (JPL «Approximate Positions of the Planets», J2000 эклиптик, 1800–2050 он):
// [a а.н., e, I°, L°, ϖ°, Ω°] ба зуун жилийн өөрчлөлт. Одой гаригууд — ойролцоо оскуляц элемент (rate = дундаж хөдөлгөөн).
const EL = {
  mercury: [[0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593], [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]],
  venus: [[0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255], [0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418]],
  earth: [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0], [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0]],
  mars: [[1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
  jupiter: [[5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]],
  saturn: [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]],
  uranus: [[19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503], [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589]],
  neptune: [[30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574], [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664]],
  pluto: [[39.48211675, 0.24882730, 17.14001206, 238.92903833, 224.06891629, 110.30393684], [-0.00031596, 0.00005170, 0.00004818, 145.20780515, -0.04062942, -0.01183482]],
  ceres: [[2.7675, 0.0758, 10.594, 160.0, 153.9, 80.33], [0, 0, 0, 7822.6, 0, 0]],
  eris: [[67.86, 0.4407, 44.04, 30.0, 187.55, 35.95], [0, 0, 0, 64.4, 0, 0]],
  haumea: [[43.18, 0.195, 28.21, 219.0, 1.2, 122.17], [0, 0, 0, 126.9, 0, 0]],
  makemake: [[45.43, 0.161, 28.98, 180.0, 14.4, 79.62], [0, 0, 0, 117.6, 0, 0]],
};
// Биеийн физик өгөгдөл: r — дундаж радиус км, m — масс кг, rho — нягт г/см³, g — гадаргын таталцал м/с², ve — 2-р сансрын хурд км/с,
// rot — өөрийн тэнхлэгээ эргэх од зүйн үе (цаг; сөрөг = буцах эргэлт), tilt — тэнхлэгийн хазайлт °, per — тойрох үе (хоног),
// a — их хагас тэнхлэг (гариг: а.н.; дагуул: км), e, inc° (дагуулынх — гаригийн экваторт), T — дундаж температур °C,
// moons — дагуулын тоо, alb — альбедо, fl — туйлын хавтгайрал, col — дундаж өнгө, of — эх бие, tex — зургийн нэр (static/space).
const B = {
  sun: { n: "Нар", kind: "star", r: 695700, m: 1.98847e30, rho: 1.408, g: 274.0, ve: 617.7, rot: 609.12, tilt: 7.25, T: 5499, Teff: 5772, lum: 3.828e26, col: "#fff4e0" },
  mercury: { n: "Буд", kind: "planet", cls: "чулуун", r: 2439.7, m: 3.3011e23, rho: 5.427, g: 3.70, ve: 4.25, rot: 1407.6, tilt: 0.034, per: 87.969, a: 0.387098, e: 0.2056, inc: 7.005, T: 167, moons: 0, alb: 0.142, fl: 0, col: "#8c8680", tex: "mercury", proc: "rocky" },
  venus: { n: "Сугар", kind: "planet", cls: "чулуун", r: 6051.8, m: 4.8675e24, rho: 5.243, g: 8.87, ve: 10.36, rot: -5832.5, tilt: 177.36, per: 224.701, a: 0.723332, e: 0.0068, inc: 3.395, T: 464, moons: 0, alb: 0.689, fl: 0, col: "#e3c58c", tex: "venus", proc: "haze", atm: ["#f1d9a6", 0.9, 0.035] },
  earth: { n: "Дэлхий", kind: "planet", cls: "чулуун", r: 6371.0, m: 5.9722e24, rho: 5.514, g: 9.807, ve: 11.186, rot: 23.9345, tilt: 23.439, per: 365.256, a: 1.0, e: 0.0167, inc: 0, T: 15, moons: 1, alb: 0.306, fl: 0.00335, col: "#3f6fb5", tex: "earth_day", proc: "terra", atm: ["#5b9bff", 1.0, 0.025] },
  mars: { n: "Ангараг", kind: "planet", cls: "чулуун", r: 3389.5, m: 6.4171e23, rho: 3.933, g: 3.71, ve: 5.03, rot: 24.6229, tilt: 25.19, per: 686.980, a: 1.523679, e: 0.0934, inc: 1.850, T: -65, moons: 2, alb: 0.25, fl: 0.00589, col: "#b5623c", tex: "mars", proc: "rocky", atm: ["#e0a070", 0.35, 0.02] },
  jupiter: { n: "Бархасбадь", kind: "planet", cls: "хийн аварга", r: 69911, m: 1.8982e27, rho: 1.326, g: 24.79, ve: 59.5, rot: 9.9250, tilt: 3.13, per: 4332.589, a: 5.2044, e: 0.0489, inc: 1.303, T: -110, moons: 95, alb: 0.503, fl: 0.06487, col: "#c9a57c", tex: "jupiter", proc: "gas", atm: ["#e8cfa8", 0.35, 0.012] },
  saturn: { n: "Санчир", kind: "planet", cls: "хийн аварга", r: 58232, m: 5.6834e26, rho: 0.687, g: 10.44, ve: 35.5, rot: 10.656, tilt: 26.73, per: 10759.22, a: 9.5826, e: 0.0565, inc: 2.485, T: -140, moons: 274, alb: 0.342, fl: 0.09796, col: "#dcc590", proc: "gas", atm: ["#f0deb0", 0.35, 0.012], rings: "saturn" },
  uranus: { n: "Тэнгэрийн ван", kind: "planet", cls: "мөсөн аварга", r: 25362, m: 8.6810e25, rho: 1.271, g: 8.69, ve: 21.3, rot: -17.24, tilt: 97.77, per: 30688.5, a: 19.2184, e: 0.0463, inc: 0.773, T: -195, moons: 29, alb: 0.300, fl: 0.02293, col: "#a8dde0", proc: "gas", atm: ["#bfeff0", 0.5, 0.014], rings: "uranus" },
  neptune: { n: "Далайн ван", kind: "planet", cls: "мөсөн аварга", r: 24622, m: 1.02413e26, rho: 1.638, g: 11.15, ve: 23.5, rot: 16.11, tilt: 28.32, per: 60195, a: 30.11, e: 0.0095, inc: 1.770, T: -200, moons: 16, alb: 0.290, fl: 0.01708, col: "#4267d8", proc: "gas", atm: ["#7da0ff", 0.55, 0.014] },
  pluto: { n: "Плутон", kind: "dwarf", cls: "одой гариг", r: 1188.3, m: 1.303e22, rho: 1.854, g: 0.620, ve: 1.212, rot: -153.2928, tilt: 122.53, per: 90560, a: 39.482, e: 0.2488, inc: 17.14, T: -229, moons: 5, alb: 0.52, col: "#c8b39a", tex: "pluto", proc: "ice" },
  ceres: { n: "Церера", kind: "dwarf", cls: "одой гариг", r: 469.7, m: 9.3835e20, rho: 2.162, g: 0.284, ve: 0.51, rot: 9.074, tilt: 4, per: 1680, a: 2.7675, e: 0.0758, inc: 10.59, T: -105, moons: 0, alb: 0.09, col: "#8a8782", tex: "ceres", proc: "rocky" },
  eris: { n: "Эрис", kind: "dwarf", cls: "одой гариг", r: 1163, m: 1.6466e22, rho: 2.43, g: 0.82, ve: 1.38, rot: 378.9, tilt: 78, per: 204199, a: 67.86, e: 0.4407, inc: 44.04, T: -231, moons: 1, alb: 0.96, col: "#e8e6e2", proc: "ice" },
  haumea: { n: "Хаумеа", kind: "dwarf", cls: "одой гариг", r: 780, m: 4.006e21, rho: 1.885, g: 0.40, ve: 0.81, rot: 3.915, tilt: 126, per: 103410, a: 43.18, e: 0.195, inc: 28.21, T: -241, moons: 2, alb: 0.66, col: "#dcdcdc", proc: "ice" },
  makemake: { n: "Макемаке", kind: "dwarf", cls: "одой гариг", r: 715, m: 3.1e21, rho: 2.1, g: 0.40, ve: 0.76, rot: 22.83, tilt: 29, per: 111845, a: 45.43, e: 0.161, inc: 28.98, T: -239, moons: 1, alb: 0.82, col: "#d9b9a0", proc: "ice" },
  moon: { n: "Сар", kind: "moon", of: "earth", r: 1737.4, m: 7.342e22, rho: 3.344, g: 1.62, ve: 2.38, rot: 655.72, tilt: 6.68, per: 27.321661, a: 384400, e: 0.0549, inc: 5.145, T: -20, alb: 0.12, col: "#8d8a86", tex: "moon", proc: "rocky" },
  phobos: { n: "Фобос", kind: "moon", of: "mars", r: 11.27, m: 1.0659e16, rho: 1.876, g: 0.0057, ve: 0.0114, per: 0.31891, a: 9376, e: 0.0151, inc: 1.09, col: "#6f655d", proc: "rocky" },
  deimos: { n: "Деймос", kind: "moon", of: "mars", r: 6.2, m: 1.4762e15, rho: 1.471, g: 0.003, ve: 0.0056, per: 1.26244, a: 23463, e: 0.0003, inc: 0.93, col: "#8a7d70", proc: "rocky" },
  io: { n: "Ио", kind: "moon", of: "jupiter", r: 1821.6, m: 8.9319e22, rho: 3.528, g: 1.796, ve: 2.558, per: 1.769138, a: 421700, e: 0.0041, inc: 0.05, T: -143, col: "#d9c65a", tex: "io", proc: "lava" },
  europa: { n: "Европа", kind: "moon", of: "jupiter", r: 1560.8, m: 4.7998e22, rho: 3.013, g: 1.314, ve: 2.025, per: 3.551181, a: 671034, e: 0.009, inc: 0.47, T: -171, col: "#cdbfa5", tex: "europa", proc: "ice" },
  ganymede: { n: "Ганимед", kind: "moon", of: "jupiter", r: 2634.1, m: 1.4819e23, rho: 1.936, g: 1.428, ve: 2.741, per: 7.154553, a: 1070412, e: 0.0013, inc: 0.2, T: -163, col: "#9a8f84", tex: "ganymede", proc: "rocky" },
  callisto: { n: "Каллисто", kind: "moon", of: "jupiter", r: 2410.3, m: 1.0759e23, rho: 1.834, g: 1.235, ve: 2.44, per: 16.689018, a: 1882709, e: 0.0074, inc: 0.19, T: -139, col: "#6e655c", tex: "callisto", proc: "rocky" },
  mimas: { n: "Мимас", kind: "moon", of: "saturn", r: 198.2, m: 3.75e19, rho: 1.149, g: 0.064, ve: 0.159, per: 0.942422, a: 185539, e: 0.0196, inc: 1.57, col: "#c9c9c9", proc: "ice" },
  enceladus: { n: "Энцелад", kind: "moon", of: "saturn", r: 252.1, m: 1.08e20, rho: 1.609, g: 0.113, ve: 0.239, per: 1.370218, a: 237948, e: 0.0047, inc: 0.02, T: -198, col: "#f2f4f6", tex: "enceladus", proc: "ice" },
  tethys: { n: "Тефия", kind: "moon", of: "saturn", r: 531.1, m: 6.17e20, rho: 0.984, g: 0.146, ve: 0.394, per: 1.887802, a: 294619, e: 0.0001, inc: 1.12, col: "#dcdcdc", proc: "ice" },
  dione: { n: "Диона", kind: "moon", of: "saturn", r: 561.4, m: 1.095e21, rho: 1.478, g: 0.232, ve: 0.51, per: 2.736915, a: 377396, e: 0.0022, inc: 0.02, col: "#cfcfcf", proc: "ice" },
  rhea: { n: "Рея", kind: "moon", of: "saturn", r: 763.8, m: 2.307e21, rho: 1.236, g: 0.264, ve: 0.635, per: 4.518212, a: 527108, e: 0.0013, inc: 0.35, col: "#c6c6c6", proc: "ice" },
  titan: { n: "Титан", kind: "moon", of: "saturn", r: 2574.7, m: 1.3452e23, rho: 1.880, g: 1.352, ve: 2.639, per: 15.945421, a: 1221870, e: 0.0288, inc: 0.35, T: -179, col: "#d9a441", proc: "haze", atm: ["#e9a23c", 1.0, 0.05] },
  iapetus: { n: "Япет", kind: "moon", of: "saturn", r: 734.5, m: 1.806e21, rho: 1.088, g: 0.223, ve: 0.573, per: 79.3215, a: 3560820, e: 0.0286, inc: 15.47, col: "#9f958a", proc: "rocky" },
  miranda: { n: "Миранда", kind: "moon", of: "uranus", r: 235.8, m: 6.59e19, rho: 1.20, g: 0.079, ve: 0.193, per: 1.413479, a: 129390, e: 0.0013, inc: 4.23, col: "#bdbdbd", proc: "ice" },
  ariel: { n: "Ариэль", kind: "moon", of: "uranus", r: 578.9, m: 1.251e21, rho: 1.592, g: 0.269, ve: 0.559, per: 2.520379, a: 191020, e: 0.0012, inc: 0.26, col: "#c9c4bd", proc: "ice" },
  umbriel: { n: "Умбриэль", kind: "moon", of: "uranus", r: 584.7, m: 1.275e21, rho: 1.39, g: 0.2, ve: 0.52, per: 4.144177, a: 266300, e: 0.0039, inc: 0.21, col: "#7d7d7d", proc: "rocky" },
  titania: { n: "Титаниа", kind: "moon", of: "uranus", r: 788.4, m: 3.4e21, rho: 1.711, g: 0.367, ve: 0.773, per: 8.705872, a: 435910, e: 0.0011, inc: 0.34, col: "#b3aaa0", proc: "ice" },
  oberon: { n: "Оберон", kind: "moon", of: "uranus", r: 761.4, m: 3.076e21, rho: 1.63, g: 0.346, ve: 0.727, per: 13.463239, a: 583520, e: 0.0014, inc: 0.06, col: "#a39a92", proc: "rocky" },
  triton: { n: "Тритон", kind: "moon", of: "neptune", r: 1353.4, m: 2.139e22, rho: 2.061, g: 0.779, ve: 1.455, per: -5.876854, a: 354759, e: 0.00002, inc: 156.9, T: -235, col: "#d6c7c0", tex: "triton", proc: "ice" },
  charon: { n: "Харон", kind: "moon", of: "pluto", r: 606, m: 1.586e21, rho: 1.702, g: 0.288, ve: 0.59, per: 6.387230, a: 19591, e: 0.0002, inc: 0.08, col: "#9e958f", tex: "charon", proc: "rocky" },
  vesta: { n: "Веста", kind: "asteroid", r: 262.7, m: 2.5908e20, rho: 3.456, g: 0.25, ve: 0.36, rot: 5.342, per: 1325.75, a: 2.3615, e: 0.0887, inc: 7.14, col: "#9c9890", tex: "vesta", proc: "rocky" },
};
for (const k of Object.keys(B)) B[k].k = k;
const PLANETS = ["mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune"];
const DWARFS = ["ceres", "pluto", "haumea", "makemake", "eris"];
// Алдартай одод: d — зай (гэрлийн жил), sp — спектрийн анги, T — K, L/R/M — Нарны нэгжээр, V — харагдах хэмжээ, b — BSC5-ийн нэр
const STARS = [
  { k: "sun", n: "Нар", d: 1.581e-5, sp: "G2V", T: 5772, L: 1, R: 1, M: 1, V: -26.74 },
  { k: "sirius", n: "Сириус (Чоно од)", b: "Alp CMa", d: 8.60, sp: "A1V", T: 9940, L: 25.4, R: 1.711, M: 2.063, V: -1.46 },
  { k: "canopus", n: "Канопус", b: "Alp Car", d: 310, sp: "A9II", T: 7400, L: 10700, R: 71, M: 8.0, V: -0.74 },
  { k: "acen", n: "Центаврын Альфа A", b: "Alp1 Cen", d: 4.37, sp: "G2V", T: 5790, L: 1.519, R: 1.2234, M: 1.1055, V: -0.01 },
  { k: "arcturus", n: "Арктур", b: "Alp Boo", d: 36.7, sp: "K1.5III", T: 4286, L: 170, R: 25.4, M: 1.08, V: -0.05 },
  { k: "vega", n: "Вега", b: "Alp Lyr", d: 25.04, sp: "A0V", T: 9602, L: 40.12, R: 2.362, M: 2.135, V: 0.03 },
  { k: "capella", n: "Капелла", b: "Alp Aur", d: 42.9, sp: "G3III", T: 4970, L: 78.7, R: 11.98, M: 2.569, V: 0.08 },
  { k: "rigel", n: "Ригель", b: "Bet Ori", d: 860, sp: "B8Ia", T: 12100, L: 120000, R: 78.9, M: 21, V: 0.13 },
  { k: "procyon", n: "Процион", b: "Alp CMi", d: 11.46, sp: "F5IV", T: 6530, L: 6.93, R: 2.048, M: 1.499, V: 0.34 },
  { k: "achernar", n: "Ахернар", b: "Alp Eri", d: 139, sp: "B6V", T: 15000, L: 3150, R: 9.2, M: 6.7, V: 0.46 },
  { k: "betelgeuse", n: "Бетельгейзе", b: "Alp Ori", d: 550, sp: "M1Ia", T: 3600, L: 90000, R: 764, M: 16.5, V: 0.50 },
  { k: "altair", n: "Альтаир", b: "Alp Aql", d: 16.73, sp: "A7V", T: 7550, L: 10.6, R: 1.79, M: 1.79, V: 0.76 },
  { k: "aldebaran", n: "Альдебаран", b: "Alp Tau", d: 65.3, sp: "K5III", T: 3900, L: 439, R: 45.1, M: 1.16, V: 0.86 },
  { k: "antares", n: "Антарес", b: "Alp Sco", d: 550, sp: "M1.5Iab", T: 3660, L: 75900, R: 680, M: 13, V: 0.96 },
  { k: "spica", n: "Спика", b: "Alp Vir", d: 250, sp: "B1V", T: 25300, L: 20500, R: 7.47, M: 11.43, V: 0.97 },
  { k: "pollux", n: "Поллукс", b: "Bet Gem", d: 33.78, sp: "K0III", T: 4586, L: 32.7, R: 9.06, M: 1.91, V: 1.14 },
  { k: "fomalhaut", n: "Фомальгаут", b: "Alp PsA", d: 25.13, sp: "A3V", T: 8590, L: 16.63, R: 1.842, M: 1.92, V: 1.16 },
  { k: "deneb", n: "Денеб", b: "Alp Cyg", d: 2600, sp: "A2Ia", T: 8525, L: 196000, R: 203, M: 19, V: 1.25 },
  { k: "regulus", n: "Регул", b: "Alp Leo", d: 79.3, sp: "B8IV", T: 12460, L: 316, R: 3.09, M: 3.8, V: 1.35 },
  { k: "polaris", n: "Алтан гадас (Полярис)", b: "Alp UMi", d: 433, sp: "F7Ib", T: 6015, L: 1260, R: 37.5, M: 5.4, V: 1.98 },
  { k: "tauceti", n: "Китийн Тау", b: "Tau Cet", d: 11.91, sp: "G8V", T: 5320, L: 0.488, R: 0.793, M: 0.783, V: 3.50 },
  { k: "epseri", n: "Эриданы Эпсилон", b: "Eps Eri", d: 10.47, sp: "K2V", T: 5049, L: 0.32, R: 0.738, M: 0.82, V: 3.74 },
  { k: "proxima", n: "Центаврын Проксима", d: 4.2465, sp: "M5.5V", T: 2992, L: 0.001567, R: 0.1542, M: 0.1221, V: 11.13 },
  { k: "barnard", n: "Барнардын од", d: 5.96, sp: "M4V", T: 3195, L: 0.0034, R: 0.187, M: 0.162, V: 9.51 },
  { k: "siriusb", n: "Сириус B (цагаан одой)", d: 8.60, sp: "DA2", T: 25000, L: 0.056, R: 0.0084, M: 1.018, V: 8.44 },
  { k: "trappist1", n: "TRAPPIST-1", d: 40.66, sp: "M8V", T: 2566, L: 0.000553, R: 0.1192, M: 0.0898, V: 18.8 },
  { k: "vycma", n: "Их нохойн VY", d: 3900, sp: "M5Ia", T: 3490, L: 270000, R: 1420, M: 17, V: 7.9 },
];
// Спектрийн анги: дундаж температур K, өнгө, гол дарааллын масс/радиус/гэрэлтэлт (Нарны нэгж)
const SPEC = [
  { k: "O", T: 40000, col: "#9bb0ff", M: 40, R: 10, L: 300000 }, { k: "B", T: 20000, col: "#aabfff", M: 8, R: 4.5, L: 3000 },
  { k: "A", T: 8750, col: "#cad7ff", M: 2.1, R: 1.9, L: 20 }, { k: "F", T: 6750, col: "#f8f7ff", M: 1.4, R: 1.3, L: 3.5 },
  { k: "G", T: 5600, col: "#fff4ea", M: 1.0, R: 1.0, L: 1 }, { k: "K", T: 4450, col: "#ffd2a1", M: 0.7, R: 0.75, L: 0.25 },
  { k: "M", T: 3200, col: "#ffcc6f", M: 0.3, R: 0.4, L: 0.02 },
];
// Экзопланетууд: m — Дэлхийн масс, r — Дэлхийн радиус, per — хоног, a — а.н., Teq — K, host — одны түлхүүр/нэр, met — илрүүлсэн арга
const EXO = [
  { k: "51pegb", n: "51 Pegasi b", host: "51 Pegasi", m: 146, r: 21.3, per: 4.2308, a: 0.0527, Teq: 1284, met: "радиал хурд", yr: 1995 },
  { k: "hd209458b", n: "HD 209458 b", host: "HD 209458", m: 232, r: 15.6, per: 3.5247, a: 0.0472, Teq: 1449, met: "транзит", yr: 1999 },
  { k: "proxb", n: "Проксима b", host: "proxima", m: 1.07, r: 1.03, per: 11.186, a: 0.0485, Teq: 234, met: "радиал хурд", yr: 2016 },
  { k: "k186f", n: "Kepler-186 f", host: "Kepler-186", m: 1.7, r: 1.17, per: 129.94, a: 0.432, Teq: 188, met: "транзит", yr: 2014 },
  { k: "k452b", n: "Kepler-452 b", host: "Kepler-452", m: 5, r: 1.63, per: 384.84, a: 1.046, Teq: 265, met: "транзит", yr: 2015 },
  { k: "k22b", n: "Kepler-22 b", host: "Kepler-22", m: 9.1, r: 2.1, per: 289.86, a: 0.849, Teq: 262, met: "транзит", yr: 2011 },
  { k: "55cnce", n: "55 Cancri e", host: "55 Cancri", m: 7.99, r: 1.875, per: 0.7365, a: 0.01544, Teq: 1958, met: "радиал хурд", yr: 2004 },
  { k: "k218b", n: "K2-18 b", host: "K2-18", m: 8.63, r: 2.61, per: 32.94, a: 0.1591, Teq: 255, met: "транзит", yr: 2015 },
  { k: "gj1214b", n: "GJ 1214 b", host: "GJ 1214", m: 8.17, r: 2.74, per: 1.5804, a: 0.01490, Teq: 596, met: "транзит", yr: 2009 },
  { k: "wasp12b", n: "WASP-12 b", host: "WASP-12", m: 467, r: 21.7, per: 1.0914, a: 0.0234, Teq: 2580, met: "транзит", yr: 2008 },
  { k: "t1b", n: "TRAPPIST-1 b", host: "trappist1", m: 1.374, r: 1.116, per: 1.510826, a: 0.01154, Teq: 398, met: "транзит", yr: 2016 },
  { k: "t1c", n: "TRAPPIST-1 c", host: "trappist1", m: 1.308, r: 1.097, per: 2.421937, a: 0.01580, Teq: 340, met: "транзит", yr: 2016 },
  { k: "t1d", n: "TRAPPIST-1 d", host: "trappist1", m: 0.388, r: 0.788, per: 4.049219, a: 0.02227, Teq: 286, met: "транзит", yr: 2016 },
  { k: "t1e", n: "TRAPPIST-1 e", host: "trappist1", m: 0.692, r: 0.920, per: 6.101013, a: 0.02925, Teq: 250, met: "транзит", yr: 2017 },
  { k: "t1f", n: "TRAPPIST-1 f", host: "trappist1", m: 1.039, r: 1.045, per: 9.207540, a: 0.03849, Teq: 217, met: "транзит", yr: 2017 },
  { k: "t1g", n: "TRAPPIST-1 g", host: "trappist1", m: 1.321, r: 1.129, per: 12.352446, a: 0.04683, Teq: 197, met: "транзит", yr: 2017 },
  { k: "t1h", n: "TRAPPIST-1 h", host: "trappist1", m: 0.326, r: 0.755, per: 18.772866, a: 0.06189, Teq: 172, met: "транзит", yr: 2017 },
];
// Одны оршны зураглал (BSC5-ийн Байерын нэрээр; олдоогүй одыг алгасна)
const CONST = [
  { k: "UMa", n: "Долоон бурхан", l: "Eta UMa,Zet UMa,Eps UMa,Del UMa,Gam UMa,Bet UMa,Alp UMa,Del UMa" },
  { k: "UMi", n: "Бага баавгай", l: "Alp UMi,Del UMi,Eps UMi,Zet UMi,Bet UMi,Gam UMi,Eta UMi,Zet UMi" },
  { k: "Cas", n: "Кассиопея", l: "Bet Cas,Alp Cas,Gam Cas,Del Cas,Eps Cas" },
  { k: "Ori", n: "Орион (Гурван марал)", l: "Alp Ori,Gam Ori,Del Ori,Eps Ori,Zet Ori,Kap Ori,Bet Ori,Del Ori|Alp Ori,Zet Ori|Alp Ori,Lam Ori,Gam Ori" },
  { k: "Cyg", n: "Хун", l: "Alp Cyg,Gam Cyg,Eta Cyg,Bet Cyg|Del Cyg,Gam Cyg,Eps Cyg" },
  { k: "Lyr", n: "Ятга", l: "Alp Lyr,Zet Lyr,Bet Lyr,Gam Lyr,Del Lyr,Zet Lyr" },
  { k: "Aql", n: "Бүргэд", l: "Gam Aql,Alp Aql,Bet Aql|Alp Aql,Del Aql,Lam Aql|Zet Aql,Del Aql,The Aql" },
  { k: "Leo", n: "Арслан", l: "Alp Leo,Eta Leo,Gam Leo,Zet Leo,Mu Leo,Eps Leo|Alp Leo,The Leo,Bet Leo,Del Leo,Gam Leo|Del Leo,The Leo" },
  { k: "Sco", n: "Хилэнц", l: "Bet Sco,Del Sco,Pi Sco|Del Sco,Sig Sco,Alp Sco,Tau Sco,Eps Sco,Mu Sco,Zet Sco,Eta Sco,The Sco,Iot Sco,Kap Sco,Lam Sco" },
  { k: "Cru", n: "Өмнөд загалмай", l: "Alp Cru,Gam Cru|Bet Cru,Del Cru" },
  { k: "Tau", n: "Үхэр", l: "Bet Tau,Eps Tau,Del Tau,Gam Tau,The Tau,Alp Tau,Zet Tau" },
  { k: "Gem", n: "Ихэр", l: "Alp Gem,Eps Gem,Mu Gem|Bet Gem,Del Gem,Zet Gem,Gam Gem|Alp Gem,Bet Gem" },
  { k: "CMa", n: "Их нохой", l: "Bet CMa,Alp CMa,Del CMa,Eps CMa|Del CMa,Eta CMa" },
  { k: "Boo", n: "Хоньчин", l: "Eta Boo,Alp Boo,Eps Boo,Del Boo,Bet Boo,Gam Boo,Rho Boo,Alp Boo" },
  { k: "Peg", n: "Пегас", l: "Alp Peg,Bet Peg,Alp And,Gam Peg,Alp Peg|Alp And,Del And,Bet And,Gam And" },
  { k: "Aur", n: "Жолооч", l: "Alp Aur,Bet Aur,The Aur,Bet Tau,Iot Aur,Alp Aur" },
  { k: "Cen", n: "Центавр", l: "Alp Cen,Bet Cen,Eps Cen,Zet Cen|Eps Cen,Gam Cen,Del Cen" },
  { k: "Sgr", n: "Нум", l: "Gam Sgr,Del Sgr,Eps Sgr,Zet Sgr,Phi Sgr,Del Sgr|Phi Sgr,Lam Sgr,Del Sgr|Zet Sgr,Tau Sgr,Sig Sgr,Phi Sgr" },
];

/* ======================= тоон арга, цаг ======================= */
// kepler(M, e) → хазгай аномали E (рад): Ньютоны арга
function keplerE(M, e) {
  M = ((M % TAU) + TAU + Math.PI) % TAU - Math.PI;
  let E = e < 0.8 ? M : Math.PI * Math.sign(M || 1);
  for (let i = 0; i < 30; i++) { const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); E -= d; if (Math.abs(d) < 1e-12) break; }
  return E;
}
// elementsAt(key, jd) → {a, e, i, L, lp (ϖ), node (Ω), w (ω), M} (рад, а.н.)
function elementsAt(key, jd) {
  const el = EL[key]; if (!el) return null;
  const Tc = (jd - C.J2000) / 36525, v = el[0].map((x, i) => x + el[1][i] * Tc);
  const o = { a: v[0], e: v[1], i: v[2] * D2R, L: v[3] * D2R, lp: v[4] * D2R, node: v[5] * D2R };
  o.w = o.lp - o.node; o.M = o.L - o.lp; return o;
}
// orbitPoint(el, E) → эклиптикийн [x, y, z] (el.a-ийн нэгжээр); orbitXYZ(el, M) — дундаж аномалиас
function orbitPoint(el, E) {
  const xp = el.a * (Math.cos(E) - el.e), yp = el.a * Math.sqrt(1 - el.e * el.e) * Math.sin(E);
  const cw = Math.cos(el.w), sw = Math.sin(el.w), cn = Math.cos(el.node), sn = Math.sin(el.node), ci = Math.cos(el.i), si = Math.sin(el.i);
  return [(cw * cn - sw * sn * ci) * xp + (-sw * cn - cw * sn * ci) * yp, (cw * sn + sw * cn * ci) * xp + (-sw * sn + cw * cn * ci) * yp, sw * si * xp + cw * si * yp];
}
const orbitXYZ = (el, M) => orbitPoint(el, keplerE(M, el.e));
// helio(key, jd) → нар төвт эклиптикийн [x, y, z] а.н.
function helio(key, jd) { const el = elementsAt(key, jd); return el ? orbitXYZ(el, el.M) : [0, 0, 0]; }
// moonGeo(jd) → Сарын геоцентр эклиптикийн [x, y, z] км (хялбар онол: ±0.3°, ±1000 км орчим)
function moonGeo(jd) {
  const d = jd - C.J2000, Lm = (218.316 + 13.176396 * d) * D2R, M = (134.963 + 13.064993 * d) * D2R, F = (93.272 + 13.229350 * d) * D2R;
  const Ms = (357.529 + 0.98560028 * d) * D2R, Dm = (297.850 + 12.190749 * d) * D2R;
  const lon = Lm + (6.289 * Math.sin(M) + 1.274 * Math.sin(2 * Dm - M) + 0.658 * Math.sin(2 * Dm) - 0.186 * Math.sin(Ms) - 0.114 * Math.sin(2 * F)) * D2R;
  const lat = (5.128 * Math.sin(F) + 0.281 * Math.sin(M + F) - 0.278 * Math.sin(F - M)) * D2R;
  const r = 385001 - 20905 * Math.cos(M) - 3699 * Math.cos(2 * Dm - M) - 2956 * Math.cos(2 * Dm);
  return [r * Math.cos(lat) * Math.cos(lon), r * Math.cos(lat) * Math.sin(lon), r * Math.sin(lat)];
}
// Цаг: JD ↔ огноо (UTC), GMST (рад)
const jdOf = (y, m = 1, d = 1, h = 0) => Date.UTC(y, m - 1, d, 0, 0, 0) / 86400000 + 2440587.5 + h / 24;
const jdNow = () => Date.now() / 86400000 + 2440587.5;
const jdDate = (jd) => new Date((jd - 2440587.5) * 86400000);
function gmst(jd) { const d = jd - C.J2000; return ((280.46061837 + 360.98564736629 * d) % 360 + 360) % 360 * D2R; }
// equatorial (RA, Dec рад) → three нэгж вектор [x, y, z];  ecl2three([x,y,z])
function eq2three(ra, dec) {
  const x = Math.cos(dec) * Math.cos(ra), y = Math.cos(dec) * Math.sin(ra), z = Math.sin(dec), ce = Math.cos(C.OBL), se = Math.sin(C.OBL);
  const ye = y * ce + z * se, ze = -y * se + z * ce; return [x, ze, -ye];
}
const ecl2three = (v) => [v[0], v[2], -v[1]];
// Хар биеийн өнгө: T (K) → [r, g, b] шугаман (0…1, хамгийн их суваг = 1); bv2T(B−V) → K
function tempRGB(Tk) {
  const t = clamp(Tk, 1000, 40000) / 100; let r, g, b;
  r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
  g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
  b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  const s = [r, g, b].map((v) => Math.pow(clamp(v, 0, 255) / 255, 2.2)), m = Math.max(...s) || 1;
  return s.map((v) => v / m);
}
const bv2T = (bv) => 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62));

/* ======================= монгол форматлагч ======================= */
const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
const fmt = {
  // num(v, sig) — утга бүхий sig оронтой, мянгатын зайтай: 12 345.6
  num(v, sig = 4) {
    if (v == null || !Number.isFinite(+v)) return "—"; v = +v; if (v === 0) return "0";
    const a = Math.abs(v); if (a >= 1e9 || a < 1e-4) return fmt.sci(v, Math.max(2, sig - 1));
    const dec = clamp(sig - 1 - Math.floor(Math.log10(a)), 0, 8); let s = v.toFixed(dec);
    if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
    const [i, f] = s.split("."); return i.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + (f ? "." + f : "");
  },
  // sci(v, sig) — 5.97×10²⁴
  sci(v, sig = 3) {
    if (v == null || !Number.isFinite(+v)) return "—"; v = +v; if (v === 0) return "0";
    let ex = Math.floor(Math.log10(Math.abs(v))), m = v / Math.pow(10, ex); if (Math.abs(+m.toFixed(sig - 1)) >= 10) { m /= 10; ex++; }
    return m.toFixed(sig - 1) + "×10" + String(ex).split("").map((ch) => SUP[ch] ?? ch).join("");
  },
  // dist(м) → "384 400 км" / "1.52 а.н." / "4.25 гэрлийн жил"
  dist(m, sig = 4) {
    if (m == null || !Number.isFinite(+m)) return "—"; const a = Math.abs(m);
    if (a < 1) return fmt.num(m * 100, sig) + " см";
    if (a < 1e4) return fmt.num(m, sig) + " м";
    if (a < 2e9) return fmt.num(m / 1e3, sig) + " км";
    if (a < 0.02 * C.AU) return fmt.num(m / 1e9, sig) + " сая км";
    if (a < 3000 * C.AU) return fmt.num(m / C.AU, sig) + " а.н.";
    if (a < 1e4 * C.LY) return fmt.num(m / C.LY, sig) + " гэрлийн жил";
    if (a < 1e7 * C.LY) return fmt.num(m / C.LY / 1e3, sig) + " мянган г.ж.";
    if (a < 1e10 * C.LY) return fmt.num(m / C.LY / 1e6, sig) + " сая г.ж.";
    return fmt.num(m / C.LY / 1e9, sig) + " тэрбум г.ж.";
  },
  au: (m, sig = 4) => fmt.num(m / C.AU, sig) + " а.н.", ly: (m, sig = 4) => fmt.num(m / C.LY, sig) + " г.ж.", pc: (m, sig = 4) => fmt.num(m / C.PC, sig) + " пк",
  // speed(м/с) → "7.66 км/с" / "0.12 c" / "гэрлээс 300× хурдан"
  speed(v, sig = 3) {
    if (v == null || !Number.isFinite(+v)) return "—"; const a = Math.abs(v);
    if (a < 1e3) return fmt.num(v, sig) + " м/с";
    if (a < 0.01 * C.c) return fmt.num(v / 1e3, sig) + " км/с";
    if (a <= C.c) return fmt.num(v / C.c, sig) + " c";
    return "гэрлээс " + fmt.num(a / C.c, 2) + "× хурдан";
  },
  // time(сек) → "45 с" / "3 ц 12 мин" / "27.3 хоног" / "11.86 жил"
  time(s, sig = 3) {
    if (s == null || !Number.isFinite(+s)) return "—"; const a = Math.abs(s);
    if (a < 60) return fmt.num(s, sig) + " с";
    if (a < 3600) return fmt.num(s / 60, sig) + " мин";
    if (a < 86400) { const h = Math.floor(a / 3600), m = Math.round((a - h * 3600) / 60); return (s < 0 ? "−" : "") + h + " ц" + (m ? " " + m + " мин" : ""); }
    if (a < 2 * C.YEAR) return fmt.num(s / 86400, sig) + " хоног";
    if (a < 1e6 * C.YEAR) return fmt.num(s / C.YEAR, sig) + " жил";
    if (a < 1e9 * C.YEAR) return fmt.num(s / C.YEAR / 1e6, sig) + " сая жил";
    return fmt.num(s / C.YEAR / 1e9, sig) + " тэрбум жил";
  },
  // date(jd) → "2026-03-14"; dateTime(jd) → "2026-03-14 08:30"
  date(jd) { const d = jdDate(jd); return Number.isFinite(d.getTime()) ? d.toISOString().slice(0, 10) : "—"; },
  dateTime(jd) { const d = jdDate(jd); return Number.isFinite(d.getTime()) ? d.toISOString().slice(0, 16).replace("T", " ") : "—"; },
  mass(kg, sig = 3) { return fmt.sci(kg, sig) + " кг"; },
  temp(c) { return (c > 0 ? "+" : c < 0 ? "−" : "") + fmt.num(Math.abs(c), 3) + " °C"; },
  deg(r, dec = 1) { return (r * R2D).toFixed(dec) + "°"; },
  // hms(рад) — шулуун өгсөлт "05ц 14м 32с";  dms(рад) — "+12° 34′"
  hms(r) { let h = (((r * R2D / 15) % 24) + 24) % 24; const H = Math.floor(h), M = Math.floor((h - H) * 60), S = Math.round(((h - H) * 60 - M) * 60); return String(H).padStart(2, "0") + "ц " + String(M).padStart(2, "0") + "м " + String(Math.min(59, S)).padStart(2, "0") + "с"; },
  dms(r) { const d = r * R2D, a = Math.abs(d), D = Math.floor(a), M = Math.round((a - D) * 60); return (d < 0 ? "−" : "+") + D + "° " + String(Math.min(59, M)).padStart(2, "0") + "′"; },
};

/* ======================= GLSL ======================= */
// Бүх шейдер харах огторгуйд (view space) ажиллана: three нь modelView матрицыг CPU дээр double-оор үржүүлдэг тул
// камераас сая км-ийн зайд ч чичиргээгүй. Төгсгөлд tonemapping + colorspace (lo: шууд дэлгэц рүү, hi: HDR буфер рүү).
const GL_NOISE = `
float h31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < OCT; i++) { s += a * vnoise(p); p = p * 2.03 + vec3(17.1, 3.7, 9.2); a *= 0.5; } return s / (1.0 - a * 2.0); }
`;
const GL_END = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n";
// Дэлгэцийн шугаман өнгө d (0…1) → hi чанарт HDR буферт бичих утга (дараа нь ACES-ээр яг d болж гарна); lo-д материал toneMapped:false тул шууд d.
const GL_DISP = `
float sgFit(float v){ return clamp((v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081), 0.0, 1.0); }
#ifdef SG_HDR
vec3 sgOut(vec3 d){ const mat3 OI = mat3(vec3(0.64304, 0.05927, 0.00596), vec3(0.31119, 0.93144, 0.06393), vec3(0.04578, 0.00929, 0.93012));
  const mat3 II = mat3(vec3(1.76474, -0.14703, -0.03634), vec3(-0.67578, 1.16025, -0.16244), vec3(-0.08896, -0.01322, 1.19877));
  vec3 x = clamp(OI * d, 0.0, 0.985); vec3 A = 0.983729 * x - 1.0, B = 0.432951 * x - 0.0245786, Cq = 0.238081 * x + 0.000090537;
  vec3 v = (-B - sqrt(max(B * B - 4.0 * A * Cq, 0.0))) / (2.0 * A); return max(II * v, 0.0) * 0.6; }
#else
vec3 sgOut(vec3 d){ return d; }
#endif
`;
const VS_BODY = `varying vec3 vN; varying vec3 vP; varying vec2 vUv; varying vec3 vO; varying vec3 vAx;
void main(){ vUv = uv; vO = position; vAx = normalMatrix * vec3(0.0, 1.0, 0.0); vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }`;
// Хиртэлт (бөмбөрцөг халхлагч, хагас сүүдэртэй) ба цагирагийн сүүдэр
const GL_SHADOW = `
uniform vec4 uOcc[4]; uniform int uOccN; uniform float uSunR;
uniform vec3 uRingN; uniform vec2 uRing; uniform sampler2D uRingTex; uniform float uRingK;
float occl(vec3 P, vec3 Lv, float dS){ float s = 1.0;
  for (int i = 0; i < 4; i++) { if (i >= uOccN) break; vec3 oc = uOcc[i].xyz - P; float t = dot(oc, Lv); if (t <= 0.0 || t > dS) continue;
    float d = length(oc - t * Lv), ao = uOcc[i].w / t, as = max(uSunR / dS, 1e-6), sep = d / t;
    float full = ao >= as ? 0.0 : 1.0 - (ao * ao) / (as * as);
    s *= mix(full, 1.0, smoothstep(abs(ao - as), ao + as, sep)); }
  return s; }
float ringSh(vec3 P, vec3 Lv, vec3 Cc){ if (uRingK <= 0.0) return 1.0; float dn = dot(Lv, uRingN); if (abs(dn) < 1e-4) return 1.0;
  float t = dot(Cc - P, uRingN) / dn; if (t <= 0.0) return 1.0; float r = length(P + Lv * t - Cc); float u = (r - uRing.x) / (uRing.y - uRing.x);
  if (u < 0.0 || u > 1.0) return 1.0; return 1.0 - texture2D(uRingTex, vec2(u, 0.5)).a * uRingK; }
`;
// Гариг/дагуулын гадаргуу: зураг (uMapK=1) эсвэл процедур (PROC: 0 өнгө, 1 чулуун, 2 хийн, 3 мөсөн, 4 лаав, 5 дэлхий төст, 6 манан)
const FS_BODY = `
uniform vec3 uSun; uniform vec3 uC; uniform float uR; uniform vec3 uLight; uniform float uAmb; uniform float uFlat;
uniform vec3 uAtm; uniform float uAtmK; uniform float uTime; uniform vec3 uSeed;
uniform sampler2D uMap; uniform sampler2D uNight; uniform sampler2D uCloud; uniform sampler2D uTopo;
uniform float uMapK; uniform float uNightK; uniform float uCloudK; uniform float uTopoK; uniform float uCloudU; uniform float uSpec; uniform float uLunar; uniform float uBump;
uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3; uniform vec3 uC4; uniform vec4 uPp; uniform float uEmis; uniform float uGain;
#ifdef SG_TEX
uniform vec2 uTexSz; uniform vec2 uTopoSz;
#endif
#ifdef SG_FX
uniform vec2 uDet; uniform sampler2D uGrain;
#endif
#ifdef SG_NRM
uniform sampler2D uNrm; uniform float uNrmK;
#endif
#if defined(SG_FX) || defined(SG_NRM)
uniform float uFx;
#endif
varying vec3 vN; varying vec3 vP; varying vec2 vUv; varying vec3 vO; varying vec3 vAx;
${GL_NOISE}${GL_SHADOW}
#if PROC == 1 && OCT > 3
float crater(vec3 p, float sc){ vec3 q = p * sc, i = floor(q), f = fract(q); float d = 9.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(float(x), float(y), float(z));
    vec3 o = vec3(h31(i + g), h31(i + g + 7.3), h31(i + g + 13.7)); float rr = 0.16 + 0.3 * h31(i + g + 3.1); d = min(d, length(g + o - f) / rr); }
  return (d < 1.0 ? (d * d - 1.0) * 0.7 : 0.0) + 0.3 * exp(-pow((d - 1.0) * 5.0, 2.0)); }
#endif
void proc(vec3 o, out vec3 alb, out float H, out float ocean, out float cloud, out vec3 emis){
  alb = uC1; H = 0.0; ocean = 0.0; cloud = 0.0; emis = vec3(0.0);
#if PROC == 1
  float h = fbm(o * uPp.x + uSeed); float m = fbm(o * uPp.x * 0.45 + uSeed.zxy);
  alb = mix(uC1, uC2, smoothstep(0.3, 0.7, h)); alb = mix(alb, uC3, smoothstep(0.5, 0.72, m) * 0.75); H = h;
 #if OCT > 3
  float cr = crater(o + uSeed * 0.1, uPp.z) + 0.5 * crater(o + uSeed.yzx * 0.1, uPp.z * 2.7); H += cr * 0.22 * uPp.w; alb *= 1.0 + cr * 0.18 * uPp.w;
 #endif
#elif PROC == 2
  float t = fbm(vec3(o.x * 1.5, o.y * uPp.x * 2.0, o.z * 1.5) * 1.3 + uSeed); float w = fbm(o * uPp.x * 3.0 + uSeed.yzx + vec3(0.0, 0.0, uTime * 0.01));
  float lat = o.y + (w - 0.5) * uPp.y; float b = 0.5 + 0.5 * sin(lat * uPp.z + t * 2.0);
  alb = mix(uC1, uC2, smoothstep(0.15, 0.85, b)); alb = mix(alb, uC3, smoothstep(0.5, 0.9, fbm(vec3(o.x, lat * 5.0, o.z) * 2.0 + uSeed.zxy)) * 0.6);
  float s = smoothstep(0.7, 0.78, fbm(vec3(o.x, lat * 2.0, o.z) * 3.5 + uSeed * 3.0)) * uPp.w; alb = mix(alb, uC4, s);
  alb *= 1.0 - 0.3 * smoothstep(0.55, 1.0, abs(o.y));
#elif PROC == 3
  float h = fbm(o * uPp.x + uSeed); float cr = pow(1.0 - abs(2.0 * fbm(o * uPp.x * 1.7 + uSeed.yzx) - 1.0), 10.0);
  alb = mix(uC1, uC2, smoothstep(0.35, 0.75, h)); alb = mix(alb, uC3, cr * uPp.y); H = h * 0.5 - cr * 0.3;
#elif PROC == 4
  float h = fbm(o * uPp.x + uSeed); float cr = pow(1.0 - abs(2.0 * fbm(o * uPp.x * 1.3 + uSeed.yzx + vec3(0.0, uTime * 0.004, 0.0)) - 1.0), 7.0);
  alb = mix(uC1, uC2, h); float hot = cr * smoothstep(0.62, 0.3, h); emis = uC3 * hot * uPp.y * (0.8 + 0.4 * sin(uTime * 0.7 + h * 20.0)); alb *= 1.0 - 0.6 * hot; H = h;
#elif PROC == 5
  float h = fbm(o * uPp.x + uSeed); float sea = uPp.y; float land = smoothstep(sea, sea + 0.015, h);
  vec3 lc = mix(uC2, uC3, smoothstep(sea, sea + 0.22, h + (fbm(o * 6.0 + uSeed.zxy) - 0.5) * 0.25));
  float ice = smoothstep(uPp.z, uPp.z + 0.07, abs(o.y) + (h - 0.5) * 0.25);
  alb = mix(uC1 * (0.55 + 0.9 * smoothstep(sea - 0.22, sea, h)), lc, land); alb = mix(alb, vec3(0.93), ice); ocean = (1.0 - land) * (1.0 - ice);
  cloud = smoothstep(0.5, 0.72, fbm(o * 3.0 + uSeed.yxz * 2.0 + vec3(uTime * 0.003, 0.0, 0.0)) * 0.7 + 0.3 * fbm(o * 9.0 + uSeed)) * uPp.w; H = land * h;
#elif PROC == 6
  float t = fbm(vec3(o.x, o.y * 2.5, o.z) * uPp.x + uSeed + vec3(uTime * 0.003, 0.0, 0.0)); float b = 0.5 + 0.5 * sin(o.y * uPp.z + t * 5.0 + o.x * 0.8);
  alb = mix(uC1, uC2, b * 0.55 + t * 0.45);
#endif
}
// Зургийн сүлжээг C1 тасралтгүй болгож уншина (өндрийн зургийн уламжлал — bump — томруулахад шаталж харагдахгүй)
vec2 sgSmUv(vec2 uv, vec2 sz){ vec2 p = uv * sz + 0.5; vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return (i + f - 0.5) / sz; }
#if OCT > 3 && defined(SG_TEX)
// B-spline бикубик уншилт (4 билинеар уншилтаар): томорсон зураг дөрвөлжин текселгүй, зөөлөн гарна
vec3 sgCubic(sampler2D t, vec2 uv, vec2 sz){ vec2 p = uv * sz - 0.5; vec2 i = floor(p), f = p - i, f2 = f * f, f3 = f2 * f;
  vec2 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0, w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0, w3 = f3 / 6.0, w2 = 1.0 - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3, h0 = (i - 0.5 + w1 / g0) / sz, h1 = (i + 1.5 + w3 / g1) / sz;
  h0.y = clamp(h0.y, 0.0, 1.0); h1.y = clamp(h1.y, 0.0, 1.0);
  return g0.y * (g0.x * textureLod(t, vec2(h0.x, h0.y), 0.0).rgb + g1.x * textureLod(t, vec2(h1.x, h0.y), 0.0).rgb) + g1.y * (g0.x * textureLod(t, vec2(h0.x, h1.y), 0.0).rgb + g1.x * textureLod(t, vec2(h1.x, h1.y), 0.0).rgb); }
#endif
void main(){
  vec3 o = normalize(vO); vec3 alb; float H; float ocean; float cloud; vec3 emis;
  if (uMapK < 0.999) proc(o, alb, H, ocean, cloud, emis); else { alb = vec3(0.0); H = 0.0; ocean = 0.0; cloud = 0.0; emis = vec3(0.0); }
  float Hd = 0.0, bk = uBump;
  if (uMapK > 0.001) {
    vec3 tx = texture2D(uMap, vUv).rgb;
 #if OCT > 3 && defined(SG_TEX)
    { float tq = fwidth(vUv.y) * uTexSz.y; if (tq < 0.55 && uTexSz.y > 2.0) tx = mix(sgCubic(uMap, vUv, uTexSz), tx, smoothstep(0.3, 0.55, tq)); }
 #endif
    alb = mix(alb, tx, uMapK); emis *= 1.0 - uMapK; cloud *= 1.0 - uMapK;
    // зураг томорсон хэмжээ: tpp = нэг пикселд ногдох тексел (өргөргийн дагуу — туйл, залгаасанд тогтвортой)
#ifdef SG_TEX
    float tpp = fwidth(vUv.y) * uTexSz.y;
    if (uTopoK > 0.0) H = texture2D(uTopo, sgSmUv(vUv, uTopoSz)).r * uTopoK; else { H = dot(tx, vec3(0.33)) * 0.6; bk *= smoothstep(0.3, 0.9, tpp); }
#else
    if (uTopoK > 0.0) H = texture2D(uTopo, vUv).r * uTopoK; else H = dot(tx, vec3(0.33)) * 0.6;
#endif
    if (uSpec > 0.0) {
 #if OCT > 3
      vec3 tb = texture2D(uMap, vUv, 1.5).rgb;
 #else
      vec3 tb = tx;
 #endif
      ocean = smoothstep(0.004, 0.04, tb.b - max(tb.r, tb.g) * 1.05) * smoothstep(0.15, 0.09, dot(tb, vec3(0.33))); }
    if (uCloudK > 0.0) { float cl = texture2D(uCloud, vec2(vUv.x + uCloudU, vUv.y)).r; cloud = cl * sqrt(cl) * 0.9 * uCloudK; }
    if (uTopoK <= 0.0) bk *= 1.0 - clamp(cloud, 0.0, 1.0); // үүлэн дор өнгөнөөс гаргасан рельеф хэрэггүй
    // ойртоход зураг бүдгэрэх тул процедурын нарийн ширхэг нэмнэ (дэлгэцэд ≈ 6 px хэмжээтэй, тасралтгүй LOD; зураг хангалттай нягт бол унтарна)
    // uFx (0…1): lo чанарт төхөөрөмж чөлөөтэй зурж байвал л асна (S.perf); hi-д үргэлж 1. Uniform салаалалт тул доторх уламжлалууд зөв.
#ifdef SG_FX
    if (uFx > 0.0) {
    float mg = (1.0 - smoothstep(0.2, 0.65, tpp)) * uDet.x * uMapK * (1.0 - ocean) * (1.0 - clamp(cloud, 0.0, 1.0)) * uFx;
    vec3 dox = dFdx(o), doy = dFdy(o); float fpo = length(abs(dox) + abs(doy)), fpm = length(cross(dox, doy)) / max(fpo, 1e-9);
    // ширхгийн координат: шоо проекц (туйлд сунахгүй); градиентыг дотоод салаалалтын гадна тооцно (textureGrad — салаалалт жинхэнээрээ алгасагдана)
    vec3 ao = abs(o); vec2 gu = (ao.x > ao.y && ao.x > ao.z ? o.yz : (ao.y > ao.z ? o.zx : o.xy)) * 80.0; vec2 ggx = dFdx(gu) * 0.125, ggy = dFdy(gu) * 0.125;
    if (mg > 0.004 && uTexSz.y > 2.0) { // uGrain-ийн mip түвшин бүр тусдаа шуугиан → ямар ч зайд ≈ 6 px ширхэг, түвшин хооронд (trilinear) тасралтгүй шилжинэ
      float da = textureGrad(uGrain, gu, ggx, ggy).r - 0.5; Hd = da * fpm * 0.5;
 #if OCT > 3
      float db = textureGrad(uGrain, gu.yx * 0.37 + 0.43, ggx.yx * 0.12, ggy.yx * 0.12).r - 0.5; da = da * 0.6 + db * 0.6; Hd += db * fpm * 1.4;
 #endif
      alb *= 1.0 + da * 0.2 * mg; Hd *= mg * uDet.y;
 #if OCT <= 3 && defined(SG_NRM)
      if (uNrmK > 0.0) Hd = 0.0;
 #endif
    }
    }
#endif
  }
  vec3 V = normalize(-vP); vec3 Ld = uSun - vP; float dS = length(Ld); vec3 Lv = Ld / dS; vec3 Ng = normalize(vN); vec3 N = Ng;
#ifdef SG_NRM
  float nk = uNrmK * uFx;
  if (nk > 0.0) { // налуугийн зураг (DEM-ээс урьдчилан тооцсон; дээд тал = зүүн, доод тал = хойд чиглэлийн налуу, sqrt кодчилол; uNrmK = 0.6 × томруулалт) — уламжлалын bump-аас цэвэр
    float vv = clamp(vUv.y, 0.004, 0.996) * 0.5; vec2 e = vec2(texture2D(uNrm, vec2(vUv.x, vv + 0.5)).r, texture2D(uNrm, vec2(vUv.x, vv)).r) * 2.0 - 1.0; vec2 sl = e * abs(e) * nk; vec3 ax = normalize(vAx); vec3 ea = cross(ax, Ng); float el = length(ea);
    if (el > 1e-4) { ea /= el; vec3 no = cross(Ng, ea); N = normalize(Ng - sl.x * ea - sl.y * no); }
    bk *= 1.0 - uFx; }
#endif
  { vec3 dpx = dFdx(vP), dpy = dFdy(vP); float hx = dFdx(H) * bk, hy = dFdy(H) * bk;
#ifdef SG_FX
    if (uFx > 0.0) { float kd = smoothstep(0.04, 0.32, dot(Ng, Lv)); hx += dFdx(Hd) * kd; hy += dFdy(Hd) * kd; }
#endif
   
    if (abs(hx) + abs(hy) > 0.0) { vec3 r1 = cross(dpy, N), r2 = cross(N, dpx); float det = dot(dpx, r1); vec3 g = sign(det) * (hx * r1 + hy * r2) * uR; float gl = length(g), lim = 0.42 * abs(det); if (gl > lim) g *= lim / gl; N = normalize(abs(det) * N - g); } }
  float ndl0 = dot(Ng, Lv); float dif = clamp(dot(N, Lv), 0.0, 1.0) * smoothstep(-0.06, 0.08, ndl0); dif = mix(dif, sqrt(dif), uLunar);
  float sh = occl(vP, Lv, dS) * ringSh(vP, Lv, uC); float lum = dot(uLight, vec3(0.333));
  vec3 col = alb * (uLight * dif * sh + uAmb);
  if (uSpec > 0.0) { vec3 Hh = normalize(Lv + V); float nh = max(dot(Ng, Hh), 0.0); col += uLight * sh * ocean * (1.0 - cloud) * uSpec * (pow(nh, 110.0) * 0.9 + pow(nh, 14.0) * 0.05) * step(0.0, ndl0); }
  col = mix(col, vec3(1.0) * (uLight * clamp(ndl0 * 1.15 + 0.05, 0.0, 1.0) * sh + uAmb), clamp(cloud, 0.0, 1.0) * 0.92);
  if (uNightK > 0.0) col += texture2D(uNight, vUv).rgb * uNightK * smoothstep(0.06, -0.2, ndl0) * (1.0 - 0.8 * cloud);
  col += emis * uEmis;
  if (uAtmK > 0.0) { float fr = pow(1.0 - max(dot(Ng, V), 0.0), 3.2); float day = smoothstep(-0.2, 0.35, ndl0);
    col += uAtm * uAtmK * (0.05 + 0.85 * fr) * day * sh * lum * 0.5;
    col += vec3(1.0, 0.42, 0.18) * uAtmK * fr * 0.22 * smoothstep(0.16, 0.0, abs(ndl0 - 0.03)) * lum * sh; }
  col = mix(col, alb + emis, uFlat) * uGain;
  gl_FragColor = vec4(col, 1.0);${GL_END}}`;
// Агаар мандлын гадна гэрэлтэлт (BackSide бүрхүүл): харааны шугамын гаригийн төвд хамгийн ойртох зайгаар нягтыг тооцно
const FS_ATMO = `
uniform vec3 uC; uniform vec3 uSun; uniform vec3 uAtm; uniform float uR; uniform float uH; uniform float uRs; uniform float uK; uniform vec3 uLight;
uniform vec4 uOcc[4]; uniform int uOccN; uniform float uSunR;
varying vec3 vP;
void main(){ vec3 D = normalize(vP); float tc = max(dot(uC, D), 0.0); vec3 Q = tc * D; float b = length(uC - Q);
  float dens = exp(-max(b - uR, 0.0) / uH) * smoothstep(uRs, uR + (uRs - uR) * 0.35, b);
  vec3 n = normalize(Q - uC); vec3 Lv = normalize(uSun - uC); float mu = dot(n, Lv); float day = smoothstep(-0.16, 0.22, mu);
  vec3 col = mix(vec3(1.0, 0.5, 0.25) * 0.7, uAtm, smoothstep(-0.08, 0.22, mu));
  float a = dens * day * uK * dot(uLight, vec3(0.333)) * 0.55;
  gl_FragColor = vec4(col * a, 1.0);${GL_END}}`;
const VS_VIEW = "varying vec3 vP; varying vec3 vO; varying vec2 vUv; void main(){ vUv = uv; vO = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }";
// Цагираг: 1D бүтэц (rgb өнгө, a нягт); гаригийн сүүдэр; гэрэлтсэн/гэрэл нэвтэрсэн тал
const FS_RING = `
uniform vec3 uC; uniform vec3 uSun; uniform float uR; uniform vec3 uLight; uniform float uAmb; uniform vec3 uRingN; uniform vec2 uRing; uniform sampler2D uRingTex; uniform float uOp;
varying vec3 vP; varying vec3 vO;
void main(){ float r = length(vO.xy); float u = (r - uRing.x) / (uRing.y - uRing.x); vec4 t = texture2D(uRingTex, vec2(clamp(u, 0.0, 1.0), 0.5));
  vec3 Lv = normalize(uSun - vP); vec3 V = normalize(-vP); vec3 oc = uC - vP; float tca = dot(oc, Lv); float d = sqrt(max(dot(oc, oc) - tca * tca, 0.0));
  float sh = tca > 0.0 ? smoothstep(uR * 0.985, uR * 1.02, d) : 1.0;
  float same = step(0.0, dot(uRingN, Lv) * dot(uRingN, V)); float tr = t.a;
  float bright = mix(tr * (1.0 - tr) * 2.4 + 0.06, 1.0, same) * (0.4 + 0.6 * pow(abs(dot(uRingN, Lv)), 0.35));
  vec3 col = t.rgb * (uLight * bright * sh + uAmb);
  gl_FragColor = vec4(col, t.a * uOp);${GL_END}}`;
// Одны гадаргуу: грануляц, ирмэгийн харанхуйлал, толбо
const FS_STAR0 = `
uniform vec3 uCol; uniform float uTime; uniform float uGain; uniform float uSpots; uniform float uGran; uniform vec3 uSeed; uniform float uLimb;
varying vec3 vN; varying vec3 vP; varying vec3 vO;
${GL_NOISE}
void main(){ vec3 o = normalize(vO); vec3 V = normalize(-vP); float mu = max(dot(normalize(vN), V), 0.0);
  float g1 = fbm(o * uGran + uSeed + vec3(0.0, uTime * 0.02, 0.0)); float g2 = fbm(o * uGran * 3.3 + uSeed.yzx - vec3(uTime * 0.05));
  float gr = 0.7 + 0.42 * g1 + 0.3 * (g2 - 0.5);
  float lat = abs(o.y); float band = smoothstep(0.04, 0.16, lat) * smoothstep(0.62, 0.42, lat); float sn = fbm(o * 5.0 + uSeed.zxy * 2.0 + vec3(uTime * 0.002));
  float um = smoothstep(0.69, 0.74, sn) * band * uSpots, pen = smoothstep(0.64, 0.69, sn) * band * uSpots;
  float limb = 1.0 - uLimb * (1.0 - sqrt(mu));
  vec3 col = uCol * gr * limb; col = mix(col, col * vec3(1.0, 0.7, 0.45), (1.0 - mu) * 0.55 * uLimb / 0.6);
  col *= (1.0 - 0.45 * pen) * (1.0 - 0.8 * um); col += uCol * 0.35 * smoothstep(0.62, 0.8, g2) * (1.0 - mu) * band;
  gl_FragColor = vec4(col * uGain, 1.0);${GL_END}}`;
// Одны гадаргуу (шинэ): дэлгэцэд тулгуурласан өнгө — тод байдал (хамгийн их суваг) нь хуучны ACES муруйгаар (gain-ийн тохиргоо хэвээр),
// харин өнгө нь ханасан хэвээр үлдэнэ (хүйтэн од улбар улаан, халуун од цэнхэр цагаан), ирмэг рүү харанхуйлж улайна; грануляц нь
// дэлгэц дээрх хэмжээгээр (uPxR, px) нарийн давхарга нэмнэ; толбо — сүүдэр + хагас сүүдэртэй.
const FS_STAR = `
uniform vec3 uCol; uniform float uTime; uniform float uGain; uniform float uSpots; uniform float uGran; uniform vec3 uSeed; uniform float uLimb; uniform float uPxR; uniform vec3 uC0; uniform vec3 uC1;
varying vec3 vN; varying vec3 vP; varying vec3 vO;
${GL_NOISE}${GL_DISP}
void main(){ vec3 o = normalize(vO); vec3 V = normalize(-vP); float mu = max(dot(normalize(vN), V), 0.0), q = 1.0 - mu;
  float kf = smoothstep(70.0, 260.0, uPxR);
#if OCT > 3
  float g1 = fbm(o * uGran + uSeed + vec3(0.0, uTime * 0.02, 0.0));
#else
  float g1 = 0.5; if (kf < 0.999) g1 = fbm(o * uGran + uSeed + vec3(0.0, uTime * 0.02, 0.0));
#endif
#if OCT > 3
  float g2 = 0.5; if (kf < 0.999) g2 = fbm(o * uGran * 3.3 + uSeed.yzx - vec3(uTime * 0.05));
#else
  float g2 = g1;
#endif
#if OCT > 3
  float gv = 0.40 * (g1 - 0.5) * (1.0 - 0.6 * kf) + 0.26 * (g2 - 0.5) * (1.0 - kf);
#else
  float gv = (0.40 * (g1 - 0.5) + 0.26 * (g2 - 0.5)) * (1.0 - kf);
#endif
  if (kf > 0.0) { // ойроос: дэлгэцэд ≈ 7 px хэмжээтэй тод мөхлөг + бараан зааг (шуугианы түвшний шугам), томрох тусам нарийн давхарга тасралтгүй солигдоно
    float l = log2(max(uPxR, 8.0) / 2.6), l0 = floor(l), lf = l - l0, f0 = exp2(l0); vec3 off = uSeed.zxy + vec3(0.0, uTime * 0.03, 0.0);
    float na = vnoise(o * f0 + off), nb = vnoise(o * f0 * 2.0 + off);
    float ca = (na - 0.5) * 0.9 - 0.36 * (1.0 - smoothstep(0.0, 0.16, abs(na - 0.5))), cb = (nb - 0.5) * 0.9 - 0.36 * (1.0 - smoothstep(0.0, 0.16, abs(nb - 0.5)));
    gv += kf * (0.3 * mix(ca, cb, lf) + 0.05); }
  float gr = 0.91 + gv * (0.45 + 0.55 * mu);
  float lat = abs(o.y); float band = smoothstep(0.04, 0.16, lat) * smoothstep(0.62, 0.42, lat);
  float lk = uLimb * smoothstep(3.0, 13.0, uPxR);
  float lq = max(1.0 - lk * q - 0.37 * lk * q * q, 0.0); float I = gr * lq * sqrt(sqrt(lq)), spc = 0.0;
  if (uSpots > 0.0) {
#if OCT > 3
    float fi = vnoise(o * 46.0 + uSeed.yzx);
#else
    float fi = g1;
#endif
    float sn = fbm(o * 7.5 + uSeed.zxy * 2.0 + vec3(uTime * 0.002)) + 0.022 * (fi - 0.5);
    float pen = smoothstep(0.668, 0.694, sn) * band * uSpots, um = smoothstep(0.706, 0.722, sn) * band * uSpots;
    I *= (1.0 - pen * (0.36 + 0.2 * fi)) * (1.0 - 0.86 * um); spc = max(pen * 0.55, um); I += 0.3 * smoothstep(0.62, 0.8, g2) * q * band * uSpots; }
  float M = sgFit(I * uGain / 0.6);
  vec3 c = mix(uC0, uC1, smoothstep(0.35, 1.0, M)); // uC0 — ханасан өнгө, uC1 — тод төвийн цайвар өнгө (CPU дээр uCol, sat-аас тооцно)
  float lr = q * uCol.r * lk; c.g *= (1.0 - 0.38 * lr) * (1.0 - 0.32 * spc); c.b *= (1.0 - 0.62 * lr) * (1.0 - 0.55 * spc);
  c /= max(max(c.r, c.g), max(c.b, 1e-4)); vec3 d = c * M;
#ifdef SG_HDR
  gl_FragColor = vec4(sgOut(d) + mix(c, vec3(1.0), 0.4) * max(I * uGain - 1.0, 0.0) * 0.7, 1.0);
#else
  gl_FragColor = vec4(d, 1.0);
#endif
${GL_END}}`;
// Камер руу харсан хавтгай (billboard): титэм, гэрэлтэлт
const VS_BILL = "uniform float uSize; varying vec2 vQ; void main(){ vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec3 z = normalize(-c.xyz); vec3 x = normalize(cross(vec3(0.0, 1.0, 0.0), z) + vec3(1e-6, 0.0, 0.0)); vec3 y = cross(z, x); c.xyz += (x * position.x + y * position.y) * uSize; vQ = position.xy; gl_Position = projectionMatrix * c; }";
const FS_CORONA = `
uniform vec3 uCol; uniform float uTime; uniform float uK; uniform float uFall; uniform float uRel; uniform vec3 uSeed; uniform float uRays; uniform float uPxF;
varying vec2 vQ;
${GL_NOISE}
void main(){ float r = length(vQ) * uRel; if (r < 0.9) discard; float a = atan(vQ.y, vQ.x);
  float rays = 1.0 - uRays + uRays * (0.5 * fbm(vec3(cos(a) * 2.5, sin(a) * 2.5, uTime * 0.02) + uSeed) + 0.5 * fbm(vec3(cos(a) * 9.0, sin(a) * 9.0, r * 0.4 + uTime * 0.01) + uSeed.yzx)) * 1.6;
  float I = pow(1.0 / max(r, 1.0), uFall) * rays * smoothstep(uRel, uRel * 0.45, r) * smoothstep(0.9, 1.02, r);
  gl_FragColor = vec4(uCol * I * uK * uPxF, 1.0);${GL_END}}`;
const FS_GLOW = `uniform vec3 uCol; uniform float uK; uniform float uFall; varying vec2 vQ;
void main(){ float r = length(vQ); float I = pow(max(1.0 - r, 0.0), uFall); gl_FragColor = vec4(uCol * I * uK, 1.0);${GL_END}}`;
// Тэнгэр: од (цэг), Сүүн зам (экваторын координатын тэгш өнцөгт проекц) — камерын шилжилтийг үл тооно, алсын хавтгайд
const VS_STARS = `attribute float aMag; uniform float uPx; uniform float uGain; uniform float uLimit; uniform float uMin; varying vec3 vCol;
void main(){ vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0); gl_Position = p; gl_Position.z = p.w;
  float s = pow(pow(10.0, -0.4 * aMag), 0.36); gl_PointSize = uPx * clamp(uMin + 4.4 * s, uMin, 14.5);
  float e = (1.25 + 4.4 * s) / (uMin + 4.4 * s); vCol = color * clamp(0.2 + 1.5 * s, 0.0, 3.2) * uGain * step(aMag, uLimit) * e * e; }`;
const FS_STARS = `varying vec3 vCol; void main(){ vec2 d = gl_PointCoord - 0.5; float r2 = dot(d, d) * 4.0; float a = (exp(-r2 * 5.5) + 0.12 * exp(-r2 * 1.4)) * smoothstep(1.0, 0.5, r2); gl_FragColor = vec4(vCol * a, 1.0);${GL_END}}`;
const VS_SKY = "varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0); gl_Position = p; gl_Position.z = p.w * 0.999995; }";
const GL_EQUV = `vec2 equv(vec3 d){ float ce = ${Math.cos(C.OBL).toFixed(8)}, se = ${Math.sin(C.OBL).toFixed(8)}; vec3 e = vec3(d.x, -d.z, d.y);
  vec3 q = vec3(e.x, e.y * ce - e.z * se, e.y * se + e.z * ce); return vec2(0.5 - atan(q.y, q.x) / 6.28318530718, 0.5 + asin(clamp(q.z, -1.0, 1.0)) / 3.14159265359); }`;
const FS_SKY = `uniform sampler2D uMap; uniform float uK; uniform float uMapK; uniform vec3 uTint; varying vec3 vD;
${GL_EQUV}
void main(){ vec3 d = normalize(vD); vec3 c = texture2D(uMap, equv(d)).rgb * uMapK; gl_FragColor = vec4(c * uK * uTint, 1.0);${GL_END}}`;
// Хөвсгөр үүл (инстанслагдсан billboard): мананцар, сүүлт одны сүүл, тоос
const VS_PUFF = `attribute vec3 iPos; attribute vec4 iPar; attribute vec3 iCol; uniform vec2 uFade; uniform float uTime; uniform float uSpin; uniform float uScale;
varying vec2 vUv; varying vec4 vCol;
void main(){ vec4 c = modelViewMatrix * vec4(iPos, 1.0); float sz = iPar.x * uScale; float a = iPar.y + uTime * uSpin * (fract(iPar.w * 7.31) - 0.5); float ca = cos(a), sa = sin(a);
  vec2 q = vec2(position.x * ca - position.y * sa, position.x * sa + position.y * ca); c.xy += q * sz;
  float v = floor(fract(iPar.w) * 4.0); vUv = (uv + vec2(mod(v, 2.0), floor(v / 2.0))) * 0.5;
  float fade = smoothstep(uFade.x, uFade.y, -c.z / sz); vCol = vec4(iCol, iPar.z * fade); gl_Position = projectionMatrix * c; }`;
const FS_PUFF = `uniform sampler2D uTex; uniform float uGain; uniform float uDark; varying vec2 vUv; varying vec4 vCol;
void main(){ float t = texture2D(uTex, vUv).r; float a = t * vCol.a; if (a < 0.002) discard;
  gl_FragColor = uDark > 0.5 ? vec4(vCol.rgb, a) : vec4(vCol.rgb * a * uGain, 1.0);${GL_END}}`;
// Цэгэн үүл (галактикийн од, астероидын бүс): aPol = (радиус, өнцөг, өндөр); эргэлтийн муруй uRot = (v0, rc, кеплер хувь, цаг)
const VS_DISC = `attribute vec3 aPol; attribute float aSize; uniform vec4 uRot; uniform float uPx; uniform float uGain; uniform vec3 uClamp; uniform float uFloor; varying vec3 vCol;
void main(){ float r = aPol.x; float wf = uRot.x / sqrt(r * r + uRot.y * uRot.y); float wk = uRot.x * sqrt(uRot.y) / pow(max(r, uRot.y * 0.25), 1.5);
  float th = aPol.y + mix(wf, wk, uRot.z) * uRot.w; vec4 mv = modelViewMatrix * vec4(r * cos(th), aPol.z, -r * sin(th), 1.0);
  float s = aSize * uPx / max(-mv.z, 1e-9); float s0 = clamp(s, uClamp.x, uClamp.y), s1 = max(s0, uClamp.z); gl_PointSize = s1; float k = max(uFloor, min(1.0, s / uClamp.x)) * (s0 / s1);
  vCol = color * uGain * k * k; gl_Position = projectionMatrix * mv; }`;
const FS_DISC0 = `varying vec3 vCol; void main(){ vec2 d = gl_PointCoord - 0.5; float r2 = dot(d, d) * 4.0; float a = exp(-r2 * 4.0); gl_FragColor = vec4(vCol * a, 1.0);${GL_END}}`;
const FS_DISC = `varying vec3 vCol; void main(){ vec2 d = gl_PointCoord - 0.5; float r2 = dot(d, d) * 4.0; float a = exp(-r2 * 4.0) * smoothstep(1.0, 0.5, r2); gl_FragColor = vec4(vCol * a, 1.0);${GL_END}}`;
// Урсгал (нарны салхи): чиглэл aDir, фаз/хурд aPh; r = rMin + fract(фаз + t·хурд)·(rMax − rMin)
const VS_WIND = `attribute vec3 aDir; attribute vec2 aPh; uniform float uTime; uniform vec2 uRange; uniform float uPx; uniform float uSize; uniform vec3 uCol; uniform float uGain; uniform vec2 uPs; varying vec3 vCol;
void main(){ float f = fract(aPh.x + uTime * aPh.y); float r = mix(uRange.x, uRange.y, f); vec4 mv = modelViewMatrix * vec4(aDir * r, 1.0);
  float s = uSize * uPx / max(-mv.z, 1e-9); float s1 = clamp(s, uPs.x, uPs.y); float e = clamp(s, 1.5, 6.0) / s1; gl_PointSize = s1; vCol = uCol * uGain * smoothstep(0.0, 0.08, f) * smoothstep(1.0, 0.6, f) * min(1.0, s / 1.5) * e * e; gl_Position = projectionMatrix * mv; }`;
// Хар нүх (Шварцшильд, r_s = 1): гэрлийн замыг алхам алхмаар нугалж, нимгэн аккрецийн диск (Доплерийн тодролттой) ба линзлэгдсэн тэнгэр
const FS_BH = `
uniform vec3 uCam; uniform float uRo; uniform float uIn; uniform float uOut; uniform float uTime; uniform float uDisk; uniform float uGain;
uniform sampler2D uSky; uniform float uSkyK; uniform mat3 uToW; uniform vec3 uHot; uniform vec3 uCool; uniform float uSpin;
varying vec3 vO;
${GL_NOISE}${GL_EQUV}
vec3 sky(vec3 d){ vec3 w = normalize(uToW * d); vec3 c = texture2D(uSky, equv(w)).rgb * uSkyK;
  vec3 q = w * 90.0; vec3 i = floor(q); float h = h31(i); vec3 o = vec3(h31(i + 3.1), h31(i + 5.7), h31(i + 9.2)); float dd = length(fract(q) - 0.2 - 0.6 * o);
  c += vec3(0.9, 0.95, 1.0) * step(0.93, h) * smoothstep(0.09, 0.0, dd) * (0.5 + 2.0 * fract(h * 37.0)); return c; }
void main(){ vec3 ro = uCam; vec3 rd = normalize(vO - uCam);
  float bq = dot(ro, rd), cq = dot(ro, ro) - uRo * uRo, hq = bq * bq - cq; if (hq < 0.0) discard;
  vec3 p = ro + rd * max(-bq - sqrt(hq), 0.0); vec3 v = rd; float imp = length(cross(ro, rd)); float edge = smoothstep(uRo, uRo * 0.62, imp);
  vec3 hv = cross(p, v); float h2 = dot(hv, hv); vec3 col = vec3(0.0); float tr = 1.0; bool hit = false;
  for (int i = 0; i < STEPS; i++) { float r2 = dot(p, p); float r = sqrt(r2); if (r < 1.0) { hit = true; break; } if (r > uRo * 1.02 && dot(p, v) > 0.0) break;
    float dt = clamp(STEPK * (r - 0.6), 0.02, 3.0); v += -1.5 * h2 * p / (r2 * r2 * r) * dt; vec3 pn = p + v * dt;
    if (uDisk > 0.5 && p.y * pn.y < 0.0) { vec3 q = mix(p, pn, p.y / (p.y - pn.y)); float rr = length(q.xz);
      if (rr > uIn && rr < uOut) { float x = rr / uIn; float Tn = pow(x, -0.75) * pow(max(1.0 - sqrt(1.0 / x), 0.0), 0.25) / 0.488;
        float ang = atan(q.z, q.x) + uTime * uSpin * 2.2 / pow(rr, 1.5); float n = fbm(vec3(cos(ang) * rr * 0.9, sin(ang) * rr * 0.9, rr * 0.35)) * 0.6 + 0.4 * fbm(vec3(cos(ang) * rr * 3.0, sin(ang) * rr * 3.0, 1.7));
        float beta = sqrt(0.5 / rr); vec3 vd = normalize(vec3(-q.z, 0.0, q.x)) * beta * uSpin; float dop = sqrt(1.0 - beta * beta) / (1.0 - dot(vd, -normalize(v))); float gz = sqrt(max(1.0 - 1.0 / rr, 0.0));
        float I = pow(Tn, 3.0) * pow(dop * gz, 3.0) * (0.35 + 1.3 * n);
        vec3 dc = mix(uCool, uHot, clamp(Tn * dop * gz * 0.9, 0.0, 1.0)) * I * uGain;
        float da = smoothstep(uIn, uIn * 1.12, rr) * smoothstep(uOut, uOut * 0.65, rr) * clamp(0.45 + 0.9 * n, 0.0, 1.0);
        col += tr * dc * da; tr *= 1.0 - da * 0.92; } }
    p = pn; }
  if (!hit) col += tr * sky(normalize(v));
  gl_FragColor = vec4(col, edge);${GL_END}}`;
// Аккрецийн/эх гаригийн диск (линзгүй, хямд): хавтгай цагираг
const FS_DISK = `
uniform float uIn; uniform float uOut; uniform float uTime; uniform float uGain; uniform vec3 uHot; uniform vec3 uCool; uniform float uSpin; uniform float uOp;
varying vec3 vO; varying vec3 vP;
${GL_NOISE}
void main(){ float rr = length(vO.xy); float x = rr / uIn; float Tn = pow(x, -0.75) * pow(max(1.0 - sqrt(1.0 / x), 0.0), 0.25) / 0.488;
  float ang = atan(vO.y, vO.x) + uTime * uSpin * 2.2 / pow(x, 1.5); float n = fbm(vec3(cos(ang) * x * 0.9, sin(ang) * x * 0.9, x * 0.35)) * 0.6 + 0.4 * fbm(vec3(cos(ang) * x * 3.0, sin(ang) * x * 3.0, 1.7));
  float I = pow(Tn, 2.2) * (0.35 + 1.3 * n); vec3 dc = mix(uCool, uHot, clamp(Tn, 0.0, 1.0)) * I * uGain;
  float da = smoothstep(uIn, uIn * 1.12, rr) * smoothstep(uOut, uOut * 0.65, rr) * clamp(0.45 + 0.9 * n, 0.0, 1.0) * uOp;
  gl_FragColor = vec4(dc * da, da);${GL_END}}`;
// Тойрог замын шугам: камертай харьцангуй нарийвчлал (RTE — байрлалыг high + low хоёр float-д хуваана), сүүл бүдгэрэлт
const VS_ORBIT = `attribute vec3 pHi; attribute vec3 pLo; attribute float aT; uniform vec3 uEyeHi; uniform vec3 uEyeLo; varying float vT;
void main(){ vec3 rel = (pHi - uEyeHi) + (pLo - uEyeLo); vT = aT; gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * rel, 1.0); }`;
const FS_ORBIT = `uniform vec3 uCol; uniform float uOp; uniform float uTrail; varying float vT;
void main(){ float a = uOp * mix(1.0, 0.18 + 0.82 * pow(1.0 - vT, 1.6), uTrail); gl_FragColor = vec4(uCol * a, a);${GL_END}}`;
// Пуужингийн дөл (конус, нэмэгдэх өнгө): Махын алмаз, чичиргээ
const FS_FLAME = `uniform vec3 uCol; uniform vec3 uCore; uniform float uTime; uniform float uK; varying vec2 vUv; varying vec3 vP; varying vec3 vO;
${GL_NOISE}
void main(){ float y = 1.0 - vUv.y; float n = fbm(vec3(vO.x * 6.0, vO.y * 3.0 - uTime * 9.0, vO.z * 6.0));
  float dia = 0.6 + 0.4 * pow(abs(sin(y * 22.0 - uTime * 3.0)), 6.0) * smoothstep(0.5, 0.0, y);
  float I = pow(1.0 - y, 1.6) * (0.55 + 0.75 * n) * dia; vec3 c = mix(uCol, uCore, smoothstep(0.35, 0.0, y));
  gl_FragColor = vec4(c * I * uK, 1.0);${GL_END}}`;

/* ======================= зураг, одны каталог (хуваалцсан кэш) ======================= */
const IMG = new Map(), HI4K = { earth_day: 1, milkyway: 1 };
function loadImg(name) {
  if (!IMG.has(name)) IMG.set(name, new Promise((res, rej) => {
    const im = new Image(); im.decoding = "async";
    im.onload = () => res(im); im.onerror = () => { IMG.delete(name); rej(new Error("space/" + name)); };
    im.src = P.asset("space/" + name + ".webp");
  }));
  return IMG.get(name);
}
let STARP = null;
// starData() → Promise<{n, ra[] (рад), dec[] (рад), mag[], bv[], names: {"Alp UMa": индекс, …}, find(нэр) → индекс | -1}> — V-ээр эрэмбэлсэн
function starData() {
  if (!STARP) STARP = Promise.all([fetch(P.asset("space/stars.bin")).then((r) => { if (!r.ok) throw new Error("stars.bin"); return r.arrayBuffer(); }),
    fetch(P.asset("space/stars.json")).then((r) => (r.ok ? r.json() : { names: {} })).catch(() => ({ names: {} }))]).then(([buf, meta]) => {
    const dv = new DataView(buf), n = Math.floor(buf.byteLength / 6), ra = new Float32Array(n), dec = new Float32Array(n), mag = new Float32Array(n), bv = new Float32Array(n);
    for (let i = 0; i < n; i++) { ra[i] = dv.getUint16(i * 6, true) / 65536 * TAU; dec[i] = dv.getInt16(i * 6 + 2, true) / 32767 * Math.PI / 2; mag[i] = dv.getUint8(i * 6 + 4) / 25 - 1.5; bv[i] = dv.getUint8(i * 6 + 5) / 100 - 0.5; }
    const names = meta.names || {};
    const find = (s) => { if (s in names) return names[s]; const m = /^(\S+) (\S+)$/.exec(s); if (m) for (const d of ["1", "2"]) if (m[1] + d + " " + m[2] in names) return names[m[1] + d + " " + m[2]]; return -1; };
    return { n, ra, dec, mag, bv, names, find };
  }).catch((err) => { STARP = null; throw err; });
  return STARP;
}

/* ======================= CSS (HUD, шошго, жойстик) ======================= */
const CSS = `
.sgs-lbs{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:2}
.sgs-lb{position:absolute;left:0;top:0;display:flex;flex-direction:column;align-items:center;gap:2px;margin:0;padding:0;border:0;background:none;color:#dbe7f5;font:600 11.5px/1.2 Manrope,system-ui,sans-serif;white-space:nowrap;pointer-events:auto;cursor:pointer;text-shadow:0 0 3px #000,0 0 6px #000;will-change:transform;transition:opacity .2s}
.sgs-lb i{display:block;width:9px;height:9px;border:1.5px solid currentColor;border-radius:50%;opacity:.75}
.sgs-lb.big i{display:none}
.sgs-lb:hover,.sgs-lb.on{color:#ffd166}
.sgs-lb[hidden]{display:none}
.sgs-nav{position:absolute;left:8px;bottom:8px;z-index:5;display:flex;align-items:center;gap:6px;max-width:calc(100% - 16px);font:600 12px/1.3 Manrope,system-ui,sans-serif;color:#e8f0f8;pointer-events:none}
.sgs-nav button{pointer-events:auto;display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 11px;border:1px solid rgba(255,255,255,.16);border-radius:10px;background:rgba(10,18,32,.72);color:#e8f0f8;font:inherit;font-weight:700;cursor:pointer;backdrop-filter:blur(6px);touch-action:manipulation}
.sgs-nav button:hover{background:rgba(30,48,78,.85)}
.sgs-nav button[aria-pressed="true"]{background:#ffd166;border-color:#ffd166;color:#1b2533}
.sgs-nav button svg{width:16px;height:16px;flex:none}
.sgs-info{padding:6px 10px;border-radius:10px;background:rgba(10,18,32,.6);min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.sgs-info b{color:#ffd166;font-weight:800}
.sgs-list{position:absolute;left:8px;bottom:52px;z-index:6;display:flex;flex-direction:column;gap:1px;min-width:170px;max-height:min(62%,420px);overflow:auto;padding:5px;border-radius:12px;background:rgba(10,18,32,.93);box-shadow:0 14px 34px -10px rgba(0,0,0,.8);font:600 13px/1.2 Manrope,system-ui,sans-serif}
.sgs-list[hidden]{display:none}
.sgs-list button{display:flex;align-items:center;gap:8px;min-height:34px;padding:0 10px;border:0;border-radius:8px;background:none;color:#e8f0f8;font:inherit;text-align:left;cursor:pointer}
.sgs-list button:hover,.sgs-list button.on{background:rgba(255,209,102,.16);color:#ffd166}
.sgs-list button i{width:9px;height:9px;border-radius:50%;flex:none}
.sgs-list button.sub{padding-left:26px;font-weight:500;min-height:30px}
.sgs-clock{position:absolute;left:50%;top:8px;transform:translateX(-50%);z-index:4;padding:5px 12px;border-radius:999px;background:rgba(10,18,32,.6);color:#e8f0f8;font:700 12px/1.3 Manrope,system-ui,sans-serif;white-space:nowrap;pointer-events:none;font-variant-numeric:tabular-nums}
.sgs-clock[hidden]{display:none}
.sgs-clock small{font-weight:600;opacity:.7;margin-left:8px}
.sgs-joy{position:absolute;z-index:5;width:112px;height:112px;margin:-56px 0 0 -56px;border:2px solid rgba(255,255,255,.28);border-radius:50%;background:rgba(255,255,255,.06);pointer-events:none}
.sgs-joy i{position:absolute;left:50%;top:50%;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:rgba(255,209,102,.75)}
.sgs-joy[hidden],.sgs-ud[hidden]{display:none}
.sgs-ud{position:absolute;right:8px;bottom:8px;z-index:5;display:flex;flex-direction:column;gap:6px}
.sgs-ud button{width:46px;height:46px;border:1px solid rgba(255,255,255,.2);border-radius:12px;background:rgba(10,18,32,.6);color:#fff;font:700 18px/1 system-ui;touch-action:none;-webkit-user-select:none;user-select:none}
.sgs-load{position:absolute;right:10px;bottom:10px;z-index:4;padding:4px 10px;border-radius:999px;background:rgba(10,18,32,.6);color:#aab8c8;font:600 11px/1.3 Manrope,system-ui,sans-serif;pointer-events:none;transition:opacity .4s}
.sgs-card{position:absolute;right:10px;top:10px;z-index:4;width:min(250px,46%);padding:10px 12px;border-radius:12px;background:rgba(10,18,32,.78);color:#e8f0f8;font:500 12px/1.45 Manrope,system-ui,sans-serif;pointer-events:none;backdrop-filter:blur(6px)}
.sgs-card[hidden]{display:none}
.sgs-card h5{margin:0 0 4px;font:800 14px/1.2 Manrope,system-ui,sans-serif;color:#ffd166}
.sgs-card table{width:100%;border-collapse:collapse}
.sgs-card td{padding:1px 0;vertical-align:top}
.sgs-card td:last-child{text-align:right;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.sgs-card small{display:block;margin-top:4px;opacity:.7}
.sgs-card.sm{width:min(205px,45%);padding:6px 8px;font-size:10.5px;line-height:1.35;overflow:hidden;backdrop-filter:none}
.sgs-card.sm h5{margin-bottom:2px;font-size:12px;pointer-events:auto;cursor:pointer}
.sgs-card.sm h5::after{content:" ▾";opacity:.65;font-weight:600}
.sgs-card.sm.min h5::after{content:" ▸"}
.sgs-card.sm.min h5{margin:0}
.sgs-card.sm.min>:not(h5){display:none}
.sgs-card.sm canvas{max-height:92px;object-fit:contain}
.sgs-card.sm small{margin-top:2px}
@media (max-width:640px){.sgs-info{font-size:11px;padding:5px 8px}.sgs-nav button span{display:none}.sgs-card{font-size:11px;padding:8px 10px}.sgs-lb{font-size:10.5px}}
`;
let cssDone = false;
function addCSS() { if (cssDone) return; cssDone = true; const s = document.createElement("style"); s.id = "sgs-css"; s.textContent = CSS; document.head.append(s); }
const ICON = {
  fly: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>',
  orbit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M20.34 17.52a10 10 0 1 0-2.82 2.82"/><circle cx="19" cy="19" r="2"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>',
};
const HELP = () => (coarse()
  ? "<p><b>Очих</b> — биет эсвэл нэр дээр нь товшино; доод «Очих газар» товчоор жагсаалтаас сонгоно.</p><p><b>Чөлөөт нислэг</b> — доод пуужин товчийг дарна: дэлгэцийн зүүн талд хуруугаа чирж урагш/хойш/хажуу тийш ниснэ, баруун талд чирж эргэн тойрноо харна, ▲▼ — дээш/доош. Хурд нь хамгийн ойрын биет хүртэлх зайд тохирно.</p>"
  : "<p><b>Очих</b> — биет эсвэл нэр дээр нь дарна; «Очих газар» товчоор жагсаалтаас сонгоно. Тойрох горимд чирж эргүүлж, дугуйгаар ойртоно.</p><p><b>Чөлөөт нислэг</b> — <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> ниснэ, <kbd>E</kbd>/<kbd>Q</kbd> дээш/доош, хулганаар чирж (эсвэл сумаар) харна, дугуй — хурд, <kbd>Shift</kbd> — 5× хурдан. <kbd>N</kbd> — нисэх/тойрох горим солих. Хурд нь хамгийн ойрын биет хүртэлх зайд тохирно.</p>");

/* ======================= үзэгдэл ======================= */
/* const S = SGSpace.scene(X, opts)
   opts: title, help (HTML — тусламжийн цонхны эхэнд), unit (1 нэгж = хэдэн метр; 0 бол HUD зай/хурдыг нэгжгүй харуулна),
         sky: false | {stars: true, mw: 0.6, limit: 6.5 (харагдах хэмжээний хязгаар), gain: 1} ,
         sun: false | {pos: [x,y,z], r: радиус (хагас сүүдэрт), color, intensity: 2.2}  (гэрлийн эх үүсвэр; биет биш — S.star тусдаа),
         hardware: true — пуужин/станц г.м. техникийн үзэгдэл (V.root-д барина): SGPro-гийн сүүдэртэй нар, орчны тусгал хэвээр,
         ambient (0…1, шөнийн талын бүдэг гэрэл; анхдагч 0.012), bloom (анхдагч 1.0), fov (45), fly: {k: 0.7 — хурдны коэфф},
         extent — үзэгдлийн хамгийн алсын зай (far хавтгай; анхдагч автоматаар), near — хамгийн бага near, nearMax — near-ийн дээд хязгаар (ойрын жижиг объекттой үзэгдэлд; hardware-д 0.05), far,
         fly: {k: 0.7, max: хурдыг тооцох зайн дээд хязгаар (hardware-д 25), base: биетгүй үеийн хурд}, clock: {jd, rate (хоног/с), show}
   S.V (SGPro view) · S.T (THREE) · S.root (биетүүдийн бүлэг; хөвөгч эхээр шилжинэ) · S.q "hi"|"lo" · S.rnd() (seed-тэй)
   Биет: S.body, S.planet, S.star, S.ringOf · Навигаци: S.nav, S.goto, S.targets · Цаг: S.clock, S.tick(dt) · доорх хэсгүүдийг үз. */
function scene(X, o = {}) {
  if (!P) throw new Error("SGPro ачаалагдаагүй");
  addCSS();
  const V = P.view(X, { title: o.title || "", bg: ["#000000", "#000000"], help: (o.help || "") + HELP() });
  const T = V.THREE, ren = V.renderer, cam = V.camera, cc = V.cc;
  const lo = V.quality !== "hi", hw = !!o.hardware;
  const S = { V, T, X, unit: +o.unit || 0, q: lo ? "lo" : "hi", lo, bodies: [], targets: [], t: 0, dead: false, rnd: rng(o.seed || 20260501) };
  const root = new T.Group(); root.name = "space"; V.scene.add(root); S.root = root;
  const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), m4 = new T.Matrix4(), q1 = new T.Quaternion();
  const col = (c) => (c?.isColor ? c.clone() : new T.Color(c ?? "#ffffff"));
  S.col = col;
  // Нэмэгдэх гэрэлтэлт: hi-д шугаман HDR буферт нийлж, эцэст нь нэг удаа tone map хийгдэнэ. lo-д фрагмент бүр тусдаа tone map хийгдээд
  // 8 битийн дэлгэцэнд нэмэгддэг тул давхцсан хэсэг хурдан цав цагаан болдог → lo-д «screen» нийлүүлэлт (dst + src·(1 − dst)): ганц давхаргад
  // яг хуучин шигээ, давхцахад зөөлөн ханана (цагаан дөрвөлжин болохгүй). Олноороо давхцдаг sprite-д (хөвсгөр үүл, цэгэн үүл, салхи, гялбаа)
  // хэрэглэнэ; ганц давхар том хавтгай (glow, титэм, агаар мандал) ба тэнгэрийн одод энгийн нэмэгдэх хэвээр.
  // S.ADD — өөрийн олон давхцах нэмэгдэх материалд: new ShaderMaterial({...S.ADD, …}).
  // S.perf — lo чанарт «ойрын нэмэлт» (ширхэг, налуугийн зураг)-ийг зөвхөн төхөөрөмж чөлөөтэй (кадр < ~21 мс) зурж байхад асаана, удаашрахад
  // (> ~31 мс) унтраана: сул төхөөрөмж, программ GPU хэзээ ч нэмэлт зардал төлөхгүй. hi-д үргэлж асаалттай. S.perf.force = true/false — албадах.
  const fxU = { value: lo ? 0 : 1 }, perf = S.perf = { ok: !lo, k: lo ? 0 : 1, avg: 0.05, n: 0, force: null }, fxBodies = [];
  // нэмэлтийг шейдерт хөрвүүлэх эсэх (SG_FX — ширхэг, SG_NRM — налуугийн зураг ачаалагдсан үед): hi-д үргэлж, lo-д S.perf зөвшөөрсөн (эсвэл унтарч дуусаагүй) үед
  function fxDefs(b) { const d = b.mat.defines, on = !lo || perf.ok || perf.k > 0, wf = on && !!b._fx, wn = on && !!b._nrmOK; let ch = false;
    if (!!d.SG_FX !== wf) { if (wf) d.SG_FX = 1; else delete d.SG_FX; ch = true; } if (!!d.SG_NRM !== wn) { if (wn) d.SG_NRM = 1; else delete d.SG_NRM; ch = true; }
    if (ch) b.mat.needsUpdate = true; }
  function fxAll() { for (let i = fxBodies.length - 1; i >= 0; i--) { const fb = fxBodies[i]; if (!fb.g.parent) fxBodies.splice(i, 1); else fxDefs(fb); } }
  const ADD = lo ? { blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcColorFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor } : { blending: T.AdditiveBlending };
  S.ADD = ADD;
  const offs = [], anims = [];
  S.onDispose = (fn) => { offs.push(fn); };
  // S.anim(fn(dt, t)) — симуляцийн цагаар (S.tick) дуудагдана → off()
  S.anim = (fn) => { anims.push(fn); return () => { const i = anims.indexOf(fn); if (i >= 0) anims.splice(i, 1); }; };

  /* ---- дүрслэл: фон, гэрэл, дамжуулах шугам ---- */
  V.ground(false);
  V.fx({ ao: { intensity: hw ? 1.2 : 0 }, bloom: { intensity: o.bloom ?? 1.0 } });
  // SGPro нь хэмжээ өөрчлөгдөх бүрд fov-ийг 35° болгодог тул кадр бүр өөрийн утгыг тавина (босоо дэлгэцэд хэвтээ өнцгийг хадгална)
  const FOV0 = o.fov || 45;
  const fovNow = () => { const a = V.dom.clientWidth > 40 && V.dom.clientHeight > 40 ? V.dom.clientWidth / V.dom.clientHeight : cam.aspect || 1.5; return a >= 1 ? FOV0 : Math.min(80, 2 * Math.atan(Math.tan((FOV0 * D2R) / 2) / a) * R2D); };
  cam.fov = fovNow(); cam.updateProjectionMatrix();
  const hemi = V.scene.children.find((c) => c.isHemisphereLight), psun = V.scene.children.find((c) => c.isDirectionalLight);
  const amb = o.ambient ?? 0.012;
  // hardware: сүүдрийн талыг уншигдахуйц болгох бүдэг дүүргэгч гэрэл (тэнгэр/Дэлхийн гэрэл) — o.fill (анхдагч 0.2); сансрын үзэгдэлд стандарт материалд бага зэргийн орчны тусгал (металл хар болохгүй)
  if (hemi) { hemi.intensity = hw ? (o.fill ?? 0.2) : amb * 2; hemi.color.set(0xbfd0ff); hemi.groundColor.set(hw ? 0x2a3448 : 0x202838); }
  V.scene.environmentIntensity = hw ? (o.env ?? 0.62) : (o.env ?? 0.1);
  // Гэрлийн эх үүсвэр (нар): pos — орчлонгийн координат; fixed — hardware горимд тогтмол чиглэл (SGPro-гийн сүүдэртэй нар)
  const sun = S.sun = { pos: new T.Vector3(), r: 0, color: col("#fff6ea"), intensity: 2.2, on: true, fixed: null };
  let key = null;
  if (hw) { sun.fixed = new T.Vector3(0.42, 0.82, 0.38).normalize(); if (psun) psun.intensity = 3.0; }
  else { if (psun) psun.intensity = 0; key = new T.DirectionalLight(0xffffff, 3.0); key.castShadow = false; V.scene.add(key, key.target); }
  // S.setSun({pos, r, color, intensity, on}) — гэрлийн эх үүсвэрийг солино (on:false — гэрэлгүй: биетүүд зөвхөн ambient/flat)
  S.setSun = (s = {}) => {
    if (s.pos) sun.pos.set(+s.pos[0] || 0, +s.pos[1] || 0, +s.pos[2] || 0);
    if (s.r != null) sun.r = +s.r || 0; if (s.color) sun.color = col(s.color); if (s.intensity != null) sun.intensity = +s.intensity; if (s.on != null) sun.on = !!s.on;
    V.wake();
  };
  if (o.sun) S.setSun(o.sun); else if (o.sun === false) sun.on = false;
  S.ambient = amb;

  /* ---- зураг (залхуу ачаалалт; ачаалагдах хүртэл 1×1 орлуулагч; алдаа гарвал процедур хэвээр) ---- */
  const texs = new Set(); let loading = 0; let loadEl = null;
  const showLoad = () => {
    if (!loadEl) { loadEl = document.createElement("div"); loadEl.className = "sgs-load"; V.dom.append(loadEl); }
    loadEl.textContent = "Зураг ачаалж байна…"; loadEl.style.opacity = loading > 0 ? "1" : "0";
  };
  // S.tex(нэр, {srgb = true, onLoad(tex), onFail(), repeat}) → THREE.Texture (static/space/<нэр>.webp)
  S.tex = (name, to = {}) => {
    const cv = document.createElement("canvas"); cv.width = cv.height = 1; const cx = cv.getContext("2d"); cx.fillStyle = to.fill || "#000"; cx.fillRect(0, 0, 1, 1);
    const tx = new T.Texture(cv); tx.colorSpace = to.srgb === false ? T.NoColorSpace : T.SRGBColorSpace; tx.needsUpdate = true; tx.wrapS = T.RepeatWrapping;
    texs.add(tx); tx.userData.ready = false;
    const file = !lo && HI4K[name] ? name + "_4k" : name;
    loading++; showLoad();
    loadImg(file).then((im) => {
      if (S.dead) return; tx.image = im; tx.generateMipmaps = true; tx.minFilter = T.LinearMipmapLinearFilter; tx.magFilter = T.LinearFilter;
      try { tx.anisotropy = Math.min(to.aniso ?? (lo ? 2 : 8), ren?.capabilities.getMaxAnisotropy() || 1); } catch {}
      tx.needsUpdate = true; tx.userData.ready = true; to.onLoad?.(tx); V.wake();
    }).catch(() => { if (!S.dead) to.onFail?.(); }).finally(() => { loading--; if (!S.dead) showLoad(); });
    return tx;
  };
  const blank = (() => { const d = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); d.needsUpdate = true; return d; })();
  S.blank = blank;

  /* ---- тэнгэр ---- */
  const sky = S.sky = { group: new T.Group(), stars: null, mw: null, lines: null, data: null };
  sky.group.name = "sky"; V.scene.add(sky.group);
  const skyO = o.sky === false ? null : { stars: true, mw: 0.6, limit: 6.6, gain: 1, ...(o.sky || {}) };
  if (skyO) {
    if (skyO.mw) {
      const mt = new T.ShaderMaterial({ vertexShader: VS_SKY, fragmentShader: FS_SKY, side: T.BackSide, depthTest: false, depthWrite: false,
        uniforms: { uMap: { value: blank }, uK: { value: +skyO.mw }, uMapK: { value: 0 }, uTint: { value: col(skyO.tint || "#ffffff") } } });
      mt.uniforms.uMap.value = S.tex("milkyway", { onLoad: (tx) => { tx.wrapS = T.RepeatWrapping; tx.generateMipmaps = false; tx.minFilter = T.LinearFilter; tx.needsUpdate = true; mt.uniforms.uMapK.value = 1; } });
      sky.mw = new T.Mesh(new T.IcosahedronGeometry(1, 3), mt); sky.mw.frustumCulled = false; sky.mw.renderOrder = -1000; sky.group.add(sky.mw);
    }
    if (skyO.stars) starData().then((d) => {
      if (S.dead) return; sky.data = d;
      const n = Math.min(d.n, lo ? 4200 : d.n), pos = new Float32Array(n * 3), cl = new Float32Array(n * 3), mg = new Float32Array(n);
      for (let i = 0; i < n; i++) { const p = eq2three(d.ra[i], d.dec[i]); pos.set(p, i * 3); cl.set(tempRGB(bv2T(d.bv[i])), i * 3); mg[i] = d.mag[i]; }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("color", new T.BufferAttribute(cl, 3)); g.setAttribute("aMag", new T.BufferAttribute(mg, 1));
      const mt = new T.ShaderMaterial({ vertexShader: VS_STARS, fragmentShader: FS_STARS, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthTest: true, depthWrite: false,
        uniforms: { uPx: { value: 1 }, uGain: { value: +skyO.gain || 1 }, uLimit: { value: +skyO.limit || 6.6 }, uMin: { value: lo ? 1.25 : 1.7 } } });
      sky.stars = new T.Points(g, mt); sky.stars.frustumCulled = false; sky.stars.renderOrder = -999; sky.group.add(sky.stars);
      if (sky._wantLines) sky.constellations(true);
      V.wake();
    }).catch(() => {});
  }
  // S.sky.set({mw, gain, limit}) · S.sky.dir(Байерын нэр | индекс) → Vector3 | null · S.sky.constellations(b, {color, keys})
  sky.set = (s = {}) => {
    if (s.mw != null && sky.mw) sky.mw.material.uniforms.uK.value = +s.mw;
    if (sky.stars) { if (s.gain != null) sky.stars.material.uniforms.uGain.value = +s.gain; if (s.limit != null) sky.stars.material.uniforms.uLimit.value = +s.limit; }
    else { if (s.gain != null && skyO) skyO.gain = s.gain; if (s.limit != null && skyO) skyO.limit = s.limit; }
    V.wake();
  };
  sky.dir = (nm) => { const d = sky.data; if (!d) return null; const i = typeof nm === "number" ? nm : d.find(nm); return i >= 0 && i < d.n ? new T.Vector3(...eq2three(d.ra[i], d.dec[i])) : null; };
  sky.constellations = (b, co = {}) => {
    sky._wantLines = !!b; if (sky.lines) sky.lines.visible = !!b; if (!b || sky.lines || !sky.data) { V.wake(); return; }
    const pts = [];
    for (const c of CONST) { if (co.keys && !co.keys.includes(c.k)) continue; for (const seg of c.l.split("|")) { const ks = seg.split(",").map((s) => sky.dir(s.trim())); for (let i = 0; i + 1 < ks.length; i++) if (ks[i] && ks[i + 1]) pts.push(ks[i].x, ks[i].y, ks[i].z, ks[i + 1].x, ks[i + 1].y, ks[i + 1].z); } }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(pts), 3));
    const mt = new T.ShaderMaterial({ transparent: true, depthTest: true, depthWrite: false, uniforms: { uCol: { value: col(co.color || "#5f86c8") }, uOp: { value: co.opacity ?? 0.55 } },
      vertexShader: "void main(){ vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0); gl_Position = p; gl_Position.z = p.w; }",
      fragmentShader: "uniform vec3 uCol; uniform float uOp; void main(){ gl_FragColor = vec4(uCol * uOp, uOp);" + GL_END + "}" });
    sky.lines = new T.LineSegments(g, mt); sky.lines.frustumCulled = false; sky.lines.renderOrder = -998; sky.group.add(sky.lines); V.wake();
  };

  /* ---- кадрын өмнөх тооцоо (render үед, эцсийн камераар) ---- */
  const F = { sunV: new T.Vector3(), sunW: new T.Vector3(), px: 1, W: 1, H: 1, n: 0 };
  S.F = F;
  const hooks = [];
  S.onRender = (fn) => { hooks.push(fn); return () => { const i = hooks.indexOf(fn); if (i >= 0) hooks.splice(i, 1); }; };
  const hook = new T.Mesh(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array(9), 3)), new T.MeshBasicMaterial({ colorWrite: false, depthTest: false, depthWrite: false }));
  hook.frustumCulled = false; hook.renderOrder = -2000; hook.userData.noPick = true; V.scene.add(hook);
  hook.onBeforeRender = (r, sc, c) => {
    if (S.dead) return; F.n++;
    const sz = r.getSize(v1); F.W = sz.x || 1; F.H = sz.y || 1; F.px = F.H / (2 * Math.tan((c.fov * D2R) / 2));
    if (sun.fixed) F.sunW.copy(sun.fixed).multiplyScalar(1e9); else F.sunW.copy(sun.pos).add(root.position);
    F.sunV.copy(F.sunW).applyMatrix4(c.matrixWorldInverse);
    if (sky.stars) sky.stars.material.uniforms.uPx.value = r.getPixelRatio() * (lo ? 1.15 : 1);
    for (const h of hooks.slice()) { try { h(c, r); } catch (err) { console.error(err); } }
  };
  // Аливаа ShaderMaterial-ийн uSun/uLight/uAmb-ийг кадр бүр шинэчилнэ (биет биш объектод: S.lit(mesh))
  const lightOf = (u, k = 1) => { if (sun.on) u.uLight.value.copy(sun.color).multiplyScalar(sun.intensity * k); else u.uLight.value.setScalar(0); };
  S.lit = (mesh) => { const u = mesh.material.uniforms; const prev = mesh.onBeforeRender; mesh.onBeforeRender = function (r, sc, c) { if (u.uSun) u.uSun.value.copy(F.sunV); if (u.uLight) lightOf(u); prev?.apply(this, arguments); }; return mesh; };

  /* ---- биет: гариг, дагуул, од ----
     S.body({k, n, r, pos: [x,y,z], color, tex, proc: "rocky"|"gas"|"ice"|"lava"|"terra"|"haze"|"flat", colors: [c1..c4], pp: [4 тоо], seed,
             tilt (°) | pole: [x,y,z], fl (хавтгайрал), atm: [өнгө, хүч, өндөр (радиусын хувь)], clouds, night, topo (зургийн нэр), bump, spec, lunar,
             rings: "saturn"|"uranus"|{inner, outer (радиусаар), color, opacity, seed}, amb, flat, gain, emis, label, nav, prio, parent, data,
             detail: 0…1 | [өнгө, рельеф] (зурагтай биеийн ойрын ширхэг), hiTex/hiPx (hi-д ойртоход ачаалах нарийн зураг), nrm/nrmK/nrmPx (налуугийн зураг)})
       → b: {k, n, r, pos (Vector3 — орчлонгийн координат; шууд өөрчилж болно), g, tiltG, mesh, u (uniform-ууд), ring, shell, occ: [халхлагч биетүүд],
             spin(рад), setR(r), show(bool), remove(), dist (камер хүртэл), px (дэлгэц дээрх радиус px), data}
     proc-ийн pp: rocky [давтамж, –, тогооны нягт, тогооны гүн] · gas [сунгалт, долгион, зурвасын тоо, шуурга] · ice [давтамж, ан цав]
                  lava [давтамж, гэрэлтэлт] · terra [давтамж, далайн түвшин 0…1, мөсөн малгайн өргөрөг 0…1, үүл] · haze [давтамж, –, зурвас] */
  const sphere = new T.SphereGeometry(1, lo ? 48 : 96, lo ? 24 : 48), quad = new T.PlaneGeometry(2, 2);
  const PROCN = { flat: 0, rocky: 1, gas: 2, ice: 3, lava: 4, terra: 5, haze: 6 };
  const hashStr = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
  function procDefaults(type, c) {
    const k = (f) => c.clone().multiplyScalar(f);
    switch (type) {
      case "gas": return { colors: [k(1.1), k(0.72), k(0.5), k(1.3)], pp: [1, 0.06, 16, 0.3] };
      case "ice": return { colors: [k(1.08), k(0.78), k(0.4)], pp: [2.6, 0.8, 0, 0] };
      case "lava": return { colors: [col("#1c1612"), col("#4a3a2c"), col("#ff5a12")], pp: [3, 2.4, 0, 0] };
      case "terra": return { colors: [col("#0e2f66"), col("#3d6a2c"), col("#8f7b50")], pp: [2.2, 0.5, 0.8, 0.9] };
      case "haze": return { colors: [k(1.1), k(0.72)], pp: [1.2, 0, 7, 0] };
      default: return { colors: [k(0.62), k(1.15), k(0.4)], pp: [3, 0, 5, 1] };
    }
  }
  // Ойрын ширхгийн шуугиан: 128² (R8), mip түвшин бүрийг тусад нь санамсаргүйгээр дүүргэж бага зэрэг зөөлрүүлнэ (ижил тодролтой) — үзэгдэлд нэг удаа
  let grainTx = null;
  function grainTex() {
    if (grainTx) return grainTx; const rnd = rng(60613), mk = (N) => { const a = new Float32Array(N * N), d = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) a[i] = rnd();
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let t = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) t += a[((y + j + N) % N) * N + ((x + i + N) % N)] * (i ? 1 : 2) * (j ? 1 : 2);
        d[y * N + x] = clamp(Math.round((0.5 + (t / 16 - 0.5) * 2.3) * 255), 0, 255); } return { data: d, width: N, height: N }; };
    const lv = []; for (let N = 128; N >= 1; N >>= 1) lv.push(mk(N));
    const tx = new T.DataTexture(lv[0].data, 128, 128, T.RedFormat, T.UnsignedByteType); tx.mipmaps = lv; tx.generateMipmaps = false; tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.minFilter = T.LinearMipmapLinearFilter; tx.magFilter = T.LinearFilter; tx.colorSpace = T.NoColorSpace; tx.unpackAlignment = 1; tx.needsUpdate = true;
    texs.add(tx); grainTx = tx; return tx; }
  const glintGeo = new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array(3), 3));
  const glintMat = (c, size, gain) => new T.ShaderMaterial({ transparent: true, ...ADD, depthWrite: false,
    uniforms: { uCol: { value: col(c) }, uS: { value: size }, uK: { value: gain }, uF: { value: 1 } },
    vertexShader: "uniform float uS; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = uS; }",
    fragmentShader: "uniform vec3 uCol; uniform float uK; uniform float uF; void main(){ vec2 d = gl_PointCoord - 0.5; float r2 = dot(d, d) * 4.0; float a = (exp(-r2 * 6.0) + 0.1 * exp(-r2 * 1.5)) * smoothstep(1.0, 0.45, r2); gl_FragColor = vec4(uCol * uK * uF * a, 1.0);" + GL_END + "}" });
  function ringTex(kind, ro = {}) {
    const W = 1024, cv = document.createElement("canvas"); cv.width = W; cv.height = 1; const cx = cv.getContext("2d"), im = cx.createImageData(W, 1), rnd = rng(ro.seed || 77);
    const nz = new Float32Array(W + 1); for (let i = 0; i <= W; i++) nz[i] = rnd();
    const sm = (x, f) => { const p = x * f, i = Math.floor(p) % W, t = p - Math.floor(p); return lerp(nz[i], nz[(i + 1) % W], t * t * (3 - 2 * t)); };
    let inner, outer, fn;
    if (kind === "saturn") {
      inner = 1.11; outer = 2.34;
      fn = (r, x) => {
        const fine = 0.55 + 0.45 * sm(x, 180) * (0.6 + 0.8 * sm(x, 37)); let tau = 0, c = [0.86, 0.8, 0.68];
        if (r < 1.236) { tau = 0.015; c = [0.5, 0.46, 0.4]; }
        else if (r < 1.527) { tau = 0.07 + 0.12 * sm(x, 60) * sm(x, 11); c = [0.56, 0.5, 0.43]; }
        else if (r < 1.951) { tau = (1.0 + 1.6 * sstep(1.527, 1.75, r)) * fine; c = [0.93, 0.86, 0.72]; }
        else if (r < 2.027) { tau = 0.05 + 0.06 * sm(x, 50); c = [0.5, 0.46, 0.4]; }
        else if (r < 2.269) { tau = 0.55 * (0.75 + 0.25 * fine); c = [0.85, 0.8, 0.7]; if (Math.abs(r - 2.214) < 0.003) tau = 0; if (Math.abs(r - 2.2645) < 0.0008) tau = 0; }
        else if (Math.abs(r - 2.326) < 0.0035) { tau = 0.35; c = [0.9, 0.88, 0.82]; }
        return [c, 1 - Math.exp(-tau)];
      };
    } else if (kind === "uranus") {
      inner = 1.6; outer = 2.05; const rs = [[1.637, 0.25], [1.652, 0.25], [1.666, 0.25], [1.75, 0.4], [1.786, 0.4], [1.846, 0.3], [1.863, 0.4], [1.89, 0.4], [2.006, 0.85]];
      fn = (r) => { let a = 0; for (const [rr, aa] of rs) a = Math.max(a, aa * Math.exp(-Math.pow((r - rr) / (rr > 2 ? 0.0035 : 0.0018), 2))); return [[0.45, 0.47, 0.5], a]; };
    } else {
      inner = ro.inner || 1.4; outer = ro.outer || 2.3; const bc = col(ro.color || "#cdbfa5"), op = ro.opacity ?? 0.8;
      fn = (r, x) => { const a = op * sstep(0, 0.04, x) * sstep(1, 0.93, x) * (0.35 + 0.65 * sm(x, 70) * (0.5 + sm(x, 13))) * (sm(x, 9) > 0.22 ? 1 : 0.08); const s = 0.75 + 0.35 * sm(x, 23); return [[bc.r * s, bc.g * s, bc.b * s], clamp(a, 0, 1)]; };
    }
    for (let i = 0; i < W; i++) { const x = (i + 0.5) / W, [c, a] = fn(inner + (outer - inner) * x, x); im.data[i * 4] = c[0] * 255; im.data[i * 4 + 1] = c[1] * 255; im.data[i * 4 + 2] = c[2] * 255; im.data[i * 4 + 3] = a * 255; }
    cx.putImageData(im, 0, 0);
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.premultiplyAlpha = false; tx.wrapS = T.ClampToEdgeWrapping; tx.minFilter = T.LinearMipmapLinearFilter; tx.needsUpdate = true;
    return { tx, inner, outer };
  }
  const Y = new T.Vector3(0, 1, 0);
  function baseBody(o) {
    const b = { k: o.k || "b" + S.bodies.length, n: o.n || "", r: +o.r || 1, data: o.data || null, kind: o.kind || "body", occ: [], prio: +o.prio || 0, nav: o.nav !== false, parent: o.parent || null,
      color: col(o.color || "#8a8580"), dist: 1, px: 0, sx: 0, sy: 0, front: false, visible: true, pick: o.pick !== false };
    const g = b.g = new T.Group(); g.position.set(...(o.pos || [0, 0, 0])); b.pos = g.position; root.add(g);
    const tg = b.tiltG = new T.Group(); g.add(tg);
    if (o.pole) tg.quaternion.setFromUnitVectors(Y, v1.set(o.pole[0], o.pole[1], o.pole[2]).normalize()); else if (o.tilt) tg.rotation.z = -o.tilt * D2R;
    b.show = (v) => { b.visible = !!v; g.visible = !!v; V.wake(); };
    b.remove = () => { root.remove(g); let i = S.bodies.indexOf(b); if (i >= 0) S.bodies.splice(i, 1); i = S.targets.indexOf(b); if (i >= 0) S.targets.splice(i, 1); b.lb?.remove(); b.lb = null; if (nav.focus === b) setFocus(null); V.wake(); };
    b.spin = (a) => { if (b.mesh) b.mesh.rotation.y = a; };
    return b;
  }
  function finishBody(b, o, glintSize, glintGain) {
    b.glint = new T.Points(glintGeo, b._gm = glintMat(o.glintColor || b.color, glintSize * (ren?.getPixelRatio?.() || 1), glintGain)); b.glint.frustumCulled = false; b.glint.visible = false; b.glint.renderOrder = 5; b.g.add(b.glint);
    S.bodies.push(b); if (b.nav && b.n) S.targets.push(b);
    if (o.label !== false && b.n) addLabel(b);
    syncHud(); V.wake(); return b;
  }
  S.body = (o = {}) => {
    const b = baseBody(o), base = b.color, pd = procDefaults(o.proc, base), cs = (o.colors || pd.colors).map(col), pp = o.pp || pd.pp;
    while (cs.length < 4) cs.push(cs[cs.length - 1].clone());
    const type = PROCN[o.proc] ?? 1, sd = o.seed ?? hashStr(b.k) * 100, atm = o.atm || null, fl = +o.fl || 0;
    const u = b.u = {
      uSun: { value: new T.Vector3() }, uC: { value: new T.Vector3() }, uR: { value: b.r }, uLight: { value: new T.Color(1, 1, 1) }, uAmb: { value: o.amb ?? S.ambient }, uFlat: { value: o.flat ? 1 : 0 },
      uAtm: { value: col(atm ? atm[0] : "#000") }, uAtmK: { value: atm ? atm[1] : 0 }, uTime: { value: 0 }, uSeed: { value: new T.Vector3(sd * 1.7 + 3.1, sd * 0.9 + 11.3, sd * 2.3 + 5.7) },
      uMap: { value: blank }, uNight: { value: blank }, uCloud: { value: blank }, uTopo: { value: blank }, uMapK: { value: 0 }, uNightK: { value: 0 }, uCloudK: { value: 0 }, uTopoK: { value: 0 },
      uCloudU: { value: 0 }, uSpec: { value: o.spec ?? (o.proc === "terra" ? 1 : 0) }, uLunar: { value: +o.lunar || 0 }, uBump: { value: o.bump ?? (type === 1 ? 0.03 : type === 3 || type === 4 || type === 5 ? 0.015 : 0) },
      uC1: { value: cs[0] }, uC2: { value: cs[1] }, uC3: { value: cs[2] }, uC4: { value: cs[3] }, uPp: { value: new T.Vector4(pp[0] || 0, pp[1] || 0, pp[2] || 0, pp[3] || 0) }, uEmis: { value: o.emis ?? 1 }, uGain: { value: o.gain ?? 1 },
      uOcc: { value: [new T.Vector4(), new T.Vector4(), new T.Vector4(), new T.Vector4()] }, uOccN: { value: 0 }, uSunR: { value: 0 },
      uRingN: { value: new T.Vector3(0, 1, 0) }, uRing: { value: new T.Vector2(1, 2) }, uRingTex: { value: blank }, uRingK: { value: 0 },
      // uTexSz/uTopoSz — зургийн хэмжээ (px); uDet = (ойрын процедур ширхгийн хүч, түүний рельефийн хувь) — detail: 0 бол унтарна; uNrm — налуугийн зураг
      uTexSz: { value: new T.Vector2(1, 1) }, uTopoSz: { value: new T.Vector2(1024, 512) }, uNrm: { value: blank }, uNrmK: { value: 0 }, uGrain: { value: o.tex ? grainTex() : blank }, uFx: fxU,
      uDet: { value: new T.Vector2(...(Array.isArray(o.detail) ? o.detail : [o.detail ?? (atm && !o.topo ? 0.45 : 1), atm && !o.topo ? 0 : 1])) },
    };
    const mat = b.mat = new T.ShaderMaterial({ vertexShader: VS_BODY, fragmentShader: FS_BODY, uniforms: u, defines: { PROC: type, OCT: lo ? 3 : 5, ...(o.tex ? { SG_TEX: 1 } : {}), ...(o.tex && !lo ? { SG_FX: 1 } : {}) } }); if (o.tex) { b._fx = true; if (fxBodies.length > 48) fxAll(); fxBodies.push(b); if (lo) fxDefs(b); }
    const mesh = b.mesh = new T.Mesh(sphere, mat); mesh.scale.set(b.r, b.r * (1 - fl), b.r); b.tiltG.add(mesh); mesh.userData.body = b;
    const szOf = (v, tx) => { const im = tx.image; if (im && im.width > 1) v.value.set(im.width, im.height); };
    if (o.tex) u.uMap.value = S.tex(o.tex, { onLoad: (tx) => { u.uMapK.value = 1; szOf(u.uTexSz, tx); if (o.bump == null && !o.topo) u.uBump.value = o.texBump ?? 0.006; } });
    // Залхуу ачаалал (камер ойртоход): hiTex — hi чанарт илүү нарийн өнгөний зураг; nrm — DEM-ээс тооцсон налуугийн зураг (lo, hi хоёуланд)
    //   (S.planet-ийн Сар, Ангараг, Буд-д бэлэн; биеийн дэлгэц дээрх радиус босгыг давахад нэг удаа ачаална — алсын цэг болсон гаригт татахгүй)
    if (o.tex && (o.hiTex || o.nrm)) { b.lazy = [];
      if (o.nrm) b.lazy.push({ px: o.nrmPx ?? (lo ? 80 : 34), fx: lo, load: () => { const tn = S.tex(lo && o.nrmLo ? o.nrmLo : o.nrm, { srgb: false, aniso: lo ? 1 : 4, onLoad: () => { u.uNrm.value = tn; u.uNrmK.value = o.nrmK ?? 1; b._nrmOK = true; fxDefs(b); V.wake(); } }); } });
      if (o.hiTex && !lo) b.lazy.push({ px: o.hiPx ?? 230, load: () => { const tx = S.tex(o.hiTex, { onLoad: () => { const old = u.uMap.value; u.uMap.value = tx; szOf(u.uTexSz, tx); if (old !== tx && old !== blank) { texs.delete(old); try { old.dispose(); } catch {} } V.wake(); } }); } });
      if (!b.lazy.length) b.lazy = null; }
    if (o.night) u.uNight.value = S.tex(o.night, { onLoad: () => { u.uNightK.value = o.nightK ?? 1.5; } });
    if (o.clouds) u.uCloud.value = S.tex(o.clouds, { srgb: false, onLoad: () => { u.uCloudK.value = 1; } });
    if (o.topo && !lo) u.uTopo.value = S.tex(o.topo, { srgb: false, onLoad: (tx) => { u.uTopoK.value = 1; szOf(u.uTopoSz, tx); if (o.bump == null) u.uBump.value = o.topoBump ?? 0.02; } });
    b.cloudRate = o.cloudRate ?? 0.0012;
    // агаар мандлын бүрхүүл
    if (atm) {
      const H = atm[2] || 0.02, rs = 1 + H * 7;
      const su = b.su = { uC: u.uC, uSun: u.uSun, uAtm: u.uAtm, uR: u.uR, uH: { value: H * b.r }, uRs: { value: rs * b.r }, uK: { value: atm[1] }, uLight: u.uLight, uOcc: u.uOcc, uOccN: u.uOccN, uSunR: u.uSunR };
      const sm = new T.ShaderMaterial({ vertexShader: VS_VIEW, fragmentShader: FS_ATMO, uniforms: su, side: T.BackSide, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
      b.shell = new T.Mesh(sphere, sm); b.shell.scale.setScalar(b.r * rs); b.shell.renderOrder = 2; b.g.add(b.shell); b.atmH = H; b.atmRs = rs;
    }
    // цагираг
    if (o.rings) {
      const rt = ringTex(typeof o.rings === "string" ? o.rings : "custom", typeof o.rings === "object" ? o.rings : {}); texs.add(rt.tx);
      u.uRingTex.value = rt.tx; u.uRingK.value = 0.9; b.ringIn = rt.inner; b.ringOut = rt.outer; u.uRing.value.set(rt.inner * b.r, rt.outer * b.r);
      const ru = { uC: u.uC, uSun: u.uSun, uR: u.uR, uLight: u.uLight, uAmb: { value: (o.amb ?? S.ambient) * 2 }, uRingN: u.uRingN, uRing: { value: new T.Vector2(rt.inner, rt.outer) }, uRingTex: { value: rt.tx }, uOp: { value: 1 } };
      const rm = new T.ShaderMaterial({ vertexShader: VS_VIEW, fragmentShader: FS_RING, uniforms: ru, side: T.DoubleSide, transparent: true, depthWrite: false });
      b.ring = new T.Mesh(new T.RingGeometry(rt.inner, rt.outer, lo ? 96 : 192, 1), rm); b.ring.rotation.x = -Math.PI / 2; b.ring.scale.setScalar(b.r); b.ring.renderOrder = 3; b.tiltG.add(b.ring);
      b.rExt = rt.outer * b.r;
    }
    let fn = -1;
    const upd = (r, sc, c) => {
      if (fn === F.n) return; fn = F.n;
      u.uC.value.copy(b.pos).add(root.position).applyMatrix4(c.matrixWorldInverse); u.uSun.value.copy(F.sunV); lightOf(u); u.uSunR.value = sun.r;
      let n = 0; for (const oc of b.occ) { if (n >= 4 || !oc || oc.visible === false) continue; v1.copy(oc.pos).add(root.position).applyMatrix4(c.matrixWorldInverse); u.uOcc.value[n++].set(v1.x, v1.y, v1.z, oc.r); }
      u.uOccN.value = n;
      if (b.ring) { m4.multiplyMatrices(c.matrixWorldInverse, b.tiltG.matrixWorld); u.uRingN.value.set(0, 1, 0).transformDirection(m4); }
    };
    mesh.onBeforeRender = upd; if (b.shell) b.shell.onBeforeRender = upd; if (b.ring) b.ring.onBeforeRender = upd;
    b.setR = (r) => { b.r = r; u.uR.value = r; mesh.scale.set(r, r * (1 - fl), r); if (b.shell) { b.shell.scale.setScalar(r * b.atmRs); b.su.uH.value = b.atmH * r; b.su.uRs.value = b.atmRs * r; }
      if (b.ring) { b.ring.scale.setScalar(r); u.uRing.value.set(b.ringIn * r, b.ringOut * r); b.rExt = b.ringOut * r; } V.wake(); };
    return finishBody(b, o, 4.5, 0.9);
  };
  // S.planet(түлхүүр, {r, pos, …}) — SGSpace.B-ийн бодит биет: зураг, агаар мандал, цагираг, хазайлт бэлэн (o — S.body-гийн талбаруудыг дарна)
  const POLE = { sun: [286.13, 63.87], mercury: [281.01, 61.41], venus: [272.76, 67.16], earth: [0, 90], mars: [317.68, 52.89], jupiter: [268.06, 64.5], saturn: [40.59, 83.54], uranus: [257.31, -15.18], neptune: [299.36, 43.46], pluto: [132.99, -6.16], moon: [270, 66.54] };
  const PRE = {
    earth: { night: "earth_night", clouds: "earth_clouds", topo: "earth_topo", spec: 1, topoBump: 0.012 },
    moon: { topo: "moon_topo", lunar: 0.55, topoBump: 0.012, hiTex: "moon_4k", nrm: "moon_nrm", nrmK: 0.96 }, mars: { topo: "mars_topo", topoBump: 0.02, hiTex: "mars_4k", nrm: "mars_nrm", nrmK: 1.8 }, mercury: { lunar: 0.4, gain: 1.5, hiTex: "mercury_4k" }, callisto: { lunar: 0.3 }, ganymede: { lunar: 0.3 },
    jupiter: { colors: ["#dccbae", "#a8794f", "#8a5a3c", "#c0502c"], pp: [1, 0.07, 22, 0.6] }, saturn: { colors: ["#e6d3a3", "#cbb07a", "#b89b68", "#f0e2bc"], pp: [1, 0.035, 15, 0] },
    uranus: { colors: ["#a9dfe2", "#9cd6da", "#b9e8ea", "#c5eef0"], pp: [1, 0.02, 5, 0] }, neptune: { colors: ["#3a5fd0", "#4f77e6", "#2c49ad", "#e6eeff"], pp: [1, 0.05, 9, 0.35] },
    venus: { colors: ["#ead7a6", "#c9a86a"], pp: [1.2, 0, 7, 0] }, titan: { colors: ["#dd9e3e", "#b87422"], pp: [1.2, 0, 5, 0] },
    io: { colors: ["#6b5a1e", "#d8c64e", "#ff6a1a"], pp: [3, 1.4, 0, 0] }, pluto: { colors: ["#d9c8ae", "#8f6f52", "#5a4636"], pp: [2.2, 0.5, 0, 0] },
  };
  S.planet = (key, o = {}) => {
    const d = B[key]; if (!d) throw new Error("SGSpace.B: " + key);
    const pl = POLE[key], pre = { k: key, n: d.n, r: d.r, color: d.col, tex: d.tex, proc: d.proc, atm: d.atm, rings: d.rings, fl: d.fl, tilt: pl ? 0 : d.tilt, pole: pl ? eq2three(pl[0] * D2R, pl[1] * D2R) : null,
      kind: d.kind, data: d, prio: d.kind === "planet" ? 5 : d.kind === "dwarf" ? 3 : 1, ...(PRE[key] || {}) };
    if (o.surface === "radar" && key === "venus") { pre.atm = null; } else if (key === "venus" && o.surface !== "radar") { pre.tex = null; } // Сугар: харагдах гэрэлд үүлэн бүрхүүл; surface:"radar" — Магелланы радарын газрын зураг
    if (o.noTex) pre.tex = pre.night = pre.clouds = pre.topo = pre.hiTex = pre.nrm = null;
    if (o.tex && o.tex !== pre.tex) pre.hiTex = pre.nrm = null; // өөр зураг өгсөн бол нарийн/налуугийн зургийг хэрэглэхгүй
    if (key === "jupiter" || key === "titan") pre.detail = [0.35, 0];
    return S.body({ ...pre, ...o });
  };
  /* S.star({k, n, r, pos, temp (K) | color, gain (1.2), spots (0…1), gran (грануляцийн давтамж 9), limb (0.6), corona: false | {size: 7 (радиусаар), k: 0.5, fall: 2.6, rays: 0.8},
             light: true (үзэгдлийн гэрлийн эх үүсвэр болгоно), seed, sat (өнгөний ханалт: 1; color өгсөн бол 0.45), look: "classic" (хуучин цайвар гадаргуу)})
       → b (S.body-тэй ижил үндсэн талбарууд + b.u, b.corona). gain — дискийн төвийн тод байдал (lo, hi-д ижил харагдана). */
  // Одны өнгийг (uCol — хөдөлгүүр шууд өөрчилж болно) ханасан/цайвар хоёр өнгө болгож uniform-д бэлдэнэ: өөрчлөгдсөн үед л дахин тооцно
  function starCol(b) {
    const u = b.u, c = u.uCol.value, sat = u.uSat.value, key = c.r * 3.1 + c.g * 7.3 + c.b * 13.7 + sat * 29.1; if (b._sc === key) return; b._sc = key;
    const e0 = sat * lerp(1.1, 2.6, sstep(0.55, 1, c.r)), cool = sstep(0, 0.25, c.r - c.b), r = Math.max(c.r, 1e-4), g = Math.max(c.g, 1e-4), bl = Math.max(c.b, 1e-4);
    u.uC0.value.setRGB(Math.pow(r, e0), Math.pow(g, e0) * (1 - 0.03 * cool), Math.pow(bl, e0) * (1 - 0.3 * cool));
    u.uC1.value.setRGB(Math.pow(r, e0 * 0.4), Math.pow(g, e0 * 0.4) * (1 - 0.03 * cool), Math.pow(bl, e0 * 0.4) * (1 - 0.3 * cool));
  }
  S.star = (o = {}) => {
    const b = baseBody({ kind: "star", prio: 9, ...o }); const tc = o.color ? col(o.color) : new T.Color(...tempRGB(o.temp || 5772)); b.color = tc; b.temp = o.temp || 5772;
    const sd = o.seed ?? hashStr(b.k) * 100;
    const u = b.u = { uCol: { value: tc }, uTime: { value: 0 }, uGain: { value: o.gain ?? 1.2 }, uSpots: { value: o.spots ?? 0.5 }, uGran: { value: o.gran ?? 9 }, uSeed: { value: new T.Vector3(sd * 1.7 + 3.1, sd * 0.9 + 11.3, sd * 2.3 + 5.7) }, uLimb: { value: o.limb ?? 0.6 }, uPxR: { value: 60 }, uSat: { value: o.sat ?? (o.color ? 0.45 : 1) }, uC0: { value: new T.Color(1, 1, 1) }, uC1: { value: new T.Color(1, 1, 1) } };
    // look: "classic" — хуучин (цайвар) гадаргуу; анхдагч нь шинэ ханасан өнгө + ирмэгийн харанхуйлал (lo-д өөрөө tone map хийнэ: toneMapped false)
    const classic = o.look === "classic";
    b.mat = new T.ShaderMaterial({ vertexShader: VS_BODY, fragmentShader: classic ? FS_STAR0 : FS_STAR, uniforms: u, defines: lo || classic ? { OCT: lo ? 3 : 5 } : { OCT: 5, SG_HDR: 1 }, toneMapped: classic || !lo });
    b.mesh = new T.Mesh(sphere, b.mat); b.mesh.scale.setScalar(b.r); b.tiltG.add(b.mesh); b.mesh.userData.body = b; starCol(b);
    if (o.corona !== false) {
      const co = { size: 7, k: 0.5, fall: 2.6, rays: 0.8, ...(o.corona || {}) };
      const cu = b.cu = { uCol: { value: tc.clone().lerp(new T.Color(1, 1, 1), 0.35) }, uTime: u.uTime, uK: { value: co.k }, uFall: { value: co.fall }, uRel: { value: co.size }, uSize: { value: co.size * b.r }, uSeed: u.uSeed, uRays: { value: co.rays }, uPxF: { value: 1 } };
      b.corona = new T.Mesh(quad, new T.ShaderMaterial({ vertexShader: VS_BILL, fragmentShader: FS_CORONA, uniforms: cu, defines: { OCT: 3 }, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
      b.corona.frustumCulled = false; b.corona.renderOrder = 4; b.g.add(b.corona);
    }
    b.setR = (r) => { b.r = r; b.mesh.scale.setScalar(r); if (b.cu) b.cu.uSize.value = b.cu.uRel.value * r; if (sun.pos === b.pos) sun.r = r; V.wake(); };
    b.setTemp = (Tk) => { b.temp = Tk; const c = tempRGB(Tk); tc.setRGB(c[0], c[1], c[2]); if (b.cu) b.cu.uCol.value.copy(tc).lerp(new T.Color(1, 1, 1), 0.35); b.glint.material.uniforms.uCol.value.copy(tc); if (sun.pos === b.pos) sun.color.copy(tc).lerp(new T.Color(1, 1, 1), 0.6); V.wake(); };
    if (o.light !== false) { sun.pos = b.pos; sun.r = b.r; sun.color = tc.clone().lerp(new T.Color(1, 1, 1), 0.6); sun.on = true; b.isSun = true; }
    return finishBody(b, { ...o, glintColor: tc }, 26, 2.2);
  };
  // S.glow(pos | b, {size, color, k, fall}) — нэмэгдэх гэрэлтсэн толбо (billboard)
  S.glow = (at, go = {}) => {
    const m = new T.Mesh(quad, new T.ShaderMaterial({ vertexShader: VS_BILL, fragmentShader: FS_GLOW, transparent: true, blending: T.AdditiveBlending, depthWrite: false,
      uniforms: { uCol: { value: col(go.color || "#ffffff") }, uK: { value: go.k ?? 1 }, uFall: { value: go.fall ?? 2.5 }, uSize: { value: go.size || 1 } } }));
    m.frustumCulled = false; m.renderOrder = go.order ?? 4; if (at?.g) at.g.add(m); else { if (Array.isArray(at)) m.position.set(at[0], at[1], at[2]); (go.parent || root).add(m); }
    return m;
  };

  // S.picture(зургийн нэр, {size, pos: [x,y,z], additive: true, opacity, face: true (камер руу харна), parent}) — static/space/<нэр>.webp зургийг хавтгайд (Хаббл/Уэббийн зураг г.м.) → Mesh
  S.picture = (name, po = {}) => {
    const sz = po.size || 1, mt = new T.MeshBasicMaterial({ transparent: true, opacity: po.opacity ?? 1, blending: po.additive === false ? T.NormalBlending : T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
    const m = new T.Mesh(quad, mt); m.scale.set(sz / 2, sz / 2, 1); if (po.pos) m.position.set(po.pos[0], po.pos[1], po.pos[2]); m.renderOrder = po.order ?? 6; m.visible = false;
    mt.map = S.tex(name, { onLoad: (tx) => { const im = tx.image, a = im.width / im.height; m.scale.set((a >= 1 ? sz : sz * a) / 2, (a >= 1 ? sz / a : sz) / 2, 1); m.visible = true; mt.needsUpdate = true; } });
    if (po.face !== false) m.onBeforeRender = (r, sc, c) => { m.quaternion.copy(c.quaternion); if (m.parent) { m.parent.getWorldQuaternion(q1).invert(); m.quaternion.premultiply(q1); } };
    (po.parent || root).add(m); return m;
  };

  /* ---- шошго (DOM): биетийн нэр, дарахад очно ---- */
  const lbBox = document.createElement("div"); lbBox.className = "sgs-lbs"; V.dom.append(lbBox);
  let labelsOn = o.labels !== false;
  function addLabel(b) {
    const el = document.createElement("button"); el.type = "button"; el.className = "sgs-lb"; el.hidden = true; el.tabIndex = -1;
    const dot = document.createElement("i"), sp = document.createElement("span"); sp.textContent = b.n; el.append(dot, sp); el.style.color = "";
    el.addEventListener("click", (e) => { e.stopPropagation(); pickBody(b, e); });
    lbBox.append(el); b.lb = el; b.lbT = "";
  }
  // S.labels(bool) — нэрсийг харуулах/нуух;  b.rename(нэр)
  S.labels = (v) => { labelsOn = !!v; lbBox.hidden = !labelsOn; V.wake(); };
  S.rename = (b, n) => { b.n = n; if (b.lb) b.lb.lastChild.textContent = n; };
  // S.mark(pos: Vector3 | () => Vector3, текст, {color}) — дурын цэгийн DOM шошго → {set(текст), remove(), el}
  const marks = [];
  S.mark = (pos, text, mo = {}) => {
    const el = document.createElement("div"); el.className = "sgs-lb big"; el.style.pointerEvents = "none"; if (mo.color) el.style.color = mo.color; const sp = document.createElement("span"); sp.textContent = text; el.append(sp); lbBox.append(el);
    // {occlude: false} — биетийн ард орсон ч харуулна (анхдагч: биетийн ард нуугдана; биетийн ДОТОР байгаа цэг үргэлж харагдана) · {avoid: false} — давхцсан шошгоос зайлахгүй · {dy: px}
    const m = { pos, el, occ: mo.occlude !== false, avoid: mo.avoid !== false, dy: +mo.dy || 0, w: String(text ?? "").length * 6.6 + 10, tf: "", set: (t) => { if (m.txt !== t) { m.txt = t; sp.textContent = t; m.w = String(t ?? "").length * 6.6 + 10; } }, show: (v) => { m.off = !v; }, remove: () => { el.remove(); const i = marks.indexOf(m); if (i >= 0) marks.splice(i, 1); } }; marks.push(m); return m;
  };
  S.onRender((c) => {
    // биет бүрийн камер хүртэлх зай, дэлгэцийн байрлал; жижиг бол гялбаа цэг; шошго
    const W = V.dom.clientWidth || 1, H = V.dom.clientHeight || 1, kpx = H / (2 * Math.tan((c.fov * D2R) / 2));
    if (W !== cardW || H !== cardH) cardFit(W, H);
    const vis = [];
    for (const b of S.bodies) {
      v1.copy(b.pos).add(root.position); const dW = v1.distanceTo(c.position); b.dist = dW; b.px = (b.r / Math.max(dW, 1e-12)) * kpx;
      v2.copy(v1).applyMatrix4(c.matrixWorldInverse); b.front = v2.z < 0; v2.applyMatrix4(c.projectionMatrix); b.sx = (v2.x * 0.5 + 0.5) * W; b.sy = (-v2.y * 0.5 + 0.5) * H; (b._w || (b._w = new T.Vector3())).copy(v1);
      if (b.glint) { // жижиг/алсын биет → зөөлөн дугуй гялбаа; kit-ийн өөрийн материалтай бол диск рүү аажим шилжинэ (хөдөлгүүр материалыг сольсон бол хуучин босго)
        const star = b.kind === "star", own = b.glint.material === b._gm, p0 = star ? 5 : 1.4, p1 = own ? (star ? 9 : 2.4) : p0;
        b.glint.visible = b.px < p1 && b.visible; if (own) b._gm.uniforms.uF.value = b.px <= p0 * 0.7 ? 1 : clamp((p1 - b.px) / (p1 - p0 * 0.7), 0, 1); }
      if (b.cu) b.cu.uPxF.value = sstep(2.5, 7, b.px);
      if (b.u?.uPxR) { b.u.uPxR.value = b.px; starCol(b); }
      if (b.lazy && b.visible) { for (let i = b.lazy.length - 1; i >= 0; i--) if (b.px > b.lazy[i].px && (!b.lazy[i].fx || perf.ok)) { const f = b.lazy.splice(i, 1)[0]; try { f.load(); } catch (err) { console.error(err); } } if (!b.lazy.length) b.lazy = null; }
      if (b.visible && b.front) vis.push(b);
    }
    if (!labelsOn) return;
    const rects = [];
    const ordered = S.bodies.slice().sort((a, b2) => (b2 === nav.focus) - (a === nav.focus) || b2.prio - a.prio || a.dist - b2.dist);
    for (const b of ordered) {
      const el = b.lb; if (!el) continue;
      let show = b.visible && b.front && b.sx > -40 && b.sx < W + 40 && b.sy > -20 && b.sy < H + 20 && b.px < Math.min(W, H) * 0.3 && b.labelOff !== true;
      if (show && b.parent && b.px < 0.4 && b.parent.px < 1.2 && b !== nav.focus) show = false; // дагуул нь гаригтайгаа нэг цэгт нийлсэн
      if (show) for (const oc of vis) { // өөр биетийн ард орсон уу
        if (oc === b || oc.px < 3 || oc.dist >= b.dist) continue;
        v1.copy(b._w).sub(c.position); const len = v1.length(); v1.divideScalar(len); v2.copy(oc._w).sub(c.position); const tca = v2.dot(v1); if (tca <= 0 || tca >= len) continue;
        if (v2.lengthSq() - tca * tca < oc.r * oc.r) { show = false; break; }
      }
      const big = b.px > 7, y = b.sy - (big ? b.px + 16 : 7), w = b.n.length * 6.6 + 8, rc = [b.sx - w / 2, y - 4, b.sx + w / 2, y + 22];
      if (show) for (const q of rects) if (rc[0] < q[2] && rc[2] > q[0] && rc[1] < q[3] && rc[3] > q[1]) { show = false; break; }
      if (show) rects.push(rc);
      if (el.hidden === show) el.hidden = !show;
      if (show) { const tf = "translate(" + Math.round(b.sx) + "px," + Math.round(y) + "px) translate(-50%,0)"; if (tf !== b.lbT) { el.style.transform = tf; b.lbT = tf; } el.classList.toggle("big", big); el.classList.toggle("on", b === nav.focus); }
    }
    for (const m of marks) {
      const p = typeof m.pos === "function" ? m.pos() : m.pos; if (!p || m.off) { if (!m.el.hidden) m.el.hidden = true; continue; }
      v1.copy(p).add(root.position); let hid = false;
      if (m.occ) for (const oc of vis) { // биетийн ард орсон уу: харааны шугам бөмбөрцгийг огтолж, цэг нь бөмбөрцгийн гадна (эсвэл алсын гадаргуу дээр) байвал нуух
        if (oc.px < 3 || !oc._w || oc.g?.visible === false || oc.mesh?.visible === false) continue;
        v2.copy(oc._w).sub(c.position); v3.copy(v1).sub(c.position); const len = v3.length(); if (!(len > 0)) continue; const tca = v2.dot(v3) / len; if (tca <= 0) continue;
        const rr = oc.r * oc.r, d2 = v2.lengthSq() - tca * tca; if (d2 >= rr * 0.97) continue;
        if (len <= tca - Math.sqrt(rr - d2) + oc.r * 0.03) continue; // бөмбөрцгийн урд (эсвэл наад гадаргуу дээр)
        if (v1.distanceToSquared(oc._w) < rr * 0.97) continue;      // биетийн дотор (цөм, зүсэлтийн шошго) — харуулна
        hid = true; break; }
      v1.applyMatrix4(c.matrixWorldInverse); const fr = v1.z < 0; v1.applyMatrix4(c.projectionMatrix);
      hid = hid || !fr || Math.abs(v1.x) > 1.1 || Math.abs(v1.y) > 1.1; if (m.el.hidden !== hid) m.el.hidden = hid; if (hid) continue;
      const x = Math.round((v1.x * 0.5 + 0.5) * W), w2 = m.w / 2 + 2; let y = Math.round((-v1.y * 0.5 + 0.5) * H - 8 + m.dy);
      if (m.avoid) { let ok = false; for (let t = 0; t < 4 && !ok; t++) { const yy = t === 0 ? y : t === 1 ? y - 15 : t === 2 ? y + 26 : y - 30; ok = true;
          for (const q of rects) if (x - w2 < q[2] && x + w2 > q[0] && yy - 15 < q[3] && yy > q[1]) { ok = false; break; }
          if (ok) y = yy; } }
      rects.push([x - w2, y - 15, x + w2, y]);
      const tf = "translate(" + x + "px," + y + "px) translate(-50%,-100%)"; if (tf !== m.tf) { m.tf = tf; m.el.style.transform = tf; }
    }
  });
  // S.card(html | null) — баруун дээд буланд мэдээллийн карт (хүснэгт, тайлбар); S.cardFor(b | түлхүүр) — SGSpace.B-ийн өгөгдлөөр
  let cardEl = null;
  S.card = (html) => {
    if (!cardEl) { cardEl = document.createElement("div"); cardEl.className = "sgs-card"; cardEl.hidden = true; V.dom.append(cardEl);
      // жижиг дэлгэцэд (sm) гарчиг дээр товшиж хураана/дэлгэнэ (3D талбайг чөлөөлнө)
      cardEl.addEventListener("click", (e) => { if (cardEl.classList.contains("sm") && e.target.closest?.("h5")) { cardEl.classList.toggle("min"); V.wake(); } }); cardFit(); }
    if (!html) { cardEl.hidden = true; return cardEl; }
    cardEl.innerHTML = String(html); cardEl.hidden = false; return cardEl;
  };
  // Жижиг/намхан 3D талбайд (утас) карт авсаархан болж, өндөр нь талбайн 44%-иас хэтрэхгүй
  let cardW = 0, cardH = 0;
  function cardFit(W = V.dom.clientWidth || 0, H = V.dom.clientHeight || 0) { if (!cardEl) return; cardW = W; cardH = H;
    const sm = W > 0 && (W < 560 || H < 430); cardEl.classList.toggle("sm", sm); if (!sm) cardEl.classList.remove("min"); cardEl.style.maxHeight = sm ? Math.max(70, Math.round(H * 0.44)) + "px" : ""; }
  S.cardFor = (b) => {
    const d = typeof b === "string" ? B[b] : b?.data || B[b?.k]; if (!d || !d.m) return S.card(null);
    const rows = [["Радиус", fmt.num(d.r, 5) + " км"], ["Масс", fmt.sci(d.m, 4) + " кг"], ["Нягт", fmt.num(d.rho, 4) + " г/см³"], ["Таталцал", fmt.num(d.g, 3) + " м/с²"]];
    if (d.rot) rows.push(["Эргэх үе", fmt.time(Math.abs(d.rot) * 3600) + (d.rot < 0 ? " (буцах)" : "")]);
    if (d.per) rows.push(["Тойрох үе", fmt.time(Math.abs(d.per) * 86400)]);
    if (d.a) rows.push(["Зай", d.kind === "moon" ? fmt.num(d.a, 4) + " км" : fmt.num(d.a, 4) + " а.н."]);
    if (d.T != null) rows.push(["Температур", fmt.temp(d.T)]);
    if (d.moons != null) rows.push(["Дагуул", String(d.moons)]);
    return S.card("<h5>" + esc(d.n) + "</h5><table>" + rows.map((r) => "<tr><td>" + r[0] + "</td><td>" + esc(r[1]) + "</td></tr>").join("") + "</table>" + (d.cls ? "<small>" + esc(d.cls) + "</small>" : ""));
  };

  /* ---- навигаци: тойрох (CameraControls) / чөлөөт нислэг, очих, хөвөгч эх ----
     Хөвөгч эх: S.root.position = −(фокус биетийн байрлал) — фокус биет үргэлж дэлхийн эх (0,0,0) дээр, камер түүнтэй хамт «зөөгдөнө».
     S.nav.mode "orbit" | "fly" · S.nav.focus (биет | null) · S.nav.speed (нэгж/с) · S.nav.mult (хурдны үржүүлэгч)
     S.nav.set("fly" | "orbit") · S.goto(b | түлхүүр | {pos, r, n}, {dist: радиусаар (3.4), sec, dir: [x,y,z], fly: true}) → Promise
     S.view({pos, target, focus}) — анхны/«гэр» харагдац (focus биетийн хүрээнд) · S.nav.onPick = (b, e) => false (анхдагч «очих»-ыг болиулна)
     S.nav.onSelect = (b) => {} (очиж дуусахад) · S.nav.lock = true (хэрэглэгчийн нислэг/сонголтыг түр хаана) · S.target({n, pos, r}) — биет биш очих цэг */
  const nav = S.nav = { mode: "orbit", focus: null, yaw: 0, pitch: 0, vel: new T.Vector3(), mult: 1, k: o.fly?.k ?? 0.7, speed: 0, nearMin: +o.near || 0, extent: +o.extent || 0,
    base: o.fly?.base || 1, refMax: o.fly?.max ?? (hw ? 25 : Infinity), nearMax: o.nearMax ?? (hw ? 0.05 : Infinity), onPick: null, onSelect: null, lock: false, go: null, near: null, dSurf: 1, home: null, clickGoto: o.clickGoto !== false };
  const fpos = new T.Vector3(), fp = new T.Vector3(), keys = new Set(), joy = { id: -1, x0: 0, y0: 0, x: 0, y: 0 }, look = { id: -1, x: 0, y: 0 }, ud = { v: 0 };
  const AC = cc.constructor.ACTION;
  cc.minDistance = 1e-9; cc.maxDistance = Infinity; cc.minPolarAngle = 0.002; cc.maxPolarAngle = Math.PI - 0.002; cc.dollyToCursor = false; cc.smoothTime = 0.16; cc.draggingSmoothTime = 0.07; cc.dollySpeed = 0.8;
  try { cc.mouseButtons.right = hw ? AC.TRUCK : AC.ROTATE; cc.touches.two = hw ? AC.TOUCH_DOLLY_TRUCK : AC.TOUCH_DOLLY; cc.touches.three = AC.NONE; } catch {}
  const fwd = (out) => out.set(Math.sin(nav.yaw) * Math.cos(nav.pitch), Math.sin(nav.pitch), -Math.cos(nav.yaw) * Math.cos(nav.pitch));
  function setFocus(b) {
    if (b === nav.focus) return;
    const np = b ? b.pos : v1.set(0, 0, 0), dx = fpos.x - np.x, dy = fpos.y - np.y, dz = fpos.z - np.z;
    const p = cc.getPosition(v2), t = cc.getTarget(v3);
    cc.setLookAt(p.x + dx, p.y + dy, p.z + dz, t.x + dx, t.y + dy, t.z + dz, false); fp.x += dx; fp.y += dy; fp.z += dz;
    nav.focus = b || null; fpos.copy(np); root.position.copy(fpos).negate(); if (hw) V.root.position.copy(root.position);
    cc.minDistance = b && nav.mode === "orbit" ? b.r * 1.02 : 1e-9;
  }
  S.setFocus = setFocus;
  function setMode(m, quiet) {
    if (m === nav.mode) return; nav.mode = m;
    if (m === "fly") {
      cc.getPosition(fp); cam.getWorldDirection(v1); nav.yaw = Math.atan2(v1.x, -v1.z); nav.pitch = Math.asin(clamp(v1.y, -1, 1)); nav.vel.set(0, 0, 0);
      cc.enabled = false; cc.minDistance = 1e-9;
    } else {
      // тойрох: фокус биетээ (байхгүй бол хамгийн ойрыг) харж эргэнэ
      let b = nav.focus; if (!b && nav.near && nav.near.dist < nav.near.r * 60) b = nav.near;
      cc.enabled = true; joy.id = look.id = -1; joyEl.hidden = true;
      if (b) { setFocus(b); const p = cc.getPosition(v2); cc.minDistance = b.r * 1.02; cc.setLookAt(p.x, p.y, p.z, 0, 0, 0, !quiet); }
      else { const p = cc.getPosition(v2); cc.setLookAt(p.x, p.y, p.z, -fpos.x, -fpos.y, -fpos.z, !quiet); }
    }
    syncHud(); V.wake();
  }
  nav.set = (m) => setMode(m === "fly" ? "fly" : "orbit");
  const resolve = (t) => (typeof t === "string" ? S.bodies.find((b) => b.k === t) || S.targets.find((b) => b.k === t) : t) || null;
  // S.target({k, n, pos: Vector3 | [x,y,z], r}) — жагсаалтад гарах, очиж болох цэг (биет биш: бүс, үүл, хөлөг г.м.)
  S.target = (t) => { const b = { k: t.k || "t" + S.targets.length, n: t.n || "", r: +t.r || 1, pos: t.pos?.isVector3 ? t.pos : new T.Vector3(...(t.pos || [0, 0, 0])), kind: "point", prio: t.prio || 0, visible: true, dist: 1, px: 0, virtual: true, parent: t.parent || null, dir: t.dir || null, distK: t.dist || 0 }; S.targets.push(b); syncHud(); return b; };
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function goto(t, go = {}) {
    const b = resolve(t); if (!b || S.dead) return Promise.resolve(false);
    if (nav.go) nav.go.done(false); nav.fitSpec = null;
    if (nav.mode === "fly") { nav.mode = "orbit"; cc.enabled = true; joy.id = look.id = -1; joyEl.hidden = true; }
    const real = b.virtual ? null : b; let fake = null;
    if (real) setFocus(real); else { fake = { pos: b.pos, r: b.r, n: b.n, virtual: true, dist: 1 }; setFocus(fake); }
    cc.minDistance = 1e-9;
    const p0 = cc.getPosition(new T.Vector3()), d0 = Math.max(p0.length(), b.r * 1.001), dir0 = p0.clone().normalize();
    const asp = cam.aspect || 1, d1 = b.r * (go.dist ?? (b.distK || (b.rExt ? 3.4 * b.rExt / b.r : 3.4))) / Math.min(1, asp * 0.9 + 0.1);
    const dir1 = new T.Vector3(); const gd = go.dir || b.dir;
    if (gd) dir1.set(gd[0], gd[1], gd[2]).normalize();
    else if (sun.on && !sun.fixed && sun.pos !== b.pos && sun.pos.distanceToSquared(b.pos) > 1e-20) { v1.copy(sun.pos).sub(b.pos).normalize(); v2.crossVectors(Y, v1); if (v2.lengthSq() < 1e-6) v2.set(1, 0, 0); v2.normalize(); dir1.copy(v1).multiplyScalar(0.8).addScaledVector(v2, 0.55).addScaledVector(Y, 0.24).normalize(); }
    else { dir1.copy(dir0); if (Math.abs(dir1.y) > 0.9) dir1.set(0.5, 0.35, 0.8).normalize(); }
    const qd = new T.Quaternion().setFromUnitVectors(dir0, dir1), q0 = cam.quaternion.clone(), qe = new T.Quaternion();
    m4.lookAt(v1.copy(dir1).multiplyScalar(d1), v2.set(0, 0, 0), Y); qe.setFromRotationMatrix(m4);
    const ang = dir0.angleTo(dir1); let sec = go.sec ?? clamp(1.1 + 0.3 * Math.abs(Math.log10(d0 / d1)) + ang * 0.45, 1.3, 4.2);
    try { if (matchMedia("(prefers-reduced-motion: reduce)").matches) sec = 0; } catch {}
    return new Promise((res) => {
      const g = { t: 0, sec, b, done(ok) { if (nav.go !== g) return; nav.go = null; if (ok) { cc.setLookAt(dir1.x * d1, dir1.y * d1, dir1.z * d1, 0, 0, 0, false); } cc.enabled = nav.mode === "orbit"; cc.minDistance = b.r * 1.02; if (go.fly) setMode("fly", true); syncHud(); if (ok) { try { nav.onSelect?.(b); } catch (err) { console.error(err); } } res(ok); } };
      g.step = (dt) => {
        g.t += dt; const u = sec > 0 ? Math.min(1, g.t / sec) : 1, k = easeIO(u);
        const d = Math.exp(lerp(Math.log(d0), Math.log(d1), k)); q1.identity().slerp(qd, k); v1.copy(dir0).applyQuaternion(q1).multiplyScalar(d);
        q1.copy(q0).slerp(qe, Math.min(1, easeIO(Math.min(1, u * 1.9)))); v2.set(0, 0, -1).applyQuaternion(q1).multiplyScalar(d).add(v1);
        cc.setLookAt(v1.x, v1.y, v1.z, v2.x, v2.y, v2.z, false);
        if (u >= 1) g.done(true);
      };
      nav.go = g; cc.enabled = false; listEl.hidden = true; syncHud(); V.wake();
      if (!(sec > 0)) g.step(1);
    });
  }
  S.goto = goto;
  // S.view({pos: [x,y,z], target: [x,y,z], focus: биет | түлхүүр | null}, sec = 0) — камерыг тавина (focus-ийн хүрээнд); «гэр» харагдац болно
  S.view = (vw = {}, sec = 0, keepHome) => {
    if (nav.go) nav.go.done(false); if (nav.mode === "fly") setMode("orbit", true); nav.fitSpec = null;
    const b = vw.focus ? resolve(vw.focus) : null; setFocus(b && !b.virtual ? b : null);
    const p = vw.pos || [0, 1, 4], t = vw.target || [0, 0, 0]; cc.minDistance = 1e-9;
    if (!keepHome) { nav.home = { pos: p.slice(), target: t.slice(), focus: vw.focus || null }; nav.homeFit = null; }
    return V.fly({ pos: p, target: t }, sec);
  };
  S.goHome = () => { if (nav.homeFit) S.frame(nav.homeFit, 0); else if (nav.home) S.view(nav.home, 0, true); };
  // S.frame({center: [x,y,z], w, h, dir: [x,y,z] (төвөөс камер руу), focus}, sec) — w×h хэмжээний талбай бүтэн багтахаар камерыг тавина; «гэр» харагдац болно.
  //   3D талбайн харьцаа өөрчлөгдөхөд (самбар нээгдэх, утас эргэх) хэрэглэгч камерыг хөдөлгөөгүй бол дахин тааруулна.
  S.frame = (fr = {}, sec = 0) => {
    const c = fr.center || [0, 0, 0], d0 = fr.dir || [0, 0.16, 1], dl = Math.hypot(d0[0], d0[1], d0[2]) || 1, d = S.fit(fr.w || 10, fr.h || 0);
    const r = S.view({ focus: fr.focus || null, pos: [c[0] + d0[0] / dl * d, c[1] + d0[1] / dl * d, c[2] + d0[2] / dl * d], target: c }, sec); nav.fitSpec = nav.homeFit = fr; nav.fitAsp = aspNow(); nav.moved = false; return r;
  };
  const aspNow = () => (V.dom.clientWidth > 40 && V.dom.clientHeight > 40 ? V.dom.clientWidth / V.dom.clientHeight : cam.aspect || 1.5);
  cc.addEventListener("controlstart", () => { nav.moved = true; });
  // S.fit(өргөн, өндөр) → тэр хэмжээний хавтгай бүтнээрээ багтах камерын зай (одоогийн fov, харьцаагаар)
  S.fit = (w, h = 0) => { const tn = Math.tan((fovNow() * D2R) / 2), asp = aspNow(); return Math.max(w / 2 / (tn * asp), h / 2 / tn) * 1.08; };

  /* ---- HUD ---- */
  const navEl = document.createElement("div"); navEl.className = "sgs-nav";
  navEl.innerHTML = `<button type="button" data-k="mode" aria-pressed="false" title="Чөлөөт нислэг (N)">${ICON.fly}<span>Нисэх</span></button><button type="button" data-k="list" aria-expanded="false" title="Очих газар сонгох">${ICON.list}<span>Очих газар</span></button><div class="sgs-info" role="status"></div>`;
  const listEl = document.createElement("div"); listEl.className = "sgs-list"; listEl.hidden = true; listEl.setAttribute("role", "menu");
  const joyEl = document.createElement("div"); joyEl.className = "sgs-joy"; joyEl.hidden = true; joyEl.innerHTML = "<i></i>";
  const udEl = document.createElement("div"); udEl.className = "sgs-ud"; udEl.hidden = true; udEl.innerHTML = '<button type="button" data-ud="1" aria-label="Дээш">▲</button><button type="button" data-ud="-1" aria-label="Доош">▼</button>';
  const clockEl = document.createElement("div"); clockEl.className = "sgs-clock"; clockEl.hidden = true;
  V.dom.append(navEl, listEl, joyEl, udEl, clockEl);
  const infoEl = navEl.querySelector(".sgs-info"), modeBtn = navEl.querySelector('[data-k="mode"]'), listBtn = navEl.querySelector('[data-k="list"]');
  if (o.hud === false) navEl.hidden = true; infoEl.hidden = true;
  function syncHud() {
    const fly = nav.mode === "fly" && !nav.go; modeBtn.setAttribute("aria-pressed", String(fly)); udEl.hidden = !(fly && coarse());
    modeBtn.title = fly ? "Тойрох горим руу (N)" : "Чөлөөт нислэг (N)"; listBtn.hidden = S.targets.length < 2;
  }
  // nav.distFmt(зай (нэгж), биет) → бичвэр; анхдагч нь S.unit-ээр метр болгож форматална
  const distFmt0 = (d) => (S.unit ? fmt.dist(d * S.unit, 3) : ""); nav.distFmt = distFmt0;
  const surfTxt = (b, d) => { const sfc = Math.max(0, d - b.r); return nav.distFmt === distFmt0 && !(sfc > b.r * 1e-6) ? "" : nav.distFmt(sfc, b); }; // камер биет дотор/гадаргуу дээр бол «0 см» гэж бичихгүй
  nav.speedFmt = (v) => (S.unit ? fmt.speed(v * S.unit, 3) : "");
  let infoT = 0, infoS = "";
  function updInfo(dt) {
    infoT -= dt; if (infoT > 0) return; infoT = 0.2;
    const b = nav.go ? nav.go.b : nav.mode === "orbit" ? nav.focus : nav.near; let s = "";
    if (nav.go) s = "<b>" + esc(b.n || "…") + "</b> руу нисэж байна";
    else if (nav.mode === "fly") { const sp = nav.speedFmt(nav.speed); s = "<b>Нислэг</b>" + (sp ? " · " + sp : "") + (b && b.n ? " · " + esc(b.n) + (surfTxt(b, b.dist) ? " хүртэл " + surfTxt(b, b.dist) : "") : ""); }
    else if (b && b.n) { const ds = surfTxt(b, !b.virtual && Number.isFinite(b.dist) && b.dist > 0 ? b.dist : cc.distance); s = "<b>" + esc(b.n) + "</b>" + (ds ? " · гадаргаас " + ds : ""); }
    if (s !== infoS) { infoS = s; infoEl.innerHTML = s; infoEl.hidden = !s; }
  }
  function openList() {
    listEl.replaceChildren(...S.targets.filter((t) => t.n && t.visible !== false).map((t) => {
      const bt = document.createElement("button"); bt.type = "button"; bt.setAttribute("role", "menuitem"); if (t.parent) bt.className = "sub"; if (t === nav.focus) bt.classList.add("on");
      const dot = document.createElement("i"); dot.style.background = t.color ? "#" + t.color.getHexString() : "#9fb3c8"; const sp = document.createElement("span"); sp.textContent = t.n; bt.append(dot, sp);
      bt.addEventListener("click", () => { listEl.hidden = true; listBtn.setAttribute("aria-expanded", "false"); if (!nav.lock) pickBody(t, null); }); return bt;
    }));
    listEl.hidden = false; listBtn.setAttribute("aria-expanded", "true");
  }
  navEl.addEventListener("click", (e) => {
    const bt = e.target.closest("button"); if (!bt) return;
    if (bt.dataset.k === "mode") { if (!nav.lock && !nav.go) setMode(nav.mode === "fly" ? "orbit" : "fly"); }
    else if (bt.dataset.k === "list") { if (listEl.hidden) openList(); else { listEl.hidden = true; listBtn.setAttribute("aria-expanded", "false"); } }
  });
  const udSet = (e, on) => { const bt = e.target.closest("[data-ud]"); if (!bt) return; e.preventDefault(); ud.v = on ? +bt.dataset.ud : 0; };
  udEl.addEventListener("pointerdown", (e) => udSet(e, true)); for (const ev of ["pointerup", "pointercancel", "pointerleave"]) udEl.addEventListener(ev, (e) => udSet(e, false));
  function pickBody(b, e) {
    if (nav.lock) return; let r; try { r = nav.onPick?.(b, e); } catch (err) { console.error(err); }
    if (r === false) return; goto(b);
  }
  S.pickBody = pickBody;

  /* ---- оролт ---- */
  const cvEl = () => V.dom.querySelector("canvas.sgp-cv");
  const typing = (t) => !!(t && t.closest && t.closest("input, textarea, select, [contenteditable]"));
  const MOVE = { KeyW: 1, KeyS: 1, KeyA: 1, KeyD: 1, KeyQ: 1, KeyE: 1, KeyC: 1, Space: 1 }, ARROW = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1 };
  function onKeyDown(e) {
    if (S.dead || e.ctrlKey || e.metaKey || e.altKey || typing(e.target) || V.dom.offsetParent === null) return;
    const t = e.target && e.target.nodeType === 1 ? e.target : null; if (t && t !== document.body && !V.dom.parentElement.contains(t) && !t.closest?.(".lab")) return;
    const c = e.code;
    if (c === "KeyH" || c === "Home") { if (nav.home) { e.preventDefault(); e.stopPropagation(); S.goHome(); } return; }
    if (nav.lock || o.hud === false) return;
    if (c === "KeyN") { e.preventDefault(); e.stopPropagation(); if (!nav.go) setMode(nav.mode === "fly" ? "orbit" : "fly"); return; }
    if (/^Digit[1-9]$/.test(c)) { const tg = S.targets.filter((x) => x.n)[+c.slice(5) - 1]; if (tg) { e.preventDefault(); e.stopPropagation(); pickBody(tg, null); } return; }
    if (c === "Escape" && !listEl.hidden) { listEl.hidden = true; return; }
    if (MOVE[c] && c !== "Space" && c !== "KeyC" && nav.mode !== "fly" && !nav.go) setMode("fly");
    if (nav.mode === "fly" && (MOVE[c] || ARROW[c] || c === "ShiftLeft" || c === "ShiftRight")) { if (c === "Space" && t?.tagName === "BUTTON") return; keys.add(c); if (c !== "ShiftLeft" && c !== "ShiftRight") { e.preventDefault(); e.stopPropagation(); } }
  }
  const onKeyUp = (e) => { keys.delete(e.code); };
  const onBlur = () => { keys.clear(); joy.id = look.id = -1; ud.v = 0; joyEl.hidden = true; };
  let down = null;
  function onPtrDown(e) {
    if (S.dead) return;
    if (!listEl.hidden && !listEl.contains(e.target) && !listBtn.contains(e.target)) { listEl.hidden = true; listBtn.setAttribute("aria-expanded", "false"); }
    if (e.target !== cvEl()) return;
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
    if (nav.mode !== "fly" || nav.go || nav.lock) return;
    const rc = V.dom.getBoundingClientRect();
    if (e.pointerType === "touch" && e.clientX - rc.left < rc.width * 0.45 && joy.id < 0) { joy.id = e.pointerId; joy.x0 = e.clientX; joy.y0 = e.clientY; joy.x = joy.y = 0; joyEl.hidden = false; joyEl.style.left = e.clientX - rc.left + "px"; joyEl.style.top = e.clientY - rc.top + "px"; joyEl.firstChild.style.transform = ""; }
    else if (look.id < 0) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; }
    e.preventDefault();
  }
  function onPtrMove(e) {
    if (down && e.pointerId === down.id && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.moved = true;
    if (e.pointerId === joy.id) { let dx = e.clientX - joy.x0, dy = e.clientY - joy.y0; const m = Math.hypot(dx, dy), R = 50; if (m > R) { dx *= R / m; dy *= R / m; } joy.x = dx / R; joy.y = -dy / R; joyEl.firstChild.style.transform = "translate(" + dx + "px," + dy + "px)"; V.wake(); }
    else if (e.pointerId === look.id) { const k = (cam.fov * D2R) / (V.dom.clientHeight || 600) * 1.15; nav.yaw -= (e.clientX - look.x) * k; nav.pitch = clamp(nav.pitch + (e.clientY - look.y) * k, -1.54, 1.54); look.x = e.clientX; look.y = e.clientY; V.wake(); }
  }
  function onPtrUp(e) {
    if (e.pointerId === joy.id) { joy.id = -1; joy.x = joy.y = 0; joyEl.hidden = true; }
    if (e.pointerId === look.id) look.id = -1;
    if (down && e.pointerId === down.id) {
      const d = down; down = null;
      if (e.type === "pointerup" && !d.moved && performance.now() - d.t < 600 && !nav.go && !nav.lock && e.target === cvEl() && (e.pointerType !== "mouse" || e.button === 0)) {
        const rc = V.dom.getBoundingClientRect(), x = e.clientX - rc.left, y = e.clientY - rc.top; let best = null, bd = 1e9;
        for (const b of S.bodies) { if (!b.visible || !b.front || !b.pick) continue; const dd = Math.hypot(b.sx - x, b.sy - y), lim = Math.max(b.px, 14); if (dd > lim) continue; const sc = dd <= b.px ? b.dist * 1e-6 : 1 + dd; if (sc < bd) { bd = sc; best = b; } }
        if (best && (nav.clickGoto || nav.onPick)) pickBody(best, e);
      }
    }
  }
  function onWheel(e) { if (S.dead || nav.mode !== "fly" || e.target !== cvEl()) return; e.preventDefault(); nav.mult = clamp(nav.mult * Math.exp(-e.deltaY * 0.0012), 0.02, 60); infoT = 0; }
  window.addEventListener("keydown", onKeyDown, true); window.addEventListener("keyup", onKeyUp, true); window.addEventListener("blur", onBlur);
  V.dom.addEventListener("pointerdown", onPtrDown); window.addEventListener("pointermove", onPtrMove, true); window.addEventListener("pointerup", onPtrUp, true); window.addEventListener("pointercancel", onPtrUp, true);
  V.dom.addEventListener("wheel", onWheel, { passive: false });
  const homeBtn = V.dom.parentElement?.querySelector('[data-k="home"]');
  const onHome = (e) => { if (nav.home) { e.stopPropagation(); S.goHome(); } };
  homeBtn?.addEventListener("click", onHome);
  S.onDispose(() => {
    window.removeEventListener("keydown", onKeyDown, true); window.removeEventListener("keyup", onKeyUp, true); window.removeEventListener("blur", onBlur);
    window.removeEventListener("pointermove", onPtrMove, true); window.removeEventListener("pointerup", onPtrUp, true); window.removeEventListener("pointercancel", onPtrUp, true);
  });

  /* ---- цаг: S.clock {jd, rate (хоног/секунд), paused, show} ---- */
  const clock = S.clock = { jd: o.clock?.jd ?? jdNow(), rate: o.clock?.rate ?? 0, paused: false, show: !!o.clock?.show, text: null };
  let clkS = "";
  // S.tick(dt) — хөдөлгүүрийн tick(dt)-ээс дуудна (SGSpace.lab өөрөө дуудна): цаг, S.anim, системүүдийг урагшлуулна
  S.tick = (dt) => {
    if (S.dead) return; if (!clock.paused) clock.jd += clock.rate * dt; S.t += dt;
    for (const f of anims.slice()) { try { f(dt, S.t); } catch (err) { console.error(err); } }
  };

  /* ---- кадр бүр (SGPro.onFrame — cc.update-ийн өмнө) ---- */
  let realT = 0;
  V.onFrame((dt) => {
    if (S.dead) return; realT += dt;
    if (lo) { perf.avg += (dt - perf.avg) * 0.06; const want = perf.force != null ? !!perf.force : perf.ok ? perf.avg < 0.031 : perf.avg < 0.0205;
      if (want !== perf.ok) { if (++perf.n > (want ? 80 : 40) || perf.force != null) { perf.ok = want; perf.n = 0; if (want) fxAll(); } } else perf.n = 0;
      const tk = perf.ok ? 1 : 0; if (perf.k !== tk) { perf.k = clamp(perf.k + (tk > perf.k ? dt : -dt) * 1.3, 0, 1); fxU.value = perf.k; if (perf.k === 0) fxAll(); V.wake(); } }
    { const fv = fovNow(); if (Math.abs(cam.fov - fv) > 0.01) { cam.fov = fv; cam.updateProjectionMatrix(); } }
    // хөвөгч эх: фокус биетийн шинэ байрлал
    if (nav.focus) fpos.copy(nav.focus.pos); else fpos.set(0, 0, 0);
    root.position.copy(fpos).negate(); if (hw) V.root.position.copy(root.position);
    if (nav.go) nav.go.step(dt);
    if (nav.fitSpec && !nav.go) { if (nav.moved || nav.mode === "fly") nav.fitSpec = null; else if (Math.abs(aspNow() / nav.fitAsp - 1) > 0.03) S.frame(nav.fitSpec, 0); }
    // хамгийн ойрын гадаргуу (камерын одоогийн байрлалаар)
    const cp = nav.mode === "fly" && !nav.go ? fp : cc.getPosition(v3); let near = null, dS = Infinity, dom = null, domK = 0, ext = nav.extent;
    for (const b of S.bodies) { if (!b.visible) continue; const d = v1.copy(b.pos).sub(fpos).distanceTo(cp); b.dist = d; const s = d - b.r; if (s < dS) { dS = s; near = b; } const k = b.r / Math.max(d, 1e-12); if (k > domK) { domK = k; dom = b; } if (!nav.extent) ext = Math.max(ext, v1.length() + (b.rExt || b.r)); }
    nav.near = near; nav.dSurf = dS;
    if (nav.mode === "fly" && !nav.go) {
      const sh = keys.has("ShiftLeft") || keys.has("ShiftRight") ? 5 : 1, lk = dt * 1.6;
      if (keys.has("ArrowLeft")) nav.yaw -= lk; if (keys.has("ArrowRight")) nav.yaw += lk; if (keys.has("ArrowUp")) nav.pitch = Math.min(1.54, nav.pitch + lk); if (keys.has("ArrowDown")) nav.pitch = Math.max(-1.54, nav.pitch - lk);
      const mz = (keys.has("KeyW") ? 1 : 0) - (keys.has("KeyS") ? 1 : 0) + joy.y, mx = (keys.has("KeyD") ? 1 : 0) - (keys.has("KeyA") ? 1 : 0) + joy.x, my = (keys.has("KeyE") || keys.has("Space") ? 1 : 0) - (keys.has("KeyQ") || keys.has("KeyC") ? 1 : 0) + ud.v;
      const f = fwd(v1), spd = nav.k * Math.min(nav.refMax, near ? Math.max(dS, near.r * 0.004) : nav.base) * nav.mult * sh;
      v2.set(Math.cos(nav.yaw), 0, Math.sin(nav.yaw)); v3.copy(f).multiplyScalar(mz).addScaledVector(v2, mx).addScaledVector(Y, my).multiplyScalar(spd);
      nav.vel.lerp(v3, 1 - Math.exp(-dt / 0.14)); fp.addScaledVector(nav.vel, dt); nav.speed = nav.vel.length();
      if (near) { v2.copy(fp).add(fpos).sub(near.pos); const lim = near.r * 1.003; if (v2.lengthSq() < lim * lim) { v2.setLength(lim); fp.copy(v2).add(near.pos).sub(fpos); } }
      // хүрээ солих: давамгай биет (өнцгийн хэмжээгээр) — ойртоход түүнтэй хамт хөдөлнө
      const fk = nav.focus && !nav.focus.virtual && nav.focus.visible !== false ? nav.focus.r / Math.max(nav.focus.dist, 1e-12) : 0;
      const want = fk > 1 / 40 && !(dom && dom !== nav.focus && domK > fk * 3) ? nav.focus : dom && domK > 1 / 25 ? dom : null;
      if (want !== nav.focus && !(want === null && nav.focus && nav.focus.virtual)) { setFocus(want); cc.minDistance = 1e-9; }
      const Ld = Math.max(nav.focus ? fp.length() : 1, 1e-6); cc.setLookAt(fp.x, fp.y, fp.z, fp.x + f.x * Ld, fp.y + f.y * Ld, fp.z + f.z * Ld, false);
      if (nav.speed > 1e-12 || look.id >= 0 || keys.size) V.wake();
    } else nav.speed = 0;
    // near/far: хамгийн ойрын гадаргуугаас
    {
      const far = Math.max(ext * 3, +o.far || 0, (Number.isFinite(dS) ? dS : 1) * 50, 1e-6) + cp.length() * 2, nr = Math.max(nav.nearMin, far * 1e-12, Math.min(Number.isFinite(dS) ? Math.max(dS, 0) * 0.3 + (near ? near.r * 0.0008 : 0) : far * 1e-4, far * 1e-3, nav.nearMax));
      if (Math.abs(cam.near - nr) > nr * 0.02 || Math.abs(cam.far - far) > far * 0.02) { cam.near = nr; cam.far = far; cam.updateProjectionMatrix(); }
    }
    // гэрэл (стандарт материалтай объектод): нарнаас фокус руу
    if (key) { if (sun.on) { v1.copy(sun.pos).sub(fpos); if (v1.lengthSq() < 1e-20) v1.copy(cp); key.position.copy(v1.normalize().multiplyScalar(10)); key.target.position.set(0, 0, 0); key.intensity = sun.intensity * 1.35; key.color.copy(sun.color); } else key.intensity = 0; }
    for (const b of S.bodies) { if (b.u?.uTime) b.u.uTime.value = S.t; if (b.u?.uCloudU) b.u.uCloudU.value = (realT * b.cloudRate * 0.01) % 1; }
    updInfo(dt);
    if (clock.show) { const s = (typeof clock.text === "function" ? clock.text() : fmt.date(clock.jd)) + (clock.rate && !clock.paused && clock.text == null ? "<small>1 с = " + fmt.time(Math.abs(clock.rate) * 86400, 2) + "</small>" : clock.paused ? "<small>зогссон</small>" : ""); if (s !== clkS) { clkS = s; clockEl.innerHTML = s; } }
    if (clockEl.hidden === clock.show) clockEl.hidden = !clock.show;
  });

  /* ---- шугам, тойрог зам, тэмдэглэгээ ----
     S.orbit({at(u) → [x,y,z] | Vector3 (u ∈ 0…1, орчлонгийн координат), anchor: () => u0 (биетийн одоогийн параметр), n: 256, color, opacity, trail: 0…1, closed})
        → {line, update(force), show(b), u}: камертай харьцангуй нарийвчлалтай (сая км-ийн зайд ч чичрэхгүй); anchor өгвөл шугам биетээр яг дайрч,
        биетийн ард «сүүл» болж бүдгэрнэ (trail).  S.ellipse(el {a,e,i,node,w} (нэгж = el.a), {scale, center: Vector3, …}) — Кеплерийн эллипс.
     S.line(цэгүүд [[x,y,z]…], {color, opacity, closed, parent}) · S.circle(r, {color, opacity, n, tilt/normal, center, parent})
     S.arrow(from, to, {color, head}) → {set(from, to), obj} · S.beam(from, to, {color, r, k}) (гэрлийн цацраг) · S.grid({r, rings: [..], spokes, color}) */
  const orbits = [], arrows = [], q1v = new T.Vector3();
  S.orbit = (oo = {}) => {
    const n = oo.n || (lo ? 160 : 256), closed = oo.closed !== false, cnt = n + 1;
    const hi = new Float32Array(cnt * 3), lw = new Float32Array(cnt * 3), at = new Float32Array(cnt);
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(cnt * 3), 3)); g.setAttribute("pHi", new T.BufferAttribute(hi, 3)); g.setAttribute("pLo", new T.BufferAttribute(lw, 3)); g.setAttribute("aT", new T.BufferAttribute(at, 1));
    const u = { uCol: { value: col(oo.color || "#6f8fb8") }, uOp: { value: oo.opacity ?? 0.55 }, uTrail: { value: oo.trail ?? (oo.anchor ? 1 : 0) }, uEyeHi: { value: new T.Vector3() }, uEyeLo: { value: new T.Vector3() } };
    const line = new T.Line(g, new T.ShaderMaterial({ vertexShader: VS_ORBIT, fragmentShader: FS_ORBIT, uniforms: u, transparent: true, depthWrite: false, blending: T.NormalBlending, premultipliedAlpha: true }));
    line.frustumCulled = false; line.renderOrder = 1; (oo.parent || root).add(line);
    const ob = { line, u, last: NaN };
    ob.update = (force) => {
      const u0 = oo.anchor ? oo.anchor() : 0; if (!force && u0 === ob.last) return; ob.last = u0;
      for (let i = 0; i < cnt; i++) {
        const s = i / n, w = oo.anchor ? s * s * (3 - 2 * s) : s, p = oo.at(closed ? u0 - w : s), x = p.x ?? p[0], y = p.y ?? p[1], z = p.z ?? p[2];
        hi[i * 3] = Math.fround(x); hi[i * 3 + 1] = Math.fround(y); hi[i * 3 + 2] = Math.fround(z); lw[i * 3] = x - hi[i * 3]; lw[i * 3 + 1] = y - hi[i * 3 + 1]; lw[i * 3 + 2] = z - hi[i * 3 + 2]; at[i] = s;
      }
      g.attributes.pHi.needsUpdate = g.attributes.pLo.needsUpdate = g.attributes.aT.needsUpdate = true;
    };
    line.onBeforeRender = (r, sc, c) => { const e = u.uEyeHi.value, l = u.uEyeLo.value, x = c.position.x - root.position.x, y = c.position.y - root.position.y, z = c.position.z - root.position.z;
      e.set(Math.fround(x), Math.fround(y), Math.fround(z)); l.set(x - e.x, y - e.y, z - e.z); };
    ob.show = (v) => { line.visible = !!v; V.wake(); };
    ob.remove = () => { line.parent?.remove(line); g.dispose(); line.material.dispose(); const i = orbits.indexOf(ob); if (i >= 0) orbits.splice(i, 1); };
    ob.update(true); orbits.push(ob); return ob;
  };
  S.onRender(() => { for (const ob of orbits) if (ob.line.visible) ob.update(false); });
  S.ellipse = (el, eo = {}) => {
    const sc = eo.scale || 1, cen = eo.center || null;
    return S.orbit({ ...eo, at: (uu) => { const p = orbitPoint(el, uu * TAU); return [p[0] * sc + (cen ? cen.x : 0), p[2] * sc + (cen ? cen.y : 0), -p[1] * sc + (cen ? cen.z : 0)]; } });
  };
  S.line = (pts, lo2 = {}) => {
    // subdiv: n — хэсэг бүрийг n хувааж зурна (нэг үзүүр нь камерын ард/маш хол байх урт шулуун зарим GPU-д зурагдахгүй); оройн тоо өөрчлөгдөхийг анхаар
    if (lo2.subdiv > 1 && !lo2.segments && pts.length >= 2) { const q = [], m = Math.floor(lo2.subdiv), g = (p, i) => p[["x", "y", "z"][i]] ?? p[i]; const np = pts.length - (lo2.closed ? 0 : 1);
      for (let i = 0; i < np; i++) { const p = pts[i], p2 = pts[(i + 1) % pts.length]; for (let k = 0; k < m; k++) { const t = k / m; q.push([g(p, 0) + (g(p2, 0) - g(p, 0)) * t, g(p, 1) + (g(p2, 1) - g(p, 1)) * t, g(p, 2) + (g(p2, 2) - g(p, 2)) * t]); } }
      if (!lo2.closed) { const p = pts[pts.length - 1]; q.push([g(p, 0), g(p, 1), g(p, 2)]); } pts = q; }
    const a = new Float32Array(pts.length * 3); pts.forEach((p, i) => { a[i * 3] = p.x ?? p[0]; a[i * 3 + 1] = p.y ?? p[1]; a[i * 3 + 2] = p.z ?? p[2]; });
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(a, 3));
    const m = new T.LineBasicMaterial({ color: col(lo2.color || "#7f9cc4"), transparent: true, opacity: lo2.opacity ?? 0.6, depthWrite: false });
    const l = lo2.closed ? new T.LineLoop(g, m) : lo2.segments ? new T.LineSegments(g, m) : new T.Line(g, m); l.renderOrder = 1; (lo2.parent || root).add(l); return l;
  };
  S.circle = (r, co = {}) => {
    const n = co.n || 128, pts = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; pts.push([Math.cos(a) * r, 0, Math.sin(a) * r]); }
    const l = S.line(pts, { ...co, closed: true }); if (co.normal) l.quaternion.setFromUnitVectors(Y, v1.set(co.normal[0], co.normal[1], co.normal[2]).normalize()); if (co.center) l.position.set(co.center[0], co.center[1], co.center[2]); return l;
  };
  S.arrow = (from, to, ao = {}) => {
    const g = new T.Group(), c = col(ao.color || "#ffd166"), mt = new T.MeshBasicMaterial({ color: c, transparent: true, opacity: ao.opacity ?? 0.95, depthWrite: false });
    const sh = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 10, 1, true), mt), hd = new T.Mesh(new T.ConeGeometry(1, 1, 14), mt); sh.geometry.translate(0, 0.5, 0); hd.geometry.translate(0, 0.5, 0); g.add(sh, hd); g.renderOrder = 6; (ao.parent || root).add(g);
    const A = { g, sh, hd, len: 1, w: 1, hl: 1, maxPx: ao.maxPx ?? 6, minPx: ao.minPx ?? 0.6 };
    const set = (a, b) => { v1.set(a.x ?? a[0], a.y ?? a[1], a.z ?? a[2]); v2.set(b.x ?? b[0], b.y ?? b[1], b.z ?? b[2]).sub(v1); const len = v2.length() || 1e-9, w = ao.width ?? len * 0.02, hl = Math.min(len * 0.3, (ao.head ?? 4) * w);
      g.position.copy(v1); g.quaternion.setFromUnitVectors(Y, v2.divideScalar(len)); sh.scale.set(w, len - hl, w); hd.scale.set(w * 2.6, hl, w * 2.6); hd.position.y = len - hl; A.len = len; A.w = w; A.hl = hl; V.wake(); };
    set(from, to); arrows.push(A); return { obj: g, set, mat: mt };
  };
  // Сумны бүдүүн нь дэлгэц дээр minPx…maxPx (радиус, px)-д багтана: камер руу чиглэсэн/ойр сум бүдүүн саваа болохгүй, алсынх алга болохгүй
  S.onRender((c) => {
    for (let i = arrows.length - 1; i >= 0; i--) { const A = arrows[i], g = A.g; if (!g.parent || !g.visible) continue;
      const e = g.matrixWorld.elements, ws = Math.hypot(e[4], e[5], e[6]) || 1; v1.set(e[12], e[13], e[14]); v2.set(e[4], e[5], e[6]).multiplyScalar(A.len).add(v1); // сүүл, үзүүр (дэлхийн координат)
      v3.copy(v2).sub(v1); const L2 = v3.lengthSq() || 1e-20, t = clamp(v3.dot(q1v.copy(c.position).sub(v1)) / L2, 0, 1); v3.multiplyScalar(t).add(v1);
      const d = Math.max(v3.distanceTo(c.position), c.near * 1.5), pxr = (A.w * ws * F.px) / d, k = clamp(pxr, A.minPx, A.maxPx) / Math.max(pxr, 1e-9);
      const w = A.w * k, hl = k > 1 ? Math.min(A.len * 0.45, A.hl * k) : A.hl;
      if (Math.abs(A.sh.scale.x - w) > w * 0.01 || Math.abs(A.hd.scale.y - hl) > hl * 0.01) { A.sh.scale.set(w, A.len - hl, w); A.hd.scale.set(w * 2.6, hl, w * 2.6); A.hd.position.y = A.len - hl;
        A.sh.updateMatrix(); A.hd.updateMatrix(); A.sh.matrixWorld.multiplyMatrices(g.matrixWorld, A.sh.matrix); A.hd.matrixWorld.multiplyMatrices(g.matrixWorld, A.hd.matrix); } }
  });
  S.beam = (from, to, bo = {}) => {
    const mt = new T.MeshBasicMaterial({ color: col(bo.color || "#fff2b0").multiplyScalar(bo.k ?? 1.6), transparent: true, opacity: bo.opacity ?? 0.7, blending: T.AdditiveBlending, depthWrite: false });
    const m = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 8, 1, true), mt); m.geometry.translate(0, 0.5, 0); (bo.parent || root).add(m);
    const set = (a, b) => { v1.set(a.x ?? a[0], a.y ?? a[1], a.z ?? a[2]); v2.set(b.x ?? b[0], b.y ?? b[1], b.z ?? b[2]).sub(v1); const len = v2.length() || 1e-9; m.position.copy(v1); m.quaternion.setFromUnitVectors(Y, v2.divideScalar(len)); m.scale.set(bo.r || len * 0.004, len, bo.r || len * 0.004); V.wake(); };
    set(from, to); return { obj: m, set, mat: mt };
  };
  S.grid = (go = {}) => {
    const g = new T.Group(), R = go.r || 10, rings = go.rings || [0.25, 0.5, 0.75, 1].map((f) => f * R), c = go.color || "#33486a";
    for (const r of rings) g.add(S.circle(r, { color: c, opacity: go.opacity ?? 0.35, parent: g, n: 180 }));
    const sp = go.spokes ?? 12, pts = []; for (let i = 0; i < sp; i++) { const a = (i / sp) * TAU; pts.push([0, 0, 0], [Math.cos(a) * R, 0, Math.sin(a) * R]); }
    if (sp) S.line(pts, { color: c, opacity: (go.opacity ?? 0.35) * 0.6, segments: true, parent: g });
    (go.parent || root).add(g); return g;
  };

  /* ---- CPU шуугиан (seed-тэй): тархалт үүсгэхэд ---- */
  function noise3(seed) {
    const h = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177) ^ seed; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
    const n1 = (x, y, z) => { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let fx = x - xi, fy = y - yi, fz = z - zi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
      return lerp(lerp(lerp(h(xi, yi, zi), h(xi + 1, yi, zi), fx), lerp(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), fx), fy), lerp(lerp(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), fx), lerp(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), fx), fy), fz); };
    return (x, y, z, oct = 4) => { let a = 0.5, s = 0, t = 0; for (let i = 0; i < oct; i++) { s += a * n1(x, y, z); t += a; x = x * 2.03 + 17.1; y = y * 2.03 + 3.7; z = z * 2.03 + 9.2; a *= 0.5; } return s / t; };
  }
  S.noise3 = noise3;

  /* ---- хөвсгөр үүл (billboard): S.puffs({n, at(i, rnd) → {p: [x,y,z], s: хэмжээ, c: өнгө | [r,g,b], a: тунгалаг 0…1, rot}, dark, gain, fade: [0.2, 1.2], spin, parent, order})
         → {mesh, n, set(i, {p, s, c, a}), commit(), u}  (dark: true — гэрэл шингээгч тоос; үгүй бол нэмэгдэх гэрэлтэлт) ---- */
  let puffTx = null;
  function puffTex() {
    if (puffTx) return puffTx;
    const N = 256, cv = document.createElement("canvas"); cv.width = cv.height = N; const cx = cv.getContext("2d"), im = cx.createImageData(N, N), nz = noise3(9137), h = N / 2;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const vx = x >= h ? 1 : 0, vy = y >= h ? 1 : 0, u = ((x % h) + 0.5) / h * 2 - 1, v = ((y % h) + 0.5) / h * 2 - 1, r = Math.hypot(u, v), vr = vx + vy * 2;
      const f = nz(u * 2.2 + vr * 11, v * 2.2 + vr * 7, vr * 3.1, 5), fall = Math.pow(clamp(1 - r * r, 0, 1), vr === 0 ? 3 : 2.2), a = clamp(fall * (vr === 0 ? 0.9 + 0.2 * f : 0.25 + 1.5 * f * f) * (vr === 3 ? sstep(0.35, 0.6, f) * 1.6 : 1), 0, 1);
      const i = (y * N + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = a * 255; im.data[i + 3] = 255;
    }
    cx.putImageData(im, 0, 0); puffTx = new T.CanvasTexture(cv); puffTx.colorSpace = T.NoColorSpace; puffTx.flipY = false; puffTx.needsUpdate = true; texs.add(puffTx); return puffTx;
  }
  S.puffs = (po = {}) => {
    const n = po.n | 0, g = new T.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute("position", quad.attributes.position); g.setAttribute("uv", quad.attributes.uv); g.instanceCount = n;
    const iPos = new Float32Array(n * 3), iPar = new Float32Array(n * 4), iCol = new Float32Array(n * 3), rnd = rng(po.seed || 4711), tc = new T.Color();
    const set = (i, d) => {
      if (d.p) { iPos[i * 3] = d.p.x ?? d.p[0]; iPos[i * 3 + 1] = d.p.y ?? d.p[1]; iPos[i * 3 + 2] = d.p.z ?? d.p[2]; }
      if (d.s != null) iPar[i * 4] = d.s; if (d.rot != null) iPar[i * 4 + 1] = d.rot; if (d.a != null) iPar[i * 4 + 2] = d.a; if (d.v != null) iPar[i * 4 + 3] = (d.v % 4) / 4 + 0.125 + Math.floor(iPar[i * 4 + 3]);
      if (d.c != null) { if (Array.isArray(d.c)) { iCol[i * 3] = d.c[0]; iCol[i * 3 + 1] = d.c[1]; iCol[i * 3 + 2] = d.c[2]; } else { tc.set(d.c); iCol[i * 3] = tc.r; iCol[i * 3 + 1] = tc.g; iCol[i * 3 + 2] = tc.b; } }
    };
    for (let i = 0; i < n; i++) { iPar[i * 4 + 1] = rnd() * TAU; iPar[i * 4 + 2] = 1; iPar[i * 4 + 3] = Math.floor(rnd() * 4) / 4 + 0.125 + Math.floor(rnd() * 90); iPar[i * 4] = 1; iCol[i * 3] = iCol[i * 3 + 1] = iCol[i * 3 + 2] = 1; if (po.at) set(i, po.at(i, rnd) || {}); }
    const aP = new T.InstancedBufferAttribute(iPos, 3), aR = new T.InstancedBufferAttribute(iPar, 4), aC = new T.InstancedBufferAttribute(iCol, 3); g.setAttribute("iPos", aP); g.setAttribute("iPar", aR); g.setAttribute("iCol", aC);
    const u = { uTex: { value: puffTex() }, uGain: { value: po.gain ?? 1 }, uDark: { value: po.dark ? 1 : 0 }, uFade: { value: new T.Vector2(...(po.fade || [0.25, 1.3])) }, uTime: { value: 0 }, uSpin: { value: po.spin ?? 0 }, uScale: { value: 1 } };
    const mt = new T.ShaderMaterial({ vertexShader: VS_PUFF, fragmentShader: FS_PUFF, uniforms: u, transparent: true, depthWrite: false, ...(po.dark ? { blending: T.NormalBlending } : ADD) });
    const mesh = new T.Mesh(g, mt); mesh.frustumCulled = false; mesh.renderOrder = po.order ?? (po.dark ? 8 : 7); (po.parent || root).add(mesh);
    mesh.onBeforeRender = () => { u.uTime.value = S.t; };
    return { mesh, n, u, set, commit: () => { aP.needsUpdate = aR.needsUpdate = aC.needsUpdate = true; V.wake(); } };
  };

  /* ---- мананцар: S.nebula({type: "emission"|"reflection"|"dark"|"planetary"|"remnant"|"pillars", r, pos, n, seed, colors: [цөм, дунд, зах], shape: [sx,sy,sz], gain, stars, parent})
         → {g (Group), glow, dust, stars}: дотуур нь нисэж болох эзэлхүүнт үүл (ойртоход хөвсгөр бүр зөөлөн уусна) ---- */
  S.nebula = (no = {}) => {
    const R = no.r || 10, type = no.type || "emission", rnd = rng(no.seed || 31), nz = noise3((no.seed || 31) * 7919), g = new T.Group(); if (no.pos) g.position.set(no.pos[0], no.pos[1], no.pos[2]); (no.parent || root).add(g);
    const N = no.n || (lo ? 260 : 800), sh = no.shape || [1, 0.7, 0.9];
    const PAL = { emission: ["#bfe8e0", "#ff4a5e", "#8a1f3a"], reflection: ["#dbe8ff", "#5f8dff", "#27407f"], dark: ["#5a2a22", "#3a1a1a", "#1a0c0c"], planetary: ["#aef7e8", "#39c9b0", "#ff5a4a"], remnant: ["#ffe2b0", "#ff5a3c", "#4fd1c9"], pillars: ["#ffd9a8", "#c9603a", "#3d5f8f"] };
    const cs = (no.colors || PAL[type] || PAL.emission).map(col), tc = new T.Color(), out = { g };
    const pick = (t) => (t < 0.5 ? tc.copy(cs[0]).lerp(cs[1], t * 2) : tc.copy(cs[1]).lerp(cs[2], (t - 0.5) * 2));
    const sample = () => { // → [x, y, z, t (0 цөм … 1 зах), нягт]
      for (let k = 0; k < 60; k++) {
        let x, y, z, t, d = 1;
        if (type === "planetary") { const a = rnd() * TAU, c = rnd() * 2 - 1, s = Math.sqrt(1 - c * c), rr = 0.5 + 0.22 * Math.abs(gauss(rnd)) + (rnd() < 0.25 ? rnd() * 0.35 : 0); x = s * Math.cos(a) * rr; y = c * rr * 1.15; z = s * Math.sin(a) * rr; t = clamp((rr - 0.45) / 0.5, 0, 1); d = 0.6 + nz(x * 3, y * 3, z * 3) * 0.8; }
        else if (type === "remnant") { const a = rnd() * TAU, c = rnd() * 2 - 1, s = Math.sqrt(1 - c * c), f = nz(s * Math.cos(a) * 4, c * 4, s * Math.sin(a) * 4, 4), ridge = 1 - Math.abs(2 * f - 1); if (ridge < 0.72 && rnd() > 0.12) continue; const rr = 0.78 + 0.16 * f + 0.05 * gauss(rnd); x = s * Math.cos(a) * rr; y = c * rr; z = s * Math.sin(a) * rr; t = rnd(); d = 0.5 + ridge; }
        else if (type === "pillars") { const pi = Math.floor(rnd() * 3), px = [-0.42, 0.0, 0.4][pi], ph = [0.95, 0.7, 0.5][pi], hy = Math.pow(rnd(), 0.8); y = -0.9 + hy * ph * 1.6; const wd = 0.1 * (1.15 - hy * 0.9) + 0.018; x = px + gauss(rnd) * wd + 0.08 * Math.sin(y * 5 + pi); z = gauss(rnd) * wd; t = hy; d = 1; }
        else { x = gauss(rnd) * 0.42; y = gauss(rnd) * 0.42; z = gauss(rnd) * 0.42; const rr = Math.hypot(x, y, z); if (rr > 1.25) continue; const f = nz(x * 2.2 + 5, y * 2.2, z * 2.2, 4); if (f < 0.42 + 0.25 * rnd()) continue; t = clamp(rr / 0.9 + (f - 0.5) * 0.6, 0, 1); d = f * 1.6; }
        return [x * sh[0] * R, y * sh[1] * R, z * sh[2] * R, t, d];
      }
      return [0, 0, 0, 0.5, 0.5];
    };
    if (type === "pillars") {
      out.glow = S.puffs({ n: Math.round(N * 0.35), parent: g, seed: (no.seed || 31) + 1, gain: (no.gain ?? 1) * 0.5, at: (i, r) => ({ p: [gauss(r) * R * 0.7, gauss(r) * R * 0.5 + R * 0.1, -R * 0.7 + gauss(r) * R * 0.2], s: R * (0.4 + r() * 0.5), c: pick(0.35 + r() * 0.65).clone(), a: 0.05 + r() * 0.07 }) });
      out.dust = S.puffs({ n: N, parent: g, dark: true, seed: (no.seed || 31) + 2, at: () => { const p = sample(); return { p, s: R * (0.05 + rnd() * 0.055) * (1.25 - p[3] * 0.55), c: [0.05, 0.03, 0.025], a: 0.55 + rnd() * 0.4 }; } });
      out.rim = S.puffs({ n: Math.round(N * 0.3), parent: g, seed: (no.seed || 31) + 3, gain: (no.gain ?? 1) * 0.9, at: () => { const p = sample(); return { p: [p[0], p[1] + R * 0.06, p[2] + R * 0.05], s: R * (0.03 + rnd() * 0.04), c: pick(rnd() * 0.4).clone(), a: 0.12 + 0.3 * p[3] }; } });
    } else {
      const dk = type === "dark";
      out.glow = S.puffs({ n: dk ? Math.round(N * 0.4) : N, parent: g, seed: (no.seed || 31) + 1, gain: (no.gain ?? 1) * (dk ? 0.4 : 0.8),
        at: () => { const p = sample(); return { p, s: R * (type === "remnant" ? 0.035 + rnd() * 0.06 : type === "planetary" ? 0.12 + rnd() * 0.16 : 0.16 + rnd() * 0.3), c: pick(clamp(p[3] + (rnd() - 0.5) * 0.25, 0, 1)).clone(), a: (dk ? 0.1 : 0.16) * p[4] * (0.5 + rnd()) }; } });
      if (type !== "planetary" && type !== "remnant") out.dust = S.puffs({ n: Math.round(N * (dk ? 0.9 : 0.18)), parent: g, dark: true, seed: (no.seed || 31) + 2,
        at: () => { const p = sample(); const k = dk ? 0.75 : 1; return { p: [p[0] * k + R * 0.1, p[1] * k * 0.8 - R * 0.05, p[2] * k + R * 0.15], s: R * (0.1 + rnd() * 0.2), c: [0.04, 0.025, 0.02], a: (dk ? 0.5 : 0.35) + rnd() * 0.3 }; } });
    }
    const ns = no.stars ?? (lo ? 60 : 160);
    if (ns) { const pos = new Float32Array(ns * 3), pc = new Float32Array(ns * 3), sz = new Float32Array(ns);
      for (let i = 0; i < ns; i++) { pos[i * 3] = gauss(rnd) * R * 0.5 * sh[0]; pos[i * 3 + 1] = gauss(rnd) * R * 0.5 * sh[1]; pos[i * 3 + 2] = gauss(rnd) * R * 0.5 * sh[2]; const c = tempRGB(4000 + Math.pow(rnd(), 2) * 26000), k = 0.6 + Math.pow(rnd(), 4) * 5; pc[i * 3] = c[0] * k; pc[i * 3 + 1] = c[1] * k; pc[i * 3 + 2] = c[2] * k; sz[i] = R * 0.012 * (0.6 + rnd()); }
      out.stars = S.points(pos, pc, sz, { parent: g, gain: 1.2 }); }
    if (type === "planetary") out.core = S.glow([0, 0, 0], { size: R * 0.09, color: "#dff4ff", k: 4, fall: 3, parent: g });
    out.set = (k) => { for (const q of [out.glow, out.rim]) if (q) q.u.uGain.value = k; };
    return out;
  };
  // S.points(pos Float32Array, color Float32Array, size Float32Array | тоо, {parent, gain, clamp: [min, max] px}) — гэрэлтсэн цэгүүд (од, бөөм): хэмжээ нь зайгаар багасна
  S.points = (pos, pc, sz, po = {}) => {
    const n = pos.length / 3, pol = new Float32Array(n * 3), ss = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; pol[i * 3] = Math.hypot(x, z); pol[i * 3 + 1] = Math.atan2(-z, x); pol[i * 3 + 2] = y; ss[i] = typeof sz === "number" ? sz : sz[i]; }
    return discPoints(pol, pc, ss, { ...po, rot: [0, 1, 0] });
  };
  function discPoints(pol, pc, ss, po = {}) {
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(pol.length), 3)); g.setAttribute("aPol", new T.BufferAttribute(pol, 3)); g.setAttribute("color", new T.BufferAttribute(pc, 3)); g.setAttribute("aSize", new T.BufferAttribute(ss, 1));
    const dpr = ren?.getPixelRatio?.() || 1, cl = po.clamp || [1.2, 14], rt = po.rot || [0, 1, 0];
    const u = { uRot: { value: new T.Vector4(rt[0], rt[1], rt[2], 0) }, uPx: { value: 1000 }, uGain: { value: po.gain ?? 1 }, uClamp: { value: new T.Vector3(cl[0] * dpr, cl[1] * dpr, (po.minPx ?? (lo ? 0 : 2.0)) * dpr) }, uFloor: { value: po.floor ?? 0 } };
    const m = new T.Points(g, new T.ShaderMaterial({ vertexShader: VS_DISC, fragmentShader: lo ? FS_DISC0 : FS_DISC, uniforms: u, vertexColors: true, transparent: true, ...ADD, depthWrite: false }));
    m.frustumCulled = false; m.renderOrder = po.order ?? 6; (po.parent || root).add(m); m.onBeforeRender = (r) => { u.uPx.value = F.px * r.getPixelRatio(); };
    return { points: m, u, n: ss.length, setTime: (t) => { u.uRot.value.w = t; V.wake(); } };
  }

  /* ---- галактик: S.galaxy({type: "spiral"|"barred"|"elliptical"|"irregular", r, n, arms: 2, wind: 3.4, bulge: 0.16, thick: 0.035, seed, dust: true, gain, pos, tilt: [x°, z°], parent,
           rot: {v: 1, rc: 0.15 (r-ийн хувь), kep: 0 (0 — хавтгай муруй (харанхуй матери), 1 — Кеплер)}}) → {g, stars: {u, setTime}, setTime(t), setCurve(kep), dust, hii, core}
         Диск нь XZ хавтгайд; setTime(t) — дифференциал эргэлт (өнцөг = ω(r)·t). ---- */
  S.galaxy = (go = {}) => {
    const R = go.r || 10, type = go.type || "spiral", rnd = rng(go.seed || 97), N = go.n || (lo ? 14000 : 60000), arms = go.arms || 2, wind = go.wind ?? 3.4, bf = go.bulge ?? 0.16, th = go.thick ?? 0.035;
    const g = new T.Group(); if (go.pos) g.position.set(go.pos[0], go.pos[1], go.pos[2]); if (go.tilt) { g.rotation.x = (go.tilt[0] || 0) * D2R; g.rotation.z = (go.tilt[1] || 0) * D2R; } (go.parent || root).add(g);
    const pol = new Float32Array(N * 3), pc = new Float32Array(N * 3), ss = new Float32Array(N), warm = [1, 0.82, 0.58], blue = [0.72, 0.82, 1], pink = [1, 0.45, 0.6];
    const clumps = []; for (let i = 0; i < 7; i++) clumps.push([gauss(rnd) * 0.35, gauss(rnd) * 0.12, gauss(rnd) * 0.3, 0.12 + rnd() * 0.2]);
    const armTh = (rr, k) => (k * TAU) / arms + wind * Math.log(1 + rr / (0.12 * R)) + (type === "barred" ? 0.35 : 0);
    for (let i = 0; i < N; i++) {
      let rr, thA, y, c = warm, k = 1;
      if (type === "elliptical") { const x = gauss(rnd) * 0.3, yy = gauss(rnd) * 0.2, z = gauss(rnd) * 0.24, q = Math.pow(rnd(), 1.5) * 1.8 + 0.15; rr = Math.hypot(x, z) * q * R; thA = Math.atan2(z, x); y = yy * q * R; c = [1, 0.84 - rnd() * 0.08, 0.62 - rnd() * 0.1]; k = 0.8; }
      else if (type === "irregular") { const cl = clumps[Math.floor(rnd() * clumps.length)], x = cl[0] + gauss(rnd) * cl[3], yy = cl[1] + gauss(rnd) * cl[3] * 0.5, z = cl[2] + gauss(rnd) * cl[3]; rr = Math.hypot(x, z) * R; thA = Math.atan2(z, x); y = yy * R; c = rnd() < 0.08 ? pink : rnd() < 0.7 ? blue : warm; k = c === pink ? 2.2 : 1; }
      else if (rnd() < bf * 1.6) { const x = gauss(rnd) * (type === "barred" ? 0.2 : 0.075), yy = gauss(rnd) * 0.05, z = gauss(rnd) * 0.07; rr = Math.hypot(x, z) * R; thA = Math.atan2(z, x); y = yy * R; c = warm; k = 1.1; }
      else { rr = Math.min(-Math.log(1 - rnd() * 0.985) * R / 4.4, R * 1.2); const inArm = rnd() < 0.72; thA = inArm ? armTh(rr, Math.floor(rnd() * arms)) + gauss(rnd) * (0.16 + 0.1 * rnd()) : rnd() * TAU; y = gauss(rnd) * th * R * (1 - 0.5 * rr / R);
        if (inArm) { const q = rnd(); c = q < 0.05 ? pink : q < 0.75 ? blue : warm; k = c === pink ? 2.4 : 0.9 + Math.pow(rnd(), 6) * 4; } else { c = warm; k = 0.55; } }
      pol[i * 3] = rr; pol[i * 3 + 1] = thA; pol[i * 3 + 2] = y; const b = k * (0.6 + 0.5 * rnd()); pc[i * 3] = c[0] * b; pc[i * 3 + 1] = c[1] * b; pc[i * 3 + 2] = c[2] * b; ss[i] = R * 0.0045 * (0.6 + Math.pow(rnd(), 3) * 2.6) * (c === pink ? 1.8 : 1);
    }
    const ro = { v: 1, rc: 0.15, kep: 0, ...(go.rot || {}) };
    const stars = discPoints(pol, pc, ss, { parent: g, gain: go.gain ?? (lo ? 0.75 : 0.5), rot: [type === "elliptical" ? 0 : ro.v, ro.rc * R, ro.kep], clamp: [1.1, 10] });
    const out = { g, stars, r: R };
    if (type !== "elliptical" && type !== "irregular" && go.dust !== false) {
      const nd = lo ? 70 : 220;
      out.dust = S.puffs({ n: nd, parent: g, dark: true, seed: (go.seed || 97) + 5, fade: [0.3, 1.5], at: (i, r) => { const rr = (0.12 + 0.75 * Math.pow(r(), 0.8)) * R, a = armTh(rr, Math.floor(r() * arms)) - 0.2 + gauss(r) * 0.05; return { p: [rr * Math.cos(a), gauss(r) * th * R * 0.25, -rr * Math.sin(a)], s: R * (0.035 + r() * 0.05), c: [0.03, 0.02, 0.015], a: 0.35 + r() * 0.3 }; } });
    }
    out.core = S.glow([0, 0, 0], { size: R * (type === "elliptical" ? 0.9 : type === "irregular" ? 0.4 : 0.34), color: type === "irregular" ? "#9fb6ff" : "#ffd9a0", k: type === "elliptical" ? 0.9 : 0.75, fall: type === "elliptical" ? 3.2 : 4, parent: g });
    out.haze = S.glow([0, 0, 0], { size: R * 1.25, color: type === "elliptical" ? "#ffd2a0" : "#8fa6e0", k: 0.1, fall: 2.2, parent: g });
    out.setTime = (t) => stars.setTime(t);
    out.setCurve = (kep) => { stars.u.uRot.value.z = clamp(kep, 0, 1); V.wake(); };
    return out;
  };

  /* ---- бүс, урсгал, чулуу ----
     S.belt({n, rIn, rOut, thick, color, size, seed, v: 1 (өнцөг хурдны масштаб), parent}) → {points, u, setTime(t)} — Кеплерийн эргэлттэй цэгэн бүс (XZ хавтгай)
     S.wind({n, rMin, rMax, speed: 0.15 (мужийн хувь/с), color, size, cone: {dir: [x,y,z], angle °}, parent: биет | Object3D}) → {points, u} — эхээс гадагш урсах бөөмс
     S.rocks({n, at(i, rnd) → {p, s | [sx,sy,sz], rot: [x,y,z]}, color, rough, seed, parent}) → InstancedMesh (нарны гэрэлд) · S.rockGeo(seed, detail) */
  S.belt = (bo = {}) => {
    const N = bo.n || (lo ? 2500 : 9000), rnd = rng(bo.seed || 53), pol = new Float32Array(N * 3), pc = new Float32Array(N * 3), ss = new Float32Array(N), c = col(bo.color || "#a89880"), rIn = bo.rIn || 2, rOut = bo.rOut || 3.3;
    for (let i = 0; i < N; i++) { const rr = rIn + (rOut - rIn) * (0.5 + 0.5 * clamp(gauss(rnd) * 0.38, -1, 1)); pol[i * 3] = rr; pol[i * 3 + 1] = rnd() * TAU; pol[i * 3 + 2] = gauss(rnd) * (bo.thick ?? 0.08) * rr; const k = 0.4 + rnd() * 0.8; pc[i * 3] = c.r * k; pc[i * 3 + 1] = c.g * k; pc[i * 3 + 2] = c.b * k; ss[i] = (bo.size || (rOut - rIn) * 0.004) * (0.5 + Math.pow(rnd(), 4) * 4); }
    return discPoints(pol, pc, ss, { parent: bo.parent, gain: bo.gain ?? 0.9, rot: [bo.v ?? 1, 1, 1], clamp: [1.3, 6], floor: bo.floor ?? 0.6 });
  };
  S.wind = (wo = {}) => {
    const N = wo.n || (lo ? 900 : 3000), rnd = rng(wo.seed || 71), dir = new Float32Array(N * 3), ph = new Float32Array(N * 2), cd = wo.cone ? v1.set(wo.cone.dir[0], wo.cone.dir[1], wo.cone.dir[2]).normalize().clone() : null, ca = wo.cone ? Math.cos((wo.cone.angle || 30) * D2R) : -1;
    for (let i = 0; i < N; i++) { let x, y, z; for (let k = 0; k < 200; k++) { const a = rnd() * TAU, c = rnd() * 2 - 1, s = Math.sqrt(1 - c * c); x = s * Math.cos(a); y = c * (wo.flat ?? 1); z = s * Math.sin(a); const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l; if (!cd || x * cd.x + y * cd.y + z * cd.z >= ca) break; }
      dir[i * 3] = x; dir[i * 3 + 1] = y; dir[i * 3 + 2] = z; ph[i * 2] = rnd(); ph[i * 2 + 1] = (wo.speed ?? 0.15) * (0.7 + 0.6 * rnd()); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute("aDir", new T.BufferAttribute(dir, 3)); g.setAttribute("aPh", new T.BufferAttribute(ph, 2));
    const u = { uTime: { value: 0 }, uRange: { value: new T.Vector2(wo.rMin || 1, wo.rMax || 10) }, uPx: { value: 1000 }, uSize: { value: wo.size || (wo.rMax || 10) * 0.004 }, uCol: { value: col(wo.color || "#ffe9b0") }, uGain: { value: wo.gain ?? 0.8 }, uPs: { value: new T.Vector2(lo ? 1.5 : 2.4, lo ? 6 : 7) } };
    const m = new T.Points(g, new T.ShaderMaterial({ vertexShader: VS_WIND, fragmentShader: lo ? FS_DISC0 : FS_DISC, uniforms: u, transparent: true, ...ADD, depthWrite: false }));
    m.frustumCulled = false; m.renderOrder = 6; (wo.parent?.g || wo.parent || root).add(m); m.onBeforeRender = (r) => { u.uPx.value = F.px * r.getPixelRatio(); u.uTime.value = S.t; };
    return { points: m, u };
  };
  S.rockGeo = (seed = 5, detail = 2) => {
    const g = new T.IcosahedronGeometry(1, detail), p = g.attributes.position, nz = noise3(seed * 131 + 7);
    for (let i = 0; i < p.count; i++) { v1.fromBufferAttribute(p, i).normalize(); const rg = 1 - Math.abs(2 * nz(v1.x * 2.6 + 9, v1.y * 2.6, v1.z * 2.6, 3) - 1), k = 0.62 + 0.55 * nz(v1.x * 1.3 + 3, v1.y * 1.3, v1.z * 1.3, 3) + 0.16 * nz(v1.x * 5, v1.y * 5, v1.z * 5, 3) - 0.14 * rg * rg; p.setXYZ(i, v1.x * k * 1.15, v1.y * k * 0.85, v1.z * k); }
    g.deleteAttribute("uv"); g.deleteAttribute("normal"); const gi = G3.BufferGeometryUtils.mergeVertices(g, 1e-4); gi.computeVertexNormals(); return gi;
  };
  S.rocks = (ro = {}) => {
    const n = ro.n | 0, rnd = rng(ro.seed || 23), geo = ro.geo || S.rockGeo(ro.seed || 23, lo ? 2 : 4);
    const mt = new T.MeshStandardMaterial({ color: col(ro.color || "#7d746a"), roughness: ro.rough ?? 0.95, metalness: 0.02, flatShading: !!ro.flat });
    const im = new T.InstancedMesh(geo, mt, Math.max(1, n)), tcol = new T.Color(), e = new T.Euler(), sv = new T.Vector3(), pv = new T.Vector3();
    for (let i = 0; i < n; i++) { const d = ro.at ? ro.at(i, rnd) : { p: [gauss(rnd), gauss(rnd), gauss(rnd)], s: 0.1 }; const s = d.s ?? 1; pv.set(d.p[0], d.p[1], d.p[2]); if (Array.isArray(s)) sv.set(s[0], s[1], s[2]); else sv.setScalar(s);
      q1.setFromEuler(d.rot ? e.set(d.rot[0], d.rot[1], d.rot[2]) : e.set(rnd() * TAU, rnd() * TAU, rnd() * TAU)); im.setMatrixAt(i, m4.compose(pv, q1, sv)); const cv = 0.7 + 0.5 * rnd(); im.setColorAt(i, tcol.setRGB(cv, cv * (0.94 + 0.08 * rnd()), cv * (0.88 + 0.1 * rnd()))); }
    im.count = n; im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; (ro.parent || root).add(im); return im;
  };

  /* ---- сүүлт од: S.comet({k, n, r (цөмийн радиус), pos, coma: 1 (комын хэмжээ, нэгжээр), tail: 10 (сүүлний урт), comaColor}) → b (биет) + b.update(vel: Vector3 | null), b.activity (0…1)
         Ионы сүүл — нарны эсрэг шулуун, цэнхэр; тоосны сүүл — тойрог замын дагуу хоцорч муруйсан, шаргал. Кадр бүр өөрөө шинэчлэгдэнэ. ---- */
  S.comet = (co = {}) => {
    const b = S.body({ kind: "comet", proc: "rocky", color: "#4a443e", colors: ["#2b2724", "#5a524a", "#1d1a18"], pp: [2.5, 0, 3, 1.4], bump: 0.06, fl: 0.25, prio: 2, ...co });
    const cs = co.coma ?? b.r * 40, tl = co.tail ?? cs * 12, ni = lo ? 26 : 60, nd = lo ? 30 : 70; b.activity = co.activity ?? 1; b.vel = new T.Vector3(0, 0, 1);
    const coma = S.glow(b, { size: cs, color: co.comaColor || "#bff5e6", k: 0.7, fall: 3.2 });
    const ion = S.puffs({ n: ni, seed: 11, gain: 0.5, fade: [0.05, 0.4] }), dust = S.puffs({ n: nd, seed: 12, gain: 0.45, fade: [0.05, 0.4] });
    const ri = rng(301), jit = []; for (let i = 0; i < ni + nd; i++) jit.push([gauss(ri), gauss(ri), gauss(ri), ri()]);
    b.update = (vel) => {
      if (vel) b.vel.copy(vel);
      const a = clamp(b.activity, 0, 1), away = v1.copy(b.pos).sub(sun.pos); if (away.lengthSq() < 1e-20) away.set(1, 0, 0); away.normalize();
      const lag = v2.copy(b.vel); if (lag.lengthSq() > 1e-20) lag.normalize().negate(); const side = v3.copy(lag).addScaledVector(away, -lag.dot(away));
      coma.material.uniforms.uK.value = 0.7 * a; coma.material.uniforms.uSize.value = cs * (0.4 + 0.6 * a);
      for (let i = 0; i < ni; i++) { const s = (i + 0.5) / ni, j = jit[i], w = tl * 0.008 * (0.3 + s * 1.2); ion.set(i, { p: [b.pos.x + away.x * s * tl * a + j[0] * w, b.pos.y + away.y * s * tl * a + j[1] * w, b.pos.z + away.z * s * tl * a + j[2] * w], s: cs * (0.22 + s * 0.5) * (0.5 + 0.5 * a), c: [0.3, 0.55, 1.0], a: 0.6 * a * Math.pow(1 - s, 1.3) }); }
      for (let i = 0; i < nd; i++) { const s = (i + 0.5) / nd, j = jit[ni + i], w = tl * 0.022 * (0.3 + s * 1.6), L = s * tl * 0.75 * a, cv = s * s * tl * 0.38 * a; dust.set(i, { p: [b.pos.x + away.x * L + side.x * cv + j[0] * w, b.pos.y + away.y * L + side.y * cv + j[1] * w, b.pos.z + away.z * L + side.z * cv + j[2] * w], s: cs * (0.3 + s * 1.0) * (0.5 + 0.5 * a), c: [1.0, 0.86, 0.62], a: 0.3 * a * Math.pow(1 - s, 1.1) }); }
      ion.commit(); dust.commit();
    };
    const off = S.onRender(() => b.update(null)); b.coma = coma; b.ion = ion; b.dust = dust;
    const rm = b.remove; b.remove = () => { off(); ion.mesh.parent?.remove(ion.mesh); dust.mesh.parent?.remove(dust.mesh); rm(); };
    return b;
  };

  /* ---- соронзон орон: S.dipole({r (биетийн радиус), L: [2, 3, 4.5, 6.5], lon: 12, color, opacity, parent: биет, tilt: °}) → Group
         Диполийн хүчний шугам r = L·R·cos²λ (биетийн тэнхлэгийн дагуу; tilt — соронзон тэнхлэгийн хазайлт) ---- */
  S.dipole = (dq = {}) => {
    const g = new T.Group(), R = dq.r || 1, Ls = dq.L || [2, 3, 4.5, 6.5], nl = dq.lon || 12, pts = [];
    for (const Lv of Ls) { const lm = Math.acos(Math.sqrt(1 / Lv)), n = 48; for (let j = 0; j < nl; j++) { const a = (j / nl) * TAU; let prev = null;
      for (let i = 0; i <= n; i++) { const la = -lm + (2 * lm * i) / n, rr = Lv * R * Math.cos(la) ** 2, p = [rr * Math.cos(la) * Math.cos(a), rr * Math.sin(la), rr * Math.cos(la) * Math.sin(a)]; if (prev) pts.push(prev, p); prev = p; } } }
    S.line(pts, { color: dq.color || "#6fd0ff", opacity: dq.opacity ?? 0.5, segments: true, parent: g }); if (dq.tilt) g.rotation.z = dq.tilt * D2R;
    (dq.parent?.tiltG || dq.parent || root).add(g); return g;
  };

  /* ---- хар нүх: S.blackHole({k, n, rs (Шварцшильдийн радиус, нэгжээр), pos, disk: false | {in: 3, out: 14} (rs-ээр), hot, cool, spin: 1, tilt: °, gain, sky: 1, ro: 40})
         → b (биет; b.r = 2.6·rs — сүүдрийн радиус) + b.u. hi: гэрлийн замыг нугалсан линз (алхмаар), lo: хар бөмбөрцөг + хавтгай диск + фотоны цагираг.
         Хар нүхний ойролцоох (ro·rs доторх) өөрийн объектыг линзэн зургийн дээр гаргахын тулд material.transparent = true, renderOrder ≥ 50 өгнө.
       S.disk({in, out, hot, cool, spin, gain, opacity, tilt, parent | pos}) — линзгүй аккрецийн/эх гаригийн диск (хавтгай) ---- */
  S.disk = (dk = {}) => {
    const u = { uIn: { value: dk.in || 1.5 }, uOut: { value: dk.out || 6 }, uTime: { value: 0 }, uGain: { value: dk.gain ?? 1.6 }, uHot: { value: col(dk.hot || "#fff1d6") }, uCool: { value: col(dk.cool || "#ff5a1c") }, uSpin: { value: dk.spin ?? 1 }, uOp: { value: dk.opacity ?? 1 } };
    const m = new T.Mesh(new T.RingGeometry(u.uIn.value, u.uOut.value, lo ? 64 : 128, 1), new T.ShaderMaterial({ vertexShader: VS_VIEW, fragmentShader: FS_DISK, uniforms: u, defines: { OCT: lo ? 3 : 4 }, side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.NormalBlending, premultipliedAlpha: true }));
    const g = new T.Group(); m.rotation.x = -Math.PI / 2; g.add(m); if (dk.tilt) g.rotation.z = dk.tilt * D2R; if (dk.pos) g.position.set(dk.pos[0], dk.pos[1], dk.pos[2]); (dk.parent?.g || dk.parent || root).add(g);
    m.renderOrder = dk.order ?? 3; m.onBeforeRender = () => { u.uTime.value = S.t; }; return { g, mesh: m, u };
  };
  S.blackHole = (bo = {}) => {
    const rs = bo.rs || 1, b = baseBody({ kind: "blackhole", prio: 9, color: "#000000", ...bo, r: rs * 2.6 }), dk = bo.disk === false ? null : { in: 3, out: 14, ...(bo.disk || {}) }, Ro = bo.ro || 40;
    const holder = new T.Group(); holder.scale.setScalar(rs); b.tiltG.add(holder); b.rs = rs;
    if (!lo) {
      const u = b.u = { uCam: { value: new T.Vector3() }, uRo: { value: Ro }, uIn: { value: dk ? dk.in : 3 }, uOut: { value: dk ? dk.out : 14 }, uTime: { value: 0 }, uDisk: { value: dk ? 1 : 0 }, uGain: { value: bo.gain ?? 1.5 },
        uSky: { value: blank }, uSkyK: { value: 0 }, uToW: { value: new T.Matrix3() }, uHot: { value: col(bo.hot || "#fff3dc") }, uCool: { value: col(bo.cool || "#ff3d0a") }, uSpin: { value: bo.spin ?? 1 } };
      u.uSky.value = S.tex("milkyway", { onLoad: (tx) => { tx.generateMipmaps = false; tx.minFilter = T.LinearFilter; tx.needsUpdate = true; u.uSkyK.value = (bo.sky ?? 1) * (skyO ? skyO.mw || 0.6 : 0.6); } });
      const mk = (side, dt) => new T.ShaderMaterial({ vertexShader: VS_VIEW, fragmentShader: FS_BH, uniforms: u, defines: { OCT: 3, STEPS: bo.steps || 150, STEPK: "0.1" }, side, transparent: true, depthWrite: false, depthTest: dt });
      const geo = new T.IcosahedronGeometry(Ro, 4), fr = new T.Mesh(geo, mk(T.FrontSide, true)), bk = new T.Mesh(geo, mk(T.BackSide, false)); fr.renderOrder = bk.renderOrder = 20; holder.add(fr, bk);
      const sh = new T.Mesh(sphere, new T.MeshBasicMaterial({ colorWrite: false })); sh.scale.setScalar(2.0); holder.add(sh);
      const inv = new T.Matrix4();
      const upd = (r, sc, c) => { inv.copy(holder.matrixWorld).invert(); u.uCam.value.copy(c.position).applyMatrix4(inv); u.uToW.value.setFromMatrix4(holder.matrixWorld); const e = u.uToW.value.elements; for (let i = 0; i < 9; i++) e[i] /= rs; u.uTime.value = S.t; };
      fr.onBeforeRender = upd; bk.onBeforeRender = upd;
      S.onRender((c) => { const inside = v1.copy(b.pos).add(root.position).distanceTo(c.position) < Ro * rs * 1.001; fr.visible = !inside; bk.visible = inside; });
    } else {
      const sh = new T.Mesh(sphere, new T.MeshBasicMaterial({ color: 0x000000 })); sh.scale.setScalar(2.6); holder.add(sh);
      if (dk) { const d = S.disk({ in: dk.in, out: dk.out, hot: bo.hot, cool: bo.cool, spin: bo.spin, gain: bo.gain ?? 2.2, parent: holder }); b.diskObj = d; }
      const ring = new T.Mesh(new T.RingGeometry(2.6, 2.78, 96, 1), new T.MeshBasicMaterial({ color: col(bo.hot || "#fff3dc").multiplyScalar(1.6), transparent: true, opacity: dk ? 0.9 : 0.25, depthWrite: false, side: T.DoubleSide })); holder.add(ring);
      S.onRender((c) => { ring.quaternion.copy(c.quaternion); b.tiltG.getWorldQuaternion(q1).invert(); ring.quaternion.premultiply(q1); });
    }
    return finishBody(b, { ...bo, glintColor: bo.hot || "#ffb070" }, 8, dk ? 1.5 : 0);
  };

  /* ---- техник (пуужин, хиймэл дагуул, дуран): материал ба энгийн эд анги — S.hw ----
     Материал: S.hw.M.foil (алтлаг дулаан тусгаарлагч) · white (цагаан будаг) · alu · dark (хар нүүрсэн) · steel · nozzle · mirror · glass · gold · panel (нарны зай) · red/blue(hex)
     Эд анги (Mesh/Group буцаана; өөрөө V.root эсвэл бүлэгтээ нэмнэ; тэнхлэг нь Y, суурь y = 0):
       cyl(r, h, mat, {r2, seg, open}) · cone(r, h, mat) · box(w, h, d, mat) · ball(r, mat) · tank(r, h, mat) (бөмбөгөр төгсгөлтэй) · lathe([[r, y], …], mat)
       panel(w, h, {cols, rows}) (нарны зайн хавтан, XY хавтгайд) · dish(r, depth, mat) (параболын антенн, дээш харсан) · truss(len, w, mat) (ферм, Y дагуу)
       nozzle(rThroat, rExit, len, mat) (хонх хэлбэрт хошуу, доош нээлттэй) · hexMirror(r, mat) (зургаан өнцөгт толь, XY) · flame(r, len, {color, core}) (дөл, −Y чиглэлд; .set(k)) */
  const hwM = {}; let panelTx = null, foilTx = null;
  const hwMat = (k, make) => () => hwM[k] || (hwM[k] = make());
  function foilNormal() {
    if (foilTx) return foilTx; const N = 128, cv = document.createElement("canvas"); cv.width = cv.height = N; const cx = cv.getContext("2d"), im = cx.createImageData(N, N), nz = noise3(771);
    const hgt = (x, y) => { const f = nz(x * 5, y * 5, 1.3, 3); return Math.abs(2 * f - 1); };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, e = 1 / N, dx = (hgt(u + e, v) - hgt(u - e, v)) * 3, dy = (hgt(u, v + e) - hgt(u, v - e)) * 3, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4; im.data[i] = (-dx / l * 0.5 + 0.5) * 255; im.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255; im.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[i + 3] = 255; }
    cx.putImageData(im, 0, 0); foilTx = new T.CanvasTexture(cv); foilTx.wrapS = foilTx.wrapT = T.RepeatWrapping; foilTx.repeat.set(3, 3); texs.add(foilTx); return foilTx;
  }
  function panelTex() {
    if (panelTx) return panelTx; const cv = document.createElement("canvas"); cv.width = cv.height = 256; const cx = cv.getContext("2d"); cx.fillStyle = "#0b1433"; cx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const g = cx.createLinearGradient(x * 64, y * 64, x * 64 + 64, y * 64 + 64); g.addColorStop(0, "#16307a"); g.addColorStop(1, "#0d1c4d"); cx.fillStyle = g; cx.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); cx.strokeStyle = "rgba(190,205,235,.35)"; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(x * 64 + 22, y * 64 + 2); cx.lineTo(x * 64 + 22, y * 64 + 62); cx.moveTo(x * 64 + 42, y * 64 + 2); cx.lineTo(x * 64 + 42, y * 64 + 62); cx.stroke(); }
    panelTx = new T.CanvasTexture(cv); panelTx.colorSpace = T.SRGBColorSpace; panelTx.wrapS = panelTx.wrapT = T.RepeatWrapping; texs.add(panelTx); return panelTx;
  }
  const hwMesh = (g, m) => new T.Mesh(g, m || S.hw.M.white);
  // Сансрын хөлгийн будаг: хагас гялгар (clearcoat 0.3, барзгар лак) — толин гялбаа нь хавтгай нүүрийг hi-д цав цагаан болгодоггүй; металлын хувь бага тул сүүдэрт хар болохгүй
  const hwPaint = (hex, rough = 0.5) => { const m = V.M.paint(hex, { rough, metal: 0.12, clear: 0.3 }); if (!m.userData.sgs) { m.userData.sgs = 1; m.clearcoatRoughness = 0.34; m.envMapIntensity = 0.9; } return m; };
  S.hw = {
    M: Object.defineProperties({}, {
      foil: { get: hwMat("foil", () => new T.MeshStandardMaterial({ color: col("#c9963a"), metalness: 1, roughness: 0.32, normalMap: foilNormal(), normalScale: new T.Vector2(0.4, 0.4) })) },
      silver: { get: hwMat("silver", () => new T.MeshStandardMaterial({ color: col("#cfd3d8"), metalness: 1, roughness: 0.3, normalMap: foilNormal(), normalScale: new T.Vector2(0.7, 0.7) })) },
      white: { get: hwMat("white", () => hwPaint("#eef0f2", 0.55)) }, alu: { get: hwMat("alu", () => V.M.alu()) }, steel: { get: hwMat("steel", () => V.M.steel()) },
      dark: { get: hwMat("dark", () => V.M.plastic("#17191d", 0.6)) }, nozzle: { get: hwMat("nozzle", () => V.M.metal("#4a4038", 0.45)) }, mirror: { get: hwMat("mirror", () => V.M.chrome()) },
      gold: { get: hwMat("gold", () => V.M.metal("#e0b04a", 0.18)) }, glass: { get: hwMat("glass", () => V.M.glass({ tint: "#9fc4e8", opacity: 0.35 })) },
      panel: { get: hwMat("panel", () => new T.MeshStandardMaterial({ map: panelTex(), metalness: 0.6, roughness: 0.28, side: T.DoubleSide })) },
    }),
    paint: (hex, rough = 0.5) => hwPaint(hex, rough),
    cyl: (r, h, m, c = {}) => { const g = new T.CylinderGeometry(c.r2 ?? r, r, h, c.seg || 40, 1, !!c.open); g.translate(0, h / 2, 0); const ms = hwMesh(g, m); if (c.open) ms.material = ms.material.clone(), ms.material.side = T.DoubleSide; return ms; },
    cone: (r, h, m, c = {}) => { const g = new T.ConeGeometry(r, h, c.seg || 40); g.translate(0, h / 2, 0); return hwMesh(g, m); },
    box: (w, h, d, m) => { const g = new T.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); return hwMesh(g, m); },
    ball: (r, m) => hwMesh(new T.SphereGeometry(r, 40, 24), m),
    tank: (r, h, m) => { const g = new T.CapsuleGeometry(r, Math.max(0.001, h - 2 * r), 12, 40); g.translate(0, h / 2, 0); return hwMesh(g, m); },
    lathe: (prof, m, seg = 48) => { const ms = hwMesh(new T.LatheGeometry(prof.map((p) => new T.Vector2(p[0], p[1])), seg), m); ms.material = ms.material.clone(); ms.material.side = T.DoubleSide; return ms; },
    panel: (w, h, c = {}) => { const g = new T.BoxGeometry(w, h, Math.min(w, h) * 0.02), m = S.hw.M.panel.clone(); m.map = panelTex().clone(); m.map.repeat.set(c.cols || Math.max(1, Math.round(w / h * 2)), c.rows || 2); m.map.needsUpdate = true; texs.add(m.map);
      const bk = S.hw.M.white; return new T.Mesh(g, [bk, bk, bk, bk, m, bk]); },
    dish: (r, depth, m) => { const pr = []; for (let i = 0; i <= 16; i++) { const x = (i / 16) * r; pr.push([x, depth * (x / r) ** 2]); } return S.hw.lathe(pr, m || S.hw.M.white); },
    truss: (len, w, m, bays) => { const gs = [], n = bays || Math.max(2, Math.round(len / w)), t = w * 0.045, rod = (a, b) => { const d = v2.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), g = new T.CylinderGeometry(t, t, l, 6); g.translate(0, l / 2, 0); q1.setFromUnitVectors(Y, d.normalize()); g.applyQuaternion(q1); g.translate(a[0], a[1], a[2]); gs.push(g); };
      const c = [[-w / 2, -w / 2], [w / 2, -w / 2], [w / 2, w / 2], [-w / 2, w / 2]]; for (const [x, z] of c) rod([x, 0, z], [x, len, z]);
      for (let i = 0; i <= n; i++) { const y = (i / n) * len; for (let k = 0; k < 4; k++) { const a = c[k], b = c[(k + 1) % 4]; rod([a[0], y, a[1]], [b[0], y, b[1]]); if (i < n) rod([a[0], y, a[1]], [b[0], y + len / n, b[1]]); } }
      return hwMesh(V.merge(gs), m || S.hw.M.alu); },
    nozzle: (rt, re, len, m) => { const pr = []; for (let i = 0; i <= 14; i++) { const s = i / 14; pr.push([rt + (re - rt) * Math.pow(s, 0.6), -s * len]); } return S.hw.lathe(pr, m || S.hw.M.nozzle); },
    hexMirror: (r, m) => { const g = new T.CylinderGeometry(r, r, r * 0.06, 6); g.rotateX(Math.PI / 2); return hwMesh(g, m || S.hw.M.gold); },
    flame: (r, len, c = {}) => { const g = new T.ConeGeometry(r, len, 24, 8, true); g.translate(0, -len / 2, 0); g.rotateX(Math.PI); g.translate(0, -len, 0);
      const u = { uCol: { value: col(c.color || "#ff9a3c") }, uCore: { value: col(c.core || "#e8f4ff") }, uTime: { value: 0 }, uK: { value: c.k ?? 2.2 } };
      const ms = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: VS_VIEW, fragmentShader: FS_FLAME, uniforms: u, defines: { OCT: 3 }, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
      ms.onBeforeRender = () => { u.uTime.value = S.t; }; ms.userData.noShadow = true; ms.set = (k) => { u.uK.value = (c.k ?? 2.2) * k; ms.visible = k > 0.01; V.wake(); }; return ms; },
  };

  /* ---- Нарны аймаг: S.system({bodies: [түлхүүрүүд] (анхдагч 8 гариг), moons: true | {earth: ["moon"], …}, dwarfs: false, orbits: true, sun: true (од),
                                 scale: "true" | "schematic", sizeX: 1 (бодит масштабт биеийг хэд дахин томруулах), auto: true (S.clock-оор өөрөө шинэчлэгдэнэ), spin: true})
       Нэгж: 1 = 1 сая км (S.unit = 1e9). → sys: {b: {түлхүүр: биет}, sun, orbits: {түлхүүр: orbit}, update(jd), setScale({mode, sizeX}), mode, real(key) → нар төвт зай (а.н.), AU}
       scale "schematic": зай ∝ d^0.45, хэмжээ ∝ r^0.45 — бүх гариг нэг дор харагдах сургалтын бүдүүвч (HUD зайг нуудаг: S.unit = 0). ---- */
  S.system = (so = {}) => {
    const AUu = C.AU / 1e9, keys = (so.bodies || PLANETS).slice(); if (so.dwarfs) for (const k of DWARFS) if (!keys.includes(k)) keys.push(k);
    const MOONS = so.moons === true ? { earth: ["moon"], mars: ["phobos", "deimos"], jupiter: ["io", "europa", "ganymede", "callisto"], saturn: ["mimas", "enceladus", "tethys", "dione", "rhea", "titan", "iapetus"], uranus: ["miranda", "ariel", "umbriel", "titania", "oberon"], neptune: ["triton"], pluto: ["charon"] } : so.moons || {};
    const sys = { b: {}, orbits: {}, mode: so.scale === "schematic" ? "schematic" : "true", sizeX: so.sizeX || 1, AU: AUu, jd: clock.jd, el: {}, E: {}, moonsOf: {}, keys };
    const sch = () => sys.mode === "schematic";
    const mapD = (au) => (sch() ? 40 * Math.pow(Math.max(au, 1e-9), 0.45) : au * AUu);            // нар төвт зай → нэгж
    const mapR = (km, isSun) => (sch() ? (isSun ? 12 : 2.8 * Math.pow(km / 6371, 0.45)) : (km / 1e6) * (isSun ? Math.min(sys.sizeX, so.sunMaxX ?? 30) : sys.sizeX));
    if (so.sun !== false) sys.sun = sys.b.sun = S.star({ k: "sun", n: "Нар", r: mapR(B.sun.r, true), temp: 5772, spots: so.spots ?? 0.5, pole: eq2three(POLE.sun[0] * D2R, POLE.sun[1] * D2R), data: B.sun, ...(so.sunOpts || {}) });
    for (const k of keys) { sys.b[k] = S.planet(k, { r: mapR(B[k].r), ...(so.opts?.[k] || {}) });
      sys.moonsOf[k] = (MOONS[k] || []).map((mk) => { const m = sys.b[mk] = S.planet(mk, { r: mapR(B[mk].r), parent: sys.b[k], ...(so.opts?.[mk] || {}) }); m.phase = hashStr(mk) * TAU; return m; }); }
    for (const k of keys) { const b = sys.b[k]; for (const m of sys.moonsOf[k]) { b.occ.push(m); m.occ.push(b); } }
    const posOf = (k, E) => { const el = sys.el[k], p = orbitPoint(el, E), d = Math.hypot(p[0], p[1], p[2]), s = mapD(d) / (d || 1); return [p[0] * s, p[2] * s, -p[1] * s]; };
    if (so.orbits !== false) for (const k of keys) { sys.el[k] = elementsAt(k, clock.jd); sys.E[k] = 0; sys.orbits[k] = S.orbit({ at: (u) => posOf(k, u * TAU), anchor: () => sys.E[k] / TAU, color: so.orbitColor || sys.b[k].color.clone().lerp(new T.Color("#8fa8d0"), 0.55), opacity: so.orbitOpacity ?? 0.55, n: lo ? 180 : 320 }); }
    const ax = new T.Vector3(), ay = new T.Vector3(), pole = new T.Vector3();
    sys.moonPos = (m, jd, out) => { // дагуулын байрлал (эх гаригийн экваторын хавтгайд дугуй тойрог; Сар — хялбар онолоор)
      const pb = m.parent, d = m.data;
      if (m.k === "moon") { const g = moonGeo(jd), dist = Math.hypot(g[0], g[1], g[2]), s = (sch() ? pb.r * 2.6 : (dist / 1e6) * (so.moonDistX || 1)) / dist; return out.set(g[0] * s, g[2] * s, -g[1] * s).add(pb.pos); }
      pole.set(0, 1, 0).applyQuaternion(pb.tiltG.quaternion); ax.set(1, 0, 0).applyQuaternion(pb.tiltG.quaternion); ay.crossVectors(ax, pole);
      const idx = sys.moonsOf[pb.k].indexOf(m), rr = sch() ? pb.r * (1.7 + 0.6 * idx) + (pb.rExt ? pb.rExt - pb.r : 0) : Math.max((d.a / 1e6) * (so.moonDistX || 1), pb.r * 1.15 + m.r), a = m.phase + (TAU * (jd - C.J2000)) / d.per;
      return out.copy(ax).multiplyScalar(Math.cos(a) * rr).addScaledVector(ay, -Math.sin(a) * rr).add(pb.pos);
    };
    sys.update = (jd) => {
      sys.jd = jd;
      for (const k of keys) { const el = sys.el[k] = elementsAt(k, jd), E = sys.E[k] = keplerE(el.M, el.e), b = sys.b[k], p = posOf(k, E); b.pos.set(p[0], p[1], p[2]);
        if (so.spin !== false) b.spin(k === "earth" ? gmst(jd) : B[k].rot ? (((jd - C.J2000) * 24) / B[k].rot % 1) * TAU : 0); }
      for (const k of keys) for (const m of sys.moonsOf[k]) { sys.moonPos(m, jd, m.pos); if (so.spin !== false) { v1.copy(m.parent.pos).sub(m.pos); m.spin(Math.atan2(-v1.z, v1.x)); } } // түгжигдсэн эргэлт: 0° уртраг гариг руугаа
      if (sys.sun && so.spin !== false) sys.sun.spin((((jd - C.J2000) * 24) / B.sun.rot % 1) * TAU);
      V.wake();
    };
    for (const k of keys) for (const m of sys.moonsOf[k]) if (so.moonOrbits !== false && so.orbits !== false) { const tmp = new T.Vector3();
      sys.orbits[m.k] = S.orbit({ n: 96, color: "#7f8da6", opacity: 0.35, trail: 0.6, anchor: () => (sys.jd - C.J2000) / Math.abs(m.data.per), at: (u) => sys.moonPos(m, C.J2000 + u * Math.abs(m.data.per), tmp).clone() }); }
    sys.setScale = (sc = {}) => {
      if (sc.mode) sys.mode = sc.mode === "schematic" ? "schematic" : "true"; if (sc.sizeX) sys.sizeX = sc.sizeX;
      if (sys.sun) sys.sun.setR(mapR(B.sun.r, true)); for (const k of Object.keys(sys.b)) if (k !== "sun") sys.b[k].setR(mapR(B[k].r));
      S.unit = sch() ? 0 : 1e9; sys.update(sys.jd); for (const k of Object.keys(sys.orbits)) sys.orbits[k].update(true);
    };
    sys.real = (k) => { const el = sys.el[k] || elementsAt(k, sys.jd); return el ? el.a * (1 - el.e * Math.cos(sys.E[k] ?? 0)) : 0; };
    S.unit = sch() ? 0 : 1e9; sys.update(clock.jd);
    if (so.auto !== false) S.anim(() => { if (clock.jd !== sys.jd) sys.update(clock.jd); });
    return sys;
  };

  /* ---- төлөв, цэвэрлэгээ ---- */
  // S.snap(cam) → {jd, rate, paused, f, c?};  S.load(s) — хамтрагчийн цаг (ба cam: true бол камер) сэргээнэ
  S.snap = (camToo) => {
    const s = { jd: clock.jd, rate: clock.rate, paused: clock.paused };
    if (camToo) { const p = cc.getPosition(v1), t = cc.getTarget(v2); s.f = nav.focus && !nav.focus.virtual ? nav.focus.k : ""; s.c = [p.x, p.y, p.z, t.x, t.y, t.z]; }
    return s;
  };
  S.load = (s) => {
    if (!s || typeof s !== "object") return; if (Number.isFinite(s.jd)) clock.jd = s.jd; if (Number.isFinite(s.rate)) clock.rate = s.rate; clock.paused = !!s.paused;
    if (Array.isArray(s.c) && s.c.length === 6 && s.c.every(Number.isFinite)) S.view({ focus: s.f || null, pos: s.c.slice(0, 3), target: s.c.slice(3) }, 0, true);
    V.wake();
  };
  S.dispose = () => {
    if (S.dead) return; S.dead = true;
    for (const f of offs) { try { f(); } catch {} } if (CUR.S === S) CUR.S = null;
    homeBtn?.removeEventListener("click", onHome);
    for (const t of texs) { try { t.dispose(); } catch {} } texs.clear(); puffTx = panelTx = foilTx = grainTx = null;
    try { blank.dispose(); sphere.dispose(); quad.dispose(); glintGeo.dispose(); } catch {}
    anims.length = 0; hooks.length = 0; orbits.length = 0; S.bodies.length = 0; S.targets.length = 0;
    try { V.dispose(); } catch {}
  };
  // эхний харагдац: анхдагчаар эхийн ойролцоо
  cc.setLookAt(0, 2, 8, 0, 0, 0, false); V.fly({ pos: [0, 2, 8], target: [0, 0, 0] }, 0); nav.home = { pos: [0, 2, 8], target: [0, 0, 0], focus: null };
  syncHud();
  CUR.S = S; // SGSpace.cur — сүүлд үүссэн үзэгдэл (консолоос шалгахад)
  // биетүүдийг алсаас ойр руу эрэмбэлж зурна (гүний нарийвчлал хүрэхгүй алсын зайд ч зөв давхцана)
  S.onRender(() => {
    const arr = S.bodies.slice().sort((a, b) => b.dist - a.dist);
    for (let i = 0; i < arr.length; i++) { const b = arr[i], o0 = (i + 1) * 10; if (b.mesh) b.mesh.renderOrder = o0; if (b.shell) b.shell.renderOrder = o0 + 2; if (b.ring) b.ring.renderOrder = o0 + 3; if (b.corona) b.corona.renderOrder = o0 + 4; if (b.glint) b.glint.renderOrder = o0 + 5; }
  });
  return S;
}

/* ======================= лабораторийн боодол =======================
   SGSpace.lab(X, {title, scene: {…SGSpace.scene-ийн opts}}, (S, X) => def) → lab.js-ийн туршилтын инстанс
   def — гэрээний талбарууд (goal, kit, theory, safety, steps, params, actions, chart, cols, reset, onParam, onAction, tick, read, busy, snap, load, dispose).
   Боодол нь: 3D-г үүсгэнэ, tick-д S.tick(dt)-г дуудна, snap/load-д цаг (S.clock)-ийг хавсаргана, dispose-д бүгдийг цэвэрлэнэ.
   3D сан ачаалагдаагүй/алдаа гарвал самбар (зорилго, онол) хэвээр ажиллах хоосон инстанс буцаана. */
function lab(X, meta, make) {
  let S = null, def = null;
  try { S = scene(X, { title: meta.title, ...(meta.scene || {}) }); def = make(S, X) || {}; }
  catch (err) { console.error(err); try { S?.dispose(); } catch {} return { title: meta.title, goal: meta.goal || "3D үзүүлэгч ачаалагдсангүй — хуудсаа дахин ачаална уу.", persp: true, read: () => [], dispose() {} }; }
  const inst = { persp: true, chart: null, ...def, title: def.title || meta.title };
  inst.tick = (dt, t) => { S.tick(dt); def.tick?.(dt, t); };
  inst.snap = () => ({ s: S.snap(false), k: def.snap ? def.snap() : null });
  inst.load = (s) => { if (!s || typeof s !== "object") return; if (s.s && def.syncClock !== false) S.load(s.s); if (def.load && s.k != null) def.load(s.k); S.V.wake(); };
  inst.dispose = () => { try { def.dispose?.(); } catch (err) { console.error(err); } S.dispose(); };
  return inst;
}


/* ======================= үзүүлэн (хөгжүүлэлт) =======================
   /lab?labdev&spkdemo=<нэр>#solarsys-1/0 — kit-ийн үүсгэгч бүрийн амьд жишээ (lab-sim-ssy.js дуудна). Нэрс: SGSpace.demos-ийн түлхүүрүүд. */
const demos = {
  planets: (S) => { S.setSun({ pos: [-400, 120, 300], r: 4 }); const ks = ["mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune", "moon", "io", "europa", "titan", "pluto"]; let x = 0;
    ks.forEach((k) => { const r = Math.pow(SGSpace.B[k].r / 6371, 0.4); x += r + 0.5; S.planet(k, { r, pos: [x, 0, 0] }); x += r; }); S.view({ pos: [x * 0.5, x * 0.12, x * 0.62], target: [x * 0.5, 0, 0] }); },
  procs: (S) => { S.setSun({ pos: [-300, 150, 400], r: 4 }); const ps = [["rocky", "#9a8f84"], ["gas", "#c9a57c"], ["ice", "#dfe8f0"], ["lava", "#3a2a18"], ["terra", "#3f6fb5"], ["haze", "#e0b060"]];
    ps.forEach((p, i) => S.body({ k: "p" + i, n: p[0], r: 1, pos: [i * 2.6, 0, 0], proc: p[0], color: p[1], atm: p[0] === "terra" ? ["#5b9bff", 1, 0.025] : null, rings: i === 1 ? { inner: 1.3, outer: 2.2 } : null, tilt: i === 1 ? 20 : 0 })); S.view({ pos: [6.5, 2, 11], target: [6.5, 0, 0] }); },
  star: (S) => { S.star({ k: "s", n: "Од", r: 1, temp: 5772 }); S.star({ k: "s2", n: "Улаан одой", r: 0.4, temp: 3200, pos: [4, 0, 0], light: false }); S.star({ k: "s3", n: "Цэнхэр аварга", r: 1.6, temp: 22000, pos: [-5, 0, 0], light: false, spots: 0 }); S.view({ pos: [0, 1, 12], target: [0, 0, 0] }); },
  nebula: (S) => { ["emission", "reflection", "dark", "planetary", "remnant", "pillars"].forEach((t, i) => { S.nebula({ type: t, r: 10, pos: [(i % 3 - 1) * 30, (i < 3 ? 1 : -1) * 14, 0], seed: 31 + i }); S.target({ n: t, pos: [(i % 3 - 1) * 30, (i < 3 ? 1 : -1) * 14, 0], r: 8 }); }); S.view({ pos: [0, 0, 95], target: [0, 0, 0] }); },
  galaxy: (S) => { const a = S.galaxy({ type: "spiral", r: 10, tilt: [25, 10] }), b = S.galaxy({ type: "barred", r: 8, pos: [26, 3, -6], tilt: [60, 0], seed: 5 }), c = S.galaxy({ type: "elliptical", r: 7, pos: [-24, -2, -4], seed: 9 }), d = S.galaxy({ type: "irregular", r: 5, pos: [-8, 14, -10], seed: 12 });
    S.anim((dt, t) => { a.setTime(t * 0.3); b.setTime(t * 0.3); }); S.target({ n: "Спираль", pos: [0, 0, 0], r: 9 }); S.target({ n: "Хөндлөвчтэй", pos: [26, 3, -6], r: 7 }); S.target({ n: "Эллипс", pos: [-24, -2, -4], r: 6 }); S.target({ n: "Жигд бус", pos: [-8, 14, -10], r: 4 }); S.view({ pos: [0, 18, 52], target: [0, 2, 0] }); },
  blackhole: (S) => { S.blackHole({ k: "bh", n: "Хар нүх", rs: 1, tilt: 8 }); S.view({ pos: [0, 2.2, 26], target: [0, 0, 0] }); },
  comet: (S) => { S.star({ k: "s", n: "Нар", r: 3, pos: [-60, 0, 0] }); const c = S.comet({ k: "c", n: "Сүүлт од", r: 0.05, pos: [0, 0, 0], coma: 2, tail: 26 }); c.vel.set(0.3, 0, 1); S.belt({ n: 3000, rIn: 30, rOut: 44, parent: S.bodies[0].g }); S.wind({ parent: S.bodies[0], rMin: 4, rMax: 50, n: 1500 }); S.view({ pos: [8, 6, 30], target: [6, 0, 0] }); },
  hw: (S) => { const R = S.V.root, h = S.hw, g = new S.T.Group(); R.add(g);
    const bus = h.box(1.6, 2, 1.6, h.M.foil); g.add(bus); const p1 = h.panel(5, 1.6); p1.position.set(3.6, 1, 0); const p2 = h.panel(5, 1.6); p2.position.set(-3.6, 1, 0); g.add(p1, p2);
    const d = h.dish(1.1, 0.35); d.position.y = 2.1; g.add(d); const t = h.truss(3, 0.4); t.rotation.z = Math.PI / 2; t.position.set(-0.8, 1, 0); g.add(t);
    const rk = new S.T.Group(); rk.position.set(0, 0, 6); const body = h.cyl(0.6, 5, h.M.white); const nose = h.cone(0.6, 1.4, h.M.white); nose.position.y = 5; const nz = h.nozzle(0.2, 0.5, 0.8); const fl = h.flame(0.45, 4); rk.add(body, nose, nz, fl); g.add(rk);
    S.planet("earth", { r: 6371, pos: [0, -6371 - 400, 0], nav: false, label: false }); S.view({ pos: [9, 4, 12], target: [0, 1.5, 2] }); },
  sky: (S) => { S.sky.constellations(true); S.view({ pos: [0, 0, 1], target: [0, 0.3, 0] }); },
  rocks: (S) => { S.setSun({ pos: [-500, 200, 100], r: 5 }); S.rocks({ n: 400, at: (i, r) => ({ p: [gauss(r) * 20, gauss(r) * 3, gauss(r) * 20], s: 0.2 + Math.pow(r(), 3) * 1.5 }) }); S.planet("ceres", { r: 6, pos: [0, 0, -40] }); S.view({ pos: [0, 4, 26], target: [0, 0, 0] }); },
};
function demo(X, name) {
  const hwd = name === "hw";
  return lab(X, { title: "Kit үзүүлэн: " + name, scene: { unit: hwd ? 1 : name === "galaxy" ? 3e19 : name === "nebula" ? 1e16 : 1e7, hardware: hwd, sky: { mw: 0.6 } } }, (S) => { (demos[name] || demos.planets)(S); return { goal: "Сансрын kit-ийн үүсгэгчийн үзүүлэн.", read: () => [["Горим", S.nav.mode], ["Чанар", S.q]] }; });
}

// Үзүүлэн (demos) нь зөвхөн хөгжүүлэлтийн горимд (?labdev → window.SGLabDev) нээгдэнэ: энгийн хэрэглэгч localStorage.spkdemo тавьсан ч хоосон жагсаалт авна
window.SGSpace = { get cur() { return CUR.S; }, GLSL: { NOISE: GL_NOISE, END: GL_END, VIEW_VS: VS_VIEW, EQUV: GL_EQUV, BILL_VS: VS_BILL, DISP: GL_DISP }, scene, lab, demo, get demos() { return window.SGLabDev ? demos : {}; }, C, B, EL, PLANETS, DWARFS, STARS, SPEC, EXO, CONST, fmt, rng, gauss, clamp, lerp, sstep, esc, TAU, D2R, R2D,
  keplerE, elementsAt, orbitPoint, orbitXYZ, helio, moonGeo, jdOf, jdNow, jdDate, gmst, eq2three, ecl2three, tempRGB, bv2T, starData, loadImg };
})();
