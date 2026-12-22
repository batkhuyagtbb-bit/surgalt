/* surgalt.mn — лабораторийн хөдөлгүүр «enve»: хүрээлэн буй орчны инженерчлэл (ангилал «enveng», их сургуулийн хөтөлбөр ба байгууламжийн дадлага).
   wq      — Туул голын усны чанар: ЦЦБ-ын гаргалгааны холилт, олон параметрт зонд (pH, DO, EC, булингар), Стритер–Фелпс (CBOD + NBOD,
             О'Коннор–Доббинсийн k2, мөсөн бүрхүүл), УБИ ба MNS 4586 ангилал, зөвшөөрөгдөх БХХ/NH₄ ачаалал
   wtp     — ус цэвэршүүлэх: ламелт тунгаагуур (Хазен–Яо, тунах хурдны лог-хэвийн тархалт), UF мембраны тогтмол урсгалын TMP (Хермиагийн
             4 загвар, буцаан угаалга, CEB), UV тун (LT2ESWTR) ба озоны CT (SWTR), хүйтэн усны зуурамтгай чанар
   wwtp    — бохир ус цэвэрлэх байгууламжийн бүтэн урсгал: сараалж (Киршмер), элс баригч, анхдагч тунгаагуур (Crites–Tchobanoglous),
             A2O (Монод: гетеротроф, нитрификатор, MLE денитрификац, EBPR), хоёрдогч тунгаагуур (SOR, SLR), UV; SRT, масс баланс, лаг
   air     — Улаанбаатарын хотгор: температурын инверс ба холих өндөр, гэр хорооллын талбайн эх үүсвэр (хайрцгийн загвар, 72 цаг),
             салхины сарнай, PM2.5/PM10/SO₂/NO₂/CO, AQI ба MNS 4585, утаа бууруулах хувилбарууд
   soil    — хөрсний зүсэлт (A, B, C), гидрометрийн арга (Стокс, ASTM 152H), текстурын гурвалжин (USDA), Уокли–Блэк, EC 1:5 → ECe,
             баганын туршилт: адвекц–дисперс (Огата–Бэнкс), Kd = Koc·foc, сааталт R
   waste   — ариутгалтай хогийн цэг: давхаргын бүтэц, HELP маягийн сарын усны баланс, суурин дээрх даралт (Жиру), доторлогооны алдагдал
             (Жиру/Бернулли/Дарси), LandGEM (k, L0), хий цуглуулалт ба цахилгаан, ангилан ялгалтын нөлөө
   gis     — DEM → хотгор дүүргэх, D8 чиглэл, хуримтлал, сав газар; Red/NIR → NDVI, газар ашиглалтын ангилал, алдааны матриц (OA, κ),
             жинлэсэн давхаргын экологийн эрсдэлийн индекс (MCDA)
   noise   — хотын дуу чимээ: замын шугаман эх үүсвэр (RLS-90), цэгэн эх үүсвэр, октавын A-жинлэлт, дБ нэмэх, Маэкавагийн хаалт,
             Leq → Lden, дуу чимээний зураглал, хүн амын өртөлт (WHO 2018)
   climate — SSP ялгарал → Жоосын (2013) импульсийн хариу → CO₂ → 5.35·ln(C/C0) → хоёр хайрцгийн температур, TCRE, нүүрстөрөгчийн төсөв;
             Монголын дулаарал, хур тунадас, хуурайшлын индекс, цөлжилт, мөнх цэвдэг
   sys     — хотын борооны ус зайлуулах сүлжээ: IDF, рационал арга, tc, Маннингаар хоолойн диаметр сонгох, ногоон дэд бүтэц,
             хуримтлуур сав (түвшний чиглүүлэлт), давтамжийн хувилбар ба жилийн дундаж үерийн эзэлхүүн
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; байгууламжийг масштабтай диорамаар харуулж, тооцоог бодит SI нэгжээр хийнэ.
   Кадр бүрд геометр/материал үүсгэхгүй; талбайн (GIS, агаар, дуу чимээ) өнгө — vertex color; санамсаргүй тоо — seed-тэй mulberry32. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : d; };
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const grp = (v) => Number.isFinite(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const r2 = (v, d = 2) => +fin(v).toFixed(d);
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.7, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.vc) m.vertexColors = true; return m;
};
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна; f.g() — стандарт хэвийн
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
// erfc — A&S 7.1.26 (|ε| < 1.5e-7); dbs — децибелийн энергийн нийлбэр
function erfc(x) { const z = Math.abs(x), t = 1 / (1 + 0.3275911 * z), y = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-z * z); return x >= 0 ? y : 2 - y; }
const dbs = (a) => { let s = 0; for (const v of a) if (Number.isFinite(v)) s += Math.pow(10, v / 10); return s > 0 ? 10 * Math.log10(s) : -99; };
// хоёр хэмжээст шуугиан (утгын тор + smoothstep) — DEM, талбайн процедур
function vnoise(r, n = 33) {
  const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = r();
  return (x, y) => { x = clamp(x, 0, n - 1.001); y = clamp(y, 0, n - 1.001); const i = x | 0, j = y | 0, fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = g[j * n + i], b = g[j * n + i + 1], c = g[(j + 1) * n + i], d = g[(j + 1) * n + i + 1]; return lerp(lerp(a, b, sx), lerp(c, d, sx), sy); };
}

/* ---------- 2D канвас ---------- */
const FT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || FT(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#e2e8f0"; c.fillText(s, x, y, o.mw); }
// spark — жижиг муруй (дэлгэцэн дээр): arr — утгууд, [lo, hi] — муж
function spark(c, x, y, w, h, arr, col, lo, hi, n = arr.length) {
  if (n < 2) return; c.strokeStyle = col; c.lineWidth = 3; c.beginPath();
  for (let i = 0; i < n; i++) { const px = x + i / (n - 1) * w, py = y + h - clamp((fin(arr[i]) - lo) / (hi - lo || 1), 0, 1) * h; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
}

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
const cylG = (r, h, x = 0, y = 0, z = 0, seg = 16, rb) => { const g = new T.CylinderGeometry(r, rb ?? r, h, seg); g.translate(x, y + h / 2, z); return g; };
// mergeG — хэд хэдэн геометрийг нэг болгоно (нэг draw call)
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
const mesh = (X, geo, mt, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mt); m.position.set(x, y, z); X.g.add(m); return m; };
// урьдчилан хуваарилсан буфертэй шугам: set([[x,y,z],…])
function pline(X, n, hex, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const ln = new T.Line(g, new T.LineBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, toneMapped: false })); ln.frustumCulled = false; ln.renderOrder = 2; (o.parent || X.g).add(ln);
  return { ln, set(pts) { const m = Math.min(n, pts.length); for (let i = 0; i < m; i++) { a[i * 3] = pts[i][0]; a[i * 3 + 1] = pts[i][1]; a[i * 3 + 2] = pts[i][2]; } g.attributes.position.needsUpdate = true; g.setDrawRange(0, m); } };
}
// хөлтэй дэлгэц (X.screen): {g, scr}
function stand(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.z = -0.06; g.add(leg); const ft = X.box(Math.min(1.2, w * 0.5), 0.04, 0.5, "#334155"); ft.position.z = -0.06; g.add(ft); }
  return { g, scr };
}
// өнгөний шатлал: pal(X, ["#..",…], n) → (t ∈ [0,1]) → THREE.Color (дахин ашиглагдана — өөрчилж болохгүй)
function pal(X, stops, n = 48) {
  const cs = stops.map((h) => X.col(h)), out = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1) * (cs.length - 1), k = Math.min(cs.length - 2, Math.floor(t)); out.push(cs[k].clone().lerp(cs[k + 1], t - k)); }
  return (t) => out[clamp(Math.round(fin(t) * (n - 1)), 0, n - 1)];
}
const HEAT = ["#1e3a8a", "#0ea5e9", "#22c55e", "#facc15", "#ef4444", "#7f1d1d"];
// field — газрын гадаргуу / талбай: nx×nz зангилаа (j нь −z → +z), vertex color; setH((i,j) → y), paint((i,j) → Color)
function field(X, nx, nz, w, d, o = {}) {
  const geo = new T.PlaneGeometry(w, d, nx - 1, nz - 1); geo.rotateX(-Math.PI / 2);
  const n = nx * nz, ca = new Float32Array(n * 3).fill(0.5), pa = geo.attributes.position; geo.setAttribute("color", new T.BufferAttribute(ca, 3));
  const m = new T.Mesh(geo, own(X, "#ffffff", { r: o.r ?? 0.95, op: o.op, vc: true })); m.position.set(o.x || 0, o.y || 0, o.z || 0); m.receiveShadow = true; (o.parent || X.g).add(m);
  const S = { mesh: m, geo, nx, nz, n, w, d, pa,
    X: (i) => (o.x || 0) - w / 2 + i * w / (nx - 1), Z: (j) => (o.z || 0) - d / 2 + j * d / (nz - 1),
    setH(fn) { for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) pa.setY(j * nx + i, fin(fn(i, j))); pa.needsUpdate = true; geo.computeVertexNormals(); },
    paint(fn) { for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const c = fn(i, j), k = (j * nx + i) * 3; ca[k] = c.r; ca[k + 1] = c.g; ca[k + 2] = c.b; } geo.attributes.color.needsUpdate = true; } };
  return S;
}
// cloud — Points бөөмс: a — байрлалын буфер, ca — өнгө (o.vc); upd(m) — эхний m бөөмсийг харуулна
function cloud(X, n, hex, size, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3));
  let ca = null; if (o.vc) { ca = new Float32Array(n * 3).fill(1); g.setAttribute("color", new T.BufferAttribute(ca, 3)); }
  const p = new T.Points(g, new T.PointsMaterial({ color: X.col(hex), size, sizeAttenuation: true, transparent: true, opacity: o.op ?? 0.85, depthWrite: false, vertexColors: !!o.vc }));
  p.frustumCulled = false; p.renderOrder = 3; (o.parent || X.g).add(p);
  return { p, a, ca, n, upd(m = n) { g.setDrawRange(0, clamp(m | 0, 0, n)); g.attributes.position.needsUpdate = true; if (ca) g.attributes.color.needsUpdate = true; } };
}
// ptrTrack — сүүлийн даралтын туяагаар объектыг огтолж цэгийг олно (талбай дээр дарж сонгох)
function ptrTrack(X) {
  const P = { e: null, rc: new T.Raycaster() }, h = (e) => { P.e = { clientX: e.clientX, clientY: e.clientY }; };
  addEventListener("pointerdown", h, true); addEventListener("pointerup", h, true);
  P.hit = (obj) => { if (!P.e) return null; const r = X.ray(P.e); if (!r) return null; P.rc.ray.copy(r); return P.rc.intersectObject(obj, false)[0] || null; };
  P.off = () => { removeEventListener("pointerdown", h, true); removeEventListener("pointerup", h, true); };
  return P;
}

const M = {};

/* ======================= wq — Туул голын усны чанар: зонд, Стритер–Фелпс, УБИ ======================= */
M.wq = (X) => {
  const P = X.p;
  const K0 = -8, K1 = 60, X0 = -7.3, X1 = 7.5, wx = (km) => X0 + (km - K0) / (K1 - K0) * (X1 - X0), kmx = (x) => K0 + (x - X0) / (X1 - X0) * (K1 - K0);
  const zc = (x) => 0.3 * Math.sin(x * 0.42 + 0.7), BW = 0.8, YB = 0.4, NS = 241, PF = Math.pow(1 - 2.25577e-5 * 1300, 5.25588);
  // УБИ (усны бохирдлын индекс, 3 үзүүлэлт) ба ангилал — сургалтын хялбаршуулалт; хэм хэмжээ MNS 4586 (сургалтын утга)
  const CLS = [[0.3, "I — маш цэвэр", "#1d4ed8"], [1, "II — цэвэр", "#0891b2"], [2.5, "III — бага бохирдолтой", "#16a34a"], [4, "IV — бохирдолтой", "#ca8a04"], [6, "V — бохир", "#ea580c"], [1e9, "VI — маш бохир", "#dc2626"]];
  const clsOf = (w) => CLS.find((c) => w <= c[0]) || CLS[5];
  const wqi = (d, b, n) => (6 / Math.max(d, 0.5) + b / 3 + n / 0.5) / 3;
  const dpal = pal(X, ["#7f1d1d", "#dc2626", "#f59e0b", "#a3e635", "#22c55e", "#0ea5e9", "#1d4ed8"], 64), cIce = X.col("#e0f2fe"), cBr = X.col("#6b4f2a"), cTmp = new T.Color();
  const cG = X.col("#7d9a50"), cS = X.col("#c9b27c"), cB = X.col("#5b4a36"), cSn = X.col("#eef2f6"), cSnB = X.col("#cbd5e1");
  let seed = 1, R = null, meas = [], sw = null, sm = 0, mv = false, bx = wx(10), dirtyS = true, dirtyW = true;
  const g8 = gate(8), g5 = gate(5);

  // DO ханалт (Benson–Krause, APHA 4500-O G) × 1300 м-ийн даралтын харьцаа
  const dosat = (t) => { const a = t + 273.15; return Math.exp(-139.34411 + 1.575701e5 / a - 6.642308e7 / a ** 2 + 1.2438e10 / a ** 3 - 8.621949e11 / a ** 4) * PF; };
  const sp = (k, k2, L0, t) => Math.abs(k2 - k) < 1e-6 ? k * L0 * t * Math.exp(-k * t) : k * L0 / (k2 - k) * (Math.exp(-k * t) - Math.exp(-k2 * t));
  const opt = () => ({ season: P.season, Qr: num(P.Qr, 0.5, 80, 14), T: num(P.T, 0, 30, 16), Qw: num(P.Qw, 0.1, 5, 1.9), BOD: num(P.BOD, 1, 400, 40), NH: num(P.NH, 0, 60, 18), k1: num(P.k1, 0.05, 1, 0.3), u: num(P.u, 0.05, 3, 0.45), H: num(P.H, 0.2, 5, 0.9) });
  function run(o) {
    const win = o.season === "win", Q = o.Qr + o.Qw, Tm = (o.Qr * o.T + o.Qw * (win ? 11 : 19)) / Q, f5 = 1 - Math.exp(-5 * o.k1);
    const L0 = (o.Qr * 2 / f5 + o.Qw * o.BOD / f5) / Q, N0 = (o.Qr * 0.08 + o.Qw * o.NH) / Q, cs = dosat(Tm), dor = dosat(o.T) * (win ? 0.8 : 0.95);
    const do0 = (o.Qr * dor + o.Qw * 3.5) / Q, D0 = Math.max(0, cs - do0), kd = o.k1 * Math.pow(1.047, Tm - 20), kn = 0.25 * Math.pow(1.08, Tm - 20);
    const k2o = 3.93 * Math.sqrt(o.u) / Math.pow(o.H, 1.5) * Math.pow(1.024, Tm - 20), k2 = k2o * (win ? 0.05 : 1);
    const r = { win, o, Q, Tm, L0, N0, cs, dor, do0, D0, kd, kn, k2, k2o, f5, B: Q / (o.u * o.H), ecr: win ? 420 : 280, phr: win ? 7.6 : 7.9, tbr: win ? 4 : 25,
      DO: new Float32Array(NS), B5: new Float32Array(NS), NH: new Float32Array(NS), WI: new Float32Array(NS), mi: 0 };
    r.ec = (o.Qr * r.ecr + o.Qw * 1100) / Q; r.ph0 = (o.Qr * r.phr + o.Qw * 7.2) / Q; r.tb0 = (o.Qr * r.tbr + o.Qw * 14) / Q;
    for (let i = 0; i < NS; i++) {
      const t = i * 60 / (NS - 1) * 1000 / o.u / 86400, D = sp(kd, k2, L0, t) + sp(kn, k2, 4.57 * N0, t) + D0 * Math.exp(-k2 * t);
      r.DO[i] = Math.max(0, cs - D); r.B5[i] = L0 * Math.exp(-kd * t) * f5; r.NH[i] = N0 * Math.exp(-kn * t); r.WI[i] = wqi(r.DO[i], r.B5[i], r.NH[i]); if (r.DO[i] < r.DO[r.mi]) r.mi = i;
    }
    r.xc = r.mi * 60 / (NS - 1); r.tc = r.xc * 1000 / o.u / 86400; r.dmin = r.DO[r.mi]; return r;
  }
  // станц дээрх утга (km < 0 — гаргалгаанаас дээш, цэвэр ус)
  function at(r, km) {
    if (km < 0) { const d = r.dor; const cs = dosat(r.o.T); return { km, cs, T: r.o.T, pH: r.phr, DO: d, sat: d / cs * 100, EC: r.ecr, TB: r.tbr, B5: 2, NH: 0.08, WI: wqi(d, 2, 0.08) }; }
    const f = clamp(km / 60, 0, 1) * (NS - 1), i = Math.min(NS - 2, f | 0), u = f - i, I = (a) => lerp(a[i], a[i + 1], u), t = km * 1000 / r.o.u / 86400;
    const d = I(r.DO); return { km, cs: r.cs, T: r.Tm, pH: r.ph0 + (r.phr - r.ph0) * (1 - Math.exp(-r.k2o * t)), DO: d, sat: d / r.cs * 100, EC: r.ec, TB: r.tb0 * Math.exp(-0.5 * t), B5: I(r.B5), NH: I(r.NH), WI: I(r.WI) };
  }

  /* ---- 3D: Туул голын хөндий, ЦЦБ, гүүр, зонд ---- */
  const gnd = field(X, 80, 30, 16.2, 7, { r: 1 });
  const hgt = (x, z) => { const dz = Math.abs(z - zc(x)); return YB + (dz < BW ? -0.34 * (1 - (dz / BW) ** 2) : 0.02 + 0.22 * clamp((dz - BW) / 2.4, 0, 1) ** 1.5 * (1 + 0.35 * Math.sin(x * 1.3) * Math.cos(z * 1.7))); };
  gnd.setH((i, j) => hgt(gnd.X(i), gnd.Z(j)));
  const wat = field(X, 140, 5, 16, 1, { r: 0.25, op: 0.9 }); wat.mesh.renderOrder = 1;
  for (let j = 0; j < 5; j++) for (let i = 0; i < 140; i++) { const k = j * 140 + i, x = wat.pa.getX(k); wat.pa.setZ(k, zc(x) + (j / 4 - 0.5) * 2 * BW * 0.93); wat.pa.setY(k, YB - 0.07); }
  wat.pa.needsUpdate = true; wat.geo.computeVertexNormals();
  const NP = isLow() ? 150 : 360, fl = cloud(X, NP, "#f8fafc", 0.06, { op: 0.75 }), fr = rng(77);
  for (let i = 0; i < NP; i++) { const x = lerp(X0, X1, fr()); fl.a[i * 3] = x; fl.a[i * 3 + 1] = YB - 0.05; fl.a[i * 3 + 2] = zc(x) + (fr() - 0.5) * 1.3 * BW; } fl.upd();
  // ЦЦБ (Төв цэвэрлэх байгууламж) — тунгаагуурууд, гаргалгааны хоолой; хот
  const xo = wx(0), zo = zc(xo) - BW;
  const conc = own(X, "#a8a29e", { r: 0.8 }), plantG = []; for (let k = 0; k < 3; k++) plantG.push(cylG(0.42, 0.18, xo - 1.6 + k * 0.95, YB + 0.05, -2.55, 24)); plantG.push(boxG(1.8, 0.16, 0.6, xo - 0.7, YB + 0.05, -1.75), boxG(0.5, 0.45, 0.4, xo + 0.75, YB + 0.05, -2.55), boxG(0.22, 0.25, 0.3, xo, YB - 0.1, zo - 0.15));
  const sk = []; sk.push(boxG(16.2, YB + 0.22, 0.04, 0, 0, 3.48), boxG(16.2, YB + 0.22, 0.04, 0, 0, -3.48), boxG(0.04, YB, 7, -8.08, 0, 0), boxG(0.04, YB, 7, 8.08, 0, 0)); mesh(X, mergeG(sk), own(X, "#7c5f3f", { r: 1 }));
  mesh(X, mergeG(plantG), conc);
  const pondT = own(X, "#6b7d5e", { r: 0.3 }), pg = []; for (let k = 0; k < 3; k++) pg.push(cylG(0.38, 0.02, xo - 1.6 + k * 0.95, YB + 0.21, -2.55, 24)); pg.push(boxG(1.7, 0.02, 0.5, xo - 0.7, YB + 0.19, -1.75)); mesh(X, mergeG(pg), pondT);
  const pipe = X.cyl(0.06, 0.06, 0.9, "#57534e", { m: 0.3 }); pipe.rotation.x = Math.PI / 2; X.add(pipe, xo, YB + 0.04, zo - 0.75);
  X.tag(pipe, "ЦЦБ-ын гаргалгааны хоолой", () => X.note(`Гаргалгаа: ${nf(P.Qw, 2)} м³/с, БХХ₅ ${nf(P.BOD, 0)} мг/л (${grp(P.BOD * P.Qw * 86.4)} кг/хоног), NH₄-N ${nf(P.NH, 1)} мг/л`));
  const cityG = [], cr = rng(5); for (let k = 0; k < 14; k++) cityG.push(boxG(0.22 + cr() * 0.2, 0.3 + cr() * 0.9, 0.2 + cr() * 0.15, -7.4 + k * 0.24 + cr() * 0.1, YB + 0.1, -2.3 - cr() * 0.9));
  mesh(X, mergeG(cityG), own(X, "#cbd5e1", { r: 0.6 }));
  X.label("Улаанбаатар", [-6, 1.8, -2.8]); X.label("ЦЦБ", [xo - 0.8, 1.3, -2.5]);
  for (let km = 0; km <= 60; km += 10) { const t = X.text(km + " км", { w: 0.7, size: 44, color: "#0f172a", bg: "rgba(255,255,255,0.85)" }); t.rotation.x = -1.0; X.add(t, wx(km), YB + 0.34, zc(wx(km)) + BW + 0.75); t.rotation.x = -1.0; }
  // гүүр + зонд (олон параметрт)
  const br = new T.Group(); X.add(br, bx, 0, 0);
  br.add(new T.Mesh(boxG(0.34, 0.05, 2.5, 0, 0.42, 0), own(X, "#78716c", { m: 0.3 })));
  const brM = own(X, "#475569", { m: 0.5 }), brG = mergeG([boxG(0.03, 0.18, 2.5, -0.15, 0.47, 0), boxG(0.03, 0.18, 2.5, 0.15, 0.47, 0), cylG(0.06, 0.45, 0, -0.03, -1.1), cylG(0.06, 0.45, 0, -0.03, 1.1), boxG(0.18, 0.16, 0.18, 0, 0.47, 0)]);
  br.add(new T.Mesh(brG, brM));
  const cab = X.cyl(0.008, 0.008, 1, "#111827"); br.add(cab);
  const sonde = new T.Group(); sonde.add(X.cyl(0.04, 0.04, 0.18, "#1e3a8a", { m: 0.4 })); const guard = X.cyl(0.05, 0.05, 0.07, "#94a3b8", { m: 0.6, op: 0.6 }); guard.position.y = -0.03; sonde.add(guard); br.add(sonde);
  X.tag(br, "Гүүр ба олон параметрт зонд — дарж хэмжинэ", () => measure());
  const NF = 30, pole = imesh(X, new T.CylinderGeometry(0.015, 0.015, 0.5, 6).translate(0, 0.25, 0), own(X, "#334155"), NF), flag = imesh(X, new T.BoxGeometry(0.2, 0.12, 0.01).translate(0.1, 0.43, 0), own(X, "#ffffff", { r: 0.6 }), NF); for (let i = 0; i < NF; i++) { flag.setColorAt(i, cIce); hide(pole, i); hide(flag, i); }
  const { g: sg, scr } = stand(X, 5.4, 2.05, 0.95, { px: 1024 }); X.add(sg, 3.9, YB + 0.2, -3.05);
  const posBridge = () => { br.position.set(bx, YB, zc(bx)); br.rotation.y = -Math.atan(0.3 * 0.42 * Math.cos(bx * 0.42 + 0.7)); };
  function sondeY(f) { const y = lerp(0.22, -0.27, clamp(f, 0, 1)); sonde.position.y = y; cab.scale.y = Math.max(0.01, 0.42 - y - 0.18); cab.position.y = y + 0.18; }

  function paint() {
    const win = R.win, ice = (x) => win && (kmx(x) < -0.4 || kmx(x) > 2.5);
    gnd.paint((i, j) => { const x = gnd.X(i), z = gnd.Z(j), dz = Math.abs(z - zc(x)); return cTmp.copy(win ? (dz < BW ? cSnB : cSn) : dz < BW * 0.9 ? cB : dz < BW + 0.35 ? cS : cG); });
    wat.paint((i, j) => { const x = wat.pa.getX(j * 140 + i), km = kmx(x), v = at(R, km), side = km >= 0 && km < 4 ? (j < 2 ? 1 - km / 4 : 0) : 0; cTmp.copy(dpal(clamp(v.DO / 9, 0, 1)));
      if (side) cTmp.lerp(cBr, 0.55 * side); if (ice(x)) cTmp.lerp(cIce, 0.62); return cTmp; });
    fl.p.visible = !win;
  }
  function drawScr() {
    dirtyS = false; const v = sm || sw ? null : meas[meas.length - 1], km = sw ? sw.km : num(P.st, 0, 60, 0), s = at(R, km), cl = clsOf(s.WI);
    scr.set((c, W, H) => {
      txt(c, "Олон параметрт зонд — Туул гол", 24, 26, { f: FT(24), c: "#7dd3fc" }); txt(c, `Станц ${nf(km, 1)} км (ЦЦБ-ын гаргалгаанаас)`, 24, 60, { f: FT(19, 600), c: "#cbd5e1" });
      const L = [["T", nf(s.T, 1), "°C"], ["pH", nf(s.pH, 2), ""], ["DO", nf(s.DO, 2), `мг/л  ${nf(s.sat, 0)} %`], ["EC", nf(s.EC, 0), "мкС/см"], ["Булингар", nf(s.TB, 1), "NTU"], ["БХХ₅", nf(s.B5, 1), "мг/л"], ["NH₄-N", nf(s.NH, 2), "мг/л"]];
      L.forEach(([a, b, u], k) => { const y = 100 + k * 36; txt(c, a, 30, y, { f: FT(21, 600), c: "#94a3b8" }); txt(c, b, 270, y, { f: FT(26), c: a === "DO" && s.DO < 6 ? "#f87171" : "#f8fafc", a: "right" }); txt(c, u, 284, y, { f: FT(18, 600), c: "#94a3b8" }); });
      c.fillStyle = cl[2]; rr(c, 24, H - 54, 430, 40, 10); c.fill(); txt(c, `УБИ ${nf(s.WI, 2)} · ${cl[1]}`, 36, H - 34, { f: FT(21), c: "#fff", mw: 410 });
      // хөндлөн огтлол
      const ox = 500, ow = W - ox - 24, B = R.B, Hm = R.o.H, oy = 110, oh = 150; txt(c, `Хөндлөн огтлол: B ≈ ${nf(B, 1)} м, H = ${nf(Hm, 2)} м, u = ${nf(R.o.u, 2)} м/с`, ox, 30, { f: FT(19), c: "#e2e8f0", mw: ow });
      txt(c, `Q = ${nf(R.Q, 1)} м³/с · k₁ ${nf(R.kd, 3)} · k₂ ${nf(R.k2, 2)} хон⁻¹${R.win ? " (мөс)" : ""}`, ox, 62, { f: FT(18, 600), c: "#cbd5e1", mw: ow });
      c.fillStyle = "#5b4a36"; c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + ow * 0.12, oy + oh); c.lineTo(ox + ow * 0.88, oy + oh); c.lineTo(ox + ow, oy); c.lineTo(ox + ow, oy + oh + 20); c.lineTo(ox, oy + oh + 20); c.fill();
      c.fillStyle = R.win ? "#bae6fd" : "#0ea5e9"; c.beginPath(); c.moveTo(ox + ow * 0.03, oy + 8); c.lineTo(ox + ow * 0.12, oy + oh); c.lineTo(ox + ow * 0.88, oy + oh); c.lineTo(ox + ow * 0.97, oy + 8); c.fill();
      if (R.win) { c.fillStyle = "#f1f5f9"; c.fillRect(ox + ow * 0.03, oy + 2, ow * 0.94, 12); }
      for (let k = 1; k < 6; k++) { const x = ox + ow * (0.12 + 0.76 * k / 6); c.strokeStyle = "rgba(255,255,255,0.6)"; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(x, oy + 10); c.lineTo(x, oy + oh); c.stroke(); } c.setLineDash([]);
      c.fillStyle = "#1e3a8a"; c.fillRect(ox + ow * 0.5 - 7, oy + oh * 0.55, 14, 34);
      txt(c, `DOmin ${nf(R.dmin, 2)} мг/л · xc ${nf(R.xc, 1)} км · tc ${nf(R.tc, 2)} хон`, ox, H - 70, { f: FT(20), c: R.dmin < 6 ? "#fca5a5" : "#86efac", mw: ow });
      txt(c, v ? `Сүүлийн хэмжилт: ${nf(v.km, 1)} км — DO ${nf(v.DO, 2)} мг/л` : sw ? "Цуваа хэмжилт явж байна…" : `Хэмжилт: ${meas.length}`, ox, H - 34, { f: FT(18, 600), c: "#cbd5e1", mw: ow });
    });
  }
  function setChart() {
    const cv = P.cv, s0 = [], s1 = [], m = meas.slice().sort((a, b) => a.km - b.km), step = 2;
    const up = at(R, -1); for (const k of [-8, -0.01]) s0.push([k, cv === "do" ? up.DO : cv === "bod" ? up.B5 : up.WI]);
    if (cv === "do") {
      X.chartCfg({ x: "Зай гаргалгаанаас, км", y: "Ууссан хүчилтөрөгч DO, мг/л", type: "line", series: [{ n: "DO — загвар", c: "#0284c7" }, { n: "DO — зонд", c: "#dc2626" }, { n: "Ханалт Cs", c: "#94a3b8" }], xr: [-8, 60], yr: [0, Math.ceil(Math.max(R.cs, R.dor) + 1)],
        lines: [{ y: 6, n: "MNS 4586: ≥ 6 мг/л (сургалтын)", c: "#16a34a" }, { x: r2(R.xc, 1), n: "xc", c: "#7c3aed" }] });
      for (let i = 0; i < NS; i += step) s0.push([r2(i * 60 / (NS - 1), 2), r2(R.DO[i], 3)]); X.plotSet(0, s0); X.plotSet(1, m.map((q) => [q.km, q.DO])); X.plotSet(2, [[-8, r2(dosat(P.T), 2)], [0, r2(R.cs, 2)], [60, r2(R.cs, 2)]]);
    } else if (cv === "bod") {
      X.chartCfg({ x: "Зай гаргалгаанаас, км", y: "мг/л", type: "line", series: [{ n: "БХХ₅ — загвар", c: "#a16207" }, { n: "БХХ₅ — лаб", c: "#dc2626" }, { n: "NH₄-N — загвар", c: "#7c3aed" }], xr: [-8, 60], yr: null, lines: [{ y: 3, n: "БХХ₅ 3 мг/л", c: "#16a34a" }, { y: 0.5, n: "NH₄-N 0.5", c: "#9333ea" }] });
      for (let i = 0; i < NS; i += step) s0.push([r2(i * 60 / (NS - 1), 2), r2(R.B5[i], 3)]); X.plotSet(0, s0); X.plotSet(1, m.map((q) => [q.km, q.B5]));
      const s2 = [[-8, 0.08], [-0.01, 0.08]]; for (let i = 0; i < NS; i += step) s2.push([r2(i * 60 / (NS - 1), 2), r2(R.NH[i], 3)]); X.plotSet(2, s2);
    } else {
      X.chartCfg({ x: "Зай гаргалгаанаас, км", y: "УБИ", type: "line", series: [{ n: "УБИ — загвар", c: "#ea580c" }, { n: "УБИ — хэмжилт", c: "#dc2626" }], xr: [-8, 60], yr: null, lines: CLS.slice(0, 5).map((c) => ({ y: c[0], n: c[1].split(" — ")[0], c: c[2] })) });
      for (let i = 0; i < NS; i += step) s0.push([r2(i * 60 / (NS - 1), 2), r2(R.WI[i], 3)]); X.plotSet(0, s0); X.plotSet(1, m.map((q) => [q.km, q.WI]));
    }
  }
  function refresh() { R = run(opt()); dirtyW = dirtyS = true; setChart(); }
  function measure(km = num(P.st, 0, 60, 0)) {
    if (meas.length >= 40) { X.note("40 хүртэл станц хэмжинэ — «Станцуудыг арилгах»"); return; }
    const r = rng((seed ^ Math.imul(meas.length + 1, 2654435761)) >>> 0), s = at(R, km), n = (sd) => r.g() * sd;
    const q = { km: r2(km, 1), DO: r2(Math.max(0, s.DO + n(0.08)), 2), B5: r2(Math.max(0, s.B5 * (1 + n(0.07))), 2), NH: r2(Math.max(0, s.NH * (1 + n(0.05))), 3) }; q.WI = r2(wqi(q.DO, q.B5, q.NH), 2);
    meas.push(q); const cl = clsOf(q.WI);
    X.row([q.km, r2(s.T + n(0.05), 1), r2(s.pH + n(0.02), 2), q.DO, r2(q.DO / s.cs * 100, 0), Math.round(s.EC + n(6)), r2(s.TB * (1 + n(0.05)), 1), q.B5, q.NH, q.WI, cl[1]]);
    sm = sw ? 0 : 1.4; flags(); setChart(); dirtyS = true; X.step(1); if (meas.length >= 6) X.step(2);
  }
  function flags() { for (let i = 0; i < NF; i++) { const q = meas[i]; if (!q) { hide(pole, i); hide(flag, i); continue; } const x = wx(q.km), z = zc(x) - BW - 0.25; put(pole, i, x, hgt(x, z), z); put(flag, i, x, hgt(x, z), z); flag.setColorAt(i, X.col(clsOf(q.WI)[2])); }
    pole.instanceMatrix.needsUpdate = flag.instanceMatrix.needsUpdate = true; if (flag.instanceColor) flag.instanceColor.needsUpdate = true; }
  function summary() {
    const m = meas.filter((q) => q.km >= 0); if (!m.length) return; const lo = m.reduce((a, b) => (b.DO < a.DO ? b : a)), ok = R.dmin >= 6;
    X.result(`<b>DO-ийн уналтын муруй:</b> зондоор хамгийн бага DO ${nf(lo.DO, 2)} мг/л (${nf(lo.km, 1)} км); загварын критик цэг xc = ${nf(R.xc, 1)} км, tc = ${nf(R.tc, 2)} хоног, DOmin = ${nf(R.dmin, 2)} мг/л (Cs = ${nf(R.cs, 2)} мг/л, 1300 м).
      Холилтын дараа L₀ = ${nf(R.L0, 1)} мг/л, NBOD₀ = ${nf(4.57 * R.N0, 1)} мг/л, f = k₂/k₁ = ${nf(R.k2 / R.kd, 1)}. ${ok ? "MNS 4586-ийн DO ≥ 6 мг/л шаардлагыг хангана." : "<b>DO 6 мг/л-ээс доош унаж байна</b> — ачааллыг бууруулах шаардлагатай."} ${R.win ? "Өвөл мөсөн бүрхүүлийн доор агааржилт бараг зогсдог тул уналт урт замд үргэлжилнэ." : ""}`);
    X.step(3); X.step(4);
  }
  function tmdl() {
    const o = opt(), lim = 6, dm = (b, n) => run(Object.assign({}, o, { BOD: b, NH: n })).dmin; let txt2 = "";
    if (dm(5, o.NH) < lim) {
      if (dm(5, 0.5) < lim) txt2 = "БХХ₅ ба NH₄-N-ийг хамгийн бага түвшинд хүргэсэн ч DO 6 мг/л-ээс доош — голын шингэлэлт/агааржилт хангалтгүй (өвлийн мөс, бага зарцуулалт).";
      else { let a = 0.5, b = 60; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (dm(5, m) >= lim) a = m; else b = m; } txt2 = `NH₄-N-ийн ачаалал шийдвэрлэх хүчин зүйл: БХХ₅ = 5 мг/л үед NH₄-N ≤ <b>${nf(a, 1)} мг/л</b> (${grp(a * o.Qw * 86.4)} кг/хоног) — нитрификацтай цэвэрлэгээ шаардлагатай.`; }
    } else { let a = 5, b = 400; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (dm(m, o.NH) >= lim) a = m; else b = m; } txt2 = `Одоогийн NH₄-N ${nf(o.NH, 1)} мг/л үед гаргалгааны БХХ₅ ≤ <b>${nf(a, 1)} мг/л</b> буюу ${grp(a * o.Qw * 86.4)} кг/хоног (одоо ${grp(o.BOD * o.Qw * 86.4)} кг/хоног).`; }
    X.result(`<b>Зөвшөөрөгдөх ачаалал (DOmin ≥ ${lim} мг/л, хоёр хуваах арга):</b> ${txt2} Аюулгүйн нөөц (MOS) 10–20 %-ийг нэмж тооцно.`); X.step(5);
  }

  return {
    title: "Туул голын усны чанар: олон параметрт зонд, Стритер–Фелпсийн DO уналт, УБИ ба MNS 4586",
    goal: "Улаанбаатарын Төв цэвэрлэх байгууламжийн (ЦЦБ) гаргалгаа Туул голд нийлэх хэсгээс доош 60 км-т <b>олон параметрт зондоор</b> pH, DO, EC, булингар, температур хэмжиж, БХХ₅ ба NH₄-N-ийн дээж авах; <b>Стритер–Фелпсийн</b> (CBOD + NBOD) загвараар DO-ийн уналтын муруй, критик цэгийг тогтоож, усны бохирдлын индекс (УБИ)-ээр ангилах; зун ба <b>өвлийн мөсөн бүрхүүлтэй</b> нөхцөлийг харьцуулж, зөвшөөрөгдөх ачааллыг тооцох.",
    kit: ["Олон параметрт зонд (pH, DO оптик, EC, булингар, T) — кабелтай", "Хэмжилтийн гүүр ба өргөх эргүүлэг", "БХХ₅, NH₄-N-ийн дээжийн сав (хөргөгчтэй)", "Урсгалын хурд хэмжигч (ADCP)", "Голын хөндлөн огтлолын схем"],
    theory: "<p><b>Холилт:</b> C₀ = (Q<sub>r</sub>C<sub>r</sub> + Q<sub>w</sub>C<sub>w</sub>)/(Q<sub>r</sub> + Q<sub>w</sub>) — T, L, NH₄, DO, EC-д. Эцсийн БХХ L = БХХ₅/(1 − e<sup>−5k₁</sup>).</p>" +
      "<p><b>Стритер–Фелпс (NBOD-тэй):</b> D(t) = k<sub>d</sub>L₀/(k₂ − k<sub>d</sub>)·(e<sup>−k<sub>d</sub>t</sup> − e<sup>−k₂t</sup>) + k<sub>n</sub>·4.57N₀/(k₂ − k<sub>n</sub>)·(e<sup>−k<sub>n</sub>t</sup> − e<sup>−k₂t</sup>) + D₀e<sup>−k₂t</sup>, t = x/u; DO = C<sub>s</sub> − D. Критик цэг: dD/dt = 0.</p>" +
      "<p><b>Тогтмолууд:</b> k<sub>d</sub>(T) = k₁·1.047<sup>T−20</sup>; k<sub>n</sub> = 0.25·1.08<sup>T−20</sup> хон⁻¹; агааржилт (О'Коннор–Доббинс) k₂ = 3.93·u<sup>0.5</sup>/H<sup>1.5</sup>·1.024<sup>T−20</sup> (u м/с, H м). Мөсөн бүрхүүлийн доор k₂ ≈ 0.05·k₂ (сургалтын утга).</p>" +
      "<p><b>Ханалт:</b> ln C<sub>s</sub> = −139.344 + 1.5757·10⁵/T<sub>a</sub> − 6.6423·10⁷/T<sub>a</sub>² + 1.2438·10¹⁰/T<sub>a</sub>³ − 8.6219·10¹¹/T<sub>a</sub>⁴ (APHA 4500-O), 1300 м-т P/P₀ ≈ 0.855-аар засна.</p>" +
      "<p><b>УБИ</b> = (6/DO + БХХ₅/3 + NH₄-N/0.5)/3; ангилал: ≤ 0.3 маш цэвэр, ≤ 1 цэвэр, ≤ 2.5 бага бохирдолтой, ≤ 4 бохирдолтой, ≤ 6 бохир, &gt; 6 маш бохир. Хэм хэмжээ (DO ≥ 6, БХХ₅ ≤ 3, NH₄-N ≤ 0.5 мг/л) — MNS 4586-д тулгуурласан <i>сургалтын утга</i>. Ачаалал, кг/хоног = C·Q·86.4.</p>",
    safety: "Гүүр, эрэг дээр аврах хантааз, хамгаалах бүс өмсөнө; мөсөн дээр мөсний зузааныг (≥ 15 см) өрөмдөж шалгасны дараа гарна. Бохир усны гаргалгааны ойролцоо бээлий, нүдний шил хэрэглэж, гараа угаана. Дээжийг 4 °C-д хадгалж, БХХ₅-ийг 48 цагийн дотор эхлүүлнэ. Зондыг хэмжилтийн өмнө калибровкилно (pH 4/7/10, EC 1413 мкС/см).",
    steps: ["Улирал, голын зарцуулалт, ЦЦБ-ын гаргалгааг тохируулна", "Гүүрийг станц руу аваачиж зондыг буулгаж хэмжинэ", "Станцуудаар цуваа хэмжиж DO-ийн муруйг байгуулна", "Критик цэгийг (xc, tc, DOmin) загвартай харьцуулна", "УБИ-ээр ангилж MNS 4586-тай жишинэ", "Зөвшөөрөгдөх БХХ₅/NH₄-N ачааллыг тооцно"],
    params: [
      { k: "season", n: "Улирал", opts: [["sum", "Зун (задгай ус)"], ["win", "Өвөл (мөсөн бүрхүүл)"]], v: "sum" },
      { k: "Qr", n: "Туул голын зарцуулалт Q_r", u: "м³/с", min: 1, max: 60, step: 0.5, v: 14 },
      { k: "T", n: "Голын усны температур", u: "°C", min: 0.2, max: 24, step: 0.1, v: 16 },
      { k: "Qw", n: "ЦЦБ-ын гаргалгаа Q_w", u: "м³/с", min: 0.5, max: 3, step: 0.05, v: 1.9 },
      { k: "BOD", n: "Гаргалгааны БХХ₅", u: "мг/л", min: 5, max: 150, step: 1, v: 40 },
      { k: "NH", n: "Гаргалгааны NH₄-N", u: "мг/л", min: 0.5, max: 40, step: 0.5, v: 18 },
      { k: "k1", n: "k₁ (20 °C)", u: "хон⁻¹", min: 0.1, max: 0.6, step: 0.01, v: 0.3 },
      { k: "u", n: "Урсгалын дундаж хурд u", u: "м/с", min: 0.1, max: 1.5, step: 0.05, v: 0.45 },
      { k: "H", n: "Дундаж гүн H", u: "м", min: 0.3, max: 3, step: 0.05, v: 0.9 },
      { k: "st", n: "Хэмжих станц (гаргалгаанаас)", u: "км", min: 0, max: 60, step: 0.5, v: 10 },
      { k: "cv", n: "График", opts: [["do", "DO-ийн уналтын муруй"], ["bod", "БХХ₅ ба NH₄-N"], ["idx", "УБИ"]], v: "do" },
    ],
    actions: [{ k: "meas", n: "Зонд буулгаж хэмжих", pri: true, icon: "play" }, { k: "sweep", n: "Станцуудаар цуваа хэмжих", icon: "route" }, { k: "tmdl", n: "Зөвшөөрөгдөх ачаалал", icon: "zap" }, { k: "clr", n: "Станцуудыг арилгах", icon: "trash" }],
    chart: { x: "Зай гаргалгаанаас, км", y: "DO, мг/л", type: "line", series: [{ n: "DO — загвар" }, { n: "DO — зонд" }, { n: "Ханалт" }] },
    cols: ["км", "T, °C", "pH", "DO, мг/л", "DO, %", "EC, мкС/см", "Булингар, NTU", "БХХ₅, мг/л", "NH₄-N, мг/л", "УБИ", "Анги"],
    view: { pos: [0.6, 8.2, 10.4], target: [0.4, 0.2, -0.6] },
    reset() { seed = newSeed(); meas = []; sw = null; sm = 0; mv = false; bx = wx(num(P.st, 0, 60, 10)); posBridge(); sondeY(0); refresh(); flags(); X.result(null); },
    onParam(k) {
      if (k === "season") { const w = P.season === "win"; X.setParam("Qr", w ? 3.5 : 14); X.setParam("T", w ? 0.4 : 16); X.note(w ? "Өвөл: Q_r ≈ 3.5 м³/с, T ≈ 0.4 °C, мөсөн бүрхүүл (ЦЦБ-ын доор задгай ус)" : "Зун: Q_r ≈ 14 м³/с, T ≈ 16 °C"); }
      if (k === "cv") { setChart(); return; } if (k === "st") { mv = true; dirtyS = true; return; } refresh(); X.step(0);
    },
    onAction(k) {
      if (k === "meas") { if (sw) return; if (Math.abs(bx - wx(num(P.st, 0, 60, 0))) > 0.02) { sw = { list: [num(P.st, 0, 60, 0)], i: 0, ph: 0, t: 0, km: num(P.st, 0, 60, 0), one: true }; } else { sm = 1.4; measure(); } }
      else if (k === "sweep") { if (sw) return; const list = []; for (let km = -5; km <= 60; km += 5) list.push(Math.max(km, -5)); sw = { list, i: 0, ph: 0, t: 0, km: list[0] }; X.act("sweep", { n: "Хэмжиж байна…", on: true }); }
      else if (k === "tmdl") tmdl();
      else if (k === "clr") { meas = []; X.clearRows(); flags(); setChart(); dirtyS = true; X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!R) return;
      if (!R.win) { const v = 0.25 + R.o.u * 0.9; for (let i = 0; i < NP; i++) { let x = fl.a[i * 3] + v * dt * (0.7 + 0.6 * ((i * 37) % 10) / 10); if (x > X1) x = X0; fl.a[i * 3] = x; fl.a[i * 3 + 2] = zc(x) + ((i * 0.618) % 1 - 0.5) * 1.3 * BW; } fl.upd(); }
      if (sw) {
        const tgt = wx(sw.list[sw.i]);
        if (sw.ph === 0) { const d = tgt - bx, st = 2.6 * dt; bx = Math.abs(d) <= st ? tgt : bx + Math.sign(d) * st; sw.km = kmx(bx); posBridge(); if (bx === tgt) { sw.ph = 1; sw.t = 0; } dirtyS = true; }
        else { sw.t += dt; sondeY(sw.t < 0.5 ? sw.t / 0.5 : sw.t < 0.8 ? 1 : 1 - (sw.t - 0.8) / 0.4); if (sw.ph === 1 && sw.t >= 0.6) { sw.ph = 2; measure(sw.list[sw.i]); } if (sw.t >= 1.2) { sw.i++; sw.ph = 0; if (sw.i >= sw.list.length) { const one = sw.one; sw = null; sondeY(0); X.act("sweep", { n: "Станцуудаар цуваа хэмжих", on: false }); if (!one) summary(); dirtyS = true; } } }
      } else if (mv) { const tgt = wx(num(P.st, 0, 60, 0)), d = tgt - bx, st = 3 * dt; bx = Math.abs(d) <= st ? tgt : bx + Math.sign(d) * st; posBridge(); if (bx === tgt) mv = false; dirtyS = true;
      } else if (sm > 0) { sm = Math.max(0, sm - dt); sondeY(sm > 0.9 ? (1.4 - sm) / 0.5 : sm > 0.4 ? 1 : sm / 0.4); if (!sm) dirtyS = true; }
      if (dirtyW && g5(dt)) { dirtyW = false; paint(); }
      if (dirtyS && g8(dt)) drawScr();
    },
    read() {
      if (!R) return []; const s = at(R, sw ? sw.km : num(P.st, 0, 60, 0));
      return [["Холилтын T", nf(R.Tm, 1), "°C"], ["L₀ (эцсийн БХХ)", nf(R.L0, 1), "мг/л"], ["NH₄-N₀", nf(R.N0, 2), "мг/л"], ["k_d / k₂", `${nf(R.kd, 3)} / ${nf(R.k2, 2)}`, "хон⁻¹"], ["Cs (1300 м)", nf(R.cs, 2), "мг/л"],
        ["DOmin", nf(R.dmin, 2), "мг/л"], ["xc / tc", `${nf(R.xc, 1)} км / ${nf(R.tc, 2)} хон`], ["Станц дээр DO", nf(s.DO, 2), "мг/л"], ["УБИ (станц)", nf(s.WI, 2)], ["Ангилал", clsOf(s.WI)[1]]];
    },
    busy: () => !!sw || sm > 0 || mv,
    snap: () => ({ seed, bx: r2(bx, 3), meas: meas.map((q) => [q.km, q.DO, q.B5, q.NH]) }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; bx = num(s.bx, X0, X1, bx); posBridge();
      if (Array.isArray(s.meas)) { meas = s.meas.slice(0, 40).filter(Array.isArray).map((a) => { const q = { km: num(a[0], -8, 60, 0), DO: num(a[1], 0, 20, 0), B5: num(a[2], 0, 200, 0), NH: num(a[3], 0, 60, 0) }; q.WI = r2(wqi(q.DO, q.B5, q.NH), 2); return q; }); flags(); }
      refresh();
    },
    dispose() {},
  };
};

/* ======================= wtp — ламелт тунгаагуур, UF мембран (Хермиа), UV ба озоны ариутгал ======================= */
// усны динамик зуурамтгай чанар (Фогель), Па·с
const muW = (t) => 2.414e-5 * Math.pow(10, 247.8 / (t + 133.15));
M.wtp = (X) => {
  const P = X.p;
  const HM = { cake: "Бялуу (n = 0)", inter: "Завсрын бөглөрөл (n = 1)", std: "Стандарт бөглөрөл (n = 1.5)", comp: "Бүрэн бөглөрөл (n = 2)" }, HK = Object.keys(HM), HC = { cake: "#2563eb", inter: "#16a34a", std: "#f59e0b", comp: "#dc2626" };
  const gH = (m, x) => m === "cake" ? 1 + x : m === "inter" ? Math.exp(x) : m === "std" ? Math.pow(Math.max(0.05, 1 - x / 2), -2) : 1 / Math.max(0.05, 1 - x);
  // LT2ESWTR UV тун (мЖ/см²) — 0.5…4 лог; SWTR/LT2 озоны CT (мг·мин/л) T = 1, 5, 10, 15, 20, 25 °C — сургалтын хүснэгт
  const UVT = { cr: [1.6, 2.5, 3.9, 5.8, 8.5, 12, 15, 22], gi: [1.5, 2.1, 3.0, 5.2, 7.7, 11, 15, 22], vi: [39, 58, 79, 100, 121, 143, 163, 186] }, UVN = { cr: "Cryptosporidium", gi: "Giardia", vi: "Вирус" };
  const OZT = [1, 5, 10, 15, 20, 25], OZ = { gi: [2.9, 1.9, 1.43, 0.95, 0.72, 0.48], vi: [1.8, 1.2, 1.0, 0.6, 0.5, 0.3], cr: [12, 7.9, 4.9, 3.1, 2.0, 1.2] }, OZL = { gi: 3, vi: 4, cr: 1 };
  const uvLog = (k, d) => { const a = UVT[k]; if (d < a[0]) return 0.5 * d / a[0]; for (let i = 1; i < 8; i++) if (d <= a[i]) return 0.5 * (i + (d - a[i - 1]) / (a[i] - a[i - 1])); return 4; };
  const ozCT = (k, t) => { const a = OZ[k]; t = clamp(t, 1, 25); let i = 0; while (i < 4 && t > OZT[i + 1]) i++; const u = (t - OZT[i]) / (OZT[i + 1] - OZT[i]); return Math.exp(lerp(Math.log(a[i]), Math.log(a[i + 1]), u)); };
  let R = null, sim = null, last = null, cmp = null, dirtyS = true, pr = rng(11);
  const hist = new Float32Array(1441), g8 = gate(8);
  const opt = () => ({ Q: num(P.Q, 50, 3000, 600), T: num(P.T, 0.5, 30, 4), th: num(P.th, 40, 75, 60), vs: num(P.vs, 0.2, 8, 1.8), J: num(P.J, 10, 200, 60), m: oneOf(P.hm, HK, "cake"), kf: num(P.kf, 0.01, 3, 0.25), tbw: num(P.tbw, 10, 120, 40), eta: num(P.eta, 30, 99, 85) / 100, uv: num(P.uv, 10, 100, 70), uvt: num(P.uvt, 60, 99, 92), oz: num(P.oz, 0.2, 5, 1.5), hrt: num(P.hrt, 2, 30, 10), bf: num(P.bf, 0.1, 1, 0.5) });
  // ламел: Яо (1970) — v0 = Q/(N·W·p), v_sc = v0/(sinθ + (L/p)·cosθ); тунах хурд v_s ~ лог-хэвийн (σ = 0.8), Стоксоор μ-д урвуу
  function lam(o, Q = o.Q, th = o.th) {
    const W = 3, Lp = 1.5, pp = 0.08, len = 6, t = th * Math.PI / 180, N = Math.floor(len * Math.sin(t) / pp), v0 = Q / (N * W * pp), vsc = v0 / (Math.sin(t) + Lp / pp * Math.cos(t));
    const m = o.vs * muW(20) / muW(o.T); let s = 0, w = 0; for (let z = -4; z <= 4; z += 0.05) { const f = Math.exp(-z * z / 2); s += f * Math.min(1, m * Math.exp(0.8 * z) / vsc); w += f; }
    const E = s / w, Ap = N * Lp * W * Math.cos(t), Re = (v0 / 3600) * 2 * pp / (muW(o.T) / 1000);
    return { N, v0, vsc, m, E, Ap, Re, slr: Q / Ap, tank: Q / (len * W), tout: 12 * (1 - E) + 0.2 };
  }
  // UF тогтмол урсгал: TMP₀ = μ·J·Rm; мөчлөг дотор TMP = TMP_s·g(K·t); угаалгаар буцах хэсэг η; TMP_s ≥ 0.9 бар бол CEB
  function ufInit(o, l) { const t0 = muW(o.T) * (o.J / 3.6e6) * 2.5e12 / 1e5; return { o, t: 0, tc: 0, t0, s: t0, tmp: t0, nbw: 0, nceb: 0, early: 0, sum: 0, mx: t0, K: o.kf * Math.pow(o.J / 60, 1.3) * clamp(0.4 + 0.3 * l.tout, 0.4, 4) }; }
  function ufStep(u, h) {
    const o = u.o, x = u.K * u.tc / 60; u.tmp = Math.min(2.5, u.s * gH(o.m, x)); h[Math.min(1440, u.t)] = u.tmp; u.sum += u.tmp; u.mx = Math.max(u.mx, u.tmp); u.t++; u.tc++;
    const lim = (o.m === "comp" && x > 0.9) || (o.m === "std" && x > 1.8) || u.tmp >= 1.5;
    if (u.tc >= o.tbw || lim) { if (lim && u.tc < o.tbw) u.early++; u.nbw++; u.s = u.s + (u.tmp - u.s) * (1 - o.eta); u.tc = 0; if (u.s >= 0.9) { u.nceb++; u.s = u.t0 * (1 + 0.02 * u.nceb); } }
  }
  function ufSum(u) { const o = u.o, mean = u.sum / Math.max(1, u.t), bw = u.nbw * 2.5 * o.J * (1 / 60), filt = o.J * u.t / 60, rec = 1 - (bw + u.nceb * o.J * 0.5) / filt; return { mean, rec, kwh: mean * 1e5 / 0.7 / 3.6e6, lp: o.J / mean * muW(o.T) / muW(20), A: o.Q / o.J }; }
  function disf(o) {
    const a = -Math.log(o.uvt / 100) * 5, Iavg = 12 * o.uv / 100 * (1 - Math.exp(-a)) / a, dose = Iavg * 4.2, C = Math.max(0, o.oz - 0.4), k = 0.15, Cav = C * (1 - Math.exp(-k * o.hrt)) / (k * o.hrt), CT = Cav * o.hrt * o.bf;
    const uv = {}, oz = {}; for (const kk of ["cr", "gi", "vi"]) { uv[kk] = uvLog(kk, dose); oz[kk] = Math.min(4, OZL[kk] * CT / ozCT(kk, o.T)); } return { dose, Iavg, CT, Cav, uv, oz };
  }

  /* ---- 3D ---- */
  const conc = own(X, "#b8b2a7", { r: 0.85 }), steel = own(X, "#cbd5e1", { m: 0.6, r: 0.35 }), pipeM = own(X, "#2563eb", { m: 0.3, r: 0.4 });
  // ламелт тунгаагуур (зүсэлттэй)
  const LX = -5.4, tank = mergeG([boxG(3.8, 0.1, 2.4, LX, 0, 0), boxG(3.8, 1.8, 0.1, LX, 0, -1.2), boxG(0.1, 1.8, 2.4, LX - 1.9, 0, 0), boxG(0.1, 1.8, 2.4, LX + 1.9, 0, 0), boxG(3.6, 0.12, 0.1, LX, 1.55, 0.3), boxG(3.6, 0.12, 0.1, LX, 1.55, -0.5)]);
  mesh(X, tank, conc); mesh(X, boxG(3.7, 1.6, 2.3, LX, 0.1, 0), own(X, "#7dd3fc", { op: 0.22, r: 0.2 })); mesh(X, boxG(3.6, 0.22, 2.2, LX, 0.1, 0), own(X, "#6b4f2a", { r: 1 }));
  const NPL = 15, plM = own(X, "#e2e8f0", { r: 0.4, side: 1, op: 0.75 }), plates = imesh(X, new T.BoxGeometry(0.018, 1, 2.1), plM, NPL), _e = new T.Euler();
  const DX = 0.2, LV = 1.15, PY = 0.4, px0 = LX - 1.75;
  function placePlates(th) { const t = th * Math.PI / 180; for (let i = 0; i < NPL; i++) { _e.set(0, 0, -(Math.PI / 2 - t)); _q.setFromEuler(_e); _m4.compose(_v.set(px0 + i * DX + Math.cos(t) * LV / 2, PY + Math.sin(t) * LV / 2, 0), _q, _s.set(1, LV, 1)); plates.setMatrixAt(i, _m4); } plates.instanceMatrix.needsUpdate = true; }
  const NPT = isLow() ? 260 : 620, pc = cloud(X, NPT, "#ffffff", 0.045, { vc: true, op: 0.95 }), pst = new Float32Array(NPT * 4); // c, a, b, v_s
  const cFloc = X.col("#92400e"), cEsc = X.col("#ef4444"), cSet = X.col("#57534e");
  function spawn(i, l) { pst[i * 4] = (pr() * (NPL - 1)) | 0; pst[i * 4 + 1] = pr() * 0.1; pst[i * 4 + 2] = 0.02 + pr() * 0.98; pst[i * 4 + 3] = l.m * Math.exp(0.8 * pr.g()) / l.v0; }
  // UF тавиур: 6 модуль, коллектор, насос
  const UX = -1.2, mods = own(X, "#f8fafc", { r: 0.5 }), mg = []; for (let k = 0; k < 6; k++) mg.push(cylG(0.15, 1.6, UX - 1.1 + k * 0.44, 0.25, 0.2, 18));
  mesh(X, mergeG(mg), mods);
  const fr = []; for (const z of [-0.15, 0.55]) { fr.push(boxG(3.0, 0.06, 0.06, UX, 0.22, z), boxG(3.0, 0.06, 0.06, UX, 1.9, z)); for (const x of [-1.45, 1.45]) fr.push(boxG(0.06, 1.7, 0.06, UX + x, 0.22, z)); }
  mesh(X, mergeG(fr), steel);
  const hd = []; for (const y of [0.32, 1.82]) { const c = new T.CylinderGeometry(0.06, 0.06, 2.8, 12); c.rotateZ(Math.PI / 2); c.translate(UX, y, -0.05); hd.push(c); } mesh(X, mergeG(hd), pipeM);
  mesh(X, mergeG([cylG(0.22, 0.5, UX - 2.0, 0, 1.25, 18), boxG(0.5, 0.3, 0.4, UX - 2.0, 0, 1.25)]), own(X, "#1d4ed8", { m: 0.4 }));
  mesh(X, cylG(0.45, 1.3, UX + 2.0, 0, -1.3, 24), own(X, "#94a3b8", { m: 0.3 })); X.label("Буцаан угаах сав", [UX + 2.0, 1.6, -1.3]);
  const gauge = X.screen(0.62, 0.62, { px: 256, bg: "#f8fafc" }); X.add(gauge.mesh, UX, 2.35, 0.2);
  // UV реактор ба озоны контактор
  const VX = 3.6, uvS = X.cyl(0.32, 0.32, 1.8, "#cbd5e1", { m: 0.7, r: 0.3, op: 0.42, open: true }); uvS.rotation.z = Math.PI / 2; X.add(uvS, VX + 0.9, 0.75, 0.6);
  const lampM = own(X, "#c4b5fd", { e: "#8b5cf6", ei: 1.2, r: 0.2 }), lg = []; for (let k = 0; k < 4; k++) { const c = new T.CylinderGeometry(0.035, 0.035, 1.6, 10); c.rotateZ(Math.PI / 2); c.translate(VX, 0.75 + 0.14 * Math.cos(k * TAU / 4), 0.6 + 0.14 * Math.sin(k * TAU / 4)); lg.push(c); }
  mesh(X, mergeG(lg), lampM); mesh(X, mergeG([boxG(0.1, 0.43, 0.3, VX - 0.6, 0, 0.6), boxG(0.1, 0.43, 0.3, VX + 0.6, 0, 0.6)]), steel);
  const OX = 6.2; mesh(X, mergeG([boxG(2.4, 0.08, 1.4, OX, 0, -0.9), boxG(0.06, 1.4, 1.4, OX - 0.4, 0.08, -0.9), boxG(0.06, 1.4, 1.4, OX + 0.4, 0.08, -0.9)]), conc);
  mesh(X, boxG(2.4, 1.5, 1.4, OX, 0.08, -0.9), own(X, "#a5f3fc", { op: 0.25, r: 0.2 })); mesh(X, boxG(0.5, 1.2, 0.5, OX + 1.4, 0, -2.4), own(X, "#475569", { m: 0.4 }));
  X.label("Озоны үүсгүүр", [OX + 1.4, 1.5, -2.4]); X.label("Озоны контактор", [OX, 1.9, -0.9]); X.label("UV реактор", [VX, 1.4, 0.6]); X.label("Ламелт тунгаагуур", [LX, 2.1, -0.4]); X.label("UF мембран", [UX, 2.8, 0.2]);
  const bub = X.bubbles({ x: OX - 0.8, z: -0.9, r: 0.3, y0: 0.15, y1: 1.5, n: 30, speed: 0.6, color: "#e0f2fe" });
  X.add(X.tube([[-3.5, 0.3, 0.9], [-2.6, 0.3, 0.9], [UX - 2.0, 0.3, 1.25]], 0.05, "#2563eb"), 0, 0, 0); X.add(X.tube([[0.4, 1.82, -0.05], [2.4, 1.0, 0.6], [VX - 0.9, 0.75, 0.6]], 0.05, "#0ea5e9"), 0, 0, 0);
  X.add(X.tube([[VX + 0.95, 0.75, 0.6], [OX - 1.0, 0.75, 0.1], [OX - 1.15, 1.2, -0.9]], 0.05, "#0ea5e9"), 0, 0, 0);
  const { g: sg, scr } = stand(X, 5.6, 1.9, 1.75, { px: 1024 }); X.add(sg, 0.4, 0, -2.9);
  const cMod = X.col("#f8fafc"), cDirty = X.col("#a16207");
  X.tag(plates, "Ламелт хавтангууд — дарж тунгаагуурт төвлөрөх", () => X.setParam("fo", "lam") || focus("lam"));
  X.tag(uvS, "UV реактор — дарж ариутгалд төвлөрөх", () => X.setParam("fo", "dis") || focus("dis"));

  function focus(f) { X.look(f === "lam" ? [LX, 0.9, 0] : f === "uf" ? [UX, 1.1, 0] : [5.0, 0.8, -0.2], 7.5); setChart(); dirtyS = true; }
  function drawGauge(v) { gauge.set((c, W, H) => { const cx = W / 2, cy = H / 2 + 14, r = W * 0.4; c.lineWidth = 10; for (let k = 0; k < 3; k++) { c.strokeStyle = ["#22c55e", "#f59e0b", "#ef4444"][k]; c.beginPath(); c.arc(cx, cy, r, Math.PI * (0.75 + k * 0.5), Math.PI * (1.25 + k * 0.5)); c.stroke(); }
    const a = Math.PI * (0.75 + 1.5 * clamp(v / 1.5, 0, 1)); c.strokeStyle = "#0f172a"; c.lineWidth = 6; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9); c.stroke();
    txt(c, `TMP ${nf(v, 2)} бар`, cx, H - 26, { f: FT(26), c: "#0f172a", a: "center" }); }); }
  function drawScr() {
    dirtyS = false; const o = R.o, l = R.l, d = R.d, u = sim || last, fo = P.fo;
    scr.set((c, W, H) => {
      txt(c, "Ус цэвэршүүлэх станц — SCADA", 22, 26, { f: FT(24), c: "#7dd3fc" }); txt(c, `Q = ${grp(o.Q)} м³/ц · T = ${nf(o.T, 1)} °C · μ = ${nf(muW(o.T) * 1000, 3)} мПа·с`, 430, 26, { f: FT(19, 600), c: "#cbd5e1" });
      const box = (x, k, ttl, rows) => { const w = (W - 60) / 3; c.fillStyle = fo === k ? "#1e293b" : "#0f172a"; rr(c, x, 52, w, H - 66, 12); c.fill(); if (fo === k) { c.strokeStyle = "#38bdf8"; c.lineWidth = 3; c.stroke(); }
        txt(c, ttl, x + 14, 80, { f: FT(21), c: "#f8fafc", mw: w - 24 }); rows.forEach(([a, b, bad], i) => { txt(c, a, x + 14, 116 + i * 32, { f: FT(18, 600), c: "#94a3b8" }); txt(c, b, x + w - 14, 116 + i * 32, { f: FT(20), c: bad ? "#f87171" : "#e2e8f0", a: "right" }); }); };
      const w3 = (W - 60) / 3;
      box(20, "lam", `Ламел θ = ${nf(o.th, 0)}°`, [["Хавтан N", l.N], ["v₀", nf(l.v0, 2) + " м/ц"], ["v_sc (Яо)", nf(l.vsc, 3) + " м/ц"], ["Re", nf(l.Re, 0), l.Re > 500], ["Үр ашиг E", nf(l.E * 100, 1) + " %", l.E < 0.85], ["Гарах булингар", nf(l.tout, 2) + " NTU", l.tout > 2]]);
      box(30 + w3, "uf", `UF · ${HM[o.m].split(" (")[0]}`, [["J", nf(o.J, 0) + " LMH"], ["Талбай Q/J", grp(o.Q / o.J * 1000) + " м²"], ["TMP", nf(u ? u.tmp : R.t0, 3) + " бар", u && u.tmp > 1], ["Угаалга / CEB", u ? `${u.nbw} / ${u.nceb}` : "—"], ["Хугацаа", u ? nf(u.t / 60, 1) + " ц" : "—"], ["K", nf(R.K, 3) + " ц⁻¹"]]);
      box(40 + 2 * w3, "dis", "UV + озон", [["UV тун", nf(d.dose, 1) + " мЖ/см²", d.dose < 12], ["Crypto (UV)", nf(d.uv.cr, 2) + " лог"], ["Вирус (UV)", nf(d.uv.vi, 2) + " лог", d.uv.vi < 1], ["O₃ CT", nf(d.CT, 2) + " мг·мин/л"], ["Giardia (O₃)", nf(d.oz.gi, 2) + " лог", d.oz.gi < 1], ["Вирус (O₃)", nf(d.oz.vi, 2) + " лог"]]);
      if (u) spark(c, 30 + w3 + 14, H - 40, w3 - 28, 24, hist, "#38bdf8", 0, 1.6, Math.max(2, Math.min(1441, u.t)));
    });
  }
  function setChart() {
    const o = R.o, f = P.fo;
    if (f === "lam") {
      X.chartCfg({ x: "Ачаалал Q, м³/ц", y: "Тунгаалтын үр ашиг E, %", type: "line", series: [{ n: `θ = ${o.th}°`, c: "#0284c7" }, { n: "θ = 45°", c: "#94a3b8" }, { n: "θ = 70°", c: "#a16207" }], xr: [100, 2000], yr: [0, 100], lines: [{ x: o.Q, n: "Одоогийн Q", c: "#dc2626" }, { y: 90, n: "90 %", c: "#16a34a" }] });
      [o.th, 45, 70].forEach((th, s) => { const pts = []; for (let q = 100; q <= 2000; q += 50) pts.push([q, r2(lam(o, q, th).E * 100, 2)]); X.plotSet(s, pts); });
    } else if (f === "uf") {
      if (cmp) { X.chartCfg({ x: "Хугацаа, ц", y: "TMP, бар", type: "line", series: HK.map((k) => ({ n: HM[k], c: HC[k] })), xr: [0, 24], yr: [0, 1.6], lines: [{ y: 0.9, n: "CEB 0.9 бар", c: "#7c3aed" }] }); HK.forEach((k, s) => X.plotSet(s, cmp[k])); }
      else { const u = sim || last; X.chartCfg({ x: "Хугацаа, ц", y: "TMP, бар", type: "line", series: [{ n: `TMP — ${HM[o.m]}`, c: HC[o.m] }], xr: [0, 24], yr: [0, 1.6], lines: [{ y: 0.9, n: "CEB 0.9 бар", c: "#7c3aed" }, { y: 1.5, n: "Хязгаар 1.5", c: "#dc2626" }] });
        const pts = []; if (u) for (let i = 0; i < u.t; i += 3) pts.push([r2(i / 60, 3), r2(hist[i], 4)]); X.plotSet(0, pts); }
    } else {
      X.chartCfg({ x: "UV тун, мЖ/см²", y: "Идэвхгүйжүүлэлт, лог", type: "line", series: ["cr", "gi", "vi"].map((k, i) => ({ n: UVN[k] + " (LT2)", c: ["#dc2626", "#16a34a", "#7c3aed"][i] })), xr: [0, 200], yr: [0, 4.2], lines: [{ x: r2(R.d.dose, 1), n: "Одоогийн тун", c: "#0284c7" }, { y: 4, n: "4 лог", c: "#64748b" }] });
      ["cr", "gi", "vi"].forEach((k, s) => { const pts = [[0, 0]]; for (let dd = 1; dd <= 200; dd += dd < 30 ? 1 : 5) pts.push([dd, r2(uvLog(k, dd), 3)]); X.plotSet(s, pts); });
    }
  }
  function refresh() { const o = opt(), l = lam(o), u0 = ufInit(o, l); R = { o, l, d: disf(o), t0: u0.t0, K: u0.K }; placePlates(o.th); mods.color.copy(cMod); lampM.emissiveIntensity = 0.2 + 1.6 * o.uv / 100; bub.set(o.oz / 5); drawGauge(R.t0); setChart(); dirtyS = true; }
  function runUF(full) { const u = ufInit(R.o, R.l); if (full) { while (u.t <= 1440) ufStep(u, hist); } return u; }
  function ufRow(u) { const s = ufSum(u), o = u.o; X.row(["UF", `${HM[o.m]}, J ${o.J} LMH, T ${nf(o.T, 1)} °C, угаалга ${o.tbw} мин, η ${nf(o.eta * 100, 0)} %`, `Q/J = ${grp(s.A * 1000)} м²`, `TMP дундаж ${nf(s.mean, 3)} / max ${nf(u.mx, 3)} бар`, `угаалга ${u.nbw} (эрт ${u.early}), CEB ${u.nceb}`, `R ${nf(s.rec * 100, 1)} %, ${nf(s.kwh * 1000, 1)} Вт·ц/м³, Lp₂₀ ${nf(s.lp, 0)} LMH/бар`]); return s; }

  return {
    title: "Ус цэвэршүүлэх технологи: ламелт тунгаагуур, UF мембраны бохирдол ба угаалга, UV/озоны ариутгал",
    goal: "Гадаргын усны цэвэршүүлэх станцын гурван шат: <b>ламелт тунгаагуурын</b> гадаргын ачаалал ба Яогийн критик хурдаар тунгаалтын үр ашгийг; <b>UF мембраны</b> тогтмол урсгалын горимд TMP-ийн өсөлт, Хермиагийн бөглөрөлтийн загвар, буцаан угаалга ба CEB-ийн мөчлөгийг 24 цагаар; <b>UV тун</b> (LT2ESWTR) ба <b>озоны CT</b>-ээр (SWTR) нянгийн идэвхгүйжүүлэлтийг тооцож, Монголын өвлийн хүйтэн (2–4 °C) усны нөлөөг үнэлэх.",
    kit: ["Ламелт тунгаагуур: 3 м өргөн, 6 м урт хавтангийн багц, L = 1.5 м, p = 80 мм", "UF даралтат модуль (PVDF хөндий утас), TMP мэдрэгч, буцаан угаах насос", "UV реактор (дунд даралтын 4 чийдэн, UVT ба эрчмийн мэдрэгч)", "Озоны үүсгүүр (LOX), 3 тасалгаат контактор, үлдэгдэл озон анализатор", "SCADA дэлгэц"],
    theory: "<p><b>Ламел (Хазен, Яо):</b> v₀ = Q/(N·W·p), критик тунах хурд v<sub>sc</sub> = v₀/(sinθ + (L/p)·cosθ); v<sub>s</sub> ≥ v<sub>sc</sub> бөөм бүрэн, жижиг нь v<sub>s</sub>/v<sub>sc</sub> хувиар баригдана. Тунах хурд лог-хэвийн (σ<sub>ln</sub> = 0.8), Стоксын хуулиар v<sub>s</sub> ∝ 1/μ(T). Хавтангийн хоорондох урсгал ламинар (Re = v₀·2p/ν &lt; 500); θ &lt; 55° бол лаг хавтангаар гулсахгүй.</p>" +
      "<p><b>UF:</b> TMP₀ = μ(T)·J·R<sub>m</sub> (R<sub>m</sub> = 2.5·10¹² м⁻¹ — сургалтын). Тогтмол урсгалд Хермиа: бялуу TMP/TMP<sub>s</sub> = 1 + Kt, завсрын = e<sup>Kt</sup>, стандарт = (1 − Kt/2)<sup>−2</sup>, бүрэн = (1 − Kt)<sup>−1</sup>. K ∝ J<sup>1.3</sup>, тэжээлийн булингараар өснө. Буцаан угаалга мөчлөгийн өсөлтийн η хувийг арилгана, үлдсэн нь эргэхгүй бохирдол; TMP<sub>s</sub> ≥ 0.9 бар — CEB. Ус гаргалт R = 1 − V<sub>угаалга</sub>/V<sub>шүүсэн</sub>, энерги E = TMP/(η<sub>н</sub>·3.6·10⁶) кВт·ц/м³, нэвчимтгий чанар Lp₂₀ = J/TMP·μ<sub>T</sub>/μ₂₀.</p>" +
      "<p><b>UV:</b> I<sub>дунд</sub> = I₀(1 − e<sup>−αd</sup>)/(αd), α = −ln(UVT), d = 5 см; тун D = I<sub>дунд</sub>·t. Шаардлагатай тун (LT2ESWTR): Crypto 3 лог — 12, Giardia 3 лог — 11, вирус 4 лог — 186 мЖ/см². <b>Озон:</b> C<sub>дунд</sub> = (D<sub>O₃</sub> − ID)(1 − e<sup>−kt</sup>)/(kt), CT = C<sub>дунд</sub>·T₁₀, T₁₀ = HRT·BF. Giardia 3 лог: 2.9 (1 °C) … 0.48 (25 °C) мг·мин/л — хүйтэн усанд CT олон дахин их (хүснэгт — <i>сургалтын утга</i>).</p>",
    safety: "Озоны үүсгүүрийн өрөөнд O₃ мэдрэгч (0.1 ppm анхааруулга), агааржуулалт заавал; контакторын хийг устгагчаар (thermal/catalytic destructor) гаргана. UV чийдэнг ажиллаж байхад нүдээр бүү хар (UV-C), кварцын бүрээсийг гар бээлийтэй солино; мөнгөн устай чийдэнг тусгай журмаар хаяна. CEB-д NaOCl ба хүчил хэрэглэх тул нүүрний хамгаалалт, хими тэсвэртэй бээлий өмсөж, хоёрыг хэзээ ч холихгүй.",
    steps: ["Ламелийн θ, Q-ийг өөрчилж v_sc, Re, үр ашгийг харна", "Усны температурыг 2–4 °C болгож тунах хурд ба TMP-ийн өөрчлөлтийг ажиглана", "UF-ийн 24 цагийн ажиллагааг Хермиагийн загвараар гүйлгэнэ", "Угаалгын хугацаа ба η-г тааруулж CEB-ийн тоог багасгана", "UV тун ба озоны CT-ээр лог идэвхгүйжүүлэлтийг шалгана", "Үр дүнг бүртгэж станцын горимыг дүгнэнэ"],
    params: [
      { k: "fo", n: "Төвлөрөх шат", opts: [["lam", "Ламелт тунгаагуур"], ["uf", "UF мембран"], ["dis", "UV ба озон"]], v: "lam" },
      { k: "Q", n: "Станцын ачаалал Q", u: "м³/ц", min: 100, max: 2000, step: 10, v: 600 },
      { k: "T", n: "Усны температур", u: "°C", min: 1, max: 25, step: 0.5, v: 4 },
      { k: "th", n: "Хавтангийн налуу θ", u: "°", min: 45, max: 70, step: 1, v: 60 },
      { k: "vs", n: "Флокулын тунах хурд (медиан, 20 °C)", u: "м/ц", min: 0.3, max: 5, step: 0.1, v: 1.8 },
      { k: "J", n: "UF урсгал J", u: "LMH", min: 20, max: 120, step: 1, v: 60 },
      { k: "hm", n: "Бөглөрөлтийн загвар (Хермиа)", opts: HK.map((k) => [k, HM[k]]), v: "cake" },
      { k: "kf", n: "Бохирдлын хурд K₀", u: "ц⁻¹", min: 0.05, max: 1.5, step: 0.05, v: 0.25 },
      { k: "tbw", n: "Буцаан угаах интервал", u: "мин", min: 15, max: 90, step: 5, v: 40 },
      { k: "eta", n: "Угаалгын үр ашиг η", u: "%", min: 50, max: 98, step: 1, v: 85 },
      { k: "uv", n: "UV чийдэнгийн чадал", u: "%", min: 20, max: 100, step: 5, v: 70 },
      { k: "uvt", n: "UV нэвтрүүлэлт UVT₂₅₄", u: "%/см", min: 70, max: 98, step: 1, v: 92 },
      { k: "oz", n: "Озоны тун", u: "мг/л", min: 0.5, max: 4, step: 0.1, v: 1.5 },
      { k: "hrt", n: "Контакторын HRT", u: "мин", min: 4, max: 20, step: 1, v: 10 },
      { k: "bf", n: "Хаалтын коэффициент T₁₀/T", opts: [[0.3, "0.3 — муу"], [0.5, "0.5 — дунд"], [0.7, "0.7 — сайн"]], v: 0.5 },
    ],
    actions: [{ k: "run", n: "UF 24 цаг ажиллуулах", pri: true, icon: "play" }, { k: "cmp", n: "Хермиагийн 4 загвар харьцуулах", icon: "board" }, { k: "rec", n: "Шатны үр дүнг бүртгэх", icon: "rec" }],
    chart: { x: "Ачаалал Q, м³/ц", y: "E, %", type: "line", series: [{ n: "θ" }, { n: "45°" }, { n: "70°" }] },
    cols: ["Шат", "Нөхцөл", "Ачаалал", "Гол үзүүлэлт", "Нэмэлт", "Дүгнэлт"],
    view: { pos: [0.3, 7.4, 11.8], target: [0.3, 0.9, -0.4] },
    reset() { sim = null; last = null; cmp = null; pr = rng(11); refresh(); for (let i = 0; i < NPT; i++) spawn(i, R.l); X.result(null); },
    onParam(k) { if (k === "fo") { focus(P.fo); return; } if (["J", "hm", "kf", "tbw", "eta", "T", "Q", "th", "vs"].includes(k)) { cmp = null; if (!sim) last = null; } refresh(); X.step(k === "T" ? 1 : 0); if (["uv", "uvt", "oz", "hrt", "bf"].includes(k)) X.step(4); },
    onAction(k) {
      if (k === "run") { if (sim) return; cmp = null; sim = runUF(false); X.setParam("fo", "uf"); focus("uf"); X.act("run", { n: "Ажиллаж байна…", on: true }); X.step(2); }
      else if (k === "cmp") { cmp = {}; for (const m of HK) { const u = ufInit(Object.assign({}, R.o, { m }), R.l), h = new Float32Array(1441); while (u.t <= 1440) ufStep(u, h); const pts = []; for (let i = 0; i <= 1440; i += 6) pts.push([r2(i / 60, 2), r2(h[i], 4)]); cmp[m] = pts; ufRow(u); }
        X.setParam("fo", "uf"); focus("uf"); X.step(2); X.result("<b>Хермиагийн 4 загвар (ижил K₀, J, угаалга):</b> бүрэн ба стандарт бөглөрөл мөчлөгийн төгсгөлд TMP-ийг огцом өсгөж эрт угаалга, CEB шаарддаг; бялуу (cake) шугаман — буцаан угаалгаар хамгийн сайн арилна. Бодит станцад TMP-ийн муруйгаас загварыг тодорхойлж (d²t/dV² = k(dt/dV)ⁿ) урьдчилсан цэвэршүүлэлтийг сонгоно."); }
      else if (k === "rec") {
        const o = R.o, l = R.l, d = R.d, f = P.fo;
        if (f === "lam") X.row(["Ламел", `θ ${o.th}°, v_s50 ${nf(l.m, 2)} м/ц (T ${nf(o.T, 1)} °C)`, `Q ${o.Q} м³/ц, SLR ${nf(l.slr, 2)} м/ц (A_p ${nf(l.Ap, 0)} м²)`, `v_sc ${nf(l.vsc, 3)} м/ц, E ${nf(l.E * 100, 1)} %`, `Re ${nf(l.Re, 0)}`, l.E >= 0.9 && l.Re < 500 && o.th >= 55 ? "тохирно" : o.th < 55 ? "лаг гулсахгүй" : "хангалтгүй"]);
        else if (f === "uf") { if (!last) { X.note("Эхлээд «UF 24 цаг ажиллуулах»"); return; } const s = ufRow(last); X.result(`<b>UF 24 цаг:</b> TMP дундаж ${nf(s.mean, 3)} бар, угаалга ${last.nbw}, CEB ${last.nceb}; ус гаргалт ${nf(s.rec * 100, 1)} %, ${nf(s.kwh * 1000, 1)} Вт·ц/м³. ${last.nceb > 2 ? "CEB хэт олон — J-г бууруулах, угаалгыг ойртуулах эсвэл урьдчилсан цэвэршүүлэлтийг сайжруулах." : "Горим тогтвортой."}`); X.step(3); }
        else X.row(["UV + O₃", `UV ${o.uv} %, UVT ${o.uvt} %, O₃ ${o.oz} мг/л, HRT ${o.hrt} мин, BF ${o.bf}`, `UV тун ${nf(d.dose, 1)} мЖ/см²`, `UV: Crypto ${nf(d.uv.cr, 2)}, Giardia ${nf(d.uv.gi, 2)}, вирус ${nf(d.uv.vi, 2)} лог`, `O₃ CT ${nf(d.CT, 2)}: Giardia ${nf(d.oz.gi, 2)}, вирус ${nf(d.oz.vi, 2)} лог`, d.uv.cr + d.oz.cr >= 3 && d.oz.vi + d.uv.vi >= 4 ? "олон саадын зарчим хангана" : "нэмэлт саад шаардлагатай"]);
        X.step(5);
      }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!R) return;
      // хавтан хоорондын траектор (хэмжээсгүй τ = t·v₀/L): da/dτ = u(b) − r·sinθ, db/dτ = −r·(L/p)·cosθ, r = v_s/v₀ — v_s ≥ v_sc бөөм хавтанд хүрнэ
      const l = R.l, t = R.o.th * Math.PI / 180, ct = Math.cos(t), st = Math.sin(t), pp = DX * st, dta = dt * 0.55, LP = 1.5 / 0.08;
      for (let i = 0; i < NPT; i++) {
        const k = i * 4, r = pst[k + 3]; let a = pst[k + 1], b = pst[k + 2], cc = cFloc;
        if (a > 1) { a += 0.6 * dta; cc = cEsc; if (a > 1.4) { spawn(i, l); continue; } }
        else if (b > 0) { a += (1.5 * (1 - (2 * b - 1) ** 2) - r * st) * dta; b = Math.max(0, b - r * LP * ct * dta); }
        else { a -= 0.4 * dta; cc = cSet; if (a < 0) { spawn(i, l); continue; } }
        pst[k + 1] = a; pst[k + 2] = b; pc.ca[i * 3] = cc.r; pc.ca[i * 3 + 1] = cc.g; pc.ca[i * 3 + 2] = cc.b;
        const bx = px0 + (pst[k] + 1) * DX, bb = b * pp, aa = Math.min(a, 1) * LV; pc.a[i * 3] = bx + aa * ct - bb * st; pc.a[i * 3 + 1] = PY + aa * st + bb * ct + Math.max(0, a - 1) * 0.7; pc.a[i * 3 + 2] = -0.9 + ((i * 0.37) % 1) * 1.8;
      }
      pc.upd();
      if (sim) { for (let k = 0; k < 3 && sim.t <= 1440; k++) ufStep(sim, hist); mods.color.copy(cMod).lerp(cDirty, clamp((sim.tmp - sim.t0) / 1.0, 0, 0.8));
        if (g8(dt)) { drawGauge(sim.tmp); dirtyS = true; setChart(); }
        if (sim.t > 1440) { last = sim; sim = null; X.act("run", { n: "UF 24 цаг ажиллуулах", on: false }); setChart(); const s = ufRow(last); X.step(3); X.result(`<b>UF 24 цаг (${HM[last.o.m]}):</b> TMP дундаж ${nf(s.mean, 3)} бар (TMP₀ ${nf(last.t0, 3)}), max ${nf(last.mx, 3)}; угаалга ${last.nbw}${last.early ? ` (эрт ${last.early})` : ""}, CEB ${last.nceb}; ус гаргалт ${nf(s.rec * 100, 1)} %. ${last.o.T < 6 ? "Хүйтэн усны зуурамтгай чанар TMP₀-ийг 20 °C-тай харьцуулахад ~" + nf((muW(last.o.T) / muW(20) - 1) * 100, 0) + " % өсгөсөн." : ""}`); } }
      if (dirtyS && (sim || g8(dt))) drawScr();
    },
    read() {
      if (!R) return []; const l = R.l, d = R.d, u = sim || last;
      return [["v_sc (Яо)", nf(l.vsc, 3), "м/ц"], ["Ламелийн үр ашиг", nf(l.E * 100, 1), "%"], ["Re (хавтан хооронд)", nf(l.Re, 0)], ["Гарах булингар", nf(l.tout, 2), "NTU"], ["TMP₀ / одоо", `${nf(R.t0, 3)} / ${nf(u ? u.tmp : R.t0, 3)}`, "бар"], ["Угаалга / CEB", u ? `${u.nbw} / ${u.nceb}` : "—"], ["UV тун", nf(d.dose, 1), "мЖ/см²"], ["O₃ CT", nf(d.CT, 2), "мг·мин/л"]];
    },
    busy: () => !!sim,
    snap: () => ({ t: sim ? sim.t : -1 }),
    load(s) { if (!s) return; refresh(); },
    dispose() {},
  };
};

/* ======================= wwtp — бохир ус цэвэрлэх байгууламжийн бүтэн урсгал, A2O ======================= */
M.wwtp = (X) => {
  const P = X.p;
  // MNS 4943:2015 — хүлээн авагч усан орчинд нийлүүлэх (сургалтын утга)
  const LIM = { BOD: 20, TSS: 50, NH: 6, TN: 15, TP: 1.5, FC: 1000 };
  const PA = 86.6; // 1300 м-ийн агаарын даралт, кПа
  let R = null, trace = -1, rot = 0, dirtyS = true;
  const g8 = gate(8);
  const opt = () => ({ Q: num(P.Q, 5000, 300000, 160000), T: num(P.T, 5, 25, 12), BOD: num(P.BOD, 100, 600, 280), TKN: num(P.TKN, 20, 100, 55), TP: num(P.TP, 2, 20, 8), TSS: num(P.TSS, 100, 700, 320),
    b: num(P.b, 3, 40, 15), hp: num(P.hp, 0.5, 4, 2), hrt: num(P.hrt, 4, 30, 12), fax: num(P.fax, 10, 50, 30) / 100, srt: num(P.srt, 2, 40, 12), IR: num(P.IR, 0, 6, 3), Rr: num(P.Rr, 0.2, 1.5, 0.6), DO: num(P.DO, 0.3, 4, 2), sor: num(P.sor, 8, 50, 20), uv: num(P.uv, 0, 80, 30) });
  function run(o, srt = o.srt) {
    const Q = o.Q, T = o.T, f = (th) => Math.pow(th, T - 20), kg = Q / 1000; // г/м³ × м³/хоног → кг/хоног
    // сараалж (Киршмер), элс, анхдагч тунгаагуур (Crites–Tchobanoglous: R = t/(a + b·t))
    const hl = 2.42 * Math.pow(10 / o.b, 4 / 3) * 0.9 ** 2 / 19.62 * Math.sin(Math.PI / 3), scrn = (2 + 200 / o.b) * Q / 1000, grit = 0.03 * Q / 1000;
    const rB = o.hp / (0.018 + 0.02 * o.hp), rT = o.hp / (0.0075 + 0.014 * o.hp), BOD1 = o.BOD * (1 - rB / 100), TSS1 = o.TSS * (1 - rT / 100), PS = (o.TSS - TSS1) * kg;
    // A2O: гетеротроф (bsCOD = 1.6·БХХ), нитрификатор аэробын SRT-ээр
    const S0 = 1.6 * BOD1, mu = 6 * f(1.07), Ks = 20, Y = 0.45, b = 0.12 * f(1.04), fd = 0.15, fox = Math.max(0.2, 1 - 0.1 - o.fax), sa = srt * fox;
    let den = srt * (mu - b) - 1, S = den > 0 ? Math.min(S0, Ks * (1 + b * srt) / den) : S0;
    const mun = 0.75 * f(1.07) * o.DO / (0.5 + o.DO), Kn = 0.74 * f(1.053), bn = 0.17 * f(1.04), Yn = 0.15; den = sa * (mun - bn) - 1;
    const PXh = Q * Y * (S0 - S) / (1 + b * srt) / 1000, PXd = fd * b * PXh * srt;
    let Ne = den > 0 ? Kn * (1 + bn * sa) / den : 1e9; Ne = Math.min(Ne, Math.max(0, o.TKN - 0.12 * (PXh + PXd) * 1000 / Q));
    const NOx = Math.max(0, o.TKN - Ne - 1.5 - 0.12 * (PXh + PXd) * 1000 / Q), PXn = Q * Yn * NOx / (1 + bn * sa) / 1000, PXbio = PXh + PXd + PXn;
    const nbV = 0.3 * TSS1 * 0.8, PXtss = PXbio / 0.85 + (nbV + 0.2 * TSS1) * kg, V = Q * o.hrt / 24, Xt = srt * PXtss * 1000 / V, Xv = Xt * 0.75, FM = Q * S0 / (V * Xv);
    // MLE денитрификац: NO₃e = NOx/(IR + R + 1), аноксийн чадал SDNR·V_ax·X
    const sdnr = 0.12 * Math.pow(1.026, T - 20), cap = sdnr * V * o.fax * Xv / 1000, mle = NOx / (o.IR + o.Rr + 1), need = (NOx - mle) * kg, NO3 = need > cap ? NOx - cap / kg : mle, DN = (NOx - NO3) * kg;
    // EBPR: rbCOD (25 % bCOD) − RAS-ийн нитратын хэрэглээ (5.2 г/г) → 10 г rbCOD / г P; биомассын P 1.5 %
    const rb = Math.max(0, 0.25 * S0 - 5.2 * o.Rr * NO3 / (1 + o.Rr)), Prem = rb / 10 + 0.015 * PXbio * 1000 / Q, TPe = Math.max(0.15, o.TP - Prem);
    // хоёрдогч тунгаагуур: A = Q/SOR, SLR = (Q + Qr)·X/A
    const A2 = Q / o.sor, slr = (Q * (1 + o.Rr)) * Xt / 1000 / A2 / 24, TSSe = slr > 6.5 ? 60 + (slr - 6.5) * 30 : 6 + 10 * Math.max(0, o.sor / 24 - 1) + 3 * Math.max(0, slr - 4);
    const BODe = S / 1.6 + 0.4 * TSSe, TNe = Ne + NO3 + 1.5, FC = Math.pow(10, 5.6 - Math.min(5, o.uv / 8));
    // хүчилтөрөгч ба үлээгүүр (M&E: P = wRT₁/(29.7·n·e)·[(p₂/p₁)^0.283 − 1])
    const Ro = Math.max(0, Q * (S0 - S) / 1000 - 1.42 * PXh + 4.57 * Q * NOx / 1000 - 2.86 * DN), cs = 9.09 * PA / 101.3 * (1 - 0.018 * (T - 20));
    const ote = 0.3 * 0.55 * Math.max(0.05, 0.95 * cs - o.DO) / 9.09 * Math.pow(1.024, T - 20), air = Ro / (0.232 * 1.02 * ote) / 1440, w = air * 1.02 / 60, kW = w * 8.314 * 293 / (29.7 * 0.283 * 0.7) * (Math.pow((PA + 55) / PA, 0.283) - 1);
    return { o, srt, hl, scrn, grit, rB, rT, BOD1, TSS1, PS, S, Ne, NOx, NO3, DN, PXbio, PXtss, Xt, FM, V, cap, TPe, Prem, A2, slr, TSSe, BODe, TNe, FC, Ro, air, kW, wash: sa * (mun - bn) <= 1,
      ok: BODe <= LIM.BOD && TSSe <= LIM.TSS && Ne <= LIM.NH && TNe <= LIM.TN && TPe <= LIM.TP && FC <= LIM.FC };
  }

  /* ---- 3D: байгууламжийн диорама (урсгал зүүнээс баруун тийш) ---- */
  const conc = own(X, "#b9b3a8", { r: 0.85 }), wa = (h) => own(X, h, { r: 0.25 });
  const walls = [boxG(1.2, 0.5, 0.08, -6.9, 0, -0.32), boxG(1.2, 0.5, 0.08, -6.9, 0, 0.32), boxG(1.0, 0.5, 0.08, -5.7, 0, -0.42), boxG(1.0, 0.5, 0.08, -5.7, 0, 0.42), boxG(5.6, 0.08, 2.2, 0, 0, 0),
    boxG(0.08, 0.7, 2.2, -2.8, 0, 0), boxG(0.08, 0.7, 2.2, 2.8, 0, 0), boxG(5.6, 0.7, 0.08, 0, 0, -1.1), boxG(5.6, 0.7, 0.08, 0, 0, 1.1), boxG(0.06, 0.7, 2.2, -2.24, 0, 0), boxG(0.06, 0.7, 2.2, -0.56, 0, 0),
    boxG(1.6, 0.4, 0.07, 6.9, 0, -0.32), boxG(1.6, 0.4, 0.07, 6.9, 0, 0.32)];
  mesh(X, mergeG(walls), conc);
  const cl = (x, z, r) => { mesh(X, mergeG([new T.CylinderGeometry(r + 0.06, r + 0.06, 0.6, 40, 1, true).translate(x, 0.3, z), cylG(r, 0.05, x, 0, z, 40)]), own(X, "#b9b3a8", { r: 0.85, side: 1 })); return mesh(X, cylG(r, 0.02, x, 0.5, z, 40), wa("#7c6f4f")); };
  const pcW = cl(-4.0, 0.5, 0.9), scW = cl(4.3, 0.2, 1.05);
  const chW = mesh(X, mergeG([boxG(1.2, 0.02, 0.56, -6.9, 0.36, 0), boxG(1.0, 0.02, 0.76, -5.7, 0.36, 0)]), wa("#6b5a3c"));
  const anW = mesh(X, boxG(0.54, 0.02, 2.04, -2.52, 0.58, 0), wa("#4c3b4d")), axW = mesh(X, boxG(1.62, 0.02, 2.04, -1.4, 0.58, 0), wa("#5e5236")), oxW = mesh(X, boxG(3.3, 0.02, 2.04, 1.12, 0.58, 0), wa("#8a7350"));
  const uvW = mesh(X, boxG(1.6, 0.02, 0.56, 6.9, 0.3, 0), wa("#38bdf8"));
  const lampM = own(X, "#ddd6fe", { e: "#8b5cf6", ei: 1 }), lg = []; for (let k = 0; k < 6; k++) lg.push(boxG(0.03, 0.5, 0.5, 6.4 + k * 0.2, 0.05, 0)); mesh(X, mergeG(lg), lampM);
  const NB = 14, bars = imesh(X, new T.BoxGeometry(0.02, 0.6, 0.02), own(X, "#334155", { m: 0.6 }), NB), rake = X.box(0.08, 0.05, 0.56, "#f59e0b", { m: 0.4 }); X.add(rake, -6.75, 0.4, 0);
  const bridge = (x, z, r) => { const g = new T.Group(); g.add(new T.Mesh(boxG(2 * r, 0.06, 0.16, 0, 0.62, 0), own(X, "#64748b", { m: 0.5 }))); g.add(new T.Mesh(cylG(0.08, 0.2, 0, 0.5, 0), own(X, "#475569", { m: 0.5 }))); X.add(g, x, 0, z); return g; };
  const br1 = bridge(-4.0, 0.5, 0.9), br2 = bridge(4.3, 0.2, 1.05);
  const mix = imesh(X, new T.BoxGeometry(0.36, 0.03, 0.06), own(X, "#e2e8f0", { m: 0.5 }), 3);
  const NBu = isLow() ? 300 : 800, bu = cloud(X, NBu, "#f1f5f9", 0.05, { op: 0.7 }), br = rng(3); for (let i = 0; i < NBu; i++) { bu.a[i * 3] = -0.5 + br() * 3.2; bu.a[i * 3 + 1] = 0.6 + br() * 0.12; bu.a[i * 3 + 2] = -1 + br() * 2; } bu.upd();
  const pipeC = (pts, c, r = 0.05) => X.add(X.tube(pts, r, c), 0, 0, 0);
  pipeC([[-6.3, 0.3, 0], [-5.1, 0.3, 0.5], [-4.95, 0.4, 0.5]], "#78716c"); pipeC([[-3.05, 0.4, 0.5], [-2.85, 0.55, 0.3]], "#78716c"); pipeC([[2.8, 0.55, 0.2], [3.25, 0.45, 0.2]], "#78716c"); pipeC([[5.35, 0.4, 0.2], [6.1, 0.35, 0]], "#38bdf8");
  pipeC([[2.6, 0.75, -0.9], [0.5, 1.0, -1.35], [-1.9, 0.8, -1.3], [-2.1, 0.65, -0.9]], "#f59e0b", 0.045); pipeC([[4.3, 0.1, -0.9], [3.0, 0.9, -1.75], [-1.0, 1.1, -1.8], [-2.5, 0.7, -1.0]], "#a16207", 0.05);
  pipeC([[4.6, 0.1, -0.85], [4.8, 0.3, -1.9], [5.6, 0.4, -2.2]], "#57534e", 0.04); mesh(X, cylG(0.4, 0.6, 5.9, 0, -2.4, 24), conc);
  X.label("IR (дотоод эргэлт)", [0.5, 1.25, -1.35]); X.label("RAS", [-1.0, 1.3, -1.8]); X.label("WAS → өтгөрүүлэгч", [5.9, 0.95, -2.4]);
  const LB = [["Сараалж", -6.9, -0.2, "scr"], ["Элс баригч", -5.7, 0.7, "grit"], ["Анхдагч тунгаагуур", -4.0, 1.2, "pc"], ["Анаэроб", -2.52, 0.9, "an"], ["Аноксик", -1.4, 0.9, "ax"], ["Аэроб", 1.12, 0.9, "ox"], ["Хоёрдогч тунгаагуур", 4.3, 1.25, "sc"], ["UV", 6.9, 0.7, "uv"]];
  LB.forEach(([n, x, z]) => X.label(n, [x, 1.0, z]));
  const info = (k) => { const r = R, o = r.o; X.note(k === "scr" ? `Сараалж b = ${o.b} мм: Δh (цэвэр) ${nf(r.hl * 100, 1)} см, шигшээс ${nf(r.scrn, 1)} м³/хоног` : k === "grit" ? `Элс баригч: элс ${nf(r.grit, 1)} м³/хоног (0.03 м³/1000 м³ — сургалтын)` : k === "pc" ? `Анхдагч: БХХ −${nf(r.rB, 0)} %, TSS −${nf(r.rT, 0)} %, лаг ${grp(r.PS)} кг/хоног` :
    k === "sc" ? `Хоёрдогч: A = ${grp(r.A2)} м², SLR ${nf(r.slr, 2)} кг/м²·ц, TSS ${nf(r.TSSe, 1)} мг/л` : k === "uv" ? `UV ${o.uv} мЖ/см²: гэдэсний савханцар ${grp(r.FC)} /100 мл` : `Биореактор V = ${grp(r.V)} м³, MLSS ${grp(r.Xt)} мг/л, F/M ${nf(r.FM, 2)}`); };
  [[chW, "scr"], [pcW, "pc"], [scW, "sc"], [uvW, "uv"], [anW, "an"], [axW, "ax"], [oxW, "ox"]].forEach(([m, k]) => X.tag(m, LB.find((q) => q[3] === k)[0], () => info(k)));
  const tr = X.sphere(0.12, "#facc15", { e: "#facc15" }); tr.visible = false; X.add(tr, -7.4, 0.5, 0);
  const PATH = [[-7.5, 0.45, 0], [-6.3, 0.42, 0], [-5.2, 0.42, 0.3], [-4.0, 0.56, 0.5], [-2.9, 0.62, 0.3], [-2.5, 0.63, 0], [-1.4, 0.63, 0], [1.1, 0.63, 0], [2.7, 0.63, 0.2], [4.3, 0.56, 0.2], [6.1, 0.36, 0], [7.7, 0.36, 0]];
  const { g: sg, scr } = stand(X, 5.6, 1.85, 1.35, { px: 1024 }); X.add(sg, -2.2, 0, -3.0);
  const cOk = X.col("#7c6f4f"), cBad = X.col("#3f3a2a"), cClr = X.col("#38bdf8");

  function drawScr() {
    dirtyS = false; const r = R, o = r.o;
    scr.set((c, W, H) => {
      txt(c, "ЦЦБ — A2O · SCADA", 22, 26, { f: FT(24), c: "#7dd3fc" }); txt(c, `Q ${grp(o.Q)} м³/хоног · T ${nf(o.T, 1)} °C · SRT ${nf(r.srt, 1)} хон · MLSS ${grp(r.Xt)} мг/л · F/M ${nf(r.FM, 2)}`, 300, 26, { f: FT(19, 600), c: "#cbd5e1", mw: W - 320 });
      const E = [["БХХ₅", r.BODe, LIM.BOD], ["TSS", r.TSSe, LIM.TSS], ["NH₄-N", r.Ne, LIM.NH], ["TN", r.TNe, LIM.TN], ["TP", r.TPe, LIM.TP], ["Г.савх.", r.FC, LIM.FC]];
      E.forEach(([n, v, lim], i) => { const x = 22 + i * 165, bad = v > lim; c.fillStyle = bad ? "#7f1d1d" : "#14532d"; rr(c, x, 52, 155, 92, 10); c.fill(); txt(c, n, x + 10, 72, { f: FT(18, 600), c: "#e2e8f0" });
        txt(c, n === "Г.савх." ? grp(v) : nf(v, 2), x + 10, 104, { f: FT(26), c: "#fff", mw: 140 }); txt(c, `≤ ${grp(lim)}`, x + 10, 130, { f: FT(16, 600), c: "#cbd5e1" }); });
      const L1 = [`Анхдагч: БХХ −${nf(r.rB, 0)} %, TSS −${nf(r.rT, 0)} %, анхдагч лаг ${grp(r.PS)} кг/хон`, `Нитрификац: NH₄-N ${nf(r.Ne, 2)} мг/л${r.wash ? " — УГААГДАЛТ (аэроб SRT бага)" : ""}; NOx ${nf(r.NOx, 1)} → NO₃ ${nf(r.NO3, 1)} мг/л`,
        `Денитрификац ${grp(r.DN)} кг N/хон (чадал ${grp(r.cap)}); EBPR: P −${nf(r.Prem, 2)} мг/л`, `Лаг P_X,TSS ${grp(r.PXtss)} кг/хон · O₂ ${grp(r.Ro)} кг/хон · агаар ${grp(r.air)} м³/мин · үлээгүүр ${grp(r.kW)} кВт`, `Хоёрдогч: SOR ${nf(o.sor, 1)} м/хон, SLR ${nf(r.slr, 2)} кг/м²·ц${r.slr > 6.5 ? " — ХЭТ АЧААЛАЛ" : ""}`];
      L1.forEach((s, i) => txt(c, s, 22, 172 + i * 30, { f: FT(19, 600), c: /УГААГДАЛТ|ХЭТ/.test(s) ? "#fca5a5" : "#e2e8f0", mw: W - 44 }));
      c.fillStyle = r.ok ? "#16a34a" : "#dc2626"; rr(c, 22, H - 42, W - 44, 32, 8); c.fill(); txt(c, r.ok ? "MNS 4943 (сургалтын утга): БҮХ ҮЗҮҮЛЭЛТ ХАНГАНА" : "MNS 4943 (сургалтын утга): ХАНГАХГҮЙ ҮЗҮҮЛЭЛТТЭЙ", W / 2, H - 26, { f: FT(19), c: "#fff", a: "center" });
    });
  }
  function setChart() {
    const r = R, o = r.o, cv = P.cv; X.bars(null);
    if (cv === "srt") {
      X.chartCfg({ x: "SRT, хоног", y: "мг/л", type: "line", series: [{ n: "NH₄-N", c: "#7c3aed" }, { n: "TN", c: "#0284c7" }, { n: "TP", c: "#16a34a" }], xr: [2, 30], yr: [0, 40], lines: [{ x: r2(r.srt, 1), n: "Одоогийн SRT", c: "#64748b" }, { y: LIM.TN, n: "TN 15", c: "#0284c7" }, { y: LIM.NH, n: "NH₄ 6", c: "#7c3aed" }] });
      const a = [], b = [], c = []; for (let s = 2; s <= 30; s += 0.5) { const q = run(o, s); a.push([s, r2(Math.min(40, q.Ne), 2)]); b.push([s, r2(Math.min(40, q.TNe), 2)]); c.push([s, r2(q.TPe, 2)]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c);
    } else if (cv === "bal") {
      const kg = o.Q / 1000, tkn = o.TKN * kg, cell = 0.12 * r.PXbio; X.chartCfg({ x: "Азотын урсгал", y: "кг N/хоног", type: "line", series: [{ n: "N" }], lines: [], xr: null, yr: null });
      X.bars([["TKN орох", r2(tkn, 0), "#475569"], ["Лаг руу", r2(cell, 0), "#a16207"], ["NH₄ гарах", r2(r.Ne * kg, 0), "#7c3aed"], ["NO₃ гарах", r2(r.NO3 * kg, 0), "#0284c7"], ["N₂ (ден.)", r2(r.DN, 0), "#16a34a"], ["Орг. N", r2(1.5 * kg, 0), "#94a3b8"]]);
    } else {
      X.chartCfg({ x: "Үзүүлэлт", y: "C / хэм хэмжээ", type: "line", series: [{ n: "C/MNS" }], lines: [{ y: 1, n: "MNS 4943", c: "#dc2626" }], xr: null, yr: [0, 3] });
      X.bars([["БХХ₅", r.BODe / LIM.BOD], ["TSS", r.TSSe / LIM.TSS], ["NH₄-N", r.Ne / LIM.NH], ["TN", r.TNe / LIM.TN], ["TP", r.TPe / LIM.TP], ["Г.савх.", Math.log10(r.FC) / 3]].map(([n, v]) => [n, r2(Math.min(3, v), 3), v > 1 ? "#dc2626" : "#16a34a"]));
    }
  }
  function refresh() { R = run(opt()); const spc = 0.02 + 0.03 * R.o.b / 15, nv = Math.min(NB, Math.floor(0.52 / spc)); for (let i = 0; i < NB; i++) if (i < nv) put(bars, i, -6.75, 0.35, -0.26 + (i + 0.5) * spc); else hide(bars, i); bars.instanceMatrix.needsUpdate = true;
    const q = clamp(R.TSSe / 40, 0, 1); scW.material.color.copy(cClr).lerp(cOk, 0.3 + 0.6 * q); oxW.material.color.copy(cOk).lerp(cBad, clamp((R.Xt - 2500) / 5000, 0, 1)); lampM.emissiveIntensity = 0.2 + R.o.uv / 40; setChart(); dirtyS = true; }

  return {
    title: "Бохир ус цэвэрлэх байгууламж: сараалжаас UV хүртэлх урсгал, A2O-ийн N ба P зайлуулалт, SRT ба масс баланс",
    goal: "Улаанбаатарын Төв цэвэрлэх байгууламжийн (ЦЦБ) хэмжээний урсгалаар <b>сараалж → элс баригч → анхдагч тунгаагуур → A2O (анаэроб, аноксик, аэроб) → хоёрдогч тунгаагуур → UV</b> шат бүрийн тооцоог хийх; <b>SRT</b>, дотоод эргэлт (IR), RAS, DO-ийн нөлөөгөөр нитрификац, денитрификац, биологийн P зайлуулалтыг; лагийн гарц, хүчилтөрөгч ба үлээгүүрийн чадлыг тооцож, гаргалгааг <b>MNS 4943</b>-тай жишиж, өвлийн хүйтэн (10–12 °C) бохир усанд горимыг тохируулах.",
    kit: ["Механик сараалж (налуу 60°, саваа 10 мм)", "Агаартай элс баригч", "Радиаль анхдагч ба хоёрдогч тунгаагуур (эргэх хусуур)", "A2O биореактор: холигч, нарийн бөмбөлөгт агааржуулагч, IR насос", "RAS/WAS насос, лаг өтгөрүүлэгч", "UV суваг", "Онлайн анализатор: NH₄, NO₃, PO₄, DO, MLSS"],
    theory: "<p><b>Сараалж (Киршмер):</b> Δh = β(w/b)<sup>4/3</sup>·v²/(2g)·sinθ, β = 2.42. <b>Анхдагч (Crites–Tchobanoglous):</b> R = t/(a + bt) — БХХ: a = 0.018, b = 0.020; TSS: a = 0.0075, b = 0.014 (t, ц).</p>" +
      "<p><b>Гетеротроф (Монод, тогтвортой CSTR):</b> S = K<sub>s</sub>(1 + bθ<sub>x</sub>)/(θ<sub>x</sub>(Yk − b) − 1), μ<sub>max</sub> = 6·1.07<sup>T−20</sup>, K<sub>s</sub> = 20 мг bsCOD/л, Y = 0.45, b = 0.12·1.04<sup>T−20</sup>. <b>Нитрификатор</b> аэроб SRT-ээр: N = K<sub>n</sub>(1 + b<sub>n</sub>θ<sub>a</sub>)/(θ<sub>a</sub>(μ<sub>n</sub>·DO/(K<sub>o</sub> + DO) − b<sub>n</sub>) − 1), μ<sub>n</sub> = 0.75·1.07<sup>T−20</sup> — θ<sub>a</sub>μ<sub>n</sub> ≤ 1 бол угаагдана.</p>" +
      "<p><b>Лаг:</b> P<sub>X,bio</sub> = QY(S₀ − S)/(1 + bθ) + f<sub>d</sub>bθ·(…) + QY<sub>n</sub>NO<sub>x</sub>/(1 + b<sub>n</sub>θ), P<sub>X,TSS</sub> = P<sub>X,bio</sub>/0.85 + Q(nbVSS + iTSS); MLSS = θ<sub>x</sub>P<sub>X,TSS</sub>/V. <b>MLE:</b> NO₃ = NO<sub>x</sub>/(IR + R + 1), аноксийн чадал SDNR·V<sub>ax</sub>·X. <b>EBPR:</b> ~10 г rbCOD / г P; RAS-ийн нитрат rbCOD-ийг 5.2 г/г зарцуулна.</p>" +
      "<p><b>O₂:</b> R<sub>o</sub> = Q(S₀ − S) − 1.42P<sub>X,h</sub> + 4.57Q·NO<sub>x</sub> − 2.86·N<sub>ден</sub>; 1300 м-т p₁ = 86.6 кПа тул агаарын нягт бага, үлээгүүрийн P = wRT₁/(29.7·0.283·e)·[(p₂/p₁)<sup>0.283</sup> − 1]. <b>Хоёрдогч:</b> SOR = Q/A, SLR = (Q + Q<sub>r</sub>)X/A ≤ 6 кг/м²·ц. MNS 4943 (сургалтын утга): БХХ₅ 20, TSS 50, NH₄-N 6, TN 15, TP 1.5 мг/л, гэдэсний савханцар 1000/100 мл.</p>",
    safety: "Сараалж, хүлээн авах камерт H₂S ба CH₄ хуримтлагдана — хийн мэдрэгч, албадан агааржуулалт, хоёр хүний зарчим, гарах бүс. Тунгаагуурын хашлагагүй хэсэгт аврах цагираг; хусуурын гүүрийг хөдөлгөөнтэй үед засварлахгүй (LOTO). Бохир устай харьцахад гепатит A, тетанус вакцин, бээлий, гутал; лагтай ажилласны дараа гараа ариутгана.",
    steps: ["Орох урсгал, бохирдлын ачааллыг тохируулж анхдагч шатыг тооцно", "SRT-ийг өөрчилж нитрификацын угаагдалт ба NH₄-N-ийг ажиглана", "IR ба аноксийн хувийг тааруулж TN-ийг 15 мг/л-ээс доош оруулна", "RAS-ийн нитрат ба EBPR-ийн P зайлуулалтыг шалгана", "Хоёрдогч тунгаагуурын SOR, SLR ба UV тунг шалгана", "Дээж авч MNS 4943-тай жишин, лаг ба эрчим хүчийг дүгнэнэ"],
    params: [
      { k: "Q", n: "Орох зарцуулалт Q", u: "м³/хоног", min: 20000, max: 250000, step: 5000, v: 160000 },
      { k: "T", n: "Бохир усны температур", u: "°C", min: 8, max: 22, step: 0.5, v: 12 },
      { k: "BOD", n: "Орох БХХ₅", u: "мг/л", min: 150, max: 450, step: 5, v: 280 },
      { k: "TKN", n: "Орох TKN", u: "мг/л", min: 30, max: 80, step: 1, v: 55 },
      { k: "TP", n: "Орох TP", u: "мг/л", min: 4, max: 12, step: 0.5, v: 8 },
      { k: "TSS", n: "Орох TSS", u: "мг/л", min: 200, max: 500, step: 10, v: 320 },
      { k: "b", n: "Сараалжны завсар b", u: "мм", min: 6, max: 25, step: 1, v: 15 },
      { k: "hp", n: "Анхдагч тунгаагуурын HRT", u: "ц", min: 1, max: 3, step: 0.1, v: 2 },
      { k: "hrt", n: "Биореакторын HRT", u: "ц", min: 6, max: 24, step: 0.5, v: 12 },
      { k: "fax", n: "Аноксик бүсийн хувь", u: "%", min: 15, max: 45, step: 1, v: 30 },
      { k: "srt", n: "Лагийн нас SRT", u: "хоног", min: 3, max: 30, step: 0.5, v: 12 },
      { k: "IR", n: "Дотоод эргэлт IR", u: "×Q", min: 0, max: 5, step: 0.1, v: 3 },
      { k: "Rr", n: "RAS-ийн харьцаа R", u: "×Q", min: 0.3, max: 1.2, step: 0.05, v: 0.6 },
      { k: "DO", n: "Аэроб бүсийн DO", u: "мг/л", min: 0.5, max: 3, step: 0.1, v: 2 },
      { k: "sor", n: "Хоёрдогчийн SOR", u: "м/хоног", min: 12, max: 40, step: 1, v: 20 },
      { k: "uv", n: "UV тун", u: "мЖ/см²", min: 10, max: 60, step: 1, v: 30 },
      { k: "cv", n: "График", opts: [["eff", "Гаргалгаа / MNS 4943"], ["srt", "SRT-ийн шүүрдэлт"], ["bal", "Азотын масс баланс"]], v: "eff" },
    ],
    actions: [{ k: "rec", n: "Дээж авч бүртгэх", pri: true, icon: "rec" }, { k: "trace", n: "Урсгалыг дагах", icon: "play" }, { k: "win", n: "Өвлийн горим (11 °C) шалгах", icon: "zap" }],
    chart: { x: "Үзүүлэлт", y: "C / хэм хэмжээ", type: "line", series: [{ n: "C/MNS" }] },
    cols: ["SRT, хон", "T, °C", "IR", "MLSS, мг/л", "F/M", "БХХ₅", "TSS", "NH₄-N", "NO₃-N", "TN", "TP", "Лаг, кг/хон", "Үлээгүүр, кВт", "MNS 4943"],
    view: { pos: [0.2, 8.6, 10.2], target: [0.2, 0.4, -0.3] },
    reset() { trace = -1; tr.visible = false; refresh(); X.result(null); },
    onParam(k) { if (k === "cv") { setChart(); return; } refresh(); if (k === "srt" || k === "T") X.step(1); if (k === "IR" || k === "fax") X.step(2); if (k === "Rr") X.step(3); if (k === "sor" || k === "uv") X.step(4); if (["Q", "BOD", "TKN", "hp"].includes(k)) X.step(0); },
    onAction(k) {
      const r = R;
      if (k === "rec") { X.row([r2(r.srt, 1), r2(r.o.T, 1), r2(r.o.IR, 1), Math.round(r.Xt), r2(r.FM, 3), r2(r.BODe, 1), r2(r.TSSe, 1), r2(r.Ne, 2), r2(r.NO3, 2), r2(r.TNe, 2), r2(r.TPe, 2), Math.round(r.PXtss), Math.round(r.kW), r.ok ? "хангана" : "хангахгүй"]);
        X.result(`<b>Дээж:</b> БХХ₅ ${nf(r.BODe, 1)}, TSS ${nf(r.TSSe, 1)}, NH₄-N ${nf(r.Ne, 2)}, TN ${nf(r.TNe, 1)}, TP ${nf(r.TPe, 2)} мг/л → ${r.ok ? "MNS 4943-ийг хангана" : "<b>MNS 4943-ийг хангахгүй</b>"}. Лагийн гарц ${grp(r.PXtss)} кг/хоног (${nf(r.PXtss / (r.o.Q * r.o.BOD / 1000), 2)} кг/кг БХХ), ${grp(r.PXtss / 8)} м³/хоног (0.8 %). ${r.wash ? "Аэроб SRT нитрификаторын хамгийн бага SRT-ээс бага — SRT-ийг нэмэгдүүл." : ""}`); X.step(5); }
      else if (k === "trace") { trace = 0; tr.visible = true; X.act("trace", { n: "Урсгал дагаж байна…", on: true }); }
      else if (k === "win") { const o = opt(), a = run(Object.assign({}, o, { T: 11 })); let s = 3; while (s < 40 && run(Object.assign({}, o, { T: 11 }), s).Ne > 1) s += 0.5;
        X.result(`<b>Өвлийн горим (T = 11 °C):</b> одоогийн SRT ${nf(o.srt, 1)} хоногт NH₄-N ${nf(a.Ne, 2)} мг/л${a.wash ? " (нитрификатор угаагдана)" : ""}, TN ${nf(a.TNe, 1)} мг/л. NH₄-N ≤ 1 мг/л байх SRT ≈ <b>${s >= 40 ? "> 40" : nf(s, 1)} хоног</b> (аэроб бүсийн хувь ${nf((0.9 - o.fax) * 100, 0)} %, DO ${o.DO} мг/л). Хүйтэнд μ<sub>n</sub> 20 °C-ынхаас ${nf((1 - Math.pow(1.07, -9)) * 100, 0)} %-иар бага тул SRT ба MLSS-ийг нэмэгдүүлдэг.`); X.step(1); }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); if (!R) return; rot += dt;
      br1.rotation.y = rot * 0.25; br2.rotation.y = rot * 0.2; rake.position.y = 0.25 + 0.3 * (0.5 + 0.5 * Math.sin(rot * 0.8));
      for (let k = 0; k < 3; k++) put(mix, k, k ? -1.4 + (k - 1.5) * 0.7 : -2.52, 0.6, 0, 1, 1, 1, rot * 4 + k); mix.instanceMatrix.needsUpdate = true;
      const air = clamp(R.air / 1500, 0.1, 1), nb = Math.round(NBu * air), sp = 0.4 + 0.6 * air;
      for (let i = 0; i < nb; i++) { let y = bu.a[i * 3 + 1] + 0.12 * sp * dt * (0.6 + ((i * 0.31) % 0.8)); if (y > 0.72) y = 0.6; bu.a[i * 3 + 1] = y; } bu.upd(nb);
      if (trace >= 0) { trace += dt * 1.1; const n = PATH.length - 1, s = Math.min(n - 1e-6, trace), i = s | 0, u = s - i; tr.position.set(lerp(PATH[i][0], PATH[i + 1][0], u), lerp(PATH[i][1], PATH[i + 1][1], u), lerp(PATH[i][2], PATH[i + 1][2], u));
        if (trace >= n) { trace = -1; tr.visible = false; X.act("trace", { n: "Урсгалыг дагах", on: false }); const hrt = R.o.hp + R.o.hrt + 24 * R.A2 * 4 / R.o.Q; X.note(`Нийт усны саатал ≈ ${nf(hrt, 1)} ц (анхдагч ${R.o.hp} + биореактор ${R.o.hrt} + хоёрдогч ≈ ${nf(24 * R.A2 * 4 / R.o.Q, 1)} ц)`); X.step(0); } }
      if (dirtyS && g8(dt)) drawScr();
    },
    read() { const r = R; if (!r) return []; return [["MLSS", grp(r.Xt), "мг/л"], ["F/M", nf(r.FM, 3), "кг/кг·хон"], ["Аэроб SRT", nf(r.srt * Math.max(0.2, 0.9 - r.o.fax), 1), "хоног"], ["NH₄-N гарах", nf(r.Ne, 2), "мг/л"], ["TN гарах", nf(r.TNe, 2), "мг/л"], ["TP гарах", nf(r.TPe, 2), "мг/л"], ["Лаг P_X,TSS", grp(r.PXtss), "кг/хоног"], ["O₂ хэрэгцээ", grp(r.Ro), "кг/хоног"], ["Үлээгүүр", grp(r.kW), "кВт"], ["SLR", nf(r.slr, 2), "кг/м²·ц"]]; },
    busy: () => trace >= 0,
    snap: () => ({ tr: r2(trace, 2) }),
    load(s) { if (!s) return; const t = num(s.tr, -1, 20, -1); if (t >= 0 && trace < 0) { trace = t; tr.visible = true; } refresh(); },
    dispose() {},
  };
};

/* ======================= air — Улаанбаатарын хотгорын агаарын бохирдол: инверс, хайрцгийн загвар, AQI ======================= */
M.air = (X) => {
  const P = X.p;
  const PK = ["pm25", "pm10", "so2", "no2", "co"], PN = { pm25: "PM2.5", pm10: "PM10", so2: "SO₂", no2: "NO₂", co: "CO" };
  // ялгарлын урсгал, мкг/м²·с (өвөл, хотгорын 3·10⁸ м² талбайд жигдэлсэн) — сургалтын утга
  const EM = { pm25: { ger: 1.7, trf: 0.12, chp: 0.6, oth: 0.15 }, pm10: { ger: 2.1, trf: 0.3, chp: 0.9, oth: 0.8 }, so2: { ger: 1.1, trf: 0.02, chp: 6, oth: 0.05 }, no2: { ger: 0.2, trf: 0.9, chp: 3, oth: 0.05 }, co: { ger: 25, trf: 8, chp: 0.5, oth: 0.3 } };
  const SRC = { ger: ["Гэр хороолол", "#dc2626"], trf: ["Тээвэр", "#2563eb"], chp: ["ТЦС (фумигаци)", "#7c3aed"], oth: ["Бусад (тоос, УХЗ)", "#a16207"] }, SK = Object.keys(SRC);
  const KD = { pm25: 1e-5, pm10: 3e-5, so2: 2e-5, no2: 1.5e-5, co: 0 }, BG = { pm25: 8, pm10: 20, so2: 3, no2: 6, co: 200 };
  // MNS 4585:2016 — 24 цагийн дундаж, мкг/м³ (сургалтын утга)
  const MNS = { pm25: 50, pm10: 100, so2: 50, no2: 50, co: 10000 };
  // US EPA AQI (2024) завсрууд; хийг ppb/ppm руу 25 °C-д шилжүүлнэ (SO₂ 2.62, NO₂ 1.88 мкг/м³ = 1 ppb, CO 1145 мкг/м³ = 1 ppm)
  const BP = { pm25: [0, 9, 35.4, 55.4, 125.4, 225.4, 325.4], pm10: [0, 54, 154, 254, 354, 424, 604], so2: [0, 35, 75, 185, 304, 604, 1004], no2: [0, 53, 100, 360, 649, 1249, 2049], co: [0, 4.4, 9.4, 12.4, 15.4, 30.4, 50.4] }, CV = { pm25: 1, pm10: 1, so2: 2.62, no2: 1.88, co: 1145 };
  const AQ = [0, 50, 100, 150, 200, 300, 500], AQN = ["Сайн", "Дунд зэрэг", "Мэдрэг бүлэгт эрүүл бус", "Эрүүл бус", "Маш эрүүл бус", "Аюултай"], AQC = ["#22c55e", "#eab308", "#f97316", "#dc2626", "#7e22ce", "#7f1d1d"];
  const aqi = (k, c) => { const v = c / CV[k], b = BP[k]; for (let i = 1; i < 7; i++) if (v <= b[i]) return AQ[i - 1] + (AQ[i] - AQ[i - 1]) * (v - b[i - 1]) / (b[i] - b[i - 1]); return 500; };
  const aqc = (a) => Math.min(5, a <= 50 ? 0 : a <= 100 ? 1 : a <= 150 ? 2 : a <= 200 ? 3 : a <= 300 ? 4 : 5);
  // цагийн профайл (дундаж = 1): гэрийн зуухны түлэлт, тээвэр
  const FG = [0.6, 0.4, 0.3, 0.3, 0.3, 0.5, 1.4, 1.8, 1.4, 0.8, 0.5, 0.4, 0.4, 0.4, 0.5, 0.7, 1.0, 1.6, 2.2, 2.4, 2.2, 1.8, 1.2, 0.8], FT2 = [0.3, 0.2, 0.2, 0.2, 0.3, 0.6, 1.2, 1.9, 1.8, 1.2, 1.0, 1.0, 1.1, 1.0, 1.0, 1.1, 1.4, 1.9, 1.9, 1.4, 1.0, 0.7, 0.5, 0.4];
  const DIR = ["Х", "ЗХ", "З", "ЗӨ", "Ө", "БӨ", "Б", "БХ"], ROSE = { win: [10, 5, 6, 4, 5, 9, 22, 39], spr: [12, 6, 8, 6, 8, 12, 20, 28], sum: [14, 10, 12, 9, 10, 12, 15, 18] }; // хойд=0 (z−), цагийн зүүний дагуу; сургалтын
  const SEA = { win: { dT: 4.5, u: 1.4, gf: 1, cf: 1, n: "Өвөл (1-р сар)" }, spr: { dT: 1.5, u: 3.5, gf: 0.45, cf: 0.7, n: "Хавар (4-р сар)" }, sum: { dT: 0, u: 3, gf: 0.08, cf: 0.45, n: "Зун (7-р сар)" } };
  const NH = 72, SPH = 3; // 72 цаг; анимаци 3 цаг/с
  let seed = 1, R = null, tt = -1, cmpRes = null, dirtyF = true, dirtyS = true;
  const g5 = gate(5), g8 = gate(8);
  const opt = () => ({ sea: oneOf(P.sea, ["win", "spr", "sum"], "win"), dT: num(P.dT, 0, 10, 4.5), u: num(P.u, 0.3, 8, 1.4), con: num(P.con, 0, 100, 0) / 100, fuel: !!P.fuel, he: num(P.he, 100, 500, 250), pol: oneOf(P.pol, PK, "pm25") });
  function sim(o, sd = seed) {
    const r = rng(sd), S = SEA[o.sea], rose = ROSE[o.sea], cum = []; let a = 0; for (const v of rose) cum.push((a += v) / 100);
    const Hn = 300 / (1 + 0.6 * o.dT), Hd = 1400 / (1 + 0.25 * o.dT), H = new Float32Array(NH + 1), U = new Float32Array(NH + 1), D = new Uint8Array(NH + 1), C = {}, CS = {};
    let d = 7; for (let h = 0; h <= NH; h++) { const hh = h % 24, sh = hh < 9 || hh > 17 ? 0 : Math.sin(Math.PI * (hh - 9) / 8); H[h] = Hn + (Hd - Hn) * Math.pow(Math.max(0, sh), 0.8);
      if (r() > 0.7) { const q = r(); d = cum.findIndex((c) => q <= c); if (d < 0) d = 7; } D[h] = d; U[h] = Math.max(0.3, o.u * (0.7 + 0.6 * Math.max(0, sh)) * Math.exp(0.35 * r.g())); }
    const gm = S.gf * (1 - o.con), fx = { pm25: o.fuel ? 0.5 : 1, pm10: o.fuel ? 0.55 : 1, so2: o.fuel ? 1.2 : 1, no2: 1, co: o.fuel ? 0.7 : 1 };
    for (const k of PK) {
      const e = EM[k], c = new Float32Array(NH + 1), cs = {}; for (const s of SK) cs[s] = 0; let x = BG[k], xs = { ger: 0, trf: 0, chp: 0, oth: 0 };
      for (let h = 0; h < NH; h++) for (let m = 0; m < 60; m++) {
        const tH = h + m / 60, hh = Math.floor(tH) % 24, Hm = lerp(H[h], H[h + 1], m / 60), dH = (H[h + 1] - H[h]) / 3600, u = U[h], Lx = D[h] % 4 === 2 || D[h] % 4 === 0 ? (D[h] % 4 === 0 ? 11000 : 30000) : 16000;
        const fum = Math.exp(-Math.max(0, o.he - Hm) / 120), q = { ger: e.ger * gm * fx[k] * FG[hh], trf: e.trf * FT2[hh], chp: e.chp * S.cf * fum, oth: e.oth * (o.sea === "spr" && k === "pm10" ? 3 : 1) };
        const loss = u / Lx + KD[k] + Math.max(0, dH) / Hm;
        for (const s of SK) xs[s] += 60 * (q[s] / Hm - xs[s] * loss);
        x = BG[k] + xs.ger + xs.trf + xs.chp + xs.oth; if (m === 59) { c[h + 1] = x; if (h >= 48) for (const s of SK) cs[s] += xs[s] / 24; }
      }
      c[0] = BG[k]; C[k] = c; CS[k] = cs;
    }
    const st = {}; for (const k of PK) { const c = C[k]; let mx = 0, hi = 0, d24 = [0, 0, 0]; for (let h = 1; h <= NH; h++) { mx = Math.max(mx, c[h]); d24[Math.floor((h - 1) / 24)] += c[h] / 24; if (aqi(k, c[h]) > 150) hi++; } st[k] = { mx, hi, d24, d24m: Math.max(...d24), amax: aqi(k, mx) }; }
    return { o, H, U, D, C, CS, st, Hn, Hd };
  }

  /* ---- 3D: хотгорын рельеф (өндөр — 1 дм : 600 м), гэр хороолол, ТЦС, инверсийн давхарга ---- */
  const YB = 0.05, NX = 96, NZ = 44, gnd = field(X, NX, NZ, 16, 7, { r: 1 }), vr = vnoise(rng(2024), 33), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const elev = (x, z) => 950 * smooth(1.5, 3.3, z) * (0.7 + 0.5 * vr(x * 1.6 + 16, z * 2 + 10)) + 560 * smooth(-1.1, -3.4, z) * (0.6 + 0.6 * vr(x * 1.4 + 3, z * 2 + 20)) + 220 * smooth(5.5, 8, Math.abs(x)) - 12 * Math.exp(-(((z - 1.15) / 0.18) ** 2));
  const EL = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) EL[j * NX + i] = Math.max(-12, elev(gnd.X(i), gnd.Z(j)));
  gnd.setH((i, j) => YB + EL[j * NX + i] / 600);
  const sk = []; sk.push(boxG(16, YB, 0.04, 0, 0, 3.48), boxG(16, YB, 0.04, 0, 0, -3.48)); mesh(X, mergeG(sk), own(X, "#78716c"));
  const gr = rng(9), NG = isLow() ? 160 : 300, gerG = mergeG([cylG(0.045, 0.04, 0, 0, 0, 10), new T.ConeGeometry(0.052, 0.035, 10).translate(0, 0.057, 0)]), gers = imesh(X, gerG, own(X, "#f8fafc", { r: 0.8 }), NG), GP = [];
  for (let k = 0; k < NG; k++) { let x, z, e, t = 0; do { x = -6 + gr() * 11.5; z = -2.7 + gr() * 1.7; e = elev(x, z); } while (e > 420 && ++t < 20); GP.push([x, z, YB + e / 600 + 0.08]); put(gers, k, x, YB + e / 600, z, 1, 1, 1, gr() * 6); } gers.instanceMatrix.needsUpdate = true;
  const NA = 70, apts = imesh(X, new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), own(X, "#cbd5e1", { r: 0.6 }), NA);
  for (let k = 0; k < NA; k++) { const x = -3.5 + gr() * 7.5, z = -0.9 + gr() * 1.7; put(apts, k, x, YB + Math.max(0, elev(x, z)) / 600, z, 0.12 + gr() * 0.12, 0.15 + gr() * 0.45, 0.1 + gr() * 0.1, gr() * 0.3); } apts.instanceMatrix.needsUpdate = true;
  const STK = [[-6.3, -0.1], [-5.5, 0.15], [-4.7, -0.35]]; mesh(X, mergeG(STK.map(([x, z]) => cylG(0.07, 0.42, x, YB, z, 14, 0.1))), own(X, "#9ca3af")); mesh(X, mergeG(STK.map(([x, z]) => boxG(0.5, 0.25, 0.35, x + 0.3, YB, z))), own(X, "#64748b"));
  X.label("ТЦС-2/3/4", [-5.5, 0.9, 0]); X.label("Гэр хороолол", [-1, 1.0, -2.2]); X.label("Богд хан уул", [1.5, 2.1, 2.8]); X.label("Туул гол", [3.5, 0.35, 1.2]);
  const lid = X.box(16, 0.01, 7, "#fb923c", { op: 0.16 }); lid.material.side = T.DoubleSide; X.add(lid, 0, 0.3, 0); const lidA = new T.Object3D(); lidA.position.set(6.2, 0.02, -2.4); lid.add(lidA); const lidL = X.label("Инверс", lidA);
  const NS2 = isLow() ? 600 : 1500, sm = cloud(X, NS2, "#57534e", 0.09, { op: 0.42 }), sst = new Float32Array(NS2 * 2), sr = rng(31);
  const NPL = 90, pl = cloud(X, NPL * 3, "#e5e7eb", 0.12, { op: 0.5 }), pst = new Float32Array(NPL * 3);
  for (let i = 0; i < NS2; i++) { sst[i * 2] = -sr() * 6; sst[i * 2 + 1] = (sr() * NG) | 0; } for (let i = 0; i < NPL * 3; i++) pst[i] = sr() * 3;
  const arrow = new T.Group(); arrow.add(new T.Mesh(cylG(0.05, 0.8, 0, -0.4, 0), own(X, "#0ea5e9"))); const cone = new T.Mesh(new T.ConeGeometry(0.14, 0.3, 12).translate(0, 0.55, 0), own(X, "#0ea5e9")); arrow.add(cone); arrow.children.forEach((m) => m.rotateX(Math.PI / 2)); X.add(arrow, 6.6, 2.4, 2.2);
  const { g: sg, scr } = stand(X, 5.2, 1.8, 2.0, { px: 1024 }); X.add(sg, -1.2, 0, -3.3);
  const base = pal(X, ["#a8a29e", "#d6d3d1"]), snow = X.col("#f1f5f9"), aqP = pal(X, AQC, 60), cT = new T.Color(), cityC = X.col("#9ca3af");
  // эх үүсвэрийн нягтын зураг (гэр + хотын төв) — салхиар шилжинэ
  const W0 = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = gnd.X(i), z = gnd.Z(j); W0[j * NX + i] = 0.25 + 1.6 * Math.exp(-(((z + 1.8) / 0.8) ** 2)) * smooth(-7, -5, x) * smooth(6, 4.5, x) + 0.8 * Math.exp(-(x * x) / 12 - ((z - 0) / 0.7) ** 2); }

  const hr = () => (tt < 0 ? (R ? NH : 0) : Math.min(NH, tt));
  function paintF() {
    const h = hr(), hi = Math.min(NH - 1, Math.floor(h)), u = h - hi, Hm = lerp(R.H[hi], R.H[hi + 1], u), k = R.o.pol, c = lerp(R.C[k][hi], R.C[k][hi + 1], u), d = R.D[Math.min(NH, Math.round(h))], ang = d * Math.PI / 4, sx = -Math.sin(ang), sz = Math.cos(ang), sh = clamp(R.U[hi] * 0.35, 0, 1.2);
    let wm = 0, nm = 0; for (let j = 0; j < NZ; j += 2) for (let i = 0; i < NX; i += 2) if (EL[j * NX + i] < 60) { wm += W0[j * NX + i]; nm++; } wm = wm / Math.max(1, nm);
    gnd.paint((i, j) => { const e = EL[j * NX + i], win = R.o.sea === "win", b = cT.copy(e > 380 && win ? snow : base(clamp(e / 900, 0, 1))); if (Math.abs(gnd.X(i)) < 4 && Math.abs(gnd.Z(j)) < 0.9 && e < 60) b.lerp(cityC, 0.5);
      const ii = clamp(Math.round(i - sx * sh * NX / 16), 0, NX - 1), jj = clamp(Math.round(j - sz * sh * NZ / 7), 0, NZ - 1), loc = c * W0[jj * NX + ii] / wm * clamp((Hm - e) / 80, 0, 1);
      const a = aqi(k, Math.max(BG[k], loc)); return a < 25 ? b : b.lerp(aqP(a / 500), clamp(0.25 + a / 300, 0, 0.85)); });
    lid.position.y = YB + Hm / 600; lidL.set(`Холих өндөр H = ${nf(Hm, 0)} м`); arrow.rotation.y = -ang; arrow.scale.setScalar(0.6 + 0.15 * R.U[hi]);
  }
  function drawScr() {
    dirtyS = false; const h = hr(), hi = Math.min(NH, Math.round(h)), o = R.o, k = o.pol, s = R.st;
    scr.set((c, W, H) => {
      txt(c, `Агаарын чанарын хяналт — ${SEA[o.sea].n}`, 22, 26, { f: FT(23), c: "#7dd3fc" }); txt(c, `${Math.floor(hi / 24) + 1}-р өдөр ${String(hi % 24).padStart(2, "0")}:00 · салхи ${DIR[R.D[hi]]} ${nf(R.U[hi], 1)} м/с · H ${nf(R.H[hi], 0)} м · VC ${grp(R.U[hi] * R.H[hi])} м²/с`, 22, 60, { f: FT(19, 600), c: "#cbd5e1", mw: W - 44 });
      PK.forEach((q, i) => { const v = R.C[q][hi], a = aqi(q, v), x = 22 + i * 198; c.fillStyle = AQC[aqc(a)]; rr(c, x, 82, 188, 112, 12); c.fill(); const dk = aqc(a) === 1;
        txt(c, PN[q], x + 12, 104, { f: FT(20), c: dk ? "#111" : "#fff" }); txt(c, q === "co" ? nf(v / 1000, 2) + " мг/м³" : nf(v, 0) + " мкг/м³", x + 12, 140, { f: FT(23), c: dk ? "#111" : "#fff", mw: 170 }); txt(c, `AQI ${nf(a, 0)}`, x + 12, 174, { f: FT(18, 600), c: dk ? "#111" : "#fff" }); });
      const ss = s[k]; txt(c, `${PN[k]}: 24ц дундаж ${ss.d24.map((v) => nf(k === "co" ? v / 1000 : v, k === "co" ? 2 : 0)).join(" / ")} ${k === "co" ? "мг/м³" : "мкг/м³"} · MNS 4585: ${k === "co" ? "10 мг/м³" : MNS[k]} · AQI > 150: ${ss.hi} цаг`, 22, 222, { f: FT(19, 600), c: ss.d24m > MNS[k] ? "#fca5a5" : "#86efac", mw: W - 44 });
      spark(c, 22, H - 84, W - 44, 70, R.C[k], "#f97316", 0, Math.max(...R.C[k]) * 1.05, Math.max(2, hi + 1)); c.strokeStyle = "#64748b"; c.strokeRect(22, H - 84, W - 44, 70);
    });
  }
  function setChart() {
    const k = R.o.pol, cv = P.cv, h = Math.round(hr()); X.bars(null);
    if (cv === "ts") { X.chartCfg({ x: "Цаг", y: `${PN[k]}, мкг/м³`, type: "line", series: [{ n: PN[k], c: "#f97316" }, { n: "24ц гулсах дундаж", c: "#7c3aed" }], xr: [0, NH], yr: null, lines: [{ y: MNS[k], n: "MNS 4585 (24ц)", c: "#dc2626" }] });
      const a = [], b = []; for (let i = 0; i <= h; i++) { a.push([i, r2(R.C[k][i], 1)]); if (i >= 24) { let s = 0; for (let j = i - 23; j <= i; j++) s += R.C[k][j]; b.push([i, r2(s / 24, 1)]); } } X.plotSet(0, a); X.plotSet(1, b); }
    else if (cv === "mh") { X.chartCfg({ x: "Цаг", y: "м · м/с", type: "line", series: [{ n: "Холих өндөр H, м", c: "#ea580c" }, { n: "Салхи u ×100, м/с", c: "#0284c7" }], xr: [0, NH], yr: null, lines: [{ y: R.o.he, n: "ТЦС-ын утааны өндөр", c: "#7c3aed" }] });
      const a = [], b = []; for (let i = 0; i <= h; i++) { a.push([i, r2(R.H[i], 0)]); b.push([i, r2(R.U[i] * 100, 0)]); } X.plotSet(0, a); X.plotSet(1, b); }
    else if (cv === "src") { X.chartCfg({ x: "Эх үүсвэр", y: `${PN[k]} хувь нэмэр, мкг/м³ (3-р өдөр)`, type: "line", series: [{ n: "" }], lines: [], xr: null, yr: null }); X.bars(SK.map((s) => [SRC[s][0], r2(R.CS[k][s], 1), SRC[s][1]])); }
    else { X.chartCfg({ x: "Салхины чиглэл", y: "Давтамж, %", type: "line", series: [{ n: "" }], lines: [], xr: null, yr: null }); X.bars(DIR.map((d, i) => [d, ROSE[R.o.sea][i], i === 7 ? "#0284c7" : "#94a3b8"])); }
  }
  function refresh(keep) { R = sim(opt()); if (!keep) tt = -1; dirtyF = dirtyS = true; setChart(); }
  function runRow(r, lab) { const s = r.st; X.row([lab, SEA[r.o.sea].n, r2(s.pm25.d24m, 0), r2(s.pm25.mx, 0), r2(s.pm25.amax, 0), s.pm25.hi, r2(s.so2.d24m, 0), r2(s.no2.d24m, 0), r2(s.co.mx / 1000, 2), PK.filter((k) => s[k].d24m > MNS[k]).map((k) => PN[k]).join(", ") || "хангана"]); }
  const label = (o) => [o.fuel ? "шахмал түлш" : "түүхий нүүрс", o.con ? `${nf(o.con * 100, 0)} % холбосон` : "", `ΔT ${o.dT}`].filter(Boolean).join(", ");

  return {
    title: "Улаанбаатарын хотгорын агаарын бохирдол: инверс ба холих өндөр, гэр хорооллын талбайн эх үүсвэр, AQI",
    goal: "Улаанбаатарын хотгорт <b>температурын инверс</b> холих өндрийг 50–150 м хүртэл намсгахад гэр хорооллын зуух, тээвэр, ТЦС-ын ялгарал хэрхэн хуримтлагдахыг <b>хайрцгийн загвараар</b> 72 цагаар тооцох; салхины сарнай, агааржуулалтын коэффициент (VC = u·H), өдрийн <b>фумигаци</b>-ийг шинжилж, PM2.5, PM10, SO₂, NO₂, CO-ийн цагийн AQI ба 24 цагийн дунджийг <b>MNS 4585</b>-тай жишиж, утаа бууруулах арга хэмжээг (шахмал түлш, сүлжээнд холбох) үнэлэх.",
    kit: ["Хотгорын рельефийн загвар (1 дм : 600 м)", "Агаарын чанарын автомат станц (BAM PM2.5/PM10, UV-флюоресценц SO₂, хемилюминесценц NOx, NDIR CO)", "Радиозонд ба содар (холих өндөр)", "Салхины хэмжигч, салхины сарнай", "Ялгарлын тооллого (гэр, тээвэр, ТЦС)"],
    theory: "<p><b>Хайрцгийн загвар:</b> dC/dt = Σq<sub>i</sub>(t)/H(t) − C·u/L − k<sub>d</sub>C − (C − C<sub>b</sub>)·max(0, dH/dt)/H; q — талбайн ялгарал (мкг/м²·с), L — салхины чиглэл дэх хотгорын урт (Б–З ≈ 30 км, Х–Ө ≈ 11 км). Тогтворжсон төлөвт C ≈ q·L/(u·H) — <b>агааржуулалтын коэффициент VC = u·H</b> бага (&lt; 500 м²/с) үед бохирдол огцом өснө.</p>" +
      "<p><b>Холих өндөр:</b> шөнө H<sub>n</sub> = 300/(1 + 0.6ΔT), өдөр H<sub>d</sub> = 1400/(1 + 0.25ΔT) (ΔT — инверсийн хүч, °C/100 м; сургалтын параметржүүлэлт). Өндөр яндангийн утаа (h<sub>e</sub>) шөнө инверсээс дээгүүр гарч, өдөр H &gt; h<sub>e</sub> болоход газарт татагдана: f = e<sup>−(h<sub>e</sub> − H)/120</sup> — <b>фумигаци</b>.</p>" +
      "<p><b>AQI</b> (US EPA, 2024): I = I<sub>lo</sub> + (I<sub>hi</sub> − I<sub>lo</sub>)(C − C<sub>lo</sub>)/(C<sub>hi</sub> − C<sub>lo</sub>); PM2.5 завсар 9 / 35.4 / 55.4 / 125.4 / 225.4 мкг/м³. Хийг 25 °C-д ppb руу шилжүүлнэ (SO₂ 2.62, NO₂ 1.88 мкг/м³ = 1 ppb). <b>MNS 4585:2016</b> 24 цагийн дундаж: PM2.5 50, PM10 100, SO₂ 50, NO₂ 50 мкг/м³ — <i>сургалтын утга</i>. Ялгарлын урсгал, цагийн профайл, салхины сарнай — <i>сургалтын утга</i>.</p>",
    safety: "Хэмжилтийн станцын дээжийн шугам, BAM-ийн бета эх үүсвэр (C-14) — зөвхөн эрх бүхий ажилтан. Өвлийн утаанд гадаа ажиллахдаа N95/FFP2 амны хаалт; AQI &gt; 150 үед гадаа удаан ажиллахгүй. Радиозонд хөөргөхөд устөрөгчийн бөмбөлгийг галаас хол, газардуулгатай орчинд дүүргэнэ.",
    steps: ["Улирал ба инверсийн хүчийг тохируулж холих өндрийн өдрийн өөрчлөлтийг харна", "72 цагийн загварыг гүйлгэж цагийн AQI-г ажиглана", "Салхины сарнай ба VC-ийн бохирдолд үзүүлэх нөлөөг шинжилнэ", "ТЦС-ын утааны өндрөөр фумигацийг (SO₂) судална", "Эх үүсвэрийн хувь нэмрийг тодорхойлно", "Утаа бууруулах хувилбаруудыг харьцуулж MNS 4585-тай жишнэ"],
    params: [
      { k: "sea", n: "Улирал", opts: Object.keys(SEA).map((k) => [k, SEA[k].n]), v: "win" },
      { k: "dT", n: "Инверсийн хүч ΔT", u: "°C/100 м", min: 0, max: 8, step: 0.5, v: 4.5 },
      { k: "u", n: "Дундаж салхи u", u: "м/с", min: 0.5, max: 6, step: 0.1, v: 1.4 },
      { k: "pol", n: "Бохирдуулагч", opts: PK.map((k) => [k, PN[k]]), v: "pm25" },
      { k: "fuel", n: "Сайжруулсан шахмал түлш", bool: true, v: false },
      { k: "con", n: "Гэрийг дулааны сүлжээнд холбох", u: "%", min: 0, max: 80, step: 5, v: 0 },
      { k: "he", n: "ТЦС-ын утааны үр дүнтэй өндөр h_e", u: "м", min: 150, max: 400, step: 10, v: 250 },
      { k: "cv", n: "График", opts: [["ts", "Цагийн концентраци"], ["mh", "Холих өндөр ба салхи"], ["src", "Эх үүсвэрийн хувь нэмэр"], ["rose", "Салхины сарнай"]], v: "ts" },
    ],
    actions: [{ k: "run", n: "72 цаг гүйлгэх", pri: true, icon: "play" }, { k: "cmp", n: "Хувилбаруудыг харьцуулах", icon: "board" }, { k: "new", n: "Шинэ цаг агаар", icon: "shuffle" }],
    chart: { x: "Цаг", y: "мкг/м³", type: "line", series: [{ n: "C" }, { n: "24ц" }] },
    cols: ["Хувилбар", "Улирал", "PM2.5 24ц max", "PM2.5 1ц max", "AQI max", "AQI>150, ц", "SO₂ 24ц", "NO₂ 24ц", "CO 1ц, мг/м³", "MNS 4585 зөрчил"],
    view: { pos: [0.5, 8.5, 9.8], target: [0.3, 0.3, -0.3] },
    reset() { seed = newSeed(); cmpRes = null; refresh(); X.result(null); },
    onParam(k) {
      if (k === "sea") { const s = SEA[P.sea] || SEA.win; X.setParam("dT", s.dT); X.setParam("u", s.u); }
      if (k === "cv") { setChart(); return; } if (k === "pol") { dirtyF = dirtyS = true; setChart(); return; }
      refresh(tt >= 0); if (k === "dT" || k === "sea") X.step(0); if (k === "u") X.step(2); if (k === "he") X.step(3); if (k === "fuel" || k === "con") X.step(5);
    },
    onAction(k) {
      if (k === "run") { tt = 0; X.act("run", { n: "Гүйлгэж байна…", on: true }); X.step(1); }
      else if (k === "new") { seed = newSeed(); refresh(); }
      else if (k === "cmp") {
        const o = opt(), V = [["Суурь", Object.assign({}, o, { fuel: false, con: 0 })], ["Шахмал түлш", Object.assign({}, o, { fuel: true, con: 0 })], ["50 % холбох", Object.assign({}, o, { fuel: false, con: 0.5 })], ["Шахмал + 50 %", Object.assign({}, o, { fuel: true, con: 0.5 })]];
        const rs = V.map(([n, q]) => { const r = sim(q); runRow(r, n); return [n, r]; }), b0 = rs[0][1].st.pm25.d24m;
        X.result(`<b>Хувилбарууд (ижил цаг агаар, seed ${seed}):</b> ${rs.map(([n, r]) => `${n} — PM2.5 24ц max ${nf(r.st.pm25.d24m, 0)} мкг/м³ (${nf((1 - r.st.pm25.d24m / b0) * 100, 0)} % бууралт), SO₂ ${nf(r.st.so2.d24m, 0)}`).join("; ")}. Шахмал түлш PM-ийг бууруулах ч SO₂-ыг өсгөж болзошгүй; гэрийг сүлжээнд холбох нь бүх бохирдуулагчийг бууруулна. Өвлийн инверсийн үед MNS 4585-ыг хангахад гэрийн ялгаралыг 80–90 %-иар бууруулах шаардлагатай.`); X.step(4); X.step(5);
      }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!R) return;
      if (tt >= 0) { const h0 = Math.floor(tt); tt += dt * SPH; if (Math.floor(tt) !== h0) { dirtyS = true; setChart(); } dirtyF = true;
        if (tt >= NH) { tt = -1; X.act("run", { n: "72 цаг гүйлгэх", on: false }); runRow(R, label(R.o)); const s = R.st[R.o.pol]; dirtyS = true; setChart(); X.step(2);
          X.result(`<b>72 цаг (${SEA[R.o.sea].n}, ${label(R.o)}):</b> ${PN[R.o.pol]} 24 цагийн дундаж ${s.d24.map((v) => nf(v, 0)).join(" / ")}, 1 цагийн max ${nf(s.mx, 0)} (AQI ${nf(s.amax, 0)} — ${AQN[aqc(s.amax)]}); AQI &gt; 150 нийт ${s.hi} цаг. Шөнийн холих өндөр ≈ ${nf(R.Hn, 0)} м, өдөр ≈ ${nf(R.Hd, 0)} м. ${s.d24m > MNS[R.o.pol] ? "<b>MNS 4585-ын 24 цагийн хэм хэмжээг хэтрүүлсэн.</b>" : "MNS 4585-ын 24 цагийн хэм хэмжээнд багтсан."}`); } }
      const h = hr(), hi = Math.min(NH - 1, Math.floor(h)), Hm = lerp(R.H[hi], R.H[hi + 1], h - hi), ly = YB + Hm / 600, d = R.D[Math.min(NH, Math.round(h))] * Math.PI / 4, wx2 = -Math.sin(d) * R.U[hi] * 0.08, wz = Math.cos(d) * R.U[hi] * 0.08;
      const act = clamp(FG[Math.floor(h) % 24] * SEA[R.o.sea].gf * (1 - R.o.con) / 1.2, 0.05, 1), nAct = Math.round(NS2 * act);
      for (let i = 0; i < NS2; i++) { let t = sst[i * 2] + dt; const g = GP[sst[i * 2 + 1]]; if (t > 7 || !g) { t = 0; sst[i * 2 + 1] = (sr() * NG) | 0; } sst[i * 2] = t; if (i >= nAct || t < 0 || !g) { sm.a[i * 3 + 1] = -5; continue; }
        const y0 = g[2], y = Math.min(ly - 0.01, y0 + 0.12 * t); sm.a[i * 3] = g[0] + wx2 * t + Math.sin(i) * 0.05 * t; sm.a[i * 3 + 1] = Math.max(y0, y); sm.a[i * 3 + 2] = g[1] + wz * t + Math.cos(i) * 0.05 * t; }
      sm.upd();
      for (let i = 0; i < NPL * 3; i++) { let t = pst[i] + dt; if (t > 3) t = 0; pst[i] = t; const s = STK[(i / NPL) | 0], top = YB + 0.42, hE = YB + R.o.he / 600, y = Math.min(hE, top + 0.35 * t); pl.a[i * 3] = s[0] + (y >= hE ? wx2 * (t - 1) * 3 : 0); pl.a[i * 3 + 1] = y; pl.a[i * 3 + 2] = s[1] + (y >= hE ? wz * (t - 1) * 3 : 0); }
      pl.upd();
      if (dirtyF && g5(dt)) { dirtyF = false; paintF(); }
      if (dirtyS && g8(dt)) drawScr();
    },
    read() { if (!R) return []; const h = Math.min(NH, Math.round(hr())), k = R.o.pol, c = R.C[k][h]; return [["Цаг", `${Math.floor(h / 24) + 1}-р өдөр ${h % 24}:00`], ["Холих өндөр H", nf(R.H[h], 0), "м"], ["Салхи", `${DIR[R.D[h]]} ${nf(R.U[h], 1)}`, "м/с"], ["VC = u·H", grp(R.U[h] * R.H[h]), "м²/с"], [PN[k], nf(c, 0), "мкг/м³"], ["AQI", nf(aqi(k, c), 0), AQN[aqc(aqi(k, c))]], ["24ц дундаж max", nf(R.st[k].d24m, 0), "мкг/м³"]]; },
    busy: () => tt >= 0,
    snap: () => ({ seed, tt: r2(tt, 2) }),
    load(s) { if (!s) return; const ns = (+s.seed >>> 0) || seed, t = num(s.tt, -1, NH, -1); if (ns !== seed || !R) { seed = ns; refresh(); } tt = t; dirtyF = dirtyS = true; },
    dispose() {},
  };
};

/* ======================= soil — хөрсний зүсэлт, гидрометр, Уокли–Блэк, EC, баганын туршилт ======================= */
// USDA текстурын анги (элс, тоос, шавар %) — монгол нэр (англи)
function usda(sa, si, cl) {
  if (sa >= 85 && si + 1.5 * cl < 15) return "Элс (sand)"; if (sa >= 70 && sa <= 91 && si + 1.5 * cl >= 15 && si + 2 * cl < 30) return "Шавранцар элс (loamy sand)";
  if (cl >= 40) return si >= 40 ? "Тоосонцор шавар (silty clay)" : sa <= 45 ? "Шавар (clay)" : "Элсэнцэр шавар (sandy clay)"; if (cl >= 35 && sa >= 45) return "Элсэнцэр шавар (sandy clay)";
  if (cl >= 27) return sa > 45 ? "Элсэнцэр шаварлаг шавранцар (sandy clay loam)" : sa > 20 ? "Шаварлаг шавранцар (clay loam)" : "Тоосонцор шаварлаг шавранцар (silty clay loam)";
  if (cl >= 20 && si < 28 && sa > 45) return "Элсэнцэр шаварлаг шавранцар (sandy clay loam)"; if (si >= 80 && cl < 12) return "Тоосонцор (silt)"; if (si >= 50) return "Тоосонцор шавранцар (silt loam)";
  if (cl >= 7 && si >= 28 && sa <= 52) return "Шавранцар (loam)"; return "Элсэнцэр шавранцар (sandy loam)";
}
M.soil = (X) => {
  const P = X.p;
  const HZ = { A: { n: "A (0–25 см)", sa: 38, cl: 17, oc: 2.3, ec: 0.18, rb: 1.22, y0: 0, y1: 25, c: "#4a3524" }, B: { n: "Bk (25–70 см)", sa: 30, cl: 27, oc: 0.8, ec: 0.42, rb: 1.42, y0: 25, y1: 70, c: "#8a6a48" }, C: { n: "Ck (70–120 см)", sa: 64, cl: 9, oc: 0.15, ec: 0.95, rb: 1.6, y0: 70, y1: 120, c: "#b9a27e" } };
  const CT = { cl: ["Хлорид Cl⁻ (трасер)", 0, 0, "#0ea5e9"], cd: ["Кадми Cd²⁺", 0, 1, "#dc2626"], atz: ["Атразин", 100, 0, "#16a34a"], nap: ["Нафталин", 1000, 0, "#7c3aed"] }; // [нэр, Koc л/кг, металл]
  const KDM = { A: 45, B: 18, C: 4 }; // Cd²⁺ Kd, л/кг (pH 7.5–8) — сургалтын утга
  const TS = [0.5, 1, 2, 4, 8, 15, 30, 60, 120, 240, 1440];
  let seed = 1, S = null, hyd = [], ti = 0, wb = null, ttl = 0, col = null, ct = -1, dirtyS = true;
  const g8 = gate(8), g6 = gate(6);
  // seed-тэй давхрагын шинж (эх зүсэлт ± хэлбэлзэл)
  function gen() { const r = rng(seed); S = {}; for (const k in HZ) { const h = HZ[k], sa = clamp(h.sa + r.g() * 5, 5, 90), cl = clamp(h.cl + r.g() * 3, 3, 60); S[k] = { sa, cl, si: 100 - sa - cl, oc: Math.max(0.05, h.oc * (1 + 0.15 * r.g())), ec: Math.max(0.05, h.ec * (1 + 0.15 * r.g())), rb: h.rb }; } }
  const hz = () => oneOf(P.hz, ["A", "B", "C"], "A");
  // ширхгийн хуримтлагдсан тархалт (log D, мм): 2 мм — 100 %, 0.05 мм — 100 − элс, 0.002 мм — шавар, 0.0002 мм — 0.35·шавар
  function pf(s, d) { const L = Math.log10(Math.max(1e-5, d)), X0 = [-3.7, -2.699, -1.301, 0.301], Y = [0.35 * s.cl, s.cl, 100 - s.sa, 100]; if (L <= X0[0]) return Y[0] * Math.pow(10, L - X0[0]); if (L >= X0[3]) return 100; let i = 0; while (L > X0[i + 1]) i++; return lerp(Y[i], Y[i + 1], (L - X0[i]) / (X0[i + 1] - X0[i])); }
  // ASTM 152H: L = 16.3 − 0.164R (см), D = K·√(L/t), K = √(30η/(980(Gs − 1))) (η — пуаз); P = (R − Cz)·a/W·100
  function hread(t, s, o) { const eta = muW(o.T) * 10, K = Math.sqrt(30 * eta / (980 * (o.Gs - 1))), a = o.Gs * 1.65 / ((o.Gs - 1) * 2.65), Cz = 2 + 0.3 * (20 - o.T); let R = 30, D = 0, p = 0;
    for (let k = 0; k < 12; k++) { const Lc = 16.3 - 0.164 * R; D = K * Math.sqrt(Lc / t); p = pf(s, D); R = p * o.W / (100 * a) + Cz; } return { t, R, Rc: R - Cz, L: 16.3 - 0.164 * R, D, P: p, K }; }
  const opt = () => ({ T: num(P.T, 10, 35, 20), W: num(P.W, 30, 80, 50), Gs: num(P.Gs, 2.5, 2.8, 2.65), ws: num(P.ws, 0.1, 2, 0.5), ctk: oneOf(P.ct, Object.keys(CT), "cd"), q: num(P.q, 1, 200, 20), al: num(P.al, 0.05, 10, 1) });
  // баганын туршилт: Огата–Бэнкс, R = 1 + ρb·Kd/θ
  function colPar(k, h) { const s = S[h], th = 1 - s.rb / 2.65, c = CT[k], Kd = c[2] ? KDM[h] : c[1] * s.oc / 100, o = opt(), v = o.q / th, D = o.al * v + 0.864, R = 1 + s.rb * Kd / th; return { k, h, th, Kd, v, D, R, Lc: 30 }; }
  const ob = (c, z, t) => { if (t <= 0) return 0; const a = 2 * Math.sqrt(c.D * t / c.R), u = c.v * t / c.R, pe = c.v * z / c.D; return clamp(0.5 * (erfc((z - u) / a) + (pe < 40 ? Math.exp(pe) * erfc((z + u) / a) : 0)), 0, 1); };

  /* ---- 3D ---- */
  const [pcv, pcx] = canvas(256, 512), ptex = new T.CanvasTexture(pcv); ptex.encoding = T.sRGBEncoding;
  const pit = mesh(X, mergeG([boxG(3.2, 0.2, 1.6, -5.9, 1.8, -0.4)]), own(X, "#6b8e3a", { r: 1 })), wall = new T.Mesh(new T.PlaneGeometry(2.6, 1.8), new T.MeshStandardMaterial({ map: ptex, roughness: 1 })); X.add(wall, -5.9, 0.9, 0.39);
  mesh(X, mergeG([boxG(0.3, 2.0, 1.6, -7.35, 0, -0.4), boxG(0.3, 2.0, 1.6, -4.45, 0, -0.4), boxG(2.6, 2.0, 0.3, -5.9, 0, -1.05)]), own(X, "#7c5f3f", { r: 1 }));
  const hl = X.box(2.64, 0.4, 0.02, "#facc15", { op: 0.28, e: "#facc15" }); X.add(hl, -5.9, 1.4, 0.41);
  const tape = X.box(0.06, 1.8, 0.01, "#fde047"); X.add(tape, -4.75, 0, 0.42); X.tag(wall, "Хөрсний зүсэлт — дарж давхрага сонгоно", () => { const n = { A: "B", B: "C", C: "A" }[hz()]; X.setParam("hz", n); pick(); });
  function drawPit() { const r = rng(seed ^ 77), c = pcx; for (const k in HZ) { const h = HZ[k], y0 = h.y0 / 120 * 512, y1 = h.y1 / 120 * 512; c.fillStyle = h.c; c.fillRect(0, y0, 256, y1 - y0);
      for (let i = 0; i < 260; i++) { c.fillStyle = k === "A" ? "rgba(20,12,6,0.5)" : k === "B" ? (i % 3 ? "rgba(240,235,220,0.55)" : "rgba(60,40,20,0.3)") : "rgba(120,110,100,0.6)"; const s = k === "C" ? 2 + r() * 7 : 1 + r() * 3; c.fillRect(r() * 256, y0 + r() * (y1 - y0), s, s); }
      if (k === "A") { c.strokeStyle = "rgba(230,215,180,0.6)"; c.lineWidth = 1.5; for (let i = 0; i < 30; i++) { const x = r() * 256; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + (r() - 0.5) * 40, 50, x + (r() - 0.5) * 30, 60 + r() * 90); c.stroke(); } } }
    for (let cm = 0; cm <= 120; cm += 10) { c.fillStyle = "#111"; c.fillRect(0, cm / 120 * 512 - 1, 14, 2); } ptex.needsUpdate = true; }
  // гидрометрийн цилиндр, 152H гидрометр
  const cyl = X.vessel("cyl", { r: 0.24, h: 1.6, color: "#8b6b4a", level: 0.88 }); X.add(cyl.g, -2.4, 0, 0.3);
  const hy = X.lathe([[0, 0], [0.07, 0.05], [0.085, 0.2], [0.07, 0.36], [0.018, 0.42], [0.018, 0.95], [0, 0.96]], "#f1f5f9", { op: 0.85, m: 0.2 }); X.add(hy, -2.4, 0.6, 0.3);
  // Уокли–Блэк: колбо, бюретка
  const st = X.stand(2.1); X.add(st.g, -0.3, 0, 0.2); const bur = X.vessel("burette", { color: "#bfdbfe", level: 0.9 }); st.clamp(1.25, 0.32).add(bur.g);
  const hp = X.hotplate({ stir: true }); X.add(hp.g, 0.02, 0, 0.2); const fl = X.vessel("flask", { r: 0.3, h: 0.6, color: "#f59e0b", level: 0.45 }); X.add(fl.g, 0.02, hp.topY || 0.12, 0.2);
  const ecm = X.device({ w: 0.9, h: 0.55, d: 0.35, color: "#1f2937", screen: { w: 0.7, h: 0.28, y: 0.32, bg: "#0b1220", fg: "#7dd3fc", px: 256 }, label: "EC" }); X.add(ecm.g, 1.4, 0, 0.9);
  const bk = X.vessel("beaker", { r: 0.22, h: 0.4, color: "#a8a29e", level: 0.6 }); X.add(bk.g, 1.4, 0, 0.1);
  // баганын туршилт: 30 см багана (vertex color), Мариоттын сав, фракц цуглуулагч
  const CX = 4.3, cg = new T.CylinderGeometry(0.2, 0.2, 2.0, 20, 40, true); cg.translate(0, 1.4, 0); const ncv = cg.attributes.position.count, cca = new Float32Array(ncv * 3); cg.setAttribute("color", new T.BufferAttribute(cca, 3));
  const colM = mesh(X, cg, own(X, "#ffffff", { vc: true, r: 0.9 }), CX, 0, 0.2); X.add(X.cyl(0.24, 0.24, 2.1, "#e0f2fe", { op: 0.22, r: 0.1 }), CX, 0.35, 0.2);
  mesh(X, mergeG([boxG(0.08, 3.4, 0.08, CX + 0.5, 0, -0.2), boxG(0.9, 0.05, 0.5, CX + 0.2, 0, -0.1)]), own(X, "#475569", { m: 0.5 })); X.add(X.cyl(0.3, 0.3, 0.6, "#bae6fd", { op: 0.4 }), CX, 2.65, 0.2);
  const NFR = 14, frs = imesh(X, new T.CylinderGeometry(0.07, 0.07, 0.4, 12).translate(0, 0.2, 0), own(X, "#ffffff", { op: 0.85 }), NFR); const cWh = X.col("#ffffff"); for (let i = 0; i < NFR; i++) { put(frs, i, CX + 0.9 + (i % 7) * 0.2, 0.02, 0.6 + ((i / 7) | 0) * 0.22); frs.setColorAt(i, cWh); } frs.instanceMatrix.needsUpdate = true;
  const { g: sg, scr } = stand(X, 4.6, 1.9, 1.2, { px: 1024 }); X.add(sg, 0.6, 0, -2.6);
  const bt = pal(X, ["#f8fafc", "#fde68a", "#f97316", "#b91c1c"]), cSoil = new T.Color(), cT = new T.Color(); X.label("Гидрометр 152H", [-2.4, 2.0, 0.3]); X.label("Уокли–Блэк", [0, 2.35, 0.2]); X.label("Баганын туршилт (30 см)", [CX, 3.2, 0.2]);
  X.label("A", [-7.1, 1.6, 0.42]); X.label("Bk", [-7.1, 1.05, 0.42]); X.label("Ck", [-7.1, 0.4, 0.42]);

  function paintCol() { const c = col, h = hz(), tt = c ? Math.max(0, ct) : 0; cSoil.copy(X.col(HZ[h].c)); const pa = cg.attributes.position;
    for (let i = 0; i < ncv; i++) { const z = (2.4 - pa.getY(i)) / 2.0 * 30, f = c ? ob(c, z, tt) : 0; cT.copy(cSoil).lerp(bt(f), f * 0.85); cca[i * 3] = cT.r; cca[i * 3 + 1] = cT.g; cca[i * 3 + 2] = cT.b; } cg.attributes.color.needsUpdate = true;
    if (c) { for (let i = 0; i < NFR; i++) { const pv = (i + 1) * c.Rmax / NFR, t = pv * c.Lc / c.v; frs.setColorAt(i, t <= tt ? bt(ob(c, c.Lc, t)) : cWh); } if (frs.instanceColor) frs.instanceColor.needsUpdate = true; } }
  function drawScr() {
    dirtyS = false; const h = hz(), s = S[h], o = opt();
    scr.set((c, W, H) => {
      txt(c, "Текстурын гурвалжин (USDA)", 24, 26, { f: FT(22), c: "#7dd3fc" }); const tx = 40, ty = H - 40, tw = 470, th2 = tw * 0.866;
      const P2 = (sa, cl) => [tx + ((100 - sa - cl) + cl / 2) / 100 * tw, ty - cl / 100 * th2];
      c.strokeStyle = "#475569"; c.lineWidth = 1; const seg = (a, b) => { c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); };
      for (let k = 20; k < 100; k += 20) { seg(P2(100 - k, k), P2(0, k)); seg(P2(k, 0), P2(k, 100 - k)); seg(P2(100 - k, 0), P2(0, 100 - k)); }
      c.strokeStyle = "#e2e8f0"; c.lineWidth = 3; c.beginPath(); c.moveTo(...P2(100, 0)); c.lineTo(...P2(0, 0)); c.lineTo(...P2(0, 100)); c.closePath(); c.stroke();
      txt(c, "Элс", tx - 10, ty + 20, { f: FT(17), c: "#cbd5e1" }); txt(c, "Тоос", tx + tw - 40, ty + 20, { f: FT(17), c: "#cbd5e1" }); txt(c, "Шавар", tx + tw / 2 - 26, ty - th2 - 14, { f: FT(17), c: "#cbd5e1" });
      for (const k in S) { const q = S[k], m = k === h ? hyd.length >= 3 ? measTex() : null : null, sa = m ? m.sa : q.sa, cl = m ? m.cl : q.cl, [x, y] = P2(sa, cl); c.fillStyle = k === h ? "#facc15" : "#94a3b8"; c.beginPath(); c.arc(x, y, k === h ? 11 : 7, 0, TAU); c.fill(); txt(c, k, x + 14, y, { f: FT(18), c: "#f8fafc" }); }
      const x0 = 560, m = hyd.length >= 3 ? measTex() : null; txt(c, `Давхрага ${HZ[h].n}`, x0, 70, { f: FT(22), c: "#f8fafc" });
      const L = [m ? `Элс ${nf(m.sa, 1)} · тоос ${nf(m.si, 1)} · шавар ${nf(m.cl, 1)} %` : `Гидрометр: ${hyd.length}/${TS.length} уншилт`, m ? usda(m.sa, m.si, m.cl) : "—",
        wb ? `Органик C ${nf(wb.oc, 2)} % · ялзмаг ${nf(wb.oc * 1.724, 2)} %` : "Уокли–Блэк: титрлээгүй", `EC₁:₅ ${nf(s.ec, 2)} дС/м → ECe ≈ ${nf(s.ec * ecf(s), 2)} дС/м`, `${salt(s.ec * ecf(s))}`,
        col ? `${CT[col.k][0]}: Kd ${nf(col.Kd, 2)} л/кг, R ${nf(col.R, 2)}, PV ${nf(Math.max(0, ct) * col.v / col.Lc, 2)}` : "Багана: эхлээгүй"];
      L.forEach((q, i) => txt(c, q, x0, 112 + i * 38, { f: FT(19, 600), c: i === 1 ? "#fde68a" : "#e2e8f0", mw: W - x0 - 20 }));
    });
    ecm.scr?.set([`${nf(s.ec, 2)} dS/m`, `${nf(o.T, 1)} °C`]);
  }
  const ecf = (s) => clamp(17 - 0.3 * s.cl, 5.5, 17), salt = (e) => e < 2 ? "Давсжаагүй (FAO < 2)" : e < 4 ? "Бага давсжсан (2–4)" : e < 8 ? "Дунд давсжсан (4–8)" : e < 16 ? "Хүчтэй давсжсан (8–16)" : "Маш хүчтэй (> 16)";
  // 40 с ба 2 ц-ийн уншилтаас (Буюкос) эсвэл тархалтаас 0.05 ба 0.002 мм-ийн хувь
  function measTex() { const pts = hyd.map((r) => [Math.log10(r.D), r.P]).sort((a, b) => a[0] - b[0]), at = (L) => { if (L <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (L <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (L - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return pts[pts.length - 1][1]; };
    const f05 = at(Math.log10(0.05)), cl = clamp(at(Math.log10(0.002)), 0, 100), sa = clamp(100 - f05, 0, 100); return { sa, cl, si: Math.max(0, 100 - sa - cl) }; }
  function setChart() {
    const a = P.an, h = hz(); X.bars(null);
    if (a === "hyd") { X.chartCfg({ x: "lg D, мм", y: "Нарийн ширхгийн хувь, %", type: "line", series: [{ n: "Гидрометр", c: "#a16207" }, { n: "Эх тархалт (лавлах)", c: "#cbd5e1" }], xr: [-3.5, 0.5], yr: [0, 100], lines: [{ x: -1.301, n: "0.05 мм", c: "#64748b" }, { x: -2.699, n: "0.002 мм", c: "#64748b" }] });
      X.plotSet(0, hyd.map((r) => [r2(Math.log10(r.D), 3), r2(r.P, 2)]).sort((p, q) => p[0] - q[0])); const ref = []; for (let L = -3.5; L <= 0.5; L += 0.1) ref.push([r2(L, 2), r2(pf(S[h], Math.pow(10, L)), 2)]); X.plotSet(1, ref); }
    else if (a === "col") { X.chartCfg({ x: "Нүх сүвний эзэлхүүн PV", y: "C/C₀ (гаралт)", type: "line", series: [{ n: "Cl⁻ трасер", c: "#0ea5e9" }, { n: col ? CT[col.k][0] : "Бохирдуулагч", c: col ? CT[col.k][3] : "#dc2626" }], xr: null, yr: [0, 1.05], lines: [{ y: 0.5, n: "C/C₀ = 0.5", c: "#64748b" }] });
      if (col) { const tr = colPar("cl", h), pv = Math.max(0, ct) * col.v / col.Lc, a1 = [], a2 = []; for (let i = 0; i <= 120; i++) { const p = i / 120 * Math.max(pv, 0.05); a1.push([r2(p, 3), r2(ob(tr, 30, p * 30 / tr.v), 4)]); a2.push([r2(p, 3), r2(ob(col, 30, p * 30 / col.v), 4)]); } X.plotSet(0, a1); X.plotSet(1, a2); } }
    else { X.chartCfg({ x: "Давхрага", y: a === "wb" ? "Органик C, %" : "ECe, дС/м", type: "line", series: [{ n: "" }], lines: a === "ec" ? [{ y: 2, n: "2 дС/м", c: "#16a34a" }, { y: 4, n: "4", c: "#f59e0b" }] : [], xr: null, yr: null });
      X.bars(Object.keys(S).map((k) => [HZ[k].n.split(" ")[0], r2(a === "wb" ? S[k].oc : S[k].ec * ecf(S[k]), 2), k === h ? "#a16207" : "#94a3b8"])); }
  }
  function pick() { const h = HZ[hz()]; hl.position.y = 1.8 - h.y1 / 120 * 1.8; hl.scale.y = (h.y1 - h.y0) / 120 * 1.8 / 0.4; hyd = []; ti = 0; wb = null; ttl = 0; col = null; ct = -1; hp.set(0); cyl.setColor(HZ[hz()].c, 0.95); fl.setColor("#f59e0b", 0.85); bur.setLevel(0.9); paintCol(); setChart(); dirtyS = true; }
  function readHyd() { if (ti >= TS.length) { X.note("Бүх уншилт (24 ц) авсан"); return; } const o = opt(), r0 = hread(TS[ti], S[hz()], o), rr2 = rng((seed + ti * 131) >>> 0); r0.R = Math.round((r0.R + rr2.g() * 0.25) * 2) / 2; const Cz = 2 + 0.3 * (20 - o.T), a = o.Gs * 1.65 / ((o.Gs - 1) * 2.65);
    r0.Rc = r0.R - Cz; r0.L = 16.3 - 0.164 * r0.R; r0.D = r0.K * Math.sqrt(r0.L / r0.t); r0.P = r0.Rc * a / o.W * 100; hyd.push(r0); ti++;
    X.row([HZ[hz()].n, `Гидрометр t = ${r0.t < 60 ? r0.t + " мин" : r0.t / 60 + " ц"}`, `R ${nf(r0.R, 1)} (Rc ${nf(r0.Rc, 1)})`, `L ${nf(r0.L, 2)} см`, `D ${r0.D.toExponential(2)} мм`, `P ${nf(r0.P, 1)} %`]); X.step(1);
    if (ti === TS.length || ti === 9) { const m = measTex(), cls = usda(m.sa, m.si, m.cl); X.result(`<b>Ширхгийн бүрэлдэхүүн (${HZ[hz()].n}):</b> элс ${nf(m.sa, 1)} %, тоос ${nf(m.si, 1)} %, шавар ${nf(m.cl, 1)} % → <b>${cls}</b>. Лавлах утгатай зөрүү: элс ${nf(m.sa - S[hz()].sa, 1)}, шавар ${nf(m.cl - S[hz()].cl, 1)} %. K = ${nf(r0.K, 5)} (T ${o.T} °C, Gs ${o.Gs}).`); X.step(2); } setChart(); dirtyS = true; }

  return {
    title: "Хөрсний шинжилгээ: зүсэлт, гидрометрийн гранулометр, Уокли–Блэк, давсжилт ба бохирдуулагчийн нүүдэл",
    goal: "Төв аймгийн хээрийн хүрэн хөрсний (кастанозем) <b>A, Bk, Ck</b> давхрагаас дээж авч: <b>гидрометрийн аргаар</b> (Стокс, ASTM 152H) ширхгийн тархалт ба USDA текстурын ангиллыг; <b>Уокли–Блэкийн</b> титрлэлтээр органик нүүрстөрөгч ба ялзмагийг; <b>EC₁:₅</b>-аас ECe ба давсжилтын ангиллыг; <b>баганын туршилтаар</b> адвекц–дисперс, Kd = Koc·f<sub>oc</sub>, сааталт R-ийг тодорхойлж, бохирдуулагчийн гүний ус руу нэвтрэх эрсдэлийг үнэлэх.",
    kit: ["Хөрсний зүсэлт, хэмжих тууз, дээжний уут", "1000 мл тунгаах цилиндр, ASTM 152H гидрометр, NaHMP (5 %) тархаагч, термометр", "K₂Cr₂O₇ 1 N, H₂SO₄ (конц.), 0.5 N FAS, ферроин, 50 мл бюретка", "EC хэмжигч (1413 мкС/см стандарт), 1:5 хольц", "30 см шилэн багана, Мариоттын сав, фракц цуглуулагч"],
    theory: "<p><b>Стоксын хууль, ASTM 152H:</b> D = K·√(L/t), K = √(30η/(980(G<sub>s</sub> − G<sub>w</sub>))), L = 16.3 − 0.164R (см); нарийн хэсгийн хувь P = (R − C<sub>z</sub>)·a/W·100, a = G<sub>s</sub>·1.65/((G<sub>s</sub> − 1)·2.65). Элс &gt; 0.05 мм, тоос 0.05–0.002, шавар &lt; 0.002 мм (USDA).</p>" +
      "<p><b>Уокли–Блэк:</b> OC, % = (B − S)·N<sub>FAS</sub>·0.003·100·f/W, f = 1.3 (77 % исэлдэлт); ялзмаг = 1.724·OC (Ван Беммелен). <b>Давсжилт:</b> ECe ≈ f·EC₁:₅, f ≈ 17 − 0.3·шавар% (Славич–Петтерсон, <i>сургалтын хялбаршуулалт</i>); FAO: &lt; 2 давсжаагүй, 2–4 бага, 4–8 дунд, 8–16 хүчтэй.</p>" +
      "<p><b>Адвекц–дисперс:</b> R·∂C/∂t = D·∂²C/∂z² − v·∂C/∂z, v = q/θ, D = α<sub>L</sub>v + D*, R = 1 + ρ<sub>b</sub>K<sub>d</sub>/θ; <b>Огата–Бэнкс:</b> C/C₀ = ½[erfc((L − vt/R)/(2√(Dt/R))) + e<sup>vL/D</sup>erfc((L + vt/R)/(2√(Dt/R)))]. Органик бодист K<sub>d</sub> = K<sub>oc</sub>·f<sub>oc</sub> (атразин K<sub>oc</sub> ≈ 100, нафталин ≈ 1000 л/кг); Cd²⁺-ийн K<sub>d</sub> (pH 7.5–8) — <i>сургалтын утга</i>. C/C₀ = 0.5 гаралт PV ≈ R үед.</p>",
    safety: "Уокли–Блэкт төвлөрсөн H₂SO₄ ба K₂Cr₂O₇ (хорт, хорт хавдар үүсгэгч Cr(VI)) — татах шүүгээ, нүүрний хамгаалалт, хүчилд тэсвэртэй бээлий; хаягдлыг Cr(VI)-ийн тусгай саванд. Кадмийн уусмалтай ажиллахдаа нитрил бээлий, хаягдлыг металлын хортой хаягдалд. Зүсэлтийн хана 1.2 м-ээс гүн бол нурахаас хамгаалж налуу гаргана.",
    steps: ["Зүсэлтээс A, Bk, Ck давхрагыг сонгож дээж авна", "Гидрометрийн уншилтыг 0.5 мин – 24 ц-т авна", "Ширхгийн тархалт ба USDA текстурыг тогтооно", "Уокли–Блэкээр органик нүүрстөрөгчийг титрлэнэ", "EC₁:₅ хэмжиж ECe ба давсжилтыг тооцно", "Баганын туршилтаар сааталт R ба Kd-г тогтооно"],
    params: [
      { k: "hz", n: "Давхрага", opts: [["A", HZ.A.n], ["B", HZ.B.n], ["C", HZ.C.n]], v: "A" },
      { k: "an", n: "Шинжилгээ", opts: [["hyd", "Гидрометр (гранулометр)"], ["wb", "Уокли–Блэк (органик C)"], ["ec", "EC ба давсжилт"], ["col", "Баганын туршилт"]], v: "hyd" },
      { k: "T", n: "Суспензийн температур", u: "°C", min: 15, max: 30, step: 0.5, v: 20 },
      { k: "W", n: "Хуурай хөрсний жин W", u: "г", min: 40, max: 60, step: 1, v: 50 },
      { k: "Gs", n: "Хатуу хэсгийн хувийн жин Gs", min: 2.55, max: 2.75, step: 0.01, v: 2.65 },
      { k: "ws", n: "Уокли–Блэкийн дээж", u: "г", min: 0.2, max: 1, step: 0.05, v: 0.5 },
      { k: "ct", n: "Бохирдуулагч", opts: Object.keys(CT).map((k) => [k, CT[k][0]]), v: "cd" },
      { k: "q", n: "Дарсийн урсгал q", u: "см/хоног", min: 5, max: 100, step: 1, v: 20 },
      { k: "al", n: "Дисперслэг α_L", u: "см", min: 0.1, max: 5, step: 0.1, v: 1 },
    ],
    actions: [{ k: "read", n: "Гидрометр унших", pri: true, icon: "eye" }, { k: "titr", n: "FAS-аар титрлэх", icon: "drop" }, { k: "ec", n: "EC₁:₅ хэмжих", icon: "zap" }, { k: "col", n: "Баганын туршилт эхлүүлэх", icon: "play" }, { k: "new", n: "Шинэ зүсэлт", icon: "shuffle" }],
    chart: { x: "lg D, мм", y: "%", type: "line", series: [{ n: "Гидрометр" }, { n: "Эх" }] },
    cols: ["Давхрага", "Шинжилгээ", "Хэмжилт", "Тооцоо 1", "Тооцоо 2", "Үр дүн / анги"],
    view: { pos: [-0.6, 5.6, 9.6], target: [-0.6, 1.1, -0.2] },
    reset() { seed = newSeed(); gen(); drawPit(); ttl = 0; pick(); X.result(null); },
    onParam(k) { if (k === "hz") { pick(); X.step(0); return; } if (k === "an") { setChart(); X.look(P.an === "hyd" ? [-2.4, 1, 0.3] : P.an === "wb" ? [0, 1, 0.2] : P.an === "ec" ? [1.4, 0.6, 0.5] : [CX, 1.5, 0.2], 6.5); return; }
      if (k === "ct" || k === "q" || k === "al") { if (col) { col = Object.assign(colPar(oneOf(P.ct, Object.keys(CT), "cd"), hz()), { Rmax: 0 }); col.Rmax = Math.max(3, col.R * 2.2); ct = 0; } setChart(); } dirtyS = true; },
    onAction(k) {
      const h = hz(), s = S[h], o = opt();
      if (k === "read") { X.setParam("an", "hyd"); readHyd(); }
      else if (k === "titr") { if (ttl > 0) return; X.setParam("an", "wb"); const r = rng((seed ^ 0x5151) + h.charCodeAt(0)), B = 20.0 + r.g() * 0.03, Ss = Math.max(0.5, B - s.oc * o.ws / (0.5 * 0.003 * 100 * 1.3)) + r.g() * 0.04; wb = { B, S: Ss, oc: (B - Ss) * 0.5 * 0.003 * 100 * 1.3 / o.ws }; ttl = 2.5;
        if (wb.S < 3) X.note("Дихромат бараг бүрэн зарцуулагдсан — дээжийн жинг багасга (≤ 0.25 г)"); }
      else if (k === "ec") { X.setParam("an", "ec"); const e = s.ec * (1 + rng(seed ^ 0xec).g() * 0.02), f = ecf(s); X.row([HZ[h].n, "EC₁:₅", `${nf(e, 3)} дС/м (${o.T} °C → 25 °C засвар)`, `f = ${nf(f, 1)}`, `ECe ${nf(e * f, 2)} дС/м`, salt(e * f)]); setChart(); X.step(4); }
      else if (k === "col") { X.setParam("an", "col"); col = colPar(oneOf(P.ct, Object.keys(CT), "cd"), h); col.Rmax = Math.max(3, col.R * 2.2); ct = 0; X.act("col", { n: "Урсгаж байна…", on: true }); setChart(); }
      else if (k === "new") { seed = newSeed(); gen(); drawPit(); pick(); X.result(null); }
      dirtyS = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!S) return;
      const last = hyd[hyd.length - 1]; const ty = last ? 0.18 + clamp((last.R - 5) / 55, 0, 1) * 0.45 : 0.45; hy.position.y += (ty - hy.position.y) * Math.min(1, dt * 3); hy.position.x = -2.4 + Math.sin(performance.now() / 700) * 0.01;
      if (ttl > 0 && !wb) ttl = 0;
      if (ttl > 0) { ttl = Math.max(0, ttl - dt); const f = 1 - ttl / 2.5; bur.setLevel(0.9 - 0.5 * f * (wb.B - wb.S) / 20); fl.setColor(f < 0.8 ? "#65a30d" : "#9a3412", 0.85); hp.set(1);
        if (!ttl) { hp.set(0); X.row([HZ[hz()].n, `Уокли–Блэк W = ${P.ws} г`, `B ${nf(wb.B, 2)} мл, S ${nf(wb.S, 2)} мл FAS`, `OC ${nf(wb.oc, 2)} %`, `ялзмаг ${nf(wb.oc * 1.724, 2)} %`, wb.oc > 2 ? "ялзмагт сайн" : wb.oc > 1 ? "дунд" : "ядуу"]); X.step(3); setChart(); dirtyS = true; } }
      if (col && ct >= 0) { const tmax = col.Rmax * col.Lc / col.v; ct += dt * tmax / 14; if (g6(dt)) { paintCol(); setChart(); dirtyS = true; }
        if (ct >= tmax) { ct = tmax; const tr = colPar("cl", col.h); let lo = 0, hi = col.Rmax; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (ob(col, 30, m * 30 / col.v) < 0.5) lo = m; else hi = m; }
          X.row([HZ[col.h].n, `Багана: ${CT[col.k][0]}`, `q ${P.q} см/хон, v ${nf(col.v, 1)} см/хон, D ${nf(col.D, 2)} см²/хон`, `Kd ${nf(col.Kd, 2)} л/кг, θ ${nf(col.th, 3)}`, `R ${nf(col.R, 2)}, PV₅₀ ${nf(lo, 2)}`, `30 см-т ${nf(lo * 30 / col.v, 1)} хоног`]);
          X.result(`<b>Баганын туршилт:</b> ${CT[col.k][0]} — C/C₀ = 0.5 гаралт PV ≈ ${nf(lo, 2)} (трасер ≈ 1) → R ≈ ${nf(lo, 2)}, K<sub>d</sub> ≈ (R − 1)·θ/ρ<sub>b</sub> = ${nf((lo - 1) * col.th / S[col.h].rb, 2)} л/кг (оролт ${nf(col.Kd, 2)}). Пекле Pe = vL/D = ${nf(col.v * 30 / col.D, 1)}. 1 м зузаан ${HZ[col.h].n.split(" ")[0]} давхрагыг ${nf(100 * col.R / col.v, 0)} хоногт нэвтэрнэ.`);
          X.act("col", { n: "Баганын туршилт эхлүүлэх", on: false }); ct = -2; X.step(5); paintCol(); setChart(); } }
      if (dirtyS && g8(dt)) drawScr();
    },
    read() { if (!S) return []; const s = S[hz()]; return [["Давхрага", HZ[hz()].n], ["Уншилт", `${hyd.length}/${TS.length}`], ["Сүүлийн D", hyd.length ? hyd[hyd.length - 1].D.toExponential(2) : "—", "мм"], ["Сүүлийн P", hyd.length ? nf(hyd[hyd.length - 1].P, 1) : "—", "%"], ["Органик C", wb && !ttl ? nf(wb.oc, 2) : "—", "%"], ["ρb / θ", `${s.rb} / ${nf(1 - s.rb / 2.65, 3)}`, "г/см³"], ["Сааталт R", col ? nf(col.R, 2) : "—"]]; },
    busy: () => ttl > 0 || (!!col && ct >= 0),
    snap: () => ({ seed, ti, ct: r2(ct, 3), col: col ? col.k : null, wb: wb ? r2(wb.oc, 3) : null }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; gen(); drawPit(); pick(); }
      const n = num(s.ti, 0, TS.length, 0) | 0; if (n < hyd.length) hyd.length = n; while (hyd.length < n) { const o = opt(), r0 = hread(TS[hyd.length], S[hz()], o); hyd.push(r0); } ti = hyd.length;
      if (typeof s.col === "string" && Object.hasOwn(CT, s.col)) { if (!col || col.k !== s.col) { col = colPar(s.col, hz()); col.Rmax = Math.max(3, col.R * 2.2); } ct = num(s.ct, -2, 1e6, -1); } else if (s.col === null) { col = null; ct = -1; }
      if (s.wb != null && !wb) wb = { B: 20, S: 0, oc: num(s.wb, 0, 20, 0) }; paintCol(); setChart(); dirtyS = true;
    },
    dispose() { ptex.dispose(); },
  };
};

/* ======================= waste — ариутгалтай хогийн цэг: доторлогоо, шүүрдэс (HELP), Жиру, LandGEM ======================= */
M.waste = (X) => {
  const P = X.p;
  // Улаанбаатарын сарын хур тунадас ба PET, мм (сургалтын утга); 11–3-р сарын цас 4-р сард хайлна
  const PR = [2, 2, 4, 9, 20, 50, 75, 60, 25, 8, 4, 3], PET = [0, 0, 5, 40, 90, 125, 135, 110, 60, 20, 0, 0], MON = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
  const CV = { op: ["Ил хог (өдөр тутмын хучилт)", 0.12, 0.35, 40, 1], int: ["Завсрын хөрсөн хучилт", 0.25, 0.7, 90, 1], fin: ["Эцсийн бүрхүүл (геомембрантай)", 0.4, 0.85, 160, 0.02] }; // [нэр, урсац, kc, S_max мм, нэвтрэлт]
  const LN = { ccl: "Шаварлаг давхарга (CCL)", gm: "Зөвхөн геомембран (HDPE)", comp: "Хосолсон: HDPE + CCL" };
  // Улаанбаатарын хатуу хог хаягдлын бүрэлдэхүүн, % (сургалтын утга): [нэр, хувь, дахин боловсруулах боломжтой, задрах (L0-д)]
  const COMP = [["Хүнсний", 28, 0, 1, "#65a30d"], ["Цаас, картон", 14, 1, 1, "#d97706"], ["Хуванцар", 13, 1, 0, "#2563eb"], ["Шил", 6, 1, 0, "#06b6d4"], ["Металл", 3, 1, 0, "#64748b"], ["Үнс (гэрийн зуух)", 18, 0, 0, "#78716c"], ["Бусад", 18, 0, 0.2, "#a8a29e"]];
  let R = null, yr = -1, dirtyS = true, holes = [];
  const g8 = gate(8);
  const opt = () => ({ A: num(P.A, 1, 100, 20), cov: oneOf(P.cov, Object.keys(CV), "int"), ln: oneOf(P.ln, Object.keys(LN), "comp"), k: Math.pow(10, num(P.kd, -6, -1, -3)), sp: num(P.sp, 10, 150, 40), n: num(P.n, 0, 50, 5),
    M: num(P.M, 20, 2000, 600) * 1000, Y: num(P.Y, 3, 50, 20), kk: num(P.kk, 0.005, 0.4, 0.02), L0: num(P.L0, 20, 200, 100), rec: num(P.rec, 0, 90, 10) / 100, div: num(P.div, 0, 90, 0) / 100, eta: num(P.eta, 0, 95, 70) / 100 });
  // сарын усны баланс (HELP маягийн хялбаршуулалт)
  function wbal(o) { const c = CV[o.cov]; let S = c[3] * 0.5, snow = 0; const out = []; for (let pass = 0; pass < 2; pass++) for (let m = 0; m < 12; m++) { let p = PR[m]; if (m >= 10 || m <= 2) { snow += p; p = 0; } if (m === 3) { p += snow; snow = 0; }
      const ro = p * c[1], inf = p - ro, et = Math.min(PET[m] * c[2], S + inf), s2 = S + inf - et, perc = Math.max(0, s2 - c[3]); S = Math.min(c[3], s2); if (pass) out.push({ p: PR[m], ro, et, perc: perc * c[4] }); } return out; }
  // Жиру (1992): h_max = j·L·(√(tan²β + 4q/k) − tanβ)/(2cosβ), j = 1 − 0.12·exp(−[lg((8λ/5)^(5/8))]²)
  function hmax(q, k, Lh) { const tb = 0.02, cb = Math.cos(Math.atan(tb)), lam = q / (k * tb * tb), j = 1 - 0.12 * Math.exp(-Math.pow(Math.log10(Math.pow(8 * lam / 5, 5 / 8)), 2)); return j * Lh * (Math.sqrt(tb * tb + 4 * q / k) - tb) / (2 * cb); }
  // нэгж талбайн алдагдал, л/га·хоног (h, м)
  function leak(ln, h, n) { const a = 1e-4, kc = 1e-9, t = 0.6; if (ln === "ccl") return kc * (h + t) / t * 1e4 * 86400 * 1000; if (ln === "gm") return n * 0.6 * a * Math.sqrt(2 * 9.81 * Math.max(h, 0)) * 86400 * 1000; return n * 0.21 * (1 + 0.1 * Math.pow(h / t, 0.95)) * Math.pow(a, 0.1) * Math.pow(Math.max(h, 1e-6), 0.9) * Math.pow(kc, 0.74) * 86400 * 1000; }
  // LandGEM: Q = Σ Σ k·L0·(M_i/10)·e^(−k·t_ij), j = 0.1…1
  function gem(o, Meff, L0e, yrs = 101) { const q = new Float64Array(yrs); for (let t = 1; t < yrs; t++) { let s = 0; for (let i = 0; i < Math.min(o.Y, t); i++) for (let j = 1; j <= 10; j++) { const tij = t - i - j / 10; if (tij >= 0) s += o.kk * L0e * (Meff / 10) * Math.exp(-o.kk * tij); } q[t] = s; } return q; }
  function run(o) {
    const W = wbal(o), percY = W.reduce((a, m) => a + m.perc, 0), pk = Math.max(...W.map((m) => m.perc)), qh = pk / 1000 / (30 * 86400), Lh = o.sp / 2, h = hmax(qh, o.k, Lh), lk = leak(o.ln, h, o.n);
    // ангилалт: дахин боловсруулах фракц (цаас, хуванцар, шил, металл) ба хүнсний хаягдлыг хасна; L₀ ∝ үлдсэн хогийн задрах хэсгийн хувь
    const rcy = COMP.reduce((a, c) => a + (c[2] ? c[1] : 0), 0) / 100, org = COMP.reduce((a, c) => a + c[1] * c[3], 0) / 100, rem = Math.max(0.05, 1 - o.rec * rcy - o.div * 0.28), Meff = o.M * rem;
    const degE = (28 * (1 - o.div) + 14 * (1 - o.rec) + 3.6) / 100, L0e = o.L0 * (degE / rem) / org;
    const q = gem(o, Meff, Math.max(5, L0e)); let mx = 0, my = 0; for (let t = 0; t < q.length; t++) if (q[t] > mx) { mx = q[t]; my = t; }
    const col = (t) => q[t] * (t >= o.Y ? o.eta : o.eta * 0.5), kW = (t) => col(t) / 8760 * 35.8 * 0.38 / 3.6, co2 = (t) => (q[t] - col(t)) * 0.668 * 28 / 1000;
    return { o, W, percY, pk, qh, h, lk, leachY: percY / 1000 * o.A * 1e4, rcy, org, Meff, L0e: Math.max(5, L0e), q, mx, my, col, kW, co2, ok: h <= 0.3 && lk < 50 };
  }

  /* ---- 3D: огтлолтой хогийн цэг ---- */
  const BX = -1.5, BW = 10, BD = 3.2, lay = (h, c, y, o) => { const m = mesh(X, boxG(BW, h, BD, BX, y, 0), own(X, c, o)); return m; };
  const ccl = lay(0.12, "#8b7d6b", 0, { r: 1 }), gmL = lay(0.016, "#111827", 0.12, { r: 0.35, m: 0.1 }), gtx = lay(0.01, "#e5e7eb", 0.136, { r: 1 }), drn = lay(0.1, "#9ca3af", 0.146, { r: 1 });
  const pipes = []; for (const z of [-1.05, 0, 1.05]) { const c = new T.CylinderGeometry(0.045, 0.045, BW, 12); c.rotateZ(Math.PI / 2); c.translate(BX, 0.19, z); pipes.push(c); } mesh(X, mergeG(pipes), own(X, "#f59e0b", { r: 0.5 }));
  const NL = 8, LH = 0.24, wasteI = imesh(X, new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), own(X, "#6b6255", { r: 1 }), NL), covI = imesh(X, new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), own(X, "#a16207", { r: 1 }), NL);
  const cap = X.box(1, 1, 1, "#4d7c0f", { r: 1 }); X.add(cap, BX, 0, 0); const NW = 5, wells = imesh(X, new T.CylinderGeometry(0.06, 0.06, 1, 10).translate(0, 0.5, 0), own(X, "#e5e7eb", { m: 0.3 }), NW);
  const flare = X.cyl(0.09, 0.12, 1.4, "#475569", { m: 0.5 }); X.add(flare, 5.4, 0, -1.6); const flame = X.cyl(0.001, 0.12, 0.5, "#fb923c", { e: "#f97316", ei: 2, op: 0.85 }); X.add(flame, 5.4, 1.4, -1.6);
  const eng = X.box(1.1, 0.55, 0.5, "#0f766e", { m: 0.3 }); X.add(eng, 6.4, 0, -1.6); X.label("Хийн хөдөлгүүр", [6.4, 0.9, -1.6]); X.label("Бамбар", [5.4, 2.1, -1.6]);
  const pond = mesh(X, mergeG([boxG(1.8, 0.3, 0.08, 5.8, 0, 0.6), boxG(1.8, 0.3, 0.08, 5.8, 0, 2.2), boxG(0.08, 0.3, 1.6, 4.9, 0, 1.4), boxG(0.08, 0.3, 1.6, 6.7, 0, 1.4)]), own(X, "#78716c")), lq = X.box(1.7, 0.02, 1.5, "#4a3b1d", { r: 0.2 }); X.add(lq, 5.8, 0.05, 1.4);
  X.add(X.tube([[3.5, 0.19, 0], [4.3, 0.15, 0.7], [5.0, 0.15, 1.2]], 0.045, "#f59e0b"), 0, 0, 0); X.label("Шүүрдэсийн цөөрөм", [5.8, 0.7, 1.4]);
  const mrf = X.box(1.2, 0.8, 1.4, "#cbd5e1", { r: 0.6 }); X.add(mrf, -7.4, 0, -1.6); X.label("Ангилах цех (MRF)", [-7.4, 1.2, -1.6]);
  const hdr = X.tube([[-5.5, 2.4, -1.4], [0, 2.5, -1.5], [4.6, 1.6, -1.6], [5.3, 1.2, -1.6]], 0.04, "#facc15"); X.add(hdr, 0, 0, 0);
  const NR = isLow() ? 200 : 500, rain = cloud(X, NR, "#93c5fd", 0.04, { op: 0.6 }), rr3 = rng(4); for (let i = 0; i < NR; i++) { rain.a[i * 3] = BX + (rr3() - 0.5) * BW; rain.a[i * 3 + 1] = rr3() * 4; rain.a[i * 3 + 2] = (rr3() - 0.5) * BD; } rain.upd();
  const hmM = own(X, "#ef4444", { e: "#ef4444" }); hmM.depthTest = false; const hm = imesh(X, new T.SphereGeometry(0.06, 8, 6), hmM, 40); hm.renderOrder = 5; for (let i = 0; i < 40; i++) hide(hm, i);
  const { g: sg, scr } = stand(X, 5.0, 1.8, 2.6, { px: 1024 }); X.add(sg, -2.0, 0, -3.0);
  X.label("CCL", [-6.9, 0.06, 1.7]); X.label("HDPE", [-6.9, 0.13, 1.75]); X.label("Шүүрүүлэх үе + хоолой", [-4.8, 0.2, 1.75]);
  X.tag(gmL, "Геомембран (HDPE 2 мм) — CQA-ийн цоорхой", () => cqa()); X.tag(lq, "Шүүрдэсийн цөөрөм", () => X.note(`Шүүрдэс ≈ ${grp(R.leachY)} м³/жил (${nf(R.leachY / 365, 1)} м³/хоног), оргил сар ${nf(R.pk, 1)} мм`));

  function build3D() {
    const o = R.o, fill = yr < 0 ? 1 : clamp(yr / o.Y, 0, 1), nf2 = Math.ceil(fill * NL - 1e-9), closed = yr < 0 || yr >= o.Y;
    for (let i = 0; i < NL; i++) { if (i < nf2) { const w = BW - 0.6 - i * 0.55, d = BD - 0.3 - i * 0.18, fr = i === nf2 - 1 ? clamp(fill * NL - i, 0.15, 1) : 1; put(wasteI, i, BX, 0.25 + i * LH, 0, w, LH * fr - 0.02, d); put(covI, i, BX, 0.25 + i * LH + LH * fr - 0.02, 0, w, 0.02, d); } else { hide(wasteI, i); hide(covI, i); } }
    wasteI.instanceMatrix.needsUpdate = covI.instanceMatrix.needsUpdate = true; const top = 0.25 + nf2 * LH;
    cap.visible = closed && o.cov === "fin"; cap.scale.set(BW - 0.6 - (nf2 - 1) * 0.55 + 0.1, 0.08, BD - 0.3 - (nf2 - 1) * 0.18 + 0.1); cap.position.y = top - 0.02;
    for (let i = 0; i < NW; i++) put(wells, i, BX - 3.2 + i * 1.6, 0.2, (i % 2 ? -0.5 : 0.5), 1, Math.max(0.05, top - 0.05), 1); wells.instanceMatrix.needsUpdate = true;
    gmL.visible = o.ln !== "ccl"; ccl.material.color.copy(X.col(o.ln === "gm" ? "#a8a29e" : "#8b7d6b"));
    for (let i = 0; i < 40; i++) { const hh = holes[i]; if (hh && o.ln !== "ccl") put(hm, i, hh[0], 0.13, hh[1]); else hide(hm, i); } hm.instanceMatrix.needsUpdate = true;
  }
  function cqa() { const r = rng((R.o.n * 7919 + 13) >>> 0), A = R.o.A, lam = R.o.n * BW * BD / 100 * 2; holes = []; let k = 0, L = Math.exp(-lam), p = 1; do { k++; p *= r(); } while (p > L && k < 60); for (let i = 0; i < Math.min(40, k - 1); i++) holes.push([BX + (r() - 0.5) * BW * 0.95, (r() - 0.5) * BD * 0.95]); build3D();
    X.note(`CQA (электр нэвчилтийн хайгуул): огтлолын хэсэгт ${holes.length} цоорхой; ${nf(R.o.n, 0)} цоорхой/га × ${nf(A, 0)} га ≈ ${grp(R.o.n * A)} цоорхой — засварлаж CQA-г чанд мөрдөхөд 1–2/га хүртэл буурна`); X.step(1); }
  function drawScr() {
    dirtyS = false; const r = R, o = r.o, t = yr < 0 ? o.Y : Math.floor(yr);
    scr.set((c, W, H) => {
      txt(c, `Хогийн цэгийн хяналт — ${yr < 0 ? "төсөл" : t + "-р жил"}`, 22, 26, { f: FT(23), c: "#7dd3fc" });
      const L = [[`Хуримтлагдсан хог`, `${nf(r.Meff * Math.min(t, o.Y) / 1e6, 2)} сая т`], [`CH₄ үүсэл`, `${nf((r.q[Math.min(100, t)] || 0) / 1e6, 2)} сая м³/жил`], [`Цуглуулалт (η)`, `${nf(r.col(Math.min(100, t)) / 1e6, 2)} сая м³/жил`], [`Цахилгаан`, `${grp(r.kW(Math.min(100, t)))} кВт`],
        [`Шүүрдэс`, `${grp(r.leachY)} м³/жил`], [`h_max (Жиру)`, `${nf(r.h * 1000, 0)} мм`, r.h > 0.3], [`Доторлогооны алдагдал`, `${r.lk < 10 ? nf(r.lk, 2) : grp(r.lk)} л/га·хон`, r.lk > 50], [`Доторлогоо`, LN[o.ln]]];
      L.forEach(([a, b, bad], i) => { const y = 66 + i * 34; txt(c, a, 24, y, { f: FT(19, 600), c: "#94a3b8" }); txt(c, b, W - 24, y, { f: FT(21), c: bad ? "#f87171" : "#f8fafc", a: "right", mw: W * 0.55 }); });
      spark(c, 24, H - 46, W - 48, 36, r.q, "#f97316", 0, r.mx * 1.05, 101); c.fillStyle = "#38bdf8"; c.fillRect(24 + (W - 48) * Math.min(100, t) / 100 - 1, H - 50, 3, 42);
    });
  }
  function setChart() {
    const r = R, o = r.o, cv = P.cv; X.bars(null);
    if (cv === "gas") { X.chartCfg({ x: "Жил (нээснээс)", y: "CH₄, сая м³/жил", type: "line", series: [{ n: "Үүсэл (LandGEM)", c: "#f97316" }, { n: "Цуглуулсан", c: "#16a34a" }], xr: [0, 100], yr: null, lines: [{ x: o.Y, n: "Хаасан", c: "#64748b" }] });
      const a = [], b = []; for (let t = 0; t <= 100; t++) { a.push([t, r2(r.q[t] / 1e6, 3)]); b.push([t, r2(r.col(t) / 1e6, 3)]); } X.plotSet(0, a); X.plotSet(1, b); }
    else if (cv === "wb") { X.chartCfg({ x: "Сар", y: "мм/сар", type: "line", series: [{ n: "Хур тунадас P", c: "#0284c7" }, { n: "Ууршилт ET", c: "#16a34a" }, { n: "Урсац", c: "#a16207" }, { n: "Нэвчилт → шүүрдэс", c: "#dc2626" }], xr: [1, 12], yr: null, lines: [] });
      ["p", "et", "ro", "perc"].forEach((k, s) => X.plotSet(s, r.W.map((m, i) => [i + 1, r2(m[k], 2)]))); }
    else if (cv === "leak") { X.chartCfg({ x: "Доторлогоон дээрх даралт h, мм", y: "Алдагдал, л/га·хоног", type: "line", logy: true, series: Object.keys(LN).map((k, i) => ({ n: LN[k], c: ["#a16207", "#dc2626", "#16a34a"][i] })), xr: [0, 600], yr: null, lines: [{ x: r2(r.h * 1000, 0), n: "h_max", c: "#0284c7" }, { x: 300, n: "300 мм", c: "#64748b" }] });
      Object.keys(LN).forEach((k, s) => { const a = []; for (let h = 10; h <= 600; h += 10) a.push([h, r2(Math.max(1e-3, leak(k, h / 1000, o.n)), 4)]); X.plotSet(s, a); }); }
    else { X.chartCfg({ x: "Фракц", y: "Булшлах хог, мянган т/жил", type: "line", series: [{ n: "" }], lines: [], xr: null, yr: null });
      X.bars(COMP.map((c) => [c[0].split(" ")[0], r2(o.M * c[1] / 100 * (1 - (c[2] ? o.rec : 0)) * (c[0] === "Хүнсний" ? 1 - o.div : 1) / 1000, 1), c[4]])); }
  }
  function refresh() { R = run(opt()); build3D(); setChart(); dirtyS = true; }

  return {
    title: "Ариутгалтай хогийн цэгийн инженерчлэл: доторлогоо, шүүрдэсийн усны баланс, хийн гарц (LandGEM)",
    goal: "Улаанбаатарын ариутгалтай хогийн цэгийн (Нарангийн энгэр маягийн) <b>давхаргын бүтэц</b> — шаварлаг давхарга, HDPE геомембран, геотекстиль, шүүрүүлэх үе ба хоолой — болон <b>HELP маягийн</b> сарын усны балансаар шүүрдэсийг, <b>Жиругийн</b> томьёогоор доторлогоон дээрх даралт ба алдагдлыг; <b>LandGEM</b>-ээр хогийн цэгийн хийн гарц, цуглуулалт ба цахилгаан үйлдвэрлэлийг тооцож, <b>ангилан ялгах</b> ба органик хаягдлыг тусгаарлахын нөлөөг үнэлэх.",
    kit: ["Огтлолтой хогийн цэгийн загвар: CCL 0.6 м, HDPE 2 мм, геотекстиль, хайрган шүүрүүлэх үе 0.3 м, цоолбортой HDPE хоолой", "Хийн босоо худаг, коллектор, бамбар, хийн хөдөлгүүр", "Шүүрдэсийн цөөрөм, насос", "Геомембраны CQA: оёдлын туршилт, цахилгаан нэвчилтийн хайгуул", "Цаг уурын өгөгдөл (сар бүрийн P, PET)"],
    theory: "<p><b>Усны баланс (HELP):</b> Нэвчилт = P − урсац − ET − ΔS; цасыг 4-р сард хайлуулна; эцсийн бүрхүүлийн геомембран нэвчилтийг ~98 %-иар бууруулна. <b>Жиру (1992):</b> h<sub>max</sub> = j·L·(√(tan²β + 4q<sub>h</sub>/k) − tanβ)/(2cosβ), L — хоолойн завсрын хагас, β = 2 %; EPA Subtitle D: h ≤ 300 мм.</p>" +
      "<p><b>Доторлогооны алдагдал:</b> CCL — Дарси q = k(h + t)/t; геомембран дангаар — Бернулли Q = 0.6a√(2gh); <b>хосолсон</b> — Жиру Q = 0.21·[1 + 0.1(h/t)<sup>0.95</sup>]·a<sup>0.1</sup>·h<sup>0.9</sup>·k<sub>s</sub><sup>0.74</sup> (сайн шүргэлцээ, a = 1 см², k<sub>s</sub> = 10⁻⁹ м/с) цоорхой тус бүрд.</p>" +
      "<p><b>LandGEM (US EPA):</b> Q<sub>CH₄</sub> = Σ<sub>i</sub>Σ<sub>j=0.1</sub><sup>1</sup> k·L₀·(M<sub>i</sub>/10)·e<sup>−k·t<sub>ij</sub></sup>; хуурай бүсэд (&lt; 635 мм/жил) k ≈ 0.02 жил⁻¹, L₀ ≈ 100 м³/т (тооллогын анхны утга). LFG ≈ 2·CH₄. Цахилгаан P = Q<sub>цугл</sub>·35.8 МЖ/м³·η<sub>э</sub>(0.38); цуглуулаагүй CH₄ — CO₂-экв (GWP₁₀₀ = 28). Бүрэлдэхүүн, PET — <i>сургалтын утга</i>.</p>",
    safety: "Хогийн цэгийн хийд 50–60 % CH₄ (тэсрэх хязгаар 5–15 %), H₂S — худгийн толгой, коллектор дээр галгүй, оч үүсгэхгүй багаж, хийн мэдрэгч, салхины дээд талаас ажиллана. Шүүрдэс хортой — бээлий, гутал; цөөрөмд хашлага. Хүнд машины эргэн тойронд гэрэл цацруулагч хувцас; налууны тогтворжилтыг (≤ 1:3) хянана.",
    steps: ["Доторлогооны төрөл, шүүрүүлэх үе, хоолойн завсрыг сонгоно", "Геомембраны CQA-аар цоорхойн нягтыг тодорхойлно", "Сарын усны балансаар шүүрдэс ба h_max-ийг тооцно", "Доторлогооны алдагдлыг гурван хувилбараар харьцуулна", "LandGEM-ээр хийн гарц, цуглуулалт, цахилгааныг тооцно", "Ангилан ялгалт ба органик тусгаарлалтын нөлөөг дүгнэнэ"],
    params: [
      { k: "ln", n: "Суурийн доторлогоо", opts: Object.keys(LN).map((k) => [k, LN[k]]), v: "comp" },
      { k: "cov", n: "Дээд бүрхүүл", opts: Object.keys(CV).map((k) => [k, CV[k][0]]), v: "int" },
      { k: "A", n: "Эсийн талбай", u: "га", min: 2, max: 60, step: 1, v: 20 },
      { k: "kd", n: "Шүүрүүлэх үеийн шүүрэлт lg k", u: "lg(м/с)", min: -5, max: -2, step: 0.25, v: -3 },
      { k: "sp", n: "Шүүрдэсийн хоолойн завсар", u: "м", min: 20, max: 100, step: 5, v: 40 },
      { k: "n", n: "Геомембраны цоорхой", u: "ш/га", min: 0, max: 30, step: 1, v: 5 },
      { k: "M", n: "Жилийн хүлээн авалт", u: "мянган т", min: 50, max: 1500, step: 50, v: 600 },
      { k: "Y", n: "Ашиглах хугацаа", u: "жил", min: 5, max: 40, step: 1, v: 20 },
      { k: "kk", n: "Задралын тогтмол k", u: "жил⁻¹", min: 0.01, max: 0.2, step: 0.005, v: 0.02 },
      { k: "L0", n: "Метаны чадавх L₀", u: "м³/т", min: 50, max: 170, step: 5, v: 100 },
      { k: "rec", n: "Дахин боловсруулах фракц ялгах", u: "%", min: 0, max: 80, step: 5, v: 10 },
      { k: "div", n: "Хүнсний хаягдлыг тусгаарлах", u: "%", min: 0, max: 80, step: 5, v: 0 },
      { k: "eta", n: "Хий цуглуулах үр ашиг", u: "%", min: 0, max: 90, step: 5, v: 70 },
      { k: "cv", n: "График", opts: [["gas", "Хийн гарц (LandGEM)"], ["wb", "Сарын усны баланс"], ["leak", "Доторлогооны алдагдал"], ["mfa", "Булшлах хогийн бүрэлдэхүүн"]], v: "gas" },
    ],
    actions: [{ k: "run", n: "Насжилтыг гүйлгэх (0–100 жил)", pri: true, icon: "play" }, { k: "cqa", n: "Геомембраны CQA хайгуул", icon: "search" }, { k: "rec", n: "Хувилбарыг бүртгэх", icon: "rec" }],
    chart: { x: "Жил", y: "CH₄", type: "line", series: [{ n: "Үүсэл" }, { n: "Цуглуулсан" }] },
    cols: ["Доторлогоо", "Бүрхүүл", "h_max, мм", "Алдагдал, л/га·хон", "Шүүрдэс, м³/жил", "Булшлах, мян.т/жил", "CH₄ max, сая м³/жил (жил)", "Цахилгаан max, кВт", "Ялгаагүй CH₄, мян.т CO₂e/жил", "Дүгнэлт"],
    view: { pos: [-0.5, 6.0, 10.2], target: [-0.3, 0.9, 0] },
    reset() { yr = -1; holes = []; refresh(); X.result(null); },
    onParam(k) { if (k === "cv") { setChart(); return; } if (k === "n") holes = []; refresh(); if (["ln", "kd", "sp"].includes(k)) X.step(0); if (k === "cov") X.step(2); if (["kk", "L0", "eta", "M"].includes(k)) X.step(4); if (k === "rec" || k === "div") X.step(5); },
    onAction(k) {
      if (k === "run") { yr = 0; X.act("run", { n: "Гүйлгэж байна…", on: true }); X.setParam("cv", "gas"); setChart(); }
      else if (k === "cqa") cqa();
      else if (k === "rec") { const r = R, o = r.o; X.row([LN[o.ln], CV[o.cov][0], r2(r.h * 1000, 0), r2(r.lk, 2), Math.round(r.leachY), r2(r.Meff / 1000, 0), `${nf(r.mx / 1e6, 2)} (${r.my})`, Math.round(r.kW(r.my)), r2(r.co2(r.my) / 1000, 1), r.ok ? "шаардлага хангана" : r.h > 0.3 ? "h > 300 мм" : "алдагдал их"]);
        X.result(`<b>${LN[o.ln]}, ${CV[o.cov][0]}:</b> шүүрдэс ${grp(r.leachY)} м³/жил, h<sub>max</sub> = ${nf(r.h * 1000, 0)} мм ${r.h > 0.3 ? "(&gt; 300 мм — хоолойн завсрыг багасга эсвэл шүүрэлт сайтай материал)" : "(≤ 300 мм)"}, алдагдал ${nf(r.lk, 2)} л/га·хоног. CH₄-ийн оргил ${nf(r.mx / 1e6, 2)} сая м³/жил (${r.my}-р жил), цахилгаан ~${grp(r.kW(r.my))} кВт. Ангилалтын дараах булшлах хог ${grp(r.Meff / 1000)} мян.т/жил, L₀ ${nf(r.L0e, 0)} м³/т.`); X.step(3); X.step(5); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!R) return;
      if (yr >= 0) { const y0 = Math.floor(yr); yr += dt * 6; if (Math.floor(yr) !== y0) { build3D(); dirtyS = true; } if (yr >= 100) { yr = -1; build3D(); X.act("run", { n: "Насжилтыг гүйлгэх (0–100 жил)", on: false }); dirtyS = true; X.step(4);
          X.result(`<b>Насжилт:</b> хог ${R.o.Y} жил хүлээн авч хаагдсаны дараа CH₄ ${nf(1 / R.o.kk * Math.log(2), 0)} жилийн хагас задралтайгаар буурна (k = ${R.o.kk}). Нийт үүсэх CH₄ ≈ ${nf(R.q.reduce((a, v) => a + v, 0) / 1e9, 2)} тэрбум м³ (100 жилд), цуглуулсан ${nf(R.q.reduce((a, v, t) => a + R.col(t), 0) / 1e9, 2)}.`); } }
      const t = yr < 0 ? R.my : Math.min(100, Math.floor(yr)), g = R.mx > 0 ? R.col(t) / R.mx : 0; flame.scale.set(0.6 + g, 0.3 + 1.4 * g * (0.85 + 0.15 * Math.sin(performance.now() / 90)), 0.6 + g); flame.visible = g > 0.02;
      const wet = R.W.reduce((a, m) => a + m.p, 0) / 262, nR = Math.round(NR * clamp(wet * 0.6, 0.1, 1)); for (let i = 0; i < nR; i++) { let y = rain.a[i * 3 + 1] - dt * 3; if (y < 0.3) y = 4; rain.a[i * 3 + 1] = y; } rain.upd(nR);
      lq.position.y = 0.05 + clamp(R.leachY / 2e5, 0, 1) * 0.2;
      if (dirtyS && g8(dt)) drawScr();
    },
    read() { const r = R; if (!r) return []; return [["h_max", nf(r.h * 1000, 0), "мм"], ["Алдагдал", nf(r.lk, 2), "л/га·хоног"], ["Шүүрдэс", grp(r.leachY), "м³/жил"], ["Оргил сарын нэвчилт", nf(r.pk, 1), "мм"], ["L₀ (ангилалтын дараа)", nf(r.L0e, 0), "м³/т"], ["CH₄ оргил", `${nf(r.mx / 1e6, 2)} (${r.my}-р жил)`, "сая м³/жил"], ["Цахилгаан (оргил)", grp(r.kW(r.my)), "кВт"]]; },
    busy: () => yr >= 0,
    snap: () => ({ yr: r2(yr, 2), h: holes.length }),
    load(s) { if (!s) return; const y = num(s.yr, -1, 100, -1); yr = y; refresh(); },
    dispose() {},
  };
};

/* ======================= gis — DEM → D8 → сав газар; NDVI, ангилал, нарийвчлал; жинлэсэн эрсдэлийн индекс ======================= */
M.gis = (X) => {
  const P = X.p;
  const NX = 72, NZ = 40, N = NX * NZ, CELL = 90, D8X = [1, 1, 0, -1, -1, -1, 0, 1], D8Z = [0, 1, 1, 1, 0, -1, -1, -1], D8L = [1, Math.SQRT2, 1, Math.SQRT2, 1, Math.SQRT2, 1, Math.SQRT2];
  const LC = [["Ус", "#2563eb"], ["Ой (шинэс)", "#166534"], ["Тал хээр", "#a3c45a"], ["Доройтсон бэлчээр", "#d6b27a"], ["Суурьшил (гэр хороолол)", "#9f1239"]], VUL = [0, 0.2, 0.4, 0.8, 1];
  // Sentinel-2 B4 (Red), B8 (NIR) ойролцоо ойлтын коэффициент — сургалтын утга
  const REF = [[0.03, 0.02], [0.03, 0.3], [0.075, 0.22], [0.13, 0.19], [0.17, 0.2]], RCL = ["Маш бага", "Бага", "Дунд", "Өндөр", "Маш өндөр"], RCC = ["#15803d", "#84cc16", "#facc15", "#f97316", "#b91c1c"];
  let seed = 1, EMIN = 1350, ERNG = 900, E, F, DIR, ACC, SL, TR, ND, RD, CL, DS, RK, WS = null, ord = null, out = -1, grow = -1, conf = null, dirty = true, dirtyS = true;
  const g6 = gate(6), g8 = gate(8), ptr = ptrTrack(X);
  // хоёртын овоо (priority-flood)
  function heap(n) { const k = new Float64Array(n), v = new Int32Array(n); let m = 0; return { push(a, b) { let i = m++; k[i] = a; v[i] = b; while (i) { const p = (i - 1) >> 1; if (k[p] <= k[i]) break; [k[p], k[i]] = [k[i], k[p]]; [v[p], v[i]] = [v[i], v[p]]; i = p; } },
    pop() { const r = v[0]; m--; k[0] = k[m]; v[0] = v[m]; let i = 0; for (;;) { const l = 2 * i + 1, rr2 = l + 1; let s = i; if (l < m && k[l] < k[s]) s = l; if (rr2 < m && k[rr2] < k[s]) s = rr2; if (s === i) break; [k[s], k[i]] = [k[i], k[s]]; [v[s], v[i]] = [v[i], v[s]]; i = s; } return r; }, get size() { return m; } }; }
  const ok = (i, j) => i >= 0 && j >= 0 && i < NX && j < NZ;
  function gen() {
    const r = rng(seed), n1 = vnoise(r, 33), n2 = vnoise(r, 33); E = new Float32Array(N);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = i / NX, z = j / NZ, vall = Math.abs(z - 0.5 - 0.12 * Math.sin(x * 5 + seed % 7)) * 2;
      E[j * NX + i] = 1350 + 420 * x + 330 * vall + 260 * n1(x * 10, z * 10) + 90 * n2(x * 24, z * 24); }
    EMIN = Infinity; let emx = -Infinity; for (let c = 0; c < N; c++) { EMIN = Math.min(EMIN, E[c]); emx = Math.max(emx, E[c]); } ERNG = Math.max(50, emx - EMIN);
    // хотгор дүүргэх (Barnes 2014, ε), D8, хуримтлал
    F = new Float32Array(E); const cl = new Uint8Array(N), H = heap(N + 8); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if (!i || !j || i === NX - 1 || j === NZ - 1) { cl[j * NX + i] = 1; H.push(F[j * NX + i], j * NX + i); }
    while (H.size) { const c = H.pop(), ci = c % NX, cj = (c / NX) | 0; for (let d = 0; d < 8; d++) { const a = ci + D8X[d], b = cj + D8Z[d]; if (!ok(a, b)) continue; const q = b * NX + a; if (cl[q]) continue; cl[q] = 1; F[q] = Math.max(F[q], F[c] + 0.01); H.push(F[q], q); } }
    DIR = new Int8Array(N).fill(-1); SL = new Float32Array(N); for (let c = 0; c < N; c++) { const ci = c % NX, cj = (c / NX) | 0; let best = 0; for (let d = 0; d < 8; d++) { const a = ci + D8X[d], b = cj + D8Z[d]; if (!ok(a, b)) continue; const s = (F[c] - F[b * NX + a]) / (D8L[d] * CELL); if (s > best) { best = s; DIR[c] = d; } }
      const ex = (E[cj * NX + Math.min(NX - 1, ci + 1)] - E[cj * NX + Math.max(0, ci - 1)]) / (2 * CELL), ez = (E[Math.min(NZ - 1, cj + 1) * NX + ci] - E[Math.max(0, cj - 1) * NX + ci]) / (2 * CELL); SL[c] = Math.hypot(ex, ez) * 100; }
    ord = Array.from({ length: N }, (_, c) => c).sort((a, b) => F[b] - F[a]); ACC = new Float32Array(N).fill(1); for (const c of ord) { const d = DIR[c]; if (d >= 0) ACC[(((c / NX) | 0) + D8Z[d]) * NX + (c % NX) + D8X[d]] += ACC[c]; }
    // үнэн газрын бүрхэвч (хойд энгэрт ой — Монголын ойт хээр)
    const es = Array.from(E).sort((a, b) => a - b), e60 = es[(N * 0.55) | 0]; TR = new Uint8Array(N); let mx = 0; for (let c = 0; c < N; c++) if (ACC[c] > ACC[mx]) mx = c;
    const ox = mx % NX, oz = (mx / NX) | 0; for (let c = 0; c < N; c++) { const ci = c % NX, cj = (c / NX) | 0, north = -(E[Math.min(NZ - 1, cj + 1) * NX + ci] - E[Math.max(0, cj - 1) * NX + ci]) / (2 * CELL), dset = Math.hypot(ci - ox, cj - oz), u = r();
      TR[c] = ACC[c] > 260 && SL[c] < 8 ? 0 : dset < 9 + 3 * n2(ci / 3, cj / 3) ? 4 : north > 0.02 && E[c] > e60 - 40 * u ? 1 : dset < 17 || n1(ci / 4 + 7, cj / 4) > 0.68 ? 3 : 2; }
    RD = new Float32Array(N); ND = new Float32Array(N); for (let c = 0; c < N; c++) { const [rd, ni] = REF[TR[c]], s = 0.012; RD[c] = Math.max(0.005, rd + r.g() * s); const nn = Math.max(0.005, ni + r.g() * s * 1.6); ND[c] = (nn - RD[c]) / (nn + RD[c]); }
    out = -1; WS = null; conf = null; grow = -1;
  }
  const opt = () => ({ thr: num(P.thr, 5, 2000, 80), tw: num(P.tw, -1, 1, 0), tb: num(P.tb, -1, 1, 0.25), tf: num(P.tf, -1, 1, 0.62), w: [P.w1, P.w2, P.w3, P.w4].map((v) => num(v, 0, 10, 2.5)) });
  function classify(o) { CL = new Uint8Array(N); for (let c = 0; c < N; c++) { const n = ND[c]; CL[c] = n < o.tw ? 0 : n < o.tb ? (RD[c] > 0.15 ? 4 : 3) : n < o.tf ? 2 : 1; } }
  // голоос хүрэх зай (chamfer 3–4), эрсдэлийн индекс
  function risk(o) {
    DS = new Float32Array(N).fill(1e9); for (let c = 0; c < N; c++) if (ACC[c] >= o.thr) DS[c] = 0;
    for (const pass of [0, 1]) for (let jj = 0; jj < NZ; jj++) for (let ii = 0; ii < NX; ii++) { const i = pass ? NX - 1 - ii : ii, j = pass ? NZ - 1 - jj : jj, c = j * NX + i, s = pass ? -1 : 1; for (const [di, dj, w] of [[-s, 0, 3], [0, -s, 3], [-s, -s, 4], [s, -s, 4]]) if (ok(i + di, j + dj)) DS[c] = Math.min(DS[c], DS[(j + dj) * NX + i + di] + w); }
    const ws = o.w.reduce((a, b) => a + b, 0) || 1, w = o.w.map((v) => v / ws); RK = new Float32Array(N);
    for (let c = 0; c < N; c++) RK[c] = w[0] * clamp(SL[c] / 35, 0, 1) + w[1] * (1 - clamp(ND[c] / 0.8, 0, 1)) + w[2] * Math.exp(-DS[c] / 3 * CELL / 300) + w[3] * VUL[CL[c]];
    return w;
  }
  function delineate(c) { const kids = new Int32Array(N + 1); for (let q = 0; q < N; q++) if (DIR[q] >= 0) kids[(((q / NX) | 0) + D8Z[DIR[q]]) * NX + (q % NX) + D8X[DIR[q]] + 1]++; for (let q = 1; q <= N; q++) kids[q] += kids[q - 1];
    const lst = new Int32Array(N), fillp = kids.slice(); for (let q = 0; q < N; q++) if (DIR[q] >= 0) { const d = (((q / NX) | 0) + D8Z[DIR[q]]) * NX + (q % NX) + D8X[DIR[q]]; lst[fillp[d]++] = q; }
    const orderW = [c], m = new Uint8Array(N); m[c] = 1; for (let h = 0; h < orderW.length; h++) { const p = orderW[h]; for (let k = kids[p]; k < kids[p + 1]; k++) { const q = lst[k]; if (!m[q]) { m[q] = 1; orderW.push(q); } } } return { m, order: orderW }; }
  function snapOut(c, rad = 3) { let b = c; const ci = c % NX, cj = (c / NX) | 0; for (let dj = -rad; dj <= rad; dj++) for (let di = -rad; di <= rad; di++) if (ok(ci + di, cj + dj)) { const q = (cj + dj) * NX + ci + di; if (ACC[q] > ACC[b]) b = q; } return b; }
  function stats(o) { if (!WS) return null; let n = 0, sl = 0, nd = 0, st = 0; const lc = [0, 0, 0, 0, 0], rk = [0, 0, 0, 0, 0], cm = Array.from({ length: 5 }, () => [0, 0, 0, 0, 0]);
    for (let c = 0; c < N; c++) if (WS.m[c]) { n++; sl += SL[c]; nd += ND[c]; if (ACC[c] >= o.thr) st++; lc[CL[c]]++; rk[Math.min(4, (RK[c] / 0.2) | 0)]++; cm[TR[c]][CL[c]]++; }
    let dg = 0, pe = 0; for (let k = 0; k < 5; k++) { dg += cm[k][k]; let rs = 0, cs = 0; for (let q = 0; q < 5; q++) { rs += cm[k][q]; cs += cm[q][k]; } pe += rs * cs / (n * n); } const po = dg / n;
    return { n, A: n * CELL * CELL / 1e6, sl: sl / n, nd: nd / n, Ls: st * CELL * 1.2 / 1000, lc, rk, cm, oa: po, kap: (po - pe) / (1 - pe || 1) }; }

  /* ---- 3D: DEM гадаргуу ба давхаргын «картууд» ---- */
  const TW = 12, TD = 6.6, TX = -1.6, gnd = field(X, NX, NZ, TW, TD, { x: TX, r: 0.95 }), cT = new T.Color();
  mesh(X, mergeG([boxG(TW, 0.06, 0.03, TX, 0, TD / 2), boxG(TW, 0.06, 0.03, TX, 0, -TD / 2)]), own(X, "#475569"));
  const hyp = pal(X, ["#3f7d3a", "#8db35a", "#d9c27a", "#a0754b", "#f1f5f9"]), ndp = pal(X, ["#7c2d12", "#d6b27a", "#f5f0a8", "#84cc16", "#14532d"]), rkp = pal(X, RCC), lcC = LC.map((l) => X.col(l[1])), blue = X.col("#1d4ed8"), lblue = X.col("#93c5fd"), ysh = X.col("#fde047");
  const pin = new T.Group(); pin.add(new T.Mesh(cylG(0.025, 0.7, 0, 0, 0), own(X, "#111827"))); pin.add(new T.Mesh(new T.SphereGeometry(0.11, 14, 10).translate(0, 0.75, 0), own(X, "#dc2626", { e: "#7f1d1d" }))); X.add(pin, 0, 0, 0); pin.visible = false;
  const LY = [["dem", "DEM"], ["acc", "Хуримтлал"], ["ndvi", "NDVI"], ["lc", "Ангилал"], ["risk", "Эрсдэл"]], cards = LY.map(([k, n], i) => { const [cv, cx] = canvas(NX, NZ), tex = new T.CanvasTexture(cv); tex.magFilter = T.NearestFilter; tex.encoding = T.sRGBEncoding;
    const m = new T.Mesh(new T.PlaneGeometry(2.6, 2.6 * NZ / NX), new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide, transparent: true, opacity: 0.92, toneMapped: false })); m.rotation.x = -Math.PI / 2 + 0.35; X.add(m, 6.3, 0.3 + i * 0.42, 1.7 - i * 0.78);
    X.label(n, [7.85, 0.35 + i * 0.42, 1.7 - i * 0.78]); X.tag(m, `${n} давхарга — дарж харуулна`, () => { X.setParam("ly", k); dirty = true; }); return { k, cv, cx, tex, img: cx.createImageData(NX, NZ) }; });
  const { g: sg, scr } = stand(X, 4.8, 1.75, 1.5, { px: 1024 }); X.add(sg, -1.6, 0, -3.4);
  X.tag(gnd.mesh, "DEM — дарж гарц (outlet) сонгоно", () => { const h = ptr.hit(gnd.mesh); if (!h) return; const i = clamp(Math.round((h.point.x - (TX - TW / 2)) / TW * (NX - 1)), 0, NX - 1), j = clamp(Math.round((h.point.z + TD / 2) / TD * (NZ - 1)), 0, NZ - 1); X.setParam("oi", i); X.setParam("oj", j); setOut(j * NX + i, true); });

  const hy = (c) => 0.06 + (E[c] - EMIN) / ERNG * 1.1, et = (c) => clamp((E[c] - EMIN) / ERNG, 0, 1);
  function colorOf(k, c, o) {
    const hs = clamp(0.8 + 0.5 * ((E[c] - E[Math.max(0, c - 1)]) / CELL * -3 + (E[c] - E[Math.max(0, c - NX)]) / CELL * 3), 0.5, 1.05);
    if (k === "dem") return cT.copy(hyp(et(c) * 0.92)).multiplyScalar(hs);
    if (k === "acc") return ACC[c] >= o.thr ? cT.copy(blue).lerp(lblue, 1 - clamp(Math.log10(ACC[c]) / 3.3, 0, 1)) : cT.setRGB(0.55, 0.55, 0.55).multiplyScalar(hs);
    if (k === "ndvi") return ND[c] < 0 ? cT.copy(blue) : cT.copy(ndp(clamp(ND[c] / 0.85, 0, 1)));
    if (k === "lc") return cT.copy(lcC[CL[c]]);
    if (k === "risk") { cT.copy(rkp(clamp(RK[c], 0, 1))); if (WS && !WS.m[c]) cT.multiplyScalar(0.45); return cT; }
    cT.copy(hyp(et(c) * 0.92)).multiplyScalar(hs * (WS && !WS.m[c] ? 0.55 : 1)); if (WS && WS.m[c] && (grow < 0 || WS.rank[c] <= grow)) cT.lerp(ysh, 0.45); if (ACC[c] >= o.thr) cT.lerp(blue, 0.8); return cT;
  }
  function paint() { const o = opt(), k = P.ly; gnd.paint((i, j) => colorOf(k, j * NX + i, o)); for (const cd of cards) { const d = cd.img.data; for (let c = 0; c < N; c++) { const q = colorOf(cd.k, c, o), s = (x) => Math.round(255 * Math.pow(clamp(x, 0, 1), 1 / 2.2)); d[c * 4] = s(q.r); d[c * 4 + 1] = s(q.g); d[c * 4 + 2] = s(q.b); d[c * 4 + 3] = 255; } cd.cx.putImageData(cd.img, 0, 0); cd.tex.needsUpdate = true; } }
  function setOut(c, snap) { out = snap ? snapOut(c) : c; X.setParam("oi", out % NX); X.setParam("oj", (out / NX) | 0); pin.visible = true; pin.position.set(gnd.X(out % NX), hy(out), gnd.Z((out / NX) | 0)); WS = null; conf = null; dirty = dirtyS = true; X.step(0); }
  function drawScr() {
    dirtyS = false; const o = opt(), s = conf;
    scr.set((c, W, H) => {
      txt(c, "ГМС шинжилгээ — сав газар ба эрсдэл", 22, 26, { f: FT(22), c: "#7dd3fc" });
      if (!WS) { txt(c, out < 0 ? "DEM дээр дарж эсвэл гулсуураар гарц сонгоно" : `Гарц (${out % NX}, ${(out / NX) | 0}): хуримтлал ${grp(ACC[out])} нүд`, 22, 70, { f: FT(20, 600), c: "#e2e8f0", mw: W - 44 }); return; }
      const st = s || stats(o); txt(c, `Талбай ${nf(st.A, 2)} км² · гол ${nf(st.Ls, 1)} км · налуу ${nf(st.sl, 1)} % · NDVI ${nf(st.nd, 3)}`, 22, 62, { f: FT(19, 600), c: "#e2e8f0", mw: W - 44 });
      const x0 = 22, y0 = 92, cw = 74, chh = 36; txt(c, "Алдааны матриц (мөр — үнэн, багана — ангилал)", x0, y0, { f: FT(17, 600), c: "#94a3b8" });
      for (let a = 0; a < 5; a++) { c.fillStyle = LC[a][1]; c.fillRect(x0, y0 + 16 + a * chh, 12, chh - 4); for (let b = 0; b < 5; b++) { const v = st.cm[a][b], mx = st.n / 5; c.fillStyle = a === b ? `rgba(34,197,94,${0.2 + 0.8 * Math.min(1, v / mx)})` : `rgba(239,68,68,${Math.min(0.9, v / mx * 3)})`; c.fillRect(x0 + 18 + b * cw, y0 + 16 + a * chh, cw - 4, chh - 4); txt(c, String(v), x0 + 18 + b * cw + cw / 2 - 2, y0 + 16 + a * chh + chh / 2 - 2, { f: FT(17), c: "#fff", a: "center" }); } }
      txt(c, `OA ${nf(st.oa * 100, 1)} % · κ ${nf(st.kap, 3)}`, x0 + 420, y0 + 40, { f: FT(24), c: st.kap > 0.8 ? "#86efac" : st.kap > 0.6 ? "#fde68a" : "#fca5a5" });
      st.rk.forEach((v, i) => { const x = x0 + 420, y = y0 + 80 + i * 30; c.fillStyle = RCC[i]; c.fillRect(x, y - 10, 22, 20); txt(c, `${RCL[i]}: ${nf(v / st.n * 100, 1)} %`, x + 30, y, { f: FT(18, 600), c: "#e2e8f0" }); });
    });
  }
  function setChart() {
    const o = opt(), cv = P.cv, s = WS ? stats(o) : null; X.bars(null);
    if (cv === "ndvi") { const b = new Array(30).fill(0); for (let c = 0; c < N; c++) if (!WS || WS.m[c]) b[clamp(Math.floor((ND[c] + 0.4) / 1.4 * 30), 0, 29)]++;
      X.chartCfg({ x: "NDVI", y: "Нүдний тоо", type: "line", series: [{ n: "NDVI гистограм", c: "#16a34a" }], xr: [-0.4, 1], yr: null, lines: [{ x: o.tw, n: "ус", c: "#2563eb" }, { x: o.tb, n: "ургамалгүй", c: "#a16207" }, { x: o.tf, n: "ой", c: "#166534" }] }); X.plotSet(0, b.map((v, i) => [r2(-0.4 + (i + 0.5) * 1.4 / 30, 3), v])); }
    else if (cv === "lc") { X.chartCfg({ x: "Ангилал", y: WS ? "Сав газрын талбай, %" : "Талбай, %", type: "line", series: [{ n: "" }], lines: [], xr: null, yr: null }); const cnt = [0, 0, 0, 0, 0]; let n = 0; for (let c = 0; c < N; c++) if (!WS || WS.m[c]) { cnt[CL[c]]++; n++; } X.bars(LC.map((l, i) => [l[0].split(" ")[0], r2(cnt[i] / n * 100, 1), l[1]])); }
    else { X.chartCfg({ x: "Эрсдэлийн анги", y: WS ? "Сав газрын талбай, %" : "Талбай, %", type: "line", series: [{ n: "" }], lines: [], xr: null, yr: null }); const cnt = [0, 0, 0, 0, 0]; let n = 0; for (let c = 0; c < N; c++) if (!WS || WS.m[c]) { cnt[Math.min(4, (RK[c] / 0.2) | 0)]++; n++; } X.bars(RCL.map((l, i) => [l, r2(cnt[i] / n * 100, 1), RCC[i]])); }
    return s;
  }
  function recompute() { const o = opt(); classify(o); risk(o); dirty = dirtyS = true; setChart(); }
  function rebuild() { gen(); gnd.setH((i, j) => hy(j * NX + i)); recompute(); setOut(snapOut(((NZ / 2) | 0) * NX + 2, 4), false); }

  return {
    title: "Байгаль орчны ГМС: DEM-ээс сав газар (D8), NDVI ба газар ашиглалтын ангилал, жинлэсэн эрсдэлийн индекс",
    goal: "Туул голын дээд хэсгийн ойт хээрийн <b>DEM</b>-ээс (90 м) хотгор дүүргэж, <b>D8</b> урсгалын чиглэл ба хуримтлалаар голын сүлжээ, сонгосон гарцын <b>усны сав газрыг</b> тодорхойлох; Sentinel-2-ийн Red/NIR сувгаас <b>NDVI</b> тооцож газар ашиглалтыг босгоор <b>ангилах</b>, алдааны матриц (OA, κ)-аар нарийвчлалыг үнэлэх; налуу, ургамалжилт, голоос хүрэх зай, газар ашиглалтыг жинлэж <b>экологийн эрсдэлийн индекс</b> (MCDA) байгуулж, сав газрын өндөр эрсдэлтэй хэсгийг тогтоох.",
    kit: ["DEM 72×40 нүд (90 м)", "Sentinel-2 L2A: B4 (Red), B8 (NIR)", "Хээрийн хяналтын цэгүүд (үнэн газрын бүрхэвч)", "ГМС-ийн давхаргууд: DEM, хуримтлал, NDVI, ангилал, эрсдэл"],
    theory: "<p><b>Хотгор дүүргэх</b> (priority-flood, Barnes 2014): ирмэгээс эхлэн хамгийн нам нүдийг овоогоос авч хөршийг max(E, F + ε) болгоно. <b>D8:</b> хамгийн их уналт S = (F<sub>c</sub> − F<sub>n</sub>)/(L·Δx), L = 1 эсвэл √2. <b>Хуримтлал</b> — өндрөөр буурах дарааллаар доош нэмнэ; A ≥ босго бол гол. <b>Сав газар</b> — гарцаас эсрэг чиглэлд бүх дээд нүд.</p>" +
      "<p><b>NDVI</b> = (NIR − Red)/(NIR + Red); ус &lt; 0, ургамалгүй/суурьшил 0–0.25, тал хээр 0.25–0.6, ой &gt; 0.6 (босгыг тохируулна). Суурьшил ба доройтсон бэлчээрийг Red-ийн тод байдлаар (&gt; 0.15) ялгана. <b>Нарийвчлал:</b> OA = Σn<sub>ii</sub>/n, κ = (p<sub>o</sub> − p<sub>e</sub>)/(1 − p<sub>e</sub>), p<sub>e</sub> = Σ(n<sub>i+</sub>·n<sub>+i</sub>)/n².</p>" +
      "<p><b>Эрсдэлийн индекс (жинлэсэн давхцуулалт):</b> R = Σw<sub>k</sub>f<sub>k</sub>, Σw = 1; f₁ = налуу/35 %, f₂ = 1 − NDVI/0.8, f₃ = e<sup>−d/300 м</sup> (голоос, chamfer 3–4 зай), f₄ — газар ашиглалтын эмзэг байдал (суурьшил 1, доройтсон 0.8, тал 0.4, ой 0.2). Анги: 0.2 алхамтай 5 анги. Ойлтын утга, эмзэг байдал — <i>сургалтын утга</i>.</p>",
    safety: "Хээрийн хяналтын цэг цуглуулахдаа GNSS, газрын зураг, холбооны хэрэгсэлтэй хоёроос доошгүй хүнээр явна; ойт хээрт хачиг (энцефалит) — хамгаалалтын хувцас. Хиймэл дагуулын өгөгдлийн лиценз ба зохиогчийн эрхийг (Copernicus) мөрдөнө.",
    steps: ["DEM-ийг харж хотгор дүүргэлт ба D8 хуримтлалыг шалгана", "Гарцыг гол дээр сонгож сав газрыг тодорхойлно", "NDVI-ийн гистограмаас ангиллын босгыг тохируулна", "Алдааны матриц, OA ба κ-аар ангиллыг үнэлнэ", "Хүчин зүйлсийн жинг тохируулж эрсдэлийн индекс байгуулна", "Сав газрын үр дүнг бүртгэж өндөр эрсдэлтэй хэсгийг дүгнэнэ"],
    params: [
      { k: "ly", n: "Харуулах давхарга", opts: [["dem", "DEM (өндөр)"], ["acc", "Урсгалын хуримтлал"], ["ws", "Сав газар"], ["ndvi", "NDVI"], ["lc", "Ангилал"], ["risk", "Эрсдэлийн индекс"]], v: "dem" },
      { k: "thr", n: "Голын босго (хуримтлал)", u: "нүд", min: 20, max: 400, step: 10, v: 80 },
      { k: "oi", n: "Гарцын багана i", min: 0, max: NX - 1, step: 1, v: 2 }, { k: "oj", n: "Гарцын мөр j", min: 0, max: NZ - 1, step: 1, v: 20 },
      { k: "tw", n: "NDVI босго: ус", min: -0.3, max: 0.2, step: 0.01, v: 0 }, { k: "tb", n: "NDVI босго: ургамалгүй", min: 0.05, max: 0.4, step: 0.01, v: 0.25 }, { k: "tf", n: "NDVI босго: ой", min: 0.4, max: 0.85, step: 0.01, v: 0.62 },
      { k: "w1", n: "Жин: налуу", min: 0, max: 10, step: 0.5, v: 3 }, { k: "w2", n: "Жин: ургамалжилт (1 − NDVI)", min: 0, max: 10, step: 0.5, v: 3 }, { k: "w3", n: "Жин: голын ойр", min: 0, max: 10, step: 0.5, v: 2 }, { k: "w4", n: "Жин: газар ашиглалт", min: 0, max: 10, step: 0.5, v: 2 },
      { k: "cv", n: "График", opts: [["ndvi", "NDVI гистограм"], ["lc", "Ангиллын талбай"], ["risk", "Эрсдэлийн ангиуд"]], v: "ndvi" },
    ],
    actions: [{ k: "ws", n: "Сав газар тодорхойлох", pri: true, icon: "play" }, { k: "snap", n: "Гарцыг гол руу наах", icon: "target" }, { k: "acc", n: "Ангилал үнэлэх (OA, κ)", icon: "check" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ DEM", icon: "shuffle" }],
    chart: { x: "NDVI", y: "Нүд", type: "line", series: [{ n: "NDVI" }] },
    cols: ["Гарц (i, j)", "Талбай, км²", "Голын урт, км", "Дундаж налуу, %", "Дундаж NDVI", "Ой, %", "Доройтсон + суурьшил, %", "OA, %", "κ", "Өндөр+маш өндөр эрсдэл, %"],
    view: { pos: [0.2, 8.6, 8.6], target: [0.2, 0.4, -0.2] },
    reset() { seed = newSeed(); rebuild(); X.result(null); },
    onParam(k) {
      if (k === "ly") { dirty = true; return; } if (k === "cv") { setChart(); return; }
      if (k === "oi" || k === "oj") { setOut(clamp(num(P.oj, 0, NZ - 1, 0) | 0, 0, NZ - 1) * NX + clamp(num(P.oi, 0, NX - 1, 0) | 0, 0, NX - 1), false); setChart(); return; }
      recompute(); if (k === "tw" || k === "tb" || k === "tf") X.step(2); if (k[0] === "w") X.step(4);
    },
    onAction(k) {
      const o = opt();
      if (k === "snap") { if (out < 0) return; setOut(out, true); X.note(`Гарц хамгийн их хуримтлалтай нүдэнд (${grp(ACC[out])} нүд = ${nf(ACC[out] * CELL * CELL / 1e6, 2)} км²) шилжлээ`); }
      else if (k === "ws") { if (out < 0) { X.note("Эхлээд гарц сонго"); return; } const d = delineate(out); WS = d; WS.rank = new Int32Array(N).fill(1e9); d.order.forEach((c, i) => (WS.rank[c] = i)); grow = 0; X.setParam("ly", "ws"); X.act("ws", { n: "Тодорхойлж байна…", on: true }); }
      else if (k === "acc") { if (!WS) { X.note("Эхлээд сав газар тодорхойл"); return; } conf = stats(o); dirtyS = true; X.step(3);
        const pa = LC.map((_, i) => { let rs = 0; for (let q = 0; q < 5; q++) rs += conf.cm[i][q]; return rs ? conf.cm[i][i] / rs : NaN; }), ua = LC.map((_, i) => { let cs = 0; for (let q = 0; q < 5; q++) cs += conf.cm[q][i]; return cs ? conf.cm[i][i] / cs : NaN; });
        X.result(`<b>Ангиллын нарийвчлал (${conf.n} нүд):</b> OA = ${nf(conf.oa * 100, 1)} %, κ = ${nf(conf.kap, 3)} (${conf.kap > 0.8 ? "маш сайн" : conf.kap > 0.6 ? "сайн" : conf.kap > 0.4 ? "дунд" : "муу"}). Үйлдвэрлэгчийн / хэрэглэгчийн нарийвчлал: ${LC.map((l, i) => `${l[0].split(" ")[0]} ${Number.isFinite(pa[i]) ? nf(pa[i] * 100, 0) : "—"}/${Number.isFinite(ua[i]) ? nf(ua[i] * 100, 0) : "—"} %`).join(", ")}. NDVI ганцаараа доройтсон бэлчээр ба суурьшлыг сайн ялгадаггүй — нэмэлт суваг (SWIR, NDBI) хэрэгтэй.`); }
      else if (k === "rec") { if (!WS) { X.note("Эхлээд сав газар тодорхойл"); return; } const s = stats(o); X.row([`(${out % NX}, ${(out / NX) | 0})`, r2(s.A, 2), r2(s.Ls, 2), r2(s.sl, 1), r2(s.nd, 3), r2(s.lc[1] / s.n * 100, 1), r2((s.lc[3] + s.lc[4]) / s.n * 100, 1), r2(s.oa * 100, 1), r2(s.kap, 3), r2((s.rk[3] + s.rk[4]) / s.n * 100, 1)]);
        const w = risk(o); X.result(`<b>Сав газар ${nf(s.A, 2)} км²:</b> өндөр ба маш өндөр эрсдэлтэй ${nf((s.rk[3] + s.rk[4]) / s.n * 100, 1)} % (жин: налуу ${nf(w[0], 2)}, ургамал ${nf(w[1], 2)}, голын ойр ${nf(w[2], 2)}, газар ашиглалт ${nf(w[3], 2)}). Жинг өөрчлөхөд үр дүн хэр мэдрэг байгааг (sensitivity) шалгаж, хээрийн ажиглалтаар баталгаажуулна.`); X.step(5); }
      else if (k === "new") { seed = newSeed(); rebuild(); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!E) return;
      if (grow >= 0 && WS) { grow += dt * Math.max(60, WS.order.length / 2.2); dirty = true; if (grow >= WS.order.length) { grow = -1; X.act("ws", { n: "Сав газар тодорхойлох", on: false }); const s = stats(opt()); dirtyS = true; setChart(); X.step(1);
          X.result(`<b>Сав газар:</b> ${grp(s.n)} нүд = ${nf(s.A, 2)} км², голын сүлжээ ≈ ${nf(s.Ls, 1)} км (босго ${opt().thr} нүд), дундаж налуу ${nf(s.sl, 1)} %, дундаж NDVI ${nf(s.nd, 3)}.`); } }
      if (dirty && g6(dt)) { dirty = false; paint(); }
      if (dirtyS && g8(dt)) drawScr();
    },
    read() { if (!E) return []; const c = out; return [["Гарц", c < 0 ? "—" : `(${c % NX}, ${(c / NX) | 0})`], ["Өндөр", c < 0 ? "—" : nf(E[c], 0), "м"], ["Хуримтлал", c < 0 ? "—" : grp(ACC[c]), "нүд"], ["Сав газар", WS ? nf(WS.order.length * CELL * CELL / 1e6, 2) : "—", "км²"], ["NDVI (гарц)", c < 0 ? "—" : nf(ND[c], 3)], ["Эрсдэл (гарц)", c < 0 ? "—" : nf(RK[c], 2)]]; },
    busy: () => grow >= 0,
    snap: () => ({ seed, out, ws: !!WS }),
    load(s) { if (!s) return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed || !E) { seed = ns; rebuild(); } else recompute(); const o2 = num(s.out, -1, N - 1, -1) | 0; if (o2 >= 0 && o2 !== out) setOut(o2, false);
      if (s.ws && !WS && out >= 0) { WS = delineate(out); WS.rank = new Int32Array(N); } else if (!s.ws && WS) WS = null; dirty = dirtyS = true; },
    dispose() { ptr.off(); },
  };
};

/* ======================= noise — хотын дуу чимээ: RLS-90, A-жин, Маэкава, Lden, зураглал, өртөлт ======================= */
M.noise = (X) => {
  const P = X.p;
  const OCT = [63, 125, 250, 500, 1000, 2000, 4000, 8000], AW = [-26.2, -16.1, -8.6, -3.2, 0, 1.2, 1.0, -1.1], ALF = [0.0001, 0.0004, 0.001, 0.0019, 0.0037, 0.0097, 0.0328, 0.117]; // агаарын шингээлт, дБ/м (ISO 9613-1, 10 °C, 70 %)
  const nrm = (a) => { const s = dbs(a); return a.map((v) => v - s); }, SR = nrm([-24, -16, -11, -7, -4, -6, -11, -18]), SPT = nrm([-16, -9, -6, -5, -6, -9, -14, -20]); // A-жинлэсэн харьцангуй спектр: зам, компрессор
  const PROF = [0.8, 0.5, 0.4, 0.4, 0.6, 1.5, 3.5, 6.4, 7.0, 6.0, 5.5, 5.5, 5.6, 5.6, 5.8, 6.2, 6.8, 7.2, 6.5, 5.0, 3.8, 3.0, 2.2, 1.4], PS = PROF.reduce((a, b) => a + b, 0);
  const SF = { std: [0, "Энгийн асфальт"], old: [2, "Элэгдсэн, нүхтэй асфальт"], low: [-3, "Дуу шингээгч асфальт"] };
  const ZS = 7, ZB = -1.5, BX = 50, PX = -30, PZ = -6; // зам (төв z = 7 м), хаалт z = −1.5 м (x ±50 м), компрессор
  const BLD = [[-52, -21, 30, 12, 27, 270], [-8, -22, 36, 12, 27, 330], [36, -19, 24, 12, 48, 480], [-45, 25, 34, 10, 15, 150], [5, 25, 30, 10, 15, 120], [45, 24, 26, 10, 27, 225]]; // [x, z, w, d, h м, оршин суугч]
  const NPAL = ["#b9ddaa", "#46a64d", "#fffd96", "#ffc87a", "#ff8a3d", "#ff3b2b", "#c8102e", "#a0306a", "#4b4bd8", "#1a1a8c"];
  const NX = 80, NZ = 36, W = 15.2, D = 6.6;
  let seed = 1, R = null, slm = null, mt = -1, dirtyM = true, dirtyS = true;
  const g5 = gate(5), g8 = gate(8), ptr = ptrTrack(X);
  const opt = () => ({ aadt: num(P.aadt, 1000, 150000, 40000), p: num(P.p, 0, 40, 8), v: num(P.v, 20, 100, 50), sf: oneOf(P.sf, Object.keys(SF), "std"), Lw: num(P.Lw, 60, 130, 100), pt: !!P.pt, hb: num(P.hb, 0, 10, 0), rx: num(P.rx, -76, 76, 0), rz: num(P.rz, -33, 33, -14), hr: num(P.hr, 1, 30, 4), hour: num(P.hour, 0, 23, 8) | 0 });
  // RLS-90: L_m,E (25 м, дБ(A)) = 37.3 + 10lg[M(1 + 0.082p)] + D_v + D_StrO
  function LmE(o, h) { const M = o.aadt * PROF[h] / PS, p = Math.min(60, o.p * (h < 6 || h >= 22 ? 1.6 : 1)); if (M <= 0) return -99; const v = o.v, Lp = 27.7 + 10 * Math.log10(1 + Math.pow(0.02 * v, 3)), Ll = 23.1 + 12.5 * Math.log10(Math.min(v, 80)), Dd = Ll - Lp;
    return 37.3 + 10 * Math.log10(M * (1 + 0.082 * p)) + Lp - 37.3 + 10 * Math.log10((100 + (Math.pow(10, 0.1 * Dd) - 1) * p) / (100 + 8.23 * p)) + SF[o.sf][0]; }
  const inB = (x, z) => BLD.some((b) => Math.abs(x - b[0]) < b[2] / 2 && Math.abs(z - b[1]) < b[3] / 2);
  // Маэкава: N = 2δf/c, ΔL = 10lg(3 + 20N) ≤ 20 дБ (2D огтлол, урт хаалт)
  function barr(o, x, z, hr, f) { if (o.hb <= 0 || z >= ZB || Math.abs(x) > BX) return 0; const hs = 0.5, yl = hs + (hr - hs) * (ZS - ZB) / (ZS - z); if (o.hb <= yl) return 0;
    const A = Math.hypot(ZS - ZB, o.hb - hs), B = Math.hypot(ZB - z, hr - o.hb), d = Math.hypot(ZS - z, hr - hs), N = 2 * (A + B - d) * f / 340; return Math.min(20, 10 * Math.log10(3 + 20 * N)); }
  // A-жинлэсэн нийлбэр сулрал (дБ): зам — шугаман (3 дБ / хоёр дахин), цэг — 20lg r + 8 (хагас бөмбөрцөг)
  function att(o, x, z, hr, band) {
    const s = Math.max(2, Math.abs(z - ZS)), hm = (0.5 + hr) / 2, gR = -Math.min(0, -4.8 + hm / s * (34 + 600 / s)), shR = BLD.some((b) => Math.abs(x - b[0]) < b[2] / 2 && (z - ZS) * (b[1] - ZS) > 0 && Math.abs(b[1] - ZS) + b[3] / 2 <= Math.abs(z - ZS)) ? 15 : 0;
    const r = Math.hypot(x - PX, z - PZ, hr - 1), gP = -Math.min(0, -4.8 + hm / Math.max(r, 2) * (34 + 600 / Math.max(r, 2)));
    let er = 0, ep = 0; const bR = [], bP = []; for (let k = 0; k < 8; k++) { const ib = barr(o, x, z, hr, OCT[k]), aR = 10 * Math.log10(s / 25) + ALF[k] * s + gR + ib + shR, aP = 20 * Math.log10(Math.max(r, 1)) + 8 + ALF[k] * r + gP; bR.push(SR[k] - aR); bP.push(SPT[k] - aP); er += Math.pow(10, (SR[k] - aR) / 10); ep += Math.pow(10, (SPT[k] - aP) / 10); }
    return band ? { bR, bP } : { aR: -10 * Math.log10(er), aP: -10 * Math.log10(ep) };
  }
  const em = (a) => 10 * Math.log10(a.reduce((s, v) => s + Math.pow(10, v / 10), 0) / a.length);
  function periods(o) { const H = [...Array(24).keys()], Lr = H.map((h) => LmE(o, h)), Lp = H.map((h) => (o.pt && h >= 7 && h < 19 ? o.Lw : -99)), pick2 = (a, f) => em(H.filter(f).map((h) => a[h]));
    return { Lr, Lp, d: [pick2(Lr, (h) => h >= 7 && h < 19), pick2(Lp, (h) => h >= 7 && h < 19)], e: [pick2(Lr, (h) => h >= 19 && h < 23), pick2(Lp, (h) => h >= 19 && h < 23)], n: [pick2(Lr, (h) => h >= 23 || h < 7), pick2(Lp, (h) => h >= 23 || h < 7)] }; }
  const lden = (d, e, n) => 10 * Math.log10((12 * Math.pow(10, d / 10) + 4 * Math.pow(10, (e + 5) / 10) + 8 * Math.pow(10, (n + 10) / 10)) / 24);
  function at(o, pr, x, z, hr) { const a = att(o, x, z, hr), L = (q) => dbs([q[0] - a.aR, q[1] - a.aP]), d = L(pr.d), e = L(pr.e), n = L(pr.n); return { a, d, e, n, den: lden(d, e, n), now: dbs([pr.Lr[o.hour] - a.aR, pr.Lp[o.hour] - a.aP]) }; }
  function run(o) {
    const pr = periods(o), map = new Float32Array(NX * NZ * 3); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = (i / (NX - 1) - 0.5) * W * 10, z = (j / (NZ - 1) - 0.5) * D * 10, k = (j * NX + i) * 3; if (inB(x, z)) { map[k] = NaN; continue; } const q = at(o, pr, x, z, 4); map[k] = q.den; map[k + 1] = q.n; map[k + 2] = q.now; }
    // фасадын өртөлт: замд харсан фасад (4 м өндөрт)
    const band = [0, 0, 0, 0, 0, 0], fac = BLD.map((b) => { const zf = b[1] + (b[1] < ZS ? 1 : -1) * (b[3] / 2 + 0.5); let mx = -99, mn = -99; for (let u = -0.45; u <= 0.45; u += 0.15) { const q = at(o, pr, b[0] + u * b[2], zf, 4); mx = Math.max(mx, q.den); mn = Math.max(mn, q.n); } band[clamp(Math.floor((mx - 50) / 5), 0, 5)] += b[5]; return { den: mx, n: mn, pop: b[5] }; });
    const rc = at(o, pr, o.rx, o.rz, o.hr), r0 = at(Object.assign({}, o, { hb: 0 }), pr, o.rx, o.rz, o.hr);
    return { o, pr, map, fac, band, rc, IL: r0.den - rc.den, popW: fac.reduce((a, f) => a + (f.den > 53 ? f.pop : 0), 0), popN: fac.reduce((a, f) => a + (f.n > 45 ? f.pop : 0), 0) };
  }

  /* ---- 3D: гудамж, байшингууд, хаалт, SLM ---- */
  const gnd = field(X, NX, NZ, W, D, { y: 0.02, r: 1 }), npal = pal(X, NPAL, 60), cGray = X.col("#9ca3af"), cT = new T.Color(); gnd.setH(() => 0);
  mesh(X, mergeG([boxG(W, 0.02, 1.4, 0, 0.02, 0.7)]), own(X, "#374151", { r: 0.8 })); const mk = []; for (let x = -7.4; x < 7.5; x += 0.6) mk.push(boxG(0.3, 0.005, 0.03, x, 0.04, 0.35), boxG(0.3, 0.005, 0.03, x, 0.04, 1.05)); mk.push(boxG(W, 0.006, 0.04, 0, 0.04, 0.7)); mesh(X, mergeG(mk), own(X, "#f8fafc"));
  const bM = own(X, "#e2e8f0", { r: 0.7 }); mesh(X, mergeG(BLD.map((b) => boxG(b[2] / 10, b[4] / 10, b[3] / 10, b[0] / 10, 0.02, b[1] / 10))), bM);
  const win = []; BLD.forEach((b) => { const fz = b[1] / 10 + (b[1] < ZS ? 1 : -1) * (b[3] / 20 + 0.002); for (let f = 1; f < b[4] / 3; f++) for (let u = -0.42; u <= 0.42; u += 0.12) win.push(boxG(0.06, 0.12, 0.004, (b[0] + u * b[2]) / 10, 0.02 + f * 0.3 - 0.2, fz)); }); mesh(X, mergeG(win), own(X, "#1e3a5f", { r: 0.2, m: 0.3 }));
  const bar = X.box(2 * BX / 10, 1, 0.04, "#7dd3fc", { op: 0.45, r: 0.1 }); X.add(bar, 0, 0.02, ZB / 10);
  const comp = X.box(0.35, 0.22, 0.2, "#f59e0b", { m: 0.3 }); X.add(comp, PX / 10, 0.02, PZ / 10); X.label("Компрессор", [PX / 10, 0.5, PZ / 10]);
  const NV = 48, cars = imesh(X, new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), own(X, "#ffffff", { r: 0.4, m: 0.3 }), NV), vx = new Float32Array(NV), vr = rng(8), CC = ["#dc2626", "#2563eb", "#f8fafc", "#111827", "#64748b"];
  for (let i = 0; i < NV; i++) { vx[i] = (vr() - 0.5) * W; cars.setColorAt(i, X.col(i % 7 === 0 ? "#f97316" : CC[i % 5])); } if (cars.instanceColor) cars.instanceColor.needsUpdate = true;
  const tri = new T.Group(); const legM = own(X, "#111827"); for (let k = 0; k < 3; k++) { const l = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 1, 6).translate(0, 0.5, 0), legM); l.name = "leg"; l.rotation.set(0.25 * Math.cos(k * 2.1), 0, 0.25 * Math.sin(k * 2.1)); tri.add(l); }
  const head = new T.Mesh(boxG(0.08, 0.18, 0.05), own(X, "#facc15", { m: 0.2 })); tri.add(head); const mic = new T.Mesh(new T.SphereGeometry(0.035, 10, 8), own(X, "#e5e7eb")); tri.add(mic); X.add(tri, 0, 0.02, -1.4); X.label("SLM (IEC 61672 анги 1)", mic);
  const { g: sg, scr } = stand(X, 4.4, 1.7, 3.2, { px: 1024 }); X.add(sg, 2.2, 0, -3.25);
  X.tag(gnd.mesh, "Дуу чимээний зураг — дарж хэмжих цэг сонгоно", () => { const h = ptr.hit(gnd.mesh); if (!h) return; X.setParam("rx", Math.round(clamp(h.point.x * 10, -76, 76))); X.setParam("rz", Math.round(clamp(h.point.z * 10, -33, 33))); refresh(); });
  function placeTri() { const o = R.o, hy = Math.max(0.15, o.hr / 10); tri.position.set(o.rx / 10, 0.02, o.rz / 10); tri.children.forEach((c) => { if (c.name === "leg") c.scale.y = hy; }); head.position.y = hy; mic.position.y = hy + 0.22; bar.scale.y = Math.max(0.001, o.hb / 10); bar.visible = o.hb > 0; comp.visible = o.pt; }
  function paintM() { const k = P.mp === "n" ? 1 : P.mp === "now" ? 2 : 0; gnd.paint((i, j) => { const v = R.map[(j * NX + i) * 3 + k]; return Number.isFinite(v) ? cT.copy(npal(clamp((v - 35) / 50, 0, 1))) : cT.copy(cGray); }); }
  function drawScr() {
    dirtyS = false; const o = R.o, rc = R.rc, s = slm;
    scr.set((c, W2, H) => {
      txt(c, `Дуу чимээ хэмжигч · ${String(o.hour).padStart(2, "0")}:00`, 22, 26, { f: FT(22), c: "#7dd3fc" });
      txt(c, "LAeq", 22, 82, { f: FT(22, 600), c: "#94a3b8" }); txt(c, nf(s && mt < 0 ? s.Leq : rc.now, 1), 120, 86, { f: FT(56), c: "#f8fafc" }); txt(c, "дБ(A)", 300, 92, { f: FT(20, 600), c: "#94a3b8" });
      const L = s && mt < 0 ? [["LAFmax", s.max], ["L10", s.L10], ["L90", s.L90]] : [["Lday", rc.d], ["Leve", rc.e], ["Lnight", rc.n]]; L.forEach(([a, b], i) => txt(c, `${a} ${nf(b, 1)}`, 22 + i * 150, 140, { f: FT(20, 600), c: "#e2e8f0" }));
      txt(c, `Lden ${nf(rc.den, 1)} дБ · Lnight ${nf(rc.n, 1)} дБ`, 22, 180, { f: FT(22), c: rc.den > 53 ? "#fca5a5" : "#86efac" }); txt(c, `WHO 2018: Lden ≤ 53, Lnight ≤ 45 · хаалтын IL ${nf(R.IL, 1)} дБ`, 22, 214, { f: FT(18, 600), c: "#cbd5e1", mw: 480 });
      const b = att(o, o.rx, o.rz, o.hr, true), x0 = 540, bw = (W2 - x0 - 20) / 8; for (let k = 0; k < 8; k++) { const v = dbs([R.pr.Lr[o.hour] + b.bR[k], R.pr.Lp[o.hour] + b.bP[k]]), hh = clamp((v - 10) / 70, 0, 1) * (H - 90); c.fillStyle = "#38bdf8"; c.fillRect(x0 + k * bw + 4, H - 40 - hh, bw - 8, hh);
        txt(c, OCT[k] >= 1000 ? OCT[k] / 1000 + "k" : String(OCT[k]), x0 + k * bw + bw / 2, H - 22, { f: FT(16, 600), c: "#94a3b8", a: "center" }); } txt(c, "Октав, дБ(A)", x0, 26, { f: FT(18, 600), c: "#94a3b8" });
    });
  }
  function setChart() {
    const o = R.o, cv = P.cv; X.bars(null);
    if (cv === "day") { X.chartCfg({ x: "Цаг", y: "LAeq,1h, дБ(A)", type: "line", series: [{ n: "Хэмжих цэг", c: "#dc2626" }, { n: "Замын L_m,E (25 м)", c: "#94a3b8" }], xr: [0, 23], yr: null, lines: [{ y: r2(R.rc.den, 1), n: "Lden", c: "#7c3aed" }, { y: 53, n: "WHO Lden 53", c: "#16a34a" }] });
      X.plotSet(0, R.pr.Lr.map((v, h) => [h, r2(dbs([v - R.rc.a.aR, R.pr.Lp[h] - R.rc.a.aP]), 2)])); X.plotSet(1, R.pr.Lr.map((v, h) => [h, r2(v, 2)])); }
    else if (cv === "dist") { X.chartCfg({ x: "Зай, м", y: "Түвшин, дБ(A)", type: "line", series: [{ n: "Шугаман (зам): −3 дБ / 2×", c: "#2563eb" }, { n: "Цэгэн (компрессор): −6 дБ / 2×", c: "#f59e0b" }], xr: [5, 160], yr: null, lines: [] });
      const Lr = R.pr.Lr[o.hour], a = [], b = []; for (let d = 5; d <= 160; d += 5) { a.push([d, r2(Lr - 10 * Math.log10(d / 25), 2)]); b.push([d, r2(o.Lw - 20 * Math.log10(d) - 8, 2)]); } X.plotSet(0, a); X.plotSet(1, b); }
    else if (cv === "slm") { X.chartCfg({ x: "Хугацаа, с", y: "LAF, дБ(A)", type: "line", series: [{ n: "LAF (1 с)", c: "#0f766e" }], xr: [0, 900], yr: null, lines: slm ? [{ y: r2(slm.Leq, 1), n: "LAeq", c: "#dc2626" }, { y: r2(slm.L10, 1), n: "L10", c: "#f59e0b" }, { y: r2(slm.L90, 1), n: "L90", c: "#16a34a" }] : [] });
      if (slm) { const n = mt < 0 ? 900 : Math.floor(mt), pts = []; for (let t = 0; t < n; t += 3) pts.push([t, r2(slm.ts[t], 1)]); X.plotSet(0, pts); } }
    else { X.chartCfg({ x: "Фасадын Lden, дБ", y: "Оршин суугч, хүн", type: "line", series: [{ n: "" }], lines: [], xr: null, yr: null }); X.bars(["50–54", "55–59", "60–64", "65–69", "70–74", "≥ 75"].map((n, i) => [n, R.band[i], NPAL[clamp(i + 3, 0, 9)]])); }
  }
  function refresh() { R = run(opt()); placeTri(); dirtyM = dirtyS = true; setChart(); }
  // 15 минутын SLM бичлэг: машин бүрийн өнгөрөлт L(t) = L_pk − 10lg(1 + (v·Δt/d)²), энергийг загварын LAeq-д тааруулна
  function record() {
    const o = R.o, r = rng((seed + o.hour * 977 + Math.round(o.rx * 31 + o.rz * 7)) >>> 0), M = o.aadt * PROF[o.hour] / PS / 4, d = Math.max(3, Math.abs(o.rz - ZS)), vm = o.v / 3.6, ts = new Float32Array(900), e = new Float64Array(900);
    const bgL = dbs([R.pr.Lp[o.hour] - R.rc.a.aP, 42]); for (let t = 0; t < 900; t++) e[t] = Math.pow(10, (bgL + 0.5 * r.g()) / 10);
    // өнгөрөх үеийн оргил: суудлын 73, ачааны 82 дБ(A) 7.5 м-т (сургалтын утга)
    const nv = Math.min(4000, Math.round(M)); for (let k = 0; k < nv; k++) { const t0 = r() * 900, hv = r() < o.p / 100, pk = (hv ? 82 : 73) - 15 * Math.log10(d / 7.5); for (let t = Math.max(0, Math.floor(t0 - 40)); t < Math.min(900, t0 + 40); t++) e[t] += Math.pow(10, (pk - 10 * Math.log10(1 + Math.pow(vm * (t - t0) / d, 2))) / 10); }
    let s = 0; for (let t = 0; t < 900; t++) s += e[t]; const sh = R.rc.now + r.g() * 0.4 - 10 * Math.log10(s / 900); for (let t = 0; t < 900; t++) ts[t] = 10 * Math.log10(e[t]) + sh;
    const so = Array.from(ts).sort((a, b) => b - a); return { ts, Leq: R.rc.now, max: so[0], L10: so[89], L90: so[809] };
  }

  return {
    title: "Хотын дуу чимээ: замын шугаман ба цэгэн эх үүсвэр, A-жинлэлт, Маэкавагийн хаалт, Lden-ийн зураглал",
    goal: "Улаанбаатарын гол гудамжны дагуух орон сууцны хороололд <b>замын урсгалын</b> (RLS-90) ба <b>цэгэн</b> (компрессор) эх үүсвэрийн дуу чимээг октавын зурвасаар <b>A-жинлэж</b>, зайн сулрал (3 ба 6 дБ), газрын нөлөө, агаарын шингээлт, барилгын халхлалт ба <b>Маэкавагийн</b> хаалтын үр ашгийг тооцох; SLM-ээр 15 минутын LAeq, L10, L90 хэмжиж, 24 цагийн профайлаас <b>Lden, Lnight</b> гаргаж, дуу чимээний зураглал ба фасадын <b>хүн амын өртөлтийг</b> WHO 2018-ын удирдамжтай жишиж хаалтын өндрийг сонгох.",
    kit: ["Дуу чимээ хэмжигч IEC 61672-1 анги 1, октав шүүлтүүр (IEC 61260), калибратор 94 дБ / 1 кГц", "Салхины хаалт, гурван хөл (1.5–4 м)", "Замын урсгалын тоолуур (AADT, хүнд тээврийн %), хурд хэмжигч", "Тунгалаг дуу хаалт (акрил, 0–6 м)", "Хотын 3D загвар (барилга, оршин суугч)"],
    theory: "<p><b>RLS-90:</b> L<sub>m</sub>(25 м) = 37.3 + 10lg[M(1 + 0.082p)], D<sub>v</sub> = L<sub>Pkw</sub> − 37.3 + 10lg[(100 + (10<sup>0.1D</sup> − 1)p)/(100 + 8.23p)], L<sub>Pkw</sub> = 27.7 + 10lg[1 + (0.02v)³], L<sub>Lkw</sub> = 23.1 + 12.5lg v (хялбаршуулсан). <b>Сулрал:</b> шугаман эх үүсвэр L = L<sub>25</sub> − 10lg(s/25) (−3 дБ / хоёр дахин), цэгэн L<sub>p</sub> = L<sub>W</sub> − 20lg r − 8 (−6 дБ); агаарын шингээлт αr (ISO 9613-1), газар D<sub>BM</sub> = −4.8 + (h<sub>m</sub>/s)(34 + 600/s) ≤ 0; барилгын ард халхлалт 15 дБ (<i>сургалтын утга</i>).</p>" +
      "<p><b>дБ нэмэх:</b> L = 10lg Σ10<sup>L<sub>i</sub>/10</sup>; <b>A-жин</b> 63 Гц … 8 кГц: −26.2, −16.1, −8.6, −3.2, 0, +1.2, +1.0, −1.1 дБ. <b>Маэкава:</b> N = 2δ/λ, δ = A + B − d, ΔL = 10lg(3 + 20N) ≤ 20 дБ (октав бүрд).</p>" +
      "<p><b>Leq</b> = 10lg[(1/T)∫10<sup>L(t)/10</sup>dt]; <b>Lden</b> = 10lg{[12·10<sup>L<sub>d</sub>/10</sup> + 4·10<sup>(L<sub>e</sub>+5)/10</sup> + 8·10<sup>(L<sub>n</sub>+10)/10</sup>]/24} (07–19, 19–23, 23–07 цаг; ISO 1996-1, END 2002/49/EC). <b>WHO 2018</b> (замын тээвэр): Lden 53 дБ, Lnight 45 дБ. Зураглалыг 4 м өндөрт тооцно.</p>",
    safety: "Замын хажууд хэмжилт хийхдээ гэрэл цацруулагч хантааз, хашлагын ард зогсоно; гурван хөлийг салхинд унахаас бэхэлнэ. Хэмжилтийн өмнө ба дараа калибратороор шалгаж зөрүү ≤ 0.5 дБ байх; салхи &gt; 5 м/с, бороотой үед хэмжихгүй. 85 дБ(A)-аас их орчинд удаан ажиллахдаа чихэвч хэрэглэнэ.",
    steps: ["Замын урсгал, хурд, хүнд тээврийн хувийг тохируулна", "Хэмжих цэгт SLM-ээр 15 минутын LAeq, L10, L90 хэмжинэ", "Зайн сулрал (3 ба 6 дБ) ба A-жинлэсэн октавын спектрийг шинжилнэ", "24 цагийн профайлаас Lden, Lnight тооцно", "Маэкавагийн хаалтын өндрийг сонгож IL-ийг тооцно", "Зураглал ба фасадын өртөлтийг WHO 2018-тай жишинэ"],
    params: [
      { k: "aadt", n: "Хоногийн дундаж урсгал AADT", u: "тээвэр/хон", min: 5000, max: 80000, step: 1000, v: 40000 },
      { k: "p", n: "Хүнд тээврийн хувь p", u: "%", min: 2, max: 25, step: 1, v: 8 }, { k: "v", n: "Хурд v", u: "км/ц", min: 30, max: 80, step: 5, v: 50 },
      { k: "sf", n: "Замын хучилт", opts: Object.keys(SF).map((k) => [k, SF[k][1]]), v: "std" },
      { k: "pt", n: "Компрессор ажиллах (07–19)", bool: true, v: true }, { k: "Lw", n: "Компрессорын L_W", u: "дБ(A)", min: 85, max: 115, step: 1, v: 102 },
      { k: "hb", n: "Дуу хаалтын өндөр", u: "м", min: 0, max: 6, step: 0.5, v: 0 },
      { k: "rx", n: "Хэмжих цэг x", u: "м", min: -70, max: 70, step: 1, v: 0 }, { k: "rz", n: "Хэмжих цэг z (хойд −)", u: "м", min: -30, max: 30, step: 1, v: -14 }, { k: "hr", n: "Микрофоны өндөр", u: "м", min: 1.5, max: 20, step: 0.5, v: 4 },
      { k: "hour", n: "Цаг", u: "ц", min: 0, max: 23, step: 1, v: 8 },
      { k: "mp", n: "Зураглал", opts: [["den", "Lden"], ["n", "Lnight"], ["now", "LAeq (сонгосон цаг)"]], v: "den" },
      { k: "cv", n: "График", opts: [["slm", "SLM бичлэг (15 мин)"], ["day", "24 цагийн профайл"], ["dist", "Зайн сулрал 3/6 дБ"], ["exp", "Хүн амын өртөлт"]], v: "day" },
    ],
    actions: [{ k: "meas", n: "15 минут хэмжих", pri: true, icon: "play" }, { k: "lden", n: "Lden тооцож бүртгэх", icon: "rec" }, { k: "bar", n: "Хаалтын өндөр сонгох", icon: "zap" }, { k: "exp", n: "Хүн амын өртөлт", icon: "users" }],
    chart: { x: "Цаг", y: "дБ(A)", type: "line", series: [{ n: "LAeq" }, { n: "L_m,E" }] },
    cols: ["Хэмжилт / тооцоо", "Цэг (x, z, h), м", "Цаг / үе", "LAeq / Lden", "L10 / Lday", "L90 / Leve", "LAFmax / Lnight", "Хаалтын IL, дБ", "WHO 2018"],
    view: { pos: [0.4, 7.4, 9.4], target: [0.2, 0.4, -0.4] },
    reset() { seed = newSeed(); slm = null; mt = -1; refresh(); X.result(null); },
    onParam(k) { if (k === "cv") { setChart(); return; } if (k === "mp") { dirtyM = true; return; } if (k !== "hour") slm = null; refresh(); if (["aadt", "p", "v", "sf"].includes(k)) X.step(0); if (k === "hb") X.step(4); },
    onAction(k) {
      const o = R.o, pos = `(${o.rx}, ${o.rz}, ${o.hr})`;
      if (k === "meas") { if (mt >= 0) return; slm = record(); mt = 0; X.setParam("cv", "slm"); setChart(); X.act("meas", { n: "Хэмжиж байна…", on: true }); }
      else if (k === "lden") { const r = R.rc; X.row(["Lden (24 ц)", pos, "07–19 / 19–23 / 23–07", r2(r.den, 1), r2(r.d, 1), r2(r.e, 1), r2(r.n, 1), r2(R.IL, 1), r.den <= 53 && r.n <= 45 ? "хангана" : "хэтэрсэн"]); X.step(3);
        X.result(`<b>Lden = ${nf(r.den, 1)} дБ</b> (Lday ${nf(r.d, 1)}, Leve ${nf(r.e, 1)} + 5, Lnight ${nf(r.n, 1)} + 10). WHO 2018: Lden ≤ 53 → ${r.den <= 53 ? "хангана" : `<b>${nf(r.den - 53, 1)} дБ хэтэрсэн</b>`}; Lnight ≤ 45 → ${r.n <= 45 ? "хангана" : `${nf(r.n - 45, 1)} дБ хэтэрсэн`}. ${R.IL > 0 ? `Хаалт ${nf(R.IL, 1)} дБ бууруулсан.` : ""}`); }
      else if (k === "bar") { const pr = R.pr, out = []; let best = -1; for (let h = 0; h <= 6; h += 0.5) { const q = at(Object.assign({}, o, { hb: h }), pr, o.rx, o.rz, o.hr); out.push([h, q.den]); if (best < 0 && q.den <= 60) best = h; }
        X.result(`<b>Хаалтын өндөр ба Lden (${pos}):</b> ${out.filter((_, i) => i % 2 === 0).map(([h, v]) => `${h} м — ${nf(v, 1)}`).join("; ")} дБ. ${best >= 0 ? `Фасадын Lden ≤ 60 дБ (сургалтын зорилт) болгох хамгийн бага өндөр ≈ <b>${best} м</b>.` : "6 м хаалтаар ч Lden 60 дБ-ээс доош орохгүй — эх үүсвэрт (хучилт, хурд) арга хэмжээ шаардлагатай."} Маэкавагийн N нь өндөр давтамжид их тул хаалт 2–4 кГц-ийг хамгийн их бууруулна.`); X.step(4); }
      else if (k === "exp") { X.setParam("cv", "exp"); setChart(); const tot = BLD.reduce((a, b) => a + b[5], 0); X.result(`<b>Хүн амын өртөлт (${tot} оршин суугч, замд харсан фасад, 4 м):</b> Lden &gt; 53 дБ — ${R.popW} хүн (${nf(R.popW / tot * 100, 0)} %), Lnight &gt; 45 дБ — ${R.popN} хүн. Нам талын (quiet side) фасадтай байрны төлөвлөлт ба хаалт өртөлтийг бууруулна.`); X.step(5); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!R) return; const o = R.o, M = o.aadt * PROF[o.hour] / PS, nv = clamp(Math.round(NV * M / 5000), 2, NV), sp = o.v / 50 * 1.6;
      for (let i = 0; i < NV; i++) { if (i >= nv) { hide(cars, i); continue; } const dir = i % 2 ? -1 : 1, lane = dir > 0 ? (i % 4 < 2 ? 0.17 : 0.52) : (i % 4 < 2 ? 0.88 : 1.23), hv = i % 7 === 0; vx[i] += dir * sp * dt * (hv ? 0.8 : 1); if (vx[i] > W / 2) vx[i] = -W / 2; if (vx[i] < -W / 2) vx[i] = W / 2; put(cars, i, vx[i], 0.04, lane, hv ? 0.4 : 0.22, hv ? 0.16 : 0.08, 0.1); }
      cars.instanceMatrix.needsUpdate = true;
      if (mt >= 0) { mt += dt * 300; if (g8(dt)) { setChart(); dirtyS = true; } if (mt >= 900) { mt = -1; X.act("meas", { n: "15 минут хэмжих", on: false }); setChart(); dirtyS = true; const s = slm;
          X.row(["SLM 15 мин", `(${o.rx}, ${o.rz}, ${o.hr})`, `${o.hour}:00–${o.hour}:15`, r2(s.Leq, 1), r2(s.L10, 1), r2(s.L90, 1), r2(s.max, 1), r2(R.IL, 1), s.Leq <= 55 ? "≤ 55 (өдөр)" : "өндөр"]); X.step(1);
          X.result(`<b>SLM:</b> LAeq,15мин ${nf(s.Leq, 1)} дБ(A), L10 ${nf(s.L10, 1)}, L90 ${nf(s.L90, 1)}, LAFmax ${nf(s.max, 1)}. L10 − L90 = ${nf(s.L10 - s.L90, 1)} дБ — ${s.L10 - s.L90 > 10 ? "тасалдсан урсгал (машин тус бүр ялгарна)" : "тасралтгүй урсгал"}. Ойролцоогоор L10 ≈ LAeq + 2…3 дБ.`); } }
      if (dirtyM && g5(dt)) { dirtyM = false; paintM(); }
      if (dirtyS && g8(dt)) drawScr();
    },
    read() { if (!R) return []; const r = R.rc; return [["LAeq (цаг)", nf(r.now, 1), "дБ(A)"], ["Lday / Leve / Lnight", `${nf(r.d, 1)} / ${nf(r.e, 1)} / ${nf(r.n, 1)}`, "дБ"], ["Lden", nf(r.den, 1), "дБ"], ["Замын L_m,E (25 м)", nf(R.pr.Lr[R.o.hour], 1), "дБ(A)"], ["Хаалтын IL", nf(R.IL, 1), "дБ"], ["WHO > 53 дБ", R.popW, "хүн"]]; },
    busy: () => mt >= 0,
    snap: () => ({ seed, mt: r2(mt, 1) }),
    load(s) { if (!s) return; seed = (+s.seed >>> 0) || seed; refresh(); const t = num(s.mt, -1, 900, -1); if (t >= 0 && mt < 0) { slm = record(); mt = t; } else if (t < 0 && mt >= 0) { mt = -1; } },
    dispose() { ptr.off(); },
  };
};

/* ======================= climate — SSP → Жоосын IRF → CO₂ → албадлага → хоёр хайрцаг; Монгол: цэвдэг, хуурайшил ======================= */
M.climate = (X) => {
  const P = X.p;
  // ялгарал, ГтCO₂/жил (2020…2100, 10 жилээр) ба CO₂-бус ERF 2100 (Вт/м²) — SSP-ийн ойролцоо утга (сургалтын)
  const SSP = { s119: ["SSP1-1.9", [40, 22, 10, 2, -3, -7, -10, -12, -13], 0.15, "#0891b2"], s126: ["SSP1-2.6", [40, 30, 21, 13, 7, 2, -2, -5, -8], 0.3, "#16a34a"], s245: ["SSP2-4.5", [40, 42, 43, 42, 40, 36, 30, 22, 10], 0.8, "#ca8a04"],
    s370: ["SSP3-7.0", [40, 48, 54, 60, 66, 71, 76, 80, 83], 1.6, "#ea580c"], s585: ["SSP5-8.5", [40, 52, 64, 78, 92, 104, 114, 121, 125], 1.4, "#b91c1c"] }, SK = Object.keys(SSP);
  const HY = [1850, 1900, 1950, 1970, 1990, 2000, 2010, 2020], HE = [0.6, 1.2, 2.5, 5.0, 7.5, 8.0, 10.2, 10.9].map((v) => v * 1.08); // түүхэн ялгарал, ГтC/жил
  const A = [0.2173, 0.224, 0.2824, 0.2763], TAUS = [Infinity, 394.4, 36.54, 4.304], CU = 7.3, CD = 106, GAM = 0.73, F2X = 3.71; // Joos et al. 2013; Geoffroy et al. 2013
  // Монголын хил (урт, өрг) — хялбаршуулсан
  const MNG = [[87.8, 49.2], [90, 50.4], [92, 50.8], [94.3, 50.5], [97.8, 51.9], [100, 51.7], [102, 51.3], [105, 50.4], [107, 50], [108, 49.4], [111.4, 49.3], [114, 50.2], [116.7, 49.8], [115.5, 48.1], [117.4, 47.6], [119.9, 46.7], [117.4, 46.3], [114.5, 45.4], [111.9, 45.1], [111, 44.3], [111.8, 43.6], [110, 42.6], [107, 42.3], [105, 41.6], [101, 42.5], [96.4, 42.7], [95.3, 44], [93.5, 44.9], [90.9, 45.2], [90.7, 46.6], [91, 47], [88.6, 48.2]];
  const inP = (x, y) => { let c = false; for (let i = 0, j = MNG.length - 1; i < MNG.length; j = i++) { const [xi, yi] = MNG[i], [xj, yj] = MNG[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const MX = 64, MZ = 32, L0 = 87, L1 = 120.5, B0 = 41.2, B1 = 52.3, lon = (i) => L0 + i / (MX - 1) * (L1 - L0), lat = (j) => B1 - j / (MZ - 1) * (B1 - B0);
  const gs = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2) - (((y - cy) / sy) ** 2));
  const MASK = new Uint8Array(MX * MZ), ELV = new Float32Array(MX * MZ), T0 = new Float32Array(MX * MZ), P0 = new Float32Array(MX * MZ); let nIn = 0;
  for (let j = 0; j < MZ; j++) for (let i = 0; i < MX; i++) { const k = j * MX + i, x = lon(i), y = lat(j); MASK[k] = inP(x, y) ? 1 : 0; nIn += MASK[k];
    ELV[k] = 900 + 2600 * gs(x, y, 90, 48, 3.5, 2.2) + 1400 * gs(x, y, 99.5, 47.5, 4, 1.6) + 900 * gs(x, y, 109, 48.8, 1.8, 1) + 500 * gs(x, y, 99, 50.7, 3, 1) + 300 * gs(x, y, 103, 43.5, 6, 1) - 250 * gs(x, y, 115, 47, 5, 3);
    T0[k] = 4.5 - 0.85 * (y - 43) - 0.006 * (ELV[k] - 1200); P0[k] = Math.max(35, 40 + 330 * clamp((y - 42.5) / 7, 0, 1) ** 1.3 * (1 + 0.25 * (ELV[k] - 1200) / 1000) - 60 * gs(x, y, 92, 49.5, 2, 1)); }
  let R = null, R5 = null, an = -1, dirtyV = true, dirtyS = true;
  const g5 = gate(5), g8 = gate(8);
  const opt = () => ({ s: oneOf(P.ssp, SK, "s245"), ecs: num(P.ecs, 1, 6, 3), amp: num(P.amp, 1, 3.5, 2.1), pk: num(P.pk, -5, 10, 2.5), yr: num(P.yr, 2020, 2100, 2050) | 0 });
  function emis(s, y) { if (y <= 2020) { let i = 0; while (i < HY.length - 2 && y > HY[i + 1]) i++; return lerp(HE[i], HE[i + 1], clamp((y - HY[i]) / (HY[i + 1] - HY[i]), 0, 1)); } const a = SSP[s][1], f = (y - 2020) / 10, i = Math.min(7, Math.floor(f)); return lerp(a[i], a[i + 1], f - i) / 3.664; }
  function run(o, s = o.s) {
    const n = 2101 - 1850, Y = { co2: new Float32Array(n), T: new Float32Array(n), F: new Float32Array(n), E: new Float32Array(n), cum: new Float32Array(n), pool: [0, 1, 2, 3].map(() => new Float32Array(n)) }, p = [0, 0, 0, 0], lam = F2X / o.ecs; let T = 0, Td = 0, cum = 0;
    // 2020 онд төлвийг ажиглалтаар (413 ppm, 1.2 °C) тохируулна: IRF-ийг 1850 оноос хэрэглэхэд агаарт үлдэх хувь хэт их гардаг
    let sc = 1, st = 1; const fo = (y) => (y <= 2020 ? 0.4 * (y - 1850) / 170 : lerp(0.4, SSP[s][2], (y - 2020) / 80));
    for (let y = 1850; y <= 2100; y++) { const i = y - 1850; for (let q = 0; q < 4; q++) { const e = emis(s, y + q / 4) / 4; cum += e; for (let k = 0; k < 4; k++) p[k] += A[k] * e - (k ? p[k] / TAUS[k] / 4 : 0); }
        if (y === 2020) { sc = (413 - 284) * 2.124 / (p[0] + p[1] + p[2] + p[3]); for (let k = 0; k < 4; k++) p[k] *= sc; }
        const dC = p[0] + p[1] + p[2] + p[3], C = 284 + dC / 2.124, F = 5.35 * Math.log(C / 284) + fo(y);
        for (let q = 0; q < 4; q++) { const dT = (F - lam * T - GAM * (T - Td)) / CU, dTd = GAM * (T - Td) / CD; T += dT / 4; Td += dTd / 4; }
        if (y === 2020) { st = 1.2 / T; T *= st; Td *= st; }
        Y.co2[i] = C; Y.T[i] = T; Y.F[i] = F; Y.E[i] = emis(s, y) * 3.664; Y.cum[i] = cum * 3.664; for (let k = 0; k < 4; k++) Y.pool[k][i] = p[k]; }
    for (let i = 0; i < 170; i++) { Y.co2[i] = 284 + (Y.co2[i] - 284) * sc; Y.T[i] *= st; Y.F[i] = 5.35 * Math.log(Y.co2[i] / 284) + fo(1850 + i); for (let k = 0; k < 4; k++) Y.pool[k][i] *= sc; }
    const cross = (lv) => { for (let i = 0; i < n; i++) if (Y.T[i] >= lv) return 1850 + i; return null; }, i20 = 170, i50 = 200, i00 = n - 1;
    const tcre = Y.T[i00] / (Y.cum[i00] / 1000), c15 = cross(1.5), c20 = cross(2.0);
    return { o, s, Y, c15, c20, tcre, b15: c15 ? Y.cum[c15 - 1850] - Y.cum[i20] : null, b20: c20 ? Y.cum[c20 - 1850] - Y.cum[i20] : null, T20: Y.T[i20], T50: Y.T[i50], T00: Y.T[i00], cumF: Y.cum[i00] - Y.cum[i20] };
  }
  // Монгол: MAAT = MAAT₀ + amp·(T_g − T_g,2020); цэвдэг MAAT < −1 °C; хуурайшлын индекс AI = P/PET, PET = 650 + 45·MAAT (сургалтын)
  function mng(r, y) { const dT = r.o.amp * (r.Y.T[clamp(y - 1850, 0, 250)] - r.T20), pf = 1 + r.o.pk / 100 * dT; let perm = 0, arid = 0, dry = 0; const cls = new Uint8Array(MX * MZ);
    for (let k = 0; k < MX * MZ; k++) { if (!MASK[k]) continue; const t = T0[k] + dT, ai = P0[k] * pf / Math.max(150, 650 + 45 * t); const c = ai < 0.2 ? 0 : ai < 0.5 ? 1 : ai < 0.65 ? 2 : 3; cls[k] = c + (t < -1 ? 4 : 0); if (t < -1) perm++; if (c === 0) arid++; if (c < 3) dry++; }
    return { dT, perm: perm / nIn * 100, arid: arid / nIn * 100, dry: dry / nIn * 100, cls }; }

  /* ---- 3D: дэлхийн бөмбөрцөг (DataTexture), нүүрстөрөгчийн сан, Монголын рельеф ---- */
  const GW = 128, GH = 64, gdat = new Uint8Array(GW * GH * 4), gtex = new T.DataTexture(gdat, GW, GH, T.RGBAFormat); gtex.encoding = T.sRGBEncoding; gtex.needsUpdate = true;
  const land = new Uint8Array(GW * GH), lr = vnoise(rng(42), 33); for (let v = 0; v < GH; v++) for (let u = 0; u < GW; u++) land[v * GW + u] = lr(u / GW * 20, v / GH * 10 + 3) > 0.56 && Math.abs(v - GH / 2) < 27 ? 1 : 0;
  const globe = new T.Mesh(new T.SphereGeometry(1.2, 48, 32), new T.MeshStandardMaterial({ map: gtex, roughness: 0.7 })); X.add(globe, -5.3, 1.75, -0.3); mesh(X, cylG(0.5, 0.45, -5.3, 0, -0.3, 24, 0.7), own(X, "#334155", { m: 0.5 }));
  const tp = pal(X, ["#1d4ed8", "#f8fafc", "#fde047", "#f97316", "#b91c1c", "#4c0519"], 64);
  const TK = ["Агаар мандал CO₂", "a₀ (үлдэх)", "τ = 394 ж", "τ = 36.5 ж", "τ = 4.3 ж"], tanks = TK.map((n, i) => { const x = -2.6 + i * 0.85; X.add(X.cyl(0.3, 0.3, 2.2, "#e0f2fe", { op: 0.25 }), x, 0, -1.6); const lq = X.cyl(0.27, 0.27, 1, i ? "#0f766e" : "#64748b", { r: 0.4 }); X.add(lq, x, 0.02, -1.6); X.label(n, [x, 2.45, -1.6]); return lq; });
  const base0 = X.cyl(0.275, 0.275, 1, "#cbd5e1", { r: 0.5 }); X.add(base0, -2.6, 0.02, -1.6);
  const plate = field(X, MX, MZ, 5.8, 3.0, { x: 4.9, z: 1.1, y: 0.32, r: 0.95 }); plate.setH((i, j) => (MASK[j * MX + i] ? (ELV[j * MX + i] - 600) / 6000 : -0.02)); mesh(X, boxG(5.9, 0.32, 3.1, 4.9, 0, 1.1), own(X, "#475569", { r: 0.8 }));
  X.label("Монгол (MAAT, AI, цэвдэг)", [4.9, 1.0, -0.6]); X.label("Улаанбаатар", [4.9 + (106.9 - (L0 + L1) / 2) / (L1 - L0) * 5.8, 0.75, 1.1 - (47.9 - (B0 + B1) / 2) / (B1 - B0) * 3.0]);
  const MC = ["#e9c46a", "#c8b25a", "#93b26b", "#2f6f4f"].map((h) => X.col(h)), cPerm = X.col("#60a5fa"), cOut = X.col("#94a3b8"), cT = new T.Color();
  const { g: sg, scr } = stand(X, 4.6, 1.8, 1.9, { px: 1024 }); X.add(sg, 3.4, 0, -2.9);
  X.tag(globe, "Дэлхийн дулаарлын зураг (туйлын өсгөлт, хуурай газар > далай)", () => X.note(`${hy()} он: ΔT дэлхий ${nf(R.Y.T[hy() - 1850], 2)} °C, CO₂ ${nf(R.Y.co2[hy() - 1850], 0)} ppm`));
  const hy = () => (an >= 0 ? Math.min(2100, Math.floor(an)) : opt().yr);
  function vis() {
    const y = hy(), i = y - 1850, Tg = R.Y.T[i];
    for (let v = 0; v < GH; v++) { const la = 90 - (v + 0.5) / GH * 180, amp = 1 + 1.3 * Math.pow(Math.abs(la) / 90, 2) * (la > 0 ? 1.4 : 0.7); for (let u = 0; u < GW; u++) { const k = v * GW + u, d = Tg * amp * (land[k] ? 1.35 : 0.8), c = tp(clamp((d + 1) / 9, 0, 1)), s = (x) => Math.round(255 * Math.pow(clamp(x, 0, 1), 1 / 2.2));
        gdat[k * 4] = s(c.r * (land[k] ? 0.95 : 0.8)); gdat[k * 4 + 1] = s(c.g * (land[k] ? 0.95 : 0.85)); gdat[k * 4 + 2] = s(c.b); gdat[k * 4 + 3] = 255; } } gtex.needsUpdate = true;
    const tot = R.Y.co2[i]; base0.scale.y = 284 / 500; tanks[0].position.y = 0.02 + 284 / 500; tanks[0].scale.y = Math.max(0.01, (tot - 284) / 500); for (let k = 0; k < 4; k++) tanks[k + 1].scale.y = Math.max(0.01, R.Y.pool[k][i] / 500);
    const m = mng(R, y); plate.paint((ii, j) => { const k = j * MX + ii; if (!MASK[k]) return cT.copy(cOut); const c = m.cls[k]; cT.copy(MC[c & 3]); if (c & 4) cT.lerp(cPerm, 0.55); return cT; });
  }
  function drawScr() {
    dirtyS = false; const y = hy(), i = y - 1850, r = R, m = mng(r, y);
    scr.set((c, W, H) => {
      txt(c, `${SSP[r.s][0]} · ${y} он · ECS ${nf(r.o.ecs, 1)} K`, 22, 26, { f: FT(23), c: "#7dd3fc" });
      const L = [["Ялгарал", `${nf(r.Y.E[i], 1)} ГтCO₂/жил`], ["CO₂", `${nf(r.Y.co2[i], 0)} ppm`], ["ERF", `${nf(r.Y.F[i], 2)} Вт/м²`], ["ΔT дэлхий", `${nf(r.Y.T[i], 2)} °C`, r.Y.T[i] > 2], ["ΔT Монгол (2020-оос)", `+${nf(m.dT, 2)} °C`],
        ["Цэвдэгтэй талбай", `${nf(m.perm, 1)} %`], ["Хуурай (AI < 0.2)", `${nf(m.arid, 1)} %`], ["1.5 / 2.0 °C хүрэх", `${r.c15 || "—"} / ${r.c20 || "—"}`]];
      L.forEach(([a, b, bad], k) => { const x = k < 4 ? 22 : W / 2 + 10, yy = 70 + (k % 4) * 42; txt(c, a, x, yy, { f: FT(19, 600), c: "#94a3b8" }); txt(c, b, x + W / 2 - 50, yy, { f: FT(22), c: bad ? "#f87171" : "#f8fafc", a: "right" }); });
      spark(c, 22, H - 70, W - 44, 56, r.Y.T, "#f97316", -0.3, Math.max(2.5, r.T00 * 1.05), i + 1); c.strokeStyle = "#475569"; c.strokeRect(22, H - 70, W - 44, 56); txt(c, "ΔT 1850 →", 28, H - 82, { f: FT(16, 600), c: "#94a3b8" });
    });
  }
  function setChart() {
    const cv = P.cv, r = R, all = R5 && cv !== "mn" && cv !== "pool"; X.bars(null);
    const ser = (key, rr, y0 = 1850, st = 2) => { const a = []; for (let y = y0; y <= 2100; y += st) a.push([y, r2(rr.Y[key][y - 1850], 3)]); return a; };
    if (cv === "co2" || cv === "t") { const key = cv === "co2" ? "co2" : "T"; X.chartCfg({ x: "Он", y: cv === "co2" ? "CO₂, ppm" : "ΔT (1850–1900-аас), °C", type: "line", series: (all ? SK : [r.s]).map((s) => ({ n: SSP[s][0], c: SSP[s][3] })), xr: [1850, 2100], yr: null, lines: cv === "t" ? [{ y: 1.5, n: "1.5 °C", c: "#f59e0b" }, { y: 2, n: "2 °C", c: "#dc2626" }, { x: hy(), n: String(hy()), c: "#64748b" }] : [{ x: hy(), n: String(hy()), c: "#64748b" }] });
      (all ? SK : [r.s]).forEach((s, k) => X.plotSet(k, ser(key, all ? R5[s] : r))); }
    else if (cv === "mn") { X.chartCfg({ x: "Он", y: "Монголын нутгийн %", type: "line", series: [{ n: "Цэвдэг (MAAT < −1 °C)", c: "#2563eb" }, { n: "Хуурай (AI < 0.2)", c: "#ca8a04" }, { n: "Хуурай бүс (AI < 0.65)", c: "#a16207" }], xr: [2020, 2100], yr: [0, 100], lines: [{ x: hy(), n: String(hy()), c: "#64748b" }] });
      const a = [], b = [], c = []; for (let y = 2020; y <= 2100; y += 4) { const m = mng(r, y); a.push([y, r2(m.perm, 2)]); b.push([y, r2(m.arid, 2)]); c.push([y, r2(m.dry, 2)]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c); }
    else { X.chartCfg({ x: "Он", y: "Агаар дахь илүүдэл C, ГтC", type: "line", series: TK.slice(1).map((n, k) => ({ n, c: ["#334155", "#0f766e", "#0891b2", "#a3e635"][k] })), xr: [1850, 2100], yr: null, lines: [] });
      for (let k = 0; k < 4; k++) { const a = []; for (let y = 1850; y <= 2100; y += 2) a.push([y, r2(r.Y.pool[k][y - 1850], 2)]); X.plotSet(k, a); } }
  }
  function row(r) { const m = mng(r, 2100); X.row([SSP[r.s][0], r2(r.o.ecs, 1), Math.round(r.Y.co2[250]), r2(r.Y.F[250], 2), r2(r.T50, 2), r2(r.T00, 2), r.c15 || "—", r.c20 || "—", Math.round(r.cumF), r2(r.tcre, 2), r2(m.dT, 2), r2(m.perm, 1), r2(m.arid, 1)]); }
  function refresh() { R = run(opt()); R5 = null; dirtyV = dirtyS = true; setChart(); }

  return {
    title: "Уур амьсгалын өөрчлөлтийн хувилбарууд: SSP → нүүрстөрөгчийн эргэлт → албадлага → температур, Монголын цэвдэг ба цөлжилт",
    goal: "SSP1-1.9 … SSP5-8.5 ялгаралтын замналаар 1850–2100 онд <b>нүүрстөрөгчийн эргэлтийн импульсийн хариу</b> (Жоос 2013)-аар агаар мандлын CO₂-ийг, <b>5.35·ln(C/C₀)</b> албадлага ба <b>хоёр хайрцгийн</b> энергийн загвараар дэлхийн дулаарлыг тооцох; 1.5 ба 2 °C-ийн хязгаарт хүрэх он, <b>TCRE</b> ба үлдэх <b>нүүрстөрөгчийн төсвийг</b> тодорхойлж, Монголын хурдасгасан дулаарлын үед <b>мөнх цэвдэг</b>, хур тунадас, хуурайшлын индекс ба <b>цөлжилтөд</b> өртөх нутгийн өөрчлөлтийг үнэлэх.",
    kit: ["SSP ялгаралтын өгөгдөл (CO₂, CO₂-бус ERF)", "Нүүрстөрөгчийн эргэлтийн IRF (4 сан)", "Хоёр хайрцгийн энергийн тэнцвэрийн загвар (C_u, C_d, γ, λ)", "Монголын MAAT, хур тунадас, өндрийн тор (64×32)", "Дэлхийн дулаарлын зураглал (бөмбөрцөг)"],
    theory: "<p><b>Импульсийн хариу (IRF):</b> ΔC(t) = Σ<sub>k</sub> a<sub>k</sub>∫E(t′)e<sup>−(t−t′)/τ<sub>k</sub></sup>dt′; a = 0.2173, 0.2240, 0.2824, 0.2763; τ = ∞, 394.4, 36.54, 4.304 жил (Joos et al. 2013). CO₂ (ppm) = 284 + ΔC/2.124 ГтC/ppm. IRF нь өнөөгийн суурь дээрх импульст зориулагдсан тул 1850–2020 оны түүхийг 2020 оны ажиглалтаар (413 ppm, ΔT = 1.2 °C) тохируулж, ирээдүйг тэндээс тооцно.</p>" +
      "<p><b>Албадлага:</b> F = 5.35·ln(C/C₀) + F<sub>CO₂-бус</sub>, F<sub>2×</sub> = 3.71 Вт/м². <b>Хоёр хайрцаг:</b> C<sub>u</sub>dT/dt = F − λT − γ(T − T<sub>d</sub>), C<sub>d</sub>dT<sub>d</sub>/dt = γ(T − T<sub>d</sub>); λ = F<sub>2×</sub>/ECS, C<sub>u</sub> = 7.3, C<sub>d</sub> = 106 Вт·жил/(м²·K), γ = 0.73 (Geoffroy et al. 2013). <b>TCRE</b> = ΔT/ΣE (°C / 1000 ГтCO₂); үлдэх төсөв = (T<sub>зорилт</sub> − T<sub>2020</sub>)/TCRE.</p>" +
      "<p><b>Монгол:</b> MAAT = MAAT₀ + k<sub>amp</sub>·(T<sub>g</sub> − T<sub>g,2020</sub>) (Монгол дэлхийн дунджаас ~2 дахин хурдан дулаарсан); хур тунадас P = P₀(1 + s·ΔT); PET = 650 + 45·MAAT; <b>хуурайшлын индекс</b> AI = P/PET (UNEP: &lt; 0.2 хуурай, 0.2–0.5 хагас хуурай, 0.5–0.65 хуурайвтар чийглэг). Цэвдэг MAAT &lt; −1 °C. SSP утга, Монголын талбай ба хамаарал — <i>сургалтын утга</i>.</p>",
    safety: "Загвар нь сургалтын: CO₂-бус хий, аэрозоль, нүүрстөрөгчийн эргэлтийн хариу үйлдэл (дулаарахад шингээлт буурах), цэвдгийн CH₄ ялгаралт ороогүй тул бодит төсөөлөлд IPCC AR6-ийн CMIP6/MAGICC үр дүнг ашиглана. Үр дүнг бодлогын шийдвэрт иш татахдаа тодорхойгүй байдлын мужийг (ECS 2.5–4 K) заавал харуулна.",
    steps: ["SSP хувилбар ба ECS-ийг сонгож CO₂-ийн замналыг харна", "IRF-ийн 4 сангаар агаарт үлдэх нүүрстөрөгчийг шинжилнэ", "Албадлага ба хоёр хайрцгийн температурыг 2100 он хүртэл гүйлгэнэ", "1.5/2 °C хүрэх он, TCRE ба үлдэх төсвийг тооцно", "Монголын цэвдэг, хуурайшлын индексийн өөрчлөлтийг үнэлнэ", "Бүх SSP-г харьцуулж дүгнэнэ"],
    params: [
      { k: "ssp", n: "Ялгаралтын хувилбар", opts: SK.map((s) => [s, SSP[s][0]]), v: "s245" },
      { k: "ecs", n: "Тэнцвэрийн мэдрэг чанар ECS", u: "K", min: 1.5, max: 5, step: 0.1, v: 3 },
      { k: "amp", n: "Монголын дулаарлын өсгөлт", u: "×", min: 1.2, max: 3, step: 0.1, v: 2.1 },
      { k: "pk", n: "Хур тунадасны мэдрэг чанар s", u: "%/K", min: -2, max: 6, step: 0.5, v: 2.5 },
      { k: "yr", n: "Он", min: 2020, max: 2100, step: 1, v: 2050 },
      { k: "cv", n: "График", opts: [["t", "Дэлхийн ΔT"], ["co2", "CO₂, ppm"], ["mn", "Монгол: цэвдэг ба хуурайшил"], ["pool", "IRF-ийн сангууд"]], v: "t" },
    ],
    actions: [{ k: "run", n: "2020 → 2100 гүйлгэх", pri: true, icon: "play" }, { k: "cmp", n: "Бүх SSP харьцуулах", icon: "board" }, { k: "bud", n: "Нүүрстөрөгчийн төсөв", icon: "zap" }],
    chart: { x: "Он", y: "ΔT, °C", type: "line", series: [{ n: "ΔT" }] },
    cols: ["Хувилбар", "ECS, K", "CO₂ 2100, ppm", "ERF 2100, Вт/м²", "ΔT 2050", "ΔT 2100", "1.5 °C он", "2 °C он", "ΣCO₂ 2020–2100, Гт", "TCRE, °C/ТтCO₂", "ΔT Монгол 2100", "Цэвдэг 2100, %", "Хуурай 2100, %"],
    view: { pos: [0, 6.4, 10.4], target: [0, 1.1, -0.4] },
    reset() { an = -1; refresh(); X.result(null); },
    onParam(k) { if (k === "cv") { setChart(); return; } if (k === "yr") { dirtyV = dirtyS = true; setChart(); X.step(4); return; } refresh(); if (k === "ssp" || k === "ecs") X.step(0); if (k === "amp" || k === "pk") X.step(4); },
    onAction(k) {
      if (k === "run") { an = 2020; X.act("run", { n: "Гүйлгэж байна…", on: true }); X.step(2); }
      else if (k === "cmp") { const o = opt(); R5 = {}; for (const s of SK) { R5[s] = run(o, s); row(R5[s]); } if (P.cv === "mn" || P.cv === "pool") X.setParam("cv", "t"); setChart(); X.step(5);
        X.result(`<b>SSP харьцуулалт (ECS ${o.ecs} K):</b> ${SK.map((s) => `${SSP[s][0]} — 2100 онд ${nf(R5[s].T00, 2)} °C, CO₂ ${nf(R5[s].Y.co2[250], 0)} ppm`).join("; ")}. Зөвхөн SSP1-1.9 нь 2100 онд 1.5 °C-ийн орчимд, SSP1-2.6 нь 2 °C-аас доор үлдэнэ; дулаарал хуримтлагдсан ялгаралтай бараг шугаман хамааралтай (TCRE).`); }
      else if (k === "bud") { const r = R, rem = (lv) => (lv - r.T20) / r.tcre * 1000; row(r);
        X.result(`<b>Нүүрстөрөгчийн төсөв (${SSP[r.s][0]}):</b> TCRE ≈ ${nf(r.tcre, 2)} °C / 1000 ГтCO₂, 2020 оны ΔT = ${nf(r.T20, 2)} °C. TCRE-ээр үлдэх төсөв: 1.5 °C — ${grp(rem(1.5))} ГтCO₂, 2 °C — ${grp(rem(2))} ГтCO₂ (одоогийн ~40 ГтCO₂/жил-ээр ${nf(rem(1.5) / 40, 0)} ба ${nf(rem(2) / 40, 0)} жил). Энэ хувилбарт 1.5 °C ${r.c15 ? `${r.c15} онд (2020 оноос ${grp(r.b15)} ГтCO₂)` : "хүрэхгүй"}, 2 °C ${r.c20 ? `${r.c20} онд` : "хүрэхгүй"}.`); X.step(3); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!R) return; globe.rotation.y += dt * 0.12;
      if (an >= 0) { const y0 = Math.floor(an); an += dt * 6; if (Math.floor(an) !== y0) { dirtyV = dirtyS = true; } if (an >= 2100) { an = -1; X.setParam("yr", 2100); X.act("run", { n: "2020 → 2100 гүйлгэх", on: false }); row(R); setChart(); const m = mng(R, 2100), m0 = mng(R, 2020);
          X.result(`<b>${SSP[R.s][0]}, 2100 он:</b> CO₂ ${nf(R.Y.co2[250], 0)} ppm, ERF ${nf(R.Y.F[250], 2)} Вт/м², ΔT ${nf(R.T00, 2)} °C. Монгол +${nf(m.dT, 1)} °C: цэвдэгтэй нутаг ${nf(m0.perm, 0)} → ${nf(m.perm, 0)} %, хуурай (AI &lt; 0.2) ${nf(m0.arid, 0)} → ${nf(m.arid, 0)} %. PET-ийн өсөлт хур тунадасны өсөлтөөс давж цөлжилтийн эрсдэл нэмэгдэнэ.`); X.step(4); } }
      if (dirtyV && g5(dt)) { dirtyV = false; vis(); }
      if (dirtyS && g8(dt)) drawScr();
    },
    read() { if (!R) return []; const y = hy(), i = y - 1850, m = mng(R, y); return [["Он", y], ["CO₂", nf(R.Y.co2[i], 0), "ppm"], ["ERF", nf(R.Y.F[i], 2), "Вт/м²"], ["ΔT дэлхий", nf(R.Y.T[i], 2), "°C"], ["TCRE", nf(R.tcre, 2), "°C/ТтCO₂"], ["Монгол ΔT", nf(m.dT, 2), "°C"], ["Цэвдэг", nf(m.perm, 1), "%"], ["AI < 0.2", nf(m.arid, 1), "%"]]; },
    busy: () => an >= 0,
    snap: () => ({ an: r2(an, 2) }),
    load(s) { if (!s) return; const a = num(s.an, -1, 2100, -1); an = a; refresh(); },
    dispose() { gtex.dispose(); },
  };
};

/* ======================= sys — хотын борооны ус зайлуулах систем: IDF → рационал арга → Маннинг → ногоон дэд бүтэц, хуримтлуур сав, үерийн эрсдэл ======================= */
M.sys = (X) => {
  const P = X.p;
  // IDF (Улаанбаатар, Шерманы хэлбэр): i = a·T^m/(t + b)^n, мм/ц — сургалтын утга
  const idf = (T, t) => 480 * Math.pow(T, 0.24) / Math.pow(t + 10, 0.76);
  // дэд сав газар: нэр, A га, дээвэр, хатуу хучилт, шороон талбай, ногоон (хувь), гадаргын урсгалын L м, налуу %, ангилал, x, z
  const SC = [["S1 Гэр хороолол (энгэр)", 9, 0.12, 0.06, 0.62, 0.2, 150, 6, 0, -5.3, -1.9], ["S2 Гэр хороолол (хотгор)", 7, 0.14, 0.1, 0.56, 0.2, 120, 3, 0, -3.3, -0.6],
    ["S3 Орон сууцны хороолол", 6, 0.3, 0.35, 0.05, 0.3, 80, 1.5, 1, 0.3, -2.0], ["S4 Төв гудамж, худалдаа", 4, 0.4, 0.5, 0, 0.1, 60, 1, 2, -0.9, 0.5],
    ["S5 Сургууль, цэцэрлэгт хүрээлэн", 5, 0.15, 0.2, 0.05, 0.6, 100, 1.5, 3, 3.3, -1.2], ["S6 Орон сууц, зогсоол", 5, 0.3, 0.45, 0.05, 0.2, 70, 1, 1, 2.0, 1.2]];
  // хоолой: урт м, налуу, доод зангилаа (−1 — хуримтлуур сав / гаргалгаа)
  const PP = [[320, 0.02, 1], [380, 0.012, 3], [260, 0.008, 3], [300, 0.006, 5], [280, 0.007, 5], [240, 0.005, -1]], NP = 6, PN = ["S1→S2", "S2→S4", "S3→S4", "S4→S6", "S5→S6", "S6→сав"];
  const DN = [300, 400, 500, 600, 700, 800, 900, 1000, 1200, 1400, 1600], EX = [400, 500, 500, 800, 400, 1000];
  const MAT = { conc: ["Төмөр бетон", 0.013, 4], hdpe: ["HDPE гофр", 0.011, 5], old: ["Хуучин бетон (элэгдсэн)", 0.016, 4] };
  const TS = ["2", "5", "10", "25", "50", "100"], TV = TS.map(Number), DUR = [10, 20, 30, 45, 60, 90, 120], HT = 3, CDO = 0.62, ATOT = SC.reduce((s, c) => s + c[1], 0);
  const TK = [4.6, 1.55], OUT = [5.3, 2.6];
  const opt = () => ({ T: +oneOf(String(P.rp), TS, "10"), Td: +oneOf(String(P.td), ["2", "5", "10"], "5"), D: num(P.dur, 10, 180, 30), cf: num(P.cf, 1, 1.5, 1), urb: num(P.urb, 0, 60, 0) / 100, froz: !!P.froz,
    blk: num(P.blk, 0, 80, 0) / 100, pp: num(P.pp, 0, 80, 0) / 100, gr: num(P.gr, 0, 80, 0) / 100, bio: num(P.bio, 0, 30, 0), vt: num(P.vt, 0, 8000, 0), od: num(P.od, 200, 1000, 500), sz: oneOf(P.sz, ["des", "ex"], "des"), mat: oneOf(P.mat, Object.keys(MAT), "conc") });
  // жинлэсэн C (дээвэр 0.90 → ногоон дээвэр 0.45, асфальт 0.90 → нэвчүүлэх хучилт 0.35, шороо 0.50, ногоон 0.18; хөлдүү хөрсөнд 0.80 / 0.55) ба FAA-ийн гадаргын урсгалын хугацаа
  function sub(o) { return SC.map((s) => { let [, A, r, p, u, g, L, S] = s; const du = u * o.urb; u -= du; r += du * 0.5; p += du * 0.5;
    const C = r * lerp(0.9, 0.45, o.gr) + p * lerp(0.9, 0.35, o.pp) + u * (o.froz ? 0.8 : 0.5) + g * (o.froz ? 0.55 : 0.18);
    return { A, C, te: clamp(3.26 * (1.1 - C) * Math.sqrt(L) / Math.cbrt(S), 5, 30), imp: (r + p) * A }; }); }
  // рационал аргын хүснэгт: өнөөгийн газар ашиглалт (LID-гүй), CF = 1, T_d-ээр; D_шаард = (Q·n/(0.3117·√S))^(3/8), доош нарийсгахгүй
  function design(o) { const sc = sub({ urb: 0, gr: 0, pp: 0, froz: false }), n = MAT[o.mat][1], d = { D: [], tc: [], tt: [], Q: [], Qf: [], v: [], CA: [], AA: [], I: [], Dr: [], C: [] };
    for (let k = 0; k < NP; k++) { let ca = sc[k].C * sc[k].A, a = sc[k].A, t = sc[k].te, dm = 0;
      for (let j = 0; j < k; j++) if (PP[j][2] === k) { ca += d.CA[j]; a += d.AA[j]; t = Math.max(t, d.tc[j] + d.tt[j]); dm = Math.max(dm, d.D[j]); }
      const S = PP[k][1], i = idf(o.Td, t), Q = ca * i / 360, Dr = Math.pow(Q * n / (0.3117 * Math.sqrt(S)), 3 / 8) * 1000, D = o.sz === "ex" ? EX[k] : (DN.find((x) => x >= Dr && x >= dm) || 1600);
      const Qf = 0.3117 / n * Math.pow(D / 1000, 8 / 3) * Math.sqrt(S), v = Qf / (Math.PI * (D / 1000) ** 2 / 4);
      d.D[k] = D; d.tc[k] = t; d.tt[k] = PP[k][0] / v / 60; d.Q[k] = Q; d.Qf[k] = Qf; d.v[k] = v; d.CA[k] = ca; d.AA[k] = a; d.I[k] = i; d.Dr[k] = Dr; d.C[k] = ca / a; }
    return d; }
  const q0 = (T) => 0.25 * idf(T, 35) * ATOT / 360; // хотжихоос өмнөх (тал хээр C = 0.25, t_c = 35 мин) — зөвшөөрөгдөх гаргалгаа
  // хугацааны загвар (Δt = 30 с): трапец гидрограф (өөрчилсөн рационал), борооны цэцэрлэгийн эхний урсац, хоолойн шилжилт L/v, чадлаас илүүг худгийн дээр хуримтлуулах, савны түвшний тэнцэл
  function sim(o, d) {
    const sc = sub(o), dt = 30, i = o.cf * idf(o.T, o.D), ns = Math.round(Math.min(300, o.D + 100) * 2), cap = d.Qf.map((q, k) => q * (k < 2 ? 1 - o.blk : 1)), lag = d.tt.map((t) => Math.max(1, Math.round(t * 2)));
    const buf = lag.map((l) => new Float32Array(l)), bp = new Int32Array(NP), Vp = new Float64Array(NP), Vb = sc.map((s) => o.bio / 1000 * s.imp * 1e4), At = o.vt / HT, a = Math.PI * (o.od / 1000) ** 2 / 4, po = new Float64Array(NP), up = new Float64Array(NP);
    const R = { o, d, sc, i, ns, qin: new Float32Array(ns), qo: new Float32Array(ns), q1: new Float32Array(ns), h: new Float32Array(ns), pond: new Float32Array(ns * NP), rat: new Float32Array(ns * NP), Vmx: new Float64Array(NP), rmx: new Float64Array(NP), qinMx: 0, pk: 0, qoMx: 0, hmax: 0, spill: 0, capt: 0, vin: 0, vx: 0 };
    let St = 0;
    for (let s = 0; s < ns; s++) {
      const t = (s + 1) / 2; up.fill(0); for (let k = 0; k < NP; k++) { po[k] = buf[k][bp[k]]; if (PP[k][2] >= 0) up[PP[k][2]] += po[k]; }
      for (let k = 0; k < NP; k++) { const c = sc[k], te = c.te; let q = c.C * i * c.A / 360 * (Math.min(t, te) - Math.min(Math.max(t - o.D, 0), te)) / te;
        if (Vb[k] > 0 && q > 0) { const tk = Math.min(q * dt, Vb[k]); Vb[k] -= tk; R.capt += tk; q -= tk / dt; }
        const qi = q + up[k]; let qp; if (qi > cap[k]) { Vp[k] += (qi - cap[k]) * dt; qp = cap[k]; } else { const rel = Math.min(Vp[k] / dt, cap[k] - qi); Vp[k] -= rel * dt; qp = qi + rel; }
        R.Vmx[k] = Math.max(R.Vmx[k], Vp[k]); R.rat[s * NP + k] = qi / cap[k]; R.rmx[k] = Math.max(R.rmx[k], qi / cap[k]); R.pond[s * NP + k] = Vp[k]; buf[k][bp[k]] = qp; bp[k] = (bp[k] + 1) % lag[k]; if (!k) R.q1[s] = qp; }
      const qin = po[NP - 1]; let qo = qin;
      if (o.vt > 0) { St += qin * dt; qo = Math.min(St / dt, CDO * a * Math.sqrt(2 * 9.81 * Math.max(0, St) / At)); St = Math.max(0, St - qo * dt); if (St > o.vt) { R.spill += St - o.vt; qo += (St - o.vt) / dt; St = o.vt; } R.h[s] = St / At; R.hmax = Math.max(R.hmax, R.h[s]); }
      R.qin[s] = qin; R.qo[s] = qo; if (qin > R.qinMx) { R.qinMx = qin; R.pk = s; } R.qoMx = Math.max(R.qoMx, qo); R.vin += qin * dt; R.vx += Math.max(0, qin - q0(o.T)) * dt;
    }
    R.flood = R.Vmx.reduce((s, v) => s + v, 0); R.cw = sc.reduce((s, c) => s + c.C * c.A, 0) / ATOT; R.rain = i * o.D / 60; return R;
  }
  // критик бороо: 10–120 мин-ын бороонуудаас үерлэлт ба гаргалгааны хамгийн их утгын бүрхүүл (o.D — үерлэлтийн, Dq — гаргалгааны критик хугацаа)
  const crit = (o, d) => { const L = DUR.map((D) => sim({ ...o, D }, d)), mx = (f) => L.reduce((a, r) => (f(r) > f(a) ? r : a)), b = mx((r) => r.flood + r.qoMx * 1e-3), q = mx((r) => r.qoMx + r.spill * 1e-6), M_ = (f) => Math.max(...L.map(f));
    return { ...b, qinMx: M_((r) => r.qinMx), qoMx: q.qoMx, hmax: M_((r) => r.hmax), spill: M_((r) => r.spill), rmx: b.rmx.map((_, k) => M_((r) => r.rmx[k])), Dq: q.o.D }; };
  const dmg = (r) => 0.05 * Array.from(r.Vmx).reduce((s, v) => s + Math.max(0, v - 20), 0); // сая ₮: 50 000 ₮/м³, худаг тутамд 20 м³ хүртэл гэмтэлгүй (сургалтын)
  const ead = (L) => { const p = TV.map((T) => 1 / T), dm = L.map(dmg); let s = dm[dm.length - 1] * p[p.length - 1]; for (let k = 0; k < p.length - 1; k++) s += (dm[k] + dm[k + 1]) / 2 * (p[k] - p[k + 1]); return s; };
  // хэсэгчилсэн дүүргэлт: Q/Q_д = (A/A_д)(R/R_д)^(2/3) → y/D
  function fillD(r) { if (r >= 1) return 1; let lo = 0, hi = 5.278; for (let k = 0; k < 28; k++) { const th = (lo + hi) / 2, q = (th - Math.sin(th)) / TAU * Math.pow(1 - Math.sin(th) / th, 2 / 3); if (q < r) lo = th; else hi = th; } return (1 - Math.cos(lo / 2)) / 2; }

  /* ---- 3D: хотын сав газар (гэр хороолол → орон сууц → Туул гол), шугам, худаг, хуримтлуур сав ---- */
  const low = isLow(), nzf = vnoise(rng(7), 17), R0 = rng(11), NOD = SC.map((s) => [s[9], s[10]]);
  const H = (x, z) => { const u = clamp((2.2 - z) / 5.5, 0, 1), v = clamp((1 - x) / 7.5, 0, 1), h = 0.32 + 0.22 * u + 0.8 * u * u * v + 0.06 * nzf((x + 8) * 1.1, (z + 3.4) * 1.1), rv = clamp((z - 2.25) / 0.35, 0, 1); return lerp(h, 0.08, rv * rv * (3 - 2 * rv)); };
  const ends = (k) => [NOD[k], PP[k][2] >= 0 ? NOD[PP[k][2]] : TK], SEG = PP.map((_, k) => ends(k)).concat([[TK, OUT], [[-7.8, 1.95], [6.6, 1.95]]]);
  const dseg = (x, z, [[ax, az], [bx, bz]]) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
  const near = (x, z) => { let b = 0, d1 = 1e9, d2 = 1e9; NOD.forEach(([nx, nz], k) => { const d = Math.hypot(x - nx, z - nz); if (d < d1) { d2 = d1; d1 = d; b = k; } else if (d < d2) d2 = d; }); return [b, d2 - d1]; };
  const road = (x, z) => SEG.some((s) => dseg(x, z, s) < 0.16);
  const GX = low ? 72 : 96, GZ = low ? 34 : 44, ground = field(X, GX, GZ, 14.4, 6.6, { x: -0.6, z: 0 }); ground.setH((i, j) => H(ground.X(i), ground.Z(j)));
  mesh(X, boxG(14.4, 0.06, 6.6, -0.6, 0, 0), own(X, "#57534e"));
  const VC = new Uint8Array(GX * GZ), VR = new Uint8Array(GX * GZ), VD = new Uint8Array(GX * GZ), VN = new Float32Array(GX * GZ);
  for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) { const k = j * GX + i, x = ground.X(i), z = ground.Z(j), [c, dd] = near(x, z); VC[k] = c; VD[k] = dd < 0.09 && z < 1.8 ? 1 : 0; VR[k] = road(x, z) ? 1 : 0; VN[k] = nzf(x * 3 + 20, z * 3 + 12); }
  const LU = ["#8f7346", "#6f7672", "#5f6670", "#4a7a2c"].map((h) => X.col(h)), cRoad = X.col("#2b2f36"), cPav = X.col("#7a6a55"), cBank = X.col("#58763a"), cBed = X.col("#4a3b2a"), cFroz = X.col("#dbe4ee"), cDiv = X.col("#facc15"), cGrn = X.col("#3f6f2a"), cT = new T.Color();
  function paint(o) { ground.paint((i, j) => { const k = j * GX + i, z = ground.Z(j), c = VC[k], ty = SC[c][8];
    if (z > 2.1) cT.copy(cBank).lerp(cBed, clamp((z - 2.2) / 0.3, 0, 1)); else if (VR[k]) cT.copy(cRoad).lerp(cPav, o.pp * 0.9);
    else { cT.copy(LU[ty]).lerp(cGrn, ty === 3 ? 0.35 * VN[k] : clamp(VN[k] * SC[c][5] * 1.4 * (ty === 0 ? 1 - o.urb : 1), 0, 1)); if (VD[k]) cT.lerp(cDiv, 0.5); }
    if (o.froz && z < 2.3) cT.lerp(cFroz, 0.45); return cT; }); }
  const river = X.box(14.4, 0.2, 0.95, "#2563eb", { op: 0.8 }); X.add(river, -0.6, 0, 2.83); X.label("Туул гол", [-5.6, 0.55, 2.85]);
  // объект байршуулах: тухайн дэд сав газарт, замаас ба худгаас хол
  const spot = (c, rad, gap = 0.2) => { for (let t = 0; t < 400; t++) { const x = NOD[c][0] + (R0() * 2 - 1) * rad, z = NOD[c][1] + (R0() * 2 - 1) * rad * 0.8;
    if (x < -7.6 || x > 6.4 || z < -3.1 || z > 1.7 || near(x, z)[0] !== c || SEG.some((s) => dseg(x, z, s) < gap) || Math.hypot(x - NOD[c][0], z - NOD[c][1]) < 0.45) continue; return [x, z]; } return [NOD[c][0] + 0.6, NOD[c][1] - 0.6]; };
  const gerG = mergeG([cylG(0.09, 0.07), (() => { const g = new T.ConeGeometry(0.1, 0.06, 12); g.translate(0, 0.1, 0); return g; })()]), NG = low ? 26 : 44, gers = imesh(X, gerG, own(X, "#f1f5f9", { r: 0.8 }), NG);
  for (let k = 0; k < NG; k++) { const [x, z] = spot(k % 2, 1.7, 0.18); put(gers, k, x, H(x, z) - 0.01, z, 1, 1, 1, R0() * TAU); }
  const NH = 14, houses = imesh(X, boxG(0.18, 0.16, 0.16), own(X, "#d6b48a", { r: 0.8 }), NH), HP = []; for (let k = 0; k < NH; k++) { const [x, z] = spot(k % 2, 1.6, 0.2); HP.push([x, z, R0() * 0.6]); hide(houses, k); }
  const BL = []; [[2, 7, 1], [5, 7, 1], [3, 5, 2], [4, 2, 2]].forEach(([c, n, ty]) => { for (let k = 0; k < n; k++) { const [x, z] = spot(c, 1.5, 0.24), apt = ty === 1; BL.push([x, z, apt ? 0.52 : 0.36, apt ? 0.4 + R0() * 0.45 : 0.18 + R0() * 0.14, apt ? 0.2 : 0.3, R0() < 0.5 ? 0 : Math.PI / 2, apt]); } });
  const NB = BL.length, blds = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.75 }), NB), roofs = imesh(X, boxG(0.92, 1, 0.88), own(X, "#4d7c0f", { r: 0.9 }), NB), BC = ["#e5e7eb", "#fde68a", "#fecaca", "#bfdbfe", "#cbd5e1"].map((h) => X.col(h));
  BL.forEach(([x, z, w, h, d, ry, apt], k) => { put(blds, k, x, H(x, z) - 0.05, z, w, h + 0.05, d, ry); blds.setColorAt(k, BC[apt ? k % 4 : 4]); hide(roofs, k); });
  const school = X.box(0.9, 0.28, 0.34, "#f59e0b", { r: 0.7 }); X.add(school, 3.9, H(3.9, -0.6) - 0.03, -0.6); const NT = low ? 14 : 24, trees = imesh(X, (() => { const g = new T.ConeGeometry(0.09, 0.3, 8); g.translate(0, 0.15, 0); return g; })(), own(X, "#166534"), NT);
  for (let k = 0; k < NT; k++) { const [x, z] = spot(4, 1.5, 0.2); put(trees, k, x, H(x, z) - 0.01, z, 1, 0.8 + R0() * 0.6, 1); }
  // шугам (гудамжны доор — бүдүүвч), урсгалын бөөмс, худаг, усны тогтоол, борооны цэцэрлэг
  const CV = SEG.slice(0, NP + 1).map(([[ax, az], [bx, bz]]) => new T.CatmullRomCurve3(Array.from({ length: 9 }, (_, q) => { const x = lerp(ax, bx, q / 8), z = lerp(az, bz, q / 8); return new T.Vector3(x, H(x, z) + 0.06, z); })));
  const pmt = CV.map(() => own(X, "#22c55e", { e: "#22c55e", ei: 0.35, r: 0.4 })), pipes = CV.map((cv, k) => { const m = new T.Mesh(new T.TubeGeometry(cv, 28, 0.05, 8), pmt[k]); X.g.add(m); return m; });
  let pD = ""; const rebuild = (d) => { const key = d.D.join(); if (key === pD) return; pD = key; pipes.forEach((m, k) => { if (k >= NP) return; m.geometry.dispose(); m.geometry = new T.TubeGeometry(CV[k], 28, 0.025 + d.D[k] / 1000 * 0.045, 8); }); };
  const FPN = 12, flow = cloud(X, (NP + 1) * FPN, "#e0f2fe", 0.07, { op: 0.95 }), ph = new Float32Array(NP + 1), fp = new T.Vector3();
  const pm = new T.CylinderGeometry(1, 1, 0.025, 28), pmat = own(X, "#3b82f6", { op: 0.6, r: 0.2 }), bmat = own(X, "#4d7c0f", { r: 0.95 });
  const ponds = [], bios = [], mh = NOD.map(([x, z], k) => { const y = H(x, z); const m = X.cyl(0.09, 0.09, 0.18, "#475569", { m: 0.5 }); X.add(m, x, y - 0.04, z); const lid = X.cyl(0.1, 0.1, 0.02, "#1f2937", { m: 0.6 }); X.add(lid, x, y + 0.14, z);
    const p = new T.Mesh(pm, pmat); p.position.set(x, y + 0.03, z); p.visible = false; X.g.add(p); ponds.push(p); const b = new T.Mesh(pm, bmat); b.position.set(x + 0.38, H(x + 0.38, z + 0.3) + 0.012, z + 0.3); b.scale.set(0.2, 1, 0.12); b.visible = false; X.g.add(b); bios.push(b);
    X.label(SC[k][0].split(" (")[0], [x, y + 0.62, z]); X.tag(m, `Худаг ${k + 1} — ${SC[k][0]}`, () => { const r = R, c = r.sc[k]; X.note(`${SC[k][0]}: A = ${SC[k][1]} га, C = ${nf(c.C, 2)}, t_e = ${nf(c.te, 1)} мин; P${k + 1} D = ${r.d.D[k]} мм, Q_д = ${nf(r.d.Qf[k], 2)} м³/с, max Q/Q_д = ${nf(r.rmx[k], 2)}, үерлэсэн ${grp(r.Vmx[k])} м³`); }); return m; });
  // хуримтлуур сав (задгай төмөр бетон сав, нүхэн гаргалгаа, аюулгүйн халиагуур)
  const tg = new T.Group(), ty0 = H(TK[0], TK[1]); X.add(tg, TK[0], ty0 - 0.04, TK[1]); [[0, -0.36, 1.2, 0.08], [0, 0.36, 1.2, 0.08], [-0.56, 0, 0.08, 0.8], [0.56, 0, 0.08, 0.8]].forEach(([x, z, w, d]) => { const b = X.box(w, 0.5, d, "#9ca3af", { r: 0.85 }); b.position.set(x, 0, z); tg.add(b); });
  const tw = X.box(1.04, 1, 0.64, "#1d4ed8", { op: 0.8 }); tw.position.y = 0.03; tg.add(tw); const tfl = X.box(1.1, 0.03, 0.7, "#6b7280"); tg.add(tfl); X.tag(tw, "Хуримтлуур сав", () => { const o = R.o; X.note(o.vt > 0 ? `V = ${grp(o.vt)} м³, H = ${HT} м, нүх d = ${o.od} мм: h_max = ${nf(R.hmax, 2)} м, халилт ${grp(R.spill)} м³` : "Сав байхгүй (V = 0) — урсац шууд гол руу"); });
  X.label("Хуримтлуур сав", [TK[0], ty0 + 0.75, TK[1]]);
  const NR = low ? 500 : 1100, rain = cloud(X, NR, "#cbd5e1", 0.045, { op: 0.7 }); for (let k = 0; k < NR; k++) { rain.a[k * 3] = -7.6 + R0() * 14; rain.a[k * 3 + 1] = 0.4 + R0() * 4.4; rain.a[k * 3 + 2] = -3.1 + R0() * 5.4; } rain.upd(0);
  const { g: sg, scr } = stand(X, 4.2, 2.1, 1.35, { px: 1024 }); X.add(sg, 4.45, 0, -3.05);
  const cSp = X.col("#ef4444"), cTw = X.col("#1d4ed8"), lp = pal(X, ["#16a34a", "#84cc16", "#facc15", "#f97316", "#dc2626"]);
  let R = null, Dz = null, RK = null, an = -1, dirtyV = true, dirtyS = true, pkey = "";
  const g12 = gate(12), g8 = gate(8), g5 = gate(5);
  const cur = () => (an >= 0 && R ? { live: true, s: Math.min(R.ns - 1, Math.floor(an)) } : { live: false, s: R ? R.pk : 0 });
  function vis() {
    const r = R, o = r.o, { live, s } = cur();
    for (let k = 0; k < NP; k++) { const rt = live ? r.rat[s * NP + k] : r.rmx[k], c = lp(clamp(rt / 1.2, 0, 1)); pmt[k].color.copy(c); pmt[k].emissive.copy(c); const V = live ? r.pond[s * NP + k] : r.Vmx[k]; ponds[k].visible = V > 1; const rad = 0.14 + 0.5 * Math.sqrt(V / 1000); ponds[k].scale.set(rad, 1, rad * 0.8); }
    const qo = live ? r.qo[s] : r.qoMx, h = live ? r.h[s] : r.hmax, c6 = lp(clamp(qo / q0(o.T) / 2.4, 0, 1)); pmt[NP].color.copy(c6); pmt[NP].emissive.copy(c6);
    tg.visible = o.vt > 0; tw.scale.y = Math.max(0.002, 0.42 * h / HT); tw.material.color.copy(h >= HT * 0.995 ? cSp : cTw); river.scale.y = 1 + 0.6 * clamp(qo / 5, 0, 1);
  }
  function scene(o) { const key = [o.pp, o.urb, o.froz, o.gr, o.bio].join(); if (key === pkey) return; pkey = key; paint(o);
    const nh = Math.round(o.urb / 0.6 * NH); for (let k = 0; k < NH; k++) { const [x, z, ry] = HP[k]; if (k < nh) put(houses, k, x, H(x, z) - 0.02, z, 1, 1, 1, ry); else hide(houses, k); } houses.instanceMatrix.needsUpdate = true;
    const ng = Math.round(o.gr * NB); BL.forEach(([x, z, w, h, d, ry], k) => (k < ng ? put(roofs, k, x, H(x, z) - 0.05 + h + 0.05, z, w, 0.025, d, ry) : hide(roofs, k))); roofs.instanceMatrix.needsUpdate = true;
    bios.forEach((b) => { b.visible = o.bio > 0; const s = 0.12 + o.bio / 30 * 0.16; b.scale.set(s * 1.6, 1, s); }); }
  function drawScr() {
    dirtyS = false; const r = R, d = r.d, o = r.o, { live, s } = cur();
    scr.set((c, W, Hh) => {
      txt(c, `Рационал арга · T_d = ${o.Td} жил · ${MAT[o.mat][0]}, n = ${MAT[o.mat][1]}${o.sz === "ex" ? " · одоо байгаа шугам" : ""}`, 20, 24, { f: FT(22), c: "#7dd3fc", mw: W - 40 });
      const hd = ["Хоолой", "ΣA, га", "C", "t_c, мин", "i, мм/ц", "Q, м³/с", "D, мм", "v, м/с", live ? "Q/Q_д" : "max Q/Q_д"], cx = [20, 170, 270, 350, 460, 570, 680, 780, 880];
      hd.forEach((h, j) => txt(c, h, cx[j], 62, { f: FT(17, 600), c: "#94a3b8" }));
      for (let k = 0; k < NP; k++) { const y = 96 + k * 34, rt = live ? r.rat[s * NP + k] : r.rmx[k];
        [`P${k + 1} ${PN[k]}`, nf(d.AA[k], 1), nf(d.C[k], 2), nf(d.tc[k], 1), nf(d.I[k], 1), nf(d.Q[k], 2), String(d.D[k]), nf(d.v[k], 2), nf(rt, 2)].forEach((v, j) =>
          txt(c, v, cx[j], y, { f: FT(19, j ? 600 : 700), c: j === 8 ? (rt > 1 ? "#f87171" : rt > 0.8 ? "#fbbf24" : "#4ade80") : j === 7 && (d.v[k] < 0.7 || d.v[k] > MAT[o.mat][2]) ? "#f87171" : j === 6 ? "#fde68a" : "#f1f5f9" })); }
      c.strokeStyle = "#334155"; c.beginPath(); c.moveTo(20, 312); c.lineTo(W - 20, 312); c.stroke();
      const t = (s + 1) / 2, pv = live ? Array.from({ length: NP }, (_, k) => r.pond[s * NP + k]).reduce((a, b) => a + b, 0) : r.flood;
      const L = [[`${live ? `t = ${nf(t, 1)} мин` : "Оргил үе"} · T = ${o.T} жил, D = ${o.D} мин`, live && t > o.D ? "бороо зогссон" : `i = ${nf(r.i, 1)} мм/ц`],
        ["Q сав руу / гол руу", `${nf(r.qin[s], 2)} / ${nf(live ? r.qo[s] : r.qoMx, 2)} м³/с`], ["Q₀ (хотжихоос өмнөх)", `${nf(q0(o.T), 2)} м³/с`], [live ? "Худгаас үерлэж буй" : "Үерлэсэн (Σ max)", `${grp(pv)} м³`, pv > 1],
        ["Сав: h / халилт", o.vt > 0 ? `${nf(live ? r.h[s] : r.hmax, 2)} м / ${grp(r.spill)} м³` : "сав байхгүй", r.spill > 1]];
      L.forEach(([a, b, bad], k) => { txt(c, a, 20, 340 + k * 34, { f: FT(19, 600), c: "#94a3b8" }); txt(c, b, 700, 340 + k * 34, { f: FT(21), c: bad ? "#f87171" : "#f8fafc", a: "right" }); });
      const yD = fillD(live ? r.rat[s * NP + NP - 1] : r.rmx[NP - 1]), cx0 = W - 150, cy0 = 410, rr0 = 78; c.fillStyle = "#0f172a"; c.beginPath(); c.arc(cx0, cy0, rr0, 0, TAU); c.fill();
      c.save(); c.beginPath(); c.arc(cx0, cy0, rr0, 0, TAU); c.clip(); c.fillStyle = yD >= 1 ? "#dc2626" : "#3b82f6"; c.fillRect(cx0 - rr0, cy0 + rr0 - 2 * rr0 * yD, 2 * rr0, 2 * rr0 * yD); c.restore();
      c.strokeStyle = "#94a3b8"; c.lineWidth = 4; c.beginPath(); c.arc(cx0, cy0, rr0, 0, TAU); c.stroke(); txt(c, `P6: y/D = ${yD >= 1 ? "дүүрэн (даралттай)" : nf(yD, 2)}`, cx0, cy0 - rr0 - 16, { f: FT(17, 600), c: "#cbd5e1", a: "center" });
    });
  }
  function setChart() { const cv = oneOf(P.cv, ["hyd", "idf", "risk"], "hyd"), r = R, o = r.o; X.bars(null);
    if (cv === "idf") { const TT = [2, 10, 50, 100], CC = ["#0891b2", "#16a34a", "#ea580c", "#b91c1c"]; X.chartCfg({ x: "Үргэлжлэх хугацаа t, мин", y: "Эрчим i, мм/ц", type: "line", series: TT.map((T, k) => ({ n: `T = ${T} жил${o.cf > 1 ? ` ×${o.cf}` : ""}`, c: CC[k] })), xr: [5, 180], yr: null, lines: [{ x: r2(r.d.tc[NP - 1], 1), n: "t_c (P6)", c: "#64748b" }, { x: o.D, n: "D бороо", c: "#0ea5e9" }] });
      TT.forEach((T, k) => { const a = []; for (let t = 5; t <= 180; t += 5) a.push([t, r2(o.cf * idf(T, t), 1)]); X.plotSet(k, a); }); return; }
    if (cv === "risk") { const K = risk(); X.chartCfg({ x: "Давтагдах магадлал P = 1/T, %", y: "Үерийн хохирол, сая ₮", type: "line", series: [{ n: "Уламжлалт (LID, савгүй)", c: "#dc2626" }, { n: "Одоогийн хувилбар", c: "#16a34a" }], xr: [0, 50], yr: null, lines: [] });
      X.plotSet(0, TV.map((T, k) => [100 / T, r2(dmg(K.base[k]), 2)])); X.plotSet(1, TV.map((T, k) => [100 / T, r2(dmg(K.cur[k]), 2)])); return; }
    X.chartCfg({ x: "Хугацаа t, мин", y: "Зарцуулалт Q, м³/с", type: "line", series: [{ n: "Q сав руу (P6)", c: "#2563eb" }, { n: "Q гол руу", c: "#16a34a" }, { n: "Q гэр хороолол (P1)", c: "#a16207" }], xr: [0, r.ns / 2], yr: null,
      lines: [{ y: r2(q0(o.T), 3), n: "Q₀ хотжихоос өмнөх", c: "#f59e0b" }, { y: r2(r.d.Qf[NP - 1], 3), n: "P6 дүүрэн чадал", c: "#64748b" }] });
    plotH(an >= 0 ? Math.floor(an) : r.ns - 1); }
  function plotH(m) { const r = R, st = r.ns > 300 ? 2 : 1, a = [], b = [], c = []; for (let s = 0; s <= Math.min(m, r.ns - 1); s += st) { const t = (s + 1) / 2; a.push([t, r2(r.qin[s], 3)]); b.push([t, r2(r.qo[s], 3)]); c.push([t, r2(r.q1[s], 3)]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c); }
  function risk() { if (RK) return RK; const o = opt(); RK = { cur: TV.map((T) => crit({ ...o, T }, Dz)), base: TV.map((T) => crit({ ...o, T, pp: 0, gr: 0, bio: 0, vt: 0 }, Dz)) }; RK.eC = ead(RK.cur); RK.eB = ead(RK.base); return RK; }
  const tag = (o) => `${o.sz === "ex" ? "Одоо байгаа шугам" : "Шинэ төсөл"}${o.pp + o.gr > 0 || o.bio > 0 ? " + LID" : ""}${o.vt > 0 ? " + сав" : ""}`;
  function row(r, name) { const o = r.o; X.row([name || tag(o), o.T, o.D, r2(o.cf, 2), r2(r.cw, 2), r2(r.qinMx, 2), r2(r.qoMx, 2), r2(q0(o.T), 2), Math.round(r.flood), r2(r.hmax, 2), Math.round(r.spill), r2(Math.max(...r.rmx), 2)]); }
  function refresh() { const o = opt(); Dz = design(o); R = sim(o, Dz); RK = null; rebuild(Dz); scene(o); dirtyV = dirtyS = true; setChart(); }
  function stopRun() { if (an < 0) return; an = -1; X.act("rain", { n: "Бороо оруулах", on: false }); }
  function done() { const r = R, o = r.o, Q0 = q0(o.T), worst = Array.from(r.Vmx).map((v, k) => [v, k]).filter(([v]) => v > 1).sort((a, b) => b[0] - a[0]);
    row(r); X.result(`<b>T = ${o.T} жил, D = ${o.D} мин бороо</b> (i = ${nf(r.i, 1)} мм/ц, P = ${nf(r.rain, 1)} мм, C<sub>жин</sub> = ${nf(r.cw, 2)}): оргил Q сав руу ${nf(r.qinMx, 2)} м³/с, гол руу ${nf(r.qoMx, 2)} м³/с (Q₀ = ${nf(Q0, 2)}). ` +
      (worst.length ? `Шугам даацгүй — ${worst.map(([v, k]) => `${SC[k][0].split(" (")[0]} ${grp(v)} м³`).join(", ")} ус худгаас гудамжинд гарав (нийт ${grp(r.flood)} м³). ` : "Бүх хоолой даав, худгаас үерлэлт гараагүй. ") +
      (r.capt > 1 ? `Борооны цэцэрлэг эхний ${grp(r.capt)} м³ урсацыг барьсан. ` : "") + (o.vt > 0 ? `Сав h<sub>max</sub> = ${nf(r.hmax, 2)} / ${HT} м${r.spill > 1 ? `, халиагуураар ${grp(r.spill)} м³ халисан — савны эзэлхүүн эсвэл нүхийг өөрчил` : ""}. ` : "") +
      (r.qoMx > Q0 * 1.02 ? `Гол руу гарах оргил Q₀-оос ${nf(r.qoMx / Q0, 1)} дахин их: энэ борооны Q₀-оос илүү урсацын эзэлхүүн ≈ ${grp(r.vx)} м³ — хуримтлуур сав шаардлагатай.` : "Гол руу гарах оргил Q₀-оос хэтрээгүй."));
    setChart(); X.step(o.vt > 0 || o.pp + o.gr + o.bio > 0 ? 4 : o.urb > 0 || o.froz || o.cf > 1 || o.blk > 0 ? 3 : 2); }

  return {
    title: "Хотын борооны ус зайлуулах систем: IDF, рационал арга, Маннингаар хоолой сонгох, ногоон дэд бүтэц ба үерийн эрсдэл",
    goal: "Улаанбаатарын 36 га хотын сав газарт (гэр хороолол, орон сууц, төв гудамж, цэцэрлэгт хүрээлэн → Туул гол) <b>IDF муруйгаас</b> тооцооны бороог авч, <b>рационал аргаар</b> (Q = C·i·A) хоолой бүрийн тооцооны зарцуулалтыг, <b>Маннингийн</b> томьёогоор диаметр, хурдыг сонгож шугамыг зураглах; хотжилт, хөлдүү хөрс, уур амьсгалын өсгөлт, хог үнсээр бөглөрөх үед худгаас гарах <b>үерлэлтийг</b> загварчилж, <b>нэвчүүлэх хучилт, ногоон дээвэр, борооны цэцэрлэг</b> ба <b>хуримтлуур савны</b> нөлөөг үнэлэн, T = 2…100 жилийн хувилбараар <b>жилийн хүлээгдэх хохирлыг (EAD)</b> тооцох.",
    kit: ["Улаанбаатарын IDF муруй (Шерманы хэлбэр, T = 2–100 жил)", "Сав газрын 6 дэд хэсэг: газар ашиглалт, налуу, гадаргын урсгалын урт", "Худаг ба төмөр бетон / HDPE хоолой (D 300–1600 мм)", "Нэвчүүлэх хучилт, ногоон дээвэр, борооны цэцэрлэг (биоретенц)", "Задгай хуримтлуур сав: нүхэн гаргалгаа, аюулгүйн халиагуур", "Туул гол руу гаргалгаа"],
    theory: "<p><b>IDF:</b> i = 480·T<sup>0.24</sup>/(t + 10)<sup>0.76</sup> мм/ц (<i>сургалтын утга</i>). <b>Гадаргын урсгалын хугацаа</b> (FAA): t<sub>e</sub> = 3.26(1.1 − C)L<sup>0.5</sup>/S<sup>1/3</sup> мин (L м, S %). Хоолой бүрийн t<sub>c</sub> = max(t<sub>e</sub>, t<sub>c,дээд</sub> + L/v). <b>Рационал арга:</b> Q = ΣC·A·i/360 м³/с (A га, i мм/ц), C = Σc<sub>j</sub>f<sub>j</sub>: дээвэр/асфальт 0.90, шороон хашаа 0.50, ногоон 0.18; хөлдүү хөрсөнд 0.80/0.55; ногоон дээвэр 0.45, нэвчүүлэх хучилт 0.35.</p>" +
      "<p><b>Маннинг (дүүрэн):</b> Q<sub>д</sub> = (0.3117/n)·D<sup>8/3</sup>·S<sup>1/2</sup>, D<sub>шаард</sub> = (Q·n/(0.3117√S))<sup>3/8</sup>; худалдааны диаметрээс том нь, урсгалын дагуу нарийсгахгүй; хурд 0.7 м/с (өөрөө цэвэрлэх) – 4…5 м/с. Хэсэгчилсэн дүүргэлт: Q/Q<sub>д</sub> = (A/A<sub>д</sub>)(R/R<sub>д</sub>)<sup>2/3</sup>. Хоолойг өнөөгийн газар ашиглалтаар T<sub>d</sub>-д тооцно; хотжилт, CF, хөлдүү хөрс нь ачааллын хувилбар.</p>" +
      "<p><b>Хугацааны загвар:</b> дэд сав газрын трапец гидрограф (t<sub>e</sub> өсөлт, D тогтмол, t<sub>e</sub> бууралт), хоолойд L/v шилжилт; Q &gt; Q<sub>д</sub> бол илүүдэл худгаас гарч гудамжинд тогтоно, чадал сулрахад буцаж орно. <b>Сав:</b> dV/dt = Q<sub>орох</sub> − C<sub>d</sub>·a·√(2gh), C<sub>d</sub> = 0.62, h = V/A<sub>сав</sub>, H = 3 м; дүүрвэл халиагуураар гарна. Зөвшөөрөгдөх гаргалгаа Q₀ — хотжихоос өмнөх тал хээр (C = 0.25, t<sub>c</sub> = 35 мин). <b>EAD</b> = ∫D(P)dP (трапец, T = 2…100), хохирол 50 000 ₮/м³ (<i>сургалтын утга</i>). Критик үргэлжлэх хугацааг 10–120 минутын бороонуудаас хамгийн их үерлэлтээр сонгоно.</p>",
    safety: "Сургалтын загвар: худгийн үерлэлтийг гудамжны 2D урсгалгүйгээр, хоолойг кинематик шилжилтээр (буцах ус, даралтат урсгалгүй) тооцдог тул бодит зураг төсөлд SWMM зэрэг динамик загвар, орон нутгийн IDF ба барилгын норм дүрмийг ашиглана. Улаанбаатарт хөлдөлтийн гүн их тул шугамын гүн, хаврын хөлдүү хөрс, гэр хорооллын үнс, хог шугамыг бөглөхийг заавал тооцно; худаг, хуримтлуур савны ажилд битүү орчны аюулгүй ажиллагааг мөрдөнө.",
    steps: ["Шугамын тооцооны давтагдах хугацаа T_d ба IDF муруйг сонгоно", "Рационал аргаар хоолой бүрийн t_c, i, Q-г тооцож Маннингаар диаметр сонгоно", "Тооцооны бороог оруулж хоолойн ачаалал, худгийн үерлэлтийг ажиглана", "Хотжилт, хөлдүү хөрс, уур амьсгал, бөглөрлийн нөлөөг шалгана", "Ногоон дэд бүтэц ба хуримтлуур савыг нэмж гаргалгааг Q₀ хүртэл бууруулна", "T = 2…100 жилийн хувилбараар үерийн эрсдэл ба EAD-ийг тооцно"],
    params: [
      { k: "td", n: "Шугамын тооцооны T_d", opts: [["2", "2 жил"], ["5", "5 жил"], ["10", "10 жил"]], v: "5" },
      { k: "sz", n: "Шугам", opts: [["des", "Шинэ төсөл (Маннингаар сонгох)"], ["ex", "Одоо байгаа (нарийн)"]], v: "des" },
      { k: "mat", n: "Хоолойн материал", opts: Object.keys(MAT).map((m) => [m, `${MAT[m][0]}, n = ${MAT[m][1]}`]), v: "conc" },
      { k: "rp", n: "Борооны давтагдах хугацаа T", opts: TS.map((t) => [t, `${t} жил`]), v: "10" },
      { k: "dur", n: "Борооны үргэлжлэх хугацаа D", u: "мин", min: 10, max: 180, step: 5, v: 30 },
      { k: "cf", n: "Уур амьсгалын өсгөлт CF", u: "×", min: 1, max: 1.5, step: 0.05, v: 1 },
      { k: "urb", n: "Гэр хорооллын нягтралжилт", u: "%", min: 0, max: 60, step: 5, v: 0 },
      { k: "froz", n: "Хаврын хөлдүү хөрс", bool: true, v: false },
      { k: "blk", n: "Гэр хорооллын шугам бөглөрөлт", u: "%", min: 0, max: 80, step: 5, v: 0 },
      { k: "pp", n: "Нэвчүүлэх хучилт", u: "% замын", min: 0, max: 80, step: 5, v: 0 },
      { k: "gr", n: "Ногоон дээвэр", u: "% дээврийн", min: 0, max: 80, step: 5, v: 0 },
      { k: "bio", n: "Борооны цэцэрлэг", u: "мм", min: 0, max: 30, step: 1, v: 0 },
      { k: "vt", n: "Хуримтлуур савны эзэлхүүн", u: "м³", min: 0, max: 8000, step: 250, v: 0 },
      { k: "od", n: "Савны гаргалгааны нүх d", u: "мм", min: 200, max: 1000, step: 25, v: 500 },
      { k: "cv", n: "График", opts: [["hyd", "Гидрограф"], ["idf", "IDF муруй"], ["risk", "Эрсдэл: хохирол – магадлал"]], v: "hyd" },
    ],
    actions: [{ k: "rain", n: "Бороо оруулах", pri: true, icon: "play" }, { k: "size", n: "Рационал аргын тооцоо", icon: "route" }, { k: "lid", n: "LID ба сав харьцуулах", icon: "board" }, { k: "risk", n: "Үерийн эрсдэл T = 2…100", icon: "target" }],
    chart: { x: "Хугацаа t, мин", y: "Q, м³/с", type: "line", series: [{ n: "Q" }] },
    cols: ["Хувилбар", "T, жил", "D, мин", "CF", "C_жин", "Q сав руу, м³/с", "Q гол руу, м³/с", "Q₀, м³/с", "Үерлэсэн, м³", "Сав h_max, м", "Халилт, м³", "max Q/Q_д"],
    view: { pos: [0.3, 8.4, 11.4], target: [0.3, 0.7, -0.2] },
    reset() { stopRun(); pkey = ""; refresh(); X.result(null); },
    onParam(k) { if (k === "cv") { setChart(); return; } stopRun(); refresh();
      X.step(k === "td" || k === "sz" || k === "mat" ? 1 : k === "rp" || k === "dur" ? 2 : k === "cf" || k === "urb" || k === "froz" || k === "blk" ? 3 : 4); },
    onAction(k) {
      if (k === "rain") { if (an >= 0) return; an = 0; X.act("rain", { n: "Бороо орж байна…", on: true }); if (P.cv !== "hyd") { X.setParam("cv", "hyd"); setChart(); } X.step(2); }
      else if (k === "size") { const d = Dz, o = R.o, bad = d.v.map((v, i) => [v, i]).filter(([v]) => v < 0.7 || v > MAT[o.mat][2]);
        X.result(`<b>Рационал аргын хүснэгт (T<sub>d</sub> = ${o.Td} жил, ${MAT[o.mat][0]}):</b> ${d.D.map((D, i) => `P${i + 1} ${PN[i]}: ΣA = ${nf(d.AA[i], 1)} га, t<sub>c</sub> = ${nf(d.tc[i], 1)} мин, i = ${nf(d.I[i], 1)} мм/ц, Q = ${nf(d.Q[i], 2)} м³/с → D<sub>шаард</sub> = ${nf(d.Dr[i], 0)} мм, D = ${D} мм, v = ${nf(d.v[i], 2)} м/с`).join("; ")}. ` +
          (o.sz === "ex" ? `Одоо байгаа шугамын Q<sub>тооц</sub>/Q<sub>д</sub>: ${d.Q.map((q, i) => `P${i + 1} ${nf(q / d.Qf[i], 2)}`).join(", ")} — 1-ээс их хоолойг өргөтгөх шаардлагатай. ` : "Диаметрийг урсгалын дагуу нарийсгаагүй. ") +
          (bad.length ? `Хурдны шаардлага хангаагүй: ${bad.map(([v, i]) => `P${i + 1} ${nf(v, 2)} м/с`).join(", ")}.` : `Бүх хоолойн хурд 0.7–${MAT[o.mat][2]} м/с мужид.`)); X.step(1); }
      else if (k === "lid") { stopRun(); const o = opt(), Z = { pp: 0, gr: 0, bio: 0 }, Lc = o.pp + o.gr > 0 || o.bio > 0 ? { pp: o.pp, gr: o.gr, bio: o.bio } : { pp: 0.4, gr: 0.3, bio: 15 }, V = o.vt > 0 ? { vt: o.vt, od: o.od } : { vt: 5000, od: 450 };
        const rs = [["Уламжлалт", { ...o, ...Z, vt: 0 }], ["Ногоон дэд бүтэц", { ...o, ...Lc, vt: 0 }], ["Хуримтлуур сав", { ...o, ...Z, ...V }], ["LID + сав", { ...o, ...Lc, ...V }]].map(([n, c]) => { const r = crit(c, Dz); row(r, n); return [n, r]; }), Q0 = q0(o.T);
        X.result(`<b>T = ${o.T} жил, критик бороогоор харьцуулалт</b> (нэвчүүлэх хучилт ${Math.round(Lc.pp * 100)} %, ногоон дээвэр ${Math.round(Lc.gr * 100)} %, борооны цэцэрлэг ${Lc.bio} мм; сав ${grp(V.vt)} м³, нүх ${V.od} мм; Q₀ = ${nf(Q0, 2)} м³/с): ` +
          rs.map(([n, r]) => `${n} — Q гол руу ${nf(r.qoMx, 2)} м³/с (D<sub>кр</sub> = ${r.Dq} мин)${r.spill > 1 ? `, халилт ${grp(r.spill)} м³` : ""}, үерлэсэн ${grp(r.flood)} м³${r.flood > 1 ? ` (D<sub>кр</sub> = ${r.o.D} мин)` : ""}`).join("; ") + ". " +
          (rs.filter(([, r]) => r.qoMx <= Q0 * 1.02 && r.flood < 1).map(([n]) => n).join(", ") || "Аль ч хувилбар Q₀ ба үерлэлтгүй байх шаардлагыг хангаагүй — сав эсвэл LID-ийг нэмэгдүүл") + (rs.some(([, r]) => r.qoMx <= Q0 * 1.02 && r.flood < 1) ? " нь гол руу Q₀-оос ихгүй, үерлэлтгүй байх шаардлагыг хангав." : "."));
        X.step(4); }
      else if (k === "risk") { stopRun(); RK = null; const K = risk(); K.cur.forEach((r) => row(r)); X.setParam("cv", "risk"); setChart();
        X.result(`<b>Үерийн эрсдэл (${tag(R.o)}):</b> критик бороогоор хохирол ${TV.map((T, k) => `T = ${T} — ${nf(dmg(K.cur[k]), 1)}`).join(", ")} сая ₮. <b>EAD</b> = ${nf(K.eC, 1)} сая ₮/жил; LID ба савгүй уламжлалт шугамд ${nf(K.eB, 1)} сая ₮/жил` +
          (K.eB > K.eC + 0.05 ? ` — арга хэмжээ жилд ${nf(K.eB - K.eC, 1)} сая ₮-ийн хохирлоос сэргийлнэ (30 жилд ${grp((K.eB - K.eC) * 30)} сая ₮, хөнгөлөлтгүй).` : ". Ногоон дэд бүтэц эсвэл сав нэмж хувилбаруудыг харьцуул.")); X.step(5); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!R) return; const r = R, { live, s } = cur();
      if (an >= 0) { const s0 = Math.floor(an); an += dt * r.ns / 14; if (Math.floor(an) !== s0) dirtyV = dirtyS = true; if (P.cv === "hyd" && g5(dt)) plotH(Math.floor(an)); if (an >= r.ns) { an = -1; X.act("rain", { n: "Бороо оруулах", on: false }); dirtyV = dirtyS = true; done(); } }
      const raining = live && (s + 1) / 2 <= r.o.D, m = raining ? Math.round(NR * clamp(r.i / 90, 0.25, 1)) : 0;
      if (m) { const a = rain.a; for (let k = 0; k < m; k++) { a[k * 3 + 1] -= dt * 7; if (a[k * 3 + 1] < 0.25) a[k * 3 + 1] = 4.6; } } rain.upd(m);
      const fa = flow.a; for (let k = 0; k <= NP; k++) { const rt = k < NP ? (live ? r.rat[s * NP + k] : r.rmx[k]) : clamp((live ? r.qo[s] : r.qoMx) / 3, 0, 1); ph[k] = (ph[k] + dt * (0.04 + 0.22 * clamp(rt, 0, 1.2))) % 1; const nv = Math.round(FPN * clamp(rt, 0, 1));
        for (let j = 0; j < FPN; j++) { const q = (k * FPN + j) * 3; if (j < nv) { CV[k].getPointAt((j / FPN + ph[k]) % 1, fp); fa[q] = fp.x; fa[q + 1] = fp.y + 0.05; fa[q + 2] = fp.z; } else { fa[q] = 0; fa[q + 1] = -5; fa[q + 2] = 0; } } }
      flow.upd();
      if (dirtyV && g12(dt)) { dirtyV = false; vis(); }
      if (dirtyS && g8(dt)) drawScr();
    },
    read() { if (!R) return []; const r = R, { live, s } = cur(), pv = live ? Array.from({ length: NP }, (_, k) => r.pond[s * NP + k]).reduce((a, b) => a + b, 0) : r.flood;
      return [["t", live ? nf((s + 1) / 2, 1) : "оргил", live ? "мин" : ""], ["i", nf(r.i, 1), "мм/ц"], ["Q сав руу", nf(r.qin[s], 2), "м³/с"], ["Q гол руу", nf(live ? r.qo[s] : r.qoMx, 2), "м³/с"], ["Q₀", nf(q0(r.o.T), 2), "м³/с"], ["Сав h", nf(live ? r.h[s] : r.hmax, 2), "м"], ["Үерлэлт", grp(pv), "м³"], ["max Q/Q_д", nf(Math.max(...r.rmx), 2), ""]]; },
    busy: () => an >= 0,
    snap: () => ({ an: r2(an, 1) }),
    load(s) { if (!s) return; refresh(); const a = num(s.an, -1, 1e4, -1); an = a >= 0 && R ? Math.min(a, R.ns - 1) : -1; dirtyV = dirtyS = true; },
    dispose() { pm.dispose(); },
  };
};

L.sim("enve", (X, mode, sub) => (M[mode] || M.wq)(X, sub));
})();
