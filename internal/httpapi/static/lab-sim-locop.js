/* surgalt.mn — лабораторийн хөдөлгүүр «locop»: зүтгүүр, зүтгүүрийн аж ахуй — 2-р хөдөлгүүр (их сургуулийн «Зүтгүүрийн ашиглалт», «Галт тэрэгний
   зүтгэлтийн онол», «Зүтгүүрийн засвар» хөтөлбөр, депогийн дадлагын түвшин; 1520 мм цариг, ПТР — галт тэрэгний зүтгэлтийн тооцооны дүрмийн зарчим).
   Тоон өгөгдөл бүр — СУРГАЛТЫН УТГА (Монголын төмөр замын 2ТЭ116, ТЭМ2 зүтгүүр, ачаатай полувагон, 25 кВ-ын зүтгүүрийн жишээгээр).
   rheo   — усан реостатын туршилтын протокол: хавтан живүүлж ачаалах (усны хувийн эсэргүүцэл ρ(T, сода), гиперболын муж), хяналтын цэгийн
            чадлыг ISO 3046-1-ийн зарчмаар стандарт нөхцөлд шилжүүлэх; цилиндр тус бүрийн оношилгоо: максиметрээр p_z, цилиндр унтрааж ΔP ба
            p_c, тосны сорил, яндангийн T-ийн зөрүү → форсунк, насос, хавхлага, цагираг, шахалтын өнцөг, турбо цэнэглэгчийн гэмтлийг ялгах
   wheel  — дугуйн хосын хэмжилт: абсолют шаблоноор хярын зузаан/өндөр, qR-шаблоноор эгц байдал, бандажийн зузаан, диаметр, хавтгайрал,
            дотор нүүрний зай; хязгаартай тулгах, зорох профиль ба гүн сонгох (ΔD, бандажийн нөөц), тэрэгний диаметрийн зөрүү, үлдэх гүйлт,
            засварын (ТО-3, ТР-1, ТР-2) мөчлөгт уях
   trac   — барьцалдалтын коэффициент ψ(v) (ПТР), зам төмрийн нөхцөл, муруйд ψ буурах, элс; үндсэн эсэргүүцэл w₀′, w₀″, өгсүүр i, муруй 700/R,
            тооцоот өгсүүрт жингийн норм Q, хөдлөх ба өртөөний замын уртын шалгалт, тэнцвэрийн хурд — 3D галт тэрэг налуу дээр
   run    — нэг галт тэрэгний хөдөлгөөний тэгшитгэл dv/dt = ζ(f − w − b)-г машинист гараар (позиц, тоормосны шат, элс) туулах: хурдны хязгаар
            (галт тэрэгний сүүл хүртэл), тоормосны зам S_т = S_п + S_д (ПТР, φ_кр, ϑ_р, t_п), урьдчилан тоормослох цэг, өртөөнд онож зогсох, хуваарь
   energy — нэг аяллын эрчим хүчний баланс: A = ∫F·ds, эсэргүүцэл, өгсүүрийн потенциал, тоормос (колодк / реостат / сэргээх), сул зогсолт, туслах
            хэрэгцээ; кг/10⁴ т·км брутто, кВт·ц/10⁴ т·км; жолоодлогын стратеги (хурдны түвшин, гүйлтийн цэг, уруудаа гүйлт), дизель ↔ цахилгаан, ₮, CO₂
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (том тоног төхөөрөмжийг схемчилсэн масштабаар). Загвар бүр тогтмол дэд алхамтай
   (≤ 0.05 с), санамсаргүй тоо зөвхөн seed-тэй mulberry32. Кадр бүрд геометр, материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед, ≤ 10 Гц-ээр шинэчилнэ. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, GW = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.vc) m.vertexColors = true; return m;
};
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
function kill(o) { if (!o) return; o.parent?.remove(o); o.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) if (!mm.userData?.shared) { mm.map?.dispose?.(); mm.dispose?.(); } }); }
const at = (m, x = 0, y = 0, z = 0) => (m.position.set(x, y, z), m);
const cylX = (X, r, len, c, o = {}) => { const m = X.cyl(r, r, len, c, o); m.geometry.translate(0, -len / 2, 0); m.rotation.z = Math.PI / 2; return m; }; // x тэнхлэгийн дагуу, төв нь байрлал дээр
const cylZ = (X, r, len, c, o = {}) => { const m = X.cyl(r, r, len, c, o); m.geometry.translate(0, -len / 2, 0); m.rotation.x = Math.PI / 2; return m; };
function inst(X, geo, m, list, cols, parent) {
  const im = new T.InstancedMesh(geo, m, Math.max(1, list.length)), o = new T.Object3D();
  list.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(q[6] || 0, q[7] || 0, q[8] || 0); o.scale.set(q[3] ?? 1, q[4] ?? 1, q[5] ?? 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (cols) im.setColorAt(i, X.col(cols[i % cols.length])); });
  im.count = list.length; im.instanceMatrix.needsUpdate = true; (parent || X.g).add(im); return im;
}
/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px) => `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function box2(c, x, y, w, h, fill, stroke, lw = 2) { if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.strokeRect(x, y, w, h); } }
function line2(c, pts, col, lw = 2, dash) { c.strokeStyle = col; c.lineWidth = lw; if (dash) c.setLineDash(dash); c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); if (dash) c.setLineDash([]); }
// канвасан самбар (хавтгай): {mesh, cv, c, W, H, draw(fn)}
function board(X, w, h, px = 1024, o = {}) {
  const W = px, H = Math.round(px * h / w), [cv, c] = canvas(W, H), tex = ctex(cv);
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false, side: o.side ? T.DoubleSide : T.FrontSide }));
  return { mesh, cv, c, W, H, draw(fn) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = o.bg || "#0b1220"; c.fillRect(0, 0, W, H); fn(c, W, H); tex.needsUpdate = true; } };
}
// манометр (1 эсвэл 2 зүүтэй): {g, set(v, v2)}
function gauge(X, o = {}) {
  const r = o.r || 0.3, lo = o.min ?? 0, hi = o.max ?? 10, st = o.step || (hi - lo) / 5, g = new T.Group();
  const body = X.cyl(r, r, 0.12, o.body || "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const [cv, c] = canvas(256, 256); c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const ang = (v) => (-135 + 270 * (v - lo) / (hi - lo)) * D2R;
  if (o.red != null) { c.strokeStyle = "#ef4444"; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 108, ang(o.red) - Math.PI / 2, ang(hi) - Math.PI / 2); c.stroke(); }
  for (let v = lo; v <= hi + 1e-9; v += st / 5) { const a = ang(v), maj = Math.abs((v - lo) / st - Math.round((v - lo) / st)) < 1e-6, l = maj ? 20 : 10; c.strokeStyle = "#111827"; c.lineWidth = maj ? 3 : 1.4; c.beginPath(); c.moveTo(Math.sin(a) * 116, -Math.cos(a) * 116); c.lineTo(Math.sin(a) * (116 - l), -Math.cos(a) * (116 - l)); c.stroke(); }
  c.font = F(22, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = lo; v <= hi + 1e-9; v += st) { const a = ang(v); c.fillText(String(+v.toFixed(2)), Math.sin(a) * 80, -Math.cos(a) * 80); }
  c.font = F(19, 800); c.fillStyle = "#334155"; c.fillText(o.unit || "бар", 0, 46); if (o.title) { c.font = F(17, 700); c.fillText(o.title, 0, 72); }
  const face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.063; g.add(face);
  const mk = (cc, z) => { const ng = new T.BoxGeometry(0.02, r * 0.8, 0.006); ng.translate(0, r * 0.8 / 2 - r * 0.1, 0); const n = new T.Mesh(ng, X.mat(cc, { r: 0.4 })); n.position.z = z; g.add(n); return n; };
  const n1 = mk(o.c1 || "#dc2626", 0.072), n2 = o.two ? mk(o.c2 || "#111827", 0.078) : null;
  const cl = (v) => clamp(fin(v, lo), lo - 0.02 * (hi - lo), hi * 1.04);
  return { g, set(v, v2) { n1.rotation.z = -ang(cl(v)); if (n2 && v2 != null) n2.rotation.z = -ang(cl(v2)); } };
}
// бөөмсийн систем (ShaderMaterial, GLSL ES 1.0): нэг draw call
function ptsys(X, n, o = {}) {
  const geo = new T.BufferGeometry(), pos = new Float32Array(n * 3), pc = new Float32Array(n * 3), al = new Float32Array(n), sz = new Float32Array(n);
  geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("pcol", new T.BufferAttribute(pc, 3)); geo.setAttribute("alpha", new T.BufferAttribute(al, 1)); geo.setAttribute("psize", new T.BufferAttribute(sz, 1));
  const m = new T.ShaderMaterial({ uniforms: { uS: { value: o.scale || 700 } }, transparent: true, depthWrite: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending,
    vertexShader: "attribute vec3 pcol; attribute float alpha; attribute float psize; uniform float uS; varying vec3 vC; varying float vA; void main(){ vC = pcol; vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(psize * uS / max(0.2, -mv.z), 1.0, 96.0); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying vec3 vC; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; gl_FragColor = vec4(vC, vA * (1.0 - r)); }" });
  const p = new T.Points(geo, m); p.frustumCulled = false; p.renderOrder = 6; (o.parent || X.g).add(p);
  return { p, pos, pc, al, sz, n, upd() { for (const k of ["position", "pcol", "alpha", "psize"]) geo.attributes[k].needsUpdate = true; } };
}
// энгийн бодит тоон хэмжилт (seed-тэй шуугиан + нарийвчлал)
const rd = (v, step) => Math.round(v / step) * step;

/* ======================= галт тэрэгний зүтгэлтийн нийтлэг загвар (ПТР-ийн зарчим, сургалтын утга) ======================= */
// Зүтгүүр: P — масс (т), ax — тэнхлэг, F_кр/v_р — тооцоот зүтгэх хүч (кН) ба хурд (км/ц), F_тр — хөдлөх үеийн хүч (кН), v_max — бүтцийн хурд,
// Pd — дизелийн чадал (кВт), np — позиц, len — урт (м), K — тоормосны тооцоот шахалт (тс), gx — сул явалтын түлш (кг/ц), aux — туслах хэрэгцээ (кВт),
// ge — Виллансын налуу (кг/кВт·ц), etr — дамжуулгын ашигт үйл (дугуйн обод/дизель), Fdb/Pdb — цахилгаан тоормос (кН/кВт), sec — секц
const LOC = {
  te116: { n: "2ТЭ116 — 2 секц, 2×2250 кВт, Co-Co + Co-Co", sh: "2ТЭ116", kind: "d", P: 276, ax: 12, Fkr: 506, vr: 24.2, Ftr: 795, vmax: 100, Pd: 4500, np: 15, len: 36.3, K: 132, gx: 32, aux: 150, ge: 0.205, etr: 0.80, Fdb: 0, Pdb: 0, sec: 2, psi: "d" },
  tem2: { n: "ТЭМ2 — 883 кВт, Co-Co (маневр, тээвэрлэлт)", sh: "ТЭМ2", kind: "d", P: 120, ax: 6, Fkr: 206, vr: 11, Ftr: 353, vmax: 100, Pd: 883, np: 8, len: 17.0, K: 60, gx: 11, aux: 40, ge: 0.212, etr: 0.74, Fdb: 0, Pdb: 0, sec: 1, psi: "d" },
  el: { n: "2ЭС5К төрлийн цахилгаан, 25 кВ 50 Гц (харьцуулалт)", sh: "2ЭС5К", kind: "e", P: 192, ax: 8, Fkr: 460, vr: 50, Ftr: 650, vmax: 110, Pd: 6400, np: 33, len: 35.0, K: 104, gx: 0, aux: 120, ge: 0, etr: 0.86, Fdb: 420, Pdb: 6000, sec: 2, psi: "e" },
};
const LOC_D = ["te116", "tem2"];
// Вагон: q — бруттон масс (т), ax — тэнхлэг, len — тэвхний хоорондох урт (м), Kc/Ki — тэнхлэг тутмын тооцоот шахалт (тс) композит/ширэм колодкоор
const WAG = {
  gon: { n: "Полувагон ачаатай (4 тэнхлэг, 93 т брутто)", q: 93, ax: 4, len: 13.92, Kc: 7.0, Ki: 12.0, col: "#7c4a2d" },
  tank: { n: "Цистерн ачаатай (4 тэнхлэг, 86 т)", q: 86, ax: 4, len: 12.02, Kc: 7.0, Ki: 12.0, col: "#1f2937" },
  plat: { n: "Фитинг платформ, 2 контейнер (4 тэнхлэг, 68 т)", q: 68, ax: 4, len: 19.62, Kc: 6.0, Ki: 10.0, col: "#2563eb" },
  empty: { n: "Хоосон полувагон (4 тэнхлэг, 23 т)", q: 23, ax: 4, len: 13.92, Kc: 3.5, Ki: 6.0, col: "#8b5a3c" },
};
// үндсэн хувийн эсэргүүцэл, Н/кН (ПТР: үеэр холбосон «зв» ба гагнасан «бесс» зам)
const wLoco = (v, cwr) => cwr ? 1.9 + 0.008 * v + 0.00025 * v * v : 1.9 + 0.01 * v + 0.0003 * v * v;
const wIdle = (v, cwr) => cwr ? 2.4 + 0.009 * v + 0.00035 * v * v : 2.4 + 0.011 * v + 0.00035 * v * v;
function wCar(v, Wg, cwr) { const q0 = Wg.q / Wg.ax; if (q0 <= 6) return cwr ? 1.0 + 0.042 * v + 0.00016 * v * v : 1.0 + 0.044 * v + 0.00024 * v * v; return 0.7 + (cwr ? 3 + 0.09 * v + 0.002 * v * v : 3 + 0.1 * v + 0.0025 * v * v) / q0; }
const wStart = (q0) => 28 / (q0 + 7); // хөдлөх үеийн эсэргүүцэл (булт холхивч)
const wCurve = (R) => R > 0 ? 700 / R : 0;
const psiOf = (Lc, v) => Lc.psi === "e" ? 0.28 + 4 / (50 + 6 * v) - 0.0006 * v : 0.118 + 5 / (27.5 + v); // ψ_к (ПТР)
const psiCurve = (R) => R > 0 && R < 500 ? (250 + 1.55 * R) / (500 + 1.1 * R) : 1;
const phiK = (v, pad) => pad === "ci" ? 0.27 * (v + 100) / (5 * v + 100) : 0.36 * (v + 150) / (2 * v + 150); // колодкийн үрэлтийн тооцоот коэффициент
const RAIL = { dry: ["Хуурай, цэвэр", 1.0], wet: ["Нойтон (бороо, шүүдэр)", 0.8], frost: ["Хяруу, мөстөлт", 0.7], oil: ["Тос, навч, бохирдол", 0.55] };
// бүрэн позицийн зүтгэх шинж (кН): гүйдлийн хязгаар · тогтмол чадлын гипербол (обод дээр), өндөр хурдад ашигт үйл буурна
function Ffull(Lc, v) {
  const vv = Math.max(v, 0.5), Pk = Lc.Fkr * Lc.vr / 3.6;
  const Fh = Pk * 3.6 / vv * (1 - (Lc.kind === "d" ? 0.0018 : 0.001) * Math.max(0, v - Lc.vr));
  const Fi = Lc.Ftr * (1 - (Lc.kind === "d" ? 0.006 : 0.002) * v);
  return Math.max(0, Math.min(Fh, Fi));
}
// позиц k (0…np): дизелийн эргэлт n ∝ шугаман, чадал ∝ n^2.3 (сургалтын); цахилгаанд u = k/np
function Fnotch(Lc, v, k) {
  if (k <= 0) return 0; const u = clamp(k / Lc.np, 0, 1);
  const pf = Lc.kind === "d" ? Math.pow(0.35 + 0.65 * u, 2.3) : u, uf = 0.3 + 0.7 * u;
  const vv = Math.max(v, 0.5), Pk = Lc.Fkr * Lc.vr / 3.6 * pf;
  const Fh = Pk * 3.6 / vv * (1 - (Lc.kind === "d" ? 0.0018 : 0.001) * Math.max(0, v - Lc.vr)), Fi = Lc.Ftr * uf * (1 - (Lc.kind === "d" ? 0.006 : 0.002) * v);
  return Math.max(0, Math.min(Fh, Fi));
}
const kgf = (kN) => kN * 1000 / GW; // кН → кгс (Н/кН·т = кгс/т)
// галт тэрэгний тохиргоо → нийлбэр эсэргүүцэл, тоормос
function trainCfg(o) {
  const Lc = LOC[o.loco] || LOC.te116, Wg = WAG[o.wag] || WAG.gon, nW = Math.max(0, Math.round(o.nW || 0));
  const Q = nW * Wg.q, ax = Lc.ax + nW * Wg.ax, Ltr = Lc.len + nW * Wg.len, pad = o.pad === "ci" ? "ci" : "co";
  const Kw = nW * Wg.ax * (pad === "ci" ? Wg.Ki : Wg.Kc), th = (Kw + Lc.K * (pad === "ci" ? 1.6 : 1)) / Math.max(1, Lc.P + Q); // ϑ_р
  return { Lc, Wg, nW, Q, ax, Ltr, pad, th, cwr: !!o.cwr, m: Lc.P + Q };
}
const wTrain = (C, v, motoring) => (C.Lc.P * (motoring ? wLoco(v, C.cwr) : wIdle(v, C.cwr)) + C.Q * wCar(v, C.Wg, C.cwr)) / C.m; // w₀ (Н/кН), галт тэрэгний дундаж
const forceKN = (C, w) => w * C.m * GW / 1000; // хувийн (Н/кН) → кН
// бэлтгэлийн хугацаа t_п (ПТР): ачааны ≤ 200 тэнхлэг 7 − 10·i/b_т, 200–300: 10 − 15·i/b_т, > 300: 12 − 18·i/b_т
function tPrep(C, ic, bt) { const r = ic / Math.max(bt, 1); return Math.max(2, C.ax <= 200 ? 7 - 10 * r : C.ax <= 300 ? 10 - 15 * r : 12 - 18 * r); }
// тоормосны зам (ПТР): S_т = S_п + S_д; S_д = Σ 4.17(v_н² − v_к²)/(1000·φ_кр·ϑ_р·β + w_ox + i_c), 10 км/ц-ийн завсраар
function brakePath(C, v0, ic, beta = 1) {
  const bt0 = 1000 * phiK(v0, C.pad) * C.th * beta, tp = tPrep(C, ic, bt0), Sp = v0 * tp / 3.6;
  let Sd = 0; for (let vh = v0; vh > 0; vh -= 10) { const vk = Math.max(0, vh - 10), vm = (vh + vk) / 2, den = 1000 * phiK(vm, C.pad) * C.th * beta + wTrain(C, vm, false) + ic; Sd += den > 0.3 ? 4.17 * (vh * vh - vk * vk) / den : 1e5; }
  return { tp, Sp, Sd, St: Sp + Sd, bt0 };
}

const M = {};

/* ======================= rheo — усан реостатын туршилт, цилиндр тус бүрийн оношилгоо ======================= */
// z — цилиндр, nn/n0 — нэрлэсэн/сул эргэлт, Pg — зүтгэх генераторын паспортын чадал (бүрэн позиц, кВт), eta — генераторын ашигт үйл, Paux — туслах
// хэрэгцээ, Umax/Imax — генераторын хязгаар, Ic — хяналтын цэгийн гүйдэл (сорилын карт), eps — шахалтын зэрэг, pk — цэнэглэлтийн илүүдэл даралт (бар),
// Tex — бүрэн позицийн яндангийн T, lp — p_z/p_c (бүрэн ачаалал), pzMax — зөвшөөрөх p_z
const RH = {
  te116: { n: "2ТЭ116 секц — 1А-5Д49 (16ЧН26/26, V16), ГС-501А, 2250 кВт", sh: "2ТЭ116 (5Д49)", z: 16, vee: true, nn: 1000, n0: 350, np: 15, Pd: 2250, Pg: 2000, eta: 0.952, Paux: 120, Umax: 700, Imax: 6600, Ic: 4400, eps: 12.7, pk: 1.65, Tex: 470, lp: 1.42, pzMax: 125 },
  tem2: { n: "ТЭМ2 — ПД1М (6ЧН31.8/33, мөрийн 6), МПТ-84/39, 883 кВт", sh: "ТЭМ2 (ПД1М)", z: 6, vee: false, nn: 740, n0: 300, np: 8, Pd: 883, Pg: 760, eta: 0.93, Paux: 55, Umax: 780, Imax: 2800, Ic: 1700, eps: 12.5, pk: 0.62, Tex: 420, lp: 1.6, pzMax: 80 },
};
const RH_F = [["ok", "Хэвийн"], ["inj", "Форсунк: шүршилт муу / дусална"], ["pumpL", "Түлшний насос: өгөлт бага"], ["pumpH", "Түлшний насос: өгөлт их (рейк)"],
  ["valve", "Яндангийн хавхлага битүү биш (түлэгдсэн)"], ["ring", "Поршений цагираг элэгдсэн / гацсан"], ["early", "Түлш шахах өнцөг эрт"], ["late", "Түлш шахах өнцөг хожуу"]];
const RH_FN = Object.fromEntries(RH_F);
const RH_TOL = { pz: 6, T: 40, pc: 0.92, dP: 0.25, I: 0.03, P: 0.03 }; // сургалтын хүлцэл
const TANK = { A: 3.0, lvl: 1.2, d: 0.12, w: 1.2, n: 4, hp: 0.9, Rc: 0.004 }; // талбай м², хэт урсгалын түвшин, хавтан хоорондын зай, өргөн, завсрын тоо, хавтангийн өндөр, кабелийн R
function rhUnit(seed, D) {
  const r = rng(seed), cyl = [];
  for (let j = 0; j < D.z; j++) cyl.push({ f: "ok", s: 0, nq: 1 + clamp(0.012 * r.g(), -0.03, 0.03), nc: 1 + clamp(0.008 * r.g(), -0.02, 0.02), nt: clamp(7 * r.g(), -15, 15) });
  const nb = D.z > 8 ? 2 + (r() < 0.5 ? 1 : 0) : 1 + (r() < 0.5 ? 1 : 0), types = RH_F.slice(1).map((q) => q[0]), used = new Set();
  while (used.size < nb) used.add(Math.floor(r() * D.z));
  for (const j of used) { cyl[j].f = types[Math.floor(r() * types.length)]; cyl[j].s = 0.65 + 0.35 * r(); }
  return { cyl, tb: r() < 0.3 ? 0.7 + 0.1 * r() : 1 };
}
const rhN = (D, k) => D.n0 + (D.nn - D.n0) * k / D.np;
const rhPk = (D, k) => k <= 0 ? 0 : D.Pg * Math.pow(rhN(D, k) / D.nn, 2.3);
function rhEnv(P) {
  const alt = num(P.alt, 0, 3000, 1350), Ta = num(P.Ta, -40, 45, 10), p0 = 1.013 * Math.pow(1 - 2.2558e-5 * alt, 5.2559);
  return { alt, Ta, p0, alpha: Math.pow(p0 / 1.0, 0.7) * Math.pow(298 / (Ta + 273.15), 1.2), Tb: 100 - 0.0034 * alt };
}
// нэг цилиндрийн загвар: шахалт (политроп n₁ = 1.36), түлшний тун, шүршилт, шахах өнцөг, алдагдал → p_c, p_z, T_я, хувь нэмэр w
function rhCyl(D, U, j, k, rack, E, oil) {
  const c = U.cyl[j], s = c.s, f = c.f, kf = k <= 0 ? 0 : rhPk(D, k) / D.Pg;
  const pkk = D.pk * Math.pow(kf, 1.1) * U.tb, pin = E.p0 + pkk;
  const lv = f === "valve" ? 0.12 + 0.16 * s : 0, lr = f === "ring" ? (0.08 + 0.12 * s) * (oil ? 0.25 : 1) : 0, leak = lv + lr;
  const pc = pin * Math.pow(D.eps, 1.36) * 0.95 * (1 - leak) * c.nc;
  const q = (f === "pumpL" ? 1 - 0.3 * s : f === "pumpH" ? 1 + 0.16 * s : 1) * c.nq, a = f === "inj" ? 1 - 0.45 * s : 1, dth = f === "early" ? -(3 + 3 * s) : f === "late" ? 3 + 3 * s : 0;
  const phi = k <= 0 ? 0.12 : clamp((0.22 + 0.78 * kf) * rack, 0, 1.2);
  const pz = pc * (1 + (D.lp - 1) * phi * Math.pow(q, 0.7) * Math.pow(a, 0.8)) * (1 - 0.025 * dth);
  const Tx = E.Ta + (D.Tex - 20) * Math.pow(0.25 + 0.75 * phi, 0.9) * q * (1 + 0.55 * (1 - a)) * (1 + 0.022 * dth) * (1 + 1.1 * lv + 0.3 * lr) * Math.pow(U.tb, -0.6) + c.nt;
  const w = q * Math.pow(a, 0.35) * (1 - 0.6 * leak) * (1 - 0.014 * Math.max(0, dth) - 0.006 * Math.max(0, -dth));
  return { pc, pz, T: Tx, w, pin, leak, q, a, dth };
}
// ачааллын регулятор: сул цилиндрийг бусдын тунгаар нөхнө (рейкийн хязгаар ба λ-хязгаар: өндөр, турбо) → боломжит P_г
function rhPower(D, U, k, E, cut, rackFix) {
  if (k <= 0) return { P: 0, rack: 1, C: 1 };
  let C = 0, Cc = 0; for (let j = 0; j < D.z; j++) { const w = rhCyl(D, U, j, k, 1, E).w; C += w; if (j !== cut) Cc += w; }
  C /= D.z; Cc /= D.z;
  const lim = Math.min(1.08, 1.06 * E.alpha * Math.pow(U.tb, 1.2)), rack = rackFix ?? Math.min(1 / Math.max(C, 0.3), lim);
  return { P: rhPk(D, k) * rack * (cut >= 0 ? Cc : C) * (cut >= 0 ? 0.985 : 1), rack, C, lim };
}
// генераторын сонгомол шинж ба реостатын R: U-хязгаар · U·I = P · I-хязгаар
function rhOp(D, Pkw, R, Ul) {
  if (Pkw <= 0 || !(R > 0) || R > 50) return { U: 0, I: 0, P: 0, zone: R > 50 ? "хэлхээ нээлттэй" : "—" };
  let I = Math.sqrt(Pkw * 1000 / R), U = I * R, zone = "гипербол";
  if (U > Ul) { U = Ul; I = U / R; zone = "U-хязгаар"; } else if (I > D.Imax) { I = D.Imax; U = I * R; zone = "I-хязгаар"; }
  return { U, I, P: U * I / 1000, zone };
}
const vRel = (eps, ph) => { const lr = 0.25, a = ph * D2R; return 1 + (eps - 1) / 2 * (1 - Math.cos(a) + (1 - Math.sqrt(1 - lr * lr * Math.sin(a) ** 2)) / lr); };

M.rheo = (X) => {
  const P = X.p, low = isLow();
  let D = RH.te116, seed = newSeed(), U = rhUnit(seed, D), S = null, meas = [], diag = [], cards = [], dataK = "", job = null, nzc = 0, prot = null, holdH = 0, E = rhEnv(P);
  const g10 = gate(8), g4 = gate(4);
  /* ---- 3D: зүтгүүрийн секц (тунгалаг дизелийн өрөө), усан реостат, пульт, индикаторын самбар ---- */
  const RX = 3.9, RZ = -0.3, TW = 4.2, TD = 2.6, TH = 2.0, KY = TH / 1.3; // реостатын сав: 1 м ↔ KY дм
  X.add(X.box(9.2, 0.05, 1.6, "#44403c", { r: 0.9 }), -4.0, 0, 0);
  [-0.62, 0.62].forEach((z) => X.add(X.box(9.2, 0.1, 0.1, "#9ca3af", { m: 0.8, r: 0.3 }), -4.0, 0.05, z));
  [-6.5, -2.3].forEach((x) => X.tag(X.add(X.box(2.3, 0.45, 1.5, "#1f2937", { m: 0.4 }), x, 0.32, 0), "Гурван тэнхлэгт тэргэнцэр (Co): тэнхлэг бүрт ТЭД — реостатын сорилд зүтгүүр тоормостой, ТЭД салгагдсан"));
  inst(X, new T.CylinderGeometry(0.36, 0.36, 0.12, 22), X.mat("#374151", { m: 0.7, r: 0.4 }), [-7.25, -6.5, -5.75, -3.05, -2.3, -1.55].flatMap((x) => [[x, 0.42, 0.7, 1, 1, 1, Math.PI / 2], [x, 0.42, -0.7, 1, 1, 1, Math.PI / 2]]));
  X.add(X.box(7.8, 0.25, 2.0, "#1e3a2f", { m: 0.3, r: 0.5 }), -4.2, 0.78, 0);
  const cab = X.add(X.rbox(1.5, 1.75, 2.0, 0.12, "#166534", { r: 0.45 }), -7.35, 1.03, 0);
  X.add(X.box(1.52, 0.14, 2.02, "#facc15", { r: 0.5 }), -7.35, 1.55, 0);
  const win = X.add(X.box(0.05, 0.55, 1.5, "#93c5fd", { r: 0.1, m: 0.3 }), -8.12, 2.0, 0);
  X.tag(cab, "Зүтгүүрийн бүхээг: хянагчийг сорилын (реостатын) горимд, «Реостатын туршилт» унтраалга асаалттай");
  X.tag(win, "Бүхээгийн цонх");
  const shell = X.add(X.box(6.1, 1.6, 1.95, own(X, "#86efac", { op: 0.12, r: 0.2 })), -3.6, 1.03, 0); shell.renderOrder = 3;
  X.tag(shell, "Дизелийн өрөө (тунгалаг): цилиндрийн толгой бүрт индикатор кран, яндангийн термопар");
  const blk = X.add(X.box(4.3, 0.6, 1.0, "#4b5563", { m: 0.5, r: 0.45 }), -3.95, 1.03, 0);
  const gen = X.add(cylX(X, 0.55, 1.3, "#1e3a5f", { m: 0.45, r: 0.45, seg: 32 }), -1.25, 1.62, 0);
  X.tag(gen, "Зүтгэх генератор (ГС-501А / МПТ-84): шулуутгагчаар дамжиж усан реостатад ачаалагдана");
  const turbo = new T.Group(); X.add(turbo, -6.45, 2.05, 0);
  { const t1 = new T.Mesh(new T.TorusGeometry(0.22, 0.1, 10, 24), X.mat("#8b8f96", { m: 0.75, r: 0.35 })); t1.rotation.y = Math.PI / 2; turbo.add(t1); const t2 = t1.clone(); t2.position.x = 0.32; t2.material = X.mat("#a4532a", { m: 0.5, r: 0.5 }); turbo.add(t2); }
  X.tag(turbo, "Турбо цэнэглэгч: p_k буурвал бүх цилиндрийн T_я өсч, p_c буурч, чадал дутна");
  // кабель, реостат
  X.tube([[-0.6, 1.4, 0.8], [0.4, 1.0, 1.6], [1.4, 2.6, 1.2], [2.0, 2.65, 0.6]], 0.07, "#111827", { r: 0.5 });
  X.tube([[-0.6, 1.2, 0.6], [0.6, 0.8, 1.3], [1.5, 2.4, 0.9], [2.0, 2.45, 0.2]], 0.07, "#7f1d1d", { r: 0.5 });
  const sm = X.mat("#475569", { m: 0.55, r: 0.45 });
  X.add(X.box(TW, 0.08, TD, sm), RX, 0, RZ);
  X.add(X.box(TW, TH, 0.08, sm), RX, 0, RZ - TD / 2);
  X.add(X.box(0.08, TH, TD, sm), RX - TW / 2, 0, RZ); X.add(X.box(0.08, TH, TD, sm), RX + TW / 2, 0, RZ);
  const front = X.add(X.box(TW, TH, 0.06, own(X, "#cbd5e1", { op: 0.2, r: 0.15 })), RX, 0, RZ + TD / 2); front.renderOrder = 3;
  const wM = own(X, "#3b82f6", { op: 0.5, r: 0.08, m: 0.1 }), water = X.add(X.box(TW - 0.12, 1, TD - 0.12, wM), RX, 0.08, RZ); water.renderOrder = 2;
  X.tag(water, "Усан реостат: ус + сода (Na₂CO₃) — электролит; R = ρ·d/(b·h·n), ρ нь T өсөхөд буурна");
  const plates = new T.Group(); X.add(plates, RX, 0, RZ);
  const PZ = [-1.0, -0.5, 0, 0.5, 1.0].map((z) => z * 0.9);
  inst(X, new T.BoxGeometry(TW - 0.7, TANK.hp * KY, 0.05), own(X, "#ffffff", { m: 0.75, r: 0.3 }), PZ.map((z) => [0, TANK.hp * KY / 2, z]), ["#b45309", "#64748b"], plates);
  const beam = X.box(0.25, 0.2, TD - 0.3, "#334155", { m: 0.5 }); beam.position.set(0, TANK.hp * KY, 0); plates.add(beam);
  [-1.2, 1.2].forEach((x) => { const rod = X.cyl(0.05, 0.05, 2.6, "#cbd5e1", { m: 0.85, r: 0.25 }); rod.position.set(x, TANK.hp * KY, 0); plates.add(rod); const bb = X.box(TW - 0.7, 0.12, 0.12, "#b45309", { m: 0.6 }); bb.position.set(0, TANK.hp * KY + 0.1, x > 0 ? 0.45 : -0.45); plates.add(bb); });
  X.tag(plates, "Электрод хавтангууд (5 ширхэг, ээлжлэн туйлтай): живэлтийн гүн h өсөхөд R буурч гүйдэл өснө — «Хавтан ▼/▲»");
  [-1.9, 1.9].forEach((x) => X.add(X.box(0.14, 3.6, 0.14, "#1f2937", { m: 0.5 }), RX + x, 0, RZ));
  X.add(X.box(4.0, 0.16, 0.3, "#1f2937", { m: 0.5 }), RX, 3.6, RZ);
  const winch = X.add(X.rbox(0.6, 0.4, 0.4, 0.05, "#ca8a04", { r: 0.5 }), RX + 1.2, 3.76, RZ); X.tag(winch, "Хавтан өргөх эргүүлэг (цахилгаан хөтлөгчтэй шураг)");
  X.tube([[RX + 2.4, 0.3, RZ + 1.0], [RX + 2.6, 1.0, RZ + 1.0], [RX + 2.2, 1.95, RZ + 0.9], [RX + 1.9, 1.85, RZ + 0.9]], 0.06, "#0ea5e9", { r: 0.4 });
  X.tube([[RX - 2.15, 1.85, RZ - 0.9], [RX - 2.4, 1.7, RZ - 0.9], [RX - 2.5, 0.8, RZ - 0.9], [RX - 2.5, 0.1, RZ - 1.1]], 0.06, "#64748b", { r: 0.4 });
  X.label("Усан реостат", [RX, 4.2, RZ]);
  // пульт
  const desk = X.add(X.rbox(3.4, 1.0, 1.0, 0.08, "#334155", { r: 0.5 }), 0.0, 0, 2.7);
  X.tag(desk, "Хэмжих пульт: вольтметр, амперметр (шунт 75 мВ), киловатт, усны термометр, барометр");
  const scr = X.screen(2.4, 1.15, { px: 640, bg: "#06140d" }); scr.mesh.position.set(-0.4, 1.68, 2.75); scr.mesh.rotation.x = -0.35; X.g.add(scr.mesh);
  const pkG = gauge(X, { r: 0.32, min: 0, max: 2.5, step: 0.5, unit: "бар", title: "p_k" }); pkG.g.position.set(1.3, 1.4, 2.9); pkG.g.rotation.x = -0.35; X.g.add(pkG.g);
  X.tag(pkG.g, "Цэнэглэлтийн даралтын манометр (p_k)");
  const maxi = gauge(X, { r: 0.3, min: 0, max: 150, step: 30, unit: "бар", title: "максиметр", red: 130 }); X.g.add(maxi.g);
  X.tag(maxi.g, "Максиметр (индикатор кран дээр): шатлагын дээд даралт p_z; түлш таслахад шахалтын даралт p_c");
  const brd = board(X, 6.6, 3.0, 1024, { bg: "#0b1220" }); brd.mesh.position.set(-4.0, 5.25, -2.4); X.g.add(brd.mesh);
  const steam = ptsys(X, low ? 320 : 900, { scale: 600 }), stAge = new Float32Array(steam.n).fill(99), stLife = new Float32Array(steam.n), sr = rng(11);
  let stAcc = 0;
  /* ---- хөдөлгүүрийн толгойнууд (цилиндрийн тоогоор дахин барина) ---- */
  let EG = null; const dum = new T.Object3D();
  function cylName(j) { return D.vee ? `${j < D.z / 2 ? "A" : "B"}${(j % (D.z / 2)) + 1}` : `${j + 1}`; }
  function headPos(j) { if (D.vee) { const h = D.z / 2, b = j < h ? 0 : 1, i = j % h; return [-5.65 + i * 0.5, 1.78, b ? -0.36 : 0.36]; } return [-5.55 + j * 0.68, 1.75, 0]; }
  function buildEngine() {
    if (EG) kill(EG.g);
    const g = new T.Group(); X.g.add(g); const heads = [];
    for (let j = 0; j < D.z; j++) {
      const [x, y, z] = headPos(j), hm = X.box(D.vee ? 0.4 : 0.5, 0.26, D.vee ? 0.42 : 0.6, "#9ca3af", { m: 0.6, r: 0.4 }); hm.position.set(x, y, z); if (D.vee) hm.rotation.x = z > 0 ? -0.38 : 0.38; g.add(hm);
      X.tag(hm, `Цилиндр ${cylName(j)}: индикатор кран, термопар — дарж сонгоно`, () => { X.setParam("cyl", String(j)); selCyl(); X.sync(); }); heads.push(hm);
    }
    const cols = new T.InstancedMesh(new T.BoxGeometry(D.vee ? 0.17 : 0.26, 1, D.vee ? 0.17 : 0.26).translate(0, 0.5, 0), own(X, "#ffffff", { r: 0.5, e: "#000000" }), D.z);
    for (let j = 0; j < D.z; j++) cols.setColorAt(j, X.col("#22c55e")); g.add(cols);
    const hl = new T.Mesh(new T.TorusGeometry(0.3, 0.035, 8, 28), X.mat("#facc15", { e: "#facc15", ei: 0.9 })); hl.rotation.x = Math.PI / 2; g.add(hl);
    EG = { g, heads, cols, hl }; selCyl();
  }
  const colT = X.col("#22c55e"), colH = X.col("#ef4444"), colL = X.col("#3b82f6"), tmpC = X.col("#ffffff");
  function updCols() {
    if (!EG || !S) return; let m = 0; for (let j = 0; j < D.z; j++) m += S.T[j]; m /= D.z;
    for (let j = 0; j < D.z; j++) {
      const [x, , z] = headPos(j), Tj = S.T[j], dv = Tj - m; dum.position.set(x, 2.6, z); dum.rotation.set(0, 0, 0); dum.scale.set(1, clamp(Tj / 600, 0.02, 1.2) * 1.4, 1); dum.updateMatrix(); EG.cols.setMatrixAt(j, dum.matrix);
      tmpC.copy(colT); if (dv > RH_TOL.T * 0.5) tmpC.lerp(colH, clamp((dv - RH_TOL.T * 0.5) / RH_TOL.T, 0, 1)); else if (dv < -RH_TOL.T * 0.5) tmpC.lerp(colL, clamp((-dv - RH_TOL.T * 0.5) / RH_TOL.T, 0, 1)); EG.cols.setColorAt(j, tmpC);
    }
    EG.cols.instanceMatrix.needsUpdate = true; if (EG.cols.instanceColor) EG.cols.instanceColor.needsUpdate = true;
  }
  function selCyl() {
    if (!EG) return; const j = curCyl(), [x, y, z] = headPos(j);
    EG.hl.position.set(x, y + 0.3, z); maxi.g.position.set(x, y + 0.75, z + (D.vee ? (z > 0 ? 0.55 : -0.2) : 0.45)); maxi.g.visible = true; drawBoard();
  }
  const curCyl = () => clamp(Math.round(fin(+P.cyl, 0)), 0, D.z - 1);
  const kPos = () => P.pos === "f" ? D.np : P.pos === "h" ? Math.round(D.np / 2) : 0;
  /* ---- загвар ---- */
  function newState() { return { k: 0, Pav: 0, U: 0, I: 0, Pg: 0, R: 1, zone: "—", T: Array.from({ length: D.z }, () => E.Ta + 140), Tw: E.Ta + 5, lvl: TANK.lvl, c: 2.0, pk: 0, rack: 1, stab: 0, t: 0, n: D.n0, cut: -1, rackFix: null }; }
  function hImm() { const plBottom = TANK.lvl - num(P.h, 0, 900, 250) / 1000; return clamp(S.lvl - plBottom, 0, TANK.hp); }
  function Rnow() { const hi = hImm(); if (hi < 0.004) return 1e3; const sig = (0.03 + 0.2 * S.c) * (1 + 0.021 * (S.Tw - 20)); return 1 / sig * TANK.d / (TANK.w * hi * TANK.n) + TANK.Rc; }
  function step(h) {
    const k = S.k, pw = rhPower(D, U, k, E, S.cut, S.cut >= 0 ? S.rackFix : null);
    if (S.cut < 0) S.rack = pw.rack;
    S.Pav += (pw.P - S.Pav) * Math.min(1, h / 1.6);
    S.n += (rhN(D, k) - S.n) * Math.min(1, h / 2.5);
    S.R = Rnow(); const op = rhOp(D, S.Pav, S.R, D.Umax * Math.min(1, 0.45 + 0.7 * S.n / D.nn));
    const dP = op.P - S.Pg; S.U = op.U; S.I = op.I; S.Pg = op.P; S.zone = op.zone;
    S.stab = Math.abs(dP) / h < Math.max(4, 0.004 * S.Pg) ? S.stab + h : 0;
    // ус: дулаан ба масс (ус орох, хэт урсгал, буцлах → уурших), содын угаагдал
    const flow = num(P.flow, 0, 20, 8), Mw = S.lvl * TANK.A * 1000, Qin = S.Pg * 1000, Qw = flow * 4186 * (S.Tw - 8), Ql = 25 * TANK.A * 2 * (S.Tw - E.Ta);
    S.Tw += (Qin - Qw - Ql) / (Math.max(Mw, 300) * 4186) * h;
    let evap = 0; if (S.Tw > E.Tb) { evap = (S.Tw - E.Tb) * Math.max(Mw, 300) * 4186 / 2.26e6; S.Tw = E.Tb; }
    S.lvl = Math.min(TANK.lvl, S.lvl + (flow * h - evap) / (1000 * TANK.A)); S.lvl = Math.max(0.2, S.lvl);
    if (S.lvl >= TANK.lvl - 1e-4) S.c = Math.max(0, S.c - flow * h / Math.max(Mw, 300) * S.c);
    S.Tw = clamp(S.Tw, -1, E.Tb);
    // цилиндрийн T, цэнэглэлт (хоцрогдолтой)
    for (let j = 0; j < D.z; j++) { const cy = rhCyl(D, U, j, k, S.rack, E); const tt = j === S.cut ? E.Ta + 120 : cy.T; S.T[j] += (tt - S.T[j]) * Math.min(1, h / 7); }
    const pkT = k <= 0 ? 0.02 : D.pk * Math.pow(rhPk(D, k) / D.Pg, 1.1) * U.tb * Math.min(1, S.Pg / Math.max(1, rhPk(D, k) * 0.9)); S.pk += (pkT - S.pk) * Math.min(1, h / 3);
    S.t += h;
    if (job) { job.t += h; if (job.t >= 6) finishCut(); }
  }
  function noise() { return rng(seed ^ (++nzc * 2654435761)).g(); }
  function needFull(what) { if (S.k !== D.np) { X.note(`${what}-ийг бүрэн (${D.np}) позицод хэмжинэ — «Позиц»-ыг «Бүрэн» болго`, true); return false; } if (S.zone !== "гипербол") { X.note(`Генератор ${S.zone}-д ажиллаж байна — хавтангийн гүнээр гиперболын мужид оруул`, true); return false; } if (S.stab < 3) { X.note("Горим тогтворжоогүй — 3–5 с хүлээ (P_г тогтмол болтол)", true); return false; } return true; }
  const mOf = (j) => meas[j] || (meas[j] = {});
  function recCard() {
    if (!needFull("Хяналтын цэг")) return;
    const n1 = noise(), Um = rd(S.U * (1 + 0.003 * n1), 1), Im = rd(S.I * (1 + 0.003 * noise()), 5), Pg = Um * Im / 1000, Pd = Pg / D.eta + D.Paux, P0 = Pd / E.alpha;
    const dI = (Im / D.Ic - 1), okI = Math.abs(dI) <= RH_TOL.I, okP = P0 >= D.Pd * (1 - RH_TOL.P), okW = S.Tw <= 85;
    cards.push({ U: Um, I: Im, Pg, Pd, P0, okI, okP, okW, Tw: S.Tw }); if (cards.length > 20) cards.shift();
    X.row(["Хяналтын цэг", `${D.np}`, Um, Im, +Pg.toFixed(0), "—", "—", nf(S.Tw, 0) + " (ус)", "—", `P_д ${nf(Pd, 0)} → P₀ ${nf(P0, 0)} кВт; ${okI ? "I хүлцэлд" : `I ${dI > 0 ? "+" : ""}${nf(dI * 100, 1)} %`}${okW ? "" : "; ус хэт халсан"}`]);
    if (okI && okW) X.step(1); X.step(0);
    X.result(`<b>Хяналтын цэг</b> (сорилын карт: I_г = ${D.Ic} А ±${RH_TOL.I * 100} %): U = ${Um} В, I = ${Im} А, R = ${nf(S.R * 1000, 1)} мОм, <b>P_г = ${nf(Pg, 0)} кВт</b>. ` +
      `Дизелийн чадал P_д = P_г/η_г + P_тус = ${nf(Pg, 0)}/${D.eta} + ${D.Paux} = <b>${nf(Pd, 0)} кВт</b>; орчин p = ${nf(E.p0 * 100, 1)} кПа, T = ${nf(E.Ta, 0)} °C → α = ${nf(E.alpha, 3)} ⇒ ` +
      `стандарт нөхцөлд (100 кПа, 25 °C) <b>P₀ = ${nf(P0, 0)} кВт</b> — паспорт ${D.Pd} кВт ${okP ? '<b style="color:#15803d">хангасан</b>' : `<b style="color:#b91c1c">${nf((P0 / D.Pd - 1) * 100, 1)} % дутуу</b> (турбо, цилиндрийн гэмтлийг шалга)`}. ` +
      (okI ? "" : `Гүйдэл картаас ${nf(dI * 100, 1)} % зөрүүтэй — хавтангийн гүнийг тааруулаад дахин бүртгэ. `) + (okW ? "" : "Усны T &gt; 85 °C — урсгалыг нэмж хөргө (буцалж уурших үед R савлана). "));
    if ((P.chart || "T") === "ui") replot();
  }
  function recT() {
    if (!needFull("Яндангийн T")) return;
    let m = 0; const v = S.T.map((t) => rd(t + 2 * noise(), 1)); v.forEach((t) => (m += t)); m /= D.z;
    v.forEach((t, j) => { mOf(j).T = t; });
    const out = v.map((t, j) => [j, t - m]).filter((q) => Math.abs(q[1]) > RH_TOL.T);
    X.row(["T_я (бүгд)", `${D.np}`, "—", "—", "—", "—", "—", `дундаж ${nf(m, 0)}`, "—", out.length ? `±${RH_TOL.T} °C-аас гарсан: ${out.map((q) => `${cylName(q[0])} (${q[1] > 0 ? "+" : ""}${nf(q[1], 0)})`).join(", ")}` : "бүгд хүлцэлд"]);
    X.step(2); X.setParam("chart", "T"); replot(); drawBoard();
  }
  function recPz() {
    if (!needFull("p_z")) return; const j = curCyl(), cy = rhCyl(D, U, j, S.k, S.rack, E), v = rd(cy.pz * (1 + 0.006 * noise()), 0.5);
    mOf(j).pz = v; X.row([`Максиметр ${cylName(j)}`, `${D.np}`, "—", "—", "—", "—", v, mOf(j).T ?? "—", "—", v > D.pzMax ? `p_z > ${D.pzMax} бар — хэт их!` : "—"]);
    maxi.set(v); if (mOf(j).pc != null) X.step(3); X.setParam("chart", "pz"); replot(); drawBoard();
  }
  function startCut() {
    if (job) { X.note("Өмнөх цилиндрийн унтраалтын хэмжилт явагдаж байна", true); return; }
    if (!needFull("Цилиндр унтраах сорил")) return;
    const j = curCyl(); S.rackFix = S.rack; job = { j, P0: S.Pg, t: 0 }; S.cut = j;
    X.note(`Цилиндр ${cylName(j)}: түлшний насосны рейкийг 0 болгов (ачааллын регуляторыг тогтоосон) — 6 с хүлээж ΔP ба p_c-г бүртгэнэ`);
  }
  function finishCut() {
    const j = job.j, P1 = S.Pg, dP = rd(job.P0 - P1 + 1.5 * noise(), 0.5), cy = rhCyl(D, U, j, S.k, S.rack, E), pc = rd(cy.pc * (1 + 0.006 * noise()), 0.5);
    const o = mOf(j); o.dP = dP; o.pc = pc; job = null; S.cut = -1; S.rackFix = null;
    X.row([`Унтраах ${cylName(j)}`, `${D.np}`, nf(S.U, 0), nf(S.I, 0), +P1.toFixed(0), pc, o.pz ?? "—", o.T ?? "—", dP, "рейк сэргээв"]);
    maxi.set(pc); if (o.pz != null) X.step(3); X.setParam("chart", "dP"); replot(); drawBoard();
  }
  function oilTest() {
    const j = curCyl(), o = mOf(j); if (o.pc == null) { X.note("Эхлээд цилиндрийг унтрааж p_c хэмж (тосны сорилыг харьцуулахад хэрэгтэй)", true); return; }
    if (S.k !== D.np) { X.note("Тосны сорилыг p_c хэмжсэн ижил позицод хийнэ", true); return; }
    const cy = rhCyl(D, U, j, S.k, S.rack, E, true), v = rd(cy.pc * (1 + 0.006 * noise()), 0.5); o.pcOil = v;
    X.row([`Тосны сорил ${cylName(j)}`, `${D.np}`, "—", "—", "—", v, "—", "—", "—", `p_c ${o.pc} → ${v} бар (${v - o.pc > 3 ? "өсөв — цагираг" : "өөрчлөгдсөнгүй — хавхлага/толгой"})`]);
    X.step(4); drawBoard();
  }
  function confirmDiag() {
    const j = curCyl(), o = mOf(j); if (o.T == null || o.pz == null) { X.note("Онош тавихын өмнө тухайн цилиндрийн T_я ба p_z-г хэмжсэн байх ёстой", true); return; }
    diag[j] = RH_FN[P.dg] ? P.dg : "ok"; X.note(`Цилиндр ${cylName(j)}: «${RH_FN[diag[j]]}» гэж тэмдэглэв`); drawBoard();
  }
  function protocol() {
    const faulty = U.cyl.map((c, j) => [j, c]).filter((q) => q[1].f !== "ok"); let hit = 0, miss = 0, wrong = 0, fa = 0; const lines = [];
    for (let j = 0; j < D.z; j++) {
      const real = U.cyl[j].f, d = diag[j] || "ok";
      if (real !== "ok") { if (d === real) { hit++; lines.push(`${cylName(j)}: <b style="color:#15803d">зөв</b> — ${esc(RH_FN[real])}`); } else if (d === "ok") { miss++; lines.push(`${cylName(j)}: <b style="color:#b91c1c">орхигдсон</b> — бодит: ${esc(RH_FN[real])}`); } else { wrong++; lines.push(`${cylName(j)}: <b style="color:#c2410c">буруу</b> (${esc(RH_FN[d])}) — бодит: ${esc(RH_FN[real])}`); } }
      else if (d !== "ok") { fa++; lines.push(`${cylName(j)}: <b style="color:#c2410c">худал дохио</b> (${esc(RH_FN[d])}) — цилиндр хэвийн`); }
    }
    const tbReal = U.tb < 1, tbOk = !!P.tbd === tbReal, nm = Object.keys(meas).length, card = cards[cards.length - 1];
    const score = Math.max(0, Math.round(100 * (hit + (tbOk ? 1 : 0)) / (faulty.length + 1) - 12 * fa - 6 * wrong));
    prot = { score, hit, miss, wrong, fa, tbOk }; X.step(5);
    X.row(["ПРОТОКОЛ", `${D.np}`, card ? card.U : "—", card ? card.I : "—", card ? +card.Pg.toFixed(0) : "—", "—", "—", "—", "—", `оноо ${score}/100: зөв ${hit}/${faulty.length}, худал ${fa}, турбо ${tbOk ? "зөв" : "буруу"}`]);
    X.result(`<b>Реостатын туршилтын протокол — ${esc(D.sh)}</b> (seed ${seed}): хэмжсэн цилиндр ${nm}/${D.z}. ${lines.join("; ") || "Гэмтэлтэй цилиндр тэмдэглээгүй."}. ` +
      `Турбо цэнэглэгч: бодит ${tbReal ? `<b>гэмтэлтэй</b> (p_k ≈ ${nf(U.tb * 100, 0)} % нормоос)` : "хэвийн"}, таны дүгнэлт ${tbOk ? '<b style="color:#15803d">зөв</b>' : '<b style="color:#b91c1c">буруу</b>'}. ` +
      (card ? `Хяналтын цэг: P₀ = ${nf(card.P0, 0)} кВт (${card.okP ? "паспорт хангасан" : "дутуу"}). ` : "Хяналтын цэгийн чадлыг бүртгээгүй. ") + `<b>Оноо: ${score}/100.</b> Гэмтлийг p_c (шахалт), p_z (шаталт), T_я, ΔP-ийн хослолоор ялгана — «Онол»-ын хүснэгтийг үз.`);
  }
  /* ---- график, самбар ---- */
  function chartFor(t) {
    if (t === "ui") return { x: "I_г, А", y: "U_г, В", type: "both", series: [{ n: "Гипербол U·I = P_г (паспорт)", c: "#94a3b8" }, { n: "U-хязгаар", c: "#f59e0b" }, { n: "Ажлын цэг", c: "#dc2626" }, { n: "Хяналтын цэг (бүртгэсэн)", c: "#16a34a" }], lines: [{ x: D.Ic, n: "I_карт", c: "#16a34a" }] };
    const nm = t === "pz" ? "p_z, бар" : t === "dP" ? "ΔP (унтраахад), кВт" : "T_я, °C";
    return { x: "Цилиндр", y: nm, type: "line", series: [{ n: nm }], lines: [] };
  }
  function replot() {
    const t = P.chart || "T"; X.chartCfg(chartFor(t)); X.plotClear();
    if (t === "ui") {
      const Pn = rhPk(D, D.np), Ul = D.Umax; X.plotSet(0, Array.from({ length: 25 }, (_, i) => { const I = Pn * 1000 / Ul + (D.Imax - Pn * 1000 / Ul) * i / 24; return [+I.toFixed(0), +(Pn * 1000 / I).toFixed(1)]; }));
      X.plotSet(1, [[0, Ul], [Pn * 1000 / Ul, Ul]]); X.plotSet(3, cards.map((c) => [c.I, c.U])); return;
    }
    const key = t === "pz" ? "pz" : t === "dP" ? "dP" : "T", vals = []; for (let j = 0; j < D.z; j++) if (meas[j]?.[key] != null) vals.push([cylName(j), meas[j][key]]);
    if (!vals.length) { X.bars([]); return; }
    const m = vals.reduce((s, q) => s + q[1], 0) / vals.length, tol = key === "T" ? RH_TOL.T : key === "pz" ? RH_TOL.pz : RH_TOL.dP * m;
    X.bars(vals.map(([n, v]) => [n, v, Math.abs(v - m) > tol ? (v > m ? "#dc2626" : "#2563eb") : "#16a34a"]));
    X.chartCfg({ lines: [{ y: m, n: "дундаж", c: "#0f172a" }, { y: m + tol, n: `+${nf(tol, 0)}`, c: "#dc2626" }, { y: m - tol, n: `−${nf(tol, 0)}`, c: "#2563eb" }].concat(key === "pz" ? [{ y: D.pzMax, n: "p_z max", c: "#7f1d1d" }] : []) });
  }
  function drawBoard() {
    if (!S) return; const j = curCyl(), o = meas[j] || {}, cy = rhCyl(D, U, j, S.k || D.np, S.rack, E);
    brd.draw((c, W, H) => {
      txt(c, `Индикаторын диаграмм p(φ) — цилиндр ${cylName(j)}`, 24, 30, { f: F(30, 800), c: "#fde68a" });
      const x0 = 70, y0 = H - 60, pw = 560, ph = H - 130, pmax = Math.max(D.pzMax * 1.15, 60), X0 = (ph2) => x0 + (ph2 + 60) / 160 * pw, Y0 = (p) => y0 - p / pmax * ph;
      box2(c, x0, y0 - ph, pw, ph, "#0f172a", "#334155", 2);
      for (let p = 0; p <= pmax; p += 20) { line2(c, [[x0, Y0(p)], [x0 + pw, Y0(p)]], "#1e293b", 1); txt(c, String(p), x0 - 10, Y0(p), { f: F(18, 700), a: "right", c: "#94a3b8" }); }
      for (let a = -60; a <= 100; a += 20) txt(c, `${a}°`, X0(a), y0 + 22, { f: F(18, 700), a: "center", c: "#94a3b8" });
      line2(c, [[X0(0), y0], [X0(0), y0 - ph]], "#475569", 1, [6, 6]); txt(c, "ДЦ", X0(0) + 6, y0 - ph + 16, { f: F(18, 700), c: "#94a3b8" });
      const pm = (a) => cy.pin * Math.pow(D.eps / vRel(D.eps, a), 1.36) * 0.95 * (1 - cy.leak) * U.cyl[j].nc, phs = -4 + cy.dth, xb = (a) => a < phs ? 0 : 1 - Math.exp(-6.9 * Math.pow((a - phs) / 55, 2.2));
      const mot = [], fire = []; let lo = 0, hi = 8; const pk = (K) => { let m = 0; for (let a = -60; a <= 100; a += 2) m = Math.max(m, pm(a) * (1 + K * xb(a))); return m; };
      for (let i = 0; i < 22; i++) { const K = (lo + hi) / 2; if (pk(K) < cy.pz) lo = K; else hi = K; }
      for (let a = -60; a <= 100; a += 2) { mot.push([X0(a), Y0(pm(a))]); fire.push([X0(a), Y0(pm(a) * (1 + lo * xb(a)))]); }
      line2(c, mot, "#60a5fa", 3, [8, 6]); if (o.pz != null) line2(c, fire, "#f87171", 4);
      txt(c, "— — түлш таслахад (шахалт)", x0 + 10, y0 - ph + 40, { f: F(19, 700), c: "#60a5fa" }); if (o.pz != null) txt(c, "—— ажиллаж буй (шаталт)", x0 + 10, y0 - ph + 66, { f: F(19, 700), c: "#f87171" });
      const rx = 680, L2 = [[`Сорилын карт — ${D.sh}`, "#fde68a"], [`Позиц ${D.np}: I_г = ${D.Ic} А ±${RH_TOL.I * 100} %`, "#e2e8f0"], [`P₀ ≥ ${nf(D.Pd * (1 - RH_TOL.P), 0)} кВт (стандарт)`, "#e2e8f0"], [`p_z ≤ ${D.pzMax}; ±${RH_TOL.pz} бар`, "#e2e8f0"], [`T_я ±${RH_TOL.T} °C, ΔP ±${RH_TOL.dP * 100} %`, "#e2e8f0"],
        [`Цилиндр ${cylName(j)}:`, "#fde68a"], [`p_c ${o.pc ?? "—"}${o.pcOil != null ? ` → ${o.pcOil}` : ""} бар`, "#93c5fd"], [`p_z ${o.pz ?? "—"} бар`, "#fca5a5"], [`T_я ${o.T ?? "—"} °C`, "#86efac"], [`ΔP ${o.dP ?? "—"} кВт`, "#c4b5fd"], [`Онош: ${diag[j] ? RH_FN[diag[j]] : "—"}`, "#fde68a"]];
      L2.forEach(([s, cc], i) => txt(c, s, rx, 74 + i * 38, { f: F(i === 0 || i === 5 ? 25 : 23, 700), c: cc }));
    });
  }
  function screen() {
    const s = [`ПОЗИЦ ${S.k}/${D.np}  n ${nf(S.n, 0)} эрг/мин${job ? `  [${cylName(job.j)} УНТАРСАН]` : ""}`, `U ${nf(S.U, 0)} В   I ${nf(S.I, 0)} А`, `P_г ${nf(S.Pg, 0)} кВт  ${S.zone}`,
      `R ${S.R > 50 ? "∞" : nf(S.R * 1000, 1)} мОм  h ${nf(hImm() * 1000, 0)} мм`, `ус ${nf(S.Tw, 1)} °C  сода ${nf(S.c, 2)} г/л`, `түвшин ${nf(S.lvl, 2)} м  p_k ${nf(S.pk, 2)} бар`];
    const key = s.join("|"); if (key === scr._k) return; scr._k = key;
    scr.set((c, W, H) => s.forEach((l, i) => txt(c, l, 16, H * (i + 0.5) / s.length, { f: FM(i === 0 ? 24 : 30), c: i === 0 ? "#fde68a" : (i === 2 && S.zone !== "гипербол") || (i === 4 && S.Tw > 85) ? "#fca5a5" : "#86efac" })));
  }
  function draw(dt) {
    const lvlY = 0.08 + S.lvl * KY - 0.08; water.scale.y = Math.max(0.01, lvlY);
    wM.color.copy(X.col(S.Tw > 80 ? "#7fb2c9" : S.Tw > 50 ? "#5b9bd5" : "#3b82f6"));
    plates.position.y = 0.08 + (TANK.lvl - num(P.h, 0, 900, 250) / 1000) * KY;
    turbo.children[0].rotation.x += S.pk * 18 * dt;
    pkG.set(S.pk);
    const boil = clamp((S.Tw - 65) / (E.Tb - 65), 0, 1), sx = RX, sz = RZ, top = 0.08 + S.lvl * KY;
    stAcc += dt * boil * (low ? 50 : 140);
    for (let i = 0; i < steam.n; i++) {
      const q = i * 3;
      if (stAge[i] >= stLife[i] && stAcc >= 1) { stAcc -= 1; stAge[i] = 0; stLife[i] = 1.5 + sr() * 1.5; steam.pos[q] = sx + (sr() - 0.5) * (TW - 0.4); steam.pos[q + 1] = top; steam.pos[q + 2] = sz + (sr() - 0.5) * (TD - 0.4); steam.pc[q] = steam.pc[q + 1] = steam.pc[q + 2] = 0.92; }
      if (stAge[i] < stLife[i]) { stAge[i] += dt; const f = stAge[i] / stLife[i]; steam.pos[q + 1] += (0.6 + 0.6 * boil) * dt; steam.pos[q] += 0.08 * dt; steam.al[i] = 0.35 * (1 - f) * (0.4 + boil); steam.sz[i] = 0.3 + f * 0.9; } else steam.al[i] = 0;
    }
    if (stAcc > 3) stAcc = 3; steam.upd();
  }
  function apply(full) {
    E = rhEnv(P); const ty = RH[P.ty] ? P.ty : "te116";
    if (full || RH[ty] !== D || !S) { D = RH[ty]; U = rhUnit(seed, D); S = newState(); meas = []; diag = []; cards = []; job = null; prot = null; buildEngine(); updCols(); replot(); }
    S.k = kPos();
  }
  const I = {
    title: "Усан реостатын туршилт: чадлын хяналтын цэг, цилиндр тус бүрийн оношилгоо (p_c, p_z, T_я, ΔP)",
    goal: "Зүтгүүрийн дизель-генераторыг <b>усан реостатаар</b> ачаалах: хавтангийн живэлт, содын агууламж, хөргөх усны урсгалаар генераторыг <b>гиперболын мужид</b> оруулж сорилын картын хяналтын цэгт U, I, P_г-г бүртгэх, дизелийн чадлыг <b>стандарт нөхцөлд (ISO 3046-1)</b> шилжүүлэх; дараа нь цилиндр бүрийн <b>яндангийн хийн T</b>, <b>максиметрээр p_z</b>, <b>цилиндр унтрааж ΔP ба p_c</b>, тосны сорилыг хийж форсунк, түлшний насос, хавхлага, поршений цагираг, шахах өнцөг, турбо цэнэглэгчийн гэмтлийг <b>ялгаж</b> протокол гаргах.",
    kit: ["Усан реостат: ган сав (≈ 3.6 м³), 5 электрод хавтан, өргөх эргүүлэг, ус оруулах ба хэт урсгалын хоолой", "Сода (Na₂CO₃) — электролитийн цахилгаан дамжуулалт нэмэх", "Хэмжих пульт: вольтметр 1000 В, амперметр + шунт 75 мВ, ваттметр, усны термометр, барометр", "Индикатор кран бүхий цилиндрийн толгой, максиметр (0–160 бар)", "Яндангийн термопар (цилиндр бүрт), цэнэглэлтийн манометр", "Зүтгүүр: 2ТЭ116 секц (1А-5Д49, V16) эсвэл ТЭМ2 (ПД1М, 6 цилиндр) — сургалтын утга"],
    theory: "<p><b>Усан реостат.</b> Хавтан хоорондын усны давхаргын эсэргүүцэл R = ρ·d/(b·h·n) + R_каб, энд h — живэлтийн гүн, n — завсрын тоо. Цахилгаан дамжуулалт σ = (σ_ус + k·c_сода)·(1 + 0.021·(T − 20)) — ус халахад <b>R буурч гүйдэл өснө</b>, тиймээс хавтанг өргөж тааруулна. Дулааны баланс: M·c·dT/dt = P_г − ṁ·c·(T − T_орох) − алдагдал; T буцлах цэгт (≈ 100 − 0.0034·H °C) хүрвэл ус ууршиж түвшин, R савлана. Урсгал их бол сода угаагдаж ρ өснө.</p>" +
      "<p><b>Генераторын ажлын цэг:</b> гиперболын мужид I = √(P_г/R), U = √(P_г·R); R &gt; U²_max/P_г бол U-хязгаар, R &lt; P_г/I²_max бол I-хязгаар — чадал паспортод хүрэхгүй. <b>Чадал:</b> P_д = P_г/η_г + P_тус; стандарт нөхцөлд P₀ = P_д/α, α = (p/p_r)^0.7·(T_r/T)^1.2 (ISO 3046-1-ийн зарчим, p_r = 100 кПа, T_r = 298 K, илтгэгч — сургалтын).</p>" +
      "<p><b>Цилиндр:</b> p_c = p_орох·ε^1.36·(1 − алдагдал) (түлш таслахад), p_z = p_c·[1 + (λ_p − 1)·φ·q^0.7·a^0.8]·(1 − 0.025·Δθ), T_я ∝ φ·q·(1 + 0.55(1 − a))·(1 + 0.022·Δθ). Цилиндр унтраахад (рейк тогтмол) ΔP ≈ P_г·w_j/z. <b>Тосны сорил:</b> цилиндрт тос хийхэд цагирагийн завсар битүүмжлэгдэж p_c өснө, хавхлагын гэмтэлд өөрчлөгдөхгүй.</p>" +
      "<p><b>Оношийн хүснэгт</b> (↑ өсөх, ↓ буурах, ≈ хэвийн): форсунк — p_c ≈, p_z ↓, T ↑, ΔP ↓ бага; насос бага өгөлт — p_c ≈, p_z ↓, T ↓, ΔP ↓↓; насос их өгөлт — p_c ≈, p_z ↑, T ↑, ΔP ↑; яндангийн хавхлага — p_c ↓↓, p_z ↓, T ↑↑, ΔP ↓, тосоор p_c ≈; цагираг — p_c ↓, p_z ↓, T ↑ бага, тосоор p_c ↑; эрт шахалт — p_c ≈, p_z ↑↑, T ↓; хожуу — p_c ≈, p_z ↓↓, T ↑↑; турбо — <b>бүх</b> цилиндрт p_c ↓, T ↑, p_k ↓, чадал дутна. Хүлцэл (сургалтын): p_z ±6 бар, T_я ±40 °C, ΔP ±25 %, p_c ≥ 0.92·дундаж.</p>",
    safety: "Усан реостатын хавтан, шин, ус <b>генераторын хүчдэлд (700 В хүртэл)</b> байна: хашаа, «Өндөр хүчдэл» тэмдэг тавьж, туршилтын үед савд гар, багаж дүрэхгүй; хавтанг зөвхөн эргүүлгээр, ачаалал 0 позицод хөдөлгөнө. Уур ба буцалсан ус түлэгдэл үүсгэнэ — савны дээгүүр зогсохгүй. Сода хийхдээ бээлий, нүдний шил хэрэглэнэ. Индикатор кран нээх, максиметр холбохдоо халуун (500 °C+) яндан, эргэх хэсгээс зай барина, чихэвч зүүнэ. Цилиндр унтраах сорилд хэт эргэлт, тосны даралтын хамгаалалтыг хэзээ ч хаахгүй; сорилын дараа рейкийг заавал сэргээнэ.",
    steps: ["Реостатыг бэлтгэ: ус, сода, урсгал; позицийг нэмж хавтанг живүүлэн генераторыг гиперболын мужид ачаал", "Бүрэн позицод хяналтын цэгт (I_карт ±3 %) U, I, P_г-г бүртгэж P₀-д шилжүүл", "Бүх цилиндрийн яндангийн хийн T-г бүртгэж дунджаас хазайлтыг ол", "Хазайсан цилиндрт максиметрээр p_z, цилиндр унтрааж ΔP ба p_c-г хэмж", "p_c бага цилиндрт тосны сорил хийж хавхлага ба цагирагийг ялга", "Цилиндр бүрийн онош, турбо цэнэглэгчийн дүгнэлт тавьж протокол гарга"],
    params: [
      { k: "ty", n: "Зүтгүүр / дизель-генератор", opts: Object.entries(RH).map(([k, d]) => [k, d.n]), v: "te116" },
      { k: "pos", n: "Хянагчийн позиц", opts: [["0", "0 — сул явалт"], ["h", "Дунд позиц"], ["f", "Бүрэн позиц (сорилын)"]], v: "0" },
      { k: "h", n: "Хавтангийн живэлтийн гүн h (хэт урсгалын түвшнээс)", u: "мм", min: 0, max: 900, step: 10, v: 250 },
      { k: "flow", n: "Хөргөх усны урсгал", u: "л/с", min: 0, max: 20, step: 0.5, v: 8 },
      { k: "warp", n: "Загварын хугацааны хурдасгал", opts: [["1", "×1 (бодит)"], ["5", "×5"], ["20", "×20"]], v: "5" },
      { k: "cyl", n: "Цилиндр (V16: A1–A8, B1–B8)", opts: Array.from({ length: 16 }, (_, j) => [String(j), `№${j + 1} — ${j < 8 ? "A" : "B"}${(j % 8) + 1} (ТЭМ2-т 1–6)`]), v: "0" },
      { k: "dg", n: "Сонгосон цилиндрийн онош", opts: RH_F, v: "ok" },
      { k: "tbd", n: "Турбо цэнэглэгч гэмтэлтэй гэж дүгнэх", bool: true, v: false },
      { k: "alt", n: "Далайн түвшнээс дээш өндөр", u: "м", min: 0, max: 3000, step: 50, v: 1350 },
      { k: "Ta", n: "Орчны агаарын температур", u: "°C", min: -40, max: 45, step: 1, v: 10 },
      { k: "chart", n: "График", opts: [["T", "Яндангийн T_я — цилиндрээр"], ["pz", "p_z — цилиндрээр"], ["dP", "ΔP (унтраахад) — цилиндрээр"], ["ui", "Генераторын U(I), ажлын цэг"]], v: "T" },
    ],
    actions: [{ k: "hdn", n: "Хавтан ▼ живүүлэх", icon: "minus", hold: true }, { k: "hup", n: "Хавтан ▲ өргөх", icon: "plus", hold: true }, { k: "soda", n: "Сода нэмэх (+0.5 г/л)", icon: "drop" },
      { k: "card", n: "Хяналтын цэг бүртгэх", icon: "rec", pri: true }, { k: "tex", n: "Яндангийн T бүртгэх", icon: "fire" }, { k: "pz", n: "Максиметр: p_z", icon: "gauge" },
      { k: "cut", n: "Цилиндр унтраах: ΔP, p_c", icon: "stop" }, { k: "oil", n: "Тосны сорил (p_c)", icon: "drop" }, { k: "diag", n: "Онош батлах", icon: "check" },
      { k: "prot", n: "Протокол гаргах", icon: "board" }, { k: "new", n: "Өөр зүтгүүр (seed)", icon: "shuffle" }],
    chart: chartFor("T"),
    cols: ["Хэмжилт", "Позиц", "U, В", "I, А", "P_г, кВт", "p_c, бар", "p_z, бар", "T_я, °C", "ΔP, кВт", "Тайлбар"],
    view: { pos: [0.2, 6.8, 15.8], target: [-0.6, 2.4, 0] },
    reset() { S = null; holdH = 0; apply(true); X.result(null); screen(); drawBoard(); maxi.set(0); },
    onParam(k) {
      if (k === "ty") { apply(true); X.note(`${D.sh}: ${D.z} цилиндр, P_д ${D.Pd} кВт, хяналтын цэг I = ${D.Ic} А`); return; }
      if (k === "chart") { replot(); return; }
      if (k === "cyl") { if (+P.cyl >= D.z) X.setParam("cyl", String(D.z - 1)); selCyl(); return; }
      if (k === "pos" && job) { X.note("Унтраах сорил тасарлаа — позиц өөрчлөгдсөн", true); job = null; S.cut = -1; S.rackFix = null; }
      apply(false); if (k === "alt" || k === "Ta") drawBoard();
    },
    onAction(k, down) {
      if (!S) apply(true);
      if (k === "hdn" || k === "hup") { holdH = down ? (k === "hdn" ? 1 : -1) : 0; return; }
      if (k === "soda") { S.c = Math.min(6, S.c + 0.5); X.note(`Сода нэмэв: ${nf(S.c, 2)} г/л — ρ буурч R багасна`); }
      else if (k === "card") recCard(); else if (k === "tex") recT(); else if (k === "pz") recPz(); else if (k === "cut") startCut();
      else if (k === "oil") oilTest(); else if (k === "diag") confirmDiag(); else if (k === "prot") protocol();
      else if (k === "new") { seed = newSeed(); apply(true); X.clearRows(); X.result(null); X.note(`Шинэ зүтгүүр (seed ${seed}) — гэмтлийн байршил өөр`); }
    },
    tick(dt) {
      if (!S) return; dt = Math.min(0.05, dt);
      if (holdH) { const nv = clamp(num(P.h, 0, 900, 250) + holdH * 60 * dt, 0, 900); X.setParam("h", Math.round(nv)); }
      const tot = dt * num(P.warp, 1, 20, 5), n = Math.max(1, Math.ceil(tot / 0.05)), h = tot / n;
      for (let i = 0; i < n; i++) step(h);
      if (g4(dt)) { updCols(); if ((P.chart || "T") === "ui") X.plotSet(2, [[+S.I.toFixed(0), +S.U.toFixed(1)]]); }
      draw(dt); if (g10(dt)) screen();
    },
    read() {
      if (!S) return []; const j = curCyl();
      return [["Позиц · n", `${S.k}/${D.np} · ${nf(S.n, 0)} эрг/мин`], ["U_г × I_г", `${nf(S.U, 0)} В × ${nf(S.I, 0)} А`], ["P_г (муж)", `${nf(S.Pg, 0)} кВт (${S.zone})`], ["Реостатын R", S.R > 50 ? "∞" : nf(S.R * 1000, 1), "мОм"],
        ["Ус: T · түвшин · сода", `${nf(S.Tw, 1)} °C · ${nf(S.lvl, 2)} м · ${nf(S.c, 2)} г/л`], ["p_k", nf(S.pk, 2), "бар"], [`Цилиндр ${cylName(j)}: T_я (термопар)`, nf(S.T[j], 0), "°C"], ["Төлөв", job ? `${cylName(job.j)} унтарсан (${nf(6 - job.t, 0)} с)` : S.stab > 3 ? "тогтворжсон" : "шилжилтийн"]];
    },
    busy: () => !!S && (S.stab < 3 || !!job || !!holdH),
    snap: () => ({ seed, meas: meas.map((o) => o || null), diag: diag.slice(), cards: cards.slice(-10), lvl: S ? +S.lvl.toFixed(3) : TANK.lvl, Tw: S ? +S.Tw.toFixed(2) : 20, c: S ? +S.c.toFixed(3) : 1.5 }),
    load(s) {
      if (!s || !Number.isFinite(+s.seed)) return; const sd = +s.seed >>> 0, ty = RH[P.ty] ? P.ty : "te116";
      // seed ба төрөл хэвээр бол дизелийг дахин угсрахгүй, S-ийг шинэчлэхгүй, явж буй унтраах сорилыг (job) тасалдуулахгүй — бүртгэлийг л тааруулна
      if (sd !== seed || !S || RH[ty] !== D) { seed = sd; apply(true); dataK = ""; } else { apply(false); meas = []; diag = []; cards = []; }
      const nn = (v, a, b) => v == null ? undefined : clamp(fin(+v, a), a, b);
      if (Array.isArray(s.meas)) s.meas.slice(0, D.z).forEach((o, j) => { if (!o || typeof o !== "object") return; const q = {}; for (const [f, a, b] of [["T", -50, 1200], ["pz", 0, 400], ["pc", 0, 300], ["pcOil", 0, 300], ["dP", -2000, 3000]]) { const v = nn(o[f], a, b); if (v !== undefined) q[f] = v; } meas[j] = q; });
      if (Array.isArray(s.diag)) s.diag.slice(0, D.z).forEach((d, j) => { if (typeof d === "string" && RH_FN[d]) diag[j] = d; });
      if (Array.isArray(s.cards)) cards = s.cards.slice(-10).filter((c) => c && typeof c === "object").map((c) => ({ U: num(c.U, 0, 2000, 0), I: num(c.I, 0, 20000, 0), Pg: num(c.Pg, 0, 10000, 0), Pd: num(c.Pd, 0, 10000, 0), P0: num(c.P0, 0, 10000, 0), okI: !!c.okI, okP: !!c.okP, okW: !!c.okW, Tw: num(c.Tw, -10, 120, 20) }));
      S.lvl = num(s.lvl, 0.2, TANK.lvl, TANK.lvl); S.Tw = num(s.Tw, -1, 100, 20); S.c = num(s.c, 0, 6, 1.5);
      const dk = JSON.stringify([meas, diag, cards]); if (dk !== dataK) { dataK = dk; replot(); drawBoard(); }
    },
    dispose() { if (EG) kill(EG.g); EG = null; },
  };
  return I;
};

/* ======================= wheel — дугуйн хосын хэмжилт, зорлого, үлдэх гүйлт ======================= */
// Шинэ дугуй (ГОСТ 11018-ийн зарчим, 2ТЭ116 — сургалтын утга): D 1050 мм, бандаж 75 мм, хярын зузаан 33 мм (оройгоос 18 мм-т), өндөр 28 мм, qR 10.5 мм,
// өргөн 140 мм. Хязгаар (V ≤ 100 км/ц, сургалтын): хяр 25…33, прокат ≤ 7, qR ≥ 6.5, бандаж ≥ 40, хавтгайрал ≤ 0.7, дотор нүүрний зай 1437…1443,
// диаметрийн зөрүү: нэг хос ≤ 0.5 (зорсны дараа) / ≤ 2 (ашиглалтад), нэг тэрэг ≤ 8, зүтгүүр ≤ 20 мм. k = 2.8 — хярын 1 мм-ийг сэргээхэд радиусаар ≈ 2.8 мм.
const WH = { D0: 1050, Tt0: 75, tf0: 33, h0: 28, qR0: 10.5, B: 140, k: 2.8, SC: 1 / 300,
  lim: { tf: [25, 33], ho: 7, qR: 6.5, Tt: 40, flat: 0.7, A: [1437, 1443], d1: 0.5, d1op: 2, dBog: 8, dLoco: 20 } };
const WH_TR = 50; // ТР-1 — 50 мянган км тутам (ТО-3 — 10, ТР-2 — 150; сургалтын)
const WH_TOOL = { abs: "Абсолют шаблон (хярын зузаан, өндөр, прокат)", qr: "qR-шаблон (хярын эгц байдал)", tt: "Бандажийн зузаан хэмжигч", dia: "Дугуйн диаметр хэмжигч (ИДК)", flat: "Хавтгайрал (ползун) хэмжигч", a: "Штихмас (дотор нүүрний зай)" };
const WH_PROF = { std: ["Стандарт (хяр 33 мм)", 33, 10.5], thin: ["Засварын — нимгэрүүлсэн хяр (30 мм)", 30, 10.0] };
function whLoco(seed) {
  const r = rng(seed), Db = 1005 + 35 * r(), ws = [];
  for (let i = 0; i < 6; i++) {
    const lead = i === 0 || i === 5 ? 1.35 : i === 2 || i === 3 ? 1.1 : 1, hard = r() < 0.5 ? 0 : 1, Dt = Db + clamp(3 * r.g(), -7, 7);
    const rf = [(0.55 + 0.9 * r()) * lead, (0.55 + 0.9 * r()) * lead]; rf[hard] *= 1.35;
    const w = { i, rh: 0.35 + 0.45 * r(), rf, A: rd(1440 + clamp(1.1 * r.g(), -2.5, 2.5), 0.1), prof: "std", sd: [] };
    if (r() < 0.08) w.A = rd(1443.4 + 0.8 * r(), 0.1);
    for (let s = 0; s < 2; s++) w.sd.push({ Dt: rd(Dt + clamp(0.15 * r.g(), -0.3, 0.3), 0.01), Tt0: 0, tf: 33, ho: 0, qR: 10.5, flat: 0, fa: r() * TAU, n: clamp(r.g(), -2, 2) });
    w.sd.forEach((q) => { q.Tt0 = WH.Tt0 - (WH.D0 - q.Dt) / 2; });
    if (r() < 0.25) w.sd[r() < 0.5 ? 0 : 1].flat = rd(0.3 + 1.1 * r(), 0.05);
    ws.push(w);
  }
  const mx = Math.max(...ws.map((w) => Math.max(...w.rf))), run = Math.round(clamp(10 * (8.4 + 1.2 * r()) / mx, 35, 150)), odo = Math.round(320 + 380 * r());
  ws.forEach((w) => { w.run = run; w.sd.forEach((q, s) => { const wf = w.rf[s] * run / 10; q.ho = clamp(w.rh * run / 10 * (1 + 0.05 * q.n), 0, 12); q.tf = clamp(33 - wf, 20, 33); q.qR = clamp(10.5 - 0.45 * wf + 0.15 * q.n, 4, 11); }); });
  return { ws, run, odo };
}
const whD = (q) => q.Dt - 2 * q.ho; // хэмжих диаметр (өнхрөх тойрогт)
const whTt = (q) => q.Tt0 - q.ho;
// профилийн хөндлөн огтлол (мм): a — дотор нүүрнээс, r — суурь өнхрөх тойргоос (дээш +)
function whProfile(q) {
  const tf = q.tf, qR = q.qR, ho = q.ho, Tt = q.Tt0, top = Math.min(16, tf - qR - 1.5), pts = [[0, -Tt], [0, 8], [1.5, 17], [4.5, 24], [9, 27.4], [12, 28], [Math.max(12.5, top), 27.6], [tf - qR, 26], [tf, 10], [tf + 3.5, 4], [tf + 8, 1.6]];
  const bump = (a) => Math.abs(a - 70) < 45 ? Math.cos((a - 70) / 45 * Math.PI / 2) ** 2 : 0;
  for (let a = Math.max(45, tf + 12); a <= 110; a += 5) pts.push([a, (70 - a) * 0.05 - ho * bump(a)]);
  pts.push([122, -2 - 12 / 7], [135, -2 - 25 / 7], [140, -8], [140, -Tt], [0, -Tt]);
  return pts;
}
M.wheel = (X) => {
  const P = X.p, low = isLow();
  let seed = newSeed(), LC = whLoco(seed), meas = {}, verd = {}, est = {}, plan = null, job = null, nzc = 0, spin = 0, last = null;
  const g8 = gate(8);
  const SC = WH.SC, curW = () => clamp(Math.round(fin(+P.ws, 1)) - 1, 0, 5), curS = () => P.side === "R" ? 1 : 0, sgn = (s) => s ? 1 : -1;
  /* ---- 3D: дугуй зорох суурь машин, дугуйн хос, шаблонууд, профилийн самбар ---- */
  const base = X.add(X.box(8.2, 0.55, 2.6, "#334155", { m: 0.35, r: 0.5 }), 0, 0, 0);
  X.tag(base, "Дугуй зорох суурь машин (КЖ-20 төрлийн, нүхэн дээрх): дугуйн хосыг зүтгүүрээс буулгалгүй зорно");
  X.add(X.box(8.2, 0.06, 0.08, "#facc15"), 0, 0.55, 1.3);
  const rollers = inst(X, new T.CylinderGeometry(0.26, 0.26, 0.55, 22), X.mat("#9ca3af", { m: 0.85, r: 0.25 }), [-1, 1].flatMap((s) => [[s * 2.63, 0.97, 0.95, 1, 1, 1, 0, 0, Math.PI / 2], [s * 2.63, 0.97, -0.95, 1, 1, 1, 0, 0, Math.PI / 2]]));
  X.tag(rollers, "Хөтлөх булнууд: дугуйг өнхрөх гадаргуугаар нь эргүүлнэ (зорох, хавтгайрал хайх үед)");
  const yC = 0.62 + 0.26 + 1.78; // тэнхлэгийн өндөр (дм)
  const WS = new T.Group(); X.add(WS, 0, yC, 0);
  const axle = cylX(X, 0.33, 7.0, "#94a3b8", { m: 0.85, r: 0.3 }); WS.add(axle); X.tag(axle, "Дугуйн хосын тэнхлэг (РУ1Ш-ийн зарчим): бандажтай дугуйн төв ба шүдлэг дугуй тэнхлэгт шахагдан суусан");
  const gear = cylX(X, 1.05, 0.22, "#78716c", { m: 0.7, r: 0.4 }); gear.position.x = -1.6; WS.add(gear); X.tag(gear, "Зүтгэлтийн шүдлэг дугуй (ТЭД-ээс арааны дамжуулга)");
  const tedM = X.add(X.rbox(2.0, 1.3, 1.1, 0.1, "#1f2937", { r: 0.5 }), -0.5, yC - 0.65, -1.0); X.tag(tedM, "Тэнхлэгт өлгөсөн зүтгэх цахилгаан мотор (ЭД-118 төрлийн)");
  [-1, 1].forEach((s) => { const bx = X.rbox(0.6, 0.9, 0.9, 0.08, "#475569", { m: 0.4 }); bx.position.set(s * 3.3, -0.45, 0); WS.add(bx); });
  const wheelM = own(X, "#9ca3af", { m: 0.85, r: 0.28, side: true }), wheels = [null, null], centers = [];
  for (let s = 0; s < 2; s++) {
    const cm = cylX(X, 1, 0.35, "#6b7280", { m: 0.6, r: 0.4, seg: 40 }); WS.add(cm); centers.push(cm);
    const hub = cylX(X, 0.6, 0.55, "#57534e", { m: 0.6, r: 0.45 }); hub.position.x = sgn(s) * 2.6; WS.add(hub);
  }
  const flatM = X.mat("#1c1917", { r: 0.9 }), flats = [0, 1].map(() => { const f = X.box(0.16, 0.02, 0.3, flatM); WS.add(f); return f; });
  function buildWheels() {
    const w = LC.ws[curW()];
    for (let s = 0; s < 2; s++) {
      const q = w.sd[s], R = q.Dt / 2, pts = whProfile(q).map(([a, r]) => new T.Vector2(Math.max(0.01, (R + r) * SC), a * SC));
      if (wheels[s]) { WS.remove(wheels[s]); wheels[s].geometry.dispose(); }
      const m = new T.Mesh(new T.LatheGeometry(pts, 72), wheelM); m.rotation.z = s ? -Math.PI / 2 : Math.PI / 2; m.position.x = sgn(s) * 720 * SC; WS.add(m); wheels[s] = m;
      X.tag(m, `${s ? "Баруун" : "Зүүн"} дугуй (бандажтай) — дарж хэмжих талыг сонгоно`, () => { X.setParam("side", s ? "R" : "L"); snapTool(); drawBoard(); X.sync(); });
      const cr = (R - q.Tt0) * SC; centers[s].scale.set(cr, 1, cr); centers[s].position.x = sgn(s) * (720 + 75) * SC;
      flats[s].visible = q.flat > 0.05; flats[s].position.set(sgn(s) * (720 + 70) * SC, Math.cos(q.fa) * (R * SC - 0.005), Math.sin(q.fa) * (R * SC - 0.005)); flats[s].rotation.x = q.fa;
    }
  }
  // зорох багаж (тал бүрт), үртэс
  const posts = [0, 1].map((s) => { const g = new T.Group(); X.add(g, sgn(s) * 2.63, yC, 1.95); g.add(at(X.box(0.5, 0.35, 0.8, "#0f766e", { m: 0.4 }), 0, -0.18, 0.2)); const tip = X.box(0.08, 0.08, 0.35, "#fbbf24", { m: 0.7, r: 0.3 }); tip.position.set(0, -0.04, -0.2); g.add(tip); X.tag(g, "Суппорт ба зорох хутга (хатуу хайлш): профилийн хуулбараар (CNC) өнхрөх гадаргуу ба хярыг зорно"); return g; });
  const chips = ptsys(X, low ? 300 : 800, { scale: 420 }), chAge = new Float32Array(chips.n).fill(99), chV = new Float32Array(chips.n * 3), cr2 = rng(5);
  // шаблонууд (сонгосон багаж л харагдана, сонгосон дугуйд «snap»)
  const tools = {}, tmat = X.mat("#e5e7eb", { m: 0.8, r: 0.3 }), tdark = X.mat("#334155", { m: 0.5 });
  { const g = new T.Group(); g.add(at(new T.Mesh(new T.BoxGeometry(0.75, 0.06, 0.03), tmat), 0, 0.12, 0)); g.add(at(new T.Mesh(new T.BoxGeometry(0.06, 0.32, 0.03), tmat), -0.36, 0, 0)); g.add(at(new T.Mesh(new T.BoxGeometry(0.04, 0.2, 0.035), tdark), 0.05, 0.02, 0)); g.add(at(new T.Mesh(new T.BoxGeometry(0.04, 0.2, 0.035), X.mat("#dc2626")), 0.22, 0.02, 0)); tools.abs = g; }
  { const g = new T.Group(); g.add(at(new T.Mesh(new T.BoxGeometry(0.4, 0.28, 0.025), tmat), 0, 0, 0)); g.add(at(new T.Mesh(new T.BoxGeometry(0.03, 0.18, 0.03), X.mat("#dc2626")), 0.08, -0.02, 0)); tools.qr = g; }
  { const g = new T.Group(); g.add(at(new T.Mesh(new T.BoxGeometry(0.05, 0.5, 0.05), tmat), 0, 0, 0)); g.add(at(new T.Mesh(new T.BoxGeometry(0.22, 0.05, 0.05), tmat), 0.11, 0.24, 0)); g.add(at(new T.Mesh(new T.BoxGeometry(0.22, 0.05, 0.05), tmat), 0.11, -0.24, 0)); tools.tt = g; }
  { const g = new T.Group(), tor = new T.Mesh(new T.TorusGeometry(1, 0.03, 8, 40, Math.PI), tmat); tor.rotation.y = Math.PI / 2; g.add(tor); g.add(at(new T.Mesh(new T.BoxGeometry(0.1, 0.18, 0.12), tdark), 0, 1, 0)); tools.dia = g; tools.dia.userData.tor = tor; }
  { const g = new T.Group(); g.add(at(new T.Mesh(new T.BoxGeometry(0.2, 0.12, 0.4), tdark), 0, 0.06, 0)); const d = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.03, 20), X.mat("#f8fafc")); d.position.y = 0.14; g.add(d); tools.flat = g; }
  { const g = new T.Group(); g.add(cylX(X, 0.03, 1440 * SC, "#e5e7eb", { m: 0.8 })); g.add(at(cylX(X, 0.06, 0.25, "#334155"), 0.4, 0, 0)); tools.a = g; }
  Object.entries(tools).forEach(([k, g]) => { g.visible = false; X.add(g, 0, yC, 0); X.tag(g, WH_TOOL[k]); });
  const tgt = new T.Vector3();
  function snapTool() {
    const k = WH_TOOL[P.tool] ? P.tool : "abs", s = curS(), w = LC.ws[curW()], q = w.sd[s], R = q.Dt / 2 * SC, xi = sgn(s) * 720 * SC, xo = sgn(s) * (720 + 140) * SC;
    for (const [kk, g] of Object.entries(tools)) g.visible = kk === k;
    const g = tools[k]; g.rotation.set(0, 0, 0); g.scale.set(1, 1, 1);
    if (k === "abs") { tgt.set(xi + sgn(s) * 0.3, yC + R + 28 * SC - 0.05, 0.02); g.scale.x = s ? 1 : -1; }
    else if (k === "qr") { tgt.set(xi + sgn(s) * 0.12, yC + R + 0.07, 0.02); g.scale.x = s ? 1 : -1; }
    else if (k === "tt") { tgt.set(xo + sgn(s) * 0.04, yC + R - q.Tt0 * SC / 2, 0); g.scale.x = s ? 1 : -1; }
    else if (k === "dia") { tgt.set(sgn(s) * (720 + 70) * SC, yC, 0); const rr = R + 0.12; g.children[0].scale.set(rr, rr, 1); g.children[1].position.y = rr; }
    else if (k === "flat") tgt.set(sgn(s) * (720 + 70) * SC, yC + R, 0);
    else tgt.set(0, yC + R - 0.55, 0.15);
    g.userData.tgt = tgt.clone();
  }
  const brd = board(X, 7.4, 4.4, 1024, { bg: "#0b1220" }); brd.mesh.position.set(0, 6.3, -2.8); X.g.add(brd.mesh);
  const hmi = X.screen(1.9, 1.05, { px: 480, bg: "#08131f", fg: "#7dd3fc" }); hmi.mesh.position.set(4.6, 1.6, 1.35); hmi.mesh.rotation.y = -0.4; X.g.add(hmi.mesh);
  X.add(X.box(0.4, 1.1, 0.3, "#1f2937"), 4.7, 0, 1.2);
  X.tag(hmi.mesh, "Суурь машины CNC пульт: профиль, зорох гүн, явц");
  /* ---- хэмжилт, дүгнэлт ---- */
  const key = (i, s) => `${i}:${s}`;
  const mOf = (i, s) => meas[key(i, s)] || (meas[key(i, s)] = {});
  function noise() { return rng(seed ^ (++nzc * 2246822519)).g(); }
  function measure(k, i, s, silent) {
    const w = LC.ws[i], q = w.sd[s], m = mOf(i, s), L2 = WH.lim, out = [];
    if (k === "abs") { m.tf = rd(q.tf + 0.08 * noise(), 0.1); m.ho = rd(Math.max(0, q.ho + 0.08 * noise()), 0.1); m.hf = rd(WH.h0 + m.ho, 0.1); out.push(["Хярын зузаан", m.tf, `${L2.tf[0]}…${L2.tf[1]}`, m.tf < L2.tf[0] || m.tf > L2.tf[1]], ["Хярын өндөр (прокат)", `${m.hf} (${m.ho})`, `прокат ≤ ${L2.ho}`, m.ho > L2.ho]); }
    else if (k === "qr") { m.qR = rd(q.qR + 0.08 * noise(), 0.1); out.push(["qR (эгц байдал)", m.qR, `≥ ${L2.qR}`, m.qR < L2.qR]); }
    else if (k === "tt") { m.Tt = rd(whTt(q) + 0.15 * noise(), 0.5); out.push(["Бандажийн зузаан", m.Tt, `≥ ${L2.Tt}`, m.Tt < L2.Tt]); }
    else if (k === "dia") { m.D = rd(whD(q) + 0.06 * noise(), 0.1); out.push(["Диаметр (өнхрөх тойрог)", m.D, "тэрэгт ≤ 8 зөрүү", false]); }
    else if (k === "flat") { m.flat = rd(Math.max(0, q.flat + 0.03 * noise()), 0.05); spin = 2.5; out.push(["Хавтгайрал (ползун)", m.flat, `≤ ${L2.flat}`, m.flat > L2.flat]); }
    else if (k === "a") { const A = rd(w.A + 0.12 * noise(), 0.5); mOf(i, 0).A = A; mOf(i, 1).A = A; out.push(["Дотор нүүрний зай", A, `${L2.A[0]}…${L2.A[1]}`, A < L2.A[0] || A > L2.A[1]]); }
    for (const [n, v, lim, bad] of out) X.row([`№${i + 1}`, k === "a" ? "хос" : s ? "баруун" : "зүүн", n, v, lim, bad ? "ХЯЗГААРААС ГАРСАН" : "хэвийн"]);
    if (!silent) { X.step(0); last = { k, i, s }; drawBoard(); }
  }
  function measAll() { const i = curW(); for (let s = 0; s < 2; s++) for (const k of ["abs", "qr", "tt", "dia", "flat"]) measure(k, i, s, true); measure("a", i, 0, true); X.step(0); X.note(`Дугуйн хос №${i + 1}: 2 талд 5 багажаар + штихмасаар хэмжив`); drawBoard(); replot(); }
  function evalWs(i, quiet) {
    const L2 = WH.lim, m = [mOf(i, 0), mOf(i, 1)];
    const need = ["tf", "ho", "qR", "Tt", "D"].filter((f) => m[0][f] == null || m[1][f] == null);
    if (need.length || m[0].A == null) { if (!quiet) X.note(`№${i + 1}: хоёр талд хяр, qR, бандаж, диаметр ба штихмасаар хэмжсэн байх ёстой (дутуу: ${need.join(", ") || "A"})`, true); return null; }
    const R = [], fix = [], crit = [], w = LC.ws[i];
    for (let s = 0; s < 2; s++) { const q = m[s], sn = s ? "баруун" : "зүүн";
      if (q.tf < L2.tf[0]) fix.push(`${sn}: хяр нимгэрсэн ${q.tf} мм`); if (q.ho > L2.ho) fix.push(`${sn}: прокат ${q.ho} мм`); if (q.qR < L2.qR) fix.push(`${sn}: эгц хяр qR ${q.qR}`);
      if (q.flat != null && q.flat > L2.flat) fix.push(`${sn}: хавтгайрал ${q.flat} мм`); if (q.Tt < L2.Tt) crit.push(`${sn}: бандаж ${q.Tt} мм < ${L2.Tt}`); }
    const dD = Math.abs(m[0].D - m[1].D); if (dD > L2.d1op) fix.push(`нэг хосын диаметрийн зөрүү ${nf(dD, 1)} мм`);
    if (m[0].A < L2.A[0] || m[0].A > L2.A[1]) crit.push(`дотор нүүрний зай ${m[0].A} мм`);
    // элэгдлийн хурд (мм/10⁴ км) — сүүлийн зорлогоос хойших гүйлтээр
    const t0 = WH_PROF[w.prof]?.[1] ?? 33, run = Math.max(1, w.run);
    if (w.run > 5) est[i] = { rf: Math.max(...[0, 1].map((s) => (t0 - m[s].tf) / run * 10)), rh: Math.max(m[0].ho, m[1].ho) / run * 10, run };
    const v = crit.length ? "crit" : fix.length ? "turn" : "ok"; verd[i] = v; R.push(...crit, ...fix);
    if (!quiet) {
      X.step(1);
      X.row([`№${i + 1}`, "хос", "ДҮГНЭЛТ", v === "ok" ? "тэнцэнэ" : v === "turn" ? "зорох" : "засварт", "—", R.join("; ") || "бүх үзүүлэлт хязгаарт"]);
      const e = est[i];
      X.result(`<b>Дугуйн хос №${i + 1}</b> (сүүлийн зорлогоос ${w.run} мянган км): ` + (v === "ok" ? '<b style="color:#15803d">ашиглалтад тэнцэнэ</b>' : v === "turn" ? '<b style="color:#c2410c">зорох шаардлагатай</b>' : '<b style="color:#b91c1c">засварт — бандаж солих / хос дахин угсрах</b> (зорлогоор засахгүй)') +
        (R.length ? `: ${esc(R.join("; "))}. ` : ". ") + (e ? `Элэгдлийн хурд: хяр ${nf(e.rf, 2)} мм/10⁴ км, прокат ${nf(e.rh, 2)} мм/10⁴ км. ` : "") + `Нэг хосын диаметрийн зөрүү ${nf(dD, 1)} мм (≤ ${L2.d1op} ашиглалтад).`);
      drawBoard(); replot();
    }
    return v;
  }
  function planCut(i, quiet) {
    if (!verd[i] && !evalWs(i, true)) { if (!quiet) X.note("Эхлээд энэ хосыг бүрэн хэмжиж дүгнэ", true); return null; }
    const m = [mOf(i, 0), mOf(i, 1)], pr = WH_PROF[P.prof] || WH_PROF.std, al = num(P.allow, 0.5, 3, 1), k = WH.k;
    const c = [0, 1].map((s) => { const q = m[s]; return Math.max(q.ho + al, Math.max(0, pr[1] - q.tf) * k + al, (q.flat || 0) + al); });
    const Dref = [0, 1].map((s) => m[s].D + 2 * m[s].ho), Dn = Math.min(Dref[0] - 2 * c[0], Dref[1] - 2 * c[1]);
    const cf = [0, 1].map((s) => (Dref[s] - Dn) / 2), Tn = [0, 1].map((s) => m[s].Tt + m[s].ho - cf[s]), dep = [0, 1].map((s) => cf[s] - m[s].ho);
    const ok = Tn.every((t) => t >= WH.lim.Tt) && m[0].A >= WH.lim.A[0] && m[0].A <= WH.lim.A[1];
    const p = { i, prof: P.prof in WH_PROF ? P.prof : "std", al, c: cf, dep, Dn, Tn, ok, dD: [0, 1].map((s) => m[s].D - Dn) };
    if (!quiet) {
      plan = p; X.step(2);
      X.row([`№${i + 1}`, "хос", "Зорлогын төлөвлөгөө", `D ${nf(Dn, 1)} мм`, `бандаж ≥ ${WH.lim.Tt}`, `гүн З/Б ${nf(dep[0], 1)}/${nf(dep[1], 1)} мм, ΔD ${nf(p.dD[0], 1)}/${nf(p.dD[1], 1)} мм, бандаж ${nf(Tn[0], 1)}/${nf(Tn[1], 1)} мм${ok ? "" : " — ЗОРОХ БОЛОМЖГҮЙ"}`]);
      X.result(`<b>Зорлогын төлөвлөгөө — №${i + 1}</b>, профиль «${esc(pr[0])}», нэмэлт нөөц ${al} мм. Шаардлагатай радиал зорлого (суурь профилоос): Δr = max(прокат + δ; (t_зорилт − t_хяр)·k + δ; ползун + δ), k = ${k} ⇒ ` +
        `зүүн ${nf(c[0], 1)}, баруун ${nf(c[1], 1)} мм; нэг хосын диаметрийг тэнцүүлэхэд (≤ ${WH.lim.d1} мм) <b>D_шинэ = ${nf(Dn, 1)} мм</b>, одоогийн гадаргаас зорох гүн ${nf(dep[0], 1)} / ${nf(dep[1], 1)} мм, ` +
        `диаметрийн алдагдал ΔD = ${nf(p.dD[0], 1)} / ${nf(p.dD[1], 1)} мм; үлдэх бандаж <b>${nf(Tn[0], 1)} / ${nf(Tn[1], 1)} мм</b> ` + (ok ? '<b style="color:#15803d">— зорж болно</b>.' : '<b style="color:#b91c1c">— хязгаараас бага: бандаж солих (эсвэл дотор нүүрний зай буруу)</b>.') +
        ` Хярын 1 мм-ийг сэргээх нь ≈ ${nf(2 * k, 1)} мм диаметр «идэнэ» — нимгэрүүлсэн хярын профиль бандажийн нөөцийг хэмнэнэ.`);
      drawBoard();
    }
    return p;
  }
  function startTurn() {
    if (job) return; const i = curW(), p = plan && plan.i === i ? plan : planCut(i, false); if (!p) return;
    if (!p.ok) { X.note("Бандажийн нөөц хүрэлцэхгүй — зорохгүй, бандаж солих шийдвэр гарга", true); return; }
    job = { t: 0, dur: 4, p }; X.note(`№${i + 1}: зорж байна (${nf(Math.max(...p.dep), 1)} мм гүн, 2–3 нэвтрэлт)`);
  }
  function finishTurn() {
    const p = job.p, w = LC.ws[p.i], pr = WH_PROF[p.prof]; job = null;
    w.sd.forEach((q, s) => { q.Tt0 = p.Tn[s]; q.Dt = p.Dn; q.tf = pr[1]; q.qR = pr[2]; q.ho = 0; q.flat = 0; });
    w.prof = p.prof; w.run = 0; delete meas[key(p.i, 0)]; delete meas[key(p.i, 1)]; verd[p.i] = undefined; plan = null; X.step(3);
    X.row([`№${p.i + 1}`, "хос", "ЗОРСОН", `D ${nf(p.Dn, 1)} мм`, pr[0], `бандаж ${nf(p.Tn[0], 1)}/${nf(p.Tn[1], 1)} мм — дахин хэмжиж баталгаажуул`]);
    buildWheels(); snapTool(); drawBoard(); replot();
  }
  function bogieCheck() {
    const Dm = LC.ws.map((w, i) => { const a = mOf(i, 0).D, b = mOf(i, 1).D; return a != null && b != null ? (a + b) / 2 : null; });
    if (Dm.some((d) => d == null)) { X.note(`Бүх 6 хосын диаметрийг (2 талд) хэмжсэн байх ёстой — дутуу: ${Dm.map((d, i) => d == null ? `№${i + 1}` : "").filter(Boolean).join(", ")}`, true); return; }
    const b1 = Dm.slice(0, 3), b2 = Dm.slice(3), d1 = Math.max(...b1) - Math.min(...b1), d2 = Math.max(...b2) - Math.min(...b2), dl = Math.max(...Dm) - Math.min(...Dm), L2 = WH.lim;
    const ok = d1 <= L2.dBog && d2 <= L2.dBog && dl <= L2.dLoco; X.step(4);
    X.row(["1–6", "тэрэг", "Диаметрийн зөрүү", `${nf(d1, 1)} / ${nf(d2, 1)} / ${nf(dl, 1)}`, `≤ ${L2.dBog} / ${L2.dBog} / ${L2.dLoco}`, ok ? "хэвийн" : "ЗӨРҮҮ ИХ — бусад хосыг тааруулж зорно"]);
    X.result(`<b>Тэрэгний диаметрийн зөрүү</b>: 1-р тэрэг (№1–3) ${nf(d1, 1)} мм, 2-р тэрэг (№4–6) ${nf(d2, 1)} мм, зүтгүүрт ${nf(dl, 1)} мм (хязгаар ${L2.dBog} / ${L2.dLoco} мм, сургалтын). ` +
      (ok ? '<b style="color:#15803d">Хэвийн</b> — нэг тэрэгний ТЭД-үүд ачааллыг жигд хуваана.' : '<b style="color:#b91c1c">Зөрүү их</b>: жижиг диаметртэй хосын ТЭД бага ачаалал авч, том диаметртэй нь хэт ачаалагдана (зэрэгцээ холболтод) — нэг тэрэгний бусад хосыг ижил диаметрт зорно.'));
    X.setParam("chart", "dia"); replot();
  }
  // элэгдлийн прогноз: ТР-1 (50 мянган км) бүрд үзлэг, хязгаарт хүрэхээс өмнөх ТР-д зорно, бандаж ≥ 40 мм хүртэл
  function life(i, prof) {
    const e = est[i]; if (!e) return null; const w = LC.ws[i], m = [mOf(i, 0), mOf(i, 1)], pr = WH_PROF[prof], al = num(P.allow, 0.5, 3, 1);
    let tf = Math.min(m[0].tf ?? 33, m[1].tf ?? 33), ho = Math.max(m[0].ho ?? 0, m[1].ho ?? 0), qR = Math.min(m[0].qR ?? 10.5, m[1].qR ?? 10.5), Tt0 = Math.min((m[0].Tt ?? 60) + ho, (m[1].Tt ?? 60) + ho), Lk = 0, odo = LC.odo, n = 0, first = null, lim0 = "";
    const pts = [[0, tf, ho, Tt0 - ho]], rf = Math.max(e.rf, 0.2), rh = Math.max(e.rh, 0.1);
    for (let cyc = 0; cyc < 25; cyc++) {
      const Lf = (tf - WH.lim.tf[0]) / rf * 10, Lh = (WH.lim.ho - ho) / rh * 10, Lq = (qR - WH.lim.qR) / (0.45 * rf) * 10, Lm = Math.max(0, Math.min(Lf, Lh, Lq));
      const lim = Lm === Lf ? "хярын зузаан" : Lm === Lh ? "прокат" : "qR";
      const nextTR = Math.floor((odo + Lm) / WH_TR) * WH_TR, Lc = nextTR > odo ? nextTR - odo : Lm, unsched = !(nextTR > odo);
      if (first == null) first = { L: Lc, at: odo + Lc, lim, unsched, now: Lm < 1 };
      Lk += Lc; odo += Lc; tf -= rf * Lc / 10; ho += rh * Lc / 10; qR -= 0.45 * rf * Lc / 10; pts.push([+Lk.toFixed(1), +tf.toFixed(2), +ho.toFixed(2), +(Tt0 - ho).toFixed(2)]);
      const c = Math.max(ho + al, Math.max(0, pr[1] - tf) * WH.k + al);
      if (Tt0 - c < WH.lim.Tt) { lim0 = lim; break; }
      Tt0 -= c; tf = pr[1]; ho = 0; qR = pr[2]; n++; pts.push([+Lk.toFixed(1), tf, 0, +Tt0.toFixed(2)]);
      if (Lc < 1 && cyc > 2) break;
    }
    return { pts, n, L: Lk, first, prof, lim0, w };
  }
  function lifeAll() {
    const ids = [0, 1, 2, 3, 4, 5].filter((i) => est[i]);
    if (!ids.length) { X.note("Үлдэх гүйлтийг тооцоход дор хаяж нэг хосыг хэмжиж дүгнэсэн байх ёстой (элэгдлийн хурдыг гүйлтээс тооцно)", true); return; }
    const lines = [];
    for (const i of ids) {
      const a = life(i, "std"), b = life(i, "thin"), cur = life(i, P.prof in WH_PROF ? P.prof : "std");
      X.row([`№${i + 1}`, "хос", "Үлдэх гүйлт", `${nf(cur.L, 0)} мянган км`, `${cur.n} зорлого`, `дараагийн зорлого: ${cur.first.now ? "ОДОО" : `${cur.first.at} мянган км-т (${cur.first.unsched ? "хуваарьт бус" : "ТР-1"})`} · std ${nf(a.L, 0)} / нимгэн ${nf(b.L, 0)} мянган км`]);
      lines.push(`№${i + 1}: дараагийн зорлого ${cur.first.now ? "<b>одоо</b>" : `${cur.first.at} мянган км-т`} (${esc(cur.first.lim)}), бандаж солих хүртэл <b>${cur.n} зорлого ≈ ${nf(cur.L, 0)} мянган км</b> (стандарт ${nf(a.L, 0)} / нимгэрүүлсэн хяр ${nf(b.L, 0)})`);
    }
    X.step(5); X.setParam("chart", "life"); replot();
    X.result(`<b>Үлдэх гүйлт ба засварын хуваарь</b> (одоогийн гүйлт ${LC.odo} мянган км, ТР-1 — ${WH_TR} мянган км тутам; хязгаарт хүрэхээс өмнөх ТР-1-д зорно): ${lines.join("; ")}. ` +
      `Нимгэрүүлсэн хяртай профиль зорлого бүрийн диаметрийн алдагдлыг ≈ ${nf(3 * WH.k * 2, 0)} мм-ээр багасгах боловч хяр хязгаарт эрт хүрч зорлогын давтамж өснө — нийт гүйлтээр харьцуулж шийдвэрлэнэ (сургалтын загвар).`);
  }
  /* ---- график, самбар ---- */
  function chartFor(t) {
    if (t === "dia") return { x: "Дугуйн хос", y: "D, мм", type: "line", series: [{ n: "D" }], lines: [] };
    return { x: "Гүйлт одооноос, мянган км", y: "мм", type: "line", series: [{ n: "Хярын зузаан", c: "#dc2626" }, { n: "Прокат", c: "#2563eb" }, { n: "Бандажийн зузаан", c: "#16a34a" }], lines: [{ y: WH.lim.tf[0], n: "хяр 25", c: "#dc2626" }, { y: WH.lim.ho, n: "прокат 7", c: "#2563eb" }, { y: WH.lim.Tt, n: "бандаж 40", c: "#16a34a" }] };
  }
  function replot() {
    const t = P.chart || "life"; X.chartCfg(chartFor(t)); X.plotClear();
    if (t === "dia") { const L2 = LC.ws.map((w, i) => { const a = mOf(i, 0).D, b = mOf(i, 1).D; return [`№${i + 1}`, a != null && b != null ? (a + b) / 2 : 0, i < 3 ? "#2563eb" : "#7c3aed"]; }); X.bars(L2); const v = L2.filter((q) => q[1] > 0).map((q) => q[1]); if (v.length) X.chartCfg({ yr: [Math.floor(Math.min(...v) - 15), Math.ceil(Math.max(...v) + 5)] }); return; }
    X.chartCfg({ yr: undefined }); const lf = est[curW()] ? life(curW(), P.prof in WH_PROF ? P.prof : "std") : null; if (!lf) return;
    for (let s = 0; s < 3; s++) X.plotSet(s, lf.pts.map((q) => [q[0], q[s + 1]]));
  }
  function drawBoard() {
    const i = curW(), s = curS(), w = LC.ws[i], q = w.sd[s], m = mOf(i, s), pr = WH_PROF[P.prof] || WH_PROF.std;
    brd.draw((c, W, H) => {
      txt(c, `Дугуйн профиль — хос №${i + 1}, ${s ? "баруун" : "зүүн"} (×6)`, 22, 28, { f: F(28, 800), c: "#fde68a" });
      const ox = 40, oy = 250, k = 5.6, Xp = (a) => ox + a * k, Yp = (r) => oy - r * k;
      for (let a = 0; a <= 140; a += 10) { line2(c, [[Xp(a), Yp(34)], [Xp(a), Yp(-14)]], "#1e293b", 1); if (a % 20 === 0) txt(c, String(a), Xp(a), Yp(-14) + 18, { f: F(16, 700), a: "center", c: "#64748b" }); }
      line2(c, [[Xp(0), Yp(0)], [Xp(140), Yp(0)]], "#334155", 1, [4, 6]); line2(c, [[Xp(70), Yp(34)], [Xp(70), Yp(-14)]], "#475569", 1, [4, 6]); txt(c, "өнхрөх тойрог (70 мм)", Xp(72), Yp(-11), { f: F(16, 700), c: "#64748b" });
      const draw = (pp, col, lw, dash) => line2(c, pp.filter((p) => p[1] > -14).map(([a, r]) => [Xp(a), Yp(r)]), col, lw, dash);
      draw(whProfile({ tf: 33, qR: 10.5, ho: 0, Tt0: 75 }), "#e2e8f0", 2, [8, 6]);
      if (pr[1] !== 33) draw(whProfile({ tf: pr[1], qR: pr[2], ho: 0, Tt0: 75 }), "#4ade80", 2, [3, 5]);
      draw(whProfile(q), "#fb923c", 4);
      if (m.tf != null) { line2(c, [[Xp(0), Yp(10)], [Xp(m.tf), Yp(10)]], "#facc15", 3); txt(c, `t = ${m.tf}`, Xp(m.tf) + 8, Yp(10) - 14, { f: F(20, 800), c: "#facc15" }); txt(c, `h = ${m.hf} (прокат ${m.ho})`, Xp(84), Yp(26), { f: F(20, 800), c: "#facc15" }); }
      if (m.qR != null) { line2(c, [[Xp(q.tf - q.qR), Yp(26)], [Xp(q.tf), Yp(26)]], "#f472b6", 3); txt(c, `qR = ${m.qR}`, Xp(q.tf - q.qR) - 4, Yp(29) - 10, { f: F(20, 800), a: "right", c: "#f472b6" }); }
      txt(c, "— — шинэ (33)", 760, 60, { f: F(18, 700), c: "#e2e8f0" }); if (pr[1] !== 33) txt(c, "· · · засварын (30)", 760, 86, { f: F(18, 700), c: "#4ade80" }); txt(c, "—— одоогийн", 760, 112, { f: F(18, 700), c: "#fb923c" });
      const rows = [[`D ${m.D ?? "—"} мм`, `бандаж ${m.Tt ?? "—"} мм`, `ползун ${m.flat ?? "—"} мм`, `A ${m.A ?? "—"} мм`], [`Гүйлт ${w.run} мянган км`, `профиль: ${WH_PROF[w.prof][0]}`, `хязгаар: хяр ${WH.lim.tf[0]}…${WH.lim.tf[1]}, прокат ≤ ${WH.lim.ho}, qR ≥ ${WH.lim.qR}`]];
      rows.forEach((r, j) => txt(c, r.join("   ·   "), 22, 382 + j * 32, { f: F(20, 700), c: j ? "#94a3b8" : "#e2e8f0" }));
      // 6 хосын схем
      for (let j = 0; j < 6; j++) { const x = 80 + j * 150 + (j >= 3 ? 40 : 0), y = 482, v = verd[j], col = v === "ok" ? "#16a34a" : v === "turn" ? "#f59e0b" : v === "crit" ? "#dc2626" : "#475569";
        c.fillStyle = col; c.beginPath(); c.arc(x, y, 32, 0, TAU); c.fill(); if (j === i) { c.strokeStyle = "#fde68a"; c.lineWidth = 6; c.stroke(); }
        txt(c, `№${j + 1}`, x, y, { f: F(22, 800), a: "center", c: "#fff" }); const d = [mOf(j, 0).D, mOf(j, 1).D]; txt(c, d[0] != null && d[1] != null ? nf((d[0] + d[1]) / 2, 1) : "—", x, y + 52, { f: F(18, 700), a: "center", c: "#cbd5e1" }); }
      txt(c, "1-р тэрэг", 230, 580, { f: F(18, 700), a: "center", c: "#94a3b8" }); txt(c, "2-р тэрэг", 720, 580, { f: F(18, 700), a: "center", c: "#94a3b8" });
    });
  }
  function hmiDraw() {
    const s = job ? [`ЗОРЖ БАЙНА  ${nf(job.t / job.dur * 100, 0)} %`, `гүн ${nf(Math.max(...job.p.dep), 1)} мм`, `D → ${nf(job.p.Dn, 1)} мм`] : plan ? ["ТӨЛӨВЛӨГӨӨ", `№${plan.i + 1}  D → ${nf(plan.Dn, 1)}`, `гүн ${nf(plan.dep[0], 1)}/${nf(plan.dep[1], 1)} мм`] : ["КЖ-20 БЭЛЭН", `хос №${curW() + 1}`, WH_TOOL[P.tool]?.split(" (")[0] || ""];
    const k = s.join("|"); if (k === hmi._k) return; hmi._k = k; hmi.set(s);
  }
  const I = {
    title: "Дугуйн хосын хэмжилт: хяр, прокат, qR, бандаж, хавтгайрал → зорлого ба үлдэх гүйлт",
    goal: "Зүтгүүрийн (2ТЭ116 секц, 6 тэнхлэг) дугуйн хос бүрийг <b>абсолют шаблон, qR-шаблон, бандажийн зузаан хэмжигч, диаметр хэмжигч, ползун хэмжигч, штихмас</b>-аар хэмжиж хязгаартай тулгах; <b>зорох профиль ба гүнийг</b> сонгож (бандажийн нөөц, диаметрийн алдагдал), нэг хос ба тэрэгний <b>диаметрийн зөрүүг</b> шалгах; элэгдлийн хурдаас <b>үлдэх гүйлт</b>-ийг тооцож зорлогыг ТР-1-ийн мөчлөгт уях.",
    kit: ["Дугуй зорох суурь машин (КЖ-20 төрлийн), хөтлөх булнууд, CNC профиль хуулбар", "Абсолют шаблон (хярын зузаан оройгоос 18 мм-т, хярын өндөр/прокат)", "qR-шаблон (хярын босоо огтлол, эгц байдал)", "Бандажийн зузаан хэмжигч, диаметр хэмжигч ИДК (0.1 мм)", "Хавтгайрал (ползун) хэмжигч, штихмас 1440 мм", "Дугуйн хосын бүртгэлийн хуудас (паспорт), сургалтын хязгаарын хүснэгт"],
    theory: "<p><b>Профиль</b> (1520 мм, ГОСТ 11018-ийн зарчим): өнхрөх тойрог дотор нүүрнээс 70 мм-т, гадаргуу 1:20 ба 1:7 налуутай; хяр — зузаан t (оройгоос 18 мм-т), өндөр h = 28 мм + прокат, эгц байдал qR (оройгоос 2 мм доорх цэгээс t-ийн түвшин хүртэлх хэвтээ зай). Элэгдэл: <b>прокат</b> (өнхрөх гадаргуу суух), <b>хярын элэгдэл</b> (муруйд хажуугийн хүч, тэргэнцрийн тэргүүлэх тэнхлэгт их), qR буурах — <b>босоо огтлол</b> (сумаар орох аюул), <b>ползун</b> — дугуй гулсаж хавтгайрсан (цохилт).</p>" +
      "<p><b>Хязгаар</b> (V ≤ 100 км/ц, сургалтын): t = 25…33 мм, прокат ≤ 7 мм, qR ≥ 6.5 мм, бандаж ≥ 40 мм, ползун ≤ 0.7 мм, дотор нүүрний зай 1440 ± 3 мм; диаметрийн зөрүү нэг хос ≤ 0.5 (зорсны дараа) / ≤ 2 мм, тэрэгт ≤ 8 мм, зүтгүүрт ≤ 20 мм.</p>" +
      "<p><b>Зорлого:</b> Δr = max(прокат + δ; (t_зорилт − t)·k + δ; ползун + δ), k ≈ 2.8 — хярын налуу (≈ 70°)-гаас хярын 1 мм-ийг сэргээхэд профилийг радиусаар ≈ 2.8 мм шилжүүлнэ. Хоёр дугуйг ижил диаметрт зорно: D_шинэ = min(D_i^суурь − 2Δr_i); ΔD = D_хэмжсэн − D_шинэ; бандаж_шинэ = бандаж + прокат − Δr ≥ 40 мм. <b>Засварын нимгэрүүлсэн хяр</b> (30 мм) зорлого бүрийн алдагдлыг ≈ 3·k мм-ээр багасгана.</p>" +
      "<p><b>Үлдэх гүйлт:</b> элэгдлийн хурд v_t = (t₀ − t)/L, v_п = прокат/L (мм/10⁴ км); хязгаарт хүрэх L = min((t − 25)/v_t, (7 − прокат)/v_п, (qR − 6.5)/(0.45·v_t)); зорлогыг хязгаараас өмнөх ТР-1 (50 мянган км тутам)-д хийнэ. Бандаж хязгаарт хүрэх хүртэлх зорлогын тоо ба нийт гүйлтээр профилийн стратегийг харьцуулна.</p>",
    safety: "Дугуйн хосыг хэмжихийн өмнө зүтгүүрийг тоормосолж, дугуйн доор тулгуур (башмак) тавьж, хүчний хэлхээг салгана. Зорох суурь машин ажиллаж байхад эргэх дугуй, хөтлөх бул, хутганы бүсэд гар хийхгүй; үртэс (халуун, хурц) — нүдний шил, бээлий. Шаблоныг зөвхөн зогссон дугуйд тавина. Ползун хайхдаа булыг удаан эргэлтээр (≤ 2 эрг/мин) эргүүлнэ. Хязгаараас гарсан дугуйн хостой зүтгүүрийг галт тэрэгт гаргахгүй.",
    steps: ["Сонгосон хосыг 2 талд бүх багажаар хэмж (абсолют шаблон, qR, бандаж, диаметр, ползун, штихмас)", "Хязгаартай тулгаж дүгнэ: тэнцэнэ / зорох / засварт", "Зорох профиль ба нөөцийг сонгож зорлогын гүн, D_шинэ, бандажийн нөөцийг тооцоол", "Зорж, дахин хэмжиж баталгаажуул", "6 хосын диаметрийг хэмжиж тэрэг ба зүтгүүрийн зөрүүг шалга", "Элэгдлийн хурдаас үлдэх гүйлтийг тооцож зорлогыг ТР-1-д уя, профилийн стратеги харьцуул"],
    params: [
      { k: "ws", n: "Дугуйн хос №", min: 1, max: 6, step: 1, v: 1 },
      { k: "side", n: "Тал", opts: [["L", "Зүүн дугуй"], ["R", "Баруун дугуй"]], v: "L" },
      { k: "tool", n: "Хэмжих багаж", opts: Object.entries(WH_TOOL), v: "abs" },
      { k: "prof", n: "Зорох профиль", opts: Object.entries(WH_PROF).map(([k, v]) => [k, v[0]]), v: "std" },
      { k: "allow", n: "Зорлогын нэмэлт нөөц δ", u: "мм", min: 0.5, max: 3, step: 0.1, v: 1 },
      { k: "chart", n: "График", opts: [["life", "Элэгдлийн прогноз (сонгосон хос)"], ["dia", "Диаметр — хос бүрээр"]], v: "life" },
    ],
    actions: [{ k: "meas", n: "Хэмжих (сонгосон багаж)", icon: "rec", pri: true }, { k: "all", n: "Энэ хосыг бүрэн хэмжих", icon: "list" }, { k: "eval", n: "Дүгнэх", icon: "check" },
      { k: "plan", n: "Зорлогын гүн тооцох", icon: "calc" }, { k: "turn", n: "Зорох", icon: "wrench" }, { k: "bog", n: "Тэрэгний диаметр шалгах", icon: "search" },
      { k: "life", n: "Үлдэх гүйлт, хуваарь", icon: "timer" }, { k: "new", n: "Өөр зүтгүүр (seed)", icon: "shuffle" }],
    chart: chartFor("life"),
    cols: ["Хос", "Тал", "Хэмжилт", "Утга, мм", "Хязгаар", "Дүгнэлт"],
    view: { pos: [3.2, 7.0, 13.5], target: [0, 3.7, 0] },
    reset() { meas = {}; verd = {}; est = {}; plan = null; job = null; buildWheels(); snapTool(); for (const g of Object.values(tools)) if (g.userData.tgt) g.position.copy(g.userData.tgt); X.result(null); drawBoard(); replot(); hmiDraw(); },
    onParam(k) {
      if (k === "ws") { if (job) { job = null; } plan = null; buildWheels(); snapTool(); drawBoard(); replot(); return; }
      if (k === "side" || k === "tool") { snapTool(); drawBoard(); return; }
      if (k === "chart") { replot(); return; }
      if (k === "prof" || k === "allow") { plan = null; drawBoard(); replot(); }
    },
    onAction(k) {
      const i = curW(), s = curS();
      if (job && k !== "new") { X.note("Зорлого явагдаж байна — дуустал хүлээ", true); return; }
      if (k === "meas") measure(WH_TOOL[P.tool] ? P.tool : "abs", i, s);
      else if (k === "all") measAll(); else if (k === "eval") evalWs(i); else if (k === "plan") planCut(i); else if (k === "turn") startTurn();
      else if (k === "bog") bogieCheck(); else if (k === "life") lifeAll();
      else if (k === "new") { seed = newSeed(); LC = whLoco(seed); job = null; I.reset(); X.clearRows(); X.note(`Шинэ зүтгүүр (seed ${seed}): гүйлт ${LC.run} мянган км (сүүлийн зорлогоос), нийт ${LC.odo} мянган км`); }
    },
    tick(dt) {
      dt = Math.min(0.05, dt);
      for (const g of Object.values(tools)) if (g.visible && g.userData.tgt) g.position.lerp(g.userData.tgt, Math.min(1, dt * 8));
      if (job) {
        job.t += dt; const f = clamp(job.t / job.dur, 0, 1); WS.rotation.x += 2.2 * dt;
        posts.forEach((g, s) => { g.position.x = sgn(s) * (720 + 140 - 140 * f) * SC; g.position.z = 1.95 - 0.05 * Math.sin(job.t * 30); });
        for (let n = 0; n < (low ? 3 : 8); n++) { const j = Math.floor(cr2() * chips.n); if (chAge[j] < 1.2) continue; chAge[j] = 0; const s = cr2() < 0.5 ? 0 : 1, q = j * 3; chips.pos[q] = posts[s].position.x; chips.pos[q + 1] = yC - 0.05; chips.pos[q + 2] = 1.7; chV[q] = (cr2() - 0.5) * 1.2; chV[q + 1] = 0.6 + cr2(); chV[q + 2] = 0.6 + cr2() * 0.8; const hot = cr2(); chips.pc[q] = 0.35 + 0.5 * hot; chips.pc[q + 1] = 0.3 + 0.2 * hot; chips.pc[q + 2] = 0.55 - 0.3 * hot; }
        if (job.t >= job.dur) finishTurn();
      } else { if (spin > 0) { spin -= dt; WS.rotation.x += 1.2 * dt; } posts.forEach((g, s) => { g.position.x += (sgn(s) * 2.63 - g.position.x) * Math.min(1, dt * 3); g.position.z = 1.95; }); }
      for (let j = 0; j < chips.n; j++) { const q = j * 3; if (chAge[j] < 1.2) { chAge[j] += dt; chV[q + 1] -= 9.8 * 0.3 * dt; chips.pos[q] += chV[q] * dt; chips.pos[q + 1] = Math.max(0.56, chips.pos[q + 1] + chV[q + 1] * dt); chips.pos[q + 2] += chV[q + 2] * dt; chips.al[j] = 0.9 * (1 - chAge[j] / 1.2); chips.sz[j] = 0.05; } else chips.al[j] = 0; }
      chips.upd();
      if (g8(dt)) hmiDraw();
    },
    read() {
      const i = curW(), s = curS(), m = mOf(i, s), w = LC.ws[i];
      return [["Хос · тал", `№${i + 1} · ${s ? "баруун" : "зүүн"}`], ["Гүйлт (зорлогоос / нийт)", `${w.run} / ${LC.odo}`, "мянган км"], ["Хярын зузаан · өндөр", `${m.tf ?? "—"} · ${m.hf ?? "—"}`, "мм"], ["Прокат · qR", `${m.ho ?? "—"} · ${m.qR ?? "—"}`, "мм"],
        ["Бандаж · D", `${m.Tt ?? "—"} · ${m.D ?? "—"}`, "мм"], ["Ползун · A", `${m.flat ?? "—"} · ${m.A ?? "—"}`, "мм"], ["Дүгнэлт", verd[i] === "ok" ? "тэнцэнэ" : verd[i] === "turn" ? "зорох" : verd[i] === "crit" ? "засварт" : "—"], ["Суурь машин", job ? `зорж байна ${nf(job.t / job.dur * 100, 0)} %` : "бэлэн"]];
    },
    busy: () => !!job,
    snap: () => ({ seed, meas, verd, est, ws: LC.ws.map((w) => ({ run: w.run, prof: w.prof, sd: w.sd.map((q) => ({ Dt: q.Dt, Tt0: q.Tt0, tf: q.tf, ho: q.ho, qR: q.qR, flat: q.flat })) })) }),
    load(s) {
      if (!s || !Number.isFinite(+s.seed)) return; seed = +s.seed >>> 0; LC = whLoco(seed);
      if (Array.isArray(s.ws)) s.ws.slice(0, 6).forEach((o, i) => { if (!o || typeof o !== "object") return; const w = LC.ws[i]; w.run = num(o.run, 0, 500, w.run); w.prof = WH_PROF[o.prof] ? o.prof : "std";
        if (Array.isArray(o.sd)) o.sd.slice(0, 2).forEach((q, k) => { if (!q || typeof q !== "object") return; const d = w.sd[k]; d.Dt = num(q.Dt, 850, 1060, d.Dt); d.Tt0 = num(q.Tt0, 20, 80, d.Tt0); d.tf = num(q.tf, 15, 36, d.tf); d.ho = num(q.ho, 0, 15, d.ho); d.qR = num(q.qR, 2, 12, d.qR); d.flat = num(q.flat, 0, 5, d.flat); }); });
      meas = {}; if (s.meas && typeof s.meas === "object") for (const [k2, o] of Object.entries(s.meas)) { if (!/^[0-5]:[01]$/.test(k2) || !o || typeof o !== "object") continue; const q = {}; for (const [f, a, b] of [["tf", 0, 50], ["ho", 0, 20], ["hf", 0, 60], ["qR", 0, 20], ["Tt", 0, 100], ["D", 0, 1200], ["flat", 0, 10], ["A", 1400, 1480]]) if (o[f] != null && Number.isFinite(+o[f])) q[f] = clamp(+o[f], a, b); meas[k2] = q; }
      verd = {}; if (s.verd && typeof s.verd === "object") for (let i = 0; i < 6; i++) if (["ok", "turn", "crit"].includes(s.verd[i])) verd[i] = s.verd[i];
      est = {}; if (s.est && typeof s.est === "object") for (let i = 0; i < 6; i++) { const e = s.est[i]; if (e && typeof e === "object") est[i] = { rf: num(e.rf, 0, 20, 1), rh: num(e.rh, 0, 20, 0.5), run: num(e.run, 1, 500, 50) }; }
      plan = null; job = null; buildWheels(); snapTool(); drawBoard(); replot();
    },
    dispose() { wheels.forEach((m) => m?.geometry.dispose()); },
  };
  return I;
};

/* ======================= trac — барьцалдалт, эсэргүүцэл, жингийн норм, тэнцвэрийн хурд ======================= */
// секцийн тоогоор (СМЕ — олон нэгжийн удирдлага) зүтгүүрийн үзүүлэлтийг масштаблана
function locN(key, nsec) { const b = LOC[key] || LOC.te116, f = Math.max(1, nsec) / b.sec; if (f === 1) return b; return Object.assign({}, b, { P: b.P * f, ax: b.ax * f, Fkr: b.Fkr * f, Ftr: b.Ftr * f, Pd: b.Pd * f, len: b.len * f, K: b.K * f, gx: b.gx * f, aux: b.aux * f, sec: nsec, n: `${b.sh} × ${nsec} секц` }); }
function tracCtx(P) {
  const nsec = clamp(Math.round(fin(+P.sec, 2)), 1, 3), key = LOC_D.includes(P.loco) ? P.loco : "te116", Lc = locN(key, key === "tem2" ? Math.min(nsec, 2) : nsec);
  const Wg = WAG[P.wag] || WAG.gon, nW = clamp(Math.round(fin(+P.nW, 45)), 0, 120), C = { Lc, Wg, nW, Q: nW * Wg.q, cwr: !!P.cwr, m: Lc.P + nW * Wg.q };
  const rail = RAIL[P.rail] ? P.rail : "dry", R = clamp(fin(+P.R, 0), 0, 2000);
  return Object.assign(C, { i: num(P.i, -12, 20, 9), R, rail, kr: RAIL[rail][1], kc: psiCurve(R), ist: num(P.ist, 0, 6, 2), lpp: num(P.lpp, 500, 1500, 850), q0w: Wg.q / Wg.ax });
}
const psiEff = (C, v, sand) => psiOf(C.Lc, v) * C.kc * (sand ? Math.min(1.15, C.kr + 0.25) : C.kr);
const Fadh = (C, v, sand) => psiEff(C, v, sand) * C.Lc.P * GW; // кН
// галт тэрэгний бүрэн эсэргүүцэл (кН), v < 1 км/ц үед хөдлөх эсэргүүцэл
function Wtot(C, v, i) {
  const ie = i + wCurve(C.R), st = v < 1;
  const w = st ? (C.Lc.P * wStart(C.Lc.P / C.Lc.ax) + C.Q * wStart(C.q0w)) : C.Lc.P * wLoco(v, C.cwr) + C.Q * wCar(v, C.Wg, C.cwr);
  return (w + C.m * ie) * GW / 1000;
}
// жингийн норм (ПТР): Q = (F_кр − P(w₀′ + i))/(w₀″ + i) [кгс, т]; хөдлөх ба өртөөний замын уртаар шалгана; 50 т-оор доош бөөрөнхийлнө
function weightNorm(C, i) {
  const Lc = C.Lc, ie = i + wCurve(C.R), vr = Lc.vr, Fc = Math.min(Lc.Fkr, Fadh(C, vr, false)), w1 = wLoco(vr, C.cwr), w2 = wCar(vr, C.Wg, C.cwr);
  const Qr = (kgf(Fc) - Lc.P * (w1 + ie)) / (w2 + ie), Ftr = Math.min(Lc.Ftr, Fadh(C, 0, false)), wtr = wStart(C.q0w), Qs = kgf(Ftr) / (wtr + C.ist) - Lc.P;
  const Ql = (C.lpp - Lc.len - 10) / C.Wg.len * C.Wg.q, Qm = Math.max(0, Math.min(Qr, Qs, Ql)), Q = Math.floor(Qm / 50) * 50;
  return { Qr, Qs, Ql, Q, by: Qm === Qr ? "тооцоот өгсүүр" : Qm === Qs ? "хөдлөх" : "өртөөний замын урт", Fc, Fcl: Fc < Lc.Fkr - 0.5, w1, w2, ie, Ftr, wtr, n: Math.floor(Q / C.Wg.q) };
}
function vEq(C, k, i, sand) { let prev = null; for (let v = 1; v <= C.Lc.vmax; v += 0.5) { const f = Math.min(Fnotch(C.Lc, v, k), Fadh(C, v, sand)) - Wtot(C, v, i); if (prev != null && prev > 0 && f <= 0) return v - 0.5 * f / (f - prev); prev = f; } return prev != null && prev > 0 ? C.Lc.vmax : null; }
M.trac = (X) => {
  const P = X.p, low = isLow();
  let C = null, S = { v: 0, s: 0, F: 0, Fa: 0, W: 0, a: 0, run: false, slip: false, t: 0, nslip: 0, hold: true }, sand = false, recs = [], recK = "", normR = null;
  const g4 = gate(4), g8 = gate(8), EX = 6, KS = 0.25; // босоо масштаб ×6, 1 м = KS дм (1:40)
  /* ---- 3D: налуу зам, галт тэрэг, налуу заагч, шинжийн самбар ---- */
  const SL = new T.Group(); X.add(SL, 3.0, 1.4, 0);
  const bed = X.box(250, 1.4, 1.5, "#78716c", { r: 0.95 }); bed.position.set(-119, -1.4, 0); SL.add(bed); X.tag(bed, "Далан ба балласт (налуугийн босоо масштаб томруулсан)");
  const NSL = 200, slM = X.mat("#5b4636", { r: 0.9 }), sleepers = new T.InstancedMesh(new T.BoxGeometry(0.11, 0.05, 0.68), slM, NSL); SL.add(sleepers);
  [-0.19, 0.19].forEach((z) => { const r = X.box(250, 0.06, 0.05, "#9ca3af", { m: 0.85, r: 0.3 }); r.position.set(-119, 0.05, z); SL.add(r); });
  const TR = new T.Group(); SL.add(TR); // галт тэрэг (зүтгүүр урд, +x чиглэлд явна)
  let LG = null; const dum = new T.Object3D();
  function buildTrain() {
    if (LG) kill(LG.g); const g = new T.Group(); TR.add(g);
    const Lc = C.Lc, ns = Lc.sec, ls = Lc.len / ns * KS, bodyC = C.Lc.sh === "ТЭМ2" ? "#1d4ed8" : "#166534";
    const secs = [];
    for (let j = 0; j < ns; j++) { const x0 = -j * ls - ls / 2, b = X.box(ls * 0.96, 0.95, 0.82, bodyC, { r: 0.5, m: 0.2 }); b.position.set(x0, 0.36, 0); g.add(b); const st = X.box(ls * 0.96, 0.08, 0.84, "#facc15"); st.position.set(x0, 0.72, 0); g.add(st);
      const cb = X.box(0.5, 0.3, 0.84, "#93c5fd", { m: 0.3, r: 0.1 }); cb.position.set(x0 + ls * 0.48 - 0.25 - (Lc.sh === "ТЭМ2" ? ls * 0.7 : 0), 0.98, 0); g.add(cb); secs.push(b); X.tag(b, `${Lc.sh} — секц ${j + 1}: масс ${nf(Lc.P / ns, 0)} т, барьцалдах жин = бүх тэнхлэгийн ачаалал`); }
    const nwh = Lc.ax, whs = new T.InstancedMesh(new T.CylinderGeometry(0.13, 0.13, 0.05, 16), X.mat("#1f2937", { m: 0.7, r: 0.4 }), nwh * 2); g.add(whs);
    const nv = Math.min(C.nW, low ? 40 : 70), wags = new T.InstancedMesh(new T.BoxGeometry(C.Wg.len * KS * 0.94, 0.85, 0.8), own(X, "#ffffff", { r: 0.7, m: 0.15 }), Math.max(1, nv)); wags.count = nv; g.add(wags);
    const wcol = X.col(C.Wg.col), x0w = -ns * ls;
    for (let j = 0; j < nv; j++) { dum.position.set(x0w - (j + 0.5) * C.Wg.len * KS, 0.36 + 0.425, 0); dum.rotation.set(0, 0, 0); dum.scale.set(1, 1, 1); dum.updateMatrix(); wags.setMatrixAt(j, dum.matrix); wags.setColorAt(j, wcol); }
    wags.instanceMatrix.needsUpdate = true; if (wags.instanceColor) wags.instanceColor.needsUpdate = true;
    X.tag(wags, `${C.nW} × ${C.Wg.n} — Q = ${nf(C.Q, 0)} т (InstancedMesh, ${nv} харагдана)`);
    const lamp = X.sphere(0.07, own(X, "#7f1d1d", { e: "#ef4444", ei: 0 })); lamp.position.set(-ls * 0.2, 1.36, 0); g.add(lamp);
    X.tag(lamp, "Хий эргэлтийн (боксование) дохиоллын гэрэл");
    LG = { g, whs, wags, lamp, ls, ns, nwh, x0w }; posWheels(0);
  }
  let wAng = 0;
  function posWheels(dt) {
    if (!LG) return; wAng += (S.v / 3.6) / (1.05 / 2) * (S.slip ? 2.6 : 1) * dt * 0.25; const per = LG.nwh / LG.ns;
    for (let j = 0; j < LG.nwh; j++) { const sec = Math.floor(j / per), a = j % per, bog = a < per / 2 ? 0 : 1, x = -sec * LG.ls - LG.ls * (bog ? 0.72 : 0.28) + (a % (per / 2) - (per / 2 - 1) / 2) * 0.46;
      for (let s = 0; s < 2; s++) { dum.position.set(x, 0.24, s ? 0.22 : -0.22); dum.rotation.set(Math.PI / 2, wAng, 0); dum.scale.set(1, 1, 1); dum.updateMatrix(); LG.whs.setMatrixAt(j * 2 + s, dum.matrix); } }
    LG.whs.instanceMatrix.needsUpdate = true;
  }
  const post = new T.Group(); post.position.set(1.6, 0, 1.0); SL.add(post);
  post.add(X.box(0.08, 1.4, 0.08, "#f8fafc")); const sign = board(X, 1.0, 0.6, 256, { bg: "#f8fafc" }); sign.mesh.position.set(0, 1.55, 0.05); post.add(sign.mesh);
  X.tag(post, "Налуу заагч (уклоноуказатель): налуу ‰ ба элементийн урт; муруйн тэмдэг R");
  const brd = board(X, 7.2, 3.9, 1024, { bg: "#0b1220" }); brd.mesh.position.set(-1.6, 5.7, -3.2); X.g.add(brd.mesh);
  const sandP = ptsys(X, low ? 200 : 500, { scale: 380, parent: SL }), sdAge = new Float32Array(sandP.n).fill(99), sdr = rng(3);
  const lblI = X.label("", [3.2, 3.5, 0]);
  /* ---- загвар ---- */
  const notch = () => Math.round(num(P.thr, 0, 100, 0) / 100 * C.Lc.np);
  function step(h) {
    const k = S.run ? notch() : 0, v = S.v, Fd = Fnotch(C.Lc, v, k), Fa = Fadh(C, v, sand);
    if (!S.slip && Fd > Fa) { S.slip = true; S.nslip++; } else if (S.slip && Fd < 0.92 * Fa) S.slip = false;
    const F = S.slip ? 0.75 * Fa : Fd; S.F += (F - S.F) * Math.min(1, h / 0.8); S.Fa = Fa;
    const W = Wtot(C, v, C.i); S.W = W;
    let a = (S.F - W) / (C.m * 1.06); // м/с²
    if (v <= 0 && a < 0) { a = 0; S.hold = true; } else S.hold = false;
    S.a = a; S.v = clamp(v + a * 3.6 * h, 0, C.Lc.vmax); // уруудаа v_max-аас хэтрэхгүй (тоормосоор барина)
    S.s += S.v / 3.6 * h; S.t += h;
  }
  function setScene() {
    SL.rotation.z = Math.atan(C.i / 1000 * EX); post.rotation.z = -SL.rotation.z;
    sign.draw((c, W, H) => { c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); line2(c, C.i > 0 ? [[20, H - 30], [W - 20, 30]] : C.i < 0 ? [[20, 30], [W - 20, H - 30]] : [[20, H / 2], [W - 20, H / 2]], "#0f172a", 8);
      txt(c, `${C.i}`, W * 0.32, H * 0.3, { f: F(46, 800), a: "center" }); txt(c, "1200", W * 0.7, H * 0.78, { f: F(36, 800), a: "center" }); if (C.R) txt(c, `R ${C.R}`, W * 0.72, H * 0.22, { f: F(30, 800), a: "center", c: "#b91c1c" }); });
    lblI.set(`i = ${C.i} ‰ ${C.R ? `+ муруй R ${C.R} м (${nf(wCurve(C.R), 2)} ‰)` : ""} · босоо масштаб ×${EX}`);
  }
  function apply(full) {
    const old = C; C = tracCtx(P);
    if (full || !old || old.Lc.sh !== C.Lc.sh || old.Lc.sec !== C.Lc.sec || old.nW !== C.nW || old.Wg !== C.Wg) buildTrain();
    setScene(); drawBoard();
  }
  /* ---- шинж, норм ---- */
  function curves() {
    const k = notch() || C.Lc.np, pts = { F: [], Fa: [], Fd: [], W: [] };
    for (let v = 0; v <= C.Lc.vmax; v += 2) { pts.F.push([v, +Fnotch(C.Lc, v, C.Lc.np).toFixed(1)]); pts.Fa.push([v, +Fadh(C, v, sand).toFixed(1)]); pts.Fd.push([v, +Fadh({ ...C, kr: 1, kc: 1 }, v, false).toFixed(1)]); pts.W.push([v, +Wtot(C, Math.max(v, 1), C.i).toFixed(1)]); }
    return { pts, k };
  }
  function replot() {
    const t = P.chart || "Fv";
    if (t === "Fv") { X.chartCfg({ x: "v, км/ц", y: "F, W, кН", type: "line", series: [{ n: "F_к (бүрэн позиц)", c: "#dc2626" }, { n: "F_сц (одоогийн ψ)", c: "#f59e0b" }, { n: "F_сц (хуурай, шулуун)", c: "#94a3b8" }, { n: "W (галт тэрэг, i)", c: "#2563eb" }, { n: "Бүртгэсэн цэг", c: "#16a34a" }], lines: [{ x: C.Lc.vr, n: "v_р", c: "#7c3aed" }], yr: [0, Math.ceil(Math.max(C.Lc.Ftr, Fadh(C, 0, false)) * 1.1 / 100) * 100] });
      const { pts } = curves(); X.plotSet(0, pts.F); X.plotSet(1, pts.Fa); X.plotSet(2, pts.Fd); X.plotSet(3, pts.W); X.plotSet(4, recs.map((r) => [r.v, r.F])); return; }
    X.chartCfg({ x: "Тооцоот өгсүүр i_р, ‰", y: "Q, т", type: "both", series: [{ n: "Q (одоогийн нөхцөл)", c: "#dc2626" }, { n: "Q (хуурай, шулуун)", c: "#94a3b8" }, { n: "Q_тр (хөдлөх)", c: "#16a34a" }], lines: [{ y: C.Q, n: `одоогийн ${nf(C.Q, 0)} т`, c: "#2563eb" }], yr: undefined });
    const a = [], b = [], s = []; for (let i = 0; i <= 18; i += 1) { const n = weightNorm(C, i), n2 = weightNorm({ ...C, kr: 1, kc: 1, R: 0 }, i); a.push([i, Math.min(n.Qr, 20000)]); b.push([i, Math.min(n2.Qr, 20000)]); s.push([i, Math.min(n.Qs, 20000)]); }
    X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, s);
  }
  function rec() {
    if (!S.run && S.v < 0.5) { X.note("Галт тэрэг хөдөлж байх үед (эсвэл хөдлөх оролдлогын үед) бүртгэнэ — «Хөдөлгөх»", true); return; }
    const r = { v: +S.v.toFixed(1), k: notch(), F: +S.F.toFixed(1), Fa: +S.Fa.toFixed(1), W: +S.W.toFixed(1), a: +(S.a * 100).toFixed(2), psi: +psiEff(C, S.v, sand).toFixed(3), slip: S.slip, sand };
    recs.push(r); if (recs.length > 60) recs.shift();
    X.row([r.v, `${r.k}/${C.Lc.np}`, r.F, r.Fa, r.psi, r.W, r.a, `${C.i}${C.R ? ` + R${C.R}` : ""}`, `${RAIL[C.rail][0]}${sand ? " + элс" : ""}${r.slip ? " · ХИЙ ЭРГЭЛТ" : ""}`]);
    X.step(1); if (sand && recs.some((q) => !q.sand && q.slip)) X.step(2); if ((P.chart || "Fv") === "Fv") X.plotSet(4, recs.map((q) => [q.v, q.F]));
  }
  function doNorm() {
    const n = weightNorm(C, C.i); normR = n; X.step(3);
    const okCur = C.Q <= n.Q, ve = vEq(C, C.Lc.np, C.i, false), vOk = ve != null && ve >= C.Lc.vr;
    X.row(["НОРМ", `i_р ${C.i}`, nf(n.Fc, 0), nf(Fadh(C, C.Lc.vr, false), 0), nf(psiEff(C, C.Lc.vr, false), 3), "—", "—", `Q = ${n.Q} т (${n.n} вагон)`, `${n.by}; Q_р ${nf(n.Qr, 0)}, Q_тр ${nf(n.Qs, 0)}, Q_l ${nf(n.Ql, 0)} т`]);
    X.result(`<b>Жингийн норм — ${esc(C.Lc.n)}</b>, тооцоот өгсүүр i_р = ${C.i} ‰${C.R ? ` + муруй R ${C.R} м (w_r = 700/R = ${nf(wCurve(C.R), 2)} ‰) ⇒ i_эк = ${nf(n.ie, 2)} ‰` : ""}, ${RAIL[C.rail][0].toLowerCase()} зам төмөр. ` +
      `v_р = ${C.Lc.vr} км/ц-д w₀′ = ${nf(n.w1, 3)}, w₀″ = ${nf(n.w2, 3)} Н/кН; F_кр = ${nf(n.Fc, 0)} кН (${nf(kgf(n.Fc), 0)} кгс)${n.Fcl ? " — <b>барьцалдалтаар хязгаарлагдсан</b>" : ""}. ` +
      `<b>Q_р = (F_кр − P(w₀′ + i))/(w₀″ + i) = (${nf(kgf(n.Fc), 0)} − ${nf(C.Lc.P, 0)}·(${nf(n.w1, 2)} + ${nf(n.ie, 2)}))/(${nf(n.w2, 3)} + ${nf(n.ie, 2)}) = ${nf(n.Qr, 0)} т</b>. ` +
      `Хөдлөх шалгалт (i_тр = ${C.ist} ‰, w_тр = 28/(q₀ + 7) = ${nf(n.wtr, 2)}): Q_тр = F_тр/(w_тр + i_тр) − P = ${nf(n.Qs, 0)} т; өртөөний замын ашигтай урт ${C.lpp} м: Q_l = (l_пп − l_з − 10)/l_в·q_в = ${nf(n.Ql, 0)} т. ` +
      `<b>Норм Q = ${n.Q} т</b> (${n.n} вагон, хязгаарласан нь — ${n.by}). Одоогийн галт тэрэг ${nf(C.Q, 0)} т ${okCur ? '<b style="color:#15803d">нормд багтана</b>' : '<b style="color:#b91c1c">нормоос хэтэрсэн</b>'}; ` +
      `энэ өгсүүрт бүрэн позицийн тэнцвэрийн хурд ${ve == null ? "<b>байхгүй — галт тэрэг өгсөж чадахгүй</b>" : `v_тэнц = <b>${nf(ve, 1)} км/ц</b> ${vOk ? "≥ v_р (ТЭД хэт халахгүй)" : `<b style="color:#b91c1c">&lt; v_р = ${C.Lc.vr}</b> — урт өгсүүрт ТЭД хэт ачаалагдана`}`}.`);
  }
  function tableQi() {
    for (const i of [0, 3, 6, 9, 12, 15]) { const n = weightNorm(C, i); X.row(["Q(i)", `i_р ${i}`, nf(n.Fc, 0), "—", nf(psiEff(C, C.Lc.vr, false), 3), "—", "—", `Q = ${n.Q} т (${n.n} в.)`, n.by]); }
    X.setParam("chart", "Qi"); replot(); X.step(4);
    X.note("Q(i) муруй: өгсүүр 1 ‰-ээр өсөхөд жингийн норм огцом буурна — w₀″ ≈ 1 Н/кН учир i нь хуваарьт давамгайлна");
  }
  function drawBoard() {
    if (!C) return; const k = notch(), vmax = C.Lc.vmax, Fm = Math.max(C.Lc.Ftr, Fadh(C, 0, true)) * 1.1;
    brd.draw((c, W, H) => {
      txt(c, `Зүтгэх шинж ба эсэргүүцэл — ${C.Lc.sh}${C.Lc.sec > (LOC[LOC_D.includes(P.loco) ? P.loco : "te116"].sec) ? " (СМЕ)" : ""}, Q = ${nf(C.Q, 0)} т, i = ${C.i} ‰`, 22, 30, { f: F(27, 800), c: "#fde68a" });
      const x0 = 80, y0 = H - 54, pw = 640, ph = H - 120, Xv = (v) => x0 + v / vmax * pw, Yf = (f) => y0 - clamp(f / Fm, -0.05, 1.05) * ph;
      box2(c, x0, y0 - ph, pw, ph, "#0f172a", "#334155", 2);
      for (let f = 0; f <= Fm; f += 100) { line2(c, [[x0, Yf(f)], [x0 + pw, Yf(f)]], "#1e293b", 1); txt(c, String(f), x0 - 8, Yf(f), { f: F(17, 700), a: "right", c: "#94a3b8" }); }
      for (let v = 0; v <= vmax; v += 20) txt(c, String(v), Xv(v), y0 + 20, { f: F(17, 700), a: "center", c: "#94a3b8" }); txt(c, "v, км/ц", x0 + pw, y0 + 42, { f: F(17, 700), a: "right", c: "#94a3b8" });
      const cv = (fn, col, lw, dash) => { const p = []; for (let v = 0; v <= vmax; v += 1) p.push([Xv(v), Yf(fn(v))]); line2(c, p, col, lw, dash); };
      cv((v) => Fnotch(C.Lc, v, C.Lc.np), "#f87171", 3); if (k > 0 && k < C.Lc.np) cv((v) => Fnotch(C.Lc, v, k), "#fca5a5", 2, [6, 5]);
      cv((v) => Fadh(C, v, sand), "#fbbf24", 3, [10, 6]); cv((v) => Wtot(C, Math.max(v, 1), C.i), "#60a5fa", 3);
      const ve = vEq(C, k || C.Lc.np, C.i, sand); if (ve != null) { const X0 = Xv(ve), Y0 = Yf(Wtot(C, ve, C.i)); c.fillStyle = "#a78bfa"; c.beginPath(); c.arc(X0, Y0, 9, 0, TAU); c.fill(); txt(c, `v_тэнц ${nf(ve, 1)}`, X0 + 12, Y0 - 16, { f: F(19, 800), c: "#c4b5fd" }); }
      c.fillStyle = S.slip ? "#ef4444" : "#22c55e"; c.beginPath(); c.arc(Xv(Math.min(S.v, vmax)), Yf(S.F), 10, 0, TAU); c.fill();
      const rx = 750, L2 = [["F_к (позиц " + (k || C.Lc.np) + ")", "#f87171"], ["F_сц = ψ·P·g", "#fbbf24"], ["W(v), i = " + C.i + " ‰", "#60a5fa"], [`v ${nf(S.v, 1)} км/ц`, "#e2e8f0"], [`F ${nf(S.F, 0)} кН`, "#e2e8f0"], [`F_сц ${nf(S.Fa, 0)} кН`, "#e2e8f0"], [`ψ ${nf(psiEff(C, S.v, sand), 3)}`, "#e2e8f0"], [`W ${nf(S.W, 0)} кН`, "#e2e8f0"], [S.slip ? "ХИЙ ЭРГЭЛТ!" : sand ? "элс цацаж байна" : "барьцалдалт хэвийн", S.slip ? "#ef4444" : sand ? "#fbbf24" : "#86efac"]];
      L2.forEach(([s, cc], i) => txt(c, s, rx, 80 + i * 40, { f: F(i < 3 ? 21 : 24, 800), c: cc }));
    });
  }
  const I = {
    title: "Зүтгэх хүч ба галт тэрэгний жин: ψ(v), эсэргүүцэл, жингийн норм, тэнцвэрийн хурд",
    goal: "Зүтгүүрийн <b>зүтгэх шинж F(v)</b>-ийг <b>барьцалдалтын хязгаар F_сц = ψ_к(v)·P·g</b>-тэй харьцуулж (зам төмрийн нөхцөл, муруй, элс), галт тэрэгний <b>үндсэн эсэргүүцэл w₀′, w₀″</b> ба өгсүүр, муруйн нэмэлт эсэргүүцлийг ПТР-ийн томьёогоор тооцоолох; өгөгдсөн тооцоот өгсүүрт <b>жингийн норм Q</b>-г гаргаж хөдлөх ба өртөөний замын уртаар шалгах; бодит галт тэрэгний <b>тэнцвэрийн хурд</b>-ыг налуу дээр туршиж батлах.",
    kit: ["Зүтгүүр: 2ТЭ116 (1–3 секц, СМЕ) эсвэл ТЭМ2 (1–2) — ПТР-ийн тооцоот үзүүлэлт (сургалтын утга)", "Ачааны вагонууд: полувагон 93 т, цистерн 86 т, платформ 68 т, хоосон 23 т (булт холхивч)", "Элс цацагч (тэнхлэг бүрийн хошуу), хий эргэлтийн дохиолол", "Налуу заагч, муруйн тэмдэг; хурд хэмжигч, зүтгэх хүчний динамометрийн вагоны заалт"],
    theory: "<p><b>Барьцалдалт</b> (ПТР): тепловозд ψ_к = 0.118 + 5/(27.5 + v), цахилгаан зүтгүүрт ψ_к = 0.28 + 4/(50 + 6v) − 0.0006v. Муруйд R &lt; 500 м: ψ_кr = ψ_к·(250 + 1.55R)/(500 + 1.1R). Зам төмрийн нөхцөлийн коэффициент (сургалтын): хуурай 1.0, нойтон 0.8, хяруу 0.7, тос/навч 0.55; элс нэмэхэд ≈ +0.25 (≤ 1.15). <b>F_к ≤ F_сц = ψ·P_сц·g</b> — давбал хий эргэлт үүсч хүч ≈ 0.75·F_сц хүртэл унана.</p>" +
      "<p><b>Үндсэн хувийн эсэргүүцэл</b>, Н/кН (үеэр холбосон зам): зүтгүүр зүтгэлтэд w₀′ = 1.9 + 0.01v + 0.0003v²; 4 тэнхлэгт ачаатай вагон (q₀ &gt; 6 т/тэнхлэг) w₀″ = 0.7 + (3 + 0.1v + 0.0025v²)/q₀; хоосон w₀″ = 1.0 + 0.044v + 0.00024v² (гагнасан замд коэффициентүүд бага). Нэмэлт: өгсүүр w_i = i (‰), муруй w_r = 700/R; хөдлөхөд w_тр = 28/(q₀ + 7). W = [P·w₀′ + Q·w₀″ + (P + Q)(i + w_r)]·g·10⁻³ кН.</p>" +
      "<p><b>Жингийн норм:</b> тооцоот өгсүүрийн тогтмол хурд v_р-д F_кр = W ⇒ <b>Q = (F_кр − P(w₀′ + i_р))/(w₀″ + i_р)</b> (F — кгс, P, Q — т). Шалгалт: хөдлөх Q_тр = F_тр/(w_тр + i_тр) − P; өртөөний замын ашигтай урт Q_l = (l_пп − l_з − 10)/l_в·q_в. Норм = min, 50 т-оор доош бөөрөнхийлнө. <b>Тэнцвэрийн хурд</b> v_тэнц: F_к(v) = W(v); урт өгсүүрт v_тэнц ≥ v_р байх ёстой.</p>",
    safety: "Хий эргэлт (боксование) үүсвэл позицийг тэр даруй бууруулж, элс цацна — урт хугацааны хий эргэлт зам төмрийг түлж, ТЭД-ийн коллектор, арааг гэмтээнэ. Элсийг 5 км/ц-ээс доош хурдад сум, тусгаарлагч үеийн дээр цацахгүй (замын хэлхээний шунт алдагдана). Нормоос хүнд галт тэргийг туслах зүтгүүргүй өгсүүрт гаргахгүй; өгсүүрт зогсвол гар тоормос/зүтгүүрийн тоормосоор барьж, хөдлөхдөө галт тэргийг шахаж эхэлнэ.",
    steps: ["Зүтгүүр, вагон, өгсүүр, муруй, зам төмрийн нөхцөлийг тохируулж галт тэргийг хөдөлгө", "Хурд өсөх явцад F, F_сц, W, хурдатгалыг хэд хэдэн цэгт бүртгэ", "Нойтон/тостой зам төмөрт хий эргэлт гаргаж, элс цацаж барьцалдалтыг сэргээ", "Тооцоот өгсүүрт жингийн нормыг тооцоолж хөдлөх ба замын уртаар шалга", "Q(i) хамаарлыг гаргаж өгсүүрийн нөлөөг дүгнэ", "Нормын галт тэрэгт тэнцвэрийн хурдыг налуу дээр туршиж v_р-тэй харьцуул"],
    params: [
      { k: "loco", n: "Зүтгүүр", opts: LOC_D.map((k) => [k, LOC[k].n]), v: "te116" },
      { k: "sec", n: "Секцийн тоо (СМЕ)", min: 1, max: 3, step: 1, v: 2 },
      { k: "wag", n: "Вагоны төрөл", opts: Object.entries(WAG).map(([k, w]) => [k, w.n]), v: "gon" },
      { k: "nW", n: "Вагоны тоо", min: 0, max: 120, step: 1, v: 45 },
      { k: "i", n: "Өгсүүр i (−: уруу)", u: "‰", min: -12, max: 20, step: 0.5, v: 9 },
      { k: "R", n: "Муруйн радиус", opts: [["0", "Шулуун"], ["1000", "R 1000 м"], ["600", "R 600 м"], ["400", "R 400 м"], ["300", "R 300 м"]], v: "0" },
      { k: "rail", n: "Зам төмрийн нөхцөл", opts: Object.entries(RAIL).map(([k, v]) => [k, v[0]]), v: "dry" },
      { k: "cwr", n: "Гагнасан (үегүй) зам", bool: true, v: false },
      { k: "thr", n: "Хянагчийн түвшин (позиц/np)", u: "%", min: 0, max: 100, step: 1, v: 100 },
      { k: "ist", n: "Өртөөн дээрх хөдлөх өгсүүр i_тр", u: "‰", min: 0, max: 6, step: 0.5, v: 2 },
      { k: "lpp", n: "Өртөөний замын ашигтай урт", u: "м", min: 500, max: 1500, step: 50, v: 850 },
      { k: "warp", n: "Хугацааны хурдасгал", opts: [["1", "×1"], ["5", "×5"], ["20", "×20"]], v: "5" },
      { k: "chart", n: "График", opts: [["Fv", "F(v), F_сц(v), W(v)"], ["Qi", "Жингийн норм Q(i_р)"]], v: "Fv" },
    ],
    actions: [{ k: "go", n: "Хөдөлгөх / Зүтгэлт таслах", icon: "play", pri: true }, { k: "sand", n: "Элс цацах", icon: "drop", hold: true }, { k: "rec", n: "Цэг бүртгэх", icon: "rec" },
      { k: "norm", n: "Жингийн норм тооцох", icon: "calc" }, { k: "qi", n: "Q(i) хүснэгт", icon: "chart" }, { k: "fit", n: "Вагоны тоог нормд тааруулах", icon: "check" }, { k: "stop", n: "Зогсоох (эхлэл рүү)", icon: "reset" }],
    chart: { x: "v, км/ц", y: "F, W, кН", type: "line", series: [{ n: "F_к" }] },
    cols: ["v, км/ц", "Позиц", "F_к, кН", "F_сц, кН", "ψ", "W, кН", "a, см/с²", "i, ‰", "Нөхцөл"],
    view: { pos: [7.0, 4.4, 10.0], target: [0.4, 2.2, 0] },
    reset() { S = { v: 0, s: 0, F: 0, Fa: 0, W: 0, a: 0, run: false, slip: false, t: 0, nslip: 0, hold: true }; sand = false; recs = []; normR = null; apply(true); replot(); X.result(null); X.act("go", { on: false }); },
    onParam(k) {
      if (k === "chart") { replot(); return; }
      if (k === "loco") { const mx = P.loco === "tem2" ? 2 : 3; if (+P.sec > mx) X.setParam("sec", mx); }
      apply(false); replot();
      if (k === "rail" && C.kr < 0.8) X.note(`${RAIL[C.rail][0]}: ψ ×${C.kr} — бүрэн позицод хий эргэлт гарч магадгүй, элс бэлэн байлга`);
    },
    onAction(k, down) {
      if (!C) apply(true);
      if (k === "sand") { sand = !!down; return; }
      if (k === "go") { S.run = !S.run; X.act("go", { on: S.run }); if (S.run) { X.step(0); const k0 = notch(), F0 = Math.min(Fnotch(C.Lc, 0, k0), Fadh(C, 0, sand)), W0 = Wtot(C, 0, C.i); if (S.v < 0.5 && F0 <= W0) X.note(`Хөдлөх боломжгүй: F = ${nf(F0, 0)} кН ≤ W_тр = ${nf(W0, 0)} кН (хөдлөх эсэргүүцэл + өгсүүр) — позиц нэмэх, вагон хасах эсвэл элс`, true); } }
      else if (k === "rec") rec(); else if (k === "norm") doNorm(); else if (k === "qi") tableQi();
      else if (k === "fit") { const n = weightNorm(C, C.i); X.setParam("nW", clamp(n.n, 0, 120)); apply(false); replot(); X.note(`Вагоны тоо = ${n.n} (Q = ${n.Q} т, ${n.by}-аар хязгаарлагдсан)`); }
      else if (k === "stop") { S.run = false; S.v = 0; S.s = 0; S.F = 0; S.slip = false; X.act("go", { on: false }); }
    },
    tick(dt) {
      if (!C) return; dt = Math.min(0.05, dt);
      const tot = dt * num(P.warp, 1, 20, 5), n = Math.max(1, Math.ceil(tot / 0.05)), h = tot / n;
      for (let i = 0; i < n; i++) step(h);
      // хөдөлгөөний хуурмаг: дэрийг гүйлгэнэ, дугуй эргэнэ
      const sp = 0.15, off = ((S.s * KS) % sp + sp) % sp;
      for (let j = 0; j < NSL; j++) { dum.position.set(6 - j * sp - off, 0.02, 0); dum.rotation.set(0, 0, 0); dum.scale.set(1, 1, 1); dum.updateMatrix(); sleepers.setMatrixAt(j, dum.matrix); }
      sleepers.instanceMatrix.needsUpdate = true; posWheels(dt * num(P.warp, 1, 20, 5));
      if (LG) LG.lamp.material.emissiveIntensity = S.slip ? (Math.sin(S.t * 12) > 0 ? 2.2 : 0.2) : 0;
      // элс
      for (let j = 0; j < sandP.n; j++) { const q = j * 3; if (sand && sdAge[j] > 0.6 && sdr() < 0.25) { sdAge[j] = 0; sandP.pos[q] = -0.62 - sdr() * 0.05; sandP.pos[q + 1] = 0.25; sandP.pos[q + 2] = (sdr() < 0.5 ? -0.19 : 0.19) + (sdr() - 0.5) * 0.04; sandP.pc[q] = 0.85; sandP.pc[q + 1] = 0.72; sandP.pc[q + 2] = 0.45; }
        if (sdAge[j] < 0.6) { sdAge[j] += dt; sandP.pos[q + 1] = Math.max(0.08, sandP.pos[q + 1] - 0.5 * dt); sandP.pos[q] -= (S.v / 3.6) * KS * dt * 0.3; sandP.al[j] = 0.9 * (1 - sdAge[j] / 0.6); sandP.sz[j] = 0.035; } else sandP.al[j] = 0; }
      sandP.upd();
      if (g4(dt)) drawBoard();
    },
    read() {
      if (!C) return []; const ve = vEq(C, notch() || C.Lc.np, C.i, sand);
      return [["Хурд v", nf(S.v, 1), "км/ц"], ["Позиц", `${notch()}/${C.Lc.np}`], ["F_к · F_сц", `${nf(S.F, 0)} · ${nf(S.Fa, 0)}`, "кН"], ["ψ (нөхцөл × муруй)", `${nf(psiEff(C, S.v, sand), 3)} (×${nf(C.kr * C.kc, 2)}${sand ? " +элс" : ""})`],
        ["W галт тэрэг", nf(S.W, 0), "кН"], ["Хурдатгал a", nf(S.a * 100, 2), "см/с²"], ["Q · P", `${nf(C.Q, 0)} · ${nf(C.Lc.P, 0)}`, "т"], ["v_тэнц (энэ позиц)", ve == null ? "байхгүй" : nf(ve, 1), "км/ц"], ["Төлөв", S.slip ? "ХИЙ ЭРГЭЛТ" : S.run ? (S.hold && S.v < 0.1 ? "хөдөлж чадахгүй" : "зүтгэлт") : "зогсолт/гүйлт"]];
    },
    busy: () => S.run || S.v > 0.1,
    snap: () => ({ v: +S.v.toFixed(2), s: +S.s.toFixed(1), run: S.run, recs: recs.slice(-30) }),
    load(s) {
      // параметрийн өөрчлөлтийг applySnap onParam → apply(false)-аар аль хэдийн хэрэгжүүлсэн; InstancedMesh-ийг зөвхөн анх (C байхгүй) үед л угсарна
      if (!s || typeof s !== "object") return; if (!C) apply(true);
      S.v = num(s.v, 0, 200, 0); S.s = num(s.s, 0, 1e7, 0); S.run = !!s.run; X.act("go", { on: S.run });
      recs = Array.isArray(s.recs) ? s.recs.slice(-30).filter((r) => r && typeof r === "object").map((r) => ({ v: num(r.v, 0, 200, 0), k: clamp(Math.round(fin(+r.k, 0)), 0, 40), F: num(r.F, 0, 5000, 0), Fa: num(r.Fa, 0, 5000, 0), W: num(r.W, -5000, 5000, 0), a: num(r.a, -100, 100, 0), psi: num(r.psi, 0, 1, 0), slip: !!r.slip, sand: !!r.sand })) : [];
      const rk = JSON.stringify(recs); if (rk !== recK) { recK = rk; replot(); }
    },
    dispose() { if (LG) kill(LG.g); LG = null; },
  };
  return I;
};

/* ======================= маршрут, хөдөлгөөний тэгшитгэл, автомат жолоодлого (run, energy-д нийтлэг) ======================= */
// def: L — урт (м), vG — ерөнхий хурдны хязгаар, els — [урт м, i ‰, R м], lims — [s₀, s₁, v], stops — [s, нэр, зогсолт мин], s0 — толгойн эхлэл
function mkRoute(def) {
  const ds = 10, n = Math.ceil(def.L / ds) + 1, el = new Float32Array(n), gi = new Float32Array(n), wr = new Float32Array(n), wrI = new Float32Array(n), lim = new Float32Array(n).fill(def.vG), segs = [];
  let s = 0; for (const [len, i, R] of def.els) { segs.push({ s0: s, s1: s + len, i, R }); s += len; }
  for (let j = 0, k = 0; j < n; j++) { const x = j * ds; while (k < segs.length - 1 && x >= segs[k].s1) k++; gi[j] = segs[k].i; wr[j] = wCurve(segs[k].R); }
  for (let j = 1; j < n; j++) { el[j] = el[j - 1] + gi[j - 1] * ds / 1000; wrI[j] = wrI[j - 1] + wr[j - 1] * ds; }
  const lims = def.lims.slice(); for (const [a, b, v] of lims) for (let j = Math.max(0, Math.floor(a / ds)); j <= Math.min(n - 1, Math.ceil(b / ds)); j++) lim[j] = Math.min(lim[j], v);
  let lo = 0, hi = 0; for (let j = 0; j < n; j++) { lo = Math.min(lo, el[j]); hi = Math.max(hi, el[j]); }
  return { def, ds, n, L: def.L, segs, el, gi, wr, wrI, lim, lo, hi, stops: def.stops.map(([q, nm, dw]) => ({ s: q, nm, dw })), cache: {} };
}
const rIdx = (RT, s) => clamp(Math.floor(s / RT.ds), 0, RT.n - 1);
function rInterp(RT, arr, s) { if (s <= 0) return arr === RT.el ? s * RT.gi[0] / 1000 : 0; if (s >= RT.L) return arr[RT.n - 1]; const j = Math.floor(s / RT.ds), f = s / RT.ds - j; return arr[j] + (arr[Math.min(j + 1, RT.n - 1)] - arr[j]) * f; }
const iAvg = (RT, s, Ltr) => (rInterp(RT, RT.el, s) - rInterp(RT, RT.el, s - Ltr)) / Ltr * 1000; // галт тэрэгний уртаар дундажласан өгсүүр (тархсан масс)
const wrAvg = (RT, s, Ltr) => (rInterp(RT, RT.wrI, s) - rInterp(RT, RT.wrI, s - Ltr)) / Ltr;
// хурдны хязгаар толгой хязгаарт орохоос сүүл гарах хүртэл үйлчилнэ
function limEff(RT, Ltr) { const key = "L" + Math.round(Ltr); if (RT.cache[key]) return RT.cache[key]; const m = Math.ceil(Ltr / RT.ds), out = new Float32Array(RT.n); for (let j = 0; j < RT.n; j++) { let v = 1e9; for (let q = Math.max(0, j - m); q <= j; q++) v = Math.min(v, RT.lim[q]); out[j] = v; } RT.cache[key] = out; return out; }
// тоормослох муруй (ПТР-ийн S_д-ийн ухрах интеграл): толгойн хязгаар ба зогсолтын цэгт хүрэх хамгийн их хурд, β — ϑ_р-ийн хувь
function brakeEnv(RT, C, beta, stops) {
  const n = RT.n, vb = new Float32Array(n), stopIdx = new Set(stops.map((q) => rIdx(RT, q.s))); let v2 = RT.lim[n - 1] ** 2;
  for (let j = n - 1; j >= 0; j--) {
    if (stopIdx.has(j)) v2 = 0; const lj = RT.lim[j]; if (v2 > lj * lj) v2 = lj * lj; vb[j] = Math.sqrt(v2);
    const v = vb[j], den = 1000 * phiK(v, C.pad) * C.th * beta + wTrain(C, v, false) + RT.gi[j] + RT.wr[j]; v2 += RT.ds * Math.max(den, 0.5) / 4.17;
  }
  return vb;
}
const FeMax = (Lc, v) => Lc.Fdb > 0 && v > 5 ? Math.min(Lc.Fdb, Lc.Pdb * 3.6 / v) * Math.min(1, (v - 5) / 5) : 0;
function newTS(s0) { return { s: s0, v: 0, t: 0, Fk: 0, Fe: 0, br: { cur: 0, tgt: 0, tmr: 0 }, slip: false, k: 0, a: 0, W: 0, Bp: 0, ia: 0 }; }
function newAcc() { return { Ak: 0, Aw: 0, Ar: 0, Agu: 0, Agd: 0, Abp: 0, Abe: 0, Ereg: 0, fuel: 0, fuelIdle: 0, Ed: 0, Etr: 0, Eaux: 0, Ecat: 0, tTr: 0, tCo: 0, tBr: 0, tDw: 0, km: 0 }; }
// хөдөлгөөний тэгшитгэлийн нэг алхам: dv/dt = (F_к − B_э − B_п − W)/(m(1 + γ)), γ = 0.06 (ζ ≈ 120 км/ц² / (Н/кН))
// u = {k — позиц, beta — пневмо тоормосны хувь, fe — цахилгаан тоормосны хувь, sand, kr — зам төмрийн нөхцөл}
function trainStep(C, RT, S, u, h, A, o = {}) {
  const Lc = C.Lc, v = S.v, Ltr = C.Ltr, ia = iAvg(RT, S.s, Ltr), wra = wrAvg(RT, S.s, Ltr);
  const psi = psiOf(Lc, v) * (u.sand ? Math.min(1.15, (u.kr ?? 1) + 0.25) : (u.kr ?? 1)), Fa = psi * Lc.P * GW, Fd = u.k > 0 ? Fnotch(Lc, v, u.k) : 0;
  if (!S.slip && Fd > Fa) S.slip = true; else if (S.slip && (u.k <= 0 || Fd < 0.92 * Fa)) S.slip = false;
  const Ft = S.slip ? 0.75 * Fa : Fd; S.Fk += (Ft - S.Fk) * Math.min(1, h / 2.5);
  if (u.k <= 0 && S.Fk < 0.5) S.Fk = 0;
  S.Fe += ((u.fe || 0) * FeMax(Lc, v) - S.Fe) * Math.min(1, h / 1.5);
  const b = S.br, beta = clamp(u.beta || 0, 0, 1);
  if (beta > b.tgt + 1e-6) { b.tgt = beta; b.tmr = tPrep(C, ia, Math.max(1, 1000 * phiK(v, C.pad) * C.th * beta)) * (o.emg ? 0.6 : 1); }
  else if (beta < b.tgt - 1e-6) { b.tgt = beta; b.tmr = 0; }
  if (b.tmr > 0) { b.tmr -= h; if (b.tmr <= 0) b.cur = Math.max(b.cur, b.tgt); }
  if (b.cur > b.tgt) b.cur = Math.max(b.tgt, b.cur - 0.04 * h);
  const m = C.m, Bp = 1000 * phiK(v, C.pad) * C.th * b.cur * m * GW / 1000;
  const W0 = (Lc.P * (u.k > 0 ? wLoco(v, C.cwr) : wIdle(v, C.cwr)) + C.Q * wCar(v, C.Wg, C.cwr)) * GW / 1000, Wi = m * ia * GW / 1000, Wr = m * wra * GW / 1000;
  let W = W0 + Wi + Wr; if (v < 0.5) W = (Lc.P * wStart(Lc.P / Lc.ax) + C.Q * wStart(C.Wg.q / C.Wg.ax)) * GW / 1000 + Wi + Wr;
  let a = (S.Fk - S.Fe - Bp - W) / (m * 1.06);
  if (v <= 0 && a < 0) a = 0;
  const vn = Math.max(0, v + a * 3.6 * h), vm = (v + vn) / 2, dsx = vm / 3.6 * h;
  S.v = vn; S.s += dsx; S.t += h; S.a = a; S.W = W; S.Bp = Bp; S.ia = ia; S.k = u.k;
  if (!A) return;
  A.Ak += S.Fk * dsx / 3600; A.Aw += W0 * dsx / 3600; A.Ar += Wr * dsx / 3600; if (Wi > 0) A.Agu += Wi * dsx / 3600; else A.Agd -= Wi * dsx / 3600;
  A.Abp += Bp * dsx / 3600; A.Abe += S.Fe * dsx / 3600; A.km += dsx / 1000;
  const Prim = S.Fk * vm / 3.6, Pr0 = Lc.Fkr * Lc.vr / 3.6, x = Prim / Pr0, eta = Lc.etr * x / (x + 0.035), aux = Lc.aux * (0.55 + 0.45 * clamp(x, 0, 1));
  if (Lc.kind === "d") {
    if (u.k > 0 && Prim > 1) { const Pd = Prim / Math.max(eta, 0.15) + aux; A.fuel += (Lc.ge * Pd + 0.25 * Lc.gx) * h / 3600; A.Ed += Pd * h / 3600; A.Etr += (Prim / Math.max(eta, 0.15) - Prim) * h / 3600; A.Eaux += aux * h / 3600; }
    else { A.fuel += Lc.gx * h / 3600; A.fuelIdle += Lc.gx * h / 3600; A.Eaux += Lc.aux * 0.45 * h / 3600; }
  } else {
    const Pin = u.k > 0 && Prim > 1 ? Prim / Math.max(eta, 0.15) : 0; A.Ecat += (Pin + aux) * h / 3600 / 0.94; A.Etr += (Pin - Prim) * h / 3600; A.Eaux += aux * h / 3600;
    if (o.regen) A.Ereg += S.Fe * dsx / 3600 * 0.8;
  }
  if (u.k > 0) A.tTr += h; else if (b.cur > 0.01 || S.Fe > 1) A.tBr += h; else A.tCo += h;
}
// автомат (жишиг / стратеги) жолоодлого: o = {vset, coast (м), down, regen, beta, stops[], dwell, aess, kr}
function simTrip(C, RT, o) {
  const Lc = C.Lc, Ltr = C.Ltr, lE = limEff(RT, Ltr), stops = o.stops || RT.stops, vb = brakeEnv(RT, C, 0.85 * (o.beta || 0.5), stops.map((q) => ({ s: q.s - 15 }))), dt = 0.5, A = newAcc(), S = newTS(RT.def.s0);
  const canE = Lc.Fdb > 0 && (Lc.kind !== "e" || !!o.regen), pts = [], log = []; let si = 0, mode = "", hb = false, lastP = -1e9, guard = 0, qHit = -1;
  const en = () => +(Lc.kind === "d" ? A.fuel : A.Ecat - A.Ereg).toFixed(2); // нэмэгдэх зарцуулалт: кг түлш эсвэл цэвэр кВт·ц
  const envAt = (s, st) => st && s >= st.s - 15 ? 0 : vb[rIdx(RT, s)]; // зогсолтын цэгээс цааш — 0
  while (S.s < RT.L - 2 && S.t < 6 * 3600 && guard++ < 200000) {
    const st = stops[si], v = S.v, j = rIdx(RT, S.s), vl = lE[j], vs = Math.min(vl, o.vset), ia = iAvg(RT, S.s, Ltr);
    if (st && S.s >= st.s - 8 && v < 2.5) { // зогсолт (±8 м — зогсох тэмдгийн хүлцэл, сургалтын)
      S.v = 0; S.Fk = 0; S.br = { cur: 0, tgt: 0, tmr: 0 }; mode = ""; hb = false;
      const dw = si === stops.length - 1 ? 0 : (o.dwell ?? st.dw) * 60; log.push({ nm: st.nm, s: S.s, t: S.t }); pts.push([+S.s.toFixed(0), 0, +S.t.toFixed(1), 4, 0, en()]);
      if (dw > 0) { // зогсолт: сул ажиллагааны түлш; AESS — 5 мин-ийн дараа дизелийг унтрааж, дахин асаахад ≈ 0.6 кг (сургалтын)
        const ae = Lc.kind === "d" && !!o.aess && dw > 300, tI = ae ? 300 : dw, dfuel = Lc.kind === "d" ? Lc.gx * tI / 3600 + (ae ? 0.6 : 0) : 0;
        A.fuel += dfuel; A.fuelIdle += dfuel; A.Eaux += Lc.aux * 0.45 * tI / 3600; if (Lc.kind === "e") A.Ecat += Lc.aux * 0.45 * dw / 3600 / 0.94; A.tDw += dw; S.t += dw; pts.push([+S.s.toFixed(0), 0, +S.t.toFixed(1), 4, 0, en()]); }
      si++; if (si >= stops.length) break; continue;
    }
    const bt = 1000 * phiK(v, C.pad) * C.th * (o.beta || 0.5), sp = v * (tPrep(C, ia, bt) + 1.5) / 3.6, ve = Math.min(vl, envAt(S.s + sp, st));
    if (o.coast > 0 && v > 25 && (guard & 3) === 1) { qHit = -1; for (let q = j; q < Math.min(RT.n, j + Math.ceil((o.coast + 1500) / RT.ds)); q++) if (vb[q] < v - 1 || lE[q] < v - 1) { qHit = q; break; } }
    const dB = o.coast > 0 && v > 25 && qHit >= 0 ? qHit * RT.ds - S.s - sp : 1e9;
    const rem = st ? st.s - S.s : 1e9, need = 4.17 * v * v / Math.max(5, 0.85 * bt) + sp, nearStop = rem < need + 60; // зогсолтын тоормослолт — дуустал суллахгүй
    if (mode === "B") { if ((v < 0.3 && !nearStop) || (!nearStop && v < ve - 2)) mode = ""; } else if (v > ve - 0.5) mode = "B";
    const W = S.W; let u;
    if (rem < 6) u = { k: 0, beta: 1, fe: canE ? 1 : 0 }; // зогсолтын цэгт хүрсэн/давсан — бүрэн тоормос
    else if (rem < 150 && v < 8) { // нарийн зогсолт: хүрэлцэхгүй бол мөлхөж ойртоод, тоормосны замд орохоор тоормослоно
      if (rem <= need + 4) { mode = "B"; u = { k: 0, beta: o.beta || 0.5, fe: 0 }; }
      else { mode = ""; u = { k: v < 4 && S.br.cur < 0.05 ? Math.max(2, Math.ceil(Lc.np * 0.2)) : 0, beta: 0, fe: 0 }; }
    }
    else if (mode === "B") u = { k: 0, beta: canE ? (v > ve + 3 ? o.beta || 0.5 : 0) : o.beta || 0.5, fe: canE ? 1 : 0 };
    else if (v > vl - 1.5 && ia < -1 && canE) u = { k: 0, beta: 0, fe: clamp(-W / Math.max(1, FeMax(Lc, v)) + 0.05, 0, 1) };
    else {
      if (!canE && v > vl - 4 && ia < -1) hb = true; if (hb && (v < vl - 8 || ia > -0.5)) hb = false;
      if (hb) u = { k: 0, beta: 0.3, fe: 0 };
      else if (dB < o.coast) u = { k: 0, beta: 0, fe: 0 };
      else if (o.down && ia < -2 && v < vl - 3) u = { k: 0, beta: 0, fe: 0 };
      else if (v < vs - 2) u = { k: Lc.np, beta: 0, fe: 0 };
      else if (v > vs + 0.5) u = { k: 0, beta: 0, fe: 0 };
      else { let k = 0; if (W > 0) { for (k = 1; k < Lc.np && Fnotch(Lc, v, k) < W; k++); } u = { k, beta: 0, fe: 0 }; }
    }
    u.kr = o.kr ?? 1; trainStep(C, RT, S, u, dt, A, { regen: !!o.regen });
    if (S.s - lastP >= 50) { lastP = S.s; pts.push([+S.s.toFixed(0), +S.v.toFixed(2), +S.t.toFixed(1), u.k > 0 ? 1 : S.Fe > 1 ? 3 : S.br.cur > 0.01 ? 2 : 0, +(S.Fk * S.v / 3.6).toFixed(0), en()]); }
    if (S.v <= 0 && u.k === Lc.np && S.Fk > 0 && S.a <= 0 && S.t > 60 && (!st || S.s < st.s - 50)) { log.push({ nm: "ЗОГСОВ — өгсүүрт хөдөлж чадсангүй", s: S.s, t: S.t, fail: true }); break; }
  }
  return { A, pts, log, t: S.t, s: S.s, fail: log.some((q) => q.fail) };
}

/* ======================= run — нэг галт тэрэгний хөдөлгөөн, машинист гараар туулах ======================= */
const RUN_DEF = { L: 18400, vG: 80, s0: 700, stopAt: 17800, sig: 17950,
  els: [[1200, 0, 0], [1400, 4, 0], [1400, 9, 0], [700, 9, 600], [1700, 9, 0], [800, 0, 0], [2600, -7, 0], [1200, -2, 0], [2200, 5, 0], [400, -9, 0], [800, -9, 400], [600, -9, 0], [1400, -2, 0], [2000, 0, 0]],
  lims: [[0, 1100, 40], [4000, 4700, 70], [13600, 14400, 55], [16700, 18400, 40]], tsr: [10200, 10700, 25], stops: [[17800, "Өртөө Б", 0]] };
const BST = [0, 0.2, 0.35, 0.5, 0.65]; // үйлчилгээний тоормослолтын шат (ϑ_р-ийн хувь, сургалтын)
function runCfg(P) {
  const key = LOC_D.includes(P.loco) ? P.loco : "te116", Lc = locN(key, key === "tem2" ? Math.min(clamp(Math.round(fin(+P.sec, 2)), 1, 3), 2) : clamp(Math.round(fin(+P.sec, 2)), 1, 3));
  const Wg = WAG[P.wag] || WAG.gon, nW = clamp(Math.round(fin(+P.nW, 45)), 1, 120), pad = P.pad === "ci" ? "ci" : "co", Q = nW * Wg.q;
  const th = (nW * Wg.ax * (pad === "ci" ? Wg.Ki : Wg.Kc) + Lc.K * (pad === "ci" ? 1.6 : 1)) / (Lc.P + Q);
  return { Lc, Wg, nW, Q, ax: Lc.ax + nW * Wg.ax, Ltr: Lc.len + nW * Wg.len, pad, th, cwr: !!P.cwr, m: Lc.P + Q };
}
M.run = (X) => {
  const P = X.p, low = isLow();
  let C = null, RT = null, S = null, acc = null, u = { k: 0, beta: 0, fe: 0, sand: false, kr: 1 }, bst = 0, emg = false, ref = null, sched = 0, trace = [], trK = "", lastP = -1e9, V = null, done = null, paused = true, klub = 0;
  const g4 = gate(4), g8 = gate(8);
  /* ---- 3D: замын уртааш профиль (нэг BufferGeometry), галт тэрэг, бүхээгийн хянагч, КЛУБ, v(s) самбар ---- */
  const PX0 = -7.4, PX1 = 7.4, PB = 1.0, PZ = -1.3, KZ = 0.05; // профилийн масштаб: x — км, y — м × KZ
  const profM = own(X, "#ffffff", { r: 0.85, vc: true }); let prof = null, limLine = null, marks = null, lblDone = false;
  const sx = (s) => PX0 + (PX1 - PX0) * clamp(s / RUN_DEF.L, -0.05, 1.05), sy = (s) => PB + 0.4 + (rInterp(RT, RT.el, s) - RT.lo) * KZ;
  function buildProfile() {
    if (prof) { X.g.remove(prof); prof.geometry.dispose(); } if (limLine) { X.g.remove(limLine); limLine.geometry.dispose(); } if (marks) kill(marks);
    const N = Math.ceil(RT.L / 50) + 1, pos = new Float32Array(N * 4 * 3), colA = new Float32Array(N * 4 * 3), idx = [];
    for (let q = 0; q < N; q++) { const s = q * 50, x = sx(s), y = sy(s), ig = RT.gi[rIdx(RT, s)], c = ig > 0.5 ? [0.75 + 0.02 * ig, 0.42 - 0.025 * ig, 0.3] : ig < -0.5 ? [0.3, 0.62 - 0.02 * ig, 0.36] : [0.6, 0.6, 0.56];
      const vs = [[x, PB, PZ + 0.25], [x, y, PZ + 0.25], [x, y, PZ - 0.25], [x, PB, PZ - 0.25]];
      vs.forEach((p, k) => { pos.set(p, (q * 4 + k) * 3); const d = k === 1 || k === 2 ? 1 : 0.62; colA.set([c[0] * d, c[1] * d, c[2] * d], (q * 4 + k) * 3); });
      if (q > 0) { const a = (q - 1) * 4, b = q * 4; idx.push(a, b, a + 1, b, b + 1, a + 1, a + 1, b + 1, a + 2, b + 1, b + 2, a + 2, a + 3, a + 2, b + 3, b + 3, a + 2, b + 2); } }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("color", new T.BufferAttribute(colA, 3)); g.setIndex(idx); g.computeVertexNormals();
    prof = new T.Mesh(g, profM); X.g.add(prof); X.tag(prof, "Хэсгийн уртааш профиль (босоо масштаб томруулсан): улаан — өгсүүр, ногоон — уруу, саарал — тэгш");
    const lp = [], lE = RT.lim; for (let j = 0; j < RT.n; j += 5) { const s = j * RT.ds, y = PB + 2.75 + RT.lim[j] / 80 * 0.55; lp.push(new T.Vector3(sx(s), y, PZ - 0.3)); }
    limLine = new T.Line(new T.BufferGeometry().setFromPoints(lp), new T.LineBasicMaterial({ color: X.col("#dc2626") })); X.g.add(limLine); void lE;
    marks = new T.Group(); X.g.add(marks);
    for (const [s, nm] of [[400, "Өртөө А"], [6800, "Зөрлөг 12"], [RUN_DEF.stopAt, "Өртөө Б"]]) { const pl = X.box(0.6, 0.08, 0.25, "#cbd5e1"); pl.position.set(sx(s), sy(s), PZ + 0.38); marks.add(pl); if (!lblDone) X.label(nm, [sx(s), sy(s) + 0.6, PZ + 0.4]); }
    lblDone = true;
    const sig = new T.Group(); sig.position.set(sx(RUN_DEF.sig), sy(RUN_DEF.sig), PZ + 0.3); marks.add(sig); sig.add(X.cyl(0.03, 0.03, 0.55, "#334155")); const lamp = X.sphere(0.06, own(X, "#7f1d1d", { e: "#ef4444", ei: 1.6 })); lamp.position.y = 0.6; sig.add(lamp); X.tag(sig, "Гарах гэрлэн дохио (хаалттай — улаан): давбал SPAD — ноцтой зөрчил");
    if (P.tsr) { const tb = X.box(sx(RUN_DEF.tsr[1]) - sx(RUN_DEF.tsr[0]), 0.05, 0.55, "#f59e0b", { e: "#f59e0b", ei: 0.4 }); tb.position.set((sx(RUN_DEF.tsr[0]) + sx(RUN_DEF.tsr[1])) / 2, sy(10450) + 0.02, PZ); marks.add(tb); X.tag(tb, "Түр хурдны хязгаарлалт 25 км/ц (замын засвар)"); }
  }
  const trn = new T.Group(); X.g.add(trn); const trLoco = X.box(0.18, 0.12, 0.12, "#166534"); trn.add(trLoco); const trW = X.box(1, 0.1, 0.1, "#7c4a2d"); trn.add(trW);
  const cone = new T.Mesh(new T.ConeGeometry(0.1, 0.25, 12), X.mat("#facc15", { e: "#facc15", ei: 0.6 })); cone.rotation.x = Math.PI; trn.add(cone); X.tag(trn, "Галт тэрэг (толгой — шар заагч)");
  // бүхээгийн пульт
  const desk = X.add(X.rbox(4.8, 1.2, 1.4, 0.1, "#1f2937", { r: 0.5 }), 0, 0, 4.2); X.tag(desk, "Машинистын пульт: хянагч (позиц), тоормосны кран (шат), элс, КЛУБ-ийн дэлгэц");
  const ctl = new T.Group(); X.add(ctl, -1.6, 1.2, 4.2); ctl.add(X.cyl(0.45, 0.45, 0.1, "#334155", { m: 0.5 }));
  const ctlH = new T.Group(); ctlH.position.y = 0.12; ctl.add(ctlH); ctlH.add(at(X.box(0.08, 0.08, 0.45, "#111827", { m: 0.5 }), 0, 0, 0.22)); ctlH.add(at(X.sphere(0.1, "#dc2626"), 0, 0.04, 0.45));
  X.tag(ctlH, "Хянагчийн бариул — дарж позицийг нэмнэ", () => act("up"));
  const brk = new T.Group(); X.add(brk, 1.6, 1.2, 4.2); brk.add(X.cyl(0.32, 0.38, 0.25, "#475569", { m: 0.5 }));
  const brkH = new T.Group(); brkH.position.y = 0.3; brk.add(brkH); brkH.add(at(X.box(0.07, 0.06, 0.55, "#b91c1c", { m: 0.4 }), 0, 0, 0.27)); brkH.add(at(X.sphere(0.08, "#111827"), 0, 0.03, 0.55));
  X.tag(brkH, "Машинистын тоормосны кран — дарж тоормосны шатыг нэмнэ (суллах — товчоор)", () => act("bup"));
  const klubS = X.screen(1.9, 1.0, { px: 480, bg: "#04101c", fg: "#7dd3fc" }); klubS.mesh.position.set(0, 1.75, 4.05); klubS.mesh.rotation.x = -0.45; X.g.add(klubS.mesh);
  X.tag(klubS.mesh, "КЛУБ-У: хурд, зөвшөөрөх хурд, зорилтын цэг хүртэлх зай, тоормосны зам; v > v_зөвш + 8 км/ц бол автостоп");
  const brd = board(X, 11.0, 3.2, 1024, { bg: "#0b1220" }); brd.mesh.position.set(0, 6.1, -2.6); X.g.add(brd.mesh);
  /* ---- загвар ---- */
  function routeDef() { const d = JSON.parse(JSON.stringify(RUN_DEF)); if (P.tsr) d.lims.push(RUN_DEF.tsr); return d; }
  function apply(full) {
    const nc = runCfg(P), chg = !C || full || nc.Q !== C.Q || nc.Lc.sh !== C.Lc.sh || nc.Lc.sec !== C.Lc.sec || nc.pad !== C.pad || nc.Wg !== C.Wg;
    C = nc; const tsrNow = !!P.tsr; if (!RT || full || RT._tsr !== tsrNow) { RT = mkRoute(routeDef()); RT._tsr = tsrNow; buildProfile(); }
    if (chg || full) { restart(); }
    trW.scale.x = Math.max(0.05, C.Ltr / RUN_DEF.L * (PX1 - PX0)); env = null;
  }
  let env = null;
  function envArr() { if (!env) env = { lE: limEff(RT, C.Ltr), vb: brakeEnv(RT, C, 0.5, RT.stops) }; return env; }
  function restart() {
    S = newTS(RUN_DEF.s0); bst = 0; emg = false; u = { k: 0, beta: 0, fe: 0, sand: false, kr: RAIL[P.rail]?.[1] ?? 1 }; trace = []; lastP = -1e9; done = null; paused = true; klub = 0;
    V = { overT: 0, maxOver: 0, slips: 0, tb: 0, autostop: 0, spad: false, fuel: 0, emg: 0 }; acc = newAcc(); ref = null; sched = 0; X.act("go", { on: false }); computeRef(true); replot();
  }
  function computeRef(quiet) {
    const r = simTrip(C, RT, { vset: 80, coast: 1500, down: true, beta: 0.5, stops: RT.stops, dwell: 0, kr: RAIL[P.rail]?.[1] ?? 1 });
    ref = r; sched = r.fail ? 0 : Math.ceil(r.t / 60 * 1.05 * 2) / 2;
    if (!quiet) { X.step(0); X.row(["ЖИШИГ", nf(r.s / 1000, 2), nf(r.t / 60, 1), "—", "—", "—", "—", `хуваарь ${sched} мин`, r.fail ? "өгсүүрт зогссон — галт тэрэг хэт хүнд" : `түлш ${nf(r.A.fuel, 0)} кг`]); replot();
      X.note(r.fail ? "Жишиг туулалт өгсүүрт зогссон — вагоны тоог багасга" : `Жишиг (автомат) туулалт: ${nf(r.t / 60, 1)} мин → хуваарийн хугацаа ${sched} мин (+5 %)`); }
  }
  function act(k) { I.onAction(k, true); }
  function setNotch(k) {
    const n = clamp(k, 0, C.Lc.np); if (n > 0 && (bst > 0 || emg) && S.br.cur > 0.02) { V.tb++; X.note("Пневмо тоормос ажиллаж байхад зүтгэлт өгөхгүй (галт тэрэг сунаж/шахагдаж тасарна) — эхлээд суллаж, суллагдтал хүлээ", true); return; }
    u.k = n; ctlH.rotation.y = -n / C.Lc.np * 2.4; if (paused && n > 0) togglePause(false);
  }
  function setBrake(st) { bst = clamp(st, 0, 4); u.beta = emg ? 1 : BST[bst]; if (bst > 0 && u.k > 0) { u.k = 0; ctlH.rotation.y = 0; } brkH.rotation.y = emg ? 1.6 : bst * 0.28; }
  function togglePause(p) { paused = p == null ? !paused : p; X.act("go", { on: !paused }); }
  function step(h) {
    const lE = envArr().lE, j = rIdx(RT, S.s), vl = lE[j];
    trainStep(C, RT, S, u, h, acc); V.fuel = acc.fuel; // түлш — жишигтэй ижил загвараар (Виллансын шугам + сул ажиллагаа)
    if (S.slip && !S._sl) V.slips++; S._sl = S.slip;
    const over = S.v - vl; if (over > 0.5) { V.overT += h; V.maxOver = Math.max(V.maxOver, over); }
    klub = over > 3 ? 2 : over > 0 ? 1 : 0;
    if (over > 8 && !emg) { emg = true; V.autostop++; u.k = 0; ctlH.rotation.y = 0; setBrake(4); X.note(`АВТОСТОП: хурд ${nf(S.v, 0)} км/ц > зөвшөөрөх ${vl} + 8 км/ц — яаралтай тоормослолт`, true); }
    if (!V.spad && S.s > RUN_DEF.sig) { V.spad = true; if (!emg) { emg = true; setBrake(4); } X.note("ХААЛТТАЙ ДОХИО ДАВЛАА (SPAD) — ноцтой зөрчил", true); }
    if (S.s - lastP >= 25) { lastP = S.s; trace.push([+(S.s / 1000).toFixed(3), +S.v.toFixed(1), +(S.t / 60).toFixed(2)]); if (trace.length > 1200) trace.splice(0, trace.length - 1200); if ((P.chart || "vs") === "vs") X.plot(0, +(S.s / 1000).toFixed(3), +S.v.toFixed(1)); else X.plot(0, +(S.s / 1000).toFixed(3), +(S.t / 60).toFixed(2)); }
    if (S.v <= 0.01 && S.t > 5 && !done) {
      if (S.s > RUN_DEF.stopAt - 400) finish();
      else if (u.k === 0 && (u.beta > 0 || emg) && !S._stopNote) { S._stopNote = true; X.note(`Хэсэг дээр зогсов (${nf(S.s / 1000, 2)} км) — суллаад дахин хөдөл (өгсүүрт хөдлөх эсэргүүцлийг анхаар)`); }
    } else if (S.v > 1) S._stopNote = false;
  }
  function finish() {
    const err = S.s - RUN_DEF.stopAt, tm = S.t / 60, dev = sched ? tm - sched : 0, okStop = Math.abs(err) <= 20 && !V.spad;
    done = { err, tm, dev }; paused = true; X.act("go", { on: false }); if (okStop) X.step(3); if (V.overT < 1 && !V.autostop && !V.spad) X.step(2); X.step(4);
    let sc = 100; sc -= Math.min(30, Math.abs(err) > 20 ? (Math.abs(err) - 20) / 5 : 0); sc -= V.spad ? 50 : 0; sc -= Math.min(25, V.overT / 4 + V.maxOver * 2); sc -= 15 * V.autostop; sc -= Math.min(15, Math.max(0, Math.abs(dev) - 0.5) * 5); sc -= Math.min(10, V.slips * 2 + V.tb * 3); sc = Math.max(0, Math.round(sc));
    X.row(["ДҮН", nf(S.s / 1000, 3), nf(tm, 2), nf(err, 0), nf(V.maxOver, 1), nf(V.overT, 0), V.slips, `хуваарь ${sched} мин (${dev >= 0 ? "+" : ""}${nf(dev, 2)})`, `оноо ${sc}/100${V.spad ? " · SPAD" : ""}${V.autostop ? " · автостоп" : ""}`]);
    X.result(`<b>Хэсэг туулалтын дүн</b> — ${esc(C.Lc.sh)}, Q = ${nf(C.Q, 0)} т, ϑ_р = ${nf(C.th, 3)}: хугацаа <b>${nf(tm, 2)} мин</b> (хуваарь ${sched} мин, хазайлт ${dev >= 0 ? "+" : ""}${nf(dev, 2)} мин); ` +
      `зогсолтын цэгээс <b>${err >= 0 ? "+" : ""}${nf(err, 0)} м</b> ${okStop ? '<b style="color:#15803d">(онож зогссон, ±20 м)</b>' : V.spad ? '<b style="color:#b91c1c">— хаалттай дохиог давсан (SPAD)</b>' : '<b style="color:#c2410c">(±20 м-ээс гарсан)</b>'}; ` +
      `хурд хэтрүүлсэн ${nf(V.overT, 0)} с (их нь +${nf(V.maxOver, 1)} км/ц), автостоп ${V.autostop}, хий эргэлт ${V.slips}, тоормостой зүтгэлт ${V.tb}; түлш ≈ ${nf(V.fuel, 0)} кг (жишиг ${ref ? nf(ref.A.fuel, 0) : "—"} кг). <b>Оноо ${sc}/100.</b> ` +
      `Зөвлөмж: тоормосыг ПТР-ийн тоормосны зам (бэлтгэлийн t_п + жинхэнэ) дээр тулгуурлан урьдчилан эхлүүлж, өргөлтөд хурдаа өмнө нь авч, уруудаа зүтгэлтгүй гүйлгэ.`);
    replot();
  }
  function bpTable() {
    const rows = []; for (const ic of [0, -7, -9]) for (const v of [40, 60, 80]) { const f = brakePath(C, v, ic, 1), sv = brakePath(C, v, ic, 0.5); rows.push([v, ic, f, sv]); X.row(["S_т (ПТР)", `${v} км/ц`, `i_c ${ic}`, nf(f.tp, 1), nf(f.Sp, 0), nf(f.Sd, 0), nf(f.St, 0), `үйлчилгээний (0.5ϑ_р): ${nf(sv.St, 0)} м`, f.St > 1000 ? "> 1000 м — норм хэтэрсэн" : "норм дотор"]); }
    X.step(1); const r = rows.find((q) => q[0] === 80 && q[1] === -9);
    X.result(`<b>Тоормосны зам (ПТР)</b>: S_т = S_п + S_д, S_п = v₀·t_п/3.6, t_п = ${C.ax <= 200 ? "7 − 10" : C.ax <= 300 ? "10 − 15" : "12 − 18"}·i_c/b_т (${C.ax} тэнхлэг), S_д = Σ 4.17(v_н² − v_к²)/(1000·φ_кр·ϑ_р + w_ox + i_c). ` +
      `ϑ_р = ΣK_р/(P + Q) = ${nf(C.th, 3)} (${C.pad === "ci" ? "ширэм" : "композит"} колодк, φ_кр = ${C.pad === "ci" ? "0.27(v + 100)/(5v + 100)" : "0.36(v + 150)/(2v + 150)"}). ` +
      `80 км/ц-ээс −9 ‰ уруудаа: t_п = ${nf(r[2].tp, 1)} с, S_п = ${nf(r[2].Sp, 0)} м, S_д = ${nf(r[2].Sd, 0)} м, <b>S_т = ${nf(r[2].St, 0)} м</b> (бүрэн), үйлчилгээний 0.5ϑ_р-д ${nf(r[3].St, 0)} м — хурдны хязгаар болон өртөөнд зогсохдоо энэ зайнаас өмнө тоормосолно. Нормын (сургалтын) хязгаар 1000 м.`);
  }
  /* ---- график, самбар ---- */
  function replot() {
    const t = P.chart || "vs";
    if (t === "vs") {
      X.chartCfg({ x: "s, км", y: "v, км/ц", type: "line", series: [{ n: "Таны v(s)", c: "#16a34a" }, { n: "Зөвшөөрөх хурд (галт тэрэгний уртаар)", c: "#dc2626" }, { n: "Тоормослох муруй (0.5ϑ_р)", c: "#f59e0b" }, { n: "Жишиг v(s)", c: "#94a3b8" }], xr: [0, RUN_DEF.L / 1000], yr: [0, 90] });
      X.plotClear(); const e = envArr(), lp = [], bp = []; for (let j = 0; j < RT.n; j += 10) { lp.push([+(j * RT.ds / 1000).toFixed(2), e.lE[j]]); bp.push([+(j * RT.ds / 1000).toFixed(2), +Math.min(e.lE[j], e.vb[j]).toFixed(1)]); }
      X.plotSet(0, trace.map((q) => [q[0], q[1]])); X.plotSet(1, lp); X.plotSet(2, bp); if (ref) X.plotSet(3, ref.pts.filter((q, i) => i % 2 === 0).map((q) => [+(q[0] / 1000).toFixed(2), q[1]]));
    } else {
      X.chartCfg({ x: "s, км", y: "t, мин", type: "line", series: [{ n: "Таны t(s)", c: "#16a34a" }, { n: "Хуваарь (шугаман)", c: "#dc2626" }, { n: "Жишиг t(s)", c: "#94a3b8" }], xr: [0, RUN_DEF.L / 1000], yr: undefined });
      X.plotClear(); X.plotSet(0, trace.map((q) => [q[0], q[2]])); if (sched) X.plotSet(1, [[RUN_DEF.s0 / 1000, 0], [RUN_DEF.stopAt / 1000, sched]]); if (ref) X.plotSet(2, ref.pts.filter((q, i) => i % 2 === 0).map((q) => [+(q[0] / 1000).toFixed(2), +(q[2] / 60).toFixed(2)]));
    }
  }
  function nextTarget() {
    const e = envArr(), j = rIdx(RT, S.s); let tgt = null;
    for (let q = j + 1; q < RT.n; q++) { if (RT.lim[q] < RT.lim[q - 1] - 0.5 && RT.lim[q] < S.v + 0.5) { tgt = { s: q * RT.ds, v: RT.lim[q], nm: `хязгаар ${RT.lim[q]}` }; break; } }
    if (!tgt || tgt.s > RUN_DEF.stopAt) tgt = { s: RUN_DEF.stopAt, v: 0, nm: "зогсолт Б" }; void e;
    return tgt;
  }
  function drawBoard() {
    const e = envArr(), L2 = RUN_DEF.L;
    brd.draw((c, W, H) => {
      txt(c, `v(s) — ${C.Lc.sh}, Q ${nf(C.Q, 0)} т, L ${nf(C.Ltr, 0)} м, ϑ_р ${nf(C.th, 2)}`, 18, 24, { f: F(24, 800), c: "#fde68a" });
      const x0 = 60, y0 = H - 46, pw = W - 80, ph = H - 92, Xs = (s) => x0 + s / L2 * pw, Yv = (v) => y0 - v / 90 * ph;
      box2(c, x0, y0 - ph, pw, ph, "#0f172a", "#334155", 2);
      for (let v = 0; v <= 80; v += 20) { line2(c, [[x0, Yv(v)], [x0 + pw, Yv(v)]], "#1e293b", 1); txt(c, String(v), x0 - 8, Yv(v), { f: F(16, 700), a: "right", c: "#94a3b8" }); }
      for (let km = 0; km <= 18; km += 2) txt(c, String(km), Xs(km * 1000), y0 + 18, { f: F(16, 700), a: "center", c: "#94a3b8" });
      for (let j = 0; j < RT.n; j += 20) { const ig = RT.gi[j]; c.fillStyle = ig > 0.5 ? "#7f1d1d" : ig < -0.5 ? "#14532d" : "#334155"; c.fillRect(Xs(j * RT.ds), y0 + 30, pw / RT.n * 20 + 1, 10); }
      const lp = [], bp = []; for (let j = 0; j < RT.n; j += 4) { lp.push([Xs(j * RT.ds), Yv(e.lE[j])]); bp.push([Xs(j * RT.ds), Yv(Math.min(e.lE[j], e.vb[j]))]); }
      line2(c, lp, "#ef4444", 3); line2(c, bp, "#f59e0b", 2, [8, 6]);
      if (ref) line2(c, ref.pts.map((q) => [Xs(q[0]), Yv(q[1])]), "#64748b", 2);
      if (trace.length > 1) line2(c, trace.map((q) => [Xs(q[0] * 1000), Yv(q[1])]), "#4ade80", 4);
      c.fillStyle = "#facc15"; c.beginPath(); c.arc(Xs(S.s), Yv(S.v), 8, 0, TAU); c.fill();
      line2(c, [[Xs(RUN_DEF.stopAt), y0], [Xs(RUN_DEF.stopAt), y0 - ph]], "#38bdf8", 2, [4, 4]); line2(c, [[Xs(RUN_DEF.sig), y0], [Xs(RUN_DEF.sig), y0 - ph]], "#ef4444", 2, [2, 4]);
    });
  }
  function klubDraw() {
    const e = envArr(), j = rIdx(RT, S.s), vl = e.lE[j], tg = nextTarget(), bp = brakePath(C, Math.max(S.v, 1), S.ia, 0.5);
    const s = [`${nf(S.v, 0)} км/ц  (≤ ${vl})`, `→ ${tg.nm}: ${nf(tg.s - S.s, 0)} м`, `S_т(0.5ϑ) ${nf(bp.St, 0)} м`, `П ${u.k}/${C.Lc.np}  Т ${emg ? "ЯАРАЛТАЙ" : bst}`];
    const k = s.join("|") + klub; if (k === klubS._k) return; klubS._k = k;
    klubS.set((c, W, H) => s.forEach((l, i) => txt(c, l, 14, H * (i + 0.5) / s.length, { f: FM(i === 0 ? 40 : 30), c: i === 0 ? (klub === 2 ? "#f87171" : klub === 1 ? "#fbbf24" : "#86efac") : i === 2 && bp.St > tg.s - S.s && tg.s - S.s < 3000 ? "#fbbf24" : "#7dd3fc" })));
  }
  const I = {
    title: "Галт тэрэгний хөдөлгөөний тэгшитгэл: машинист гараар туулах, тоормосны зам, онож зогсох",
    goal: "Ачааны галт тэргийг өртөө А-аас Б хүртэл (18.4 км, өгсүүр 9 ‰, уруу −9 ‰, муруйн ба түр хязгаарлалт) <b>машинистын хянагч, тоормосны кран, элс</b>-ээр гараар туулах: хөдөлгөөний тэгшитгэл <b>dv/dt = ζ(f_к − w_к − b_т)</b>-ийг бодит хугацаанд интегралчилж v(s), t(s) муруйг гаргах; <b>хурдны хязгаарыг галт тэрэгний бүх уртаар</b> барих; <b>ПТР-ийн тоормосны зам S_т = S_п + S_д</b>-аар урьдчилан тоормослох цэгийг тодорхойлох; өртөөнд <b>±20 м</b> онож зогсох, хуваарийн хугацааг барих.",
    kit: ["Галт тэрэг: 2ТЭ116 (1–3 секц) эсвэл ТЭМ2 + ачааны вагонууд (сургалтын утга)", "Машинистын хянагч (15/8 позиц), тоормосны кран (үйлчилгээний 4 шат, яаралтай)", "КЛУБ-У (хурд, зөвшөөрөх хурд, зорилтын цэг, автостоп)", "Хэсгийн уртааш профиль ба хурдны хязгаарын хуудас, хөдөлгөөний хуваарь"],
    theory: "<p><b>Хөдөлгөөний тэгшитгэл:</b> dv/dt = ζ·(f_к − w_к − b_т), ζ ≈ 120 км/ц² /(Н/кН) (эргэх массын коэффициент γ ≈ 0.06), f_к = F_к/((P + Q)g), w_к = w₀ + i_дундаж + w_r; галт тэргийг тархсан масс гэж үзэж өгсүүр, муруйг <b>галт тэрэгний уртаар дундажлана</b>. Сул явалтад зүтгүүрийн эсэргүүцэл w_x = 2.4 + 0.011v + 0.00035v².</p>" +
      "<p><b>Тоормос</b> (ПТР): b_т = 1000·φ_кр·ϑ_р·β; композит колодк φ_кр = 0.36(v + 150)/(2v + 150), ширэм 0.27(v + 100)/(5v + 100); ϑ_р = ΣK_р/(P + Q). <b>Бэлтгэлийн хугацаа</b> — энэ хугацаанд тоормосны хүч тэг гэж үзнэ: ачааны ≤ 200 тэнхлэг t_п = 7 − 10·i_c/b_т, 200–300: 10 − 15·i_c/b_т, &gt; 300: 12 − 18·i_c/b_т (уруудаа i_c &lt; 0 ⇒ t_п өснө). <b>S_т = v₀·t_п/3.6 + Σ 4.17(v_н² − v_к²)/(1000φ_кр·ϑ_р + w_ox + i_c)</b>. Суллалт ≈ 25 с (сургалтын).</p>" +
      "<p><b>Хурдны хязгаар</b> толгой хязгаарлалтад орохоос галт тэрэгний сүүл гарах хүртэл үйлчилнэ. Хаалттай дохиог давах (SPAD) — ноцтой зөрчил; v &gt; v_зөвш + 8 км/ц үед КЛУБ автостоп. <b>Жишиг туулалт</b> — тогтмол алгоритм: бүрэн зүтгэлт → хурд барих → тоормослох муруйнаас 1.5 км өмнө гүйлт → 0.5ϑ_р тоормос; хуваарь = жишиг × 1.05.</p>",
    safety: "Пневмо тоормос ажиллаж байхад зүтгэлт өгөхгүй — галт тэрэг сунах/шахагдах хүчнээс автосцепка тасарна. Ачааны урт галт тэргийг суллахад бүх вагон суллагдах хүртэл (≈ 25–60 с) хүлээж байж зүтгэлт өгнө. Хурдны хязгаарыг галт тэрэгний сүүл хязгаарлалтаас гартал барина. Хий эргэлтэд позицийг бууруулж элс цацна; уруудаа тоормосны шатыг дахин дахин хийхдээ шугамыг цэнэглэх хугацааг тооцно. Хаалттай дохионы өмнө урьдчилан, тоормосны замаас их зайнаас тоормосолно.",
    steps: ["Галт тэрэг (зүтгүүр, Q, колодк) ба хэсгийн нөхцөлийг сонгоод жишиг туулалтаар хуваарийн хугацааг ав", "Тоормосны замыг (ПТР) 40, 60, 80 км/ц-д тэгш ба уруу замд тооцоол", "Позицийг нэмж хөдөлж, хурдны хязгаарыг галт тэрэгний бүх уртаар барьж туул", "Тоормослох цэгийг S_т-ээр тооцож өртөө Б-д ±20 м онож зогс", "Өөрийн v(s), t(s)-ийг жишигтэй харьцуулж хуваарь, түлш, зөрчлөө дүгнэ"],
    params: [
      { k: "loco", n: "Зүтгүүр", opts: LOC_D.map((k) => [k, LOC[k].n]), v: "te116" },
      { k: "sec", n: "Секцийн тоо (СМЕ)", min: 1, max: 3, step: 1, v: 2 },
      { k: "wag", n: "Вагоны төрөл", opts: Object.entries(WAG).map(([k, w]) => [k, w.n]), v: "gon" },
      { k: "nW", n: "Вагоны тоо", min: 5, max: 90, step: 1, v: 45 },
      { k: "pad", n: "Тоормосны колодк", opts: [["co", "Композит (φ_кр = 0.36(v+150)/(2v+150))"], ["ci", "Ширэм (φ_кр = 0.27(v+100)/(5v+100))"]], v: "co" },
      { k: "rail", n: "Зам төмрийн нөхцөл", opts: Object.entries(RAIL).map(([k, v]) => [k, v[0]]), v: "dry" },
      { k: "tsr", n: "Түр хязгаарлалт 25 км/ц (10.2–10.7 км)", bool: true, v: true },
      { k: "warp", n: "Хугацааны хурдасгал", opts: [["1", "×1 (бодит)"], ["5", "×5"], ["10", "×10"], ["20", "×20"]], v: "10" },
      { k: "chart", n: "График", opts: [["vs", "v(s): хурд, хязгаар, тоормослох муруй"], ["ts", "t(s): хугацаа ба хуваарь"]], v: "vs" },
    ],
    actions: [{ k: "go", n: "Явах / Түр зогсоох", icon: "play", pri: true }, { k: "up", n: "Позиц ▲", icon: "plus" }, { k: "dn", n: "Позиц ▼", icon: "minus" }, { k: "zero", n: "Гүйлт (0 позиц)", icon: "pause" },
      { k: "bup", n: "Тоормос ▲ (шат)", icon: "stop" }, { k: "brel", n: "Тоормос суллах", icon: "reset" }, { k: "emg", n: "Яаралтай тоормос", icon: "alert" }, { k: "sand", n: "Элс", icon: "drop", hold: true },
      { k: "bp", n: "Тоормосны зам (ПТР)", icon: "calc" }, { k: "ref", n: "Жишиг туулалт", icon: "timer" }],
    chart: { x: "s, км", y: "v, км/ц", type: "line", series: [{ n: "v" }] },
    cols: ["Хэмжилт", "s, км / v", "t, мин / i", "Δs, м / t_п", "S_п / Δv", "S_д / t хэтр.", "S_т / хий эрг.", "Тайлбар", "Дүгнэлт"],
    view: { pos: [0, 7.2, 20.5], target: [0, 3.6, 0] },
    reset() { apply(true); X.result(null); drawBoard(); klubDraw(); },
    onParam(k) {
      if (k === "chart") { replot(); return; }
      if (k === "warp") return;
      if (k === "loco") { const mx = P.loco === "tem2" ? 2 : 3; if (+P.sec > mx) X.setParam("sec", mx); }
      if (k === "rail") { u.kr = RAIL[P.rail]?.[1] ?? 1; return; }
      if (S && S.s > RUN_DEF.s0 + 5 && !done) X.note("Галт тэрэг/хэсгийн өөрчлөлт — туулалт эхнээс эхэлнэ");
      apply(k === "tsr"); drawBoard();
    },
    onAction(k, down) {
      if (!S) apply(true);
      if (k === "sand") { u.sand = !!down; return; }
      if (done && ["go", "up", "dn", "zero", "bup", "brel", "emg"].includes(k)) { X.note("Туулалт дууссан — «Эхнээс»-ээр шинээр эхэл", true); return; }
      if (k === "go") togglePause();
      else if (k === "up") setNotch(u.k + 1); else if (k === "dn") setNotch(u.k - 1); else if (k === "zero") setNotch(0);
      else if (k === "bup") { if (emg) return; setBrake(bst + 1); if (paused) togglePause(false); }
      else if (k === "brel") { if (emg && S.v > 0.1) { X.note("Яаралтай тоормослолтыг галт тэрэг бүрэн зогссоны дараа л суллана", true); return; } emg = false; setBrake(0); }
      else if (k === "emg") { emg = true; V.emg++; u.k = 0; ctlH.rotation.y = 0; setBrake(4); if (paused) togglePause(false); }
      else if (k === "bp") bpTable(); else if (k === "ref") computeRef(false);
      drawBoard(); klubDraw();
    },
    tick(dt) {
      if (!S) return; dt = Math.min(0.05, dt);
      if (!paused && !done) { const tot = dt * num(P.warp, 1, 20, 10), n = Math.max(1, Math.ceil(tot / 0.05)), h = tot / n; for (let i = 0; i < n && !done; i++) step(h); }
      const x = sx(S.s), y = sy(S.s); trn.position.set(x, y + 0.06, PZ); trLoco.position.x = -0.09; trW.position.x = -0.18 - trW.scale.x / 2; cone.position.set(0, 0.35 + 0.05 * Math.sin(S.t * 3), 0);
      const ang = Math.atan2(sy(S.s + 50) - sy(S.s - 50), sx(S.s + 50) - sx(S.s - 50)); trn.rotation.z = ang;
      if (g4(dt)) drawBoard(); if (g8(dt)) klubDraw();
    },
    read() {
      if (!S) return []; const e = envArr(), vl = e.lE[rIdx(RT, S.s)], bp = brakePath(C, Math.max(S.v, 1), S.ia, 1);
      return [["s · t", `${nf(S.s / 1000, 3)} км · ${nf(S.t / 60, 2)} мин`], ["v (зөвшөөрөх)", `${nf(S.v, 1)} (${vl})`, "км/ц"], ["Позиц · тоормос", `${u.k}/${C.Lc.np} · ${emg ? "яаралтай" : `шат ${bst}`} (b ${nf(S.br.cur * 100, 0)} %)`], ["F_к · B_т · W", `${nf(S.Fk, 0)} · ${nf(S.Bp, 0)} · ${nf(S.W, 0)}`, "кН"],
        ["i_дундаж (галт тэрэг)", nf(S.ia, 2), "‰"], ["Тоормосны зам (ПТР, бүрэн)", nf(bp.St, 0), "м"], ["Хуваарь · түлш", `${sched || "—"} мин · ${nf(V.fuel, 0)} кг`], ["Төлөв", done ? "дууссан" : paused ? "түр зогссон" : S.slip ? "ХИЙ ЭРГЭЛТ" : S.br.tmr > 0 ? `тоормос бэлтгэл ${nf(S.br.tmr, 0)} с` : "явж байна"]];
    },
    busy: () => !!S && !paused && !done,
    snap: () => S ? { s: +S.s.toFixed(1), v: +S.v.toFixed(2), t: +S.t.toFixed(1), k: u.k, bst, emg, done: !!done, go: !paused, V: { ...V }, trace: trace.slice(-300) } : null,
    load(s) {
      // профиль (RT) ба C-г параметрийн өөрчлөлтөөр onParam → apply аль хэдийн шинэчилсэн; restart (computeRef + S шинэчлэл) зөвхөн анх эсвэл удирдагч эхнээс нь эхлүүлсэн үед
      if (!s || typeof s !== "object") return;
      if (!S) apply(true); else if (fin(+s.t, 0) < S.t - 60) restart();
      if (!s.done && done) done = null;
      S.s = num(s.s, 0, RUN_DEF.L, RUN_DEF.s0); S.v = num(s.v, 0, 150, 0); S.t = num(s.t, 0, 36000, 0); u.k = clamp(Math.round(fin(+s.k, 0)), 0, C.Lc.np); bst = clamp(Math.round(fin(+s.bst, 0)), 0, 4); emg = !!s.emg; setBrake(bst); S.br.cur = S.br.tgt = u.beta;
      if (s.V && typeof s.V === "object") for (const f of ["overT", "maxOver", "slips", "tb", "autostop", "fuel", "emg"]) V[f] = num(s.V[f], 0, 1e6, 0);
      V.spad = !!s.V?.spad; acc.fuel = V.fuel; trace = Array.isArray(s.trace) ? s.trace.slice(-300).filter((q) => Array.isArray(q) && q.length >= 3).map((q) => [num(q[0], 0, 30, 0), num(q[1], 0, 150, 0), num(q[2], 0, 600, 0)]) : [];
      if (s.done) { if (!done) done = { err: S.s - RUN_DEF.stopAt, tm: S.t / 60, dev: 0 }; paused = true; X.act("go", { on: false }); }
      else if (typeof s.go === "boolean" && s.go === paused) togglePause(!s.go); // удирдагчтай зэрэг явна (load хооронд үсрэхгүй)
      const tk = trace.length + ":" + (trace.length ? trace[trace.length - 1].join(",") : ""); if (tk !== trK) { trK = tk; replot(); } drawBoard();
    },
    dispose() { if (marks) kill(marks); },
  };
  return I;
};

/* ======================= energy — нэг аяллын эрчим хүчний баланс, жолоодлогын стратеги ======================= */
// 63.5 км хэсэг: өртөө А (0.3 км) → Б (24.5 км) → В (46 км) → Г (63.2 км); өгсүүр ≤ 9 ‰, уруу ≤ −8 ‰, муруйн ба өртөөний хурдны хязгаар (сургалтын)
const ENR_DEF = { L: 63500, vG: 80, s0: 300,
  els: [[1500, 0, 0], [3000, 5, 0], [2000, 8, 0], [1500, 2, 800], [2500, -6, 0], [2000, -3, 0], [3500, 0, 0], [2500, 4, 0], [2000, 0, 0], [2000, -2, 0], [2500, 0, 0], [3000, 6, 0], [2500, 9, 700],
    [2000, 3, 0], [3500, -8, 0], [2000, -4, 500], [3000, 0, 0], [2000, 3, 0], [3500, 0, 0], [2500, -3, 0], [3000, -7, 0], [1500, -2, 600], [3000, 4, 0], [2500, 7, 0], [2000, 0, 0], [2500, -1, 0]],
  lims: [[0, 1200, 40], [23900, 25100, 40], [28000, 30500, 70], [36000, 38000, 60], [45400, 46600, 40], [52000, 53500, 65], [62400, 63500, 40]],
  stops: [[24500, "Өртөө Б", 10], [46000, "Өртөө В", 10], [63200, "Өртөө Г", 0]] };
// 42.5 МДж/кг ⇒ 11.8 кВт·ц/кг; нягт 0.84 кг/л; 3.17 кг CO₂/кг түлш; цахилгаан ≈ 1.1 кг CO₂/кВт·ц (нүүрсний эх үүсвэр); уламжлалт түлш 1.43 (бүгд сургалтын)
const ENR_X = { kwh: 11.8, rho: 0.84, co2d: 3.17, co2e: 1.1, ut: 1.43 };
const ENR_MC = ["#38bdf8", "#f97316", "#facc15", "#22c55e", "#a78bfa"]; // 0 гүйлт, 1 зүтгэлт, 2 пневмо тоормос, 3 цахилгаан тоормос, 4 зогсолт
const ENR_MN = ["гүйлт", "зүтгэлт", "колодк", "цах. тоормос", "зогсолт"];
function enStrat(P) {
  const own2 = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k); // snapshot-оос ирсэн утгыг цагаан жагсаалтаар
  const loco = own2(LOC, P.loco) ? P.loco : "te116", mx = loco === "te116" ? 3 : 2;
  return { loco, sec: loco === "el" ? 2 : clamp(Math.round(fin(+P.sec, 2)), 1, mx), wag: own2(WAG, P.wag) ? P.wag : "gon", nW: clamp(Math.round(fin(+P.nW, 45)), 5, 80),
    vset: clamp(Math.round(fin(+P.vset, 80) / 5) * 5, 50, 80), coast: clamp(Math.round(fin(+P.coast, 0) / 250) * 250, 0, 4000), down: !!P.down, regen: !!P.regen,
    dwell: clamp(Math.round(fin(+P.dwell, 10)), 2, 30), aess: !!P.aess };
}
function enCfg(s) {
  const Lc = locN(s.loco, s.sec), Wg = WAG[s.wag] || WAG.gon, Q = s.nW * Wg.q;
  return { Lc, Wg, nW: s.nW, Q, ax: Lc.ax + s.nW * Wg.ax, Ltr: Lc.len + s.nW * Wg.len, pad: "co", th: (s.nW * Wg.ax * Wg.Kc + Lc.K) / (Lc.P + Q), cwr: true, m: Lc.P + Q };
}
const enStr = (s) => `${LOC[s.loco].sh}${s.loco === "el" ? "" : `×${s.sec}`}, v ${s.vset}, гүйлт ${nf(s.coast / 1000, 2)} км${s.down ? ", уруудаа гүйлт" : ""}${s.loco === "el" ? (s.regen ? ", сэргээх" : ", сэргээхгүй") : s.aess ? ", AESS" : ""}`;
function enSum(C, r, P) {
  const A = r.A, d = C.Lc.kind === "d", km = Math.max(0.1, A.km), tkm = C.Q * km, Enet = d ? 0 : A.Ecat - A.Ereg, L = A.fuel / ENR_X.rho;
  const fuelP = num(P.fuelP, 1500, 6000, 3200), elP = num(P.elP, 50, 800, 300), Ein = d ? A.fuel * ENR_X.kwh : A.Ecat;
  const inM = A.Ak + A.Agd, outM = A.Aw + A.Ar + A.Agu + A.Abp + A.Abe;
  return { d, km, tkm, fuel: A.fuel, L, Enet, q: d ? A.fuel : Enet, e: d ? A.fuel * 1e4 / tkm : Enet * 1e4 / tkm, eut: d ? A.fuel * ENR_X.ut * 1e4 / tkm : 0,
    cost: d ? L * fuelP : Enet * elP, co2: d ? A.fuel * ENR_X.co2d : Enet * ENR_X.co2e, t: r.t / 60, Ein, inM, outM, res: inM - outM, eta: A.Ak / Math.max(1, d ? Ein : Enet), brk: A.Abp + (d || !A.Ereg ? A.Abe : A.Abe - A.Ereg / 0.8), fail: r.fail };
}
M.energy = (X) => {
  const P = X.p, low = isLow();
  const RT = mkRoute(ENR_DEF), PX0 = -7.6, PX1 = 7.6, PB = 1.0, PZ = -1.3, KZ = 0.04, DQ = 100, NQ = Math.ceil(ENR_DEF.L / DQ) + 1;
  let cur = null, base = null, ref = null, refKey = "", job = null, par = [], best = null, play = null;
  const g4 = gate(4), g8 = gate(8);
  const sx = (s) => PX0 + (PX1 - PX0) * clamp(s / ENR_DEF.L, 0, 1), sy = (s) => PB + 0.4 + (rInterp(RT, RT.el, s) - RT.lo) * KZ;
  /* ---- 3D: профиль (налуугаар будсан), горимын хоёр зурвас (одоогийн / суурь), өртөө, контакт сүлжээ, галт тэрэг, зарцуулалтын хэмжүүр, Sankey ---- */
  {
    const N = NQ, pos = new Float32Array(N * 4 * 3), colA = new Float32Array(N * 4 * 3), idx = [];
    for (let q = 0; q < N; q++) {
      const s = q * DQ, x = sx(s), y = sy(s), ig = RT.gi[rIdx(RT, s)], c = ig > 0.5 ? [0.75 + 0.02 * ig, 0.42 - 0.025 * ig, 0.3] : ig < -0.5 ? [0.3, 0.62 - 0.02 * ig, 0.36] : [0.6, 0.6, 0.56];
      [[x, PB, PZ + 0.5], [x, y, PZ + 0.5], [x, y, PZ - 0.5], [x, PB, PZ - 0.5]].forEach((p, k) => { pos.set(p, (q * 4 + k) * 3); const d = k === 1 || k === 2 ? 0.9 : 0.55; colA.set([c[0] * d, c[1] * d, c[2] * d], (q * 4 + k) * 3); });
      if (q > 0) { const a = (q - 1) * 4, b = q * 4; idx.push(a, b, a + 1, b, b + 1, a + 1, a + 1, b + 1, a + 2, b + 1, b + 2, a + 2, a + 3, a + 2, b + 3, b + 3, a + 2, b + 2); }
    }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("color", new T.BufferAttribute(colA, 3)); g.setIndex(idx); g.computeVertexNormals();
    const prof = new T.Mesh(g, own(X, "#ffffff", { r: 0.85, vc: true })); X.g.add(prof);
    X.tag(prof, `Хэсгийн уртааш профиль 63.5 км (босоо масштаб томруулсан): улаан — өгсүүр (≤ 9 ‰), ногоон — уруу (≤ −8 ‰); өндрийн зөрүү ${nf(RT.hi - RT.lo, 0)} м`);
  }
  const MCc = ENR_MC.map((h) => { const c = X.col(h); return [c.r, c.g, c.b]; }), stripM = own(X, "#ffffff", { r: 0.7, vc: true, side: true });
  function mkStrip(z, w, nm) {
    const pos = new Float32Array(NQ * 2 * 3), col = new Float32Array(NQ * 2 * 3).fill(0.5), idx = [];
    for (let q = 0; q < NQ; q++) { const s = q * DQ, x = sx(s), y = sy(s) + 0.02; pos.set([x, y, z + w / 2, x, y, z - w / 2], q * 6); if (q > 0) { const a = (q - 1) * 2, b = q * 2; idx.push(a, b, a + 1, b, b + 1, a + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("color", new T.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T.Mesh(g, stripM); m.renderOrder = 2; X.g.add(m); X.tag(m, nm); return { m, col, attr: g.attributes.color };
  }
  const stC = mkStrip(PZ + 0.24, 0.42, "Одоогийн стратегийн горим (зурвас): улбар — зүтгэлт, цэнхэр — гүйлт, шар — колодкийн тоормос, ногоон — цахилгаан тоормос, ягаан — зогсолт");
  const stB = mkStrip(PZ - 0.24, 0.42, "Суурь хувилбарын горим (зурвас) — харьцуулахад");
  function paint(st, pts) {
    let k = 0; const n = pts ? pts.length : 0;
    for (let q = 0; q < NQ; q++) {
      const s = q * DQ; let c = null;
      if (n && s >= pts[0][0] && s <= pts[n - 1][0]) { while (k < n - 1 && pts[k + 1][0] <= s) k++; c = MCc[pts[k][3]] || MCc[0]; }
      for (let e = 0; e < 2; e++) { const o = (q * 2 + e) * 3; if (c) { st.col[o] = c[0]; st.col[o + 1] = c[1]; st.col[o + 2] = c[2]; } else { st.col[o] = st.col[o + 1] = st.col[o + 2] = 0.45; } }
    }
    st.attr.needsUpdate = true;
  }
  for (const [s, nm] of [[ENR_DEF.s0, "Өртөө А"], ...ENR_DEF.stops.map((q) => [q[0], q[1]])]) {
    const pl = X.box(0.7, 0.08, 0.3, "#cbd5e1"); pl.position.set(sx(s), sy(s) - 0.02, PZ + 0.65); X.g.add(pl); X.label(nm, [sx(s), sy(s) + 0.75, PZ + 0.65]);
  }
  // контакт сүлжээ (25 кВ) — зөвхөн цахилгаан зүтгүүрт харагдана
  const cat = new T.Group(); X.g.add(cat); const poles = [], wire = [];
  for (let s = 0; s <= ENR_DEF.L; s += 1000) poles.push([sx(s), sy(s), PZ - 0.62]);
  const pg = new T.BoxGeometry(0.03, 0.62, 0.03); pg.translate(0, 0.31, 0); inst(X, pg, X.mat("#64748b", { m: 0.4 }), poles, null, cat);
  const ag = new T.BoxGeometry(0.02, 0.02, 0.62); ag.translate(0, 0.6, 0.31); inst(X, ag, X.mat("#64748b", { m: 0.4 }), poles, null, cat); // консол
  for (let s = 0; s <= ENR_DEF.L; s += 500) wire.push(new T.Vector3(sx(s), sy(s) + 0.56, PZ - 0.05));
  cat.add(new T.Line(new T.BufferGeometry().setFromPoints(wire), new T.LineBasicMaterial({ color: X.col("#334155") }))); X.tag(cat, "Контакт сүлжээ 25 кВ 50 Гц: тулгуур ≈ 1 км тутам (схем); сэргээх тоормосны энерги сүлжээгээр бусад галт тэрэгт очно");
  // галт тэрэгний заагч
  const trn = new T.Group(); X.g.add(trn); const trLoco = X.box(0.2, 0.12, 0.13, "#166534"); trn.add(trLoco); const trW = X.box(1, 0.1, 0.11, "#7c4a2d"); trn.add(trW);
  const cone = new T.Mesh(new T.ConeGeometry(0.11, 0.26, 12), X.mat("#facc15", { e: "#facc15", ei: 0.6 })); cone.rotation.x = Math.PI; trn.add(cone); X.tag(trn, "Галт тэрэг (дахин тоглуулалт): толгой — шар заагч");
  // зарцуулалтын хэмжүүр (шилэн цилиндр): одоогийн аяллын хуримтлагдсан түлш / кВт·ц, суурийн түвшин — цагираг
  const mtr = new T.Group(); X.add(mtr, 6.2, 0, 3.2);
  mtr.add(at(X.box(1.0, 0.2, 1.0, "#334155"), 0, 0, 0)); const glass = X.cyl(0.34, 0.34, 2.6, own(X, "#e2e8f0", { op: 0.22 })); glass.position.y = 0.2; mtr.add(glass);
  const fillM = own(X, "#f59e0b", { r: 0.4, e: "#b45309", ei: 0.25 }), fill = X.cyl(0.31, 0.31, 1, fillM); fill.position.y = 0.21; fill.scale.y = 0.001; mtr.add(fill);
  const ring = new T.Mesh(new T.TorusGeometry(0.37, 0.025, 8, 32), X.mat("#94a3b8", { m: 0.5 })); ring.rotation.x = Math.PI / 2; ring.visible = false; mtr.add(ring);
  X.tag(mtr, "Зарцуулалтын хэмжүүр: дахин тоглуулахад хуримтлагдсан түлш (кг) эсвэл сүлжээний цэвэр кВт·ц; цагираг — суурь хувилбарын түвшин", () => act("run"));
  const scr = X.screen(2.6, 1.3, { px: 520, bg: "#04101c", fg: "#7dd3fc" }); scr.mesh.position.set(-5.6, 1.55, 3.3); scr.mesh.rotation.x = -0.3; X.g.add(scr.mesh);
  X.add(X.box(0.2, 1.0, 0.2, "#334155"), -5.6, 0, 3.15); X.tag(scr.mesh, "Бортын энергийн тоолуур: хугацаа, байршил, хурд, горим, хуримтлагдсан зарцуулалт");
  const brd = board(X, 12.4, 5.2, 1024, { bg: "#0b1220" }); brd.mesh.position.set(0, 7.0, -3.4); X.g.add(brd.mesh);
  X.tag(brd.mesh, "Энергийн урсгалын (Sankey) диаграм: эх үүсвэр → алдагдал, туслах хэрэгцээ → обод дээрх ажил → эсэргүүцэл, өргөлт, тоормос");
  /* ---- загвар ---- */
  function act(k) { I.onAction(k, true); }
  function getRef(s) {
    const key = [s.loco, s.sec, s.wag, s.nW, s.dwell].join("|"); if (ref && key === refKey) return ref;
    const C = enCfg(s), r = simTrip(C, RT, { vset: 80, coast: 0, down: false, regen: s.regen, beta: 0.5, dwell: s.dwell, aess: s.aess }), run = (r.t - r.A.tDw) / 60;
    ref = { r, C, sched: r.fail ? 0 : Math.ceil(run * 1.06 * 2) / 2 + r.A.tDw / 60 }; refKey = key; return ref;
  }
  function simS(s) { const C = enCfg(s), r = simTrip(C, RT, { vset: s.vset, coast: s.coast, down: s.down, regen: s.regen, beta: 0.5, dwell: s.dwell, aess: s.aess }); return { s, C, r, m: enSum(C, r, P) }; }
  function rowOf(nm, o, sched) {
    const m = o.m, late = sched && m.t > sched + 1e-6;
    X.row([nm, enStr(o.s), `${nf(m.t, 1)} (${sched ? nf(sched, 1) : "—"})`, m.d ? `${nf(m.fuel, 0)} кг` : `${nf(m.Enet, 0)} кВт·ц`, m.d ? nf(m.e, 1) : `${nf(m.e, 0)} кВт·ц`, nf(o.r.A.Ak, 0), nf(m.brk, 0),
      `${nf(m.cost / 1000, 0)} мян.₮ · ${nf(m.co2, 0)}`, m.fail ? "зогссон — хэт хүнд" : late ? "хоцорсон" : "хуваарьт багтсан"]);
  }
  function runCur(quiet) {
    const s = enStrat(P), rf = getRef(s); cur = simS(s); paint(stC, cur.r.pts); trW.scale.x = Math.max(0.05, cur.C.Ltr / ENR_DEF.L * (PX1 - PX0)); cat.visible = s.loco === "el";
    fillM.color.copy(X.col(cur.m.d ? "#f59e0b" : "#22d3ee")); fillM.emissive.copy(X.col(cur.m.d ? "#b45309" : "#0e7490"));
    play = quiet ? null : { i: 0, t: 0 }; if (quiet) placeAt(cur.r.pts.length - 1, 1); else placeAt(0, 0);
    if (!quiet) {
      rowOf("Аялал", cur, rf.sched); const m = cur.m, A = cur.r.A;
      X.result(cur.r.fail ? `<b>Галт тэрэг өгсүүрт зогслоо</b> — ${esc(cur.C.Lc.n)}, Q = ${nf(cur.C.Q, 0)} т: зүтгэх хүч хүрэлцэхгүй. Вагоны тоог багасга эсвэл секц нэм (жингийн норм — «trac» лаборатори).` :
        `<b>Аяллын дүн</b> — ${esc(enStr(cur.s))}; Q = ${nf(cur.C.Q, 0)} т, ${nf(m.km, 1)} км, ${nf(m.tkm / 1e4, 1)}·10⁴ т·км брутто. Хугацаа <b>${nf(m.t, 1)} мин</b> (хуваарь ${rf.sched ? nf(rf.sched, 1) : "—"} мин, зогсолт ${nf(A.tDw / 60, 0)} мин). ` +
        (m.d ? `Түлш <b>${nf(m.fuel, 0)} кг</b> (${nf(m.L, 0)} л; сул ажиллагаа ${nf(A.fuelIdle, 0)} кг) ⇒ <b>${nf(m.e, 1)} кг/10⁴ т·км</b> (уламжлалт ${nf(m.eut, 1)} кг у.т.); ` : `Сүлжээнээс ${nf(A.Ecat, 0)} кВт·ц, сэргээж буцаасан ${nf(A.Ereg, 0)} кВт·ц ⇒ цэвэр <b>${nf(m.Enet, 0)} кВт·ц</b>, <b>${nf(m.e, 0)} кВт·ц/10⁴ т·км</b>; `) +
        `обод дээрх ажил A_к = ${nf(A.Ak, 0)} кВт·ц (эх үүсвэрээс ${nf(m.eta * 100, 0)} %), тоормосонд шатсан ${nf(m.brk, 0)} кВт·ц; зардал ≈ <b>${nf(m.cost / 1000, 0)} мянган ₮</b>, CO₂ ≈ ${nf(m.co2 / 1000, 2)} т (сургалтын утга).`);
    }
    replot(); drawBoard(); meter();
  }
  function placeAt(i, f) {
    const p = cur?.r.pts; if (!p || !p.length) return; const a = p[clamp(i, 0, p.length - 1)], b = p[clamp(i + 1, 0, p.length - 1)], s = lerp(a[0], b[0], f);
    trn.position.set(sx(s), sy(s) + 0.08, PZ + 0.24); trLoco.position.x = -0.1; trW.position.x = -0.2 - trW.scale.x / 2;
    trn.rotation.z = Math.atan2(sy(s + 400) - sy(s - 400), sx(s + 400) - sx(s - 400));
  }
  function meter() {
    const p = cur?.r.pts, pb = base?.r.pts, top = Math.max(1, cur ? cur.m.q : 1, base ? base.m.q : 0) * 1.15;
    const q = p && p.length ? (play ? p[play.i][5] : p[p.length - 1][5]) : 0; fill.scale.y = Math.max(0.001, 2.5 * q / top);
    const rv = !!pb && !!base && base.m.d === (cur ? cur.m.d : true); ring.visible = rv; if (rv) ring.position.y = 0.21 + 2.5 * base.m.q / top;
  }
  function scrDraw() {
    const p = cur?.r.pts; let l;
    if (!p || !p.length) l = ["Энергийн тоолуур", "«Аялал»-ыг дар", "", ""];
    else { const k = play ? play.i : p.length - 1, a = p[k]; l = [`t ${nf(a[2] / 60, 1)} мин  s ${nf(a[0] / 1000, 1)} км`, `v ${nf(a[1], 0)} км/ц · ${ENR_MN[a[3]] || ""}`, cur.m.d ? `түлш ${nf(a[5], 1)} кг` : `цэвэр ${nf(a[5], 0)} кВт·ц`, `N обод ${nf(a[4], 0)} кВт`]; }
    const key = l.join("|"); if (key === scr._k) return; scr._k = key;
    scr.set((c, W, H) => l.forEach((s, i) => txt(c, s, 14, H * (i + 0.5) / l.length, { f: FM(i === 0 ? 30 : 28), c: i === 2 ? "#fbbf24" : "#7dd3fc" })));
  }
  /* ---- Sankey ---- */
  function drawBoard() {
    brd.draw((c, W, H) => {
      if (!cur || cur.r.fail) { txt(c, cur ? "Аялал гүйцээгүй — энергийн баланс байхгүй" : "Энергийн урсгал: «Аялал»-ыг дарж стратегиа туул", W / 2, H / 2, { f: F(28, 800), a: "center", c: "#94a3b8" }); return; }
      const A = cur.r.A, m = cur.m, d = m.d;
      txt(c, "Энергийн урсгал, кВт·ц", 16, 24, { f: F(26, 800), c: "#fde68a" });
      txt(c, `${!d && A.Ereg > 0 ? `↩ сүлжээнд буцсан ${nf(A.Ereg, 0)} · ` : ""}баланс A_к + A_уруу − ΣA = ${nf(m.res, 1)}`, W - 16, 24, { f: F(21, 700), a: "right", c: d ? "#94a3b8" : "#86efac" });
      const top = 52, gap = 8, nw = 18, hh = H - top - 12, src = Math.max(1, d ? m.Ein : A.Ecat);
      const outs = [["Эсэргүүцэл w₀", A.Aw, "#64748b"], ["Муруй w_r", A.Ar, "#0ea5e9"], ["Өргөлт", A.Agu, "#dc2626"], ["Колодк", A.Abp, "#facc15"], [d ? "Реостат" : A.Ereg > 0 ? "Сэргээх" : "Цах. тоормос", A.Abe, "#22c55e"]].filter((q) => q[1] >= 0.5);
      let sc = (hh - 4 * gap) / (src + A.Agd); for (let it = 0; it < 30 && outs.reduce((t, q) => t + Math.max(q[1] * sc, 50) + gap, 0) > hh; it++) sc *= 0.94;
      const band = (x0, y0, h0, x1, y1, h1, col) => { c.fillStyle = col; c.beginPath(); const xm = (x0 + x1) / 2; c.moveTo(x0, y0); c.bezierCurveTo(xm, y0, xm, y1, x1, y1); c.lineTo(x1, y1 + h1); c.bezierCurveTo(xm, y1 + h1, xm, y0 + h0, x0, y0 + h0); c.closePath(); c.fill(); };
      const node = (x, y, h, col) => { c.fillStyle = col; c.fillRect(x, y, nw, Math.max(1.5, h)); };
      const lab = [], lbl = (x, y, a, b, al = "left") => lab.push([x, y, a, b, al]);
      const pc = (v) => `${nf(v, 0)} (${nf(v / src * 100, 0)} %)`;
      // 1-р багана — эх үүсвэр; 2-р — обод дээрх ажил, дамжуулга, туслах, дулааны алдагдал + гадны оролт: уруугийн хүндийн хүч
      const x1 = 16, x2 = 230, x3 = 580, x4 = 748;
      node(x1, top, src * sc, d ? "#f59e0b" : "#22d3ee"); lbl(x1 + nw + 8, top + 28, d ? "Түлш" : "Сүлжээ", pc(src));
      const lossE = Math.max(0, src - A.Ak - A.Etr - A.Eaux), parts = [["Обод A_к", A.Ak, "#f97316"], ["Дамжуулга", A.Etr, "#f472b6"], ["Туслах", A.Eaux, "#a78bfa"], [d ? "Дизелийн дулаан" : "Сүлжээний алдагдал", lossE, "#ef4444"]];
      let yS = top, yD = top, yk = top, hk = 0, ly = -1e9; const L2 = [];
      parts.forEach(([nm, v, col], i) => { const h = v * sc; band(x1 + nw, yS, h, x2, yD, h, col + "80"); node(x2, yD, h, col); ly = Math.max(yD + h / 2, ly + 52); L2.push([ly, nm, pc(v)]); if (!i) { yk = yD; hk = h; } yS += h; yD += h + gap; });
      // 3-р багана — хөдөлгөөн: A_к + уруугийн хүндийн хүчний ажил
      const hg = A.Agd * sc, ym = top, hm = hk + hg;
      band(x2 + nw, yk, hk, x3, ym, hk, "#f9731680");
      if (hg > 0.5) { const yg = yD; node(x2, yg, hg, "#84cc16"); band(x2 + nw, yg, hg, x3, ym + hk, hg, "#84cc1670"); ly = Math.max(yg + hg / 2, ly + 52); L2.push([ly, "Уруу m·g·Δh (гадны)", nf(A.Agd, 0)]); }
      for (let i = L2.length - 1, lim = H - 28; i >= 0; i--) { L2[i][0] = Math.min(L2[i][0], lim); lim = L2[i][0] - 52; } for (const q of L2) lbl(x2 + nw + 8, q[0], q[1], q[2]);
      node(x3, ym, hm, "#fb923c");
      // 4-р багана — эсэргүүцэл, муруй, өргөлт, тоормос
      let yo = ym, yd = top;
      for (const [nm, v, col] of outs) { const h = v * sc; band(x3 + nw, yo, h, x4, yd, h, col + "90"); node(x4, yd, h, col); lbl(x4 + nw + 8, yd + Math.max(h, 50) / 2, nm, nf(v, 0)); yo += h; yd += Math.max(h, 50) + gap; }
      for (const [x, y, a, b, al] of lab) {
        c.font = F(22, 800); const w = Math.max(c.measureText(a).width, b ? (c.font = F(20, 700), c.measureText(b).width) : 0) + 10;
        c.fillStyle = "rgba(11,18,32,0.78)"; c.fillRect(al === "right" ? x - w + 5 : x - 5, y - (b ? 25 : 14), w, b ? 50 : 28);
        txt(c, a, x, y - (b ? 12 : 0), { f: F(22, 800), a: al, c: "#e2e8f0" }); if (b) txt(c, b, x, y + 12, { f: F(20, 700), a: al, c: "#cbd5e1" });
      }
    });
  }
  /* ---- график ---- */
  function replot() {
    const t = P.chart || "vs";
    if (t === "vs") {
      X.chartCfg({ x: "s, км", y: "v, км/ц", type: "line", series: [{ n: "Одоогийн v(s)", c: "#16a34a" }, { n: "Суурь v(s)", c: "#94a3b8" }, { n: "Зөвшөөрөх хурд", c: "#dc2626" }], xr: [0, ENR_DEF.L / 1000], yr: [0, 90], lines: [] });
      X.plotClear(); const ds = (p) => p.filter((q, i) => i % 3 === 0 && q[3] !== 4).map((q) => [+(q[0] / 1000).toFixed(2), q[1]]);
      if (cur) X.plotSet(0, ds(cur.r.pts)); if (base) X.plotSet(1, ds(base.r.pts));
      const lE = limEff(RT, cur ? cur.C.Ltr : 660), lp = []; for (let j = 0; j < RT.n; j += 25) lp.push([+(j * RT.ds / 1000).toFixed(2), lE[j]]); X.plotSet(2, lp);
    } else if (t === "bal") {
      X.chartCfg({ x: "Энергийн бүрэлдэхүүн (одоогийн аялал)", y: "кВт·ц", lines: [] }); X.plotClear();
      if (cur && !cur.r.fail) { const A = cur.r.A; X.bars([["A_к", +A.Ak.toFixed(0), "#f97316"], ["Уруу", +A.Agd.toFixed(0), "#84cc16"], ["w₀", +A.Aw.toFixed(0), "#64748b"], ["Муруй", +A.Ar.toFixed(0), "#0ea5e9"], ["Өргөлт", +A.Agu.toFixed(0), "#dc2626"], ["Колодк", +A.Abp.toFixed(0), "#facc15"], ["Цах.т", +A.Abe.toFixed(0), "#22c55e"], ["Туслах", +A.Eaux.toFixed(0), "#a78bfa"], ["Дамжуулга", +A.Etr.toFixed(0), "#f472b6"]]); }
    } else {
      const sch = ref ? ref.sched : 0, d = cur ? cur.m.d : true;
      X.chartCfg({ x: "Аяллын хугацаа, мин", y: d ? "Түлш, кг" : "Цэвэр цахилгаан, кВт·ц", type: "scatter", series: [{ n: "Хувилбарууд (шинжилгээ)", c: "#94a3b8" }, { n: "Оновчтой (хуваарьт багтсан)", c: "#16a34a" }, { n: "Одоогийн", c: "#f97316" }, { n: "Суурь", c: "#2563eb" }], xr: undefined, yr: undefined, lines: sch ? [{ x: sch, n: "хуваарь", c: "#dc2626" }] : [] });
      X.plotClear(); X.plotSet(0, par.filter((q) => q.d === d).map((q) => [+q.t.toFixed(2), +q.q.toFixed(1)]));
      if (best && best.m.d === d) X.plotSet(1, [[+best.m.t.toFixed(2), +best.m.q.toFixed(1)]]); if (cur && !cur.r.fail) X.plotSet(2, [[+cur.m.t.toFixed(2), +cur.m.q.toFixed(1)]]); if (base && base.m.d === d) X.plotSet(3, [[+base.m.t.toFixed(2), +base.m.q.toFixed(1)]]);
    }
  }
  /* ---- шинжилгээ (хэд хэдэн аяллыг tick-д хувааж тооцоолно) ---- */
  function startJob(kind) {
    const s0 = enStrat(P), list = [];
    if (kind === "sweep") for (let c = 0; c <= 4000; c += 500) list.push(Object.assign({}, s0, { coast: c }));
    else for (const v of [60, 65, 70, 75, 80]) for (const c of [0, 1000, 2000, 3000]) for (const dn of [false, true]) list.push(Object.assign({}, s0, { vset: v, coast: c, down: dn }));
    getRef(s0); job = { kind, list, i: 0, res: [] }; X.note(kind === "sweep" ? `Гүйлтийн зайн шинжилгээ: ${list.length} аялал тооцоолж байна…` : `Оновчлол: ${list.length} стратеги (хурд × гүйлт × уруудаа гүйлт) тооцоолж байна…`);
  }
  function jobStep() {
    const t0 = performance.now();
    while (job && job.i < job.list.length) { const o = simS(job.list[job.i++]); job.res.push(o); par.push({ t: o.m.t, q: o.m.q, d: o.m.d }); if (par.length > 120) par.splice(0, par.length - 120); if (performance.now() - t0 > 12) break; }
    if (job && job.i >= job.list.length) { const j = job; job = null; finishJob(j); }
  }
  function finishJob(j) {
    const sch = ref ? ref.sched : 0, ok = j.res.filter((o) => !o.m.fail && (!sch || o.m.t <= sch + 1e-6));
    if (j.kind === "sweep") {
      for (const o of j.res) rowOf(`Гүйлт ${nf(o.s.coast / 1000, 1)} км`, o, sch);
      const b0 = j.res[0], bb = ok.length ? ok.reduce((a, o) => (o.m.q < a.m.q ? o : a)) : null; X.step(2);
      X.result(`<b>Гүйлтийн зайн шинжилгээ</b> (v ${j.list[0].vset} км/ц): гүйлтийн зай өсөхөд түлш буурч, хугацаа өснө — Парето муруй. ` + (bb && b0 && !b0.m.fail ? `Хуваарьт (${nf(sch, 1)} мин) багтах хамгийн хэмнэлттэй: гүйлт <b>${nf(bb.s.coast / 1000, 1)} км</b> — ${bb.m.d ? `${nf(bb.m.fuel, 0)} кг` : `${nf(bb.m.Enet, 0)} кВт·ц`} (гүйлтгүйгээс <b>${nf((1 - bb.m.q / b0.m.q) * 100, 1)} %</b> бага), ${nf(bb.m.t, 1)} мин.` : "Хуваарьт багтах хувилбар олдсонгүй — хурдны түвшинг өсгө."));
      X.setParam("chart", "par");
    } else {
      best = ok.length ? ok.reduce((a, o) => (o.m.q < a.m.q ? o : a)) : null;
      if (best) { X.setParam("vset", best.s.vset); X.setParam("coast", best.s.coast); X.setParam("down", best.s.down); runCur(true); rowOf("ОНОВЧТОЙ", best, sch); X.step(3);
        const r0 = ref.r, q0 = ref.C.Lc.kind === "d" ? r0.A.fuel : r0.A.Ecat - r0.A.Ereg;
        X.result(`<b>Оновчлол</b> (${j.list.length} стратеги, хуваарь ≤ ${nf(sch, 1)} мин): хамгийн хэмнэлттэй — <b>${esc(enStr(best.s))}</b>: ${best.m.d ? `${nf(best.m.fuel, 0)} кг, ${nf(best.m.e, 1)} кг/10⁴ т·км` : `${nf(best.m.Enet, 0)} кВт·ц`}, ${nf(best.m.t, 1)} мин. ` +
          `Хурдан (v 80, гүйлтгүй) жолоодлогоос <b>${nf((1 - best.m.q / Math.max(1e-6, q0)) * 100, 1)} %</b> хэмнэлттэй. Оновчтой дараалал (Понтрягины зарчим): бүрэн зүтгэлт → хурд барих → гүйлт → тоормос; уруудаа зүтгэлтгүй гүйж потенциал энергийг ашиглана. Параметрүүдийг оновчтой утгаар тохируулав.`);
      } else X.result(`<b>Оновчлол</b>: хуваарьт (${nf(sch, 1)} мин) багтах хувилбар олдсонгүй — галт тэрэг хэт хүнд эсвэл зүтгүүр сул.`);
      X.setParam("chart", "par");
    }
    replot(); drawBoard();
  }
  function compare() {
    if (!cur) runCur(true); if (!base) { X.note("Эхлээд «Суурь болгох»-оор харьцуулах хувилбараа хадгал", true); return; }
    const a = base.m, b = cur.m, rf = ref || getRef(cur.s); rowOf("Суурь", base, base.sched); rowOf("Одоогийн", cur, rf.sched);
    const same = a.d === b.d, dq = same ? (b.q - a.q) / Math.max(1e-6, a.q) * 100 : null;
    X.result(`<b>Харьцуулалт</b>: суурь — ${esc(enStr(base.s))}; одоогийн — ${esc(enStr(cur.s))}. Хугацаа ${nf(a.t, 1)} → <b>${nf(b.t, 1)} мин</b>; ` +
      (same ? `${a.d ? "түлш" : "цэвэр цахилгаан"} ${nf(a.q, 0)} → <b>${nf(b.q, 0)} ${a.d ? "кг" : "кВт·ц"}</b> (${dq >= 0 ? "+" : ""}${nf(dq, 1)} %); ` : `эх үүсвэр өөр (${a.d ? "дизель" : "цахилгаан"} → ${b.d ? "дизель" : "цахилгаан"}): обод дээрх ажил ${nf(base.r.A.Ak, 0)} → ${nf(cur.r.A.Ak, 0)} кВт·ц, эх үүсвэрээс обод хүртэлх АҮК ${nf(a.eta * 100, 0)} → ${nf(b.eta * 100, 0)} %; `) +
      `зардал ${nf(a.cost / 1000, 0)} → <b>${nf(b.cost / 1000, 0)} мянган ₮</b>, CO₂ ${nf(a.co2 / 1000, 2)} → <b>${nf(b.co2 / 1000, 2)} т</b>. ` +
      (!same ? "Цахилгаан зүтгүүрийн CO₂ нь цахилгаан станцын түлшнээс хамаарна (нүүрсний станц ≈ 1.1 кг/кВт·ц — сургалтын); сэргээх тоормос уруудаа энергийг сүлжээнд буцаана." : "Ижил эх үүсвэр дээр ялгаа нь зөвхөн жолоодлого (хурд, гүйлт), тоормосны алдагдал, сул зогсолтоос үүснэ."));
    if (!same || base.s.regen !== cur.s.regen || base.s.aess !== cur.s.aess) X.step(4);
    if ((P.chart || "vs") !== "vs") X.setParam("chart", "vs"); replot(); meter();
  }
  function balance() {
    if (!cur) runCur(true); if (cur.r.fail) { X.note("Аялал гүйцээгүй — баланс байхгүй", true); return; }
    const A = cur.r.A, m = cur.m;
    X.row(["Баланс", "A_к + A_уруу", nf(m.inM, 0), "ΣA эсэргүүцэл+өргөлт+тоормос", nf(m.outM, 0), `w₀ ${nf(A.Aw, 0)} · R ${nf(A.Ar, 0)}`, `өрг ${nf(A.Agu, 0)} · тоорм ${nf(A.Abp + A.Abe, 0)}`, `зөрүү ${nf(m.res, 2)}`, Math.abs(m.res) < 0.01 * m.inM + 2 ? "баланс хаагдсан" : "шалга"]);
    X.result(`<b>Энергийн баланс</b> (кВт·ц): обод дээрх ажил A_к = ∫F_к·ds = ${nf(A.Ak, 0)} ба уруугийн хүндийн хүчний ажил ${nf(A.Agd, 0)} нь үндсэн эсэргүүцэл ${nf(A.Aw, 0)}, муруй ${nf(A.Ar, 0)}, өргөлт ${nf(A.Agu, 0)}, колодкийн тоормос ${nf(A.Abp, 0)}, цахилгаан тоормос ${nf(A.Abe, 0)}-д зарцуулагдана (эцэст v = 0 ⇒ кинетик энерги 0); зөрүү ${nf(m.res, 2)} кВт·ц. ` +
      `Цэвэр өргөлт A_өгс − A_уруу = ${nf(A.Agu - A.Agd, 0)} кВт·ц ≈ (P + Q)·g·Δh = ${nf(cur.C.m * GW * (rInterp(RT, RT.el, cur.r.s) - rInterp(RT, RT.el, ENR_DEF.s0)) / 3600, 0)} кВт·ц (толгойн өндрийн зөрүүгээр, галт тэрэгний уртын нөлөөтэй). ` +
      (m.d ? `Түлшний ${nf(m.Ein, 0)} кВт·ц-аас обод дээр ${nf(m.eta * 100, 0)} % хүрдэг — дизелийн АҮК ≈ 1/(g_e·11.8) ≈ ${nf(100 / (cur.C.Lc.ge * ENR_X.kwh), 0)} %, дамжуулга, туслах хэрэгцээ, сул ажиллагаа нэмж бууруулна.` : `Сүлжээний ${nf(A.Ecat, 0)} кВт·ц-аас обод дээр ${nf(A.Ak / Math.max(1, A.Ecat) * 100, 0)} %; сэргээсэн ${nf(A.Ereg, 0)} кВт·ц.`));
    X.step(1); X.setParam("chart", "bal"); replot();
  }
  const I = {
    title: "Аяллын эрчим хүчний баланс ба хэмнэлттэй жолоодлогын стратеги",
    goal: "Ачааны галт тэргийн 63.5 км, гурван өртөөтэй аяллын <b>энергийн балансыг</b> (A_к = ∫F_к·ds, үндсэн ба муруйн эсэргүүцэл, өргөлт/уруу, колодк, реостат/сэргээх тоормос, туслах хэрэгцээ, сул зогсолт) гаргаж, <b>хувийн зарцуулалт</b> кг/10⁴ т·км брутто (цахилгаанд кВт·ц/10⁴ т·км)-ыг тооцох; хурдны түвшин, гүйлтийн зай, уруудаа гүйлт, AESS, сэргээх тоормосны нөлөөг хэмжиж <b>хуваарьт багтах хамгийн хэмнэлттэй стратеги</b>-йг олох; дизель ба цахилгаан зүтгүүрийг ₮ ба CO₂-оор харьцуулах.",
    kit: ["Хэсгийн уртааш профиль (63.5 км), хурдны хязгаарын хуудас, хөдөлгөөний хуваарь", "Галт тэрэг: 2ТЭ116 (1–3 секц), ТЭМ2 эсвэл 2ЭС5К төрлийн цахилгаан + ачааны вагонууд (сургалтын утга)", "Бортын энергийн тоолуур (түлшний хэмжүүр / кВт·ц тоолуур)", "Тооцооны загвар: хөдөлгөөний тэгшитгэл, ПТР-ийн эсэргүүцэл ба тоормос, Виллансын шугам"],
    theory: "<p><b>Хөдөлгөөний энергийн баланс</b> (эхэнд ба эцэст v = 0): A_к + A_уруу = A_w₀ + A_r + A_өгс + A_колодк + A_цах.тоорм, A_к = ∫F_к·ds, A_w₀ = ∫W₀·ds, өгсүүрийн ажил = (P + Q)·g·i·ds. Цэвэр өргөлт ≈ (P + Q)·g·Δh, эргэлт буцалтгүй алдагдал нь эсэргүүцэл ба тоормос — <b>тоормосны энерги бол хурд барихад зарцуулсан түлш</b>.</p>" +
      "<p><b>Түлш</b>: зүтгэлтэнд G = g_e·(N_обод/η_дамж + N_туслах)·t (Виллансын шугам, g_e ≈ 0.205 кг/кВт·ц — сургалтын), сул ажиллагаанд G_x (кг/ц); AESS 5 мин-ээс урт зогсолтод дизелийг унтраана (өвөл хөргөх шингэний температураар хязгаарлагдана). <b>Хувийн зарцуулалт</b> e = G·10⁴/(Q·L) кг/10⁴ т·км брутто, уламжлалт түлш = ×1.43. Цахилгаанд E = (N/η + N_туслах)/η_сүлж, сэргээх тоормос ≈ 80 %-ийг сүлжээнд буцаана.</p>" +
      "<p><b>Хэмнэлттэй жолоодлого</b> (оновчтой удирдлагын онол, Понтрягины зарчим): бүрэн зүтгэлт → хурд барих → <b>гүйлт</b> → тоормос. Тоормослох цэгээс өмнө гүйвэл кинетик энерги эсэргүүцэлд «ашигтай» зарцуулагдаж колодкт шатахгүй; хуваарийн нөөц (+6 %) хэр их бол гүйлт төдий урт байж болно. Уруудаа (i &lt; −2 ‰) зүтгэлтгүй гүйж потенциал энергийг ашиглана; хурдны түвшинг бууруулахад w₀ ∝ v² тул эсэргүүцлийн ажил буурна.</p>",
    safety: "Энэ лабораторид тооцоогоор туулна; бодит жолоодлогод хурдны хязгаар, дохио, хуваарь, тоормосны журам (ПТР, ПТЭ) нэн тэргүүнд — хэмнэлтийн төлөө хурд хэтрүүлэх, тоормосыг хожуу эхлүүлэх, уруудаа тоормосны шугамыг шавхахыг хориглоно. Гүйлтийн үед тоормосны шугамыг цэнэгтэй байлгаж, уруудаа хурдыг тоормосоор барих бэлэн байна. AESS-ээр унтраасан дизелийг хүйтэнд хөргөх систем хөлдөхөөс сэргийлж хугацаанд нь асаана. Цахилгаан зүтгүүрийн сэргээх тоормос ажиллахгүй (сүлжээнд хэрэглэгчгүй) үед колодкийн тоормос руу шилжинэ.",
    steps: ["Суурь стратегиар (v 80 км/ц, гүйлтгүй) туулж «Суурь болгох»", "Энергийн балансыг шалга: A_к + A_уруу = эсэргүүцэл + өргөлт + тоормос (Sankey)", "Гүйлтийн зайг 0–4 км-ээр өөрчилж түлш–хугацааны (Парето) муруй байгуул", "Хуваарьт багтах хамгийн хэмнэлттэй стратегийг оновчлолоор ол", "Дизель ↔ цахилгаан, сэргээх тоормос, AESS-ийг суурьтай харьцуулж ₮, CO₂-оор дүгнэ"],
    params: [
      { k: "loco", n: "Зүтгүүр", opts: Object.keys(LOC).map((k) => [k, LOC[k].n]), v: "te116" },
      { k: "sec", n: "Секцийн тоо (дизель)", min: 1, max: 3, step: 1, v: 2 },
      { k: "wag", n: "Вагоны төрөл", opts: Object.entries(WAG).map(([k, w]) => [k, w.n]), v: "gon" },
      { k: "nW", n: "Вагоны тоо", min: 5, max: 80, step: 1, v: 45 },
      { k: "vset", n: "Хурдны түвшин (барих хурд), км/ц", min: 50, max: 80, step: 5, v: 80 },
      { k: "coast", n: "Тоормослохоос өмнөх гүйлт, м", min: 0, max: 4000, step: 250, v: 0 },
      { k: "down", n: "Уруудаа (i < −2 ‰) зүтгэлтгүй гүйх", bool: true, v: false },
      { k: "regen", n: "Сэргээх тоормос (цахилгаан зүтгүүр)", bool: true, v: true },
      { k: "aess", n: "AESS — зогсолтод дизелийг унтраах", bool: true, v: false },
      { k: "dwell", n: "Өртөө Б, В-д зогсох хугацаа, мин", min: 2, max: 30, step: 1, v: 10 },
      { k: "fuelP", n: "Дизель түлшний үнэ, ₮/л (сургалтын)", min: 1500, max: 6000, step: 100, v: 3200 },
      { k: "elP", n: "Цахилгааны үнэ, ₮/кВт·ц (сургалтын)", min: 50, max: 800, step: 10, v: 300 },
      { k: "warp", n: "Дахин тоглуулах хурдасгал", opts: [["60", "×60"], ["120", "×120"], ["300", "×300"]], v: "120" },
      { k: "chart", n: "График", opts: [["vs", "v(s): одоогийн ба суурь"], ["bal", "Энергийн баланс (багана)"], ["par", "Түлш – хугацаа (Парето)"]], v: "vs" },
    ],
    actions: [{ k: "run", n: "Аялал (тооцоолж тоглуулах)", icon: "play", pri: true }, { k: "base", n: "Суурь болгох", icon: "save" }, { k: "cmp", n: "Суурьтай харьцуулах", icon: "compare" },
      { k: "bal", n: "Энергийн баланс", icon: "calc" }, { k: "sweep", n: "Гүйлтийн зайн шинжилгээ", icon: "chart" }, { k: "opt", n: "Оновчлох (хуваарьт багтах)", icon: "target" }],
    chart: { x: "s, км", y: "v, км/ц", type: "line", series: [{ n: "v" }] },
    cols: ["Хувилбар", "Стратеги", "t, мин (хуваарь)", "Түлш / цэвэр кВт·ц", "кг/10⁴ т·км", "A_к, кВт·ц", "Тоормост шатсан, кВт·ц", "₮ · CO₂, кг", "Дүгнэлт"],
    view: { pos: [0, 9.0, 18.5], target: [0, 3.6, -0.6] },
    reset() { cur = null; base = null; best = null; par = []; job = null; play = null; ref = null; refKey = ""; paint(stC, null); paint(stB, null); X.result(null); runCur(true); },
    onParam(k) {
      if (k === "chart") { replot(); return; }
      if (k === "warp") return;
      if (k === "loco") { const mx = P.loco === "te116" ? 3 : 2; if (+P.sec > mx) X.setParam("sec", mx); }
      if (k === "fuelP" || k === "elP") { if (cur) cur.m = enSum(cur.C, cur.r, P); if (base) base.m = enSum(base.C, base.r, P); replot(); return; }
      if (job) job = null; runCur(true);
    },
    onAction(k) {
      if (job && k !== "run") { X.note("Шинжилгээ тооцоологдож байна — түр хүлээ", true); return; }
      if (k === "run") { if (play) { play = null; placeAt(cur.r.pts.length - 1, 1); meter(); scrDraw(); return; } runCur(false); }
      else if (k === "base") { if (!cur) runCur(true); if (cur.r.fail) { X.note("Аялал гүйцээгүй хувилбарыг суурь болгохгүй", true); return; } base = cur; base.sched = (ref || getRef(base.s)).sched; paint(stB, base.r.pts); rowOf("СУУРЬ", base, base.sched); X.step(0); X.note(`Суурь: ${enStr(base.s)}`); replot(); meter(); }
      else if (k === "cmp") compare();
      else if (k === "bal") balance();
      else if (k === "sweep" || k === "opt") startJob(k);
    },
    tick(dt) {
      dt = Math.min(0.05, dt);
      if (job) jobStep();
      if (play && cur) {
        const p = cur.r.pts; play.t += dt * num(P.warp, 30, 300, 120);
        while (play.i < p.length - 1 && p[play.i + 1][2] <= play.t) play.i++;
        if (play.i >= p.length - 1) { play = null; placeAt(p.length - 1, 1); meter(); }
        else { const a = p[play.i], b = p[play.i + 1], f = b[2] > a[2] ? clamp((play.t - a[2]) / (b[2] - a[2]), 0, 1) : 1; placeAt(play.i, f); }
        cone.position.set(0, 0.36 + 0.05 * Math.sin(play ? play.t * 0.2 : 0), 0);
      }
      if (g4(dt)) { meter(); } if (g8(dt)) scrDraw();
    },
    read() {
      const s = enStrat(P), rf = ref; if (!cur) return [["Стратеги", enStr(s)]];
      const m = cur.m, A = cur.r.A;
      return [["Стратеги", enStr(cur.s)], ["Хугацаа (хуваарь)", `${nf(m.t, 1)} (${rf && rf.sched ? nf(rf.sched, 1) : "—"})`, "мин"], m.d ? ["Түлш · хувийн", `${nf(m.fuel, 0)} кг · ${nf(m.e, 1)}`, "кг/10⁴ т·км"] : ["Цэвэр цахилгаан · хувийн", `${nf(m.Enet, 0)} · ${nf(m.e, 0)}`, "кВт·ц · /10⁴ т·км"],
        ["A_к · тоормост", `${nf(A.Ak, 0)} · ${nf(m.brk, 0)}`, "кВт·ц"], ["Зүтгэлт · гүйлт · тоормос", `${nf(A.tTr / 60, 0)} · ${nf(A.tCo / 60, 0)} · ${nf(A.tBr / 60, 0)}`, "мин"], ["Зардал · CO₂", `${nf(m.cost / 1000, 0)} мян.₮ · ${nf(m.co2, 0)} кг`],
        ["Суурьтай", base && base.m.d === m.d && !m.fail ? `${nf((m.q / Math.max(1e-6, base.m.q) - 1) * 100, 1)} %` : "—"], ["Төлөв", job ? `шинжилгээ ${job.i}/${job.list.length}` : play ? "тоглуулж байна" : cur.r.fail ? "өгсүүрт зогссон" : "бэлэн"]];
    },
    busy: () => !!job || !!play,
    snap: () => ({ base: base ? base.s : null, best: best ? best.s : null, par: par.slice(-60).map((q) => [+q.t.toFixed(2), +q.q.toFixed(1), q.d ? 1 : 0]) }),
    load(sn) {
      // явж буй шинжилгээ (job) ба тоглуулалтыг (play) тасалдуулахгүй; суурь/оновчтой аяллыг стратеги өөрчлөгдсөн үед л дахин тооцоолно
      if (!sn || typeof sn !== "object") return;
      const san = (o) => o && typeof o === "object" ? enStrat(o) : null, sk = (o) => o ? JSON.stringify(o) : "";
      const bs = san(sn.base); let chg = false;
      if (sk(bs) !== sk(base && base.s)) { chg = true; if (bs) { base = simS(bs); base.sched = getRef(bs).sched; paint(stB, base.r.pts); } else { base = null; paint(stB, null); } }
      const be = san(sn.best); if (sk(be) !== sk(best && best.s)) { chg = true; best = be ? simS(be) : null; }
      const np = Array.isArray(sn.par) ? sn.par.slice(-60).filter((q) => Array.isArray(q) && q.length >= 3).map((q) => ({ t: num(q[0], 0, 1000, 0), q: num(q[1], 0, 1e6, 0), d: !!q[2] })) : [];
      if (sk(np) !== sk(par)) { chg = true; par = np; }
      if (!cur) runCur(true); else if (chg) { replot(); drawBoard(); meter(); }
    },
    dispose() { job = null; play = null; },
  };
  void low;
  return I;
};

L.sim("locop", (X, mode, sub) => (M[mode] || M.rheo)(X, sub));
})();
