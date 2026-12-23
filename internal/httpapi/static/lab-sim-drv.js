/* surgalt.mn — лабораторийн хөдөлгүүр «drv»: галт тэрэгний жолоодлого, удирдлага 1–4 (ангилал «traindrive»).
   Жишээ техник: дизель илчит тэрэг 2ТЭ116 (2 секц, 2×2250 кВт), 1520 мм цариг, ачааны вагон (тэрэг 18-100, СА-3), агаар хуваарилагч №483,
   жолоочийн кран №395, туслах тоормосны кран №254. Тоон утга, норм бүр — СУРГАЛТЫН УТГА (албан ёсны заавар биш), итгэлтэй нормыг тусад нь заав.
   sim — жолоодлогын симулятор: бүхээгээс урагш харах 3D (зам, тулгуур, гэрлэн дохио, өртөө урсан ирнэ) + хэмжүүрийн HUD; хянагчийн позиц,
         кран №395 (I–VI), №254; физик: зүтгэх шинж (ψ_к), үндсэн эсэргүүцэл w′₀, w″₀, уклон, тоормосны шугамын хоцрогдол, 3 масстай дагуу
         загвар (холбогчийн хүч, динамик илүүдэл = цохилт); өртөөнд ±5 м-т зогсох, хурд хэтрэлт, цохилт, түлш, хугацааг жишиг явалттай харьцуулна
   cab — илчит тэрэг хүлээн авах, асаах дараалал: 3D удирдлагын самбар (рубильник, товч, манометр, кран №395/№254, РБ), шалгах хуудасны 12 алхам,
         буруу дараалал → алдаа, тайлбар; хэмжүүр бодитоор өөрчлөгдөнө; seed-ээр нуугдмал гэмтэл (аккумулятор, тосны даралт, компрессор, ТМ, №254)
   ctl — хөдөлгөөний удирдлагын төлөвийн автомат (зогссон, бэлэн, зүтгэлт, гүйлт, динамик тоормос, агаарын тоормос, яаралтай), түгжээ — хориотой
         команд тайлбартай блоклогдоно, хурд барих автомат (PI); өгсөн хурдны профайлыг ±3 км/ц-д гүйцэтгэх даалгавар
   sig — дохиолол, хамгаалалт (жолоочийн тал): 3 утгат автоблокировк, урд явах галт тэрэг (seed), кабины автомат дохиолол (З, Ж, КЖ, К, Б),
         сэрэмжийн шалгалт (РБ), дохиогоор хурд хянах → анхааруулга → автомат тоормос; зөрчил, автомат тоормосны тоогоор үнэлнэ
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. sim, sig — урагш харах ертөнц (1 нэгж = 4 м; лабораторийн өрөөг түр нууж тэнгэр, манан тохируулна,
   dispose-д сэргээнэ); cab, ctl — тавцан дээрх загвар (1 нэгж = 1 дм). Кадр бүрд геометр, материал, канвас үүсгэхгүй; давтагдах биет —
   InstancedMesh (байрлалыг модулиар гүйлгэнэ); санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap/load-д); канвас ≤ 10 Гц. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, GW = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const oneOf = (v, list, d) => list.includes(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return (v < 0 ? "−" : "") + a.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const grp = (v) => Number.isFinite(v) ? (v < 0 ? "−" : "") + String(Math.round(Math.abs(v))).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const mmss = (sec) => { if (!Number.isFinite(sec)) return "—"; const s = Math.max(0, Math.round(sec)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const ok = (b) => b ? "✓" : "✗";
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const bas = (X, hex, o = {}) => { const m = new T.MeshBasicMaterial({ color: X.col(hex), toneMapped: false, fog: !!o.fog }); if (o.op != null) { m.transparent = true; m.opacity = o.op;
  m.depthWrite = false; } return m; };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const isLow = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Date.now() * 2654435761 >>> 0) || 1;
const hash = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px) => `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function line(c, x1, y1, x2, y2, col, w = 2, dash) { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]); }
/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
function imesh(X, geo, mt, n, parent, col) { const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m);
  for (let i = 0; i < Math.max(1, n); i++) hide(m, i); if (col) { const c = X.col(col); for (let i = 0; i < Math.max(1, n); i++) m.setColorAt(i, c); } return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
const noRay = (o) => { o.raycast = () => {}; return o; };
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
const cylG = (r, h, x = 0, y = 0, z = 0, seg = 12, r2) => { const g = new T.CylinderGeometry(r, r2 ?? r, h, seg); g.translate(x, y + h / 2, z); return g; };
const mesh = (geo, m) => new T.Mesh(geo, m);
// манометр (1 эсвэл 2 зүүтэй) — +z тийш харна: {g, set(v, v2)}
function gauge(X, o = {}) {
  const r = o.r || 0.3, lo = o.min ?? 0, hi = o.max ?? 10, st = o.step || (hi - lo) / 5, g = new T.Group();
  const body = X.cyl(r, r, 0.12, o.body || "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const [cv, c] = canvas(256, 256); c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const ang = (v) => (-135 + 270 * (v - lo) / (hi - lo)) * D2R;
  if (o.red != null) { c.strokeStyle = "#ef4444"; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 108, ang(o.red) - Math.PI / 2, ang(hi) - Math.PI / 2); c.stroke(); }
  if (o.green) { c.strokeStyle = "#16a34a"; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 108, ang(o.green[0]) - Math.PI / 2, ang(o.green[1]) - Math.PI / 2); c.stroke(); }
  for (let v = lo; v <= hi + 1e-9; v += st / 5) { const a = ang(v), maj = Math.abs((v - lo) / st - Math.round((v - lo) / st)) < 1e-6, l = maj ? 20 : 10; c.strokeStyle = "#111827";
    c.lineWidth = maj ? 3 : 1.4; c.beginPath(); c.moveTo(Math.sin(a) * 116, -Math.cos(a) * 116); c.lineTo(Math.sin(a) * (116 - l), -Math.cos(a) * (116 - l)); c.stroke(); }
  c.font = F(22, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = lo; v <= hi + 1e-9; v += st) { const a = ang(v); c.fillText(String(+v.toFixed(2)), Math.sin(a) * 80, -Math.cos(a) * 80); }
  c.font = F(19, 800); c.fillStyle = "#334155"; c.fillText(o.unit || "кгс/см²", 0, 46); if (o.title) { c.font = F(18, 800); c.fillText(o.title, 0, 74); }
  const face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.063; g.add(face);
  const mk = (cc, z) => { const ng = new T.BoxGeometry(0.02 * r / 0.3, r * 0.8, 0.006); ng.translate(0, r * 0.8 / 2 - r * 0.1, 0); const n = new T.Mesh(ng, own(X, cc, { r: 0.4 })); n.position.z = z;
    g.add(n); return n; };
  const n1 = mk(o.c1 || "#dc2626", 0.072), n2 = o.two ? mk(o.c2 || "#111827", 0.078) : null;
  const cl = (v) => clamp(fin(v, lo), lo - 0.02 * (hi - lo), hi + 0.04 * (hi - lo));
  return { g, face, set(v, v2) { n1.rotation.z = -ang(cl(v)); if (n2 && v2 != null) n2.rotation.z = -ang(cl(v2)); } };
}

/* ======================= физик: 2ТЭ116 + N вагон (3 масстай дагуу загвар), агаарын тоормос ======================= */
// Илчит тэрэг: P т, урт м, дугуйн чадал кВт, эхлэлийн зүтгэх хүчний хязгаар кН, дизелийн чадал кВт, сул ажиллах түлш кг/ц,
// колодкийн тооцооны нийт шахалт кН (12 тэнхлэг), цилиндрийн хамгийн их даралт кгс/см² — бүгд сургалтын утга
const LOC = { P: 276, len: 36, Pw: 3500, Fst: 700, Pd: 4500, idle: 24, Kb: 1200, pcl: 4.0 };
// Вагоны горим: брутто q т, агаар хуваарилагчийн горим — цилиндрийн хамгийн их даралт, колодкийн тооцооны шахалт K кН/вагон (сургалтын)
const WM = { ld: { n: "Ачаатай (хагас вагон 12-132, 92 т)", q: 92, pc: 4.0, K: 300 }, md: { n: "Дунд ачаатай (60 т)", q: 60, pc: 3.0, K: 220 }, em: { n: "Хоосон (24 т)", q: 24, pc: 1.6, K: 135 } };
const WMK = Object.keys(WM), WLEN = 13.92, KC = 30e3, PSET = 5.1; // вагоны урт м, нэг холбогчийн хатуулаг кН/м, цэнэглэх даралт
const psiK = (v) => 0.118 + 5 / (27.5 + v);              // тооцооны барьцалдалтын коэфф. (v км/ц)
const phiC = (v) => 0.36 * (v + 150) / (2 * v + 150);     // композит колодк
const phiI = (v) => 0.27 * (v + 100) / (5 * v + 100);     // чугун колодк (илчит тэрэг)
const wLoc = (v) => 1.9 + 0.01 * v + 0.0003 * v * v;      // Н/кН
const wWag = (v, q0) => 0.7 + (3 + 0.1 * v + 0.0025 * v * v) / q0;
const posPow = (k) => k <= 0 ? 0 : LOC.Pw * Math.pow(k / 15, 1.6);
const posF = (k) => k <= 0 ? 0 : LOC.Fst * Math.pow(k / 15, 0.6);
const tracTgt = (k, vk) => k <= 0 ? 0 : Math.min(posF(k), 3.6 * posPow(k) / Math.max(vk, 4));
const dbF = (u, vk) => u <= 0 || vk < 3 ? 0 : u * Math.min(400, 3.6 * 2600 / Math.max(vk, 1)) * clamp((vk - 3) / 9, 0, 1); // реостатын тоормос, кН (сургалтын)
const trainQ = (N, md) => LOC.P + N * (WM[md] || WM.ld).q;
const trainLen = (N) => LOC.len + N * WLEN;
function mkTrain(N, mode) {
  const md = WM[mode] || WM.ld, n1 = Math.ceil(N / 2), n2 = N - n1;
  const S = { N, md: mode, n1, n2, L1: n1 * WLEN, L2: n2 * WLEN, m: [LOC.P * 1e3 * 1.12, n1 * md.q * 1e3 * 1.06, Math.max(1, n2) * md.q * 1e3 * 1.06], q: [LOC.P, n1 * md.q, Math.max(1, n2) * md.q],
    s: [0, -LOC.len, -LOC.len - n1 * WLEN], v: [0, 0, 0], F: 0, Fdb: 0, f12: 0, f23: 0, dyn: 0, slip: 0, a: 0,
    gr: 8.6, comp: 0, ur: PSET, tm: [PSET, PSET, PSET], wc: [PSET, PSET, PSET], zr: [PSET, PSET, PSET], pc: [0, 0, 0], st: [0, 0, 0], pmin: [PSET, PSET, PSET], pl: 0, prev: [PSET, PSET, PSET],
      dpf: [0, 0, 0], fuel: 0 };
  S.d12 = LOC.len; S.d23 = n1 * WLEN; S.dl12 = 0.025 * Math.max(1, n1 / 2); S.dl23 = 0.025 * Math.max(1, N / 2);
  S.k12 = KC * 1e3 / Math.max(1, n1 / 2); S.k23 = KC * 1e3 / Math.max(1, N / 2);
  return S;
}
const TRK = ["s", "v", "tm", "wc", "zr", "pc", "st", "pmin", "prev", "dpf"], TRN = ["F", "Fdb", "f12", "f23", "dyn", "slip", "a", "gr", "comp", "ur", "pl", "fuel"];
const trSnap = (S) => { const o = {}; for (const k of TRK) o[k] = S[k].map((x) => +x.toFixed(6)); for (const k of TRN) o[k] = +(+S[k]).toFixed(6); return o; };
function trLoad(S, o) {
  if (!o || typeof o !== "object") return;
  for (const k of TRK) if (Array.isArray(o[k])) for (let i = 0; i < 3; i++) S[k][i] = num(o[k][i], -1e6, 1e7, S[k][i]);
  for (const k of TRN) S[k] = num(o[k], -1e7, 1e7, S[k]);
  for (let i = 0; i < 3; i++) { S.v[i] = Math.max(0, S.v[i]); S.st[i] = clamp(Math.round(S.st[i]), 0, 2); for (const k of ["tm", "wc", "zr", "pc", "pmin", "prev"]) S[k][i] = clamp(S[k][i], 0, 12); }
  S.gr = clamp(S.gr, 0, 12); S.ur = clamp(S.ur, 0, 12); S.pl = clamp(S.pl, 0, 6); S.comp = S.comp ? 1 : 0;
}
function coup(d, dv, dl, k, c) { if (d > dl) return k * (d - dl) + c * dv; if (d < -dl) return k * (d + dl) + c * dv; return c * dv * 0.05; }
// нэг дэд алхам (h ≈ 0.01 с). C: {pos 0–15, cr 1–6 (кран №395), ax (−1 суллах, 0–4 кгс/см²), db 0–1, sand, adh, leak, cut}; G(s) → уклон ‰
function trStep(S, C, h, G) {
  const md = WM[S.md] || WM.ld, tm = S.tm, cr = C.cr;
  // --- пневматик: компрессор (7.5 асаах / 9.0 унтраах), кран №395, шугам: толгой → 1-р хагас → 2-р хагас ---
  if (S.gr < 7.5) S.comp = 1; else if (S.gr >= 9.0) S.comp = 0;
  if (S.comp) S.gr += 0.08 * h;
  if (cr === 1) S.ur += clamp(Math.min(S.gr, 6.0) - S.ur, -0.2 * h, 0.2 * h);
  else if (cr === 2) S.ur += S.ur < PSET ? Math.min(PSET - S.ur, 0.3 * h) : -Math.min(S.ur - PSET, 0.004 * h);
  else if (cr === 5) S.ur = Math.max(0, S.ur - 0.2 * h * (S.ur + 1) / (PSET + 1));
  else if (cr === 6) S.ur = Math.max(0, S.ur - 1.5 * h);
  let tgt = null, tau = 1;
  if (cr === 1) { tgt = Math.min(S.gr, S.ur + 0.7); tau = 0.6; } else if (cr === 2 || cr === 4 || cr === 5) { tgt = S.ur; tau = 0.8; } else if (cr === 6) { tgt = 0; tau = 0.5; }
  if (tgt != null) { let d = (tgt - tm[0]) * Math.min(1, h / tau); if (d > 0) d = Math.min(d, Math.max(0, S.gr - tm[0])); tm[0] += d; if (d > 0) S.gr -= d * 0.025; }
  for (let i = 1; i < 3; i++) {
    const up = tm[i - 1], Li = i === 1 ? S.L1 : S.L2, ni = i === 1 ? S.n1 : S.n2, dn = up < tm[i];
    const ta = dn ? 0.3 + Li / 350 : 1.2 + ni * 0.12, q = (up - tm[i]) * Math.min(1, h / ta);
    tm[i] += q; if (q > 0) tm[i - 1] -= q * (i === 1 ? (0.01 * S.N + 0.025) / 0.08 : 0.5);
  }
  const lk = C.leak || 1;
  for (let i = 0; i < 3; i++) tm[i] = Math.max(0, tm[i] - (i ? 0.0006 : 0.0002) * lk * tm[i] * h);
  // --- агаар хуваарилагч №483 (хагас бүрийн дундаж; i = 0 — илчит тэрэгнийх): 0 суллах, 1 үйлчилгээний, 2 яаралтай ---
  for (let i = 0; i < 3; i++) {
    const bp = tm[i], dp = (bp - S.prev[i]) / h; S.prev[i] = bp; S.dpf[i] += (dp - S.dpf[i]) * Math.min(1, h / 0.3);
    let st = S.st[i];
    if (st === 0) { S.wc[i] += (bp - S.wc[i]) * h / (bp > S.wc[i] ? 20 : 15); if (S.wc[i] - bp > 0.15) { st = 1; S.pmin[i] = bp; } }
    if (st < 2 && S.dpf[i] < -0.9 && bp < 4.4) { st = 2; S.pmin[i] = bp; }
    if (st >= 1) { S.pmin[i] = Math.min(S.pmin[i], bp); if (bp > S.pmin[i] + 0.25 && (st === 1 || bp > 3.5)) { st = 0; S.wc[i] = Math.min(S.wc[i], bp + 0.08); } }
    S.st[i] = st;
    if (i === 0) continue;
    if (st === 0) { if (bp > S.zr[i]) { const q = (bp - S.zr[i]) * Math.min(1, h / 25); S.zr[i] += q; tm[i] -= q * 3.5; } S.pc[i] = Math.max(0, S.pc[i] - S.pc[i] * h / 14); }
    else { const want = st === 2 ? md.pc : clamp(2.5 * (S.wc[i] - bp) - 0.1, 0, md.pc), tg = Math.min(want, S.zr[i] - 0.1);
      if (S.pc[i] < tg) { const d = (tg - S.pc[i]) * Math.min(1, h / (st === 2 ? 4 : 5)); S.pc[i] += d; S.zr[i] -= d * 0.25; } }
  }
  const auto = S.st[0] ? Math.min(LOC.pcl, S.st[0] === 2 ? LOC.pcl : Math.max(0, 2.5 * (S.wc[0] - tm[0]))) : 0, plT = C.ax < 0 ? 0 : Math.max(C.ax, auto);
  S.pl += (plT - S.pl) * Math.min(1, h / (plT > S.pl ? 2.5 : 4));
  // --- механик: зүтгэлт (өдөөлтийн хоцрогдол), барьцалдалт, эсэргүүцэл, тоормос, 3 масс + холбогч (завсар, хатуулаг, унтралт) ---
  const vk = S.v[0] * 3.6, Fa = psiK(vk) * (C.adh ?? 1) * (C.sand ? 1.2 : 1) * LOC.P * GW, Ft = C.cut ? 0 : tracTgt(C.pos, vk);
  S.F += (Ft - S.F) * Math.min(1, h / (Ft > S.F ? 2.2 : 0.8));
  S.slip = S.F > Fa ? 1 : 0; const Fw = Math.min(S.F, Fa * (S.slip ? 0.85 : 1));
  const Ud = dbF(C.db || 0, vk); S.Fdb += (Ud - S.Fdb) * Math.min(1, h / 1.5);
  const vv = S.v, m = S.m, q0 = md.q / 4;
  let r0 = 0, r1 = 0, r2 = 0, g0 = 0, g1 = 0, g2 = 0;
  for (let i = 0; i < 3; i++) {
    const v = vv[i] * 3.6, sc = i === 0 ? S.s[0] - LOC.len / 2 : i === 1 ? S.s[1] - S.L1 / 2 : S.s[2] - S.L2 / 2;
    const w0 = i ? wWag(v, q0) + (v < 3 ? 28 / (q0 + 7) * (1 - v / 3) : 0) : wLoc(v) + (v < 3 ? 2 * (1 - v / 3) : 0);
    const W = S.q[i] * GW * w0, Gf = S.q[i] * GW * (G ? G(sc) : 0); // Н
    const B = 1e3 * (i ? phiC(v) * (i === 1 ? S.n1 : S.n2) * md.K * S.pc[i] / md.pc : phiI(v) * LOC.Kb * S.pl / LOC.pcl + S.Fdb);
    if (i === 0) { r0 = W + B; g0 = Gf; } else if (i === 1) { r1 = W + B; g1 = Gf; } else { r2 = S.n2 ? W + B : 0; g2 = S.n2 ? Gf : 0; }
  }
  const c12 = 0.6 * Math.sqrt(S.k12 * m[0] * m[1] / (m[0] + m[1])), c23 = 0.6 * Math.sqrt(S.k23 * m[1] * m[2] / (m[1] + m[2]));
  const f12 = coup(S.s[0] - S.s[1] - S.d12, vv[0] - vv[1], S.dl12, S.k12, c12), f23 = S.n2 ? coup(S.s[1] - S.s[2] - S.d23, vv[1] - vv[2], S.dl23, S.k23, c23) : 0;
  S.f12 = f12; S.f23 = f23;
  const ex0 = Fw * 1e3 - f12 - g0, ex1 = f12 - f23 - g1, ex2 = f23 - g2;
  const mv = (i, drive, res) => { let a; if (vv[i] > 1e-4) a = (drive - res) / m[i]; else { a = Math.abs(drive) > res ? (drive - Math.sign(drive) * res) / m[i] : 0; if (a < 0) a = 0;
    } vv[i] = Math.max(0, vv[i] + a * h); return a; };
  S.a = mv(0, ex0, r0); mv(1, ex1, r1); if (S.n2) mv(2, ex2, r2); else { vv[2] = vv[1]; S.s[2] = S.s[1] - S.d23; }
  for (let i = 0; i < 3; i++) S.s[i] += vv[i] * h;
  { // хатуу бүрэлдэхүүний (квази-статик) холбогчийн хүч → динамик илүүдэл = цохилтын орлуулга
    const e0 = Fw * 1e3 - g0 - (vv[0] > 0 ? r0 : 0), e1 = -g1 - (vv[1] > 0 ? r1 : 0), e2 = -g2 - (vv[2] > 0 ? r2 : 0), a = (e0 + e1 + e2) / (m[0] + m[1] + m[2]);
    S.dyn = vv[0] > 0.3 ? Math.max(Math.abs(f12 - (e0 - m[0] * a)), Math.abs(f23 - (m[2] * a - e2))) : 0; }
  // түлш: дизелийн чадал = дугуйн чадал / η (0.78) + позицийн сул алдагдал; g_e = 205 + 40(1 − x)² г/кВт·ц (сургалтын)
  const Pd = Fw * S.v[0] / 0.78, x = Pd / LOC.Pd, ge = 205 + 40 * (1 - Math.min(1, x)) ** 2;
  S.fuel += (LOC.idle * (1 + 1.5 * (C.cut ? 0 : C.pos) / 15) + Pd * ge / 1000) / 3600 * h;
}

/* ======================= маршрут: уклон, хурдны бүс, дохио, тэмдэг, өртөө (seed) ======================= */
const VMAX = 80; // ачааны галт тэрэгний зам дээрх хурд (сургалтын)
function mkRoute(seed, km, kind) {
  const r = rng(seed ^ 0x2545f491), Lr = km * 1000, R = { L: Lr, kind, gr: [], zn: [], sg: [], bd: [], st: [], stop: 0, end: Lr, mid: 0, side: false, gi: 0 };
  const zone = (a, b, v, nm, board) => { R.zn.push({ a, b, v, nm }); if (board) { R.bd.push({ s: a, ty: "lim", v }); R.bd.push({ s: b, ty: "end" }); R.bd.push({ s: a - 800, ty: "warn", v }); } };
  const sig = (s, ty, nm, n, asp) => R.sg.push({ s, ty, nm, n, asp });
  const flat = [];
  if (kind === "sim") {
    const S = R.stop = Lr - 150; R.end = S;
    R.st.push({ a: -1000, b: 80, nm: "А өртөө", c: "#f2dfae" }); flat.push([-1300, 450]);
    sig(70, "ext", "Ч2", 3, "G"); zone(-1000, 350, 40, "Өртөөний сум");
    if (km >= 10) { const m = R.mid = Math.round(Lr / 2 / 100) * 100; R.st.push({ a: m - 550, b: m + 550, nm: "Зөрлөг", c: "#dbeafe", small: 1 }); flat.push([m - 800, m + 800]);
      sig(m - 650, "ent", "Н", 5, "G"); sig(m + 600, "ext", "Ч", 3, "G"); }
    R.st.push({ a: S - 1050, b: S + 90, nm: "Б өртөө", c: "#fde2c8" }); flat.push([S - 1350, Lr + 1500]);
    sig(S - 2700, "blk", "", 3, "Yf"); sig(S - 1100, "ent", "Н", 5, "YY"); sig(S + 60, "ext", "Ч1", 3, "R");
    zone(S - 1100, Lr + 1500, 40, "Хажуугийн зам (сум)"); R.bd.push({ s: S, ty: "stop" });
    let p = 1500 + r() * 400; const lim = S - 2700 - 1300;
    while (p < lim) { if (!R.mid || p < R.mid - 1650 || p > R.mid + 1500) sig(Math.round(p), "blk", "", 3, "G"); p += 1500 + r() * 600; }
    const a = 2600 + r() * Math.max(200, S - 6500 - 2600), len = 400 + r() * 400;
    let za = Math.round(a / 50) * 50; if (R.mid && za + len > R.mid - 900 && za < R.mid + 900) za = R.mid + 950;
    if (za + len < S - 3200) zone(za, za + Math.round(len / 50) * 50, r() < 0.5 ? 25 : 40, "Түр хязгаарлалт", true);
  } else {
    R.end = Lr; const m = R.mid = Math.round(Lr / 2 / 100) * 100; R.side = r() < 0.6;
    R.st.push({ a: m - 550, b: m + 550, nm: "Зөрлөг", c: "#dbeafe", small: 1 }); flat.push([m - 800, m + 800]);
    sig(m - 650, "ent", "Н", 5, null); sig(m + 600, "ext", "Ч", 3, null);
    if (R.side) zone(m - 650, m + 650, 40, "Зөрлөгийн хажуугийн зам");
    let p = 700 + r() * 200; while (p < Lr + 2500) { if (p < m - 1650 || p > m + 1500) sig(Math.round(p), "blk", String(2 * R.sg.length + 1), 3, null); p += 1300 + r() * 300; }
    const a = 2400 + r() * 1200; zone(Math.round(a / 50) * 50, Math.round((a + 450) / 50) * 50, 40, "Түр хязгаарлалт", true);
    R.bd.push({ s: Lr, ty: "fin" });
  }
  R.sg.sort((x, y) => x.s - y.s); R.bd.sort((x, y) => x.s - y.s); R.zn.sort((x, y) => x.a - y.a);
  // уклон: өртөө орчим хавтгай, бусад нь 0.7–1.8 км-ийн хэсэг, i ∈ [−6, +7] ‰ (тэмдэг ээлжилнэ)
  let p = -1500, sg = r() < 0.5 ? 1 : -1;
  while (p < Lr + 1500) {
    const fz = flat.find((f) => p >= f[0] && p < f[1]); let b, i;
    if (fz) { b = fz[1]; i = Math.round((r() * 2 - 1) * 1); }
    else { b = p + 700 + r() * 1100; const nf2 = flat.find((f) => f[0] > p && f[0] < b); if (nf2) b = nf2[0]; sg = -sg; i = sg * Math.round(1 + r() * (kind === "sim" ? 6 : 4)); }
    b = Math.round(b / 50) * 50; if (b <= p) b = p + 50;
    R.gr.push({ a: p, b, i }); if (p > -200 && p < Lr) R.bd.push({ s: p, ty: "grd", i, len: b - p }); p = b;
  }
  R.bd.sort((x, y) => x.s - y.s);
  return R;
}
function gAt(R, s) { const g = R.gr; let i = clamp(R.gi, 0, g.length - 1); while (i > 0 && s < g[i].a) i--; while (i < g.length - 1 && s >= g[i].b) i++; R.gi = i; return g[i] ? g[i].i : 0; }
const limAt = (R, s) => { let v = VMAX; for (const z of R.zn) if (s >= z.a && s < z.b) v = Math.min(v, z.v); return v; };
// галт тэрэгний бүх урт хязгаарлалтын бүсээс гартал (сүүл вагон) хязгаар үйлчилнэ
const effLim = (R, s, Lt) => { let v = VMAX; for (const z of R.zn) if (z.a <= s && z.b > s - Lt) v = Math.min(v, z.v); return v; };
function nextLim(R, s, cur) { let best = null; for (const z of R.zn) if (z.a > s && z.v < cur && (!best || z.a < best.a)) best = z; return best ? { v: best.v, d: best.a - s } : null; }
// жишиг явалт (нэг масс): хязгаараас 3 км/ц доош, удаашрах муруй 0.22 м/с², зогсох тэмдэг рүү — хугацаа ба түлш (үнэлгээний суурь)
function refRun(R, N, md) {
  const q = (WM[md] || WM.ld).q, m = (LOC.P * 1.12 + N * q * 1.06) * 1e3, Lt = trainLen(N), bd = 0.22, h = 0.25;
  let s = 0, v = 0, t = 0, fuel = 0;
  while (t < 5400 && s < R.stop - 0.5) {
    const vk = v * 3.6; let tg = effLim(R, s, Lt) - 3;
    for (const z of R.zn) if (z.a > s) tg = Math.min(tg, Math.sqrt((z.v - 3) ** 2 / 12.96 + 2 * bd * (z.a - s)) * 3.6);
    tg = Math.min(tg, Math.sqrt(2 * bd * Math.max(0, R.stop - s)) * 3.6 + 2);
    const w = (LOC.P * wLoc(vk) + N * q * wWag(vk, q / 4)) * GW + (LOC.P + N * q) * GW * gAt(R, s - Lt / 2), need = w; // Н
    let Fw = 0, k = 0, a;
    if (vk < tg - 1.5) { k = 15; Fw = Math.min(tracTgt(15, vk), psiK(vk) * LOC.P * GW) * 1e3; a = (Fw - need) / m; }
    else if (vk > tg + 0.5) a = -Math.max(bd, need / m);
    else { Fw = clamp(need, 0, tracTgt(15, vk) * 1e3); k = Fw > 0 ? 15 * Math.pow(Fw * v / 1e3 / LOC.Pw, 1 / 1.6) : 0; a = (Fw - need) / m; }
    v = Math.max(0, v + a * h); if (v < 0.05 && s < R.stop - 2 && vk >= tg) v = 0.5; s += v * h; t += h;
    const Pd = Fw * v / 1e3 / 0.78, x = Pd / LOC.Pd; fuel += (LOC.idle * (1 + 1.5 * k / 15) + Pd * (205 + 40 * (1 - Math.min(1, x)) ** 2) / 1000) / 3600 * h;
  }
  return { t, fuel };
}

/* ======================= урагш харах ертөнц (sim, sig): 1 нэгж = 4 м, урагш = −z ======================= */
const KS = 0.25, ZH = 6, EYE = 1.125, VIS = 900, XS = 0.8; // нэгж/м; илчит тэрэгний урд үзүүрийн z; нүдний өндөр; харагдах зай, м; дохионы x
const zOf = (r, s) => ZH - (r - s) * KS, pmod = (a, b) => ((a % b) + b) % b;
const HZ = "#dde4e6"; // тэнгэрийн хаяа = манангийн өнгө
const LC = { Y: "#fbbf24", G: "#22c55e", R: "#ef4444", W: "#e0f2fe" }, LOFF = "#1e293b", LSEQ = ["Y", "G", "R", "Y", "W"]; // дээрээс доош
// дохионы утга → дэнлүү бүр (0 унтарсан, 1 асах, 2 анивчих)
const ASP = { G: [0, 1, 0, 0, 0], Y: [1, 0, 0, 0, 0], R: [0, 0, 1, 0, 0], YY: [1, 0, 0, 1, 0], Yf: [2, 0, 0, 0, 0], YfY: [2, 0, 0, 1, 0], RW: [0, 0, 1, 0, 2] };
const ASPN = { G: "ногоон", Y: "шар", R: "улаан", YY: "хоёр шар", Yf: "шар анивчих", YfY: "шар анивчих + шар", RW: "улаан + цагаан анивчих" };
function cursor(list, s0, c) { let i = clamp(c, 0, list.length); while (i > 0 && list[i - 1].s >= s0) i--; while (i < list.length && list[i].s < s0) i++; return i; }
function world(X, o = {}) {
  const low = isLow(), W = {};
  // --- орчин: лабораторийн өрөөг нууж тэнгэр, манан (dispose-д, хэн нэгэн сэдвийг солиогүй бол сэргээнэ) ---
  const sc = X.g.parent; let saved = null, myBg = null, room = null;
  if (sc && sc.isScene) {
    for (const ch of sc.children) if (ch !== X.g && ch.isGroup && ch.children.some((m) => m.geometry?.parameters?.width === 120 && m.geometry?.parameters?.height === 120)) { room = ch; break; }
  }
  // world() бүтэн баригдсаны дараа л солино: дундуур алдаа гарвал (dispose-гүй) өрөө нуугдсан хэвээр үлдэхгүй
  const swap = () => { if (!sc || !sc.isScene) return; myBg = X.col(HZ); saved = { bg: sc.background, fog: sc.fog ? [sc.fog.color.clone(), sc.fog.near, sc.fog.far] : null, room: room ? room.visible : null };
    sc.background = myBg; if (sc.fog) { sc.fog.color.copy(myBg); sc.fog.near = 55; sc.fog.far = 190; } if (room) room.visible = false; };
  W.restore = () => { if (!sc || !saved || sc.background !== myBg) return; sc.background = saved.bg; if (sc.fog && saved.fog) { sc.fog.color.copy(saved.fog[0]); sc.fog.near = saved.fog[1];
    sc.fog.far = saved.fog[2]; } if (room && saved.room != null) room.visible = saved.room; saved = null; };
  // --- тэнгэр (үүлтэй), алсын толгод, тал ---
  const [skc, sk] = canvas(512, 256), sgr = sk.createLinearGradient(0, 0, 0, 256);
  sgr.addColorStop(0, "#3a72bd"); sgr.addColorStop(0.25, "#5f95d3"); sgr.addColorStop(0.4, "#93b9e0"); sgr.addColorStop(0.47, "#c6d6e3"); sgr.addColorStop(0.5, HZ); sgr.addColorStop(0.56, "#d2d8d0");
    sgr.addColorStop(1, "#bcc4b3");
  sk.fillStyle = sgr; sk.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 26; i++) { const x = hash(i * 3 + 1) * 512, y = 40 + hash(i * 5 + 2) * 70, w = 30 + hash(i * 7 + 3) * 70; for (let k = 0; k < 5;
    k++) { const g = sk.createRadialGradient(x + k * w * 0.22, y - (k % 2) * 6, 0, x + k * w * 0.22, y - (k % 2) * 6, w * 0.32);
    g.addColorStop(0, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)"); sk.fillStyle = g; sk.fillRect(x - w, y - w, w * 3, w * 2); } }
  const sky = noRay(mesh(new T.SphereGeometry(200, 32, 16), new T.MeshBasicMaterial({ map: ctex(skc), side: T.BackSide, fog: false, depthWrite: false, transparent: true, toneMapped: false })));
  sky.renderOrder = -10; X.add(sky, 0, 0, ZH);
  const [hc, hx] = canvas(1024, 64);
  const ridge = (amp, col, k) => { hx.fillStyle = col; hx.beginPath(); hx.moveTo(0, 64); for (let x = 0; x <= 1024; x += 8) { const u = x / 1024 * TAU;
    hx.lineTo(x, 64 - amp * (0.55 + 0.25 * Math.sin(u * 3 + k) + 0.15 * Math.sin(u * 7 + k * 2) + 0.05 * Math.sin(u * 17 + k))); } hx.lineTo(1024, 64); hx.closePath(); hx.fill(); };
  ridge(46, "#b8c5c9", 1); ridge(30, "#a6b4ae", 4); const hg = hx.createLinearGradient(0, 30, 0, 64); hg.addColorStop(0, "rgba(221,228,230,0)"); hg.addColorStop(1, HZ); hx.fillStyle = hg; hx.fillRect(0, 30, 1024, 34);
  const hills = noRay(mesh(new T.CylinderGeometry(190, 190, 14, 64, 1, true), new T.MeshBasicMaterial({ map: ctex(hc), side: T.BackSide, fog: false, depthWrite: false, transparent: true, toneMapped: false })));
  hills.renderOrder = -9; X.add(hills, 0, 6, ZH);
  const [gc, gx] = canvas(256, 256); gx.fillStyle = "#7f8d4d"; gx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const k = hash(i + 333); gx.fillStyle = k < 0.33 ? "rgba(92,108,54,.32)" : k < 0.66 ? "rgba(186,176,112,.34)" : "rgba(124,136,72,.3)";
    gx.fillRect(hash(i) * 256, hash(i + 7777) * 256, 2 + k * 6, 1 + k * 3); }
  const gt = ctex(gc); gt.wrapS = gt.wrapT = T.RepeatWrapping; gt.repeat.set(96, 96);
  const ground = noRay(mesh(new T.PlaneGeometry(480, 480), new T.MeshStandardMaterial({ map: gt, roughness: 1 }))); ground.rotation.x = -Math.PI / 2; X.add(ground, 0, 0, ZH - 180);
  // --- зам: замын зурвас, балласт, төмөр (тогтмол), дэр мод (InstancedMesh, модулиар гүйлгэнэ) ---
  X.add(noRay(mesh(boxG(3.2, 0.008, 330), own(X, "#706a5b", { r: 1 }))), 0, 0.002, ZH - 140);
  X.add(noRay(mesh(boxG(1.4, 0.008, 330), own(X, "#7a6a4f", { r: 1 }))), -7.5, 0.002, ZH - 140);
  X.add(noRay(mesh(boxG(1.3, 0.06, 330), own(X, "#6c665d", { r: 0.95 }))), 0, 0, ZH - 140);
  X.add(noRay(mesh(boxG(0.92, 0.018, 330), own(X, "#78726a", { r: 0.95 }))), 0, 0.06, ZH - 140);
  const railM = own(X, "#9ca3af", { m: 0.85, r: 0.3 }); for (const x of [-0.19, 0.19]) X.add(noRay(mesh(boxG(0.018, 0.035, 330), railM)), x, 0.115, ZH - 140);
  const SP = 0.55 * KS, NSL = low ? 380 : 620, slg = new T.Group(); X.g.add(slg);
  const sl = noRay(imesh(X, boxG(0.69, 0.04, 0.06), own(X, "#5b4b3d", { r: 0.9 }), NSL, slg)); for (let i = 0; i < NSL; i++) put(sl, i, 0, 0.075, -i * SP); U(sl);
  // --- шугамын дагуух: холбооны тулгуур 50 м, пикет 100 м, өвс бут ---
  const PS = 50 * KS, NP = 15, plg = new T.Group(); X.g.add(plg);
  const pole = noRay(imesh(X, cylG(0.035, 2.4), own(X, "#6b5440", { r: 0.9 }), NP, plg)), arm = noRay(imesh(X, boxG(0.7, 0.035, 0.035), own(X, "#6b5440", { r: 0.9 }), NP, plg));
  for (let i = 0; i < NP; i++) { put(pole, i, 3.3, 0, -i * PS); put(arm, i, 3.3, 2.18, -i * PS); } U(pole); U(arm);
  const wM = own(X, "#3f3f46", { m: 0.5 }); for (const dx of [-0.3, -0.12, 0.12, 0.3]) X.add(noRay(mesh(boxG(0.008, 0.008, 330), wM)), 3.3 + dx, 2.23, ZH - 140);
  const PK = 100 * KS, NK = 9, pkg = new T.Group(); X.g.add(pkg);
  const pk = noRay(imesh(X, boxG(0.03, 0.2, 0.03), own(X, "#f8fafc", { r: 0.6 }), NK, pkg)); for (let i = 0; i < NK; i++) put(pk, i, 1.05, 0, -i * PK); U(pk);
  const NT = low ? 70 : 180, LW = 170, tuft = noRay(imesh(X, new T.ConeGeometry(0.16, 0.3, 5), own(X, "#ffffff", { r: 1 }), NT)), tf = [];
  const tcol = ["#6f7f3e", "#8a8a4a", "#5d6b35", "#9a8c5c", "#7a8a4a"].map((c) => X.col(c));
  for (let i = 0; i < NT; i++) { const sd = i % 2 ? 1 : -1, x = sd * (1.5 + Math.pow(hash(i * 3 + 9), 1.6) * 26); tf.push([x, hash(i * 7 + 1) * LW, 0.6 + hash(i * 11 + 5) * 1.4]);
    tuft.setColorAt(i, tcol[i % tcol.length]); }
  // --- км багана (2), тэмдэг (6), дохио (4) — давхар ашиглагдах цөөрөм; канвасыг зөвхөн оноолт солигдоход зурна ---
  const kmP = [0, 1].map(() => { const g = new T.Group(), [cv, c] = canvas(128, 64), tex = ctex(cv);
    g.add(mesh(boxG(0.05, 0.42, 0.05), own(X, "#f8fafc"))); const pl = mesh(new T.PlaneGeometry(0.2, 0.1), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); pl.position.set(0, 0.36, 0.03); g.add(pl);
    g.visible = false; X.g.add(g); noRay(pl); return { g, cv, c, tex, id: null }; });
  const glowT = (() => { const [cv, c] = canvas(64, 64), gg = c.createRadialGradient(32, 32, 0, 32, 32, 32); gg.addColorStop(0, "rgba(255,255,255,1)"); gg.addColorStop(0.25, "rgba(255,255,255,.55)");
    gg.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gg; c.fillRect(0, 0, 64, 64); return ctex(cv); })();
  const glow = () => { const sp = new T.Sprite(new T.SpriteMaterial({ map: glowT, color: X.col("#ffffff"), blending: T.AdditiveBlending, depthWrite: false, fog: false, transparent: true,
    toneMapped: false })); sp.renderOrder = 8; sp.visible = false; return sp; };
  const bdP = [0, 1, 2, 3, 4, 5].map(() => { const g = new T.Group(), [cv, c] = canvas(128, 128), tex = ctex(cv);
    g.add(mesh(boxG(0.035, 0.66, 0.035), own(X, "#e5e7eb"))); const pl = mesh(new T.PlaneGeometry(0.4, 0.4), new T.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true }));
      pl.position.set(0, 0.68, 0.02); g.add(pl);
    g.visible = false; X.g.add(g); noRay(pl); return { g, cv, c, tex, pl, id: null }; });
  const mastM = own(X, "#9ca3af", { m: 0.5, r: 0.4 }), headM = own(X, "#111827", { r: 0.6 });
  const sgP = [0, 1, 2, 3].map(() => { const g = new T.Group(); g.add(mesh(cylG(0.028, 1.48), mastM)); const hd = mesh(boxG(0.11, 1, 0.06), headM); g.add(hd);
    const bk = mesh(boxG(0.17, 1, 0.012), headM); g.add(bk); const L5 = LSEQ.map((_, j) => { const m = mesh(new T.SphereGeometry(0.026, 12, 8), bas(X, LOFF));
      m.position.set(0, 1.7 - j * 0.072, 0.035); g.add(m); return m; });
    const [cv, c] = canvas(64, 32), tex = ctex(cv), np = mesh(new T.PlaneGeometry(0.13, 0.065), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); np.position.set(0, 1.12, 0.03); g.add(np);
    const gl = [glow(), glow()]; gl.forEach((sp) => X.g.add(sp)); g.visible = false; X.g.add(g); g.traverse(noRay);
    return { g, hd, bk, L5, cv, c, tex, gl, id: null, key: "" }; });
  // --- өртөө (3): тавцан, байр, нэрийн самбар, хажуугийн зам, зогсож буй вагон, гэрэлтүүлгийн багана ---
  const stP = [0, 1, 2].map(() => { const g = new T.Group(), unit = (geo, c, x, y) => { const m = noRay(mesh(geo, own(X, c, { r: 0.85 }))); m.position.set(x, y, 0); g.add(m); return m; };
    const plat = unit(boxG(0.85, 0.11, 1), "#a8acb2", -0.86, 0), edge = unit(boxG(0.05, 0.006, 1), "#f8fafc", -0.48, 0.11);
    const trk = [-1.9, 1.45].map((x) => [unit(boxG(1.05, 0.06, 1), "#6c665d", x, 0), unit(boxG(0.018, 0.035, 1), "#9ca3af", x - 0.19, 0.08), unit(boxG(0.018, 0.035, 1), "#9ca3af", x + 0.19, 0.08)]);
    const bm = own(X, "#f2dfae", { r: 0.8 }), bld = noRay(mesh(boxG(1.5, 1.4, 3.2), bm)); bld.position.set(-3.4, 0, 0); g.add(bld);
    const roof = noRay(mesh(new T.ConeGeometry(1, 0.6, 4, 1), own(X, "#9f2d20", { r: 0.7 }))); roof.rotation.y = Math.PI / 4; roof.scale.set(1.25, 1, 2.45); roof.position.set(-3.4, 1.7, 0); g.add(roof);
    const [fc, fx] = canvas(512, 224), ft = ctex(fc), fac = noRay(mesh(new T.PlaneGeometry(3.2, 1.4), new T.MeshBasicMaterial({ map: ft, transparent: true, toneMapped: false, fog: true })));
    fac.rotation.y = Math.PI / 2; fac.position.set(-2.64, 0.7, 0); g.add(fac);
    const [nc, nx] = canvas(256, 64), nt = ctex(nc), nb = noRay(mesh(new T.PlaneGeometry(1.0, 0.25), new T.MeshBasicMaterial({ map: nt, toneMapped: false }))); g.add(nb);
    const npost = [-0.42, 0.42].map((dx) => unit(boxG(0.03, 0.5, 0.03), "#475569", 0, 0)); 
    const lm = [0, 1].map(() => unit(cylG(0.03, 2.2), "#64748b", -1.15, 0));
    const wg = noRay(imesh(X, boxG(0.8, 0.6, 3.3), own(X, "#ffffff", { r: 0.7 }), 8, g));
    g.visible = false; X.g.add(g);
    return { g, plat, edge, trk, bm, bld, roof, fac, fx, ft, nb, nx, nt, npost, lm, wg, a: 0, b: 0 }; });
  // --- өөрийн галт тэрэг (камерын байрлалд тогтмол): 2 секц илчит тэрэг + вагонууд ---
  const own3 = new T.Group(); X.g.add(own3);
  const bodyM = own(X, "#2f6b45", { r: 0.55, m: 0.1 }), stripeM = own(X, "#facc15", { r: 0.5 }), frameM = own(X, "#374151", { r: 0.6, m: 0.3 }), glassM = own(X, "#1e293b", { r: 0.15, m: 0.4 });
  for (let k = 0; k < 2; k++) {
    const z0 = ZH + k * 4.5, add = (m, x, y, z) => { m.position.set(x, y, z); own3.add(m); return m; };
    add(mesh(boxG(0.8, 0.98, 4.48), bodyM), 0, 0.32, z0 + 2.24); add(mesh(boxG(0.84, 0.1, 4.4), frameM), 0, 0.24, z0 + 2.24);
    if (k) add(mesh(boxG(0.6, 0.1, 3.0), frameM), 0, 1.3, z0 + 2.0); else add(mesh(boxG(0.6, 0.1, 2.6), frameM), 0, 1.3, z0 + 2.6);
    for (const bz of [0.95, 3.55]) add(mesh(boxG(0.66, 0.2, 1.45), frameM), 0, 0.03, z0 + bz);
    for (const sx of [-1, 1]) { const st = mesh(new T.PlaneGeometry(4.4, 0.05), stripeM); st.rotation.y = sx * Math.PI / 2; add(st, sx * 0.401, 0.62, z0 + 2.24); }
    const cabZ = k ? z0 + 4.48 + 0.001 : z0 - 0.001, wf = mesh(new T.PlaneGeometry(0.62, 0.26), glassM); wf.rotation.y = k ? 0 : Math.PI; add(wf, 0, 1.0, cabZ);
    const hl = mesh(new T.CircleGeometry(0.045, 16), bas(X, "#fff7d6")); hl.rotation.y = k ? 0 : Math.PI; add(hl, 0, 1.22, k ? cabZ + 0.001 : cabZ - 0.001);
  }
  const NWV = 16, wag = imesh(X, boxG(0.8, 0.6, 3.3), own(X, "#ffffff", { r: 0.7 }), NWV, own3), load = imesh(X, boxG(0.72, 0.1, 3.1), own(X, "#1f2328", { r: 0.95 }), NWV, own3);
  const bog = imesh(X, boxG(0.62, 0.2, 0.7), frameM, NWV * 2, own3);
  W.setTrain = (N, md) => { const n = Math.min(N, NWV), wc = [X.col("#6b3b2a"), X.col("#5b4636"), X.col("#4b5563"), X.col("#7c4a2d")];
    for (let i = 0; i < NWV; i++) { const z = ZH + 9 + (i + 0.5) * WLEN * KS; if (i < n) { put(wag, i, 0, 0.27, z); wag.setColorAt(i, wc[i % 4]);
      if (md !== "em") put(load, i, 0, 0.8 + (md === "ld" ? 0.04 : 0), z); else hide(load, i); put(bog, 2 * i, 0, 0.03, z - 1.15); put(bog, 2 * i + 1, 0, 0.03, z + 1.15); }
      else { hide(wag, i); hide(load, i); hide(bog, 2 * i); hide(bog, 2 * i + 1); } }
    U(wag); U(load); U(bog); };
  // --- урд явах галт тэрэг (sig): сүүлийн 12 вагон ба сүүлийн дохионы гэрэл ---
  let ld = null, ldTail = null, ldGlow = null;
  if (o.lead) { ld = noRay(imesh(X, boxG(0.8, 0.66, 3.3), own(X, "#ffffff", { r: 0.6 }), 12, null)); const lc = [X.col("#334155"), X.col("#1f2937"), X.col("#475569")]; for (let i = 0; i < 12;
    i++) ld.setColorAt(i, lc[i % 3]);
    ldTail = noRay(mesh(new T.CircleGeometry(0.06, 16), bas(X, "#ef4444"))); ldTail.visible = false; X.g.add(ldTail); ldGlow = glow(); ldGlow.material.color.copy(X.col(LC.R)); X.g.add(ldGlow); }
  // --- өгөгдөл холбох ---
  let R = null, cB = 0, cS = 0;
  const colOf = {}, lampCol = (k) => colOf[k] || (colOf[k] = X.col(k === "off" ? LOFF : LC[k]));
  function drawBoard(P, b) {
    const c = P.c; c.clearRect(0, 0, 128, 128);
    if (b.ty === "lim") { c.fillStyle = "#f8fafc"; rr(c, 6, 6, 116, 116, 10); c.fill(); c.lineWidth = 6; c.strokeStyle = "#111827"; c.stroke();
      txt(c, String(b.v), 64, 66, { f: F(64, 900), a: "center", c: "#111827" }); }
    else if (b.ty === "warn") { c.fillStyle = "#facc15"; rr(c, 6, 6, 116, 116, 10); c.fill(); c.lineWidth = 6; c.strokeStyle = "#111827"; c.stroke();
      txt(c, "!", 64, 50, { f: F(58, 900), a: "center", c: "#111827" }); txt(c, b.v + " км/ц", 64, 100, { f: F(22, 800), a: "center", c: "#111827" }); }
    else if (b.ty === "end") { c.fillStyle = "#16a34a"; rr(c, 6, 6, 116, 116, 10); c.fill(); txt(c, "ТӨГС", 64, 64, { f: F(34, 900), a: "center", c: "#ffffff" }); }
    else if (b.ty === "stop") { c.fillStyle = "#f8fafc"; rr(c, 6, 6, 116, 116, 10); c.fill(); c.lineWidth = 8; c.strokeStyle = "#dc2626"; c.stroke();
      txt(c, "ЗОГС", 64, 56, { f: F(36, 900), a: "center", c: "#dc2626" }); txt(c, "ачааны", 64, 92, { f: F(20, 800), a: "center", c: "#111827" }); }
    else if (b.ty === "fin") { c.fillStyle = "#1e3a8a"; rr(c, 6, 6, 116, 116, 10); c.fill(); txt(c, "ХЭСГИЙН", 64, 48, { f: F(22, 900), a: "center", c: "#fff" });
      txt(c, "ТӨГСГӨЛ", 64, 80, { f: F(22, 900), a: "center", c: "#fff" }); }
    else { c.fillStyle = "#f8fafc"; c.fillRect(8, 30, 112, 68); c.lineWidth = 4; c.strokeStyle = "#111827"; c.strokeRect(8, 30, 112, 68); const up = b.i > 0, fl = b.i === 0;
      line(c, 16, fl ? 52 : up ? 62 : 44, 112, fl ? 52 : up ? 42 : 62, "#111827", 5); txt(c, (b.i > 0 ? "+" : "") + b.i + " ‰", 64, 78, { f: F(24, 900), a: "center", c: "#111827" }); }
    P.tex.needsUpdate = true;
  }
  function drawStation(P, st) {
    const small = !!st.small, len = (st.b - st.a) * KS; P.a = st.a; P.b = st.b;
    P.plat.visible = P.edge.visible = !small; P.plat.scale.z = P.edge.scale.z = len * 0.75; P.trk.forEach((t, j) => t.forEach((m) => { m.scale.z = len; m.visible = !small || j === 0; }));
    P.bm.color.copy(X.col(st.c)); const bw = small ? 0.5 : 1, bl = small ? 0.45 : 1; P.bld.scale.set(bw, small ? 0.6 : 1, bl); P.roof.scale.set(1.25 * bw, small ? 0.7 : 1, 2.45 * bl);
      P.roof.position.y = small ? 1.05 : 1.7;
    P.fac.visible = !small; P.lm.forEach((m, j) => { m.position.z = (j ? -0.3 : 0.3) * len; m.visible = !small; });
    P.nb.position.set(-0.85, 0.62, len / 2 - 0.6); P.npost.forEach((m, j) => m.position.set(-0.85 + (j ? 0.42 : -0.42), 0, len / 2 - 0.6));
    const f = P.fx; f.clearRect(0, 0, 512, 224); for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) { f.fillStyle = "#334155"; f.fillRect(26 + i * 70, 30 + j * 96, 40, 56);
      f.fillStyle = "rgba(148,197,255,.5)"; f.fillRect(30 + i * 70, 34 + j * 96, 32, 22); }
    f.fillStyle = "#7c2d12"; f.fillRect(232, 140, 48, 84); P.ft.needsUpdate = true;
    const n = P.nx; n.fillStyle = "#1e3a8a"; n.fillRect(0, 0, 256, 64); n.strokeStyle = "#f8fafc"; n.lineWidth = 4; n.strokeRect(4, 4, 248, 56);
      txt(n, st.nm, 128, 33, { f: F(30, 900), a: "center", c: "#f8fafc" }); P.nt.needsUpdate = true;
    const wcs = ["#6b3b2a", "#4b5563", "#334155", "#7c4a2d"]; for (let i = 0; i < 8; i++) { if (small || i > 5) { hide(P.wg, i); continue; } put(P.wg, i, 1.45, 0.27, -len * 0.25 + i * WLEN * KS);
      P.wg.setColorAt(i, X.col(wcs[i % 4])); } U(P.wg);
  }
  W.setRoute = (r) => { R = r; cB = cS = 0; bdP.forEach((p) => (p.id = null)); sgP.forEach((p) => { p.id = null; p.key = ""; }); kmP.forEach((p) => (p.id = null));
    stP.forEach((p, i) => { const st = R.st[i]; p.g.visible = false; p.st = st || null; if (st) drawStation(p, st); }); };
  const camZ = ZH + 0.45;
  W.upd = (s, t, aspFn, lead) => {
    if (!R) return; const sK = s * KS;
    slg.position.z = ZH + 12 + pmod(sK, SP); plg.position.z = ZH + 14 + pmod(sK, PS); pkg.position.z = ZH + 10 + pmod(sK + 0.3, PK);
    gt.offset.y = pmod(sK / 5, 1);
    for (let i = 0; i < NT; i++) { const q = tf[i], z = ZH + 16 - pmod(q[1] - sK, LW); put(tuft, i, q[0], 0, z, q[2], q[2] * (0.7 + 0.3 * hash(i)), q[2]); } U(tuft);
    // км багана
    const k0 = Math.ceil((s - 40) / 1000);
    for (let j = 0; j < 2; j++) { const km = k0 + j, P = kmP[pmod(km, 2)]; if (km * 1000 > s + VIS || km < 0) { P.g.visible = false; continue; }
      if (P.id !== km) { P.id = km; const c = P.c; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, 128, 64); c.strokeStyle = "#111827"; c.lineWidth = 5; c.strokeRect(3, 3, 122, 58);
        txt(c, String(km), 64, 34, { f: F(38, 900), a: "center", c: "#111827" }); P.tex.needsUpdate = true; }
      P.g.visible = true; P.g.position.set(2.2, 0, zOf(km * 1000, s)); }
    // тэмдэг
    const bd = R.bd; cB = cursor(bd, s - 40, cB);
    for (let k = cB; k < cB + bdP.length; k++) { const P = bdP[k % bdP.length], b = bd[k]; if (!b || b.s > s + VIS) { P.g.visible = false; continue; }
      if (P.id !== k) { P.id = k; drawBoard(P, b); } P.g.visible = true; P.g.position.set(b.ty === "grd" ? 2.0 : 0.9, 0, zOf(b.s, s)); }
    // дохио
    const sg = R.sg; cS = cursor(sg, s - 30, cS);
    for (let k = cS; k < cS + sgP.length; k++) { const P = sgP[k % sgP.length], d = sg[k];
      if (!d || d.s > s + VIS + 300) { P.g.visible = false; P.gl[0].visible = P.gl[1].visible = false; continue; }
      if (P.id !== k) { P.id = k; P.key = ""; const n = d.n, hh = n * 0.072 + 0.03; P.hd.scale.y = hh; P.hd.position.y = 1.74 - hh + 0.012; P.bk.scale.y = hh + 0.05; P.bk.position.y = P.hd.position.y - 0.025;
        P.L5.forEach((m, j) => (m.visible = j < n)); const c = P.c; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, 64, 32); c.strokeStyle = "#111827"; c.lineWidth = 3; c.strokeRect(2, 2, 60, 28);
          txt(c, d.nm || "—", 32, 17, { f: F(18, 900), a: "center", c: "#111827" }); P.tex.needsUpdate = true; }
      const z = zOf(d.s, s); P.g.visible = true; P.g.position.set(XS, 0, z);
      const asp = aspFn(k) || "R", pat = ASP[asp] || ASP.R, fl = pmod(t, 1) < 0.55, key = asp + (fl ? 1 : 0);
      if (key !== P.key) { P.key = key; let gi = 0; P.gl[0].visible = P.gl[1].visible = false;
        for (let j = 0; j < d.n; j++) { const on = pat[j] === 1 || (pat[j] === 2 && fl); P.L5[j].material.color.copy(lampCol(on ? LSEQ[j] : "off"));
          if (on && gi < 2) { const sp = P.gl[gi++]; sp.material.color.copy(lampCol(LSEQ[j])); sp.userData.y = 1.7 - j * 0.072; sp.visible = true; } } }
      const dist = Math.max(0.3, camZ - z), gs = clamp(dist * 0.022, 0.08, 6);
      for (const sp of P.gl) if (sp.visible) { sp.position.set(XS, sp.userData.y, z + 0.04); sp.scale.set(gs, gs, 1); } }
    // өртөө
    for (const P of stP) { if (!P.st) continue; const vis = P.b > s - 120 && P.a < s + VIS + 200; P.g.visible = vis; if (vis) P.g.position.z = zOf((P.a + P.b) / 2, s); }
    // урд явах галт тэрэг
    if (ld) { const on = lead && lead.s - lead.len < s + VIS + 100 && lead.s > s, lx = (r) => lead && lead.x ? lead.x * clamp((r - lead.xa) / 80, 0, 1) * clamp((lead.xb - r) / 80, 0, 1) : 0;
      for (let i = 0; i < 12; i++) { const r0 = lead ? lead.s - lead.len + (i + 0.5) * WLEN : 0; if (on && r0 > s + 2) put(ld, i, lx(r0), 0.27, zOf(r0, s)); else hide(ld, i); } U(ld);
      const rt = lead ? lead.s - lead.len : 0, zt = zOf(rt, s), tv = !!on && rt > s; ldTail.visible = ldGlow.visible = tv;
      if (tv) { const x0 = lx(rt + 1) + 0.28; ldTail.position.set(x0, 0.4, zt - 0.08); const gs = clamp((camZ - zt) * 0.02, 0.06, 5); ldGlow.position.set(x0, 0.4, zt - 0.07); ldGlow.scale.set(gs, gs, 1); } }
  };
  W.shadows = () => { X.g.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = m === ground; } }); own3.traverse((m) => { if (m.isMesh && !m.isInstancedMesh) m.castShadow = true; }); };
  W.camCab = { pos: [0.22, EYE, camZ], target: [0.22, EYE - 1.56, camZ - 30] };
  W.camSide = { pos: [3.4, 1.9, ZH - 5.5], target: [0, 0.7, ZH + 5] };
  W.camTop = { pos: [7, 15, ZH + 24], target: [0, 0, ZH + 9] };
  swap();
  return W;
}

/* ======================= бүхээгийн HUD (sim, sig): хурд хэмжүүр, манометр, позиц, кабины дохио, мэдээлэл ======================= */
const ALS = { Z: ["З", "#22c55e", "ногоон"], Y: ["Ж", "#fbbf24", "шар"], KY: ["КЖ", "#f97316", "улаан-шар"], K: ["К", "#ef4444", "улаан"], B: ["Б", "#e2e8f0", "цагаан"] };
const ALSK = Object.keys(ALS);
function dash(X) {
  const host = X.hud(`<style>.drv-h{position:absolute;left:0;right:0;bottom:0;height:150px}.drv-h canvas{display:block;width:100%;height:100%}
.drv-m{position:absolute;left:50%;top:10px;transform:translateX(-50%);padding:6px 14px;border-radius:10px;background:rgba(15,23,42,.84);
color:#fde68a;font:800 14px/1.3 Manrope,system-ui,sans-serif;max-width:min(560px,90%);text-align:center;box-shadow:0 6px 18px -8px rgba(0,0,0,.6)}
.drv-m.bad{color:#fee2e2;background:rgba(153,27,27,.9)}@media (max-width:900px){.drv-m{top:58px}}@media (max-width:560px){.drv-m{font-size:12px;padding:4px 10px}}</style>
<div class="drv-h"><canvas aria-hidden="true"></canvas></div><div class="drv-m" role="status" aria-live="polite" hidden></div>`);
  const box = host.querySelector(".drv-h"), cv = box.querySelector("canvas"), c = cv.getContext("2d"), $m = host.querySelector(".drv-m");
  let W = 0, H = 0, dpr = 1, mT = 0;
  const fit = () => { const w = Math.round(host.clientWidth || 640), h = w < 560 ? 104 : w < 900 ? 132 : 150, d = Math.min(2, devicePixelRatio || 1);
    if (w !== W || h !== H || d !== dpr) { W = w; H = h; dpr = d; box.style.height = h + "px"; cv.width = Math.max(1, Math.round(w * d)); cv.height = Math.round(h * d); } c.setTransform(dpr, 0, 0, dpr, 0, 0); };
  function dial(x, y, r, lo, hi, maj, needles, marks, ttl, sub) {
    c.fillStyle = "#0b1220"; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.lineWidth = Math.max(1.5, r * 0.04); c.strokeStyle = "#64748b"; c.stroke();
    const A = (v) => (135 + 270 * (clamp(fin(v, lo), lo, hi) - lo) / (hi - lo)) * D2R;
    for (const m of marks) { c.strokeStyle = m[2]; c.lineWidth = r * (m[3] || 0.1); c.beginPath(); c.arc(x, y, r * 0.87, A(m[0]), A(m[1])); c.stroke(); }
    c.strokeStyle = "#cbd5e1";
    for (let k = 0, v = lo; v <= hi + 1e-9; k++, v = lo + k * maj / 2) { const a = A(v), big = k % 2 === 0, r0 = r * (big ? 0.74 : 0.82); c.lineWidth = big ? 2 : 1;
      c.beginPath(); c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); c.lineTo(x + Math.cos(a) * r * 0.93, y + Math.sin(a) * r * 0.93); c.stroke();
      if (big && r > 34) txt(c, String(+v.toFixed(1)), x + Math.cos(a) * r * 0.57, y + Math.sin(a) * r * 0.57, { f: F(Math.max(8, r * 0.16), 700), a: "center", c: "#94a3b8" }); }
    c.lineCap = "round"; for (const n of needles) { const a = A(n[0]); c.strokeStyle = n[1]; c.lineWidth = n[2] || 3; c.beginPath(); c.moveTo(x - Math.cos(a) * r * 0.12, y - Math.sin(a) * r * 0.12);
      c.lineTo(x + Math.cos(a) * r * 0.84, y + Math.sin(a) * r * 0.84); c.stroke(); }
    c.lineCap = "butt"; c.fillStyle = "#e2e8f0"; c.beginPath(); c.arc(x, y, Math.max(2, r * 0.07), 0, TAU); c.fill();
    if (ttl) txt(c, ttl, x, y + r * 0.36, { f: F(Math.max(8, r * 0.15), 800), a: "center", c: "#94a3b8" });
    if (sub) txt(c, sub[0], x, y + r * 0.66, { f: FM(Math.max(10, r * 0.25)), a: "center", c: sub[1] || "#f8fafc" });
  }
  function lamp(x, y, r, code, t) {
    const L0 = ALS[code] || ALS.B; c.fillStyle = "#020617"; rr(c, x - r * 1.15, y - r * 1.15, r * 2.3, r * 2.3, r * 0.4); c.fill();
    const fl = code === "K" ? pmod(t, 0.8) < 0.45 : true;
    if (code === "KY") { c.fillStyle = "#ef4444"; c.beginPath(); c.arc(x, y, r, Math.PI / 2, Math.PI * 1.5); c.fill(); c.fillStyle = "#fbbf24"; c.beginPath(); c.arc(x, y, r, -Math.PI / 2, Math.PI / 2); c.fill(); }
    else { c.fillStyle = fl ? L0[1] : "#3f0d0d"; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    txt(c, L0[0], x, y + 1, { f: F(r * 0.8, 900), a: "center", c: code === "B" || code === "Y" ? "#0f172a" : "#ffffff" });
  }
  return {
    msg(t, bad, sec = 4) { if (!t) { $m.hidden = true; mT = 0; return; } $m.textContent = t; $m.classList.toggle("bad", !!bad); $m.hidden = false; mT = sec; },
    tick(dt) { if (mT > 0) { mT -= dt; if (mT <= 0) $m.hidden = true; } },
    draw(d) {
      fit(); c.clearRect(0, 0, W, H);
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(15,23,42,.8)"); g.addColorStop(1, "rgba(2,6,23,.95)"); c.fillStyle = g; c.fillRect(0, 0, W, H);
      line(c, 0, 0.5, W, 0.5, d.rb > 0 && pmod(d.t, 0.6) < 0.3 ? "#facc15" : "rgba(148,163,184,.5)", d.rb > 0 ? 4 : 1);
      const nar = W < 560, r1 = H * 0.44, y0 = H / 2 + 2, lim = d.lim; let x = 8 + r1;
      const mk = [[lim, 120, "rgba(239,68,68,.35)", 0.1], [lim, Math.min(120, lim + 2), "#ef4444", 0.18]]; if (d.nl) mk.push([d.nl.v, Math.min(120, d.nl.v + 2), "#f59e0b", 0.18]);
      dial(x, y0, r1, 0, 120, 20, [[d.v, "#f8fafc", 3]], mk, "км/ц", [nf(d.v, 0), d.v > lim + 0.5 ? "#f87171" : "#f8fafc"]);
      const r2 = H * (nar ? 0.31 : 0.36); x += r1 + 8 + r2;
      dial(x, y0, r2, 0, 10, 2, [[d.ur, "#ef4444", 2.5], [d.tm, "#f8fafc", 3]], [[PSET - 0.1, PSET + 0.1, "#22c55e", 0.14]], "УР / ТМ", [nf(d.tm, 1), "#e2e8f0"]);
      if (!nar) { x += r2 * 2 + 8; dial(x, y0, r2, 0, 6, 1, [[d.pc, "#ef4444", 2.5], [d.pl, "#f8fafc", 3]], [], "ТЦ в/и", [nf(d.pc, 1), "#e2e8f0"]); }
      x += r2 + 10; const bw = nar ? 46 : 88;
      txt(c, "ПОЗИЦ", x + bw / 2, 13, { f: F(nar ? 9 : 11, 800), a: "center", c: "#94a3b8" });
        txt(c, String(d.pos), x + bw / 2, H * 0.37, { f: FM(H * (nar ? 0.3 : 0.32)), a: "center", c: d.cut ? "#f87171" : "#fde68a" });
      c.fillStyle = "#1e293b"; c.fillRect(x, H * 0.6, bw, 7); c.fillStyle = d.slip ? "#f87171" : "#38bdf8"; c.fillRect(x, H * 0.6, bw * clamp(d.F / 700, 0, 1), 7);
      txt(c, "F " + nf(d.F, 0) + " кН", x + bw / 2, H * 0.6 + 16, { f: F(nar ? 9 : 11, 700), a: "center", c: "#cbd5e1" });
      txt(c, (nar ? "" : "№395 ") + CRN[d.cr] + (nar ? "" : " · №254 " + (d.ax === "rel" ? "сул" : d.ax)), x + bw / 2, H - 12, { f: F(nar ? 10 : 11, 800), a: "center", c: d.cr >= 5 ? "#fca5a5" : "#e2e8f0" });
      x += bw + 10;
      if (d.als) { const ar = H * (nar ? 0.16 : 0.2); lamp(x + ar * 1.15, H * 0.38, ar, d.als, d.t);
        txt(c, d.rb > 0 ? "РБ " + Math.ceil(d.rb) + " с" : "АЛС", x + ar * 1.15, H * 0.38 + ar * 1.15 + 11, { f: F(nar ? 9 : 11, 900), a: "center", c: d.rb > 0 ? "#facc15" : "#94a3b8" }); x += ar * 2.3 + 10; }
      const L0 = d.info, n = nar ? Math.min(4, L0.length) : L0.length, lh = (H - 10) / n, fs = Math.min(nar ? 10.5 : 13.5, lh * 0.62), av = W - 8 - x;
      if (av > 40) for (let i = 0; i < n; i++) { const [k, v, col] = L0[i], y = 6 + lh * (i + 0.5); c.font = F(fs + 0.5, 800); const vw = c.measureText(v).width; c.font = F(fs, 700);
        if (c.measureText(k).width + vw + 8 <= av) txt(c, k, x, y, { f: F(fs, 700), c: "#94a3b8" });
        txt(c, v, W - 8, y, { f: F(vw > av ? Math.max(7, (fs + 0.5) * av / vw) : fs + 0.5, 800), a: "right", c: col || "#f8fafc" }); }
    } };
}

/* ======================= жолоодлогын цөм (sim, sig): маршрут, галт тэрэг, удирдлага, ертөнц, HUD ======================= */
const CR_OPTS = [[1, "I — суллах, цэнэглэх"], [2, "II — галт тэрэгний (ажлын)"], [3, "III — тэжээлгүй хаалт"], [4, "IV — тэжээлтэй хаалт"], [5, "V — үйлчилгээний тоормос"], [6, "VI — яаралтай тоормос"]];
const CRN = ["", "I", "II", "III", "IV", "V", "VI"];
const AX_OPTS = [["rel", "Суллах (илчит тэрэгнийх)"], ["0", "Галт тэрэгний байрлал"], ["1", "1 кгс/см²"], ["2", "2 кгс/см²"], ["3", "3 кгс/см²"], ["4", "4 кгс/см² — бүрэн"]];
const AXK = AX_OPTS.map((o) => o[0]), axVal = (k) => k === "rel" ? -1 : +k || 0;
const TX_OPTS = [[1, "×1 (бодит хугацаа)"], [2, "×2"], [4, "×4"]], CAM_OPTS = [["cab", "Бүхээгээс урагш"], ["side", "Хажуугаас"], ["top", "Дээрээс"]];
const PHS = ["ready", "run", "done"];
const codeOf = (asp) => asp === "G" || asp === "Yf" || asp === "YfY" ? "Z" : asp === "Y" || asp === "YY" ? "Y" : "KY";
const DRV_ACTS = [{ k: "up", n: "Позиц +", icon: "plus", pri: true }, { k: "dn", n: "Позиц −", icon: "minus" }, { k: "z0", n: "Позиц 0", icon: "stop" },
  { k: "brk", n: "Тоормослох — V (дарж байх)", icon: "drop", hold: true }, { k: "rel", n: "Суллах — I → II", icon: "arrow" }, { k: "emg", n: "Яаралтай — VI", icon: "zap" },
  { k: "sand", n: "Элс (дарж байх)", icon: "drop", hold: true }];
function drive(X, kind) {
  const P = X.p, W = world(X, { lead: kind === "sig" }), H = dash(X), G = (s) => gAt(D.R, s);
  const C = { pos: 0, cr: 2, ax: 0, db: 0, sand: false, adh: 1, leak: 1, cut: false };
  const D = { W, H, R: null, S: null, sd: 1, ph: "ready", t: 0, pos: 0, cr: 2, ax: "0", sand: false, relT: 0, pen: 0, Lt: 0, at: 0, info: [] };
  D.setCtl = (pos, cr, ax) => { D.pos = pos; D.cr = cr; D.ax = ax; if (P.pos !== pos) X.setParam("pos", pos); if (P.cr !== cr) X.setParam("cr", cr); if (P.ax !== ax) X.setParam("ax", ax); };
  D.build = (seed) => {
    D.sd = (seed >>> 0) || 1; D.R = mkRoute(D.sd, kind === "sim" ? num(P.len, 8, 15, 10) : 12, kind); D.S = mkTrain(clamp(Math.round(num(P.N, 20, 60, 30)), 20, 60), oneOf(P.ld, WMK, "ld"));
    D.Lt = trainLen(D.S.N); W.setRoute(D.R); W.setTrain(D.S.N, D.S.md); W.shadows(); D.ph = "ready"; D.t = 0; D.relT = 0; D.pen = 0; D.sand = false; D.setCtl(0, 2, "0");
  };
  D.view = () => { const v = P.cam === "side" ? W.camSide : P.cam === "top" ? W.camTop : W.camCab; X.view(v.pos, v.target); };
  D.cutNow = () => D.S.tm[0] < 2.9 || D.cr === 6;
  D.step = (dt) => {
    const S = D.S, n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n;
    if (D.relT > 0) { D.relT -= dt; if (D.relT <= 0) { D.relT = 0; if (D.cr === 1) D.setCtl(D.pos, 2, D.ax); } }
    if (D.pen > 0) { D.pen -= dt; if (D.pen <= 0) { D.pen = 0; if (D.cr === 5) D.setCtl(0, 4, D.ax); } }
    C.pos = D.pos; C.cr = D.cr; C.ax = axVal(D.ax); C.sand = D.sand; C.cut = D.cutNow();
    for (let i = 0; i < n; i++) trStep(S, C, h, G);
    if (C.cut && D.pos > 0) D.setCtl(0, D.cr, D.ax);
    D.t += dt;
  };
  const noTrac = () => X.note("Яаралтай тоормослолтын үед зүтгэлт хориотой (түгжээ) — зогсоод, кран I → II-оор шугамыг цэнэглэ", true);
  D.act = (k, down) => {
    if (k === "up" || k === "dn") { if (k === "up" && D.cutNow()) { noTrac(); return true; } D.setCtl(clamp(D.pos + (k === "up" ? 1 : -1), 0, 15), D.cr, D.ax); return true; }
    if (k === "z0") { D.setCtl(0, D.cr, D.ax); return true; }
    if (k === "brk") { D.relT = 0; if (down === false) { if (D.cr === 5) D.setCtl(D.pos, 4, D.ax); } else D.setCtl(D.pos, 5, D.ax); return true; }
    if (k === "rel") { D.setCtl(D.pos, 1, D.ax); D.relT = 4; return true; }
    if (k === "emg") { D.relT = 0; D.setCtl(0, 6, D.ax); return true; }
    if (k === "sand") { D.sand = down !== false; return true; }
    return false;
  };
  D.param = (k, v) => {
    if (k === "pos") { const p = clamp(Math.round(+v) || 0, 0, 15); if (p > 0 && D.cutNow()) { noTrac(); X.setParam("pos", D.pos); return true; } D.pos = p; return true; }
    if (k === "cr") { D.cr = clamp(Math.round(+v) || 2, 1, 6); D.relT = 0; if (D.cr === 6 && D.pos) D.setCtl(0, 6, D.ax); return true; }
    if (k === "ax") { D.ax = oneOf(String(v), AXK, "0"); return true; }
    if (k === "cam") { D.view(); return true; }
    return k === "tx";
  };
  D.snap = () => ({ sd: D.sd, ph: D.ph, t: +D.t.toFixed(4), pos: D.pos, cr: D.cr, ax: D.ax, relT: +D.relT.toFixed(4), pen: +D.pen.toFixed(4), sand: D.sand ? 1 : 0, tr: trSnap(D.S) });
  D.load = (s) => {
    const sd = num(s.sd, 1, 4294967295, D.sd) >>> 0; if (sd !== D.sd || !D.S) D.build(sd);
    trLoad(D.S, s.tr); D.ph = oneOf(s.ph, PHS, "ready"); D.t = num(s.t, 0, 1e6, 0); D.relT = num(s.relT, 0, 10, 0); D.pen = num(s.pen, 0, 10, 0); D.sand = !!s.sand;
    D.setCtl(clamp(Math.round(num(s.pos, 0, 15, 0)), 0, 15), clamp(Math.round(num(s.cr, 1, 6, 2)), 1, 6), oneOf(String(s.ax), AXK, "0"));
  };
  // HUD-ийн өгөгдөл (10 Гц)
  const hd = { v: 0, lim: 80, nl: null, ur: 0, tm: 0, pc: 0, pl: 0, pos: 0, F: 0, cr: 2, ax: "0", cut: false, slip: 0, als: null, rb: 0, t: 0, info: null };
  D.hud = (lim, nl, als, rb, info, t) => { const S = D.S;
    Object.assign(hd, { v: S.v[0] * 3.6, lim, nl, ur: S.ur, tm: S.tm[0], pc: S.pc[1], pl: S.pl, pos: D.pos, F: Math.min(S.F, 9999), cr: D.cr, ax: D.ax, cut: D.cutNow(), slip: S.slip, als, rb, t, info }); H.draw(hd); };
  D.plotLim = (Lt) => { const R = D.R, pts = []; let prev = null; for (let s = -200; s <= R.end + 300; s += 25) { const v = effLim(R, s, Lt);
    if (v !== prev && prev != null) pts.push([+(s / 1000).toFixed(3), prev]); pts.push([+(s / 1000).toFixed(3), v]); prev = v; } X.plotSet(1, pts); };
  return D;
}
const M = {};

/* ======================= sim — жолоодлогын симулятор: өртөөнд зогсох ======================= */
M.sim = (X) => {
  const P = X.p, D = drive(X, "sim"), H = D.H, g10 = gate(10);
  let ref = { t: 0, fuel: 0 }, st = null, ta = 0, lastKm = 0, lastPl = -1e9;
  const stats0 = () => ({ ovMax: 0, ovT: 0, nOv: 0, ovOn: 0, dynMax: 0, fMax: 0, tb: 0, t0: -1, t1: -1, err: null, spad: 0, stT: 0, fuel: 0, sc: null });
  function build(seed) {
    D.build(seed); ref = refRun(D.R, D.S.N, D.S.md); st = stats0(); lastKm = 0; lastPl = -1e9;
    X.chartCfg({ xr: [-0.2, +(D.R.end / 1000 + 0.3).toFixed(1)], yr: [0, 90] }); X.plotClear(); D.plotLim(D.Lt); X.clearRows(); X.result(null);
  }
  const row = (nm) => { const S = D.S, s = S.s[0]; X.row([nm, +(s / 1000).toFixed(3), +(S.v[0] * 3.6).toFixed(1), effLim(D.R, s, D.Lt), +S.tm[0].toFixed(2), +S.pc[1].toFixed(2), +S.fuel.toFixed(1)]); };
  function finish() {
    const S = D.S, R = D.R; D.ph = "done"; st.t1 = D.t; st.err = S.s[0] - R.stop; st.fuel = S.fuel; row("Зогсолт"); X.step(3); summary(true);
  }
  function summary(final) {
    const S = D.S, R = D.R, Q = trainQ(S.N, S.md), tRun = st.t0 >= 0 ? (st.t1 >= 0 ? st.t1 : D.t) - st.t0 : 0, done = D.ph === "done", e = done ? st.err : null, ae = Math.abs(fin(e, 1e9));
    const sStop = !done ? 0 : ae <= 5 ? 35 : ae <= 10 ? 25 : ae <= 20 ? 12 : ae <= 50 ? 5 : 0;
    const sOv = st.ovMax <= 0.5 ? 20 : st.ovMax <= 3 ? 14 : st.ovMax <= 6 ? 6 : 0, dy = st.dynMax / 1e3, sDyn = st.fMax > 1e6 ? 0 : dy <= 200 ? 15 : dy <= 350 ? 8 : 0;
    const fr = ref.fuel > 0 ? S.fuel / ref.fuel : 9, tr = ref.t > 0 ? tRun / ref.t : 9, sF = !done ? 0 : fr <= 1.1 ? 15 : fr <= 1.3 ? 8 : 3, sT = !done ? 0 : tr <= 1.15 ? 15 : tr <= 1.4 ? 8 : 3;
    let sc = sStop + sOv + sDyn + sF + sT; if (st.spad) sc = Math.min(sc, 20); st.sc = sc; if (final) X.step(4);
    const spec = S.fuel / Math.max(1e-6, Q * Math.max(0.1, S.s[0] / 1000) / 1e4);
    X.result(`<b>Жолоодлогын дүгнэлт — ${sc}/100</b>${done ? "" : " (явалт дуусаагүй — «ЗОГС» тэмдэгт зогсоогүй)"}<br>` +
      `${ok(sStop >= 25)} Зогсолтын нарийвчлал: ${done ? (e >= 0 ? "+" : "−") + nf(Math.abs(e), 1) + " м (тэмдгээс " + (e >= 0 ? "давсан" : "дутуу") + ")" : "—"} · норм ±5 м → ${sStop}/35<br>` +
      `${ok(sOv >= 14)} Хурд хэтрэлт: хамгийн их +${nf(st.ovMax, 1)} км/ц, ${st.nOv} удаа, нийт ${nf(st.ovT, 0)} с → ${sOv}/20<br>` +
      `${ok(sDyn >= 8)} Холбогч: хамгийн их ${nf(st.fMax / 1e3, 0)} кН (≤ 1000), динамик илүүдэл (цохилт) ${nf(dy, 0)} кН (≤ 200 сайн) → ${sDyn}/15; тоормостой үед зүтгэсэн ${nf(st.tb, 0)} с<br>` +
      `${ok(sF >= 8)} Түлш: ${nf(S.fuel, 1)} кг (${nf(spec, 1)} кг/10⁴ т·км брутто), жишиг ${nf(ref.fuel, 1)} кг → ×${nf(fr, 2)} → ${sF}/15<br>` +
      `${ok(sT >= 8)} Явалтын хугацаа: ${mmss(tRun)}, жишиг ${mmss(ref.t)} → ×${nf(tr, 2)} → ${sT}/15` + (st.spad ? "<br>✗ <b>Хориглосон дохиог давсан</b> — нийт оноо 20-оор хязгаарлагдав" : ""));
    return sc;
  }
  function monitor(dt) {
    const S = D.S, R = D.R, s = S.s[0], vk = S.v[0] * 3.6, lim = effLim(R, s, D.Lt);
    if (D.ph === "ready" && vk > 0.5) { D.ph = "run"; st.t0 = D.t; X.step(1); H.msg("Хөдөллөө — позицийг аажмаар нэмээрэй"); }
    if (D.ph !== "run") return;
    const ov = vk - lim; if (ov > 0.5) { st.ovT += dt; st.ovMax = Math.max(st.ovMax, ov); if (!st.ovOn && ov > 2) { st.ovOn = 1; st.nOv++; H.msg(`Хурд хэтэрлээ: ${nf(vk, 0)} > ${lim} км/ц`, true);
      } } else if (ov < 0) st.ovOn = 0;
    st.dynMax = Math.max(st.dynMax, S.dyn); st.fMax = Math.max(st.fMax, Math.abs(S.f12), Math.abs(S.f23)); if (D.pos > 0 && S.pc[1] > 0.8) st.tb += dt;
    if (s > R.stop + 62 && !st.spad) { st.spad = 1; D.setCtl(0, 6, D.ax); row("Улаан дохио давсан"); X.note("Хориглосон (улаан) гарах дохиог давлаа — яаралтай тоормос!", true); }
    if (s > 2000) X.step(2);
    const km = Math.floor(s / 1000); if (km > lastKm) { lastKm = km; row(km + " км"); }
    if (s - lastPl >= 25) { lastPl = s; X.plot(0, +(s / 1000).toFixed(3), +vk.toFixed(1)); }
    if (vk < 0.05 && s > R.stop - 400) { st.stT += dt; if (st.stT > 2) finish(); } else st.stT = 0;
  }
  const asp = (k) => D.R.sg[k].asp;
  function hudNow() {
    const S = D.S, R = D.R, s = S.s[0], lim = effLim(R, s, D.Lt), nl = nextLim(R, s, lim), gi = gAt(R, s), nx = R.sg.find((q) => q.s > s);
    D.info[0] = ["Хязгаар", nl && nl.d < 2500 ? `${lim} → ${nl.v} (${grp(nl.d)} м)` : `${lim} км/ц`, nl && nl.d < 900 ? "#fbbf24" : null];
    D.info[1] = ["ЗОГС хүртэл", grp(R.stop - s) + " м", Math.abs(R.stop - s) < 5 ? "#4ade80" : null]; D.info[2] = ["Уклон", (gi > 0 ? "+" : "") + gi + " ‰"];
    D.info[3] = ["Дохио", nx ? `${ASPN[nx.asp]} · ${grp(nx.s - s)} м` : "—", nx ? LC[nx.asp[0]] : null]; D.info[4] = ["Хугацаа / түлш", `${mmss(st.t0 >= 0 ? D.t - st.t0 : 0)} · ${nf(S.fuel, 1)} кг`];
    D.info[5] = ["Холбогч", `${nf((Math.abs(S.f12) > Math.abs(S.f23) ? S.f12 : S.f23) / 1e3, 0)} кН`, st.fMax > 1e6 ? "#f87171" : null];
    D.hud(lim, nl && nl.d < 2500 ? nl : null, nx ? codeOf(nx.asp) : "B", 0, D.info, ta);
  }
  const I = {
    persp: true, // бүхээгээс харах — 2D (ортогональ) камер утгагүй
    title: "Илчит тэрэгний жолоодлогын симулятор: хурдны хязгаартай хэсгээр явж өртөөнд нарийн зогсох",
    goal: "2ТЭ116 илчит тэрэг ба ачаатай вагонуудтай галт тэрэгийг <b>8–15 км-ийн хэсгээр</b> (өгсүүр, уруу, түр хязгаарлалт, зөрлөг) жолоодож " +
      "<b>Б өртөөний «ЗОГС» тэмдэгт ±5 м-ийн нарийвчлалтай</b> зогсоох; хурдны хязгаарыг (сүүл вагон бүсээс гартал) хэтрүүлэхгүй, холбогчийн цохилтыг бага, түлш ба хугацааг жишиг явалттай ойр байлгах.",
    kit: ["Дизель илчит тэрэг 2ТЭ116 (2 секц, 2×2250 кВт, 276 т, 12 тэнхлэг) — сургалтын загвар", "Ачааны вагон 20–60 (хагас вагон 12-132 төрлийн, 13.92 м), 1520 мм цариг",
      "Жолоочийн кран №395 (I–VI), туслах тоормосны кран №254, агаар хуваарилагч №483 (тэгш замын горим)", "Хянагч 0–15 позиц, элс асгагч",
      "Хэмжүүр: хурд хэмжүүр, УР/ТМ ба ТЦ манометр, зүтгэх хүч, кабины автомат дохиолол (АЛС)", "Хэсгийн профайл, хурдны хязгаар, дохио, км багана, уклон заагч (seed-ээр)"],
    theory: "<p><b>Хөдөлгөөний тэгшитгэл</b> (3 масс: илчит тэрэг, бүрэлдэхүүний 2 хагас): m<sub>i</sub>(1 + γ)·dv<sub>i</sub>/dt = F<sub>i</sub> − W<sub>i</sub> − B<sub>i</sub> ± S<sub>холб</sub>. " +
      "Зүтгэх хүч F<sub>к</sub> = min(F<sub>поз</sub>, 3.6·P<sub>поз</sub>/v, ψ<sub>к</sub>·P·g), ψ<sub>к</sub> = 0.118 + 5/(27.5 + v) (дизель илчит тэрэгний тооцооны барьцалдалт), позицийн чадал ∝ " +
      "(k/15)<sup>1.6</sup>; өдөөлтийн хоцрогдол ~2 с.</p>" +
      "<p><b>Үндсэн эсэргүүцэл</b> (Н/кН): илчит тэрэг w′<sub>0</sub> = 1.9 + 0.01v + 0.0003v², 4 тэнхлэгт вагон w″<sub>0</sub> = 0.7 + (3 + 0.1v + 0.0025v²)/q<sub>0</sub> (q<sub>0</sub> — тэнхлэгийн ачаалал, т); " +
      "хөдлөх үеийн нэмэлт w<sub>тр</sub> = 28/(q<sub>0</sub> + 7); уклон i ‰ нь Н/кН-тэй тэнцүү.</p>" +
      "<p><b>Тоормос:</b> кран №395-ийн V байрлалд тэнцүүлэх резервуар (УР) ~0.2 кгс/см²/с-ээр хоосорч, реле хавхлага ТМ-ийг дагуулна; тоормосны долгион вагон дагуу хоцорно. " +
      "№483 агаар хуваарилагч ΔP ≥ 0.15-д ажиллаж, цилиндрийн даралт ≈ 2.5·ΔP (ачаатай горимд ≤ 4.0), дүүрэх ~15–20 с, суллах (тэгш замын горим) ТМ ≥ p<sub>min</sub> + 0.25 үед. " +
      "Тоормосны хүч B = φ<sub>кр</sub>·ΣK, композит колодк φ<sub>кр</sub> = 0.36(v + 150)/(2v + 150).</p>" +
      "<p><b>Холбогч:</b> завсар (±25 мм нэг холбогчид), хатуулаг, унтралттай пүрш; хатуу бүрэлдэхүүний (бүх масс ижил хурдатгалтай) хүчнээс зөрөх <b>динамик илүүдэл</b> — цохилтын орлуулга. " +
      "Түлш: g<sub>e</sub> = 205 + 40(1 − x)² г/кВт·ц. <b>Жишиг явалт</b> — хязгаараас 3 км/ц доош, 0.22 м/с² удаашралтай нэг масстай тооцоо. Бүх коэффициент — сургалтын утга.</p>",
    safety: "Хурдны хязгаар галт тэрэгний <b>сүүл вагон</b> хязгаарлалтын бүсээс гартал үйлчилнэ. Тоормостой (ТЦ &gt; 0.8) үед зүтгэхгүй — холбогч сунаж тасрах эрсдэлтэй; " +
      "уруу замд зогсох тоормослолтыг эрт, бага шатлалаар эхэлж, суллахын өмнө нөөц резервуар цэнэглэгдэх хугацаа өг. Хориглосон дохиог давбал яаралтай тоормос, оноо хязгаарлагдана. " +
      "Бодит жолоодлогыг зөвхөн эрх бүхий жолооч, батлагдсан зааврын дагуу гүйцэтгэнэ.",
    steps: ["Бүрэлдэхүүн (вагоны тоо, ачаалал), хэсгийн уртыг сонгож, графикаас хурдны хязгаар, HUD-аас уклоныг судал", "Позицийг 1–2 секунд тутам аажмаар нэмж хөдөл (холбогчийн цохилт бага)",
      "Хурдны хязгаар, түр хязгаарлалт (анхааруулах ба «ТӨГС» тэмдэг), уклоныг харгалзан тогтвортой яв", "Шар анивчих → хоёр шар дохиогоор 40 км/ц болгож, кран V → IV шатлалаар «ЗОГС» тэмдэгт ±5 м-т зогс",
      "«Дүгнэлт»: зогсолт, хурд хэтрэлт, цохилт, түлш, хугацааг жишиг явалттай харьцуул"],
    params: [
      { k: "pos", n: "Хянагчийн позиц", min: 0, max: 15, step: 1, v: 0 }, { k: "cr", n: "Кран №395 байрлал", opts: CR_OPTS, v: 2 }, { k: "ax", n: "Туслах тоормос №254", opts: AX_OPTS, v: "0" },
      { k: "N", n: "Вагоны тоо", u: "ш", min: 20, max: 60, step: 5, v: 30 }, { k: "ld", n: "Ачаалал (агаар хуваарилагчийн горим)", opts: WMK.map((k) => [k, WM[k].n]), v: "ld" },
      { k: "len", n: "Хэсгийн урт", opts: [[8, "8 км"], [10, "10 км (зөрлөгтэй)"], [12, "12 км"], [15, "15 км"]], v: 10 },
      { k: "tx", n: "Хугацааны хурдасгал", opts: TX_OPTS, v: 2 }, { k: "cam", n: "Харагдац", opts: CAM_OPTS, v: "cab" }],
    actions: DRV_ACTS.concat([{ k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "chk", n: "Дүгнэлт", icon: "check" }]),
    chart: { x: "Зам s, км", y: "Хурд, км/ц", type: "line", series: [{ n: "Хурд", c: "#2563eb" }, { n: "Хязгаар (сүүлээр)", c: "#dc2626" }], xr: [-0.2, 10.3], yr: [0, 90] },
    cols: ["Цэг", "s, км", "v, км/ц", "Хязгаар, км/ц", "ТМ, кгс/см²", "ТЦ, кгс/см²", "Түлш, кг"],
    view: D.W.camCab,
    reset() { build(newSeed()); D.view(); X.step(0); H.msg("Позиц +-ээр хөдөлж, «ЗОГС» тэмдэгт зогсоорой", false, 5); },
    onParam(k, v) { if (D.param(k, v)) return; if (k === "N" || k === "ld" || k === "len") { build(D.sd); X.step(0); X.note("Бүрэлдэхүүн/хэсэг өөрчлөгдлөө — явалт эхнээс"); } },
    onAction(k, down) { if (D.act(k, down)) return; if (k === "rec") row("Гараар"); else if (k === "chk") summary(D.ph === "done"); },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); ta += dt; const sdt = dt * (+P.tx || 1);
      D.step(sdt); if (D.ph !== "done") monitor(sdt);
      D.W.upd(D.S.s[0], ta, asp, null); H.tick(dt); if (g10(dt)) hudNow();
    },
    read() {
      const S = D.S, R = D.R, s = S.s[0];
      return [["Хурд", nf(S.v[0] * 3.6, 1), "км/ц"], ["Хязгаар (сүүлээр)", String(effLim(R, s, D.Lt)), "км/ц"], ["Позиц / зүтгэх хүч", `${D.pos} / ${nf(S.F, 0)}`, "кН"],
        ["Кран №395 · ТМ / УР", `${CRN[D.cr]} · ${nf(S.tm[0], 2)} / ${nf(S.ur, 2)}`, "кгс/см²"], ["ТЦ вагон / илчит тэрэг", `${nf(S.pc[1], 2)} / ${nf(S.pl, 2)}`, "кгс/см²"],
        ["«ЗОГС» тэмдэг хүртэл", grp(R.stop - s), "м"], ["Холбогч: их / цохилт", `${nf(st.fMax / 1e3, 0)} / ${nf(st.dynMax / 1e3, 0)}`, "кН"], ["Түлш", nf(S.fuel, 1), "кг"],
        ["Төлөв", D.ph === "done" ? `зогссон: ${nf(st.err, 1)} м` : D.ph === "run" ? "явж байна" : "бэлэн"]];
    },
    busy: () => D.ph === "run",
    snap: () => ({ d: D.snap(), st: { ovMax: +st.ovMax.toFixed(3), ovT: +st.ovT.toFixed(3), nOv: st.nOv, ovOn: st.ovOn, dynMax: Math.round(st.dynMax), fMax: Math.round(st.fMax), tb: +st.tb.toFixed(3),
      t0: +st.t0.toFixed(3), t1: +st.t1.toFixed(3), err: st.err == null ? null : +st.err.toFixed(3), spad: st.spad, stT: +st.stT.toFixed(3) }, km: lastKm, pl: +lastPl.toFixed(2) }),
    load(s) {
      if (!s || typeof s !== "object" || !s.d || typeof s.d !== "object") return;
      const sd0 = D.sd; D.load(s.d); if (D.sd !== sd0 || !st) { ref = refRun(D.R, D.S.N, D.S.md); X.chartCfg({ xr: [-0.2, +(D.R.end / 1000 + 0.3).toFixed(1)], yr: [0, 90] }); D.plotLim(D.Lt); }
      const q = s.st && typeof s.st === "object" ? s.st : {}; st = stats0();
      st.ovMax = num(q.ovMax, 0, 200, 0); st.ovT = num(q.ovT, 0, 1e5, 0); st.nOv = Math.round(num(q.nOv, 0, 1e4, 0)); st.ovOn = q.ovOn ? 1 : 0; st.dynMax = num(q.dynMax, 0, 1e8, 0); st.fMax = num(q.fMax, 0, 1e8, 0);
      st.tb = num(q.tb, 0, 1e5, 0); st.t0 = num(q.t0, -1, 1e6, -1); st.t1 = num(q.t1, -1, 1e6, -1); st.err = q.err == null ? null : num(q.err, -1e5, 1e5, 0); st.spad = q.spad ? 1 : 0; st.stT = num(q.stT, 0, 10, 0);
      lastKm = Math.round(num(s.km, -5, 100, 0)); lastPl = num(s.pl, -1e9, 1e6, -1e9);
    },
    dispose() { D.W.restore(); },
  };
  return I;
};

/* ======================= sig — дохиолол, хамгаалалт: автоблокировк, АЛС, сэрэмж (РБ), хурд хянах ======================= */
const VDOP = { Z: VMAX, B: 40, Y: 60, KY: 40, K: 20 }, CODE_R = { Z: 0, B: 1, Y: 2, KY: 3, K: 4 }; // кабины дохионы зөвшөөрөгдөх хурд (сургалтын)
M.sig = (X) => {
  const P = X.p, D = drive(X, "sig"), H = D.H, g10 = gate(10), asp = [];
  let ta = 0, Ld = null, nx = 0, code = "Z", kT = 0, vg = null, ev = null, lastPl = -1e9, eI = -1;
  const vg0 = () => ({ req: 0, left: 0, per: 0, n: 0, sumR: 0, miss: 0 }), ev0 = () => ({ spad: 0, auto: 0, ovN: 0, ovOn: 0, ovT: 0, ovMax: 0, ovRun: 0, t0: -1, t1: -1 });
  // урд галт тэрэг: хажуугийн замын хувилбарт зөрлөгийн гол замд зогсоно (бид хажуугаар гүйцэнэ), эс бол аль нэг блокт богино зогсолт
  function mkLead() { const r = rng(D.sd ^ 0x51ed27), R = D.R, vc = 42 + r() * 12, s0 = R.side ? R.mid - 950 - r() * 600 : 2900 + r() * 600;
    return { s: s0, v: vc / 3.6, vc, len: 700, ph: "go", tw: 0, done: 0, at: R.side ? R.mid + 300 : s0 + 1800 + r() * 2600, dur: R.side ? 480 + r() * 120 : 150 + r() * 90 }; }
  function build(seed) { D.build(seed); asp.length = 0; Ld = mkLead(); nx = 0; code = "Z"; kT = 0; vg = vg0(); ev = ev0(); lastPl = -1e9; eI = D.R.sg.findIndex((q) => q.ty === "ent");
    X.chartCfg({ xr: [0, 12.5], yr: [0, 90] }); X.plotClear(); X.clearRows(); X.result(null); aspects(); }
  const lead = { s: 0, len: 700, x: 0, xa: 0, xb: 0 };
  function leadStep(dt) {
    const L0 = Ld; if (L0.ph === "stop") { L0.v = 0; L0.tw -= dt; if (L0.tw <= 0) { L0.ph = "go"; L0.done = 1; } return; }
    let vt = L0.vc / 3.6; if (!L0.done) { const d = L0.at - L0.s; if (d <= 0.5 || (d < 3 && L0.v < 0.3)) { L0.ph = "stop"; L0.tw = L0.dur; L0.v = 0; return; } vt = Math.min(vt, Math.sqrt(0.6 * d)); }
    L0.v = clamp(L0.v + clamp(vt - L0.v, -0.35 * dt, 0.12 * dt), 0, 30); L0.s += L0.v * dt;
  }
  // блокийн эзэмшил → дохионы утга; хажуугийн замын маршрутад орох дохио «хоёр шар»/«шар анивчих + шар», түүний өмнөх нь «шар анивчих»
  function aspects() {
    const sg = D.R.sg, n = sg.length, hd = Ld.s, tl = Ld.s - Ld.len, side = D.R.side;
    const occ = (j) => { if (j >= n || (side && j === eI)) return false; const a = sg[j].s, b = j + 1 < n ? sg[j + 1].s : 1e9; return hd > a && tl < b; };
    for (let j = 0; j < n; j++) asp[j] = occ(j) ? "R" : occ(j + 1) ? "Y" : "G";
    if (side && eI >= 0 && eI + 1 < n) { const xa = asp[eI + 1]; asp[eI] = xa === "R" ? "YY" : "YfY"; if (eI > 0 && asp[eI - 1] !== "R") asp[eI - 1] = "Yf"; }
  }
  const row = (nm, a) => { const S = D.S, s = S.s[0]; X.row([nm, +(s / 1000).toFixed(3), +(S.v[0] * 3.6).toFixed(1), ALS[code][0], vdopNow(), a || "—"]); };
  const vdopNow = () => Math.min(VDOP[code], effLim(D.R, D.S.s[0], D.Lt));
  function vigReq(why) { if (vg.req) return; vg.req = 1; vg.left = 7; H.msg(`Сэрэмжийн шалгалт (${why}): РБ бариулыг 7 с-д дарна уу!`, true, 7); }
  function monitor(dt) {
    const S = D.S, R = D.R, sg = R.sg, s = S.s[0], vk = S.v[0] * 3.6;
    if (D.ph === "ready" && vk > 0.5) { D.ph = "run"; ev.t0 = D.t; X.step(1); }
    while (nx < sg.length && sg[nx].s <= s) { const a = asp[nx];
      if (kT) kT = 0;
      if (a === "R" && D.ph !== "done") { ev.spad++; kT = 1; D.setCtl(0, 6, D.ax); D.relT = 0; row("Улаан дохио давсан!", ASPN.R); X.note("Хориглосон дохиог давлаа — АЛС «К», яаралтай тоормос!", true); }
      else row("Дохио өнгөрөв", ASPN[a]); nx++; }
    const onSide = R.side && eI >= 0 && s > sg[eI].s && eI + 1 < sg.length && s < sg[eI + 1].s;
    const nc = kT ? "K" : onSide ? "B" : nx < sg.length ? codeOf(asp[nx]) : "Z";
    if (nc !== code) { const worse = CODE_R[nc] > CODE_R[code]; code = nc; row("АЛС → " + ALS[nc][0], ALS[nc][2]); if (worse && nc !== "K" && D.ph === "run") vigReq("дохио солигдов"); vg.per = 0; }
    if (D.ph !== "run") return;
    if ((code === "Y" || code === "KY" || code === "B") && vk > 1) { vg.per += dt; if (vg.per >= (code === "KY" ? 25 : 40)) { vg.per = 0; vigReq("үе үеийн"); } }
    if (vg.req) { vg.left -= dt; if (vg.left <= 0) { vg.req = 0; vg.miss++; ev.auto++; D.setCtl(0, 6, D.ax); D.relT = 0; row("РБ дарагдсангүй — автостоп");
      X.note("Сэрэмжийн бариул дарагдсангүй — автомат яаралтай тоормос!", true); } }
    const vd = vdopNow(), ov = D.cr === 6 ? 0 : vk - vd;
    if (ov > 0.5) { ev.ovT += dt; ev.ovMax = Math.max(ev.ovMax, ov); if (!ev.ovOn && ov > 2) { ev.ovOn = 1; ev.ovN++; H.msg(`Хурд хэтэрлээ: ${nf(vk, 0)} > ${vd} км/ц — бууруул!`, true);
      row("Хурд хэтрэлт"); } if (ov > 3) ev.ovRun += dt; } else if (ov < 0) { ev.ovOn = 0; ev.ovRun = 0; }
    if ((ev.ovRun > 4 || ov > 8) && D.pen === 0 && D.cr !== 6 && vd > 0) { ev.auto++; ev.ovRun = 0; D.setCtl(0, 5, D.ax); D.pen = 2.5; row("Хурд хянах: автомат тоормос");
      X.note("Хурд хянах төхөөрөмж автомат тоормос хийлээ (ΔP ≈ 0.5)", true); }
    if (s - lastPl >= 25) { lastPl = s; X.plot(0, +(s / 1000).toFixed(3), +vk.toFixed(1)); X.plot(1, +(s / 1000).toFixed(3), vd); }
    if (vk < 0.3 && nx < sg.length && asp[nx] === "R" && sg[nx].s - s < 400) X.step(3);
    if (s >= R.end) { D.ph = "done"; ev.t1 = D.t; row("Хэсгийн төгсгөл"); X.step(4); summary(true); }
  }
  function summary(final) {
    const done = D.ph === "done", avg = vg.n ? vg.sumR / vg.n : 0;
    const s1 = ev.spad ? 0 : 40, s2 = ev.auto === 0 ? 25 : ev.auto === 1 ? 12 : 0, s3 = ev.ovN === 0 ? 20 : ev.ovN <= 2 ? 10 : 0, s4 = vg.miss ? 0 : !vg.n || avg <= 3 ? 15 : avg <= 5 ? 8 : 3;
    const sc = s1 + s2 + s3 + s4; if (final) X.step(4);
    X.result(`<b>Дохиолол, хамгаалалтын дүгнэлт — ${sc}/100</b>${done ? "" : " (хэсгийн төгсгөлд хүрээгүй)"}<br>` +
      `${ok(!ev.spad)} Хориглосон дохио давсан: ${ev.spad} → ${s1}/40<br>${ok(ev.auto === 0)} Автомат тоормос ажилласан: ${ev.auto} (сэрэмж алдсан ${vg.miss}) → ${s2}/25<br>` +
      `${ok(ev.ovN === 0)} Хурд хэтрэлт (&gt; +2 км/ц): ${ev.ovN} удаа, хамгийн их +${nf(ev.ovMax, 1)} км/ц → ${s3}/20<br>` +
      `${ok(s4 >= 8)} Сэрэмжийн шалгалт: ${vg.n} удаа, дундаж хариу ${nf(avg, 1)} с (≤ 3 с сайн, 7 с хязгаар) → ${s4}/15` + (done ? `<br>Хэсгийг ${mmss(ev.t1 - ev.t0)}-д туулав.` : ""));
  }
  const aspFn = (k) => asp[k];
  function hudNow() {
    const S = D.S, R = D.R, s = S.s[0], vd = vdopNow(), nxs = R.sg[nx], gi = gAt(R, s), dl = Ld.s - Ld.len - s;
    D.info[0] = ["Зөвшөөрөгдөх хурд", vd + " км/ц", S.v[0] * 3.6 > vd + 0.5 ? "#f87171" : "#4ade80"]; D.info[1] = ["Урд дохио", nxs ? `${ASPN[asp[nx]]} · ${grp(nxs.s - s)} м` : "—", nxs ? LC[asp[nx][0]] : null];
    D.info[2] = ["Урд галт тэрэг", dl > 0 ? grp(dl) + " м" : "ард үлдсэн"]; D.info[3] = ["Уклон", (gi > 0 ? "+" : "") + gi + " ‰"]; D.info[4] = ["Төгсгөл хүртэл", grp(Math.max(0, R.end - s)) + " м"];
    D.info[5] = ["Зөрчил", `улаан ${ev.spad} · хэтр. ${ev.ovN} · авто ${ev.auto}`, ev.spad || ev.auto ? "#f87171" : null];
    const nl = nextLim(R, s, vd); D.hud(vd, nl && nl.d < 1500 ? nl : null, code, vg.req ? vg.left : 0, D.info, ta);
  }
  const I = {
    persp: true, // бүхээгээс харах — 2D (ортогональ) камер утгагүй
    title: "Дохиолол, хамгаалалт: гэрлэн дохио, кабины автомат дохиолол, сэрэмжийн шалгалт, хурд хянах",
    goal: "Хос замт хэсгийн <b>3 утгат автоблокировкоор</b> урд явж буй галт тэрэгний ард (seed-ээр зогсолттой) явж, замын гэрлэн дохио ба <b>кабины автомат дохиоллын (АЛС)</b> кодын дагуу хурдыг удирдах; " +
      "<b>сэрэмжийн шалгалтыг</b> (РБ) хугацаанд нь хийх, зөвшөөрөгдөх хурдыг хэтрүүлэхгүй, <b>хориглосон дохионы өмнө зогсох</b>; автомат тоормос ажиллуулахгүйгээр хэсгийг туулах.",
    kit: ["2ТЭ116 + ачааны вагон (20–60), агаарын тоормос (кран №395, №254)", "3 утгат автоблокировк: блок 1.3–1.6 км, проходной дохио (шар, ногоон, улаан)",
      "Зөрлөг: орох дохио (5 дэнлүү: шар, ногоон, улаан, шар, цагаан), гарах дохио", "Кабины дохио (АЛС): З, Ж, КЖ, К, Б — замын хэлхээний кодоос",
        "Сэрэмжийн бариул (РБ), хурд хянах төхөөрөмж (сургалтын хялбаршуулсан)"],
    theory: "<p><b>Замын дохио</b> (1520 мм, хялбаршуулсан): <b>ногоон</b> — тогтоосон хурдаар, дараагийн дохио нээлттэй; <b>шар</b> — зогсоход бэлэн, дараагийн дохио хаалттай (улаан); " +
      "<b>хоёр шар</b> — сумаар хажуугийн зам руу бууруулсан хурдаар, дараагийн дохио хаалттай; <b>шар анивчих + шар</b> — хажуугийн замаар, дараагийн дохио нээлттэй; " +
      "<b>шар анивчих</b> (орох дохионы өмнөх) — дараагийн дохио бууруулсан хурдаар нэвтрэхийг шаардана; <b>улаан</b> — зогс; <b>саран цагаан анивчих</b> (улаантай хамт) — урих дохио, ≤ 20 км/ц, зогсоход бэлэн.</p>" +
      "<p><b>Автоблокировк:</b> блок эзлэгдсэн → түүнийг хамгаалах дохио улаан, өмнөх нь шар, түүнээс өмнөх нь ногоон. Замын хэлхээгээр дамжих код кабины дохиог өгнө: " +
      "<b>З</b> (урд дохио ногоон/шар анивчих), <b>Ж</b> (шар, хоёр шар), <b>КЖ</b> (улаан руу ойртож байна), <b>К</b> (улаан дохиог давсан), <b>Б</b> (кодгүй зам — өртөөний хажуугийн зам).</p>" +
      "<p><b>Сэрэмжийн шалгалт:</b> кабины дохио хязгаарлах тал руу солигдох бүрт, мөн Ж/Б-д 40 с, КЖ-д 25 с тутам (сургалтын) РБ-г 7 с-д дарах; дарахгүй бол автомат яаралтай тоормос. " +
      "<b>Хурд хянах:</b> v<sub>доп</sub> = min(кодын хязгаар, замын хязгаар); З → 80, Ж → 60, КЖ → 40, Б → 40, К → зогссоны дараа 20 км/ц (сургалтын); +3 км/ц-аас 4 с эсвэл +8-аас дээш хэтэрвэл " +
      "автомат үйлчилгээний тоормос.</p>",
    safety: "Хориглосон дохиог давах (SPAD) нь хамгийн ноцтой зөрчил — шар дохионоос эхлэн тоормослолтыг төлөвлө. РБ-г «автоматаар» дарах зуршил аюултай: дарах бүрт дохио, хурдаа шалга. " +
      "Урд галт тэрэгтэй блокоор зай барих нь аюулгүй байдлын үндэс. Бодит дүрэм, хурдыг эрх бүхий байгууллагын баталсан заавраар мөрдөнө; энд хялбаршуулсан сургалтын утга.",
    steps: ["Дохионы утга ба АЛС-ийн кодын (З, Ж, КЖ, К, Б) хамаарлыг «Онол»-оос судал", "Хөдөлж, урд дохио, кабины дохиогоор зөвшөөрөгдөх хурдыг мөрдөж яв",
      "Кабины дохио солигдох бүрт ба шар/КЖ/Б-д үе үе РБ-г 7 с-д дар", "Урд галт тэрэгтэй ойртож улаан дохионы өмнө зогс; нээгдмэгц үргэлжлүүл", "Хэсгийн төгсгөлд хүрч «Дүгнэлт» — зөрчил, автомат тоормос"],
    params: [
      { k: "pos", n: "Хянагчийн позиц", min: 0, max: 15, step: 1, v: 0 }, { k: "cr", n: "Кран №395 байрлал", opts: CR_OPTS, v: 2 }, { k: "ax", n: "Туслах тоормос №254", opts: AX_OPTS, v: "0" },
      { k: "N", n: "Вагоны тоо", u: "ш", min: 20, max: 60, step: 5, v: 30 }, { k: "ld", n: "Ачаалал (агаар хуваарилагчийн горим)", opts: WMK.map((k) => [k, WM[k].n]), v: "ld" },
      { k: "tx", n: "Хугацааны хурдасгал", opts: TX_OPTS, v: 2 }, { k: "cam", n: "Харагдац", opts: CAM_OPTS, v: "cab" }],
    actions: [{ k: "rb", n: "РБ — сэрэмжийн бариул", icon: "check", pri: true }].concat(DRV_ACTS, [{ k: "chk", n: "Дүгнэлт", icon: "board" }]),
    chart: { x: "Зам s, км", y: "Хурд, км/ц", type: "line", series: [{ n: "Хурд", c: "#2563eb" }, { n: "v доп (АЛС + зам)", c: "#dc2626" }], xr: [0, 12.5], yr: [0, 90] },
    cols: ["Үйл явдал", "s, км", "v, км/ц", "АЛС", "v доп, км/ц", "Дохио"],
    view: D.W.camCab,
    reset() { build(newSeed()); D.view(); X.step(0); H.msg("Урд дохио ба кабины дохиог (АЛС) ажиглан хөдөлнө үү", false, 5); },
    onParam(k, v) { if (D.param(k, v)) return; if (k === "N" || k === "ld") { build(D.sd); X.note("Бүрэлдэхүүн өөрчлөгдлөө — явалт эхнээс"); } },
    onAction(k, down) {
      if (D.act(k, down)) return;
      if (k === "rb") { if (vg.req) { vg.req = 0; vg.n++; vg.sumR += 7 - vg.left; H.msg(`РБ ✓ (${nf(7 - vg.left, 1)} с)`, false, 2); X.step(2); } else H.msg("РБ — шалгалт хүлээгдээгүй байна", false, 2); }
      else if (k === "chk") summary(D.ph === "done");
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); ta += dt; const sdt = dt * (+P.tx || 1);
      D.step(sdt); leadStep(sdt); aspects(); if (D.ph !== "done") monitor(sdt);
      const s = D.S.s[0]; lead.s = Ld.s; lead.len = Ld.len; lead.x = D.R.side ? -1.9 : 0; lead.xa = D.R.mid - 520; lead.xb = D.R.mid + 520; D.W.upd(s, ta, aspFn, lead); H.tick(dt); if (g10(dt)) hudNow();
    },
    read() {
      const S = D.S, R = D.R, s = S.s[0], nxs = R.sg[nx], dl = Ld.s - Ld.len - s, avg = vg.n ? vg.sumR / vg.n : 0;
      return [["Хурд / зөвшөөрөгдөх", `${nf(S.v[0] * 3.6, 1)} / ${vdopNow()}`, "км/ц"], ["Кабины дохио (АЛС)", `${ALS[code][0]} — ${ALS[code][2]}`], ["Урд дохио", nxs ? `${ASPN[asp[nx]]}, ${grp(nxs.s - s)} м` : "—"],
        ["Урд галт тэрэгний сүүл хүртэл", dl > 0 ? grp(dl) : "ард", dl > 0 ? "м" : ""], ["Сэрэмж (РБ)", vg.req ? `ДАР! ${nf(vg.left, 1)} с` : `${vg.n} удаа, дундаж ${nf(avg, 1)} с`],
        ["Позиц · кран №395 · ТМ", `${D.pos} · ${CRN[D.cr]} · ${nf(S.tm[0], 2)}`, "кгс/см²"], ["Зөрчил: улаан / хэтрэлт / автомат", `${ev.spad} / ${ev.ovN} / ${ev.auto}`],
        ["Төлөв", D.ph === "done" ? "хэсэг дууссан" : D.ph === "run" ? "явж байна" : "бэлэн"]];
    },
    busy: () => D.ph === "run",
    snap: () => ({ d: D.snap(), L: { s: +Ld.s.toFixed(4), v: +Ld.v.toFixed(5), vc: +Ld.vc.toFixed(4), ph: Ld.ph, tw: +Ld.tw.toFixed(4), done: Ld.done, at: +Ld.at.toFixed(3), dur: +Ld.dur.toFixed(3) },
      nx, code, kT, vg: { req: vg.req, left: +vg.left.toFixed(4), per: +vg.per.toFixed(4), n: vg.n, sumR: +vg.sumR.toFixed(4), miss: vg.miss },
      ev: Object.fromEntries(Object.entries(ev).map(([k, v]) => [k, +(+v).toFixed(4)])), pl: +lastPl.toFixed(2) }),
    load(s) {
      if (!s || typeof s !== "object" || !s.d || typeof s.d !== "object") return;
      const sd0 = D.sd; D.load(s.d); if (D.sd !== sd0 || !Ld) { Ld = mkLead(); eI = D.R.sg.findIndex((q) => q.ty === "ent"); }
      const l = s.L && typeof s.L === "object" ? s.L : {}; Ld.s = num(l.s, -1e4, 1e5, Ld.s); Ld.v = num(l.v, 0, 30, Ld.v); Ld.vc = num(l.vc, 20, 80, Ld.vc); Ld.ph = oneOf(l.ph, ["go", "stop"], "go");
      Ld.tw = num(l.tw, 0, 1e4, 0); Ld.done = l.done ? 1 : 0; Ld.at = num(l.at, 0, 1e5, Ld.at); Ld.dur = num(l.dur, 0, 1e4, Ld.dur);
      nx = clamp(Math.round(num(s.nx, 0, 999, 0)), 0, D.R.sg.length); code = oneOf(s.code, ALSK, "Z"); kT = s.kT ? 1 : 0;
      const q = s.vg && typeof s.vg === "object" ? s.vg : {}; vg = vg0(); vg.req = q.req ? 1 : 0; vg.left = num(q.left, 0, 7, 0); vg.per = num(q.per, 0, 100, 0);
        vg.n = Math.round(num(q.n, 0, 1e4, 0)); vg.sumR = num(q.sumR, 0, 1e5, 0); vg.miss = Math.round(num(q.miss, 0, 1e4, 0));
      const e = s.ev && typeof s.ev === "object" ? s.ev : {}; ev = ev0(); for (const k of Object.keys(ev)) ev[k] = num(e[k], -1, 1e6, ev[k]);
      lastPl = num(s.pl, -1e9, 1e6, -1e9); aspects();
    },
    dispose() { D.W.restore(); },
  };
  return I;
};

/* ======================= cab — бүхээг: илчит тэрэг хүлээн авах, асаах дараалал (тавцан дээрх пульт, 1 нэгж = 1 дм) ======================= */
// [түлхүүр, алхам, урьдчилсан алхам, буруу дарааллын тайлбар, ажлын алхмын (steps) индекс]
const CB = [
  ["bat", "Аккумуляторын рубильник (АБ) асаах — хүчдэл ≥ 90 В", [], "Удирдлагын бүх хэлхээ аккумулятороос тэжээгдэнэ — эхлээд АБ-г асаа.", 0],
  ["lig", "Гэрэл асаах: бүхээг, хэмжүүр, прожектор", ["bat"], "Гэрэл аккумулятороос тэжээгдэнэ — АБ асаагүй байна.", 0],
  ["fp", "Түлшний насос асаах — түлшний даралт ≥ 1.5 кгс/см²", ["bat"], "Түлшний насосны мотор аккумулятороос тэжээгдэнэ — АБ асаагүй байна.", 0],
  ["lub", "Тосыг урьдчилан шахах — тосны даралт ≥ 0.5 кгс/см²", ["bat"], "Тос шахах насос аккумулятороос тэжээгдэнэ — АБ асаагүй байна.", 1],
  ["st", "Дизель асаах (стартер 3 с эргүүлнэ)", ["fp", "lub"], "Асаахын өмнө тосыг урьдчилан шахсан (2 мин дотор), түлшний даралттай байх ёстой — тосгүй эргүүлбэл холхивч хуурай үрэлтээр гэмтэнэ.", 1],
  ["oil", "Тосны даралтыг шалгах (сул эргэлтэд ≥ 1.5) — манометр дээр дарна", ["st"], "Дизель ажиллаагүй үед тосны даралтыг шалгах утгагүй.", 1],
  ["gen", "Туслах генератор асаах — аккумулятор цэнэглэгдэнэ (+ гүйдэл)", ["st"], "Туслах генераторыг дизель эргүүлнэ — эхлээд дизелийг асаа.", 2],
  ["cmp", "Компрессор асаах — гол резервуар (ГР) 7.5–9.0 кгс/см²", ["st"], "Компрессорыг дизель эргүүлнэ — эхлээд дизелийг асаа.", 2],
  ["ch", "Кран №395: I → II, тоормосны шугамыг (ТМ) 5.0–5.2 хүртэл цэнэглэх", ["cmp"], "ГР-д агаар хангалтгүй (< 5.5) — эхлээд компрессороор ГР-ыг цэнэглэ.", 3],
  ["aux", "Туслах тоормос №254: 3–4 байрлалд ТЦ-ийг шалгах", ["cmp"], "ГР-д агаар хангалтгүй — туслах тоормос ажиллахгүй, эхлээд компрессор.", 3],
  ["tst", "Тоормосны сорил: V (−0.5) → III, нягтрал 1 мин, I → II суллах", ["ch"], "ТМ цэнэглэгдээгүй байна — эхлээд кран II-д 5.0–5.2 хүртэл цэнэглэ.", 3],
  ["rb", "Сэрэмжийн бариулыг шалгах: «Сэрэмж шалгах» → 7 с-д РБ", ["ch"], "Сэрэмжийн төхөөрөмж ТМ-ийг сулруулдаг тул эхлээд ТМ-ийг цэнэглэ.", 4],
];
const CBK = CB.map((q) => q[0]), cbi = (k) => CBK.indexOf(k);
const CBF = [["none", "Гэмтэлгүй"], ["bat", "Аккумуляторын хүчдэл бага"], ["oil", "Тосны даралт бага"], ["cmp", "Компрессорын бүтээмж бага"], ["leak", "Тоормосны шугамын нягтрал муу"], ["aux",
  "Туслах тоормос №254 — ТЦ дутуу"]];
const CBFK = CBF.map((q) => q[0]), CB_BLK = { bat: ["st", "oil", "gen", "cmp", "ch", "aux", "tst", "rb"], oil: ["gen", "cmp", "ch", "aux", "tst", "rb"] };
const SWK = ["bat", "lig", "fp", "gen", "cmp"], SWN = { bat: "АБ (аккумулятор)", lig: "Гэрэл", fp: "Түлшний насос", gen: "Туслах генератор", cmp: "Компрессор" };
const app = (v, t, r) => v < t ? Math.min(t, v + r) : Math.max(t, v - r);
const CAB_V = { pos: [0, 10.4, 14.2], target: [0, 2.8, -0.7] };
// камерын зайг 3D талбайн харьцаанд тааруулна (w — харагдах ёстой хэвтээ өргөн, нэгж)
function fitView(X, v, w) {
  const sz = X.size ? X.size() : null, a = sz && sz.h > 0 ? sz.w / sz.h : 1.5, hf = Math.atan(Math.tan((fin(X.fov, 40) || 40) * D2R / 2) * a), p = v.pos, t = v.target;
  const d0 = Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2]), k = Math.max(1, w / 2 / Math.tan(hf) * 1.06 / d0);
  return { pos: p.map((x, i) => +(t[i] + (x - t[i]) * k).toFixed(3)), target: t.slice() };
}
M.cab = (X) => {
  const P = X.p, g8 = gate(8), cc = {}, C_ = (h) => cc[h] || (cc[h] = X.col(h)), TOP = 2.34;
  let sd = 1, flt = "none", S = null, uiK = "", scK = "", rbT = 0; const bT = [0, 0, 0, 0];
  const S0 = () => ({ t: 0, sw: { bat: 0, lig: 0, fp: 0, gen: 0, cmp: 0 }, cr: 6, ax: 0, rpm: 0, fp: 0, oil: 0, V: 0, A: 0, chg: 0, wt: 20, wt0: 20, gr: 0, gov: 1, er: 0, tm: 0, zr: 0, tc: 0,
    run: 0, crank: 0, lube: 0, lubed: -1e9, epk: 0, ap: 0, vt: 0, ts: 0, p0: 0, p1: 0, tL: 0, lk: -1, done: 0, err: 0, axT: 0, oilT: 0, grR: 0, fr: "" });
  const has = (k) => (S.done >> cbi(k)) & 1, nDone = () => CB.reduce((a, q, i) => a + ((S.done >> i) & 1), 0);
  const lbl = (s, hl, col, par, x, y, z, flat) => { const m = X.text(s, { w: 1, size: 44, color: col || "#f8fafc", bg: "#0f172a" }), im = m.material.map.image, n = String(s).split("\n").length;
    m.scale.setScalar(hl * (n * 1.22 + 0.3) / 1.22 * im.width / im.height);
    m.position.set(x, y, z); if (flat) m.rotation.x = -Math.PI / 2; (par || X.g).add(m); return noRay(m); };
  // --- 3D: пульт, налуу самбар (хэмжүүр, дохионы дэнлүү, дэлгэц, товч), ширээн дээрх рубильник, кран, РБ, хянагч ---
  X.add(X.rbox(13.6, 2.26, 4.4, 0.12, "#4b5563", { r: 0.75 }), 0, 0, 0.6); X.add(X.box(13.7, 0.08, 4.5, "#334155", { r: 0.55 }), 0, 2.26, 0.6);
  const pn = new T.Group(); pn.position.set(0, TOP - 0.02, -1.45); pn.rotation.x = -0.52; X.g.add(pn);
  { const pl = X.rbox(13.4, 3.7, 0.26, 0.08, "#3b4652", { r: 0.65 }); pl.position.z = -0.13; pn.add(pl); }
  const GD = { rpm: [-5.45, 2.8, 0.52, { min: 0, max: 1000, step: 200, red: 850, unit: "эрг/мин", title: "ДИЗЕЛЬ" }], V: [-4.2, 2.8, 0.52, { min: 0, max: 150, step: 30, green: [90, 120], unit: "В", title: "ХҮЧДЭЛ" }],
    A: [-2.95, 2.8, 0.52, { min: -150, max: 150, step: 50, unit: "А", title: "ГҮЙДЭЛ" }], oil: [-1.7, 2.8, 0.52, { min: 0, max: 6, step: 1, green: [1.5, 6], title: "ТОС" }],
    fuel: [-0.45, 2.8, 0.52, { min: 0, max: 6, step: 1, green: [1.5, 3], title: "ТҮЛШ" }], wt: [0.8, 2.8, 0.52, { min: 0, max: 120, step: 20, red: 95, unit: "°C", title: "УС" }],
    gr: [-4.6, 1.15, 0.74, { min: 0, max: 12, step: 2, two: true, title: "ГР · ТМ", c2: "#111827" }], ur: [-2.85, 1.15, 0.58, { min: 0, max: 10, step: 2, title: "УР" }],
    tc: [-1.55, 1.15, 0.58, { min: 0, max: 6, step: 1, title: "ТЦ" }] };
  const GN = { rpm: "Дизелийн эргэлт", V: "Хүчдэл (аккумулятор, туслах генератор)", A: "Аккумуляторын гүйдэл (+ цэнэглэлт)", fuel: "Түлшний даралт", wt: "Хөргөх усны температур",
    gr: "Гол резервуар (улаан) ба тоормосны шугам (хар)", ur: "Тэнцүүлэх резервуар (УР)", tc: "Тоормосны цилиндр (ТЦ)" };
  const gg = {}; for (const k in GD) { const [x, y, r, o] = GD[k], q = gauge(X, Object.assign({ r }, o)); q.g.position.set(x, y, 0.12); pn.add(q.g); gg[k] = q;
    X.tag(q.g, k === "oil" ? "Тосны даралт — дарж шалгана" : GN[k], k === "oil" ? () => act("oil") : null); }
  const LMP = [["АБ", "#22c55e"], ["ДИЗЕЛЬ", "#22c55e"], ["ЦЭНЭГ\nҮГҮЙ", "#f59e0b"], ["ТОС", "#ef4444"], ["КОМПР.", "#38bdf8"]];
  const lamps = LMP.map(([n, c], i) => { const m = own(X, "#1f2937", { r: 0.3, e: "#000000" }), sp = noRay(mesh(new T.SphereGeometry(0.15, 16, 10), m)), x = -0.62 + i * 0.73;
    sp.position.set(x, 1.42, 0.06); pn.add(sp); lbl(n, 0.16, "#e2e8f0", pn, x, 1.0, 0.02); return { m, c, on: -1 }; });
  const alsM = own(X, "#1f2937", { r: 0.3, e: "#000000" }), alsL = mesh(new T.SphereGeometry(0.26, 20, 12), alsM); alsL.position.set(1.95, 2.85, 0.08); pn.add(alsL); lbl("АЛС", 0.2, "#e2e8f0", pn, 1.95, 2.4, 0.02);
  X.tag(alsL, "Кабины дохио (АЛС) — сэрэмжийн шалгалтад анивчина");
  { const bz = X.rbox(4.25, 2.3, 0.06, 0.04, "#0f172a"); bz.position.set(4.5, 1.45, 0.0); pn.add(bz); }
  const scr = X.screen(4.0, 2.05, { px: 512, bg: "#0b1220" }); scr.mesh.position.set(4.5, 2.6, 0.04); pn.add(scr.mesh);
  const PB = [["lube", "ТОС\nШАХАХ", "#f59e0b", "Тос урьдчилан шахах насос (10 с)"], ["start", "АСААХ", "#16a34a", "Дизель асаах (стартер)"], ["stop", "ЗОГСООХ", "#dc2626", "Дизель зогсоох"],
    ["vt", "СЭРЭМЖ\nШАЛГАХ", "#2563eb", "Сэрэмжийн төхөөрөмж шалгах"]];
  const pbs = PB.map(([k, n, c, tg], i) => { const x = 2.95 + i * 1.05, cap = X.cyl(0.24, 0.24, 0.14, c, { r: 0.4 }); cap.rotation.x = Math.PI / 2; cap.position.set(x, 1.0, 0.05); pn.add(cap);
    const ring = noRay(X.cyl(0.32, 0.32, 0.05, "#111827", { m: 0.4 })); ring.rotation.x = Math.PI / 2; ring.position.set(x, 1.0, 0); pn.add(ring); lbl(n, 0.15, "#f8fafc", pn, x, 0.5, 0.02);
    X.tag(cap, tg, () => act(k)); return cap; });
  const levers = SWK.map((k, i) => { const x = -6.1 + i * 0.95, z = -0.5; X.add(noRay(X.rbox(0.52, 0.1, 0.72, 0.03, "#111827", { r: 0.5 })), x, TOP, z);
    const pv = new T.Group(); pv.position.set(x, TOP + 0.1, z); X.g.add(pv); pv.add(X.cyl(0.045, 0.06, 0.5, "#d1d5db", { m: 0.6, r: 0.3 }));
    const kb = X.sphere(0.09, k === "bat" ? "#dc2626" : "#111827"); kb.position.y = 0.52; pv.add(kb);
    lbl(["АБ", "ГЭРЭЛ", "ТҮЛШ\nНАСОС", "ТУСЛ.\nГЕН.", "КОМПР."][i], 0.2, "#f8fafc", null, x, TOP + 0.006, 0.3, true); X.tag(pv, SWN[k] + " — асаах / салгах", () => sw(k, !S.sw[k])); return pv; });
  X.add(noRay(X.cyl(0.5, 0.56, 0.12, "#111827", { m: 0.3 })), -1.0, TOP, 0.95); const rbC = X.cyl(0.4, 0.4, 0.22, "#facc15", { r: 0.45 }); X.add(rbC, -1.0, TOP + 0.12, 0.95);
  X.tag(rbC, "РБ — сэрэмжийн бариул (товч)", () => act("rb")); lbl("РБ", 0.28, "#fde68a", null, -1.0, TOP + 0.006, 1.8, true);
  function crane(x, z, r, labels, A, nm, fn) {
    X.add(noRay(X.cyl(r, r * 1.08, 0.5, "#1f2937", { m: 0.4, r: 0.4 })), x, TOP, z);
    const [cv, c] = canvas(256, 256); c.fillStyle = "#0f172a"; c.beginPath(); c.arc(128, 128, 126, 0, TAU); c.fill(); c.strokeStyle = "#64748b"; c.lineWidth = 4; c.stroke();
    labels.forEach((s, i) => { const a = A(i); txt(c, s, 128 + Math.sin(a) * 98, 128 + Math.cos(a) * 98, { f: F(30, 900), a: "center", c: i === labels.length - 1 && labels.length === 6 ? "#f87171" : "#f8fafc" }); });
    const dk = noRay(mesh(new T.CircleGeometry(r * 0.98, 32), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false }))); dk.rotation.x = -Math.PI / 2; dk.position.set(x, TOP + 0.505, z); X.g.add(dk);
    const hv = new T.Group(); hv.position.set(x, TOP + 0.52, z); X.g.add(hv); const arm = X.box(0.14, 0.08, r * 1.5, "#9ca3af", { m: 0.7, r: 0.3 }); arm.position.z = r * 0.75; hv.add(arm);
    const kn = X.sphere(0.13, "#111827"); kn.position.set(0, 0.06, r * 1.5); hv.add(kn); X.tag(hv, nm, fn); lbl(nm.split(" — ")[0], 0.22, "#f8fafc", null, x, TOP + 0.006, z + r * 1.75 + 0.3, true); return hv;
  }
  const A395 = (i) => (2.5 - i) * 0.42, A254 = (i) => (2 - i) * 0.45;
  const h395 = crane(1.6, 0.25, 0.55, ["I", "II", "III", "IV", "V", "VI"], A395, "Кран №395 — дараагийн байрлал", () => crSet(S.cr % 6 + 1));
  const h254 = crane(3.5, 0.25, 0.42, ["0", "1", "2", "3", "4"], A254, "Кран №254 — дараагийн байрлал", () => axSet((S.ax + 1) % 5));
  { const hs = noRay(X.rbox(1.2, 0.55, 1.2, 0.06, "#1f2937", { r: 0.5 })); X.add(hs, 5.4, TOP, 0.25); const wh = new T.Mesh(new T.TorusGeometry(0.42, 0.05, 8, 28), own(X, "#9ca3af", { m: 0.7, r: 0.3 }));
    wh.rotation.x = Math.PI / 2; wh.position.set(5.4, TOP + 0.61, 0.25); X.g.add(wh); X.tag(wh, "Хянагч (контроллер) — 0 байрлал", () => act("ctl"));
      lbl("ХЯНАГЧ 0", 0.22, "#f8fafc", null, 5.4, TOP + 0.006, 1.3, true); }
  // --- загвар ---
  function build(seed) {
    sd = (seed >>> 0) || 1; const r = rng(sd ^ 0x3c6ef372), u = r(); S = S0(); S.wt0 = S.wt = 12 + r() * 20; S.gr = 0.8 + r() * 2;
    flt = u < 0.3 ? "none" : CBFK[Math.min(5, 1 + Math.floor((u - 0.3) / 0.7 * 5))]; uiK = scK = "";
    for (const k of SWK) X.setParam(k, false); X.setParam("cr", 6); X.setParam("ax", "0"); X.setParam("flt", "?"); X.clearRows(); X.result(null); ui();
  }
  const msg = (t, bad) => X.note(t, bad);
  function err(k, why) { S.err++; msg("Буруу дараалал: " + why, true); X.row([mmss(S.t), k ? CB[cbi(k)][1] : "Хянагч", "✗ алдаа"]); }
  function done(k) {
    const i = cbi(k); if ((S.done >> i) & 1) return; S.done |= 1 << i; X.row([mmss(S.t), CB[i][1], "✓"]);
    const gI = CB[i][4]; if (CB.every((q, j) => q[4] !== gI || (S.done >> j) & 1)) X.step(gI);
  }
  function sw(k, v) {
    v = v ? 1 : 0; const s = S; if (!SWK.includes(k) || s.sw[k] === v) return;
    if (k !== "bat" && v && !s.sw.bat) { err(k, CB[0][3]); X.setParam(k, false); return; }
    if ((k === "gen" || k === "cmp") && v && !s.run) { err(k, CB[cbi(k)][3]); X.setParam(k, false); return; }
    if (k === "bat" && !v && (s.run || s.crank > 0)) { err(null, "Дизель ажиллаж байхад АБ-г салгахгүй — эхлээд дизелийг зогсоо."); X.setParam("bat", true); return; }
    s.sw[k] = v; if (P[k] !== !!v) X.setParam(k, !!v);
    if (v && k === "bat") done("bat"); if (v && k === "lig") done("lig");
    if (k === "bat" && !v) { for (const q of SWK) if (s.sw[q]) { s.sw[q] = 0; X.setParam(q, false); } s.lube = 0; }
  }
  function crSet(v) {
    v = clamp(Math.round(+v) || 6, 1, 6); const s = S; if (v === s.cr) return;
    if ((v === 1 || v === 2) && s.gr < 5.5) err("ch", CB[cbi("ch")][3]);
    if (v === 5 && !has("ch")) err("tst", CB[cbi("tst")][3]);
    else if (v === 5 && s.ts === 0 && !has("tst") && s.tm >= 4.85) { s.ts = 1; s.p0 = s.tm; msg("Сорил: УР-ыг 0.5–0.6-аар бууруулаад III (тэжээлгүй хаалт)-д шилжүүл"); }
    if (v === 1 && s.epk && s.gr > 5) { s.epk = 0; msg("ЭПК сэргэв — ТМ дахин цэнэглэгдэнэ"); }
    if ((v === 3 || v === 4) && s.ts === 1 && s.p0 - s.tm < 0.4) msg(`УР-ын бууралт ${nf(s.p0 - s.tm, 2)} — 0.5–0.6 болтол V-д барьж, дараа нь III-д шилжүүл`, true);
    s.cr = v; if (+P.cr !== v) X.setParam("cr", v);
  }
  function axSet(v) { v = clamp(Math.round(+v) || 0, 0, 4); const s = S; if (v === s.ax) return; if (v > 0 && s.gr < 4) err("aux", CB[cbi("aux")][3]); s.ax = v;
    if (String(P.ax) !== String(v)) X.setParam("ax", String(v)); }
  function act(k) {
    const s = S;
    if (k === "lube") { bT[0] = 0.3; if (!s.sw.bat) return err("lub", CB[cbi("lub")][3]); if (s.run) return msg("Дизель ажиллаж байна — тосыг дизелийн насос шахна"); s.lube = 10;
      return msg("Тос шахах насос 10 с ажиллана — тосны даралтыг ажигла"); }
    if (k === "start") { bT[1] = 0.3; if (!s.sw.bat) return err("st", CB[0][3]); if (s.run) return msg("Дизель аль хэдийн ажиллаж байна"); if (s.crank > 0) return;
      if (s.t - s.lubed > 120) return err("st", "Тосыг урьдчилан шахаагүй — стартерыг түгжлээ. " + CB[cbi("st")][3]);
      if (!s.sw.fp || s.fp < 1.2) err("st", "Түлшний даралтгүй эргүүлэв — дизель асахгүй, аккумуляторыг дэмий цэнэггүйжүүлнэ.");
      s.crank = 3; return msg("Стартер эргүүлж байна…"); }
    if (k === "stop") { bT[2] = 0.3; if (!s.run && !s.crank) return msg("Дизель зогссон байна"); s.run = 0; s.crank = 0; return msg("Дизелийг зогсоов"); }
    if (k === "vt") { bT[3] = 0.3; if (!s.sw.bat) return err("rb", CB[0][3]); if (!has("ch")) return err("rb", CB[cbi("rb")][3]); if (s.vt > 0) return; s.vt = 7;
      return msg("Сэрэмжийн шалгалт: 7 с-д РБ-г дар!", true); }
    if (k === "rb") { rbT = 0.3; if (s.vt > 0) { const r = 7 - s.vt; s.vt = 0; done("rb"); return msg(`РБ ✓ — хариу ${nf(r, 1)} с`); } return msg("РБ: шалгалт хүлээгдээгүй байна"); }
    if (k === "oil") { if (!s.run) return msg(`Дизель ажиллаагүй — тосны даралт ${nf(s.oil, 2)} кгс/см²`); if (s.rpm < 300) return msg("Эргэлт тогтворжоогүй байна — хэдэн секунд хүлээ");
      const g = s.oil >= 1.5; done("oil"); return msg(`Тосны даралт ${nf(s.oil, 2)} кгс/см² — ${g ? "хэвийн (≥ 1.5)" : "НОРМООС БАГА (< 1.5)! Дизелийг зогсоо"}`, !g); }
    if (k === "ctl") return err(null, "Хүлээн авах, асаах үед хянагч 0 байрлалд байна — зүтгэлт хийхгүй.");
    if (k === "chk") summary();
  }
  function fire() {
    const s = S; if (!s.sw.bat) return;
    if (flt === "bat") return msg("Стартер сул эргэв (≈ 45 эрг/мин) — дизель асахгүй. Аккумуляторын хүчдэлийг шалга!", true);
    if (!s.sw.fp || s.fp < 1.2) return msg("Түлш ирээгүй — дизель асахгүй (түлшний насосыг асаа)", true);
    s.run = 1; s.chg = 60; s.oilT = 0; done("st"); msg("Дизель асав — сул эргэлт 350 эрг/мин");
  }
  // --- физик (сургалтын): цахилгаан, дизель, тос, түлш, ГР, УР, ТМ, ТЦ ---
  function phys(h) {
    const s = S, on = s.sw.bat, Vb = flt === "bat" ? 78 : 97; s.t += h;
    if (s.crank > 0) { s.crank -= h; if (s.crank <= 0) { s.crank = 0; fire(); } }
    if (s.lube > 0) s.lube = on ? s.lube - h : 0;
    const rT = s.run ? 350 : s.crank > 0 && on ? (flt === "bat" ? 45 : 120) : 0; s.rpm += (rT - s.rpm) * Math.min(1, h / (rT > s.rpm ? 0.7 : 2.5));
    s.fp += ((on && s.sw.fp ? 2.1 : 0) - s.fp) * Math.min(1, h / 1.2);
    const oT = s.run ? (flt === "oil" ? 0.9 : 2.5) * Math.min(1.2, s.rpm / 350) : s.lube > 0 ? 0.9 : s.crank > 0 ? 0.35 : 0; s.oil += (oT - s.oil) * Math.min(1, h / (oT > s.oil ? 2.2 : 4));
    if (s.lube > 0 && s.oil >= 0.5) { s.lubed = s.t; done("lub"); }
    if (s.run && flt === "oil") { s.oilT += h; if (s.oilT > 25) { s.run = 0; s.oilT = 0; msg("Тосны даралтын реле: даралт бага — дизель хамгаалалтаар зогслоо!", true); } }
    const load = 6 + (s.sw.lig ? 22 : 0) + (s.sw.fp ? 14 : 0); let vT = 0, aT = 0;
    if (on) { if (s.crank > 0) { vT = Vb - 30; aT = -150; } else if (s.run && s.sw.gen) { s.chg = Math.max(8, s.chg - h * 0.8); vT = 110; aT = s.chg; } else { vT = Vb - load * 0.06; aT = -load; } }
    s.V += (vT - s.V) * Math.min(1, h / 0.4); s.A += (aT - s.A) * Math.min(1, h / 0.4); s.wt += ((s.run ? 64 : s.wt0) - s.wt) * h / 400;
    const cOn = s.run && s.sw.cmp; if (s.gr >= 9) s.gov = 0; else if (s.gr <= 7.5) s.gov = 1;
    if (cOn && s.gov) { const d = (flt === "cmp" ? 0.035 : 0.16) * (1 - s.gr / 11) * Math.min(1, s.rpm / 300) * h; s.gr += d; s.grR += (d / h * 60 - s.grR) * Math.min(1, h / 2); }
    const cr = s.cr, lk = (flt === "leak" ? 0.7 : 0.08) / 60;
    if (s.epk || cr === 6) { s.er = Math.max(0, s.er - 2.5 * h); s.tm = Math.max(0, s.tm - 3 * h); }
    else {
      if (cr === 1) s.er = app(s.er, Math.min(s.gr, 5.9), 0.6 * h); else if (cr === 2) { const t = Math.min(s.gr - 0.15, PSET); s.er = app(s.er, Math.max(0, t), (t > s.er ? 0.35 : 0.02) * h); }
      else if (cr === 5) s.er = Math.max(0, s.er - 0.12 * h);
      if (cr !== 3) { const tT = cr === 1 ? Math.min(s.gr - 0.2, 6.2) : s.er, d0 = s.tm; s.tm = app(s.tm, clamp(tT, 0, s.gr), (cr === 1 ? 1.2 : 0.6) * h); if (s.tm > d0) s.gr -= (s.tm - d0) * 0.12; }
      s.tm = Math.max(0, s.tm - lk * h);
    }
    // агаар хуваарилагч: удаан бууралтад (≤ 1.5/мин) үйлчлэхгүй (зөөлөн), хурдан бууралтад тоормосолно, ТМ сэргэхэд суллана
    if (!s.ap) { s.zr = app(s.zr, s.tm, (s.tm > s.zr ? 0.4 : 0.025) * h); if (s.zr - s.tm > 0.3) s.ap = 1; } else if (s.tm >= s.zr - 0.15) s.ap = 0;
    const pt = s.ap ? clamp((s.zr - s.tm) * 2.6, 0, Math.min(4, s.zr * 0.8)) : 0, pa = s.ax * (flt === "aux" ? 0.4 : 1), tcT = Math.max(0, Math.min(s.gr, Math.max(pt, pa)));
    if (tcT > s.tc) s.gr -= Math.min(tcT - s.tc, 0.9 * h) * 0.05; s.tc = app(s.tc, tcT, (tcT > s.tc ? 0.9 : 0.7) * h); s.gr = Math.max(0, s.gr);
    if (s.sw.fp && s.fp >= 1.5) done("fp"); if (s.run && s.sw.gen && s.A > 15) done("gen"); if (cOn && s.gr >= 7.5) done("cmp");
    if (cr === 2 && !s.epk && has("cmp") && s.tm >= 4.9 && s.tm <= 5.3) done("ch");
    if (s.ax >= 3 && s.gr >= 5 && has("cmp")) { s.axT += h; if (s.axT >= 3) done("aux"); } else s.axT = 0;
    if (s.ts === 1) { if (cr === 1 || cr === 2) { s.ts = 0; msg("Сорил тасарлаа — УР-ыг бууруулаад III-д шилжүүлэх ёстой", true); } else if (cr === 3 && s.p0 - s.tm >= 0.4) { s.ts = 2; s.tL = 0; s.p1 = s.tm; } }
    else if (s.ts === 2) { if (cr === 3) { s.tL += h; if (s.tL >= 60) { s.lk = (s.p1 - s.tm) / s.tL * 60; s.ts = 3;
      msg(`Нягтрал: ${nf(s.lk, 2)} кгс/см²/мин — ${s.lk <= 0.2 ? "хэвийн (≤ 0.2)" : "НОРМООС ИХ!"} Одоо I → II суллана`, s.lk > 0.2); } }
      else if (cr === 1 || cr === 2) { s.ts = 0; msg("Нягтралыг III байрлалд 1 мин хэмжинэ — сорил тасарлаа", true); } }
    else if (s.ts === 3 && cr === 2 && s.tm >= 4.9 && s.tc < 0.4) { s.ts = 4; done("tst"); }
  }
  const TSN = ["V байрлалаар УР-ыг 0.5–0.6 бууруул", "УР бууруулж байна", "Нягтрал хэмжиж байна", "I → II суллах", "сорил ✓"];
  function screen() {
    const s = S, on = s.sw.bat, k = on ? [nf(s.gr, 1), nf(s.tm, 2), nf(s.er, 2), nf(s.tc, 1), nf(s.grR, 1), s.ts, Math.round(s.tL), Math.ceil(s.vt), s.epk, nDone(), s.err, s.lk >= 0 ? nf(s.lk,
      2) : ""].join("|") : "off";
    if (k === scK) return; scK = k;
    scr.set((c, W, H) => {
      if (!on) { txt(c, "ТЭЖЭЭЛГҮЙ", W / 2, H / 2, { f: F(34, 900), a: "center", c: "#334155" }); return; }
      const L0 = [[`ГР ${nf(s.gr, 1)} · ТМ ${nf(s.tm, 2)} · УР ${nf(s.er, 2)}`, "#e2e8f0"], [`ТЦ ${nf(s.tc, 1)} кгс/см² · ГР өсөлт ${s.sw.cmp && s.run ? nf(s.grR, 1) + "/мин" : "—"}`, "#cbd5e1"],
        [s.ts ? "Сорил: " + TSN[s.ts] + (s.ts === 2 ? ` ${Math.round(s.tL)}/60 с` : "") : s.lk >= 0 ? `Нягтрал ${nf(s.lk, 2)} кгс/см²/мин` : "Сорил: хийгээгүй", s.lk > 0.2 ? "#f87171" : "#93c5fd"],
        [s.epk ? "ЭПК: ТМ сулруулсан — кран I" : s.vt > 0 ? `РБ ДАР! ${Math.ceil(s.vt)} с` : "Сэрэмж: бэлэн", s.epk || s.vt > 0 ? "#fbbf24" : "#86efac"],
        [`Шалгах хуудас ${nDone()}/12 · алдаа ${s.err}`, s.err ? "#fca5a5" : "#f8fafc"]];
      L0.forEach(([t, col], i) => txt(c, t, 18, H * (i + 0.5) / L0.length, { f: F(Math.round(H / 9.2), 800), c: col }));
    });
  }
  function ui() {
    const k = S.done + ":" + S.err; if (k === uiK) return; uiK = k;
    X.ui(`<div style="font-size:13px;line-height:1.45"><b>Шалгах хуудас — ${nDone()}/12</b>${S.err ? ` · <span style="color:#dc2626">алдаа ${S.err}</span>` : ""}<ol style="margin:6px 0 0;padding-left:22px">` +
      CB.map((q, i) => (S.done >> i) & 1 ? `<li style="color:#16a34a">✓ ${esc(q[1])}</li>` : `<li>${esc(q[1])}</li>`).join("") + "</ol></div>");
  }
  function summary() {
    const rep = P.flt === "?" ? "" : oneOf(P.flt, CBFK, ""); if (!S.fr && rep) S.fr = rep; const fr = S.fr, okF = !!fr && fr === flt, blk = okF ? CB_BLK[flt] || [] : [];
    let n = 0; CB.forEach((q, i) => { if ((S.done >> i) & 1 || blk.includes(q[0])) n++; });
    const s1 = n * 4, s2 = Math.max(0, 22 - 5 * S.err), s3 = okF ? 30 : 0, nm = (k) => (CBF.find((q) => q[0] === k) || ["", "—"])[1];
    X.result(`<b>Хүлээн авах, асаах дарааллын дүгнэлт — ${s1 + s2 + s3}/100</b><br>${ok(n === 12)} Шалгах хуудас: ${n}/12${blk.length ? " (гэмтлийн улмаас боломжгүй алхмыг тооцов)" : ""} → ${s1}/48<br>` +
      `${ok(!S.err)} Дарааллын алдаа: ${S.err} → ${s2}/22<br>` + (fr ? `${ok(okF)} Гэмтэл: таны дүгнэлт «${esc(nm(fr))}», бодит байдал «${esc(nm(flt))}» → ${s3}/30` : "✗ Илэрсэн гэмтлийг (параметр) сонгоогүй → 0/30"));
    if (fr) X.step(4);
  }
  const I = {
    title: "Жолоочийн бүхээг: илчит тэрэг хүлээн авах, дизель асаах, тоормос шалгах дараалал",
    goal: "Дизель илчит тэрэгний пульт дээрх <b>3D удирдлагад дарж</b> хүлээн авах, асаах <b>шалгах хуудасны 12 алхмыг</b> зөв дарааллаар гүйцэтгэх; хэмжүүрийн заалтаар (хүчдэл, тос, ГР, ТМ, ТЦ, нягтрал) " +
      "<b>нуугдмал гэмтлийг</b> (seed) илрүүлж «Илэрсэн гэмтэл»-д сонгох.",
    kit: ["Жолоочийн пульт: 9 хэмжүүр (дизелийн эргэлт, хүчдэл, гүйдэл, тос, түлш, ус, ГР·ТМ, УР, ТЦ)", "Рубильник: АБ, гэрэл, түлшний насос, туслах генератор, компрессор",
      "Товч: тос шахах, асаах, зогсоох, сэрэмж шалгах; РБ; кабины дохионы дэнлүү (АЛС)", "Жолоочийн кран №395 (I–VI), туслах тоормосны кран №254 (0–4), хянагч", "Төлвийн дэлгэц (ГР өсөлт, сорил, нягтрал)"],
    theory: "<p><b>Дараалал яагаад чухал вэ:</b> удирдлагын хэлхээ, насосууд аккумулятороос (АБ) тэжээгдэнэ; дизелийг <b>тос урьдчилан шахаж</b>, түлшний даралттай үед л эргүүлнэ (холхивчийг хуурай " +
      "үрэлтээс хамгаална); " +
      "туслах генератор, компрессорыг дизель эргүүлнэ; тоормосны шугамыг (ТМ) ГР-т хангалттай агаартай үед кран №395-ын I → II-оор цэнэглэнэ.</p>" +
      "<p><b>Шалгах норм (сургалтын утга):</b> АБ хүчдэл ≥ 90 В; сул эргэлтэд (≈ 350 эрг/мин) тосны даралт ≥ 1.5 кгс/см²; ГР 7.5–9.0 (регулятор), 7–8 мужид өсөлт ≥ 2 кгс/см²/мин; " +
      "ТМ цэнэглэх 5.0–5.2; <b>нягтрал</b> — III (тэжээлгүй хаалт) байрлалд ТМ-ийн даралт 1 мин-д ≤ 0.2 кгс/см² буурах; №254-ийн бүрэн байрлалд ТЦ ≈ 4.0.</p>" +
      "<p><b>Тоормосны сорил:</b> V байрлалаар УР-ыг 0.5–0.6-аар бууруулахад агаар хуваарилагч ТЦ-ийг дүүргэнэ → III-д 1 мин нягтрал хэмжинэ → I → II-оор суллахад ТЦ 0 болно. " +
      "<b>Сэрэмжийн төхөөрөмж:</b> шалгах үед 7 с-д РБ дарахгүй бол ЭПК ТМ-ийг сулруулж яаралтай тоормослоно (сэргээх — кран I).</p>",
    safety: "Тос урьдчилан шахалгүй, түлшний даралтгүй дизелийг эргүүлэхгүй; хэвийн бус заалт (тос бага, ГР өсөхгүй, нягтрал муу) гарвал зогсоож, мэдэгдэнэ — гэмтэлтэй илчит тэрэгтэй галт тэрэгт гарахгүй. " +
      "Бодит дараалал, нормыг тухайн цувралын ашиглалтын заавраар мөрдөнө; энд хялбаршуулсан сургалтын загвар.",
    steps: ["АБ, гэрэл, түлшний насос (1–3)", "Тос урьдчилан шахаж дизель асаах, тосны даралт шалгах (4–6)", "Туслах генератор, компрессор — ГР 7.5–9.0 (7–8)",
      "Кран №395-аар ТМ цэнэглэх, №254, тоормосны сорил, нягтрал (9–11)", "Сэрэмжийн бариул; илэрсэн гэмтлээ сонгоод «Дүгнэлт» (12)"],
    params: SWK.map((k) => ({ k, n: SWN[k], bool: true, v: false })).concat([{ k: "cr", n: "Кран №395 байрлал", opts: CR_OPTS, v: 6 },
      { k: "ax", n: "Туслах тоормос №254", opts: [["0", "0 — суллах"], ["1", "1"], ["2", "2"], ["3", "3"], ["4", "4 — бүрэн"]], v: "0" },
      { k: "flt", n: "Илэрсэн гэмтэл (таны дүгнэлт)", opts: [["?", "— сонгоогүй —"]].concat(CBF), v: "?" }, { k: "tx", n: "Хугацааны хурдасгал", opts: [[1, "×1"], [2, "×2"], [5, "×5"]], v: 2 }]),
    actions: [{ k: "lube", n: "Тос шахах", icon: "drop", pri: true }, { k: "start", n: "Дизель асаах", icon: "play" }, { k: "stop", n: "Дизель зогсоох", icon: "stop" },
      { k: "oil", n: "Тосны даралт шалгах", icon: "eye" }, { k: "vt", n: "Сэрэмж шалгах", icon: "timer" }, { k: "rb", n: "РБ дарах", icon: "check" }, { k: "chk", n: "Дүгнэлт", icon: "board" }],
    chart: null,
    cols: ["Хугацаа", "Алхам", "Үр дүн"],
    view: CAB_V,
    reset() { build(newSeed()); const v = fitView(X, CAB_V, 16.2); X.view(v.pos, v.target); msg("Шалгах хуудасны дагуу пульт дээрх рубильник, товч, кранд дарж эхэл (АБ-аас)"); },
    onParam(k, v) {
      if (SWK.includes(k)) sw(k, !!v); else if (k === "cr") crSet(v); else if (k === "ax") axSet(v);
      else if (k === "flt" && S.fr && v !== S.fr) { X.setParam("flt", S.fr); msg("Дүгнэлт гарсан — шинээр эхлэхийн тулд «Дахин эхлэх»", true); }
    },
    onAction(k) { act(k); },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const s = S, sdt = dt * (s.cr === 5 ? 1 : +P.tx || 1), n = Math.max(1, Math.ceil(sdt / 0.05)); for (let i = 0; i < n; i++) phys(sdt / n);
      if (s.vt > 0) { s.vt -= dt; if (s.vt <= 0) { s.vt = 0; s.epk = 1; err("rb", "РБ 7 с-д дарагдсангүй — ЭПК тоормосны шугамыг сулрууллаа (яаралтай тоормос). Кран I-ээр сэргээ."); } }
      gg.rpm.set(s.rpm); gg.V.set(s.V); gg.A.set(s.A); gg.oil.set(s.oil); gg.fuel.set(s.fp); gg.wt.set(s.wt); gg.gr.set(s.gr, s.tm); gg.ur.set(s.er); gg.tc.set(s.tc);
      SWK.forEach((k, i) => { const p = levers[i]; p.rotation.x += ((s.sw[k] ? -0.45 : 0.45) - p.rotation.x) * Math.min(1, dt * 14); });
      h395.rotation.y += (A395(s.cr - 1) - h395.rotation.y) * Math.min(1, dt * 12); h254.rotation.y += (A254(s.ax) - h254.rotation.y) * Math.min(1, dt * 12);
      pbs.forEach((c, i) => { bT[i] = Math.max(0, bT[i] - dt); c.position.z = bT[i] > 0 ? 0.0 : 0.05; }); rbT = Math.max(0, rbT - dt); rbC.position.y = TOP + (rbT > 0 ? 0.04 : 0.12);
      if (!g8(dt)) return;
      const on = s.sw.bat, fl = (s.t * 2.5) % 1 < 0.5, st = [on, on && s.run, on && !(s.run && s.sw.gen), on && s.oil < 0.5 && (s.run || s.crank > 0 || s.lube > 0) || on && s.run && s.oil < 1.2,
        on && s.run && s.sw.cmp && s.gov];
      lamps.forEach((L0, i) => { const v = st[i] ? 1 : 0; if (v !== L0.on) { L0.on = v; L0.m.emissive.copy(v ? C_(L0.c) : C_("#000000")); L0.m.color.copy(C_(v ? L0.c : "#1f2937")); } });
      const ac = !on ? "#000000" : s.epk ? "#ef4444" : s.vt > 0 ? (fl ? "#facc15" : "#000000") : "#e2e8f0"; alsM.emissive.copy(C_(ac)); alsM.color.copy(C_(ac === "#000000" ? "#1f2937" : ac));
      screen(); ui();
    },
    read() {
      const s = S;
      return [["Дизель", s.run ? `${nf(s.rpm, 0)} эрг/мин` : s.crank > 0 ? "эргүүлж байна" : "зогссон"], ["Хүчдэл / гүйдэл", `${nf(s.V, 0)} В / ${nf(s.A, 0)} А`],
        ["Тос / түлшний даралт", `${nf(s.oil, 2)} / ${nf(s.fp, 2)}`, "кгс/см²"], ["ГР / ТМ / УР / ТЦ", `${nf(s.gr, 2)} / ${nf(s.tm, 2)} / ${nf(s.er, 2)} / ${nf(s.tc, 2)}`, "кгс/см²"],
        ["Кран №395 · №254", `${CRN[s.cr]} · ${s.ax}`], ["Нягтрал", s.lk >= 0 ? nf(s.lk, 2) : "хэмжээгүй", s.lk >= 0 ? "кгс/см²/мин" : ""],
        ["Шалгах хуудас", `${nDone()}/12, алдаа ${s.err}`]];
    },
    busy: () => !!(S.run || S.crank > 0 || S.lube > 0 || S.vt > 0),
    snap() {
      const s = S, o = { sd, sw: SWK.reduce((a, k, i) => a | (s.sw[k] << i), 0) };
      for (const k of CBN) o[k] = +(+s[k]).toFixed(5); o.fr = s.fr; return o;
    },
    load(o) {
      if (!o || typeof o !== "object") return; const sd1 = num(o.sd, 1, 4294967295, sd) >>> 0; if (sd1 !== sd) build(sd1);
      const s = S, b = Math.round(num(o.sw, 0, 31, 0)); SWK.forEach((k, i) => { s.sw[k] = (b >> i) & 1; X.setParam(k, !!s.sw[k]); });
      for (const k of CBN) s[k] = num(o[k], CBL[k][0], CBL[k][1], s[k]);
      for (const k of ["cr", "ax", "ts", "done", "err", "gov", "run", "epk", "ap"]) s[k] = Math.round(s[k]);
      s.cr = clamp(s.cr, 1, 6); s.ax = clamp(s.ax, 0, 4); s.fr = oneOf(o.fr, CBFK, ""); X.setParam("cr", s.cr); X.setParam("ax", String(s.ax)); if (s.fr) X.setParam("flt", s.fr); uiK = scK = ""; ui();
    },
  };
  // snap-д орох тоон талбар ба зөвшөөрөгдөх муж (load-д итгэлгүй өгөгдөл гэж үзнэ)
  const CBL = { t: [0, 1e6], cr: [1, 6], ax: [0, 4], rpm: [0, 1200], fp: [0, 6], oil: [0, 6], V: [0, 150], A: [-200, 200], chg: [0, 100], wt: [0, 120], wt0: [0, 60], gr: [0, 11], gov: [0, 1],
    er: [0, 7], tm: [0, 7], zr: [0, 7], tc: [0, 6], run: [0, 1], crank: [0, 3], lube: [0, 10], lubed: [-1e9, 1e6], epk: [0, 1], vt: [0, 7], ts: [0, 4], p0: [0, 7], p1: [0, 7], tL: [0, 600],
    lk: [-1, 10], ap: [0, 1], done: [0, 4095], err: [0, 999], axT: [0, 60], oilT: [0, 60], grR: [0, 20] }, CBN = Object.keys(CBL);
  return I;
};

/* ======================= ctl — хөдөлгөөний удирдлагын төлөвийн автомат, түгжээ, хурд барих автомат (PI) ======================= */
// төлөв: [нэр, нөхцөл, x, y (дэлгэцийн канвас 1024×448), өнгө]
const CS = { stop: ["Зогссон", "v = 0", 135, 92, "#64748b"], emg: ["Яаралтай", "кран VI / товч", 520, 92, "#dc2626"], air: ["Агаарын тоормос", "ТМ буурсан, ТЦ > 0", 885, 150, "#d97706"],
  ready: ["Бэлэн", "реверсор, суллагдсан", 135, 300, "#0d9488"], trac: ["Зүтгэлт", "позиц > 0", 380, 300, "#16a34a"], coast: ["Гүйлт", "позиц 0, v > 0", 630, 300, "#2563eb"],
  db: ["Динамик тоормос", "ДБ > 0", 885, 345, "#7c3aed"] };
const CSK = Object.keys(CS);
const CE = [["stop", "ready"], ["ready", "stop"], ["ready", "trac"], ["trac", "coast"], ["coast", "trac"], ["coast", "db"], ["db", "coast"], ["coast", "air"], ["air", "coast"],
  ["db", "air"], ["trac", "air"], ["air", "stop"], ["coast", "stop"], ["db", "stop"], ["emg", "stop"]];
const RVO = [["0", "0 — салгасан"], ["F", "Урагш"], ["R", "Ухраах"]], RVN = { 0: "0", F: "Урагш", R: "Ухраах" };
const ZAX = T ? new T.Vector3(0, 0, 1) : null;
function putZ(im, i, x, y, z, a) { _q.setFromAxisAngle(ZAX, a); _m4.compose(_v.set(x, y, z), _q, _s.set(1, 1, 1)); im.setMatrixAt(i, _m4); }
// хурдны профайл: 4 хэсгийн зорилтот хурд + эхлэл, төгсгөлийн зогсолт; хурдатгал — зүтгэх шинжийн 80 %, саатуулалт 0.12 м/с² (сургалтын)
function mkProf(seed, N) {
  const r = rng(seed ^ 0x6a09e667), L = Math.round((2800 + r() * 900) / 50) * 50, c1 = L * (0.24 + r() * 0.06), c2 = c1 + L * (0.14 + r() * 0.05), c3 = L * (0.66 + r() * 0.06);
  const pk = (a) => a[Math.floor(r() * a.length) % a.length], sv = [pk([45, 50, 55]), pk([30, 35]), pk([55, 60, 65]), pk([40, 45])], gr = [];
  for (let p = -200; p < L + 600;) { const b = p + 500 + r() * 700; gr.push({ a: p, b, i: Math.round((r() * 2 - 1) * 3) }); p = b; }
  const q = WM.ld.q, m = (LOC.P * 1.12 + N * q * 1.06) * 1e3, n = Math.floor(L / 10) + 1, v = new Float32Array(n), gi = (s) => { for (const z of gr) if (s >= z.a && s < z.b) return z.i; return 0; };
  for (let i = 1; i < n; i++) { const s = i * 10, vp = v[i - 1], vk = vp * 3.6, cap = (s < c1 ? sv[0] : s < c2 ? sv[1] : s < c3 ? sv[2] : sv[3]) / 3.6;
    const a = Math.max(0.01, 0.8 * (tracTgt(15, vk) * 1e3 - (LOC.P * wLoc(vk) + N * q * wWag(vk, q / 4)) * GW - (LOC.P + N * q) * GW * gi(s)) / m); v[i] = Math.min(cap, Math.sqrt(vp * vp + 2 * a * 10)); }
  v[n - 1] = 0; for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] * v[i + 1] + 2 * 0.12 * 10));
  for (let i = 0; i < n; i++) v[i] *= 3.6;
  return { L, gr, v, gi, seg: [[0, c1, sv[0]], [c1, c2, sv[1]], [c2, c3, sv[2]], [c3, L, sv[3]]] };
}
M.ctl = (X) => {
  const P = X.p, g8 = gate(8), C = { pos: 0, cr: 2, ax: 0, db: 0, sand: false, adh: 1, leak: 1, cut: false }, KM = 1 / 6; // 1:60 загвар → 1 м = 1/6 дм
  const cc = {}, C_ = (h) => cc[h] || (cc[h] = X.col(h));
  let sd = 1, pf = null, S = null, ta = 0, scK = "";
  const K0 = () => ({ ph: "ready", t: 0, pos: 0, db: 0, cr: 2, rv: "0", cc: 0, emg: 0, relT: 0, ig: 0, piT: 0, cur: "stop", eA: "", eB: "", tE: -99, bm: "", tB: -99, blk: 0, nTr: 0, ccT: 0,
    tot: 0, inb: 0, still: 0, err: null, t0: -1, t1: -1, pl: -1e9 });
  let K = K0();
  const spd = () => S.v[0] * 3.6, vref = (s) => { const v = pf.v, x = clamp(s / 10, 0, v.length - 1), i = Math.floor(x), j = Math.min(v.length - 1, i + 1); return lerp(v[i], v[j], x - i); };
  const airOn = () => K.cr >= 5 || S.pc[1] > 0.3 || S.pl > 0.3 || S.tm[0] < 4.7;
  // --- 3D: зам, 1:60 галт тэрэг (2 секц + 3 вагон), төлвийн дэлгэц, удирдлагын пульт ---
  const TZ = -0.5, CZ = 3.5, TP = 0.7, cz = CZ - 0.2, lz = CZ + 0.55;
  X.add(noRay(X.box(15.6, 0.1, 1.3, "#7d776d", { r: 0.95 })), 0, 0, TZ);
  for (const z of [TZ - 0.125, TZ + 0.125]) X.add(noRay(X.box(15.6, 0.05, 0.04, "#9ca3af", { m: 0.7, r: 0.35 })), 0, 0.14, z);
  const SPL = 0.26, NSL = 60, slp = imesh(X, boxG(0.07, 0.04, 0.45), own(X, "#5b4636", { r: 0.9 }), NSL, null);
  const PLS = 3.2, NPL = 6, poM = own(X, "#6b5440", { r: 0.9 }), pol = noRay(imesh(X, cylG(0.035, 1.5), poM, NPL, null)), pla = noRay(imesh(X, boxG(0.05, 0.04, 0.4), poM, NPL, null));
  const tr = new T.Group(); X.g.add(tr); const LSZ = 18 * KM, WSZ = WLEN * KM, xs = [6.1 - LSZ / 2, 6.1 - LSZ * 1.5 - 0.05];
  const bodyM = own(X, "#2f6b45", { r: 0.55 }), stripeM = own(X, "#facc15", { r: 0.5 }), frM = own(X, "#374151", { r: 0.6, m: 0.3 });
  const dbM = own(X, "#3f3f46", { r: 0.5, e: "#000000" }), shL = own(X, "#1f2937", { e: "#000000" }), shW = own(X, "#1f2937", { e: "#000000" }), hlM = bas(X, "#475569");
  xs.forEach((x, k) => { const b = mesh(boxG(LSZ, 0.5, 0.5), bodyM); b.position.set(x, 0.3, TZ); tr.add(b); const st = mesh(boxG(LSZ, 0.04, 0.505), stripeM); st.position.set(x, 0.52, TZ); tr.add(st);
    const g = noRay(mesh(boxG(LSZ * 0.4, 0.06, 0.36), dbM)); g.position.set(x - LSZ * 0.15, 0.8, TZ); tr.add(g); const f = mesh(boxG(LSZ, 0.08, 0.52), frM); f.position.set(x, 0.24, TZ); tr.add(f);
    if (!k) { const hl = mesh(new T.CircleGeometry(0.06, 16), hlM); hl.rotation.y = Math.PI / 2; hl.position.set(x + LSZ / 2 + 0.003, 0.68, TZ); tr.add(hl); } });
  const wx = [], wagM = own(X, "#6b3b2a", { r: 0.75 });
  for (let k = 0; k < 3; k++) { const x = xs[1] - LSZ / 2 - 0.05 - WSZ * (k + 0.5) - 0.05 * k, b = mesh(boxG(WSZ - 0.04, 0.42, 0.5), wagM); b.position.set(x, 0.24, TZ); tr.add(b); wx.push(x); }
  const axl = []; xs.forEach((x) => [-1, 1].forEach((sg) => [-0.29, 0, 0.29].forEach((d) => axl.push([x + sg * LSZ * 0.3 + d, 1]))));
  wx.forEach((x) => [-1, 1].forEach((sg) => [-0.12, 0.12].forEach((d) => axl.push([x + sg * WSZ * 0.33 + d, 0]))));
  const whG = new T.CylinderGeometry(0.088, 0.088, 0.32, 8); whG.rotateX(Math.PI / 2);
  const whl = noRay(imesh(X, whG, new T.MeshStandardMaterial({ color: X.col("#4b5563"), roughness: 0.5, metalness: 0.5, flatShading: true }), axl.length, tr));
  const shoe = (list, mt) => { const im = noRay(imesh(X, boxG(0.03, 0.09, 0.56), mt, list.length, tr)); list.forEach((q, i) => put(im, i, q[0] + 0.1, 0.06, TZ)); U(im); };
  shoe(axl.filter((q) => q[1]), shL); shoe(axl.filter((q) => !q[1]), shW);
  X.tag(tr, "Галт тэрэг (1:60): 2 секц илчит тэрэг + вагон — дугуй эргэнэ, тоормосны колодк улайна, ДБ-ийн резистор гэрэлтэнэ");
  X.add(noRay(X.rbox(9.9, 4.5, 0.12, 0.06, "#111827", { r: 0.5 })), 0, 1.25, -2.75); for (const x of [-4.2, 4.2]) X.add(noRay(X.box(0.15, 1.25, 0.15, "#374151", { m: 0.4 })), x, 0, -2.75);
  const scr = X.screen(9.6, 4.2, { px: 1024, bg: "#0b1220" }); scr.mesh.position.set(0, 3.5, -2.68); X.g.add(scr.mesh);
  X.add(noRay(X.rbox(8.6, TP, 1.7, 0.08, "#374151", { r: 0.6 })), 0, 0, CZ);
  const lbl = (s, x) => { const m = X.text(s, { w: 1, size: 44, color: "#f8fafc", bg: "#0f172a" }), im = m.material.map.image; m.scale.setScalar(0.26 * im.width / im.height);
    m.rotation.x = -Math.PI / 2; m.position.set(x, TP + 0.006, lz); X.g.add(m); return noRay(m); };
  const lever = (x, c) => { const pv = new T.Group(); pv.position.set(x, TP, cz); X.g.add(pv); pv.add(X.cyl(0.05, 0.07, 0.6, "#d1d5db", { m: 0.6, r: 0.3 })); const kb = X.sphere(0.11, c);
    kb.position.y = 0.62; pv.add(kb); return pv; };
  const lvR = lever(-3.6, "#111827"); X.tag(lvR, "Реверсор (0 → урагш → ухраах)", () => setRv(K.rv === "0" ? "F" : K.rv === "F" ? "R" : "0")); lbl("РЕВЕРСОР", -3.6);
  const whC = new T.Mesh(new T.TorusGeometry(0.45, 0.06, 8, 28), own(X, "#9ca3af", { m: 0.7, r: 0.3 })); whC.rotation.x = Math.PI / 2; whC.position.set(-2.1, TP + 0.3, cz); X.g.add(whC);
  const spk = mesh(boxG(0.9, 0.04, 0.06), own(X, "#9ca3af", { m: 0.7 })); spk.position.set(-2.1, TP + 0.28, cz); X.g.add(spk); X.add(noRay(X.cyl(0.12, 0.12, 0.3, "#1f2937")), -2.1, TP, cz);
  X.tag(whC, "Хянагч — позиц +1", () => setPos(K.pos + 1)); X.tag(spk, "Хянагч — позиц +1", () => setPos(K.pos + 1)); lbl("ХЯНАГЧ +", -2.1);
  const bM = X.rbox(0.36, 0.12, 0.3, 0.03, "#b91c1c"); X.add(bM, -1.15, TP, cz); X.tag(bM, "Хянагч — позиц −1", () => setPos(K.pos - 1)); lbl("ПОЗ. −", -1.15);
  const lvD = lever(-0.1, "#7c3aed"); X.tag(lvD, "Динамик тоормосны бариул (+2)", () => setDb(K.db >= 10 ? 0 : K.db + 2)); lbl("ДБ", -0.1);
  X.add(noRay(X.cyl(0.5, 0.54, 0.4, "#1f2937", { m: 0.4 })), 1.2, TP, cz - 0.15); const hv = new T.Group(); hv.position.set(1.2, TP + 0.42, cz - 0.15); X.g.add(hv);
  { const a = X.box(0.13, 0.08, 0.75, "#9ca3af", { m: 0.7 }); a.position.z = 0.38; hv.add(a); const kn = X.sphere(0.12, "#111827"); kn.position.set(0, 0.06, 0.75); hv.add(kn); }
  X.tag(hv, "Кран №395 — дараагийн байрлал", () => setCr(K.cr % 6 + 1)); lbl("№395", 1.2);
  X.add(noRay(X.cyl(0.3, 0.34, 0.12, "#111827")), 2.45, TP, cz); const eB = X.cyl(0.26, 0.2, 0.22, "#dc2626", { r: 0.4 }); X.add(eB, 2.45, TP + 0.12, cz);
  X.tag(eB, "Яаралтай тоормос (товч)", () => act("emg")); lbl("ЯАРАЛТАЙ", 2.45);
  const lvC = lever(3.65, "#16a34a"); X.tag(lvC, "Хурд барих автомат — асаах / унтраах", () => setCc(!K.cc)); lbl("АВТОМАТ", 3.65);
  // --- загвар, түгжээ ---
  function build(seed) {
    sd = (seed >>> 0) || 1; const N = clamp(Math.round(num(P.N, 10, 40, 20)), 10, 40); pf = mkProf(sd, N); S = mkTrain(N, "ld"); K = K0(); scK = "";
    X.setParam("pos", 0); X.setParam("db", 0); X.setParam("cr", 2); X.setParam("rv", "0"); X.setParam("cc", false);
    X.chartCfg({ xr: [0, +(pf.L / 1000 + 0.1).toFixed(1)], yr: [0, 80] }); X.plotClear(); X.plotSet(0, Array.from(pf.v, (v, i) => [+(i / 100).toFixed(3), +v.toFixed(1)]).filter((_, i) => i % 3 === 0));
    X.clearRows(); X.result(null);
  }
  function block(cmd, why, k, v0) { K.blk++; K.bm = why; K.tB = ta; X.note("Хориглов: " + why, true); X.row([+K.t.toFixed(1), "ХОРИГ: " + cmd, +spd().toFixed(1), why]); if (k) X.setParam(k, v0);
    X.step(1); return false; }
  function setRv(v) {
    v = oneOf(String(v), ["0", "F", "R"], "0"); if (v === K.rv) return;
    if (spd() > 0.5) return block("реверсор", "Хөдөлж байхад реверсорыг шилжүүлэхгүй — эхлээд бүрэн зогс.", "rv", K.rv);
    if (K.pos > 0 || K.db > 0) return block("реверсор", "Позиц, ДБ 0 биш үед реверсорыг шилжүүлэхгүй (контакторыг ачаалалтай тасална).", "rv", K.rv);
    K.rv = v; if (P.rv !== v) X.setParam("rv", v);
  }
  function setPos(p, auto) {
    p = clamp(Math.round(+p) || 0, 0, 15); if (p === K.pos) return; if (!auto && K.cc) setCc(false, "гараар оролцов");
    if (p > K.pos) {
      if (K.rv === "0") return block("зүтгэлт", "Реверсор 0 байрлалд — зүтгэх хэлхээ угсрагдахгүй.", "pos", K.pos);
      if (K.rv === "R") return block("зүтгэлт", "Энэ даалгаварт ухрах маршрут нээгдээгүй — ухрах зүтгэлт хориотой.", "pos", K.pos);
      if (K.emg) return block("зүтгэлт", "Яаралтай тоормослолтын дараа зогсож, «Сэргээх»-ийг дараад ТМ-ийг цэнэглэ.", "pos", K.pos);
      if (K.db > 0) return block("зүтгэлт", "Динамик тоормос ба зүтгэлт зэрэг хийгдэхгүй — эхлээд ДБ-г 0.", "pos", K.pos);
      if (airOn()) return block("зүтгэлт", "Агаарын тоормос ажиллаж байхад зүтгэлт хориотой — эхлээд бүрэн сулла (ТМ ≥ 4.7, ТЦ ≈ 0).", "pos", K.pos);
    }
    K.pos = p; if (+P.pos !== p) X.setParam("pos", p);
  }
  function setDb(d, auto) {
    d = clamp(Math.round(+d) || 0, 0, 10); if (d === K.db) return; if (!auto && K.cc) setCc(false, "гараар оролцов");
    if (d > 0 && K.pos > 0) return block("динамик тоормос", "Зүтгэлтийн үед динамик тоормос угсрагдахгүй — эхлээд позиц 0.", "db", K.db);
    if (d > 0 && K.rv === "0") return block("динамик тоормос", "Реверсор 0 — ДБ-ийн хэлхээ (мотор → генератор) угсрагдахгүй.", "db", K.db);
    if (d > 0 && K.db === 0 && !auto && spd() < 10) X.note("10 км/ц-аас доош динамик тоормос бараг үйлчлэхгүй — агаарын тоормос хэрэглэ");
    K.db = d; if (+P.db !== d) X.setParam("db", d);
  }
  function setCr(v) {
    v = clamp(Math.round(+v) || 2, 1, 6); if (v === K.cr) return;
    if (K.emg && v !== 6) { if (spd() > 0.3) return block("суллах", "Яаралтай тоормослолтыг зогстол суллахгүй.", "cr", K.cr); K.emg = 0; X.row([+K.t.toFixed(1), "Яаралтайг сэргээв", 0, "кран " + CRN[v]]); }
    if (v === 6) return act("emg");
    K.cr = v; K.relT = v === 1 ? 4 : 0; if (+P.cr !== v) X.setParam("cr", v);
    if (v >= 5) { if (K.cc) setCc(false, "агаарын тоормос"); if (K.pos > 0) { K.pos = 0; X.setParam("pos", 0); X.note("Тоормослоход зүтгэлт автоматаар тасарлаа (түгжээ)"); } }
  }
  function setCc(on, why) {
    on = !!on; if (on === !!K.cc) { if (+P.cc !== +on) X.setParam("cc", on); return; }
    if (on) { if (K.rv !== "F") return block("хурд барих", "Реверсор «Урагш»-д биш — автомат асахгүй.", "cc", false);
      if (K.emg || airOn()) return block("хурд барих", "Тоормос ажиллаж байна — эхлээд сулла.", "cc", false); K.ig = 0; K.piT = 0; }
    else { K.pos = 0; K.db = 0; X.setParam("pos", 0); X.setParam("db", 0); if (why) X.note("Хурд барих автомат салав: " + why + " (позиц, ДБ → 0)"); }
    K.cc = on ? 1 : 0; if (!!P.cc !== on) X.setParam("cc", on);
  }
  function act(k, down) {
    if (k === "up") return setPos(K.pos + 1); if (k === "dn") return setPos(K.pos - 1); if (k === "z0") return setPos(0);
    if (k === "brk") { if (K.emg) return; if (down === false) { if (K.cr === 5) setCr(4); } else setCr(5); return; }
    if (k === "rel") { if (K.emg) return block("суллах", "Яаралтай тоормослолтыг «Сэргээх»-ээр (зогссоны дараа) суллана.", null); return setCr(1); }
    if (k === "emg") { if (!K.emg) X.row([+K.t.toFixed(1), "ЯАРАЛТАЙ ТООРМОС", +spd().toFixed(1), "кран VI / товч"]); K.emg = 1; K.cr = 6; K.relT = 0; X.setParam("cr", 6); K.pos = 0;
      X.setParam("pos", 0); K.db = 0; X.setParam("db", 0); if (K.cc) setCc(false, "яаралтай"); return; }
    if (k === "rst") { if (!K.emg) return X.note("Яаралтай тоормослолт идэвхгүй байна"); if (spd() > 0.3) return block("сэргээх", "Галт тэрэг бүрэн зогсоогүй байна.", null); return setCr(1); }
    if (k === "chk") summary(K.ph === "done");
  }
  const stOf = () => {
    const v = spd(); if (K.emg) return "emg";
    if (v < 0.3) return K.pos > 0 ? "trac" : K.rv !== "0" && !airOn() && K.db === 0 ? "ready" : "stop";
    if (airOn()) return "air"; if (K.db > 0) return "db"; return K.pos > 0 ? "trac" : "coast";
  };
  function pi(h) {
    K.piT += h; if (K.piT < 0.5) return; const dt = K.piT; K.piT = 0;
    const e = (+P.vset || 40) - spd(), kp = num(P.kp, 0, 10, 1.2), ki = num(P.ki, 0, 2, 0.06);
    if (!((K.pos >= 15 && e > 0) || (K.db >= 10 && e < 0))) K.ig = clamp(K.ig + e * dt, -400, 400);
    const u = kp * e + ki * K.ig, tp = u > 0.5 ? clamp(Math.round(u), 1, 15) : 0, td = u < -0.5 ? clamp(Math.round(-u), 1, 10) : 0;
    if (td > 0 && K.pos > 0) return setPos(0, 1); if (tp > 0 && K.db > 0) return setDb(0, 1);
    if (tp !== K.pos) setPos(K.pos + clamp(tp - K.pos, -2, 2), 1); if (td !== K.db) setDb(K.db + clamp(td - K.db, -2, 2), 1);
  }
  function step(h) {
    if (K.relT > 0) { K.relT -= h; if (K.relT <= 0) { K.relT = 0; if (K.cr === 1) { K.cr = 2; X.setParam("cr", 2); } } }
    if (K.cc) { if (airOn() || K.emg) setCc(false, "тоормос"); else pi(h); }
    if (K.pos > 0 && (S.tm[0] < 4.6 || K.cr >= 5)) { K.pos = 0; X.setParam("pos", 0); X.note("ТМ-ийн даралт буурав — зүтгэлт автоматаар тасарлаа"); }
    C.pos = K.rv === "F" ? K.pos : 0; C.cr = K.emg ? 6 : K.cr; C.db = K.rv === "F" ? K.db / 10 : 0; C.cut = K.emg || K.rv !== "F";
    const n = Math.max(1, Math.ceil(h / 0.01)), hh = h / n, s0 = S.s[0];
    for (let i = 0; i < n; i++) trStep(S, C, hh, pf.gi);
    K.t += h; const s = S.s[0], v = spd(), ds = s - s0;
    if (K.ph === "ready" && v > 0.5) { K.ph = "run"; K.t0 = K.t; }
    if (K.ph !== "run") return;
    if (s > 50 && s < pf.L - 100 && ds > 0) { K.tot += ds; if (Math.abs(v - vref(s)) <= 3) K.inb += ds; }
    if (K.cc && v > 3) { K.ccT += h; if (K.ccT > 20) X.step(2); }
    K.still = v < 0.1 ? K.still + h : 0;
    if ((K.still > 2 && s > pf.L - 300) || s > pf.L + 150) { K.ph = "done"; K.t1 = K.t; K.err = s - pf.L; X.row([+K.t.toFixed(1), "Зогсолт", +v.toFixed(1), `алдаа ${nf(K.err, 1)} м`]); X.step(3); summary(true); }
  }
  function summary(final) {
    const cov = K.tot > 0 ? K.inb / K.tot : 0, e = K.err, s1 = Math.round(60 * clamp(cov / 0.9, 0, 1)), s2 = e == null ? 0 : Math.abs(e) <= 10 ? 25 : Math.abs(e) <= 30 ? 12 : 0, s3 = Math.max(0, 15 - 3 * K.blk);
    if (final || K.ph === "done") X.step(4);
    X.result(`<b>Хөдөлгөөний удирдлагын дүгнэлт — ${s1 + s2 + s3}/100</b>${K.ph === "done" ? "" : " (даалгавар дуусаагүй)"}<br>` +
      `${ok(cov >= 0.9)} Профайлыг ±3 км/ц-д гүйцэтгэсэн зам: ${nf(cov * 100, 0)} % (≥ 90 % бүтэн оноо) → ${s1}/60<br>` +
      `${ok(s2 === 25)} Төгсгөлийн зогсолт: ${e == null ? "зогсоогүй" : nf(e, 1) + " м"} (±10 м) → ${s2}/25<br>${ok(K.blk === 0)} Хориглогдсон команд: ${K.blk} → ${s3}/15` +
      (K.ph === "done" ? `<br>Хугацаа ${mmss(K.t1 - K.t0)}; хурд барих автомат ${nf(K.ccT, 0)} с ажилласан.` : ""));
  }
  function draw() {
    const v = spd(), cur = K.cur, eOn = ta - K.tE < 2.5, bOn = ta - K.tB < 3.5;
    const key = [cur, eOn ? K.eA + K.eB : "", bOn ? K.bm : "", Math.round(v), K.pos, K.db, K.cr, K.rv, K.cc, P.vset, Math.round(vref(S.s[0]))].join("|"); if (key === scK) return; scK = key;
    scr.set((c, W, H) => {
      txt(c, "Хөдөлгөөний удирдлагын төлөвийн автомат", 20, 22, { f: F(20, 800), c: "#94a3b8" });
      const nw = 196, nh = 62, has = (a, b) => CE.some((q) => q[0] === a && q[1] === b);
      for (const [a, b] of CE) {
        const A = CS[a], B = CS[b], dx = B[2] - A[2], dy = B[3] - A[3], L0 = Math.hypot(dx, dy), ux = dx / L0, uy = dy / L0, cl = Math.min(nw / 2 / Math.max(1e-6, Math.abs(ux)),
          nh / 2 / Math.max(1e-6, Math.abs(uy))) + 6;
        const o = has(b, a) ? 8 : 0, ox = -uy * o, oy = ux * o, x1 = A[2] + ux * cl + ox, y1 = A[3] + uy * cl + oy, x2 = B[2] - ux * cl + ox, y2 = B[3] - uy * cl + oy;
        const hot = eOn && K.eA === a && K.eB === b, av = a === cur, col = hot ? "#facc15" : av ? "#cbd5e1" : "#334155";
        line(c, x1, y1, x2, y2, col, hot ? 5 : av ? 2.5 : 2); c.fillStyle = col; c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - ux * 13 - uy * 6, y2 - uy * 13 + ux * 6);
          c.lineTo(x2 - ux * 13 + uy * 6, y2 - uy * 13 - ux * 6); c.fill();
      }
      txt(c, "аль ч төлвөөс → Яаралтай", 520, 140, { f: F(15, 700), a: "center", c: "#fca5a5" });
      for (const k of CSK) { const q = CS[k], on = k === cur; c.fillStyle = on ? q[4] : "#1e293b"; rr(c, q[2] - nw / 2, q[3] - nh / 2, nw, nh, 12); c.fill(); c.lineWidth = on ? 4 : 2;
        c.strokeStyle = on ? "#f8fafc" : q[4]; c.stroke();
        txt(c, q[0], q[2], q[3] - 9, { f: F(21, 900), a: "center", c: on ? "#ffffff" : "#e2e8f0" }); txt(c, q[1], q[2], q[3] + 15, { f: F(14, 700), a: "center", c: on ? "#f1f5f9" : "#94a3b8" }); }
      c.fillStyle = "#0f172a"; c.fillRect(0, H - 50, W, 50);
      txt(c, `Реверсор ${RVN[K.rv]} · позиц ${K.pos} · ДБ ${K.db} · кран ${CRN[K.cr]} · v ${nf(v, 1)} км/ц (зорилт ${nf(vref(S.s[0]), 0)}) · автомат ${K.cc ? "v* = " + (+P.vset || 40) : "унтраалттай"}`,
        W / 2, H - 25, { f: F(19, 800), a: "center", c: "#e2e8f0" });
      if (bOn) { c.font = F(20, 900); const t = "ХОРИГ: " + K.bm, w = Math.min(W - 40, c.measureText(t).width + 40); c.fillStyle = "rgba(153,27,27,.95)"; rr(c, W / 2 - w / 2, 40, w, 38, 10); c.fill();
        txt(c, t, W / 2, 59, { f: F(t.length > 80 ? 15 : 20, 900), a: "center", c: "#fee2e2" }); }
    });
  }
  const I = {
    title: "Хөдөлгөөний удирдлага: төлөвийн автомат, түгжээ, хурд барих автомат (PI), хурдны профайл",
    goal: "Галт тэрэгний удирдлагын <b>төлвүүд</b> (зогссон, бэлэн, зүтгэлт, гүйлт, динамик тоормос, агаарын тоормос, яаралтай) ба тэдгээрийн <b>шилжилт</b>, <b>түгжээг</b> диаграммаар судлах; " +
      "<b>хурд барих автоматын</b> (PI) тохиргоог ашиглан өгсөн <b>хурдны профайлыг ±3 км/ц-д</b> гүйцэтгэж, төгсгөлд ±10 м-т зогсох.",
    kit: ["Удирдлагын пульт: реверсор, хянагч (0–15), динамик тоормосны бариул (0–10), кран №395, яаралтай товч, автомат", "Төлвийн диаграммын дэлгэц (идэвхтэй шилжилт гэрэлтэнэ, хориглосон команд тайлбартай)",
      "1:60 загвар: 2 секц илчит тэрэг + вагон (дугуй эргэнэ, колодк улайна, резистор гэрэлтэнэ)", "Физик: зүтгэх шинж, эсэргүүцэл, уклон ±3 ‰, агаарын тоормосны хоцрогдол — «Симулятор»-той ижил"],
    theory: "<p><b>Төлөв ба шилжилт:</b> Зогссон → (реверсор «Урагш», тоормос суллагдсан) → Бэлэн → (позиц &gt; 0) → Зүтгэлт ⇄ Гүйлт ⇄ Динамик тоормос; Гүйлт/ДБ/Зүтгэлт → Агаарын тоормос; " +
      "v = 0 → Зогссон; аль ч төлвөөс кран VI эсвэл товчоор → Яаралтай (зөвхөн зогсоод «Сэргээх»).</p>" +
      "<p><b>Түгжээ</b> (буруу командыг блоклоно): хөдөлж байхад эсвэл ачаалалтай үед реверсор шилжүүлэх; реверсор 0 үед зүтгэлт; ДБ ба зүтгэлт зэрэг; агаарын тоормос ажиллаж байхад зүтгэлт " +
      "(ТМ &lt; 4.6 эсвэл кран V-д зүтгэлт автоматаар тасарна); яаралтай тоормослолтын дараа зогсохоос өмнө суллах. ДБ 10 км/ц-аас доош үр дүнгүй.</p>" +
      "<p><b>Хурд барих автомат (PI):</b> e = v* − v; u = k<sub>p</sub>·e + k<sub>i</sub>·∫e dt; u &gt; 0 → позиц ≈ u, u &lt; 0 → ДБ ≈ −u; хянагч 0.5 с тутам ≤ 2 алхмаар шилжинэ, хязгаарт хүрэхэд " +
      "интеграл зогсоно (anti-windup). " +
      "k<sub>p</sub> их → хурдан боловч хэлбэлзэлтэй; k<sub>i</sub> → уклон дээрх тогтмол алдааг арилгана. Профайл: хурдатгал — зүтгэх шинжийн 80 %, саатуулалт 0.12 м/с² (сургалтын).</p>" +
      "<p>Тайлбар: 2ТЭ116 цувралд реостатын тоормос стандартаар байхгүй — динамик тоормосыг сургалтын загварт нэмсэн.</p>",
    safety: "Түгжээг тойрч гарах (гүүрэн холбоос, реле дарах) хориотой — тэдгээр нь цахилгаан хэлхээ, агаарын тоормостой зөрчилдөх командаас хамгаална. Автомат ажиллаж байсан ч жолооч хурд, дохиог байнга хянана; " +
      "бодит журам, хязгаарыг ашиглалтын заавраар мөрдөнө — энд сургалтын хялбаршуулсан загвар.",
    steps: ["Реверсорыг «Урагш», тоормос суллагдсан → төлөв «Бэлэн»", "Хориглосон командыг туршиж (хөдөлж байхад реверсор, тоормостой зүтгэлт…) диаграмм дээрх тайлбарыг унш",
      "Хурд барих автоматыг асааж v*-г профайлын хэсэг бүрт өөрчил; kp, ki-ийн нөлөөг ажигла", "Профайлыг ±3 км/ц-д гүйцэтгэж, төгсгөлд ±10 м-т зогс", "«Дүгнэлт» — хамрах хувь, зогсолт, түгжээний зөрчил"],
    params: [{ k: "rv", n: "Реверсор", opts: RVO, v: "0" }, { k: "pos", n: "Хянагчийн позиц", min: 0, max: 15, step: 1, v: 0 }, { k: "db", n: "Динамик тоормос", min: 0, max: 10, step: 1, v: 0 },
      { k: "cr", n: "Кран №395 байрлал", opts: CR_OPTS, v: 2 }, { k: "cc", n: "Хурд барих автомат (PI)", bool: true, v: false }, { k: "vset", n: "Автоматын хурд v*", u: "км/ц", min: 10, max: 80, step: 5, v: 40 },
      { k: "kp", n: "PI: k_p (позиц / км/ц)", min: 0.2, max: 4, step: 0.1, v: 1.2 }, { k: "ki", n: "PI: k_i (позиц / км/ц·с)", min: 0, max: 0.4, step: 0.02, v: 0.06 },
      { k: "N", n: "Вагоны тоо (ачаатай)", u: "ш", min: 10, max: 40, step: 5, v: 20 }, { k: "tx", n: "Хугацааны хурдасгал", opts: TX_OPTS, v: 2 }],
    actions: [{ k: "up", n: "Позиц +", icon: "plus", pri: true }, { k: "dn", n: "Позиц −", icon: "minus" }, { k: "z0", n: "Позиц 0", icon: "stop" }, { k: "brk", n: "Тоормослох — V (дарж байх)",
      icon: "drop", hold: true },
      { k: "rel", n: "Суллах — I → II", icon: "arrow" }, { k: "emg", n: "Яаралтай тоормос", icon: "zap" }, { k: "rst", n: "Яаралтайг сэргээх", icon: "reset" }, { k: "chk", n: "Дүгнэлт", icon: "board" }],
    chart: { x: "Зам s, км", y: "Хурд, км/ц", type: "line", series: [{ n: "Зорилтот профайл", c: "#94a3b8" }, { n: "Хурд", c: "#2563eb" }], xr: [0, 4], yr: [0, 80] },
    cols: ["t, с", "Төлөв / команд", "v, км/ц", "Тайлбар"],
    view: { pos: [0, 8.2, 13.4], target: [0, 1.5, -0.4] },
    reset() { build(newSeed()); const v = fitView(X, I.view, 11); X.view(v.pos, v.target); X.note("Реверсорыг «Урагш»-д тавьж эхэл — төлвийн диаграммыг ажигла"); },
    onParam(k, v) {
      if (k === "rv") setRv(v); else if (k === "pos") setPos(v); else if (k === "db") setDb(v); else if (k === "cr") setCr(v); else if (k === "cc") setCc(!!v);
      else if (k === "N") { build(sd); X.note("Бүрэлдэхүүн өөрчлөгдлөө — профайл шинэчлэгдэв, эхнээс"); }
    },
    onAction(k, down) { act(k, down); },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); ta += dt; step(dt * (+P.tx || 1));
      const st = stOf(); if (st !== K.cur) { const a = K.cur; K.eA = a; K.eB = st; K.tE = ta; K.cur = st; K.nTr++; if (st === "ready") X.step(0);
        if (!K.cc || st === "emg" || st === "air" || a === "emg") X.row([+K.t.toFixed(1), `${CS[a][0]} → ${CS[st][0]}`, +spd().toFixed(1), ""]); }
      const s = S.s[0]; if (K.ph !== "ready" && s - K.pl >= 10) { K.pl = s; X.plot(1, +(s / 1000).toFixed(3), +spd().toFixed(1)); }
      const sK = s * KM; for (let i = 0; i < NSL; i++) put(slp, i, -7.7 + i * SPL - pmod(sK, SPL), 0.1, TZ); U(slp);
      for (let i = 0; i < NPL; i++) { const x = -8 + i * PLS - pmod(sK, PLS) + 0.2; put(pol, i, x, 0, TZ - 0.8); put(pla, i, x, 1.38, TZ - 0.8); } U(pol); U(pla);
      const wa = -s / 0.525; axl.forEach((q, i) => putZ(whl, i, q[0], 0.088, TZ, wa)); U(whl);
      if (!g8(dt)) return;
      const fdb = clamp(S.Fdb / 300, 0, 1); dbM.emissive.copy(C_(fdb > 0.05 ? "#f97316" : "#000000")); dbM.emissiveIntensity = 0.3 + fdb;
      shL.emissive.copy(C_(S.pl > 0.3 ? "#ef4444" : "#000000")); shL.emissiveIntensity = clamp(S.pl / 4, 0, 1); shW.emissive.copy(C_(S.pc[1] > 0.3 ? "#ef4444" : "#000000"));
        shW.emissiveIntensity = clamp(S.pc[1] / 4, 0, 1);
      hlM.color.copy(C_(K.rv === "F" ? "#fff7c2" : "#475569"));
      lvR.rotation.x = K.rv === "F" ? -0.5 : K.rv === "R" ? 0.5 : 0; whC.rotation.z = -K.pos * 0.18; spk.rotation.y = -K.pos * 0.18; lvD.rotation.x = -K.db * 0.07; lvC.rotation.x = K.cc ? -0.45 : 0.45;
      hv.rotation.y = (2.5 - (K.cr - 1)) * 0.42; eB.position.y = TP + (K.emg ? 0.05 : 0.12); draw();
    },
    read() {
      const s = S.s[0], v = spd(), cov = K.tot > 0 ? K.inb / K.tot : 0;
      return [["Төлөв", CS[K.cur][0]], ["Хурд / зорилт", `${nf(v, 1)} / ${nf(vref(s), 0)}`, "км/ц"], ["Реверсор · позиц · ДБ", `${RVN[K.rv]} · ${K.pos} · ${K.db}`],
        ["Кран №395 · ТМ · ТЦ вагон", `${CRN[K.cr]} · ${nf(S.tm[0], 2)} · ${nf(S.pc[1], 2)}`, "кгс/см²"], ["Зүтгэх / ДБ хүч", `${nf(S.F, 0)} / ${nf(S.Fdb, 0)}`, "кН"],
        ["Зам / төгсгөл хүртэл", `${grp(s)} / ${grp(pf.L - s)}`, "м"], ["±3 км/ц-д", nf(cov * 100, 0), "%"], ["Хориглогдсон команд", String(K.blk)]];
    },
    busy: () => spd() > 0.05 || K.ph === "run",
    snap() {
      const o = { sd, tr: trSnap(S) }; for (const k of KN) o[k] = typeof K[k] === "number" ? +K[k].toFixed(5) : K[k]; o.err = K.err == null ? null : +K.err.toFixed(3); o.tE = o.tB = -99; return o;
    },
    load(o) {
      if (!o || typeof o !== "object") return; const sd1 = num(o.sd, 1, 4294967295, sd) >>> 0; if (sd1 !== sd || !S) build(sd1);
      trLoad(S, o.tr); const k0 = K0();
      for (const k of KN) { const d = k0[k]; K[k] = typeof d === "number" ? num(o[k], -1e9, 1e9, d) : typeof d === "string" ? String(o[k] ?? d).slice(0, 200) : d; }
      K.ph = oneOf(K.ph, PHS, "ready"); K.rv = oneOf(K.rv, ["0", "F", "R"], "0"); K.cur = oneOf(K.cur, CSK, "stop"); K.eA = oneOf(K.eA, CSK, ""); K.eB = oneOf(K.eB, CSK, "");
      K.pos = clamp(Math.round(K.pos), 0, 15); K.db = clamp(Math.round(K.db), 0, 10); K.cr = clamp(Math.round(K.cr), 1, 6); K.cc = K.cc ? 1 : 0; K.emg = K.emg ? 1 : 0;
      K.err = o.err == null ? null : num(o.err, -1e5, 1e5, 0); K.tE = K.tB = -99; scK = "";
      X.setParam("rv", K.rv); X.setParam("pos", K.pos); X.setParam("db", K.db); X.setParam("cr", K.cr); X.setParam("cc", !!K.cc);
    },
  };
  const KN = Object.keys(K0()).filter((k) => k !== "err");
  return I;
};

L.sim("drv", (X, mode, sub) => (M[mode] || M.sim)(X, sub));
})();
