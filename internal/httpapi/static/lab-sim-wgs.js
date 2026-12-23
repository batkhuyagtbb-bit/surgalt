/* surgalt.mn — лабораторийн хөдөлгүүр «wgs»: Вагон судлал 1–5 (ангилал «wagonsci»; их сургуулийн «Вагон ба вагоны аж ахуй» хөтөлбөрийн
   лабораторийн түвшин, 1520 мм цариг). Норм гэж тэмдэглээгүй тоон утга бүр — СУРГАЛТЫН УТГА (албан ёсны баримт бичиг биш).
   body  — вагоны рам: хагас вагон 12-132 / битүү вагоны рамын эд анги (төв, шкворневая, төгсгөлийн, хөндлөн дам нуруу, тулгуур,
           пятник, скользун); төв дам нурууг 2 тулгууртай консолтой дам нуруу гэж M(x), σ = N/A + M/W (I/III горим), дулааны
           зураглал, хотойлт; тэрэг ба тэнхлэгийн ачаалал, таарын коэффициент, уртын нэгжийн ачаалал, хамгийн аюултай огтлол
   pass  — зорчигчийн вагон: купе 36 / плацкарт 54 / нийтийн 81 / СВ 18; зорчигчид ногдох талбай, суудалд ногдох таар; яаралтай гаргалтын
           агент-загвар (коридорын дараалал, хаалганы нэвтрүүлэх чадвар, хаалттай хаалга, утаа, аврах цонх, үйлчлэгчийн чиглүүлэлт)
   frt   — ачааны вагон: битүү / хагас / тавцант / цистерн × 6 ачаа (нягт) — даац ба эзэлхүүний хязгаар, техникийн норм, хүндийн төвийн
           өндөр ≤ 2300 мм, дагуу/хөндлөн шилжилтийг жинлэлтээр тогтоож засах, шийдвэр
   bogie — тэрэг 18-100, дугуйн хос Ø957: цариг, дотор талын зай 1440±3, гребень, завсар; Клингел λ = 2π√(r·s/(2γ)), f = v/λ, синусан
           хөдөлгөөн (сургалтын эгзэгтэй хурд); муруйд тэрэг эргэх өнцөг, довтлох өнцөг, радиусын зөрүүгээс дугуйн гулсалт
   susp  — пүрш, унтраагуурын стенд: пресс F–f → c, багц (зэрэгцээ), f_ст = P/c, f₀ = (1/2π)√(g/f_ст), үрэлтийн шаантагны гистерезис,
           гидравлик амортизаторын F(v), нэг чөлөөт хэмжээст унтралттай хэлбэлзэл x(t); seed-ээр гэмтэлтэй пүрш ба амортизатор
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (вагоныг масштабтай диорамаар). Кадр бүрд геометр, материал үүсгэхгүй; давтагдах
   биет — InstancedMesh; санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap/load-д хадгална); канвас ≤ 10 Гц. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, GR = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const oneOf = (v, list, d) => list.includes(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v), s = a.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); return (v < 0 && +s ? "−" : "") + s; };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ck = (b) => (b ? "✓" : "✗");
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const isLow = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
let SEQ = 0;
const newSeed = () => ((Math.imul((Date.now() % 1e9) | 0, 2654435761 | 0) ^ Math.imul(++SEQ, 40503)) >>> 0) || 1;
const vis = (o, on) => o.traverse((m) => { m.visible = on; }); // raycast нь зөвхөн mesh-ийн өөрийн visible-ийг шалгадаг

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null;
const _e = T ? new T.Euler() : null, UPV = T ? new T.Vector3(0, 1, 0) : null, _a = T ? new T.Vector3() : null, _b = T ? new T.Vector3() : null, _c3 = T ? new T.Vector3() : null;
function imesh(X, geo, mt, n, parent, col) {
  const N = Math.max(1, n), m = new T.InstancedMesh(geo, mt, N); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m);
  for (let i = 0; i < N; i++) hide(m, i);
  if (col) { const c = X.col(col); for (let i = 0; i < N; i++) m.setColorAt(i, c); }
  return m;
}
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function put3(im, i, x, y, z, sx, sy, sz, rx, ry, rz) { _e.set(rx, ry, rz, "YZX"); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
const cylG = (r, h, x = 0, y = 0, z = 0, seg = 12, r2) => { const g = new T.CylinderGeometry(r, r2 ?? r, h, seg); g.translate(x, y + h / 2, z); return g; };
const cylZG = (r, len, seg = 20) => new T.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2); // z тэнхлэгийн дагуу, төвтэй
function mergeG(gs) {
  gs = gs.filter(Boolean); let nv = 0, ni = 0; for (const g of gs) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni); let ov = 0, oi = 0;
  for (const g of gs) {
    const n = g.attributes.position.count; pos.set(g.attributes.position.array, ov * 3); nor.set(g.attributes.normal.array, ov * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, ov * 2);
    if (g.index) { const a = g.index.array; for (let k = 0; k < a.length; k++) idx[oi + k] = a[k] + ov; oi += a.length; } else { for (let k = 0; k < n; k++) idx[oi + k] = ov + k; oi += n; }
    ov += n; g.dispose();
  }
  const m = new T.BufferGeometry(); m.setAttribute("position", new T.BufferAttribute(pos, 3)); m.setAttribute("normal", new T.BufferAttribute(nor, 3));
  m.setAttribute("uv", new T.BufferAttribute(uv, 2)); m.setIndex(new T.BufferAttribute(idx, 1)); return m;
}
// a→b хоёр цэгийн хоорондох тэгш өнцөгт дам (w — хэвтээ перпендикуляр, h — нөгөө перпендикуляр)
function beamG(a, b, w, h) {
  _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const Ln = _a.length(); if (Ln < 1e-5) return null; _a.multiplyScalar(1 / Ln);
  _c3.crossVectors(_a, UPV); if (_c3.lengthSq() < 1e-8) _c3.set(0, 0, 1); _c3.normalize(); _b.crossVectors(_c3, _a).normalize();
  const g = new T.BoxGeometry(Ln + 0.002, h, w); _m4.makeBasis(_a, _b, _c3); g.applyMatrix4(_m4); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g;
}
// сум (хүч): гол + үзүүр, урт ба чиглэлийг тохируулна (геометр нэг удаа)
function arrow(X, hex, r = 0.03, parent) {
  const g = new T.Group(), m = own(X, hex, { e: hex, ei: 0.45, r: 0.4 });
  const sh = new T.Mesh(cylG(r, 1), m), hd = new T.Mesh(new T.ConeGeometry(r * 2.6, 1, 14), m); g.add(sh, hd); (parent || X.g).add(g);
  return { g, m, set(x, y, z, dx, dy, dz, len) {
    const l = Math.max(1e-3, len); g.position.set(x, y, z); _v.set(dx, dy, dz); if (_v.lengthSq() < 1e-9) _v.set(0, 1, 0); _v.normalize(); g.quaternion.setFromUnitVectors(UPV, _v);
    const hl = Math.min(l * 0.4, r * 7); sh.scale.set(1, Math.max(1e-3, l - hl), 1); hd.scale.set(1, hl, 1); hd.position.y = l - hl / 2; g.visible = len > 1e-3; } };
}
// пүрш (мушгиа хоолой): суурь y = 0, өндөр H, дундаж радиус R, утасны радиус rw, ороодос n (2 үзүүр хавтгай)
function helixGeo(R, rw, H, n, seg = 6) {
  const pts = [], N = Math.max(24, Math.round(n * 18)), e = 0.55 / n;
  for (let i = 0; i <= N; i++) { const t = i / N, y = t < e ? rw : t > 1 - e ? H - rw : rw + (H - 2 * rw) * (t - e) / (1 - 2 * e), a = TAU * n * t; pts.push(new T.Vector3(R * Math.cos(a), y, R * Math.sin(a))); }
  return new T.TubeGeometry(new T.CatmullRomCurve3(pts), N * 2, rw, seg, false);
}
// өнгөний шкал: [[t, "#hex"], …] → (t, out) → THREE.Color
function scale(X, stops) { const cs = stops.map(([t, h]) => [t, X.col(h)]); return (t, out) => { t = fin(t); if (t <= cs[0][0]) return out.copy(cs[0][1]);
  for (let i = 1; i < cs.length; i++) if (t <= cs[i][0]) return out.copy(cs[i - 1][1]).lerp(cs[i][1], (t - cs[i - 1][0]) / (cs[i][0] - cs[i - 1][0])); return out.copy(cs[cs.length - 1][1]); }; }
// зам: төмөр (толгой y = y), дэр (InstancedMesh), балласт — x0..x1 (дм), S — дм/м
function trackLite(X, x0, x1, S, y, zc = 0) {
  const Ln = x1 - x0, cx = (x0 + x1) / 2, rh = 0.18 * S, gs = [];
  for (const s of [-1, 1]) {
    const z = zc + s * 0.7975 * S;
    gs.push(boxG(Ln, 0.05 * S, 0.075 * S, cx, y - 0.05 * S, z), boxG(Ln, 0.1 * S, 0.018 * S, cx, y - 0.15 * S, z), boxG(Ln, 0.03 * S, 0.15 * S, cx, y - rh, z));
  }
  const rail = new T.Mesh(mergeG(gs), X.mat("#9ca3af", { m: 0.85, r: 0.3 })); X.g.add(rail);
  const n = Math.max(2, Math.round(Ln / (0.55 * S))), sl = imesh(X, boxG(1, 1, 1), X.mat("#6b4f3a", { r: 0.9 }), n);
  for (let i = 0; i < n; i++) put(sl, i, x0 + (i + 0.5) * Ln / n, y - rh - 0.15 * S, zc, 0.25 * S, 0.15 * S, 2.75 * S); U(sl);
  const bal = X.box(Ln + 0.4, Math.max(0.02, y - rh - 0.12 * S), 3.6 * S, X.mat("#9b9486", { r: 0.95 })); X.add(bal, cx, 0, zc);
  return { rail, sl, bal };
}
// Тэрэг 18-100 (хялбаршуулсан, метрээр; төмөр замын толгой y = 0, тэрэгний төв = 0): {g, ws[2], bol, sf[2], spr[]}
function bogie18(X, o = {}) {
  const mt = { st: X.mat("#9ca3af", { m: 0.8, r: 0.35 }), wh: X.mat("#4b5563", { m: 0.7, r: 0.4 }), cast: X.mat(o.cast || "#3f3f46", { m: 0.35, r: 0.6 }),
    pt: X.mat("#27272a", { r: 0.6 }), sp: X.mat("#64748b", { m: 0.6, r: 0.4 }) };
  const g = new T.Group(), ws = [], sf = [], spr = [];
  const wG = mergeG([cylZG(0.4785, 0.13, 30), cylZG(0.5065, 0.03, 30).translate(0, 0, -0.05), cylZG(0.16, 0.2, 16)]);
  for (const ax of [-0.925, 0.925]) {
    const w = new T.Group(); w.position.set(ax, 0.4785, 0); g.add(w); ws.push(w);
    w.add(new T.Mesh(cylZG(0.085, 2.21, 14), mt.st));
    for (const s of [-1, 1]) { const wh = new T.Mesh(wG, mt.wh); wh.position.z = s * 0.785; if (s < 0) wh.rotation.y = Math.PI; w.add(wh);
      const sp = new T.Mesh(boxG(0.06, 0.012, 0.02, 0, 0.3), mt.st); sp.position.z = s * 0.86; w.add(sp); }
    for (const s of [-1, 1]) { const bx = new T.Mesh(cylZG(0.17, 0.23, 18), mt.pt); bx.position.set(ax, 0.4785, s * 1.025); g.add(bx); }
  }
  const sfG = () => mergeG([boxG(1.9, 0.1, 0.16, 0, 0.73), boxG(0.42, 0.1, 0.16, -1.04, 0.62), boxG(0.42, 0.1, 0.16, 1.04, 0.62),
    beamG([-0.86, 0.66, 0], [-0.3, 0.26, 0], 0.16, 0.1), beamG([0.86, 0.66, 0], [0.3, 0.26, 0], 0.16, 0.1), boxG(0.62, 0.04, 0.42, 0, 0.24),
    boxG(0.06, 0.5, 0.16, -0.29, 0.26), boxG(0.06, 0.5, 0.16, 0.29, 0.26), boxG(0.1, 0.24, 0.16, -1.2, 0.5), boxG(0.1, 0.24, 0.16, 1.2, 0.5)]);
  for (const s of [-1, 1]) { const f = new T.Mesh(sfG(), mt.cast); f.position.z = s * 1.018; g.add(f); sf.push(f); }
  const bol = new T.Group(); g.add(bol);
  bol.add(new T.Mesh(mergeG([boxG(0.42, 0.22, 2.1, 0, 0.56), cylG(0.2, 0.035, 0, 0.78, 0, 28), boxG(0.22, 0.06, 0.16, 0, 0.78, -0.762), boxG(0.22, 0.06, 0.16, 0, 0.78, 0.762)]), mt.cast));
  if (o.springs !== false) {
    const SP = [[-0.185, 0], [0, 0], [0.185, 0], [-0.095, -0.12], [0.095, -0.12], [-0.095, 0.12], [0.095, 0.12]];
    const sG = o.helix ? helixGeo(0.08, 0.015, 1, 5, 6) : cylG(0.085, 1, 0, 0, 0, 14);
    for (const s of [-1, 1]) for (const [x, z] of SP) { const m = new T.Mesh(sG, mt.sp); m.position.set(x, 0.28, s * 1.018 + z); m.scale.y = 0.28; g.add(m); spr.push(m); }
  }
  return { g, ws, sf, bol, spr, mt };
}
/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function line2(c, pts, col, lw = 2, dash) {
  c.strokeStyle = col; c.lineWidth = lw; c.setLineDash(dash || []); c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); c.setLineDash([]);
}
// манометр (зүүтэй): {g, set(v)}
function gauge(X, o = {}) {
  const r = o.r || 0.3, lo = o.min ?? 0, hi = o.max ?? 10, st = o.step || (hi - lo) / 5, g = new T.Group();
  const body = X.cyl(r, r, 0.12, o.body || "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const [cv, c] = canvas(256, 256); c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const ang = (v) => (-135 + 270 * (v - lo) / (hi - lo)) * D2R;
  if (o.red != null) { c.strokeStyle = "#ef4444"; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 108, ang(o.red) - Math.PI / 2, ang(hi) - Math.PI / 2); c.stroke(); }
  for (let v = lo; v <= hi + 1e-9; v += st / 5) {
    const a = ang(v), maj = Math.abs((v - lo) / st - Math.round((v - lo) / st)) < 1e-6, l = maj ? 20 : 10;
    c.strokeStyle = "#111827"; c.lineWidth = maj ? 3 : 1.4; c.beginPath();
    c.moveTo(Math.sin(a) * 116, -Math.cos(a) * 116); c.lineTo(Math.sin(a) * (116 - l), -Math.cos(a) * (116 - l)); c.stroke();
  }
  c.font = F(22, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = lo; v <= hi + 1e-9; v += st) { const a = ang(v); c.fillText(String(+v.toFixed(2)), Math.sin(a) * 80, -Math.cos(a) * 80); }
  c.font = F(19, 800); c.fillStyle = "#334155"; c.fillText(o.unit || "", 0, 46); if (o.title) { c.font = F(17, 700); c.fillText(o.title, 0, 72); }
  const face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.063; g.add(face);
  const ng = new T.BoxGeometry(0.02, r * 0.8, 0.006); ng.translate(0, r * 0.3, 0); const n1 = new T.Mesh(ng, X.mat("#dc2626", { r: 0.4 })); n1.position.z = 0.072; g.add(n1);
  return { g, set(v) { n1.rotation.z = -ang(clamp(fin(v, lo), lo - 0.02 * (hi - lo), hi * 1.04)); } };
}

const M = {};

/* ======================= body — вагоны рам: эд анги, ачааллын тохиолдол, M(x), σ(x) ======================= */
const BCAR = {
  g: { n: "Хагас вагон 12-132", P: 69.5, T: 24.0, Lf: 12.7, Lc: 13.92, b: 8.65, Wd: 3.13, H: 2.06, fl: 1.12, np: 8, roof: false, c: "#9a3412" },
  b: { n: "Битүү вагон (120 м³)", P: 68.0, T: 25.0, Lf: 13.87, Lc: 14.73, b: 10.0, Wd: 3.2, H: 2.79, fl: 1.28, np: 9, roof: true, c: "#7c2d12" },
};
const MBG = 4.8, AS = 0.0200, WS = 2.0e-3, ETA = 0.30, KDV = 0.30, SIGA = { 1: 290, 3: 165 }, EIS = 2.06e11 * 3.1e-4, AXN = 23.5, QLN = 10.5, DRN = 10;
const BMEM = [
  ["Төв (хребтовая) дам нуруу", "вагоны төвөөр дагуу явна: автомат холбогчоос ирэх татах, шахах хүчийг бүхэлд нь дамжуулж, босоо ачааллын нэг хэсгээр гулзайна (2 Z-профиль 310 мм)"],
  ["Шкворневая дам нуруу", "пятникийн дээрх хөндлөн дам нуруу: их биеийн босоо ачааллыг цуглуулж пятник, скользуноор тэрэгт дамжуулна"],
  ["Төгсгөлийн (концевая) дам нуруу", "рамын төгсгөлийн хөндлөн дам нуруу: цохилтын тулгуур (ударная розетка), автомат холбогчийн суурь"],
  ["Хөндлөн (поперечная) дам нуруу", "төв ба хажуугийн дам нурууг холбож шал, ачааны ачааллыг хуваарилна"],
  ["Хажуугийн дам нуруу (нижняя обвязка)", "рамын хажуугийн дагуух дам нуруу: хажуугийн хана, тулгуурын суурь"],
  ["Тулгуур (стойка)", "хажуугийн ханын босоо тулгуур: ачааны хажуугийн даралт ба ханын хүчийг рамд дамжуулна"],
  ["Пятник", "шкворневая дам нурууны доорх дугуй тулгуур: тэрэгний подпятникт сууж босоо ачааг дамжуулна, тэрэг эргэх тэнхлэг болно"],
  ["Скользун", "пятникийн хоёр талын хажуугийн тулгуур: их бие хажуу тийш хэлбийхийг хязгаарлана (завсрын нийлбэр 4–20 мм, сургалтын)"],
  ["Автомат холбогч СА-3", "татах, шахах дагуу хүчийг шингээгч аппаратаар дамжуулж төв дам нуруунд өгнө"],
  ["Тэрэг 18-100", "хоёр тэнхлэгт тэрэг: их биеийн ачааг пятник, скользуноор авч дугуйн хос руу дамжуулна"],
];
// жигд ачааллын хэсгүүд [a, b, q (кН/м)] → 2 тулгуурын (x = ∓b/2) урвал (кН)
function reac(C, loads) { const xA = -C.b / 2; let W = 0, Mo = 0; for (const [a, b, q] of loads) { const w = q * (b - a); W += w; Mo += w * ((a + b) / 2 - xA); } const RB = Mo / C.b; return [W - RB, RB]; }
// төв дам нуруу: M(x) (кН·м, зүүн талын хүчээр), σ(x) = N/A + |M|/W (МПа), хотойлт v (м, v″ = M/EI, тулгуур дээр 0)
function beamCalc(C, loads, N, NX) {
  const xA = -C.b / 2, xB = C.b / 2, L0 = -C.Lf / 2, dx = C.Lf / NX, [RA, RB] = reac(C, loads);
  const Mx = (x) => { let m = 0; if (x > xA) m += RA * (x - xA); if (x > xB) m += RB * (x - xB);
    for (const [a, b, q] of loads) { const e = Math.min(x, b); if (e > a) { const l = e - a; m -= q * l * (x - (a + l / 2)); } } return m; };
  const xs = [], Mv = [], s = [], v = [0];
  for (let i = 0; i <= NX; i++) { const x = L0 + i * dx, m = Mx(x); xs.push(x); Mv.push(m); s.push(N / AS + Math.abs(m) / (1000 * WS)); }
  let th = 0; for (let i = 1; i <= NX; i++) { const thn = th + (Mv[i - 1] + Mv[i]) * 500 / EIS * dx; v.push(v[i - 1] + (th + thn) / 2 * dx); th = thn; }
  const at = (arr, x) => { const f = clamp((x - L0) / dx, 0, NX), i = Math.min(NX - 1, Math.floor(f)); return lerp(arr[i], arr[i + 1], f - i); };
  const vA = at(v, xA), vB = at(v, xB); for (let i = 0; i <= NX; i++) v[i] -= vA + (vB - vA) * (xs[i] - xA) / (xB - xA);
  let im = 0; for (let i = 1; i <= NX; i++) if (s[i] > s[im] + 1e-9) im = i;
  return { RA, RB, xs, M: Mv, s, v, smax: s[im], xmax: xs[im], at, Mx };
}

M.body = (X) => {
  const P = X.p, S = 1.05, RT = 0.24, EXG = 15, NS = 56, NX = 200, NA = 12, low = isLow();
  let sel = -1, seen = 0, found = false, didI = false, didConc = false, nrec = 0, R = null, tA = 0;
  const heat = scale(X, [[0, "#1d4ed8"], [0.45, "#16a34a"], [0.75, "#eab308"], [0.92, "#f97316"], [1.0, "#dc2626"], [1.35, "#7f1d1d"]]), tc = new T.Color();
  const popc = (m) => { let n = 0; for (let i = 0; i < BMEM.length; i++) if (m & (1 << i)) n++; return n; };
  /* ---- 3D: зам, вагонууд ---- */
  X.add(X.box(16.6, 0.04, 5.0, "#d6d0c4", { r: 0.95 }), 0, -0.04, 0);
  trackLite(X, -8.1, 8.1, S, RT);
  const cg = new T.Group(); cg.position.y = RT; cg.scale.setScalar(S); X.g.add(cg);
  const mFr = X.mat("#334155", { m: 0.45, r: 0.5 }), mSt = X.mat("#71717a", { m: 0.7, r: 0.35 });
  const sill = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.45, m: 0.3 }), NS, cg, "#2563eb"); X.tag(sill, BMEM[0][0] + " — өнгө: σ/[σ] (хүчдэлийн зураглал)", () => selPart(0));
  const hl = imesh(X, new T.BoxGeometry(1, 1, 1), own(X, "#facc15", { op: 0.32, e: "#facc15", ei: 0.6 }), 24, cg); hl.renderOrder = 6;
  function buildCar(k) {
    const C = BCAR[k], grp = new T.Group(), y0 = C.fl - 0.31, W2 = C.Wd / 2, hb = BMEM.map(() => []), shell = []; cg.add(grp);
    const mk = (geo, m, i) => { const me = new T.Mesh(geo, m); grp.add(me); if (i != null) X.tag(me, BMEM[i][0], () => selPart(i)); return me; };
    const hbx = (i, ...b) => hb[i].push(b);
    for (const s of [-1, 1]) { const x = s * C.b / 2;
      mk(boxG(0.5, 0.31, C.Wd - 0.12, x, y0), mFr, 1); hbx(1, x, y0 + 0.155, 0, 0.58, 0.38, C.Wd - 0.04);
      mk(cylG(0.15, y0 - 0.8, x, 0.8, 0, 20), mSt, 6); hbx(6, x, (y0 + 0.8) / 2, 0, 0.38, y0 - 0.74, 0.38);
      for (const z of [-0.762, 0.762]) { mk(boxG(0.22, 0.07, 0.16, x, y0 - 0.07, z), mSt, 7); hbx(7, x, y0 - 0.035, z, 0.3, 0.13, 0.24); } }
    for (const s of [-1, 1]) { const x = s * (C.Lf / 2 - 0.1); mk(boxG(0.2, 0.31, C.Wd, x, y0), mFr, 2); hbx(2, x, y0 + 0.155, 0, 0.28, 0.38, C.Wd + 0.08); }
    for (const x of [-2.9, -1.4, 1.4, 2.9].map((v) => v * C.b / 8.65)) { mk(boxG(0.14, 0.24, C.Wd - 0.12, x, y0 + 0.07), mFr, 3); hbx(3, x, y0 + 0.19, 0, 0.22, 0.3, C.Wd - 0.04); }
    for (const s of [-1, 1]) { mk(boxG(C.Lf, 0.22, 0.12, 0, y0 + 0.09, s * (W2 - 0.06)), mFr, 4); hbx(4, 0, y0 + 0.2, s * (W2 - 0.06), C.Lf + 0.08, 0.3, 0.2); }
    const pl = []; for (let i = 0; i < C.np; i++) for (const s of [-1, 1]) pl.push([-C.Lf / 2 + (i + 0.5) * C.Lf / C.np, s]);
    const post = new T.InstancedMesh(boxG(0.12, C.H, 0.1), mFr, pl.length); grp.add(post); X.tag(post, BMEM[5][0], () => selPart(5));
    pl.forEach(([x, s], i) => { put(post, i, x, C.fl, s * (W2 - 0.02)); if (s > 0) hbx(5, x, C.fl + C.H / 2, W2 - 0.02, 0.2, C.H + 0.08, 0.18); }); U(post);
    for (const s of [-1, 1]) { const xe = C.Lf / 2, xc = C.Lc / 2;
      mk(boxG(xc - xe + 0.25, 0.12, 0.14, s * (xe + (xc - xe + 0.25) / 2 - 0.25), 1.0, 0), mSt, 8); mk(boxG(0.26, 0.3, 0.36, s * (xc - 0.13), 0.92, 0), mSt, 8);
      hbx(8, s * (xc - 0.35), 1.07, 0, 0.8, 0.4, 0.46); }
    for (const s of [-1, 1]) { const b = bogie18(X); b.g.position.x = s * C.b / 2; grp.add(b.g); X.tag(b.g, BMEM[9][0], () => selPart(9)); hbx(9, s * C.b / 2, 0.47, 0, 2.75, 0.98, 2.45); }
    const mG = own(X, C.c, { op: 0.17, side: true, r: 0.5 }), mS = X.mat(C.c, { r: 0.65, m: 0.2 });
    const sh = (geo) => { const me = new T.Mesh(geo, mG); me.renderOrder = 5; grp.add(me); shell.push(me); X.tag(me, `Их бие: ${C.n} — хана, шал`); return me; };
    sh(boxG(C.Lf, 0.04, C.Wd - 0.04, 0, C.fl - 0.04)); for (const s of [-1, 1]) { sh(boxG(C.Lf, C.H, 0.04, 0, C.fl, s * (W2 - 0.02))); sh(boxG(0.04, C.H, C.Wd, s * (C.Lf / 2 - 0.02), C.fl)); }
    if (C.roof) sh(boxG(C.Lf, 0.06, C.Wd + 0.06, 0, C.fl + C.H));
    return { grp, hb, shell, C, mG, mS };
  }
  const cars = { g: buildCar("g"), b: buildCar("b") };
  // ачаа: овоолго / ган ачаа + дэвсгэр, ачааллын сум, дагуу хүчний сум, огтлол, σ_max тэмдэг
  const mBulk = own(X, "#3f3a36", { op: 0.5, r: 0.95 }), mSteelC = X.mat("#64748b", { m: 0.75, r: 0.35 });
  const cargo = new T.Mesh(boxG(1, 1, 1), mBulk); cargo.renderOrder = 4; cg.add(cargo); X.tag(cargo, "Ачаа: c ≥ 3 м — шалаар тархсан овоолго, c < 3 м — дэвсгэр дээрх төвлөрсөн ган ачаа");
  const dun = imesh(X, boxG(1, 1, 1), X.mat("#a16207", { r: 0.8 }), 2, cg); X.tag(dun, "Дэвсгэр (подкладка): төвлөрсөн ачааг шалны илүү урт хэсэгт тараана");
  const arG = mergeG([cylG(0.035, 0.38, 0, 0.18, 0, 8), new T.ConeGeometry(0.09, 0.18, 12).rotateX(Math.PI).translate(0, 0.09, 0)]);
  const qar = imesh(X, arG, own(X, "#dc2626", { e: "#dc2626", ei: 0.4 }), NA, cg);
  const nA = [arrow(X, "#7c3aed", 0.05), arrow(X, "#7c3aed", 0.05)];
  const probe = new T.Mesh(new T.BoxGeometry(1, 1, 1), own(X, "#06b6d4", { op: 0.28, e: "#06b6d4", ei: 0.5, side: true })); probe.renderOrder = 7; cg.add(probe);
  const mx = new T.Mesh(new T.ConeGeometry(0.16, 0.36, 14).rotateX(Math.PI), own(X, "#dc2626", { e: "#ef4444", ei: 0.7 })); cg.add(mx);
  const lP = X.label("", [0, 0, 0]), lM = X.label("", [0, 0, 0]), lS = X.label("", [0, 0, 0]); lS.show(false);
  if (low) lM.show(false);

  function calc() {
    const C = BCAR[P.car] || BCAR.g, reg = P.reg === "1" ? "1" : "3", k = reg === "1" ? 1 : 1 + KDV, N = num(P.N, 0, 3.5, 1);
    const G = num(P.G, 0, 80, 0), c = clamp(num(P.c, 0.5, 14, 12.7), 0.5, C.Lf), x0 = clamp(num(P.x0, -4, 4, 0), -C.Lf / 2 + c / 2, C.Lf / 2 - c / 2), Tb = C.T - 2 * MBG;
    const full = [[-C.Lf / 2, C.Lf / 2, Tb * GR / C.Lf]]; if (G > 0) full.push([x0 - c / 2, x0 + c / 2, G * GR / c]);
    const [sA, sB] = reac(C, full), B = beamCalc(C, full.map(([a, b, q]) => [a, b, q * ETA * k]), N, NX);
    const RA = sA / GR + MBG, RB = sB / GR + MBG, xp = clamp(num(P.xp, -7, 7, 0), -C.Lf / 2, C.Lf / 2), Mp = B.Mx(xp), sp = N / AS + Math.abs(Mp) / (1000 * WS), sa = SIGA[reg];
    R = { C, reg, k, N, G, c, x0, B, RA, RB, ax: Math.max(RA, RB) / 2, dR: Math.abs(RA - RB), ql: (C.T + G) / C.Lc, Kt: C.T / C.P, sa, xp, Mp, sp, n: sa / B.smax };
  }
  function selPart(i) {
    sel = i; seen |= 1 << i; if (popc(seen) >= 5) X.step(0);
    X.note(`${BMEM[i][0]} — ${BMEM[i][1]}`); place();
  }
  function place() {
    const C = R.C, cur = cars[P.car] || cars.g, B = R.B, y0 = C.fl - 0.31;
    for (const k in cars) vis(cars[k].grp, cars[k] === cur);
    for (const m of cur.shell) { m.visible = P.shell !== "frame"; m.material = P.shell === "solid" ? cur.mS : cur.mG; }
    for (let i = 0; i < NS; i++) { const x = -C.Lf / 2 + (i + 0.5) * C.Lf / NS; put(sill, i, x, y0 + B.at(B.v, x) * EXG, 0, C.Lf / NS * 1.004, 0.31, 0.4); sill.setColorAt(i, heat(B.at(B.s, x) / R.sa, tc)); }
    U(sill);
    let top = C.fl;
    if (R.G > 0.05) { const conc = R.c < 3, Wi = C.Wd - 0.24, w = conc ? 1.6 : Wi, h = conc ? clamp(R.G / (7.85 * R.c * w), 0.12, 2.4) : clamp(R.G / (0.9 * R.c * w), 0.05, C.H + 0.3), yb = C.fl + (conc ? 0.1 : 0);
      cargo.visible = true; cargo.material = conc ? mSteelC : mBulk; cargo.scale.set(R.c - (conc ? 0.02 : 0.04), h, w); cargo.position.set(R.x0, yb, 0); top = yb + h;
      for (let j = 0; j < 2; j++) if (conc) put(dun, j, R.x0 + (j ? 1 : -1) * (R.c / 2 - 0.1), C.fl, 0, 0.16, 0.1, Wi); else hide(dun, j);
      const n = clamp(Math.round(R.c / 1.1) + 1, 2, NA); for (let i = 0; i < NA; i++) { if (i < n) put(qar, i, R.x0 - R.c / 2 + 0.1 + (R.c - 0.2) * i / (n - 1), top + 0.05, 0); else hide(qar, i); }
    } else { cargo.visible = false; hide(dun, 0); hide(dun, 1); for (let i = 0; i < NA; i++) hide(qar, i); }
    U(dun); U(qar);
    const ln = 0.38 * R.N * S, ya = RT + 1.07 * S; nA.forEach((a, j) => { const s = j ? 1 : -1, xt = s * C.Lc / 2 * S; a.set(xt + s * ln, ya, 0, -s, 0, 0, ln); });
    probe.scale.set(0.03, 1.1, C.Wd + 0.5); probe.position.set(R.xp, y0 - 0.25 + 0.55, 0);
    lP.pos[0] = R.xp * S; lP.pos[1] = RT + (y0 + 0.9) * S; lP.pos[2] = (C.Wd / 2 + 0.3) * S; lP.set(`x = ${nf(R.xp, 2)} м · σ = ${nf(R.sp, 0)} МПа`);
    mx.position.set(B.xmax, Math.max(top, C.fl) + 0.6, 0); lM.pos[0] = B.xmax * S; lM.pos[1] = RT + (Math.max(top, C.fl) + 0.85) * S; lM.pos[2] = 0; lM.set(`σmax ${nf(B.smax, 0)} МПа`);
    let n = 0; if (sel >= 0) for (const b of cur.hb[sel]) { if (n >= 24) break; put(hl, n++, b[0], b[1], b[2], b[3], b[4], b[5]); }
    for (let i = n; i < 24; i++) hide(hl, i); U(hl);
    if (sel >= 0 && cur.hb[sel].length) { const b = cur.hb[sel][0]; lS.pos[0] = b[0] * S; lS.pos[1] = RT + (b[1] + b[4] / 2 + 0.25) * S; lS.pos[2] = b[2] * S; lS.set(BMEM[sel][0]); lS.show(true); } else lS.show(false);
  }
  function chart() {
    const C = R.C, B = R.B, a = [], b = [];
    for (let i = 0; i <= NX; i += 4) { a.push([+B.xs[i].toFixed(3), +B.M[i].toFixed(1)]); b.push([+B.xs[i].toFixed(3), +B.s[i].toFixed(1)]); }
    X.chartCfg({ lines: [{ y: R.sa, n: `[σ] = ${R.sa} МПа`, c: "#dc2626" }, { x: +R.xp.toFixed(2), n: "огтлол", c: "#0891b2" }], xr: [-Math.ceil(C.Lf / 2), Math.ceil(C.Lf / 2)] });
    X.plotSet(0, a); X.plotSet(1, b);
  }
  function recalc() { calc(); place(); chart(); }
  function rec() {
    const r = R; nrec++; if (r.sp >= 0.98 * r.B.smax) found = true; if (r.reg === "1") didI = true; if (r.c <= 2 && r.G >= 5) didConc = true;
    X.row([r.reg === "1" ? "I" : "III", r.N, r.G, +r.c.toFixed(2), +r.x0.toFixed(2), +r.xp.toFixed(2), Math.round(r.Mp), Math.round(r.sp), r.sa, +(r.sa / Math.max(1, r.sp)).toFixed(2)]);
    if (nrec >= 3) X.step(2); if (didI) X.step(3); if (didConc && r.B.smax <= r.sa) X.step(4);
    X.note(r.sp >= 0.98 * r.B.smax ? `Энэ огтлол — хамгийн их хүчдэлтэй (σ = ${nf(r.sp, 0)} МПа)` : `σ = ${nf(r.sp, 0)} МПа; хамгийн их нь ${nf(r.B.smax, 0)} МПа — өөр огтлолд`);
  }
  function summary() {
    const r = R, s1 = popc(seen) >= 5, s2 = nrec >= 3, s5 = r.B.smax <= r.sa, s6 = r.ax <= AXN, s7 = r.dR <= DRN && r.ql <= QLN;
    const sc = 15 * s1 + 15 * s2 + 20 * found + 10 * didI + 15 * s5 + 10 * s6 + 10 * s7 + 5 * didConc; X.step(5);
    X.result(`<b>Рамын бат бэхийн дүгнэлт — ${sc}/100</b> (${esc(r.C.n)}, ${r.reg === "1" ? "I" : "III"} горим, N = ${nf(r.N, 1)} МН, G = ${nf(r.G, 1)} т, c = ${nf(r.c, 1)} м)<br>` +
      `${ck(s1)} Рамын эд анги таньсан: ${popc(seen)}/${BMEM.length} (≥ 5)<br>${ck(s2)} Огтлолын хэмжилт: ${nrec} (≥ 3)<br>` +
      `${ck(found)} Хамгийн аюултай огтлолыг олсон (σ ≥ 0.98·σmax)<br>${ck(didI)} I горимын (2.5–3.5 МН шахалт) тохиолдлыг шалгасан<br>` +
      `${ck(s5)} σmax = ${nf(r.B.smax, 0)} МПа (x = ${nf(r.B.xmax, 2)} м) ≤ [σ] = ${r.sa} МПа, нөөцийн коэффициент n = ${nf(r.n, 2)}<br>` +
      `${ck(s6)} Тэнхлэгийн ачаалал ${nf(r.ax, 2)} тс ≤ ${AXN} тс (норм)<br>${ck(s7)} Тэрэгний ачааллын зөрүү ${nf(r.dR, 1)} т ≤ ${DRN} т, уртын нэгжийн ачаалал ${nf(r.ql, 2)} т/м ≤ ${QLN} т/м (сургалтын)<br>` +
      `${ck(didConc)} Төвлөрсөн ачааг (c ≤ 2 м) шалгасан. Таарын коэффициент K<sub>т</sub> = ${nf(r.Kt, 3)}.`);
    return sc;
  }
  const I = {
    title: "Вагоны рам: эд анги, ачааллын тохиолдол, төв дам нурууны хүчдэл",
    goal: "Хагас вагон 12-132 (ба битүү вагон)-ы <b>рамын эд ангиудыг</b> (төв, шкворневая, төгсгөлийн, хөндлөн дам нуруу, тулгуур, пятник, скользун) таньж үүргийг тайлбарлах; босоо ачаалал " +
      "(жигд ба төвлөрсөн) ба автомат холбогчоор ирэх <b>дагуу шахалтын</b> хослолд төв дам нурууг 2 тулгууртай консолтой дам нуруу гэж <b>M(x), σ = N/A + M/W</b>-г тооцож зөвшөөрөгдөх [σ]-тай " +
      "харьцуулах; хамгийн аюултай огтлол, нөөцийн коэффициент, тэнхлэгийн ба уртын нэгжийн ачаалал, таарын коэффициентийг тодорхойлох.",
    kit: ["Хагас вагон 12-132: даац 69.5 т, таар 24 т, рамын урт 12.7 м, бааз (пятник хоорондын зай) 8.65 м, холбогчийн тэнхлэг хоорондох урт 13.92 м", "Битүү вагон (4 тэнхлэгт, 120 м³ — сургалтын " +
      "утга): даац 68 т, таар 25 т, рам 13.87 м, бааз 10.0 м", "Тэрэг 18-100 — 2 ш, тус бүр 4.8 т (сургалтын)", "Төв дам нурууны эквивалент огтлол: A = 200 см², W = 2000 см³ (2 Z-профиль 310 мм " +
      "+ хавтан, сургалтын)", "Босоо ачааллын төв дам нуруунд ногдох хувь η = 0.30 (сургалтын; үлдсэнийг хажуугийн хана, хажуугийн дам нуруу авна)", "Зөвшөөрөгдөх хүчдэл (09Г2С ган, сургалтын): " +
      "I горим 290 МПа, III горим 165 МПа", "Огтлолын гулсуур, хүчдэлийн өнгөт зураглал, хотойлтыг ×15 өсгөж харуулах"],
    theory: "<p><b>Тооцооны загвар.</b> Төв дам нуруу — пятник дээрх 2 тулгууртай (бааз b), хоёр үзүүрт a = (L<sub>р</sub> − b)/2 консолтой дам нуруу. Босоо ачаалал: их биеийн таар (таар − 2 " +
      "тэрэг) рамын уртаар жигд, ачаа G нь x<sub>0</sub> төвтэй c урттай хэсэгт жигд; төв дам нуруунд η·k<sub>д</sub> хувь ногдоно (k<sub>д</sub> = 1 — I горим, 1 + k<sub>дв</sub> = 1.3 — III " +
      "горим, сургалтын). Урвал: R<sub>2</sub> = ΣW<sub>j</sub>(x̄<sub>j</sub> − x<sub>1</sub>)/b, R<sub>1</sub> = ΣW − R<sub>2</sub>.</p>" +
      "<p><b>Гулзайлтын момент</b> M(x) = ΣR·(x − x<sub>R</sub>) − Σq<sub>j</sub>·ℓ<sub>j</sub>(x)·(x − x̄<sub>j</sub>) (огтлолын зүүн талын хүчнүүдээр; тулгуур дээр консолын сөрөг момент). " +
        "<b>Хүчдэл</b> σ(x) = N/A + |M(x)|/W — дагуу шахалт ба гулзайлтын шахалтын эслэг давхцах хамгийн муу утга. Нөөцийн коэффициент n = [σ]/σ<sub>max</sub> ≥ 1. Хотойлт v″ = M/EI (EI = 2.06·10¹¹·3.1·10⁻⁴ Н·м²).</p>" +
      "<p><b>Ачааллын горим</b> (вагоны тооцооны нормын хэлбэрээр, тоо нь сургалтын): I — маневр, мөргөлдөх, огцом хөдлөх: дагуу шахалт 2.5–3.5 МН + статик босоо; III — галт тэрэгний хөдөлгөөн: ±1.0 " +
        "МН + босоо динамик. <b>Тэнхлэгийн ачаалал</b> P<sub>0</sub> = (R + m<sub>тэрэг</sub>)/2 ≤ 23.5 тс; <b>уртын нэгжийн ачаалал</b> q = (таар + ачаа)/L<sub>холб</sub>, т/м; <b>таарын " +
        "коэффициент</b> K<sub>т</sub> = таар/даац (бага байх тусам вагон хөнгөн, үр ашигтай). Төвлөрсөн ачааг дэвсгэрээр урт хэсэгт тараах тусам M<sub>max</sub> = P·b/4 − P·c/8 буурна.</p>",
    safety: "Рамын бат бэхийн туршилтыг стенд дээр ачааллыг шат дараатайгаар өгч, тензо хэмжүүрийн заалтыг хянаж хийнэ; σ ≥ 0.9[σ] болмогц ачааллыг зогсооно. Вагоныг даацаас хэтрүүлж ачих, төвлөрсөн " +
      "хүнд ачааг дэвсгэр (подкладка)-гүйгээр шалан дээр шууд тавих, тэрэгний ачааллын зөрүүг хэтрүүлэх нь рам хагарах, вагон замаас гарах эрсдэлтэй. Вагоны доор ажиллахаас өмнө тоормослож, дугуйн " +
      "доор баган (тормозной башмак) тавина.",
    steps: ["Рамын эд ангиудыг 3D-д дарж (эсвэл «Дараагийн эд анги») нэр, үүргийг тань — 5-аас доошгүй", "Вагон, ачааны жин, байрлалыг тохируулж тэрэг, тэнхлэгийн ачаалал, таарын коэффициентийг " +
      "шалга", "III горимд огтлолын гулсуураар M, σ хэмжиж 3-аас доошгүй огтлолыг бүртгэ — хамгийн аюултай огтлолыг ол", "I горим (3.5 МН шахалт) сонгож σ ≤ [σ] эсэхийг шалгаж бүртгэ", "Ачааг 1 м-т " +
      "төвлөрүүлж (дэвсгэр), зөвшөөрөгдөх хэмжээнд оруулж бүртгэ", "«Дүгнэлт» — оноо, нөөцийн коэффициент"],
    params: [
      { k: "car", n: "Вагон", opts: [["g", "Хагас вагон 12-132"], ["b", "Битүү вагон (120 м³)"]], v: "g" },
      { k: "G", n: "Ачааны жин G", u: "т", min: 0, max: 80, step: 0.5, v: 69.5 },
      { k: "c", n: "Ачааны тархах урт c", u: "м", min: 0.5, max: 13.9, step: 0.1, v: 12.7 },
      { k: "x0", n: "Ачааны төвийн шилжилт x₀", u: "м", min: -4, max: 4, step: 0.1, v: 0 },
      { k: "reg", n: "Ачааллын горим", opts: [["3", "III — хөдөлгөөн (±1 МН, k_дв = 0.3)"], ["1", "I — маневр, мөргөлдөх (≤ 3.5 МН)"]], v: "3" },
      { k: "N", n: "Дагуу шахалт N (холбогчоор)", u: "МН", min: 0, max: 3.5, step: 0.1, v: 1 },
      { k: "xp", n: "Огтлолын байрлал x", u: "м", min: -7, max: 7, step: 0.05, v: 0 },
      { k: "shell", n: "Их бие", opts: [["glass", "Тунгалаг"], ["frame", "Зөвхөн рам"], ["solid", "Битүү"]], v: "glass" },
    ],
    actions: [{ k: "part", n: "Дараагийн эд анги", icon: "info" }, { k: "rec", n: "Огтлолыг бүртгэх", icon: "rec", pri: true }, { k: "uni", n: "Жигд ачаалал (бүтэн шал)", icon: "arrow" },
      { k: "conc", n: "Төвлөрсөн ачаа (1 м)", icon: "zap" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "x, м (вагоны төвөөс)", y: "M, кН·м · σ, МПа", type: "line", series: [{ n: "M(x), кН·м", c: "#7c3aed" }, { n: "σ(x), МПа", c: "#dc2626" }] },
    cols: ["Горим", "N, МН", "G, т", "c, м", "x₀, м", "x, м", "M, кН·м", "σ, МПа", "[σ], МПа", "n"],
    view: { pos: [2.6, 9.8, 19.2], target: [0, 1.4, 0] },
    reset() { sel = -1; seen = 0; found = didI = didConc = false; nrec = 0; recalc(); X.clearRows(); X.result(null); },
    onParam(k, v) {
      if (k === "reg") { X.setParam("N", v === "1" ? 3.5 : 1.0); }
      recalc(); if (["car", "G", "c", "x0"].includes(k)) X.step(1);
    },
    onAction(k) {
      if (k === "part") selPart((sel + 1) % BMEM.length);
      else if (k === "rec") rec();
      else if (k === "uni") { X.setParam("c", Math.min(13.9, Math.round(R.C.Lf * 10) / 10)); X.setParam("x0", 0); recalc(); X.step(1); }
      else if (k === "conc") { X.setParam("c", 1); X.setParam("x0", 0); recalc(); X.note(`Төвлөрсөн ачаа 1 м: σmax = ${nf(R.B.smax, 0)} МПа ${R.B.smax <= R.sa ? "≤" : ">"} [σ] = ${R.sa} МПа`, R.B.smax > R.sa); }
      else if (k === "chk") summary();
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); tA += dt; hl.material.opacity = 0.22 + 0.14 * Math.sin(tA * 4); for (const a of nA) a.m.emissiveIntensity = 0.3 + 0.3 * Math.abs(Math.sin(tA * 3)); },
    read() {
      const r = R; return [["Вагон", r.C.n], ["Брутто (таар + ачаа)", nf(r.C.T + r.G, 1), "т"], ["Тэрэгний ачаалал R₁ / R₂", `${nf(r.RA, 1)} / ${nf(r.RB, 1)}`, "тс"],
        ["Тэнхлэгийн ачаалал (их)", nf(r.ax, 2), `тс (≤ ${AXN})`], ["Уртын нэгжийн ачаалал", nf(r.ql, 2), "т/м"], ["Таарын коэффициент Kт", nf(r.Kt, 3)],
        ["σmax · x*", `${nf(r.B.smax, 0)} МПа · ${nf(r.B.xmax, 2)} м`], ["[σ] · нөөц n", `${r.sa} МПа · ${nf(r.n, 2)}`], ["Огтлол x: M · σ", `${nf(r.Mp, 0)} кН·м · ${nf(r.sp, 0)} МПа`]];
    },
    busy: () => false,
    snap: () => ({ sel, seen, found, didI, didConc, nrec }),
    load(s) {
      if (!s) return; sel = Math.round(num(s.sel, -1, BMEM.length - 1, -1)); seen = Math.round(num(s.seen, 0, (1 << BMEM.length) - 1, 0));
      found = s.found === true; didI = s.didI === true; didConc = s.didConc === true; nrec = Math.round(num(s.nrec, 0, 999, 0)); recalc();
    },
    dispose() {},
  };
  return I;
};

/* ======================= pass — зорчигчийн вагон: зохион байгуулалт, яаралтай гаргалтын агент-загвар ======================= */
const PLAY = {
  k: { n: "Купе", tare: 56, corr: [0.55, 1.45], open: false },
  p: { n: "Плацкарт", tare: 54, corr: [0.2, 0.85], open: true },
  o: { n: "Нийтийн", tare: 53, corr: [0.2, 0.85], open: true },
  s: { n: "СВ", tare: 57, corr: [0.55, 1.45], open: false },
};
const PX0 = -7.8, PCW = 1.95, PV0 = 1.0, PGAP = 0.6, PWIN = 0.2, PNORM = 90, PH = 0.05, PAREA = 9 * PCW * 2.9;
// зохион байгуулалт (метр; x — вагоны дагуу −11.8…11.8, z — хөндлөн −1.45…1.45): хана, тавилга, бүс, суудал
function pgeom(k) {
  const Lk = PLAY[k] || PLAY.k, [c0, c1] = Lk.corr, open = Lk.open, W = [], Fu = [], Zn = [], seats = [];
  const wall = (x0, x1, z0, z1, h = 2.0) => W.push([x0, x1, z0, z1, h]);
  wall(-11.8, 11.8, -1.5, -1.45, 2.2); wall(-11.8, 11.8, 1.45, 1.5, 0.6); wall(-11.85, -11.8, -1.5, 1.5, 2.2); wall(11.8, 11.85, -1.5, 1.5, 2.2);
  for (const x of [-10.8, 10.8, -9.8]) wall(x - 0.03, x + 0.03, -1.45, c0);
  wall(-10.8, PX0, c0 - 0.03, c0 + 0.03); wall(9.75, 10.8, c0 - 0.03, c0 + 0.03);
  for (let i = 0; i <= 9; i++) { const x = PX0 + i * PCW; wall(x - 0.03, x + 0.03, -1.45, c0 - (open ? 0.08 : 0)); }
  if (!open) for (let i = 0; i < 9; i++) { const xk = PX0 + i * PCW; wall(xk, xk + 0.625, c0 - 0.03, c0 + 0.03); wall(xk + 1.325, xk + PCW, c0 - 0.03, c0 + 0.03); }
  Zn.push([-11.8, -10.8, -1.45, 1.45, 0], [10.8, 11.8, -1.45, 1.45, 0], [-10.8, -9.8, -1.45, c0, 1], [9.75, 10.8, -1.45, c0, 1], [-9.8, PX0, -1.45, c0, 2]);
  Zn.push([-10.8, 10.8, c0, open ? c1 : 1.45, 3], [PX0, 9.75, -1.45, c0, 4]);
  if (open) Zn.push([PX0, 9.75, c1, 1.45, 4], [-10.8, PX0, c1, 1.45, 3], [9.75, 10.8, c1, 1.45, 3]);
  const bw = k === "s" ? 0.8 : 0.62;
  for (let i = 0; i < 9; i++) {
    const xk = PX0 + i * PCW, xa = xk + 0.04 + bw / 2, xb = xk + PCW - 0.04 - bw / 2, ex = xk + PCW / 2, key = "c" + i;
    Fu.push([xk + 0.04, xk + 0.04 + bw, -1.42, c0 - 0.12, 0.45], [xk + PCW - 0.04 - bw, xk + PCW - 0.04, -1.42, c0 - 0.12, 0.45], [xk + 0.8, xk + 1.15, -1.42, -1.0, 0.75]);
    const zs = k === "s" ? [-0.55] : k === "o" ? [-1.15, -0.62, -0.1] : [-1.05, -0.2];
    for (const x of [xa, xb]) for (const z of zs) seats.push({ sx: x, sz: z, ex, key });
    if (open) { Fu.push([xk + 0.08, xk + PCW - 0.08, c1 + 0.05, 1.42, 0.45]);
      const xs = k === "o" ? [xk + 0.4, xk + PCW / 2, xk + 1.55] : [xk + 0.5, xk + 1.45]; xs.forEach((x, j) => seats.push({ sx: x, sz: 1.15, ex: x, key: "s" + i + "_" + j })); }
  }
  return { W, Fu, Zn, seats, c0, c1, zc: (c0 + (open ? c1 : 1.45)) / 2, open };
}
function pexits(o) {
  const fr = clamp(0.75 + 0.025 * o.V, 0.75, 1);
  return [{ x: -11.3, s: 1, r: o.rate * fr, on: o.door !== "c1", w: false }, { x: 11.3, s: 1, r: o.rate * fr, on: o.door !== "c2", w: false },
    { x: PX0 + 2.5 * PCW, s: -1, r: PWIN * fr, on: !!o.win, w: true }, { x: PX0 + 6.5 * PCW, s: -1, r: PWIN * fr, on: !!o.win, w: true }];
}
// агентууд: 0 хариу үйлдлийн хүлээлт · 1 тасалгаанд · 2 тасалгааны хаалга руу · 3 коридорт орохыг хүлээх · 4 коридор · 5 гарцан дээр · 6 гадаа · 7 гарсан
function psInit(k, o, seed) {
  const G = pgeom(k), r = rng((seed ^ 0x9e3779b9) >>> 0), idx = G.seats.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  const n = Math.max(1, Math.round(G.seats.length * clamp(o.occ, 0, 100) / 100));
  const ag = idx.slice(0, n).sort((a, b) => a - b).map((i) => { const s = G.seats[i];
    return { x: s.sx, z: s.sz, sx: s.sx, sz: s.sz, ex: s.ex, key: s.key, dz: s.sz > G.zc ? G.c1 + 0.15 : G.c0 - 0.15, ph: 0, tr: clamp(Math.exp(Math.log(6) + 0.45 * r.g()), 1.5, 25), d: -1, to: 0, w: 0 }; });
  const fv = clamp(0.3 + 0.07 * o.V, 0.3, 1);
  return { k, o, G, ag, n, E: pexits(o), v: PV0 * fv, t: 0, ns: 0, out: 0, free: [0, 0, 0, 0], q: [0, 0, 0, 0], occ: {}, T: NaN, done: false };
}
function mv(a, tx, tz, sp) { const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz); if (d <= sp) { a.x = tx; a.z = tz; return true; } a.x += dx / d * sp; a.z += dz / d * sp; return false; }
function psStep(S, h, cb) {
  if (S.done) return; S.t += h; S.ns++;
  const A = S.ag, E = S.E, v = S.v, zc = S.G.zc;
  const lanes = E.map(() => []); for (const a of A) if (a.ph === 4 || a.ph === 5) lanes[a.d].push(a);
  for (let e = 0; e < E.length; e++) { const ln = lanes[e], ex = E[e]; ln.sort((p, q) => Math.abs(p.x - ex.x) - Math.abs(q.x - ex.x));
    for (let i = 0; i < ln.length; i++) { const a = ln[i];
      if (a.ph === 5) { if (S.t >= S.free[e]) { S.free[e] = S.t + 1 / ex.r; a.ph = 6; a.to = S.t; a.w = 0; S.out++; S.q[e]--; if (cb) cb(S, a); } continue; }
      const lead = i ? ln[i - 1] : null, dl = lead && lead.ph < 6 ? Math.abs(lead.x - ex.x) : -PGAP, d = Math.abs(a.x - ex.x);
      const nd = Math.min(d, Math.max(d - v * h, dl + PGAP, 0)); a.x = ex.x + (a.x >= ex.x ? 1 : -1) * nd; a.z = zc;
      if (nd <= 1e-4) { a.ph = 5; a.x = ex.x; } } }
  for (const a of A) {
    if (a.ph === 0) { if (S.t >= a.tr) a.ph = 1; }
    else if (a.ph === 1) { if (mv(a, a.sx + (a.ex - a.sx) * 0.7, a.sz, v * 0.6 * h) && !S.occ[a.key]) { S.occ[a.key] = 1; a.ph = 2; } }
    else if (a.ph === 2) { if (mv(a, a.ex, a.dz, v * 0.6 * h)) a.ph = 3; }
    else if (a.ph === 3) {
      let free = true; for (const b of A) if ((b.ph === 4 || b.ph === 5) && Math.abs(b.x - a.ex) < PGAP) { free = false; break; }
      if (free) { let best = -1, bv = Infinity;
        for (let e = 0; e < E.length; e++) { if (!E[e].on) continue; const dist = Math.abs(a.ex - E[e].x), val = S.o.guide ? dist / v + (S.q[e] + 1) / E[e].r : dist; if (val < bv - 1e-9) { bv = val; best = e; } }
        if (best >= 0) { a.d = best; S.q[best]++; a.ph = 4; a.x = a.ex; a.z = zc; S.occ[a.key] = 0; } } }
    else if (a.ph === 6) { if (mv(a, a.x, E[a.d].s * 2.75, 1.6 * h)) a.ph = 7; }
  }
  if (S.out >= S.n) { S.done = true; S.T = Math.max(...A.map((a) => a.to)); }
  if (S.t > 600) { S.done = true; S.T = NaN; }
}
function psRun(k, o, seed) { const S = psInit(k, o, seed); let g = 0; while (!S.done && g++ < 14000) psStep(S, PH); return S; }

M.pass = (X) => {
  const P = X.p, VX = 0.66, VZ = 1.25, VY = 0.45, Y0 = 0.34, low = isLow();
  let seed = newSeed(), S = null, run = 0, acc = 0, runs = [], cmp = false, cur = [], dirty = true;
  const opt = () => ({ occ: num(P.occ, 10, 100, 100), door: oneOf(P.door, ["both", "c1", "c2"], "both"), V: num(P.V, 2, 30, 30), rate: num(P.rate, 0.5, 1.5, 1), guide: !!P.guide, win: !!P.win });
  const lay = () => oneOf(P.lay, ["k", "p", "o", "s"], "k");
  /* ---- 3D: явах анги, шал, хана, тавилга, бүс, гарц, зорчигч ---- */
  X.add(X.box(16.4, Y0 - 0.12, 3.8, "#374151", { m: 0.3, r: 0.6 }), 0, 0.12, 0);
  const whl = imesh(X, new T.CylinderGeometry(0.2, 0.2, 0.08, 18).rotateX(Math.PI / 2), X.mat("#1f2937", { m: 0.6, r: 0.4 }), 16);
  { let i = 0; for (const xb of [-5.7, 5.7]) for (const dx of [-0.65, 0.65]) for (const s of [-1, 1]) put(whl, i++, xb + dx, 0.2, s * 1.55); U(whl); }
  X.tag(whl, "Тэрэг (зорчигчийн вагоны 2 тэнхлэгт тэрэг) — диорам");
  const flo = X.box(23.6 * VX, 0.04, 2.9 * VZ, "#e7e5e4", { r: 0.8 }); X.add(flo, 0, Y0 - 0.04, 0);
  const ZC = ["#cbd5e1", "#bae6fd", "#fde68a", "#b4534b", "#efe3cf"].map((h) => X.col(h));
  const zon = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.85 }), 12); X.tag(zon, "Бүс: саарал — тамбур, цэнхэр — ариун цэврийн өрөө, шар — үйлчлэгчийн өрөө, улаан — коридор, шаргал — тасалгаа");
  const wl = imesh(X, boxG(1, 1, 1), X.mat("#94a3b8", { r: 0.55 }), 64); X.tag(wl, "Хана, тасалгааны хаалт (дээвэргүй огтлол)");
  const fu = imesh(X, boxG(1, 1, 1), X.mat("#1e3a8a", { r: 0.7 }), 70); X.tag(fu, "Суудал / тавиур (доод), ширээ");
  const exm = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.5, e: "#ffffff", ei: 0.15 }), 4); X.tag(exm, "Гарц: тамбурын хаалга (ногоон — нээлттэй, улаан — хаалттай), аврах цонх (улбар шар — ашиглана)");
  const NMAX = 81, bodyIM = imesh(X, cylG(0.12, 0.42, 0, 0, 0, 10), own(X, "#ffffff", { r: 0.6 }), NMAX), headIM = imesh(X, new T.SphereGeometry(0.085, 10, 8), X.mat("#f2c6a0", { r: 0.7 }), NMAX);
  X.tag(bodyIM, "Зорчигч: цэнхэр — хариу үйлдэл (суудалдаа), ногоон — явж байна, улбар шар — хүлээж байна (хаалга, коридор), саарал — гарсан");
  const cond = new T.Group(); cond.add(X.cyl(0.13, 0.13, 0.46, "#dc2626"), (() => { const h = X.sphere(0.09, "#f2c6a0", { seg: 10 }); h.position.y = 0.55; return h; })());
  X.add(cond, -8.8 * VX, Y0, 1.0 * VZ); X.tag(cond, "Үйлчлэгч (проводник): зорчигчдыг ойр, сул гарц руу чиглүүлнэ");
  const smoke = X.box(23.6 * VX, 2.2 * VY, 2.9 * VZ, own(X, "#6b7280", { op: 0.3, r: 1 })); smoke.renderOrder = 8; X.add(smoke, 0, Y0, 0);
  const scr = X.screen(6.0, 1.05, { px: 1024, bg: "#0b1220" }); scr.mesh.position.set(0, 1.8, -3.0); scr.mesh.rotation.x = -0.35; X.g.add(scr.mesh);
  const back = X.box(6.2, 1.25, 0.06, "#1f2937", { r: 0.5 }); back.position.set(0, 1.15, -3.06); back.rotation.x = -0.35; X.g.add(back);
  const LB = [["Тамбур 1", -11.3, 0], ["Тамбур 2", 11.3, 0], ["Үйлчлэгч", -8.8, -0.6], ["00", -10.3, -0.6], ["00", 10.28, -0.6]];
  LB.forEach(([t, x, z], i) => { if (!low || i < 2) X.label(t, [x * VX, Y0 + 1.25, z * VZ]); });
  const cB = { 0: X.col("#2563eb"), 1: X.col("#16a34a"), 3: X.col("#f59e0b"), 6: X.col("#64748b") }, cOn = X.col("#16a34a"), cOff = X.col("#dc2626"), cW = X.col("#f97316"), cWo = X.col("#94a3b8");
  const g4 = gate(4);
  function build() {
    const G = pgeom(lay());
    G.Zn.forEach(([x0, x1, z0, z1, c], i) => { put(zon, i, (x0 + x1) / 2 * VX, Y0, (z0 + z1) / 2 * VZ, (x1 - x0) * VX, 0.012, (z1 - z0) * VZ); zon.setColorAt(i, ZC[c]); });
    for (let i = G.Zn.length; i < 12; i++) hide(zon, i);
    G.W.forEach(([x0, x1, z0, z1, h], i) => put(wl, i, (x0 + x1) / 2 * VX, Y0, (z0 + z1) / 2 * VZ, Math.max(0.02, (x1 - x0) * VX), h * VY, Math.max(0.02, (z1 - z0) * VZ)));
    for (let i = G.W.length; i < 64; i++) hide(wl, i);
    G.Fu.forEach(([x0, x1, z0, z1, h], i) => put(fu, i, (x0 + x1) / 2 * VX, Y0, (z0 + z1) / 2 * VZ, (x1 - x0) * VX, h * VY, (z1 - z0) * VZ));
    for (let i = G.Fu.length; i < 70; i++) hide(fu, i);
    U(zon); U(wl); U(fu);
  }
  function exits() {
    const E = S.E; E.forEach((e, i) => { if (e.w) put(exm, i, e.x * VX, Y0 + 0.9 * VY, e.s * 1.5 * VZ, 0.9 * VX, 1.0 * VY, 0.1); else put(exm, i, e.x * VX, Y0, e.s * 1.5 * VZ, 0.9 * VX, 2.0 * VY, 0.12);
      exm.setColorAt(i, e.w ? (e.on ? cW : cWo) : (e.on ? cOn : cOff)); }); U(exm);
    const op = clamp(0.6 * (1 - (S.o.V - 2) / 16), 0, 0.6); smoke.visible = op > 0.02; smoke.material.opacity = op; vis(cond, S.o.guide);
  }
  function axis(T) { const mu = S.E.reduce((a, e) => a + (e.on ? e.r : 0), 0), est = Math.max(S.n / Math.max(0.1, mu) + 25, fin(T, 0) + 5, 100);
    X.chartCfg({ xr: [0, 30 * Math.ceil(est * 1.15 / 30)], lines: [{ x: PNORM, n: `норм ${PNORM} с`, c: "#dc2626" }, { y: S.n, n: `N = ${S.n}`, c: "#64748b" }] }); }
  function newState() { S = psInit(lay(), opt(), seed); run = 0; acc = 0; exits(); draw(); dirty = true; axis(); }
  function draw() {
    for (let i = 0; i < NMAX; i++) { const a = S.ag[i];
      if (!a || a.ph === 7) { hide(bodyIM, i); hide(headIM, i); continue; }
      put(bodyIM, i, a.x * VX, Y0, a.z * VZ); put(headIM, i, a.x * VX, Y0 + 0.52, a.z * VZ);
      bodyIM.setColorAt(i, a.ph === 0 ? cB[0] : a.ph === 6 ? cB[6] : a.ph === 3 || a.ph === 5 ? cB[3] : cB[1]); }
    U(bodyIM); U(headIM);
  }
  const area = () => PAREA / pgeom(lay()).seats.length;
  const doorN = (d) => (d === "both" ? "2 хаалга" : d === "c1" ? "1-р хаалттай" : "2-р хаалттай");
  function onExit(St, a) { if (St === S) { X.plot(0, +St.t.toFixed(2), St.out); cur.push([+St.t.toFixed(2), St.out]); } }
  function finish() {
    const o = S.o, T = S.T, Lk = PLAY[S.k]; run = 2; axis(T);
    runs.push({ l: S.k, oc: o.occ, dc: o.door, V: o.V, g: o.guide ? 1 : 0, w: o.win ? 1 : 0, T: Number.isFinite(T) ? +T.toFixed(1) : -1 }); if (runs.length > 30) runs.shift();
    X.row([Lk.n, S.G.seats.length, S.n, +area().toFixed(2), +(Lk.tare / S.G.seats.length).toFixed(2), doorN(o.door), o.V, (o.guide ? "чиглүүлсэн" : "—") + (o.win ? ", цонх" : ""), +fin(T).toFixed(1), ck(T <= PNORM)]);
    if (o.door === "both" && o.V >= 20) X.step(1); if (o.door !== "both" && o.V <= 5) X.step(2); if (o.door !== "both" && o.V <= 5 && (o.guide || o.win)) X.step(3);
    X.note(`Гаргалт дууслаа: T = ${nf(T, 1)} с ${T <= PNORM ? "≤" : ">"} ${PNORM} с (сургалтын норм)`, !(T <= PNORM));
  }
  function start() {
    if (cur.length) X.plotSet(1, cur.slice()); X.plotSet(0, [[0, 0]]); cur = [[0, 0]];
    S = psInit(lay(), opt(), seed); run = 1; acc = 0; exits(); axis(); dirty = true; X.note("Түгшүүр! Зорчигчид хариу үйлдэл үзүүлж (≈ 6 с), гарц руу хөдөлнө");
  }
  function compare() {
    const o = opt(); for (const k of ["k", "p", "o", "s"]) { const R2 = psRun(k, o, seed), Lk = PLAY[k], ns = pgeom(k).seats.length;
      X.row([Lk.n, ns, R2.n, +(PAREA / ns).toFixed(2), +(Lk.tare / ns).toFixed(2), doorN(o.door), o.V, (o.guide ? "чиглүүлсэн" : "—") + (o.win ? ", цонх" : ""), +fin(R2.T).toFixed(1), ck(R2.T <= PNORM)]); }
    cmp = true; X.step(0); X.note("4 хувилбарыг ижил нөхцөлөөр тооцлоо — хүснэгтийг харьцуул");
  }
  function summary() {
    const W = (r) => r.dc !== "both" && r.V <= 5, last = runs[runs.length - 1];
    const s1 = cmp || new Set(runs.map((r) => r.l)).size >= 3, s2 = runs.some((r) => r.dc === "both" && r.V >= 20 && r.T >= 0 && r.T <= PNORM), s3 = runs.some(W);
    const s4 = runs.some((m) => W(m) && (m.g || m.w) && runs.some((b) => W(b) && !b.g && !b.w && b.l === m.l && m.T >= 0 && m.T < b.T)), s5 = !!last && last.T >= 0 && last.T <= PNORM, s6 = runs.length >= 4;
    const sc = 20 * s1 + 15 * s2 + 20 * s3 + 20 * s4 + 15 * s5 + 10 * s6; X.step(4);
    const Lk = PLAY[lay()], ns = pgeom(lay()).seats.length;
    X.result(`<b>Зорчигчийн вагоны дүгнэлт — ${sc}/100</b> (${esc(Lk.n)}: ${ns} суудал, ${nf(PAREA / ns, 2)} м²/суудал, таар ${nf(Lk.tare / ns, 2)} т/суудал)<br>` +
      `${ck(s1)} Хувилбаруудыг (купе, плацкарт, нийтийн, СВ) харьцуулсан<br>${ck(s2)} Хэвийн нөхцөлд (2 хаалга, утаагүй) T ≤ ${PNORM} с<br>` +
      `${ck(s3)} Хүнд нөхцөлийг (нэг хаалга хаалттай, харагдах зай ≤ 5 м) туршсан<br>${ck(s4)} Арга хэмжээ (чиглүүлэлт / аврах цонх) хүнд нөхцөлд T-г бууруулсан<br>` +
      `${ck(s5)} Сүүлийн туршилт: T = ${last ? (last.T >= 0 ? nf(last.T, 1) + " с" : "—") : "—"} ≤ ${PNORM} с<br>${ck(s6)} Гаргалтын туршилт: ${runs.length} (≥ 4)`);
    return sc;
  }
  const I = {
    title: "Зорчигчийн вагон: зохион байгуулалт ба яаралтай гаргалт",
    goal: "Купе (9 тасалгаа × 4 = 36), плацкарт (54), нийтийн (81), СВ (18) вагоны <b>дотоод зохион байгуулалт</b>-ыг (тасалгаа, коридор, 2 тамбур, үйлчлэгчийн өрөө, 2 ариун цэврийн өрөө) харьцуулж " +
      "<b>зорчигчид ногдох талбай</b>, <b>нэг суудалд ногдох таар</b>-ыг тооцох; <b>яаралтай гаргалтын агент-загвар</b>-аар (коридорын нэг эгнээний дараалал, хаалганы нэвтрүүлэх чадвар, утаа) " +
      "гаргалтын хугацаа T-г тогтоож сургалтын норм 90 с-тэй тулгах; нэг хаалга хаалттай, утаатай нөхцөлд үйлчлэгчийн чиглүүлэлт, аврах цонхны нөлөөг үнэлэх.",
    kit: ["Зорчигчийн вагон: дотор урт 23.6 м, өргөн 2.9 м; тасалгаа 1.95 м, коридор 0.9 м (плацкартад гарц 0.65 м) — сургалтын хэмжээ", "Таар: купе 56, плацкарт 54, нийтийн 53, СВ 57 т " +
      "(сургалтын)", "Агент-загвар: хариу үйлдлийн хугацаа лог-хэвийн (медиан 6 с, seed), коридорын хурд 1.0 м/с, хүн хоорондын зай 0.6 м", "Хаалганы нэвтрүүлэх чадвар ≈ 1 хүн/с, аврах цонх 0.2 хүн/с " +
      "(сургалтын)", "Утаа: харагдах зай V → хурд v = v₀·min(1, 0.3 + 0.07V), гарцын чадвар ×(0.75 + 0.025V) (сургалтын)", "Гаргалтын сургалтын норм: T ≤ 90 с"],
    theory: "<p><b>Зохион байгуулалт.</b> Зорчигчид ногдох талбай a = A<sub>салон</sub>/n<sub>суудал</sub> (A<sub>салон</sub> = 9 × 1.95 × 2.9 ≈ 50.9 м² — тасалгаа + коридор); нэг суудалд ногдох таар " +
      "q<sub>т</sub> = таар/n<sub>суудал</sub> — СВ хамгийн тав тухтай боловч хамгийн хүнд (т/суудал их), нийтийн вагон хамгийн «хөнгөн» боловч ачаалал ихтэй.</p>" +
      "<p><b>Гаргалтын загвар.</b> Зорчигч бүр: хариу үйлдлийн хугацаа t<sub>р</sub> → тасалгааны хаалга (нэг удаад нэг хүн) → коридорт сул зай гарвал орно → хамгийн ойр (чиглүүлэлттэй үед — хүлээх " +
        "хугацаа хамгийн бага: L/v + (q + 1)/μ) гарц руу нэг эгнээгээр, урд хүнээсээ ≥ 0.6 м зайтай явна → гарцан дээр нэвтрүүлэх чадвар μ (хүн/с)-аар гарна. Гаргалтын хугацаа T = max " +
        "t<sub>гарсан</sub>. Доод хязгаар: T ≥ t<sub>р</sub> + L/v ба T ≥ N/Σμ — гарцын чадвар ихэвчлэн шийдвэрлэнэ (нэг хаалга хаалттай үед T ≈ N/μ). Эсрэг урсгалын саадыг тооцохгүй (сургалтын хялбаршуулалт).</p>" +
      "<p><b>Утаа</b> харагдах зайг багасгаж хурд, гарцын чадварыг бууруулна. <b>Аврах цонх</b> нэмэлт гарц боловч удаан (0.2 хүн/с) — чиглүүлэлтгүй бол ойрын хүмүүс тэнд удаан хүлээж T өсөж ч болно; " +
        "үйлчлэгчийн чиглүүлэлт ачааллыг гарцуудад тэнцвэржүүлнэ.</p>",
    safety: "Яаралтай үед: үйлчлэгч галт тэрэгний бригадад мэдэгдэж, тамбурын хаалгыг нээж, шат буулгана; зорчигчдыг ачаа тээшгүй, утаатай үед бөхийж, амыг нойтон алчуураар хааж гаргана. Галт тэрэг " +
      "бүрэн зогсохоос өмнө хаалга нээж үсрэхгүй; хөрш замаар галт тэрэг ирж байгааг шалгана. Аврах цонхыг зөвхөн хаалгаар гарах боломжгүй үед ашиглаж, шилийг тусгай алхаар хагална.",
    steps: ["Хувилбаруудыг харьцуул («4 хувилбарыг харьцуулах»): суудал, м²/суудал, т/суудал, T", "Хэвийн нөхцөлд (2 хаалга, утаагүй) гаргалтыг эхлүүлж T ≤ 90 с эсэхийг шалга", "Хүнд нөхцөл: нэг " +
      "хаалга хаалттай, утаа (харагдах зай ≤ 5 м) — T-г хэмж", "Арга хэмжээ: үйлчлэгчийн чиглүүлэлт, аврах цонх — T хэр буурахыг туршиж бүртгэ", "«Дүгнэлт»"],
    params: [
      { k: "lay", n: "Вагоны хувилбар", opts: [["k", "Купе (36)"], ["p", "Плацкарт (54)"], ["o", "Нийтийн (81)"], ["s", "СВ (18)"]], v: "k" },
      { k: "occ", n: "Дүүргэлт", u: "%", min: 10, max: 100, step: 5, v: 100 },
      { k: "door", n: "Тамбурын хаалга", opts: [["both", "2 хаалга нээлттэй"], ["c1", "1-р тамбурын хаалга хаалттай"], ["c2", "2-р тамбурын хаалга хаалттай"]], v: "both" },
      { k: "V", n: "Харагдах зай (утаа)", u: "м", min: 2, max: 30, step: 1, v: 30 },
      { k: "rate", n: "Хаалганы нэвтрүүлэх чадвар", u: "хүн/с", min: 0.5, max: 1.5, step: 0.1, v: 1 },
      { k: "guide", n: "Үйлчлэгч гаргалтыг чиглүүлнэ", bool: true, v: false },
      { k: "win", n: "Аврах цонх (2 ш) ашиглана", bool: true, v: false },
      { k: "spd", n: "Симуляцийн хурд", u: "×", min: 1, max: 10, step: 1, v: 4 },
    ],
    actions: [{ k: "run", n: "Гаргалт эхлүүлэх", icon: "play", pri: true }, { k: "cmp", n: "4 хувилбарыг харьцуулах", icon: "board" }, { k: "worst", n: "Хүнд нөхцөл (1 хаалга, " +
      "утаа)", icon: "fire" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "t, с", y: "Гарсан хүн", type: "line", series: [{ n: "Одоогийн", c: "#2563eb" }, { n: "Өмнөх туршилт", c: "#94a3b8" }], xr: [0, 150] },
    cols: ["Хувилбар", "Суудал", "Зорчигч", "м²/суудал", "т/суудал", "Хаалга", "V, м", "Арга хэмжээ", "T, с", "≤ 90 с"],
    view: { pos: [0, 17.6, 10.4], target: [0, 0, 0.3] },
    reset() { seed = newSeed(); runs = []; cmp = false; cur = []; build(); newState(); X.plotClear(); X.clearRows(); X.result(null); },
    onParam(k) { if (k === "spd") return; if (k === "lay") build(); newState(); },
    onAction(k) {
      if (k === "run") start();
      else if (k === "cmp") compare();
      else if (k === "worst") { X.setParam("door", "c2"); X.setParam("V", 3); newState(); X.note("Хүнд нөхцөл: 2-р тамбурын хаалга хаалттай, харагдах зай 3 м — «Гаргалт эхлүүлэх»"); }
      else if (k === "chk") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run === 1) { acc += dt * num(P.spd, 1, 10, 4); let n = 0; while (acc >= PH && n++ < 60) { acc -= PH; psStep(S, PH, onExit); if (S.done) { finish(); break; } } draw(); dirty = true; }
      if (g4(dt) && dirty) { dirty = false; const Lk = PLAY[S.k];
        scr.set((c, W, H) => { txt(c, `${Lk.n} · ${S.n} зорчигч · ${doorN(S.o.door)} · V = ${S.o.V} м`, 24, H * 0.27, { f: F(36, 800), c: "#93c5fd" });
          txt(c, `t = ${nf(S.t, 1)} с`, 24, H * 0.7, { f: F(54, 800), c: "#f8fafc" }); txt(c, `гарсан ${S.out} / ${S.n}`, W * 0.4, H * 0.7, { f: F(46, 800), c: "#4ade80" });
          const T = S.done ? S.T : NaN; txt(c, S.done ? `T = ${nf(T, 1)} с ${T <= PNORM ? "✓" : "✗"}` : run === 1 ? "гаргаж " +
            "байна…" : "бэлэн", W - 24, H * 0.7, { f: F(46, 800), c: S.done ? (T <= PNORM ? "#4ade80" : "#f87171") : "#fbbf24", a: "right" }); }); }
    },
    read() {
      const Lk = PLAY[S.k], ns = S.G.seats.length, last = runs[runs.length - 1], fr = clamp(0.75 + 0.025 * S.o.V, 0.75, 1);
      return [["Хувилбар · суудал", `${Lk.n} · ${ns}`], ["Зорчигч (дүүргэлт)", `${S.n} (${S.o.occ}%)`], ["Зорчигчид ногдох талбай", nf(PAREA / ns, 2), "м²/суудал"],
        ["Нэг суудалд ногдох таар", nf(Lk.tare / ns, 2), "т"], ["Хурд · хаалганы чадвар", `${nf(S.v, 2)} м/с · ${nf(S.o.rate * fr, 2)} хүн/с`], ["Гарсан", `${S.out} / ${S.n}`],
        ["Хугацаа t", nf(S.t, 1), "с"], ["Гаргалтын хугацаа T", S.done && Number.isFinite(S.T) ? nf(S.T, 1) : last && last.T >= 0 ? nf(last.T, 1) + " (сүүлийн)" : "—", `с (≤ ${PNORM})`]];
    },
    busy: () => run === 1,
    snap: () => ({ seed, run, ns: S.ns, runs: runs.map((r) => ({ ...r })), cmp }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; cmp = s.cmp === true;
      runs = (Array.isArray(s.runs) ? s.runs.slice(-30) : []).filter((r) => r && typeof r === "object").map((r) => ({ l: oneOf(r.l, ["k", "p", "o", "s"], "k"), oc: num(r.oc, 10, 100, 100),
        dc: oneOf(r.dc, ["both", "c1", "c2"], "both"), V: num(r.V, 2, 30, 30), g: r.g ? 1 : 0, w: r.w ? 1 : 0, T: num(r.T, -1, 1e4, -1) }));
      build(); newState(); const st = Math.round(num(s.run, 0, 2, 0)), ns = Math.round(num(s.ns, 0, 14000, 0));
      if (st > 0) {
        S = psInit(lay(), opt(), seed); cur = [[0, 0]];
        for (let i = 0; i < ns && !S.done; i++) psStep(S, PH, (St) => cur.push([+St.t.toFixed(2), St.out]));
        run = S.done ? 2 : 1; exits(); axis(S.done ? S.T : undefined); draw();
      }
    },
    dispose() {},
  };
  return I;
};

/* ======================= frt — ачааны вагон: төрөл, ачилтын норм, хүндийн төв, шилжилт ======================= */
const FCAR = {
  box: { n: "Битүү вагон", P: 68, T: 27, V: 120, Li: 13.8, Wi: 2.76, Hi: 2.79, fl: 1.28, hT: 1.45, b: 10.0, Lc: 14.73, c: "#7c2d12" },
  gon: { n: "Хагас вагон 12-132", P: 69.5, T: 24, V: 88, Li: 12.7, Wi: 2.878, Hi: 2.41, fl: 1.08, hT: 1.15, b: 8.65, Lc: 13.92, c: "#9a3412" },
  flat: { n: "Тавцант вагон", P: 70, T: 21, V: 0, Li: 13.4, Wi: 2.77, Hi: 0, fl: 1.31, hT: 0.8, b: 9.72, Lc: 14.62, c: "#334155" },
  tank: { n: "Цистерн (газрын тосны)", P: 66, T: 24, V: 73.1, Li: 10.34, Wi: 3.0, Hi: 3.0, fl: 0.95, hT: 1.45, b: 7.8, Lc: 12.02, c: "#1f2937" },
};
const FCG = {
  coal: { n: "Нүүрс", rho: 0.85, ok: ["gon"], c: "#1c1917" }, grain: { n: "Үр тариа", rho: 0.75, ok: ["box"], c: "#d4a54a" },
  cont: { n: "Чингэлэг 20 фут", rho: 0, ok: ["flat", "gon"], c: "#2563eb" }, wood: { n: "Мод (дүнз)", rho: 0.55, ok: ["gon", "flat"], c: "#a16207" },
  oil: { n: "Газрын тос", rho: 0.85, ok: ["tank"], c: "#3b2f1e" }, ore: { n: "Төмрийн хүдэр", rho: 2.2, ok: ["gon"], c: "#7f1d1d" },
};
const HMAX = 2.3, GABH = 5.3, CONT = { m: 24, L: 6.058, W: 2.438, H: 2.591 }, FILL = 0.97, SR = 1.6, DRF = 10, BMAX = 0.1, PRAT = 1.25, BOGM = 47, TR = 1.5;
// цистерний шингэн: дүүргэлтийн хувь φ → өндөр h ба хүндийн төв (тэнхлэгээс доош d = 2a³/(3A))
function tankFill(phi) {
  phi = clamp(phi, 0, 1); if (phi <= 0) return { h: 0, d: TR }; if (phi >= 1) return { h: 2 * TR, d: 0 };
  const Ar = (h) => TR * TR * Math.acos((TR - h) / TR) - (TR - h) * Math.sqrt(Math.max(0, 2 * TR * h - h * h));
  let lo = 0, hi = 2 * TR; for (let i = 0; i < 44; i++) { const m = (lo + hi) / 2; if (Ar(m) / (Math.PI * TR * TR) < phi) lo = m; else hi = m; }
  const h = (lo + hi) / 2, a = Math.sqrt(Math.max(0, 2 * TR * h - h * h)), A = Math.max(1e-9, Ar(h)); return { h, d: 2 * a * a * a / (3 * A) };
}
function fcalc(car, cg, m, a0, b0, ca, cb) {
  const C = FCAR[car], G = FCG[cg], okC = G.ok.includes(car), liquid = car === "tank";
  let nC = 0, mV, Veff;
  if (cg === "cont") { nC = car === "tank" ? 0 : Math.min(2, Math.floor((C.Li + 0.3) / (CONT.L + 0.05))); mV = nC * CONT.m; Veff = nC * CONT.L * CONT.W * CONT.H; }
  else { Veff = car === "tank" ? C.V * FILL : car === "flat" ? C.Li * C.Wi * (GABH - C.fl) : C.V; mV = Veff * G.rho; }
  const mMax = Math.min(C.P, mV), lim = mV < C.P ? (cg === "cont" ? "чингэлэгийн тоо" : car === "flat" ? "габарит" : "эзэлхүүн") : "даац";
  const sh = liquid ? 0 : 1, a = (a0 + ca) * sh, b = (b0 + cb) * sh;
  let hc = C.fl, Hc = 0, vu = 0, over = false, n = 0;
  if (m > 0) {
    if (cg === "cont") { n = nC ? (m <= CONT.m ? 1 : nC) : 0; hc = C.fl + CONT.H / 2; Hc = CONT.H; vu = nC ? n / nC : 0; over = !nC || m > n * CONT.m; }
    else if (liquid) { const rho = G.rho || 0.85, f = tankFill(m / rho / C.V); hc = C.fl + TR - f.d; Hc = f.h; vu = m / rho / Math.max(1e-6, C.V * FILL); over = vu > 1 + 1e-9; }
    else { const rho = G.rho || 0.85, Vc = m / rho, fp = Math.max(0.5, (C.Li - 2 * Math.abs(a))) * Math.max(0.3, (C.Wi - 2 * Math.abs(b)));
      Hc = Vc / fp; hc = C.fl + Hc / 2; vu = Vc / Math.max(1e-6, Veff); over = car === "flat" ? C.fl + Hc > GABH : Hc > C.Hi + 1e-9; }
  }
  const Q = C.T + m, H = (C.T * C.hT + m * hc) / Q, R1 = C.T / 2 + m * (0.5 - a / C.b), R2 = C.T / 2 + m * (0.5 + a / C.b);
  const PL = Q / 2 - m * b / SR, PR = Q / 2 + m * b / SR, rat = Math.max(PL, PR) / Math.max(1e-6, Math.min(PL, PR)), dR = Math.abs(R2 - R1);
  const fit = m <= mMax + 1e-9 && !over, ok = okC && m > 0 && fit && H <= HMAX && dR <= DRF && Math.max(R1, R2) <= BOGM && Math.abs(b) <= BMAX + 1e-9 && rat <= PRAT;
  return { C, G, car, cg, okC, m, mMax, lim, Veff, nC, n, a, b, hc, Hc, vu, over, fit, Q, H, R1, R2, PL, PR, rat, dR, ok, liquid };
}

M.frt = (X) => {
  const P = X.p, RT = 0.24, NLOG = 260, low = isLow();
  let seed = newSeed(), a0 = 0, b0 = 0, meas = null, nw = 0, nrec = 0, R = null, tA = 0;
  const cars = Object.keys(FCAR), cgs = Object.keys(FCG);
  function initSeed() { const r = rng(seed); a0 = (r() < 0.5 ? -1 : 1) * (0.25 + 0.75 * r()); b0 = (r() < 0.5 ? -1 : 1) * (0.02 + 0.1 * r()); }
  /* ---- 3D: зам, жинлүүр, 4 төрлийн вагон ---- */
  X.add(X.box(16.6, 0.04, 6.0, "#d6d0c4", { r: 0.95 }), 0, -0.04, 0);
  trackLite(X, -8.1, 8.1, 1, RT);
  const cg = new T.Group(); cg.position.y = RT; X.g.add(cg);
  const mU = X.mat("#27272a", { r: 0.6, m: 0.3 }), mSt = X.mat("#71717a", { m: 0.7, r: 0.35 });
  const bodies = {};
  for (const k of cars) {
    const C = FCAR[k], grp = new T.Group(), Lf = C.Lc - 0.9, add = (geo, m, ro) => { const me = new T.Mesh(geo, m); if (ro) me.renderOrder = ro; grp.add(me); return me; }; cg.add(grp); bodies[k] = { grp };
    add(boxG(Lf, 0.3, 0.5, 0, C.fl - 0.36), mU); add(boxG(Lf, 0.06, Math.max(2.9, C.Wi + 0.1), 0, C.fl - 0.06), mU);
    for (const s of [-1, 1]) {
      const bg = bogie18(X); bg.g.position.x = s * C.b / 2; grp.add(bg.g);
      add(boxG(0.26, 0.3, 0.36, s * (C.Lc / 2 - 0.13), 0.92), mSt); add(boxG(0.5, 0.12, 0.14, s * (C.Lc / 2 - 0.45), 1.0), mSt);
      add(cylG(0.15, Math.max(0.02, C.fl - 0.42 - 0.8), s * C.b / 2, 0.8, 0, 16), mSt); }
    const mW = own(X, C.c, { op: k === "box" ? 0.22 : 0.72, side: true, r: 0.6 });
    if (k === "box" || k === "gon") {
      for (const s of [-1, 1]) { add(boxG(C.Li, C.Hi, 0.05, 0, C.fl, s * (C.Wi / 2 + 0.03)), mW, 5); add(boxG(0.05, C.Hi, C.Wi + 0.1, s * (C.Li / 2 + 0.03), C.fl), mW, 5); }
      if (k === "box") { add(boxG(C.Li + 0.1, 0.08, C.Wi + 0.16, 0, C.fl + C.Hi), mW, 5); for (const s of [-1, 1]) add(boxG(2.0, C.Hi - 0.1, 0.03, 0, C.fl, s * (C.Wi / 2 + 0.07)), X.mat("#57534e", { r: 0.7 })); }
      else { const pm = X.mat("#7c2d12", { r: 0.6 }); for (let i = 0; i <= 7; i++) for (const s of [-1, 1]) add(boxG(0.1, C.Hi, 0.08, -C.Li / 2 + i * C.Li / 7, C.fl, s * (C.Wi / 2 + 0.09)), pm); }
    } else if (k === "flat") {
      add(boxG(C.Li, 0.08, C.Wi + 0.1, 0, C.fl - 0.08), X.mat("#78716c", { r: 0.8 }));
      const st = imesh(X, boxG(0.1, 2.6, 0.1), X.mat("#a16207", { r: 0.8 }), 16, grp); bodies[k].st = st;
      for (let i = 0; i < 8; i++) for (const s of [-1, 1]) put(st, i * 2 + (s > 0), -C.Li / 2 + 0.4 + i * (C.Li - 0.8) / 7, C.fl, s * (C.Wi / 2 + 0.06)); U(st);
    } else {
      const ax = C.fl + TR, bo = add(new T.CylinderGeometry(TR, TR, C.Li, 36, 1, true).rotateZ(Math.PI / 2).translate(0, ax, 0), own(X, "#334155", { op: 0.22, side: true, r: 0.3, m: 0.4 }), 5);
      for (const s of [-1, 1]) { const cap = add(new T.SphereGeometry(TR, 28, 14, s > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI), bo.material, 5); cap.scale.x = 0.22; cap.position.set(s * C.Li / 2, ax, 0); }
      add(cylG(0.45, 0.5, 0, ax + TR - 0.08, 0, 22), X.mat("#475569", { m: 0.5 })); for (const s of [-1, 1]) add(boxG(0.3, 0.5, 2.4, s * C.b / 2, C.fl - 0.1), mU);
      const pl = new T.Plane(new T.Vector3(0, -1, 0), 0), lm = own(X, "#3b2f1e", { op: 0.88, side: true, r: 0.2 }); lm.clippingPlanes = [pl];
      bodies[k].liq = add(new T.CylinderGeometry(TR - 0.03, TR - 0.03, C.Li - 0.04, 36).rotateZ(Math.PI / 2).translate(0, ax, 0), lm, 4); bodies[k].pl = pl;
    }
    X.tag(grp, `${C.n}: даац ${C.P} т, таар ${C.T} т${C.V ? `, эзэлхүүн ${C.V} м³` : ""}, шал ${nf(C.fl * 1000, 0)} мм (сургалтын)`);
  }
  const bulk = new T.Mesh(boxG(1, 1, 1), own(X, "#1c1917", { r: 0.95 })); cg.add(bulk); X.tag(bulk, "Овоолгон ачаа: өндөр = V/(L·B); шилжсэн ачаа нэг тал руу өндөр овоологдоно");
  const cont = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.5, m: 0.3 }), 2, cg); X.tag(cont, "Чингэлэг 20 фут (6.06 × 2.44 × 2.59 м, брутто ≤ 24 т — сургалтын)");
  const logs = imesh(X, new T.CylinderGeometry(0.135, 0.135, 1, 8).rotateZ(Math.PI / 2), X.mat("#a16207", { r: 0.85 }), NLOG, cg); X.tag(logs, "Дүнз: багцын нягт ≈ 0.55 т/м³ (сургалтын)");
  const cgm = new T.Mesh(new T.SphereGeometry(0.16, 18, 12), own(X, "#dc2626", { e: "#ef4444", ei: 0.8 })); cg.add(cgm); X.tag(cgm, "Ачаатай вагоны хүндийн төв (ЦТ)");
  const cgl = new T.Mesh(cylG(0.025, 1, 0, 0, 0, 6), own(X, "#dc2626", { op: 0.6 })); cg.add(cgl);
  const lim = new T.Mesh(boxG(1, 0.012, 1), own(X, "#dc2626", { op: 0.16, side: true })); lim.renderOrder = 7; cg.add(lim); X.tag(lim, "Хүндийн төвийн зөвшөөрөгдөх өндөр 2300 мм (толгой төмрөөс)");
  { const pts = [[-1.625, 1.1], [-1.625, 4.0], [-1.2, 4.75], [-0.8, 5.3], [0.8, 5.3], [1.2, 4.75], [1.625, 4.0], [1.625, 1.1]], x = -7.95, gs = [];
    for (let i = 1; i < pts.length; i++) gs.push(beamG([x, pts[i - 1][1], pts[i - 1][0]], [x, pts[i][1], pts[i][0]], 0.05, 0.05));
    const gb = new T.Mesh(mergeG(gs), X.mat("#1d4ed8", { r: 0.5 })); cg.add(gb); X.tag(gb, "Ачилтын габарит (хялбаршуулсан, сургалтын): өргөн 3250 мм, өндөр 5300 мм"); }
  const scl = imesh(X, boxG(1, 1, 1), own(X, "#facc15", { r: 0.5, e: "#facc15", ei: 0.25 }), 2); X.tag(scl, "Вагон жинлүүр: тэрэг бүрийн ба хажуу бүрийн ачааллыг хэмжинэ (±0.15 т)");
  const aR = [arrow(X, "#16a34a", 0.05), arrow(X, "#16a34a", 0.05)];
  const lR = [X.label("", [0, 0, 0]), X.label("", [0, 0, 0])], lC = X.label("", [0, 0, 0]), lW = X.label("", [0, 0, 0], { cls: "hot" }); X.label("2300 мм", [7.6, RT + HMAX, 1.9]);
  const tc = new T.Color(), cCol = ["#2563eb", "#dc2626"].map((h) => X.col(h));

  function calc() {
    const car = oneOf(P.car, cars, "gon"), c = oneOf(P.cargo, cgs, "coal");
    R = fcalc(car, c, num(P.m, 0, 80, 0), a0, b0, num(P.ca, -1.5, 1.5, 0), num(P.cb, -0.2, 0.2, 0));
  }
  function place() {
    const r = R, C = r.C;
    for (const k of cars) vis(bodies[k].grp, k === r.car);
    if (bodies.flat.st) vis(bodies.flat.st, r.car === "flat" && r.cg === "wood");
    bulk.visible = false; for (let i = 0; i < 2; i++) hide(cont, i); let nl = 0, top = C.fl;
    if (r.m > 0 && r.okC) {
      if (r.cg === "cont") {
        for (let i = 0; i < r.n; i++) { const x = r.n === 1 ? r.a : (i ? 1 : -1) * (CONT.L / 2 + 0.03) + r.a; put(cont, i, x, C.fl, r.b, CONT.L, CONT.H, CONT.W); cont.setColorAt(i, cCol[i]); }
        top = C.fl + CONT.H;
      }
      else if (r.liquid) { bodies.tank.pl.constant = RT + C.fl + Math.max(0.001, r.Hc); top = C.fl + r.Hc; }
      else if (r.cg === "wood") {
        const W = Math.max(0.3, C.Wi - 2 * Math.abs(r.b)), Lx = Math.max(0.5, C.Li - 2 * Math.abs(r.a)), nwid = Math.max(1, Math.floor(W / 0.27)), lay = Math.max(1, Math.ceil(r.Hc / 0.25));
        for (let s = 0; s < 2; s++) for (let l = 0; l < lay; l++) for (let j = 0; j < nwid; j++) { if (nl >= NLOG) break;
          put(logs, nl++, r.a + (s ? 1 : -1) * Lx / 4, C.fl + 0.135 + l * 0.25, r.b - W / 2 + 0.135 + j * (W - 0.27) / Math.max(1, nwid - 1), Lx / 2 - 0.12, 1, 1); }
        top = C.fl + lay * 0.25;
      } else { const W = Math.max(0.3, C.Wi - 2 * Math.abs(r.b)), Lx = Math.max(0.5, C.Li - 2 * Math.abs(r.a));
        bulk.visible = true; bulk.material.color.copy(X.col(r.G.c)); bulk.scale.set(Lx, Math.max(0.02, r.Hc), W); bulk.position.set(r.a, C.fl, r.b); top = C.fl + r.Hc; }
    }
    if (bodies.tank.liq) bodies.tank.liq.visible = r.car === "tank" && r.m > 0 && r.okC;
    for (let i = nl; i < NLOG; i++) hide(logs, i); U(cont); U(logs);
    const xg = r.m * r.a / r.Q, zg = r.m * r.b / r.Q; cgm.position.set(xg, r.H, zg); cgl.position.set(xg, 0, zg); cgl.scale.y = Math.max(0.01, r.H);
    cgm.material.emissive.copy(X.col(r.H <= HMAX ? "#16a34a" : "#ef4444"));
    lim.scale.set(C.Lc, 1, 3.6); lim.position.set(0, HMAX, 0);
    lC.pos[0] = xg + 0.3; lC.pos[1] = RT + r.H + 0.35; lC.pos[2] = zg; lC.set(`ЦТ: H = ${nf(r.H * 1000, 0)} мм`);
    for (let j = 0; j < 2; j++) { const x = (j ? 1 : -1) * C.b / 2, Rj = j ? r.R2 : r.R1; put(scl, j, x, RT - 0.04, 0, 3.0, 0.05, 3.2); aR[j].set(x, RT + 0.1, 2.0, 0, 1, 0, Math.max(0.05, Rj * 0.045));
      lR[j].pos[0] = x; lR[j].pos[1] = RT + 0.25 + Rj * 0.045; lR[j].pos[2] = 2.0; lR[j].set(meas ? `R${j + 1} = ${nf(j ? meas.R2 : meas.R1, 2)} т` : `Тэрэг ${j + 1}`); }
    U(scl);
    const warn = !r.okC ? "Тохирохгүй хослол: энэ ачааг энэ вагонд ачихгүй" : r.over ? "Хэтэрсэн: эзэлхүүн / габарит / чингэлэг" : r.m > r.C.P ? "Даацаас хэтэрсэн!" : "";
    lW.set(warn); lW.show(!!warn); lW.pos[0] = 0; lW.pos[1] = RT + Math.max(top, C.fl + (C.Hi || 0)) + 0.9; lW.pos[2] = 0;
  }
  function recalc() { calc(); place(); }
  const aM = () => (meas && R.m > 0.5 ? (meas.R2 - meas.R1) * R.C.b / (2 * R.m) : NaN), bM = () => (meas && R.m > 0.5 ? (meas.PR - meas.PL) * SR / (2 * R.m) : NaN);
  function weigh() {
    const r = rng((seed ^ Math.imul(nw + 1, 2654435761)) >>> 0), e = () => +(0.15 * clamp(r.g(), -2.5, 2.5)).toFixed(2); nw++;
    meas = { R1: +(R.R1 + e()).toFixed(2), R2: +(R.R2 + e()).toFixed(2), PL: +(R.PL + e()).toFixed(2), PR: +(R.PR + e()).toFixed(2), fresh: true }; X.step(3);
    X.note(`Жинлэлт: R₁ = ${nf(meas.R1, 2)} т, R₂ = ${nf(meas.R2, 2)} т; зүүн ${nf(meas.PL, 2)} т, баруун ${nf(meas.PR, 2)} т → a ≈ ${nf(aM(), 2)} м, b ≈ ${nf(bM() * 1000, 0)} мм`);
    place();
  }
  const rowOf = (r) => [r.C.n, r.G.n, +r.m.toFixed(1), +(100 * r.m / r.C.P).toFixed(0), +(100 * r.vu).toFixed(0), r.lim, Math.round(r.H * 1000), +r.dR.toFixed(1), Math.round(r.b * 1000), r.ok ? "✓ зөв" : "✗"];
  function rec() { nrec++; X.row(rowOf(R)); if (nrec >= 3) X.step(5); }
  function all() {
    for (const c of cgs) for (const k of FCG[c].ok) { const r0 = fcalc(k, c, 0, 0, 0, 0, 0), r = fcalc(k, c, Math.floor(r0.mMax * 2) / 2, 0, 0, 0, 0); X.row(rowOf(r)); nrec++; }
    X.step(1); X.step(5); X.note("Тохирох хослол бүрийг техникийн нормоор (төвд) ачсан хувилбарууд хүснэгтэд орлоо");
  }
  function summary() {
    const r = R, dec = oneOf(P.dec, ["none", "ok", "bad"], "none"), s2 = r.m <= r.mMax + 1e-9 && r.m >= 0.9 * r.mMax && !r.over, s4 = !!(meas && meas.fresh);
    const s5 = r.dR <= DRF && Math.max(r.R1, r.R2) <= BOGM && Math.abs(r.b) <= BMAX + 1e-9 && r.rat <= PRAT, s6 = dec !== "none" && (dec === "ok") === r.ok, s7 = nrec >= 3;
    const sc = 15 * r.okC + 15 * s2 + 15 * (r.H <= HMAX) + 10 * s4 + 20 * s5 + 15 * s6 + 10 * s7; X.step(4);
    X.result(`<b>Ачилтын дүгнэлт — ${sc}/100</b> (${esc(r.C.n)} · ${esc(r.G.n)}, m = ${nf(r.m, 1)} т)<br>` +
      `${ck(r.okC)} Вагоны төрөл ачаанд тохирсон<br>${ck(s2)} Техникийн норм ${nf(r.mMax, 1)} т (${r.lim}-аар хязгаарлагдана); ачсан ${nf(r.m, 1)} т = ${nf(100 * r.m / Math.max(1e-6, r.mMax), 0)}% (90–100%)<br>` +
      `${ck(r.H <= HMAX)} Хүндийн төвийн өндөр H = ${nf(r.H * 1000, 0)} мм ≤ 2300 мм<br>${ck(s4)} Сүүлийн өөрчлөлтийн дараа жинлэсэн<br>` +
      `${ck(s5)} Шилжилт: дагуу a = ${nf(r.a, 2)} м (ΔR = ${nf(r.dR, 1)} т ≤ ${DRF} т, R<sub>их</sub> = ${nf(Math.max(r.R1, r.R2), 1)} т ≤ ${BOGM} т), хөндлөн b = ${nf(r.b * 1000, 0)} мм ≤ 100 мм, ` +
        `P<sub>их</sub>/P<sub>бага</sub> = ${nf(r.rat, 2)} ≤ ${PRAT}<br>` +
      `${ck(s6)} Шийдвэр: ${dec === "ok" ? "«зөв — илгээх»" : dec === "bad" ? "«буруу — засах»" : "гаргаагүй"} (бодитоор ачилт ${r.ok ? "зөв" : "буруу"})<br>${ck(s7)} Хувилбарын харьцуулалт: ${nrec} мөр (≥ 3)`);
    return sc;
  }
  const I = {
    title: "Ачааны вагон: төрөл, ачилтын техникийн норм, хүндийн төв, шилжилт",
    goal: "Битүү, хагас, тавцант вагон ба цистерний бүтэц, <b>даац ба биеийн эзэлхүүн</b>-ийг ачааны нягттай харьцуулж <b>аль нь хязгаарлахыг</b> (техникийн норм) тогтоох; ачаатай вагоны <b>хүндийн " +
      "төвийн өндөр</b> ≤ 2300 мм эсэхийг шалгах; ачааны <b>дагуу ба хөндлөн шилжилт</b>-ийг жинлүүрийн заалтаас (тэрэг ба хажуу бүрийн ачаалал) тооцоолж, ачааг 3D-д гулсуураар засаж, ачилтыг зөв/буруу гэж шийдэх.",
    kit: ["Битүү вагон: даац 68 т, таар 27 т, 120 м³, шал 1280 мм (сургалтын)", "Хагас вагон 12-132: даац 69.5 т, таар 24 т, 88 м³, бааз 8.65 м", "Тавцант вагон: даац 70 т, таар 21 т, тавцан 13.4 × " +
      "2.77 м (сургалтын)", "Цистерн: даац 66 т, 73.1 м³, Ø 3.0 м, дүүргэлт ≤ 97% (сургалтын)", "Ачаа: нүүрс 0.85, үр тариа 0.75, дүнз 0.55, газрын тос 0.85, төмрийн хүдэр 2.2 т/м³; чингэлэг 20 фут ≤ " +
      "24 т (сургалтын)", "Вагон жинлүүр: тэрэг ба хажуу бүрээр, алдаа ±0.15 т (seed)", "Шалгуур: H ≤ 2300 мм; ΔR ≤ 10 т, тэрэг ≤ 47 т; b ≤ 100 мм, P<sub>их</sub>/P<sub>бага</sub> ≤ 1.25 (сургалтын)"],
    theory: "<p><b>Техникийн норм.</b> m<sub>н</sub> = min(P, V<sub>эфф</sub>·ρ): нягт ачаа <b>даацаар</b>, сийрэг ачаа <b>эзэлхүүнээр</b> хязгаарлагдана; хил ρ* = P/V (хагас вагонд 69.5/88 ≈ 0.79 " +
      "т/м³). Цистернд дулааны тэлэлтийн нөөц үлдээж V<sub>эфф</sub> = 0.97V, тавцант вагонд — ачилтын габаритаар (сургалтын 5.3 м). Ашиглалт: даацын k<sub>д</sub> = m/P, эзэлхүүний k<sub>э</sub> = " +
      "(m/ρ)/V<sub>эфф</sub>.</p>" +
      "<p><b>Хүндийн төвийн өндөр</b> H = (Q<sub>т</sub>·h<sub>т</sub> + Q<sub>гр</sub>·h<sub>гр</sub>)/(Q<sub>т</sub> + Q<sub>гр</sub>) ≤ 2300 мм (толгой төмрөөс; хэтэрвэл хурд хязгаарлах тусгай " +
        "нөхцөл). Овоолгон ачааны h<sub>гр</sub> = h<sub>шал</sub> + H<sub>ачаа</sub>/2; цистерний шингэний ХТ — тойргийн сегментийн төв, тэнхлэгээс d = 2a³/(3A) доор (a — гадаргуугийн хагас өргөн, A — талбай).</p>" +
      "<p><b>Шилжилт.</b> Ачааны ХТ дагуу a-гаар шилжвэл R<sub>1,2</sub> = Q<sub>т</sub>/2 + Q<sub>гр</sub>(1/2 ∓ a/l) (l — бааз): ΔR = 2Q<sub>гр</sub>·a/l. Хөндлөн b-гаар: P<sub>з,б</sub> = Q/2 ∓ " +
        "Q<sub>гр</sub>·b/s (s ≈ 1.6 м — дугуйн гулсах тойргийн хоорондох зай). Жинлэлтээс урвуугаар: <b>a = ΔR·l/(2Q<sub>гр</sub>)</b>, <b>b = ΔP·s/(2Q<sub>гр</sub>)</b>. Шингэн ачаа өөрөө тэгширнэ " +
        "(шилжилтгүй). Ачилтын тоо, хязгаар — сургалтын.</p>",
    safety: "Ачилт, буулгалтыг зөвхөн тоормосолсон, баганаар бэхэлсэн вагонд хийнэ; контактын сүлжээтэй замд вагоны дээр гарахгүй. Хүнд ачааг дэвсгэр, бэхэлгээгүй тавихгүй; чингэлэгийг фитинг " +
      "түгжээгээр бэхэлнэ. Цистернийг дүүргэхдээ газардуулж, оч гаргахгүй багажаар ажиллана; ууршилт, дулааны тэлэлтэд зай үлдээнэ. Ачааны шилжилт, хэт ачилттай вагоныг галт тэрэгт оруулахгүй.",
    steps: ["Вагоны төрөл ба ачааг сонгож тохирох эсэхийг шалга", "«Техникийн нормоор ачих» — даац уу, эзэлхүүн үү хязгаарлахыг тогтоо", "Хүндийн төвийн өндөр H ≤ 2300 мм эсэхийг шалга", "«Жинлэх» — " +
      "тэрэг ба хажуугийн ачааллаас шилжилт a, b-г тооцоол", "Гулсуураар ачааг засаж дахин жинлэ, шийдвэр гарга, «Дүгнэлт»", "Хувилбаруудыг хүснэгтэд харьцуул (3-аас доошгүй)"],
    params: [
      { k: "car", n: "Вагон", opts: [["box", "Битүү вагон"], ["gon", "Хагас вагон 12-132"], ["flat", "Тавцант вагон"], ["tank", "Цистерн"]], v: "gon" },
      { k: "cargo", n: "Ачаа", opts: [["coal", "Нүүрс (0.85 т/м³)"], ["grain", "Үр тариа (0.75 т/м³)"], ["cont", "Чингэлэг 20 фут (≤ 24 т)"], ["wood", "Мод, дүнз (0.55 т/м³)"], ["oil", "Газрын тос " +
        "(0.85 т/м³)"], ["ore", "Төмрийн хүдэр (2.2 т/м³)"]], v: "coal" },
      { k: "m", n: "Ачааны жин m", u: "т", min: 0, max: 80, step: 0.5, v: 60 },
      { k: "ca", n: "Ачааг дагуу шилжүүлэх (засвар)", u: "м", min: -1.5, max: 1.5, step: 0.05, v: 0 },
      { k: "cb", n: "Ачааг хөндлөн шилжүүлэх (засвар)", u: "м", min: -0.2, max: 0.2, step: 0.01, v: 0 },
      { k: "dec", n: "Шийдвэр", opts: [["none", "— (гаргаагүй)"], ["ok", "Ачилт зөв — илгээх"], ["bad", "Ачилт буруу — засах"]], v: "none" },
    ],
    actions: [{ k: "norm", n: "Техникийн нормоор ачих", icon: "arrow" }, { k: "weigh", n: "Жинлэх (тэрэг, хажуу)", icon: "bolt", pri: true }, { k: "rec", n: "Хүснэгтэд бүртгэх", icon: "rec" },
      { k: "all", n: "Бүх хувилбарыг харьцуулах", icon: "board" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: null,
    cols: ["Вагон", "Ачаа", "m, т", "Даац, %", "Эзэлхүүн, %", "Хязгаарлагч", "H, мм", "ΔR, т", "b, мм", "Дүгнэлт"],
    view: { pos: [3.6, 8.6, 19.5], target: [0, 2.1, 0] },
    reset() { seed = newSeed(); initSeed(); meas = null; nw = 0; nrec = 0; recalc(); X.clearRows(); X.result(null); },
    onParam(k) {
      if (k !== "dec" && meas) meas.fresh = false; recalc();
      if (k === "car" || k === "cargo") { X.step(0); if (!R.okC) X.note(`${R.G.n}-ийг ${R.C.n}-д ачихгүй — тохирох вагон: ${R.G.ok.map((c) => FCAR[c].n).join(", ")}`, true); }
      if (k === "m") { X.step(1); if (R.H <= HMAX) X.step(2); } if (k === "ca" || k === "cb") X.step(4);
    },
    onAction(k) {
      if (k === "norm") { X.setParam("m", Math.floor(R.mMax * 2) / 2); if (meas) meas.fresh = false; recalc(); X.step(1); X.note(`Техникийн норм: ${nf(R.mMax, 1)} т — ${R.lim}-аар ` +
        `хязгаарлагдана`); if (R.H <= HMAX) X.step(2); }
      else if (k === "weigh") weigh();
      else if (k === "rec") rec();
      else if (k === "all") all();
      else if (k === "chk") summary();
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); tA += dt; cgm.scale.setScalar(1 + 0.12 * Math.sin(tA * 4)); },
    read() {
      const r = R; return [["Вагон · ачаа", `${r.C.n} · ${r.G.n}${r.okC ? "" : " — тохирохгүй!"}`], ["Даац · эзэлхүүн", `${r.C.P} т · ${r.C.V ? r.C.V + " м³" : "габарит"}`],
        ["Техникийн норм", `${nf(r.mMax, 1)} т (${r.lim})`], ["Ачаа · даац · эзэлхүүн", `${nf(r.m, 1)} т · ${nf(100 * r.m / r.C.P, 0)}% · ${nf(100 * r.vu, 0)}%`],
        ["ЦТ-ийн өндөр H", nf(r.H * 1000, 0), "мм (≤ 2300)"], ["Жин: тэрэг R₁ / R₂", meas ? `${nf(meas.R1, 2)} / ${nf(meas.R2, 2)}` : "— («Жинлэх»)", "т"],
        ["Жин: зүүн / баруун тал", meas ? `${nf(meas.PL, 2)} / ${nf(meas.PR, 2)}` : "—", "т"], ["Жинлэлтээр: a · b", meas ? `${nf(aM(), 2)} м · ${nf(bM() * 1000, 0)} мм${meas.fresh ? "" : " (хуучин)"}` : "—"]];
    },
    busy: () => false,
    snap: () => ({ seed, nw, nrec, meas: meas ? { ...meas } : null }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; initSeed(); nw = Math.round(num(s.nw, 0, 1e4, 0)); nrec = Math.round(num(s.nrec, 0, 999, 0));
      const m = s.meas; meas = m && typeof m === "object" ? { R1: num(m.R1, -1e3, 1e3, 0), R2: num(m.R2, -1e3, 1e3, 0), PL: num(m.PL, -1e3, 1e3, 0), PR: num(m.PR, -1e3, 1e3, 0), fresh: m.fresh === true } : null;
      recalc();
    },
    dispose() {},
  };
  return I;
};

/* ======================= bogie — дугуйн хос, тэрэг 18-100: хэмжилт, Клингел, синусан хөдөлгөөн, муруй ======================= */
const BG = { r0: 0.4785, s: 1.58, a: 0.925, lc: 8.65, bb: 1440, bbT: 3, sdMin: 24, sdMax: 33, gMin: 1516, gMax: 1528, VC: 31.3, d0: 14 };
const CONES = { c20: ["1/20 (шинэ)", 0.05], c10: ["1/10", 0.1], c7: ["1/7", 1 / 7], worn: ["Элэгдсэн (γ_экв ≈ 0.30)", 0.3] };
const RADS = ["1000", "650", "350", "250"];
const klW = (g) => TAU * Math.sqrt(BG.r0 * BG.s / (2 * g)), klB = (g) => klW(g) * Math.sqrt(1 + (2 * BG.a / BG.s) ** 2), vCr = (g) => BG.VC / Math.sqrt(g);
// муруй: θ — тэрэг их биеэс эргэх, α — довтлох өнцөг (хөвч байрлал), ξ — гулсалт (δ — нийт завсар, мм)
function curveK(R, g, dmm) {
  const ym = dmm / 2000, yreq = BG.r0 * BG.s / (2 * g * R);
  return { th: Math.asin(Math.min(1, BG.lc / 2 / R)), al: BG.a / R, xi: Math.max(0, BG.s / R - 2 * g * ym / BG.r0), yreq, y: Math.min(yreq, ym), Rmin: BG.r0 * BG.s / (2 * g * Math.max(1e-6, ym)) };
}
M.bogie = (X) => {
  const P = X.p, K = 2.6, E = 25, RT = 1.0, NSL = 18, NDOT = 34, DSL = 0.55 * K, low = isLow();
  let seed = newSeed(), mz = null, mg = false, mb = false, ms = false, hs = 0, hu = false, rcm = 0, rcd = false, nrec = 0;
  let A = 2, ph = 0, phw = 0, off = 0, hitT = 0, toolT = 0, rail = null, bal = null;
  const cone = () => CONES[P.cone] || CONES.c20, Rm = () => +oneOf(P.R, ["0", ...RADS], "0"), slow = () => +oneOf(String(P.slow), ["0.25", "0.1", "0.04"], "0.1");
  function initSeed() {
    const r = rng(seed), bad = r() < 0.3, thin = r() < 0.25, q = (v) => Math.round(v * 10) / 10;
    const g = q(1518 + 8 * r()), bb = bad ? q(1440 + (r() < 0.5 ? -1 : 1) * (4 + 2 * r())) : q(1440 + 5 * (r() - 0.5)), sd = [q(28.5 + 4.4 * r()), q(28.5 + 4.4 * r())];
    if (thin) sd[r() < 0.5 ? 0 : 1] = q(21.5 + 2 * r());
    mz = { g, bb, sd, ok: Math.abs(bb - BG.bb) <= BG.bbT + 1e-9 && sd.every((v) => v >= BG.sdMin && v <= BG.sdMax) };
  }
  const dlt = () => (mg && mb && ms ? mz.g - (mz.bb + mz.sd[0] + mz.sd[1]) : BG.d0);
  /* ---- 3D: газар, зам (муруйг ×25 томруулж), тэрэг ---- */
  X.add(X.box(16.6, 0.04, 7.0, "#d6d0c4", { r: 0.95 }), 0, -0.04, 0);
  const mRail = X.mat("#9ca3af", { m: 0.85, r: 0.3 }), mBal = X.mat("#9b9486", { r: 0.95 });
  const sl = imesh(X, boxG(1, 1, 1), X.mat("#6b4f3a", { r: 0.9 }), NSL); X.tag(sl, "Төмөр бетон дэр (0.55 м алхамтай)");
  const dots = imesh(X, new T.CylinderGeometry(0.06, 0.06, 0.02, 10), own(X, "#f59e0b", { e: "#f59e0b", ei: 0.6 }), NDOT); X.tag(dots, "Тэрэгний төвийн туулсан зам y(x) (хөндлөн ×25)");
  const Rv = () => (Rm() ? Rm() * K / E : 0);
  const cpt = (s, o = 0) => { const R0 = Rv(); if (!R0) return [s, o, 0]; const t = s / R0; return [R0 * Math.sin(t) + Math.sin(t) * o, -R0 * (1 - Math.cos(t)) + Math.cos(t) * o, t]; };
  function buildTrack() {
    for (const m of [rail, bal]) if (m) { X.g.remove(m); m.geometry.dispose(); }
    const N = Rv() ? 40 : 1, L0 = 9.5, gs = [], gb = [];
    for (let i = 0; i < N; i++) { const s0 = -L0 + 2 * L0 * i / N, s1 = -L0 + 2 * L0 * (i + 1) / N;
      for (const sd of [-1, 1]) { const p = cpt(s0, sd * 0.7975 * K), q = cpt(s1, sd * 0.7975 * K); gs.push(beamG([p[0], RT - 0.085 * K, p[1]], [q[0], RT - 0.085 * K, q[1]], 0.075 * K, 0.17 * K)); }
      const p = cpt(s0), q = cpt(s1); gb.push(beamG([p[0], 0.09, p[1]], [q[0], 0.09, q[1]], 3.4 * K, 0.18)); }
    rail = new T.Mesh(mergeG(gs), mRail); bal = new T.Mesh(mergeG(gb), mBal); X.g.add(rail, bal);
    X.tag(rail, "Зам: Р65 төмөр, цариг 1520 мм (муруйг харагдахуйц ×25 томруулсан)");
  }
  const bog = bogie18(X, { helix: true, cast: "#44403c" }); bog.g.scale.setScalar(K); bog.g.position.y = RT; X.g.add(bog.g);
  bog.ws.forEach((w) => X.tag(w, "Дугуйн хос РУ1Ш-957: тэнхлэг + 2 дугуй Ø957 мм, гулсах гадаргуу конус (1/20 …)"));
  bog.sf.forEach((f) => X.tag(f, "Хажуугийн рам (цутгамал): буксын нүх, пүршний суурь"));
  X.tag(bog.bol, "Рессорын дээд дам нуруу: подпятник (их бие эргэх тулгуур), скользун"); bog.spr.forEach((m) => X.tag(m, "Пүршний багц: 7 хос пүрш (гадна + дотор), үрэлтийн шаантаг"));
  const tool = new T.Mesh(boxG(1, 1, 1), own(X, "#facc15", { e: "#facc15", ei: 0.7, op: 0.9 })); tool.visible = false; X.g.add(tool); X.tag(tool, "Хэмжих багаж (шаблон, штангенциркуль)");
  const flash = new T.Mesh(new T.SphereGeometry(0.22, 14, 10), own(X, "#ef4444", { e: "#ef4444", ei: 1.2, op: 0.75 })); flash.visible = false; X.g.add(flash);
  const lL = X.label("", [0, RT + 3.0, 0]), lT = X.label("", [0, 0, 0]), lH = X.label("Гребень төмөрт шүргэлээ!", [0, 0, 0], { cls: "hot" }); lT.show(false); lH.show(false);

  function lam() { const g = cone()[1]; return { g, lw: klW(g), lb: klB(g), vc: vCr(g) }; }
  function chart() {
    const cv = oneOf(P.cv, ["yx", "fv", "slip"], "yx"), Lm = lam(), d = dlt(), ym = d / 2, v = num(P.v, 20, 160, 80);
    if (cv === "yx") { X.chartCfg({ x: "x, м (замын дагуу)", y: "y, мм (хөндлөн)", series: [{ n: `Дугуйн хос λ = ${nf(Lm.lw, 1)} м`, c: "#2563eb" }, { n: `Тэрэг λт = ${nf(Lm.lb, 1)} м`, c: "#dc2626" }],
        xr: [0, 60], yr: [-Math.ceil(ym + 1), Math.ceil(ym + 1)], lines: [{ y: ym, n: "гребень", c: "#64748b" }, { y: -ym, c: "#64748b" }] });
      const a = [], b = [], A0 = Math.min(ym, 4);
      for (let x = 0; x <= 60; x += 0.5) { a.push([x, +(A0 * Math.sin(TAU * x / Lm.lw)).toFixed(3)]); b.push([x, +(A0 * Math.sin(TAU * x / Lm.lb)).toFixed(3)]); }
      X.plotSet(0, a); X.plotSet(1, b); return; }
    if (cv === "fv") { const ks = Object.keys(CONES); X.chartCfg({ x: "v, км/ц", y: "f (тэрэг), Гц", series: ks.map((k, i) => ({ n: CONES[k][0].split(" ")[0], c: ["#2563eb", "#16a34a", "#f59e0b", "#dc2626"][i] })),
        xr: [0, 160], yr: null, lines: [{ x: v, n: `v = ${v}`, c: "#64748b" }] });
      ks.forEach((k, i) => {
        const lb = klB(CONES[k][1]), vc = vCr(CONES[k][1]), pts = []; for (let u = 0; u <= Math.min(160, vc); u += 10) pts.push([u, +(u / 3.6 / lb).toFixed(3)]);
        if (vc < 160) pts.push([+vc.toFixed(1), +(vc / 3.6 / lb).toFixed(3)]); X.plotSet(i, pts);
      }); return; }
    X.chartCfg({ x: "R, м", y: "Гулсалт ξ, %", series: [{ n: `Сонгосон γ, δ = ${nf(d, 1)} мм`, c: "#dc2626" }, { n: "γ = 1/20", c: "#2563eb" }, { n: "Элэгдсэн 0.30", c: "#16a34a" }],
      xr: [150, 2000], yr: null, lines: Rm() ? [{ x: Rm(), n: `R = ${Rm()} м`, c: "#64748b" }] : [] });
    [Lm.g, 0.05, 0.3].forEach((g, i) => { const pts = []; for (let R = 150; R <= 2000; R += 50) pts.push([R, +(100 * curveK(R, g, d).xi).toFixed(4)]); X.plotSet(i, pts); });
  }
  function showTool(kind) {
    toolT = 2.2; tool.visible = true; const y0 = RT + 0.4785 * K, xw = -0.925 * K + bog.g.position.x, z0 = bog.g.position.z;
    if (kind === "g") { tool.scale.set(0.06, 0.06, 1.52 * K); tool.position.set(1.6 * K, RT - 0.016 * K, 0); lT.set(`Цариг: ${nf(mz.g, 1)} мм`); lT.pos = [1.6 * K, RT + 0.5, 0]; }
    else if (kind === "b") { tool.scale.set(0.06, 0.06, 1.44 * K); tool.position.set(xw, y0 - 0.03, z0); lT.set(`Дотор талын зай: ${nf(mz.bb, 1)} мм`); lT.pos = [xw, y0 + 0.9, z0]; }
    else { tool.scale.set(0.3, 0.3, 0.12); tool.position.set(xw, RT - 0.05, z0 + 0.735 * K); lT.set(`Гребень: ${nf(mz.sd[0], 1)} / ${nf(mz.sd[1], 1)} мм`); lT.pos = [xw, RT + 0.6, z0 + 0.735 * K]; }
    lT.show(true);
  }
  function meas(kind) {
    nrec++; showTool(kind);
    if (kind === "g") { mg = true; X.row(["Замын цариг", mz.g, "мм", "1520 (+8 / −4)", ck(mz.g >= BG.gMin && mz.g <= BG.gMax)]); }
    else if (kind === "b") { mb = true; X.row(["Дугуйн дотор талын зай", mz.bb, "мм", "1440 ± 3", ck(Math.abs(mz.bb - BG.bb) <= BG.bbT + 1e-9)]); }
    else { ms = true; mz.sd.forEach((v, i) => X.row([`Гребенийн зузаан (${i ? "баруун" : "зүүн"})`, v, "мм", "24 … 33", ck(v >= BG.sdMin && v <= BG.sdMax)])); }
    if (mg && mb && ms) { X.step(0); X.row(["Завсар δ = цариг − (дотор + 2 гребень)", +dlt().toFixed(1), "мм", `хөндлөн чөлөө ±${nf(dlt() / 2, 1)} мм`, ""]); chart(); }
  }
  function recHunt() {
    const Lm = lam(), v = num(P.v, 20, 160, 80), f = v / 3.6 / Lm.lb, st = v < Lm.vc, i = Object.keys(CONES).indexOf(P.cone);
    hs |= 1 << Math.max(0, i); if (!st) hu = true; nrec++;
    X.row([`Синусан: γ = ${cone()[0]}, v = ${v} км/ц`, +Lm.lb.toFixed(2), "м (λт)", `λ = ${nf(Lm.lw, 1)} м, f = ${nf(f, 2)} Гц, v_кр ≈ ${nf(Lm.vc, 0)} км/ц`, st ? "✓ тогтвортой" : "✗ тогтворгүй"]);
    let n = 0; for (let k = 0; k < 4; k++) if (hs & (1 << k)) n++; if (n >= 3) X.step(1); if (hu) X.step(2);
  }
  function recCurve() {
    const R = Rm(); if (!R) { X.note("Эхлээд муруйн радиус R-ийг сонгоно уу", true); return; }
    const g = lam().g, c = curveK(R, g, dlt()); rcm |= 1 << RADS.indexOf(String(R)); if (mg && mb && ms) rcd = true; nrec++;
    X.row([`Муруй R = ${R} м, γ = ${cone()[0]}`, +(100 * c.xi).toFixed(3), "% (ξ)", `θ = ${nf(c.th / D2R, 2)}°, α = ${nf(c.al * 1000, 2)} мрад, R_min = ${nf(c.Rmin, 0)} м`, c.xi > 0 ? "гулсалттай" : "цэвэр өнхрөлт"]);
    let n = 0; for (let k = 0; k < 4; k++) if (rcm & (1 << k)) n++; if (n >= 2) X.step(3);
  }
  function summary() {
    const dec = oneOf(P.dec, ["none", "ok", "bad"], "none"), s1 = mg && mb && ms, s2 = dec !== "none" && (dec === "ok") === mz.ok;
    let nh = 0, nc = 0; for (let k = 0; k < 4; k++) { if (hs & (1 << k)) nh++; if (rcm & (1 << k)) nc++; }
    const sc = 20 * s1 + 20 * s2 + 20 * (nh >= 3) + 10 * hu + 15 * (nc >= 2) + 15 * rcd; X.step(4);
    X.result(`<b>Явах ангийн дүгнэлт — ${sc}/100</b><br>${ck(s1)} Хэмжилт: цариг ${mg ? nf(mz.g, 1) : "—"}, дотор талын зай ${mb ? nf(mz.bb, 1) : "—"}, гребень ` +
      `${ms ? mz.sd.map((v) => nf(v, 1)).join(" / ") : "—"} мм; завсар δ = ${s1 ? nf(dlt(), 1) : "—"} мм<br>` +
      `${ck(s2)} Дугуйн хосны шийдвэр: ${dec === "ok" ? "тэнцэнэ" : dec === "bad" ? "тэнцэхгүй" : "гаргаагүй"} (бодитоор ` +
        `${mz.ok ? "тэнцэнэ" : "тэнцэхгүй — " + (Math.abs(mz.bb - BG.bb) > BG.bbT ? "дотор талын зай" : "гребень нимгэн")})<br>` +
      `${ck(nh >= 3)} Синусан хөдөлгөөн: ${nh} конуст бүртгэсэн (≥ 3)<br>${ck(hu)} Тогтворгүй (v > v_кр) тохиолдлыг илрүүлсэн<br>${ck(nc >= 2)} Муруй: ${nc} радиус (≥ 2)<br>${ck(rcd)} Муруйн гулсалтыг ` +
        `хэмжсэн завсраар тооцсон`);
    return sc;
  }
  function recalc() { chart(); const Lm = lam(), v = num(P.v, 20, 160, 80); lL.set(`λт = ${nf(Lm.lb, 1)} м · f = ${nf(v / 3.6 / Lm.lb, 2)} Гц${v >= Lm.vc ? " · тогтворгүй!" : ""}`); }
  const I = {
    title: "Дугуйн хос ба тэрэг 18-100: хэмжилт, синусан хөдөлгөөн, муруй",
    goal: "Тэрэг 18-100 ба дугуйн хос (Ø957)-ын явах ангийн үндсэн хэмжээг <b>хэмжиж нормтой тулгах</b> (цариг 1520, дотор талын зай 1440 ± 3, гребенийн зузаан, завсар) ба дугуйн хосыг тэнцэх эсэхийг " +
      "шийдэх; конус гадаргуутай дугуйн хос, тэргэнцрийн <b>синусан хөдөлгөөн</b>-ийг Клингелийн томьёогоор (λ, f = v/λ) судалж, конус ба хурдны нөлөө, тогтворгүй болох хурдыг харах; <b>муруйд</b> " +
      "тэрэг эргэх өнцөг, довтлох өнцөг, радиусын зөрүүгээс үүсэх <b>дугуйн гулсалт</b>-ыг тооцох.",
    kit: ["Тэрэг 18-100: бааз 1850 мм, 2 дугуйн хос РУ1Ш-957, 2 хажуугийн рам, рессорын дээд дам нуруу, 2 × 7 хос пүрш", "Дугуй Ø957 мм (r₀ = 0.4785 м), гулсах тойргийн хоорондох зай s ≈ 1580 " +
      "мм", "Конус: 1/20 (шинэ), 1/10, 1/7, элэгдсэн (эквивалент γ ≈ 0.30)", "Цариг хэмжигч шаблон, дугуйн хосны дотор талын зай хэмжигч, гребенийн шаблон (seed-ээр бодит утга)", "Вагоны бааз (пятник " +
      "хоорондох) 8.65 м — тэрэг эргэх өнцөгт", "Эгзэгтэй хурдны сургалтын загвар v_кр ≈ 31.3/√γ км/ц"],
    theory: "<p><b>Хэмжээ.</b> Цариг 1520 мм (+8/−4, сургалтын); дугуйн дотор талын зай 1440 ± 3 мм; гребенийн зузаан 24–33 мм (ачааны). Хөндлөн завсар δ = цариг − (дотор талын зай + 2·гребень) — " +
      "дугуйн хос төмрийн хооронд ±δ/2 чөлөөтэй шилжинэ.</p>" +
      "<p><b>Клингел.</b> Конус гадаргуутай (γ) дугуйн хос хөндлөн шилжихэд гулсах радиус r₀ ± γy болж эргэн тэнхлэг рүүгээ буцна → синусан зам: <b>λ = 2π√(r₀·s/(2γ))</b> (s — гулсах тойргийн зай). " +
        "Хатуу тэрэгт (бааз 2a): λ<sub>т</sub> = λ·√(1 + (2a/s)²). Давтамж <b>f = v/λ</b>. Конус их (элэгдсэн) → λ богино, f өндөр; тодорхой хурдаас (v<sub>кр</sub>) дээш хэлбэлзэл унтрахгүй өсөж " +
        "гребень төмөрт цохино (сургалтын загвар v<sub>кр</sub> ≈ 31.3/√γ км/ц). Гурван хэсэгт тэрэгний бодит λ нь дугуйн хос ба хатуу тэрэгний хооронд.</p>" +
      "<p><b>Муруй.</b> Тэрэг их биеэс θ = arcsin(l/(2R)) өнцгөөр эргэнэ (l — вагоны бааз); хөвч байрлалд довтлох өнцөг α ≈ a/R. Цэвэр өнхрөхөд гадна, дотор дугуйн радиусын зөрүү Δr = r₀·s/R " +
        "шаардлагатай; конусаар гарах хамгийн их нь 2γ·δ/2 → дутуу хэсэг нь <b>гулсалт ξ = s/R − γδ/r₀</b> (ξ > 0 үед элэгдэл, эсэргүүцэл өснө); цэвэр өнхрөх хамгийн бага радиус R<sub>min</sub> = r₀·s/(γδ).</p>",
    safety: "Явах ангийн хэмжилтийг зогссон, тоормосолсон, баганаар бэхэлсэн вагонд, хэмжих багажийг шалгаж (тохируулга) хийнэ. Дотор талын зай, гребенийн зузаан нормоос гарсан дугуйн хосыг ашиглалтад " +
      "гаргахгүй — замаас гарах, сумаар (стрелка) орохдоо гацах аюултай. Синусан хөдөлгөөн тогтворгүй (элэгдсэн профиль, их хурд) үед хурдыг бууруулж, дугуйн профилийг зорно.",
    steps: ["Цариг, дугуйн дотор талын зай, гребенийн зузааныг хэмжиж завсар δ-г тогтоо", "3-аас доошгүй конуст синусан хөдөлгөөнийг (λ, f) бүртгэ", "Хурдыг нэмж тогтворгүй болох тохиолдлыг ол " +
      "(элэгдсэн конус)", "Муруйн 2-оос доошгүй радиуст θ, α, гулсалтыг тооцоол", "Дугуйн хосыг тэнцэх эсэхийг шийдээд «Дүгнэлт»"],
    params: [
      { k: "cone", n: "Дугуйн конус", opts: Object.keys(CONES).map((k) => [k, CONES[k][0]]), v: "c20" },
      { k: "v", n: "Хурд v", u: "км/ц", min: 20, max: 160, step: 5, v: 80 },
      { k: "R", n: "Замын төлөв", opts: [["0", "Шулуун зам"], ...RADS.map((r) => [r, `Муруй R = ${r} м`])], v: "0" },
      { k: "slow", n: "Удаашруулах", opts: [["0.25", "×0.25"], ["0.1", "×0.1"], ["0.04", "×0.04"]], v: "0.1" },
      { k: "cv", n: "График", opts: [["yx", "y(x): синусан зам"], ["fv", "f(v): давтамж ба хурд"], ["slip", "ξ(R): муруй дахь гулсалт"]], v: "yx" },
      { k: "dec", n: "Дугуйн хосны шийдвэр", opts: [["none", "— (гаргаагүй)"], ["ok", "Тэнцэнэ"], ["bad", "Тэнцэхгүй — засварт"]], v: "none" },
    ],
    actions: [{ k: "mg", n: "Цариг хэмжих", icon: "eye" }, { k: "mb", n: "Дотор талын зай хэмжих", icon: "eye" }, { k: "ms", n: "Гребенийн зузаан хэмжих", icon: "eye" },
      { k: "rh", n: "Синусан хөдөлгөөн бүртгэх", icon: "rec", pri: true }, { k: "rc", n: "Муруйг тооцох", icon: "zap" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "x, м", y: "y, мм", type: "line", series: [{ n: "Дугуйн хос" }, { n: "Тэрэг" }, { n: "" }, { n: "" }] },
    cols: ["Хэмжилт / тохиолдол", "Утга", "Нэгж", "Норм / тайлбар", "Дүгнэлт"],
    view: { pos: [6.2, 7.4, 11.6], target: [0, 1.4, 0] },
    reset() { seed = newSeed(); initSeed(); mg = mb = ms = hu = rcd = false; hs = rcm = 0; nrec = 0; A = 2; buildTrack(); recalc(); X.clearRows(); X.result(null); },
    onParam(k) { if (k === "R") { buildTrack(); A = 2; } if (k !== "dec") recalc(); },
    onAction(k) {
      if (k === "mg" || k === "mb" || k === "ms") meas(k[1]);
      else if (k === "rh") recHunt();
      else if (k === "rc") recCurve();
      else if (k === "chk") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const ds = dt * slow(), Lm = lam(), v = num(P.v, 20, 160, 80) / 3.6, R = Rm(), ym = Math.max(0.5, dlt() / 2), c = R ? curveK(R, Lm.g, dlt()) : null;
      if (R) A += (0.3 - A) * Math.min(1, ds * 1.5); else A = clamp(A * Math.exp(0.9 * (v * 3.6 / Lm.vc - 1) * ds), 0.3, ym);
      ph = (ph + TAU * v * ds / Lm.lb) % TAU; phw = (phw + v * ds / BG.r0) % TAU; off = (off + v * ds * K) % DSL;
      let y = (c ? c.y * 1000 : 0) + A * Math.sin(ph); const hit = Math.abs(y) >= ym - 0.02; y = clamp(y, -ym, ym);
      const psi = c ? 0 : A * TAU / Lm.lb * Math.cos(ph) / 1000;
      bog.g.position.z = y / 1000 * E * K; bog.g.rotation.y = psi * E; for (const w of bog.ws) w.rotation.z = -phw;
      if (hit && hitT <= 0) { hitT = 0.6; flash.position.set(-0.925 * K, RT + 0.05, bog.g.position.z + Math.sign(y || 1) * 0.74 * K); }
      hitT -= dt; flash.visible = hitT > 0; lH.show(hitT > 0 && !c); lH.pos = [flash.position.x, RT + 1.3, flash.position.z];
      for (let i = 0; i < NSL; i++) { const s = ((i * DSL + off) % (NSL * DSL)) - NSL * DSL / 2, p = cpt(-s); put(sl, i, p[0], 0.17, p[1], 0.25 * K, 0.15 * K, 2.75 * K, p[2]); }
      for (let i = 0; i < NDOT; i++) {
        const s = -((i * DSL / 4 + off) % (NDOT * DSL / 4)) - 0.25, yy = (c ? c.y * 1000 : 0) + A * Math.sin(ph + TAU * (s / K) / Lm.lb), p = cpt(s, clamp(yy, -ym, ym) / 1000 * E * K);
        put(dots, i, p[0], 0.57, p[1]);
      }
      U(sl); U(dots);
      if (toolT > 0) { toolT -= dt; if (toolT <= 0) { tool.visible = false; lT.show(false); } }
    },
    read() {
      const Lm = lam(), v = num(P.v, 20, 160, 80), R = Rm(), d = dlt(), c = R ? curveK(R, Lm.g, d) : null, f = v / 3.6 / Lm.lb;
      return [["Конус γ", `${cone()[0]} · ${nf(Lm.g, 3)}`], ["λ: дугуйн хос · тэрэг", `${nf(Lm.lw, 1)} · ${nf(Lm.lb, 1)}`, "м"], ["Давтамж f (тэрэг)", nf(f, 2), "Гц"],
        ["Эгзэгтэй хурд (сургалтын)", `${nf(Lm.vc, 0)}${v >= Lm.vc ? " — v хэтэрсэн!" : ""}`, "км/ц"], ["Завсар δ", mg && mb && ms ? `${nf(d, 1)} (±${nf(d / 2, 1)})` : `${BG.d0} (нэрлэсэн)`, "мм"],
        ["Муруй: θ · α", c ? `${nf(c.th / D2R, 2)}° · ${nf(c.al * 1000, 2)} мрад` : "шулуун зам"], ["Гулсалт ξ · R_min", c ? `${nf(c.xi * 100, 3)} % · ${nf(c.Rmin, 0)} м` : "—"],
        ["Хэмжилт", `${(mg ? 1 : 0) + (mb ? 1 : 0) + (ms ? 1 : 0)}/3`]];
    },
    busy: () => false,
    snap: () => ({ seed, mg, mb, ms, hs, hu, rcm, rcd, nrec }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; initSeed(); mg = s.mg === true; mb = s.mb === true; ms = s.ms === true; hu = s.hu === true; rcd = s.rcd === true;
      hs = Math.round(num(s.hs, 0, 15, 0)); rcm = Math.round(num(s.rcm, 0, 15, 0)); nrec = Math.round(num(s.nrec, 0, 999, 0)); buildTrack(); recalc();
    },
    dispose() { for (const m of [rail, bal]) if (m) m.geometry.dispose(); },
  };
  return I;
};

/* ======================= susp — пүрш, үрэлтийн шаантаг, гидравлик унтраагуур, чөлөөт хэлбэлзэл ======================= */
// Тэрэг 18-100-ийн пүрш (сургалтын хэмжээ, мм): d — утас, D — дундаж диаметр, na — ажлын ороодос, H0 — чөлөөт, Hs — битүү шахагдсан өндөр
const SPR = { o: { n: "гадна", d: 30, D: 160, na: 4.5, H0: 249, Hs: 180 }, i: { n: "дотор", d: 19, D: 98, na: 6.5, H0: 249, Hs: 152 } };
const GSH = 78.5e3, SH0 = [245, 253], SCT = 0.08, SA = 15, DA = 25, VR = 0.3, BN = [40, 60], X0 = 20, PT0 = 17.6, PQ = 69.5, FR = [0.05, 0.12];
const SPOS = [[-0.1, 0.175], [0.1, 0.175], [-0.2, 0], [0, 0], [0.2, 0], [-0.1, -0.175], [0.1, -0.175]]; // багц дахь 7 байрлал, м
const TESTS = [["spr", "Пресс: пүршний F–f"], ["set", "Пүршний багц: статик суулт"], ["wdg", "Үрэлтийн шаантаг: гистерезис"],
  ["dmp", "Гидравлик унтраагуур: F(v)"], ["osc", "Чөлөөт хэлбэлзэл x(t)"]];
const OSN = { none: "Унтралтгүй", dry: "Хуурай үрэлт (шаантаг)", visc: "Зуурамтгай (гидравлик)" }, OSI = { none: 0, dry: 1, visc: 2 };
const SVO = [["none", "— (гаргаагүй)"], ["ok", "Бүх пүрш тэнцэнэ"]];
for (let j = 1; j <= 7; j++) SVO.push([`o${j}`, `Пүрш ${j}, гадна — солих`], [`i${j}`, `Пүрш ${j}, дотор — солих`]);
const cNom = (k) => GSH * SPR[k].d ** 4 / (8 * SPR[k].D ** 3 * SPR[k].na) / 1000; // c = G·d⁴/(8·D³·n), кН/мм (G = 78.5 ГПа)
const CSET = 7 * (cNom("o") + cNom("i"));
const dF = (v, b) => (v <= VR ? b * v : b * VR + 0.3 * b * (v - VR)); // кН (v — м/с, β — кН·с/м); v > VR үед хамгаалах хавхлага нээгдэнэ
// чөлөөт хэлбэлзэл (аналитик): none — x₀·cos ω₀t; visc — e^(−ζω₀t); dry — хагас үе бүрт тэнцвэр ±a руу шилжиж, |x| ≤ a үед зогсоно
function oscAt(tp, t, o) {
  const { w, x0, a, z } = o;
  if (tp === "visc") { const q = Math.sqrt(1 - z * z), wd = w * q; return x0 * Math.exp(-z * w * t) * (Math.cos(wd * t) + z / q * Math.sin(wd * t)); }
  if (tp !== "dry" || a < 1e-6) return x0 * Math.cos(w * t);
  let x = x0, t0 = 0; const hp = Math.PI / w;
  for (let k = 0; k < 400 && Math.abs(x) > a + 1e-9; k++) { const e = Math.sign(x) * a; if (t < t0 + hp) return e + (x - e) * Math.cos(w * (t - t0)); x = 2 * e - x; t0 += hp; }
  return x;
}
M.susp = (X) => {
  const P = X.p, QS = 8, XP = -5.4, XD = 5.4, YB = 0.25, low = isLow();
  let seed = newSeed(), SP = [], bad = -1, bt = 0, dB = 50, PP = [], hr = false, SR = [], WL = [], DP = [], OR = {}, os = null, nrec = 0;
  let hS = 201, aW = 0, aD = 0;
  const gD = gate(8);
  const tst = () => oneOf(P.test, TESTS.map((t) => t[0]), "spr"), pos = () => Math.round(num(P.sp, 1, 7, 1)) - 1, knd = () => oneOf(P.kind, ["o", "i"], "o");
  const idx = () => pos() * 2 + (knd() === "i" ? 1 : 0), Fp = () => num(P.F, 0, 40, 0), ld = () => num(P.load, 0, 100, 100);
  const phi = () => num(P.fr, 0, 0.2, 0.08), zt = () => num(P.zt, 0.02, 0.4, 0.1), frq = () => num(P.freq, 0.25, 3, 1);
  const otp = () => oneOf(P.dmp, ["none", "dry", "visc"], "dry"), snm = (i) => `Пүрш ${(i >> 1) + 1} (${i % 2 ? "дотор" : "гадна"})`;
  // хэмжилтийн жижиг алдаа: seed, пүрш, хүчээс тогтмол (дахин хэмжихэд ижил)
  const hn = (a, b) => rng((seed ^ Math.imul(a + 1, 0x9E3779B1) ^ Math.imul(Math.round(b * 100) + 7, 0x85EBCA77)) >>> 0)() - 0.5;
  function initSeed() {
    const r = rng(seed); SP = [];
    for (let i = 0; i < 14; i++) { const k = i % 2 ? "i" : "o"; SP.push({ k, H0: +(SPR[k].H0 + 3 * (r() - 0.5)).toFixed(1), c: cNom(k) * (1 + 0.05 * (r() - 0.5)), Hs: SPR[k].Hs }); }
    bad = r() < 0.8 ? Math.floor(r() * 14) : -1; bt = bad < 0 ? 0 : r() < 0.6 ? 1 : 2;
    if (bt === 1) SP[bad].H0 = +(237 + 5 * r()).toFixed(1); // суусан пүрш
    if (bt === 2) { SP[bad].H0 = +(245.5 + 1.5 * r()).toFixed(1); SP[bad].c *= 1.12 + 0.08 * r(); } // хугарсан ороодос — ажлын ороодос цөөрч хатуурна
    dB = r() < 0.35 ? 22 + 8 * r() : 44 + 12 * r(); // тос алдсан ба хэвийн унтраагуур
  }
  const Hm = (i, F) => { const s = SP[i], H = s.H0 - F / s.c; return H <= s.Hs + 0.05 ? s.Hs : Math.max(s.Hs, +(H + 0.5 * hn(i, F)).toFixed(1)); };
  const vOf = (f) => TAU * f * DA / 1000, dFm = (f) => +(dF(vOf(f), dB) * (1 + 0.03 * hn(99, f))).toFixed(2);
  // багц: зэрэгцээ 14 пүрш, H0 өөр байж болно → хавтангийн өндөр h-г хагаслах аргаар (ΣcᵢΔᵢ = P)
  function stat(l) {
    const Pq = (PT0 + PQ * clamp(l, 0, 100) / 100) * GR / 4, Fh = (h) => SP.reduce((a, s) => a + s.c * Math.max(0, s.H0 - h), 0);
    const hs = SPR.o.Hs, solid = Fh(hs) < Pq; let lo = hs, hi = 262;
    if (!solid) for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (Fh(m) > Pq) lo = m; else hi = m; }
    const h = solid ? hs : (lo + hi) / 2, ct = SP.reduce((a, s) => a + (s.H0 > h ? s.c : 0), 0), f = SPR.o.H0 - h;
    return { P: Pq, h, f, ct, f0: f > 0.05 ? Math.sqrt(GR / (f / 1000)) / TAU : NaN, res: h - hs, solid };
  }
  function fitSp(i) {
    const p = PP[i].filter((q) => q[1] > SP[i].Hs + 0.5), n = p.length; if (n < 3) return null;
    let sx = 0, sy = 0, sxx = 0, sxy = 0, lo = Infinity, hi = -Infinity;
    for (const [F, H] of p) { sx += F; sy += H; sxx += F * F; sxy += F * H; lo = Math.min(lo, F); hi = Math.max(hi, F); }
    const d = n * sxx - sx * sx; if (hi - lo < 4 || d < 1e-9) return null;
    const a = (n * sxy - sx * sy) / d; return a < -1e-6 ? { c: -1 / a, H0: (sy - a * sx) / n } : null;
  }
  const nC = () => { let n = 0; for (let i = 0; i < 14; i++) if (fitSp(i)) n++; return n; };
  function bHat() {
    const p = DP.map((f) => [vOf(f), dFm(f)]).filter((q) => q[0] <= VR + 1e-9); if (p.length < 3) return null;
    let a = 0, b = 0; for (const [v, F] of p) { a += F * v; b += v * v; } return b > 0 ? a / b : null;
  }
  function oscP(e) { const S0 = stat(e[0]), f = Math.max(0.5, S0.f); return { w: Math.sqrt(9810 / f), x0: Math.min(X0, f / 2), a: e[1] * S0.P / Math.max(1e-3, S0.ct), z: e[2] }; }
  function loop(l, f) {
    const S0 = stat(l), Ft = f * S0.P, pts = [];
    for (let k = 0; k <= 72; k++) { const a = TAU * k / 72, x = SA * Math.sin(a); pts.push([+x.toFixed(2), +(S0.P + S0.ct * x + (Math.cos(a) >= 0 ? Ft : -Ft)).toFixed(2)]); }
    return pts;
  }
  function curve(tp, o, tm) { const pts = []; for (let k = 0; k * 0.02 <= tm + 1e-9; k++) pts.push([+(k * 0.02).toFixed(2), +oscAt(tp, k * 0.02, o).toFixed(3)]); return pts; }

  /* ---- 3D: пол; пресс (x = −5.4), пүршний багц + шаантаг (x = 0, ×0.8), унтраагуурын стенд (x = 5.4) ---- */
  X.add(X.box(16.6, 0.04, 7.0, "#d6d0c4", { r: 0.95 }), 0, -0.04, 0);
  const mBlue = X.mat("#1d4ed8", { m: 0.3, r: 0.5 }), mCast = X.mat("#57534e", { m: 0.35, r: 0.6 }), mSt = X.mat("#9ca3af", { m: 0.8, r: 0.3 });
  const mDk = X.mat("#1f2937", { m: 0.5, r: 0.45 }), mCr = X.mat("#e5e7eb", { m: 0.9, r: 0.2 }), mO = X.mat("#475569", { m: 0.6, r: 0.4 }), mI = X.mat("#94a3b8", { m: 0.6, r: 0.4 });
  const mSel = own(X, "#f59e0b", { e: "#f59e0b", ei: 0.35, m: 0.5, r: 0.4 }), mCrk = own(X, "#dc2626", { e: "#dc2626", ei: 0.9 });
  const pr = new T.Group(); pr.position.x = XP; X.g.add(pr);
  const prF = new T.Mesh(mergeG([boxG(3.6, 0.45, 2.4), cylG(0.14, 5.2, -1.5, 0.45, 0, 14), cylG(0.14, 5.2, 1.5, 0.45, 0, 14), boxG(3.8, 0.55, 1.0, 0, 5.6),
    cylG(0.42, 1.0, 0, 4.6, 0, 22)]), mBlue);
  pr.add(prF); X.tag(prF, "Гидравлик пресс 0–40 кН: пүршийг шахаж хүч F ба өндөр H-г хэмжинэ");
  const pS = { o: new T.Mesh(helixGeo(0.8, 0.15, 2.49, 6), mO), i: new T.Mesh(helixGeo(0.49, 0.095, 2.49, 8), mI) };
  for (const k of ["o", "i"]) { pS[k].position.y = 0.45; pr.add(pS[k]); X.tag(pS[k], "Пресс дээрх пүрш (сонгосон байрлал)"); }
  const plt = new T.Mesh(boxG(2.6, 0.14, 2.0), mSt), ram = new T.Mesh(cylG(0.22, 1, 0, 0, 0, 16), mCr), crP = new T.Mesh(boxG(0.36, 0.1, 0.26), mCrk);
  pr.add(plt, ram, crP); X.tag(crP, "Хугарсан ороодос!");
  const gP = gauge(X, { r: 0.45, min: 0, max: 40, step: 10, red: 30, unit: "кН", title: "F" }); gP.g.position.set(XP + 1.5, 2.6, 0.3); X.g.add(gP.g);
  const scP = X.screen(3.2, 1.0, { px: 512, bg: "#0b1220" }); scP.mesh.position.set(XP, 6.75, 0.1); X.g.add(scP.mesh);
  const sb = new T.Mesh(mergeG([boxG(5.0, YB, 4.4), boxG(0.5, 3.6, 1.8, -3.05), boxG(0.5, 3.6, 1.8, 3.05)]), mCast); X.g.add(sb);
  X.tag(sb, "Хажуугийн рамын пүршний суурь ба багана (шаантаг үрэгдэх гадаргуу)");
  const gO = helixGeo(0.64, 0.12, 1.992, 6), gI = helixGeo(0.392, 0.076, 1.992, 8), SM = [];
  for (let i = 0; i < 14; i++) {
    const [px, pz] = SPOS[i >> 1], m = new T.Mesh(i % 2 ? gI : gO, i % 2 ? mI : mO); m.position.set(px * QS, YB, pz * QS); X.g.add(m); SM.push(m);
    X.tag(m, `${snm(i)} — дарж пресс дээр шалгана`, () => sel(i));
  }
  if (!low) SPOS.forEach(([px, pz], j) => X.label(String(j + 1), [px * QS, YB + 0.1, pz * QS + 0.9]));
  const crS = new T.Mesh(boxG(0.3, 0.1, 0.22), mCrk); X.g.add(crS); X.tag(crS, "Хугарсан ороодос (нүдээр үзлэгээр илэрнэ)");
  const bol = new T.Group(); X.g.add(bol);
  const bp = new T.Mesh(boxG(5.2, 0.55, 4.6), mCast); bol.add(bp); X.tag(bp, "Рессорын дээд дам нурууны үзүүр: их биеийн ачааг пүршний багцад дамжуулна");
  const wd = new T.Mesh(mergeG([boxG(0.42, 1.1, 1.5).rotateZ(-0.3).translate(-2.55, 0.05, 0), boxG(0.42, 1.1, 1.5).rotateZ(0.3).translate(2.55, 0.05, 0)]), mDk); bol.add(wd);
  X.tag(wd, "Үрэлтийн шаантаг (2): хажуугийн рамын баганад үрэгдэж хэлбэлзлийг хуурай үрэлтээр унтраана");
  const aP = arrow(X, "#dc2626", 0.08);
  const dm = new T.Group(); dm.position.x = XD; X.g.add(dm);
  const dFr = new T.Mesh(mergeG([boxG(3.6, 0.45, 2.4), boxG(0.3, 5.5, 0.3, -1.4, 0.45), boxG(0.3, 5.5, 0.3, 1.4, 0.45), boxG(3.4, 0.4, 0.8, 0, 5.95),
    cylG(0.36, 0.9, 0, 5.05, 0, 20)]), mBlue);
  dm.add(dFr); X.tag(dFr, "Унтраагуурын стенд: гидравлик хөтлүүр x = A·sin(2πft), хүч мэдрэгч");
  const dBd = new T.Mesh(mergeG([cylG(0.13, 0.4, 0, 0.45, 0, 12), cylG(0.3, 2.5, 0, 0.85, 0, 22), cylG(0.34, 0.12, 0, 3.3, 0, 22)]), mDk); dm.add(dBd);
  X.tag(dBd, "Гидравлик унтраагуур (зорчигчийн вагон): поршень тосыг хавхлагаар шахаж F = β·v эсэргүүцэл үүсгэнэ");
  const dRod = new T.Mesh(cylG(0.09, 1, 0, 0, 0, 12), mCr), aRod = new T.Mesh(cylG(0.14, 1, 0, 0, 0, 12), mCr), xh = new T.Mesh(boxG(2.5, 0.3, 0.5), mSt); dm.add(dRod, aRod, xh);
  const scD = X.screen(3.2, 1.6, { px: 512, bg: "#0b1220" }); scD.mesh.position.set(XD, 7.25, 0.1); X.g.add(scD.mesh);
  const lS = X.label("", [0, 4.6, 0]), lW = X.label("", [2.9, 3.9, 1.8]); lW.show(false);
  if (!low) [["Пресс", XP, 1.7], ["Пүршний багц · шаантаг", 0, 3.1], ["Унтраагуурын стенд", XD, 1.7]].forEach(([t, x, z]) => X.label(t, [x, 0.1, z]));
  const LK = { spr: [[XP, 3.0, 0], 10.5], set: [[0, 1.6, 0], 9], wdg: [[0, 1.6, 0], 9], dmp: [[XD, 3.6, 0], 11], osc: [[0, 1.6, 0], 9] };
  const look = () => { const l = LK[tst()]; X.look(l[0], l[1]); };

  function setPlate(h) {
    h = clamp(fin(h, 201), SPR.o.Hs + 1, 262); bol.position.y = YB + h * QS / 1000;
    for (let j = 0; j < 14; j++) SM[j].scale.y = Math.min(SP[j].H0, h) / 249;
    if (bt === 2) crS.position.y = YB + Math.min(SP[bad].H0, h) * QS / 2000 - 0.05;
  }
  function setX() {
    const yc = 4.15 + 0.5 * Math.sin(aD); xh.position.y = yc - 0.15;
    dRod.position.y = 3.42; dRod.scale.y = Math.max(0.05, yc - 0.15 - 3.42); aRod.position.y = yc + 0.15; aRod.scale.y = Math.max(0.05, 5.1 - yc - 0.15);
  }
  function drawD() {
    const f = frq(), vm = vOf(f), Fm = dFm(f), kf = Fm / Math.max(1e-6, dF(vm, dB)), th = aD;
    scD.set((c, W, H) => {
      const cx = W / 2, cy = H / 2 + 16, sx = (W / 2 - 34) / DA, sy = (H / 2 - 40) / Math.max(4, Fm * 1.1);
      const Fy = (a) => { const v = vm * Math.cos(a); return cy - Math.sign(v) * dF(Math.abs(v), dB) * kf * sy; };
      line2(c, [[24, cy], [W - 20, cy]], "#334155", 2); line2(c, [[cx, 36], [cx, H - 6]], "#334155", 2);
      const pts = []; for (let k = 0; k <= 72; k++) { const a = TAU * k / 72; pts.push([cx + DA * Math.sin(a) * sx, Fy(a)]); } line2(c, pts, "#38bdf8", 3);
      c.fillStyle = "#f59e0b"; c.beginPath(); c.arc(cx + DA * Math.sin(th) * sx, Fy(th), 8, 0, TAU); c.fill();
      txt(c, `f = ${nf(f, 2)} Гц · v = ${nf(vm, 3)} м/с · F = ${nf(Fm, 2)} кН`, cx, 18, { a: "center", c: "#e2e8f0", f: F(20) });
      txt(c, "x", W - 28, cy - 14, { c: "#94a3b8", f: F(18) }); txt(c, "F", cx + 10, 46, { c: "#94a3b8", f: F(18) });
    });
  }
  function upd() {
    const i = idx(), s = SP[i], Fv = Fp(), H = Hm(i, Fv), k = s.k, top = 0.45 + H / 100;
    pS.o.visible = k === "o"; pS.i.visible = k === "i"; pS[k].scale.y = H / 249;
    plt.position.y = top; ram.position.y = top + 0.14; ram.scale.y = Math.max(0.05, 4.8 - top - 0.14);
    crP.visible = i === bad && bt === 2; crP.position.set(0, 0.45 + H / 200 - 0.05, k === "o" ? 0.8 : 0.49);
    gP.set(Fv); scP.set([snm(i), `F = ${nf(Fv, 1)} кН`, `H = ${nf(H, 1)} мм${H <= s.Hs + 0.05 ? " · битүү!" : ""}`]);
    const S0 = stat(ld()); hS = S0.h; setPlate(hS);
    SM.forEach((m, j) => { m.material = j === i ? mSel : j % 2 ? mI : mO; });
    crS.visible = bt === 2; if (bt === 2) { const [px, pz] = SPOS[bad >> 1]; crS.position.x = px * QS; crS.position.z = pz * QS + (bad % 2 ? 0.392 : 0.64); }
    const pt = YB + hS * QS / 1000 + 0.55, La = 0.5 + 1.3 * S0.P / 214; aP.set(0, pt + La + 0.05, 0, 0, -1, 0, La);
    lS.set(`P = ${nf(S0.P, 1)} кН · f_ст = ${nf(S0.f, 1)} мм · f₀ = ${nf(S0.f0, 2)} Гц`); lS.pos = [0, pt + La + 0.6, 0];
    const Ft = phi() * S0.P; lW.set(`F_тр = ${nf(Ft, 1)} кН · ψ = ${nf(8 * Ft / (S0.ct * SA), 2)}`); lW.show(tst() === "wdg");
    setX(); drawD();
  }
  function chart() {
    const t = tst();
    if (t === "spr") {
      const i = idx(), k = SP[i].k, c0 = cNom(k), fs = SPR[k].H0 - SPR[k].Hs;
      X.chartCfg({ x: "f = 249 − H, мм", y: "F, кН", type: "lp", fit: true, xr: null, yr: null, lines: [],
        series: [{ n: snm(i), c: "#2563eb" }, { n: `Нэрлэсэн c = ${nf(c0, 3)} кН/мм`, c: "#94a3b8" }] });
      X.plotSet(0, PP[i].filter((q) => q[1] > SP[i].Hs + 0.5).map(([Fv, H]) => [+(SPR[k].H0 - H).toFixed(2), Fv]).sort((a, b) => a[0] - b[0]));
      X.plotSet(1, [[0, 0], [fs, +(c0 * fs).toFixed(2)]]); return;
    }
    if (t === "set") {
      X.chartCfg({ x: "P, кН (нэг багцад)", y: "f_ст, мм", type: "lp", fit: false, xr: [0, 240], yr: [0, 75], lines: [{ y: SPR.o.H0 - SPR.o.Hs, n: "битүү шахагдана", c: "#dc2626" }],
        series: [{ n: "Хэмжсэн", c: "#2563eb" }, { n: `Нэрлэсэн c_б = ${nf(CSET, 2)} кН/мм`, c: "#94a3b8" }] });
      X.plotSet(0, SR.map((l) => { const S0 = stat(l); return [+S0.P.toFixed(2), +S0.f.toFixed(2)]; }).sort((a, b) => a[0] - b[0]));
      X.plotSet(1, [[0, 0], [240, +(240 / CSET).toFixed(2)]]); return;
    }
    if (t === "wdg") {
      const w = WL[WL.length - 1];
      X.chartCfg({ x: "x, мм (+ шахалт)", y: "F, кН", type: "line", fit: false, xr: [-18, 18], yr: null, lines: [],
        series: [{ n: `Одоогийн φ = ${nf(phi(), 2)}`, c: "#dc2626" }, { n: w ? `Бүртгэсэн φ = ${nf(w[1], 2)}, ${w[0]}%` : "Бүртгэсэн", c: "#2563eb" }] });
      X.plotSet(0, loop(ld(), phi())); X.plotSet(1, w ? loop(w[0], w[1]) : []); return;
    }
    if (t === "dmp") {
      const ln = (b) => [[0, 0], [VR, +(b * VR).toFixed(2)], [0.5, +dF(0.5, b).toFixed(2)]];
      X.chartCfg({ x: "v_max, м/с", y: "F_max, кН", type: "lp", fit: false, xr: [0, 0.5], yr: [0, 26], lines: [{ x: VR, n: "хавхлага", c: "#64748b" }],
        series: [{ n: "Хэмжсэн", c: "#dc2626" }, { n: `β = ${BN[0]}`, c: "#94a3b8" }, { n: `β = ${BN[1]}`, c: "#64748b" }] });
      X.plotSet(0, DP.map((f) => [+vOf(f).toFixed(4), dFm(f)]).sort((a, b) => a[0] - b[0])); X.plotSet(1, ln(BN[0])); X.plotSet(2, ln(BN[1])); return;
    }
    X.chartCfg({ x: "t, с", y: "x, мм", type: "line", fit: false, xr: [0, 4], yr: null, lines: [{ y: 0, c: "#cbd5e1" }],
      series: Object.keys(OSN).map((k, i) => ({ n: OSN[k], c: ["#94a3b8", "#dc2626", "#2563eb"][i] })) });
    for (const k of Object.keys(OSN)) X.plotSet(OSI[k], OR[k] ? curve(k, oscP(OR[k]), os && os.tp === k ? os.t : 4) : []);
    if (os) os.pi = Math.floor(os.t / 0.02 + 1e-9) + 1;
  }
  function steps() {
    if (nC() >= 3) X.step(0); if (hr) X.step(1); if (SR.some((l) => l <= 10) && SR.some((l) => l >= 90)) X.step(2);
    if (WL.length && bHat() != null) X.step(3); if (OR.dry && OR.visc) X.step(4);
  }
  function sel(i) {
    X.setParam("sp", String((i >> 1) + 1)); X.setParam("kind", i % 2 ? "i" : "o");
    if (tst() !== "spr") { X.setParam("test", "spr"); os = null; look(); }
    chart(); upd();
  }
  function start() {
    const tp = otp(), e = [ld(), phi(), zt()], o = oscP(e); OR[tp] = e; os = { tp, t: 0, pi: 0, o };
    if (tst() !== "osc") { X.setParam("test", "osc"); look(); }
    chart(); upd();
    X.row(["Чөлөөт хэлбэлзэл", `${OSN[tp]} · ачаалал ${e[0]}%`, `x₀ = ${nf(o.x0, 1)} мм`, `f₀ = ${nf(o.w / TAU, 2)} Гц`,
      tp === "dry" ? (o.a >= o.x0 ? "үрэлт хэт их — пүрш «түгжигдэнэ»" : `далайц хагас үе бүрт −${nf(2 * o.a, 1)} мм (φ = ${nf(e[1], 2)})`)
        : tp === "visc" ? `далайц ~ e^(−ζω₀t), ζ = ${nf(e[2], 2)}` : "унтрахгүй (идеал)"]);
  }
  function rec() {
    const t = tst(); if (t === "osc") { start(); return; }
    nrec++;
    if (t === "spr") {
      const i = idx(), Fv = Fp(), H = Hm(i, Fv), s = SP[i], sol = H <= s.Hs + 0.05;
      PP[i] = PP[i].filter((q) => Math.abs(q[0] - Fv) > 0.01).concat([[Fv, H]]).slice(-8);
      const ft = fitSp(i), n = PP[i].filter((q) => q[1] > s.Hs + 0.5).length;
      X.row([`Пресс: ${snm(i)}`, `F = ${nf(Fv, 1)} кН`, `H = ${nf(H, 1)} мм`, ft ? `c = ${nf(ft.c, 3)} кН/мм · H₀ = ${nf(ft.H0, 1)} мм` : `${n} цэг (c-д ≥ 3, ΔF ≥ 4 кН)`,
        sol ? "битүү шахагдсан — тооцоонд орохгүй"
          : ft ? `${ck(Math.abs(ft.c / cNom(s.k) - 1) <= SCT)} c ±8% · ${ck(ft.H0 >= SH0[0] && ft.H0 <= SH0[1])} H₀ ${SH0[0]}–${SH0[1]}` : ""]);
      if (sol) X.note("Пүрш битүү шахагдлаа (ороодос хоорондоо тулсан) — хүчийг багасга", true);
    } else if (t === "set") {
      const l = ld(), S0 = stat(l); SR = SR.filter((q) => q !== l).concat([l]).slice(-12);
      X.row(["Пүршний багц (7 + 7)", `ачаалал ${l}% · P = ${nf(S0.P, 1)} кН`, `f_ст = ${nf(S0.f, 1)} мм`, `c_б = ${nf(S0.ct, 2)} кН/мм · f₀ = ${nf(S0.f0, 2)} Гц`,
        `${ck(!S0.solid)} битүү хүртэл ${nf(S0.res, 1)} мм`]);
    } else if (t === "wdg") {
      const l = ld(), f = phi(), S0 = stat(l), Ft = f * S0.P; WL = WL.concat([[l, f]]).slice(-4);
      X.row(["Үрэлтийн шаантаг", `φ = ${nf(f, 2)} · A = ±${SA} мм · P = ${nf(S0.P, 1)} кН`, `F_тр = ${nf(Ft, 1)} кН`,
        `W = ${nf(4 * Ft * SA, 0)} Ж · ψ = ${nf(8 * Ft / (S0.ct * SA), 2)}`, `${ck(f >= FR[0] && f <= FR[1])} φ ${FR[0]}–${FR[1]}`]);
    } else {
      const f = frq(), v = vOf(f), Fm = dFm(f); DP = DP.filter((q) => Math.abs(q - f) > 1e-6).concat([f]).slice(-12);
      const bh = bHat(), nb = DP.filter((q) => vOf(q) <= VR + 1e-9).length;
      X.row(["Гидравлик унтраагуур", `f = ${nf(f, 2)} Гц · ход ±${DA} мм`, `v = ${nf(v, 3)} м/с · F = ${nf(Fm, 2)} кН`,
        bh != null ? `β = ${nf(bh, 1)} кН·с/м (${nb} цэг)` : `F/v = ${nf(Fm / v, 1)} кН·с/м`,
        v > VR ? "хавхлага нээгдсэн — β-д орохгүй" : bh != null ? `${ck(bh >= BN[0] && bh <= BN[1])} β ${BN[0]}–${BN[1]}` : `${nb}/3 цэг (v ≤ ${VR} м/с)`]);
    }
    chart(); steps();
  }
  function allH() {
    hr = true; nrec++;
    for (const k of ["o", "i"]) {
      const L0 = []; let ok = true, mn = 999;
      for (let j = 0; j < 7; j++) { const h = Hm(j * 2 + (k === "i" ? 1 : 0), 0), g = h >= SH0[0] && h <= SH0[1]; ok = ok && g; mn = Math.min(mn, h); L0.push(`${j + 1}: ${nf(h, 1)}${g ? "" : " ✗"}`); }
      X.row([`Чөлөөт өндөр — ${SPR[k].n} пүрш`, "F = 0, өндөр хэмжигч", L0.join(" · "), `хамгийн бага ${nf(mn, 1)} мм`, `${ck(ok)} норм ${SH0[0]}–${SH0[1]} мм`]);
    }
    steps();
  }
  function summary() {
    const sv = oneOf(P.sv, SVO.map((o) => o[0]), "none"), dv = oneOf(P.dv, ["none", "ok", "bad"], "none"), ans = bad < 0 ? "ok" : `${bad % 2 ? "i" : "o"}${(bad >> 1) + 1}`;
    const dOk = dB >= BN[0] && dB <= BN[1], bh = bHat(), n = nC();
    const s1 = n >= 3, s2 = hr, s3 = sv === ans, s4 = SR.some((l) => l <= 10) && SR.some((l) => l >= 90), s5 = WL.some((w) => w[1] > 0), s6 = bh != null;
    const s7 = dv !== "none" && (dv === "ok") === dOk, s8 = !!(OR.dry && OR.visc);
    const sc = 15 * s1 + 10 * s2 + 20 * s3 + 15 * s4 + 10 * s5 + 10 * s6 + 10 * s7 + 10 * s8; X.step(5);
    const sb0 = bad >= 0 ? SP[bad] : null, why = !sb0 ? "бүх пүрш хэвийн" : `${snm(bad)} — ` + (bt === 1 ? `суусан, H₀ = ${nf(sb0.H0, 1)} мм`
      : `хугарсан ороодос, c = ${nf(sb0.c, 3)} кН/мм (нэрлэсэнээс +${nf(100 * (sb0.c / cNom(sb0.k) - 1), 0)}%)`);
    X.result(`<b>Пүрш, унтраагуурын дүгнэлт — ${sc}/100</b><br>${ck(s1)} Пресс: ${n} пүршний c-г F–f шулуунаас тодорхойлсон (≥ 3)<br>` +
      `${ck(s2)} 14 пүршний чөлөөт өндрийг хэмжсэн<br>${ck(s3)} Пүршний шийдвэр: ${esc(SVO.find((o) => o[0] === sv)[1])} (бодитоор: ${esc(why)})<br>` +
      `${ck(s4)} Багцын статик суултыг хоосон (≤ 10%) ба ачаатай (≥ 90%) вагонд тодорхойлсон<br>${ck(s5)} Үрэлтийн шаантагны гистерезисийн гогцоо (φ > 0)<br>` +
      `${ck(s6)} Унтраагуурын β = ${bh != null ? nf(bh, 1) : "—"} кН·с/м (≥ 3 цэг, v ≤ ${VR} м/с)<br>` +
      `${ck(s7)} Унтраагуурын шийдвэр: ${dv === "ok" ? "тэнцэнэ" : dv === "bad" ? "тэнцэхгүй" : "гаргаагүй"} ` +
      `(бодитоор β = ${nf(dB, 1)} кН·с/м — ${dOk ? "тэнцэнэ" : "тос алдсан, тэнцэхгүй"})<br>${ck(s8)} Хуурай ба зуурамтгай унтралттай хэлбэлзлийг харьцуулсан`);
    return sc;
  }
  const I = {
    title: "Пүрш, амортизаторын стенд: хатуулаг, статик суулт, унтралт",
    goal: "Тэрэг 18-100-ийн <b>пүршийг пресс дээр шахаж</b> F–f шулуунаас хатуулаг c ба чөлөөт өндөр H₀-г тодорхойлж нормтой тулгах, " +
      "<b>гэмтэлтэй (суусан, хугарсан) пүршийг илрүүлэх</b>; багцын (зэрэгцээ) хатуулаг, хоосон ба ачаатай вагоны <b>статик суулт</b> f<sub>ст</sub> = P/c, " +
      "хэлбэлзлийн давтамж f₀-г тооцох; үрэлтийн шаантагны <b>гистерезисийн гогцоо</b>, гидравлик унтраагуурын <b>F(v)</b> шинж чанарыг стенд дээр авч " +
      "унтраагуурыг тэнцэх эсэхийг шийдэх; хуурай ба зуурамтгай унтралттай <b>чөлөөт хэлбэлзлийг</b> x(t)-ээр харьцуулах.",
    kit: ["Гидравлик пресс 0–40 кН, манометр, өндөр хэмжигч (0.1 мм)",
      "Тэрэг 18-100-ийн пүршний багц: 7 гадна (d = 30, D = 160 мм, n = 4.5) + 7 дотор (d = 19, D = 98 мм, n = 6.5), H₀ = 249 мм — сургалтын хэмжээ",
      "Үрэлтийн шаантаг: харьцангуй үрэлт φ = F_тр/P, гогцооны далайц ±15 мм", "Гидравлик унтраагуурын стенд: ход ±25 мм, давтамж 0.25–3 Гц",
      "Пүршин дээрх масс: их бие 17.6 т + ачаа 69.5 т, 4 багцад тэнцүү хуваарилна (сургалтын)",
      "Норм (сургалтын): H₀ = 245–253 мм, c нэрлэсэнээс ±8%, хугарсан ороодосгүй; β = 40–60 кН·с/м"],
    theory: "<p><b>Пүршний хатуулаг.</b> Мушгиа пүрш: c = G·d⁴/(8·D³·n) (G = 78.5 ГПа — ган, d — утас, D — дундаж диаметр, n — ажлын ороодос). " +
      "Пресс дээр F–f шулуун: налалт нь c, F = 0 үеийн өндөр — чөлөөт өндөр H₀. Ороодос хоорондоо тулбал (битүү өндөр H<sub>s</sub>) хатуулаг огцом өснө. " +
      "Суусан пүрш — H₀ богиноссон; хугарсан ороодос — ажлын ороодос цөөрч c өснө, H₀ бага зэрэг богиносно.</p>" +
      "<p><b>Багц.</b> Зэрэгцээ пүрш: c<sub>б</sub> = Σcᵢ (7 + 7 ≈ 4.5 кН/мм); статик суулт <b>f<sub>ст</sub> = P/c<sub>б</sub></b>. " +
      "H₀ нь өөр пүрш хожуу ачаалагдаж ачаалал жигд бус хуваарилагдана. Хэлбэлзлийн давтамж <b>f₀ = (1/2π)·√(g/f<sub>ст</sub>)</b>: " +
      "f<sub>ст</sub> их байх тусам f₀ бага (явалт зөөлөн), хоосон вагонд f₀ өндөр.</p>" +
      "<p><b>Унтралт.</b> Үрэлтийн шаантаг: F = P + c·x + F<sub>тр</sub>·sign(ẋ) — параллелограмм гогцоо; нэг циклд шингээх энерги W = 4F<sub>тр</sub>·A, " +
      "харьцангуй сарнилт ψ = W/(½cA²) = 8F<sub>тр</sub>/(cA). Хуурай үрэлтэд далайц хагас үе бүрт 2F<sub>тр</sub>/c-ээр <b>шугаман</b> буурч, " +
      "|x| ≤ F<sub>тр</sub>/c үед зогсоно. Гидравлик унтраагуур: F = β·v (их хурдад хавхлага нээгдэж өсөлт удаашрана); " +
      "зуурамтгай унтралтад далайц <b>экспоненциалаар</b> e<sup>−ζω₀t</sup> буурна. Стенд: x = A·sin ωt → v<sub>max</sub> = ωA, β = F<sub>max</sub>/v<sub>max</sub>.</p>",
    safety: "Пүршийг пресс дээр хамгаалалтын тортой, төвд нь тавьж шахна; битүү шахагдах хүчнээс хэтрүүлэхгүй. Хугарсан пүршийг гараар бүү шахаарай — " +
      "хэлтэрхий үсэрнэ. Пүршийг солихдоо вагоныг домкратаар өргөж, ачааллаас чөлөөлж, тулгуураар бэхэлнэ. Унтраагуурын стенд ажиллаж байхад хөдлөх хэсэгт гар хүргэхгүй; " +
      "тос гоожсон унтраагуурыг ашиглалтад гаргахгүй.",
    steps: ["Пресс дээр 3-аас доошгүй пүршийг 3+ ачаалалд шахаж F–f шулуунаас c-г ол", "14 пүршний чөлөөт өндрийг хэмжиж нормтой тулга, гэмтэлтэй пүршийг тогтоо",
      "Багцын статик суулт, f₀-г хоосон ба ачаатай вагонд тодорхойл", "Шаантагны гистерезисийн гогцоо ба унтраагуурын F(v)-г бүртгэж β-г ол",
      "Хуурай ба зуурамтгай унтралттай хэлбэлзлийг x(t)-ээр харьцуул", "Пүрш, унтраагуурын шийдвэрээ сонгоод «Дүгнэлт»"],
    params: [
      { k: "test", n: "Стенд / туршилт", opts: TESTS, v: "spr" },
      { k: "sp", n: "Пүршний байрлал (багцад)", opts: SPOS.map((_, j) => [String(j + 1), `№ ${j + 1}`]), v: "1" },
      { k: "kind", n: "Пүрш", opts: [["o", "Гадна (d = 30 мм)"], ["i", "Дотор (d = 19 мм)"]], v: "o" },
      { k: "F", n: "Прессийн хүч F", u: "кН", min: 0, max: 40, step: 0.5, v: 0 },
      { k: "load", n: "Вагоны ачаалал", u: "%", min: 0, max: 100, step: 5, v: 100 },
      { k: "fr", n: "Шаантагны үрэлт φ = F_тр/P", min: 0, max: 0.2, step: 0.01, v: 0.08 },
      { k: "freq", n: "Стендийн давтамж", u: "Гц", min: 0.25, max: 3, step: 0.25, v: 1 },
      { k: "dmp", n: "Хэлбэлзлийн унтралт", opts: Object.keys(OSN).map((k) => [k, OSN[k]]), v: "dry" },
      { k: "zt", n: "Зуурамтгай унтралт ζ", min: 0.02, max: 0.4, step: 0.02, v: 0.1 },
      { k: "sv", n: "Пүршний шийдвэр", opts: SVO, v: "none" },
      { k: "dv", n: "Унтраагуурын шийдвэр", opts: [["none", "— (гаргаагүй)"], ["ok", "Тэнцэнэ"], ["bad", "Тэнцэхгүй — солих"]], v: "none" },
    ],
    actions: [{ k: "pt", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "go", n: "Хэлбэлзүүлэх", icon: "play" }, { k: "next", n: "Дараагийн пүрш", icon: "arrow" },
      { k: "all", n: "Чөлөөт өндрийг бүгдийг хэмжих", icon: "eye" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "f, мм", y: "F, кН", type: "lp", series: [{ n: "" }, { n: "" }, { n: "" }] },
    cols: ["Туршилт", "Нөхцөл", "Хэмжсэн", "Тооцоо", "Норм / дүгнэлт"],
    view: { pos: [0, 8.6, 19.8], target: [0, 3.0, 0] },
    reset() {
      seed = newSeed(); initSeed(); PP = Array.from({ length: 14 }, () => []); hr = false; SR = []; WL = []; DP = []; OR = {}; os = null; nrec = 0;
      chart(); upd(); X.clearRows(); X.result(null);
    },
    onParam(k) {
      if (k === "sv" || k === "dv") return;
      if (k === "test") { os = null; look(); chart(); upd(); return; }
      if (k === "sp" || k === "kind" || (tst() === "wdg" && (k === "fr" || k === "load"))) chart();
      upd();
    },
    onAction(k) {
      if (k === "pt") rec();
      else if (k === "go") start();
      else if (k === "next") sel((idx() + 1) % 14);
      else if (k === "all") allH();
      else if (k === "chk") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const t = tst(); let xv = 0;
      const amp = (x0) => clamp((hS - SPR.o.Hs - 1) / Math.max(1, x0), 1, 3);
      if (os) {
        os.t = Math.min(4, os.t + dt * 0.5); const si = OSI[os.tp];
        while (os.pi * 0.02 <= os.t + 1e-9) { const tt = os.pi * 0.02; X.plot(si, +tt.toFixed(2), +oscAt(os.tp, tt, os.o).toFixed(3)); os.pi++; }
        xv = amp(os.o.x0) * oscAt(os.tp, os.t, os.o);
        if (os.t >= 4) { os = null; steps(); X.note("Хэлбэлзэл дууслаа — x(t) муруйнуудыг харьцуул"); }
      } else if (t === "wdg") { aW = (aW + dt * TAU * 0.6) % TAU; xv = amp(SA) * SA * Math.sin(aW); }
      setPlate(hS - xv);
      if (t === "dmp") { aD = (aD + dt * TAU * frq()) % TAU; setX(); if (gD(dt)) drawD(); }
    },
    read() {
      const i = idx(), Fv = Fp(), H = Hm(i, Fv), ft = fitSp(i), S0 = stat(ld()), f = frq(), bh = bHat(), Ft = phi() * S0.P;
      return [["Стенд", TESTS.find((q) => q[0] === tst())[1]], ["Пресс: пүрш · F", `${snm(i)} · ${nf(Fv, 1)} кН`], ["Өндөр H · суулт 249 − H", `${nf(H, 1)} · ${nf(SPR.o.H0 - H, 1)}`, "мм"],
        ["c (F–f шулуун)", ft ? `${nf(ft.c, 3)} · H₀ = ${nf(ft.H0, 1)} мм` : `— (${PP[i].length} цэг)`, "кН/мм"], ["Багц: P · f_ст", `${nf(S0.P, 1)} кН · ${nf(S0.f, 1)} мм`],
        ["Багц: c_б · f₀", `${nf(S0.ct, 2)} кН/мм · ${nf(S0.f0, 2)} Гц`], ["Шаантаг: F_тр · ψ", `${nf(Ft, 1)} кН · ${nf(8 * Ft / (S0.ct * SA), 2)}`],
        ["Унтраагуур: v · F", `${nf(vOf(f), 3)} м/с · ${nf(dFm(f), 2)} кН`], ["β (≥ 3 цэг, v ≤ 0.3)", bh != null ? nf(bh, 1) : "—", "кН·с/м"], ["c тодорхойлсон пүрш", `${nC()}/14`]];
    },
    busy: () => !!os,
    snap: () => ({ seed, PP: PP.map((a) => a.map((q) => [q[0], q[1]])), hr, SR: SR.slice(), WL: WL.map((w) => w.slice()), DP: DP.slice(),
      OR: Object.fromEntries(Object.entries(OR).map(([k, v]) => [k, v.slice()])), os: os ? { tp: os.tp, t: +os.t.toFixed(3) } : null, nrec }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; initSeed();
      const A = (a, n) => (Array.isArray(a) ? a.slice(-n) : []);
      PP = Array.from({ length: 14 }, (_, i) => A(Array.isArray(s.PP) ? s.PP[i] : null, 8).filter(Array.isArray).map((q) => [num(q[0], 0, 40, 0), num(q[1], 100, 262, 249)]));
      hr = s.hr === true; SR = A(s.SR, 12).map((v) => num(v, 0, 100, 0)); DP = A(s.DP, 12).map((v) => num(v, 0.25, 3, 1));
      WL = A(s.WL, 4).filter(Array.isArray).map((w) => [num(w[0], 0, 100, 100), num(w[1], 0, 0.2, 0.08)]);
      OR = {}; const o = s.OR && typeof s.OR === "object" ? s.OR : {};
      for (const k of Object.keys(OSN)) if (Array.isArray(o[k])) OR[k] = [num(o[k][0], 0, 100, 100), num(o[k][1], 0, 0.2, 0.08), num(o[k][2], 0.02, 0.4, 0.1)];
      const tp = s.os && typeof s.os === "object" ? oneOf(s.os.tp, Object.keys(OSN), null) : null;
      os = tp && OR[tp] ? { tp, t: num(s.os.t, 0, 4, 0), pi: 0, o: oscP(OR[tp]) } : null;
      nrec = Math.round(num(s.nrec, 0, 9999, 0)); chart(); upd();
    },
    dispose() {},
  };
  return I;
};

L.sim("wgs", (X, mode, sub) => (M[mode] || M.body)(X, sub));
})();
