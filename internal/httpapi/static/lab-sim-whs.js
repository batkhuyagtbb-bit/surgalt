/* surgalt.mn — лабораторийн хөдөлгүүр «whs»: агуулах, нөөцийн удирдлага (ангилал «Нийлүүлэлтийн сүлжээ, логистик»).
   recv   — хүлээн авалт: ASN тулгалт (GS1-128 баркод), ISO 2859-1 түүвэр, ABC/COI slotting-ийн зардал, түүвэрлэх зам (S хэлбэр,
            хамгийн том завсар, буцах, Held–Karp оновчтой), мөр/цаг, FIFO ба FEFO-ийн хугацаа хэтрэлт
   invent — нөөцийн бодлого (s, Q) ба (R, S)-ийг 365 өдөр seed-тэй санамсаргүй эрэлт, хүргэлтийн хугацаагаар симуляцлах: EOQ, ROP,
            аюулгүйн нөөц z·σ_DL, fill rate (G(z)), CSL, нийт зардлын муруй, ABC–XYZ
   asrs   — AMR робот агуулах (goods-to-person): цаг–орон зайн захиалгат A* (Cooperative A*), хамгийн ойрын / Унгарын хуваарилалт,
            станцын дараалал, батарей (CC–CV цэнэглэлт), зөрчил ба түгжрэлийн шинжилгээ, роботын тооны шүүрдэлт
   dc     — кросс-док төв: хаалганы хуваарилалт (квадрат хуваарилалт — шунахай, 2-солилт, бүрэн хайлт + Унгар), конвейерийн хүчин
            чадал ба давалгаа, чиргүүлийн 3D ачилт (snap тор, эвристик), тэнхлэгийн ачаалал (моментын тэнцвэр), эзлэхүүний ашиглалт
   fcst   — эрэлтийн таамаг: SMA, SES, Холт, Холт–Винтерс (үржих улирал), улирлын гэнэн; MAPE, bias, tracking signal,
            хөдөлгөөнт баяр (Цагаан сар), σ_алдаа → аюулгүйн нөөц ба агуулахын дүүргэлт
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; агуулахыг масштабтай диорамаар харуулж, тооцоог бодит м, с, ш, ₮-өөр хийнэ.
   Кадр бүрд геометр, материал үүсгэхгүй; давтагдах биет — InstancedMesh; санамсаргүй тоо — seed-тэй mulberry32 (snap/load-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const grp = (v) => Number.isFinite(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const mnt = (v) => !Number.isFinite(v) ? "—" : Math.abs(v) >= 1e6 ? nf(v / 1e6, 2) + " сая ₮" : grp(v) + " ₮";
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
// хэвийн тархалт: нягт φ, тархалтын функц Φ (A&S 7.1.26), урвуу Φ⁻¹ (Acklam), алдагдлын функц G(z) = φ(z) − z·(1 − Φ(z))
const phi = (z) => Math.exp(-z * z / 2) / Math.sqrt(TAU);
function Phi(z) { const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2), p = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t, e = 1 - p * Math.exp(-z * z / 2); return z >= 0 ? 0.5 * (1 + e) : 0.5 * (1 - e); }
function zInv(p) {
  p = clamp(p, 1e-9, 1 - 1e-9);
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155211781];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const tail = (q) => (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  if (p < 0.02425) return tail(Math.sqrt(-2 * Math.log(p)));
  if (p > 1 - 0.02425) return -tail(Math.sqrt(-2 * Math.log(1 - p)));
  const q = p - 0.5, r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
const Gz = (z) => phi(z) - z * (1 - Phi(z));
// Унгарын арга (Кун–Мункрес, O(n²m)), n ≤ m: a[i][j] — зардал; ans[i] = мөр i-д оноосон багана
function hungarian(a, n, m) {
  const INF = 1e18, u = new Float64Array(n + 1), v = new Float64Array(m + 1), p = new Int32Array(m + 1), way = new Int32Array(m + 1), minv = new Float64Array(m + 1), used = new Uint8Array(m + 1);
  for (let i = 1; i <= n; i++) {
    p[0] = i; let j0 = 0; minv.fill(INF); used.fill(0);
    do {
      used[j0] = 1; const i0 = p[j0]; let delta = INF, j1 = 0;
      for (let j = 1; j <= m; j++) if (!used[j]) { const cur = a[i0 - 1][j - 1] - u[i0] - v[j]; if (cur < minv[j]) { minv[j] = cur; way[j] = j0; } if (minv[j] < delta) { delta = minv[j]; j1 = j; } }
      for (let j = 0; j <= m; j++) if (used[j]) { u[p[j]] += delta; v[j] -= delta; } else minv[j] -= delta;
      j0 = j1;
    } while (p[j0] !== 0 && j0 !== 0);
    do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
  }
  const ans = new Int32Array(n).fill(-1); for (let j = 1; j <= m; j++) if (p[j]) ans[p[j] - 1] = j - 1; return ans;
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function hatch(c, x, y, w, h, col, a = 0.16) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = col; c.globalAlpha = a; c.fillRect(x, y, w, h); c.globalAlpha = 0.35; c.strokeStyle = col; c.lineWidth = 3; for (let k = -h; k < w; k += 22) { c.beginPath(); c.moveTo(x + k, y + h); c.lineTo(x + k + h, y); c.stroke(); } c.restore(); c.strokeStyle = col; c.lineWidth = 4; c.strokeRect(x, y, w, h); }

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _c = T ? new T.Color() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
// imesh — динамик InstancedMesh; put/hide — instance-ийн байрлал, эргэлт (y), масштаб
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
function tint(im, n, hex, X) { const c = X.col(hex); for (let i = 0; i < n; i++) im.setColorAt(i, c); if (im.instanceColor) im.instanceColor.needsUpdate = true; }
// суурь нь y=0 дээр байх хайрцаг геометр; mergeG — хэд хэдэн геометрийг нэг болгоно (нэг draw call)
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
const cylG = (r, h, x = 0, y = 0, z = 0, seg = 14) => { const g = new T.CylinderGeometry(r, r, h, seg); g.translate(x, y + h / 2, z); return g; };
function mergeG(gs) {
  let nv = 0, ni = 0; for (const g of gs) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni); let ov = 0, oi = 0;
  for (const g of gs) {
    const n = g.attributes.position.count; pos.set(g.attributes.position.array, ov * 3); nor.set(g.attributes.normal.array, ov * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, ov * 2);
    if (g.index) { const a = g.index.array; for (let k = 0; k < a.length; k++) idx[oi + k] = a[k] + ov; oi += a.length; } else { for (let k = 0; k < n; k++) idx[oi + k] = ov + k; oi += n; }
    ov += n; g.dispose();
  }
  const m = new T.BufferGeometry(); m.setAttribute("position", new T.BufferAttribute(pos, 3)); m.setAttribute("normal", new T.BufferAttribute(nor, 3)); m.setAttribute("uv", new T.BufferAttribute(uv, 2)); m.setIndex(new T.BufferAttribute(idx, 1)); return m;
}
// урьдчилан хуваарилсан буфертэй шугам (Line): set([[x,y,z],…])
function pline(X, n, hex, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const ln = new T.Line(g, new T.LineBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, toneMapped: false })); ln.frustumCulled = false; ln.renderOrder = 2; (o.parent || X.g).add(ln);
  return { ln, a, n, set(pts) { const m = Math.min(n, pts.length); for (let i = 0; i < m; i++) { a[i * 3] = pts[i][0]; a[i * 3 + 1] = pts[i][1]; a[i * 3 + 2] = pts[i][2]; } g.attributes.position.needsUpdate = true; g.setDrawRange(0, m); }, count(m) { g.attributes.position.needsUpdate = true; g.setDrawRange(0, Math.min(n, m)); } };
}
// хөлтэй дэлгэц (X.screen): {g, scr}
function stand(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 768, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.z = -0.06; g.add(leg); const ft = X.box(Math.min(1.2, w * 0.5), 0.04, 0.5, "#334155"); ft.position.z = -0.06; g.add(ft); }
  return { g, scr };
}
// заагчийн цохилт: ptr.hit(obj) — сүүлийн даралтын туяагаар объектыг (InstancedMesh-ийн instanceId-тай) огтолно
function ptrTrack(X) {
  const P = { e: null, rc: new T.Raycaster() }, h = (e) => { P.e = { clientX: e.clientX, clientY: e.clientY }; };
  addEventListener("pointerdown", h, true); addEventListener("pointerup", h, true);
  P.hit = (obj) => { if (!P.e) return null; const r = X.ray(P.e); if (!r) return null; P.rc.ray.copy(r); return P.rc.intersectObject(obj, false)[0] || null; };
  P.off = () => { removeEventListener("pointerdown", h, true); removeEventListener("pointerup", h, true); };
  return P;
}
// өнгөний шатлал (дулааны зураг): pal(X, ["#..",…], n) → (t ∈ [0,1]) → THREE.Color (дахин ашиглагдана — хуулахгүй бол өөрчилж болохгүй)
function pal(X, stops, n = 48) {
  const cs = stops.map((h) => X.col(h)), out = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1) * (cs.length - 1), k = Math.min(cs.length - 2, Math.floor(t)); out.push(cs[k].clone().lerp(cs[k + 1], t - k)); }
  return (t) => out[clamp(Math.round(fin(t) * (n - 1)), 0, n - 1)];
}
const HEAT = ["#1e3a8a", "#0ea5e9", "#22c55e", "#facc15", "#ef4444"];

const M = {};

/* ======================= recv — хүлээн авалт, байршуулалт (slotting), түүвэрлэх зам ======================= */
M.recv = (X) => {
  const P = X.p;
  // бодит хэмжээс (м): 6 эгнээ × 2 тал × 10 тасаг × 3 давхар; I/O (савлагаа) урд-зүүн, хүлээн авах хаалга ар-зүүн
  const NA = 6, NB = 10, NLV = 3, NS = NA * 2 * NB * NLV, BW = 1.2, RD = 1.0, AW = 2.6, PITCH = AW + 2 * RD, CF = 1.5, LY = 2 * CF + NB * BW;
  const XD = -3.2, YD = -2.2, XK = -12.4, YK = 15.4, SC = 0.36, VS = 0.42, AX0 = -1.75, Z0 = 2.55, LVH = [0.12, 1.02, 1.92], HR = 2.85 * VS;
  const wx = (xm) => AX0 + xm * SC, wz = (ym) => Z0 - ym * SC;
  const VW = 1.0, TL = 12, TSET = 60, TLV = [6, 0, 8], VF = 1.8, TPAL = 75;
  const sA = (s) => (s / (2 * NB * NLV)) | 0, sSd = (s) => ((s / (NB * NLV)) | 0) % 2, sB = (s) => ((s / NLV) | 0) % NB, sL = (s) => s % NLV;
  const sX = (s) => sA(s) * PITCH, sY = (s) => CF + (sB(s) + 0.5) * BW, faceX = (s) => sX(s) + (sSd(s) ? 1 : -1) * (AW / 2 + RD / 2);
  const dIO = (x, y) => Math.abs(x - XD) + y - YD, dPut = (x, y) => Math.abs(x - XK) + YK - y;
  const sCost = new Float32Array(NS); for (let s = 0; s < NS; s++) sCost[s] = 2 * dIO(sX(s), sY(s)) / VW + TLV[sL(s)];
  const sOrd = Array.from({ length: NS }, (_, s) => s).sort((a, b) => sCost[a] - sCost[b] || a - b);
  const RN = { s: "S хэлбэр", lg: "Хамгийн том завсар", ret: "Буцах", opt: "Оновчтой (Held–Karp)" }, RCOL = { s: "#2563eb", lg: "#16a34a", ret: "#f59e0b", opt: "#a855f7" };
  const CLN = ["A", "B", "C"], CLC = ["#dc2626", "#f59e0b", "#3b82f6"], STC = { ok: "#22c55e", dev: "#fbbf24", rej: "#ef4444", hold: "#a78bfa" };
  const STN = { ok: "хүлээн авав", dev: "зөрүүтэй хүлээн авав", rej: "татгалзав", hold: "хорио (quarantine)" };
  // ISO 2859-1, ерөнхий шалгалтын II түвшин, хэвийн, нэг шатлалт: багцын хэмжээ → кодын үсэг, n; AQL → Ac (Re = Ac + 1) — сургалтын хялбаршуулсан хүснэгт
  const QLOT = [[90, 13, "E"], [150, 20, "F"], [280, 32, "G"], [500, 50, "H"], [1200, 80, "J"], [3200, 125, "K"], [10000, 200, "L"]];
  const QAC = { "1": [0, 0, 1, 1, 2, 3, 5], "2.5": [1, 1, 2, 3, 5, 7, 10], "4": [1, 2, 3, 5, 7, 10, 14] };
  const ptr = ptrTrack(X), heat = pal(X, HEAT), rslP = pal(X, ["#ef4444", "#f59e0b", "#22c55e"]);
  const cA = CLC.map((h) => X.col(h)), cST = {}; for (const k in STC) cST[k] = X.col(STC[k]); const cNew = X.col("#d6b98c"), cW = X.col("#ffffff"), cPend = X.col("#e11d48"), cDone = X.col("#22c55e"), cDef = X.col("#dc2626");

  let seed = 1, pseed = 1, aseed = 1, nS = 0, w = null, cls = null, vol = null, slf = null, rsl = null, skuSlot = null, costLine = 0, costRand = 0, costBest = 0;
  const slotSku = new Int16Array(NS).fill(-1), fillS = new Float32Array(NS);
  let picks = [], stops = [], RT = {}, asn = [], pals = [], scanned = 0, pDef = 0, qc = null, putInfo = null, fe = null, moved = [], cmpDone = false;
  const sku = (i) => "SKU-" + (1000 + i);
  const gtin = (i) => { const b = "8650123" + String(10000 + i).slice(-5); let s = 0; for (let k = 0; k < 12; k++) s += +b[k] * (k % 2 ? 3 : 1); return b + ((10 - s % 10) % 10); };
  const ymd = (days) => { const d = new Date(Date.UTC(2026, 2, 2) + Math.round(days) * 864e5); return String(d.getUTCFullYear() % 100).padStart(2, "0") + String(d.getUTCMonth() + 1).padStart(2, "0") + String(d.getUTCDate()).padStart(2, "0"); };

  /* ---- SKU каталог, ABC, slotting ---- */
  function genSku() {
    const r = rng(seed), s = +P.zipf; nS = Math.round(NS * +P.occ / 100);
    w = new Float64Array(nS); let sum = 0; for (let i = 0; i < nS; i++) { w[i] = 1 / Math.pow(i + 1, s); sum += w[i]; } for (let i = 0; i < nS; i++) w[i] /= sum;
    cls = new Uint8Array(nS); let cum = 0; for (let i = 0; i < nS; i++) { cls[i] = cum < 0.8 - 1e-9 ? 0 : cum < 0.95 - 1e-9 ? 1 : 2; cum += w[i]; }
    vol = new Float32Array(nS); slf = new Uint16Array(nS); rsl = new Float32Array(nS);
    for (let i = 0; i < nS; i++) { vol[i] = 0.01 + r() * 0.07; slf[i] = [180, 270, 365, 540, 720][(r() * 5) | 0]; rsl[i] = 0.25 + r() * 0.75; }
  }
  function slotting() {
    const r = rng(seed ^ 0xa5a5), md = P.slot; skuSlot = new Int16Array(nS); slotSku.fill(-1);
    if (md === "rand") { const pool = shuffle(sOrd.slice(), r); for (let i = 0; i < nS; i++) skuSlot[i] = pool[i]; }
    else if (md === "abc") { let k = 0; for (let c = 0; c < 3; c++) { const ids = []; for (let i = 0; i < nS; i++) if (cls[i] === c) ids.push(i); const zone = shuffle(c < 2 ? sOrd.slice(k, k + ids.length) : sOrd.slice(k), r); ids.forEach((id, j) => (skuSlot[id] = zone[j])); k += ids.length; } }
    else { const ids = Array.from({ length: nS }, (_, i) => i).sort((a, b) => vol[a] / w[a] - vol[b] / w[b]); ids.forEach((id, j) => (skuSlot[id] = sOrd[j])); }
    for (let i = 0; i < nS; i++) slotSku[skuSlot[i]] = i;
    costLine = 0; for (let i = 0; i < nS; i++) costLine += w[i] * sCost[skuSlot[i]];
    costRand = 0; for (let s = 0; s < NS; s++) costRand += sCost[s]; costRand /= NS;
    costBest = 0; for (let i = 0; i < nS; i++) costBest += w[i] * sCost[sOrd[i]];
    fillS.fill(0); const rf = rng(seed ^ 0x0f0f); for (let i = 0; i < nS; i++) fillS[skuSlot[i]] = 0.3 + rf() * 0.6;
  }

  /* ---- түүвэрлэх жагсаалт ба замууд ---- */
  function genList() {
    const r = rng(pseed), k = Math.min(+P.k, nS), used = new Set(); picks = [];
    for (let tries = 0; picks.length < k && tries < 4000; tries++) { let u = r(), i = 0; while (i < nS - 1 && (u -= w[i]) > 0) i++; if (!used.has(i)) { used.add(i); picks.push(i); } }
    for (let i = 0; picks.length < k && i < nS; i++) if (!used.has(i)) { used.add(i); picks.push(i); }
  }
  function stopsOf() { const m = new Map(); for (const i of picks) { const s = skuSlot[i], key = sA(s) * 100 + sB(s); if (!m.has(key)) m.set(key, { a: sA(s), x: sX(s), y: sY(s), sk: [] }); m.get(key).sk.push(i); } return [...m.values()]; }
  function byAisle(st) { const g = new Map(); for (const p of st) { if (!g.has(p.a)) g.set(p.a, []); g.get(p.a).push(p.y); } return [...g.entries()].sort((a, b) => a[0] - b[0]).map(([a, ys]) => ({ a, x: a * PITCH, ys: ys.sort((p, q) => p - q) })); }
  const plen = (pts) => { let d = 0; for (let i = 1; i < pts.length; i++) d += Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]); return d; };
  // S хэлбэр: сонгогдсон эгнээ бүрийг бүтэн туулна; сондгой тоотой бол сүүлчийнхэд орж буцна
  function rS(st) { const A = byAisle(st), pts = [[XD, YD], [XD, 0]]; let back = false;
    A.forEach((g, i) => { if (i === A.length - 1 && !back) pts.push([g.x, 0], [g.x, g.ys[g.ys.length - 1]], [g.x, 0]); else { pts.push([g.x, back ? LY : 0], [g.x, back ? 0 : LY]); back = !back; } });
    pts.push([XD, 0], [XD, YD]); return pts; }
  function rRet(st) { const pts = [[XD, YD], [XD, 0]]; for (const g of byAisle(st)) pts.push([g.x, 0], [g.x, g.ys[g.ys.length - 1]], [g.x, 0]); pts.push([XD, 0], [XD, YD]); return pts; }
  // хамгийн том завсар (Hall 1993): эхний ба сүүлийн эгнээг бүтэн, дундахыг урд/араас хамгийн том завсар хүртэл
  function rLG(st) {
    const A = byAisle(st); if (A.length < 2) return rRet(st);
    const pts = [[XD, YD], [XD, 0]], f = A[0], l = A[A.length - 1];
    const sp = A.slice(1, -1).map((g) => { const ys = g.ys, gaps = [ys[0]]; for (let i = 1; i < ys.length; i++) gaps.push(ys[i] - ys[i - 1]); gaps.push(LY - ys[ys.length - 1]);
      let j = 0; for (let i = 1; i < gaps.length; i++) if (gaps[i] > gaps[j]) j = i; return { x: g.x, fr: j > 0 ? ys[j - 1] : null, bk: j < ys.length ? ys[j] : null }; });
    pts.push([f.x, 0], [f.x, LY]); for (const s of sp) if (s.bk != null) pts.push([s.x, LY], [s.x, s.bk], [s.x, LY]);
    pts.push([l.x, LY], [l.x, 0]); for (let i = sp.length - 1; i >= 0; i--) if (sp[i].fr != null) pts.push([sp[i].x, 0], [sp[i].x, sp[i].fr], [sp[i].x, 0]);
    pts.push([XD, 0], [XD, YD]); return pts;
  }
  // оновчтой: эгнээ–хөндлөн замын графын зайгаар Held–Karp (2ⁿ·n² динамик программчлал) — n ≤ 14
  function rOpt(st) {
    const n = st.length; if (!n) return [[XD, YD], [XD, YD]];
    const dd = (p, q) => p.a === q.a ? Math.abs(p.y - q.y) : Math.abs(p.x - q.x) + Math.min(p.y + q.y, 2 * LY - p.y - q.y), d0 = (p) => Math.abs(p.x - XD) + p.y - YD;
    const N = 1 << n, C = new Float64Array(N * n).fill(Infinity), Pp = new Int8Array(N * n).fill(-1);
    for (let i = 0; i < n; i++) C[(1 << i) * n + i] = d0(st[i]);
    for (let m = 1; m < N; m++) for (let i = 0; i < n; i++) { const v = C[m * n + i]; if (!((m >> i) & 1) || v === Infinity) continue;
      for (let j = 0; j < n; j++) { if ((m >> j) & 1) continue; const mm = m | (1 << j), nv = v + dd(st[i], st[j]); if (nv < C[mm * n + j]) { C[mm * n + j] = nv; Pp[mm * n + j] = i; } } }
    let best = Infinity, bi = 0; for (let i = 0; i < n; i++) { const v = C[(N - 1) * n + i] + d0(st[i]); if (v < best) { best = v; bi = i; } }
    const ord = []; let m = N - 1, i = bi; while (i >= 0) { ord.push(i); const pi = Pp[m * n + i]; m &= ~(1 << i); i = pi; } ord.reverse();
    const pts = [[XD, YD], [XD, 0]]; let cur = null;
    for (const k of ord) { const q = st[k]; if (!cur) pts.push([q.x, 0], [q.x, q.y]); else if (cur.a === q.a) pts.push([q.x, q.y]); else { const yc = cur.y + q.y <= 2 * LY - cur.y - q.y ? 0 : LY; pts.push([cur.x, yc], [q.x, yc], [q.x, q.y]); } cur = q; }
    pts.push([cur.x, 0], [XD, 0], [XD, YD]); return pts;
  }
  function routes() {
    stops = stopsOf(); RT = {};
    const tl = picks.reduce((a, i) => a + TL + TLV[sL(skuSlot[i])], 0);
    for (const k of ["s", "lg", "ret", "opt"]) { const pts = (k === "s" ? rS : k === "lg" ? rLG : k === "ret" ? rRet : rOpt)(stops), d = plen(pts), t = d / VW + tl + TSET; RT[k] = { pts, d, t, lph: picks.length / t * 3600 }; }
  }

  /* ---- ASN, баркод, түүвэр, байршуулалт, FEFO ---- */
  function genASN() {
    const r = rng(aseed), bad = 1 - +P.rel / 100; asn = []; pals = []; scanned = 0; qc = null; putInfo = null; fe = null; moved = [];
    const nL = 7 + ((r() * 3) | 0), used = new Set(), top = Math.max(12, Math.round(nS * 0.5));
    for (let i = 0; i < nL; i++) {
      let s; do s = (r() * top) | 0; while (used.has(s)); used.add(s);
      const q = 24 + 8 * ((r() * 6) | 0), lot = "L" + (2400 + ((r() * 500) | 0)), ex = Math.round(slf[s] * (0.75 + r() * 0.22));
      asn.push({ s, q, lot, ex }); const p = { a: i, s, q, lot, ex, dmg: false, st: null, msg: "" }, u = r();
      if (u < bad * 0.3) p.q = q - 2 - ((r() * q * 0.25) | 0); else if (u < bad * 0.5) p.q = q + 2 + ((r() * 6) | 0);
      else if (u < bad * 0.72) { p.ex = Math.round(slf[s] * (0.18 + r() * 0.35)); p.lot = lot + "R"; } else if (u < bad * 0.9) p.dmg = true;
      pals.push(p);
    }
    if (r() < 0.15 + bad) { let s; do s = (r() * nS) | 0; while (used.has(s)); pals.push({ a: -1, s, q: 12 + 6 * ((r() * 3) | 0), lot: "L" + (2400 + ((r() * 500) | 0)), ex: Math.round(slf[s] * 0.8), dmg: false, st: null, msg: "" }); }
    shuffle(pals, r); pals.forEach((p, i) => (p.slot = i)); pDef = 0.003 + bad * 0.09 * r();
  }
  function judge(p) {
    const A = p.a >= 0 ? asn[p.a] : null, rs = p.ex / slf[p.s] * 100, m = [];
    if (!A) { p.st = "hold"; p.msg = "ASN-д байхгүй SKU"; return; }
    if (p.dmg) m.push("сав баглаа гэмтэлтэй"); if (rs < +P.rsl) m.push(`RSL ${nf(rs, 0)} % < ${+P.rsl} %`);
    const dq = p.q - A.q; if (dq) m.push(dq < 0 ? `дутуу ${-dq} хайрцаг` : `илүү +${dq} хайрцаг`); if (p.lot !== A.lot) m.push("лот зөрсөн");
    p.st = p.dmg || rs < +P.rsl ? "rej" : m.length ? "dev" : "ok"; p.msg = m.length ? m.join(", ") : "ASN-тэй тохирсон";
  }
  const accepted = (p) => (p.st === "ok" || p.st === "dev") && (!qc || qc.ok);
  function qcPlan(N) { let k = QLOT.findIndex((l) => N <= l[0]); if (k < 0) k = QLOT.length - 1; const n = Math.min(N, QLOT[k][1]); return { L: QLOT[k][2], n, ac: QAC[P.aql][k] }; }
  function pa(n, ac, p) { if (p <= 0) return 1; if (p >= 1) return ac >= n ? 1 : 0; let t = Math.pow(1 - p, n), s = t; for (let k = 0; k < ac; k++) { t *= (n - k) / (k + 1) * p / (1 - p); s += t; } return clamp(s, 0, 1); }
  function fefo() {
    const r = rng(aseed ^ 0x3c3c), out = { fifo: 0, fefo: 0, viol: 0, tot: 0 };
    for (const p of pals) {
      if (!accepted(p)) continue;
      const dd = Math.max(0.3, w[p.s] * +P.lpd * 1.2), e1 = 15 + r() * 60, e2 = r() < 0.4 ? e1 - 5 - r() * 10 : e1 + 20 + r() * 90;
      const base = [{ rc: -40, ex: e1, q: Math.round(dd * (8 + r() * 20)) }, { rc: -12, ex: Math.max(3, e2), q: Math.round(dd * (8 + r() * 25)) }, { rc: 0, ex: p.ex, q: p.q }];
      for (const pol of ["fifo", "fefo"]) {
        const Ls = base.map((l) => ({ rc: l.rc, ex: l.ex, q: l.q })); let waste = 0, carry = 0;
        for (let d = 0; d < 120; d++) {
          for (const l of Ls) if (l.q > 0 && l.ex <= d) { waste += l.q; l.q = 0; }
          carry += dd; let need = Math.floor(carry); carry -= need;
          const av = Ls.filter((l) => l.q > 0).sort(pol === "fifo" ? (a, b) => a.rc - b.rc : (a, b) => a.ex - b.ex);
          if (pol === "fifo" && av.length > 1 && need > 0 && av[0].ex > Math.min(...av.map((l) => l.ex))) out.viol++;
          for (const l of av) { if (need <= 0) break; const t = Math.min(l.q, need); l.q -= t; need -= t; }
        }
        out[pol] += waste;
      }
      out.tot += base.reduce((a, l) => a + l.q, 0);
    }
    return out;
  }

  /* ---- 3D: шал, тавиур, хайрцаг, хаалга, чиргүүл ---- */
  const FW = 16.4, FD = 7.4, [fcv, fc] = canvas(1640, 740), ftex = ctex(fcv);
  const fx = (x) => (x + FW / 2) / FW * 1640, fz = (z) => (z + FD / 2) / FD * 740;
  (function drawFloor() {
    const c = fc; c.fillStyle = "#c9ced6"; c.fillRect(0, 0, 1640, 740);
    const r = rng(11); for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(60,70,80,${0.03 + r() * 0.05})`; c.fillRect(r() * 1640, r() * 740, 2 + r() * 4, 2 + r() * 4); }
    hatch(c, fx(-7.75), fz(-2.65), fx(-4.25) - fx(-7.75), fz(0.35) - fz(-2.65), "#2563eb"); txt(c, "ХҮЛЭЭН АВАХ БҮС", fx(-6.0), fz(0.12), { f: F(26, 800), c: "#1e3a8a", a: "center" });
    hatch(c, fx(-4.1), fz(-2.65), fx(-2.85) - fx(-4.1), fz(-1.3) - fz(-2.65), "#7c3aed"); txt(c, "ХОРИО", fx(-3.47), fz(-1.5), { f: F(22, 800), c: "#5b21b6", a: "center" });
    hatch(c, fx(-5.3), fz(1.75), fx(-3.5) - fx(-5.3), fz(2.95) - fz(1.75), "#0f766e"); txt(c, "ЧАНАРЫН ШАЛГАЛТ", fx(-4.4), fz(3.15), { f: F(22, 800), c: "#115e59", a: "center" });
    hatch(c, fx(wx(XD) - 0.6), fz(wz(YD) - 0.35), 120, 70, "#b45309"); txt(c, "I/O · САВЛАГАА", fx(wx(XD)), fz(wz(YD) + 0.25), { f: F(20, 800), c: "#92400e", a: "center" });
    c.strokeStyle = "#eab308"; c.lineWidth = 4;
    for (let a = 0; a < NA; a++) { const x0 = fx(wx(a * PITCH - AW / 2)), x1 = fx(wx(a * PITCH + AW / 2)), z0 = fz(wz(CF)), z1 = fz(wz(LY - CF)); c.beginPath(); c.moveTo(x0, z0); c.lineTo(x0, z1); c.moveTo(x1, z0); c.lineTo(x1, z1); c.stroke();
      txt(c, String(a + 1), fx(wx(a * PITCH)), fz(wz(0.2)), { f: F(36, 800), c: "#1e3a8a", a: "center" }); }
    c.setLineDash([18, 12]); c.strokeStyle = "#f8fafc"; c.lineWidth = 3;
    for (const y of [0, LY]) { c.beginPath(); c.moveTo(fx(wx(XD)), fz(wz(y))); c.lineTo(fx(wx((NA - 1) * PITCH + 1.2)), fz(wz(y))); c.stroke(); }
    c.setLineDash([]); txt(c, "Урд хөндлөн зам", fx(wx(13)), fz(wz(-0.7)), { f: F(20, 700), c: "#475569", a: "center" }); txt(c, "Арын хөндлөн зам", fx(wx(13)), fz(wz(LY + 0.7)), { f: F(20, 700), c: "#475569", a: "center" });
    ftex.needsUpdate = true;
  })();
  X.add(X.box(FW + 0.2, 0.12, FD + 0.2, "#475569", { r: 0.8 }), 0, -0.12, 0);
  const floor = new T.Mesh(new T.PlaneGeometry(FW, FD), new T.MeshStandardMaterial({ map: ftex, roughness: 0.85 })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.003; floor.receiveShadow = true; X.g.add(floor);
  // тавиур: босоо багана, хэвтээ дам нуруу (InstancedMesh)
  const upr = imesh(X, boxG(0.035, HR, 0.035), X.mat("#1d4ed8", { m: 0.4, r: 0.45 }), NA * 2 * (NB + 1) * 2), beam = imesh(X, new T.BoxGeometry(0.03, 0.035, 1), X.mat("#f97316", { m: 0.3, r: 0.5 }), NA * 2 * NLV * 2);
  { let iu = 0, ib = 0; for (let a = 0; a < NA; a++) for (let sd = 0; sd < 2; sd++) { const cx = wx(a * PITCH + (sd ? 1 : -1) * (AW / 2 + RD / 2));
    for (const dx of [-0.16, 0.16]) { for (let b = 0; b <= NB; b++) put(upr, iu++, cx + dx, 0, wz(CF + b * BW)); for (let l = 0; l < NLV; l++) put(beam, ib++, cx + dx, LVH[l] * VS, wz(CF + NB * BW / 2), 1, 1, NB * BW * SC); } } }
  upr.castShadow = beam.castShadow = true;
  // хайрцаг (нүд бүрд нэг) — өнгө: дулааны зураг / ABC / RSL
  const boxIM = imesh(X, boxG(0.26, 1, 0.36), own(X, "#ffffff", { r: 0.7 }), NS); boxIM.castShadow = true; boxIM.receiveShadow = true;
  for (let s = 0; s < NS; s++) boxIM.setColorAt(s, cNew);
  X.tag(boxIM, "Тавиурын нүд — товшвол SKU-ийн мэдээлэл", () => {
    const h = ptr.hit(boxIM); if (!h || h.instanceId == null) return; const s = h.instanceId, i = slotSku[s]; if (i < 0) { X.note(`Эгнээ ${sA(s) + 1}, тасаг ${sB(s) + 1}, давхар ${sL(s) + 1}: хоосон нүд`); return; }
    X.note(`${sku(i)} (${CLN[cls[i]]}): эгнээ ${sA(s) + 1}, ${sSd(s) ? "баруун" : "зүүн"} тал, тасаг ${sB(s) + 1}, давхар ${sL(s) + 1} · ${nf(w[i] * +P.lpd, 1)} мөр/өдөр · нэг мөрийн зардал ${nf(sCost[s], 0)} с`);
  });
  // арын хана, хүлээн авах хаалга, гадна талбай, чиргүүл
  const wallM = X.mat("#94a3b8", { r: 0.8 });
  X.add(X.box(1.35, 1.3, 0.12, wallM), -7.53, 0, -3.15); X.add(X.box(2.85, 1.3, 0.12, wallM), -4.13, 0, -3.15); X.add(X.box(1.3, 0.25, 0.12, wallM), -6.2, 1.05, -3.15);
  X.add(X.box(5.6, 0.08, 3.4, "#334155", { r: 0.9 }), -5.5, -0.52, -5.1);
  const trl = new T.Group(); X.add(trl, -6.2, 0, -5.0);
  { const tf = X.box(1.3, 0.05, 3.5, "#52525b", { m: 0.3 }); tf.position.y = -0.05; trl.add(tf); } [-0.64, 0.64].forEach((x) => { const sw = X.box(0.04, 1.2, 3.5, "#e2e8f0", { r: 0.6 }); sw.position.x = x; trl.add(sw); });
  const fw = X.box(1.3, 1.2, 0.05, "#e2e8f0", { r: 0.6 }); fw.position.z = -1.73; trl.add(fw); const roof = X.box(1.32, 0.03, 3.5, X.mat("#e2e8f0", { op: 0.25 })); roof.position.y = 1.2; trl.add(roof);
  const chs = X.box(1.0, 0.45, 3.0, "#1f2937", { m: 0.5 }); chs.position.y = -0.47; trl.add(chs);
  [0.6, 1.1].forEach((z) => [-0.55, 0.55].forEach((x) => { const wh = X.cyl(0.2, 0.2, 0.2, "#111827", { r: 0.8 }); wh.rotation.z = Math.PI / 2; wh.position.set(x, -0.3, z); trl.add(wh); }));
  // палетууд (чиргүүл → хүлээн авах бүс)
  const NP = 12, palB = imesh(X, boxG(0.42, 0.05, 0.36), X.mat("#a16207", { r: 0.85 }), NP), palL = imesh(X, boxG(0.38, 1, 0.32), own(X, "#ffffff", { r: 0.65 }), NP);
  for (let i = 0; i < NP; i++) { hide(palB, i); hide(palL, i); palL.setColorAt(i, cNew); }
  const trlPos = (k) => [-6.2 + (k % 2 ? 0.27 : -0.27), -3.75 - ((k / 2) | 0) * 0.5], stgPos = (k) => [-7.35 + (k % 4) * 0.8, -2.25 + ((k / 4) | 0) * 0.85];
  X.tag(palL, "Ирсэн палет — товшвол баркодыг уншуулна", () => I.onAction("scan"));
  // баркод уншигч ба лазер, дэлгэц
  const scn = new T.Group(); X.add(scn, -5.35, 0.55, -2.55); scn.add(X.box(0.1, 0.18, 0.06, "#facc15", { r: 0.4 })); const sh = X.box(0.08, 0.06, 0.22, "#1f2937"); sh.position.set(0, 0.17, -0.06); scn.add(sh);
  const lzr = new T.Mesh(new T.BoxGeometry(0.012, 0.012, 1), new T.MeshBasicMaterial({ color: X.col("#ff2d2d"), transparent: true, opacity: 0.9, toneMapped: false })); lzr.visible = false; X.g.add(lzr);
  X.tag(scn, "Гар баркод уншигч (GS1-128: AI 01, 10, 17, 37)", () => I.onAction("scan"));
  const sc = stand(X, 2.7, 1.45, 0.55, { px: 768 }); X.add(sc.g, -6.75, 0, 1.25); X.tag(sc.g, "Хүлээн авалтын терминал (WMS)");
  // чанарын шалгалтын ширээ, түүврийн хайрцгууд
  X.add(X.box(1.5, 0.48, 0.7, "#64748b", { m: 0.3 }), -4.4, 0, 2.35); const qcIM = imesh(X, boxG(0.11, 0.08, 0.11), own(X, "#ffffff", { r: 0.7 }), 32);
  for (let i = 0; i < 32; i++) { hide(qcIM, i); qcIM.setColorAt(i, cNew); } X.tag(qcIM, "Чанарын түүвэр (ISO 2859-1)");
  // I/O ширээ, түүвэрлэгч ба тэрэг
  const io = X.add(X.box(0.9, 0.42, 0.45, "#b45309", { r: 0.6 }), wx(XD), 0, wz(YD) + 0.15); X.tag(io, "Түүвэр эхлэх/дуусах I/O цэг ба савлагаа");
  const cart = new T.Group(); X.add(cart, wx(XD), 0, wz(YD));
  { const b = X.box(0.3, 0.04, 0.2, "#334155", { m: 0.4 }); b.position.y = 0.05; cart.add(b); const bk = X.box(0.28, 0.14, 0.18, X.mat("#60a5fa", { op: 0.55 })); bk.position.y = 0.09; cart.add(bk);
    const hd = X.cyl(0.012, 0.012, 0.3, "#94a3b8"); hd.position.set(-0.16, 0.05, 0); cart.add(hd); const body = X.cyl(0.055, 0.065, 0.3, "#f97316"); body.position.set(-0.27, 0, 0); cart.add(body);
    const head = X.sphere(0.05, "#fcd9b6"); head.position.set(-0.27, 0.36, 0); cart.add(head); }
  X.tag(cart, "Түүвэрлэгч ба тэрэг (алхах хурд 1.0 м/с)");
  // замын тууз (сонгосон арга) ба оновчтой замын шугам, түүврийн тэмдэг
  const RIB = 90, ribM = own(X, "#2563eb", { e: "#2563eb", ei: 0.35 }), rib = imesh(X, new T.BoxGeometry(1, 1, 1), ribM, RIB); for (let i = 0; i < RIB; i++) hide(rib, i);
  const optL = pline(X, 120, "#c084fc"), MK = 14, mkG = new T.ConeGeometry(0.075, 0.2, 10); mkG.rotateX(Math.PI); mkG.translate(0, 0.1, 0);
  const mk = imesh(X, mkG, own(X, "#ffffff", { e: "#ffffff", ei: 0.25 }), MK); for (let i = 0; i < MK; i++) { hide(mk, i); mk.setColorAt(i, cPend); }
  X.label("Хүлээн авах хаалга", [-6.2, 1.55, -3.15]); X.label("I/O · савлагаа", [wx(XD), 0.85, wz(YD)]); X.label("Чанарын шалгалт", [-4.4, 1.0, 2.35]);
  const lblR = X.label("", [wx(12), HR + 0.55, wz(LY / 2)], { cls: "big" });

  /* ---- 3D шинэчлэл ---- */
  function paintBoxes() {
    const md = P.col; let wmax = 0, wmin = Infinity; for (let i = 0; i < nS; i++) { wmax = Math.max(wmax, w[i]); wmin = Math.min(wmin, w[i]); }
    const lr = Math.log(wmax / wmin) || 1;
    for (let s = 0; s < NS; s++) {
      const i = slotSku[s]; if (i < 0 || fillS[s] <= 0) { hide(boxIM, s); continue; }
      put(boxIM, s, wx(faceX(s)), LVH[sL(s)] * VS + 0.022, wz(sY(s)), 1, 0.06 + 0.26 * fillS[s], 1);
      boxIM.setColorAt(s, md === "abc" ? cA[cls[i]] : md === "rsl" ? rslP(rsl[i]) : heat(Math.log(w[i] / wmin) / lr));
    }
    boxIM.instanceMatrix.needsUpdate = true; if (boxIM.instanceColor) boxIM.instanceColor.needsUpdate = true;
  }
  let pmv = null, lzT = 0, pulse = 0;
  function placePallets() {
    pals.forEach((p, k) => { const [x, z] = k < scanned ? stgPos(k) : trlPos(p.slot); put(palB, k, x, 0, z); put(palL, k, x, 0.05, z, 1, 0.12 + p.q / 64 * 0.36, 1); palL.setColorAt(k, k < scanned ? cST[p.st] || cNew : cNew); });
    for (let k = pals.length; k < NP; k++) { hide(palB, k); hide(palL, k); }
    palB.instanceMatrix.needsUpdate = palL.instanceMatrix.needsUpdate = true; if (palL.instanceColor) palL.instanceColor.needsUpdate = true;
  }
  function showQC() {
    const n = qc ? Math.min(32, qc.n) : 0, nd = qc ? (qc.d ? Math.max(1, Math.round(qc.d * n / qc.n)) : 0) : 0;
    for (let i = 0; i < 32; i++) { if (i >= n) { hide(qcIM, i); continue; } put(qcIM, i, -5.0 + (i % 8) * 0.17, 0.48, 2.13 + ((i / 8) | 0) * 0.15); qcIM.setColorAt(i, i < nd ? cDef : cNew); }
    qcIM.instanceMatrix.needsUpdate = true; if (qcIM.instanceColor) qcIM.instanceColor.needsUpdate = true;
  }
  const cartS = { on: false, s: 0, pause: 0, k: 0, seg: 1, pts: [], cum: [], stopS: [], stopI: [] };
  function drawRoute() {
    const k = P.route, R0 = RT[k]; if (!R0) return; const pts = R0.pts;
    ribM.color.copy(X.col(RCOL[k])); ribM.emissive.copy(ribM.color);
    let n = 0; for (let i = 1; i < pts.length && n < RIB; i++) { const x1 = wx(pts[i - 1][0]), z1 = wz(pts[i - 1][1]), x2 = wx(pts[i][0]), z2 = wz(pts[i][1]), len = Math.hypot(x2 - x1, z2 - z1); if (len < 1e-4) continue; put(rib, n++, (x1 + x2) / 2, 0.012 + (i % 3) * 0.004, (z1 + z2) / 2, len + 0.07, 0.016, 0.07, -Math.atan2(z2 - z1, x2 - x1)); }
    for (let i = n; i < RIB; i++) hide(rib, i); rib.instanceMatrix.needsUpdate = true;
    optL.set(RT.opt.pts.map((p) => [wx(p[0]), 0.06, wz(p[1])])); optL.ln.visible = k !== "opt";
    stops.forEach((st, i) => { if (i >= MK) return; put(mk, i, wx(st.x), HR + 0.08, wz(st.y)); mk.setColorAt(i, cPend); }); for (let i = stops.length; i < MK; i++) hide(mk, i);
    mk.instanceMatrix.needsUpdate = true; if (mk.instanceColor) mk.instanceColor.needsUpdate = true;
    // тэрэгний замын урт ба зогсох цэгүүд
    cartS.pts = pts; cartS.cum = [0]; for (let i = 1; i < pts.length; i++) cartS.cum.push(cartS.cum[i - 1] + Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]));
    cartS.stopS = []; cartS.stopI = [];
    stops.forEach((st, si) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; if (Math.abs(a[0] - st.x) < 1e-6 && Math.abs(b[0] - st.x) < 1e-6 && st.y >= Math.min(a[1], b[1]) - 1e-6 && st.y <= Math.max(a[1], b[1]) + 1e-6) { cartS.stopS.push(cartS.cum[i - 1] + Math.abs(st.y - a[1])); cartS.stopI.push(si); return; } } });
    const o = cartS.stopS.map((s, i) => [s, cartS.stopI[i]]).sort((a, b) => a[0] - b[0]); cartS.stopS = o.map((v) => v[0]); cartS.stopI = o.map((v) => v[1]);
    cartS.on = false; cartS.s = 0; cartS.k = 0; cartS.seg = 1; cart.position.set(wx(XD), 0, wz(YD));
    setL(lblR, `${RN[k]}: ${nf(R0.d, 0)} м · ${nf(R0.lph, 0)} мөр/цаг`);
  }
  function drawScr(p) {
    sc.scr.set((c, W, H) => {
      txt(c, "ХҮЛЭЭН АВАЛТ · GS1-128", 24, 34, { f: F(30, 800), c: "#93c5fd" }); txt(c, `${scanned}/${pals.length} палет`, W - 24, 34, { f: F(28, 800), c: "#e2e8f0", a: "right" });
      if (!p) { txt(c, "Палетын баркодыг уншуулна уу", W / 2, H / 2, { f: F(32, 700), c: "#64748b", a: "center" }); return; }
      const A = p.a >= 0 ? asn[p.a] : null, y0 = 92, dy = 50, mono = (s) => `700 ${s}px ui-monospace, Consolas, monospace`;
      txt(c, `(01)0${gtin(p.s)}`, 24, y0, { f: mono(30), c: "#f8fafc" }); txt(c, `(10)${p.lot}  (17)${ymd(p.ex)}`, 24, y0 + dy, { f: mono(30), c: "#f8fafc" }); txt(c, `(37)${p.q}`, 24, y0 + 2 * dy, { f: mono(30), c: "#f8fafc" });
      txt(c, `${sku(p.s)} · ASN: ${A ? `${A.q} хайрцаг, ${A.lot}` : "мөр алга"}`, 24, y0 + 3 * dy, { f: F(26, 700), c: "#cbd5e1" });
      rr(c, 18, y0 + 3.6 * dy, W - 36, 62, 10); c.fillStyle = STC[p.st] || "#64748b"; c.fill(); txt(c, `${STN[p.st] || ""}: ${p.msg}`.slice(0, 46), 34, y0 + 3.6 * dy + 31, { f: F(26, 800), c: "#0f172a" });
    });
  }
  function setChart() {
    const cv = P.cv;
    if (cv === "route") { X.chartCfg({ x: "Замын арга", y: "Явах зай, м", type: "line", series: [{ n: "Зай" }], lines: [], xr: null, yr: null }); X.bars(["s", "lg", "ret", "opt"].map((k) => [RN[k].split(" (")[0], +nf(RT[k]?.d ?? 0, 1), RCOL[k]])); return; }
    X.bars(null);
    if (cv === "pareto") {
      X.chartCfg({ x: "SKU-ийн хувь (эрэлтээр эрэмбэлсэн), %", y: "Түүврийн хуримтлагдсан хувь, %", type: "line", series: [{ n: "Парето муруй", c: "#2563eb" }], lines: [{ y: 80, n: "A | B (80 %)", c: "#dc2626" }, { y: 95, n: "B | C (95 %)", c: "#f59e0b" }], xr: [0, 100], yr: [0, 100] });
      const pts = [[0, 0]]; let cum = 0; const st = Math.max(1, Math.floor(nS / 120)); for (let i = 0; i < nS; i++) { cum += w[i]; if (i % st === 0 || i === nS - 1) pts.push([+((i + 1) / nS * 100).toFixed(2), +(cum * 100).toFixed(2)]); } X.plotSet(0, pts);
    } else {
      const N = pals.filter((p) => p.st === "ok" || p.st === "dev").reduce((a, p) => a + p.q, 0) || pals.reduce((a, p) => a + p.q, 0), pl = qcPlan(N), aq = +P.aql;
      X.chartCfg({ x: "Багц дахь гэмтлийн хувь p, %", y: "Хүлээн авах магадлал Pa", type: "line", series: [{ n: `OC: ${pl.L}, n = ${pl.n}, Ac = ${pl.ac}`, c: "#0f766e" }], lines: [{ x: aq, n: `AQL ${aq}`, c: "#16a34a" }, ...(qc ? [{ x: +(pDef * 100).toFixed(2), n: "Бодит p", c: "#dc2626" }] : [])], xr: [0, 15], yr: [0, 1] });
      const pts = []; for (let i = 0; i <= 60; i++) { const p = i * 0.25; pts.push([p, +pa(pl.n, pl.ac, p / 100).toFixed(4)]); } X.plotSet(0, pts);
    }
  }
  function rebuild(keepList) { genSku(); slotting(); if (!keepList) genList(); else picks = picks.filter((i) => i < nS); if (picks.length < Math.min(+P.k, nS)) genList(); routes(); paintBoxes(); drawRoute(); }

  /* ---- үйлдлүүд ---- */
  function scanNext(silent) {
    if (scanned >= pals.length) { if (!silent) X.note("Бүх палетыг уншуулсан. Чанарын түүвэр эсвэл байршуулалт руу шилжинэ үү."); return false; }
    const k = scanned, p = pals[k]; judge(p); const [x0, z0] = trlPos(p.slot), [x1, z1] = stgPos(k);
    pmv = { k, t: 0, x0, z0, x1, z1, h: 0.12 + p.q / 64 * 0.36 }; lzT = 0.6; scanned++;
    drawScr(p); X.row(["Хүлээн авалт", "GS1-128 баркод", p.q, "—", "—", `${sku(p.s)}: ${STN[p.st]} — ${p.msg}`]);
    X.step(0); if (scanned === pals.length) asnDone();
    return true;
  }
  function asnDone() {
    const c = { ok: 0, dev: 0, rej: 0, hold: 0 }; pals.forEach((p) => c[p.st]++); const acc = c.ok / pals.length * 100;
    X.step(1); placePallets();
    X.result(`<b>ASN тулгалт:</b> ${asn.length} мөр, ${pals.length} палет — тохирсон ${c.ok}, зөрүүтэй ${c.dev}, татгалзсан ${c.rej}, хорио ${c.hold}. Хүлээн авалтын нарийвчлал (зөрүүгүй палет) = <b>${nf(acc, 0)} %</b>. Дутуу/илүүг нийлүүлэгчид гомдол (OS&amp;D) болгон бүртгэж, RSL &lt; ${+P.rsl} % ба гэмтэлтэйг буцаана.`);
  }
  function doQC() {
    if (scanned < pals.length) { X.note("Эхлээд бүх палетын баркодыг уншуулна уу", true); return; }
    const N = pals.filter((p) => p.st === "ok" || p.st === "dev").reduce((a, p) => a + p.q, 0); if (!N) { X.note("Хүлээн авах палет алга — бүгд татгалзсан", true); return; }
    const pl = qcPlan(N), r = rng(aseed ^ 0x5151); let d = 0; for (let i = 0; i < pl.n; i++) if (r() < pDef) d++;
    qc = { N, L: pl.L, n: pl.n, ac: pl.ac, d, ok: d <= pl.ac, pa: pa(pl.n, pl.ac, pDef), paA: pa(pl.n, pl.ac, +P.aql / 100) };
    showQC(); X.step(2); X.setParam("cv", "oc"); setChart(); placePallets();
    X.row(["Чанарын түүвэр", `ISO 2859-1 II, AQL ${+P.aql}`, qc.n, "—", "—", `${qc.L}: Ac ${qc.ac}/Re ${qc.ac + 1}, гэмтэл ${qc.d} → ${qc.ok ? "тэнцсэн" : "тэнцээгүй"}`]);
    X.result(`<b>Түүвэр:</b> багц N = ${qc.N} хайрцаг → кодын үсэг <b>${qc.L}</b>, n = ${qc.n}, Ac = ${qc.ac}, Re = ${qc.ac + 1}. Олдсон гэмтэл d = ${qc.d} → <b>${qc.ok ? "багцыг хүлээн авна" : "багцаас татгалзана (100 % шалгалт эсвэл буцаалт)"}</b>. Бодит гэмтлийн хувь ${nf(pDef * 100, 2)} %-д Pa = ${nf(qc.pa, 3)}; AQL ${+P.aql} %-д Pa = ${nf(qc.paA, 3)} (үйлдвэрлэгчийн эрсдэл α ≈ ${nf(1 - qc.paA, 3)}).`);
  }
  function doPut() {
    if (scanned < pals.length) { X.note("Эхлээд бүх палетыг уншуулна уу", true); return; }
    if (putInfo) { X.note("Аль хэдийн байршуулсан — шинэ ачаа (ASN) ирэхэд дахин байршуулна"); return; } // fillS давхар нэмэгдэхээс сэргийлнэ
    let dist = 0, n = 0; moved = [];
    for (const p of pals) { if (!accepted(p)) continue; const s = skuSlot[p.s]; if (s == null || s < 0) continue; dist += 2 * dPut(sX(s), sY(s)); fillS[s] = Math.min(1, fillS[s] + p.q / 90); moved.push(s); n++; }
    putInfo = { n, dist, t: dist / VF + n * TPAL }; fe = fefo(); pulse = 1.6; paintBoxes(); X.step(3); X.step(5);
    X.row(["Байршуулалт", { rand: "санамсаргүй", abc: "ABC бүс", coi: "COI" }[P.slot], n, +nf(dist, 0), +nf(putInfo.t / 60, 1), `FIFO хэтрэлт ${fe.fifo}, FEFO ${fe.fefo} хайрцаг`]);
    X.result(`<b>Байршуулалт:</b> ${n} палетыг SKU бүрийн тогтмол нүд рүү (${{ rand: "санамсаргүй", abc: "ABC бүсээр", coi: "COI эрэмбээр" }[P.slot]}) — сэрээт ачигчийн зам ${nf(dist, 0)} м, ≈ ${nf(putInfo.t / 60, 1)} мин. Slotting: нэг мөрийн зардал <b>${nf(costLine, 1)} с</b> (санамсаргүй ${nf(costRand, 1)} с, хамгийн бага ${nf(costBest, 1)} с) → хэмнэлт ${nf((1 - costLine / costRand) * 100, 1)} %. <b>FIFO</b>: хугацаа хэтэрсэн ${fe.fifo} хайрцаг (${fe.viol} өдөр FEFO-г зөрчсөн), <b>FEFO</b>: ${fe.fefo} хайрцаг (120 хоногт, ${fe.tot} хайрцаг нөөцөөс).`);
    if (qc && !qc.ok) X.note("Түүврийн шалгалтад тэнцээгүй тул ачааг байршуулсангүй (буцаана)", true);
  }
  function compare() {
    X.setParam("cv", "route"); setChart(); cmpDone = true; X.step(4);
    for (const k of ["s", "lg", "ret", "opt"]) X.row(["Түүвэр", RN[k], picks.length, +nf(RT[k].d, 1), +nf(RT[k].t / 60, 2), `${nf(RT[k].lph, 0)} мөр/цаг`]);
    const o = RT.opt.d; X.result(`<b>${picks.length} мөр, ${new Set(stops.map((s) => s.a)).size} эгнээ:</b> S хэлбэр ${nf(RT.s.d, 0)} м (+${nf((RT.s.d / o - 1) * 100, 0)} %), хамгийн том завсар ${nf(RT.lg.d, 0)} м (+${nf((RT.lg.d / o - 1) * 100, 0)} %), буцах ${nf(RT.ret.d, 0)} м (+${nf((RT.ret.d / o - 1) * 100, 0)} %), <b>оновчтой ${nf(o, 0)} м</b>. Мөр цөөн бол хамгийн том завсар, олон бол S хэлбэр оновчтойд ойртоно; түүвэрлэх хугацааны ~50 % нь алхалт.`);
  }

  const I = {
    title: "Агуулахын хүлээн авалт, байршуулалт ба түүвэрлэлт: ASN тулгалт, ABC slotting, түүвэрлэх замын стратеги",
    goal: "Ирсэн ачааг <b>ASN</b>-тэй GS1-128 баркодоор тулгаж зөрүүг (дутуу, илүү, лот, үлдэх хугацаа, гэмтэл) бүртгэх; <b>ISO 2859-1</b>-ийн түүврийн төлөвлөгөөгөөр багцыг хүлээн авах эсэхийг шийдэх; SKU-г <b>ABC</b> ба эргэлтийн индексээр байршуулж (slotting) нэг мөрийн зардлыг тооцох; түүврийн жагсаалтыг <b>S хэлбэр, хамгийн том завсар, буцах</b> ба <b>оновчтой</b> замаар явж зай, мөр/цагийг харьцуулах; <b>FIFO ба FEFO</b>-ийн хугацаа хэтрэлтийг үнэлэх.",
    kit: ["Агуулахын удирдлагын систем (WMS) ба гар баркод уншигч", "Урьдчилсан мэдэгдэл (ASN), хүргэлтийн баримт", "6 эгнээ × 2 тал × 10 тасаг × 3 давхар тавиур (360 нүд)", "Чанарын шалгалтын ширээ, ISO 2859-1 хүснэгт", "Түүвэрлэх тэрэг, I/O ба савлагааны ширээ", "Сэрээт ачигч (байршуулалт)"],
    theory: "<p><b>Хүлээн авалт:</b> нийлүүлэгч ачааны өмнө ASN (EDI DESADV) илгээнэ; палетын GS1-128 шошгын AI (01) GTIN, (10) лот, (17) дуусах огноо ЖЖССӨӨ, (37) тоог уншиж ASN-тэй тулгана. GTIN-13-ийн шалгах цифр: 1, 3 жингийн нийлбэрийг 10-ын модулиар. Хүнсний бараанд үлдэх хугацааны доод хязгаар (MinRSL, жишээ нь 60–75 %, сургалтын утга).</p>" +
      "<p><b>Түүврийн шалгалт (ISO 2859-1 / ANSI Z1.4):</b> багцын хэмжээ N → кодын үсэг (II түвшин) → түүвэр n, AQL-аар хүлээн авах тоо Ac, татгалзах Re = Ac + 1. Үйл ажиллагааны шинж чанар (OC): P<sub>a</sub>(p) = Σ<sub>k≤Ac</sub> C(n,k)·p<sup>k</sup>(1 − p)<sup>n−k</sup>. Энд хүснэгтийг хялбаршуулсан (сургалтын утга).</p>" +
      "<p><b>ABC (Парето):</b> түүврийн давтамжаар эрэмбэлж хуримтлагдсан хувь ≤ 80 % — A, ≤ 95 % — B, бусад — C. <b>Slotting:</b> нүдний зардал c<sub>s</sub> = 2·d(I/O, s)/v + t<sub>давхар</sub> («алтан бүс» — бүсэлхийн өндөр); нэг мөрийн дундаж зардал Σ w<sub>i</sub>·c<sub>s(i)</sub>. Эргэлтийн индекс COI = эзлэхүүн / түүврийн давтамж — бага COI-г ойр байршуулна (Heskett).</p>" +
      "<p><b>Түүвэрлэх зам</b> (урд ба ар хөндлөн замтай нэг блок): S хэлбэр — түүвэртэй эгнээ бүрийг бүтэн туулна (сондгой бол сүүлчийнхэд буцна); буцах — эгнээ бүрт хамгийн гүн цэг хүртэл орж буцна; хамгийн том завсар — эхний, сүүлийн эгнээг бүтэн, бусдыг урд/араас хамгийн том завсар хүртэл (Hall, 1993); оновчтой — Ratliff–Rosenthal (1983), энд эгнээний графын зайгаар Held–Karp-ийн динамик программчлал. Мөр/цаг = n/(L/v + Σt<sub>мөр</sub> + t<sub>бэлтгэл</sub>).</p>" +
      "<p><b>FIFO</b> — эхэлж ирснийг, <b>FEFO</b> — эхэлж дуусахыг гаргана; нийлүүлэгч хуучин лот илгээвэл FIFO хугацаа хэтрэлт үүсгэнэ. Энд v = 1.0 м/с, мөр бүрд 12 с, бэлтгэл 60 с, сэрээт ачигч 1.8 м/с — сургалтын утга.</p>",
    safety: "Ачааны машиныг дугуйн тулгуур, хаалганы түгжээгээр бэхэлж байж буулгана; тавиурын даацын шошгыг хэтрүүлэхгүй, хүнд барааг доод давхарт; сэрээт ачигч ба явган хүний замыг тусгаарлаж тусгай хувцас (тод хантааз) өмсөнө; гэмтэлтэй, асгарсан ачааг тусгаарлаж хорио бүсэд байрлуулна; гараар өргөх ачааллыг хязгаарлана.",
    steps: ["Палет бүрийн GS1-128 баркодыг уншуулж ASN-тэй (тоо, лот, дуусах огноо) тулгана", "Зөрүүг бүртгэж хүлээн авах, татгалзах, хорио шийдвэр гаргана", "ISO 2859-1 түүврийн төлөвлөгөөгөөр (n, Ac/Re) чанарын түүвэр хийнэ", "Slotting-ийн аргыг сонгож барааг тавиурт байршуулна", "Түүврийн жагсаалтыг S хэлбэр, хамгийн том завсар, буцах, оновчтой замаар харьцуулна", "FIFO ба FEFO-оор хугацаа хэтрэлтийг харьцуулж дүгнэнэ"],
    params: [
      { k: "slot", n: "Байршуулалт (slotting)", opts: [["rand", "Санамсаргүй байршил"], ["abc", "ABC бүсээр (A — I/O-д ойр)"], ["coi", "Эргэлтийн индексээр (COI)"]], v: "abc" },
      { k: "route", n: "Түүвэрлэх зам", opts: [["s", "S хэлбэр"], ["lg", "Хамгийн том завсар"], ["ret", "Буцах"], ["opt", "Оновчтой (Held–Karp)"]], v: "s" },
      { k: "k", n: "Түүврийн жагсаалтын мөр", min: 4, max: 14, step: 1, v: 10 },
      { k: "zipf", n: "Эрэлтийн хазайлт (Зипф s)", min: 0.3, max: 1.6, step: 0.05, v: 1.0 },
      { k: "occ", n: "Тавиурын дүүргэлт", u: "%", min: 50, max: 95, step: 5, v: 85 },
      { k: "lpd", n: "Өдрийн түүврийн мөр", min: 500, max: 6000, step: 100, v: 2400 },
      { k: "rel", n: "Нийлүүлэгчийн найдвартай байдал", u: "%", min: 50, max: 100, step: 5, v: 80 },
      { k: "aql", n: "Хүлээн авах чанарын түвшин (AQL)", opts: [["1", "AQL 1.0 %"], ["2.5", "AQL 2.5 %"], ["4", "AQL 4.0 %"]], v: "2.5" },
      { k: "rsl", n: "Үлдэх хугацааны доод хязгаар (MinRSL)", u: "%", min: 30, max: 90, step: 5, v: 60 },
      { k: "col", n: "Тавиурын өнгө", opts: [["heat", "Түүврийн давтамж (дулааны зураг)"], ["abc", "ABC ангилал"], ["rsl", "Үлдэх хугацаа (RSL)"]], v: "heat" },
      { k: "cv", n: "График", opts: [["route", "Замын аргуудын зай"], ["pareto", "ABC Парето муруй"], ["oc", "Түүврийн OC муруй"]], v: "route" },
    ],
    actions: [{ k: "scan", n: "Баркод уншуулах (палет)", pri: true, icon: "search" }, { k: "all", n: "Бүх палетыг уншуулах", icon: "zap" }, { k: "qc", n: "Чанарын түүвэр (ISO 2859-1)", icon: "eye" }, { k: "put", n: "Байршуулах (putaway)", icon: "dl" },
      { k: "list", n: "Шинэ түүврийн жагсаалт", icon: "shuffle" }, { k: "pick", n: "Түүвэрлэх (тэрэг явуулах)", icon: "play" }, { k: "cmp", n: "Замуудыг харьцуулах", icon: "check" }, { k: "new", n: "Шинэ ачаа (ASN)", icon: "plus" }],
    chart: { x: "Замын арга", y: "Явах зай, м", type: "line", series: [{ n: "Зай" }] },
    cols: ["Алхам", "Арга / бодлого", "Тоо", "Зай, м", "Хугацаа, мин", "Үр дүн"],
    view: { pos: [0.4, 9.2, 10.6], target: [0.2, 0.4, -0.2] },
    reset() { seed = newSeed(); pseed = seed ^ 0x1234; aseed = seed ^ 0x9e37; cmpDone = false; pmv = null; lzr.visible = false; rebuild(false); genASN(); placePallets(); showQC(); drawScr(null); setChart(); X.result(null); },
    onParam(k) {
      if (k === "zipf" || k === "occ") { const n0 = nS; rebuild(true); if (nS !== n0) { genASN(); placePallets(); showQC(); drawScr(null); } setChart(); return; }
      if (k === "slot") { slotting(); routes(); paintBoxes(); drawRoute(); setChart(); return; }
      if (k === "route") { drawRoute(); return; }
      if (k === "k") { genList(); routes(); drawRoute(); setChart(); return; }
      if (k === "col") { paintBoxes(); return; }
      if (k === "rel") { genASN(); placePallets(); showQC(); drawScr(null); setChart(); return; }
      if (k === "rsl") { for (let i = 0; i < scanned; i++) judge(pals[i]); placePallets(); if (scanned) drawScr(pals[scanned - 1]); if (putInfo) fe = fefo(); return; }
      if (k === "aql") { if (qc) { const pl = qcPlan(qc.N); qc = Object.assign(qc, { L: pl.L, n: pl.n, ac: pl.ac }); let d = 0; const r = rng(aseed ^ 0x5151); for (let i = 0; i < pl.n; i++) if (r() < pDef) d++; qc.d = d; qc.ok = d <= pl.ac; qc.pa = pa(pl.n, pl.ac, pDef); qc.paA = pa(pl.n, pl.ac, +P.aql / 100); showQC(); } setChart(); return; }
      if (k === "lpd" && putInfo) fe = fefo();
      setChart();
    },
    onAction(k) {
      if (k === "scan") scanNext(false);
      else if (k === "all") { if (scanned >= pals.length) { X.note("Бүх палетыг аль хэдийн уншуулсан"); return; } while (scanned < pals.length) scanNext(true); pmv = null; placePallets(); drawScr(pals[pals.length - 1]); }
      else if (k === "qc") doQC();
      else if (k === "put") doPut();
      else if (k === "list") { pseed = (pseed * 1664525 + 1013904223) >>> 0; genList(); routes(); drawRoute(); setChart(); }
      else if (k === "pick") { if (!picks.length) return; drawRoute(); cartS.on = true; X.note(`${RN[P.route]}: ${picks.length} мөр, ${nf(RT[P.route].d, 0)} м`); }
      else if (k === "cmp") compare();
      else if (k === "new") { aseed = (aseed * 22695477 + 1) >>> 0; genASN(); pmv = null; placePallets(); showQC(); drawScr(null); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (pmv) { pmv.t = Math.min(1, pmv.t + dt / 0.9); const e = pmv.t * pmv.t * (3 - 2 * pmv.t), x = lerp(pmv.x0, pmv.x1, e), z = lerp(pmv.z0, pmv.z1, e), y = Math.sin(Math.PI * pmv.t) * 0.3;
        put(palB, pmv.k, x, y, z); put(palL, pmv.k, x, y + 0.05, z, 1, pmv.h, 1); palB.instanceMatrix.needsUpdate = palL.instanceMatrix.needsUpdate = true;
        if (lzT > 0) { _v.set(x, y + 0.2, z).sub(scn.position); const len = _v.length(); lzr.position.copy(scn.position).addScaledVector(_v, 0.5); lzr.position.y += 0.1; lzr.lookAt(x, y + 0.2, z); lzr.scale.set(1, 1, len); }
        if (pmv.t >= 1) { pmv = null; placePallets(); } }
      if (lzT > 0) { lzT -= dt; lzr.visible = lzT > 0; }
      if (pulse > 0) { pulse = Math.max(0, pulse - dt); const f = 0.5 + 0.5 * Math.sin(pulse * 14); for (const s of moved) { _c.copy(cW).lerp(cDone, f); boxIM.setColorAt(s, _c); } if (boxIM.instanceColor) boxIM.instanceColor.needsUpdate = true; if (!pulse) paintBoxes(); }
      if (cartS.on) {
        const C = cartS, tot = C.cum[C.cum.length - 1] || 0;
        if (C.pause > 0) C.pause -= dt;
        else { C.s += dt * 22; if (C.k < C.stopS.length && C.s >= C.stopS[C.k]) { C.s = C.stopS[C.k]; C.pause = 0.3; const i = C.stopI[C.k]; if (i < MK) { mk.setColorAt(i, cDone); if (mk.instanceColor) mk.instanceColor.needsUpdate = true; } C.k++; } }
        if (C.s >= tot) { C.s = tot; C.on = false; const R0 = RT[P.route]; X.row(["Түүвэр", RN[P.route], picks.length, +nf(R0.d, 1), +nf(R0.t / 60, 2), `${nf(R0.lph, 0)} мөр/цаг`]); X.step(4); }
        while (C.seg < C.cum.length - 1 && C.cum[C.seg] < C.s) C.seg++;
        const i = C.seg, a = C.pts[i - 1], b = C.pts[i], sl = C.cum[i] - C.cum[i - 1], f = sl > 0 ? clamp((C.s - C.cum[i - 1]) / sl, 0, 1) : 1;
        if (a && b) { cart.position.set(wx(lerp(a[0], b[0], f)), 0, wz(lerp(a[1], b[1], f))); if (sl > 0) cart.rotation.y = Math.atan2(-(wz(b[1]) - wz(a[1])), wx(b[0]) - wx(a[0])); }
      }
    },
    read() {
      const c = { ok: 0, dev: 0, rej: 0, hold: 0 }; for (let i = 0; i < scanned; i++) c[pals[i].st]++;
      const r = [["ASN мөр / уншсан палет", `${asn.length} / ${scanned}/${pals.length}`],["Тохирсон / зөрүүтэй / татгалзсан", `${c.ok} / ${c.dev} / ${c.rej + c.hold}`]];
      if (qc) r.push(["Түүврийн төлөвлөгөө", `${qc.L}: n ${qc.n}, Ac ${qc.ac}, d ${qc.d} → ${qc.ok ? "тэнцсэн" : "тэнцээгүй"}`]);
      r.push(["Slotting: нэг мөрийн зардал", nf(costLine, 1), "с"], ["Санамсаргүйгээс хэмнэлт", nf((1 - costLine / costRand) * 100, 1), "%"], ["A / B / C SKU", (() => { const n = [0, 0, 0]; for (let i = 0; i < nS; i++) n[cls[i]]++; return n.join(" / "); })()]);
      if (RT.s) r.push(["Зам S / завсар / буцах / оновч", `${nf(RT.s.d, 0)} / ${nf(RT.lg.d, 0)} / ${nf(RT.ret.d, 0)} / ${nf(RT.opt.d, 0)}`, "м"], [`${RN[P.route].split(" (")[0]}: мөр/цаг`, nf(RT[P.route].lph, 0)]);
      if (fe) r.push(["Хугацаа хэтэрсэн FIFO / FEFO", `${fe.fifo} / ${fe.fefo}`, "хайрцаг"]);
      return r;
    },
    busy: () => cartS.on,
    snap: () => ({ seed, pseed, aseed, sc: scanned, qc: !!qc, put: !!putInfo }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; pseed = (+s.pseed >>> 0) || pseed; aseed = (+s.aseed >>> 0) || aseed; pmv = null;
      rebuild(false); genASN(); const n = clamp(+s.sc || 0, 0, pals.length); for (let i = 0; i < n; i++) { judge(pals[i]); scanned++; }
      if (s.qc && scanned === pals.length) { const N = pals.filter((p) => p.st === "ok" || p.st === "dev").reduce((a, p) => a + p.q, 0); if (N) { const pl = qcPlan(N), r = rng(aseed ^ 0x5151); let d = 0; for (let i = 0; i < pl.n; i++) if (r() < pDef) d++; qc = { N, L: pl.L, n: pl.n, ac: pl.ac, d, ok: d <= pl.ac, pa: pa(pl.n, pl.ac, pDef), paA: pa(pl.n, pl.ac, +P.aql / 100) }; } }
      if (s.put && scanned === pals.length) { let dist = 0, k = 0; moved = []; for (const p of pals) { if (!accepted(p)) continue; const sl = skuSlot[p.s]; dist += 2 * dPut(sX(sl), sY(sl)); fillS[sl] = Math.min(1, fillS[sl] + p.q / 90); k++; } putInfo = { n: k, dist, t: dist / VF + k * TPAL }; fe = fefo(); paintBoxes(); }
      placePallets(); showQC(); drawScr(scanned ? pals[scanned - 1] : null); setChart();
    },
    dispose() { ptr.off(); },
  };
  return I;
};

/* ======================= invent — нөөцийн бодлого (s, Q) ба (R, S), 365 өдрийн симуляци, ABC–XYZ ======================= */
M.invent = (X) => {
  const P = X.p, ND = 365, VIS = 60, NTR = 10, NBOX = 120, BX0 = -7.4, BDX = 0.148, BZ = -1.6, BY0 = 0.55, BH = 2.3;
  const POLN = { sq: "(s, Q)", rs: "(R, S)" }, XYZ = ["X", "Y", "Z"], ABCN = ["A", "B", "C"];
  const REC = [["(R, S), богино R, бага SS — JIT/VMI", "(s, Q), тасралтгүй хяналт", "Захиалгаар (MTO) эсвэл их SS, нягт хяналт"], ["(R, S) автомат нөхөлт", "(s, Q), SS-ийг σ-оор", "(R, S) + их SS, хэлбэлзлийг судлах"], ["Хоёр хайрцгийн (two-bin), том Q", "(R, S), урт R", "MTO эсвэл нэр төрлөөс хасах"]];
  const ptr = ptrTrack(X), g8 = gate(8);
  let seed = 1, zD = null, zL = null, S = null, run = false, acc = 0, an = null, abc = null, runs = { sq: null, rs: null }, ymax = 1, dock = 0, dirty = true, upb = 10;
  const cBar = X.col("#3b82f6"), cLow = X.col("#f59e0b"), cOut = X.col("#ef4444"), cNow = X.col("#93c5fd"), cAb = ["#dc2626", "#f59e0b", "#3b82f6"].map((h) => X.col(h));

  /* ---- загвар ---- */
  function draws() { const r = rng(seed); zD = new Float32Array(ND); for (let t = 0; t < ND; t++) zD[t] = r.g(); zL = new Float32Array(400); for (let k = 0; k < 400; k++) zL[k] = r.g(); }
  const dem = (t) => Math.max(0, Math.round(+P.d * (1 + +P.cv * zD[t])));
  const ltOf = (k) => Math.max(1, Math.round(+P.L * (1 + +P.lcv * zL[k % 400])));
  function analytic() {
    const d = +P.d, sd = +P.cv * d, Lm = +P.L, sL = +P.lcv * Lm, D = 365 * d, H = +P.h / 100 * +P.c, K = +P.K, z = zInv(+P.sl / 100), R = Math.max(1, +P.R);
    const sDL = Math.sqrt(Lm * sd * sd + d * d * sL * sL), eoq = Math.sqrt(2 * D * K / Math.max(1e-9, H)), ss = z * sDL, rop = d * Lm + ss;
    const sRL = Math.sqrt((R + Lm) * sd * sd + d * d * sL * sL), Sup = d * (R + Lm) + z * sRL;
    const zs = sDL > 1e-9 ? (+P.s - d * Lm) / sDL : 8, zr = sRL > 1e-9 ? (+P.S - d * (R + Lm)) / sRL : 8;
    const tc = (q) => D / q * K + (q / 2 + Math.max(0, ss)) * H;
    return { d, sd, Lm, sL, D, H, K, z, R, sDL, eoq, ss, rop, sRL, Sup, ssR: z * sRL, frSQ: clamp(1 - sDL * Gz(zs) / Math.max(1, +P.Q), 0, 1), cslSQ: Phi(zs), frRS: clamp(1 - sRL * Gz(zr) / Math.max(1, d * R), 0, 1), cslRS: Phi(zr), tc, tcE: tc(eoq) };
  }
  // явцын дундах параметрийн өөрчлөлтийн түүх (хамтрагчийн load() давтан тооцоолохдоо ашиглана): p0 — simInit үеийн утга, ph — [өдөр, k, v]
  const SIMK = ["d", "cv", "L", "lcv", "s", "Q", "R", "S", "K", "c", "h", "b"];
  let p0 = null, ph = [];
  const pSnap = () => { const o = {}; for (const k of SIMK) o[k] = +P[k]; return o; };
  function simInit() {
    p0 = pSnap(); ph = [];
    const s0 = P.pol === "sq" ? +P.s + +P.Q : +P.S;
    S = { pol: P.pol, t: 0, oh: Math.round(s0), bo: 0, pipe: [], k: 0, nOrd: 0, ordC: 0, hold: 0, shortC: 0, dTot: 0, boTot: 0, ohSum: 0, cyc: 0, cycBad: 0, flag: false, so: 0, hist: [], ipH: [], ip: Math.round(s0) };
    run = false; acc = 0; dock = 0; dirty = true;
  }
  function order(q) { const Lk = ltOf(S.k++); S.pipe.push({ q, t0: S.t, arr: S.t + Lk, L: Lk }); S.nOrd++; S.ordC += +P.K; }
  function simDay() {
    const t = S.t; if (t >= ND) return false;
    let got = 0; for (const o of S.pipe) if (o.arr <= t) { S.oh += o.q; got++; S.cyc++; if (S.flag) S.cycBad++; S.flag = false; }
    if (got) { S.pipe = S.pipe.filter((o) => o.arr > t); dock = 0.7; }
    if (S.bo > 0 && S.oh > 0) { const x = Math.min(S.bo, S.oh); S.bo -= x; S.oh -= x; }
    const D = dem(t), f = Math.min(S.oh, D), sh = D - f; S.dTot += D; S.oh -= f; if (sh > 0) { S.bo += sh; S.boTot += sh; S.flag = true; S.so++; }
    let ip = S.oh - S.bo; for (const o of S.pipe) ip += o.q;
    if (S.pol === "sq") { const s = +P.s, Q = Math.max(1, +P.Q); if (ip <= s) { const n = Math.ceil((s - ip + 1) / Q); order(n * Q); ip += n * Q; } }
    else if (t % Math.max(1, +P.R) === 0) { const q = Math.round(+P.S - ip); if (q > 0) { order(q); ip += q; } }
    S.hold += S.oh * an.H / 365; S.shortC += sh * +P.b; S.ohSum += S.oh; S.hist.push(S.oh - S.bo); S.ipH.push(ip); S.ip = ip; S.t++;
    return true;
  }
  function kpi() { if (!S || !S.t) return null; const n = S.t, avg = S.ohSum / n, y = 365 / n; return { fr: 1 - S.boTot / Math.max(1, S.dTot), csl: S.cyc ? 1 - S.cycBad / S.cyc : NaN, avg, turns: S.dTot * y / Math.max(1e-9, avg), tc: (S.ordC + S.hold + S.shortC) * y, ordC: S.ordC * y, hold: S.hold * y, sh: S.shortC * y }; }
  function finish() {
    run = false; X.act("run", { n: "365 өдөр симуляцлах", on: false, icon: "play" }); const k = kpi(); if (!k) return; runs[S.pol] = k;
    X.row([POLN[S.pol], S.pol === "sq" ? `Q = ${+P.Q}` : `R = ${+P.R} өдөр`, S.pol === "sq" ? `s = ${+P.s}` : `S = ${+P.S}`, S.nOrd, +nf(k.avg, 0), +nf(k.fr * 100, 2), +nf(k.csl * 100, 1), +nf(k.tc / 1e6, 2)]);
    X.step(S.pol === "sq" ? 2 : 3); if (runs.sq && runs.rs) X.step(4);
    const fa = S.pol === "sq" ? an.frSQ : an.frRS, ca = S.pol === "sq" ? an.cslSQ : an.cslRS;
    X.result(`<b>${POLN[S.pol]}, 365 өдөр:</b> ${S.nOrd} захиалга, дундаж нөөц ${grp(k.avg)} ш, нөөцийн эргэц ${nf(k.turns, 1)} удаа/жил, дутагдсан өдөр ${S.so}. Fill rate β: симуляц <b>${nf(k.fr * 100, 2)} %</b> / онол ${nf(fa * 100, 2)} %; мөчлөгийн үйлчилгээний түвшин α: ${nf(k.csl * 100, 1)} % / онол ${nf(ca * 100, 1)} % (зорилт ${+P.sl} %). Нийт зардал <b>${mnt(k.tc)}/жил</b> = захиалах ${mnt(k.ordC)} + хадгалах ${mnt(k.hold)} + дутагдал ${mnt(k.sh)}.${runs.sq && runs.rs ? ` Харьцуулалт: (s, Q) ${mnt(runs.sq.tc)}, β ${nf(runs.sq.fr * 100, 1)} % ↔ (R, S) ${mnt(runs.rs.tc)}, β ${nf(runs.rs.fr * 100, 1)} % — (R, S) нь R + L хугацааны хэлбэлзлийг хамгаалах тул илүү их SS шаарддаг.` : ""}`);
  }
  function genABC() {
    const r = rng(seed ^ 0xabc1), L0 = [];
    for (let i = 0; i < 36; i++) {
      const q = Math.exp(5.2 + 1.5 * r.g()), pr = Math.exp(9.5 + 1.1 * r.g()), cvT = Math.exp(Math.log(0.55) + 0.75 * r.g()), mu = q / 52; let s1 = 0, s2 = 0;
      for (let k = 0; k < 52; k++) { const x = cvT > 0.9 && r() < Math.min(0.75, cvT - 0.6) ? 0 : Math.max(0, mu * (1 + cvT * r.g())); s1 += x; s2 += x * x; }
      const m = s1 / 52, sd = Math.sqrt(Math.max(0, s2 / 52 - m * m)); L0.push({ i, val: s1 * pr, cv: m > 0 ? sd / m : 3 });
    }
    const tot = L0.reduce((a, x) => a + x.val, 0); L0.sort((a, b) => b.val - a.val); let cum = 0;
    for (const x of L0) { x.a = cum < 0.8 * tot - 1e-9 ? 0 : cum < 0.95 * tot - 1e-9 ? 1 : 2; cum += x.val; x.x = x.cv <= 0.5 ? 0 : x.cv <= 1.0 ? 1 : 2; }
    return L0;
  }

  /* ---- 3D: шал, зам, баганын хана, агуулах, самбар, машинууд ---- */
  const FW = 16.4, FD = 7.4, [fcv, fc] = canvas(1640, 740), ftex = ctex(fcv), fx = (x) => (x + FW / 2) / FW * 1640, fz = (z) => (z + FD / 2) / FD * 740;
  const MX0 = 3.75, MZ0 = 0.6, MCW = 1.3, MCH = 0.52;
  (function () {
    const c = fc; c.fillStyle = "#cfd5db"; c.fillRect(0, 0, 1640, 740); const r = rng(5); for (let i = 0; i < 2400; i++) { c.fillStyle = `rgba(60,70,80,${0.03 + r() * 0.05})`; c.fillRect(r() * 1640, r() * 740, 2 + r() * 4, 2 + r() * 4); }
    c.fillStyle = "#3f4650"; c.fillRect(0, fz(2.4), 1640, fz(3.5) - fz(2.4)); c.setLineDash([26, 18]); c.strokeStyle = "#f8fafc"; c.lineWidth = 4; c.beginPath(); c.moveTo(0, fz(2.95)); c.lineTo(1640, fz(2.95)); c.stroke(); c.setLineDash([]);
    txt(c, "НИЙЛҮҮЛЭГЧЭЭС  →  →  →", fx(-6.2), fz(3.28), { f: F(24, 800), c: "#e2e8f0", a: "center" }); txt(c, "ХҮЛЭЭН АВАХ", fx(5.6), fz(3.28), { f: F(24, 800), c: "#fde68a", a: "center" });
    c.strokeStyle = "#334155"; c.lineWidth = 3; for (let i = 0; i <= 3; i++) { c.beginPath(); c.moveTo(fx(MX0), fz(MZ0 + i * MCH)); c.lineTo(fx(MX0 + 3 * MCW), fz(MZ0 + i * MCH)); c.stroke(); c.beginPath(); c.moveTo(fx(MX0 + i * MCW), fz(MZ0)); c.lineTo(fx(MX0 + i * MCW), fz(MZ0 + 3 * MCH)); c.stroke(); }
    for (let i = 0; i < 3; i++) { txt(c, XYZ[i], fx(MX0 + (i + 0.5) * MCW), fz(MZ0 - 0.1), { f: F(26, 800), c: "#0f172a", a: "center" }); txt(c, ABCN[i], fx(MX0 - 0.15), fz(MZ0 + (i + 0.5) * MCH), { f: F(26, 800), c: "#0f172a", a: "center" }); }
    txt(c, "Нөөцийн түвшин — сүүлийн 60 өдөр (багана: гарт байгаа − хоцрогдол)", fx(-3.0), fz(-0.85), { f: F(22, 700), c: "#334155", a: "center" });
    ftex.needsUpdate = true;
  })();
  X.add(X.box(FW + 0.2, 0.12, FD + 0.2, "#475569", { r: 0.8 }), 0, -0.12, 0);
  const floor = new T.Mesh(new T.PlaneGeometry(FW, FD), new T.MeshStandardMaterial({ map: ftex, roughness: 0.85 })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.003; floor.receiveShadow = true; X.g.add(floor);
  // баганын хана: суурь, VIS багана (instance scale), түвшний хавтгай (ROP, SS, S), IP шугам
  const plinth = X.add(X.box(VIS * BDX + 0.35, BY0, 0.8, "#475569", { r: 0.6 }), BX0 + (VIS - 1) * BDX / 2, 0, BZ); X.tag(plinth, "Өдөр тутмын нөөцийн багана (60 өдөр)");
  const bars = imesh(X, boxG(0.118, 1, 0.5), own(X, "#ffffff", { r: 0.5 }), VIS); for (let i = 0; i < VIS; i++) { hide(bars, i); bars.setColorAt(i, cBar); }
  const lvl = [["#dc2626", "s (ROP)"], ["#16a34a", "Аюулгүйн нөөц"], ["#7c3aed", "S (дээд түвшин)"]].map(([h, n]) => { const m = X.box(VIS * BDX + 0.3, 0.014, 0.74, own(X, h, { op: 0.42, e: h, ei: 0.35 })); X.add(m, BX0 + (VIS - 1) * BDX / 2, 0, BZ); X.tag(m, n); return m; });
  const ipL = pline(X, VIS, "#7c3aed");
  // агуулах: хана, тавиур, хайрцгууд (гарт байгаа нөөц), захиалгын самбар
  const wm = X.mat("#cbd5e1", { r: 0.8 }); X.add(X.box(4.7, 3.3, 0.1, wm), 5.65, 0, -3.35); X.add(X.box(0.1, 1.2, 3.5, wm), 3.32, 0, -1.6); X.add(X.box(0.1, 1.2, 3.5, wm), 7.98, 0, -1.6); X.add(X.box(4.6, 0.04, 3.5, "#e2e8f0"), 5.65, 0, -1.6);
  const RZ = [-1.2, -2.5], upr = imesh(X, boxG(0.04, 1.35, 0.04), X.mat("#1d4ed8", { m: 0.4 }), 24), bm = imesh(X, new T.BoxGeometry(4.1, 0.04, 0.04), X.mat("#f97316", { m: 0.3 }), 12);
  { let u = 0, b = 0; for (const z of RZ) for (const dz of [-0.36, 0.36]) { for (let j = 0; j < 6; j++) put(upr, u++, 3.62 + j * 0.81, 0, z + dz); for (let l = 0; l < 3; l++) put(bm, b++, 5.65, 0.02 + l * 0.45, z + dz); } }
  const boxes = imesh(X, boxG(0.34, 0.3, 0.3), X.mat("#d6b98c", { r: 0.7 }), NBOX); boxes.castShadow = true;
  const boxPos = (b) => { const rk = (b / 60) | 0, l = ((b % 60) / 20) | 0, dp = ((b % 20) / 10) | 0, cI = b % 10; return [3.85 + cI * 0.4, 0.06 + l * 0.45, RZ[rk] + (dp ? -0.18 : 0.18)]; };
  for (let b = 0; b < NBOX; b++) hide(boxes, b); X.tag(boxes, "Гарт байгаа нөөц (хайрцаг бүр = тодорхой тооны ширхэг)");
  const bd = X.screen(4.3, 1.62, { px: 1024, bg: "#0b1220" }); bd.mesh.position.set(5.65, 2.42, -3.28); X.g.add(bd.mesh); X.tag(bd.mesh, "Захиалгын самбар: нөөц, замд яваа захиалга, бодлого");
  // ачааны машинууд (InstancedMesh: тэвш, бүхээг, дугуй)
  const trB = imesh(X, boxG(1.1, 0.58, 0.5, -0.12, 0.17, 0), own(X, "#f8fafc", { r: 0.5 }), NTR), trC = imesh(X, boxG(0.4, 0.5, 0.5, 0.66, 0.15, 0), X.mat("#1d4ed8", { r: 0.4, m: 0.2 }), NTR);
  const trW = imesh(X, mergeG([-0.5, -0.22, 0.68].flatMap((x) => [-0.23, 0.23].map((z) => { const g = new T.CylinderGeometry(0.11, 0.11, 0.08, 12); g.rotateX(Math.PI / 2); g.translate(x, 0.11, z); return g; }))), X.mat("#111827", { r: 0.8 }), NTR);
  for (let i = 0; i < NTR; i++) { hide(trB, i); hide(trC, i); hide(trW, i); }
  X.tag(trB, "Замд яваа захиалга — товшвол хэмжээ ба ирэх өдөр", () => { const h = ptr.hit(trB); if (!h || !S) return; const o = S.pipe[h.instanceId]; if (o) X.note(`Захиалга ${grp(o.q)} ш: ${o.t0}-р өдөр өгсөн, ${o.arr}-р өдөр ирнэ (L = ${o.L} өдөр)`); });
  // ABC–XYZ матриц (талбай дээр)
  const NAB = 36, abIM = imesh(X, boxG(0.17, 0.15, 0.17), own(X, "#ffffff", { r: 0.55 }), NAB); for (let i = 0; i < NAB; i++) { hide(abIM, i); abIM.setColorAt(i, cAb[0]); }
  X.tag(abIM, "ABC–XYZ: бараа бүр нэг хайрцаг", () => { const h = ptr.hit(abIM); if (!h || !abc) return; const x = abc[h.instanceId]; if (x) X.note(`Бараа ${x.i + 1}: ${ABCN[x.a]}${XYZ[x.x]}, жилийн өртөг ${mnt(x.val)}, CV ${nf(x.cv, 2)} → ${REC[x.a][x.x]}`); });
  X.label("Агуулах", [5.65, 1.55, -0.6]); X.label("ABC–XYZ", [MX0 + 1.5 * MCW, 0.6, MZ0 - 0.25]); const lblD = X.label("", [BX0 + VIS * BDX - 0.2, BY0 + BH + 0.5, BZ], { cls: "big" });

  /* ---- 3D шинэчлэл ---- */
  function scaleY() { ymax = Math.max(10, (P.pol === "sq" ? +P.s + +P.Q : +P.S) * 1.2); upb = Math.max(1, Math.ceil(ymax * 1.05 / NBOX)); }
  const hY = (v) => clamp(v / ymax, -0.9, 1.1) * BH;
  function drawBars() {
    const n = S.hist.length, s = +P.s;
    for (let i = 0; i < VIS; i++) {
      const k = n - VIS + i; if (k < 0) { hide(bars, i); continue; }
      const v = S.hist[k], h = Math.max(0.006, Math.abs(hY(v))), x = BX0 + i * BDX;
      if (v >= 0) put(bars, i, x, BY0, BZ, 1, h, 1); else put(bars, i, x, BY0 - Math.min(h, BY0 - 0.02), BZ, 1, Math.min(h, BY0 - 0.02), 1);
      bars.setColorAt(i, v <= 0 ? cOut : i === VIS - 1 ? cNow : S.pol === "sq" && v <= s ? cLow : cBar);
    }
    bars.instanceMatrix.needsUpdate = true; if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
    const m = Math.min(VIS, S.ipH.length); for (let i = 0; i < m; i++) { const k = S.ipH.length - m + i, j = VIS - m + i; ipL.a[i * 3] = BX0 + j * BDX; ipL.a[i * 3 + 1] = BY0 + clamp(hY(S.ipH[k]), -0.5, BH * 1.15); ipL.a[i * 3 + 2] = BZ + 0.3; } ipL.count(m);
    const nb = clamp(S.oh / upb, 0, NBOX); for (let b = 0; b < NBOX; b++) { if (b >= Math.ceil(nb)) { hide(boxes, b); continue; } const [x, y, z] = boxPos(b), f = b < Math.floor(nb) ? 1 : nb - Math.floor(nb); put(boxes, b, x, y, z, 1, Math.max(0.05, f), 1); }
    boxes.instanceMatrix.needsUpdate = true;
  }
  function drawLevels() {
    const sq = P.pol === "sq"; lvl[0].visible = sq; lvl[2].visible = !sq;
    lvl[0].position.y = BY0 + hY(+P.s); lvl[1].position.y = BY0 + hY(Math.max(0, sq ? an.ss : an.ssR)); lvl[2].position.y = BY0 + hY(+P.S);
  }
  function placeTrucks(tf) {
    let i = 0; if (S) for (const o of S.pipe) { if (i >= NTR - 1) break; const f = clamp((tf - o.t0) / Math.max(1, o.arr - o.t0), 0, 1), x = lerp(-8.4, 4.6, f), z = i % 2 ? 2.72 : 3.18; put(trB, i, x, 0, z); put(trC, i, x, 0, z); put(trW, i, x, 0, z); i++; }
    if (dock > 0) { put(trB, i, 5.3, 0, 2.9); put(trC, i, 5.3, 0, 2.9); put(trW, i, 5.3, 0, 2.9); i++; }
    for (; i < NTR; i++) { hide(trB, i); hide(trC, i); hide(trW, i); }
    trB.instanceMatrix.needsUpdate = trC.instanceMatrix.needsUpdate = trW.instanceMatrix.needsUpdate = true;
  }
  function drawABC() {
    const cnt = new Uint8Array(9);
    for (let i = 0; i < NAB; i++) { const x = abc && abc[i]; if (!x) { hide(abIM, i); continue; } const cell = x.a * 3 + x.x, k = cnt[cell]++, lx = k % 4, lz = ((k / 4) | 0) % 2, ly = (k / 8) | 0;
      put(abIM, i, MX0 + x.x * MCW + 0.25 + lx * 0.26, ly * 0.16, MZ0 + x.a * MCH + 0.14 + lz * 0.24); _c.copy(cAb[x.a]).multiplyScalar(1 - x.x * 0.22); abIM.setColorAt(i, _c); }
    abIM.instanceMatrix.needsUpdate = true; if (abIM.instanceColor) abIM.instanceColor.needsUpdate = true;
  }
  function drawBoard() {
    dirty = false; const k = kpi(), sq = S.pol === "sq";
    bd.set((c, W, H) => {
      txt(c, "ЗАХИАЛГЫН САМБАР", 26, 36, { f: F(34, 800), c: "#93c5fd" }); txt(c, `Өдөр ${S.t}/365 · ${POLN[S.pol]}`, W - 26, 36, { f: F(30, 800), c: "#e2e8f0", a: "right" });
      const L1 = [["Гарт байгаа", `${grp(S.oh)} ш`, S.oh > 0 ? "#e2e8f0" : "#fca5a5"], ["Хоцрогдол", `${grp(S.bo)} ш`, S.bo ? "#fca5a5" : "#e2e8f0"], ["Нөөцийн байрлал IP", `${grp(S.ip)} ш`, "#c4b5fd"], [sq ? "s / Q" : "R / S", sq ? `${+P.s} / ${+P.Q}` : `${+P.R} өдөр / ${+P.S}`, "#fde68a"], ["Fill rate β", k ? `${nf(k.fr * 100, 1)} %` : "—", "#86efac"], ["CSL α", k && Number.isFinite(k.csl) ? `${nf(k.csl * 100, 1)} %` : "—", "#86efac"]];
      L1.forEach(([a, b, cc], i) => { const x = 26 + (i % 2) * 330, y = 92 + ((i / 2) | 0) * 50; txt(c, a, x, y, { f: F(24, 600), c: "#94a3b8" }); txt(c, b, x + 310, y, { f: F(27, 800), c: cc, a: "right" }); });
      txt(c, "Замд яваа захиалга", 700, 92, { f: F(25, 800), c: "#93c5fd" });
      if (!S.pipe.length) txt(c, "— алга —", 700, 140, { f: F(24, 600), c: "#64748b" });
      S.pipe.slice(0, 5).forEach((o, i) => txt(c, `${grp(o.q)} ш → ${o.arr}-р өдөр`, 700, 138 + i * 42, { f: F(25, 700), c: "#e2e8f0" }));
      if (k) txt(c, `Зардал/жил ≈ ${mnt(k.tc)} · эргэц ${nf(k.turns, 1)}`, 26, H - 30, { f: F(24, 700), c: "#cbd5e1" });
    });
    setL(lblD, `${S.t}-р өдөр · гарт ${grp(S.oh - S.bo)} ш`);
  }
  function setChart() {
    const cv = P.cv2; X.bars(null); an = an || analytic();
    if (cv === "saw") {
      const sq = (S ? S.pol : P.pol) === "sq";
      X.chartCfg({ x: "Өдөр", y: "Нөөц, ш", type: "line", series: [{ n: "Гарт байгаа − хоцрогдол", c: "#2563eb" }, { n: "Нөөцийн байрлал IP", c: "#a78bfa" }], xr: [0, ND], yr: null, logy: false, lines: sq ? [{ y: +P.s, n: "s (ROP)", c: "#dc2626" }, { y: Math.round(an.ss), n: "SS", c: "#16a34a" }] : [{ y: +P.S, n: "S", c: "#7c3aed" }, { y: Math.round(an.ssR), n: "SS", c: "#16a34a" }] });
      if (S) { X.plotSet(0, S.hist.map((v, t) => [t, v])); X.plotSet(1, S.ipH.map((v, t) => [t, v])); }
    } else if (cv === "cost") {
      const e = an.eoq, q0 = Math.max(1, e * 0.2), q1 = e * 3, a = [], b = [], h = [];
      for (let i = 0; i <= 100; i++) { const q = q0 + (q1 - q0) * i / 100; a.push([+q.toFixed(1), +(an.tc(q) / 1e6).toFixed(4)]); b.push([+q.toFixed(1), +(an.D / q * an.K / 1e6).toFixed(4)]); h.push([+q.toFixed(1), +((q / 2 + Math.max(0, an.ss)) * an.H / 1e6).toFixed(4)]); }
      X.chartCfg({ x: "Захиалгын хэмжээ Q, ш", y: "Жилийн зардал, сая ₮", type: "line", series: [{ n: "Нийт TC(Q)", c: "#0f172a" }, { n: "Захиалах D/Q·K", c: "#2563eb" }, { n: "Хадгалах (Q/2 + SS)·H", c: "#16a34a" }], xr: null, yr: null, logy: false, lines: [{ x: Math.round(e), n: "EOQ", c: "#dc2626" }, { x: +P.Q, n: "Q", c: "#f59e0b" }] });
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, h);
    } else {
      X.chartCfg({ x: "Эрэлтийн хэлбэлзлийн коэффициент CV", y: "Жилийн өртөг, сая ₮", type: "scatter", logy: true, series: [{ n: "A", c: "#dc2626" }, { n: "B", c: "#f59e0b" }, { n: "C", c: "#3b82f6" }], xr: [0, 2.5], yr: null, lines: [{ x: 0.5, n: "X | Y", c: "#475569" }, { x: 1.0, n: "Y | Z", c: "#475569" }] });
      for (let a = 0; a < 3; a++) X.plotSet(a, (abc || []).filter((x) => x.a === a).map((x) => [+Math.min(2.5, x.cv).toFixed(3), +(x.val / 1e6).toPrecision(4)]));
    }
  }
  function refresh() { scaleY(); drawLevels(); drawBars(); placeTrucks(S.t); drawBoard(); }

  const I = {
    title: "Нөөцийн удирдлага: (s, Q) ба (R, S) бодлогын 365 өдрийн симуляци, EOQ, аюулгүйн нөөц, ABC–XYZ",
    goal: "Санамсаргүй өдрийн эрэлт ба хүргэлтийн хугацаатай нэг барааны нөөцийг <b>(s, Q)</b> — тасралтгүй хяналт, <b>(R, S)</b> — үечилсэн хяналтын бодлогоор 365 өдөр симуляцлах; <b>EOQ = √(2DK/H)</b>, <b>ROP = d·L + z·σ<sub>DL</sub></b>-ийг тооцоолж тавих; симуляцын <b>fill rate</b>, <b>CSL</b>, нөөцийн эргэц, нийт зардлыг онолын утгатай харьцуулах; <b>ABC–XYZ</b> ангиллаар бараа бүрт бодлого сонгох.",
    kit: ["Нөөцийн бүртгэлийн систем (WMS/ERP)", "Өдрийн эрэлтийн түүх, нийлүүлэгчийн хүргэлтийн хугацааны бүртгэл", "Захиалгын самбар", "Тооцоолуур: хэвийн тархалтын хүснэгт, алдагдлын функц G(z)"],
    theory: "<p><b>EOQ (Харрис–Уилсон):</b> Q* = √(2·D·K/H), D — жилийн эрэлт, K — нэг захиалгын зардал, H = h·c — нэгжийн жилийн хадгалах зардал; TC(Q) = D/Q·K + (Q/2 + SS)·H. Муруй EOQ орчим хавтгай — ±20 %-ийн хазайлт зардлыг ~2 %-иар л өсгөнө.</p>" +
      "<p><b>(s, Q):</b> нөөцийн байрлал IP = гарт байгаа − хоцрогдол + замд яваа ≤ s болмогц Q захиална. ROP s = d·L + SS, SS = z·σ<sub>DL</sub>, σ<sub>DL</sub> = √(L·σ<sub>d</sub>² + d²·σ<sub>L</sub>²); z = Φ⁻¹(α).</p>" +
      "<p><b>(R, S):</b> R өдөр тутам IP-г S хүртэл нөхнө; S = d·(R + L) + z·σ<sub>R+L</sub>, хамгаалах хугацаа R + L тул SS илүү их.</p>" +
      "<p><b>Үйлчилгээний түвшин:</b> α (CSL) — дутагдалгүй мөчлөгийн хувь = Φ(z); β (fill rate) — нөөцөөс шууд хангасан эрэлтийн хувь = 1 − σ·G(z)/Q, G(z) = φ(z) − z·(1 − Φ(z)) — хэвийн алдагдлын функц.</p>" +
      "<p><b>ABC–XYZ:</b> ABC — жилийн өртгийн Парето (80/15/5 %), XYZ — долоо хоногийн эрэлтийн CV (X ≤ 0.5, Y ≤ 1.0, Z &gt; 1.0 — сургалтын босго). Нөөцийн эргэц = жилийн эрэлт / дундаж нөөц. Тооцоо нь хоцрогдлыг (backorder) зөвшөөрнө; ₮-ийн утгууд — сургалтын.</p>",
    safety: "Агуулахын тавиурын даацыг хэтрүүлэхгүй, нөөцийг өндөрт овоолохгүй; ачааны машиныг буулгах үед дугуйн тулгуур, явган хүний тусгаарлах зам; хүнд хайрцгийг 2 хүн эсвэл техникээр өргөх; хугацаа дууссан барааг тусгаарлах.",
    steps: ["Эрэлт (d, σ_d), хүргэлтийн хугацаа (L, σ_L) ба зардлын (K, c, h) параметрийг тогтооно", "EOQ ба ROP (эсвэл S)-ийг тооцоолж тавина", "(s, Q) бодлогоор 365 өдөр симуляцлана", "(R, S) бодлогоор симуляцлаж харьцуулна", "Fill rate, CSL, нийт зардлыг онолын утгатай харьцуулна", "ABC–XYZ ангиллаар бараа тус бүрийн бодлогыг сонгоно"],
    params: [
      { k: "pol", n: "Бодлого", opts: [["sq", "(s, Q) — тасралтгүй хяналт"], ["rs", "(R, S) — үечилсэн хяналт"]], v: "sq" },
      { k: "d", n: "Өдрийн дундаж эрэлт d", u: "ш", min: 5, max: 200, step: 1, v: 40 },
      { k: "cv", n: "Эрэлтийн хэлбэлзэл CV", min: 0, max: 1, step: 0.05, v: 0.3 },
      { k: "L", n: "Хүргэлтийн хугацаа L", u: "өдөр", min: 1, max: 30, step: 1, v: 7 },
      { k: "lcv", n: "Хүргэлтийн хугацааны CV", min: 0, max: 0.5, step: 0.05, v: 0.2 },
      { k: "sl", n: "Зорилтот CSL (α)", u: "%", min: 80, max: 99.9, step: 0.1, v: 95 },
      { k: "Q", n: "Захиалгын хэмжээ Q", u: "ш", min: 10, max: 5000, step: 10, v: 850 },
      { k: "s", n: "Дахин захиалах цэг s", u: "ш", min: 0, max: 4000, step: 5, v: 390 },
      { k: "R", n: "Хяналтын үе R", u: "өдөр", min: 1, max: 30, step: 1, v: 14 },
      { k: "S", n: "Дээд түвшин S", u: "ш", min: 10, max: 6000, step: 10, v: 980 },
      { k: "K", n: "Нэг захиалгын зардал K", u: "₮", min: 20000, max: 1000000, step: 10000, v: 150000 },
      { k: "c", n: "Нэгжийн үнэ c", u: "₮", min: 1000, max: 200000, step: 1000, v: 25000 },
      { k: "h", n: "Хадгалах зардлын хувь h", u: "%/жил", min: 5, max: 40, step: 1, v: 24 },
      { k: "b", n: "Дутагдлын зардал b", u: "₮/ш", min: 0, max: 50000, step: 500, v: 4000 },
      { k: "speed", n: "Симуляцын хурд", u: "өдөр/с", min: 1, max: 60, step: 1, v: 12 },
      { k: "cv2", n: "График", opts: [["saw", "Хөрөө шүдэн (нөөц/өдөр)"], ["cost", "Нийт зардлын муруй TC(Q)"], ["abc", "ABC–XYZ (өртөг ба CV)"]], v: "saw" },
    ],
    actions: [{ k: "run", n: "365 өдөр симуляцлах", pri: true, icon: "play" }, { k: "fast", n: "Шууд 365 өдөр", icon: "zap" }, { k: "opt", n: "EOQ, ROP, S тооцоолж тавих", icon: "check" }, { k: "abc", n: "ABC–XYZ ангилах", icon: "board" }, { k: "seed", n: "Шинэ эрэлтийн цуваа", icon: "shuffle" }],
    chart: { x: "Өдөр", y: "Нөөц, ш", type: "line", series: [{ n: "Гарт байгаа − хоцрогдол", c: "#2563eb" }, { n: "Нөөцийн байрлал IP", c: "#a78bfa" }] },
    cols: ["Бодлого", "Q эсвэл R", "s эсвэл S", "Захиалга", "Дундаж нөөц, ш", "Fill rate, %", "CSL, %", "Нийт зардал, сая ₮"],
    view: { pos: [0.2, 10.4, 12.6], target: [0.2, 0.7, -0.5] },
    reset() { seed = newSeed(); draws(); an = analytic(); abc = null; runs = { sq: null, rs: null }; simInit(); drawABC(); refresh(); setChart(); X.result(null); },
    onParam(k) {
      an = analytic();
      if (k === "pol") { simInit(); X.act("run", { n: "365 өдөр симуляцлах", on: false, icon: "play" }); X.plotClear(); }
      if (S && SIMK.includes(k)) { const L = ph[ph.length - 1], v = +P[k]; if (L && L[0] === S.t && L[1] === k) L[2] = v; else if (ph.length < 1000) ph.push([S.t, k, v]); }
      if (["d", "cv", "L", "lcv", "K", "c", "h"].includes(k)) X.step(0);
      refresh(); setChart();
    },
    onAction(k) {
      if (k === "run") {
        if (S.t >= ND) { simInit(); X.plotClear(); setChart(); }
        run = !run; X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", on: run, icon: run ? "pause" : "play" }); X.step(0);
      } else if (k === "fast") {
        if (S.t >= ND) { simInit(); }
        while (simDay()); refresh(); setChart(); finish();
      } else if (k === "opt") {
        an = analytic(); X.setParam("Q", clamp(Math.round(an.eoq / 10) * 10, 10, 5000)); X.setParam("s", clamp(Math.round(an.rop / 5) * 5, 0, 4000)); X.setParam("S", clamp(Math.round(an.Sup / 10) * 10, 10, 6000));
        an = analytic(); X.step(0); X.step(1); refresh(); setChart();
        X.result(`<b>Тооцоо:</b> D = 365·${an.d} = ${grp(an.D)} ш/жил, H = ${+P.h} %·${grp(+P.c)} = ${grp(an.H)} ₮/ш·жил → <b>EOQ = √(2·${grp(an.D)}·${grp(an.K)}/${grp(an.H)}) = ${grp(an.eoq)} ш</b> (жилд ${nf(an.D / an.eoq, 1)} захиалга). σ<sub>DL</sub> = √(${an.Lm}·${nf(an.sd, 1)}² + ${an.d}²·${nf(an.sL, 2)}²) = ${nf(an.sDL, 1)} ш, z(${+P.sl} %) = ${nf(an.z, 3)} → SS = ${grp(an.ss)} ш, <b>ROP = ${an.d}·${an.Lm} + ${grp(an.ss)} = ${grp(an.rop)} ш</b>. (R, S): σ<sub>R+L</sub> = ${nf(an.sRL, 1)} → <b>S = ${grp(an.Sup)} ш</b>. Онолын β (s, Q) = ${nf(an.frSQ * 100, 2)} %, TC(EOQ) = ${mnt(an.tcE)}/жил.`);
      } else if (k === "abc") {
        abc = genABC(); drawABC(); X.setParam("cv2", "abc"); setChart(); X.step(5);
        const m = Array.from({ length: 3 }, () => [0, 0, 0]); abc.forEach((x) => m[x.a][x.x]++);
        X.result(`<b>ABC–XYZ (36 бараа):</b> ${ABCN.map((a, i) => `${a}: X ${m[i][0]}, Y ${m[i][1]}, Z ${m[i][2]}`).join("; ")}. Зөвлөмж — AX: ${REC[0][0]}; AZ: ${REC[0][2]}; CX: ${REC[2][0]}; CZ: ${REC[2][2]}. Товшиж бараа бүрийн ангиллыг харна.`);
      } else if (k === "seed") { seed = newSeed(); draws(); an = analytic(); simInit(); X.plotClear(); X.act("run", { n: "365 өдөр симуляцлах", on: false, icon: "play" }); if (abc) { abc = genABC(); drawABC(); } refresh(); setChart(); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run && S.t < ND) {
        acc += dt * +P.speed; let n = 0; const saw = P.cv2 === "saw";
        while (acc >= 1 && S.t < ND && n < 40) { simDay(); acc -= 1; n++; if (saw) { X.plot(0, S.t - 1, S.hist[S.t - 1]); X.plot(1, S.t - 1, S.ipH[S.t - 1]); } }
        if (n) { drawBars(); dirty = true; } if (S.t >= ND) { acc = 0; refresh(); finish(); }
      }
      if (dock > 0) dock = Math.max(0, dock - dt);
      placeTrucks(S.t + (run ? acc : 0));
      if (dirty && g8(dt)) drawBoard();
    },
    read() {
      const k = kpi(), sq = P.pol === "sq", r = [["Өдөр", `${S.t} / ${ND}`], ["Гарт байгаа / хоцрогдол", `${grp(S.oh)} / ${grp(S.bo)}`, "ш"], ["Нөөцийн байрлал IP", grp(S.ip), "ш"], ["Замд яваа захиалга", String(S.pipe.length)],
        ["EOQ = √(2DK/H)", grp(an.eoq), "ш"], [sq ? "ROP = d·L + z·σ_DL" : "S* = d(R+L) + z·σ", grp(sq ? an.rop : an.Sup), "ш"], ["Аюулгүйн нөөц (z = " + nf(an.z, 2) + ")", grp(sq ? an.ss : an.ssR), "ш"], ["Онолын β / α", `${nf((sq ? an.frSQ : an.frRS) * 100, 1)} / ${nf((sq ? an.cslSQ : an.cslRS) * 100, 1)}`, "%"]];
      if (k) r.push(["Симуляц β / α", `${nf(k.fr * 100, 1)} / ${Number.isFinite(k.csl) ? nf(k.csl * 100, 1) : "—"}`, "%"], ["Нийт зардал (жилд)", mnt(k.tc)], ["Нөөцийн эргэц", nf(k.turns, 1), "удаа/жил"]);
      return r;
    },
    busy: () => run,
    snap: () => ({ seed, t: S.t, pol: S.pol, run, abc: !!abc, p0, ph }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed || !zD) { seed = ns; draws(); }
      const tT = clamp(Math.floor(+s.t || 0), 0, ND);
      if (s.p0 && typeof s.p0 === "object") {
        // хамтрагчийн эхний параметр ба өөрчлөлтийн түүхээр 0-ээс дахин тооцно (≤ 365 өдөр — хурдан), дараа нь одоогийн параметрийг сэргээнэ
        const q0 = {}, qh = []; for (const k of SIMK) { const v = +s.p0[k]; q0[k] = Number.isFinite(v) ? v : +P[k]; }
        if (Array.isArray(s.ph)) for (const e of s.ph.slice(0, 1000)) { if (!Array.isArray(e) || !SIMK.includes(e[1])) continue; const t = Math.floor(+e[0]), v = +e[2]; if (!(t >= 0) || t > tT || !Number.isFinite(v)) continue; qh.push([t, e[1], v]); }
        qh.sort((a, b) => a[0] - b[0]);
        const keep = {}; for (const k of SIMK) keep[k] = P[k];
        Object.assign(P, q0); an = analytic(); simInit(); let hi = 0;
        const ap = () => { let c = false; while (hi < qh.length && qh[hi][0] <= S.t) { const e = qh[hi++]; P[e[1]] = e[2]; c = true; } if (c) an = analytic(); };
        while (S.t < tT) { ap(); simDay(); } ap();
        Object.assign(P, keep); p0 = q0; ph = qh;
      }
      an = analytic(); if (!S || S.pol !== P.pol || S.t > tT) simInit();
      while (S.t < tT) simDay(); run = !!s.run && S.t < ND; X.act("run", { n: run ? "Түр зогсоох" : "365 өдөр симуляцлах", on: run, icon: run ? "pause" : "play" });
      abc = s.abc ? genABC() : null; drawABC(); refresh(); setChart();
    },
    dispose() { ptr.off(); },
  };
  return I;
};

/* ======================= asrs — AMR робот агуулах: цаг–орон зайн A*, хуваарилалт, батарей ======================= */
// Торон зураглал (21 × 12 нүд, 1.2 м): 0 — зам, 1 — тавиурын байр, 2 — станцын эгнээ, 3 — цэнэглэгч, 4 — хана.
// Станцын эгнээний доорх нүдүүд (y = 9) — хоосон буфер: ямар ч тавиур зөвхөн станцын орцоор хүрэгдэхгүй (тойрог хүлээлтээс сэргийлнэ).
const GW = 21, GH = 12, NCELL = GW * GH, AISX = [0, 5, 10, 15, 20], AISY = [1, 4, 7, 10], STX = [2, 9, 16], CHX = [3, 10, 17];
const CT = new Uint8Array(NCELL);
for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) CT[y * GW + x] = y === 0 ? (CHX.includes(x) ? 3 : 4) : y === GH - 1 ? (STX.some((s) => x >= s && x <= s + 2) ? 2 : 4) : AISY.includes(y) || AISX.includes(x) || (y === GH - 3 && STX.some((s) => x >= s && x <= s + 2)) ? 0 : 1;
const NPOD = CT.reduce((a, v) => a + (v === 1 ? 1 : 0), 0);
const NBR = Array.from({ length: NCELL }, (_, c) => { const x = c % GW, y = (c / GW) | 0, o = []; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < GW && ny < GH) o.push(ny * GW + nx); } return o; });
const man = (a, b) => Math.abs((a % GW) - (b % GW)) + Math.abs(((a / GW) | 0) - ((b / GW) | 0));
const E_MOV = 120, E_LOAD = 220, E_LIFT = 500, E_IDLE = 25, P_CH = 600; // Вт — сургалтын утга
// AMR симуляцийн цөм (3D-гүй, шүүрдэлтэд дахин ашиглана). cfg-ийн lam, tp, thr, rule, st-ийг явцад өөрчилж болно. 1 алхам = 1 с = 1 нүд.
function amr(cfg) {
  const HM = 80, r = rng(cfg.seed), pods = [];
  for (let c = 0; c < NCELL; c++) if (CT[c] === 1) pods.push({ home: c, out: false, task: -1 });
  const NP = pods.length, pcum = new Float64Array(NP);
  { const perm = shuffle(Array.from({ length: NP }, (_, i) => i), r), w = new Float64Array(NP); let sw = 0; for (let i = 0; i < NP; i++) { w[perm[i]] = 1 / Math.pow(i + 1, 0.8); sw += w[perm[i]]; } let cu = 0; for (let i = 0; i < NP; i++) { cu += w[i] / sw; pcum[i] = cu; } }
  const res = new Map(), park = new Int16Array(NCELL).fill(-1), parkT = new Int32Array(NCELL), lastT = new Int32Array(NCELL).fill(-1), lastId = new Int16Array(NCELL).fill(-1), occ = new Int16Array(NCELL);
  const st = STX.map((x, k) => ({ k, A: 10 * GW + x, Lc: [11 * GW + x, 11 * GW + x + 1, 11 * GW + x + 2], E: 10 * GW + x + 2, q: [-1, -1, -1], on: true, busy: 0, served: 0, inb: 0 }));
  const ch = CHX.map((x) => ({ c: x, A: GW + x, rob: -1, use: 0 }));
  const S = { cfg, t: 0, R: [], pods, st, ch, pend: [], done: 0, cyc: 0, waits: 0, qwait: 0, why0: 0, plans: 0, fails: 0, conf: 0, dead: 0, dl: 0, nch: 0, wmap: new Float32Array(NCELL), marks: [], thr: [[0, 0]], busy: 0, minSoc: 1, nextA: 0, res, park };
  const start = shuffle(pods.map((p) => p.home), r);
  for (let i = 0; i < cfg.n; i++) { const c = start[i]; S.R.push({ id: i, cell: c, prev: c, st: "idle", why: "", pod: -1, task: null, path: [], need: null, soc: 0.55 + 0.45 * r(), stuck: 0, next: 0, timer: 0, ch: -1, chT: -1, sta: -1, lift: 0, busyT: 0 }); park[c] = i; parkT[c] = 0; }
  S.nextA = -Math.log(1 - r()) * 3600 / Math.max(1, cfg.lam);
  // --- цаг–орон зайн A*: төлөв (нүд, t); захиалга res: (t·N + нүд) → робот; park — хугацаагүй зогсолт ---
  const SZ = NCELL * (HM + 1), stamp = new Uint32Array(SZ), par = new Int32Array(SZ), hk = new Float64Array(SZ), hv = new Int32Array(SZ), hd = new Int16Array(NCELL), bq = new Int16Array(NCELL); let sN = 0, hn = 0;
  function hpush(k, v) { let i = hn++; while (i > 0) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = v; }
  function hpop() { const top = hv[0], k = hk[--hn], v = hv[hn]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= hn) break; if (c + 1 < hn && hk[c + 1] < hk[c]) c++; if (hk[c] >= k) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = k; hv[i] = v; return top; }
  const blk = (c, tt, id) => { const o = res.get(tt * NCELL + c); if (o !== undefined && o !== id) return true; const pk = park[c]; return pk >= 0 && pk !== id && tt >= parkT[c]; };
  const swp = (a, b, tt, id) => { const o = res.get(tt * NCELL + b); return o !== undefined && o !== id && res.get((tt + 1) * NCELL + a) === o; };
  function plan(R, s0, t0, goal, naive) {
    S.plans++; S.why0 = 0;
    if (!naive && park[goal] >= 0 && park[goal] !== R.id) { S.why0 = 1; return null; }
    hd.fill(-1); let h = 0, tl = 0; bq[tl++] = goal; hd[goal] = 0;
    while (h < tl) { const c = bq[h++]; for (const n of NBR[c]) if (hd[n] < 0 && (CT[n] === 0 || n === s0)) { hd[n] = hd[c] + 1; bq[tl++] = n; } }
    if (hd[s0] < 0 || (!naive && blk(s0, t0, R.id))) return null;
    if (++sN >= 0xfffffff0) { stamp.fill(0); sN = 1; } hn = 0; stamp[s0] = sN; par[s0] = -1; hpush(hd[s0], s0);
    while (hn) {
      const si = hpop(), dt = (si / NCELL) | 0, c = si - dt * NCELL, tt = t0 + dt;
      if (c === goal && (naive || lastT[goal] < tt || lastId[goal] === R.id)) { const cells = []; for (let x = si; x >= 0; x = par[x]) cells.push(x % NCELL); return cells.reverse(); }
      if (dt >= HM) continue;
      const nb = NBR[c];
      for (let k = 0; k <= nb.length; k++) {
        const n = k === nb.length ? c : nb[k];
        if (hd[n] < 0 || (n !== c && CT[n] !== 0 && n !== goal && n !== s0)) continue;
        if (!naive && (blk(n, tt + 1, R.id) || (n !== c && swp(c, n, tt, R.id)))) continue;
        const ni = (dt + 1) * NCELL + n; if (stamp[ni] === sN) continue; stamp[ni] = sN; par[ni] = si; hpush(dt + 1 + hd[n] - (dt + 1) * 1e-3, ni);
      }
    }
    return null;
  }
  function commit(R, cells, t0, goal) {
    for (let k = 0; k < cells.length; k++) { const tt = t0 + k, c = cells[k]; res.set(tt * NCELL + c, R.id); if (tt >= lastT[c]) { lastT[c] = tt; lastId[c] = R.id; } if (k && c === cells[k - 1]) { S.wmap[c] += 1; S.waits++; } }
    if (park[R.cell] === R.id && R.cell !== goal) park[R.cell] = -1;
    park[goal] = R.id; parkT[goal] = t0 + cells.length - 1; if (t0 === S.t) cells.shift(); R.path = cells; R.need = null; R.stuck = 0; // cells — plan()-ий шинэ массив, дахин хуулахгүй
  }
  const mark = (c, k) => { S.marks.push({ c, t: S.t, k }); if (S.marks.length > 24) S.marks.shift(); };
  const eligible = (R) => R.st === "idle" && !R.need && R.soc >= cfg.thr / 100;
  function give(R, pi) {
    const orders = [], pe = S.pend; let w = 0; // тухайн тавиурын захиалгыг газар дээр нь шүүнэ (шинэ массив үүсгэхгүй)
    for (let i = 0; i < pe.length; i++) { const o = pe[i]; if (o.pod === pi) orders.push(o.tA); else pe[w++] = o; } pe.length = w;
    R.task = { pod: pi, orders, picked: false }; pods[pi].task = R.id;
    if (R.cell === pods[pi].home) { R.st = "lift"; R.timer = 2; } else { R.need = { goal: pods[pi].home, why: "pod" }; R.st = "go"; }
  }
  // assign()-ийн алхам бүрийн буфер (хурдан гүйлгэлтэд GC ачаалахгүй): массивуудыг length = 0-оор, Set-ийг тамгатай typed array-аар орлуулав
  const idleB = [], tasksB = [], restB = [], rbB = [], podSeen = new Uint32Array(NP), freeR = new Uint8Array(Math.max(1, cfg.n)); let seenSt = 0;
  const from = (R) => (R.ch >= 0 ? ch[R.ch].A : R.cell);
  function assign() {
    if (!S.pend.length) return; const idle = idleB; idle.length = 0; for (const R of S.R) if (eligible(R)) idle.push(R); if (!idle.length) return;
    const tasks = tasksB; tasks.length = 0; if (++seenSt >= 0xfffffff0) { podSeen.fill(0); seenSt = 1; }
    for (const o of S.pend) { if (podSeen[o.pod] === seenSt) continue; podSeen[o.pod] = seenSt; const p = pods[o.pod]; if (p.task >= 0 || p.out) continue; const pk = park[p.home]; if (pk >= 0 && !eligible(S.R[pk])) continue; tasks.push(o.pod); if (tasks.length >= 24) break; }
    if (!tasks.length) return;
    freeR.fill(0); for (const R of idle) freeR[R.id] = 1; const rest = restB; rest.length = 0;
    for (const pi of tasks) { const pk = park[pods[pi].home]; if (pk >= 0 && freeR[pk] && S.R[pk].cell === pods[pi].home) { give(S.R[pk], pi); freeR[pk] = 0; } else rest.push(pi); }
    const rb = rbB; rb.length = 0; for (const R of idle) if (freeR[R.id]) rb.push(R); if (!rb.length || !rest.length) return;
    if (cfg.rule === "hung") {
      const tk = rest.slice(0, rb.length * 2), byR = rb.length <= tk.length, rows = byR ? rb : tk, cols = byR ? tk : rb;
      const a = rows.map((x) => cols.map((y) => (byR ? man(from(x), pods[y].home) : man(from(y), pods[x].home))));
      hungarian(a, rows.length, cols.length).forEach((j, i) => { if (j >= 0) give(byR ? rows[i] : cols[j], byR ? cols[j] : rows[i]); });
    } else for (const pi of rest) {
      if (!rb.length) break; let bi = 0;
      if (cfg.rule === "near") { let bd = Infinity; rb.forEach((R, i) => { const d = man(from(R), pods[pi].home); if (d < bd) { bd = d; bi = i; } }); }
      give(rb[bi], pi); rb.splice(bi, 1);
    }
  }
  function pickSt(R) { let best = null, bs = Infinity; for (const s of st) { if (!s.on) continue; const sc = s.inb * 6 + man(R.cell, s.A) * 0.2; if (sc < bs) { bs = sc; best = s; } } return best || st[0]; }
  function parkCell(R) { let best = -1, bd = Infinity; const a = R.ch >= 0 ? ch[R.ch].A : R.cell; for (const p of pods) { if (p.out || p.task >= 0 || park[p.home] >= 0 || lastT[p.home] >= S.t) continue; const d = man(a, p.home); if (d < bd) { bd = d; best = p.home; } } return best; }
  function seekCh(R) {
    let best = -1, bd = Infinity; ch.forEach((c, i) => { if (c.rob < 0) { const d = man(R.cell, c.A); if (d < bd) { bd = d; best = i; } } });
    if (best >= 0) { ch[best].rob = R.id; R.chT = best; R.need = { goal: ch[best].A, why: "ch" }; R.st = "go"; return; }
    for (const c of ch) { const Q = S.R[c.rob]; if (Q && Q.st === "idle" && !Q.need && Q.ch >= 0 && Q.soc >= 0.9) { const g = parkCell(Q); if (g >= 0) Q.need = { goal: g, why: "park" }; break; } }
  }
  function arriveAt(R) { const w = R.why; R.st = w === "pod" ? "lift" : w === "sta" ? "atA" : w === "home" ? "drop" : w === "ch" ? "chIn" : "idle"; if (w === "pod" || w === "home") R.timer = 2; }
  function tryPlan(R, naive) {
    if (S.t < R.next) return;
    const atCh = R.ch >= 0, s0 = atCh ? ch[R.ch].A : R.cell, t0 = atCh ? S.t + 1 : S.t, why = R.need.why, goal = R.need.goal;
    if (s0 === goal && !atCh) { R.need = null; R.why = why; arriveAt(R); return; }
    const cells = plan(R, s0, t0, goal, naive);
    if (!cells) {
      if (S.why0 === 1) { S.qwait++; R.next = S.t + 2; return; } // зорилтот нүд (станцын орц) завгүй — дараалалд хүлээнэ
      R.stuck++; S.fails++; S.waits++; S.wmap[R.cell] += 0.5; R.next = S.t + 1 + Math.min(3, (R.stuck / 6) | 0); if (R.stuck >= 40) { S.dl++; mark(R.cell, 2); R.stuck = 0; } return;
    }
    commit(R, cells, t0, goal); R.why = why; if (atCh) { ch[R.ch].rob = -1; R.ch = -1; } if (R.st === "idle") R.st = "go";
  }
  function lane(s, naive) {
    const q = s.q, t = S.t;
    if (q[2] >= 0) {
      const R = S.R[q[2]];
      if (R.st === "pick") { s.busy++; if (--R.timer <= 0) { const n = R.task.orders.length; S.done += n; s.served += n; for (const tA of R.task.orders) S.cyc += t - tA; R.st = "exit"; } }
      if (R.st === "exit" && t >= R.next) { const goal = pods[R.task.pod].home, cells = plan(R, s.E, t + 1, goal, naive);
        if (cells) { commit(R, cells, t + 1, goal); q[2] = -1; s.inb--; R.st = "go"; R.why = "home"; } else { R.stuck++; S.waits++; R.next = t + 1 + Math.min(3, (R.stuck / 6) | 0); if (R.stuck >= 40) { S.dl++; mark(s.E, 2); R.stuck = 0; } } }
    }
    if (q[2] < 0 && q[1] >= 0 && S.R[q[1]].st !== "dead") { const R = S.R[q[1]]; R.cell = s.Lc[2]; q[2] = q[1]; q[1] = -1; R.st = "pick"; R.task.picked = true; R.timer = Math.max(1, Math.round(cfg.tp * Math.max(1, R.task.orders.length))); }
    if (q[1] < 0 && q[0] >= 0 && S.R[q[0]].st !== "dead") { const R = S.R[q[0]]; R.cell = s.Lc[1]; q[1] = q[0]; q[0] = -1; }
    if (q[0] < 0) for (const R of S.R) if (R.st === "atA" && R.sta === s.k && R.cell === s.A) { if (park[s.A] === R.id) park[s.A] = -1; R.cell = s.Lc[0]; q[0] = R.id; R.st = "lane"; break; }
  }
  // батарей дуусвал робот байрандаа зогсож саад болно: ирээдүйн захиалгыг нь цуцалж, тэр нүдээр дайрах замтай роботуудыг дахин төлөвлүүлнэ
  function die(R) {
    R.soc = 0; R.dst = R.st === "go" && !R.path.length && !R.need ? "idle" : R.st; R.dT = S.t;
    R.need0 = R.path.length ? { goal: R.path[R.path.length - 1], why: R.why } : R.need;
    R.path = []; R.need = null; R.st = "dead"; S.dead++; park[R.cell] = R.id; parkT[R.cell] = S.t; mark(R.cell, 2);
    for (const [k, v] of res) if (v === R.id && k >= S.t * NCELL) res.delete(k);
    for (const Q of S.R) if (Q !== R && Q.path.length && Q.path.includes(R.cell)) { Q.need = { goal: Q.path[Q.path.length - 1], why: Q.why }; Q.path = []; Q.next = 0; }
  }
  function step() {
    const naive = cfg.plan === "naive", n = S.R.length; for (const s of st) s.on = s.k < cfg.st;
    for (const R of S.R) R.prev = R.cell;
    while (S.nextA <= S.t) {
      const u = r(); let lo = 0, hi = NP - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (pcum[m] < u) lo = m + 1; else hi = m; }
      const p = pods[lo], Q = p.task >= 0 ? S.R[p.task] : null;
      if (Q && Q.task && !Q.task.picked && Q.task.pod === lo) Q.task.orders.push(S.nextA); else S.pend.push({ pod: lo, tA: S.nextA });
      S.nextA += -Math.log(1 - r()) * 3600 / Math.max(1, cfg.lam);
    }
    assign();
    for (const s of st) lane(s, naive);
    for (let i = 0; i < n; i++) { const R = S.R[(i + S.t) % n]; if (R.need && R.st !== "dead") tryPlan(R, naive); }
    for (const R of S.R) if (R.st !== "dead" && R.path.length) { R.cell = R.path.shift(); if (!R.path.length) arriveAt(R); }
    // зөрчил: нэг нүдэнд хоёр робот, эсвэл байр солих (захиалгагүй горимд гарна; захиалгатайд 0 байх ёстой)
    occ.fill(-1);
    for (const R of S.R) { if (CT[R.cell] > 1) continue; if (occ[R.cell] >= 0) { S.conf++; mark(R.cell, 1); } else occ[R.cell] = R.id; }
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = S.R[i], b = S.R[j]; if (a.prev !== a.cell && a.prev === b.cell && b.prev === a.cell) { S.conf++; mark(a.cell, 1); } }
    // таймер, энерги, цэнэглэлт
    for (const R of S.R) {
      if (R.st === "dead") { // техникч 300 с-ийн дараа батарейг сольж (35 %), робот өмнөх ажлаа үргэлжлүүлнэ
        if (S.t - R.dT >= 300) { R.soc = 0.35; R.st = R.dst; R.need = R.need0; R.need0 = null; R.next = 0; }
        continue;
      }
      let p = E_IDLE; const mv = R.prev !== R.cell;
      if (R.st === "lift") { p = E_LIFT; R.lift = Math.min(1, R.lift + 0.5); if (--R.timer <= 0) { pods[R.task.pod].out = true; R.pod = R.task.pod; const s = pickSt(R); s.inb++; R.sta = s.k; R.need = { goal: s.A, why: "sta" }; R.st = "go"; } }
      else if (R.st === "drop") { p = E_LIFT; R.lift = Math.max(0, R.lift - 0.5); if (--R.timer <= 0) { const pd = pods[R.pod]; if (pd) { pd.out = false; pd.task = -1; } R.pod = -1; R.task = null; R.st = "idle"; } }
      else if (R.st === "chIn" && !mv) { const c = ch[R.chT]; if (park[R.cell] === R.id) park[R.cell] = -1; R.cell = c.c; R.ch = R.chT; R.chT = -1; R.st = "chg"; S.nch++; }
      else if (mv) p = R.pod >= 0 ? E_LOAD : E_MOV;
      if (R.st === "chg") { const k = R.soc < 0.8 ? 1 : Math.max(0.1, (1 - R.soc) / 0.2); R.soc = Math.min(1, R.soc + P_CH * k / 3600 / cfg.cap); ch[R.ch].use++; if (R.soc >= 0.95) R.st = "idle"; }
      else R.soc -= p / 3600 / cfg.cap;
      if (R.soc <= 0) die(R);
      S.minSoc = Math.min(S.minSoc, R.soc);
      if (R.st !== "idle" && R.st !== "chg" && R.st !== "dead") { R.busyT++; S.busy++; }
      if (R.st === "idle" && !R.need && R.ch < 0 && R.soc < cfg.thr / 100) seekCh(R);
    }
    S.t++;
    if (S.t % 50 === 0) { const lim = (S.t - 1) * NCELL; for (const k of res.keys()) if (k < lim) res.delete(k); }
    if (S.t % 60 === 0) { S.thr.push([S.t, S.done]); if (S.thr.length > 600) S.thr.shift(); }
  }
  S.step = step;
  return S;
}

M.asrs = (X) => {
  const P = X.p, CELL = 0.62, cx = (c) => ((c % GW) - (GW - 1) / 2) * CELL, cz = (c) => (((c / GW) | 0) - (GH - 1) / 2) * CELL, NR = 12, SEGS = 40;
  const RC = ["#ef4444", "#3b82f6", "#22c55e", "#f59e0b", "#a855f7", "#06b6d4", "#ec4899", "#84cc16", "#f97316", "#14b8a6", "#6366f1", "#eab308"];
  const STN = { idle: "сул (зогсоолд)", go: "явж байна", lift: "тавиур өргөж байна", atA: "станцын дараалалд", lane: "станцын эгнээнд", pick: "түүвэрлэлт", exit: "станцаас гарахыг хүлээж байна", drop: "тавиур буулгаж байна", chIn: "цэнэглэгч рүү орж байна", chg: "цэнэглэж байна", dead: "батарей дууссан" };
  const RULEN = { near: "Хамгийн ойрын", hung: "Унгарын арга", fcfs: "Дарааллаар" }, PLN = { ca: "Захиалгатай A*", naive: "Захиалгагүй A*" };
  const ptr = ptrTrack(X), g6 = gate(6), g2 = gate(2);
  let seed = 1, cfg = null, sim = null, run = false, acc = 0, ff = null, sweep = null, sweepRes = [], ruleRuns = {}, sel = -1;
  // явцын дундах cfg өөрчлөлтийн түүх: cfg0 — rebuild үеийн утга, hist — [t, k, v] (t — тухайн алхмын өмнө); хамтрагч load()-д давтаж тооцно
  let cfg0 = null, hist = [];
  const HK = { rule: (v) => (Object.prototype.hasOwnProperty.call(RULEN, v) ? v : null), lam: (v) => clamp(+v || 0, 60, 600), tp: (v) => clamp(+v || 0, 4, 30), thr: (v) => clamp(+v || 0, 10, 60), st: (v) => clamp(+v | 0, 1, 3) };
  const HMAX = 1000;
  function histAdd(k, v) {
    if (!sim || !cfg0) return; const t = sim.t, L = hist[hist.length - 1];
    if (L && L[0] === t && L[1] === k) { L[2] = v; return; } // нэг алхамд олон удаа (гулсуур чирэх) — сүүлийнх л хамаатай
    if (hist.length < HMAX) hist.push([t, k, v]);
  }
  // ff-ийн өмнө: sim.t-д хүрсэн түүхийн өөрчлөлтүүдийг cfg-д хэрэглэнэ
  function histApply() { if (!ff || !ff.h) return; const h = ff.h; while (ff.hi < h.length && h[ff.hi][0] <= sim.t) { const [, k, v] = h[ff.hi++]; cfg[k] = v; } }
  const cR = RC.map((h) => X.col(h)), cTile = [X.col("#94a3b8"), X.col("#475569"), X.col("#fde68a"), X.col("#86efac"), X.col("#1f2937")], heat = pal(X, HEAT), cRed = X.col("#ef4444"), cPur = X.col("#a855f7"), cAmb = X.col("#f59e0b"), cGrn = X.col("#22c55e");
  const mkCfg = () => ({ seed, n: +P.n, rule: P.rule, plan: P.plan, st: +P.st, cap: +P.cap, thr: +P.thr, lam: +P.lam, tp: +P.tp });

  /* ---- 3D ---- */
  X.add(X.box(13.8, 0.1, 9.0, "#1e293b", { r: 0.8 }), 0, -0.1, 0.35);
  const tiles = imesh(X, boxG(CELL * 0.94, 0.025, CELL * 0.94), own(X, "#ffffff", { r: 0.85 }), NCELL); tiles.receiveShadow = true;
  for (let c = 0; c < NCELL; c++) { put(tiles, c, cx(c), 0, cz(c)); tiles.setColorAt(c, cTile[CT[c]]); }
  X.tag(tiles, "Торон шал (1 нүд = 1.2 м) — товшвол нүдний мэдээлэл", () => { const h = ptr.hit(tiles); if (!h || !sim) return; const c = h.instanceId, TN = ["зам", "тавиурын байр", "станцын эгнээ", "цэнэглэгч", "хана"], pk = sim.park[c];
    X.note(`Нүд (${c % GW}, ${(c / GW) | 0}) — ${TN[CT[c]]}; хүлээлт ${nf(sim.wmap[c], 0)}${pk >= 0 ? `; зогсолтын захиалга: робот ${pk + 1}` : ""}`); });
  // тавиур (pod): даавуун савтай тавиур, 4 хөл — нэг геометр
  const [pcv, pc] = canvas(128, 256); pc.fillStyle = "#1f2937"; pc.fillRect(0, 0, 128, 256); { const r = rng(21), cols = ["#f59e0b", "#3b82f6", "#ef4444", "#10b981", "#8b5cf6", "#f97316"]; for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { pc.fillStyle = cols[(r() * cols.length) | 0]; pc.fillRect(8 + i * 58, 8 + j * 62, 54, 54); pc.fillStyle = "rgba(255,255,255,0.25)"; pc.fillRect(14 + i * 58, 14 + j * 62, 42, 8); } }
  const podG = mergeG([boxG(0.5, 0.86, 0.5, 0, 0.17, 0), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => boxG(0.04, 0.17, 0.04, a * 0.22, 0, b * 0.22))]);
  const pods = imesh(X, podG, own(X, "#ffffff", { r: 0.7, map: ctex(pcv) }), NPOD); pods.castShadow = true; X.tag(pods, "Зөөврийн тавиур (pod) — робот доогуур нь орж өргөнө");
  const robG = mergeG([boxG(0.5, 0.1, 0.5, 0, 0.02, 0), cylG(0.2, 0.03, 0, 0.12, 0, 18), boxG(0.1, 0.05, 0.05, 0, 0.05, 0.25)]);
  const robs = imesh(X, robG, own(X, "#ffffff", { r: 0.4, m: 0.3 }), NR); for (let i = 0; i < NR; i++) { hide(robs, i); robs.setColorAt(i, cR[i]); }
  X.tag(robs, "AMR робот — товшвол төлөв, батарей", () => { const h = ptr.hit(robs); if (!h || !sim) return; const R = sim.R[h.instanceId]; if (!R) return; sel = R.id;
    X.note(`Робот ${R.id + 1}: ${STN[R.st] || R.st}, батарей ${nf(R.soc * 100, 0)} %${R.task ? `, тавиур #${R.task.pod + 1} (${R.task.orders.length} захиалга)` : ""}, ачаалал ${nf(R.busyT / Math.max(1, sim.t) * 100, 0)} %`); });
  const socB = imesh(X, boxG(1, 0.05, 0.08), own(X, "#ffffff", { e: "#ffffff", ei: 0.25 }), NR); for (let i = 0; i < NR; i++) { hide(socB, i); socB.setColorAt(i, cGrn); }
  const lpos = new Float32Array(NR * SEGS * 6), lcol = new Float32Array(NR * SEGS * 6), lg = new T.BufferGeometry(); lg.setAttribute("position", new T.BufferAttribute(lpos, 3)); lg.setAttribute("color", new T.BufferAttribute(lcol, 3)); lg.setDrawRange(0, 0);
  const paths = new T.LineSegments(lg, new T.LineBasicMaterial({ vertexColors: true, toneMapped: false })); paths.frustumCulled = false; paths.renderOrder = 2; X.g.add(paths);
  const ringG = new T.TorusGeometry(0.24, 0.035, 6, 24); ringG.rotateX(Math.PI / 2);
  const rings = imesh(X, ringG, own(X, "#ffffff", { e: "#ffffff", ei: 0.6 }), 24); for (let i = 0; i < 24; i++) { hide(rings, i); rings.setColorAt(i, cRed); } X.tag(rings, "Зөрчил (улаан) эсвэл түгжрэл (ягаан) гарсан цэг");
  // түүвэрлэх станцууд ба цэнэглэгчид
  const stScr = STX.map((x, k) => {
    const pick = 11 * GW + x + 2, X0 = cx(pick), Z0 = cz(pick) + 0.48;
    X.add(X.box(1.3, 0.42, 0.32, "#334155", { m: 0.3 }), X0 - 0.3, 0, Z0); X.add(X.box(0.05, 0.75, 0.05, "#64748b"), X0 - 0.95, 0.42, Z0);
    const op = X.add(X.cyl(0.1, 0.12, 0.55, "#f97316"), X0, 0, Z0 + 0.38); X.add(X.sphere(0.08, "#fcd9b6"), X0, 0.63, Z0 + 0.38); X.tag(op, `Түүвэрлэгч ажилтан — станц ${k + 1}`);
    const sc = X.screen(1.0, 0.42, { px: 320, bg: "#0b1220" }); sc.mesh.position.set(X0 - 0.45, 1.17, Z0 - 0.02); X.g.add(sc.mesh); X.tag(sc.mesh, `Станц ${k + 1}: дараалал ба гүйцэтгэсэн захиалга`);
    X.label(`Станц ${k + 1}`, [X0 - 0.6, 1.6, Z0]); return sc;
  });
  const chLed = CHX.map((x, k) => { const c = x, X0 = cx(c), Z0 = cz(c) - 0.42; const b = X.add(X.box(0.5, 0.5, 0.18, "#15803d", { m: 0.3 }), X0, 0, Z0); X.tag(b, `Цэнэглэгч ${k + 1} (600 Вт, CC–CV)`); const m = own(X, "#14532d", { e: "#22c55e", ei: 0.2 }); X.add(X.box(0.3, 0.06, 0.03, m), X0, 0.36, Z0 + 0.1); return m; });
  X.label("Цэнэглэгч", [cx(CHX[1]), 0.95, cz(CHX[1]) - 0.42]);
  const bd = stand(X, 6.4, 2.1, 0.8, { px: 1024 }); X.add(bd.g, 0, 0, -4.05); X.tag(bd.g, "Флотын удирдлагын самбар (KPI)");

  /* ---- харагдац ---- */
  const podR = new Int16Array(NPOD), _ry = new Float32Array(NR); let PX = 0, PZ = 0, lastBT = -1;
  function pose(R, f) { const a = R.prev, b = R.cell; PX = lerp(cx(a), cx(b), f); PZ = lerp(cz(a), cz(b), f); }
  function draw3D(f) {
    if (!sim) return; podR.fill(-1);
    sim.R.forEach((R, i) => {
      pose(R, f); const x = PX, z = PZ; if (R.prev !== R.cell) { const tg = Math.atan2(cx(R.cell) - cx(R.prev), cz(R.cell) - cz(R.prev)); let d = tg - _ry[i]; d = Math.atan2(Math.sin(d), Math.cos(d)); _ry[i] += d * 0.35; }
      put(robs, i, x, 0, z, 1, 1, 1, _ry[i]); if (R.pod >= 0) podR[R.pod] = i;
      put(socB, i, x - 0.2 + R.soc * 0.2, 1.22, z, Math.max(0.01, R.soc * 0.4), 1, 1); socB.setColorAt(i, R.st === "dead" ? cRed : R.soc < 0.2 ? cRed : R.soc < cfg.thr / 100 + 0.1 ? cAmb : cGrn);
    });
    for (let i = sim.R.length; i < NR; i++) { hide(robs, i); hide(socB, i); }
    sim.pods.forEach((p, i) => { const k = podR[i]; if (k >= 0) { const R = sim.R[k]; pose(R, f); put(pods, i, PX, 0.06 * R.lift + 0.02, PZ); } else if (!p.out) put(pods, i, cx(p.home), 0, cz(p.home)); else hide(pods, i); });
    robs.instanceMatrix.needsUpdate = socB.instanceMatrix.needsUpdate = pods.instanceMatrix.needsUpdate = true; if (socB.instanceColor) socB.instanceColor.needsUpdate = true;
    for (let i = 0; i < 24; i++) { const m = sim.marks[i]; if (!m) { hide(rings, i); continue; } const age = (sim.t - m.t) / 120; if (age > 1) { hide(rings, i); continue; } const s = 1 + age * 0.8; put(rings, i, cx(m.c), 0.05, cz(m.c), s, 1, s); rings.setColorAt(i, m.k === 2 ? cPur : cRed); }
    rings.instanceMatrix.needsUpdate = true; if (rings.instanceColor) rings.instanceColor.needsUpdate = true;
    chLed.forEach((m, k) => { const on = sim.ch[k].rob >= 0 && sim.R[sim.ch[k].rob]?.st === "chg"; m.emissiveIntensity = on ? 0.9 + 0.6 * Math.sin(performance.now() / 200) : 0.15; });
  }
  function drawFloor(f) {
    if (!sim) return; const v = P.view; let wmax = 1; if (v === "wait") for (let c = 0; c < NCELL; c++) wmax = Math.max(wmax, sim.wmap[c]);
    for (let c = 0; c < NCELL; c++) tiles.setColorAt(c, v === "wait" && CT[c] === 0 ? heat(Math.log1p(sim.wmap[c]) / Math.log1p(wmax)) : cTile[CT[c]]);
    if (v === "res") sim.R.forEach((R, i) => { const L0 = Math.min(12, R.path.length); for (let k = 0; k < L0; k++) { _c.copy(cTile[CT[R.path[k]]]).lerp(cR[i], 0.85 - k / 14); tiles.setColorAt(R.path[k], _c); } if (sim.park[R.cell] === R.id && CT[R.cell] === 0) { _c.copy(cTile[0]).lerp(cR[i], 0.5); tiles.setColorAt(R.cell, _c); } });
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
    // замууд (LineSegments, роботын өнгөөр)
    let n = 0; const y = 0.06;
    sim.R.forEach((R, i) => { if (!R.path.length) return; pose(R, f); let ax = PX, az = PZ; const c = sel === i ? cTile[2] : cR[i];
      for (let k = 0; k < R.path.length && k < SEGS; k++) { const bx = cx(R.path[k]), bz = cz(R.path[k]); if (bx === ax && bz === az) continue; const o = n * 6; lpos[o] = ax; lpos[o + 1] = y; lpos[o + 2] = az; lpos[o + 3] = bx; lpos[o + 4] = y; lpos[o + 5] = bz; lcol[o] = lcol[o + 3] = c.r; lcol[o + 1] = lcol[o + 4] = c.g; lcol[o + 2] = lcol[o + 5] = c.b; n++; ax = bx; az = bz; if (n >= NR * SEGS) break; } });
    lg.attributes.position.needsUpdate = lg.attributes.color.needsUpdate = true; lg.setDrawRange(0, n * 2);
  }
  const kpi = (S) => { const h = Math.max(1, S.t) / 3600; return { thr: S.done / h, cyc: S.done ? S.cyc / S.done : NaN, util: S.busy / Math.max(1, S.t * S.R.length), wpr: S.waits / Math.max(1, S.R.length) / h }; };
  function drawBoard(force) {
    if (!sim || (sim.t === lastBT && !force)) return; lastBT = sim.t; const S = sim, k = kpi(S), hh =(t) => `${String((t / 3600) | 0).padStart(2, "0")}:${String(((t / 60) | 0) % 60).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
    bd.scr.set((c, W, H) => {
      txt(c, "ФЛОТЫН УДИРДЛАГА", 26, 34, { f: F(30, 800), c: "#93c5fd" }); txt(c, `${hh(S.t)} · ${PLN[cfg.plan]} · ${RULEN[cfg.rule]}`, W - 26, 34, { f: F(23, 700), c: "#e2e8f0", a: "right" });
      const L1 = [["Гарц", `${nf(k.thr, 0)} захиалга/ц`, "#86efac"], ["Гүйцэтгэсэн / хүлээгдэж буй", `${S.done} / ${S.pend.length}`, "#e2e8f0"], ["Дундаж мөчлөг", `${nf(k.cyc, 0)} с`, "#e2e8f0"], ["Роботын ачаалал", `${nf(k.util * 100, 0)} %`, "#fde68a"], ["Хүлээлт (алхам)", grp(S.waits), "#fbbf24"], ["Зөрчил / түгжрэл", `${S.conf} / ${S.dl}`, S.conf || S.dl ? "#fca5a5" : "#86efac"]];
      L1.forEach(([a, b, cc], i) => { const x = 26 + (i % 2) * 500, y = 84 + ((i / 2) | 0) * 42; txt(c, a, x, y, { f: F(23, 600), c: "#94a3b8" }); txt(c, b, x + 470, y, { f: F(25, 800), c: cc, a: "right" }); });
      const bw = (W - 52) / S.R.length; S.R.forEach((R, i) => { const x = 26 + i * bw, h = 44; c.fillStyle = "#1e293b"; c.fillRect(x + 4, H - 14 - h, bw - 8, h); c.fillStyle = R.st === "dead" ? "#7f1d1d" : R.st === "chg" ? "#38bdf8" : R.soc < 0.2 ? "#ef4444" : R.soc < cfg.thr / 100 + 0.1 ? "#f59e0b" : "#22c55e"; c.fillRect(x + 4, H - 14 - h * R.soc, bw - 8, h * R.soc); txt(c, `${i + 1}·${nf(R.soc * 100, 0)}`, x + bw / 2, H - 14 - h - 14, { f: F(18, 800), c: RC[i], a: "center" }); });
      txt(c, "Робот·батарей (SOC, %), цэнхэр — цэнэглэж байна:", 26, 216, { f: F(20, 700), c: "#94a3b8" });
    });
    sim.st.forEach((s, k) => { const L2 = [`Станц ${k + 1}${s.on ? "" : " (хаалттай)"}`, `Дараалал ${s.q.filter((v) => v >= 0).length}/3 · ${s.served} захиалга`], key = L2.join("|"); if (stScr[k]._s !== key) { stScr[k]._s = key; stScr[k].set(L2); } });
  }
  function setChart() {
    const cv = P.cv;
    if (cv === "soc") { X.chartCfg({ x: "Робот", y: "Батарейн цэнэг (SOC), %", type: "line", series: [{ n: "SOC" }], lines: [{ y: +P.thr, n: "Цэнэглэх босго", c: "#f59e0b" }], xr: null, yr: [0, 100] }); X.bars(sim ? sim.R.map((R, i) => [String(i + 1), +nf(R.soc * 100, 1), RC[i]]) : []); return; }
    X.bars(null);
    if (cv === "sweep") {
      X.chartCfg({ x: "Роботын тоо", y: "Гарц, захиалга/ц", type: "both", series: [{ n: "Гарц (симуляц)", c: "#2563eb" }, { n: "Ирэх урсгал λ", c: "#94a3b8" }], lines: [], xr: [3, 13], yr: null });
      X.plotSet(0, sweepRes.map((s) => [s.n, +nf(s.thr, 1)])); X.plotSet(1, sweepRes.length ? [[3, +P.lam], [13, +P.lam]] : []);
    } else {
      X.chartCfg({ x: "Хугацаа, мин", y: "Гарц, захиалга/ц (10 мин гулсах)", type: "line", series: [{ n: "Гарц", c: "#16a34a" }, { n: "Ирэх урсгал λ", c: "#94a3b8" }], lines: [], xr: null, yr: null });
      const T0 = sim ? sim.thr : [], pts = []; for (let i = 1; i < T0.length; i++) { const j = Math.max(0, i - 10), dtt = T0[i][0] - T0[j][0]; if (dtt > 0) pts.push([+(T0[i][0] / 60).toFixed(1), +((T0[i][1] - T0[j][1]) / dtt * 3600).toFixed(1)]); }
      X.plotSet(0, pts); X.plotSet(1, pts.length ? [[pts[0][0], +P.lam], [pts[pts.length - 1][0], +P.lam]] : []);
    }
  }
  function rebuild(c0) { cfg = c0 || mkCfg(); cfg0 = Object.assign({}, cfg); hist = []; sim = amr(cfg); run = false; acc = 0; ff = null; sel = -1; _ry.fill(0); X.act("run", { n: "Симуляц эхлүүлэх", on: false, icon: "play" }); draw3D(0); drawFloor(0); drawBoard(true); setChart(); }
  function record() {
    const k = kpi(sim); ruleRuns[cfg.rule + "|" + cfg.plan] = { t: sim.t, ...k };
    X.row([RULEN[cfg.rule], PLN[cfg.plan], cfg.n, +nf(sim.t / 60, 1), +nf(k.thr, 1), +nf(k.cyc, 0), +nf(k.util * 100, 1), `${grp(sim.waits)} / ${sim.conf} / ${sim.dl}`]);
    if (cfg.plan === "ca" && sim.t >= 600) X.step(1); if (cfg.plan === "naive" && sim.t >= 300) X.step(2);
    const a = ruleRuns["near|ca"], b = ruleRuns["hung|ca"]; if (a && b && a.t >= 600 && b.t >= 600) X.step(3);
  }
  function analyze() {
    const S = sim, top = []; for (let c = 0; c < NCELL; c++) if (S.wmap[c] > 0) top.push([c, S.wmap[c]]); top.sort((a, b) => b[1] - a[1]);
    const where = (c) => { const x = c % GW, y = (c / GW) | 0; for (let k = 0; k < 3; k++) if (y >= 9 && Math.abs(x - STX[k] - 1) <= 2) return `станц ${k + 1}-ийн орц/гарц`; for (let k = 0; k < 3; k++) if (y <= 2 && Math.abs(x - CHX[k]) <= 1) return `цэнэглэгч ${k + 1}`; return AISX.includes(x) && AISY.includes(y) ? "уулзвар" : "эгнээ"; };
    X.setParam("view", "wait"); drawFloor(acc); X.step(5);
    const k = kpi(S), s5 = top.slice(0, 5).map(([c, w]) => `(${c % GW}, ${(c / GW) | 0}) ${where(c)} — ${nf(w, 0)}`).join("; ");
    X.result(`<b>Зөрчлийн шинжилгээ (${nf(S.t / 60, 0)} мин):</b> ${S.plans} төлөвлөлт, амжилтгүй ${S.fails}, хүлээлт ${grp(S.waits)} алхам (${nf(k.wpr, 0)}/робот·ц), зөрчил ${S.conf}${cfg.plan === "ca" ? " (захиалгатай A* — 0 байх ёстой)" : " — захиалгагүй тул роботууд мөргөлдөнө"}, түгжрэл (≥ 40 оролдлого) ${S.dl}, батарей дууссан ${S.dead} удаа (техникч 5 минутад сольж, робот тэр хооронд замыг хаана). Хамгийн их хүлээлттэй нүд: ${s5 || "алга"}. Станцын орцыг тусгаарлах, нэг чигийн урсгал, цэнэглэгчийг тархаах, станцад тэнцүү хуваарилах нь түгжрэлийг бууруулна.`);
  }

  const I = {
    title: "Агуулахын AMR робот: цаг–орон зайн захиалгат A*, даалгавар хуваарилалт, цэнэглэлт, түгжрэлийн шинжилгээ",
    goal: "Тавиур зөөгч <b>AMR</b> роботуудын (goods-to-person) агуулахад захиалгыг роботод <b>хамгийн ойрын</b> ба <b>Унгарын</b> аргаар хуваарилж, торон зам дээрх зөрчлийг <b>цаг–орон зайн захиалгат A*</b>-аар (Cooperative A*) шийдэх; роботын тоо, цэнэглэх босго, станцын тооноос <b>гарц</b>, мөчлөгийн хугацаа, ачаалал, хүлээлт хэрхэн хамаарахыг тогтоох; захиалгагүй төлөвлөлттэй харьцуулж <b>зөрчил ба түгжрэл</b> гарсан цэгийг шинжлэх.",
    kit: [`21 × 12 торон шал (1.2 м нүд), ${NPOD} зөөврийн тавиур`, "4–12 AMR робот (өргөгчтэй, лидар, Li-ion батарей)", "3 түүвэрлэх станц (3 байрын дараалалтай)", "3 цэнэглэгч (600 Вт, CC–CV)", "Флотын удирдлагын програм (WMS/WCS)"],
    theory: "<p><b>Цаг–орон зайн A*</b> (Silver, 2005 — Cooperative A*): төлөв = (нүд, t); алхам бүрт 4 хөрш эсвэл хүлээх. Робот замаа төлөвлөхдөө өмнөхүүдийн <b>захиалгын хүснэгт</b> (t, нүд)-ийг тойрно: оройн зөрчил (нэг нүдэнд нэг t-д хоёр робот) ба ирмэгийн зөрчил (байр солих)-ийг хориглоно. Эвристик h — саадтай торон дээрх BFS зай (тууштай), g = t.</p>" +
      "<p><b>Хуваарилалт:</b> хамгийн ойрын сул робот (шунахай) ба Унгарын арга (Кун–Мункрес, O(n³)) — сул роботууд × хүлээгдэж буй даалгаврын манхэттэн зайн нийлбэрийг хамгийн бага болгоно. Тавиурын доор зогсож буй робот тэр тавиурыг шууд авна; нэг тавиурын олон захиалгыг нэг аялалд нэгтгэнэ.</p>" +
      "<p><b>Түгжрэлээс сэргийлэх:</b> станц ба цэнэглэгчийг замын сүлжээнээс гадуур тусгай эгнээнд (FIFO, 3 байр) байрлуулсан; станцын өмнөх мөрийг тавиургүй буфер болгосон — эс бөгөөс станцын орцоор л хүрэх тавиур руу буцах робот, орцонд дараалж буй роботыг хүлээж <b>тойрог хүлээлт</b> (circular wait) үүснэ; зорилтот нүдэнд ирсний дараа хэн ч дайрахгүй байхыг шалгана; зорилтот нүд завгүй бол робот дараалалд хүлээнэ; төлөвлөлт бүтэлгүйтвэл хойшлуулж (backoff) дахин оролдоно; ≥ 40 оролдлогыг түгжрэл гэж тоолно. Төлөвлөх дарааллыг алхам бүр сэлгэнэ (шударга эрэмбэ).</p>" +
      "<p><b>Батарей:</b> SOC(t+1) = SOC − P·Δt/E; P: хоосон 120 Вт, ачаатай 220, өргөх 500, зогсолт 25; цэнэг 600 Вт хүртэл 80 % (CC), дараа нь шугаман буурна (CV) — сургалтын утга. <b>Гарц</b> = захиалга/ц; Литтлийн хууль L = λ·W; роботын тоог нэмэхэд станц ба замын түгжрэлээс гарц ханана.</p>",
    safety: "AMR-ийн бүсэд хүн оруулахгүй (хашаа, гэрлийн хөшиг), станцын ажилтанд яаралтай зогсоох товч; лидарын хамгаалалтын талбар (ISO 3691-4); Li-ion батарейг гэмтэл, хэт халалтаас хамгаалж, цэнэглэгчийн орчинд гал унтраагуур; тавиурын даац ба тэнцвэр.",
    steps: ["Роботын тоо, хуваарилах дүрэм, цэнэглэх босгыг тохируулна", "Симуляцийг ажиллуулж цаг–орон зайн захиалгыг (өнгөт нүд, зам) ажиглана", "Захиалгагүй A*-тай харьцуулж зөрчлийн тоог бүртгэнэ", "Хамгийн ойрын ба Унгарын хуваарилалтыг гарц, мөчлөгөөр харьцуулна", "Роботын тоог шүүрдэж гарцын ханалтыг тогтооно", "Хүлээлтийн дулааны зургаар түгжрэлийн цэгийг шинжилж дүгнэнэ"],
    params: [
      { k: "n", n: "Роботын тоо", min: 4, max: 12, step: 1, v: 8 },
      { k: "rule", n: "Хуваарилах дүрэм", opts: [["near", "Хамгийн ойрын сул робот"], ["hung", "Унгарын арга (нийт зай хамгийн бага)"], ["fcfs", "Дарааллаар (эхний сул робот)"]], v: "near" },
      { k: "plan", n: "Замын төлөвлөлт", opts: [["ca", "Цаг–орон зайн захиалгатай A*"], ["naive", "Захиалгагүй A* (зөрчил тоолно)"]], v: "ca" },
      { k: "lam", n: "Захиалгын урсгал λ", u: "захиалга/ц", min: 60, max: 600, step: 10, v: 260 },
      { k: "tp", n: "Нэг захиалгын түүвэрлэх хугацаа", u: "с", min: 4, max: 30, step: 1, v: 9 },
      { k: "st", n: "Идэвхтэй станц", min: 1, max: 3, step: 1, v: 3 },
      { k: "cap", n: "Батарейн багтаамж", u: "Вт·ц", min: 60, max: 400, step: 10, v: 150 },
      { k: "thr", n: "Цэнэглэх босго", u: "%", min: 10, max: 60, step: 5, v: 30 },
      { k: "speed", n: "Симуляцын хурд", u: "×", min: 1, max: 40, step: 1, v: 8 },
      { k: "view", n: "Шалны өнгө", opts: [["res", "Захиалсан нүд (цаг–орон зай)"], ["wait", "Хүлээлтийн дулааны зураг"], ["plain", "Энгийн"]], v: "res" },
      { k: "cv", n: "График", opts: [["thr", "Гарц ба хугацаа"], ["sweep", "Гарц ба роботын тоо"], ["soc", "Роботын батарей"]], v: "thr" },
    ],
    actions: [{ k: "run", n: "Симуляц эхлүүлэх", pri: true, icon: "play" }, { k: "hour", n: "1 цаг шууд гүйлгэх", icon: "zap" }, { k: "sweep", n: "Роботын тоог шүүрдэх (4–12)", icon: "timer" }, { k: "ana", n: "Зөрчлийг шинжлэх", icon: "search" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ захиалгын урсгал", icon: "shuffle" }],
    chart: { x: "Хугацаа, мин", y: "Гарц, захиалга/ц", type: "line", series: [{ n: "Гарц" }] },
    cols: ["Хуваарилалт", "Төлөвлөлт", "Робот", "Хугацаа, мин", "Гарц, захиалга/ц", "Мөчлөг, с", "Ачаалал, %", "Хүлээлт / зөрчил / түгжрэл"],
    view: { pos: [0, 10.4, 10.2], target: [0, 0.4, 0.1] },
    reset() { seed = newSeed(); sweep = null; sweepRes = []; ruleRuns = {}; rebuild(); X.result(null); },
    onParam(k) {
      if (["n", "plan", "cap"].includes(k)) { rebuild(); X.step(0); return; }
      if (["rule", "lam", "tp", "thr", "st"].includes(k) && cfg) { cfg[k] = k === "rule" ? P.rule : +P[k]; histAdd(k, cfg[k]); X.step(0); }
      if (k === "view") drawFloor(acc);
      setChart();
    },
    onAction(k) {
      if (ff && ff.quiet && (k === "run" || k === "hour")) { X.note("Хамтрагчийн симуляцийг гүйцээж тооцоолж байна — түр хүлээнэ үү"); return; }
      if (k === "run") { run = !run; ff = null; X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", on: run, icon: run ? "pause" : "play" }); X.step(0); }
      else if (k === "hour") { run = false; X.act("run", { n: "Үргэлжлүүлэх", on: false, icon: "play" }); ff = { to: sim.t + 3600 }; X.note("1 цагийн симуляц тооцоолж байна…"); }
      else if (k === "sweep") { sweep = { ns: [4, 6, 8, 10, 12], i: 0, s: null }; sweepRes = []; X.setParam("cv", "sweep"); setChart(); X.note("Роботын тоог 4–12 хүртэл (30 мин тус бүр) шүүрдэж байна…"); }
      else if (k === "ana") analyze();
      else if (k === "rec") record();
      else if (k === "new") { seed = newSeed(); rebuild(); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (!sim) return;
      if (ff) { const t0 = performance.now(); while (sim.t < ff.to && performance.now() - t0 < 18) { histApply(); sim.step(); } acc = 0;
        if (sim.t >= ff.to) { const q = ff.quiet; histApply(); ff = null; if (!q) record(); setChart(); drawBoard(true); if (!q) X.note(`${nf(sim.t / 60, 0)} мин: гарц ${nf(kpi(sim).thr, 0)} захиалга/ц`); } } // quiet — load()-ын гүйлгэлт: хамтрагчийн хүснэгтэд мөр нэмэхгүй
      else if (run) { acc += dt * +P.speed; let n = 0; while (acc >= 1 && n < 60) { sim.step(); acc -= 1; n++; } if (sim.t >= 600 && cfg.plan === "ca") X.step(1); if (sim.t >= 300 && cfg.plan === "naive") X.step(2); }
      if (sweep) {
        const t0 = performance.now();
        while (sweep && performance.now() - t0 < 12) {
          if (!sweep.s) { const c = mkCfg(); c.n = sweep.ns[sweep.i]; sweep.s = amr(c); }
          const s = sweep.s; for (let j = 0; j < 40 && s.t < 1800; j++) s.step();
          if (s.t >= 1800) { const k2 = kpi(s); sweepRes.push({ n: s.R.length, thr: k2.thr, util: k2.util, wpr: k2.wpr, conf: s.conf, dl: s.dl }); sweep.i++; sweep.s = null;
            if (sweep.i >= sweep.ns.length) { sweep = null; setChart(); X.step(4); sweepRes.forEach((q) => X.row([RULEN[P.rule], PLN[P.plan], q.n, 30, +nf(q.thr, 1), "—", +nf(q.util * 100, 1), `${nf(q.wpr, 0)}/робот·ц / ${q.conf} / ${q.dl}`]));
              const best = sweepRes.reduce((a, b) => (b.thr > a.thr ? b : a)), k8 = sweepRes.find((q) => q.thr >= best.thr * 0.95) || best;
              X.result(`<b>Шүүрдэлт (λ = ${+P.lam} захиалга/ц, 30 мин):</b> ${sweepRes.map((q) => `${q.n} робот → ${nf(q.thr, 0)}/ц, ачаалал ${nf(q.util * 100, 0)} %`).join("; ")}. Хамгийн их гарцын 95 %-д <b>${k8.n} робот</b> хүрэлцэнэ; цааш нэмэхэд станцын хүчин чадал (${+P.st} × 3600/${+P.tp} ≈ ${nf(+P.st * 3600 / +P.tp, 0)}/ц) ба түгжрэл хязгаарлана.`); } }
        }
      }
      const f = ff ? 1 : clamp(acc, 0, 1); draw3D(f); if (g6(dt)) drawFloor(f); if (g2(dt)) { drawBoard(); if ((run || ff) && P.cv !== "sweep") setChart(); }
    },
    read() {
      if (!sim) return []; const k = kpi(sim), S = sim, chg = S.R.filter((R) => R.st === "chg").length;
      return [["Хугацаа", nf(S.t / 60, 1), "мин"], ["Гарц", nf(k.thr, 0), "захиалга/ц"], ["Гүйцэтгэсэн / хүлээгдэж буй", `${S.done} / ${S.pend.length}`], ["Дундаж мөчлөг", nf(k.cyc, 0), "с"], ["Роботын ачаалал", nf(k.util * 100, 1), "%"],
        ["Станцын ачаалал", S.st.filter((s) => s.on).map((s) => nf(s.busy / Math.max(1, S.t) * 100, 0)).join(" / "), "%"], ["Хүлээлт (алхам)", grp(S.waits)], ["Зөрчил / түгжрэл", `${S.conf} / ${S.dl}`], ["Цэнэглэж буй / нийт цэнэглэлт", `${chg} / ${S.nch}`], ["Хамгийн бага SOC", nf(S.minSoc * 100, 0), "%"], ...(S.dead ? [["Батарей дууссан (5 мин сэлгэлт)", String(S.dead)]] : [])];
    },
    busy: () => run || !!ff,
    snap: () => ({ seed, t: sim ? sim.t : 0, run, cfg0, hist }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed, tT = clamp(Math.floor(+s.t || 0), 0, 172800); // ≤ 48 ц — эвдэрсэн snap-аас төгсгөлгүй тооцоолохоос сэргийлнэ
      // хамтрагчийн эхний cfg ба өөрчлөлтийн түүх (шалгаж авна); хуучин snap-д байхгүй бол одоогийн параметрээр
      let c0 = null, h = [];
      if (s.cfg0 && typeof s.cfg0 === "object") {
        const q = s.cfg0, rule = HK.rule(q.rule);
        c0 = { seed: ns, n: clamp(+q.n | 0, 4, 12), rule: rule || "near", plan: q.plan === "naive" ? "naive" : "ca", st: HK.st(q.st), cap: clamp(+q.cap || 150, 60, 400), thr: HK.thr(q.thr), lam: HK.lam(q.lam), tp: HK.tp(q.tp) };
        if (Array.isArray(s.hist)) for (const e of s.hist.slice(0, HMAX)) { if (!Array.isArray(e) || !Object.prototype.hasOwnProperty.call(HK, e[1])) continue; const t = Math.floor(+e[0]), v = HK[e[1]](e[2]); if (!(t >= 0) || t > tT || v == null) continue; h.push([t, e[1], v]); }
        h.sort((a, b) => a[0] - b[0]);
      }
      const same = c0 && cfg0 && sim && JSON.stringify(c0) === JSON.stringify(cfg0) && JSON.stringify(h.filter((e) => e[0] < sim.t)) === JSON.stringify(hist.filter((e) => e[0] < sim.t));
      if (ns !== seed || !sim || sim.t > tT || (c0 && !same)) { seed = ns; rebuild(c0 ? Object.assign({}, c0) : null); }
      if (c0) hist = h.map((e) => e.slice());
      ff = tT > sim.t ? { to: tT, quiet: true, h: c0 ? hist : null, hi: 0 } : null;
      if (ff && ff.h) while (ff.hi < ff.h.length && ff.h[ff.hi][0] < sim.t) ff.hi++; // аль хэдийн тооцсон хэсгийн өөрчлөлтийг алгасна
      if (!ff && c0) for (const e of hist) if (e[0] <= sim.t) cfg[e[1]] = e[2];
      run = !!s.run; X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", on: run, icon: run ? "pause" : "play" });
    },
    dispose() { ptr.off(); },
  };
  return I;
};

/* ======================= dc — кросс-док: хаалганы хуваарилалт, конвейер ба давалгаа, чиргүүлийн ачилт, тэнхлэгийн ачаалал ======================= */
// Чиргүүл ба чирэгч — сургалтын утга (EU 96/53/EC-тэй ойролцоо): дотор 13.6 × 2.48 × 2.7 м; шкворень урд ханаас 1.2 м, гурвал тэнхлэгийн төв 8.9 м;
// чиргүүлийн өөрийн жин 6.8 т (хүндийн төв 6.0 м); чирэгч: тэнхлэг хоорондын зай 3.7 м, тавдугаар дугуй хөтлөх тэнхлэгээс 0.55 м урагш, өөрийн жин 5.2 / 2.6 т.
const TL = 13.6, TWD = 2.48, THT = 2.7, XK = 1.2, XA = 8.9, TT0 = 6.8, XT0 = 6.0, WB = 3.7, E5 = 0.55, ST0 = 5.2, DR0 = 2.6, LIM = { st: 7.5, dr: 11.5, tri: 24, gcw: 40 };
const KT0 = TT0 * (XA - XT0) / (XA - XK), F5 = E5 / WB, KPX = Math.min((LIM.dr - DR0) / (1 - F5), (LIM.st - ST0) / F5) - KT0;
const PALT = { eur: { n: "EUR 1200 × 800", L: 1.2, W: 0.8, nx: 11, ny: 3, ldm: 0.4 }, ind: { n: "Үйлдвэрийн 1200 × 1000", L: 1.0, W: 1.2, nx: 13, ny: 2, ldm: 0.5 } };
// тэнхлэгийн ачаалал (т) — моментын тэнцвэр: чиргүүл (шкворень ↔ гурвал), дараа нь чирэгч (жолооны ↔ хөтлөх); W — ачаа, т; xg — ачааны хүндийн төв урд ханаас, м
function axles(W, xg) { const K = KT0 + (W > 0 ? W * (XA - xg) / (XA - XK) : 0); return { K, st: ST0 + K * F5, dr: DR0 + K * (1 - F5), tri: TT0 + W - K, gcw: ST0 + DR0 + TT0 + W }; }
// ачааны хүндийн төвийн зөвшөөрөх муж [lo, hi], м (lo > hi бол ачаа хэт их)
function cgWin(W) { if (W <= 1e-6) return [0, TL]; const kpMin = TT0 + W - KT0 - LIM.tri; return [XA - KPX * (XA - XK) / W, XA - kpMin * (XA - XK) / W]; }
// ачааны хуваарилалтын диаграм: хүндийн төвийн байрлал бүрт зөвшөөрөгдөх дээд ачаа, т
function wMax(x) {
  let w = LIM.gcw - ST0 - DR0 - TT0;
  if (x < XA) w = Math.min(w, KPX * (XA - XK) / (XA - x));
  if (x > XK) w = Math.min(w, (LIM.tri - TT0 + KT0) * (XA - XK) / (x - XK));
  if (x > XA) w = Math.min(w, KT0 * (XA - XK) / (x - XA)); // шкворень хөнгөрч чирэгчийн хөтлөх тэнхлэг өргөгдөхөөс сэргийлнэ
  return Math.max(0, w);
}
const DLET = ["A", "B", "C", "D", "E", "F"], DCOL = ["#ef4444", "#3b82f6", "#22c55e", "#f59e0b", "#a855f7", "#06b6d4"];
const DIN = (p, q) => Math.abs(p - q) * 4.5 + 24; // ирэх хаалга p → гарах хаалга q, м (I хэлбэрийн кросс-док: хөндлөн 24 м, хаалганы алхам 4.5 м)
const EDR = 24 + 4.5 * 35 / 18, VF = 2.2, THD = 40, CPP = 48, CLN = 0.6; // санамсаргүйн дундаж зай; ачигч м/с; ачих-буулгах с; хайрцаг/палет; хайрцагны урт м
const CENTER = [2, 3, 1, 4, 0, 5];
function genDC(seed) {
  const r = rng(seed), U = [], V = [], Q = []; let tot = 0;
  for (let i = 0; i < 6; i++) U.push(0.35 + 1.65 * Math.pow(r(), 1.4));
  for (let j = 0; j < 6; j++) V.push(0.5 + r());
  for (let i = 0; i < 6; i++) { Q.push([]); for (let j = 0; j < 6; j++) { const f = r() < 0.18 ? 0 : U[i] * V[j] * (0.4 + 1.2 * r()); Q[i].push(f); tot += f; } }
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) Q[i][j] = Math.round(Q[i][j] * 168 / tot);
  for (let j = 0; j < 6; j++) {
    let s = 0; for (let i = 0; i < 6; i++) s += Q[i][j];
    if (s > 38) { const k = 38 / s; s = 0; for (let i = 0; i < 6; i++) { Q[i][j] = Math.floor(Q[i][j] * k); s += Q[i][j]; } }
    if (s < 12) { let bi = 0; for (let i = 1; i < 6; i++) if (U[i] > U[bi]) bi = i; Q[bi][j] += 12 - s; }
  }
  const wf = U.map(() => 0.65 + 0.8 * r()), pals = [];
  for (let j = 0; j < 6; j++) {
    const Lp = [];
    for (let i = 0; i < 6; i++) for (let k = 0; k < Q[i][j]; k++) { const h = Math.round((0.9 + 0.85 * r()) * 20) / 20; Lp.push({ o: i, w: clamp(Math.round((120 + 700 * Math.pow(r(), 1.25)) * wf[i] / 10) * 10, 80, 1000), h, st: h <= 1.3 && r() > 0.2 }); }
    pals.push(Lp);
  }
  return { F: Q, pals, a: shuffle([0, 1, 2, 3, 4, 5], r), b: shuffle([0, 1, 2, 3, 4, 5], r) };
}
const dcCost = (Q, a, b) => { let c = 0; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) c += Q[i][j] * DIN(a[i], b[j]); return c; };
const dcHrs = (Q, a, b) => { let s = 0; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) s += Q[i][j] * (2 * DIN(a[i], b[j]) / VF + THD); return s / 3600; };
function asgGreedy(Q) {
  const out = [0, 1, 2, 3, 4, 5].map((i) => Q[i].reduce((s, v) => s + v, 0)), inn = [0, 1, 2, 3, 4, 5].map((j) => Q.reduce((s, row) => s + row[j], 0)), a = [], b = [];
  [0, 1, 2, 3, 4, 5].sort((x, y) => out[y] - out[x]).forEach((i, k) => { a[i] = CENTER[k]; });
  [0, 1, 2, 3, 4, 5].sort((x, y) => inn[y] - inn[x]).forEach((j, k) => { b[j] = CENTER[k]; });
  return { a, b };
}
function asgSwap(Q, a0, b0) {
  const a = a0.slice(), b = b0.slice(); let c = dcCost(Q, a, b), it = 0;
  for (;;) {
    let best = c, bv = null, bp = 0, bq = 0;
    for (const v of [a, b]) for (let p = 0; p < 6; p++) for (let q = p + 1; q < 6; q++) { let t = v[p]; v[p] = v[q]; v[q] = t; const cc = dcCost(Q, a, b); if (cc < best - 1e-9) { best = cc; bv = v; bp = p; bq = q; } t = v[p]; v[p] = v[q]; v[q] = t; }
    if (!bv) break; const t = bv[bp]; bv[bp] = bv[bq]; bv[bq] = t; c = best; it++;
  }
  return { a, b, it };
}
// бүх 6! ирэх хаалганы сэлгэмэл (Хипийн алгоритм) × гарах хаалгыг Унгарын аргаар — яг оновчтой шийд
function asgOpt(Q) {
  const p = [0, 1, 2, 3, 4, 5], c = new Array(6).fill(0), C = [0, 1, 2, 3, 4, 5].map(() => new Array(6).fill(0)); let best = Infinity, bA = null, bB = null, n = 0;
  const ev = () => {
    for (let j = 0; j < 6; j++) for (let q = 0; q < 6; q++) { let s = 0; for (let i = 0; i < 6; i++) s += Q[i][j] * DIN(p[i], q); C[j][q] = s; }
    const asg = hungarian(C, 6, 6); let z = 0; for (let j = 0; j < 6; j++) z += C[j][asg[j]]; n++;
    if (z < best - 1e-9) { best = z; bA = p.slice(); bB = Array.from(asg); }
  };
  ev(); let i = 1;
  while (i < 6) { if (c[i] < i) { const k = i % 2 ? c[i] : 0, t = p[k]; p[k] = p[i]; p[i] = t; ev(); c[i]++; i = 1; } else { c[i] = 0; i++; } }
  return { a: bA, b: bB, n };
}
// давалгаа: ангилах конвейерийн шингэн (fluid) загвар — хайрцаг давалгааны цонхонд жигд ирнэ, машин сүүлийн хайрцаг ангилагдахад хөдөлнө
function dcWaves(Q, P, wv) {
  const C = 3600 * +P.v / (CLN + +P.gap), W = clamp(+P.waves | 0, 1, 6), dur = +P.win / W, cart = [], L = new Float64Array(W), rho = [], fin = [];
  for (let j = 0; j < 6; j++) { let s = 0; for (let i = 0; i < 6; i++) s += Q[i][j]; cart.push(s * CPP * +P.mix / 100); L[wv[j] % W] += cart[j]; }
  let free = 0, d2d = 0, tot = 0, late = 0, nl = 0, rmax = 0;
  for (let w = 0; w < W; w++) {
    const t0 = w * dur, t1 = t0 + dur, s = Math.max(t0, free), f = L[w] > 0 ? Math.max(t1, s + L[w] / C) : t1;
    if (L[w] > 0) free = f; const rr2 = L[w] / (C * dur); rho.push(rr2); fin.push(f); rmax = Math.max(rmax, rr2);
    if (f - t1 > 1e-6) { nl++; late = Math.max(late, f - t1); } d2d += L[w] * (f - (t0 + dur / 2)); tot += L[w];
  }
  return { C, W, dur, L, rho, fin, late, nl, d2d: tot ? d2d / tot : 0, cart, tot, rmax };
}
function waveLPT(cart, W) { const L = new Float64Array(W), wv = []; [0, 1, 2, 3, 4, 5].sort((x, y) => cart[y] - cart[x]).forEach((j) => { let k = 0; for (let w = 1; w < W; w++) if (L[w] < L[k]) k = w; wv[j] = k; L[k] += cart[j]; }); return wv; }
const isPerm = (v) => Array.isArray(v) && v.length === 6 && new Set(v.map((x) => x | 0)).size === 6 && v.every((x) => Number.isInteger(+x) && x >= 0 && x < 6);

M.dc = (X) => {
  const P = X.p, S1 = 0.26, S2 = 0.455, XC = -4.1, DY = 0.3, ZI = -3.12, ZO = 3.12, BW = 7.8, BD = ZO - ZI, DX = (p) => XC + (p - 2.5) * 4.5 * S1;
  const XF = 6.75, TZ = -0.85, TY = 0.52, HW = TWD / 2 * S2, NPM = 40, NCM = 33, NFK = isLow() ? 4 : 6, NCT = isLow() ? 28 : 44, AX = 3.0, AZ = 0.45, SY = DY + 0.62, PER = 4 * AX + 4 * AZ;
  const ux = (u) => XF - u * S2, vz = (v) => TZ + v * S2, AZB = TZ + HW + 0.32;
  const METH = { rand: "Санамсаргүй", greedy: "Шунахай (төвөөс гадагш)", swap: "2-солилт (орон нутгийн хайлт)", opt: "Оновчтой (бүрэн хайлт + Унгар)" };
  const HEUR = { cg: "Моментын тэнцвэр", front: "Хүндийг урдаас" };
  const ptr = ptrTrack(X), g8 = gate(8);
  let seed = 1, G = null, meth = "rand", tr = 0, sel = -1, LD = [], best = {}, wv = [0, 1, 2, 3, 4, 5], wvM = "naive", rA = rng(1), animR = rng(2), K = null, dirtyD = true, dirtyT = true, nManual = 0, phase = 0, LX = 0, LZ = 0, LR = 0;
  const gb = new Int16Array(NCM).fill(-1), gt = new Int16Array(NCM).fill(-1);
  const cDest = DCOL.map((h) => X.col(h)), heatW = pal(X, ["#dbeafe", "#60a5fa", "#f59e0b", "#dc2626"]), heatD = pal(X, ["#22c55e", "#facc15", "#ef4444"]);
  const cSel = X.col("#22d3ee"), cTile = X.col("#cbd5e1"), cTileS = X.col("#38bdf8"), cOk = X.col("#16a34a"), cWarn = X.col("#f59e0b"), cBad = X.col("#dc2626"), cInD = X.col("#1e3a8a"), cTrIn = X.col("#e5e7eb");
  const pt = () => PALT[P.pal] || PALT.eur, ncell = () => pt().nx * pt().ny, cellU = (c) => (((c / pt().ny) | 0) + 0.5) * pt().L, cellV = (c) => ((c % pt().ny) - (pt().ny - 1) / 2) * pt().W;

  /* ---- кросс-док (1:38): тавцан, шалны зураг, хаалга, машин, ангилах конвейер, ачигч, урсгалын тууз ---- */
  X.add(X.box(BW, DY, BD + 0.1, "#94a3b8", { r: 0.85 }), XC, 0, 0);
  const [fcv, fctx] = canvas(1024, 820), ftex = ctex(fcv);
  const fpl = new T.Mesh(new T.PlaneGeometry(BW, BD), new T.MeshStandardMaterial({ map: ftex, roughness: 0.85 })); fpl.rotation.x = -Math.PI / 2; fpl.position.set(XC, DY + 0.003, 0); fpl.receiveShadow = true; X.g.add(fpl);
  const doors = imesh(X, mergeG([boxG(0.06, 0.9, 0.08, -0.42, 0, 0), boxG(0.06, 0.9, 0.08, 0.42, 0, 0), boxG(0.9, 0.08, 0.08, 0, 0.9, 0), boxG(0.78, 0.02, 0.22, 0, 0, 0)]), own(X, "#ffffff", { r: 0.5, m: 0.3 }), 12);
  const trB = imesh(X, boxG(0.66, 0.6, 1.5, 0, 0.2, 0.8), own(X, "#ffffff", { r: 0.5 }), 12);
  const trC = imesh(X, mergeG([boxG(0.62, 0.6, 0.42, 0, 0.14, 1.83), ...[0.35, 1.25, 1.85].flatMap((z) => [-0.3, 0.3].map((x) => { const g = new T.CylinderGeometry(0.1, 0.1, 0.07, 10); g.rotateZ(Math.PI / 2); g.translate(x, 0.1, z); return g; }))]), X.mat("#334155", { r: 0.5 }), 12);
  trB.castShadow = trC.castShadow = true;
  const ring = new T.Mesh(new T.RingGeometry(0.62, 0.74, 40), new T.MeshBasicMaterial({ color: X.col("#22d3ee"), toneMapped: false, transparent: true, opacity: 0.9 })); ring.rotation.x = -Math.PI / 2; X.g.add(ring);
  // ангилах конвейер (дээгүүр, y ≈ 1 м): тойрог, тулгуур, ирэх/гарах налуу шугам
  const belts = X.add(new T.Mesh(mergeG([boxG(2 * AX + 0.14, 0.05, 0.14, XC, SY - 0.05, -AZ), boxG(2 * AX + 0.14, 0.05, 0.14, XC, SY - 0.05, AZ), boxG(0.14, 0.05, 2 * AZ, XC - AX, SY - 0.05, 0), boxG(0.14, 0.05, 2 * AZ, XC + AX, SY - 0.05, 0)]), X.mat("#334155", { r: 0.4, m: 0.3 })), 0, 0, 0);
  X.tag(belts, "Ангилах конвейер — хайрцгийг чиглэлээр нь гарах хаалга руу ангилна; C = 3600·v/(l + g)", () => { if (K) X.note(`Хүчин чадал C = 3600·${nf(+P.v, 1)}/(${CLN} + ${nf(+P.gap, 2)}) = ${grp(K.wv.C)} хайрцаг/ц; хамгийн их ρ = ${nf(K.wv.rmax * 100, 0)} %`); });
  X.add(new T.Mesh(mergeG([-AX, -AX / 3, AX / 3, AX].flatMap((x) => [-AZ, AZ].map((z) => cylG(0.025, SY - DY - 0.05, XC + x, DY, z, 8)))), X.mat("#64748b", { m: 0.5 })), 0, 0, 0);
  {
    const gs = [], dy = SY - 0.05 - (DY + 0.36), dz = 1.3 - AZ - 0.07, Lc = Math.hypot(dy, dz), th = Math.atan2(dy, dz);
    for (let q = 0; q < 6; q++) { const g = new T.BoxGeometry(0.16, 0.02, Lc); g.rotateX(th); g.translate(DX(q), DY + 0.36 + dy / 2, AZ + 0.07 + dz / 2); gs.push(g); }
    for (let p = 0; p < 6; p++) { const g = new T.BoxGeometry(0.16, 0.02, Lc); g.rotateX(-th); g.translate(DX(p), DY + 0.36 + dy / 2, -(AZ + 0.07 + dz / 2)); gs.push(g); }
    X.tag(X.add(new T.Mesh(mergeG(gs), X.mat("#94a3b8", { r: 0.35, m: 0.5 })), 0, 0, 0), "Налуу шугам: ирэх хаалганаас конвейерт оруулах, конвейерээс гарах хаалга руу буулгах");
  }
  const ct = imesh(X, boxG(0.11, 0.07, 0.09), own(X, "#ffffff", { r: 0.7 }), NCT); for (let k = 0; k < NCT; k++) { ct.setColorAt(k, cDest[k % 6]); hide(ct, k); }
  X.tag(ct, "Холимог палетаас задалсан хайрцаг (өнгө — чиглэл)");
  const fkM = imesh(X, mergeG([boxG(0.14, 0.1, 0.2, 0, 0.03, -0.02), boxG(0.13, 0.02, 0.12, 0, 0.24, -0.05), boxG(0.02, 0.12, 0.02, -0.055, 0.12, -0.1), boxG(0.02, 0.12, 0.02, 0.055, 0.12, -0.1), boxG(0.12, 0.28, 0.02, 0, 0.02, 0.09), boxG(0.03, 0.008, 0.13, -0.035, 0.02, 0.16), boxG(0.03, 0.008, 0.13, 0.035, 0.02, 0.16)]), X.mat("#f59e0b", { r: 0.5 }), NFK);
  const fkL = imesh(X, boxG(0.12, 0.11, 0.12), own(X, "#ffffff", { r: 0.7 }), NFK); fkM.castShadow = true;
  for (let k = 0; k < NFK; k++) { fkL.setColorAt(k, cDest[k % 6]); hide(fkM, k); hide(fkL, k); }
  for (let k = 0; k < 12; k++) { doors.setColorAt(k, cInD); trB.setColorAt(k, cTrIn); hide(doors, k); hide(trB, k); hide(trC, k); }
  X.tag(fkM, `Ачигч (${VF} м/с, нэг палет ${THD} с ачиж буулгана)`);
  const fx0 = new Float32Array(NFK), fz0 = new Float32Array(NFK), fx1 = new Float32Array(NFK), fz1 = new Float32Array(NFK), ft = new Float32Array(NFK), fT = new Float32Array(NFK), fld = new Uint8Array(NFK), fj = new Uint8Array(NFK);
  const rib = imesh(X, boxG(1, 0.006, 1), own(X, "#ffffff", { op: 0.55 }), 36); for (let k = 0; k < 36; k++) { rib.setColorAt(k, cOk); hide(rib, k); }
  X.tag(rib, "Урсгалын тууз: өргөн — палет/өдөр, өнгө — зай (ногоон ойр, улаан хол)", () => { const h = ptr.hit(rib); if (!h || !G) return; const i = (h.instanceId / 6) | 0, j = h.instanceId % 6, f = G.F[i][j], d = DIN(G.a[i], G.b[j]); X.note(`Н${i + 1} (И${G.a[i] + 1}) → чиглэл ${DLET[j]} (Г${G.b[j] + 1}): ${f} палет/өдөр × ${nf(d, 1)} м = ${grp(f * d)} палет·м`); });
  X.tag(doors, "Док хаалга — товшвол оноосон нийлүүлэгч/чиглэл", () => { const h = ptr.hit(doors); if (!h || !G) return; const k = h.instanceId; if (k < 6) { const i = G.a.indexOf(k); X.note(`Ирэх хаалга И${k + 1}: нийлүүлэгч Н${i + 1}, ${G.F[i].reduce((s, v) => s + v, 0)} палет/өдөр`); } else { const j = G.b.indexOf(k - 6); X.note(`Гарах хаалга Г${k - 5}: чиглэл ${DLET[j]}, ${G.pals[j].length} палет/өдөр`); } });
  X.tag(trB, "Чиргүүл — гарах хаалганых дээр товшвол тэр чиглэлийг ачих чиргүүл болгоно", () => { const h = ptr.hit(trB) || ptr.hit(trC); if (!h || !G) return; const k = h.instanceId; if (k < 6) { X.note(`Ирсэн чиргүүл: нийлүүлэгч Н${G.a.indexOf(k) + 1} (И${k + 1})`); return; } const j = G.b.indexOf(k - 6); X.setParam("tr", DLET[j]); setTr(j); });
  X.label("Ирэх хаалга (нийлүүлэгч)", [XC - 2.6, 1.15, ZI]); X.label("Гарах хаалга (чиглэл)", [XC - 2.6, 1.15, ZO]);
  const bd1 = { scr: X.screen(4.4, 1.57, { px: 1024, bg: "#0b1220" }) }; bd1.scr.mesh.position.set(XC, DY + 2.3, ZI - 0.1); X.g.add(bd1.scr.mesh); X.tag(bd1.scr.mesh, "Кросс-докын самбар: урсгалын матриц, хаалганы хуваарилалт, үзүүлэлт");

  /* ---- чиргүүл (1:22): хажуугийн ил зүсэлт, чирэгч, тэнхлэг, палет, snap тор ---- */
  const TLs = TL * S2, XRr = XF - TLs, THs = THT * S2, X5 = ux(XK), XDR = X5 + E5 * S2, XST = XDR + WB * S2, XTR = [XA - 1.31, XA, XA + 1.31].map(ux);
  X.add(X.box(TLs, 0.06, TWD * S2 + 0.04, "#475569", { r: 0.6 }), XF - TLs / 2, TY - 0.06, TZ);
  X.add(X.box(TLs, THs, 0.025, "#cbd5e1", { r: 0.7 }), XF - TLs / 2, TY, TZ - HW - 0.0125);
  X.add(X.box(0.03, THs, TWD * S2, "#94a3b8", { r: 0.6 }), XF + 0.015, TY, TZ);
  X.add(new T.Mesh(mergeG([boxG(TLs, 0.03, 0.03, XF - TLs / 2, TY + THs, TZ + HW), boxG(TLs, 0.03, 0.03, XF - TLs / 2, TY + THs, TZ - HW), boxG(0.03, THs, 0.03, XRr, TY, TZ + HW), boxG(0.03, THs, 0.03, XRr, TY, TZ - HW), boxG(0.03, 0.03, TWD * S2, XRr, TY + THs, TZ), boxG(0.03, THs, 0.03, XF, TY, TZ + HW),
    boxG(TLs, 0.1, 0.06, XF - TLs / 2, TY - 0.16, TZ - 0.2), boxG(TLs, 0.1, 0.06, XF - TLs / 2, TY - 0.16, TZ + 0.2), boxG(0.04, TY - 0.06, 0.04, ux(2.6), 0, TZ - 0.32), boxG(0.04, TY - 0.06, 0.04, ux(2.6), 0, TZ + 0.32)]), X.mat("#64748b", { r: 0.5, m: 0.4 })), 0, 0, 0);
  const whl = imesh(X, (() => { const g = new T.CylinderGeometry(0.2275, 0.2275, 0.12, 16); g.rotateX(Math.PI / 2); return g; })(), X.mat("#111827", { r: 0.85 }), 10);
  { let k = 0; for (const x of [...XTR, XDR, XST]) for (const s of [-1, 1]) put(whl, k++, x, 0.2275, TZ + s * 0.46); }
  X.add(X.box(2.75, 0.12, 0.4, "#1f2937", { r: 0.5 }), (XST + 0.6 + 5.95) / 2, 0.3, TZ); X.add(X.cyl(0.15, 0.15, 0.03, "#0f172a", { m: 0.6 }), X5, 0.42, TZ);
  const cab = X.add(X.rbox(1.05, 1.28, 1.12, 0.06, "#1d4ed8", { r: 0.35, m: 0.2 }), XST + 0.12, 0.46, TZ); X.add(X.box(0.02, 0.38, 0.96, "#0f172a", { r: 0.1 }), XST + 0.655, 1.12, TZ);
  X.tag(cab, "Чирэгч 4×2: жолооны ба хөтлөх тэнхлэг; тавдугаар дугуй хөтлөх тэнхлэгээс 0.55 м урагш");
  const tiles = imesh(X, boxG(1, 0.01, 1), own(X, "#ffffff", { op: 0.6 }), NCM);
  for (let c = 0; c < NCM; c++) { tiles.setColorAt(c, cTile); hide(tiles, c); }
  X.tag(tiles, "Чиргүүлийн шалны байр — товшвол сонгосон палетыг энд тавина", () => { const h = ptr.hit(tiles); if (!h || !G) return; X.setParam("cell", h.instanceId + 1); drawTiles(); placeSel(h.instanceId); });
  const gridG = new T.BufferGeometry(), gridA = new Float32Array(120); gridG.setAttribute("position", new T.BufferAttribute(gridA, 3)); gridG.setDrawRange(0, 0);
  const grid = new T.LineSegments(gridG, new T.LineBasicMaterial({ color: X.col("#0f172a"), transparent: true, opacity: 0.55, toneMapped: false })); grid.frustumCulled = false; grid.renderOrder = 2; X.g.add(grid);
  const band = X.add(X.box(1, 0.008, 1, own(X, "#22c55e", { op: 0.4 })), 0, TY + 0.001, TZ); band.visible = false; X.tag(band, "Хүндийн төвийн зөвшөөрөх муж (тэнхлэгийн хязгаараас)");
  const mOk = own(X, "#16a34a", { e: "#16a34a", ei: 0.4 }), mBad = own(X, "#dc2626", { e: "#dc2626", ei: 0.5 }), cgG = new T.Group(); X.g.add(cgG);
  const cone = X.cyl(0.09, 0.0, 0.22, mOk); cone.position.y = TY + THs + 0.06; cgG.add(cone); const pole = X.cyl(0.008, 0.008, THs + 0.06, "#0f172a"); pole.position.y = TY; cgG.add(pole); cgG.position.z = TZ; cgG.visible = false;
  X.tag(cone, "Ачааны хүндийн төв (ХТ)"); const cgLb = X.label("", cone);
  const gOk = own(X, "#22c55e", { op: 0.35 }), gBad = own(X, "#ef4444", { op: 0.4 }), ghost = X.add(X.box(1, 1, 1, gOk), 0, 0, 0); ghost.visible = false; ghost.renderOrder = 3;
  const pb = imesh(X, boxG(1, 1, 1), X.mat("#a16207", { r: 0.9 }), NPM), pc = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.75 }), NPM); pc.castShadow = true;
  for (let i = 0; i < NPM; i++) { hide(pb, i); hide(pc, i); pc.setColorAt(i, cTile); }
  const palPick = () => { const h = ptr.hit(pc) || ptr.hit(pb); if (h && G) tapPal(h.instanceId); };
  X.tag(pc, "Палет (өнгө — жин: цайвар хөнгөн, улаан хүнд) — товшиж сонгоно", palPick); X.tag(pb, "Палетын тавцан — товшиж сонгоно", palPick);
  const pad = X.add(X.box(6.4, 0.012, 2.6, "#e5e7eb", { r: 0.9 }), 3.69, 0, 1.4);
  X.tag(pad, "Ачилтын бүс — сонгосон ачигдсан палетыг энд товшиж буулгана", () => { if (G && sel >= 0 && LD[tr].c[sel] >= 0 && unload(sel)) { X.note("Палетыг ачилтын бүс рүү буулгалаа"); upd(); } });
  const axB = imesh(X, boxG(0.16, 1, 0.16), own(X, "#ffffff", { r: 0.5 }), 3), axLm = imesh(X, boxG(0.3, 0.012, 0.3), own(X, "#0f172a", { op: 0.5 }), 3);
  for (let k = 0; k < 3; k++) { axB.setColorAt(k, cOk); put(axLm, k, [XST, XDR, XTR[1]][k], 0.9, AZB); }
  X.tag(axB, "Тэнхлэгийн ачаалал (Ж — жолооны, Х — хөтлөх, Г — гурвал): өндөр — хязгаарт эзлэх хувь (хар хавтан = 100 %)");
  const axLb = [XST, XDR, XTR[1]].map((x, k) => X.label("", [x, k === 0 ? 1.45 : 1.05, AZB]));
  X.label("Чиргүүл — хажуугийн ил зүсэлт (1:22)", [XRr + 0.3, TY + THs + 0.15, TZ + HW]);
  const bd2 = stand(X, 3.4, 1.2, 1.95, { px: 768 }); X.add(bd2.g, 3.6, 0, TZ - HW - 0.45); X.tag(bd2.g, "Чиргүүлийн самбар: тэнхлэгийн ачаалал, хүндийн төв, эзлэхүүн");

  /* ---- ачилтын төлөв ---- */
  const freshLD = () => (G ? G.pals.map((ps) => ({ c: new Int16Array(ps.length).fill(-1), l: new Uint8Array(ps.length), ord: [] })) : []);
  function rebuildGrid() { gb.fill(-1); gt.fill(-1); const ld = LD[tr]; if (!ld) return; for (let i = 0; i < ld.c.length; i++) { const c = ld.c[i]; if (c >= 0) (ld.l[i] ? gt : gb)[c] = i; } }
  const nextStaged = (from) => { const ld = LD[tr], n = ld.c.length; for (let k = 1; k <= n; k++) { const i = (from + k + n) % n; if (ld.c[i] < 0) return i; } return -1; };
  function canPlace(i, c) {
    const ps = G.pals[tr], ld = LD[tr], p = ps[i];
    if (c < 0 || c >= ncell()) return { why: "Ийм байр алга" };
    const cur = ld.c[i]; if (cur === c) return { ok: true, lvl: ld.l[i], same: true };
    if (cur >= 0 && !ld.l[i] && gt[cur] >= 0) return { why: "Энэ палетын дээр өөр палет байна — эхлээд дээд палетыг зөөнө" };
    const b = gb[c]; if (b < 0) return { ok: true, lvl: 0 };
    if (gt[c] >= 0) return { why: `Байр ${c + 1} дүүрэн (2 давхар)` };
    const q = ps[b];
    if (!P.stack) return { why: "Давхарлахыг зөвшөөрөөгүй («Давхарлахыг зөвшөөрөх» сонголт)" };
    if (!p.st || !q.st) return { why: `Давхарлах боломжгүй: ${!q.st ? "доод" : "дээд"} палет эмзэг эсвэл өндөр` };
    if (p.w > q.w) return { why: `Дээд палет (${p.w} кг) доод палетаас (${q.w} кг) хүнд байж болохгүй` };
    if (p.h + q.h > THT - 0.05) return { why: `Өндөр хэтэрнэ: ${nf(p.h + q.h, 2)} м > ${nf(THT - 0.05, 2)} м` };
    return { ok: true, lvl: 1 };
  }
  function place(i, c, lvl) { const ld = LD[tr]; ld.c[i] = c; ld.l[i] = lvl; ld.ord = ld.ord.filter((x) => x !== i); ld.ord.push(i); rebuildGrid(); dirtyT = true; }
  function unload(i) { const ld = LD[tr], c = ld.c[i]; if (c < 0) return true; if (!ld.l[i] && gt[c] >= 0) { X.note("Дээр нь палет байгаа тул эхлээд дээд палетыг буулгана", true); return false; } ld.c[i] = -1; ld.l[i] = 0; ld.ord = ld.ord.filter((x) => x !== i); rebuildGrid(); dirtyT = true; return true; }
  function placeSel(c) {
    if (sel < 0) sel = nextStaged(-1); if (sel < 0) { X.note("Бүх палет ачигдсан"); return; }
    const r = canPlace(sel, c); if (!r.ok) { X.note(r.why, true); upd(); return; }
    if (!r.same) { place(sel, c, r.lvl); nManual++; if (nManual >= 3) X.step(4); }
    sel = nextStaged(-1); upd();
  }
  function tapPal(i) {
    const ld = LD[tr]; if (i >= ld.c.length) return;
    if (i === sel) { sel = -1; X.note("Сонголтыг цуцаллаа"); upd(); return; }
    if (sel >= 0 && ld.c[i] >= 0 && ld.c[i] !== ld.c[sel]) { X.setParam("cell", ld.c[i] + 1); placeSel(ld.c[i]); return; }
    sel = i; const p = G.pals[tr][i];
    X.note(`Палет №${i + 1}: Н${p.o + 1}, ${p.w} кг, ${nf(p.h, 2)} м, ${p.st ? "давхарлаж болно" : "давхарлахгүй"} — ${ld.c[i] >= 0 ? "шинэ байрыг эсвэл ачилтын бүсийг товшино" : "чиргүүлийн шалны байрыг товшино"}`); upd();
  }
  function stats() {
    const p0 = pt(), ps = G.pals[tr], ld = LD[tr]; let W = 0, Mx = 0, vol = 0, n = 0, fl = 0;
    for (let i = 0; i < ps.length; i++) { const c = ld.c[i]; if (c < 0) continue; n++; const w = ps[i].w / 1000; W += w; Mx += w * cellU(c); vol += p0.L * p0.W * ps[i].h; if (!ld.l[i]) fl++; }
    const xg = W > 0 ? Mx / W : NaN, ax = axles(W, W > 0 ? xg : 0), win = cgWin(W);
    return { n, N: ps.length, W, xg, ax, win, vol: vol / (TL * TWD * THT), floor: fl * p0.L * p0.W / (TL * TWD), ldm: fl * p0.ldm, fl, ok: ax.st <= LIM.st && ax.dr <= LIM.dr && ax.tri <= LIM.tri && ax.gcw <= LIM.gcw, inWin: W > 0 && xg >= win[0] && xg <= win[1] };
  }
  // автомат ачилт: давхарлах хос → жингээр буурах → «front»: урдаас дараалан, «cg»: урдаас тасралтгүй блокт ХТ-г зорилтот мужид ойртуулах шунахай байршуулалт
  function autoLoad() {
    const p0 = pt(), ps = G.pals[tr], n = ps.length, NC = ncell(), ld = LD[tr]; ld.c.fill(-1); ld.l.fill(0); ld.ord = [];
    const used = new Uint8Array(n), units = [], need = Math.max(0, n - NC);
    if (need && P.stack) {
      const tops = [...ps.keys()].filter((i) => ps[i].st).sort((x, y) => ps[x].w - ps[y].w), bots = tops.slice().reverse(); let k = 0;
      for (const t of tops) { if (k >= need) break; if (used[t]) continue; let bb = -1; for (const b of bots) if (b !== t && !used[b] && ps[b].w >= ps[t].w && ps[b].h + ps[t].h <= THT - 0.05) bb = b; if (bb < 0) continue; used[t] = used[bb] = 1; units.push({ b: bb, t, w: ps[bb].w + ps[t].w }); k++; }
    }
    for (let i = 0; i < n; i++) if (!used[i]) units.push({ b: i, t: -1, w: ps[i].w });
    units.sort((x, y) => y.w - x.w); const fit = units.slice(0, NC), left = units.slice(NC).reduce((s, u) => s + (u.t >= 0 ? 2 : 1), 0);
    const Wt = fit.reduce((s, u) => s + u.w, 0) / 1000, [lo, hi] = cgWin(Wt), tgt = clamp((lo + hi) / 2, 0, TL); let asg = null;
    if (P.heur === "front") asg = fit.map((u, k) => k);
    else {
      const rows = Math.ceil(fit.length / p0.ny); let bestE = Infinity;
      for (let r0 = 0; r0 + rows <= p0.nx; r0++) {
        const free = []; for (let c = r0 * p0.ny; c < (r0 + rows) * p0.ny; c++) free.push(c); let M0 = 0, Mx = 0; const a = [];
        for (const u of fit) { let bi = 0, bs = Infinity; free.forEach((c, k) => { const x = cellU(c), s = Math.abs((Mx + u.w * x) / (M0 + u.w) - tgt) + 0.03 * Math.abs(x - tgt); if (s < bs - 1e-9) { bs = s; bi = k; } }); const c = free.splice(bi, 1)[0]; a.push(c); M0 += u.w; Mx += u.w * cellU(c); }
        const cg = M0 ? Mx / M0 : 0, e = cg < lo ? lo - cg : cg > hi ? cg - hi : 0; if (e < bestE - 1e-9) { bestE = e; asg = a; } if (e === 0) break;
      }
    }
    const order = fit.map((u, k) => [u, asg[k]]).sort((x, y) => x[1] - y[1]);
    for (const [u, c] of order) { ld.c[u.b] = c; ld.l[u.b] = 0; ld.ord.push(u.b); }
    for (const [u, c] of order) if (u.t >= 0) { ld.c[u.t] = c; ld.l[u.t] = 1; ld.ord.push(u.t); }
    rebuildGrid(); sel = nextStaged(-1); dirtyT = true; return left;
  }

  /* ---- зураг, самбар ---- */
  const fx = (x) => (x - (XC - BW / 2)) / BW * 1024, fz = (z) => (z - ZI) / BD * 820;
  function drawFloor() {
    const c = fctx; c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, 1024, 820);
    c.fillStyle = "#cbd5e1"; c.fillRect(fx(XC - AX), fz(-AZ - 0.1), fx(XC + AX) - fx(XC - AX), fz(AZ + 0.1) - fz(-AZ - 0.1));
    txt(c, "АНГИЛАХ КОНВЕЙЕР (дээгүүр)", fx(XC), fz(0), { f: F(22, 800), c: "#334155", a: "center" });
    for (let p = 0; p < 6; p++) { const i = G.a.indexOf(p), x = fx(DX(p)); c.fillStyle = "#dbeafe"; c.fillRect(x - 58, 6, 116, fz(-1.6) - 6); txt(c, `И${p + 1}`, x, 34, { f: F(28, 800), c: "#1e3a8a", a: "center" }); txt(c, `Н${i + 1}`, x, 70, { f: F(22, 700), c: "#475569", a: "center" }); }
    for (let q = 0; q < 6; q++) { const j = G.b.indexOf(q), x = fx(DX(q)); c.fillStyle = DCOL[j] + "33"; c.fillRect(x - 58, fz(1.6), 116, 814 - fz(1.6)); txt(c, `Г${q + 1}`, x, 786, { f: F(28, 800), c: "#0f172a", a: "center" }); txt(c, `Чиглэл ${DLET[j]}`, x, 750, { f: F(19, 800), c: DCOL[j], a: "center" }); }
    c.strokeStyle = "#f59e0b"; c.lineWidth = 4; c.setLineDash([16, 12]); c.beginPath(); c.moveTo(14, fz(-1.2)); c.lineTo(1010, fz(-1.2)); c.moveTo(14, fz(1.2)); c.lineTo(1010, fz(1.2)); c.stroke(); c.setLineDash([]);
    txt(c, "24 м", 40, fz(0), { f: F(20, 800), c: "#92400e", a: "center" });
    ftex.needsUpdate = true;
  }
  function drawDock3D() {
    for (let p = 0; p < 6; p++) { put(doors, p, DX(p), DY, ZI); doors.setColorAt(p, cInD); put(trB, p, DX(p), 0, ZI - 0.05, 1, 1, 1, Math.PI); put(trC, p, DX(p), 0, ZI - 0.05, 1, 1, 1, Math.PI); trB.setColorAt(p, cTrIn); }
    for (let q = 0; q < 6; q++) { const j = G.b.indexOf(q); put(doors, 6 + q, DX(q), DY, ZO); doors.setColorAt(6 + q, cDest[j]); put(trB, 6 + q, DX(q), 0, ZO + 0.05); put(trC, 6 + q, DX(q), 0, ZO + 0.05); trB.setColorAt(6 + q, cDest[j]); }
    [doors, trB, trC].forEach((m) => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
    let fm = 1; G.F.forEach((row) => row.forEach((v) => { fm = Math.max(fm, v); }));
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
      const k = i * 6 + j, f = G.F[i][j]; if (!f) { hide(rib, k); continue; }
      const x0 = DX(G.a[i]), z0 = ZI + 0.5, x1 = DX(G.b[j]), z1 = ZO - 0.5, dx = x1 - x0, dz = z1 - z0;
      put(rib, k, (x0 + x1) / 2, DY + 0.006 + k * 0.0004, (z0 + z1) / 2, 0.03 + 0.22 * f / fm, 1, Math.hypot(dx, dz), Math.atan2(dx, dz)); rib.setColorAt(k, heatD((DIN(G.a[i], G.b[j]) - 24) / 22.5));
    }
    rib.instanceMatrix.needsUpdate = true; rib.instanceColor.needsUpdate = true;
    ring.position.set(DX(G.b[tr]), 0.015, ZO + 1.0); drawFloor();
  }
  function drawGrid() {
    const p0 = pt(); let k = 0; const push = (x, z) => { gridA[k++] = x; gridA[k++] = TY + 0.006; gridA[k++] = z; };
    for (let r = 0; r <= p0.nx; r++) { const x = ux(r * p0.L); push(x, vz(-p0.ny * p0.W / 2)); push(x, vz(p0.ny * p0.W / 2)); }
    for (let l = 0; l <= p0.ny; l++) { const z = vz((l - p0.ny / 2) * p0.W); push(ux(0), z); push(ux(p0.nx * p0.L), z); }
    gridG.attributes.position.needsUpdate = true; gridG.setDrawRange(0, k / 3);
  }
  function drawTiles() {
    const p0 = pt(), nc = ncell(), cc = clamp((+P.cell | 0) - 1, 0, nc - 1);
    for (let c = 0; c < NCM; c++) { if (c >= nc) { hide(tiles, c); continue; } put(tiles, c, ux(cellU(c)), TY + 0.002, vz(cellV(c)), p0.L * S2 * 0.94, 1, p0.W * S2 * 0.94); tiles.setColorAt(c, c === cc ? cTileS : cTile); }
    tiles.instanceMatrix.needsUpdate = true; tiles.instanceColor.needsUpdate = true;
  }
  function drawPal() {
    const p0 = pt(), ps = G.pals[tr], ld = LD[tr], L0 = p0.L * S2, W0 = p0.W * S2, hb = 0.144 * S2; let si = 0;
    for (let i = 0; i < NPM; i++) {
      if (i >= ps.length) { hide(pb, i); hide(pc, i); continue; }
      const p = ps[i], c = ld.c[i]; let x, y, z;
      if (c >= 0) { x = ux(cellU(c)); z = vz(cellV(c)); y = TY + (ld.l[i] && gb[c] >= 0 ? ps[gb[c]].h * S2 : 0); } else { x = 0.9 + (si % 10) * 0.62; z = 0.45 + ((si / 10) | 0) * 0.6; y = 0; si++; }
      put(pb, i, x, y, z, L0 * 0.98, hb, W0 * 0.98); put(pc, i, x, y + hb, z, L0 * 0.95, Math.max(0.01, (p.h - 0.144) * S2), W0 * 0.95);
      pc.setColorAt(i, i === sel ? cSel : heatW((p.w - 80) / 920));
    }
    pb.instanceMatrix.needsUpdate = pc.instanceMatrix.needsUpdate = true; pc.instanceColor.needsUpdate = true;
  }
  function drawGhost() {
    if (sel < 0) { ghost.visible = false; return; }
    const p0 = pt(), c = clamp((+P.cell | 0) - 1, 0, ncell() - 1), r = canPlace(sel, c), p = G.pals[tr][sel];
    ghost.visible = true; ghost.material = r.ok ? gOk : gBad;
    ghost.position.set(ux(cellU(c)), TY + (r.ok && r.lvl && gb[c] >= 0 && gb[c] !== sel ? G.pals[tr][gb[c]].h * S2 : 0) + 0.004, vz(cellV(c))); ghost.scale.set(p0.L * S2, p.h * S2, p0.W * S2);
  }
  function drawLoad3D() {
    const s = stats(), A3 = [[s.ax.st, LIM.st, "Ж"], [s.ax.dr, LIM.dr, "Х"], [s.ax.tri, LIM.tri, "Г"]];
    A3.forEach(([v, lim, n], k) => { const r = v / lim; put(axB, k, [XST, XDR, XTR[1]][k], 0, AZB, 1, Math.max(0.02, Math.min(1.4, r) * 0.9), 1); axB.setColorAt(k, r > 1 ? cBad : r > 0.95 ? cWarn : cOk); setL(axLb[k], `${n}: ${nf(v, 1)} / ${lim} т`); });
    axB.instanceMatrix.needsUpdate = true; axB.instanceColor.needsUpdate = true;
    const [lo, hi] = s.win, a = clamp(lo, 0, TL), b = clamp(hi, 0, TL);
    band.visible = s.n > 0 && lo <= hi && b > a; if (band.visible) { band.scale.set((b - a) * S2, 1, TWD * S2); band.position.x = ux((a + b) / 2); }
    cgG.visible = s.n > 0; if (s.n) { cgG.position.x = ux(s.xg); cone.material = s.inWin ? mOk : mBad; setL(cgLb, `ХТ ${nf(s.xg, 2)} м`); }
    return s;
  }
  function drawDock() {
    dirtyD = false; if (!K) return; const Q = G.F, a = G.a, b = G.b; let fm = 1; Q.forEach((row) => row.forEach((v) => { fm = Math.max(fm, v); }));
    bd1.scr.set((c, W, H) => {
      txt(c, "КРОСС-ДОК · ХААЛГАНЫ ХУВААРИЛАЛТ", 20, 28, { f: F(23, 800), c: "#93c5fd" }); txt(c, METH[meth], W - 20, 28, { f: F(20, 700), c: "#fde68a", a: "right" });
      const x0 = 96, cw = 54, y0 = 70, rh = 34;
      txt(c, "Н \\ Ч", 20, y0, { f: F(19, 700), c: "#94a3b8" });
      for (let j = 0; j < 6; j++) txt(c, DLET[j], x0 + j * cw + cw / 2, y0, { f: F(20, 800), c: DCOL[j], a: "center" });
      txt(c, "Σ", x0 + 6 * cw + 24, y0, { f: F(20, 800), c: "#94a3b8", a: "center" }); txt(c, "Хаалга", x0 + 6 * cw + 92, y0, { f: F(19, 700), c: "#94a3b8", a: "center" });
      for (let i = 0; i < 6; i++) {
        const y = y0 + rh * (i + 1); let s = 0; txt(c, `Н${i + 1}`, 20, y, { f: F(20, 800), c: "#e2e8f0" });
        for (let j = 0; j < 6; j++) { const v = Q[i][j]; s += v; c.fillStyle = `rgba(59,130,246,${(0.1 + 0.6 * v / fm).toFixed(2)})`; c.fillRect(x0 + j * cw + 3, y - 14, cw - 6, 28); txt(c, String(v), x0 + j * cw + cw / 2, y, { f: F(19, 700), c: "#f8fafc", a: "center" }); }
        txt(c, String(s), x0 + 6 * cw + 24, y, { f: F(19, 700), c: "#cbd5e1", a: "center" }); txt(c, `И${a[i] + 1}`, x0 + 6 * cw + 92, y, { f: F(20, 800), c: "#93c5fd", a: "center" });
      }
      const yb = y0 + rh * 7; txt(c, "Хаалга", 20, yb, { f: F(18, 700), c: "#94a3b8" }); for (let j = 0; j < 6; j++) txt(c, `Г${b[j] + 1}`, x0 + j * cw + cw / 2, yb, { f: F(20, 800), c: DCOL[j], a: "center" });
      const kx = 600, L1 = [["Палет·м/өдөр", grp(K.cost), "#f8fafc"], ["Санамсаргүйн дундаж", grp(K.E), "#94a3b8"], ["Оновчтой", best.opt ? grp(best.opt) : "—", "#86efac"], ["Ачигчийн цаг/өдөр", nf(K.hrs, 1), "#fde68a"], ["Конвейер C", `${grp(K.wv.C)} хайрцаг/ц`, "#e2e8f0"], ["Док-оос-док", `${nf(K.wv.d2d * 60, 0)} мин`, "#e2e8f0"]];
      L1.forEach(([n, v, cc], k) => { const y = 70 + k * 36; txt(c, n, kx, y, { f: F(19, 600), c: "#94a3b8" }); txt(c, v, W - 20, y, { f: F(21, 800), c: cc, a: "right" }); });
      const wn = K.wv.rho.length, bw = (W - 20 - kx) / wn; txt(c, "Давалгааны ρ:", kx, 288, { f: F(18, 700), c: "#94a3b8" });
      K.wv.rho.forEach((r, w) => { const x = kx + w * bw, h = 44 * Math.min(1.3, r) / 1.3; c.fillStyle = "#1e293b"; c.fillRect(x + 3, H - 12 - 44, bw - 6, 44); c.fillStyle = r > 1 ? "#ef4444" : r > 0.85 ? "#f59e0b" : "#22c55e"; c.fillRect(x + 3, H - 12 - h, bw - 6, h); txt(c, `${nf(r * 100, 0)}%`, x + bw / 2, H - 34, { f: F(17, 800), c: "#f8fafc", a: "center", halo: "#0b1220" }); });
      c.strokeStyle = "#f8fafc"; c.lineWidth = 2; const yl = H - 12 - 44 / 1.3; c.beginPath(); c.moveTo(kx, yl); c.lineTo(W - 20, yl); c.stroke();
    });
  }
  function drawTrl() {
    dirtyT = false; const s = stats(), q = G.b[tr], [lo, hi] = s.win;
    bd2.scr.set((c, W, H) => {
      txt(c, `ЧИРГҮҮЛ · ЧИГЛЭЛ ${DLET[tr]} · Г${q + 1}`, 18, 26, { f: F(22, 800), c: DCOL[tr] }); txt(c, `${s.n}/${s.N} палет · ${nf(s.W, 1)} т`, W - 18, 26, { f: F(20, 700), c: "#e2e8f0", a: "right" });
      [["Жолооны тэнхлэг", s.ax.st, LIM.st], ["Хөтлөх тэнхлэг", s.ax.dr, LIM.dr], ["Гурвал тэнхлэг", s.ax.tri, LIM.tri], ["Нийт масс", s.ax.gcw, LIM.gcw]].forEach(([n, v, lim], k) => {
        const y = 66 + k * 34, r = v / lim, bx = 220, bw = 330; txt(c, n, 18, y, { f: F(19, 600), c: "#94a3b8" });
        c.fillStyle = "#1e293b"; c.fillRect(bx, y - 10, bw, 20); c.fillStyle = r > 1 ? "#ef4444" : r > 0.95 ? "#f59e0b" : "#22c55e"; c.fillRect(bx, y - 10, bw * Math.min(1.25, r) / 1.25, 20);
        c.fillStyle = "#f8fafc"; c.fillRect(bx + bw / 1.25 - 1, y - 14, 3, 28); txt(c, `${nf(v, 1)} / ${lim} т`, W - 18, y, { f: F(19, 800), c: r > 1 ? "#fca5a5" : "#f8fafc", a: "right" });
      });
      txt(c, s.n ? `Хүндийн төв ${nf(s.xg, 2)} м · муж ${lo <= hi ? `${nf(clamp(lo, 0, TL), 2)}–${nf(clamp(hi, 0, TL), 2)} м` : "алга (ачаа хэт их)"}` : "Хүндийн төв — (ачаагүй)", 18, 210, { f: F(19, 700), c: !s.n ? "#94a3b8" : s.inWin ? "#86efac" : "#fca5a5" });
      txt(c, `Эзлэхүүн ${nf(s.vol * 100, 0)} % · шал ${nf(s.floor * 100, 0)} % · LDM ${nf(s.ldm, 1)}/13.6`, 18, 244, { f: F(19, 700), c: "#e2e8f0" });
    });
  }
  function upd() { drawPal(); drawGhost(); drawLoad3D(); dirtyT = true; }
  function refresh() {
    const cost = dcCost(G.F, G.a, G.b); K = { cost, hrs: dcHrs(G.F, G.a, G.b), E: G.F.reduce((s, row) => s + row.reduce((t, v) => t + v, 0), 0) * EDR, wv: dcWaves(G.F, P, wv) }; dirtyD = true;
  }
  function apply(a, b, m) { G.a = a.slice(); G.b = b.slice(); meth = m; refresh(); best[m] = K.cost; drawDock3D(); dirtyT = true; X.step(0); }
  function setTr(j) { tr = clamp(j | 0, 0, 5); rebuildGrid(); sel = nextStaged(-1); ring.position.set(DX(G.b[tr]), 0.015, ZO + 1.0); upd(); setChart(); }
  function rowAsg(name) { X.row([name, `И ${G.a.map((p) => p + 1).join("")} · Г ${G.b.map((q) => q + 1).join("")}`, Math.round(K.cost), +nf(K.hrs, 2), +nf(K.wv.rmax * 100, 1), "—", "—"]); }
  function rowLoad(name) { const s = stats(); X.row([name, `${DLET[tr]} · ${HEUR[P.heur] || "гараар"} · ${pt().n}`, "—", "—", "—", `${nf(s.ax.st, 1)} / ${nf(s.ax.dr, 1)} / ${nf(s.ax.tri, 1)}`, +nf(s.vol * 100, 1)]); }
  function asgResult() {
    const it = [["санамсаргүйн дундаж", K.E], ["санамсаргүй", best.rand], ["шунахай", best.greedy], ["2-солилт", best.swap], ["оновчтой", best.opt]].filter((x) => x[1] != null);
    const o = best.opt, g = Math.min(...it.slice(1).map((x) => x[1]));
    X.result(`<b>Хаалганы хуваарилалт (палет·м/өдөр):</b> ${it.map(([n, v]) => `${n} ${grp(v)}`).join("; ")}.${o ? ` Оновчтой нь санамсаргүйн дунджаас ${nf((1 - o / K.E) * 100, 1)} % бага${best.greedy ? `, шунахай ${nf((best.greedy / o - 1) * 100, 1)} %` : ""}${best.swap ? `, 2-солилт ${nf((best.swap / o - 1) * 100, 1)} %-иар их` : ""}.` : ` Хамгийн сайн нь ${grp(g)}.`} Одоогийн хувилбараар ачигч өдөрт ${nf(K.hrs, 1)} цаг ажиллана.`);
  }
  function setChart() {
    const cv = P.cv;
    if (cv === "ldp") {
      X.bars(null); const s = G ? stats() : null, [lo, hi] = s && s.n ? s.win : [0, 0];
      X.chartCfg({ x: "Ачааны хүндийн төв урд ханаас, м", y: "Ачааны масс, т", type: "line", series: [{ n: "Зөвшөөрөгдөх дээд ачаа", c: "#16a34a" }, { n: "Одоогийн ачилт (ХТ, масс)", c: "#dc2626" }], xr: [0, 13.6], yr: [0, 30], logy: false, lines: s && s.n && lo <= hi ? [{ x: +nf(clamp(lo, 0, TL), 2), n: "муж", c: "#16a34a" }, { x: +nf(clamp(hi, 0, TL), 2), n: "муж", c: "#16a34a" }] : [] });
      const pts = []; for (let k = 0; k <= 68; k++) { const x = k * 0.2; pts.push([+x.toFixed(1), +wMax(x).toFixed(2)]); } X.plotSet(0, pts); X.plotSet(1, s && s.n ? [[+s.xg.toFixed(2), 0], [+s.xg.toFixed(2), +s.W.toFixed(2)]] : []); return;
    }
    if (cv === "wave") {
      X.chartCfg({ x: "Давалгаа", y: "Конвейерийн ачаалал ρ, %", type: "line", series: [{ n: "ρ" }], lines: [{ y: 100, n: "Хүчин чадал", c: "#dc2626" }], xr: null, yr: null, logy: false });
      X.bars(K ? K.wv.rho.map((r, w) => [`${w + 1}`, +nf(r * 100, 1), r > 1 ? "#ef4444" : r > 0.85 ? "#f59e0b" : "#22c55e"]) : []); return;
    }
    if (cv === "axle") {
      const s = G ? stats() : null;
      X.chartCfg({ x: "Тэнхлэг", y: "Хязгаарт эзлэх хувь, %", type: "line", series: [{ n: "Ачаалал" }], lines: [{ y: 100, n: "Хязгаар", c: "#dc2626" }], xr: null, yr: null, logy: false });
      X.bars(s ? [["Жолооны", s.ax.st / LIM.st], ["Хөтлөх", s.ax.dr / LIM.dr], ["Гурвал", s.ax.tri / LIM.tri], ["Нийт масс", s.ax.gcw / LIM.gcw]].map(([n, r]) => [n, +nf(r * 100, 1), r > 1 ? "#ef4444" : r > 0.95 ? "#f59e0b" : "#22c55e"]) : []); return;
    }
    X.chartCfg({ x: "Хуваарилалт", y: "Палет·м/өдөр", type: "line", series: [{ n: "Урсгал × зай" }], lines: [], xr: null, yr: null, logy: false });
    X.bars(K ? [["Санамсаргүйн дундаж", K.E, "#94a3b8"], ["Санамсаргүй", best.rand, "#64748b"], ["Шунахай", best.greedy, "#f59e0b"], ["2-солилт", best.swap, "#3b82f6"], ["Оновчтой", best.opt, "#16a34a"]].filter((x) => x[1] != null).map(([n, v, c]) => [n, Math.round(v), c]) : []);
  }
  function rebuild() {
    G = genDC(seed); rA = rng(seed ^ 0x9e3779b9); animR = rng(seed ^ 0x51ed27); meth = "rand"; wv = [0, 1, 2, 3, 4, 5]; wvM = "naive"; LD = freshLD(); nManual = 0;
    tr = clamp(DLET.indexOf(P.tr), 0, 5); refresh(); best = { rand: K.cost }; rebuildGrid(); sel = nextStaged(-1);
    for (let k = 0; k < NFK; k++) { const q = (animR() * 6) | 0; fx1[k] = DX(q); fz1[k] = ZO - 0.4; fld[k] = 1; ft[k] = 0; fT[k] = 0; }
    drawDock3D(); drawGrid(); drawTiles(); upd(); setChart(); dirtyD = dirtyT = true;
  }
  function fkTrip(k) {
    fx0[k] = fx1[k]; fz0[k] = fz1[k];
    if (fld[k]) { let tot = 0; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) tot += G.F[i][j]; let u = animR() * tot, ii = 0, jj = 0; outer: for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { u -= G.F[i][j]; if (u <= 0) { ii = i; jj = j; break outer; } } fj[k] = jj; fx1[k] = DX(G.a[ii]) + (animR() - 0.5) * 0.4; fz1[k] = ZI + 0.4; fld[k] = 0; }
    else { fx1[k] = DX(G.b[fj[k]]) + (animR() - 0.5) * 0.4; fz1[k] = ZO - 0.4; fld[k] = 1; fkL.setColorAt(k, cDest[fj[k]]); if (fkL.instanceColor) fkL.instanceColor.needsUpdate = true; }
    ft[k] = 0; fT[k] = Math.max(0.6, Math.hypot(fx1[k] - fx0[k], fz1[k] - fz0[k]) / 0.9);
  }
  function loopAt(s) {
    s %= PER; if (s < 0) s += PER; const a = 2 * AX, b = 2 * AZ;
    if (s < a) { LX = XC - AX + s; LZ = -AZ; LR = Math.PI / 2; } else if ((s -= a) < b) { LX = XC + AX; LZ = -AZ + s; LR = 0; } else if ((s -= b) < a) { LX = XC + AX - s; LZ = AZ; LR = -Math.PI / 2; } else { s -= a; LX = XC - AX; LZ = AZ - s; LR = Math.PI; }
  }

  const I = {
    title: "Кросс-док төв: хаалганы хуваарилалт, ангилах конвейер ба давалгаа, чиргүүлийн ачилт ба тэнхлэгийн ачаалал",
    goal: "Кросс-док төвд урсгал × зайг хамгийн бага болгох <b>хаалганы хуваарилалт</b>-ыг шунахай, 2-солилт, бүрэн хайлтын аргаар олж харьцуулах; <b>ангилах конвейерийн хүчин чадал</b> ба давалгааны төлөвлөлтөөр ачилтыг хоцролтгүй болгох; чиргүүлд палетыг гараар эсвэл эвристикээр байрлуулж <b>тэнхлэгийн ачааллыг</b> (моментын тэнцвэр) хязгаарт багтааж, <b>эзлэхүүний ашиглалт</b>ыг үнэлэх.",
    kit: ["Кросс-док: 6 ирэх, 6 гарах хаалга (алхам 4.5 м, өргөн 24 м)", "Дээгүүрх ангилах конвейер (хайрцаг 0.6 м)", `Ачигч (${NFK}), ${VF} м/с`, "Тэнт чиргүүл 13.6 × 2.48 × 2.7 м, гурвал тэнхлэг", "Чирэгч 4×2", "EUR (1200 × 800) ба үйлдвэрийн (1200 × 1000) палет"],
    theory: "<p><b>Хаалганы хуваарилалт</b> — квадрат хуваарилалтын бодлого (QAP): нийлүүлэгч i-г ирэх хаалга a(i)-д, чиглэл j-г гарах хаалга b(j)-д оноож Z = Σ<sub>i,j</sub> F<sub>ij</sub>·d(a(i), b(j)) палет·м-ийг багасгана; d(p, q) = 24 + 4.5·|p − q| м (I хэлбэрийн док — сургалтын утга). Санамсаргүй хуваарилалтын дундаж зай d̄ = 24 + 4.5·(n² − 1)/(3n). <b>Шунахай</b>: их урсгалтайг төвийн хаалганд; <b>2-солилт</b>: хоёр хаалгыг сольж сайжрахаа болих хүртэл (орон нутгийн оптимум); <b>бүрэн хайлт</b>: 6! = 720 ирэх хаалганы сэлгэмэл бүрт гарах хаалгыг Унгарын аргаар (шугаман хуваарилалт) — яг оновчтой шийд.</p>" +
      `<p><b>Ачигч:</b> t = Σ F<sub>ij</sub>·(2d/v + t<sub>ач</sub>), v = ${VF} м/с, t<sub>ач</sub> = ${THD} с. <b>Конвейерийн хүчин чадал</b> C = 3600·v/(l + g) хайрцаг/ц (l = ${CLN} м, g — завсар). Холимог палетыг ${CPP} хайрцаг болгон задалж ангилна (сургалтын утга). Давалгаа w-ийн ачаалал ρ<sub>w</sub> = L<sub>w</sub>/(C·T<sub>w</sub>); ρ &gt; 1 бол машин хоцорч, дараагийн давалгаа ч хойшилно. <b>LPT</b> (их ачаалалтай чиглэлийг эхлээд хамгийн бага ачаалалтай давалгаанд) тэнцвэржүүлнэ. Док-оос-док хугацаа = машин хөдлөх − хайрцаг ирэх.</p>` +
      `<p><b>Тэнхлэгийн ачаалал — моментын тэнцвэр.</b> Чиргүүл: R<sub>гурвал</sub>·(x<sub>а</sub> − x<sub>ш</sub>) = Σ m·(x − x<sub>ш</sub>), шкворений ачаалал K = Σm − R<sub>гурвал</sub> (x<sub>ш</sub> = ${XK} м, x<sub>а</sub> = ${XA} м). Чирэгч: жолооны тэнхлэгт K·e/WB, хөтлөхөд K·(1 − e/WB) (e = ${E5} м, WB = ${WB} м). Хязгаар (сургалтын, EU 96/53/EC-д ойролцоо): жолооны ${LIM.st} т, хөтлөх ${LIM.dr} т, гурвал ${LIM.tri} т, нийт ${LIM.gcw} т. Эндээс ачааны <b>хүндийн төвийн зөвшөөрөх муж</b> ба ачааны хуваарилалтын диаграм гарна.</p>` +
      "<p><b>Ачилтын эвристик:</b> давхарлах хос (дээд ≤ доод жин, нийт өндөр ≤ 2.65 м, хоёул давхарлаж болох) → жингээр буурах → «моментын тэнцвэр»: урдаас тасралтгүй блокт ХТ-г мужийн дунд руу ойртуулах шунахай байршуулалт; «хүндийг урдаас»: хүнд палетыг урд хананд — хөтлөх тэнхлэг хэт ачаалагдах түгээмэл алдаа. Эзлэхүүний ашиглалт = ΣV<sub>палет</sub>/(13.6 × 2.48 × 2.7); LDM = шалны палет × 0.4 (EUR) эсвэл 0.5.</p>",
    safety: "Док дээр ачигч ба явган хүний замыг тусгаарлах; чиргүүлийг дугуйн тулгуур, док түгжээгээр бэхлэх; давхарласан палетын тогтвортой байдлыг шалгах; ачааг оосор, бэхэлгээгээр бэхлэх (EN 12195-1); тэнхлэгийн хэт ачаалал тоормос, жолоодлогыг муутгаж зам эвдэнэ.",
    steps: ["Урсгалын матриц ба санамсаргүй хуваарилалтын палет·м-ийг тэмдэглэнэ", "Шунахай ба 2-солилтын хуваарилалтыг хийж харьцуулна", "Бүрэн хайлтаар оновчтой хуваарилалтыг олж зөрүүг тооцно", "Конвейерийн хурд, завсар, давалгааг тохируулж бүх ρ < 1 болгоно (LPT)", "Чиргүүлд палетыг гараар байрлуулж тэнхлэгийн ачааллыг ажиглана", "Автомат эвристикээр ачиж тэнхлэг, эзлэхүүний ашиглалтыг харьцуулж дүгнэнэ"],
    params: [
      { k: "tr", n: "Ачих чиргүүл (чиглэл)", opts: DLET.map((l) => [l, `Чиглэл ${l}`]), v: "A" },
      { k: "pal", n: "Палетын төрөл", opts: [["eur", "EUR 1200 × 800 (33 байр)"], ["ind", "Үйлдвэрийн 1200 × 1000 (26 байр)"]], v: "eur" },
      { k: "stack", n: "Давхарлахыг зөвшөөрөх (2 давхар)", bool: true, v: true },
      { k: "heur", n: "Автомат ачилтын эвристик", opts: [["cg", "Моментын тэнцвэр (ХТ мужид)"], ["front", "Хүндийг урдаас нь дараалан"]], v: "cg" },
      { k: "cell", n: "Шалны байр (гараар тавих)", min: 1, max: 33, step: 1, v: 1 },
      { k: "v", n: "Конвейерийн хурд", u: "м/с", min: 0.3, max: 2, step: 0.1, v: 0.5 },
      { k: "gap", n: "Хайрцаг хоорондын завсар", u: "м", min: 0.1, max: 1, step: 0.05, v: 0.4 },
      { k: "mix", n: "Холимог палетын хувь (конвейерээр)", u: "%", min: 10, max: 100, step: 5, v: 50 },
      { k: "waves", n: "Давалгааны тоо", min: 1, max: 6, step: 1, v: 3 },
      { k: "win", n: "Ачилтын цонх", u: "ц", min: 2, max: 8, step: 0.5, v: 2.5 },
      { k: "cv", n: "График", opts: [["flow", "Хуваарилалтын харьцуулалт (палет·м)"], ["wave", "Давалгааны ачаалал ρ"], ["axle", "Тэнхлэгийн ачаалал"], ["ldp", "Ачааны хуваарилалтын диаграм"]], v: "flow" },
    ],
    actions: [{ k: "greedy", n: "Шунахай хуваарилалт", pri: true, icon: "zap" }, { k: "swap", n: "2-солилтоор сайжруулах", icon: "shuffle" }, { k: "opt", n: "Оновчтой (720 × Унгар)", icon: "check" }, { k: "rand", n: "Санамсаргүй хуваарилалт", icon: "reset" },
      { k: "wave", n: "Давалгааг тэнцвэржүүлэх (LPT)", icon: "timer" }, { k: "place", n: "Сонгосон палетыг байрлуулах", icon: "drop" }, { k: "next", n: "Дараагийн палет сонгох", icon: "tag" }, { k: "undo", n: "Сүүлийн палетыг буулгах", icon: "minus" },
      { k: "auto", n: "Автомат ачилт", icon: "play" }, { k: "clear", n: "Чиргүүлийг хоослох", icon: "x" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ урсгал", icon: "flask" }],
    chart: { x: "Хуваарилалт", y: "Палет·м/өдөр", type: "line", series: [{ n: "Урсгал × зай" }] },
    cols: ["Үйлдэл", "Хувилбар", "Палет·м/өдөр", "Ачигчийн цаг/өдөр", "Конвейер ρ (их), %", "Тэнхлэг Ж / Х / Г, т", "Эзлэхүүн, %"],
    view: { pos: [0.4, 14.6, 14.8], target: [0.4, 0.3, 0.4] },
    reset() { seed = newSeed(); rebuild(); X.result(null); },
    onParam(k) {
      if (!G) return;
      if (k === "tr") { setTr(DLET.indexOf(P.tr)); return; }
      if (k === "pal") { LD = freshLD(); nManual = 0; rebuildGrid(); sel = nextStaged(-1); drawGrid(); drawTiles(); upd(); setChart(); X.note("Палетын төрөл солигдсон тул ачилтыг цэвэрлэлээ"); return; }
      if (k === "stack") { if (!P.stack) { LD.forEach((ld) => { for (let i = 0; i < ld.c.length; i++) if (ld.l[i]) { ld.c[i] = -1; ld.l[i] = 0; ld.ord = ld.ord.filter((x) => x !== i); } }); rebuildGrid(); sel = nextStaged(-1); } upd(); setChart(); return; }
      if (k === "cell") { drawTiles(); drawGhost(); return; }
      if (["v", "gap", "mix", "waves", "win"].includes(k)) { refresh(); if (wvM === "lpt" && K.wv.rmax < 1) X.step(3); }
      setChart();
    },
    onAction(k) {
      if (!G) return;
      if (k === "greedy") { const r = asgGreedy(G.F); apply(r.a, r.b, "greedy"); rowAsg(METH.greedy); if (best.swap) X.step(1); asgResult(); }
      else if (k === "swap") { const r = asgSwap(G.F, G.a, G.b); apply(r.a, r.b, "swap"); rowAsg(`${METH.swap}, ${r.it} алхам`); if (best.greedy) X.step(1); asgResult(); X.note(`2-солилт: ${r.it} сайжруулалт → ${grp(K.cost)} палет·м`); }
      else if (k === "opt") { const t0 = performance.now(), r = asgOpt(G.F); apply(r.a, r.b, "opt"); rowAsg(METH.opt); X.step(2); asgResult(); X.note(`${r.n} сэлгэмэл × Унгарын арга — ${nf(performance.now() - t0, 0)} мс`); }
      else if (k === "rand") { apply(shuffle([0, 1, 2, 3, 4, 5], rA), shuffle([0, 1, 2, 3, 4, 5], rA), "rand"); rowAsg(METH.rand); }
      else if (k === "wave") {
        const r0 = K.wv; wv = waveLPT(r0.cart, r0.W); wvM = "lpt"; refresh(); X.setParam("cv", "wave");
        X.row(["Давалгаа (LPT)", `${K.wv.W} × ${nf(K.wv.dur, 2)} ц · ${nf(+P.v, 1)} м/с · завсар ${nf(+P.gap, 2)} м`, "—", "—", +nf(K.wv.rmax * 100, 1), "—", "—"]); if (K.wv.rmax < 1) X.step(3);
        X.result(`<b>Давалгаа:</b> C = ${grp(K.wv.C)} хайрцаг/ц, өдөрт ${grp(K.wv.tot)} хайрцаг. ρ: ${r0.rho.map((r) => nf(r * 100, 0)).join("/")} % → ${K.wv.rho.map((r) => nf(r * 100, 0)).join("/")} % (LPT). ${K.wv.nl ? `${K.wv.nl} давалгаа хоцорно (их нь ${nf(K.wv.late * 60, 0)} мин) — хурдыг нэмэх, завсрыг багасгах эсвэл цонхыг уртасгана.` : "Бүх машин цагтаа хөдөлнө."} Док-оос-док дундаж ${nf(K.wv.d2d * 60, 0)} мин.`);
      }
      else if (k === "place") placeSel(clamp((+P.cell | 0) - 1, 0, ncell() - 1));
      else if (k === "next") { const n = nextStaged(sel); if (n < 0) X.note("Ачигдаагүй палет алга"); else { sel = n; const p = G.pals[tr][n]; X.note(`Палет №${n + 1}: ${p.w} кг, ${nf(p.h, 2)} м${p.st ? ", давхарлаж болно" : ""}`); } upd(); }
      else if (k === "undo") { const ld = LD[tr]; let i = ld.ord[ld.ord.length - 1]; if (i == null) { X.note("Ачигдсан палет алга"); return; } const c = ld.c[i]; if (!ld.l[i] && gt[c] >= 0) i = gt[c]; if (unload(i)) { sel = i; upd(); } }
      else if (k === "auto") {
        const left = autoLoad(), s = stats(); upd(); rowLoad("Автомат ачилт"); X.step(5); setChart();
        X.result(`<b>Автомат ачилт (${HEUR[P.heur] || ""}, ${pt().n}):</b> ${s.n}/${s.N} палет, ${nf(s.W, 2)} т; хүндийн төв ${nf(s.xg, 2)} м (зөвшөөрөх муж ${s.win[0] <= s.win[1] ? `${nf(clamp(s.win[0], 0, TL), 2)}–${nf(clamp(s.win[1], 0, TL), 2)} м` : "алга"}); тэнхлэг: жолооны ${nf(s.ax.st, 1)}/${LIM.st}, хөтлөх ${nf(s.ax.dr, 1)}/${LIM.dr}, гурвал ${nf(s.ax.tri, 1)}/${LIM.tri} т; эзлэхүүн ${nf(s.vol * 100, 1)} %, шал ${nf(s.floor * 100, 0)} %, LDM ${nf(s.ldm, 1)}. ${left ? `<b>${left} палет багтсангүй</b> (${P.stack ? "давхарлах хос хүрэлцээгүй" : "давхарлахыг зөвшөөрөөгүй"}). ` : ""}${s.ok ? "Бүх тэнхлэг хязгаартаа." : "<b>Тэнхлэгийн хязгаар хэтэрсэн</b> — ачааг дахин хуваарилна."}`);
      }
      else if (k === "clear") { const ld = LD[tr]; ld.c.fill(-1); ld.l.fill(0); ld.ord = []; rebuildGrid(); sel = nextStaged(-1); upd(); setChart(); }
      else if (k === "rec") { X.step(0); X.row([METH[meth], `И ${G.a.map((p) => p + 1).join("")} · Г ${G.b.map((q) => q + 1).join("")} · ${DLET[tr]}`, Math.round(K.cost), +nf(K.hrs, 2), +nf(K.wv.rmax * 100, 1), (() => { const s = stats(); return `${nf(s.ax.st, 1)} / ${nf(s.ax.dr, 1)} / ${nf(s.ax.tri, 1)}`; })(), +nf(stats().vol * 100, 1)]); }
      else if (k === "new") { seed = newSeed(); rebuild(); X.result(null); }
      setChart();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (!G || !K) return;
      phase = (phase + dt * +P.v * S1 * 3) % PER; const nv = Math.max(1, Math.round(NCT * clamp(K.wv.rmax, 0.12, 1)));
      for (let k = 0; k < NCT; k++) { if (k >= nv) { hide(ct, k); continue; } loopAt((k / nv) * PER + phase); put(ct, k, LX, SY, LZ, 1, 1, 1, LR); }
      ct.instanceMatrix.needsUpdate = true;
      for (let k = 0; k < NFK; k++) {
        ft[k] += dt; if (ft[k] >= fT[k]) fkTrip(k);
        const f = clamp(ft[k] / fT[k], 0, 1), dx = fx1[k] - fx0[k], dz = fz1[k] - fz0[k], x = fx0[k] + dx * f, z = fz0[k] + dz * f, ry = Math.atan2(dx, dz);
        put(fkM, k, x, DY, z, 1, 1, 1, ry); if (fld[k]) put(fkL, k, x + Math.sin(ry) * 0.17, DY + 0.035, z + Math.cos(ry) * 0.17, 1, 1, 1, ry); else hide(fkL, k);
      }
      fkM.instanceMatrix.needsUpdate = fkL.instanceMatrix.needsUpdate = true;
      if (g8(dt)) { if (dirtyD) drawDock(); if (dirtyT) drawTrl(); }
    },
    read() {
      if (!G || !K) return []; const s = stats();
      return [["Хаалганы хуваарилалт", METH[meth]], ["Урсгал × зай", grp(K.cost), "палет·м/өдөр"], ["Санамсаргүйн дундаж", grp(K.E), "палет·м/өдөр"], ["Ачигчийн ажил", nf(K.hrs, 1), "ц/өдөр"],
        ["Конвейерийн хүчин чадал", grp(K.wv.C), "хайрцаг/ц"], ["Давалгааны ρ", K.wv.rho.map((r) => nf(r * 100, 0)).join(" / "), "%"], ["Хоцролт (их)", nf(K.wv.late * 60, 0), "мин"],
        ["Чиргүүл", `${DLET[tr]}: ${s.n}/${s.N} палет, ${nf(s.W, 2)} т`], ["Тэнхлэг Ж / Х / Г", `${nf(s.ax.st, 1)} / ${nf(s.ax.dr, 1)} / ${nf(s.ax.tri, 1)}`, "т"],
        ["Хүндийн төв (муж)", s.n ? `${nf(s.xg, 2)} (${s.win[0] <= s.win[1] ? `${nf(clamp(s.win[0], 0, TL), 2)}–${nf(clamp(s.win[1], 0, TL), 2)}` : "алга"})` : "—", "м"], ["Эзлэхүүн / шал / LDM", `${nf(s.vol * 100, 0)} % / ${nf(s.floor * 100, 0)} % / ${nf(s.ldm, 1)}`]];
    },
    busy: () => false,
    snap: () => (G ? { seed, a: G.a, b: G.b, meth, wv, wvM, best, ld: LD.map((d) => [Array.from(d.c), Array.from(d.l)]) } : null),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed || !G) { seed = ns; rebuild(); }
      if (isPerm(s.a) && isPerm(s.b)) { G.a = s.a.map(Number); G.b = s.b.map(Number); }
      if (METH[s.meth]) meth = s.meth; if (Array.isArray(s.wv) && s.wv.length === 6) wv = s.wv.map((x) => clamp(x | 0, 0, 5)); wvM = s.wvM === "lpt" ? "lpt" : "naive";
      if (s.best && typeof s.best === "object") { best = {}; for (const m of Object.keys(METH)) if (Number.isFinite(+s.best[m]) && s.best[m] != null) best[m] = +s.best[m]; }
      if (Array.isArray(s.ld) && s.ld.length === 6) {
        LD = freshLD(); const nc = ncell();
        s.ld.forEach((d, j) => { if (!Array.isArray(d) || !Array.isArray(d[0])) return; const L0 = LD[j]; for (let i = 0; i < L0.c.length; i++) { const c = d[0][i] | 0; if (c >= 0 && c < nc) { L0.c[i] = c; L0.l[i] = (d[1] && d[1][i]) ? 1 : 0; L0.ord.push(i); } } });
        LD.forEach((L0) => { const b0 = new Int16Array(NCM).fill(-1), t0 = new Int16Array(NCM).fill(-1); for (let i = 0; i < L0.c.length; i++) if (L0.c[i] >= 0 && !L0.l[i]) { if (b0[L0.c[i]] >= 0) L0.c[i] = -1; else b0[L0.c[i]] = i; } for (let i = 0; i < L0.c.length; i++) if (L0.c[i] >= 0 && L0.l[i]) { if (b0[L0.c[i]] < 0 || t0[L0.c[i]] >= 0) { L0.c[i] = -1; L0.l[i] = 0; } else t0[L0.c[i]] = i; } L0.ord = L0.ord.filter((i) => L0.c[i] >= 0); });
      }
      refresh(); rebuildGrid(); sel = nextStaged(-1); drawDock3D(); drawGrid(); drawTiles(); upd(); setChart();
    },
    dispose() { ptr.off(); },
  };
  return I;
};

/* ======================= fcst — эрэлтийн таамаг: SMA, SES, Холт, Холт–Винтерс, улирлын гэнэн; MAPE, bias, TS; аюулгүйн нөөц ======================= */
// 156 долоо хоногийн (3 жил) борлуулалт + 13 долоо хоногийн таамаг. Баярын үржвэр — сургалтын утга: Цагаан сар (жил бүр өөр долоо хоногт), түүний өмнөх 7 хоног, Наадам, шинэ жил.
const NW = 156, NH = 13, NT = NW + NH, HMUL = [1, 1.9, 1.35, 1.45, 1.4, 1.2];
const HOLN = ["", "Цагаан сар", "Цагаан сарын өмнөх 7 хоног", "Наадам", "Шинэ жилийн өмнөх 7 хоног", "Шинэ жил"];
function genFC(seed) {
  const r = rng(seed), z = new Float64Array(NT), hol = new Int8Array(NT), tsw = [];
  const base = 350 + 450 * r(), A1 = 0.16 + 0.12 * r(), ph1 = 52 * r(), A2 = 0.04 + 0.06 * r(), ph2 = 52 * r();
  for (let k = 0; k < 4; k++) tsw.push(4 + ((r() * 5) | 0));
  if (tsw[0] === tsw[1] && tsw[1] === tsw[2]) tsw[1] = tsw[0] >= 6 ? tsw[0] - 2 : tsw[0] + 2;
  for (let t = 0; t < NT; t++) { z[t] = r.g(); const w = t % 52, k = (t / 52) | 0; hol[t] = w === tsw[k] ? 1 : w === tsw[k] - 1 ? 2 : w === 27 ? 3 : w === 50 ? 4 : w === 51 ? 5 : 0; }
  return { base, A1, ph1, A2, ph2, z, hol, tsw };
}
function fcSeries(D, P) {
  const y = new Float64Array(NW), tr = +P.trend / 100, sg = +P.noise / 100;
  for (let t = 0; t < NW; t++) { const w = t % 52, s = 1 + D.A1 * Math.sin(TAU * (w - D.ph1) / 52) + D.A2 * Math.sin(2 * TAU * (w - D.ph2) / 52); y[t] = Math.max(0, Math.round(D.base * (1 + tr * t / 52) * s * HMUL[D.hol[t]] * (1 + sg * D.z[t]))); }
  return y;
}
// баярын үржвэр: y[t] / хөрш (±2, ±3) баяргүй 7 хоногийн дундаж — зөвхөн [0, TE) хэсгээс
function holFac(y, hol, TE) {
  const f = new Float64Array(6).fill(1);
  for (let h = 1; h <= 5; h++) {
    let s = 0, n = 0;
    for (let t = 0; t < TE; t++) { if (hol[t] !== h) continue; let b = 0, m = 0; for (const d of [-3, -2, 2, 3]) { const u = t + d; if (u >= 0 && u < TE && !hol[u]) { b += y[u]; m++; } } if (m && b > 0) { s += y[t] / (b / m); n++; } }
    if (n) f[h] = clamp(s / n, 0.5, 3);
  }
  return f;
}
// загварыг yc[0..n)-д тохируулна: one[t] — нэг алхмын таамаг, ahead(h) — n-ээс h алхмын таамаг
function fcFit(yc, n, m, pr) {
  const one = new Float64Array(n).fill(NaN);
  if (m === "sma") { const k = clamp(pr.n | 0, 1, 52); let s = 0; for (let t = 0; t < n; t++) { if (t >= k) one[t] = s / k; s += yc[t]; if (t - k >= 0) s -= yc[t - k]; } const lv = s / k; return { one, ahead: () => lv }; }
  if (m === "snaive") { for (let t = 52; t < n; t++) one[t] = yc[t - 52]; return { one, ahead: (h) => yc[n - 52 + ((h - 1) % 52)] }; }
  const a = clamp(+pr.a, 0, 1), bt = clamp(+pr.b, 0, 1), g = clamp(+pr.g, 0, 1);
  if (m === "ses") { let l = yc[0]; for (let t = 1; t < n; t++) { one[t] = l; l = a * yc[t] + (1 - a) * l; } return { one, ahead: () => l }; }
  let s1 = 0, s2 = 0; for (let i = 0; i < 52; i++) { s1 += yc[i]; s2 += yc[i + 52]; } s1 /= 52; s2 /= 52;
  if (m === "holt") { let l = yc[0], b = (s2 - s1) / 52; for (let t = 1; t < n; t++) { one[t] = l + b; const l1 = a * yc[t] + (1 - a) * (l + b); b = bt * (l1 - l) + (1 - bt) * b; l = l1; } return { one, ahead: (h) => l + h * b }; }
  // Холт–Винтерс (үржих улирал, m = 52): эхний утга — эхний 2 жилээс
  let b = (s2 - s1) / 52, l = s1 + 25.5 * b; const S = new Float64Array(n); let ms = 0;
  for (let i = 0; i < 52; i++) { S[i] = (yc[i] / Math.max(1e-6, s1 + (i - 25.5) * b) + yc[i + 52] / Math.max(1e-6, s2 + (i - 25.5) * b)) / 2; ms += S[i] / 52; }
  for (let i = 0; i < 52; i++) { S[i] = ms > 0 ? S[i] / ms : 1; one[i] = (s1 + (i - 25.5) * b) * S[i]; }
  for (let t = 52; t < n; t++) { const st = S[t - 52] || 1; one[t] = (l + b) * st; const l1 = a * yc[t] / st + (1 - a) * (l + b); b = bt * (l1 - l) + (1 - bt) * b; S[t] = g * yc[t] / Math.max(1e-6, l1) + (1 - g) * st; l = l1; }
  return { one, ahead: (h) => (l + h * b) * S[n - 52 + ((h - 1) % 52)] };
}
// [0, 156) — нэг алхмын таамаг (параметр ба баярын үржвэрийг зөвхөн сургалт [0, TE)-аас; шалгалтад төлөв долоо хоног бүр шинэчлэгдэнэ — ажлын горим);
// ирээдүй [156, 169) — 156-р долоо хоногоос олон алхмын (баярын үржвэрийг бүх өгөгдлөөс)
function fcRun(y, hol, TE, m, pr, useHol) {
  const fa = useHol ? holFac(y, hol, TE) : null, fb = useHol ? holFac(y, hol, NW) : null, ya = new Float64Array(NW), yb = new Float64Array(NW), f = new Float64Array(NT).fill(NaN);
  for (let t = 0; t < NW; t++) { ya[t] = fa ? y[t] / fa[hol[t]] : y[t]; yb[t] = fb ? y[t] / fb[hol[t]] : y[t]; }
  const A = fcFit(ya, NW, m, pr), B = fb ? fcFit(yb, NW, m, pr) : A;
  for (let t = 0; t < NW; t++) f[t] = Math.max(0, A.one[t] * (fa ? fa[hol[t]] : 1));
  for (let t = NW; t < NT; t++) f[t] = Math.max(0, B.ahead(t - NW + 1) * (fb ? fb[hol[t]] : 1));
  return { f, fac: fb };
}
function fcMet(y, f, a, b) {
  let n = 0, se = 0, sa = 0, s2 = 0, sp = 0, np = 0;
  for (let t = a; t < b; t++) { const v = f[t]; if (!Number.isFinite(v)) continue; const e = y[t] - v; n++; se += e; sa += Math.abs(e); s2 += e * e; if (y[t] > 0) { sp += Math.abs(e) / y[t]; np++; } }
  const mad = n ? sa / n : NaN; return { n, mape: np ? sp / np * 100 : NaN, bias: n ? se / n : NaN, mad, rmse: n ? Math.sqrt(s2 / n) : NaN, ts: mad > 0 ? se / mad : 0 };
}
function fcOpt(y, hol, TE, m, useHol, pr0) {
  let best = Infinity, bp = Object.assign({}, pr0);
  const tryP = (pr) => { const e = fcMet(y, fcRun(y, hol, TE, m, pr, useHol).f, 52, TE).mape; if (e < best) { best = e; bp = Object.assign({}, pr); } };
  if (m === "sma") for (let n = 2; n <= 26; n++) tryP(Object.assign({}, pr0, { n }));
  else if (m === "ses") for (let k = 1; k <= 50; k++) tryP(Object.assign({}, pr0, { a: k / 50 }));
  else if (m === "holt") for (let i = 1; i <= 20; i++) for (let j = 0; j <= 15; j++) tryP(Object.assign({}, pr0, { a: i / 20, b: j / 50 }));
  else if (m === "hw") for (let i = 1; i <= 19; i++) for (const b of [0, 0.01, 0.02, 0.05, 0.1, 0.2]) for (let j = 0; j < 10; j++) tryP(Object.assign({}, pr0, { a: i / 20, b, g: +(0.05 + j * 0.1).toFixed(2) }));
  else tryP(pr0);
  return { pr: bp, mape: best };
}
const niceU = (x) => { const p = Math.pow(10, Math.floor(Math.log10(Math.max(1e-9, x)))); for (const k of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (k * p >= x) return k * p; return 10 * p; };

M.fcst = (X) => {
  const P = X.p, X0 = -6.5, DW = 0.25, ZR = [-3.0, -1.4, 0.2, 1.8], BH = 1.5, xw = (w) => X0 + (w + 0.5) * DW, NWH = 13, NLV = 10;
  const METH = { sma: "Гулсах дундаж (SMA)", ses: "Энгийн экспоненциал (SES)", holt: "Холт (чиг хандлага)", hw: "Холт–Винтерс (үржих улирал)", snaive: "Улирлын гэнэн" };
  const MCOL = { sma: "#64748b", ses: "#3b82f6", holt: "#f59e0b", hw: "#16a34a", snaive: "#a855f7" };
  const HCOL = ["", "#dc2626", "#fb7185", "#7c3aed", "#10b981", "#059669"];
  const g6 = gate(6), ptrB = ptrTrack(X);
  let seed = 1, D = null, y = null, R = null, an = -1, ymax = 1, cmp = null, recs = {}, sawErr = false, dirtyS = true;
  const cTr = X.col("#60a5fa"), cTe = X.col("#f59e0b"), cH = HCOL.map((h) => X.col(h || "#ffffff")), cSS = X.col("#f97316"), cCy = X.col("#d6b98c");
  // шал, бичиг
  const FW = 16.4, FD = 7.4, [fcv, fc] = canvas(1640, 740), ftex = ctex(fcv), fx = (x) => (x + FW / 2) / FW * 1640, fz = (z) => (z + FD / 2) / FD * 740;
  (() => {
    fc.fillStyle = "#e2e8f0"; fc.fillRect(0, 0, 1640, 740);
    ZR.forEach((z, k) => {
      fc.fillStyle = k === 3 ? "#ede9fe" : "#f1f5f9"; fc.fillRect(fx(X0 - 0.1), fz(z - 0.4), fx(X0 + 52 * DW + 0.1) - fx(X0 - 0.1), fz(z + 0.58) - fz(z - 0.4));
      txt(fc, k === 3 ? "4-р жил" : `${k + 1}-р жил`, fx(X0 - 0.45), fz(z), { f: F(22, 800), c: k === 3 ? "#6d28d9" : "#334155", a: "center" });
      for (let w = 0; w < 52; w += 4) txt(fc, String(w + 1), fx(xw(w)), fz(z + 0.48), { f: F(16, 700), c: "#64748b", a: "center" });
    });
    txt(fc, "долоо хоног →", fx(X0 + 52 * DW - 0.6), fz(ZR[3] + 0.75), { f: F(18, 700), c: "#475569", a: "center" });
    ftex.needsUpdate = true;
  })();
  X.add(X.box(FW + 0.2, 0.12, FD + 0.2, "#475569", { r: 0.6 }), 0, -0.12, 0);
  const floor = new T.Mesh(new T.PlaneGeometry(FW, FD), new T.MeshStandardMaterial({ map: ftex, roughness: 0.85 })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.003; floor.receiveShadow = true; X.g.add(floor);
  // баганууд: түүх (156), ирээдүйн таамаг (13, тунгалаг); таамгийн шугам (жил бүр); сургалт|шалгалтын хил; баярын туг
  const bars = imesh(X, boxG(0.2, 1, 0.5), own(X, "#ffffff", { r: 0.55 }), NW); bars.castShadow = true;
  const fb = imesh(X, boxG(0.2, 1, 0.5), own(X, "#a78bfa", { op: 0.5, e: "#7c3aed", ei: 0.2 }), NH);
  for (let t = 0; t < NW; t++) { bars.setColorAt(t, cTr); hide(bars, t); } for (let h = 0; h < NH; h++) hide(fb, h);
  X.tag(bars, "Долоо хоногийн борлуулалт (цэнхэр — сургалт, улбар шар — шалгалт, бусад өнгө — баяр)", () => { const h = ptrB.hit(bars); if (!h || !R) return; const t = h.instanceId, f = R.f[t]; X.note(`${((t / 52) | 0) + 1}-р жил, ${(t % 52) + 1}-р 7 хоног${D.hol[t] ? ` (${HOLN[D.hol[t]]})` : ""}: бодит ${grp(y[t])} ш, таамаг ${Number.isFinite(f) ? grp(f) : "—"} ш${Number.isFinite(f) ? `, алдаа ${grp(y[t] - f)}` : ""}`); });
  X.tag(fb, "Ирэх 13 долоо хоногийн таамаг");
  const lines = ZR.map(() => pline(X, 53, "#dc2626"));
  const split = X.add(X.box(0.03, BH + 0.4, 0.9, own(X, "#f59e0b", { op: 0.55, e: "#f59e0b", ei: 0.4 })), 0, 0, 0); X.tag(split, "Сургалт | шалгалтын хил"); X.label("Сургалт | шалгалт", split);
  const flagG = mergeG([cylG(0.012, 0.5, 0, 0, 0, 6), boxG(0.006, 0.13, 0.17, 0, 0.36, 0.085)]), flags = imesh(X, flagG, own(X, "#ffffff", { r: 0.6 }), 16); let nfl = 0;
  for (let k = 0; k < 16; k++) { flags.setColorAt(k, cH[1]); hide(flags, k); }
  X.tag(flags, "Баярын долоо хоног: улаан — Цагаан сар (жил бүр өөр), ягаан — Наадам, ногоон — шинэ жил");
  // агуулах: 13 долоо хоногийн зорилтот нөөц (улбар шар — аюулгүйн нөөц)
  const WX0 = -2.2, WDX = 0.66, LVH = 0.115, upr = imesh(X, boxG(0.04, NLV * LVH + 0.15, 0.04), X.mat("#1d4ed8", { m: 0.4 }), (NWH + 1) * 2);
  { let u = 0; for (let h = 0; h <= NWH; h++) for (const dz of [-0.3, 0.3]) put(upr, u++, WX0 - WDX / 2 + h * WDX, 0, ZR[3] + dz); }
  X.add(X.box(NWH * WDX + 0.1, 0.04, 0.66, "#f97316", { m: 0.3 }), WX0 - WDX / 2 + NWH * WDX / 2, 0, ZR[3]);
  const wbox = imesh(X, boxG(0.52, 0.1, 0.5), own(X, "#ffffff", { r: 0.7 }), NWH * NLV); wbox.castShadow = true; for (let k = 0; k < NWH * NLV; k++) { wbox.setColorAt(k, cCy); hide(wbox, k); }
  X.tag(wbox, "Зорилтот нөөц = L долоо хоногийн таамаг + аюулгүйн нөөц (улбар шар)", () => { const h = ptrB.hit(wbox); if (!h || !R) return; const k = (h.instanceId / NLV) | 0; X.note(`Ирэх ${k + 1}-р 7 хоног: таамаг ${grp(R.f[NW + k])} ш, зорилтот нөөц ${grp(R.Sh[k])} ш (үүнээс аюулгүйн нөөц ${grp(R.ss)} ш); хайрцаг = ${grp(R.unit)} ш`); });
  const lblW = X.label("", [WX0 + NWH * WDX - 1.2, NLV * LVH + 0.35, ZR[3] + 0.35]);
  const scr = X.screen(5.6, 1.4, { px: 1024, bg: "#0b1220" }); scr.mesh.position.set(0.3, 2.95, -3.6); X.g.add(scr.mesh); X.tag(scr.mesh, "Таамгийн самбар: алдаа, tracking signal, аюулгүйн нөөц");

  const TE = () => NW - clamp(+P.test | 0, 13, 52), prm = () => ({ n: +P.n, a: +P.a, b: +P.b, g: +P.g });
  const pstr = (m, p) => m === "sma" ? `n = ${p.n}` : m === "ses" ? `α ${nf(+p.a, 2)}` : m === "holt" ? `α ${nf(+p.a, 2)}, β ${nf(+p.b, 2)}` : m === "hw" ? `α ${nf(+p.a, 2)}, β ${nf(+p.b, 2)}, γ ${nf(+p.g, 2)}` : "—";
  function compute() {
    y = fcSeries(D, P); const te = TE(), m = P.m in METH ? P.m : "hw", r = fcRun(y, D.hol, te, m, prm(), !!P.hol), tr = fcMet(y, r.f, 52, te), ts = fcMet(y, r.f, te, NW);
    const z = zInv(clamp(+P.sl, 50, 99.99) / 100), sig = tr.rmse, L = clamp(+P.L | 0, 1, 8), ss = Math.max(0, z * sig * Math.sqrt(L)), Sh = [];
    for (let h = 0; h < NH; h++) { let s = 0; for (let k = 0; k < L; k++) s += r.f[NW + Math.min(NH - 1, h + k)]; Sh.push(s + ss); }
    const tsS = []; let rs = 0, sa = 0, n = 0; for (let t = 52; t < NW; t++) { const v = r.f[t]; if (!Number.isFinite(v)) continue; const e = y[t] - v; rs += e; sa += Math.abs(e); n++; tsS.push([t + 1, +(rs / Math.max(1e-9, sa / n)).toFixed(3)]); }
    let mx = 1; for (let t = 0; t < NW; t++) mx = Math.max(mx, y[t]); for (let t = 0; t < NT; t++) if (Number.isFinite(r.f[t])) mx = Math.max(mx, r.f[t]);
    ymax = mx * 1.05; R = { f: r.f, fac: r.fac, m, te, tr, ts, z, sig, ss, L, Sh, tsS, unit: niceU(Math.max(...Sh) / NLV) }; dirtyS = true;
  }
  const hY = (v) => clamp(v / ymax, 0, 1.2) * BH;
  function draw3D() {
    const te = R.te;
    for (let t = 0; t < NW; t++) { const k = (t / 52) | 0, w = t % 52; put(bars, t, xw(w), 0, ZR[k], 1, Math.max(0.005, hY(y[t])), 1); bars.setColorAt(t, D.hol[t] ? cH[D.hol[t]] : t < te ? cTr : cTe); }
    for (let h = 0; h < NH; h++) { const v = R.f[NW + h]; if (an >= 0 && NW + h > an) hide(fb, h); else put(fb, h, xw(h), 0, ZR[3], 1, Math.max(0.005, hY(v)), 1); }
    bars.instanceMatrix.needsUpdate = fb.instanceMatrix.needsUpdate = true; bars.instanceColor.needsUpdate = true;
    drawLines();
    const k = (te / 52) | 0; split.position.set(X0 + (te % 52) * DW, 0, ZR[Math.min(3, k)]);
    nfl = 0; for (let t = 0; t < NT && nfl < 16; t++) { const h = D.hol[t]; if (h === 1 || h === 3 || h === 5) { put(flags, nfl, xw(t % 52), 0, ZR[(t / 52) | 0] + 0.42); flags.setColorAt(nfl, cH[h]); nfl++; } }
    for (let q = nfl; q < 16; q++) hide(flags, q); flags.instanceMatrix.needsUpdate = true; flags.instanceColor.needsUpdate = true;
    const u = R.unit, nS = Math.round(R.ss / u);
    for (let h = 0; h < NWH; h++) { const n = Math.min(NLV, Math.round(R.Sh[h] / u)); for (let l = 0; l < NLV; l++) { const i = h * NLV + l; if (l >= n || (an >= 0 && NW + h > an)) { hide(wbox, i); continue; } put(wbox, i, WX0 + h * WDX, 0.04 + l * LVH, ZR[3]); wbox.setColorAt(i, l < nS ? cSS : cCy); } }
    wbox.instanceMatrix.needsUpdate = true; wbox.instanceColor.needsUpdate = true;
    setL(lblW, `Агуулах: зорилтот нөөц, 1 хайрцаг = ${grp(u)} ш`);
  }
  function drawLines() {
    const lim = an >= 0 ? an : NT;
    lines.forEach((ln, k) => { let m = 0; for (let w = 0; w < 52; w++) { const t = k * 52 + w; if (t >= NT || t > lim) break; const v = R.f[t]; if (!Number.isFinite(v)) continue; ln.a[m * 3] = xw(w); ln.a[m * 3 + 1] = hY(v) + 0.01; ln.a[m * 3 + 2] = ZR[k] + 0.26; m++; } ln.count(m); });
  }
  function drawScr() {
    dirtyS = false; const r = R, tsOk = Math.abs(r.ts.ts) <= 4;
    scr.set((c, W, H) => {
      txt(c, `ТААМАГ · ${METH[r.m].split(" (")[0]}`, 22, 30, { f: F(24, 800), c: "#93c5fd" }); txt(c, `${pstr(r.m, prm())}${P.hol ? " · баяр тэмдэглэсэн" : ""}`, W - 22, 30, { f: F(20, 700), c: "#fde68a", a: "right" });
      const L1 = [["MAPE сургалт / шалгалт", `${nf(r.tr.mape, 1)} / ${nf(r.ts.mape, 1)} %`, "#f8fafc"], ["Bias (шалгалт)", `${nf(r.ts.bias, 1)} ш/7х`, Math.abs(r.ts.bias) > r.ts.mad * 0.5 ? "#fca5a5" : "#e2e8f0"], ["MAD / σ_e", `${nf(r.ts.mad, 1)} / ${nf(r.sig, 1)} ш`, "#e2e8f0"], ["Tracking signal", `${nf(r.ts.ts, 2)} ${tsOk ? "(хэвийн)" : "(|TS| > 4 — хазайлт)"}`, tsOk ? "#86efac" : "#fca5a5"], ["Аюулгүйн нөөц", `${nf(r.z, 2)} × ${nf(r.sig, 0)} × √${r.L} = ${grp(r.ss)} ш`, "#fdba74"]];
      L1.forEach(([n, v, cc], k) => { const yy = 76 + k * 38; txt(c, n, 22, yy, { f: F(19, 600), c: "#94a3b8" }); txt(c, v, 560, yy, { f: F(20, 800), c: cc, a: "right" }); });
      const x0 = 600, x1 = W - 20, y0 = 60, y1 = H - 22, sx = (t) => x0 + (t - 53) / (NW - 53) * (x1 - x0), sy = (v) => (y0 + y1) / 2 - clamp(v, -8, 8) / 8 * (y1 - y0) / 2;
      c.fillStyle = "#14532d"; c.fillRect(x0, sy(4), x1 - x0, sy(-4) - sy(4)); c.strokeStyle = "#334155"; c.lineWidth = 1; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
      c.strokeStyle = "#f59e0b"; c.lineWidth = 2; c.beginPath(); c.moveTo(sx(r.te + 1), y0); c.lineTo(sx(r.te + 1), y1); c.stroke();
      c.strokeStyle = "#f8fafc"; c.lineWidth = 3; c.beginPath(); r.tsS.forEach(([t, v], i) => (i ? c.lineTo(sx(t), sy(v)) : c.moveTo(sx(t), sy(v)))); c.stroke();
      txt(c, "TS (±4)", x0 + 8, y0 + 14, { f: F(17, 800), c: "#86efac" }); txt(c, "шалгалт →", sx(r.te + 1) + 6, y1 - 12, { f: F(16, 700), c: "#fbbf24" });
    });
  }
  function setChart() {
    const cv = P.cv;
    if (cv === "err") {
      X.bars(null); sawErr = true; X.chartCfg({ x: "Долоо хоног", y: "Tracking signal = Σe / MAD", type: "line", series: [{ n: "TS", c: "#0f172a" }], lines: [{ y: 4, n: "+4", c: "#dc2626" }, { y: -4, n: "−4", c: "#dc2626" }, { x: R ? R.te + 0.5 : 130, n: "Сургалт | шалгалт", c: "#f59e0b" }], xr: [52, 157], yr: null, logy: false });
      X.plotSet(0, R ? R.tsS : []); return;
    }
    if (cv === "cmp") {
      X.chartCfg({ x: "Арга", y: "MAPE (шалгалт), %", type: "line", series: [{ n: "MAPE" }], lines: [], xr: null, yr: null, logy: false });
      const te = TE(), list = cmp || Object.keys(METH).map((m) => ({ m, te: fcMet(y, fcRun(y, D.hol, te, m, prm(), !!P.hol).f, te, NW).mape }));
      X.bars(list.map((q) => [METH[q.m].split(" (")[0], +nf(q.te, 2), MCOL[q.m]])); return;
    }
    X.bars(null);
    X.chartCfg({ x: "Долоо хоног", y: "Борлуулалт, ш", type: "line", series: [{ n: "Бодит", c: "#2563eb" }, { n: "Таамаг", c: "#dc2626" }], lines: R ? [{ x: R.te + 0.5, n: "Сургалт | шалгалт", c: "#f59e0b" }, { x: NW + 0.5, n: "Ирээдүй", c: "#7c3aed" }] : [], xr: [1, NT], yr: null, logy: false });
    if (R) { const a = [], b = []; for (let t = 0; t < NW; t++) a.push([t + 1, y[t]]); for (let t = 0; t < NT; t++) if (Number.isFinite(R.f[t])) b.push([t + 1, +R.f[t].toFixed(1)]); X.plotSet(0, a); X.plotSet(1, b); }
  }
  function refresh() { compute(); draw3D(); setChart(); }
  function record(tag) {
    const r = R; X.row([`${METH[r.m]}${P.hol ? " + баяр" : ""}${tag ? ` (${tag})` : ""}`, pstr(r.m, prm()), +nf(r.tr.mape, 2), +nf(r.ts.mape, 2), +nf(r.ts.bias, 1), +nf(r.ts.ts, 2), +nf(r.sig, 1), Math.round(r.ss)]);
    recs[`${r.m}|${P.hol ? 1 : 0}`] = r.ts.mape; X.step(0);
    const has = (m) => recs[`${m}|0`] != null || recs[`${m}|1`] != null;
    if (has("sma") && has("ses")) X.step(1); if (has("holt") || has("hw")) X.step(2);
    if (Object.keys(METH).some((m) => recs[`${m}|0`] != null && recs[`${m}|1`] != null)) X.step(3);
    if (sawErr) X.step(4); if (Object.keys(recs).length >= 3 && r.ss > 0) X.step(5);
  }
  function holNote() {
    const m = R.m, q = (h) => fcMet(y, fcRun(y, D.hol, R.te, m, prm(), h).f, R.te, NW).mape, a = q(false), b = q(true), tw = D.tsw.map((w) => w + 1);
    return `Цагаан сар: ${tw.slice(0, 3).join(", ")}-р 7 хоногт (4-р жил ${tw[3]}-р) — 52 долоо хоногийн улирал түүнийг өмнөх жилийн байрлалд хүлээнэ. Шалгалтын MAPE: тэмдэглээгүй ${nf(a, 1)} % → тэмдэглэсэн ${nf(b, 1)} %.`;
  }
  function rebuild() { D = genFC(seed); cmp = null; an = -1; refresh(); }

  const I = {
    title: "Эрэлтийн таамаг: гулсах дундаж, экспоненциал тэгшитгэл, Холт–Винтерс; MAPE, bias, tracking signal ба аюулгүйн нөөц",
    goal: "3 жилийн долоо хоногийн борлуулалтад <b>SMA, SES, Холт, Холт–Винтерс</b> (үржих улирал) ба улирлын гэнэн аргыг хэрэглэж, α, β, γ-г тохируулах; <b>сургалт ба шалгалтын</b> хэсгээр MAPE, bias, <b>tracking signal</b>-ыг харьцуулах; хөдөлгөөнт баяр (Цагаан сар)-ыг тэмдэглэхийн ач холбогдлыг тогтоох; таамгийн алдааны σ-аас <b>аюулгүйн нөөц</b> ба агуулахын дүүргэлтийг тооцох.",
    kit: ["156 долоо хоногийн борлуулалт (3 жил) + 13 долоо хоногийн таамаг", "Баярын хуанли: Цагаан сар (жил бүр өөр), Наадам, шинэ жил", "Таамгийн 5 арга, параметрийн оновчлол", "Агуулахын тавиур: ирэх 13 долоо хоногийн зорилтот нөөц"],
    theory: "<p><b>SMA:</b> F<sub>t+1</sub> = (y<sub>t</sub> + … + y<sub>t−n+1</sub>)/n. <b>SES:</b> ℓ<sub>t</sub> = α·y<sub>t</sub> + (1 − α)·ℓ<sub>t−1</sub>, F<sub>t+h</sub> = ℓ<sub>t</sub>. <b>Холт:</b> ℓ<sub>t</sub> = α·y<sub>t</sub> + (1 − α)(ℓ<sub>t−1</sub> + b<sub>t−1</sub>), b<sub>t</sub> = β(ℓ<sub>t</sub> − ℓ<sub>t−1</sub>) + (1 − β)·b<sub>t−1</sub>, F<sub>t+h</sub> = ℓ<sub>t</sub> + h·b<sub>t</sub>. <b>Холт–Винтерс (үржих):</b> ℓ<sub>t</sub> = α·y<sub>t</sub>/s<sub>t−m</sub> + (1 − α)(ℓ<sub>t−1</sub> + b<sub>t−1</sub>), s<sub>t</sub> = γ·y<sub>t</sub>/ℓ<sub>t</sub> + (1 − γ)·s<sub>t−m</sub>, F<sub>t+h</sub> = (ℓ<sub>t</sub> + h·b<sub>t</sub>)·s<sub>t+h−m</sub>, m = 52; эхний утгыг эхний 2 жилээс. <b>Улирлын гэнэн:</b> F<sub>t</sub> = y<sub>t−52</sub>.</p>" +
      "<p><b>Сургалт ба шалгалт:</b> параметр (α, β, γ, n) ба баярын үржвэрийг зөвхөн сургалтын хэсгээс тогтооно; шалгалтын хэсэгт параметрийг тогтмол барьж, долоо хоног бүрийн бодит борлуулалтаар төлөвийг шинэчлэн дараагийн долоо хоногийг таамаглана (ажлын горим) — шалгалтын MAPE нь параметрийн «харагдаагүй» өгөгдөл дээрх гүйцэтгэл. Ирэх 13 долоо хоногийг 156-р долоо хоногоос олон алхмаар таамаглана. Хэмжүүр (53-р 7 хоногоос): MAPE = 100/n·Σ|e|/y, bias = Σe/n, MAD = Σ|e|/n, RMSE; e = y − F.</p>" +
      "<p><b>Tracking signal</b> TS = Σe/MAD; |TS| &gt; 4 бол таамаг системтэйгээр хазайсан (bias) — аргыг эсвэл параметрийг шинэчилнэ. <b>Хөдөлгөөнт баяр:</b> Цагаан сар билгийн тооллоор жил бүр өөр долоо хоногт тохиодог тул 52 долоо хоногийн улирлын индекс оргилыг өмнөх жилийн байрлалд «хүлээнэ». Баярыг тэмдэглэхэд сургалтын хэсгээс баяр бүрийн үржвэрийг (y / хөрш 7 хоногийн дундаж) тооцож, цувааг цэвэрлээд, таамаг дээр тухайн жилийн баярын долоо хоногт буцааж үржүүлнэ (баярын үржвэр — сургалтын утга).</p>" +
      "<p><b>Аюулгүйн нөөц:</b> SS = z·σ<sub>e</sub>·√L, σ<sub>e</sub> — нэг алхмын таамгийн алдааны стандарт хазайлт (≈ 1.25·MAD), z = Φ⁻¹(CSL). Агуулахын зорилтот нөөц = ирэх L долоо хоногийн таамаг + SS; таамаг нарийн байх тусам SS ба агуулахын дүүргэлт буурна.</p>",
    safety: "Өгөгдөл нь seed-тэй үүсгэсэн сургалтын цуваа. Бодит таамагт түүхэн өгөгдлийг цэвэрлэж, урамшуулал, үнийн өөрчлөлт, нөөц дууссанаас алдагдсан борлуулалтыг (censored demand) тусгана; таамгийг тогтмол хянаж, tracking signal-ын дохиогоор шинэчилнэ.",
    steps: ["Борлуулалтын 3 жилийн цувааг (улирал, чиг хандлага, баяр) ажиглана", "SMA ба SES-ийг туршиж сургалт/шалгалтын MAPE-ийг бүртгэнэ", "Холт ба Холт–Винтерсийн α, β, γ-г гулсуулж (эсвэл оновчилж) бүртгэнэ", "Баярын оргилыг тэмдэглэж алдааны өөрчлөлтийг харьцуулна", "Tracking signal (±4) ба bias-аар таамгийн хазайлтыг шалгана", "σ_алдаагаар аюулгүйн нөөц ба агуулахын дүүргэлтийг тооцож дүгнэнэ"],
    params: [
      { k: "m", n: "Таамаглах арга", opts: [["sma", "Гулсах дундаж (SMA)"], ["ses", "Энгийн экспоненциал (SES)"], ["holt", "Холт — түвшин + чиг хандлага"], ["hw", "Холт–Винтерс — үржих улирал"], ["snaive", "Улирлын гэнэн (өнгөрсөн жил)"]], v: "hw" },
      { k: "n", n: "SMA цонх n", u: "7 хоног", min: 2, max: 26, step: 1, v: 8 },
      { k: "a", n: "α — түвшин", min: 0.01, max: 1, step: 0.01, v: 0.3 },
      { k: "b", n: "β — чиг хандлага", min: 0, max: 0.5, step: 0.01, v: 0.05 },
      { k: "g", n: "γ — улирал", min: 0, max: 1, step: 0.01, v: 0.2 },
      { k: "test", n: "Шалгах хэсэг (сүүлийн)", u: "7 хоног", min: 13, max: 52, step: 1, v: 52 },
      { k: "hol", n: "Баярын оргилыг тэмдэглэх", bool: true, v: false },
      { k: "noise", n: "Санамсаргүй хэлбэлзэл", u: "%", min: 2, max: 30, step: 1, v: 8 },
      { k: "trend", n: "Чиг хандлага", u: "%/жил", min: -20, max: 40, step: 1, v: 12 },
      { k: "L", n: "Нийлүүлэлтийн хугацаа L", u: "7 хоног", min: 1, max: 8, step: 1, v: 2 },
      { k: "sl", n: "Үйлчилгээний түвшин (CSL)", u: "%", min: 80, max: 99.9, step: 0.1, v: 95 },
      { k: "cv", n: "График", opts: [["ts", "Бодит ба таамаг"], ["err", "Tracking signal"], ["cmp", "Аргуудын харьцуулалт (MAPE)"]], v: "ts" },
    ],
    actions: [{ k: "opt", n: "Параметрийг оновчлох (сургалтын MAPE)", pri: true, icon: "zap" }, { k: "cmp", n: "Бүх аргыг харьцуулах", icon: "board" }, { k: "anim", n: "Долоо хоногоор гүйлгэх", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }],
    chart: { x: "Долоо хоног", y: "Борлуулалт, ш", type: "line", series: [{ n: "Бодит" }, { n: "Таамаг" }] },
    cols: ["Арга", "Параметр", "MAPE сургалт, %", "MAPE шалгалт, %", "Bias, ш/7х", "TS (шалгалт)", "σ_e, ш", "Аюулгүйн нөөц, ш"],
    view: { pos: [0.2, 12.4, 12.6], target: [0.2, 0.5, -0.2] },
    reset() { seed = newSeed(); recs = {}; sawErr = false; rebuild(); X.result(null); },
    onParam(k) {
      if (!D) return;
      if (k === "cv") { setChart(); return; }
      if (["noise", "trend", "m", "hol", "test"].includes(k)) cmp = null;
      refresh();
      if (k === "hol") X.result(`<b>Баярын тэмдэглэгээ ${P.hol ? "асаалттай" : "унтраалттай"}:</b> ${holNote()}`);
    },
    onAction(k) {
      if (!D) return;
      if (k === "opt") {
        const m = R.m; if (m === "snaive") { X.note("Улирлын гэнэн аргад тохируулах параметр алга"); return; }
        const t0 = performance.now(), o = fcOpt(y, D.hol, R.te, m, !!P.hol, prm());
        if (m === "sma") X.setParam("n", o.pr.n); else { X.setParam("a", +nf(o.pr.a, 2)); if (m !== "ses") X.setParam("b", +nf(o.pr.b, 2)); if (m === "hw") X.setParam("g", +nf(o.pr.g, 2)); }
        refresh(); record("оновчилсон"); X.step(2);
        X.note(`${METH[m]}: ${pstr(m, o.pr)} — сургалтын MAPE ${nf(o.mape, 2)} % (${nf(performance.now() - t0, 0)} мс)`);
        X.result(`<b>${METH[m]}, оновчилсон (${pstr(m, o.pr)}):</b> MAPE сургалт ${nf(R.tr.mape, 1)} %, шалгалт ${nf(R.ts.mape, 1)} %; bias ${nf(R.ts.bias, 1)} ш/7х; TS ${nf(R.ts.ts, 2)}${Math.abs(R.ts.ts) > 4 ? " — хазайлттай" : ""}. Сургалтын MAPE-г хэт багасгах нь шалгалтын хэсэгт ажиллахыг баталгаажуулахгүй (хэт тааруулалт).`);
      } else if (k === "cmp") {
        const te = R.te; cmp = Object.keys(METH).map((m) => { const o = m === "snaive" ? { pr: prm() } : fcOpt(y, D.hol, te, m, !!P.hol, prm()), r = fcRun(y, D.hol, te, m, o.pr, !!P.hol), a = fcMet(y, r.f, 52, te), b = fcMet(y, r.f, te, NW); return { m, pr: o.pr, tr: a.mape, te: b.mape, bias: b.bias, ts: b.ts, sig: a.rmse }; });
        const z = zInv(clamp(+P.sl, 50, 99.99) / 100), L = clamp(+P.L | 0, 1, 8);
        cmp.forEach((q) => X.row([`${METH[q.m]}${P.hol ? " + баяр" : ""} (оновчилсон)`, pstr(q.m, q.pr), +nf(q.tr, 2), +nf(q.te, 2), +nf(q.bias, 1), +nf(q.ts, 2), +nf(q.sig, 1), Math.round(z * q.sig * Math.sqrt(L))]));
        const bst = cmp.reduce((a, b) => (b.te < a.te ? b : a)); X.setParam("cv", "cmp"); setChart(); X.step(1); X.step(2);
        X.result(`<b>Аргуудын харьцуулалт (шалгалт ${NW - te} долоо хоног, параметрийг сургалтаар оновчилсон):</b> ${cmp.map((q) => `${METH[q.m].split(" (")[0]} ${nf(q.te, 1)} %`).join("; ")}. Хамгийн бага MAPE — <b>${METH[bst.m]}</b>. ${P.hol ? "" : "Баярыг тэмдэглээгүй тул Цагаан сарын долоо хоногт улирлын аргууд ч алдана."}`);
      } else if (k === "anim") { an = 52; X.act("anim", { n: "Гүйлгэж байна…", on: true }); draw3D(); }
      else if (k === "rec") { record(); X.result(`<b>${METH[R.m]}:</b> MAPE сургалт ${nf(R.tr.mape, 1)} % / шалгалт ${nf(R.ts.mape, 1)} %, bias ${nf(R.ts.bias, 1)} ш/7х, TS ${nf(R.ts.ts, 2)}, σ<sub>e</sub> ${nf(R.sig, 1)} ш → аюулгүйн нөөц ${grp(R.ss)} ш (z ${nf(R.z, 2)}, L ${R.L}). ${holNote()}`); }
      else if (k === "new") { seed = newSeed(); recs = {}; rebuild(); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (!R) return;
      if (an >= 0) { const a0 = an | 0; an += dt * 18; if (an >= NT) { an = -1; X.act("anim", { n: "Долоо хоногоор гүйлгэх", on: false }); X.step(0); draw3D(); } else if ((an | 0) !== a0) draw3D(); }
      if (dirtyS && g6(dt)) drawScr();
    },
    read() {
      if (!R) return []; const r = R;
      return [["Арга", METH[r.m]], ["Сургалт / шалгалт", `${r.te} / ${NW - r.te}`, "7 хоног"], ["MAPE сургалт / шалгалт", `${nf(r.tr.mape, 1)} / ${nf(r.ts.mape, 1)}`, "%"], ["Bias (шалгалт)", nf(r.ts.bias, 1), "ш/7х"], ["MAD (шалгалт)", nf(r.ts.mad, 1), "ш"],
        ["Tracking signal", nf(r.ts.ts, 2)], ["σ_алдаа (сургалт)", nf(r.sig, 1), "ш"], ["Аюулгүйн нөөц", grp(r.ss), "ш"], ["Ирэх 7 хоногийн таамаг", grp(r.f[NW]), "ш"], ["Цагаан сар (4-р жил)", `${D.tsw[3] + 1}-р 7 хоног`]];
    },
    busy: () => an >= 0,
    snap: () => ({ seed }),
    load(s) { if (!s) return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed || !D) { seed = ns; rebuild(); } else refresh(); },
    dispose() { ptrB.off(); },
  };
  return I;
};

L.sim("whs", (X, mode, sub) => (M[mode] || M.recv)(X, sub));
})();
