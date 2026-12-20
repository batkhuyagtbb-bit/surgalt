/* surgalt.mn — лабораторийн хөдөлгүүр «mtron»: мехатроникийн систем (их сургуулийн «Мехатроник» хөтөлбөр, эхний давалгаа).
   sys    — шугаман тэнхлэгийн механик зохиомж: бөмбөлөгт шураг / AT10 шүдэт тууз, AC серво мотор ба планетар редуктор сонгох;
            шилжүүлсэн инерци J = m(p/2π)² + J_шураг, инерцийн харьцаа, трапец профилийн M_оргил, M_RMS, n_max, шургийн критик эргэлт ба DN,
            туузны шүдний хүч, нягтрал p/(i·4N), завсар, хөшүүн чанар → хувийн давтамж, үлдэгдэл чичиргээ ба тогтох хугацаа (серво тааруулалт биш)
   delta  — дельта (параллель) робот: хаалттай хэлбэрийн IK, FK (3 бөмбөрцгийн огтлолцол), ажлын бүс, 25–305–25 сорил, туузны мөрдөлт
            (камер + энкодер, уулзах цэгийн давталтат тооцоо), мөрдөлтийн цонх, хайрцаглах хэв, мөчлөг/мин, алдсан хувь
   sfc    — 4 байрлалт эргэдэг ширээт станцын GRAFCET (IEC 60848) засварлагч: алхам, шилжилт, N/S/R үйлдэл, зэрэгцээ ба сонгох салаа,
            хувьслын 5 дүрэм (тогтвортой байдал хайх / скан бүрд нэг алхам), горим (авто, нэг мөчлөг, гар), аваарын зогсолт ба албадлага,
            мөргөлдөөн илрүүлэх, автомат шалгалтын сценари
   fusion — мэдрэгчийн дохио боловсруулалт: квадратур энкодерын төлөвийн машин (×1, ×2, ×4, хуурамч шилжилт), ачааллын эсийн гүүр мВ/В →
            хэмжих өсгөгч → ADC (LSB, ханалт), Найквист ба алиасинг, RC шүүлтүүр; IMU: гироскопын дрифт, акселерометрийн шуугиан,
            комплементар шүүлтүүр θ = α(θ + ω·dt) + (1 − α)·θ_acc
   hyd    — цахилгаан гидравлик хавчих → өрөмдөх дараалал: дарааллын хавхлага эсвэл даралтын реле + реле схем, буцах хавхлага, даралт бууруулагч,
            регенератив холболт (v = Q/A_шток), насосны урсгалыг хамгийн бага даралтын замаар хуваарилах, шахагдлын p(t), мөчлөгийн диаграмм, ISO 1219
   pneu   — цэвэр пневматик логик: дараалал, каскадын бүлэглэлийн дүрэм, хоолойн жагсаалт (netlist), 5/2 санах хуваарилагч, булт төгсгөлийн хавхлага
            (нэг чиглэлийн бултай), ЭСВЭЛ/БА хавхлага, хугацааны хавхлага, дохионы давхцал (гацаа) илрүүлэх, шилжилт–алхмын диаграмм
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Загвар бүр тогтмол дэд алхамтай (dt ≤ 0.05), санамсаргүй тоо зөвхөн seed-тэй
   mulberry32. Кадр бүрд геометр, материал үүсгэхгүй; канвас, DOM-ыг өөрчлөгдсөн үед, ≤ 10 Гц давтамжтай шинэчилнэ. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, GW = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const basic = (X, hex, op) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: op != null, opacity: op ?? 1, depthWrite: op == null, side: T.DoubleSide, toneMapped: false });
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
// seed-тэй санамсаргүй тоо (mulberry32) ба Гауссын шуугиан — хамтрагчид ижил дараалал авна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
// ямар нэг объектыг (геометр, өөрийн материал, текстуртай нь) салгаж устгах
function kill(o) { if (!o) return; o.parent?.remove(o); o.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) if (!mm.userData?.shared) { mm.map?.dispose?.(); mm.dispose?.(); } }); }
/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px) => `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function poly(c, pts, col, lw = 2.5, dash) { c.strokeStyle = col; c.lineWidth = lw; if (dash) c.setLineDash(dash); c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); if (dash) c.setLineDash([]); }
function arrow(c, x0, y0, x1, y1, col, lw = 2.5) { poly(c, [[x0, y0], [x1, y1]], col, lw); const a = Math.atan2(y1 - y0, x1 - x0), h = 9; c.fillStyle = col; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - h * Math.cos(a - 0.4), y1 - h * Math.sin(a - 0.4)); c.lineTo(x1 - h * Math.cos(a + 0.4), y1 - h * Math.sin(a + 0.4)); c.closePath(); c.fill(); }
/* ---------- 3D туслах ---------- */
function inst(X, geo, m, list, cols, parent) {
  const im = new T.InstancedMesh(geo, m, list.length), o = new T.Object3D();
  list.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(q[6] || 0, q[7] || 0, q[8] || 0); o.scale.set(q[3] ?? 1, q[4] ?? 1, q[5] ?? 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (cols) im.setColorAt(i, X.col(cols[i % cols.length])); });
  im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; (parent || X.g).add(im); return im;
}
const at = (m, x = 0, y = 0, z = 0) => (m.position.set(x, y, z), m);
// x тэнхлэгийн дагуух цилиндр: суурь нь байрлал дээр, −x тийш len урттай
const cylX = (X, r, len, c, o = {}) => { const m = X.cyl(r, r, len, c, o); m.rotation.z = Math.PI / 2; return m; };
// z тэнхлэгийн дагуух цилиндр: z = 0-ээс +z тийш len урттай
const cylZ = (X, r, len, c, o = {}) => { const m = X.cyl(r, r, len, c, o); m.rotation.x = Math.PI / 2; return m; };
function tubeM(pts, r, m, seg = 40) { return new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2]))), seg, r, 7, false), m); }
function uiMount(X, html, bind, st) { const box = X.ui(html); if (box && st.box !== box) { st.box = box; bind(box); } return box; }
// хоёр цэгийн хооронд саваа (төвлөрсөн нэгж цилиндр, кадр бүрд шинэ объектгүй)
const _ra = new T.Vector3(), _UP = new T.Vector3(0, 1, 0);
function rodTo(m, ax, ay, az, bx, by, bz, r) { _ra.set(bx - ax, by - ay, bz - az); const l = _ra.length() || 1e-6; m.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); m.quaternion.setFromUnitVectors(_UP, _ra.multiplyScalar(1 / l)); m.scale.set(r, l, r); }
// манометр (зүүтэй): {g, set(v)}
function gauge(X, o = {}) {
  const r = o.r || 0.3, lo = o.min ?? 0, hi = o.max ?? 10, st = o.step || (hi - lo) / 5, g = new T.Group();
  const body = X.cyl(r, r, 0.12, o.body || "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const [cv, c] = canvas(256, 256); c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const ang = (v) => (-135 + 270 * (v - lo) / (hi - lo)) * D2R;
  if (o.red != null) { c.strokeStyle = "#ef4444"; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 108, ang(o.red) - Math.PI / 2, ang(hi) - Math.PI / 2); c.stroke(); }
  for (let v = lo; v <= hi + 1e-9; v += st / 5) { const a = ang(v), maj = Math.abs((v - lo) / st - Math.round((v - lo) / st)) < 1e-6, l = maj ? 20 : 10; c.strokeStyle = "#111827"; c.lineWidth = maj ? 3 : 1.4; c.beginPath(); c.moveTo(Math.sin(a) * 116, -Math.cos(a) * 116); c.lineTo(Math.sin(a) * (116 - l), -Math.cos(a) * (116 - l)); c.stroke(); }
  c.font = F(22, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = lo; v <= hi + 1e-9; v += st) { const a = ang(v); c.fillText(String(+v.toFixed(2)), Math.sin(a) * 78, -Math.cos(a) * 78); }
  c.font = F(20, 800); c.fillStyle = "#334155"; c.fillText(o.unit || "бар", 0, 52);
  const face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.063; g.add(face);
  const ng = new T.BoxGeometry(0.018, r * 0.82, 0.006); ng.translate(0, r * 0.82 / 2 - r * 0.12, 0);
  const needle = new T.Mesh(ng, X.mat("#dc2626", { r: 0.4 })); needle.position.z = 0.07; g.add(needle);
  let cur = NaN;
  return { g, set(v) { v = clamp(fin(v, lo), lo - 0.02 * (hi - lo), hi * 1.04); if (Math.abs(v - cur) < 1e-4) return; cur = v; needle.rotation.z = -ang(v); } };
}
const lamp = (on, nm, col) => `<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:8px;background:#f1f5f9;font-size:12px"><span style="width:10px;height:10px;border-radius:50%;background:${on ? col : "#94a3b8"}"></span>${nm}</span>`;
const okc = (ok) => ok == null ? "◻" : ok ? "✅" : "❌";

const M = {};

/* ======================= sys — шугаман тэнхлэгийн механик зохиомж ба мотор/редуктор сонголт ======================= */
// AC серво моторын сургалтын каталог: [түлхүүр, нэр, P Вт, M_n Н·м, M_max Н·м, n_n, n_max эрг/мин, J_m кг·м², фланц дм, урт дм]
const SY_MOT = [
  ["m100", "100 Вт", 100, 0.318, 1.11, 3000, 6000, 0.0665e-4, 0.4, 0.85],
  ["m200", "200 Вт", 200, 0.637, 2.23, 3000, 6000, 0.263e-4, 0.6, 0.95],
  ["m400", "400 Вт", 400, 1.27, 4.46, 3000, 6000, 0.409e-4, 0.6, 1.25],
  ["m750", "750 Вт", 750, 2.39, 8.36, 3000, 6000, 1.33e-4, 0.8, 1.4],
  ["m1k", "1.0 кВт (2000 эрг/мин, дунд инерци)", 1000, 4.77, 14.3, 2000, 3000, 6.65e-4, 1.3, 1.5],
  ["m15k", "1.5 кВт (2000 эрг/мин, дунд инерци)", 1500, 7.16, 21.5, 2000, 3000, 9.0e-4, 1.3, 1.75],
];
// редуктор: η, J (оролтод, кг·м²), гаралтын мушгих хөшүүн чанар c_t (Н·м/рад) — сургалтын утга
const SY_GB = { 1: { n: "Шууд холболт (уян муфт)", eta: 0.99, J: 0.05e-4, ct: 1.5e4, L: 0.3 }, 3: { n: "Планетар i = 3", eta: 0.97, J: 0.16e-4, ct: 2.2e4, L: 0.85 }, 5: { n: "Планетар i = 5", eta: 0.97, J: 0.13e-4, ct: 2.2e4, L: 0.85 }, 10: { n: "Планетар i = 10", eta: 0.97, J: 0.11e-4, ct: 2.2e4, L: 0.85 } };
const SY_SCR = { "16x5": [16, 5], "16x10": [16, 10], "20x5": [20, 5], "20x10": [20, 10], "20x20": [20, 20], "25x10": [25, 10], "25x25": [25, 25], "32x10": [32, 10], "32x20": [32, 20], "32x32": [32, 32] };
const SY_MNT = { fs: ["Бэхэлсэн – тулгуур", 15.1, 1], ff: ["Бэхэлсэн – бэхэлсэн", 21.9, 4], ss: ["Тулгуур – тулгуур", 9.7, 1], fr: ["Бэхэлсэн – чөлөөт", 3.4, 1] }; // [нэр, λ, хөшүүн чанарын үржвэр]
const SY_CLS = { C5: ["C5 (нунтагласан)", 23], C7: ["C7 (нунтагласан)", 52], C10: ["C10 (өнхрүүлсэн)", 210] };      // e₃₀₀, мкм (ISO 3408-3, сургалтын)
const SY_PUL = [18, 22, 27, 34];                                                 // AT10 шкивын шүдний тоо
const SY_TASK = {
  t1: { n: "Ачих тэрэг: 20 кг, 500 мм / 0.8 с, ±50 мкм", s: 500, tm: 0.8, td: 0.4, m: 20, ori: "h", fp: 0, req: 50 },
  t2: { n: "Босоо өргөгч: 12 кг, 300 мм / 0.6 с, ±30 мкм", s: 300, tm: 0.6, td: 0.5, m: 12, ori: "v", fp: 0, req: 30 },
  t3: { n: "Пресс-түлхэлт: 40 кг, 200 мм / 1.0 с, F = 1500 Н, ±50 мкм", s: 200, tm: 1.0, td: 0.6, m: 40, ori: "h", fp: 1500, req: 50 },
  t4: { n: "Урт хурдан тэнхлэг: 6 кг, 800 мм / 0.5 с, ±200 мкм", s: 800, tm: 0.5, td: 0.3, m: 6, ori: "h", fp: 0, req: 200 },
  free: { n: "Чөлөөт (параметрээ өөрөө)" },
};
const E_ST = 2.1e11, RHO_ST = 7850, K_NUT = 2.5e8, K_BRG = 6e8, C_SP = 3.2e5, F_AT10 = 2500, DN_MAX = 70000, ZETA = 0.05;

M.sys = (X) => {
  const P = X.p, ust = { box: null }, AN = {};
  let D = null, axG = null, PA = {}, run = false, tc = 0, pos = 0, thM = 0, uiK = {}, scrK = "", tLine = -1, best = null;
  const g5 = gate(5), g10 = gate(10);
  ["mot", "gb", "drv", "car"].forEach((k) => (AN[k] = new T.Object3D()));
  X.label("Серво мотор + энкодер", AN.mot); X.label("Редуктор / муфт", AN.gb); X.label("Шураг / шкив", AN.drv); X.label("Тэрэг + ачаа", AN.car);
  X.add(X.box(15.4, 0.2, 5.4, "#d5dae0", { r: 0.7 }), 0, 0, 0);
  const drv = X.device({ w: 1.2, h: 2.0, d: 1.0, color: "#1f2937", screen: { w: 1.0, h: 0.72, y: 1.55, px: 320, bg: "#06131f", fg: "#7dd3fc" } });
  X.add(drv.g, 6.2, 0.2, -2.1); X.tag(drv.g, "Серво өсгөгч: моментын ачаалал (M/M_n), хурд, инерцийн харьцааны тооцоо");
  const ledM = own(X, "#14532d", { e: "#22c55e", ei: 0 }); X.add(X.sphere(0.05, ledM), 5.85, 1.0, -1.58);

  /* ---- зохиомжийн тооцоо ---- */
  function design() {
    const bs = P.ax !== "belt", s = +P.s / 1000, tm = +P.tm, ka = clamp(+P.ka, 0.1, 0.5), td = +P.td, vert = P.ori === "v", mu = +P.mu, Fp = +P.fp;
    const mot = SY_MOT.find((q) => q[0] === P.mot) || SY_MOT[1], i = +P.gb || 1, gb = SY_GB[i] || SY_GB[1], Jm = mot[7];
    const ta = ka * tm, tcst = tm - 2 * ta, v = s / (tm - ta), a = v / ta;
    const o = { bs, s, tm, ta, tcst, td, v, a, vert, i, gb, mot, Jm, Fp };
    if (bs) {
      const sc = SY_SCR[P.scr] || SY_SCR["20x10"], d = sc[0] / 1000, p = sc[1] / 1000, Lsc = s + 0.15, dr = 0.84 * d, mn = SY_MNT[P.mnt] || SY_MNT.fs;
      o.mc = 2.5; o.kls = p / TAU; o.Js = Math.PI * RHO_ST * Lsc * d ** 4 / 32; o.Jl = (+P.m + o.mc) * o.kls ** 2 + o.Js; o.etaS = 0.9;
      o.ncr = mn[1] * (dr * 1000) / (Lsc * 1000) ** 2 * 1e7; o.ks = mn[2] * Math.PI * dr * dr * E_ST / 4 / (s + 0.075);
      o.d = d; o.p = p; o.L = Lsc; o.eLead = SY_CLS[P.cls]?.[1] ?? 52; o.eLead *= Math.max(1, s / 0.3);
      o.kser = 1 / (1 / o.ks + 1 / K_NUT + 1 / K_BRG);
    } else {
      const z = +P.pul || 27, Dp = z * 0.010 / Math.PI, r = Dp / 2, Lb = s + 0.25, mb = 0.19 * 2 * Lb, mp = 2700 * Math.PI * r * r * 0.042 * 0.55;
      o.mc = 1.5; o.kls = r; o.Jp = 0.5 * mp * r * r; o.Jl = (+P.m + o.mc + mb) * r * r + 2 * o.Jp; o.etaS = 0.95; o.Dp = Dp; o.z = z; o.L = Lb;
      o.ks = 4 * C_SP / Lb; o.kser = o.ks; o.eLead = 200 * s;        // туузны алхмын хуримтлагдах алдаа ≈ 0.2 мм/м (сургалтын)
    }
    const mt = +P.m + o.mc, kt = o.kls / i, eta = o.etaS * gb.eta;
    o.mt = mt; o.kt = kt; o.eta = eta; o.JL = o.Jl / (i * i) + gb.J; o.lam = o.JL / Jm;
    const Ff = vert ? 15 : mu * mt * GW + 15, Fg = vert ? mt * GW : 0; o.Ff = Ff; o.Fg = Fg;
    // үе: [хугацаа, шугаман хурдатгал, эхний хурд, F_проц]
    const ph = [[ta, a, 0, 0], [tcst, 0, v, Fp], [ta, -a, v, 0], [td, 0, 0, 0], [ta, -a, 0, 0], [tcst, 0, -v, 0], [ta, a, -v, 0], [td, 0, 0, 0]];
    let t0 = 0, x0 = 0, s2 = 0, Mpk = 0, Fmax = 0; o.ph = [];
    for (const [dur, al, v0, fp] of ph) {
      const vm = v0 + al * dur / 2, sg = Math.abs(vm) > 1e-9 ? Math.sign(vm) : 0, alm = al / kt;
      const Fst = sg * Ff + Fg + fp, Tld = o.JL * alm + Fst * kt, mot0 = sg === 0 || Tld * sg >= 0;
      const Mm = Jm * alm + (sg === 0 ? Tld * eta : mot0 ? Tld / eta : Tld * eta);
      o.ph.push({ t0, dur, a: al, v0, x0, M: Mm, F: mt * al + Fst });
      s2 += Mm * Mm * dur; Mpk = Math.max(Mpk, Math.abs(Mm)); Fmax = Math.max(Fmax, Math.abs(mt * al + Fst));
      x0 += v0 * dur + 0.5 * al * dur * dur; t0 += dur;
    }
    o.T = t0; o.Mpk = Mpk; o.Mrms = Math.sqrt(s2 / t0); o.Fmax = Fmax;
    o.nm = v / kt * 60 / TAU; o.nd = o.nm / i; o.DN = bs ? o.d * 1000 * o.nd : 0;
    const C = P.enc === "abs17" ? 131072 : (+P.enc || 2500) * 4; o.C = C; o.res = kt * TAU / C * 1e6;       // мкм
    o.bl = i > 1 ? (+P.bl || 8) / 60 * D2R * o.kls * 1e6 : 0;                                         // мкм (гаралтын тал)
    o.kt_lin = gb.ct / (o.kls * o.kls); o.k = 1 / (1 / o.kser + 1 / o.kt_lin);
    o.fn = Math.sqrt(o.k / mt) / TAU; o.dEl = Fp / o.k * 1e6;
    o.acc = o.eLead + o.bl + o.res + o.dEl; o.req = +P.req;
    const wn = TAU * o.fn, A = a / (wn * wn), tol = o.req * 1e-6; o.Ares = A * 1e6; o.ts = A > tol ? Math.log(A / tol) / (ZETA * wn) : 0;
    o.chk = [
      [o.Mpk <= mot[4], "Оргил момент M_оргил ≤ M_max", `${nf(o.Mpk, 2)} / ${nf(mot[4], 2)} Н·м`],
      [o.Mrms <= mot[3], "Дулааны: M_RMS ≤ M_n", `${nf(o.Mrms, 2)} / ${nf(mot[3], 2)} Н·м (${nf(o.Mrms / mot[3] * 100, 0)} %)`],
      [o.nm <= mot[6], "Хурд: n_max ≤ n_max(мотор)", `${nf(o.nm, 0)} / ${mot[6]} эрг/мин`],
      [o.lam <= 10, "Инерцийн харьцаа J_L′/J_m ≤ 10", nf(o.lam, 1)],
      bs ? [o.nd <= 0.8 * o.ncr && o.DN <= DN_MAX, "Шураг: n ≤ 0.8·n_cr ба d·n ≤ 70 000", `${nf(o.nd, 0)} / ${nf(0.8 * o.ncr, 0)} эрг/мин; DN ${nf(o.DN, 0)}`]
        : [o.Fmax <= F_AT10, "Тууз: шүдний хүч F ≤ F_зөвш (AT10/32)", `${nf(o.Fmax, 0)} / ${F_AT10} Н`],
      [o.acc <= o.req, "Нарийвчлал: e_алхам + завсар + Δx + F/k ≤ шаардлага", `${nf(o.acc, 0)} / ±${o.req} мкм`],
      [o.ts <= td, "Тогтох хугацаа t_s ≤ зогсолт t_d", `${nf(o.ts * 1000, 0)} / ${nf(td * 1000, 0)} мс`],
    ];
    o.score = o.chk.filter((q) => q[0]).length;
    return o;
  }
  const LN = [{ y: 0, n: "M_n", c: "#16a34a" }, { y: 0, n: "M_max", c: "#dc2626" }, { y: 0, c: "#dc2626" }, { y: 0, n: "M_RMS", c: "#7c3aed" }, { x: 0, c: "#0f172a" }], LNC = { lines: LN };
  // буцаах объект дахин ашиглагдана (tick-д кадр бүр шинэ объект үүсгэхгүй) — дуудсан даруйд нь уншина
  const EV = { x: 0, v: 0, M: 0 };
  function evalAt(t) { const T0 = D.T; t = ((t % T0) + T0) % T0; for (const q of D.ph) if (t <= q.t0 + q.dur + 1e-12) { const u = t - q.t0; EV.x = q.x0 + q.v0 * u + 0.5 * q.a * u * u; EV.v = q.v0 + q.a * u; EV.M = q.M; return EV; } EV.x = EV.v = EV.M = 0; return EV; }

  /* ---- 3D тэнхлэг ---- */
  function build() {
    kill(axG); axG = new T.Group(); X.g.add(axG); PA = {};
    const bs = P.ax !== "belt", s = +P.s / 100, vert = P.ori === "v", mot = SY_MOT.find((q) => q[0] === P.mot) || SY_MOT[1], i = +P.gb || 1, gb = SY_GB[i] || SY_GB[1];
    const Lx = s + (bs ? 1.5 : 2.2), yS = 0.75;
    axG.add(at(X.box(Lx + 0.3, 0.42, 1.3, "#aeb6bf", { m: 0.6, r: 0.35 }), Lx / 2, 0, 0));
    [-0.42, 0.42].forEach((z) => axG.add(at(X.box(Lx, 0.08, 0.16, "#dfe3e8", { m: 0.85, r: 0.25 }), Lx / 2, 0.42, z)));
    const car = new T.Group(); axG.add(car); PA.car = car; PA.x0 = bs ? 0.75 : 1.0;
    car.add(at(X.rbox(1.1, 0.34, 1.15, 0.05, "#64748b", { m: 0.5, r: 0.4 }), 0, 0.5, 0));
    const c = clamp(Math.cbrt((+P.m) / RHO_ST) * 10, 0.3, 2.0); car.add(at(X.box(c, c, c, "#8b949e", { m: 0.7, r: 0.35 }), 0, 0.84, 0)); car.add(AN.car); AN.car.position.set(0, 0.9 + c, 0);
    X.tag(car, `Тэрэг ${bs ? 2.5 : 1.5} кг + ачаа ${P.m} кг (холхивчтой шугаман чиглүүлэгч, μ = ${P.mu})`);
    const mStack = new T.Group(); axG.add(mStack);
    const frame = mot[8], Lm = mot[9], Lg = gb.L;
    if (bs) {
      const sc = SY_SCR[P.scr] || SY_SCR["20x10"], r = sc[0] / 200, Lsc = Lx - 0.4;
      const [cv, cx] = canvas(64, 64); cx.fillStyle = "#cfd4da"; cx.fillRect(0, 0, 64, 64); cx.strokeStyle = "#5b6470"; cx.lineWidth = 14;
      for (const o of [-64, 0, 64]) { cx.beginPath(); cx.moveTo(o, 0); cx.lineTo(o + 64, 64); cx.stroke(); }
      const tex = ctex(cv); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(1, Math.max(1, Lsc / (sc[1] / 100)));
      const scr = cylX(X, r, Lsc, own(X, "#ffffff", { m: 0.8, r: 0.3, map: tex }), { seg: 20 }); scr.position.set(Lx - 0.2, yS, 0); axG.add(scr); PA.scr = scr;
      X.tag(scr, `Бөмбөлөгт шураг Ø${sc[0]}×${sc[1]} мм, ${SY_CLS[P.cls]?.[0] || ""}, ${SY_MNT[P.mnt]?.[0] || ""}`);
      [0.18, Lx - 0.18].forEach((x) => axG.add(at(X.box(0.34, 0.7, 0.95, "#475569", { m: 0.4, r: 0.4 }), x, 0.42, 0)));
      const nut = cylX(X, r * 2.2, 0.5, "#a16207", { m: 0.7, r: 0.3 }); nut.position.set(0.25, yS - 0.5 + 0.5, 0); car.add(nut); nut.position.y = yS;
      AN.drv.position.set(Lx * 0.6, yS + 0.3, 0); axG.add(AN.drv);
      mStack.position.set(0, yS, 0);
      mStack.add(at(cylX(X, 0.16, 0.3, "#9ca3af", { m: 0.8, r: 0.3 }), 0, 0, 0));
      if (i > 1) mStack.add(at(cylX(X, frame * 0.42, Lg, "#334155", { m: 0.5, r: 0.4 }), -0.3, 0, 0));
      const xm = -0.3 - (i > 1 ? Lg : 0);
      mStack.add(at(X.box(Lm, frame, frame, "#1f2937", { m: 0.4, r: 0.45 }), xm - Lm / 2, -frame / 2, 0));
      mStack.add(at(cylX(X, frame * 0.38, 0.22, "#0f172a", { r: 0.5 }), xm - Lm, 0, 0));
      const mk = X.box(0.04, frame * 0.34, 0.06, "#facc15"); mk.position.set(xm - Lm - 0.23, 0, 0); mStack.add(mk); PA.mk = mk;
      AN.mot.position.set(xm - Lm / 2, frame / 2 + 0.1, 0); AN.gb.position.set(-0.3 - Lg / 2, frame * 0.42 + 0.1, 0); mStack.add(AN.mot, AN.gb);
    } else {
      const z = +P.pul || 27, r = z * 0.1 / Math.PI / 2 * 1.0, xa = 0.45, xb = Lx - 0.45, Ls = xb - xa;
      const [cv, cx] = canvas(32, 16); cx.fillStyle = "#1f2937"; cx.fillRect(0, 0, 32, 16); cx.fillStyle = "#4b5563"; cx.fillRect(0, 0, 12, 16);
      const tex = ctex(cv); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(Math.max(2, Ls / 0.1), 1); PA.btex = tex;
      const bm = own(X, "#ffffff", { r: 0.7, map: tex }); PA.bm = bm;
      const pul = [xa, xb].map((x) => { const pg = new T.Group(); pg.position.set(x, yS, 0); axG.add(pg); const m = cylZ(X, r, 0.42, "#cbd5e1", { m: 0.8, r: 0.3, seg: 28 }); m.position.z = -0.21; pg.add(m); pg.add(at(X.box(0.06, r * 0.9, 0.44, "#f59e0b"), 0, 0, -0.22)); return pg; });
      PA.p1 = pul[0]; PA.p2 = pul[1];
      [yS + r + 0.02, yS - r - 0.02].forEach((y) => { const b = new T.Mesh(new T.BoxGeometry(Ls, 0.035, 0.34), bm); b.position.set((xa + xb) / 2, y, 0); axG.add(b); });
      [xa, xb].forEach((x) => { const sh = new T.Mesh(new T.CylinderGeometry(r + 0.02, r + 0.02, 0.34, 28, 1, true), bm); sh.rotation.x = Math.PI / 2; sh.position.set(x, yS, 0); axG.add(sh); });
      X.tag(pul[0], `Шүдэт тууз AT10 / 32 мм, шкив z = ${z} (D = ${nf(z * 10 / Math.PI, 1)} мм), c_sp ≈ ${C_SP / 1e5}·10⁵ Н (сургалтын)`);
      car.add(at(X.box(0.5, Math.max(0.05, yS + r - 0.84), 0.4, "#334155"), 0, 0.84, 0));
      [0.25, Lx - 0.25].forEach((x) => axG.add(at(X.box(0.3, 0.3, 1.0, "#475569"), x, 0.42, 0)));
      AN.drv.position.set(xa, yS + r + 0.3, 0); axG.add(AN.drv);
      mStack.position.set(xa, yS, -0.25);
      if (i > 1) mStack.add(at(cylZ(X, frame * 0.42, Lg, "#334155", { m: 0.5, r: 0.4 }), 0, 0, -Lg));
      const zm = -(i > 1 ? Lg : 0.05);
      mStack.add(at(X.box(frame, frame, Lm, "#1f2937", { m: 0.4, r: 0.45 }), 0, -frame / 2, zm - Lm / 2));
      const mk = X.box(0.06, frame * 0.34, 0.04, "#facc15"); mk.position.set(0, 0, zm - Lm - 0.05); mStack.add(mk); PA.mk = mk;
      AN.mot.position.set(0, frame / 2 + 0.1, zm - Lm / 2); AN.gb.position.set(0, frame * 0.42 + 0.1, -Lg / 2); mStack.add(AN.mot, AN.gb);
    }
    X.tag(mStack, `${mot[1]} серво: M_n ${mot[3]} / M_max ${mot[4]} Н·м, n_max ${mot[6]} эрг/мин, J_m = ${nf(mot[7] * 1e4, 3)}·10⁻⁴ кг·м²; ${gb.n}`);
    PA.bs = bs; PA.i = i;
    if (vert) { axG.rotation.z = Math.PI / 2; axG.position.set(bs ? 0.6 : 0.6, (bs ? 0.5 + Lm + (i > 1 ? Lg : 0) : 0.9), 0); const st = X.box(1.6, 0.25, 1.8, "#475569"); st.position.set(-0.2, -axG.position.y + 0.2, 0); st.rotation.z = -Math.PI / 2; axG.add(st); }
    else { axG.rotation.z = 0; axG.position.set(-Lx / 2 + (bs ? 0.9 : 0.4), 0.2, 0.3); }
    X.look(vert ? [0.8, 1 + Lx / 2, 0] : [0, 1.0, 0], vert ? 6 + Lx * 1.1 : 6 + Lx * 0.75);
  }
  function draw() {
    if (!PA.car) return;
    const xm = pos * 10; PA.car.position.x = PA.x0 + xm; const thD = PA.bs ? pos / (D.kls) : pos / D.kls;
    if (PA.bs) PA.scr.rotation.x = thD % TAU; else { PA.p1.rotation.z = -thD % TAU; PA.p2.rotation.z = -thD % TAU; PA.btex.offset.x = -(xm / 0.1) % 1; }
    if (PA.mk) { if (PA.bs) PA.mk.rotation.x = thM % TAU; else PA.mk.rotation.z = -thM % TAU; }
  }
  /* ---- UI, дэлгэц, график ---- */
  function chart() {
    const mot = D.mot, pts = [], sp = [];
    for (const q of D.ph) { pts.push([+q.t0.toFixed(4), +q.M.toFixed(4)], [+(q.t0 + q.dur).toFixed(4), +q.M.toFixed(4)]); sp.push([+q.t0.toFixed(4), +((q.v0 / D.kt) * 60 / TAU / 1000).toFixed(4)]); }
    sp.push([+D.T.toFixed(4), 0]);
    X.chartCfg({ lines: [{ y: mot[3], n: "M_n", c: "#16a34a" }, { y: mot[4], n: "M_max", c: "#dc2626" }, { y: -mot[4], c: "#dc2626" }, { y: D.Mrms, n: "M_RMS", c: "#7c3aed" }] });
    X.plotSet(0, pts); X.plotSet(1, sp);
  }
  function liveUI() {
    uiMount(X, `<div style="display:grid;gap:4px;font-size:12.5px;line-height:1.45"><b>Зохиомжийн шалгуур (${esc(SY_TASK[P.task]?.n || "")})</b><div data-c style="display:grid;gap:2px"></div><div data-s></div></div>`, () => {}, ust); uiK = {};
    const set = (q, h) => { const el = ust.box && ust.box.querySelector(q); if (el && uiK[q] !== h) { uiK[q] = h; el.innerHTML = h; } };
    set("[data-c]", D.chk.map(([ok, n, v]) => `<div>${okc(ok)} ${esc(n)}: <b>${esc(v)}</b></div>`).join(""));
    set("[data-s]", `Тэнцсэн: <b>${D.score}/${D.chk.length}</b> · J_L′ = ${nf(D.JL * 1e4, 3)}·10⁻⁴ кг·м² · f_n = ${nf(D.fn, 0)} Гц · Δx = ${nf(D.res, 2)} мкм`);
  }
  function screen() {
    const ev = evalAt(tc), n = ev.v / D.kt * 60 / TAU, s = [`M ${nf(run ? ev.M : 0, 2)} Н·м`, `${nf((run ? Math.abs(ev.M) : 0) / D.mot[3] * 100, 0)} % M_n`, `n ${nf(run ? n : 0, 0)}`, `λ ${nf(D.lam, 1)}`];
    const k = s.join("|"); if (k !== scrK) { scrK = k; drv.scr.set(s); }
  }
  function apply(rebuild) { D = design(); if (rebuild) build(); chart(); liveUI(); scrK = ""; screen(); draw(); }
  function evaluate() {
    const d = D, fails = d.chk.filter((q) => !q[0]).map((q) => q[1]);
    X.row([d.bs ? `Шураг ${P.scr}, ${P.cls}` : `Тууз AT10, z = ${d.z}`, `${d.mot[1].split(" (")[0]}, i = ${d.i}`, +d.lam.toFixed(2), +d.Mpk.toFixed(3), +d.Mrms.toFixed(3), Math.round(d.nm), +d.fn.toFixed(0), Math.round(d.acc), `${d.score}/${d.chk.length}`]);
    if (!best || d.score > best.score || (d.score === best.score && d.mot[2] < best.P)) best = { score: d.score, P: d.mot[2] };
    X.step(1); X.step(2); X.step(3); X.step(4); if (d.score === d.chk.length) X.step(5);
    X.result(`<b>${d.score === d.chk.length ? "Зохиомж бүх шалгуурыг давлаа" : `Зохиомж ${d.score}/${d.chk.length} шалгуур давсан`}.</b> v_max = ${nf(d.v, 2)} м/с, a = ${nf(d.a, 2)} м/с², ` +
      `J_L′ = ${nf(d.JL * 1e4, 3)}·10⁻⁴ кг·м² (J_m = ${nf(d.Jm * 1e4, 3)}·10⁻⁴), λ = ${nf(d.lam, 1)}; M_оргил = ${nf(d.Mpk, 2)} Н·м, M_RMS = ${nf(d.Mrms, 2)} Н·м, n_max = ${nf(d.nm, 0)} эрг/мин` +
      (d.bs ? `; шураг ${nf(d.nd, 0)} эрг/мин (n_cr = ${nf(d.ncr, 0)})` : `; туузны шүдний хүч ${nf(d.Fmax, 0)} Н`) + `. Хөшүүн чанар k = ${nf(d.k / 1e6, 1)} Н/мкм → f_n = ${nf(d.fn, 0)} Гц, үлдэгдэл чичиргээ ≈ ${nf(d.Ares, 1)} мкм, t_s = ${nf(d.ts * 1000, 0)} мс. ` +
      `Нарийвчлалын төсөв: алхам ${nf(d.eLead, 0)} + завсар ${nf(d.bl, 1)} + Δx ${nf(d.res, 2)} + F/k ${nf(d.dEl, 1)} = <b>${nf(d.acc, 0)} мкм</b>.` + (fails.length ? ` <b style="color:#b91c1c">Засах:</b> ${esc(fails.join("; "))}.` : ""));
  }
  const I = {
    title: "Мехатроник тэнхлэгийн зохиомж: шураг/тууз, мотор, редуктор сонгох — инерци, RMS момент, критик эргэлт, нарийвчлал, хөшүүн чанар",
    goal: "Өгөгдсөн хөдөлгөөний даалгаварт (ачаа, явалт, хугацаа, зогсолт, нарийвчлал) тохирох <b>шугаман тэнхлэг</b> зохионо: бөмбөлөгт шураг эсвэл шүдэт туузыг сонгож, шургийн диаметр/алхам эсвэл шкивийг, <b>серво мотор</b> ба <b>редуктор</b>ын харьцааг каталогоос сонгоно. Трапец профилийн <b>момент–хугацааны муруй</b>, M_оргил, <b>M_RMS</b>, n_max, <b>шилжүүлсэн инерци ба инерцийн харьцаа</b>, шургийн <b>критик эргэлт</b>, DN, туузны шүдний хүч, <b>нягтрал, завсар, хөшүүн чанар → хувийн давтамж, тогтох хугацаа</b>-г шалгаж, бүх шалгуурыг хамгийн бага чадалтай мотороор давуулна.",
    kit: ["Бөмбөлөгт шураг Ø16…32 мм, алхам 5…32 мм (C5/C7 нунтагласан, C10 өнхрүүлсэн), бэхэлгээний 4 хувилбар", "AT10/32 мм шүдэт тууз, шкив z = 18…34", "AC серво мотор 100 Вт…1.5 кВт (энкодер 1000/2500 имп эсвэл 17 бит)", "Планетар редуктор i = 3, 5, 10 (завсар 3…15′), уян муфт", "Шугаман чиглүүлэгч, тэрэг, ачааны блок", "Серво өсгөгч (момент, хурдны дэлгэц)"],
    theory: "<p><b>Профиль</b> (трапец): t_a = k_a·t_m, v_max = s/(t_m − t_a), a = v_max/t_a. <b>Шилжүүлсэн инерци</b> (шургийн голд): J = m·(p/2π)² + J_шураг (J_шураг = π·ρ·L·d⁴/32); туузанд J = (m + m_тууз)·r² + 2J_шкив. Моторт: <b>J_L′ = J/i² + J_ред</b>, инерцийн харьцаа λ = J_L′/J_m ≤ 10 (динамик тэнхлэгт ≤ 5) — их бол хурдны контур тогтворгүй болно.</p>" +
      "<p><b>Момент</b>: M = J_m·α + (J_L′·α + F·k)/η (хөтөлж байхад), ×η (ачаа моторыг эргүүлэхэд); k = p/(2π·i), α = a/k; F = μ·m·g + F_тосон + m·g (босоо) + F_проц. <b>M_RMS = √(ΣM_j²·t_j / T)</b> ≤ M_n (дулаан), M_оргил ≤ M_max, n_max ≤ n_max(мотор).</p>" +
      "<p><b>Шураг</b>: критик эргэлт n_cr = λ·d_r/L²·10⁷ (эрг/мин, мм; λ = 3.4/9.7/15.1/21.9 бэхэлгээгээр), зөвшөөрөх n ≤ 0.8·n_cr; DN = d·n ≤ 50 000…70 000 (бөмбөлгийн эргэлтийн хязгаар, сургалтын). Тэнхлэгийн хөшүүн чанар: 1/k = 1/k_шураг + 1/k_самар + 1/k_холхивч + 1/k_мушгилт, k_шураг = π·d_r²·E/(4·L) (бэхэлсэн–бэхэлсэн бол ×4). Тууз: k = c_sp·(1/x₁ + 1/x₂) ≥ 4c_sp/L.</p>" +
      "<p><b>Нарийвчлал</b>: нягтрал Δx = p/(i·4N) (×4 квадратур), редукторын завсар δ = φ·p/2π, шургийн алхмын хазайлт e₃₀₀ (ISO 3408-3), уян хэв гажилт F/k. <b>Хувийн давтамж</b> f_n = (1/2π)·√(k/m); тоормослолтын дараах үлдэгдэл чичиргээ A ≈ a/ω_n², тогтох хугацаа t_s = ln(A/tol)/(ζ·ω_n), ζ ≈ 0.05. Байрлалын контурын зурвас ≲ f_n/3 — уян тууз «хурдан» ч «зөөлөн», шураг хөшүүн ч критик эргэлтээр хязгаарлагдана.</p>",
    safety: "Тэнхлэгийг хашлагатай ажиллуулж, тэрэгний хөдөлгөөний мужид гар оруулахгүй; угсрах, тохируулахдаа серво өсгөгчийн STO (Safe Torque Off) идэвхжүүлж, LOTO түгжээ зүүнэ. Босоо тэнхлэгт тоормостой мотор ба унахаас хамгаалах механик тулгуур заавал — серво тэжээл тасрахад ачаа унана. Шургийг критик эргэлтэд ойр ажиллуулбал хүчтэй чичирч, холхивч эвдэрнэ.",
    steps: ["Даалгавраа сонгож хөдөлгөөний профиль (s, t_m, t_d), ачаа, байрлалыг тодорхойлно", "Тэнхлэгийн төрөл (шураг/тууз), шураг эсвэл шкив сонгож шилжүүлсэн инерци, хурдыг тооцно", "Мотор, редукторыг сонгож M_оргил, M_RMS, инерцийн харьцааг шалгана", "Шургийн критик эргэлт, DN эсвэл туузны шүдний хүчийг шалгана", "Нягтрал, завсар, хөшүүн чанараас нарийвчлал, f_n, тогтох хугацааг үнэлнэ", "Бүх шалгуурыг хамгийн бага чадалтай мотороор давуулж, хөдөлгөөнийг гүйлгэж момент–хугацааны муруйг ажиглана"],
    params: [
      { k: "task", n: "Даалгавар", opts: Object.entries(SY_TASK).map(([k, t]) => [k, t.n]), v: "t1" },
      { k: "ax", n: "Тэнхлэгийн хөтлөгч", opts: [["bs", "Бөмбөлөгт шураг"], ["belt", "Шүдэт тууз AT10/32"]], v: "bs" },
      { k: "scr", n: "Шураг d × p, мм", opts: Object.keys(SY_SCR).map((k) => [k, `Ø${SY_SCR[k][0]} × ${SY_SCR[k][1]}`]), v: "20x10" },
      { k: "mnt", n: "Шургийн бэхэлгээ", opts: Object.entries(SY_MNT).map(([k, m]) => [k, `${m[0]} (λ = ${m[1]})`]), v: "fs" },
      { k: "cls", n: "Шургийн нарийвчлалын анги", opts: Object.entries(SY_CLS).map(([k, c]) => [k, `${c[0]}, e₃₀₀ = ${c[1]} мкм`]), v: "C7" },
      { k: "pul", n: "Туузны шкив", opts: SY_PUL.map((z) => [z, `z = ${z} (D = ${nf(z * 10 / Math.PI, 1)} мм)`]), v: 27 },
      { k: "mot", n: "Серво мотор", opts: SY_MOT.map((m) => [m[0], `${m[1]}: M_n ${m[3]}, M_max ${m[4]} Н·м`]), v: "m200" },
      { k: "gb", n: "Редуктор", opts: Object.entries(SY_GB).map(([k, g]) => [k, g.n]), v: 1 },
      { k: "bl", n: "Редукторын завсар", opts: [[3, "3′ (нарийн)"], [8, "8′ (стандарт)"], [15, "15′ (энгийн)"]], v: 8 },
      { k: "enc", n: "Энкодер", opts: [[1000, "1000 имп/эрг (×4)"], [2500, "2500 имп/эрг (×4)"], ["abs17", "17 бит абсолют"]], v: 2500 },
      { k: "s", n: "Явалт s", u: "мм", min: 100, max: 800, step: 10, v: 500 },
      { k: "tm", n: "Шилжих хугацаа t_m", u: "с", min: 0.2, max: 3, step: 0.05, v: 0.8 },
      { k: "ka", n: "Хурдатгалын хувь t_a/t_m", min: 0.1, max: 0.5, step: 0.01, v: 0.33 },
      { k: "td", n: "Зогсолт t_d", u: "с", min: 0, max: 2, step: 0.05, v: 0.4 },
      { k: "m", n: "Ачааны масс m", u: "кг", min: 1, max: 100, step: 1, v: 20 },
      { k: "ori", n: "Байрлал", opts: [["h", "Хэвтээ"], ["v", "Босоо (дээш)"]], v: "h" },
      { k: "mu", n: "Чиглүүлэгчийн үрэлт μ", min: 0.003, max: 0.05, step: 0.001, v: 0.01 },
      { k: "fp", n: "Процессын хүч F_проц (тогтмол хурдны үед)", u: "Н", min: 0, max: 3000, step: 50, v: 0 },
      { k: "req", n: "Шаардлагатай нарийвчлал ±", u: "мкм", min: 10, max: 500, step: 5, v: 50 },
    ],
    actions: [{ k: "run", n: "Хөдөлгөөн гүйлгэх / зогсоох", icon: "play", pri: true }, { k: "chk", n: "Зохиомж шалгах", icon: "check" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t, с", y: "M, Н·м · n, 10³ эрг/мин", type: "line", series: [{ n: "Моторын момент M", c: "#2563eb" }, { n: "Моторын хурд n ÷ 1000", c: "#e11d48" }] },
    cols: ["Тэнхлэг", "Мотор, i", "λ = J_L′/J_m", "M_оргил, Н·м", "M_RMS, Н·м", "n_max, эрг/мин", "f_n, Гц", "Нарийвчлал, мкм", "Шалгуур"],
    view: { pos: [0.5, 5.2, 11.5], target: [0, 1.2, 0] },
    reset() { run = false; tc = 0; pos = 0; thM = 0; best = null; uiK = {}; X.result(null); apply(true); X.act("run", { on: false }); },
    onParam(k) {
      if (k === "task") { const t = SY_TASK[P.task]; if (t && t.s) { for (const q of ["s", "tm", "td", "m", "ori", "fp", "req"]) X.setParam(q, t[q]); } X.step(0); apply(true); return; }
      const geo = ["ax", "scr", "pul", "mot", "gb", "s", "m", "ori"].includes(k); apply(geo);
      if (k === "ax" || k === "scr" || k === "pul") X.step(1); if (k === "mot" || k === "gb") X.step(2);
    },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { on: run }); if (run) { tc = 0; X.step(5); } }
      else if (k === "chk") evaluate();
      else if (k === "rec") { const ev = evalAt(tc); X.row([D.bs ? `Шураг ${P.scr}` : `Тууз z = ${D.z}`, `${D.mot[1].split(" (")[0]}, i = ${D.i}`, +D.lam.toFixed(2), +D.Mpk.toFixed(3), +D.Mrms.toFixed(3), Math.round(D.nm), +D.fn.toFixed(0), Math.round(D.acc), `t = ${nf(tc % D.T, 2)} с, x = ${nf(ev.x * 1000, 1)} мм`]); }
    },
    tick(dt) {
      if (!D) return; dt = Math.min(0.05, dt);
      if (run) { const n = 4, h = dt / n; for (let j = 0; j < n; j++) { tc += h; const ev = evalAt(tc); thM += ev.v / D.kt * h; pos = ev.x; } if (tc > 1e5) tc -= D.T * Math.floor(1e5 / D.T); }
      ledM.emissiveIntensity = run ? 2 : 0.2; draw();
      if (g10(dt)) screen();
      if (run && g5(dt)) { const tt = +(tc % D.T).toFixed(2); if (tt !== tLine) { tLine = tt; LN[0].y = D.mot[3]; LN[1].y = D.mot[4]; LN[2].y = -D.mot[4]; LN[3].y = D.Mrms; LN[4].x = tt; X.chartCfg(LNC); } }
    },
    read() {
      if (!D) return [];
      const r = [["v_max · a", `${nf(D.v, 2)} м/с · ${nf(D.a, 2)} м/с²`], ["J_L′ (моторын голд)", nf(D.JL * 1e4, 3), "·10⁻⁴ кг·м²"], ["Инерцийн харьцаа λ", nf(D.lam, 1)], ["M_оргил / M_max", `${nf(D.Mpk, 2)} / ${nf(D.mot[4], 2)}`, "Н·м"], ["M_RMS / M_n", `${nf(D.Mrms, 2)} / ${nf(D.mot[3], 2)}`, "Н·м"], ["n_max (мотор)", nf(D.nm, 0), "эрг/мин"]];
      if (D.bs) r.push(["Шураг n / 0.8·n_cr", `${nf(D.nd, 0)} / ${nf(0.8 * D.ncr, 0)}`, "эрг/мин"], ["DN = d·n", nf(D.DN, 0)]); else r.push(["Шүдний хүч F_max", nf(D.Fmax, 0), "Н"]);
      r.push(["Нягтрал Δx · завсар δ", `${nf(D.res, 2)} · ${nf(D.bl, 1)}`, "мкм"], ["k · f_n", `${nf(D.k / 1e6, 1)} Н/мкм · ${nf(D.fn, 0)} Гц`], ["Тогтох хугацаа t_s", nf(D.ts * 1000, 0), "мс"], ["Тэргэний байрлал x", nf(pos * 1000, 1), "мм"]);
      return r;
    },
    busy: () => run,
    snap: () => ({ run, tc }),
    // параметр (бүтэц) нь applySnap → onParam-аар аль хэдийн хэрэгжсэн тул энд геометр дахин барихгүй
    load(s) { if (!s) return; if (!D) apply(true); run = !!s.run; tc = clamp(fin(+s.tc), 0, 1e5); X.act("run", { on: run }); },
    dispose() { kill(axG); axG = null; },
  };
  return I;
};

/* ======================= delta — дельта робот: IK/FK, ажлын бүс, туузны мөрдөлт, хайрцаглалт ======================= */
// мм: f — суурийн гурвалжны тал (R_b = 200), e — хөдлөх тавцангийн тал (r_e = 50), rf — дээд гар, re — параллелограмм; BY — суурийн өндөр (дм);
// zc — туузны авах хавтгай, zb — хайрцгийн тавих хавтгай; θ-ийн хязгаар (рад), wLim — үеийн хурдны хязгаар (рад/с, сургалтын), tol — вакуум аягын хүлцэл (мм)
const DL = { f: 692.8, e: 173.2, rf: 350, re: 800, BY: 11.0, zc: -900, zb: -880, thMin: -0.7, thMax: 1.5, wLim: 12, tol: 8, ycon: -160, xcam: -560, box: [0, 250] };
const S3 = Math.sqrt(3), TN30 = 1 / S3, C120 = -0.5, S120 = S3 / 2;
const DL_U = [[0, -1], [S120, 0.5], [-S120, 0.5]];
// урвуу кинематик: нэг гарын YZ хавтгай дахь өнцөг (хаалттай хэлбэр)
function dlAng(x0, y0, z0) {
  const y1 = -0.5 * TN30 * DL.f; y0 -= 0.5 * TN30 * DL.e;
  const a = (x0 * x0 + y0 * y0 + z0 * z0 + DL.rf * DL.rf - DL.re * DL.re - y1 * y1) / (2 * z0), b = (y1 - y0) / z0;
  const d = -(a + b * y1) * (a + b * y1) + DL.rf * (b * b * DL.rf + DL.rf); if (d < 0) return NaN;
  const yj = (y1 - a * b - Math.sqrt(d)) / (b * b + 1), zj = a + b * yj;
  return Math.atan(-zj / (y1 - yj)) + (yj > y1 ? Math.PI : 0);
}
function dlIK(x, y, z, o) {
  o[0] = dlAng(x, y, z); o[1] = dlAng(x * C120 + y * S120, y * C120 - x * S120, z); o[2] = dlAng(x * C120 - y * S120, y * C120 + x * S120, z);
  for (let i = 0; i < 3; i++) if (!(o[i] >= DL.thMin && o[i] <= DL.thMax)) return false;
  return true;
}
// шууд кинематик: гурван бөмбөрцгийн (төв — тохойнууд, радиус re) огтлолцол
function dlFK(t1, t2, t3, o) {
  const t = (DL.f - DL.e) * TN30 / 2, rf = DL.rf, re = DL.re;
  const y1 = -(t + rf * Math.cos(t1)), z1 = -rf * Math.sin(t1);
  const y2 = (t + rf * Math.cos(t2)) * 0.5, x2 = y2 * S3, z2 = -rf * Math.sin(t2);
  const y3 = (t + rf * Math.cos(t3)) * 0.5, x3 = -y3 * S3, z3 = -rf * Math.sin(t3);
  const dnm = (y2 - y1) * x3 - (y3 - y1) * x2, w1 = y1 * y1 + z1 * z1, w2 = x2 * x2 + y2 * y2 + z2 * z2, w3 = x3 * x3 + y3 * y3 + z3 * z3;
  const a1 = (z2 - z1) * (y3 - y1) - (z3 - z1) * (y2 - y1), b1 = -((w2 - w1) * (y3 - y1) - (w3 - w1) * (y2 - y1)) / 2;
  const a2 = -(z2 - z1) * x3 + (z3 - z1) * x2, b2 = ((w2 - w1) * x3 - (w3 - w1) * x2) / 2;
  const a = a1 * a1 + a2 * a2 + dnm * dnm, b = 2 * (a1 * b1 + a2 * (b2 - y1 * dnm) - z1 * dnm * dnm), c = (b2 - y1 * dnm) ** 2 + b1 * b1 + dnm * dnm * (z1 * z1 - re * re);
  const d = b * b - 4 * a * c; if (d < 0 || !dnm) return false;
  const z0 = -0.5 * (b + Math.sqrt(d)) / a; o[0] = (a1 * z0 + b1) / dnm; o[1] = (a2 * z0 + b2) / dnm; o[2] = z0; return true;
}
// трапец профиль: S урттай замыг v, a хязгаартай туулах хугацаа ба u мөч дэх зам
function trapT(S, v, a) { return S >= v * v / a ? S / v + v / a : 2 * Math.sqrt(S / a); }
function trapS(u, S, v, a) {
  if (S >= v * v / a) { const ta = v / a, T0 = S / v + ta; if (u <= ta) return 0.5 * a * u * u; if (u <= T0 - ta) return 0.5 * a * ta * ta + v * (u - ta); const r = Math.max(0, T0 - u); return S - 0.5 * a * r * r; }
  const ta = Math.sqrt(S / a), T0 = 2 * ta; if (u <= ta) return 0.5 * a * u * u; const r = Math.max(0, T0 - u); return S - 0.5 * a * r * r;
}

M.delta = (X) => {
  const P = X.p, BY = DL.BY, low = isLow(), NP = 48, NB = 12;
  const sx = (x) => x / 100, sy = (z) => BY + z / 100, sz = (y) => y / 100;
  const th = [0, 0, 0], tq = [0, 0, 0], fk = [0, 0, 0];
  let seed = newSeed(), R = rng(seed), S = null, ef = [0, 0, -850], wsM = null, test = null, prodOn = false, stat = null, last = null, sc = 0;
  const g1 = gate(1), g10 = gate(10), g20 = gate(20);
  /* ---- 3D: рам, суурь, моторууд ---- */
  const PH = (BY + 0.7) / 2, FX = 7.7, FZ = 3.35;
  inst(X, new T.BoxGeometry(1, 1, 1), X.mat("#9aa4af", { m: 0.6, r: 0.4 }), [[-FX, PH, -FZ, 0.3, BY + 0.7, 0.3], [FX, PH, -FZ, 0.3, BY + 0.7, 0.3], [-FX, PH, FZ, 0.3, BY + 0.7, 0.3], [FX, PH, FZ, 0.3, BY + 0.7, 0.3],
    [0, BY + 0.55, -FZ, 2 * FX + 0.3, 0.3, 0.3], [0, BY + 0.55, FZ, 2 * FX + 0.3, 0.3, 0.3], [-FX, BY + 0.55, 0, 0.3, 0.3, 2 * FZ], [FX, BY + 0.55, 0, 0.3, 0.3, 2 * FZ], [0, BY + 0.55, 0, 0.9, 0.25, 2 * FZ]]);
  const base = X.cyl(2.9, 2.9, 0.35, "#cbd5e1", { m: 0.5, r: 0.35, seg: 6 }); base.position.set(0, BY + 0.2, 0); base.rotation.y = Math.PI / 6; X.g.add(base);
  X.tag(base, "Дельта роботын суурь: 3 AC серво + планетар редуктор (R_b = 200 мм), IP67 бүрхүүл");
  for (const u of DL_U) { const m = X.box(0.9, 0.9, 0.7, "#1f2937", { m: 0.4, r: 0.4 }); m.position.set(sx(u[0] * 200), BY - 0.25, sz(u[1] * 200)); m.rotation.y = -Math.atan2(u[1], u[0]); X.g.add(m); }
  const armM = X.mat("#f97316", { m: 0.3, r: 0.4 }), rodM = X.mat("#d1d5db", { m: 0.85, r: 0.25 }), rodG = new T.CylinderGeometry(1, 1, 1, 10);
  const up = [0, 1, 2].map(() => { const m = new T.Mesh(rodG, armM); X.g.add(m); return m; });
  const lo = Array.from({ length: 6 }, () => { const m = new T.Mesh(rodG, rodM); X.g.add(m); return m; });
  X.tag(up[0], `Дээд гар rf = ${DL.rf} мм (карбон хоолой), θ — моторын өнцөг`); X.tag(lo[0], `Параллелограмм re = ${DL.re} мм: тавцанг хэвтээ байлгаж зөвхөн 3 шилжилт (XYZ) үлдээнэ`);
  const eff = new T.Group(); X.g.add(eff);
  eff.add(at(X.cyl(0.62, 0.62, 0.14, "#94a3b8", { m: 0.7, r: 0.3, seg: 6 }), 0, -0.07, 0)); eff.add(at(X.cyl(0.08, 0.08, 0.5, "#475569", { m: 0.6 }), 0, -0.55, 0));
  const CUP0 = X.col("#1e293b"), CUP1 = X.col("#16a34a"), cupM = own(X, "#1e293b", { r: 0.6 }), cup = X.cyl(0.2, 0.13, 0.14, cupM, { seg: 20 }); cup.position.y = -0.69; eff.add(cup); X.tag(eff, "Хөдлөх тавцан + вакуум аяга Ø20 мм (хүлцэл ±8 мм)");
  /* ---- тууз, камер, хайрцаг ---- */
  const cz = sz(DL.ycon), [bcv, bc] = canvas(64, 64); bc.fillStyle = "#334155"; bc.fillRect(0, 0, 64, 64); bc.fillStyle = "#3f4c5e"; bc.fillRect(0, 0, 8, 64);
  const btex = ctex(bcv); btex.wrapS = btex.wrapT = T.RepeatWrapping; btex.repeat.set(30, 1);
  const belt = new T.Mesh(new T.BoxGeometry(14.6, 0.12, 3.0), own(X, "#ffffff", { r: 0.8, map: btex })); belt.position.set(0, 1.94, cz); X.g.add(belt);
  X.add(X.box(14.8, 1.88, 2.8, "#64748b", { m: 0.5, r: 0.4 }), 0, 0.02, cz); X.tag(belt, "Тэжээх тууз: инкремент энкодер (1 имп = 0.1 мм) — эд ангийн байрлалыг камерын дараа энкодероор мөрдөнө");
  const win = new T.Mesh(new T.PlaneGeometry(1, 2.9), basic(X, "#22c55e", 0.22)); win.rotation.x = -Math.PI / 2; win.position.set(0, 2.012, cz); X.g.add(win); X.tag(win, "Мөрдөлтийн цонх [x₀, x₁]: робот зөвхөн энд шүүрнэ");
  const camG = new T.Group(); X.add(camG, sx(DL.xcam), 0, cz); camG.add(at(X.box(0.15, 4.6, 0.15, "#475569"), 0, 0, -1.62)); camG.add(at(X.box(0.15, 0.15, 1.7, "#475569"), 0, 4.5, -0.8)); camG.add(at(X.box(0.5, 0.4, 0.5, "#0f172a", { r: 0.4 }), 0, 4.2, 0));
  const fr = new T.Mesh(new T.ConeGeometry(1.5, 2.2, 4, 1, true), basic(X, "#38bdf8", 0.12)); fr.position.set(0, 3.0, 0); fr.rotation.y = Math.PI / 4; camG.add(fr); X.tag(camG, "Камер (машины хараа): эд ангийн x, y-г хэмжиж туузны энкодерын тоололтой холбоно; хоцролт t_lat");
  const boxG = new T.Group(); X.add(boxG, sx(DL.box[0]), 2.14, sz(DL.box[1])); X.add(X.box(4.5, 2.14, 2.0, "#94a3b8", { m: 0.4 }), sx(DL.box[0]), 0, sz(DL.box[1]));
  boxG.add(at(X.box(3.2, 0.06, 1.9, "#c2a06b", { r: 0.8 }), 0, 0, 0)); [[0, 0.95, 3.2, 0.06], [0, -0.95, 3.2, 0.06], [1.6, 0, 0.06, 1.9], [-1.6, 0, 0.06, 1.9]].forEach(([x, z, w, d]) => boxG.add(at(X.box(w, 0.35, d, "#c2a06b", { r: 0.8 }), x, 0, z)));
  X.tag(boxG, "Хайрцаг (тавиур): хэв дүүрэхэд солигдоно (1.0 с — энэ хугацаанд тавих боломжгүй)");
  const pm = X.mat("#e11d48", { r: 0.45 }), pg = new T.CylinderGeometry(0.2, 0.2, 0.15, 16); pg.translate(0, 0.075, 0);
  const parts = new T.InstancedMesh(pg, pm, NP); parts.castShadow = true; X.g.add(parts); const inBox = new T.InstancedMesh(pg, pm, NB); boxG.add(inBox);
  const m4 = new T.Matrix4(), Z0 = new T.Matrix4().makeScale(0, 0, 0);
  /* ---- ажлын бүс (нэг удаа) ---- */
  function buildWS() {
    const NR = 11, NS = 30, pos = [], idx = [], o = [0, 0, 0];
    for (let k = 0; k < NR; k++) { const z = -650 - k * 50; for (let j = 0; j <= NS; j++) { const ph = j / NS * TAU, c = Math.cos(ph), s = Math.sin(ph); let lo = 0, hi = 900; if (!dlIK(0, 0, z, o)) hi = 0; for (let it = 0; it < 12 && hi > 0; it++) { const m = (lo + hi) / 2; if (dlIK(m * c, m * s, z, o)) lo = m; else hi = m; } pos.push(sx(lo * c), sy(z), sz(lo * s)); } }
    for (let k = 0; k < NR - 1; k++) for (let j = 0; j < NS; j++) { const a = k * (NS + 1) + j, b = a + NS + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    wsM = new T.Mesh(g, own(X, "#22d3ee", { op: 0.16, side: true, e: "#0891b2", ei: 0.4 })); wsM.renderOrder = 4; X.g.add(wsM); X.tag(wsM, "Ажлын бүс: IK шийдтэй ба θ ∈ [−40°, 86°] байх цэгүүдийн хил (z = −650 … −1150 мм)");
  }
  buildWS();
  /* ---- робот зурах ---- */
  function drawRobot(x, y, z) {
    if (!dlIK(x, y, z, th)) return false;
    for (let i = 0; i < 3; i++) {
      const u = DL_U[i], c = Math.cos(th[i]), s = Math.sin(th[i]), Sx = u[0] * 200, Sy = u[1] * 200, Ex = u[0] * (200 + DL.rf * c), Ey = u[1] * (200 + DL.rf * c), Ez = -DL.rf * s;
      rodTo(up[i], sx(Sx), sy(0), sz(Sy), sx(Ex), sy(Ez), sz(Ey), 0.11);
      const Wx = x + u[0] * 50, Wy = y + u[1] * 50, tx = -u[1] * 40, ty = u[0] * 40;
      rodTo(lo[2 * i], sx(Ex + tx), sy(Ez), sz(Ey + ty), sx(Wx + tx), sy(z), sz(Wy + ty), 0.035); rodTo(lo[2 * i + 1], sx(Ex - tx), sy(Ez), sz(Ey - ty), sx(Wx - tx), sy(z), sz(Wy - ty), 0.035);
    }
    eff.position.set(sx(x), sy(z) + 0.84, sz(y)); return true;
  }
  /* ---- замнал ---- */
  // A → A+h → B+h → B (25–305–25 хэлбэр), нэг трапец профиль; үеийн хурд ω_lim-ээс хэтэрвэл хугацааг сунгана
  const mkTr = () => ({ A: [0, 0, 0], B: [0, 0, 0], h: 0, l2: 0, S: 0, T0: 0, k: 1, T: 0, wmax: 0 });
  const cpTr = (d, s) => { for (let i = 0; i < 3; i++) { d.A[i] = s.A[i]; d.B[i] = s.B[i]; } d.h = s.h; d.l2 = s.l2; d.S = s.S; d.T0 = s.T0; d.k = s.k; d.T = s.T; d.wmax = s.wmax; return d; };
  const _q = [0, 0, 0], _pv = [0, 0, 0], TRS = mkTr(), TRP = mkTr(), TRQ = mkTr(), C0 = [0, 0, 0], B0 = [0, 0, 0], CB = [0, 0, 0], CAND = [];
  // tr — дахин ашиглах буфер (tick дотор шинэ массив үүсгэхгүй)
  function plan(A, B, h, tr = mkTr()) {
    const v = +P.vmax * 1000, a = +P.amax * 1000, l2 = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), S = h + l2 + h, T0 = trapT(S, v, a);
    for (let i = 0; i < 3; i++) { tr.A[i] = A[i]; tr.B[i] = B[i]; } tr.h = h; tr.l2 = l2; tr.S = S; tr.T0 = T0; tr.k = 1; tr.T = T0; tr.wmax = 0; const q = _q, pv = _pv, N = 18;
    for (let j = 0; j <= N; j++) { const u = T0 * j / N; trPt(tr, u, q); if (!dlIK(q[0], q[1], q[2], tq)) return null; if (j) for (let i = 0; i < 3; i++) tr.wmax = Math.max(tr.wmax, Math.abs(tq[i] - pv[i]) / (T0 / N)); pv[0] = tq[0]; pv[1] = tq[1]; pv[2] = tq[2]; }
    tr.k = Math.max(1, tr.wmax / DL.wLim); tr.T = T0 * tr.k; return tr;
  }
  function trPt(tr, u, o) {
    const s = trapS(u, tr.S, +P.vmax * 1000, +P.amax * 1000), A = tr.A, B = tr.B, h = tr.h;
    if (s <= h) { o[0] = A[0]; o[1] = A[1]; o[2] = A[2] + s; }
    else if (s <= h + tr.l2) { const f = tr.l2 > 0 ? (s - h) / tr.l2 : 1; o[0] = lerp(A[0], B[0], f); o[1] = lerp(A[1], B[1], f); o[2] = lerp(A[2], B[2], f) + h; }
    else { o[0] = B[0]; o[1] = B[1]; o[2] = B[2] + Math.max(0, tr.S - s); }
    return o;
  }
  /* ---- үйлдвэрлэлийн симуляц ---- */
  const PAT = { "2x2": [2, 2], "3x2": [3, 2], "4x3": [4, 3] }, pat = () => PAT[P.pat] || PAT["3x2"];
  const cell = (n, o = [0, 0, 0]) => { const [c, r] = pat(), i = n % c, j = Math.floor(n / c) % r; o[0] = DL.box[0] + (i - (c - 1) / 2) * 75; o[1] = DL.box[1] + (j - (r - 1) / 2) * 70; o[2] = DL.zb; return o; };
  const nCells = () => { const [c, r] = pat(); return c * r; };
  function newS() { R = rng(seed); return { t: 0, nextTry: 0, Xb: 0, vact: +P.vb, parts: [], nextA: 0.5, picked: 0, missed: 0, fails: 0, oob: 0, boxN: 0, boxCh: 0, boxes: 0, rob: { st: "idle", tr: null, t0: 0, until: 0, hold: null, tgt: null }, cyc: [], tw: 0, lastPick: 0 }; }
  const vNow = (t) => +P.vb * (1 + 0.04 * Math.sin(TAU * t / 7.3 + seed % 7) + 0.015 * Math.sin(TAU * t / 1.9));
  // робот «мэдэж байгаа» эд ангийн байрлалын таамаг (мөрдөлтийн аргаас хамаарна)
  function est(p, t) {
    const lat = +P.lat / 1000, tk = P.trk;
    if (tk === "nom") return p.xd + +P.vb * (t - p.td + lat);
    const xNow = p.xd + (S.Xb - p.Xbd) + (tk === "enc" ? S.vact * lat : 0); return xNow + S.vact * (t - S.t);
  }
  function choose() {
    const rb = S.rob, C = C0, w0 = +P.w0, w1 = +P.w1; C[0] = ef[0]; C[1] = ef[1]; C[2] = ef[2];
    CAND.length = 0; for (const p of S.parts) if (p.st === 0 && p.det) { p.ex = est(p, S.t); CAND.push(p); } CAND.sort((a, b) => b.ex - a.ex);
    for (const p of CAND) {
      let tI = S.t + 0.25, tr = null;
      for (let it = 0; it < 6; it++) { B0[0] = est(p, tI); B0[1] = p.yd; B0[2] = DL.zc; tr = plan(C, B0, +P.h, TRS); if (!tr) break; tI = S.t + tr.T; }
      if (!tr) { continue; }
      let xI = est(p, tI);
      if (xI > w1) continue;
      if (xI < w0) { const vv = P.trk === "nom" ? +P.vb : S.vact; tI = S.t + (w0 - est(p, S.t)) / Math.max(1, vv); B0[0] = w0; B0[1] = p.yd; B0[2] = DL.zc; tr = plan(C, B0, +P.h, TRS); if (!tr) continue; xI = w0; }
      p.st = 1; rb.tgt = p; rb.tr = cpTr(TRP, tr); rb.t0 = Math.max(S.t, tI - tr.T); rb.st = "move"; rb.kind = "pick"; return true;
    }
    return false;
  }
  function stepS(h) {
    S.t += h; const v = vNow(S.t); S.vact = v; S.Xb += v * h; const rb = S.rob;
    if (S.t >= S.nextA && S.parts.length < NP) { const lam = +P.rate / 60, gapT = 70 / Math.max(10, +P.vb); S.parts.push({ x: -720, y: DL.ycon + (R() - 0.5) * 200, det: false, st: 0, xd: 0, yd: 0, td: 0, Xbd: 0 }); S.nextA = S.t + Math.max(gapT, -Math.log(1 - R()) / lam); }
    for (const p of S.parts) {
      if (p.st <= 1 || p.st === 4) p.x += v * h;
      if (!p.det && p.x >= DL.xcam) { const lat = +P.lat / 1000; p.det = true; p.xd = p.x - v * lat + R.g() * 0.5; p.yd = p.y + R.g() * 0.5; p.td = S.t; p.Xbd = S.Xb; }
      if (p.st === 0 && p.x > +P.w1 + 5) { p.st = 4; S.missed++; }
      if (p.st === 1 && p.x > +P.w1 + 60 && rb.tgt === p) { p.st = 4; S.missed++; rb.st = "idle"; rb.tgt = null; }
    }
    if (S.boxCh > 0) { S.boxCh -= h; if (S.boxCh <= 0) { S.boxN = 0; S.boxes++; } }
    if (rb.st === "idle") { if (rb.hold) { const tr = S.boxCh <= 0 ? plan(ef, cell(S.boxN, CB), +P.h, TRQ) : null; if (tr) { rb.tr = tr; rb.t0 = S.t; rb.st = "move"; rb.kind = "place"; } } else if (S.t >= S.nextTry) { S.nextTry = S.t + 0.02; choose(); } }
    else if (rb.st === "move") {
      const u = S.t - rb.t0; if (u >= 0) { trPt(rb.tr, Math.min(u, rb.tr.T) / rb.tr.k, ef); }
      if (u >= rb.tr.T) {
        if (rb.kind === "pick") { const p = rb.tgt, err = p ? Math.hypot(p.x - ef[0], p.y - ef[1]) : 1e9; rb.err = err;
          if (p && p.st === 1 && err <= DL.tol) { rb.hold = p; p.st = 2; } else { if (p && p.st === 1) p.st = 0; S.fails++; } rb.tgt = null; rb.st = "dwell"; rb.until = S.t + +P.tg / 1000; }
        else { rb.st = "dwell"; rb.until = S.t + +P.tg / 1000; rb.rel = true; }
      }
    } else if (rb.st === "dwell") {
      if (!rb.rel) ef[0] += (P.trk === "nom" ? +P.vb : v) * h;    // шүүрэх үед туузыг дагана
      if (S.t >= rb.until) { if (rb.rel) { rb.rel = false; const p = rb.hold; if (p) { p.st = 3; S.picked++; S.cyc.push(S.t - S.lastPick); S.lastPick = S.t; if (S.cyc.length > 40) S.cyc.shift(); } rb.hold = null; S.boxN++; if (S.boxN >= nCells()) S.boxCh = 1.0; } rb.st = "idle"; }
    }
    if (rb.hold) { rb.hold.x = ef[0]; rb.hold.y = ef[1]; }
    let j = 0; for (const p of S.parts) if (p.st !== 3 && p.x < 720) S.parts[j++] = p; S.parts.length = j;
  }
  /* ---- 25–305–25 сорил ---- */
  function startTest() {
    const A = [-152.5, 0, DL.zc], B = [152.5, 0, DL.zc], t1 = plan(A, B, 25), t2 = plan(B, A, 25);
    if (!t1 || !t2) { X.note("25–305–25 зам ажлын бүсээс гарлаа", true); return; }
    test = { t: 0, legs: [t1, t2], Tc: t1.T + t2.T + 2 * (+P.tg / 1000), w: Math.max(t1.wmax, t2.wmax) / Math.max(t1.k, t2.k) };
    prodOn = false; X.act("run", { on: false }); X.act("test", { on: true });
    X.chartCfg({ x: "t, с", y: "Үеийн өнцөг θ, °", type: "line", series: [{ n: "θ₁", c: "#2563eb" }, { n: "θ₂", c: "#e11d48" }, { n: "θ₃", c: "#16a34a" }], lines: [] });
    const pts = [[], [], []], q = [0, 0, 0]; let tt = 0;
    for (const tr of test.legs) { for (let j = 0; j <= 40; j++) { const u = tr.T * j / 40; trPt(tr, u / tr.k, q); if (dlIK(q[0], q[1], q[2], tq)) for (let i = 0; i < 3; i++) pts[i].push([+(tt + u).toFixed(4), +(tq[i] * R2D).toFixed(2)]); } tt += tr.T + +P.tg / 1000; }
    pts.forEach((p, i) => X.plotSet(i, p));
    const cpm = 60 / test.Tc, kmax = Math.max(t1.k, t2.k);
    last = { kind: "test", Tc: test.Tc, cpm, w: Math.max(t1.wmax, t2.wmax) / kmax, k: kmax };
    X.row(["25–305–25", "—", "—", "—", `a = ${P.amax} м/с², v = ${P.vmax} м/с`, Math.round(cpm), "—", +test.Tc.toFixed(3), +last.w.toFixed(1)]); X.step(1);
    X.result(`<b>25–305–25 сорил:</b> мөчлөг (нааш, цааш + 2×${P.tg} мс зогсолт) <b>${nf(test.Tc, 3)} с</b> → <b>${nf(cpm, 0)} мөчлөг/мин</b>. Үеийн хамгийн их хурд ${nf(last.w, 1)} рад/с` + (kmax > 1.001 ? ` — хязгаар ${DL.wLim} рад/с-ээс хэтэрсэн тул хугацааг ×${nf(kmax, 2)} сунгав (хугацааны масштаблал).` : ` (хязгаар ${DL.wLim} рад/с дотор).`) + " Хурдатгалыг өсгөхөд мөчлөг √a-тай урвуу хамааралтай богиносно (гурвалжин профиль).");
  }
  function prodChart() { X.chartCfg({ x: "t, с", y: "шүүрэлт/мин · алдсан %", type: "line", series: [{ n: "Шүүрэлт/мин (сүүлийн 20 с)", c: "#2563eb" }, { n: "Алдсан %", c: "#e11d48" }], lines: [] }); }
  function rate20() { return S.cyc.length ? 60 / mean(S.cyc.slice(-15)) : 0; }
  function mean(a) { return a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN; }
  function prodRow(tag) {
    const tot = S.picked + S.missed, pm = S.t > 1 ? S.picked / S.t * 60 : 0, mp = tot ? S.missed / tot * 100 : 0;
    stat = { pm, mp, t: S.t };
    X.row([tag, +P.vb, +P.rate, `${P.w0}…${P.w1}`, { enc: "энкодер", nom: "нэрлэсэн хурд", lat: "хоцролт нөхөөгүй" }[P.trk], +pm.toFixed(1), +mp.toFixed(1), S.cyc.length ? +mean(S.cyc).toFixed(3) : "—", "—"]);
    X.step(2); if (S.t > 30 && mp <= 2) X.step(3); if (P.trk !== "enc") X.step(4);
    X.result(`<b>Үйлдвэрлэл ${nf(S.t, 0)} с:</b> шүүрсэн ${S.picked}, алдсан ${S.missed} (<b>${nf(mp, 1)} %</b>), шүүж чадаагүй оролдлого ${S.fails}; гарц <b>${nf(pm, 1)} ш/мин</b> (ирэлт ${P.rate} ш/мин), хайрцаг ${S.boxes} (${P.pat}). ` +
      (mp > 2 ? (S.fails > S.missed * 0.3 ? "Ихэнх алдагдал нь <b>байрлалын алдаа</b>: мөрдөлтийн аргаа шалга (энкодер, хоцролтын нөхөлт)." : "Ихэнх нь <b>цонхноос гарсан</b>: туузны хурдыг бууруулах, цонхыг уртасгах (ажлын бүсийн дотор), хурдатгал нэмэх, өргөх өндрийг багасгах.") : "Зорилт (алдсан ≤ 2 %) хангагдлаа."));
  }
  function drawParts() {
    let n = 0; for (const p of S.parts) { if (n >= NP) break; m4.makeTranslation(sx(p.x), p.st === 2 ? sy(ef[2]) : 2.0, sz(p.y)); parts.setMatrixAt(n++, m4); }
    for (; n < NP; n++) parts.setMatrixAt(n, Z0); parts.instanceMatrix.needsUpdate = true;
    const k = S.boxCh > 0 ? nCells() : S.boxN; for (let i = 0; i < NB; i++) { if (i < k) { const c = cell(i, CB); m4.makeTranslation(sx(c[0] - DL.box[0]), 0.06, sz(c[1] - DL.box[1])); inBox.setMatrixAt(i, m4); } else inBox.setMatrixAt(i, Z0); } inBox.instanceMatrix.needsUpdate = true;
    boxG.position.x = sx(DL.box[0]) + (S.boxCh > 0 ? (1 - S.boxCh) * 6 : 0);
  }
  function setWin() { const w0 = +P.w0, w1 = Math.max(+P.w1, w0 + 10); win.scale.x = sx(w1 - w0); win.position.x = sx((w0 + w1) / 2); }
  const I = {
    title: "Дельта робот: хаалттай IK/FK, ажлын бүс, 25–305–25 сорил, туузны мөрдөлтөөр шүүрч хайрцаглах",
    goal: "Параллель <b>дельта робот</b>ын урвуу кинематикийг (гар бүрийн өнцөг — хаалттай хэлбэр) ба шууд кинематикийг (<b>гурван бөмбөрцгийн огтлолцол</b>) шалгаж, <b>ажлын бүс</b>ийг үзнэ; <b>25–305–25</b> стандарт мөчлөгөөр хурдатгал, хурдны хязгаар ба үеийн хурдны хязгаарын нөлөөг хэмжинэ. Дараа нь хөдөлгөөнт туузнаас санамсаргүй ирэх эд ангийг <b>камер + энкодерын мөрдөлт</b>ээр (уулзах цэгийг давталтаар урьдчилан тооцох) шүүрч хайрцаглан, <b>мөрдөлтийн цонх</b>, туузны хурд, өргөх өндөр, хурдатгалыг тааруулж <b>минутад шүүрэх тоо</b>-г өсгөн <b>алдсан хувь</b>-ийг ≤ 2 % болгоно.",
    kit: ["Дельта робот: R_b = 200, r_e = 50, rf = 350, re = 800 мм; 3 AC серво", "Вакуум аяга Ø20 мм, эжектор (шүүрэх/суллах хугацаа t_g)", "Тэжээх тууз + инкремент энкодер (мөрдөлт)", "Машины харааны камер (хоцролт t_lat)", "Хайрцаг/тавиур (хэв 2×2, 3×2, 4×3)"],
    theory: "<p><b>Урвуу кинематик</b> (хаалттай хэлбэр): гар бүрийн хавтгайд (−120°, 0, +120° эргүүлсэн координат) тохой нь (0, −R_b + r_f·cosθ, −r_f·sinθ) тойрог дээр, мөн тавцангийн үе E′-ээс re зайд байх ёстой — тойрог ба бөмбөрцгийн огтлолцол → <b>θ = atan(−z_J/(y₁ − y_J))</b>; дискриминант < 0 бол цэг хүрэхгүй.</p>" +
      "<p><b>Шууд кинематик</b>: тохойнуудыг тавцангийн r_e-ээр шилжүүлсэн гурван цэгийг төв болгосон re радиустай <b>гурван бөмбөрцгийн огтлолцол</b> — хоёр шугаман тэгшитгэл + нэг квадрат; доод шийдийг сонгоно. IK → FK давтахад алдаа ~10⁻¹² мм. Параллелограмм нь тавцанг үргэлж хэвтээ байлгадаг тул 3 серво = 3 шилжилтийн чөлөө.</p>" +
      "<p><b>25–305–25</b>: 25 мм дээш, 305 мм хэвтээ, 25 мм доош ба буцах — дельта роботуудын жишиг мөчлөг (үйлдвэрлэгчийн каталог, ~0.3–0.5 с). Нэг трапец/гурвалжин профиль: S ≥ v²/a бол T = S/v + v/a, үгүй бол T = 2√(S/a). Үеийн хурд |dθ/dt| > ω_lim бол хугацааг масштаблана.</p>" +
      "<p><b>Тууз мөрдөлт</b>: камер эд ангийг x_cam-д хэмжиж, туузны энкодерын тоолол X_b-тай холбоно: x(t) = x_cam + (X_b(t) − X_b(t_cam)) + v·t_lat. Уулзах мөч t_I = t + T_зам(x(t_I)) — тогтмол цэгийн давталт (5–6 алхамд нийлнэ). Цонхны x₀-оос өмнө бол хүлээнэ, x₁-ээс хойш бол алгасна. Энкодергүй «нэрлэсэн хурд»-аар таамаглахад туузны хурдны хэлбэлзэл (±4 %) алдааг хуримтлуулна; камерын хоцролтыг нөхөхгүй бол v·t_lat алдаа гарна.</p>",
    safety: "Дельта робот 10 м/с хүртэл хурдтай — хашлагатай эсийн хаалганы түгжээ (ISO 10218-2), гэрлийн хөшиг заавал; заах горимд хурд ≤ 250 мм/с (T1). Вакуумын тасралтаар эд анги шидэгдэж болно — нүдний шил. Туузыг зогсоохгүйгээр эсэд орохгүй, LOTO.",
    steps: ["Ажлын бүсийг үзэж, IK/FK-г «FK ⇄ IK шалгах»-аар баталгаажуулна", "25–305–25 сорилоор мөчлөгийн хугацаа ба үеийн хурдыг хэмжинэ", "Туузны хурд, ирэлтийн давтамжийг тохируулж үйлдвэрлэл ажиллуулж бүртгэнэ", "Мөрдөлтийн цонх, өргөх өндөр, хурдатгалыг тааруулж ≥ 30 с ажиллуулахад алдсан ≤ 2 % болгоно", "Мөрдөлтийн аргыг (энкодер / нэрлэсэн хурд / хоцролт нөхөөгүй) сольж харьцуулна", "Хайрцаглах хэвийг сольж гарцад нөлөөг бүртгэнэ"],
    params: [
      { k: "vb", n: "Туузны хурд v_b", u: "мм/с", min: 50, max: 800, step: 10, v: 250 },
      { k: "rate", n: "Эд ангийн ирэлт", u: "ш/мин", min: 20, max: 240, step: 5, v: 90 },
      { k: "w0", n: "Мөрдөлтийн цонх x₀", u: "мм", min: -450, max: 0, step: 10, v: -300 },
      { k: "w1", n: "Мөрдөлтийн цонх x₁", u: "мм", min: 0, max: 500, step: 10, v: 300 },
      { k: "h", n: "Өргөх өндөр h", u: "мм", min: 10, max: 100, step: 5, v: 25 },
      { k: "amax", n: "Хурдатгалын хязгаар a", u: "м/с²", min: 5, max: 150, step: 5, v: 50 },
      { k: "vmax", n: "Хурдны хязгаар v", u: "м/с", min: 0.5, max: 10, step: 0.5, v: 5 },
      { k: "tg", n: "Вакуум шүүрэх/суллах t_g", u: "мс", min: 20, max: 200, step: 10, v: 60 },
      { k: "pat", n: "Хайрцаглах хэв", opts: [["2x2", "2 × 2"], ["3x2", "3 × 2"], ["4x3", "4 × 3"]], v: "3x2" },
      { k: "trk", n: "Мөрдөлтийн арга", opts: [["enc", "Камер + энкодер, хоцролт нөхсөн"], ["nom", "Камер + нэрлэсэн хурд (энкодергүй)"], ["lat", "Камер + энкодер, хоцролт нөхөөгүй"]], v: "enc" },
      { k: "lat", n: "Камерын хоцролт t_lat", u: "мс", min: 0, max: 200, step: 10, v: 60 },
      { k: "ws", n: "Ажлын бүсийг харуулах", bool: true, v: true },
    ],
    actions: [{ k: "run", n: "Үйлдвэрлэл эхлүүлэх / зогсоох", icon: "play", pri: true }, { k: "test", n: "25–305–25 сорил", icon: "timer" }, { k: "fk", n: "FK ⇄ IK шалгах", icon: "check" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ дараалал (seed)", icon: "reset" }],
    chart: { x: "t, с", y: "шүүрэлт/мин · алдсан %", type: "line", series: [{ n: "Шүүрэлт/мин (сүүлийн 20 с)", c: "#2563eb" }, { n: "Алдсан %", c: "#e11d48" }] },
    cols: ["Горим", "v_тууз, мм/с", "Ирэлт, ш/мин", "Цонх, мм", "Мөрдөлт", "Гарц, ш/мин", "Алдсан, %", "Мөчлөг, с", "ω_max, рад/с"],
    view: { pos: [5, 12.5, 21], target: [0, 6.2, 0] },
    reset() { S = newS(); test = null; prodOn = false; stat = null; last = null; ef = [0, 0, -850]; setWin(); wsM.visible = !!P.ws; prodChart(); X.result(null); X.act("run", { on: false }); X.act("test", { on: false }); drawRobot(ef[0], ef[1], ef[2]); drawParts(); },
    onParam(k) {
      if (k === "ws") { wsM.visible = !!P.ws; X.step(0); return; }
      if (k === "w0" || k === "w1") { setWin(); const o = [0, 0, 0]; for (const x of [+P.w0, +P.w1]) for (const y of [DL.ycon - 100, DL.ycon + 100]) if (!dlIK(x, y, DL.zc, o)) { X.note(`Цонхны булан (${x}, ${y}) мм ажлын бүсээс гадна — тэнд шүүрэх боломжгүй`, true); return; } }
      if (k === "pat") { S.boxN = 0; }
    },
    onAction(k) {
      if (k === "run") { prodOn = !prodOn; test = null; X.act("test", { on: false }); X.act("run", { on: prodOn }); if (prodOn) { S = newS(); prodChart(); X.step(2); } else if (S.t > 1) prodRow("Үйлдвэрлэл"); }
      else if (k === "test") { if (test) { test = null; X.act("test", { on: false }); } else startTest(); }
      else if (k === "fk") {
        const r = rng(seed ^ 0x9e3779b9), o = [0, 0, 0], q = [0, 0, 0]; let n = 0, emax = 0, ep = 0;
        for (let j = 0; j < 200; j++) { const t1 = lerp(-0.3, 1.2, r()), t2 = lerp(-0.3, 1.2, r()), t3 = lerp(-0.3, 1.2, r()); if (!dlFK(t1, t2, t3, o)) continue; if (!dlIK(o[0], o[1], o[2], q)) continue; n++; emax = Math.max(emax, Math.abs(q[0] - t1), Math.abs(q[1] - t2), Math.abs(q[2] - t3)); }
        const pt = [120, -180, DL.zc]; dlIK(pt[0], pt[1], pt[2], q); dlFK(q[0], q[1], q[2], o); ep = Math.hypot(o[0] - pt[0], o[1] - pt[1], o[2] - pt[2]);
        X.row(["FK ⇄ IK", "—", "—", "—", `${n} санамсаргүй θ`, "—", "—", "—", `|Δθ|max = ${emax.toExponential(1)} рад`]); X.step(0);
        X.result(`<b>FK ⇄ IK:</b> ${n} санамсаргүй өнцгийн гурвалд FK → IK буцаахад хамгийн их зөрүү <b>${emax.toExponential(2)} рад</b>; цэг (120, −180, ${DL.zc}) мм: θ = (${q.map((v) => nf(v * R2D, 2)).join("°, ")}°), FK буцаалтын алдаа ${ep.toExponential(2)} мм. Хаалттай шийд давталтгүй тул бодит хугацааны хянагчид тохиромжтой.`);
      }
      else if (k === "rec") { if (test && last) X.row(["25–305–25", "—", "—", "—", `a = ${P.amax}, v = ${P.vmax}`, Math.round(last.cpm), "—", +last.Tc.toFixed(3), +last.w.toFixed(1)]); else prodRow(prodOn ? "Үйлдвэрлэл (явж буй)" : "Үйлдвэрлэл"); }
      else if (k === "new") { seed = newSeed(); S = newS(); X.note(`Шинэ эд ангийн дараалал (seed ${seed})`); }
    },
    tick(dt) {
      dt = Math.min(0.05, dt);
      if (test) {
        test.t += dt; let u = test.t % test.Tc; const tg = +P.tg / 1000; const [t1, t2] = test.legs;
        if (u < t1.T) trPt(t1, u / t1.k, ef); else if ((u -= t1.T) < tg) trPt(t1, t1.T0, ef); else if ((u -= tg) < t2.T) trPt(t2, u / t2.k, ef); else trPt(t2, t2.T0, ef);
      } else if (prodOn) {
        const n = Math.ceil(dt / 0.004), h = dt / n; for (let j = 0; j < n; j++) stepS(h);
        btex.offset.x = -(S.Xb / 100 / 14.6 * 30) % 1;
        if (g1(dt)) { const tot = S.picked + S.missed; X.plot(0, +S.t.toFixed(1), +rate20().toFixed(1)); X.plot(1, +S.t.toFixed(1), tot ? +(S.missed / tot * 100).toFixed(1) : 0); }
      }
      if (!drawRobot(ef[0], ef[1], ef[2])) { ef[0] *= 0.9; ef[1] *= 0.9; ef[2] = -850; }
      cupM.color.copy(S.rob.hold ? CUP1 : CUP0);
      if (g20(dt)) drawParts();
    },
    read() {
      const r = [["Тавцан (x, y, z)", `${nf(ef[0], 0)}, ${nf(ef[1], 0)}, ${nf(ef[2], 0)}`, "мм"], ["θ₁, θ₂, θ₃", th.map((v) => nf(v * R2D, 1)).join(" · "), "°"]];
      if (dlFK(th[0], th[1], th[2], fk)) r.push(["FK(θ) − цэг", nf(Math.hypot(fk[0] - ef[0], fk[1] - ef[1], fk[2] - ef[2]) * 1000, 3), "мкм"]);
      if (test && last) r.push(["25–305–25 мөчлөг", nf(last.Tc, 3), "с"], ["Мөчлөг/мин", nf(last.cpm, 0)], ["Үеийн ω_max", nf(last.w, 1), "рад/с"]);
      else { const tot = S.picked + S.missed; r.push(["Ажилласан хугацаа", nf(S.t, 0), "с"], ["Шүүрсэн / алдсан", `${S.picked} / ${S.missed}`], ["Гарц", nf(S.t > 1 ? S.picked / S.t * 60 : 0, 1), "ш/мин"], ["Алдсан хувь", nf(tot ? S.missed / tot * 100 : 0, 1), "%"], ["Туузны бодит хурд", nf(S.vact, 0), "мм/с"], ["Сүүлийн шүүрэлтийн алдаа", nf(S.rob.err, 1), "мм"]); }
      return r;
    },
    busy: () => prodOn || !!test,
    snap: () => ({ seed, prodOn, test: !!test }),
    // хамтрагчийн snapshot 1.2 с тутам ирнэ: seed өөрчлөгдсөн, эсвэл үйлдвэрлэл/сорил шинээр эхэлсэн үед л дахин эхлүүлнэ
    load(s) {
      if (!s || !Number.isFinite(+s.seed)) return;
      const sd = +s.seed >>> 0, po = !!s.prodOn && !s.test, newSeedIn = sd !== seed;
      if (newSeedIn || (po && !prodOn) || !S) { seed = sd; S = newS(); }
      if (s.test) { if (!test || newSeedIn) startTest(); }
      else { if (test) { test = null; X.act("test", { on: false }); } if (prodOn !== po) { prodOn = po; X.act("run", { on: prodOn }); } }
    },
    dispose() { rodG.dispose(); pg.dispose(); },
  };
  return I;
};

/* ======================= sfc — эргэдэг ширээт станцын GRAFCET (IEC 60848) засварлагч ба хувьслын дүрэм ======================= */
// Оролт (мэдрэгч, товч), гаралт (гүйцэтгэх), дотоод бит. INIT = DU·PU·EI·LI·POS (бүх механизм анхны байрлалд)
const SF_IN = ["START", "STOP", "AUTO", "SGL", "MAN", "INIT", "POS", "B0", "B1", "B2", "B3", "BAD", "MAG", "LI", "LO", "DU", "DD", "PU", "PD", "EI", "EO"];
const SF_OUT = ["IDX", "LOAD", "SPN", "DDN", "PDN", "EJ", "REJ", "LRUN"];
const SF_MEM = ["M1", "M2", "M3", "M4"];
const SF_DESC = { START: "Эхлүүлэх товч", STOP: "Зогсоох (мөчлөгийн төгсгөлд)", AUTO: "Горим: автомат", SGL: "Горим: нэг мөчлөг", MAN: "Горим: гар", INIT: "Бүх механизм анхны байрлалд", POS: "Ширээ байрлалдаа (±1.5°)", B0: "S0 ачих байрлалд эд анги", B1: "S1 өрөмдөхөд эд анги", B2: "S2 шалгахад эд анги", B3: "S3 буулгахад эд анги", BAD: "S3 дээрх эд анги гологдлын тэмдэгтэй", MAG: "Тэжээгчид эд анги бий", LI: "Ачих түлхэгч буцсан", LO: "Ачих түлхэгч гарсан", DU: "Өрөм дээд байрлалд", DD: "Өрөм доод байрлалд", PU: "Шалгуур дээд", PD: "Шалгуур доод (нүх бүрэн)", EI: "Буулгах түлхэгч буцсан", EO: "Буулгах түлхэгч гарсан",
  IDX: "Ширээ эргүүлэх мотор", LOAD: "Ачих түлхэгч (моностабиль)", SPN: "Өрмийн шпиндель", DDN: "Өрмийг доош тэжээх", PDN: "Шалгуурыг буулгах", EJ: "Буулгах түлхэгч", REJ: "Гологдлын хаалт", LRUN: "«Ажиллаж байна» дохиоллын гэрэл" };
// Бэлдэц программууд: [алхам: [id, init, "үйлдэл"]], [шилжилт: [from, to, нөхцөл]]
const SF_PRE = {
  par: { n: "Зэрэгцээ салаатай (зөв)", s: [[0, 1, ""], [1, 0, "IDX"], [2, 0, "LOAD"], [3, 0, ""], [4, 0, "SPN, DDN"], [5, 0, "SPN"], [6, 0, "PDN"], [7, 0, ""], [8, 0, ""], [9, 0, "REJ, EJ"], [10, 0, "EJ"], [12, 0, ""], [13, 0, ""], [20, 1, ""], [21, 0, "LRUN"]],
    t: [["0", "1", "X21*INIT"], ["1", "2,4,6,8", "↑POS"], ["2", "3", "LO+!MAG"], ["4", "5", "DD+!B1"], ["6", "7", "PD+T6>0.8+!B2"], ["8", "9", "B3*BAD"], ["8", "10", "!BAD"], ["9", "12", "EO"], ["10", "12", "EO+!B3"], ["3,5,7,12", "13", "LI*DU*PU*EI"], ["13", "1", "X21*!SGL"], ["13", "0", "!X21+SGL"], ["20", "21", "↑START*INIT*!MAN"], ["21", "20", "↑STOP+MAN+SGL*X13"]] },
  seq: { n: "Дараалсан (салаагүй, удаан)", s: [[0, 1, ""], [1, 0, "IDX"], [2, 0, "LOAD"], [3, 0, "SPN, DDN"], [4, 0, "SPN"], [5, 0, "PDN"], [6, 0, ""], [7, 0, "EJ"], [8, 0, "REJ, EJ"], [9, 0, ""], [20, 1, ""], [21, 0, "LRUN"]],
    t: [["0", "1", "X21*INIT"], ["1", "2", "↑POS"], ["2", "3", "LO+!MAG"], ["3", "4", "LI*(DD+!B1)"], ["4", "5", "DU"], ["5", "6", "PD+T5>0.8+!B2"], ["6", "7", "PU*!BAD"], ["6", "8", "PU*BAD"], ["7", "9", "EO+!B3"], ["8", "9", "EO"], ["9", "1", "EI*X21*!SGL"], ["9", "0", "EI*(!X21+SGL)"], ["20", "21", "↑START*INIT*!MAN"], ["21", "20", "↑STOP+MAN+SGL*X9"]] },
  nosync: { n: "Алдаатай: салааны синхрончлолгүй", s: [[0, 1, ""], [1, 0, "IDX"], [2, 0, "LOAD"], [3, 0, ""], [4, 0, "SPN, DDN"], [5, 0, "SPN"], [6, 0, "PDN"], [7, 0, ""], [8, 0, ""], [9, 0, "REJ, EJ"], [10, 0, "EJ"], [12, 0, ""], [20, 1, ""], [21, 0, "LRUN"]],
    t: [["0", "1", "X21*INIT"], ["1", "2,4,6,8", "↑POS"], ["2", "3", "LO+!MAG"], ["4", "5", "DD+!B1"], ["6", "7", "PD+T6>0.8+!B2"], ["8", "9", "B3*BAD"], ["8", "10", "!BAD"], ["9", "12", "EO"], ["10", "12", "EO+!B3"], ["5", "1", "DU*X21"], ["20", "21", "↑START*INIT*!MAN"], ["21", "20", "↑STOP+MAN"]] },
  noedge: { n: "Алдаатай: ↑POS-ийн оронд POS (түвшин)", s: [[0, 1, ""], [1, 0, "IDX"], [2, 0, "LOAD"], [3, 0, ""], [4, 0, "SPN, DDN"], [5, 0, "SPN"], [6, 0, "PDN"], [7, 0, ""], [8, 0, ""], [9, 0, "REJ, EJ"], [10, 0, "EJ"], [12, 0, ""], [13, 0, ""], [20, 1, ""], [21, 0, "LRUN"]],
    t: [["0", "1", "X21*INIT"], ["1", "2,4,6,8", "POS"], ["2", "3", "LO+!MAG"], ["4", "5", "DD+!B1"], ["6", "7", "PD+T6>0.8+!B2"], ["8", "9", "B3*BAD"], ["8", "10", "!BAD"], ["9", "12", "EO"], ["10", "12", "EO+!B3"], ["3,5,7,12", "13", "LI*DU*PU*EI"], ["13", "1", "X21*!SGL"], ["13", "0", "!X21+SGL"], ["20", "21", "↑START*INIT*!MAN"], ["21", "20", "↑STOP+MAN+SGL*X13"]] },
  empty: { n: "Хоосон (өөрөө зохиох)", s: [[0, 1, ""]], t: [] },
};
// нөхцөлийн илэрхийлэл → функц (eval ашиглахгүй): + ЭСВЭЛ, * БА, ! ҮГҮЙ, ↑/↓ ирмэг, Xn, Tn>v, ( ), 0/1
function sfParse(src) {
  const s = String(src || "").replace(/&/g, "*").replace(/\|/g, "+").replace(/[\/¬]/g, "!").replace(/\^/g, "↑").trim(), tk = [], re = /\s*(↑|↓|\(|\)|\*|\+|!|T\d+\s*>\s*\d+(?:\.\d+)?|[A-Za-z_][A-Za-z0-9_]*|[01])/y;
  if (!s) return { err: "нөхцөл хоосон" };
  let m, pos = 0; while (pos < s.length) { re.lastIndex = pos; m = re.exec(s); if (!m) break; tk.push(m[1].replace(/\s+/g, "")); pos = re.lastIndex; }
  if (pos < s.length && s.slice(pos).trim()) return { err: `«${s.slice(pos, pos + 6).trim()}» танигдсангүй` };
  let i = 0, err = null; const used = new Set();
  const known = (n) => SF_IN.includes(n) || SF_OUT.includes(n) || SF_MEM.includes(n);
  function atom() {
    const t = tk[i++]; if (t == null) { err = "илэрхийлэл дутуу"; return () => false; }
    if (t === "1") return () => true; if (t === "0") return () => false;
    if (/^X\d+$/.test(t)) { const n = +t.slice(1); return (c) => c.X.has(n); }
    if (/^T\d+>/.test(t)) { const [a, b] = t.slice(1).split(">"), n = +a, v = +b; return (c) => c.X.has(n) && (c.tm[n] || 0) > v; }
    if (/^[A-Za-z_]/.test(t)) { if (!known(t)) err = err || `«${t}» хувьсагч тодорхойгүй`; used.add(t); return (c) => !!c.v[t]; }
    err = err || `«${t}» буруу байрлалд`; return () => false;
  }
  function factor() {
    const t = tk[i];
    if (t === "!") { i++; const f = factor(); return (c) => !f(c); }
    if (t === "↑" || t === "↓") { i++; const n = tk[i]; if (!n || !/^[A-Za-z_]/.test(n) || /^X\d+$/.test(n)) { err = err || "ирмэг зөвхөн хувьсагч дээр"; } const f = atom(); return t === "↑" ? (c) => c.first && !!c.v[n] && !c.p[n] : (c) => c.first && !c.v[n] && !!c.p[n]; }
    if (t === "(") { i++; const f = expr(); if (tk[i] !== ")") err = err || "«)» дутуу"; else i++; return f; }
    return atom();
  }
  function term() { let f = factor(); while (tk[i] === "*") { i++; const a = f, b = factor(); f = (c) => a(c) && b(c); } return f; }
  function expr() { let f = term(); while (tk[i] === "+") { i++; const a = f, b = term(); f = (c) => a(c) || b(c); } return f; }
  const f = expr(); if (i < tk.length) err = err || `«${tk[i]}» илүүдэл`;
  return err ? { err } : { f, used };
}
function sfCompile(prog) {
  const errs = [], steps = new Map(), trans = [];
  for (const [id, init, a] of prog.s) {
    if (!Number.isInteger(id) || id < 0 || id > 99) { errs.push(`Алхмын дугаар ${id} буруу (0…99)`); continue; }
    if (steps.has(id)) { errs.push(`X${id} давхардсан`); continue; }
    const acts = [];
    for (const it of String(a || "").split(/[,;]/).map((q) => q.trim()).filter(Boolean)) {
      const mm = /^(?:(N|S|R)\s*[: ]\s*)?([A-Za-z][A-Za-z0-9]*)$/.exec(it); if (!mm) { errs.push(`X${id}: «${it}» үйлдэл буруу`); continue; }
      const q = mm[1] || "N", v = mm[2]; if (!SF_OUT.includes(v) && !SF_MEM.includes(v)) { errs.push(`X${id}: «${v}» гаралт/бит биш`); continue; } acts.push({ q, v });
    }
    steps.set(id, { id, init: !!init, acts });
  }
  prog.t.forEach(([fr, to, c], k) => {
    const ids = (q) => String(q).split(/[ ,;]+/).filter(Boolean).map(Number);
    const F = ids(fr), Tt = ids(to), p = sfParse(c), nm = `T${k + 1}`;
    if (!F.length || !Tt.length) { errs.push(`${nm}: өмнөх/дараах алхам хоосон`); return; }
    for (const s of F.concat(Tt)) if (!steps.has(s)) { errs.push(`${nm}: X${s} алхам байхгүй`); return; }
    if (p.err) { errs.push(`${nm}: ${p.err}`); return; }
    trans.push({ k: k + 1, from: F, to: Tt, f: p.f, c });
  });
  if (![...steps.values()].some((s) => s.init)) errs.push("Анхны алхам (давхар хүрээтэй) алга");
  // хүрэгдэх чадвар
  const seen = new Set([...steps.values()].filter((s) => s.init).map((s) => s.id)); let ch = true;
  while (ch) { ch = false; for (const t of trans) if (t.from.some((s) => seen.has(s))) for (const s of t.to) if (!seen.has(s)) { seen.add(s); ch = true; } }
  const unreach = [...steps.keys()].filter((s) => !seen.has(s));
  return { steps, trans, errs, unreach };
}
// гүйцэтгэгч: X — идэвхтэй алхмууд, tm — алхмын хугацаа, mem — хадгалсан (S/R) утга
function sfRun(C) { return { C, X: new Set([...C.steps.values()].filter((s) => s.init).map((s) => s.id)), tm: {}, mem: {}, unsafe: 0, unstable: 0, fired: 0 }; }
// анхны төлөвт албадах (аваарын үед скан бүрт дуудагдана — шинэ Set/объект үүсгэхгүй)
function sfForce(E) { E.X.clear(); for (const s of E.C.steps.values()) if (s.init) E.X.add(s.id); for (const k in E.tm) delete E.tm[k]; for (const k in E.mem) delete E.mem[k]; }
const SF_FIRE = [], SF_DE = new Set(), SF_AC = new Set();   // дахин ашиглах буфер (скан бүрт шинэ массив/Set үүсгэхгүй)
const SF_CTX = { v: null, p: null, X: null, tm: null, first: true };
// o — гаралтын буфер (дуудагч дахин ашиглана); SF_OUT, SF_MEM-ийн бүх түлхүүрийг дарж бичнэ
function sfEvolve(E, v, p, stab, o = {}) {
  const ctx = SF_CTX; ctx.v = v; ctx.p = p; ctx.X = E.X; ctx.tm = E.tm; ctx.first = true; let it = 0;
  while (it < 25) {
    const fire = SF_FIRE; fire.length = 0; for (const t of E.C.trans) { let en = true; for (const s of t.from) if (!E.X.has(s)) { en = false; break; } if (en && t.f(ctx)) fire.push(t); }
    if (!fire.length) break; it++;
    const de = SF_DE, ac = SF_AC; de.clear(); ac.clear(); for (const t of fire) { for (const s of t.from) de.add(s); for (const s of t.to) ac.add(s); }
    for (const s of ac) if (E.X.has(s) && !de.has(s)) E.unsafe++;
    for (const s of de) if (!ac.has(s)) E.X.delete(s);
    for (const s of ac) { if (!de.has(s)) E.tm[s] = 0; E.X.add(s); for (const a of E.C.steps.get(s).acts) if (a.q === "S") E.mem[a.v] = 1; else if (a.q === "R") E.mem[a.v] = 0; }
    E.fired += fire.length; ctx.first = false; if (!stab) break;
  }
  if (it >= 25) E.unstable++;
  for (const q of SF_OUT) o[q] = E.mem[q] ? 1 : 0; for (const q of SF_MEM) o[q] = E.mem[q] ? 1 : 0;
  for (const s of E.X) for (const a of E.C.steps.get(s).acts) if (a.q === "N") o[a.v] = 1;
  return o;
}
// станцын механик загвар (рендергүй, хурдан шалгалтад ч ашиглана)
function sfMach(seed, def) {
  const R = rng(seed);
  return { R, def, phi: 0, sl: [null, null, null, null], ld: 0, dr: 0, pr: 0, ej: 0, mag: 12, good: 0, rej: 0, wrong: 0, coll: 0, brk: 0, fault: null, blk: 0, done: [], tIdx: [], t: 0 };
}
const sfAl = (M) => { const r = ((M.phi % 90) + 90) % 90; return r <= 1.5 || r >= 88.5; };
const sfSlot = (M, j) => ((j - Math.round(M.phi / 90)) % 4 + 4) % 4;
function sfInputs(M, v) {
  const al = sfAl(M), at = (j) => al ? M.sl[sfSlot(M, j)] : null;
  v.POS = al ? 1 : 0; v.B0 = at(0) ? 1 : 0; v.B1 = at(1) ? 1 : 0; v.B2 = at(2) ? 1 : 0; v.B3 = at(3) ? 1 : 0; v.BAD = at(3)?.mark ? 1 : 0; v.MAG = M.mag > 0 ? 1 : 0;
  v.LI = M.ld < 0.02 ? 1 : 0; v.LO = M.ld > 0.98 ? 1 : 0; v.DU = M.dr < 0.02 ? 1 : 0; v.DD = M.dr > 0.98 ? 1 : 0; v.PU = M.pr < 0.02 ? 1 : 0; v.PD = M.pr > 0.98 ? 1 : 0; v.EI = M.ej < 0.02 ? 1 : 0; v.EO = M.ej > 0.98 ? 1 : 0;
  v.INIT = v.DU && v.PU && v.EI && v.LI && v.POS ? 1 : 0;
}
function sfMstep(M, h, O, ev) {
  M.t += h; if (M.fault) return;
  const al = sfAl(M), mv = O.IDX ? 1 : 0;
  if (mv) { const p0 = M.phi; M.phi += 120 * h; if (Math.floor(p0 / 90) !== Math.floor(M.phi / 90)) M.tIdx.push(M.t); }
  M.ld = clamp(M.ld + (O.LOAD ? 1 / 0.4 : -1 / 0.3) * h, 0, 1); M.ej = clamp(M.ej + (O.EJ ? 1 / 0.35 : -1 / 0.3) * h, 0, 1);
  const s1 = al ? M.sl[sfSlot(M, 1)] : null, s2 = al ? M.sl[sfSlot(M, 2)] : null, s3 = al ? M.sl[sfSlot(M, 3)] : null, k0 = sfSlot(M, 0);
  const dr0 = M.dr; M.dr = clamp(M.dr + (O.DDN ? 1 / 0.8 : -1 / 0.5) * h, 0, 1);
  if (s1 && M.dr > 0.4 && dr0 <= 0.4 && O.DDN && !O.SPN) { M.brk++; M.fault = "Өрөм хугарав: шпиндель эргээгүй үед эд ангид орсон"; ev?.(M.fault); return; }
  if (s1 && M.dr > 0.98 && O.SPN) s1.drilled = 1;
  const lim = s2 && (!s2.drilled || s2.defect) ? 0.6 : 1;
  if (O.PDN) { M.pr = Math.min(lim, M.pr + h / 0.4); if (lim < 1 && M.pr >= lim) { M.blk += h; if (M.blk > 0.25 && s2) { s2.mark = 1; s2.insp = 1; } } } else { M.pr = Math.max(0, M.pr - h / 0.3); M.blk = 0; }
  if (s2 && M.pr > 0.98) { s2.insp = 1; s2.ok = 1; }
  if (M.ld > 0.95 && al) { if (M.sl[k0]) { if (!M.ldd) { M.coll++; M.fault = "Ачих байрлал дүүрэн — түлхэгч эд ангид мөргөв"; ev?.(M.fault); return; } } else if (M.mag > 0) { M.sl[k0] = { defect: M.R() < M.def ? 1 : 0, drilled: 0, insp: 0, ok: 0, mark: 0 }; M.mag--; M.ldd = 1; } }
  if (M.ld < 0.5) M.ldd = 0;
  if (M.ej > 0.95 && s3) { const k3 = sfSlot(M, 3), p = M.sl[k3]; M.sl[k3] = null; const bad = !!p.mark, toRej = !!O.REJ; if (toRej) M.rej++; else M.good++; const right = toRej ? bad : (p.ok && !bad); if (!right) M.wrong++; M.done.push({ t: M.t, ok: right, rej: toRej, why: toRej ? (bad ? "" : "сайн эд анги гологдолд") : (bad ? "гологдол сайнд" : !p.insp ? "шалгаагүй эд анги сайнд" : !p.ok ? "нүхгүй эд анги сайнд" : "") }); }
  if (mv && (M.ld > 0.05 || M.dr > 0.05 || M.pr > 0.05 || M.ej > 0.05)) { M.coll++; M.fault = `Мөргөлдөөн: ширээ эргэх үед ${M.dr > 0.05 ? "өрөм" : M.pr > 0.05 ? "шалгуур" : M.ej > 0.05 ? "буулгах түлхэгч" : "ачих түлхэгч"} гарсан байв`; ev?.(M.fault); }
}

M.sfc = (X) => {
  const P = X.p, ust = { box: null }, low = isLow();
  let prog = null, C = null, E = null, Mc = null, v = {}, pv = {}, O = {}, seed = newSeed(), tAcc = 0, pulse = { START: 0, STOP: 0 }, es = false, home = false, jog = false;
  let chartK = "", uiK = "", test = null, lastIdx = 0, cycT = [], resTxt = "", flash = 0;
  const g4 = gate(4), g10 = gate(10), F_ = F;
  /* ---- 3D: суурь, эргэдэг ширээ, станцууд ---- */
  X.add(X.box(15.4, 0.2, 6.2, "#d5dae0", { r: 0.7 }), 0, 0, 0);
  X.add(X.cyl(1.2, 1.5, 1.2, "#475569", { m: 0.4, r: 0.4 }), 0, 0.2, 0);
  const tab = new T.Group(); X.add(tab, 0, 1.4, 0);
  tab.add(X.cyl(2.5, 2.5, 0.3, "#94a3b8", { m: 0.6, r: 0.35, seg: 48 }));
  const RS = 1.75; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; tab.add(at(X.box(0.9, 0.12, 0.9, "#334155", { m: 0.5 }), RS * Math.cos(a), 0.3, -RS * Math.sin(a))); }
  X.tag(tab, "4 байрлалт эргэдэг ширээ (индексийн мотор, 90°/0.75 с), байрлалын мэдрэгч POS");
  const pg = new T.CylinderGeometry(0.36, 0.36, 0.5, 20); pg.translate(0, 0.25, 0);
  const prt = new T.InstancedMesh(pg, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.5 }), 4); for (let k = 0; k < 4; k++) prt.setColorAt(k, X.col("#cbd5e1")); tab.add(prt);
  const m4 = new T.Matrix4(), Z0 = new T.Matrix4().makeScale(0, 0, 0), PCOL = { raw: X.col("#cbd5e1"), dr: X.col("#64748b"), ok: X.col("#22c55e"), bad: X.col("#ef4444") };
  const stPos = (j, r) => [r * Math.cos(j * Math.PI / 2), -r * Math.sin(j * Math.PI / 2)];
  // S0 ачих: тэжээгч + түлхэгч (+x)
  X.add(X.cyl(0.42, 0.42, 3.0, X.glass(), { open: true }), 3.3, 1.7, 0); const magS = X.cyl(0.36, 0.36, 1, "#cbd5e1", { m: 0.5 }); X.add(magS, 3.3, 1.7, 0);
  X.add(X.box(1.2, 1.7, 1.0, "#475569"), 3.9, 0, 0); const ldP = X.box(1.2, 0.3, 0.4, "#f59e0b", { m: 0.5 }); X.add(ldP, 4.2, 1.72, 0); X.tag(ldP, "S0: ачих түлхэгч (5/2 моностабиль, LI/LO геркон)");
  X.label("S0 ачих", [3.6, 3.2, 0]);
  // S1 өрөмдөх (−z)
  const [x1, z1] = stPos(1, 3.1); X.add(X.box(0.6, 4.2, 0.6, "#334155", { m: 0.5 }), x1, 0.2, z1);
  const dh = new T.Group(); X.add(dh, x1, 3.6, -RS - 0.45); dh.add(at(X.box(0.9, 0.7, 1.2, "#1d4ed8", { m: 0.4 }), 0, 0, -0.2)); const bit = X.cyl(0.08, 0.05, 0.7, "#d1d5db", { m: 0.9, r: 0.2 }); bit.position.set(0, -0.7, 0.55 - 0.1); dh.add(bit);
  const spM = X.cyl(0.15, 0.15, 0.25, "#9ca3af", { m: 0.8 }); spM.position.set(0, -0.12, 0.45); dh.add(spM); X.tag(dh, "S1: өрмийн шпиндель (SPN) ба тэжээлийн цилиндр (DDN), DU/DD мэдрэгч"); X.label("S1 өрөмдөх", [x1, 5.0, z1]);
  // S2 шалгах (−x)
  const [x2, z2] = stPos(2, 3.3); X.add(X.box(0.5, 3.6, 0.5, "#334155", { m: 0.5 }), x2, 0.2, z2);
  const ph = new T.Group(); X.add(ph, -1.75 - 0.0, 3.0, 0); ph.add(at(X.box(0.6, 0.5, 0.6, "#7c3aed", { m: 0.4 }), 0, 0, 0)); ph.add(at(X.cyl(0.05, 0.05, 0.7, "#e5e7eb", { m: 0.9 }), 0, -0.7, 0)); X.add(X.box(1.8, 0.2, 0.3, "#475569"), -2.6, 3.4, 0);
  X.tag(ph, "S2: нүхний гүн шалгах щуп (PDN), PU/PD; нүх дутуу бол щуп тогтож эд ангийг улаанаар тэмдэглэнэ"); X.label("S2 шалгах", [x2, 4.4, z2]);
  // S3 буулгах (+z): түлхэгч, ангилах хаалт, хоёр шуудуу
  const ejP = X.box(0.4, 0.3, 1.3, "#0f766e", { m: 0.5 }); X.add(ejP, 0, 1.72, 0.2); X.tag(ejP, "S3: буулгах түлхэгч (EJ), EI/EO");
  X.add(X.box(1.2, 0.1, 2.4, "#94a3b8", { m: 0.6 }), 0.5, 1.0, 3.6).rotation.x = 0.25; X.add(X.box(1.2, 0.1, 2.4, "#fca5a5", { m: 0.3 }), -1.2, 0.8, 3.6).rotation.x = 0.25;
  const gate3 = X.box(0.08, 0.5, 1.0, "#dc2626", { m: 0.3 }); X.add(gate3, 0, 1.45, 2.8); X.tag(gate3, "Гологдлын хаалт (REJ): нээлттэй үед эд анги улаан шуудуу руу");
  X.label("S3 буулгах", [0, 3.0, 2.9]); const bins = X.label("Сайн 0 · Гологдол 0", [0, 0.9, 4.9]);
  // операторын пульт
  const pan = new T.Group(); X.add(pan, -5.2, 0.2, 2.2, 0.5); pan.add(X.rbox(2.2, 1.9, 0.9, 0.06, "#e5e7eb", { r: 0.5 }));
  const btn = (c, x, y, nm, fn, r = 0.16) => { const b = cylZ(X, r, 0.12, own(X, c, { r: 0.35 })); b.position.set(x, y, 0.45); pan.add(b); X.tag(b, nm, fn); return b; };
  btn("#16a34a", -0.6, 1.4, "START — эхлүүлэх", () => press("START")); btn("#111827", 0, 1.4, "STOP — мөчлөгийн төгсгөлд зогсох", () => press("STOP"));
  const esB = btn("#dc2626", 0.6, 1.35, "Аваарын зогсолт (ES) — түгжинэ; «Анхны байрлалд» товчоор сэргээнэ", () => toggleES(), 0.26);
  const lRun = X.sphere(0.09, own(X, "#14532d", { e: "#22c55e", ei: 0 })); lRun.position.set(-0.6, 0.85, 0.47); pan.add(lRun);
  const lFlt = X.sphere(0.09, own(X, "#450a0a", { e: "#ef4444", ei: 0 })); lFlt.position.set(0, 0.85, 0.47); pan.add(lFlt);
  const modeL = X.label("", [-5.2, 2.6, 2.2]);
  /* ---- GRAFCET overlay ---- */
  const ov = X.overlay({ title: "GRAFCET (IEC 60848) — идэвхтэй алхам ногоон", w: 330, h: low ? 400 : 460 });
  function layout() {
    const lv = new Map(), q = []; for (const s of C.steps.values()) if (s.init) { lv.set(s.id, 0); q.push(s.id); }
    while (q.length) { const s = q.shift(); for (const t of C.trans) if (t.from.includes(s)) { const L0 = Math.max(...t.from.map((f) => lv.has(f) ? lv.get(f) : 0)) + 1; for (const d of t.to) if (!lv.has(d)) { lv.set(d, L0); q.push(d); } } }
    let maxL = 0; for (const s of C.steps.keys()) { if (!lv.has(s)) lv.set(s, 0); maxL = Math.max(maxL, lv.get(s)); }
    // компонент (тусдаа GRAFCET): хамааралтай алхмуудын бүлэг
    const comp = new Map(); let nc = 0; for (const s of C.steps.keys()) { if (comp.has(s)) continue; const st = [s]; comp.set(s, nc); while (st.length) { const a = st.pop(); for (const t of C.trans) if (t.from.includes(a) || t.to.includes(a)) for (const b of t.from.concat(t.to)) if (!comp.has(b)) { comp.set(b, nc); st.push(b); } } nc++; }
    const wid = Array.from({ length: nc }, () => 1), cnt = new Map();
    for (const s of C.steps.keys()) { const k = comp.get(s) + "|" + lv.get(s); cnt.set(k, (cnt.get(k) || 0) + 1); wid[comp.get(s)] = Math.max(wid[comp.get(s)], cnt.get(k)); }
    const W = ov.W - 24, tot = wid.reduce((a, b) => a + b, 0), x0 = []; let acc = 14; for (let c = 0; c < nc; c++) { x0.push(acc); acc += W * wid[c] / tot; }
    const pos = new Map(), idx = new Map(), rowH = Math.min(64, (ov.H - 40) / (maxL + 1));
    const ord = [...C.steps.keys()].sort((a, b) => a - b);
    for (const s of ord) { const c = comp.get(s), k = c + "|" + lv.get(s), i = idx.get(k) || 0; idx.set(k, i + 1); const n = cnt.get(k), cw = W * wid[c] / tot; pos.set(s, [x0[c] + cw * (i + 0.5) / n, 26 + lv.get(s) * rowH]); }
    return { pos, rowH };
  }
  let LAY = null;
  function drawChart(force) {
    if (!C) return; const k = [...E.X].sort((a, b) => a - b).join(",") + "|" + Object.keys(v).filter((q) => v[q]).join(""); if (!force && k === chartK) return; chartK = k;
    const c = ov.ctx, W = ov.W, H = ov.H; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); if (!LAY) LAY = layout();
    const { pos, rowH } = LAY, bw = 34, bh = 22, ctx = { v, p: v, X: E.X, tm: E.tm, first: false };
    for (const t of C.trans) {
      const F = t.from.map((s) => pos.get(s)), Tt = t.to.map((s) => pos.get(s)); if (F.some((q) => !q) || Tt.some((q) => !q)) continue;
      const en = t.from.every((s) => E.X.has(s)), rc = en && t.f(ctx), col = rc ? "#16a34a" : en ? "#d97706" : "#64748b";
      const fy = Math.max(...F.map((q) => q[1])) + bh / 2, ty = Math.min(...Tt.map((q) => q[1])) - bh / 2, back = ty <= fy;
      const xm = F.reduce((a, q) => a + q[0], 0) / F.length, yb = back ? fy + rowH * 0.3 : (fy + ty) / 2;
      for (const q of F) poly(c, [[q[0], q[1] + bh / 2], [q[0], F.length > 1 ? yb - 6 : yb], [F.length > 1 ? q[0] : xm, yb]], "#334155", 1.6);
      if (F.length > 1) { const xa = Math.min(...F.map((q) => q[0])), xb = Math.max(...F.map((q) => q[0])); poly(c, [[xa, yb - 6], [xb, yb - 6]], "#334155", 1.6); poly(c, [[xa, yb - 3], [xb, yb - 3]], "#334155", 1.6); poly(c, [[xm, yb - 3], [xm, yb]], "#334155", 1.6); }
      poly(c, [[xm - 9, yb], [xm + 9, yb]], col, 4); txt(c, "T" + t.k, xm + 12, yb, { f: F_(16, 700), c: col });
      if (back) { poly(c, [[xm, yb], [xm, yb + 8], [6, yb + 8], [6, Tt[0][1] - bh / 2 - 8], [Tt[0][0], Tt[0][1] - bh / 2 - 8], [Tt[0][0], Tt[0][1] - bh / 2]], "#94a3b8", 1.4, [4, 3]); continue; }
      const y2 = Tt.length > 1 ? yb + 7 : ty - 2; poly(c, [[xm, yb], [xm, y2]], "#334155", 1.6);
      if (Tt.length > 1) { const xa = Math.min(...Tt.map((q) => q[0])), xb = Math.max(...Tt.map((q) => q[0])); poly(c, [[xa, y2], [xb, y2]], "#334155", 1.6); poly(c, [[xa, y2 + 3], [xb, y2 + 3]], "#334155", 1.6); for (const q of Tt) poly(c, [[q[0], y2 + 3], [q[0], q[1] - bh / 2]], "#334155", 1.6); }
      else poly(c, [[xm, y2], [Tt[0][0], y2], [Tt[0][0], Tt[0][1] - bh / 2]], "#334155", 1.6);
    }
    for (const s of C.steps.values()) {
      const q = pos.get(s.id); if (!q) continue; const on = E.X.has(s.id);
      c.fillStyle = on ? "#22c55e" : "#ffffff"; c.fillRect(q[0] - bw / 2, q[1] - bh / 2, bw, bh); c.strokeStyle = "#0f172a"; c.lineWidth = 1.6; c.strokeRect(q[0] - bw / 2, q[1] - bh / 2, bw, bh);
      if (s.init) c.strokeRect(q[0] - bw / 2 + 3, q[1] - bh / 2 + 3, bw - 6, bh - 6);
      txt(c, String(s.id), q[0], q[1] + 1, { f: F_(16, 800), a: "center", c: on ? "#052e16" : "#0f172a" });
      if (on && s.acts.length) txt(c, s.acts.map((a) => (a.q === "N" ? "" : a.q + ":") + a.v).join(" ").slice(0, 14), q[0], q[1] + bh / 2 + 9, { f: F_(13, 700), a: "center", c: "#166534" });
    }
    if (C.errs.length) { c.fillStyle = "rgba(254,226,226,0.94)"; c.fillRect(0, H - 50, W, 50); txt(c, "⚠ " + C.errs[0].slice(0, 38), 8, H - 26, { f: F_(16, 700), c: "#b91c1c" }); }
  }
  /* ---- засварлагч (X.ui) ---- */
  function renderUI() {
    // min-width:0 — flex мөрөнд input өргөнөөсөө агшиж чадна (≤ 1100px-д .lab-sb хэвтээ гүйлгэгчгүй); 100% өргөнтэй нь flex:1
    const inp = (a, val, w) => `<input data-${a} value="${esc(val)}" style="${w === "100%" ? "flex:1 1 0;width:0" : `width:${w};flex:0 1 auto`};min-width:0;box-sizing:border-box;min-height:34px;font:600 13px ui-monospace,Consolas,monospace;padding:2px 5px;border:1px solid #cbd5e1;border-radius:6px">`;
    const sRows = prog.s.map(([id, init, a], i) => `<div style="display:flex;gap:4px;align-items:center" data-i="${i}"><b style="width:30px">X</b>${inp("sid", id, "42px")}<label style="font-size:12px"><input type="checkbox" data-sin ${init ? "checked" : ""}>анх</label>${inp("sa", a, "100%")}<button type="button" class="lab-mini" data-sdel style="min-height:34px">✕</button></div>`).join("");
    const tRows = prog.t.map(([f, t, c], i) => `<div style="display:flex;gap:4px;align-items:center" data-i="${i}"><b style="width:30px">T${i + 1}</b>${inp("tf", f, "58px")}<span>→</span>${inp("tt", t, "58px")}${inp("tc", c, "100%")}<button type="button" class="lab-mini" data-tdel style="min-height:34px">✕</button></div>`).join("");
    const html = `<div style="display:grid;gap:6px;font-size:12.5px"><b>Алхмууд (үйлдэл: IDX, S:M1, R:M1)</b><div style="display:grid;gap:3px">${sRows}</div><button type="button" class="lab-mini" data-sadd style="min-height:36px">+ алхам</button>
      <b>Шилжилтүүд (өмнөх → дараах : нөхцөл)</b><div style="display:grid;gap:3px">${tRows}</div><button type="button" class="lab-mini" data-tadd style="min-height:36px">+ шилжилт</button>
      <div data-err style="color:#b91c1c"></div><div data-io style="display:flex;flex-wrap:wrap;gap:3px"></div>
      <details><summary>Хувьсагчид</summary><div style="line-height:1.5">${SF_IN.concat(SF_OUT).map((q) => `<b>${q}</b> — ${esc(SF_DESC[q])}`).join("<br>")}<br><b>M1…M4</b> — дотоод бит (S/R); <b>Xn</b> — алхам идэвхтэй; <b>Tn&gt;1.5</b> — алхам n 1.5 с-ээс удаан идэвхтэй; <b>↑A</b> (^A) — өсөх ирмэг; <b>!A</b> — үгүйсгэл; <b>*</b> — БА, <b>+</b> — ЭСВЭЛ</div></details></div>`;
    const box = X.ui(html); uiK = ""; if (box && ust.box !== box) { ust.box = box;
      box.addEventListener("change", (e) => { const r = e.target.closest("[data-i]"); if (!r) return; const i = +r.dataset.i, el = e.target;
        if (el.matches("[data-sid]")) prog.s[i][0] = parseInt(el.value, 10); else if (el.matches("[data-sin]")) prog.s[i][1] = el.checked ? 1 : 0; else if (el.matches("[data-sa]")) prog.s[i][2] = el.value.slice(0, 60);
        else if (el.matches("[data-tf]")) prog.t[i][0] = el.value.slice(0, 30); else if (el.matches("[data-tt]")) prog.t[i][1] = el.value.slice(0, 30); else if (el.matches("[data-tc]")) prog.t[i][2] = el.value.slice(0, 120);
        compile(true); X.sync(); });
      box.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const r = b.closest("[data-i]"), i = r ? +r.dataset.i : -1;
        if (b.matches("[data-sdel]")) prog.s.splice(i, 1); else if (b.matches("[data-tdel]")) prog.t.splice(i, 1);
        else if (b.matches("[data-sadd]")) { if (prog.s.length >= 40) { X.note("Алхмын тоо 40-өөс хэтрэхгүй", true); return; } const nx = Math.max(-1, ...prog.s.map((q) => q[0]).filter(Number.isFinite)) + 1; prog.s.push([Math.min(99, nx), 0, ""]); }
        else if (b.matches("[data-tadd]")) { if (prog.t.length >= 60) { X.note("Шилжилтийн тоо 60-аас хэтрэхгүй", true); return; } prog.t.push(["0", "0", "1"]); } else return;
        compile(false); renderUI(); X.sync(); }); }
    liveUI();
  }
  function liveUI() {
    if (!ust.box) return; const io = SF_IN.filter((q) => !["AUTO", "SGL", "MAN"].includes(q)).map((q) => lamp(v[q], q, "#22c55e")).join("") + SF_OUT.map((q) => lamp(O[q], q, "#f59e0b")).join("");
    const er = C.errs.length ? "⚠ " + esc(C.errs.join(" · ")) : C.unreach.length ? `⚠ Хүрэгдэхгүй алхам: ${C.unreach.map((s) => "X" + s).join(", ")}` : "";
    const k = io + er; if (k === uiK) return; uiK = k;
    const a = ust.box.querySelector("[data-io]"), b = ust.box.querySelector("[data-err]"); if (a) a.innerHTML = io; if (b) b.innerHTML = er;
  }
  function compile(keepUI) { C = sfCompile(prog); E = sfRun(C); LAY = null; chartK = ""; drawChart(true); if (keepUI) liveUI(); }
  function loadPre(k) { const p = SF_PRE[k] || SF_PRE.par; prog = { s: p.s.map((q) => q.slice()), t: p.t.map((q) => q.slice()) }; compile(false); renderUI(); }
  /* ---- оролт, горим ---- */
  function press(k) { if (k === "START" || k === "STOP") { pulse[k] = 0.3; X.sync(); } }
  function toggleES() { es = !es; if (es) { sfForce(E); X.note("Аваарын зогсолт: бүх гаралт тасарч, GRAFCET анхны төлөвт албадагдав (F/G1:{INIT})", true); } else X.note("Аваарын товч суллагдлаа — «Анхны байрлалд» товчоор механизмыг сэргээнэ"); X.act("es", { on: es }); }
  function modeVars(vv) { vv.AUTO = P.mode === "auto" ? 1 : 0; vv.SGL = P.mode === "sgl" ? 1 : 0; vv.MAN = P.mode === "man" ? 1 : 0; }
  // нэг скан: оролт унших → хувьсал → гаралт → механизм
  function scan(h) {
    for (const q in v) pv[q] = v[q]; sfInputs(Mc, v); modeVars(v); v.START = pulse.START > 0 ? 1 : 0; v.STOP = pulse.STOP > 0 ? 1 : 0;
    for (const q of SF_OUT) v[q] = O[q] || 0; for (const q of SF_MEM) v[q] = E.mem[q] ? 1 : 0;
    const o = OB;
    if (es || Mc.fault || home || P.mode === "man") { for (const q of SF_OUT) o[q] = 0; }
    if (es || Mc.fault) { if (es) sfForce(E); }
    else if (home) { const ret = Mc.dr < 0.02 && Mc.pr < 0.02 && Mc.ej < 0.02 && Mc.ld < 0.02, al = sfAl(Mc); o.IDX = ret && !al ? 1 : 0; if (ret && al) home = false; }
    else if (P.mode === "man") { if (jog && SF_OUT.includes(P.jog)) o[P.jog] = 1; }
    else { sfEvolve(E, v, pv, P.evo !== "scan", o); for (const s of E.X) E.tm[s] = (E.tm[s] || 0) + h; }
    for (const q of SF_OUT) O[q] = o[q] ? 1 : 0;
    const p0 = O.IDX && !pv.IDX; if (p0) { if (lastIdx) { cycT.push(Mc.t - lastIdx); if (cycT.length > 20) cycT.shift(); } lastIdx = Mc.t; }
    sfMstep(Mc, h, O, onFault);
  }
  const OB = {}, onFault = (m) => { X.note(m, true); flash = 1.5; X.row(["Гэмтэл", progName(), P.evo, "—", "—", "—", m]); };
  const progName = () => (SF_PRE[P.prog]?.n || "").split(" (")[0];
  /* ---- автомат шалгалтын сценари (рендергүй) ---- */
  function runTest() {
    if (C.errs.length) { X.result(`<b>Шалгалт хийх боломжгүй:</b> программд ${C.errs.length} алдаа — ${esc(C.errs[0])}`); return; }
    const hs = +P.scan / 1000, stab = P.evo !== "scan";
    function sim(mode, T, ev) {
      const Mx = sfMach(seed ^ 0x51ed27, +P.def / 100), Ex = sfRun(C), vv = {}, pp = {}, Ox = {}, ob = {}; let pS = 0, pT = 0, esx = false, idx = 0, moveNoStart = 0, startSeen = -1, endX0 = 0, stopT = -1, stopOk = -1, cyc = [], lastI = 0;
      const msgs = [];
      for (let t = 0; t < T; t += hs) {
        for (const e of ev) if (Math.abs(t - e[0]) < hs / 2) { if (e[1] === "START") { pS = 0.3; startSeen = t; } else if (e[1] === "STOP") { pT = 0.3; stopT = t; } else if (e[1] === "ES") esx = true; else if (e[1] === "REL") { esx = false; Mx.fault = null; } }
        for (const q in vv) pp[q] = vv[q]; sfInputs(Mx, vv); vv.AUTO = mode === "auto" ? 1 : 0; vv.SGL = mode === "sgl" ? 1 : 0; vv.MAN = 0; vv.START = pS > 0 ? 1 : 0; vv.STOP = pT > 0 ? 1 : 0; pS -= hs; pT -= hs;
        for (const q of SF_OUT) vv[q] = Ox[q] || 0; for (const q of SF_MEM) vv[q] = Ex.mem[q] ? 1 : 0;
        // аваарын үед гаралтыг программаас үл хамааран аюулгүйн реле тасална (загварт o = {}) — шалгуур нь зөвхөн суллагдсаны дараах зан төлөв
        let o; if (esx || Mx.fault) { o = {}; if (esx) sfForce(Ex); } else { o = sfEvolve(Ex, vv, pp, stab, ob); for (const s of Ex.X) Ex.tm[s] = (Ex.tm[s] || 0) + hs; }
        const rise = o.IDX && !Ox.IDX; for (const q of SF_OUT) Ox[q] = o[q] ? 1 : 0;
        if (rise) { idx++; if (lastI) cyc.push(t - lastI); lastI = t; if (startSeen < 0 || (ev.some((e) => e[1] === "REL") && t > ev.find((e) => e[1] === "REL")[0] && t < (ev.find((e) => e[1] === "START2")?.[0] ?? 1e9))) moveNoStart++; }
        sfMstep(Mx, hs, Ox, (m) => msgs.push(m));
        if (stopT >= 0 && stopOk < 0 && t > stopT + 0.5 && Ex.X.size && [...Ex.X].every((s) => C.steps.get(s).init) && !SF_OUT.some((q) => Ox[q])) stopOk = t - stopT;
      }
      endX0 = [...Ex.X].every((s) => C.steps.get(s).init) ? 1 : 0;
      return { Mx, Ex, idx, moveNoStart, stopOk, endX0, cyc, msgs };
    }
    const A = sim("auto", 70, [[0.3, "START"], [40, "STOP"]]), S1 = sim("sgl", 25, [[0.3, "START"]]), Z = sim("auto", 22, [[0.3, "START"], [5.2, "ES"], [6.0, "REL"], [12.0, "START2"]]);
    const okA = A.Mx.done.length >= 4 && A.Mx.coll === 0 && A.Mx.brk === 0, okS = A.Mx.wrong === 0 && A.Mx.done.length > 0, okStop = A.stopOk >= 0 && A.stopOk < 12, okSgl = S1.idx === 1 && S1.endX0 === 1 && S1.Mx.coll === 0;
    const okES = Z.moveNoStart === 0, okSt = !C.unreach.length && A.Ex.unsafe === 0 && A.Ex.unstable === 0;
    const cy = A.cyc.length ? mean(A.cyc.slice(1, -1).length ? A.cyc.slice(1, -1) : A.cyc) : NaN;
    const chk = [[okSt, "Бүтэц: хүрэгдэхгүй алхамгүй, давхар идэвхжилт (аюулгүй бус) ба тогтворгүй цикл үгүй", `unsafe ${A.Ex.unsafe}, unstable ${A.Ex.unstable}`],
      [okA, "Автомат: ≥ 4 эд анги, мөргөлдөөн ба өрөм хугарал үгүй", `${A.Mx.done.length} ш, мөргөлдөөн ${A.Mx.coll}, хугарал ${A.Mx.brk}`],
      [okS, "Ангилал: гологдол → улаан, сайн (шалгасан) → ногоон", `буруу ${A.Mx.wrong}${A.Mx.done.find((d) => !d.ok) ? " (" + A.Mx.done.find((d) => !d.ok).why + ")" : ""}`],
      [okStop, "STOP: мөчлөгийн төгсгөлд анхны алхамд, гаралтгүй зогссон", A.stopOk >= 0 ? `${nf(A.stopOk, 1)} с-д` : "зогссонгүй"],
      [okSgl, "Нэг мөчлөг: START-аар яг 1 индекс мөчлөг", `${S1.idx} индекс`],
      [okES, "Аваар: албадлагын (F/G1:{INIT}) дараа, суллагдахад START-гүй хөдлөөгүй (гаралтыг аюулгүйн реле тасална)", `START-гүй индекс ${Z.moveNoStart}`]];
    const sc = chk.filter((q) => q[0]).length; test = { chk, sc, cy };
    X.row(["Автомат шалгалт", progName(), P.evo === "scan" ? "скан бүрд 1" : "тогтвортой байдал", Number.isFinite(cy) ? +cy.toFixed(2) : "—", A.Mx.done.length, A.Mx.coll + A.Mx.brk, `${sc}/${chk.length}`]);
    X.result(`<b>Автомат шалгалтын сценари: ${sc}/${chk.length}</b> (seed ${seed}, гологдол ${P.def} %, скан ${P.scan} мс). Мөчлөгийн хугацаа ≈ <b>${nf(cy, 2)} с</b>.<br>` + chk.map(([ok, n, d]) => `${okc(ok)} ${esc(n)} — ${esc(d)}`).join("<br>") + (A.msgs.length ? `<br><b>Гэмтэл:</b> ${esc(A.msgs[0])}` : ""));
    X.step(3); if (sc === chk.length) X.step(5);
  }
  function mean(a) { return a.length ? a.reduce((s, q) => s + q, 0) / a.length : NaN; }
  /* ---- дүрслэл ---- */
  function draw() {
    tab.rotation.y = Mc.phi * D2R; let dirty = false;
    for (let k = 0; k < 4; k++) { const p = Mc.sl[k]; if (p) { const a = k * Math.PI / 2; m4.makeTranslation(RS * Math.cos(a), 0.42, -RS * Math.sin(a)); prt.setMatrixAt(k, m4); const cc = p.mark ? PCOL.bad : p.ok ? PCOL.ok : p.drilled ? PCOL.dr : PCOL.raw; if (prt._c?.[k] !== cc) { (prt._c ||= [])[k] = cc; prt.setColorAt(k, cc); dirty = true; } } else prt.setMatrixAt(k, Z0); }
    prt.instanceMatrix.needsUpdate = true; if (dirty) prt.instanceColor.needsUpdate = true;
    ldP.position.x = 4.2 - Mc.ld * 2.0; dh.position.y = 3.6 - Mc.dr * 1.1; if (O.SPN) bit.rotation.y += 0.9; ph.position.y = 3.0 - Mc.pr * 0.55; ejP.position.z = 0.2 + Mc.ej * 1.6; gate3.rotation.y = O.REJ ? 0.6 : 0;
    magS.scale.y = Math.max(0.01, Mc.mag / 12 * 2.6); magS.visible = Mc.mag > 0;
    lRun.material.emissiveIntensity = O.LRUN ? 2 : 0; lFlt.material.emissiveIntensity = Mc.fault || es ? (Mc.t * 3 % 1 < 0.5 ? 2.2 : 0.2) : 0; esB.position.z = es ? 0.36 : 0.45;
  }
  const I = {
    title: "PLC алхамт удирдлага: эргэдэг ширээт станцын GRAFCET (SFC) — зэрэгцээ ба сонгох салаа, горим, аваарын зогсолт",
    goal: "Ачих, өрөмдөх, шалгах, буулгах 4 байрлалтай <b>эргэдэг ширээт</b> станцыг <b>GRAFCET (IEC 60848, SFC)</b>-ээр программчилна: алхам, шилжилтийн нөхцөл (мэдрэгч, ирмэг ↑, алхмын хугацаа), N/S/R үйлдэл, 4 станцын <b>зэрэгцээ салаа ба синхрончлол</b>, шалгалтын үр дүнгээр <b>сонгох салаа</b>, <b>автомат / нэг мөчлөг / гар</b> горим, <b>аваарын зогсолт</b> ба анхны төлөвт албадах. <b>Хувьслын дүрмүүд</b>ийн (тогтвортой байдал хайх ба скан бүрд нэг алхам) ялгааг ажиглаж, бэлдэц алдаатай программуудын (синхрончлолгүй, ирмэггүй) гэмтлийг олж засаад, <b>автомат шалгалтын сценари</b>-г бүрэн давуулна.",
    kit: ["Эргэдэг ширээт станц: индексийн мотор, POS мэдрэгч, 4 бэхэлгээ", "S0 тэжээгч + моностабиль түлхэгч (LI/LO)", "S1 өрмийн шпиндель (SPN), тэжээлийн цилиндр (DDN), DU/DD", "S2 нүхний щуп (PDN), PU/PD, гологдол тэмдэглэгч", "S3 буулгах түлхэгч (EJ), гологдлын хаалт (REJ), BAD мэдрэгч", "Операторын пульт: START, STOP, горим сонгогч, аваарын товч, дохиоллын гэрэл", "PLC (скан 5–50 мс), GRAFCET засварлагч"],
    theory: "<p><b>GRAFCET-ийн хувьслын 5 дүрэм</b> (IEC 60848): 1) анхны төлөвт анхны алхмууд идэвхтэй; 2) шилжилт <i>идэвхжсэн</i> = өмнөх бүх алхам идэвхтэй; <i>давагдана</i> = идэвхжсэн ба нөхцөл (рецептив) үнэн; 3) давахад өмнөх бүх алхам унтарч, дараах бүх алхам зэрэг асна; 4) зэрэг давагдах шилжилтүүд зэрэг давагдана; 5) зэрэг асах ба унтрах алхам идэвхтэй хэвээр.</p>" +
      "<p><b>Тогтвортой байдал хайх</b>: оролт өөрчлөгдөхгүй байхад нөхцөл үнэн хэвээр байгаа шилжилтүүдийг дараалан давж тогтвортой төлөвт хүртэл давтана (ирмэг ↑ зөвхөн эхний давталтад). <b>PLC SFC</b> (IEC 61131-3)-д скан бүрд нэг хувьсал — дамжин өнгөрөх алхам ч нэг скан идэвхтэй болж, гаралт нь нэг скан гарна. <b>Зэрэгцээ салаа</b> (давхар шугам) — бүх салаа зэрэг эхэлж, нийлэх шилжилт бүх салааны сүүлийн алхам идэвхтэй үед л давагдана (синхрончлол); <b>сонгох салаа</b> — нөхцөлүүд нь харилцан үгүйсгэх ёстой.</p>" +
      "<p><b>Түвшин ба ирмэг</b>: POS нь ширээ байрлалд байх бүх хугацаанд 1 — индекс эхлэх мөчид ч 1 тул ↑POS (өсөх ирмэг) хэрэгтэй. <b>Үйлдэл</b>: N — алхам идэвхтэй үед, S/R — асахад хадгалах/арилгах. <b>Горим</b>: тусдаа GRAFCET (X20/X21) нь үндсэн дарааллыг START/STOP-оор зохицуулна; STOP — мөчлөгийн төгсгөлд; нэг мөчлөг. <b>Аваар</b>: гаралтыг тэр дор тасалж GRAFCET-ийг анхны төлөвт албадна (F/G1:{INIT}); сэргээхдээ механизмыг анхны байрлалд аваачиж, START-гүй дахин хөдлөхгүй байх ёстой (IEC 60204-1, ангилал 0/1 зогсолт).</p>",
    safety: "Аваарын товч нь PLC-ийн программаас үл хамаарах аюулгүйн реле/хэлхээгээр гаралтын тэжээлийг тасална (ISO 13850, ISO 13849-1 PL); программын аваарын логик нь зөвхөн нэмэлт. Ширээний эргэлтийн мужид хашлага, хаалганы түгжээ. Гар горимд механизмуудын харилцан түгжээг (ширээ ↔ өрөм) программ хамгаалахгүй тул анхаарна. Өрмийн шпиндель эргэлдэж байхад гар, бээлий ойртуулахгүй.",
    steps: ["Бэлдэц «Зэрэгцээ салаатай»-г ачаалж GRAFCET-ийн бүтэц, хувьсагчдыг судална", "Автомат горимд START дарж идэвхтэй алхмуудын шилжилтийг ажиглана, STOP-оор мөчлөгийн төгсгөлд зогсооно", "Нэг мөчлөг ба гар горим, аваарын товч, анхны байрлалд сэргээхийг туршина", "«Автомат шалгалт» ажиллуулж үр дүнгээ бүртгэнэ", "Алдаатай бэлдэцүүдийн (синхрончлолгүй, POS түвшин) гэмтлийг олж засна, хувьслын дүрмийг сольж ялгааг тайлбарлана", "Өөрийн (эсвэл зассан) программаар автомат шалгалтын бүх шалгуурыг давуулна"],
    params: [
      { k: "prog", n: "Программын бэлдэц (ачаалахад солигдоно)", opts: Object.entries(SF_PRE).map(([k, p]) => [k, p.n]), v: "par" },
      { k: "mode", n: "Горим сонгогч", opts: [["auto", "Автомат (тасралтгүй)"], ["sgl", "Нэг мөчлөг"], ["man", "Гар (GRAFCET царцаана)"]], v: "auto" },
      { k: "evo", n: "Хувьслын дүрэм", opts: [["stab", "Тогтвортой байдал хайх (IEC 60848)"], ["scan", "Скан бүрд нэг хувьсал (PLC SFC)"]], v: "stab" },
      { k: "scan", n: "PLC скан хугацаа", u: "мс", min: 5, max: 50, step: 5, v: 10 },
      { k: "def", n: "Түүхий эдийн гологдлын хувь", u: "%", min: 0, max: 50, step: 5, v: 20 },
      { k: "jog", n: "Гар горимд ажиллуулах гаралт", opts: SF_OUT.filter((q) => q !== "LRUN").map((q) => [q, `${q} — ${SF_DESC[q]}`]), v: "DDN" },
    ],
    actions: [{ k: "start", n: "START", icon: "play", pri: true }, { k: "stop", n: "STOP", icon: "stop" }, { k: "es", n: "Аваарын товч", icon: "zap" }, { k: "home", n: "Анхны байрлалд (сэргээх)", icon: "reset" },
      { k: "jog", n: "Гараар ажиллуулах (дарж байх)", icon: "shuffle", hold: true }, { k: "test", n: "Автомат шалгалт", icon: "check" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t, с", y: "Идэвхтэй алхмын тоо · индекс", type: "line", series: [{ n: "Идэвхтэй алхам", c: "#16a34a" }, { n: "IDX", c: "#f59e0b" }] },
    cols: ["Үйлдэл", "Программ", "Хувьсал", "Мөчлөг, с", "Эд анги", "Гэмтэл", "Дүгнэлт"],
    view: { pos: [1.5, 8.6, 12.6], target: [0, 1.8, 0.4] },
    reset() { Mc = sfMach(seed, +P.def / 100); v = {}; pv = {}; O = {}; es = false; home = false; jog = false; pulse = { START: 0, STOP: 0 }; lastIdx = 0; cycT = []; test = null; loadPre(P.prog); X.act("es", { on: false }); X.result(null); sfInputs(Mc, v); draw(); },
    onParam(k) {
      if (k === "prog") { loadPre(P.prog); X.step(0); if (P.prog === "nosync" || P.prog === "noedge") X.note("Алдаатай бэлдэц: ажиллуулж гэмтлийг олоод засна"); X.sync(); }
      else if (k === "mode") { X.step(2); if (P.mode === "man") X.note("Гар горим: GRAFCET царцаав — «Гараар ажиллуулах»-аар нэг гаралтыг ажиллуулна"); }
      else if (k === "evo") { X.step(4); X.note(P.evo === "scan" ? "Скан бүрд нэг хувьсал: дамжин өнгөрөх алхмууд нэг скан идэвхтэй болно" : "Тогтвортой байдал хайх: тогтвортой төлөв хүртэл давтана"); }
      else if (k === "def") { Mc.def = +P.def / 100; }
    },
    onAction(k, down) {
      if (k === "jog") { jog = !!down && P.mode === "man"; if (down && P.mode !== "man") X.note("Гараар ажиллуулахад горим сонгогчийг «Гар» болгоно", true); return; }
      if (down === false) return;
      if (k === "start") { if (es) { X.note("Аваарын товч дарагдсан хэвээр", true); return; } press("START"); X.step(1); }
      else if (k === "stop") press("STOP");
      else if (k === "es") { toggleES(); X.step(2); }
      else if (k === "home") { if (es) { X.note("Эхлээд аваарын товчийг суллана", true); return; } Mc.fault = null; sfForce(E); home = true; if (Mc.mag <= 0) Mc.mag = 12; X.note("Сэргээх: түлхэгч, өрөм, щуп буцаж, ширээ байрлалд ирнэ; GRAFCET анхны төлөвт"); }
      else if (k === "test") runTest();
      else if (k === "rec") X.row(["Заалт", progName(), P.evo, cycT.length ? +mean(cycT).toFixed(2) : "—", Mc.done.length, Mc.coll + Mc.brk, `X: ${[...E.X].join(",")}; сайн ${Mc.good}, гологдол ${Mc.rej}, буруу ${Mc.wrong}`]);
    },
    tick(dt) {
      if (!Mc || !E) return; dt = Math.min(0.05, dt); const hs = +P.scan / 1000; tAcc += dt; let n = 0;
      while (tAcc >= hs && n++ < 20) { tAcc -= hs; scan(hs); pulse.START -= hs; pulse.STOP -= hs; }
      if (n >= 20) tAcc = 0;
      draw(); if (flash > 0) flash -= dt;
      if (g10(dt)) { drawChart(false); const ml = `Горим: ${{ auto: "АВТОМАТ", sgl: "НЭГ МӨЧЛӨГ", man: "ГАР" }[P.mode]}${es ? " · АВААР" : Mc.fault ? " · ГЭМТЭЛ" : home ? " · СЭРГЭЭЖ БАЙНА" : ""}`; if (modeL._s !== ml) { modeL._s = ml; modeL.set(ml); } const bt = `Сайн ${Mc.good} · Гологдол ${Mc.rej} · Буруу ${Mc.wrong}`; if (bins._s !== bt) { bins._s = bt; bins.set(bt); } }
      if (g4(dt)) { liveUI(); X.plot(0, +Mc.t.toFixed(1), E.X.size); X.plot(1, +Mc.t.toFixed(1), O.IDX ? 1 : 0); }
    },
    read() {
      if (!E) return [];
      return [["Идэвхтэй алхмууд", [...E.X].sort((a, b) => a - b).map((s) => "X" + s).join(", ") || "—"], ["Гаралт", SF_OUT.filter((q) => O[q]).join(" ") || "—"], ["Ширээний өнцөг", nf(((Mc.phi % 360) + 360) % 360, 1), "°"], ["Мөчлөгийн хугацаа (дундаж)", cycT.length ? nf(mean(cycT), 2) : "—", "с"],
        ["Сайн / гологдол / буруу", `${Mc.good} / ${Mc.rej} / ${Mc.wrong}`], ["Тэжээгчид", String(Mc.mag), "ш"], ["Мөргөлдөөн / хугарал", `${Mc.coll} / ${Mc.brk}`], ["Давхар идэвхжилт (unsafe)", String(E.unsafe)], ["Төлөв", es ? "АВААР" : Mc.fault || (home ? "сэргээж байна" : "хэвийн")]];
    },
    // идэвхтэй алхам бүгд анхны (X0, X20 г.м.) бол станц сул зогсож байна; аваар/гэмтэлд (GRAFCET царцсан) — false
    busy: () => {
      if (!E || !Mc || es || Mc.fault) return false;
      if (home || O.IDX) return true;
      for (const s of E.X) if (!C.steps.get(s)?.init) return true;
      return false;
    },
    snap: () => ({ prog, seed, es }),
    load(s) {
      if (!s || !s.prog || !Array.isArray(s.prog.s) || !Array.isArray(s.prog.t)) return;
      const np = { s: s.prog.s.filter(Array.isArray).slice(0, 40).map((q) => [clamp(parseInt(q[0], 10) || 0, 0, 99), q[1] ? 1 : 0, String(q[2] ?? "").slice(0, 60)]), t: s.prog.t.filter(Array.isArray).slice(0, 60).map((q) => [String(q[0] ?? "").slice(0, 30), String(q[1] ?? "").slice(0, 30), String(q[2] ?? "").slice(0, 120)]) };
      // программ, seed өөрчлөгдөөгүй бол дахин хөрвүүлэх, засварлагчийг дахин зурах (input-ийн focus алдагдана), станцыг тэглэхгүй
      if (JSON.stringify(np) !== JSON.stringify(prog)) { prog = np; compile(false); renderUI(); }
      if (Number.isFinite(+s.seed) && (+s.seed >>> 0) !== seed) { seed = +s.seed >>> 0; Mc = sfMach(seed, +P.def / 100); sfForce(E); home = false; }
      if (es !== !!s.es) { es = !!s.es; X.act("es", { on: es }); }
    },
    dispose() { pg.dispose(); },
  };
  return I;
};

/* ======================= fusion — мэдрэгчийн дохио боловсруулалт: энкодер, ачааллын эс → ADC, IMU нэгтгэл ======================= */
const FU_ST = [0, 1, 3, 2];  // (A,B) → квадратурын төлөв: 00→0, 10→1, 11→2, 01→3  (индекс = A + 2B)
const FU_PK = { N: "enc", rpm: "enc", dec: "enc", fs: "enc", emi: "enc", filt: "enc", mass: "cell", vex: "cell", gain: "cell", bits: "cell", cfs: "cell", fc: "cell", navg: "cell", hum: "cell", vibm: "cell", prof: "imu", alpha: "imu", anoise: "imu", avib: "imu", gnoise: "imu", drift: "imu" };
const FU_IC = ["", "#f8fafc", "#f59e0b", "#ef4444", "#a78bfa"];
const FU_CELL = { cap: 10, S: 2.0, Vref: 2.5, zb: 0.1, gt: 0.0025 };   // кг, мВ/В, В; тэг тэнцвэр ±0.1 мВ/В, мэдрэмжийн хүлцэл ±0.25 %

M.fusion = (X) => {
  const P = X.p, NS = 520, sc = new Float32Array(NS * 4);
  let seed = newSeed(), R = rng(seed), E = null, Cc = null, U = null, scrK = "", recK = 0, swp = null;
  const g10 = gate(10), g4 = gate(4), _m4 = new T.Matrix4(); let wN = -1;
  X.add(X.box(15.4, 0.2, 5.4, "#d5dae0", { r: 0.7 }), 0, 0, 0);
  /* ---- энкодертэй мотор (зүүн) ---- */
  const eg = new T.Group(); X.add(eg, -5.0, 0.2, 0.4);
  eg.add(at(cylX(X, 0.55, 1.6, "#1e3a8a", { m: 0.4, r: 0.4 }), 0.2, 0.75, 0)); eg.add(at(X.box(1.4, 0.2, 1.0, "#334155"), -0.6, 0, 0));
  const [dcv, dcx] = canvas(256, 256); dcx.fillStyle = "#0f172a"; dcx.fillRect(0, 0, 256, 256); dcx.fillStyle = "#e5e7eb"; dcx.beginPath(); dcx.arc(128, 128, 126, 0, TAU); dcx.fill(); dcx.fillStyle = "#111827"; for (let i = 0; i < 60; i += 1) { const a0 = i * TAU / 60; dcx.beginPath(); dcx.moveTo(128 + 96 * Math.cos(a0), 128 + 96 * Math.sin(a0)); dcx.arc(128, 128, 122, a0, a0 + TAU / 120); dcx.arc(128, 128, 96, a0 + TAU / 120, a0, true); dcx.fill(); } dcx.fillStyle = "#64748b"; dcx.beginPath(); dcx.arc(128, 128, 30, 0, TAU); dcx.fill();
  const disk = new T.Mesh(new T.CircleGeometry(0.7, 48), new T.MeshStandardMaterial({ map: ctex(dcv), side: T.DoubleSide, roughness: 0.5 })); disk.rotation.y = Math.PI / 2;
  const dg = new T.Group(); dg.position.set(0.45, 0.75, 0); dg.add(disk); eg.add(dg); eg.add(at(cylX(X, 0.05, 0.5, "#d1d5db", { m: 0.9 }), 0.7, 0.75, 0));
  const fork = X.box(0.25, 0.5, 0.35, "#111827", { r: 0.5 }); fork.position.set(0.45, 1.25, 0); eg.add(fork);
  const ledA = own(X, "#3b2f12", { e: "#facc15", ei: 0 }), ledB = own(X, "#082f49", { e: "#38bdf8", ei: 0 }); [[ledA, -0.08], [ledB, 0.08]].forEach(([m, z]) => { const s = X.sphere(0.05, m); s.position.set(0.45, 1.55, z); eg.add(s); });
  X.tag(eg, "DC мотор + оптик инкремент энкодер: квадратур A, B (90° шилжилттэй), N зураас/эрг; LED — A, B түвшин");
  X.label("Энкодер", [-5.0, 2.4, 0.4]);
  /* ---- ачааллын эс (дунд) ---- */
  const cg = new T.Group(); X.add(cg, -0.8, 0.2, 0.4);
  cg.add(at(X.box(0.8, 2.6, 1.0, "#475569", { m: 0.4 }), -1.2, 0, 0));
  const beam = new T.Group(); beam.position.set(-0.8, 2.15, 0); cg.add(beam); beam.add(at(X.box(2.6, 0.32, 0.45, "#cbd5e1", { m: 0.85, r: 0.3 }), 1.3, -0.16, 0));
  [0.5, 0.75].forEach((x) => beam.add(at(X.box(0.18, 0.02, 0.3, "#d97706", { r: 0.5 }), x, 0.0, 0)));
  const hang = new T.Group(); hang.position.set(2.4, -0.16, 0); beam.add(hang); hang.add(at(X.cyl(0.03, 0.03, 0.9, "#9ca3af", { m: 0.8 }), 0, -0.9, 0));
  const wts = inst(X, new T.CylinderGeometry(0.28, 0.28, 0.08, 24), X.mat("#57534e", { m: 0.7, r: 0.35 }), Array.from({ length: 10 }, (_, i) => [0, -0.95 + i * 0.085, 0, 1, 1, 1]), null, hang);
  X.tag(cg, `Хөндий консоль ачааллын эс ${FU_CELL.cap} кг, ${FU_CELL.S} мВ/В, бүтэн Уитстоны гүүр (4 тензорезистор), жин 1 кг-ийн дискүүд`);
  X.label("Ачааллын эс", [-0.6, 3.0, 0.4]);
  /* ---- IMU-тай хазайдаг тавцан (баруун) ---- */
  const ig = new T.Group(); X.add(ig, 4.4, 0.2, 0.4); ig.add(at(X.box(1.4, 1.0, 1.0, "#334155", { m: 0.4 }), 0, 0, 0)); ig.add(at(X.box(0.3, 0.6, 0.3, "#64748b"), 0, 1.0, 0));
  const plat = new T.Group(); plat.position.set(0, 1.75, 0); ig.add(plat); plat.add(at(X.box(2.2, 0.08, 1.4, "#94a3b8", { m: 0.6, r: 0.4 }), 0, 0, 0));
  const imu = X.box(0.5, 0.06, 0.4, "#15803d", { r: 0.5 }); imu.position.set(0.3, 0.08, 0); plat.add(imu); plat.add(at(X.box(0.12, 0.05, 0.12, "#111827"), 0.3, 0.14, 0));
  const vib = X.cyl(0.12, 0.12, 0.3, "#b91c1c", { m: 0.5 }); vib.rotation.z = Math.PI / 2; vib.position.set(-0.7, 0.2, 0.3); plat.add(vib); const ecc = X.box(0.06, 0.18, 0.06, "#f59e0b"); ecc.position.set(-0.55, 0.26, 0.3); plat.add(ecc);
  X.tag(ig, "Серво хазайлгагч тавцан: 6 тэнхлэгийн IMU (3 акселерометр + 3 гироскоп, 100 Гц), чичиргээний мотор (25 Гц)"); X.label("IMU тавцан", [4.4, 3.2, 0.4]);
  /* ---- осциллограф ---- */
  const osc = X.device({ w: 3.4, h: 2.3, d: 1.2, color: "#d1d5db", screen: { w: 3.0, h: 1.75, px: 640, bg: "#04140c" } }); X.add(osc.g, 1.8, 0.2, -2.0); X.tag(osc.g, "Осциллограф / логик анализатор: сонгосон гинжний дохио");

  /* ---- энкодер ---- */
  const lines = () => +P.N || 1024, kdec = () => +P.dec || 4;
  function encNew() { const Q = { th: 0, w: 0, cnt: 0, s: 0, ill: 0, gnext: 0, lastA: 0, lastB: 0, fa: 0, fb: 0, ca: 0, cb: 0, na: 0, nb: 0, lastE: 0, dtE: 0, cntW: 0, tW: 0, nM: 0, nT: 0, t: 0, err: 0 }; encSync(Q); return Q; }
  // A = frac(f) < ½, B = frac(f − ¼) < ½ → урагш эргэхэд төлөв 0 → 1 → 2 → 3 (00 → 10 → 11 → 01)
  const _AB = [0, 0];
  function encRaw(th, N, o = _AB) { const f = th * N / TAU; o[0] = ((f % 1) + 1) % 1 < 0.5 ? 1 : 0; o[1] = ((((f - 0.25) % 1) + 1) % 1) < 0.5 ? 1 : 0; return o; }
  function encSync(Q) { const [a, b] = encRaw(Q.th, lines()); Q.s = FU_ST[a + 2 * b]; Q.lastA = Q.fa = Q.ca = a; Q.lastB = Q.fb = Q.cb = b; Q.na = Q.nb = 0; Q.cnt = Math.round(Q.th * kdec() * lines() / TAU); Q.ill = 0; Q.cntW = Q.cnt; Q.tW = 0; }
  function encStep(Q, dt) {
    const N = lines(), fs = +P.fs * 1000, k = kdec(), wT = (+P.rpm) * TAU / 60, n = Math.min(40000, Math.ceil(dt * fs)), h = dt / n, glr = P.emi ? 400 : 0, gw = 2e-6;
    for (let i = 0; i < n; i++) {
      Q.t += h; Q.w += (wT - Q.w) * Math.min(1, h / 0.15); Q.th += Q.w * h;
      encRaw(Q.th, N); let a = _AB[0], b = _AB[1];
      // EMI: Пуассоны импульс (2 мкс); түүвэр түүнийг барих магадлал ≈ t_имп·f_s
      if (glr && Q.t >= Q.gnext) { Q.gnext = Q.t - Math.log(1 - R()) / glr; if (R() < Math.min(1, gw * fs)) a ^= 1; }
      // дижитал шүүлтүүр: шинэ түвшин 3 дараалсан түүвэрт тогтвол л хүлээн авна
      if (P.filt) {
        if (a !== Q.fa) { if (a === Q.ca) Q.na++; else { Q.ca = a; Q.na = 1; } if (Q.na >= 3) { Q.fa = a; Q.na = 0; } } else { Q.ca = a; Q.na = 0; } a = Q.fa;
        if (b !== Q.fb) { if (b === Q.cb) Q.nb++; else { Q.cb = b; Q.nb = 1; } if (Q.nb >= 3) { Q.fb = b; Q.nb = 0; } } else { Q.cb = b; Q.nb = 0; } b = Q.fb;
      }
      const ns = FU_ST[a + 2 * b], d = (ns - Q.s + 4) % 4, pa = Q.lastA;
      if (d) {
        if (d === 2) Q.ill++;
        else { const dir = d === 1 ? 1 : -1; let inc = 0; if (k === 4) inc = dir; else if (k === 2) { if (a !== pa) inc = dir; } else if (a && !pa) inc = b ? -1 : 1; if (inc) { Q.cnt += inc; Q.dtE = Q.t - Q.lastE; Q.lastE = Q.t; } }
      }
      Q.s = ns; Q.lastA = a; Q.lastB = b;
      Q.tW += h; if (Q.tW >= 0.01) { Q.nM = (Q.cnt - Q.cntW) / (k * N) / Q.tW * 60; Q.cntW = Q.cnt; Q.tW = 0; }
    }
    Q.nT = Q.dtE > 0 && Q.t - Q.lastE < 0.2 ? Math.sign(Q.w || 1) * 60 / (k * N * (Math.round(Q.dtE * 1e6) / 1e6)) : 0;
    Q.err = (Q.cnt * TAU / (k * N) - Q.th) * R2D;
  }
  /* ---- ачааллын эс ---- */
  function cellNew() { const r = rng(seed ^ 0x1234567); return { off: (r() * 2 - 1) * FU_CELL.zb, gk: 1 + (r() * 2 - 1) * FU_CELL.gt, y: 0, t: 0, ts: 0, code: 0, avg: [], disp: 0, tare: 0, k: null, lt: new Float64Array(400), lc: new Float64Array(400), ly: new Float64Array(400), li: 0, ln: 0, sat: 0, ph: r() * TAU }; }
  function cellV(Q, t) {
    const S = FU_CELL.S, Vex = +P.vex, m = +P.mass + (+P.vibm) * Math.sin(TAU * 37 * t);
    const vin = (S * Q.gk * m / FU_CELL.cap + Q.off) * Vex / 1000 + (+P.hum) * 1e-6 * Math.sin(TAU * 50 * t + Q.ph) + 0.6e-6 * R.g();
    return FU_CELL.Vref / 2 + (+P.gain) * vin;
  }
  function cellStep(Q, dt) {
    const fs = +P.cfs, tau = 1 / (TAU * +P.fc), n = Math.ceil(dt / 1e-4), h = dt / n, bits = +P.bits, Nc = 2 ** bits, navg = +P.navg;
    for (let i = 0; i < n; i++) {
      Q.t += h; const x = cellV(Q, Q.t); Q.y += (x - Q.y) * (1 - Math.exp(-h / tau)); Q.ts += h;
      if (Q.ts >= 1 / fs) { Q.ts -= 1 / fs; const vin = clamp(Q.y, 0, FU_CELL.Vref); Q.sat = Q.y > FU_CELL.Vref || Q.y < 0 ? 1 : Q.sat * 0.98; Q.code = Math.min(Nc - 1, Math.floor(vin / FU_CELL.Vref * Nc)); Q.avg.push(Q.code); if (Q.avg.length > navg) Q.avg.shift();
        let c = 0; for (let j = 0; j < Q.avg.length; j++) c += Q.avg[j]; c /= Q.avg.length; Q.disp = Q.k ? (c - Q.tare) * Q.k : NaN; Q.cAvg = c; Q.lt[Q.li] = Q.t; Q.lc[Q.li] = Q.code; Q.ly[Q.li] = Q.y; Q.li = (Q.li + 1) % 400; Q.ln = Math.min(400, Q.ln + 1); }
    }
  }
  const cellLSBg = () => FU_CELL.Vref / 2 ** +P.bits / (+P.gain * FU_CELL.S * +P.vex / 1000 / FU_CELL.cap) * 1000;
  const alias = (f, fs) => { const r = ((f % fs) + fs) % fs; return Math.min(r, fs - r); };
  /* ---- IMU ---- */
  function imuNew() { const r = rng(seed ^ 0xabcdef); return { r, t: 0, th: 0, w: 0, tgt: 0, b: (r() * 2 - 1) * 0.6 * D2R, cf: 0, gy: 0, ac: 0, e2: [0, 0, 0], ne: 0, hb: new Float64Array(600 * 5), hi: 0, hn: 0, ts: 0 }; }
  function imuTarget(t) { const pr = P.prof; return pr === "sine" ? 20 * D2R * Math.sin(TAU * 0.4 * t) : pr === "hold" ? 15 * D2R : (Math.floor(t / 4) % 2 ? 30 : 0) * D2R; }
  function imuStep(Q, dt, r) {
    const n = Math.ceil(dt / 0.001), h = dt / n, Ts = 0.01, al = +P.alpha, sa = +P.anoise * GW / 1000, sg = +P.gnoise * D2R, av = +P.avib, drift = +P.drift;
    for (let i = 0; i < n; i++) {
      Q.t += h; Q.tgt = imuTarget(Q.t); const wn = TAU * 3, acc = wn * wn * (Q.tgt - Q.th) - 2 * 0.7 * wn * Q.w; Q.w += acc * h; Q.th += Q.w * h; Q.ts += h;
      if (Q.ts >= Ts) { Q.ts -= Ts;
        Q.b += 0.02 * D2R * Math.sqrt(Ts) * r.g();                             // тэг шилжилтийн санамсаргүй тэнүүчлэл (°/с/√с); дрифтийн үржвэрийг доор wm-д нэг л удаа
        const lin = av * Math.sin(TAU * 25 * Q.t) + av * 0.3 * r.g(), ax = GW * Math.sin(Q.th) + lin * Math.cos(Q.th) + sa * r.g() + acc * 0.03, az = GW * Math.cos(Q.th) - lin * Math.sin(Q.th) + sa * r.g();
        const wm = Q.w + Q.b * drift + sg * r.g(), tha = Math.atan2(ax, az);
        Q.ac = tha; Q.gy += wm * Ts; Q.cf = al * (Q.cf + wm * Ts) + (1 - al) * tha;
        if (Q.t > 2) { Q.e2[0] += (Q.cf - Q.th) ** 2; Q.e2[1] += (Q.ac - Q.th) ** 2; Q.e2[2] += (Q.gy - Q.th) ** 2; Q.ne++; }
        const o = Q.hi * 5; Q.hb[o] = Q.t; Q.hb[o + 1] = Q.th; Q.hb[o + 2] = Q.ac; Q.hb[o + 3] = Q.gy; Q.hb[o + 4] = Q.cf; Q.hi = (Q.hi + 1) % 600; Q.hn = Math.min(600, Q.hn + 1); }
    }
  }
  const hAt = (Q, j, k) => Q.hb[((Q.hi - Q.hn + j + 600) % 600) * 5 + k];   // j-р (хуучнаас) бичлэгийн k-р утга
  const rms = (Q, i) => Q.ne ? Math.sqrt(Q.e2[i] / Q.ne) * R2D : NaN;
  function sweepAlpha() {
    const al0 = +P.alpha, out = [], als = [0.5, 0.8, 0.9, 0.95, 0.97, 0.98, 0.99, 0.995, 0.998, 0.999];
    for (const a of als) { X.p.alpha = a; const Q = imuNew(), r = rng(seed ^ 0x777); for (let t = 0; t < 30; t += 0.05) imuStep(Q, 0.05, r); out.push([a, rms(Q, 0)]); }
    X.p.alpha = al0; swp = out; const best = out.reduce((b, q) => q[1] < b[1] ? q : b, out[0]);
    X.chartCfg({ x: "α", y: "RMS алдаа, °", type: "both", series: [{ n: "Комплементар шүүлтүүр", c: "#7c3aed" }], lines: [] }); X.plotSet(0, out.map(([a, e]) => [a, +e.toFixed(3)]));
    X.row(["IMU", "α шүүрдэлт (30 с)", `α_opt ≈ ${best[0]}`, `RMS ${nf(best[1], 2)}°`, `τ = ${nf(best[0] * 0.01 / (1 - best[0]), 2)} с`, "хамгийн бага алдаатай α"]); X.step(4);
    X.result(`<b>α шүүрдэлт</b> (ижил seed-тэй 30 с): хамгийн бага RMS алдаа <b>α ≈ ${best[0]}</b> (τ = α·T_s/(1 − α) ≈ ${nf(best[0] * 0.01 / (1 - best[0]), 2)} с) — ${nf(best[1], 2)}°. Бага α → акселерометрийн чичиргээ, шуугиан нэвтэрнэ; α → 1 бол гироскопын дрифт засагдахгүй.`);
  }
  /* ---- горим, график ---- */
  function chartFor() {
    const c = P.ch;
    return c === "enc" ? { x: "t, с", y: "Өнцгийн алдаа, ° · хуурамч шилжилт", type: "line", series: [{ n: "θ_тоолсон − θ_жинхэнэ, °", c: "#2563eb" }, { n: "Хуурамч шилжилт (×0.1)", c: "#e11d48" }], lines: [] }
      : c === "cell" ? { x: "t, с", y: "Заалт, кг · ADC код/1000", type: "line", series: [{ n: "Заалт, кг (калибровкын дараа)", c: "#2563eb" }, { n: "ADC код ÷ 1000", c: "#94a3b8" }], lines: [] }
      : { x: "t, с", y: "θ, °", type: "line", series: [{ n: "θ жинхэнэ", c: "#0f172a" }, { n: "θ_acc", c: "#f59e0b" }, { n: "θ_gyro (интеграл)", c: "#e11d48" }, { n: "θ комплементар", c: "#7c3aed" }], lines: [] };
  }
  function apply(ch) {
    if (ch) { X.chartCfg(chartFor()); swp = null; X.look(P.ch === "enc" ? [-4.6, 1.4, 0] : P.ch === "cell" ? [-0.4, 1.6, 0] : [4.2, 1.6, 0], 8.5); }
    scrK = "";
  }
  /* ---- осциллограф ---- */
  function scope() {
    osc.scr.set((c, W, H) => {
      const x0 = 14, y0 = 34, w = W - 28, h = H - 76; c.strokeStyle = "rgba(74,222,128,0.18)"; c.lineWidth = 1;
      for (let i = 0; i <= 10; i++) { c.beginPath(); c.moveTo(x0 + w * i / 10, y0); c.lineTo(x0 + w * i / 10, y0 + h); c.stroke(); } for (let j = 0; j <= 8; j++) { c.beginPath(); c.moveTo(x0, y0 + h * j / 8); c.lineTo(x0 + w, y0 + h * j / 8); c.stroke(); }
      if (P.ch === "enc") {
        const N = lines(), wv = Math.abs(E.w) > 1e-3 ? Math.abs(E.w) : (+P.rpm || 1) * TAU / 60, Te = TAU / (N * Math.max(1e-3, Math.abs(wv))), win = 6 * Te, fs = +P.fs * 1000;
        txt(c, `A, B, отсчёт · N = ${N}, ×${kdec()}, f_s = ${P.fs} кГц`, 12, 16, { f: F(18, 800), c: "#bbf7d0" }); txt(c, win >= 1e-3 ? `${nf(win / 10 * 1e3, 2)} мс/дел` : `${nf(win / 10 * 1e6, 1)} мкс/дел`, W - 12, 16, { f: FM(16), c: "#86efac", a: "right" });
        const band = [[y0 + h * 0.05, "#facc15", 0, "A"], [y0 + h * 0.4, "#38bdf8", 1, "B"]];
        for (const [top, col, ch, nm] of band) { c.strokeStyle = col; c.lineWidth = 2.4; c.beginPath(); for (let i = 0; i <= 300; i++) { const t = win * i / 300, v = encRaw(t * wv, N)[ch], X0 = x0 + w * i / 300, Y = top + h * 0.25 - v * h * 0.22; i ? c.lineTo(X0, Y) : c.moveTo(X0, Y); } c.stroke(); txt(c, nm, x0 + 4, top + 8, { f: F(16, 800), c: col });
          const ns = Math.min(200, Math.floor(win * fs)); c.fillStyle = "#f472b6"; for (let j = 0; j <= ns; j++) { const t = j / fs, v = encRaw(t * wv, N)[ch]; c.fillRect(x0 + w * t / win - 2, top + h * 0.25 - v * h * 0.22 - 2, 4, 4); } }
        const er = 4 * N * Math.abs(+P.rpm) / 60;
        txt(c, `Ирмэгийн давтамж 4·N·n/60 = ${nf(er / 1000, 1)} кГц ${fs > er ? "<" : "≥"} f_s ${nf(fs / 1000, 0)} кГц${fs > 2 * er ? " ✓" : fs > er ? " (нөөц бага)" : " — алдагдана!"}`, 12, y0 + h * 0.83, { f: F(17, 700), c: fs > er ? "#d1fae5" : "#fca5a5" });
        txt(c, `Тоолуур ${E.cnt} · хуурамч шилжилт ${E.ill} · алдаа ${nf(E.err, 3)}°`, 12, H - 16, { f: F(17, 700), c: "#d1fae5" });
      } else if (P.ch === "cell") {
        const nL = Cc.ln, ri = (j) => (Cc.li - nL + j + 400) % 400, tw = nL ? Cc.lt[ri(nL - 1)] : 0, span = Math.max(0.05, Math.min(1.0, 60 / +P.cfs)), Nc = 2 ** +P.bits;
        txt(c, `Гүүр → ×${P.gain} → RC ${P.fc} Гц → ADC ${P.bits} бит @ ${P.cfs} Гц`, 12, 16, { f: F(18, 800), c: "#bbf7d0" }); txt(c, `${nf(span * 100, 0)} мс/дел`, W - 12, 16, { f: FM(16), c: "#86efac", a: "right" });
        let j0 = nL, mn = Infinity, mx = -Infinity; for (let j = nL - 1; j >= 0; j--) { const i = ri(j); if (Cc.lt[i] < tw - span) break; j0 = j; mn = Math.min(mn, Cc.lc[i]); mx = Math.max(mx, Cc.lc[i]); }
        if (j0 < nL) { const lo = mn - Math.max(2, (mx - mn) * 0.2), hi = mx + Math.max(2, (mx - mn) * 0.2);
          const fy = (v) => y0 + h - (v - lo) / (hi - lo) * h, fx = (i) => x0 + w * (Cc.lt[i] - (tw - span)) / span;
          c.strokeStyle = "#38bdf8"; c.lineWidth = 2; c.beginPath(); for (let j = j0; j < nL; j++) { const i = ri(j), Y = fy(Cc.ly[i] / FU_CELL.Vref * Nc); j > j0 ? c.lineTo(fx(i), Y) : c.moveTo(fx(i), Y); } c.stroke();
          c.strokeStyle = "#facc15"; c.lineWidth = 2.4; c.beginPath(); let ly = 0; for (let j = j0; j < nL; j++) { const i = ri(j), X0 = fx(i), Y = fy(Cc.lc[i]); if (j > j0) c.lineTo(X0, ly); else c.moveTo(X0, Y); c.lineTo(X0, Y); ly = Y; } c.stroke();
          txt(c, `код ${Math.round(lo)} … ${Math.round(hi)} (${nf(hi - lo, 0)} LSB)`, x0 + 4, y0 + 12, { f: F(16, 700), c: "#94a3b8" }); }
        const fa = alias(50, +P.cfs), fv = alias(37, +P.cfs);
        txt(c, `50 Гц → ${nf(fa, 1)} Гц, 37 Гц → ${nf(fv, 1)} Гц (Найквист ${nf(+P.cfs / 2, 1)} Гц)${Cc.sat > 0.5 ? " · ХАНАЛТ!" : ""}`, 12, y0 + h + 18, { f: F(17, 700), c: Cc.sat > 0.5 ? "#fca5a5" : "#d1fae5" });
        txt(c, `LSB = ${nf(cellLSBg(), 3)} г · заалт ${Cc.k ? nf(Cc.disp, 3) + " кг" : "калибровкгүй"}`, 12, H - 14, { f: F(17, 700), c: "#d1fae5" });
      } else {
        const nH = U.hn; txt(c, `IMU 100 Гц · α = ${P.alpha} · τ = ${nf(+P.alpha * 0.01 / (1 - +P.alpha), 2)} с`, 12, 16, { f: F(18, 800), c: "#bbf7d0" });
        if (nH > 2) { const t1 = hAt(U, nH - 1, 0), t0 = t1 - 6, fy = (v) => y0 + h / 2 - v * R2D / 45 * h / 2;
          for (let k = 1; k <= 4; k++) { c.strokeStyle = FU_IC[k]; c.lineWidth = k === 4 ? 3 : 1.8; c.beginPath(); let st = false; for (let j = 0; j < nH; j++) { const tq = hAt(U, j, 0); if (tq < t0) continue; const X0 = x0 + w * (tq - t0) / 6, Y = clamp(fy(hAt(U, j, k)), y0, y0 + h); st ? c.lineTo(X0, Y) : c.moveTo(X0, Y); st = true; } c.stroke(); } }
        txt(c, "жинхэнэ · acc · gyro · комплементар (±45°)", 12, y0 + h + 18, { f: F(16, 700), c: "#94a3b8" });
        txt(c, `RMS: CF ${nf(rms(U, 0), 2)}° · acc ${nf(rms(U, 1), 2)}° · gyro ${nf(rms(U, 2), 2)}°`, 12, H - 14, { f: F(17, 700), c: "#d1fae5" });
      }
    });
  }
  function rec() {
    if (P.ch === "enc") { const er = 4 * lines() * Math.abs(+P.rpm) / 60, ok = E.ill === 0 && Math.abs(E.err) < 360 / (kdec() * lines()) * 1.5;
      X.row(["Энкодер", `N ${lines()}, ×${kdec()}, f_s ${P.fs} кГц, n ${P.rpm} эрг/мин${P.emi ? ", EMI" : ""}${P.filt ? ", шүүлтүүр" : ""}`, `Δθ = ${nf(360 / (kdec() * lines()), 4)}°`, `ирмэг ${nf(er / 1000, 1)} кГц`, `хуурамч ${E.ill}, алдаа ${nf(E.err, 3)}°`, ok ? "зөв тоолж байна" : "тоолол алдагдсан"]);
      X.step(0); if (!ok) X.step(1); }
    else if (P.ch === "cell") { const fa = alias(50, +P.cfs);
      X.row(["Ачааллын эс", `G ${P.gain}, ${P.bits} бит, f_s ${P.cfs} Гц, RC ${P.fc} Гц, N ${P.navg}`, `LSB ${nf(cellLSBg(), 3)} г`, `50 Гц → ${nf(fa, 1)} Гц`, Cc.k ? `заалт ${nf(Cc.disp, 3)} кг (жинхэнэ ${P.mass})` : "калибровкгүй", Cc.sat > 0.5 ? "ADC ханасан — өсгөлт их" : "хэвийн"]);
      X.step(2); if (+P.cfs < 100 && fa < 10) X.step(3); }
    else { X.row(["IMU", `α ${P.alpha}, профиль ${P.prof}, чичиргээ ${P.avib} м/с²`, `τ = ${nf(+P.alpha * 0.01 / (1 - +P.alpha), 2)} с`, `RMS CF ${nf(rms(U, 0), 2)}°`, `acc ${nf(rms(U, 1), 2)}°, gyro ${nf(rms(U, 2), 2)}°`, rms(U, 0) < Math.min(rms(U, 1), rms(U, 2)) ? "нэгтгэл давуу" : "α-г тааруул"]); X.step(4); if (rms(U, 0) < Math.min(rms(U, 1), rms(U, 2))) X.step(5); }
  }
  const I = {
    title: "Мэдрэгчийн дохио боловсруулалт: энкодерын квадратур тайлалт, ачааллын эсийн гүүр → ADC, алиасинг, IMU-ийн комплементар шүүлтүүр",
    goal: "Мехатроникийн гурван мэдрэгчийн гинжийг шат шатаар нь туршина: <b>инкремент энкодер</b>ын A, B дохиог ×1, ×2, ×4 тайлж квадратур төлөвийн машин, түүвэрлэлтийн давтамжийн хязгаар, EMI-ийн импульсийг дижитал шүүлтүүрээр арилгах; <b>ачааллын эс</b>ийн мВ/В гүүрийг хэмжих өсгөгч, RC шүүлтүүр, ADC-аар дамжуулж LSB, ханалт, <b>Найквист ба алиасинг</b>, тэг ба калибровкыг тодорхойлох; <b>IMU</b>-ийн гироскопын дрифт ба акселерометрийн шуугианыг <b>комплементар шүүлтүүр</b>ээр нэгтгэж α-г оновчлох.",
    kit: ["DC мотор + оптик инкремент энкодер (100…2500 зураас), квадратур тайлагч (FPGA/таймер)", "Ачааллын эс 10 кг, 2 мВ/В, хэмжих өсгөгч (G = 1…1000), RC шүүлтүүр, ADC 10…24 бит, эталон жин", "6 тэнхлэгийн IMU (акселерометр + гироскоп, 100 Гц), серво хазайлгагч, чичиргээний мотор", "Осциллограф / логик анализатор"],
    theory: "<p><b>Квадратур энкодер</b>: A ба B нь 90° (цахилгаан) шилжилттэй; төлөвийн дараалал 00 → 10 → 11 → 01 (урагш), эсрэг нь буцаа. ×4 — шилжилт бүрийг төлөвийн машинаар тоолно (Δθ = 360°/(4N)); ×2 — A-ийн хоёр ирмэг; ×1 — A-ийн өсөх ирмэг, чиглэл B-ээс. Хоёр бит зэрэг өөрчлөгдвөл (00 ↔ 11) — <b>хуурамч шилжилт</b>: тайлагчийн түүвэрлэлт f_s нь ирмэгийн давтамж 4·N·n/60-аас бага. ×4 төлөвийн машин нэг импульсийн шуугианыг +1 −1-ээр арилгадаг бол ×1 тоолол хуримтлуулна; дижитал шүүлтүүр (3 дараалсан ижил түүвэр) богино импульсийг хаяна. Хурд: M-арга n = ΔN/(k·N·T_w)·60 (өндөр хурдад), T-арга n = 60/(k·N·Δt) (бага хурдад).</p>" +
      "<p><b>Ачааллын эс</b>: U_гүүр = S·U_ex·m/m_max (S = 2 мВ/В, 5 В → 10 мВ бүрэн ачаалалд); хэмжих өсгөгч G; ADC: LSB = V_ref/2ⁿ, дунд цэгт шилжүүлсэн (V_ref/2) тул G·U_гүүр ≤ V_ref/2 — эс бөгөөс <b>ханалт</b>. Тэг (±0.1 мВ/В) ба мэдрэмжийн (±0.25 %) хазайлтыг <b>тэг тохируулах + эталонтой калибровк</b>оор засна. <b>Найквист</b>: f_s > 2·f_max; f > f_s/2 давтамж f_a = |f − k·f_s| болж «алиаслана» — 50 Гц сүлжээний шуугиан эсвэл 37 Гц чичиргээ удаан хэлбэлзэл мэт харагдана. Эсрэг алиасын RC шүүлтүүр |H| = 1/√(1 + (f/f_c)²); дундажлалт N → шуугиан √N дахин буурна.</p>" +
      "<p><b>IMU</b>: акселерометр θ_acc = atan2(a_x, a_z) — урт хугацаанд үнэн ч шугаман хурдатгал, чичиргээнд мэдрэг; гироскоп θ_g = ∫ω dt — богино хугацаанд зөв ч тэг шилжилт b ба санамсаргүй тэнүүчлэлээр дрифтлэнэ. <b>Комплементар шүүлтүүр</b> θ = α(θ + ω·T_s) + (1 − α)·θ_acc — гироскопт өндөр, акселерометрт нам давтамжийн шүүлтүүр, хугацааны тогтмол τ = α·T_s/(1 − α).</p>",
    safety: "Эргэлдэх энкодерын диск, моторын голд хуруу, утас ойртуулахгүй; дискийн хамгаалалтын тагтай ажиллана. Ачааллын эсийг нэрлэсэн ачааллаас (10 кг) хэтрүүлбэл (≥ 150 %) тензорезистор үүрд гажина — жинг зөөлөн өлгөнө. Хэмжих хэлхээнд газардуулгын гогцоо үүсгэхгүй (нэг цэгт газардуулга), тэжээл асаалттай үед датчик холбохгүй.",
    steps: ["Энкодерыг ×4-өөр тайлж, нягтрал ба тоолуур зөв эсэхийг бүртгэнэ", "Хурд нэмэх эсвэл f_s бууруулж хуурамч шилжилтийг үүсгэн, ×1/×4 ба EMI шүүлтүүрийн ялгааг тайлбарлана", "Ачааллын эсийг тэг тохируулж, эталоноор калибровк хийж, өсгөлт/битийн LSB, ханалтыг шалгана", "Түүвэрлэлтийн давтамжийг бууруулж 50 Гц-ийн алиасинг үүсгээд RC шүүлтүүр, дундажлалтаар засна", "IMU-ийн α-г шүүрдэж хамгийн бага RMS алдааг олно", "Комплементар шүүлтүүрийн алдаа нь акселерометр ба гироскопынхоос бага болохыг бүртгэнэ"],
    params: [
      { k: "ch", n: "Мэдрэгчийн гинж", opts: [["enc", "Инкремент энкодер (квадратур)"], ["cell", "Ачааллын эс → өсгөгч → ADC"], ["imu", "IMU: акселерометр + гироскоп"]], v: "enc" },
      { k: "N", n: "Энкодер: зураас/эрг N", opts: [[100, "100"], [360, "360"], [500, "500"], [1024, "1024"], [2500, "2500"]], v: 1024 },
      { k: "rpm", n: "Моторын хурд n", u: "эрг/мин", min: -3000, max: 3000, step: 10, v: 300 },
      { k: "dec", n: "Тайлалт", opts: [[4, "×4 (төлөвийн машин)"], [2, "×2 (A-ийн 2 ирмэг)"], [1, "×1 (A өсөх ирмэг)"]], v: 4 },
      { k: "fs", n: "Тайлагчийн түүвэрлэлт f_s", opts: [[2, "2 кГц"], [5, "5 кГц"], [20, "20 кГц"], [50, "50 кГц"], [100, "100 кГц"], [200, "200 кГц"]], v: 100 },
      { k: "emi", n: "EMI импульсийн шуугиан (A суваг)", bool: true, v: false },
      { k: "filt", n: "Дижитал шүүлтүүр (3 түүвэр)", bool: true, v: false },
      { k: "mass", n: "Ачаа m", u: "кг", min: 0, max: 10, step: 0.5, v: 2 },
      { k: "vex", n: "Гүүрийн тэжээл U_ex", opts: [[5, "5 В"], [10, "10 В"]], v: 5 },
      { k: "gain", n: "Хэмжих өсгөгч G", opts: [[1, "1"], [10, "10"], [64, "64"], [128, "128"], [500, "500"]], v: 64 },
      { k: "bits", n: "ADC", opts: [[10, "10 бит"], [12, "12 бит"], [16, "16 бит"], [24, "24 бит"]], v: 12 },
      { k: "cfs", n: "ADC түүвэрлэлт f_s", opts: [[10, "10 Гц"], [25, "25 Гц"], [48, "48 Гц"], [100, "100 Гц"], [500, "500 Гц"], [1000, "1000 Гц"]], v: 500 },
      { k: "fc", n: "RC шүүлтүүр f_c", opts: [[2, "2 Гц"], [5, "5 Гц"], [20, "20 Гц"], [100, "100 Гц"], [1000, "1 кГц"]], v: 1000 },
      { k: "navg", n: "Дундажлалт N", opts: [[1, "1"], [4, "4"], [16, "16"], [64, "64"]], v: 1 },
      { k: "hum", n: "50 Гц шуугиан (оролтод)", u: "мкВ", min: 0, max: 50, step: 1, v: 15 },
      { k: "vibm", n: "37 Гц чичиргээ (эквивалент масс)", u: "кг", min: 0, max: 0.3, step: 0.01, v: 0.05 },
      { k: "prof", n: "Тавцангийн хөдөлгөөн", opts: [["step", "Алхам 0 ↔ 30°"], ["sine", "Синус ±20°, 0.4 Гц"], ["hold", "Тогтмол 15°"]], v: "step" },
      { k: "alpha", n: "Комплементар шүүлтүүрийн α", min: 0.5, max: 0.999, step: 0.001, v: 0.9 },
      { k: "anoise", n: "Акселерометрийн шуугиан σ", u: "мg", min: 0, max: 50, step: 1, v: 8 },
      { k: "avib", n: "Чичиргээний хурдатгал", u: "м/с²", min: 0, max: 5, step: 0.1, v: 1.5 },
      { k: "gnoise", n: "Гироскопын шуугиан σ", u: "°/с", min: 0, max: 2, step: 0.05, v: 0.3 },
      { k: "drift", n: "Гироскопын дрифтийн үржвэр", min: 0, max: 3, step: 0.1, v: 1 },
    ],
    actions: [{ k: "zero", n: "Тэг тохируулах (тара)", icon: "reset" }, { k: "cal", n: "Калибровк (эталон = одоогийн m)", icon: "check" }, { k: "sweep", n: "α шүүрдэлт", icon: "zap" }, { k: "rst", n: "Тоолуур, алдааг тэглэх", icon: "minus" }, { k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ мэдрэгч (seed)", icon: "shuffle" }],
    chart: { x: "t, с", y: "Өнцгийн алдаа, ° · хуурамч шилжилт", type: "line", series: [{ n: "θ_тоолсон − θ_жинхэнэ, °", c: "#2563eb" }, { n: "Хуурамч шилжилт (×0.1)", c: "#e11d48" }] },
    cols: ["Гинж", "Тохиргоо", "Нягтрал", "Давтамж", "Хэмжилт", "Дүгнэлт"],
    view: { pos: [-1.0, 5.0, 11.0], target: [-0.5, 1.4, 0] },
    reset() { R = rng(seed); E = encNew(); Cc = cellNew(); U = imuNew(); U.rr = rng(seed ^ 0x55aa); swp = null; apply(true); X.result(null); },
    onParam(k) {
      if (k === "ch") { if (P.ch === "enc") encSync(E); apply(true); return; }
      if (["N", "dec"].includes(k)) { encSync(E); X.step(0); }
      if (k === "fs" || k === "emi" || k === "filt") X.step(1);
      if (k === "cfs" || k === "fc" || k === "navg") { Cc.avg = []; X.step(3); }
      if (k === "gain" || k === "bits") { X.step(2); Cc.k = null; }
      if (k === "alpha") { U.e2 = [0, 0, 0]; U.ne = 0; }
      const want = FU_PK[k]; if (want && P.ch !== want) X.note("Энэ параметр өөр мэдрэгчийн гинжинд хамаарна — «Мэдрэгчийн гинж»-ийг сольж үзнэ");
      scrK = "";
    },
    onAction(k) {
      if (k === "zero") { if (P.ch !== "cell") { X.note("Тара нь ачааллын эсийн гинжинд", true); return; } Cc.tare = Cc.cAvg ?? Cc.code; if (Cc.k) Cc.disp = 0; X.note(`Тэг: код ${nf(Cc.tare, 1)} (тэгийн тэнцвэргүй байдал ${nf(Cc.off, 3)} мВ/В)`); X.step(2); }
      else if (k === "cal") { if (P.ch !== "cell") { X.note("Калибровк нь ачааллын эсийн гинжинд", true); return; } const d = (Cc.cAvg ?? Cc.code) - Cc.tare; if (!(+P.mass > 0) || Math.abs(d) < 5) { X.note("Эхлээд ачаагүй үед тэг тохируулж, дараа нь эталон жин (m > 0) өлгөнө", true); return; } Cc.k = +P.mass / d; X.note(`Калибровк: k = ${nf(Cc.k * 1000, 4)} г/код (${nf(d, 1)} код = ${P.mass} кг)`); X.step(2); }
      else if (k === "sweep") { if (P.ch !== "imu") { X.setParam("ch", "imu"); apply(true); } sweepAlpha(); }
      else if (k === "rst") { encSync(E); U.e2 = [0, 0, 0]; U.ne = 0; U.gy = U.th; X.note("Тоолуур ба алдааны статистик тэглэгдлээ"); }
      else if (k === "rec") rec();
      else if (k === "new") { seed = newSeed(); R = rng(seed); Cc = cellNew(); U = imuNew(); U.rr = rng(seed ^ 0x55aa); X.note(`Шинэ мэдрэгчүүд (seed ${seed}): тэгийн тэнцвэр, мэдрэмж, гироскопын тэг шилжилт өөр`); }
    },
    tick(dt) {
      dt = Math.min(0.05, dt); const ch = P.ch;
      if (ch === "enc") encStep(E, dt); else { E.w += ((+P.rpm) * TAU / 60 - E.w) * Math.min(1, dt / 0.15); E.th += E.w * dt; }
      if (ch === "cell") cellStep(Cc, dt);
      if (ch === "imu") imuStep(U, dt, U.rr);
      dg.rotation.x = E.th % TAU; const ab = encRaw(E.th, lines()); ledA.emissiveIntensity = Math.abs(E.w) * lines() / TAU > 30 ? 1.2 : ab[0] * 2.4; ledB.emissiveIntensity = Math.abs(E.w) * lines() / TAU > 30 ? 1.2 : ab[1] * 2.4;
      const mm = clamp(+P.mass, 0, 10); beam.rotation.z = -mm * 0.004 - (ch === "cell" ? +P.vibm * 0.01 * Math.sin(Cc.t * TAU * 3) : 0); hang.rotation.z = -beam.rotation.z;
      const nW = Math.round(mm); if (nW !== wN) { wN = nW; for (let i = 0; i < 10; i++) { const s = i < nW ? 1 : 0; _m4.makeScale(s, s, s); _m4.setPosition(0, -0.95 + i * 0.085, 0); wts.setMatrixAt(i, _m4); } wts.instanceMatrix.needsUpdate = true; }
      plat.rotation.z = U.th; ecc.rotation.x += (+P.avib > 0 ? 25 * TAU * dt : 0) % TAU;
      if (g10(dt)) scope();
      if (g4(dt)) { if (ch === "enc") { X.plot(0, +E.t.toFixed(2), +E.err.toFixed(4)); X.plot(1, +E.t.toFixed(2), E.ill * 0.1); } else if (ch === "cell") { if (Cc.k) X.plot(0, +Cc.t.toFixed(2), +Cc.disp.toFixed(4)); X.plot(1, +Cc.t.toFixed(2), +(Cc.code / 1000).toFixed(3)); } else if (!swp && U.hn) { const j = U.hn - 1, tq = +hAt(U, j, 0).toFixed(2); for (let k = 1; k <= 4; k++) X.plot(k - 1, tq, +(hAt(U, j, k) * R2D).toFixed(2)); } }
    },
    read() {
      if (P.ch === "enc") { const N = lines(), k = kdec(); return [["Нягтрал Δθ = 360°/(k·N)", nf(360 / (k * N), 4), "°"], ["Тоолуур", String(E.cnt)], ["Жинхэнэ өнцөг", nf(E.th * R2D, 2), "°"], ["Өнцгийн алдаа", nf(E.err, 3), "°"], ["Хуурамч шилжилт", String(E.ill)], ["Ирмэгийн давтамж", nf(4 * N * Math.abs(E.w) / TAU / 1000, 2), "кГц"], ["Хурд: M-арга (10 мс)", nf(E.nM, 1), "эрг/мин"], ["Хурд: T-арга (1 МГц цаг)", nf(E.nT, 1), "эрг/мин"], ["M-аргын нягтрал", nf(60 / (k * N * 0.01), 2), "эрг/мин"]]; }
      if (P.ch === "cell") { const fs = +P.cfs, Hf = (f) => 1 / Math.sqrt(1 + (f / +P.fc) ** 2); return [["Гүүрийн хүчдэл", nf((FU_CELL.S * Cc.gk * +P.mass / FU_CELL.cap + Cc.off) * +P.vex, 3), "мВ"], ["Өсгөгчийн гаралт", nf(Cc.y, 4), "В"], ["ADC код", String(Cc.code)], ["LSB (массаар)", nf(cellLSBg(), 3), "г"], ["Бүрэн хүрээ (ханалтгүй)", nf(FU_CELL.Vref / 2 / (+P.gain * FU_CELL.S * +P.vex / 1000 / FU_CELL.cap), 2), "кг"], ["50 Гц → алиас", nf(alias(50, fs), 1), "Гц"], ["RC: |H(50 Гц)|", nf(Hf(50), 3)], ["Заалт", Cc.k ? nf(Cc.disp, 3) : "калибровкгүй", Cc.k ? "кг" : ""], ["Төлөв", Cc.sat > 0.5 ? "ADC ХАНАСАН" : "хэвийн"]]; }
      return [["θ жинхэнэ", nf(U.th * R2D, 2), "°"], ["θ_acc / θ_gyro", `${nf(U.ac * R2D, 2)} / ${nf(U.gy * R2D, 2)}`, "°"], ["θ комплементар", nf(U.cf * R2D, 2), "°"], ["τ = α·T_s/(1 − α)", nf(+P.alpha * 0.01 / (1 - +P.alpha), 3), "с"], ["RMS: CF / acc / gyro", `${nf(rms(U, 0), 2)} / ${nf(rms(U, 1), 2)} / ${nf(rms(U, 2), 2)}`, "°"], ["Гироскопын тэг шилжилт", nf(U.b * +P.drift * R2D, 3), "°/с"]];
    },
    // snapshot-д зөвхөн seed, тара, калибровк — эдгээр нь үйлдлээр (sync) л өөрчлөгдөнө; α шүүрдэлт синхрон (агшин зуур) тул
    // үргэлжилсэн «явж буй» төлөв байхгүй → 1.2 с тутмын heartbeat хэрэггүй
    busy: () => false,
    snap: () => ({ seed, tare: Cc.tare, k: Cc.k }),
    load(s) {
      if (!s || !Number.isFinite(+s.seed)) return;
      // seed өөрчлөгдсөн үед л мэдрэгчүүдийг дахин үүсгэнэ (IMU-ийн Q.t, RMS статистик, энкодерын тоолуур тэглэгдэхгүй)
      if ((+s.seed >>> 0) !== seed) { seed = +s.seed >>> 0; R = rng(seed); E = encNew(); Cc = cellNew(); U = imuNew(); U.rr = rng(seed ^ 0x55aa); apply(true); }
      Cc.tare = fin(+s.tare); const k = s.k === null || s.k === undefined ? NaN : +s.k; Cc.k = Number.isFinite(k) && k !== 0 ? k : null;
      if (!Cc.k) Cc.disp = NaN; scrK = "";
    },
    dispose() {},
  };
  return I;
};

/* ======================= hyd — цахилгаан гидравлик: хавчих → өрөмдөх дараалал, дарааллын хавхлага / даралтын реле, регенератив холболт ======================= */
// Цилиндр: хавчих Ø50/28 × 30 мм, өрөмдөх тэжээл Ø63/36 × 150 мм (ойртолт 110 мм + өрөмдөлт 40 мм). Талбай см², хүч Н, даралт бар, урсгал см³/с.
const HY = { Acl: 19.63, Aclr: 13.47, Ad: 31.17, ad: 10.18, Adr: 20.99, Fcl: 150, Fdr: 300, dpv: 2, xa: 110 / 150, mu: 0.2, ks: 1.5, Fmax: 15000, hys: 5, tau: 0.04 };
const barN = (F, A) => F / A / 10;   // Н, см² → бар

M.hyd = (X) => {
  const P = X.p, PZ = -2.5;
  let S = null, hoses = [], cyc = null, last = null, schK = "", relK = "", pulse = 0;
  const g10 = gate(10), g20 = gate(20), g4 = gate(4), CLO = X.col("#2563eb"), CHI = X.col("#dc2626"), _c = new T.Color();
  /* ---- 3D: тэжээлийн станц ---- */
  X.add(X.box(15.4, 0.2, 5.8, "#d5dae0", { r: 0.7 }), 0, 0, 0);
  const hpu = new T.Group(); X.add(hpu, -6.1, 0.2, 0.5); hpu.add(X.box(2.4, 1.5, 1.8, "#1e3a8a", { m: 0.4, r: 0.45 })); hpu.add(at(cylX(X, 0.38, 1.1, "#334155", { m: 0.4 }), 0.4, 1.9, 0.1)); hpu.add(at(X.box(0.6, 0.5, 0.5, "#64748b", { m: 0.6 }), -0.5, 1.5, 0.1));
  const rvM = own(X, "#b45309", { m: 0.5, r: 0.4, e: "#f97316", ei: 0 }); hpu.add(at(X.box(0.35, 0.6, 0.35, rvM), 0.85, 1.5, -0.55));
  X.tag(hpu, "Тэжээлийн станц: бак 40 л, тогтмол ажлын эзлэхүүнтэй араан насос, цахилгаан мотор, хамгаалах (overflow) хавхлага — улайх нь бакан руу дамжиж буй урсгал (дулаан)");
  const gS = gauge(X, { r: 0.32, max: 100, step: 20, red: 80 }); X.add(gS.g, -5.4, 2.6, 1.42); X.tag(gS.g, "p_s — насосны даралт");
  /* ---- хавхлагын блок ---- */
  X.add(X.box(3.2, 2.8, 0.3, "#9ca3af", { m: 0.6, r: 0.35 }), -2.6, 0.2, PZ + 1.6);
  const vz = PZ + 1.95, sol = {};
  const valve = (k, x, y, nm, c = "#475569") => { const g = new T.Group(); X.add(g, x, y, vz); g.add(X.box(0.9, 0.35, 0.4, c, { m: 0.5, r: 0.4 })); const m = own(X, "#3f3f46", { e: "#facc15", ei: 0 }); g.add(at(X.box(0.28, 0.3, 0.3, m), -0.6, 0.02, 0)); sol[k] = m; X.tag(g, nm); return g; };
  const vY1 = valve("Y1", -2.6, 2.3, "V1 — 4/2 соленоид хуваарилагч (Y1): хавчих цилиндр; дарааллын хавхлагын горимд өрөмдөх цилиндрт ч A шугам");
  const vY2 = valve("Y2", -2.6, 1.6, "V2 — 4/2 соленоид хуваарилагч (Y2): өрөмдөх цилиндр (даралтын реле / хугацааны горим)");
  const vSV = valve("SV", -1.6, 0.9, "SV — дарааллын хавхлага (p_SV): өрөмдөх шугамыг хавчих шугамын даралт p_SV хүрэхэд нээнэ; SV2 — буцахдаа хавчилт сулрахыг хойшлуулна", "#7c3aed");
  const vCV = valve("CV", -3.6, 0.9, "CV — удирдлагатай буцах хавхлага: Y1 асаалттай үед хавчих хөндийн даралтыг барина", "#0f766e");
  const vPR = valve("PR", -2.6, 0.9, "PRV — даралт бууруулах хавхлага: хавчих хөндийн даралтыг p_red-ээс дээш гаргахгүй (нимгэн ханатай эд анги)", "#b45309");
  const vRG = valve("Y4", -1.6, 1.6, "V4 — регенератив 3/2 хавхлага (Y4): ойртолтын үед штокийн хөндийг поршений хөндийтэй холбож v = Q/A_шток", "#be185d");
  const psw = X.cyl(0.15, 0.15, 0.35, "#111827", { m: 0.5 }); X.add(psw, -3.6, 1.6, vz); const psL = own(X, "#14532d", { e: "#22c55e", ei: 0 }); X.add(X.sphere(0.07, psL), -3.6, 2.0, vz);
  X.tag(psw, "B1 — даралтын реле (хавчих шугам): p ≥ p_B1 үед контакт хаагдана, гистерезис 5 бар");
  /* ---- хавчих төхөөрөмж ба өрөмдөх нэгж ---- */
  X.add(X.box(2.2, 0.8, 1.6, "#475569", { m: 0.4 }), 2.0, 0.2, 0.5); const wp = X.box(1.2, 0.8, 1.0, "#cbd5e1", { m: 0.7, r: 0.35 }); X.add(wp, 2.0, 1.0, 0.5); X.tag(wp, "Ажлын бэлдэц (нимгэн ханатай ган хайрцаг): хавчих хүч F ≥ k·F_өрөм/(2μ), F ≤ 15 кН (гажилт)");
  X.add(X.box(0.2, 3.4, 0.2, "#334155"), 1.0, 0.2, 0.5); X.add(X.box(1.4, 0.2, 0.5, "#334155"), 1.6, 3.6, 0.5);
  X.add(X.cyl(0.36, 0.36, 1.0, "#1f2937", { m: 0.5, r: 0.4 }), 2.0, 2.6, 0.5); const clRod = X.cyl(0.13, 0.13, 1.0, "#d1d5db", { m: 0.9, r: 0.2 }); X.add(clRod, 2.0, 2.1, 0.5); const jaw = X.box(1.0, 0.2, 0.8, "#f59e0b", { m: 0.4 }); X.add(jaw, 2.0, 2.1, 0.5);
  X.tag(clRod, "Хавчих цилиндр Ø50/28 × 30 мм (A = 19.6 см²)"); const gC = gauge(X, { r: 0.26, max: 100, step: 20, red: 76 }); X.add(gC.g, 2.9, 3.0, 0.9); X.tag(gC.g, "p_c — хавчих хөндийн даралт");
  X.add(cylX(X, 0.45, 2.2, "#1f2937", { m: 0.5, r: 0.4 }), 7.6, 1.4, 0.5); X.add(X.box(2.2, 0.75, 0.8, "#475569", { m: 0.4 }), 6.5, 0.2, 0.5); X.add(X.box(2.4, 0.8, 0.9, "#64748b", { m: 0.5 }), 4.6, 0.2, 0.5);
  const drRod = cylX(X, 0.18, 2.0, "#d1d5db", { m: 0.9, r: 0.2 }); X.add(drRod, 7.3, 1.4, 0.5);
  const spH = new T.Group(); X.add(spH, 4.85, 1.4, 0.5); spH.add(at(X.box(0.9, 0.8, 0.8, "#1d4ed8", { m: 0.4 }), 0, -0.4, 0)); const bit = cylX(X, 0.06, 0.7, "#e5e7eb", { m: 0.9, r: 0.2 }); bit.position.set(-0.45, 0, 0); spH.add(bit);
  X.tag(spH, "Өрөмдөх нэгж: тэжээлийн цилиндр Ø63/36 × 150 мм (A = 31.2, A_шток = 10.2 см²), шпиндель; S4 — ойртолтын төгсгөл (110 мм), S3 — гүн");
  /* ---- схемийн самбар ба реле схем ---- */
  const sch = X.screen(5.2, 3.0, { px: 1024, bg: "#f8fafc" }); X.add(X.box(5.4, 3.2, 0.1, "#475569"), -0.6, 1.0, PZ - 0.08); sch.mesh.position.set(-0.6, 2.6, PZ); X.g.add(sch.mesh); X.tag(sch.mesh, "ISO 1219-1 гидравлик схем: улаан — даралттай шугам (өнгөний эрчим ∝ p)");
  const rel = X.screen(3.4, 3.0, { px: 640, bg: "#fffbeb" }); X.add(X.box(3.6, 3.2, 0.1, "#475569"), 4.6, 1.0, PZ - 0.08); rel.mesh.position.set(4.6, 2.6, PZ); X.g.add(rel.mesh); X.tag(rel.mesh, "Реле схем (IEC 60617, 24 В DC): ногоон — хаалттай контакт, хүчдэлтэй ороомог");
  /* ---- хоолой (Tube) — бүрэлдэхүүн солигдоход л дахин барина ---- */
  const LN = ["P", "A1", "B1", "A2", "B2", "T"]; const LM = Object.fromEntries(LN.map((k) => [k, own(X, k === "T" ? "#1e3a8a" : "#2563eb", { r: 0.5 })]));
  function buildHoses() {
    hoses.forEach((m) => kill(m)); hoses = [];
    const add = (k, pts) => { const m = tubeM(pts, 0.045, LM[k], 40); X.g.add(m); hoses.push(m); };
    add("P", [[-5.3, 2.0, 0.1], [-4.6, 2.2, -0.2], [-3.4, 2.3, vz + 0.25]]); add("T", [[-1.8, 2.3, vz + 0.25], [-3.0, 0.4, -0.2], [-5.2, 0.6, 0.5]]);
    const clIn = P.prv ? [[-2.6, 0.9, vz + 0.3], [-0.5, 1.6, 0.0], [1.4, 3.2, 0.5], [1.9, 3.3, 0.5]] : [[-2.6, 2.3, vz + 0.3], [-0.4, 2.8, 0.0], [1.4, 3.3, 0.5], [1.9, 3.3, 0.5]];
    add("A1", clIn); add("B1", [[-2.3, 2.3, vz + 0.3], [-0.2, 2.2, 0.2], [1.5, 2.7, 0.8], [1.9, 2.8, 0.7]]);
    if (P.cv) add("A1", [[-3.6, 0.9, vz + 0.3], [-3.1, 1.6, vz + 0.4], [-2.6, 2.3, vz + 0.3]]);
    const dsrc = P.seqm === "valve" ? [-1.6, 0.9, vz + 0.3] : [-2.6, 1.6, vz + 0.3];
    add("A2", [dsrc, [0.5, 0.5, 1.6], [6.0, 0.6, 1.4], [8.2, 1.4, 0.9]]); add("B2", [[-2.3, 1.6, vz + 0.3], [1.0, 0.4, 1.9], [5.6, 0.5, 1.6], [6.3, 1.4, 0.9]]);
    if (P.regen) add("B2", [[-1.6, 1.6, vz + 0.3], [2.0, 0.35, 2.1], [6.6, 0.45, 1.8], [7.4, 1.4, 0.95]]);
    vSV.visible = P.seqm === "valve"; vY2.visible = P.seqm !== "valve"; vCV.visible = !!P.cv; vPR.visible = !!P.prv; vRG.visible = !!P.regen; psw.visible = P.seqm === "ps";
  }
  /* ---- загвар ---- */
  const Qp = () => +P.qp * 1000 / 60;      // л/мин → см³/с
  function newS() { return { t: 0, xc: 0, xd: 0, ps: 0, pc: 0, K1: 0, K2: 0, K3: 0, PS: 0, tK: 0, Y: { Y1: 0, Y2: 0, Y4: 0 }, El: 0, qr: 0, vd: 0, nPS: 0 }; }
  const Freq = () => HY.ks * (+P.fd * 1000) / (2 * HY.mu);
  const HP = [{ k: 0, p: 0, c: 0 }, { k: 0, p: 0, c: 0 }], FL = [0, 0, 0, 0], YK = ["Y1", "Y2", "Y4"];
  let np = 0;
  function put(k, pr, c) { const q = HP[np++]; q.k = k; q.p = pr; q.c = c; }   // алхам бүрт шинэ closure үүсгэхгүй
  function step(h) {
    S.t += h; const vm = P.seqm, S1 = S.xc < 0.02, S2 = S.xd < 0.02, S3 = S.xd > 0.98, S4 = S.xd >= HY.xa, st = pulse > 0 && S1 && S2;
    // реле схем
    if (vm === "valve") { S.K1 = (st || S.K1) && !S3 ? 1 : 0; S.K2 = 0; S.K3 = 0; }
    else {
      S.K1 = (st || S.K1) && !(S.K3 && S2) ? 1 : 0; S.tK = S.K1 ? S.tK + h : 0;
      const trig = vm === "ps" ? S.PS : S.tK >= +P.td; S.K2 = (trig || (P.hold && S.K2)) && S.K1 && !S.K3 ? 1 : 0; S.K3 = (S3 || S.K3) && S.K1 ? 1 : 0;
    }
    const Y1 = S.K1, Y2 = vm === "valve" ? Y1 : S.K2, Y4 = P.regen && Y2 && !S4 ? 1 : 0; S.Y.Y1 = Y1; S.Y.Y2 = Y2; S.Y.Y4 = Y4;
    // урсгалын замууд: [нэр, шаардах даралт, хүчин чадал см³/с]
    // зам: k — 0 cl+, 1 cl−, 2 dr+, 3 dr−; p — шаардах даралт, c — хүчин чадал (см³/с); буфер дахин ашиглана
    const dA = Y4 ? HY.ad : HY.Ad, feed = S.xd >= HY.xa; np = 0;
    if (Y1) { if (S.xc < 1) put(0, barN(HY.Fcl, HY.Acl) + HY.dpv, Infinity); } else if (S.xc > 0) put(1, barN(HY.Fcl, HY.Aclr) + HY.dpv + (vm === "valve" ? +P.pseq2 : 0), Infinity);
    if (Y2) { if (S.xd < 1) put(2, barN(HY.Fdr + (feed ? +P.fd * 1000 : 0), dA) + HY.dpv + (vm === "valve" ? +P.pseq : 0), feed ? +P.qfc * 1000 / 60 * (dA / HY.Ad) : Infinity); } else if (S.xd > 0) put(3, barN(HY.Fdr, HY.Adr) + HY.dpv, Infinity);
    if (np === 2 && HP[1].p < HP[0].p) { const t = HP[0]; HP[0] = HP[1]; HP[1] = t; }
    // тэнцвэрийн даралт: хамгийн бага даралттай хязгааргүй зам эсвэл хамгаалах хавхлага
    const Q = Qp(), PR = +P.pr; let ptar = PR, rem = Q;
    for (let i = 0; i < np; i++) { const q = HP[i]; if (q.p > PR) break; if (q.c === Infinity) { ptar = q.p; rem = 0; break; } rem -= q.c; if (rem <= 0) { ptar = q.p; rem = 0; break; } }
    S.ps += (ptar - S.ps) * Math.min(1, h / HY.tau);
    // бодит даралтанд урсгалыг хуваарилах
    let qa = Q; const fl = FL; fl[0] = fl[1] = fl[2] = fl[3] = 0;
    for (let i = 0; i < np; i++) { const q = HP[i]; if (q.p > S.ps + 1e-6 || qa <= 0) break; const f = Math.min(q.c, qa); fl[q.k] = f; qa -= f; }
    S.qr = S.ps >= PR - 0.5 ? qa : 0; S.El += S.ps * 1e5 * S.qr * 1e-6 * h;
    if (fl[0]) S.xc = Math.min(1, S.xc + fl[0] / HY.Acl * h / 3.0); if (fl[1]) S.xc = Math.max(0, S.xc - fl[1] / HY.Aclr * h / 3.0);
    S.vd = 0; if (fl[2]) { S.vd = fl[2] / dA * 10; S.xd = Math.min(1, S.xd + fl[2] / dA * h / 15.0); } if (fl[3]) { S.vd = -fl[3] / HY.Adr * 10; S.xd = Math.max(0, S.xd - fl[3] / HY.Adr * h / 15.0); }
    if (fl[0] || fl[1] || fl[2] || fl[3]) S.tMv = S.t;   // сүүлд хөдөлсөн мөч (busy: гацсан бол false)
    // хавчих хөндийн даралт: буцах хавхлага барина, даралт бууруулагч хязгаарлана
    if (Y1) { let tgt = S.ps; if (P.prv) tgt = Math.min(tgt, +P.pred); S.pc = P.cv ? Math.max(S.pc * (1 - 0.002 * h), tgt) : S.pc + (tgt - S.pc) * Math.min(1, h / HY.tau); }
    else S.pc += (0 - S.pc) * Math.min(1, h / 0.05);
    const ps0 = S.PS; if (!S.PS && S.pc >= +P.pps) S.PS = 1; else if (S.PS && S.pc <= +P.pps - HY.hys) S.PS = 0; if (vm === "ps" && ps0 !== S.PS) S.nPS++;
    // мөчлөгийн бүртгэл
    const Fcl = S.xc >= 1 ? S.pc * HY.Acl * 10 : 0;
    if (Y1 && !cyc) cyc = { t0: S.t, Fmin: Infinity, Fmax: 0, early: false, unclampEarly: false, tDr: null, tApp: null, xcMax: 0 };
    if (cyc) {
      if (Y2 && S.vd > 0 && S.xd > 0.02 && S.xc < 0.98) cyc.early = true;   // өрөм хавчилт дуусахаас өмнө хөдөлсөн
      if (S.xd >= HY.xa && Y2) { cyc.Fmin = Math.min(cyc.Fmin, Fcl); if (cyc.tApp == null) cyc.tApp = S.t - cyc.t0; }
      cyc.Fmax = Math.max(cyc.Fmax, Fcl); if (!Y1 && S.xc < 0.98 && S.xd > 0.05) cyc.unclampEarly = true;
      if (!Y1 && S1 && S2 && S.t - cyc.t0 > 0.5) finish(false);
      else if (S.t - cyc.t0 > 30 || S.nPS > 40) finish(true);
    }
    if (pulse > 0) pulse -= h;
  }
  function finish(abort) {
    const c = cyc; cyc = null; const T = S.t - c.t0, Fr = Freq();
    if (abort) { S.K1 = S.K2 = S.K3 = 0; pulse = 0; }
    const chk = [[!abort && !c.early && c.Fmin >= Fr, "Хавчилт дууссаны дараа өрөм хөдөлж, өрөмдөх бүх хугацаанд F_хавч ≥ F_шаард", `${c.early ? "өрөм эрт хөдөлсөн; " : ""}F_min = ${nf(c.Fmin === Infinity ? 0 : c.Fmin / 1000, 2)} / ${nf(Fr / 1000, 2)} кН`],
      [c.Fmax <= HY.Fmax, "F_хавч ≤ 15 кН (нимгэн хана гажихгүй)", `F_max = ${nf(c.Fmax / 1000, 2)} кН`],
      [!c.unclampEarly, "Өрөм буцсаны дараа л хавчилт суларсан", c.unclampEarly ? "өрөм гарсан байхад суларсан" : "зөв"],
      [P.seqm !== "ps" || S.nPS <= 2, "Даралтын реле чичрээгүй (≤ 1 асах/унтрах)", `${S.nPS} шилжилт`]];
    const sc = chk.filter((q) => q[0]).length; last = { T, chk, sc, El: S.El, tApp: c.tApp };
    X.row([{ valve: "Дарааллын хавхлага", ps: "Даралтын реле", timer: "Хугацааны реле" }[P.seqm], `${P.cv ? "CV " : ""}${P.prv ? "PRV " : ""}${P.regen ? "регенератив" : ""}`.trim() || "—", +T.toFixed(2), c.tApp != null ? +c.tApp.toFixed(2) : "—", +(c.Fmin === Infinity ? 0 : c.Fmin / 1000).toFixed(2), +(c.Fmax / 1000).toFixed(2), +(S.El / 1000).toFixed(2), abort ? "гацсан" : `${sc}/${chk.length}`]);
    X.result((abort ? `<b>Мөчлөг гацав (${nf(T, 1)} с): реле чичирч эсвэл өрөм хөдлөхгүй — соленоидыг таслав.</b> Хавчих шугамын даралт өрөм хөдлөхөд унаж байна уу? Удирдлагатай буцах хавхлага (CV) нэмэх эсвэл p_B1-ийг өөрчлөх.<br>` : "") + `<b>Мөчлөг ${nf(T, 2)} с: ${sc}/${chk.length} шалгуур.</b> Шаардлагатай хавчих хүч F = k·F_өрөм/(2μ) = ${nf(Fr / 1000, 2)} кН (p ≥ ${nf(Fr / HY.Acl / 10, 1)} бар). Хамгаалах хавхлагаар алдагдсан энерги ${nf(S.El / 1000, 2)} кЖ (дулаан).<br>` + chk.map(([ok, n, d]) => `${okc(ok)} ${esc(n)} — ${esc(d)}`).join("<br>"));
    X.step(P.seqm === "valve" ? 1 : 2); if (P.cv || P.prv) X.step(3); if (P.regen) X.step(4); if (sc === chk.length) X.step(5);
    S.El = 0; S.nPS = 0;
  }
  /* ---- схем зурах ---- */
  const pcol = (p) => { const f = clamp(p / Math.max(1, +P.pr), 0, 1); return `rgb(${Math.round(37 + 183 * f)},${Math.round(99 - 60 * f)},${Math.round(235 - 200 * f)})`; };
  function drawSch() {
    const k = [Math.round(S.ps), Math.round(S.pc), S.Y.Y1, S.Y.Y2, S.Y.Y4, S.PS, P.seqm, P.cv, P.prv, P.regen, Math.round(S.xc * 10), Math.round(S.xd * 10)].join("|"); if (k === schK) return; schK = k;
    sch.set((c, W, H) => {
      c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); txt(c, "ISO 1219: хавчих → өрөмдөх дараалал", 18, 26, { f: F(26, 800) });
      const vm = P.seqm, lw = 5, pS = pcol(S.ps), pC = pcol(S.pc), pR = "#2563eb";
      // насос, хамгаалах хавхлага, бак
      c.strokeStyle = "#0f172a"; c.lineWidth = 3; c.beginPath(); c.arc(90, 520, 34, 0, TAU); c.stroke(); c.fillStyle = "#0f172a"; c.beginPath(); c.moveTo(90, 490); c.lineTo(78, 510); c.lineTo(102, 510); c.fill(); txt(c, `${P.qp} л/мин`, 135, 560, { f: F(18, 700) });
      c.strokeRect(170, 450, 46, 64); arrow(c, 180, 506, 206, 460, "#0f172a", 2.5); poly(c, [[193, 450], [193, 430], [186, 424], [200, 418], [186, 412]], "#0f172a", 2); txt(c, `${P.pr} бар`, 222, 440, { f: F(18, 700), c: S.qr > 0 ? "#dc2626" : "#0f172a" });
      poly(c, [[90, 486], [90, 400], [193, 400], [193, 450]], pS, lw); poly(c, [[193, 514], [193, 580]], pR, 3); poly(c, [[60, 600], [120, 600]], "#0f172a", 3); poly(c, [[170, 590], [216, 590]], "#0f172a", 3);
      txt(c, `p_s = ${nf(S.ps, 1)} бар`, 40, 380, { f: F(20, 800), c: pS });
      // V1
      const v1x = 300, v1y = 300; poly(c, [[90, 400], [v1x + 40, 400], [v1x + 40, v1y + 46]], pS, lw);
      const vlv = (x, y, on, lab) => { c.strokeStyle = "#0f172a"; c.lineWidth = 2.5; c.strokeRect(x, y, 80, 46); c.strokeRect(x + 80, y, 80, 46); c.fillStyle = on ? "rgba(250,204,21,0.35)" : "rgba(148,163,184,0.15)"; c.fillRect(on ? x : x + 80, y, 80, 46);
        arrow(c, x + 20, y + 44, x + 20, y + 4, "#0f172a", 2); arrow(c, x + 60, y + 4, x + 60, y + 44, "#0f172a", 2); arrow(c, x + 100, y + 44, x + 140, y + 4, "#0f172a", 2); arrow(c, x + 140, y + 44, x + 100, y + 4, "#0f172a", 2);
        c.strokeRect(x - 30, y + 8, 30, 30); poly(c, [[x - 26, y + 34], [x - 4, y + 12]], "#0f172a", 2); poly(c, [[x + 160, y + 23], [x + 170, y + 10], [x + 180, y + 36], [x + 190, y + 10]], "#0f172a", 2); txt(c, lab, x - 30, y - 14, { f: F(18, 800), c: on ? "#b45309" : "#0f172a" }); };
      vlv(v1x, v1y, S.Y.Y1, "V1 (Y1)");
      // хавчих цилиндр
      const cx = 560, cy = 90; c.strokeStyle = "#0f172a"; c.lineWidth = 3; c.strokeRect(cx, cy, 160, 60); const pp = cx + 20 + S.xc * 50; poly(c, [[pp, cy], [pp, cy + 60]], "#0f172a", 5); poly(c, [[pp, cy + 30], [cx + 230, cy + 30]], "#0f172a", 6); txt(c, `Хавчих: F = ${nf(S.xc >= 1 ? S.pc * HY.Acl / 100 : 0, 1)} кН`, cx, cy - 16, { f: F(18, 800) });
      let ax = v1x + 20; const yA = v1y; poly(c, [[ax, yA], [ax, 220]], S.Y.Y1 ? pC : pR, lw);
      if (P.prv) { c.strokeRect(ax - 22, 200, 44, 44); arrow(c, ax - 10, 240, ax + 10, 204, "#0f172a", 2); txt(c, `PRV ${P.pred}`, ax + 28, 222, { f: F(17, 700) }); }
      if (P.cv) { c.strokeStyle = "#0f172a"; c.beginPath(); c.arc(ax, 180, 10, 0, TAU); c.stroke(); poly(c, [[ax - 14, 166], [ax, 190], [ax + 14, 166]], "#0f172a", 2); txt(c, "CV", ax + 18, 176, { f: F(17, 700) }); }
      poly(c, [[ax, 200], [ax, 120], [cx, 120]], pC, lw);
      if (vm === "ps") { c.beginPath(); c.arc(ax + 90, 150, 16, 0, TAU); c.stroke(); poly(c, [[ax, 150], [ax + 74, 150]], pC, 3); txt(c, `B1 ${P.pps} бар`, ax + 110, 150, { f: F(17, 800), c: S.PS ? "#16a34a" : "#0f172a" }); }
      const bx = v1x + 60; poly(c, [[bx, yA], [bx, 250], [cx + 140, 250], [cx + 140, cy + 60]], S.Y.Y1 ? pR : pS, 4);
      if (vm === "valve") { c.strokeRect(cx + 90, 228, 40, 40); arrow(c, cx + 98, 262, cx + 122, 234, "#0f172a", 2); txt(c, `SV2 ${P.pseq2}`, cx + 136, 246, { f: F(16, 700) }); }
      // өрөмдөх цилиндр
      const dx = 560, dy = 440; c.strokeRect(dx, dy, 220, 64); const dp = dx + 20 + S.xd * 160; poly(c, [[dp, dy], [dp, dy + 64]], "#0f172a", 5); poly(c, [[dp, dy + 32], [dx + 300, dy + 32]], "#0f172a", 6);
      txt(c, `Өрөмдөх: x = ${nf(S.xd * 150, 0)} мм, v = ${nf(S.vd, 0)} мм/с`, dx, dy + 92, { f: F(18, 800) }); poly(c, [[dx + 160, dy - 6], [dx + 160, dy - 22]], "#94a3b8", 2); txt(c, "S4", dx + 150, dy - 32, { f: F(16, 700) });
      const pD = pcol(S.Y.Y2 ? S.ps : 0);
      if (vm === "valve") { poly(c, [[ax, 320], [420, 320]], pC, lw); c.strokeRect(420, 360, 50, 50); arrow(c, 430, 404, 460, 366, "#0f172a", 2); poly(c, [[445, 360], [445, 320]], pC, lw); poly(c, [[445, 410], [445, 470], [dx, 470]], pD, lw); txt(c, `SV ${P.pseq} бар`, 480, 386, { f: F(18, 800) }); }
      else { vlv(300, 520, S.Y.Y2, `V2 (Y2)`); poly(c, [[340, 400], [340, 520]], pS, 3); poly(c, [[320, 520], [320, 480], [dx, 480]], pD, lw); poly(c, [[360, 520], [360, 500], [dx + 200, 500], [dx + 200, dy + 64]], S.Y.Y2 ? pR : pS, 4); }
      if (P.regen) { poly(c, [[dx + 200, dy], [dx + 200, dy - 40], [dx + 20, dy - 40], [dx + 20, dy]], S.Y.Y4 ? "#be185d" : "#cbd5e1", 4, S.Y.Y4 ? null : [8, 6]); txt(c, "V4 регенератив", dx + 60, dy - 52, { f: F(17, 800), c: S.Y.Y4 ? "#be185d" : "#64748b" }); }
      txt(c, `p_c = ${nf(S.pc, 1)} бар · Q_хамгаал = ${nf(S.qr * 0.06, 1)} л/мин`, 520, H - 24, { f: F(20, 800), c: S.qr > 0 ? "#dc2626" : "#0f172a" });
    });
  }
  function drawRel() {
    const k = [S.K1, S.K2, S.K3, S.PS, pulse > 0 ? 1 : 0, S.xc < 0.02 ? 1 : 0, S.xd < 0.02 ? 1 : 0, S.xd > 0.98 ? 1 : 0, S.xd >= HY.xa ? 1 : 0, P.seqm, P.hold, P.regen].join(""); if (k === relK) return; relK = k;
    rel.set((c, W, H) => {
      c.fillStyle = "#fffbeb"; c.fillRect(0, 0, W, H); txt(c, "Реле схем 24 В DC", 14, 24, { f: F(22, 800) }); poly(c, [[30, 50], [30, H - 20]], "#dc2626", 4); poly(c, [[W - 30, 50], [W - 30, H - 20]], "#2563eb", 4);
      const ct = (x, y, nc, on, lab) => { const col = on ? "#16a34a" : "#0f172a"; poly(c, [[x, y - 14], [x, y + 14]], col, 3); poly(c, [[x + 18, y - 14], [x + 18, y + 14]], col, 3); if (nc) poly(c, [[x - 4, y + 14], [x + 22, y - 14]], col, 2.5); txt(c, lab, x + 9, y - 24, { f: F(16, 800), a: "center", c: col }); };
      const coil = (x, y, on, lab) => { c.fillStyle = on ? "#bbf7d0" : "#fff"; c.beginPath(); c.arc(x, y, 16, 0, TAU); c.fill(); c.strokeStyle = "#0f172a"; c.lineWidth = 2.5; c.stroke(); txt(c, lab, x, y + 30, { f: F(16, 800), a: "center" }); };
      const rung = (y, items, cl, on) => { poly(c, [[30, y], [W - 30, y]], on ? "#86efac" : "#cbd5e1", 2); items.forEach(([nc, s, lab], i) => { c.fillStyle = "#fffbeb"; c.fillRect(80 + i * 110 - 6, y - 16, 34, 32); ct(80 + i * 110, y, nc, nc ? !s : s, lab); }); c.fillStyle = "#fffbeb"; c.fillRect(W - 120, y - 18, 40, 36); coil(W - 100, y, on, cl); };
      const S1 = S.xc < 0.02, S2 = S.xd < 0.02, S3 = S.xd > 0.98, S4 = S.xd >= HY.xa, vm = P.seqm;
      if (vm === "valve") { rung(110, [[0, pulse > 0, "START"], [1, S3, "S3"]], "K1", S.K1); rung(210, [[0, S.K1, "K1"]], "Y1", S.K1); if (P.regen) rung(310, [[0, S.K1, "K1"], [1, S4, "S4"]], "Y4", S.Y.Y4); txt(c, "Дараалал — гидравликаар (SV, SV2)", 40, H - 40, { f: F(17, 700), c: "#64748b" }); return; }
      rung(100, [[0, pulse > 0 && S1 && S2, "START"], [1, S.K3 && S2, "K3·S2"]], "K1", S.K1); rung(190, [[0, vm === "ps" ? S.PS : S.tK >= +P.td, vm === "ps" ? "B1" : "KT"], [0, S.K1, "K1"], [1, S.K3, "K3"]], "K2", S.K2);
      if (P.hold) { poly(c, [[60, 190], [60, 240], [180, 240], [180, 190]], S.K2 ? "#16a34a" : "#94a3b8", 2); ct(110, 240, 0, S.K2, "K2"); }
      rung(300, [[0, S3, "S3"], [0, S.K1, "K1"]], "K3", S.K3); rung(390, [[0, S.K1, "K1"]], "Y1", S.K1); rung(470, [[0, S.K2, "K2"], [1, S4 || !P.regen, "S4"]], P.regen ? "Y4" : "Y2", P.regen ? S.Y.Y4 : S.K2);
      txt(c, vm === "ps" ? `B1: ${P.pps} бар, гистерезис ${HY.hys} бар` : `KT: ${P.td} с (хугацааны реле)`, 40, H - 24, { f: F(17, 700), c: "#64748b" });
    });
  }
  function draw() {
    const yJ = 2.1 - S.xc * 0.3; clRod.position.y = yJ; jaw.position.y = yJ; const hx = 4.85 - S.xd * 1.5; spH.position.x = hx; drRod.position.x = hx + 2.45;
    if (S.xd > 0.05 && (P.seqm === "valve" ? S.Y.Y1 : S.Y.Y2)) bit.rotation.x += 0.8;
    for (const k of YK) sol[k].emissiveIntensity = S.Y[k] ? 2 : 0; sol.SV.emissiveIntensity = P.seqm === "valve" && S.Y.Y1 && S.xc >= 1 && S.ps > +P.pseq ? 1.5 : 0; sol.CV.emissiveIntensity = P.cv && S.Y.Y1 ? 0.8 : 0; sol.PR.emissiveIntensity = P.prv && S.pc >= +P.pred - 0.5 ? 1.4 : 0;
    psL.emissiveIntensity = S.PS ? 2 : 0; rvM.emissiveIntensity = clamp(S.qr / Qp(), 0, 1) * 1.8; gS.set(S.ps); gC.set(S.pc);
  }
  function hoseCol() {
    const pr = Math.max(1, +P.pr), set = (k, p) => { _c.copy(CLO).lerp(CHI, clamp(p / pr, 0, 1)); LM[k].color.copy(_c); };
    set("P", S.ps); set("T", 0); set("A1", S.Y.Y1 ? S.pc : 0); set("B1", S.Y.Y1 ? 0 : S.ps); const d2 = P.seqm === "valve" ? S.Y.Y1 : S.Y.Y2; set("A2", d2 ? S.ps : 0); set("B2", d2 ? (S.Y.Y4 ? S.ps : 0) : S.ps);
  }
  const I = {
    title: "Цахилгаан гидравлик: хавчаад өрөмдөх дараалал — дарааллын хавхлага, даралтын реле, буцах хавхлага, регенератив холболт",
    goal: "Хавчих ба өрөмдөх хоёр цилиндртэй гидравлик стендэд <b>хавчих → (хавчих даралт хүрсний дараа) өрөмдөх → өрөм буцах → хавчилт суларах</b> дарааллыг гурван аргаар хийж харьцуулна: <b>дарааллын хавхлага</b> (гидравлик), <b>даралтын реле + реле схем</b> (цахилгаан), <b>хугацааны реле</b> (буруу арга). Хавчих хүч шаардлагатай хэмжээнээс бага болох, эд ангийг гажигтал хэт их болох эрсдэлийг <b>удирдлагатай буцах хавхлага</b> ба <b>даралт бууруулах хавхлага</b>аар засаж, <b>регенератив холболт</b>оор ойртолтын хурдыг нэмнэ. ISO 1219 схем, реле схем, мөчлөгийн диаграммыг ашиглана.",
    kit: ["Тэжээлийн станц: араан насос 4…20 л/мин, хамгаалах хавхлага 20…120 бар, бак", "4/2 соленоид хуваарилагч V1 (Y1), V2 (Y2), регенератив 3/2 V4 (Y4)", "Дарааллын хавхлага SV (буцах хавхлагатай), SV2", "Даралтын реле B1 (гистерезис 5 бар), удирдлагатай буцах хавхлага, даралт бууруулах хавхлага", "Урсгал тохируулагч (өрөмдөх тэжээл), төгсгөлийн унтраалга S1…S4", "Хавчих цилиндр Ø50/28 × 30, өрөмдөх цилиндр Ø63/36 × 150, манометр"],
    theory: "<p><b>Урсгал хамгийн бага эсэргүүцлийн замаар</b>: насосны тогтмол урсгал Q нь хамгийн бага даралт шаардах хөдөлж буй цилиндр рүү очиж, даралт p = F/A + Δp_хавхлага болно. Цилиндр төгсгөлдөө хүрэхэд (эсвэл бэлдэцэнд тулахад) урсгал зогсож, шингэний шахагдлаар даралт өсөж, дараагийн замын (дарааллын хавхлага, хамгаалах хавхлага) даралтад хүрнэ.</p>" +
      "<p><b>Дарааллын хавхлага</b>: оролтын даралт p_SV хүрэхэд л гаралтыг нээж, түүнээс бага болгохгүй барина — хавчих даралт ≥ p_SV үед өрөмдөх эхэлнэ. Тохиргоо: p_хөдлөх(хавчих) &lt; p_SV, p_SV + p_өрөм &lt; p_хамгаалах (−10 % нөөц). <b>Даралтын реле</b>: p ≥ p_B1 → контакт; гистерезис; өрөм хөдлөхөд насосны даралт өрөмдөх ачааллын түвшин рүү унаж хавчих хөндийн даралт буурна → реле суларч (чичиргээ), хавчилт сулрах эрсдэл → <b>удирдлагатай буцах хавхлага</b> хавчих хөндийн даралтыг барина, <b>өөрийгөө барих контакт</b> K2.</p>" +
      "<p><b>Хавчих хүч</b>: F ≥ k·F_өрөм/(2μ) (хоёр гадаргуугийн үрэлт, μ ≈ 0.2, k = 1.5); нимгэн ханатай бэлдэцэд F ≤ 15 кН → <b>даралт бууруулах хавхлага</b> p_red = F/A. <b>Регенератив холболт</b>: штокийн хөндийн тос поршений хөндий рүү нэмэгдэнэ: v = Q/A_шток (Ø63/36: ×3.06 хурдан), F = p·A_шток (хүч 3 дахин бага) — зөвхөн ачаалалгүй ойртолтод; S4-өөр энгийн холболт руу шилжинэ. Урсгал тохируулагчаар тэжээлийг багасгахад илүүдэл урсгал хамгаалах хавхлагаар бак руу орж P = p·Q_илүү дулаан болно.</p>",
    safety: "Гидравлик системд ажиллахын өмнө насосыг зогсоож, аккумулятор ба хөндийн даралтыг суллаж (манометр 0), LOTO түгжээ зүүнэ. Даралттай хоолойг гараар шалгахгүй — нарийн цоргоор гарсан тос арьсанд нэвтэрч (injection injury) хүнд гэмтэл учруулна. Хавчигдсан бэлдэц дээр өрөмдөхдөө хамгаалалтын хаалт хаана; өрөм эргэлдэж байхад хавчилтыг гараар суллахгүй.",
    steps: ["Насосны урсгал, хамгаалах хавхлагыг тохируулж схемийг (бүрэлдэхүүн, хоолой) угсарна", "Дарааллын хавхлагаар хавчих → өрөмдөх, SV2-оор буцах дарааллыг тохируулж мөчлөг ажиллуулна", "Даралтын реле + реле схемээр дарааллыг хийж, гистерезис ба өөрийгөө барих контактын нөлөөг харна", "Удирдлагатай буцах хавхлага ба даралт бууруулагчаар хавчих хүчийг барих / хязгаарлана", "Регенератив холболтоор ойртолтын хугацааг богиносгож харьцуулна", "Бүх шалгуурыг давсан мөчлөгийг бүртгэнэ"],
    params: [
      { k: "seqm", n: "Дарааллын арга", opts: [["valve", "Дарааллын хавхлага (гидравлик)"], ["ps", "Даралтын реле B1 + реле схем"], ["timer", "Хугацааны реле (буруу арга)"]], v: "valve" },
      { k: "qp", n: "Насосны урсгал Q", u: "л/мин", min: 4, max: 20, step: 1, v: 10 },
      { k: "pr", n: "Хамгаалах хавхлага p_max", u: "бар", min: 20, max: 120, step: 1, v: 80 },
      { k: "pseq", n: "Дарааллын хавхлага p_SV", u: "бар", min: 2, max: 100, step: 1, v: 45 },
      { k: "pseq2", n: "Буцах дараалал SV2", u: "бар", min: 2, max: 60, step: 1, v: 15 },
      { k: "pps", n: "Даралтын реле p_B1", u: "бар", min: 5, max: 100, step: 1, v: 45 },
      { k: "td", n: "Хугацааны реле KT", u: "с", min: 0.1, max: 3, step: 0.1, v: 0.3 },
      { k: "hold", n: "K2 өөрийгөө барих контакт", bool: true, v: false },
      { k: "cv", n: "Удирдлагатай буцах хавхлага (хавчих шугам)", bool: true, v: false },
      { k: "prv", n: "Даралт бууруулах хавхлага (хавчих шугам)", bool: true, v: false },
      { k: "pred", n: "Даралт бууруулагч p_red", u: "бар", min: 10, max: 100, step: 1, v: 60 },
      { k: "regen", n: "Регенератив холболт (ойртолт)", bool: true, v: false },
      { k: "fd", n: "Өрөмдөх хүч F_өрөм", u: "кН", min: 0.5, max: 4, step: 0.1, v: 2 },
      { k: "qfc", n: "Өрөмдөх тэжээлийн урсгал (урсгал тохируулагч)", u: "л/мин", min: 0.5, max: 8, step: 0.1, v: 3 },
    ],
    actions: [{ k: "start", n: "START (мөчлөг)", icon: "play", pri: true }, { k: "stop", n: "Аваар: соленоид таслах", icon: "stop" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t, с", y: "x, мм · p, бар", type: "line", series: [{ n: "Хавчих x × 3, мм", c: "#f59e0b" }, { n: "Өрөм x, мм", c: "#2563eb" }, { n: "p_s, бар", c: "#e11d48" }, { n: "p_c, бар", c: "#16a34a" }] },
    cols: ["Арга", "Нэмэлт", "Мөчлөг, с", "Ойртолт, с", "F_хавч min, кН", "F_хавч max, кН", "Алдагдал, кЖ", "Шалгуур"],
    view: { pos: [0.5, 6.4, 13.2], target: [0, 1.8, -0.6] },
    reset() { S = newS(); cyc = null; last = null; pulse = 0; buildHoses(); X.plotClear(); X.result(null); schK = relK = ""; drawSch(); drawRel(); draw(); hoseCol(); },
    onParam(k) {
      if (["seqm", "cv", "prv", "regen"].includes(k)) { buildHoses(); X.step(0); if (k === "seqm" && P.seqm === "timer") X.note("Хугацааны реле: хавчилтын даралтаас үл хамааран өрөмдөнө — насосны урсгал багасахад дараалал алдагдана", true); }
      if (k === "pseq" && +P.pseq + barN(HY.Fdr + +P.fd * 1000, HY.Ad) + HY.dpv > +P.pr) X.note(`p_SV + p_өрөм = ${nf(+P.pseq + barN(HY.Fdr + +P.fd * 1000, HY.Ad) + HY.dpv, 1)} бар > p_max — өрөм хөдлөхгүй`, true);
      if (k === "pps" && +P.pps > +P.pr - 2) X.note("p_B1 ≥ p_max — даралтын реле хэзээ ч ажиллахгүй", true);
      schK = relK = "";
    },
    onAction(k) {
      if (k === "start") { if (S.xc > 0.02 || S.xd > 0.02) { X.note("Цилиндрүүд анхны байрлалд (S1, S2) биш — хүлээнэ", true); return; } pulse = 0.25; X.plotClear(); S.t0p = S.t; X.step(0); }
      else if (k === "stop") { S.K1 = S.K2 = S.K3 = 0; pulse = 0; cyc = null; X.note("Аваар: бүх соленоид тасарч, пүршээр буцах байрлалд — цилиндрүүд буцна", true); }
      else if (k === "rec") X.row(["Заалт", `${P.seqm}`, +S.t.toFixed(2), "—", +(S.xc >= 1 ? S.pc * HY.Acl / 100 : 0).toFixed(2), "—", +(S.El / 1000).toFixed(2), `p_s ${nf(S.ps, 1)}, p_c ${nf(S.pc, 1)} бар`]);
    },
    tick(dt) {
      if (!S) return; dt = Math.min(0.05, dt); const n = Math.ceil(dt / 0.002), h = dt / n; for (let i = 0; i < n; i++) step(h);
      draw();
      if (g20(dt) && (cyc || pulse > 0)) { const tt = +(S.t - (S.t0p || 0)).toFixed(2); X.plot(0, tt, +(S.xc * 90).toFixed(1)); X.plot(1, tt, +(S.xd * 150).toFixed(1)); X.plot(2, tt, +S.ps.toFixed(1)); X.plot(3, tt, +S.pc.toFixed(1)); }
      if (g10(dt)) { hoseCol(); drawRel(); } if (g4(dt)) drawSch();
    },
    read() {
      const Fr = Freq(); return [["p_s насос / p_c хавчих", `${nf(S.ps, 1)} / ${nf(S.pc, 1)}`, "бар"], ["Хавчих хүч / шаардлага", `${nf(S.xc >= 1 ? S.pc * HY.Acl / 100 : 0, 2)} / ${nf(Fr / 1000, 2)}`, "кН"], ["Хавчих x", nf(S.xc * 30, 1), "мм"], ["Өрөм x · v", `${nf(S.xd * 150, 0)} мм · ${nf(S.vd, 0)} мм/с`],
        ["Хамгаалах хавхлагаар", nf(S.qr * 0.06, 2), "л/мин"], ["Дулааны алдагдал (мөчлөг)", nf(S.El / 1000, 2), "кЖ"], ["Y1 · Y2 · Y4", `${S.Y.Y1} · ${S.Y.Y2} · ${S.Y.Y4}`], ["Регенератив хурд Q/A_шток", nf(Qp() / HY.ad * 10, 0), "мм/с"], ["Энгийн хурд Q/A", nf(Qp() / HY.Ad * 10, 0), "мм/с"]];
    },
    busy: () => !!S && (!!cyc || pulse > 0 || S.t - (S.tMv ?? -9) < 0.5),
    snap: () => ({ last: last ? { T: last.T, sc: last.sc } : null }),
    // snapshot-д зөвхөн сүүлийн үр дүн; бүрэлдэхүүн (хоолой) параметрээр onParam-д аль хэдийн шинэчлэгдсэн —
    // 1.2 с тутам S/мөчлөгийг тэглэж, хоолойг дахин барихгүй
    load(s) { if (!S) S = newS(); },
    dispose() { hoses.forEach((m) => kill(m)); hoses = []; for (const k in LM) LM[k].dispose(); },
  };
  return I;
};

/* ======================= pneu — цэвэр пневматик логик: каскадын арга, дохионы давхцал ======================= */
// дараалал: [цилиндр, чиглэл], dwell — тухайн алхмын дараа хугацааны хавхлагаар зогсох
const PN_SEQ = {
  s1: { n: "A+ B+ B− A−", s: [["A", 1], ["B", 1], ["B", -1], ["A", -1]] },
  s2: { n: "A+ B+ A− B−", s: [["A", 1], ["B", 1], ["A", -1], ["B", -1]] },
  s3: { n: "A+ A− B+ B−", s: [["A", 1], ["A", -1], ["B", 1], ["B", -1]] },
  s4: { n: "A+ B+ (зогсолт t) B− A−", s: [["A", 1], ["B", 1], ["B", -1], ["A", -1]], dwell: 1 },
};
const PN_SRC = ["P", "G1", "G2", "G3", "a0", "a1", "b0", "b1", "S", "K", "OR", "AND", "TV"];
const PN_DST = ["VA.14", "VA.12", "VB.14", "VB.12", "CS.E1", "CS.E2", "CS.E3", "a0.P", "a1.P", "b0.P", "b1.P", "S.P", "OR.1", "OR.2", "AND.1", "AND.2", "TV.in"];
const PN_DN = { "VA.14": "A хуваарилагч 14 (A+)", "VA.12": "A хуваарилагч 12 (A−)", "VB.14": "B хуваарилагч 14 (B+)", "VB.12": "B хуваарилагч 12 (B−)", "CS.E1": "Каскад: бүлэг I сонгох", "CS.E2": "Каскад: бүлэг II сонгох", "CS.E3": "Каскад: бүлэг III сонгох",
  "a0.P": "a0 булт хавхлагын тэжээл", "a1.P": "a1 булт хавхлагын тэжээл", "b0.P": "b0 тэжээл", "b1.P": "b1 тэжээл", "S.P": "Эхлүүлэх товчны тэжээл", "OR.1": "ЭСВЭЛ оролт 1", "OR.2": "ЭСВЭЛ оролт 2", "AND.1": "БА оролт 1", "AND.2": "БА оролт 2", "TV.in": "Хугацааны хавхлагын удирдлага" };
const PN_SN = { P: "P — сүлжээ (6 бар)", G1: "G1 — бүлгийн шугам I", G2: "G2 — бүлгийн шугам II", G3: "G3 — бүлгийн шугам III", a0: "a0 (A буцсан)", a1: "a1 (A гарсан)", b0: "b0 (B буцсан)", b1: "b1 (B гарсан)", S: "S — эхлүүлэх товч", K: "K — тасралтгүй горимын сонгогч", OR: "ЭСВЭЛ (shuttle) гаралт", AND: "БА (хоёр даралтын) гаралт", TV: "Хугацааны хавхлагын гаралт" };
const PN_PRE = {
  direct: { n: "Шууд холболт (каскадгүй)", w: [["VA.14", "AND"], ["AND.1", "S"], ["AND.2", "b0"], ["VB.14", "a1"], ["VB.12", "b1"], ["VA.12", "b0"], ["a0.P", "P"], ["a1.P", "P"], ["b0.P", "P"], ["b1.P", "P"], ["S.P", "P"]], ir: "none" },
  ir: { n: "Шууд + нэг чиглэлийн бул (a1, b0)", w: [["VA.14", "AND"], ["AND.1", "S"], ["AND.2", "a0"], ["VB.14", "a1"], ["VB.12", "b1"], ["VA.12", "b0"], ["a0.P", "P"], ["a1.P", "P"], ["b0.P", "P"], ["b1.P", "P"], ["S.P", "P"]], ir: "a1b0" },
  empty: { n: "Хоосон (өөрөө холбох)", w: [], ir: "none" },
};
const PN_LV = ["a0", "a1", "b0", "b1"], PN_LP = ["a0.P", "a1.P", "b0.P", "b1.P"], PN_CE = ["", "CS.E1", "CS.E2", "CS.E3"], PN_LAMP = ["P", "G1", "G2", "G3", "a0", "a1", "b0", "b1", "S", "OR", "AND", "TV"];
const lvOf = ([c, d]) => c.toLowerCase() + (d > 0 ? "1" : "0");
// каскадын арга: бүлэг бүрийн эхний алхам ← G_i, дараагийнх ← өмнөх алхмын төгсгөлийн хавхлага (G_i-ээс тэжээлтэй), бүлгийн сүүлийн хавхлага → дараагийн бүлгийг сонгоно
function pnCascade(sq, groups) {
  const w = new Map(), ng = groups.length, dw = sq.dwell, S = sq.s, set = (d, s) => w.set(d, s);
  const via = (stepIdx, lv) => { if (dw === stepIdx) { set("TV.in", lv); return "TV"; } return lv; };
  set("S.P", "P"); set("OR.1", "S"); set("OR.2", "K"); set("AND.1", "OR");
  groups.forEach((g, gi) => {
    const line = ng > 1 ? "G" + (gi + 1) : "P";
    g.forEach((si, j) => { const [c, d] = S[si], port = "V" + c + (d > 0 ? ".14" : ".12");
      if (j === 0) { if (ng > 1) set(port, line); else { set(port, "AND"); } }
      else { const pi = g[j - 1], lv = lvOf(S[pi]); set(lv + ".P", line); set(port, via(pi, lv)); } });
    const li = g[g.length - 1], lvl = lvOf(S[li]); set(lvl + ".P", line);
    if (ng === 1) { set("AND.2", via(li, lvl)); return; }
    if (gi < ng - 1) set("CS.E" + (gi + 2), via(li, lvl)); else { set("AND.2", via(li, lvl)); set("CS.E1", "AND"); }
  });
  return [...w.entries()];
}
const pnGroupsOf = (n, br) => { const g = [[0]]; for (let i = 1; i < n; i++) { if (br[i - 1]) g.push([]); g[g.length - 1].push(i); } return g; };
const pnValid = (sq, g) => g.every((gr) => { const c = gr.map((i) => sq.s[i][0]); return new Set(c).size === c.length; });

M.pneu = (X) => {
  const P = X.p, ust = { box: null }, PZ = -1.1, ST = 100;
  let wName = "", W = new Map(), br = [0, 1, 0], S = null, hoses = [], uiK = "", hK = -1, res = null, runRec = null;
  const g10 = gate(10), g20 = gate(20), HON = X.col("#dc2626"), HOFF = X.col("#64748b");
  /* ---- 3D: сургалтын самбар ---- */
  X.add(X.box(15.4, 0.2, 5.2, "#d5dae0", { r: 0.7 }), 0, 0, 0);
  const [pcv, pc] = canvas(512, 256); pc.fillStyle = "#d7dce2"; pc.fillRect(0, 0, 512, 256); pc.fillStyle = "#a9b1bb"; for (let y = 6; y < 256; y += 21) pc.fillRect(0, y, 512, 5);
  const plate = new T.Mesh(new T.BoxGeometry(11.2, 5.0, 0.12), own(X, "#ffffff", { m: 0.55, r: 0.4, map: ctex(pcv) })); plate.position.set(0, 3.0, PZ - 0.1); X.g.add(plate);
  [-5.5, 5.5].forEach((x) => X.add(X.box(0.18, 5.6, 0.18, "#475569", { m: 0.6 }), x, 0.2, PZ - 0.1)); X.tag(plate, "Пневматик сургалтын самбар (ховилтой профиль): бүрэлдэхүүнийг хурдан холбогчтой хоолойгоор холбоно");
  const PO = {};   // порт/гаралтын байрлал
  const fz = PZ + 0.25;
  // цилиндрүүд
  const cyl = (k, x0, y) => { const g = new T.Group(); X.add(g, 0, 0, 0); g.add(at(cylX(X, 0.3, 2.4, "#cbd5e1", { m: 0.7, r: 0.3 }), x0 + 2.4, y, fz)); const rod = cylX(X, 0.09, 1.4, "#e5e7eb", { m: 0.9, r: 0.2 }); g.add(rod); const cam = X.box(0.18, 0.6, 0.3, "#f59e0b", { m: 0.4 }); g.add(cam);
    X.tag(g, `Цилиндр ${k}: хоёр талт Ø32 × ${ST} мм, бэхэлгээтэй холбоос — ${k.toLowerCase()}0/${k.toLowerCase()}1 булт хавхлагыг камаар дарна`); return { g, rod, cam, x0, y }; };
  const CA = cyl("A", -5.0, 4.6), CB = cyl("B", 0.4, 4.6);
  const lvM = {}, lvMesh = {};
  const lvAt = (k, x, y) => { const g = new T.Group(); X.add(g, x, y, fz); g.add(at(X.box(0.34, 0.5, 0.34, "#334155", { m: 0.4 }), 0, -0.7, 0)); const rl = X.cyl(0.08, 0.08, 0.12, "#111827"); rl.rotation.x = Math.PI / 2; rl.position.set(0, -0.16, 0); g.add(rl); const m = own(X, "#3f3f46", { e: "#ef4444", ei: 0 }); g.add(at(X.box(0.12, 0.08, 0.36, m), 0, -0.82, 0));
    lvM[k] = m; lvMesh[k] = g; X.tag(g, `${k} — 3/2 булт төгсгөлийн хавхлага (хэвийн хаалттай); тэжээл ${k}.P, гаралт ${k}`); PO[k] = [x, y - 0.75, fz + 0.2]; PO[k + ".P"] = [x, y - 0.95, fz + 0.2]; X.label(k, [x, y + 0.35, fz]); };
  lvAt("a0", CA.x0 + 3.7, 4.0); lvAt("a1", CA.x0 + 3.7 + ST / 100, 4.0); lvAt("b0", CB.x0 + 3.7, 4.0); lvAt("b1", CB.x0 + 3.7 + ST / 100, 4.0);
  // хуваарилагчид (5/2 санах): пилот 14 — гаргах, 12 — буцаах
  const vM = {}, spools = {};
  const v52 = (k, x, y, nm) => { const g = new T.Group(); X.add(g, x, y, fz); g.add(X.box(1.3, 0.42, 0.4, "#1f2937", { m: 0.4, r: 0.4 })); const sp = X.box(0.5, 0.1, 0.42, "#facc15", { m: 0.5 }); sp.position.y = 0.16; g.add(sp); spools[k] = sp;
    const m14 = own(X, "#3f3f46", { e: "#ef4444", ei: 0 }), m12 = own(X, "#3f3f46", { e: "#ef4444", ei: 0 }); g.add(at(X.box(0.18, 0.3, 0.3, m14), -0.75, 0.06, 0)); g.add(at(X.box(0.18, 0.3, 0.3, m12), 0.75, 0.06, 0)); vM[k] = [m14, m12]; X.tag(g, nm); return g; };
  v52("VA", -3.3, 3.0, "VA — 5/2 хоёр талт пневмо удирдлагатай (санах) хуваарилагч: 14 → A+, 12 → A−"); PO["VA.14"] = [-4.05, 3.15, fz + 0.2]; PO["VA.12"] = [-2.55, 3.15, fz + 0.2];
  v52("VB", 2.1, 3.0, "VB — 5/2 санах хуваарилагч: 14 → B+, 12 → B−"); PO["VB.14"] = [1.35, 3.15, fz + 0.2]; PO["VB.12"] = [2.85, 3.15, fz + 0.2];
  // каскадын хавхлагууд + бүлгийн шугам
  const csG = new T.Group(); X.add(csG, -0.6, 1.6, fz); const csV = [0, 1].map((i) => { const b = X.box(1.1, 0.36, 0.36, "#7c3aed", { m: 0.4 }); b.position.set(0, i * 0.5, 0); csG.add(b); return b; });
  const gM = [0, 1, 2].map(() => own(X, "#475569", { m: 0.6, e: "#ef4444", ei: 0 })); gM.forEach((m, i) => { const b = new T.Mesh(new T.BoxGeometry(3.2, 0.08, 0.08), m); b.position.set(-1.0, 1.05 - i * 0.22, fz + 0.1); X.g.add(b); });
  X.tag(csG, "Каскадын хавхлагууд (5/2 санах): n бүлэгт n − 1 хавхлага, нэг үед зөвхөн нэг бүлгийн шугам (G1…G3) даралттай");
  PO["CS.E1"] = [-1.25, 1.75, fz + 0.2]; PO["CS.E2"] = [0.05, 1.75, fz + 0.2]; PO["CS.E3"] = [0.05, 2.25, fz + 0.2]; PO.G1 = [-2.4, 1.05, fz + 0.15]; PO.G2 = [-2.0, 0.83, fz + 0.15]; PO.G3 = [-1.6, 0.61, fz + 0.15];
  // логик элементүүд
  const blk = (k, x, y, c, nm) => { const m = own(X, c, { m: 0.3, e: "#ef4444", ei: 0 }); const b = X.box(0.5, 0.4, 0.34, m); X.add(b, x, y, fz); X.tag(b, nm); return m; };
  const orM = blk("OR", 2.2, 1.5, "#0369a1", "ЭСВЭЛ хавхлага (shuttle): аль нэг оролт даралттай бол гаралт"), andM = blk("AND", 3.2, 1.5, "#0f766e", "БА хавхлага (хоёр даралтын): хоёр оролт хоёулаа даралттай бол гаралт"), tvM = blk("TV", 4.2, 1.5, "#a16207", "Хугацааны хавхлага (3/2 хэвийн хаалттай, ресивер + дроссель): удирдлага t_зогс үргэлжилбэл гаралт");
  PO["OR.1"] = [2.05, 1.5, fz + 0.2]; PO["OR.2"] = [2.35, 1.5, fz + 0.2]; PO.OR = [2.2, 1.95, fz + 0.2]; PO["AND.1"] = [3.05, 1.5, fz + 0.2]; PO["AND.2"] = [3.35, 1.5, fz + 0.2]; PO.AND = [3.2, 1.95, fz + 0.2]; PO["TV.in"] = [4.05, 1.5, fz + 0.2]; PO.TV = [4.2, 1.95, fz + 0.2];
  const sBtn = cylZ(X, 0.2, 0.18, own(X, "#16a34a", { r: 0.4 })); X.add(X.box(0.5, 0.5, 0.36, "#334155"), 4.6, 2.4, fz); sBtn.position.set(4.6, 2.65, fz + 0.18); X.g.add(sBtn); X.tag(sBtn, "S — эхлүүлэх товч (3/2 хэвийн хаалттай, пүршин буцалттай)", () => press());
  PO.S = [4.6, 2.95, fz + 0.2]; PO["S.P"] = [4.6, 2.4, fz + 0.2]; const kM = own(X, "#3f3f46", { e: "#22c55e", ei: 0 }), kB = X.add(X.box(0.4, 0.3, 0.3, kM), 3.6, 2.45, fz); PO.K = [3.6, 2.75, fz + 0.2]; X.tag(kB, "K — тасралтгүй горимын сонгогч (3/2 түгжигдэх)");
  // тэжээл: FRL + коллектор
  X.add(X.box(0.5, 1.2, 0.5, "#94a3b8", { m: 0.5 }), -4.6, 0.6, fz); X.add(X.box(2.0, 0.16, 0.16, "#64748b", { m: 0.7 }), -3.7, 0.7, fz + 0.1); PO.P = [-3.0, 0.78, fz + 0.15]; X.label("P 6 бар", [-4.6, 2.0, fz]);
  X.label("ЭСВЭЛ", [2.2, 2.1, fz]); X.label("БА", [3.2, 2.1, fz]); X.label("t", [4.2, 2.1, fz]); X.label("S", [4.6, 3.1, fz]); X.label("K", [3.6, 2.9, fz]); X.label("Каскад", [-0.6, 2.6, fz]);
  // цилиндр ↔ хуваарилагч (суурь угсралт)
  [[-3.6, -4.8], [-3.0, -2.8]].forEach(([a, b]) => X.g.add(tubeM([[a, 3.2, fz], [a, 3.9, fz + 0.2], [b, 4.4, fz + 0.3]], 0.035, X.mat("#1e40af", { r: 0.5 }), 20)));
  [[1.8, 0.6], [2.4, 2.6]].forEach(([a, b]) => X.g.add(tubeM([[a, 3.2, fz], [a, 3.9, fz + 0.2], [b, 4.4, fz + 0.3]], 0.035, X.mat("#1e40af", { r: 0.5 }), 20)));
  /* ---- хоолой (netlist) ---- */
  function buildHoses() {
    hoses.forEach((h) => kill(h.m)); hoses = [];
    let i = 0; for (const [d, s] of W) { const a = PO[s], b = PO[d]; if (!a || !b) continue; const mid = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 0.25 - (i % 4) * 0.08, fz + 0.45 + (i % 5) * 0.06];
      const m = own(X, "#64748b", { r: 0.5 }); const tm = tubeM([a, [a[0], a[1], a[2] + 0.2], mid, [b[0], b[1], b[2] + 0.2], b], 0.03, m, 32); X.g.add(tm); hoses.push({ m: tm, mat: m, s, d }); i++; }
    hK = -1; ngC = -1;
  }
  /* ---- логик симулятор ---- */
  const seqDef = () => PN_SEQ[P.seq] || PN_SEQ.s1, stT = () => 1.5 + (seqDef().dwell != null ? +P.tdw || 0 : 0);
  // бүлгийн тоо: хоолой (W) өөрчлөгдөх бүрт buildHoses() дуудагддаг тул тэнд хүчингүй болгоно — кадр бүр regex ажиллуулахгүй
  let ngC = -1;
  const ngOf = () => { if (ngC >= 0) return ngC; let n = 0; for (const [d, s] of W) { const m = /^G(\d)$/.exec(s) || /^CS\.E(\d)$/.exec(d); if (m) n = Math.max(n, +m[1]); } return (ngC = Math.max(1, n)); };
  const GK = ["", "G1", "G2", "G3"];
  function newS() { return { t: 0, xA: 0, xB: 0, vA: -1, vB: -1, tA: 0, tB: 0, cs: Math.max(1, ngOf()), tc: 0, tv: 0, btn: 0, val: {}, ev: [], evN: 0, last: 0, conf: {}, pA: [0, 0], pB: [0, 0], sup: 1, start: -1, ir: {} }; }
  const src = (d) => { const s = W.get(d); return s ? (S.val[s] || 0) : 0; };
  function evalNodes() {
    const v = S.val, sup = S.sup, ir = P.ir || "none";
    v.P = sup; for (let i = 1; i <= 3; i++) v[GK[i]] = sup && S.cs === i ? 1 : 0; v.K = sup && P.cont ? 1 : 0;
    for (let it = 0; it < 4; it++) {
      v.S = src("S.P") && S.btn > 0 ? 1 : 0;
      for (let j = 0; j < 4; j++) { const k = PN_LV[j], act = j === 0 ? S.xA <= 0.02 : j === 1 ? S.xA >= 0.98 : j === 2 ? S.xB <= 0.02 : S.xB >= 0.98, one = (ir === "a1" && j === 1) || (ir === "a1b0" && (j === 1 || j === 2)); v[k] = src(PN_LP[j]) && (one ? S.ir[k] > 0 : act) ? 1 : 0; }
      v.OR = src("OR.1") || src("OR.2") ? 1 : 0; v.AND = src("AND.1") && src("AND.2") ? 1 : 0; v.TV = sup && S.tv >= +P.tdw ? 1 : 0;
    }
  }
  function step(h) {
    S.t += h; if (S.btn > 0) S.btn -= h; for (const k in S.ir) if (S.ir[k] > 0) S.ir[k] -= h;
    evalNodes();
    const A14 = src("VA.14"), A12 = src("VA.12"), B14 = src("VB.14"), B12 = src("VB.12"); S.pA[0] = A14; S.pA[1] = A12; S.pB[0] = B14; S.pB[1] = B12;
    valve(A14, A12, "vA", "tA", h); valve(B14, B12, "vB", "tB", h);
    let nE = 0, e1 = 0; for (let i = 1; i <= 3; i++) if (src(PN_CE[i])) { nE++; e1 = i; }
    if (nE > 1) S.conf.CS = (S.conf.CS || 0) + h; else if (nE === 1 && e1 !== S.cs) { S.tc += h; if (S.tc >= 0.02) { S.cs = e1; S.tc = 0; } } else S.tc = 0;
    if (src("TV.in")) S.tv += h; else S.tv = 0;
    if (!S.sup) return;
    const v = +P.vel / ST, ir = P.ir || "none";
    const n0 = S.evN; mv("xA", "A", S.vA, v, ir, h); mv("xB", "B", S.vB, v, ir, h);
    if (S.start >= 0 && (S.evN !== n0 || S.t - Math.max(S.last, S.start) > stT())) check();
  }
  // хуваарилагч (санах): алхам бүрт шинэ closure/мөр үүсгэхгүйн тулд гадна тодорхойлов
  function valve(a14, a12, k, tk, h) { const want = a14 && !a12 ? 1 : a12 && !a14 ? -1 : 0; if (a14 && a12) { S.conf[k] = (S.conf[k] || 0) + h; } if (want && want !== S[k]) { S[tk] += h; if (S[tk] >= 0.02) { S[k] = want; S[tk] = 0; } } else S[tk] = 0; }
  function mv(k, c, d, v, ir, h) { const x0 = S[k], x1 = clamp(x0 + d * v * h, 0, 1); S[k] = x1;
    if (x1 !== x0) { S.last = S.t; if (d > 0 && x0 < 0.93 && x1 >= 0.93 && (ir === "a1" || ir === "a1b0") && c === "A") S.ir.a1 = 8 / +P.vel; if (d < 0 && x0 > 0.07 && x1 <= 0.07 && ir === "a1b0" && c === "B") S.ir.b0 = 8 / +P.vel; }
    if (x0 < 1 && x1 >= 1) { S.ev.push([c + "+", S.t]); S.evN++; } if (x0 > 0 && x1 <= 0) { S.ev.push([c + "−", S.t]); S.evN++; } if (S.ev.length > 40) S.ev.splice(0, 20); }
  function check() {
    const sq = seqDef(), exp = sq.s.map(([c, d]) => c + (d > 0 ? "+" : "−")), got = S.ev.filter((e) => e[1] >= S.start).map((e) => e[0]);
    let bad = -1; for (let i = 0; i < got.length && i < exp.length; i++) if (got[i] !== exp[i]) { bad = i; break; }
    const stall = S.t - Math.max(S.last, S.start) > stT();
    if (bad >= 0 || got.length >= exp.length || stall) {
      const ok = bad < 0 && got.length >= exp.length, Tc = ok ? S.ev.filter((e) => e[1] >= S.start)[exp.length - 1][1] - S.start : NaN;
      const cf = Object.entries(S.conf).filter(([, t]) => t > 0.05).map(([k]) => k === "CS" ? "каскад (хоёр бүлэг зэрэг сонгогдов)" : k === "vA" ? "VA (14 ба 12 хоёул даралттай)" : "VB (14 ба 12 хоёул даралттай)");
      res = { ok, T: Tc, got: got.slice(0, 8), exp, bad, stall: !ok && bad < 0 && stall, cf };
      const why = ok ? "" : bad >= 0 ? `${bad + 1}-р алхамд ${got[bad]} (хүлээсэн ${exp[bad]})` : `гацлаа: ${got.length}/${exp.length} алхам`;
      X.row([sq.n, wName, ngOf() > 1 ? `${ngOf()} бүлэг` : "каскадгүй", P.ir === "none" ? "—" : P.ir, ok ? +Tc.toFixed(2) : "—", got.join(" ") || "—", ok ? "✓ зөв" : "✗ " + why, cf.join("; ") || "—"]);
      X.result(ok ? `<b>Дараалал зөв:</b> ${esc(got.join(" "))}; мөчлөгийн хугацаа <b>${nf(Tc, 2)} с</b> (цилиндрийн явалт ${nf(ST / +P.vel, 2)} с × ${exp.length}${sq.dwell != null ? ` + зогсолт ${P.tdw} с` : ""} + хавхлагын шилжилт). Дохионы давхцалгүй.`
        : `<b>${bad >= 0 ? "Буруу дараалал" : "Гацаа (дохионы давхцал)"}:</b> гүйцэтгэсэн ${esc(got.join(" ") || "—")}; хүлээсэн ${esc(exp.join(" "))}. ${cf.length ? "Давхцал: <b>" + esc(cf.join(", ")) + "</b> — нэг хуваарилагчийн хоёр пилот зэрэг даралттай үед санах хуваарилагч шилжихгүй. " : ""}Шийдэл: каскадаар бүлэглэх (нэг бүлэгт нэг цилиндр нэг л удаа), эсвэл саад болж буй дохиог нэг чиглэлийн булаар богиносгох.`);
      X.step(2); if (ok && ngOf() > 1) X.step(4); if (ok) X.step(5); if (!ok) X.step(3);
      S.start = -1;
    }
  }
  function press() { if (!S.sup) { X.note("Тэжээл тасарсан", true); return; } S.btn = 0.4; S.start = S.t; S.ev.length = 0; S.conf = {}; res = null; X.plotClear(); runRec = S.t; X.sync(); }
  /* ---- UI: бүлэглэл, хоолойн жагсаалт ---- */
  function renderUI() {
    const sq = seqDef(), n = sq.s.length; br = br.slice(0, n - 1); while (br.length < n - 1) br.push(0);
    const g = pnGroupsOf(n, br), ok = pnValid(sq, g); let mn = 1, cur = new Set(); sq.s.forEach(([c]) => { if (cur.has(c)) { mn++; cur = new Set(); } cur.add(c); });
    const chips = sq.s.map(([c, d], i) => `<span style="padding:4px 9px;border-radius:8px;background:#e0e7ff;font-weight:800">${c}${d > 0 ? "+" : "−"}</span>` + (i < n - 1 ? `<button type="button" class="lab-mini" data-gap="${i}" style="min-height:36px;min-width:36px;${br[i] ? "background:#7c3aed;color:#fff" : ""}" title="Бүлгийн хил">${br[i] ? "‖" : "·"}</button>` : "") + (sq.dwell === i ? `<span style="font-size:12px">⏱</span>` : "")).join("");
    // шилжилт–алхмын диаграмм (SVG)
    const sw = 300, sh = 120, dxs = sw / n; let pa = "", pb = "", xa = 0, xb = 0, gl = "";
    const rowA = 25, rowB = 65; let ptsA = [[0, xa]], ptsB = [[0, xb]];
    sq.s.forEach(([c, d], i) => { const x1 = (i + 1) * dxs; if (c === "A") xa = d > 0 ? 1 : 0; else xb = d > 0 ? 1 : 0; ptsA.push([x1, xa]); ptsB.push([x1, xb]); });
    pa = ptsA.map(([x, v], i) => `${i ? "L" : "M"}${x + 10},${rowA + 18 - v * 18}`).join(""); pb = ptsB.map(([x, v], i) => `${i ? "L" : "M"}${x + 10},${rowB + 18 - v * 18}`).join("");
    g.forEach((gr, gi) => { const x0 = gr[0] * dxs + 10, x1 = (gr[gr.length - 1] + 1) * dxs + 10; gl += `<line x1="${x0}" y1="${104 + 0}" x2="${x1}" y2="104" stroke="${["#7c3aed", "#db2777", "#0891b2"][gi % 3]}" stroke-width="6"/><text x="${(x0 + x1) / 2}" y="98" font-size="13" text-anchor="middle" fill="#334155">G${gi + 1}</text>`; });
    const svg = `<svg viewBox="0 0 ${sw + 20} ${sh}" style="width:100%;max-width:340px;background:#fff;border:1px solid #e2e8f0;border-radius:8px"><text x="2" y="${rowA + 12}" font-size="13" font-weight="700">A</text><text x="2" y="${rowB + 12}" font-size="13" font-weight="700">B</text><path d="${pa}" stroke="#2563eb" stroke-width="3" fill="none"/><path d="${pb}" stroke="#e11d48" stroke-width="3" fill="none"/>${gl}</svg>`;
    const wl = [...W.entries()].map(([d, s]) => `<button type="button" class="lab-mini" data-del="${esc(d)}" style="min-height:36px" aria-label="${esc(s)} → ${esc(d)} хоолойг салгах">${esc(s)} → ${esc(d)} ✕</button>`).join("");
    const html = `<div style="display:grid;gap:6px;font-size:12.5px"><b>Каскадын бүлэглэл (· дарж бүлгийн хил тавина)</b><div style="display:flex;flex-wrap:wrap;gap:4px;align-items:center">${chips}</div>
      <div>${ok ? "✅" : "❌"} ${g.map((q) => "[" + q.map((i) => sq.s[i][0] + (sq.s[i][1] > 0 ? "+" : "−")).join(" ") + "]").join(" ")} — ${g.length} бүлэг (хамгийн бага ${mn}); ${ok ? "дүрэм биелсэн" : "нэг бүлэгт нэг цилиндр хоёр удаа орсон!"}</div>
      <b>Шилжилт–алхмын диаграмм</b>${svg}<b>Хоолойнууд (эх үүсвэр → порт)</b><div style="display:flex;flex-wrap:wrap;gap:4px;max-height:200px;overflow:auto">${wl || '<span class="lab-muted">Хоолой алга</span>'}</div><div data-st style="display:flex;flex-wrap:wrap;gap:3px"></div></div>`;
    uiMount(X, html, (box) => box.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.gap != null) { const i = +b.dataset.gap; br[i] = br[i] ? 0 : 1; renderUI(); X.step(1); X.sync(); }
      else if (b.dataset.del) { W.delete(b.dataset.del); wName = "гараар засварласан"; buildHoses(); renderUI(); X.sync(); } }), ust);
    uiK = ""; liveUI();
  }
  function liveUI() {
    if (!ust.box || !S) return; const v = S.val, h = PN_LAMP.map((k) => lamp(v[k], k, "#ef4444")).join("") + lamp(S.vA > 0, "VA:+", "#f59e0b") + lamp(S.vB > 0, "VB:+", "#f59e0b");
    if (h === uiK) return; uiK = h; const el = ust.box.querySelector("[data-st]"); if (el) el.innerHTML = h;
  }
  function wMap(list) { const m = new Map(); for (const [d, s] of list) if (PN_DST.includes(d) && PN_SRC.includes(s)) m.set(d, s); return m; }
  const wKey = (m) => [...m].join("|");
  function setW(list, nm) { wName = nm || "гараар"; W = wMap(list); buildHoses(); }
  function draw() {
    for (let j = 0; j < 2; j++) { const C0 = j ? CB : CA, xe = C0.x0 + 2.4 + S[j ? "xB" : "xA"] * ST / 100; C0.rod.position.set(xe + 1.3, C0.y, fz); C0.cam.position.set(xe + 1.3, C0.y - 0.6, fz); }
    spools.VA.position.x = S.vA > 0 ? -0.3 : 0.3; spools.VB.position.x = S.vB > 0 ? -0.3 : 0.3;
    vM.VA[0].emissiveIntensity = S.pA[0] ? 2 : 0; vM.VA[1].emissiveIntensity = S.pA[1] ? 2 : 0; vM.VB[0].emissiveIntensity = S.pB[0] ? 2 : 0; vM.VB[1].emissiveIntensity = S.pB[1] ? 2 : 0;
    for (const k of PN_LV) lvM[k].emissiveIntensity = S.val[k] ? 2 : 0;
    for (let i = 0; i < 3; i++) gM[i].emissiveIntensity = S.val[GK[i + 1]] ? 1.6 : 0; const ng = ngOf(); csV[0].visible = ng >= 2; csV[1].visible = ng >= 3;
    orM.emissiveIntensity = S.val.OR ? 1.5 : 0; andM.emissiveIntensity = S.val.AND ? 1.5 : 0; tvM.emissiveIntensity = S.val.TV ? 1.5 : (S.tv > 0 ? 0.4 : 0); kM.emissiveIntensity = P.cont ? 1.6 : 0; sBtn.position.z = fz + (S.btn > 0 ? 0.1 : 0.18);
    let key = 0; for (let i = 0; i < hoses.length && i < 50; i++) if (S.val[hoses[i].s]) key += 2 ** i; if (key !== hK) { hK = key; for (const h of hoses) h.mat.color.copy(S.val[h.s] ? HON : HOFF); }
  }
  const I = {
    title: "Пневматик логик: A+ B+ B− A− дарааллыг каскадын аргаар — дохионы давхцал, ЭСВЭЛ/БА, хугацааны хавхлага",
    goal: "Хоёр цилиндрийн дарааллыг <b>цэвэр пневматик логик</b>оор (цахилгаангүй) зохионо: эхлээд шууд холболтоор угсарч <b>дохионы давхцал</b> (санах хуваарилагчийн хоёр пилот зэрэг даралттай → гацаа)-ыг ажиглана; дараа нь <b>каскадын арга</b>ар бүлэглэж (нэг бүлэгт нэг цилиндр нэг удаа), бүлгийн шугам, каскадын хавхлага, булт төгсгөлийн хавхлагын тэжээлийг холбоно; эхлүүлэх нөхцөлийг <b>ЭСВЭЛ</b> (товч / тасралтгүй) ба <b>БА</b> (эхлэх байрлал) хавхлагаар, зогсолтыг <b>хугацааны хавхлага</b>аар хийж <b>шилжилт–алхмын диаграмм</b>, мөчлөгийн хугацааг шалгана.",
    kit: ["Хоёр талт цилиндр Ø32 × 100 мм (A, B)", "5/2 хоёр талт пневмо удирдлагатай (санах) хуваарилагч VA, VB", "3/2 булт төгсгөлийн хавхлага a0, a1, b0, b1 (нэг чиглэлийн бултай хувилбар)", "Каскадын 5/2 санах хавхлага (n − 1 ширхэг), бүлгийн шугам G1…G3", "ЭСВЭЛ (shuttle), БА (хоёр даралтын), хугацааны хавхлага", "Эхлүүлэх товч S, тасралтгүй горимын сонгогч K, FRL, хоолой"],
    theory: "<p><b>Дохионы давхцал</b>: санах (хоёр пилот) хуваарилагчийн 14 ба 12 пилот зэрэг даралттай бол хуваарилагч шилжихгүй. A+ B+ B− A−-д B− хийх ёстой үед a1 (A гарсан хэвээр) B+ пилотыг барьсаар байдаг; A− хийх үед b0 ба эхлэх дохио давхцана.</p>" +
      "<p><b>Каскадын арга</b>: 1) дарааллыг бүлэгт хуваана — нэг бүлэгт нэг цилиндр зөвхөн нэг удаа; бүлгийн тоо n хамгийн бага байх ёстой (A+ B+ | B− A− → 2). 2) n бүлэгт n − 1 каскадын хавхлага, нэг үед зөвхөн нэг бүлгийн шугам G_i даралттай. 3) бүлгийн эхний алхам G_i-ээс шууд; бүлэг доторх дараагийн алхам — өмнөх алхмын төгсгөлийн хавхлагаас, тэр хавхлага G_i-ээс тэжээгдэнэ. 4) бүлгийн сүүлийн алхмын төгсгөлийн хавхлага дараагийн бүлгийг (E_i+1) сонгоно; сүүлийн бүлгийнх эхлэх нөхцөлтэй (БА) нийлж G1-ийг сонгоно. Ингэснээр «өнгөрсөн» бүлгийн дохиог даралтгүй болгож давхцлыг арилгана. Анх сүүлийн бүлэг (G_n) идэвхтэй.</p>" +
      "<p><b>Нэг чиглэлийн бул</b> (idle return): зөвхөн нэг чиглэлд дарагдаж богино импульс өгөх тул давхцлыг арилгах хямд арга, гэвч импульсийн урт хурдаас хамаарч найдвартай байдал муу. <b>Логик элементүүд</b>: ЭСВЭЛ (shuttle) — y = x₁ ∨ x₂; БА (хоёр даралтын) — y = x₁ ∧ x₂; хугацааны хавхлага — удирдлагын даралт ресиверт дроссолиор цэнэглэгдэж t-ийн дараа шилжинэ. Мөчлөгийн хугацаа ≈ Σ t_явалт + Σ t_шилжилт + t_зогсолт.</p>",
    safety: "Хоолой солих, холбохын өмнө самбарын тэжээлийн хавхлагыг хааж, үлдэгдэл даралтыг суллана — даралттай хоолой салбал ташуурдана. Цилиндрийн штокийн хөдөлгөөний мужид гар хийхгүй; санах хуваарилагч тэжээл сэргэхэд өмнөх байрлалаараа хөдлөх тул тэжээл өгөхөөс өмнө байрлалыг шалгана. Нүдний шил, чихэвч (яндангийн чимээ).",
    steps: ["«Шууд холболт» бэлдэцээр дарааллыг ажиллуулж дохионы давхцал (гацаа)-ыг ажиглана", "Дарааллыг каскадын дүрмээр бүлэглэнэ (· товчоор бүлгийн хил)", "«Каскадаар угсрах»-аар хоолойг холбож эхлүүлэх товчоор ажиллуулна", "Алдаатай холболтыг (хоолой салгах/холбох) засаж давхцлыг арилгана", "Нэг чиглэлийн бултай ба каскадын шийдлийг харьцуулна; зогсолттой дараалалд хугацааны хавхлага холбоно", "Зөв дараалал ба мөчлөгийн хугацааг бүртгэнэ"],
    params: [
      { k: "seq", n: "Дараалал", opts: Object.entries(PN_SEQ).map(([k, q]) => [k, q.n]), v: "s1" },
      { k: "pre", n: "Холболтын бэлдэц (ачаалахад солигдоно)", opts: Object.entries(PN_PRE).map(([k, q]) => [k, q.n]), v: "direct" },
      { k: "ir", n: "Нэг чиглэлийн булт хавхлага", opts: [["none", "Байхгүй (бүгд энгийн)"], ["a1", "a1"], ["a1b0", "a1 ба b0"]], v: "none" },
      { k: "ws", n: "Хоолой: эх үүсвэр", opts: PN_SRC.map((s) => [s, PN_SN[s]]), v: "G1" },
      { k: "wd", n: "Хоолой: хүрэх порт", opts: PN_DST.map((d) => [d, `${d} — ${PN_DN[d]}`]), v: "VA.14" },
      { k: "vel", n: "Штокийн хурд (дроссель)", u: "мм/с", min: 50, max: 500, step: 10, v: 200 },
      { k: "tdw", n: "Хугацааны хавхлага t", u: "с", min: 0.2, max: 3, step: 0.1, v: 1 },
      { k: "cont", n: "K — тасралтгүй горим", bool: true, v: false },
    ],
    actions: [{ k: "start", n: "Эхлүүлэх (S)", icon: "play", pri: true }, { k: "casc", n: "Каскадаар угсрах", icon: "check" }, { k: "add", n: "Хоолой холбох", icon: "plus" }, { k: "undo", n: "Сүүлийн хоолойг салгах", icon: "minus" },
      { k: "sup", n: "Тэжээл таслах / өгөх", icon: "zap" }, { k: "home", n: "Анхны байрлал", icon: "reset" }],
    chart: { x: "t, с", y: "Шилжилт, мм (B нь −150 шилжүүлсэн)", type: "line", series: [{ n: "Цилиндр A", c: "#2563eb" }, { n: "Цилиндр B", c: "#e11d48" }] },
    cols: ["Дараалал", "Холболт", "Бүлэг", "Нэг чиглэлийн бул", "Мөчлөг, с", "Гүйцэтгэсэн", "Дүгнэлт", "Давхцал"],
    view: { pos: [0, 4.8, 11.6], target: [0, 2.8, -0.8] },
    reset() { const pr = PN_PRE[P.pre] || PN_PRE.direct; br = (seqDef().s.length === 4 ? [0, 1, 0] : [0, 0, 0]); setW(pr.w, pr.n); S = newS(); res = null; renderUI(); X.result(null); draw(); },
    onParam(k) {
      if (k === "pre") { const pr = PN_PRE[P.pre] || PN_PRE.direct; setW(pr.w, pr.n); X.setParam("ir", pr.ir); S = newS(); renderUI(); X.step(0); X.sync(); }
      else if (k === "seq") { br = [0, 0, 0]; renderUI(); X.note("Шинэ дараалал: бүлэглээд «Каскадаар угсрах»"); }
      else if (k === "ir") X.step(4);
      else if (k === "cont") { if (P.cont) X.note("K асаалттай: ЭСВЭЛ хавхлагаар эхлэх нөхцөл байнга — мөчлөг давтагдана"); }
    },
    onAction(k) {
      if (k === "start") { press(); X.step(2); }
      else if (k === "casc") { const sq = seqDef(), g = pnGroupsOf(sq.s.length, br); if (!pnValid(sq, g)) { X.note("Бүлэглэл буруу: нэг бүлэгт нэг цилиндр зөвхөн нэг удаа", true); return; } if (g.length > 3) { X.note("3-аас олон бүлэг энэ самбарт боломжгүй", true); return; }
        setW(pnCascade(sq, g), "каскад " + g.length + " бүлэг"); X.setParam("ir", "none"); const ng = ngOf(); S = newS(); S.cs = ng; renderUI(); X.note(`Каскад: ${g.length} бүлэг, ${Math.max(0, g.length - 1)} каскадын хавхлага, ${W.size} хоолой`); X.step(1); X.step(2); X.sync(); }
      else if (k === "add") { if (!PN_DST.includes(P.wd) || !PN_SRC.includes(P.ws)) { X.note("Порт тодорхойгүй", true); return; } if (W.size >= 40 && !W.has(P.wd)) { X.note("Хоолой 40-өөс хэтрэхгүй", true); return; } if (W.has(P.wd) && W.get(P.wd) !== P.ws) X.note(`${P.wd} порт ${W.get(P.wd)}-оос ${P.ws} руу солигдлоо`); W.set(P.wd, P.ws); wName = "гараар засварласан"; buildHoses(); renderUI(); X.step(3); X.sync(); }
      else if (k === "undo") { const ks = [...W.keys()]; if (!ks.length) { X.note("Хоолой алга", true); return; } W.delete(ks[ks.length - 1]); wName = "гараар засварласан"; buildHoses(); renderUI(); X.sync(); }
      else if (k === "sup") { S.sup = S.sup ? 0 : 1; X.act("sup", { on: !S.sup }); X.note(S.sup ? "Тэжээл сэргэв: санах хуваарилагчид өмнөх байрлалаараа — цилиндр шууд хөдөлж болзошгүй!" : "Тэжээл тасарлаа: бүх шугам яндан руу, цилиндр зогсоно", !S.sup); }
      else if (k === "home") { S = newS(); X.plotClear(); X.note("Цилиндрүүд буцсан, хуваарилагч (−), каскад сүүлийн бүлэгт"); }
    },
    tick(dt) {
      if (!S) return; dt = Math.min(0.05, dt); const n = Math.ceil(dt / 0.002), h = dt / n; for (let i = 0; i < n; i++) step(h);
      draw(); if (g10(dt)) liveUI();
      if (g20(dt) && runRec != null && S.t - runRec < 60) { const tt = +(S.t - runRec).toFixed(2); X.plot(0, tt, +(S.xA * ST).toFixed(1)); X.plot(1, tt, +(S.xB * ST - 150).toFixed(1)); }
    },
    read() {
      if (!S) return []; const sq = seqDef();
      return [["Дараалал (зорилт)", sq.n], ["Гүйцэтгэсэн", S.ev.filter((e) => S.start < 0 || e[1] >= S.start).slice(-6).map((e) => e[0]).join(" ") || "—"], ["A, B шилжилт", `${nf(S.xA * ST, 0)} · ${nf(S.xB * ST, 0)}`, "мм"], ["VA / VB байрлал", `${S.vA > 0 ? "14 (+)" : "12 (−)"} / ${S.vB > 0 ? "14 (+)" : "12 (−)"}`],
        ["Идэвхтэй бүлэг", ngOf() > 1 ? "G" + S.cs : "каскадгүй"], ["Пилот VA 14/12", `${S.pA[0]}/${S.pA[1]}`], ["Пилот VB 14/12", `${S.pB[0]}/${S.pB[1]}`], ["Хоолой", String(W.size)], ["Явалтын хугацаа s/v", nf(ST / +P.vel, 2), "с"], ["Сүүлийн дүгнэлт", res ? (res.ok ? `зөв, ${nf(res.T, 2)} с` : res.bad >= 0 ? "буруу дараалал" : "гацаа") : "—"]];
    },
    busy: () => !!S && S.start >= 0,
    snap: () => ({ w: [...W.entries()], br, xA: S?.xA, xB: S?.xB, vA: S?.vA, vB: S?.vB, cs: S?.cs }),
    load(s) {
      if (!s || !Array.isArray(s.w)) return;
      // хоолойн жагсаалт өөрчлөгдсөн үед л хоолойг дахин барьж, симуляцыг шинээр эхлүүлнэ (явж буй шалгалт S.start тасрахгүй)
      const wl = s.w.filter((q) => Array.isArray(q)).slice(0, 40).map((q) => [String(q[0]), String(q[1])]), wChg = wKey(wMap(wl)) !== wKey(W);
      const nb = Array.isArray(s.br) ? s.br.slice(0, 6).map((q) => q ? 1 : 0) : br, bChg = nb.join() !== br.join();
      if (wChg) setW(wl, "хадгалсан");
      br = nb;
      if (wChg || !S) S = newS();
      if (wChg || S.start < 0) { S.xA = clamp(fin(+s.xA), 0, 1); S.xB = clamp(fin(+s.xB), 0, 1); S.vA = +s.vA > 0 ? 1 : -1; S.vB = +s.vB > 0 ? 1 : -1; S.cs = clamp(Math.round(fin(+s.cs, 1)), 1, 3); }
      if (wChg || bChg) renderUI();
    },
    dispose() { hoses.forEach((h) => kill(h.m)); hoses = []; },
  };
  return I;
};

L.sim("mtron", (X, mode, sub) => (M[mode] || M.sys)(X, sub));
})();
