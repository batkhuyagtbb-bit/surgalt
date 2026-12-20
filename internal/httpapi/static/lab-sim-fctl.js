/* surgalt.mn — лабораторийн хөдөлгүүр «fctl»: үйлдвэрийн мэдрэгч, гүйцэтгэх элемент ба удирдлага (их сургуулийн «Үйлдвэрлэлийн автоматжуулалт» хөтөлбөр).
   sens  — ойртолтын мэдрэгчийн стенд (IEC 60947-5-2): индуктив, багтаамжийн, фото, хэт авианы; S_n × материал/хэмжээний коэффициент, s_r, гистерезис H,
           давтагдах чанар R, температурын шилжилт, шүдтэй дискээр f_max, PNP/NPN/2 утастай гаралт ба IEC 61131-2 Type 1/3 оролт, соленоидын хариу, диод
   drive — реверсийн контакторын схем (сүлжээний граф, цахилгаан түгжээ, дуганы давхцал, богино холбоо илрүүлэх логик шалгагч, дулааны реле) ба давтамж
           хувиргагч (V/f, boost, налуу, олон шатлалт хурд, DC шин U ≈ 1.35·U_L, тоормосны чоппер ба резистор, Vdc_max ба гүйдлийн хязгаарлагч)
   epneu — шахсан агаар: ачаалал/сул удирдлагатай компрессор, ресиверийн p(t), алдагдлын аудит (хэт авианы илрүүлэгч, ачаалал/сул ба даралт буурах арга,
           өртөг), ISO 8573-1 анги ба шүүдэр цэг, ISO 6358 C, b-ийн стенд, Вентури эжектор-шүүрэгчийн барих хүч F = Δp·A·μ/S
   prop  — пропорционал хавхлагатай гидроцилиндрийн байрлалын битүү контур: Q = K_v·x·√Δp, шингэний шахагдал β, RK4, ω_h, үхмэл бүсийн нөхөлт,
           аккумулятор, хөшүүн чанар, синус шүүрдэлтээр Боде
   pend  — тэргэнцэр дээрх урвуу дүүжин: шугаман бус RK4, тоон шугаманчлал (A, B), ZOH дискретчлэл, PID, туйл байрлуулалт (Аккерман), LQR (Риккати,
           doubling), Боде ба өсгөлт/фазын нөөц, ханалт, дээжлэлтийн хугацаа, тогтворжилтын муж
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Загвар бүр тогтмол дэд алхамтай (dt ≤ 0.05), санамсаргүй тоо зөвхөн seed-тэй
   mulberry32. Кадр бүрд геометр, материал үүсгэхгүй; канвас, DOM-ыг өөрчлөгдсөн үед, ≤ 10 Гц давтамжтай шинэчилнэ. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, GW = 9.81, PATM = 1.013;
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
const mean = (a) => a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN;
// ямар нэг объектыг (геометр, өөрийн материал, текстуртай нь) салгаж устгах
function kill(o) { if (!o) return; o.parent?.remove(o); o.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) if (!mm.userData?.shared) { mm.map?.dispose?.(); mm.dispose?.(); } }); }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px) => `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
// тэнхлэг, тор: {fx, fy} буцаана
function axes(c, x0, y0, w, h, xr, yr, o = {}) {
  const fx = (v) => x0 + (v - xr[0]) / (xr[1] - xr[0]) * w, fy = (v) => y0 + h - (v - yr[0]) / (yr[1] - yr[0]) * h, nx = o.nx || 5, ny = o.ny || 4;
  c.lineWidth = 1; c.strokeStyle = o.grid || "rgba(148,163,184,0.28)";
  for (let i = 0; i <= nx; i++) { const X = x0 + w * i / nx; c.beginPath(); c.moveTo(X, y0); c.lineTo(X, y0 + h); c.stroke(); if (o.xl) txt(c, o.xl(xr[0] + (xr[1] - xr[0]) * i / nx), X, y0 + h + 15, { f: F(16, 600), c: o.tc || "#94a3b8", a: "center" }); }
  for (let j = 0; j <= ny; j++) { const Y = y0 + h * j / ny; c.beginPath(); c.moveTo(x0, Y); c.lineTo(x0 + w, Y); c.stroke(); if (o.yl) txt(c, o.yl(yr[1] - (yr[1] - yr[0]) * j / ny), x0 - 6, Y, { f: F(16, 600), c: o.tc || "#94a3b8", a: "right" }); }
  c.strokeStyle = o.ax || "#94a3b8"; c.lineWidth = 1.5; c.strokeRect(x0, y0, w, h);
  return { fx, fy };
}
function curve(c, n, gx, gy, fx, fy, col, lw = 2.5) {
  c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); let on = false;
  for (let i = 0; i < n; i++) { const a = gx(i), b = gy(i); if (!Number.isFinite(a) || !Number.isFinite(b)) { on = false; continue; } const X = fx(a), Y = fy(b); if (!on) { c.moveTo(X, Y); on = true; } else c.lineTo(X, Y); }
  c.stroke();
}

/* ---------- 3D туслах ---------- */
// давтагдах биетийг нэг InstancedMesh-ээр: list — [[x,y,z, sx,sy,sz, rx,ry,rz]]
function inst(X, geo, m, list, cols, parent) {
  const im = new T.InstancedMesh(geo, m, list.length), o = new T.Object3D();
  list.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(q[6] || 0, q[7] || 0, q[8] || 0); o.scale.set(q[3] ?? 1, q[4] ?? 1, q[5] ?? 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (cols) im.setColorAt(i, X.col(cols[i % cols.length])); });
  im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; (parent || X.g).add(im); return im;
}
// x тэнхлэгийн дагуух цилиндр: суурь нь байрлал дээр, −x тийш len урттай
const at = (m, x = 0, y = 0, z = 0) => (m.position.set(x, y, z), m);
const cylX = (X, r, len, c, o = {}) => { const m = X.cyl(r, r, len, c, o); m.rotation.z = Math.PI / 2; return m; };
// муруй хоолой (CatmullRom) — өөрөө устгана (холбох үед л үүсгэнэ)
function tubeM(pts, r, m, seg = 40) { return new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2]))), seg, r, 7, false), m); }
// X.ui-г нэг удаа холбох: box солигдсон үед л үйл явдлын сонсогч нэмнэ
function uiMount(X, html, bind, st) { const box = X.ui(html); if (box && st.box !== box) { st.box = box; bind(box); } return box; }
// манометр (зүүтэй): {g, set(v)}; min < 0 бол вакуумметр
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

/* ---------- жижиг матрицын алгебр (pend, prop) ---------- */
const mZ = (r, c) => Array.from({ length: r }, () => new Array(c).fill(0));
const mI = (n) => { const m = mZ(n, n); for (let i = 0; i < n; i++) m[i][i] = 1; return m; };
const mMul = (A, B) => { const r = A.length, k = B.length, c = B[0].length, M = mZ(r, c); for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) { let s = 0; for (let q = 0; q < k; q++) s += A[i][q] * B[q][j]; M[i][j] = s; } return M; };
const mAdd = (A, B, s = 1) => A.map((r, i) => r.map((v, j) => v + s * B[i][j]));
const mSc = (A, s) => A.map((r) => r.map((v) => v * s));
const mT = (A) => A[0].map((_, j) => A.map((r) => r[j]));
function mInv(A) {
  const n = A.length, M = A.map((r, i) => r.concat(mI(n)[i]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (!(Math.abs(M[p][c]) > 1e-300)) return null; const t = M[c]; M[c] = M[p]; M[p] = t; const d = M[c][c];
    for (let j = 0; j < 2 * n; j++) M[c][j] /= d;
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c]; if (f) for (let j = 0; j < 2 * n; j++) M[r][j] -= f * M[c][j]; }
  }
  return M.map((r) => r.slice(n));
}
// e^A — масштаблах ба квадратлах + Тейлор
function expm(A) {
  const n = A.length; let nr = 0; for (const r of A) nr = Math.max(nr, r.reduce((s, v) => s + Math.abs(v), 0));
  const s = Math.max(0, Math.ceil(Math.log2(nr || 1)) + 1), As = mSc(A, 1 / 2 ** s); let E = mI(n), tm = mI(n);
  for (let k = 1; k <= 14; k++) { tm = mSc(mMul(tm, As), 1 / k); E = mAdd(E, tm); }
  for (let i = 0; i < s; i++) E = mMul(E, E); return E;
}
// ZOH дискретчлэл: [[A,B],[0,0]]·Ts-ийн экспонент
function c2d(A, B, Ts) {
  const n = A.length, m = B[0].length, M = mZ(n + m, n + m);
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) M[i][j] = A[i][j] * Ts; for (let j = 0; j < m; j++) M[i][n + j] = B[i][j] * Ts; }
  const E = expm(M); return { Ad: E.slice(0, n).map((r) => r.slice(0, n)), Bd: E.slice(0, n).map((r) => r.slice(n)) };
}
// характеристик олон гишүүнт (Фаддеев–Леверье): [1, c1, …, cn]
function charpoly(A) { const n = A.length; let M = mZ(n, n); const c = [1]; for (let k = 1; k <= n; k++) { M = mAdd(mMul(A, M), mSc(mI(n), c[k - 1])); const AM = mMul(A, M); let tr = 0; for (let i = 0; i < n; i++) tr += AM[i][i]; c.push(-tr / k); } return c; }
// олон гишүүнтийн язгуурууд (Дюран–Кернер): [[re, im], …]
function roots(c) {
  const n = c.length - 1; if (n < 1) return [];
  const R = 1 + Math.max(...c.slice(1).map((v) => Math.abs(v))); const z = Array.from({ length: n }, (_, k) => [0.6 * R * Math.cos(TAU * k / n + 0.4), 0.6 * R * Math.sin(TAU * k / n + 0.4)]);
  for (let it = 0; it < 800; it++) {
    let mv = 0;
    for (let i = 0; i < n; i++) {
      let pr = 1, pi = 0; const [zr, zi] = z[i];
      for (let k = 1; k <= n; k++) { const t = pr * zr - pi * zi + c[k]; pi = pr * zi + pi * zr; pr = t; }
      let qr = 1, qi = 0; for (let j = 0; j < n; j++) if (j !== i) { const dr = zr - z[j][0], di = zi - z[j][1], t = qr * dr - qi * di; qi = qr * di + qi * dr; qr = t; }
      const dd = qr * qr + qi * qi || 1e-300, wr = (pr * qr + pi * qi) / dd, wi = (pi * qr - pr * qi) / dd;
      z[i][0] -= wr; z[i][1] -= wi; mv = Math.max(mv, Math.hypot(wr, wi));
    }
    if (mv < 1e-13 * R) break;
  }
  return z;
}
const specRad = (A) => Math.max(...roots(charpoly(A)).map(([a, b]) => Math.hypot(a, b)));

const M = {};

/* ======================= sens — ойртолтын мэдрэгчийн стенд (IEC 60947-5-2) ======================= */
// S_n — нэрлэсэн шилжих зай (мм); hy — гистерезисийн муж (s_r-ийн хувь); sg — давтагдах чанарын σ; tau — дотоод шүүлтүүр (с); cyc — хэт авианы хэмжилтийн мөчлөг;
// al — температурын коэффициент (1/K, хэвлэлийн жишээ); fmx — каталогийн f_max (Гц); face — мэдрэх гадаргуугийн диаметр; ast — стандарт байны тал (мм)
const SE_TY = {
  ind: { n: "Индуктив M18, далд суурилуулах (flush), S_n = 5 мм", sh: "Индуктив", sn: 5, hy: [0.04, 0.12], sg: 0.004, tau: 2.5e-4, al: [-0.0016, 0.0004], fmx: 500, face: 18, ast: 18 },
  cap: { n: "Багтаамжийн M18, ил (non-flush), S_n = 8 мм", sh: "Багтаамжийн", sn: 8, hy: [0.06, 0.16], sg: 0.015, tau: 3e-3, al: [-0.003, -0.001], fmx: 50, face: 18, ast: 24 },
  opt: { n: "Фотоцахилгаан диффуз (энергийн), S_n = 200 мм", sh: "Фото диффуз", sn: 200, hy: [0.05, 0.12], sg: 0.01, tau: 2.5e-4, al: [-0.0008, 0], fmx: 1000, face: 12, ast: 100 },
  us: { n: "Хэт авианы M30, муж 30…300 мм, цэг 150 мм", sh: "Хэт авиа", sn: 150, blind: 30, hy: [0.02, 0.035], sg: 0.003, cyc: 0.03, al: [0, 0], fmx: 8, face: 20, ast: 100 },
};
// ind — индуктив засварын коэффициент; eps — диэлектрик нэвтрүүлэлт (0 — металл, газардсан); rho — диффуз тусгал; us — акустик тусгал
const SE_MAT = {
  st: { n: "Ган S235 (Fe 360) — стандарт бай", c: "#7d848c", m: 0.8, ind: 1.0, eps: 0, rho: 0.42, us: 1 },
  ss: { n: "Зэвэрдэггүй ган AISI 304", c: "#c3c8ce", m: 0.9, ind: 0.72, eps: 0, rho: 0.62, us: 1 },
  br: { n: "Гууль CuZn37", c: "#c9a54a", m: 0.85, ind: 0.47, eps: 0, rho: 0.55, us: 1 },
  al: { n: "Хөнгөн цагаан AlMg3", c: "#d4d7db", m: 0.85, ind: 0.40, eps: 0, rho: 0.72, us: 1 },
  cu: { n: "Зэс Cu-ETP", c: "#b8703a", m: 0.85, ind: 0.32, eps: 0, rho: 0.48, us: 1 },
  pvc: { n: "Хуванцар ПВХ, ε_r ≈ 3.0", c: "#5f6b76", m: 0, ind: 0, eps: 3.0, rho: 0.30, us: 0.97 },
  gl: { n: "Шил 8 мм, ε_r ≈ 6.5", c: "#bfe3ea", m: 0.1, ind: 0, eps: 6.5, rho: 0.08, us: 1, op: 0.5 },
  wp: { n: "Цагаан картон (тусгал 90 %), ε_r ≈ 2.2", c: "#f4f4f0", m: 0, ind: 0, eps: 2.2, rho: 0.9, us: 0.9 },
  bk: { n: "Хар резин (тусгал 6 %), ε_r ≈ 3", c: "#1b1c1e", m: 0, ind: 0, eps: 3.0, rho: 0.06, us: 0.85 },
};
const SE_VZ = 47, SE_Z = 12; // гаралтын хамгаалалтын стабилитрон (В, сургалтын утга); дискний байны тоо
const SE_OUT = { pno: ["PNP", 0, "PNP NO"], pnc: ["PNP", 1, "PNP NC"], nno: ["NPN", 0, "NPN NO"], nnc: ["NPN", 1, "NPN NC"], w2: ["2W", 0, "2 утастай NO"] };
const SE_LD = { plc1: { n: "PLC Type 1", R: 6800, on: 15, off: 5, ioff: 0.5 }, plc3: { n: "PLC Type 3", R: 4700, on: 11, off: 5, ioff: 1.5 }, sol: { n: "Соленоид", R: 220, L: 1.8 } };
function seUnit(seed) {
  const r = rng(seed), u = {};
  for (const k of Object.keys(SE_TY)) { const t = SE_TY[k]; u[k] = { sr: t.sn * (k === "us" ? 1 + 0.003 * r.g() : clamp(1 + 0.035 * r.g(), 0.9, 1.1)), H: lerp(t.hy[0], t.hy[1], r()), al: lerp(t.al[0], t.al[1], r()), sg: t.sg * (0.7 + 0.6 * r()) }; }
  return u;
}
// материал ба байны хэмжээний засварын коэффициент
function seK(ty, mt, sz) {
  const m = SE_MAT[mt] || SE_MAT.st;
  const k = ty === "ind" ? m.ind : ty === "cap" ? (m.eps ? ((m.eps - 1) / (m.eps + 2)) / (79 / 82) : 1) : ty === "opt" ? Math.sqrt(m.rho / 0.9) : m.us;
  const fs = ty === "ind" || ty === "cap" ? { 2: 1.04, 1: 1, 0.5: 0.82, 0.25: 0.58 } : ty === "opt" ? { 2: 1, 1: 1, 0.5: 0.96, 0.25: 0.8 } : { 2: 1, 1: 1, 0.5: 0.9, 0.25: 0.65 };
  return k * (fs[sz] ?? 1);
}
// мэдрэгчийн дотоод «сааруулалтын» дохио (0…1): d = s үед 0.5
const seU = (d, s, ty) => s <= 0 || (ty === "us" && d < SE_TY.us.blind) ? 0 : 1 / (1 + (Math.max(d, 0) / s) ** 4);

M.sens = (X) => {
  const P = X.p, K = 0.02, Y0 = 1.6, XF = -2.4, DMAX = 320, NSC = 400;
  let seed = newSeed(), U = seUnit(seed), S = null, C = null, meas = [], mkey = "", sweep = [], cap = null, near = false, kref = {}, scrKey = "", stats = null;
  const sc = new Float32Array(NSC * 3); let scI = 0, scN = 0, scAcc = 0, scDt = 0.00625;
  const g10 = gate(10);
  /* ---- 3D: суурь, шугаман тавцан ---- */
  X.add(X.box(9.6, 0.2, 3.8, "#cfd5dc", { r: 0.6 }), 0.3, 0, -0.3);
  X.tag(X.add(X.box(7.1, 0.16, 0.56, "#9aa3ad", { m: 0.6, r: 0.35 }), XF + 3.55, 0.2, 0), "Шугаман тавцан: чиглүүлэгч, ходовой винт (алхам 1 мм/эрг), DRO 0.01 мм");
  X.add(cylX(X, 0.05, 6.9, "#d1d5db", { m: 0.9, r: 0.25, seg: 14 }), XF + 7.0, 0.5, 0);
  const wheel = new T.Group(); X.add(wheel, XF + 7.2, 0.5, 0);
  { const tor = new T.Mesh(new T.TorusGeometry(0.42, 0.045, 10, 36), X.mat("#374151", { m: 0.5, r: 0.4 })); tor.rotation.y = Math.PI / 2; wheel.add(tor);
    for (let i = 0; i < 3; i++) { const sp = X.box(0.04, 0.42, 0.05, "#6b7280", { m: 0.6 }); sp.rotation.x = i * TAU / 3; wheel.add(sp); } }
  X.tag(wheel, "Микрометрийн гар дугуй — «Ойртуулах/Холдуулах» товчоор (дарж байх хооронд) хөдөлнө");
  const car = new T.Group(); X.add(car, XF, 0, 0);
  const blk = X.box(0.8, 0.3, 0.9, "#64748b", { m: 0.5, r: 0.4 }); blk.position.set(0.55, 0.28, 0); car.add(blk);
  const post = X.box(0.1, 1, 0.1, "#94a3b8", { m: 0.6 }); post.position.set(0.16, 0.58, 0); car.add(post);
  const tgtM = own(X, "#7d848c", { m: 0.8, r: 0.35 }), tgt = new T.Mesh(new T.BoxGeometry(1, 1, 1), tgtM); car.add(tgt);
  X.tag(tgt, "Бай: стандарт бай — Fe 360, 1 мм зузаан, тал = max(d, 3·S_n) (IEC 60947-5-2)");
  const dro = X.screen(1.3, 0.42, { px: 384, bg: "#071a10", fg: "#7dffb2" }); { const st = X.box(1.45, 0.62, 0.12, "#1f2937", { r: 0.5 }); X.add(st, 0.9, 0.2, 1.35); st.rotation.x = -0.5; dro.mesh.position.set(0, 0.31, 0.065); st.add(dro.mesh); X.tag(st, "DRO — байнаас мэдрэгчийн гадаргуу хүртэлх зай d"); }
  /* ---- мэдрэгчүүд ---- */
  X.add(X.box(0.12, Y0 + 0.2, 0.8, "#475569", { m: 0.4 }), XF - 0.62, 0.2, 0);
  const ledM = own(X, "#3b2f12", { e: "#fbbf24", ei: 0, r: 0.4 }), sens = {}, sg = new T.Group(); X.add(sg, XF, Y0, 0);
  { const g = new T.Group(); sg.add(g); sens.ind = g;
    g.add(at(cylX(X, 0.18, 1.2, "#b8bcc2", { m: 0.85, r: 0.3 }), -0.04, 0, 0));
    g.add(cylX(X, 0.172, 0.04, "#2563eb", { r: 0.5 }));
    [-0.35, -0.9].forEach((x) => { const n = cylX(X, 0.26, 0.08, "#9ca3af", { m: 0.8, seg: 6 }); n.position.x = x; g.add(n); });
    const l = cylX(X, 0.12, 0.03, ledM); l.position.x = -1.24; g.add(l); const cb = cylX(X, 0.06, 0.6, "#374151"); cb.position.x = -1.27; g.add(cb); }
  { const g = new T.Group(); sg.add(g); sens.cap = g;
    g.add(at(cylX(X, 0.18, 1.3, "#9fb3c8", { r: 0.5 }), -0.04, 0, 0));
    g.add(cylX(X, 0.172, 0.04, "#f97316", { r: 0.5 }));
    [-0.4, -0.95].forEach((x) => { const n = cylX(X, 0.26, 0.08, "#64748b", { seg: 6 }); n.position.x = x; g.add(n); });
    const l = cylX(X, 0.12, 0.03, ledM); l.position.x = -1.34; g.add(l); const pot = X.cyl(0.04, 0.04, 0.06, "#e5e7eb"); pot.position.set(-1.2, 0.17, 0); g.add(pot); const cb = cylX(X, 0.06, 0.6, "#374151"); cb.position.x = -1.37; g.add(cb); }
  { const g = new T.Group(); sg.add(g); sens.opt = g;
    const hb = X.rbox(0.42, 0.9, 0.38, 0.05, "#facc15", { r: 0.5 }); hb.position.set(-0.21, -0.45, 0); g.add(hb);
    const le = cylX(X, 0.08, 0.02, own(X, "#7f1d1d", { e: "#ef4444", ei: 0.8 })); le.position.set(0.02, 0.18, 0); g.add(le);
    const lr = cylX(X, 0.08, 0.02, "#0f172a", { r: 0.1, m: 0.3 }); lr.position.set(0.02, -0.18, 0); g.add(lr);
    const l = X.box(0.12, 0.04, 0.12, ledM); l.position.set(-0.3, 0.45, 0); g.add(l); }
  { const g = new T.Group(); sg.add(g); sens.us = g;
    g.add(at(cylX(X, 0.3, 1.0, "#64748b", { m: 0.5, r: 0.4 }), -0.05, 0, 0));
    g.add(cylX(X, 0.27, 0.05, "#1f2937", { r: 0.9 }));
    [-0.3, -0.8].forEach((x) => { const n = cylX(X, 0.4, 0.1, "#9ca3af", { m: 0.8, seg: 6 }); n.position.x = x; g.add(n); });
    const l = cylX(X, 0.18, 0.03, ledM); l.position.x = -1.05; g.add(l); }
  for (const k in sens) X.tag(sens[k], SE_TY[k].n + " — шар LED: гаралтын төлөв");
  // мэдрэх муж: конус (ind/cap — гадаргуугаас нарийсна; opt/us — цацраг өргөсөнө)
  const zg = new T.ConeGeometry(1, 1, 32, 1, true); zg.translate(0, 0.5, 0); zg.rotateZ(-Math.PI / 2);
  const bg = new T.ConeGeometry(1, 1, 32, 1, true); bg.translate(0, -0.5, 0); bg.rotateZ(Math.PI / 2);
  const zoneM = basic(X, "#38bdf8", 0.2); zoneM.blending = T.AdditiveBlending;
  const zone = new T.Mesh(zg, zoneM), beam = new T.Mesh(bg, zoneM); zone.renderOrder = beam.renderOrder = 5; X.add(zone, XF, Y0, 0); X.add(beam, XF, Y0, 0);
  const ZON = X.col("#38bdf8"), ZDET = X.col("#4ade80");
  /* ---- шүдтэй диск (IEC 60947-5-2: d = S_n/2, бай m × m, завсар 2m) ---- */
  const dg = new T.Group(); X.add(dg, XF, Y0, 0); const dr = new T.Group(); dg.add(dr);
  const R0 = 103 * K, dsk = cylX(X, R0 + 0.25, 0.08, "#7c4a21", { r: 0.7, seg: 48 }); dsk.rotation.z = -Math.PI / 2; dsk.position.x = 0.04; dr.add(dsk);
  const teeth = inst(X, new T.BoxGeometry(1, 1, 1), X.mat("#8b9097", { m: 0.8, r: 0.35 }), Array.from({ length: SE_Z }, (_, i) => { const a = i * TAU / SE_Z; return [0.02, -R0 * Math.cos(a), R0 * Math.sin(a), 0.04, 18 * K, 18 * K, a, 0, 0]; }), null, dr);
  X.tag(teeth, `Шүдтэй диск: текстолит, ${SE_Z} ган бай (m × m, завсар 2m), d = S_n/2 — f = z·n/60`);
  const dmot = cylX(X, 0.35, 0.6, "#1e3a8a", { m: 0.4 }); dmot.rotation.z = -Math.PI / 2; dmot.position.x = 0.12; dg.add(dmot);
  /* ---- холболтын самбар: 24 В тэжээл, PLC DI, соленоид хавхлага ---- */
  const PZ = -1.95;
  X.add(X.box(4.2, 2.7, 0.08, "#e2e8f0", { r: 0.7 }), 2.6, 0.3, PZ - 0.06);
  X.add(X.box(4.0, 0.1, 0.06, "#a8b0ba", { m: 0.8 }), 2.6, 2.2, PZ);
  X.tag(X.add(X.box(0.75, 0.95, 0.45, "#9ca3af", { r: 0.5 }), 1.05, 1.75, PZ + 0.2), "G1 — 24 В DC тэжээлийн блок (SELV), L+ / L−");
  const terms = inst(X, new T.BoxGeometry(1, 1, 1), X.mat("#cbd5e1", { r: 0.5 }), [[1.8, 2.05, PZ + 0.2, 0.18, 0.5, 0.35], [2.0, 2.05, PZ + 0.2, 0.18, 0.5, 0.35], [2.2, 2.05, PZ + 0.2, 0.18, 0.5, 0.35]], ["#dc2626", "#2563eb", "#334155"]);
  X.tag(terms, "X1 клемм: L+ (улаан), L− (цэнхэр), гаралт (хар)");
  X.tag(X.add(X.box(0.65, 0.95, 0.5, "#0f766e", { r: 0.5 }), 3.0, 1.75, PZ + 0.2), "PLC DI модуль (IEC 61131-2 Type 1 / Type 3), I0.0");
  const plcL = X.sphere(0.05, own(X, "#14532d", { e: "#22c55e", ei: 0 })); X.add(plcL, 3.0, 2.45, PZ + 0.47);
  const vb = new T.Group(); X.add(vb, 3.6, 0.35, PZ + 0.3);
  vb.add(X.box(1.1, 0.32, 0.4, "#334155", { m: 0.5, r: 0.4 })); const coil = X.box(0.38, 0.5, 0.38, "#111827", { r: 0.5 }); coil.position.set(-0.45, 0.32, 0); vb.add(coil);
  const spool = X.box(0.5, 0.06, 0.06, "#facc15", { m: 0.6 }); spool.position.set(0.1, 0.14, 0.22); vb.add(spool);
  const solL = X.sphere(0.045, own(X, "#3b2f12", { e: "#fbbf24", ei: 0 })); solL.position.set(-0.45, 0.86, 0.12); vb.add(solL);
  X.tag(vb, "Y1 — 5/2 соленоид хавхлага: ороомог 24 В / 2.6 Вт (R = 220 Ω, L ≈ 1.8 Гн), шар — золотник");
  [["#8b5a2b", 1.8, 0], ["#2563eb", 2.0, 0.04], ["#111827", 2.2, 0.08]].forEach(([c, tx, o]) => X.g.add(tubeM([[XF - 1.9, Y0, 0], [XF - 2.2, Y0 - 0.5, -0.6 - o], [XF - 1.2, 0.32, PZ + 0.45 + o], [0.9, 0.32, PZ + 0.4 + o], [tx, 1.9, PZ + 0.35]], 0.025, X.mat(c, { r: 0.45 }), 48)));
  X.wire([2.2, 2.0, PZ + 0.3], [3.0, 2.0, PZ + 0.4], "#111827", { sag: 0.2, r: 0.02 }); X.wire([2.25, 1.9, PZ + 0.3], [3.2, 1.0, PZ + 0.35], "#111827", { sag: 0.25, r: 0.02 });
  const retM = X.mat("#111827", { r: 0.4 }); let retW = null;
  function retWire() { kill(retW); const s = P.load === "sol" ? [3.2, 0.95, PZ + 0.4] : [3.1, 1.6, PZ + 0.48], e = P.wire === "p" ? [1.8, 2.3, PZ + 0.4] : [2.0, 2.3, PZ + 0.4]; retW = tubeM([s, [lerp(s[0], e[0], 0.5), Math.max(s[1], e[1]) + 0.35, PZ + 0.55], e], 0.022, retM, 24); X.g.add(retW); }
  /* ---- осциллограф ---- */
  const osc = X.device({ w: 2.8, h: 1.9, d: 1.1, color: "#d1d5db", screen: { w: 2.4, h: 1.38, px: 640, bg: "#04140c" }, label: "Осциллограф 4 суваг" }); X.add(osc.g, -5.3, 0.2, -1.2, 0.45); X.tag(osc.g, "Осциллограф: CH1 — бай (сааруулалт), CH2 — ачааллын хүчдэл, CH3 — PLC оролт / ороомгийн гүйдэл");

  /* ---- загвар ---- */
  function ctx() {
    const fq = (P.test || "dist") === "freq", ty = P.ty || "ind", t = SE_TY[ty], u = U[ty], k = seK(ty, fq ? "st" : P.mat || "st", fq ? 1 : +P.size || 1), Tc = fin(+P.T, 23); // диск — ган стандарт бай
    const s = ty === "us" ? (k >= 0.5 ? u.sr * Math.sqrt((Tc + 273.15) / 293.15) : 0) : (k > 0.02 ? u.sr * k * (1 + u.al * (Tc - 23)) : 0);
    const m = Math.min(t.face, 20), R = SE_Z * 3 * m / TAU;
    return { ty, t, u, k, s, H: u.H, sg: u.sg, uOff: 1 / (1 + (1 + u.H) ** 4), cyc: t.cyc || 0, tau: t.tau || 0, alpha: 1, test: P.test || "dist", v: +P.v || 1, m, R, gap: t.sn * 0.5 };
  }
  const mkS = () => ({ d: C.s > 0 ? Math.min(DMAX, Math.max(C.s * 1.6, C.s + 1.5)) : C.t.sn * 1.6, dir: 0, y: 0, out: 0, sc: C.s, r: rng(seed ^ 0x5bd1e995), t: 0, ph: 0, w: 0, wT: 0, cy: 0, pc: 0, cin: 0, cout: 0, gt: 0, fin: 0, fout: 0, cOn: null, cOff: null, i: 0, vlv: 0, vt: 0, Ecl: 0, nsw: 0, eOn: null, eOff: null, tPull: null, tDrop: null, plc: 0, Ul: 0, Il: 0, spin: false });
  function elec(Q, h) {
    const o = SE_OUT[P.out] || SE_OUT.pno, act = Q.out ^ o[1], w2 = o[0] === "2W", ok = w2 || (o[0] === "PNP" ? P.wire !== "p" : P.wire === "p"), Ld = SE_LD[P.load] || SE_LD.plc1;
    const Ud = w2 ? 6 : 2, Ir = w2 ? 0.8e-3 : 0.05e-3, Ul = act ? (ok ? 24 - Ud : 0) : (ok ? Math.min(24, Ir * Ld.R) : 0);
    if (P.load === "sol") {
      const In = 24 / Ld.R; let di = 0;
      if (Ul > 1) di = (Ul - Q.i * Ld.R) / Ld.L; else if (Q.i > 0) { const vc = P.diode ? 0.7 : SE_VZ; di = -(Q.i * Ld.R + vc) / Ld.L; if (!P.diode) Q.Ecl += vc * Q.i * h; }
      Q.i = Math.max(0, Q.i + di * h);
      if (!Q.vlv) { if (Q.i >= 0.65 * In) { Q.vt += h; if (Q.vt >= 0.006) { Q.vlv = 1; Q.vt = 0; if (Q.tPull == null && Q.eOn != null) Q.tPull = Q.t - Q.eOn; } } else Q.vt = 0; }
      else if (Q.i <= 0.35 * In) { Q.vt += h; if (Q.vt >= 0.004) { Q.vlv = 0; Q.vt = 0; if (Q.tDrop == null && Q.eOff != null) Q.tDrop = Q.t - Q.eOff; } } else Q.vt = 0;
      Q.Ul = Ul; Q.Il = Q.i * 1e3; Q.plc = Q.vlv;
    } else { const I = Ul / Ld.R * 1e3; Q.Ul = Ul; Q.Il = I; Q.plc = Ul >= Ld.on && I >= 2 ? 1 : (Ul <= Ld.off || I <= Ld.ioff) ? 0 : -1; }
  }
  // нэг дэд алхам: бай/дискний хөдөлгөөн → сааруулалт u → дотоод шүүлтүүр → Шмиттийн триггер → гаралт ба ачаалал
  function step(Q, h, live) {
    Q.t += h; let u;
    if (C.test === "freq") {
      Q.w += (Q.wT - Q.w) * Math.min(1, h / 0.4); Q.ph += Q.w * h; if (Q.ph > 1e4) Q.ph -= TAU * Math.floor(1e4 / TAU);
      const p = TAU / SE_Z; let a = ((Q.ph % p) + p) % p; a = Math.min(a, p - a); const cov = clamp(1 - a * C.R / C.m, 0, 1);
      if (cov >= 0.5 && Q.pc < 0.5) Q.cin++; Q.pc = cov; u = cov * seU(C.gap, Q.sc, C.ty);
    } else { if (Q.dir) Q.d = clamp(Q.d + Q.dir * C.v * h, 0, DMAX); u = seU(Q.d, Q.sc, C.ty); }
    if (C.cyc) { Q.cy += h; if (Q.cy >= C.cyc) { Q.cy -= C.cyc; Q.y = u; } } else Q.y += (u - Q.y) * C.alpha;
    if (!Q.out && Q.y >= 0.5) { Q.out = 1; Q.cout++; Q.sc = C.s * (1 + C.sg * Q.r.g()); if (Q.dir < 0) Q.cOn = Q.d; if (live) edge(1); }
    else if (Q.out && Q.y <= C.uOff) { Q.out = 0; Q.sc = C.s * (1 + C.sg * Q.r.g()); if (Q.dir > 0) Q.cOff = Q.d; if (live) edge(0); }
    if (!live) return;
    elec(Q, h);
    if (cap && Q.t - cap.t0 >= cap.pts.length * 2.5e-4) { cap.pts.push([+((Q.t - cap.t0) * 1e3).toFixed(2), +(Q.i * 1e3).toFixed(2)]); if (cap.pts.length >= 200) { X.plotSet(cap.on ? 0 : 1, cap.pts); cap = null; } }
    scAcc += h; if (scAcc >= scDt) { scAcc -= scDt; const j = scI * 3; sc[j] = u; sc[j + 1] = Q.Ul / 24; sc[j + 2] = P.load === "sol" ? Q.i * 220 / 24 : (Q.plc < 0 ? 0.5 : Q.plc); scI = (scI + 1) % NSC; if (scN < NSC) scN++; }
  }
  function edge(on) {
    if (on) { S.eOn = S.t; S.tPull = null; } else { S.eOff = S.t; S.tDrop = null; }
    S.nsw++;
    if (C.test === "wire" && P.load === "sol" && !cap) cap = { on, t0: S.t, pts: [] };
    if (C.test === "dist" && S.cOn != null && S.cOff != null) { const a = S.cOn, b = S.cOff; S.cOn = S.cOff = null; addMeas(a, b); }
  }
  const comboKey = () => `${C.ty}|${P.mat}|${+P.size || 1}|${+P.T}|${+P.v}`;
  function addMeas(on, off) {
    const key = comboKey(); if (key !== mkey) { mkey = key; meas = []; X.plotClear(); stats = null; }
    meas.push([on, off]); X.plot(0, meas.length, on); X.plot(1, meas.length, off);
    const H = (off - on) / on * 100;
    X.row(["Шилжих зай", C.t.sh, `${SE_MAT[P.mat]?.n.split(" —")[0] || ""}, ${+P.size || 1}×, ${+P.T} °C`, +on.toFixed(3), +off.toFixed(3), +H.toFixed(1), `v = ${nf(C.v, 1)} мм/с`, `мөчлөг ${meas.length}`]);
    X.step(0); X.step(1); if (meas.length >= 5) evaluate();
  }
  function evaluate() {
    const on = meas.map((q) => q[0]), off = meas.map((q) => q[1]), sr = mean(on), R = (Math.max(...on) - Math.min(...on)) / sr * 100, H = mean(off.map((v, i) => (v - on[i]) / on[i] * 100));
    const sn = C.t.sn, nom = sn * C.k, okS = C.ty === "us" ? Math.abs(sr / sn - 1) <= 0.03 : sr >= 0.9 * nom && sr <= 1.1 * nom, okR = R <= 10, okH = H <= 20;
    const kk = `${C.ty}|${+P.size || 1}|${+P.T}`; kref[kk] = kref[kk] || {}; kref[kk][P.mat] = sr;
    const ref = kref[kk].st, kmeas = ref && P.mat !== "st" ? sr / ref : null;
    stats = { sr, R, H, okS, okR, okH, kmeas };
    X.step(2); if (kmeas != null) X.step(3);
    X.result(`<b>${esc(C.t.sh)} · ${esc(SE_MAT[P.mat]?.n || "")}</b> (n = ${meas.length}): бодит шилжих зай <b>s_r = ${nf(sr, 3)} мм</b> ` +
      (C.ty === "us" ? `(тохируулсан цэг 150 мм, хазайлт ${nf((sr / 150 - 1) * 100, 1)} %${okS ? "" : " — <b style='color:#b91c1c'>температурын нөхөлтгүй дууны хурдны шилжилт</b>"})` : `(S_n·k = ${nf(sn, 0)}·${nf(C.k, 2)} = ${nf(nom, 2)} мм; IEC хүлцэл 0.9…1.1 → ${okS ? "<b style='color:#15803d'>тэнцсэн</b>" : "<b style='color:#b91c1c'>гарсан</b>"})`) +
      `; давтагдах чанар <b>R = ${nf(R, 2)} %</b> (≤ 10 % ${okR ? "✓" : "✗"}); гистерезис <b>H = ${nf(H, 1)} %</b> (≤ 20 % ${okH ? "✓" : "✗"}). ` +
      (C.ty !== "us" ? `Баталгаат ажиллах зай s_a ≤ 0.81·S_n·k = <b>${nf(0.81 * nom, 2)} мм</b> — суурилуулах зайг үүнээс бага сонгоно.` : "") +
      (kmeas != null ? ` Хэмжсэн засварын коэффициент k = s_r/s_r(ган) = <b>${nf(kmeas, 2)}</b> (каталог ${nf(C.k / ({ 2: 1.04, 1: 1, 0.5: 0.82, 0.25: 0.58 }[+P.size || 1] || 1), 2)}).` : ""));
  }
  // 10 мөчлөгийг загварын хугацаагаар (дүрслэлгүй) гүйцэтгэнэ: v хурдтай ойртож/холдож асах, унтрах цэгийг барина
  function autoCycles(n) {
    if (C.s <= 0) { X.note(`${C.t.sh} мэдрэгч энэ материалыг илрүүлэхгүй (k ≈ 0) — шилжих зай байхгүй`, true); return; }
    const Q = mkS(); Q.r = S.r; const hi = Math.min(DMAX, Math.max(C.s * 1.6, C.s + 1.5)), lo = C.ty === "us" ? Math.max(C.t.blind + 8, C.s * 0.5) : Math.max(0, C.s * 0.5);
    const h = clamp((hi - lo) / (C.v * 3e4), 1e-5, C.cyc ? C.cyc / 4 : 0.02); // хагас мөчлөг ≈ 3·10⁴ дэд алхам
    C.alpha = C.tau ? 1 - Math.exp(-h / C.tau) : 1; Q.d = hi; let got = 0;
    for (let k = 0; k < n; k++) {
      Q.dir = -1; Q.cOn = Q.cOff = null; let g = 0; while (Q.d > lo && g++ < 1e5) step(Q, h, false);
      for (let i = 0; i < 200; i++) step(Q, h, false); Q.dir = 1; g = 0; while (Q.d < hi && g++ < 1e5) step(Q, h, false);
      for (let i = 0; i < 200; i++) step(Q, h, false);
      if (Q.cOn != null && Q.cOff != null) { addMeas(Q.cOn, Q.cOff); got++; }
    }
    S.d = hi; S.out = 0; S.y = 0; X.note(`${got} мөчлөг хэмжигдлээ (v = ${nf(C.v, 1)} мм/с)`);
  }
  // f_max: дискний давтамжийг шүүрдэж гаралт шүд бүрийг дагаж буй эсэх (импульсийн харьцаа)
  function runSweep() {
    if (C.s <= 0) { X.note("Энэ мэдрэгч дискний ган байг илрүүлэхгүй", true); return; }
    const save = C.test; C.test = "freq"; sweep = []; let fmax = 0, broke = false;
    const fl = [2, 4, 6, 10, 15, 25, 40, 60, 100, 150, 250, 400, 600, 900, 1300, 2000];
    for (const f of fl) {
      const Q = mkS(); Q.r = rng(seed ^ (f * 7919)); Q.w = Q.wT = f * TAU / SE_Z; const per = 1 / f, h = per / 300; C.alpha = C.tau ? 1 - Math.exp(-h / C.tau) : 1;
      Q.ph = 0.5 * TAU / SE_Z; for (let t = 0; t < 8 * per; t += h) step(Q, h, false);
      Q.cin = Q.cout = 0; for (let t = 0; t < 40 * per; t += h) step(Q, h, false);
      const ratio = Q.cin ? Math.min(Q.cout / Q.cin, 1.5) * 100 : 0; sweep.push([f, ratio]);
      if (!broke && ratio >= 98 && ratio <= 102) fmax = f; else broke = true;
    }
    C.test = save; X.chartCfg(chartFor("freq")); X.plotSet(0, sweep.map(([f, r]) => [+Math.log10(f).toFixed(3), +r.toFixed(1)]));
    X.row(["f_max", C.t.sh, `диск z = ${SE_Z}, d = S_n/2 = ${nf(C.gap, 1)} мм`, "—", "—", "—", `≈ ${fmax} Гц`, `каталог ≈ ${C.t.fmx} Гц`]); X.step(4);
    X.result(`<b>Сэлгэлтийн хамгийн их давтамж</b> (${esc(C.t.sh)}): гаралт шүд бүрийг дагах хамгийн их давтамж <b>f_max ≈ ${fmax} Гц</b> (каталог ≈ ${C.t.fmx} Гц). ` +
      (C.cyc ? `Хэт авианы мэдрэгч ${nf(C.cyc * 1e3, 0)} мс тутам хэмжилт хийдэг тул f &gt; 1/(2·T_цикл) ≈ ${nf(1 / (2 * C.cyc), 0)} Гц-д шүд алгасагдана (алиасинг).` : `Дотоод шүүлтүүрийн τ ≈ ${nf(C.tau * 1e3, 2)} мс: шүд гадаргуугийн өмнө байх хугацаа t = m/(3·m·f) = 1/(3f) нь асах хугацаанаас богиносоход импульс алдагдана.`));
  }
  function chartFor(t) {
    return t === "freq" ? { x: "lg(f / Гц)", y: "Гаралтын импульс / шүд, %", type: "both", series: [{ n: "Дагасан импульс, %", c: "#2563eb" }], yr: [0, 110] }
      : t === "wire" ? { x: "t, мс (гаралтын ирмэгээс)", y: "Ороомгийн гүйдэл i, мА", type: "line", series: [{ n: "Асах (татах)", c: "#16a34a" }, { n: "Унтрах (суллах)", c: "#e11d48" }] }
      : { x: "Мөчлөг №", y: "Шилжих зай, мм", type: "both", series: [{ n: "s_on (асах)", c: "#16a34a" }, { n: "s_off (унтрах)", c: "#e11d48" }] };
  }
  function setTest(t, force) {
    if (!force && (P.test || "dist") === t) return; X.setParam("test", t); apply(true);
  }
  // параметр өөрчлөгдөхөд: контекст, дүрслэл, харагдац
  function apply(testChanged) {
    const prevTy = C && C.ty; C = ctx();
    for (const k in sens) sens[k].visible = k === C.ty;
    const t = C.t, side = Math.min(t.ast * K * (+P.size || 1), 1.7), mt = SE_MAT[P.mat] || SE_MAT.st;
    tgt.scale.set(0.06, side, side); tgt.position.set(0.03, Y0, 0); post.scale.y = Math.max(0.05, Y0 - side / 2 - 0.58);
    tgtM.color.copy(X.col(mt.c)); tgtM.metalness = mt.m; tgtM.transparent = mt.op != null; tgtM.opacity = mt.op ?? 1; tgtM.depthWrite = mt.op == null; tgtM.needsUpdate = true;
    const f = C.test === "freq"; dg.visible = f; car.visible = !f;
    dg.position.x = XF + C.gap * K; dr.scale.setScalar(C.R / 103); dg.position.y = Y0 + C.R * K;
    if (!S) S = mkS();
    if (testChanged || prevTy !== C.ty) { S = mkS(); scN = 0; scI = 0; cap = null; if (C.test === "wire") S.d = near ? 0.5 * Math.max(C.s, 1) : Math.min(DMAX, 2 * Math.max(C.s, 1) + 2); }
    S.sc = C.s;
    if (testChanged) { X.chartCfg(chartFor(C.test)); if (C.test === "freq" && sweep.length) X.plotSet(0, sweep.map(([q, r]) => [+Math.log10(q).toFixed(3), +r.toFixed(1)])); }
    scDt = C.test === "freq" ? clamp(3 / Math.max(0.5, (+P.n || 0) * SE_Z / 60) / NSC, 2e-5, 0.0125) : C.test === "wire" ? 0.15 / NSC : 2.5 / NSC;
    retWire(); scrKey = "";
    if (prevTy !== C.ty || testChanged) { const far = C.ty === "opt" || C.ty === "us"; X.look(f ? [XF + 0.6, Y0 + 0.9, 0] : far ? [XF + 2.2, Y0, 0] : [XF + 0.2, Y0, 0], f ? 7.5 : far ? 7.8 : 4.6); }
  }
  /* ---- дүрслэл ---- */
  function draw() {
    car.position.x = XF + S.d * K; wheel.rotation.x = -S.d * TAU; dr.rotation.x = S.ph % TAU;
    ledM.emissiveIntensity = S.out ? 2.4 : 0; plcL.material.emissiveIntensity = P.load !== "sol" ? (S.plc === 1 ? 2.2 : S.plc < 0 ? (S.t * 8 % 1 < 0.5 ? 1.6 : 0) : 0) : 0;
    solL.material.emissiveIntensity = P.load === "sol" && S.Ul > 12 ? 2 : 0; spool.position.x = 0.1 + (S.vlv ? 0.22 : 0);
    const sl = Math.max(C.s, 0) * K, show = C.s > 0 && C.test !== "freq";
    zone.visible = show && (C.ty === "ind" || C.ty === "cap"); beam.visible = show && !zone.visible;
    if (zone.visible) zone.scale.set(Math.max(sl, 0.004), C.t.face / 2 * K, C.t.face / 2 * K);
    if (beam.visible) { const r = C.t.face / 2 * K + sl * Math.tan((C.ty === "us" ? 8 : 1.5) * D2R); beam.scale.set(Math.max(sl, 0.01), r, r); }
    zoneM.color.copy(S.out ? ZDET : ZON);
  }
  function droShow() {
    const s = C.test === "freq" ? [`n ${Math.round(S.w * 60 / TAU)} эрг/мин`, `f ${nf(S.w * SE_Z / TAU, 0)} Гц`] : [`d = ${S.d.toFixed(2)} мм`, S.out ? "ГАРАЛТ: 1" : "ГАРАЛТ: 0"];
    const k = s.join("|"); if (k !== dro._k) { dro._k = k; dro.set(s); }
  }
  function scope() {
    const k = `${scI}|${scN}|${C.test}`; if (k === scrKey) return; scrKey = k;
    osc.scr.set((c, W, H) => {
      const x0 = 14, y0 = 30, w = W - 28, h = H - 64; c.strokeStyle = "rgba(74,222,128,0.18)"; c.lineWidth = 1;
      for (let i = 0; i <= 10; i++) { c.beginPath(); c.moveTo(x0 + w * i / 10, y0); c.lineTo(x0 + w * i / 10, y0 + h); c.stroke(); }
      for (let j = 0; j <= 8; j++) { c.beginPath(); c.moveTo(x0, y0 + h * j / 8); c.lineTo(x0 + w, y0 + h * j / 8); c.stroke(); }
      const win = scDt * NSC, td = win / 10;
      txt(c, `${C.t.sh} · ${(SE_OUT[P.out] || SE_OUT.pno)[2]} · ${C.test === "freq" ? "диск" : C.test === "wire" ? "холболт" : "тавцан"}`, 12, 14, { f: F(17, 800), c: "#bbf7d0" });
      txt(c, td >= 0.1 ? `${nf(td, 2)} с/дел` : td >= 1e-4 ? `${nf(td * 1e3, 2)} мс/дел` : `${nf(td * 1e6, 0)} мкс/дел`, W - 12, 14, { f: FM(16), c: "#86efac", a: "right" });
      const band = [[y0 + h * 0.06, h * 0.24, "#facc15", "CH1 бай"], [y0 + h * 0.38, h * 0.24, "#38bdf8", "CH2 U_ач"], [y0 + h * 0.70, h * 0.24, "#f472b6", P.load === "sol" ? "CH3 i_L" : "CH3 PLC"]];
      for (let ch = 0; ch < 3; ch++) {
        const [top, bh, col, nm] = band[ch]; txt(c, nm, x0 + 4, top + 6, { f: F(16, 700), c: col });
        if (!scN) continue; c.strokeStyle = col; c.lineWidth = 2.4; c.beginPath();
        for (let i = 0; i < scN; i++) { const q = ((scI - scN + i) % NSC + NSC) % NSC, v = clamp(sc[q * 3 + ch], -0.1, 1.2), X0 = x0 + w * (NSC - scN + i) / NSC, Y = top + bh - v * bh; if (i) c.lineTo(X0, Y); else c.moveTo(X0, Y); }
        c.stroke();
      }
      const o = SE_OUT[P.out] || SE_OUT.pno;
      txt(c, `U_ач ${nf(S.Ul, 1)} В · I ${nf(S.Il, 2)} мА · ${P.load === "sol" ? (S.vlv ? "Y1 татсан" : "Y1 суларсан") : S.plc === 1 ? "I0.0 = 1" : S.plc < 0 ? "I0.0 ТОДОРХОЙГҮЙ" : "I0.0 = 0"}${o[0] === "2W" ? " · I_r = 0.8 мА" : ""}`, 12, H - 16, { f: F(17, 700), c: S.plc < 0 && P.load !== "sol" ? "#fca5a5" : "#d1fae5" });
    });
  }
  const I = {
    title: "Ойртолтын мэдрэгчийн туршилт: шилжих зай, засварын коэффициент, гистерезис, f_max, PNP/NPN холболт",
    goal: "Индуктив, багтаамжийн, фотоцахилгаан ба хэт авианы ойртолтын мэдрэгчийг <b>IEC 60947-5-2</b>-ын аргачлалаар туршина: микрометрийн тавцангаар байг аажуу ойртуулж/холдуулж <b>асах ба унтрах цэг</b>, бодит шилжих зай <b>s_r</b>, <b>гистерезис H</b>, <b>давтагдах чанар R</b>-ыг хэмжиж, байны <b>материал, хэмжээ, температур</b>-ын нөлөө (засварын коэффициент)-г тодорхойлно; шүдтэй дискээр <b>f_max</b>-ыг олж, гаралтыг (PNP, NPN, 2 утастай) PLC-ийн оролт ба соленоидод зөв холбож хариу хугацааг шалгана.",
    kit: ["Шугаман микрометрийн тавцан, DRO 0.01 мм", "Индуктив M18 (S_n 5 мм), багтаамжийн M18 (S_n 8 мм), фото диффуз (200 мм), хэт авианы M30 (30…300 мм)", "Бай: ган S235 (стандарт), зэвэрдэггүй ган, гууль, хөнгөн цагаан, зэс, ПВХ, шил, цагаан картон, хар резин", "Шүдтэй диск (12 ган бай, хурд тохируулгатай мотор)", "24 В DC тэжээл, PLC DI модуль (Type 1/3), 5/2 соленоид хавхлага, осциллограф"],
    theory: "<p><b>IEC 60947-5-2</b>: нэрлэсэн шилжих зай <b>S_n</b> (стандарт бай: Fe 360, 1 мм, тал = max(d, 3S_n)); бодит <b>0.9·S_n ≤ s_r ≤ 1.1·S_n</b> (23 °C, нэрлэсэн хүчдэл); ашиглах s_u = (0.9…1.1)·s_r (температур, хүчдэл); баталгаат <b>s_a ≤ 0.81·S_n</b>. Гистерезис <b>H = (s_off − s_on)/s_on ≤ 20 %</b>, давтагдах чанар <b>R ≤ 10 %</b> s_r (8 ц, 23 ± 5 °C).</p>" +
      "<p><b>Засварын коэффициент:</b> индуктив — эргэх гүйдлийн алдагдал: ган 1.0, зэвэрдэггүй ≈ 0.7, гууль ≈ 0.5, хөнгөн цагаан ≈ 0.4, зэс ≈ 0.3 (каталогийн жишээ); бай жижиг бол s буурна. Багтаамжийн — k ∝ (ε_r − 1)/(ε_r + 2) (усаар нормчилсон загвар), металл ≈ 1. Фото диффуз — хүлээн авах чадал ∝ ρ/d² ⇒ <b>s ∝ √ρ</b> (90 % цагаан картон = 1). Хэт авиа — дууны хурд c = 331.3·√(T/273.15) м/с: нөхөлтгүй бол цэг ≈ +0.17 %/K шилжинэ; мэдрэгчийн өмнөх 30 мм — сохор бүс.</p>" +
      "<p><b>f_max</b> (IEC 60947-5-2): тусгаарлагч диск дээрх m × m ган бай, завсар 2m, d = S_n/2; f = z·n/60. Гаралт шүд бүрийг дагахаа больсон давтамж — f_max (дотоод шүүлтүүр, хэмжилтийн мөчлөгөөр хязгаарлагдана). Хурдан ойртуулахад асах цэг v·t_on-оор хоцорно.</p>" +
      "<p><b>Гаралт:</b> PNP — гүйдэл <i>өгнө</i> (ачаалал гаралт ба L− хооронд), NPN — гүйдэл <i>шингээнэ</i> (ачаалал L+ ба гаралт хооронд); 3 утастайн уналт ≤ 2.5 В. 2 утастай — цуваа, уналт ≈ 6 В, унтарсан үеийн үлдэгдэл гүйдэл ≈ 0.8 мА. <b>IEC 61131-2</b> 24 В оролт: Type 1 — ON ≥ 15 В ба ≥ 2 мА, OFF ≤ 5 В эсвэл ≤ 0.5 мА; Type 3 — ON ≥ 11 В, OFF ≤ 5 В эсвэл ≤ 1.5 мА (2 утастай мэдрэгчид зориулсан).</p>" +
      "<p><b>Соленоид:</b> i(t) = U/R·(1 − e^(−t/τ)), τ = L/R; татах хугацаа = цахилгаан + механик. Таслахад ороомгийн энерги ½·L·I² — диодгүй бол мэдрэгчийн стабилитрон (≈ 47 В) шингээж хурдан суллана, диодтой бол гүйдэл τ-ээр унтарч суллах хугацаа уртасна.</p>",
    safety: "Утас холбох, мэдрэгч солихдоо 24 В тэжээлийг таслана (SELV/PELV хэлхээ ч богино холболтод утас халж түлэгдэнэ). Эргэж буй дискийг хамгаалалтын тагтай ажиллуулж, бээлий, ороосон хувцасгүй ажиллана; дискийг бүрэн зогссоны дараа бай тохируулна. Индуктив ачааллыг (соленоид, реле) диод эсвэл варисторгүйгээр мэдрэгчээр олон дахин таслахад гаралтын хамгаалалт хэт халж эвдэрнэ. Фото мэдрэгчийн цацраг руу (ялангуяа лазер ангилалтай) ширтэхгүй.",
    steps: ["Мэдрэгч, стандарт бай (ган S235, 1×) сонгож тавцангаар байг аажуу ойртуулан асах цэг s_on-г авна", "Байг холдуулж унтрах цэг s_off ба гистерезис H-ийг тодорхойлно", "≥ 5 мөчлөгөөр s_r, давтагдах чанар R-ийг IEC 60947-5-2-ын хүлцэлтэй тулгана", "Материал сольж (ган → бусад) засварын коэффициентыг хэмжинэ", "Шүдтэй дискээр сэлгэлтийн хамгийн их давтамж f_max-ыг тодорхойлно", "PNP/NPN/2 утастай гаралтыг ачаалалд зөв холбож, PLC оролтын төлөв ба соленоидын хариу хугацааг шалгана"],
    params: [
      { k: "test", n: "Туршилт", opts: [["dist", "Шилжих зай, гистерезис (тавцан)"], ["freq", "Сэлгэлтийн давтамж f_max (диск)"], ["wire", "Гаралтын холболт ба ачаалал"]], v: "dist" },
      { k: "ty", n: "Мэдрэгч", opts: Object.entries(SE_TY).map(([k, t]) => [k, t.n]), v: "ind" },
      { k: "mat", n: "Бай (материал)", opts: Object.entries(SE_MAT).map(([k, m]) => [k, m.n]), v: "st" },
      { k: "size", n: "Байны хэмжээ (стандарттай харьцуулсан)", opts: [[2, "2× (том)"], [1, "1× стандарт"], [0.5, "0.5×"], [0.25, "0.25×"]], v: 1 },
      { k: "v", n: "Ойртох хурд v", u: "мм/с", min: 0.1, max: 50, step: 0.1, v: 1 },
      { k: "T", n: "Орчны температур", u: "°C", min: -25, max: 70, step: 1, v: 23 },
      { k: "n", n: "Дискний эргэлт n", u: "эрг/мин", min: 0, max: 10000, step: 10, v: 600 },
      { k: "out", n: "Гаралтын төрөл", opts: Object.entries(SE_OUT).map(([k, o]) => [k, o[2] + (k === "w2" ? " (цуваа, I_r ≈ 0.8 мА)" : "")]), v: "pno" },
      { k: "wire", n: "Ачааллын нөгөө үзүүр", opts: [["m", "L− (0 В)-д холбох"], ["p", "L+ (+24 В)-д холбох"]], v: "m" },
      { k: "load", n: "Ачаалал", opts: [["plc1", "PLC DI, IEC 61131-2 Type 1 (6.8 кΩ)"], ["plc3", "PLC DI, Type 3 (4.7 кΩ)"], ["sol", "Соленоид хавхлагын ороомог 24 В / 2.6 Вт"]], v: "plc1" },
      { k: "diode", n: "Ороомогт чөлөөт гүйдлийн диод", bool: true, v: true },
    ],
    actions: [{ k: "near", n: "Ойртуулах", icon: "minus", hold: true, pri: true }, { k: "far", n: "Холдуулах", icon: "plus", hold: true }, { k: "auto", n: "10 мөчлөг (автомат)", icon: "timer" },
      { k: "tog", n: "Бай оруулах / гаргах", icon: "shuffle" }, { k: "disc", n: "Диск эргүүлэх / зогсоох", icon: "play" }, { k: "sweep", n: "f_max шүүрдэлт", icon: "zap" },
      { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "new", n: "Өөр мэдрэгч (seed)", icon: "reset" }],
    chart: chartFor("dist"),
    cols: ["Туршилт", "Мэдрэгч", "Бай / нөхцөл", "s_on, мм", "s_off, мм", "H, %", "f / t / v", "Дүгнэлт"],
    view: { pos: [-0.2, 4.6, 7.8], target: [-1.6, 1.5, -0.2] },
    reset() { meas = []; mkey = ""; sweep = []; kref = {}; stats = null; near = false; C = null; S = null; apply(true); X.result(null); draw(); droShow(); },
    onParam(k) {
      if (k === "test") { apply(true); return; }
      if (k === "out" || k === "load" || k === "wire" || k === "diode") { retWire(); if (C.test !== "wire" && k !== "diode") X.note("Холболтыг шалгахдаа «Бай оруулах / гаргах» товчийг ашиглана"); if (k === "load") X.chartCfg(chartFor(C.test)); return; }
      apply(false); if (k === "ty" || k === "mat" || k === "size") { X.step(0); if (C.s <= 0) X.note(`${C.t.sh} мэдрэгч «${SE_MAT[P.mat]?.n}»-ийг илрүүлэхгүй (k ≈ 0)`, true); }
    },
    onAction(k, down) {
      if (!S) apply(true);
      if (k === "near" || k === "far") { if (down) setTest("dist"); S.dir = down ? (k === "near" ? -1 : 1) : 0; if (!down) X.sync(); return; }
      if (down === false) return;
      if (k === "auto") { setTest("dist"); autoCycles(10); }
      else if (k === "tog") { setTest("wire"); near = !near; S.d = near ? (C.ty === "us" ? Math.max(C.t.blind + 10, 0.5 * C.s) : 0.5 * Math.max(C.s, 1)) : Math.min(DMAX, 2 * Math.max(C.s, 1) + 2); S.dir = 0; X.note(near ? "Бай мэдрэгчийн өмнө" : "Бай холдлоо"); }
      else if (k === "disc") { setTest("freq"); S.spin = !S.spin; S.wT = S.spin ? (+P.n || 0) * TAU / 60 : 0; X.act("disc", { on: S.spin }); }
      else if (k === "sweep") { setTest("freq"); runSweep(); }
      else if (k === "rec") {
        if (C.test === "freq") X.row(["Диск", C.t.sh, `n = ${Math.round(S.w * 60 / TAU)} эрг/мин`, "—", "—", "—", `${nf(S.fin, 0)} → ${nf(S.fout, 0)} Гц`, S.fin > 0 ? `${nf(S.fout / S.fin * 100, 0)} % дагасан` : "диск зогссон"]);
        else if (C.test === "wire") { const o = SE_OUT[P.out] || SE_OUT.pno, okw = o[0] === "2W" || (o[0] === "PNP" ? P.wire !== "p" : P.wire === "p"), ld = SE_LD[P.load] || SE_LD.plc1;
          const tt = P.load === "sol" ? `t_тат ${S.tPull != null ? nf(S.tPull * 1e3, 1) : "—"} / t_сул ${S.tDrop != null ? nf(S.tDrop * 1e3, 1) : "—"} мс` : `U ${nf(S.Ul, 1)} В, I ${nf(S.Il, 2)} мА`;
          const vd = !okw ? "буруу холболт — ачаалал ажиллахгүй" : P.load !== "sol" && S.plc < 0 ? "тодорхойгүй муж (үлдэгдэл гүйдэл)" : P.load === "sol" && !P.diode && S.nsw > 1 ? "диодгүй — гаралтын хамгаалалт ачаалагдана" : "зөв";
          X.row(["Холболт", C.t.sh, `${o[2]} → ${P.wire === "p" ? "L+" : "L−"}, ${ld.n}`, "—", "—", "—", tt, vd]); if (okw && vd === "зөв") X.step(5); }
        else X.row(["Заалт", C.t.sh, SE_MAT[P.mat]?.n || "", "—", "—", "—", `d = ${nf(S.d, 2)} мм`, S.out ? "гаралт 1" : "гаралт 0"]);
      }
      else if (k === "new") { seed = newSeed(); U = seUnit(seed); meas = []; mkey = ""; kref = {}; stats = null; apply(true); X.plotClear(); X.result(null); X.note(`Шинэ мэдрэгчүүд (seed ${seed}) — нэг загварын хувь бүр өөр s_r, H-тэй`); }
    },
    tick(dt) {
      if (!S || !C) return; dt = Math.min(0.05, dt);
      const hm = C.test === "freq" ? 2e-5 : C.test === "wire" ? 1e-4 : 5e-4, n = Math.min(3000, Math.ceil(dt / hm)), h = dt / n;
      C.alpha = C.tau ? 1 - Math.exp(-h / C.tau) : 1; if (C.test === "freq") S.wT = S.spin ? (+P.n || 0) * TAU / 60 : 0;
      for (let i = 0; i < n; i++) step(S, h, true);
      if (C.test === "freq") { S.gt += dt; if (S.gt >= 1) { S.fin = S.cin / S.gt; S.fout = S.cout / S.gt; S.cin = S.cout = 0; S.gt = 0; } }
      if (C.test === "wire" && P.load === "sol" && !P.diode && S.nsw > 3 && S.t > 2 && S.Ecl / S.t > 0.05 && !S.warn) { S.warn = 1; X.note(`Диодгүй: ½·L·I² ≈ ${nf(0.5 * 1.8 * (24 / 220) ** 2 * 1e3, 1)} мЖ таслалт бүрд гаралтын стабилитронд шингэж байна`, true); }
      draw(); if (g10(dt)) { droShow(); scope(); }
    },
    read() {
      if (!S || !C) return [];
      const r = [["Мэдрэгч", C.t.sh], ["S_n · k (каталог)", `${nf(C.t.sn, 0)} · ${nf(C.k, 2)} = ${nf(C.t.sn * C.k, 2)}`, "мм"]];
      if (C.test === "freq") r.push(["Дискний давтамж f = z·n/60", nf(S.w * SE_Z / TAU, 0), "Гц"], ["Хэмжсэн f_оролт / f_гаралт", `${nf(S.fin, 0)} / ${nf(S.fout, 0)}`, "Гц"], ["Байны завсар d = S_n/2", nf(C.gap, 1), "мм"]);
      else r.push(["Бай хүртэлх зай d", nf(S.d, 2), "мм"], ["Гаралт", S.out ? "1 (асаалттай)" : "0"]);
      if (meas.length) { const q = meas[meas.length - 1]; r.push(["Сүүлийн s_on / s_off", `${nf(q[0], 3)} / ${nf(q[1], 3)}`, "мм"]); }
      if (stats) r.push(["s_r · R · H", `${nf(stats.sr, 3)} мм · ${nf(stats.R, 2)} % · ${nf(stats.H, 1)} %`]);
      r.push(["Ачааллын хүчдэл / гүйдэл", `${nf(S.Ul, 1)} В / ${nf(S.Il, 2)} мА`], [P.load === "sol" ? "Хавхлага Y1" : "PLC I0.0", P.load === "sol" ? (S.vlv ? "татсан" : "суларсан") : S.plc === 1 ? "1" : S.plc < 0 ? "тодорхойгүй муж" : "0"]);
      if (P.load === "sol") r.push(["Татах / суллах хугацаа", `${S.tPull != null ? nf(S.tPull * 1e3, 1) : "—"} / ${S.tDrop != null ? nf(S.tDrop * 1e3, 1) : "—"}`, "мс"], ["τ = L/R", nf(1.8 / 220 * 1e3, 1), "мс"]);
      return r;
    },
    busy: () => !!S && (S.dir !== 0 || S.spin),
    snap: () => ({ seed, d: S ? S.d : 0, near, spin: S ? S.spin : false, meas, mkey, sweep, kref }),
    load(s) {
      if (!s || !Number.isFinite(+s.seed)) return; seed = +s.seed >>> 0; U = seUnit(seed); near = !!s.near; C = null; S = null; apply(true);
      S.d = clamp(fin(+s.d, S.d), 0, DMAX); S.spin = !!s.spin; mkey = typeof s.mkey === "string" ? s.mkey.slice(0, 80) : ""; kref = s.kref && typeof s.kref === "object" ? s.kref : {};
      meas = Array.isArray(s.meas) ? s.meas.slice(-50).map((q) => [fin(+q[0]), fin(+q[1])]) : []; sweep = Array.isArray(s.sweep) ? s.sweep.slice(0, 20).map((q) => [fin(+q[0], 1), fin(+q[1])]) : [];
      if (C.test === "dist") { X.plotClear(); meas.forEach((q, i) => { X.plot(0, i + 1, q[0]); X.plot(1, i + 1, q[1]); }); if (meas.length >= 5) evaluate(); }
      X.act("disc", { on: S.spin }); draw(); droShow();
    },
    dispose() { kill(retW); retW = null; zg.dispose(); bg.dispose(); },
  };
  return I;
};

/* ======================= drive — реверсийн контакторын схем ба давтамж хувиргагч ======================= */
// Асинхрон мотор 1.5 кВт, 400 В Y, 50 Гц, p = 2 (1440 эрг/мин, 3.4 А, cos φ 0.8): T-орлуулах схем (нэг фаз). VFD: C_dc 470 мкФ, U_0 = √2·400.
const DV = { p: 2, Rs: 4.5, Rr: 3.4, Ls: 0.0159, Lr: 0.0159, Lm: 0.382, Vn: 230, In: 3.4, Jm: 0.0045, C: 470e-6, U0: 566, Rsrc: 8, Uon: 760, Uoff: 740, Uov: 820, Rmin: 50 };
const DV_LD = { conv: { n: "Нунтаг тоормос — тогтмол момент", J: 0.01, q: 0 }, fan: { n: "Сэнс — квадрат момент", J: 0.045, q: 1 }, fly: { n: "Нисдэг дугуй + тоормос", J: 0.255, q: 0 } };
// тогтворжсон горимын T-орлуулах схем: fe — статорын давтамж (±), V — фазын хүчдэл, wm — роторын өнцгийн хурд → {T, I, P, cos}
function dvMotor(fe, V, wm) {
  let we = TAU * fe; if (Math.abs(we) < TAU * 0.3) we = (we < 0 ? -1 : 1) * TAU * 0.3;
  const s = (we - DV.p * wm) / we, Xr = we * DV.Lr, Xm = we * DV.Lm, Xs = we * DV.Ls;
  let d = DV.Rr * DV.Rr + s * s * Xr * Xr; const yR = s * DV.Rr / d, yI = -s * s * Xr / d, pR = yR, pI = yI - 1 / Xm;
  d = pR * pR + pI * pI; const zR = DV.Rs + pR / d, zI = Xs - pI / d; d = zR * zR + zI * zI;
  const iR = V * zR / d, iI = -V * zI / d, eR = V - (iR * DV.Rs - iI * Xs), eI = -(iR * Xs + iI * DV.Rs), I = Math.hypot(iR, iI);
  return { T: 3 * (eR * eR + eI * eI) * yR * DV.p / we, I, P: 3 * V * iR, cos: I > 1e-9 ? iR / I : 0 };
}
// хавтангийн клеммүүд: [x, y, z(хавтангаас), төрөл p — хүч, c — удирдлага, n — тэг]
const DV_PZ = -2.35;
const DV_TP = (() => {
  const o = {}, add = (id, x, y, z, k) => { o[id] = [x, y, DV_PZ + z, k]; };
  ["QF1:2", "QF1:4", "QF1:6"].forEach((id, i) => add(id, -6.15 + i * 0.3, 4.58, 0.8, "p")); add("F1:2", -4.95, 4.58, 0.75, "c"); add("N", -4.45, 4.58, 0.5, "n");
  [["KM1", -5.75], ["KM2", -4.45]].forEach(([d, xc]) => {
    [1, 3, 5].forEach((t, i) => add(`${d}:${t}`, xc - 0.3 + i * 0.3, 3.62, 0.8, "p")); [2, 4, 6].forEach((t, i) => add(`${d}:${t}`, xc - 0.3 + i * 0.3, 2.58, 0.8, "p"));
    add(`${d}:A1`, xc - 0.48, 3.35, 0.82, "c"); add(`${d}:A2`, xc - 0.48, 2.85, 0.82, "c");
    add(`${d}:13`, xc, 3.86, 0.66, "c"); add(`${d}:14`, xc, 4.16, 0.66, "c"); add(`${d}:21`, xc + 0.3, 3.86, 0.66, "c"); add(`${d}:22`, xc + 0.3, 4.16, 0.66, "c");
  });
  [1, 3, 5].forEach((t, i) => add(`KK1:${t}`, -6.05 + i * 0.3, 2.17, 0.85, "p")); [2, 4, 6].forEach((t, i) => add(`KK1:${t}`, -6.05 + i * 0.3, 1.38, 0.85, "p"));
  add("KK1:95", -5.33, 1.95, 0.87, "c"); add("KK1:96", -5.33, 1.65, 0.87, "c");
  ["U", "V", "W"].forEach((t, i) => add(`X1:${t}`, -4.7 + i * 0.25, 1.82, 0.55, "p"));
  ["SB1:11", "SB1:12", "SB2:13", "SB2:14", "SB2:21", "SB2:22", "SB3:13", "SB3:14", "SB3:21", "SB3:22"].forEach((id, i) => add(id, -3.7 + i * 0.26, 1.82, 0.55, "c"));
  return o;
})();
// контакт ба элементүүд: q — QF1, f — F1, m1/m2 — гол контакт (дугатай), k — KK1 дулааны элемент, kn — KK1 95-96, no/nc — туслах, s — товчлуур
const DV_EL = [["L1", "QF1:2", "q"], ["L2", "QF1:4", "q"], ["L3", "QF1:6", "q"], ["QF1:2", "F1:2", "f"],
  ["KM1:1", "KM1:2", "m1"], ["KM1:3", "KM1:4", "m1"], ["KM1:5", "KM1:6", "m1"], ["KM2:1", "KM2:2", "m2"], ["KM2:3", "KM2:4", "m2"], ["KM2:5", "KM2:6", "m2"],
  ["KK1:1", "KK1:2", "k"], ["KK1:3", "KK1:4", "k"], ["KK1:5", "KK1:6", "k"], ["KK1:95", "KK1:96", "kn"],
  ["KM1:13", "KM1:14", "no1"], ["KM1:21", "KM1:22", "nc1"], ["KM2:13", "KM2:14", "no2"], ["KM2:21", "KM2:22", "nc2"],
  ["SB1:11", "SB1:12", "s1"], ["SB2:13", "SB2:14", "s2"], ["SB2:21", "SB2:22", "s2n"], ["SB3:13", "SB3:14", "s3"], ["SB3:21", "SB3:22", "s3n"]];
const DV_NODES = ["L1", "L2", "L3"].concat(Object.keys(DV_TP));
const DV_NI = Object.fromEntries(DV_NODES.map((k, i) => [k, i]));
const DV_ELI = DV_EL.map(([a, b, t]) => [DV_NI[a], DV_NI[b], t]);
const DV_UF = new Int16Array(DV_NODES.length), DV_PH = [[230, 0], [-115, -199.19], [-115, 199.19], [0, 0]], DV_SRC = [DV_NI.L1, DV_NI.L2, DV_NI.L3, DV_NI.N], DV_NM = ["L1", "L2", "L3", "N"];
const DV_A1 = [DV_NI["KM1:A1"], DV_NI["KM2:A1"]], DV_A2 = [DV_NI["KM1:A2"], DV_NI["KM2:A2"]], DV_XM = [DV_NI["X1:U"], DV_NI["X1:V"], DV_NI["X1:W"]], DV_KK2 = DV_NI["KK1:2"];
const dvF = (x) => { while (DV_UF[x] !== x) { DV_UF[x] = DV_UF[DV_UF[x]]; x = DV_UF[x]; } return x; };
const dvU = (a, b) => { a = dvF(a); b = dvF(b); if (a !== b) DV_UF[a] = b; };
function dvClosed(S, t) {
  switch (t) {
    case "q": return S.qf; case "f": return S.f1; case "m1": return S.m[0] || S.arc[0] > 0; case "m2": return S.m[1] || S.arc[1] > 0; case "k": return 1; case "kn": return !S.kk;
    case "no1": return S.a[0] >= 0.85; case "nc1": return S.a[0] < 0.05; case "no2": return S.a[1] >= 0.85; case "nc2": return S.a[1] < 0.05;
    case "s1": return !S.b1; case "s2": return S.b2; case "s2n": return !S.b2; case "s3": return S.b3; case "s3n": return !S.b3;
  }
  return 0;
}
function dvBuild(S, W, noF) { for (let i = 0; i < DV_UF.length; i++) DV_UF[i] = i; for (const e of DV_ELI) if (!(noF && e[2] === "f") && dvClosed(S, e[2])) dvU(e[0], e[1]); for (const w of W) dvU(w.ia, w.ib); }
const dvSrcOf = (n) => { const r = dvF(n); for (let k = 0; k < 4; k++) if (dvF(DV_SRC[k]) === r) return k; return -1; };
function dvShort() { for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (dvF(DV_SRC[i]) === dvF(DV_SRC[j])) return [i, j]; return null; }
const dvNew = () => ({ qf: 1, f1: 1, a: [0, 0], m: [false, false], arc: [0, 0], c: [0, 0], burn: [0, 0], kk: 0, th: 0, b1: 0, b2: 0, b3: 0, dir: 0, conn: 0, sees: 0, ev: null, t: 0, Im: 0, Tm: 0, Tl: 0, wm: 0, ang: 0,
  v: { run: 0, dir: 1, f: 0, on: 0, Udc: DV.U0, I: 0, U: 0, ch: 0, Pb: 0, Eb: 0, oc: 0, lim: 0, fault: null, UdcMax: DV.U0, Imax: 0, rec: null } });
// удирдлага ба хүчний хэлхээний нэг дэд алхам: богино холбоо, ороомгийн хүчдэл, якорь (татах 14 мс, суллах 16 мс), гол контактын дуга (8 мс), моторын фаз
function dvElec(S, h, W) {
  S.t += h; dvBuild(S, W, false);
  const sh = dvShort();
  if (sh) {
    const both = (S.m[0] || S.arc[0] > 0) && (S.m[1] || S.arc[1] > 0), arc = both && (S.arc[0] > 0 || S.arc[1] > 0);
    dvBuild(S, W, true); const viaF = !dvShort(); if (viaF) S.f1 = 0; else S.qf = 0;
    S.ev = `Богино холбоо ${DV_NM[sh[0]]}–${DV_NM[sh[1]]}${both ? (arc ? ": нэг контакторын дуга унтраагүй байхад нөгөө нь хаагдав" : ": KM1 ба KM2 зэрэг хаагдав") : ""} → ${viaF ? "F1 тасарлаа" : "QF1 салгав"}`;
    dvBuild(S, W, false);
  }
  for (let k = 0; k < 2; k++) {
    const a = dvSrcOf(DV_A1[k]), b = dvSrcOf(DV_A2[k]), V = a >= 0 && b >= 0 ? Math.hypot(DV_PH[a][0] - DV_PH[b][0], DV_PH[a][1] - DV_PH[b][1]) : 0;
    if (V > 300 && !S.burn[k]) { S.burn[k] = 1; S.ev = `KM${k + 1}-ийн ороомог шугамын 400 В-д залгагдаж шатлаа (нэрлэсэн 230 В AC)`; }
    S.c[k] = V > 150 && !S.burn[k] ? 1 : 0;
    S.a[k] = clamp(S.a[k] + (S.c[k] ? h / 0.014 : -h / 0.016), 0, 1); if (S.arc[k] > 0) S.arc[k] = Math.max(0, S.arc[k] - h);
    if (!S.m[k] && S.a[k] >= 0.9) S.m[k] = true; else if (S.m[k] && S.a[k] < 0.6) { S.m[k] = false; if (S.Im > 0.3) S.arc[k] = 0.008; }
  }
  dvBuild(S, W, false);
  const pu = dvSrcOf(DV_XM[0]), pv = dvSrcOf(DV_XM[1]), pw = dvSrcOf(DV_XM[2]), ok = (p) => p >= 0 && p <= 2;
  let msk = 0; if (ok(pu)) msk |= 1 << pu; if (ok(pv)) msk |= 1 << pv; if (ok(pw)) msk |= 1 << pw;
  const nd = (msk & 1) + ((msk >> 1) & 1) + ((msk >> 2) & 1);
  S.dir = nd === 3 && ok(pu) && ok(pv) && ok(pw) ? ((pv - pu + 3) % 3 === 1 ? 1 : -1) : 0; S.conn = S.dir ? 3 : nd >= 2 ? 2 : 0;
  S.sees = dvF(DV_XM[0]) === dvF(DV_KK2) ? 1 : 0;
}
// схемийн бэлдэцүүд
const DV_PWR1 = [["QF1:2", "KM1:1"], ["QF1:4", "KM1:3"], ["QF1:6", "KM1:5"], ["KM1:2", "KK1:1"], ["KM1:4", "KK1:3"], ["KM1:6", "KK1:5"], ["KK1:2", "X1:U"], ["KK1:4", "X1:V"], ["KK1:6", "X1:W"]];
const DV_PWR2 = [["QF1:2", "KM2:5"], ["QF1:4", "KM2:3"], ["QF1:6", "KM2:1"], ["KM2:2", "KK1:1"], ["KM2:4", "KK1:3"], ["KM2:6", "KK1:5"]];
const DV_CTL0 = [["F1:2", "KK1:95"], ["KK1:96", "SB1:11"], ["SB1:12", "SB2:13"], ["SB2:13", "KM1:13"], ["SB2:14", "KM1:14"]];
const DV_PRE = {
  fwd: DV_PWR1.concat(DV_CTL0, [["SB2:14", "KM1:A1"], ["KM1:A2", "N"]]),
  ref: DV_PWR1.concat(DV_PWR2, DV_CTL0, [["SB2:14", "KM2:21"], ["KM2:22", "KM1:A1"], ["KM1:A2", "N"], ["SB1:12", "SB3:13"], ["SB3:13", "KM2:13"], ["SB3:14", "KM2:14"], ["SB3:14", "KM1:21"], ["KM1:22", "KM2:A1"], ["KM2:A2", "N"]]),
  nolock: DV_PWR1.concat(DV_PWR2, DV_CTL0, [["SB2:14", "KM1:A1"], ["KM1:A2", "N"], ["SB1:12", "SB3:13"], ["SB3:13", "KM2:13"], ["SB3:14", "KM2:14"], ["SB3:14", "KM2:A1"], ["KM2:A2", "N"]]),
  btn: DV_PWR1.concat(DV_PWR2, DV_CTL0, [["SB2:14", "SB3:21"], ["SB3:22", "KM1:A1"], ["KM1:A2", "N"], ["SB1:12", "SB3:13"], ["SB3:13", "KM2:13"], ["SB3:14", "KM2:14"], ["SB3:14", "SB2:21"], ["SB2:22", "KM2:A1"], ["KM2:A2", "N"]]),
  phase: DV_PWR1.concat([["QF1:2", "KM2:1"], ["QF1:4", "KM2:3"], ["QF1:6", "KM2:5"]], DV_PWR2.slice(3), DV_CTL0, [["SB2:14", "KM2:21"], ["KM2:22", "KM1:A1"], ["KM1:A2", "N"], ["SB1:12", "SB3:13"], ["SB3:13", "KM2:13"], ["SB3:14", "KM2:14"], ["SB3:14", "KM1:21"], ["KM1:22", "KM2:A1"], ["KM2:A2", "N"]]),
  empty: [],
};
// логик шалгагч: дарааллын сценарийг загварын хугацаагаар гүйцэтгэнэ (моторын гүйдэл байгаа гэж тооцож дугыг загварчилна)
function dvCheck(W) {
  const S = dvNew(), res = [], sh = []; let burn = 0;
  // хамгаалалт ажиллавал тухайн хэсгийн төгсгөл хүртэл салсан хэвээр; дараагийн хэсгийн эхэнд сэргээнэ
  const run = (ms, b = {}) => { S.qf = 1; S.f1 = 1; S.b1 = b.b1 ? 1 : 0; S.b2 = b.b2 ? 1 : 0; S.b3 = b.b3 ? 1 : 0; for (let t = 0; t < ms; t += 0.5) { S.Im = S.conn ? 3 : 0; dvElec(S, 5e-4, W); if (S.ev) { if (/Богино/.test(S.ev)) sh.push(S.ev); else burn++; S.ev = null; } } };
  const on = (k) => S.m[k], n0 = () => sh.length;
  run(100); res.push([!on(0) && !on(1), "Товч дараагүй үед KM1, KM2 сул байна"]);
  let s0 = n0(); run(80, { b2: 1 }); run(250); res.push([on(0) && !on(1) && S.dir === 1 && n0() === s0, "SB2 → KM1 өөрийгөө барьж, мотор урагш (L1-L2-L3) эргэнэ"]);
  s0 = n0(); run(80, { b3: 1 }); run(250); res.push([n0() === s0, "KM1 ажиллаж байхад SB3 дарахад богино холбоо үүсэхгүй"]);
  run(80, { b1: 1 }); run(250); res.push([!on(0) && !on(1), "SB1 → бүх контактор суларч мотор зогсоно"]);
  s0 = n0(); run(80, { b3: 1 }); run(250); res.push([on(1) && !on(0) && S.dir === -1 && n0() === s0, "SB3 → KM2 барьж, хоёр фаз солигдон мотор эсрэг эргэнэ"]);
  run(80, { b1: 1 }); run(250); s0 = n0(); run(80, { b2: 1, b3: 1 }); run(250); res.push([n0() === s0 && !(on(0) && on(1)), "SB2, SB3-ийг зэрэг дарахад богино холбоогүй"]);
  run(80, { b1: 1 }); run(200); run(80, { b2: 1 }); run(200); S.kk = 1; run(250); const okk = !on(0) && !on(1); S.kk = 0; res.push([okk, "KK1 ажиллахад (95-96 нээгдэхэд) мотор зогсоно"]);
  res.push([!sh.length && !burn, sh.length ? `Илэрсэн: ${sh[0]}` : burn ? "Ороомог буруу хүчдэлд залгагдсан" : "Богино холбоо, ороомгийн буруу хүчдэл илрээгүй"]);
  return res;
}

M.drive = (X) => {
  const P = X.p, ust = { box: null }, PZ = DV_PZ;
  let S = dvNew(), wires = [], chk = null, uiKeys = {}, schKey = "", kpK = "", dol = null, warnP = 0;
  const g4 = gate(4), g10 = gate(10), g20 = gate(20), KON = X.col("#16a34a"), KOFF = X.col("#334155");
  /* ---- 3D: монтажны хавтан, аппаратууд ---- */
  X.tag(X.add(X.box(5.9, 4.9, 0.1, "#e7e9ec", { r: 0.8 }), -4.05, 0.85, PZ - 0.1), "Удирдлагын шүүгээний монтажны хавтан (IEC 60204-1)");
  inst(X, new T.BoxGeometry(1, 1, 1), X.mat("#a8b0ba", { m: 0.8, r: 0.3 }), [[-4.05, 5.0, PZ + 0.03, 5.6, 0.1, 0.06], [-4.05, 3.1, PZ + 0.03, 5.6, 0.1, 0.06], [-4.05, 1.75, PZ + 0.03, 5.6, 0.1, 0.06]]);
  X.tag(X.add(X.box(0.95, 1.0, 0.8, "#4b5563", { r: 0.5 }), -5.85, 4.5, PZ + 0.4), "QF1 — моторын автомат таслуур (MPCB) 2.5…4 А, соронзон салгагч 13·I_r");
  const qk = X.box(0.32, 0.12, 0.12, own(X, "#dc2626", { r: 0.4 })); X.add(qk, -5.85, 5.05, PZ + 0.84);
  X.tag(X.add(X.box(0.35, 1.0, 0.75, "#f3f4f6", { r: 0.5 }), -4.95, 4.5, PZ + 0.375), "F1 — удирдлагын хэлхээний автомат 1P C2 (L1–N, 230 В AC)");
  X.tag(X.add(X.box(0.5, 0.4, 0.5, "#38bdf8", { r: 0.5 }), -4.45, 4.5, PZ + 0.25), "N — тэгийн клемм (цайвар цэнхэр)");
  const kmInd = [-5.75, -4.45].map((xc, k) => {
    X.tag(X.add(X.box(1.1, 1.2, 0.8, "#d1d5db", { r: 0.55 }), xc, 2.5, PZ + 0.4), `KM${k + 1} — контактор AC-3 4 кВт, ороомог 230 В AC (татах 14 мс, суллах 16 мс)${k ? " — эсрэг эргэлт" : " — урагш"}`);
    X.add(X.box(0.62, 0.55, 0.65, "#9ca3af", { r: 0.55 }), xc + 0.15, 3.7, PZ + 0.325); X.label(`KM${k + 1}`, [xc, 4.45, PZ + 0.5]);
    const ind = X.box(0.3, 0.3, 0.1, own(X, "#334155", { r: 0.4 })); X.add(ind, xc + 0.12, 2.95, PZ + 0.84); return ind;
  });
  X.tag(X.add(X.box(1.0, 0.95, 0.85, "#cbd5e1", { r: 0.55 }), -5.75, 1.3, PZ + 0.425), "KK1 — дулааны реле (класс 10, I_r = 3.4 А), 95-96 NC; Test ба Reset товч");
  X.label("KK1", [-5.75, 1.1, PZ + 0.6]); X.label("QF1", [-5.85, 5.75, PZ + 0.5]);
  X.tag(inst(X, new T.BoxGeometry(1, 1, 1), X.mat("#9ca3af", { r: 0.5 }), Array.from({ length: 13 }, (_, i) => [i < 3 ? -4.7 + i * 0.25 : -3.7 + (i - 3) * 0.26, 1.3, PZ + 0.25, 0.22, 0.6, 0.5])), "X1 (U, V, W — мотор), X2 (SB1…SB3 товчлуурын станцын кабель) клеммүүд");
  X.label("X1", [-4.45, 1.1, PZ + 0.5]); X.label("X2", [-2.5, 1.1, PZ + 0.5]);
  const tKeys = Object.keys(DV_TP);
  const tim = inst(X, new T.CylinderGeometry(1, 1, 1, 10), X.mat("#d4af37", { m: 0.8, r: 0.3 }), tKeys.map((k) => { const p = DV_TP[k]; return [p[0], p[1], p[2] + 0.01, 0.045, 0.03, 0.045, Math.PI / 2, 0, 0]; }));
  X.tag(tim, "Клеммийн шураг — утсыг «Утас: эхлэл/төгсгөл» сонгоод «Утас холбох» товчоор холбоно");
  // үйлдвэрийн утас: тэжээл, F1, мотор ба товчлуурын станцын кабель
  const cab = (pts, r, c) => X.g.add(tubeM(pts, r, X.mat(c, { r: 0.5 }), 40));
  cab([[-5.85, 6.4, PZ + 0.3], [-5.85, 5.9, PZ + 0.35], [-5.85, 5.5, PZ + 0.4]], 0.07, "#374151"); cab([[-6.15, 5.45, PZ + 0.85], [-5.6, 5.7, PZ + 0.95], [-4.95, 5.45, PZ + 0.8]], 0.022, "#8b5a2b");
  cab([[-4.45, 1.0, PZ + 0.35], [-4.2, 0.3, PZ + 0.6], [0.6, 0.25, 0.2], [3.0, 0.3, 0.8], [3.4, 1.35, 0.8]], 0.06, "#111827");
  cab([[-2.5, 1.0, PZ + 0.35], [-2.3, 0.3, PZ + 0.7], [-1.0, 0.3, 1.2], [-0.6, 0.55, 1.45]], 0.05, "#6b7280");
  /* ---- товчлуурын станц ---- */
  const st = new T.Group(); X.add(st, -0.6, 0.2, 1.45); st.add(X.rbox(0.8, 1.6, 0.5, 0.06, "#facc15", { r: 0.5 }));
  const btn = {}; [["b2", 1.25, "#16a34a", "SB2 «Урагш» (NO 13-14, NC 21-22)"], ["b3", 0.85, "#111827", "SB3 «Буцаа» (NO 13-14, NC 21-22)"], ["b1", 0.42, "#dc2626", "SB1 «Зогсоох» (NC 11-12)"]].forEach(([k, y, c, nm]) => {
    const b = X.cyl(k === "b1" ? 0.2 : 0.13, k === "b1" ? 0.2 : 0.13, 0.12, own(X, c, { r: 0.35 })); b.rotation.x = Math.PI / 2; b.position.set(0, y, 0.3); st.add(b); btn[k] = b;
    X.tag(b, nm + " — дарж богино хугацаанд идэвхжүүлнэ", () => { S["t" + k] = 0.35; X.sync(); }); });
  X.label("Товчлуурын станц", [-0.6, 2.05, 1.45]);
  /* ---- давтамж хувиргагч, тоормосны резистор ---- */
  const vfd = new T.Group(); X.add(vfd, 0.9, 0, -2.1); vfd.add(X.rbox(1.3, 2.2, 0.9, 0.06, "#1f2937", { r: 0.5 }));
  const kp = X.screen(0.95, 0.55, { px: 384, bg: "#0b1a2a", fg: "#7dd3fc" }); kp.mesh.position.set(0, 1.7, 0.46); vfd.add(kp.mesh);
  const vLed = X.sphere(0.04, own(X, "#14532d", { e: "#22c55e", ei: 0 })); vLed.position.set(-0.45, 1.3, 0.46); vfd.add(vLed);
  const fLed = X.sphere(0.04, own(X, "#450a0a", { e: "#ef4444", ei: 0 })); fLed.position.set(-0.3, 1.3, 0.46); vfd.add(fLed);
  X.tag(vfd, "Давтамж хувиргагч 1.5 кВт, 3×400 В: диод гүүр → DC шин (470 мкФ) → IGBT инвертор; тоормосны чоппер (асах 760 В), F0002 хэт хүчдэл 820 В");
  const rbM = own(X, "#9ca3af", { m: 0.7, r: 0.35, e: "#ff5a1f", ei: 0 });
  const rb = new T.Group(); X.add(rb, 0.9, 2.9, -2.35); rb.add(X.box(1.3, 0.3, 0.32, rbM));
  inst(X, new T.BoxGeometry(1, 1, 1), rbM, Array.from({ length: 9 }, (_, i) => [-0.56 + i * 0.14, 0.15, 0, 0.03, 0.42, 0.42]), null, rb);
  X.tag(rb, "Тоормосны резистор (сэрвээтэй хөнгөн цагаан): улайх — шингээж буй чадал P = U_dc²/R");
  cab([[0.9, 0.3, -1.65], [1.4, 0.25, -0.6], [2.6, 0.25, 0.4], [3.3, 1.35, 0.75]], 0.05, "#1e3a8a"); cab([[0.6, 2.2, -2.2], [0.55, 2.6, -2.3], [0.5, 2.95, -2.3]], 0.025, "#111827");
  /* ---- мотор, муфт, ачаа ---- */
  const mot = new T.Group(); X.add(mot, 3.4, 0.2, 0.8);
  mot.add(at(cylX(X, 0.55, 1.6, "#1d4ed8", { m: 0.35, r: 0.45, seg: 32 }), 0.8, 0.72, 0));
  inst(X, new T.BoxGeometry(1, 1, 1), X.mat("#1e40af", { m: 0.35, r: 0.45 }), Array.from({ length: 14 }, (_, i) => { const a = i * TAU / 14; return [0, 0.72 + Math.cos(a) * 0.58, Math.sin(a) * 0.58, 1.4, 0.1, 0.03, a, 0, 0]; }), null, mot);
  mot.add(at(cylX(X, 0.5, 0.25, "#1e3a8a", { m: 0.3 }), -0.8, 0.72, 0)); const tb = X.box(0.45, 0.3, 0.45, "#1e3a8a"); tb.position.set(0, 1.27, 0); mot.add(tb);
  [-0.5, 0.5].forEach((x) => { const f = X.box(0.25, 0.2, 1.1, "#1e3a8a"); f.position.set(x, 0, 0); mot.add(f); });
  X.tag(mot, "Асинхрон мотор 1.5 кВт, 400 В Y, 3.4 А, 1440 эрг/мин, cos φ 0.80, IE3, J = 0.0045 кг·м²");
  const shaft = new T.Group(); X.add(shaft, 4.2, 0.92, 0.8);
  shaft.add(at(cylX(X, 0.07, 0.9, "#d1d5db", { m: 0.9, r: 0.2 }), 0.9, 0, 0)); shaft.add(at(cylX(X, 0.2, 0.3, "#6b7280", { m: 0.7 }), 0.6, 0, 0));
  const mk = X.box(0.31, 0.06, 0.06, "#facc15"); mk.position.set(0.45, 0.18, 0); shaft.add(mk);
  const fly = new T.Group(); shaft.add(fly); fly.add(at(cylX(X, 0.75, 0.12, "#64748b", { m: 0.8, r: 0.3, seg: 40 }), 0.78, 0, 0)); const fm = X.box(0.13, 0.5, 0.08, "#f59e0b"); fm.position.set(0.72, 0.2, 0); fly.add(fm);
  const fan = new T.Group(); shaft.add(fan); for (let i = 0; i < 6; i++) { const bl = X.box(0.04, 0.62, 0.2, "#94a3b8", { m: 0.5 }); bl.position.set(0.75, 0, 0); bl.rotation.x = i * TAU / 6; fan.add(bl); }
  const brk = new T.Group(); X.add(brk, 5.75, 0.2, 0.8); brk.add(at(cylX(X, 0.45, 0.6, "#475569", { m: 0.5 }), 0.3, 0.72, 0)); const arm = X.box(0.08, 0.08, 0.8, "#94a3b8"); arm.position.set(0, 0.72, 0.4); brk.add(arm);
  brk.add(at(X.box(0.2, 0.5, 0.2, "#0f766e"), 0, 0, 0.8)); X.tag(brk, "Нунтаг соронзон тоормос: тогтмол момент T_L, гар ба ачааны мэдрэгчээр момент хэмжинэ");
  const dirL = X.label("", [4.5, 2.1, 0.8]);
  /* ---- схемийн хуудас ---- */
  const sch = X.screen(3.6, 2.3, { px: 1024, bg: "#f8fafc" }); { const bd = X.box(3.8, 2.5, 0.08, "#475569", { r: 0.5 }); X.add(bd, 4.6, 2.35, -2.55); sch.mesh.position.set(4.6, 3.6, -2.5); X.g.add(sch.mesh); [3.0, 6.2].forEach((x) => X.add(X.cyl(0.05, 0.05, 2.4, "#64748b"), x, 0, -2.62)); }
  X.tag(sch.mesh, "Реверсийн схем (IEC 60617): ногоон — хүчдэлтэй ороомог, тасархай — өөрийн угсралтын утас шалгагдана");
  /* ---- утаснууд ---- */
  const WM = { p: X.mat("#1f2937", { r: 0.45 }), c: X.mat("#dc2626", { r: 0.45 }), n: X.mat("#38bdf8", { r: 0.45 }) };
  function wMesh(a, b, i) {
    const A = DV_TP[a], B = DV_TP[b], k = A[3] === "n" || B[3] === "n" ? "n" : A[3] === "p" && B[3] === "p" ? "p" : "c", dz = 0.22 + (i % 6) * 0.05;
    const m = tubeM([[A[0], A[1], A[2]], [A[0], A[1], A[2] + dz], [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - 0.12, Math.max(A[2], B[2]) + dz + 0.15], [B[0], B[1], B[2] + dz], [B[0], B[1], B[2]]], 0.022, WM[k], 28);
    X.g.add(m); return m;
  }
  function setWires(list) { wires.forEach((w) => kill(w.mesh)); wires = []; list.forEach(([a, b]) => addWire(a, b, true)); chk = null; renderUI(); }
  function addWire(a, b, quiet) {
    if (!DV_TP[a] || !DV_TP[b] || a === b) { if (!quiet) X.note("Ижил клеммийг өөртэй нь холбохгүй", true); return false; }
    if (wires.some((w) => (w.a === a && w.b === b) || (w.a === b && w.b === a))) { if (!quiet) X.note(`${a}–${b} утас аль хэдийн байна`, true); return false; }
    if (wires.length >= 48) { if (!quiet) X.note("Утасны тоо хэтэрлээ (48)", true); return false; }
    wires.push({ a, b, ia: DV_NI[a], ib: DV_NI[b], mesh: wMesh(a, b, wires.length) }); return true;
  }
  function delWire(i) { const w = wires[i]; if (!w) return; kill(w.mesh); wires.splice(i, 1); chk = null; renderUI(); X.sync(); }
  /* ---- DOM ---- */
  function renderUI() {
    uiMount(X, `<div style="display:grid;gap:8px"><div data-st style="display:flex;flex-wrap:wrap;gap:4px"></div><div data-vf style="font-size:12.5px"></div><b>Угсралтын утаснууд</b><div data-w style="display:flex;flex-wrap:wrap;gap:4px;max-height:190px;overflow:auto"></div><div data-chk style="font-size:12.5px;display:grid;gap:2px"></div></div>`,
      (box) => box.addEventListener("click", (e) => { const b = e.target.closest("[data-del]"); if (b) delWire(+b.dataset.del); }), ust);
    uiKeys = {}; liveUI();
  }
  function setHTML(q, html) { const el = ust.box && ust.box.querySelector(q); if (el && uiKeys[q] !== html) { uiKeys[q] = html; el.innerHTML = html; } }
  const lamp = (on, nm, col) => `<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:8px;background:#f1f5f9;font-size:12px"><span style="width:10px;height:10px;border-radius:50%;background:${on ? col : "#94a3b8"}"></span>${nm}</span>`;
  function liveUI() {
    if (!ust.box) return; const V = S.v, vf = P.src === "vfd";
    setHTML("[data-st]", vf ? lamp(V.on, "Инвертор", "#22c55e") + lamp(V.run, V.dir > 0 ? "DI1 урагш" : "DI2 буцаа", "#22c55e") + lamp(V.ch, "Чоппер", "#f59e0b") + lamp(V.lim, V.lim === 2 ? "Vdc_max" : "I_max", "#f59e0b") + lamp(!!V.fault, V.fault || "Алдаагүй", "#ef4444")
      : lamp(S.qf, "QF1", "#22c55e") + lamp(S.f1, "F1", "#22c55e") + lamp(S.c[0], "KM1", "#22c55e") + lamp(S.c[1], "KM2", "#22c55e") + lamp(S.kk, "KK1 ажилласан", "#ef4444") + lamp(S.burn[0] || S.burn[1], "Ороомог шатсан", "#ef4444"));
    setHTML("[data-vf]", vf ? `f = <b>${nf(V.f, 1)} Гц</b> · U = ${nf(V.U * Math.sqrt(3), 0)} В · I = ${nf(V.I, 2)} А · U_dc = <b>${nf(V.Udc, 0)} В</b> · P_тоорм = ${nf(V.Pb, 0)} Вт` : `Мотор: ${S.conn === 3 ? (S.dir > 0 ? "урагш" : "эсрэг") : S.conn === 2 ? "<b style='color:#b91c1c'>нэг фазаар (хоёр фаз)</b>" : "тэжээлгүй"} · n = ${nf(S.wm * 30 / Math.PI, 0)} эрг/мин · I = ${nf(S.Im, 2)} А · KK1 θ = ${nf(S.th / 1.44 * 100, 0)} %`);
    setHTML("[data-w]", wires.length ? wires.map((w, i) => `<button type="button" class="lab-mini" data-del="${i}" aria-label="${esc(w.a)}–${esc(w.b)} утсыг салгах" style="min-height:36px">${esc(w.a)}–${esc(w.b)} ✕</button>`).join("") : `<span class="lab-muted">Утас алга — «Утас: эхлэл / төгсгөл»-ийг сонгоод «Утас холбох».</span>`);
    setHTML("[data-chk]", chk ? chk.map(([ok, s]) => `<div>${ok ? "✅" : "❌"} ${esc(s)}</div>`).join("") : "");
  }
  /* ---- схем зурах ---- */
  function drawSch() {
    const key = `${S.c[0]}${S.c[1]}${S.b1}${S.b2}${S.b3}${S.kk}${S.qf}${S.f1}${S.m[0]}${S.m[1]}${P.src}`; if (key === schKey) return; schKey = key;
    sch.set((c, W, H) => {
      c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); txt(c, "Реверсийн схем: хүчний (зүүн) ба удирдлагын (баруун) хэлхээ", 20, 28, { f: F(24, 800) });
      const ln = (pts, on) => { c.strokeStyle = on ? "#16a34a" : "#0f172a"; c.lineWidth = on ? 4 : 2.5; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
      const contact = (x, y, nc, closed, lab) => { ln([[x, y - 26], [x, y - 12]]); ln([[x, y + 12], [x, y + 26]]); c.strokeStyle = closed ? "#16a34a" : "#0f172a"; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y + 12); c.lineTo(closed ? x + 2 : x + 14, y - 12); c.stroke(); if (nc) { c.beginPath(); c.moveTo(x - 2, y - 12); c.lineTo(x + 12, y - 12); c.stroke(); } txt(c, lab, x + 18, y, { f: F(16, 700), c: "#334155" }); };
      const coil = (x, y, on, lab) => { c.fillStyle = on ? "#bbf7d0" : "#fff"; c.strokeStyle = "#0f172a"; c.lineWidth = 2.5; c.fillRect(x - 22, y - 16, 44, 32); c.strokeRect(x - 22, y - 16, 44, 32); txt(c, lab, x + 30, y, { f: F(17, 800) }); };
      // хүчний хэлхээ
      const px = [70, 110, 150], top = 70; ["L1", "L2", "L3"].forEach((l, i) => txt(c, l, px[i], top - 12, { f: F(17, 800), a: "center", c: ["#8b5a2b", "#111827", "#6b7280"][i] }));
      px.forEach((x) => ln([[x, top], [x, 110]], S.qf)); c.strokeRect(55, 110, 110, 40); txt(c, "QF1", 110, 130, { f: F(17, 800), a: "center" });
      px.forEach((x, i) => { const y = 168 + i * 12; ln([[x, 150], [x, 204]], S.qf); ln([[x, y], [x + 150, y], [x + 150, 204]]); c.fillStyle = "#0f172a"; c.beginPath(); c.arc(x, y, 4, 0, TAU); c.fill(); });
      px.forEach((x) => contact(x, 230, false, S.m[0], "")); txt(c, "KM1", 30, 230, { f: F(17, 800) });
      [0, 1, 2].forEach((i) => contact(px[i] + 150, 230, false, S.m[1], "")); txt(c, "KM2", 330, 230, { f: F(17, 800) });
      px.forEach((x, i) => { ln([[x, 256], [x, 300]]); ln([[px[2 - i] + 150, 256], [px[2 - i] + 150, 280], [x, 290]]); }); txt(c, "L1 ↔ L3", 250, 300, { f: F(16, 700), c: "#b91c1c" });
      px.forEach((x) => ln([[x, 300], [x, 330]])); c.strokeRect(55, 330, 110, 40); txt(c, "KK1", 110, 350, { f: F(17, 800), a: "center" });
      px.forEach((x) => ln([[x, 370], [x, 420]])); c.beginPath(); c.arc(110, 455, 38, 0, TAU); c.stroke(); txt(c, "M 3~", 110, 455, { f: F(18, 800), a: "center" });
      // удирдлагын хэлхээ
      const yL = 70, yN = H - 40; ln([[440, yL], [940, yL]], S.f1); ln([[440, yN], [940, yN]]); txt(c, "L1 (F1)", 440, yL - 14, { f: F(16, 800), c: "#b91c1c" }); txt(c, "N", 440, yN + 18, { f: F(16, 800), c: "#0284c7" });
      ln([[520, yL], [520, 100]]); contact(520, 126, true, !S.kk, "KK1 95-96"); contact(520, 196, true, !S.b1, "SB1"); ln([[520, 222], [520, 240], [760, 240], [760, 262]]); ln([[520, 240], [520, 262]]);
      [[520, S.b2, S.a[0] >= 0.85, "SB2", "KM1", S.a[1] < 0.05, "KM2", S.c[0]], [760, S.b3, S.a[1] >= 0.85, "SB3", "KM2", S.a[0] < 0.05, "KM1", S.c[1]]].forEach(([x, bp, hold, sb, kh, nc, kn, en]) => {
        contact(x, 288, false, bp, sb); ln([[x, 262], [x + 90, 262], [x + 90, 262]]); contact(x + 90, 288, false, hold, kh + " 13-14"); ln([[x + 90, 314], [x + 90, 330], [x, 330]]);
        ln([[x, 314], [x, 340]]); contact(x, 366, true, nc, kn + " 21-22"); ln([[x, 392], [x, 420]]); coil(x, 436, en, kh); ln([[x, 452], [x, yN]]); });
      if (P.src === "vfd") { c.fillStyle = "rgba(248,250,252,0.82)"; c.fillRect(0, 40, W, H - 40); txt(c, "Давтамж хувиргагчийн горим: контакторын хэлхээ тэжээлгүй (QF1 салгасан)", W / 2, H / 2, { f: F(26, 800), a: "center", c: "#1e3a8a" }); }
    });
  }
  function keypad() {
    const V = S.v, s = V.fault ? [V.fault, "Reset дарна"] : [`${V.on ? (V.f >= 0 ? "▶" : "◀") : "■"} ${nf(V.f, 1)} Гц`, `${nf(V.I, 2)} А  ${nf(V.Udc, 0)} В`];
    const k = s.join("|"); if (k !== kpK) { kpK = k; kp.set(s); }
  }
  /* ---- механик ба давтамж хувиргагч ---- */
  function mech(h, T) { const ld = DV_LD[P.ld] || DV_LD.conv, J = DV.Jm + ld.J, tl = +P.tl || 0, w = S.wm, TL = ld.q ? tl * (w / 157) ** 2 * Math.sign(w) : tl * Math.tanh(w / 2); S.wm += (T - TL - 0.002 * w) / J * h; S.Tl = TL; S.Tm = T; S.ang += S.wm * h; if (S.ang > 1e4) S.ang -= TAU * 1500; else if (S.ang < -1e4) S.ang += TAU * 1500; }
  function fault(code, msg) { const V = S.v; if (V.fault) return; V.fault = code; V.on = 0; V.run = 0; V.f = 0; V.ch = 0; X.note(`${code}: ${msg}`, true); X.row(["VFD", "Алдаа", code, nf(S.t, 2), +nf(V.Imax, 2), +nf(V.UdcMax, 0), +nf(V.Eb, 0), msg]); V.rec = null; }
  function vfdStep(h) {
    const V = S.v, fT = V.run ? V.dir * (+P.ff || 50) : 0, af = Math.abs(V.f), up = (Math.sign(fT) === Math.sign(V.f) || af < 1e-6) && Math.abs(fT) > af;
    let rate = 50 / Math.max(0.2, up ? +P.tacc || 2 : +P.tdec || 2); V.lim = 0;
    if (up && V.I > 1.5 * DV.In) { rate = 0; V.lim = 1; } else if (!up && P.vdc && V.Udc > 745) { rate = 0; V.lim = 2; }
    if (V.on) V.f += clamp(fT - V.f, -rate * h, rate * h);
    if (V.on && !V.run && Math.abs(V.f) < 0.3) { V.on = 0; V.f = 0; if (V.rec && V.rec.k === "dec") { const r = V.rec, tset = (+P.tdec || 2) * r.f0 / 50; X.row(["VFD", "Сааруулалт", `${nf(r.f0, 0)} → 0 Гц`, +nf(S.t - r.t0, 2), +nf(V.Imax, 2), +nf(V.UdcMax, 0), +nf(V.Eb - r.Eb0, 0), S.t - r.t0 > tset * 1.3 ? `Vdc_max налууг ${nf(S.t - r.t0, 1)} с хүртэл сунгав (тохируулсан ${nf(tset, 1)} с)` : `тохируулсан ${nf(tset, 1)} с`]); X.step(4); V.rec = null; } }
    const a = Math.min(Math.abs(V.f), 50) / 50, U = !V.on ? 0 : P.vf === "quad" ? DV.Vn * (0.02 + 0.98 * a * a) : P.vf === "boost" ? DV.Vn * (0.05 + 0.95 * a) : DV.Vn * a;
    let T = 0, I = 0, Pm = 0; if (V.on) { const m = dvMotor(V.f, U, S.wm); T = m.T; I = m.I; Pm = m.P; }
    V.I = I; V.U = U; S.Im = I;
    const R = P.rb === "none" ? 0 : +P.rb || 0; if (R) { if (!V.ch && V.Udc > DV.Uon) V.ch = 1; else if (V.ch && V.Udc < DV.Uoff) V.ch = 0; } else V.ch = 0;
    const Ich = V.ch ? V.Udc / R : 0, Ir = Math.max(0, (DV.U0 - V.Udc) / DV.Rsrc), Pdc = Pm >= 0 ? Pm / 0.97 : Pm * 0.97;
    V.Udc = Math.max(50, V.Udc + h / DV.C * (Ir - (Pdc + 25) / V.Udc - Ich)); V.Pb = Ich * V.Udc; V.Eb += V.Pb * h;
    if (V.on || V.ch) { V.UdcMax = Math.max(V.UdcMax, V.Udc); V.Imax = Math.max(V.Imax, I); }
    if (V.on && V.Udc > DV.Uov) fault("F0002", "DC шинийн хэт хүчдэл (U_dc > 820 В): сааруулах налуу хэт богино — тоормосны резистор эсвэл Vdc_max хэрэгтэй");
    else if (V.ch && R < DV.Rmin) fault("F0022", `Тоормосны чопперын хэт гүйдэл: R = ${R} Ω < R_min = ${DV.Rmin} Ω (I = U_dc/R = ${nf(V.Udc / R, 1)} А)`);
    if (V.on && I > 2.5 * DV.In) { V.oc += h; if (V.oc > 0.05) fault("F0001", `Хэт гүйдэл (I > ${nf(2.5 * DV.In, 1)} А): хурдатгалын налуу хэт богино эсвэл ачаа хэт их`); } else V.oc = 0;
    if (V.rec && V.rec.k === "acc" && V.run && Math.abs(V.f - fT) < 0.05) { const r = V.rec, tset = (+P.tacc || 2) * Math.abs(fT - r.f0) / 50; X.row(["VFD", "Хурдатгал", `${nf(r.f0, 0)} → ${nf(fT, 0)} Гц`, +nf(S.t - r.t0, 2), +nf(V.Imax, 2), +nf(V.UdcMax, 0), "—", S.t - r.t0 > tset * 1.3 ? `I_max хязгаарлагч налууг сунгав (тохируулсан ${nf(tset, 1)} с)` : `n = ${nf(S.wm * 30 / Math.PI, 0)} эрг/мин, гулсалт ${nf((1 - S.wm * DV.p / (TAU * (fT || 1))) * 100, 1)} %`]); X.step(3); V.rec = null; }
    mech(h, T);
  }
  function dolStep(h) {
    S.b1 = P.src === "dol" && (S.hb1 || S.tb1 > 0) ? 1 : 0; S.b2 = S.hb2 || S.tb2 > 0 ? 1 : 0; S.b3 = S.hb3 || S.tb3 > 0 ? 1 : 0;
    dvElec(S, h, wires); let T = 0, I = 0;
    if (S.dir) { const m = dvMotor(50 * S.dir, 230, S.wm); T = m.T; I = m.I; }
    else if (S.conn === 2) { const sg = S.wm >= 0 ? 1 : -1, m = dvMotor(50 * sg, 230, S.wm); T = Math.abs(S.wm) > 15 ? 0.45 * m.T : 0; I = 0.87 * m.I; }
    S.Im = I; if (S.sees) S.th += h * ((I / DV.In) ** 2 - S.th) / 90; else S.th += h * -S.th / 90;
    if (S.th >= 1.44 && !S.kk) { S.kk = 1; S.ev = "KK1 дулааны реле ажиллав (95-96 нээгдэв) — хэт ачаалал / нэг фазаар ажилласан"; }
    mech(h, T);
    // асаалт ба эсрэг залгалтыг бүртгэх
    if (S.dir && (!dol || dol.dir !== S.dir)) { dol = { dir: S.dir, t0: S.t, Imax: 0, plug: S.wm * S.dir < -20, done: false }; }
    if (!S.dir && S.conn !== 2) dol = null;
    if (dol && !dol.done) { dol.Imax = Math.max(dol.Imax, I); if (S.wm * dol.dir >= 0.9 * 150) { dol.done = true; X.row(["DOL", dol.plug ? "Эсрэг залгалт" : "Шууд асаалт", dol.dir > 0 ? "урагш" : "эсрэг", +nf(S.t - dol.t0, 3), +nf(dol.Imax, 1), "—", "—", `I_max/I_n = ${nf(dol.Imax / DV.In, 1)}${dol.plug ? " — хурдтай үед эсрэг залгах нь тоормослох момент, их гүйдэл өгнө" : ""}`]); X.step(1); if (dol.dir < 0) X.step(2); } }
  }
  /* ---- дүрслэл ---- */
  function draw() {
    const V = S.v, vf = P.src === "vfd";
    kmInd.forEach((m, k) => { m.position.z = PZ + 0.84 - S.a[k] * 0.07; m.material.color.copy(S.c[k] ? KON : KOFF); });
    qk.rotation.z = !vf && S.qf ? 0 : Math.PI / 2;
    for (const k of ["b1", "b2", "b3"]) btn[k].position.z = 0.3 - (S[k] ? 0.06 : 0);
    shaft.rotation.x = S.ang % TAU; const ld = P.ld || "conv"; fly.visible = ld === "fly"; fan.visible = ld === "fan"; brk.visible = ld !== "fan";
    vLed.material.emissiveIntensity = V.on ? 2 : 0; fLed.material.emissiveIntensity = V.fault ? (S.t * 3 % 1 < 0.5 ? 2.2 : 0.3) : 0;
    rbM.emissiveIntensity = clamp(V.Pb / 2500, 0, 1.6);
    const rpm = S.wm * 30 / Math.PI, dl = Math.abs(rpm) < 5 ? "n ≈ 0" : `${rpm > 0 ? "⟳ урагш" : "⟲ эсрэг"} ${nf(Math.abs(rpm), 0)} эрг/мин`; if (dirL._s !== dl) { dirL._s = dl; dirL.set(dl); }
  }
  function cmd(k, down) {
    const vf = P.src === "vfd", V = S.v;
    if (!vf) { const key = { fwd: "hb2", rev: "hb3", stop: "hb1" }[k]; S[key] = down ? 1 : 0; if (down) X.step(0); return; }
    if (!down) return;
    if (V.fault) { X.note(`${V.fault} алдаатай — эхлээд «Сэргээх (Reset)»`, true); return; }
    if (k === "stop") { if (V.on) { V.run = 0; V.rec = { k: "dec", t0: S.t, f0: Math.abs(V.f), Eb0: V.Eb }; V.UdcMax = V.Udc; V.Imax = 0; } return; }
    const d = k === "fwd" ? 1 : -1; V.dir = d; V.run = 1; V.on = 1; V.rec = { k: "acc", t0: S.t, f0: V.f }; V.Imax = 0; V.UdcMax = V.Udc; X.step(3);
  }
  const I = {
    title: "Цахилгаан хөтлөгчийн удирдлага: реверсийн контакторын схем (түгжээ, богино холбоо) ба давтамж хувиргагчийн параметр",
    goal: "<b>1. Контакторын схем:</b> урагшийн DOL схемийг <b>реверс</b> болгон угсарна — KM2-ийн хүчний хэлхээнд хоёр фазыг солих, удирдлагын хэлхээнд <b>өөрийгөө барих</b> ба <b>цахилгаан түгжээ</b> (туслах NC контакт)-г холбож, <b>логик шалгагч</b>аар (богино холбоо, дуганы давхцал, KK1) баталгаажуулна. <b>2. Давтамж хувиргагч:</b> V/f шинж, налуу (P1120/P1121), тогтмол хурд, тоормосны резистор ба Vdc_max-ыг тохируулж хурд, гүйдэл, <b>DC шинийн хүчдэл</b>-ийг хэмжинэ; нисдэг дугуйг богино налуугаар зогсооход U_dc өсөж F0002 гарахыг тайлбарлана.",
    kit: ["Монтажны хавтан: QF1 MPCB, F1 1P C2, KM1/KM2 AC-3 контактор (туслах 13-14, 21-22), KK1 дулааны реле, X1/X2 клемм", "Товчлуурын станц: SB1 (NC), SB2, SB3 (NO + NC)", "Давтамж хувиргагч 1.5 кВт 3×400 В, тоормосны резистор 150/75/33 Ω", "Асинхрон мотор 1.5 кВт 1440 эрг/мин, нунтаг тоормос, нисдэг дугуй, сэнс", "Утас: хүч — хар, AC удирдлага — улаан, N — цайвар цэнхэр (IEC 60204-1)"],
    theory: "<p><b>Реверс:</b> гурван фазын хоёрыг (L1 ↔ L3) солиход эргэх соронзон орны чиглэл өөрчлөгдөнө. KM1 ба KM2 зэрэг хаагдвал шугам хоорондын богино холбоо болно. <b>Цахилгаан түгжээ</b> — эсрэг контакторын туслах NC (21-22)-г ороомогтойгоо цуваа; товчлуурын NC түгжээ дангаараа хангалтгүй: контакторын суллах хугацаа (≈ 16 мс) ба дуга (≈ 8 мс) нөгөөгийн татах хугацаанаас (≈ 14 мс) урт тул дуга дамжиж богино холбоо үүсэх эрсдэлтэй — туслах контакт (+ механик түгжээ) заавал. Өөрийгөө барих контакт 13-14 нь SB2-той зэрэгцээ.</p>" +
      "<p><b>Мотор:</b> T-орлуулах схем; M = 3·|E|²·Re(Y_r)·p/ω_e, s = (ω_e − p·ω)/ω_e. Шууд асаалтад I ≈ 5–6·I_n; хурдтай үед эсрэг залгахад (s ≈ 2) их гүйдэл, тоормослох момент. Дулааны реле (класс 10): θ' = ((I/I_r)² − θ)/τ.</p>" +
      "<p><b>Давтамж хувиргагч:</b> 6 импульсийн гүүр → <b>U_dc ≈ 1.35·U_L ≈ 540 В</b> (сул үед √2·U_L ≈ 566 В). V/f: шугаман (тогтмол момент), boost — бага давтамжид R_s-ийн уналтыг нөхнө, квадрат — сэнс, насос. Налуу: df/dt = 50 Гц / t_налуу. Сааруулахад мотор генератор болж энерги DC шин рүү буцна: C·U·dU/dt = −P_рег; диод гүүр буцааж өгөхгүй тул U_dc өснө → чоппер ≥ 760 В-д резисторыг залгана (P = U²/R, R ≥ R_min), эсвэл Vdc_max налууг сунгана, эсвэл 820 В-д F0002. Нисдэг дугуйн энерги ½·J·ω² (J = 0.26 кг·м², 1500 эрг/мин → ≈ 3.2 кЖ) нь конденсаторын ½·C·(820² − 566²) ≈ 83 Ж-ээс хэд дахин их.</p>",
    safety: "Угсралт, утас солихыг зөвхөн QF1-ийг салгаж LOTO түгжээ зүүн, хүчдэлгүйг шалгасны дараа хийнэ. Давтамж хувиргагчийн DC шин тэжээл тасалсны дараа ч ≥ 5 мин хүчдэлтэй (конденсатор) — цэнэггүй болсныг хэмжиж шалгана. Тоормосны резистор 200 °C хүртэл халдаг; эргэлдэх гол, муфт, нисдэг дугуйг хашлагагүй ажиллуулахгүй. Хэт ачааллын релег тохиргооноос дээш тохируулж «туршихгүй».",
    steps: ["Урагшийн схемийг SB2-оор асааж, өөрийгөө барих ба SB1-ээр зогсоохыг шалгана", "Шууд асаалтын гүйдэл (I_max/I_n) ба хурдны өсөлтийг бүртгэнэ", "Реверсийн хүчний (L1 ↔ L3) ба удирдлагын (түгжээ) хэлхээг угсарч эсрэг эргэлтийг шалгана", "Логик шалгагчаар бүх шалгуурыг (богино холбоогүй) давуулна", "Давтамж хувиргагчаар хурдатгал/сааруулалтын налуу, V/f, тоормосны резисторын нөлөөг хэмжинэ", "Нисдэг дугуйг резисторгүй/резистортой/Vdc_max-тай зогсоож U_dc, F0002-ийг харьцуулна"],
    params: [
      { k: "src", n: "Хөтлөгч", opts: [["dol", "Контакторын реверс схем (шууд залгалт)"], ["vfd", "Давтамж хувиргагч (VFD)"]], v: "dol" },
      { k: "pre", n: "Схемийн бэлдэц (ачаалахад утаснууд солигдоно)", opts: [["fwd", "Урагшийн схем — реверс болгож угсрах"], ["ref", "Жишиг: туслах контактын түгжээтэй"], ["nolock", "Алдаатай: түгжээгүй"], ["btn", "Алдаатай: зөвхөн товчлуурын түгжээ"], ["phase", "Алдаатай: KM2-д фаз солиогүй"], ["empty", "Хоосон (зөвхөн үйлдвэрийн утас)"]], v: "fwd" },
      { k: "wa", n: "Утас: эхлэл", opts: Object.keys(DV_TP).map((k) => [k, k]), v: "QF1:2" },
      { k: "wb", n: "Утас: төгсгөл", opts: Object.keys(DV_TP).map((k) => [k, k]), v: "KM2:5" },
      { k: "ld", n: "Ачаа", opts: Object.entries(DV_LD).map(([k, l]) => [k, `${l.n} (J = ${l.J} кг·м²)`]), v: "conv" },
      { k: "tl", n: "Ачааны момент T_L", u: "Н·м", min: 0, max: 14, step: 0.5, v: 5 },
      { k: "ff", n: "Тогтмол давтамж (DI3/DI4 → P1001…P1004)", opts: [[10, "FF1 = 10 Гц"], [25, "FF2 = 25 Гц"], [40, "FF3 = 40 Гц"], [50, "FF4 = 50 Гц"], [60, "60 Гц (соронзон орон сулрах бүс)"]], v: 50 },
      { k: "tacc", n: "P1120 хурдатгалын налуу (0 → 50 Гц)", u: "с", min: 0.2, max: 10, step: 0.1, v: 2 },
      { k: "tdec", n: "P1121 сааруулах налуу (50 → 0 Гц)", u: "с", min: 0.2, max: 10, step: 0.1, v: 2 },
      { k: "vf", n: "P1300 V/f шинж", opts: [["lin", "Шугаман"], ["boost", "Шугаман + boost 5 % (P1310)"], ["quad", "Квадрат (сэнс, насос)"]], v: "lin" },
      { k: "rb", n: "Тоормосны резистор", opts: [["none", "Холбоогүй"], [150, "150 Ω / 200 Вт"], [75, "75 Ω / 400 Вт"], [33, "33 Ω (R_min = 50 Ω-оос бага)"]], v: "none" },
      { k: "vdc", n: "P1240 Vdc_max хянагч", bool: true, v: false },
    ],
    actions: [{ k: "fwd", n: "Урагш (SB2 / DI1)", icon: "play", pri: true, hold: true }, { k: "rev", n: "Буцаа (SB3 / DI2)", icon: "play", hold: true }, { k: "stop", n: "Зогсоох (SB1 / OFF1)", icon: "stop", hold: true },
      { k: "add", n: "Утас холбох", icon: "plus" }, { k: "undo", n: "Сүүлийн утсыг салгах", icon: "minus" }, { k: "check", n: "Схем шалгах", icon: "check" },
      { k: "kk", n: "KK1 Test товч", icon: "zap" }, { k: "rst", n: "Сэргээх (QF1, F1, KK1 / Reset)", icon: "reset" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t, с", y: "n/10, эрг/мин · I×10, А · U_dc/10, В", type: "line", series: [{ n: "n ÷ 10, эрг/мин", c: "#2563eb" }, { n: "I × 10, А", c: "#e11d48" }, { n: "U_dc ÷ 10, В", c: "#f59e0b" }] },
    cols: ["Хөтлөгч", "Үйлдэл", "Даалгавар", "t, с", "I_max, А", "U_dc max, В", "E_тоорм, Ж", "Дүгнэлт"],
    view: { pos: [-0.8, 6.4, 11.8], target: [-1.2, 2.3, -0.9] },
    reset() { S = dvNew(); dol = null; setWires(DV_PRE[P.pre] || DV_PRE.fwd); X.plotClear(); X.result(null); schKey = ""; drawSch(); keypad(); draw(); },
    onParam(k) {
      if (k === "pre") { setWires(DV_PRE[P.pre] || []); S.qf = 1; S.f1 = 1; X.note("Бэлдэц ачааллаа: утаснууд солигдов — «Схем шалгах»-аар шалгана"); X.sync(); }
      else if (k === "src") { S.v.run = 0; S.v.on = 0; S.v.f = 0; S.hb1 = S.hb2 = S.hb3 = 0; schKey = ""; X.note(P.src === "vfd" ? "Мотор давтамж хувиргагчаас тэжээгдэнэ: DI1 урагш, DI2 буцаа, OFF1 — налуугаар зогсох" : "Мотор контакторын схемээс тэжээгдэнэ (QF1)"); }
      else if (k === "rb" && P.rb !== "none" && +P.rb < DV.Rmin) X.note(`R = ${P.rb} Ω < R_min = ${DV.Rmin} Ω — чопперын транзистор хэт гүйдэлд орно`, true);
      drawSch(); liveUI();
    },
    onAction(k, down) {
      if (k === "fwd" || k === "rev" || k === "stop") { cmd(k, !!down); return; }
      if (down === false) return;
      if (k === "add") { if (addWire(P.wa, P.wb)) { chk = null; renderUI(); X.note(`Утас холбогдлоо: ${P.wa} — ${P.wb}`); X.sync(); } }
      else if (k === "undo") { if (wires.length) delWire(wires.length - 1); else X.note("Салгах утас алга", true); }
      else if (k === "check") { chk = dvCheck(wires); const ok = chk.filter((q) => q[0]).length; liveUI(); X.row(["Схем", "Логик шалгалт", `${wires.length} утас`, "—", "—", "—", "—", `${ok}/${chk.length} шалгуур`]);
        X.result(`<b>Логик шалгалт: ${ok}/${chk.length}</b>. ${ok === chk.length ? "Схем зөв: өөрийгөө барих, цахилгаан түгжээ, фазын солилт, дулааны хамгаалалт бүгд ажиллана." : esc(chk.filter((q) => !q[0]).map((q) => q[1]).join("; "))}`); if (ok === chk.length) { X.step(2); X.step(3); } }
      else if (k === "kk") { if (P.src === "vfd") { X.note("KK1 нь контакторын схемд хамаарна", true); return; } S.kk = 1; S.ev = "KK1 Test товч: 95-96 нээгдэв"; }
      else if (k === "rst") { S.qf = 1; S.f1 = 1; if (S.burn[0] || S.burn[1]) { S.burn = [0, 0]; X.note("Шатсан ороомгийг солив"); } if (S.kk && S.th < 1.0) S.kk = 0; else if (S.kk) X.note(`KK1 хөрөөгүй (θ = ${nf(S.th / 1.44 * 100, 0)} %) — хэсэг хүлээнэ`, true);
        if (S.v.fault) { if (S.v.Udc < 760) { S.v.fault = null; S.v.oc = 0; } else X.note("U_dc буураагүй — хүлээнэ", true); } liveUI(); }
      else if (k === "rec") { const V = S.v; X.row(P.src === "vfd" ? ["VFD", "Заалт", `${nf(V.f, 1)} Гц, ${P.vf}`, +nf(S.t, 2), +nf(V.I, 2), +nf(V.Udc, 0), +nf(V.Eb, 0), `n = ${nf(S.wm * 30 / Math.PI, 0)} эрг/мин, T = ${nf(S.Tm, 2)} Н·м`] : ["DOL", "Заалт", S.dir > 0 ? "урагш" : S.dir < 0 ? "эсрэг" : "зогссон", +nf(S.t, 2), +nf(S.Im, 2), "—", "—", `n = ${nf(S.wm * 30 / Math.PI, 0)} эрг/мин, T = ${nf(S.Tm, 2)} Н·м`]); }
    },
    tick(dt) {
      dt = Math.min(0.05, dt); const h = 2.5e-4, n = Math.ceil(dt / h), vf = P.src === "vfd";
      for (const k of ["tb1", "tb2", "tb3"]) if (S[k] > 0) S[k] -= dt;
      for (let i = 0; i < n; i++) {
        if (vf) { S.t += h; S.dir = 0; vfdStep(h); }
        else { dolStep(h); const V = S.v; V.Udc += h / DV.C * (Math.max(0, (DV.U0 - V.Udc) / DV.Rsrc) - 25 / V.Udc); }
        if (S.ev) { const e = S.ev; S.ev = null; X.note(e, true); X.row(["DOL", "Хамгаалалт", "—", +nf(S.t, 2), +nf(S.Im, 1), "—", "—", e]); }
      }
      draw();
      if (g20(dt)) { X.plot(0, +S.t.toFixed(2), +(S.wm * 3 / Math.PI).toFixed(1)); X.plot(1, +S.t.toFixed(2), +(S.Im * 10).toFixed(1)); if (vf) X.plot(2, +S.t.toFixed(2), +(S.v.Udc / 10).toFixed(1)); }
      if (g10(dt)) keypad();
      if (g4(dt)) { drawSch(); liveUI(); if (vf && S.v.lim === 2 && !warnP) { warnP = 1; X.note("Vdc_max хянагч: U_dc 745 В-оос дээш тул сааруулах налууг түр зогсоов"); } }
    },
    read() {
      const V = S.v, r = [["Хурд n", nf(S.wm * 30 / Math.PI, 0), "эрг/мин"], ["Моторын гүйдэл I", nf(S.Im, 2), "А"], ["Цахилгаан момент T", nf(S.Tm, 2), "Н·м"], ["Ачааны момент T_L", nf(S.Tl, 2), "Н·м"]];
      if (P.src === "vfd") r.push(["Гаралтын давтамж f", nf(V.f, 2), "Гц"], ["Гаралтын хүчдэл U_L", nf(V.U * Math.sqrt(3), 0), "В"], ["DC шин U_dc", nf(V.Udc, 0), "В"], ["Тоормосны чадал / энерги", `${nf(V.Pb, 0)} Вт / ${nf(V.Eb, 0)} Ж`], ["Төлөв", V.fault || (V.on ? (V.lim ? (V.lim === 2 ? "Vdc_max хязгаарлаж байна" : "I_max хязгаарлаж байна") : "ажиллаж байна") : "бэлэн")]);
      else r.push(["QF1 / F1", `${S.qf ? "залгаатай" : "салсан"} / ${S.f1 ? "бүтэн" : "тасарсан"}`], ["KM1 / KM2", `${S.c[0] ? "татсан" : "сул"} / ${S.c[1] ? "татсан" : "сул"}`], ["Моторын фаз", S.conn === 3 ? (S.dir > 0 ? "L1-L2-L3 (урагш)" : "солигдсон (эсрэг)") : S.conn === 2 ? "хоёр фаз — нэг фазын горим" : "тэжээлгүй"], ["KK1 дулааны төлөв", nf(S.th / 1.44 * 100, 0), "%"], ["Утас", String(wires.length)]);
      return r;
    },
    busy: () => Math.abs(S.wm) > 1 || S.v.on,
    snap: () => ({ w: wires.map((w) => [w.a, w.b]), qf: S.qf, f1: S.f1, kk: S.kk, th: S.th, chk }),
    load(s) {
      if (!s || !Array.isArray(s.w)) return; S = dvNew(); setWires(s.w.filter((q) => Array.isArray(q) && DV_TP[q[0]] && DV_TP[q[1]]).slice(0, 48));
      S.qf = s.qf ? 1 : 0; S.f1 = s.f1 ? 1 : 0; S.kk = s.kk ? 1 : 0; S.th = clamp(fin(+s.th), 0, 3); chk = Array.isArray(s.chk) ? s.chk.slice(0, 10).map((q) => [!!q[0], String(q[1]).slice(0, 200)]) : null; schKey = ""; drawSch(); liveUI();
    },
    dispose() { wires.forEach((w) => kill(w.mesh)); wires = []; },
  };
  return I;
};

/* ======================= epneu — шахсан агаар: ресивер, алдагдлын аудит, ISO 8573-1, ISO 6358, вакуум шүүрэгч ======================= */
// V — ресивер 270 л + сүлжээ 60 л (м³); FAD — бодит гаргалт (Нл/мин, ISO 1217); Pl/Pu — ачаалалтай/сул чадал (кВт); tar — тариф ₮/кВт·ц, hr — ц/жил (сургалтын утга)
// машин: nCyl ширхэг Ø50/20×200 цилиндр, cpm мөчлөг/мин
const EP = { V: 0.33, FAD: 600, Pl: 4.0, Pu: 1.2, tar: 230, hr: 6000, Ta: 20, RH: 0.6, Tac: 30, nCyl: 4, cpm: 15 };
// алдагдлын цэг: [нэр, x, y, z, тохируулагчийн (FRL) дараа эсэх, цацах чиглэл]
const EP_LK = [["Ресиверийн гаралтын фланц", -6.03, 2.4, -2.2, 0, [1, 0.2, 0.3]], ["Хатаагчийн конденсат зайлуулагч", -3.4, 0.3, -1.82, 0, [0, -0.5, 1]],
  ["Магистралын урсгалтай холбоос", -0.6, 3.25, -2.52, 0, [0, 0.5, 1]], ["Бөмбөлөг хавхлагын шток", 1.2, 3.33, -2.6, 0, [0, 1, 0.4]],
  ["Хурдан холбогч (QD)", 2.3, 2.1, -2.52, 0, [0.4, 0, 1]], ["FRL шүүлтүүрийн аяганы жийрэг", 2.7, 1.14, -1.92, 1, [-0.3, -0.2, 1]],
  ["Цилиндрийн штокийн чигжээс", 2.45, 0.9, 1.12, 1, [1, 0.2, 0.5]], ["PU хоолойн хагарал (8×5.5)", 3.1, 0.35, -0.9, 1, [0.5, 0.4, 1]]];
const EP_DRY = { none: { n: "Хатаагчгүй (зөвхөн дараах хөргөгч)", pdp: null, dp: 0, kw: 0, purge: 0 }, ref: { n: "Хөргөлтийн хатаагч (PDP +3 °C)", pdp: 3, dp: 0.2, kw: 0.35, purge: 0 }, des: { n: "Адсорбцийн, халаалтгүй (PDP −40 °C, үлээлгэ 15 %)", pdp: -40, dp: 0.15, kw: 0.05, purge: 0.15 } };
const EP_FIL = { none: { n: "Шүүлтүүргүй", cls: ["–", 4], dp: 0 }, gp: { n: "Ерөнхий 1 мкм, тос ≤ 0.1 мг/м³", cls: [2, 2], dp: 0.1 }, he: { n: "Өндөр үр ашигтай 0.01 мкм, тос ≤ 0.01 мг/м³", cls: [1, 1], dp: 0.15 }, ac: { n: "0.01 мкм + идэвхтэй нүүрс (≤ 0.003 мг/м³)", cls: [1, 1], dp: 0.22 } };
// ачаа: m — кг, mu — шүүрэгч/гадаргуугийн үрэлт, G — нэг Ø40 шүүрэгчийн алдагдал (Нл/мин/бар), d — хэмжээ (дм)
const EP_LOAD = {
  st: { n: "Ган хуудас 400×300×2 мм, хуурай (μ ≈ 0.5)", m: 1.88, mu: 0.5, G: 0.3, d: [4, 0.04, 3], c: "#9aa1a9" }, sto: { n: "Ган хуудас, тостой (μ ≈ 0.1)", m: 1.88, mu: 0.1, G: 0.3, d: [4, 0.04, 3], c: "#7b8a7a" },
  gl: { n: "Шил 400×300×6 мм (μ ≈ 0.5)", m: 1.8, mu: 0.5, G: 0.1, d: [4, 0.06, 3], c: "#bfe3ea" }, box: { n: "Гофр картон хайрцаг 3 кг (сүвэрхэг)", m: 3.0, mu: 0.5, G: 25, d: [3, 2, 2], c: "#c8a26b" },
  ply: { n: "Фанер 18 мм 400×300 (μ ≈ 0.45)", m: 1.3, mu: 0.45, G: 2.5, d: [4, 0.18, 3], c: "#d9b77e" }, hv: { n: "Ган хавтан 400×300×10 мм, 9.4 кг", m: 9.4, mu: 0.5, G: 0.3, d: [4, 0.1, 3], c: "#6b7280" } };
const EP_CUP = { "1x40": { n: "1 × Ø40 хавтгай", k: 1, D: 40, eta: 0.9, V: 4 }, "2x40": { n: "2 × Ø40 хавтгай", k: 2, D: 40, eta: 0.9, V: 4 }, "4x40": { n: "4 × Ø40 хавтгай", k: 4, D: 40, eta: 0.9, V: 4 },
  "4x60": { n: "4 × Ø60 хавтгай", k: 4, D: 60, eta: 0.9, V: 12 }, "4x40b": { n: "4 × Ø40 хөөрөг (1.5 атираа)", k: 4, D: 40, eta: 0.75, V: 10, bel: 1 } };
// ISO 6358: Q (Нл/мин, ANR) = 60·C·p₁·{1, r ≤ b; √(1 − ((r − b)/(1 − b))²)} — C, дм³/(с·бар); p — абсолют, бар
const qISO = (C, p1, p2, b) => { if (!(p1 > p2) || C <= 0) return 0; const r = p2 / p1; return 60 * C * p1 * (r <= b ? 1 : Math.sqrt(Math.max(0, 1 - ((r - b) / (1 - b)) ** 2))); };
const esat = (T) => 6.112 * Math.exp(T >= 0 ? 17.62 * T / (243.12 + T) : 22.46 * T / (272.62 + T)); // ханасан уурын даралт, гПа (Магнус, ус/мөс)
const rhoV = (T) => 216.7 * esat(T) / (T + 273.15); // ханасан уурын нягт, г/м³
const epCost = (q) => q / 1000 * (EP.Pl / (EP.FAD / 1000)) * EP.hr * EP.tar; // Нл/мин → ₮/жил
const epMachQ = (pr) => EP.nCyl * EP.cpm * (Math.PI / 4 * (50 * 50 * 200 + (50 * 50 - 20 * 20) * 200 + 2 * 5.5 * 5.5 * 3000)) * 1e-6 * (pr + PATM) / PATM; // Нл/мин
const epEjQ = (pe) => pe > 0.2 ? qISO(0.125, pe + PATM, PATM, 0.5) : 0; // эжекторын хошуу Ø1.0 мм
const epEjMax = (pe) => 0.85 * clamp(1 - ((pe - 4.5) / (pe > 4.5 ? 4.5 : 3)) ** 2, 0, 1); // хамгийн их вакуум, бар
const epEjQs = (pe) => 26 * clamp(pe / 4.5, 0, 1.3) ** 0.8; // хаалттай үеийн сорох урсгал, Нл/мин
// хурдатгал-тогтмол хурд-удаашрал хөдөлгөөн: D — м, A — м/с², V — м/с
const traj = (D, A, V) => { const ta = Math.min(V / A, Math.sqrt(D / A)), vm = A * ta, tc = Math.max(0, (D - A * ta * ta) / vm), T2 = 2 * ta + tc;
  return { T: T2, s: (t) => t <= 0 ? 0 : t <= ta ? 0.5 * A * t * t : t <= ta + tc ? 0.5 * A * ta * ta + vm * (t - ta) : t < T2 ? D - 0.5 * A * (T2 - t) ** 2 : D, a: (t) => t < 0 ? 0 : t < ta ? A : t <= ta + tc ? 0 : t < T2 ? -A : 0 }; };

M.epneu = (X) => {
  const P = X.p, ust = { box: null }, NP = isLow() ? 700 : 1800, XV = 5.9, ZV = 0.9, TY = 0.9;
  let seed = newSeed(), S = null, iso = [], fit = null, vac = null, vc = null, lu = null, dec = null, uiKeys = {}, det = [], pOn = 7, pOff = 8;
  const g4 = gate(4), g10 = gate(10), gP = gate(4), IS = { p1: PATM, p2: PATM, Q: 0, C: 0, b: 0.5 };
  /* ---- 3D: компрессор, ресивер, хатаагч, шүүлтүүр, магистраль ---- */
  const rec = X.lathe([[0.001, 0], [0.45, 0.02], [0.55, 0.2], [0.56, 0.5], [0.56, 2.6], [0.5, 2.85], [0.3, 3.0], [0.001, 3.05]], "#b91c1c", { m: 0.45, r: 0.4 }); X.add(rec, -6.6, 0.15, -2.2);
  X.tag(rec, "Ресивер 270 л (+ сүлжээ 60 л): даралтын хэлбэлзлийг сааруулж, компрессорын ачаалал/сул шилжилтийн тоог бууруулна");
  X.add(X.cyl(0.5, 0.5, 0.15, "#334155", { m: 0.5 }), -6.6, 0, -2.2);
  const cmp = new T.Group(); X.add(cmp, -4.95, 0.1, -2.25); cmp.add(X.rbox(1.5, 1.7, 1.1, 0.06, "#1e3a5f", { r: 0.5 }));
  cmp.add(at(X.box(1.0, 0.7, 0.04, "#0f172a"), 0, 0.8, 0.55));
  const cLed = X.sphere(0.05, own(X, "#14532d", { e: "#22c55e", ei: 0 })); cLed.position.set(0.55, 1.5, 0.57); cmp.add(cLed);
  X.tag(cmp, "Шнекэн компрессор 4 кВт, FAD 600 Нл/мин (ISO 1217), ачаалал/сул удирдлага; ногоон LED — ачаалалтай");
  const dryG = { ref: new T.Group(), des: new T.Group() }; X.add(dryG.ref, -3.4, 0.1, -2.25); X.add(dryG.des, -3.4, 0.1, -2.25);
  dryG.ref.add(X.rbox(1.0, 1.3, 0.8, 0.05, "#e2e8f0", { r: 0.5 })); [-0.22, 0.22].forEach((x) => dryG.des.add(at(X.cyl(0.18, 0.18, 1.9, "#64748b", { m: 0.5 }), x, 0, 0)));
  X.tag(dryG.ref.children[0], "Хөргөлтийн хатаагч: даралтын шүүдэр цэг (PDP) +3 °C"); X.tag(dryG.des.children[0], "Адсорбцийн хатаагч (2 багана, халаалтгүй): PDP −40 °C, үлээлгийн агаар ≈ 15 % FAD");
  [-2.55, -2.15].forEach((x) => { X.add(X.cyl(0.12, 0.12, 0.25, "#94a3b8", { m: 0.6 }), x, 1.15, -2.3); X.add(X.cyl(0.1, 0.07, 0.55, X.glass()), x, 0.6, -2.3); });
  X.tag(X.add(X.box(0.7, 0.12, 0.2, "#94a3b8", { m: 0.6 }), -2.35, 1.4, -2.3), "Шүүлтүүрийн шугам: ерөнхий / коалесцент / идэвхтэй нүүрс (ISO 8573-1-ийн тоосонцор ба тосны анги)");
  const pipeM = X.mat("#64748b", { m: 0.7, r: 0.3 }), pipes = [
    [[-5.65, 1.3, -2.25], [-5.85, 1.3, -2.25], [-6.04, 1.25, -2.2]], [[-6.6, 3.15, -2.2], [-6.6, 3.45, -2.25], [-5.2, 3.0, -2.6], [-3.9, 1.6, -2.4], [-3.4, 1.42, -2.25]],
    [[-2.9, 1.3, -2.25], [-2.67, 1.27, -2.3]], [[-2.03, 1.27, -2.3], [-1.9, 1.6, -2.5], [-1.9, 3.0, -2.6], [-1.7, 3.25, -2.6]], [[-1.7, 3.25, -2.6], [8.0, 3.25, -2.6]],
    [[-1.5, 3.25, -2.6], [-1.5, 2.2, -2.6], [-1.4, 1.3, -1.5], [-1.2, 1.1, -1.3]], [[2.3, 3.25, -2.6], [2.3, 2.0, -2.6], [2.32, 1.5, -2.4], [2.5, 1.33, -2.05]],
    [[8.0, 3.25, -2.6], [8.2, 3.4, -1.5], [8.2, 3.6, ZV - 0.5]]];
  const pm = pipes.map((q) => { const m = tubeM(q, 0.05, pipeM, q.length > 2 ? 28 : 6); X.g.add(m); return m; });
  X.tag(pm[4], "Магистраль DN25 (налуу 1–2 %, салаа дээрээс авна)");
  // алдагдлын цэгийн холбох хэрэгсэл: фланц, урсгалтай холбоос, бөмбөлөг хавхлага, хурдан холбогч
  X.add(cylX(X, 0.1, 0.1, "#7f1d1d", { m: 0.6 }), -5.94, 2.4, -2.2); X.add(cylX(X, 0.075, 0.14, "#94a3b8", { m: 0.8 }), -0.53, 3.25, -2.6);
  X.add(X.box(0.2, 0.2, 0.18, "#b45309", { m: 0.6 }), 1.2, 3.15, -2.6); X.add(X.box(0.3, 0.03, 0.05, "#dc2626"), 1.3, 3.36, -2.6); X.add(X.cyl(0.07, 0.07, 0.12, "#cbd5e1", { m: 0.8 }), 2.3, 2.04, -2.6);
  const gR = gauge(X, { r: 0.28, max: 10, step: 2, unit: "бар", red: 9 }); X.add(gR.g, -6.0, 2.85, -1.75); X.tag(gR.g, "Ресиверийн манометр p (бар, g)");
  /* ---- алдагдлын цэгүүд ба агаарын бөөмс ---- */
  X.tag(inst(X, new T.SphereGeometry(1, 10, 8), X.mat("#fbbf24", { r: 0.4 }), EP_LK.map((q) => [q[1], q[2], q[3], 0.06, 0.06, 0.06])), "Шалгах цэг (шар) — жагсаалтаас сонгож хэт авианы илрүүлэгчээр хэмжинэ");
  const pg = new T.BufferGeometry(), pp = new Float32Array(NP * 3), pvl = new Float32Array(NP * 3), plf = new Float32Array(NP); pp.fill(-50);
  pg.setAttribute("position", new T.BufferAttribute(pp, 3));
  const pts = new T.Points(pg, new T.PointsMaterial({ color: X.col("#38bdf8"), size: 0.06, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false })); pts.frustumCulled = false; X.g.add(pts);
  const emAcc = new Float32Array(10), em = EP_LK.map((q) => { const d = new T.Vector3(...q[5]).normalize(); return [q[1], q[2], q[3], d.x, d.y, d.z]; }); let pIdx = 0;
  em.push([0, 0, 0, 1, 0.2, 0], [0, 0, 0, 0, -1, 0]); // 8 — эжекторын яндан, 9 — салгах үлээлгэ (байрлалыг draw() шинэчилнэ)
  /* ---- хэт авианы алдагдал илрүүлэгч ---- */
  const det3 = new T.Group(); X.g.add(det3); det3.add(X.rbox(0.36, 0.22, 0.7, 0.04, "#f97316", { r: 0.5 }));
  const horn = X.cyl(0.04, 0.12, 0.3, "#111827"); horn.rotation.x = Math.PI / 2; horn.position.set(0, 0.11, 0.35); det3.add(horn);
  const dS = X.screen(0.3, 0.16, { px: 192, bg: "#111827", fg: "#fde047" }); dS.mesh.rotation.x = -Math.PI / 2; dS.mesh.position.set(0, 0.225, -0.12); det3.add(dS.mesh);
  X.tag(det3.children[0], "Хэт авианы алдагдал илрүүлэгч (40 кГц), дБмкВ");
  /* ---- ISO 6358 стенд ---- */
  const bench = new T.Group(); X.add(bench, 0.3, 0, -1.3); bench.add(X.box(3.4, 0.9, 1.0, "#cbd5e1", { r: 0.6 })); bench.add(at(X.box(3.4, 0.06, 1.0, "#e2e8f0", { r: 0.5 }), 0, 0.9, 0));
  bench.add(tubeM([[-1.5, 1.1, 0], [1.5, 1.1, 0]], 0.04, X.mat("#94a3b8", { m: 0.7 }), 6));
  bench.add(at(X.box(0.26, 0.26, 0.22, "#475569", { m: 0.5 }), -1.3, 0.97, 0)); // нарийн тохируулагч
  const gp1 = gauge(X, { r: 0.24, max: 10, step: 2 }), gp2 = gauge(X, { r: 0.24, max: 10, step: 2 }); gp1.g.position.set(-0.9, 1.55, 0.05); gp2.g.position.set(0.5, 1.55, 0.05); bench.add(gp1.g, gp2.g);
  [-0.9, 0.5].forEach((x) => bench.add(at(X.cyl(0.025, 0.025, 0.22, "#94a3b8", { m: 0.7 }), x, 1.1, 0)));
  bench.add(at(X.cyl(0.12, 0.12, 0.26, "#334155", { m: 0.5 }), -0.2, 1.0, 0));
  const knob = X.cyl(0.1, 0.1, 0.1, own(X, "#2563eb", { r: 0.4 })); knob.position.set(-0.2, 1.26, 0); bench.add(knob); knob.add(at(X.box(0.03, 0.04, 0.09, "#ffffff"), 0, 0.1, 0.05));
  bench.add(at(X.box(0.22, 0.22, 0.22, "#64748b", { m: 0.5 }), 1.05, 0.99, 0));
  const lev = X.box(0.4, 0.04, 0.06, own(X, "#dc2626", { r: 0.4 })); lev.position.set(1.05, 1.22, 0); bench.add(lev);
  const fmS = X.screen(0.7, 0.3, { px: 256, bg: "#06202a", fg: "#67e8f9" }); fmS.mesh.position.set(1.0, 0.55, 0.51); bench.add(fmS.mesh);
  X.tag(bench.children[0], "ISO 6358 стенд: нарийн тохируулагч (p₁ = 6 бар), туршигдах дроссель (цэнхэр бариул), доод талын хавхлага (улаан), дулааны массын урсгал хэмжигч (ANR)");
  /* ---- машин: FRL + давхар үйлдэлт цилиндр ---- */
  const frl = new T.Group(); X.add(frl, 3.0, 1.2, -2.05); frl.add(X.box(1.0, 0.26, 0.3, "#cbd5e1", { m: 0.5 }));
  [-0.3, 0.3].forEach((x) => frl.add(at(X.cyl(0.1, 0.07, 0.5, X.glass()), x, -0.52, 0)));
  const gF = gauge(X, { r: 0.17, max: 10, step: 2 }); gF.g.position.set(0, 0.36, 0.1); frl.add(gF.g); X.tag(frl.children[0], "FRL: шүүлтүүр-тусгаарлагч, даралт тохируулагч (p₂), тосологч");
  const fmB = X.box(0.42, 0.36, 0.26, "#1f2937"); X.add(fmB, 2.3, 2.35, -2.6); X.tag(fmB, "Машины салааны урсгал хэмжигч (Нл/мин)");
  const mS = X.screen(0.36, 0.2, { px: 192, bg: "#06202a", fg: "#67e8f9" }); mS.mesh.position.set(2.3, 2.53, -2.465); X.g.add(mS.mesh);
  const cylG = new T.Group(); X.add(cylG, 0.2, 0.75, 0.9); cylG.add(at(cylX(X, 0.3, 2.2, "#cbd5e1", { m: 0.7, r: 0.3 }), 2.2, 0, 0));
  const rod = cylX(X, 0.1, 2.0, "#e5e7eb", { m: 0.9, r: 0.2 }); cylG.add(rod); [0.15, 2.05].forEach((x) => cylG.add(at(X.box(0.2, 0.75, 0.7, "#475569"), x, -0.75, 0)));
  X.tag(cylG.children[0], `Давхар үйлдэлт цилиндр Ø50/20 × 200 мм (машинд ${EP.nCyl} ширхэг, ${EP.cpm} мөчлөг/мин); хавхлагаас 3 м PU 8×5.5 хоолой (үхмэл эзэлхүүн)`);
  X.g.add(tubeM([[3.5, 1.33, -2.05], [3.65, 1.0, -1.9], [3.1, 0.35, -0.9], [2.4, 0.4, 0.2], [2.15, 0.75, 0.6]], 0.03, X.mat("#2563eb", { r: 0.5 }), 32));
  /* ---- вакуум шүүрэгчийн станц ---- */
  X.add(X.box(4.2, TY, 3.0, "#94a3b8", { r: 0.6 }), XV, 0, ZV); X.tag(X.add(X.box(3.8, 0.02, 2.7, "#1f2937", { r: 0.95 }), XV, TY - 0.015, ZV), "Резин дэвсгэр (ачааны тавиур)");
  [-2.3, 2.3].forEach((dx) => X.add(X.box(0.2, 3.6, 0.2, "#475569", { m: 0.5 }), XV + dx, TY, ZV - 0.4)); X.add(X.box(4.8, 0.2, 0.25, "#475569", { m: 0.5 }), XV, TY + 3.2, ZV - 0.4);
  const car = X.box(0.45, 0.4, 0.6, "#334155", { m: 0.5 }); X.add(car, XV, TY + 3.1, ZV - 0.2);
  const gr = new T.Group(); X.add(gr, XV, TY + 2.4, ZV); gr.add(at(X.box(0.12, 2.6, 0.12, "#64748b", { m: 0.6 }), 0, 0.37, 0));
  const ej = X.box(0.5, 0.25, 0.3, "#0ea5e9", { r: 0.4 }); ej.position.set(0.8, 0.42, -0.2); gr.add(ej);
  const sil = X.cyl(0.07, 0.07, 0.25, "#111827"); sil.rotation.z = -Math.PI / 2; sil.position.set(1.05, 0.54, -0.2); gr.add(sil);
  X.tag(ej, "Вентури эжектор (хошуу Ø1.0 мм), шалгах хавхлага, вакуум реле (агаар хэмнэх функц)");
  const cg = new T.Group(); cg.position.y = 0.25; gr.add(cg); cg.add(X.box(2.4, 0.12, 0.2, "#334155", { m: 0.5 })); cg.add(X.box(0.2, 0.12, 2.0, "#334155", { m: 0.5 }));
  const cupG = new T.LatheGeometry([[0.001, 0.25], [0.06, 0.25], [0.06, 0.12], [0.1, 0.1], [0.2, 0.02], [0.21, 0]].map((q) => new T.Vector2(q[0], q[1])), 24);
  const belG = new T.LatheGeometry([[0.001, 0.32], [0.06, 0.32], [0.07, 0.25], [0.15, 0.21], [0.09, 0.16], [0.16, 0.11], [0.1, 0.06], [0.21, 0]].map((q) => new T.Vector2(q[0], q[1])), 24);
  const cupM = X.mat("#1f2937", { r: 0.8 }), cups = [0, 1, 2, 3].map(() => { const m = new T.Mesh(cupG, cupM); m.castShadow = true; cg.add(m); return m; });
  cups.forEach((m) => X.tag(m, "Вакуум шүүрэгч (NBR): хавтгай ба хөөрөг; хүч F = Δp·A·η"));
  const ldM = own(X, "#9aa1a9", { m: 0.6, r: 0.4 }), ld = new T.Mesh(new T.BoxGeometry(1, 1, 1), ldM); ld.castShadow = true; X.g.add(ld); X.tag(ld, "Өргөх ачаа");
  const gV = gauge(X, { r: 0.26, min: -1, max: 0, step: 0.2, unit: "бар" }); X.add(gV.g, XV + 2.3, TY + 2.2, ZV - 0.25); X.tag(gV.g, "Вакуумметр: −Δp = p − p_атм (бар)");
  const vacL = X.label("", [XV, TY + 4.0, ZV - 0.4]);
  /* ---- загвар: компрессор, ресивер, алдагдал ---- */
  function setBand() { const b = String(P.band || "7-8").split("-").map(Number); pOn = fin(b[0], 7); pOff = fin(b[1], 8); }
  function leaks(sd) {
    // 3…5 алдагдал; нийт ≈ 100…240 Нл/мин (FAD-ийн 17…40 %) — үйлдвэрт түгээмэл түвшин
    const r = rng(sd), Dm = [0.5, 0.6, 0.8, 1.0, 1.2, 1.5]; let d = null;
    for (let tr = 0; tr < 200; tr++) {
      d = EP_LK.map(() => 0); const n = 3 + Math.floor(r() * 3); let k = 0, tot = 0;
      while (k < n) { const i = Math.floor(r() * d.length); if (d[i]) continue; d[i] = Dm[Math.floor(r() ** 1.4 * Dm.length)]; k++; }
      for (let i = 0; i < d.length; i++) tot += d[i] * d[i] * (EP_LK[i][4] ? 45 : 64);
      if (tot >= 100 && tot <= 240) break;
    }
    return { d, bg: EP_LK.map(() => 8 + 6 * r()), nz: EP_LK.map(() => r.g()) };
  }
  function newSys() {
    const L0 = leaks(seed); setBand();
    S = { p: (pOn + pOff) / 2, load: 1, comp: 1, t: 0, E: 0, d: L0.d, d0: L0.d.slice(), bg: L0.bg, nz: L0.nz, q: new Float64Array(EP_LK.length), qLeak: 0, qOut: 0, qMach: 0, qPurge: 0, qIso: 0, qAvg: 300, pl: 7, pr: 5, Pk: 0, mach: 0, mph: 0 };
    det = EP_LK.map(() => null); lu = null; dec = null; airStep(0);
  }
  function isoState() {
    const p1 = Math.max(PATM, Math.min(6.0, S.pl - 0.3) + PATM), n = +P.thr || 3, C = 0.95 * (1 - Math.exp(-n / 1.7)), b = clamp(0.48 - 0.035 * n, 0.2, 0.5), Cd = 2.4 * (clamp(+P.dn, 0, 100) / 100) ** 1.5;
    IS.p1 = p1; IS.C = C; IS.b = b;
    if (p1 <= PATM + 0.05 || Cd <= 0) { IS.p2 = p1; IS.Q = 0; return IS; }
    let lo = PATM, hi = p1; for (let i = 0; i < 48; i++) { const m = (lo + hi) / 2; if (qISO(C, p1, m, b) > qISO(Cd, m, PATM, 0.5)) lo = m; else hi = m; }
    IS.p2 = (lo + hi) / 2; IS.Q = qISO(C, p1, IS.p2, b); return IS;
  }
  function airStep(h) {
    const dry = EP_DRY[P.dry] || EP_DRY.ref, fil = EP_FIL[P.filt] || EP_FIL.gp;
    if (S.comp) { if (S.load && S.p >= pOff) { S.load = 0; luEdge(0); X.step(0); } else if (!S.load && S.p <= pOn) { S.load = 1; luEdge(1); } } else S.load = 0;
    const fr = clamp(S.qOut / EP.FAD, 0, 2); S.pl = Math.max(0, S.p - (dry.dp + fil.dp) * fr * fr); S.pr = Math.max(0, Math.min(+P.preg || 5, S.pl - 0.3));
    let ql = 0; for (let i = 0; i < EP_LK.length; i++) { S.q[i] = S.d[i] ? qISO(0.125 * S.d[i] * S.d[i], (EP_LK[i][4] ? S.pr : S.pl) + PATM, PATM, 0.5) : 0; ql += S.q[i]; }
    S.qLeak = ql; S.qMach = S.mach ? epMachQ(S.pr) : 0; S.qPurge = S.comp ? dry.purge * EP.FAD : 0;
    S.qOut = ql + S.qMach + S.qPurge + S.qIso + (vac && vac.ej ? epEjQ(S.pr) : 0);
    S.p = Math.max(0, S.p + PATM / EP.V * ((S.load ? EP.FAD : 0) - S.qOut) / 60000 * h);
    S.Pk = S.load ? EP.Pl * (1 + 0.07 * (S.p - 7)) : S.comp ? EP.Pu : 0; S.E += (S.Pk + (S.comp ? dry.kw : 0)) * h / 3600; S.t += h;
    S.qAvg += (S.qOut - S.qAvg) * Math.min(1, h / 120);
    if (dec && (S.p <= dec.p0 - 1 || S.t - dec.t0 >= 600)) finishDecay();
  }
  // ачаалал/сул арга: алдагдал = T_ач/(T_ач + T_сул)·FAD (3 бүтэн мөчлөгийн дундаж)
  function luEdge(s) {
    if (!lu) return; lu.e.push([S.t, s]); if (lu.e.length < 7) return;
    let tl = 0, tu = 0, nl = 0, nu = 0; for (let i = 1; i < lu.e.length; i++) { const d = lu.e[i][0] - lu.e[i - 1][0]; if (lu.e[i - 1][1] === 1) { tl += d; nl++; } else { tu += d; nu++; } }
    const Tl = tl / nl, Tu = tu / nu, pct = Tl / (Tl + Tu) * 100, q = EP.FAD * pct / 100, tr = S.qLeak + S.qPurge; lu = null;
    X.row(["Аудит", "Ачаалал/сул арга", `T_ач ${nf(Tl, 0)} с, T_сул ${nf(Tu, 0)} с`, `${nf(q, 0)} Нл/мин (${nf(pct, 1)} %)`, `бодит ${nf(tr, 0)} Нл/мин`, `${nf((q / Math.max(tr, 1) - 1) * 100, 1)} %`, `${nf(epCost(q) / 1e6, 2)} сая ₮/жил`, pct > 20 ? "алдагдал их (> 20 %)" : pct > 10 ? "дунд (10–20 %)" : "сайн (< 10 %)"]);
    X.result(`<b>Ачаалал/сул аргаар:</b> алдагдал = T_ач/(T_ач + T_сул)·FAD = <b>${nf(pct, 1)} %</b> → <b>${nf(q, 0)} Нл/мин</b> (${nf(q / 1000 * 60, 1)} м³/ц). Хувийн чадал ${nf(EP.Pl / (EP.FAD / 1000), 2)} кВт/(м³/мин) → жилд <b>${nf(q / 1000 * EP.Pl / (EP.FAD / 1000) * EP.hr / 1000, 1)} МВт·ц ≈ ${nf(epCost(q) / 1e6, 2)} сая ₮</b> (${EP.hr} ц, ${EP.tar} ₮/кВт·ц — сургалтын утга).${S.qPurge ? " Адсорбцийн хатаагчийн үлээлгэ мөн «алдагдал» шиг тоологдоно." : ""} Тест үйлдвэрлэл зогссон үед л зөв (бусад хэрэглэгчийг хаана).`);
    X.step(2);
  }
  function finishDecay() {
    const dt = S.t - dec.t0, dp = dec.p0 - S.p, q = EP.V * dp / PATM * 1000 / (dt / 60), tr = (dec.q0 + S.qLeak) / 2; S.comp = 1; dec = null;
    X.row(["Аудит", "Даралт буурах арга", `Δp ${nf(dp, 2)} бар / ${nf(dt, 0)} с`, `${nf(q, 0)} Нл/мин`, `бодит (дундаж) ${nf(tr, 0)} Нл/мин`, `${nf((q / Math.max(tr, 1) - 1) * 100, 1)} %`, `${nf(epCost(q) / 1e6, 2)} сая ₮/жил`, "Q = V·Δp/(p_атм·t)"]);
    X.result(`<b>Даралт буурах арга:</b> Q = V·Δp/(p_атм·t) = ${EP.V} м³·${nf(dp, 2)} бар/(${PATM} бар·${nf(dt, 0)} с) = <b>${nf(q, 0)} Нл/мин</b>. Даралт буурах тусам алдагдал багасдаг (бөглөрсөн урсгал Q ∝ p₁) тул энэ арга тестийн хүрээний дундаж утгыг өгнө. Ресивер ба шугамын эзэлхүүнийг (V) зөв мэдэх шаардлагатай.`); X.step(2);
  }
  // хэт авианы илрүүлэгч: дБмкВ ≈ 20·lg(Q/0.05) + цуурай; алдагдалгүй бол арын шуугиан
  function placeDet(i) { const p = EP_LK[i]; det3.position.set(p[1] + 0.35, p[2] + 0.25, p[3] + 0.55); det3.lookAt(p[1], p[2], p[3]); }
  function probe(i, log) {
    const q = S.q[i], dB = q > 0.1 ? 20 * Math.log10(q / 0.05) + 1.5 * S.nz[i] : S.bg[i], p = EP_LK[i]; det[i] = dB; placeDet(i);
    dS.set([`${nf(dB, 0)} дБ`, `цэг ${i + 1}`]);
    if (log) { X.row(["Илрүүлэлт", `${i + 1}. ${p[0]}`, `${p[4] ? "p₂" : "p шугам"} ${nf(p[4] ? S.pr : S.pl, 1)} бар`, `${nf(dB, 0)} дБмкВ`, q > 0.1 ? `≈ ${nf(q, 0)} Нл/мин` : "—", "—", q > 0.1 ? `${nf(epCost(q) / 1e3, 0)} мян ₮/жил` : "—", dB > 30 ? "алдагдалтай" : "хэвийн (арын шуугиан)"]); X.step(1); }
    liveUI();
  }
  // ISO 8573-1:2010 анги ба конденсат (Магнус): ус — PDP-ээр, тоосонцор/тос — шүүлтүүрээр
  function quality() {
    const dry = EP_DRY[P.dry] || EP_DRY.ref, fil = EP_FIL[P.filt] || EP_FIL.gp, pa = S.p + PATM, Tamb = fin(+P.tamb, 15), pdp = dry.pdp ?? EP.Tac;
    const win = EP.RH * rhoV(EP.Ta), wac = rhoV(EP.Tac) * PATM / pa, wdr = Math.min(wac, rhoV(pdp) * PATM / pa), m3d = S.qAvg / 1000 * 1440;
    const wc = pdp <= -70 ? 1 : pdp <= -40 ? 2 : pdp <= -20 ? 3 : pdp <= 3 ? 4 : pdp <= 7 ? 5 : pdp <= 10 ? 6 : "X";
    const pipe = Tamb < pdp ? Math.max(0, wdr - rhoV(Tamb) * PATM / pa) * m3d / 1000 : 0;
    return { pdp, cls: `[${fil.cls[0]}:${wc}:${fil.cls[1]}]`, cAc: Math.max(0, win - wac) * m3d / 1000, cDr: Math.max(0, wac - wdr) * m3d / 1000, pipe, freeze: pipe > 0 && Tamb < 0, Tamb };
  }
  /* ---- вакуум шүүрэгч ---- */
  function vacCfg() {
    const L0 = EP_LOAD[P.load] || EP_LOAD.st, Cp = EP_CUP[P.cup] || EP_CUP["2x40"], lc = P.lc || "I", a = clamp(+P.acc || 3, 0.5, 15), A = Math.PI / 4 * (Cp.D / 1000) ** 2, S0 = lc === "I" ? 1.5 : 2;
    // физик шаардлага (S-гүй): I — m(g + a), II — m(g + a_z + a_x/μ), III — (m/μ)(g + a)
    const need = lc === "I" ? (an) => L0.m * (GW + an) : lc === "II" ? (an, ah) => L0.m * (GW + an + Math.abs(ah) / L0.mu) : (an) => L0.m / L0.mu * (GW + an);
    const Freq = (lc === "I" ? L0.m * (GW + a) : lc === "II" ? L0.m * (GW + a / L0.mu) : L0.m / L0.mu * (GW + a)) * S0;
    const vert = lc === "III", d = L0.d, flat = d[1] < 1, n = Cp.k;
    return { L: L0, Cp, lc, a, A, S0, need, Freq, G: L0.G * n * (Cp.D / 40) ** 2 * (Cp.bel ? 1.4 : 1), V: (n * Cp.V + 50) * 1e-6, cupH: Cp.bel ? 0.32 : 0.25, vert,
      sx: vert && flat ? d[1] : d[0], sy: vert && flat ? d[0] : d[1], sz: d[2], gx0: vert ? XV - (Cp.bel ? 0.32 : 0.25) - (flat ? d[1] : d[0]) / 2 : XV, lift: traj(0.2, a, 0.6), mv: traj(0.15, a, 0.6),
      offs: [0, 1, 2, 3].map((i) => n === 1 ? [0, 0] : n === 2 ? [i ? 0.7 : -0.7, 0] : [i % 2 ? 0.8 : -0.8, i < 2 ? -0.6 : 0.6]) };
  }
  function applyVac() {
    vc = vacCfg(); ld.scale.set(vc.sx, vc.sy, vc.sz); ldM.color.setStyle(vc.L.c);
    cups.forEach((m, i) => { m.visible = i < vc.Cp.k; m.geometry = vc.Cp.bel ? belG : cupG; });
  }
  function vacNew() { vac = { ph: 0, t: 0, dp: 0, dpS: 0, ej: 0, y: 1, x: 0, held: 0, drop: 0, fy: 0, vy: 0, yd: NaN, xd: 0, zd: 0, air: 0, te: -1, Fmin: Infinity, an: 0, ah: 0, sw: 0, F: 0, res: null, vt: 0 }; }
  function nextPh(n) {
    const v = vac; v.ph = n; v.t = 0;
    if (n === 2) { v.held = 1; v.ej = 1; v.te = -1; v.air = 0; v.Fmin = Infinity; v.sw = 0; }
    if (n === 7) v.ej = 0;
  }
  // мөчлөг: 1 доош → 2 сорох → 3 өргөх → 4 хэвтээ шилжилт (II) → 5 барих → 6 буулгах → 7 салгах үлээлгэ → 8 дээш
  function vacStep(h) {
    const v = vac, c = vc, pe = S.pr, dpm = epEjMax(pe), Qs0 = epEjQs(pe);
    v.t += h; v.an = 0; v.ah = 0;
    switch (v.ph) {
      case 1: v.y = Math.max(0, 1 - v.t / 0.6); if (v.t >= 0.6) nextPh(2); break;
      case 2: if (v.te < 0 && v.dp >= 0.9 * v.dpS) v.te = v.t;
        if ((v.te >= 0 && v.t > v.te + 0.15) || v.t > 3) { if (v.dp < 0.1) { v.res = "Вакуум үүсэхгүй (Δp < 0.1 бар) — сүвэрхэг ачаа эсвэл тэжээлийн даралт бага"; v.held = 0; nextPh(7); } else nextPh(3); } break;
      case 3: v.y = c.lift.s(v.t) / 0.2; v.an = c.lift.a(v.t); if (v.t >= c.lift.T) nextPh(c.lc === "II" ? 4 : 5); break;
      case 4: { const T2 = c.mv.T; v.x = v.t < T2 ? c.mv.s(v.t) / 0.15 : 1 - c.mv.s(v.t - T2) / 0.15; v.ah = v.t < T2 ? c.mv.a(v.t) : -c.mv.a(v.t - T2); if (v.t >= 2 * T2) { v.x = 0; nextPh(5); } break; }
      case 5: if (v.t >= 1.2) nextPh(6); break;
      case 6: v.y = Math.max(0, 1 - v.t / 0.6); if (v.t >= 0.6) nextPh(7); break;
      case 7: if (v.t >= 0.4) { v.held = 0; nextPh(8); } break;
      case 8: v.y = Math.min(1, v.t / 0.6); if (v.t >= 0.6) { finishPick(); v.ph = 0; v.t = 0; } break;
      default: break;
    }
    // агаар хэмнэх: Δp ≥ 0.6 бар → эжектор унтарна, ≤ 0.52 бар → асна (шалгах хавхлага вакуумыг барина)
    if (v.ph >= 2 && v.ph <= 6) { if (P.save) { if (v.ej && v.dp >= 0.6) { v.ej = 0; v.sw++; } else if (!v.ej && v.dp <= 0.52) { v.ej = 1; v.sw++; } } else v.ej = 1; }
    const sealed = v.held && !v.drop, G = sealed ? c.G : 400, qs = v.ej ? Qs0 * Math.max(0, 1 - v.dp / Math.max(dpm, 0.01)) : 0;
    v.dp = clamp(v.dp + PATM / c.V * (qs - G * v.dp) / 60000 * h, 0, 0.95); v.dpS = dpm > 0.01 ? Qs0 / (c.G + Qs0 / dpm) : 0;
    if (v.ph === 7 && v.t < 0.12) v.dp = Math.max(0, v.dp - 8 * h); // салгах үлээлгэ
    if (v.ej) v.air += epEjQ(pe) / 60 * h;
    v.F = c.Cp.k * v.dp * 1e5 * c.A * c.Cp.eta;
    if (sealed && v.ph >= 3 && v.ph <= 6) { const need = c.need(v.an, v.ah); v.Fmin = Math.min(v.Fmin, v.F / need);
      if (v.F < need) { v.drop = 1; v.fy = 0; v.vy = 0; v.yd = NaN; v.res = `Ачаа унав: F = ${nf(v.F, 0)} Н < шаардлагатай ${nf(need, 0)} Н (a = ${nf(Math.max(v.an, Math.abs(v.ah)), 1)} м/с²)`; X.note(v.res, true); } }
    if (v.drop) { v.vy += GW * 10 * h; v.fy += v.vy * h; } // дм
  }
  function finishPick() {
    const v = vac, c = vc, F = c.Cp.k * v.dpS * 1e5 * c.A * c.Cp.eta, Sx = F * c.S0 / c.Freq, noVac = /үүсэхгүй/.test(v.res || ""), ok = !v.drop && !noVac && Sx >= c.S0, mmax = F * c.L.m / c.Freq;
    X.row(["Вакуум", c.L.n.split(" (")[0], `${c.Cp.n}, ${c.lc}, a = ${nf(c.a, 1)} м/с²`, `Δp ${nf(v.dpS, 2)} бар, t_e ${v.te >= 0 ? nf(v.te * 1e3, 0) + " мс" : "—"}`, `F_th ${nf(F, 0)} Н / F_шаард ${nf(c.Freq, 0)} Н`, `S = ${nf(Sx, 2)} (≥ ${c.S0})`, `${nf(v.air, 2)} Нл/мөчлөг${P.save ? `, ${v.sw} шилжилт` : ""}`, v.drop ? "УНАВ" : noVac ? "вакуум үүсээгүй" : ok ? "найдвартай" : "аюулгүйн нөөц хүрэлцэхгүй"]);
    X.result(`<b>Вакуум шүүрэгч</b> (${esc(c.L.n)}; ${esc(c.Cp.n)}; тохиолдол ${c.lc}): тогтворжсон вакуум Δp* = Q_s0/(G + Q_s0/Δp_max) = <b>${nf(v.dpS, 2)} бар</b>, онолын хүч F = n·Δp·A·η = <b>${nf(F, 0)} Н</b>, шаардлагатай ${c.lc === "I" ? "m(g + a)·S" : c.lc === "II" ? "m(g + a/μ)·S" : "(m/μ)(g + a)·S"} = <b>${nf(c.Freq, 0)} Н</b> → нөөц S = ${nf(Sx, 2)} (шаардлага ≥ ${c.S0}). ` +
      `Зөвшөөрөгдөх масс ≈ <b>${nf(mmax, 2)} кг</b>. Эжекторын хэрэглээ ${nf(epEjQ(S.pr), 0)} Нл/мин${P.save ? `, агаар хэмнэх функцээр мөчлөгт ${nf(v.air, 2)} Нл (${v.sw} шилжилт)` : `, мөчлөгт ${nf(v.air, 2)} Нл`}.${v.drop ? " <b style='color:#b91c1c'>Ачаа унасан — шүүрэгчийн тоо/диаметр, тэжээлийн даралт эсвэл хурдатгалыг өөрчил.</b>" : ""}`);
    X.step(4); if (P.save) X.step(5); v.held = 0; v.drop = 0; v.res = null;
  }
  /* ---- дүрслэл ---- */
  function pRate(e) {
    if (e < 8) return S.q[e] > 0.1 ? Math.min(160, 9 * Math.sqrt(S.q[e])) * (P.task === "audit" ? 1 : 0.4) : 0;
    if (e === 8) return vac.ej ? 120 : 0; return vac.ph === 7 && vac.t < 0.15 ? 300 : 0;
  }
  function particles(dt) {
    for (let e = 0; e < 10; e++) {
      emAcc[e] += pRate(e) * dt;
      while (emAcc[e] >= 1) { emAcc[e] -= 1; const j = pIdx, b = em[e], k = j * 3, u = (j * 0.618034) % 1, w = (j * 0.381966 + 0.5 * u) % 1; pIdx = (pIdx + 1) % NP;
        pp[k] = b[0]; pp[k + 1] = b[1]; pp[k + 2] = b[2]; pvl[k] = b[3] * 2.4 + (u - 0.5) * 0.7; pvl[k + 1] = b[4] * 2.4 + (w - 0.5) * 0.7; pvl[k + 2] = b[5] * 2.4 + (u - w) * 0.6; plf[j] = 0.45 + 0.2 * u; }
    }
    for (let j = 0; j < NP; j++) { if (plf[j] <= 0) continue; plf[j] -= dt; const k = j * 3; if (plf[j] <= 0) { pp[k + 1] = -50; continue; } pp[k] += pvl[k] * dt; pp[k + 1] += pvl[k + 1] * dt; pp[k + 2] += pvl[k + 2] * dt; }
    pg.attributes.position.needsUpdate = true;
  }
  function draw(dt) {
    gR.set(S.p); gF.set(S.pr); cLed.material.emissiveIntensity = S.load ? 2 : 0;
    dryG.ref.visible = P.dry === "ref"; dryG.des.visible = P.dry === "des";
    S.mph = (S.mph + (S.mach ? dt * EP.cpm / 60 : 0)) % 1; rod.position.x = 2.3 + 0.8 * (S.mach ? 0.5 - 0.5 * Math.cos(S.mph * TAU) : 0);
    knob.rotation.y = -(+P.thr || 3) * TAU / 6; lev.rotation.y = -(1 - clamp(+P.dn, 0, 100) / 100) * Math.PI / 2;
    gp1.set(IS.p1 - PATM); gp2.set(P.task === "iso" ? IS.p2 - PATM : 0);
    // вакуум станц
    const c = vc, v = vac, sq = 1 - (c.Cp.bel ? 0.45 : 0.12) * clamp(v.dp / 0.8, 0, 1), ch = c.cupH * sq, D = c.Cp.D / 40;
    const down = c.vert ? TY + c.sy / 2 - 0.25 : TY + c.sy - 0.25 + ch, y = down + 2.0 * v.y, x = c.gx0 - 1.5 * v.x;
    gr.position.set(x, y, ZV); car.position.x = x; cg.rotation.z = c.vert ? Math.PI / 2 : 0; gV.set(-v.dp);
    for (let i = 0; i < 4; i++) { const m = cups[i], o = c.offs[i]; m.position.set(o[0], -ch, o[1]); m.scale.set(D, sq, D); }
    if (v.held && !v.drop) { if (c.vert) ld.position.set(x + ch + c.sx / 2, y + 0.25, ZV); else ld.position.set(x, y + 0.25 - ch - c.sy / 2, ZV); }
    else if (v.drop) { if (Number.isNaN(v.yd)) { v.yd = ld.position.y; v.xd = ld.position.x; v.zd = ld.position.z; } ld.position.set(v.xd, Math.max(TY + c.sy / 2, v.yd - v.fy), v.zd); }
    else ld.position.set(XV, TY + c.sy / 2, ZV);
    const e8 = em[8], e9 = em[9]; e8[0] = x + 1.3; e8[1] = y + 0.54; e8[2] = ZV - 0.2;
    if (c.vert) { e9[0] = x + ch; e9[1] = y + 0.25; e9[2] = ZV; e9[3] = 1; e9[4] = 0; e9[5] = 0; } else { e9[0] = x; e9[1] = y + 0.25 - ch; e9[2] = ZV; e9[3] = 0; e9[4] = -1; e9[5] = 0; }
  }
  function screens() {
    if (P.task !== "iso") isoState();
    const f =P.task === "iso" ? `${nf(IS.Q * (1 + 0.004 * Math.sin(S.t * 7)), 1)} Нл/мин` : "0.0 Нл/мин"; if (f !== fmS._s) { fmS._s = f; fmS.set([f]); }
    const m = `${nf(S.qMach, 0)} Нл/мин`; if (m !== mS._s) { mS._s = m; mS.set([m]); }
    const l = vac.ph ? `Δp ${nf(vac.dp, 2)} бар · F ${nf(vac.F, 0)} Н${vac.ej ? " · эжектор" : ""}` : "Вакуум: «Өргөх мөчлөг»"; if (vacL._s !== l) { vacL._s = l; vacL.set(l); }
  }
  /* ---- DOM ---- */
  function renderUI() {
    uiMount(X, `<div style="display:grid;gap:6px"><b>Шалгах цэгүүд (хэт авианы илрүүлэгч)</b><div data-lk style="display:grid;gap:3px"></div><div data-q style="font-size:12.5px;line-height:1.45"></div></div>`,
      (box) => box.addEventListener("click", (e) => { const b = e.target.closest("[data-pt]"); if (!b) return; X.setParam("lk", +b.dataset.pt); I.onParam("lk"); X.sync(); }), ust);
    uiKeys = {}; liveUI();
  }
  function setHTML(q, html) { const el = ust.box && ust.box.querySelector(q); if (el && uiKeys[q] !== html) { uiKeys[q] = html; el.innerHTML = html; } }
  function liveUI() {
    if (!ust.box || !S) return;
    setHTML("[data-lk]", EP_LK.map((q, i) => { const fx = S.d0[i] && !S.d[i], st = fx ? "засагдсан" : det[i] == null ? "хэмжээгүй" : det[i] > 30 ? "алдагдалтай" : "хэвийн";
      return `<div style="display:flex;align-items:center;gap:6px;font-size:12.5px"><button type="button" class="lab-mini" data-pt="${i}" aria-label="${esc(q[0])} — хэмжих" aria-pressed="${+P.lk === i}" style="min-height:36px;min-width:36px;${+P.lk === i ? "outline:2px solid #2563eb" : ""}">${i + 1}</button><span style="flex:1;min-width:0">${esc(q[0])}</span><b style="min-width:52px;text-align:right">${det[i] == null ? "—" : nf(det[i], 0) + " дБ"}</b><span style="min-width:72px;color:${fx ? "#15803d" : det[i] > 30 ? "#b91c1c" : "#64748b"}">${st}</span></div>`; }).join(""));
    const qa = quality();
    setHTML("[data-q]", `ISO 8573-1:2010 анги <b>${qa.cls}</b> · PDP ${nf(qa.pdp, 0)} °C · конденсат: дараах хөргөгч ${nf(qa.cAc, 1)} л/хон, хатаагч ${nf(qa.cDr, 1)} л/хон${qa.pipe > 0 ? ` · <b style="color:#b91c1c">шугамд ${nf(qa.pipe, 2)} л/хон ${qa.freeze ? "— ХӨЛДӨНӨ" : "конденсацлана"} (T_орчин ${nf(qa.Tamb, 0)} °C &lt; PDP)</b>` : ""}`);
  }
  function chartFor(t) {
    return t === "iso" ? { x: "p₂/p₁ (абсолют)", y: "Q, Нл/мин (ANR)", type: "both", xr: [0, 1], yr: null, series: [{ n: "Хэмжсэн цэг", c: "#2563eb" }, { n: "ISO 6358 тохируулга", c: "#e11d48" }] }
      : t === "vac" ? { x: "t, с", y: "Δp, бар · F/F_шаард · эжектор", type: "line", xr: null, yr: null, series: [{ n: "Вакуум Δp, бар", c: "#7c3aed" }, { n: "F_th / F_шаард (S-гүй)", c: "#16a34a" }, { n: "Эжектор асаалттай (1/0)", c: "#f59e0b" }] }
      : { x: "t, мин (загварын хугацаа)", y: "p, бар(g) · Q/100, Нл/мин", type: "line", xr: null, yr: null, series: [{ n: "Ресиверийн даралт p, бар", c: "#2563eb" }, { n: "Компрессор ачаалалтай (1/0)", c: "#f59e0b" }, { n: "Нийт хэрэглээ Q ÷ 100, Нл/мин", c: "#e11d48" }] };
  }
  function setTask(t) { if ((P.task || "audit") === t) return; X.setParam("task", t); applyTask(); }
  function applyTask() {
    const t = P.task || "audit"; X.chartCfg(chartFor(t)); if (t === "iso") replotIso(); vacL.show(t === "vac");
    X.look(t === "iso" ? [0.3, 1.2, -1.3] : t === "vac" ? [XV, 2.4, ZV] : [0.9, 1.5, -0.4], t === "audit" ? 17.5 : 7.5);
  }
  // ISO 6358: C, b-г бүх цэгээр (цэг бүрийн өөрийн p₁) хамгийн бага квадратаар
  function fitIso() {
    if (iso.length < 4) return null; let C0 = 0; for (const q of iso) C0 = Math.max(C0, q[1] / (60 * q[2])); if (!(C0 > 0)) return null;
    let best = null;
    for (let ci = -20; ci <= 60; ci++) { const C = C0 * (1 + ci * 0.0025); for (let bi = 0; bi <= 120; bi++) { const b = 0.05 + bi * 0.005; let e = 0; for (const q of iso) { const d = q[1] - qISO(C, q[2], q[0] * q[2], b); e += d * d; } if (!best || e < best.e) best = { C, b, e }; } }
    best.rms = Math.sqrt(best.e / iso.length); best.p1 = iso[iso.length - 1][2]; return best;
  }
  function replotIso() {
    X.plotSet(0, iso.slice().sort((a, b) => a[0] - b[0]).map((q) => [+q[0].toFixed(3), +q[1].toFixed(1)]));
    const pl = []; if (fit) for (let i = 0; i <= 20; i++) { const r = i / 20; pl.push([+r.toFixed(3), +qISO(fit.C, fit.p1, r * fit.p1, fit.b).toFixed(1)]); } X.plotSet(1, pl);
  }
  function isoPoint(log) {
    const s = isoState(); if (s.Q <= 0) { X.note("Урсгал алга: доод талын хавхлагыг нээж, шугамын даралтыг шалгана", true); return; }
    const r = rng((seed ^ Math.imul(iso.length + 1, 2654435761)) >>> 0), Q = s.Q * (1 + 0.004 * r.g()), rr = s.p2 / s.p1;
    iso.push([rr, Q, s.p1]); if (iso.length > 40) iso.shift(); fit = fitIso(); replotIso(); X.step(3);
    if (log) X.row(["ISO 6358", `дроссель ${nf(+P.thr, 1)} эрг.`, `доод хавхлага ${nf(+P.dn, 0)} %`, `p₂/p₁ = ${nf(rr, 3)}`, `Q = ${nf(Q, 1)} Нл/мин`, fit ? `C ${nf(fit.C, 3)}, b ${nf(fit.b, 3)}` : "—", "—", rr <= s.b ? "бөглөрсөн (дууны) урсгал" : "дуун доорх урсгал"]);
    if (fit && iso.length >= 6) { const Qn = qISO(fit.C, 7.013, 6.013, fit.b);
      X.result(`<b>ISO 6358 урсгалын шинж</b> (n = ${iso.length}): дууны дамжуулалт <b>C = ${nf(fit.C, 3)} дм³/(с·бар)</b> (жинхэнэ ${nf(s.C, 3)}), критик харьцаа <b>b = ${nf(fit.b, 3)}</b> (жинхэнэ ${nf(s.b, 3)}), RMS ${nf(fit.rms, 2)} Нл/мин. Нэрлэсэн урсгал Q_Nn (p₁ = 6 бар, Δp = 1 бар) = <b>${nf(Qn, 0)} Нл/мин</b>. r ≤ b үед урсгал p₂-оос хамаарахгүй (бөглөрсөн), r &gt; b үед эллипсийн муруй. b-г зөв тодорхойлохын тулд r = 0.3…0.95 мужид олон цэг авна.`); }
  }
  const I = {
    title: "Шахсан агаарын систем: ресивер, алдагдлын аудит ба өртөг, ISO 8573-1 чанар, ISO 6358 урсгалын шинж, вакуум шүүрэгч",
    goal: "Үйлдвэрийн шахсан агаарын системийг <b>эрчим хүчний аудит</b>-ын түвшинд судална: ачаалал/сул удирдлагатай компрессор ба <b>ресиверийн p(t)</b>, хэт авианы илрүүлэгчээр <b>алдагдал хайж засах</b>, алдагдлыг <b>ачаалал/сул</b> ба <b>даралт буурах</b> аргаар тоолж <b>жилийн өртөг</b>-ийг тооцох; хатаагч, шүүлтүүрээр <b>ISO 8573-1</b> анги, шүүдэр цэгийг тодорхойлох; дроссельд <b>ISO 6358</b>-ийн C, b-г хэмжих; Вентури эжектор-шүүрэгчийн <b>барих хүч F = Δp·A·η</b>, аюулгүйн нөөц S, агаарын хэрэглээг шалгах.",
    kit: ["Шнекэн компрессор 4 кВт (FAD 600 Нл/мин), ресивер 270 л, хөргөлтийн/адсорбцийн хатаагч, шүүлтүүрүүд", "Магистраль, FRL, хурдан холбогч, хэт авианы алдагдал илрүүлэгч", "ISO 6358 стенд: нарийн тохируулагч, дроссель, доод хавхлага, 2 манометр, дулааны массын урсгал хэмжигч", `Машин: ${EP.nCyl} × цилиндр Ø50/20×200, ${EP.cpm} мөчлөг/мин, урсгал хэмжигч`, "Вакуум: Вентури эжектор Ø1.0 мм, шүүрэгч Ø40/Ø60, хөөрөг, вакуумметр, вакуум реле, өргөх тэнхлэг"],
    theory: "<p><b>Ресивер</b> (изотерм): V·dp/dt = p_атм·(Q_FAD − Q_хэрэглээ). Ачаалал/сул удирдлага: p ≤ p_асах → ачаалал, p ≥ p_унтрах → сул (≈ 30 % чадал). Даралтыг 1 бар нэмэхэд чадал ≈ 7 % өснө.</p>" +
      "<p><b>Алдагдал:</b> d (мм) нүх ≈ C = 0.125·d² дм³/(с·бар); бөглөрсөн урсгал Q = 60·C·p₁ (Нл/мин, p₁ абсолют). Ачаалал/сул арга: алдагдал = T_ач/(T_ач + T_сул)·FAD; даралт буурах арга: Q = V·Δp/(p_атм·t). Өртөг = Q·(P/FAD)·ц·тариф.</p>" +
      "<p><b>ISO 6358-1:</b> r = p₂/p₁ ≤ b үед Q = C·p₁ (бөглөрсөн), r &gt; b үед Q = C·p₁·√(1 − ((r − b)/(1 − b))²). Стенд: p₁ тогтмол, p₂-г доод хавхлагаар өөрчилж Q-г хэмжинэ; C, b-г хамгийн бага квадратаар олно.</p>" +
      "<p><b>ISO 8573-1:2010</b> анги [тоосонцор : ус : тос]; ус — даралтын шүүдэр цэг (PDP): 2 ≤ −40 °C, 3 ≤ −20 °C, 4 ≤ +3 °C, 5 ≤ +7 °C, 6 ≤ +10 °C. Ханасан уурын нягт ρ_v = 216.7·e_s(T)/(T + 273.15), e_s — Магнусын томьёо. Шугамын орчны температур PDP-ээс доош бол конденсац (0 °C-аас доош — мөс).</p>" +
      "<p><b>Вакуум:</b> эжекторын шинж Q_s = Q_s0·(1 − Δp/Δp_max), алдагдал G·Δp ⇒ Δp* = Q_s0/(G + Q_s0/Δp_max). Хүч F = n·Δp·A·η. Шаардлагатай: I (хэвтээ шүүрэгч, босоо өргөлт) m(g + a)·S; II (хэвтээ шилжилт) m(g + a/μ)·S; III (босоо шүүрэгч) (m/μ)(g + a)·S; S ≥ 1.5 (I), ≥ 2 (II, III).</p>",
    safety: "Шахсан агаарын хоолой, холбогчийг даралттай үед салгахгүй; засварын өмнө ресивер ба шугамын даралтыг гаргаж түгжинэ (LOTO). Шахсан агаараар хувцас, биеэ цэвэрлэхгүй — арьсаар агаар нэвтэрч амь насанд аюултай. Хэт авианы илрүүлэгчээр ажиллахдаа чихэвч, хамгаалалтын нүдний шил хэрэглэнэ. Вакуум өргөгчийн доор зогсохгүй; ачааг найдвартай барьж буйг (вакуум реле) шалгасны дараа өргөнө. Ресиверийн аюулгүйн хавхлага, конденсат зайлуулагчийг тогтмол шалгана.",
    steps: ["Компрессорын даралтын хүрээ, ресиверийн p(t) ба ачаалал/сул шилжилтийг ажиглана", "Хэт авианы илрүүлэгчээр цэг бүрийг хэмжиж алдагдлыг олно", "Ачаалал/сул эсвэл даралт буурах аргаар алдагдлыг тоолж өртгийг тооцоод, засварын дараа давтана", "ISO 6358 стенд дээр ≥ 6 цэг авч C, b-г тодорхойлно", "Вакуум шүүрэгчээр ачаа өргөж барих хүч ба аюулгүйн нөөцийг шалгана", "Агаар хэмнэх функцийн нөлөөг (Нл/мөчлөг) харьцуулна"],
    params: [
      { k: "task", n: "Ажил", opts: [["audit", "Агаарын систем: ресивер, алдагдал, чанар"], ["iso", "ISO 6358 урсгалын шинжийн стенд"], ["vac", "Вакуум эжектор-шүүрэгч"]], v: "audit" },
      { k: "band", n: "Компрессорын даралтын хүрээ (асах–унтрах)", opts: [["6-7", "6 – 7 бар"], ["7-8", "7 – 8 бар"], ["8-9", "8 – 9 бар"]], v: "7-8" },
      { k: "tx", n: "Загварын хугацааны хурдасгал", opts: [[1, "×1 (бодит)"], [10, "×10"], [60, "×60"]], v: 10 },
      { k: "dry", n: "Хатаагч", opts: Object.entries(EP_DRY).map(([k, d]) => [k, d.n]), v: "ref" },
      { k: "filt", n: "Шүүлтүүр", opts: Object.entries(EP_FIL).map(([k, d]) => [k, d.n]), v: "gp" },
      { k: "tamb", n: "Шугамын орчны температур", u: "°C", min: -30, max: 35, step: 1, v: 15 },
      { k: "lk", n: "Шалгах цэг (илрүүлэгч)", opts: EP_LK.map((q, i) => [i, `${i + 1}. ${q[0]}`]), v: 0 },
      { k: "preg", n: "FRL тохируулагч p₂ (машин, эжектор)", u: "бар", min: 2, max: 7, step: 0.1, v: 5 },
      { k: "thr", n: "Туршигдах дроссель (эргэлт)", u: "эрг.", min: 0.5, max: 6, step: 0.1, v: 3 },
      { k: "dn", n: "Доод талын хавхлагын нээлт", u: "%", min: 0, max: 100, step: 1, v: 100 },
      { k: "load", n: "Ачаа", opts: Object.entries(EP_LOAD).map(([k, l]) => [k, l.n]), v: "st" },
      { k: "cup", n: "Шүүрэгч", opts: Object.entries(EP_CUP).map(([k, c]) => [k, c.n]), v: "2x40" },
      { k: "lc", n: "Ачааллын тохиолдол", opts: [["I", "I — хэвтээ шүүрэгч, босоо өргөлт"], ["II", "II — хэвтээ шүүрэгч, хэвтээ шилжилт"], ["III", "III — босоо шүүрэгч (хажуугаас), босоо өргөлт"]], v: "I" },
      { k: "acc", n: "Хурдатгал a", u: "м/с²", min: 0.5, max: 15, step: 0.5, v: 3 },
      { k: "save", n: "Агаар хэмнэх функц (вакуум реле)", bool: true, v: false },
    ],
    actions: [{ k: "comp", n: "Компрессор асаах / зогсоох", icon: "bolt" }, { k: "mach", n: "Машин ажиллуулах / зогсоох", icon: "play" }, { k: "probe", n: "Цэгийг хэмжих", icon: "eye", pri: true }, { k: "fix", n: "Алдагдлыг засах", icon: "zap" },
      { k: "lu", n: "Ачаалал/сул тест", icon: "timer" }, { k: "decay", n: "Даралт буурах тест", icon: "timer" }, { k: "pt", n: "ISO цэг бүртгэх", icon: "rec" }, { k: "sweep", n: "ISO автомат шүүрдэлт", icon: "shuffle" },
      { k: "pick", n: "Өргөх мөчлөг", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ систем (seed)", icon: "reset" }],
    chart: chartFor("audit"),
    cols: ["Ажил", "Объект / цэг", "Нөхцөл", "Хэмжсэн", "Тооцоолсон / бодит", "Хазайлт / нөөц", "Өртөг / хэрэглээ", "Дүгнэлт"],
    view: { pos: [0.9, 8.4, 15.8], target: [0.9, 1.5, -0.4] },
    reset() { newSys(); iso = []; fit = null; vacNew(); applyVac(); applyTask(); isoState(); renderUI(); placeDet(+P.lk || 0); dS.set(["— дБ", "хэмжих"]); X.result(null); draw(0); screens(); },
    onParam(k) {
      if (!S) return;
      if (k === "task") { applyTask(); return; }
      if (k === "band") setBand();
      if (k === "lk") { probe(+P.lk || 0, true); return; }
      if (k === "thr" && iso.length) { iso = []; fit = null; replotIso(); X.note("Дроссель өөрчлөгдлөө — шинэ цэгүүд авна"); }
      if (k === "dry" || k === "filt" || k === "tamb") { liveUI(); const q = quality(); if (q.pipe > 0) X.note(`Шугамын орчин ${nf(q.Tamb, 0)} °C < PDP ${nf(q.pdp, 0)} °C — хоолойд ${q.freeze ? "мөс үүсэж бөглөрнө" : "конденсат хуримтлагдана"}`, true); }
      if (k === "load" || k === "cup" || k === "lc" || k === "acc") applyVac();
    },
    onAction(k) {
      if (!S) return;
      if (k === "comp") { setTask("audit"); S.comp = S.comp ? 0 : 1; dec = null; X.note(S.comp ? "Компрессор асав" : "Компрессор зогсов"); }
      else if (k === "mach") { setTask("audit"); S.mach = S.mach ? 0 : 1; X.act("mach", { on: !!S.mach }); if (S.mach) { const vc0 = Math.PI / 4 * (50 * 50 * 200 + (50 * 50 - 20 * 20) * 200), vh = Math.PI / 4 * 2 * 5.5 * 5.5 * 3000; X.note(`Машины хэрэглээ ${nf(epMachQ(S.pr), 0)} Нл/мин (p₂ = ${nf(S.pr, 1)} бар); үүнээс хоолойн үхмэл эзэлхүүн ${nf(vh / (vc0 + vh) * 100, 0)} %`); } }
      else if (k === "probe") { setTask("audit"); probe(+P.lk || 0, true); }
      else if (k === "fix") { setTask("audit"); const i = +P.lk || 0; if (S.d[i]) { const q = S.q[i]; S.d[i] = 0; S.q[i] = 0; X.row(["Засвар", `${i + 1}. ${EP_LK[i][0]}`, "солих / чангалах", `${nf(q, 0)} Нл/мин`, "—", "—", `−${nf(epCost(q) / 1e3, 0)} мян ₮/жил`, "засагдсан"]); X.note(`Засагдлаа: ${EP_LK[i][0]} (−${nf(q, 0)} Нл/мин)`); probe(i, false); } else X.note(S.d0[i] ? "Энэ цэг аль хэдийн засагдсан" : "Энэ цэгт алдагдал илрээгүй — эхлээд хэмжинэ", true); }
      else if (k === "lu") { setTask("audit"); S.mach = 0; X.act("mach", { on: false }); S.comp = 1; dec = null; lu = { e: [] }; X.note("Ачаалал/сул тест: машин зогсов — 3 бүтэн мөчлөг бүртгэнэ (×60 хурдасгал зөвлөнө)"); }
      else if (k === "decay") { setTask("audit"); S.mach = 0; X.act("mach", { on: false }); lu = null; S.comp = 0; dec = { p0: S.p, t0: S.t, q0: S.qLeak }; X.note(`Даралт буурах тест: компрессор зогсов, p₀ = ${nf(S.p, 2)} бар — 1 бар буурах хугацааг хэмжинэ`); }
      else if (k === "pt") { setTask("iso"); isoPoint(true); }
      else if (k === "sweep") { setTask("iso"); iso = []; fit = null; const keep = +P.dn;
        for (const d of [100, 70, 50, 40, 32, 26, 22, 18, 15, 12, 9, 6]) { X.setParam("dn", d); isoPoint(false); }
        X.setParam("dn", keep); isoState();
        if (fit) X.row(["ISO 6358", `дроссель ${nf(+P.thr, 1)} эрг.`, "12 цэг", `C = ${nf(fit.C, 3)} дм³/(с·бар)`, `b = ${nf(fit.b, 3)}`, `RMS ${nf(fit.rms, 2)} Нл/мин`, `Q_Nn = ${nf(qISO(fit.C, 7.013, 6.013, fit.b), 0)} Нл/мин`, "тохируулга"]); }
      else if (k === "pick") { setTask("vac"); if (vac.ph) { X.note("Мөчлөг явагдаж байна", true); return; } X.chartCfg(chartFor("vac")); vac.vt = 0; vac.held = 0; vac.drop = 0; vac.res = null; vac.x = 0; nextPh(1); }
      else if (k === "rec") { const t = P.task || "audit", qa = quality();
        if (t === "iso") isoPoint(true);
        else if (t === "vac") X.row(["Вакуум", "заалт", EP_CUP[P.cup]?.n || "", `Δp ${nf(vac.dp, 2)} бар`, `F ${nf(vac.F, 0)} Н`, `F/F_шаард ${nf(vac.F / Math.max(1, vc.Freq / vc.S0), 2)}`, `${nf(epEjQ(S.pr), 0)} Нл/мин`, vac.ph ? "мөчлөг явагдаж байна" : "сул"]);
        else X.row(["Систем", `хүрээ ${P.band} бар`, `${(EP_DRY[P.dry] || EP_DRY.ref).n.split(" (")[0]}, ${(EP_FIL[P.filt] || EP_FIL.gp).n.split(",")[0]}`, `p ${nf(S.p, 2)} бар, Q ${nf(S.qOut, 0)} Нл/мин`, `алдагдал ${nf(S.qLeak + S.qPurge, 0)} Нл/мин`, `ISO ${qa.cls}, PDP ${nf(qa.pdp, 0)} °C`, `${nf(S.E, 2)} кВт·ц / ${nf(S.t / 3600, 2)} ц`, qa.pipe > 0 ? "шугамд конденсат" : "хэвийн"]); }
      else if (k === "new") { seed = newSeed(); newSys(); renderUI(); placeDet(+P.lk || 0); dS.set(["— дБ", "хэмжих"]); X.note(`Шинэ систем (seed ${seed}): алдагдлын байршил, хэмжээ өөр`); }
    },
    tick(dt) {
      if (!S) return; dt = Math.min(0.05, dt); const H = dt * (+P.tx || 10), n = Math.max(1, Math.ceil(H / 0.05)), h = H / n;
      S.qIso = P.task === "iso" ? isoState().Q : 0;
      for (let i = 0; i < n; i++) airStep(h);
      if (vac.ph) { const m = Math.ceil(dt / 1e-3); for (let i = 0; i < m && vac.ph; i++) vacStep(dt / m); }
      particles(dt); draw(dt);
      if (g10(dt)) screens();
      if (gP(dt)) { const t = P.task || "audit";
        if (t === "audit") { const tm = +(S.t / 60).toFixed(3); X.plot(0, tm, +S.p.toFixed(3)); X.plot(1, tm, S.load); X.plot(2, tm, +(S.qOut / 100).toFixed(2)); }
        else if (t === "vac" && vac.ph) { vac.vt += 0.25; const nd = vc.need(vac.an, vac.ah); X.plot(0, vac.vt, +vac.dp.toFixed(3)); X.plot(1, vac.vt, +clamp(vac.held && !vac.drop ? vac.F / nd : 0, 0, 5).toFixed(2)); X.plot(2, vac.vt, vac.ej); } }
      if (g4(dt)) liveUI();
    },
    read() {
      if (!S) return []; const qa = quality(), r = [["Ресиверийн даралт p", nf(S.p, 2), "бар"], ["Компрессор", !S.comp ? "зогссон" : S.load ? `ачаалалтай (${nf(S.Pk, 2)} кВт)` : "сул"], ["Хүрээ асах/унтрах", `${pOn} / ${pOff}`, "бар"],
        ["Нийт хэрэглээ Q", nf(S.qOut, 0), "Нл/мин"], ["Алдагдал (+ үлээлгэ)", nf(S.qLeak + S.qPurge, 0), "Нл/мин"], ["Алдагдлын өртөг", nf(epCost(S.qLeak + S.qPurge) / 1e6, 2), "сая ₮/жил"], ["ISO 8573-1 / PDP", `${qa.cls} / ${nf(qa.pdp, 0)} °C`], ["FRL p₂", nf(S.pr, 2), "бар"]];
      if (P.task === "iso") r.push(["ISO: p₁ / p₂", `${nf(IS.p1 - PATM, 2)} / ${nf(IS.p2 - PATM, 2)}`, "бар(g)"], ["ISO: Q", nf(IS.Q, 1), "Нл/мин"]);
      if (P.task === "vac") { const pe = S.pr, dps = epEjMax(pe) > 0.01 ? epEjQs(pe) / (vc.G + epEjQs(pe) / epEjMax(pe)) : 0, F = vc.Cp.k * dps * 1e5 * vc.A * vc.Cp.eta;
        r.push(["Вакуум Δp / тогтворжсон Δp*", `${nf(vac.dp, 2)} / ${nf(dps, 2)}`, "бар"], ["F_th(Δp*) / F_шаард·S", `${nf(F, 0)} / ${nf(vc.Freq, 0)}`, "Н"], ["Эжекторын хэрэглээ", nf(epEjQ(pe), 0), "Нл/мин"]); }
      if (lu) r.push(["Ачаалал/сул тест", `${lu.e.length}/7 шилжилт`]); if (dec) r.push(["Даралт буурах тест", `${nf(dec.p0 - S.p, 2)} бар / ${nf(S.t - dec.t0, 0)} с`]);
      return r;
    },
    busy: () => !!(lu || dec || (vac && vac.ph)),
    snap: () => ({ seed, d: S ? S.d.slice() : null, p: S ? S.p : 7, comp: S ? S.comp : 1, mach: S ? S.mach : 0, iso: iso.slice(-40), det: det.slice() }),
    load(s) {
      if (!s || !Number.isFinite(+s.seed)) return; seed = +s.seed >>> 0; newSys();
      if (Array.isArray(s.d)) s.d.forEach((v, i) => { if (i < S.d.length) S.d[i] = Math.min(S.d0[i], clamp(fin(+v), 0, 3)); });
      S.p = clamp(fin(+s.p, 7), 0, 10); S.comp = s.comp ? 1 : 0; S.mach = s.mach ? 1 : 0; X.act("mach", { on: !!S.mach });
      det = EP_LK.map((_, i) => (Array.isArray(s.det) && s.det[i] != null && Number.isFinite(+s.det[i]) ? +s.det[i] : null));
      iso = Array.isArray(s.iso) ? s.iso.slice(-40).map((q) => [clamp(fin(+q[0]), 0, 1), Math.max(0, fin(+q[1])), clamp(fin(+q[2], 7), PATM, 12)]) : [];
      fit = fitIso(); airStep(0); applyVac(); applyTask(); renderUI();
    },
    dispose() { cupG.dispose(); belG.dispose(); },
  };
  return I;
};

/* ======================= prop — пропорционал/серво хавхлагатай гидроцилиндрийн байрлалын битүү контур ======================= */
// хавхлага: Qn — нэрлэсэн урсгал (л/мин) Δp_n (бар, нийт = 2 ирмэг) үед; ov — давхардал (+) / дутуу давхардал (−), шпулийн нэгжээр; f — −90°-ийн давтамж (Гц)
const PR_V = { prop: { n: "Пропорционал хавхлага NG6 (давхардал 12 %, Q_n 6 л/мин @ 10 бар, f₋₉₀ ≈ 25 Гц)", s: "Проп. 12 %", Qn: 6, dpn: 10, ov: 0.12, f: 25, z: 0.8 },
  hr: { n: "Өндөр динамиктай пропорционал (тэг давхардал, Q_n 12 л/мин @ 70 бар, f₋₉₀ ≈ 60 Гц)", s: "Өндөр дин.", Qn: 12, dpn: 70, ov: 0, f: 60, z: 0.75 },
  servo: { n: "Серво хавхлага (дутуу давхардал 0.5 %, Q_n 12 л/мин @ 70 бар, f₋₉₀ ≈ 120 Гц)", s: "Серво", Qn: 12, dpn: 70, ov: -0.005, f: 120, z: 0.7 } };
const PR_CYL = { diff: { n: "Дифференциал Ø40/25 × 200 мм (A_A/A_B = 1.64)", AA: Math.PI / 4 * 0.04 ** 2, AB: Math.PI / 4 * (0.04 ** 2 - 0.025 ** 2) },
  sym: { n: "Хоёр талдаа штоктой Ø40/25 × 200 мм (A_A = A_B)", AA: Math.PI / 4 * (0.04 ** 2 - 0.025 ** 2), AB: Math.PI / 4 * (0.04 ** 2 - 0.025 ** 2) } };
const PR_H = 5e-5, PR_NC = 20, PR_L = 0.2; // интегралын алхам 50 мкс (RK4), удирдлага 1 кГц, ход 0.2 м
const prSq = (d) => d / Math.sqrt(Math.sqrt(d * d + 1e10)); // sign(Δp)·√|Δp|, ±1 бар орчимд зөөлөн (ламинар) шилжилт
const prEd = (z, ov) => z > ov ? (Math.min(z, 1) - ov) / (1 - ov) : 0; // ирмэгийн нээлт (0…1)

M.prop = (X) => {
  const P = X.p, TY = 7.5, AY = TY + 0.9, CX0 = -5.2, BL = 3.4, VX = CX0 + 1.7;
  const g8 = gate(8), g10 = gate(10), gP = gate(20);
  let cf = null, S = null, run = null, bode = null, bodeRes = null, monMode = "live", monKey = "";
  const Z = new Float64Array(7), k1 = new Float64Array(7), k2 = new Float64Array(7), k3 = new Float64Array(7), k4 = new Float64Array(7), tmp = new Float64Array(7), ZB = new Float64Array(7);
  const CS = { u: 0, flp: 0, e: 0 }, CSB = { u: 0, flp: 0, e: 0 }, ring = new Float32Array(600); let rI = 0, rN = 0;
  /* ---- 3D: ширээ, цилиндр, хавхлага ---- */
  X.add(X.box(15, 0.4, 4.6, "#64748b", { m: 0.3, r: 0.5 }), 0.5, TY - 0.4, 0);
  inst(X, new T.BoxGeometry(0.4, TY - 0.4, 0.4).translate(0, (TY - 0.4) / 2, 0), X.mat("#334155", { m: 0.4 }), [[-6.6, 0, -1.9], [-6.6, 0, 1.9], [7.6, 0, -1.9], [7.6, 0, 1.9]]);
  X.tag(X.add(cylX(X, 0.32, BL, "#94a3b8", { m: 0.75, r: 0.3 }), CX0 + BL, AY, 0), "Гидроцилиндр: A_A — поршений, A_B — штокийн талын талбай; эзэлхүүн V_A = V₀ + A_A·x, V_B = V₀ + A_B·(L − x)");
  [CX0 + 0.15, CX0 + BL - 0.15].forEach((x) => X.add(X.box(0.3, 0.8, 0.8, "#475569", { m: 0.5 }), x, AY - 0.4, 0));
  [CX0 + 0.5, CX0 + BL - 0.5].forEach((x) => X.add(X.box(0.5, AY - 0.32 - TY, 1.0, "#334155", { m: 0.4 }), x, TY, 0));
  const rod = cylX(X, 0.125, 2.8, "#e5e7eb", { m: 0.95, r: 0.15 }); X.add(rod, 0, AY, 0);
  // хавтан дээрх хавхлага
  X.add(X.box(1.6, 0.25, 0.8, "#475569", { m: 0.5 }), VX, AY + 0.3, 0);
  const vb = X.box(2.2, 0.7, 0.7, "#1d4ed8", { m: 0.3, r: 0.45 }); X.add(vb, VX, AY + 0.55, 0);
  [VX - 1.4, VX + 1.4].forEach((x, i) => X.add(cylX(X, 0.26, 0.6, "#111827", { r: 0.5 }), x + (i ? 0.6 : 0), AY + 0.9, 0));
  X.add(X.box(0.7, 0.45, 0.6, "#0f172a", { r: 0.5 }), VX, AY + 1.25, 0);
  const vLed = X.sphere(0.05, own(X, "#14532d", { e: "#22c55e", ei: 1.5 })); X.add(vLed, VX + 0.2, AY + 1.5, 0.31);
  X.add(X.box(1.2, 0.2, 0.02, X.glass()), VX, AY + 0.7, 0.36);
  const spool = X.box(0.12, 0.16, 0.03, own(X, "#f59e0b", { e: "#f59e0b", ei: 0.6 })); X.add(spool, VX, AY + 0.72, 0.37);
  X.tag(vb, "4/3 пропорционал/серво хавхлага, шпулийн байрлалын дотоод хяналттай (OBE); шар заагч — шпулийн байрлал x_v");
  const gA = gauge(X, { r: 0.28, max: 160, step: 40, unit: "бар", red: 140 }), gB = gauge(X, { r: 0.28, max: 160, step: 40, unit: "бар", red: 140 });
  X.add(gA.g, VX - 0.55, AY + 1.0, 0.62); X.add(gB.g, VX + 0.55, AY + 1.0, 0.62); X.tag(gA.g, "p_A — поршений талын даралт"); X.tag(gB.g, "p_B — штокийн талын даралт");
  // A, B шугам: хатуу хоолой ба 2 м уян хоолой (өнгө — даралт)
  const mA = own(X, "#2563eb", { r: 0.5 }), mB = own(X, "#2563eb", { r: 0.5 }), cLo = X.col("#2563eb"), cHi = X.col("#dc2626");
  const lnP = [tubeM([[VX - 0.4, AY + 0.3, 0.25], [VX - 0.9, AY + 0.45, 0.45], [CX0 + 0.3, AY + 0.45, 0.35], [CX0 + 0.3, AY + 0.3, 0.2]], 0.06, mA, 24),
    tubeM([[VX + 0.4, AY + 0.3, 0.25], [VX + 1.0, AY + 0.45, 0.45], [CX0 + BL - 0.4, AY + 0.45, 0.35], [CX0 + BL - 0.4, AY + 0.3, 0.2]], 0.06, mB, 24)];
  const lnH = [tubeM([[VX - 0.4, AY + 0.3, 0.3], [VX - 0.6, AY + 0.4, 1.4], [VX - 0.9, TY - 1.6, 2.4], [CX0 + 0.3, TY - 1.2, 2.2], [CX0 - 0.2, AY - 0.2, 1.0], [CX0 + 0.3, AY + 0.3, 0.2]], 0.07, mA, 48),
    tubeM([[VX + 0.4, AY + 0.3, 0.3], [VX + 0.6, AY + 0.4, 1.4], [VX + 1.2, TY - 1.8, 2.5], [CX0 + BL + 0.4, TY - 1.3, 2.2], [CX0 + BL + 0.2, AY - 0.2, 1.0], [CX0 + BL - 0.4, AY + 0.3, 0.2]], 0.07, mB, 48)];
  lnP.concat(lnH).forEach((m) => X.g.add(m)); X.tag(lnH[0], "2 м уян хоолой: үхмэл эзэлхүүн V₀ ↑, хоолойн уян чанар β_эфф ↓ → ω_h буурна");
  /* ---- тэрэг (масс), пүрш, мэдрэгч ---- */
  [-0.6, 0.6].forEach((z) => X.add(cylX(X, 0.08, 7.6, "#cbd5e1", { m: 0.8, r: 0.25 }), 6.0, TY + 0.15, z));
  const sled = new T.Group(); X.add(sled, 0, TY + 0.25, 0); sled.add(X.box(1.6, 0.3, 1.8, "#475569", { m: 0.5 }));
  const plates = inst(X, new T.BoxGeometry(1.4, 0.18, 1.6).translate(0, 0.09, 0), X.mat("#9ca3af", { m: 0.7, r: 0.35 }), Array.from({ length: 10 }, (_, i) => [0, 0.3 + i * 0.2, 0]), null, sled);
  X.tag(sled.children[0], "Ачааны тэрэг: m = 20 / 100 / 500 кг (хавтангийн тоо), шугаман чиглүүр, зүсэлт b·v + Кулоны үрэлт");
  const wall = X.box(0.4, 2.4, 2.2, "#334155", { m: 0.4 }); X.add(wall, 5.9, TY, 0);
  const spr = (() => { const pts = []; for (let i = 0; i <= 200; i++) { const t = i / 200, a = t * 10 * TAU; pts.push([t * 4.4, 0.4 * Math.cos(a), 0.4 * Math.sin(a)]); } return tubeM(pts, 0.05, X.mat("#a3a3a3", { m: 0.85, r: 0.3 }), 400); })();
  X.add(spr, 0, TY + 1.0, 0); X.tag(spr, "Уян ачаа (пүрш) k_l: F = k_l·x — тогтмол хүчийг даралтын зөрүү барина");
  const arrow = new T.Group(), arM = own(X, "#dc2626", { e: "#dc2626", ei: 0.4 }); arrow.add(at(cylX(X, 0.08, 1.0, arM), 1.5, 0, 0)); { const cn = X.cyl(0, 0.25, 0.5, arM); cn.rotation.z = Math.PI / 2; cn.position.x = 0.5; arrow.add(cn); }
  X.g.add(arrow); arrow.visible = false; X.tag(arrow.children[0], "Гадны хүч F_d (хөшүүн чанарын туршилт)");
  X.add(X.box(5.0, 0.12, 0.16, "#1f2937", { m: 0.4 }), 0.6, TY + 0.6, -1.15); const slider = X.box(0.25, 0.22, 0.25, "#f59e0b"); X.add(slider, 0, TY + 0.55, -1.15);
  X.tag(slider, "Соронзон-стрикц байрлалын мэдрэгч: нарийвчлал 0.01 мм, 1 кГц дээжлэлт");
  /* ---- насос станц, аккумулятор, удирдлагын шкаф ---- */
  X.tag(X.add(X.box(5, 3.2, 4, "#1e3a5f", { r: 0.5 }), -9.6, 0, -2.5), "Насос станц: сав, шүүлтүүр, цахилгаан хөдөлгүүр + араат насос 10 л/мин");
  X.add(cylX(X, 0.75, 2.2, "#2563eb", { r: 0.45 }), -8.4, 4.1, -2.5); X.add(cylX(X, 0.35, 0.9, "#64748b", { m: 0.6 }), -7.5, 4.1, -2.5);
  X.add(X.box(0.8, 0.6, 0.6, "#475569", { m: 0.5 }), -7.6, 3.2, -1.0); const gS = gauge(X, { r: 0.4, max: 160, step: 40, unit: "бар", red: 140 }); X.add(gS.g, -7.6, 4.3, -0.65);
  X.tag(gS.g, "p_s — тэжээлийн даралт (насос 10 л/мин, хамгаалах хавхлага)");
  const accG = new T.Group(); X.add(accG, -7.6, 0, 0.6); accG.add(X.lathe([[0.001, 0], [0.4, 0.05], [0.55, 0.5], [0.58, 1.2], [0.58, 3.2], [0.5, 3.6], [0.2, 3.85], [0.001, 3.9]], "#dc2626", { m: 0.4, r: 0.4 }));
  accG.add(at(X.cyl(0.08, 0.08, 0.3, "#d4d4d8", { m: 0.9 }), 0, 3.88, 0)); X.tag(accG.children[0], "Баллонт аккумулятор 0.7 л, азотын урьдчилсан даралт 60 бар (адиабат n = 1.4)");
  const pmP = X.mat("#7f1d1d", { m: 0.5, r: 0.4 }), pmT = X.mat("#1e40af", { m: 0.5, r: 0.4 });
  X.g.add(tubeM([[-7.4, 3.6, -0.9], [-7.2, 6.0, -0.9], [-7.1, 8.3, -0.8], [-5.5, AY + 0.4, -0.8], [VX - 0.4, AY + 0.3, -0.6], [VX - 0.2, AY + 0.35, -0.3]], 0.07, pmP, 48));
  X.g.add(tubeM([[-9.0, 3.2, -1.2], [-7.6, 6.0, -1.6], [-7.2, 8.2, -1.5], [-5.5, AY + 0.3, -1.2], [VX + 0.3, AY + 0.3, -0.7], [VX + 0.2, AY + 0.35, -0.3]], 0.07, pmT, 48));
  const accL = tubeM([[-7.0, 0.3, 0.6], [-6.9, 1.5, 0.0], [-7.0, 3.0, -0.6], [-7.25, 3.5, -1.0]], 0.05, pmP, 24); X.g.add(accL);
  X.add(X.box(3.2, 13, 2.2, "#e2e8f0", { r: 0.6 }), 5.5, 0, -4.0);
  const mon = X.screen(2.8, 1.8, { px: 512, bg: "#0b1220" }); mon.mesh.position.set(5.5, 10.3, -2.89); X.g.add(mon.mesh); X.tag(mon.mesh, "Удирдлагын шкаф: байрлалын P хянагч 1 кГц, x_ref / x бичлэг, Боде диаграм");
  X.g.add(tubeM([[4.4, 9.0, -2.95], [1.0, 10.2, -1.6], [VX + 1.5, AY + 2.4, -0.4], [VX, AY + 1.5, 0]], 0.04, X.mat("#111827"), 32));
  /* ---- загвар ---- */
  function cfg() {
    const v = PR_V[P.valve] || PR_V.prop, c = PR_CYL[P.cyl] || PR_CYL.diff;
    return { v, c, AA: c.AA, AB: c.AB, V0: P.hose === "hose" ? 1.5e-4 : 3e-5, beta: clamp(+P.beta || 1.4, 0.3, 2) * 1e9, m: +P.m || 100, b: 2000, Fc: 150, kl: +P.kl || 0,
      K: v.Qn / 60000 / Math.sqrt(v.dpn * 1e5 / 2), ov: v.ov, wv: TAU * v.f, zv: v.z, pset: clamp(+P.ps || 100, 30, 200) * 1e5, Qp: 10 / 60000, Krv: 10 / 60000 / 5e5,
      Vs: 3e-4, acc: !!P.acc, p0a: 61e5, pT: 2e5, Cil: 1e-13, Kp: clamp(+P.kp || 8, 0.1, 100), kf: +P.kf || 0, dbc: !!P.dbc };
  }
  function deriv(s, u, Fd, o) {
    const c = cf, x = s[0], v = s[1], pA = s[2], pB = s[3], xs = clamp(s[4], -1, 1), ps = s[6], xc = clamp(x, 0, PR_L);
    const e1 = prEd(xs, c.ov), e2 = prEd(-xs, c.ov); // e1: P→A, B→T; e2: P→B, A→T
    const QPA = c.K * e1 * prSq(ps - pA), QBT = c.K * e1 * prSq(pB - c.pT), QAT = c.K * e2 * prSq(pA - c.pT), QPB = c.K * e2 * prSq(ps - pB);
    const Qil = c.Cil * (pA - pB), VA = c.V0 + c.AA * xc, VB = c.V0 + c.AB * (PR_L - xc);
    let F = pA * c.AA - pB * c.AB - c.b * v - c.Fc * Math.tanh(v / 0.002) - c.kl * x - Fd;
    if (x < 0) F += -2e7 * x - 2e4 * v; else if (x > PR_L) F += -2e7 * (x - PR_L) - 2e4 * v;
    o[0] = v; o[1] = F / c.m;
    o[2] = c.beta / VA * (QPA - QAT - c.AA * v - Qil);
    o[3] = c.beta / VB * (QPB - QBT + c.AB * v + Qil);
    o[4] = s[5]; o[5] = c.wv * c.wv * (u - s[4]) - 2 * c.zv * c.wv * s[5];
    const pa = ps + 1e5, Cs = c.Vs / c.beta + (c.acc && pa > c.p0a ? 7e-4 * Math.pow(c.p0a / pa, 1 / 1.4) / (1.4 * pa) : 0);
    o[6] = (c.Qp - c.Krv * Math.max(0, ps - c.pset + 2e5) - QPA - QPB) / Cs;
  }
  function rk(s, u, Fd) {
    const h = PR_H; deriv(s, u, Fd, k1);
    for (let i = 0; i < 7; i++) tmp[i] = s[i] + 0.5 * h * k1[i]; deriv(tmp, u, Fd, k2);
    for (let i = 0; i < 7; i++) tmp[i] = s[i] + 0.5 * h * k2[i]; deriv(tmp, u, Fd, k3);
    for (let i = 0; i < 7; i++) tmp[i] = s[i] + h * k3[i]; deriv(tmp, u, Fd, k4);
    for (let i = 0; i < 7; i++) s[i] += h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
    if (s[2] < -0.9e5) s[2] = -0.9e5; if (s[3] < -0.9e5) s[3] = -0.9e5; if (s[6] < 0) s[6] = 0;
  }
  // P хянагч (1 кГц): u = Kp·e (+ динамик даралтын эргэх холбоо, үхмэл бүсийн нөхөлт); мэдрэгчийн нарийвчлал 0.01 мм
  function ctl(s, r, cs) {
    const c = cf, y = Math.round(s[0] * 1e5) / 1e5, e = (r - y) * 1000; let u = c.Kp / 100 * e;
    if (c.kf > 0) { const Fh = s[2] * c.AA - s[3] * c.AB; cs.flp += (Fh - cs.flp) * (1e-3 / 0.03); u -= c.kf / 100 * (Fh - cs.flp) / 1000; }
    if (c.dbc && c.ov > 0) u = u * (1 - c.ov) + c.ov * Math.tanh(u / 0.008);
    cs.u = clamp(u, -1, 1); cs.e = e;
  }
  const kq = (c) => c.K * Math.sqrt(Math.max(1e5, cf.pset - c.pT) / 2); // м³/с шпулийн нэгжид (сул ачаалал)
  function omegaH(x) { const c = cf, xc = clamp(x, 0, PR_L); return Math.sqrt(c.beta / c.m * (c.AA * c.AA / (c.V0 + c.AA * xc) + c.AB * c.AB / (c.V0 + c.AB * (PR_L - xc)))); }
  const kv = () => cf.Kp / 100 * 1000 * kq(cf) / cf.AA; // 1/с
  function newState(x0) {
    Z[0] = x0; Z[1] = 0; Z[4] = 0; Z[5] = 0; Z[6] = cf.pset; Z[2] = cf.pset * cf.AB / (cf.AA + cf.AB); Z[3] = Z[2] * cf.AA / cf.AB;
    CS.u = 0; CS.flp = Z[2] * cf.AA - Z[3] * cf.AB; CS.e = 0; settle(Z, CS, x0, 0.4);
  }
  function settle(s, cs, r, T) { const n = Math.round(T / PR_H); for (let i = 0; i < n; i++) { if (i % PR_NC === 0) ctl(s, r, cs); rk(s, cs.u, 0); } }
  function refAt(t) {
    if (!run) return S.rh; const tt = t - run.t0;
    if (run.k === "step" || run.k === "small") return tt < 0.05 ? run.r0 : run.r1;
    if (run.k === "sine") return run.r0 + 0.02 * Math.sin(TAU * run.f * tt);
    if (run.k === "ramp") return run.r0 + Math.sign(run.r1 - run.r0) * run.tr.s(tt - 0.05);
    return run.r0;
  }
  function onCtl(r) {
    if (run) { const R = run, tt = S.t - R.t0;
      if (R.k === "force") S.Fd = tt >= 0.2 && tt < 1.2 ? R.F : 0;
      if (R.i < R.n) { const j = R.i++; R.x[j] = Z[0] * 1000; R.r[j] = r * 1000; R.u[j] = CS.u * 100; }
      if (Z[6] < R.psMin) R.psMin = Z[6]; R.pMax = Math.max(R.pMax, Z[2], Z[3]); R.pMin = Math.min(R.pMin, Z[2], Z[3]); R.vMax = Math.max(R.vMax, Math.abs(Z[1]));
      if (R.i >= R.n) finishRun(); }
    if (++S.rc >= 10) { S.rc = 0; ring[rI * 2] = r * 1000; ring[rI * 2 + 1] = Z[0] * 1000; rI = (rI + 1) % 300; if (rN < 300) rN++; }
  }
  function simLive(T) {
    S.acc += T; while (S.acc >= PR_H) { S.acc -= PR_H;
      if (S.cc === 0) { const r = refAt(S.t); S.r = r; ctl(Z, r, CS); onCtl(r); }
      S.cc = (S.cc + 1) % PR_NC; rk(Z, CS.u, S.Fd); S.t += PR_H; }
  }
  const tagS = () => `${(PR_V[P.valve] || PR_V.prop).s}, ${P.cyl === "sym" ? "тэгш" : "дифф."}`, tagC = () => `Kp ${nf(cf.Kp, 1)} %/мм · ${cf.m} кг · β ${nf(cf.beta / 1e9, 1)} ГПа${cf.dbc ? " · ҮБН" : ""}${cf.kf ? ` · k_f ${nf(cf.kf, 1)}` : ""}${cf.acc ? "" : " · аккумуляторгүй"}`;
  function startRun(k) {
    if (run || bode) { X.note("Туршилт явагдаж байна — дуусахыг хүлээнэ", true); return; }
    const r0 = S.rh, R = { k, t0: S.t, r0, r1: r0, x0: Z[0], i: 0, psMin: Infinity, pMax: -Infinity, pMin: Infinity, vMax: 0, F: (+P.fd || 2) * 1000, f: clamp(+P.f || 1, 0.1, 20) };
    let T = cf.m >= 500 ? 3 : 2;
    if (k === "step") R.r1 = r0 <= 0.1 ? 0.15 : 0.05;
    else if (k === "small") R.r1 = r0 + (r0 + 0.005 <= 0.19 ? 0.005 : -0.005);
    else if (k === "sine") { R.r0 = 0.1; T = clamp(0.6 + 4 / R.f, 2, 12); }
    else if (k === "ramp") { R.r1 = r0 <= 0.1 ? 0.15 : 0.05; R.tr = traj(Math.abs(R.r1 - r0), 1.0, 0.1); T = R.tr.T + 1.05; }
    R.n = Math.round(T * 1000); R.x = new Float32Array(R.n); R.r = new Float32Array(R.n); R.u = new Float32Array(R.n); run = R;
    X.chartCfg({ x: "t, с", y: k === "force" ? "Δx, мкм · u, %" : "x, мм · u, %", xr: null, yr: null, type: "line", series: [{ n: k === "force" ? "F_d, кН × 10" : "x_ref, мм", c: "#94a3b8" }, { n: k === "force" ? "Δx, мкм" : "x, мм", c: "#2563eb" }, { n: "u, % (шпуль)", c: "#f59e0b" }] });
    monMode = "live"; X.step(0);
  }
  function finishRun() {
    const R = run, n = R.i, x = R.x, r = R.r, k = R.k; run = null; S.Fd = 0; S.rh = k === "sine" ? R.r0 : R.r1; const step = Math.max(1, Math.ceil(n / 500)), out = [[], [], []];
    const bar = (p) => nf(p / 1e5, 0);
    if (k === "force") { let x0 = 0; for (let i = 100; i < 200; i++) x0 += x[i]; x0 /= 100;
      for (let i = 0; i < n; i += step) { const t = +(i / 1000).toFixed(3); out[0].push([t, i >= 200 && i < 1200 ? R.F / 100 : 0]); out[1].push([t, +((x0 - x[i]) * 1000).toFixed(1)]); out[2].push([t, +R.u[i].toFixed(2)]); }
      let mx = 0, ss = 0, rec = 0; for (let i = 200; i < 1200; i++) mx = Math.max(mx, x0 - x[i]); for (let i = 1000; i < 1200; i++) ss += x0 - x[i]; ss /= 200; for (let i = n - 200; i < n; i++) rec += x0 - x[i]; rec /= 200;
      const kst = R.F / Math.max(1e-6, Math.abs(ss) * 1000); // Н/мкм
      X.row(["Хүч F_d", tagS(), tagC(), `F ${nf(R.F / 1000, 1)} кН`, `Δx_max ${nf(mx * 1000, 1)} мкм`, `Δx_тогт ${nf(ss * 1000, 1)} мкм`, `k ≈ ${nf(kst, 1)} Н/мкм, үлдэгдэл ${nf(rec * 1000, 1)} мкм`, Math.abs(ss) > 0.1 ? "хөшүүн чанар бага (үхмэл бүс)" : "хөшүүн"]);
      X.result(`<b>Хөшүүн чанар:</b> F_d = ${nf(R.F / 1000, 1)} кН үед шилжилт Δx_max = <b>${nf(mx * 1000, 1)} мкм</b>, тогтворжсон <b>${nf(ss * 1000, 1)} мкм</b> → статик хөшүүн чанар ≈ <b>${nf(kst, 1)} Н/мкм</b>. Тэг давхардалтай хавхлагын даралтын өсгөлт их тул хүчийг шпулийн маш бага шилжилтээр барина; давхардалтай хавхлагад e < ov/Kp бүсэд урсгал байхгүй тул Δx ихэснэ (үхмэл бүсийн нөхөлт тусална). Динамик даралтын эргэх холбоо k_f — хэлбэлзлийг сааруулах ч статик хөшүүн чанарыг бууруулдаггүй.`);
      X.step(4); }
    else {
      for (let i = 0; i < n; i += step) { const t = +(i / 1000).toFixed(3); out[0].push([t, +r[i].toFixed(3)]); out[1].push([t, +x[i].toFixed(3)]); out[2].push([t, +R.u[i].toFixed(2)]); }
      if (k === "step" || k === "small") {
        const r0 = R.r0 * 1000, r1 = R.r1 * 1000, D = r1 - r0, i0 = 50, tol = Math.max(0.02 * Math.abs(D), 0.05); let t10 = NaN, t90 = NaN, ov = 0, last = i0;
        for (let i = i0; i < n; i++) { const f = (x[i] - r0) / D; if (Number.isNaN(t10) && f >= 0.1) t10 = (i - i0) / 1000; if (Number.isNaN(t90) && f >= 0.9) t90 = (i - i0) / 1000; ov = Math.max(ov, (f - 1) * 100); if (Math.abs(x[i] - r1) > tol) last = i; }
        const settled = last < n - 150, ts = settled ? (last + 1 - i0) / 1000 : NaN; let ess = 0; for (let i = n - 200; i < n; i++) ess += r1 - x[i]; ess /= 200;
        let mx = -Infinity, mn = Infinity; for (let i = n - 500; i < n; i++) { if (x[i] > mx) mx = x[i]; if (x[i] < mn) mn = x[i]; }
        const osc = !settled && mx - mn > 0.3, wh = omegaH(R.r1), kvv = kv();
        const verdict = osc ? "ТОГТВОРГҮЙ (хэлбэлзэл)" : !settled ? "тогтоогүй (үхмэл бүс / удаан)" : ov > 15 ? "хэт хазайлт их" : ov > 2 ? "бага зэрэг хэлбэлзэлтэй" : "сайн (апериод)";
        X.row([k === "small" ? `Жижиг алхам ${nf(r0, 0)}→${nf(r1, 0)} мм` : `Алхам ${nf(r0, 0)}→${nf(r1, 0)} мм`, tagS(), tagC(), `t_r ${Number.isNaN(t90 - t10) ? "—" : nf((t90 - t10) * 1000, 0) + " мс"}`, `M_p ${nf(Math.max(0, ov), 1)} %`, `t_s ${Number.isNaN(ts) ? "—" : nf(ts * 1000, 0) + " мс"}`, `e_ss ${nf(ess, 3)} мм`, verdict]);
        X.result(`<b>Алхам оролтын хариу</b> (${nf(r0, 0)} → ${nf(r1, 0)} мм): өсөх хугацаа t_r = <b>${Number.isNaN(t90 - t10) ? "—" : nf((t90 - t10) * 1000, 0) + " мс"}</b>, хэт хазайлт M_p = <b>${nf(Math.max(0, ov), 1)} %</b>, тогтох хугацаа (±${nf(tol, 2)} мм) t_s = <b>${Number.isNaN(ts) ? "тогтоогүй" : nf(ts * 1000, 0) + " мс"}</b>, тогтворжсон алдаа e_ss = <b>${nf(ess, 3)} мм</b>. ` +
          `K_v = Kp·K_q/A_A ≈ <b>${nf(kvv, 1)} 1/с</b>, ω_h(x) = √(β/m·(A_A²/V_A + A_B²/V_B)) = <b>${nf(wh, 0)} рад/с</b> (${nf(wh / TAU, 1)} Гц) → K_v/ω_h = ${nf(kvv / wh, 2)} (зөвлөмж ≤ 0.33; хязгаар ≈ 2ζ_h). p_s min ${bar(R.psMin)} бар, p_max ${bar(R.pMax)} бар${R.pMin < -0.5e5 ? ", <b style='color:#b91c1c'>кавитаци</b>" : ""}, v_max ${nf(R.vMax * 1000, 0)} мм/с.${R.pMax > 1.5 * cf.pset ? ` <b style="color:#b91c1c">Даралтын оргил ${bar(R.pMax)} бар &gt; 1.5·p_s</b> — хүнд ачааг тоормослоход дифференциал цилиндрт даралт өсдөг (хөндлөн хамгаалах хавхлага шаардлагатай).` : ""}` +
          (cf.ov > 0 && !cf.dbc && Math.abs(ess) > 0.05 ? ` Давхардал ${nf(cf.ov * 100, 0)} %: |e| < ov/Kp = ${nf(cf.ov * 100 / cf.Kp, 2)} мм үед урсгал үгүй — үхмэл бүсийн нөхөлтийг асаа.` : ""));
        X.step(1); if (osc) X.step(2); if (k === "small" && cf.ov > 0 && cf.dbc) X.step(3); if (!cf.acc) X.step(6);
      } else if (k === "sine") {
        const per = Math.round(1000 / R.f), np = Math.max(1, Math.floor((n - 600) / per)), i1 = n - np * per; let a = 0, b = 0, em = 0;
        for (let i = i1; i < n; i++) { const w = TAU * R.f * (i / 1000), d = x[i] - 100; a += d * Math.sin(w); b += d * Math.cos(w); em = Math.max(em, Math.abs(r[i] - x[i])); }
        const N = n - i1, G = 2 * Math.hypot(a, b) / N / 20, ph = Math.atan2(b, a) * R2D;
        X.row([`Синус ±20 мм, ${nf(R.f, 1)} Гц`, tagS(), tagC(), `|G| ${nf(20 * Math.log10(Math.max(G, 1e-6)), 1)} дБ`, `φ ${nf(ph, 0)}°`, `e_max ${nf(em, 2)} мм`, `v_max ${nf(R.vMax * 1000, 0)} мм/с`, G < 0.707 ? "зурвасаас гадуур" : "дагаж байна"]);
        X.result(`<b>Синус дагалт</b> ±20 мм, f = ${nf(R.f, 1)} Гц: далайцын харьцаа |G| = <b>${nf(G, 3)}</b> (${nf(20 * Math.log10(Math.max(G, 1e-6)), 1)} дБ), фазын хоцрогдол <b>${nf(ph, 0)}°</b>, дагалтын алдааны максимум <b>${nf(em, 2)} мм</b>. Шаардлагатай хурд 2π·f·A = ${nf(TAU * R.f * 20, 0)} мм/с${TAU * R.f * 0.02 * cf.AA * 60000 > 10 ? ` — урсгал ${nf(TAU * R.f * 0.02 * cf.AA * 60000, 1)} л/мин насосны 10 л/мин-ээс их тул аккумулятор шаардлагатай` : ""}.`);
        X.step(1);
      } else if (k === "ramp") { let em = 0, ee = 0; for (let i = 0; i < n - 1000; i++) em = Math.max(em, Math.abs(r[i] - x[i])); for (let i = n - 200; i < n; i++) ee += r[i] - x[i]; ee /= 200;
        X.row([`Налуу ${nf(R.r0 * 1000, 0)}→${nf(R.r1 * 1000, 0)} мм, 100 мм/с`, tagS(), tagC(), `e_max ${nf(em, 2)} мм`, `e_v теор ${nf(100 / Math.max(kv(), 1e-6), 2)} мм`, `e_эцэс ${nf(ee, 3)} мм`, `p_s min ${bar(R.psMin)} бар`, em > 3 ? "дагалтын алдаа их" : "сайн"]);
        X.result(`<b>Налуу хөдөлгөөн</b> v = 100 мм/с: дагалтын алдааны максимум <b>${nf(em, 2)} мм</b>; 1-р төрлийн системд хурдны алдаа e_v = v/K_v = ${nf(100 / Math.max(kv(), 1e-6), 2)} мм (K_v = ${nf(kv(), 1)} 1/с). Хурдны урьдчилсан холбоо (feed-forward) энэ алдааг арилгадаг.`); X.step(1); }
    }
    out.forEach((pts, i) => X.plotSet(i, pts)); X.sync();
  }
  function startBode() {
    if (run || bode) { X.note("Туршилт явагдаж байна — дуусахыг хүлээнэ", true); return; }
    ZB.set(Z); CSB.u = CS.u; CSB.flp = CS.flp; settle(ZB, CSB, 0.1, 0.3); const s0 = new Float64Array(ZB), c0 = { u: CSB.u, flp: CSB.flp };
    bode = { fs: [1, 1.5, 2.2, 3.3, 4.7, 6.8, 10, 15, 22, 33, 47, 68, 100], i: 0, s0, c0, res: [], j: -1, t: 0, a: 0, b: 0, nA: 0, A: 0.002, nT: 0, nS: 0 };
    monMode = "bode"; X.note("Боде: 1…100 Гц, далайц ±2 мм, 100 мм орчим — тооцоолж байна");
  }
  function bodeTick() {
    const B = bode; let budget = 8000;
    while (budget > 0 && B.i < B.fs.length) {
      const f = B.fs[B.i];
      if (B.j < 0) { ZB.set(B.s0); CSB.u = B.c0.u; CSB.flp = B.c0.flp; const per = 1 / f, nP = Math.max(2, Math.ceil(0.2 / per)); B.nS = Math.round(Math.max(0.2, per) / PR_H); B.nT = B.nS + Math.round(nP * per / PR_H); B.j = 0; B.a = 0; B.b = 0; B.nA = 0; }
      while (budget > 0 && B.j < B.nT) { const t = B.j * PR_H;
        if (B.j % PR_NC === 0) { const w = TAU * f * t; ctl(ZB, 0.1 + B.A * Math.sin(w), CSB); if (B.j >= B.nS) { const d = ZB[0] - 0.1; B.a += d * Math.sin(w); B.b += d * Math.cos(w); B.nA++; } }
        rk(ZB, CSB.u, 0); B.j++; budget--; }
      if (B.j >= B.nT) { const G = 2 * Math.hypot(B.a, B.b) / Math.max(1, B.nA) / B.A; let ph = Math.atan2(B.b, B.a) * R2D; const pv = B.res.length ? B.res[B.res.length - 1][2] : 0; while (ph > pv + 60) ph -= 360;
        B.res.push([f, 20 * Math.log10(Math.max(G, 1e-6)), ph]); B.i++; B.j = -1; }
    }
    if (B.i >= B.fs.length) finishBode();
  }
  function finishBode() {
    const r = bode.res; bode = null; bodeRes = r; monKey = "";
    const cross = (fn) => { for (let i = 1; i < r.length; i++) if (fn(r[i]) && !fn(r[i - 1])) { const a = r[i - 1], b = r[i], va = fn === m3 ? a[1] + 3 : a[2] + 90, vb = fn === m3 ? b[1] + 3 : b[2] + 90, t = va / (va - vb); return 10 ** (Math.log10(a[0]) + t * (Math.log10(b[0]) - Math.log10(a[0]))); } return NaN; };
    const m3 = (q) => q[1] < -3, p90 = (q) => q[2] < -90, fb = cross(m3), f90 = cross(p90), pk = Math.max(...r.map((q) => q[1]));
    X.chartCfg({ x: "lg(f, Гц)", y: "|G|, дБ · φ/10, °", type: "both", xr: null, yr: null, series: [{ n: "|G|, дБ", c: "#2563eb" }, { n: "φ / 10, °", c: "#e11d48" }] });
    X.plotSet(0, r.map((q) => [+Math.log10(q[0]).toFixed(3), +q[1].toFixed(2)])); X.plotSet(1, r.map((q) => [+Math.log10(q[0]).toFixed(3), +(q[2] / 10).toFixed(2)]));
    const wh = omegaH(0.1);
    X.row(["Боде ±2 мм", tagS(), tagC(), `f₋₃дБ ${Number.isNaN(fb) ? "> 100" : nf(fb, 1)} Гц`, `f₋₉₀° ${Number.isNaN(f90) ? "> 100" : nf(f90, 1)} Гц`, `оргил ${nf(pk, 1)} дБ`, `f_h ${nf(wh / TAU, 1)} Гц, K_v ${nf(kv(), 1)} 1/с`, pk > 3 ? "резонанс (ζ бага)" : "сайн"]);
    X.result(`<b>Хаалттай контурын Боде</b> (далайц ±2 мм, шугаман бус загварын синус шүүрдэлт): зурвасын өргөн f₋₃дБ = <b>${Number.isNaN(fb) ? "> 100" : nf(fb, 1)} Гц</b>, −90° давтамж <b>${Number.isNaN(f90) ? "> 100" : nf(f90, 1)} Гц</b>, резонансын оргил ${nf(pk, 1)} дБ. Харьцуулах: K_v/2π = ${nf(kv() / TAU, 1)} Гц (1-р эрэмбийн ойролцоолол), гидравлик хувийн давтамж f_h = ${nf(wh / TAU, 1)} Гц, хавхлагын f₋₉₀ = ${(PR_V[P.valve] || PR_V.prop).f} Гц. Давхардалтай хавхлагад жижиг далайцад өсгөлт буурдаг (шугаман бус).`);
    X.step(5); X.sync();
  }
  /* ---- дүрслэл ---- */
  function draw() {
    const x = Z[0] * 10, tip = CX0 + BL + 0.4 + x; rod.position.x = tip; sled.position.x = tip + 0.8; slider.position.x = tip + 0.8;
    spr.visible = cf.kl > 0; if (spr.visible) { spr.position.x = tip + 1.6; spr.scale.x = (5.7 - tip - 1.6) / 4.4; }
    arrow.visible = S.Fd > 0; if (arrow.visible) arrow.position.set(tip + 1.6, TY + 0.25 + 0.3 + plates.count * 0.2 + 0.4, 0);
    spool.position.x = VX + 0.5 * clamp(Z[4], -1, 1); gA.set(Z[2] / 1e5); gB.set(Z[3] / 1e5); gS.set(Z[6] / 1e5);
  }
  function colors() { mA.color.copy(cLo).lerp(cHi, clamp(Z[2] / 1.4e7, 0, 1)); mB.color.copy(cLo).lerp(cHi, clamp(Z[3] / 1.4e7, 0, 1)); vLed.material.emissiveIntensity = run || bode ? 2.2 : 1.2; }
  function applyCfg() {
    cf = cfg(); plates.count = cf.m >= 500 ? 10 : cf.m >= 100 ? 4 : 1; lnP.forEach((m) => (m.visible = P.hose !== "hose")); lnH.forEach((m) => (m.visible = P.hose === "hose")); accG.visible = accL.visible = cf.acc;
  }
  function drawMon() {
    if (monMode === "bode" && bodeRes) {
      const key = "b" + bodeRes.length; if (key === monKey) return; monKey = key;
      mon.set((c, W, H) => { txt(c, "Боде: x / x_ref (±2 мм)", 16, 20, { f: F(20, 800), c: "#e2e8f0" });
        const { fx, fy } = axes(c, 66, 40, W - 86, H * 0.42, [0, 2], [-30, 10], { nx: 2, ny: 4, yl: (v) => v.toFixed(0), tc: "#94a3b8" });
        curve(c, bodeRes.length, (i) => Math.log10(bodeRes[i][0]), (i) => clamp(bodeRes[i][1], -30, 10), fx, fy, "#60a5fa", 3);
        const y2 = 40 + H * 0.42 + 26, A2 = axes(c, 66, y2, W - 86, H - y2 - 34, [0, 2], [-270, 0], { nx: 2, ny: 3, yl: (v) => v.toFixed(0), xl: (v) => (10 ** v).toFixed(0) + " Гц", tc: "#94a3b8" });
        curve(c, bodeRes.length, (i) => Math.log10(bodeRes[i][0]), (i) => clamp(bodeRes[i][2], -270, 0), A2.fx, A2.fy, "#f87171", 3);
        txt(c, "дБ", 8, 60, { f: F(16, 700), c: "#60a5fa" }); txt(c, "φ, °", 8, y2 + 14, { f: F(16, 700), c: "#f87171" }); });
      return;
    }
    if (monMode === "bode" && bode) { const key = "p" + bode.i; if (key === monKey) return; monKey = key; mon.set([`Боде: ${bode.i}/${bode.fs.length}`, `f = ${bode.fs[Math.min(bode.i, bode.fs.length - 1)]} Гц`]); return; }
    const key = `${rI}|${nf(Z[0] * 1000, 2)}`; if (key === monKey) return; monKey = key;
    mon.set((c, W, H) => {
      let lo = Infinity, hi = -Infinity; for (let i = 0; i < rN; i++) { const j = ((rI - rN + i + 300) % 300) * 2; lo = Math.min(lo, ring[j], ring[j + 1]); hi = Math.max(hi, ring[j], ring[j + 1]); }
      if (!(hi > lo)) { lo -= 1; hi += 1; } const pad = Math.max(0.2, (hi - lo) * 0.1); lo -= pad; hi += pad;
      txt(c, "x_ref (саарал) ба x (цэнхэр), мм — сүүлийн 3 с", 14, 20, { f: F(18, 800), c: "#e2e8f0" });
      const { fx, fy } = axes(c, 70, 40, W - 86, H - 112, [0, 3], [lo, hi], { nx: 3, ny: 4, yl: (v) => v.toFixed(hi - lo < 5 ? 2 : 0), tc: "#94a3b8" });
      const o = 300 - rN, gx = (i) => (o + i) * 0.01, gr = (i) => ring[((rI - rN + i + 300) % 300) * 2], gx2 = (i) => ring[((rI - rN + i + 300) % 300) * 2 + 1];
      curve(c, rN, gx, gr, fx, fy, "#94a3b8", 2.5); curve(c, rN, gx, gx2, fx, fy, "#60a5fa", 3);
      const wh = omegaH(Z[0]);
      txt(c, `x ${nf(Z[0] * 1000, 2)} мм · e ${nf(CS.e, 3)} мм · u ${nf(CS.u * 100, 1)} %`, 14, H - 44, { f: FM(18), c: "#fde047" });
      txt(c, `f_h ${nf(wh / TAU, 1)} Гц · K_v ${nf(kv(), 1)} 1/с · p_s ${nf(Z[6] / 1e5, 0)} бар`, 14, H - 18, { f: FM(18), c: "#a7f3d0" });
    });
  }
  const I = {
    title: "Пропорционал/серво хавхлагатай гидроцилиндрийн байрлалын битүү контур: K_v, ω_h, тогтворжилт, үхмэл бүс, хөшүүн чанар, Боде",
    goal: "Гидроцилиндрийн байрлалын <b>P хянагчтай битүү контур</b>-ыг шугаман бус загвараар судална: хавхлагын урсгалын шинж <b>Q = K·x_v·√Δp</b>, шингэний шахагдал β ба эзэлхүүнээс хамаарах <b>гидравлик хувийн давтамж ω_h</b>, хурдны өсгөлт <b>K_v</b> ба тогтворжилтын хязгаар <b>K_v &lt; 2ζ_h·ω_h</b>; давхардалтай пропорционал хавхлагын <b>үхмэл бүс</b> ба нөхөлт, <b>хөшүүн чанар</b>, <b>аккумулятор</b>-ын нөлөө, <b>Боде</b> диаграмаар зурвасын өргөн.",
    kit: ["Насос станц: 10 л/мин, хамгаалах хавхлага 30–200 бар, баллонт аккумулятор 0.7 л (N₂ 60 бар)", "4/3 хавхлага: пропорционал (давхардал 12 %), өндөр динамиктай пропорционал, серво", "Гидроцилиндр Ø40/25 × 200 мм (дифференциал эсвэл хоёр талын штоктой), хатуу хоолой / 2 м уян хоолой", "Ачааны тэрэг 20 / 100 / 500 кг, пүрш, гадны хүчний төхөөрөмж", "Соронзон-стрикц байрлалын мэдрэгч 0.01 мм, 1 кГц P хянагч, p_A, p_B, p_s манометр"],
    theory: "<p><b>Хавхлага:</b> ирмэг бүрийн урсгал Q = K·x_v·√Δp; K = Q_n/√(Δp_n/2). Урсгалын өсгөлт K_q = ∂Q/∂x_v ≈ K·√((p_s − p_T)/2), даралт-урсгалын коэффициент K_c = ∂Q/∂p. Давхардал (ov &gt; 0) — |x_v| &lt; ov үед урсгал үгүй (үхмэл бүс).</p>" +
      "<p><b>Тасалгаа:</b> dp_A/dt = β/V_A·(Q_A − A_A·ẋ − Q_ал), dp_B/dt = β/V_B·(−Q_B + A_B·ẋ + Q_ал); <b>хөдөлгөөн:</b> m·ẍ = p_A·A_A − p_B·A_B − b·ẋ − F_c·sgn ẋ − k_l·x − F_d. RK4, алхам 50 мкс.</p>" +
      "<p><b>Гидравлик хувийн давтамж:</b> ω_h = √(β/m·(A_A²/V_A + A_B²/V_B)) — хамгийн бага нь ходын дунд орчим (тэгш цилиндр). <b>Контур:</b> u = Kp·e ⇒ K_v = Kp·K_q/A_A (1/с); 1-р төрлийн систем (интегратортай) тул алхамд e_ss ≈ 0, налууд e_v = v/K_v. Тогтворжилт: K_v &lt; 2ζ_h·ω_h (ζ_h ≈ 0.05–0.2) ⇒ практикт K_v ≈ ω_h/3.</p>" +
      "<p><b>Аккумулятор:</b> ΔV = V₀·p₀^{1/n}·(p₁^{−1/n} − p₂^{−1/n}) — насосны дундаж урсгалаас их оргил урсгалыг өгнө. <b>Динамик даралтын эргэх холбоо</b> (өндөр шүүлтүүртэй F_h) — ζ_h-ыг өсгөж, илүү их K_v-г зөвшөөрнө.</p>",
    safety: "Гидравлик системийн даралтыг (аккумуляторыг оролцуулан) гаргаж, даралтын манометрээр 0 гэдгийг шалгасны дараа л холболт салгана. Даралттай хоолойн гоожилтыг гараар шалгахгүй — тосны цацраг арьсанд нэвтэрнэ. Хөдөлгөөнт ачааны зам дээр гар оруулахгүй, хамгаалалтын хаалт ба яаралтай зогсоолт ажиллаж буйг шалгана. Халуун тос, хоолойноос болгоомжил.",
    steps: ["Системийн өгөгдлөөр ω_h, K_v-г тооцоолж заалтыг уншина", "Алхам оролтоор t_r, M_p, t_s, e_ss-ийг Kp-ийн хэд хэдэн утгаар хэмжинэ", "Kp-ийг өсгөж тогтворжилтын хязгаарыг (хэлбэлзэл) олж, K_v ≈ 2ζ_h·ω_h-тэй харьцуулна", "Давхардалтай хавхлагад жижиг алхам (5 мм) хийж, үхмэл бүсийн нөхөлтийн нөлөөг харна", "Гадны хүчээр хөшүүн чанарыг хэмжинэ", "Синус шүүрдэлтээр Боде диаграм авч f₋₃дБ ба f₋₉₀°-ыг олно", "Аккумуляторгүй үед тэжээлийн даралтын уналтыг харьцуулна"],
    params: [
      { k: "valve", n: "Хавхлага", opts: Object.entries(PR_V).map(([k, v]) => [k, v.n]), v: "prop" },
      { k: "cyl", n: "Цилиндр", opts: Object.entries(PR_CYL).map(([k, v]) => [k, v.n]), v: "diff" },
      { k: "m", n: "Ачааны масс", opts: [[20, "20 кг"], [100, "100 кг"], [500, "500 кг"]], v: 100 },
      { k: "kl", n: "Уян ачаа (пүрш) k_l", opts: [[0, "Пүршгүй"], [20000, "20 Н/мм"], [60000, "60 Н/мм"]], v: 0 },
      { k: "beta", n: "Шингэний эзлэхүүний модуль β_эфф", opts: [[1.4, "1.4 ГПа — цэвэр эрдэс тос"], [1.0, "1.0 ГПа — уян хоолойтой"], [0.6, "0.6 ГПа — агаар орсон тос"]], v: 1.4 },
      { k: "hose", n: "Хавхлага–цилиндрийн холболт", opts: [["pipe", "Хавхлага цилиндр дээр (V₀ = 0.03 л)"], ["hose", "2 м уян хоолой (V₀ = 0.15 л)"]], v: "pipe" },
      { k: "kp", n: "Байрлалын өсгөлт Kp", u: "%/мм", min: 0.5, max: 60, step: 0.5, v: 8 },
      { k: "dbc", n: "Үхмэл бүсийн нөхөлт (давхардалтай хавхлагад)", bool: true, v: false },
      { k: "kf", n: "Динамик даралтын эргэх холбоо k_f", u: "%/кН", min: 0, max: 20, step: 0.5, v: 0 },
      { k: "ps", n: "Хамгаалах хавхлага (тэжээлийн даралт)", u: "бар", min: 30, max: 200, step: 5, v: 100 },
      { k: "acc", n: "Аккумулятор холбох", bool: true, v: true },
      { k: "f", n: "Синусын давтамж", u: "Гц", min: 0.2, max: 10, step: 0.1, v: 1 },
      { k: "fd", n: "Гадны хүч F_d", u: "кН", min: 0.5, max: 8, step: 0.5, v: 2 },
      { k: "tx", n: "Хугацааны масштаб", opts: [[1, "×1 (бодит)"], [0.2, "×0.2 (удаашруулсан)"]], v: 1 },
    ],
    actions: [{ k: "step", n: "Алхам 50 ↔ 150 мм", icon: "play", pri: true }, { k: "small", n: "Жижиг алхам 5 мм", icon: "play" }, { k: "sine", n: "Синус ±20 мм", icon: "play" }, { k: "ramp", n: "Налуу 100 мм/с", icon: "play" },
      { k: "force", n: "Гадны хүч (хөшүүн чанар)", icon: "zap" }, { k: "bode", n: "Боде шүүрдэлт", icon: "shuffle" }, { k: "home", n: "Дунд байрлал 100 мм", icon: "reset" }, { k: "rec", n: "Заалт бүртгэх", icon: "rec" }],
    chart: { x: "t, с", y: "x, мм · u, %", type: "line", series: [{ n: "x_ref, мм", c: "#94a3b8" }, { n: "x, мм", c: "#2563eb" }, { n: "u, % (шпуль)", c: "#f59e0b" }] },
    cols: ["Туршилт", "Хавхлага · цилиндр", "Тохиргоо", "Үзүүлэлт 1", "Үзүүлэлт 2", "Үзүүлэлт 3", "Үзүүлэлт 4", "Дүгнэлт"],
    view: { pos: [-2.0, 14.5, 23.5], target: [-2.0, 7.0, -0.5] },
    reset() { applyCfg(); S = { t: 0, acc: 0, cc: 0, rc: 0, r: 0.1, rh: 0.1, Fd: 0, live: 1 }; run = null; bode = null; bodeRes = null; monMode = "live"; monKey = ""; rI = 0; rN = 0; newState(0.1); X.result(null); draw(); colors(); drawMon(); },
    onParam(k) {
      if (!S) return; applyCfg();
      if (k === "valve" || k === "cyl" || k === "hose") { monKey = ""; if (!run && !bode) newState(clamp(Z[0], 0.005, 0.195)); }
      if (k === "acc" && !cf.acc) X.note("Аккумулятор салгав: оргил урсгалыг зөвхөн насос (10 л/мин) өгнө — p_s унана", true);
      const r = kv() / omegaH(0.1); if ((k === "kp" || k === "m" || k === "beta" || k === "hose") && r > 0.3) X.note(`K_v/ω_h = ${nf(r, 2)} — тогтворжилтын хязгаарт ойртож байна`, true);
    },
    onAction(k) {
      if (!S) return;
      if (k === "step" || k === "small" || k === "sine" || k === "ramp" || k === "force") startRun(k);
      else if (k === "bode") startBode();
      else if (k === "home") { if (run || bode) { X.note("Туршилт явагдаж байна", true); return; } S.rh = 0.1; monMode = "live"; X.note("Дунд байрлал руу (100 мм)"); }
      else if (k === "rec") { const wh = omegaH(Z[0]); X.row(["Заалт", tagS(), tagC(), `x ${nf(Z[0] * 1000, 2)} мм`, `p_A/p_B ${nf(Z[2] / 1e5, 1)}/${nf(Z[3] / 1e5, 1)} бар`, `f_h ${nf(wh / TAU, 1)} Гц`, `K_v ${nf(kv(), 1)} 1/с (K_v/ω_h ${nf(kv() / wh, 2)})`, `p_s ${nf(Z[6] / 1e5, 0)} бар`]); X.step(0); }
    },
    tick(dt) {
      if (!S) return; dt = Math.min(0.05, dt);
      if (bode) bodeTick(); else simLive(dt * (+P.tx || 1));
      draw(); if (g10(dt)) colors(); if (g8(dt)) drawMon();
      if (gP(dt) && run) { const t = +((S.t - run.t0)).toFixed(3); if (run.k === "force") { X.plot(0, t, S.Fd / 100); X.plot(1, t, +((run.x0 - Z[0]) * 1e6).toFixed(1)); } else { X.plot(0, t, +(S.r * 1000).toFixed(3)); X.plot(1, t, +(Z[0] * 1000).toFixed(3)); } X.plot(2, t, +(CS.u * 100).toFixed(2)); }
    },
    read() {
      if (!S || !cf) return []; const wh = omegaH(Z[0]);
      return [["Байрлал x / x_ref", `${nf(Z[0] * 1000, 2)} / ${nf(S.r * 1000, 2)}`, "мм"], ["Алдаа e", nf(CS.e, 3), "мм"], ["Хурд v", nf(Z[1] * 1000, 1), "мм/с"], ["p_A / p_B", `${nf(Z[2] / 1e5, 1)} / ${nf(Z[3] / 1e5, 1)}`, "бар"], ["Тэжээл p_s", nf(Z[6] / 1e5, 1), "бар"],
        ["Удирдлага u / шпуль x_v", `${nf(CS.u * 100, 1)} / ${nf(Z[4] * 100, 1)}`, "%"], ["ω_h (одоогийн x)", `${nf(wh, 0)} рад/с (${nf(wh / TAU, 1)} Гц)`], ["K_v / (K_v/ω_h)", `${nf(kv(), 1)} 1/с (${nf(kv() / wh, 2)})`],
        ["Төлөв", bode ? `Боде ${bode.i}/${bode.fs.length}` : run ? `туршилт: ${run.k}` : "барьж байна"]];
    },
    busy: () => !!(run || bode),
    snap: () => ({ x: Z[0], rh: S ? S.rh : 0.1 }),
    load(s) { if (!s || !S) return; applyCfg(); S.rh = clamp(fin(+s.rh, 0.1), 0.005, 0.195); newState(clamp(fin(+s.x, 0.1), 0.005, 0.195)); run = null; bode = null; },
    dispose() {},
  };
  return I;
};

/* ======================= pend — тэргэнцэр дээрх урвуу дүүжин: шугаман бус загвар, PID / туйл байрлуулалт / LQR, ZOH ======================= */
// M — тэрэг, m — саваа (жигд, урт 2l), J — массын төвийн инерц; b — тэрэгний зүсэлт, c — тэнхлэгийн үрэлт; хөтлөгч: F = Kf·u − Kb·ẋ (u, В); xl — хязгаарлагч
const PD = { M: 0.5, m: 0.2, l: 0.3, J: 0.006, b: 0.1, c: 0.0015, Kf: 1.25, Kb: 3.125, xl: 0.45, Lt: 0.6, h: 5e-4, qth: TAU / 4096, qx: 5e-5 };
// ż = f(z, u, Fp): z = [x, ẋ, θ, θ̇], θ > 0 — оройг +x тийш; Fp — саваа оройд хэвтээ түлхэлт (Н)
function pdF(z, u, Fp, o) {
  const v = z[1], th = z[2], w = z[3], s = Math.sin(th), c = Math.cos(th), x = z[0];
  let F = PD.Kf * u - (PD.Kb + PD.b) * v + Fp;
  if (x > PD.xl) F -= 2e4 * (x - PD.xl) + 60 * v; else if (x < -PD.xl) F -= 2e4 * (x + PD.xl) + 60 * v;
  let tq = PD.m * GW * PD.l * s - PD.c * w + Fp * PD.Lt * c;
  if (th > 1.75) tq -= 30 * (th - 1.75) + 0.6 * w; else if (th < -1.75) tq -= 30 * (th + 1.75) + 0.6 * w; // савааны хязгаарлагч ±100°
  const a11 = PD.M + PD.m, a12 = PD.m * PD.l * c, a22 = PD.J + PD.m * PD.l * PD.l, r1 = F + PD.m * PD.l * s * w * w, det = a11 * a22 - a12 * a12;
  o[0] = v; o[1] = (r1 * a22 - a12 * tq) / det; o[2] = w; o[3] = (a11 * tq - a12 * r1) / det;
}
// RK4 алхам (буфер — гаднаас)
function pdRK(z, u, Fp, h, k) {
  const [k1, k2, k3, k4, t] = k; pdF(z, u, Fp, k1);
  for (let i = 0; i < 4; i++) t[i] = z[i] + 0.5 * h * k1[i]; pdF(t, u, Fp, k2);
  for (let i = 0; i < 4; i++) t[i] = z[i] + 0.5 * h * k2[i]; pdF(t, u, Fp, k3);
  for (let i = 0; i < 4; i++) t[i] = z[i] + h * k3[i]; pdF(t, u, Fp, k4);
  for (let i = 0; i < 4; i++) z[i] += h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
}
const pdBuf = () => [0, 1, 2, 3, 4].map(() => new Float64Array(4));
// тоон шугаманчлал (төв ялгавар) — A, B
function pdLin() {
  const f0 = new Float64Array(4), f1 = new Float64Array(4), z = new Float64Array(4), e = 1e-6, A = mZ(4, 4), B = mZ(4, 1);
  for (let j = 0; j < 4; j++) { z.fill(0); z[j] = e; pdF(z, 0, 0, f1); z[j] = -e; pdF(z, 0, 0, f0); for (let i = 0; i < 4; i++) A[i][j] = (f1[i] - f0[i]) / (2 * e); }
  z.fill(0); pdF(z, e, 0, f1); pdF(z, -e, 0, f0); for (let i = 0; i < 4; i++) B[i][0] = (f1[i] - f0[i]) / (2 * e);
  return { A, B };
}
const pConv = (a, b) => { const c = new Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => (c[i + j] += x * y))); return c; };
// Аккерманы томьёо: K = [0 … 0 1]·W_c⁻¹·φ(A); poly — [1, a1, …, an]
function acker(A, B, poly) {
  const n = A.length, cols = [B]; for (let i = 1; i < n; i++) cols.push(mMul(A, cols[i - 1]));
  const Wc = mZ(n, n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) Wc[i][j] = cols[j][i][0];
  const Wi = mInv(Wc); if (!Wi) return null;
  let Ph = mZ(n, n); for (let k = 0; k <= n; k++) Ph = mAdd(mMul(Ph, A), mSc(mI(n), poly[k])); // Хорнер: φ(A)
  return [mMul(Wi, Ph)[n - 1]];
}
// дискрет LQR: DARE-г давхарлах (SDA) аргаар; K = (R + BᵀPB)⁻¹BᵀPA
function dlqr(A, B, Q, R) {
  const n = A.length; let Ak = A.map((r) => r.slice()), G = mSc(mMul(B, mT(B)), 1 / R), H = Q.map((r) => r.slice());
  for (let it = 0; it < 80; it++) {
    const W = mInv(mAdd(mI(n), mMul(G, H))); if (!W) return null;
    const AW = mMul(Ak, W), Hn = mAdd(H, mMul(mMul(mT(Ak), H), mMul(W, Ak))); G = mAdd(G, mMul(mMul(AW, G), mT(Ak))); Ak = mMul(AW, Ak);
    let d = 0, s = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { d += Math.abs(Hn[i][j] - H[i][j]); s += Math.abs(Hn[i][j]); } H = Hn;
    if (!Number.isFinite(s)) return null; if (d <= 1e-11 * s) break;
  }
  const BtP = mMul(mT(B), H), S = R + mMul(BtP, B)[0][0]; return mSc(mMul(BtP, A), 1 / S);
}
// бодит шугаман систем шийдэх (Гаусс, мөрийн сонголттой)
function solveR(M, b) {
  const n = M.length, a = M.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r; const t = a[c]; a[c] = a[p]; a[p] = t; const d = a[c][c]; if (!(Math.abs(d) > 1e-300)) return null;
    for (let r = c + 1; r < n; r++) { const f = a[r][c] / d; if (f) for (let j = c; j <= n; j++) a[r][j] -= f * a[c][j]; } }
  const x = new Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = a[i][n]; for (let j = i + 1; j < n; j++) s -= a[i][j] * x[j]; x[i] = s / a[i][i]; } return x;
}
// хянагчийн зохиолт ба шинжилгээ: o = {ctrl, ts (с), des, lqx, lqt, lr, s1, w1, s2, w2, kpt, kdt, kit, kpx, kdx}
function pdDesign(o, AB) {
  const { A, B } = AB, Ts = o.ts, { Ad, Bd } = c2d(A, B, Ts); let K = null, Aa = Ad, Ba = Bd;
  if (o.ctrl === "pid" && !(o.kit > 0)) K = [[-o.kpx, -o.kdx, -o.kpt, -o.kdt]];
  else if (o.ctrl === "pid") {
    Aa = mZ(5, 5); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) Aa[i][j] = Ad[i][j]; Aa[4][2] = Ts; Aa[4][4] = 1; Ba = Bd.map((r) => [r[0]]).concat([[0]]);
    K = [[-o.kpx, -o.kdx, -(o.kpt + o.kit * Ts), -o.kdt, -o.kit]];
  } else if (o.ctrl === "pole") {
    if (o.des === "c") K = acker(A, B, pConv([1, 2 * o.s1, o.s1 * o.s1 + o.w1 * o.w1], [1, 2 * o.s2, o.s2 * o.s2 + o.w2 * o.w2]));
    else { const q = (s, w) => [1, -2 * Math.exp(-s * Ts) * Math.cos(w * Ts), Math.exp(-2 * s * Ts)]; K = acker(Ad, Bd, pConv(q(o.s1, o.w1), q(o.s2, o.w2))); }
  } else {
    const Q = mZ(4, 4); Q[0][0] = 10 ** o.lqx; Q[1][1] = 1e-3; Q[2][2] = 10 ** o.lqt; Q[3][3] = 1e-3; const R = 10 ** o.lr;
    if (o.des === "c") { const c = c2d(A, B, 1e-4); K = dlqr(c.Ad, c.Bd, Q, R); } else K = dlqr(Ad, Bd, Q, R);
  }
  if (!K || !K[0].every(Number.isFinite)) return { ok: false, Ts };
  const n = Aa.length, BK = mMul(Ba, K), rhoK = (k) => specRad(mAdd(Aa, BK, -k)), ev = roots(charpoly(mAdd(Aa, BK, -1))), rho = Math.max(...ev.map(([a, b]) => Math.hypot(a, b)));
  // өсгөлтийн нөөц: тогтвортой байх k-ийн завсар [k_lo, k_hi] (u = −k·K·z)
  let klo = NaN, khi = NaN;
  if (rho < 1) {
    const bis = (u, s) => { for (let i = 0; i < 16; i++) { const m = Math.sqrt(u * s); if (rhoK(m) < 1) s = m; else u = m; } return s; };
    let a = 1; while (a > 1e-3 && rhoK(a / 1.6) < 1) a /= 1.6; klo = a > 1e-3 ? bis(a / 1.6, a) : 0;
    let b = 1; while (b < 1e3 && rhoK(b * 1.6) < 1) b *= 1.6; khi = b < 1e3 ? bis(b * 1.6, b) : Infinity;
  }
  // нээлттэй гогцоо L(z) = K(zI − A)⁻¹B, z = e^{jωTs}
  const NW = 160, w0 = 0.1, w1 = Math.PI / Ts * 0.98, W = [], Mg = [], Ph = []; let pm = Infinity, wc = NaN, prev = null;
  for (let i = 0; i < NW; i++) {
    const w = w0 * (w1 / w0) ** (i / (NW - 1)), zr = Math.cos(w * Ts), zi = Math.sin(w * Ts), Mx = mZ(2 * n, 2 * n), rhs = new Array(2 * n).fill(0);
    for (let r = 0; r < n; r++) { for (let c = 0; c < n; c++) { const v = (r === c ? zr : 0) - Aa[r][c]; Mx[r][c] = v; Mx[r + n][c + n] = v; } Mx[r][r + n] = -zi; Mx[r + n][r] = zi; rhs[r] = Ba[r][0]; }
    const v = solveR(Mx, rhs); if (!v) continue; let Lr = 0, Li = 0; for (let r = 0; r < n; r++) { Lr += K[0][r] * v[r]; Li += K[0][r] * v[r + n]; }
    const mg = 20 * Math.log10(Math.max(1e-9, Math.hypot(Lr, Li))); let ph = Math.atan2(Li, Lr) * R2D; if (Ph.length) { while (ph - Ph[Ph.length - 1] > 180) ph -= 360; while (ph - Ph[Ph.length - 1] < -180) ph += 360; }
    if (prev && (prev[1] > 0) !== (mg > 0)) { const t = prev[1] / (prev[1] - mg), p = prev[2] + t * (ph - prev[2]), pw = ((p % 360) + 540) % 360 - 180, m = 180 - Math.abs(pw); if (m < pm) { pm = m; wc = prev[0] * (w / prev[0]) ** t; } }
    prev = [w, mg, ph]; W.push(w); Mg.push(mg); Ph.push(ph);
  }
  return { ok: true, Ts, K, Aa, Ba, Ad, Bd, ev, rho, klo, khi, pm, wc, W, Mg, Ph, n };
}
// хянагч (Ts тутамд): D — зохиолт + {ctrl, kpt…, umax}; c — {q, xp, tp, init, on, u, sat}; нүүдэл — хэмжилт (тоон квантчлал, ялгаврын хурд)
function pdCtl(D, c, z, r, noise, rnd) {
  const Ts = D.Ts; let xm = z[0], vm = z[1], tm = z[2], wm = z[3];
  if (noise) { const xq = Math.round(z[0] / PD.qx) * PD.qx + 2e-5 * rnd.g(), tq = Math.round(z[2] / PD.qth) * PD.qth;
    vm = c.init ? (xq - c.xp) / Ts : 0; wm = c.init ? (tq - c.tp) / Ts : 0; c.xp = xq; c.tp = tq; c.init = 1; xm = xq; tm = tq; }
  if (Math.abs(z[2]) > 35 * D2R) c.on = 0;
  if (!c.on || !D.ok) { c.u = 0; c.sat = 0; return; }
  let u;
  if (D.ctrl === "pid") { c.q = clamp(c.q + Ts * tm, -0.5, 0.5); u = D.kpt * tm + D.kdt * wm + D.kit * c.q + D.kpx * (xm - r) + D.kdx * vm; }
  else { const K = D.K[0]; u = -(K[0] * (xm - r) + K[1] * vm + K[2] * tm + K[3] * wm); }
  c.sat = Math.abs(u) > D.umax ? 1 : 0; c.u = clamp(u, -D.umax, D.umax);
}
// офлайн шугаман бус симуляц: θ₀-оос T секунд; амжилттай эсэх
function pdTrial(D, th0, T, noise, seed) {
  const z = new Float64Array([0, 0, th0, 0]), c = { q: 0, xp: 0, tp: 0, init: 0, on: 1, u: 0, sat: 0 }, k = pdBuf(), rnd = rng(seed), nT = Math.round(D.Ts / PD.h), N = Math.round(T / PD.h); let xmax = 0;
  for (let i = 0; i < N; i++) { if (i % nT === 0) pdCtl(D, c, z, 0, noise, rnd); pdRK(z, c.u, 0, PD.h, k); xmax = Math.max(xmax, Math.abs(z[0])); if (!c.on || xmax > PD.xl) return { ok: false, xmax }; }
  return { ok: Math.abs(z[2]) < 1 * D2R && Math.abs(z[3]) < 0.1 && Math.abs(z[0]) < 0.05, xmax };
}

const sci = (v) => (v >= 1000 || v < 0.01 ? v.toExponential(0).replace("e+", "e") : String(+v.toPrecision(2)));
M.pend = (X) => {
  const P = X.p, TY = 7.5, CB = TY + 0.55, PV = 0.95, AB = pdLin(), z = new Float64Array(4), kb = pdBuf(), C = { q: 0, xp: 0, tp: 0, init: 0, on: 0, u: 0, sat: 0 };
  const OL = roots(charpoly(AB.A)).map(([a]) => a).sort((a, b) => b - a), ust = { box: null }, NT = 240;
  let D = null, dirty = true, dAge = 1, S = null, R = null, reg = null, regRes = null, rnd = rng(1), seed = newSeed(), monKey = "", uiKeys = {}, dId = 0;
  const gUI = gate(4), gMon = gate(5), gP = gate(20), gD = gate(8);
  /* ---- 3D: ширээ, төмөр зам, бүс, тэрэг, дүүжин ---- */
  X.add(X.box(14, 0.4, 5, "#64748b", { m: 0.3, r: 0.5 }), 0, TY - 0.4, 0);
  inst(X, new T.BoxGeometry(0.4, TY - 0.4, 0.4).translate(0, (TY - 0.4) / 2, 0), X.mat("#334155", { m: 0.4 }), [[-6.6, 0, -2.2], [-6.6, 0, 2.2], [6.6, 0, -2.2], [6.6, 0, 2.2]]);
  X.tag(X.add(X.box(12.4, 0.35, 1.0, "#cbd5e1", { m: 0.6, r: 0.35 }), 0, TY, 0), "Хөнгөн цагаан профиль төмөр зам, 2 чиглүүр; ажлын ход ±45 см");
  [-0.3, 0.3].forEach((zz) => X.add(cylX(X, 0.06, 12.0, "#e5e7eb", { m: 0.9, r: 0.2 }), 6.0, TY + 0.47, zz));
  [-1, 1].forEach((sg) => { X.add(X.box(0.3, 0.9, 1.0, "#334155", { m: 0.4 }), sg * 5.45, TY + 0.35, 0); X.add(X.box(0.12, 0.5, 0.7, "#111827", { r: 0.9 }), sg * 5.24, TY + 0.55, 0); });
  X.tag(X.g.children[X.g.children.length - 1], "Хязгаарлагч (резин дэр): тэрэг ±45 см-ээс хэтрэхэд цохилт");
  const pulM = X.mat("#475569", { m: 0.7, r: 0.3 }), pul = [-5.85, 5.85].map((x) => { const p = X.cyl(0.18, 0.18, 0.3, pulM); p.rotation.x = Math.PI / 2; p.position.set(x, TY + 0.6, -0.55 - 0.15); X.g.add(p); return p; });
  [TY + 0.78, TY + 0.42].forEach((y) => X.add(X.box(11.7, 0.04, 0.22, "#111827", { r: 0.8 }), 0, y - 0.02, -0.7));
  const mot = X.box(0.8, 0.8, 0.8, "#1f2937", { m: 0.4, r: 0.4 }); X.add(mot, 5.85, TY + 0.2, -1.4); X.add(X.cyl(0.2, 0.2, 0.3, "#0ea5e9", { r: 0.4 }), 5.85, TY + 1.0, -1.4);
  X.tag(mot, "Тогтмол гүйдлийн хөдөлгүүр + шүдтэй бүс (r = 20 мм), ±12 В: F = 1.25·u − 3.125·ẋ (Н)");
  const cart = new T.Group(); X.add(cart, 0, CB, 0); cart.add(X.rbox(1.4, 0.5, 1.0, 0.06, "#2563eb", { r: 0.4 }));
  inst(X, new T.CylinderGeometry(0.12, 0.12, 0.12, 16).rotateX(Math.PI / 2), X.mat("#111827", { r: 0.7 }), [[-0.45, 0, -0.42], [0.45, 0, -0.42], [-0.45, 0, 0.42], [0.45, 0, 0.42]], null, cart);
  cart.add(at(X.box(0.3, 0.45, 0.3, "#475569", { m: 0.5 }), 0, 0.5, 0)); cart.add(at(X.box(0.3, 0.1, 0.24, "#f59e0b"), 0, 0.25, -0.62));
  const enc = X.cyl(0.16, 0.16, 0.22, "#0f172a", { r: 0.4 }); enc.rotation.x = Math.PI / 2; enc.position.set(0, PV, -0.36); cart.add(enc);
  X.tag(cart.children[0], "Тэрэг M = 0.5 кг, бүсэнд бэхлэгдсэн; тэрэгний энкодер 0.05 мм, дүүжингийн энкодер 4096 имп/эрг");
  const pend = new T.Group(); pend.position.set(0, PV, 0); cart.add(pend);
  const hub = X.cyl(0.13, 0.13, 0.3, "#94a3b8", { m: 0.8 }); hub.rotation.x = Math.PI / 2; hub.position.z = -0.12; pend.add(hub);
  const rodM = own(X, "#e5e7eb", { m: 0.85, r: 0.25 }), rod = X.cyl(0.07, 0.07, 6.0, rodM); pend.add(rod); pend.add(at(X.sphere(0.12, "#dc2626", { r: 0.4 }), 0, 6.0, 0));
  X.tag(rod, "Дүүжин: жигд саваа m = 0.2 кг, урт 2l = 0.6 м, J = 0.006 кг·м²; θ = 0 — дээш босоо (тогтворгүй тэнцвэр)");
  // оройн мөр
  const trP = new Float32Array(NT * 3), trG = new T.BufferGeometry(); trG.setAttribute("position", new T.BufferAttribute(trP, 3)); trG.setDrawRange(0, 0);
  const trace = new T.Line(trG, new T.LineBasicMaterial({ color: X.col("#f97316"), transparent: true, opacity: 0.85 })); trace.frustumCulled = false; X.g.add(trace); let trN = 0;
  // түлхэлтийн сум
  const push = new T.Group(), puM = own(X, "#dc2626", { e: "#dc2626", ei: 0.5 }); push.add(at(cylX(X, 0.06, 0.8, puM), -0.35, 0, 0)); { const cn = X.cyl(0, 0.18, 0.35, puM); cn.rotation.z = -Math.PI / 2; cn.position.x = -0.35; push.add(cn); }
  X.g.add(push); push.visible = false;
  // шугам (см) — төмөр замын урд талд
  const [rcv, rc] = canvas(1024, 40); rc.fillStyle = "#f8fafc"; rc.fillRect(0, 0, 1024, 40);
  for (let cm = -45; cm <= 45; cm++) { const X0 = 512 + cm * 1024 / 92; rc.fillStyle = "#0f172a"; rc.fillRect(X0 - 1, 0, 2, cm % 10 === 0 ? 18 : cm % 5 === 0 ? 12 : 7); if (cm % 10 === 0) txt(rc, String(cm), X0, 29, { f: F(16, 800), a: "center" }); }
  const rTex = ctex(rcv), ruler = new T.Mesh(new T.PlaneGeometry(9.2, 0.36), new T.MeshBasicMaterial({ map: rTex, toneMapped: false })); ruler.position.set(0, TY + 0.18, 0.505); X.g.add(ruler); X.tag(ruler, "Хуваарь, см");
  // хянагчийн дэлгэц
  X.add(X.box(0.2, 11.0, 0.2, "#334155", { m: 0.5 }), -5.4, 0, -2.85);
  const mon = X.screen(4.6, 2.9, { px: 512, bg: "#0b1220" }); mon.mesh.position.set(-5.4, 12.3, -2.7); X.g.add(mon.mesh); X.tag(mon.mesh, "Хянагчийн шинжилгээ: нээлттэй гогцоо L(e^{jωTs}) = K(zI − A)⁻¹B-ийн Боде ба z-хавтгай дахь туйлууд");
  /* ---- зохиолт ---- */
  function opts() {
    return { ctrl: P.ctrl || "lqr", ts: (+P.ts || 5) / 1000, des: P.des || "d", lqx: +P.lqx, lqt: +P.lqt, lr: +P.lr, s1: +P.s1, w1: +P.w1, s2: +P.s2, w2: +P.w2, kpt: +P.kpt, kdt: +P.kdt, kit: +P.kit, kpx: +P.kpx, kdx: +P.kdx };
  }
  function design() {
    const o = opts(), d = pdDesign(o, AB); Object.assign(d, { ctrl: o.ctrl, des: o.des, kpt: o.kpt, kdt: o.kdt, kit: o.kit, kpx: o.kpx, kdx: o.kdx, umax: +P.umax || 12 }); D = d; dirty = false; dId++; monKey = ""; uiKeys = {}; liveUI();
  }
  const sOf = (q) => { const r = Math.hypot(q[0], q[1]); return [Math.log(Math.max(r, 1e-12)) / D.Ts, Math.atan2(q[1], q[0]) / D.Ts]; };
  const ctlName = () => ({ lqr: "LQR", pole: "Туйл байрл.", pid: "PID + PD" })[D ? D.ctrl : "lqr"];
  const desName = () => D && D.ctrl !== "pid" ? (D.des === "c" ? "тасралтгүй → ZOH" : "дискрет") : "шууд өсгөлт";
  /* ---- туршилт ба хэмжилт ---- */
  function newRun(k, extra) { R = Object.assign({ k, t0: S.t, thMax: 0, xMin: z[0], xMax: z[0], uMax: 0, nS: 0, nSat: 0, iae: 0, ok: 0, tOk: NaN }, extra || {}); }
  function onSample() {
    if (!R) return; const th = Math.abs(z[2]); R.thMax = Math.max(R.thMax, th); R.xMin = Math.min(R.xMin, z[0]); R.xMax = Math.max(R.xMax, z[0]); R.uMax = Math.max(R.uMax, Math.abs(C.u)); R.nS++; R.nSat += C.sat; R.iae += th * D.Ts;
    const good = th < 0.5 * D2R && Math.abs(z[0] - S.r) < 0.01 && Math.abs(z[1]) < 0.02;
    if (good) { if (Number.isNaN(R.tOk)) R.tOk = S.t - R.t0; } else R.tOk = NaN;
    const el = S.t - R.t0; if (!C.on || (!Number.isNaN(R.tOk) && el - R.tOk > 1.0) || el > 10) finishRun();
  }
  function finishRun() {
    const r = R; R = null; const fell = !C.on, ts = Number.isNaN(r.tOk) ? NaN : r.tOk, sat = r.nS ? r.nSat / r.nS * 100 : 0, cm = (v) => nf(v * 100, 1);
    const nm = r.k === "start" ? `Эхлэл θ₀ = ${nf(r.th0 * R2D, 1)}°` : r.k === "push" ? `Түлхэлт ${nf(r.imp * 1000, 0)} мН·с` : `Тэрэг ${cm(r.r0)} → ${cm(r.r1)} см`;
    const xs = r.k === "move" ? `доош ${cm(Math.max(0, r.r1 > r.r0 ? r.r0 - r.xMin : r.xMax - r.r0))} см (min. фаз)` : `x ${cm(r.xMin)} … ${cm(r.xMax)} см`;
    const verdict = fell ? "УНАВ" : Number.isNaN(ts) ? "тогтоогүй (хэлбэлзэл / гүйлт)" : sat > 20 ? "тогтворжсон, ханалт их" : "тогтворжсон";
    X.row([nm, ctlName(), `Ts ${nf(D.Ts * 1000, 0)} мс, ${desName()}${P.noise ? ", шуугиантай" : ""}`, `${nf(r.thMax * R2D, 2)}°`, xs, `${nf(r.uMax, 1)} В (${nf(sat, 0)} %)`, Number.isNaN(ts) ? "—" : `${nf(ts, 2)} с`, verdict]);
    X.result(`<b>${esc(nm)}</b> — ${ctlName()}, Ts = ${nf(D.Ts * 1000, 0)} мс: θ_max = <b>${nf(r.thMax * R2D, 2)}°</b>, тэрэг ${xs}, u_max = ${nf(r.uMax, 1)} В (ханалтанд ${nf(sat, 0)} % хугацаа), ∫|θ|dt = ${nf(r.iae * R2D, 2)} °·с, тогтох хугацаа <b>${Number.isNaN(ts) ? "—" : nf(ts, 2) + " с"}</b>. ${fell ? "<b style='color:#b91c1c'>Дүүжин 35°-аас хэтэрч унав — хянагчийн өсгөлт, ханалт, дээжлэлтийн хугацааг шалга.</b>" : r.k === "move" ? "Тэрэг эхлээд эсрэг тийш хөдөлдөг — дүүжин бол <b>минимал бус фазын</b> систем (баруун хагас хавтгайд тэг)." : ""}`);
    if (D.ctrl === "lqr") X.step(1); if (D.ctrl === "pole") X.step(2); if (D.ctrl === "pid") X.step(3); if (D.Ts >= 0.02) X.step(4); if (r.k === "push" && !fell) X.step(5);
  }
  function start() {
    if (!D || !D.ok) { X.note("Хянагчийн зохиолт амжилтгүй — параметрийг өөрчил", true); return; }
    const th0 = clamp(+P.th0, 0, 30) * D2R; z[0] = 0; z[1] = 0; z[2] = th0; z[3] = 0; Object.assign(C, { q: 0, init: 0, on: 1, u: 0, sat: 0 }); S.r = 0; S.fell = 0; trN = 0;
    newRun("start", { th0 }); X.step(0);
  }
  function regTick() {
    const G = reg; if (!G) return;
    const th = G.bis ? (G.lo + G.hi) / 2 : G.list[G.i], r = pdTrial(G.D, th * D2R, 4, !!P.noise, 7);
    if (!G.bis) { if (r.ok) { G.lo = th; G.i++; if (G.i >= G.list.length) return finishReg(G.lo, true); } else { G.hi = th; G.bis = 1; G.n = 0; if (G.lo === 0) return finishReg(0, false); } }
    else { if (r.ok) G.lo = th; else G.hi = th; if (++G.n >= 5) return finishReg(G.lo, false); }
    monKey = "";
  }
  function finishReg(th, capped) {
    reg = null; const Fm = PD.Kf * (+P.umax || 12), ts = Math.atan(Fm / ((PD.M + PD.m) * GW)) * R2D; regRes = { th, capped, ts };
    X.row(["Тогтворжилтын муж", ctlName(), `Ts ${nf(D.Ts * 1000, 0)} мс, u_max ${+P.umax || 12} В`, `θ₀_max ${capped ? "≥ " : "≈ "}${nf(th, 1)}°`, "x₀ = 0, 4 с", `онол: ${nf(ts, 0)}° (статик)`, "—", th >= 15 ? "өргөн муж" : th >= 6 ? "дунд" : "нарийн муж"]);
    X.result(`<b>Тогтворжилтын муж</b> (шугаман бус загвар, ханалт ±${+P.umax || 12} В, хязгаарлагч ±45 см): эхний өнцөг <b>θ₀ ${capped ? "≥" : "≈"} ${nf(th, 1)}°</b>-аас дүүжинг босгож чадна. Статик хязгаар tan θ = F_max/((M + m)·g) ⇒ ${nf(ts, 0)}° — бодит муж нь хөдөлгүүрийн эсрэг ЦХХ, тэргэнцрийн ход, хянагчийн өсгөлтөөс шалтгаалан бага. Хэт хурдан туйл (их өсгөлт) ханалтанд орж мужийг нарийсгадаг.`);
    X.step(6); monKey = ""; liveUI(); X.sync();
  }
  /* ---- дүрслэл ---- */
  function draw() {
    const x = z[0] * 10, th = z[2]; cart.position.x = x; pend.rotation.z = -th; pul.forEach((p) => (p.rotation.y = -x / 0.18));
    const tx = x + 6 * Math.sin(th), ty = CB + PV + 6 * Math.cos(th);
    if (trN < NT) trN++; else trP.copyWithin(0, 3); const j = (trN - 1) * 3; trP[j] = tx; trP[j + 1] = ty; trP[j + 2] = 0.05; trG.attributes.position.needsUpdate = true; trG.setDrawRange(0, trN);
    push.visible = S.pushV > 0; if (push.visible) { push.position.set(tx - 0.15 * S.pushD, ty - 0.2, 0); push.rotation.y = S.pushD > 0 ? 0 : Math.PI; }
    rodM.color.setHex(!C.on ? 0x9ca3af : C.sat ? 0xfca5a5 : 0xe5e7eb);
  }
  function drawMon() {
    const key = `${dId}|${reg ? reg.i + "," + (reg.n || 0) : ""}|${regRes ? regRes.th : ""}`; if (key === monKey || !D) return; monKey = key;
    mon.set((c, W, H) => {
      if (!D.ok || D.W.length < 2) { txt(c, "Зохиолт амжилтгүй", 20, 40, { f: F(24, 800), c: "#fca5a5" }); return; }
      const lw = Math.log10(D.W[0]), hw = Math.log10(D.W[D.W.length - 1]), bw = 300;
      txt(c, `L(e^{jωTs}) · ${ctlName()} · Ts ${nf(D.Ts * 1000, 0)} мс`, 12, 18, { f: F(17, 800), c: "#e2e8f0" });
      const A1 = axes(c, 52, 38, bw - 60, 96, [lw, hw], [-40, 40], { nx: 3, ny: 4, yl: (v) => v.toFixed(0), tc: "#94a3b8" });
      curve(c, D.W.length, (i) => Math.log10(D.W[i]), (i) => clamp(D.Mg[i], -40, 40), A1.fx, A1.fy, "#60a5fa", 2.5);
      c.strokeStyle = "rgba(255,255,255,0.35)"; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(52, A1.fy(0)); c.lineTo(bw - 8, A1.fy(0)); c.stroke(); c.setLineDash([]);
      const pLo = Math.min(-360, Math.floor(Math.min(...D.Ph) / 90) * 90), pHi = Math.max(0, Math.ceil(Math.max(...D.Ph) / 90) * 90);
      const A2 = axes(c, 52, 160, bw - 60, 96, [lw, hw], [pLo, pHi], { nx: 3, ny: 2, yl: (v) => v.toFixed(0), xl: (v) => "10^" + v.toFixed(1), tc: "#94a3b8" });
      curve(c, D.W.length, (i) => Math.log10(D.W[i]), (i) => D.Ph[i], A2.fx, A2.fy, "#f87171", 2.5);
      txt(c, "дБ", 6, 50, { f: F(16, 700), c: "#60a5fa" }); txt(c, "φ°", 10, 172, { f: F(16, 700), c: "#f87171" });
      // z-хавтгай
      // z-хавтгай: туйлууд z = 1 орчим бөөгнөрвөл томруулна
      const cx = bw + (W - bw) / 2, cy = 150, rr = (W - bw) / 2 - 14, md = Math.max(...D.ev.map((q) => Math.hypot(q[0] - 1, q[1]))), zoom = md < 0.5, hr = zoom ? Math.max(0.02, md * 1.35) : 1.25, zc = zoom ? 1 - md * 0.55 : 0, sc = rr / hr;
      const mx = (v) => cx + (v - zc) * sc, my = (v) => cy - v * sc; c.save(); c.beginPath(); c.rect(cx - rr - 8, cy - rr - 8, 2 * rr + 16, 2 * rr + 16); c.clip();
      c.strokeStyle = "#64748b"; c.lineWidth = 1.5; c.beginPath(); c.arc(mx(0), my(0), sc, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(cx - rr - 8, cy); c.lineTo(cx + rr + 8, cy); if (Math.abs(zc) < hr) { c.moveTo(mx(0), cy - rr - 8); c.lineTo(mx(0), cy + rr + 8); } c.stroke(); c.lineWidth = 3;
      for (const q of D.ev) { const px = mx(q[0]), py = my(q[1]); c.strokeStyle = Math.hypot(q[0], q[1]) < 1 ? "#4ade80" : "#f87171"; c.beginPath(); c.moveTo(px - 6, py - 6); c.lineTo(px + 6, py + 6); c.moveTo(px + 6, py - 6); c.lineTo(px - 6, py + 6); c.stroke(); }
      c.restore(); txt(c, zoom ? `z-хавтгай (×${nf(1.25 / hr, 0)}, z = 1 орчим)` : "z-хавтгай", cx, 22, { f: F(16, 800), c: "#e2e8f0", a: "center" }); txt(c, `ρ = ${nf(D.rho, 4)}`, cx, H - 50, { f: FM(18), c: D.rho < 1 ? "#4ade80" : "#f87171", a: "center" });
      txt(c, `PM ${Number.isFinite(D.pm) ? nf(D.pm, 0) + "°" : "—"} · GM ${Number.isFinite(D.klo) ? nf(20 * Math.log10(Math.max(D.klo, 1e-9)), 1) : "—"}…${Number.isFinite(D.khi) ? "+" + nf(20 * Math.log10(D.khi), 1) : "∞"} дБ`, 12, H - 22, { f: FM(17), c: "#fde047" });
      if (reg) txt(c, `Муж: ${reg.bis ? nf((reg.lo + reg.hi) / 2, 1) : reg.list[reg.i]}°…`, cx, H - 22, { f: FM(17), c: "#a7f3d0", a: "center" });
      else if (regRes) txt(c, `θ₀max ${nf(regRes.th, 1)}°`, cx, H - 22, { f: FM(17), c: "#a7f3d0", a: "center" });
    });
  }
  /* ---- DOM: шинжилгээ, параметрийн харагдац ---- */
  const VIS = { lqr: ["lqx", "lqt", "lr", "des"], pole: ["s1", "w1", "s2", "w2", "des"], pid: ["kpt", "kdt", "kit", "kpx", "kdx"] }, ALLC = ["lqx", "lqt", "lr", "des", "s1", "w1", "s2", "w2", "kpt", "kdt", "kit", "kpx", "kdx"];
  function vis() {
    const sb = (ust.box && ust.box.closest(".lab-sb")) || document.querySelector(".lab-side"); if (!sb) return; const on = VIS[P.ctrl || "lqr"] || [];
    sb.querySelectorAll("[data-p]").forEach((el) => { const k = el.dataset.p; if (!ALLC.includes(k)) return; const w = el.closest(".lab-pr"); if (w) w.hidden = !on.includes(k); });
  }
  function renderUI() { uiMount(X, `<div style="display:grid;gap:4px;font-size:12.5px;line-height:1.5"><b>Хянагчийн шинжилгээ (ZOH, шугаман)</b><div data-an></div></div>`, () => {}, ust); uiKeys = {}; vis(); liveUI(); }
  function setHTML(q, html) { const el = ust.box && ust.box.querySelector(q); if (el && uiKeys[q] !== html) { uiKeys[q] = html; el.innerHTML = html; } }
  function liveUI() {
    if (!ust.box || !D) return;
    if (!D.ok) { setHTML("[data-an]", `<span style="color:#b91c1c">Зохиолт амжилтгүй (удирдагдах чанаргүй эсвэл Риккатийн тэгшитгэл нийлсэнгүй).</span>`); return; }
    const ks = D.K[0].map((v) => nf(v, 2)).join("; "), sp = D.ev.map(sOf).sort((a, b) => b[0] - a[0]).map(([a, b]) => `${nf(a, 2)}${Math.abs(b) > 1e-3 ? (b > 0 ? " + " : " − ") + "j" + nf(Math.abs(b), 2) : ""}`).join(", ");
    const gm = Number.isFinite(D.klo) ? `${nf(20 * Math.log10(Math.max(D.klo, 1e-9)), 1)} дБ … ${Number.isFinite(D.khi) ? "+" + nf(20 * Math.log10(D.khi), 1) + " дБ" : "∞"}` : "—";
    setHTML("[data-an]", `Нээлттэй туйл: ${OL.map((v) => nf(v, 2)).join(", ")} 1/с (тогтворгүй ${nf(OL[0], 2)})<br>K = [${ks}] ${D.ctrl === "pid" ? "(u = −K·[x−r, ẋ, θ, θ̇" + (D.K[0].length > 4 ? ", ∫θ" : "") + "])" : "(u = −K·[x−r, ẋ, θ, θ̇])"}<br>Хаалттай туйл s = ln z / Ts: ${sp}<br>` +
      `ρ = max|z| = <b style="color:${D.rho < 1 ? "#15803d" : "#b91c1c"}">${nf(D.rho, 4)} — ${D.rho < 1 ? "тогтвортой" : "ТОГТВОРГҮЙ"}</b><br>Өсгөлтийн нөөц: ${gm}; фазын нөөц: ${Number.isFinite(D.pm) ? nf(D.pm, 1) + "° @ " + nf(D.wc, 2) + " рад/с, хоцролтын нөөц " + nf(D.pm * D2R / D.wc * 1000, 0) + " мс" : "—"}`);
  }
  function chartCfg() { return { x: "t, с", y: "θ, ° · x, см · u, В", type: "line", series: [{ n: "θ, °", c: "#dc2626" }, { n: "x, см", c: "#2563eb" }, { n: "u, В", c: "#f59e0b" }] }; }
  const I = {
    title: "Тэргэнцэр дээрх урвуу дүүжин: шугаман бус загвар, PID, туйл байрлуулалт, LQR, дискретчлэл ба тогтворжилтын нөөц",
    goal: "Тогтворгүй объект — <b>урвуу дүүжин</b>-г тогтворжуулна: шугаман бус загварыг тэнцвэрийн цэгт <b>шугаманчилж</b> (A, B), ZOH-оор <b>дискретчилж</b>, <b>PID</b>, <b>туйл байрлуулалт</b> (Аккерман), <b>LQR</b> (Риккати) хянагч зохионо; хаалттай системийн туйл, <b>өсгөлт ба фазын нөөц</b>, <b>дээжлэлтийн хугацаа</b>, <b>ханалт</b>, шуугиан ба квантчлалын нөлөө, <b>тогтворжилтын муж</b>-ийг шалгана.",
    kit: ["Тэрэг (0.5 кг) ба шүдтэй бүсэн хөтлөгч, тогтмол гүйдлийн хөдөлгүүр ±12 В", "Дүүжин: жигд саваа 0.6 м, 0.2 кг, тэнхлэгийн энкодер 4096 имп/эрг", "Тэрэгний энкодер 0.05 мм, хязгаарлагч ±45 см", "Бодит хугацааны хянагч: Ts = 1…120 мс, ZOH, хүчдэлийн ханалт"],
    theory: "<p><b>Загвар</b> (θ = 0 — дээш): (M + m)ẍ + m·l·cos θ·θ̈ − m·l·sin θ·θ̇² = F − bẋ; m·l·cos θ·ẍ + (J + m·l²)θ̈ − m·g·l·sin θ = −cθ̇; F = K_f·u − K_b·ẋ. Тэнцвэрт шугаманчлахад нэг туйл баруун хагас хавтгайд (≈ +5.2 1/с).</p>" +
      "<p><b>Дискретчлэл (ZOH):</b> A_d = e^{A·Ts}, B_d = ∫₀^{Ts} e^{Aτ}dτ·B. <b>Туйл байрлуулалт:</b> K = [0 … 1]·W_c⁻¹·φ(A), W_c = [B, AB, A²B, A³B]; дискрет туйл z = e^{s·Ts}. <b>LQR:</b> J = Σ(zᵀQz + R·u²), K = (R + BᵀPB)⁻¹BᵀPA, P — дискрет Риккатийн тэгшитгэлийн шийд (давхарлах арга).</p>" +
      "<p><b>Нөөц:</b> L(z) = K(zI − A)⁻¹B, z = e^{jωTs}. Нээлттэй гогцоо тогтворгүй тул өсгөлтийн нөөц хоёр талтай (бууруулах ба өсгөх). Тасралтгүй LQR-д PM ≥ 60°; дээжлэлт нэмэгдэхэд ZOH-ийн хоцрогдол ≈ Ts/2 фазыг идэж, тасралтгүйгээр зохиосон хянагч тогтворгүй болно.</p>" +
      "<p><b>Минимал бус фаз:</b> тэргийг +x руу шилжүүлэхийн тулд эхлээд −x руу хөдөлж дүүжинг хазайлгана. <b>Ханалт:</b> F_max = K_f·u_max — хэт хурдан туйл ханалтанд орж тогтворжилтын мужийг нарийсгана.</p>",
    safety: "Бодит стенд дээр хязгаарлагч ба яаралтай зогсоолтыг шалгасны дараа л хянагчийг асаана. Дүүжин унах, тэрэг хязгаарлагч мөргөх үед гараа хөдөлгөөнт хэсгээс хол байлгана. Шинэ өсгөлтийг эхлээд жижиг хүчдэлийн хязгаартай туршина; бүс, дамарт хуруу, үс, хувцас оруулахгүй.",
    steps: ["Шугаман загвар (A, B) ба нээлттэй системийн тогтворгүй туйлыг уншина", "LQR-ийн Q, R-ыг өөрчилж хаалттай туйл, хариуг харьцуулна", "Туйл байрлуулалтаар хүссэн туйлыг өгч, хурдан туйлын ханалтыг ажиглана", "PID-ээр өнцгийг тогтворжуулж, тэрэгний байрлалын гогцооны үүргийг харна", "Дээжлэлтийн хугацааг өсгөж (дискрет ба тасралтгүй зохиолт) тогтворжилтын алдагдлыг харна", "Өсгөлт ба фазын нөөцийг уншиж, түлхэлтэд тэсвэрлэхийг шалгана", "Тогтворжилтын мужийг (θ₀_max) ханалтын хязгаартай харьцуулна"],
    params: [
      { k: "ctrl", n: "Хянагч", opts: [["lqr", "LQR (оновчтой төлөвийн эргэх холбоо)"], ["pole", "Туйл байрлуулалт (Аккерман)"], ["pid", "PID (өнцөг) + PD (тэрэгний байрлал)"]], v: "lqr" },
      { k: "ts", n: "Дээжлэлтийн хугацаа Ts", opts: [1, 5, 10, 20, 40, 80, 100, 120].map((v) => [v, `${v} мс`]), v: 5 },
      { k: "des", n: "Зохиолт", opts: [["d", "Дискрет загвараар (ZOH)"], ["c", "Тасралтгүйгээр зохиож дискретэд хэрэглэх"]], v: "d" },
      { k: "lqx", n: "LQR: q_x (тэрэгний байрлал)", min: -1, max: 4, step: 0.1, v: 2, fmt: (v) => sci(10 ** v) },
      { k: "lqt", n: "LQR: q_θ (өнцөг)", min: 0, max: 4, step: 0.1, v: 2, fmt: (v) => sci(10 ** v) },
      { k: "lr", n: "LQR: R (хүчдэлийн жин)", min: -3, max: 1, step: 0.1, v: -1, fmt: (v) => sci(10 ** v) },
      { k: "s1", n: "Туйл 1: σ₁ (s = −σ₁ ± jω₁)", u: "1/с", min: 0.5, max: 15, step: 0.5, v: 4 },
      { k: "w1", n: "Туйл 1: ω₁", u: "рад/с", min: 0, max: 10, step: 0.5, v: 2 },
      { k: "s2", n: "Туйл 2: σ₂", u: "1/с", min: 1, max: 30, step: 0.5, v: 8 },
      { k: "w2", n: "Туйл 2: ω₂", u: "рад/с", min: 0, max: 15, step: 0.5, v: 4 },
      { k: "kpt", n: "PID: K_p,θ", u: "В/рад", min: 0, max: 200, step: 1, v: 60 },
      { k: "kdt", n: "PID: K_d,θ", u: "В·с/рад", min: 0, max: 20, step: 0.2, v: 6 },
      { k: "kit", n: "PID: K_i,θ", u: "В/(рад·с)", min: 0, max: 100, step: 1, v: 0 },
      { k: "kpx", n: "PD: K_p,x", u: "В/м", min: 0, max: 100, step: 1, v: 10 },
      { k: "kdx", n: "PD: K_d,x", u: "В·с/м", min: 0, max: 60, step: 0.5, v: 12 },
      { k: "umax", n: "Хүчдэлийн хязгаар (ханалт)", opts: [[6, "±6 В"], [12, "±12 В"], [24, "±24 В"]], v: 12 },
      { k: "noise", n: "Энкодерын квантчлал ба шуугиан (хурдыг ялгавраар)", bool: true, v: false },
      { k: "th0", n: "Эхний өнцөг θ₀", u: "°", min: 0, max: 30, step: 0.5, v: 5 },
      { k: "imp", n: "Түлхэлтийн импульс", u: "мН·с", min: 5, max: 120, step: 5, v: 30 },
      { k: "tx", n: "Хугацааны масштаб", opts: [[1, "×1 (бодит)"], [0.25, "×0.25 (удаашруулсан)"]], v: 1 },
    ],
    actions: [{ k: "start", n: "Эхлүүлэх (θ₀-оос)", icon: "play", pri: true }, { k: "push", n: "Түлхэх", icon: "zap" }, { k: "move", n: "Тэрэг 0 ↔ 20 см", icon: "shuffle" }, { k: "region", n: "Тогтворжилтын муж", icon: "timer" },
      { k: "stop", n: "Хянагч унтраах / асаах", icon: "stop" }, { k: "rec", n: "Шинжилгээ бүртгэх", icon: "rec" }],
    chart: chartCfg(),
    cols: ["Туршилт", "Хянагч", "Ts · зохиолт", "θ_max", "Тэрэг", "u_max (ханалт)", "t_s", "Дүгнэлт"],
    view: { pos: [0.8, 12.6, 19.5], target: [0.3, 10.2, -0.5] },
    reset() { S = { t: 0, acc: 0, k: 0, r: 0, fell: 0, pushT: 0, pushF: 0, pushV: 0, pushD: 1 }; R = null; reg = null; regRes = null; rnd = rng(seed); z[0] = 0; z[1] = 0; z[2] = 0; z[3] = 0; Object.assign(C, { q: 0, xp: 0, tp: 0, init: 0, on: 0, u: 0, sat: 0 }); trN = 0;
      design(); renderUI(); X.result(null); start(); draw(); drawMon(); },
    onParam(k) {
      if (!S) return;
      if (k === "ctrl") vis();
      if (k === "noise" || k === "th0" || k === "imp" || k === "tx") { if (k === "noise") rnd = rng(seed); return; }
      dirty = true; if (k === "umax" && D) D.umax = +P.umax || 12;
    },
    onAction(k) {
      if (!S) return;
      if (k === "start") { if (dirty) design(); start(); }
      else if (k === "push") { if (!C.on) { X.note("Эхлээд хянагчийг ажиллуулна («Эхлүүлэх»)", true); return; } S.pushD = -S.pushD; S.pushF = S.pushD * (+P.imp || 30) / 1000 / 0.02; S.pushT = 0.02; S.pushV = 0.4; newRun("push", { imp: (+P.imp || 30) / 1000 }); }
      else if (k === "move") { if (!C.on) { X.note("Эхлээд хянагчийг ажиллуулна («Эхлүүлэх»)", true); return; } const r0 = S.r; S.r = Math.abs(S.r) < 0.01 ? 0.2 : 0; newRun("move", { r0, r1: S.r }); }
      else if (k === "region") { if (reg) { X.note("Муж тооцоологдож байна", true); return; } if (dirty) design(); if (!D.ok || D.rho >= 1) { X.note("Хянагч тогтворгүй — эхлээд тогтвортой зохиолт хийнэ", true); return; } reg = { D: Object.assign({}, D), list: [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32], i: 0, lo: 0, hi: 0, bis: 0, n: 0 }; regRes = null; X.note("Тогтворжилтын муж: θ₀ = 2°, 4°, … — шугаман бус симуляц"); }
      else if (k === "stop") { C.on = C.on ? 0 : 1; if (C.on) { C.q = 0; C.init = 0; } X.note(C.on ? "Хянагч асав" : "Хянагч унтарлаа — дүүжин унана", !C.on); }
      else if (k === "rec") { if (dirty) design(); if (!D.ok) return; X.row(["Шинжилгээ", ctlName(), `Ts ${nf(D.Ts * 1000, 0)} мс, ${desName()}`, `ρ ${nf(D.rho, 4)}`, `K [${D.K[0].map((v) => nf(v, 1)).join("; ")}]`, `GM ${Number.isFinite(D.klo) ? nf(20 * Math.log10(Math.max(D.klo, 1e-9)), 1) : "—"}/${Number.isFinite(D.khi) ? "+" + nf(20 * Math.log10(D.khi), 1) : "∞"} дБ`, `PM ${Number.isFinite(D.pm) ? nf(D.pm, 1) + "°" : "—"}`, D.rho < 1 ? "тогтвортой" : "ТОГТВОРГҮЙ"]); X.step(0); X.step(5); }
    },
    tick(dt) {
      if (!S) return; dt = Math.min(0.05, dt);
      if (dirty && gD(dt)) design();
      if (reg) regTick();
      if (D) { S.acc += dt * (+P.tx || 1); const nT = Math.max(1, Math.round(D.Ts / PD.h));
        while (S.acc >= PD.h) { S.acc -= PD.h;
          if (S.k % nT === 0) { const was = C.on; pdCtl(D, C, z, S.r, !!P.noise, rnd); if (was && !C.on && !S.fell) { S.fell = 1; X.note("Дүүжин 35°-аас хэтэрч унав — хянагч унтарлаа", true); } onSample(); }
          S.k++; const Fp = S.pushT > 0 ? S.pushF : 0; if (S.pushT > 0) S.pushT -= PD.h; pdRK(z, C.u, Fp, PD.h, kb); S.t += PD.h; } }
      if (S.pushV > 0) S.pushV -= dt;
      draw(); if (gMon(dt)) drawMon(); if (gUI(dt)) liveUI();
      if (gP(dt)) { const t = +S.t.toFixed(3); X.plot(0, t, +(z[2] * R2D).toFixed(3)); X.plot(1, t, +(z[0] * 100).toFixed(2)); X.plot(2, t, +C.u.toFixed(2)); }
    },
    read() {
      if (!S) return [];
      return [["Өнцөг θ", nf(z[2] * R2D, 2), "°"], ["θ̇", nf(z[3] * R2D, 1), "°/с"], ["Тэрэг x / r", `${nf(z[0] * 100, 2)} / ${nf(S.r * 100, 0)}`, "см"], ["ẋ", nf(z[1] * 100, 1), "см/с"], ["Хүчдэл u", `${nf(C.u, 2)}${C.sat ? " (ханалт)" : ""}`, "В"],
        ["Хянагч", C.on ? `${ctlName()} · ${desName()}` : "унтарсан"], ["Ts", nf((D ? D.Ts : 0) * 1000, 0), "мс"], ["ρ = max|z|", D && D.ok ? nf(D.rho, 4) : "—"], ["Төлөв", reg ? "муж тооцоолж байна" : R ? `туршилт: ${R.k}` : C.on ? "тэнцвэрт" : "унасан / унтраалттай"]];
    },
    busy: () => !!(R || reg),
    snap: () => ({ seed, z: Array.from(z), on: C.on, r: S ? S.r : 0 }),
    load(s) { if (!s || !S) return; if (Number.isFinite(+s.seed)) { seed = +s.seed >>> 0; rnd = rng(seed); } if (Array.isArray(s.z)) for (let i = 0; i < 4; i++) z[i] = clamp(fin(+s.z[i]), -10, 10); C.on = s.on ? 1 : 0; S.r = clamp(fin(+s.r), -0.4, 0.4); R = null; reg = null; design(); vis(); },
    dispose() { rTex.dispose(); },
  };
  return I;
};



L.sim("fctl", (X, mode, sub) => (M[mode] || M.sens)(X, sub));
})();
