/* surgalt.mn — лабораторийн хөдөлгүүр «anim»: анимейшн, мультимедиа дизайн (ангилал «Анимейшн, мультимедиа дизайн»), 10 горим.
   2d       — аниматорын гэрлийн ширээ ба савлуурын line test: timing (физик T = 2π√(L/g)), spacing чарт (тэгш, хагасаар, синусоид),
              ones/twos exposure, X-sheet, strobing (алхам / Ø), эзлэхүүн хадгалах шахалт-суналт, сүүлний overlapping action
   model    — полигон загварчлал: Катмулл–Кларкийн дэд хуваалт (ерөнхий олон өнцөгт), тулгуур ирмэг → ирмэгийн радиус, туйл (3/5/n),
              n-gon ба гурвалжны нөлөө, эзлэхүүний агшилт, UV задлал (давхцал, сунгалт, ашиглалт, texel density)
   3d       — график засварлагч: step/linear/spline/clamped/plateau/flat тангенс, жинтэй Безье, камерын тэргэнцэр ба эргэлт,
              хурд/хурдатгал, түлхүүр дэх хурдны үсрэлт, хэтрэлт (overshoot), panning-ийн judder (7 секундийн дүрэм), хөшигний өнцөг
   char     — дүрийн дизайн: толгойн тоогоор пропорц, хэлбэрийн хэл (дугуй/дөрвөлжин/гурвалжин), силуэтийн растр (IoU, сөрөг орон зай,
              жижиг дүрсэнд мөчний өргөн), turnaround 0/45/90/180°, brief-ийн шалгуур
   rig      — араг яс ба skin: шугаман холих (LBS) ба хос кватернион (DQS), жингийн шилжилтийн өргөн, тохойн эзлэхүүн, бугуйн
              «чихрийн цаас» мушгиралт, twist яс, 2 ястай аналитик IK, IK/FK snap, mocap-ийг өөр урттай гар руу шилжүүлэх (FK ба IK)
   mograph  — кинетик бичвэр: BPM ба fps-ийн кадр/цохилт, битэд тааруулах (шилжилт), үсэг тутмын stagger, easing, уншигдах
              хурд (тэмдэгт/с), процедур давтамж (clone-ийн фаз), давталтын залгаас
   vfx      — ногоон дэвсгэр: өнгөний ялгаварын keyer, clip хар/цагаан, spill дарах, премультиплай ба шулуун альфа, матт алдаа
              (үнэн альфатай харьцуулах), бөөмсийн систем (ялгаралт, наслалт, таталцал, эсэргүүцэл, N = r·τ), add/over давхарга
   av       — видео/аудио: дугуйн хигээсний цаг хугацааны Найквист (wagon-wheel), хөшигний өнцөг ба бүдэгрэл, түүхий битрейт
              (хроматик дискретчлэл, битийн гүн), кодек/GOP/B кадр → чанарын загвар, аудио дээж/кадр, ITU-R BT.1359 уруулын синхрон
   xr       — VR/AR: стерео вергенц, вергенц–аккомодацын зөрчил (диоптр), IPD-ийн зөрүүгээр масштаб, PPD, motion-to-photon
              хоцрогдол ба таамаглал, ArUco маркерын модуль px, байрлалын хэлбэлзэл (jitter, Монте-Карло), хавтгай илрүүлэх онцлог цэг
   interact — анимацийн төлөвийн машин: триггер, exit time, тасалдуулах, crossfade, фазын синхрон, оролтын буфер → хариу өгөх
              хоцрогдол, алгассан оролт, позын үсрэлт, хөлийн гулсалт; seed-тэй скрипт тест
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; тооцоог м, с, кадр, px, °, дБ, Мбит/с-ээр хийнэ.
   Кадр бүрд геометр, материал үүсгэхгүй; санамсаргүй тоо — seed-тэй mulberry32 (snap/load-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, RAD = Math.PI / 180, DEG = 180 / Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nv = (v, a, b, d) => { const x = +v; return Number.isFinite(x) ? clamp(x, a, b) : d; };
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const sstep = (a, b, x) => { const t = clamp((x - a) / ((b - a) || 1e-9), 0, 1); return t * t * (3 - 2 * t); };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const disposeAll = (list) => { for (const o of list) try { o && o.dispose && o.dispose(); } catch {} list.length = 0; };
const pickOpt = (v, list, d) => (list.includes(v) ? v : d);
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => ((Math.random() * 2 ** 31) >>> 0) || 1;
// easing (0..1 → 0..1)
const EASE = {
  lin: (t) => t, inC: (t) => t * t * t, outC: (t) => 1 - (1 - t) ** 3, ioC: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  back: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2; },
};

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#e2e8f0"; c.fillText(String(s), x, y, o.mw || undefined); }
function seg(c, x1, y1, x2, y2, col, w = 2, dash) { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]); }
// plot2d(c, бүс, цуврал[{pts, c, w, dash, dots}], {xr, yr, xl, yl, nx, ny, hl:[{y|x, c}]}) — монитор дээрх график
function plot2d(c, x0, y0, w, h, ser, o = {}) {
  const [xa, xb] = o.xr, [ya, yb] = o.yr, X2 = (v) => x0 + (v - xa) / ((xb - xa) || 1) * w, Y2 = (v) => y0 + h - (v - ya) / ((yb - ya) || 1) * h;
  c.fillStyle = o.bg || "#0f172a"; c.fillRect(x0, y0, w, h);
  const nx = o.nx || 5, ny = o.ny || 4;
  for (let i = 0; i <= nx; i++) { const v = xa + (xb - xa) * i / nx, X0 = X2(v); seg(c, X0, y0, X0, y0 + h, "rgba(148,163,184,.18)", 1); txt(c, nf(v, o.xd), X0, y0 + h + 13, { f: F(16, 600), a: "center", c: "#94a3b8" }); }
  for (let i = 0; i <= ny; i++) { const v = ya + (yb - ya) * i / ny, Y0 = Y2(v); seg(c, x0, Y0, x0 + w, Y0, "rgba(148,163,184,.18)", 1); txt(c, nf(v, o.yd), x0 - 6, Y0, { f: F(16, 600), a: "right", c: "#94a3b8" }); }
  for (const l of o.hl || []) { if (l.y != null) seg(c, x0, Y2(l.y), x0 + w, Y2(l.y), l.c || "#ef4444", 2, [8, 6]); else seg(c, X2(l.x), y0, X2(l.x), y0 + h, l.c || "#ef4444", 2, [8, 6]); }
  c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
  for (const s of ser) {
    if (!s.pts || !s.pts.length) continue; c.strokeStyle = s.c; c.lineWidth = s.w || 3; c.setLineDash(s.dash || []); c.beginPath();
    s.pts.forEach((p, i) => (i ? c.lineTo(X2(p[0]), Y2(p[1])) : c.moveTo(X2(p[0]), Y2(p[1])))); if (!s.dotsOnly) c.stroke(); c.setLineDash([]);
    if (s.dots) { c.fillStyle = s.c; for (const p of s.pts) { c.beginPath(); c.arc(X2(p[0]), Y2(p[1]), s.dots, 0, TAU); c.fill(); } }
  }
  c.restore();
  if (o.xl) txt(c, o.xl, x0 + w, y0 + h + 34, { f: F(16, 700), a: "right", c: "#cbd5e1" });
  if (o.yl) txt(c, o.yl, x0, y0 - 14, { f: F(16, 700), c: "#cbd5e1" });
  return { X2, Y2 };
}

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _v2 = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _e = T ? new T.Euler() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
function own(X, hex, o = {}) {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true; return m;
}
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
// урьдчилан хуваарилсан шугамын хэрчмүүд (LineSegments): set(Float32Array|[...], тоо)
function lsegs(X, n, hex, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 6); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const ln = new T.LineSegments(g, new T.LineBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, toneMapped: false, depthTest: o.dt !== false }));
  ln.frustumCulled = false; ln.renderOrder = o.ro ?? 2; (o.parent || X.g).add(ln);
  return { ln, a, n, done(m) { g.attributes.position.needsUpdate = true; g.setDrawRange(0, Math.min(n, m) * 2); } };
}
// хоёр цэгийн хооронд цилиндр (капсулын их бие) байрлуулах
function orient(mesh, a, b) { _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = _v.length() || 1e-6; mesh.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); mesh.quaternion.setFromUnitVectors(UPV, _v.multiplyScalar(1 / len)); return len; }
// хөлтэй монитор (X.monitor) байрлуулах
function monAt(X, x, z, w, h, ry = 0) { const m = X.monitor({ w, h }); X.add(m.g, x, 0, z, ry); return m; }
// өнгөний шатлал: pal(X, ["#..",…]) → (t) → THREE.Color (дахин ашиглагдана)
function pal(X, stops, n = 48) {
  const cs = stops.map((h) => X.col(h)), out = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1) * (cs.length - 1), k = Math.min(cs.length - 2, Math.floor(t)); out.push(cs[k].clone().lerp(cs[k + 1], t - k)); }
  return (t) => out[clamp(Math.round(fin(t) * (n - 1)), 0, n - 1)];
}
const HEAT = ["#1e3a8a", "#0ea5e9", "#22c55e", "#facc15", "#ef4444"];

const M = {};

/* ======================= 2d — гэрлийн ширээ ба савлуурын line test: timing, spacing, exposure, шахалт-суналт, overlapping ======================= */
M["2d"] = (X) => {
  const P = X.p, G = 9.81, BOB = 0.06, BR = 0.3, fr = gate(10);
  const SPN = { even: "Тэгш", halves: "Хагасаар", cos: "Синусоид", ein: "Ease-in u²" };
  /* ---- аниматорын гэрлийн ширээ: гэрэлтэй диск, шонтой самбар, цаас ---- */
  const desk = new T.Group(); X.add(desk, -4.3, 0, 0.2);
  desk.add(X.rbox(4.4, 1.0, 3.0, 0.06, "#6b4f3a", { r: 0.75 }));
  const top = new T.Group(); top.position.set(0, 1.0, 0); top.rotation.x = 0.3; desk.add(top);
  top.add(X.rbox(4.2, 0.14, 2.9, 0.05, "#3f3328", { r: 0.6 }));
  const disc = X.cyl(1.32, 1.32, 0.05, "#f8fafc", { e: "#fff7e0", ei: 0.6, r: 0.3, seg: 48 }); disc.position.y = 0.14; top.add(disc);
  X.tag(disc, "Гэрэлтэй эргэдэг диск — доод цааснуудын зураг тод харагдана (сонгины хальс)");
  const [scv, sc] = canvas(640, 480), stex = ctex(scv);
  const sheet = new T.Mesh(new T.PlaneGeometry(2.4, 1.8), new T.MeshStandardMaterial({ map: stex, roughness: 0.9 }));
  sheet.rotation.x = -Math.PI / 2; sheet.position.set(0, 0.2, 0.08); top.add(sheet); X.tag(sheet, "Зургийн цаас — одоогийн зураг, өмнөх (улаан) ба дараах (ногоон) зураг, timing чарт");
  const peg = X.box(1.7, 0.06, 0.12, "#cbd5e1", { m: 0.7, r: 0.3 }); peg.position.set(0, 0.2, -1.0); top.add(peg);
  [-0.7, 0, 0.7].forEach((x) => { const p = X.cyl(0.035, 0.035, 0.09, "#94a3b8", { m: 0.8 }); p.position.set(x, 0.26, -1.0); top.add(p); });
  X.tag(peg, "Шонтой самбар (peg bar, ACME) — цаас бүрийг яг ижил байрлалд барина");
  /* ---- X-sheet (exposure sheet) ---- */
  const [xcv, xc] = canvas(512, 740), xtex = ctex(xcv);
  const xs = new T.Mesh(new T.PlaneGeometry(1.55, 2.24), new T.MeshStandardMaterial({ map: xtex, roughness: 0.95 }));
  xs.rotation.x = -Math.PI / 2; xs.rotation.z = 0.1; X.add(xs, -0.9, 0.012, 1.45); X.tag(xs, "X-sheet — кадр бүрд аль зураг харагдах, ones/twos");
  /* ---- line test: савлуурын загвар (бөмбөг + сүүл) ба физик лавлагаа ---- */
  const rig = new T.Group(); X.add(rig, 3.6, 0, -0.2);
  rig.add(X.rbox(2.8, 0.18, 1.6, 0.05, "#1f2937", { r: 0.5 }));
  const post = X.cyl(0.08, 0.08, 5.4, "#9ca3af", { m: 0.8, r: 0.3 }); post.position.set(-1.2, 0.18, -0.5); rig.add(post);
  const arm = X.box(1.4, 0.12, 0.12, "#9ca3af", { m: 0.8 }); arm.position.set(-0.55, 5.45, -0.5); rig.add(arm);
  const pvg = new T.Group(); pvg.position.set(0, 5.45, -0.5); rig.add(pvg);
  const rod = X.cyl(0.02, 0.02, 1, "#e5e7eb", { m: 0.6 }); pvg.add(rod);
  const bob = new T.Group(); pvg.add(bob);
  const ball = new T.Mesh(new T.SphereGeometry(BR, 28, 18), own(X, "#9333ea", { r: 0.35 })); bob.add(ball);
  const band = new T.Mesh(new T.TorusGeometry(BR * 1.0, 0.025, 6, 36), own(X, "#f5f3ff", { r: 0.4 })); band.rotation.y = Math.PI / 2; ball.add(band);
  const tailG = new T.Group(); bob.add(tailG);
  const t1 = X.box(0.08, 0.5, 0.08, "#f59e0b"); t1.position.y = -BR - 0.5; tailG.add(t1);
  const seg2 = new T.Group(); seg2.position.y = -BR - 0.5; tailG.add(seg2);
  const t2 = X.box(0.06, 0.4, 0.06, "#fbbf24"); t2.position.y = -0.4; seg2.add(t2);
  X.tag(ball, "Бөмбөгөн жин — хурд ихтэй хэсэгт хөдөлгөөний чиглэлд сунана");
  X.tag(t1, "Сүүл — overlapping action: бөмбөгнөөс хоцорч, хэтэрч хөдөлнө");
  const pvr = new T.Group(); pvr.position.copy(pvg.position); rig.add(pvr);
  const rodR = X.cyl(0.012, 0.012, 1, "#86efac", { op: 0.45 }); pvr.add(rodR);
  const ghost = new T.Mesh(new T.SphereGeometry(BR * 0.95, 20, 14), own(X, "#22c55e", { op: 0.32 })); pvr.add(ghost);
  X.tag(ghost, "Физик савлуур (лавлагаа) — T = 2π√(L/g)");

  let D = null, fc = 0, playing = false, idx = 0, drawn = -1;
  const fpsV = () => clamp(+P.fps || 24, 12, 60), expV = () => (+P.ex === 2 ? 2 : 1), NV = () => clamp(Math.round(+P.N || 12), 6, 48);
  const physSwing = () => { const a = +P.A * RAD; return Math.PI * Math.sqrt(+P.L / 100 / G) * (1 + a * a / 16); };
  // spacing: зураг бүрийн байрлал s_k ∈ [0,1] (0 — эхний түлхүүр, 1 — сүүлийн түлхүүр)
  function spArr(nd, N, ex) {
    const s = new Float64Array(nd + 1);
    if (P.sp === "halves") { // түлхүүр рүү ойртох тусам зай хоёр дахин багасна (1/8, 1/4, 1/2, 1, 1 …)
      const m1 = Math.floor(nd / 2), m2 = nd - m1, w = (k) => 2 ** -Math.max(0, 4 - k);
      let a = 0, b = 0; for (let k = 1; k <= m1; k++) a += w(k); for (let k = 1; k <= m2; k++) b += w(k);
      let acc = 0; for (let k = 1; k <= m1; k++) { acc += w(k) / a * 0.5; s[k] = acc; }
      for (let k = 1; k <= m2; k++) { acc += w(m2 - k + 1) / b * (m1 ? 0.5 : 1); s[m1 + k] = acc; }
      s[nd] = 1;
    } else for (let k = 0; k <= nd; k++) { const u = Math.min(k * ex, N) / N; s[k] = P.sp === "cos" ? (1 - Math.cos(Math.PI * u)) / 2 : P.sp === "ein" ? u * u : u; }
    return s;
  }
  function build() {
    const fps = fpsV(), N = NV(), ex = expV(), A = +P.A, Lm = +P.L / 100;
    const nd = Math.ceil(N / ex), s = spArr(nd, N, ex), dr = new Float64Array(nd + 1), fK = new Int16Array(nd + 1);
    for (let k = 0; k <= nd; k++) { dr[k] = A * (1 - 2 * s[k]); fK[k] = Math.min(k * ex, N); }
    const th = new Float64Array(N + 1); for (let f = 0; f <= N; f++) th[f] = dr[f === N ? nd : Math.floor(f / ex)];
    const Tsw = physSwing(), Np = fps * Tsw;
    let e2 = 0, es2 = 0, jump = 0;
    for (let f = 0; f <= N; f++) { e2 += (th[f] - A * Math.cos(Math.PI * f / Np)) ** 2; es2 += (th[f] - A * Math.cos(Math.PI * f / N)) ** 2; if (f) jump = Math.max(jump, Math.abs(th[f] - th[f - 1])); }
    const w = new Float64Array(nd + 1); let wmax = 1e-9;
    for (let k = 0; k <= nd; k++) { const a = Math.max(0, k - 1), b = Math.min(nd, k + 1); w[k] = Math.abs(dr[b] - dr[a]) / Math.max(1, fK[b] - fK[a]); wmax = Math.max(wmax, w[k]); }
    // бүтэн мөчлөг (нааш, цааш): 2N кадр
    const C = 2 * N, cyc = new Float64Array(C), dk = new Int16Array(C);
    for (let f = 0; f < C; f++) { if (f <= N) { cyc[f] = th[f]; dk[f] = f === N ? nd : Math.floor(f / ex); } else { cyc[f] = -th[f - N]; dk[f] = Math.floor((f - N) / ex); } }
    // сүүл: 2-р эрэмбийн дагагч φ'' = −ω²(φ − θ) − 2ζωφ' (ω = 2π·1.6 Гц, ζ = 0.3 — сургалтын утга), 3 мөчлөг, сүүлийнхийг хадгална
    const wt = TAU * 1.6, zt = 0.3, sub = 8, h = 1 / fps / sub, tail = new Float64Array(C); let ph = cyc[0], pv = 0;
    for (let rep = 0; rep < 3; rep++) for (let f = 0; f < C; f++) { const tg = cyc[f]; for (let i = 0; i < sub; i++) { pv += (-wt * wt * (ph - tg) - 2 * zt * wt * pv) * h; ph += pv * h; } if (rep === 2) tail[f] = ph; }
    let im = 0; for (let f = 1; f < C; f++) if (tail[f] < tail[im]) im = f; let lag = im - N; if (lag > N) lag -= C; if (lag < -N) lag += C;
    D = { fps, N, ex, nd, A, Lm, s, dr, fK, th, Tsw, Np, rms: Math.sqrt(e2 / (N + 1)), rmsS: Math.sqrt(es2 / (N + 1)), jr: jump * RAD * Lm / BOB, w, wmax, C, cyc, dk, tail, lag };
    const Lv = 1.2 + (clamp(+P.L, 20, 100) - 20) / 80 * 2.6;
    rod.scale.y = Lv; rod.position.y = -Lv; bob.position.y = -Lv; rodR.scale.y = Lv; rodR.position.y = -Lv; ghost.position.y = -Lv;
    X.plotSet(0, Array.from(th, (v, f) => [f, v]));
    const pts = []; for (let f = 0; f <= N; f += 0.25) pts.push([f, A * Math.cos(Math.PI * f / Np)]); X.plotSet(1, pts);
    fc = clamp(fc, 0, C - 1e-3); drawn = -1; pose();
  }
  function pose() {
    if (!D) return; const f = Math.floor(fc) % D.C, th = D.cyc[f]; idx = f;
    pvg.rotation.z = th * RAD;
    const k = Math.min(D.dk[f], D.nd), s = 1 + (+P.sq) * D.w[k] / D.wmax, c = P.vol ? 1 / Math.sqrt(s) : 1;
    ball.scale.set(s, c, c);
    tailG.visible = !!P.tail; const rel = clamp((D.tail[f] - th) * RAD * 1.4, -1.2, 1.2); tailG.rotation.z = rel; seg2.rotation.z = rel * 0.7;
    pvr.visible = !!P.ref; pvr.rotation.z = D.A * Math.cos(Math.PI * fc / D.fps / D.Tsw) * RAD;
  }
  /* ---- цаас: зураг, сонгины хальс, timing чарт ---- */
  function pend(c, th, tl, col, a, s) {
    const cx = 290, cy = 44, Lp = 300, x = cx + Lp * Math.sin(th * RAD), y = cy + Lp * Math.cos(th * RAD);
    c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, cy); c.lineTo(x, y); c.stroke();
    const sy = P.vol ? 1 / Math.sqrt(s) : 1; c.beginPath(); c.ellipse(x, y, 30 * s, 30 * sy, -th * RAD, 0, TAU); c.stroke();
    if (P.tail) { const r1 = (th + tl) * RAD; c.beginPath(); c.moveTo(x + 30 * sy * Math.sin(th * RAD), y + 30 * sy * Math.cos(th * RAD)); c.lineTo(x + 80 * Math.sin(r1), y + 80 * Math.cos(r1)); c.stroke(); }
    c.globalAlpha = 1;
  }
  function drawSheet() {
    if (!D) return; const c = sc, W = 640, H = 480, f = idx, k = Math.min(D.dk[f], D.nd), back = f > D.N, sg = back ? -1 : 1;
    c.fillStyle = "#fbfaf5"; c.fillRect(0, 0, W, H); c.fillStyle = "#d6d3cb";
    [[250, 16, 12], [320, 16, 7], [390, 16, 12]].forEach(([x, y, r]) => { c.beginPath(); c.ellipse(x, y, r, 6, 0, 0, TAU); c.fill(); });
    c.strokeStyle = "rgba(100,116,139,.5)"; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.arc(290, 44, 300, Math.PI / 2 - D.A * RAD, Math.PI / 2 + D.A * RAD); c.stroke(); c.setLineDash([]);
    const sAt = (j) => 1 + (+P.sq) * D.w[j] / D.wmax, tl = clamp(D.tail[f] - D.cyc[f], -50, 50);
    if (k > 0) pend(c, sg * D.dr[k - 1], 0, "#dc2626", 0.35, sAt(k - 1));
    if (k < D.nd) pend(c, sg * D.dr[k + 1], 0, "#16a34a", 0.35, sAt(k + 1));
    pend(c, D.cyc[f], tl, "#1e293b", 1, sAt(k));
    // timing чарт (түлхүүр 1 → сүүлийн түлхүүр)
    const x0 = 40, x1 = 600, yb = 430; seg(c, x0, yb, x1, yb, "#475569", 3);
    for (let j = 0; j <= D.nd; j++) { const x = lerp(x0, x1, D.s[j]), key = j === 0 || j === D.nd, bd = j === Math.round(D.nd / 2), hh = key ? 24 : bd ? 17 : 10;
      seg(c, x, yb - hh, x, yb + hh * 0.4, j === k ? "#9333ea" : "#334155", j === k ? 4 : 2);
      if (key || bd) txt(c, j + 1, x, yb + 26, { f: F(16, 800), a: "center", c: key ? "#b91c1c" : "#1d4ed8" }); }
    txt(c, `Зураг № ${k + 1} / ${D.nd + 1}   кадр ${back ? f - D.N : f}${back ? " (буцах)" : ""}`, 18, 70, { f: F(20, 800), c: "#1e293b" });
    txt(c, `${SPN[P.sp] || ""} · ${D.ex === 2 ? "twos" : "ones"}`, 18, 98, { f: F(18, 700), c: "#475569" });
    stex.needsUpdate = true;
  }
  function drawX() {
    if (!D) return; const c = xc, W = 512, H = 740, ff = idx > D.N ? idx - D.N : idx, ROWS = 24, RH = 26;
    c.fillStyle = "#fffef7"; c.fillRect(0, 0, W, H);
    txt(c, "X-SHEET — нэг swing", 20, 30, { f: F(22, 800), c: "#1e293b" });
    txt(c, `${D.fps} к/с · ${D.N} кадр = ${nf(D.N / D.fps, 2)} с`, 20, 60, { f: F(18, 600), c: "#475569" });
    const cx = [20, 110, 210, 300], y0 = 88; ["Кадр", "Зураг", "Төрөл", "Камер"].forEach((h, i) => txt(c, h, cx[i], y0, { f: F(18, 800), c: "#334155" }));
    seg(c, 14, y0 + 14, W - 14, y0 + 14, "#94a3b8", 2);
    const st = clamp(ff - 8, 0, Math.max(0, D.N + 1 - ROWS));
    for (let r = 0; r < ROWS && st + r <= D.N; r++) {
      const f = st + r, y = y0 + 30 + r * RH, k = f === D.N ? D.nd : Math.floor(f / D.ex), hold = D.ex === 2 && f % 2 === 1 && f !== D.N;
      if (f === ff) { c.fillStyle = "rgba(147,51,234,.18)"; c.fillRect(14, y - RH / 2, W - 28, RH); }
      const kind = k === 0 || k === D.nd ? "түлхүүр" : k === Math.round(D.nd / 2) ? "BD" : "дунд";
      txt(c, f + 1, cx[0], y, { f: F(17, 700), c: "#1e293b" }); txt(c, hold ? "│" : k + 1, cx[1] + 12, y, { f: F(17, 800), c: hold ? "#94a3b8" : "#1e293b", a: "center" });
      if (!hold) txt(c, kind, cx[2], y, { f: F(16, 700), c: kind === "түлхүүр" ? "#b91c1c" : kind === "BD" ? "#1d4ed8" : "#475569" });
      seg(c, 14, y + RH / 2, W - 14, y + RH / 2, "rgba(148,163,184,.35)", 1);
    }
    xtex.needsUpdate = true;
  }
  function check() {
    const d = D, et = Math.abs(d.N - d.Np) / d.Np, sT = clamp(1 - et / 0.25, 0, 1), sS = clamp(1 - d.rmsS / (0.2 * d.A), 0, 1);
    const sJ = d.jr <= 1 ? 1 : d.jr <= 1.5 ? 0.5 : 0, sV = +P.sq === 0 || P.vol ? 1 : 0, sL = !P.tail ? 0 : d.lag >= 1 && d.lag <= 4 ? 1 : 0.4;
    const score = Math.round(35 * sT + 30 * sS + 15 * sJ + 10 * sV + 10 * sL);
    X.row([d.fps, d.N, +nf(d.Np, 1), SPN[P.sp] || "—", d.ex === 2 ? "twos" : "ones", +nf(d.rms, 2), +nf(d.jr, 2), P.tail ? d.lag : "—", score]);
    const tips = [];
    if (sT < 0.8) tips.push(`timing: физик савлуурын нэг swing ≈ ${nf(d.Np, 1)} кадр — ${d.N} кадр ${d.N > d.Np ? "хэт удаан (жин хөнгөн, усан доорх мэт)" : "хэт хурдан (утас богино мэт)"} харагдана`);
    if (sS < 0.8) tips.push(`spacing: түлхүүр (туйл) дээр удаашрах ёстой — «${SPN[P.sp]}» чарт синусоидоос RMS ${nf(d.rmsS, 1)}° зөрнө`);
    if (sJ < 1) tips.push(`strobing: хамгийн том алхам ${nf(d.jr, 2)} × Ø — нэг кадрт бөмбөгний диаметрээс их үсэрч байна (ones, эсвэл smear зураг)`);
    if (!sV) tips.push("шахалт-суналт: эзлэхүүнийг хадгалаагүй — бөмбөг «томорч» харагдана (sx·sy·sz ≠ 1)");
    if (P.tail && sL < 1) tips.push(`сүүл: хоцрогдол ${d.lag} кадр — follow-through 1–4 кадр байвал уян харагдана`);
    X.result(`<b>Line test: ${score}/100</b> — физик хугацаа ${nf(d.Tsw, 3)} с (${nf(d.Np, 1)} кадр), таны ${d.N} кадр; spacing RMS ${nf(d.rmsS, 1)}°, алхам ${nf(d.jr, 2)} × Ø.` + (tips.length ? "<br>• " + tips.join("<br>• ") : "<br>Timing, spacing, exposure зөв — хөдөлгөөн жинтэй, жигд харагдана."));
    X.step(4); X.step(5);
  }

  return {
    title: "Аниматорын гэрлийн ширээ: савлуурын timing, spacing чарт, ones/twos ба line test",
    goal: "Савлуурын урт ба далайцаас физик хугацааг тооцож нэг swing-ийн кадрын тоог (<b>timing</b>) тогтоох; түлхүүр, breakdown, дунд зургуудын байрлалыг (<b>spacing чарт</b>) сонгох; <b>ones/twos</b> exposure-ийн strobing-ийг шалгах; эзлэхүүн хадгалсан шахалт-суналт ба сүүлний <b>overlapping action</b>-ийг line test-ээр үнэлэх.",
    kit: ["Гэрлийн ширээ (эргэдэг диск, ACME шонтой самбар)", "Анимейшний цаас 12 field", "X-sheet (exposure sheet)", "Line test камер", "Савлуурын лавлагаа (физик загвар)"],
    theory: "<p><b>Timing</b> — үйлдэлд оногдох кадрын тоо. Математик савлуурын нэг swing (туйлаас туйл хүртэл) t = π√(L/g)·(1 + θ₀²/16); кадрын тоо N<sub>ф</sub> = fps·t. Жишээ нь L = 0.5 м, 24 к/с → ≈ 17 кадр.</p>" +
      "<p><b>Spacing</b> — зургуудын хоорондын зай. Савлуурын хурд туйлд 0, доод цэгт хамгийн их тул θ(f) = θ₀·cos(πf/N) — туйлд ойртох тусам зай багасна (slow in / slow out). «Хагасаар» чарт: түлхүүр рүү ойртох зай 1/2, 1/4, 1/8 … болж багасна; тэгш spacing механик, ease-in нь туйлыг огцом цохино.</p>" +
      "<p><b>Exposure:</b> ones — кадр бүр шинэ зураг, twos — нэг зургийг 2 кадр барина (зураг 2 дахин цөөн, гэхдээ алхам 2 дахин том). Нэг кадрт объект өөрийн диаметрээс (Ø) их шилжвэл <b>strobing</b> — нүд хөдөлгөөнийг холбож чадахгүй; шийдэл — ones, smear/multiple зураг.</p>" +
      "<p><b>Шахалт-суналт:</b> хурдтай хэсэгт хөдөлгөөний чиглэлд s = 1 + k·|ω|/ω<sub>max</sub> сунгаж, хөндлөн 1/√s болгоно — эзлэхүүн s·(1/√s)² = 1 хадгалагдана. <b>Overlapping action / follow-through:</b> сул хэсэг (сүүл, үс) гол биеэс 1–4 кадр хоцорч, туйлд хэтэрч зогсоно.</p>",
    safety: "Гэрлийн ширээний LED самбарыг удаан ажиллуулахад нүд ядардаг — 45–60 минут тутамд завсарлага авч, өрөөний гэрлийг диск хүртэлх гэрэлтэй ойролцоо байлга; хурц харандаа, хусуурыг үзүүрийг нь доош харуулж хадгал.",
    steps: ["Савлуурын урт L ба далайцыг сонгож физик swing-ийн хугацааг уншина", "Нэг swing-ийн кадрын тоо (timing) ба exposure-ийг тохируулна", "Spacing чартыг сонгож зургуудыг цаасан дээр шалгана", "Line test тоглуулж физик лавлагаатай харьцуулна", "Strobing, эзлэхүүн, сүүлний хоцрогдлыг шинжилнэ", "Оноо ба зөвлөмжийг үндэслэн timing-ийг засна"],
    params: [
      { k: "L", n: "Савлуурын урт L", u: "см", min: 20, max: 100, step: 1, v: 50 },
      { k: "A", n: "Далайц θ₀", u: "°", min: 10, max: 60, step: 1, v: 30 },
      { k: "fps", n: "Кадрын хурд", opts: [["24", "24 к/с (кино)"], ["25", "25 к/с (PAL)"], ["30", "30 к/с"]], v: "24" },
      { k: "N", n: "Нэг swing-ийн кадр (timing)", min: 6, max: 48, step: 1, v: 12 },
      { k: "ex", n: "Exposure", opts: [["1", "Ones — кадр бүр"], ["2", "Twos — 2 кадрт 1 зураг"]], v: "2" },
      { k: "sp", n: "Spacing чарт", opts: [["even", "Тэгш (механик)"], ["halves", "Хагасаар (slow in/out)"], ["cos", "Синусоид (физик)"], ["ein", "Ease-in u² (буруу)"]], v: "even" },
      { k: "sq", n: "Шахалт-суналт k", min: 0, max: 0.8, step: 0.05, v: 0.3 },
      { k: "vol", n: "Эзлэхүүн хадгалах", bool: true, v: false },
      { k: "tail", n: "Сүүл (overlapping action)", bool: true, v: true },
      { k: "ref", n: "Физик лавлагааг харуулах", bool: true, v: true },
    ],
    actions: [{ k: "check", n: "Line test шинжлэх", pri: true, icon: "search" }, { k: "play", n: "Тоглуулах", icon: "play" }, { k: "step", n: "Кадр алхах", icon: "plus" }, { k: "fit", n: "Физик timing тааруулах", icon: "zap" }],
    chart: { x: "Кадр", y: "θ, °", type: "line", series: [{ n: "Зурсан (line test)", c: "#9333ea" }, { n: "Физик савлуур", c: "#16a34a" }] },
    cols: ["к/с", "Swing, кадр", "Физик, кадр", "Spacing", "Exposure", "RMS (физик), °", "Max алхам / Ø", "Сүүл, кадр", "Оноо"],
    view: { pos: [0, 7.0, 14.8], target: [-0.2, 1.9, 0] },
    reset() { playing = false; fc = 0; build(); drawSheet(); drawX(); X.act("play", { n: "Тоглуулах", icon: "play", on: false }); X.result(null); },
    onParam(k) { build(); drawSheet(); drawX(); if (k === "L" || k === "A") X.step(0); if (k === "N" || k === "ex" || k === "fps") X.step(1); if (k === "sp") X.step(2); },
    onAction(k) {
      if (!D) return;
      if (k === "check") check();
      else if (k === "play") { playing = !playing; X.act("play", { n: playing ? "Зогсоох" : "Тоглуулах", icon: playing ? "pause" : "play", on: playing }); if (playing) X.step(3); }
      else if (k === "step") { playing = false; X.act("play", { n: "Тоглуулах", icon: "play", on: false }); fc = (Math.floor(fc) + 1) % D.C; pose(); drawSheet(); drawX(); X.step(2); }
      else if (k === "fit") { X.setParam("N", clamp(Math.round(D.Np), 6, 48)); X.setParam("sp", "cos"); build(); drawSheet(); drawX(); X.note(`Физик timing: ${nf(D.Np, 1)} кадр → ${D.N} кадр, синусоид spacing`); X.step(1); X.step(2); }
    },
    tick(dt) {
      if (!D || !playing) return; dt = clamp(fin(dt), 0, 0.05);
      fc = (fc + dt * D.fps) % D.C; pose();
      if (idx !== drawn && fr(dt)) { drawn = idx; drawSheet(); drawX(); }
    },
    read() {
      if (!D) return [];
      const f = idx, k = Math.min(D.dk[f], D.nd);
      return [["Физик swing", nf(D.Tsw, 3), "с"], ["Физик кадрын тоо", nf(D.Np, 1)], ["Зургийн тоо (swing)", D.nd + 1], ["Кадр / зураг", `${f > D.N ? f - D.N : f} / ${k + 1}`], ["θ", nf(D.cyc[f], 1), "°"], ["Max алхам", nf(D.jr, 2), "× Ø"]];
    },
    busy: () => playing,
    snap: () => ({ pl: playing, fc: +fc.toFixed(2) }),
    load(s) {
      if (!s || !D) return; playing = !!s.pl; fc = nv(s.fc, 0, D.C - 1e-3, 0); pose(); drawSheet(); drawX();
      X.act("play", { n: playing ? "Зогсоох" : "Тоглуулах", icon: playing ? "pause" : "play", on: playing });
    },
    dispose() {},
  };
};

/* ======================= model — полигон загварчлал: Катмулл–Кларк, тулгуур ирмэг, туйл, UV задлал ======================= */
// Катмулл–Кларкийн нэг алхам (ерөнхий олон өнцөгт, битүү гадаргуу): V — [[x,y,z]], Fc — [[i…]] гадагш CCW → {V, F} (бүгд дөрвөлжин)
function ccSub(V, Fc) {
  const nv = V.length, nf = Fc.length, emap = new Map(), E = [], key = (a, b) => (a < b ? a * 1048576 + b : b * 1048576 + a);
  const fp = Fc.map((f) => { let x = 0, y = 0, z = 0; for (const i of f) { x += V[i][0]; y += V[i][1]; z += V[i][2]; } return [x / f.length, y / f.length, z / f.length]; });
  Fc.forEach((f, fi) => f.forEach((a, k) => { const b = f[(k + 1) % f.length], kk = key(a, b); let e = emap.get(kk); if (!e) { e = { a, b, f: [], i: E.length }; emap.set(kk, e); E.push(e); } e.f.push(fi); }));
  const sF = new Float64Array(nv * 3), cF = new Uint16Array(nv), sR = new Float64Array(nv * 3), cR = new Uint16Array(nv);
  Fc.forEach((f, fi) => { for (const i of f) { sF[i * 3] += fp[fi][0]; sF[i * 3 + 1] += fp[fi][1]; sF[i * 3 + 2] += fp[fi][2]; cF[i]++; } });
  const ep = E.map((e) => {
    const A = V[e.a], B = V[e.b], m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
    for (const i of [e.a, e.b]) { sR[i * 3] += m[0]; sR[i * 3 + 1] += m[1]; sR[i * 3 + 2] += m[2]; cR[i]++; }
    if (e.f.length !== 2) return m; const f1 = fp[e.f[0]], f2 = fp[e.f[1]];
    return [(A[0] + B[0] + f1[0] + f2[0]) / 4, (A[1] + B[1] + f1[1] + f2[1]) / 4, (A[2] + B[2] + f1[2] + f2[2]) / 4];
  });
  const NV = [];
  for (let i = 0; i < nv; i++) {
    const n = cR[i], p = V[i]; if (!n || cF[i] !== n) { NV.push(p.slice()); continue; }
    NV.push([0, 1, 2].map((j) => (sF[i * 3 + j] / cF[i] + 2 * sR[i * 3 + j] / n + (n - 3) * p[j]) / n));
  }
  for (const p of fp) NV.push(p); for (const p of ep) NV.push(p);
  const ei = (a, b) => nv + nf + emap.get(key(a, b)).i, NF = [];
  Fc.forEach((f, fi) => { const n = f.length; for (let k = 0; k < n; k++) { const a = f[k], b = f[(k + 1) % n], z = f[(k + n - 1) % n]; NF.push([a, ei(a, b), nv + fi, ei(z, a)]); } });
  return { V: NV, F: NF };
}
// торон бүтэц (cage): box1 — 6 дөрвөлжин, box3 — тулгуур ирмэгтэй, tri — гурвалжин, cyl8 — n-gon таг, cylq — дөрвөлжин тор таг
function cageOf(kind, d) {
  const V = [], F = [], idx = new Map(), vid = (p) => { const k = p.map((v) => Math.round(v * 1e5)).join(","); if (!idx.has(k)) { idx.set(k, V.length); V.push(p); } return idx.get(k); };
  if (kind === "box1" || kind === "box3" || kind === "tri") {
    const cs = kind === "box3" ? [-1, -1 + 2 * d, 1 - 2 * d, 1] : [-1, 1];
    for (let a = 0; a < 3; a++) for (const s of [1, -1]) {
      const b = s > 0 ? (a + 1) % 3 : (a + 2) % 3, c = s > 0 ? (a + 2) % 3 : (a + 1) % 3, P3 = (i, j) => { const p = [0, 0, 0]; p[a] = s; p[b] = cs[i]; p[c] = cs[j]; return vid(p); };
      for (let i = 0; i < cs.length - 1; i++) for (let j = 0; j < cs.length - 1; j++) {
        const q = [P3(i, j), P3(i + 1, j), P3(i + 1, j + 1), P3(i, j + 1)];
        if (kind === "tri") F.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]); else F.push(q);
      }
    }
  } else {
    const n = 8, t = [], b = [];
    for (let k = 0; k < n; k++) { const a = k * TAU / n; t.push(vid([Math.cos(a), 1, Math.sin(a)])); b.push(vid([Math.cos(a), -1, Math.sin(a)])); }
    for (let k = 0; k < n; k++) F.push([b[k], t[k], t[(k + 1) % n], b[(k + 1) % n]]);
    if (kind === "cyl8") { F.push(t.slice().reverse()); F.push(b.slice()); }
    else { const ct = vid([0, 1, 0]), cb = vid([0, -1, 0]); for (let i = 0; i < 4; i++) { F.push([ct, t[(2 * i + 2) % n], t[2 * i + 1], t[2 * i]]); F.push([cb, b[2 * i], b[2 * i + 1], b[(2 * i + 2) % n]]); } }
  }
  return { V, F };
}
function meshStats(V, Fc) {
  const val = new Uint16Array(V.length), seen = new Set(); let tri = 0, quad = 0, ngon = 0, vol = 0;
  for (const f of Fc) {
    const n = f.length; if (n === 3) tri++; else if (n === 4) quad++; else ngon++;
    for (let k = 0; k < n; k++) { const a = f[k], b = f[(k + 1) % n], kk = a < b ? a * 1048576 + b : b * 1048576 + a; if (!seen.has(kk)) { seen.add(kk); val[a]++; val[b]++; } }
    const p0 = V[f[0]]; for (let k = 1; k < n - 1; k++) { const p1 = V[f[k]], p2 = V[f[k + 1]]; vol += (p0[0] * (p1[1] * p2[2] - p1[2] * p2[1]) - p0[1] * (p1[0] * p2[2] - p1[2] * p2[0]) + p0[2] * (p1[0] * p2[1] - p1[1] * p2[0])) / 6; }
  }
  let p3 = 0, p5 = 0, p6 = 0; for (const v of val) { if (v === 3) p3++; else if (v === 5) p5++; else if (v >= 6) p6++; }
  return { val, tri, quad, ngon, vol, p3, p5, p6, edges: seen.size };
}
M.model = (X) => {
  const P = X.p, mine = [], SC = 1.3, CY = 2.5;
  const CN = { box1: "Шоо (6 квад)", box3: "Шоо + тулгуур ирмэг", tri: "Шоо (гурвалжин)", cyl8: "Цилиндр, 8-gon таг", cylq: "Цилиндр, квад тор таг" };
  const UVN = { box: "Хайрцаг (давхардсан)", cross: "Загалмай задаргаа", pack: "3×2 нягт багц", sphere: "Бөмбөрцөг проекц" };
  /* ---- эргэдэг тавцан, загвар, утсан хүрээ, туйлын тэмдэг ---- */
  const tt = new T.Group(); X.add(tt, -2.2, 0, 0.2);
  tt.add(X.cyl(1.9, 2.0, 0.3, "#334155", { m: 0.4, r: 0.4, seg: 48 }));
  const col = X.cyl(0.22, 0.3, CY - 1.3 * SC - 0.05, "#64748b", { m: 0.5 }); col.position.y = 0.3; tt.add(col);
  const spin = new T.Group(); spin.position.y = CY; tt.add(spin);
  const [ccv, cc] = canvas(512, 512); { const n = 8, s = 64; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { cc.fillStyle = (i + j) % 2 ? "#7c3aed" : "#e9d5ff"; cc.fillRect(i * s, j * s, s, s); txt(cc, "ABCDEFGH"[i] + (n - j), i * s + s / 2, j * s + s / 2, { f: F(20, 800), a: "center", c: (i + j) % 2 ? "#f5f3ff" : "#4c1d95" }); } }
  const ctx2 = ctex(ccv); ctx2.wrapS = ctx2.wrapT = T.RepeatWrapping;
  const mtl = new T.MeshStandardMaterial({ map: ctx2, roughness: 0.55, side: T.DoubleSide }), mtlF = own(X, "#c4b5fd", { r: 0.5 }); mine.push(mtl, mtlF, ctx2);
  const mesh = new T.Mesh(new T.BufferGeometry(), mtl); mesh.scale.setScalar(SC); spin.add(mesh); X.tag(mesh, "Дэд хуваасан гадаргуу (Катмулл–Кларк) — шалгах дөрвөлжин бүхий UV текстур");
  const lmC = new T.LineBasicMaterial({ color: X.col("#f97316"), toneMapped: false }), lmW = new T.LineBasicMaterial({ color: X.col("#1e1b4b"), transparent: true, opacity: 0.45, toneMapped: false }); mine.push(lmC, lmW);
  const cageL = new T.LineSegments(new T.BufferGeometry(), lmC); cageL.scale.setScalar(SC); cageL.renderOrder = 3; spin.add(cageL);
  const wireL = new T.LineSegments(new T.BufferGeometry(), lmW); wireL.scale.setScalar(SC * 1.003); spin.add(wireL);
  const NPOLE = 64, poles = imesh(X, new T.SphereGeometry(0.075, 10, 8), own(X, "#ffffff", { r: 0.3 }), NPOLE, spin);
  const cP3 = X.col("#38bdf8"), cP5 = X.col("#f97316"), cP6 = X.col("#ef4444");
  for (let i = 0; i < NPOLE; i++) { hide(poles, i); poles.setColorAt(i, cP3); }
  X.tag(cageL, "Торон бүтэц (cage) — загварчлагчийн засварладаг бага полигон");
  /* ---- UV засварлагчийн монитор ---- */
  const mon = monAt(X, 4.3, -0.6, 5.6, 3.2, -0.25), c = mon.ctx;
  let S = null, spinOn = true; const [tcv, tcc] = canvas(128, 128);
  const cageV = () => cageOf(P.cage, clamp(+P.d, 0.03, 0.45));
  function subdivide(cg, lv) { let m = cg; for (let i = 0; i < lv; i++) m = ccSub(m.V, m.F); return m; }
  // ирмэгийн радиус r/a: хэвтээ (шоо) эсвэл босоо (цилиндр) огтлолоор тойргийн нумын хазайлтаас
  function edgeR(V, cyl) {
    let a = 0, b = 0, e = 0;
    if (!cyl) { for (const p of V) if (Math.abs(p[1]) < 0.25) { const x = Math.abs(p[0]), z = Math.abs(p[2]); a = Math.max(a, x); b = Math.max(b, z); e = Math.max(e, (x + z) / Math.SQRT2); } }
    else { for (const p of V) { const r = Math.hypot(p[0], p[2]), y = Math.abs(p[1]); if (y < 0.2) a = Math.max(a, r); b = Math.max(b, y); e = Math.max(e, (r + y) / Math.SQRT2); } }
    if (!a || !b) return 0; return clamp((a + b - Math.SQRT2 * e) / (2 - Math.SQRT2) / Math.min(a, b), 0, 1);
  }
  function uvOf(p, nx, ny, nz, ext) {
    const ax = Math.abs(nx) >= Math.abs(ny) && Math.abs(nx) >= Math.abs(nz) ? 0 : Math.abs(ny) >= Math.abs(nz) ? 1 : 2, sg = [nx, ny, nz][ax] < 0 ? -1 : 1;
    if (P.uv === "sphere") { const r = Math.hypot(p[0], p[1], p[2]) || 1; return [0.5 + Math.atan2(p[2], p[0]) / TAU, 0.5 + Math.asin(clamp(p[1] / r, -1, 1)) / Math.PI]; }
    const nz2 = (v) => (v / ext + 1) / 2; let u, v;
    if (ax === 0) { u = nz2(-sg * p[2]); v = nz2(p[1]); } else if (ax === 1) { u = nz2(p[0]); v = nz2(-sg * p[2]); } else { u = nz2(sg * p[0]); v = nz2(p[1]); }
    const isl = ax * 2 + (sg < 0 ? 1 : 0);
    if (P.uv === "cross") { const cl = [[2, 1], [0, 1], [1, 2], [1, 0], [1, 1], [3, 1]][isl]; return [(cl[0] + u) * 0.25, (cl[1] + v) * 0.25]; }
    if (P.uv === "pack") { const cl = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]][isl], pd = 0.012, k = 1 / 3 - 2 * pd; return [cl[0] / 3 + pd + u * k, cl[1] / 3 + pd + v * k]; }
    return [u, v];
  }
  function rebuild() {
    const cg = cageV(), lv = clamp(+P.lv | 0, 0, 3), m = subdivide(cg, lv), cs = meshStats(cg.V, cg.F), ms = meshStats(m.V, m.F);
    let ext = 0; for (const p of m.V) ext = Math.max(ext, Math.abs(p[0]), Math.abs(p[1]), Math.abs(p[2])); ext = ext || 1;
    // гөлгөр нормаль (талбайгаар жинлэсэн)
    const vn = new Float64Array(m.V.length * 3), fn = [];
    for (const f of m.F) { let x = 0, y = 0, z = 0; for (let k = 0; k < f.length; k++) { const a = m.V[f[k]], b = m.V[f[(k + 1) % f.length]]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); } fn.push([x, y, z]); for (const i of f) { vn[i * 3] += x; vn[i * 3 + 1] += y; vn[i * 3 + 2] += z; } }
    let nt = 0; for (const f of m.F) nt += f.length - 2;
    const pos = new Float32Array(nt * 9), nor = new Float32Array(nt * 9), uv = new Float32Array(nt * 6), a3 = new Float64Array(nt), aU = new Float64Array(nt);
    const k3 = (+P.size / 2) / ext; let t = 0;
    m.F.forEach((f, fi) => {
      const n = fn[fi], uvs = f.map((i) => uvOf(m.V[i], n[0], n[1], n[2], ext));
      if (P.uv === "sphere") { let mn = 1e9, mx = -1e9; for (const q of uvs) { mn = Math.min(mn, q[0]); mx = Math.max(mx, q[0]); } if (mx - mn > 0.5) for (const q of uvs) if (q[0] < 0.5) q[0] += 1; }
      for (let k = 1; k < f.length - 1; k++) {
        const ids = [0, k, k + 1];
        ids.forEach((j, r) => { const vi = f[j], p = m.V[vi], o = t * 9 + r * 3, l = Math.hypot(vn[vi * 3], vn[vi * 3 + 1], vn[vi * 3 + 2]) || 1;
          pos[o] = p[0] / ext; pos[o + 1] = p[1] / ext; pos[o + 2] = p[2] / ext; nor[o] = vn[vi * 3] / l; nor[o + 1] = vn[vi * 3 + 1] / l; nor[o + 2] = vn[vi * 3 + 2] / l; uv[t * 6 + r * 2] = uvs[j][0]; uv[t * 6 + r * 2 + 1] = uvs[j][1]; });
        const A = m.V[f[0]], B = m.V[f[k]], C = m.V[f[k + 1]], ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
        a3[t] = 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) * k3 * k3;
        const q0 = uvs[0], q1 = uvs[k], q2 = uvs[k + 1]; aU[t] = 0.5 * Math.abs((q1[0] - q0[0]) * (q2[1] - q0[1]) - (q2[0] - q0[0]) * (q1[1] - q0[1])); t++;
      }
    });
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("normal", new T.BufferAttribute(nor, 3)); g.setAttribute("uv", new T.BufferAttribute(uv, 2));
    mesh.geometry.dispose(); mesh.geometry = g; mesh.material = P.tex ? mtl : mtlF;
    // утсан хүрээ: cage ба дэд хуваасан тор
    const lineGeo = (V, Fs, sc) => { const s = new Set(), arr = []; for (const f of Fs) for (let k = 0; k < f.length; k++) { const a = f[k], b = f[(k + 1) % f.length], kk = a < b ? a * 1048576 + b : b * 1048576 + a; if (s.has(kk)) continue; s.add(kk); arr.push(V[a][0] / sc, V[a][1] / sc, V[a][2] / sc, V[b][0] / sc, V[b][1] / sc, V[b][2] / sc); }
      const lg = new T.BufferGeometry(); lg.setAttribute("position", new T.BufferAttribute(new Float32Array(arr), 3)); return lg; };
    cageL.geometry.dispose(); cageL.geometry = lineGeo(cg.V, cg.F, ext); cageL.visible = !!P.cage0;
    wireL.geometry.dispose(); wireL.geometry = P.wire ? lineGeo(m.V, m.F, ext) : new T.BufferGeometry(); wireL.visible = !!P.wire;
    let np = 0; ms.val.forEach((v, i) => { if (v === 4 || np >= NPOLE) return; const p = m.V[i]; put(poles, np, p[0] / ext * SC, p[1] / ext * SC, p[2] / ext * SC); poles.setColorAt(np, v === 3 ? cP3 : v === 5 ? cP5 : cP6); np++; });
    for (let i = np; i < NPOLE; i++) hide(poles, i); poles.instanceMatrix.needsUpdate = true; if (poles.instanceColor) poles.instanceColor.needsUpdate = true; poles.visible = !!P.pole;
    // UV: сунгалт, нягт, давхцал, ашиглалт (128×128 растр)
    let s3 = 0, sU = 0; for (let i = 0; i < nt; i++) { s3 += a3[i]; sU += aU[i]; } const rho = sU / (s3 || 1);
    let ss = 0; for (let i = 0; i < nt; i++) if (a3[i] > 0) { const l2 = Math.log2(Math.max(aU[i], 1e-12) / a3[i] / rho); ss += a3[i] * l2 * l2; }
    const R = 128, cov = new Uint8Array(R * R);
    for (let i = 0; i < nt; i++) {
      const u0 = uv[i * 6] * R, v0 = uv[i * 6 + 1] * R, u1 = uv[i * 6 + 2] * R, v1 = uv[i * 6 + 3] * R, u2 = uv[i * 6 + 4] * R, v2 = uv[i * 6 + 5] * R, den = (v1 - v2) * (u0 - u2) + (u2 - u1) * (v0 - v2);
      if (Math.abs(den) < 1e-9) continue;
      for (let y = Math.floor(Math.min(v0, v1, v2)); y <= Math.ceil(Math.max(v0, v1, v2)); y++) for (let x = Math.floor(Math.min(u0, u1, u2)); x <= Math.ceil(Math.max(u0, u1, u2)); x++) {
        const px = x + 0.5, py = y + 0.5, l0 = ((v1 - v2) * (px - u2) + (u2 - u1) * (py - v2)) / den, l1 = ((v2 - v0) * (px - u2) + (u0 - u2) * (py - v2)) / den;
        if (l0 < 0 || l1 < 0 || l0 + l1 > 1) continue; const xi = ((x % R) + R) % R, yi = ((y % R) + R) % R, o = yi * R + xi; if (cov[o] < 255) cov[o]++;
      }
    }
    let used = 0, over = 0; for (const v of cov) { if (v) used++; if (v > 1) over++; }
    let am = 0, a2 = 0, nq = 0; for (const f of m.F) { const A = m.V[f[0]], B = m.V[f[1]], C = m.V[f[2]], ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2]; const ar = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx); am += ar; a2 += ar * ar; nq++; }
    am /= nq; const cv = Math.sqrt(Math.max(0, a2 / nq - am * am)) / (am || 1);
    S = { cg, m, cs, ms, lv, nt, ext, vr: ms.vol / (cs.vol || 1), r: lv ? edgeR(m.V, P.cage === "cyl8" || P.cage === "cylq") : 0, dens: +P.tex2 * Math.sqrt(rho), str: Math.sqrt(ss / (s3 || 1)),
      util: used / (R * R), over: over / Math.max(1, used), cov, uv, cv };
    drawMon();
  }
  function drawMon() {
    if (!S) return; const W = mon.W, H = mon.H, U = 500, x0 = 24, y0 = 54;
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H); txt(c, `UV засварлагч — ${UVN[P.uv]}`, 24, 28, { f: F(22, 800) });
    c.globalAlpha = 0.35; c.drawImage(ccv, x0, y0, U, U); c.globalAlpha = 1;
    const R = 128, id = c.createImageData(R, R); for (let i = 0; i < R * R; i++) { const v = S.cov[i], yy = R - 1 - ((i / R) | 0), o = (yy * R + (i % R)) * 4; if (v > 1) { id.data[o] = 239; id.data[o + 1] = 68; id.data[o + 2] = 68; id.data[o + 3] = 150; } else if (v) { id.data[o] = 56; id.data[o + 1] = 189; id.data[o + 2] = 248; id.data[o + 3] = 60; } }
    tcc.putImageData(id, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(tcv, x0, y0, U, U); c.imageSmoothingEnabled = true;
    c.strokeStyle = "rgba(226,232,240,.55)"; c.lineWidth = S.nt > 3000 ? 0.6 : 1; c.beginPath(); const uv = S.uv;
    for (let i = 0; i < S.nt; i++) { const q = (j) => [x0 + (uv[i * 6 + j * 2] % 1) * U, y0 + U - (uv[i * 6 + j * 2 + 1] % 1) * U]; const a = q(0), b = q(1), d = q(2); if (Math.abs(a[0] - b[0]) > U / 2 || Math.abs(a[0] - d[0]) > U / 2) continue; c.moveTo(...a); c.lineTo(...b); c.lineTo(...d); c.closePath(); }
    c.stroke(); c.strokeStyle = "#64748b"; c.lineWidth = 2; c.strokeRect(x0, y0, U, U);
    const L2 = [["Торон бүтэц", CN[P.cage]], ["Квад / гурвалж. / n-gon", `${S.cs.quad} / ${S.cs.tri} / ${S.cs.ngon}`], ["Туйл 3 / 5 / 6+ (cage)", `${S.cs.p3} / ${S.cs.p5} / ${S.cs.p6}`],
      [`Түвшин ${S.lv}: нүүр / орой`, `${S.m.F.length} / ${S.m.V.length}`], ["Гурвалжин (рендер)", S.nt], ["Эзлэхүүн V/V₀", nf(S.vr, 3)], ["Ирмэгийн радиус r/a", nf(S.r, 3) + `  (зорилт ${nf(+P.rt, 2)})`],
      ["Квадын талбайн CV", nf(S.cv * 100, 1) + " %"], ["Texel density", `${nf(S.dens, 0)} px/м (зорилт ${P.td})`], ["Сунгалт σ(log₂)", nf(S.str, 3)], ["UV ашиглалт", nf(S.util * 100, 1) + " %"], ["UV давхцал", nf(S.over * 100, 1) + " %"]];
    L2.forEach(([k, v], i) => { txt(c, k, 548, 70 + i * 40, { f: F(18, 600), c: "#94a3b8" }); txt(c, String(v), W - 20, 70 + i * 40, { f: F(19, 800), a: "right", c: "#f1f5f9" }); });
    mon.refresh();
  }
  function evaluate(silent) {
    const s = S, rt = +P.rt, tdv = +P.td;
    const s1 = clamp(1 - Math.abs(s.r - rt) / 0.1, 0, 1), s2 = s.cs.tri ? 0 : s.cs.ngon ? 0.5 : 1, s3 = s.over < 0.01 ? 1 : 0, s4 = clamp(1 - (s.str - 0.15) / 0.35, 0, 1);
    const dd = Math.abs(s.dens / tdv - 1), s5 = dd <= 0.25 ? 1 : dd <= 0.5 ? 0.5 : 0, s6 = clamp(s.util / 0.5, 0, 1);
    const sc = Math.round(30 * s1 + 20 * s2 + 15 * s3 + 15 * s4 + 10 * s5 + 10 * s6);
    X.row([CN[P.cage], P.cage === "box3" ? +nf(+P.d, 2) : "—", s.lv, s.m.F.length, s.cs.p3 + s.cs.p5 + s.cs.p6, +nf(s.r, 3), +nf(s.vr, 3), UVN[P.uv], +nf(s.dens, 0), +nf(s.str, 3), +nf(s.over * 100, 1), sc]);
    if (silent) return;
    const tips = [];
    if (s1 < 0.8) tips.push(`ирмэгийн радиус r/a = ${nf(s.r, 3)}, зорилт ${nf(rt, 2)} — ${P.cage === "box3" ? "тулгуур ирмэгийн зай d-г " + (s.r > rt ? "багасга" : "ихэсгэ") : "тулгуур ирмэг (support loop) нэм"}`);
    if (s2 < 1) tips.push(s.cs.tri ? "гурвалжин нүүр дэд хуваахад долгион, хонхор үүсгэнэ — квад топологи ашигла" : "n-gon таг төвдөө олон валенттай туйл үүсгэнэ — квад тор таг (grid fill) хий");
    if (!s3) tips.push(`UV давхцал ${nf(s.over * 100, 0)} % — bake хийх, текстур зурахад давхцалгүй (unique) задаргаа хэрэгтэй`);
    if (s4 < 1) tips.push(`сунгалт σ = ${nf(s.str, 2)} — проекц нь гадаргуутай таарахгүй, оёдол (seam) нэмж задал`);
    if (s5 < 1) tips.push(`texel density ${nf(s.dens, 0)} px/м — зорилт ${tdv}: текстурын хэмжээ эсвэл UV масштабыг тохируул`);
    X.result(`<b>Загварын үнэлгээ: ${sc}/100</b> — ${CN[P.cage]}, түвшин ${s.lv}, ${s.m.F.length} квад; r/a = ${nf(s.r, 3)}, V/V₀ = ${nf(s.vr, 3)}, UV: ${UVN[P.uv]}.` + (tips.length ? "<br>• " + tips.join("<br>• ") : "<br>Топологи цэвэр, ирмэгийн хэлбэр зорилттой, UV давхцалгүй — production-д бэлэн."));
    X.step(5);
  }
  function sweep() {
    const a = [], b = [], ds = []; for (let d = 0.04; d <= 0.45 + 1e-9; d += 0.035) ds.push(+d.toFixed(3));
    for (const d of ds) { const cg = cageOf("box3", d), m2 = subdivide(cg, 2), m3 = ccSub(m2.V, m2.F); a.push([d, edgeR(m2.V, false)]); b.push([d, edgeR(m3.V, false)]); }
    X.plotSet(0, a); X.plotSet(1, b); X.step(2);
    X.note("Тулгуур ирмэг ирмэгт ойртох тусам радиус шугаман багасна — дэд хуваалтын түвшин нэмэхэд бараг өөрчлөгдөхгүй (хязгаарын гадаргуу)");
  }

  return {
    title: "Полигон загварчлал: Катмулл–Кларкийн дэд хуваалт, тулгуур ирмэг, туйл ба UV задлал",
    goal: "Торон бүтцийн (cage) <b>топологийг</b> (квад, гурвалжин, n-gon, туйл) харьцуулж Катмулл–Кларкийн дэд хуваалтын үр дүнг үнэлэх; <b>тулгуур ирмэгийн</b> зайгаар ирмэгийн радиусыг зорилтод хүргэх; эзлэхүүний агшилтыг хэмжих; <b>UV задлалын</b> давхцал, сунгалт, ашиглалт, texel density-г шалгаж production-д бэлэн загвар гаргах.",
    kit: ["3D засварлагч (дэд хуваалт, edge loop, UV засварлагч)", "Эргэдэг тавцан (turntable) — 360° шалгалт", "Шалгах дөрвөлжин текстур (checker) 8×8", "Загварын техникийн даалгавар: хэмжээ, радиус, texel density"],
    theory: "<p><b>Катмулл–Кларк (1978):</b> нүүрийн цэг F = оройнуудын дундаж; ирмэгийн цэг E = (V₁ + V₂ + F₁ + F₂)/4; хуучин орой V′ = (F̄ + 2R̄ + (n − 3)V)/n — F̄, R̄: зэргэлдээ нүүрийн цэг ба ирмэгийн дундын дундаж, n — валент. Алхам бүрд n талт нүүр n квад болно (квадын тоо ×4).</p>" +
      "<p><b>Туйл:</b> валент 3 (N-pole) ба 5+ (E-pole) орой хязгаарын гадаргууд муруйлтын жигд бус байдал үүсгэнэ; n-gon нүүр төвдөө n валенттай туйл болно. Гурвалжин нь дэд хуваахад долгион, хонхор өгнө — хөдөлгөөнт дүрд квад топологи, ирмэгийн урсгал (edge flow) шаардлагатай.</p>" +
      "<p><b>Тулгуур ирмэг (support/holding loop):</b> ирмэгт ойр нэмсэн edge loop хязгаарын гадаргууг тэр хүртэл «чангална»: ирмэгийн радиус r ≈ k·d (d — ирмэгээс loop хүртэлх зай). Радиусыг огтлолын нумын хамгийн их хазайлтаас r = (a + b − √2·e)/(2 − √2) гэж хэмжинэ. Дэд хуваалт эзлэхүүнийг агшаадаг (V/V₀ &lt; 1).</p>" +
      "<p><b>UV:</b> сунгалт σ = √(Σa·(log₂(ρᵢ/ρ̄))²/Σa), ρ = A<sub>UV</sub>/A<sub>3D</sub>; texel density = N<sub>текстур</sub>·√ρ̄ (px/м). Давхцал (overlap) bake, lightmap-д алдаа өгнө; ашиглалт (utilization) өндөр байх тусам нягт. Тоглоомын prop-ын нийтлэг зорилт 512–1024 px/м (сургалтын утга).</p>",
    safety: "Компьютерийн ажлын байр: дэлгэцийн дээд ирмэг нүдний түвшинд, 50–70 см зайд; 20-20-20 дүрэм (20 минут тутамд 20 фут/6 м зайд 20 с харах); хулганы шуу, бугуйг тулгуур дээр шулуун байлгаж RSI-ээс сэргийл.",
    steps: ["Торон бүтцийн төрлийг сонгож топологи, туйлыг шалгана", "Дэд хуваалтын түвшинг нэмж нүүр, оройн тоо, эзлэхүүнийг уншина", "Тулгуур ирмэгийн зайг шүүрдэж ирмэгийн радиусын хамаарлыг байгуулна", "UV проекцыг сонгож давхцал, сунгалтыг шалгана", "Текстурын хэмжээ, объектын хэмжээгээр texel density-г зорилтод тааруулна", "Загварыг үнэлж дүгнэнэ"],
    params: [
      { k: "cage", n: "Торон бүтэц (cage)", opts: Object.entries(CN), v: "box3" },
      { k: "d", n: "Тулгуур ирмэгийн зай d", min: 0.03, max: 0.45, step: 0.01, v: 0.25 },
      { k: "lv", n: "Дэд хуваалтын түвшин", min: 0, max: 3, step: 1, v: 2 },
      { k: "rt", n: "Зорилтот ирмэгийн радиус r/a", min: 0.05, max: 0.6, step: 0.01, v: 0.15 },
      { k: "uv", n: "UV задлал", opts: Object.entries(UVN), v: "box" },
      { k: "tex2", n: "Текстурын хэмжээ", opts: [["1024", "1024 px"], ["2048", "2048 px"], ["4096", "4096 px"]], v: "2048" },
      { k: "size", n: "Объектын хэмжээ (ирмэг)", u: "м", min: 0.2, max: 3, step: 0.05, v: 0.5 },
      { k: "td", n: "Зорилтот texel density", opts: [["512", "512 px/м"], ["1024", "1024 px/м"], ["2048", "2048 px/м"]], v: "1024" },
      { k: "tex", n: "Шалгах текстур", bool: true, v: true },
      { k: "cage0", n: "Торон бүтцийг харуулах", bool: true, v: true },
      { k: "wire", n: "Дэд хуваасан тор", bool: true, v: false },
      { k: "pole", n: "Туйлыг тэмдэглэх", bool: true, v: true },
    ],
    actions: [{ k: "eval", n: "Загварыг үнэлэх", pri: true, icon: "check" }, { k: "sweep", n: "Тулгуур ирмэгийн шүүрдэлт", icon: "chart" }, { k: "spin", n: "Эргэлт зогсоох", icon: "pause" }],
    chart: { x: "Тулгуур ирмэгийн зай d", y: "Ирмэгийн радиус r/a", type: "line", series: [{ n: "Түвшин 2", c: "#f97316" }, { n: "Түвшин 3", c: "#7c3aed" }] },
    cols: ["Торон бүтэц", "d", "Түвшин", "Квад", "Туйл (cage)", "r/a", "V/V₀", "UV", "px/м", "Сунгалт σ", "Давхцал, %", "Оноо"],
    view: { pos: [0.6, 5.6, 11.2], target: [0.6, 2.2, 0] },
    reset() { rebuild(); X.result(null); },
    onParam(k) { if (k === "tex") { mesh.material = P.tex ? mtl : mtlF; return; } if (k === "cage0") { cageL.visible = !!P.cage0; return; } if (k === "pole") { poles.visible = !!P.pole; return; }
      rebuild(); if (k === "cage") X.step(0); if (k === "lv") X.step(1); if (k === "uv") X.step(3); if (k === "tex2" || k === "size" || k === "td") X.step(4); },
    onAction(k) {
      if (!S) return;
      if (k === "eval") evaluate(false);
      else if (k === "sweep") sweep();
      else if (k === "spin") { spinOn = !spinOn; X.act("spin", { n: spinOn ? "Эргэлт зогсоох" : "Эргүүлэх", icon: spinOn ? "pause" : "play" }); }
    },
    tick(dt) { if (spinOn) spin.rotation.y += clamp(fin(dt), 0, 0.05) * 0.5; },
    read() {
      if (!S) return [];
      return [["Нүүр (түвшин " + S.lv + ")", S.m.F.length], ["Орой", S.m.V.length], ["Туйл (cage)", S.cs.p3 + S.cs.p5 + S.cs.p6], ["Ирмэгийн радиус r/a", nf(S.r, 3)], ["Texel density", nf(S.dens, 0), "px/м"], ["UV давхцал", nf(S.over * 100, 1), "%"]];
    },
    busy: () => false,
    snap: () => ({ sp: spinOn }),
    load(s) { if (!s) return; spinOn = s.sp !== false; X.act("spin", { n: spinOn ? "Эргэлт зогсоох" : "Эргүүлэх", icon: spinOn ? "pause" : "play" }); },
    dispose() { disposeAll(mine); },
  };
};

/* ======================= 3d — график засварлагч: F-муруй, тангенс, камерын тэргэнцэр ба pan, judder ======================= */
const bez = (p0, p1, p2, p3, s) => { const u = 1 - s; return u * u * u * p0 + 3 * u * u * s * p1 + 3 * u * s * s * p2 + s * s * s * p3; };
// түлхүүрийн тангенс (утга/с): spline — Catmull–Rom; clamped/plateau — Fritsch–Carlson (хэтрэлтгүй); flat — 0
function tangents(K, mode) {
  const n = K.length, m = new Array(n).fill(0), dl = [];
  for (let i = 0; i < n - 1; i++) dl.push((K[i + 1].v - K[i].v) / ((K[i + 1].t - K[i].t) || 1e-9));
  if (mode === "flat" || mode === "step" || mode === "linear") return m;
  for (let i = 1; i < n - 1; i++) m[i] = (K[i + 1].v - K[i - 1].v) / ((K[i + 1].t - K[i - 1].t) || 1e-9);
  if (mode === "spline") { m[0] = dl[0]; m[n - 1] = dl[n - 2]; return m; }
  for (let i = 1; i < n - 1; i++) { if (dl[i - 1] * dl[i] <= 0) m[i] = 0; else { const lim = 3 * Math.min(Math.abs(dl[i - 1]), Math.abs(dl[i])); m[i] = Math.sign(m[i]) * Math.min(Math.abs(m[i]), lim); } }
  if (mode === "clamped") { m[0] = dl[0]; m[n - 1] = dl[n - 2]; }
  return m;
}
// жинтэй Безье сегмент: x(s) = Bezier(t₀, t₀ + wΔ, t₁ − wΔ, t₁) — s-ийг хоёртын хайлтаар олно
function evalC(K, m, mode, w, t) {
  const n = K.length; if (t <= K[0].t) return K[0].v; if (t >= K[n - 1].t) return K[n - 1].v;
  let i = 0; while (i < n - 2 && t >= K[i + 1].t) i++;
  const a = K[i], b = K[i + 1], dt = b.t - a.t;
  if (mode === "step") return a.v; if (mode === "linear") return a.v + (b.v - a.v) * (t - a.t) / dt;
  const x1 = a.t + w * dt, x2 = b.t - w * dt, y1 = a.v + w * dt * m[i], y2 = b.v - w * dt * m[i + 1];
  let lo = 0, hi = 1, s = 0.5; for (let k = 0; k < 26; k++) { s = (lo + hi) / 2; if (bez(a.t, x1, x2, b.t, s) < t) lo = s; else hi = s; }
  return bez(a.v, y1, y2, b.v, s);
}
M["3d"] = (X) => {
  const P = X.p, SW = 24.89, ZB = 10, XS = 3, ZS = 3, NMAX = 8 * 60 + 2, fr = gate(10), mine = [];
  const ITN = { step: "Step", linear: "Linear", spline: "Spline", clamped: "Clamped", plateau: "Plateau", flat: "Flat" };
  const sx = (xm) => -5.2 + xm * 1.25, TZ = 1.25;
  /* ---- зураг авалтын талбай: дэвсгэр хана, жүжигчин, төмөр зам, тэргэнцэр ---- */
  const [wcv, wc] = canvas(1024, 320); { const g = wc.createLinearGradient(0, 0, 0, 320); g.addColorStop(0, "#1e293b"); g.addColorStop(1, "#334155"); wc.fillStyle = g; wc.fillRect(0, 0, 1024, 320);
    const r = rng(7); for (let x = 0; x < 1024;) { const w = 30 + r() * 60, h = 60 + r() * 200; wc.fillStyle = r() < 0.5 ? "#0f172a" : "#1f2a44"; wc.fillRect(x, 320 - h, w, h); wc.fillStyle = "rgba(250,204,21,.55)"; for (let k = 0; k < h / 22; k++) for (let j = 0; j < w / 16 - 1; j++) if (r() < 0.35) wc.fillRect(x + 6 + j * 16, 320 - h + 8 + k * 22, 7, 10); x += w + 4; }
    for (let i = 0; i <= 16; i++) seg(wc, i * 64, 0, i * 64, 320, "rgba(148,163,184,.12)", 1); }
  const wall = new T.Mesh(new T.PlaneGeometry(14, 4.4), new T.MeshStandardMaterial({ map: ctex(wcv), roughness: 0.9 })); X.add(wall, -0.6, 2.2, -3.35); X.tag(wall, "Дэвсгэр (10 м зайд гэж тооцно) — panning-ийн judder-ийг үүгээр үнэлнэ");
  const actor = new T.Group(); X.add(actor, sx(XS), 0, TZ - ZS * 1.1);
  const body = X.cyl(0.32, 0.4, 2.2, "#f97316", { r: 0.5 }); actor.add(body); const hd = X.sphere(0.32, "#fed7aa"); hd.position.y = 2.55; actor.add(hd);
  X.tag(actor, "Жүжигчин (субъект) — камераас 3 м зайд");
  [TZ - 0.28, TZ + 0.28].forEach((z) => X.add(X.box(9.0, 0.06, 0.07, "#9ca3af", { m: 0.85, r: 0.3 }), -0.9, 0, z));
  const sl = imesh(X, new T.BoxGeometry(0.16, 0.04, 0.9), own(X, "#57534e", { r: 0.9 }), 12); for (let i = 0; i < 12; i++) put(sl, i, -5.2 + i * 0.78, 0.02, TZ); sl.instanceMatrix.needsUpdate = true;
  const cart = new T.Group(); X.add(cart, sx(0), 0.06, TZ);
  cart.add(X.rbox(1.1, 0.26, 0.9, 0.05, "#1f2937", { r: 0.5 }));
  [[-0.4, -0.3], [0.4, -0.3], [-0.4, 0.3], [0.4, 0.3]].forEach(([x, z]) => { const w = X.cyl(0.1, 0.1, 0.08, "#475569", { m: 0.6 }); w.rotation.x = Math.PI / 2; w.position.set(x, 0.05, z + (z > 0 ? -0.04 : 0.04)); cart.add(w); });
  const colm = X.cyl(0.08, 0.1, 1.45, "#64748b", { m: 0.7 }); colm.position.y = 0.26; cart.add(colm);
  const head = new T.Group(); head.position.y = 1.8; cart.add(head);
  head.add(X.rbox(0.42, 0.42, 0.62, 0.05, "#111827", { r: 0.4 }));
  const lens = X.cyl(0.13, 0.13, 0.42, "#374151", { m: 0.6 }); lens.rotation.x = -Math.PI / 2; lens.position.set(0, 0.21, -0.31); head.add(lens);
  const fru = lsegs(X, 8, "#facc15", { parent: head, op: 0.8 });
  X.tag(cart, "Камерын тэргэнцэр (dolly) ба pan толгой — түлхүүрээр хөдөлнө");
  const trail = imesh(X, new T.SphereGeometry(0.05, 8, 6), own(X, "#ffffff", { r: 0.4, e: "#334155", ei: 0.3 }), NMAX); const heat = pal(X, HEAT);
  /* ---- монитор: график засварлагч ба камерын кадр ---- */
  const mon = monAt(X, 5.7, 0.4, 4.8, 3.0, -0.5), c = mon.ctx;
  let C = null, playing = false, tp = 0, drawnF = -1;
  const fpsV = () => clamp(+P.fps || 24, 12, 120);
  function build() {
    const fps = fpsV(), D = clamp(+P.dur, 1, 8), dist = +P.dist, mode = P.it, w = clamp(+P.w, 0.1, 0.6);
    const KX = [{ t: 0, v: 0 }, { t: clamp(+P.tm, 0.2, 0.8) * D, v: +P.xm * dist }, { t: D, v: dist }], KP = [{ t: 0, v: -P.pan / 2 }, { t: D, v: +P.pan / 2 }];
    const mX = tangents(KX, mode), mP = tangents(KP, mode), fx = (t) => evalC(KX, mX, mode, w, t), fp = (t) => evalC(KP, mP, mode, w, t);
    const N = Math.min(NMAX - 1, Math.round(D * fps)), x = new Float64Array(N + 1), pan = new Float64Array(N + 1);
    for (let f = 0; f <= N; f++) { x[f] = fx(f / fps); pan[f] = fp(f / fps); }
    const hf = 2 * Math.atan(SW / 2 / +P.fl) * DEG, sh = +P.sh || 180;
    let vmax = 0, amax = 0, wmax = 0, pxmax = 0, spx = 0, inF = 0, vp = 0; const v = new Float64Array(N), scr = new Float64Array(N + 1);
    for (let f = 0; f <= N; f++) { const b = Math.atan2(XS - x[f], ZS) * DEG; scr[f] = (b - pan[f]) / (hf / 2); if (Math.abs(scr[f]) <= 1) inF++; }
    for (let f = 0; f < N; f++) {
      v[f] = (x[f + 1] - x[f]) * fps; vmax = Math.max(vmax, Math.abs(v[f])); if (f) amax = Math.max(amax, Math.abs(v[f] - vp) * fps); vp = v[f];
      const om = (pan[f + 1] - pan[f]) * fps + v[f] / ZB * DEG; wmax = Math.max(wmax, Math.abs(om)); pxmax = Math.max(pxmax, Math.abs(om) / fps / hf * 1920);
      spx = Math.max(spx, Math.abs(scr[f + 1] - scr[f]) * 960);
    }
    let dvk = 0; const eps = 1e-3; for (const k of KX) { const vm = k.t <= 0 ? 0 : (fx(k.t) - fx(k.t - eps)) / eps, vpp = k.t >= D ? 0 : (fx(k.t + eps) - fx(k.t)) / eps; dvk = Math.max(dvk, Math.abs(vpp - vm)); }
    let mx = -1e9, mn = 1e9; for (const s of [0, ...Array.from({ length: 400 }, (_, i) => (i + 1) / 400)]) { const q = fx(s * D); mx = Math.max(mx, q); mn = Math.min(mn, q); }
    const kmax = Math.max(...KX.map((k) => k.v)), kmin = Math.min(...KX.map((k) => k.v)), over = Math.max(0, mx - kmax, kmin - mn) / (dist || 1) * 100;
    const Tc = wmax > 1e-6 ? hf / wmax : Infinity, Tmin = 7 * 24 / fps;
    C = { fps, D, N, dist, mode, w, KX, KP, mX, mP, fx, fp, x, pan, v, scr, hf, sh, vmax, amax: Math.min(amax, 999), dvk: Math.min(dvk, 99), over, wmax, pxmax, blur: pxmax * sh / 360, spx, inF: inF / (N + 1), Tc, Tmin };
    for (let i = 0; i < NMAX; i++) { if (i > N) { hide(trail, i); continue; } put(trail, i, sx(x[i]), 0.12, TZ + 0.55); trail.setColorAt(i, heat(i < N ? Math.abs(v[i]) / (vmax || 1) : 0)); }
    trail.instanceMatrix.needsUpdate = true; if (trail.instanceColor) trail.instanceColor.needsUpdate = true;
    // харах өнцгийн пирамид
    const L3 = 3.2, hw = Math.tan(hf / 2 * RAD) * L3, hh = hw * 9 / 16, a = fru.a, o = [0, 0.21, -0.5], cs = [[-hw, hh], [hw, hh], [hw, -hh], [-hw, -hh]];
    cs.forEach(([u, q], i) => { a.set([...o, u, 0.21 + q, -0.5 - L3], i * 6); const [u2, q2] = cs[(i + 1) % 4]; a.set([u, 0.21 + q, -0.5 - L3, u2, 0.21 + q2, -0.5 - L3], 24 + i * 6); }); fru.done(8);
    X.plotSet(0, Array.from(x, (q, f) => [f, q])); X.plotSet(1, Array.from(v, (q, f) => [f + 0.5, q]));
    tp = clamp(tp, 0, D); drawnF = -1; place(); drawMon();
  }
  function place() { if (!C) return; const t = tp; cart.position.x = sx(C.fx(t)); head.rotation.y = -C.fp(t) * RAD; }
  function drawMon() {
    if (!C) return; const W = mon.W, H = mon.H, f = Math.min(C.N, Math.round(tp * C.fps));
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H); txt(c, `График засварлагч — ${ITN[C.mode]}${C.mode !== "step" && C.mode !== "linear" ? ", жин " + nf(C.w, 2) : ""}`, 20, 26, { f: F(21, 800) });
    const gx = 70, gy = 64, gw = 580, gh = 420, ymn = Math.min(0, ...C.x) - 0.2, ymx = Math.max(C.dist, ...C.x) + 0.2;
    const vs = C.vmax > 1e-9 ? (ymx - ymn) * 0.8 / C.vmax : 0, pr = Math.max(1, +P.pan), pS = (p) => ymn + (p / pr + 0.5) * (ymx - ymn) * 0.9;
    const pp = plot2d(c, gx, gy, gw, gh, [
      { pts: Array.from(C.v, (q, i) => [i + 0.5, ymn + Math.abs(q) * vs]), c: "#22c55e", w: 2, dash: [6, 5] },
      { pts: Array.from(C.pan, (q, i) => [i, pS(q)]), c: "#f59e0b", w: 2 },
      { pts: Array.from(C.x, (q, i) => [i, q]), c: "#60a5fa", w: 4 }], { xr: [0, C.N], yr: [ymn, ymx], xl: "кадр", yl: "x, м", xd: 0, yd: 1 });
    C.KX.forEach((k, i) => { const X0 = pp.X2(k.t * C.fps), Y0 = pp.Y2(k.v); c.fillStyle = "#facc15"; c.fillRect(X0 - 7, Y0 - 7, 14, 14);
      if (C.mode !== "step" && C.mode !== "linear") { const dtA = i > 0 ? (k.t - C.KX[i - 1].t) * C.w : 0, dtB = i < 2 ? (C.KX[i + 1].t - k.t) * C.w : 0;
        seg(c, pp.X2((k.t - dtA) * C.fps), pp.Y2(k.v - dtA * C.mX[i]), pp.X2((k.t + dtB) * C.fps), pp.Y2(k.v + dtB * C.mX[i]), "#fde68a", 2); } });
    seg(c, pp.X2(f), gy, pp.X2(f), gy + gh, "#f43f5e", 2);
    txt(c, "— x(t)", gx + 6, gy + gh + 56, { f: F(17, 700), c: "#60a5fa" }); txt(c, "— pan(t)", gx + 110, gy + gh + 56, { f: F(17, 700), c: "#f59e0b" }); txt(c, "- - |v(t)|", gx + 240, gy + gh + 56, { f: F(17, 700), c: "#22c55e" });
    // камерын кадр (16:9) — субъектийн дэлгэц дээрх байрлал кадр бүрд
    const fx0 = 690, fy0 = 64, fw = 314, fh = 177; c.fillStyle = "#111827"; c.fillRect(fx0, fy0, fw, fh); c.strokeStyle = "#e2e8f0"; c.lineWidth = 2; c.strokeRect(fx0, fy0, fw, fh);
    seg(c, fx0 + fw / 3, fy0, fx0 + fw / 3, fy0 + fh, "rgba(148,163,184,.3)", 1); seg(c, fx0 + 2 * fw / 3, fy0, fx0 + 2 * fw / 3, fy0 + fh, "rgba(148,163,184,.3)", 1);
    for (let i = 0; i <= C.N; i++) { const s = C.scr[i]; if (Math.abs(s) > 1.05) continue; c.fillStyle = i === f ? "#f97316" : "rgba(249,115,22,.45)"; c.beginPath(); c.arc(fx0 + (s + 1) / 2 * fw, fy0 + fh * 0.55, i === f ? 9 : 3, 0, TAU); c.fill(); }
    txt(c, "Камерын кадр (субъект)", fx0, fy0 + fh + 22, { f: F(17, 700), c: "#cbd5e1" });
    const R = [["v max", nf(C.vmax, 2) + " м/с"], ["a max", nf(C.amax, 2) + " м/с²"], ["Δv түлхүүрт", nf(C.dvk, 2) + " м/с"], ["Хэтрэлт", nf(C.over, 1) + " %"], ["Дэвсгэр гаталт", (Number.isFinite(C.Tc) ? nf(C.Tc, 1) : "∞") + " с (≥ " + nf(C.Tmin, 1) + ")"], ["Бүдэгрэл", nf(C.blur, 1) + " px/кадр"], ["Кадрт байх", nf(C.inF * 100, 0) + " %"]];
    R.forEach(([k, v], i) => { txt(c, k, fx0, fy0 + fh + 56 + i * 32, { f: F(17, 600), c: "#94a3b8" }); txt(c, v, W - 18, fy0 + fh + 56 + i * 32, { f: F(18, 800), a: "right" }); });
    mon.refresh();
  }
  function analyze() {
    const s = C, s1 = s.dvk <= 0.05 ? 1 : s.dvk <= 0.3 ? 0.5 : 0, s2 = s.amax <= 1.5 ? 1 : s.amax <= 3 ? 0.5 : 0, s3 = s.over <= 2 ? 1 : 0, s4 = s.Tc >= s.Tmin ? 1 : s.Tc >= s.Tmin * 0.6 ? 0.5 : 0, s5 = s.inF >= 0.95 ? 1 : s.inF >= 0.8 ? 0.5 : 0;
    const sc = Math.round(25 * s1 + 20 * s2 + 15 * s3 + 25 * s4 + 15 * s5);
    X.row([ITN[s.mode], s.fps, +nf(s.D, 1), +nf(s.vmax, 2), +nf(s.amax, 2), +nf(s.dvk, 2), +nf(s.over, 1), Number.isFinite(s.Tc) ? +nf(s.Tc, 1) : "∞", +nf(s.blur, 1), sc]);
    const tips = [];
    if (s1 < 1) tips.push(`түлхүүр дээр хурд ${nf(s.dvk, 2)} м/с-ээр үсэрнэ — ${s.mode === "linear" || s.mode === "step" ? "Bezier тангенс ашигла" : "эхлэл/төгсгөлийн тангенсыг flat (plateau) болго"}: тэргэнцэр «цохилж» хөдөлнө`);
    if (s2 < 1) tips.push(`хурдатгал ${nf(s.amax, 2)} м/с² — тэргэнцрийн жигд хөдөлгөөнд ≤ 1.5 м/с² (сургалтын утга); хугацааг уртасга эсвэл ease нэм`);
    if (!s3) tips.push(`муруй түлхүүрээс ${nf(s.over, 1)} % хэтэрнэ — clamped/plateau тангенс хэтрэлтийг арилгана`);
    if (s4 < 1) tips.push(`дэвсгэр кадрыг ${nf(s.Tc, 1)} с-д гатална — ${s.fps} к/с-д ≥ ${nf(s.Tmin, 1)} с (7 секундийн дүрэм): pan-ыг удаашруул, урт объектив эсвэл өндөр кадр хурд`);
    if (s5 < 1) tips.push(`субъект кадрын ${nf(s.inF * 100, 0)} %-д л байна — pan-ын далайцыг тэргэнцрийн хөдөлгөөнтэй тааруул`);
    X.result(`<b>Камерын хөдөлгөөн: ${sc}/100</b> — ${ITN[s.mode]}, ${s.N} кадр; v<sub>max</sub> ${nf(s.vmax, 2)} м/с, a<sub>max</sub> ${nf(s.amax, 2)} м/с², pan гаталт ${Number.isFinite(s.Tc) ? nf(s.Tc, 1) : "∞"} с, бүдэгрэл ${nf(s.blur, 1)} px.` + (tips.length ? "<br>• " + tips.join("<br>• ") : "<br>Муруй гөлгөр, хэтрэлтгүй, judder-гүй — камерын хөдөлгөөн бэлэн."));
    X.step(4); X.step(5);
  }

  return {
    title: "3D анимейшний график засварлагч: F-муруй, тангенс, камерын тэргэнцэр ба кадрын хурд",
    goal: "Камерын тэргэнцэр (dolly) ба эргэлтийн (pan) түлхүүрүүдийг <b>step, linear, spline, clamped, plateau, flat</b> тангенсоор интерполяцлаж, <b>хурд, хурдатгал</b>, түлхүүр дэх хурдны үсрэлт ба <b>хэтрэлтийг</b> график засварлагч дээр шинжлэх; кадрын хурд, хөшигний өнцөг, объективоор дэвсгэрийн <b>judder</b>-ийг (7 секундийн дүрэм) үнэлж жигд хөдөлгөөн гаргах.",
    kit: ["3D програмын график засварлагч (Graph Editor / F-Curve)", "Камерын тэргэнцэр ба төмөр зам (dolly track)", "Pan толгой, Super 35 мэдрэгч (24.89 мм)", "Объектив 14–135 мм"],
    theory: "<p><b>Интерполяц:</b> түлхүүр хооронд куб Безье: x(s) = (1−s)³P₀ + 3(1−s)²sP₁ + 3(1−s)s²P₂ + s³P₃, P₁ = (t₀ + wΔt, v₀ + wΔt·m₀), P₂ = (t₁ − wΔt, v₁ − wΔt·m₁); w = 1/3 нь Эрмитийн муруйтай тэнцүү (жинтэй тангенс). Catmull–Rom: mᵢ = (vᵢ₊₁ − vᵢ₋₁)/(tᵢ₊₁ − tᵢ₋₁) — монотон бус хэсэгт хэтэрнэ; Fritsch–Carlson (clamped): экстремумд m = 0, |m| ≤ 3·min|δ| — хэтрэлтгүй.</p>" +
      "<p><b>Хурд, хурдатгал:</b> v = dx/dt, a = dv/dt. Linear муруйд түлхүүр дээр v үсэрнэ (a → ∞) — тэргэнцэр «цохилно»; flat тангенс түлхүүр бүрд зогсоно; plateau — эхлэл ба төгсгөлд зөөлөн, дундуур тасралтгүй.</p>" +
      "<p><b>Judder:</b> дэвсгэрийн өнцгийн хурд ω = dpan/dt + v/Z (Z ≈ 10 м). Хэвтээ харах өнцөг HFOV = 2·atan(w/2f). Дэвсгэр кадрыг T = HFOV/ω хугацаанд гатална; 24 к/с, 180°-д T ≥ ≈ 7 с бол strobing/judder мэдэгдэхгүй (ASC-ийн дадлагын дүрэм, сургалтын утга; кадрын хурд өсөхөд босго буурна). Хөшигний бүдэгрэл = шилжилт × θ/360.</p>",
    safety: "Тэргэнцрийн төмөр замыг тэгш, бэхэлсэн газар тавьж, зогсоогч (end stop) суулга; түлхэгч (dolly grip) хөдөлгөөнөөс өмнө «хөдөлж байна» гэж дуудна; кабелийг замын дээгүүр биш, гүүрээр гарга; камерын толгойг тэнцвэржүүлж түгжинэ.",
    steps: ["Тэргэнцрийн зай, хугацаа, дунд түлхүүрийг тохируулна", "Интерполяцын төрлийг сольж x(t) ба v(t)-г харьцуулна", "Тангенсын жинг өөрчилж хурдатгал, хэтрэлтийг ажиглана", "Pan, объектив, кадрын хурд, хөшгийг тохируулж judder-ийг шалгана", "Хөдөлгөөнийг тоглуулж камерын кадрыг харна", "Шинжилж, дүгнэнэ"],
    params: [
      { k: "it", n: "Интерполяц (тангенс)", opts: Object.entries({ step: "Step (алхам)", linear: "Linear", spline: "Spline (Catmull–Rom)", clamped: "Clamped (Fritsch–Carlson)", plateau: "Plateau (auto-ease)", flat: "Flat (түлхүүр бүрд зогсоно)" }), v: "spline" },
      { k: "w", n: "Тангенсын жин w", min: 0.1, max: 0.6, step: 0.01, v: 0.33 },
      { k: "dist", n: "Тэргэнцрийн зай", u: "м", min: 1, max: 6, step: 0.1, v: 4 },
      { k: "tm", n: "Дунд түлхүүрийн хугацаа", u: "×T", min: 0.2, max: 0.8, step: 0.01, v: 0.5 },
      { k: "xm", n: "Дунд түлхүүрийн байрлал", u: "×зай", min: 0, max: 1.2, step: 0.01, v: 0.8 },
      { k: "pan", n: "Нийт эргэлт (pan)", u: "°", min: 0, max: 120, step: 1, v: 60 },
      { k: "dur", n: "Хөдөлгөөний хугацаа T", u: "с", min: 1, max: 8, step: 0.1, v: 3 },
      { k: "fps", n: "Кадрын хурд", opts: [["24", "24 к/с"], ["25", "25 к/с"], ["30", "30 к/с"], ["48", "48 к/с (HFR)"], ["60", "60 к/с"]], v: "24" },
      { k: "sh", n: "Хөшигний өнцөг", opts: [["90", "90°"], ["172.8", "172.8° (50 Гц гэрэл)"], ["180", "180°"], ["270", "270°"], ["360", "360°"]], v: "180" },
      { k: "fl", n: "Фокусын зай (Super 35)", u: "мм", min: 14, max: 135, step: 1, v: 35 },
    ],
    actions: [{ k: "an", n: "Муруйг шинжлэх", pri: true, icon: "search" }, { k: "play", n: "Тоглуулах", icon: "play" }, { k: "fstep", n: "Кадр алхах", icon: "plus" }, { k: "ease", n: "Plateau тангенс", icon: "zap" }],
    chart: { x: "Кадр", y: "x, м · v, м/с", type: "line", series: [{ n: "Байрлал x(t)", c: "#2563eb" }, { n: "Хурд v(t)", c: "#16a34a" }] },
    cols: ["Интерполяц", "к/с", "T, с", "v max, м/с", "a max, м/с²", "Δv түлхүүрт", "Хэтрэлт, %", "Гаталт, с", "Бүдэгрэл, px", "Оноо"],
    view: { pos: [0.2, 6.6, 12.4], target: [0, 1.4, -0.2] },
    reset() { playing = false; tp = 0; build(); X.act("play", { n: "Тоглуулах", icon: "play", on: false }); X.result(null); },
    onParam(k) { build(); if (k === "dist" || k === "dur" || k === "tm" || k === "xm") X.step(0); if (k === "it") X.step(1); if (k === "w") X.step(2); if (k === "pan" || k === "fl" || k === "fps" || k === "sh") X.step(3); },
    onAction(k) {
      if (!C) return;
      if (k === "an") analyze();
      else if (k === "play") { playing = !playing; if (playing && tp >= C.D) tp = 0; X.act("play", { n: playing ? "Зогсоох" : "Тоглуулах", icon: playing ? "pause" : "play", on: playing }); X.step(4); }
      else if (k === "fstep") { playing = false; X.act("play", { n: "Тоглуулах", icon: "play", on: false }); let f = Math.round(tp * C.fps) + 1; if (f > C.N) f = 0; tp = Math.min(C.D, f / C.fps); place(); drawMon(); }
      else if (k === "ease") { X.setParam("it", "plateau"); build(); X.note("Plateau: эхлэл, төгсгөлд flat, дундуур тасралтгүй, хэтрэлтгүй тангенс"); X.step(1); }
    },
    tick(dt) {
      if (!C || !playing) return; dt = clamp(fin(dt), 0, 0.05); tp += dt;
      if (tp >= C.D) { tp = C.D; playing = false; X.act("play", { n: "Тоглуулах", icon: "play", on: false }); }
      place(); const f = Math.round(tp * C.fps); if (f !== drawnF && (fr(dt) || !playing)) { drawnF = f; drawMon(); }
    },
    read() {
      if (!C) return []; const t = tp, x = C.fx(t), f = Math.min(C.N, Math.round(t * C.fps));
      return [["Кадр", `${f} / ${C.N}`], ["Тэргэнцэр x", nf(x, 2), "м"], ["Pan", nf(C.fp(t), 1), "°"], ["Хурд", nf(f < C.N ? C.v[f] : 0, 2), "м/с"], ["HFOV", nf(C.hf, 1), "°"], ["Дэвсгэр px/кадр", nf(C.pxmax, 1)]];
    },
    busy: () => playing,
    snap: () => ({ pl: playing, tp: +tp.toFixed(3) }),
    load(s) { if (!s || !C) return; playing = !!s.pl; tp = nv(s.tp, 0, C.D, 0); place(); drawMon(); X.act("play", { n: playing ? "Зогсоох" : "Тоглуулах", icon: playing ? "pause" : "play", on: playing }); },
    dispose() { disposeAll(mine); },
  };
};

/* ======================= char — дүрийн дизайн: толгойн тоо, хэлбэрийн хэл, силуэт, turnaround ======================= */
// дүрийн биеийн хэсгүүд (толгойн нэгжээр, y = 0 хөлийн ул): ell — эллипсоид, cap — капсул, prism — трапец призм
function charParts(o) {
  const H = o.H, legF = clamp(0.22 + (H - 2) * 0.0467, 0.22, 0.52), leg = H * legF, neck = H >= 5 ? 0.18 : 0.06, yTop = H - 1 - neck, yC = leg, tH = Math.max(0.35, yTop - yC);
  const sh = o.sh, sq = o.shape === "square", tri = o.shape === "tri", hw = o.shape === "round" ? 0.95 : sq ? 0.88 : 0.8;
  const ra = (0.12 + 0.03 * (8 - H) / 6) * o.lw * (sq ? 1.2 : 1), rl = ra * 1.35, al = clamp(0.36 * H - 0.2, 0.6, 3.2), hip = sh * (sq ? 0.6 : tri ? 0.42 : 0.55);
  const pa = { rel: 10, A: 40, T: 88 }[o.pose] ?? 10, pr = pa * RAD, out = [];
  out.push({ t: "ell", k: "skin", c: [0, H - 0.5, 0], r: [hw / 2, 0.5, 0.48 * hw] });
  out.push({ t: "cap", k: "skin", a: [0, yTop - 0.05, 0], b: [0, H - 0.9, 0], r: 0.13 });
  if (o.shape === "round") out.push({ t: "ell", k: "body", c: [0, yC + tH / 2, 0], r: [sh / 2 * 0.95, tH / 2 + 0.08, sh * 0.32] });
  else out.push({ t: "prism", k: "body", y0: yC, y1: yTop, wT: sh, wB: sq ? sh * 0.92 : sh * 0.48, d: sq ? sh * 0.5 : sh * 0.42 });
  for (const s of [-1, 1]) {
    const S0 = [s * (sh / 2 - ra * 0.9), yTop - ra * 0.8, 0], dir = [s * Math.sin(pr), -Math.cos(pr), 0], W0 = [S0[0] + dir[0] * al, S0[1] + dir[1] * al, 0];
    out.push({ t: "cap", k: "limb", a: S0, b: W0, r: ra });
    out.push({ t: "ell", k: "skin", c: [W0[0] + dir[0] * 0.14, W0[1] + dir[1] * 0.14, 0], r: [ra * 1.35, ra * 1.6, ra * 1.0] });
    const hx = s * Math.max(rl, hip / 2 * 0.8), A0 = [hx * 1.05, 0.16, 0];
    out.push({ t: "cap", k: "leg", a: [hx, yC + 0.05, 0], b: A0, r: rl });
    out.push({ t: "ell", k: "foot", c: [A0[0], 0.08, 0.12], r: [rl * 1.1, 0.08, rl * 2.0] });
  }
  return { parts: out, ra, rl, H };
}
// ортографик силуэт (y тэнхлэгийг φ-ээр эргүүлж, урдаас): 200×160 растр → маск, талбай, өргөн, сөрөг орон зай
function silhouette(ctx, P2, phi, out) {
  const W = 200, Hh = 160, ppu = 150 / P2.H, cx = 100, cy = 156, c = Math.cos(phi), s = Math.sin(phi);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, Hh); ctx.fillStyle = "#000"; ctx.strokeStyle = "#000"; ctx.lineCap = "round";
  const px = (p) => [cx + (p[0] * c + p[2] * s) * ppu, cy - p[1] * ppu];
  for (const q of P2.parts) {
    if (q.t === "ell") { const [x, y] = px(q.c), hw = Math.sqrt((q.r[0] * c) ** 2 + (q.r[2] * s) ** 2) * ppu; ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.5, hw), q.r[1] * ppu, 0, 0, TAU); ctx.fill(); }
    else if (q.t === "cap") { const [x1, y1] = px(q.a), [x2, y2] = px(q.b); ctx.lineWidth = Math.max(1, 2 * q.r * ppu); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 + 0.01, y2); ctx.stroke(); }
    else { const hT = (Math.abs(q.wT * c) + Math.abs(q.d * s)) / 2 * ppu, hB = (Math.abs(q.wB * c) + Math.abs(q.d * s)) / 2 * ppu, yT = cy - q.y1 * ppu, yB = cy - q.y0 * ppu;
      ctx.beginPath(); ctx.moveTo(cx - hT, yT); ctx.lineTo(cx + hT, yT); ctx.lineTo(cx + hB, yB); ctx.lineTo(cx - hB, yB); ctx.closePath(); ctx.fill(); }
  }
  const d = ctx.getImageData(0, 0, W, Hh).data, m = out || new Uint8Array(W * Hh); let area = 0, gap = 0, wmax = 0;
  for (let y = 0; y < Hh; y++) { let l = -1, r = -1; for (let x = 0; x < W; x++) { const v = d[(y * W + x) * 4 + 3] > 100 ? 1 : 0; m[y * W + x] = v; if (v) { area++; if (l < 0) l = x; r = x; } }
    if (l >= 0) { wmax = Math.max(wmax, r - l + 1); for (let x = l; x <= r; x++) if (!m[y * W + x]) gap++; } }
  return { m, area: area / (ppu * ppu), wid: wmax / ppu, neg: gap / Math.max(1, gap + area) };
}
M.char = (X) => {
  const P = X.p, HT = 4.6, mine = [], fr = gate(10);
  const SHN = { round: "Дугуй (найрсаг, зөөлөн)", square: "Дөрвөлжин (бат бөх, тогтвортой)", tri: "Гурвалжин (идэвхтэй, аюултай)" };
  const BRF = { kid: { n: "Хүүхэд гол дүр", H: [2.5, 3.5], shape: "round" }, ath: { n: "Тамирчин", H: [7, 8.5], shape: "tri" }, guard: { n: "Аварга хамгаалагч", H: [5.5, 7], shape: "square" } };
  const CAST = [{ n: "Ахмад", H: 7.5, sh: 2.3, shape: "tri", lw: 1, pose: "A" }, { n: "Эмээ", H: 4.5, sh: 1.9, shape: "round", lw: 1.1, pose: "A" }, { n: "Робот", H: 5, sh: 3.0, shape: "square", lw: 1.4, pose: "A" }];
  const [scv, sctx] = canvas(200, 160), sctx2 = scv.getContext("2d", { willReadFrequently: true }) || sctx;
  const castS = CAST.map((q) => { const s = silhouette(sctx2, charParts(q), 0); return { ...s, m: s.m.slice() }; });
  /* ---- эргэдэг тавцан, толгойн нэгжийн самбар, дүр ---- */
  const TX = -2.6, TY = 0.3;
  X.add(X.cyl(1.7, 1.8, TY, "#334155", { m: 0.4, r: 0.45, seg: 48 }), TX, 0, 0);
  const turn = new T.Group(); X.add(turn, TX, TY, 0);
  const disc = X.cyl(1.55, 1.55, 0.04, "#475569", { r: 0.5, seg: 48 }); turn.add(disc);
  const ch = new T.Group(); turn.add(ch);
  const MT = { skin: own(X, "#fcd9a8", { r: 0.6 }), body: own(X, "#7c3aed", { r: 0.55 }), limb: own(X, "#6d28d9", { r: 0.55 }), leg: own(X, "#1e3a8a", { r: 0.6 }), foot: own(X, "#111827", { r: 0.5 }) };
  const [bcv, bc] = canvas(256, 432), btex = ctex(bcv);
  const board = new T.Mesh(new T.PlaneGeometry(3.4, 5.2), new T.MeshStandardMaterial({ map: btex, roughness: 0.9 })); X.add(board, TX, TY + 2.6, -1.9); X.tag(board, "Толгойн нэгжийн самбар (model sheet) — өндрийг толгойн тоогоор");
  const mon = monAt(X, 3.9, -0.4, 6.0, 3.3, -0.28), c = mon.ctx;
  const vcv = [0, 1, 2, 3, 4, 5, 6].map(() => canvas(200, 160));
  let D = null, yaw = 0, spinOn = false, tA = -1;
  const geoms = [];
  function build3d(cp) {
    for (const o of ch.children.slice()) ch.remove(o); disposeAll(geoms);
    const k = HT / cp.H; ch.scale.setScalar(k);
    for (const q of cp.parts) {
      const mt = MT[q.k] || MT.body;
      if (q.t === "ell") { const g = new T.SphereGeometry(1, 24, 16); geoms.push(g); const m = new T.Mesh(g, mt); m.scale.set(...q.r); m.position.set(...q.c); ch.add(m); }
      else if (q.t === "cap") { const g = new T.CylinderGeometry(q.r, q.r, 1, 14), gs = new T.SphereGeometry(q.r, 14, 10); geoms.push(g, gs); const m = new T.Mesh(g, mt); const len = orient(m, q.a, q.b); m.scale.y = len; ch.add(m);
        for (const e of [q.a, q.b]) { const sp = new T.Mesh(gs, mt); sp.position.set(...e); ch.add(sp); } }
      else { const g = new T.BoxGeometry(1, q.y1 - q.y0, q.d), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (p.getY(i) > 0 ? q.wT : q.wB)); g.computeVertexNormals(); geoms.push(g);
        const m = new T.Mesh(g, mt); m.position.y = (q.y0 + q.y1) / 2; ch.add(m); }
    }
    ch.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  }
  function drawBoard(H) {
    const c2 = bc, W = 256, Hh = 432, pxd = Hh / 5.2, y0 = Hh - 0.0 * pxd; c2.fillStyle = "#f8fafc"; c2.fillRect(0, 0, W, Hh);
    for (let k = 0; k <= Math.ceil(H); k++) { const y = y0 - Math.min(H, k) * HT / H * pxd; seg(c2, 0, y, W, y, k === 0 || k >= H ? "#0f172a" : "#64748b", k === 0 || k >= H ? 3 : 2, k === 0 || k >= H ? null : [10, 6]); if (k > 0 && k <= H) txt(c2, k, 14, y + 14, { f: F(20, 800), c: "#334155" }); }
    if (H % 1) txt(c2, nf(H, 1), 14, y0 - HT * pxd + 14, { f: F(18, 800), c: "#7c3aed" });
    txt(c2, `${nf(H, 1)} толгой`, W - 12, 24, { f: F(20, 800), a: "right", c: "#7c3aed" }); btex.needsUpdate = true;
  }
  function design() { return { H: clamp(+P.H, 2, 8.5), sh: clamp(+P.sh, 1.2, 3.2), shape: pickOpt(P.shape, ["round", "square", "tri"], "round"), lw: clamp(+P.lw, 0.6, 1.6), pose: pickOpt(P.pose, ["rel", "A", "T"], "rel") }; }
  function rebuild() {
    const o = design(), cp = charParts(o), views = [0, 45, 90, 180].map((a) => { const s = silhouette(sctx2, cp, a * RAD); return { a, ...s, m: s.m.slice() }; });
    const fA = silhouette(sctx2, charParts({ ...o, pose: "A" }), 0), mA = fA.m.slice();
    const iou = castS.map((q) => { let i = 0, u = 0; for (let k = 0; k < mA.length; k++) { const a = mA[k], b = q.m[k]; if (a && b) i++; if (a || b) u++; } return i / Math.max(1, u); });
    const thumb = 2 * cp.ra * 48 / o.H;
    D = { o, cp, views, fA, mA, iou, dist: 1 - Math.max(...iou), thumb };
    build3d(cp); drawBoard(o.H); drawMon();
  }
  function blit(i, m, col) { const [cv2, c2] = vcv[i], id = c2.createImageData(200, 160); for (let k = 0; k < m.length; k++) if (m[k]) { const o = k * 4; id.data[o] = col[0]; id.data[o + 1] = col[1]; id.data[o + 2] = col[2]; id.data[o + 3] = 255; } c2.putImageData(id, 0, 0); return cv2; }
  function drawMon() {
    if (!D) return; const W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, `Turnaround — ${nf(D.o.H, 1)} толгой, ${SHN[D.o.shape].split(" ")[0]}`, 20, 26, { f: F(22, 800) });
    const sc = 1.25, w = 200 * sc, h = 160 * sc, y0 = 50, ppu = 150 / D.o.H * sc;
    D.views.forEach((v, i) => { const x = 12 + i * (w + 4); c.fillStyle = "#e2e8f0"; c.fillRect(x, y0, w, h); c.drawImage(blit(i, v.m, [17, 24, 39]), x, y0, w, h); txt(c, `${v.a}°`, x + 8, y0 + 18, { f: F(18, 800), c: "#7c3aed" }); });
    for (let k = 0; k <= Math.floor(D.o.H); k++) { const y = y0 + 156 * sc - k * ppu; seg(c, 12, y, 12 + 4 * (w + 4), y, "rgba(124,58,237,.55)", 1, [6, 5]); }
    const y1 = y0 + h + 30; txt(c, "Жүжигчдийн бүрэлдэхүүн (урдаас, A-поз) — силуэтийн IoU", 20, y1, { f: F(18, 800), c: "#cbd5e1" });
    const sw = 150, shh = 120; [[D.mA, "Таны дүр", null, [124, 58, 237]], ...castS.map((q, i) => [q.m, CAST[i].n, D.iou[i], [15, 23, 42]])].forEach(([m, n, io, col], i) => {
      const x = 20 + i * (sw + 90); c.fillStyle = "#e2e8f0"; c.fillRect(x, y1 + 16, sw, shh); c.drawImage(blit(4 + Math.min(i, 2), m, col), x, y1 + 16, sw, shh);
      txt(c, n, x, y1 + shh + 34, { f: F(17, 800) }); if (io != null) txt(c, `IoU ${nf(io, 2)}`, x + sw + 6, y1 + 60, { f: F(18, 800), c: io > 0.65 ? "#f87171" : io > 0.5 ? "#fbbf24" : "#4ade80" }); });
    mon.refresh();
  }
  function test() {
    const d = D, v0 = d.views[0];
    d.views.forEach((v) => X.row([`${v.a}°`, nf(d.o.H, 1), SHN[d.o.shape].split(" ")[0], +nf(v.wid, 2), +nf(v.area, 2), +nf(v.neg * 100, 1), v.a === 0 ? +nf(d.dist, 2) : "—", v.a === 0 ? +nf(d.thumb, 2) : "—"]));
    X.bars([["Ахмад", +nf(d.iou[0], 3), "#64748b"], ["Эмээ", +nf(d.iou[1], 3), "#64748b"], ["Робот", +nf(d.iou[2], 3), "#64748b"], ["Ялгарал 1 − IoU", +nf(d.dist, 3), d.dist >= 0.35 ? "#16a34a" : "#dc2626"]]);
    X.note(`Силуэт: урд өргөн ${nf(v0.wid, 2)} толгой, сөрөг орон зай ${nf(v0.neg * 100, 0)} %, хамгийн их IoU ${nf(1 - d.dist, 2)}`); X.step(2); X.step(3);
  }
  function brief() {
    const d = D, b = BRF[P.brief] || BRF.kid, inH = d.o.H >= b.H[0] && d.o.H <= b.H[1], sh = d.o.shape === b.shape, s3 = clamp((d.dist - 0.15) / 0.2, 0, 1), s4 = clamp(d.fA.neg / 0.12, 0, 1), s5 = d.thumb >= 1.5 ? 1 : d.thumb / 1.5;
    const sc = Math.round(30 * (inH ? 1 : 0) + 20 * (sh ? 1 : 0) + 25 * s3 + 15 * s4 + 10 * s5), tips = [];
    if (!inH) tips.push(`пропорц: «${b.n}» ${b.H[0]}–${b.H[1]} толгой — одоо ${nf(d.o.H, 1)}`);
    if (!sh) tips.push(`хэлбэрийн хэл: «${SHN[b.shape]}» тохирно`);
    if (s3 < 1) tips.push(`силуэт бусад дүртэй төстэй (IoU ${nf(1 - d.dist, 2)}) — мөрний өргөн, толгойн хэмжээ, мөчний зузааныг ялгаатай болго (ялгарал ≥ 0.35)`);
    if (s4 < 1) tips.push(`сөрөг орон зай ${nf(d.fA.neg * 100, 0)} % — гар, хөлийн хооронд зай гаргаж, позыг уншигдахуйц болго`);
    if (s5 < 1) tips.push(`48 px дүрсэнд гарын зузаан ${nf(d.thumb, 2)} px — жижиг дэлгэц, иконд мөч алга болно`);
    X.result(`<b>Brief «${b.n}»: ${sc}/100</b> — ${nf(d.o.H, 1)} толгой, ${SHN[d.o.shape]}, ялгарал ${nf(d.dist, 2)}, сөрөг орон зай ${nf(d.fA.neg * 100, 0)} %.` + (tips.length ? "<br>• " + tips.join("<br>• ") : "<br>Дүр brief-ийг хангаж, бүрэлдэхүүнээс силуэтээрээ ялгарна."));
    X.step(5);
  }

  return {
    title: "Дүрийн дизайн: толгойн тоо, хэлбэрийн хэл, силуэтийн тест ба turnaround",
    goal: "Дүрийн <b>пропорцыг толгойн тоогоор</b> (2–8.5) тогтоож, мөрний өргөн, мөчний зузаан, <b>хэлбэрийн хэлээр</b> (дугуй, дөрвөлжин, гурвалжин) зан төрхийг илэрхийлэх; <b>силуэтийн тестээр</b> бүрэлдэхүүний бусад дүрээс ялгарал (1 − IoU), сөрөг орон зай, жижиг дүрсэнд уншигдахыг хэмжих; 0/45/90/180° <b>turnaround</b>-ийг толгойн нэгжийн шугамаар тулгаж brief-ийг хангах.",
    kit: ["Эргэдэг тавцан (turntable)", "Толгойн нэгжийн самбар (model sheet)", "Ортографик камер — 0°, 45°, 90°, 180°", "Жүжигчдийн бүрэлдэхүүний силуэт (Ахмад, Эмээ, Робот)", "Дизайны даалгавар (brief)"],
    theory: "<p><b>Толгойн тоо:</b> бодит насанд хүрэгч ≈ 7.5 толгой; баатарлаг 8–8.5; хүүхэлдэйн хүүхэд 2.5–4 (том толгой — хөөрхөн, залуу харагдана). Хөлийн урт өндрийн 22 %-иас (chibi) 50 % (8 толгой) хүртэл өснө; хуруу дунд гуянд хүрнэ.</p>" +
      "<p><b>Хэлбэрийн хэл:</b> дугуй — найрсаг, аюулгүй; дөрвөлжин — тогтвортой, хүчтэй; гурвалжин (V) — идэвхтэй, хурц, заримдаа аюултай. Үзэгч дүрийг эхлээд силуэтээр нь танина.</p>" +
      "<p><b>Силуэтийн тест:</b> дүрийг бүтэн хараар будаж бусад дүртэй давхцлыг IoU = |A∩B|/|A∪B|-ээр хэмжинэ (ялгарал 1 − IoU ≥ 0.35 — сургалтын утга). Сөрөг орон зай — мөр бүрд силуэтийн хил доторх хоосон пиксел (гар–их бие, хөл хоорондын зай) — поз уншигдах эсэхийг харуулна. Жижиг дүрс (48 px): мөчний диаметр ≥ 1.5 px.</p>" +
      "<p><b>Turnaround:</b> урд, 3/4, хажуу, ар харагдацыг ортографик проекцоор, нүд, эрүү, мөр, бэлхүүс, өвдөгний шугамыг толгойн нэгжээр тулгана; хажуугийн өргөн/урдын өргөнөөр дүрийн «хавтгай» эсэхийг үнэлнэ.</p>",
    safety: "Удаан зурах, загварчлахад бугуй, мөрөнд ачаалал — график самбарын үзгийг хөнгөн барьж, суудлын өндрийг тохируулж, цаг тутамд сунгалтын дасгал хий.",
    steps: ["Brief-ийг сонгож толгойн тоо, хэлбэрийн хэлийг тогтооно", "Мөрний өргөн, мөчний зузаан, позыг тохируулна", "Силуэтийн тест хийж бүрэлдэхүүнтэй харьцуулна", "Сөрөг орон зай ба жижиг дүрсний уншигдахыг шалгана", "Turnaround-ыг 4 харагдацаар тулгана", "Brief-ийн шалгуураар дүгнэнэ"],
    params: [
      { k: "brief", n: "Дизайны даалгавар (brief)", opts: Object.entries(BRF).map(([k, b]) => [k, `${b.n} (${b.H[0]}–${b.H[1]} толгой)`]), v: "kid" },
      { k: "H", n: "Өндөр (толгойн тоо)", min: 2, max: 8.5, step: 0.5, v: 6 },
      { k: "sh", n: "Мөрний өргөн", u: "толгой", min: 1.2, max: 3.2, step: 0.1, v: 2 },
      { k: "shape", n: "Хэлбэрийн хэл", opts: Object.entries(SHN), v: "square" },
      { k: "lw", n: "Мөчний зузаан", u: "×", min: 0.6, max: 1.6, step: 0.05, v: 1 },
      { k: "pose", n: "Поз", opts: [["rel", "Сул (гар доош)"], ["A", "A-поз (40°)"], ["T", "T-поз (90°)"]], v: "rel" },
      { k: "yaw", n: "Тавцангийн эргэлт", u: "°", min: 0, max: 360, step: 5, v: 20 },
    ],
    actions: [{ k: "test", n: "Силуэтийн тест", pri: true, icon: "eye" }, { k: "turn", n: "Turnaround (0/45/90/180°)", icon: "repeat" }, { k: "brief", n: "Brief-ээр дүгнэх", icon: "check" }, { k: "spin", n: "Эргүүлэх", icon: "play" }],
    chart: { x: "Бүрэлдэхүүний дүр", y: "Силуэтийн IoU", type: "line", series: [{ n: "IoU", c: "#7c3aed" }] },
    cols: ["Харагдац", "Толгой", "Хэлбэр", "Өргөн, толгой", "Талбай, толгой²", "Сөрөг орон зай, %", "Ялгарал", "48 px гар, px"],
    view: { pos: [0.4, 5.4, 11.8], target: [0.2, 2.4, 0] },
    reset() { spinOn = false; tA = -1; yaw = +P.yaw || 0; turn.rotation.y = yaw * RAD; rebuild(); X.act("spin", { n: "Эргүүлэх", icon: "play", on: false }); X.result(null); },
    onParam(k) {
      if (k === "yaw") { yaw = +P.yaw; turn.rotation.y = yaw * RAD; return; }
      if (k === "brief") { X.step(0); return; }
      rebuild(); if (k === "H" || k === "shape") X.step(0); if (k === "sh" || k === "lw" || k === "pose") X.step(1);
    },
    onAction(k) {
      if (!D) return;
      if (k === "test") test();
      else if (k === "turn") { tA = 0; spinOn = false; X.act("spin", { n: "Эргүүлэх", icon: "play", on: false }); D.views.forEach((v) => X.row([`${v.a}°`, nf(D.o.H, 1), SHN[D.o.shape].split(" ")[0], +nf(v.wid, 2), +nf(v.area, 2), +nf(v.neg * 100, 1), "—", "—"]));
        const r = D.views[2].wid / Math.max(0.01, D.views[0].wid); X.note(`Хажуу/урд өргөний харьцаа ${nf(r, 2)}${r < 0.45 ? " — дүр хажуугаас хэт нимгэн (хавтгай)" : ""}`); X.step(4); }
      else if (k === "brief") brief();
      else if (k === "spin") { spinOn = !spinOn; tA = -1; X.act("spin", { n: spinOn ? "Зогсоох" : "Эргүүлэх", icon: spinOn ? "pause" : "play", on: spinOn }); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (tA >= 0) { tA += dt; const st = Math.min(3, Math.floor(tA / 0.9)), tgt = [0, 45, 90, 180][st]; yaw = lerp(yaw, tgt, 1 - Math.exp(-dt * 8)); turn.rotation.y = yaw * RAD; if (tA > 3.6) { tA = -1; yaw = 180; turn.rotation.y = Math.PI; } }
      else if (spinOn) { yaw = (yaw + dt * 30) % 360; turn.rotation.y = yaw * RAD; }
    },
    read() {
      if (!D) return [];
      const v0 = D.views[0];
      return [["Өндөр", nf(D.o.H, 1), "толгой"], ["Хөлийн урт", nf(clamp(0.22 + (D.o.H - 2) * 0.0467, 0.22, 0.52) * 100, 0), "% өндрийн"], ["Урд өргөн", nf(v0.wid, 2), "толгой"], ["Сөрөг орон зай (A)", nf(D.fA.neg * 100, 0), "%"], ["Ялгарал 1 − IoU", nf(D.dist, 2)], ["Тавцан", nf(yaw, 0), "°"]];
    },
    busy: () => tA >= 0,
    snap: () => ({ y: +yaw.toFixed(1), sp: spinOn, ta: +tA.toFixed(2) }),
    load(s) { if (!s) return; yaw = nv(s.y, 0, 360, 0); spinOn = !!s.sp; tA = nv(s.ta, -1, 3.6, -1); turn.rotation.y = yaw * RAD; X.act("spin", { n: spinOn ? "Зогсоох" : "Эргүүлэх", icon: spinOn ? "pause" : "play", on: spinOn }); },
    dispose() { disposeAll(geoms); for (const k in MT) MT[k].dispose(); },
  };
};

/* ======================= rig — араг яс, skin жин (LBS/DQS), IK/FK, mocap retarget ======================= */
// хатуу хувиргалт {q: [x,y,z,w], t: [x,y,z]}: p′ = q·p·q* + t
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
function qrot(q, v, o) { const x = v[0], y = v[1], z = v[2], qx = q[0], qy = q[1], qz = q[2], qw = q[3], ix = qw * x + qy * z - qz * y, iy = qw * y + qz * x - qx * z, iz = qw * z + qx * y - qy * x, iw = -qx * x - qy * y - qz * z;
  o[0] = ix * qw + iw * -qx + iy * -qz - iz * -qy; o[1] = iy * qw + iw * -qy + iz * -qx - ix * -qz; o[2] = iz * qw + iw * -qz + ix * -qy - iy * -qx; return o; }
const xf = (q, t) => ({ q, t }), RZ = (a) => xf([0, 0, Math.sin(a / 2), Math.cos(a / 2)], [0, 0, 0]), RX = (a) => xf([Math.sin(a / 2), 0, 0, Math.cos(a / 2)], [0, 0, 0]), TR = (x) => xf([0, 0, 0, 1], [x, 0, 0]);
const cmp = (A, B) => { const r = qrot(A.q, B.t, [0, 0, 0]); return xf(qmul(A.q, B.q), [r[0] + A.t[0], r[1] + A.t[1], r[2] + A.t[2]]); };
// 2 ястай аналитик IK (хавтгайд): буцаах [θ₀, θ₁, алдаа]
function ik2(L1, L2, tx, ty, s) {
  const d0 = Math.hypot(tx, ty), d = clamp(d0, Math.abs(L1 - L2) + 1e-4, L1 + L2 - 1e-6), err = Math.abs(d0 - d);
  const a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), b = Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  return [Math.atan2(ty, tx) - s * a, s * (Math.PI - b), err];
}
M.rig = (X) => {
  const P = X.p, NS = 44, NR = 16, AS = 7, BL1 = 0.30, BL2 = 0.26, BLH = 0.09, PB = [0.42, 0.12], HZ = 120, DUR = 2.4, mine = [], fr = gate(10);
  const SKN = { lbs: "LBS (шугаман)", dqs: "DQS (хос кватернион)" };
  /* ---- тулгуур, mocap камер, товчлуурын самбар ---- */
  const OX = -2.7, OY = 3.6, OZ = 0.2;
  X.add(X.rbox(1.4, 0.16, 1.2, 0.05, "#1f2937", { r: 0.5 }), OX - 0.4, 0, OZ);
  X.add(X.cyl(0.09, 0.11, OY - 0.2, "#64748b", { m: 0.6 }), OX - 0.4, 0.16, OZ);
  X.add(X.sphere(0.28, "#94a3b8", { m: 0.5 }), OX - 0.2, OY, OZ);
  [[-6.6, -2.6, 0.5], [6.4, -2.6, -0.5]].forEach(([x, z, ry]) => { const g = new T.Group(); X.add(g, x, 0, z, ry); g.add(X.cyl(0.05, 0.05, 4.6, "#334155")); const cb = X.rbox(0.5, 0.36, 0.42, 0.04, "#111827"); cb.position.y = 4.6; g.add(cb); const ring = X.cyl(0.15, 0.15, 0.04, "#7f1d1d", { e: "#ef4444", ei: 1.4 }); ring.rotation.x = Math.PI / 2; ring.position.set(0, 4.78, 0.22); g.add(ring); X.tag(g, "Хэт улаан mocap камер (120 Гц) — тусгагч маркерыг хянана"); });
  const bx = OX + PB[0] * AS, by = OY + PB[1] * AS;
  X.add(X.rbox(1.3, 1.3, 0.1, 0.04, "#e5e7eb", { r: 0.6 }), bx, by - 0.65, OZ - 0.45);
  const btn = X.cyl(0.16, 0.16, 0.42, "#dc2626", { r: 0.4 }); btn.rotation.x = Math.PI / 2; X.add(btn, bx, by, OZ - 0.4); X.tag(btn, "Товчлуур — mocap-д жүжигчний гар хүрэх цэг (контакт)");
  /* ---- гарын mesh (CPU skin) ---- */
  const armG = new T.Group(); X.add(armG, OX, OY, OZ); armG.scale.setScalar(AS);
  const NVt = NS * NR + 2, pos = new Float32Array(NVt * 3), colA = new Float32Array(NVt * 3), rest = new Float32Array(NVt * 3), W5 = new Float32Array(NVt * 5), ringX = new Float32Array(NS), ringR = new Float32Array(NS);
  const idx = []; for (let i = 0; i < NS - 1; i++) for (let j = 0; j < NR; j++) { const a = i * NR + j, b = i * NR + (j + 1) % NR, cc = (i + 1) * NR + (j + 1) % NR, d = (i + 1) * NR + j; idx.push(a, b, cc, a, cc, d); }
  const C0 = NS * NR, C1 = C0 + 1; for (let j = 0; j < NR; j++) { idx.push(C0, (j + 1) % NR, j); idx.push(C1, (NS - 1) * NR + j, (NS - 1) * NR + (j + 1) % NR); }
  const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("color", new T.BufferAttribute(colA, 3)); geo.setIndex(idx);
  geo.attributes.position.setUsage(T.DynamicDrawUsage);
  const mSkin = own(X, "#e8b48a", { r: 0.55 }), mHeat = own(X, "#ffffff", { r: 0.6, vc: true }); mine.push(mSkin, mHeat);
  const arm = new T.Mesh(geo, mSkin); arm.castShadow = true; armG.add(arm); X.tag(arm, "Гарын арьс (skin) — ясны жингээр деформацлагдана");
  const bones = lsegs(X, 4, "#facc15", { parent: armG, dt: false, ro: 5 }); const jm = imesh(X, new T.SphereGeometry(0.012, 10, 8), own(X, "#facc15", { e: "#a16207", ei: 0.6 }), 4, armG);
  const tgt = X.sphere(0.022, "#fde047", { e: "#ca8a04", ei: 0.6 }); armG.add(tgt); X.tag(tgt, "IK зорилт (effector)");
  const mk = imesh(X, new T.SphereGeometry(0.01, 10, 8), own(X, "#ffffff", { e: "#e2e8f0", ei: 0.8 }), 2, armG); hide(mk, 0); hide(mk, 1);
  const heatC = pal(X, ["#2563eb", "#22c55e", "#ef4444"]);
  let L1 = BL1, L2 = BL2, LW = L1 + L2, V0 = 1, S = null, mo = null, play = null, seed = 1;
  // хөндлөн огтлолын радиус r(x) (м): мөр, хоёр толгой, тохой, шуу, бугуй, сарвуу
  const RPROF = [[0, 0.046], [0.1, 0.05], [0.3, 0.041], [0.36, 0.044], [0.56, 0.027], [0.6, 0.031], [0.65, 0.016]];
  const rAt = (u) => { for (let k = 1; k < RPROF.length; k++) if (u <= RPROF[k][0]) { const [a, ra] = RPROF[k - 1], [b, rb] = RPROF[k]; return lerp(ra, rb, (u - a) / (b - a)); } return 0.016; };
  function restGeo() {
    const k = clamp(+P.ret, 0.8, 1.2); L1 = BL1 * k; L2 = BL2 * k; LW = L1 + L2; const LT = LW + BLH * k;
    for (let i = 0; i < NS; i++) { const x = LT * i / (NS - 1), u = x / k, r = rAt(u), hand = u > 0.57; ringX[i] = x; ringR[i] = r;
      for (let j = 0; j < NR; j++) { const a = j / NR * TAU, o = (i * NR + j) * 3; rest[o] = x; rest[o + 1] = Math.cos(a) * r * (hand ? 0.62 : 1); rest[o + 2] = Math.sin(a) * r * (hand ? 1.45 : 1); } }
    rest.set([0, 0, 0], C0 * 3); rest.set([LT, 0, 0], C1 * 3); weights(); deform(bonesAt(0, 0, 0), false); V0 = metrics().vol; pose();
  }
  function weights() {
    const W = clamp(+P.W, 0, 12) / 100, tb = !!P.twb, st = [L1, L1 + L2 / 3, L1 + 2 * L2 / 3, LW];
    for (let v = 0; v < NVt; v++) {
      const x = rest[v * 3], w = W5.subarray(v * 5, v * 5 + 5); w.fill(0);
      const w1 = W > 1e-4 ? sstep(L1 - W / 2, L1 + W / 2, x) : x >= L1 ? 1 : 0, g = [0, 0, 0, 0];
      if (tb) { if (x <= st[0]) g[0] = 1; else if (x >= st[3]) g[3] = 1; else { const k = x < st[1] ? 0 : x < st[2] ? 1 : 2, f = (x - st[k]) / (st[k + 1] - st[k]); g[k] = 1 - f; g[k + 1] = f; } }
      else { const w2 = W > 1e-4 ? sstep(LW - W / 2, LW + W / 2, x) : x >= LW ? 1 : 0; g[0] = 1 - w2; g[3] = w2; }
      w[0] = 1 - w1; for (let k = 0; k < 4; k++) w[k + 1] = w1 * g[k];
      const hc = heatC(1 - w[0]); colA[v * 3] = hc.r; colA[v * 3 + 1] = hc.g; colA[v * 3 + 2] = hc.b;
    }
    geo.attributes.color.needsUpdate = true;
  }
  function bonesAt(t0, t1, ps) { const B0 = RZ(t0), B1 = cmp(cmp(cmp(B0, TR(L1)), RZ(t1)), TR(-L1)); return [B0, B1, cmp(B1, RX(ps / 3)), cmp(B1, RX(2 * ps / 3)), cmp(B1, RX(ps))]; }
  const _p = [0, 0, 0], _r = [0, 0, 0];
  function deform(B, dqs) {
    const DQ = B.map((b) => ({ r: b.q, d: qmul([b.t[0] * 0.5, b.t[1] * 0.5, b.t[2] * 0.5, 0], b.q) }));
    for (let v = 0; v < NVt; v++) {
      const o = v * 3, w = W5.subarray(v * 5, v * 5 + 5); _p[0] = rest[o]; _p[1] = rest[o + 1]; _p[2] = rest[o + 2];
      if (!dqs) { let x = 0, y = 0, z = 0; for (let k = 0; k < 5; k++) { if (w[k] < 1e-6) continue; qrot(B[k].q, _p, _r); x += w[k] * (_r[0] + B[k].t[0]); y += w[k] * (_r[1] + B[k].t[1]); z += w[k] * (_r[2] + B[k].t[2]); } pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; continue; }
      let k0 = 0; for (let k = 1; k < 5; k++) if (w[k] > w[k0]) k0 = k;
      const br = [0, 0, 0, 0], bd = [0, 0, 0, 0], r0 = DQ[k0].r;
      for (let k = 0; k < 5; k++) { if (w[k] < 1e-6) continue; const q = DQ[k], sg = q.r[0] * r0[0] + q.r[1] * r0[1] + q.r[2] * r0[2] + q.r[3] * r0[3] < 0 ? -w[k] : w[k]; for (let j = 0; j < 4; j++) { br[j] += sg * q.r[j]; bd[j] += sg * q.d[j]; } }
      const n = Math.hypot(br[0], br[1], br[2], br[3]) || 1; for (let j = 0; j < 4; j++) { br[j] /= n; bd[j] /= n; }
      const tq = qmul(bd, [-br[0], -br[1], -br[2], br[3]]); qrot(br, _p, _r); pos[o] = _r[0] + 2 * tq[0]; pos[o + 1] = _r[1] + 2 * tq[1]; pos[o + 2] = _r[2] + 2 * tq[2];
    }
  }
  function metrics() {
    let vol = 0; for (let i = 0; i < idx.length; i += 3) { const a = idx[i] * 3, b = idx[i + 1] * 3, c2 = idx[i + 2] * 3;
      vol += (pos[a] * (pos[b + 1] * pos[c2 + 2] - pos[b + 2] * pos[c2 + 1]) - pos[a + 1] * (pos[b] * pos[c2 + 2] - pos[b + 2] * pos[c2]) + pos[a + 2] * (pos[b] * pos[c2 + 1] - pos[b + 1] * pos[c2])) / 6; }
    let ie = 0; for (let i = 1; i < NS; i++) if (Math.abs(ringX[i] - L1) < Math.abs(ringX[ie] - L1)) ie = i;
    const t = (ie * NR + NR / 4) * 3, bt = (ie * NR + 3 * NR / 4) * 3, thick = Math.hypot(pos[t] - pos[bt], pos[t + 1] - pos[bt + 1], pos[t + 2] - pos[bt + 2]) / (2 * ringR[ie]);
    let wmin = 9; for (let i = 0; i < NS; i++) { if (ringX[i] < L1 + 0.05 || ringX[i] > LW + 0.04) continue; let cx = 0, cy = 0, cz = 0; for (let j = 0; j < NR; j++) { const o = (i * NR + j) * 3; cx += pos[o]; cy += pos[o + 1]; cz += pos[o + 2]; } cx /= NR; cy /= NR; cz /= NR;
      let rr2 = 0, r0 = 0; for (let j = 0; j < NR; j++) { const o = (i * NR + j) * 3; rr2 += Math.hypot(pos[o] - cx, pos[o + 1] - cy, pos[o + 2] - cz); r0 += Math.hypot(rest[o + 1], rest[o + 2]); } wmin = Math.min(wmin, rr2 / (r0 || 1)); }
    return { vol, thick, wrist: wmin };
  }
  function angles() {
    if (P.ctl === "ik") { const r = ik2(L1, L2, +P.tx, +P.ty, P.pole === "up" ? -1 : 1); return { t0: r[0], t1: r[1], err: r[2] }; }
    return { t0: +P.sh * RAD, t1: +P.el * RAD, err: NaN };
  }
  function pose(A) {
    const a = A || angles(), ps = +P.tw * RAD, B = bonesAt(a.t0, a.t1, ps); deform(B, P.skin === "dqs");
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
    const el = [Math.cos(a.t0) * L1, Math.sin(a.t0) * L1, 0], wr = [el[0] + Math.cos(a.t0 + a.t1) * L2, el[1] + Math.sin(a.t0 + a.t1) * L2, 0], hl = BLH * L1 / BL1, tip = [wr[0] + Math.cos(a.t0 + a.t1) * hl, wr[1] + Math.sin(a.t0 + a.t1) * hl, 0];
    const pts = [[0, 0, 0], el, wr, tip]; for (let i = 0; i < 3; i++) bones.a.set([...pts[i], ...pts[i + 1]], i * 6); bones.done(3);
    pts.forEach((p, i) => put(jm, i, p[0], p[1], p[2])); jm.instanceMatrix.needsUpdate = true;
    tgt.visible = P.ctl === "ik" && !play; tgt.position.set(+P.tx, +P.ty, 0);
    const m = metrics(); S = { a, ...m, wr, vr: m.vol / (V0 || 1) };
  }
  // mocap: жүжигчин (гар 0.32 + 0.28 м) товчлуур дарах, 120 Гц, маркерын шуугиан σ = 2 мм (seed) → өнцөг → шүүлтүүр → дүрд шилжүүлэх
  function mocap() {
    const r = rng(seed), La1 = 0.32, La2 = 0.28, n = Math.round(DUR * HZ), al = 1 - Math.exp(-TAU * clamp(+P.fc, 1, 30) / HZ), s = P.pole === "up" ? -1 : 1;
    const restW = [0.12, -0.5], fA = [], fW = [], th = [], tIK = [], tFK = []; let f0 = null, f1 = null;
    for (let k = 0; k <= n; k++) {
      const t = k / HZ, e = t < 1.0 ? EASE.ioC(t / 1.0) : t < 1.6 ? 1 : 1 - EASE.ioC(clamp((t - 1.6) / 0.8, 0, 1)), arc = Math.sin(e * Math.PI) * 0.06;
      const w = [lerp(restW[0], PB[0], e) - arc * 0.3, lerp(restW[1], PB[1], e) + arc]; fW.push(w);
      const nw = [w[0] + r.g() * 0.002, w[1] + r.g() * 0.002], q = ik2(La1, La2, nw[0], nw[1], s);
      if (!f0) { f0 = q[0]; f1 = q[1]; } else { f0 += al * (q[0] - f0); f1 += al * (q[1] - f1); }
      th.push([f0, f1]); const aw = [Math.cos(f0) * La1 + Math.cos(f0 + f1) * La2, Math.sin(f0) * La1 + Math.sin(f0 + f1) * La2]; fA.push(aw);
      tFK.push([f0, f1]); const qi = ik2(L1, L2, aw[0], aw[1], s); tIK.push([qi[0], qi[1]]);
    }
    const err = (T2) => { let s2 = 0, c2 = 0; for (let k = Math.round(1.05 * HZ); k <= Math.round(1.55 * HZ); k++) { const a = T2[k], x = Math.cos(a[0]) * L1 + Math.cos(a[0] + a[1]) * L2, y = Math.sin(a[0]) * L1 + Math.sin(a[0] + a[1]) * L2; s2 += (x - PB[0]) ** 2 + (y - PB[1]) ** 2; c2++; } return Math.sqrt(s2 / c2) * 1000; };
    let jit = 0, jc = 0; for (let k = Math.round(1.05 * HZ) + 1; k < Math.round(1.55 * HZ); k++) { const a = fA[k - 1], b = fA[k], c2 = fA[k + 1]; jit += ((a[0] - 2 * b[0] + c2[0]) ** 2 + (a[1] - 2 * b[1] + c2[1]) ** 2) * HZ ** 4; jc++; }
    mo = { n, fA, tFK, tIK, eFK: err(tFK), eIK: err(tIK), jit: Math.sqrt(jit / Math.max(1, jc)), lag: 1000 / (TAU * clamp(+P.fc, 1, 30)) };
  }
  function measureRow(tag) { const s = S; X.row([tag, SKN[P.skin], +nf(s.a.t1 * DEG, 0), +P.tw, +P.W, +nf(s.vr, 3), +nf(s.thick * 100, 1), +nf(s.wrist * 100, 1), Number.isFinite(s.a.err) ? +nf(s.a.err * 1000, 1) : "—", "—"]); }
  function sweep() {
    const a = [], b = [], tw = +P.tw;
    for (let d = 0; d <= 150; d += 10) for (const sk of ["lbs", "dqs"]) { deform(bonesAt(-0.35, d * RAD, tw * RAD), sk === "dqs"); const m = metrics(); (sk === "lbs" ? a : b).push([d, m.vol / (V0 || 1)]); }
    X.plotSet(0, a); X.plotSet(1, b); pose(); X.step(1);
    X.note(`Тохой 150°: LBS V/V₀ = ${nf(a[a.length - 1][1], 3)}, DQS = ${nf(b[b.length - 1][1], 3)} — шугаман холилт хотойж эзлэхүүн алддаг`);
  }

  return {
    title: "Rigging: араг яс, skin жин (LBS ба DQS), IK/FK ба motion capture retarget",
    goal: "Гарын араг ясанд <b>skin жинг</b> шилжилтийн өргөнөөр тохируулж, шугаман холилт (<b>LBS</b>) ба хос кватернион (<b>DQS</b>) деформацын тохойн эзлэхүүн, бугуйн «чихрийн цаас» мушгиралтыг хэмжих; <b>twist яс</b>-ны нөлөөг үнэлэх; 2 ястай аналитик <b>IK</b> ба FK-г харьцуулж snap хийх; <b>mocap</b> өгөгдлийг өөр урттай гар руу FK ба IK-ээр шилжүүлж контактын алдаа, шүүлтүүрийн хоцрогдлыг тооцох.",
    kit: ["3D програмын rig: мөр, тохой, бугуй, 2 twist яс", "Жингийн будгийн хэрэгсэл (weight paint)", "Оптик mocap систем (хэт улаан камер, 120 Гц, тусгагч маркер)", "Товчлууртай самбар — контактын цэг"],
    theory: "<p><b>LBS:</b> p′ = Σ wᵢ·Mᵢ·p, Σwᵢ = 1. Матрицын шугаман нийлбэр хатуу хувиргалт биш тул нугалахад эзлэхүүн алдаж (тохой хотойно), 180° мушгихад хөндлөн огтлол 0 болно («candy wrapper»).</p>" +
      "<p><b>DQS</b> (Kavan 2007): ясыг хос кватернион q̂ = q<sub>r</sub> + ε·½t·q<sub>r</sub>-ээр илэрхийлж, Σwᵢq̂ᵢ-г нормчилно — үр дүн үргэлж хатуу хувиргалт, эзлэхүүн ба мушгиралт хадгалагдана (нугалалтад бага зэрэг товойно). <b>Twist яс:</b> шууг 3 хэсэгт хувааж ψ/3, 2ψ/3, ψ мушгиралтыг тараана.</p>" +
      "<p><b>2 ястай IK:</b> d = |t|, θ₁ = π − acos((L₁² + L₂² − d²)/(2L₁L₂)), θ₀ = atan2(t<sub>y</sub>, t<sub>x</sub>) ∓ acos((L₁² + d² − L₂²)/(2L₁d)); d &gt; L₁ + L₂ бол хүрэхгүй (алдаа d − L₁ − L₂). Pole — тохойн чиглэл. <b>IK/FK snap:</b> IK-ийн өнцгийг FK-д хуулж шилжилтийг үсрэлтгүй болгоно.</p>" +
      "<p><b>Mocap retarget:</b> өнцгийг шууд хуулбал (FK) ясны урт өөр тул сарвуу контактын цэгээс L-ийн зөрүүгээр хазайна; IK retarget нь сарвууны дэлхийн байрлалыг зорилт болгож контактыг хадгална. Нэг туйлт шүүлтүүр (f<sub>c</sub>) шуугианыг бууруулж, τ ≈ 1/(2πf<sub>c</sub>) хоцрогдол нэмнэ.</p>",
    safety: "Mocap студид: хэт улаан камерын тулгуурыг элсэн уут, тросоор бэхэлж, кабелийг шалан дээр наана; жүжигчний костюмын маркерыг огцом хөдөлгөөнд унахгүй бэхэлж, хөдөлгөөний бүсийг (capture volume) саадгүй байлга; дасгалын өмнө халаалт хий.",
    steps: ["FK-ээр тохойг нугалж LBS деформацыг ажиглана", "Нугалалтын шүүрдэлтээр LBS ба DQS-ийн эзлэхүүнийг харьцуулна", "Шууг мушгиж «чихрийн цаас»-ыг twist ястай харьцуулна", "IK горимд зорилтыг хөдөлгөж хүрэх хязгаар, pole-ийг шалгаад FK-д snap хийнэ", "Mocap-ыг FK ба IK-ээр шилжүүлж контактын алдааг хэмжинэ", "Жин, skin, retarget-ийн шийдлээ дүгнэнэ"],
    params: [
      { k: "ctl", n: "Удирдлага", opts: [["fk", "FK (өнцгөөр)"], ["ik", "IK (зорилтоор)"]], v: "fk" },
      { k: "skin", n: "Skin арга", opts: Object.entries(SKN), v: "lbs" },
      { k: "W", n: "Жингийн шилжилтийн өргөн", u: "см", min: 0, max: 12, step: 0.5, v: 4 },
      { k: "sh", n: "Мөр (FK)", u: "°", min: -60, max: 90, step: 1, v: -20 },
      { k: "el", n: "Тохойн нугалалт (FK)", u: "°", min: 0, max: 150, step: 1, v: 90 },
      { k: "tw", n: "Шууны мушгиралт ψ", u: "°", min: 0, max: 180, step: 5, v: 0 },
      { k: "twb", n: "Twist яс (шууг 3 хуваах)", bool: true, v: false },
      { k: "tx", n: "IK зорилт x", u: "м", min: 0.05, max: 0.7, step: 0.01, v: 0.4 },
      { k: "ty", n: "IK зорилт y", u: "м", min: -0.5, max: 0.5, step: 0.01, v: 0.1 },
      { k: "pole", n: "Тохойн чиглэл (pole)", opts: [["down", "Доош"], ["up", "Дээш"]], v: "down" },
      { k: "ret", n: "Дүрийн гарын урт / жүжигчний", u: "×", min: 0.8, max: 1.2, step: 0.01, v: 0.9 },
      { k: "fc", n: "Mocap шүүлтүүрийн f_c", u: "Гц", min: 1, max: 30, step: 0.5, v: 6 },
      { k: "heat", n: "Жингийн өнгө (weight paint)", bool: true, v: true },
    ],
    actions: [{ k: "meas", n: "Деформацыг хэмжих", pri: true, icon: "search" }, { k: "sweep", n: "Нугалалтын шүүрдэлт", icon: "chart" }, { k: "snap", n: "IK → FK snap", icon: "swap" }, { k: "mfk", n: "Mocap: FK хуулбар", icon: "play" }, { k: "mik", n: "Mocap: IK retarget", icon: "play" }],
    chart: { x: "Тохойн нугалалт, °", y: "Эзлэхүүн V/V₀", type: "line", series: [{ n: "LBS", c: "#dc2626" }, { n: "DQS", c: "#2563eb" }] },
    cols: ["Тест", "Skin", "Нугалалт, °", "Мушгиралт, °", "W, см", "V/V₀", "Тохойн зузаан, %", "Бугуйн огтлол, %", "IK алдаа, мм", "Mocap контакт, мм"],
    view: { pos: [-0.4, 5.4, 10.6], target: [-0.6, 3.2, 0] },
    reset() { play = null; seed = 1; mo = null; arm.material = P.heat ? mHeat : mSkin; restGeo(); hide(mk, 0); hide(mk, 1); mk.instanceMatrix.needsUpdate = true; X.result(null); },
    onParam(k) {
      if (k === "heat") { arm.material = P.heat ? mHeat : mSkin; return; }
      if (play && k !== "fc") play = null;
      if (k === "ret") restGeo(); else { if (k === "W" || k === "twb") weights(); pose(); }
      if (k === "el" || k === "sh") X.step(0); if (k === "tw" || k === "twb") X.step(2); if (k === "tx" || k === "ty" || k === "pole" || k === "ctl") X.step(3);
    },
    onAction(k) {
      if (!S) return;
      if (k === "meas") { pose(); measureRow(P.ctl === "ik" ? "IK" : "FK"); X.note(`V/V₀ ${nf(S.vr, 3)}, тохойн зузаан ${nf(S.thick * 100, 0)} %, бугуйн огтлол ${nf(S.wrist * 100, 0)} %`); if (+P.tw >= 90) X.step(2); }
      else if (k === "sweep") sweep();
      else if (k === "snap") { const r = ik2(L1, L2, +P.tx, +P.ty, P.pole === "up" ? -1 : 1); X.setParam("sh", Math.round(clamp(r[0] * DEG, -60, 90))); X.setParam("el", Math.round(clamp(r[1] * DEG, 0, 150))); X.setParam("ctl", "fk"); pose();
        X.note(`IK → FK: мөр ${nf(r[0] * DEG, 1)}°, тохой ${nf(r[1] * DEG, 1)}°${r[1] < 0 ? " (pole «дээш» — FK-ийн хүрээнд 0° болж таслагдав)" : ""}`); X.step(3); }
      else if (k === "mfk" || k === "mik") { seed = newSeed(); mocap(); play = { m: k === "mfk" ? "fk" : "ik", t: 0 }; X.note("Mocap тоглуулж байна — цагаан цэг жүжигчний бугуйн маркер"); }
    },
    tick(dt) {
      if (!play || !mo) return; dt = clamp(fin(dt), 0, 0.05); play.t += dt;
      const k = Math.min(mo.n, Math.round(play.t * HZ)), a = (play.m === "fk" ? mo.tFK : mo.tIK)[k];
      pose({ t0: a[0], t1: a[1], err: NaN }); const w = mo.fA[k]; put(mk, 0, w[0], w[1], 0.0); hide(mk, 1); mk.instanceMatrix.needsUpdate = true;
      if (play.t >= DUR) { const m = play.m, e = m === "fk" ? mo.eFK : mo.eIK; play = null; pose();
        X.row([m === "fk" ? "Mocap FK" : "Mocap IK", SKN[P.skin], "—", +P.tw, +P.W, "—", "—", "—", "—", +nf(e, 1)]); X.step(4);
        const reach = L1 + L2 >= Math.hypot(PB[0], PB[1]);
        X.result(`<b>Mocap retarget (${m === "fk" ? "FK хуулбар" : "IK"}):</b> контактын RMS алдаа <b>${nf(e, 1)} мм</b> (FK ${nf(mo.eFK, 1)} мм, IK ${nf(mo.eIK, 1)} мм), гарын урт ×${nf(+P.ret, 2)}; шүүлтүүр f<sub>c</sub> = ${nf(+P.fc, 1)} Гц → хоцрогдол ≈ ${nf(mo.lag, 0)} мс, үлдэгдэл хэлбэлзэл ${nf(mo.jit, 2)} м/с².` +
          (m === "fk" && mo.eFK > 10 ? "<br>• FK хуулбарт ясны уртын зөрүүгээс сарвуу товчлуурт хүрэхгүй/нэвтэрнэ — IK retarget ашигла" : "") + (!reach ? "<br>• Дүрийн гар товчлуурт хүрэх хэмжээнд богино — IK ч хүрэхгүй, байрлалыг (root) шилжүүл" : "") + (+P.fc > 12 ? "<br>• f<sub>c</sub> өндөр — маркерын шуугиан үлдэнэ" : +P.fc < 3 ? "<br>• f<sub>c</sub> бага — хөдөлгөөн хоцорч, «зөөлөрнө»" : ""));
      }
    },
    read() {
      if (!S) return [];
      return [["Мөр θ₀", nf(S.a.t0 * DEG, 1), "°"], ["Тохой θ₁", nf(S.a.t1 * DEG, 1), "°"], ["V/V₀", nf(S.vr, 3)], ["Тохойн зузаан", nf(S.thick * 100, 0), "%"], ["Бугуйн огтлол", nf(S.wrist * 100, 0), "%"], ["IK алдаа", Number.isFinite(S.a.err) ? nf(S.a.err * 1000, 1) : "—", "мм"]];
    },
    busy: () => !!play,
    snap: () => ({ sd: seed, pl: play ? play.m : "", t: play ? +play.t.toFixed(3) : 0 }),
    load(s) {
      if (!s) return; const sd = (+s.sd >>> 0) || 1, m = s.pl === "fk" || s.pl === "ik" ? s.pl : "";
      if (sd !== seed || !mo) { seed = sd; mocap(); }
      if (m) { if (!play) play = { m, t: 0 }; play.m = m; play.t = nv(s.t, 0, DUR, 0); } else if (play) { play = null; pose(); }
    },
    dispose() { disposeAll(mine); },
  };
};

/* ======================= mograph — кинетик бичвэр, BPM-ийн хуваарь, stagger, уншигдах хурд, процедур давтамж ======================= */
M.mograph = (X) => {
  const P = X.p, MAXL = 48, NC = 40, CPS = 17, MIND = 5 / 6, mine = [], fr = gate(10);
  const PHR = { p1: "ШИНЭ ӨДӨР ШИНЭ БОЛОМЖ", p2: "БИД ХАМТДАА ИРЭЭДҮЙГ БҮТЭЭНЭ", p3: "ХӨДӨЛГӨӨН БОЛ АМЬДРАЛ, ӨНГӨ БОЛ СЭТГЭЛ" };
  const EN = { lin: "Linear", outC: "Ease-out (cubic)", back: "Back (overshoot)" };
  /* ---- LED хана, тайз, clone-ийн гэрлэн баганууд ---- */
  X.add(X.rbox(10.6, 3.9, 0.3, 0.05, "#0f172a", { r: 0.5 }), 0, 0.5, -2.85);
  const led = X.box(10.2, 3.5, 0.02, "#020617", { r: 0.9 }); X.add(led, 0, 0.7, -2.68); X.tag(led, "LED хана — кинетик бичвэр (25/30 к/с)");
  [-4.6, 4.6].forEach((x) => X.add(X.box(0.3, 0.5, 0.6, "#334155"), x, 0, -2.85));
  const base = X.rbox(9.6, 0.16, 0.7, 0.04, "#1e293b", { r: 0.5 }); X.add(base, 0, 0, 1.0);
  const clones = imesh(X, new T.BoxGeometry(0.17, 1, 0.3), own(X, "#ffffff", { r: 0.35, e: "#312e81", ei: 0.25 }), NC); X.tag(clones, "Clone (процедур давтамж) — фаз шилжилттэй синус effector");
  const cpal = pal(X, ["#1d4ed8", "#9333ea", "#f472b6", "#facc15"]);
  /* ---- үсгийн атлас ба instanced үсэг (нэг draw call) ---- */
  const [acv, ac] = canvas(1024, 512), atex = new T.CanvasTexture(acv); mine.push(atex);
  const lg = new T.PlaneGeometry(1, 1), aUv = new T.InstancedBufferAttribute(new Float32Array(MAXL * 4), 4), aOp = new T.InstancedBufferAttribute(new Float32Array(MAXL), 1);
  lg.setAttribute("aUv", aUv); lg.setAttribute("aOp", aOp); aUv.setUsage(T.DynamicDrawUsage); aOp.setUsage(T.DynamicDrawUsage);
  const lmat = new T.ShaderMaterial({ uniforms: { map: { value: atex }, col: { value: X.col("#f8fafc").clone().convertLinearToSRGB() } }, transparent: true, depthWrite: false,
    vertexShader: "attribute vec4 aUv; attribute float aOp; varying vec2 vUv; varying float vOp; void main(){ vUv = mix(aUv.xy, aUv.zw, uv); vOp = aOp; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform sampler2D map; uniform vec3 col; varying vec2 vUv; varying float vOp; void main(){ vec4 t = texture2D(map, vUv); float a = t.a * vOp; if (a < 0.02) discard; gl_FragColor = vec4(col * t.rgb, a); }" });
  const letters = imesh(X, lg, lmat, MAXL); letters.renderOrder = 4; letters.position.set(0, 2.45, -2.64);
  const mon = monAt(X, 5.9, 0.2, 4.5, 3.0, -0.55), c = mon.ctx;
  let D = null, f = 0, playing = false, glyph = new Map();
  function atlas(str) {
    glyph = new Map(); ac.clearRect(0, 0, 1024, 512); ac.fillStyle = "#ffffff"; ac.font = F(96, 900); ac.textAlign = "center"; ac.textBaseline = "middle"; let i = 0;
    for (const ch of [...new Set([...str.replace(/ /g, "")])].slice(0, 32)) { const cx = (i % 8) * 128, cy = Math.floor(i / 8) * 128; ac.fillText(ch, cx + 64, cy + 68); glyph.set(ch, { u0: cx / 1024, v0: 1 - (cy + 128) / 512, u1: (cx + 128) / 1024, v1: 1 - cy / 512, adv: clamp(ac.measureText(ch).width / 128, 0.25, 1.1) }); i++; }
    atex.needsUpdate = true;
  }
  function build() {
    const fps = +P.fps || 25, bpm = clamp(+P.bpm, 60, 180), fpb = 60 * fps / bpm, hb = clamp(+P.hb | 0, 1, 4), words = (PHR[P.ph] || PHR.p1).split(" "), n = words.length;
    const ex = [], inn = []; for (let i = 0; i <= n; i++) { ex.push(i * hb * fpb); inn.push(P.snap === "beat" ? Math.round(i * hb * fpb) : i * Math.round(hb * fpb)); }
    const d = clamp(+P.d, 0, 6), a = clamp(+P.a, 3, 24), W = words.map((w, i) => {
      const dur = inn[i + 1] - inn[i], ain = a + (w.length - 1) * d, rd = (dur - ain) / fps, cps = rd > 0 ? w.length / rd : Infinity, be = Math.abs(inn[i] - ex[i]);
      return { w, in: inn[i], out: inn[i + 1], dur, ain, rd, cps, be, ok: rd > 0 && cps <= CPS && dur / fps >= MIND };
    });
    const Lf = Math.max(1, Math.round(clamp(+P.loop, 1, 8) * fps)), cyc = +P.cyc, ph = +P.ph2, nc = clamp(+P.nc | 0, 8, NC);
    // залгаас: давталтын төгсгөл (u → 1) ба эхлэлийн (u = 0) өндрийн зөрүү, далайцын %
    let seam = 0; for (let k = 0; k < nc; k++) seam = Math.max(seam, Math.abs(Math.sin(TAU * (cyc + ph * k / nc)) - Math.sin(TAU * ph * k / nc)) / 2);
    D = { fps, bpm, fpb, hb, words: W, n, end: inn[n], drift: (inn[n] - ex[n]) / fps * 1000, beMax: Math.max(...W.map((q) => q.be)), d, a, Lf, cyc, ph, nc, seam: seam * 100 };
    atlas(words.join("")); f = clamp(f, 0, D.end - 1e-3);
    X.plotSet(0, W.map((q, i) => [i + 1, Number.isFinite(q.cps) ? +q.cps.toFixed(2) : 60]));
    place(); drawMon();
  }
  function place() {
    if (!D) return; const fi = f; let wi = D.words.findIndex((q) => fi >= q.in && fi < q.out); if (wi < 0) wi = D.n - 1;
    const W = D.words[wi], chars = [...W.w], sz = chars.length > 8 ? 0.95 : 1.25; let tot = 0; for (const ch of chars) tot += (glyph.get(ch)?.adv || 0.6) * sz; let x = -tot / 2;
    const ez = EASE[P.ease] || EASE.outC;
    for (let j = 0; j < MAXL; j++) {
      if (j >= chars.length) { hide(letters, j); aOp.setX(j, 0); continue; }
      const g = glyph.get(chars[j]), adv = (g?.adv || 0.6) * sz, tau = clamp((fi - W.in - j * D.d) / D.a, 0, 1), e = ez(tau);
      put(letters, j, x + adv / 2, (1 - e) * -0.9, 0, sz * Math.max(0.001, e), sz * Math.max(0.001, e), 1); x += adv;
      if (g) aUv.setXYZW(j, g.u0, g.v0, g.u1, g.v1); aOp.setX(j, clamp(tau * 2.5, 0, 1));
    }
    letters.instanceMatrix.needsUpdate = true; aUv.needsUpdate = true; aOp.needsUpdate = true;
    const u = ((fi % D.Lf) + D.Lf) % D.Lf / D.Lf;
    for (let k = 0; k < NC; k++) { if (k >= D.nc) { hide(clones, k); continue; } const s = 0.5 + 0.5 * Math.sin(TAU * (D.cyc * u + D.ph * k / D.nc)), h = 0.15 + 1.7 * s;
      put(clones, k, -4.5 + 9 * (k + 0.5) / D.nc, 0.16 + h / 2, 1.0, 1, h, 1); clones.setColorAt(k, cpal(s)); }
    clones.instanceMatrix.needsUpdate = true; if (clones.instanceColor) clones.instanceColor.needsUpdate = true;
  }
  function drawMon() {
    if (!D) return; const W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, `Хугацааны шугам — ${D.fps} к/с, ${D.bpm} BPM = ${nf(D.fpb, 2)} кадр/цохилт`, 20, 26, { f: F(21, 800) });
    const x0 = 150, x1 = W - 20, y0 = 60, rh = 56, X2 = (fr2) => x0 + fr2 / Math.max(1, D.end) * (x1 - x0);
    for (let b = 0; b * D.fpb <= D.end + 1e-6; b++) { const x = X2(b * D.fpb); seg(c, x, y0 - 8, x, y0 + D.n * rh, b % 4 ? "rgba(148,163,184,.22)" : "rgba(250,204,21,.55)", b % 4 ? 1 : 2); if (b % 4 === 0) txt(c, `такт ${b / 4 + 1}`, x + 4, y0 - 16, { f: F(16, 700), c: "#facc15" }); }
    D.words.forEach((q, i) => { const y = y0 + i * rh, xa = X2(q.in), xb = X2(q.out), xs = X2(q.in + q.ain);
      txt(c, q.w, 16, y + rh / 2, { f: F(18, 800), c: q.ok ? "#e2e8f0" : "#fca5a5", mw: 128 });
      c.fillStyle = q.ok ? "rgba(147,51,234,.55)" : "rgba(220,38,38,.55)"; c.fillRect(xa, y + 8, Math.max(2, xb - xa), rh - 16);
      c.fillStyle = "rgba(244,114,182,.75)"; c.beginPath(); c.moveTo(xa, y + rh - 8); c.lineTo(Math.min(xs, xb), y + 8); c.lineTo(Math.min(xs, xb), y + rh - 8); c.closePath(); c.fill();
      txt(c, Number.isFinite(q.cps) ? `${nf(q.cps, 1)} т/с` : "уншигдахгүй", xb - 6, y + rh / 2, { f: F(16, 800), a: "right", c: "#f8fafc" }); });
    const yb = y0 + D.n * rh + 20; seg(c, X2(f), y0 - 8, X2(f), yb - 10, "#f43f5e", 3);
    const R = [["Битийн шилжилт (max)", `${nf(D.beMax, 2)} кадр`], ["Төгсгөлийн шилжилт", `${nf(D.drift, 0)} мс`], ["Stagger / үсгийн хугацаа", `${D.d} / ${D.a} кадр`], ["Давталт", `${D.Lf} кадр, ${nf(D.cyc, 2)} мөчлөг`], ["Давталтын залгаас", `${nf(D.seam, 1)} %`]];
    R.forEach(([k, v], i) => { txt(c, k, 20, yb + 18 + i * 30, { f: F(17, 600), c: "#94a3b8" }); txt(c, v, 420, yb + 18 + i * 30, { f: F(18, 800) }); });
    mon.refresh();
  }
  function check() {
    const ok = D.words.filter((q) => q.ok).length;
    D.words.forEach((q, i) => X.row([i + 1, q.w, q.in, q.dur, +nf(q.dur / D.fps, 2), q.ain, +nf(q.rd, 2), Number.isFinite(q.cps) ? +nf(q.cps, 1) : "∞", +nf(q.be, 2), q.ok ? "тийм" : "үгүй"]));
    X.note(`${ok}/${D.n} үг уншигдана (≤ ${CPS} тэмдэгт/с, ≥ ${nf(MIND, 2)} с)`); X.step(2); X.step(3);
    return ok;
  }
  function verdict() {
    const ok = check(), s1 = ok / D.n, s2 = D.beMax <= 0.5 ? 1 : D.beMax <= 1 ? 0.5 : 0, s3 = D.seam <= 1 ? 1 : D.seam <= 5 ? 0.5 : 0, sc = Math.round(50 * s1 + 25 * s2 + 25 * s3), tips = [];
    if (s1 < 1) tips.push("уншигдах хурд: stagger ба үсгийн хугацааг багасгах, эсвэл үг бүрд илүү цохилт (hold) өгөх");
    if (s2 < 1) tips.push(`бит: ${nf(D.fpb, 2)} кадр/цохилт бүхэл биш — тогтмол ${Math.round(D.hb * D.fpb)} кадраар давтахад төгсгөлд ${nf(D.drift, 0)} мс хазайна; in-цэгийг цохилт бүрээр бөөрөнхийл`);
    if (s3 < 1) tips.push(`давталт: ${nf(D.cyc, 2)} мөчлөг бүхэл биш — залгаас ${nf(D.seam, 1)} % үсэрнэ; мөчлөгийг бүхэл тоо болго`);
    X.result(`<b>Motion graphics: ${sc}/100</b> — ${ok}/${D.n} үг уншигдана, битийн шилжилт ${nf(D.beMax, 2)} кадр, давталтын залгаас ${nf(D.seam, 1)} %.` + (tips.length ? "<br>• " + tips.join("<br>• ") : "<br>Бичвэр уншигдана, хөгжимтэй синхрон, давталт тасралтгүй."));
    X.step(5);
  }

  return {
    title: "Motion graphics: кинетик бичвэр, BPM-ийн хугацааны шугам, stagger ба процедур давтамж",
    goal: "Хөгжмийн <b>BPM</b> ба кадрын хурдаас кадр/цохилтыг тооцож үгийн in-цэгийг битэд тааруулах (шилжилт); үсэг тутмын <b>stagger</b>, easing-ээр гарч ирэх хугацааг тохируулж үг бүрийн <b>уншигдах хурдыг</b> (тэмдэгт/с) шалгах; clone-ийн <b>процедур давтамжийн</b> фаз ба мөчлөгөөр тасралтгүй давталт (seamless loop) гаргах.",
    kit: ["Motion graphics програм (хугацааны шугам, текст аниматор, clone/effector)", "LED хана 16:9, 25/30 к/с", "Хөгжмийн бичлэг ба BPM маркер", "Субтитр, бичвэрийн уншигдах удирдамж"],
    theory: "<p><b>Кадр/цохилт:</b> f<sub>b</sub> = 60·fps/BPM (25 к/с, 120 BPM → 12.5). Бүхэл биш үед үг бүрийг тогтмол round(h·f<sub>b</sub>) кадраар байрлуулбал алдаа хуримтлагдана: Δ = n·(round(h·f<sub>b</sub>) − h·f<sub>b</sub>); in-цэг бүрийг round(i·h·f<sub>b</sub>)-ээр бөөрөнхийлбөл алдаа ≤ 0.5 кадр.</p>" +
      "<p><b>Stagger:</b> үсэг j нь i·d кадр хоцорч a кадрт гарна → үг бүрэн гарах хугацаа a + (n − 1)·d. Уншигдах хугацаа t<sub>r</sub> = (үргэлжлэх − гарах)/fps; хурд n/t<sub>r</sub> ≤ 17 тэмдэгт/с, дэлгэцэнд ≥ 5/6 с (насанд хүрэгчдийн субтитрийн дадлага — сургалтын утга).</p>" +
      "<p><b>Процедур давтамж:</b> clone k-ийн өндөр h = A(½ + ½·sin 2π(c·u + φ·k/N)), u = (кадр mod L)/L. Давталт тасралтгүй байх нөхцөл: c (мөчлөг/давталт) бүхэл тоо; φ нь долгионы фаз шилжилт (хэд дэх clone-д бүтэн мөчлөг).</p>" +
      "<p><b>Easing:</b> ease-out (1 − (1 − t)³) — хурдан гарч зөөлөн суух; back — хэтэрч буцах (overshoot) — хөгжмийн цохилтод «pop» өгнө.</p>",
    safety: "LED ханын тод, анивчсан контентод фотосенсор эпилепсийн эрсдэлтэй — секундэд 3-аас олон тод анивчилт, улаан өнгийн огцом сэлгэлтээс зайлсхий (ITU-R BT.1702 / Harding тест); дэлгэцийн тодыг өрөөний гэрэлтэй тааруул.",
    steps: ["Бичвэр, кадрын хурд, BPM-ийг сонгоно", "Үг бүрд оногдох цохилт ба битэд тааруулах аргыг тохируулна", "Stagger, үсгийн хугацаа, easing-ийг тохируулна", "Уншигдах хурдыг шалгаж хүснэгтэд бичнэ", "Clone-ийн мөчлөг, фаз, давталтыг тохируулж залгаасыг шалгана", "Дүгнэнэ"],
    params: [
      { k: "ph", n: "Бичвэр", opts: Object.entries(PHR), v: "p2" },
      { k: "fps", n: "Кадрын хурд", opts: [["24", "24 к/с"], ["25", "25 к/с"], ["30", "30 к/с"]], v: "25" },
      { k: "bpm", n: "Хөгжмийн хэмнэл", u: "BPM", min: 60, max: 180, step: 1, v: 128 },
      { k: "hb", n: "Үг бүрд цохилт", min: 1, max: 4, step: 1, v: 2 },
      { k: "snap", n: "In-цэг", opts: [["fixed", "Тогтмол кадр (бөөрөнхийлсөн)"], ["beat", "Цохилт бүрээр бөөрөнхийлөх"]], v: "fixed" },
      { k: "d", n: "Stagger (үсэг хоорондын хоцрогдол)", u: "кадр", min: 0, max: 6, step: 1, v: 3 },
      { k: "a", n: "Үсгийн гарах хугацаа", u: "кадр", min: 3, max: 24, step: 1, v: 10 },
      { k: "ease", n: "Easing", opts: Object.entries(EN), v: "back" },
      { k: "nc", n: "Clone-ийн тоо", min: 8, max: 40, step: 1, v: 24 },
      { k: "cyc", n: "Давталт дахь мөчлөг c", min: 0.25, max: 4, step: 0.25, v: 1.5 },
      { k: "ph2", n: "Фаз шилжилт φ", u: "мөчлөг", min: 0, max: 3, step: 0.25, v: 1 },
      { k: "loop", n: "Давталтын урт", u: "с", min: 1, max: 8, step: 0.5, v: 4 },
    ],
    actions: [{ k: "verdict", n: "Шалгаж дүгнэх", pri: true, icon: "check" }, { k: "play", n: "Тоглуулах", icon: "play" }, { k: "read", n: "Уншигдах хурд", icon: "search" }, { k: "beat", n: "Битэд тааруулах", icon: "zap" }],
    chart: { x: "Үгийн дугаар", y: "Уншигдах хурд, тэмдэгт/с", type: "both", series: [{ n: "Үг", c: "#9333ea" }], lines: [{ y: CPS, n: "17 т/с", c: "#dc2626" }] },
    cols: ["№", "Үг", "In, кадр", "Үргэлжлэх, кадр", "Үргэлжлэх, с", "Гарах, кадр", "Уншигдах, с", "т/с", "Битийн алдаа, кадр", "Уншигдана"],
    view: { pos: [0.2, 4.6, 11.8], target: [0.2, 1.9, -0.8] },
    reset() { playing = false; f = 0; build(); f = Math.min(D.words[0].ain + 1, D.end - 1); place(); drawMon(); X.act("play", { n: "Тоглуулах", icon: "play", on: false }); X.result(null); },
    onParam(k) { build(); if (k === "ph" || k === "fps" || k === "bpm") X.step(0); if (k === "hb" || k === "snap") X.step(1); if (k === "d" || k === "a" || k === "ease") X.step(2); if (k === "cyc" || k === "ph2" || k === "loop" || k === "nc") X.step(4); },
    onAction(k) {
      if (!D) return;
      if (k === "verdict") verdict();
      else if (k === "play") { playing = !playing; X.act("play", { n: playing ? "Зогсоох" : "Тоглуулах", icon: playing ? "pause" : "play", on: playing }); }
      else if (k === "read") check();
      else if (k === "beat") { X.setParam("snap", "beat"); build(); X.note(`In-цэгүүд цохилт бүрд: ${nf(D.fpb, 2)} кадр/цохилт → алдаа ≤ 0.5 кадр`); X.step(1); }
    },
    tick(dt) {
      if (!D || !playing) return; dt = clamp(fin(dt), 0, 0.05); f = (f + dt * D.fps) % Math.max(1, D.end);
      place(); if (fr(dt)) drawMon();
    },
    read() {
      if (!D) return []; const wi = Math.max(0, D.words.findIndex((q) => f >= q.in && f < q.out));
      return [["Кадр", `${Math.floor(f)} / ${D.end}`], ["Хугацаа", nf(f / D.fps, 2), "с"], ["Цохилт", nf(f / D.fpb + 1, 2)], ["Одоогийн үг", D.words[wi]?.w || "—"], ["Кадр/цохилт", nf(D.fpb, 2)], ["Давталтын залгаас", nf(D.seam, 1), "%"]];
    },
    busy: () => playing,
    snap: () => ({ pl: playing, f: +f.toFixed(2) }),
    load(s) { if (!s || !D) return; playing = !!s.pl; f = nv(s.f, 0, Math.max(0, D.end - 1e-3), 0); place(); drawMon(); X.act("play", { n: playing ? "Зогсоох" : "Тоглуулах", icon: playing ? "pause" : "play", on: playing }); },
    dispose() { disposeAll(mine); },
  };
};

/* ======================= vfx — ногоон дэвсгэр: keyer, spill, альфа, compositing ба бөөмсийн систем ======================= */
M.vfx = (X) => {
  const P = X.p, PW = 240, PH = 136, NPX = PW * PH, NP = isLow() ? 1500 : 3000, GS = 98.1, mine = [], fr = gate(10);
  const SCR = [0.1, 0.63, 0.16], VN = { comp: "Нийлмэл (comp)", matte: "Матт (альфа)", plate: "Эх бичлэг (plate)", err: "Алдаа ×4" };
  /* ---- студи: ногоон cyc, жүжигчин, гэрэл, камер ---- */
  const gm = own(X, "#1f9d3a", { r: 0.9, side: true }), CX = -1.2;
  const fl = new T.Mesh(new T.PlaneGeometry(7.2, 3.2), gm); fl.rotation.x = -Math.PI / 2; X.add(fl, CX, 0.01, -0.6);
  const cove = new T.Mesh(new T.CylinderGeometry(0.9, 0.9, 7.2, 16, 1, true, Math.PI, Math.PI / 2), gm); cove.rotation.z = Math.PI / 2; X.add(cove, CX, 0.9, -1.3);
  const wl = new T.Mesh(new T.PlaneGeometry(7.2, 3.6), gm); X.add(wl, CX, 2.7, -2.2); X.tag(wl, "Ногоон дэвсгэр (chroma key cyc) — жигд гэрэлтүүлэг чухал");
  const actor = new T.Group(); X.add(actor, CX, 0, 0.2);
  [[-0.22, "#1e3a8a"], [0.22, "#1e3a8a"]].forEach(([x, cl]) => { const l = X.cyl(0.14, 0.16, 1.5, cl); l.position.x = x; actor.add(l); });
  const torso = X.rbox(0.8, 1.2, 0.42, 0.12, "#b91c1c", { r: 0.6 }); torso.position.y = 1.5; actor.add(torso);
  const hd = X.sphere(0.3, "#e8b48a"); hd.position.y = 3.0; actor.add(hd); const hair = X.sphere(0.32, "#3f2a1a", { r: 0.9 }); hair.position.set(0, 3.08, -0.05); hair.scale.set(1, 0.8, 1); actor.add(hair);
  const armR = X.cyl(0.09, 0.09, 1.0, "#b91c1c"); armR.position.set(0.5, 2.55, 0); armR.rotation.z = -2.3; actor.add(armR);
  const armL = X.cyl(0.09, 0.09, 1.0, "#b91c1c"); armL.position.set(-0.45, 2.5, 0); armL.rotation.z = 2.9; actor.add(armL);
  X.tag(actor, "Жүжигчин — гартаа оч цацагч (бөөмсийн ялгаруулагч)");
  const EM = [CX + 1.15, 3.3, 0.2];
  const spk = X.cyl(0.02, 0.02, 0.6, "#9ca3af", { m: 0.7 }); spk.rotation.z = -0.5; X.add(spk, EM[0] - 0.2, EM[1] - 0.5, EM[2]);
  [[-5.2, 1.2, 0.6], [2.0, -1.0, -0.6]].forEach(([x, z, ry]) => { const g = new T.Group(); X.add(g, x, 0, z, ry); g.add(X.cyl(0.05, 0.05, 3.4, "#334155")); const sb = X.rbox(1.2, 1.2, 0.4, 0.05, "#e5e7eb", { e: "#fff7ed", ei: 0.9 }); sb.position.y = 3.2; g.add(sb); X.tag(g, "Софтбокс — дэвсгэрийг жигд гэрэлтүүлнэ"); });
  /* ---- бөөмс (Points, additive) ---- */
  const pg = new T.BufferGeometry(), pp = new Float32Array(NP * 3).fill(-100), pc = new Float32Array(NP * 3);
  pg.setAttribute("position", new T.BufferAttribute(pp, 3)); pg.setAttribute("color", new T.BufferAttribute(pc, 3)); pg.attributes.position.setUsage(T.DynamicDrawUsage); pg.attributes.color.setUsage(T.DynamicDrawUsage);
  const pts = new T.Points(pg, new T.PointsMaterial({ size: 0.09, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
  pts.frustumCulled = false; X.g.add(pts);
  const vel = new Float32Array(NP * 3), age = new Float32Array(NP).fill(9), life = new Float32Array(NP).fill(1);
  /* ---- монитор ---- */
  const mon = monAt(X, 5.4, 0.5, 5.0, 3.1, -0.45), c = mon.ctx, [icv, ic] = canvas(PW, PH), img = ic.createImageData(PW, PH);
  const plate = new Float32Array(NPX * 3), fgT = new Float32Array(NPX * 3), aT = new Float32Array(NPX), edgeW = new Float32Array(NPX), bgp = new Float32Array(NPX * 3), out = new Float32Array(NPX * 3), tru = new Float32Array(NPX * 3), aK = new Float32Array(NPX);
  let seed = 1, R = null, emit = false, acc = 0, alive = 0, pr = rng(seed + 77), tE = 0, Sm = SCR.slice();
  const sdE = (x, y, cx, cy, rx, ry) => (Math.hypot((x - cx) / rx, (y - cy) / ry) - 1) * Math.min(rx, ry);
  const sdR = (x, y, cx, cy, hw, hh, r) => { const qx = Math.abs(x - cx) - hw + r, qy = Math.abs(y - cy) - hh + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };
  const sdC = (x, y, ax, ay, bx, by, r) => { const px = x - ax, py = y - ay, vx = bx - ax, vy = by - ay, h = clamp((px * vx + py * vy) / (vx * vx + vy * vy), 0, 1); return Math.hypot(px - vx * h, py - vy * h) - r; };
  function genPlate() {
    const r = rng(seed), ev = clamp(+P.even, 50, 100) / 100, sp = clamp(0.35 / (+P.dist + 0.3), 0, 0.5), ph = r() * 6;
    let sR = 0, sG = 0, sB = 0, sN = 0;
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const i = y * PW + x, Lf = clamp(1 - (1 - ev) * (((x - PW * 0.5) / (PW * 0.5)) ** 2 * 0.7 + ((y - PH * 0.3) / PH) ** 2 * 0.9) * 1.6, 0.35, 1);
      const head = sdE(x, y, 120, 34, 13, 15), body = Math.min(sdR(x, y, 120, 76, 22, 26, 8), sdC(x, y, 106, 108, 108, 136, 7), sdC(x, y, 134, 108, 132, 136, 7));
      const arms = Math.min(sdC(x, y, 140, 58, 160, 28, 5), sdC(x, y, 100, 58, 92, 88, 5)), sd = Math.min(head, body, arms);
      let a = clamp(0.5 - sd, 0, 1), fg = y > 100 ? [0.15, 0.2, 0.4] : sd === head ? [0.86, 0.66, 0.52] : [0.72, 0.16, 0.2];
      if (head >= 0 && head < 6 && y < 40) { const strand = 0.5 + 0.5 * Math.sin(x * 1.9 + ph + Math.sin(y * 0.7) * 2); const ha = (1 - head / 6) * (0.35 + 0.5 * strand); if (ha > a) { a = ha; fg = [0.24, 0.16, 0.1]; } }
      if (head < 0 && y < 27) fg = [0.24, 0.16, 0.1];
      aT[i] = a; edgeW[i] = Math.exp(-Math.max(0, -sd) / 4); fgT[i * 3] = fg[0]; fgT[i * 3 + 1] = fg[1]; fgT[i * 3 + 2] = fg[2];
      const n = 0.012; const bg = [SCR[0] * Lf + r.g() * n, SCR[1] * Lf + r.g() * n, SCR[2] * Lf + r.g() * n], sg = sp * (edgeW[i] * 0.8 + 0.2) * 0.3;
      for (let k = 0; k < 3; k++) plate[i * 3 + k] = clamp(a * (fg[k] + (k === 1 ? sg : 0)) + (1 - a) * bg[k] + r.g() * 0.006, 0, 1);
      if (a === 0) { sR += bg[0]; sG += bg[1]; sB += bg[2]; sN++; }
    }
    Sm = [sR / sN, sG / sN, sB / sN];
  }
  function genBg() {
    const k = P.bg, r = rng(99);
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const i = (y * PW + x) * 3, t = y / PH; let q;
      if (k === "sky") q = [lerp(0.35, 0.95, t), lerp(0.55, 0.75, t), lerp(0.9, 0.6, t)];
      else if (k === "city") { const bh = 40 + 60 * Math.abs(Math.sin(Math.floor(x / 18) * 1.7)), win = (x % 18 > 4 && x % 18 < 12 && y % 10 > 3 && y % 10 < 8); q = PH - y < bh ? (win && r() < 0.6 ? [0.95, 0.8, 0.35] : [0.12, 0.14, 0.22]) : [0.06 + 0.1 * t, 0.08 + 0.08 * t, 0.2 + 0.15 * t]; }
      else q = [0.42 + 0.1 * t, 0.43 + 0.1 * t, 0.45 + 0.1 * t];
      bgp[i] = q[0]; bgp[i + 1] = q[1]; bgp[i + 2] = q[2]; }
  }
  function keyer(gain, cb, cw) {
    const Ds = Math.max(0.05, Sm[1] - Math.max(Sm[0], Sm[2])), sp = P.spill, sub = P.edge === "sub";
    let mae = 0, holes = 0, nf1 = 0, leak = 0, nb = 0, fr2 = 0, ne = 0, mse = 0;
    for (let i = 0; i < NPX; i++) {
      const o = i * 3; let R0 = plate[o], G0 = plate[o + 1], B0 = plate[o + 2];
      const ar = 1 - gain * (G0 - Math.max(R0, B0)) / Ds, a = clamp((ar - cb) / Math.max(0.01, cw - cb), 0, 1); aK[i] = a;
      if (sub) { R0 = Math.max(0, R0 - (1 - a) * Sm[0]); G0 = Math.max(0, G0 - (1 - a) * Sm[1]); B0 = Math.max(0, B0 - (1 - a) * Sm[2]); }
      if (sp === "avg") G0 = Math.min(G0, (R0 + B0) / 2); else if (sp === "max") G0 = Math.min(G0, Math.max(R0, B0));
      const k1 = sub ? 1 : a; out[o] = clamp(k1 * R0 + (1 - a) * bgp[o], 0, 1); out[o + 1] = clamp(k1 * G0 + (1 - a) * bgp[o + 1], 0, 1); out[o + 2] = clamp(k1 * B0 + (1 - a) * bgp[o + 2], 0, 1);
      const at = aT[i]; for (let k = 0; k < 3; k++) { tru[o + k] = at * fgT[o + k] + (1 - at) * bgp[o + k]; mse += (out[o + k] - tru[o + k]) ** 2; }
      mae += Math.abs(a - at); if (at >= 0.999) { nf1++; if (a < 0.95) holes++; } else if (at <= 0.001) { nb++; if (a > 0.05) leak++; }
      if (at > 0.02 && edgeW[i] > 0.4) { fr2 += (out[o + 1] - (out[o] + out[o + 2]) / 2) - (tru[o + 1] - (tru[o] + tru[o + 2]) / 2); ne++; }
    }
    return { mae: mae / NPX * 100, holes: holes / Math.max(1, nf1) * 100, leak: leak / Math.max(1, nb) * 100, fringe: fr2 / Math.max(1, ne), psnr: 10 * Math.log10(1 / Math.max(1e-9, mse / (NPX * 3))) };
  }
  function run() { R = keyer(+P.gain, +P.cb, +P.cw); drawMon(); }
  const toPx = (x, y) => [(x - (CX - 3.6)) / 7.2 * PW, (4.1 - y) / 4.1 * PH];
  function drawMon() {
    if (!R) return; const W = mon.W, v = P.view, d = img.data;
    for (let i = 0; i < NPX; i++) { const o = i * 3, q = i * 4; let rr2, gg, bb;
      if (v === "matte") rr2 = gg = bb = aK[i]; else if (v === "plate") { rr2 = plate[o]; gg = plate[o + 1]; bb = plate[o + 2]; }
      else if (v === "err") { const e = clamp((Math.abs(out[o] - tru[o]) + Math.abs(out[o + 1] - tru[o + 1]) + Math.abs(out[o + 2] - tru[o + 2])) * 4 / 3, 0, 1); rr2 = e; gg = e * 0.4; bb = 0.1; }
      else { rr2 = out[o]; gg = out[o + 1]; bb = out[o + 2]; }
      d[q] = rr2 * 255; d[q + 1] = gg * 255; d[q + 2] = bb * 255; d[q + 3] = 255; }
    ic.putImageData(img, 0, 0);
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, mon.H); txt(c, `${VN[v] || ""} — ${P.edge === "sub" ? "премультиплай (дэвсгэр хассан)" : "шулуун альфа"}`, 20, 26, { f: F(21, 800) });
    const sx = 20, sy = 48, sw = 672, sh = 381; c.imageSmoothingEnabled = false; c.drawImage(icv, sx, sy, sw, sh); c.imageSmoothingEnabled = true;
    if (v === "comp" && emit) { c.save(); c.beginPath(); c.rect(sx, sy, sw, sh); c.clip(); c.globalCompositeOperation = P.blend === "add" ? "lighter" : "source-over";
      for (let i = 0; i < NP; i++) { if (age[i] >= life[i]) continue; const [px, py] = toPx(pp[i * 3], pp[i * 3 + 1]); if (px < 0 || px > PW || py < 0 || py > PH) continue; const k = 1 - age[i] / life[i];
        c.fillStyle = P.blend === "add" ? `rgba(255,${(150 + 90 * k) | 0},${(60 * k) | 0},${0.55 * k})` : `rgb(${(200 * k + 40) | 0},${(120 * k + 20) | 0},20)`; c.fillRect(sx + px * sw / PW - 1.5, sy + py * sh / PH - 1.5, 3, 3); }
      c.restore(); }
    c.strokeStyle = "#475569"; c.lineWidth = 2; c.strokeRect(sx, sy, sw, sh);
    const L2 = [["Матт MAE", nf(R.mae, 2) + " %"], ["Нүх (FG)", nf(R.holes, 2) + " %"], ["Алдагдал (BG)", nf(R.leak, 2) + " %"], ["Ирмэгийн ногоон", nf(R.fringe, 3)], ["Comp PSNR", nf(R.psnr, 1) + " дБ"], ["Дэвсгэрийн дундаж G", nf(Sm[1] * 255, 0)], ["Бөөмс (амьд)", `${alive}`], ["N = r·τ", nf(+P.rate * +P.life, 0)]];
    L2.forEach(([k, val], i) => { txt(c, k, 712, 66 + i * 44, { f: F(18, 600), c: "#94a3b8" }); txt(c, val, W - 18, 66 + i * 44, { f: F(19, 800), a: "right" }); });
    mon.refresh();
  }
  function keyRow() {
    X.row([+nf(+P.gain, 2), +nf(+P.cb, 2), +nf(+P.cw, 2), { none: "—", avg: "(R+B)/2", max: "max(R,B)" }[P.spill], P.edge === "sub" ? "премульт." : "шулуун", +P.even, +nf(R.mae, 2), +nf(R.holes, 2), +nf(R.leak, 2), +nf(R.fringe, 3), +nf(R.psnr, 1)]);
    const s1 = R.mae <= 2 ? 1 : R.mae <= 4 ? 0.5 : 0, s2 = R.holes <= 1 ? 1 : R.holes <= 5 ? 0.5 : 0, s3 = R.leak <= 1 ? 1 : R.leak <= 5 ? 0.5 : 0, s4 = Math.abs(R.fringe) <= 0.02 ? 1 : Math.abs(R.fringe) <= 0.05 ? 0.5 : 0, s5 = R.psnr >= 30 ? 1 : R.psnr >= 25 ? 0.5 : 0;
    const sc = Math.round(30 * s1 + 15 * s2 + 15 * s3 + 20 * s4 + 20 * s5), tips = [];
    if (s2 < 1) tips.push(`нүх ${nf(R.holes, 1)} % — clip цагааныг (white) багасга эсвэл gain-ийг бууруул`);
    if (s3 < 1) tips.push(`дэвсгэр ${nf(R.leak, 1)} % үлдсэн — clip харыг (black) нэм, дэвсгэрийн гэрлийг жигдрүүл (одоо ${P.even} %)`);
    if (s4 < 1) tips.push(`ирмэгт ногоон хаялт ${nf(R.fringe, 3)} — spill дарах ${P.spill === "none" ? "(R+B)/2 эсвэл max(R,B)" : ""} ба премультиплай comp ашигла`);
    if (P.edge !== "sub") tips.push("шулуун альфа: хагас тунгалаг үс дээр ногоон дэвсгэр «шингэсэн» хэвээр — дэвсгэрийн өнгийг хасаж (premultiplied) нийлүүл");
    X.result(`<b>Keying ба compositing: ${sc}/100</b> — MAE ${nf(R.mae, 2)} %, нүх ${nf(R.holes, 2)} %, алдагдал ${nf(R.leak, 2)} %, ирмэг ${nf(R.fringe, 3)}, PSNR ${nf(R.psnr, 1)} дБ.` + (tips.length ? "<br>• " + tips.join("<br>• ") : "<br>Матт цэвэр, ирмэг байгалийн — comp бэлэн."));
    X.step(3);
  }
  function spawn(i) {
    const s = +P.spd * 10 * (0.7 + 0.6 * pr()), th = clamp(+P.spread, 5, 90) * RAD * Math.sqrt(pr()), az = pr() * TAU, st = Math.sin(th);
    pp[i * 3] = EM[0]; pp[i * 3 + 1] = EM[1]; pp[i * 3 + 2] = EM[2]; vel[i * 3] = s * st * Math.cos(az) + 4; vel[i * 3 + 1] = s * Math.cos(th); vel[i * 3 + 2] = s * st * Math.sin(az);
    age[i] = 0; life[i] = +P.life * (0.8 + 0.4 * pr());
  }

  return {
    title: "Visual effects: chroma key, spill, премультиплай альфа ба бөөмсийн систем",
    goal: "Ногоон дэвсгэрийн бичлэгийг <b>өнгөний ялгаварын keyer</b>-ээр (gain, clip хар/цагаан) салгаж үнэн альфатай харьцуулан <b>матт алдаа</b>, нүх, алдагдлыг хэмжих; <b>spill дарах</b> ба <b>премультиплай/шулуун альфа</b>-гийн ирмэгийн нөлөөг үнэлэх; оч цацагчийн <b>бөөмсийн систем</b>-ийн ялгаралт, наслалт, таталцал, эсэргүүцлийг тохируулж add/over давхаргаар нийлүүлэх.",
    kit: ["Ногоон cyc дэвсгэр (chroma green)", "Софтбокс 2 ш — дэвсгэрийн жигд гэрэл", "Compositing програм: keyer, despill, merge (over/plus)", "Бөөмсийн систем (emitter, gravity, drag)", "Эх бичлэг (plate) 16:9 ба дэвсгэрийн зураг"],
    theory: "<p><b>Өнгөний ялгаварын key:</b> D = G − max(R, B); α′ = 1 − gain·D/D<sub>s</sub> (D<sub>s</sub> — дэвсгэрийн дундаж ялгавар); α = clamp((α′ − c<sub>b</sub>)/(c<sub>w</sub> − c<sub>b</sub>), 0, 1). Дэвсгэр жигд бус бол бараан хэсэг нь D бага → «алдагдал», clip-ээр нөхөхөд үсний нарийн ирмэг тасарна.</p>" +
      "<p><b>Spill:</b> дэвсгэрээс ойсон ногоон гэрэл жүжигчний ирмэгт шингэнэ (зай ойр байх тусам их). Дарах: G′ = min(G, (R + B)/2) эсвэл min(G, max(R, B)).</p>" +
      "<p><b>Альфа:</b> бичлэгийн пиксел C = α·F + (1 − α)·S аль хэдийн дэвсгэртэй холилдсон (премультиплай). Зөв нийлүүлэх: C − (1 − α)·S̄ + (1 − α)·BG (Porter–Duff «over»). Шулуун альфагаар α·C + (1 − α)·BG гэвэл хагас тунгалаг ирмэгт ногоон хүрээ үлдэнэ.</p>" +
      "<p><b>Бөөмс:</b> тогтвортой үеийн тоо N = r·τ (ялгаралт × наслалт); хөдөлгөөн v̇ = g − k·v, хамгийн их өндөр (k = 0) h = v₀²cos²θ/2g. Оч, гал — нэмэх (add/plus) давхарга: гэрэл нэмэгдэнэ; over нь бараан хүрээ үүсгэнэ.</p>",
    safety: "Студийн гэрлийн тулгуурыг элсэн уутаар бэхэлж, кабелийг шалан дээр наана; бодит оч цацагч (sparkler) зөвхөн гал унтраагуур бэлэн, галд тэсвэртэй дэвсгэртэй үед, жүжигчнээс 1 м-ээс илүү зайд — эсвэл зөвхөн CG бөөмсөөр хий.",
    steps: ["Дэвсгэрийн жигд байдал, жүжигчний зайг тохируулж бичлэг авна", "Gain, clip хар/цагааныг тохируулж матт-ыг харна", "Spill дарах ба альфа горимоор ирмэгийг засна", "Түлхүүрийг тооцож хүснэгтэд бичнэ", "Бөөмсийн ялгаралт, наслалт, хурд, эсэргүүцлийг тохируулж нийлүүлнэ", "Gain-ийн шүүрдэлтээр оновчтой утгыг олж дүгнэнэ"],
    params: [
      { k: "gain", n: "Дэвсгэрийн gain", min: 0.6, max: 1.6, step: 0.02, v: 1.0 },
      { k: "cb", n: "Clip хар", min: 0, max: 0.5, step: 0.01, v: 0 },
      { k: "cw", n: "Clip цагаан", min: 0.5, max: 1, step: 0.01, v: 1 },
      { k: "spill", n: "Spill дарах", opts: [["none", "Үгүй"], ["avg", "G ≤ (R+B)/2"], ["max", "G ≤ max(R,B)"]], v: "none" },
      { k: "edge", n: "Альфа горим", opts: [["naive", "Шулуун (straight)"], ["sub", "Премультиплай (дэвсгэр хасах)"]], v: "naive" },
      { k: "even", n: "Дэвсгэрийн гэрлийн жигд байдал", u: "%", min: 50, max: 100, step: 1, v: 75 },
      { k: "dist", n: "Жүжигчин – дэвсгэр зай", u: "м", min: 0.5, max: 4, step: 0.1, v: 1 },
      { k: "view", n: "Мониторын харагдац", opts: Object.entries(VN), v: "comp" },
      { k: "bg", n: "Шинэ дэвсгэр", opts: [["sky", "Тэнгэр"], ["city", "Шөнийн хот"], ["grey", "Саарал студи"]], v: "city" },
      { k: "rate", n: "Ялгаралт r", u: "ш/с", min: 50, max: 1500, step: 10, v: 400 },
      { k: "life", n: "Наслалт τ", u: "с", min: 0.3, max: 3, step: 0.1, v: 1.2 },
      { k: "spd", n: "Анхны хурд v₀", u: "м/с", min: 1, max: 6, step: 0.1, v: 3 },
      { k: "spread", n: "Тархалтын конус", u: "°", min: 5, max: 90, step: 1, v: 35 },
      { k: "drag", n: "Агаарын эсэргүүцэл k", u: "1/с", min: 0, max: 3, step: 0.1, v: 0.8 },
      { k: "blend", n: "Бөөмсийн давхарга", opts: [["add", "Add (plus)"], ["over", "Over"]], v: "add" },
    ],
    actions: [{ k: "key", n: "Түлхүүр тооцох", pri: true, icon: "check" }, { k: "sweep", n: "Gain шүүрдэх", icon: "chart" }, { k: "emit", n: "Бөөмс асаах", icon: "fire" }, { k: "take", n: "Шинэ бичлэг (take)", icon: "rec" }],
    chart: { x: "Gain", y: "Алдаа, %", type: "line", series: [{ n: "Матт MAE", c: "#7c3aed" }, { n: "Нүх + алдагдал", c: "#dc2626" }] },
    cols: ["Gain", "Clip хар", "Clip цагаан", "Spill", "Альфа", "Жигд, %", "MAE, %", "Нүх, %", "Алдагдал, %", "Ирмэг", "PSNR, дБ"],
    view: { pos: [0.4, 5.2, 11.6], target: [0.4, 2.0, -0.4] },
    reset() { emit = false; age.fill(9); pp.fill(-100); alive = 0; acc = 0; pg.attributes.position.needsUpdate = true; genPlate(); genBg(); run(); X.act("emit", { n: "Бөөмс асаах", icon: "fire", on: false }); X.result(null); },
    onParam(k) {
      if (k === "rate" || k === "life" || k === "spd" || k === "spread" || k === "drag") { X.step(4); return; }
      if (k === "even" || k === "dist") { genPlate(); X.step(0); } if (k === "bg") genBg();
      if (k === "gain" || k === "cb" || k === "cw") X.step(1); if (k === "spill" || k === "edge") X.step(2);
      run();
    },
    onAction(k) {
      if (!R) return;
      if (k === "key") { run(); keyRow(); }
      else if (k === "sweep") { const a = [], b = []; for (let g = 0.6; g <= 1.6001; g += 0.05) { const q = keyer(g, +P.cb, +P.cw); a.push([+g.toFixed(2), q.mae]); b.push([+g.toFixed(2), q.holes + q.leak]); }
        X.plotSet(0, a); X.plotSet(1, b); let bi = 0; a.forEach((q, i) => { if (q[1] < a[bi][1]) bi = i; }); run(); X.note(`Хамгийн бага MAE ${nf(a[bi][1], 2)} % — gain ≈ ${nf(a[bi][0], 2)}`); X.step(5); }
      else if (k === "emit") { emit = !emit; tE = 0; X.act("emit", { n: emit ? "Бөөмс унтраах" : "Бөөмс асаах", icon: emit ? "stop" : "fire", on: emit }); X.step(4); }
      else if (k === "take") { seed = newSeed(); pr = rng(seed + 77); genPlate(); run(); X.note("Шинэ бичлэг — дэвсгэрийн шуугиан, үсний ширхэг өөрчлөгдлөө"); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!emit && alive === 0) return;
      const sub = 2, h = dt / sub, kd = +P.drag; let n = 0;
      if (emit) { tE += dt; acc += +P.rate * dt; }
      for (let i = 0; i < NP; i++) {
        if (age[i] >= life[i]) { if (acc >= 1) { spawn(i); acc -= 1; } else { if (pp[i * 3 + 1] > -50) { pp[i * 3 + 1] = -100; } continue; } }
        for (let s = 0; s < sub; s++) { const dm = Math.exp(-kd * h); vel[i * 3] *= dm; vel[i * 3 + 1] = vel[i * 3 + 1] * dm - GS * h; vel[i * 3 + 2] *= dm; pp[i * 3] += vel[i * 3] * h; pp[i * 3 + 1] += vel[i * 3 + 1] * h; pp[i * 3 + 2] += vel[i * 3 + 2] * h; }
        if (pp[i * 3 + 1] < 0.02) { pp[i * 3 + 1] = 0.02; vel[i * 3 + 1] *= -0.3; vel[i * 3] *= 0.6; vel[i * 3 + 2] *= 0.6; }
        age[i] += dt; const k = clamp(1 - age[i] / life[i], 0, 1); pc[i * 3] = k; pc[i * 3 + 1] = k * (0.45 + 0.4 * k); pc[i * 3 + 2] = k * k * 0.25; n++;
      }
      acc = Math.min(acc, 5); alive = n; pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true;
      if (fr(dt)) drawMon();
    },
    read() {
      if (!R) return [];
      return [["Матт MAE", nf(R.mae, 2), "%"], ["Comp PSNR", nf(R.psnr, 1), "дБ"], ["Бөөмс (амьд)", alive], ["Тогтвортой N = r·τ", nf(+P.rate * +P.life, 0)], ["Ялгаруулсан хугацаа", nf(tE, 1), "с"], ["Онолын өндөр (k = 0)", nf((+P.spd) ** 2 / (2 * 9.81) * 100, 0), "см"]];
    },
    busy: () => false,
    snap: () => ({ sd: seed, em: emit }),
    load(s) {
      if (!s) return; const sd = (+s.sd >>> 0) || 1; if (sd !== seed) { seed = sd; pr = rng(seed + 77); genPlate(); run(); }
      const e = !!s.em; if (e !== emit) { emit = e; X.act("emit", { n: emit ? "Бөөмс унтраах" : "Бөөмс асаах", icon: emit ? "stop" : "fire", on: emit }); }
    },
    dispose() { disposeAll(mine); },
  };
};

/* ======================= av — дуу, дүрс: цаг хугацааны Найквист, хөшиг, битрейт, GOP, аудио дээж, уруулын синхрон ======================= */
M.av = (X) => {
  const P = X.p, NSP = 16, mine = [], fr = gate(10);
  const FPS = { "23.976": [24000, 1001], "24": [24, 1], "25": [25, 1], "29.97": [30000, 1001], "50": [50, 1], "59.94": [60000, 1001] };
  const RES = { "720": [1280, 720], "1080": [1920, 1080], "2160": [3840, 2160] }, CF = { "444": 3, "422": 2, "420": 1.5 }, ECO = { h264: 4, h265: 6, prores: 1 }, CON = { talk: 0.12, anim: 0.3, sport: 0.6 };
  const CDN = { h264: "H.264/AVC", h265: "H.265/HEVC", prores: "Apple ProRes 422" }, TGN = { web: "Веб (1080p H.264, AAC)", bcast: "HD эфир (1080p25, 4:2:2 10 бит)", master: "Мастер (ProRes 422)" };
  /* ---- мотортой дугуй, камер, телевиз ---- */
  const WX = -4.0, WY = 2.6;
  X.add(X.rbox(1.6, 0.2, 1.2, 0.05, "#1f2937", { r: 0.5 }), WX, 0, -0.4);
  X.add(X.cyl(0.1, 0.12, WY - 0.2, "#64748b", { m: 0.6 }), WX, 0.2, -0.75);
  const mot = X.cyl(0.32, 0.32, 0.7, "#334155", { m: 0.5 }); mot.rotation.x = Math.PI / 2; X.add(mot, WX, WY, -0.95); X.tag(mot, "Цахилгаан мотор — эргэлтийн хурд rpm");
  const wheel = new T.Group(); X.add(wheel, WX, WY, -0.45);
  const rim = new T.Mesh(new T.TorusGeometry(1.5, 0.07, 10, 60), own(X, "#e5e7eb", { m: 0.7, r: 0.3 })); wheel.add(rim);
  const hub = X.cyl(0.16, 0.16, 0.14, "#f59e0b", { m: 0.5 }); hub.rotation.x = Math.PI / 2; hub.position.z = -0.07; wheel.add(hub);
  const spM = own(X, "#f8fafc", { m: 0.6, r: 0.3, op: 1 }), spokes = imesh(X, new T.BoxGeometry(0.07, 1.42, 0.04), spM, NSP, wheel);
  const mark = X.box(0.13, 0.45, 0.06, "#dc2626"); mark.position.y = 1.0; wheel.add(mark); mark.position.z = 0.03;
  const blurM = own(X, "#cbd5e1", { op: 0 }), blur = new T.Mesh(new T.CircleGeometry(1.46, 48), blurM); blur.position.z = 0.02; wheel.add(blur);
  X.tag(wheel, "Хигээстэй дугуй — улаан тэмдэг бодит эргэлтийг харуулна");
  const tp = new T.Group(); X.add(tp, -1.4, 0, 2.0, -0.55); [[-0.25, 0], [0.25, 0], [0, -0.35]].forEach(([x, z]) => { const l = X.cyl(0.03, 0.03, 2.4, "#374151"); l.position.set(x, 0, z); l.rotation.z = -x * 0.25; tp.add(l); });
  const camB = X.rbox(0.8, 0.5, 0.5, 0.05, "#111827"); camB.position.y = 2.4; tp.add(camB); const cl = X.cyl(0.16, 0.16, 0.5, "#1f2937"); cl.rotation.x = -Math.PI / 2; cl.position.set(0, 2.65, -0.5); tp.add(cl);
  X.tag(tp, "Видео камер — fps, хөшигний өнцөг");
  const TVX = 1.3; X.add(X.rbox(3.6, 0.12, 1.0, 0.04, "#1f2937"), TVX, 0, -1.0); X.add(X.cyl(0.08, 0.08, 0.8, "#475569"), TVX, 0.12, -1.0);
  X.add(X.rbox(3.8, 2.4, 0.16, 0.06, "#0b0f19", { r: 0.4 }), TVX, 0.9, -1.0);
  const tvw = new T.Group(); X.add(tvw, TVX, 2.1, -0.9);
  tvw.add(new T.Mesh(new T.CircleGeometry(1.0, 48), own(X, "#111827", { r: 0.9 })));
  const tvs = imesh(X, new T.BoxGeometry(0.05, 0.95, 0.01), own(X, "#e2e8f0", { e: "#94a3b8", ei: 0.4 }), NSP, tvw);
  const tvm = X.box(0.09, 0.3, 0.012, "#ef4444"); tvm.position.set(0, 0.62, 0.01); tvw.add(tvm);
  X.tag(tvw, "Тоглуулалт — бичлэг дээрх (харагдах) эргэлт");
  const mon = monAt(X, 5.6, 0.3, 4.6, 3.1, -0.5), c = mon.ctx;
  let D = null, phR = 0, phA = 0, f0 = 0;
  function spokesSet(im, n, len) { for (let i = 0; i < NSP; i++) { if (i >= n) { hide(im, i); continue; } const a = i / n * TAU; _q.setFromAxisAngle(_v2.set(0, 0, 1), a); _m4.compose(_v.set(-Math.sin(a) * len / 2, Math.cos(a) * len / 2, 0), _q, _s.set(1, 1, 1)); im.setMatrixAt(i, _m4); } im.instanceMatrix.needsUpdate = true; }
  function build() {
    const [fn, fd] = FPS[P.fps] || FPS["25"], fps = fn / fd, n = clamp(+P.sp | 0, 3, NSP), rpm = clamp(+P.rpm, 0, 900), fr0 = rpm / 60, per = 360 / n, dphi = 360 * fr0 / fps, sh = +P.sh || 180;
    const app = ((((dphi + per / 2) % per) + per) % per) - per / 2, appRpm = app * fps / 360 * 60, fs = n * fr0, blurA = dphi * sh / 360;
    const [W, H] = RES[P.res] || RES["1080"], cf = CF[P.chr] || 1.5, dep = +P.dep || 8, codec = ECO[P.cod] ? P.cod : "h264", G = codec === "prores" ? 1 : clamp(+P.gop | 0, 1, 250), B = codec === "prores" ? 0 : clamp(+P.bfr | 0, 0, 3);
    const raw = W * H * fps * dep * cf / 1e6, br = +P.br, bpp = br * 1e6 / (W * H * fps), m = CON[P.cnt] ?? 0.3;
    const eg = 1 + 1.5 * (1 - 1 / G) * (1 - 0.6 * m) + 0.25 * B * (1 - 1 / G), be = bpp * ECO[codec] * eg / (1 + 1.5 * m), psnr = Math.min(50, 22 + 5 * Math.log2(1 + be / 0.04));
    const afs = +P.afs || 48000, abr = P.aco === "pcm" ? afs * 24 * 2 / 1000 : 256, spf = afs * fd / fn; let cad = 0; for (let k = 1; k <= 10; k++) if (Math.abs(spf * k - Math.round(spf * k)) < 1e-6) { cad = k; break; }
    const off = +P.off, lip = off <= 45 && off >= -125 ? 0 : off <= 90 && off >= -185 ? 1 : 2, tot = br + abr / 1000;
    D = { fps, fn, fd, n, rpm, fr0, per, dphi, app, appRpm, fs, nyq: fs < fps / 2, sh, blurA, W, H, cf, dep, codec, G, B, raw, br, bpp, m, psnr, afs, abr, spf, cad, off, lip, tot, size: tot * 60 / 8, ratio: raw / Math.max(1e-6, br), seek: G / fps };
    D.spec = specs(); spokesSet(spokes, n, 1.42); spokesSet(tvs, n, 0.95); drawMon();
  }
  function specs() {
    const d = D, t = P.tgt, L2 = [], ck = (ok, s) => L2.push([ok, s]);
    if (t === "web") { ck(d.codec !== "prores", "Кодек H.264/H.265"); ck(d.H >= 1080, "Нягтрал ≥ 1080p"); ck(d.br >= (d.fps > 31 ? 12 : 8), `Битрейт ≥ ${d.fps > 31 ? 12 : 8} Мбит/с`); ck(d.seek <= 2.0001, "Түлхүүр кадр ≤ 2 с (GOP)"); ck(P.chr === "420", "Хроматик 4:2:0"); ck(P.aco === "aac", "Аудио AAC"); }
    else if (t === "bcast") { ck(Math.abs(d.fps - 25) < 1e-6, "25 к/с (PAL бүс)"); ck(P.chr === "422" && d.dep === 10, "4:2:2, 10 бит"); ck(d.br >= 50, "Битрейт ≥ 50 Мбит/с"); ck(d.G <= 12, "GOP ≤ 12 (эсвэл intra)"); ck(P.aco === "pcm" && d.afs === 48000, "PCM 48 кГц"); }
    else { ck(d.codec === "prores", "ProRes 422"); ck(P.chr === "422" && d.dep === 10, "4:2:2, 10 бит"); ck(d.br >= 117 * d.fps / 25 * d.W * d.H / (1920 * 1080) * 0.95, "Битрейт ≈ ProRes 422-ын хэмжээ"); ck(P.aco === "pcm" && d.afs >= 48000, "PCM ≥ 48 кГц"); }
    ck(d.lip === 0, "Уруулын синхрон мэдрэгдэхгүй (ITU-R BT.1359)"); ck(!!d.cad && d.cad <= 5, "Аудио дээж/кадр ≤ 5 кадрын циклтэй");
    return L2;
  }
  function drawMon() {
    if (!D) return; const W = mon.W, H = mon.H, d = D; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, `Бичлэгийн кадрууд — ${P.fps} к/с, хөшиг ${d.sh}°`, 20, 24, { f: F(20, 800) });
    for (let k = 0; k < 8; k++) { const cx = 70 + k * 122, cy = 110, r = 50, base = (f0 + k) * d.dphi; c.fillStyle = "#111827"; c.fillRect(cx - 58, cy - 58, 116, 116); c.strokeStyle = "#475569"; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke();
      const steps = Math.max(1, Math.min(12, Math.ceil(Math.abs(d.blurA) / 4))); c.globalAlpha = Math.min(1, 1.6 / steps);
      for (let s = 0; s < steps; s++) { const a0 = (base + d.blurA * s / steps) * RAD; for (let i = 0; i < d.n; i++) { const a = a0 + i * d.per * RAD; seg(c, cx, cy, cx + Math.sin(a) * r, cy - Math.cos(a) * r, i === 0 ? "#ef4444" : "#e2e8f0", i === 0 ? 5 : 3); } }
      c.globalAlpha = 1; txt(c, `${f0 + k + 1}`, cx - 52, cy - 44, { f: F(16, 800), c: "#facc15" }); }
    txt(c, `Харагдах: ${nf(d.appRpm, 1)} эрг/мин${d.app < -1e-6 ? " (ухрах!)" : Math.abs(d.app) < 1e-6 ? " (зогссон мэт)" : ""} · хигээсний давтамж ${nf(d.fs, 1)} Гц ${d.nyq ? "<" : "≥"} fps/2 = ${nf(d.fps / 2, 2)}`, 20, 190, { f: F(18, 800), c: d.nyq ? "#4ade80" : "#fca5a5" });
    const gx = 20, gy = 226, n = Math.min(60, 2 * d.G + 1), bw = Math.min(16, (W - 40) / n); txt(c, `GOP ${d.G}${d.B ? `, B = ${d.B}` : ""} · ${CDN[d.codec]}`, gx, gy, { f: F(18, 800) });
    for (let i = 0; i < n; i++) { const k = i % d.G, tI = k === 0, tP = !tI && (k % (d.B + 1) === 0), sz = tI ? 1 : tP ? 0.32 * (0.5 + d.m) : 0.16 * (0.5 + d.m), h = 70 * sz; c.fillStyle = tI ? "#ef4444" : tP ? "#3b82f6" : "#22c55e"; c.fillRect(gx + i * bw, gy + 92 - h, bw - 2, h); }
    const L2 = [["Түүхий битрейт", `${nf(d.raw, 0)} Мбит/с`], ["Шахалтын харьцаа", `${nf(d.ratio, 0)} : 1`], ["Бит/пиксел", nf(d.bpp, 3)], ["Чанар (PSNR, загвар)", `${nf(d.psnr, 1)} дБ`], ["Аудио дээж/кадр", `${nf(d.spf, 1)}${d.cad > 1 ? ` (${d.cad} кадрын цикл)` : d.cad ? "" : " (цикл > 10)"}`], ["Нийт / 1 мин", `${nf(d.tot, 1)} Мбит/с · ${nf(d.size, 0)} МБ`]];
    L2.forEach(([k, v], i) => { txt(c, k, 20, gy + 124 + i * 32, { f: F(17, 600), c: "#94a3b8" }); txt(c, v, 470, gy + 124 + i * 32, { f: F(18, 800), a: "right" }); });
    txt(c, TGN[P.tgt] || "", 500, gy + 124, { f: F(17, 800), c: "#c4b5fd" }); d.spec.forEach(([ok, s], i) => txt(c, `${ok ? "✓" : "✗"} ${s}`, 500, gy + 156 + i * 30, { f: F(16, 700), c: ok ? "#86efac" : "#fca5a5", mw: W - 510 }));
    mon.refresh();
  }
  function rec() {
    const d = D, pass = d.spec.filter((q) => q[0]).length, sc = Math.round(70 * pass / d.spec.length + 30 * (d.psnr >= 40 ? 1 : d.psnr >= 34 ? 0.5 : 0));
    X.row([P.fps, d.rpm, d.n, +nf(d.appRpm, 1), d.nyq ? "тийм" : "үгүй", +nf(d.blurA, 1), CDN[d.codec], +nf(d.br, 1), d.G, +nf(d.psnr, 1), d.off, `${pass}/${d.spec.length}`, sc]);
    const tips = d.spec.filter((q) => !q[0]).map((q) => q[1]);
    X.result(`<b>Бичлэг ба экспорт: ${sc}/100</b> — ${TGN[P.tgt]}: ${pass}/${d.spec.length} шаардлага; PSNR ≈ ${nf(d.psnr, 1)} дБ, ${nf(d.tot, 1)} Мбит/с.` + `<br>Дугуй: бодит ${nf(d.rpm, 0)} эрг/мин → бичлэгт ${nf(d.appRpm, 1)} эрг/мин${d.nyq ? "" : " — хигээсний давтамж Найквистээс давсан (wagon-wheel)"}.` + (tips.length ? "<br>Хангаагүй: " + tips.join("; ") : ""));
    X.step(3); X.step(5);
  }

  return {
    title: "Дуу, дүрсний боловсруулалт: цаг хугацааны Найквист, хөшиг, битрейт, GOP ба уруулын синхрон",
    goal: "Эргэдэг хигээстэй дугуйг камераар бичиж кадрын хурдаар <b>цаг хугацааны түүвэрлэлтийн</b> (Найквист) алдааг — ухрах эргэлт (wagon-wheel) — тооцох; <b>хөшигний өнцгөөр</b> бүдэгрэлийг тохируулах; нягтрал, хроматик дискретчлэл, битийн гүнээс <b>түүхий битрейт</b>, кодек/GOP/B кадраар шахалт ба чанарыг үнэлэх; аудио дээж/кадр ба <b>уруулын синхроныг</b> (ITU-R BT.1359) шалгаж хүргэлтийн шаардлагыг хангах.",
    kit: ["Хигээстэй дугуй ба хурд тохируулагчтай мотор", "Видео камер (23.976–59.94 к/с, хөшигний өнцөг)", "Кодлогч: H.264, H.265, ProRes 422", "Аудио интерфейс 44.1/48/96 кГц", "Хүргэлтийн техникийн шаардлага (веб, эфир, мастер)"],
    theory: "<p><b>Цаг хугацааны Найквист:</b> n хигээстэй дугуй f<sub>r</sub> эрг/с эргэхэд дүрс n·f<sub>r</sub> Гц давтамжтай давтагдана. Кадр бүрд Δφ = 360·f<sub>r</sub>/fps; харагдах алхам φ<sub>a</sub> = ((Δφ + 180/n) mod 360/n) − 180/n. n·f<sub>r</sub> &lt; fps/2 бол зөв, эс бөгөөс дугуй удаан, зогссон эсвэл ухрах мэт харагдана.</p>" +
      "<p><b>Хөшиг:</b> экспозиц t = (θ/360)/fps; бүдэгрэлийн нум = Δφ·θ/360 — нум ≥ 360/n бол хигээс бүдгэрч aliasing нуугдана.</p>" +
      "<p><b>Түүхий битрейт:</b> R = W·H·fps·b·k (k: 4:4:4 = 3, 4:2:2 = 2, 4:2:0 = 1.5); 1080p25 8 бит 4:2:0 ≈ 622 Мбит/с. Бит/пиксел bpp = R<sub>шахсан</sub>/(W·H·fps). Inter кодек (H.264/H.265) P, B кадраар хөдөлгөөний нөхөлт хийж GOP урт байх тусам үр ашиг өснө; хөдөлгөөн их бол бууруулна. Энд чанарыг PSNR ≈ 22 + 5·log₂(1 + bpp<sub>эфф</sub>/0.04) сургалтын загвараар үнэлнэ.</p>" +
      "<p><b>Аудио:</b> дээж/кадр = f<sub>s</sub>/fps (48 кГц / 25 = 1920); 29.97 к/с-д 1601.6 тул 5 кадрын цикл (8008 дээж). <b>Уруулын синхрон</b> (ITU-R BT.1359-1): дуу +45 мс түрүүлэх / −125 мс хоцрох хүртэл мэдрэгдэхгүй, +90 / −185 мс хүртэл зөвшөөрөгдөнө.</p>",
    safety: "Эргэдэг дугуйг хамгаалалтын тортой ажиллуулж, хурдыг алгуур нэмнэ; LED гэрлийн анивчилт (PWM) ба өндөр хурдны хөшиг хослоход strobe үүсэх тул фотосенсор эпилепситэй хүмүүст анхааруулна; чихэвчний дууны түвшинг 85 дБА-аас доош байлга.",
    steps: ["Дугуйн хурд, хигээсний тоо, кадрын хурдыг тохируулж бичлэгийн кадруудыг харна", "Найквистийн шүүрдэлтээр харагдах эргэлтийн хөрөө хэлбэрийг байгуулна", "Хөшигний өнцгөөр бүдэгрэлийг тохируулна", "Нягтрал, хроматик, кодек, битрейт, GOP-ийг хүргэлтийн шаардлагад тааруулна", "Аудио дээж, кодек, уруулын синхроныг шалгана", "Бичлэгийг шинжилж дүгнэнэ"],
    params: [
      { k: "rpm", n: "Дугуйн хурд", u: "эрг/мин", min: 0, max: 900, step: 5, v: 240 },
      { k: "sp", n: "Хигээсний тоо", min: 3, max: 16, step: 1, v: 8 },
      { k: "fps", n: "Кадрын хурд", opts: Object.keys(FPS).map((k) => [k, k + " к/с"]), v: "25" },
      { k: "sh", n: "Хөшигний өнцөг", opts: [["45", "45°"], ["90", "90°"], ["180", "180°"], ["270", "270°"], ["360", "360°"]], v: "180" },
      { k: "res", n: "Нягтрал", opts: [["720", "1280×720"], ["1080", "1920×1080"], ["2160", "3840×2160"]], v: "1080" },
      { k: "chr", n: "Хроматик дискретчлэл", opts: [["444", "4:4:4"], ["422", "4:2:2"], ["420", "4:2:0"]], v: "420" },
      { k: "dep", n: "Битийн гүн", opts: [["8", "8 бит"], ["10", "10 бит"]], v: "8" },
      { k: "cod", n: "Кодек", opts: Object.entries(CDN), v: "h264" },
      { k: "br", n: "Видео битрейт", u: "Мбит/с", min: 0.5, max: 200, step: 0.5, v: 4 },
      { k: "gop", n: "GOP урт", u: "кадр", min: 1, max: 250, step: 1, v: 100 },
      { k: "bfr", n: "B кадрын тоо", min: 0, max: 3, step: 1, v: 2 },
      { k: "cnt", n: "Агуулгын хөдөлгөөн", opts: [["talk", "Ярилцлага (бага)"], ["anim", "Анимейшн (дунд)"], ["sport", "Спорт (их)"]], v: "anim" },
      { k: "afs", n: "Аудио дээжлэлт", opts: [["44100", "44.1 кГц"], ["48000", "48 кГц"], ["96000", "96 кГц"]], v: "48000" },
      { k: "aco", n: "Аудио кодек", opts: [["aac", "AAC 256 кбит/с"], ["pcm", "PCM 24 бит стерео"]], v: "aac" },
      { k: "off", n: "Дуу–дүрсний зөрүү (+ дуу түрүүлнэ)", u: "мс", min: -250, max: 250, step: 5, v: 60 },
      { k: "tgt", n: "Хүргэлтийн шаардлага", opts: Object.entries(TGN), v: "web" },
    ],
    actions: [{ k: "rec", n: "Бичлэгийг шинжлэх", pri: true, icon: "rec" }, { k: "sweep", n: "Найквистийн шүүрдэлт", icon: "chart" }, { k: "fstep", n: "Кадр алхах", icon: "plus" }],
    chart: { x: "Бодит хурд, эрг/мин", y: "Харагдах хурд, эрг/мин", type: "line", series: [{ n: "Бичлэгт харагдах", c: "#9333ea" }, { n: "Бодит", c: "#94a3b8" }] },
    cols: ["к/с", "эрг/мин", "Хигээс", "Харагдах эрг/мин", "Найквист", "Бүдэгрэл, °", "Кодек", "Мбит/с", "GOP", "PSNR, дБ", "Зөрүү, мс", "Шаардлага", "Оноо"],
    view: { pos: [0.4, 5.2, 11.8], target: [0.2, 2.0, -0.4] },
    reset() { f0 = 0; build(); X.result(null); },
    onParam(k) { build(); if (k === "rpm" || k === "sp" || k === "fps") X.step(0); if (k === "sh") X.step(2); if (["res", "chr", "dep", "cod", "br", "gop", "bfr", "cnt", "tgt"].includes(k)) X.step(3); if (k === "afs" || k === "aco" || k === "off") X.step(4); },
    onAction(k) {
      if (!D) return;
      if (k === "rec") rec();
      else if (k === "sweep") {
        const a = [], b = []; for (let r = 0; r <= 900; r += 3) { const dp = 360 * r / 60 / D.fps, ap = ((((dp + D.per / 2) % D.per) + D.per) % D.per) - D.per / 2; a.push([r, ap * D.fps / 360 * 60]); b.push([r, r]); }
        X.plotSet(0, a); X.plotSet(1, b); const ny = D.fps / 2 / D.n * 60; X.chartCfg({ yr: [-ny * 1.1, ny * 1.1], lines: [{ x: ny, n: "Найквист", c: "#dc2626" }] });
        X.note(`Найквистийн хязгаар: ${nf(ny, 1)} эрг/мин (${D.n} хигээс, ${P.fps} к/с) — үүнээс дээш харагдах хурд хөрөө хэлбэрээр давтагдана`); X.step(1);
      }
      else if (k === "fstep") { f0 = (f0 + 1) % 1000; drawMon(); X.step(0); }
    },
    tick(dt) {
      if (!D) return; dt = clamp(fin(dt), 0, 0.05);
      phR = (phR + D.fr0 * TAU * dt) % TAU; wheel.rotation.z = -phR; const vis = clamp(1 - (D.fs - 4) / 14, 0.12, 1); spM.opacity = vis; blurM.opacity = (1 - vis) * 0.55; mark.visible = vis > 0.3;
      phA = (phA + D.appRpm / 60 * TAU * dt) % TAU; tvw.rotation.z = -phA;
    },
    read() {
      if (!D) return [];
      return [["Хигээсний давтамж", nf(D.fs, 1), "Гц"], ["Найквист (fps/2)", nf(D.fps / 2, 2), "Гц"], ["Кадр бүрийн эргэлт", nf(D.dphi, 1), "°"], ["Харагдах хурд", nf(D.appRpm, 1), "эрг/мин"], ["Бит/пиксел", nf(D.bpp, 3)], ["PSNR (загвар)", nf(D.psnr, 1), "дБ"]];
    },
    busy: () => false,
    snap: () => ({ f0 }),
    load(s) { if (!s || !D) return; const v = nv(s.f0, 0, 999, 0) | 0; if (v !== f0) { f0 = v; drawMon(); } },
    dispose() { disposeAll(mine); },
  };
};

/* ======================= xr — VR/AR: стерео, VAC, IPD, PPD, motion-to-photon, ArUco маркер, хавтгай илрүүлэлт ======================= */
M.xr = (X) => {
  const P = X.p, HF = 64, NF = 30, NFP = 400, mine = [];
  const SURF = { wood: ["Модон ширээ (бүтэцтэй)", 300], white: ["Цагаан гөлгөр ширээ", 8], gloss: ["Гялгар лак", 25] }, CAM = { "480": 640, "720": 1280, "1080": 1920 };
  /* ---- VR: толгойн загвар, шлем, нүд, виртуал объект, фокусын хавтгай ---- */
  const HX = -5.2, HY = 3.0, SC = 6;
  X.add(X.cyl(0.5, 0.6, 0.2, "#1f2937"), HX, 0, 0); X.add(X.cyl(0.12, 0.14, HY - 0.7, "#475569"), HX, 0.2, 0);
  const head = new T.Group(); X.add(head, HX, HY, 0);
  head.add(X.sphere(0.55, "#d6d3d1", { r: 0.7 }));
  const hmd = X.rbox(0.5, 0.42, 0.95, 0.08, "#111827", { r: 0.4 }); hmd.position.set(0.48, -0.2, 0); head.add(hmd); X.tag(hmd, "VR шлем — нэг нүдэнд дэлгэц + линз (фокусын хавтгай)");
  const strap = new T.Mesh(new T.TorusGeometry(0.57, 0.05, 6, 40), own(X, "#374151")); strap.rotation.y = Math.PI / 2; strap.position.y = 0.02; head.add(strap);
  const eyes = imesh(X, new T.SphereGeometry(0.05, 10, 8), own(X, "#60a5fa", { e: "#1d4ed8", ei: 0.6 }), 2, head);
  const obj = X.sphere(0.22, "#22c55e", { r: 0.4 }); X.g.add(obj); X.tag(obj, "Виртуал объект (дэлхийд бэхлэгдсэн)");
  const objR = new T.Mesh(new T.SphereGeometry(0.22, 18, 12), own(X, "#f97316", { op: 0.55 })); X.g.add(objR); X.tag(objR, "Дүрслэгдсэн байрлал — хоцрогдлоор «хөвнө»");
  const fpm = new T.Mesh(new T.PlaneGeometry(1.6, 1.2), own(X, "#a78bfa", { op: 0.22, side: true })); fpm.rotation.y = Math.PI / 2; X.g.add(fpm); X.tag(fpm, "Линзний фокусын (аккомодацын) хавтгай");
  const vl = lsegs(X, 4, "#facc15", { op: 0.9 });
  const dx = (d) => 0.7 + 3.0 * Math.log10(1 + d) / Math.log10(11);
  /* ---- AR: ширээ, маркер, таблет, виртуал шоо, онцлог цэгүүд ---- */
  const AX = 1.8, AZ = 0.4;
  const [mcv, mc] = canvas(192, 192); { const r = rng(42); mc.fillStyle = "#fff"; mc.fillRect(0, 0, 192, 192); mc.fillStyle = "#000"; mc.fillRect(16, 16, 160, 160); mc.fillStyle = "#fff";
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (r() < 0.5) mc.fillRect(16 + 26.7 * (i + 1), 16 + 26.7 * (j + 1), 26.7, 26.7); }
  const mkr = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ map: ctex(mcv), roughness: 0.8 })); mkr.rotation.x = -Math.PI / 2; X.add(mkr, AX, 0.012, AZ); X.tag(mkr, "ArUco маркер (4×4 бит + хүрээ = 6 модуль)");
  const cube = X.box(0.45, 0.45, 0.45, "#a855f7", { r: 0.4 }); X.add(cube, AX, 0.012, AZ); X.tag(cube, "Маркер дээрх виртуал шоо — байрлалын хэлбэлзэл (jitter)");
  const tab = new T.Group(); X.g.add(tab); tab.add(X.rbox(1.3, 0.85, 0.07, 0.05, "#0f172a", { r: 0.4 })); const tcam = X.cyl(0.05, 0.05, 0.03, "#475569"); tcam.rotation.x = Math.PI / 2; tcam.position.set(0.45, 0.6, -0.05); tab.add(tcam);
  X.tag(tab, "Таблетын камер (HFOV 64°)");
  const tl = lsegs(X, 4, "#38bdf8", { op: 0.7 });
  const fpg = new T.BufferGeometry(), fpp = new Float32Array(NFP * 3); fpg.setAttribute("position", new T.BufferAttribute(fpp, 3)); fpg.setDrawRange(0, 0);
  const fpts = new T.Points(fpg, new T.PointsMaterial({ color: X.col("#facc15"), size: 0.07, toneMapped: false })); fpts.frustumCulled = false; X.g.add(fpts);
  const mon = monAt(X, 6.0, -0.3, 4.4, 3.1, -0.45), c = mon.ctx;
  let D = null, seed = 1, run = null, mcR = null;
  function compute() {
    const ipd = +P.ipd / 1000, ripd = +P.ripd / 1000, d = +P.d, fpl = +P.fpl, ppd = +P.px / +P.fov, hz = +P.hz || 90, verg = (x) => 2 * Math.atan(ipd / (2 * x)) * DEG;
    const vac = Math.abs(1 / d - 1 / fpl), dN = 1 / (1 / fpl + 0.5), dF = 1 / fpl - 0.5 > 0 ? 1 / (1 / fpl - 0.5) : Infinity, disp = (verg(d) - verg(fpl)) * ppd;
    const lat = [["Мэдрэгч", 2], ["Рендер", 1000 / hz], ["Скан", 500 / hz], ["Гэрэлтэлт", 2]], m2p = lat.reduce((a, q) => a + q[1], 0), eff = P.pred ? m2p * 0.15 + 2 : m2p, err = +P.om * eff / 1000;
    const camW = CAM[P.cam] || 1280, fpx = camW / 2 / Math.tan(HF / 2 * RAD), ms = +P.ms / 100, md = +P.md, ang = +P.ang, sFull = ms * fpx / md, sPx = sFull * Math.cos(ang * RAD), mod = sPx / 6;
    const pdet = ang > 75 ? 0 : 1 / (1 + Math.exp(-(mod - 2.5) / 0.45)), sD = md * md * 0.2 * Math.SQRT2 / (ms * fpx) * 1000;
    const dens = (SURF[P.surf] || SURF.wood)[1], area = (2 * md * Math.tan(HF / 2 * RAD)) * (2 * md * Math.tan(HF / 2 * RAD) * 0.75), nfe = Math.min(2000, dens * area), tPl = nfe >= 40 ? 0.3 + 40 / (nfe * 0.6) * 0.5 : Infinity;
    D = { ipd, ripd, d, fpl, ppd, verg: verg(d), vac, dN, dF, disp, scale: ipd / ripd, lat, m2p, eff, err, errPx: err * ppd, camW, fpx, ms, md, ang, sFull, sPx, mod, pdet, sD, nfe, tPl };
    place(); drawMon();
  }
  function place() {
    const d = D, ex = dx(d.d), fx = dx(d.fpl), e2 = d.ipd * SC / 2;
    put(eyes, 0, 0.42, 0.02, -e2, 1, 1, 1); put(eyes, 1, 0.42, 0.02, e2, 1, 1, 1); eyes.instanceMatrix.needsUpdate = true;
    obj.position.set(HX + ex, HY, 0); fpm.position.set(HX + fx, HY, 0); objR.position.copy(obj.position);
    vl.a.set([HX + 0.42, HY, -e2, HX + ex, HY, 0, HX + 0.42, HY, e2, HX + ex, HY, 0, HX + 0.42, HY - 0.02, -e2, HX + fx, HY - 0.02, 0, HX + 0.42, HY - 0.02, e2, HX + fx, HY - 0.02, 0]); vl.done(4);
    const md = clamp(d.md, 0.2, 4), dist = 0.9 + 2.0 * Math.log10(1 + md) / Math.log10(5), a = d.ang * RAD, tx = AX, ty = 0.05 + dist * Math.cos(a), tz = AZ + dist * Math.sin(a);
    tab.position.set(tx, ty, tz); tab.lookAt(AX, 0, AZ); tab.rotateY(Math.PI);
    const ms = clamp(d.ms, 0.02, 0.2) * 7; mkr.scale.set(ms, ms, 1); cube.scale.setScalar(ms / 0.9); cube.position.set(AX, 0.012, AZ);
    tl.a.set([tx, ty, tz, AX - ms / 2, 0.02, AZ - ms / 2, tx, ty, tz, AX + ms / 2, 0.02, AZ - ms / 2, tx, ty, tz, AX + ms / 2, 0.02, AZ + ms / 2, tx, ty, tz, AX - ms / 2, 0.02, AZ + ms / 2]); tl.done(4);
    const r = rng(7), n = Math.min(NFP, Math.round(d.nfe / 5)); for (let i = 0; i < n; i++) { fpp[i * 3] = AX + (r() - 0.5) * 3.4; fpp[i * 3 + 1] = 0.02; fpp[i * 3 + 2] = AZ + (r() - 0.5) * 2.2; }
    fpg.attributes.position.needsUpdate = true; fpg.setDrawRange(0, n);
  }
  function detect() {
    const d = D, r = rng(seed), sd = [], sa = []; let ok = 0;
    for (let k = 0; k < NF; k++) { if (r() < d.pdet) { ok++; const w = d.sFull + r.g() * 0.2 * Math.SQRT2, h = d.sPx + r.g() * 0.2 * Math.SQRT2; sd.push(d.ms * d.fpx / Math.max(1, w)); sa.push(Math.acos(clamp(h / Math.max(1, w), 0, 1)) * DEG); } }
    const sdv = (a) => { if (a.length < 2) return NaN; const m = a.reduce((p, q) => p + q, 0) / a.length; return Math.sqrt(a.reduce((p, q) => p + (q - m) ** 2, 0) / (a.length - 1)); };
    mcR = { ok: ok / NF, sD: sdv(sd) * 1000, sA: sdv(sa), sd, sa }; return mcR;
  }
  function drawMon() {
    const d = D; if (!d) return; const W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, "VR: стерео, VAC, хоцрогдол", 20, 26, { f: F(21, 800) }); txt(c, "AR: маркер ба хавтгай", 540, 26, { f: F(21, 800) });
    const ew = 220, eh = 130; ["Зүүн нүд", "Баруун нүд"].forEach((n, i) => { const x0 = 20 + i * (ew + 16), y0 = 50; c.fillStyle = "#1e293b"; c.fillRect(x0, y0, ew, eh); const sh = clamp((i ? -1 : 1) * d.disp / 2 * ew / (+P.px), -ew / 2, ew / 2);
      seg(c, x0 + ew / 2, y0, x0 + ew / 2, y0 + eh, "rgba(148,163,184,.4)", 1, [5, 5]); c.fillStyle = "#22c55e"; c.beginPath(); c.arc(x0 + ew / 2 + sh, y0 + eh / 2, 16, 0, TAU); c.fill(); txt(c, n, x0 + 6, y0 + eh + 16, { f: F(16, 700), c: "#94a3b8" }); });
    const bx = 20, by = 232, bw = 456; txt(c, "Аккомодац–вергенц (диоптр)", bx, by, { f: F(17, 700), c: "#cbd5e1" });
    const Dm = 4, X2 = (v) => bx + clamp(v, 0, Dm) / Dm * bw; c.fillStyle = "#1e293b"; c.fillRect(bx, by + 14, bw, 26); c.fillStyle = "rgba(34,197,94,.35)"; c.fillRect(X2(1 / d.fpl - 0.5), by + 14, X2(1 / d.fpl + 0.5) - X2(1 / d.fpl - 0.5), 26);
    seg(c, X2(1 / d.fpl), by + 10, X2(1 / d.fpl), by + 44, "#a78bfa", 3); seg(c, X2(1 / d.d), by + 10, X2(1 / d.d), by + 44, d.vac <= 0.5 ? "#22c55e" : "#ef4444", 4);
    for (let k = 0; k <= Dm; k++) txt(c, k + " D", X2(k), by + 56, { f: F(16, 600), a: "center", c: "#94a3b8" });
    const ly = by + 90; txt(c, `Motion-to-photon ${nf(d.m2p, 1)} мс${P.pred ? ` → таамагтай ${nf(d.eff, 1)}` : ""}`, bx, ly, { f: F(17, 700), c: d.m2p <= 20 ? "#86efac" : "#fca5a5" });
    let x = bx; const sc = bw / 40, cols = ["#38bdf8", "#a78bfa", "#f59e0b", "#f472b6"]; d.lat.forEach((q, i) => { c.fillStyle = cols[i]; c.fillRect(x, ly + 14, q[1] * sc, 22); x += q[1] * sc; }); seg(c, bx + 20 * sc, ly + 8, bx + 20 * sc, ly + 42, "#ef4444", 2, [4, 4]);
    const R1 = [["Вергенц", nf(d.verg, 2) + "°"], ["VAC", nf(d.vac, 2) + " D"], ["Параллакс", nf(d.disp, 1) + " px"], ["Масштаб (IPD)", "×" + nf(d.scale, 3)], ["PPD", nf(d.ppd, 1)], ["Хөвөлт", nf(d.err, 2) + "° = " + nf(d.errPx, 1) + " px"]];
    R1.forEach(([k, v], i) => { const yy = ly + 64 + i * 28; txt(c, k, bx, yy, { f: F(16, 600), c: "#94a3b8" }); txt(c, v, bx + bw, yy, { f: F(17, 800), a: "right" }); });
    const ax = 540, ay = 50, aw = 460, ah = 259; c.fillStyle = "#334155"; c.fillRect(ax, ay, aw, ah); const k2 = aw / d.camW, s1 = d.sFull * k2, s2 = d.sPx * k2;
    c.fillStyle = "#000"; c.fillRect(ax + aw / 2 - s1 / 2, ay + ah / 2 - s2 / 2, Math.max(1, s1), Math.max(1, s2)); c.strokeStyle = "#38bdf8"; c.lineWidth = 2; c.strokeRect(ax, ay, aw, ah);
    txt(c, `${d.camW} px, HFOV ${HF}°`, ax + 6, ay + 16, { f: F(16, 700), c: "#e2e8f0" });
    const R2 = [["Маркерын өргөн", nf(d.sPx, 1) + " px"], ["Модуль", nf(d.mod, 2) + " px (≥ 2.5)"], ["Илрүүлэх магадлал", nf(d.pdet * 100, 0) + " %"], ["σ гүн (онол)", nf(d.sD, 1) + " мм"], ["Онцлог цэг (харагдах)", nf(d.nfe, 0)], ["Хавтгай илрэх", Number.isFinite(d.tPl) ? nf(d.tPl, 2) + " с" : "илрэхгүй"]];
    if (mcR) R2.push(["Монте-Карло σ гүн / өнцөг", `${nf(mcR.sD, 1)} мм / ${nf(mcR.sA, 1)}°`]);
    R2.forEach(([k, v], i) => { const yy = ay + ah + 26 + i * 28; txt(c, k, ax, yy, { f: F(16, 600), c: "#94a3b8" }); txt(c, v, ax + aw, yy, { f: F(17, 800), a: "right" }); });
    mon.refresh();
  }
  function comfort() {
    const d = D, s1 = d.vac <= 0.5 ? 1 : d.vac <= 1 ? 0.5 : 0, s2 = Math.abs(d.scale - 1) <= 0.03 ? 1 : Math.abs(d.scale - 1) <= 0.08 ? 0.5 : 0, s3 = d.m2p <= 20 ? 1 : d.m2p <= 30 ? 0.5 : 0, s4 = d.errPx <= 2 ? 1 : d.errPx <= 6 ? 0.5 : 0;
    const sc = Math.round(30 * s1 + 20 * s2 + 25 * s3 + 25 * s4), tips = [];
    X.row(["VR тав тух", +nf(d.d, 2), +nf(d.verg, 2), +nf(d.vac, 2), +nf(d.disp, 1), +nf(d.scale, 3), +nf(d.m2p, 1), +nf(d.errPx, 1), "—", "—", "—", "—"]);
    if (s1 < 1) tips.push(`VAC ${nf(d.vac, 2)} D — объектыг ${nf(d.dN, 2)}–${Number.isFinite(d.dF) ? nf(d.dF, 2) : "∞"} м-т байрлуул (±0.5 D бүс)`);
    if (s2 < 1) tips.push(`рендер IPD ${P.ripd} мм ≠ хэрэглэгчийн ${P.ipd} мм — ертөнц ×${nf(d.scale, 3)} масштабтай мэдрэгдэнэ`);
    if (s3 < 1) tips.push(`motion-to-photon ${nf(d.m2p, 1)} мс > 20 мс — дэлгэцийн давтамжийг нэм`);
    if (s4 < 1) tips.push(`толгой ${P.om}°/с эргэхэд объект ${nf(d.errPx, 1)} px хөвнө — ${P.pred ? "давтамжийг нэм" : "толгойн байрлалын таамаглал (prediction) асаа"}`);
    X.result(`<b>VR тав тух: ${sc}/100</b> — вергенц ${nf(d.verg, 2)}°, VAC ${nf(d.vac, 2)} D, M2P ${nf(d.m2p, 1)} мс, хөвөлт ${nf(d.errPx, 1)} px.` + (tips.length ? "<br>• " + tips.join("<br>• ") : "<br>Стерео ба хоцрогдол тав тухтай бүсэд."));
    X.step(0); X.step(2);
  }

  return {
    title: "VR/AR мультимедиа: стерео вергенц, VAC, хоцрогдол ба маркер, хавтгай илрүүлэлт",
    goal: "VR шлемд объектын зайгаар <b>вергенц</b>, линзний фокусын хавтгайтай <b>вергенц–аккомодацын зөрчил</b> (диоптр), параллакс (px), рендерийн <b>IPD</b>-ийн зөрүүгээр масштабыг тооцох; дэлгэцийн давтамж ба таамаглалаар <b>motion-to-photon</b> хоцрогдол ба объектын хөвөлтийг үнэлэх; AR-д <b>ArUco маркерын</b> модуль px, илрүүлэх магадлал, Монте-Карло байрлалын хэлбэлзэл ба гадаргуугийн онцлог цэгээр <b>хавтгай илрүүлэлтийг</b> шинжлэх.",
    kit: ["VR шлем (нэг нүдэнд 1832 px, 90–120 Гц, Френелийн линз)", "Толгойн загвар (IPD 54–74 мм)", "Таблет/утасны камер (HFOV 64°, 480p–1080p)", "ArUco маркер 4×4 (6 модуль), гадаргуунууд"],
    theory: "<p><b>Вергенц:</b> γ = 2·atan(IPD/2d). Шлемийн линз дэлгэцийг тогтмол зайд (фокусын хавтгай d<sub>f</sub>) харуулна; нүд d-д нийлж, d<sub>f</sub>-д тохирно → <b>VAC</b> = |1/d − 1/d<sub>f</sub>| (D); ±0.5 D дотор тав тухтай (Shibata 2011, сургалтын утга). Параллакс px = (γ(d) − γ(d<sub>f</sub>))·PPD, PPD = px/FOV.</p>" +
      "<p><b>IPD:</b> рендерийн камерын зай хэрэглэгчийнхээс бага бол ертөнц IPD<sub>хэр</sub>/IPD<sub>рендер</sub> дахин том, хол мэдрэгдэнэ.</p>" +
      "<p><b>Motion-to-photon:</b> мэдрэгч + рендер (1/f) + скан (½·1/f) + гэрэлтэлт; толгой ω °/с эргэхэд объект Δθ = ω·t хөвнө (px = Δθ·PPD). Таамаглал (prediction, time warp) үлдэгдэл хоцрогдлыг ≈ 15 % болгоно (сургалтын утга); зорилт ≤ 20 мс.</p>" +
      "<p><b>ArUco:</b> 4×4 бит + хар хүрээ = 6 модуль; маркерын px = s·f<sub>px</sub>/d·cos α, f<sub>px</sub> = W/(2·tan(HFOV/2)). Модуль ≥ ≈ 2.5 px бол найдвартай илрэнэ. Гүний хэлбэлзэл σ<sub>d</sub> ≈ d²·σ<sub>c</sub>√2/(s·f<sub>px</sub>); урдаас (α ≈ 0) харахад өнцгийн тооцоо acos(h/w)-ийн ойролцоо уламжлал хязгааргүй тул өнцгийн хэлбэлзэл хамгийн их. Хавтгай илрүүлэлт гадаргуугийн бүтэц (онцлог цэгийн нягт)-ээс хамаарна.</p>",
    safety: "VR-д 20–30 минут тутамд завсарлага; хөдөлгөөний бүсийг (guardian) саадгүй тохируулж, кабелийг хөлд орооцолдохгүй байрлуул; дотор муухайрах (cybersickness), нүд ядрах шинж илэрвэл шлемийг тайлж амар; хүүхдэд үйлдвэрлэгчийн насны хязгаарыг мөрд.",
    steps: ["IPD ба объектын зайгаар вергенц, параллаксыг тооцно", "Фокусын хавтгайтай харьцуулж VAC-ийн тав тухтай бүсийг олно", "Дэлгэцийн давтамж, толгойн хурд, таамаглалаар хоцрогдол, хөвөлтийг шалгана", "Маркерын хэмжээ, зай, өнцгөөр модулийн px-ийг тооцож илрүүлэлт хийнэ", "Зайн шүүрдэлтээр илрүүлэх хязгаар ба гүний хэлбэлзлийг байгуулна", "Гадаргуугийн онцлог цэгээр хавтгай илрүүлэлтийг үнэлж дүгнэнэ"],
    params: [
      { k: "ipd", n: "Хэрэглэгчийн IPD", u: "мм", min: 54, max: 74, step: 0.5, v: 63 },
      { k: "ripd", n: "Рендерийн IPD", u: "мм", min: 54, max: 74, step: 0.5, v: 60 },
      { k: "d", n: "Объектын зай", u: "м", min: 0.2, max: 10, step: 0.05, v: 0.4 },
      { k: "fpl", n: "Фокусын хавтгай", u: "м", min: 0.8, max: 3, step: 0.1, v: 1.4 },
      { k: "fov", n: "Нэг нүдний хэвтээ FOV", u: "°", min: 70, max: 120, step: 1, v: 97 },
      { k: "px", n: "Нэг нүдний хэвтээ пиксел", min: 1080, max: 3840, step: 8, v: 1832 },
      { k: "hz", n: "Дэлгэцийн давтамж", opts: [["60", "60 Гц"], ["72", "72 Гц"], ["90", "90 Гц"], ["120", "120 Гц"]], v: "72" },
      { k: "om", n: "Толгойн эргэлтийн хурд", u: "°/с", min: 0, max: 300, step: 5, v: 150 },
      { k: "pred", n: "Байрлалын таамаглал (prediction)", bool: true, v: false },
      { k: "ms", n: "Маркерын хэмжээ", u: "см", min: 2, max: 20, step: 0.5, v: 5 },
      { k: "md", n: "Маркер хүртэлх зай", u: "м", min: 0.2, max: 4, step: 0.05, v: 1.5 },
      { k: "ang", n: "Харах өнцөг (нормалаас)", u: "°", min: 0, max: 80, step: 1, v: 30 },
      { k: "cam", n: "Камерын нягтрал", opts: [["480", "640×480"], ["720", "1280×720"], ["1080", "1920×1080"]], v: "720" },
      { k: "surf", n: "Гадаргуу", opts: Object.entries(SURF).map(([k, v]) => [k, v[0]]), v: "white" },
    ],
    actions: [{ k: "comfort", n: "VR тав тухын шалгалт", pri: true, icon: "check" }, { k: "head", n: "Толгой эргүүлэх", icon: "play" }, { k: "detect", n: "Маркер илрүүлэх (30 кадр)", icon: "search" }, { k: "sweep", n: "Зайн шүүрдэлт", icon: "chart" }],
    chart: { x: "Маркерын зай, м", y: "px · мм", type: "line", series: [{ n: "Модуль, px", c: "#0ea5e9" }, { n: "σ гүн, мм", c: "#f97316" }], lines: [{ y: 2.5, n: "Илрүүлэх босго 2.5 px", c: "#dc2626" }] },
    cols: ["Тест", "Зай, м", "Вергенц, °", "VAC, D", "Параллакс, px", "Масштаб", "M2P, мс", "Хөвөлт, px", "Модуль, px", "Илрүүлэлт, %", "σ гүн, мм", "σ өнцөг, °"],
    view: { pos: [0.2, 5.6, 12.2], target: [0, 1.8, 0] },
    reset() { run = null; mcR = null; seed = 1; head.rotation.y = 0; compute(); X.result(null); },
    onParam(k) { compute(); if (k === "ipd" || k === "ripd" || k === "d") X.step(0); if (k === "fpl") X.step(1); if (k === "hz" || k === "om" || k === "pred") X.step(2); if (k === "ms" || k === "md" || k === "ang" || k === "cam") X.step(3); if (k === "surf") X.step(5); },
    onAction(k) {
      if (!D) return;
      if (k === "comfort") comfort();
      else if (k === "head") { run = { m: "head", t: 0 }; X.step(2); }
      else if (k === "detect") { seed = newSeed(); const r = detect(); run = { m: "det", t: 0 };
        X.row(["AR маркер", +nf(D.md, 2), "—", "—", "—", "—", "—", "—", +nf(D.mod, 2), +nf(r.ok * 100, 0), Number.isFinite(r.sD) ? +nf(r.sD, 1) : "—", Number.isFinite(r.sA) ? +nf(r.sA, 2) : "—"]);
        X.result(`<b>Маркер:</b> ${nf(D.sPx, 1)} px өргөн, модуль ${nf(D.mod, 2)} px → ${nf(r.ok * 100, 0)} % кадрт илэрлээ; σ гүн ${nf(r.sD, 1)} мм, σ өнцөг ${nf(r.sA, 2)}°.` + (r.ok < 0.9 ? "<br>• Модуль 2.5 px-ээс бага — маркерыг томруул, ойртуул эсвэл камерын нягтралыг нэм" : "") + (D.ang < 10 ? "<br>• Урдаас харахад өнцгийн тооцоо тогтворгүй (acos-ийн мэдрэмж) — 20–45° өнцгөөс харах нь тогтвортой" : "") + (!Number.isFinite(D.tPl) ? "<br>• Гадаргуу онцлог цэг багатай — хавтгай илрэхгүй, бүтэцтэй дэвсгэр эсвэл маркер ашигла" : ""));
        drawMon(); X.step(3); X.step(5); }
      else if (k === "sweep") { const a = [], b = [];
        for (let md = 0.2; md <= 4.0001; md += 0.1) { const s = D.ms * D.fpx / md; a.push([+md.toFixed(2), s * Math.cos(D.ang * RAD) / 6]); b.push([+md.toFixed(2), md * md * 0.2 * Math.SQRT2 / (D.ms * D.fpx) * 1000]); }
        X.plotSet(0, a); X.plotSet(1, b); const lim = D.ms * D.fpx * Math.cos(D.ang * RAD) / 6 / 2.5; X.note(`Илрүүлэх хамгийн их зай ≈ ${nf(lim, 2)} м (${P.ms} см маркер, ${D.camW} px)`); X.step(4); }
    },
    tick(dt) {
      if (!run) return; dt = clamp(fin(dt), 0, 0.05); run.t += dt;
      if (run.m === "head") { const w = TAU * 0.5, A = +P.om / w, th = A * Math.sin(w * run.t), om = A * w * Math.cos(w * run.t); head.rotation.y = th * RAD * 0.6;
        const lagA = om * D.eff / 1000 * RAD * 6, p = obj.position, cx = HX, r0 = p.x - cx; objR.position.set(cx + r0 * Math.cos(lagA), HY, -r0 * Math.sin(lagA));
        if (run.t > 4) { run = null; head.rotation.y = 0; objR.position.copy(obj.position); } }
      else { const r = mcR, k = Math.min(NF - 1, Math.floor(run.t * 30)), sd = r && r.sd.length ? (r.sd[k % r.sd.length] - D.md) * 7 : 0, sa = r && r.sa.length ? (r.sa[k % r.sa.length] - D.ang) * RAD : 0;
        cube.visible = !r || r.sd.length > 0 && (k * 0.618) % 1 < Math.max(0.05, r.ok); cube.position.set(AX + sd * 0.3, 0.012, AZ); cube.rotation.x = sa * 0.5;
        if (run.t > 1.0) { run = null; cube.visible = true; cube.position.set(AX, 0.012, AZ); cube.rotation.x = 0; } }
    },
    read() {
      if (!D) return [];
      return [["Вергенц", nf(D.verg, 2), "°"], ["VAC", nf(D.vac, 2), "D"], ["M2P", nf(D.m2p, 1), "мс"], ["Хөвөлт", nf(D.errPx, 1), "px"], ["Маркерын модуль", nf(D.mod, 2), "px"], ["Илрүүлэх магадлал", nf(D.pdet * 100, 0), "%"]];
    },
    busy: () => !!run,
    snap: () => ({ sd: seed, r: run ? run.m : "", t: run ? +run.t.toFixed(2) : 0 }),
    load(s) {
      if (!s || !D) return; const sd = (+s.sd >>> 0) || 1; if (sd !== seed) { seed = sd; detect(); drawMon(); }
      const m = s.r === "head" || s.r === "det" ? s.r : ""; if (m) { if (!run || run.m !== m) run = { m, t: 0 }; run.t = nv(s.t, 0, 4, 0); } else if (run) { run = null; head.rotation.y = 0; objR.position.copy(obj.position); cube.visible = true; cube.position.set(AX, 0.012, AZ); cube.rotation.x = 0; }
    },
    dispose() { disposeAll(mine); },
  };
};

/* ======================= interact — анимацийн төлөвийн машин: триггер, exit time, crossfade, фазын синхрон, оролтын буфер ======================= */
M.interact = (X) => {
  const P = X.p, L1 = 1.2, L2 = 1.2, HI = 2.3, KM = 0.375, mine = [], fr = gate(10);
  const SN = { idle: "Зогсолт", walk: "Алхалт", run: "Гүйлт", jump: "Үсрэлт" }, IN = { walk: "Алхах", run: "Гүйх", jump: "Үсрэх", stop: "Зогсох" };
  // клипүүд: хөлийн мөр (stance — газарт шугаман, swing — агаарт) → 2 ястай IK → гуя, өвдөг (°); v — үндсэн хурд (дм/с)
  const CL = { idle: { f: 1 / 3, S: 0, lift: 0, hip: HI, st: 1, loop: true }, walk: { f: 0.95, S: 1.6, lift: 0.35, hip: 2.2, st: 0.5, loop: true }, run: { f: 1.4, S: 2.2, lift: 0.7, hip: 2.05, st: 0.35, loop: true }, jump: { f: 1 / 0.9, S: 0, lift: 0, hip: HI, st: 1, loop: false } };
  for (const k in CL) CL[k].v = CL[k].S ? CL[k].S * CL[k].f / CL[k].st : 0;
  const EDGE = { idle: ["walk", "run", "jump"], walk: ["run", "idle", "jump"], run: ["walk", "idle", "jump"], jump: [] };
  /* ---- тайз: гүйдэг зам (текстурын шилжилт), робот дүр ---- */
  const [gcv, gc] = canvas(256, 64); gc.fillStyle = "#1f2937"; gc.fillRect(0, 0, 256, 64); for (let i = 0; i < 4; i++) { gc.fillStyle = i % 2 ? "#334155" : "#475569"; gc.fillRect(i * 64, 0, 6, 64); }
  const gtex = ctex(gcv); gtex.wrapS = gtex.wrapT = T.RepeatWrapping; gtex.repeat.set(12 / 2.56, 1);
  const track = new T.Mesh(new T.PlaneGeometry(12, 2.2), new T.MeshStandardMaterial({ map: gtex, roughness: 0.8 })); track.rotation.x = -Math.PI / 2; X.add(track, -1.2, 0.015, 0.6); X.tag(track, "Гүйдэг зам — дүрийн үндсэн хурдаар шилжинэ (хөл гулсвал харагдана)");
  const bot = new T.Group(); X.add(bot, -1.4, 0.02, 0.6);
  const root = new T.Group(); bot.add(root);
  const mB = own(X, "#e2e8f0", { r: 0.45, m: 0.3 }), mD = own(X, "#334155", { r: 0.5, m: 0.4 }), mA = own(X, "#f59e0b", { r: 0.4 });
  const pelvis = new T.Mesh(new T.BoxGeometry(0.5, 0.3, 0.7), mD); root.add(pelvis);
  const torso = new T.Mesh(new T.BoxGeometry(0.7, 1.2, 0.8), mB); torso.position.y = 0.8; root.add(torso);
  const headM = new T.Mesh(new T.SphereGeometry(0.38, 20, 14), mB); headM.position.y = 1.75; root.add(headM);
  const visor = new T.Mesh(new T.BoxGeometry(0.1, 0.18, 0.5), own(X, "#0ea5e9", { e: "#0369a1", ei: 0.9 })); visor.position.set(0.34, 1.8, 0); root.add(visor);
  const legs = [-1, 1].map((s) => { const hip = new T.Group(); hip.position.set(0, -0.1, s * 0.22); root.add(hip); const th = new T.Mesh(new T.BoxGeometry(0.22, L1, 0.22), mD); th.position.y = -L1 / 2; hip.add(th);
    const knee = new T.Group(); knee.position.y = -L1; hip.add(knee); const sh = new T.Mesh(new T.BoxGeometry(0.2, L2, 0.2), mB); sh.position.y = -L2 / 2; knee.add(sh);
    const ft = new T.Mesh(new T.BoxGeometry(0.45, 0.1, 0.24), mA); ft.position.set(0.1, -L2 - 0.03, 0); knee.add(ft); return { hip, knee }; });
  const arms = [-1, 1].map((s) => { const sh = new T.Group(); sh.position.set(0, 1.25, s * 0.5); root.add(sh); const a = new T.Mesh(new T.BoxGeometry(0.16, 0.95, 0.16), mD); a.position.y = -0.47; sh.add(a); return sh; });
  X.tag(torso, "Робот дүр — төлөвийн машинаар удирдагдана");
  const mon = monAt(X, 5.4, 0.2, 4.8, 3.1, -0.5), c = mon.ctx;
  /* ---- загвар ---- */
  const legIK = (tx, ty) => { const d = clamp(Math.hypot(tx, ty), 0.2, L1 + L2 - 1e-4), a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), b = Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)); return [(Math.atan2(tx, -ty) + a) * DEG, (Math.PI - b) * DEG]; };
  function foot(cl, ph) { const C = CL[cl]; if (!C.S) return [0.05, -C.hip];
    if (ph < C.st) { const u = ph / C.st; return [C.S / 2 - C.S * u, -C.hip]; } const u = (ph - C.st) / (1 - C.st); return [-C.S / 2 + C.S * EASE.ioC(u), -C.hip + C.lift * Math.sin(Math.PI * u)]; }
  const _pose = new Float64Array(8);
  // поз: [гуя З, өвдөг З, гуя Б, өвдөг Б, гар З, гар Б, үндсэн өндөр, их бие]
  function clipPose(cl, ph, out) {
    if (cl === "jump") { const t = ph * 0.9, cr = t < 0.2 ? Math.sin(t / 0.2 * Math.PI / 2) * 0.45 : t < 0.32 ? 0.45 * (1 - (t - 0.2) / 0.12) : t < 0.7 ? 0 : t < 0.8 ? 0.4 * Math.sin((t - 0.7) / 0.1 * Math.PI / 2) : 0.4 * (1 - (t - 0.8) / 0.1);
      const air = t > 0.32 && t < 0.7 ? Math.sin((t - 0.32) / 0.38 * Math.PI) * 1.3 : 0, tuck = air > 0 ? 0.35 * Math.sin((t - 0.32) / 0.38 * Math.PI) : 0, [h, k] = legIK(0.12, -(HI - cr - tuck));
      out[0] = h; out[1] = k; out[2] = h; out[3] = k; out[4] = -60 * (air > 0 ? 1 : cr); out[5] = out[4]; out[6] = air - cr; out[7] = 12 * cr; return out; }
    const C = CL[cl], fl = foot(cl, ph), fr2 = foot(cl, (ph + 0.5) % 1), a = legIK(fl[0], fl[1]), b = legIK(fr2[0], fr2[1]), sw = Math.sin(TAU * ph);
    out[0] = a[0]; out[1] = a[1]; out[2] = b[0]; out[3] = b[1]; out[4] = (cl === "idle" ? 4 : cl === "walk" ? 22 : 45) * -sw; out[5] = -out[4];
    out[6] = cl === "idle" ? 0.02 * Math.sin(TAU * ph) : (cl === "walk" ? 0.05 : 0.14) * Math.cos(2 * TAU * ph) + (C.hip - HI); out[7] = cl === "run" ? 12 : cl === "walk" ? 4 : 0; return out;
  }
  const pa = new Float64Array(8), pb = new Float64Array(8), pf = new Float64Array(8);
  let S = null, seed = 1, live = true;
  function newSim() { return { t: 0, cur: "idle", ph: 0, from: null, fph: 0, fz: null, bt: 0, bd: 0, loco: "idle", q: [], pose: new Float64Array(8), prev: new Float64Array(8), v: 0, dist: 0, n: 0, log: [], pops: 0, slideS: 0, slideT: 0, lat: [], drop: 0, trace: [], footP: [0, 0], footY: [0, 0] }; }
  const fpsV = () => (+P.fps === 60 ? 60 : 30);
  function startTr(s, to, inp) {
    const bd = clamp(+P.bd, 0, 500) / 1000;
    if (s.from && s.bt < s.bd) { s.fz = Float64Array.from(s.pose); s.from = "frozen"; } else { s.from = s.cur; s.fph = s.ph; s.fz = null; }
    const sync = P.sync && CL[to].loop && CL[s.cur]?.loop && s.cur !== "idle" && to !== "idle";
    s.ph = sync ? s.ph : 0; s.cur = to; s.bt = 0; s.bd = bd; if (to !== "jump") s.loco = to;
    if (inp) { inp.start = s.t; inp.st = "эхэлсэн"; }
  }
  function canGo(s, to) { if (s.cur === to && !(s.from && s.bt < s.bd)) return "same"; if (s.cur === "jump") return "wait"; if (!EDGE[s.cur].includes(to)) return to === s.cur ? "same" : "wait"; if (s.from && s.bt < s.bd && !P.intr) return "wait"; return "ok"; }
  function step(s, h) {
    const C = CL[s.cur]; let wrapped = false;
    s.ph += h * C.f; if (s.ph >= 1) { if (C.loop) { s.ph -= 1; wrapped = true; } else s.ph = 1; }
    if (s.from && s.from !== "frozen") s.fph = (s.fph + h * CL[s.from].f) % 1;
    if (s.from) { s.bt += h; if (s.bt >= s.bd) { s.from = null; s.fz = null; } }
    // оролтын дараалал
    const B = clamp(+P.buf, 0, 400) / 1000;
    for (const inp of s.q) {
      if (inp.st !== "хүлээж") continue; const to = inp.k === "stop" ? "idle" : inp.k, g = canGo(s, to);
      if (g === "same") { inp.st = "өөрчлөлтгүй"; inp.start = s.t; inp.resp = s.t; continue; }
      if (g === "ok") { if (P.exit && CL[s.cur].loop && s.cur !== "idle" && !wrapped && !s.from) { if (!inp.sched) inp.sched = true; continue; } startTr(s, to, inp); break; }
      if (s.t - inp.t > B + 1e-9 && !inp.sched) { inp.st = "алгассан"; s.drop++; }
    }
    if (s.cur === "jump" && s.ph >= 1) startTr(s, s.loco === "jump" ? "idle" : s.loco, null);
    // поз = холилт
    clipPose(s.cur, s.ph, pa); let w = 1;
    if (s.from) { w = s.bd > 0 ? sstep(0, 1, s.bt / s.bd) : 1; const src = s.from === "frozen" ? s.fz : clipPose(s.from, s.fph, pb); for (let i = 0; i < 8; i++) pf[i] = lerp(src[i], pa[i], w); } else pf.set(pa);
    s.prev.set(s.pose); s.pose.set(pf); s.w = w;
    for (const inp of s.q) if (inp.st === "эхэлсэн" && inp.resp == null && (w >= 0.5 || !s.from)) { inp.resp = s.t; s.lat.push((inp.resp - inp.t) * 1000); }
    const vT = CL[s.cur].v, vF = s.from && s.from !== "frozen" ? CL[s.from].v : s.from === "frozen" ? s.v : vT; s.v = s.from ? lerp(vF, vT, w) : vT;
    if (s.n > 0) { const dp = Math.max(Math.abs(s.pose[0] - s.prev[0]), Math.abs(s.pose[2] - s.prev[2])); s.pops = Math.max(s.pops, dp); }
    // хөлийн гулсалт: газарт хүрсэн хөлийн дэлхийн хурд
    const hipY = HI + s.pose[6];
    for (let l = 0; l < 2; l++) { const hh = s.pose[l * 2] * RAD, kk = s.pose[l * 2 + 1] * RAD, fx = L1 * Math.sin(hh) + L2 * Math.sin(hh - kk), fy = hipY - L1 * Math.cos(hh) - L2 * Math.cos(hh - kk);
      if (s.n > 0 && fy < 0.08 && s.footY[l] < 0.08) { const vw = (fx - s.footP[l]) / h + s.v; s.slideS += Math.abs(vw) * h; s.slideT += h; } s.footP[l] = fx; s.footY[l] = fy; }
    s.dist += s.v * h; s.t += h; s.n++;
    if (s.n % 2 === 0) s.trace.push([+s.t.toFixed(3), +s.pose[0].toFixed(2), +(w * 40).toFixed(2)]); if (s.trace.length > 1200) s.trace.shift();
  }
  function input(s, k) { const inp = { k, t: s.t, st: "хүлээж", start: null, resp: null, i: ++s.inN || (s.inN = 1) }; s.q.push(inp); if (s.q.length > 40) s.q.shift(); return inp; }
  function apply(s) {
    root.position.y = HI + 0.16 + s.pose[6]; root.rotation.z = -s.pose[7] * RAD;
    legs.forEach((g, l) => { g.hip.rotation.z = s.pose[l * 2] * RAD; g.knee.rotation.z = -s.pose[l * 2 + 1] * RAD; });
    arms.forEach((a, l) => { a.rotation.z = s.pose[4 + l] * RAD; }); gtex.offset.x = (s.dist / 2.56) % 1;
  }
  function drawMon(s) {
    const W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H); txt(c, "Анимацийн төлөвийн машин (Animator)", 20, 26, { f: F(21, 800) });
    const NP = { idle: [150, 200], walk: [420, 110], run: [690, 200], jump: [420, 320] };
    for (const a in EDGE) for (const b of EDGE[a]) { const [x1, y1] = NP[a], [x2, y2] = NP[b], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L * 10, ny = dx / L * 10; seg(c, x1 + nx, y1 + ny, x2 + nx - dx / L * 70, y2 + ny - dy / L * 50, "rgba(148,163,184,.55)", 2);
      c.fillStyle = "rgba(148,163,184,.8)"; c.beginPath(); const ex = x2 + nx - dx / L * 70, ey = y2 + ny - dy / L * 50; c.arc(ex, ey, 5, 0, TAU); c.fill(); }
    seg(c, NP.jump[0] + 60, NP.jump[1], NP.run[0] - 40, NP.run[1] + 30, "rgba(250,204,21,.5)", 2, [6, 5]);
    for (const k in NP) { const [x, y] = NP[k], on = s.cur === k, fromOn = s.from === k; rr(c, x - 75, y - 30, 150, 60, 14); c.fillStyle = on ? "#7c3aed" : fromOn ? "#4c1d95" : "#1e293b"; c.fill(); c.strokeStyle = on ? "#c4b5fd" : "#475569"; c.lineWidth = 3; c.stroke();
      txt(c, SN[k], x, y - 4, { f: F(19, 800), a: "center" }); if (on) { c.fillStyle = "#facc15"; c.fillRect(x - 60, y + 16, 120 * clamp(s.ph, 0, 1), 6); } }
    if (s.from) { c.fillStyle = "#22c55e"; c.fillRect(20, 380, 300 * (s.w || 0), 14); c.strokeStyle = "#475569"; c.strokeRect(20, 380, 300, 14); txt(c, `Crossfade ${nf((s.w || 0) * 100, 0)} %`, 330, 387, { f: F(16, 700), c: "#86efac" }); }
    const pend = s.q.filter((q) => q.st === "хүлээж").map((q) => IN[q.k]); txt(c, `Хүлээгдэж буй: ${pend.length ? pend.join(", ") : "—"}`, 20, 420, { f: F(17, 700), c: "#fde68a" });
    const ev = s.q.slice(-5).reverse(); ev.forEach((q, i) => txt(c, `${IN[q.k]} @${nf(q.t, 2)} с → ${q.st}${q.resp != null ? `, ${nf((q.resp - q.t) * 1000, 0)} мс` : ""}`, 20, 456 + i * 28, { f: F(16, 600), c: q.st === "алгассан" ? "#fca5a5" : "#cbd5e1", mw: W - 40 }));
    mon.refresh();
  }
  function rowOf(q, s0) { X.row([q.i, IN[q.k], +nf(q.t, 2), s0 || "—", q.start != null ? +nf((q.start - q.t) * 1000, 0) : "—", q.resp != null ? +nf((q.resp - q.t) * 1000, 0) : "—", q.st]); }
  function script() {
    const r = rng(seed), s = newSim(), fps = fpsV(), h = 1 / fps, seq = []; let t = 0.6; const keys = ["walk", "run", "jump", "walk", "stop", "run", "jump", "jump", "walk", "stop"];
    for (const k of keys) { seq.push([t, k]); t += 0.35 + r() * 0.9; }
    const pre = new Map(); let qi = 0; const end = t + 1.5;
    while (s.t < end) { while (qi < seq.length && s.t >= seq[qi][0]) { const inp = input(s, seq[qi][1]); pre.set(inp, SN[s.cur]); qi++; } step(s, h); }
    X.clearRows(); for (const q of s.q) rowOf(q, pre.get(q));
    X.plotSet(0, s.trace.map((p) => [p[0], p[1]])); X.plotSet(1, s.trace.map((p) => [p[0], p[2]]));
    const lat = s.lat.length ? s.lat.reduce((a, b) => a + b, 0) / s.lat.length : NaN, slide = s.slideT ? s.slideS / s.slideT * KM * 100 : 0;
    const s1 = lat <= 100 ? 1 : lat <= 200 ? 0.5 : 0, s2 = s.drop === 0 ? 1 : s.drop === 1 ? 0.5 : 0, s3 = s.pops <= 6 * 30 / fps ? 1 : 0, s4 = slide <= 5 ? 1 : slide <= 15 ? 0.5 : 0, sc = Math.round(30 * s1 + 25 * s2 + 20 * s3 + 25 * s4), tips = [];
    if (s1 < 1) tips.push(`дундаж хариу ${nf(lat, 0)} мс > 100 мс (Нильсений «шууд» хязгаар) — ${P.exit ? "exit time-ийг унтраа (мөчлөгийн төгсгөлийг хүлээж байна)" : "crossfade-ийг богиносго"}`);
    if (s2 < 1) tips.push(`${s.drop} оролт алгассан — оролтын буфер (≈ 150–250 мс) эсвэл тасалдуулахыг (interrupt) асаа`);
    if (s3 < 1) tips.push(`позын үсрэлт ${nf(s.pops, 1)}°/кадр — crossfade 0 үед «pop» гарна; ≥ 100 мс холилт`);
    if (s4 < 1) tips.push(`хөлийн гулсалт ${nf(slide, 1)} см/с — алхалт ↔ гүйлтийн фазыг синхрон (sync) болго`);
    X.result(`<b>Хариу үйлдлийн тест: ${sc}/100</b> — ${s.q.length} оролт, дундаж хариу ${nf(lat, 0)} мс, алгассан ${s.drop}, позын үсрэлт ${nf(s.pops, 1)}°/кадр, гулсалт ${nf(slide, 1)} см/с.` + (tips.length ? "<br>• " + tips.join("<br>• ") : "<br>Дүр оролтод шууд, зөөлөн хариулж, хөл гулсахгүй."));
    X.step(4); X.step(5);
  }

  return {
    title: "Интерактив анимейшн: төлөвийн машин, триггер, crossfade ба хариу өгөх хоцрогдол",
    goal: "Дүрийн <b>анимацийн төлөвийн машин</b>-ыг (зогсолт, алхалт, гүйлт, үсрэлт) триггерээр удирдаж <b>exit time</b>, <b>тасалдуулах</b>, <b>crossfade</b>-ийн хугацаа, <b>фазын синхрон</b>, <b>оролтын буферийн</b> нөлөөг хэмжих: оролтоос хариу хүртэлх хоцрогдол, алгассан оролт, позын үсрэлт (pop), хөлийн гулсалт; seed-тэй скрипт тестээр тохиргоог үнэлэх.",
    kit: ["Тоглоомын хөдөлгүүрийн Animator (state machine, blend)", "Алхалт, гүйлт (root motion), үсрэлтийн клип", "Оролтын төхөөрөмж (товч, тоглоомын удирдлага)", "Гүйдэг зам — хөлийн гулсалт шалгах"],
    theory: "<p><b>Төлөвийн машин:</b> төлөв = клип; шилжилт = нөхцөл (триггер) + crossfade хугацаа t<sub>b</sub>. <b>Exit time</b> — клипийн мөчлөг дуусахыг хүлээнэ (хүлээлт ≤ 1/f); <b>interrupt</b> — холилтын дундуур шинэ шилжилт эхэлнэ (одоогийн позоос). Үсрэлт тасалдахгүй — дунд нь ирсэн оролтыг <b>буфер</b> (t<sub>buf</sub>) хадгалж, хугацаа дуусвал алгасна.</p>" +
      "<p><b>Хариу:</b> t<sub>хариу</sub> = хүлээлт + ½·t<sub>b</sub> (холилтын жин ½ хүрэх). Нильсений (1993) хязгаар: ≤ 0.1 с — шууд, ≤ 1 с — бодлын урсгал тасрахгүй. t<sub>b</sub> = 0 бол поз нэг кадрт үсэрнэ (pop).</p>" +
      "<p><b>Хөлийн гулсалт:</b> газарт буй хөлийн дэлхийн хурд v<sub>хөл</sub> = v<sub>үндэс</sub> + dx<sub>хөл</sub>/dt = 0 байх ёстой. Алхалт (S = 0.6 м, 0.95 Гц) ба гүйлтийн (0.83 м, 1.4 Гц, газарт 35 %) клипийг фаз синхронгүй холивол хөл гулсана; синхрон үед нормчилсон фазыг хадгална. Хөлийн байрлалыг 2 ястай IK-ээр (гуя, шилбэ 1.2 дм) тооцно.</p>",
    safety: "Интерактив контент удаан тоглоход нүд, бугуй ядарна — 45–60 минут тутамд завсарлага; хурдан анивчих эффект, огцом камерын хөдөлгөөнийг хязгаарлаж хүртээмжийн (photosensitivity, reduce motion) тохиргоо өг.",
    steps: ["Товчоор төлөв сольж хариу ба холилтыг ажиглана", "Crossfade-ийн хугацааг өөрчилж позын үсрэлтийг харьцуулна", "Exit time ба тасалдуулахын нөлөөг хоцрогдлоор хэмжинэ", "Оролтын буфер ба фазын синхроныг тохируулна", "Seed-тэй скрипт тест ажиллуулж хүснэгт, графикийг гаргана", "Тохиргоогоо дүгнэнэ"],
    params: [
      { k: "bd", n: "Crossfade хугацаа", u: "мс", min: 0, max: 500, step: 10, v: 0 },
      { k: "exit", n: "Exit time (мөчлөг дуусахыг хүлээх)", bool: true, v: true },
      { k: "intr", n: "Тасалдуулахыг зөвшөөрөх", bool: true, v: false },
      { k: "sync", n: "Фазын синхрон (алхалт ↔ гүйлт)", bool: true, v: false },
      { k: "buf", n: "Оролтын буфер", u: "мс", min: 0, max: 400, step: 10, v: 0 },
      { k: "fps", n: "Кадрын хурд", opts: [["30", "30 к/с"], ["60", "60 к/с"]], v: "30" },
    ],
    actions: [{ k: "script", n: "Скрипт тест (seed)", pri: true, icon: "check" }, { k: "walk", n: "Алхах", icon: "play" }, { k: "run", n: "Гүйх", icon: "zap" }, { k: "jump", n: "Үсрэх", icon: "plus" }, { k: "stop", n: "Зогсох", icon: "stop" }],
    chart: { x: "Хугацаа, с", y: "Гуяны өнцөг, ° · жин ×40", type: "line", series: [{ n: "Зүүн гуя", c: "#7c3aed" }, { n: "Холилтын жин ×40", c: "#16a34a" }] },
    cols: ["№", "Оролт", "Хугацаа, с", "Өмнөх төлөв", "Хүлээлт, мс", "Хариу (50 %), мс", "Үр дүн"],
    view: { pos: [1.2, 5.0, 13.0], target: [1.4, 2.2, 0] },
    reset() { S = newSim(); seed = 1; clipPose("idle", 0, S.pose); apply(S); drawMon(S); X.result(null); },
    onParam(k) { if (k === "bd") X.step(1); if (k === "exit" || k === "intr") X.step(2); if (k === "buf" || k === "sync") X.step(3); },
    onAction(k) {
      if (!S) return;
      if (k === "script") { seed = newSeed(); script(); S = newSim(); clipPose("idle", 0, S.pose); apply(S); drawMon(S); return; }
      const inp = input(S, k); inp.pre = SN[S.cur]; X.step(0); drawMon(S);
    },
    tick(dt) {
      if (!S) return; dt = clamp(fin(dt), 0, 0.05); const fps = fpsV(), h = 1 / fps; S.acc = (S.acc || 0) + dt;
      while (S.acc >= h) { S.acc -= h; step(S, h); }
      for (const q of S.q) if (!q.logged && (q.resp != null || q.st === "алгассан")) { q.logged = true; rowOf(q, q.pre); }
      apply(S); if (fr(dt)) { drawMon(S); if (S.cur !== "idle" || S.from) { const p = S.trace[S.trace.length - 1]; if (p) { X.plot(0, p[0], p[1]); X.plot(1, p[0], p[2]); } } }
    },
    read() {
      if (!S) return []; const lat = S.lat.length ? S.lat[S.lat.length - 1] : NaN;
      return [["Төлөв", SN[S.cur]], ["Фаз", nf(S.ph, 2)], ["Үндсэн хурд", nf(S.v * KM, 2), "м/с"], ["Сүүлийн хариу", Number.isFinite(lat) ? nf(lat, 0) : "—", "мс"], ["Алгассан оролт", S.drop], ["Гулсалт", nf(S.slideT ? S.slideS / S.slideT * KM * 100 : 0, 1), "см/с"]];
    },
    busy: () => !!S && (S.cur !== "idle" || !!S.from || S.q.some((q) => q.st === "хүлээж")),
    snap: () => (S ? { cur: S.cur, ph: +S.ph.toFixed(3), loco: S.loco, sd: seed } : null),
    load(s) {
      if (!s || !S) return; seed = (+s.sd >>> 0) || 1; const cur = Object.hasOwn(CL, s.cur) ? s.cur : "idle";
      if (cur !== S.cur) { S.from = null; S.fz = null; S.cur = cur; } S.ph = nv(s.ph, 0, 1, 0); S.loco = Object.hasOwn(CL, s.loco) ? s.loco : "idle"; clipPose(S.cur, S.ph, S.pose); apply(S);
    },
    dispose() { disposeAll(mine); },
  };
};

L.sim("anim", (X, mode, sub) => (M[mode] || M["2d"])(X, sub));
})();
