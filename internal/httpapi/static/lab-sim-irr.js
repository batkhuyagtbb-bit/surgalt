/* surgalt.mn — лабораторийн хөдөлгүүр «irr»: усны нөөц, усжуулалт (их сургуулийн усжуулалт, усны аж ахуйн бакалаврын түвшин).
   balance — Сав газрын усны баланс: сарын «abcd» загвар (Томас 1981) + цасны хуримтлал/хайлалт, Хамоны PET; Туулын горимтой урсац;
             усан сангийн сар бүрийн ажиллагаа (хот, уурхай, усалгаа, экологийн урсац; тэргүүлэх дараалал, хязгаарлалтын дүрэм),
             Рипплийн нийлбэр муруй ба дараалсан оргилын арга, найдвартай байдал/сэргэлт, уур амьсгалын ба хэрэгцээний сценари
   sched   — Усалгааны горим: FAO-56 Пенман–Монтейт ET₀ (өдрийн цаг агаар, 49.5°N), Kc муруй (4 үе, уур амьсгалын засвартай),
             хөрсний TAW/RAW, өдрийн хомсдлын баланс, Ks стресс, усалгааны үйл явдал, жинлэх лизиметр, Ky-аар ургацын бууралт
   drip    — Дуслын шугам: q = k·hˣ (PC / турбулент / ламинар), Дарси–Вейсбах (Блазиус) алхамт тооцоо ба Кристиансений F, налуу,
             үйлдвэрлэлийн CV, бөглөрөл, аяганы хэмжилт → EU (Келлер–Кармели), qvar, CU
   sprk    — Шүршигчийн жигд байдал: даралтаас хамаарсан ганц шүршигчийн радиал тархалт, S×L давхцал (дөрвөлжин/гурвалжин),
             салхины гажилт, Кристиансений CU, DU_lq, CU–зайн муруй; төвийн тэнхлэгт машины хошуу сонголт (ASAE S436, CU_HH)
   quality — Усалгааны усны чанар: EC, Na, Ca, Mg, HCO₃ → SAR, adj SAR (pHc), RSC, ионы баланс, USSL C1–C4/S1–S4 диаграм,
             угаалгын хэрэгцээ LR = ECw/(5ECe − ECw), Маас–Хоффманы ургацын бууралт, улирал дамжсан давсжилт
   net     — Усжуулалтын сүлжээ: магистраль → салбар → гурав дахь эрэмбийн суваг, хаалга (усны доорх нүх), Маннингийн хэвийн гүн,
             Морицын шүүрэл (шороон/доторлогоотой), ээлжилсэн усалгаа, Ec × Ed × Ea, хүргэлтийн тэгш байдал (DPR, толгой–сүүл)
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Кадр бүрд геометр/материал/текстур үүсгэхгүй; канвасыг өөрчлөгдсөн үед л зурна. */
(() => {
"use strict";
const SG = window.SGLab; if (!SG) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, GRAV = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const nf = (v, d = 1) => (Number.isFinite(v) ? (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d).replace("-", "−") : "—");
const sp = (v, d = 0) => { if (!Number.isFinite(v)) return "—"; const s = Math.abs(v).toFixed(d), [i, f] = s.split("."); return (v < 0 && +s !== 0 ? "−" : "") + i.replace(/\B(?=(\d{3})+$)/g, " ") + (f ? "." + f : ""); };
const pc = (v, d = 0) => nf(v * 100, d) + " %";
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv, np) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; if (np) { t.generateMipmaps = false; t.minFilter = T.LinearFilter; } else t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat, vertexColors: !!o.vc });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const mesh = (geo, m) => new T.Mesh(geo, m);
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const MONO = (px, w = 700) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(14); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 3; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function line(c, x1, y1, x2, y2, w, colr, dash) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineWidth = w; c.strokeStyle = colr; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); }
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gss = (R) => { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
// sRGB → шугаман (vertex color, instance color-д)
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const linRGB = (h) => hex2rgb(h).map(lin);
const mixRGB = (a, b, t, out) => { out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t; out[2] = a[2] + (b[2] - a[2]) * t; return out; };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null, _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _p = T ? new T.Vector3() : null, _c = T ? new T.Color() : null;
// seg(mesh, a, b) — суурь y=0, өндөр 1 геометрийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.y = len; m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); }
function shadow(o) { o.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; }
// Өндрийн талбайн гадаргуу: H(x,z) → BufferGeometry (+ хажуу хана), өнгө — vertex color
function heightGeo(W, D, nx, nz, H) {
  const g = new T.PlaneGeometry(W, D, nx, nz); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i)));
  g.computeVertexNormals(); g.setAttribute("color", new T.BufferAttribute(new Float32Array(p.count * 3), 3)); return g;
}
function skirtGeo(W, D, n, H, y0) {
  const pos = [], idx = []; let k = 0;
  const side = (ax, az, bx, bz) => { for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(ax, bx, t), z = lerp(az, bz, t); pos.push(x, y0, z, x, H(x, z), z); }
    for (let i = 0; i < n; i++) { const a = k + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } k += (n + 1) * 2; };
  const w = W / 2, d = D / 2; side(-w, d, w, d); side(w, d, w, -d); side(w, -d, -w, -d); side(-w, -d, -w, d);
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Урсгалын зураастай усны текстур (U-ийн дагуу хөдөлгөнө)
function flowTex(c1 = "#3f8fd2", c2 = "#7cc4f0") {
  const [cv, c] = canvas(128, 32); c.fillStyle = c1; c.fillRect(0, 0, 128, 32);
  for (let i = 0; i < 14; i++) { c.strokeStyle = c2; c.globalAlpha = 0.35 + (i % 3) * 0.15; c.lineWidth = 1.5 + (i % 2); const y = 3 + (i * 7.3) % 27, x = (i * 37) % 128; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 14, y - 2, x + 30, y); c.stroke(); }
  c.globalAlpha = 1; const t = ctex(cv); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
// Тууз (лент) геометр: төв шугам pts [[x,y,z],…], өргөн w; u — уртын дагуу (м-ээр масштабласан)
function ribbonGeo(pts, w, uScale = 1) {
  const pos = [], uv = [], idx = []; let L = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2;
    if (i) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]);
    pos.push(pts[i][0] + nx, pts[i][1], pts[i][2] + nz, pts[i][0] - nx, pts[i][1], pts[i][2] - nz); uv.push(L * uScale, 0, L * uScale, 1);
    if (i) { const k = (i - 1) * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// mergeGeos([[geo, Matrix4], …]) — индексгүй нэгтгэсэн геометр (position, normal)
function mergeGeos(list) {
  let n = 0; const parts = list.map(([g, m]) => { const q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(m); n += q.attributes.position.count; return q; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  parts.forEach((q) => { pos.set(q.attributes.position.array, o * 3); nor.set(q.attributes.normal.array, o * 3); o += q.attributes.position.count; q.dispose(); });
  list.forEach(([g]) => g.dispose());
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("normal", new T.BufferAttribute(nor, 3)); return g;
}
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
const MON = ["1-р сар", "2-р сар", "3-р сар", "4-р сар", "5-р сар", "6-р сар", "7-р сар", "8-р сар", "9-р сар", "10-р сар", "11-р сар", "12-р сар"];
const DM = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const MODES = {};

/* ======================= balance — сав газрын усны баланс, усан сангийн ажиллагаа ======================= */
MODES.balance = (X) => {
  // Туул голын дээд хэсгийн сав газар (Улаанбаатар хүртэл ≈ 6 300 км²): сарын дундаж температур, хур тунадас (сав газрын дундаж)
  const AREA = 6300, NY = 30;
  const TN = [-21, -17, -8, 2, 10, 15, 17.5, 15.5, 9, 0.5, -10, -18.5], PN = [3, 3, 6, 14, 30, 68, 105, 92, 38, 12, 6, 4];
  const EL = [0, 0, 0, 30, 105, 135, 135, 105, 65, 25, 0, 0]; // нуурын ууршилт, мм/сар (11–3-р сард мөсөн бүрхүүлтэй)
  const PRM = { a: 0.985, b: 110, c: 0.35, d: 0.18 }; // abcd загварын параметр (калибровк: Q ≈ 108 мм/жил ≈ 21.6 м³/с)
  const SCN = { base: { n: "Суурь (1991–2020)", dP: 0, dT: 0 }, dry: { n: "Хуурайшил: P −15 %, T +2 °C", dP: -0.15, dT: 2 }, warm: { n: "Дулаарал: T +2.5 °C", dP: 0, dT: 2.5 }, wet: { n: "Чийглэг: P +10 %, T +1 °C", dP: 0.1, dT: 1 } };
  const DEM = { city: 120, mine: 40, irr: 90 }; // млн м³/жил (2030 оны төлөвлөлтийн түвшин)
  const CITYM = [1.06, 1.06, 1.03, 1, 0.97, 0.96, 0.95, 0.95, 0.97, 1, 1.02, 1.05], IRRM = [0, 0, 0, 0.04, 0.17, 0.25, 0.25, 0.2, 0.09, 0, 0, 0];
  const SEC = [["eco", "Экологийн урсац", "#16a34a"], ["city", "Хот (ундны ус)", "#2563eb"], ["mine", "Уул уурхай", "#a16207"], ["irr", "Усалгаа", "#65a30d"]];
  const LAT = 47.9 * Math.PI / 180;
  const dayl = (m) => { const J = [15, 46, 75, 105, 135, 162, 198, 228, 258, 288, 318, 344][m], dl = 0.409 * Math.sin(TAU * J / 365 - 1.39); return 24 / Math.PI * Math.acos(clamp(-Math.tan(LAT) * Math.tan(dl), -1, 1)); };
  const n = NY * 12;
  const mk = () => ({ T: new Float64Array(n), P: new Float64Array(n), ET: new Float64Array(n), PET: new Float64Array(n), Qd: new Float64Array(n), Qb: new Float64Array(n), R: new Float64Array(n), SN: new Float64Array(n), SM: new Float64Array(n), GW: new Float64Array(n) });
  // Сав газрын сарын загвар (дельта-өөрчлөлтийн арга: бүх сценари нэг ижил санамсаргүй цувааг ашиглана → харьцуулах боломжтой)
  function basin(dP, dT, o) {
    const R = rng(1981), { a, b, c, d } = PRM; let S = b * 0.5, Gw = 40, SN = 20, yf = 0;
    for (let y = 0; y < NY; y++) {
      yf = 0.35 * yf + Math.sqrt(1 - 0.35 * 0.35) * gss(R); const fy = Math.exp(0.15 * yf - 0.011);
      for (let m = 0; m < 12; m++) {
        const t = y * 12 + m, Tm = TN[m] + dT + 1.1 * gss(R), P = Math.max(0, PN[m] * (1 + dP) * fy * Math.exp(0.3 * gss(R) - 0.045));
        const rain = P * clamp((Tm + 1) / 4.5, 0, 1); SN += P - rain; const melt = SN * clamp((Tm + 2) / 8, 0, 1) * 0.9; SN -= melt;
        const D = dayl(m) / 12, PET = Tm > -3 ? 13.97 * DM[m] * D * D * 4.95 * Math.exp(0.062 * Tm) / 100 : 0; // Хамон
        const W = S + rain + melt, q = (W + b) / (2 * a), Y = q - Math.sqrt(Math.max(0, q * q - W * b / a)), S1 = Y * Math.exp(-PET / b), ET = Y - S1;
        const ex = W - Y, dd = d * (Tm > -4 ? 1 : 0.2); Gw = (Gw + c * ex) / (1 + dd); // хөлдсөн үед гүний усны тэжээл багасна
        o.T[t] = Tm; o.P[t] = P; o.ET[t] = ET; o.PET[t] = PET; o.Qd[t] = (1 - c) * ex; o.Qb[t] = dd * Gw; o.R[t] = c * ex; o.SN[t] = SN; o.SM[t] = S1; o.GW[t] = Gw; S = S1;
      }
    }
    return o;
  }
  const BASE = basin(0, 0, mk()), QM0 = new Float64Array(12);
  for (let t = 0; t < n; t++) QM0[t % 12] += (BASE.Qd[t] + BASE.Qb[t]) * AREA * 1e-3 / NY; // байгалийн олон жилийн сарын дундаж, млн м³
  const B = mk(), O = { I: new Float64Array(n), E: new Float64Array(n), S: new Float64Array(n), sp: new Float64Array(n), dem: {}, sup: {} };
  SEC.forEach(([k]) => { O.dem[k] = new Float64Array(n); O.sup[k] = new Float64Array(n); });
  const aRes = (V) => 1.1 * Math.max(0, V) ** 0.58; // усан сангийн талбай, км² (V млн м³)
  const st = { i: 0, run: false, acc: 0, rec: 0, met: null, rip: null, bal: null, yw: 0, mi: -1, cmpd: false, gCh: gate(4), chFull: true, chCur: false };

  function demand(t, k, g) { const m = t % 12; return k === "city" ? DEM.city * g * CITYM[m] / 12 : k === "mine" ? DEM.mine * g / 12 : k === "irr" ? DEM.irr * g * IRRM[m] : X.p.eco / 100 * QM0[m]; }
  function operate(K, P = X.p) {
    const g = 1 + P.grow / 100, Sd = 0.1 * K, ord = P.prio === "city" ? ["city", "mine", "irr", "eco"] : ["eco", "city", "mine", "irr"], dT = SCN[P.clim].dT;
    let S = 0.6 * K;
    for (let t = 0; t < n; t++) {
      const m = t % 12, I = (B.Qd[t] + B.Qb[t]) * AREA * 1e-3, E = Math.min(S + I, EL[m] * (1 + 0.04 * dT) * aRes(S) * 1e-3);
      let av = Math.max(0, S + I - E - Sd), used = 0; const hedge = P.hedge && S < 0.4 * K;
      for (const k of ord) { const dm = demand(t, k, g), want = hedge ? dm * (k === "irr" ? 0.5 : k === "mine" ? 0.75 : 1) : dm, s = Math.min(want, av); av -= s; used += s; O.dem[k][t] = dm; O.sup[k][t] = s; }
      let S1 = S + I - E - used, spill = 0; if (S1 > K) { spill = S1 - K; S1 = K; }
      O.I[t] = I; O.E[t] = E; O.S[t] = Math.max(0, S1); O.sp[t] = spill; S = Math.max(0, S1);
    }
    const met = {}; let all = 0, fail = 0, rec = 0, prevF = false, maxDef = 0;
    for (const [k] of SEC) { let ok = 0, nd = 0, vs = 0, vd = 0; for (let t = 0; t < n; t++) { const dm = O.dem[k][t], s = O.sup[k][t] + (k === "eco" ? O.sp[t] : 0); if (dm > 1e-9) { nd++; vd += dm; vs += Math.min(s, dm); if (s >= dm * 0.995) ok++; } } met[k] = { rt: nd ? ok / nd : 1, rv: vd ? vs / vd : 1 }; }
    for (let t = 0; t < n; t++) { let f = false, def = 0; for (const [k] of SEC) { const dm = O.dem[k][t], s = O.sup[k][t] + (k === "eco" ? O.sp[t] : 0); if (dm > 1e-9 && s < dm * 0.995) { f = true; def += dm - s; } } if (!f) all++; else { fail++; maxDef = Math.max(maxDef, def); } if (prevF && !f) rec++; prevF = f; }
    let Sm = 0; for (let t = 0; t < n; t++) Sm += O.S[t];
    met.all = all / n; met.res = fail ? rec / fail : 1; met.maxDef = maxDef; met.Sm = Sm / n / K; met.K = K;
    return met;
  }
  // Рипплийн нийлбэр муруй / дараалсан оргилын арга (ууршилтгүй, хязгаарлалтгүй бүх хэрэгцээ)
  function rippl() {
    const g = 1 + X.p.grow / 100, cI = new Float64Array(n + 1), cD = new Float64Array(n + 1); let K = 0, Km = 0, t1 = 0, t2 = 0, z = 0;
    for (let t = 0; t < n; t++) { const I = (B.Qd[t] + B.Qb[t]) * AREA * 1e-3, D = SEC.reduce((s, [k]) => s + demand(t, k, g), 0);
      cI[t + 1] = cI[t] + I; cD[t + 1] = cD[t] + D; K = Math.max(0, K + D - I); if (K === 0) z = t + 1; if (K > Km) { Km = K; t2 = t + 1; t1 = z; } }
    return { cI, cD, Kr: Km, t1, t2, over: cD[n] >= cI[n] };
  }
  function recompute() {
    const s = SCN[X.p.clim]; basin(s.dP, s.dT, B); st.met = operate(X.p.K); st.rip = rippl();
    const bal = { P: 0, ET: 0, Qd: 0, Qb: 0, R: 0, dS: 0 }; for (let t = 0; t < n; t++) { bal.P += B.P[t]; bal.ET += B.ET[t]; bal.Qd += B.Qd[t]; bal.Qb += B.Qb[t]; bal.R += B.R[t]; }
    for (const k in bal) bal[k] /= NY; bal.dS = bal.P - bal.ET - bal.Qd - bal.Qb; st.bal = bal; st.mi = -1; st.chFull = true;
  }

  /* ---- 3D: сав газрын диорама ---- */
  const TW = 15.2, TD = 6.4, XD = -0.6, Y0 = 0.1;
  const zr = (x) => -0.15 + 0.45 * Math.sin(0.42 * x + 0.9);
  const floorY = (x) => x < XD ? 0.75 + (XD - x) * 0.12 : Math.max(0.47, 0.75 - (x - XD) * 0.2) - (x - XD) * 0.008;
  const PIT = [5.7, -2.05, 1.35, 0.75];
  function H(x, z) {
    const dz = z - zr(x), ad = Math.abs(dz), m = sstep(1.6, 0, x);
    const rough = 0.12 * Math.sin(1.7 * x + 0.4 * z) * Math.sin(1.3 * z - 0.8 * x) + 0.05 * Math.sin(3.1 * x - 2.3 * z);
    const mt = floorY(x) + (dz > 0 ? Math.min(0.85, 0.38 * ad ** 1.35) : Math.min(1.9, 0.45 * ad ** 1.35)) + rough * Math.min(1, ad) + 0.7 * sstep(-0.6, -3.2, z) * Math.min(1, ad / 1.5);
    let pl = 0.47 - 0.008 * (x - XD) + 0.025 * Math.sin(2.1 * x) * Math.sin(1.7 * z) + 0.45 * sstep(-1.2, -3.2, z) * (1 + 0.3 * Math.sin(1.3 * x));
    const e = ((x - PIT[0]) / PIT[2]) ** 2 + ((z - PIT[1]) / PIT[3]) ** 2; if (e < 1) pl -= 0.42 * Math.ceil(4 * (1 - Math.sqrt(e))) / 4;
    return Y0 + lerp(pl, mt, m) - 0.1 * Math.exp(-((dz / 0.2) ** 2));
  }
  X.add(X.rbox(TW + 0.3, Y0, TD + 0.3, 0.04, "#3b2f25", { r: 0.8 }), 0, 0, 0);
  const tg = heightGeo(TW, TD, 152, 64, H), tPos = tg.attributes.position, tCol = tg.attributes.color, NV = tPos.count;
  const baseC = new Float32Array(NV * 3), elev = new Float32Array(NV);
  { const C = { grass: linRGB("#8db35a"), steppe: linRGB("#b5a66a"), forest: linRGB("#3d6b38"), rock: linRGB("#8c7f70"), pit: linRGB("#a8906c"), sand: linRGB("#cdbb8a") }, o = [0, 0, 0];
    for (let i = 0; i < NV; i++) { const x = tPos.getX(i), z = tPos.getZ(i), y = tPos.getY(i), rel = y - Y0 - floorY(x), dz = Math.abs(z - zr(x)); elev[i] = y;
      let c = mixRGB(C.grass, C.steppe, clamp(rel / 0.9, 0, 1), o);
      if (x < 0.8 && rel > 0.5 && rel < 1.6 && Math.sin(2.3 * x + 1.1 * z) + Math.sin(1.7 * z - 0.6 * x) > 0.2) c = mixRGB(c, C.forest, 0.85, o);
      if (rel > 1.55) c = mixRGB(c, C.rock, clamp((rel - 1.55) / 0.4, 0, 1), o);
      if (dz < 0.3) c = mixRGB(c, C.sand, 0.5 * (1 - dz / 0.3), o);
      if (((x - PIT[0]) / PIT[2]) ** 2 + ((z - PIT[1]) / PIT[3]) ** 2 < 1.04) c = C.pit;
      baseC[i * 3] = c[0]; baseC[i * 3 + 1] = c[1]; baseC[i * 3 + 2] = c[2]; } }
  const terr = X.add(mesh(tg, own(X, "#ffffff", { r: 0.92, vc: true })), 0, 0, 0); terr.receiveShadow = true;
  X.tag(terr, "Сав газрын рельеф: уулын хөндий (ой, хад), тал газар, голын хөндий");
  X.add(mesh(skirtGeo(TW, TD, 80, H, Y0), own(X, "#7a5c3e", { r: 0.95, side: true })), 0, 0, 0);
  const SNOW = linRGB("#f4f7fb"); let eMin = 1e9, eMax = -1e9; for (let i = 0; i < NV; i++) { eMin = Math.min(eMin, elev[i]); eMax = Math.max(eMax, elev[i]); }
  function paintSnow(snow) { // цасан бүрхүүл: хайлах үед цасны шугам дээшилнэ
    const hs = eMax - (eMax - eMin) * 0.62 * clamp(snow / 40, 0, 1), o = [0, 0, 0];
    for (let i = 0; i < NV; i++) { const b = [baseC[i * 3], baseC[i * 3 + 1], baseC[i * 3 + 2]], f = snow > 1 ? clamp((elev[i] - hs) / 0.35 + 0.15 * Math.sin(i * 1.7), 0, 1) : 0; mixRGB(b, SNOW, f, o); tCol.setXYZ(i, o[0], o[1], o[2]); }
    tCol.needsUpdate = true;
  }
  // гол (тууз), урсгалын текстур
  const ftex = flowTex(), rPts = [];
  for (let x = -TW / 2 + 0.05; x <= TW / 2 - 0.05; x += 0.1) { const z = zr(x); rPts.push([x, H(x, z) + 0.025, z]); }
  const rivM = own(X, "#5aa6dc", { r: 0.15, m: 0.1, map: ftex, op: 0.92 }); const river = X.add(mesh(ribbonGeo(rPts, 0.24, 0.8), rivM), 0, 0, 0); river.renderOrder = 1;
  X.tag(river, "Туул гол — байгалийн урсац, доод хэсэгт экологийн урсац");
  // усан сан (усны түвшин — эзлэхүүний муруйгаар)
  const resM = own(X, "#2f7fbf", { r: 0.08, m: 0.2, op: 0.86 }), resW = X.add(mesh(new T.PlaneGeometry(5.8, 5.4).rotateX(-Math.PI / 2), resM), XD - 2.95, 1, -0.2); resW.renderOrder = 1;
  X.tag(resW, "Усан сан — түвшин нь эзлэхүүнээс (V ∝ h^2.5)");
  const fD = floorY(XD) + Y0, crest = fD + 0.78;
  { const s = new T.Shape(), ft = floorY(XD + 0.85) + Y0 - 0.06, yb = fD - 0.3;
    s.moveTo(XD - 0.12, yb); s.lineTo(XD - 0.12, crest); s.lineTo(XD + 0.12, crest); s.lineTo(XD + 0.12, crest - 0.12); s.lineTo(XD + 0.85, ft); s.lineTo(XD + 0.85, yb); s.closePath();
    const dg = new T.ExtrudeGeometry(s, { depth: 5.2, bevelEnabled: false }); dg.translate(0, 0, zr(XD) - 2.6);
    const dam = X.add(mesh(dg, own(X, "#c4c0b6", { r: 0.75 })), 0, 0, 0); X.tag(dam, "Бетон гравитацийн далан, ус хаялгатай; ашигтай багтаамж K, үхмэл эзлэхүүн 0.1K");
    const sw = X.add(X.box(0.9, 0.05, 0.5, "#e2e8f0", { r: 0.5 }), XD + 0.4, 0, zr(XD) - 1.3); sw.position.y = crest - 0.45; sw.rotation.z = -0.95; // ус хаялгын хоолой
    X.add(X.box(0.35, 0.22, 0.4, "#94a3b8", { r: 0.5 }), XD + 1.05, H(XD + 1.05, zr(XD) + 0.55) - 0.03, zr(XD) + 0.55); } // гаргах байгууламж
  const spillM = own(X, "#dbeafe", { op: 0, r: 0.2 }), spillW = X.add(X.box(0.9, 0.02, 0.36, spillM), XD + 0.42, crest - 0.42, zr(XD) - 1.3); spillW.rotation.z = -0.95; spillW.renderOrder = 2;
  // хот: блок барилгууд (instanced) + гэр хороолол
  const R0 = rng(7), bld = [];
  for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { const x = 4.25 + i * 0.34 + (R0() - 0.5) * 0.06, z = 0.72 + j * 0.33; if (R0() < 0.18 || (x > 6.5 && z > 1.9)) continue; const dc = Math.hypot(x - 5.4, z - 1.3); bld.push([x, z, 0.18 + R0() * 0.08, 0.12 + Math.max(0, 0.75 - dc * 0.35) * (0.5 + R0()), 0.16 + R0() * 0.08]); }
  const bm = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), own(X, "#ffffff", { r: 0.7 }), bld.length);
  bld.forEach(([x, z, w, h, d], i) => { _m4.compose(_p.set(x, H(x, z) - 0.03, z), _q.identity(), _s.set(w, h + 0.03, d)); bm.setMatrixAt(i, _m4); bm.setColorAt(i, _c.setRGB(...linRGB(["#e2e8f0", "#cbd5e1", "#f1f5f9", "#d6d3d1", "#bfdbfe"][i % 5]))); });
  bm.castShadow = true; X.add(bm, 0, 0, 0); X.tag(bm, "Улаанбаатар хот — ундны ус хангамж");
  const gers = []; for (let i = 0; i < 22; i++) { const x = 6.55 + (i % 6) * 0.13 + (R0() - 0.5) * 0.05, z = 2.0 + Math.floor(i / 6) * 0.22 + (R0() - 0.5) * 0.05; gers.push([x, z]); }
  const gm = new T.InstancedMesh(new T.CylinderGeometry(0.035, 0.05, 0.05, 10).translate(0, 0.025, 0), own(X, "#f8fafc", { r: 0.8 }), gers.length);
  gers.forEach(([x, z], i) => { _m4.makeTranslation(x, H(x, z) - 0.005, z); gm.setMatrixAt(i, _m4); }); X.add(gm, 0, 0, 0);
  // уурхай: дэнжит ил уурхай + баяжуулах фабрик
  X.add(X.box(0.7, 0.32, 0.45, "#9ca3af", { r: 0.6 }), 7.0, H(7.0, -1.0) - 0.03, -1.0); X.add(X.cyl(0.05, 0.05, 0.55, "#6b7280"), 7.2, H(7.2, -0.85), -0.85);
  const tail = X.add(mesh(new T.CircleGeometry(0.42, 24).rotateX(-Math.PI / 2), own(X, "#8f9ea8", { r: 0.3 })), 6.9, H(6.9, -2.55) + 0.02, -2.55); X.tag(tail, "Хаягдлын сан");
  // усалгаат талбай: төвийн тэнхлэгт 4 тойрог
  const FLD = [[2.2, 1.45], [3.35, 1.45], [2.2, 2.55], [3.35, 2.55]], fldM = own(X, "#5f9e2f", { r: 0.9 });
  FLD.forEach(([x, z]) => { const c = X.add(mesh(new T.CircleGeometry(0.5, 32).rotateX(-Math.PI / 2), fldM), x, H(x, z) + 0.012, z); X.tag(c, "Усалгаат талбай (төвийн тэнхлэгт машин)");
    const arm = X.add(X.box(0.5, 0.012, 0.012, "#e5e7eb", { m: 0.5 }), x + 0.25, H(x, z) + 0.06, z); arm.rotation.y = (x + z) * 2; arm.position.set(x + Math.cos(-(x + z) * 2) * 0.25, H(x, z) + 0.06, z + Math.sin(-(x + z) * 2) * 0.25);
    X.add(X.cyl(0.012, 0.012, 0.06, "#94a3b8"), x, H(x, z) + 0.005, z); });
  // хоолой, суваг
  const route = (pts, r, c) => X.add(X.tube(pts.map(([x, z]) => [x, H(x, z) + r + 0.01, z]), r, c, { seg: 80 }), 0, 0, 0);
  route([[XD + 1.15, zr(XD) + 0.6], [1.3, 0.62], [2.8, 0.66], [4.1, 0.72]], 0.03, "#64748b");
  route([[XD + 1.0, zr(XD) + 0.4], [1.4, 0.88], [2.75, 0.9], [3.9, 0.92]], 0.022, "#3b82c4");
  route([[4.0, zr(4.0) - 0.2], [4.6, -0.8], [5.0, -1.32]], 0.022, "#64748b");
  // үүл, бороо/цас
  const cloudM = own(X, "#e5e7eb", { r: 1, op: 0 }), clouds = new T.Group(); X.add(clouds, 0, 0, 0);
  [[-5.6, 4.9, -1.4, 1.2], [-4.4, 5.1, -0.6, 1.0], [-3.2, 4.95, -1.6, 1.1], [-2.0, 5.15, -0.9, 0.8]].forEach(([x, y, z, s]) => { const c = mesh(new T.SphereGeometry(s * 0.7, 14, 10), cloudM); c.scale.set(1.4, 0.45, 0.9); c.position.set(x, y, z); clouds.add(c); });
  const NR = 160, RZ = rng(11), drops = [], rainM = own(X, "#9cc8ef", { op: 0.7, r: 0.2 }), rain = new T.InstancedMesh(new T.CylinderGeometry(0.008, 0.008, 0.22, 4), rainM, NR);
  for (let i = 0; i < NR; i++) { const x = -6.8 + RZ() * 5.4, z = -2.6 + RZ() * 2.4; drops.push({ x, z, g: H(x, z), y: 4.6 - RZ() * 3, v: 0 }); }
  rain.frustumCulled = false; X.add(rain, 0, 0, 0);
  let rainK = 0, snowy = false;
  function placeRain(dt) {
    for (let i = 0; i < NR; i++) { const d = drops[i], on = i < NR * rainK;
      if (on) { d.y -= (snowy ? 0.9 : 6) * dt; if (d.y < d.g) d.y = 4.6; _m4.compose(_p.set(d.x + (snowy ? 0.05 * Math.sin(d.y * 3 + i) : 0), d.y, d.z), _q.identity(), _s.set(snowy ? 2.5 : 1, snowy ? 0.12 : 1, snowy ? 2.5 : 1)); }
      else _m4.makeScale(0, 0, 0);
      rain.setMatrixAt(i, _m4); }
    rain.instanceMatrix.needsUpdate = true;
  }
  // шошго
  const lbV = X.label("", [XD - 2.6, crest + 0.9, zr(XD - 2.6)], { cls: "big" }), lbC = X.label("Улаанбаатар", [5.3, 1.75, 1.5]), lbM = X.label("Уурхай", [5.6, 1.1, -2.0]);
  const lbI = X.label("Усалгаа", [2.75, 0.95, 3.05]), lbE = X.label("", [7.2, 0.95, zr(7.2)], { cls: "hot" });

  /* ---- харагдац ---- */
  const curI = () => Math.min(st.i, n - 1);
  function showMonth(force) {
    const t = curI(); if (t === st.mi && !force) return; st.mi = t;
    const K = X.p.K, V = O.S[t], m = t % 12;
    paintSnow(B.SN[t]);
    const P = B.P[t]; snowy = B.T[t] < -1; rainK = clamp((P - 4) / 90, 0, 1) * (snowy ? 0.6 : 1); cloudM.opacity = clamp(0.25 + P / 110, 0, 0.92) * (P > 3 ? 1 : 0); clouds.visible = P > 3;
    const down = O.sup.eco[t] + O.sp[t], qd = down * 1e6 / (DM[m] * 86400), ice = B.T[t] < -6;
    rivM.color.copy(X.col(ice ? "#dbeafe" : qd > 15 ? "#4f9ad6" : "#7cb8e0")); rivM.opacity = ice ? 0.95 : clamp(0.45 + qd / 30, 0.45, 0.95);
    spillM.opacity = O.sp[t] > 0.5 ? 0.85 : 0;
    const irr = O.dem.irr[t] > 1e-6 ? O.sup.irr[t] / O.dem.irr[t] : 1;
    fldM.color.copy(X.col(m < 4 || m > 9 ? "#a8956a" : irr > 0.95 ? "#4f9a2a" : irr > 0.6 ? "#8aa63a" : "#b6a14d"));
    setL(lbV, `V = ${sp(V)} млн м³ · ${pc(V / K)}`);
    const ecoOk = down >= O.dem.eco[t] * 0.995; setL(lbE, `Доод урсац ${nf(qd, 1)} м³/с ${ecoOk ? "✓" : "✗ эко"}`);
    setL(lbC, `Улаанбаатар ${O.sup.city[t] >= O.dem.city[t] * 0.995 ? "✓" : "✗ " + pc(O.sup.city[t] / O.dem.city[t])}`);
    setL(lbM, `Уурхай ${O.sup.mine[t] >= O.dem.mine[t] * 0.995 ? "✓" : "✗ " + pc(O.sup.mine[t] / O.dem.mine[t])}`);
    setL(lbI, O.dem.irr[t] > 1e-6 ? `Усалгаа ${irr >= 0.995 ? "✓" : "✗ " + pc(irr)}` : "Усалгаа — улирлын бус");
    st.chCur = true;
  }
  const levelOf = (V, K) => fD + 0.06 + 0.62 * clamp(V / K, 0, 1) ** 0.4;

  /* ---- график ---- */
  const CH = {
    flow: { x: "он", y: "урсац, м³/с", type: "line", series: [{ n: "Орох урсац", c: "#2563eb" }, { n: "Нийт хэрэгцээ", c: "#e11d48" }, { n: "Доод урсац", c: "#16a34a" }] },
    stor: { x: "он", y: "эзлэхүүн V, млн м³", type: "line", series: [{ n: "V", c: "#2563eb" }] },
    mass: { x: "он", y: "нийлбэр эзлэхүүн, млн м³", type: "line", series: [{ n: "Σ орох урсац", c: "#2563eb" }, { n: "Σ хэрэгцээ (оргилоос)", c: "#e11d48" }, { n: "− K шаардлагатай", c: "#f59e0b" }] },
    bal: { x: "", y: "мм/жил (сав газрын дундаж)", type: "line", series: [{ n: "" }] },
    rel: { x: "", y: "найдвартай байдал, % (сараар)", type: "line", series: [{ n: "" }] },
    mon: { x: "сар", y: "млн м³/сар (олон жилийн дундаж)", type: "both", series: [{ n: "Орох урсац", c: "#2563eb" }, { n: "Хэрэгцээ", c: "#e11d48" }, { n: "Ууршилт", c: "#f59e0b" }] },
  };
  function drawChart() {
    const v = X.p.chart, t = curI(), K = X.p.K, cur = { x: (t + 0.5) / 12, c: "#0f172a", n: MON[t % 12] };
    if (v === "bal") { const b = st.bal; X.chartCfg(Object.assign({}, CH.bal, { lines: [] })); X.bars([["P", b.P, "#2563eb"], ["ET", b.ET, "#f59e0b"], ["Гадарг.", b.Qd, "#0891b2"], ["Суурь", b.Qb, "#7c3aed"], ["Нөхөгд.", b.R, "#65a30d"], ["ΔS", b.dS, "#94a3b8"]]); return; }
    if (v === "rel") { const M = st.met; X.chartCfg(Object.assign({}, CH.rel, { yr: [0, 100], lines: [{ y: 95, n: "хот ≥ 95 %", c: "#2563eb" }, { y: 80, n: "усалгаа ≥ 80 %", c: "#65a30d" }] })); X.bars(SEC.map(([k, nm, c]) => [nm.split(" ")[0], M[k].rt * 100, c]).concat([["Бүгд", M.all * 100, "#0f172a"]])); return; }
    X.chartCfg(Object.assign({}, CH[v], { lines: [] })); X.plotClear();
    if (v === "flow") { const a = [], b = [], c = [], g = 1 + X.p.grow / 100;
      for (let i = 0; i < n; i++) { const s = DM[i % 12] * 86400 / 1e6, x = (i + 0.5) / 12; a.push([x, O.I[i] / s]); b.push([x, SEC.reduce((q, [k]) => q + demand(i, k, g), 0) / s]); c.push([x, (O.sup.eco[i] + O.sp[i]) / s]); }
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c); X.chartCfg({ lines: [cur] }); }
    else if (v === "stor") { const a = []; for (let i = 0; i < n; i++) a.push([(i + 1) / 12, O.S[i]]); X.plotSet(0, a); X.chartCfg({ yr: [0, K * 1.05], lines: [{ y: K, n: "K", c: "#2563eb" }, { y: 0.1 * K, n: "үхмэл эзлэхүүн", c: "#64748b" }, { y: 0.4 * K, n: "хязгаарлалт 40 %", c: "#f59e0b" }, cur] }); }
    else if (v === "mass") { const R = st.rip, a = [], b = [], c = [];
      for (let i = 0; i <= n; i += 2) a.push([i / 12, R.cI[i]]);
      if (R.Kr > 0) { const i0 = Math.max(0, R.t1 - 6), i1 = Math.min(n, R.t2 + 6); for (let i = i0; i <= i1; i++) { const y = R.cI[R.t1] + R.cD[i] - R.cD[R.t1]; b.push([i / 12, y]); c.push([i / 12, y - R.Kr]); } }
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c); X.chartCfg({ lines: R.Kr > 0 ? [{ x: R.t1 / 12, n: "оргил", c: "#94a3b8" }, { x: R.t2 / 12, n: "хотгор", c: "#94a3b8" }] : [] }); }
    else if (v === "mon") { const a = [], b = [], c = [], g = 1 + X.p.grow / 100;
      for (let m = 0; m < 12; m++) { let I = 0, D = 0, E = 0; for (let y = 0; y < NY; y++) { const i = y * 12 + m; I += O.I[i]; E += O.E[i]; D += SEC.reduce((q, [k]) => q + demand(i, k, g), 0); } a.push([m + 1, I / NY]); b.push([m + 1, D / NY]); c.push([m + 1, E / NY]); }
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c); X.chartCfg({ xr: [1, 12] }); }
  }
  function cursorOnly() { const v = X.p.chart; if (v !== "flow" && v !== "stor") return false; const t = curI(), cur = { x: (t + 0.5) / 12, c: "#0f172a", n: MON[t % 12] }, K = X.p.K;
    X.chartCfg({ lines: v === "flow" ? [cur] : [{ y: K, n: "K", c: "#2563eb" }, { y: 0.1 * K, n: "үхмэл эзлэхүүн", c: "#64748b" }, { y: 0.4 * K, n: "хязгаарлалт 40 %", c: "#f59e0b" }, cur] }); return true; }

  function summary(M, R) {
    const kr = R.over ? "∞ (хэрэгцээ ≥ урсац)" : sp(R.Kr);
    return `${SCN[X.p.clim].n}, K = ${sp(X.p.K)} млн м³, хэрэгцээний өсөлт ${X.p.grow} %, эко урсац ${X.p.eco} %: найдвартай байдал — хот <b>${pc(M.city.rt)}</b>, уурхай ${pc(M.mine.rt)}, усалгаа <b>${pc(M.irr.rt)}</b>, эко ${pc(M.eco.rt)}; бүх хэрэгцээ хангагдсан сар ${pc(M.all)}, сэргэлт ${pc(M.res)}. Рипплийн аргаар шаардлагатай ашигтай багтаамж <b>${kr} млн м³</b>.`;
  }
  function rowOf(name, M, R) { return [name, sp(X.p.K), X.p.grow + " %", X.p.eco + " %", nf(mean(O.I) * 12, 0), R.over ? "∞" : sp(R.Kr), pc(M.city.rt), pc(M.mine.rt), pc(M.irr.rt), pc(M.eco.rt), pc(M.all)]; }
  const mean = (a) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s / a.length; };
  function optimise() { // найдвартай байдлын зорилтыг хангах хамгийн бага K (хоёр хуваах арга)
    const ok = (K) => { const M = operate(K); return M.city.rt >= 0.95 && M.mine.rt >= 0.9 && M.irr.rt >= 0.8 && M.eco.rt >= 0.9; };
    let lo = 10, hi = 2000, res;
    if (!ok(hi)) res = null; else { for (let k = 0; k < 22; k++) { const mid = (lo + hi) / 2; if (ok(mid)) hi = mid; else lo = mid; } res = Math.ceil(hi / 10) * 10; }
    st.met = operate(X.p.K); return res;
  }

  return {
    title: "Сав газрын усны баланс ба усан сангийн ажиллагаа — Рипплийн муруй, найдвартай байдал",
    goal: "Туул голын дээд хэсгийн (≈ 6 300 км²) сав газрын <b>усны балансыг</b> (P = ET + Q + ΔS, гүний усны нөхөгдөл R) сарын загвараар тооцож, 30 жилийн урсацын цуваан дээр <b>усан сангийн ажиллагааг</b> (хот, уурхай, усалгаа, экологийн урсац) загварчлах; <b>Рипплийн нийлбэр муруйгаар</b> шаардлагатай багтаамжийг тодорхойлж, салбар бүрийн <b>найдвартай байдлыг</b> уур амьсгалын өөрчлөлт ба хэрэгцээний өсөлтийн сценаритай харьцуулах.",
    kit: ["Сав газрын диорама (уул, ой, хөндий, тал, гол)", "Бетон гравитацийн далан, ус хаялга, гаргах байгууламж", "Хур тунадас, агаарын температурын сарын цуваа (30 жил)", "Усны хэрэглэгчид: Улаанбаатар хот, уул уурхай, 4 төвийн тэнхлэгт усалгаат талбай", "Сарын усны балансын «abcd» загвар (Томас, 1981) + цасны блок", "Усан сангийн тооцооны загвар (дараалсан оргилын арга)"],
    theory: `<p><b>Усны баланс:</b> P = ET + Q + ΔS, энд Q = Q<sub>гадарга</sub> + Q<sub>суурь</sub>; ΔS — хөрсний чийг, цас, гүний усны нөөцийн өөрчлөлт. Олон жилийн дунджаар ΔS ≈ 0.</p>
<p><b>«abcd» загвар:</b> W = S<sub>t−1</sub> + P<sub>бороо</sub> + M<sub>хайлалт</sub>; Y = (W+b)/(2a) − √[((W+b)/(2a))² − W·b/a]; S<sub>t</sub> = Y·e<sup>−PET/b</sup>; ET = Y − S<sub>t</sub>; нөхөгдөл R = c(W−Y); G<sub>t</sub> = (G<sub>t−1</sub> + R)/(1+d); Q = (1−c)(W−Y) + d·G<sub>t</sub>. Энд a = 0.985, b = 110 мм, c = 0.35, d = 0.18 (хөлдсөн үед d×0.2). Цас: T &lt; −1 °C үед хуримтлагдаж, T &gt; −2 °C-ээс хайлна. PET (Хамон) = 13.97·N·D²·W<sub>t</sub>, W<sub>t</sub> = 4.95·e<sup>0.062T</sup>/100.</p>
<p><b>Усан сангийн тэгшитгэл:</b> V<sub>t+1</sub> = V<sub>t</sub> + I<sub>t</sub> − E<sub>t</sub> − ΣR<sub>t</sub> − Sp<sub>t</sub>, 0.1K ≤ V ≤ K; ууршилт E = e<sub>нуур</sub>·A(V), A = 1.1·V<sup>0.58</sup> км².</p>
<p><b>Рипплийн арга (дараалсан оргил):</b> K<sub>t</sub> = max(0, K<sub>t−1</sub> + D<sub>t</sub> − I<sub>t</sub>), K<sub>шаардл</sub> = max K<sub>t</sub>. Нийлбэр муруй дээр оргилоос татсан хэрэгцээний муруй ба түүнтэй «параллель» хотгорт шүргэх муруйн босоо зай = K.</p>
<p><b>Найдвартай байдал</b> (Хашимото, 1982): R<sub>t</sub> = хангагдсан сар / нийт сар; сэргэлт = доголдлоос гарсан тоо / доголдолтой сар. Ердийн зорилт: ундны ус ≥ 95 %, үйлдвэр ≥ 90 %, усалгаа ≥ 75–80 %.</p>
<p><b>Экологийн урсац</b> — олон жилийн сарын дундаж байгалийн урсацын тогтоосон хувь (Теннантын аргын санаа).</p>
<p><b>Хэрэгцээ</b> (2030 оны төлөвлөлтийн түвшин): хот 120, уул уурхай 40, усалгаа 90 млн м³/жил (усалгаа 4–9-р сард). Байгалийн дундаж урсац ≈ 680 млн м³/жил (≈ 21.6 м³/с), үүний ≈ 70 % нь 6–8-р сард, өвлийн сар бүр ≈ 1 % — <b>улирлын тохируулга</b> зайлшгүй.</p>`,
    safety: "Загварын үр дүн нь сургалтын зориулалттай: бодит төсөлд урсацын олон жилийн хэмжилт (Улаанбаатар харуул), ус ашиглалтын тэнцлийн норм, Усны тухай хуулийн экологийн урсацын шаардлага, далангийн аюулгүй байдлын үнэлгээг заавал ашиглана. Үерийн ус хаялгын хүчин чадлыг тусад нь (PMF) тооцно.",
    steps: ["«Усны баланс» графикаар сав газрын жилийн P, ET, урсац, нөхөгдөл, ΔS-ийг шалгах", "Усан сангийн ажиллагааг сар сараар гүйлгэж (▶), эзлэхүүн, хангалтыг ажиглах", "«Рипплийн муруй» графикаар шаардлагатай багтаамжийг тодорхойлох", "K-г өөрчилж эсвэл «K-г тааруулах» товчоор найдвартай байдлын зорилтыг хангах хамгийн бага багтаамжийг олох", "Уур амьсгалын сценари, хэрэгцээний өсөлтийг харьцуулж хүснэгтэд бүртгэх", "Хязгаарлалтын дүрэм, тэргүүлэх дарааллын нөлөөг үнэлж дүгнэлт гаргах"],
    params: [
      { k: "K", n: "Усан сангийн ашигтай багтаамж K", u: "млн м³", min: 20, max: 1200, step: 10, v: 250 },
      { k: "clim", n: "Уур амьсгалын сценари", opts: Object.keys(SCN).map((k) => [k, SCN[k].n]), v: "base" },
      { k: "grow", n: "Хэрэгцээний өсөлт (хот, уурхай, усалгаа)", u: "%", min: 0, max: 120, step: 5, v: 0 },
      { k: "eco", n: "Экологийн урсац (сарын дундаж урсацын)", u: "%", min: 0, max: 40, step: 5, v: 20 },
      { k: "prio", n: "Тэргүүлэх дараалал", opts: [["eco", "Экологи → хот → уурхай → усалгаа"], ["city", "Хот → уурхай → усалгаа → экологи"]], v: "eco" },
      { k: "hedge", n: "Хязгаарлалтын дүрэм (V < 40 %: усалгаа ×0.5, уурхай ×0.75)", bool: true, v: false },
      { k: "chart", n: "График", opts: [["stor", "Усан сангийн эзлэхүүн"], ["flow", "Орох урсац ба хэрэгцээ (сар бүр)"], ["mass", "Рипплийн нийлбэр муруй"], ["mon", "Сарын дундаж горим"], ["bal", "Сав газрын усны баланс"], ["rel", "Салбарын найдвартай байдал"]], v: "stor" },
    ],
    actions: [{ k: "run", n: "Сар сараар гүйлгэх", icon: "play", pri: true }, { k: "step", n: "Нэг сар", icon: "plus" }, { k: "opt", n: "K-г тааруулах", icon: "zap" }, { k: "cmp", n: "Сценари харьцуулах", icon: "shuffle" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: CH.stor,
    cols: ["Сценари", "K, млн м³", "Өсөлт", "Эко", "Ī, млн м³/жил", "K шаардл. (Риппл)", "Хот", "Уурхай", "Усалгаа", "Эко", "Бүгд"],
    view: { pos: [0.3, 10.8, 17.2], target: [0.2, 0.9, 0.2] },
    reset() { st.i = 0; st.run = false; st.acc = 0; recompute(); const t = curI(); st.yw = levelOf(O.S[t], X.p.K); resW.position.y = st.yw; showMonth(true); drawChart(); X.act("run", { n: "Сар сараар гүйлгэх", icon: "play", on: false }); X.result(null); },
    onParam(k) {
      if (k === "chart") { st.chFull = true; if (X.p.chart === "bal") X.step(0); if (X.p.chart === "mass") X.step(2); return; }
      recompute(); showMonth(true);
      if (k === "K") X.step(3); if (k === "clim" || k === "grow") X.step(4); if (k === "hedge" || k === "prio") X.step(5);
    },
    onAction(k) {
      if (k === "run") { if (st.i >= n - 1) { st.i = 0; st.mi = -1; } st.run = !st.run; X.act("run", { n: st.run ? "Түр зогсоох" : "Сар сараар гүйлгэх", icon: st.run ? "pause" : "play", on: st.run }); X.step(1); }
      else if (k === "step") { st.run = false; X.act("run", { n: "Сар сараар гүйлгэх", icon: "play", on: false }); st.i = (st.i + 1) % n; showMonth(); X.step(1); }
      else if (k === "rec") { X.row(rowOf(SCN[X.p.clim].n + (X.p.hedge ? " + хязг." : "") + (X.p.prio === "city" ? " (хот 1)" : ""), st.met, st.rip)); st.rec++; X.step(4); X.result(summary(st.met, st.rip)); }
      else if (k === "opt") { const K = optimise(); if (K == null) { X.note("Хамгийн их багтаамжтай (2000 млн м³) байсан ч зорилтыг хангахгүй — хэрэгцээ урсацаас их байна", true); X.result(`K ≤ 2000 млн м³-ийн хүрээнд найдвартай байдлын зорилт (хот ≥ 95 %, уурхай ≥ 90 %, усалгаа ≥ 80 %, эко ≥ 90 %) хангагдахгүй. Хэрэгцээг бууруулах, хязгаарлалтын дүрэм, өөр эх үүсвэр (гүний ус, саарал ус) шаардлагатай.`); return; }
        X.setParam("K", clamp(K, 20, 1200)); recompute(); showMonth(true); X.step(3); X.result(`Найдвартай байдлын зорилтыг (хот ≥ 95 %, уурхай ≥ 90 %, усалгаа ≥ 80 %, эко ≥ 90 %) хангах хамгийн бага ашигтай багтаамж ≈ <b>${sp(K)} млн м³</b>${K > 1200 ? " (гулсуурын хязгаараас их)" : ""}. Рипплийн аргаар бүх хэрэгцээг 100 % хангах багтаамж ${st.rip.over ? "∞" : sp(st.rip.Kr)} млн м³ — ууршилтыг тооцоогүй, хязгаарлалтгүй тул ялгаатай.`); }
      else if (k === "cmp") { const save = X.p.clim, res = [];
        for (const c of Object.keys(SCN)) { X.p.clim = c; recompute(); X.row(rowOf(SCN[c].n, st.met, st.rip)); res.push([c, st.met, st.rip, mean(O.I) * 12]); }
        X.p.clim = save; recompute(); showMonth(true); st.cmpd = true; X.step(4);
        const b = res[0], d = res.find((r) => r[0] === "dry");
        X.result(`Хуурайшлын сценарид (P −15 %, T +2 °C) жилийн дундаж урсац ${sp(b[3])} → <b>${sp(d[3])} млн м³</b> (−${nf((1 - d[3] / b[3]) * 100, 0)} %, хур тунадасны −15 %-иас хэд дахин их — урсацын мэдрэмж ε<sub>P</sub> ≈ 2–3), Рипплийн шаардлагатай багтаамж ${b[2].over ? "∞" : sp(b[2].Kr)} → <b>${d[2].over ? "∞" : sp(d[2].Kr)} млн м³</b>, хотын найдвартай байдал ${pc(b[1].city.rt)} → <b>${pc(d[1].city.rt)}</b>, усалгаа ${pc(b[1].irr.rt)} → <b>${pc(d[1].irr.rt)}</b>. Дулаарал нь хаврын хайлалтыг эрт болгож, ET-г нэмэгдүүлдэг.`); }
    },
    tick(dt) {
      if (st.run) { st.acc += dt * 3; while (st.acc >= 1) { st.acc -= 1; if (st.i < n - 1) st.i++; else { st.run = false; X.act("run", { n: "Дахин гүйлгэх", icon: "play", on: false }); X.step(1); X.result(summary(st.met, st.rip)); break; } } showMonth(); }
      const t = curI(), yt = levelOf(O.S[t], X.p.K); st.yw += (yt - st.yw) * Math.min(1, dt * 4); resW.position.y = st.yw;
      ftex.offset.x -= dt * 0.35; placeRain(dt);
      if ((st.chFull || st.chCur) && st.gCh(dt)) { if (st.chFull) drawChart(); else cursorOnly(); st.chFull = st.chCur = false; }
    },
    read() {
      const t = curI(), m = t % 12, s = DM[m] * 86400 / 1e6, M = st.met, R = st.rip; if (!M) return [];
      return [["Он / сар", `${Math.floor(t / 12) + 1}-р он, ${MON[m]}`], ["Агаарын темп. / хур тунадас", `${nf(B.T[t], 1)} °C / ${nf(B.P[t], 0)} мм`], ["Цасны нөөц (ус)", nf(B.SN[t], 0), "мм"],
        ["Орох урсац I", nf(O.I[t] / s, 1), "м³/с"], ["Эзлэхүүн V", `${sp(O.S[t])} (${pc(O.S[t] / X.p.K)})`, "млн м³"], ["Ууршилт / хаялга", `${nf(O.E[t], 1)} / ${nf(O.sp[t], 1)}`, "млн м³"],
        ["Жилийн баланс P / ET / Q", `${nf(st.bal.P, 0)} / ${nf(st.bal.ET, 0)} / ${nf(st.bal.Qd + st.bal.Qb, 0)}`, "мм"],
        ["Найдвартай: хот / усалгаа / эко", `${pc(M.city.rt)} / ${pc(M.irr.rt)} / ${pc(M.eco.rt)}`], ["K шаардлагатай (Риппл)", R.over ? "∞" : sp(R.Kr), "млн м³"]];
    },
    busy: () => st.run,
    snap: () => ({ i: st.i, run: st.run, rec: st.rec }),
    load(s) { if (!s) return; recompute(); st.i = clamp(s.i | 0, 0, n - 1); st.run = !!s.run; st.rec = s.rec || 0; showMonth(true); X.act("run", { n: st.run ? "Түр зогсоох" : "Сар сараар гүйлгэх", icon: st.run ? "pause" : "play", on: st.run }); },
    dispose() { ftex.dispose(); },
  };
};

/* ======================= sched — FAO-56: ET₀, Kc, хөрсний усны баланс, лизиметр ======================= */
MODES.sched = (X) => {
  // Дархан (49.47°N, 707 м) — Шарын голын усалгаат газар; 4–10-р сарын дундаж (сарын дунд өдөр)
  const LAT = 49.47 * Math.PI / 180, ZEL = 707, PATM = 101.3 * ((293 - 0.0065 * ZEL) / 293) ** 5.26, GAM = 0.665e-3 * PATM;
  const MID = [105, 135, 166, 196, 227, 258, 288];
  const CL = { Tx: [10, 19, 24.5, 26, 24, 17.5, 8], Tn: [-4, 4, 10.5, 13.5, 11, 3.5, -4], RH: [42, 42, 52, 63, 66, 58, 55], U: [4.2, 4.0, 3.1, 2.5, 2.4, 2.7, 3.0], SS: [0.62, 0.62, 0.58, 0.52, 0.56, 0.62, 0.6], P: [8, 20, 55, 85, 70, 30, 8], WD: [3, 5, 9, 12, 11, 6, 3] };
  const clim = (k, J) => { let i = 0; while (i < 5 && J > MID[i + 1]) i++; const f = clamp((J - MID[i]) / (MID[i + 1] - MID[i]), 0, 1); return CL[k][i] + (CL[k][i + 1] - CL[k][i]) * f; };
  const e0 = (t) => 0.6108 * Math.exp(17.27 * t / (t + 237.3));
  const CROPS = {
    wheat: { n: "Хаврын улаан буудай", J0: 135, L: [20, 25, 40, 30], kc: [0.3, 1.15, 0.3], h: 1.0, z0: 0.15, z1: 0.8, p: 0.55, ky: 1.15, cyc: 1, g: "#4f8f2f", y: "#d8b85a" },
    potato: { n: "Төмс", J0: 140, L: [25, 30, 45, 30], kc: [0.5, 1.15, 0.75], h: 0.6, z0: 0.15, z1: 0.5, p: 0.35, ky: 1.1, cyc: 1, g: "#3f7f2a", y: "#9b9a48" },
    alfalfa: { n: "Царгас (хадлан, 3 хадалт)", J0: 125, L: [10, 20, 10, 5], kc: [0.4, 1.2, 1.15], h: 0.7, z0: 1.0, z1: 1.0, p: 0.55, ky: 1.1, cyc: 3, g: "#3c8a3a", y: "#6f9a3a" },
    cabbage: { n: "Байцаа (хүнсний ногоо)", J0: 152, L: [20, 30, 40, 15], kc: [0.7, 1.05, 0.95], h: 0.4, z0: 0.25, z1: 0.6, p: 0.45, ky: 0.95, cyc: 1, g: "#7fb24f", y: "#9fbf6a" },
  };
  const SOILS = { sand: { n: "Элс", fc: 0.12, wp: 0.05 }, sl: { n: "Элсэрхэг шавранцар (хүрэн хөрс)", fc: 0.22, wp: 0.1 }, loam: { n: "Дунд шавранцар", fc: 0.31, wp: 0.14 }, cl: { n: "Хүнд шавранцар", fc: 0.36, wp: 0.21 } };
  const STRAT = { raw: "Dr ≥ RAW үед FC хүртэл (стрессгүй)", rdi: "Хомсдолтой: Dr ≥ RAW + ½(TAW − RAW), 80 % нөхөх", fix: "Тогтмол: 7 хоног тутам 30 мм нэтто", none: "Усалгаагүй (зөвхөн хур тунадас)" };
  const SYS = { furrow: { n: "Ховилоор (Ea = 0.60)", ea: 0.6 }, sprk: { n: "Борооцоор (Ea = 0.75)", ea: 0.75 }, drip: { n: "Дуслаар (Ea = 0.90)", ea: 0.9 } };
  const YRS = { norm: { n: "Дундаж жил", pf: 1, tf: 0 }, dry: { n: "Хуурай, халуун жил (P −40 %, T +1.5 °C)", pf: 0.6, tf: 1.5 }, wet: { n: "Чийглэг жил (P +35 %, T −0.5 °C)", pf: 1.35, tf: -0.5 } };
  const LYS_A = 3.0, LYS_DRY = 7980; // лизиметрийн талбай 2.0 × 1.5 м, хуурай хөрс + сав, кг
  // Өдрийн цаг агаар (J = 100…300), тогтмол үр (давтагдах), жилийн хувилбараар масштаблана
  const WX = (() => { const R = rng(5), o = []; let wet = false, ta = 0;
    for (let J = 100; J <= 300; J++) { ta = 0.65 * ta + 0.76 * gss(R) * 3; const pw = clim("WD", J) / 30, p = wet ? Math.min(0.9, pw * 1.7) : pw * 0.75; wet = R() < p;
      const Pm = wet ? -Math.log(1 - R()) * clim("P", J) / clim("WD", J) : 0;
      o.push({ J, wet, P: Pm, ta, rh: gss(R) * 6, u: gss(R), s: gss(R), rs: R() }); }
    return o; })();
  function ra(J) { const dr = 1 + 0.033 * Math.cos(TAU * J / 365), dl = 0.409 * Math.sin(TAU * J / 365 - 1.39), ws = Math.acos(clamp(-Math.tan(LAT) * Math.tan(dl), -1, 1));
    return { Ra: 24 * 60 / Math.PI * 0.082 * dr * (ws * Math.sin(LAT) * Math.sin(dl) + Math.cos(LAT) * Math.cos(dl) * Math.sin(ws)), N: 24 * ws / Math.PI }; }
  function weather(J, yr) { const w = WX[clamp(J - 100, 0, WX.length - 1)], Y = YRS[yr], hot = Y.tf;
    const Tx = clim("Tx", J) + w.ta + hot - (w.wet ? 3 : 0) + (Y.pf < 1 && !w.wet ? 0.8 : 0), Tn = clim("Tn", J) + w.ta * 0.7 + hot;
    const RH = clamp(clim("RH", J) + (w.wet ? 18 : -4) + w.rh + (Y.pf - 1) * 12, 15, 98), u2 = Math.max(0.5, clim("U", J) * (1 + 0.3 * w.u));
    const nN = clamp(w.wet ? 0.25 + 0.15 * w.rs : clim("SS", J) + 0.12 + 0.15 * w.s, 0.02, 0.95);
    return { J, Tx, Tn, RH, u2, nN, P: w.P * Y.pf }; }
  // FAO-56 Пенман–Монтейт (өдрийн алхам, G ≈ 0)
  function pm(w) {
    const T = (w.Tx + w.Tn) / 2, es = (e0(w.Tx) + e0(w.Tn)) / 2, ea = w.RH / 100 * es, D = 4098 * e0(T) / (T + 237.3) ** 2, { Ra, N } = ra(w.J);
    const Rs = (0.25 + 0.5 * w.nN) * Ra, Rso = (0.75 + 2e-5 * ZEL) * Ra, Rnl = 4.903e-9 * (((w.Tx + 273.16) ** 4 + (w.Tn + 273.16) ** 4) / 2) * (0.34 - 0.14 * Math.sqrt(ea)) * (1.35 * Math.min(1, Rs / Rso) - 0.35);
    const Rn = 0.77 * Rs - Rnl, ET0 = Math.max(0, (0.408 * D * Rn + GAM * 900 / (T + 273) * w.u2 * (es - ea)) / (D + GAM * (1 + 0.34 * w.u2)));
    return { T, es, ea, D, Ra, N, Rs, Rn, ET0, n: w.nN * N };
  }
  const cropL = (c) => c.L.reduce((a, b) => a + b, 0) * c.cyc;
  // Kc муруй (FAO-56, 4 үе); k — тариалснаас хойшх өдөр; adj — Kc_mid, Kc_end-ийн уур амьсгалын засвар
  function kcOf(c, k, adj) {
    const Lc = c.L.reduce((a, b) => a + b, 0), kk = c.cyc > 1 ? k % Lc : k, [L1, L2, L3] = c.L, mid = c.kc[1] + adj.mid, end = c.kc[2] + adj.end;
    if (kk < L1) return { kc: c.kc[0], st: 0 }; if (kk < L1 + L2) return { kc: lerp(c.kc[0], mid, (kk - L1) / L2), st: 1 };
    if (kk < L1 + L2 + L3) return { kc: mid, st: 2 }; return { kc: lerp(mid, end, (kk - L1 - L2 - L3) / c.L[3]), st: 3 };
  }
  const STG = ["эхний", "хөгжлийн", "дунд", "хожуу"];
  const st = { d: 0, run: false, acc: 0, frac: 0, S: null, rec: 0, cmp: null, plotted: -1, gScr: gate(6) };
  function simulate(P = X.p, seedNoise = 77) {
    const c = CROPS[P.crop], so = SOILS[P.soil], ea = SYS[P.sys].ea, Ltot = cropL(c), R = rng(seedNoise);
    const days = []; let midU = 0, midR = 0, nm = 0;
    for (let k = 0; k < Ltot; k++) { const w = weather(c.J0 + k, P.yr), r = pm(w); days.push({ k, w, r }); const s = kcOf(c, k, { mid: 0, end: 0 }).st; if (s === 2) { midU += w.u2; midR += w.RH - 18; nm++; } }
    midU = nm ? midU / nm : 2; midR = nm ? midR / nm : 45;
    const cf = (kc) => (kc > 0.45 ? (0.04 * (midU - 2) - 0.004 * (midR - 45)) * (c.h / 3) ** 0.3 : 0), adj = { mid: cf(c.kc[1]), end: c.kc[2] >= 0.45 ? cf(c.kc[2]) : 0 };
    let Dr = 0, DrL = 0, sum = { ET0: 0, ETc: 0, ETa: 0, P: 0, Pe: 0, I: 0, Ig: 0, n: 0, DP: 0, stress: 0, lys: 0 };
    const out = days.map(({ k, w, r }) => {
      const { kc, st: sg } = kcOf(c, k, adj), L12 = c.L[0] + c.L[1], Zr = c.cyc > 1 ? c.z1 : lerp(c.z0, c.z1, clamp(k / L12, 0, 1));
      const TAW = 1000 * (so.fc - so.wp) * Zr, ETc = kc * r.ET0, p = clamp(c.p + 0.04 * (5 - ETc), 0.1, 0.8), RAW = p * TAW;
      Dr = Math.min(Dr, TAW); DrL = Math.min(DrL, TAW);
      let I = 0; const late = c.cyc === 1 && k > Ltot - 10;
      if (!late) { if (P.strat === "raw" && Dr >= RAW) I = Dr; else if (P.strat === "rdi" && Dr >= RAW + 0.5 * (TAW - RAW)) I = 0.8 * Dr; else if (P.strat === "fix" && k > 0 && k % 7 === 0) I = 30; }
      I = Math.round(I * 10) / 10;
      const Pm = w.P, S = 25400 / 72 - 254, RO = Pm > 0.2 * S ? (Pm - 0.2 * S) ** 2 / (Pm + 0.8 * S) : 0;
      const Ks = Dr > RAW ? clamp((TAW - Dr) / ((1 - p) * TAW), 0, 1) : 1, ETa = Ks * ETc;
      let Dn = Dr - (Pm - RO) - I + ETa, DP = 0; if (Dn < 0) { DP = -Dn; Dn = 0; } Dn = Math.min(Dn, TAW);
      // лизиметр: ижил усалгаа, бага зэрэг ялгаатай ET (захын нөлөө, хэмжилтийн шуугиан)
      const KsL = DrL > RAW ? clamp((TAW - DrL) / ((1 - p) * TAW), 0, 1) : 1, etL = Math.max(0, KsL * ETc * (1 + 0.04 * gss(R)) + (Pm > 1 ? 0.25 : 0.12) * gss(R));
      let DL = DrL - (Pm - RO) - I + etL, DPL = 0; if (DL < 0) { DPL = -DL; DL = 0; } DL = Math.min(DL, TAW);
      const mass0 = LYS_DRY + LYS_A * (1500 * so.fc - DrL);
      DrL = DL;
      sum.ET0 += r.ET0; sum.ETc += ETc; sum.ETa += ETa; sum.P += Pm; sum.Pe += Pm - RO - Math.min(DP, Pm - RO); sum.I += I; sum.Ig += I / ea; sum.n += I > 0 ? 1 : 0; sum.DP += DP; sum.stress += Ks < 0.999 ? 1 : 0; sum.lys += etL;
      const o = { k, J: w.J, w, r, kc, sg, Zr, TAW, RAW, p, ETc, ETa, Ks, I, Ig: I / ea, P: Pm, RO, DP, Dr0: Dr, Dr: Dn, etL, DPL, mass0 };
      Dr = Dn; return o;
    });
    sum.Pe = Math.max(0, sum.Pe); sum.ya = clamp(1 - c.ky * (1 - (sum.ETc > 0 ? sum.ETa / sum.ETc : 1)), 0, 1); sum.Ltot = Ltot; sum.adj = adj;
    return { c, so, days: out, sum };
  }

  /* ---- 3D ---- */
  const FX0 = -4.2, FX1 = 1.8, FZ0 = -2.6, FZ1 = 2.0, FH = 1.3, PX0 = 2.6, PX1 = 6.8, PZ0 = -2.2, PZ1 = 1.6;
  // талбайн хөрсний блок, огтлол (канвас)
  X.add(X.box(FX1 - FX0, FH, FZ1 - FZ0, "#6b4f35", { r: 0.95 }), (FX0 + FX1) / 2, 0, (FZ0 + FZ1) / 2);
  const soilM = own(X, "#8a6a48", { r: 0.95 }), soilTop = X.add(mesh(new T.PlaneGeometry(FX1 - FX0 - 0.02, FZ1 - FZ0 - 0.02).rotateX(-Math.PI / 2), soilM), (FX0 + FX1) / 2, FH + 0.004, (FZ0 + FZ1) / 2);
  X.tag(soilTop, "Туршилтын талбай (тариалан) — хөрсний гадаргуу");
  const [xcv, xc] = canvas(768, 168), xtex = ctex(xcv, true);
  const xsec = X.add(mesh(new T.PlaneGeometry(FX1 - FX0, FH), new T.MeshBasicMaterial({ map: xtex, toneMapped: false })), (FX0 + FX1) / 2, FH / 2, FZ1 + 0.006);
  X.tag(xsec, "Хөрсний огтлол: үндэсний бүс, эзлэхүүний чийг θ, хомсдол Dr");
  // ургамал (instanced)
  const plantPos = [];
  for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) plantPos.push([FX0 + 0.35 + i * (FX1 - FX0 - 0.7) / 11, FH, FZ0 + 0.4 + j * (FZ1 - FZ0 - 0.8) / 6]);
  const TK0 = 3.0, TK1 = 6.4, TZ0 = -1.8, TZ1 = 1.2, TY0 = 0.36, TY1 = FH - 0.03;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) plantPos.push([TK0 + 0.4 + i * (TK1 - TK0 - 0.8) / 4, TY1, TZ0 + 0.5 + j * (TZ1 - TZ0 - 1.0) / 2]);
  // ургамлын хэлбэр (өндөр ≈ 1, суурь y = 0): буудайн бут (иш + түрүү), төмсний бут, царгас, байцаа
  const PG = {
    wheat: mergeGeos(Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, r = i ? 0.22 + 0.06 * (i % 3) : 0, tl = i ? 0.12 : 0; return [[new T.CylinderGeometry(0.03, 0.045, 0.82, 5).translate(0, 0.41, 0), M4(Math.cos(a) * r, 0, Math.sin(a) * r, Math.sin(a) * tl, 0, -Math.cos(a) * tl)], [new T.CylinderGeometry(0.055, 0.035, 0.2, 6).translate(0, 0.92, 0), M4(Math.cos(a) * r, 0, Math.sin(a) * r, Math.sin(a) * tl, 0, -Math.cos(a) * tl)]]; }).flat()),
    potato: mergeGeos([[0, 0.42, 0, 0.42], [0.28, 0.3, 0.1, 0.3], [-0.25, 0.32, 0.15, 0.3], [0.05, 0.3, -0.3, 0.3], [-0.1, 0.62, -0.05, 0.28]].map(([x, y, z, r]) => [new T.IcosahedronGeometry(r, 1), M4(x, y, z, 0, 0, 0, 1, 0.9, 1)])),
    alfalfa: mergeGeos([[0, 0.55, 0, 0.3], [0.25, 0.4, 0.15, 0.24], [-0.22, 0.45, 0.18, 0.24], [0.1, 0.75, -0.2, 0.22], [-0.2, 0.3, -0.22, 0.22], [0.05, 0.2, 0.3, 0.2]].map(([x, y, z, r]) => [new T.IcosahedronGeometry(r, 0), M4(x, y, z)])),
    cabbage: mergeGeos([[new T.SphereGeometry(0.33, 12, 8), M4(0, 0.4, 0)]].concat(Array.from({ length: 6 }, (_, i) => { const a = i * TAU / 6; return [new T.SphereGeometry(0.32, 10, 6), M4(Math.cos(a) * 0.3, 0.2, Math.sin(a) * 0.3, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5, 1, 0.35, 1)]; }))),
  };
  const plantM = own(X, "#4f8f2f", { r: 0.85, flat: true }), plants = new T.InstancedMesh(PG.wheat, plantM, plantPos.length); plants.castShadow = true; X.add(plants, 0, 0, 0);
  X.tag(plants, "Таримал ургамал — өндөр, өнгө нь хөгжлийн үеэс хамаарна");
  const JIT = plantPos.map((_, i) => [Math.sin(i * 12.9898) * 0.05, 0.85 + 0.3 * Math.abs(Math.sin(i * 78.233)), i * 1.3]);
  function placePlants(c, f) {
    const hv = 0.08 + c.h * 1.05 * f, wv = (c === CROPS.wheat ? 0.34 : c === CROPS.potato ? 0.46 : c === CROPS.alfalfa ? 0.4 : 0.44) * (0.35 + 0.65 * Math.min(1, f * 1.3));
    plantPos.forEach(([x, y, z], i) => { const [dx, s, r] = JIT[i]; _m4.compose(_p.set(x + dx, y - 0.01, z - dx), _q.setFromAxisAngle(UP, r), _s.set(wv * s, hv * s, wv * s)); plants.setMatrixAt(i, _m4); });
    plants.instanceMatrix.needsUpdate = true;
  }
  // усалгааны төхөөрөмж: борооцоор (шүршигч), дусал (шугам), ховил (усан зурвас)
  const sprk = new T.Group(); X.add(sprk, (FX0 + FX1) / 2, FH, -0.3);
  sprk.add(X.cyl(0.03, 0.03, 1.6, "#94a3b8", { m: 0.6 })); const head = X.cyl(0.06, 0.05, 0.12, "#1f2937"); head.position.y = 1.6; sprk.add(head);
  const NSP = 70, spM = own(X, "#bfe3ff", { op: 0.75, r: 0.2 }), spray = new T.InstancedMesh(new T.SphereGeometry(0.035, 6, 4), spM, NSP); spray.frustumCulled = false; sprk.add(spray);
  const spP = Array.from({ length: NSP }, (_, i) => ({ t: (i / NSP), a: i * 2.399 }));
  const dripG = new T.Group(); X.add(dripG, 0, 0, 0);
  for (let j = 0; j < 7; j++) { const z = FZ0 + 0.4 + j * (FZ1 - FZ0 - 0.8) / 6 + 0.12, l = X.cyl(0.018, 0.018, FX1 - FX0 - 0.2, "#111827", { r: 0.5 }); l.rotation.z = Math.PI / 2; l.position.set(FX1 - 0.1, FH + 0.02, z); dripG.add(l); }
  const furM = own(X, "#5aa6dc", { op: 0, r: 0.1 }), furG = new T.Group(); X.add(furG, 0, 0, 0);
  for (let j = 0; j < 6; j++) { const z = FZ0 + 0.4 + (j + 0.5) * (FZ1 - FZ0 - 0.8) / 6, f = mesh(new T.PlaneGeometry(FX1 - FX0 - 0.1, 0.16).rotateX(-Math.PI / 2), furM); f.position.set((FX0 + FX1) / 2, FH + 0.012, z); furG.add(f); }
  // жинлэх лизиметр: бетон нүх (урд хана огтлолтой), ган сав, 4 ачааллын мэдрэгч, ус зайлуулах сав
  const conc = "#b8b4ab";
  X.add(X.box(PX1 - PX0, 0.12, PZ1 - PZ0, conc, { r: 0.9 }), (PX0 + PX1) / 2, 0, (PZ0 + PZ1) / 2);
  X.add(X.box(PX1 - PX0, FH, 0.14, conc, { r: 0.9 }), (PX0 + PX1) / 2, 0, PZ0 + 0.07);
  [PX0 + 0.07, PX1 - 0.07].forEach((x) => X.add(X.box(0.14, FH, PZ1 - PZ0, conc, { r: 0.9 }), x, 0, (PZ0 + PZ1) / 2));
  X.add(X.box(PX1 - PX0, 0.1, 0.14, conc, { r: 0.9 }), (PX0 + PX1) / 2, FH - 0.1, PZ1 - 0.07); // урд дээд хүрээ
  const tank = new T.Group(); X.add(tank, 0, 0, 0);
  { const tb = X.box(TK1 - TK0, TY1 - TY0, TZ1 - TZ0, "#9aa5b1", { m: 0.6, r: 0.35 }); tb.position.set((TK0 + TK1) / 2, TY0, (TZ0 + TZ1) / 2); tank.add(tb); }
  const lysTop = mesh(new T.PlaneGeometry(TK1 - TK0 - 0.06, TZ1 - TZ0 - 0.06).rotateX(-Math.PI / 2), soilM); lysTop.position.set((TK0 + TK1) / 2, TY1 + 0.004, (TZ0 + TZ1) / 2); tank.add(lysTop);
  const lysFront = mesh(new T.PlaneGeometry(TK1 - TK0 - 0.1, TY1 - TY0 - 0.1), own(X, "#7a5b3c", { r: 0.95 })); lysFront.position.set((TK0 + TK1) / 2, (TY0 + TY1) / 2, TZ1 + 0.004); tank.add(lysFront);
  X.tag(tank, "Жинлэх лизиметр: 2.0 × 1.5 × 1.5 м ган сав, ачааллын мэдрэгч дээр (нарийвчлал 0.1 кг ≈ 0.03 мм)");
  [[TK0 + 0.3, TZ0 + 0.3], [TK1 - 0.3, TZ0 + 0.3], [TK0 + 0.3, TZ1 - 0.3], [TK1 - 0.3, TZ1 - 0.3]].forEach(([x, z]) => X.add(X.cyl(0.1, 0.1, TY0 - 0.12, "#f59e0b", { m: 0.5 }), x, 0.12, z));
  const drn = X.add(X.cyl(0.18, 0.18, 0.45, "#e2e8f0", { m: 0.3 }), TK1 + 0.18, 0.12, TZ1 - 0.1); X.tag(drn, "Шүүрлийн усыг хураах сав (жинлэнэ)");
  X.add(X.tube([[TK1 - 0.2, TY0 + 0.02, TZ1 - 0.3], [TK1 + 0.05, 0.62, TZ1 - 0.2], [TK1 + 0.18, 0.6, TZ1 - 0.1]], 0.025, "#334155"), 0, 0, 0);
  const lysDev = X.device({ w: 1.5, h: 1.0, d: 0.5, color: "#e5e7eb", screen: { w: 1.3, h: 0.55, y: 0.66, px: 320, bg: "#0b1a12" }, label: "LYS-3000" });
  X.add(lysDev.g, 7.15, 0, 2.55, -0.35); X.tag(lysDev.g, "Лизиметрийн жинлүүрийн өгөгдөл бүртгэгч");
  X.wire([PX1 - 0.07, 0.6, PZ1 - 0.4], [6.95, 0.35, 2.35], "#111827", { sag: 0.25, r: 0.02 });
  // цаг уурын автомат станц
  const WSX = -6.2, WSZ = -1.2, MH = 4.0;
  X.add(X.cyl(0.35, 0.4, 0.08, "#475569"), WSX, 0, WSZ); X.add(X.cyl(0.05, 0.05, MH, "#cbd5e1", { m: 0.7, r: 0.3 }), WSX, 0.08, WSZ);
  const cups = new T.Group(); X.add(cups, WSX, MH + 0.18, WSZ); cups.add(X.cyl(0.04, 0.04, 0.12, "#1f2937"));
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3, arm = X.cyl(0.012, 0.012, 0.32, "#1f2937"); arm.rotation.z = Math.PI / 2; arm.rotation.y = a; arm.position.set(Math.cos(a) * 0.16, 0.1, -Math.sin(a) * 0.16); cups.add(arm);
    const cp = mesh(new T.SphereGeometry(0.07, 10, 6, 0, TAU, 0, Math.PI / 2), own(X, "#111827", { side: true })); cp.rotation.x = Math.PI / 2; cp.rotation.z = a; cp.position.set(Math.cos(a) * 0.32, 0.1, -Math.sin(a) * 0.32); cups.add(cp); }
  X.add(X.cyl(0.03, 0.03, 0.18, "#1f2937"), WSX, MH + 0.08, WSZ);
  const vane = new T.Group(); X.add(vane, WSX + 0.55, MH - 0.35, WSZ); vane.add(X.box(0.5, 0.012, 0.012, "#334155")); const fin2 = X.box(0.012, 0.14, 0.16, "#334155"); fin2.position.set(-0.22, -0.06, 0); vane.add(fin2);
  { const ar = X.cyl(0.015, 0.015, 0.55, "#94a3b8", { m: 0.6 }); ar.rotation.z = Math.PI / 2; X.add(ar, WSX + 0.28, MH - 0.36, WSZ); }
  const shield = new T.Group(); X.add(shield, WSX - 0.42, 1.95, WSZ); for (let i = 0; i < 7; i++) { const d = X.cyl(0.16, 0.16, 0.035, "#f8fafc"); d.position.y = i * 0.07; shield.add(d); }
  { const ar = X.cyl(0.015, 0.015, 0.42, "#94a3b8", { m: 0.6 }); ar.rotation.z = Math.PI / 2; X.add(ar, WSX - 0.21, 2.2, WSZ); }
  { const ar = X.cyl(0.015, 0.015, 0.5, "#94a3b8", { m: 0.6 }); ar.rotation.z = Math.PI / 2; X.add(ar, WSX + 0.25, 3.0, WSZ); X.add(X.cyl(0.09, 0.09, 0.05, "#e5e7eb"), WSX + 0.5, 2.98, WSZ); X.add(X.sphere(0.06, X.glass()), WSX + 0.5, 3.04, WSZ); }
  X.tag(shield, "Агаарын температур, чийгшлийн мэдрэгч (цацрагийн хамгаалалт)"); X.tag(cups, "Аяган анемометр — салхины хурд u₂");
  const logger = X.device({ w: 0.9, h: 0.75, d: 0.25, color: "#f1f5f9", screen: { w: 0.8, h: 0.5, y: 0.42, px: 360, bg: "#0b1220" } });
  X.add(logger.g, WSX, 0.95, WSZ + 0.08); X.tag(logger.g, "Цаг уурын станцын өгөгдөл бүртгэгч");
  const gauge = X.add(X.cyl(0.18, 0.18, 0.7, "#e2e8f0", { m: 0.5, r: 0.3 }), -6.9, 0, 1.2); X.tag(gauge, "Хур тунадас хэмжигч (Третьяков)");
  // бороо
  const NR = 90, RR = rng(12), rd = [], rainM = own(X, "#9cc8ef", { op: 0.65 }), rainI = new T.InstancedMesh(new T.CylinderGeometry(0.01, 0.01, 0.25, 4), rainM, NR); rainI.frustumCulled = false; X.add(rainI, 0, 0, 0);
  for (let i = 0; i < NR; i++) { const x = -7.5 + RR() * 14.5, z = -2.8 + RR() * 5.2, inF = x > FX0 && x < FX1 && z > FZ0 && z < FZ1, inP = x > PX0 && x < PX1 && z > PZ0 && z < PZ1; rd.push({ x, z, g: inF || inP ? FH : 0, y: 5.5 * RR() }); }
  let rainOn = 0;
  // шошго
  const lbD = X.label("", [-1.2, FH + 2.6, FZ0 - 0.1], { cls: "big" }), lbL = X.label("", [(TK0 + TK1) / 2, FH + 1.5, TZ0], { cls: "hot" }), lbW = X.label("Цаг уурын станц", [WSX, MH + 0.55, WSZ]);

  function drawXsec(o) {
    const c = xc, W = 768, Hh = 168, so = st.S.so, zMax = 1.5, sy = (z) => 10 + z / zMax * (Hh - 14);
    const th = so.fc - (o ? o.Dr : 0) / (1000 * (o ? o.Zr : 1)), Zr = o ? o.Zr : 0.3, colTh = (t) => { const f = clamp((t - so.wp) / (so.fc - so.wp), 0, 1.2); const a = [217, 196, 154], b = [90, 61, 36], w = [60, 70, 95]; const m = f <= 1 ? a.map((v, i) => v + (b[i] - v) * f) : b.map((v, i) => v + (w[i] - v) * (f - 1) * 5); return `rgb(${m.map((v) => v | 0).join(",")})`; };
    c.fillStyle = colTh(so.fc * 0.97); c.fillRect(0, 0, W, Hh);
    c.fillStyle = colTh(th); c.fillRect(0, 0, W, sy(Zr));
    c.fillStyle = "rgba(0,0,0,.06)"; for (let i = 0; i < 260; i++) { const x = (i * 97.3) % W, y = (i * 53.1) % Hh; c.fillRect(x, y, 2 + (i % 3), 2); }
    c.strokeStyle = "rgba(240,232,210,.55)"; c.lineWidth = 1.4; for (let i = 0; i < 12; i++) { const x0 = 36 + i * 62; c.beginPath(); c.moveTo(x0, 6); let x = x0; for (let y = 6; y < sy(Zr); y += 8) { x += Math.sin(y * 0.11 + i) * 2.2; c.lineTo(x, y); } c.stroke(); }
    line(c, 0, sy(Zr), W, sy(Zr), 2, "#fde047", [8, 5]);
    c.fillStyle = "rgba(15,23,42,.72)"; c.fillRect(0, 0, 34, Hh); for (const z of [0, 0.5, 1, 1.5]) { line(c, 26, sy(z), 34, sy(z), 1.5, "#e2e8f0"); txt(c, nf(z, 1), 3, sy(z) + (z === 0 ? 6 : z === 1.5 ? -6 : 0), { f: F(13), c: "#e2e8f0" }); }
    rr(c, 236, 10, 526, o ? 92 : 50, 10); c.fillStyle = "rgba(15,23,42,.8)"; c.fill();
    txt(c, `θ = ${nf(th, 3)} м³/м³  (FC ${nf(so.fc, 2)} · WP ${nf(so.wp, 2)})`, 250, 34, { f: F(24), c: "#f8fafc" });
    if (o) txt(c, `Dr ${nf(o.Dr, 0)} · RAW ${nf(o.RAW, 0)} · TAW ${nf(o.TAW, 0)} мм · Zr ${nf(o.Zr, 2)} м`, 250, 74, { f: F(23), c: o.Dr > o.RAW ? "#fca5a5" : "#bbf7d0" });
    txt(c, "Zr", 40, sy(Zr) - 11, { f: F(18), c: "#fde047" });
    xtex.needsUpdate = true;
  }
  const curD = () => (st.S ? st.S.days[Math.min(st.d, st.S.days.length - 1)] : null);
  function showDay() {
    const o = curD(); if (!o) return; const c = st.S.c, Lc = c.L.reduce((a, b) => a + b, 0), kk = c.cyc > 1 ? o.k % Lc : o.k;
    const f = c.cyc > 1 ? clamp(0.18 + 0.82 * kk / (c.L[0] + c.L[1] + c.L[2] * 0.5), 0.18, 1) : clamp(0.1 + 0.9 * o.k / (c.L[0] + c.L[1] + 8), 0.1, 1);
    placePlants(c, f);
    const lateF = o.sg === 3 ? clamp((kk - c.L[0] - c.L[1] - c.L[2]) / c.L[3], 0, 1) : 0, stress = 1 - o.Ks;
    _c.copy(X.col(c.g)).lerp(X.col(c.y), Math.max(lateF, stress * 0.7)); plantM.color.copy(_c);
    soilM.color.copy(X.col("#a88a64")).lerp(X.col("#4e3826"), clamp(1 - o.Dr / Math.max(1, o.TAW), 0, 1));
    drawXsec(o);
    const date = new Date(2025, 0, o.J); setL(lbD, `${date.getMonth() + 1}-р сарын ${date.getDate()} · ${o.k + 1}-р өдөр · ${STG[o.sg]} үе`);
    rainOn = o.P > 0.5 ? clamp(o.P / 20, 0.25, 1) : 0;
    const irr = o.I > 0; sprk.visible = X.p.sys === "sprk"; dripG.visible = X.p.sys === "drip"; furM.opacity = X.p.sys === "furrow" && irr ? 0.8 : 0; st.irrT = irr ? 1 : 0;
    logger.scr.set([`T ${nf(o.w.Tx, 0)}/${nf(o.w.Tn, 0)}°C  RH ${nf(o.w.RH, 0)}%`, `u2 ${nf(o.w.u2, 1)} м/с  n ${nf(o.r.n, 1)} ц`, `Rs ${nf(o.r.Rs, 1)} МДж/м²`, `ET0 ${nf(o.r.ET0, 2)} мм`]);
  }
  function lysMass() { const o = curD(); if (!o) return 0; const fr = (1 - Math.cos(Math.PI * clamp(st.frac, 0, 1))) / 2; return o.mass0 + LYS_A * (o.P - o.RO + o.I - o.DPL) - LYS_A * o.etL * fr; }
  /* ---- график ---- */
  const CH = {
    dr: { x: "тариалснаас хойш, хоног", y: "хомсдол, мм", type: "line", series: [{ n: "Dr", c: "#b45309" }, { n: "RAW", c: "#f59e0b" }, { n: "TAW", c: "#dc2626" }, { n: "Усалгаа (нэт)", c: "#2563eb" }] },
    et: { x: "тариалснаас хойш, хоног", y: "мм/хоног", type: "line", series: [{ n: "ET₀", c: "#64748b" }, { n: "ETc = Kc·ET₀", c: "#16a34a" }, { n: "ETc adj", c: "#e11d48" }, { n: "Лизиметр", c: "#7c3aed" }] },
    kc: { x: "тариалснаас хойш, хоног", y: "коэффициент", type: "line", series: [{ n: "Kc", c: "#16a34a" }, { n: "Ks·Kc", c: "#e11d48" }] },
    lys: { x: "ETc adj (тооцоо), мм/хоног", y: "ET лизиметр, мм/хоног", type: "scatter", fit: true, series: [{ n: "Өдөр", c: "#7c3aed" }] },
    cmp: { x: "", y: "харьцангуй ургац Ya/Ym, %", type: "line", series: [{ n: "" }] },
  };
  function ptsOf(v, o) {
    if (v === "dr") return [[o.k, o.Dr], [o.k, o.RAW], [o.k, o.TAW], null];
    if (v === "et") return [[o.k, o.r.ET0], [o.k, o.ETc], [o.k, o.ETa], [o.k, o.etL]];
    if (v === "kc") return [[o.k, o.kc], [o.k, o.kc * o.Ks]];
    if (v === "lys") return [[o.ETa, o.etL]];
    return [];
  }
  function plotAll() {
    const v = X.p.chart;
    if (v === "cmp") { X.chartCfg(Object.assign({}, CH.cmp, { yr: [0, 100] })); if (st.cmp) X.bars(st.cmp.map(([k, s]) => [k === "raw" ? "RAW" : k === "rdi" ? "Хомсдол" : k === "fix" ? "7 хоног" : "Усалгаагүй", s.ya * 100, k === st.cmpCur ? "#2563eb" : "#94a3b8"])); else X.bars([]); st.plotted = st.d; return; }
    X.chartCfg(Object.assign({}, CH[v], { xr: v === "lys" ? undefined : [0, st.S.sum.Ltot], lines: [] })); X.plotClear();
    const S = CH[v].series.map(() => []);
    for (let i = 0; i <= Math.min(st.d, st.S.days.length - 1); i++) { const o = st.S.days[i]; ptsOf(v, o).forEach((p, j) => p && S[j].push(p)); if (v === "dr") { if (o.I > 0) S[3].push([o.k - 0.01, 0], [o.k, o.I], [o.k + 0.01, 0]); } }
    if (v === "dr" && !S[3].length) S[3].push([0, 0]);
    S.forEach((p, j) => X.plotSet(j, p)); st.plotted = st.d;
  }
  function plotDay(o) {
    const v = X.p.chart; if (v === "cmp") return;
    ptsOf(v, o).forEach((p, j) => p && X.plot(j, p[0], p[1])); if (v === "dr" && o.I > 0) { X.plot(3, o.k - 0.01, 0); X.plot(3, o.k, o.I); X.plot(3, o.k + 0.01, 0); }
    st.plotted = o.k;
  }
  function newSeason() { st.S = simulate(); plants.geometry = PG[X.p.crop] || PG.wheat; st.d = 0; st.frac = 0; st.run = false; X.act("run", { n: "Улирлыг гүйлгэх", icon: "play", on: false }); showDay(); plotAll(); }
  function seasonText(S) {
    const s = S.sum, c = S.c;
    return `${c.n}, ${S.so.n.toLowerCase()}, ${STRAT[X.p.strat].toLowerCase()}, ${SYS[X.p.sys].n.toLowerCase()}, ${YRS[X.p.yr].n.toLowerCase()}: улирлын ΣET₀ = <b>${nf(s.ET0, 0)} мм</b>, ΣETc = ${nf(s.ETc, 0)} мм, бодит ΣETa = <b>${nf(s.ETa, 0)} мм</b> (лизиметр ${nf(s.lys, 0)} мм, зөрүү ${nf((s.lys / s.ETa - 1) * 100, 1)} %); хур тунадас ${nf(s.P, 0)} мм. Усалгаа <b>${s.n} удаа</b>, нэтто ${nf(s.I, 0)} мм → брутто <b>${nf(s.Ig, 0)} мм</b> (${nf(s.Ig * 10, 0)} м³/га); гүн шүүрэл ${nf(s.DP, 0)} мм, стресстэй өдөр ${s.stress}. Kc<sub>mid</sub> засвар ${nf(s.adj.mid, 2)}. Харьцангуй ургац Ya/Ym = <b>${pc(s.ya)}</b> (Ky = ${c.ky}).`;
  }

  return {
    title: "Усалгааны горим — FAO-56 Пенман–Монтейт ET₀, Kc, хөрсний усны баланс, жинлэх лизиметр",
    goal: "Дарханы (49.5°N, 707 м) өдрийн цаг уурын өгөгдлөөр <b>FAO-56 Пенман–Монтейтын ET₀</b>-г тооцож, тарималын <b>Kc муруйгаар</b> ETc-г гаргах; хөрсний <b>TAW, RAW</b>-г тодорхойлж үндэсний бүсийн өдрийн <b>хомсдлын балансаар</b> хэзээ, хэдий хэмжээгээр услахыг тогтоох; <b>жинлэх лизиметрийн</b> хэмжилтээр тооцоог шалгах, усалгааны стратегиудыг ургацын бууралтаар (Ky) харьцуулах.",
    kit: ["Цаг уурын автомат станц: агаарын T/RH (хамгаалалттай), аяган анемометр (2 м), пиранометр, хур тунадас хэмжигч, өгөгдөл бүртгэгч", "Туршилтын талбай (12 × 7 мөр), хөрсний огтлол", "Жинлэх лизиметр 2.0 × 1.5 × 1.5 м, 4 ачааллын мэдрэгч, шүүрлийн сав, бүртгэгч", "Усалгааны систем: ховил / борооцоор / дусал", "TDR чийг хэмжигч (θ)"],
    theory: `<p><b>FAO-56 Пенман–Монтейт:</b> ET₀ = [0.408Δ(R<sub>n</sub> − G) + γ·900/(T+273)·u₂(e<sub>s</sub> − e<sub>a</sub>)] / [Δ + γ(1 + 0.34u₂)], мм/хоног. Δ = 4098·e°(T)/(T+237.3)², e°(T) = 0.6108·exp(17.27T/(T+237.3)), γ = 0.665·10⁻³·P (P = 93.3 кПа, 707 м).</p>
<p><b>Цацраг:</b> R<sub>a</sub> — өргөрөг, өдрөөс; R<sub>s</sub> = (0.25 + 0.5n/N)R<sub>a</sub>; R<sub>so</sub> = (0.75 + 2·10⁻⁵z)R<sub>a</sub>; R<sub>ns</sub> = 0.77R<sub>s</sub>; R<sub>nl</sub> = σ[(T<sub>max,K</sub>⁴ + T<sub>min,K</sub>⁴)/2](0.34 − 0.14√e<sub>a</sub>)(1.35R<sub>s</sub>/R<sub>so</sub> − 0.35).</p>
<p><b>Тарималын ET:</b> ETc = Kc·ET₀; Kc<sub>mid</sub>, Kc<sub>end</sub>-д засвар [0.04(u₂ − 2) − 0.004(RH<sub>min</sub> − 45)](h/3)<sup>0.3</sup>. Стресстэй үед ETc,adj = Ks·Kc·ET₀, Ks = (TAW − Dr)/((1 − p)TAW) (Dr &gt; RAW үед).</p>
<p><b>Хөрсний ус:</b> TAW = 1000(θ<sub>FC</sub> − θ<sub>WP</sub>)Z<sub>r</sub>, RAW = p·TAW, p = p<sub>хүснэгт</sub> + 0.04(5 − ETc). Өдрийн баланс: Dr,i = Dr,i−1 − (P − RO)<sub>i</sub> − I<sub>i</sub> + ETc,adj,i + DP<sub>i</sub>; RO — SCS CN = 72.</p>
<p><b>Лизиметр:</b> ET = P + I − D − ΔW/(ρ<sub>w</sub>A). <b>Ургац</b> (FAO-33): 1 − Ya/Ym = Ky(1 − ΣETa/ΣETc). <b>Брутто норм:</b> I<sub>g</sub> = I<sub>n</sub>/Ea.</p>`,
    safety: "Цаг уурын станцын мачтыг аянгын үед ойртохгүй; лизиметрийн нүхэнд ороход шат, хамгаалалтын хүрээ ашиглана. Шүршигчийн даралтын шугамыг засахаас өмнө насосыг унтрааж даралтыг буулгана. Бордоо, пестицид хэрэглэсэн талбайд хамгаалалтын хувцастай ажиллана.",
    steps: ["Цаг уурын станцын өгөгдлөөр өдрийн ET₀-г FAO-56 Пенман–Монтейтоор тооцох", "Таримал, хөрсийг сонгож TAW, RAW-г тодорхойлох", "Улирлыг гүйлгэж Kc муруй, хомсдол Dr, усалгааны үйл явдлыг ажиглах", "Лизиметрээр ETc-г жинлэн хэмжиж тооцоотой харьцуулах (R²)", "Усалгааны стратегиудыг харьцуулж ургацын бууралтыг үнэлэх", "Дүгнэлт: улирлын ETc, усалгааны норм, усны ашигт үйл"],
    params: [
      { k: "crop", n: "Таримал", opts: Object.keys(CROPS).map((k) => [k, CROPS[k].n]), v: "wheat" },
      { k: "soil", n: "Хөрс", opts: Object.keys(SOILS).map((k) => [k, SOILS[k].n]), v: "sl" },
      { k: "strat", n: "Усалгааны стратеги", opts: Object.keys(STRAT).map((k) => [k, STRAT[k]]), v: "raw" },
      { k: "sys", n: "Усалгааны арга", opts: Object.keys(SYS).map((k) => [k, SYS[k].n]), v: "sprk" },
      { k: "yr", n: "Цаг агаарын жил", opts: Object.keys(YRS).map((k) => [k, YRS[k].n]), v: "norm" },
      { k: "chart", n: "График", opts: [["dr", "Хөрсний усны хомсдол Dr, RAW, TAW"], ["et", "ET₀, ETc, лизиметр (өдөр бүр)"], ["kc", "Kc муруй ба Ks·Kc"], ["lys", "Лизиметр ↔ тооцоо (регресс)"], ["cmp", "Стратегийн харьцуулалт (ургац)"]], v: "dr" },
    ],
    actions: [{ k: "run", n: "Улирлыг гүйлгэх", icon: "play", pri: true }, { k: "day", n: "Нэг өдөр", icon: "plus" }, { k: "lys", n: "Лизиметр жинлэх", icon: "rec" }, { k: "end", n: "Улирлыг дуусгах", icon: "check" }, { k: "cmp", n: "Стратеги харьцуулах", icon: "shuffle" }],
    chart: CH.dr,
    cols: ["Огноо", "Өдөр", "ET₀, мм", "Kc", "ETc adj, мм", "ET лиз., мм", "P, мм", "I нэт, мм", "Dr, мм", "Ks"],
    view: { pos: [0.2, 8.4, 15.6], target: [0.2, 1.4, 0] },
    reset() { newSeason(); X.result(null); },
    onParam(k) {
      if (k === "chart") { plotAll(); if (X.p.chart === "lys") X.step(3); if (X.p.chart === "kc") X.step(2); return; }
      newSeason(); X.result(null); if (k === "crop" || k === "soil") X.step(1); if (k === "strat" || k === "sys" || k === "yr") X.step(4);
      st.cmp = null;
    },
    onAction(k) {
      const days = st.S.days, last = days.length - 1;
      if (k === "run") { if (st.d >= last) { st.d = 0; st.frac = 0; showDay(); plotAll(); } st.run = !st.run; X.act("run", { n: st.run ? "Түр зогсоох" : "Улирлыг гүйлгэх", icon: st.run ? "pause" : "play", on: st.run }); X.step(0); X.step(2); }
      else if (k === "day") { if (st.d < last) { st.d++; st.frac = 0; showDay(); plotDay(days[st.d]); } else X.note("Улирал дууссан — «Эхнээс» эсвэл ▶ дахин гүйлгэнэ"); X.step(0); }
      else if (k === "lys") { const o = curD(), date = new Date(2025, 0, o.J);
        X.row([`${date.getMonth() + 1}/${date.getDate()}`, String(o.k + 1), nf(o.r.ET0, 2), nf(o.kc, 2), nf(o.ETa, 2), nf(o.etL, 2), nf(o.P, 1), nf(o.I, 0), nf(o.Dr, 0), nf(o.Ks, 2)]); st.rec++; X.step(3);
        if (st.rec >= 3) { let s1 = 0, s2 = 0; for (let i = 0; i <= st.d; i++) { s1 += days[i].ETa; s2 += days[i].etL; } X.result(`Лизиметрийн хэмжилт (${st.d + 1} хоног): ΣET<sub>лиз</sub> = ${nf(s2, 1)} мм, тооцоот ΣETc adj = ${nf(s1, 1)} мм — зөрүү <b>${nf((s2 / Math.max(1e-6, s1) - 1) * 100, 1)} %</b>. Өдөр тутмын шуугиан (салхи, бороо, захын нөлөө) их боловч 5–10 хоногийн нийлбэрт FAO-56 тооцоо лизиметртэй сайн тохирно.`); } }
      else if (k === "end") { st.run = false; X.act("run", { n: "Дахин гүйлгэх", icon: "play", on: false }); st.d = last; st.frac = 1; showDay(); plotAll(); X.step(2); X.step(5); X.result(seasonText(st.S)); }
      else if (k === "cmp") { const res = []; for (const s of Object.keys(STRAT)) res.push([s, simulate(Object.assign({}, X.p, { strat: s })).sum]); st.cmp = res; st.cmpCur = X.p.strat; X.setParam("chart", "cmp"); plotAll(); X.step(4);
        const f = (s) => `${nf(s.Ig, 0)} мм брутто (${s.n} удаа), ΣETa ${nf(s.ETa, 0)} мм → Ya/Ym <b>${pc(s.ya)}</b>`;
        X.result(`Стратегийн харьцуулалт (${st.S.c.n}, ${YRS[X.p.yr].n.toLowerCase()}): <br>• RAW-д: ${f(res[0][1])}<br>• Хомсдолтой: ${f(res[1][1])}<br>• 7 хоног тутам: ${f(res[2][1])}<br>• Усалгаагүй: ${f(res[3][1])}<br>Хомсдолтой усалгаа усыг ${nf((1 - res[1][1].Ig / Math.max(1, res[0][1].Ig)) * 100, 0)} % хэмнэж ургацыг ${nf((res[0][1].ya - res[1][1].ya) * 100, 1)} нэгж хувиар бууруулна; тогтмол хуваарь хөрсний чийгийг тооцдоггүй тул гүн шүүрэл ${nf(res[2][1].DP, 0)} мм.`); }
    },
    tick(dt) {
      const days = st.S.days, last = days.length - 1;
      if (st.run) { st.frac += dt * 5; while (st.frac >= 1) { if (st.d < last) { st.frac -= 1; st.d++; showDay(); plotDay(days[st.d]); } else { st.frac = 1; st.run = false; X.act("run", { n: "Дахин гүйлгэх", icon: "play", on: false }); X.step(5); X.result(seasonText(st.S)); break; } } }
      const o = curD(); cups.rotation.y -= dt * (o ? o.w.u2 : 2) * 2.2; vane.rotation.y = 0.4 * Math.sin(st.d * 0.7) + 0.05 * Math.sin(performance.now() * 0.001);
      if (st.gScr(dt)) { const ms = sp(lysMass(), 1), e = nf(o ? o.etL : 0, 2); if (ms + e !== st.lm) { st.lm = ms + e; setL(lbL, `Лизиметр: ${ms} кг · ET ${e} мм/хоног`); lysDev.scr.set([`${ms} кг`, `ET ${e} мм/хоног`]); } }
      // шүршигч / дусал
      const irr = st.run && o && o.I > 0 && st.frac < 0.7;
      spray.visible = X.p.sys === "sprk" && irr; if (spray.visible) { head.rotation.y += dt * 3; for (let i = 0; i < NSP; i++) { const q = spP[i]; q.t = (q.t + dt * 0.9) % 1; const r = q.t * 2.6, a = q.a + head.rotation.y * 0.2; _m4.makeTranslation(Math.cos(a) * r, 1.62 + 0.9 * q.t - 1.9 * q.t * q.t * 1.05 + (q.t > 0.98 ? -5 : 0), Math.sin(a) * r * 0.85); spray.setMatrixAt(i, _m4); } spray.instanceMatrix.needsUpdate = true; }
      // бороо
      for (let i = 0; i < NR; i++) { const d = rd[i]; if (i < NR * rainOn && st.run) { d.y -= dt * 7; if (d.y < d.g) d.y = 5.5; _m4.makeTranslation(d.x, d.y, d.z); } else _m4.makeScale(0, 0, 0); rainI.setMatrixAt(i, _m4); } rainI.instanceMatrix.needsUpdate = true;
    },
    read() {
      const o = curD(); if (!o) return []; const s = st.S;
      return [["ET₀ (FAO-56 ПМ)", nf(o.r.ET0, 2), "мм/хоног"], ["Rn / Rs", `${nf(o.r.Rn, 1)} / ${nf(o.r.Rs, 1)}`, "МДж/м²·хоног"], ["Kc · Ks", `${nf(o.kc, 2)} · ${nf(o.Ks, 2)}`], ["ETc adj / лизиметр", `${nf(o.ETa, 2)} / ${nf(o.etL, 2)}`, "мм/хоног"],
        ["Dr / RAW / TAW", `${nf(o.Dr, 0)} / ${nf(o.RAW, 0)} / ${nf(o.TAW, 0)}`, "мм"], ["Үндэсний гүн Zr", nf(o.Zr, 2), "м"], ["Хур тунадас / усалгаа (нэт)", `${nf(o.P, 1)} / ${nf(o.I, 0)}`, "мм"],
        ["Лизиметрийн масс", sp(lysMass(), 1), "кг"], ["Улирлын Σ усалгаа (брутто)", nf(s.days.slice(0, st.d + 1).reduce((a, d) => a + d.Ig, 0), 0), "мм"]];
    },
    busy: () => st.run,
    snap: () => ({ d: st.d, run: st.run, rec: st.rec }),
    load(s) { if (!s) return; if (!st.S) st.S = simulate(); st.d = clamp(s.d | 0, 0, st.S.days.length - 1); st.frac = 0; st.run = !!s.run; st.rec = s.rec || 0; showDay(); plotAll(); X.act("run", { n: st.run ? "Түр зогсоох" : "Улирлыг гүйлгэх", icon: st.run ? "pause" : "play", on: st.run }); },
    dispose() { xtex.dispose(); for (const k in PG) if (plants.geometry !== PG[k]) PG[k].dispose(); },
  };
};

/* ======================= drip — дуслын шугамын гидравлик, жигд байдал, аяганы туршилт ======================= */
MODES.drip = (X) => {
  const EM = {
    pc: { n: "Даралт тохируулагчтай (PC), x ≈ 0.03", x: 0.03, c: "#7c3aed" },
    turb: { n: "Лабиринт (турбулент), x = 0.50", x: 0.5, c: "#111827" },
    lam: { n: "Бичил хоолой (ламинар), x = 0.80", x: 0.8, c: "#0f766e" },
  };
  const DIA = { 16: { n: "Ø16 мм (ID 13.6 мм)", id: 13.6, le: 0.15 }, 20: { n: "Ø20 мм (ID 17.4 мм)", id: 17.4, le: 0.12 }, 25: { n: "Ø25 мм (ID 21.8 мм)", id: 21.8, le: 0.1 } };
  const HREF = 10, HPC = 7, NMAX = 1500, NC = 16, SPEED = 90; // h_ref = 10 м (1 бар), PC тохируулгын доод босго 7 м
  // q(h) — нэрлэсэн q_n (h_ref = 10 м үед), л/ц
  function qEm(type, qn, h) {
    if (!(h > 0)) return 0;
    if (type === "pc") return h >= HPC ? qn * (h / HREF) ** 0.03 : qn * (HPC / HREF) ** 0.03 * (h / HPC) ** 0.5;
    return qn * (h / HREF) ** EM[type].x;
  }
  // үйлдвэрлэлийн хэлбэлзэл (CV) ба бөглөрлийн санамсаргүй тоонууд — тогтмол үр (давтагдах)
  const RV = rng(31), UV = new Float64Array(NMAX), GV = new Float64Array(NMAX), CF = new Float64Array(NMAX);
  for (let i = 0; i < NMAX; i++) { GV[i] = clamp(gss(RV), -3, 3); UV[i] = RV(); CF[i] = 0.12 + 0.6 * RV(); }
  const st = { run: false, t: 0, vol: new Float64Array(NC), meas: null, sel: -1, rec: 0, S: null, gS: gate(6), cup: null };
  const hs = new Float64Array(NMAX), qs = new Float64Array(NMAX), qh = new Float64Array(NMAX);
  function solve(P = X.p) {
    const L = P.L, s = P.s, N = Math.max(2, Math.min(NMAX, Math.round(L / s))), D = DIA[P.D].id / 1000, A = Math.PI * D * D / 4, nu = 1.0e-6, le = DIA[P.D].le, S = P.slope / 100, cl = P.clog / 100, cv = P.cv;
    const mult = (i) => Math.max(0, 1 + cv * GV[i]) * (UV[i] < cl ? CF[i] : 1);
    const hfOf = (Ql, Ls) => { if (Ql <= 0) return 0; const V = Ql / 3.6e6 / A, Re = V * D / nu, f = Re < 2000 ? 64 / Math.max(Re, 1) : 0.316 * Re ** -0.25; return f * (Ls + le) / D * V * V / (2 * GRAV); };
    let hfTot = 0;
    // урсгалын дагуу алхам (оролтоос): Q_in-г төгсгөлд Q = 0 болтол хоёр хуваах аргаар олно (бүх тохиолдолд тогтвортой)
    const march = (Qin, store) => { let h = P.h0, Q = Qin; hfTot = 0;
      for (let i = 0; i < N; i++) { const hf = hfOf(Q, s); hfTot += hf; h -= hf + S * s; const qe = qEm(P.type, P.qn, h), qi = qe * mult(i); if (store) { hs[i] = h; qs[i] = qi; qh[i] = qe; } Q -= qi; }
      return Q; };
    let lo = 0, hi = N * qEm(P.type, P.qn, P.h0 + Math.abs(S) * L + 5) * 1.6 + 1;
    for (let k = 0; k < 64; k++) { const mid = (lo + hi) / 2; if (march(mid, false) > 0) hi = mid; else lo = mid; }
    const r = { Q: (lo + hi) / 2, h0: P.h0 }; march(r.Q, true);
    let qmin = 1e9, qmax = 0, qsum = 0, hmin = 1e9, hmax = -1e9, qhmin = 1e9, qhsum = 0;
    for (let i = 0; i < N; i++) { qmin = Math.min(qmin, qs[i]); qmax = Math.max(qmax, qs[i]); qsum += qs[i]; hmin = Math.min(hmin, hs[i]); hmax = Math.max(hmax, hs[i]); qhmin = Math.min(qhmin, qh[i]); qhsum += qh[i]; }
    const qavg = qsum / N, qha = qhsum / N;
    // Кристиансен F (m = 1.852, Хазен–Уильямс C = 150)
    const m = 1.852, Fc = 1 / (m + 1) + 1 / (2 * N) + Math.sqrt(m - 1) / (6 * N * N), Qls = r.Q / 3600, J = 1.212e12 * (Qls / 150) ** 1.852 * DIA[P.D].id ** -4.87;
    const hfF = Fc * J * L / 100;
    const EUd = Math.max(0, 100 * (1 - 1.27 * cv / 1) * (qhmin / Math.max(1e-9, qha))); // Келлер–Кармели (нэг ургамалд 1 дуслууруулагч)
    // бүх дуслууруулагчаар (онолын) CU, EU_lq
    const srt = Array.from(qs.subarray(0, N)).sort((a, b) => a - b), lq = srt.slice(0, Math.max(1, Math.round(N / 4))).reduce((a, b) => a + b, 0) / Math.max(1, Math.round(N / 4));
    let ad = 0; for (let i = 0; i < N; i++) ad += Math.abs(qs[i] - qavg);
    return { N, Q: r.Q, h0c: r.h0, hE: hs[N - 1], hfDW: hfTot, hfF, Fc, J, qmin, qmax, qavg, hmin, hmax, qvar: qmax > 0 ? (qmax - qmin) / qmax : 0, EUd, EUall: qavg > 0 ? lq / qavg * 100 : 0, CUall: qavg > 0 ? Math.max(0, 100 * (1 - ad / (N * qavg))) : 0, L: P.L, s: P.s, S: P.slope };
  }
  const cupIdx = (N) => Array.from({ length: NC }, (_, j) => clamp(Math.round((j + 0.5) / NC * N - 0.5), 0, N - 1));

  /* ---- 3D ---- */
  const LX0 = -6.6, LX1 = 6.9, LZ = 0.2, LY = 1.55, CUPZ = LZ, CR = 0.2, CH = 0.5;
  const lyAt = (x) => LY + X.p.slope * 0.1 * (x - LX0) / (LX1 - LX0);
  const latM = own(X, "#1f2937", { r: 0.45 }), lat = X.add(mesh(new T.CylinderGeometry(1, 1, 1, 14).translate(0, 0.5, 0), latM), 0, 0, 0);
  X.tag(lat, "Дуслын шугам (PE), дотор диаметр ба урт нь параметрээс");
  const supX = [-6.1, -3.4, -0.8, 1.8, 4.4, 6.7], sups = supX.map((x) => { const r = X.add(mesh(new T.CylinderGeometry(0.03, 0.03, 1, 8).translate(0, 0.5, 0), own(X, "#94a3b8", { m: 0.6, r: 0.3 })), x, 0, LZ - 0.32);
    X.add(X.cyl(0.18, 0.2, 0.05, "#475569"), x, 0, LZ - 0.32); const arm = X.add(X.box(0.04, 0.04, 0.34, "#94a3b8", { m: 0.6 }), x, 0, LZ - 0.15); return { r, arm, x }; });
  const emM = own(X, EM.pc.c, { r: 0.5 }), emClog = own(X, "#92400e", { r: 0.7 }), emits = [];
  const cupM = own(X, "#e0f2fe", { op: 0.35, r: 0.1, side: true }), cupW = own(X, "#3b8fd6", { op: 0.8, r: 0.15 }), cups = [];
  for (let j = 0; j < NC; j++) {
    const e = X.add(mesh(new T.CylinderGeometry(0.05, 0.05, 0.16, 12), emM), 0, 0, LZ); e.rotation.z = Math.PI / 2; emits.push(e);
    const g = new T.Group(); X.add(g, 0, 0, CUPZ);
    const body = X.cyl(CR, CR * 0.82, CH, cupM, { open: true, seg: 20 }); body.renderOrder = 2; g.add(body); g.add(X.cyl(CR * 0.82, CR * 0.82, 0.02, cupM, { seg: 20 }));
    const w = mesh(new T.CylinderGeometry(CR * 0.95, CR * 0.8, 1, 18).translate(0, 0.5, 0), cupW); w.position.y = 0.02; w.scale.y = 0.001; g.add(w);
    cups.push({ g, w }); X.tag(body, `Аяга №${j + 1}`, () => pickCup(j));
  }
  const ND = NC * 3, dropM = own(X, "#7cc4f0", { op: 0.85, r: 0.1 }), drops = new T.InstancedMesh(new T.SphereGeometry(0.03, 8, 6), dropM, ND); drops.frustumCulled = false; X.add(drops, 0, 0, 0);
  const dph = new Float64Array(ND).map((_, i) => (i % 3) / 3);
  const endCap = X.add(X.cyl(0.075, 0.075, 0.16, "#dc2626", { r: 0.5 }), 0, 0, LZ); endCap.rotation.z = Math.PI / 2; X.tag(endCap, "Шугамын төгсгөлийн угаах хавхлага (бөглөө)");
  // оролтын хэсэг: хангамжийн хоолой → хаалт → шүүлтүүр → даралт тохируулагч → усны тоолуур → манометр → шугам
  const IX = -7.35, IY = 0.32;
  X.add(X.tube([[IX, IY, -3.35], [IX, IY, LZ - 0.12], [IX, IY + 0.12, LZ], [IX, LY - 0.12, LZ], [IX + 0.12, LY, LZ], [LX0, LY, LZ]], 0.055, "#2563eb", { seg: 90 }), 0, 0, 0);
  [-3.0, -1.6, -0.4].forEach((z) => X.add(X.box(0.3, IY - 0.05, 0.16, "#64748b"), IX, 0, z));
  const valve = new T.Group(); X.add(valve, IX, IY, -2.55); valve.add(X.cyl(0.1, 0.1, 0.26, "#b91c1c", { m: 0.4 }).rotateX(Math.PI / 2)); const lever = X.box(0.05, 0.04, 0.42, "#dc2626"); lever.position.set(0, 0.1, 0.1); valve.add(lever);
  X.tag(valve, "Хаалт — нээх / хаах (туршилт)", () => toggleTest());
  const filt = X.add(X.cyl(0.16, 0.16, 0.5, "#1d4ed8", { r: 0.4 }), IX, IY - 0.25, -1.9); X.tag(filt, "Дискэн шүүлтүүр 120 меш (130 мкм)");
  const reg = X.add(X.cyl(0.11, 0.11, 0.3, "#facc15", { r: 0.4 }), IX, IY - 0.15, -1.15); X.tag(reg, "Даралт тохируулагч (оролтын h₀)");
  const met = X.device({ w: 0.62, h: 0.34, d: 0.3, color: "#e5e7eb", screen: { w: 0.56, h: 0.2, y: 0.2, px: 300, bg: "#0b1a12" } }); X.add(met.g, IX, IY - 0.17, -0.45); met.g.rotation.y = Math.PI / 2; X.tag(met.g, "Усны тоолуур (зарцуулалт, нийлбэр эзлэхүүн)");
  function gauge(x, y, z, ry, name) {
    const g = new T.Group(); X.add(g, x, y, z); g.rotation.y = ry;
    const bz = X.cyl(0.24, 0.24, 0.08, "#374151", { m: 0.6 }); bz.rotation.x = Math.PI / 2; bz.position.z = -0.04; g.add(bz);
    const [cv, c] = canvas(128, 128), tx = ctex(cv, true), face = mesh(new T.CircleGeometry(0.21, 32), new T.MeshBasicMaterial({ map: tx, toneMapped: false })); face.position.z = 0.005; g.add(face);
    X.tag(face, name);
    return { g, tx, set(h, max) { c.fillStyle = "#f8fafc"; c.beginPath(); c.arc(64, 64, 63, 0, TAU); c.fill(); const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
      for (let i = 0; i <= 10; i++) { const a = lerp(a0, a1, i / 10); line(c, 64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50, 64 + Math.cos(a) * (i % 5 ? 44 : 38), 64 + Math.sin(a) * (i % 5 ? 44 : 38), i % 5 ? 1.5 : 3, "#0f172a"); if (i % 5 === 0) txt(c, nf(max * i / 10 / 10, 1), 64 + Math.cos(a) * 28, 64 + Math.sin(a) * 28, { f: F(12), a: "center", c: "#334155" }); }
      txt(c, "бар", 64, 92, { f: F(12), a: "center", c: "#64748b" }); txt(c, nf(h / 10.2, 2), 64, 108, { f: MONO(14), a: "center", c: "#0f172a" });
      const a = lerp(a0, a1, clamp(h / max, 0, 1)); line(c, 64, 64, 64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46, 3, "#dc2626"); c.fillStyle = "#111827"; c.beginPath(); c.arc(64, 64, 5, 0, TAU); c.fill(); tx.needsUpdate = true; } };
  }
  const gIn = gauge(IX, LY + 0.35, LZ + 0.05, 0.5, "Оролтын манометр (0–4 бар)"); X.add(X.cyl(0.02, 0.02, 0.22, "#94a3b8"), IX, LY + 0.02, LZ);
  const gEnd = gauge(0, 0, 0, -0.5, "Төгсгөлийн манометр"), gEndStem = X.add(X.cyl(0.02, 0.02, 0.22, "#94a3b8"), 0, 0, LZ);
  const cyl = X.vessel("cyl", { r: 0.24, h: 2.6, color: "#7cc4f0", level: 0, marks: 50, every: 10, markLabels: (i) => i * 40 }); X.add(cyl.g, -3.8, 0, 2.4); X.tag(cyl.g, "Хэмжүүрийн цилиндр 2000 мл — сонгосон аяганы ус", () => {});
  // шошго
  const lbIn = X.label("", [IX + 1.9, LY + 0.95, LZ - 0.2], { cls: "big" }), lbEnd = X.label("", [LX1 - 1.0, LY + 0.8, LZ], { cls: "big" }), lbCyl = X.label("", [-3.8, 2.95, 2.4], { cls: "hot" }), lbSc = X.label("", [0, 0.05, 1.6]);
  let lastS = null; const setCyl = (t) => { setL(lbCyl, t); lbCyl.show(!!t); };
  function layout() {
    const S = st.S, idx = cupIdx(S.N);
    seg(lat, LX0, lyAt(LX0), LZ, LX1, lyAt(LX1), LZ); lat.scale.x = lat.scale.z = DIA[X.p.D].id / 1000 * 2.6;
    sups.forEach((u) => { const y = lyAt(u.x); u.r.scale.y = y - 0.06; u.arm.position.y = y - 0.08; });
    idx.forEach((i, j) => { const x = LX0 + (i + 1) / S.N * (LX1 - LX0); emits[j].position.set(x, lyAt(x), LZ); emits[j].material = UV[i] < X.p.clog / 100 ? emClog : emM; cups[j].g.position.x = x; cups[j].x = x; cups[j].i = i; });
    endCap.position.set(LX1 + 0.08, lyAt(LX1), LZ);
    gEnd.g.position.set(LX1 - 0.12, lyAt(LX1) + 0.35, LZ + 0.05); gEndStem.position.set(LX1 - 0.12, lyAt(LX1) + 0.02, LZ);
    emM.color.copy(X.col(EM[X.p.type].c));
    const mx = 40; gIn.set(X.p.h0, mx); gEnd.set(Math.max(0, S.hE), mx);
    setL(lbIn, `h₀ = ${nf(X.p.h0, 1)} м · Q = ${sp(S.Q, 0)} л/ц`); setL(lbEnd, `h_L = ${nf(S.hE, 2)} м`);
    setL(lbSc, `Шугам: L = ${X.p.L} м, ${S.N} дуслууруулагч (s = ${nf(X.p.s, 2)} м); аяга 16 цэгт · масштаб 1 : ${nf(X.p.L / 1.35, 0)}`);
  }
  function recompute() { st.S = solve(); st.idx = cupIdx(st.S.N); layout(); st.chFull = true; }
  function pickCup(j) { st.sel = j; const v = st.vol[j]; cyl.setLevel(v / 2000); setCyl(`Аяга №${j + 1}: ${nf(v, 0)} мл`); X.step(4); }
  function toggleTest(force) {
    const on = force != null ? force : !st.run; if (on === st.run) return;
    if (on && st.meas) { st.vol.fill(0); st.t = 0; st.meas = null; cups.forEach((c) => (c.w.scale.y = 0.001)); cyl.setLevel(0); setCyl(""); }
    st.run = on; lever.rotation.y = on ? -Math.PI / 2 : 0; X.act("test", { n: on ? "Хаах (туршилт зогсоох)" : "Усыг нээх (аяганы туршилт)", icon: on ? "stop" : "drop", on });
    if (on) X.step(3);
  }
  function measure() {
    if (st.run) toggleTest(false);
    if (st.t < 60) { X.note("Аяганд ус хангалттай цугларсангүй — усыг нээж дор хаяж 1 минут (загварын хугацаагаар) ажиллуулна уу", true); return; }
    const R = rng(900 + st.rec), q = [], idx = cupIdx(st.S.N);
    for (let j = 0; j < NC; j++) { const V = Math.max(0, st.vol[j] + gss(R) * 1.5); q.push([j, (idx[j] + 1) * X.p.s, V, V / 1000 / (st.t / 3600)]); }
    const qa = q.reduce((a, r) => a + r[3], 0) / NC, srt = q.map((r) => r[3]).sort((a, b) => a - b), lq = (srt[0] + srt[1] + srt[2] + srt[3]) / 4, ad = q.reduce((a, r) => a + Math.abs(r[3] - qa), 0);
    const sd = Math.sqrt(q.reduce((a, r) => a + (r[3] - qa) ** 2, 0) / (NC - 1));
    st.meas = { q, qa, lq, EU: qa > 0 ? lq / qa * 100 : 0, CU: qa > 0 ? Math.max(0, 100 * (1 - ad / (NC * qa))) : 0, qvar: srt[NC - 1] > 0 ? (srt[NC - 1] - srt[0]) / srt[NC - 1] : 0, CVf: qa > 0 ? sd / qa : 0, t: st.t };
    const M = st.meas, S = st.S, cls = M.EU >= 90 ? "маш сайн" : M.EU >= 80 ? "сайн" : M.EU >= 70 ? "дунд" : "муу";
    X.row([EM[X.p.type].n.split(" (")[0].split(",")[0], nf(X.p.h0, 1), String(X.p.L), nf(X.p.slope, 1), X.p.clog + " %", nf(M.qa, 2), nf(srt[0], 2), pc(M.qvar, 1), nf(S.EUd, 1), nf(M.EU, 1), nf(M.CU, 1)]); st.rec++;
    X.step(4); if (X.p.clog > 0) X.step(5); st.chFull = true;
    X.result(`Аяганы туршилт (${nf(M.t / 60, 0)} мин, 16 аяга): q̄ = <b>${nf(M.qa, 2)} л/ц</b>, доод дөрөвний дундаж ${nf(M.lq, 2)} л/ц → талбайн <b>EU = ${nf(M.EU, 1)} %</b> (${cls}, ASABE EP458), Кристиансений <b>CU = ${nf(M.CU, 1)} %</b>, q<sub>var</sub> = ${pc(M.qvar, 1)} (≤ 10 % — сайн, &gt; 20 % — хүлээн зөвшөөрөхгүй), CV<sub>талбай</sub> = ${nf(M.CVf, 3)}. Тооцоот EU (Келлер–Кармели) = ${nf(S.EUd, 1)} %; шугамын даралтын алдагдал: алхамт Дарси–Вейсбах ${nf(S.hfDW, 2)} м, Кристиансен F = ${nf(S.Fc, 3)} → ${nf(S.hfF, 2)} м.`);
  }
  /* ---- график ---- */
  const CHC = {
    q: { x: "шугамын дагуух зай, м", y: "дуслууруулагчийн зарцуулалт q, л/ц", type: "both", series: [{ n: "Тооцоо (бүх дуслууруулагч)", c: "#2563eb" }, { n: "Аяга (хэмжилт)", c: "#e11d48" }] },
    h: { x: "шугамын дагуух зай, м", y: "даралт h, м", type: "line", series: [{ n: "Даралт h", c: "#2563eb" }, { n: "Пьезометрийн шугам h + z", c: "#7c3aed" }, { n: "Газрын түвшин z", c: "#a16207" }] },
    qh: { x: "даралт h, м", y: "q, л/ц", type: "line", series: [{ n: "PC", c: EM.pc.c }, { n: "Турбулент x=0.5", c: "#64748b" }, { n: "Ламинар x=0.8", c: EM.lam.c }, { n: "Ажлын муж", c: "#e11d48" }] },
  };
  function drawChart() {
    const v = X.p.chart, S = st.S; X.chartCfg(Object.assign({}, CHC[v], { lines: [], xr: undefined, yr: undefined })); X.plotClear();
    if (v === "q") { const a = [], k = Math.max(1, Math.ceil(S.N / 100)); for (let i = 0; i < S.N; i += k) a.push([(i + 1) * X.p.s, qs[i]]); a.push([S.N * X.p.s, qs[S.N - 1]]); X.plotSet(0, a);
      if (st.meas) X.plotSet(1, st.meas.q.map((r) => [r[1], r[3]])); X.chartCfg({ xr: [0, X.p.L], yr: [0, Math.max(0.5, S.qmax * 1.15)], lines: [{ y: X.p.qn, n: "q_n", c: "#94a3b8" }] }); }
    else if (v === "h") { const a = [], b = [], c = [], k = Math.max(1, Math.ceil(S.N / 120)), sl = X.p.slope / 100;
      a.push([0, X.p.h0]); b.push([0, X.p.h0]); c.push([0, 0]);
      for (let i = 0; i < S.N; i += k) { const x = (i + 1) * X.p.s; a.push([x, hs[i]]); b.push([x, hs[i] + sl * x]); c.push([x, sl * x]); }
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c); X.chartCfg({ xr: [0, X.p.L], lines: [{ y: HPC, n: "PC босго 7 м", c: "#7c3aed" }] }); }
    else { for (const [j, t] of [[0, "pc"], [1, "turb"], [2, "lam"]]) { const a = []; for (let h = 0.5; h <= 40.01; h += 0.5) a.push([h, qEm(t, X.p.qn, h)]); X.plotSet(j, a); }
      const a = []; for (let h = Math.max(0.5, S.hmin); h <= S.hmax + 1e-9; h += Math.max(0.05, (S.hmax - S.hmin) / 20)) a.push([h, qEm(X.p.type, X.p.qn, h)]); if (a.length < 2) a.push([S.hmax, qEm(X.p.type, X.p.qn, S.hmax)]); X.plotSet(3, a);
      X.chartCfg({ xr: [0, 40], lines: [{ x: S.hmin, n: "h_min", c: "#e11d48" }, { x: S.hmax, n: "h_max", c: "#e11d48" }] }); }
  }

  return {
    title: "Дуслын шугам — q = k·hˣ, даралтын алдагдал (Дарси–Вейсбах, Кристиансен F), налуу, жигд байдал EU, бөглөрөл",
    goal: "Дуслын усалгааны <b>шугамын</b> (lateral) дагуух даралт ба дуслууруулагчийн зарцуулалтын хуваарилалтыг <b>алхамт гидравлик тооцоогоор</b> (Дарси–Вейсбах, Блазиус) тодорхойлж <b>Кристиансений F</b> аргатай харьцуулах; даралт тохируулагчтай (PC) ба энгийн дуслууруулагч, налуу, үйлдвэрлэлийн хэлбэлзэл, <b>бөглөрлийн</b> нөлөөг <b>аяганы туршилтаар</b> хэмжиж EU, CU, q<sub>var</sub>-аар үнэлэх.",
    kit: ["Дуслын шугам Ø16/20/25 мм PE, шугаман дуслууруулагчтай", "Хаалт, дискэн шүүлтүүр 120 меш, даралт тохируулагч", "Усны тоолуур, 2 манометр (оролт, төгсгөл, 0–4 бар)", "Налуу тохируулах тулгуур (±3 %)", "16 цуглуулах аяга, 2000 мл хэмжүүрийн цилиндр, секундомер", "Хүчил угаалгын уусмал (HCl/H₃PO₄, pH 2–3)"],
    theory: `<p><b>Дуслууруулагч:</b> q = k·h<sup>x</sup>; x — даралтын илтгэгч: PC ≈ 0–0.1, турбулент (лабиринт) ≈ 0.5, ламинар ≈ 0.8–1. PC дуслууруулагч h ≥ 7 м үед q ≈ q<sub>n</sub>.</p>
<p><b>Шугамын даралт</b> (оролтоос төгсгөл рүү алхамт): h<sub>i</sub> = h<sub>i−1</sub> − h<sub>f,i</sub> − S·s, Q<sub>i</sub> = Q<sub>i−1</sub> − q<sub>i</sub>; h<sub>f</sub> = f·(s + l<sub>e</sub>)/D·V²/2g, f = 0.316·Re<sup>−0.25</sup> (Блазиус, Re &gt; 2000), 64/Re (ламинар); l<sub>e</sub> — дуслууруулагчийн орон нутгийн алдагдлын эквивалент урт. Оролтын зарцуулалт Q<sub>0</sub>-г төгсгөлд Q = 0 болохоор хоёр хуваах аргаар олно (оролтын даралт h<sub>0</sub> өгөгдсөн).</p>
<p><b>Кристиансен:</b> h<sub>f</sub> = F·J·L, F = 1/(m+1) + 1/(2N) + √(m−1)/(6N²), m = 1.852; J (м/100 м) = 1.212·10¹²(Q/C)<sup>1.852</sup>D<sup>−4.87</sup> (Q л/с, D мм, C = 150).</p>
<p><b>Жигд байдал:</b> q<sub>var</sub> = (q<sub>max</sub> − q<sub>min</sub>)/q<sub>max</sub>; EU (Келлер–Кармели) = 100(1 − 1.27·CV/√n)·q<sub>min</sub>/q<sub>a</sub>; талбайн EU = q<sub>lq</sub>/q<sub>a</sub>·100 (доод дөрөвний дундаж); CU = 100(1 − Σ|q − q̄|/(n·q̄)). Шаардлага: EU ≥ 90 % маш сайн, 80–90 % сайн; Δh ≤ 20 % h<sub>0</sub> (x = 0.5 үед q<sub>var</sub> ≈ 10 %).</p>`,
    safety: "Шугамыг 4 бараас дээш даралтад бүү оруул (холбоос мултарна). Хүчил угаалгын үед хамгаалалтын нүдний шил, бээлий өмсөж, хүчлийг ус руу (усыг хүчил рүү биш) нэмнэ; угаасны дараа шугамыг цэвэр усаар зайлна. Цахилгаан насосны залгуурыг устай хэсгээс хол байлгана.",
    steps: ["Дуслууруулагчийн төрөл, шугамын диаметр, урт, алхмыг сонгох", "Оролтын даралтыг тохируулж шугамын даралт, зарцуулалтын хуваарилалтыг тооцож Кристиансений F-ээр шалгах", "Налуугийн нөлөөг (өгсүүр/уруудуу) судлах", "Аяганы туршилт: усыг нээж аягануудад ус цуглуулах", "Аяга бүрийг хэмжиж EU, CU, q_var тооцох", "Бөглөрөл ба хүчил угаалгын нөлөө, PC ба энгийн дуслууруулагчийг харьцуулах"],
    params: [
      { k: "type", n: "Дуслууруулагч", opts: Object.keys(EM).map((k) => [k, EM[k].n]), v: "turb" },
      { k: "qn", n: "Нэрлэсэн зарцуулалт q_n (1 бар)", opts: [[1, "1.0 л/ц"], [1.6, "1.6 л/ц"], [2, "2.0 л/ц"], [4, "4.0 л/ц"]], v: 2 },
      { k: "h0", n: "Оролтын даралт h₀", u: "м", min: 3, max: 30, step: 0.5, v: 10 },
      { k: "L", n: "Шугамын урт L", u: "м", min: 20, max: 300, step: 10, v: 80 },
      { k: "s", n: "Дуслууруулагчийн алхам s", u: "м", min: 0.2, max: 1.0, step: 0.1, v: 0.3 },
      { k: "D", n: "Шугамын диаметр", opts: Object.keys(DIA).map((k) => [+k, DIA[k].n]), v: 16 },
      { k: "slope", n: "Налуу (+ өгсүүр төгсгөл рүү)", u: "%", min: -3, max: 3, step: 0.5, v: 0 },
      { k: "cv", n: "Үйлдвэрлэлийн CV", min: 0.02, max: 0.1, step: 0.01, v: 0.04, fmt: (v) => v.toFixed(2) },
      { k: "clog", n: "Бөглөрсөн дуслууруулагч", u: "%", min: 0, max: 40, step: 2, v: 0 },
      { k: "chart", n: "График", opts: [["q", "Зарцуулалт шугамын дагуу"], ["h", "Даралт ба пьезометрийн шугам"], ["qh", "q–h муруй (3 төрөл)"]], v: "q" },
    ],
    actions: [{ k: "test", n: "Усыг нээх (аяганы туршилт)", icon: "drop", pri: true }, { k: "meas", n: "Аягануудыг хэмжих", icon: "rec" }, { k: "acid", n: "Хүчлээр угаах", icon: "flask" }, { k: "cmp", n: "Төрлүүдийг харьцуулах", icon: "shuffle" }],
    chart: CHC.q,
    cols: ["Төрөл", "h₀, м", "L, м", "Налуу, %", "Бөглөрөл", "q̄, л/ц", "q_min", "q_var", "EU тооц., %", "EU талб., %", "CU, %"],
    view: { pos: [-0.3, 5.8, 14.2], target: [-0.3, 1.0, 0.3] },
    reset() { st.run = false; st.t = 0; st.vol.fill(0); st.meas = null; st.sel = -1; recompute(); cups.forEach((c) => (c.w.scale.y = 0.001)); cyl.setLevel(0); setCyl(""); drawChart(); toggleTest(false); X.act("test", { n: "Усыг нээх (аяганы туршилт)", icon: "drop", on: false }); X.result(null); },
    onParam(k) {
      if (k === "chart") { st.chFull = true; return; }
      recompute(); if (st.meas) { st.meas = null; }
      if (k === "type" || k === "D" || k === "L" || k === "s" || k === "qn") X.step(0); if (k === "h0") X.step(1); if (k === "slope") X.step(2); if (k === "clog") X.step(5);
    },
    onAction(k) {
      if (k === "test") toggleTest();
      else if (k === "meas") measure();
      else if (k === "acid") { const c0 = X.p.clog; if (c0 <= 0) { X.note("Бөглөрөл алга — угаах шаардлагагүй"); return; } X.setParam("clog", Math.round(c0 * 0.25 / 2) * 2); recompute(); X.step(5);
        X.note(`Хүчил угаалга (pH 2–3, 30–60 мин): бөглөрөл ${c0} % → ${X.p.clog} % (кальцийн карбонатын хурдас уусна, органик/элсний бөглөрөл үлдэнэ)`); }
      else if (k === "cmp") { const save = X.p.type; for (const t of Object.keys(EM)) { const S = solve(Object.assign({}, X.p, { type: t })); X.row([EM[t].n.split(" (")[0].split(",")[0] + " (тооцоо)", nf(X.p.h0, 1), String(X.p.L), nf(X.p.slope, 1), X.p.clog + " %", nf(S.qavg, 2), nf(S.qmin, 2), pc(S.qvar, 1), nf(S.EUd, 1), nf(S.EUall, 1), nf(S.CUall, 1)]); }
        X.p.type = save; recompute(); X.step(5); X.chartCfg({}); X.setParam("chart", "qh"); st.chFull = true;
        X.result(`Ижил нөхцөлд (h₀ = ${X.p.h0} м, L = ${X.p.L} м, налуу ${X.p.slope} %): PC дуслууруулагч h ≥ 7 м мужид даралтын алдагдлаас бараг хамаардаггүй (x ≈ 0.03) тул урт ба налуу шугамд жигд байдал хамгийн өндөр; ламинар (x = 0.8) хамгийн мэдрэмтгий. PC-ийн давуу тал нь оролтын даралт h₀ ≥ h_min + Δh байхад л хадгалагдана.`); }
    },
    tick(dt) {
      const S = st.S, idx = st.idx || (st.idx = cupIdx(S.N)), gs = st.gS(dt);
      if (st.run) { const dts = dt * SPEED; st.t += dts; for (let j = 0; j < NC; j++) { st.vol[j] = Math.min(1950, st.vol[j] + qs[idx[j]] * dts / 3.6); cups[j].w.scale.y = Math.max(0.001, st.vol[j] / 2000 * (CH - 0.06)); } if (st.sel >= 0 && gs) pickCup(st.sel); if (st.t >= 1800) { toggleTest(false); X.note("Туршилт 30 минут үргэлжиллээ — хаалтыг хаав. Аягануудыг хэмжинэ үү"); X.step(3); } }
      // дусал: давтамж ∝ q
      for (let j = 0; j < NC; j++) { const q = qs[idx[j]], x = cups[j].x ?? 0, y0 = lyAt(x) - 0.06, y1 = 0.04 + cups[j].w.scale.y;
        for (let k = 0; k < 3; k++) { const i = j * 3 + k; if (st.run && q > 0.02) { dph[i] += dt * (0.5 + q * 0.5); if (dph[i] >= 1) dph[i] -= 1; const t = dph[i], y = y0 - (y0 - y1) * t * t; _m4.makeTranslation(x, y, LZ); } else _m4.makeScale(0, 0, 0); drops.setMatrixAt(i, _m4); } }
      drops.instanceMatrix.needsUpdate = true;
      if (gs || st.chFull) { met.scr.set([`Q ${sp(st.run ? S.Q : 0, 0)} л/ц`, `V ${nf(S.Q * st.t / 3600 / 1000, 3)} м³ · ${nf(st.t / 60, 1)} мин`]); }
      if (st.chFull) { st.chFull = false; drawChart(); }
    },
    read() {
      const S = st.S; if (!S) return [];
      return [["Дуслууруулагчийн тоо N", String(S.N)], ["Оролтын зарцуулалт Q", sp(S.Q, 0), "л/ц"], ["Төгсгөлийн даралт h_L", nf(S.hE, 2), "м"], ["h_min / h_max", `${nf(S.hmin, 2)} / ${nf(S.hmax, 2)}`, "м"],
        ["Алдагдал: алхамт ДВ / Кристиансен", `${nf(S.hfDW, 2)} / ${nf(S.hfF, 2)}`, "м"], ["q_min / q̄ / q_max", `${nf(S.qmin, 2)} / ${nf(S.qavg, 2)} / ${nf(S.qmax, 2)}`, "л/ц"], ["q_var", pc(S.qvar, 1)], ["EU тооцоот (К–К)", nf(S.EUd, 1), "%"],
        ["Туршилтын хугацаа", nf(st.t / 60, 1), "мин"], ["EU / CU (аяга)", st.meas ? `${nf(st.meas.EU, 1)} / ${nf(st.meas.CU, 1)}` : "—", "%"]];
    },
    busy: () => st.run,
    snap: () => ({ run: st.run, t: st.t, v: Array.from(st.vol, (v) => +v.toFixed(1)), rec: st.rec }),
    load(s) { if (!s) return; recompute(); st.t = +s.t || 0; (s.v || []).forEach((v, j) => { if (j < NC) { st.vol[j] = +v || 0; cups[j].w.scale.y = Math.max(0.001, st.vol[j] / 2000 * (CH - 0.06)); } }); st.rec = s.rec || 0; toggleTest(!!s.run); },
    dispose() { gIn.tx.dispose(); gEnd.tx.dispose(); },
  };
};

/* ======================= sprk — шүршигчийн жигд байдал (катч-кан), төвийн тэнхлэгт машин ======================= */
MODES.sprk = (X) => {
  const CD = 0.96, NG = 8, TEST_H = 1; // аяганы тор 8×8, туршилтын хугацаа 1 ц
  const hOf = (kPa) => kPa / 9.81;
  const qNoz = (d, kPa) => CD * Math.PI / 4 * (d / 1000) ** 2 * Math.sqrt(2 * GRAV * hOf(kPa)) * 1000; // л/с
  const Rw = (d, kPa) => 1.25 * Math.sqrt(d * hOf(kPa)); // норгосон радиус, м (импакт шүршигч)
  // радиал тархалтын хэлбэр f(ρ): бага даралт — «цагираг», оновчтой — эллипс/гурвалжин, их даралт — төвд оргил
  function shape(pr) { const b = clamp((0.95 - pr) / 0.35, 0, 1), c = clamp((pr - 1.15) / 0.45, 0, 1);
    const f = (rho) => rho >= 1 ? 0 : (1 - rho * rho) ** 0.7 * (1 - 0.6 * b) + b * 1.7 * Math.exp(-(((rho - 0.78) / 0.14) ** 2)) * (1 - rho ** 8) + c * 2.4 * Math.exp(-((rho / 0.22) ** 2));
    let K = 0; for (let i = 0; i < 200; i++) { const r = (i + 0.5) / 200; K += f(r) * TAU * r / 200; } return { f, K }; }
  const Popt = (d) => 75 * d;
  function single(P = X.p) { const R = Rw(P.d, P.P), q = qNoz(P.d, P.P), sh = shape(P.P / Popt(P.d)); return { R, q, sh, C: q * 3600 / (R * R * sh.K) }; } // C·f(ρ) = мм/ц
  // салхины гажилт (салхи +x тийш): доош урсгалд шилжиж сунана, хөндлөн чиглэлд нарийсна; уурших/хийсэх алдагдал
  const WD = (u) => ({ dl: 0.05 * u, sa: 1 + 0.03 * u, sc: Math.max(0.55, 1 - 0.05 * u), loss: (1.5 + 1.8 * u) / 100 });
  function rateAt(sg, dx, dz, u) { const w = WD(u), R = sg.R, a = (dx - w.dl * R) / w.sa, c = dz / w.sc; return sg.C * sg.sh.f(Math.hypot(a, c) / R) / (w.sa * w.sc) * (1 - w.loss); }
  // торын аяганы гүн (мм/ц): нүд [0,S]×[0,L], шүршигчүүд — дөрвөлжин эсвэл гурвалжин (мөр бүр S/2 шилжинэ)
  function grid(P = X.p, S = P.S, L = P.S * (P.lay === "tri" ? Math.sqrt(3) / 2 : 1), out) {
    const sg = single(P), res = out || new Float64Array(NG * NG), n = Math.ceil(sg.R * 1.6 / Math.min(S, L)) + 1;
    for (let gy = 0; gy < NG; gy++) for (let gx = 0; gx < NG; gx++) { const x = (gx + 0.5) / NG * S, z = (gy + 0.5) / NG * L; let A = 0;
      for (let j = -n; j <= n + 1; j++) { const off = P.lay === "tri" && (j & 1) ? S / 2 : 0; for (let i = -n; i <= n + 1; i++) { const dx = x - (i * S + off), dz = z - j * L; if (dx * dx + dz * dz < sg.R * sg.R * 2.2) A += rateAt(sg, dx, dz, P.wind); } }
      res[gy * NG + gx] = A; }
    return { a: res, S, L, sg };
  }
  function stats(a) { const n = a.length; let m = 0; for (const v of a) m += v; m /= n; let ad = 0; for (const v of a) ad += Math.abs(v - m); const s = Array.from(a).sort((x, y) => x - y), k = Math.max(1, Math.round(n / 4)); let lq = 0; for (let i = 0; i < k; i++) lq += s[i]; lq /= k;
    return { m, CU: m > 0 ? Math.max(0, 100 * (1 - ad / (n * m))) : 0, DU: m > 0 ? lq / m * 100 : 0, mn: s[0], mx: s[n - 1] }; }
  /* ---- төвийн тэнхлэгт машин ---- */
  const DS = 2.75, RWP = 6, HWC = 130, NOZ = 0.198; const pipeID = (Lp) => (Lp > 450 ? 0.213 : Lp > 300 ? 0.162 : 0.141); // 8⅝″ / 6⅝″ / 5⅝″ // хошуу хоорондын зай, шүршлэгийн радиус, хоолойн ID, Хазен–Уильямс C, 1/128″
  function pivot(P = X.p) {
    const Lp = P.Lp, A = Math.PI * Lp * Lp, Qd = A * 6.5e-3 / (0.85 * 22 * 3600), n = Math.floor(Lp / DS), r = [], qr = [], dd = [], dn = [], num = [], qa = [], hn = [];
    for (let i = 1; i <= n; i++) { r.push(i * DS); qr.push(Qd * 2 * i * DS * DS / (Lp * Lp)); }
    const PIPE = pipeID(Lp), hTop = hOf(P.P) - 4.5, J = (Q) => 10.67 * Math.max(0, Q) ** 1.852 / (HWC ** 1.852 * PIPE ** 4.87);
    const press = (qs, slope) => { const h = []; let Q = qs.reduce((a, b) => a + b, 0), hh = hTop, rp = 0;
      for (let i = 0; i < n; i++) { hh -= J(Q) * (r[i] - rp) + slope / 100 * (r[i] - rp); rp = r[i]; let x = hh + 3; if (P.reg) x = x >= 10.5 + 1.5 ? 10.5 : Math.max(0, x - 1.5); h.push(Math.max(0, x)); Q -= qs[i]; }
      return h; };
    // хошуу сонгох (тэгш газар, нэрлэсэн даралт) → 1/128″ дугаарт тойруулна
    const hd = press(qr, 0); let fail = 0;
    for (let i = 0; i < n; i++) { const d = Math.sqrt(4 * qr[i] / (Math.PI * 0.95 * Math.sqrt(2 * GRAV * Math.max(0.5, hd[i])))) * 1000; dd.push(d); const k = clamp(Math.round(d / NOZ), 6, 64); num.push(k); dn.push(k * NOZ); }
    // туршилт (налуутай): бодит даралт ба зарцуулалт — 3 давталт
    let qs = qr.slice(), h = hd; for (let it = 0; it < 3; it++) { h = press(qs, P.slope); qs = dn.map((d, i) => 0.95 * Math.PI / 4 * (d / 1000) ** 2 * Math.sqrt(2 * GRAV * Math.max(0, h[i]))); }
    for (let i = 0; i < n; i++) { qa.push(qs[i]); hn.push(h[i]); if (qs[i] < 0.9 * qr[i]) fail++; }
    const Qa = qa.reduce((a, b) => a + b, 0), Tr = 0.015 * A / Qd, w = WD(P.wind * 0.5), cans = [];
    for (let rj = 6; rj <= Lp - 3; rj += 3) { let s = 0; for (let i = 0; i < n; i++) { const x = rj - r[i]; if (Math.abs(x) < RWP) s += qa[i] * 2 * Math.sqrt(RWP * RWP - x * x) / (Math.PI * RWP * RWP); } cans.push([rj, s * Tr / (TAU * rj) * 1000 * (1 - w.loss)]); }
    let sw = 0, swd = 0; for (const [rj, D] of cans) { sw += rj; swd += rj * D; } const Dw = swd / sw; let dev = 0; for (const [rj, D] of cans) dev += rj * Math.abs(D - Dw);
    const srt = cans.map((c) => c[1]).sort((a, b) => a - b), k = Math.max(1, Math.round(srt.length / 4)), lq = srt.slice(0, k).reduce((a, b) => a + b, 0) / k;
    return { Lp, A, Qd, Qa, n, PIPE, r, qr, dd, dn, num, qa, hn, hd, cans, Dw, CU: Math.max(0, 100 * (1 - dev / swd)), DU: lq / Dw * 100, Tr, fail, rate: Qd * 1000 * 3600 / (A) };
  }
  const st = { run: false, t: 0, G: null, PV: null, sw: null, done: false, rec: 0, pend: false, gO: gate(5), ang: 0 };
  /* ---- 3D: тогтмол шүршигчийн туршилтын талбай ---- */
  const turf = X.add(mesh(new T.PlaneGeometry(15.6, 6.8).rotateX(-Math.PI / 2), own(X, "#6fa24a", { r: 0.95 })), 0, 0.012, 0); X.tag(turf, "Туршилтын талбай (зүлэг)");
  const setG = new T.Group(), pivG = new T.Group(); X.add(setG, 0, 0, 0); X.add(pivG, 0, 0, 0);
  const MAXS = 8, risers = [];
  const jetM = own(X, "#cfe9ff", { op: 0.7, r: 0.1 }), NJ = 26, jets = new T.InstancedMesh(new T.SphereGeometry(0.04, 6, 4), jetM, MAXS * NJ); jets.frustumCulled = false; setG.add(jets);
  for (let i = 0; i < MAXS; i++) { const g = new T.Group(); setG.add(g); g.add(X.cyl(0.035, 0.035, 0.8, "#64748b", { m: 0.5 })); g.add(X.cyl(0.09, 0.09, 0.05, "#475569"));
    const head = new T.Group(); head.position.y = 0.8; g.add(head); head.add(X.cyl(0.05, 0.06, 0.14, "#b45309", { m: 0.6, r: 0.3 }));
    const noz = X.cyl(0.02, 0.025, 0.2, "#b45309", { m: 0.6 }); noz.rotation.z = -1.2; noz.position.set(0.05, 0.1, 0); head.add(noz);
    const arm = X.box(0.18, 0.02, 0.03, "#334155", { m: 0.5 }); arm.position.set(0.04, 0.16, 0.03); head.add(arm);
    X.tag(g, "Импакт шүршигч (босоо хоолой 0.5–1 м)"); risers.push({ g, head, arm, ph: i * 0.7 }); }
  const NCAN = NG * NG, canM = own(X, "#e5e7eb", { op: 0.55, r: 0.2 }), canW = own(X, "#3b82f6", { r: 0.2 }), canG = new T.CylinderGeometry(0.11, 0.1, 1, 12).translate(0, 0.5, 0);
  const cans = new T.InstancedMesh(canG, canM, NCAN), canWater = new T.InstancedMesh(new T.CylinderGeometry(0.095, 0.09, 1, 10).translate(0, 0.5, 0), canW, NCAN); cans.renderOrder = 2; setG.add(cans); setG.add(canWater);
  X.tag(cans, "Катч-кан (хур хэмжих аяга, ISO 15886-3)");
  const lbCU = X.label("", [2.6, 2.3, -3.0], { cls: "big" }), lbR = X.label("", [0, 1.4, 0], { cls: "hot" });
  let SC = 0.3, OX = 0, OZ = 0, canH = 0.3;
  const toBench = (xm, zm) => [OX + xm * SC, OZ + zm * SC];
  function layoutSet() {
    const G = st.G; SC = 5.2 / Math.max(G.S, G.L); OX = 2.3 - G.S / 2 * SC; OZ = 0.2 - G.L / 2 * SC;
    let k = 0; const R = G.sg.R * SC;
    for (let j = -1; j <= 2; j++) for (let i = -2; i <= 3; i++) { const off = X.p.lay === "tri" && (j & 1) ? G.S / 2 : 0, [x, z] = toBench(i * G.S + off, j * G.L);
      if (Math.abs(x) <= 7.6 && Math.abs(z) <= 3.3 && k < MAXS) { const r = risers[k++]; r.g.visible = true; r.g.position.set(x, 0, z); r.x = x; r.z = z; } }
    for (; k < MAXS; k++) risers[k].g.visible = false;
    for (let gy = 0; gy < NG; gy++) for (let gx = 0; gx < NG; gx++) { const i = gy * NG + gx, [x, z] = toBench((gx + 0.5) / NG * G.S, (gy + 0.5) / NG * G.L); _m4.compose(_p.set(x, 0.012, z), _q.identity(), _s.set(1, canH, 1)); cans.setMatrixAt(i, _m4); }
    cans.instanceMatrix.needsUpdate = true; setL(lbR, `R = ${nf(G.sg.R, 1)} м · q = ${nf(G.sg.q * 3.6, 2)} м³/ц`); { let b = risers[0]; risers.forEach((r) => { if (r.g.visible && r.x + r.z > (b.x || -99) + (b.z || 0)) b = r; }); lbR.pos = [b.x || 0, 1.2, b.z || 0]; } fillCans();
  }
  function fillCans() { const G = st.G, f = clamp(st.t / 1, 0, 1), mx = Math.max(1e-6, ...G.a);
    for (let gy = 0; gy < NG; gy++) for (let gx = 0; gx < NG; gx++) { const i = gy * NG + gx, [x, z] = toBench((gx + 0.5) / NG * G.S, (gy + 0.5) / NG * G.L), h = Math.max(0.001, (G.a[i] * f / (mx * 1.15)) * (canH - 0.02)); _m4.compose(_p.set(x, 0.02, z), _q.identity(), _s.set(1, h, 1)); canWater.setMatrixAt(i, _m4); }
    canWater.instanceMatrix.needsUpdate = true; }
  /* ---- 3D: төвийн тэнхлэгт машин ---- */
  const PX = -7.0, PZ = -0.4, PY = 2.0, SPAN = 14.2, span = new T.Group(); pivG.add(span); span.position.set(PX, 0, PZ);
  pivG.add(X.cyl(0.5, 0.55, 0.1, "#9ca3af")); pivG.children[pivG.children.length - 1].position.set(PX, 0, PZ);
  [[0.35, 0.35], [-0.35, 0.35], [0.35, -0.35], [-0.35, -0.35]].forEach(([dx, dz]) => { const l = X.cyl(0.035, 0.035, 1, "#cbd5e1", { m: 0.6 }); pivG.add(l); seg(l, PX + dx, 0.05, PZ + dz, PX, PY - 0.1, PZ); });
  const pipe = X.cyl(0.07, 0.07, SPAN, "#d1d5db", { m: 0.7, r: 0.3 }); pipe.rotation.z = -Math.PI / 2; pipe.position.set(0, PY, 0); span.add(pipe);
  const TW = [3.55, 7.1, 10.65, 14.2], wheels = [];
  TW.forEach((x) => { [-0.45, 0.45].forEach((dz) => { const l = X.cyl(0.03, 0.03, 1, "#cbd5e1", { m: 0.6 }); span.add(l); seg(l, x, 0.28, dz, x, PY - 0.06, 0); });
    const ax = X.cyl(0.03, 0.03, 1.0, "#6b7280"); ax.rotation.x = Math.PI / 2; ax.position.set(x, 0.28, 0); span.add(ax);
    [-0.5, 0.5].forEach((dz) => { const w = X.cyl(0.26, 0.26, 0.14, "#1f2937", { r: 0.8 }); w.rotation.x = Math.PI / 2; w.position.set(x, 0.28, dz - 0.07 * Math.sign(dz)); span.add(w); wheels.push(w); });
    for (let k = 0; k < 3; k++) { const a = X.cyl(0.015, 0.015, 1, "#94a3b8"); span.add(a); const x0 = x - 3.55 + k * 1.18, x1 = x0 + 1.18; seg(a, x0, PY - 0.55, 0, x1, PY - 0.05, 0); const b = X.cyl(0.015, 0.015, 1, "#94a3b8"); span.add(b); seg(b, x0, PY - 0.05, 0, x1, PY - 0.55, 0); }
    const ch = X.cyl(0.012, 0.012, 3.55, "#94a3b8"); ch.rotation.z = -Math.PI / 2; ch.position.set(x - 3.55, PY - 0.55, 0); span.add(ch); });
  X.tag(span, "Төвийн тэнхлэгт машин: хоолой 5⅝–8⅝″ (уртаас), 4 тэрэг, унжлагатай спрей хошуу 2.75 м тутам");
  const ND = 26, drops = [];
  for (let k = 0; k < ND; k++) { const x = (k + 0.7) * SPAN / ND; const h = X.cyl(0.012, 0.012, PY - 0.75, "#111827"); h.position.set(x, 0.72, 0); span.add(h); const pl = X.cyl(0.06, 0.03, 0.05, "#2563eb"); pl.position.set(x, 0.67, 0); span.add(pl); drops.push(x); }
  const NSP = ND * 8, spM = own(X, "#cfe9ff", { op: 0.65, r: 0.1 }), spr = new T.InstancedMesh(new T.SphereGeometry(0.03, 5, 4), spM, NSP); spr.frustumCulled = false; span.add(spr);
  const NPC = 46, pcan = new T.InstancedMesh(canG, canM, NPC), pcanW = new T.InstancedMesh(new T.CylinderGeometry(0.095, 0.09, 1, 10).translate(0, 0.5, 0), canW, NPC); pcan.renderOrder = 2; pivG.add(pcan); pivG.add(pcanW);
  X.tag(pcan, "Радиал шугамын аяга (ASABE S436.1, 3 м тутам)");
  const lbP = X.label("", [0.5, PY + 1.0, PZ - 0.6], { cls: "big" });
  function layoutPivot() { const PV = st.PV, sc = SPAN / PV.Lp;
    for (let j = 0; j < NPC; j++) { const c = PV.cans[Math.round(j / (NPC - 1) * (PV.cans.length - 1))]; const x = PX + c[0] * sc; _m4.compose(_p.set(x, 0.012, PZ + 1.1), _q.identity(), _s.set(1, 0.3, 1)); pcan.setMatrixAt(j, _m4); }
    pcan.instanceMatrix.needsUpdate = true; fillPivot(); }
  function fillPivot() { const PV = st.PV, sc = SPAN / PV.Lp, f = clamp(st.t, 0, 1), mx = Math.max(1e-6, ...PV.cans.map((c) => c[1]));
    for (let j = 0; j < NPC; j++) { const c = PV.cans[Math.round(j / (NPC - 1) * (PV.cans.length - 1))], x = PX + c[0] * sc; _m4.compose(_p.set(x, 0.02, PZ + 1.1), _q.identity(), _s.set(1, Math.max(0.001, c[1] / (mx * 1.15) * 0.28 * f), 1)); pcanW.setMatrixAt(j, _m4); }
    pcanW.instanceMatrix.needsUpdate = true; }
  /* ---- 2D зураглал (overlay) ---- */
  const ov = X.overlay({ title: "Аяганы гүн (мм) — дээрээс", w: 300, h: 300 });
  function drawMap() {
    const c = ov.ctx, W = 300, Hh = 300; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, Hh);
    if (X.p.sys === "pivot") { const PV = st.PV; ov.title("Гүн радиусын дагуу (мм) · тэнхлэг"); const mx = Math.max(...PV.cans.map((q) => q[1])) * 1.1 || 1, x0 = 30, y0 = 260, w = 255, h = 210;
      line(c, x0, y0, x0 + w, y0, 1, "#64748b"); line(c, x0, y0, x0, y0 - h, 1, "#64748b"); const f = clamp(st.t, 0, 1);
      PV.cans.forEach(([r, D], i) => { const x = x0 + r / PV.Lp * w, y = y0 - D * f / mx * h; c.fillStyle = Math.abs(D - PV.Dw) / PV.Dw > 0.15 ? "#f87171" : "#60a5fa"; c.fillRect(x - 1.5, y, 3, y0 - y); void i; });
      line(c, x0, y0 - PV.Dw * f / mx * h, x0 + w, y0 - PV.Dw * f / mx * h, 1.5, "#fde047", [5, 4]);
      txt(c, `D̄w = ${nf(PV.Dw * f, 1)} мм · CU_HH = ${nf(PV.CU, 1)} %`, 10, 18, { f: F(13), c: "#e2e8f0" }); txt(c, "0", x0, y0 + 12, { f: F(11), c: "#94a3b8", a: "center" }); txt(c, `${PV.Lp} м`, x0 + w, y0 + 12, { f: F(11), c: "#94a3b8", a: "right" });
      txt(c, "радиус r", x0 + w / 2, y0 + 26, { f: F(11), c: "#94a3b8", a: "center" }); return; }
    const G = st.G, s = stats(G.a), f = clamp(st.t, 0, 1); ov.title(`Аяганы гүн, мм (${NG}×${NG}) · ${X.p.lay === "tri" ? "гурвалжин" : "дөрвөлжин"} ${nf(G.S, 0)}×${nf(G.L, 1)} м`);
    const pad = 22, cw = (W - 2 * pad) / NG, ch = (Hh - 2 * pad - 20) / NG;
    for (let gy = 0; gy < NG; gy++) for (let gx = 0; gx < NG; gx++) { const v = G.a[gy * NG + gx], t = clamp((v / s.m - 0.6) / 0.8, 0, 1); c.fillStyle = `hsl(${lerp(20, 215, t)},75%,${lerp(55, 45, t)}%)`; c.fillRect(pad + gx * cw + 1, pad + gy * ch + 1, cw - 2, ch - 2);
      txt(c, nf(v * TEST_H * f, 1), pad + (gx + 0.5) * cw, pad + (gy + 0.5) * ch, { f: F(10.5), a: "center", c: "#0f172a" }); }
    c.fillStyle = "#fbbf24"; [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b]) => { const off = X.p.lay === "tri" && b === 1 ? 0.5 : 0; const x = pad + (a + off) * (W - 2 * pad), y = pad + b * (Hh - 2 * pad - 20); if (x <= W - pad + 1) { c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); } });
    txt(c, `D̄ = ${nf(s.m * f, 2)} мм/ц · CU ${nf(s.CU, 1)} % · DU ${nf(s.DU, 1)} %`, W / 2, Hh - 12, { f: F(12.5), a: "center", c: "#e2e8f0" });
  }
  /* ---- график ---- */
  const CH = {
    cu: { x: "шүршигч хоорондын зай S, норгосон диаметрийн %", y: "CU, %", type: "line", series: [{ n: "Дөрвөлжин", c: "#2563eb" }, { n: "Гурвалжин", c: "#16a34a" }] },
    rad: { x: "шүршигчээс зай r, м", y: "усалгааны эрчим, мм/ц", type: "line", series: [{ n: "Одоогийн P", c: "#2563eb" }, { n: "Бага (0.6·P_opt)", c: "#f59e0b" }, { n: "Их (1.5·P_opt)", c: "#e11d48" }] },
    piv: { x: "тэнхлэгээс зай r, м", y: "гүн D, мм (нэг эргэлт)", type: "both", series: [{ n: "Аяга", c: "#2563eb" }] },
    noz: { x: "тэнхлэгээс зай r, м", y: "хошууны диаметр, мм / даралт ×0.1 м", type: "line", series: [{ n: "d тооцоот", c: "#94a3b8" }, { n: "d сонгосон (1/128″)", c: "#2563eb" }, { n: "h хошуу ×0.1", c: "#e11d48" }] },
  };
  function sweep() { const P = X.p, D2 = 2 * Rw(P.d, P.P), a = [], b = [], buf = new Float64Array(NG * NG);
    for (let p = 30; p <= 85; p += 2.5) { const S = p / 100 * D2; a.push([p, stats(grid(Object.assign({}, P, { lay: "sq" }), S, S, buf).a).CU]); b.push([p, stats(grid(Object.assign({}, P, { lay: "tri" }), S, S * Math.sqrt(3) / 2, buf).a).CU]); }
    return { a, b, D2 }; }
  function drawChart() {
    let v = X.p.chart; const piv = X.p.sys === "pivot";
    if (piv && (v === "cu" || v === "rad")) v = "piv"; if (!piv && (v === "piv" || v === "noz")) v = "cu";
    X.chartCfg(Object.assign({}, CH[v], { lines: [], xr: undefined, yr: undefined })); X.plotClear();
    if (v === "cu") { const W = st.sw || (st.sw = sweep()), cur = X.p.S / W.D2 * 100; X.plotSet(0, W.a); X.plotSet(1, W.b); X.chartCfg({ yr: [40, 100], lines: [{ x: cur, n: "одоогийн S", c: "#0f172a" }, { y: 84, n: "CU ≥ 84 %", c: "#e11d48" }] }); }
    else if (v === "rad") { const P = X.p; [[0, P.P], [1, 0.6 * Popt(P.d)], [2, 1.5 * Popt(P.d)]].forEach(([j, kp]) => { const sg = single(Object.assign({}, P, { P: kp })), a = []; for (let i = 0; i <= 60; i++) { const r = i / 60 * 22; a.push([r, sg.C * sg.sh.f(r / sg.R)]); } X.plotSet(j, a); }); X.chartCfg({ xr: [0, 22] }); }
    else if (v === "piv") { const PV = st.PV; X.plotSet(0, PV.cans.map(([r, D]) => [r, D])); X.chartCfg({ xr: [0, PV.Lp], yr: [0, Math.max(5, ...PV.cans.map((c) => c[1])) * 1.15], lines: [{ y: PV.Dw, n: "D̄w", c: "#16a34a" }] }); }
    else { const PV = st.PV, k = Math.max(1, Math.floor(PV.n / 90)), a = [], b = [], c = []; for (let i = 0; i < PV.n; i += k) { a.push([PV.r[i], PV.dd[i]]); b.push([PV.r[i], PV.dn[i]]); c.push([PV.r[i], PV.hn[i] * 0.1]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c); X.chartCfg({ xr: [0, PV.Lp] }); }
  }
  function recompute() {
    const piv = X.p.sys === "pivot"; setG.visible = !piv; pivG.visible = piv;
    if (piv) { st.PV = pivot(); layoutPivot(); } else { st.G = grid(); st.sw = null; layoutSet(); }
    X.act("opt", { n: piv ? "Хошууны хүснэгт" : "Оновчтой зай (CU ≥ 84 %)" }); setL(lbCU, piv ? "" : ""); lbCU.show(!piv); lbR.show(!piv); lbP.show(piv); ov.show(!piv);
    st.chFull = true; st.map = true;
  }
  function summary() {
    if (X.p.sys === "pivot") { const PV = st.PV; return `Төвийн тэнхлэгт машин L = ${PV.Lp} м (${nf(PV.A / 1e4, 1)} га): системийн зарцуулалт Q = <b>${nf(PV.Qd * 1000, 1)} л/с</b> (ETc 6.5 мм/хоног, Ea 0.85, 22 ц/хоног), ${PV.n} хошуу (${DS} м тутам); хошууны диаметр ${nf(PV.dn[0], 2)} → <b>${nf(PV.dn[PV.n - 1], 2)} мм</b> (зарцуулалт радиустай пропорциональ). Налуу ${X.p.slope} %, ${X.p.reg ? "даралт тохируулагчтай (10.5 м)" : "тохируулагчгүй"}: Хеерманн–Хейний <b>CU = ${nf(PV.CU, 1)} %</b>, DU = ${nf(PV.DU, 1)} %, D̄w = ${nf(PV.Dw, 1)} мм/эргэлт, бодит Q = ${nf(PV.Qa * 1000, 1)} л/с.${PV.fail ? ` ⚠ ${PV.fail} хошууны бодит зарцуулалт шаардлагатайн 90 %-иас бага — оролтын даралт (налуу, хоолойн алдагдал) хангалтгүй.` : ""}`; }
    const G = st.G, s = stats(G.a); return `${X.p.lay === "tri" ? "Гурвалжин" : "Дөрвөлжин"} байрлал ${nf(G.S, 0)}×${nf(G.L, 1)} м, хошуу ${X.p.d} мм, P = ${X.p.P} кПа (P/P_opt = ${nf(X.p.P / Popt(X.p.d), 2)}), салхи ${X.p.wind} м/с: шүршигчийн зарцуулалт ${nf(G.sg.q * 3.6, 2)} м³/ц, норгосон радиус ${nf(G.sg.R, 1)} м; S = ${nf(G.S / (2 * G.sg.R) * 100, 0)} % D. Катч-кан туршилт: усалгааны дундаж эрчим <b>${nf(s.m, 2)} мм/ц</b>, Кристиансений <b>CU = ${nf(s.CU, 1)} %</b>, DU<sub>lq</sub> = ${nf(s.DU, 1)} % (≈ 100 − 1.59(100 − CU) = ${nf(100 - 1.59 * (100 - s.CU), 1)} %), min/max ${nf(s.mn, 2)}/${nf(s.mx, 2)} мм/ц. ${s.CU >= 84 ? "Өндөр үнэтэй таримал ч (CU ≥ 84 %) хангана." : s.CU >= 75 ? "Тариалангийн үр тарианд (CU ≥ 75 %) тохирно." : "Жигд байдал хангалтгүй — зайг багасгах, даралтыг тохируулах шаардлагатай."}`;
  }
  function rowNow() { if (X.p.sys === "pivot") { const PV = st.PV; return ["Тэнхлэгт машин", String(X.p.P), X.p.reg ? "тохируулагч 10.5 м" : "тохируулагчгүй", String(PV.Lp), X.p.slope + " %", nf(X.p.wind, 1), nf(PV.Dw, 1), nf(PV.CU, 1), nf(PV.DU, 1), nf(PV.rate, 2)]; }
    const G = st.G, s = stats(G.a); return ["Тогтмол шүршигч", String(X.p.P), nf(X.p.d, 2) + " мм", `${nf(G.S, 0)}×${nf(G.L, 1)}`, X.p.lay === "tri" ? "гурвалжин" : "дөрвөлжин", nf(X.p.wind, 1), nf(s.m * TEST_H, 2), nf(s.CU, 1), nf(s.DU, 1), nf(s.m, 2)]; }
  function startTest() { st.run = true; st.t = 0; st.done = false; X.act("test", { n: "Туршилт явж байна…", icon: "timer", on: true }); X.step(X.p.sys === "pivot" ? 4 : 1); }

  return {
    title: "Борооцоор услах — шүршигчийн тархалт, катч-кан туршилт, CU, салхи; төвийн тэнхлэгт машины хошуу",
    goal: "Импакт шүршигчийн <b>даралтаас хамаарсан радиал тархалтыг</b> судалж, S×L зайтай <b>дөрвөлжин/гурвалжин</b> байрлалд давхцлыг <b>катч-кан туршилтаар</b> (ISO 15886-3) хэмжиж <b>Кристиансений CU</b>, DU<sub>lq</sub>-г тооцох; <b>салхины</b> гажилт ба зайн нөлөөг CU–зайн муруйгаар үнэлэх; хувилбар болгон <b>төвийн тэнхлэгт машины</b> хошуунуудыг радиусын дагуу сонгож (1/128″), налуу ба даралт тохируулагчийн нөлөөг Хеерманн–Хейний CU-аар шалгах.",
    kit: ["Импакт шүршигч (хошуу 3.97–5.56 мм), босоо хоолой, манометр", "Катч-кан аяга 8×8 (ISO 15886-3), хэмжүүрийн цилиндр", "Анемометр (2 м), секундомер", "Төвийн тэнхлэгт машин: хоолой 5⅝–8⅝″, 4 тэрэг, унжлагатай спрей хошуу (2.75 м тутам), даралт тохируулагч 15 psi", "Радиал шугамын аяга (ASABE S436.1, 3 м тутам)"],
    theory: `<p><b>Хошууны зарцуулалт:</b> q = C<sub>d</sub>·(πd²/4)·√(2gh), C<sub>d</sub> ≈ 0.96. <b>Норгосон радиус</b> (эмпирик): R ≈ 1.25√(d·h) (d мм, h м).</p>
<p><b>Тархалтын хэлбэр:</b> P/P<sub>opt</sub> &lt; 0.7 — дусал том, ус цагираг хэлбэрээр захад; ≈ 1 — эллипс/гурвалжин (давхцалд хамгийн тохиромжтой); &gt; 1.3 — дусал жижиг, төвд хуримтлагдаж R багасна.</p>
<p><b>Кристиансений жигд байдал:</b> CU = 100(1 − Σ|x<sub>i</sub> − x̄|/(n·x̄)); <b>DU<sub>lq</sub></b> = x̄<sub>доод ¼</sub>/x̄·100 ≈ 100 − 1.59(100 − CU). Шаардлага: CU ≥ 84 % (өндөр үнэтэй таримал), ≥ 75 % (үр тариа).</p>
<p><b>Зай:</b> салхигүйд S ≤ 60–65 % D (дөрвөлжин), гурвалжинд арай их; салхи 2–4 м/с үед 50 %, &gt; 4 м/с үед 30–45 % D. Гурвалжин байрлалд L = S·√3/2.</p>
<p><b>Төвийн тэнхлэгт машин:</b> Q = A·ETc/(Ea·t); r радиуст хошууны шаардлагатай зарцуулалт q<sub>i</sub> = Q·2r<sub>i</sub>Δs/L²; d<sub>i</sub> = √(4q<sub>i</sub>/(πC<sub>d</sub>√(2gh<sub>i</sub>))). Хоолойн алдагдал — Хазен–Уильямс (C = 130), ID 141/162/213 мм (L ≤ 300 / ≤ 450 / &gt; 450 м); ус 3 м унжлагаар доошилно (+3 м), тохируулагч 15 psi (10.5 м), өөрийн алдагдал ≈ 1.5 м. Хеерманн–Хейн: CU<sub>HH</sub> = 100[1 − Σr<sub>i</sub>|D<sub>i</sub> − D̄<sub>w</sub>|/Σr<sub>i</sub>D<sub>i</sub>].</p>`,
    safety: "Цахилгаан дамжуулах агаарын шугамын доор шүршигч ажиллуулахгүй (усны цацраг гүйдэл дамжуулна). Төвийн тэнхлэгт машины тэргэнцрийн замд зогсохгүй, хянах самбарыг 480 В — зөвхөн эрх бүхий цахилгаанчин засна. Даралттай хоолойг салгахын өмнө даралтыг буулгана.",
    steps: ["Хошуу, даралтыг сонгож ганц шүршигчийн радиал тархалтыг (график) үзэх", "Катч-кан туршилт хийж аяганы гүнийг хэмжих", "CU, DU-г тооцож S×L зай, байрлалын (дөрвөлжин/гурвалжин) нөлөөг судлах", "Салхины хурдыг өөрчилж гажилтыг ажиглах, CU–зайн муруйгаар зөвшөөрөгдөх зайг олох", "Төвийн тэнхлэгт машин: хошууны хүснэгт гаргаж радиал аяганы туршилт хийх", "Налуу ба даралт тохируулагчийн нөлөөг CU_HH-аар үнэлж дүгнэх"],
    params: [
      { k: "sys", n: "Систем", opts: [["set", "Тогтмол шүршигч (катч-кан тор)"], ["pivot", "Төвийн тэнхлэгт машин"]], v: "set" },
      { k: "P", n: "Даралт (шүршигч / тэнхлэгийн оролт)", u: "кПа", min: 150, max: 500, step: 10, v: 320 },
      { k: "d", n: "Шүршигчийн хошуу d", opts: [[3.97, "3.97 мм (5/32″)"], [4.37, "4.37 мм (11/64″)"], [4.76, "4.76 мм (3/16″)"], [5.56, "5.56 мм (7/32″)"]], v: 4.37 },
      { k: "S", n: "Шүршигч хоорондын зай S", u: "м", min: 9, max: 27, step: 1, v: 18 },
      { k: "lay", n: "Байрлал", opts: [["sq", "Дөрвөлжин (L = S)"], ["tri", "Гурвалжин (L = 0.87S)"]], v: "sq" },
      { k: "wind", n: "Салхины хурд (2 м, +x чиглэл)", u: "м/с", min: 0, max: 7, step: 0.5, v: 1 },
      { k: "Lp", n: "Тэнхлэгт машины урт L", u: "м", min: 200, max: 600, step: 25, v: 400 },
      { k: "slope", n: "Талбайн налуу (тэнхлэг, өгсүүр)", u: "%", min: 0, max: 5, step: 0.5, v: 0 },
      { k: "reg", n: "Даралт тохируулагч (тэнхлэг, 15 psi)", bool: true, v: true },
      { k: "chart", n: "График", opts: [["cu", "CU – зай (шүршигч)"], ["rad", "Ганц шүршигчийн тархалт"], ["piv", "Гүн радиусын дагуу (тэнхлэг)"], ["noz", "Хошуу ба даралт радиусаар (тэнхлэг)"]], v: "cu" },
    ],
    actions: [{ k: "test", n: "Катч-кан туршилт", icon: "drop", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "opt", n: "Оновчтой зай (CU ≥ 84 %)", icon: "zap" }],
    chart: CH.cu,
    cols: ["Систем", "P, кПа", "Хошуу / тохируулагч", "S×L / урт, м", "Байрлал / налуу", "Салхи, м/с", "D̄, мм", "CU, %", "DU, %", "Эрчим, мм/ц"],
    view: { pos: [0.2, 9.2, 13.8], target: [0.2, 0.6, 0] },
    reset() { st.run = false; st.t = 0; st.done = false; st.pend = false; recompute(); drawMap(); drawChart(); st.chFull = false; X.act("test", { n: "Катч-кан туршилт", icon: "drop", on: false }); X.result(null); },
    onParam(k) {
      if (k === "chart") { st.chFull = true; return; }
      if (k === "sys") { const pv = X.p.sys === "pivot"; X.result(null); st.pend = false; X.setParam("chart", pv ? "piv" : "cu"); X.step(pv ? 4 : 0); if (pv) X.view([-0.3, 8.6, 16.2], [-0.3, 0.9, 0]); else X.view([0.2, 9.2, 13.8], [0.2, 0.6, 0]); }
      st.t = st.run ? st.t : 0; st.done = false; recompute();
      if (k === "P" || k === "d") X.step(0); if (k === "S" || k === "lay") X.step(2); if (k === "wind") X.step(3); if (k === "slope" || k === "reg") X.step(5);
    },
    onAction(k) {
      if (k === "test") { if (!st.run) startTest(); }
      else if (k === "rec") { if (!st.done) { st.pend = true; if (!st.run) startTest(); X.note("Туршилт дуусмагц үр дүнг бүртгэнэ"); return; } X.row(rowNow()); st.rec++; X.result(summary()); X.step(2); }
      else if (k === "opt") {
        if (X.p.sys === "pivot") { const PV = st.PV, rows = []; for (let j = 0; j < 10; j++) { const i = Math.min(PV.n - 1, Math.round((j + 0.5) / 10 * PV.n)); rows.push(`<tr><td>${i + 1}</td><td>${nf(PV.r[i], 0)}</td><td>${nf(PV.qr[i] * 60000, 1)}</td><td>${nf(PV.dd[i], 2)}</td><td>#${PV.num[i]}</td><td>${nf(PV.qa[i] * 60000, 1)}</td><td>${nf(PV.hn[i], 1)}</td></tr>`); }
          X.result(`<b>Хошууны хүснэгт</b> (тэгш газар, P = ${X.p.P} кПа${X.p.reg ? ", тохируулагч 10.5 м" : ""}; # — 1/128″):<table style="width:100%;font-size:12px;border-collapse:collapse;margin-top:6px"><tr><th>№</th><th>r, м</th><th>q шаардл., л/мин</th><th>d тооц., мм</th><th>хошуу</th><th>q бодит, л/мин</th><th>h, м</th></tr>${rows.join("")}</table>`); X.step(4); return; }
        const P = X.p, buf = new Float64Array(NG * NG); let best = null;
        for (let S = 27; S >= 9; S -= 0.5) { const L = S * (P.lay === "tri" ? Math.sqrt(3) / 2 : 1); if (stats(grid(P, S, L, buf).a).CU >= 84) { best = S; break; } }
        if (best == null) { X.note("Энэ даралт, салхинд CU ≥ 84 % хангах зай олдсонгүй — даралт эсвэл хошууг өөрчил", true); return; }
        X.setParam("S", clamp(Math.floor(best), 9, 27)); recompute(); X.step(3); X.result(`P = ${P.P} кПа, салхи ${P.wind} м/с, ${P.lay === "tri" ? "гурвалжин" : "дөрвөлжин"} байрлалд CU ≥ 84 % хангах хамгийн их зай S ≈ <b>${Math.floor(best)} м</b> (${nf(Math.floor(best) / (2 * st.G.sg.R) * 100, 0)} % D). Зай их байх тусам хоолой, шүршигчийн тоо (өртөг) багасна.`); }
    },
    tick(dt) {
      const piv = X.p.sys === "pivot";
      if (st.run) { st.t += dt / 8; if (st.t >= 1) { st.t = 1; st.run = false; st.done = true; X.act("test", { n: "Катч-кан туршилт", icon: "drop", on: false }); X.step(piv ? 4 : 1); X.step(piv ? 5 : 2); X.result(summary()); if (st.pend) { st.pend = false; X.row(rowNow()); st.rec++; } }
        if (piv) fillPivot(); else fillCans(); st.map = true; }
      const on = st.run;
      if (!piv) { const G = st.G, R = G.sg.R * SC, w = WD(X.p.wind);
        risers.forEach((r, k) => { if (!r.g.visible) { for (let i = 0; i < NJ; i++) { _m4.makeScale(0, 0, 0); jets.setMatrixAt(k * NJ + i, _m4); } return; }
          if (on) { r.ph += dt * 1.2; r.head.rotation.y = r.ph; r.arm.rotation.y = 0.5 * Math.max(0, Math.sin(r.ph * 9)); }
          const a = r.head.rotation.y;
          for (let i = 0; i < NJ; i++) { if (!on) { _m4.makeScale(0, 0, 0); jets.setMatrixAt(k * NJ + i, _m4); continue; } const t = ((i / NJ) + st.t * 6) % 1, d = t * R * (0.85 + 0.15 * ((i * 7) % 5) / 4), y = 0.95 + 0.9 * 4 * t * (1 - t) - 0.95 * t;
            _m4.makeTranslation(r.x + Math.cos(a) * d + w.dl * R * t, Math.max(0.03, y), r.z - Math.sin(a) * d * w.sc); jets.setMatrixAt(k * NJ + i, _m4); } });
        jets.instanceMatrix.needsUpdate = true;
        if (st.gO(dt) && st.G) { const s = stats(st.G.a); setL(lbCU, `CU = ${nf(s.CU, 1)} % · DU = ${nf(s.DU, 1)} % · ${nf(s.m * clamp(st.t, 0, 1), 2)} мм`); } }
      else { const tgt = on ? lerp(-0.22, 0.22, st.t) : st.done ? 0.22 : -0.22; st.ang += (tgt - st.ang) * Math.min(1, dt * 6); span.rotation.y = st.ang; wheels.forEach((w) => (w.rotation.y += on ? dt * 2 : 0));
        for (let k = 0; k < ND; k++) for (let j = 0; j < 8; j++) { const i = k * 8 + j; if (!on) { _m4.makeScale(0, 0, 0); spr.setMatrixAt(i, _m4); continue; } const t = ((j / 8) + st.t * 9) % 1, a = j * TAU / 8 + k, rr2 = 0.05 + t * 0.45; _m4.makeTranslation(drops[k] + Math.cos(a) * rr2, Math.max(0.03, 0.62 - t * 0.6), Math.sin(a) * rr2); spr.setMatrixAt(i, _m4); }
        spr.instanceMatrix.needsUpdate = true;
        if (st.gO(dt) && st.PV) setL(lbP, `CU_HH = ${nf(st.PV.CU, 1)} % · Q = ${nf(st.PV.Qa * 1000, 1)} л/с`); }
      if (st.map && st.gO.m !== Math.round(st.t * 20)) { st.gO.m = Math.round(st.t * 20); st.map = false; drawMap(); }
      if (st.chFull) { st.chFull = false; drawChart(); drawMap(); }
    },
    read() {
      if (X.p.sys === "pivot") { const PV = st.PV; if (!PV) return []; return [["Талбай", nf(PV.A / 1e4, 1), "га"], ["Системийн зарцуулалт Q (зураг/бодит)", `${nf(PV.Qd * 1000, 1)} / ${nf(PV.Qa * 1000, 1)}`, "л/с"], ["Хошууны тоо", String(PV.n)], ["Хошуу (эхний / сүүлийн)", `${nf(PV.dn[0], 2)} / ${nf(PV.dn[PV.n - 1], 2)}`, "мм"], ["Даралт хошуунд (min–max)", `${nf(Math.min(...PV.hn), 1)}–${nf(Math.max(...PV.hn), 1)}`, "м"], ["D̄w (нэг эргэлт)", nf(PV.Dw, 1), "мм"], ["CU_HH / DU", `${nf(PV.CU, 1)} / ${nf(PV.DU, 1)}`, "%"], ["Туршилт", st.run ? pc(st.t) : st.done ? "дууссан" : "—"]]; }
      const G = st.G; if (!G) return []; const s = stats(G.a);
      return [["Шүршигчийн зарцуулалт q", nf(G.sg.q * 3.6, 2), "м³/ц"], ["Норгосон радиус R / диаметр D", `${nf(G.sg.R, 1)} / ${nf(2 * G.sg.R, 1)}`, "м"], ["P / P_opt", nf(X.p.P / Popt(X.p.d), 2)], ["S×L (S/D)", `${nf(G.S, 0)}×${nf(G.L, 1)} м (${nf(G.S / (2 * G.sg.R) * 100, 0)} %)`],
        ["Дундаж эрчим", nf(s.m, 2), "мм/ц"], ["CU (Кристиансен)", nf(s.CU, 1), "%"], ["DU доод ¼", nf(s.DU, 1), "%"], ["Салхины алдагдал", pc(WD(X.p.wind).loss, 1)], ["Туршилт", st.run ? pc(st.t) : st.done ? "дууссан" : "—"]];
    },
    busy: () => st.run,
    snap: () => ({ run: st.run, t: st.t, done: st.done, rec: st.rec }),
    load(s) { if (!s) return; recompute(); if (X.p.sys === "pivot") X.view([-0.3, 8.6, 16.2], [-0.3, 0.9, 0]); st.t = clamp(+s.t || 0, 0, 1); st.run = !!s.run; st.done = !!s.done; st.rec = s.rec || 0; if (X.p.sys === "pivot") fillPivot(); else fillCans(); st.map = true; X.act("test", { n: st.run ? "Туршилт явж байна…" : "Катч-кан туршилт", icon: st.run ? "timer" : "drop", on: st.run }); },
    dispose() {},
  };
};

/* ======================= quality — усалгааны усны чанар: EC, SAR, adj SAR, RSC, USSL, LR, давсжилт ======================= */
MODES.quality = (X) => {
  // мэкв/л; EC дС/м (25 °C); pH
  const SMP = {
    tuul: { n: "Туул гол (Улаанбаатараас дээш)", c: "#bfe3f5", EC: 0.22, pH: 7.6, Ca: 1.3, Mg: 0.5, Na: 0.35, K: 0.05, HCO3: 1.75, CO3: 0, Cl: 0.15, SO4: 0.3 },
    well: { n: "Худаг (Дундговь, 60 м)", c: "#e8f1f4", EC: 1.25, pH: 7.9, Ca: 3.0, Mg: 2.6, Na: 6.5, K: 0.2, HCO3: 4.2, CO3: 0.2, Cl: 4.4, SO4: 3.5 },
    sal: { n: "Давстай гүний ус (Говь)", c: "#f3f0dc", EC: 4.6, pH: 8.1, Ca: 6.0, Mg: 8.0, Na: 33.0, K: 0.5, HCO3: 5.5, CO3: 0.5, Cl: 26.0, SO4: 15.5 },
    ww: { n: "Цэвэрлэсэн бохир ус (ТЦБ)", c: "#e9e4c8", EC: 1.1, pH: 7.4, Ca: 2.4, Mg: 1.4, Na: 6.4, K: 0.8, HCO3: 6.2, CO3: 0, Cl: 3.2, SO4: 1.6 },
  };
  const ION = ["Ca", "Mg", "Na", "K", "HCO3", "CO3", "Cl", "SO4"], IONN = { Ca: "Ca²⁺", Mg: "Mg²⁺", Na: "Na⁺", K: "K⁺", HCO3: "HCO₃⁻", CO3: "CO₃²⁻", Cl: "Cl⁻", SO4: "SO₄²⁻" };
  const CROPS = { wheat: { n: "Улаан буудай", a: 6.0, b: 7.1 }, barley: { n: "Арвай", a: 8.0, b: 5.0 }, potato: { n: "Төмс", a: 1.7, b: 12 }, alfalfa: { n: "Царгас", a: 2.0, b: 7.3 }, cabbage: { n: "Байцаа", a: 1.8, b: 9.7 }, tomato: { n: "Улаан лооль", a: 2.5, b: 9.9 } };
  const ZR = 1000, TH = 0.25, W0 = ZR * TH, RAIN = 160, NSEAS = 12; // үндэсний бүс 1 м, θ_FC 0.25, ургалтын үеийн хур тунадас 160 мм
  // холих: дээж (1 − m) + Туулын ус m; гипс g мэкв/л (Ca²⁺ + SO₄²⁻)
  function water(P = X.p) { const s = SMP[P.smp], t = SMP.tuul, m = P.mix / 100, o = {};
    for (const k of ION) o[k] = s[k] * (1 - m) + t[k] * m; o.Ca += P.gyp; o.SO4 += P.gyp; o.pH = s.pH * (1 - m) + t.pH * m;
    const cat = o.Ca + o.Mg + o.Na + o.K; o.EC = cat / 10 * (1 - 0.012 * Math.max(0, cat - 10) ** 0.5); return o; }
  const PK = [[0.5, 2.11], [1, 2.13], [2, 2.16], [5, 2.2], [10, 2.24], [20, 2.3], [50, 2.4], [80, 2.46]];
  const pk2c = (sum) => { const v = Math.max(0.5, Math.min(80, sum)); for (let i = 0; i < PK.length - 1; i++) if (v <= PK[i + 1][0]) { const t = Math.log(v / PK[i][0]) / Math.log(PK[i + 1][0] / PK[i][0]); return lerp(PK[i][1], PK[i + 1][1], t); } return 2.46; };
  function chem(o) {
    const SAR = o.Na / Math.sqrt(Math.max(1e-6, (o.Ca + o.Mg) / 2)), alk = o.HCO3 + o.CO3;
    const pHc = pk2c(o.Ca + o.Mg + o.Na) + -Math.log10(Math.max(1e-6, (o.Ca + o.Mg) / 2000)) + -Math.log10(Math.max(1e-6, alk / 1000));
    const adj = Math.max(0, SAR * (1 + 8.4 - pHc)), RSC = alk - (o.Ca + o.Mg), cat = o.Ca + o.Mg + o.Na + o.K, an = o.HCO3 + o.CO3 + o.Cl + o.SO4;
    const ec = o.EC * 1000, C = ec < 250 ? 1 : ec < 750 ? 2 : ec < 2250 ? 3 : 4, s1 = 18.87 - 4.44 * Math.log10(ec), s2 = 31.31 - 6.66 * Math.log10(ec), s3 = 43.75 - 8.87 * Math.log10(ec);
    const S = SAR < s1 ? 1 : SAR < s2 ? 2 : SAR < s3 ? 3 : 4;
    // FAO-29: нэвчилтийн асуудал (SAR ба ECw)
    const IT = [[3, 0.7, 0.2], [6, 1.2, 0.3], [12, 1.9, 0.5], [20, 2.9, 1.3], [1e9, 5.0, 2.9]].find((r) => SAR < r[0]), inf = o.EC >= IT[1] ? "асуудалгүй" : o.EC >= IT[2] ? "бага–дунд" : "ноцтой";
    const cl = o.Cl < 4 ? "асуудалгүй" : o.Cl <= 10 ? "дунд" : "ноцтой", rsc = RSC < 1.25 ? "аюулгүй" : RSC <= 2.5 ? "хязгаарт" : "тохиромжгүй";
    return { SAR, pHc, adj, RSC, cat, an, bal: (cat - an) / (cat + an) * 100, C, S, cls: `C${C}–S${S}`, inf, cl, rsc, TDS: 640 * o.EC };
  }
  const yieldOf = (cr, ECe) => clamp(100 - cr.b * Math.max(0, ECe - cr.a), 0, 100);
  // улирал дамжсан давсжилт: FAO-29 тогтворжсон ECe = ECw(1 + 1/LF)/5 руу экспоненциал ойртолт (улиралд шүүрсэн ус / үндэсний бүсийн ус)
  function seasons(P = X.p) {
    const o = water(P), ECw = o.EC, I = P.irr, Ia = I, ECmix = (ECw * Ia + 0.05 * RAIN) / (Ia + RAIN), LF = P.LF, D = LF * (Ia + RAIN), ss = ECmix * (1 + 1 / LF) / 5;
    const cr = CROPS[P.crop], out = [[0, 0.8, yieldOf(cr, 0.8)]]; let E = 0.8;
    for (let n = 1; n <= NSEAS; n++) { E = ss + (E - ss) * Math.exp(-D / W0); if (P.leach) E = Math.max(ECmix, E * clamp(0.1 / (150 / ZR), 0.3, 1)); out.push([n, E, yieldOf(cr, E)]); }
    return { out, ss, LF, ECmix, D };
  }
  const LRof = (ECw, cr) => ECw / Math.max(1e-6, 5 * cr.a - ECw);
  const st = { ph: -1, t: 0, meas: null, rec: 0, seq: 0, M: null, SE: null, gO: gate(6) };

  /* ---- 3D: лабораторийн тавцан ---- */
  const bottles = {};
  Object.keys(SMP).forEach((k, i) => { const b = X.bottle({ color: SMP[k].c, label: ["Туул", "Худаг", "Давст", "ТЦБ"][i], h: 1.2, r: 0.36, amber: false }); X.add(b, 2.1 + i * 0.95, 0, -2.5); X.tag(b, `Дээж: ${SMP[k].n} — сонгох`, () => { X.setParam("smp", k); st.meas = null; recompute(); X.step(0); }); bottles[k] = b;
    const liq = X.cyl(0.32, 0.32, 0.95, SMP[k].c, { op: 0.75 }); b.add(liq); liq.position.y = 0.04; });
  const beaker = X.vessel("beaker", { r: 0.5, h: 1.15, color: "#bfe3f5", level: 0.55, marks: 10, every: 5 }); X.add(beaker.g, -3.2, 0, 0.9); X.tag(beaker.g, "Шилэн аяга 250 мл — шинжлэх дээж");
  // EC хэмжигч: тавиур, датчик (хөдөлнө), багаж
  X.add(X.rbox(1.4, 0.12, 0.9, 0.04, "#334155"), -4.6, 0, 0.6); X.add(X.cyl(0.04, 0.04, 2.9, "#cbd5e1", { m: 0.8 }), -4.75, 0.12, 0.45);
  const arm = X.add(X.box(1.66, 0.06, 0.08, "#94a3b8", { m: 0.6 }), -3.975, 2.7, 0.675); arm.rotation.y = -0.282;
  const probe = new T.Group(); X.add(probe, -3.2, 2.75, 0.9); probe.add(X.cyl(0.07, 0.07, 1.4, "#111827")); probe.children[0].position.y = -1.4; probe.add(X.cyl(0.05, 0.05, 0.12, "#9ca3af", { m: 0.7 })); probe.children[1].position.y = -1.52;
  X.tag(probe, "Цахилгаан дамжуулалтын датчик (2 электродтой, k = 1 см⁻¹, 25 °C-т засварлана)");
  const ecm = X.device({ w: 1.4, h: 0.9, d: 0.9, color: "#f1f5f9", screen: { w: 1.15, h: 0.45, y: 0.58, px: 300 }, label: "EC / pH", knobs: [[-0.4, 0.15], [0.4, 0.15]] }); X.add(ecm.g, -6.3, 0, 1.6, 0.35); X.tag(ecm.g, "EC/pH метр");
  X.wire([-3.2, 2.8, 0.9], [-6.0, 0.9, 1.4], "#111827", { sag: 0.4, r: 0.02 });
  // дөлөн фотометр (Na⁺, K⁺)
  const fph = X.device({ w: 1.7, h: 1.4, d: 1.2, color: "#e2e8f0", screen: { w: 1.2, h: 0.4, y: 1.05, px: 300 }, label: "Дөлөн фотометр" }); X.add(fph.g, -0.7, 0, -1.9); X.tag(fph.g, "Дөлөн фотометр: Na⁺ (589 нм), K⁺ (766 нм)");
  X.add(X.cyl(0.14, 0.16, 0.5, "#64748b", { m: 0.6 }), -0.4, 1.4, -2.0);
  const flM = own(X, "#3f1d0b", { e: "#ff8c1a", ei: 0, r: 0.4 }), flame = X.add(X.box(0.32, 0.26, 0.04, flM), -1.3, 0.25, -1.28); X.tag(flame, "Пропан–агаарын дөл (Na — шар улбар)");
  const neb = X.add(X.tube([[-1.0, 0.7, -1.3], [-1.6, 0.6, -0.8], [-1.9, 0.05, -0.4]], 0.02, "#e5e7eb"), 0, 0, 0); X.tag(neb, "Сорох хоолой (небулайзер)");
  const cup = X.vessel("beaker", { r: 0.25, h: 0.5, color: "#bfe3f5", level: 0.5 }); X.add(cup.g, -1.9, 0, -0.4);
  // титрлэлт: штатив, бюретка, колба
  const stn = X.stand(4.8); X.add(stn.g, 1.3, 0, 0.7); const cl = stn.clamp(4.3, 1.05);
  const bur = X.vessel("burette", { color: "#e0f2fe", level: 0.9, marks: 50, every: 10, h: 3.6 }); bur.g.position.y = -2.85; cl.add(bur.g); X.tag(bur.g, "Бюретка 25 мл: 0.01 M ЭДТА (Ca+Mg) / 0.02 N H₂SO₄ (HCO₃⁻)");
  const fl = X.vessel("flask", { r: 0.55, h: 1.25, color: "#9f1239", level: 0.3 }); X.add(fl.g, 1.3, 0.22, 0.15);
  X.tag(fl.g, "Колба: эриохром хар Т (дарсан улаан → цэнхэр), метил улбар шар");
  // хөрсний баганууд (1, 5, 12 дахь улирал)
  const colM = [], crust = [], colPos = [4.5, 5.45, 6.4];
  colPos.forEach((x, i) => { const g = X.cyl(0.36, 0.36, 2.2, X.glass(), { open: true, seg: 24 }); g.renderOrder = 2; X.add(g, x, 0, 1.0); X.add(X.cyl(0.4, 0.4, 0.06, "#475569"), x, 0, 1.0);
    const segs = []; for (let k = 0; k < 4; k++) { const m = own(X, "#8a6a48", { r: 0.95 }); const s = X.add(X.cyl(0.33, 0.33, 0.48, m, { seg: 20 }), x, 0.06 + k * 0.48, 1.0); segs.push(m); X.tag(s, `Хөрсний багана — ${[1, 5, 12][i]}-р улирлын дараа`); }
    colM.push(segs); crust.push(X.add(X.cyl(0.33, 0.33, 1, "#f8fafc", { r: 0.9, seg: 20 }), x, 1.98, 1.0)); });
  const lbS = X.label("", [-3.2, 1.6, 1.4], { cls: "big" }), lbCol = colPos.map((x, i) => X.label(`${[1, 5, 12][i]}-р улирал`, [x, 2.35 + i * 0.42, 1.0]));
  // USSL диаграм (overlay)
  const ov = X.overlay({ title: "USSL диаграм (Ричардс, 1954)", w: 250, h: 250 });
  function drawUSSL() {
    const c = ov.ctx, W = 250, H = 250, x0 = 30, y0 = 206, w = 210, h = 192, lx = (ec) => x0 + (Math.log10(ec) - 2) / (Math.log10(5000) - 2) * w, ly = (s) => y0 - s / 32 * h;
    c.save(); c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    for (const e of [100, 250, 750, 2250, 5000]) line(c, lx(e), y0, lx(e), y0 - h, 1, "#334155");
    for (const [a, b] of [[18.87, 4.44], [31.31, 6.66], [43.75, 8.87]]) { c.beginPath(); for (let i = 0; i <= 30; i++) { const e = 100 * 50 ** (i / 30), y = a - b * Math.log10(e); i ? c.lineTo(lx(e), ly(y)) : c.moveTo(lx(e), ly(y)); } c.strokeStyle = "#64748b"; c.lineWidth = 1.2; c.stroke(); }
    line(c, x0, y0, x0 + w, y0, 1.2, "#94a3b8"); line(c, x0, y0, x0, y0 - h, 1.2, "#94a3b8");
    [["C1", 160], ["C2", 430], ["C3", 1300], ["C4", 3400]].forEach(([t, e]) => txt(c, t, lx(e), y0 + 11, { f: F(11), c: "#cbd5e1", a: "center" }));
    [["S1", 4], ["S2", 13], ["S3", 21], ["S4", 29]].forEach(([t, s]) => txt(c, t, x0 + 5, ly(s), { f: F(11), c: "#cbd5e1" }));
    [[100, "left"], [250, "center"], [750, "center"], [2250, "center"], [5000, "right"]].forEach(([e, a]) => txt(c, String(e), lx(e), y0 + 24, { f: F(10), c: "#94a3b8", a })); txt(c, "EC, мкС/см (25 °C)", x0 + w / 2, y0 + 37, { f: F(10), c: "#94a3b8", a: "center" });
    for (let s = 0; s <= 30; s += 10) txt(c, String(s), x0 - 5, ly(s), { f: F(10), c: "#94a3b8", a: "right" }); txt(c, "SAR", 4, 8, { f: F(10), c: "#94a3b8" });
    const pt = (o, colr, r, lab) => { const k = chem(o), x = lx(clamp(o.EC * 1000, 100, 5000)), y = ly(clamp(k.SAR, 0, 32)); c.fillStyle = colr; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); if (lab) { const rt = x > W - 64; txt(c, lab, rt ? x - 7 : x + 7, y - 9, { f: F(10.5), c: colr, halo: "#0b1020", a: rt ? "right" : "left" }); } };
    Object.keys(SMP).forEach((k) => pt(SMP[k], "#64748b", 3.5, ""));
    if (st.meas) pt(st.meas.o, "#fbbf24", 6, st.meas.k.cls); else pt(water(), "#38bdf8", 5, chem(water()).cls);
    c.restore();
  }
  function setVisuals() {
    const s = SMP[X.p.smp]; beaker.setColor(X.p.mix > 50 ? SMP.tuul.c : s.c, 0.6); cup.setColor(s.c, 0.6);
    Object.keys(bottles).forEach((q) => { bottles[q].position.y = q === X.p.smp ? 0.02 : 0; bottles[q].scale.setScalar(q === X.p.smp ? 1.06 : 1); });
    setL(lbS, `${s.n.split(" (")[0]}${X.p.mix ? ` + ${X.p.mix} % Туул` : ""}${X.p.gyp ? ` + гипс ${X.p.gyp}` : ""}`);
    const SE = st.SE; [1, 5, 12].forEach((n, i) => { const E = SE.out[n][1], t = clamp(E / 8, 0, 1); colM[i].forEach((m, j) => { const tj = clamp(t * (0.6 + 0.25 * (3 - j)), 0, 1); m.color.copy(X.col("#8a6a48")).lerp(X.col("#d9d2c0"), tj); }); crust[i].scale.y = Math.max(0.001, clamp((E - 1) / 7, 0, 1) * 0.12); setL(lbCol[i], `ECe(${n}) = ${nf(E, 1)} дС/м`); });
  }
  /* ---- график ---- */
  const CH = {
    seas: { x: "улирал", y: "ECe, дС/м (үндэсний бүсийн дундаж)", type: "both", series: [{ n: "ECe", c: "#b45309" }, { n: "Тогтворжсон ECe", c: "#94a3b8" }] },
    yield: { x: "хөрсний давсжилт ECe, дС/м", y: "харьцангуй ургац, %", type: "line", series: Object.keys(CROPS).map((k, i) => ({ n: CROPS[k].n, c: ["#a16207", "#65a30d", "#7c3aed", "#16a34a", "#0891b2", "#e11d48"][i] })) },
    ions: { x: "", y: "мэкв/л", type: "line", series: [{ n: "" }] },
    lr: { x: "усалгааны усны ECw, дС/м", y: "угаалгын хэрэгцээ LR, %", type: "line", series: [{ n: "LR (сонгосон таримал)", c: "#2563eb" }] },
  };
  function drawChart() {
    const v = X.p.chart, SE = st.SE, cr = CROPS[X.p.crop], o = water(); X.chartCfg(Object.assign({}, CH[v], { lines: [], xr: undefined, yr: undefined })); X.plotClear();
    if (v === "seas") { X.plotSet(0, SE.out.map(([n, E]) => [n, E])); X.plotSet(1, [[0, SE.ss], [NSEAS, SE.ss]]); X.chartCfg({ xr: [0, NSEAS], yr: [0, Math.max(cr.a * 1.3, ...SE.out.map((q) => q[1])) * 1.1], lines: [{ y: cr.a, n: `${cr.n}: босго a = ${cr.a}`, c: "#e11d48" }] }); }
    else if (v === "yield") { Object.keys(CROPS).forEach((k, i) => { const c = CROPS[k], a = []; for (let E = 0; E <= 20.01; E += 0.5) a.push([E, yieldOf(c, E)]); X.plotSet(i, a); }); X.chartCfg({ xr: [0, 20], yr: [0, 105], lines: [{ x: SE.out[NSEAS][1], n: `ECe(${NSEAS}) = ${nf(SE.out[NSEAS][1], 1)}`, c: "#0f172a" }] }); }
    else if (v === "ions") { X.bars(ION.map((k, i) => [IONN[k], o[k], i < 4 ? "#2563eb" : "#e11d48"])); }
    else { const a = []; for (let e = 0.1; e <= Math.min(5 * cr.a - 0.2, 12); e += 0.1) a.push([e, LRof(e, cr) * 100]); X.plotSet(0, a); X.chartCfg({ yr: [0, 100], lines: [{ x: o.EC, n: `ECw = ${nf(o.EC, 2)}`, c: "#0f172a" }, { y: X.p.LF * 100, n: `LF = ${nf(X.p.LF * 100, 0)} %`, c: "#16a34a" }] }); }
  }
  function recompute() { st.SE = seasons(); setVisuals(); st.chFull = true; st.map = true; }
  function measured(o, seed) { const R = rng(seed), m = {}; const e = { EC: 0.01, Na: 0.03, K: 0.04, Ca: 0.02, Mg: 0.03, HCO3: 0.02, CO3: 0.05, Cl: 0.02, SO4: 0.03 };
    for (const k in e) m[k] = Math.max(0, o[k] * (1 + e[k] * clamp(gss(R), -2.5, 2.5))); m.pH = o.pH + 0.03 * gss(R); return m; }
  function rowOf(name, o) { const k = chem(o), cr = CROPS[X.p.crop], LR = LRof(o.EC, cr); return [name, nf(o.EC, 2), nf(o.Na, 2), nf(o.Ca, 2), nf(o.Mg, 2), nf(o.HCO3, 2), nf(k.SAR, 2), nf(k.adj, 1), nf(k.RSC, 2), k.cls, LR > 0 && 5 * cr.a > o.EC ? pc(LR, 0) : "∞"]; }
  function resultOf(o, name) {
    const k = chem(o), cr = CROPS[X.p.crop], LR = LRof(o.EC, cr), SE = st.SE, E12 = SE.out[NSEAS][1];
    return `<b>${name}</b>: EC<sub>w</sub> = ${nf(o.EC, 2)} дС/м (TDS ≈ ${sp(k.TDS)} мг/л), SAR = <b>${nf(k.SAR, 2)}</b>, adj SAR = ${nf(k.adj, 1)} (pHc = ${nf(k.pHc, 2)}), RSC = ${nf(k.RSC, 2)} мэкв/л (${k.rsc}); USSL ангилал <b>${k.cls}</b>; ионы баланс ${nf(k.bal, 1)} % ${Math.abs(k.bal) <= 5 ? "(≤ 5 % — шинжилгээ хүчинтэй)" : "(> 5 % — давтах)"}. FAO-29: нэвчилтийн асуудал — ${k.inf}, Cl⁻-ийн хоруу нөлөө — ${k.cl}. Таримал — ${cr.n.toLowerCase()} (ECe босго ${cr.a} дС/м): угаалгын хэрэгцээ LR = <b>${5 * cr.a > o.EC ? pc(LR, 0) : "∞"}</b>; LF = ${pc(X.p.LF, 0)} үед ${NSEAS} улирлын дараа ECe ≈ <b>${nf(E12, 1)} дС/м</b> → ургац ${nf(yieldOf(cr, E12), 0)} %.`;
  }
  // шинжилгээний дараалал: 0 цутгах → 1 EC → 2 дөлөн фотометр → 3 ЭДТА → 4 хүчлийн титр → 5 дуусгах
  const PH = [1.2, 2.2, 2.0, 2.4, 2.0];
  function startAnalysis() { if (st.ph >= 0) { X.note("Шинжилгээ явагдаж байна — дуусахыг хүлээнэ үү"); return; } st.ph = 0; st.t = 0; st.seq++; st.meas = null; bur.setLevel(0.9); fl.setColor("#9f1239"); fl.setLevel(0.3); X.act("an", { n: "Шинжилж байна…", icon: "timer", on: true }); X.step(0); }
  function finishAnalysis() { const o = water(), m = measured(o, 4000 + st.seq * 7 + Object.keys(SMP).indexOf(X.p.smp)); m.EC = m.EC; st.meas = { o: m, k: chem(m) };
    X.row(rowOf(SMP[X.p.smp].n.split(" (")[0] + (X.p.mix ? ` +${X.p.mix}%Т` : "") + (X.p.gyp ? ` +г${X.p.gyp}` : ""), m)); st.rec++; X.result(resultOf(m, "Хэмжсэн утга")); X.step(1); X.step(2); st.map = true; }
  return {
    title: "Усалгааны усны чанар — EC, SAR, adj SAR, RSC, USSL ангилал, угаалгын хэрэгцээ, давсжилт",
    goal: "Гол, худаг, давстай гүний ус, цэвэрлэсэн бохир усны дээжинд <b>EC, Na⁺, Ca²⁺, Mg²⁺, HCO₃⁻</b>-г тодорхойлж (EC метр, дөлөн фотометр, ЭДТА ба хүчлийн титрлэлт), <b>SAR, adj SAR, RSC</b>-г тооцож <b>USSL C–S диаграмд</b> ангилах; таримлын давсанд тэсвэрлэх чанараас (Маас–Хоффман) <b>угаалгын хэрэгцээ LR</b>-ийг тодорхойлж, <b>улирал дамжсан хөрсний давсжилтыг</b> загварчлах; холих, гипсээр сайжруулах арга хэмжээг үнэлэх.",
    kit: ["Дээжийн лонх 4 (гол, худаг, давстай гүний ус, цэвэрлэсэн бохир ус)", "EC/pH метр, датчик (k = 1 см⁻¹, 25 °C засвар)", "Дөлөн фотометр (Na⁺ 589 нм, K⁺ 766 нм), стандарт уусмал", "Бюретка 25 мл, колба, 0.01 M ЭДТА, эриохром хар Т, 0.02 N H₂SO₄, метил улбар шар", "Хөрсний багана 3 (давсжилтын загвар)", "Гипс CaSO₄·2H₂O"],
    theory: `<p><b>Натрийн шингээлтийн харьцаа:</b> SAR = Na⁺/√((Ca²⁺ + Mg²⁺)/2) (мэкв/л). <b>adj SAR</b> = SAR[1 + (8.4 − pHc)], pHc = (pK₂′ − pK<sub>c</sub>′) + p(Ca + Mg) + p(Alk) (Эйерс–Уэсткот, FAO-29). <b>RSC</b> = (CO₃²⁻ + HCO₃⁻) − (Ca²⁺ + Mg²⁺): &lt; 1.25 аюулгүй, 1.25–2.5 хязгаарт, &gt; 2.5 тохиромжгүй.</p>
<p><b>USSL (Ричардс, 1954):</b> C1 &lt; 250, C2 250–750, C3 750–2250, C4 &gt; 2250 мкС/см; S-хил: SAR = 18.87 − 4.44·lgEC, 31.31 − 6.66·lgEC, 43.75 − 8.87·lgEC. EC (дС/м) ≈ Σкатион/10; TDS ≈ 640·EC мг/л.</p>
<p><b>Угаалгын хэрэгцээ</b> (Роадс): LR = EC<sub>w</sub>/(5·EC<sub>e</sub> − EC<sub>w</sub>); усалгааны норм AW = ETc/(1 − LR). Тогтворжсон төлөвт EC<sub>e</sub> ≈ EC<sub>w</sub>(1 + 1/LF)/5.</p>
<p><b>Маас–Хоффман:</b> Y = 100 − b(EC<sub>e</sub> − a), EC<sub>e</sub> &gt; a. Улирал бүрийн давсжилт: EC<sub>e,n+1</sub> = EC<sub>e,ss</sub> + (EC<sub>e,n</sub> − EC<sub>e,ss</sub>)·exp(−D/W), D = LF(I + P) — шүүрсэн ус, W = θ<sub>FC</sub>·Z<sub>r</sub> = 250 мм. Намрын угаалга (150 мм, тасалдалтай): C/C₀ ≈ 0.1/(D<sub>l</sub>/D<sub>s</sub>).</p>`,
    safety: "Хүчил (H₂SO₄), ЭДТА-тай ажиллахдаа нүдний шил, бээлий өмсөнө. Дөлөн фотометрийн хийн шатаагчийг агааржуулалттай орчинд асааж, ажиллаж байхад дээш харахгүй. Цэвэрлэсэн бохир усны дээжинд нян байж болзошгүй — гараа угааж, хоол хүнснээс тусад нь хадгална.",
    steps: ["Дээж сонгож шинжилгээ (EC, Na⁺, Ca²⁺ + Mg²⁺, HCO₃⁻) хийх", "SAR, adj SAR, RSC, ионы балансыг тооцох", "USSL диаграмд ангилж FAO-29-ийн хязгаартай харьцуулах", "Таримал сонгож угаалгын хэрэгцээ LR-г тодорхойлох", "Улирал дамжсан хөрсний давсжилтыг LF, угаалгаар загварчлах", "Холих, гипсээр сайжруулах арга хэмжээг үнэлэх"],
    params: [
      { k: "smp", n: "Усны дээж", opts: Object.keys(SMP).map((k) => [k, SMP[k].n]), v: "well" },
      { k: "mix", n: "Туулын устай холих (Туулын хувь)", u: "%", min: 0, max: 90, step: 10, v: 0 },
      { k: "gyp", n: "Гипс нэмэх (Ca²⁺)", u: "мэкв/л", min: 0, max: 10, step: 1, v: 0 },
      { k: "crop", n: "Таримал", opts: Object.keys(CROPS).map((k) => [k, `${CROPS[k].n} (a = ${CROPS[k].a}, b = ${CROPS[k].b})`]), v: "wheat" },
      { k: "LF", n: "Угаалгын хувь LF", min: 0.05, max: 0.5, step: 0.05, v: 0.15, fmt: (v) => (v * 100).toFixed(0) + " %" },
      { k: "irr", n: "Улирлын усалгааны норм", u: "мм", min: 200, max: 700, step: 25, v: 400 },
      { k: "leach", n: "Намрын угаалгын усалгаа (150 мм)", bool: true, v: false },
      { k: "chart", n: "График", opts: [["seas", "Хөрсний давсжилт улирлаар"], ["yield", "Ургац – ECe (Маас–Хоффман)"], ["ions", "Ионы бүрэлдэхүүн"], ["lr", "Угаалгын хэрэгцээ – ECw"]], v: "seas" },
    ],
    actions: [{ k: "an", n: "Дээжийг шинжлэх", icon: "flask", pri: true }, { k: "all", n: "Бүх дээжийг ангилах", icon: "check" }, { k: "seas", n: "Давсжилтыг үнэлэх", icon: "timer" }],
    chart: CH.seas,
    cols: ["Дээж", "EC, дС/м", "Na⁺", "Ca²⁺", "Mg²⁺", "HCO₃⁻", "SAR", "adj SAR", "RSC", "USSL", "LR"],
    view: { pos: [-0.9, 7.6, 16.4], target: [-1.0, 1.1, 0.2] },
    reset() { st.ph = -1; st.t = 0; st.meas = null; recompute(); probe.position.y = 2.75; flM.emissiveIntensity = 0; drawUSSL(); drawChart(); st.chFull = false; X.act("an", { n: "Дээжийг шинжлэх", icon: "flask", on: false }); X.result(null); },
    onParam(k) { if (k === "chart") { st.chFull = true; return; } if (st.ph < 0) st.meas = null; recompute();
      if (k === "smp") X.step(0); if (k === "crop") X.step(3); if (k === "LF" || k === "irr" || k === "leach") X.step(4); if (k === "mix" || k === "gyp") X.step(5); },
    onAction(k) {
      if (k === "an") startAnalysis();
      else if (k === "all") { Object.keys(SMP).forEach((q, i) => { const m = measured(water(Object.assign({}, X.p, { smp: q })), 5000 + i * 13 + st.rec); X.row(rowOf(SMP[q].n.split(" (")[0] + (X.p.mix ? ` +${X.p.mix}%Т` : "") + (X.p.gyp ? ` +г${X.p.gyp}` : ""), m)); st.rec++; });
        X.step(1); X.step(2); X.result(`USSL ангилал: ${Object.keys(SMP).map((q) => `${SMP[q].n.split(" (")[0]} — <b>${chem(water(Object.assign({}, X.p, { smp: q }))).cls}</b>`).join("; ")}. C1–S1 ба C2–S1 — бараг бүх хөрсөнд тохиромжтой; C3 — сайн шүүрэлтэй хөрс, давсанд тэсвэртэй таримал; C4–S3/S4 — ердийн нөхцөлд тохиромжгүй (угаалга, гипс, холих шаардлагатай). Цэвэрлэсэн бохир усны RSC ≈ ${nf(chem(water(Object.assign({}, X.p, { smp: "ww" }))).RSC, 2)} мэкв/л — бикарбонатын асуудал.`); st.map = true; }
      else if (k === "seas") { X.setParam("chart", "seas"); st.chFull = true; X.step(4); X.result(resultOf(st.meas ? st.meas.o : water(), st.meas ? "Хэмжсэн дээж" : "Сонгосон дээж (лавлах утга)")); }
    },
    tick(dt) {
      if (st.ph >= 0) { st.t += dt; const ph = st.ph, f = clamp(st.t / PH[ph], 0, 1), o = water();
        if (ph === 0) beaker.setLevel(lerp(0.15, 0.55, f));
        else if (ph === 1) { probe.position.y = 2.75 - 1.1 * Math.sin(Math.PI * f); if (f > 0.3 && f < 0.75) ecm.scr.set([`EC ${nf(o.EC * (0.6 + 0.4 * clamp((f - 0.3) / 0.3, 0, 1)), 3)} дС/м`, `pH ${nf(o.pH, 2)} · 25.0 °C`]); }
        else if (ph === 2) { flM.emissiveIntensity = 2.2 * Math.sin(Math.PI * f); if (f > 0.5) fph.scr.set([`Na ${nf(o.Na, 2)} мэкв/л`, `K ${nf(o.K, 2)} мэкв/л`]); }
        else if (ph === 3) { bur.setLevel(lerp(0.9, 0.9 - clamp((o.Ca + o.Mg) / 40, 0.03, 0.4), f)); fl.setColor(f < 0.8 ? "#9f1239" : "#1d4ed8"); }
        else if (ph === 4) { bur.setLevel(lerp(0.9 - clamp((o.Ca + o.Mg) / 40, 0.03, 0.4), 0.9 - clamp((o.Ca + o.Mg) / 40, 0.03, 0.4) - clamp((o.HCO3 + o.CO3) / 50, 0.02, 0.3), f)); fl.setColor(f < 0.85 ? "#facc15" : "#fb7185"); }
        if (f >= 1) { st.ph++; st.t = 0; if (st.ph >= PH.length) { st.ph = -1; probe.position.y = 2.75; flM.emissiveIntensity = 0; X.act("an", { n: "Дээжийг шинжлэх", icon: "flask", on: false }); finishAnalysis(); } } }
      if (st.map && st.gO(dt)) { st.map = false; drawUSSL(); }
      if (st.chFull) { st.chFull = false; drawChart(); }
    },
    read() {
      const o = st.meas ? st.meas.o : water(), k = chem(o), cr = CROPS[X.p.crop], SE = st.SE;
      return [[st.meas ? "Хэмжсэн EC_w" : "EC_w (лавлах)", nf(o.EC, 2), "дС/м"], ["Na⁺ / Ca²⁺ / Mg²⁺", `${nf(o.Na, 2)} / ${nf(o.Ca, 2)} / ${nf(o.Mg, 2)}`, "мэкв/л"], ["SAR / adj SAR", `${nf(k.SAR, 2)} / ${nf(k.adj, 1)}`], ["RSC", `${nf(k.RSC, 2)} (${k.rsc})`, "мэкв/л"],
        ["USSL ангилал", k.cls], ["Ионы баланс", nf(k.bal, 1), "%"], ["LR (" + cr.n + ")", 5 * cr.a > o.EC ? pc(LRof(o.EC, cr), 0) : "∞"], ["ECe: 12 улирлын дараа / тогтворжсон", `${nf(SE.out[NSEAS][1], 2)} / ${nf(SE.ss, 2)}`, "дС/м"], ["Харьцангуй ургац (12-р улирал)", nf(SE.out[NSEAS][2], 0), "%"], ["Шинжилгээ", st.ph >= 0 ? ["цутгах", "EC хэмжих", "дөлөн фотометр", "ЭДТА титр", "хүчлийн титр"][st.ph] : st.meas ? "дууссан" : "—"]];
    },
    busy: () => st.ph >= 0,
    snap: () => ({ ph: st.ph, t: st.t, seq: st.seq, m: !!st.meas, rec: st.rec }),
    load(s) { if (!s) return; recompute(); st.seq = s.seq || 0; st.rec = s.rec || 0; st.ph = clamp(s.ph ?? -1, -1, PH.length - 1); st.t = +s.t || 0; if (s.m && st.ph < 0) { const m = measured(water(), 4000 + st.seq * 7 + Object.keys(SMP).indexOf(X.p.smp)); st.meas = { o: m, k: chem(m) }; } st.map = true; X.act("an", { n: st.ph >= 0 ? "Шинжилж байна…" : "Дээжийг шинжлэх", icon: st.ph >= 0 ? "timer" : "flask", on: st.ph >= 0 }); },
    dispose() {},
  };
};

/* ======================= net — усжуулалтын сувгийн сүлжээ: Маннинг, хаалга, Мориц, ээлжилсэн усалгаа ======================= */
MODES.net = (X) => {
  const NB = 9, AREA = 80e4, ETC = 5.5, TAW = 110, RAW = 55, DAYS = 30, CDG = 0.61; // 9 талбай × 80 га, ETc 5.5 мм/хоног (оргил сар)
  const CAN = { main: { b: 2.0, m: 1.5, S0: 3e-4, L: [2.0, 3.0, 3.0, 1.5] }, sec: { b: 1.0, m: 1.5, S0: 5e-4, L: [1.0, 1.5, 1.5] }, ter: { b: 0.5, m: 1.0, S0: 1e-3, L: 1.5 } };
  const GATE = { sec: { bg: 1.0, a: 0.55 }, ter: { bg: 0.5, a: 0.35 } };
  const LIN = {
    sl: { s: "Шороон (элсэрхэг)", n: "Шороон — элсэрхэг шавранцар (C = 0.66)", C: [0.66, 0.66, 0.66], nn: [0.025, 0.025, 0.027] },
    cl: { s: "Шороон (шавранцар)", n: "Шороон — шавранцар (C = 0.41)", C: [0.41, 0.41, 0.41], nn: [0.025, 0.025, 0.027] },
    main: { s: "Магистраль бетон", n: "Магистраль бетон, бусад шороон", C: [0.07, 0.66, 0.66], nn: [0.016, 0.025, 0.027] },
    con: { s: "Бүгд бетон", n: "Бүгд бетон доторлогоотой (C = 0.07)", C: [0.07, 0.07, 0.07], nn: [0.016, 0.016, 0.016] },
  };
  const EA = { furrow: { n: "Ховил (Ea = 0.55)", ea: 0.55 }, border: { n: "Зурвас (Ea = 0.65)", ea: 0.65 }, sprk: { n: "Борооцоор (Ea = 0.75)", ea: 0.75 } };
  const yN = (Q, c, n) => { if (!(Q > 1e-6)) return 0; let lo = 0, hi = 4; for (let k = 0; k < 42; k++) { const y = (lo + hi) / 2, A = (c.b + c.m * y) * y, P = c.b + 2 * y * Math.sqrt(1 + c.m * c.m); if (A * (A / P) ** (2 / 3) * Math.sqrt(c.S0) / n > Q) hi = y; else lo = y; } return (lo + hi) / 2; };
  const geo = (y, c) => { const A = (c.b + c.m * y) * y, P = c.b + 2 * y * Math.sqrt(1 + c.m * c.m), Tw = c.b + 2 * c.m * y; return { A, P, Tw }; };
  // Морицын шүүрэл: S = 0.0375·C·√(Q/V) м³/с·км (= 0.0375·C·√A)
  const seep = (Q, c, n, C, Lkm) => { if (!(Q > 1e-6)) return 0; const A = geo(yN(Q, c, n), c).A; return Math.min(Q, 0.0375 * C * Math.sqrt(A) * Lkm); };
  // хаалганы (усны доорх нүх) зарцуулалт: q = Cd·b·a·√(2g(y_дээд + 0.10 − y_доод(q)))
  function gateQ(yUp, Qav, a, g, c, n) { if (a <= 1e-4 || yUp <= 1e-4 || Qav <= 1e-6) return 0; let lo = 0, hi = Qav;
    for (let k = 0; k < 40; k++) { const q = (lo + hi) / 2, H = yUp + 0.1 - yN(q, c, n); if (H > 0 && CDG * g.bg * a * Math.sqrt(2 * GRAV * H) > q) lo = q; else hi = q; } return lo; }
  const qBlock = (ea) => AREA * ETC / 1000 / (ea * 86400); // талбайн хаалган дээрх тасралтгүй хэрэгцээ, м³/с
  // загварын (check) түвшин: зураг төслийн зарцуулалтын хэвийн гүн
  function design(P) { const lin = LIN[P.lin], qb = qBlock(0.6), Qs = 3 * qb * 1.15, yt = [0, 1, 2].map((i) => yN((3 - i) * Qs * 1.1, CAN.main, lin.nn[0])), yts = [0, 1, 2].map((k) => yN((3 - k) * qb * 1.08, CAN.sec, lin.nn[1])); return { yt, yts, qb }; }
  // нэг өдрийн тогтвортой урсгал (хаалганы тохиргоо cfg: sec[3], ter[9] — нээлт 0..1)
  function flows(P, cfg) {
    const lin = LIN[P.lin], D = design(P), o = { Q0: P.Q0, qm: [], ym: [], vm: [], qs: [0, 0, 0], ys: [], qt: new Float64Array(NB), del: new Float64Array(NB), sm: 0, ss: 0, st: 0, tail: 0, stail: 0 };
    let Q = P.Q0;
    for (let i = 0; i < 4; i++) {
      const s = seep(Q, CAN.main, lin.nn[0], lin.C[0], CAN.main.L[i]); o.sm += s; Q = Math.max(0, Q - s);
      const yn = yN(Q, CAN.main, lin.nn[0]); o.qm.push(Q); o.ym.push(yn); o.vm.push(Q > 1e-6 ? Q / geo(yn, CAN.main).A : 0);
      if (i === 3) break;
      const yUp = P.chk && Q > 0.15 ? Math.max(yn, D.yt[i]) : yn, qo = gateQ(yUp, cfg.rot ? Q / (3 - i) : Q * 0.98, cfg.sec[i] * GATE.sec.a, GATE.sec, CAN.sec, lin.nn[1]); Q -= qo; o.qs[i] = qo; // ээлжинд салбарын хаалгаар үлдсэн урсацыг тэнцүү хуваана
      // салбар суваг → 3 гурав дахь эрэмбийн суваг
      let Qs = qo; const ys = [];
      for (let k = 0; k < 3; k++) { const ss = seep(Qs, CAN.sec, lin.nn[1], lin.C[1], CAN.sec.L[k]); o.ss += ss; Qs = Math.max(0, Qs - ss); const ysn = yN(Qs, CAN.sec, lin.nn[1]); ys.push(ysn);
        const yU = P.chk && Qs > 0.04 ? Math.max(ysn, D.yts[k]) : ysn, j = i * 3 + k, qt = (k === 2 || cfg.rot) && cfg.ter[j] >= 0.999 ? Qs : gateQ(yU, Qs * (k === 2 ? 1 : 0.98), cfg.ter[j] * GATE.ter.a, GATE.ter, CAN.ter, lin.nn[2]);
        Qs -= qt; o.qt[j] = qt; const sT = seep(qt, CAN.ter, lin.nn[2], lin.C[2], CAN.ter.L); o.st += sT; o.del[j] = Math.max(0, qt - sT); }
      o.stail += Math.max(0, Qs); o.ys.push(ys);
    }
    o.tail = Math.max(0, Q); return o;
  }
  function cfgOf(P, d) { const op = P.open / 100;
    if (P.mode === "rot") { const k = Math.floor(d / 2) % 3, ter = new Float64Array(NB); for (let i = 0; i < 3; i++) ter[i * 3 + k] = 1; return { sec: [1, 1, 1], ter, key: "r" + k, rot: true }; } // ээлжинд: идэвхтэй Г-ийн доорх салбарын хэсгийг хаалтаар хааж бүх усыг тэр рүү оруулна
    return { sec: [op, op, op].map((v) => Math.min(1, v * 1.15)), ter: new Float64Array(NB).fill(op), key: "c" }; }
  function season(P = X.p) {
    const ea = EA[P.ea].ea, cache = {}, days = [], Dr = new Float64Array(NB).fill(30), vol = new Float64Array(NB), stress = new Int32Array(NB); let V0 = 0, Vdel = 0, Vsm = 0, Vss = 0, Vst = 0, Vtail = 0, Vdp = 0, Vfg = 0;
    for (let d = 0; d < DAYS; d++) { const cfg = cfgOf(P, d), F = cache[cfg.key] || (cache[cfg.key] = flows(P, cfg)), drs = [];
      for (let j = 0; j < NB; j++) { const v = F.del[j] * 86400; vol[j] += v; Vfg += v; const app = v * ea / AREA * 1000; let dr = Dr[j] + ETC - app; if (dr < 0) { Vdp += -dr * AREA / 1000 / ea; dr = 0; } Dr[j] = Math.min(TAW, dr); if (Dr[j] > RAW) stress[j]++; drs.push(Dr[j]); }
      V0 += P.Q0 * 86400; Vsm += F.sm * 86400; Vss += F.ss * 86400; Vst += F.st * 86400; Vtail += (F.tail + F.stail) * 86400; days.push({ F, Dr: drs, cfg }); }
    const req = AREA * ETC / 1000 * DAYS / ea, dpr = Array.from(vol, (v) => v / req), mu = dpr.reduce((a, b) => a + b, 0) / NB, sd = Math.sqrt(dpr.reduce((a, b) => a + (b - mu) ** 2, 0) / NB);
    const head = (dpr[0] + dpr[1] + dpr[2]) / 3, tailD = (dpr[6] + dpr[7] + dpr[8]) / 3, Vfgate = Vfg; // фермийн хаалга
    const Ec = (V0 - Vsm - Vss - Vtail) / V0, Ed = Vfgate / Math.max(1, V0 - Vsm - Vss - Vtail), Ep = Ec * Ed * ea;
    return { days, dpr, mu, cv: mu > 0 ? sd / mu : 0, ht: tailD > 0.01 ? head / tailD : Infinity, ade: dpr.reduce((a, b) => a + Math.min(1, b), 0) / NB, stress, sumStress: stress.reduce((a, b) => a + b, 0), Ec, Ed, Ea: ea, Ep, V0, Vsm, Vss, Vst, Vtail, Vfg, Vdp, req };
  }
  const st = { d: 0, run: false, acc: 0, S: null, rec: 0, gL: gate(5) };

  /* ---- 3D: сүлжээний диорама ---- */
  const Y0 = 0.12, SX = [-4.8, -0.6, 3.6], TZ = [-1.35, 0.25, 1.85], MZ = -2.15, HX = -7.0, TX = 7.5;
  X.add(X.rbox(16.2, Y0, 7.0, 0.04, "#7a9a4c", { r: 0.95 }), 0, 0, 0);
  const ftex = flowTex("#2a6fb0", "#5fa8dc"), mats = [];
  const waterRib = (pts, w, name) => { const t = ftex.clone(); t.needsUpdate = true; const m = own(X, "#ffffff", { map: t, r: 0.15, m: 0.1, op: 0.9 }); const r = X.add(mesh(ribbonGeo(pts, w, 1.2), m), 0, 0, 0); r.renderOrder = 1; if (name) X.tag(r, name); mats.push(m); return { r, m, t }; };
  const bed = (pts, w) => { X.add(mesh(ribbonGeo(pts.map(([x, y, z]) => [x, y - 0.012, z]), w + 0.12, 1), own(X, "#8a6d4d", { r: 0.95 })), 0, 0, 0); };
  const line3 = (x0, z0, x1, z1, y = Y0 + 0.02, n = 2) => Array.from({ length: n + 1 }, (_, i) => [lerp(x0, x1, i / n), y, lerp(z0, z1, i / n)]);
  // гол
  const riv = waterRib(line3(-8.1, -3.15, 8.1, -3.1, Y0 + 0.01, 20), 0.5, "Гол (усны эх үүсвэр)"); X.add(mesh(ribbonGeo(line3(-8.1, -3.15, 8.1, -3.1, Y0 + 0.002, 20), 0.66, 1), own(X, "#9c8a6a", { r: 0.95 })), 0, 0, 0);
  // магистраль 4 хэсэг
  const mX = [HX, SX[0], SX[1], SX[2], TX], mainR = [];
  for (let i = 0; i < 4; i++) { const p = line3(mX[i] + (i ? 0.1 : 0), MZ, mX[i + 1], MZ, Y0 + 0.02, 6); bed(p, 0.42); mainR.push(waterRib(p, 0.42, `Магистраль суваг М (${i + 1}-р хэсэг): b = 2.0 м, m = 1.5, i = 0.0003`)); }
  X.add(mesh(ribbonGeo(line3(TX, MZ, TX + 0.25, -3.05, Y0 + 0.02, 3), 0.18, 1), own(X, "#8a6d4d", { r: 0.95 })), 0, 0, 0);
  const tailR = waterRib(line3(TX, MZ, TX + 0.25, -3.05, Y0 + 0.03, 3), 0.14, "Сүүлийн хаялга (ашиглагдаагүй ус гол руу буцна)");
  X.add(mesh(ribbonGeo(line3(HX - 0.25, -3.0, HX, MZ, Y0 + 0.02, 3), 0.48, 1), own(X, "#8a6d4d", { r: 0.95 })), 0, 0, 0);
  const headR = waterRib(line3(HX - 0.25, -3.0, HX + 0.1, MZ, Y0 + 0.03, 3), 0.42);
  // салбар ба гурав дахь эрэмбийн суваг, талбай
  const secR = [], terR = [], blocks = [], blkM = [];
  const [fcv, fc] = canvas(128, 64); fc.fillStyle = "#ffffff"; fc.fillRect(0, 0, 128, 64); for (let i = 0; i < 16; i++) { fc.fillStyle = i % 2 ? "#d9e6c8" : "#ffffff"; fc.fillRect(0, i * 4, 128, 4); } const fTex = ctex(fcv); fTex.wrapS = fTex.wrapT = T.RepeatWrapping; fTex.repeat.set(1, 3);
  for (let i = 0; i < 3; i++) {
    const zs = [MZ + 0.22, TZ[0], TZ[1], TZ[2]], sr = [];
    for (let k = 0; k < 3; k++) { const p = line3(SX[i], zs[k], SX[i], zs[k + 1], Y0 + 0.022, 4); bed(p, 0.26); sr.push(waterRib(p, 0.26, `Салбар суваг С-${i + 1} (${k + 1}-р хэсэг): b = 1.0 м`)); }
    secR.push(sr);
    for (let k = 0; k < 3; k++) { const j = i * 3 + k, p = line3(SX[i] + 0.15, TZ[k], SX[i] + 3.55, TZ[k], Y0 + 0.024, 6); bed(p, 0.16); terR.push(waterRib(p, 0.16, `Гурав дахь эрэмбийн суваг Г-${i + 1}.${k + 1} (1.5 км)`));
      const m = own(X, "#4d8b31", { r: 0.9, map: fTex }); blkM.push(m); const b = X.add(X.box(3.3, 0.05, 1.22, m), SX[i] + 1.95, Y0, TZ[k] + 0.78); X.tag(b, `Талбай ${i + 1}.${k + 1}: 80 га`); blocks.push(b); }
  }
  // хаалганууд
  const leaves = [];
  function gateAt(x, z, w, rotY, name) { const g = new T.Group(); X.add(g, x, Y0, z, rotY); const c = "#b8b4ab";
    const p1 = X.box(0.07, 0.42, 0.12, c); p1.position.x = -w / 2 - 0.04; g.add(p1); const p2 = X.box(0.07, 0.42, 0.12, c); p2.position.x = w / 2 + 0.04; g.add(p2); const tb = X.box(w + 0.22, 0.06, 0.14, c); tb.position.y = 0.42; g.add(tb);
    const lf = X.box(w, 0.2, 0.04, "#475569", { m: 0.6 }); g.add(lf); const wh = X.cyl(0.07, 0.07, 0.03, "#b91c1c"); wh.rotation.x = Math.PI / 2; wh.position.set(0, 0.55, 0); g.add(wh); const sp2 = X.cyl(0.012, 0.012, 0.12, "#94a3b8"); sp2.position.y = 0.42; g.add(sp2);
    X.tag(g, name); leaves.push(lf); return lf; }
  const headLeaf = gateAt(HX - 0.05, -2.65, 0.44, Math.PI / 2 - 0.25, "Толгойн байгууламж — гол дээрх хаалт (Q₀)");
  const secLeaf = SX.map((x, i) => gateAt(x, MZ + 0.32, 0.28, 0, `С-${i + 1} салбарын хаалга (b = 1.0 м, нээлт ≤ 0.55 м)`));
  const terLeaf = []; SX.forEach((x, i) => TZ.forEach((z, k) => terLeaf.push(gateAt(x + 0.32, z, 0.17, Math.PI / 2, `Г-${i + 1}.${k + 1} хаалга (b = 0.5 м, нээлт ≤ 0.35 м)`))));
  const chkLeaf = SX.map((x, i) => gateAt(x + 0.42, MZ, 0.44, Math.PI / 2, `Магистралийн тохируулах (check) хаалт ${i + 1}`));
  // шошго
  const lbH = X.label("", [HX + 0.3, 1.1, MZ - 0.2], { cls: "big" }), lbT = X.label("", [TX - 0.4, 0.8, MZ], { cls: "hot" }), lbS = SX.map((x) => X.label("", [x + 0.6, 0.75, MZ + 0.7]));
  const lbD = X.label("", [0.6, 1.35, -3.0], { cls: "big" });

  function showDay() {
    const S = st.S, day = S.days[Math.min(st.d, DAYS - 1)], F = day.F, sc = (q, ref) => clamp(q / ref, 0, 1);
    const setW = (R, q, v, ref) => { R.r.visible = q > 0.004; R.m.opacity = 0.55 + 0.4 * sc(q, ref); R.v = v; };
    setW(headR, X.p.Q0, 0.5, 2); setW(riv, 3, 0.6, 3);
    for (let i = 0; i < 4; i++) setW(mainR[i], F.qm[i], F.vm[i], 1.5);
    setW(tailR, F.tail, 0.3, 0.3);
    for (let i = 0; i < 3; i++) { let Qs = F.qs[i]; for (let k = 0; k < 3; k++) { setW(secR[i][k], Qs, 0.4, 0.4); Qs -= F.qt[i * 3 + k]; } }
    for (let j = 0; j < NB; j++) { setW(terR[j], F.qt[j], 0.45, 0.25); const dr = day.Dr[j] / RAW; blkM[j].color.copy(X.col(dr < 0.6 ? "#4d8b31" : dr < 1 ? "#8bab3a" : dr < 1.5 ? "#c4b04c" : "#b08a4c")); }
    headLeaf.position.y = 0.05 + 0.3 * clamp(X.p.Q0 / 2.5, 0, 1);
    secLeaf.forEach((l, i) => (l.position.y = 0.04 + 0.32 * day.cfg.sec[i])); terLeaf.forEach((l, j) => (l.position.y = 0.04 + 0.32 * day.cfg.ter[j])); chkLeaf.forEach((l) => (l.position.y = X.p.chk ? 0.12 : 0.38));
    setL(lbH, `Q₀ = ${nf(X.p.Q0, 2)} м³/с`); setL(lbT, `Хаялга ${nf(F.tail + F.stail, 3)} м³/с`); lbS.forEach((l, i) => setL(l, `С-${i + 1}: ${nf(F.qs[i] * 1000, 0)} л/с`));
    setL(lbD, `${st.d + 1}-р өдөр · ${X.p.mode === "rot" ? `ээлж: Г-*.${Math.floor(st.d / 2) % 3 + 1}` : "тасралтгүй"} · Ec ${pc(S.Ec, 0)}`);
    st.chCur = true;
  }
  /* ---- график ---- */
  const CH = {
    dpr: { x: "", y: "хүргэлтийн харьцаа DPR, %", type: "line", series: [{ n: "" }] },
    loss: { x: "", y: "сарын эзлэхүүн, мянган м³", type: "line", series: [{ n: "" }] },
    prof: { x: "магистралийн км", y: "Q, м³/с · гүн y, м", type: "both", series: [{ n: "Q", c: "#2563eb" }, { n: "y (хэвийн гүн)", c: "#e11d48" }] },
    soil: { x: "өдөр", y: "хөрсний хомсдол Dr, мм", type: "line", series: [{ n: "Толгой (1.1)", c: "#16a34a" }, { n: "Дунд (2.2)", c: "#f59e0b" }, { n: "Сүүл (3.3)", c: "#e11d48" }] },
  };
  function drawChart() {
    const v = X.p.chart, S = st.S; X.chartCfg(Object.assign({}, CH[v], { lines: [], xr: undefined, yr: undefined }));
    if (v === "dpr") { X.chartCfg({ lines: [{ y: 100, n: "хэрэгцээ", c: "#0f172a" }, { y: 90, n: "90 %", c: "#94a3b8" }] }); X.bars(Array.from(S.dpr, (d, j) => [`${Math.floor(j / 3) + 1}.${j % 3 + 1}`, d * 100, d >= 0.9 ? "#16a34a" : d >= 0.7 ? "#f59e0b" : "#e11d48"])); return; }
    if (v === "loss") { X.bars([["Q₀", S.V0 / 1e3, "#2563eb"], ["Ф.хаалга", S.Vfg / 1e3, "#16a34a"], ["Шүүр. М", S.Vsm / 1e3, "#a16207"], ["Шүүр. С", S.Vss / 1e3, "#ca8a04"], ["Шүүр. Г", S.Vst / 1e3, "#eab308"], ["Хаялга", S.Vtail / 1e3, "#64748b"], ["Гүн шүүр.", S.Vdp / 1e3, "#7c3aed"]]); return; }
    X.plotClear();
    if (v === "prof") { const F = S.days[Math.min(st.d, DAYS - 1)].F, a = [], b = []; let km = 0; a.push([0, X.p.Q0]); b.push([0, yN(X.p.Q0, CAN.main, LIN[X.p.lin].nn[0])]); for (let i = 0; i < 4; i++) { km += CAN.main.L[i]; a.push([km, F.qm[i]]); b.push([km, F.ym[i]]); if (i < 3) { const q2 = F.qm[i] - F.qs[i]; a.push([km + 0.01, q2]); b.push([km + 0.01, yN(q2, CAN.main, LIN[X.p.lin].nn[0])]); } } X.plotSet(0, a); X.plotSet(1, b); X.chartCfg({ xr: [0, 9.5] }); }
    else { [0, 4, 8].forEach((j, s) => X.plotSet(s, S.days.slice(0, st.d + 1).map((d, i) => [i + 1, d.Dr[j]]))); X.chartCfg({ xr: [0, DAYS], yr: [0, TAW], lines: [{ y: RAW, n: "RAW", c: "#f59e0b" }, { y: TAW, n: "TAW", c: "#e11d48" }] }); }
  }
  function recompute() { st.S = season(); showDay(); st.chFull = true; }
  const rowOf = (name, S, P = X.p) => [name, nf(P.Q0, 2), LIN[P.lin].s, P.chk ? "тийм" : "үгүй", pc(S.Ec, 0), pc(S.Ed, 0), pc(S.Ea, 0), pc(S.Ep, 0), pc(S.mu, 0), nf(S.cv, 2), Number.isFinite(S.ht) ? nf(S.ht, 2) : "∞", String(S.sumStress)];
  function summary(S) { return `${X.p.mode === "rot" ? "Ээлжилсэн (6 хоногийн эргэлт, 2 хоног)" : `Тасралтгүй (хаалга ${X.p.open} %)`}, Q₀ = ${nf(X.p.Q0, 2)} м³/с, ${LIN[X.p.lin].n.toLowerCase()}${X.p.chk ? ", тохируулах хаалттай" : ""}: тээвэрлэлтийн ашигт үйл <b>Ec = ${pc(S.Ec, 0)}</b> (шүүрэл М ${nf(S.Vsm / S.V0 * 100, 1)} %, С ${nf(S.Vss / S.V0 * 100, 1)} %, хаялга ${nf(S.Vtail / S.V0 * 100, 1)} %), хуваарилалт Ed = ${pc(S.Ed, 0)}, услалт Ea = ${pc(S.Ea, 0)} → <b>нийт Ep = ${pc(S.Ep, 0)}</b>. Хүргэлтийн харьцаа DPR дунджаар ${pc(S.mu, 0)}, тэгш бус байдал CV = <b>${nf(S.cv, 2)}</b>, толгой/сүүл = ${Number.isFinite(S.ht) ? nf(S.ht, 2) : "∞"}; хангалт ${pc(S.ade, 0)}, стресстэй талбай-өдөр ${S.sumStress}.`; }

  return {
    title: "Усжуулалтын сувгийн сүлжээ — Маннинг, хаалга, Морицын шүүрэл, ээлжилсэн хуваарь, ашигт үйл, тэгш байдал",
    goal: "Магистраль → 3 салбар → 9 гурав дахь эрэмбийн сувагтай <b>усжуулалтын системд</b> (720 га) толгойн байгууламжаас авсан усыг <b>хаалгаар</b> хуваарилж, суваг бүрийн урсгалыг <b>Маннингийн</b> хэвийн гүнээр, <b>шүүрлийн алдагдлыг Морицын</b> томьёогоор тооцох; <b>ээлжилсэн ба тасралтгүй</b> хуваарь, тохируулах хаалт, доторлогооны нөлөөг <b>Ec × Ed × Ea</b> ашигт үйл ба талбай хоорондын <b>хүргэлтийн тэгш байдлаар</b> (DPR, толгой–сүүл) үнэлэх.",
    kit: ["Толгойн байгууламж (голын хаалт), магистраль суваг 9.5 км", "Салбар суваг С-1…С-3 (4 км), гурав дахь эрэмбийн Г (1.5 км)", "Босоо хаалга 12 ш, магистралийн тохируулах хаалт 3 ш", "Талбай 9 × 80 га (ETc 5.5 мм/хоног)", "Урсгал хэмжих босго/Паршаллын суваг, усны түвшний харуул"],
    theory: `<p><b>Маннинг:</b> Q = (1/n)·A·R<sup>2/3</sup>·√i, A = (b + my)y, P = b + 2y√(1 + m²), R = A/P; хэвийн гүн y<sub>n</sub>-г хоёр хуваах аргаар олно. n: шороон 0.025, бетон 0.016.</p>
<p><b>Хаалга</b> (усны доорх нүх): q = C<sub>d</sub>·b·a·√(2gΔh), C<sub>d</sub> = 0.61, Δh = y<sub>дээд</sub> + Δz − y<sub>доод</sub>(q). Магистраль дахь түвшин урсгалаас хамаардаг тул ус багатай үед <b>сүүлийн хэсэг</b> дутна; <b>тохируулах (check) хаалт</b> түвшинг зураг төслийн хэмжээнд барьж хуваарилалтыг тэгшилнэ. <b>Ээлжилсэн хуваарь:</b> салбарын хаалгаар магистралийн урсацыг салбаруудад тэнцүү хувааж, салбар бүрт зөвхөн нэг Г сувгийг 2 хоног бүтэн урсацаар услана (доод хэсгийг хаалтаар хаана) — 6 хоногийн эргэлт.</p>
<p><b>Морицын шүүрэл:</b> S = 0.0375·C·√(Q/V), м³/с·км; C (м³/м²·хоног): элсэрхэг шавранцар 0.66, шавранцар 0.41, бетон доторлогоо ≈ 0.07.</p>
<p><b>Ашигт үйл:</b> Ec = (Q₀ − шүүрэл<sub>М,С</sub> − хаялга)/Q₀; Ed = фермийн хаалга/салбарын гаралт; Ea — услалтын арга; Ep = Ec·Ed·Ea. <b>Хүргэлтийн харьцаа</b> DPR = хүргэсэн/шаардлагатай; тэгш байдал — CV(DPR), толгой/сүүлийн харьцаа (Molden & Gates, 1990). Талбайн хэрэгцээ: q = A·ETc/(Ea·86400).</p>`,
    safety: "Хаалгыг бүү огцом хаа — суваг дүүрч далан нурж, доод талд гидравлик цохилт үүснэ. Сувагт ус байхад хаалганы доор орохыг хориглоно; шлюз, хаалганы гарцад хашлага, аврах цагираг байлгана. Хаврын мөс хайлалтын үед сувгийг шалгаж байж ус тавина.",
    steps: ["Толгойн байгууламжаас авах Q₀, хуваарилалтын горимыг сонгох", "Улирлыг (30 хоног) гүйлгэж суваг бүрийн урсгал, хаалганы ажиллагааг ажиглах", "Морицын шүүрэл, хаялгаар тээвэрлэлтийн Ec-г тодорхойлох", "Хүргэлтийн харьцаа ба толгой–сүүлийн тэгш бус байдлыг шинжлэх", "Доторлогоо, тохируулах хаалт, ээлжилсэн хуваарийн нөлөөг харьцуулах", "Нийт ашигт үйл Ep = Ec·Ed·Ea-г тооцож дүгнэх"],
    params: [
      { k: "Q0", n: "Толгойн байгууламжаас авах Q₀", u: "м³/с", min: 0.2, max: 2.5, step: 0.05, v: 1.1 },
      { k: "mode", n: "Хуваарилалт", opts: [["cont", "Тасралтгүй (бүх хаалга нээлттэй)"], ["rot", "Ээлжилсэн (6 хоногийн эргэлт)"]], v: "cont" },
      { k: "open", n: "Хаалганы нээлт (тасралтгүй горимд)", u: "%", min: 10, max: 100, step: 5, v: 60 },
      { k: "lin", n: "Сувгийн доторлогоо", opts: Object.keys(LIN).map((k) => [k, LIN[k].n]), v: "sl" },
      { k: "chk", n: "Магистралийн тохируулах (check) хаалт", bool: true, v: false },
      { k: "ea", n: "Талбайн услалтын арга", opts: Object.keys(EA).map((k) => [k, EA[k].n]), v: "border" },
      { k: "chart", n: "График", opts: [["dpr", "Хүргэлтийн харьцаа талбай бүрээр"], ["loss", "Усны балансын бүрэлдэхүүн"], ["prof", "Магистралийн Q ба гүн"], ["soil", "Хөрсний хомсдол (толгой–сүүл)"]], v: "dpr" },
    ],
    actions: [{ k: "run", n: "Улирлыг гүйлгэх (30 хоног)", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "cmp", n: "Доторлогоо харьцуулах", icon: "shuffle" }, { k: "opt", n: "Шаардлагатай Q₀", icon: "zap" }],
    chart: CH.dpr,
    cols: ["Горим", "Q₀, м³/с", "Доторлогоо", "Check", "Ec", "Ed", "Ea", "Ep", "DPR̄", "CV", "Толгой/сүүл", "Стресс өдөр"],
    view: { pos: [0.3, 11.2, 11.6], target: [0.3, 0.2, 0.2] },
    reset() { st.d = 0; st.run = false; recompute(); drawChart(); st.chFull = false; X.act("run", { n: "Улирлыг гүйлгэх (30 хоног)", icon: "play", on: false }); X.result(null); },
    onParam(k) { if (k === "chart") { st.chFull = true; return; } recompute(); if (k === "Q0" || k === "mode" || k === "open") X.step(0); if (k === "lin" || k === "chk") X.step(4); if (k === "ea") X.step(5); },
    onAction(k) {
      if (k === "run") { if (st.d >= DAYS - 1) { st.d = 0; showDay(); } st.run = !st.run; X.act("run", { n: st.run ? "Түр зогсоох" : "Улирлыг гүйлгэх (30 хоног)", icon: st.run ? "pause" : "play", on: st.run }); X.step(1); }
      else if (k === "rec") { X.row(rowOf(X.p.mode === "rot" ? "Ээлжилсэн" : `Тасралтгүй ${X.p.open} %`, st.S)); st.rec++; X.step(3); X.result(summary(st.S)); }
      else if (k === "cmp") { const res = []; for (const l of Object.keys(LIN)) { const P = Object.assign({}, X.p, { lin: l }), S = season(P); X.row(rowOf("Харьцуулалт: " + LIN[l].s, S, P)); res.push([l, S]); }
        X.step(4); X.step(2); const a = res[0][1], b = res[3][1]; X.result(`Шороон сувагт (элсэрхэг шавранцар) шүүрлийн алдагдал ${nf((a.Vsm + a.Vss + a.Vst) / a.V0 * 100, 0)} % (Ec = ${pc(a.Ec, 0)}), бүгдийг бетоноор доторлоход ${nf((b.Vsm + b.Vss + b.Vst) / b.V0 * 100, 0)} % (Ec = ${pc(b.Ec, 0)}) → нийт Ep ${pc(a.Ep, 0)} → <b>${pc(b.Ep, 0)}</b>. Зөвхөн магистралийг доторлох нь хамгийн урт, том суваг тул өртөг/ашгийн харьцаа сайн. Шүүрсэн ус гүний усыг тэжээж, тал газарт намагшил, давсжилт үүсгэж болно.`); }
      else if (k === "opt") { const ok = (q) => { const S = season(Object.assign({}, X.p, { Q0: q })); return Math.min(...S.dpr) >= 0.9; };
        if (!ok(2.5)) { X.note("Q₀ = 2.5 м³/с үед ч бүх талбай 90 %-д хүрэхгүй — хуваарилалт (хаалга, check, ээлж)-ыг өөрчил", true); X.result("Толгойн байгууламжийн хамгийн их зарцуулалтад ч сүүлийн талбайнууд дутуу авч байна: асуудал нь усны хэмжээ биш, <b>хуваарилалт</b> (хаалганы нээлт, тохируулах хаалт, ээлжилсэн хуваарь)."); return; }
        let lo = 0.2, hi = 2.5; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (ok(m)) hi = m; else lo = m; } const q = Math.ceil(hi * 20) / 20; X.setParam("Q0", clamp(q, 0.2, 2.5)); recompute(); X.step(5);
        X.result(`Бүх талбайд DPR ≥ 90 % хүргэх хамгийн бага Q₀ ≈ <b>${nf(q, 2)} м³/с</b> (талбайн цэвэр хэрэгцээ ${nf(qBlock(EA[X.p.ea].ea) * NB, 2)} м³/с; зөрүү нь сувгийн алдагдал ба хуваарилалтын тэгш бус байдал). ${summary(st.S)}`); }
    },
    tick(dt) {
      if (st.run) { st.acc += dt * 2.5; while (st.acc >= 1) { st.acc -= 1; if (st.d < DAYS - 1) { st.d++; showDay(); } else { st.run = false; X.act("run", { n: "Дахин гүйлгэх", icon: "play", on: false }); X.step(1); X.step(2); X.step(3); X.result(summary(st.S)); break; } } }
      for (const R of [riv, headR, tailR, ...mainR, ...secR.flat(), ...terR]) if (R.r.visible) R.t.offset.x -= dt * (0.15 + (R.v || 0.3) * 0.9);
      if ((st.chFull || (st.chCur && (X.p.chart === "soil" || X.p.chart === "prof"))) && st.gL(dt)) { st.chFull = st.chCur = false; drawChart(); }
    },
    read() { const S = st.S; if (!S) return []; const F = S.days[Math.min(st.d, DAYS - 1)].F;
      return [["Өдөр", `${st.d + 1} / ${DAYS}`], ["Магистраль: эхэнд / төгсгөлд", `${nf(X.p.Q0, 2)} / ${nf(F.qm[3], 3)}`, "м³/с"], ["Гүн y (1-р хэсэг), хурд", `${nf(F.ym[0], 2)} м · ${nf(F.vm[0], 2)} м/с`], ["Салбар С-1 / С-2 / С-3", F.qs.map((q) => nf(q * 1000, 0)).join(" / "), "л/с"],
        ["Шүүрэл М / С / Г", `${nf(F.sm * 1000, 0)} / ${nf(F.ss * 1000, 0)} / ${nf(F.st * 1000, 0)}`, "л/с"], ["Хаялга", nf((F.tail + F.stail) * 1000, 0), "л/с"], ["Ec · Ed · Ea = Ep", `${pc(S.Ec, 0)} · ${pc(S.Ed, 0)} · ${pc(S.Ea, 0)} = ${pc(S.Ep, 0)}`], ["DPR дундаж / CV / толгой-сүүл", `${pc(S.mu, 0)} / ${nf(S.cv, 2)} / ${Number.isFinite(S.ht) ? nf(S.ht, 2) : "∞"}`]]; },
    busy: () => st.run,
    snap: () => ({ d: st.d, run: st.run, rec: st.rec }),
    load(s) { if (!s) return; recompute(); st.d = clamp(s.d | 0, 0, DAYS - 1); st.run = !!s.run; st.rec = s.rec || 0; showDay(); X.act("run", { n: st.run ? "Түр зогсоох" : "Улирлыг гүйлгэх (30 хоног)", icon: st.run ? "pause" : "play", on: st.run }); },
    dispose() { ftex.dispose(); fTex.dispose(); mats.forEach((m) => m.map && m.map.dispose()); },
  };
};

SG.sim("irr", (X, mode, sub) => (MODES[mode] || MODES.balance)(X, sub));
})();
