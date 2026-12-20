/* surgalt.mn — лабораторийн хөдөлгүүр «avel»: авионикийн цахилгаан, багаж, дохио хувиргалт, оношилгоо, өгөгдлийн шин (ангилал avionics, 2-р хөдөлгүүр).
   Их сургуулийн «Авионик» хөтөлбөр, B2 техникчийн түвшин; нэр томьёо ATA 24/31/34/45, ARINC 429, MIL-STD-1553B, ISA (ICAO Doc 7488), IEC 60584/60751.
   Бүх тоо «сургалтын утга» — тодорхой онгоцны баримт бичиг (AMM, FIM, MEL) биш; бодит нислэг, засварт ашиглахгүй.
   power   — ATA 24: IDG 1/2, APU GEN, EXT PWR, BTC-тэй хуваагдсан шин (эх үүсвэр зэрэгцэхгүй), шин тэжээлийн эрэмбийн логик, GCU-ийн хамгаалалт
             (OVP, давтамж, урвуу хугацааны хэт ачаалал), ачаалал хасах дараалал (галлей → commercial → ESS SHED), TRU, DC TIE, статик инвертер,
             RAT/EMER GEN, NiCd батарейн U(SOC, I), Пейкерт t = C/I·(C/(I·1ц))^(k−1) → аваарын тэсэх хугацаа, далд гэмтлийн онош
   instr   — Пито-статик систем: ISA p(h), T(h); q_c = p_t − p_s → CAS (Сент-Венан), Мах, TAS, SAT/TAT, даралтын өндөр H(p) − H(QNH), хүйтэн агаарын
             засвар, crossover өндөр; хоолойн пневматик хоцрогдол, VSI-ийн капсул ба калибрласан нүх (τ), IVSI; Пито (ус зайлуулах нүх нээлттэй/хаалттай),
             статик бөглөрөл, мөстөлт, альтернатив статик; ADC → PFD ба нөөц механик багажийн харьцуулалт; DG-ийн илэрхий шилжилт ба прецесс Ω = M/H
   circuit — синхро CX → CR: U = E·sin(θ + k·120°), Скотт-Т/atan2, утасны гэмтэл; резольвер ба R/D (ε, δ → 2-р гармоник алдаа); K термопар (IEC 60584
             олон гишүүнт), хүйтэн төгсгөлийн нөхөлт, сунгах утас, хэмжих өсгөгч G = 1 + 49.4 кОм/R_G, CMRR; Pt100 (Каллендар–Ван Дюзен) гүүр,
             2/3 утас, өөрөө халалт; 400 Гц 1/6 импульсийн шулуутгагч + C шүүлтүүр (тоон загвар), EGT сувгийн алдааны төсөв (RSS ↔ хамгийн муу)
   bite    — авионикийн тавиур (8 LRU), төвлөрсөн засварын компьютерын (CMC) мэдээ, IBIT, гэмтэл хайх мод, LRU солих (NFF зардал), TDR d = v_p·t/2
             (v_p-г мэдэгдэх уртаар тохируулах, нээлттэй +Γ / богино −Γ / зэвэрсэн холбогч), утас залгах, MEL шийдвэр (суурилуулсан/шаардлагатай, ангилал)
   arinc   — ARINC 429: 32 бит (label-ийн урвуу дараалал, SDI, BNR хоёрын гүйцээлт ба BCD, SSM, сондгой паритет), хоёр туйлт RZ ±10 В, 100/12.5 кбит/с,
             хүлээн авагчийн босго, label/SDI шүүлтүүр, алдаа оруулах (паритет, NULL, туйл солигдох, завсар); MIL-STD-1553B: Манчестер II, 3 мкс синк,
             команд/өгөгдөл/статус үг, RT-ийн хариу хугацаа 4–12 мкс, BC-ийн хүлээлт, ME/BUSY, шин A → B давталт; нууц үг тайлах
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Загвар бүр тогтмол дэд алхамтай, санамсаргүй тоо зөвхөн seed-тэй mulberry32.
   Кадр бүрд геометр, материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед, ≤ 10 Гц давтамжтай шинэчилнэ. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, G0 = 9.80665, FT = 0.3048, KT = 0.514444, C0 = 299792458;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const numIn = (v, a, b, d) => { const x = +v; return Number.isFinite(x) ? clamp(x, a, b) : d; };
const optIn = (v, list, d) => { const s = String(v); const o = list.find((q) => String(q[0]) === s); return o ? String(o[0]) : d; };
const wrap360 = (a) => ((a % 360) + 360) % 360, wrap180 = (a) => wrap360(a + 180) - 180;
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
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
const seedIn = (v, d) => { const x = +v; return Number.isFinite(x) ? (x >>> 0) || 1 : d; };
/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px) => `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function axes(c, x0, y0, w, h, xr, yr, o = {}) {
  const fx = (v) => x0 + (v - xr[0]) / (xr[1] - xr[0]) * w, fy = (v) => y0 + h - (v - yr[0]) / (yr[1] - yr[0]) * h, nx = o.nx || 5, ny = o.ny || 4;
  c.lineWidth = 1; c.strokeStyle = o.grid || "rgba(148,163,184,0.28)";
  for (let i = 0; i <= nx; i++) { const X = x0 + w * i / nx; c.beginPath(); c.moveTo(X, y0); c.lineTo(X, y0 + h); c.stroke(); if (o.xl) txt(c, o.xl(xr[0] + (xr[1] - xr[0]) * i / nx), X, y0 + h + 15, { f: F(16, 600), c: o.tc || "#94a3b8", a: "center" }); }
  for (let j = 0; j <= ny; j++) { const Y = y0 + h * j / ny; c.beginPath(); c.moveTo(x0, Y); c.lineTo(x0 + w, Y); c.stroke(); if (o.yl) txt(c, o.yl(yr[1] - (yr[1] - yr[0]) * j / ny), x0 - 6, Y, { f: F(16, 600), c: o.tc || "#94a3b8", a: "right" }); }
  c.strokeStyle = o.ax || "#94a3b8"; c.lineWidth = 1.5; c.strokeRect(x0, y0, w, h);
  return { fx, fy };
}
/* ---------- 3D туслах ---------- */
const at = (m, x = 0, y = 0, z = 0) => (m.position.set(x, y, z), m);
function uiMount(X, html, bind, st) { const box = X.ui(html); if (box && st.box !== box) { st.box = box; bind(box); } return box; }
function setHTML(st, q, html) { const el = st.box && st.box.querySelector(q); if (el && st.k[q] !== html) { st.k[q] = html; el.innerHTML = html; } }
// канвас текстуртай хавтгай (+z тийш харна)
function cplane(w, h, W, H) { const [cv, c] = canvas(W, H), tex = ctex(cv); const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); return { cv, c, tex, mesh, W, H, up() { tex.needsUpdate = true; } }; }
// харагдахгүй дарах бүс (Raycaster-т тусна)
const zoneMat = () => new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
// дугуй заагч багаж: их бие + канвас нүүр + зүү (зүүний эргэлт цагийн зүүний дагуу +) → {g, c, W, up(), set(rad), face}
function dial(X, r, o = {}) {
  const g = new T.Group(), W = o.px || 512, [cv, c] = canvas(W, W), tex = ctex(cv);
  const body = X.cyl(r * 1.1, r * 1.16, 0.22, o.body || "#111827", { m: 0.5, r: 0.45, seg: 40 }); body.rotation.x = Math.PI / 2; g.add(body);
  const face = new T.Mesh(new T.CircleGeometry(r, 48), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); face.position.z = 0.226; g.add(face);
  const nd = new T.Group(); nd.position.z = 0.25; g.add(nd);
  if (o.needle !== false) {
    const nm = X.mat(o.nc || "#f8fafc", { e: o.nc || "#f8fafc", ei: 0.4 });
    const nb = X.box(r * 0.06, r * 0.88, 0.016, nm); nb.position.y = -r * 0.12; nd.add(nb);
    const cap = X.cyl(r * 0.09, r * 0.09, 0.03, "#0f172a"); cap.rotation.x = Math.PI / 2; nd.add(cap);
  }
  return { g, c, W, tex, face, nd, up() { tex.needsUpdate = true; }, set(a) { nd.rotation.z = -a; } };
}
// дугуй нүүрний хуваарь: a0..a1 (рад, 12 цагаас цагийн зүүний дагуу), утга v0..v1
function scale(c, W, a0, a1, v0, v1, step, lab, o = {}) {
  const cx = W / 2, R = W * 0.46, ang = (v) => a0 + (v - v0) / (v1 - v0) * (a1 - a0);
  for (let v = v0, i = 0; v <= v1 + 1e-9; v += step, i++) {
    const a = ang(v), big = i % (o.every || 2) === 0, s = Math.sin(a), k = -Math.cos(a);
    c.strokeStyle = "#e5e7eb"; c.lineWidth = big ? 5 : 2.5; c.beginPath(); c.moveTo(cx + s * R, cx + k * R); c.lineTo(cx + s * R * (big ? 0.84 : 0.9), cx + k * R * (big ? 0.84 : 0.9)); c.stroke();
    if (big && lab) txt(c, lab(v), cx + s * R * 0.7, cx + k * R * 0.7, { f: F(o.fs || 34, 800), c: "#f8fafc", a: "center" });
  }
  return ang;
}
function arc(c, W, a0, a1, col, w, rf = 0.46) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(W / 2, W / 2, W * rf, a0 - Math.PI / 2, a1 - Math.PI / 2); c.stroke(); }

const M = {};

/* ======================= power — ATA 24 онгоцны цахилгаан хангамж ======================= */
// Бүх үнэлгээ сургалтын: генератор 90 кВА, RAT 5 кВА, инвертер 1 кВА, TRU 200 А, NiCd 20 элемент
const PW = { kva: 90, rat: 5, etr: 0.88, pf: 0.95, ein: 0.85, nc: 20, rb: 0.03, vdc: 28, ess: 2.4, essS: 1.6, tru: 200 };
const PW_DC = { dc1: 105, dc2: 115, dcb: 6, dce: 48, dceS: 16, hot: 4 };
// AC ачаалал: [түлхүүр, нэр, шин 1|2, кВА, хасах шат (0 — хасахгүй, 1 — галлей, 2 — commercial)]
const PW_AC = [["av1", "Авионик, багаж (AC 1)", 1, 4.5, 0], ["av2", "Авионик (AC 2)", 2, 4.0, 0], ["wh1", "Цонх, мэдрэгчийн халаалт 1", 1, 4.0, 0], ["wh2", "Цонх, мэдрэгчийн халаалт 2", 2, 4.0, 0],
  ["fp1", "Түлшний насос 1", 1, 3.5, 0], ["fp2", "Түлшний насос 2", 2, 3.5, 0], ["hyd", "Цахилгаан гидронасос (ACMP)", 2, 8.0, 0], ["fan1", "Агааржуулалтын сэнс 1", 1, 6.0, 0], ["fan2", "Агааржуулалтын сэнс 2", 2, 6.0, 0],
  ["com1", "Commercial 1: салоны гэрэл, IFE", 1, 5.5, 2], ["com2", "Commercial 2", 2, 5.5, 2], ["gal1", "Галлей 1", 1, 0, 1], ["gal2", "Галлей 2", 2, 0, 1]];
const PW_FL = [["none", "Гэмтэлгүй"], ["g1", "GEN 1 — GCU хэт хүчдэлээр салгасан"], ["g2", "GEN 2 — давтамж 410 Гц-ээс давсан"], ["idg1", "IDG 1 — тосны хэт халалт"],
  ["tru1", "TRU 1 — гаралтгүй"], ["btc2", "BTC 2 — нээлттэй гацсан"], ["apu", "APU GEN — хүчдэл тогтворгүй"]];
const PW_NM = { g1: "GEN 1", g2: "GEN 2", apu: "APU GEN", ext: "EXT PWR", rat: "EMER GEN (RAT)", inv: "STAT INV" };
const PW_GEN = ["g1", "g2", "apu", "ext"];
const pwTrip = (Lr) => Math.max(5, 300 * (0.5 / Math.max(1e-3, Lr - 1)) ** 2);
const ecell = (s) => 1.22 + 0.08 * s - 0.25 * Math.exp(-s / 0.06);
const kvaOf = (a) => a * PW.vdc / PW.etr / PW.pf / 1000;
// самбарын элементүүд (дм): шин [k, x1, x2, y, нэр]; контактор [k, x, y, босоо?, нэр]; шугам [x1, y1, x2, y2, сүлжээ]
const PW_BUS = [["ac1", -6.6, -4.4, 3.7, "AC BUS 1"], ["tie", -2.6, 2.6, 3.7, "AC TIE BUS"], ["ac2", 4.4, 6.6, 3.7, "AC BUS 2"], ["ess", -4.1, -1.8, 2.9, "AC ESS"],
  ["dc1", -6.6, -4.6, 1.5, "DC BUS 1"], ["dce", -3.2, -2.0, 1.5, "DC ESS"], ["dcb", -1.4, 1.4, 1.5, "DC BAT BUS"], ["dc2", 4.6, 6.6, 1.5, "DC BUS 2"]];
const PW_CT = [["glc1", -5.6, 4.4, 1, "GLC 1"], ["epc", -1.6, 4.4, 1, "EPC"], ["apb", 1.6, 4.4, 1, "APB"], ["glc2", 5.6, 4.4, 1, "GLC 2"], ["btc1", -3.5, 3.7, 0, "BTC 1"], ["btc2", 3.5, 3.7, 0, "BTC 2"],
  ["gal1", -6.4, 3.2, 1, "GLY 1"], ["gal2", 6.4, 3.2, 1, "GLY 2"], ["ef1", -4.45, 2.9, 0, "FEED 1"], ["ef2", 1.0, 3.25, 0, "ESS FEED 2"], ["rlc", -3.7, 2.45, 1, "RLC"],
  ["inv", -1.2, 2.9, 0, "INV"], ["dea", -1.7, 1.5, 0, ""], ["dt1", -3.9, 0.9, 0, "DC TIE 1"], ["dt2", 3.0, 1.5, 0, "DC TIE 2"], ["b1", 0.3, 1.1, 1, ""], ["b2", 1.1, 1.1, 1, ""]];
const PW_CTD = { glc1: "генераторын шугамын контактор — GCU удирдана", glc2: "генераторын шугамын контактор", epc: "гадаад тэжээлийн контактор (BPCU)", apb: "APU генераторын таслуур",
  btc1: "шин холбогч — эх үүсвэрийг зэрэгцүүлэхгүй хуваагдсан шинийн систем", btc2: "шин холбогч", gal1: "галлей/commercial ачаалал хасах реле", gal2: "галлей/commercial ачаалал хасах реле",
  ef1: "AC ESS-ийн хэвийн тэжээл (AC 1)", ef2: "AC ESS-ийн нөөц тэжээл (AC 2, ALTN)", rlc: "аваарын генераторын шугамын контактор", inv: "статик инвертерээс AC ESS", dea: "DC ESS-ийг DC BAT шинээс тэжээх",
  dt1: "DC BUS 1 ↔ DC BAT", dt2: "DC BUS 2 ↔ DC BAT", b1: "батарей 1-ийн контактор (цэнэглэгч/хязгаарлагч)", b2: "батарей 2-ийн контактор" };
const PW_SEG = [
  [-5.6, 4.95, -5.6, 4.55, "g1o"], [-5.6, 4.25, -5.6, 3.7, "ac1"], [-1.6, 4.95, -1.6, 4.55, "exto"], [-1.6, 4.25, -1.6, 3.7, "tie"],
  [1.6, 4.95, 1.6, 4.55, "apuo"], [1.6, 4.25, 1.6, 3.7, "tie"], [5.6, 4.95, 5.6, 4.55, "g2o"], [5.6, 4.25, 5.6, 3.7, "ac2"],
  [-4.4, 3.7, -3.65, 3.7, "ac1"], [-3.35, 3.7, -2.6, 3.7, "tie"], [2.6, 3.7, 3.35, 3.7, "tie"], [3.65, 3.7, 4.4, 3.7, "ac2"],
  [-6.4, 3.7, -6.4, 3.35, "ac1"], [-6.4, 3.05, -6.4, 2.8, "gal1"], [6.4, 3.7, 6.4, 3.35, "ac2"], [6.4, 3.05, 6.4, 2.8, "gal2"],
  [-5.9, 3.7, -5.9, 2.85, "ac1"], [-5.9, 2.35, -5.9, 1.5, "tru1o"], [5.9, 3.7, 5.9, 2.85, "ac2"], [5.9, 2.35, 5.9, 1.5, "tru2o"],
  [-4.7, 3.7, -4.7, 2.9, "ac1"], [-4.7, 2.9, -4.6, 2.9, "ac1"], [-4.3, 2.9, -4.1, 2.9, "ess"],
  [4.7, 3.7, 4.7, 3.25, "ac2"], [4.7, 3.25, 1.15, 3.25, "ac2"], [0.85, 3.25, -1.8, 3.25, "ess"], [-1.8, 3.25, -1.8, 2.9, "ess"],
  [-3.7, 2.15, -3.7, 2.3, "rato"], [-3.7, 2.6, -3.7, 2.9, "ess"], [-2.7, 2.9, -2.7, 2.45, "ess"], [-2.7, 1.95, -2.7, 1.5, "etru"],
  [-2.0, 1.5, -1.85, 1.5, "dce"], [-1.55, 1.5, -1.4, 1.5, "dcb"], [-0.6, 1.5, -0.6, 1.95, "dcb"], [-0.6, 2.45, -0.6, 2.9, "invo"], [-0.6, 2.9, -1.05, 2.9, "invo"], [-1.35, 2.9, -1.8, 2.9, "ess"],
  [-5.0, 1.5, -5.0, 0.9, "dc1"], [-5.0, 0.9, -4.05, 0.9, "dc1"], [-3.75, 0.9, -1.0, 0.9, "dcb"], [-1.0, 0.9, -1.0, 1.5, "dcb"], [4.6, 1.5, 3.15, 1.5, "dc2"], [2.85, 1.5, 1.4, 1.5, "dcb"],
  [0.3, 0.85, 0.3, 0.95, "bat"], [0.3, 1.25, 0.3, 1.5, "dcb"], [1.1, 0.85, 1.1, 0.95, "bat"], [1.1, 1.25, 1.1, 1.5, "dcb"]];
// канвас дээрх төхөөрөмж [k, x, y, w, h, нэр, сүлжээ]
const PW_BOX = [["tru1", -5.9, 2.6, 0.5, 0.5, "TRU 1", "tru1o"], ["tru2", 5.9, 2.6, 0.5, 0.5, "TRU 2", "tru2o"], ["etru", -2.7, 2.2, 0.56, 0.5, "ESS\nTRU", "etru"], ["inv", -0.6, 2.2, 0.56, 0.5, "STAT\nINV", "invo"],
  ["gal1", -6.4, 2.6, 0.36, 0.4, "", "gal1"], ["gal2", 6.4, 2.6, 0.36, 0.4, "", "gal2"], ["bat1", 0.3, 0.6, 0.56, 0.5, "BAT 1", "bat"], ["bat2", 1.1, 0.6, 0.56, 0.5, "BAT 2", "bat"]];
// дээд самбарын товч: [k, нэр, параметр | null (үйлдэл)]
const PW_PB = [["g1", "GEN 1", "g1"], ["apuM", "APU MASTER", "apu"], ["apuG", "APU GEN", "apuG"], ["ext", "EXT PWR", "ext"], ["btc", "BUS TIE", "btc"], ["ess", "AC ESS FEED", "ess"], ["g2", "GEN 2", "g2"],
  ["idg1", "IDG 1", null], ["bat1", "BAT 1", "bat1"], ["bat2", "BAT 2", "bat2"], ["gal", "GALLEY", "gal"], ["rat", "RAT MAN ON", null], ["idg2", "IDG 2", null]];
M.power = (X) => {
  const P = X.p, ust = { box: null, k: {} }, BZ = -2.6, BY = 3.1, BW = 13.6, BH = 5.6;
  const bx = (x) => (x + BW / 2) * 100, by = (y) => (BY + BH / 2 - y) * 100;
  let seed = newSeed(), r = rng(seed), S = null, run = 1, sigB = "", sigP = "";
  const E = { ok: { g1: 0, g2: 0, apu: 0, ext: 0, rat: 0 }, a1: null, a2: null, tie: null, ess: null, dc1: null, dc2: null, dcb: null, dce: null, c: {}, n: {},
    ld: { g1: 0, g2: 0, apu: 0, ext: 0, rat: 0 }, sh: { gal: 0, com: 0, man: 0 }, auto: 0, single: 0, emer: 0, essShed: 0, tru: [0, 0], ib: 0, vb: 26, C: 46 };
  const gB = gate(8), gS = gate(4), gUI = gate(3);
  const isFl = () => P.sc === "flt", eng = () => P.sc !== "gnd0";
  const capA = () => numIn(P.cap, 5, 60, 23), pkK = () => numIn(P.pk, 1, 1.4, 1.1), galK = () => numIn(P.galk, 0, 60, 24), tx = () => numIn(P.tx, 1, 60, 10);
  const dceA = () => PW_DC.dce - (E.essShed ? PW_DC.dceS : 0);
  /* ---- 3D: нэг шугамын схемийн самбар ---- */
  X.add(X.box(BW + 0.4, BH + 0.4, 0.2, "#1e293b", { r: 0.7 }), 0, BY - BH / 2 - 0.2, BZ - 0.21);
  const bd = cplane(BW, BH, 1360, 560); bd.mesh.position.set(0, BY, BZ); X.g.add(bd.mesh);
  X.tag(bd.mesh, "Цахилгаан хангамжийн нэг шугамын схем (ATA 24): ногоон — хүчдэлтэй, саарал — хүчдэлгүй. Сургалтын ерөнхий загвар, тодорхой онгоцны схем биш");
  const busM = {};
  for (const [k, x1, x2, y, nm] of PW_BUS) { const m = own(X, "#475569", { e: "#000000", r: 0.4, m: 0.6 }); busM[k] = m; const b = X.box(x2 - x1, 0.1, 0.08, m); X.add(b, (x1 + x2) / 2, y - 0.05, BZ + 0.01); X.tag(b, `${nm} — ${k.startsWith("dc") ? "28 В тогтмол гүйдлийн" : "115 В 400 Гц-ийн"} шин`); }
  const ctP = {}, ctM = {};
  for (const [k, x, y, v, nm] of PW_CT) {
    const pv = new T.Group(), m = own(X, "#64748b", { e: "#000000", r: 0.4, m: 0.5 }), bl = v ? X.box(0.06, 0.3, 0.06, m) : X.box(0.3, 0.06, 0.06, m); ctM[k] = m;
    if (v) { bl.position.set(0, -0.3, 0); X.add(pv, x, y + 0.15, BZ + 0.08); } else { bl.position.set(0.15, -0.03, 0); X.add(pv, x - 0.15, y, BZ + 0.08); }
    pv.add(bl); ctP[k] = pv; X.tag(bl, `Контактор ${nm || k.toUpperCase()}: ${PW_CTD[k] || ""}`);
  }
  const genM = {};
  [["g1", -5.6], ["apu", 1.6], ["g2", 5.6]].forEach(([k, x]) => { const m = own(X, "#334155", { e: "#000000", r: 0.35, m: 0.6 }); genM[k] = m; const c = X.cyl(0.3, 0.3, 0.14, m, { seg: 32 }); c.rotation.x = Math.PI / 2; X.add(c, x, 5.25, BZ);
    X.tag(c, k === "apu" ? "APU-ийн генератор: 115 В 400 Гц, 90 кВА (сургалтын); нислэгт нэг эх үүсвэрийг орлоно" : `IDG ${k[1]} — интеграл хөтлөгч генератор (CSD + генератор): хөдөлгүүрийн хувьсах эргэлтээс тогтмол 400 Гц, 90 кВА (сургалтын)`); });
  genM.ext = own(X, "#334155", { e: "#000000", r: 0.45 }); const ep = X.box(0.5, 0.5, 0.14, genM.ext); X.add(ep, -1.6, 5.0, BZ); X.tag(ep, "Гадаад тэжээлийн залгуур (EXT PWR, 115 В 400 Гц газрын төхөөрөмж) — зөвхөн газарт");
  const ratG = new T.Group(); X.add(ratG, -3.7, 1.95, BZ + 0.12); const ratM = own(X, "#64748b", { e: "#000000", m: 0.5 });
  const hub = X.cyl(0.08, 0.08, 0.08, ratM); hub.rotation.x = Math.PI / 2; ratG.add(hub); const prop = new T.Group(); ratG.add(prop);
  for (const s of [-1, 1]) prop.add(at(X.box(0.05, 0.17, 0.02, ratM), 0, s > 0 ? 0 : -0.17, 0.09));
  X.tag(hub, "RAT (агаарын урсгалаар эргэх турбин) ба аваарын генератор (EMER GEN, 5 кВА — сургалтын): зөвхөн нислэгт, гарсны дараа ~6 с-д хүчдэл өгнө");
  /* ---- дээд самбар (overhead) ба ELEC хуудас ---- */
  const OP = new T.Group(); X.add(OP, -1.6, 0, 2.4); OP.add(X.rbox(6.2, 1.0, 1.5, 0.08, "#334155", { r: 0.6 }));
  const pan = new T.Group(); pan.position.set(0, 1.6, -0.1); pan.rotation.x = -1.05; OP.add(pan);
  pan.add(at(X.box(5.8, 2.1, 0.1, "#0f172a"), 0, -1.05, -0.06));
  const opc = cplane(5.6, 1.9, 1400, 476); pan.add(opc.mesh); X.tag(opc.mesh, "Цахилгааны дээд самбар (overhead panel): товчийг дарж асаана/унтраана — хажуугийн самбарын сонголттой ижил");
  const zm = zoneMat(), zones = [];
  PW_PB.forEach(([k, nm], i) => { const col = i < 7 ? i : i - 6.5, row = i < 7 ? 0 : 1, z = new T.Mesh(new T.PlaneGeometry(0.62, 0.58), zm); z.position.set(-2.8 + (col + 0.5) * 0.8, 0.95 - (row + 0.5) * 0.95 - 0.06, 0.012); pan.add(z); zones.push(z);
    X.tag(z, `${nm} товч`, () => press(k)); });
  const sg = new T.Group(); X.add(sg, 4.0, 0, 2.5, -0.2); sg.add(X.rbox(3.9, 1.0, 1.5, 0.08, "#334155", { r: 0.6 }));
  const sgp = new T.Group(); sgp.position.set(0, 1.75, -0.1); sgp.rotation.x = -0.8; sg.add(sgp); sgp.add(at(X.box(3.8, 2.3, 0.1, "#0f172a"), 0, -1.15, -0.06));
  const scr = X.screen(3.6, 2.1, { px: 720, bg: "#050b14" }); sgp.add(scr.mesh);
  X.tag(scr.mesh, "ELEC синоптик хуудас (сургалтын): эх үүсвэрийн ачаалал, шинийн тэжээл, батарей, хасагдсан ачаалал, анхааруулга");
  /* ---- шийдэгч: шин тэжээлийн эрэмбэ ---- */
  function solve() {
    const fl = isFl(), en = eng(), ok = E.ok, f = S.fault, c = E.c, n = E.n;
    ok.g1 = en && P.g1 && !S.trip.g1 && !S.disc1 ? 1 : 0; ok.g2 = en && P.g2 && !S.trip.g2 && !S.disc2 ? 1 : 0;
    ok.apu = P.apu && P.apuG && !S.trip.apu ? 1 : 0; ok.ext = !fl && P.ext ? 1 : 0; ok.rat = fl && S.rat && S.ratT >= 6 ? 1 : 0;
    // эрэмбэ (сургалтын): өөрийн GEN > EXT PWR > APU GEN > эсрэг талын GEN (BTC-ээр); эх үүсвэрүүд хэзээ ч зэрэгцэхгүй
    const tieSrc = ok.ext ? "ext" : ok.apu ? "apu" : null, b1 = !!P.btc, b2 = !!P.btc && f !== "btc2";
    let a1 = ok.g1 ? "g1" : null, a2 = ok.g2 ? "g2" : null;
    if (!a1 && b1) a1 = tieSrc || (ok.g2 && b2 ? "g2" : null);
    if (!a2 && b2) a2 = tieSrc || (ok.g1 && b1 ? "g1" : null);
    E.a1 = a1; E.a2 = a2; c.glc1 = ok.g1; c.glc2 = ok.g2;
    c.btc1 = b1 && ((a1 && a1 !== "g1") || a2 === "g1") ? 1 : 0; c.btc2 = b2 && ((a2 && a2 !== "g2") || a1 === "g2") ? 1 : 0;
    c.epc = a1 === "ext" || a2 === "ext" ? 1 : 0; c.apb = a1 === "apu" || a2 === "apu" ? 1 : 0;
    E.tie = c.epc ? "ext" : c.apb ? "apu" : c.btc1 ? a1 : c.btc2 ? a2 : null;
    const batOK = (P.bat1 || P.bat2) && !S.dead, fb = P.ess ? a2 : a1;
    c.ef1 = !P.ess && a1 ? 1 : 0; c.ef2 = P.ess && a2 ? 1 : 0; c.rlc = 0; c.inv = 0; E.emer = !a1 && !a2 ? 1 : 0;
    let ess = fb || null;
    if (!ess && E.emer) { if (ok.rat) { ess = "rat"; c.rlc = 1; } else if (batOK) { ess = "inv"; c.inv = 1; } }
    E.ess = ess; E.essShed = ess === "rat" || ess === "inv" ? 1 : 0;
    const t1 = !!a1 && f !== "tru1", t2 = !!a2; E.tru[0] = t1 ? 1 : 0; E.tru[1] = t2 ? 1 : 0;
    if (t1 && t2) { c.dt1 = 1; c.dt2 = 0; E.dc1 = "TRU 1"; E.dc2 = "TRU 2"; E.dcb = "TRU 1"; }
    else if (t1 || t2) { c.dt1 = c.dt2 = 1; E.dc1 = E.dc2 = E.dcb = t1 ? "TRU 1" : "TRU 2"; }
    else { c.dt1 = c.dt2 = 0; E.dc1 = E.dc2 = null; E.dcb = batOK ? "BAT" : null; }
    E.dce = ess && ess !== "inv" ? "ESS TRU" : E.dcb ? "DC BAT" : null; c.dea = E.dce === "DC BAT" ? 1 : 0;
    c.b1 = P.bat1 && !S.dead ? 1 : 0; c.b2 = P.bat2 && !S.dead ? 1 : 0;
    // ачаалал хасах: гараар (GALLEY OFF), нислэгт нэг эх үүсвэр хоёр шинийг тэжээх, хэт ачаалал
    const sh = E.sh; sh.man = P.gal ? 0 : 1; sh.gal = sh.man; sh.com = sh.man;
    E.single = fl && a1 && a1 === a2 ? 1 : 0;
    if (P.ash && E.single) sh.gal = 1;
    loads();
    if (P.ash) for (const s of PW_GEN) if (E.ld[s] > PW.kva) { if (!sh.gal) { sh.gal = 1; loads(); } if (E.ld[s] > PW.kva && !sh.com) { sh.com = 1; loads(); } }
    E.auto = (sh.gal || sh.com) && !sh.man ? 1 : 0;
    c.gal1 = a1 && !sh.gal ? 1 : 0; c.gal2 = a2 && !sh.gal ? 1 : 0;
    n.g1o = ok.g1; n.g2o = ok.g2; n.apuo = P.apu && P.apuG && !S.trip.apu ? 1 : 0; n.exto = !fl ? 1 : 0; n.rato = ok.rat;
    n.ac1 = a1 ? 1 : 0; n.ac2 = a2 ? 1 : 0; n.tie = E.tie ? 1 : 0; n.ess = ess ? 1 : 0; n.etru = E.dce === "ESS TRU" ? 1 : 0; n.dce = E.dce ? 1 : 0; n.dcb = E.dcb ? 1 : 0;
    n.dc1 = E.dc1 ? 1 : 0; n.dc2 = E.dc2 ? 1 : 0; n.tru1o = E.tru[0]; n.tru2o = E.tru[1]; n.invo = ess === "inv" ? 1 : 0; n.bat = S.dead ? 0 : 1; n.gal1 = c.gal1; n.gal2 = c.gal2;
  }
  function addLd(src, v) { if (src && src !== "inv" && E.ld[src] != null) E.ld[src] += v; }
  function chgA() { const nb = E.c.b1 + E.c.b2; return nb && E.dcb && E.dcb !== "BAT" ? Math.min(0.4 * nb * capA(), 1 + 60 * (1 - S.soc)) : 0; }
  function loads() {
    const ld = E.ld, sh = E.sh; ld.g1 = ld.g2 = ld.apu = ld.ext = ld.rat = 0;
    for (const A of PW_AC) { if ((A[4] === 1 && sh.gal) || (A[4] === 2 && sh.com)) continue; addLd(A[2] === 1 ? E.a1 : E.a2, A[4] === 1 ? galK() / 2 : A[3]); }
    const viaB = E.dce === "DC BAT" ? dceA() : 0, ch = chgA();
    if (E.tru[0] && E.tru[1]) { addLd(E.a1, kvaOf(PW_DC.dc1 + PW_DC.dcb + viaB + ch)); addLd(E.a2, kvaOf(PW_DC.dc2)); }
    else if (E.tru[0] || E.tru[1]) addLd(E.tru[0] ? E.a1 : E.a2, kvaOf(PW_DC.dc1 + PW_DC.dc2 + PW_DC.dcb + viaB + ch));
    if (E.ess && E.ess !== "inv") addLd(E.ess, (E.essShed ? PW.ess - PW.essS : PW.ess) + (E.dce === "ESS TRU" ? kvaOf(dceA()) : 0));
  }
  function batt() {
    const nb = E.c.b1 + E.c.b2, C = (nb || 2) * capA(), R = PW.rb / (nb || 2), voc = PW.nc * ecell(S.soc); let I = 0; E.C = C;
    if (S.dead) { E.ib = 0; E.vb = voc; return; }
    if (E.dcb === "BAT") { const base = PW_DC.hot + PW_DC.dcb + (E.dce === "DC BAT" ? dceA() : 0); let v = voc; for (let i = 0; i < 4; i++) { I = base + (E.ess === "inv" ? (PW.ess - PW.essS) * 1000 / (PW.ein * Math.max(15, v)) : 0); v = voc - I * R; } E.vb = v; }
    else if (nb && E.dcb) { I = -chgA(); E.vb = Math.min(28.5, voc - I * R * 4); }
    else { I = PW_DC.hot; E.vb = voc - I * R; }
    E.ib = I;
  }
  // аваарын тохиргооны батарейн гүйдэл (24 В-оор) ба Пейкертийн тэсэх хугацаа, мин
  const iEm = () => PW_DC.hot + PW_DC.dcb + PW_DC.dce - PW_DC.dceS + (PW.ess - PW.essS) * 1000 / (PW.ein * 24);
  const endur = (I, C) => I > 0.05 ? C / I * (C / I) ** (pkK() - 1) * 60 : Infinity;
  /* ---- хугацааны алхам ---- */
  function trip(s, why) { S.trip[s] = 1; S.why[s] = why; X.note(`${PW_NM[s]} салгагдав: ${why}`, true); }
  function init(fresh) {
    if (fresh) seed = newSeed(); r = rng(seed);
    S = { t: 0, soc: 1, trip: { g1: 0, g2: 0, apu: 0 }, why: { g1: "", g2: "", apu: "" }, ov: { g1: 0, g2: 0, apu: 0, ext: 0 }, disc1: 0, disc2: 0, idgT: 105, idgBad: 0, rat: 0, ratT: 0,
      fault: optIn(P.flt, PW_FL, "none"), hid: 0, f2: 400, f2t: 0, apuT: 0, dead: 0, tEm0: -1, tEnd: NaN, acc: 0, tPl: -1e9, ovTrip: 0, chk: 0 };
    X.plotClear(); sigB = sigP = ""; solve(); batt();
  }
  function step(dt) {
    S.t += dt; const f = S.fault, en = eng();
    if (S.rat) S.ratT += dt;
    if (f === "g1" && en && P.g1 && !S.disc1 && !S.trip.g1) trip("g1", "хэт хүчдэл (OVP, > 130 В)");
    if (f === "g2" && en && !S.disc2) S.f2 = Math.min(418, S.f2 + 0.9 * dt); else S.f2 = 400;
    if (S.f2 > 410 && P.g2 && !S.trip.g2) { S.f2t += dt; if (S.f2t > 1) trip("g2", `давтамж ${nf(S.f2, 1)} Гц > 410 Гц (OF)`); } else S.f2t = 0;
    if (f === "idg1" && en && !S.disc1 && !S.idgBad) { S.idgT += 1.6 * dt; if (S.idgT >= 230) { S.idgBad = 1; trip("g1", "IDG 1 механик эвдрэл — тос хэт халсан"); X.note("IDG 1 эвдэрлээ: цагт нь салгаагүй тул IDG-г солих шаардлагатай", true); } }
    else S.idgT = Math.max(105, S.idgT - 0.5 * dt);
    solve();
    if (f === "apu" && E.c.apb && !S.trip.apu) { S.apuT += dt; if (S.apuT > 3) trip("apu", "хүчдэл 104–126 В-ийн хооронд хэлбэлзэв (UV/OV)"); } else S.apuT = 0;
    // урвуу хугацааны хэт ачааллын хамгаалалт (GCU): t = 300·(0.5/(L − 1))² с, ≥ 5 с (сургалтын)
    for (const s of PW_GEN) { if (s === "ext") continue; const Lr = E.ld[s] / PW.kva; if (Lr > 1.0001) { S.ov[s] += dt / pwTrip(Lr); if (S.ov[s] >= 1 && !S.trip[s]) { trip(s, `хэт ачаалал ${nf(Lr * 100, 0)} %`); S.ovTrip = 1; } } else S.ov[s] = Math.max(0, S.ov[s] - dt / 120); }
    solve(); batt();
    if (!S.dead) {
      const I = E.ib, C = E.C, k = pkK();
      S.soc = clamp(S.soc - (I > 0 ? I * (I / C) ** (k - 1) : I * 0.92) * dt / (3600 * C), 0, 1);
      if (I > 0 && (E.vb < 20 || S.soc <= 0)) { S.dead = 1; if (S.tEm0 >= 0) S.tEnd = (S.t - S.tEm0) / 60; X.note(`Батарейн хүчдэл ${nf(E.vb, 1)} В < 20 В (1.0 В/элемент) — цэнэг дууслаа, HOT BAT ба DC ESS шин тасарлаа`, true); solve(); batt(); endRes(); }
    }
    if (E.ess === "inv") { if (S.tEm0 < 0) S.tEm0 = S.t; } else if (!S.dead) S.tEm0 = -1;
    const fl = isFl();
    if (fl && E.a1 === "g1" && E.a2 === "g2") X.step(0);
    if (fl && E.a1 && E.a1 !== "g1") X.step(1);
    if (fl && (E.auto || S.ovTrip)) X.step(2);
    if (E.ess === "inv") X.step(3);
    if (E.ess === "rat") X.step(5);
    if (S.t - S.tPl >= Math.max(1, tx() * 0.5)) { S.tPl = S.t; plotNow(); }
  }
  function endRes() {
    // аваарын тохиргоо (AC ESS ← инвертер) эхлээгүй үед цэнэг дуусвал (жишээ нь BAT унтраалгууд салгаатай, HOT BAT-ийн ачаалал) тэсэх хугацааг дүгнэхгүй
    if (!Number.isFinite(S.tEnd)) { X.result(`<b>Батарей цэнэггүй болов</b> — аваарын тохиргооноос гадуур (AC ESS статик инвертерээс тэжээгдээгүй), тиймээс 30 минутын тэсэх хугацааны шаардлагад тооцогдохгүй. Шалгахын тулд BAT асаалттай, хоёр GEN-ийг унтрааж APU-гүй аваарын тохиргоонд туршина.`); X.row([nf(S.t / 60, 1), "Батарей дууссан (аваарын тохиргоо биш)", "—", "—", "—", "—", `U ${nf(E.vb, 1)} · I ${nf(E.ib, 0)}`, "—"]); return; }
    const Ip = iEm(), tp = endur(Ip, E.C);
    X.result(`<b>Батарейн тэсэх хугацаа:</b> аваарын тохиргоонд (AC ESS — статик инвертер, DC ESS — батарей) загвар <b>${nf(S.tEnd, 1)} мин</b> тэсэв. Пейкертийн тооцоо: I ≈ ${nf(Ip, 1)} А (24 В-д), C = ${nf(E.C, 0)} А·ц, k = ${nf(pkK(), 2)} → t = C/I·(C/I·1ц)^(k−1) = <b>${nf(tp, 1)} мин</b>; энгийн C/I = ${nf(E.C / Ip * 60, 1)} мин. Ялгаа: хүчдэл унахад инвертерийн гүйдэл өсөх, 20 В-ийн тасалгаа. Сургалтын шаардлага ≥ 30 мин — ${S.tEnd >= 30 ? "хангасан" : "<b>хангаагүй</b>: RAT гаргах эсвэл ачаалал хасах шаардлагатай"}.`);
    X.row([nf(S.t / 60, 1), "Батарей дууссан", "—", "—", "—", "—", `U ${nf(E.vb, 1)} · I ${nf(E.ib, 0)}`, nf(S.tEnd, 1)]);
  }
  /* ---- график ---- */
  function chartFor(k) {
    if (k === "bat") return { x: "t, мин", y: "U, В · I, А · SOC, %", type: "line", series: [{ n: "U_бат, В", c: "#2563eb" }, { n: "I_бат, А (+ цэнэг алдах)", c: "#dc2626" }, { n: "SOC, %", c: "#16a34a" }], lines: [{ y: 20, n: "20 В тасалгаа", c: "#f59e0b" }] };
    return { x: "t, мин", y: "Ачаалал, % (90 кВА)", type: "line", series: [{ n: "GEN 1", c: "#2563eb" }, { n: "GEN 2", c: "#7c3aed" }, { n: "APU GEN", c: "#f59e0b" }, { n: "EXT PWR", c: "#64748b" }], lines: [{ y: 100, n: "Нэрлэсэн 100 %", c: "#dc2626" }] };
  }
  function plotNow() {
    const t = +(S.t / 60).toFixed(3);
    if (P.ch === "bat") { X.plot(0, t, +E.vb.toFixed(2)); X.plot(1, t, +E.ib.toFixed(1)); X.plot(2, t, +(S.soc * 100).toFixed(1)); }
    else PW_GEN.forEach((s, i) => X.plot(i, t, +(E.ld[s] / PW.kva * 100).toFixed(1)));
  }
  /* ---- дүрслэл ---- */
  const CO = { on: X.col("#22c55e"), dc: X.col("#16a34a"), off: X.col("#000000"), red: X.col("#ef4444"), amb: X.col("#f59e0b") };
  function vis() {
    for (const [k] of PW_BUS) { const on = E.n[k]; busM[k].emissive.copy(on ? (k.startsWith("dc") ? CO.dc : CO.on) : CO.off); busM[k].emissiveIntensity = on ? 0.8 : 0; }
    for (const [k] of PW_CT) { const cl = !!E.c[k]; ctP[k].rotation.z = cl ? 0 : 0.55; ctM[k].emissive.copy(cl ? CO.on : CO.off); ctM[k].emissiveIntensity = cl ? 0.7 : 0; }
    for (const k of ["g1", "g2", "apu", "ext"]) {
      const on = k === "ext" ? E.c.epc : k === "apu" ? E.c.apb : E.c["glc" + k[1]], avail = k === "ext" ? !isFl() && !on : k === "apu" ? P.apu && !on : 0, bad = k !== "ext" && S.trip[k];
      genM[k].emissive.copy(bad ? CO.red : on ? CO.on : avail ? CO.amb : CO.off); genM[k].emissiveIntensity = bad || on || avail ? 0.6 : 0;
    }
    ratM.emissive.copy(E.ok.rat ? CO.on : S.rat ? CO.amb : CO.off); ratM.emissiveIntensity = S.rat ? 0.6 : 0;
  }
  function sig() { const n = E.n, c = E.c; let s = ""; for (const k in n) s += n[k] ? "1" : "0"; for (const k in c) s += c[k] ? "1" : "0"; return s + "|" + PW_GEN.map((g) => Math.round(E.ld[g] / 5)).join(",") + "|" + Math.round(S.soc * 50) + (S.dead ? "d" : "") + (S.rat ? "r" : "") + (P.apu ? "a" : "") + (P.sc || "") + S.trip.g1 + S.trip.g2 + S.trip.apu + E.sh.gal; }
  function drawBoard() {
    const c = bd.c, n = E.n; c.fillStyle = "#0b1324"; c.fillRect(0, 0, bd.W, bd.H);
    c.lineCap = "round";
    for (const [x1, y1, x2, y2, k] of PW_SEG) { const on = !!n[k]; c.strokeStyle = on ? "#22c55e" : "#475569"; c.lineWidth = on ? 7 : 5; c.beginPath(); c.moveTo(bx(x1), by(y1)); c.lineTo(bx(x2), by(y2)); c.stroke(); }
    for (const [, x, y, v, nm] of PW_CT) { c.fillStyle = "#cbd5e1"; for (const s of [-1, 1]) { c.beginPath(); c.arc(bx(x) + (v ? 0 : s * 15), by(y) + (v ? s * 15 : 0), 5.5, 0, TAU); c.fill(); }
      if (nm) txt(c, nm, bx(x) + (v ? 16 : 0), by(y) + (v ? 0 : -20), { f: F(16, 700), c: "#94a3b8", a: v ? "left" : "center" }); }
    for (const [k, x1, x2, y, nm] of PW_BUS) txt(c, nm, bx((x1 + x2) / 2), by(y) + (k === "tie" ? -22 : 24), { f: F(17, 800), c: n[k] ? "#86efac" : "#94a3b8", a: "center" });
    for (const [k, x, y, w, h, nm, net] of PW_BOX) {
      const on = !!n[net], X0 = bx(x - w / 2), Y0 = by(y + h / 2);
      c.fillStyle = k.startsWith("bat") ? "#1e293b" : on ? "#14532d" : "#1e293b"; c.strokeStyle = on ? "#22c55e" : "#64748b"; c.lineWidth = 3; rrect(c, X0, Y0, w * 100, h * 100, 6); c.fill(); c.stroke();
      if (k.startsWith("bat")) { const lv = S.dead ? 0 : S.soc; c.fillStyle = lv > 0.3 ? "#22c55e" : lv > 0.1 ? "#f59e0b" : "#ef4444"; c.fillRect(X0 + 6, Y0 + h * 100 - 8 - (h * 100 - 34) * lv, w * 100 - 12, (h * 100 - 34) * lv); }
      if (nm) nm.split("\n").forEach((s, i, a) => txt(c, s, bx(x), by(y) + (k.startsWith("bat") ? -h * 50 + 14 : (i - (a.length - 1) / 2) * 18), { f: F(16, 800), c: "#e2e8f0", a: "center" }));
      if (k.startsWith("gal")) txt(c, k === "gal1" ? "GALLEY 1" : "GALLEY 2", bx(x), by(y) + 34, { f: F(16, 700), c: E.sh.gal ? "#fbbf24" : "#94a3b8", a: "center" });
    }
    [["g1", -5.6, "IDG 1 · GEN 1"], ["ext", -1.6, "EXT PWR"], ["apu", 1.6, "APU GEN"], ["g2", 5.6, "IDG 2 · GEN 2"]].forEach(([k, x, nm]) => {
      txt(c, nm, bx(x), by(5.72), { f: F(18, 800), c: "#e2e8f0", a: "center" });
      txt(c, `${nf(E.ld[k] / PW.kva * 100, 0)} %`, bx(x) + 40, by(5.2), { f: FM(17), c: E.ld[k] > PW.kva ? "#f87171" : "#a7f3d0" }); });
    txt(c, "EMER GEN", bx(-3.7) - 34, by(1.95) + 34, { f: F(16, 700), c: E.ok.rat ? "#86efac" : "#94a3b8", a: "center" });
    txt(c, E.emer ? "ELEC EMER CONFIG" : "ELEC — хэвийн", 16, bd.H - 16, { f: F(20, 800), c: E.emer ? "#f87171" : "#86efac" });
    txt(c, "ногоон — хүчдэлтэй · саарал — хүчдэлгүй · сургалтын схем", bd.W - 16, bd.H - 16, { f: F(16, 600), c: "#64748b", a: "right" });
    bd.up();
  }
  function legend(k) {
    const fl = isFl(), on = (v) => (v ? "" : "OFF");
    switch (k) {
      case "g1": case "g2": return [S.trip[k] || (k === "g1" && S.idgT >= 185 && !S.disc1) ? "FAULT" : "", "#f59e0b", on(P[k]), "#f8fafc"];
      case "apuM": return [P.apu ? "AVAIL" : "", "#22c55e", P.apu ? "ON" : "", "#38bdf8"];
      case "apuG": return [S.trip.apu ? "FAULT" : "", "#f59e0b", on(P.apuG), "#f8fafc"];
      case "ext": return [!fl && !E.c.epc ? "AVAIL" : "", "#22c55e", P.ext && !fl ? "ON" : "", "#38bdf8"];
      case "btc": return [P.btc && S.fault === "btc2" && !E.c.btc2 && !E.a2 ? "FAULT" : "", "#f59e0b", P.btc ? "" : "OFF", "#f8fafc"];
      case "ess": return [E.ess ? "" : "FAULT", "#f59e0b", P.ess ? "ALTN" : "", "#f8fafc"];
      case "bat1": case "bat2": return [S.dead ? "FAULT" : "", "#f59e0b", on(P[k]), "#f8fafc"];
      case "gal": return [E.auto ? "SHED" : "", "#f59e0b", on(P.gal), "#f8fafc"];
      case "idg1": return [S.idgT >= 185 && !S.disc1 ? "FAULT" : "", "#f59e0b", S.disc1 ? "DISC" : "", "#f8fafc"];
      case "idg2": return ["", "#f59e0b", S.disc2 ? "DISC" : "", "#f8fafc"];
      case "rat": return [S.rat && !E.ok.rat ? "…" : "", "#f59e0b", S.rat ? "ON" : "", "#38bdf8"];
    }
    return ["", "", "", ""];
  }
  function drawPanel() {
    const c = opc.c; c.fillStyle = "#3b4a5c"; c.fillRect(0, 0, opc.W, opc.H);
    c.strokeStyle = "#e2e8f0"; c.lineWidth = 2; c.strokeRect(8, 8, opc.W - 16, opc.H - 16);
    PW_PB.forEach(([k, nm], i) => {
      const col = i < 7 ? i : i - 6.5, row = i < 7 ? 0 : 1, cx = (col + 0.5) * 200, cy = (row + 0.5) * 238 + 14, [tp, tc, bt, bc] = legend(k);
      txt(c, nm, cx, cy - 92, { f: F(22, 800), c: "#f8fafc", a: "center" });
      c.fillStyle = "#0b0f14"; rrect(c, cx - 66, cy - 66, 132, 132, 10); c.fill(); c.strokeStyle = "#94a3b8"; c.lineWidth = 3; c.stroke();
      c.strokeStyle = "#1f2937"; c.beginPath(); c.moveTo(cx - 60, cy); c.lineTo(cx + 60, cy); c.stroke();
      if (tp) txt(c, tp, cx, cy - 32, { f: F(26, 800), c: tc, a: "center" });
      if (bt) txt(c, bt, cx, cy + 32, { f: F(26, 800), c: bc, a: "center" });
    });
    opc.up();
  }
  function warns() {
    const w = []; if (E.emer) w.push("ELEC EMER CONFIG");
    for (const s of ["g1", "g2", "apu"]) if (S.trip[s]) w.push(`${PW_NM[s]} FAULT`);
    if (S.idgT >= 185 && !S.disc1) w.push("IDG 1 OIL OVHT");
    if (!E.ess) w.push("AC ESS BUS FAULT"); if (!E.dce) w.push("DC ESS BUS FAULT");
    if (E.auto) w.push("GALLEY SHED"); if (E.ib > 1 && !S.dead) w.push("BAT DISCHARGE"); if (S.dead) w.push("BAT 1+2 DEPLETED");
    for (const s of PW_GEN) if (E.ld[s] > PW.kva) w.push(`${PW_NM[s]} OVLD ${nf(E.ld[s] / PW.kva * 100, 0)} %`);
    return w;
  }
  function screen() {
    scr.set((c, W) => {
      txt(c, "ELEC", 18, 26, { f: FM(26), c: "#e2e8f0" }); txt(c, isFl() ? "НИСЛЭГ" : eng() ? "ГАЗАР · ХӨД. АЖИЛЛАЖ БАЙНА" : "ГАЗАР", W - 16, 26, { f: F(18, 700), c: "#93c5fd", a: "right" });
      const g = (k, x, y) => { const on = k === "ext" ? E.c.epc : k === "apu" ? E.c.apb : E.c["glc" + k[1]], L_ = E.ld[k] / PW.kva * 100;
        txt(c, PW_NM[k], x, y, { f: FM(20), c: (k !== "ext" && S.trip[k]) ? "#f87171" : on ? "#4ade80" : "#94a3b8" });
        txt(c, on ? `${nf(L_, 0)} % · 115 В · ${k === "g2" ? nf(S.f2, 0) : 400} Гц` : (k !== "ext" && S.trip[k]) ? "FAULT" : "—", x, y + 24, { f: FM(17), c: L_ > 100 ? "#f87171" : "#cbd5e1" }); };
      g("g1", 18, 58); g("g2", 370, 58); g("apu", 18, 114); g("ext", 370, 114);
      const b = (s) => s ? PW_NM[s] || s : "—";
      const rows = [[`AC 1: ${b(E.a1)}`, `AC 2: ${b(E.a2)}`], [`AC ESS: ${E.ess === "inv" ? "STAT INV" : E.ess === "rat" ? "EMER GEN" : E.ess ? (P.ess ? "AC 2" : "AC 1") : "—"}`, `DC ESS: ${E.dce || "—"}`],
        [`DC 1: ${E.dc1 || "—"}`, `DC 2: ${E.dc2 || "—"}`]];
      rows.forEach(([a, bb], i) => { txt(c, a, 18, 170 + i * 28, { f: FM(19), c: a.endsWith("—") ? "#f87171" : "#e2e8f0" }); txt(c, bb, 370, 170 + i * 28, { f: FM(19), c: bb.endsWith("—") ? "#f87171" : "#e2e8f0" }); });
      const tr = E.ib > 0.5 && !S.dead ? Math.max(0, (S.soc - 0.03)) * endur(E.ib, E.C) : NaN;
      txt(c, `BAT ${nf(E.vb, 1)} В  ${E.ib < 0 ? "цэнэглэж " + nf(-E.ib, 0) : nf(E.ib, 0)} А  SOC ${nf(S.soc * 100, 0)} %`, 18, 260, { f: FM(19), c: S.dead ? "#f87171" : "#fde68a" });
      txt(c, `Үлдсэн хугацаа (Пейкерт): ${Number.isFinite(tr) ? nf(tr, 0) + " мин" : "—"}`, 18, 286, { f: FM(18), c: "#fde68a" });
      txt(c, `Хасагдсан: ${E.sh.gal ? "ГАЛЛЕЙ" : ""}${E.sh.com ? " · COMMERCIAL" : ""}${E.essShed ? " · ESS SHED" : ""}${!E.sh.gal && !E.essShed ? "—" : ""}`, 18, 312, { f: F(18, 700), c: "#fbbf24" });
      const w = warns(); w.slice(0, 4).forEach((s, i) => txt(c, s, 18 + (i % 2) * 352, 344 + Math.floor(i / 2) * 28, { f: FM(19), c: s.includes("FAULT") || s.includes("EMER") || s.includes("OVLD") || s.includes("DEPL") ? "#f87171" : "#fbbf24" }));
      if (!w.length) txt(c, "Анхааруулга алга", 18, 344, { f: F(18, 600), c: "#4ade80" });
      txt(c, `t = ${nf(S.t / 60, 1)} мин · ×${tx()}`, W - 16, 404, { f: FM(16), c: "#64748b", a: "right" });
    });
  }
  /* ---- хажуугийн самбар: ачааллын хүснэгт ---- */
  function renderUI() { uiMount(X, `<div style="font-size:12.5px;line-height:1.45"><b>Ачааллын тэнцэл (кВА, сургалтын)</b><div data-ld style="overflow-x:auto"></div></div>`, () => {}, ust); ust.k = {}; liveUI(); }
  function liveUI() {
    if (!ust.box || !S) return;
    const rows = PW_AC.map(([k, nm, bus, kv, lv]) => { const src = bus === 1 ? E.a1 : E.a2, shed = (lv === 1 && E.sh.gal) || (lv === 2 && E.sh.com), v = lv === 1 ? galK() / 2 : kv;
      return `<tr style="${!src ? "color:#94a3b8" : shed ? "color:#b45309;text-decoration:line-through" : ""}"><td>${esc(nm)}</td><td>${bus}</td><td>${nf(v, 1)}</td><td>${src ? PW_NM[src] : "—"}</td></tr>`; }).join("");
    setHTML(ust, "[data-ld]", `<table style="width:100%;border-collapse:collapse;font-size:12px"><tr><th style="text-align:left">Хэрэглэгч</th><th>Шин</th><th>кВА</th><th>Эх үүсвэр</th></tr>${rows}</table>` +
      `GEN 1 ${nf(E.ld.g1, 1)} · GEN 2 ${nf(E.ld.g2, 1)} · APU ${nf(E.ld.apu, 1)} · EXT ${nf(E.ld.ext, 1)} кВА (TRU, AC ESS орсон)`);
  }
  function press(k) {
    const b = PW_PB.find((q) => q[0] === k); if (!b) return;
    if (b[2]) { X.setParam(b[2], !P[b[2]]); I.onParam(b[2]); } else I.onAction(k);
  }
  function rec() {
    const sh = [E.sh.gal ? "галлей" : "", E.sh.com ? "commercial" : "", E.essShed ? "ESS SHED" : ""].filter(Boolean).join(", ") || "—";
    X.row([nf(S.t / 60, 1), `${isFl() ? "нислэг" : eng() ? "газар, хөд." : "газар"}${S.fault !== "none" && !S.hid ? " · " + S.fault : ""}`, `${PW_NM[E.a1] || "—"} / ${PW_NM[E.a2] || "—"}`,
      `${E.ess ? (PW_NM[E.ess] || (P.ess ? "AC 2" : "AC 1")) : "—"} / ${E.dce || "—"}`, PW_GEN.slice(0, 3).map((s) => nf(E.ld[s] / PW.kva * 100, 0)).join(" / "), sh, `${nf(E.vb, 1)} / ${nf(E.ib, 0)}`,
      E.ib > 0.5 ? nf(Math.max(0, S.soc - 0.03) * endur(E.ib, E.C), 0) : "∞"]);
  }
  const FLK = PW_FL.map((f) => f[0]);
  const I = {
    title: "Онгоцны цахилгаан хангамж: шин тэжээлийн эрэмбэ, ачаалал хасах, аваарын тохиргоо, батарейн тэсэх хугацаа (ATA 24)",
    goal: "115 В 400 Гц-ийн <b>хуваагдсан шинийн</b> системд (IDG 1, IDG 2, APU GEN, EXT PWR, BTC) эх үүсвэр алдагдахад шин хэрхэн шилжихийг, <b>ачааллын нийлбэр ↔ генераторын кВА</b>-ийг, ачаалал хасах дарааллыг, хоёр генератор алдагдахад <b>аваарын тохиргоо</b> (статик инвертер, батарей, RAT/EMER GEN) ба <b>батарейн тэсэх хугацааг</b> Пейкертийн томьёогоор тооцож загвартай тулгана; далд гэмтлийг шинж тэмдгээр оношилно.",
    kit: ["Нэг шугамын схемийн 3D самбар: шин, контактор (GLC, BTC, EPC, APB, DC TIE), TRU, статик инвертер, RAT", "Дээд самбарын товчлуурууд (GEN, APU, EXT PWR, BAT, BUS TIE, AC ESS FEED, GALLEY, IDG DISC, RAT)", "ELEC синоптик хуудас, ачааллын тэнцлийн хүснэгт", "Хоёр NiCd батарей 24 В (20 элемент), багтаамж ба k нь параметр"],
    theory: "<p><b>Хуваагдсан шинийн систем:</b> генератор бүр өөрийн AC шинийг GLC-ээр тэжээнэ; эх үүсвэрүүдийг хэзээ ч зэрэгцүүлэхгүй (давтамж, фаз тааруулах шаардлагагүй, нэг гэмтэл бүх системд тархахгүй). Эх үүсвэр алдагдахад BPCU нь BTC-г хааж шинийг дараах эрэмбээр тэжээнэ (сургалтын): <b>өөрийн GEN → EXT PWR → APU GEN → эсрэг талын GEN</b>. AC ESS нь хэвийн үед AC 1-ээс, AC ESS FEED (ALTN)-ээр AC 2-оос; хоёр AC шин алдагдвал RAT/EMER GEN эсвэл <b>статик инвертер</b> (батарейгаас, η ≈ 0.85) тэжээнэ.</p>" +
      "<p><b>GCU-ийн хамгаалалт:</b> OVP (> 130 В), UV, OF/UF (400 ± 10 Гц), дифференциал гүйдэл, хэт ачаалал — урвуу хугацааны шинж t = 300·(0.5/(L − 1))² с (L — нэрлэсэн чадлын харьцаа, сургалтын). Салсан GCU-г товчоор нэг удаа reset хийнэ; шалтгаан арилаагүй бол дахин салгана. IDG-ийн тос хэт халвал (FAULT) механик эвдрэлээс сэргийлж <b>IDG DISC</b> — нислэгт дахин холбогдохгүй.</p>" +
      "<p><b>Ачааллын тэнцэл:</b> S_gen = ΣS_AC + S_TRU + S_ESS, S_TRU = I·28 В/(η·cos φ). Нэг генератор хоёр шинийг тэжээх эсвэл S &gt; 90 кВА үед <b>хасах дараалал</b>: 1) галлей, 2) commercial (салоны гэрэл, IFE), аваарын тохиргоонд 3) AC ESS SHED, DC ESS SHED.</p>" +
      "<p><b>Батарей:</b> U = 20·E(SOC) − I·R_дотоод; Пейкертийн хууль t = H·(C/(I·H))^k (H = 1 ц) — их гүйдэлд ашиглах багтаамж буурна. Аваарын үеийн тэсэх хугацааны шаардлагыг 14 CFR/CS 25.1351(d)-ийн зарчмаар онгоцны төрөл бүр тогтооно; энд ≥ 30 мин — <b>сургалтын утга</b>.</p>" +
      "<p class='lab-muted'>Хялбарчлал: хүчдэлийн уналт, шилжилтийн процесс (NBPT), фазын тэнцвэргүй байдал, DC-ийн тусгаарлалтын нарийн логикийг тусгаагүй. Бүх тоо сургалтын.</p>",
    safety: "Газарт EXT PWR залгахын өмнө онгоцны газардуулга, залгуурын бүрэн бүтэн байдал, 115 В 400 Гц фазын дарааллыг шалгана; хүчдэлтэй шин дээр ажиллахдаа Lockout/Tagout — таслуурыг (CB) татаж «ажиллаж байна» хаяг өлгөнө. IDG DISC-ийг зөвхөн хөдөлгүүр ажиллаж байхад, 3 с-ээс удаан дарахгүй (механизм гэмтэнэ — сургалтын). NiCd батарейг хэт цэнэглэвэл дулааны хурдан өсөлт (thermal runaway) үүснэ — температур, цэнэглэх гүйдлийг хянана. Энэ загвар бодит нислэг, засварт ашиглагдахгүй.",
    steps: ["Нислэгийн хэвийн тохиргоо: GEN 1 → AC 1, GEN 2 → AC 2, BTC нээлттэй (эх үүсвэр зэрэгцэхгүй)", "GEN 1-ийг унтрааж/гэмтээж AC BUS 1 нь BTC-ээр APU эсвэл GEN 2-оос тэжээгдэхийг ажиглана", "Нэг генератор хоёр шинийг тэжээхэд галлей хасагдахыг, автомат хасалтгүй үед хэт ачааллаар салахыг шалгана",
      "Хоёр генератор алдагдахад (APU-гүй) аваарын тохиргоо: AC ESS — статик инвертер, DC ESS — батарей", "Батарейн тэсэх хугацааг Пейкертийн томьёогоор таамаглаж «Тэсэх хугацааг шалгах»-аар тулгана", "RAT гаргаж EMER GEN-ээр AC ESS-ийг сэргээнэ", "Далд гэмтлийг шинж тэмдгээр оношилно"],
    params: [
      { k: "sc", n: "Нөхцөл", opts: [["flt", "Нислэг (хоёр хөдөлгүүр ажиллаж байна)"], ["gnd1", "Газар, хөдөлгүүр ажиллаж байна"], ["gnd0", "Газар, хөдөлгүүр зогссон"]], v: "flt" },
      { k: "g1", n: "GEN 1 товч", bool: true, v: true }, { k: "g2", n: "GEN 2 товч", bool: true, v: true },
      { k: "apu", n: "APU MASTER (APU ажиллаж байна)", bool: true, v: false }, { k: "apuG", n: "APU GEN товч", bool: true, v: true }, { k: "ext", n: "EXT PWR товч (газарт)", bool: true, v: true },
      { k: "bat1", n: "BAT 1 товч", bool: true, v: true }, { k: "bat2", n: "BAT 2 товч", bool: true, v: true }, { k: "btc", n: "BUS TIE (AUTO)", bool: true, v: true },
      { k: "ess", n: "AC ESS FEED: ALTN (AC 2-оос)", bool: true, v: false }, { k: "gal", n: "GALLEY / COMMERCIAL товч", bool: true, v: true },
      { k: "ash", n: "Автомат ачаалал хасалт (BPCU логик)", bool: true, v: true },
      { k: "galk", n: "Галлейн ачаалал (хоёр тал)", u: "кВА", min: 0, max: 50, step: 1, v: 24 },
      { k: "cap", n: "Батарей бүрийн багтаамж", u: "А·ц", min: 10, max: 45, step: 1, v: 23 },
      { k: "pk", n: "Пейкертийн илтгэгч k", min: 1, max: 1.3, step: 0.01, v: 1.1 },
      { k: "tp", n: "Таны таамаг: аваарын тэсэх хугацаа", u: "мин", min: 5, max: 90, step: 0.5, v: 30 },
      { k: "flt", n: "Гэмтэл оруулах (ил)", opts: PW_FL, v: "none" },
      { k: "dx", n: "Таны онош (далд гэмтэлд)", opts: PW_FL, v: "none" },
      { k: "tx", n: "Хугацааны хурдасгал", opts: [[1, "×1"], [10, "×10"], [60, "×60"]], v: 10 },
      { k: "ch", n: "График", opts: [["gen", "Эх үүсвэрийн ачаалал, %"], ["bat", "Батарей: U, I, SOC"]], v: "gen" },
    ],
    actions: [{ k: "rec", n: "Төлөв бүртгэх", icon: "rec", pri: true }, { k: "chk", n: "Тэсэх хугацааг шалгах", icon: "check" }, { k: "rat", n: "RAT гаргах (MAN ON)", icon: "zap" },
      { k: "idg1", n: "IDG 1 салгах (DISC)", icon: "x" }, { k: "idg2", n: "IDG 2 салгах (DISC)", icon: "x" }, { k: "idgr", n: "IDG дахин холбох (газарт, хөд. зогссон)", icon: "reset" },
      { k: "rnd", n: "Далд гэмтэл оруулах", icon: "bolt" }, { k: "dxc", n: "Оношийг шалгах", icon: "check" }, { k: "run", n: "Түр зогсоох / үргэлжлүүлэх", icon: "pause" }, { k: "rst", n: "Эхнээс (батарей 100 %)", icon: "reset" }],
    chart: chartFor("gen"),
    cols: ["t, мин", "Нөхцөл", "AC 1 / AC 2", "AC ESS / DC ESS", "GEN 1 / 2 / APU, %", "Хасагдсан", "Бат. U, В / I, А", "Тэсэх, мин"],
    view: { pos: [0.6, 6.4, 13.4], target: [0.4, 2.6, -0.6] },
    reset() { init(false); run = 1; renderUI(); X.result(null); vis(); drawBoard(); drawPanel(); screen(); },
    onParam(k) {
      if (!S) return;
      if (k === "g1" || k === "g2" || k === "apuG") { const s = k === "apuG" ? "apu" : k; if (!P[k] && S.trip[s]) { S.trip[s] = 0; S.ov[s] = 0; S.f2t = 0; X.note(`${PW_NM[s]}: GCU reset — дахин асаахад шалтгаан арилаагүй бол дахин салгана`); } }
      if (k === "apu" && !P.apu) { S.trip.apu = 0; S.ov.apu = 0; }
      if (k === "sc" && P.sc !== "flt") { S.rat = 0; S.ratT = 0; }
      if (k === "flt") { S.fault = optIn(P.flt, PW_FL, "none"); S.hid = 0; S.idgT = 105; S.idgBad = 0; S.f2 = 400; S.trip.g1 = S.trip.g2 = S.trip.apu = 0; }
      if (k === "ch") { X.chartCfg(chartFor(P.ch)); }
      if (k === "bat1" || k === "bat2") { if (S.dead && (P.bat1 || P.bat2) && E.dcb && E.dcb !== "BAT") S.dead = 0; }
      solve(); batt(); sigB = sigP = "";
    },
    onAction(k) {
      if (!S) return;
      if (k === "rec") { rec(); if (isFl() && E.a1 === "g1" && E.a2 === "g2") X.step(0); }
      else if (k === "chk") {
        const Ip = iEm(), C = 2 * capA(), tp = endur(Ip, C), g = numIn(P.tp, 1, 200, 30), ref = Number.isFinite(S.tEnd) ? S.tEnd : tp, ok = Math.abs(g - ref) <= 0.12 * ref;
        X.result(`<b>Тэсэх хугацааны таамаг ${nf(g, 1)} мин</b> — ${ok ? "<b>зөв</b> (±12 %)" : "<b>зөрүүтэй</b>"}. Аваарын ачаалал: HOT BAT ${PW_DC.hot} А + DC BAT ${PW_DC.dcb} А + DC ESS (SHED-гүй) ${PW_DC.dce - PW_DC.dceS} А + инвертер ${nf((PW.ess - PW.essS) * 1000, 0)} ВА/(0.85·24 В) = ${nf((PW.ess - PW.essS) * 1000 / (PW.ein * 24), 1)} А ⇒ I ≈ <b>${nf(Ip, 1)} А</b>. ` +
          `C = 2×${nf(capA(), 0)} = ${nf(C, 0)} А·ц, k = ${nf(pkK(), 2)}: t = C/I·(C/I)^(k−1) = <b>${nf(tp, 1)} мин</b> (энгийн C/I = ${nf(C / Ip * 60, 1)} мин).${Number.isFinite(S.tEnd) ? ` Загвар (хүчдэл унах, 20 В тасалгаатай): ${nf(S.tEnd, 1)} мин.` : " Загварт шалгахын тулд хоёр GEN-ийг унтрааж APU-гүй нисээд ×60 хурдасгал хэрэглэ."}`);
        X.row([nf(S.t / 60, 1), "Таамаг шалгав", "—", "—", "—", `k = ${nf(pkK(), 2)}`, `I ${nf(Ip, 0)} А`, `${nf(g, 1)} ↔ ${nf(ref, 1)}`]); if (ok) X.step(4);
      }
      else if (k === "rat") { if (!isFl()) { X.note("RAT зөвхөн нислэгт гарна (агаарын урсгал шаардлагатай)", true); return; } if (!S.rat) { S.rat = 1; S.ratT = 0; X.note("RAT гарлаа — EMER GEN ~6 с-д хүчдэл өгнө; RAT нислэгт буцааж хураагдахгүй"); } }
      else if (k === "idg1" || k === "idg2") { if (!eng()) { X.note("Хөдөлгүүр зогссон үед IDG салгахгүй", true); return; } const s = k === "idg1" ? "disc1" : "disc2"; if (!S[s]) { S[s] = 1; X.note(`${k.toUpperCase()} салгагдлаа — GEN ${k[3]} энэ нислэгт ашиглагдахгүй`); if (k === "idg1" && S.fault === "idg1" && !S.idgBad) X.result("<b>IDG 1 цагт нь салгав:</b> тосны температур 185 °C-ээс дээш гарсан үед салгаснаар IDG-ийн механик эвдрэлээс сэргийлэв (газарт тосыг шалгаж, IDG-г дахин холбоно)."); } }
      else if (k === "idgr") { if (P.sc !== "gnd0") { X.note("IDG-г зөвхөн газарт, хөдөлгүүр зогссон үед гараар дахин холбоно", true); return; } S.disc1 = S.disc2 = 0; S.idgBad = 0; S.idgT = 105; S.trip.g1 = S.trip.g2 = 0; X.note("IDG 1, 2 дахин холбогдов"); }
      else if (k === "rnd") { const ks = FLK.slice(1); S.fault = ks[Math.floor(r() * ks.length) % ks.length]; S.hid = 1; S.idgT = 105; S.idgBad = 0; S.f2 = 400; S.trip.g1 = S.trip.g2 = S.trip.apu = 0; X.setParam("flt", "none"); X.note("Далд гэмтэл орлоо — нөхцөл, товчлуурыг өөрчилж шинж тэмдгийг ажигла (зарим гэмтэл тодорхой тохиргоонд л илэрнэ)"); }
      else if (k === "dxc") {
        if (!S.hid) { X.note("Эхлээд «Далд гэмтэл оруулах»", true); return; }
        const ok = optIn(P.dx, PW_FL, "none") === S.fault, nm = PW_FL.find((f) => f[0] === S.fault)[1];
        X.result(ok ? `<b>Онош зөв:</b> ${esc(nm)}.` : `<b>Онош буруу.</b> Шинж тэмдгийг дахин ажигла: GEN/APU-ийн FAULT гэрэл, давтамж, IDG-ийн тос, DC BUS 1-ийн тэжээл (TRU), GEN 2-ийг унтраахад AC 2 BTC-ээр тэжээгдэх эсэх.`);
        X.row([nf(S.t / 60, 1), "Онош", "—", "—", "—", esc(PW_FL.find((f) => f[0] === optIn(P.dx, PW_FL, "none"))[1]), "—", ok ? "зөв" : "буруу"]); if (ok) { X.step(6); S.hid = 0; }
      }
      else if (k === "run") { run = run ? 0 : 1; X.act("run", { on: !run }); }
      else if (k === "rst") { init(true); run = 1; X.result(null); }
      solve(); batt(); sigB = sigP = "";
    },
    tick(dt, t) {
      if (!S) return; dt = Math.min(0.05, dt);
      if (run) { S.acc += dt * tx(); let n = 0; while (S.acc >= 0.5 && n < 240) { S.acc -= 0.5; step(0.5); n++; } if (S.acc > 2) S.acc = 0; }
      prop.rotation.z = S.rat ? t * 14 : 0;
      if (gB(dt)) { const s = sig(); if (s !== sigB) { sigB = s; vis(); drawBoard(); } const p = PW_PB.map((b) => legend(b[0]).join("")).join("|"); if (p !== sigP) { sigP = p; drawPanel(); } }
      if (gS(dt)) screen(); if (gUI(dt)) liveUI();
    },
    read() {
      if (!S) return [];
      return [["AC 1 / AC 2", `${PW_NM[E.a1] || "—"} / ${PW_NM[E.a2] || "—"}`], ["AC ESS", E.ess === "inv" ? "STAT INV" : E.ess === "rat" ? "EMER GEN" : E.ess ? (P.ess ? "AC 2" : "AC 1") : "—"], ["DC ESS", E.dce || "—"],
        ["GEN 1 / GEN 2", `${nf(E.ld.g1, 1)} / ${nf(E.ld.g2, 1)}`, "кВА"], ["APU / EXT", `${nf(E.ld.apu, 1)} / ${nf(E.ld.ext, 1)}`, "кВА"], ["Батарей U / I", `${nf(E.vb, 1)} В / ${nf(E.ib, 0)} А`],
        ["SOC", nf(S.soc * 100, 1), "%"], ["IDG 1 тосны T", nf(S.idgT, 0), "°C"], ["Аваарын хугацаа (тооцоо)", nf(endur(iEm(), 2 * capA()), 1), "мин"]];
    },
    busy: () => !!(S && run),
    snap: () => S ? { seed, t: S.t, soc: S.soc, trip: S.trip, disc1: S.disc1, disc2: S.disc2, idgT: S.idgT, idgBad: S.idgBad, rat: S.rat, ratT: S.ratT, fault: S.fault, hid: S.hid, dead: S.dead, tEm0: S.tEm0, tEnd: S.tEnd } : { seed },
    load(s) {
      if (!s || !S) return;
      const sd = seedIn(s.seed, seed); if (sd !== seed) { seed = sd; r = rng(seed); }
      S.t = numIn(s.t, 0, 1e7, S.t); S.soc = numIn(s.soc, 0, 1, S.soc); S.idgT = numIn(s.idgT, 0, 400, 105); S.ratT = numIn(s.ratT, 0, 1e7, 0); S.tEm0 = numIn(s.tEm0, -1, 1e7, -1); S.tEnd = Number.isFinite(+s.tEnd) ? clamp(+s.tEnd, 0, 1e5) : NaN;
      const tr = s.trip && typeof s.trip === "object" ? s.trip : {}; for (const g of ["g1", "g2", "apu"]) S.trip[g] = tr[g] ? 1 : 0;
      S.disc1 = s.disc1 ? 1 : 0; S.disc2 = s.disc2 ? 1 : 0; S.idgBad = s.idgBad ? 1 : 0; S.rat = s.rat ? 1 : 0; S.dead = s.dead ? 1 : 0; S.hid = s.hid ? 1 : 0;
      S.fault = optIn(s.fault, PW_FL, "none"); solve(); batt(); sigB = sigP = "";
    },
    dispose() { zm.dispose(); },
  };
  return I;
};

/* ======================= instr — Пито-статик систем, ADC ба нөөц багаж, гироскоп ======================= */
const A0 = 340.294, RAIR = 287.053, FPM = 0.00508, VSI_TAU = 6, VMO = 340;
const isaT = (h) => h <= 11000 ? 288.15 - 0.0065 * h : 216.65;
const isaP = (h) => h <= 11000 ? 101325 * Math.max(1e-6, 1 - 2.25577e-5 * h) ** 5.25588 : 22632.06 * Math.exp(-1.576883e-4 * (h - 11000));
const hOfP = (p) => { p = Math.max(100, p); return p >= 22632.06 ? (1 - (p / 101325) ** 0.190263) / 2.25577e-5 : 11000 - Math.log(p / 22632.06) / 1.576883e-4; };
const qcOfCas = (v) => 101325 * ((1 + 0.2 * (v / A0) ** 2) ** 3.5 - 1);
const casOfQc = (q) => A0 * Math.sqrt(Math.max(0, 5 * ((Math.max(0, q) / 101325 + 1) ** (2 / 7) - 1)));
const machOf = (q, p) => Math.sqrt(Math.max(0, 5 * ((Math.max(0, q) / Math.max(1, p) + 1) ** (2 / 7) - 1)));
const qcOfMach = (m, p) => p * ((1 + 0.2 * m * m) ** 3.5 - 1);
// crossover өндөр: тогтмол CAS-ын Мах = M болох даралтын өндөр (м), хоёртын хайлт
function xover(vc, m) { let lo = 0, hi = 15000; if (machOf(qcOfCas(vc), isaP(0)) >= m) return 0; if (machOf(qcOfCas(vc), isaP(hi)) < m) return NaN; for (let i = 0; i < 50; i++) { const h = (lo + hi) / 2; if (machOf(qcOfCas(vc), isaP(h)) < m) lo = h; else hi = h; } return (lo + hi) / 2; }
const IN_PB = [["ok", "Хэвийн"], ["in", "Оролт бөглөрсөн, ус зайлуулах нүх нээлттэй"], ["ind", "Оролт ба ус зайлуулах нүх бөглөрсөн"]];
const IN_SB = [["ok", "Хэвийн"], ["bl", "Статик нүх бөглөрсөн"]];
const IN_DX = [["none", "—"], ["0:in", "Үндсэн: Пито оролт бөглөрсөн (ус зайлуулах нээлттэй)"], ["0:ind", "Үндсэн: Пито оролт + ус зайлуулах бөглөрсөн"], ["0:bl", "Үндсэн: статик нүх бөглөрсөн"],
  ["1:in", "Нөөц: Пито оролт бөглөрсөн (ус зайлуулах нээлттэй)"], ["1:ind", "Нөөц: Пито оролт + ус зайлуулах бөглөрсөн"], ["1:bl", "Нөөц: статик нүх бөглөрсөн"]];
const vsiAng = (v) => { const a = Math.abs(v), f = a <= 1000 ? 0.45 * a / 1000 : a <= 2000 ? 0.45 + 0.25 * (a - 1000) / 1000 : Math.min(1, 0.7 + 0.3 * (a - 2000) / 4000); return (-90 + Math.sign(v) * f * 170) * D2R; };
M.instr = (X) => {
  const P = X.p, ust = { box: null, k: {} }, low = isLow();
  let seed = newSeed(), r = rng(seed), S = null, run = 1;
  const gV = gate(10), gD = gate(5), gUI = gate(3);
  const LN = [0, 1].map(() => ({ pt: 0, ps: 0, pc: 0, vsF: 0, vsi: 0, vsiPrev: 0, dVs: 0, pm: "ok", sm: "ok" }));
  const RD = { ias: [0, 0], alt: [0, 0], vs: [0, 0], vsT: 0, M: 0, M0: 0, tas: 0, tas0: 0, sat: 0, tat: 0, hq: 0, htrue: 0, tr: 0, iasP: 0 };
  const tx = () => numIn(P.tx, 1, 20, 5), dT = () => numIn(P.dT, -40, 40, 0);
  /* ---- 3D: их биеийн хэсэг, Пито, статик нүх ---- */
  const skin = new T.Mesh(new T.CylinderGeometry(2.4, 2.4, 4.6, 40, 1, true, -0.62, 1.24), own(X, "#cbd5e1", { m: 0.6, r: 0.35, side: 1 }));
  skin.rotation.z = Math.PI / 2; skin.position.set(-5.4, 2.4, -2.8); X.g.add(skin);
  X.tag(skin, "Их биеийн хамрын хэсгийн бүрээс (сургалтын макет): дээр — үндсэн Пито ба статик (ADC 1), доор — нөөц Пито ба статик (механик багаж)");
  X.add(X.box(0.3, 1.0, 0.3, "#475569"), -5.4, 0, -1.2);
  const zs = (y) => -2.8 + Math.sqrt(Math.max(0, 5.76 - (y - 2.4) ** 2));
  const plugM = X.mat("#dc2626", { e: "#7f1d1d", ei: 0.6 }), iceM = own(X, "#e0f2fe", { op: 0.75, r: 0.2 });
  const PROBE = [3.1, 1.75].map((y, j) => {
    const g = new T.Group(), z0 = zs(y); X.add(g, -6.0, y, z0);
    g.add(at(X.box(0.14, 0.12, 0.55, "#9ca3af", { m: 0.7, r: 0.3 }), 0, -0.06, 0.27));
    const tb = X.cyl(0.05, 0.05, 1.1, "#d1d5db", { m: 0.8, r: 0.25, seg: 16 }); tb.rotation.z = Math.PI / 2; tb.position.set(0.25, 0, 0.55); g.add(tb);
    X.tag(tb, j ? "Нөөц Пито хоолой: бүрэн даралт p_t → механик ASI" : "Пито хоолой 1 (халаалттай): бүрэн даралт p_t = p_s + q_c → ADC 1");
    const dr = X.sphere(0.03, "#0f172a", { seg: 8 }); dr.position.set(-0.5, -0.05, 0.55); g.add(dr); X.tag(dr, "Ус зайлуулах нүх (drain): конденсат, усыг гадагшлуулна");
    const tp = X.sphere(0.075, plugM, { seg: 10 }); tp.position.set(-0.88, 0, 0.55); g.add(tp); X.tag(tp, "Бөглөрөл: Пито оролт (шавж, мөс, бүрээс)");
    const dp = X.sphere(0.05, plugM, { seg: 8 }); dp.position.set(-0.5, -0.07, 0.55); g.add(dp); X.tag(dp, "Бөглөрөл: ус зайлуулах нүх");
    const ic = new T.Mesh(new T.ConeGeometry(0.11, 0.32, 14), iceM); ic.rotation.z = Math.PI / 2; ic.position.set(-0.95, 0, 0.55); g.add(ic); X.tag(ic, "Мөс: халаалтгүй үед Пито-гийн оролтод хуримтлагдана");
    const sp = X.cyl(0.1, 0.1, 0.02, "#64748b", { m: 0.6 }); sp.rotation.x = Math.PI / 2; X.add(sp, -4.4, y, zs(y) - 0.005); X.tag(sp, j ? "Нөөц статик нүх (хоёр талдаа — хажуугийн гулсалтыг дунджилна)" : "Статик нүх 1: статик даралт p_s → ADC 1");
    const spl = X.cyl(0.12, 0.12, 0.03, plugM); spl.rotation.x = Math.PI / 2; X.add(spl, -4.4, y, zs(y) + 0.01); X.tag(spl, "Бөглөрөл: статик нүх (будаг, тууз, мөс)");
    return { tp, dp, ic, spl };
  });
  X.label("Үндсэн: Пито 1, статик 1 → ADC 1", [-5.2, 3.75, -0.2]); X.label("Нөөц: Пито, статик → механик багаж", [-5.2, 1.0, -0.2]);
  const pM = X.mat("#16a34a", { r: 0.5 }), sM = X.mat("#2563eb", { r: 0.5 });
  [3.1, 1.75].forEach((y, j) => {
    X.g.add(X.tube([[-6.0, y, zs(y) + 0.02], [-5.1, y - 0.25, -0.25], [-3.2, y + 0.35, -1.3], [-2.0, 4.6 - j * 0.6, -2.5]], 0.035, pM));
    X.g.add(X.tube([[-4.4, y, zs(y) + 0.02], [-3.7, y - 0.3, -0.7], [-2.7, y + 0.2, -1.8], [-2.0, 4.3 - j * 0.6, -2.5]], 0.035, sM));
  });
  /* ---- багажийн самбар ---- */
  X.add(X.box(9.7, 4.95, 0.2, "#1f2937", { r: 0.6 }), 2.9, 0.7, -2.85);
  const mkLbl = (s, x, y, w = 2.2) => { const t = X.text(s, { w, size: 44, color: "#e2e8f0" }); t.position.set(x, y, -2.73); X.g.add(t); };
  const asi = dial(X, 0.95), alt = dial(X, 0.95), vsiD = dial(X, 0.95), dg = dial(X, 0.85, { needle: false });
  X.add(asi.g, -0.4, 4.3, -2.97); X.add(alt.g, 1.9, 4.3, -2.97); X.add(vsiD.g, 4.2, 4.3, -2.97); X.add(dg.g, -0.4, 2.15, -2.97);
  mkLbl("Нөөц ASI", -0.4, 5.45, 1.5); mkLbl("Нөөц альтиметр", 1.9, 5.45, 2.0); mkLbl("VSI / IVSI", 4.2, 5.45, 1.4); mkLbl("DG (чиглэлийн гиро)", -0.4, 1.0, 2.2);
  X.tag(asi.face, "Хурд заагч (ASI): капсулд p_t, хайрцагт p_s ⇒ q_c-ээр CAS-ын хуваарьтай (kt)");
  X.tag(alt.face, "Мэдрэмтгий альтиметр: вакуум анероид капсул; заалт = H(p_s) − H(QNH), 1 эргэлт = 1000 фут");
  X.tag(vsiD.face, "Босоо хурд заагч: капсулд p_s, хайрцагт калибрласан нүхээр хоцорсон p_c ⇒ (p_c − p_s) ∝ dh/dt (фут/мин)");
  X.tag(dg.face, "Чиглэлийн гироскоп (DG): огторгуйд тогтмол тэнхлэгтэй — Дэлхийн эргэлт, тэнхлэгийн үрэлтээс илэрхий шилжинэ");
  const lub = X.box(0.05, 0.22, 0.02, X.mat("#f97316", { e: "#f97316", ei: 0.5 })); lub.position.set(0, 0.62, 0.26); dg.g.add(lub);
  const pfd = X.screen(2.4, 2.9, { px: 480, bg: "#0a1220" }); pfd.mesh.position.set(6.4, 3.3, -2.73); X.g.add(pfd.mesh); mkLbl("ADC 1 → PFD", 6.4, 5.0, 1.6);
  X.tag(pfd.mesh, "PFD (сургалтын): ADC 1-ийн CAS, Мах, TAS, SAT/TAT, баро өндөр, босоо хурд; нөөц багажтай зөрвөл IAS/ALT DISAGREE");
  const stat = X.screen(3.6, 1.2, { px: 600, bg: "#06140d" }); stat.mesh.position.set(2.9, 1.75, -2.73); X.g.add(stat.mesh); X.tag(stat.mesh, "Жинхэнэ утгын самбар (багшийн): ISA, даралт, Мах, TAS, жинхэнэ өндөр");
  /* ---- капсулын зүсэлт ---- */
  const cut = new T.Group(); X.add(cut, 1.2, 0, 1.6); cut.add(X.box(4.9, 0.1, 1.3, "#334155", { m: 0.4 }));
  const gl = X.box(4.9, 1.7, 1.3, X.glass()); gl.position.y = 0.1; gl.renderOrder = 2; cut.add(gl);
  const corr = []; for (let k = 0; k <= 12; k++) corr.push([0.4 + 0.045 * Math.cos(k * Math.PI / 2), k / 12 * 0.26]);
  const cpts = [[0.001, 0], [0.4, 0], ...corr, [0.4, 0.26], [0.001, 0.26]];
  const CAP = ["ASI: капсулд p_t, хайрцагт p_s — q_c-ээр тэлнэ", "Альтиметр: вакуум анероид — p_s буурахад тэлнэ", "VSI: капсулд p_s, хайрцаг калибрласан нүхээр — авиралтад агшина"].map((nm, i) => {
    const x = -1.6 + 1.6 * i, cg = new T.Group(); cg.position.set(x, 0.1, 0); cut.add(cg);
    cg.add(X.cyl(0.05, 0.05, 0.42, "#94a3b8", { m: 0.7 }));
    const cap = X.lathe(cpts, i === 1 ? "#d6b25e" : "#c08457", { m: 0.75, r: 0.3 }); cap.position.y = 0.42; cg.add(cap); X.tag(cap, nm);
    const rod = X.cyl(0.03, 0.03, 0.55, "#e5e7eb", { m: 0.8 }); cg.add(rod);
    const t = X.text(["ASI", "ALT", "VSI"][i], { w: 0.5, size: 48, color: "#f8fafc" }); t.position.set(0, 0.05, 0.66); cg.add(t);
    return { cap, rod };
  });
  /* ---- гироскоп ---- */
  const gy = new T.Group(); X.add(gy, 5.7, 0, 1.6); gy.add(X.rbox(1.7, 0.2, 1.3, 0.05, "#334155", { r: 0.5 })); gy.add(at(X.cyl(0.06, 0.06, 0.45, "#94a3b8", { m: 0.7 }), 0, 0.2, 0));
  const og = new T.Group(); og.position.y = 1.25; gy.add(og);
  og.add(new T.Mesh(new T.TorusGeometry(0.6, 0.035, 8, 48), X.mat("#cbd5e1", { m: 0.8, r: 0.25 })));
  const ig = new T.Mesh(new T.TorusGeometry(0.5, 0.03, 8, 40), X.mat("#f59e0b", { m: 0.6, r: 0.3 })); ig.rotation.x = Math.PI / 2; og.add(ig);
  const rot = new T.Group(); rot.rotation.z = Math.PI / 2; og.add(rot);
  const rd_ = X.cyl(0.38, 0.38, 0.1, "#64748b", { m: 0.8, r: 0.3, seg: 32 }); rd_.position.y = -0.05; rot.add(rd_); rot.add(at(X.box(0.06, 0.11, 0.7, "#f8fafc"), 0, -0.055, 0));
  X.tag(rd_, "DG-ийн ротор: I ≈ 1.35·10⁻⁴ кг·м², 24 000 эрг/мин ⇒ H = I·ω ≈ 0.34 кг·м²/с (сургалтын); прецесс Ω = M/H");
  X.label("Гадна гимбал: шилжилт ×20 томруулсан", [5.7, 2.15, 1.6]);
  /* ---- агаарын урсгал (Points) ---- */
  const NP = low ? 120 : 320, fp = new Float32Array(NP * 3), fgeo = new T.BufferGeometry(); fgeo.setAttribute("position", new T.BufferAttribute(fp, 3));
  const fpm = new T.PointsMaterial({ color: X.col("#e0f2fe"), size: 0.06, transparent: true, opacity: 0.75, depthWrite: false }), fpts = new T.Points(fgeo, fpm); fpts.frustumCulled = false; X.g.add(fpts);
  { const q = rng(4242); for (let i = 0; i < NP; i++) { fp[i * 3] = -7.8 + 4.6 * q(); fp[i * 3 + 1] = 1.1 + 2.9 * q(); fp[i * 3 + 2] = -0.15 + 1.1 * q(); } }
  /* ---- багажийн нүүр (статик хэсгийг нэг удаа) ---- */
  const [asiB, ab] = canvas(512, 512), [altB, lb] = canvas(512, 512);
  const asiA = (v) => (20 + clamp(v, 0, 400) / 400 * 320) * D2R;
  (() => {
    const c = ab; c.fillStyle = "#0b0f14"; c.fillRect(0, 0, 512, 512);
    arc(c, 512, asiA(120), asiA(300), "#22c55e", 14, 0.43); arc(c, 512, asiA(300), asiA(VMO), "#f59e0b", 14, 0.43); arc(c, 512, asiA(VMO) - 0.01, asiA(VMO) + 0.02, "#dc2626", 30, 0.43);
    scale(c, 512, asiA(0), asiA(400), 0, 400, 10, (v) => String(v), { every: 4, fs: 32 });
    txt(c, "IAS", 256, 330, { f: F(30, 800), c: "#e5e7eb", a: "center" }); txt(c, "KNOTS", 256, 366, { f: F(24, 700), c: "#94a3b8", a: "center" });
    asi.c.drawImage(asiB, 0, 0); asi.up();
    const d = lb; d.fillStyle = "#0b0f14"; d.fillRect(0, 0, 512, 512);
    scale(d, 512, 0, TAU * 0.999, 0, 1000, 20, (v) => String(Math.round(v / 100) % 10), { every: 5, fs: 40 });
    txt(d, "ALT", 256, 150, { f: F(26, 800), c: "#e5e7eb", a: "center" });
    const v = vsiD.c; v.fillStyle = "#0b0f14"; v.fillRect(0, 0, 512, 512);
    for (const s of [-1, 1]) for (const [val, lab] of [[0, "0"], [500, ".5"], [1000, "1"], [1500, "1.5"], [2000, "2"], [3000, ""], [4000, "4"], [5000, ""], [6000, "6"]]) {
      const a = vsiAng(s * val) + Math.PI / 2, big = lab !== "", sn = Math.sin(a), k = -Math.cos(a); v.strokeStyle = "#e5e7eb"; v.lineWidth = big ? 5 : 3;
      v.beginPath(); v.moveTo(256 + sn * 236, 256 + k * 236); v.lineTo(256 + sn * (big ? 200 : 214), 256 + k * (big ? 200 : 214)); v.stroke();
      if (big && !(s < 0 && val === 0)) txt(v, lab, 256 + sn * 170, 256 + k * 170, { f: F(34, 800), c: "#f8fafc", a: "center" });
    }
    txt(v, "UP", 150, 200, { f: F(26, 800), c: "#94a3b8", a: "center" }); txt(v, "DN", 150, 316, { f: F(26, 800), c: "#94a3b8", a: "center" }); txt(v, "×1000 фут/мин", 300, 256, { f: F(22, 700), c: "#94a3b8", a: "center" }); vsiD.up();
    const g = dg.c; g.fillStyle = "#0b0f14"; g.fillRect(0, 0, 512, 512);
    for (let h = 0; h < 360; h += 5) { const a = h * D2R, big = h % 30 === 0, sn = Math.sin(a), k = -Math.cos(a); g.strokeStyle = "#e5e7eb"; g.lineWidth = big ? 5 : 2.5; g.beginPath(); g.moveTo(256 + sn * 236, 256 + k * 236); g.lineTo(256 + sn * (big ? 200 : (h % 10 ? 222 : 212)), 256 + k * (big ? 200 : (h % 10 ? 222 : 212))); g.stroke();
      if (big) { g.save(); g.translate(256 + sn * 168, 256 + k * 168); g.rotate(a); txt(g, ({ 0: "N", 90: "E", 180: "S", 270: "W" })[h] || String(h / 10), 0, 0, { f: F(38, 800), c: h % 90 ? "#f8fafc" : "#fbbf24", a: "center" }); g.restore(); } }
    g.strokeStyle = "#f97316"; g.lineWidth = 6; g.beginPath(); g.moveTo(256, 300); g.lineTo(256, 210); g.moveTo(206, 262); g.lineTo(306, 262); g.moveTo(236, 300); g.lineTo(276, 300); g.stroke(); dg.up();
  })();
  /* ---- загвар ---- */
  function modes(j) {
    const l = LN[j], on = P.sys === "b" || String(P.sys) === String(j);
    l.pm = on ? optIn(P.pb, IN_PB, "ok") : "ok"; l.sm = on ? optIn(P.sb, IN_SB, "ok") : "ok";
    if (S.hf && S.hf.j === j) { if (S.hf.k === "bl") l.sm = "bl"; else if (l.pm !== "ind") l.pm = S.hf.k; }
    if (S.ice >= 2) l.pm = "ind"; else if (S.ice >= 1 && l.pm === "ok") l.pm = "in";
  }
  function init(fresh) {
    if (fresh) seed = newSeed(); r = rng(seed);
    const h = numIn(P.alt, 0, 41000, 10000) * FT, ps = isaP(h), vc = numIn(P.cas, 60, 360, 250) * KT, pt = ps + qcOfCas(vc);
    S = { t: 0, hp: h, vc, vs: 0, ice: 0, dg: 0, dgT: 0, dgb: 0.8 * r.g(), hf: null, acc: 0, tPl: -1e9, lv: null, lagM: NaN, nRec: 0, iasD: 0, iasP: vc / KT };
    for (const l of LN) { l.pt = pt; l.ps = ps; l.pc = ps; l.vsF = 0; l.vsi = 0; l.vsiPrev = 0; l.dVs = 0; }
    X.plotClear(); readouts();
  }
  // DG-ийн шилжилтийн хурд, °/ц: Дэлхийн эргэлт −15.04·sin φ (Хойд хагаст заалт буурна), өргөргийн самар, үрэлтийн прецесс M/H, seed-тэй хазайлт
  const H_GYRO = 1.35e-4 * 24000 * TAU / 60;
  const dgRate = () => -15.041 * Math.sin(numIn(P.lat, -90, 90, 48) * D2R) + (P.nut ? 15.041 * Math.sin(45 * D2R) : 0) + numIn(P.trq, 0, 100, 8) * 1e-6 / H_GYRO * R2D * 3600 + S.dgb;
  function step(dt) {
    S.t += dt;
    const hT = numIn(P.alt, 0, 41000, 10000) * FT, vsMax = numIn(P.vs, 300, 6000, 2000) * FPM, dh = hT - S.hp, cmd = Math.sign(dh) * Math.min(vsMax, Math.abs(dh) * 0.3);
    S.vs += (cmd - S.vs) * (1 - Math.exp(-dt / 2.5)); S.hp = clamp(S.hp + S.vs * dt, -300, 13500);
    const ps = isaP(S.hp), casT = numIn(P.cas, 60, 360, 250) * KT, vcT = P.spd === "sch" ? Math.min(casT, casOfQc(qcOfMach(numIn(P.mach, 0.3, 0.9, 0.78), ps))) : casT;
    S.vc = clamp(S.vc + clamp((vcT - S.vc) * 0.25, -1.0 * KT, 1.5 * KT) * dt, 0, 200);
    if (P.ice && !P.heat) S.ice = Math.min(2, S.ice + dt / 45); else S.ice = Math.max(0, S.ice - dt / (P.heat ? 8 : 300));
    const qc = qcOfCas(S.vc), pt = ps + qc;
    for (let j = 0; j < 2; j++) {
      const l = LN[j]; modes(j);
      const kp = l.pm === "ok" ? 1 - Math.exp(-dt / 0.15) : l.pm === "in" ? 1 - Math.exp(-dt / 4) : 0;
      l.pt += ((l.pm === "in" ? ps : pt) - l.pt) * kp;
      const as = j === 1 && P.asx, ks = as || l.sm === "ok" ? 1 - Math.exp(-dt / 0.25) : 0, psPrev = l.ps;
      l.ps += ((as ? ps - 0.015 * qc : ps) - l.ps) * ks;
      const rho = l.ps / (RAIR * isaT(hOfP(l.ps)));
      l.vsF += (-(l.ps - psPrev) / dt / (rho * G0) - l.vsF) * (1 - Math.exp(-dt / 1.0));
      l.pc += (l.ps - l.pc) * (1 - Math.exp(-dt / VSI_TAU));
      const v = (l.pc - l.ps) / (VSI_TAU * rho * G0);
      l.dVs += ((v - l.vsiPrev) / dt - l.dVs) * (1 - Math.exp(-dt / 0.6)); l.vsiPrev = v; l.vsi = v;
      for (const k of ["pt", "ps", "pc", "vsF", "vsi", "dVs"]) if (!Number.isFinite(l[k])) l[k] = k === "pt" ? pt : k === "ps" || k === "pc" ? ps : 0;
    }
    { const i0 = casOfQc(LN[0].pt - LN[0].ps) / KT; S.iasD += ((i0 - S.iasP) / dt - S.iasD) * (1 - Math.exp(-dt / 1.0)); S.iasP = i0; if (!Number.isFinite(S.iasD)) S.iasD = 0; }
    S.dg += dgRate() * dt / 3600; S.dgT += dt;
    // VSI-ийн хоцрогдол: жинхэнэ ба заасан VS 37 %-иар унах мөчүүдийн зөрүү ≈ τ
    const vsi = vsiNow();
    if (Math.abs(S.vs) > 2.5 && Math.abs(vsi) > 2.0) S.lv = { vt0: S.vs, vi0: vsi, tT: NaN, tI: NaN };
    else if (S.lv) {
      if (!Number.isFinite(S.lv.tT) && Math.abs(S.vs) < 0.368 * Math.abs(S.lv.vt0)) S.lv.tT = S.t;
      if (!Number.isFinite(S.lv.tI) && Math.abs(vsi) < 0.368 * Math.abs(S.lv.vi0)) S.lv.tI = S.t;
      if (Number.isFinite(S.lv.tT) && Number.isFinite(S.lv.tI)) { S.lagM = S.lv.tI - S.lv.tT; S.lv = null; lagRes(); }
    }
    if (S.t - S.tPl >= 0.5 * tx()) { S.tPl = S.t; readouts(); plotNow(); }
  }
  const vsiNow = () => P.vsi === "ivsi" ? LN[1].vsi + VSI_TAU * LN[1].dVs : LN[1].vsi;
  function lagRes() {
    X.result(`<b>Босоо хурдны заалтын хоцрогдол:</b> тэгшлэхэд ${P.vsi === "ivsi" ? "IVSI" : "VSI"}-ийн заалт жинхэнэ VS-ээс <b>${nf(S.lagM, 1)} с</b> хоцорч 37 %-д хүрэв. Капсул–калибрласан нүхний загвар: p_c-ийн хоцрогдол τ = ${VSI_TAU} с (сургалтын) — тогтвортой авиралтад (p_c − p_s) = τ·ρ·g·ḣ. ${P.vsi === "ivsi" ? "IVSI-ийн хурдатгалын поршин эхний мөчид даралтын ялгааг урьдчилан үүсгэж хоцрогдлыг бараг арилгана." : "IVSI-г сонгоод дахин хэмжиж харьцуул."}`);
    X.row([nf(S.t / 60, 2), `${P.vsi === "ivsi" ? "IVSI" : "VSI"} хоцрогдол`, nf(S.hp / FT, 0), "—", "—", "—", "—", `Δt = ${nf(S.lagM, 1)} с`]); X.step(3);
  }
  function readouts() {
    const Qs = P.std ? 101325 : numIn(P.qs, 900, 1100, 1013) * 100, Qa = numIn(P.qa, 900, 1100, 1013) * 100, ps = isaP(S.hp), qc = qcOfCas(S.vc), T_ = isaT(S.hp) + dT();
    for (let j = 0; j < 2; j++) { const l = LN[j]; RD.ias[j] = casOfQc(l.pt - l.ps) / KT; RD.alt[j] = (hOfP(l.ps) - hOfP(Qs)) / FT; }
    RD.vs[0] = LN[0].vsF / FPM; RD.vs[1] = vsiNow() / FPM; RD.vsT = S.vs / FPM;
    const a = Math.sqrt(1.4 * RAIR * Math.max(150, T_)); RD.M = machOf(qc, ps); RD.M0 = machOf(LN[0].pt - LN[0].ps, LN[0].ps);
    RD.tas = RD.M * a / KT; RD.tas0 = RD.M0 * a / KT; RD.sat = T_ - 273.15; RD.tat = T_ * (1 + 0.2 * 0.98 * RD.M0 * RD.M0) - 273.15;
    RD.hq = (hOfP(ps) - hOfP(Qa)) / FT; RD.htrue = RD.hq * (1 + dT() / (288.15 - 0.00325 * RD.hq * FT));
    RD.tr = fin(S.iasD * 10, 0);
  }
  function chartFor(k) {
    if (k === "alt") return { x: "t, мин", y: "Өндөр, фут", type: "line", series: [{ n: "Даралтын өндөр (жинхэнэ)", c: "#0f172a" }, { n: "ADC 1 баро өндөр", c: "#2563eb" }, { n: "Нөөц альтиметр", c: "#dc2626" }, { n: "Жинхэнэ өндөр (MSL, T засвартай)", c: "#16a34a" }] };
    if (k === "vs") return { x: "t, мин", y: "Босоо хурд, фут/мин", type: "line", series: [{ n: "Жинхэнэ VS", c: "#0f172a" }, { n: "ADC 1 (dp/dt)", c: "#2563eb" }, { n: "Нөөц VSI / IVSI", c: "#dc2626" }] };
    if (k === "dg") return { x: "t, мин", y: "DG-ийн алдаа, °", type: "line", series: [{ n: "DG − жинхэнэ курс", c: "#7c3aed" }] };
    return { x: "t, мин", y: "Хурд, kt", type: "line", series: [{ n: "CAS (жинхэнэ)", c: "#0f172a" }, { n: "IAS ADC 1", c: "#2563eb" }, { n: "IAS нөөц ASI", c: "#dc2626" }, { n: "TAS", c: "#16a34a" }], lines: [{ y: VMO, n: "V_MO 340 kt (сургалтын)", c: "#f59e0b" }] };
  }
  function plotNow() {
    const t = +(S.t / 60).toFixed(3), k = P.ch, p = (i, v) => { if (Number.isFinite(v)) X.plot(i, t, +v.toFixed(1)); };
    if (k === "alt") { p(0, S.hp / FT); p(1, RD.alt[0]); p(2, RD.alt[1]); p(3, RD.htrue); }
    else if (k === "vs") { p(0, RD.vsT); p(1, RD.vs[0]); p(2, RD.vs[1]); }
    else if (k === "dg") p(0, S.dg);
    else { p(0, S.vc / KT); p(1, RD.ias[0]); p(2, RD.ias[1]); p(3, RD.tas); }
  }
  /* ---- дүрслэл ---- */
  function vis(dt) {
    asi.set(asiA(RD.ias[1])); alt.set(wrap360(RD.alt[1] / 1000 * 360) * D2R); vsiD.set(vsiAng(clamp(RD.vs[1], -6000, 6000)) + Math.PI / 2);
    dg.face.rotation.z = (90 + S.dg) * D2R; og.rotation.y = -S.dg * 20 * D2R;
    const qc1 = LN[1].pt - LN[1].ps, l1 = LN[1];
    CAP[0].cap.scale.y = clamp(1 + 2.2 * qc1 / 20000, 0.6, 3.6); CAP[1].cap.scale.y = clamp(1 + 1.5 * (1 - l1.ps / 101325), 0.8, 3.0); CAP[2].cap.scale.y = clamp(1 + 0.5 * (l1.ps - l1.pc) / 300, 0.4, 2.2);
    CAP.forEach((c) => (c.rod.position.y = 0.42 + 0.26 * c.cap.scale.y));
    for (let j = 0; j < 2; j++) { const l = LN[j], pr = PROBE[j]; pr.tp.visible = l.pm !== "ok" && S.ice < 1; pr.dp.visible = l.pm === "ind" && S.ice < 2; pr.spl.visible = l.sm === "bl"; pr.ic.visible = S.ice > 0.05; pr.ic.scale.setScalar(clamp(S.ice, 0.05, 2) * 0.7); }
  }
  function drawPFD() {
    pfd.set((c, W, H) => {
      const cy = 300, ias = RD.ias[0], al = RD.alt[0];
      txt(c, "ADC 1 → PFD", W / 2, 22, { f: F(18, 800), c: "#93c5fd", a: "center" });
      c.fillStyle = "#1e293b"; c.fillRect(10, 70, 110, 460); c.save(); c.beginPath(); c.rect(10, 70, 110, 460); c.clip();
      for (let v = Math.max(0, Math.floor((ias - 70) / 10) * 10); v <= ias + 70; v += 10) { const y = cy - (v - ias) * 3.3; c.strokeStyle = "#e2e8f0"; c.lineWidth = 2; c.beginPath(); c.moveTo(102, y); c.lineTo(120, y); c.stroke(); if (v % 20 === 0) txt(c, String(v), 96, y, { f: FM(20), c: "#f8fafc", a: "right" }); }
      const yv = cy - (VMO - ias) * 3.3; c.fillStyle = "#dc2626"; for (let y = 70; y < Math.min(530, yv); y += 16) c.fillRect(110, y, 10, 8);
      const ty = cy - clamp(RD.tr, -60, 60) * 3.3; c.strokeStyle = "#22c55e"; c.lineWidth = 4; c.beginPath(); c.moveTo(124 - 8, cy); c.lineTo(124 - 8, ty); c.stroke();
      c.restore();
      c.fillStyle = "#000"; c.strokeStyle = "#fde047"; c.lineWidth = 2.5; rrect(c, 8, cy - 22, 104, 44, 4); c.fill(); c.stroke(); txt(c, nf(ias, 0), 100, cy, { f: FM(28), c: "#f8fafc", a: "right" });
      txt(c, `M ${RD.M0.toFixed(3).slice(1)}`, 14, 552, { f: FM(22), c: "#4ade80" });
      const ax = 352; c.fillStyle = "#1e293b"; c.fillRect(ax, 70, 100, 460); c.save(); c.beginPath(); c.rect(ax, 70, 100, 460); c.clip();
      for (let v = Math.floor((al - 600) / 100) * 100; v <= al + 600; v += 100) { const y = cy - (v - al) * 0.38; c.strokeStyle = "#e2e8f0"; c.lineWidth = 2; c.beginPath(); c.moveTo(ax, y); c.lineTo(ax + 14, y); c.stroke(); if (v % 500 === 0) txt(c, String(v), ax + 20, y, { f: FM(18), c: "#f8fafc" }); }
      c.restore(); c.fillStyle = "#000"; c.strokeStyle = "#fde047"; rrect(c, ax - 4, cy - 22, 108, 44, 4); c.fill(); c.stroke(); txt(c, nf(al, 0), ax + 98, cy, { f: FM(24), c: "#f8fafc", a: "right" });
      txt(c, P.std ? "STD" : `QNH ${nf(numIn(P.qs, 900, 1100, 1013), 0)}`, ax + 50, 552, { f: FM(20), c: P.std ? "#22d3ee" : "#38bdf8", a: "center" });
      c.fillStyle = "#1e293b"; c.fillRect(458, 110, 16, 380); const vy = cy - (vsiAng(clamp(RD.vs[0], -6000, 6000)) / D2R + 90) / 170 * 190; c.strokeStyle = "#f8fafc"; c.lineWidth = 4; c.beginPath(); c.moveTo(458, cy); c.lineTo(474, vy); c.stroke();
      txt(c, String(Math.round(RD.vs[0] / 100)), 466, vy < cy ? 96 : 506, { f: FM(16), c: "#f8fafc", a: "center" });
      const L_ = [[`TAS ${nf(RD.tas0, 0)} kt`, "#e2e8f0"], [`SAT ${nf(RD.sat, 0)} °C`, "#e2e8f0"], [`TAT ${nf(RD.tat, 0)} °C`, "#e2e8f0"], [`ISA ${dT() >= 0 ? "+" : ""}${nf(dT(), 0)}`, "#94a3b8"]];
      L_.forEach(([s, col], i) => txt(c, s, 140, 90 + i * 30, { f: FM(19), c: col }));
      const fl = []; if (Math.abs(RD.ias[0] - RD.ias[1]) > 10) fl.push("IAS DISAGREE"); if (Math.abs(RD.alt[0] - RD.alt[1]) > 200) fl.push("ALT DISAGREE");
      if (RD.ias[0] > VMO) fl.push("OVERSPEED"); if (!P.heat) fl.push("PROBE HEAT OFF"); if (S.ice > 0.2) fl.push("ICING");
      fl.forEach((s, i) => txt(c, s, 236, 260 + i * 34, { f: F(20, 800), c: s === "OVERSPEED" ? "#ef4444" : "#fbbf24", a: "center" }));
    });
  }
  function drawDials() {
    alt.c.drawImage(altB, 0, 0); const a = Math.round(RD.alt[1]), th = Math.floor(Math.abs(a) / 1000), qv = P.std ? 1013 : Math.round(numIn(P.qs, 900, 1100, 1013));
    const c = alt.c; c.fillStyle = "#111827"; c.fillRect(176, 300, 160, 54); c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.strokeRect(176, 300, 160, 54);
    txt(c, `${a < 0 ? "−" : ""}${String(th).padStart(2, "0")} ${String(Math.abs(a) % 1000).padStart(3, "0")}`, 256, 327, { f: FM(32), c: "#f8fafc", a: "center" });
    c.fillStyle = "#111827"; c.fillRect(196, 372, 120, 40); txt(c, `${qv} hPa`, 256, 392, { f: FM(22), c: "#38bdf8", a: "center" }); alt.up();
    stat.set((g, W) => {
      const ps = isaP(S.hp), T_ = isaT(S.hp) + dT(), rho = ps / (RAIR * T_);
      txt(g, `Жинхэнэ: H_p ${nf(S.hp / FT, 0)} фут · p_s ${nf(ps / 100, 1)} гПа · q_c ${nf(qcOfCas(S.vc) / 100, 1)} гПа`, 12, 22, { f: FM(17), c: "#a7f3d0" });
      txt(g, `CAS ${nf(S.vc / KT, 0)} kt · M ${nf(RD.M, 3)} · TAS ${nf(RD.tas, 0)} kt · EAS ${nf(RD.tas * Math.sqrt(rho / 1.225), 0)} kt`, 12, 52, { f: FM(17), c: "#a7f3d0" });
      txt(g, `T ${nf(T_ - 273.15, 1)} °C · ρ ${nf(rho, 3)} кг/м³ · QNH-өндөр ${nf(RD.hq, 0)} · жинхэнэ ${nf(RD.htrue, 0)} фут`, 12, 82, { f: FM(17), c: "#a7f3d0" });
      txt(g, `DG алдаа ${nf(S.dg, 2)}° (${nf(dgRate(), 1)} °/ц) · мөс ${nf(Math.min(S.ice, 2) * 50, 0)} %`, 12, 110, { f: FM(16), c: "#fde68a" });
    });
  }
  function renderUI() { uiMount(X, `<div style="font-size:12.5px;line-height:1.45"><b>Хоёр системийн харьцуулалт</b><div data-cmp></div></div>`, () => {}, ust); ust.k = {}; liveUI(); }
  function liveUI() {
    if (!ust.box || !S) return;
    const row = (n, a, b, u, lim) => `<tr><td>${n}</td><td>${a}</td><td>${b}</td><td style="color:${lim ? "#b91c1c" : "inherit"}">${u}</td></tr>`;
    setHTML(ust, "[data-cmp]", `<table style="width:100%;border-collapse:collapse;font-size:12px"><tr><th></th><th>ADC 1</th><th>Нөөц</th><th>Δ</th></tr>` +
      row("IAS, kt", nf(RD.ias[0], 0), nf(RD.ias[1], 0), nf(RD.ias[0] - RD.ias[1], 0), Math.abs(RD.ias[0] - RD.ias[1]) > 10) +
      row("ALT, фут", nf(RD.alt[0], 0), nf(RD.alt[1], 0), nf(RD.alt[0] - RD.alt[1], 0), Math.abs(RD.alt[0] - RD.alt[1]) > 200) +
      row("VS, фут/мин", nf(RD.vs[0], 0), nf(RD.vs[1], 0), nf(RD.vs[0] - RD.vs[1], 0), false) +
      row("p_t / p_s, гПа", `${nf(LN[0].pt / 100, 1)} / ${nf(LN[0].ps / 100, 1)}`, `${nf(LN[1].pt / 100, 1)} / ${nf(LN[1].ps / 100, 1)}`, "", false) + `</table>` +
      `Crossover (${nf(numIn(P.cas, 60, 360, 250), 0)} kt / M ${nf(numIn(P.mach, 0.3, 0.9, 0.78), 2)}): <b>${(() => { const h = xover(numIn(P.cas, 60, 360, 250) * KT, numIn(P.mach, 0.3, 0.9, 0.78)); return Number.isFinite(h) ? "FL " + nf(h / FT / 100, 0) : "≥ FL 490"; })()}</b>`);
  }
  function rec() {
    readouts(); S.nRec++;
    const blk = LN.map((l, j) => (l.pm !== "ok" || l.sm !== "ok") ? `${j ? "нөөц" : "ADC"}: ${l.pm !== "ok" ? "Пито " + l.pm : ""}${l.sm !== "ok" ? " статик" : ""}` : "").filter(Boolean).join("; ");
    const cond = [blk, P.asx ? "альт. статик" : "", S.ice >= 1 ? "мөс" : "", !P.std && +P.qs !== +P.qa ? `QNH ${P.qs}/${P.qa}` : "", dT() ? `ISA${dT() > 0 ? "+" : ""}${dT()}` : ""].filter(Boolean).join(", ") || "хэвийн";
    X.row([nf(S.t / 60, 2), cond, nf(S.hp / FT, 0), `${nf(RD.alt[0], 0)} / ${nf(RD.alt[1], 0)}`, `${nf(S.vc / KT, 0)} / ${nf(RD.ias[0], 0)} / ${nf(RD.ias[1], 0)}`, `${nf(RD.tas, 0)} · M ${nf(RD.M, 3)}`,
      `${nf(RD.vsT, 0)} / ${nf(RD.vs[0], 0)} / ${nf(RD.vs[1], 0)}`, Math.abs(RD.ias[0] - RD.ias[1]) > 10 || Math.abs(RD.alt[0] - RD.alt[1]) > 200 ? "ЗӨРҮҮТЭЙ" : "тохирно"]);
    const msg = [];
    if (S.hp > 1500 || dT()) { X.step(0); msg.push(`ISA: H_p = ${nf(S.hp / FT, 0)} фут-д p = ${nf(isaP(S.hp) / 100, 1)} гПа, T_ISA = ${nf(isaT(S.hp) - 273.15, 1)} °C; q_c = p_t − p_s = ${nf(qcOfCas(S.vc) / 100, 1)} гПа → CAS ${nf(S.vc / KT, 0)} kt, M = ${nf(RD.M, 3)}, TAS = M·√(γRT) = ${nf(RD.tas, 0)} kt.`); }
    const casT = numIn(P.cas, 60, 360, 250), mT = numIn(P.mach, 0.3, 0.9, 0.78), hx = xover(casT * KT, mT);
    if (P.spd === "sch" && S.hp > 6000) { X.step(1); msg.push(`Crossover: ${nf(casT, 0)} kt CAS ба M ${nf(mT, 2)} тэнцэх өндөр <b>FL ${Number.isFinite(hx) ? nf(hx / FT / 100, 0) : "—"}</b>; түүнээс дээш Махыг барихад CAS буурна (одоо ${nf(S.vc / KT, 0)} kt).`); }
    if ((!P.std && Math.abs(+P.qs - +P.qa) >= 2) || Math.abs(dT()) >= 5) { X.step(2); msg.push(`Өндрийн алдаа: QNH ${P.std ? "STD" : P.qs}/${P.qa} гПа → ${nf(RD.alt[0] - RD.hq, 0)} фут (≈ 27–30 фут/гПа), температур ISA${dT() >= 0 ? "+" : ""}${dT()} → жинхэнэ өндөр ${nf(RD.htrue, 0)} фут, заалт ${nf(RD.hq, 0)} фут (${dT() < 0 ? "хүйтэнд онгоц заалтаас <b>доогуур</b>" : "дулаанд дээгүүр"}).`); }
    if (blk || S.ice >= 1) { X.step(4); msg.push(`Бөглөрөл: ${blk || "мөс"} — IAS ${nf(RD.ias[0], 0)}/${nf(RD.ias[1], 0)} kt, ALT ${nf(RD.alt[0], 0)}/${nf(RD.alt[1], 0)} фут. Пито+ус зайлуулах бөглөрвөл ASI өндөрмөтр мэт (авиралтад өснө), зөвхөн оролт — p_t → p_s тул 0 руу; статик бөглөрвөл ALT хөлдөж, VSI 0, авиралтад IAS дутуу заана.`); }
    if (P.asx) { X.step(5); msg.push(`Альтернатив статик: бүхээгийн даралт гаднаас ≈ 0.015·q_c-ээр бага → нөөц ALT ${nf(RD.alt[1] - RD.alt[0], 0)} фут дээгүүр, IAS ${nf(RD.ias[1] - RD.ias[0], 1)} kt их.`); }
    if (S.dgT >= 900) { X.step(6); msg.push(`DG: ${nf(S.dgT / 60, 0)} мин-д ${nf(S.dg, 2)}° (${nf(S.dg / S.dgT * 3600, 1)} °/ц); онол: −15.04·sin ${nf(numIn(P.lat, -90, 90, 48), 0)}° = ${nf(-15.041 * Math.sin(numIn(P.lat, -90, 90, 48) * D2R), 1)} °/ц ${P.nut ? "+ самар 10.6" : ""} + M/H = ${nf(numIn(P.trq, 0, 100, 8) * 1e-6 / H_GYRO * R2D * 3600, 1)} °/ц ⇒ 15 мин тутам луужинтай тааруулна.`); }
    if (msg.length) X.result(msg.join("<br>"));
  }
  const I = {
    title: "Пито-статик систем: ISA, CAS/Мах/TAS, баро өндөр, VSI-ийн хоцрогдол, бөглөрлийн гажилт, гироскопын шилжилт",
    goal: "Бүрэн ба статик даралтаас <b>ISA</b>-ийн загвараар CAS, Мах, TAS, даралтын өндөр, босоо хурдыг хэрхэн тооцдогийг (ADC ба механик багаж) хэмжиж, <b>QNH</b> ба температурын өндрийн алдаа, <b>crossover</b> өндөр, VSI-ийн <b>хоцрогдол</b>, Пито/статик/ус зайлуулах нүх бөглөрөх, мөстөх үеийн заалтын гажлыг тайлбарлана; хоёр системийг харьцуулж далд гэмтлийг оношилно; DG-ийн илэрхий шилжилт ба прецессийг үнэлнэ.",
    kit: ["Их биеийн макет: үндсэн (ADC 1) ба нөөц Пито хоолой, статик нүх, ус зайлуулах нүх", "Механик нөөц багаж: ASI, мэдрэмтгий альтиметр, VSI/IVSI; капсулын зүсэлт", "ADC 1 → PFD (сургалтын дэлгэц)", "Чиглэлийн гироскоп (DG) ба гимбалын загвар"],
    theory: "<p><b>ISA</b> (ICAO Doc 7488): тропосферт T = 288.15 − 0.0065·h K, p = 101325·(1 − 2.25577·10⁻⁵·h)^5.25588 Па; 11 км-ээс дээш T = 216.65 K, p = 22632·e^(−(h−11000)/6341.6). <b>Даралтын өндөр</b> H(p) — урвуу функц; альтиметрийн заалт = H(p_s) − H(QNH) (Коллсманы цонх). Буруу QNH: ≈ 27–30 фут/гПа; хүйтэн агаарт жинхэнэ өндөр ≈ H·T_бодит/T_ISA — заалтаас доогуур.</p>" +
      "<p><b>Шахагдах урсгал (Сент-Венан):</b> q_c = p_t − p_s = p·[(1 + 0.2M²)^3.5 − 1] ⇒ M = √(5[(q_c/p + 1)^(2/7) − 1]); <b>CAS</b> — далайн түвшний ISA-д ижил q_c өгөх хурд: V_c = a₀√(5[(q_c/p₀ + 1)^(2/7) − 1]), a₀ = 340.29 м/с. TAS = M·√(γRT), EAS = TAS·√(ρ/ρ₀), TAT = SAT·(1 + 0.2·r·M²), r ≈ 0.98. Тогтмол CAS-аар авирахад Мах өснө — <b>crossover</b> өндрөөс дээш Махыг барина.</p>" +
      "<p><b>VSI:</b> капсулд p_s шууд, хайрцагт калибрласан нүхээр: ṗ_c = (p_s − p_c)/τ ⇒ тогтвортой үед p_c − p_s = τ·ρ·g·ḣ; заалт хоцорно (τ ≈ 6 с — сургалтын). IVSI-ийн хурдатгалын поршин хоцрогдлыг бууруулна. ADC нь dp_s/dt-ээс VS-ийг тооцно.</p>" +
      "<p><b>Бөглөрөл:</b> Пито оролт (ус зайлуулах нээлттэй) — p_t → p_s ⇒ IAS → 0; оролт ба ус зайлуулах — p_t хөлдөнө ⇒ авиралтад IAS өснө (өндөрмөтр мэт); статик — ALT хөлдөнө, VSI 0, авиралтад IAS дутуу, буултад илүү. Альтернатив статик (бүхээг) бага зэрэг доогуур даралт ⇒ ALT ба IAS илүү заана.</p>" +
      "<p><b>Гироскоп:</b> H = I·ω; гадны момент M прецесс Ω = M/H үүсгэнэ. DG-ийн илэрхий шилжилт = −15.04°/ц·sin φ (Дэлхийн эргэлт), өргөргийн самар тогтмол φ₀-д нөхнө; үрэлтийн прецесс, тээврийн шилжилт нэмэгдэнэ.</p><p class='lab-muted'>Хялбарчлал: байрлалын алдаа, дуунаас хурдан урсгал, шугамын урт ба эзлэхүүний нарийн загвар, AHRS-ийг тусгаагүй. V_MO 340 kt, τ, капсулын хөшүүн чанар — сургалтын утга.</p>",
    safety: "Пито-статик системийн шалгалтыг (ADC/багажийн гоожилтын сорил) зөвхөн тохируулсан сорилын төхөөрөмжөөр, AMM-ийн хурд/өндрийн хурдны хязгаарыг (капсулыг гэмтээхгүй) баримталж хийнэ; багаж холбосон үед ASI/ALT-ийн хэт ачаалал, урвуу даралт өгөхгүй. Пито хоолойн бүрээсийг нислэгийн өмнө заавал авч, «REMOVE BEFORE FLIGHT» туузыг шалгана; халаалтыг газарт удаан асаавал хоолой хэт халж, хүнийг түлнэ. Энэ загвар бодит нислэгт ашиглагдахгүй.",
    steps: ["ISA: өндөр, температурын хазайлтаар p, T, ρ, q_c, M, TAS-ыг бүртгэнэ", "CAS/Мах хуваариар авирч crossover өндрийг тодорхойлно", "QNH буруу тавьсан ба хүйтэн агаарын өндрийн алдааг үнэлнэ", "Тэгшлэх үед VSI-ийн хоцрогдлыг хэмжиж IVSI-тэй харьцуулна",
      "Пито (ус зайлуулах нээлттэй/хаалттай), статик бөглөрөл, мөстөлтийн гажлыг авирч/бууж ажиглана", "Альтернатив статикийн засварыг хэмжинэ", "DG-ийн 15 минутын шилжилтийг онолтой тулгана", "Далд бөглөрлийг хоёр системийн харьцуулалтаар оношилно"],
    params: [
      { k: "tx", n: "Хугацааны хурдасгал", opts: [[1, "×1"], [5, "×5"], [20, "×20"]], v: 5 },
      { k: "alt", n: "Зорилтот даралтын өндөр", u: "фут", min: 0, max: 41000, step: 500, v: 10000 },
      { k: "vs", n: "Авиралт/буултын хурд", u: "фут/мин", min: 500, max: 4000, step: 100, v: 2000 },
      { k: "spd", n: "Хурдны горим", opts: [["cas", "CAS барих"], ["sch", "CAS/Мах хуваарь (crossover)"]], v: "cas" },
      { k: "cas", n: "Зорилтот CAS", u: "kt", min: 100, max: 340, step: 5, v: 250 },
      { k: "mach", n: "Зорилтот Мах", min: 0.5, max: 0.86, step: 0.01, v: 0.78 },
      { k: "dT", n: "ISA-аас температурын хазайлт", u: "°C", min: -30, max: 30, step: 1, v: 0 },
      { k: "qa", n: "Бодит QNH (цаг уур)", u: "гПа", min: 960, max: 1050, step: 1, v: 1013 },
      { k: "qs", n: "Альтиметрт тавьсан QNH", u: "гПа", min: 960, max: 1050, step: 1, v: 1013 },
      { k: "std", n: "STD 1013.25 (шилжилтийн өндрөөс дээш)", bool: true, v: false },
      { k: "sys", n: "Бөглөрөл оруулах систем", opts: [["1", "Нөөц (механик багаж)"], ["0", "Үндсэн (ADC 1 → PFD)"], ["b", "Хоёулаа"]], v: "1" },
      { k: "pb", n: "Пито хоолой", opts: IN_PB, v: "ok" }, { k: "sb", n: "Статик нүх", opts: IN_SB, v: "ok" },
      { k: "asx", n: "Нөөц систем: альтернатив статик (бүхээгийн)", bool: true, v: false },
      { k: "ice", n: "Мөстөлтийн нөхцөл", bool: true, v: false }, { k: "heat", n: "Пито-гийн халаалт (PROBE HEAT)", bool: true, v: true },
      { k: "vsi", n: "Нөөц босоо хурд заагч", opts: [["vsi", "VSI (капсул + калибрласан нүх)"], ["ivsi", "IVSI (хурдатгалын поршинтой)"]], v: "vsi" },
      { k: "lat", n: "Өргөрөг (DG)", u: "°", min: 0, max: 90, step: 1, v: 48 },
      { k: "trq", n: "Тэнхлэгийн үрэлтийн момент", u: "мкН·м", min: 0, max: 40, step: 1, v: 8 },
      { k: "nut", n: "Өргөргийн самар (45° N-д тохируулсан)", bool: true, v: false },
      { k: "dx", n: "Таны онош (далд бөглөрөл)", opts: IN_DX, v: "none" },
      { k: "ch", n: "График", opts: [["spd", "Хурд: CAS, IAS, TAS"], ["alt", "Өндөр"], ["vs", "Босоо хурд"], ["dg", "DG-ийн шилжилт"]], v: "spd" },
    ],
    actions: [{ k: "rec", n: "Заалтыг бүртгэх", icon: "rec", pri: true }, { k: "as", n: "Альтернатив статик асаах/унтраах", icon: "zap" }, { k: "dgr", n: "DG-г луужинтай тааруулах", icon: "reset" },
      { k: "clr", n: "Бөглөрөл, мөсийг арилгах", icon: "x" }, { k: "rnd", n: "Далд бөглөрөл оруулах", icon: "bolt" }, { k: "dxc", n: "Оношийг шалгах", icon: "check" }, { k: "run", n: "Түр зогсоох / үргэлжлүүлэх", icon: "pause" }],
    chart: chartFor("spd"),
    cols: ["t, мин", "Нөхцөл", "H_p жинх., фут", "ALT ADC / нөөц", "CAS / IAS ADC / нөөц, kt", "TAS, kt · M", "VS жинх. / ADC / нөөц", "Дүгнэлт"],
    view: { pos: [-0.4, 6.0, 14.6], target: [-0.2, 2.5, -0.8] },
    reset() { init(false); run = 1; renderUI(); X.result(null); vis(0); drawPFD(); drawDials(); },
    onParam(k) {
      if (!S) return;
      if (k === "ch") X.chartCfg(chartFor(P.ch));
      if (k === "heat" && P.heat && S.ice > 0) X.note("PROBE HEAT асав — мөс хайлж Пито хоолой сэргэнэ");
      readouts();
    },
    onAction(k) {
      if (!S) return;
      if (k === "rec") rec();
      else if (k === "as") { X.setParam("asx", !P.asx); X.act("as", { on: !!P.asx }); X.note(P.asx ? "Нөөц систем: альтернатив статик (бүхээгийн доторх) сонгогдов" : "Нөөц систем: хэвийн статик нүх"); }
      else if (k === "dgr") { const e = S.dg; S.dg = 0; X.row([nf(S.t / 60, 2), "DG тааруулав", nf(S.hp / FT, 0), "—", "—", "—", "—", `алдаа ${nf(e, 2)}° → 0`]); if (S.dgT >= 900) X.step(6); S.dgT = 0; }
      else if (k === "clr") { X.setParam("pb", "ok"); X.setParam("sb", "ok"); X.setParam("ice", false); S.ice = 0; S.hf = null; X.note("Бөглөрөл, мөс арилав (далд гэмтэл ч мөн)"); }
      else if (k === "rnd") { const j = r() < 0.5 ? 0 : 1, ks = ["in", "ind", "bl"], kk = ks[Math.floor(r() * 3) % 3]; S.hf = { j, k: kk }; X.note("Далд бөглөрөл орлоо — авирч/бууж, хоёр системийн заалтыг харьцуул"); }
      else if (k === "dxc") {
        if (!S.hf) { X.note("Эхлээд «Далд бөглөрөл оруулах»", true); return; }
        const want = `${S.hf.j}:${S.hf.k}`, ok = optIn(P.dx, IN_DX, "none") === want, nm = IN_DX.find((d) => d[0] === want)[1];
        X.result(ok ? `<b>Онош зөв:</b> ${esc(nm)}.` : "<b>Онош буруу.</b> Авиралт ба буултад аль системийн IAS, ALT, VS өөрчлөгдөхийг харьцуул: IAS 0 руу → зөвхөн оролт; IAS өндрийг дагана → оролт+ус зайлуулах; ALT хөлдөнө → статик.");
        X.row([nf(S.t / 60, 2), "Онош", nf(S.hp / FT, 0), "—", "—", "—", "—", ok ? "зөв" : "буруу"]); if (ok) { X.step(7); S.hf = null; }
      }
      else if (k === "run") { run = run ? 0 : 1; X.act("run", { on: !run }); }
    },
    tick(dt) {
      if (!S) return; dt = Math.min(0.05, dt);
      if (run) { S.acc += dt * tx(); let n = 0; while (S.acc >= 0.05 && n < 30) { S.acc -= 0.05; step(0.05); n++; } if (S.acc > 0.2) S.acc = 0; }
      const sp = 0.6 + RD.tas * 0.006; for (let i = 0; i < NP; i++) { fp[i * 3] += sp * dt; if (fp[i * 3] > -3.2) fp[i * 3] -= 4.6; } fgeo.attributes.position.needsUpdate = true;
      rot.children[0].rotation.y += dt * 25; rot.children[1].rotation.y += dt * 25;
      if (gV(dt)) { readouts(); vis(dt); } if (gD(dt)) { drawPFD(); drawDials(); } if (gUI(dt)) liveUI();
    },
    read() {
      if (!S) return [];
      return [["H_p (жинхэнэ)", nf(S.hp / FT, 0), "фут"], ["CAS / TAS", `${nf(S.vc / KT, 0)} / ${nf(RD.tas, 0)}`, "kt"], ["Мах", nf(RD.M, 3)], ["IAS ADC / нөөц", `${nf(RD.ias[0], 0)} / ${nf(RD.ias[1], 0)}`, "kt"],
        ["ALT ADC / нөөц", `${nf(RD.alt[0], 0)} / ${nf(RD.alt[1], 0)}`, "фут"], ["VS жинх. / нөөц", `${nf(RD.vsT, 0)} / ${nf(RD.vs[1], 0)}`, "фут/мин"], ["SAT / TAT", `${nf(RD.sat, 0)} / ${nf(RD.tat, 0)}`, "°C"], ["DG алдаа", nf(S.dg, 2), "°"]];
    },
    busy: () => !!(S && run),
    snap: () => S ? { seed, t: S.t, hp: S.hp, vc: S.vc, vs: S.vs, ice: S.ice, dg: S.dg, dgT: S.dgT, hf: S.hf } : { seed },
    load(s) {
      if (!s || !S) return;
      const sd = seedIn(s.seed, seed); if (sd !== seed) { seed = sd; r = rng(seed); S.dgb = 0.8 * r.g(); }
      S.t = numIn(s.t, 0, 1e7, S.t); S.hp = numIn(s.hp, -300, 13500, S.hp); S.vc = numIn(s.vc, 0, 200, S.vc); S.vs = numIn(s.vs, -40, 40, 0); S.ice = numIn(s.ice, 0, 2, 0); S.dg = numIn(s.dg, -360, 360, 0); S.dgT = numIn(s.dgT, 0, 1e7, 0);
      const hf = s.hf && typeof s.hf === "object" ? s.hf : null; S.hf = hf && ["in", "ind", "bl"].includes(hf.k) ? { j: hf.j ? 1 : 0, k: hf.k } : null;
      readouts();
    },
    dispose() { fpm.dispose(); fgeo.dispose(); },
  };
  return I;
};

/* ======================= circuit — синхро, резольвер, термопар, RTD, 400 Гц шулуутгагч ======================= */
// K төрлийн термопар, IEC 60584-1 / NIST ITS-90 олон гишүүнт (мВ): 0…1372 °C — c₀…c₉ + a₀·exp(a₁(t − a₂)²); −270…0 °C — d₁…d₁₀
const KC = [-0.176004136860e-1, 0.389212049750e-1, 0.185587700320e-4, -0.994575928740e-7, 0.318409457190e-9, -0.560728448890e-12, 0.560750590590e-15, -0.320207200030e-18, 0.971511471520e-22, -0.121047212750e-25];
const KN = [0, 0.394501280250e-1, 0.236223735980e-4, -0.328589067840e-6, -0.499048287770e-8, -0.675090591730e-10, -0.574103274280e-12, -0.310888728940e-14, -0.104516093650e-16, -0.198892668780e-19, -0.163226974860e-22];
function ek(t) { let s = 0; if (t < 0) { for (let i = KN.length - 1; i >= 0; i--) s = s * t + KN[i]; return s; } for (let i = KC.length - 1; i >= 0; i--) s = s * t + KC[i]; return s + 0.1185976 * Math.exp(-1.183432e-4 * (t - 126.9686) ** 2); }
function ekInv(mv) { let lo = -270, hi = 1372; if (!(mv > ek(lo))) return lo; if (mv >= ek(hi)) return hi; for (let i = 0; i < 56; i++) { const m = (lo + hi) / 2; if (ek(m) < mv) lo = m; else hi = m; } return (lo + hi) / 2; }
const sk = (t) => ek(t + 0.5) - ek(t - 0.5);
// Pt100, IEC 60751 (Каллендар–Ван Дюзен)
const PTA = 3.9083e-3, PTB = -5.775e-7, PTC = -4.183e-12;
const rPt = (t) => 100 * (1 + PTA * t + PTB * t * t + (t < 0 ? PTC * (t - 100) * t ** 3 : 0));
function tPt(R) { let lo = -200, hi = 850; for (let i = 0; i < 56; i++) { const m = (lo + hi) / 2; if (rPt(m) < R) lo = m; else hi = m; } return (lo + hi) / 2; }
const CK = [["syn", "Синхро: дамжуулагч CX → хүлээн авагч CR"], ["res", "Резольвер ба R/D хувиргагч"], ["tc", "K термопар (EGT) + хэмжих өсгөгч"], ["rtd", "Pt100 RTD гүүр (тос, TAT)"], ["rect", "400 Гц шулуутгагч ба C шүүлтүүр"]];
const SYN_F = [["ok", "Хэвийн"], ["s2o", "S2 утас тасарсан"], ["s13", "S1 ↔ S3 солигдсон"], ["r12", "R1 ↔ R2 солигдсон"]];
const SYN_E = 11.8, RES_K = 3.5, RC_VLL = 21.8, RC_VD = 0.7, RC_RS = 0.12, RC_N = 1500, RTD_D = 8;
const ANS_LO = -50, ANS_HI = 1200; // «Таны хариу»: далд RTD T нь −20…160 °C (сөрөг байж болно), EGT 300…1100 °C, θ 0…360°
function synV(th, f, o) {
  const s = (k) => SYN_E * Math.sin((th + k * 120) * D2R); let a = s(0), b = s(1), c = s(2);
  if (f === "s13") { const a2 = -a, b2 = -c, c2 = -b; a = a2; b = b2; c = c2; } else if (f === "r12") { a = -a; b = -b; c = -c; } else if (f === "s2o") { b = -a / 2; c = -a / 2; }
  o[0] = a; o[1] = b; o[2] = c; return o;
}
const synAng = (v) => wrap360(Math.atan2(v[0], (v[1] - v[2]) / Math.sqrt(3)) * R2D);
// 1/6 импульсийн шулуутгагч + C (идеал диод 0.7 В, эх үүсвэрийн R_s), сүүлийн 2 үеийг out-д [v_шулуутгасан, v_C]
function rectSim(ph, f, Cuf, IL, out) {
  const N = RC_N, dt = 1 / f / N, C = Math.max(1e-6, Cuf * 1e-6), Vp = RC_VLL * Math.SQRT2, a = dt / C; let vc = Vp - 2 * RC_VD, mn = 1e9, mx = -1e9, sum = 0, cnt = 0, con = 0;
  for (let k = 0; k < 8 * N; k++) {
    const w = TAU * f * k * dt, vr = (ph === 3 ? Vp * Math.max(Math.abs(Math.sin(w)), Math.abs(Math.sin(w - TAU / 3)), Math.abs(Math.sin(w + TAU / 3))) : Vp * Math.abs(Math.sin(w))) - 2 * RC_VD;
    let nv = vc - a * IL; const on = vr > vc;
    if (on) nv = Math.min(vr, (vc + a * (vr / RC_RS - IL)) / (1 + a / RC_RS));
    vc = Math.max(0, nv);
    if (k >= 6 * N) { const i = k - 6 * N; if (out) { out[i * 2] = vr; out[i * 2 + 1] = vc; } sum += vc; cnt++; if (vc < mn) mn = vc; if (vc > mx) mx = vc; if (on) con++; }
  }
  return { mn, mx, avg: sum / cnt, pp: mx - mn, cond: con / cnt };
}
M.circuit = (X) => {
  const P = X.p, ust = { box: null, k: {} };
  let seed = newSeed(), r = rng(seed), S = null, dirty = 1, cDirty = 1;
  const gO = gate(6), gUI = gate(3), RB = new Float32Array(RC_N * 4), sv = [0, 0, 0];
  const Q = { syn: { v: [0, 0, 0], ang: 0 }, res: { vs: 0, vc: 0, ang: 0, err: 0 }, tc: {}, rtd: {}, rc: null };
  const ck = () => optIn(P.ckt, CK, "syn"), hid = (k) => S && S.hid && S.hid.ck === k;
  /* ---- 3D: туршилтын вандан ---- */
  const XS = { syn: -6.0, res: -3.1, tc: -0.2, rtd: 2.7, rect: 5.6 }, plM = {};
  for (const [k, nm] of CK) { const m = own(X, "#334155", { e: "#000000", r: 0.5 }); plM[k] = m; const pl = X.rbox(2.6, 0.12, 2.0, 0.04, m); X.add(pl, XS[k], 0, 0.9); X.tag(pl, `Модуль: ${nm} — «Хэлхээ» сонголтоор идэвхжинэ`); pl.userData.pick = () => { X.setParam("ckt", k); I.onParam("ckt"); }; }
  // синхро CX ба CR
  const syncro = (x, nm, col) => { const g = new T.Group(); X.add(g, x, 0.12, 0.9); g.add(X.cyl(0.36, 0.38, 0.75, col, { m: 0.6, r: 0.35 })); const dk = new T.Group(); dk.position.y = 0.8; g.add(dk);
    dk.add(X.cyl(0.32, 0.32, 0.05, "#e5e7eb", { m: 0.3 })); dk.add(at(X.box(0.06, 0.04, 0.3, "#dc2626"), 0, 0.05, 0.14)); X.tag(g.children[0], nm); return dk; };
  const cxD = syncro(XS.syn - 0.65, "Синхро дамжуулагч CX (26 В 400 Гц ротор R1–R2, статор S1–S2–S3, 11.8 В шугам–шугам — сургалтын)", "#475569");
  const crD = syncro(XS.syn + 0.65, "Синхро хүлээн авагч CR: статорын гүйдлийн талбарын дагуу ротор эргэнэ (момент ∝ sin Δθ)", "#64748b");
  ["#ef4444", "#f59e0b", "#22c55e"].forEach((c, i) => X.wire([XS.syn - 0.4, 0.55 + i * 0.08, 0.9 + 0.15 * (i - 1)], [XS.syn + 0.4, 0.55 + i * 0.08, 0.9 + 0.15 * (i - 1)], c, { sag: 0.25, r: 0.02 }));
  const rsD = syncro(XS.res - 0.3, "Резольвер: ротор 7 В 400 Гц (k = 0.5), статор sin ба cos ороомог", "#334155");
  const rdc = X.box(0.6, 0.12, 0.6, "#065f46"); X.add(rdc, XS.res + 0.75, 0.12, 0.9); X.tag(rdc, "R/D хувиргагч (tracking): θ̂ = atan2(V_sin, V_cos), нягтрал 360°/2ⁿ");
  const htM = own(X, "#7c2d12", { e: "#ff6a00", ei: 0.2, r: 0.6 }), ht = X.box(0.8, 0.6, 0.8, htM); X.add(ht, XS.tc - 0.7, 0.12, 0.9); X.tag(ht, "Халаагч блок (хийн турбины яндангийн хийг орлуулна) — EGT термопарын халуун төгсгөл");
  const prb = X.cyl(0.05, 0.05, 1.2, "#d1d5db", { m: 0.8 }); prb.rotation.z = Math.PI / 2; X.add(prb, XS.tc + 0.5, 0.42, 0.9); X.tag(prb, "K төрлийн (NiCr–NiAl) EGT термопар, нэгдлийн хэлбэрийн хамгаалалттай");
  const tb = X.box(0.5, 0.3, 0.5, "#e5e7eb"); X.add(tb, XS.tc + 0.7, 0.12, 0.35); X.tag(tb, "Холболтын блок (изотерм) — хүйтэн төгсгөл, түүний T-г RTD-ээр хэмжиж нөхнө");
  const amp = X.box(0.7, 0.08, 0.5, "#14532d"); X.add(amp, XS.tc + 0.7, 0.12, 1.45); X.tag(amp, "Хэмжих өсгөгч (3 ОУ): G = 1 + 49.4 кОм/R_G, CMRR 80–120 дБ (сургалтын)");
  const oil = X.box(0.9, 0.5, 0.8, own(X, "#1e3a8a", { op: 0.7, r: 0.2 })); X.add(oil, XS.rtd - 0.6, 0.12, 0.9); X.tag(oil, "Тосны сав (хэмжих орчин) — Pt100 мэдрэгч дүрсэн");
  const rtp = X.cyl(0.04, 0.04, 0.9, "#cbd5e1", { m: 0.8 }); X.add(rtp, XS.rtd - 0.6, 0.3, 0.9); X.tag(rtp, "Pt100 (IEC 60751, α = 0.00385): R = R₀(1 + At + Bt²)");
  const brd = X.box(0.9, 0.08, 0.7, "#14532d"); X.add(brd, XS.rtd + 0.6, 0.12, 0.9); X.tag(brd, "Уитстоны гүүр: R₁ = R₂ = R₃ = 100 Ом, өдөөлт U_ex");
  for (let i = 0; i < 3; i++) { const rr_ = X.cyl(0.04, 0.04, 0.22, "#d6b25e"); rr_.rotation.z = Math.PI / 2; X.add(rr_, XS.rtd + 0.4 + i * 0.2, 0.25, 0.75 + i * 0.1); }
  const trf = X.box(0.7, 0.6, 0.6, "#475569", { m: 0.5 }); X.add(trf, XS.rect - 0.8, 0.12, 0.9); X.tag(trf, "Трансформатор: 115/200 В 400 Гц → 21.8 В (шугам–шугам)");
  const hs = X.box(0.7, 0.1, 0.5, "#94a3b8", { m: 0.8 }); X.add(hs, XS.rect, 0.12, 0.9); X.tag(hs, "Диодын гүүр (1 фаз — 4, 3 фаз — 6 диод) хөргөгч дээр");
  const dio = []; for (let i = 0; i < 6; i++) { const d = X.cyl(0.05, 0.05, 0.18, "#111827"); d.rotation.x = Math.PI / 2; X.add(d, XS.rect - 0.2 + (i % 3) * 0.2, 0.28, 0.8 + Math.floor(i / 3) * 0.2); dio.push(d); }
  const capG = new T.Group(); X.add(capG, XS.rect + 0.75, 0.12, 0.9); const capM = X.cyl(0.2, 0.2, 1, "#1d4ed8", { m: 0.3, r: 0.4 }); capG.add(capM); X.tag(capM, "Шүүлтүүрийн конденсатор C (өндөр нь багтаамжаар)");
  const scope = X.device({ w: 4.8, h: 3.0, d: 1.2, color: "#e2e8f0", screen: { w: 4.3, h: 2.35, y: 1.7, px: 720, bg: "#05080f" } }); X.add(scope.g, -2.6, 0, -2.0); X.tag(scope.g, "Хоёр сувгийн осциллограф (400 Гц-ийн дохио, пульсаци)");
  const dmm = X.device({ w: 3.2, h: 2.6, d: 1.0, color: "#fbbf24", screen: { w: 2.8, h: 1.75, y: 1.5, px: 560, bg: "#0b1220" }, label: "DMM · заагч" }); X.add(dmm.g, 2.8, 0, -2.0); X.tag(dmm.g, "Дижитал мультиметр (фаз мэдрэх) ба заагч");
  const lead = (() => { const p = new Float32Array(9 * 3), g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(p, 3)); const l = new T.Line(g, new T.LineBasicMaterial({ color: X.col("#f43f5e") })); l.frustumCulled = false; X.g.add(l); return { p, g, l }; })();
  function setLead() { const x1 = XS[ck()], a = [-2.6, 1.0, -1.4], b = [x1, 0.5, 1.6]; for (let i = 0; i <= 8; i++) { const t = i / 8; lead.p[i * 3] = lerp(a[0], b[0], t); lead.p[i * 3 + 1] = lerp(a[1], b[1], t) - Math.sin(Math.PI * t) * 0.6; lead.p[i * 3 + 2] = lerp(a[2], b[2], t); } lead.g.attributes.position.needsUpdate = true; }
  /* ---- тооцоо ---- */
  function calc() {
    const c = ck();
    // синхро
    const th = hid("syn") ? S.hid.v : numIn(P.th, 0, 360, 30), sf = optIn(P.sf, SYN_F, "ok");
    synV(th, sf, Q.syn.v); Q.syn.ang = synAng(Q.syn.v); Q.syn.th = th; Q.syn.amp = Math.hypot(Q.syn.v[0], (Q.syn.v[1] - Q.syn.v[2]) / Math.sqrt(3)) / SYN_E;
    // резольвер
    const tr = hid("res") ? S.hid.v : numIn(P.th, 0, 360, 30), ea = numIn(P.ea, 0, 10, 0) / 100, eq = numIn(P.eq, 0, 5, 0) * D2R, nb = numIn(P.bits, 8, 16, 12), qd = 360 / 2 ** nb;
    const vs = RES_K * (1 + ea) * Math.sin(tr * D2R), vc = RES_K * Math.cos(tr * D2R + eq), raw = wrap360(Math.atan2(vs, vc) * R2D);
    Object.assign(Q.res, { th: tr, vs, vc, ang: wrap360(Math.round(raw / qd) * qd), err: wrap180(wrap360(Math.round(raw / qd) * qd) - tr) * 60, qd, nb, ea, eq });
    // термопар
    const Th = hid("tc") ? S.hid.v : numIn(P.Th, 0, 1200, 650), Tc = numIn(P.Tc, -40, 120, 35), Thd = numIn(P.Thd, 0, 400, 150), cu = P.ext === "cu", Tref = cu ? Thd : Tc;
    const G = 1 + 49400 / numIn(P.rg, 50, 10000, 250), Ga = G * (1 + S.gE), vtc = ek(Th) - ek(Tref), vcj = P.cjc ? ek(Tc + S.cjE) : 0, vin = vtc + vcj + S.vos;
    let vo = Ga * vin / 1000; const sat = Math.abs(vo) > 12; vo = clamp(vo, -12, 12);
    const Tind = sat ? NaN : ekInv(vo * 1000 / G), Sh = sk(Th), cmrr = numIn(P.cmrr, 60, 140, 100), vcm = numIn(P.vcm, 0, 10, 1);
    const bud = [["Термопарын хүлцэл (IEC 60584 анги 1)", Math.max(1.5, 0.004 * Th)], ["Хүйтэн төгсгөлийн нөхөлт", P.cjc ? 0.5 * sk(Tc) / Sh : ek(Tc) / Sh], ["Сунгах утас", cu ? Math.abs(ek(Thd) - ek(Tc)) / Sh : 0],
      ["Өсгөгчийн офсет 40 мкВ", 0.04 / Sh], ["Өсгөлтийн алдаа 0.2 %", 0.002 * ek(Th) / Sh], ["CMRR: U_cm·10^(−CMRR/20)", vcm * 10 ** (-cmrr / 20) * 1000 / Sh], ["Заагчийн нягтрал ±0.5", 0.5]];
    const rss = Math.sqrt(bud.reduce((s, b) => s + b[1] * b[1], 0)), wc = bud.reduce((s, b) => s + b[1], 0);
    Object.assign(Q.tc, { Th, Tc, Thd, Tref, cu, G, vtc, vcj, vo, sat, Tind, Sh, bud, rss, wc, rip: Math.SQRT2 * G * vcm * 10 ** (-cmrr / 20), vcm, cmrr });
    // RTD гүүр
    const Tr = hid("rtd") ? S.hid.v : numIn(P.Tr, -50, 200, 80), RL = numIn(P.rl, 0, 20, 2), Vx = numIn(P.vex, 0.1, 10, 2.5), w3 = P.wire === "3";
    let dTs = 0, Rt = rPt(Tr), vr, vl, It;
    for (let i = 0; i < 3; i++) { Rt = rPt(Tr + dTs); const Rx = w3 ? Rt + RL : Rt + 2 * RL; It = Vx / (100 + Rx); vr = Vx * Rx / (100 + Rx); vl = w3 ? Vx * (100 + RL) / (200 + RL) : Vx / 2; dTs = It * It * Rt * 1000 / RTD_D; }
    const vout = vr - vl, Vr = vout + Vx / 2, Rh = 100 * Vr / Math.max(1e-9, Vx - Vr), Th_ = tPt(Rh);
    Object.assign(Q.rtd, { T: Tr, Rt: rPt(Tr), RL, Vx, w3, vout, It, Pmw: It * It * Rt * 1000, dTs, Rh, Th: Th_, err: Th_ - Tr, sens: (Vx * 100 * 0.385 / (100 + rPt(Tr)) ** 2) * 1000 });
    if (cDirty || c === "rect") { if (cDirty) { const IL = hid("rect") ? S.hid.v : numIn(P.il, 0.1, 5, 2); Q.rc = Object.assign(rectSim(+P.ph === 1 ? 1 : 3, +P.fr === 50 ? 50 : 400, numIn(P.C, 10, 5000, 220), IL, RB), { IL }); cDirty = 0; } }
    dirty = 1;
  }
  /* ---- график ---- */
  function chart() {
    const c = ck(), pts = (f, a, b, st) => { const o = []; for (let x = a; x <= b + 1e-9; x += st) o.push([+x.toFixed(3), +f(x).toFixed(4)]); return o; };
    if (c === "syn") { const sf = optIn(P.sf, SYN_F, "ok"), o = [0, 0, 0];
      X.chartCfg({ x: "θ, °", y: "U, В (фаз ±)", type: "line", series: [{ n: "S1–S3", c: "#ef4444" }, { n: "S3–S2", c: "#f59e0b" }, { n: "S2–S1", c: "#22c55e" }], lines: hid("syn") ? [] : [{ x: Q.syn.th, n: "θ", c: "#2563eb" }] });
      for (let i = 0; i < 3; i++) X.plotSet(i, pts((t) => synV(t, sf, o)[i], 0, 360, 5)); }
    else if (c === "res") { const R = Q.res;
      X.chartCfg({ x: "θ, °", y: "Өнцгийн алдаа, нум.мин", type: "line", series: [{ n: "Нийт алдаа (квантчлал орсон)", c: "#dc2626" }, { n: "Ойролцоо: (ε/2)·sin 2θ + δ·sin²θ", c: "#2563eb" }], lines: [{ y: R.qd * 30, n: "+½ LSB", c: "#94a3b8" }, { y: -R.qd * 30, n: "−½ LSB", c: "#94a3b8" }] });
      X.plotSet(0, pts((t) => { const vs = (1 + R.ea) * Math.sin(t * D2R), vc = Math.cos(t * D2R + R.eq), a = wrap360(Math.atan2(vs, vc) * R2D); return wrap180(Math.round(a / R.qd) * R.qd - t) * 60; }, 0, 360, 2));
      X.plotSet(1, pts((t) => ((R.ea / 2) * Math.sin(2 * t * D2R) + R.eq * Math.sin(t * D2R) ** 2) * R2D * 60, 0, 360, 2)); }
    else if (c === "tc") { X.chartCfg({ x: "T, °C", y: "E, мВ", type: "line", series: [{ n: "E(T), K төрөл (IEC 60584)", c: "#dc2626" }, { n: "Шугаман 41 мкВ/°C", c: "#94a3b8" }, { n: "Ажлын цэг", c: "#2563eb" }] });
      X.plotSet(0, pts(ek, -50, 1250, 25)); X.plotSet(1, pts((t) => 0.041 * t, -50, 1250, 50)); X.plotSet(2, hid("tc") ? [] : [[Q.tc.Th, +ek(Q.tc.Th).toFixed(3)]]); }
    else if (c === "rtd") { const R = Q.rtd;
      const e = (t, w3, sh) => { let d = 0, Rt; for (let i = 0; i < 3; i++) { Rt = rPt(t + d); const Rx = w3 ? Rt + R.RL : Rt + 2 * R.RL, It = R.Vx / (100 + Rx); d = sh ? It * It * Rt * 1000 / RTD_D : 0; }
        const Rx = w3 ? Rt + R.RL : Rt + 2 * R.RL, vr = R.Vx * Rx / (100 + Rx), vl = w3 ? R.Vx * (100 + R.RL) / (200 + R.RL) : R.Vx / 2, V = vr - vl + R.Vx / 2; return tPt(100 * V / (R.Vx - V)) - t; };
      X.chartCfg({ x: "T, °C", y: "Заалтын алдаа, °C", type: "line", series: [{ n: "2 утас (+ өөрөө халалт)", c: "#dc2626" }, { n: "3 утас (+ өөрөө халалт)", c: "#16a34a" }, { n: "Зөвхөн өөрөө халалт", c: "#f59e0b" }] });
      X.plotSet(0, pts((t) => e(t, false, true), -50, 200, 10)); X.plotSet(1, pts((t) => e(t, true, true), -50, 200, 10)); X.plotSet(2, pts((t) => { const Rt = rPt(t), It = R.Vx / (100 + Rt); return It * It * Rt * 1000 / RTD_D; }, -50, 200, 10)); }
    else { const f = +P.fr === 50 ? 50 : 400, Tm = 1000 / f, a = [], b = [];
      X.chartCfg({ x: "t, мс", y: "U, В", type: "line", series: [{ n: "Шулуутгасан (C-гүй)", c: "#94a3b8" }, { n: "Гаралт U_C", c: "#2563eb" }], lines: [] });
      for (let i = 0; i < 2 * RC_N; i += 10) { const t = +(i / RC_N * Tm).toFixed(4); a.push([t, +RB[i * 2].toFixed(3)]); b.push([t, +RB[i * 2 + 1].toFixed(3)]); } X.plotSet(0, a); X.plotSet(1, b); }
  }
  /* ---- дүрслэл ---- */
  function vis() {
    const c = ck(); for (const [k] of CK) { plM[k].emissive.copy(k === c ? CO2.on : CO2.off); plM[k].emissiveIntensity = k === c ? 0.35 : 0; }
    cxD.rotation.y = -Q.syn.th * D2R; crD.visible = !hid("syn"); rsD.rotation.y = -Q.res.th * D2R;
    htM.emissiveIntensity = clamp((Q.tc.Th - 200) / 900, 0, 1) * 1.6; capG.scale.y = clamp(0.25 + 0.25 * Math.cbrt(numIn(P.C, 10, 5000, 220) / 100), 0.25, 1.4);
    for (let i = 0; i < 6; i++) dio[i].visible = +P.ph !== 1 || i % 3 !== 2;
    setLead();
  }
  const CO2 = { on: X.col("#38bdf8"), off: X.col("#000000") };
  function scopeDraw() {
    const c = ck();
    scope.scr.set((g, W, H) => {
      const x0 = 50, y0 = 34, w = W - 70, h = H - 80; g.strokeStyle = "rgba(148,163,184,0.25)"; g.lineWidth = 1;
      for (let i = 0; i <= 10; i++) { g.beginPath(); g.moveTo(x0 + w * i / 10, y0); g.lineTo(x0 + w * i / 10, y0 + h); g.stroke(); } for (let j = 0; j <= 8; j++) { g.beginPath(); g.moveTo(x0, y0 + h * j / 8); g.lineTo(x0 + w, y0 + h * j / 8); g.stroke(); }
      const tr = (f, col, vmax) => { g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i <= 400; i++) { const v = f(i / 400), y = y0 + h / 2 - clamp(v / vmax, -1.1, 1.1) * h / 2; i ? g.lineTo(x0 + w * i / 400, y) : g.moveTo(x0 + w * i / 400, y); } g.stroke(); };
      if (c === "syn" || c === "res") {
        const V = c === "syn" ? Q.syn.v : [Q.res.vs, Q.res.vc], cols = ["#ef4444", "#f59e0b", "#22c55e"], vm = c === "syn" ? 18 : 6;
        tr((u) => (c === "syn" ? 26 : 7) * Math.SQRT2 * Math.sin(TAU * 2 * u) / (c === "syn" ? 2.2 : 1.2), "#64748b", vm);
        V.forEach((v, i) => tr((u) => v * Math.SQRT2 * Math.sin(TAU * 2 * u), cols[i], vm));
        txt(g, `400 Гц, 2 үе (5 мс) · ${c === "syn" ? "саарал — R1–R2 (÷2.2), улаан S1–S3, шар S3–S2, ногоон S2–S1" : "саарал — өдөөлт (÷1.2), улаан V_sin, шар V_cos"}`, 12, 18, { f: F(17, 700), c: "#cbd5e1" });
      } else if (c === "tc") { const T_ = Q.tc; tr((u) => T_.vo + T_.rip * Math.sin(TAU * 2 * u), "#38bdf8", 12); txt(g, `U_гаралт = ${nf(T_.vo, 3)} В${T_.sat ? " — ХАНАСАН (±12 В)" : ""}, 400 Гц пульсаци ${nf(T_.rip * 1000, 2)} мВ (CMRR ${T_.cmrr} дБ)`, 12, 18, { f: F(17, 700), c: T_.sat ? "#f87171" : "#cbd5e1" }); }
      else if (c === "rtd") { const R = Q.rtd; tr(() => R.vout * 1000, "#38bdf8", 200); txt(g, `Гүүрийн гаралт ${nf(R.vout * 1000, 2)} мВ (±200 мВ хүрээ), I = ${nf(R.It * 1000, 2)} мА`, 12, 18, { f: F(17, 700), c: "#cbd5e1" }); }
      else if (Q.rc) { const vm = 34; g.strokeStyle = "#64748b"; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 2 * RC_N; i += 4) { const y = y0 + h - RB[i * 2] / vm * h; i ? g.lineTo(x0 + w * i / (2 * RC_N), y) : g.moveTo(x0, y); } g.stroke();
        g.strokeStyle = "#38bdf8"; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 2 * RC_N; i += 4) { const y = y0 + h - RB[i * 2 + 1] / vm * h; i ? g.lineTo(x0 + w * i / (2 * RC_N), y) : g.moveTo(x0, y); } g.stroke();
        txt(g, `0–34 В · 2 үе (${+P.fr === 50 ? "40" : "5"} мс) · пульсаци ${nf(Q.rc.pp, 3)} В оргилоос оргил`, 12, 18, { f: F(17, 700), c: "#cbd5e1" }); }
    });
    dmm.scr.set((g, W) => {
      const L_ = []; const sg = (v) => `${v >= 0 ? "+" : "−"}${nf(Math.abs(v), 2)}`;
      if (c === "syn") { const v = Q.syn.v; L_.push(`S1–S3  ${sg(v[0])} В`, `S3–S2  ${sg(v[1])} В`, `S2–S1  ${sg(v[2])} В`, hid("syn") ? "CR: салгасан (даалгавар)" : `CR заалт ${nf(S.cr, 1)}°`); }
      else if (c === "res") { const R = Q.res; L_.push(`V_sin  ${sg(R.vs)} В`, `V_cos  ${sg(R.vc)} В`, hid("res") ? "R/D: ??? (даалгавар)" : `R/D θ̂ ${nf(R.ang, 3)}°`, hid("res") ? "" : `алдаа ${nf(R.err, 1)}′`); }
      else if (c === "tc") { const T_ = Q.tc; L_.push(`U_тп   ${nf(T_.vtc, 3)} мВ`, `U_гар  ${nf(T_.vo, 4)} В`, `T_блок ${nf(T_.Tc, 1)} °C`, hid("tc") ? "EGT: --- (даалгавар)" : `EGT   ${T_.sat ? "ХАНАСАН" : nf(T_.Tind, 1) + " °C"}`); }
      else if (c === "rtd") { const R = Q.rtd; L_.push(`U_гүүр ${nf(R.vout * 1000, 3)} мВ`, `I      ${nf(R.It * 1000, 2)} мА`, `P      ${nf(R.Pmw, 2)} мВт`, hid("rtd") ? "T: --- (даалгавар)" : `T_заалт ${nf(R.Th, 2)} °C`); }
      else if (Q.rc) L_.push(`U_дундаж ${nf(Q.rc.avg, 2)} В`, `ΔU_pp ${nf(Q.rc.pp, 3)} В`, `I_ачаалал ${hid("rect") ? "??? А" : nf(Q.rc.IL, 2) + " А"}`, `диод нээлттэй ${nf(Q.rc.cond * 100, 0)} %`);
      L_.forEach((s, i) => txt(g, s, 18, 34 + i * 46, { f: FM(28), c: "#a7f3d0" }));
      txt(g, CK.find((q) => q[0] === c)[1].split(":")[0].split(" ба ")[0], W - 14, 340, { f: F(18, 700), c: "#64748b", a: "right" });
    });
  }
  // «Таны хариу»: гулсуурын 0.1 алхмыг 1250 мужид гараар (утсан дээр) тааруулахад хэцүү тул тоон талбар давхар — хоёулаа P.ans-ийг өөрчилнө
  const ansBox = () => ust.box && ust.box.querySelector("[data-ans]");
  const ansShow = () => { const el = ansBox(); if (el && document.activeElement !== el) el.value = String(+P.ans || 0); };
  function renderUI() {
    uiMount(X, `<div style="font-size:12.5px;line-height:1.45"><div data-ci></div><label style="display:flex;gap:6px;align-items:center;margin-top:6px"><span>Таны хариу (тоогоор):</span><input type="number" step="any" min="${ANS_LO}" max="${ANS_HI}" data-ans value="${+P.ans || 0}" style="font:inherit;padding:6px 8px;min-height:36px;width:8em;border:1px solid #cbd5e1;border-radius:8px"></label></div>`,
      (box) => box.addEventListener("input", (e) => { const t = e.target; if (!t.matches || !t.matches("[data-ans]") || t.value === "") return; const v = +t.value; if (Number.isFinite(v)) { X.setParam("ans", clamp(v, ANS_LO, ANS_HI)); X.sync(); } }), ust);
    ust.k = {}; liveUI();
  }
  function liveUI() {
    if (!ust.box || !S) return; const c = ck(); let h = "";
    if (c === "tc") { const T_ = Q.tc;
      h = `<b>EGT сувгийн алдааны төсөв (°C, ${nf(T_.Th, 0)} °C-д, S = ${nf(T_.Sh * 1000, 1)} мкВ/°C)</b><table style="width:100%;border-collapse:collapse;font-size:12px">${T_.bud.map(([n, v]) => `<tr><td>${esc(n)}</td><td style="text-align:right">±${nf(v, 2)}</td></tr>`).join("")}` +
        `<tr style="font-weight:700"><td>RSS √Σe²</td><td style="text-align:right">±${nf(T_.rss, 2)}</td></tr><tr><td>Хамгийн муу Σ|e|</td><td style="text-align:right">±${nf(T_.wc, 2)}</td></tr></table>Шаардлага ±10 °C (сургалтын): <b>${T_.rss <= 10 ? "хангана" : "хангахгүй"}</b>` +
        `<br><b>E(T), мВ:</b> ${[0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100].map((t) => `${t}: ${ek(t).toFixed(3)}`).join(" · ")}`; }
    else if (c === "syn") { const s = Q.syn; h = `θ = atan2(V₁₃, (V₃₂ − V₂₁)/√3) = <b>${nf(s.ang, 1)}°</b> (Скотт-Т хувиргалт); талбарын харьцангуй далайц ${nf(s.amp * 100, 0)} % — 100 %-иас бага бол утасны гэмтэл.`; }
    else if (c === "res") { const s = Q.res; h = `R/D: ${s.nb} бит ⇒ 1 LSB = ${nf(s.qd * 60, 2)}′; ε = ${nf(s.ea * 100, 1)} %, δ = ${nf(s.eq * R2D, 2)}° ⇒ оргил алдаа ≈ ${nf((s.ea / 2 + s.eq) * R2D * 60, 1)}′`; }
    else if (c === "rtd") { const s = Q.rtd; h = `R(T) = ${nf(s.Rt, 3)} Ом, R_утас = ${nf(s.RL, 1)} Ом × ${s.w3 ? "3 (нэг нь гүүрний эсрэг гарт — нөхөгдөнө)" : "2 (цуваа — нэмэгдэнэ)"}; мэдрэмж ≈ ${nf(s.sens, 3)} мВ/°C; өөрөө халалт ΔT = P/δ = ${nf(s.Pmw, 2)}/${RTD_D} = ${nf(s.dTs, 3)} °C`; }
    else if (Q.rc) { const f = +P.fr === 50 ? 50 : 400, fr = (+P.ph === 1 ? 2 : 6) * f; h = `Пульсацийн давтамж f_r = ${+P.ph === 1 ? 2 : 6}·f = ${fr} Гц; ойролцоо ΔU ≈ I/(f_r·C) = ${hid("rect") ? "?" : nf(Q.rc.IL / (fr * numIn(P.C, 10, 5000, 220) * 1e-6), 3)} В; загвар ${nf(Q.rc.pp, 3)} В. ${+P.ph !== 1 ? "6 импульсийн C-гүй пульсаци ≈ 13.4 % (оргилын)." : ""}`; }
    setHTML(ust, "[data-ci]", h);
  }
  function init(fresh) { if (fresh) seed = newSeed(); r = rng(seed); S = { cr: numIn(P.th, 0, 360, 30), gE: 0.002 * (2 * r() - 1), cjE: 0.3 * (2 * r() - 1), vos: 0.04 * (2 * r() - 1), hid: null, rtdW: {}, rcF: {} }; cDirty = 1; calc(); }
  function rec() {
    const c = ck(); let row;
    if (c === "syn") { const s = Q.syn; row = ["Синхро", `θ ${hid("syn") ? "?" : nf(s.th, 1)}°, ${optIn(P.sf, SYN_F, "ok")}`, nf(s.v[0], 2), nf(s.v[1], 2), nf(s.v[2], 2), `atan2 → ${nf(s.ang, 1)}°`, hid("syn") ? "—" : `Δ ${nf(wrap180(s.ang - s.th), 1)}°`]; if (!hid("syn")) X.step(optIn(P.sf, SYN_F, "ok") === "ok" ? 0 : 1);
      if (optIn(P.sf, SYN_F, "ok") !== "ok") X.result(`<b>Синхрогийн гэмтэл (${esc(SYN_F.find((f) => f[0] === P.sf)[1])}):</b> ${P.sf === "s13" ? "S1 ↔ S3 солигдоход V₁₃ ба V₃₂ ↔ V₂₁ тэмдэг солигдож хүлээн авагч <b>эсрэг чиглэлд</b> (θ' = −θ) эргэнэ." : P.sf === "r12" ? "Роторын R1 ↔ R2 солигдоход бүх статорын хүчдэл фазын эсрэг болж заалт <b>180°</b> зөрнө." : "S2 тасрахад зөвхөн S1–S3 ороомгийн тэнхлэгийн дагуу талбар үүсч хүлээн авагч <b>±90°</b>-д наалдана; θ ≈ 0/180°-д момент бараг 0."}`); }
    else if (c === "res") { const s = Q.res; row = ["Резольвер", `ε ${nf(s.ea * 100, 1)} %, δ ${nf(s.eq * R2D, 2)}°, ${s.nb} бит`, nf(s.vs, 3), nf(s.vc, 3), "—", `θ̂ ${nf(s.ang, 3)}°`, `${nf(s.err, 1)}′`]; if (s.ea > 0 || s.eq > 0) { X.step(2); X.result(`<b>Резольверийн алдаа:</b> амплитудын тэнцвэргүй байдал ε = ${nf(s.ea * 100, 1)} % → (ε/2)·sin 2θ (2-р гармоник, оргил ${nf(s.ea / 2 * R2D * 60, 1)}′), ортогональ алдаа δ → δ·sin²θ (оргил ${nf(s.eq * R2D * 60, 1)}′). Квантчлал ±${nf(s.qd * 30, 2)}′.`); } }
    else if (c === "tc") { const s = Q.tc; row = ["Термопар", `R_G ${nf(numIn(P.rg, 50, 10000, 250), 0)} Ом (G ${nf(s.G, 1)}), CJC ${P.cjc ? "тийм" : "үгүй"}, ${s.cu ? "зэс" : "KX"}`, `${nf(s.vtc, 3)} мВ`, `${nf(s.vo, 3)} В`, `${nf(s.Tc, 0)} °C`, hid("tc") ? "?" : `${nf(s.Tind, 1)} °C`, hid("tc") ? "—" : `${nf(s.Tind - s.Th, 1)} °C · RSS ±${nf(s.rss, 1)}`];
      const fs = s.G * ek(1100) / 1000; if (Math.abs(fs - 10) <= 0.3) X.step(3);
      if (!P.cjc || s.cu) { X.step(4); X.result(`<b>${!P.cjc ? "Хүйтэн төгсгөлийн нөхөлтгүй" : "Зэс сунгах утас"}:</b> заалт ${nf(s.Tind, 1)} °C, жинхэнэ ${nf(s.Th, 0)} °C — алдаа ${nf(s.Tind - s.Th, 1)} °C. ${!P.cjc ? `Нөхөлтгүй үед U = E(T_h) − E(T_c) тул ≈ E(${nf(s.Tc, 0)})/S = ${nf(ek(s.Tc) / s.Sh, 1)} °C дутуу.` : `Зэс утас үед хүйтэн төгсгөл мэдрэгчийн толгой (${nf(s.Thd, 0)} °C) дээр шилжиж, CJC блокийн T-г нөхдөг тул ${nf((ek(s.Tc) - ek(s.Thd)) / s.Sh, 1)} °C алдаа.`}`); }
      else { X.step(7); X.result(`<b>Алдааны төсөв (${nf(s.Th, 0)} °C):</b> RSS ±${nf(s.rss, 2)} °C, хамгийн муу ±${nf(s.wc, 2)} °C (шаардлага ±10 °C — сургалтын). Бүрэлдэхүүн хамааралгүй гэж үзвэл RSS бодитой; хамгийн муу тохиолдол хэт консерватив. 1100 °C-д ${nf(fs, 2)} В гарна (10 В зорилт ↔ R_G = 49.4 кОм/(10/E(1100) − 1) = ${nf(49400 / (10000 / ek(1100) - 1), 1)} Ом).`); } }
    else if (c === "rtd") { const s = Q.rtd; row = ["RTD", `${s.w3 ? 3 : 2} утас, R_L ${nf(s.RL, 1)} Ом, U_ex ${nf(s.Vx, 1)} В`, `${nf(s.vout * 1000, 3)} мВ`, `${nf(s.It * 1000, 2)} мА`, `${nf(s.Pmw, 2)} мВт`, hid("rtd") ? "?" : `${nf(s.Th, 2)} °C`, hid("rtd") ? "—" : `${nf(s.err, 2)} °C`];
      S.rtdW[s.w3 ? 3 : 2] = 1; if (S.rtdW[2] && S.rtdW[3]) { X.step(5); X.result(`<b>RTD:</b> 2 утас үед 2R_L = ${nf(2 * s.RL, 1)} Ом нэмэгдэж ≈ ${nf(2 * s.RL / 0.385, 1)} °C алдаа; 3 утас үед утасны эсэргүүцэл гүүрний хөрш гарт орж нөхөгдөнө. Өөрөө халалт ${nf(s.dTs, 2)} °C — U_ex-ийг бууруулбал багасна, харин мэдрэмж (мВ/°C) U_ex-тэй пропорциональ буурна.`); } }
    else if (Q.rc) { const f = +P.fr === 50 ? 50 : 400; row = ["Шулуутгагч", `${+P.ph === 1 ? "1 фаз" : "3 фаз"}, ${f} Гц, C ${nf(numIn(P.C, 10, 5000, 220), 0)} мкФ`, `${nf(Q.rc.avg, 2)} В`, `${nf(Q.rc.pp, 3)} В`, hid("rect") ? "I ?" : `${nf(Q.rc.IL, 2)} А`, `f_r ${(+P.ph === 1 ? 2 : 6) * f} Гц`, `${nf(Q.rc.pp / Q.rc.avg * 100, 2)} %`];
      S.rcF[f] = 1; if (S.rcF[50] && S.rcF[400]) { X.step(6); X.result(`<b>400 ба 50 Гц:</b> ижил C-д пульсаци ≈ 8 дахин бага (ΔU ∝ 1/f_r) — иймээс онгоцны 400 Гц-ийн трансформатор, шүүлтүүр, TRU хөнгөн. 3 фазын 6 импульс f_r = 2400 Гц.`); } }
    X.row(row);
  }
  const I = {
    title: "Авионикийн дохио хувиргах хэлхээ: синхро/резольвер, EGT термопар ба хэмжих өсгөгч, RTD гүүр, 400 Гц шулуутгагч, алдааны төсөв",
    goal: "Синхро ба резольверийн гурван/хоёр утасны 400 Гц-ийн дохиог <b>өнцөг</b> болгож, утасны гэмтлийг оношилно; K термопарын EGT сувагт <b>хүйтэн төгсгөлийн нөхөлт</b>, сунгах утас, <b>хэмжих өсгөгчийн G, CMRR</b>-ийг сонгож <b>алдааны төсөв</b> (RSS ↔ хамгийн муу) гаргана; Pt100 гүүрт 2/3 утас, өөрөө халалтыг харьцуулна; 400 Гц-ийн шулуутгагчийн <b>пульсацыг</b> 50 Гц-тэй харьцуулж C-г сонгоно; далд утгыг хэмжилтээр тогтооно.",
    kit: ["Синхро CX → CR (26 В 400 Гц), резольвер + R/D хувиргагч", "K төрлийн EGT термопар, халаагч блок, изотерм холболтын блок (CJC), хэмжих өсгөгч", "Pt100 мэдрэгч, Уитстоны гүүр", "3 фазын трансформатор, 4/6 диодын гүүр, конденсатор", "Осциллограф, фаз мэдрэх DMM"],
    theory: "<p><b>Синхро:</b> ротор U_R·sin ωt-ээр өдөөгдөж статорын шугам–шугамын хүчдэл U₁₃ = E·sin θ, U₃₂ = E·sin(θ + 120°), U₂₁ = E·sin(θ + 240°) (E = 11.8 В — сургалтын); тэмдэг нь лавлах дохиотой фазтай (+) эсвэл эсрэг (−). Скотт-Т: V_sin = U₁₃, V_cos = (U₃₂ − U₂₁)/√3 ⇒ <b>θ = atan2(V_sin, V_cos)</b>. <b>Резольвер:</b> V_sin = kE(1 + ε)sin θ, V_cos = kE·cos(θ + δ) ⇒ алдаа ≈ (ε/2)·sin 2θ + δ·sin²θ; R/D-ийн нягтрал 360°/2ⁿ.</p>" +
      "<p><b>Термопар (IEC 60584):</b> U = E(T_h) − E(T_ref); хүйтэн төгсгөлийн нөхөлт E(T_c)-г нэмнэ ⇒ E(T_h). Сунгах утас нь термопартай ижил материал (KX) байх ёстой — зэс утас хүйтэн төгсгөлийг мэдрэгчийн толгой руу шилжүүлнэ. <b>Хэмжих өсгөгч:</b> G = 1 + 49.4 кОм/R_G, синфаз дохио гаралтад G·U_cm·10^(−CMRR/20) болж орно. S = dE/dT ≈ 41 мкВ/°C.</p>" +
      "<p><b>Pt100 (IEC 60751):</b> R(t) = 100(1 + At + Bt²) [+ C(t − 100)t³, t &lt; 0], A = 3.9083·10⁻³, B = −5.775·10⁻⁷. Гүүр: U = U_ex[R_x/(R₂ + R_x) − R₃/(R₁ + R₃)]; 2 утас — R_x = R_t + 2R_L; 3 утас — нэг R_L эсрэг гарт орж нөхөгдөнө. Өөрөө халалт ΔT = I²R/δ (δ = 8 мВт/°C — сургалтын).</p>" +
      "<p><b>Шулуутгагч:</b> 1 фаз бүтэн долгион f_r = 2f, 3 фаз 6 импульс f_r = 6f (400 Гц-д 2400 Гц), ΔU ≈ I/(f_r·C); загвар нь диодын 0.7 В, R_s = 0.12 Ом-той тоон интегралчлал. <b>Алдааны төсөв:</b> хамааралгүй бүрэлдэхүүнд RSS = √Σe², хамгийн муу = Σ|e|.</p>" +
      "<p class='lab-muted'>Синхрогийн хүчдэл, R_G томьёо, хүлцэл, δ, трансформаторын хүчдэл — сургалтын утга; бодит хэрэглээнд үйлдвэрлэгчийн өгөгдлийг ашиглана.</p>",
    safety: "26 В ба 115 В 400 Гц-ийн лавлах хүчдэлтэй синхрогийн хэлхээнд тэжээлтэй үед утас салгахгүй (ротор задгай бол статорт өндөр хүчдэл үүснэ). Халаагч блок ба EGT мэдрэгч 1000 °C хүрнэ — дулааны бээлий, хавчуур ашиглана. Шулуутгагчийн конденсаторыг ажилласны дараа резистороор цэнэггүйжүүлж, туйлыг (электролит) зөв холбоно. Термопарын сунгах утсыг солихдоо өнгөний кодыг (IEC 60584-3) шалгана. Энэ загвар бодит засварт ашиглагдахгүй.",
    steps: ["Синхрогийн роторыг эргүүлж 3 хүчдэлийг хэмжин θ-г atan2-оор тооцно", "Синхрогийн утасны гэмтлийг (тасралт, солилт) хүлээн авагчийн заалтаар тайлбарлана", "Резольверийн ε, δ-ийн өнцгийн алдааг (2-р гармоник) хэмжинэ", "EGT өсгөгчийн R_G-г 1100 °C-д 10 В гаргахаар сонгоно",
      "Хүйтэн төгсгөлийн нөхөлтгүй ба зэс сунгах утасны алдааг үнэлнэ", "RTD-ийн 2 ба 3 утасны холболт, өөрөө халалтыг харьцуулна", "400 Гц ба 50 Гц-ийн пульсацыг харьцуулна", "EGT сувгийн алдааны төсвийг RSS ба хамгийн муугаар гаргана", "Далд утгыг хэмжилтээр тодорхойлж шалгуулна"],
    params: [
      { k: "ckt", n: "Хэлхээ", opts: CK, v: "syn" },
      { k: "th", n: "Роторын өнцөг θ (синхро, резольвер)", u: "°", min: 0, max: 359.5, step: 0.5, v: 30 },
      { k: "sf", n: "Синхрогийн утас", opts: SYN_F, v: "ok" },
      { k: "ea", n: "Резольвер: амплитудын тэнцвэргүй ε", u: "%", min: 0, max: 5, step: 0.1, v: 0 },
      { k: "eq", n: "Резольвер: ортогональ алдаа δ", u: "°", min: 0, max: 2, step: 0.05, v: 0 },
      { k: "bits", n: "R/D нягтрал", opts: [[10, "10 бит"], [12, "12 бит"], [14, "14 бит"], [16, "16 бит"]], v: 12 },
      { k: "Th", n: "EGT (халуун төгсгөл)", u: "°C", min: 0, max: 1200, step: 5, v: 650 },
      { k: "Tc", n: "Холболтын блокийн T (хүйтэн төгсгөл)", u: "°C", min: -40, max: 120, step: 1, v: 35 },
      { k: "cjc", n: "Хүйтэн төгсгөлийн нөхөлт (CJC)", bool: true, v: true },
      { k: "ext", n: "Сунгах утас", opts: [["kx", "KX (хромель/алюмель) — зөв"], ["cu", "Зэс — буруу"]], v: "kx" },
      { k: "Thd", n: "Мэдрэгчийн толгойн T (зэс утсанд)", u: "°C", min: 20, max: 300, step: 5, v: 150 },
      { k: "rg", n: "Өсгөлтийн резистор R_G", u: "Ом", min: 100, max: 2000, step: 1, v: 250 },
      { k: "vcm", n: "Синфаз саад (400 Гц) U_cm", u: "В", min: 0, max: 5, step: 0.1, v: 1 },
      { k: "cmrr", n: "Өсгөгчийн CMRR", opts: [[80, "80 дБ"], [100, "100 дБ"], [120, "120 дБ"]], v: 100 },
      { k: "Tr", n: "RTD-ийн орчны T", u: "°C", min: -50, max: 200, step: 1, v: 80 },
      { k: "wire", n: "RTD холболт", opts: [["2", "2 утас"], ["3", "3 утас"]], v: "2" },
      { k: "rl", n: "Нэг утасны эсэргүүцэл R_L", u: "Ом", min: 0, max: 10, step: 0.1, v: 2 },
      { k: "vex", n: "Гүүрний өдөөлт U_ex", u: "В", min: 0.5, max: 5, step: 0.1, v: 2.5 },
      { k: "ph", n: "Шулуутгагч", opts: [[3, "3 фаз, 6 импульс"], [1, "1 фаз, бүтэн долгион"]], v: 3 },
      { k: "fr", n: "Сүлжээний давтамж", opts: [[400, "400 Гц (онгоц)"], [50, "50 Гц (харьцуулах)"]], v: 400 },
      { k: "C", n: "Шүүлтүүрийн конденсатор C", u: "мкФ", min: 10, max: 3300, step: 10, v: 220 },
      { k: "il", n: "Ачааллын гүйдэл", u: "А", min: 0.1, max: 5, step: 0.1, v: 2 },
      { k: "ans", n: "Таны хариу (θ °, T °C эсвэл I А)", min: ANS_LO, max: ANS_HI, step: 0.1, v: 0 },
    ],
    actions: [{ k: "rec", n: "Хэмжиж бүртгэх", icon: "rec", pri: true }, { k: "rnd", n: "Далд утгын даалгавар", icon: "bolt" }, { k: "chk", n: "Хариуг шалгах", icon: "check" }, { k: "clr", n: "Даалгаврыг цуцлах", icon: "x" }],
    chart: { x: "θ, °", y: "U, В", type: "line", series: [{ n: "S1–S3" }, { n: "S3–S2" }, { n: "S2–S1" }] },
    cols: ["Хэлхээ", "Тохиргоо", "Хэмжилт 1", "Хэмжилт 2", "Хэмжилт 3", "Үр дүн", "Алдаа / дүгнэлт"],
    view: { pos: [-0.2, 7.6, 14.8], target: [-0.2, 1.0, -0.4] },
    reset() { init(false); renderUI(); X.result(null); chart(); vis(); scopeDraw(); },
    onParam(k) {
      if (!S) return;
      if (k === "ans") { ansShow(); return; }
      if (["ph", "fr", "C", "il"].includes(k)) cDirty = 1;
      if (k === "ckt") { cDirty = 1; renderUI(); }
      calc(); vis(); if (k !== "th" || ["syn", "res"].includes(ck())) chart();
    },
    onAction(k) {
      if (!S) return; const c = ck();
      if (k === "rec") rec();
      else if (k === "rnd") {
        const v = c === "syn" || c === "res" ? Math.round(r() * 7200) / 20 : c === "tc" ? 300 + Math.round(r() * 160) * 5 : c === "rtd" ? -20 + Math.round(r() * 180) : 0.5 + Math.round(r() * 35) / 10;
        S.hid = { ck: c, v }; if (c === "rect") cDirty = 1; calc(); chart(); vis();
        X.note({ syn: "Далд θ: CR салгагдсан. DMM-ийн 3 хүчдэлээр θ-г тооцоод «Таны хариу»-д оруул", res: "Далд θ: V_sin, V_cos-оос θ-г тооцоол", tc: "Далд EGT: U_гар, G ба E(T) хүснэгтээр T-г тооцоол", rtd: "Далд T: гүүрний гаралтаас R ба T-г тооцоол", rect: "Далд ачааллын гүйдэл: ΔU_pp ≤ 0.5 В байх хамгийн бага C-г сонгоод «Хариуг шалгах»" }[c]);
      }
      else if (k === "chk") {
        if (!S.hid || S.hid.ck !== c) { X.note("Энэ хэлхээнд эхлээд «Далд утгын даалгавар»", true); return; }
        let ok, msg; const a = numIn(P.ans, ANS_LO, ANS_HI, 0), v = S.hid.v;
        if (c === "syn" || c === "res") { ok = Math.abs(wrap180(a - v)) <= 1; msg = `θ = ${nf(v, 2)}°, таны хариу ${nf(a, 1)}° (±1°)`; }
        else if (c === "tc") { ok = Math.abs(a - v) <= 3; msg = `EGT = ${nf(v, 1)} °C, таны хариу ${nf(a, 1)} °C (±3 °C)`; }
        else if (c === "rtd") { ok = Math.abs(a - v) <= 1; msg = `T = ${nf(v, 1)} °C, таны хариу ${nf(a, 1)} °C (±1 °C; утас, өөрөө халалтын алдааг тооцох)`; }
        else { let lo = 10, hi = 20000; for (let i = 0; i < 16; i++) { const m = Math.sqrt(lo * hi); if (rectSim(+P.ph === 1 ? 1 : 3, +P.fr === 50 ? 50 : 400, m, v, null).pp <= 0.5) hi = m; else lo = m; }
          const Cs = numIn(P.C, 10, 5000, 220); ok = Q.rc.pp <= 0.5 && Cs <= 1.6 * hi; msg = `I = ${nf(v, 1)} А, хамгийн бага C ≈ ${nf(hi, 0)} мкФ; таны C = ${nf(Cs, 0)} мкФ, ΔU = ${nf(Q.rc.pp, 3)} В${Q.rc.pp > 0.5 ? " (шаардлага хангахгүй)" : Cs > 1.6 * hi ? " (хэт том — жин, эзлэхүүн)" : ""}`; }
        X.result(`<b>Даалгавар ${ok ? "зөв" : "буруу"}:</b> ${msg}.`); X.row([CK.find((q) => q[0] === c)[1].split(":")[0], "Далд даалгавар", "—", "—", "—", nf(a, 1), ok ? "зөв" : "буруу"]);
        if (ok) { X.step(8); S.hid = null; calc(); chart(); vis(); }
      }
      else if (k === "clr") { S.hid = null; cDirty = 1; calc(); chart(); vis(); }
    },
    tick(dt) {
      if (!S) return; dt = Math.min(0.05, dt);
      const e = wrap180(Q.syn.ang - S.cr); S.cr = wrap360(S.cr + clamp(0.8 * Q.syn.amp * Math.sin(e * D2R) * R2D, -120, 120) * dt);
      crD.rotation.y = -S.cr * D2R;
      if (gO(dt)) { if (dirty || ck() === "syn") { scopeDraw(); dirty = 0; } } if (gUI(dt)) liveUI();
    },
    read() {
      if (!S) return []; const c = ck();
      if (c === "syn") return [["U₁₃ / U₃₂ / U₂₁", Q.syn.v.map((v) => nf(v, 2)).join(" / "), "В"], ["θ (atan2)", nf(Q.syn.ang, 1), "°"], ["CR заалт", hid("syn") ? "—" : nf(S.cr, 1), "°"]];
      if (c === "res") return [["V_sin / V_cos", `${nf(Q.res.vs, 3)} / ${nf(Q.res.vc, 3)}`, "В"], ["θ̂ (R/D)", hid("res") ? "—" : nf(Q.res.ang, 3), "°"], ["Алдаа", hid("res") ? "—" : nf(Q.res.err, 1), "нум.мин"]];
      if (c === "tc") return [["U_термопар", nf(Q.tc.vtc, 3), "мВ"], ["G", nf(Q.tc.G, 1)], ["U_гаралт", nf(Q.tc.vo, 3), "В"], ["EGT заалт", hid("tc") ? "—" : nf(Q.tc.Tind, 1), "°C"], ["RSS / хамгийн муу", `±${nf(Q.tc.rss, 1)} / ±${nf(Q.tc.wc, 1)}`, "°C"]];
      if (c === "rtd") return [["R(T)", nf(Q.rtd.Rt, 3), "Ом"], ["U_гүүр", nf(Q.rtd.vout * 1000, 3), "мВ"], ["T заалт", hid("rtd") ? "—" : nf(Q.rtd.Th, 2), "°C"], ["Өөрөө халалт", nf(Q.rtd.dTs, 3), "°C"]];
      return Q.rc ? [["U_дундаж", nf(Q.rc.avg, 2), "В"], ["ΔU_pp", nf(Q.rc.pp, 3), "В"], ["Пульсаци", nf(Q.rc.pp / Q.rc.avg * 100, 2), "%"]] : [];
    },
    busy: () => false,
    snap: () => S ? { seed, hid: S.hid } : { seed },
    load(s) {
      if (!s || !S) return;
      const sd = seedIn(s.seed, seed); if (sd !== seed) { seed = sd; init(false); }
      const h = s.hid && typeof s.hid === "object" ? s.hid : null; S.hid = h && CK.some((q) => q[0] === h.ck) && Number.isFinite(+h.v) ? { ck: h.ck, v: clamp(+h.v, -50, 1200) } : null;
      cDirty = 1; calc(); chart(); vis();
    },
    dispose() { lead.g.dispose(); lead.l.material.dispose(); },
  };
  return I;
};

/* ======================= bite — BITE, CMC, гэмтэл хайх мод, TDR, MEL ======================= */
// LRU (сургалтын): нэр, ATA, сэлбэгийн өртөг (мянган нэгж), MEL: суурилуулсан / нислэгт шаардлагатай, ангилал
const BT_LRU = [
  { k: "adc1", n: "ADC 1", d: "Агаарын өгөгдлийн компьютер 1", ata: "34-11", cost: 38, inst: 2, req: 1, cat: "C" }, { k: "adc2", n: "ADC 2", d: "Агаарын өгөгдлийн компьютер 2", ata: "34-11", cost: 38, inst: 2, req: 1, cat: "C" },
  { k: "vhf1", n: "VHF 1", d: "VHF холбооны дамжуулагч–хүлээн авагч 1", ata: "23-12", cost: 12, inst: 3, req: 2, cat: "C" }, { k: "xpdr1", n: "ATC 1", d: "ATC/Mode S транспондер 1", ata: "34-52", cost: 22, inst: 2, req: 1, cat: "C" },
  { k: "dme1", n: "DME 1", d: "Зай хэмжих төхөөрөмж 1", ata: "34-51", cost: 18, inst: 2, req: 1, cat: "C" }, { k: "wxr", n: "WXR", d: "Цаг уурын радар", ata: "34-41", cost: 60, inst: 1, req: 0, cat: "C", cond: "маршрутад аадар бороо (CB) таамаглаагүй үед" },
  { k: "fwc1", n: "FWC 1", d: "Нислэгийн анхааруулгын компьютер 1", ata: "31-52", cost: 50, inst: 2, req: 2, cat: "—" }, { k: "dmc1", n: "DMC 1", d: "Дэлгэцийн удирдлагын компьютер 1", ata: "31-62", cost: 45, inst: 3, req: 2, cat: "C" }];
const BT_W = [
  { k: "w1", n: "W1: ADC 1 → DMC 1 (ARINC 429)", from: "adc1", L: 7.4, cons: [[3.1, "P/J 12"]], end: "J4 · DMC 1" },
  { k: "w2", n: "W2: ADC 2 → DMC 1 (нөөц оролт)", from: "adc2", L: 9.6, cons: [[4.6, "P/J 18"]], end: "J5 · DMC 1" },
  { k: "w3", n: "W3: ADC 1 → ATC 1 (баро өндөр, label 203)", from: "adc1", L: 12.8, cons: [[3.1, "P/J 12"], [8.7, "P/J 25"]], end: "J7 · ATC 1" },
  { k: "w4", n: "W4: RMP 1 → VHF 1 (давтамж)", from: "vhf1", L: 15.2, cons: [[6.0, "P/J 30"]], end: "J11 · RMP 1" }];
const BT_CON = [["none", "—"], ["P/J 12", "P/J 12 (даралтын хаалт)"], ["P/J 18", "P/J 18"], ["P/J 25", "P/J 25 (шалны доор)"], ["P/J 30", "P/J 30"]];
const BT_FT = [{ k: "adc1", t: "lru", lru: "adc1", mel: "adc1" }, { k: "dmc1", t: "lru", lru: "dmc1", mel: "dmc1" }, { k: "vhf1", t: "lru", lru: "vhf1", mel: "vhf1" }, { k: "wxr", t: "lru", lru: "wxr", mel: "wxr" },
  { k: "fwc1", t: "lru", lru: "fwc1", mel: "fwc1" }, { k: "xpdr1", t: "lru", lru: "xpdr1", mel: "xpdr1" }, { k: "w1o", t: "wire", w: "w1", kind: 1, mel: "dmc1" }, { k: "w3s", t: "wire", w: "w3", kind: -1, mel: "xpdr1" },
  { k: "w4o", t: "wire", w: "w4", kind: 1, mel: "vhf1" }, { k: "pj12", t: "con", con: "P/J 12", mel: "dmc1" }];
const BT_VF = 0.71, BT_TAT = 90, BT_NT = 640, BT_TMAX = 160;
const tdrT = (d, vf) => 2 * d / (vf * C0) * 1e9;
M.bite = (X) => {
  const P = X.p, ust = { box: null, k: {} };
  let seed = newSeed(), r = rng(seed), S = null;
  const gV = gate(10), tr = new Float32Array(BT_NT), nz = new Float32Array(BT_NT);
  const lruOf = (k) => BT_LRU.find((l) => l.k === k) || BT_LRU[0], wOf = (k) => BT_W.find((w) => w.k === k) || BT_W[0];
  /* ---- 3D: авионикийн тавиур ---- */
  X.add(X.box(5.9, 0.12, 2.9, "#475569", { m: 0.5 }), -4.45, 0.0, -1.2); X.add(X.box(5.9, 0.12, 2.9, "#475569", { m: 0.5 }), -4.45, 2.1, -1.2); X.add(X.box(5.9, 0.12, 2.9, "#475569", { m: 0.5 }), -4.45, 4.15, -1.2);
  for (const x of [-7.35, -1.55]) X.add(X.box(0.12, 4.3, 2.9, "#64748b", { m: 0.5 }), x, 0, -1.2);
  const LR = {};
  BT_LRU.forEach((l, i) => {
    const g = new T.Group(), x = -6.5 + (i % 4) * 1.38, y = i < 4 ? 0.12 : 2.22; X.add(g, x, y, -1.2);
    const body = X.box(1.25, 1.75, 2.5, own(X, "#374151", { m: 0.4, r: 0.5 })); g.add(body);
    g.add(at(X.box(1.27, 1.77, 0.06, "#9ca3af", { m: 0.5 }), 0, -0.01, 1.25));
    g.add(at(X.box(0.7, 0.08, 0.12, "#111827"), 0, 1.45, 1.33));
    const t = X.text(l.n, { w: 0.9, size: 56, color: "#0f172a" }); t.position.set(0, 1.05, 1.29); g.add(t);
    const lm = own(X, "#14532d", { e: "#22c55e", ei: 0.8 }), led = X.sphere(0.07, lm, { seg: 10 }); led.position.set(0.38, 0.35, 1.3); g.add(led);
    const selM = own(X, "#38bdf8", { e: "#38bdf8", ei: 0.9 }), sel = X.box(1.32, 0.05, 0.08, selM); sel.position.set(0, -0.04, 1.3); g.add(sel);
    X.tag(body, `${l.n} — ${l.d} (ATA ${l.ata}); дарж сонгоно`, () => { X.setParam("lru", l.k); I.onParam("lru"); });
    LR[l.k] = { g, lm, sel, z0: -1.2 };
  });
  /* ---- утасны багц (TDR) ---- */
  const WR = {};
  BT_W.forEach((w, j) => {
    const L0 = LR[w.from].g.position, y = 4.55 + j * 0.16, z = -2.7 + j * 0.06, xe = -1.0 + 8.4 * w.L / 15.2;
    const pts = [new T.Vector3(L0.x, L0.y + 0.9, -2.5), new T.Vector3(L0.x, y, z), new T.Vector3(-1.2, y, z), new T.Vector3((xe - 1.2) / 2 - 0.6, y + 0.1, z), new T.Vector3(xe, y, z)];
    const curve = new T.CatmullRomCurve3(pts, false, "catmullrom", 0.05), m = own(X, "#334155", { e: "#000000", r: 0.5 });
    const tube = new T.Mesh(new T.TubeGeometry(curve, 80, 0.045, 6, false), m); X.g.add(tube); X.tag(tube, `${w.n}, ${w.L} м (MIL-W-22759 маягийн хос мушгиа экрантай, v_p ≈ 0.71·c — сургалтын)`);
    for (const [d, nm] of w.cons) { const p = curve.getPointAt(d / w.L), c = X.cyl(0.1, 0.1, 0.22, "#9ca3af", { m: 0.7 }); c.rotation.z = Math.PI / 2; c.position.copy(p); X.g.add(c); X.tag(c, `${nm} холбогч — ${d} м`); }
    const pe = curve.getPointAt(1), eb = X.box(0.4, 0.4, 0.3, "#1f2937"); eb.position.set(pe.x + 0.2, pe.y - 0.2, pe.z); X.g.add(eb); X.tag(eb, w.end);
    const fm = X.sphere(0.12, own(X, "#ef4444", { e: "#ef4444", ei: 0.8 }), { seg: 12 }); fm.visible = false; X.g.add(fm);
    WR[w.k] = { curve, m, fm };
  });
  X.label("Утасны багц: W1–W4 (TDR-ээр зай хэмжинэ)", [2.8, 5.35, -2.6]);
  const cmc = X.device({ w: 3.9, h: 2.9, d: 1.0, color: "#cbd5e1", screen: { w: 3.6, h: 2.36, y: 1.6, px: 460, bg: "#030712", fg: "#4ade80" }, label: "CMC · MCDU" }); X.add(cmc.g, 0.3, 0, 1.4, 0.1);
  X.tag(cmc.g, "Төвлөрсөн засварын компьютер (CMC) — өмнөх нислэгийн гэмтлийн мэдээ (ATA, LRU, HARD/INTM)");
  const tdr = X.device({ w: 3.6, h: 2.5, d: 1.0, color: "#f59e0b", screen: { w: 3.2, h: 1.8, y: 1.45, px: 520, bg: "#05080f" }, label: "TDR" }); X.add(tdr.g, 4.7, 0, 1.3, -0.15);
  X.tag(tdr.g, "Хугацааны домэйны рефлектометр (TDR): импульс илгээж ойлтын хугацаагаар зай d = v_p·t/2");
  /* ---- загвар ---- */
  const ft = () => S.ft, active = () => S && !S.fixed;
  function msgs() {
    const f = ft(), o = []; if (!active()) return o;
    const add = (ata, src, txt_, cls) => o.push([ata, src, txt_, cls]);
    switch (f.k) {
      case "adc1": add("34-11", "ADC 1", "ДОТООД ГЭМТЭЛ (CPU/ДАРАЛТЫН МЭДРЭГЧ)", "HARD"); add("31-62", "DMC 1", "ADC 1-ЭЭС ӨГӨГДӨЛ ИРЭХГҮЙ (W1)", "HARD"); add("34-52", "ATC 1", "ADC 1-ЭЭС ӨНДӨР ИРЭХГҮЙ (W3)", "HARD"); break;
      case "dmc1": add("31-62", "DMC 1", "ADC 1-ЭЭС ӨГӨГДӨЛ ИРЭХГҮЙ (W1)", "HARD"); add("31-62", "DMC 1", "ADC 2-ООС ӨГӨГДӨЛ ИРЭХГҮЙ (W2)", "HARD"); break;
      case "vhf1": add("23-12", "VHF 1", "TX/RX ГЭМТЭЛ (PLL ТҮГЖИГДЭХГҮЙ)", "HARD"); break;
      case "wxr": add("34-41", "WXR", "ДАМЖУУЛАГЧИЙН ХҮЧ БАГА", "HARD"); break;
      case "fwc1": add("31-52", "FWC 1", "ДОТООД ГЭМТЭЛ (WATCHDOG)", "HARD"); break;
      case "xpdr1": add("34-52", "ATC 1", "ДОТООД ГЭМТЭЛ (ДАМЖУУЛАГЧ)", "HARD"); break;
      case "w1o": add("31-62", "DMC 1", "ADC 1-ЭЭС ӨГӨГДӨЛ ИРЭХГҮЙ (W1)", "HARD"); break;
      case "w3s": add("34-52", "ATC 1", "ADC 1-ЭЭС ӨНДӨР ИРЭХГҮЙ (W3)", "HARD"); break;
      case "w4o": add("23-12", "VHF 1", "RMP 1-ЭЭС ДАВТАМЖ ИРЭХГҮЙ (W4)", "HARD"); break;
      case "pj12": add("31-62", "DMC 1", "ADC 1 ӨГӨГДӨЛ ҮЕ ҮЕ ТАСАРНА (W1) ×4", "INTM"); add("34-52", "ATC 1", "ADC 1 ӨНДӨР ҮЕ ҮЕ (W3) ×2", "INTM"); break;
    }
    return o;
  }
  const ibitFail = (k) => active() && ft().t === "lru" && ft().lru === k;
  const melOK = (k) => { const l = lruOf(k); return l.inst - 1 >= l.req && !(k === "wxr" && P.ts); };
  // TDR-ийн муруй: илгээх импульс + холбогчийн бага ойлт + гэмтэл (+1 нээлттэй, −1 богино) + төгсгөл (салгасан, +1); сулрал, тархалт
  function trace(wk) {
    const w = wOf(wk), f = ft(), refl = [];
    let stop = w.L, stopG = 1;
    if (active() && f.t === "wire" && f.w === wk) { stop = S.fd; stopG = f.kind; }
    for (const [d, nm] of w.cons) if (d < stop) refl.push([d, active() && f.t === "con" && nm === f.con ? 0.24 : 0.035]);
    for (const d of S.spl[wk] || []) if (d < stop) refl.push([d, 0.025]);
    refl.push([stop, stopG]);
    const dt = BT_TMAX / BT_NT;
    for (let i = 0; i < BT_NT; i++) {
      const t = i * dt; let v = Math.exp(-0.5 * (t / 0.9) ** 2) + nz[i];
      for (const [d, g] of refl) { const t0 = tdrT(d, BT_VF), sg = 0.9 + 0.12 * d; v += g * Math.exp(-0.04 * d) * Math.exp(-0.5 * ((t - t0) / sg) ** 2) * 0.9 / sg; }
      tr[i] = v;
    }
  }
  function newFault() {
    seed = newSeed(); r = rng(seed); begin();
  }
  function begin() {
    const f = BT_FT[Math.floor(r() * BT_FT.length) % BT_FT.length], w = f.t === "wire" ? wOf(f.w) : null;
    let fd = 0; if (w) { do { fd = +(0.8 + r() * (w.L - 1.6)).toFixed(2); } while (w.cons.some(([d]) => Math.abs(d - fd) < 0.6)); }
    S = { ft: f, fd, fixed: 0, ops: 0, t: 0, cost: 0, nff: 0, cmc: 0, ibit: {}, tdrW: {}, swapped: {}, spl: {}, anim: null, dec: null, found: 0, cal: 0 };
    for (let i = 0; i < BT_NT; i++) nz[i] = 0.006 * r.g();
    X.clearRows(); X.result(null); trace(optIn(P.tw, BT_W.map((q) => [q.k]), "w1")); for (const k in WR) { const m = WR[k].fm.material; m.color.copy(CO3.red); m.emissive.copy(CO3.red); WR[k].fm.visible = false; }
    for (const k in LR) LR[k].g.position.z = LR[k].z0; drawAll();
  }
  function act(min, cost, what, obj, res_, nff) { S.t += min; S.cost += cost; X.row([nf(S.t, 0), what, obj, res_, nf(cost, 1), nff ? "NFF" : ""]); }
  const lruSel = () => optIn(P.lru, BT_LRU.map((l) => [l.k]), "adc1"), wSel = () => optIn(P.tw, BT_W.map((q) => [q.k]), "w1");
  const curD = () => numIn(P.vf, 0.5, 0.95, 0.7) * C0 * numIn(P.tc, 0, BT_TMAX, 0) * 1e-9 / 2;
  function cursorCheck() {
    if (!S.tdrW[wSel()]) return; const w = wOf(wSel()), f = ft(), tc = numIn(P.tc, 0, BT_TMAX, 0), d = curD();
    const blocked = active() && f.t === "wire" && f.w === w.k;
    if (!blocked && Math.abs(tc - tdrT(w.L, BT_VF)) < 1.5 && Math.abs(d - w.L) <= 0.15 && !S.cal) { S.cal = 1; X.step(2); X.note(`v_p тохирлоо: төгсгөлийн ойлт ${nf(tc, 1)} нс → ${nf(d, 2)} м ≈ ${w.L} м (VF ${nf(+P.vf, 3)})`); }
    if (blocked && Math.abs(tc - tdrT(S.fd, BT_VF)) < 1.5 && Math.abs(d - S.fd) <= 0.3 && !S.found) {
      S.found = 1; X.step(3); WR[w.k].fm.position.copy(WR[w.k].curve.getPointAt(S.fd / w.L)); WR[w.k].fm.visible = true;
      X.result(`<b>Гэмтэл олдлоо:</b> ${esc(w.n)} дээр t = ${nf(tc, 1)} нс ⇒ d = v_p·t/2 = ${nf(+P.vf, 3)}·c·t/2 = <b>${nf(d, 2)} м</b>. Ойлт <b>${f.kind > 0 ? "эерэг (Γ ≈ +1) — нээлттэй хэлхээ (тасралт)" : "сөрөг (Γ ≈ −1) — богино холбоо (экран/газартай)"}</b>; түүнээс цаашхи холбогч, төгсгөлийн ойлт харагдахгүй. «Засах байрлал»-ыг тавиад утсыг залга.`);
    }
  }
  /* ---- зураг ---- */
  function drawAll() { drawCMC(); drawTDR(); chart(); vis(); liveUI(); }
  function drawCMC() {
    cmc.scr.set((c, W, H) => {
      txt(c, "CMC · ӨМНӨХ НИСЛЭГИЙН ГЭМТЭЛ", 12, 20, { f: FM(20), c: "#e2e8f0" });
      const m = S.cmc ? msgs() : null;
      if (!S.cmc) txt(c, "«CMC: гэмтлийн мэдээ унших»", 12, 70, { f: F(21, 700), c: "#94a3b8" });
      else if (!m.length) txt(c, "ГЭМТЭЛГҮЙ — NO FAULTS", 12, 70, { f: FM(22), c: "#4ade80" });
      else m.forEach(([ata, src, s, cls], i) => { txt(c, `${ata} ${src} · ${cls}`, 12, 56 + i * 52, { f: FM(20), c: cls === "HARD" ? "#f87171" : "#fbbf24" }); txt(c, s, 20, 80 + i * 52, { f: FM(16), c: "#e2e8f0" }); });
      const ib = Object.entries(S.ibit).slice(-4); ib.forEach(([k, v], i) => txt(c, `IBIT ${lruOf(k).n}: ${v}`, 12 + (i % 2) * 228, 216 + Math.floor(i / 2) * 26, { f: FM(18), c: v === "PASS" ? "#4ade80" : "#f87171" }));
      txt(c, `t = ${nf(S.t, 0)} / ${BT_TAT} мин · ${nf(S.cost, 1)} мян.нэгж · NFF ${S.nff}`, 12, H - 16, { f: FM(17), c: S.t > BT_TAT ? "#f87171" : "#94a3b8" });
    });
  }
  function drawTDR() {
    const w = wOf(wSel()), vf = numIn(P.vf, 0.5, 0.95, 0.7), tc = numIn(P.tc, 0, BT_TMAX, 0);
    tdr.scr.set((c, W, H) => {
      const x0 = 46, y0 = 34, ww = W - 62, hh = H - 84, { fx, fy } = axes(c, x0, y0, ww, hh, [0, BT_TMAX], [-1.1, 1.1], { nx: 8, ny: 4, xl: (v) => nf(v, 0), yl: (v) => nf(v, 1) });
      txt(c, `${w.n.split(":")[0]} · ${S.tdrW[w.k] ? "ойлтын коэффициент ρ(t)" : "«TDR хэмжих»"}`, 12, 16, { f: F(19, 700), c: "#e2e8f0" });
      if (S.tdrW[w.k]) { c.strokeStyle = "#fbbf24"; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i < BT_NT; i++) { const X_ = fx(i * BT_TMAX / BT_NT), Y_ = fy(clamp(tr[i], -1.1, 1.1)); i ? c.lineTo(X_, Y_) : c.moveTo(X_, Y_); } c.stroke(); }
      c.strokeStyle = "#38bdf8"; c.lineWidth = 2; c.beginPath(); c.moveTo(fx(tc), y0); c.lineTo(fx(tc), y0 + hh); c.stroke();
      txt(c, `t ${nf(tc, 1)} нс · VF ${nf(vf, 3)} ⇒ d = ${nf(curD(), 2)} м`, 12, H - 18, { f: FM(18), c: "#38bdf8" });
      txt(c, "нс", W - 10, y0 + hh + 15, { f: F(16, 700), c: "#94a3b8", a: "right" });
    });
  }
  function chart() {
    const w = wOf(wSel()); X.chartCfg({ x: "t, нс", y: "ρ (ойлт)", type: "line", series: [{ n: `TDR: ${w.n.split(":")[0]}`, c: "#f59e0b" }], lines: [{ x: numIn(P.tc, 0, BT_TMAX, 0), n: "Курсор", c: "#2563eb" }], yr: [-1.1, 1.1] });
    if (S.tdrW[w.k]) { const a = []; for (let i = 0; i < BT_NT; i += 2) a.push([+(i * BT_TMAX / BT_NT).toFixed(2), +tr[i].toFixed(4)]); X.plotSet(0, a); } else X.plotSet(0, []);
  }
  function vis() {
    const sl = lruSel(), tw = wSel();
    for (const l of BT_LRU) { const R = LR[l.k], bad = ibitFail(l.k) && S.ibit[l.k] === "FAIL"; R.lm.emissive.copy(bad ? CO3.red : CO3.grn); R.lm.color.copy(bad ? CO3.red : CO3.grn); R.sel.visible = l.k === sl; }
    for (const w of BT_W) { WR[w.k].m.emissive.copy(w.k === tw ? CO3.sel : CO3.off); WR[w.k].m.emissiveIntensity = w.k === tw ? 0.5 : 0; }
  }
  const CO3 = { red: X.col("#ef4444"), grn: X.col("#22c55e"), sel: X.col("#38bdf8"), off: X.col("#000000") };
  // утасны гэмтлийн тэмдэг: олдсон — улаан, залгасан — ногоон (S.found/S.fixed-ээс; load-ийн дараа ч)
  function marks() {
    const f = ft(), wk = f.t === "wire" ? f.w : null;
    for (const k in WR) { const fm = WR[k].fm, on = k === wk && !!(S.found || S.fixed), c = S.fixed ? CO3.grn : CO3.red; fm.visible = on;
      if (on) { fm.position.copy(WR[k].curve.getPointAt(clamp(S.fd / wOf(k).L, 0, 1))); fm.material.color.copy(c); fm.material.emissive.copy(c); } }
  }
  function renderUI() { uiMount(X, `<div style="font-size:12.5px;line-height:1.45"><b>Гэмтэл хайх мод (FIM маягийн, сургалтын)</b><div data-tr></div><b>MEL (сургалтын жишээ)</b><div data-mel style="overflow-x:auto"></div></div>`, () => {}, ust); ust.k = {}; liveUI(); }
  function liveUI() {
    if (!ust.box || !S) return;
    const ok = (b) => b ? "✔" : "○";
    setHTML(ust, "[data-tr]", `<ol style="margin:4px 0 6px 18px;padding:0">` +
      `<li>${ok(S.cmc)} CMC-ийн мэдээ: ATA бүлэг, эх үүсвэр/хүлээн авагч, HARD ↔ INTM</li>` +
      `<li>${ok(Object.keys(S.ibit).length)} Эх үүсвэр LRU-ийн IBIT → FAIL бол <b>LRU солих</b></li>` +
      `<li>${ok(Object.keys(S.ibit).length >= 2)} PASS бол хүлээн авагчийн IBIT; хэд хэдэн оролт алдагдсан бол хүлээн авагч LRU</li>` +
      `<li>${ok(Object.keys(S.tdrW).length)} Хоёр LRU PASS бол утас: TDR (v_p-г мэдэгдэх уртаар тохируулна)</li>` +
      `<li>${ok(S.found)} Ойлтын тэмдэг: + нээлттэй, − богино; INTM ба холбогч дээр ойлт ихэссэн — холбогч</li>` +
      `<li>${ok(S.fixed && S.ops)} Засвар → ажиллагааны сорил → MEL/гаргах шийдвэр</li></ol>`);
    setHTML(ust, "[data-mel]", `<table style="width:100%;border-collapse:collapse;font-size:12px"><tr><th style="text-align:left">Төхөөрөмж</th><th>Суур.</th><th>Шаард.</th><th>Анг.</th></tr>${BT_LRU.map((l) => `<tr><td>${esc(l.n)}${l.cond ? "*" : ""}</td><td>${l.inst}</td><td>${l.req}</td><td>${l.cat}</td></tr>`).join("")}</table>* ${esc(BT_LRU[5].cond)}. Ангилал C — 10 хоног (сургалтын).`);
  }
  const I = {
    title: "Авионикийн гэмтэл тусгаарлах: BITE/CMC, гэмтэл хайх мод, LRU солих (NFF), TDR-ээр утасны гэмтлийн зай, MEL шийдвэр",
    goal: "Төвлөрсөн засварын компьютерын (CMC) <b>BITE</b> мэдээ, LRU-ийн <b>IBIT</b>-ээр гэмтлийг LRU, утас, холбогчийн аль нэгэнд тусгаарлана; <b>TDR</b>-ийн v_p-г мэдэгдэх уртаар тохируулж, ойлтын хугацаа ба тэмдгээр утасны тасралт/богино холбооны <b>зайг</b> d = v_p·t/2-оор олно; засвар хийж ажиллагааны сорилоор баталгаажуулаад <b>MEL</b>-ээр нислэгт гаргах шийдвэр гаргана. Хугацаа (≤ 90 мин) ба буруу солилтын (<b>NFF</b>) зардлыг багасгана.",
    kit: ["Авионикийн тавиур: 8 LRU (ARINC 600 маягийн), төлөвийн LED", "Утасны багц W1–W4 (ARINC 429 хос мушгиа), завсрын холбогч P/J", "CMC/MCDU дэлгэц", "TDR багаж (импульсийн, 0–160 нс)", "MEL-ийн хүснэгт (сургалтын жишээ)"],
    theory: "<p><b>BITE</b>: LRU тасралтгүй (CBIT) ба эхлүүлэх (IBIT) сорилоор өөрийгөө шалгаж, CMC нь мэдээг ATA бүлэг, эх үүсвэр, HARD/INTM ангиллаар нэгтгэнэ. Нэг эх үүсвэрийн өгөгдөл олон хүлээн авагчид алдагдвал эх үүсвэр; нэг хүлээн авагчид олон эх үүсвэр алдагдвал хүлээн авагч; ганц холбоос алдагдаж хоёр LRU-ийн IBIT PASS бол <b>утас/холбогч</b>.</p>" +
      "<p><b>TDR:</b> импульс шугамаар v_p = VF·c хурдтай явж, долгионы эсэргүүцлийн өөрчлөлтөөс Γ = (Z_L − Z₀)/(Z_L + Z₀) ойлт буцна: тасралт Γ → +1, богино холбоо Γ → −1, зэвэрсэн холбогч (цуваа R) бага эерэг. <b>d = v_p·t/2</b> (хоёр тийш явна). VF-г мэдэгдэх урттай утасны төгсгөлийн ойлтоор тохируулна (энд жинхэнэ VF ≈ 0.71 — сургалтын). Сулрал, тархалт холын ойлтыг өргөсгөнө.</p>" +
      "<p><b>NFF (No Fault Found):</b> буруу сольсон LRU цехэд гэмтэлгүй гарч, сэлбэг, тээвэр, сорилын зардал үүсгэнэ — эхлээд тусгаарлаж дараа нь солих. <b>MEL</b>: суурилуулсан ба нислэгт шаардлагатай тоо, засварын ангилал (B — 3, C — 10, D — 120 хоног), (O)/(M) нөхцөл; шаардлагатай тооноос цөөрвөл нислэгт гаргахгүй. Энд MEL ба өртөг <b>сургалтын жишээ</b>, бодит онгоцны MEL биш.</p>",
    safety: "LRU-г тавиураас сугалахын өмнө тухайн системийн таслуурыг (CB) татаж хаяг өлгөнө; ESD бугуйн туузтай ажиллаж, холбогчийн тагийг тавина. TDR-ээр хэмжихдээ утасны хоёр үзүүрийн LRU-г салгана (импульс LRU-ийн оролтыг гэмтээхгүй). Утас залгахдаа (splice) зөвшөөрөгдсөн хэрэгсэл, дулаан агшаагч, экраны залгаасыг SWPM-ийн зааврын дагуу хийнэ. MEL-ээр хойшлуулахад (O)/(M) журам, INOP хаяг, бичлэг заавал. Энэ загвар бодит засварт ашиглагдахгүй.",
    steps: ["CMC-ийн BITE мэдээг уншиж ATA бүлэг, HARD/INTM-ийг тодорхойлно", "Гэмтэл хайх модоор эх үүсвэр ба хүлээн авагч LRU-ийн IBIT хийнэ", "TDR-ийн VF-г мэдэгдэх урттай утасны төгсгөлийн ойлтоор тохируулна", "Утасны гэмтлийн зай ба төрлийг (нээлттэй/богино) ойлтоор тогтооно", "Засвар (LRU солих, утас залгах, холбогч цэвэрлэх) хийж ажиллагааны сорилоор баталгаажуулна", "MEL-ээр нислэгт гаргах шийдвэр гаргаж хугацаа, NFF зардлыг дүгнэнэ"],
    params: [
      { k: "lru", n: "Сонгосон LRU (тавиур дээр дарж болно)", opts: BT_LRU.map((l) => [l.k, `${l.n} — ATA ${l.ata}`]), v: "adc1" },
      { k: "tw", n: "TDR хэмжих утас", opts: BT_W.map((w) => [w.k, w.n]), v: "w1" },
      { k: "vf", n: "TDR-ийн VF (v_p/c)", min: 0.6, max: 0.85, step: 0.005, v: 0.66 },
      { k: "tc", n: "TDR курсор t", u: "нс", min: 0, max: BT_TMAX, step: 0.1, v: 20 },
      { k: "rd", n: "Засах байрлал (утасны дагуу)", u: "м", min: 0, max: 16, step: 0.05, v: 0 },
      { k: "cn", n: "Холбогч", opts: BT_CON, v: "none" },
      { k: "ts", n: "Маршрутад аадар бороо (CB) таамаглагдсан", bool: true, v: false },
      { k: "dec", n: "Нислэгт гаргах шийдвэр", opts: [["rep", "Засварласан — хэвийн гаргах"], ["mel", "MEL-ээр хойшлуулж гаргах (INOP хаяг)"], ["nogo", "Нислэгт гаргахгүй (AOG)"]], v: "rep" },
    ],
    actions: [{ k: "cmc", n: "CMC: гэмтлийн мэдээ унших", icon: "search", pri: true }, { k: "ibit", n: "Сонгосон LRU-ийн IBIT", icon: "check" }, { k: "swap", n: "Сонгосон LRU-г солих", icon: "reset" },
      { k: "tdr", n: "TDR хэмжих (утсыг салгаж)", icon: "zap" }, { k: "spl", n: "Утсыг залгах (splice)", icon: "bolt" }, { k: "con", n: "Холбогчийг цэвэрлэж дахин холбох", icon: "bolt" },
      { k: "ops", n: "Ажиллагааны сорил", icon: "play" }, { k: "dec", n: "Шийдвэрийг баталгаажуулах", icon: "check" }, { k: "new", n: "Шинэ гэмтэл", icon: "reset" }],
    chart: { x: "t, нс", y: "ρ (ойлт)", type: "line", series: [{ n: "TDR" }] },
    cols: ["t, мин", "Үйлдэл", "Объект", "Үр дүн", "Зардал, мян.нэгж", "NFF"],
    view: { pos: [0.0, 7.4, 15.4], target: [-0.1, 2.2, -0.5] },
    reset() { begin(); renderUI(); },
    onParam(k) {
      if (!S) return;
      if (k === "tw") { trace(wSel()); drawTDR(); chart(); vis(); }
      if (k === "tc" || k === "vf") { drawTDR(); X.chartCfg({ lines: [{ x: numIn(P.tc, 0, BT_TMAX, 0), n: "Курсор", c: "#2563eb" }] }); cursorCheck(); }
      if (k === "lru") vis();
    },
    onAction(k) {
      if (!S) return;
      if (S.dec && k !== "new") { X.note("Шийдвэр гарсан — «Шинэ гэмтэл»-ээр дахин эхэл", true); return; }
      const lk = lruSel(), L_ = lruOf(lk), wk = wSel(), w = wOf(wk), f = ft();
      if (k === "cmc") { S.cmc = 1; const m = msgs(); act(5, 0, "CMC унших", "—", m.length ? m.map((q) => `${q[1]}: ${q[2]} (${q[3]})`).join("; ") : "гэмтэлгүй"); X.step(0); }
      else if (k === "ibit") { const v = ibitFail(lk) ? "FAIL" : "PASS"; S.ibit[lk] = v; act(4, 0, "IBIT", L_.n, v); if (Object.keys(S.ibit).length >= 2) X.step(1); }
      else if (k === "swap") {
        S.anim = { k: lk, t: 0 }; const good = active() && f.t === "lru" && f.lru === lk;
        if (good) { S.fixed = 1; delete S.ibit[lk]; act(35, L_.cost, "LRU солих", L_.n, "сольсон (гэмтэлтэй LRU — цех рүү)"); }
        else { S.nff++; act(35, L_.cost * 0.1 + 4, "LRU солих", L_.n, "сольсон — хуучин LRU цехэд NFF болно", 1); }
      }
      else if (k === "tdr") { const first = !S.tdrW[wk]; S.tdrW[wk] = 1; trace(wk); act(first ? 20 : 5, 0, "TDR", w.n.split(":")[0], `${first ? "хандалтын хавтан нээж, " : ""}хоёр үзүүрийг салгаж хэмжив`); drawTDR(); chart(); cursorCheck(); }
      else if (k === "spl") {
        const d = numIn(P.rd, 0, 16, 0), hit = active() && f.t === "wire" && f.w === wk && Math.abs(d - S.fd) <= 0.3;
        if (d <= 0.05 || d > w.L) { X.note(`Засах байрлал 0–${w.L} м-ийн хооронд байх ёстой`, true); return; }
        (S.spl[wk] = S.spl[wk] || []).push(d);
        if (hit) { S.fixed = 1; marks(); act(45, 0.3, "Утас залгах", `${w.n.split(":")[0]} @ ${nf(d, 2)} м`, "гэмтэлтэй хэсгийг таслаж залгав"); }
        else act(75, 0.3, "Утас залгах", `${w.n.split(":")[0]} @ ${nf(d, 2)} м`, "тэр байршилд гэмтэл олдсонгүй — илүү хандалт, цаг алдав");
        if (S.tdrW[wk]) { trace(wk); drawTDR(); chart(); }
      }
      else if (k === "con") {
        const cn = optIn(P.cn, BT_CON, "none"); if (cn === "none") { X.note("Холбогч сонго", true); return; }
        const hit = active() && f.t === "con" && f.con === cn; if (hit) S.fixed = 1;
        act(25, 0.2, "Холбогч цэвэрлэх", cn, hit ? "зэврэлт илэрч, зүүг цэвэрлэн, тос түрхэж дахин холбов" : "холбогч хэвийн байв");
        if (S.tdrW[wk]) { trace(wk); drawTDR(); chart(); }
      }
      else if (k === "ops") { S.ops = S.fixed ? 1 : 0; const m = msgs(); act(10, 0, "Ажиллагааны сорил", "систем", S.fixed ? "PASS — гэмтлийн мэдээ давтагдсангүй" : `FAIL — ${m.length ? m[0][1] + ": " + m[0][2] : "гэмтэл хэвээр"}`); if (S.fixed) X.step(4); }
      else if (k === "dec") {
        const dv = optIn(P.dec, [["rep"], ["mel"], ["nogo"]], "rep"), item = lruOf(f.mel), allowed = melOK(f.mel);
        const right = S.fixed ? (dv === "rep" && S.ops) : dv === (allowed ? "mel" : "nogo");
        const late = Math.max(0, S.t - BT_TAT), score = Math.max(0, 100 - (right ? 0 : 50) - S.nff * 15 - Math.round(late / 3));
        S.dec = dv; X.step(5);
        X.result(`<b>Шийдвэр ${right ? "зөв" : "буруу"}.</b> Гэмтэл: <b>${esc(f.t === "lru" ? lruOf(f.lru).n + " LRU" : f.t === "wire" ? wOf(f.w).n.split(":")[0] + (f.kind > 0 ? " тасралт" : " богино холбоо") + ` @ ${nf(S.fd, 2)} м` : f.con + " холбогчийн зэврэлт")}</b>; ${S.fixed ? "засагдсан" : "засагдаагүй"}${S.fixed && !S.ops ? " (ажиллагааны сорилгүй — гаргахгүй)" : ""}. ` +
          `MEL: ${esc(item.n)} суурилуулсан ${item.inst}, шаардлагатай ${item.req}${item.cond ? `, нөхцөл: ${esc(item.cond)}` : ""} ⇒ ${allowed ? `ангилал ${item.cat} (10 хоног) хойшлуулж болно` : "нислэгт гаргахгүй"}.<br>Хугацаа <b>${nf(S.t, 0)} мин</b> (зогсоолын хугацаа ${BT_TAT} мин${late ? `, ${nf(late, 0)} мин хоцорсон` : ""}), зардал ${nf(S.cost, 1)} мян.нэгж, NFF ${S.nff} — оноо <b>${score}</b>/100.`);
        X.row([nf(S.t, 0), "Шийдвэр", ({ rep: "засварласан", mel: "MEL", nogo: "AOG" })[dv], right ? "зөв" : "буруу", nf(S.cost, 1), `оноо ${score}`]);
      }
      else if (k === "new") { newFault(); renderUI(); X.note("Шинэ гэмтэл — эхлээд CMC-ийн мэдээг унш"); }
      drawCMC(); vis(); liveUI();
    },
    tick(dt) {
      if (!S) return; dt = Math.min(0.05, dt);
      if (S.anim) { S.anim.t += dt; const a = S.anim.t, R = LR[S.anim.k]; if (R) R.g.position.z = R.z0 + 1.8 * Math.sin(Math.PI * clamp(a / 2.4, 0, 1)); if (a >= 2.4) { if (R) R.g.position.z = R.z0; S.anim = null; } }
      if (gV(dt)) vis();
    },
    read() {
      if (!S) return [];
      return [["Хугацаа", `${nf(S.t, 0)} / ${BT_TAT}`, "мин"], ["Зардал", nf(S.cost, 1), "мян.нэгж"], ["NFF", S.nff], ["TDR курсор", `${nf(numIn(P.tc, 0, BT_TMAX, 0), 1)} нс → ${nf(curD(), 2)} м`], ["Төлөв", S.dec ? "шийдвэр гарсан" : S.fixed ? (S.ops ? "засагдсан, сорил PASS" : "засагдсан — сорил хийгээгүй") : "гэмтэлтэй"]];
    },
    busy: () => !!(S && S.anim),
    snap: () => S ? { seed, t: S.t, cost: S.cost, nff: S.nff, fixed: S.fixed, ops: S.ops, cmc: S.cmc, ibit: S.ibit, tdrW: S.tdrW, spl: S.spl, found: S.found, cal: S.cal || 0, dec: S.dec } : { seed },
    load(s) {
      if (!s || !S) return;
      const sd = seedIn(s.seed, seed); if (sd !== seed) { seed = sd; r = rng(seed); begin(); }
      S.t = numIn(s.t, 0, 1e5, S.t); S.cost = numIn(s.cost, 0, 1e5, S.cost); S.nff = numIn(s.nff, 0, 100, S.nff) | 0; S.fixed = s.fixed ? 1 : 0; S.ops = s.ops ? 1 : 0; S.cmc = s.cmc ? 1 : 0; S.found = s.found ? 1 : 0; S.cal = s.cal ? 1 : 0;
      S.dec = ["rep", "mel", "nogo"].includes(s.dec) ? s.dec : null;
      S.ibit = {}; if (s.ibit && typeof s.ibit === "object") for (const l of BT_LRU) if (s.ibit[l.k] === "PASS" || s.ibit[l.k] === "FAIL") S.ibit[l.k] = s.ibit[l.k];
      S.tdrW = {}; S.spl = {}; for (const w of BT_W) { if (s.tdrW && s.tdrW[w.k]) S.tdrW[w.k] = 1; const a = s.spl && Array.isArray(s.spl[w.k]) ? s.spl[w.k].slice(0, 8).map((v) => numIn(v, 0, w.L, 0)) : []; if (a.length) S.spl[w.k] = a; }
      trace(wSel()); marks(); drawAll();
    },
  };
  return I;
};

/* ======================= arinc — ARINC 429 ба MIL-STD-1553B ======================= */
// label (октал), формат, нэгж; BNR: rg — бүрэн хүрээ (MSB = rg/2), sig — ач холбогдолтой бит; BCD: dig — оронгийн тоо, res — нарийвчлал (сургалтын утга)
const AR_LB = [
  { k: "203", n: "Барометрийн өндөр", f: "bnr", u: "фут", rg: 131072, sig: 17, src: "alt", lo: -1000, hi: 45000, gr: 100 },
  { k: "206", n: "Тохируулсан агаарын хурд (CAS)", f: "bnr", u: "kt", rg: 1024, sig: 14, src: "spd", lo: 60, hi: 450, gr: 1 },
  { k: "205", n: "Мах тоо", f: "bnr", u: "M", rg: 4.096, sig: 16, src: "mach", lo: 0.2, hi: 0.9, gr: 0.005 },
  { k: "210", n: "Жинхэнэ агаарын хурд (TAS)", f: "bnr", u: "kt", rg: 2048, sig: 15, src: "spd", lo: 100, hi: 520, gr: 1 },
  { k: "320", n: "Соронзон курс", f: "bnr", u: "°", rg: 180, sig: 15, src: "hdg", lo: -179.5, hi: 179.5, gr: 0.5 },
  { k: "001", n: "Үлдсэн зай (DTG)", f: "bcd", u: "NM", dig: 5, res: 0.1, src: "dtg", lo: 0, hi: 3999.5, gr: 0.5 },
  { k: "012", n: "Газрын хурд (GS)", f: "bcd", u: "kt", dig: 4, res: 1, src: "spd", lo: 80, hi: 560, gr: 1 }];
const AR_SRC = { alt: [-1000, 45000, 35000], spd: [0, 600, 280], mach: [0, 0.99, 0.78], hdg: [-180, 180, 45], dtg: [0, 3999.9, 125.5] };
const AR_SSM = [["norm", "Хэвийн (BNR 11 / BCD «+» 00)"], ["ncd", "Тооцоолсон өгөгдөлгүй (NCD 01)"], ["ft", "Функцийн сорил (FT 10)"], ["fw", "Гэмтлийн анхааруулга (FW 00, зөвхөн BNR)"]];
const AR_E4 = [["none", "Алдаагүй"], ["par", "Паритет буруу (TX-ийн гэмтэл)"], ["bit", "Нэг бит гажсан (интерференц)"], ["bit2", "Хоёр бит гажсан"], ["nul", "NULL-д буцахгүй (RZ биш)"], ["gap", "Үг хоорондын зай < 4 бит"], ["pol", "A ба B утас солигдсон (туйл)"], ["amp", "Дохио сул (±5 В)"]];
const AR_RX = [{ k: "dmc", n: "DMC 1", labs: ["203", "205", "206", "210", "320", "001", "012"], sdi: null, x: -2.4 }, { k: "atc", n: "ATC 1", labs: ["203"], sdi: [0, 1], x: 1.2 }, { k: "mon", n: "Анализатор", labs: null, sdi: null, mon: 1, x: 4.8 }];
const B_RT = [3, 5, 12], B_RTN = { 3: "INS", 5: "Дэлгэцийн процессор", 12: "Хөдөлгүүрийн мониторинг" }, B_X = { bc: -5.4, 3: -2.0, 5: 1.4, 12: 4.8 };
const B_MT = [["bc2rt", "BC → RT (RT хүлээн авна)"], ["rt2bc", "RT → BC (RT дамжуулна)"], ["bcast", "Broadcast BC → бүх RT (хаяг 31)"], ["mc", "Горимын код 00010: статус үгээ дамжуул"]];
const B_E = [["none", "Алдаагүй"], ["man", "Манчестер кодын зөрчил"], ["par", "Паритетын алдаа"], ["sync", "Sync буруу"], ["wc", "Үгийн тоо дутуу (BC)"], ["busy", "RT завгүй (Busy)"]];
const rev8 = (b) => { let o = 0; for (let i = 0; i < 8; i++) o = (o << 1) | ((b >> i) & 1); return o; };
const pop32 = (w) => { let c = 0; for (let i = 0; i < 32; i++) c += (w >>> i) & 1; return c; };
const lbOf = (k) => AR_LB.find((l) => l.k === k) || AR_LB[0];
// ARINC 429 үг: бит 1–8 label (MSB эхэлж), 9–10 SDI, 11–29 өгөгдөл, 30–31 SSM, 32 сондгой паритет
function a429enc(lk, v, sdi, ssm) {
  const L_ = lbOf(lk); let w = rev8(parseInt(L_.k, 8)) | ((sdi & 3) << 8), s;
  if (L_.f === "bnr") {
    const res = L_.rg / 2 ** L_.sig, m = 2 ** (L_.sig + 1), n = clamp(Math.round(v / res), -(2 ** L_.sig), 2 ** L_.sig - 1);
    w |= ((n + m) % m) << (28 - L_.sig); s = { fw: 0, ncd: 1, ft: 2, norm: 3 }[ssm];
  } else {
    if (ssm === "fw") return null;
    let N = Math.min(Math.round(Math.abs(v) / L_.res), L_.dig === 5 ? 79999 : 7999); const d = [];
    for (let i = 0; i < L_.dig; i++) { d.unshift(N % 10); N = Math.floor(N / 10); }
    w |= (d[0] & 7) << 26; for (let i = 1; i < L_.dig; i++) w |= d[i] << (26 - 4 * i);
    s = ssm === "norm" ? (v < 0 ? 3 : 0) : ssm === "ncd" ? 1 : 2;
  }
  w = (w | (s << 29)) >>> 0;
  return (pop32(w) % 2 ? w : (w | 0x80000000)) >>> 0;
}
function a429dec(w) {
  const lab = rev8(w & 255).toString(8).padStart(3, "0"), sdi = (w >>> 8) & 3, ssm = (w >>> 29) & 3, L_ = AR_LB.find((l) => l.k === lab) || null;
  let v = null, bad = 0;
  if (L_ && L_.f === "bnr") { const m = 2 ** (L_.sig + 1), f = (w >>> (28 - L_.sig)) & (m - 1); v = (f >= m / 2 ? f - m : f) * L_.rg / 2 ** L_.sig; }
  else if (L_) { let N = (w >>> 26) & 7; for (let i = 1; i < L_.dig; i++) { const q = (w >>> (26 - 4 * i)) & 15; if (q > 9) bad = 1; N = N * 10 + q; } v = N * L_.res * (ssm === 3 ? -1 : 1); }
  return { lab, sdi, ssm, L: L_, v, bad, par: pop32(w) % 2 === 1, ones: pop32(w) };
}
const ssmTxt = (L_, s) => L_ && L_.f === "bcd" ? ["«+» (хэвийн)", "NCD", "FT (сорил)", "«−» (хэвийн)"][s] : ["FW (гэмтэл)", "NCD", "FT (сорил)", "NO (хэвийн)"][s];
const fmtV = (L_, v) => L_ ? (L_.u === "M" ? nf(v, 4) : L_.f === "bcd" ? nf(v, L_.res < 1 ? 1 : 0) : nf(v, Math.abs(v) >= 1000 ? 0 : 2)) + " " + L_.u : "—";
const hex8 = (w) => "0x" + (w >>> 0).toString(16).toUpperCase().padStart(8, "0"), hex4 = (v) => "0x" + (v & 0xffff).toString(16).toUpperCase().padStart(4, "0");
M.arinc = (X) => {
  const P = X.p, ust = { box: null, k: {} };
  let seed = newSeed(), r = rng(seed), S = null;
  const NZ = new Float32Array(64 * 8), WV = new Float32Array(64), RB = new Int8Array(32);
  const sys = () => P.sys === "1553" ? "1553" : "429", lb = () => lbOf(optIn(P.lab, AR_LB.map((l) => [l.k]), "203"));
  const valOf = (L_) => { const q = AR_SRC[L_.src]; return numIn(P[L_.src], q[0], q[1], q[2]); };
  const sdiP = () => +optIn(P.sdi, [[0], [1], [2], [3]], "1"), ssmP = () => optIn(P.ssm, AR_SSM, "norm");
  const curWord = () => { const L_ = lb(); return a429enc(L_.k, valOf(L_), sdiP(), ssmP()); };
  /* ---- 3D ---- */
  X.add(X.box(14.4, 1.4, 1.5, "#334155", { m: 0.3 }), 0, 0, -0.6);
  X.add(X.box(14.6, 0.14, 1.7, "#475569", { m: 0.4 }), 0, 2.85, -3.3); for (const x of [-7.2, 7.2]) X.add(X.box(0.14, 2.85, 1.7, "#64748b", { m: 0.4 }), x, 0, -3.3);
  const CO4 = { g: X.col("#22c55e"), a: X.col("#f59e0b"), r: X.col("#ef4444"), o: X.col("#1f2937"), b: X.col("#38bdf8") };
  const led = (g, x, y, z) => { const m = own(X, "#1f2937", { e: "#000000", ei: 1 }), s = X.sphere(0.08, m, { seg: 10 }); s.position.set(x, y, z); g.add(s); return m; };
  const setLed = (m, c) => { m.color.copy(c); m.emissive.copy(c === CO4.o ? CO4.o : c); };
  const box3 = (x, y, z, w, h, d, c, name, tag) => { const g = new T.Group(); X.add(g, x, y, z); const b = X.box(w, h, d, c, { m: 0.35, r: 0.5 }); g.add(b); const t = X.text(name, { w: Math.min(w - 0.1, 0.16 * name.length + 0.3), size: 56, color: "#e2e8f0" }); t.position.set(0, h - 0.2, d / 2 + 0.01); g.add(t); X.tag(b, tag); return g; };
  const txg = box3(-6.3, 1.4, -0.6, 1.5, 1.2, 1.1, "#1e3a8a", "429 TX", "ARINC 429 дамжуулагч (сорилын үүсгүүр): нэг шинд ганц дамжуулагч, ≤ 20 хүлээн авагч");
  const txLed = led(txg, 0.55, 0.25, 0.56), txScr = X.screen(1.36, 0.4, { px: 300, bg: "#020617" }); txScr.mesh.position.set(0, 0.62, 0.56); txg.add(txScr.mesh);
  const RXO = AR_RX.map((R) => { const g = box3(R.x, 1.4, -0.6, 2.0, 1.1, 1.0, "#374151", R.n, `${R.n}: хүлээн авагч${R.labs ? ` — label шүүлтүүр ${R.labs.join(", ")}` : " — бүх label"}${R.sdi ? `, SDI ${R.sdi.join("/")}` : ""}`);
    const sc = X.screen(1.8, 0.6, { px: 340, bg: "#020617" }); sc.mesh.position.set(0, 0.42, 0.51); g.add(sc.mesh);
    X.g.add(X.tube([[R.x, 2.98, -0.58], [R.x, 2.75, -0.58], [R.x, 2.5, -0.58]], 0.03, "#93c5fd")); return { g, sc, led: led(g, 0.85, 0.9, 0.51) }; });
  X.g.add(X.tube([[-5.55, 2.3, -0.64], [-5.2, 2.98, -0.64], [7.0, 2.98, -0.64]], 0.045, "#2563eb")); X.g.add(X.tube([[-5.55, 2.3, -0.54], [-5.2, 3.02, -0.54], [7.0, 3.02, -0.54]], 0.045, "#e5e7eb"));
  X.label("ARINC 429: нэг дамжуулагч → олон хүлээн авагч", [-0.6, 3.4, -0.6]);
  const BO = {}; for (const k of ["bc", ...B_RT]) { const x = B_X[k], g = box3(x, 2.99, -3.3, 1.7, 0.85, 1.0, k === "bc" ? "#1e3a8a" : "#374151", k === "bc" ? "BC" : `RT ${k}`, k === "bc" ? "Шинийн хянагч (BC): бүх мессежийг эхлүүлнэ" : `Алсын терминал RT ${k} — ${B_RTN[k]}`);
    const cp = X.box(0.34, 0.6, 0.3, "#9ca3af", { m: 0.5 }); cp.position.set(x, 4.12, -3.3); X.g.add(cp); X.tag(cp, "Шины холбогч (coupler): трансформатор + тусгаарлах резистор (0.75·Z₀), stub ≤ 6 м");
    X.g.add(X.tube([[x, 3.84, -3.3], [x, 3.98, -3.3], [x, 4.12, -3.3]], 0.03, "#64748b")); BO[k] = { g, led: led(g, 0.62, 0.3, 0.51) }; }
  for (const [y, c] of [[4.3, "#dc2626"], [4.55, "#2563eb"]]) { X.g.add(X.tube([[-7.0, y, -3.3], [0, y, -3.3], [7.0, y, -3.3]], 0.045, c)); for (const x of [-7.1, 7.1]) { const t = X.cyl(0.08, 0.08, 0.22, "#facc15"); t.rotation.z = Math.PI / 2; t.position.set(x + (x < 0 ? 0.11 : -0.11), y, -3.3); X.g.add(t); X.tag(t, "Төгсгөлийн резистор Z₀ ≈ 78 Ω (ойлтыг арилгана)"); } }
  X.label("MIL-STD-1553B: A (улаан) ба B (цэнхэр) давхар шин", [0, 4.95, -3.3]);
  const scope = X.device({ w: 4.0, h: 2.3, d: 0.8, color: "#e2e8f0", screen: { w: 3.7, h: 1.95, y: 1.3, px: 640, bg: "#020617" } }); X.add(scope.g, -3.3, 0, 2.6, 0.1);
  X.tag(scope.g, "Осциллограф: шины дифференциал хүчдэл (A − B)");
  const dec = X.device({ w: 4.0, h: 2.3, d: 0.8, color: "#e2e8f0", screen: { w: 3.7, h: 1.95, y: 1.3, px: 640, bg: "#020617" } }); X.add(dec.g, 3.3, 0, 2.6, -0.1);
  X.tag(dec.g, "Шины декодер: үгийн талбарууд, утга, хүлээн авагчийн төлөв");
  const mkPts = (n, size) => { const g = new T.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos[3 * i + 1] = -99;
    g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("color", new T.BufferAttribute(col, 3));
    const p = new T.Points(g, new T.PointsMaterial({ size, vertexColors: true, depthWrite: false, toneMapped: false })); p.frustumCulled = false; X.g.add(p); return { g, pos, col, n }; };
  const p4 = mkPts(32, 0.2), p15 = mkPts(20, 0.18);
  const setC = (pp, i, c) => { pp.col[3 * i] = c.r; pp.col[3 * i + 1] = c.g; pp.col[3 * i + 2] = c.b; };
  /* ---- ARINC 429 ---- */
  function begin() {
    for (let i = 0; i < NZ.length; i++) NZ[i] = r.g();
    S = { last: null, rx: AR_RX.map(() => null), hid: null, errs: new Set(), rates: new Set(), nzi: 0, a4: -1, q: [], qi: 0, qt: 0, pt: 0, m: null, me: {}, bcr: {}, dat: [], rdat: {} };
    for (let i = 0; i < 32; i++) S.dat.push((r() * 65536) | 0); for (const k of B_RT) { S.rdat[k] = []; for (let i = 0; i < 32; i++) S.rdat[k].push((r() * 65536) | 0); }
    X.clearRows(); X.result(null); clearLeds(); applyRx(); draw();
  }
  function clearLeds() { setLed(txLed, CO4.o); RXO.forEach((o) => setLed(o.led, CO4.o)); for (const k in BO) setLed(BO[k].led, CO4.o); }
  function rxRes(R, s) {
    const h = R.mon ? ` · ${hex8(s.rw)}` : "";
    if (s.e === "gap") return { st: "err", t: "үгийн хил алдагдсан — хаясан" };
    if (s.bad) return { st: "err", t: "битийн түвшин буруу — хаясан" + h };
    if (!s.d.par) return { st: "err", t: "паритет таарахгүй — хаясан" + h };
    const d = s.d;
    if (R.labs && !R.labs.includes(d.lab)) return { st: "ign", t: `label ${d.lab} — шүүлтүүрт үгүй` };
    if (R.sdi && !R.sdi.includes(d.sdi)) return { st: "ign", t: `SDI ${d.sdi} — өөр системд` };
    if (!d.L) return { st: "warn", t: `label ${d.lab}: тодорхойгүй${h}` };
    if (d.bad) return { st: "err", t: "BCD орон > 9 — хаясан" };
    const s_ = d.ssm, bcd = d.L.f === "bcd";
    if (s_ === 1) return { st: "warn", t: `${d.lab}: NCD («− − −»)` };
    if (!bcd && s_ === 0) return { st: "warn", t: `${d.lab}: FW — туг гарна` };
    return { st: s_ === 2 ? "warn" : "ok", t: `${d.lab}: ${fmtV(d.L, d.v)}${s_ === 2 ? " (FT)" : ""}` };
  }
  function send429() {
    const hid = S.hid, e = optIn(P.e4, AR_E4, "none"), sp = P.rate === "lo" ? "lo" : "hi", w = hid ? hid.w : curWord();
    if (w == null) { S.last = null; S.rx = AR_RX.map(() => ({ st: "err", t: "үг ирэхгүй (шинэчлэл зогссон)" })); X.note("BCD өгөгдөлд FW төлөв байхгүй: гэмтэлтэй үед дамжуулагч тухайн label-ийг огт илгээхгүй — хүлээн авагч шинэчлэлгүйгээр (timeout) гэмтэл гэж үзнэ", true); applyRx(); draw(); return; }
    const tx = e === "par" ? (w ^ 0x80000000) >>> 0 : w, fl = [];
    if (e === "bit") fl.push(10 + Math.floor(r() * 19));
    if (e === "bit2") { const a = 10 + Math.floor(r() * 19); let b = 10 + Math.floor(r() * 19); if (b === a) b = a === 28 ? 10 : a + 1; fl.push(a, b); }
    const sg = numIn(P.nz, 0, 3, 0), base = (S.nzi++ % 8) * 64, A = e === "amp" ? 5 : 10, pol = e === "pol" ? -1 : 1;
    let bad = 0, rw = 0;
    for (let i = 0; i < 32; i++) {
      const v = (((tx >>> i) & 1) ? A : -A) * pol * (fl.includes(i) ? -1 : 1);
      WV[2 * i] = v + sg * NZ[base + 2 * i]; WV[2 * i + 1] = (e === "nul" ? v : 0) + sg * NZ[base + 2 * i + 1];
      const hv = WV[2 * i], nv = WV[2 * i + 1];
      RB[i] = Math.abs(nv) > 2.5 ? -1 : hv > 6.5 ? 1 : hv < -6.5 ? 0 : -1;
      if (RB[i] < 0) bad++; else rw |= RB[i] << i;
    }
    rw >>>= 0;
    const d = a429dec(rw);
    S.last = { w, tx, rw, e, fl, sp, bad, d, hid: !!hid };
    S.rx = AR_RX.map((R) => rxRes(R, S.last));
    if (!hid) {
      if (e === "none" && S.rx[0].st === "ok") X.step(0);
      if (e !== "none") { S.errs.add(e); if (S.errs.size >= 3 && (S.errs.has("pol") || S.errs.has("bit2"))) X.step(3); }
      if (!bad && d.par) { S.rates.add(sp); if (S.rates.size >= 2) X.step(4); }
    }
    const L_ = lb(), sent = hid ? "нууц үг" : `${L_.k} ${fmtV(L_, valOf(L_))}`;
    X.row(["429", sent, hid ? "—" : hex8(w), AR_E4.find((q) => q[0] === e)[1], S.rx.map((x, i) => `${AR_RX[i].n}: ${hid ? "?" : x.t}`).join("; "), verdict()]);
    for (let i = 0; i < 32; i++) setC(p4, i, RB[i] < 0 || fl.includes(i) || (pol < 0) ? CO4.r : RB[i] ? CO4.a : CO4.b);
    p4.g.attributes.color.needsUpdate = true; S.a4 = 0; setLed(txLed, CO4.g); RXO.forEach((o) => setLed(o.led, CO4.o)); draw();
  }
  function verdict() {
    const s = S.last; if (!s) return "үг илгээгдээгүй";
    if (s.e === "gap" || s.bad) return "илэрсэн: битийн түвшин/хил";
    if (!s.d.par) return "илэрсэн: паритет";
    if (s.rw !== s.w) return "ИЛРЭЭГҮЙ алдаа — паритет давсан!";
    return "алдаагүй";
  }
  function applyRx() { S.rx.forEach((x, i) => { setLed(RXO[i].led, !x ? CO4.o : x.st === "ok" ? CO4.g : x.st === "err" ? CO4.r : CO4.a); RXO[i].sc.set((c, W, H) => { txt(c, AR_RX[i].n, 12, 30, { f: F(24, 800), c: "#e2e8f0" }); txt(c, !x ? "—" : S.last && S.last.hid ? "▒▒▒ (нууц)" : x.t, 12, 84, { f: FM(x && x.t.length > 24 ? 17 : 20), c: !x ? "#64748b" : x.st === "ok" ? "#4ade80" : x.st === "err" ? "#f87171" : "#fbbf24" }); }); }); }
  /* ---- MIL-STD-1553B ---- */
  const odd16 = (v) => { let c = 0; for (let i = 0; i < 16; i++) c += (v >> i) & 1; return c % 2 ? 0 : 1; };
  function attempt(bus, e) {
    const mt = optIn(P.mt, B_MT, "bc2rt"), rt = numIn(P.rt, 0, 31, 3) | 0, sa = numIn(P.sa, 1, 30, 1) | 0, wc = numIn(P.wc, 1, 32, 2) | 0, rtt = numIn(P.rtt, 2, 20, 8);
    const rtA = mt === "bcast" ? 31 : rt, tr = mt === "rt2bc" || mt === "mc" ? 1 : 0, cmd = ((rtA << 11) | (tr << 10) | ((mt === "mc" ? 0 : sa) << 5) | (mt === "mc" ? 2 : wc & 31)) & 0xffff;
    const W = [{ t: "CMD", v: cmd, src: "bc", sy: 1 }], nBC = mt === "bc2rt" || mt === "bcast" ? (e === "wc" ? wc - 1 : wc) : 0;
    for (let i = 0; i < nBC; i++) W.push({ t: "DATA", v: S.dat[i], src: "bc", sy: 0 });
    const ei = e === "man" || e === "par" || e === "sync" ? W.length - 1 : -1; if (ei >= 0) W[ei].bad = e;
    const R = [], exists = B_RT.includes(rt); let ok = false, why;
    if (bus === "A" && P.busA) why = "A шин тасарсан — RT командыг хүлээн аваагүй";
    else if (mt === "bcast") { if (ei >= 0 || e === "wc") { why = "broadcast алдаатай: RT-үүд хаяж ME = 1 тавина, статус хариу байхгүй тул BC мэдэхгүй"; B_RT.forEach((k) => (S.me[k] = 1)); } else { ok = true; why = "broadcast: статус хариу өгөхгүй, RT-үүд BCR = 1 тавина"; B_RT.forEach((k) => (S.bcr[k] = 1)); } }
    else if (!exists) why = `RT ${rt} шинд байхгүй — хариу ирэхгүй`;
    else if (ei === 0 && e === "sync") why = "командын sync буруу — RT үгийг команд гэж танихгүй";
    else if (ei >= 0) { why = `${e === "man" ? "Манчестер" : e === "par" ? "паритет" : "sync"} алдаатай үг — RT мессежийг хүчингүй болгож хариу өгөхгүй (ME = 1)`; S.me[rt] = 1; }
    else if (e === "wc") { why = `WC = ${wc} гэсэн ч ${wc - 1} өгөгдлийн үг ирсэн — RT хариу өгөхгүй (ME = 1)`; S.me[rt] = 1; }
    else if (rtt > 14) why = `RT-ийн хариу ${nf(rtt, 1)} мкс > BC-ийн хүлээх хугацаа 14 мкс — timeout`;
    else {
      const busy = e === "busy", meB = mt === "mc" ? (S.me[rt] ? 1 : 0) : 0, bcr = S.bcr[rt] ? 1 : 0;
      if (mt !== "mc") { S.me[rt] = 0; S.bcr[rt] = 0; }
      R.push({ t: "STAT", v: ((rt << 11) | (meB << 10) | (bcr << 4) | (busy ? 8 : 0)) & 0xffff, src: rt, sy: 1 });
      if (mt === "rt2bc" && !busy) for (let i = 0; i < wc; i++) R.push({ t: "DATA", v: S.rdat[rt][i], src: rt, sy: 0 });
      ok = !busy; why = busy ? "RT завгүй (Busy = 1): өгөгдөлгүй статус — BC дараа дахин асууна" : rtt < 4 || rtt > 12 ? `хариу ирсэн, гэхдээ ${nf(rtt, 1)} мкс нь 4–12 мкс-ийн шаардлагыг зөрчинө` : "хүчинтэй статус үг ирсэн";
    }
    return { bus, W, R, ok, why, to: !R.length && mt !== "bcast", rtt, mt, rt };
  }
  function send1553() {
    const e = optIn(P.e15, B_E, "none"), b0 = P.bus === "B" ? "B" : "A", A1 = attempt(b0, e), at_ = [A1];
    if (A1.to) at_.push(attempt(b0 === "A" ? "B" : "A", e === "busy" ? e : "none"));
    const fin = at_[at_.length - 1]; S.m = { at: at_, e };
    if (fin.ok && (fin.mt === "bc2rt" || fin.mt === "rt2bc") && at_.length === 1 && e === "none") X.step(5);
    if (at_.length === 2 && fin.ok) X.step(6);
    X.row(["1553", B_MT.find((q) => q[0] === fin.mt)[1], at_.map((a) => a.bus + ": " + [...a.W, ...a.R].slice(0, 4).map((q) => hex4(q.v)).join(" ")).join(" | "), B_E.find((q) => q[0] === e)[1], at_.map((a) => `${a.bus} ${a.to ? "timeout" : a.ok ? "OK" : "—"}`).join(" → "), fin.why]);
    // гинжин хөдөлгөөн: үг бүрийн цэгийн бөөгнөрөл шинээр явна
    S.q = []; for (const a of at_) {
      const y = a.bus === "A" ? 4.3 : 4.55, dst = a.mt === "bcast" ? 7.0 : B_RT.includes(a.rt) ? B_X[a.rt] : 7.0;
      S.q.push({ x0: B_X.bc, x1: dst, y, c: a.W.some((q) => q.bad) ? CO4.r : CO4.b, d: 1.0, a });
      if (a.R.length) S.q.push({ x0: dst, x1: B_X.bc, y, c: a.R[0].v & 8 ? CO4.a : CO4.g, d: 1.0, a });
      else if (a.to) S.q.push({ x0: B_X.bc, x1: B_X.bc, y, c: CO4.r, d: 0.7, a, wait: 1 });
    }
    S.qi = 0; S.qt = 0; clearLeds(); draw();
  }
  /* ---- канвас ---- */
  function wave429(out) {
    const s = S.last, Tb = s && s.sp === "lo" ? 80 : 10, tr = s && s.sp === "lo" ? 10 : 1.5; if (!s) return Tb;
    let prev = 0;
    for (let k = 0; k < (s.e === "gap" ? 35 : 32); k++) { const i = k < 32 ? k : k - 32, t0 = k < 32 ? k * Tb : (k + 1) * Tb, hv = WV[2 * i], nv = WV[2 * i + 1];
      out.push([t0, prev], [t0 + tr, hv], [t0 + Tb / 2, hv], [t0 + Tb / 2 + tr, nv], [t0 + Tb, nv]); prev = nv; }
    if (s.e !== "gap") out.push([36 * Tb, 0]);
    return Tb;
  }
  function man(q, t0, out, A) {
    const lv = (t, v) => { out.push([t, v * A]); };
    let sy = q.sy; if (q.bad === "sync") sy = 1 - sy;
    lv(t0, sy ? 1 : -1); lv(t0 + 1.5, sy ? 1 : -1); lv(t0 + 1.5, sy ? -1 : 1); lv(t0 + 3, sy ? -1 : 1);
    const p = odd16(q.v) ^ (q.bad === "par" ? 1 : 0);
    for (let i = 0; i < 17; i++) { const b = i < 16 ? (q.v >> (15 - i)) & 1 : p, t = t0 + 3 + i, h = b ? 1 : -1, viol = q.bad === "man" && i === 6;
      lv(t, h); lv(t + 0.5, h); lv(t + 0.5, viol ? h : -h); lv(t + 1, viol ? h : -h); }
  }
  function wave1553(out) {
    const a = S.m && S.m.at[0]; if (!a) return 0;
    const q0 = a.W[0]; man(q0, 0, out, 3.5); let t = 20;
    const q1 = a.R[0] || a.W[1];
    if (q1) { const g = a.R[0] ? Math.max(0, a.rtt - 2) : 0; out.push([t, 0], [t + g, 0]); t += g; man(q1, t, out, a.R[0] ? 3.0 : 3.5); t += 20; }
    else { out.push([t, 0], [t + 14, 0]); t += 14; }
    return t;
  }
  function draw() { drawScope(); drawDec(); chart(); drawTX(); liveUI(); }
  function drawTX() { const w = S.hid ? null : curWord(); txScr.set((c, W, H) => { txt(c, S.hid ? "НУУЦ ҮГ" : w == null ? "FW: дамжуулахгүй" : `${lb().k} · ${hex8(w)}`, 10, H / 2, { f: FM(22), c: S.hid ? "#fbbf24" : "#7dd3fc" }); }); }
  function drawScope() {
    const s4 = sys() === "429", pts = [], tEnd = s4 ? wave429(pts) * 36 : wave1553(pts) || 40;
    scope.scr.set((c, W, H) => {
      const yr = s4 ? [-12.5, 12.5] : [-5, 5], x0 = 54, y0 = 40, ww = W - 70, hh = H - 92;
      const { fx, fy } = axes(c, x0, y0, ww, hh, [0, tEnd], yr, { nx: s4 ? 9 : 6, ny: 4, xl: (v) => nf(v, 0), yl: (v) => nf(v, 0) });
      txt(c, s4 ? `ARINC 429 · ${S.last && S.last.sp === "lo" ? "12.5" : "100"} кбит/с · В / мкс` : "1553B · Манчестер II · В / мкс", 10, 16, { f: F(19, 700), c: "#e2e8f0" });
      if (s4) { c.setLineDash([6, 5]); c.lineWidth = 1.2; for (const [v, col] of [[6.5, "#22c55e"], [-6.5, "#22c55e"], [2.5, "#f59e0b"], [-2.5, "#f59e0b"]]) { c.strokeStyle = col; c.beginPath(); c.moveTo(x0, fy(v)); c.lineTo(x0 + ww, fy(v)); c.stroke(); } c.setLineDash([]); }
      if (pts.length) { c.strokeStyle = "#facc15"; c.lineWidth = 2.2; c.beginPath(); pts.forEach(([t, v], i) => { const X_ = fx(t), Y_ = fy(clamp(v, yr[0], yr[1])); i ? c.lineTo(X_, Y_) : c.moveTo(X_, Y_); }); c.stroke(); }
      if (s4 && S.last) { const Tb = S.last.sp === "lo" ? 80 : 10; for (let i = 0; i < 32; i++) txt(c, RB[i] < 0 ? "?" : String(RB[i]), fx((i + 0.25) * Tb), y0 + 10, { f: FM(16), c: RB[i] < 0 ? "#f87171" : i < 8 ? "#93c5fd" : i < 10 ? "#c4b5fd" : i < 29 ? "#e2e8f0" : i < 31 ? "#fbbf24" : "#4ade80", a: "center" }); }
      if (!s4 && S.m) { const a = S.m.at[0]; txt(c, `${a.W[0].t} (BC)`, fx(10), y0 + 10, { f: F(16, 700), c: "#93c5fd", a: "center" }); const q1 = a.R[0] || a.W[1]; if (q1) txt(c, `${q1.t} (${a.R[0] ? "RT" : "BC"})`, fx(tEnd - 10), y0 + 10, { f: F(16, 700), c: a.R[0] ? "#4ade80" : "#93c5fd", a: "center" }); else txt(c, "хариугүй…", fx(tEnd - 7), y0 + 10, { f: F(16, 700), c: "#f87171", a: "center" }); }
      if (!pts.length) txt(c, "«Илгээх» товчийг дар", W / 2, H / 2, { f: F(22, 700), c: "#64748b", a: "center" });
    });
    S.wv = pts;
  }
  function strip(c, w, y, rb) {
    const x0 = 14, cw = 19;
    for (let i = 0; i < 32; i++) { const col = i < 8 ? "#1d4ed8" : i < 10 ? "#6d28d9" : i < 29 ? "#334155" : i < 31 ? "#b45309" : "#15803d"; c.fillStyle = col; c.fillRect(x0 + i * cw, y, cw - 1, 26);
      const b = rb ? (RB[i] < 0 ? "?" : String(RB[i])) : String((w >>> i) & 1); txt(c, b, x0 + i * cw + cw / 2, y + 14, { f: FM(16), c: "#f8fafc", a: "center" }); }
    for (const [a, b, n] of [[0, 8, "LABEL 1–8"], [8, 10, "SDI"], [10, 29, "ӨГӨГДӨЛ 11–29"], [29, 31, "SSM"], [31, 32, "P"]]) txt(c, n, x0 + (a + b) / 2 * cw, y + 42, { f: F(16, 700), c: "#94a3b8", a: "center" });
  }
  function drawDec() {
    dec.scr.set((c, W, H) => {
      if (sys() === "429") {
        const s = S.last, Tb = P.rate === "lo" ? 80 : 10;
        txt(c, `ARINC 429 · бит ${Tb} мкс · үг ${32 * Tb} + зай ${4 * Tb} мкс`, 10, 16, { f: F(19, 700), c: "#e2e8f0" });
        if (!s) { txt(c, "«Илгээх» — үгийг шинд гаргана", 14, 80, { f: F(20, 700), c: "#64748b" }); return; }
        strip(c, s.rw, 34, true);
        if (s.hid) { txt(c, "НУУЦ ҮГ: битээс label (бит 1 = MSB), SDI,", 14, 118, { f: F(19, 700), c: "#fbbf24" }); txt(c, "өгөгдөл, SSM-ийг тайлж параметрээр ижил", 14, 144, { f: F(19, 700), c: "#fbbf24" }); txt(c, "үг угсраад «Хариу шалгах»-ыг дар.", 14, 170, { f: F(19, 700), c: "#fbbf24" });
          const w = curWord(); txt(c, `Таны үг: ${w == null ? "—" : hex8(w)}`, 14, 210, { f: FM(20), c: "#7dd3fc" }); return; }
        const d = s.d, L_ = d.L;
        txt(c, `Hex (бит 32→1): ${hex8(s.rw)}   1-ийн тоо ${d.ones}`, 14, 118, { f: FM(18), c: "#e2e8f0" });
        txt(c, `Label ${d.lab}₈ — ${L_ ? L_.n : "тодорхойгүй"}`, 14, 146, { f: F(19, 700), c: "#93c5fd" });
        txt(c, `SDI ${(d.sdi >> 1) & 1}${d.sdi & 1} · SSM ${(d.ssm >> 1) & 1}${d.ssm & 1} = ${ssmTxt(L_, d.ssm)}`, 14, 172, { f: F(19, 700), c: "#fbbf24" });
        txt(c, L_ ? (L_.f === "bnr" ? `BNR ${L_.sig} бит, LSB ${nf(L_.rg / 2 ** L_.sig, L_.rg < 10 ? 7 : 4)} ⇒ ${fmtV(L_, d.v)}` : `BCD ${L_.dig} орон ⇒ ${fmtV(L_, d.v)}`) : "—", 14, 198, { f: F(19, 700), c: "#e2e8f0" });
        txt(c, `Паритет (сондгой): ${d.par ? "✓" : "✗ алдаа"}   Илгээсэн ${hex8(s.w)}`, 14, 224, { f: FM(17), c: d.par ? "#4ade80" : "#f87171" });
        const v = verdict(); txt(c, v, 14, 254, { f: F(20, 800), c: v === "алдаагүй" ? "#4ade80" : v.startsWith("ИЛРЭЭГҮЙ") ? "#f87171" : "#fbbf24" });
        txt(c, S.rx.map((x, i) => `${AR_RX[i].n.split(" ")[0]} ${!x ? "—" : x.st === "ok" ? "✓" : x.st === "err" ? "✗" : "!"}`).join("   "), 14, 284, { f: F(18, 700), c: "#cbd5e1" });
        return;
      }
      txt(c, "MIL-STD-1553B · 1 Мбит/с · үг 20 мкс", 10, 16, { f: F(19, 700), c: "#e2e8f0" });
      const m = S.m; if (!m) { txt(c, "«Илгээх» — BC мессеж эхлүүлнэ", 14, 80, { f: F(20, 700), c: "#64748b" }); return; }
      let tot = 0; const dur = (a) => (a.W.length + a.R.length) * 20 + (a.R.length ? Math.max(0, a.rtt - 2) : a.to ? 14 : 0) + 4;
      for (const a of m.at) tot = Math.max(tot, dur(a));
      const sx = (W - 60) / tot;
      m.at.forEach((a, j) => { const y = 36 + j * 50; txt(c, a.bus, 14, y + 15, { f: F(20, 800), c: a.bus === "A" ? "#f87171" : "#60a5fa" }); let t = 0;
        const blk = (q, col) => { const x = 40 + t * sx, w = 20 * sx - 1; c.fillStyle = col; c.fillRect(x, y, w, 30); if (q.bad) { c.strokeStyle = "#f87171"; c.lineWidth = 3; c.strokeRect(x + 1, y + 1, w - 2, 28); } if (w > 44) txt(c, q.t, x + w / 2, y + 15, { f: F(16, 700), c: "#f8fafc", a: "center" }); t += 20; };
        a.W.forEach((q) => blk(q, q.t === "CMD" ? "#1d4ed8" : "#475569"));
        if (a.R.length) { t += Math.max(0, a.rtt - 2); a.R.forEach((q) => blk(q, q.t === "STAT" ? (q.v & 8 ? "#b45309" : "#15803d") : "#166534")); }
        else if (a.to) { const x = 40 + t * sx; c.strokeStyle = "#f87171"; c.lineWidth = 2; c.strokeRect(x, y + 4, 14 * sx, 22); if (14 * sx > 60) txt(c, "14 мкс", x + 7 * sx, y + 15, { f: F(16, 700), c: "#f87171", a: "center" }); } });
      const a = m.at[m.at.length - 1], cm = a.W[0].v, st = a.R[0];
      let y = 46 + m.at.length * 50;
      txt(c, `CMD ${hex4(cm)}: RT ${cm >> 11} · T/R ${(cm >> 10) & 1} · SA ${(cm >> 5) & 31} · WC/MC ${cm & 31}`, 14, y, { f: FM(17), c: "#93c5fd" }); y += 28;
      txt(c, st ? `STAT ${hex4(st.v)}: RT ${st.v >> 11} · ME ${(st.v >> 10) & 1} · BCR ${(st.v >> 4) & 1} · BUSY ${(st.v >> 3) & 1}` : "STAT: хариу байхгүй", 14, y, { f: FM(17), c: st ? "#4ade80" : "#f87171" }); y += 28;
      if (st) { txt(c, `Хариуны хугацаа ${nf(a.rtt, 1)} мкс (шаардлага 4–12, timeout 14)`, 14, y, { f: F(18, 700), c: a.rtt < 4 || a.rtt > 12 ? "#fbbf24" : "#e2e8f0" }); y += 28; }
      const wr = a.why.length > 52 ? [a.why.slice(0, a.why.lastIndexOf(" ", 52)), a.why.slice(a.why.lastIndexOf(" ", 52) + 1)] : [a.why];
      wr.forEach((s_, i) => txt(c, s_, 14, y + i * 24, { f: F(17, 700), c: a.ok ? "#4ade80" : "#fbbf24" }));
    });
  }
  function chart() {
    const s4 = sys() === "429";
    X.chartCfg({ x: "t, мкс", y: "U (A−B), В", type: "line", series: [{ n: s4 ? "ARINC 429 (RZ)" : "1553B (Манчестер II)", c: "#ca8a04" }], lines: s4 ? [{ y: 6.5, n: "HI босго", c: "#16a34a" }, { y: -6.5, n: "LO босго", c: "#16a34a" }] : [], yr: s4 ? [-12, 12] : [-5, 5] });
    if (S.wv && S.wv.length) X.plotSet(0, S.wv.map(([t, v]) => [+t.toFixed(2), +v.toFixed(3)]));
  }
  function renderUI() { uiMount(X, `<div style="font-size:12.5px;line-height:1.45" data-ar></div>`, () => {}, ust); ust.k = {}; liveUI(); }
  function liveUI() {
    if (!ust.box || !S) return;
    if (sys() === "429") { const L_ = lb(), w = curWord(); setHTML(ust, "[data-ar]", `<b>Угсарсан үг:</b> ${w == null ? "BCD-д FW — дамжуулахгүй" : `<code>${hex8(w)}</code>`} · label ${L_.k}₈ = ${esc(L_.n)} (${L_.f.toUpperCase()}, параметр «${esc({ alt: "Өндөр", spd: "Хурд", mach: "Мах", hdg: "Курс", dtg: "Зай" }[L_.src])}»)<br>` +
      `Хамгийн их үгийн давтамж: ${P.rate === "lo" ? "12 500/36 ≈ 347" : "100 000/36 ≈ 2778"} үг/с${S.hid ? `<br><b>Нууц үг идэвхтэй</b> (${S.hid.f === "bnr" ? "BNR" : "BCD"})` : ""}`); }
    else setHTML(ust, "[data-ar]", `<b>1553B:</b> BC → RT ${numIn(P.rt, 0, 31, 3) | 0}${B_RT.includes(numIn(P.rt, 0, 31, 3) | 0) ? ` (${esc(B_RTN[numIn(P.rt, 0, 31, 3) | 0])})` : " — шинд байхгүй хаяг"} · RT-үүд: ${B_RT.map((k) => `${k} ${esc(B_RTN[k])}`).join(", ")}; хаяг 31 = broadcast.`);
  }
  function send() { if (S.a4 >= 0 || S.qi < S.q.length) return; sys() === "429" ? send429() : send1553(); }
  const I = {
    title: "Авионикийн өгөгдлийн шин: ARINC 429 үгийн бүтэц, BNR/BCD, RZ долгион, алдаа илрүүлэлт ба MIL-STD-1553B BC–RT мессеж",
    goal: "<b>ARINC 429</b> үгийг (label — урвуу дарааллаар, SDI, BNR/BCD өгөгдөл, SSM, сондгой паритет) угсарч, хоёр туйлт RZ долгионыг осциллографаар уншиж <b>тайлна</b>; паритет, бит, туйл, түвшний алдааны аль нь хүлээн авагчид илэрдгийг тогтооно. <b>MIL-STD-1553B</b>-д Манчестер II кодтой команд, өгөгдөл, статус үг, RT-ийн хариуны хугацаа (4–12 мкс), 14 мкс-ийн timeout ба B шинээр дахин оролдохыг судална.",
    kit: ["ARINC 429 дамжуулагч (сорилын үүсгүүр) ба 3 хүлээн авагч (DMC, ATC, шины анализатор)", "Хос мушгиа экрантай шин", "MIL-STD-1553B: BC, RT 3/5/12, давхар шин A/B, холбогч (coupler), 78 Ω төгсгөл", "Осциллограф (дифференциал)", "Шины декодер"],
    theory: "<p><b>ARINC 429</b>: нэг дамжуулагч → ≤ 20 хүлээн авагч, симплекс, хоёр туйлт RZ: HI +10 В, NULL 0 В, LO −10 В (A−B). Хүлээн авагч: > +6.5 В — 1, < −6.5 В — 0, ±2.5 В дотор — NULL; хооронд нь тодорхойгүй. Хурд 100 кбит/с (бит 10 мкс, өсөлт 1.5 мкс) эсвэл 12–14.5 кбит/с; үгийн хооронд ≥ 4 бит NULL. 32 бит: <b>1–8 label</b> (октал, MSB нь бит 1 — урвуу), 9–10 SDI, 11–29 өгөгдөл, 30–31 SSM, <b>32 сондгой паритет</b>. BNR: бит 29 — тэмдэг (2-ын гүйцээлт), бит 28 = бүрэн хүрээний хагас, LSB = хүрээ/2^n. BCD: 3+4+4+4(+4) бит орон, тэмдэг нь SSM-д.</p>" +
      "<p>Паритет нь <b>сондгой тооны</b> битийн алдааг л илрүүлнэ: 2 бит гажвал, A/B утас солигдвол (32 бит бүгд урвуу — 1-ийн тоо 32 − сондгой = сондгой) паритет давна — label өөрчлөгдөж шүүлтүүрээр хаягдана, эсвэл буруу утга хүлээн авагдана.</p>" +
      "<p><b>MIL-STD-1553B</b>: 1 Мбит/с, Манчестер II (1 = +→−), давхар шин, хагас дуплекс, BC бүх мессежийг эхлүүлнэ. Үг 20 бит: 3 мкс sync (команд/статус: + дараа −, өгөгдөл: − дараа +), 16 бит, сондгой паритет. Команд: RT хаяг(5), T/R, SA/горим(5), WC(5). Статус: хаяг, ME, … BCR, Busy, SSF, TF. RT 4–12 мкс-т хариулна; BC ≥ 14 мкс хүлээгээд timeout → нөгөө шинээр дахин оролдоно. Алдаатай мессежид RT хариулахгүй, ME = 1 тавина (горимын код «статус үгээ дамжуул»-аар уншина). Хаяг 31 — broadcast (хариугүй, BCR = 1).</p><p>Label, хүрээ, RT-ийн жишээ нь <b>сургалтын утга</b>; бодит онгоцны ICD биш, засвар/нислэгт ашиглахгүй.</p>",
    safety: "Шинэд холбогдохдоо зөвхөн өндөр эсэргүүцэлтэй (≥ 12 кОм дифференциал) хэмжүүр/анализатор ашиглана — бага эсэргүүцэлтэй ачаалал бүх хүлээн авагчийн түвшинг унагана. Экраныг хоёр үзүүрт газардуулж, нэг ARINC 429 шинд хоёр дамжуулагч бүү холбо. 1553B-д stub-ийн урт, төгсгөлийн резистор, холбогчийн тусгаарлалтыг өөрчилбөл ойлт үүснэ. Ажиллаж буй онгоцны шинд сорилын дохио оруулахгүй. Энэ загвар бодит засварт ашиглагдахгүй.",
    steps: ["ARINC 429 үгийг (label, SDI, өгөгдөл, SSM, паритет) угсарч алдаагүй илгээнэ", "Нууц BNR үгийг долгионоос тайлж, ижил үг угсарна", "Нууц BCD үгийг тайлна", "Паритет, бит, туйл, түвшний алдааг (≥ 3, үүнд 2 бит эсвэл туйл) оруулж илрэлтийг харьцуулна", "100 ба 12.5 кбит/с хурдаар илгээж үгийн хугацааг харьцуулна", "1553B: BC→RT эсвэл RT→BC мессеж, статус үг ба хариуны хугацааг уншина", "1553B: алдаа/шин тасрах → timeout → B шинээр амжилттай дахин оролдлого"],
    params: [
      { k: "sys", n: "Шин", opts: [["429", "ARINC 429"], ["1553", "MIL-STD-1553B"]], v: "429" },
      { k: "lab", n: "429: label (октал)", opts: AR_LB.map((l) => [l.k, `${l.k} — ${l.n} (${l.f.toUpperCase()})`]), v: "203" },
      { k: "alt", n: "429: өндөр (label 203)", u: "фут", min: -1000, max: 45000, step: 1, v: 35000 },
      { k: "spd", n: "429: хурд (206 CAS / 210 TAS / 012 GS)", u: "kt", min: 0, max: 600, step: 0.0625, v: 280 },
      { k: "mach", n: "429: Мах (205)", min: 0, max: 0.99, step: 0.0005, v: 0.78 },
      { k: "hdg", n: "429: курс (320)", u: "°", min: -180, max: 180, step: 0.1, v: 45 },
      { k: "dtg", n: "429: үлдсэн зай (001)", u: "NM", min: 0, max: 3999.9, step: 0.1, v: 125.5 },
      { k: "sdi", n: "429: SDI (бит 10·9)", opts: [[0, "00 — бүх систем"], [1, "01 — 1-р систем"], [2, "10 — 2-р систем"], [3, "11 — 3-р систем"]], v: 1 },
      { k: "ssm", n: "429: SSM", opts: AR_SSM, v: "norm" },
      { k: "rate", n: "429: хурд", opts: [["hi", "100 кбит/с (өндөр)"], ["lo", "12.5 кбит/с (бага)"]], v: "hi" },
      { k: "e4", n: "429: алдаа оруулах", opts: AR_E4, v: "none" },
      { k: "nz", n: "429: шуугиан (σ)", u: "В", min: 0, max: 3, step: 0.1, v: 0.3 },
      { k: "mt", n: "1553: мессежийн төрөл", opts: B_MT, v: "bc2rt" },
      { k: "rt", n: "1553: RT хаяг", min: 0, max: 31, step: 1, v: 3 },
      { k: "sa", n: "1553: дэд хаяг (SA)", min: 1, max: 30, step: 1, v: 1 },
      { k: "wc", n: "1553: өгөгдлийн үгийн тоо", min: 1, max: 32, step: 1, v: 2 },
      { k: "rtt", n: "1553: RT-ийн хариуны хугацаа", u: "мкс", min: 2, max: 20, step: 0.5, v: 8 },
      { k: "e15", n: "1553: алдаа оруулах", opts: B_E, v: "none" },
      { k: "bus", n: "1553: эхлэх шин", opts: [["A", "A"], ["B", "B"]], v: "A" },
      { k: "busA", n: "1553: A шин тасарсан", bool: true, v: false },
      { k: "per", n: "Тасралтгүй давтах (дүрслэл)", bool: true, v: false },
    ],
    actions: [{ k: "send", n: "Илгээх", icon: "play", pri: true }, { k: "hid", n: "429: нууц үг үүсгэх", icon: "search" }, { k: "chk", n: "Хариу шалгах", icon: "check" }, { k: "clr", n: "Хүснэгт цэвэрлэх", icon: "reset" }],
    chart: { x: "t, мкс", y: "U (A−B), В", type: "line", series: [{ n: "Шин" }] },
    cols: ["Шин", "Үг / мессеж", "Hex", "Алдаа", "Хүлээн авагч / оролдлого", "Дүгнэлт"],
    view: { pos: [0, 8.8, 14.8], target: [0, 2.4, -1.0] },
    reset() { begin(); renderUI(); },
    onParam(k) {
      if (!S) return;
      if (k === "sys") { S.a4 = -1; S.q = []; S.qi = 0; clearLeds(); draw(); renderUI(); return; }
      if (["lab", "alt", "spd", "mach", "hdg", "dtg", "sdi", "ssm"].includes(k)) { drawTX(); if (S.hid) drawDec(); liveUI(); }
      if (k === "rate") { drawDec(); liveUI(); }
      if (["rt", "mt"].includes(k)) liveUI();
    },
    onAction(k) {
      if (!S) return;
      if (k === "send") send();
      else if (k === "hid") {
        if (sys() !== "429") { X.setParam("sys", "429"); I.onParam("sys"); }
        const L_ = AR_LB[Math.floor(r() * AR_LB.length) % AR_LB.length], n = Math.round((L_.hi - L_.lo) / L_.gr), v = +(L_.lo + Math.floor(r() * (n + 1)) * L_.gr).toFixed(4), sdi = Math.floor(r() * 4) & 3;
        S.hid = { lk: L_.k, v, sdi, f: L_.f, w: a429enc(L_.k, v, sdi, "norm") }; S.a4 = -1; X.setParam("e4", "none"); send429(); X.note("Нууц үг шинд гарлаа — битүүдийг тайл");
      }
      else if (k === "chk") {
        const h = S.hid; if (!h) { X.note("Эхлээд «429: нууц үг үүсгэх»", true); return; }
        const L_ = lb(), H = lbOf(h.lk), okL = L_.k === h.lk, okS = sdiP() === h.sdi, okM = ssmP() === "norm", okV = okL && Math.abs(valOf(L_) - h.v) <= H.gr / 2 + 1e-6, all = okL && okS && okM && okV;
        X.result(`<b>Нууц үг ${hex8(h.w)}:</b> label ${h.lk}₈ (${esc(H.n)}), SDI ${(h.sdi >> 1) & 1}${h.sdi & 1}, SSM хэвийн, утга ${fmtV(H, h.v)}. Таны хариу: label ${okL ? "✓" : "✗"}, SDI ${okS ? "✓" : "✗"}, SSM ${okM ? "✓" : "✗"}, утга ${okV ? "✓" : `✗ (${fmtV(L_, valOf(L_))})`} — <b>${all ? "зөв" : "буруу"}</b>.` + (H.f === "bnr" ? ` BNR: бит 29 тэмдэг, LSB = ${nf(H.rg / 2 ** H.sig, 6)} ${esc(H.u)}.` : " BCD: 3 битийн ахлах орон (27–29), дараагийн орнууд 4 битээр."));
        X.row(["429", "нууц үг", hex8(h.w), "—", `label ${L_.k}, SDI ${sdiP()}`, all ? "тайлсан ✓" : "буруу"]);
        if (all) { X.step(H.f === "bnr" ? 1 : 2); S.hid = null; draw(); } else if (S.hid) draw();
      }
      else if (k === "clr") { X.clearRows(); X.result(null); }
    },
    tick(dt) {
      if (!S) return; dt = Math.min(0.05, dt);
      if (S.a4 >= 0) {
        S.a4 += dt; const hx = -5.4 + 7.0 * S.a4;
        for (let i = 0; i < 32; i++) { const x = hx - i * 0.34, on = x >= -5.2 && x <= 7.0; p4.pos[3 * i] = x; p4.pos[3 * i + 1] = on ? 3.18 : -99; p4.pos[3 * i + 2] = -0.6; }
        p4.g.attributes.position.needsUpdate = true;
        if (hx - 31 * 0.34 > 7.0) { S.a4 = -1; applyRx(); }
      }
      if (S.qi < S.q.length) {
        const s = S.q[S.qi]; S.qt += dt; const f = clamp(S.qt / s.d, 0, 1.4), dir = s.x1 >= s.x0 ? 1 : -1, hx = s.x0 + (s.x1 - s.x0) * Math.min(f, 1);
        for (let i = 0; i < 20; i++) { const x = s.wait ? s.x0 : hx - dir * i * 0.1 * Math.min(1, f * 3), on = !s.wait && (dir > 0 ? x >= s.x0 - 1e-3 : x <= s.x0 + 1e-3); p15.pos[3 * i] = x; p15.pos[3 * i + 1] = on ? s.y : -99; p15.pos[3 * i + 2] = -3.3; setC(p15, i, s.c); }
        p15.g.attributes.position.needsUpdate = true; p15.g.attributes.color.needsUpdate = true;
        if (s.wait) setLed(BO.bc.led, CO4.r);
        if (f >= 1.4) {
          const a = s.a, tgt = BO[a.rt] ? BO[a.rt].led : null;
          if (!s.wait && s.x0 === B_X.bc) { setLed(BO.bc.led, CO4.b); if (a.mt === "bcast" && a.ok) B_RT.forEach((k2) => setLed(BO[k2].led, CO4.g)); else if (tgt) setLed(tgt, a.R.length ? CO4.g : CO4.r); }
          if (!s.wait && s.x1 === B_X.bc) setLed(BO.bc.led, a.ok ? CO4.g : CO4.a);
          S.qi++; S.qt = 0; if (S.qi >= S.q.length) for (let i = 0; i < 20; i++) p15.pos[3 * i + 1] = -99;
        }
      }
      if (P.per) { S.pt += dt; if (S.pt > 0.6 && S.a4 < 0 && S.qi >= S.q.length) { S.pt = 0; if (sys() === "429" && S.last) S.a4 = 0; else if (sys() === "1553" && S.q.length) { S.qi = 0; S.qt = 0; } } }
    },
    read() {
      if (!S) return [];
      if (sys() === "429") { const s = S.last, w = curWord(); return [["Угсарсан үг", w == null ? "—" : hex8(w)], ["Хүлээн авсан", s ? hex8(s.rw) : "—"], ["Битийн хугацаа", P.rate === "lo" ? 80 : 10, "мкс"], ["Үг + зай", P.rate === "lo" ? 2880 : 360, "мкс"], ["Дүгнэлт", verdict()]]; }
      const a = S.m && S.m.at[S.m.at.length - 1]; return [["Мессеж", a ? B_MT.find((q) => q[0] === a.mt)[1] : "—"], ["Шин", a ? S.m.at.map((q) => q.bus).join("→") : "—"], ["Хариуны хугацаа", a && a.R.length ? nf(a.rtt, 1) : "—", "мкс"], ["Үр дүн", a ? (a.ok ? "амжилттай" : "амжилтгүй") : "—"]];
    },
    busy: () => !!(S && (S.a4 >= 0 || S.qi < S.q.length)),
    snap: () => S ? { seed, hid: S.hid ? { lk: S.hid.lk, v: S.hid.v, sdi: S.hid.sdi } : null, errs: [...S.errs], rates: [...S.rates], me: S.me } : { seed },
    load(s) {
      if (!s || !S) return;
      const sd = seedIn(s.seed, seed); if (sd !== seed) { seed = sd; r = rng(seed); begin(); }
      S.hid = null; if (s.hid && typeof s.hid === "object") { const lk = optIn(s.hid.lk, AR_LB.map((l) => [l.k]), null); if (lk) { const L_ = lbOf(lk), v = numIn(s.hid.v, L_.lo, L_.hi, L_.lo), sdi = numIn(s.hid.sdi, 0, 3, 0) | 0; S.hid = { lk, v, sdi, f: L_.f, w: a429enc(lk, v, sdi, "norm") }; } }
      S.errs = new Set((Array.isArray(s.errs) ? s.errs : []).slice(0, 8).filter((e) => AR_E4.some((q) => q[0] === e)));
      S.rates = new Set((Array.isArray(s.rates) ? s.rates : []).slice(0, 2).filter((e) => e === "hi" || e === "lo"));
      S.me = {}; if (s.me && typeof s.me === "object") for (const k of B_RT) if (s.me[k]) S.me[k] = 1;
      // нууц үг шинд харагдаагүй бол (S.last snap-д ордоггүй) дахин илгээж долгион, битүүдийг сэргээнэ
      if (S.hid && sys() === "429" && !(S.last && S.last.hid && S.last.w === S.hid.w)) { S.a4 = -1; send429(); } else draw();
    },
  };
  return I;
};

L.sim("avel", (X, mode, sub) => (M[mode] || M.power)(X, sub));
})();
