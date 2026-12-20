/* surgalt.mn — лабораторийн хөдөлгүүр «wood»: мод боловсруулах үйлдвэрлэлийн технологи (ангилал «woodtech»).
   props  — бүтээцийн банзны бат бөхийн ангилал: уртын чичиргээгээр динамик MOE, EN 408 дөрвөн цэгийн гулзайлт (орон нутгийн ба
            ерөнхий MOE, f_m), ширхэгийн налуу (Хэнкинсон), гишүүний KAR, EN 384 чийгийн засвар, EN 14358 5-р перцентиль → EN 338 анги
   kiln   — хатаах камер: хуурай/нойтон термометр → RH, Hailwood–Horrobin EMC, T/ΔT хуваарь, зузааны дагуух чийгийн 1D диффуз,
            агшилтын хүчдэл ба гадаргын ан цав, тэнцвэржүүлэх, нөхцөлжүүлэх (EN 14298, EN 14464)
   saw    — тууз хөрөөгөөр гуалин хөрөөдөх: SED, шовгор, Smalian эзэлхүүн, хөрөөдөх схем, BOF шилжүүлэлт, гарц ба LRF,
            шүдний хазалт, GFI, зүсэх чадал → тэжээлийн хурдны хязгаар, мөчлөгийн хугацаа
   cnc    — модны CNC фрезер (router): чипийн ачаалал f_z = v_f/(n·z), дундаж чипийн зузаан, k_c·MRR чадал, багажийн гулзайлт,
            түлэгдэлт/урагдал, хавтанд байрлуулсан эд ангийн замын урт ба мөчлөг
   model  — параметрт номын тавиур: холболтын төрөл (дюбель, ховил, минификс, шип) эд ангийн хэмжээнд, 32 мм систем, эсгэлтийн
            жагсаалт, ирмэгийн тууз, хавтанд байрлуулах (guillotine), ашиглалт, өртөг
   furn   — тавиурын хотойлт: тулгуурын нөхцөл, урд ирмэгийн хатууруулагч (хувиргасан огтлол), мөлхөлт k_def (EN 1995-1-1),
            тээгийн даац, эвдэх туршилт
   finish — гадаргуу: FEPA P ширхэглэлийн дараалал, зураасны гүн ба Ra, лак шүрших WFT/DFT, гялалзалт 60° (ISO 2813), наалдац (ISO 2409)
   join   — цавуудаж хавчих: EN 204 D2–D4 цавуу, задгай/хаалттай хугацаа, хавчаарын даралтын тархалт, хавчих хугацаа (T),
            EN 205 зүсэлтийн туршилт, модны эвдрэлийн хувь
   qc     — чанарын хяналт: эсэргүүцлийн чийг хэмжигч (EN 13183-2, температур ба төрлийн засвар), EN 336 хүлцэл, согогийн анги,
            ISO 2859-1 түүвэр, X̄–R карт, Cp/Cpk
   line   — шугам: гуалингаас хурууны холбоост ламель хүртэлх материалын баланс, үе шат бүрийн гарц ба хүчин чадал, саатал,
            дайвар бүтээгдэхүүний биомассын энерги ба хатаалтын дулааны хэрэгцээ
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; тоног төхөөрөмжийг масштабтай диорамаар харуулж, тооцоог мм, м, с, кН-оор хийнэ.
   Кадр бүрд геометр, материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед ≤ 10 Гц; санамсаргүй тоо — seed-тэй mulberry32 (snap/load-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, d, a, b) => clamp(fin(+v, d), a, b);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const grp = (v) => Number.isFinite(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const mnt = (v) => !Number.isFinite(v) ? "—" : Math.abs(v) >= 1e6 ? nf(v / 1e6, 2) + " сая ₮" : grp(v) + " ₮";
const own = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
const oneOf = (v, list, d) => list.includes(v) ? v : d;
const mean = (a) => a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN;
const sdev = (a) => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };
// хамгийн бага квадратын шулуун y = k·x + b
function lsq(xs, ys) {
  const n = xs.length; if (n < 2) return null; let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
  for (let i = 0; i < n; i++) { sx += xs[i]; sy += ys[i]; sxx += xs[i] * xs[i]; sxy += xs[i] * ys[i]; syy += ys[i] * ys[i]; }
  const d = n * sxx - sx * sx; if (Math.abs(d) < 1e-12) return null; const k = (n * sxy - sx * sy) / d, b = (sy - k * sx) / n;
  const st = syy - sy * sy / n, se = syy - b * sy - k * sxy; return { k, b, r2: st > 0 ? clamp(1 - se / st, 0, 1) : 1 };
}
// seed-тэй санамсаргүй тоо (mulberry32); f.g() — стандарт хэвийн тархалт
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => ((Math.random() * 2 ** 31) >>> 0) || 1;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// чөлөөлөх жагсаалт: B(x) — dispose()-д чөлөөлөгдөх материал/текстур/геометр
function bag() { const a = []; const f = (x) => (a.push(x), x); f.free = () => { for (const x of a) try { x?.dispose?.(); } catch {} a.length = 0; }; return f; }

/* ---------- 2D канвас ---------- */
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(20); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.mw) { const m = c.measureText(s).width; if (m > o.mw) c.font = (o.f || F(20)).replace(/(\d+)px/, (_, p) => Math.max(14, Math.floor(p * o.mw / m)) + "px"); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
// мини график: ser [{pts:[[x,y],…], c, lw, dot}], xr/yr — муж, o.hl [{y,c}] · o.vl [{x,c}] — лавлах шугам
function mini(c, x0, y0, w, h, ser, xr, yr, o = {}) {
  c.fillStyle = o.bg || "#0f172a"; c.fillRect(x0, y0, w, h); c.strokeStyle = "#334155"; c.lineWidth = 1;
  for (let i = 1; i < 4; i++) { const yy = y0 + h * i / 4; c.beginPath(); c.moveTo(x0, yy); c.lineTo(x0 + w, yy); c.stroke(); }
  const PX = (v) => clamp(x0 + (v - xr[0]) / ((xr[1] - xr[0]) || 1) * w, x0, x0 + w), PY = (v) => clamp(y0 + h - (v - yr[0]) / ((yr[1] - yr[0]) || 1) * h, y0, y0 + h);
  c.setLineDash([8, 6]); c.lineWidth = 2;
  for (const l of o.hl || []) { c.strokeStyle = l.c; c.beginPath(); c.moveTo(x0, PY(l.y)); c.lineTo(x0 + w, PY(l.y)); c.stroke(); }
  for (const l of o.vl || []) { c.strokeStyle = l.c; c.beginPath(); c.moveTo(PX(l.x), y0); c.lineTo(PX(l.x), y0 + h); c.stroke(); }
  c.setLineDash([]);
  for (const s of ser) { if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c; c.lineWidth = s.lw || 3;
    if (s.dot) for (const p of s.pts) { c.beginPath(); c.arc(PX(p[0]), PY(p[1]), s.dot, 0, TAU); c.fill(); }
    else { c.beginPath(); s.pts.forEach((p, i) => (i ? c.lineTo(PX(p[0]), PY(p[1])) : c.moveTo(PX(p[0]), PY(p[1])))); c.stroke(); } }
  if (o.xl) txt(c, o.xl, x0 + w - 8, y0 + h - 16, { a: "right", f: F(17, 600), c: "#94a3b8" });
  if (o.yl) txt(c, o.yl, x0 + 8, y0 + 16, { f: F(17, 600), c: "#94a3b8" });
}
// процедур модны ширхэг: c1 — суурь, c2 — жилийн цагираг; o.slope (рад), o.ring (px), o.knots [[u,v,r],…], o.seed → [cv, ctx]
function woodCv(c1, c2, o = {}) {
  const W = o.w || 512, H = o.h || 128, [cv, c] = canvas(W, H), r = rng(o.seed || 7);
  c.fillStyle = c1; c.fillRect(0, 0, W, H); c.save(); c.translate(W / 2, H / 2); c.rotate(o.slope || 0); c.translate(-W / 2, -H / 2);
  for (let y = -H; y < 2 * H; y += (o.ring || 9) * (0.6 + r() * 0.8)) {
    c.strokeStyle = c2; c.globalAlpha = 0.22 + r() * 0.45; c.lineWidth = 0.8 + r() * 2.2; const ph = r() * 6, am = 1 + r() * 3;
    c.beginPath(); for (let x = -W * 0.3; x <= W * 1.3; x += 12) { const yy = y + Math.sin(x * 0.011 + ph) * am + Math.sin(x * 0.043 + ph * 2) * 0.7; x <= -W * 0.3 ? c.moveTo(x, yy) : c.lineTo(x, yy); } c.stroke();
  }
  c.restore(); c.globalAlpha = 1;
  for (const [u, v, kr] of o.knots || []) { const kx = u * W, ky = v * H; c.fillStyle = "#5b3416"; c.beginPath(); c.ellipse(kx, ky, kr, kr * 0.7, 0, 0, TAU); c.fill();
    c.strokeStyle = c2; c.lineWidth = 1.5; for (let k = 1; k < 4; k++) { c.globalAlpha = 0.6 - k * 0.13; c.beginPath(); c.ellipse(kx, ky, kr + k * 5, kr * 0.7 + k * 3, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1; }
  return [cv, c];
}

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _e = T ? new T.Euler() : null;
const mtl = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) { _e.set(rx, ry, rz); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
// z (эсвэл x) тэнхлэгийн дагуух төвтэй цилиндр (галзуу, ороомог, бул)
function rod(X, r, len, hex, ax = "z", o = {}) { const g = new T.CylinderGeometry(r, r, len, o.seg || 20); if (ax === "z") g.rotateX(Math.PI / 2); else if (ax === "x") g.rotateZ(Math.PI / 2); return new T.Mesh(g, o.mat || X.mat(hex, { m: o.m ?? 0.8, r: o.r ?? 0.3 })); }
// хөлтэй дэлгэц (X.screen): {g, scr}
function stand(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 768, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.z = -0.06; g.add(leg); const ft = X.box(Math.min(1.2, w * 0.5), 0.04, 0.5, "#334155"); ft.position.z = -0.06; g.add(ft); }
  return { g, scr };
}
// хотойдог хайрцаг (x-ийн дагуу seg хэсэг): bend(f) — орой бүрийн y-д f(x0) нэмнэ (normal-ийг шинэчлэхгүй, бага хотойлт)
function flexBox(w, h, d, seg) {
  const g = new T.BoxGeometry(w, h, d, seg, 1, 1); g.translate(0, h / 2, 0); const p = g.attributes.position, b = Float32Array.from(p.array);
  return { g, bend(f) { for (let i = 0; i < p.count; i++) p.array[i * 3 + 1] = b[i * 3 + 1] + f(b[i * 3], b[i * 3 + 2]); p.needsUpdate = true; g.computeBoundingSphere(); } };
}
// Монголд түгээмэл модны төрөл (12 %-ийн чийгт, сургалтын утга): ρ кг/м³, E₀ ГПа, MOR МПа (жижиг цэвэр дээж),
// агшилт радиал/тангенциал % (нойтноос туйлын хуурай), FSP — ширхэгийн ханалтын цэг %, gm — нойтон модны дундаж чийг %, c1/c2 — өнгө
const SP = {
  larch: { n: "Сибирь шинэс", la: "Larix sibirica", rho: 660, E: 13.5, mor: 100, sr: 4.2, st: 8.3, fsp: 28, gm: 85, hard: 0, c1: "#d6a06a", c2: "#8f4f28" },
  pine: { n: "Энгийн нарс", la: "Pinus sylvestris", rho: 520, E: 12.0, mor: 86, sr: 4.0, st: 7.7, fsp: 30, gm: 110, hard: 0, c1: "#e8c48d", c2: "#b07a3c" },
  spruce: { n: "Сибирь гацуур", la: "Picea obovata", rho: 450, E: 11.0, mor: 78, sr: 3.6, st: 7.8, fsp: 30, gm: 100, hard: 0, c1: "#f0dcae", c2: "#c9a467" },
  cedar: { n: "Сибирь хуш", la: "Pinus sibirica", rho: 440, E: 9.0, mor: 64, sr: 2.8, st: 6.0, fsp: 30, gm: 95, hard: 0, c1: "#e5c29a", c2: "#b9895a" },
  birch: { n: "Хус", la: "Betula pendula", rho: 640, E: 14.0, mor: 115, sr: 5.3, st: 7.8, fsp: 30, gm: 80, hard: 1, c1: "#efe0c4", c2: "#cdb48b" },
};
const spOpts = (ks) => ks.map((k) => [k, `${SP[k].n} (${SP[k].la})`]);
const spOf = (k, d = "pine") => SP[own(SP, k) ? k : d];

const M = {};

/* ======================= props — бүтээцийн банзны бат бөхийн ангилал (EN 408 / EN 384 / EN 338) ======================= */
M.props = (X) => {
  const P = X.p, B = bag(), S = 0.004, LB = 3000, H = 145, BT = 45, SPAN = 18 * H, A = 6 * H, L1 = 5 * H, IZ = BT * H ** 3 / 12, AR = BT * H, NB = 12, EXG = 2;
  // EN 338:2016 C анги (сургалтын хураангуй): [нэр, f_m,k МПа, E₀,mean ГПа, ρ_k кг/м³]
  const C338 = [["C14", 14, 7, 290], ["C16", 16, 8, 310], ["C18", 18, 9, 320], ["C20", 20, 9.5, 330], ["C22", 22, 10, 340], ["C24", 24, 11, 350], ["C27", 27, 11.5, 360], ["C30", 30, 12, 380], ["C35", 35, 13, 390], ["C40", 40, 14, 400]];
  const KS = [[3, 3.15], [5, 2.46], [10, 2.1], [15, 1.99], [20, 1.93], [30, 1.87]]; // EN 14358: k_s(n), 75 % итгэлцүүр
  const ksn = (n) => { if (n <= 3) return 3.15; for (let i = 1; i < KS.length; i++) if (n <= KS[i][0]) return lerp(KS[i - 1][1], KS[i][1], (n - KS[i - 1][0]) / (KS[i][0] - KS[i - 1][0])); return 1.87; };
  const QUAL = { a: [0.03, 0.14, 18, 40], b: [0.08, 0.3, 10, 24], c: [0.15, 0.45, 6, 14] }; // KAR [мин, макс], ширхэгийн налуу 1:n [мин, макс]
  const CH_FW = { x: "Хотойлт w, мм", y: "Ачаалал F, кН", type: "line", series: [{ n: "w_g — ерөнхий (дунд цэг)", c: "#2563eb" }, { n: "w_l × 10 — орон нутгийн (5h суурь)", c: "#e11d48" }] };
  const CH_REG = { x: "E_dyn, ГПа", y: "f_m, МПа", type: "scatter", fit: true, series: [{ n: "Банз: E_dyn → f_m (EN 14081-2 заагч шинж)", c: "#16a34a" }] };
  let seed = 1, bd = [], idx = 0, st = "idle", w = 0, tT = 0, acc = 0, tapF = 0, res = [], grade = null, q = null, nz = null, hamT = 0, dirty = true, wShown = -1;
  const pts = [], g10 = gate(10);

  function gen() {
    const r = rng(seed), s = spOf(P.sp), ql = QUAL[oneOf(P.q, ["a", "b", "c"], "b")]; bd = [];
    for (let i = 0; i < NB; i++) {
      const rho = s.rho * (1 + 0.1 * r.g()), kar = lerp(ql[0], ql[1], r()), n = lerp(ql[2], ql[3], r()), th = Math.atan(1 / n), sn = Math.sin(th), cs = Math.cos(th);
      const E0 = s.E * Math.pow(rho / s.rho, 1.1) * (1 + 0.06 * r.g()), E90 = E0 / 30;
      const E12 = E0 * E90 / (E0 * sn * sn + E90 * cs * cs) * (1 - 0.55 * kar);
      const f0 = s.mor * 0.52 * Math.pow(rho / s.rho, 1.3) * (1 + 0.1 * r.g()), f90 = f0 / 10;
      const f12 = Math.max(8, f0 * f90 / (f0 * sn ** 1.5 + f90 * cs ** 1.5) * (1 - 1.2 * kar));
      const kn = [], nk = 1 + ((kar * 9) | 0); for (let k = 0; k < nk; k++) kn.push([0.08 + r() * 0.84, 0.2 + r() * 0.6, 4 + kar * 34 * (0.5 + r())]);
      bd.push({ rho, kar, n, E12, f12, kn, dyn: 1.05 + 0.015 * r.g(), sl: (r() < 0.5 ? -1 : 1) * th });
    }
  }
  // хэмжилтийн чийгт шинж: E — 1 %/% (EN 384), ρ — 0.5 %/% (EN 384), f — бодит бууралт ≈ 2.5 %/% (сургалтын)
  const atU = (b) => { const d = +P.mc - 12, E = b.E12 / (1 + 0.01 * d); return { E, Ed: E * b.dyn, f: b.f12 * (1 - 0.025 * d), rho: b.rho / (1 - 0.005 * d) }; };
  const f1Of = (m) => Math.sqrt(m.Ed * 1e9 / m.rho) / (2 * LB / 1000);
  const EdOf = (f, rho) => rho * (2 * LB / 1000 * f) ** 2 / 1e9;
  function prep() {
    const m = atU(bd[idx]), Em = m.E * 1e3, kg = 1 / (A * (3 * SPAN ** 2 - 4 * A ** 2) / (48 * Em * IZ) + A / (2 * (5 / 6) * (Em / 16) * AR)), kl = 16 * Em * IZ / (A * L1 ** 2);
    const Fm = m.f * BT * H * H / (3 * A), wp = 0.6 * Fm / kg, Ee = tapF ? EdOf(tapF, m.rho) : spOf(P.sp).E * 0.9; // F_max,est: f_est ≈ 3.1·E (сургалтын регресс)
    return { m, kg, kl, Fm, wp, wm: 2.1 * wp, Fe: 3.1 * Ee * BT * H * H / (3 * A) };
  }
  const Fw = (v) => v <= q.wp ? q.kg * v : v < q.wm ? q.Fm * (0.6 + 0.4 * (1 - (1 - (v - q.wp) / (q.wm - q.wp)) ** 2)) : 0.12 * q.Fm;
  function sample() { const Fv = Fw(w) * (1 + 0.004 * nz.g()), wg = w + 0.015 * nz.g(), wl = w * q.kg / q.kl + 0.0015 * nz.g(); if (pts.length < 400) pts.push([wg, Fv, wl]); X.plot(0, +wg.toFixed(3), Fv / 1000); X.plot(1, wl * 10, Fv / 1000); }
  // displacement-control: эвдрэл ≈ 300 с (EN 408: 300 ± 120 с)
  function adv(h) { tT += h; w += q.wm / 300 * h; acc += h; if (acc >= 3) { acc -= 3; sample(); dirty = true; } if (w >= q.wm) finish(); }
  function evalTest() {
    const lo = 0.1 * q.Fe, hi = 0.4 * q.Fe, sel = pts.filter((p) => p[1] >= lo && p[1] <= hi && p[0] < q.wp * 1.02);
    const fg = lsq(sel.map((p) => p[0]), sel.map((p) => p[1])), fl = lsq(sel.map((p) => p[2]), sel.map((p) => p[1]));
    const Eg = fg ? SPAN ** 3 * fg.k / (BT * H ** 3) * (3 * A / (4 * SPAN) - (A / SPAN) ** 3) / 1e3 : NaN, El = fl ? A * L1 * L1 * fl.k / (16 * IZ) / 1e3 : NaN;
    const Fmax = pts.reduce((m, p) => Math.max(m, p[1]), 0), d = +P.mc - 12, Eg12 = Eg * (1 + 0.01 * d);
    return { n: idx + 1, rho12: q.m.rho * (1 - 0.005 * d), f1: tapF, Ed: tapF ? EdOf(tapF, q.m.rho) : NaN, El, Eg, Eg12, E0: (1.3 * Eg12 * 1e3 - 2690) / 1e3, fm: 3 * Fmax * A / (BT * H * H), t: tT, Fmax };
  }
  function finish() {
    st = "done"; w = q.wm; sample(); const r = evalTest(); res = res.filter((x) => x.n !== r.n); res.push(r); crack.visible = true;
    X.row([r.n, Math.round(r.rho12), tapF ? Math.round(r.f1) : "—", nf(r.Ed, 2), nf(r.El, 2), nf(r.Eg, 2), nf(r.E0, 2), nf(r.fm, 1), Math.round(r.t)]);
    X.step(2); X.step(3); X.act("load", { n: "Гулзайлтын туршилт (EN 408)", on: false, icon: "play" });
    X.result(`<b>Банз ${r.n}:</b> F<sub>max</sub> = ${nf(r.Fmax / 1000, 2)} кН, эвдрэлийн хугацаа ${Math.round(r.t)} с (EN 408: 300 ± 120 с) → <b>f<sub>m</sub> = 3F·a/(b·h²) = ${nf(r.fm, 1)} МПа</b>. 0.1–0.4·F<sub>est</sub> мужийн регрессээр E<sub>m,l</sub> = ${nf(r.El, 2)} ГПа, E<sub>m,g</sub> = ${nf(r.Eg, 2)} ГПа (ерөнхий нь зүсэлтийн хотойлтыг агуулдаг тул бага). EN 384: E<sub>m,g,12</sub> = ${nf(r.Eg12, 2)} → E<sub>0</sub> = 1.3·E<sub>m,g</sub> − 2690 = ${nf(r.E0, 2)} ГПа. ${tapF ? `E<sub>dyn</sub> = ${nf(r.Ed, 2)} ГПа — статикаас ${nf((r.Ed / r.El - 1) * 100, 1)} % их.` : "Тогших хэмжилт хийгээгүй — F<sub>est</sub>-ийг төрлийн дунджаар авав."}`);
    dirty = true;
  }

  /* ---- 3D: дөрвөн цэгийн гулзайлтын стенд ба тогших төхөөрөмж ---- */
  const yS = 1.2, bL = LB * S, bH = H * S, bT = BT * S, xs = SPAN / 2 * S, xa = (SPAN / 2 - A) * S;
  X.add(X.rbox(15.4, 0.42, 2.0, 0.06, "#334155", { r: 0.6, m: 0.3 }));
  for (const sx of [-1, 1]) { X.add(X.box(0.5, yS - 0.52, 0.9, "#475569", { m: 0.4 }), sx * xs, 0.42, 0); const rl = rod(X, 0.1, 0.9, "#cbd5e1"); X.add(rl, sx * xs, yS - 0.1, 0);
    X.add(X.box(0.34, 4.6, 0.5, "#1e3a5f", { m: 0.4, r: 0.45 }), sx * 6.7, 0.42, 0); }
  X.add(X.box(13.8, 0.5, 0.6, "#1e3a5f", { m: 0.4, r: 0.45 }), 0, 5.0, 0);
  const head = new T.Group(); X.g.add(head);
  const cylB = X.cyl(0.36, 0.36, 1.3, "#94a3b8", { m: 0.8, r: 0.3 }); cylB.position.set(0, 3.7, 0); X.g.add(cylB);
  const ram = X.cyl(0.16, 0.16, 1.6, "#e2e8f0", { m: 0.95, r: 0.15 }); ram.position.y = yS + bH + 0.5; head.add(ram);
  const cell = X.cyl(0.26, 0.26, 0.28, "#2563eb", { m: 0.5 }); cell.position.y = yS + bH + 0.22; head.add(cell);
  const spr = X.box(2 * xa + 0.5, 0.18, 0.5, "#64748b", { m: 0.7 }); spr.position.y = yS + bH + 0.04; head.add(spr);
  for (const sx of [-1, 1]) { const lr = rod(X, 0.08, 0.6, "#cbd5e1"); lr.position.set(sx * xa, yS + bH + 0.0, 0); head.add(lr); }
  X.tag(cell, "Ачааллын мэдрэгч (load cell) — F");
  const fb = flexBox(bL, bH, bT, 60), bMat = B(new T.MeshStandardMaterial({ roughness: 0.7 })), board = new T.Mesh(fb.g, bMat); board.position.y = yS; X.g.add(board);
  X.tag(board, "Бүтээцийн банз 45×145×3000 мм (масштаб 1:2.5, тавцан дээрээ ирмэгээр)");
  const crack = X.box(0.5, 0.22, bT * 1.02, "#1c1006"); crack.position.set(0.3, yS - 0.02, 0); crack.visible = false; X.g.add(crack);
  const yoke = X.box(2 * L1 / 2 * S, 0.05, 0.08, "#a3a3a3", { m: 0.7 }); X.g.add(yoke);
  const lvdt = X.cyl(0.06, 0.06, 0.4, "#0ea5e9", { m: 0.6 }); X.g.add(lvdt); X.tag(lvdt, "LVDT — орон нутгийн хотойлт w_l (5h = 725 мм суурь)");
  const acc1 = X.cyl(0.07, 0.07, 0.12, "#f59e0b", { m: 0.4 }); acc1.rotation.z = Math.PI / 2; X.add(acc1, -bL / 2 - 0.06, yS + bH / 2, 0); X.tag(acc1, "Акселерометр — уртын чичиргээний f₁");
  const ham = new T.Group(); ham.position.set(bL / 2 + 0.7, yS + bH / 2 + 0.9, 0); X.g.add(ham);
  const hh = X.cyl(0.025, 0.025, 0.9, "#7c4a1e"); hh.position.y = -0.9; ham.add(hh); const hd = rod(X, 0.09, 0.28, "#334155", "z"); hd.position.y = -0.9; ham.add(hd);
  X.tag(hd, "Резинэн толгойт алх — үзүүрээс тогшино");
  const { g: sg, scr } = stand(X, 5.4, 2.4, 2.3, { px: 900 }); X.add(sg, -3.3, 0, -2.3);
  X.label("Тулгуур (18h = 2610 мм)", [-xs, yS - 0.4, 0.6]); X.label("Ачааны цэг (a = 6h)", [xa, yS + bH + 0.7, 0.4]);
  function newBoard() {
    const b = bd[idx], s = spOf(P.sp), [cv] = woodCv(s.c1, s.c2, { w: 768, h: 64, slope: b.sl, ring: 7, knots: b.kn.map(([u, v, r]) => [u, v, r * 0.6]), seed: seed + idx * 13 });
    const old = bMat.map; bMat.map = ctex(cv); bMat.needsUpdate = true; old?.dispose(); st = "idle"; w = 0; tT = 0; acc = 0; tapF = 0; pts.length = 0; q = null; crack.visible = false; dirty = true;
  }
  const shp = (x) => { const ax = Math.abs(x) / S; return ax <= SPAN / 2 ? Math.cos(Math.PI * ax / SPAN) : -(Math.PI / SPAN) * (ax - SPAN / 2); };
  let wv = 0; const bendF = (x) => -wv * shp(x);
  function pose() {
    const ww = q && st !== "idle" ? w : 0; if (ww === wShown) return; wShown = ww; wv = ww * S * EXG; fb.bend(bendF);
    const dy = -wv * shp(xa); head.position.y = dy; yoke.position.set(0, yS + bH * 0.55 - wv, bT / 2 + 0.06); lvdt.position.set(0, yS + bH * 0.55 - wv - 0.42 + (ww * (q ? q.kg / q.kl : 0)) * S * EXG * 4, bT / 2 + 0.06);
  }
  function spectrum() {
    const f1 = tapF, r = rng(seed + idx * 31 + 3), out = [];
    for (let i = 0; i <= 180; i++) { const f = i * 2800 / 180; let a = 0.02 + 0.015 * r(); for (let k = 1; k <= 3; k++) a += (1 / k) / (1 + ((f - k * f1) / 14) ** 2); out.push([f, a]); }
    return out;
  }
  function draw() {
    const b = bd[idx]; if (!b) return; const m = atU(b);
    scr.set((c, W, Hh) => {
      txt(c, `Банз ${idx + 1}/${NB} · ${spOf(P.sp).n} · u = ${+P.mc} %`, 22, 28, { f: F(26), c: "#e2e8f0", mw: W - 40 });
      txt(c, `KAR ${nf(b.kar, 2)} · ширхэг 1:${nf(b.n, 0)} · ρ ${Math.round(m.rho)} кг/м³ · туршсан ${res.length}`, 22, 62, { f: F(21, 600), c: "#94a3b8", mw: W - 40 });
      if (st === "idle" && tapF) { mini(c, 20, 86, W - 40, Hh - 104, [{ pts: spectrum(), c: "#facc15" }], [0, 2800], [0, 1.2], { xl: "Гц", yl: `FFT: f₁ = ${Math.round(tapF)} Гц → E_dyn = ${nf(EdOf(tapF, m.rho), 2)} ГПа`, vl: [{ x: tapF, c: "#f97316" }] }); }
      else { const fm = q ? q.Fm / 1000 * 1.1 : 20; mini(c, 20, 86, W - 40, Hh - 104, [{ pts: pts.map((p) => [p[0], p[1] / 1000]), c: "#60a5fa" }, { pts: pts.map((p) => [p[2] * 10, p[1] / 1000]), c: "#fb7185" }], [0, q ? q.wm * 1.05 : 60], [0, fm], { xl: "w, мм", yl: st === "run" ? `F = ${nf(Fw(w) / 1000, 2)} кН · t = ${Math.round(tT)} с` : st === "done" ? "Эвдэрсэн — дараагийн банз" : "Ачаалахад бэлэн", hl: q ? [{ y: 0.1 * q.Fe / 1000, c: "#64748b" }, { y: 0.4 * q.Fe / 1000, c: "#64748b" }] : [] }); }
    });
  }
  function doGrade() {
    const n = res.length; if (n < 3) { X.note("Ангилахын тулд дор хаяж 3 банзыг эвдэж туршина (EN 384: ≥ 40 банз — энд сургалтын түүвэр)", true); return; }
    const lf = res.map((r) => Math.log(r.fm / Math.pow(150 / H, 0.2))), fk = Math.exp(mean(lf) - ksn(n) * sdev(lf));
    const E0m = mean(res.map((r) => r.E0)), rh = res.map((r) => r.rho12), rk = mean(rh) - 1.65 * sdev(rh);
    let cls = null; for (const c of C338) if (fk >= c[1] && E0m >= 0.95 * c[2] && rk >= c[3]) cls = c;
    const wd = res.filter((r) => Number.isFinite(r.Ed)), rg = lsq(wd.map((r) => r.Ed), wd.map((r) => r.fm));
    grade = { n, fk, E0m, rk, cls: cls ? cls[0] : "C14-өөс доош", r2: rg ? rg.r2 : NaN };
    X.chartCfg(CH_REG); X.plotSet(0, wd.map((r) => [r.Ed, r.fm])); X.step(4); X.step(5);
    X.result(`<b>EN 14358 / EN 338:</b> n = ${n}, ln f<sub>m</sub>-ийн дундаж ба σ-оор <b>f<sub>m,k</sub> = exp(ȳ − k<sub>s</sub>·s<sub>y</sub>) = ${nf(fk, 1)} МПа</b> (k<sub>s</sub>(${n}) = ${nf(ksn(n), 2)}, k<sub>h</sub> = (150/h)<sup>0.2</sup> засвартай), E<sub>0,mean</sub> = ${nf(E0m, 2)} ГПа, ρ<sub>k</sub> = ${Math.round(rk)} кг/м³ → <b>бат бөхийн анги: ${grade.cls}</b> (гурван шинж зэрэг хангах; E-д 0.95 зөвшөөрөл). ${wd.length >= 3 ? `E<sub>dyn</sub>–f<sub>m</sub> регресс R² = ${nf(grade.r2, 2)} — машинаар ангилах заагч шинж (EN 14081-2).` : "E<sub>dyn</sub>-ийг тогшиж хэмжсэн банз цөөн — заагч шинжийн регресс гарсангүй."}`);
  }
  const I = {
    title: "Бүтээцийн банзны бат бөхийн ангилал: динамик MOE, EN 408 дөрвөн цэгийн гулзайлт, EN 338 анги",
    goal: "Мод бэлтгэлийн нэг багцаас авсан 12 банзыг (45×145×3000 мм) үл эвдэх аргаар <b>уртын чичиргээний давтамжаар E<sub>dyn</sub></b> хэмжиж, дараа нь <b>EN 408</b>-ийн дөрвөн цэгийн гулзайлтаар <b>орон нутгийн ба ерөнхий MOE</b>, <b>MOR (f<sub>m</sub>)</b>-ийг тодорхойлох; гишүү (KAR), <b>ширхэгийн налуу</b>, <b>чийг</b>-ийн нөлөөг харьцуулж, <b>EN 384</b>-өөр 12 %-д шилжүүлэн <b>EN 14358</b>-ийн 5-р перцентилээр <b>EN 338</b>-ийн бат бөхийн анги (C16…C30) тогтоох.",
    kit: ["Гулзайлтын стенд: 18h тулгуур, a = 6h ачааны хоёр цэг, гидравлик цилиндр, 50 кН load cell", "LVDT ба 5h суурьтай хэмжих хүрээ (yoke)", "Акселерометр, резинэн толгойт алх, FFT анализатор", "Чийг хэмжигч (EN 13183-2), жин, штангенциркуль", "Гишүүний KAR ба ширхэгийн налууг тэмдэглэх зураасдагч (scribe)"],
    theory: "<p><b>Динамик MOE:</b> чөлөөт саваа уртын чичиргээнд v = 2L·f₁ → <b>E<sub>dyn</sub> = ρ·(2L·f₁)²</b>; статик E-ээс 3–8 % их (ачааллын хурдны нөлөө).</p>" +
      "<p><b>EN 408 дөрвөн цэг:</b> тулгуурын зай l = 18h, ачааны цэг тулгуураас a = 6h. Тогтмол моментын бүсэд (5h суурь) зүсэлтгүй тул <b>E<sub>m,l</sub> = a·l₁²·ΔF / (16·I·Δw<sub>l</sub>)</b>; ерөнхий <b>E<sub>m,g</sub> = l³·ΔF/(b·h³·Δw)·[3a/(4l) − (a/l)³]</b> — зүсэлтийн хотойлт (G ≈ E/16) орсон тул бага гарна. ΔF, Δw — 0.1–0.4·F<sub>max,est</sub> мужийн регрессийн налуу. <b>f<sub>m</sub> = 3·F<sub>max</sub>·a/(b·h²)</b>.</p>" +
      "<p><b>Ширхэгийн налуу</b> — Хэнкинсоны томьёо: f<sub>θ</sub> = f₀·f₉₀ / (f₀·sin<sup>n</sup>θ + f₉₀·cos<sup>n</sup>θ), θ = arctan(1/налуу); <b>KAR</b> — огтлол дахь гишүүний талбайн хувь: хоёулаа хамгийн том бууруулагч.</p>" +
      "<p><b>EN 384:</b> E-г 12 %-д 1 %/% чийгээр (E₁₂ = E<sub>u</sub>·[1 + 0.01(u − 12)]), нягтыг 0.5 %/%-иар засна, f<sub>m</sub>-ийг засахгүй; E<sub>0</sub> = 1.3·E<sub>m,g</sub> − 2690 Н/мм². <b>EN 14358:</b> f<sub>k</sub> = exp(ȳ − k<sub>s</sub>(n)·s<sub>y</sub>) (лог-хэвийн). <b>EN 338:</b> f<sub>m,k</sub>, E<sub>0,mean</sub> (≥ 0.95), ρ<sub>k</sub> гурвыг зэрэг хангасан хамгийн өндөр анги. Банзны шинж — seed-тэй сургалтын загвар.</p>",
    safety: "Эвдрэлийн үед мод хагарч хэлтэрхий үсэрнэ — хамгаалалтын торыг хааж, нүдний шил зүүнэ; 3 м банзыг хоёр хүн өргөнө; гидравлик ачааллын үед стендийн доор гар оруулахгүй; алхаар зөвхөн үзүүрээс, хуруугаа хол барьж тогшино.",
    steps: ["Банзны чийг u, нягт, гишүү (KAR), ширхэгийн налууг хэмжинэ", "Үзүүрээс тогшиж f₁-ээр E_dyn = ρ(2Lf₁)²-ийг тооцно", "EN 408-ийн 0.1–0.4·F_est мужаас E_m,l ба E_m,g-ийг тодорхойлно", "Эвдэх хүртэл ачаалж f_m = 3F·a/(bh²)-ийг бүртгэнэ (≈ 300 с)", "≥ 3 банзаар EN 384 засвар, EN 14358-ийн 5-р перцентиль тооцно", "EN 338-ийн C ангийг тогтоож, E_dyn–f_m регрессийг дүгнэнэ"],
    params: [
      { k: "sp", n: "Модны төрөл", opts: spOpts(["larch", "pine", "spruce", "cedar"]), v: "pine" },
      { k: "q", n: "Нүдээр ангилсан чанар", opts: [["a", "A — цөөн жижиг гишүү, шулуун ширхэг"], ["b", "B — дунд"], ["c", "C — том гишүү, налуу ширхэг"]], v: "b" },
      { k: "mc", n: "Туршилтын үеийн чийг u", u: "%", min: 8, max: 24, step: 1, v: 12 },
      { k: "spd", n: "Туршилтын хурдасгал", u: "×", min: 10, max: 60, step: 5, v: 30 },
    ],
    actions: [{ k: "tap", n: "Тогших: динамик MOE", icon: "zap" }, { k: "load", n: "Гулзайлтын туршилт (EN 408)", pri: true, icon: "play" }, { k: "next", n: "Дараагийн банз", icon: "plus" }, { k: "grade", n: "Ангилах (EN 338)", icon: "check" }, { k: "seed", n: "Шинэ түүвэр", icon: "shuffle" }],
    chart: CH_FW,
    cols: ["№", "ρ₁₂, кг/м³", "f₁, Гц", "E_dyn, ГПа", "E_m,l, ГПа", "E_m,g, ГПа", "E₀, ГПа", "f_m, МПа", "t, с"],
    view: { pos: [0.6, 6.0, 13.6], target: [0, 2.4, -0.6] },
    reset() { seed = newSeed(); gen(); idx = 0; res = []; grade = null; newBoard(); X.clearRows(); X.chartCfg(CH_FW); X.result(null); },
    onParam(k) {
      if (k === "sp" || k === "q") { gen(); idx = 0; res = []; grade = null; newBoard(); X.clearRows(); X.chartCfg(CH_FW); X.result(null); }
      if (k === "mc" || k === "sp" || k === "q") X.step(0); dirty = true;
    },
    onAction(k) {
      if (k === "tap") {
        if (st === "run") { X.note("Ачааллын үед тогшихгүй — банзыг чөлөөтэй байлгана", true); return; }
        const m = atU(bd[idx]), r = rng(seed + idx * 7 + 1); tapF = f1Of(m) * (1 + 0.003 * r.g()); hamT = 0.5; X.step(0); X.step(1); dirty = true;
        X.result(`<b>Тогших:</b> f₁ = ${nf(tapF, 1)} Гц, L = 3.000 м, ρ<sub>u</sub> = ${Math.round(m.rho)} кг/м³ → <b>E<sub>dyn</sub> = ρ(2Lf₁)² = ${nf(EdOf(tapF, m.rho), 2)} ГПа</b>; F<sub>max,est</sub> ≈ ${nf(3.1 * EdOf(tapF, m.rho) * BT * H * H / (3 * A) / 1000, 1)} кН.`);
      } else if (k === "load") {
        if (st === "run") { X.note("Туршилт явагдаж байна"); return; }
        if (st === "done") { X.note("Энэ банз эвдэрсэн — «Дараагийн банз»", true); return; }
        q = prep(); nz = rng(seed * 31 + idx * 977 + 5); w = 0; tT = 0; acc = 0; pts.length = 0; X.chartCfg(CH_FW); st = "run"; X.step(0);
        X.act("load", { n: "Ачаалж байна…", on: true, icon: "timer" }); dirty = true;
      } else if (k === "next") {
        if (st === "run") { X.note("Туршилт дуусаагүй байна", true); return; }
        if (idx >= NB - 1) { X.note("Түүврийн бүх банз дууссан — «Ангилах» эсвэл «Шинэ түүвэр»", true); return; }
        idx++; newBoard(); X.chartCfg(CH_FW);
      } else if (k === "grade") doGrade();
      else if (k === "seed") { if (st === "run") { X.note("Эхлээд туршилтыг дуусга", true); return; } I.reset(); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (st === "run" && q) { let sd = dt * +P.spd; while (sd > 1e-9 && st === "run") { const h = Math.min(sd, 1); sd -= h; adv(h); } }
      pose();
      if (hamT > 0) { hamT = Math.max(0, hamT - dt); ham.rotation.z = Math.sin(Math.min(1, (0.5 - hamT) / 0.5) * Math.PI) * -0.9; }
      if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() {
      const b = bd[idx]; if (!b) return []; const m = atU(b);
      const r = [["Банз", `${idx + 1} / ${NB}`], ["Чийг u / ρ_u", `${+P.mc} % / ${Math.round(m.rho)}`, "кг/м³"], ["Гишүү KAR", nf(b.kar, 2)], ["Ширхэгийн налуу", "1:" + nf(b.n, 0)],
        ["f₁ / E_dyn", tapF ? `${Math.round(tapF)} Гц / ${nf(EdOf(tapF, m.rho), 2)}` : "—", tapF ? "ГПа" : ""]];
      if (q && st !== "idle") { const Fv = Fw(w); r.push(["F", nf(Fv / 1000, 2), "кН"], ["w_g / w_l", `${nf(w, 2)} / ${nf(w * q.kg / q.kl, 3)}`, "мм"], ["σ_m = 3Fa/(bh²)", nf(3 * Fv * A / (BT * H * H), 1), "МПа"], ["Хугацаа", Math.round(tT), "с"]); }
      r.push(["Туршсан банз", String(res.length)]); if (grade) r.push(["Анги (EN 338)", grade.cls]);
      return r;
    },
    busy: () => st === "run",
    snap: () => ({ seed, idx, st, tT: +tT.toFixed(2), tapF: +tapF.toFixed(2), gr: !!grade, res: res.map((r) => [r.n, r.rho12, r.f1, r.Ed, r.El, r.Eg, r.Eg12, r.E0, r.fm, r.t, r.Fmax].map((v) => Number.isFinite(v) ? +v.toPrecision(6) : null)) }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed || !bd.length) { seed = ns; gen(); idx = -1; }
      const ni = clamp(s.idx | 0, 0, NB - 1); if (ni !== idx) { idx = ni; newBoard(); }
      const K = ["n", "rho12", "f1", "Ed", "El", "Eg", "Eg12", "E0", "fm", "t", "Fmax"];
      res = (Array.isArray(s.res) ? s.res.slice(0, NB) : []).filter((a) => Array.isArray(a) && a.length === K.length).map((a) => { const o = {}; K.forEach((k, i) => (o[k] = a[i] == null ? NaN : fin(+a[i], NaN))); o.n = clamp(o.n | 0, 1, NB); return o; });
      tapF = num(s.tapF, 0, 0, 5000); const nst = oneOf(s.st, ["idle", "run", "done"], "idle"), tt = num(s.tT, 0, 0, 1000);
      if (nst === "idle") { st = "idle"; w = 0; tT = 0; pts.length = 0; crack.visible = false; }
      else if (st === "idle" || tt < tT - 1e-6 || !q) { q = prep(); nz = rng(seed * 31 + idx * 977 + 5); w = 0; tT = 0; acc = 0; pts.length = 0; st = "run"; crack.visible = false; while (tT < tt - 1e-9 && st === "run") adv(Math.min(1, tt - tT)); }
      else while (tT < tt - 1e-9 && st === "run") adv(Math.min(1, tt - tT));
      if (nst === "done" && st !== "done" && q) { st = "done"; w = q.wm; crack.visible = true; } else if (nst === "run" && st === "done") st = "done";
      X.act("load", st === "run" ? { n: "Ачаалж байна…", on: true, icon: "timer" } : { n: "Гулзайлтын туршилт (EN 408)", on: false, icon: "play" });
      if (s.gr && res.length >= 3) { if (!grade) doGrade(); } else if (grade) { grade = null; X.chartCfg(CH_FW); }
      dirty = true;
    },
    dispose() { B.free(); bMat.map?.dispose(); },
  };
  return I;
};

/* ======================= kiln — хатаах камер: EMC, хатаалтын горим, чийгийн градиент, агшилтын хүчдэл ======================= */
// Hailwood–Horrobin нэг гидраттай загвар (FPL Wood Handbook, T — °F): EMC, % · ханасан уурын даралт (Магнус), психрометрийн тэгшитгэл
function emcHH(Tc, h) {
  const Tf = Tc * 1.8 + 32, W = 330 + 0.452 * Tf + 0.00415 * Tf * Tf, K = 0.791 + 4.63e-4 * Tf - 8.44e-7 * Tf * Tf, K1 = 6.34 + 7.75e-4 * Tf - 9.35e-5 * Tf * Tf, K2 = 1.09 + 2.84e-2 * Tf - 9.04e-5 * Tf * Tf;
  const kh = K * clamp(h, 0, 0.98); return 1800 / W * (kh / (1 - kh) + (K1 * kh + 2 * K1 * K2 * kh * kh) / (1 + K1 * kh + K1 * K2 * kh * kh));
}
const esat = (Tc) => 6.112 * Math.exp(17.62 * Tc / (243.12 + Tc)); // гПа
const rhOf = (Td, Tw) => clamp((esat(Tw) - 6.62e-4 * 1013 * (Td - Tw)) / esat(Td), 0.02, 1);
M.kiln = (X) => {
  const P = X.p, B = bag(), low = isLow(), D0 = 4.5e-10, BETA = 2e-7, TAU = 1, MU = 0.5, NMAX = 42;
  const SCH = [[60, 60, 4], [40, 60, 6], [30, 65, 10], [25, 70, 15], [20, 75, 20], [15, 80, 25], [0, 80, 28]]; // [MC >, T_db °C, ΔT °C] — сургалтын T/ΔT хуваарь
  const PHN = { idle: "Бэлэн", heat: "Халаалт", dry: "Хатаалт", eq: "Тэнцвэржүүлэлт", cond: "Нөхцөлжүүлэлт", done: "Дууссан" };
  const SC = ["#2563eb", "#16a34a", "#f59e0b"];
  let seed = 1, t = 0, ph = "idle", run = false, bs = [], N = 14, Td = 20, dep = 3, E = 20, rh = 0.9, phT = 0, maxR = 0, logT = 0, plT = 0, prong = NaN, dirty = true, dry0 = 0, vent = 0, notes = 0;
  const Dn = new Float64Array(NMAX), Jf = new Float64Array(NMAX), dm = new Float64Array(NMAX), ep = new Float64Array(NMAX), g10 = gate(10), g5 = gate(5);
  const avg = (b) => { let s = 0; for (let i = 0; i < N; i++) s += b.m[i]; return s / N; };
  const avAll = () => bs.map(avg);
  function init() {
    const r = rng(seed); N = clamp(Math.round(+P.th / 2 / 0.9), 8, NMAX);
    bs = [1.12, 1.0, 0.86].map((f) => { const m0 = +P.mc0 * f * (1 + 0.04 * r.g()); return { m: new Float64Array(N).fill(m0), set: new Float64Array(N), m0, chk: false, hc: false, s0: 0, sc: 0, ft: 3 }; });
    t = 0; ph = "idle"; run = false; phT = 0; maxR = 0; logT = 0; plT = 0; prong = NaN; notes = 0; dry0 = mean(avAll()); setAir(); dirty = true;
  }
  function sched() {
    if (P.sch === "man") return [+P.tdb, Math.min(+P.dep, +P.tdb - 5)];
    const mx = Math.max(...avAll()), row = SCH.find((r) => mx > r[0]) || SCH[SCH.length - 1], k = P.sch === "mild" ? [-8, 0.6] : P.sch === "aggr" ? [10, 1.4] : [0, 1];
    const T = clamp(row[1] + k[0], 40, 95); return [T, clamp(row[2] * k[1], 1, T - 10)];
  }
  function depFor(T, target) { let a = 0.2, b = T - 5; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (emcHH(T, rhOf(T, T - m)) > target) a = m; else b = m; } return (a + b) / 2; }
  function setAir() {
    const tg = +P.tgt;
    if (ph === "idle" || ph === "done") { Td = ph === "done" ? 30 : 20; dep = 3; }
    else if (ph === "heat") { Td = lerp(20, sched()[0], clamp(phT / 3, 0, 1)); dep = 2; }
    else if (ph === "dry") [Td, dep] = sched();
    else if (ph === "eq") { Td = sched()[0]; dep = depFor(Td, tg - 2); }
    else { Td = Math.min(80, sched()[0]); dep = depFor(Td, tg + 4); }
    rh = rhOf(Td, Td - dep); E = emcHH(Td, rh); if (ph === "heat") E = Math.max(E, 22);
  }
  // нэг дэд алхам (dt, с): Фикийн 1D диффуз (гадаргуу i = 0 → төв i = N−1), гадаргын урсгал β(M₀ − EMC), агшилт → хүчдэл, механо-сорбцын мөлхөлт
  function sub(dt) {
    const s = spOf(P.sp), fsp = s.fsp, at = s.st / fsp / 100, fT = Math.exp(-4571 * (1 / (Td + 273.15) - 1 / 333.15)), dx = +P.th / 2000 / N, Dm = D0 * (s.hard ? 0.6 : 1);
    const bet = BETA * (0.4 + 0.3 * +P.v), Ep = 600 * (1 - 0.006 * (Td - 20)) * Math.sqrt(+P.th / 25), tauS = TAU * 3600 * Math.exp(-0.03 * (Td - 60));
    for (const b of bs) {
      const m = b.m;
      for (let i = 0; i < N; i++) Dn[i] = Dm * fT * (m[i] > fsp ? 4 : Math.exp(0.05 * (m[i] - fsp)));
      for (let i = 0; i < N - 1; i++) Jf[i] = 0.5 * (Dn[i] + Dn[i + 1]) * (m[i + 1] - m[i]) / dx;
      const Js = bet * (m[0] - E);
      for (let i = 0; i < N; i++) { dm[i] = ((i < N - 1 ? Jf[i] : 0) - (i > 0 ? Jf[i - 1] : Js)) / dx * dt; m[i] = clamp(m[i] + dm[i], 1, 250); }
      let em = 0; for (let i = 0; i < N; i++) { ep[i] = at * (fsp - Math.min(m[i], fsp)) - b.set[i]; em += ep[i]; } em /= N;
      b.ft = Math.max(0.8, 3 * (1 - 0.012 * (Td - 20)) * (1 - 0.015 * (Math.min(m[0], fsp) - 12)));
      for (let i = 0; i < N; i++) { const sg = Ep * (ep[i] - em); b.set[i] = clamp(b.set[i] + sg / Ep / tauS * dt + MU * sg / Ep * Math.abs(dm[i]), -0.2, 0.2); if (i === 0) b.s0 = sg; else if (i === N - 1) b.sc = sg; }
      const r0 = b.s0 / b.ft; if (ph !== "heat") maxR = Math.max(maxR, r0);
      if (r0 > 1 && !b.chk) { b.chk = true; X.note("Гадаргын ан цав үүслээ: σ_s > f_t90 — хатаалтын горим хэт хатуу", true); }
      if (b.sc / b.ft > 1 && !b.hc) { b.hc = true; X.note("Дотоод ан цав (honeycomb): төвийн суналтын хүчдэл f_t90-ээс давлаа", true); }
    }
  }
  function go(p) { ph = p; phT = 0; setAir(); log(); X.act("run", { n: run ? "Түр зогсоох" : ph === "done" ? "Дууссан" : "Үргэлжлүүлэх", on: run, icon: run ? "pause" : "play" }); }
  function phase(hh) {
    phT += hh; const av = avAll(), mx = Math.max(...av), mn = Math.min(...av), tg = +P.tgt;
    if (ph === "heat" && phT >= 3) { go("dry"); X.step(1); }
    else if (ph === "dry" && (mn <= tg - 2 || mx <= tg)) { go("eq"); X.step(2); }
    else if (ph === "eq" && (mx <= tg || phT >= 48)) { if (P.cond) { go("cond"); X.step(3); } else finish(); }
    else if (ph === "cond" && phT >= 8 * +P.th / 25) finish();
    else if (t > 1500) { X.note("1500 цаг хэтэрлээ — горимыг шалга", true); finish(); }
    else setAir();
  }
  function adv(hours) {
    let left = hours;
    while (left > 1e-9 && run) {
      const h = Math.min(left, 0.25), s = spOf(P.sp), dx = +P.th / 2000 / N, Dmx = D0 * 4 * Math.exp(-4571 * (1 / (Td + 273.15) - 1 / 333.15)) * (s.hard ? 0.6 : 1);
      const n = Math.max(1, Math.ceil(h * 3600 / Math.min(600, 0.4 * dx * dx / Dmx))), dt = h * 3600 / n;
      for (let k = 0; k < n; k++) sub(dt);
      t += h; left -= h; phase(h);
      if (t - plT >= 2) { plT = t; const av = avAll(); X.plot(0, +t.toFixed(1), Math.max(...av)); X.plot(1, +t.toFixed(1), Math.min(...av)); X.plot(2, +t.toFixed(1), bs[0].m[0]); X.plot(3, +t.toFixed(1), bs[0].m[N - 1]); X.plot(4, +t.toFixed(1), E); }
      if (t - logT >= 24) log();
      vent = clamp((Td - 40) / 40 * (ph === "dry" || ph === "eq" ? 1 : 0.2), 0, 1);
    }
    dirty = true;
  }
  function log() { logT = t; const av = avAll(), b = bs[0]; X.row([+t.toFixed(1), PHN[ph], nf(Td, 1), nf(Td - dep, 1), Math.round(rh * 100), nf(E, 1), nf(mean(av), 1), nf(b.m[0], 1), nf(b.m[N - 1], 1), nf(Math.max(...bs.map((x) => x.s0 / x.ft)), 2)]); }
  const prongOf = () => { const b = bs[0]; let sm = 0; for (let i = 0; i < N; i++) sm += b.set[i]; return Math.abs(b.set[0] - sm / N) * 250 * Math.sqrt(+P.th / 25); };
  function finish() {
    ph = "done"; run = false; phT = 0; setAir(); log(); prong = prongOf();
    X.act("run", { n: "Дууссан", on: false, icon: "check" }); X.step(4); X.result(verdict());
  }
  function verdict() {
    const av = avAll(), tg = +P.tgt, s = spOf(P.sp), grad = bs.map((b) => b.m[N - 1] - b.m[0]), inTol = av.every((v) => Math.abs(v - tg) <= 2), chk = bs.filter((b) => b.chk).length, hc = bs.filter((b) => b.hc).length;
    const water = s.rho / 1.12 * (dry0 - mean(av)) / 100, kwh = water * 2.5 * 1.35 / 3.6, pg = Number.isFinite(prong) ? prong : prongOf();
    const ok = inTol && !chk && !hc && pg <= 3 && Math.max(...grad) <= 4;
    return `<b>Хатаалт ${nf(t, 0)} цаг:</b> дундаж чийг ${av.map((v) => nf(v, 1)).join(" / ")} % (зорилт ${tg} ± 2 %${inTol ? " — хангасан" : " — хангаагүй"}), төв − гадаргуу градиент ${grad.map((v) => nf(v, 1)).join(" / ")} %; ` +
      `хамгийн их σ<sub>s</sub>/f<sub>t,90</sub> = ${nf(maxR, 2)}; гадаргын ан цав ${chk}, дотоод ан цав ${hc}; хумсны тест (EN 14464) завсар ≈ <b>${nf(pg, 1)} мм</b> (≤ 1 сайн, 1–3 хүлцэх, > 3 хатуурсан бүрхүүл). ` +
      `Ууршсан ус ≈ ${nf(water, 0)} кг/м³ → дулаан ≈ ${nf(kwh, 0)} кВт·ц/м³ (агааржуулалтын алдагдал 35 %). <b>EN 14298 үнэлгээ: ${ok ? "чанартай хатаалт" : "засвар шаардлагатай"}</b>.`;
  }

  /* ---- 3D: хатаах камерын зүсэлт, банзан овоолго (InstancedMesh), сэнс, халаагч, салхивч, шүршигч ---- */
  const KX0 = -6.6, KX1 = 3.6, KZ0 = -2.6, KZ1 = 2.4, KH = 4.8, kxm = (KX0 + KX1) / 2;
  X.add(X.box(KX1 - KX0 + 0.3, 0.12, KZ1 - KZ0 + 0.3, "#9ca3af", { r: 0.9 }), kxm, 0, (KZ0 + KZ1) / 2);
  X.add(X.box(KX1 - KX0 + 0.3, KH, 0.14, "#cbd5e1", { m: 0.6, r: 0.35 }), kxm, 0, KZ0 - 0.07);
  X.add(X.box(0.14, KH, KZ1 - KZ0 + 0.3, "#cbd5e1", { m: 0.6, r: 0.35 }), KX0 - 0.07, 0, (KZ0 + KZ1) / 2);
  const glassW = new T.Mesh(boxG(0.08, KH, KZ1 - KZ0 + 0.3), B(mtl(X, "#bfdbfe", { op: 0.18, r: 0.1 }))); glassW.position.set(KX1 + 0.04, 0, (KZ0 + KZ1) / 2); X.g.add(glassW);
  const roof = new T.Mesh(boxG(KX1 - KX0 + 0.3, 0.12, KZ1 - KZ0 + 0.3), B(mtl(X, "#cbd5e1", { op: 0.3, m: 0.5 }))); roof.position.set(kxm, KH, (KZ0 + KZ1) / 2); X.g.add(roof);
  const baffle = X.box(KX1 - KX0 - 0.2, 0.06, KZ1 - KZ0 - 0.4, "#94a3b8", { m: 0.5 }); X.add(baffle, kxm, 3.55, (KZ0 + KZ1) / 2 - 0.1);
  const fans = [-4.6, -1.5, 1.6].map((x) => { const fg = new T.Group(); fg.position.set(x, 4.15, -0.1); X.g.add(fg); fg.add(rod(X, 0.12, 0.3, "#334155")); return fg; });
  const bladeG = boxG(0.12, 0.42, 0.04, 0, 0.08), blades = imesh(X, bladeG, B(mtl(X, "#64748b", { m: 0.6, r: 0.35 })), 12);
  X.tag(fans[1].children[0], "Реверсив осын сэнс — агаарын хурд v, 2–4 цаг тутамд чиг солино");
  const coilM = B(mtl(X, "#7c2d12", { e: "#ff6a1f", ei: 0, m: 0.6, r: 0.4 }));
  const coils = [-0.9, 0.7].map((z) => { const c = rod(X, 0.08, KX1 - KX0 - 0.6, "#7c2d12", "x", { mat: coilM }); c.position.set(kxm, 4.4, z); X.g.add(c); return c; });
  X.tag(coils[0], "Уурын халаагч (оройтой ороомог) — T_db");
  const vents = [-5.4, 2.4].map((x) => { const v = new T.Group(); v.position.set(x, KH + 0.12, KZ0 + 0.5); X.g.add(v); const f = X.box(0.9, 0.05, 0.6, "#475569", { m: 0.5 }); f.position.z = 0.3; v.add(f); return v; });
  X.tag(vents[0].children[0], "Салхивч (агааржуулах) — чийгтэй агаарыг гаргана");
  const NL = 10, NW = 6, NP = 2, PL = 4.4, PX = [-4.1, 1.0], bW = 0.48, sW = 0.08, nB = NL * NW * NP, nS = NL * (NW + 1) * NP;
  const bdIM = imesh(X, new T.BoxGeometry(1, 1, 1), B(new T.MeshStandardMaterial({ roughness: 0.8 })), nB), stIM = imesh(X, new T.BoxGeometry(1, 1, 1), X.mat("#8b6b47", { r: 0.8 }), nS);
  X.tag(bdIM, "Банзан овоолго — дэвсгэр (sticker) 25 мм, давхарга бүр агаар нэвтэрнэ");
  const SMP = [[0, 0.8, 1], [1, 0.45, 3], [0, 0.15, 4]]; // дээжийн банз: [багц, давхаргын харьцангуй өндөр, эгнээ]
  let nLay = NL; const smpL = (i) => Math.round(SMP[i][1] * (nLay - 1));
  for (const x of PX) for (const z of [-1.6, -0.1, 1.4]) X.add(X.box(PL, 0.3, 0.3, "#6b5136", { r: 0.9 }), x, 0.12, z);
  const probes = SMP.map((_, i) => { const pr = X.sphere(0.07, SC[i]); X.g.add(pr); return pr; });
  const wires = SMP.map((_, i) => null);
  const cW = X.col("#5b4126"), cD = X.col("#e8c48d"), _c = new T.Color(), stm = low ? 60 : 140, stG = new T.BufferGeometry(), stA = new Float32Array(stm * 3), stR = rng(99);
  for (let i = 0; i < stm; i++) { stA[i * 3] = lerp(KX0 + 0.5, KX1 - 0.5, stR()); stA[i * 3 + 1] = 3.6 + stR() * 1.1; stA[i * 3 + 2] = lerp(KZ0 + 0.3, KZ1 - 0.3, stR()); }
  stG.setAttribute("position", new T.BufferAttribute(stA, 3)); const steam = new T.Points(stG, B(new T.PointsMaterial({ color: X.col("#ffffff"), size: 0.12, transparent: true, opacity: 0.45, depthWrite: false }))); X.g.add(steam);
  const psy = X.device({ w: 0.9, h: 0.7, d: 0.3, color: "#e2e8f0", screen: { w: 0.7, h: 0.3, y: 0.45 }, label: "T_db / T_wb" }); X.add(psy.g, -2.0, 2.6, KZ0 + 0.16); X.tag(psy.g, "Психрометр: хуурай ба нойтон термометр (нойтон даавуутай)");
  const { g: sg, scr } = stand(X, 3.6, 2.7, 1.1, { px: 768 }); X.add(sg, 5.9, 0, 0.6, -0.35);
  function layStack() {
    const s = spOf(P.sp), bt = clamp(+P.th * 0.0048, 0.1, 0.36), y0 = 0.42; let ib = 0, is = 0; nLay = clamp(Math.floor((3.4 - y0) / (bt + sW)), 3, NL);
    for (let p = 0; p < NP; p++) for (let l = 0; l < NL; l++) {
      const y = y0 + l * (bt + sW), on = l < nLay;
      for (let k = 0; k < NW; k++) on ? put(bdIM, ib++, PX[p], y + sW + bt / 2, lerp(-1.75, 1.55, k / (NW - 1)), PL, bt, bW) : hide(bdIM, ib++);
      for (let k = 0; k <= NW; k++) on ? put(stIM, is++, PX[p] - PL / 2 + 0.1 + k * (PL - 0.2) / NW, y + sW / 2, -0.1, 0.07, sW, 3.9) : hide(stIM, is++);
    }
    bdIM.instanceMatrix.needsUpdate = stIM.instanceMatrix.needsUpdate = true; cD.copy(X.col(s.c1)); cW.copy(X.col(s.c2)).multiplyScalar(0.7);
    SMP.forEach(([p, , k], i) => { probes[i].position.set(PX[p] + PL / 2 + 0.05, y0 + smpL(i) * (bt + sW) + sW + bt / 2, lerp(-1.75, 1.55, k / (NW - 1)));
      if (wires[i]) { X.g.remove(wires[i]); wires[i].geometry.dispose(); } wires[i] = X.wire([probes[i].position.x, probes[i].position.y, probes[i].position.z], [KX1 - 0.1, 0.8, 0.9 + i * 0.12], SC[i], { sag: 0.3, r: 0.02 }); });
    colorStack();
  }
  function colorStack() {
    const s = spOf(P.sp), av = avAll(), all = mean(av); let ib = 0;
    for (let p = 0; p < NP; p++) for (let l = 0; l < NL; l++) for (let k = 0; k < NW; k++) {
      let si = -1; for (let i = 0; i < 3; i++) if (SMP[i][0] === p && smpL(i) === l && SMP[i][2] === k) si = i; const m = si >= 0 ? av[si] : all;
      _c.copy(cD).lerp(cW, clamp((m - 8) / (s.fsp - 8), 0, 1)); bdIM.setColorAt(ib++, _c);
    }
    if (bdIM.instanceColor) bdIM.instanceColor.needsUpdate = true;
  }
  function draw() {
    const s = spOf(P.sp), th = +P.th, mx = Math.max(40, ...bs.map((b) => b.m0)) + 5;
    scr.set((c, W, H) => {
      txt(c, `${PHN[ph]} · ${nf(t, 1)} ц · ${s.n} ${th} мм`, 18, 26, { f: F(26), c: "#e2e8f0", mw: W - 36 });
      txt(c, `T_db ${nf(Td, 1)}° · T_wb ${nf(Td - dep, 1)}° · RH ${Math.round(rh * 100)} % · EMC ${nf(E, 1)} %`, 18, 60, { f: F(22, 600), c: "#93c5fd", mw: W - 36 });
      const ser = bs.map((b, i) => ({ pts: Array.from({ length: N }, (_, j) => [(j + 0.5) / N * th / 2, b.m[j]]), c: SC[i] }));
      mini(c, 18, 84, W - 36, H - 150, ser, [0, th / 2], [0, mx], { xl: "гадаргуу → төв, мм", yl: "MC, %", hl: [{ y: E, c: "#f97316" }, { y: s.fsp, c: "#64748b" }] });
      const r = Math.max(...bs.map((b) => b.s0 / b.ft)), bw = W - 36; c.fillStyle = "#1e293b"; c.fillRect(18, H - 52, bw, 26);
      c.fillStyle = r > 1 ? "#ef4444" : r > 0.7 ? "#f59e0b" : "#22c55e"; c.fillRect(18, H - 52, bw * clamp(Math.max(0, r) / 1.5, 0, 1), 26);
      txt(c, `σ_s / f_t90 = ${nf(r, 2)}`, 28, H - 39, { f: F(19), c: "#f8fafc" });
    });
  }
  const I = {
    title: "Модны хатаах камер: EMC, хатаалтын хуваарь, зузааны дагуух чийгийн градиент ба агшилтын хүчдэл",
    goal: "Нойтон банзыг конвекцийн хатаах камерт <b>хуурай/нойтон термометрийн</b> хуваариар хатааж, агаарын <b>RH ба тэнцвэрт чийг EMC</b>-ийг тооцох; гурван дээжийн банзны <b>зузааны дагуух чийгийн профиль</b>, гадаргын <b>суналтын хүчдэл σ<sub>s</sub>/f<sub>t,90</sub></b>-ийг хянаж ан цав гаргахгүй байх; <b>тэнцвэржүүлэх, нөхцөлжүүлэх</b> үе шатаар градиент ба хатуурсан бүрхүүлийг (case hardening) арилгаж, <b>EN 14298</b>, <b>EN 14464</b>-өөр хатаалтын чанарыг үнэлэх.",
    kit: ["Конвекцийн хатаах камер: реверсив сэнс, уурын халаагч, салхивч, усан шүршигч", "Психрометр (хуурай ба нойтон термометр), удирдлагын PLC", "Дээжийн банзанд суулгасан электрод (чийгийн мэдрэгч) ×3", "Дэвсгэр (sticker) 25 мм, банзан овоолго 2 багц", "Хумсны тестийн хөрөө, жин, хатаах шүүгээ (103 °C)"],
    theory: "<p><b>RH:</b> e = e<sub>s</sub>(T<sub>w</sub>) − A·p·(T<sub>d</sub> − T<sub>w</sub>), A = 6.62·10⁻⁴ K⁻¹; RH = e/e<sub>s</sub>(T<sub>d</sub>). <b>EMC</b> (Hailwood–Horrobin): EMC = 1800/W·[Kh/(1 − Kh) + (K₁Kh + 2K₁K₂K²h²)/(1 + K₁Kh + K₁K₂K²h²)], W, K, K₁, K₂ — T-ийн олон гишүүнт (FPL Wood Handbook).</p>" +
      "<p><b>Чийгийн шилжилт:</b> ∂M/∂t = ∂/∂x(D·∂M/∂x); D = D₀·exp(−E<sub>a</sub>/R·(1/T − 1/333))·exp(0.05(M − FSP)), FSP-ээс дээш капилляр урсгалаар ≈ 4 дахин хурдан; гадаргуу: J = β(v)·(M₀ − EMC). Хатаах хугацаа зузааны ≈ квадратаар өснө.</p>" +
      "<p><b>Агшилт ба хүчдэл:</b> ε = α<sub>t</sub>·(FSP − M), α<sub>t</sub> = β<sub>t</sub>/FSP; σ<sub>i</sub> = E<sub>⊥</sub>·(ε<sub>i</sub> − ε<sub>set,i</sub> − ε̄). Эхэндээ гадаргуу суналттай (ан цав, σ<sub>s</sub> &gt; f<sub>t,90</sub>), хожим урвуу — төв суналтад орж дотоод ан цав үүсч болно; механо-сорбцын мөлхөлт dε<sub>set</sub> ∝ σ·|dM| үлдэгдэл «хатуурсан бүрхүүл» үүсгэнэ — нөхцөлжүүлэх (EMC = зорилт + 4 %) нь арилгана.</p>" +
      "<p><b>Хуваарь:</b> хамгийн нойтон дээжийн MC-ээр T<sub>d</sub>, ΔT-г шатлан нэмнэ; MC<sub>min</sub> ≤ зорилт − 2 % үед тэнцвэржүүлнэ. <b>EN 14298</b> — дундаж чийг, тархалт, градиент; <b>EN 14464</b> — хумсны тест. Коэффициентүүд — сургалтын утга.</p>",
    safety: "Камерт 60–95 °C, ханасан уур — ажиллаж байхад орохгүй; хаалгыг унтрааж хөргөсний дараа, түгжээг (lock-out) тавьж нээнэ; уурын хоолой, халаагчид хүрэхгүй; сэнсний хамгаалалт; овоолгын тогтворжилт, сэрээт өргөгчийн зам.",
    steps: ["Төрөл, зузаан, анхны чийгийг тохируулж, дээжийн банзанд электрод суулгана", "Халаалт (өндөр RH) хийж хатаалтын хуваарийг эхлүүлнэ", "Хамгийн хуурай дээж зорилт − 2 %-д хүрмэгц тэнцвэржүүлнэ", "Нөхцөлжүүлэлтээр гадаргын хүчдэлийг сулруулна", "Хумсны тест, EN 14298-аар чанарыг үнэлнэ"],
    params: [
      { k: "sp", n: "Модны төрөл", opts: spOpts(["pine", "larch", "spruce", "cedar", "birch"]), v: "pine" },
      { k: "th", n: "Банзны зузаан", u: "мм", min: 25, max: 75, step: 5, v: 30 },
      { k: "mc0", n: "Анхны чийг", u: "%", min: 30, max: 120, step: 5, v: 90 },
      { k: "tgt", n: "Зорилтот чийг", u: "%", min: 6, max: 16, step: 1, v: 10 },
      { k: "sch", n: "Хатаалтын хуваарь", opts: [["mild", "Зөөлөн (T − 8 °C, ΔT × 0.6)"], ["std", "Стандарт T/ΔT хуваарь"], ["aggr", "Хурдасгасан (T + 10 °C, ΔT × 1.4)"], ["man", "Гар удирдлага (T_db, ΔT)"]], v: "std" },
      { k: "tdb", n: "Гар: хуурай термометр T_db", u: "°C", min: 40, max: 95, step: 1, v: 65 },
      { k: "dep", n: "Гар: нойтон термометрийн зөрүү ΔT", u: "°C", min: 2, max: 35, step: 1, v: 8 },
      { k: "v", n: "Овоолгоор дамжих агаарын хурд", u: "м/с", min: 1, max: 4, step: 0.5, v: 2.5 },
      { k: "cond", n: "Нөхцөлжүүлэлт (conditioning)", bool: true, v: true },
      { k: "spd", n: "Симуляцын хурд", u: "ц/с", min: 2, max: 48, step: 2, v: 12 },
    ],
    actions: [{ k: "run", n: "Хатаалт эхлүүлэх", pri: true, icon: "play" }, { k: "fast", n: "Дуусах хүртэл шууд", icon: "zap" }, { k: "prong", n: "Хумсны тест (EN 14464)", icon: "search" }, { k: "new", n: "Шинэ ачаалал", icon: "shuffle" }],
    chart: { x: "t, цаг", y: "Чийг, %", type: "line", series: [{ n: "Хамгийн нойтон дээж (дундаж)", c: "#2563eb" }, { n: "Хамгийн хуурай дээж", c: "#16a34a" }, { n: "Дээж 1 — гадаргуу", c: "#f59e0b" }, { n: "Дээж 1 — төв", c: "#7c3aed" }, { n: "EMC", c: "#e11d48" }] },
    cols: ["t, ц", "Үе шат", "T_db, °C", "T_wb, °C", "RH, %", "EMC, %", "MC дундаж, %", "Гадаргуу, %", "Төв, %", "σ_s/f_t90"],
    view: { pos: [0.2, 7.0, 13.6], target: [-0.6, 2.0, 0] },
    reset() { seed = newSeed(); init(); layStack(); X.plotClear(); X.clearRows(); X.result(null); X.act("run", { n: "Хатаалт эхлүүлэх", on: false, icon: "play" }); },
    onParam(k) {
      if (k === "sp" || k === "th" || k === "mc0") { init(); layStack(); X.plotClear(); X.clearRows(); X.result(null); X.act("run", { n: "Хатаалт эхлүүлэх", on: false, icon: "play" }); X.step(0); }
      else if (ph !== "idle" && ph !== "done") setAir();
      dirty = true;
    },
    onAction(k) {
      if (k === "run") {
        if (ph === "done") { X.note("Хатаалт дууссан — «Шинэ ачаалал»", true); return; }
        if (ph === "idle") { go("heat"); X.step(0); }
        run = !run; X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", on: run, icon: run ? "pause" : "play" });
      } else if (k === "fast") {
        if (ph === "done") { X.note("Хатаалт аль хэдийн дууссан", true); return; }
        if (ph === "idle") { go("heat"); X.step(0); }
        run = true; let n = 0; while (run && n++ < 7000) adv(0.25); colorStack();
      } else if (k === "prong") {
        if (ph === "idle") { X.note("Хатаалт эхлээгүй байна", true); return; }
        prong = prongOf(); X.result(`<b>Хумсны тест (EN 14464):</b> дээж 1-ээс ${+P.th} мм зузаан хөндлөн зүсмэл авч, төвийг нь сугалж хоёр хумс үлдээв — 24 цагийн дараа хумсны үзүүрийн ${prong >= 0 ? "ойртолт" : "зөрүү"} ≈ <b>${nf(prong, 1)} мм</b>. ${prong <= 1 ? "Хатуурсан бүрхүүл бараг алга." : prong <= 3 ? "Бага зэргийн хатуурсан бүрхүүл — хүлцэх." : "Хатуурсан бүрхүүл их — нөхцөлжүүлэлт шаардлагатай; хөрөөдөхөд банз мушгирна."}${ph !== "done" ? " (Явцын дундах шалгалт.)" : ""}`); X.step(4);
      } else if (k === "new") I.reset();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run) adv(dt * +P.spd);
      const fs = ph === "idle" || ph === "done" ? 0 : +P.v * 9;
      for (let f = 0; f < 3; f++) { fans[f].rotation.z += fs * dt * (f % 2 ? -1 : 1); for (let b = 0; b < 4; b++) put(blades, f * 4 + b, fans[f].position.x, 4.15, -0.1, 1, 1, 1, 0, 0, fans[f].rotation.z + b * Math.PI / 2); }
      blades.instanceMatrix.needsUpdate = true;
      coilM.emissiveIntensity = ph === "heat" || ph === "dry" || ph === "eq" || ph === "cond" ? clamp((Td - 30) / 60, 0.1, 1) * 1.6 : 0;
      vents.forEach((v) => (v.rotation.x = -vent * 0.9));
      const sp = ph === "heat" || ph === "cond"; steam.visible = sp;
      if (sp) { for (let i = 0; i < stm; i++) { stA[i * 3 + 1] -= dt * 0.6; if (stA[i * 3 + 1] < 2.8) stA[i * 3 + 1] = 4.6; } stG.attributes.position.needsUpdate = true; }
      if (dirty && g5(dt)) colorStack();
      if (dirty && g10(dt)) { dirty = false; draw(); psy.scr?.set([`${nf(Td, 1)}°`, `${nf(Td - dep, 1)}°`]); }
    },
    read() {
      const av = avAll(), r = Math.max(...bs.map((b) => b.s0 / b.ft));
      return [["Үе шат / хугацаа", `${PHN[ph]} / ${nf(t, 1)}`, "ц"], ["T_db / T_wb", `${nf(Td, 1)} / ${nf(Td - dep, 1)}`, "°C"], ["RH / EMC", `${Math.round(rh * 100)} / ${nf(E, 1)}`, "%"],
        ["MC дээж 1/2/3", av.map((v) => nf(v, 1)).join(" / "), "%"], ["Градиент (төв − гадаргуу)", nf(bs[0].m[N - 1] - bs[0].m[0], 1), "%"], ["σ_s / f_t90", nf(r, 2)], ["Ан цав (гадаргуу / дотоод)", `${bs.filter((b) => b.chk).length} / ${bs.filter((b) => b.hc).length}`]];
    },
    busy: () => run,
    snap: () => ({ seed, t: +t.toFixed(3), ph, run, phT: +phT.toFixed(3), maxR: +maxR.toFixed(3), N, pg: Number.isFinite(prong) ? +prong.toFixed(2) : null, logT, plT,
      b: bs.map((b) => ({ m: Array.from(b.m, (v) => +v.toFixed(3)), s: Array.from(b.set, (v) => +v.toPrecision(5)), m0: +b.m0.toFixed(2), c: b.chk ? 1 : 0, h: b.hc ? 1 : 0 })) }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; init(); layStack(); }
      if (Array.isArray(s.b) && s.b.length === 3 && (s.N | 0) === N && s.b.every((b) => b && Array.isArray(b.m) && b.m.length === N && Array.isArray(b.s) && b.s.length === N)) {
        s.b.forEach((q, i) => { const b = bs[i]; for (let j = 0; j < N; j++) { b.m[j] = num(q.m[j], b.m[j], 1, 250); b.set[j] = num(q.s[j], 0, -0.2, 0.2); } b.m0 = num(q.m0, b.m0, 1, 250); b.chk = !!q.c; b.hc = !!q.h; });
      }
      t = num(s.t, t, 0, 2000); phT = num(s.phT, 0, 0, 2000); maxR = num(s.maxR, 0, -10, 100); logT = num(s.logT, 0, 0, 2000); plT = num(s.plT, 0, 0, 2000); dry0 = mean(bs.map((b) => b.m0));
      ph = own(PHN, s.ph) ? s.ph : "idle"; run = !!s.run && ph !== "done" && ph !== "idle"; prong = s.pg == null ? NaN : num(s.pg, 0, 0, 100); setAir();
      X.act("run", ph === "done" ? { n: "Дууссан", on: false, icon: "check" } : { n: run ? "Түр зогсоох" : ph === "idle" ? "Хатаалт эхлүүлэх" : "Үргэлжлүүлэх", on: run, icon: run ? "pause" : "play" });
      dirty = true;
    },
    dispose() { B.free(); bladeG.dispose(); },
  };
  return I;
};

/* ======================= saw — тууз хөрөөгөөр гуалин хөрөөдөх: схем, BOF, гарц, тэжээлийн хурд ======================= */
M.saw = (X) => {
  const P = X.p, B = bag(), K = 0.002, LG = 4000, VC = 47, PT = 45, AG = 0.45 * PT * PT, PM = 110e3, VRET = 2500, TSET = 2.5, TTURN = 4, ZB = 0.4, YC = 2.4, NPC = 48;
  const WSTD = [75, 100, 125, 150, 175, 200, 225, 250, 275, 300];
  const stdW = (w) => { let r = 0; for (const s of WSTD) if (w >= s + 4) r = s; return r; }; // ногоон хэмжээнд 4 мм нэмэгдэл
  const PATN = { live: "Дамжуулан (live sawing)", cant: "Брус + хажуугийн банз (cant)", quarter: "Радиал (quarter sawing)" };
  const price = (w, ang) => (w < 100 ? 450e3 : w < 150 ? 550e3 : 650e3) * (ang >= 45 ? 1.2 : 1); // ₮/м³ (сургалтын)
  let seed = 1, logN = 0, pl = null, st = "idle", ci = 0, cph = "", cx = -1, rot = 0, rotT = 0, nPc = 0, dirty = true, scanned = false, sweep = [], res = null;
  const bnd = { zt: 1e4, zb: -1e4, yt: 1e4, yb: -1e4 }, g10 = gate(10);
  const geo = () => { const sed = +P.sed * 10, led = sed + +P.tp * LG / 100; return { R: sed / 2, Rm: (sed + led) / 4, sed, led, V: Math.PI / 8 * (sed * sed + led * led) * LG / 1e9 }; };
  // хөрөөдөх схем: банз [{y0,y1,z0,z1,t,w,ang}], зүсэлт [{f: нүүр 0..3 (+z, −z, +y, −y) эсвэл 4 (брус), c: байрлал, H: гүн, pc: банзны индекс | −1}]
  function plan(s) {
    const { R, Rm } = geo(), tg = +P.th + 3, kf = +P.kf, p = tg + kf, bd = [], cuts = [], ch = (r, x) => 2 * Math.sqrt(Math.max(0, r * r - x * x));
    const add = (y0, y1, z0, z1, w) => { const yc = (y0 + y1) / 2, zc = (z0 + z1) / 2, zf = z1 - z0 < y1 - y0; bd.push({ y0, y1, z0, z1, t: tg, w, ang: Math.atan2(zf ? Math.abs(yc) : Math.abs(zc), zf ? Math.abs(zc) : Math.abs(yc)) * 180 / Math.PI }); return bd.length - 1; };
    if (P.pat === "live") {
      const L = []; for (let j = -30; j <= 30; j++) { const z0 = s + j * p - tg / 2, z1 = z0 + tg, w = stdW(ch(R, Math.max(Math.abs(z0), Math.abs(z1)))); if (w >= 75) L.push([z0, z1, w]); }
      L.sort((a, b) => b[0] - a[0]); if (L.length) cuts.push({ f: 0, c: L[0][1] + kf / 2, pc: -1 });
      for (const [z0, z1, w] of L) cuts.push({ f: 0, c: z0 - kf / 2, pc: add(-w / 2, w / 2, z0, z1, w) });
      cuts.forEach((c) => (c.H = ch(Rm, c.c)));
    } else if (P.pat === "cant") {
      let best = null;
      for (let nC = 1; nC <= 16; nC++) {
        const Hc = nC * tg + (nC - 1) * kf, Wc = stdW(ch(R, Math.max(Math.abs(s + Hc / 2), Math.abs(s - Hc / 2)))); if (Wc < 100) break;
        const side = (lo, lim) => { const o = []; let a = lo; for (let j = 0; j < 20; j++) { const b = a + tg, w = Math.min(stdW(ch(R, b)), lim); if (w < 75) break; o.push([a, b, w]); a = b + kf; } return o; };
        const top = side(s + Hc / 2 + kf, Wc), bot = side(-(s - Hc / 2 - kf), Wc), lr = side(Wc / 2 + kf, Hc);
        const v = nC * Wc + [...top, ...bot].reduce((a, q) => a + q[2], 0) + 2 * lr.reduce((a, q) => a + q[2], 0);
        if (!best || v > best.v) best = { v, nC, Hc, Wc, top, bot, lr };
      }
      if (best) {
        const { nC, Hc, Wc, top, bot, lr } = best;
        cuts.push({ f: 0, c: (top.length ? top[top.length - 1][1] : s + Hc / 2) + kf / 2, pc: -1 });
        for (let i = top.length - 1; i >= 0; i--) { const [a, b, w] = top[i]; cuts.push({ f: 0, c: a - kf / 2, pc: add(-w / 2, w / 2, a, b, w) }); }
        cuts.push({ f: 1, c: (bot.length ? bot[bot.length - 1][1] : -(s - Hc / 2)) + kf / 2, pc: -1 });
        for (let i = bot.length - 1; i >= 0; i--) { const [a, b, w] = bot[i]; cuts.push({ f: 1, c: a - kf / 2, pc: add(-w / 2, w / 2, -b, -a, w) }); }
        for (const f of [2, 3]) { const sg = f === 2 ? 1 : -1; cuts.push({ f, c: (lr.length ? lr[lr.length - 1][1] : Wc / 2) + kf / 2, pc: -1 });
          for (let i = lr.length - 1; i >= 0; i--) { const [a, b, w] = lr[i]; cuts.push({ f, c: a - kf / 2, pc: add(sg > 0 ? a : -b, sg > 0 ? b : -a, s - w / 2, s + w / 2, w) }); } }
        for (let j = 0; j < nC; j++) { const z1 = s + Hc / 2 - j * p, z0 = z1 - tg, ix = add(-Wc / 2, Wc / 2, z0, z1, Wc); if (j < nC - 1) cuts.push({ f: 4, c: z0 - kf / 2, pc: ix, H: Wc }); else bd[ix].last = 1; }
        cuts.forEach((c) => { if (c.H == null) c.H = c.f < 2 ? Math.min(ch(Rm, c.c), 2 * Rm) : Math.min(ch(Rm, c.c), Hc); });
      }
    } else {
      cuts.push({ f: 0, c: 0, pc: -1, H: 2 * Rm }); cuts.push({ f: 2, c: 0, pc: -1, H: Rm }); cuts.push({ f: 2, c: 0, pc: -1, H: Rm });
      for (const [sy, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        let a = kf / 2; for (let j = 0; j < 20; j++) { const b = a + tg, w = stdW(Math.sqrt(Math.max(0, R * R - b * b)) - kf / 2); if (w < 75) break;
          cuts.push({ f: 0, c: a - kf / 2, pc: add(sy > 0 ? kf / 2 : -kf / 2 - w, sy > 0 ? kf / 2 + w : -kf / 2, sz > 0 ? a : -b, sz > 0 ? b : -a, w), H: Math.sqrt(Math.max(0, Rm * Rm - b * b)) }); a = b + kf; }
      }
    }
    const { V } = geo(), vb = bd.reduce((a, b) => a + b.t * b.w * LG / 1e9, 0), vn = bd.reduce((a, b) => a + +P.th * b.w * LG / 1e9, 0), val = bd.reduce((a, b) => a + price(b.w, b.ang) * b.t * b.w * LG / 1e9, 0);
    return { s, bd, cuts, V, vb, vn, Y: vb / V * 100, LRF: 12 * vn / V, val, qs: bd.filter((b) => b.ang >= 45).length };
  }
  // зүсэлт бүрийн хурд: шүдний хазалт b = v·p/v_c, GFI = b·H/A_g, чадал P = e_c·kerf·H·v
  const ec = () => (spOf(P.sp).hard ? 0.075 : 0.055) * (P.frz ? 1.4 : 1); // Ж/мм³ (сургалтын)
  function feed(H) { const vu = +P.vf * 1000 / 60, va = Math.min(+P.gl * AG * VC * 1000 / (PT * Math.max(H, 1)), PM / (ec() * +P.kf * Math.max(H, 1))); const v = P.fm === "adapt" ? Math.min(2500, va) : vu; return { v, gfi: v * PT / (VC * 1000) * H / AG, pw: ec() * +P.kf * H * v, va }; }
  function cycle(pp) { let tt = 0, gmx = 0, pmx = 0, over = 0, trip = 0, lf = -1; for (const c of pp.cuts) { const f = feed(c.H); const pw = Math.min(f.pw, PM), v = f.pw > PM ? PM / (ec() * +P.kf * c.H) : f.v; if (f.pw > PM) trip++; if (f.gfi > +P.gl) over++; gmx = Math.max(gmx, f.gfi); pmx = Math.max(pmx, pw);
      tt += LG / v + LG / VRET + TSET + (c.f !== lf && lf >= 0 ? TTURN : 0); lf = c.f; } return { tt, gmx, pmx, over, trip }; }
  function replan() { pl = plan(+P.off); sweep = []; for (let s = -25; s <= 25; s += 1) { const q = plan(s); sweep.push([s, q.Y, q.val / Math.max(1, q.V * 650e3) * 100]); } X.plotSet(0, sweep.map((r) => [r[0], r[1]])); X.plotSet(1, sweep.map((r) => [r[0], r[2]])); dirty = true; }

  /* ---- 3D: тууз хөрөөний машин, тэргэнцэр, гуалин (clipping), гаргах ширээ — rig-ийг 180° эргүүлж тэргэнцрийг урд талд харуулна ---- */
  const rig = new T.Group(); rig.rotation.y = Math.PI; X.g.add(rig); const ra = (o, x, y, z) => { o.position.set(x, y, z); rig.add(o); return o; };
  ra(X.rbox(15.6, 0.3, 1.4, 0.05, "#3f3f46", { m: 0.4 }), 0, 0, -0.9);
  for (const z of [-1.4, -0.4]) ra(rod(X, 0.05, 15.2, "#a1a1aa", "x"), 0, 0.34, z);
  const car = new T.Group(); rig.add(car); car.add(X.box(3.2, 0.3, 1.2, "#b45309", { m: 0.3 }));
  car.children[0].position.set(0, 0.36, -0.9); const knees = [-1.2, 1.2].map((x) => { const k = X.box(0.25, 1.9, 0.3, "#78350f", { m: 0.3 }); k.position.set(x, 0.66, -0.9); car.add(k); return k; });
  X.tag(car.children[0], "Тэргэнцэр (carriage) — гуалиныг хөрөөгөөр дамжуулна; өвдөг (knee) setworks-ээр шилжинэ");
  ra(X.box(0.6, 6.4, 0.6, "#1f2937", { m: 0.5 }), 0.6, 0, ZB + 1.0);
  const wTop = ra(rod(X, 0.95, 0.14, "#64748b", "x", { m: 0.7 }), -0.1, 5.3, ZB + 0.95); ra(rod(X, 0.95, 0.14, "#64748b", "x", { m: 0.7 }), -0.1, 1.0, ZB + 0.95);
  const bladeM = X.mat("#e5e7eb", { m: 0.95, r: 0.15 }); ra(X.box(0.16, 4.3, 0.012, bladeM), -0.1, 1.0, ZB); ra(X.box(0.16, 4.3, 0.012, bladeM), -0.1, 1.0, ZB + 1.9);
  ra(X.box(0.3, 0.3, 0.25, "#0f766e", { m: 0.5 }), -0.1, 3.6, ZB); X.tag(wTop, "Тууз хөрөөний дугуй Ø1.5 м, v_c = 47 м/с; шүдний алхам 45 мм");
  const cp = [0, 1, 2, 3].map(() => new T.Plane(new T.Vector3(0, 0, -1), 1e4));
  const [bcv, bcx] = canvas(256, 128); bcx.fillStyle = "#4a3222"; bcx.fillRect(0, 0, 256, 128); const br = rng(3); for (let i = 0; i < 90; i++) { bcx.fillStyle = br() < 0.5 ? "#2e1f14" : "#6b4a33"; bcx.fillRect(br() * 256, br() * 128, 2 + br() * 40, 1 + br() * 3); }
  const barkM = B(new T.MeshStandardMaterial({ map: B(ctex(bcv)), roughness: 0.95, clippingPlanes: cp, clipShadows: true }));
  const coreM = B(new T.MeshStandardMaterial({ color: X.col("#e6c08a"), roughness: 0.8, side: T.BackSide, clippingPlanes: cp }));
  const logG = new T.Group(); rig.add(logG); let logMs = [];
  const pcIM = imesh(X, new T.BoxGeometry(1, 1, 1), B(new T.MeshStandardMaterial({ roughness: 0.8 })), NPC, rig); for (let i = 0; i < NPC; i++) hide(pcIM, i);
  ra(X.box(7.2, 0.5, 1.6, "#52525b", { m: 0.3 }), 3.8, 0, ZB + 2.9); X.tag(pcIM, "Гаргах ширээ: банз (цайвар) ба хавтгай/зах (холтостой)");
  const { g: sg, scr } = stand(X, 5.0, 2.8, 2.4, { px: 900 }); X.add(sg, 4.9, 0, -0.6, -0.25);
  const cB = X.col("#ead2a4"), cS = X.col("#5b3a26"), cQ = X.col("#f5deb3");
  function buildLog() {
    for (const m of logMs) { logG.remove(m); m.geometry.dispose(); } const { R, led } = geo(), r0 = R * K, r1 = led / 2 * K, L = LG * K;
    const g1 = new T.CylinderGeometry(r0, r1, L, 36, 1, false); g1.rotateZ(-Math.PI / 2); const g2 = new T.CylinderGeometry(r0 * 0.96, r1 * 0.96, L * 0.998, 36, 1, false); g2.rotateZ(-Math.PI / 2);
    logMs = [new T.Mesh(g1, barkM), new T.Mesh(g2, coreM)]; logMs.forEach((m) => logG.add(m)); X.tag(logMs[0], "Гуалин: SED (нарийн үзүүр), шовгор, Smalian эзэлхүүн");
  }
  function resetCut() { bnd.zt = 1e4; bnd.zb = -1e4; bnd.yt = 1e4; bnd.yb = -1e4; rot = 0; rotT = 0; ci = 0; cx = -1; cph = ""; nPc = 0; for (let i = 0; i < NPC; i++) hide(pcIM, i); pcIM.instanceMatrix.needsUpdate = true; }
  // нүүр f-ийн хөрөө рүү харсан локал тэнхлэг: 0: +z, 1: −z, 2: +y, 3: −y → гуалины эргэлт
  const ROT = [0, Math.PI, Math.PI / 2, -Math.PI / 2], L4 = [[0, -1, 0], [0, 1, 0], [-1, 0, 0], [1, 0, 0]];
  function poseLog() {
    const c = pl && st !== "idle" && ci < pl.cuts.length ? pl.cuts[ci] : null, f = c ? (c.f === 4 ? 0 : c.f) : 0; let cut = geo().R + 40;
    if (c) cut = c.c; else if (pl) { cut = 40; for (const b of pl.bd) cut = Math.max(cut, b.z1 + 40); }
    const th = ROT[f], zc = ZB - (cut + (cph === "turn" ? 60 : 0)) * K, x = st === "idle" || st === "done" ? -4.6 : lerp(-4.6, 4.6, clamp(cx, 0, 1)), kz = zc - geo().R * K - 0.15;
    logG.position.set(x, YC, zc); logG.rotation.x = lerp(logG.rotation.x, th, rotT > 0 ? 0.2 : 1); car.position.x = x; knees[0].position.z = knees[1].position.z = kz;
    // локал хязгаар → rig хавтгай (хадгалах тал: n·p + d ≥ 0) → дэлхий (rig y-ээр 180°: n_x, n_z тэмдэг солигдоно)
    const cs = Math.cos(logG.rotation.x), sn = Math.sin(logG.rotation.x); L4[0][2] = bnd.zt; L4[1][2] = -bnd.zb; L4[2][2] = bnd.yt; L4[3][2] = -bnd.yb;
    for (let i = 0; i < 4; i++) { const [ny, nz, d] = L4[i], wy = ny * cs - nz * sn, wz = ny * sn + nz * cs; cp[i].normal.set(0, wy, -wz); cp[i].constant = d * K - (wy * YC + wz * zc); }
  }
  function applyCut(c) {
    if (c.f === 0 || c.f === 4) bnd.zt = Math.min(bnd.zt, c.c); else if (c.f === 1) bnd.zb = Math.max(bnd.zb, -c.c); else if (c.f === 2) bnd.yt = Math.min(bnd.yt, c.c); else bnd.yb = Math.max(bnd.yb, -c.c);
    const b = c.pc >= 0 ? pl.bd[c.pc] : null, i = nPc++; if (i >= NPC) return;
    const col = i % 12, lay = (i / 12) | 0, w = b ? b.w * K : 0.12, t = b ? b.t * K : 0.1;
    put(pcIM, i, 0.6 + col * 0.55 + 0.25, 0.5 + lay * 0.12 + t / 2, ZB + 2.9, 0.48, t, Math.max(w, 0.1)); pcIM.setColorAt(i, b ? (b.ang >= 45 ? cQ : cB) : cS);
    if (b && b.last) { const j = nPc++; if (j < NPC) { put(pcIM, j, 0.6 + (j % 12) * 0.55 + 0.25, 0.5 + ((j / 12) | 0) * 0.12 + t / 2, ZB + 2.9, 0.48, t, w); pcIM.setColorAt(j, cB); } }
    pcIM.instanceMatrix.needsUpdate = true; if (pcIM.instanceColor) pcIM.instanceColor.needsUpdate = true;
  }
  function finish() {
    st = "done"; const cy = cycle(pl), sh = 8 * 3600 * 0.75 / cy.tt; logN++;
    res = { ...cy, sh }; X.row([logN, +P.sed, PATN[P.pat].split(" (")[0], +P.off, pl.bd.length, nf(pl.Y, 1), nf(pl.LRF, 2), P.fm === "adapt" ? "дасан" : +P.vf, nf(cy.gmx, 2), nf(cy.pmx / 1000, 0), Math.round(cy.tt)]);
    X.step(3); X.act("saw", { n: "Хөрөөдөх", on: false, icon: "play" });
    X.result(`<b>Гуалин ${logN}:</b> ${pl.bd.length} банз, эзлэхүүний гарц <b>${nf(pl.Y, 1)} %</b>, LRF = ${nf(pl.LRF, 2)} бф/фт³, өртгийн гарц ${mnt(pl.val)} (гуалин ${mnt(pl.V * 180e3)}). Мөчлөг ${Math.round(cy.tt)} с (${pl.cuts.length} зүсэлт) → ${nf(sh, 0)} гуалин/ээлж ≈ <b>${nf(sh * pl.V, 1)} м³ гуалин/ээлж</b>. GFI<sub>max</sub> = ${nf(cy.gmx, 2)} (зөвшөөрөх ${+P.gl}), P<sub>max</sub> = ${nf(cy.pmx / 1000, 0)} кВт. ${cy.over ? `<b>${cy.over} зүсэлтэд үртэс хөндийгөөс асгарч</b> хөрөө хазайх (зузааны хэлбэлзэл) эрсдэлтэй — хурдыг бууруул эсвэл «дасан зохицох» горим.` : "Хөндийн дүүргэлт хэвийн."}${cy.trip ? ` ${cy.trip} зүсэлтэд хөдөлгүүрийн чадал хүрэлцсэнгүй — хурд автоматаар буурав.` : ""}`);
  }
  function draw() {
    const { R, led } = geo(), q = pl;
    scr.set((c, W, H) => {
      const cxp = W * 0.3, cyp = H * 0.56, sc = (H * 0.42) / Math.max(led / 2, 150);
      txt(c, `${PATN[P.pat]} · SED ${+P.sed} см · s = ${+P.off} мм`, 18, 26, { f: F(25), c: "#e2e8f0", mw: W - 36 });
      c.strokeStyle = "#a16207"; c.setLineDash([6, 6]); c.lineWidth = 2; c.beginPath(); c.arc(cxp, cyp, led / 2 * sc, 0, TAU); c.stroke(); c.setLineDash([]);
      c.fillStyle = "#3b2a1a"; c.beginPath(); c.arc(cxp, cyp, R * sc, 0, TAU); c.fill(); c.strokeStyle = "#6b4a2f"; c.lineWidth = 1; for (let r = 12; r < R; r += 14) { c.beginPath(); c.arc(cxp, cyp, r * sc, 0, TAU); c.stroke(); }
      if (q) q.bd.forEach((b, i) => { const done = st !== "idle" && pl.cuts.slice(0, ci).some((cc) => cc.pc === i) || st === "done"; c.fillStyle = b.ang >= 45 ? (done ? "#fde68a" : "rgba(253,230,138,0.55)") : (done ? "#fcd9a8" : "rgba(252,217,168,0.5)"); c.fillRect(cxp + b.y0 * sc, cyp - b.z1 * sc, (b.y1 - b.y0) * sc, (b.z1 - b.z0) * sc); c.strokeStyle = "#78350f"; c.strokeRect(cxp + b.y0 * sc, cyp - b.z1 * sc, (b.y1 - b.y0) * sc, (b.z1 - b.z0) * sc); });
      const x0 = W * 0.6; let y = 76; const cy = q ? cycle(q) : null;
      const L = q ? [["V лог (Smalian)", nf(q.V, 3) + " м³"], ["Банз", q.bd.length + " ш"], ["Гарц", nf(q.Y, 1) + " %"], ["LRF", nf(q.LRF, 2)], ["Радиал ≥ 45°", q.qs + " ш"], ["Зүсэлт", q.cuts.length], ["Мөчлөг", Math.round(cy.tt) + " с"], ["GFI max", nf(cy.gmx, 2)], ["P max", nf(cy.pmx / 1000, 0) + " кВт"]] : [];
      for (const [a, b] of L) { txt(c, a, x0, y, { f: F(20, 600), c: "#94a3b8" }); txt(c, String(b), W - 18, y, { f: F(21), c: "#f8fafc", a: "right" }); y += 32; }
      if (st === "saw" && q && q.cuts[ci]) { const f = feed(q.cuts[ci].H); txt(c, `Зүсэлт ${ci + 1}/${q.cuts.length}: H ${Math.round(q.cuts[ci].H)} мм · v ${nf(f.v * 60 / 1000, 0)} м/мин · GFI ${nf(f.gfi, 2)}`, 18, H - 22, { f: F(20), c: f.gfi > +P.gl ? "#f87171" : "#86efac", mw: W - 36 }); }
    });
  }
  const I = {
    title: "Гуалин хөрөөдөх технологи: хөрөөдөх схем, BOF, материалын гарц ба тууз хөрөөний тэжээлийн хурд",
    goal: "Гуалиныг 3D скандаж <b>SED, шовгор, Smalian эзэлхүүн</b>-ийг тодорхойлж, <b>дамжуулан, брус + хажуугийн банз, радиал</b> схемээр банзны байрлалыг төлөвлөх; хөрөөний <b>зүслэгийн өргөн (kerf)</b>, банзны зузаан, <b>шилжүүлэлт (BOF)</b>-ийн гарц ба өртөгт үзүүлэх нөлөөг харьцуулах; зүсэлт бүрийн гүнээр <b>шүдний хазалт, GFI, хөрөөдөх чадал</b>-ыг тооцож тэжээлийн хурдыг хязгаарлан мөчлөг, ээлжийн бүтээмжийг гаргах.",
    kit: ["Тууз хөрөөний толгой машин (headrig) Ø1.5 м дугуй, 110 кВт", "Setworks бүхий тэргэнцэр, гуалин эргүүлэгч", "Гуалины 3D сканнер (SED, LED, шовгор)", "Ирмэглэгч (edger), шүргэгч хөрөө", "Банзны хэмжүүр, штангенциркуль"],
    theory: "<p><b>Гуалины эзэлхүүн (Smalian):</b> V = (A<sub>1</sub> + A<sub>2</sub>)/2·L; банзыг нарийн үзүүрийн тойрогт (SED) багтаана — шовгорын хэсэг хавтгай/захад орно.</p>" +
      "<p><b>Гарц:</b> Y = ΣV<sub>банз</sub>/V<sub>гуалин</sub>; LRF = 12·V<sub>нэрлэсэн</sub>/V<sub>гуалин</sub> (бф/фт³). Банзны өргөн — стандарт цуваа (75…300 мм) руу доош тоймлогдоно; зүслэг бүр kerf-ийн хэмжээгээр үртэс болно. BOF — эхний зүсэлтийн байрлалыг шилжүүлж хамгийн их гарцыг олох.</p>" +
      "<p><b>Тууз хөрөө:</b> шүдний хазалт b = v<sub>f</sub>·p/v<sub>c</sub>; хөндийн дүүргэлт <b>GFI = b·H/A<sub>g</sub></b> (H — зүсэлтийн гүн, A<sub>g</sub> ≈ 0.45p²) ≤ 0.5–0.7 байх ёстой, эс тэгвээс үртэс асгарч хөрөө «могойлно»; чадал P = e<sub>c</sub>·kerf·H·v<sub>f</sub> (e<sub>c</sub> ≈ 0.055 Ж/мм³ шилмүүст, хөлдүү модонд × 1.4 — сургалтын). v<sub>f,max</sub> = min(GFI<sub>max</sub>·A<sub>g</sub>·v<sub>c</sub>/(p·H), P<sub>m</sub>/(e<sub>c</sub>·kerf·H)).</p>" +
      "<p><b>Мөчлөг:</b> Σ(L/v<sub>f</sub> + L/v<sub>буцах</sub> + setworks) + эргүүлэлт; радиал банз (цагирагийн өнцөг ≥ 45°) агшилт, мушгиралт бага тул үнэтэй.</p>",
    safety: "Хөрөөний дугуйны хамгаалалт хаалттай, тууз хагарвал тусгаарлах; тэргэнцрийн замд хүн зогсохгүй; хөлдүү, металл агуулсан гуалиныг металл илрүүлэгчээр шалгана; дуу чимээ > 85 дБ — чихэвч; хөрөө солих үед LOTO.",
    steps: ["Гуалиныг скандаж SED, LED, шовгор, эзэлхүүнийг тодорхойлно", "Хөрөөдөх схем, банзны зузаан, kerf-ийг сонгоно", "BOF — шилжүүлэлтийг оновчилж гарцыг нэмэгдүүлнэ", "Хөрөөдөж зүсэлт бүрийн GFI, чадал, мөчлөгийг шалгана", "Хэд хэдэн гуалинаар гарц ба бүтээмжийг харьцуулна"],
    params: [
      { k: "sp", n: "Модны төрөл", opts: spOpts(["pine", "larch", "spruce", "cedar", "birch"]), v: "pine" },
      { k: "sed", n: "Нарийн үзүүрийн диаметр SED", u: "см", min: 16, max: 60, step: 1, v: 32 },
      { k: "tp", n: "Шовгор", u: "см/м", min: 0.4, max: 1.6, step: 0.1, v: 0.9 },
      { k: "pat", n: "Хөрөөдөх схем", opts: Object.entries(PATN), v: "cant" },
      { k: "th", n: "Банзны нэрлэсэн зузаан", opts: [["25", "25 мм"], ["32", "32 мм"], ["40", "40 мм"], ["50", "50 мм"]], v: "32" },
      { k: "kf", n: "Зүслэгийн өргөн (kerf)", u: "мм", min: 2, max: 5, step: 0.2, v: 3.2 },
      { k: "off", n: "Шилжүүлэлт s (BOF)", u: "мм", min: -25, max: 25, step: 1, v: 0 },
      { k: "fm", n: "Тэжээлийн горим", opts: [["const", "Тогтмол хурд"], ["adapt", "Дасан зохицох (GFI, чадлаар)"]], v: "const" },
      { k: "vf", n: "Тэжээлийн хурд v_f", u: "м/мин", min: 10, max: 120, step: 5, v: 60 },
      { k: "gl", n: "Зөвшөөрөх GFI", min: 0.4, max: 0.8, step: 0.05, v: 0.6 },
      { k: "frz", n: "Хөлдүү мод (−20 °C)", bool: true, v: false },
    ],
    actions: [{ k: "scan", n: "Гуалин скандах", icon: "search" }, { k: "opt", n: "BOF оновчлох", icon: "check" }, { k: "saw", n: "Хөрөөдөх", pri: true, icon: "play" }, { k: "next", n: "Дараагийн гуалин", icon: "shuffle" }],
    chart: { x: "Шилжүүлэлт s, мм", y: "Гарц, %", type: "line", series: [{ n: "Эзлэхүүний гарц, %", c: "#2563eb" }, { n: "Өртгийн гарц, % (650 мян ₮/м³ = 100 %)", c: "#16a34a" }] },
    cols: ["№", "SED, см", "Схем", "s, мм", "Банз, ш", "Гарц, %", "LRF", "v_f, м/мин", "GFI max", "P max, кВт", "Мөчлөг, с"],
    view: { pos: [2.4, 7.2, 13.6], target: [0, 2.4, 0] },
    reset() { seed = newSeed(); logN = 0; st = "idle"; scanned = false; res = null; buildLog(); resetCut(); replan(); X.clearRows(); X.result(null); X.act("saw", { n: "Хөрөөдөх", on: false, icon: "play" }); },
    onParam(k) {
      if (st === "saw") { X.note("Хөрөөдөж байх үед тохиргоо дараагийн гуалинд үйлчилнэ", true); return; }
      if (k === "sed" || k === "tp") { buildLog(); scanned = false; }
      if (st !== "saw") { if (st === "done") { st = "idle"; } resetCut(); replan(); if (k === "pat" || k === "th" || k === "kf") X.step(1); }
      dirty = true;
    },
    onAction(k) {
      if (k === "scan") { const g = geo(); scanned = true; X.step(0); X.result(`<b>3D скан:</b> SED = ${nf(g.sed / 10, 1)} см, LED = ${nf(g.led / 10, 1)} см, L = 4.0 м, шовгор ${+P.tp} см/м → <b>V = π/8·(SED² + LED²)·L = ${nf(g.V, 3)} м³</b> (Smalian). Цилиндр SED-д багтах банзын хамгийн их онолын гарц ≈ ${nf(Math.PI * g.sed * g.sed / 4 * LG / 1e9 / g.V * 100 * 0.64, 0)} %.`); }
      else if (k === "opt") {
        if (st === "saw") { X.note("Хөрөөдөж байна", true); return; }
        let b = sweep[0]; for (const r of sweep) if (r[2] > b[2] + 1e-9 || (Math.abs(r[2] - b[2]) < 1e-9 && Math.abs(r[0]) < Math.abs(b[0]))) b = r;
        X.setParam("off", b[0]); st = "idle"; resetCut(); replan(); X.step(2);
        X.result(`<b>BOF:</b> −25…+25 мм шилжүүлэлтийг 1 мм алхмаар шалгав — өртгөөр хамгийн сайн <b>s = ${b[0]} мм</b>: эзлэхүүний гарц ${nf(b[1], 1)} %, өртгийн гарц ${nf(b[2], 1)} %. Тэг шилжүүлэлтээс ялгаа: ${nf(b[1] - sweep[25][1], 1)} нэгж хувь.`);
      } else if (k === "saw") {
        if (st === "saw") { X.note("Хөрөөдөж байна"); return; }
        if (!pl || !pl.cuts.length) { X.note("Энэ схемд банз гарахгүй — SED эсвэл зузааныг өөрчил", true); return; }
        if (st === "done") { resetCut(); } st = "saw"; ci = 0; cx = 0; cph = "feed"; X.step(1); X.act("saw", { n: "Хөрөөдөж байна…", on: true, icon: "timer" });
      } else if (k === "next") {
        if (st === "saw") { X.note("Хөрөөдөлт дуусаагүй", true); return; }
        const r = rng(seed + logN * 101 + 7); X.setParam("sed", Math.round(clamp(30 + 9 * r.g(), 16, 60))); X.setParam("tp", +clamp(0.9 + 0.25 * r.g(), 0.4, 1.6).toFixed(1));
        st = "idle"; scanned = false; buildLog(); resetCut(); replan(); X.result(null);
      }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (st === "saw" && pl) {
        const c = pl.cuts[ci];
        if (!c) finish();
        else if (cph === "feed") { const f = feed(c.H); cx += dt * Math.max(0.25, f.v / 1000 / 4 * 2.5); if (cx >= 1) { applyCut(c); cph = "ret"; } }
        else if (cph === "ret") { cx -= dt * 2.5; if (cx <= 0) { cx = 0; const nx = pl.cuts[ci + 1]; ci++; if (!nx) finish(); else if ((nx.f === 4 ? 0 : nx.f) !== (c.f === 4 ? 0 : c.f)) { cph = "turn"; rotT = 0.6; } else cph = "feed"; } }
        else if (cph === "turn") { rotT -= dt; if (rotT <= 0) { rotT = 0; cph = "feed"; } }
        dirty = true;
      }
      poseLog();
      if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() {
      const g = geo(), r = [["SED / LED", `${nf(g.sed / 10, 1)} / ${nf(g.led / 10, 1)}`, "см"], ["V гуалин", nf(g.V, 3), "м³"]];
      if (pl) { const cy = cycle(pl); r.push(["Банз / зүсэлт", `${pl.bd.length} / ${pl.cuts.length}`], ["Гарц / LRF", `${nf(pl.Y, 1)} % / ${nf(pl.LRF, 2)}`], ["Мөчлөг", Math.round(cy.tt), "с"], ["Бүтээмж", nf(8 * 3600 * 0.75 / cy.tt * pl.V, 1), "м³/ээлж"]); }
      if (st === "saw" && pl && pl.cuts[ci]) { const f = feed(pl.cuts[ci].H); r.push(["Зүсэлт", `${ci + 1} / ${pl.cuts.length}`], ["H / v_f", `${Math.round(pl.cuts[ci].H)} мм / ${nf(f.v * 0.06, 0)} м/мин`], ["GFI / P", `${nf(f.gfi, 2)} / ${nf(Math.min(f.pw, PM) / 1000, 0)} кВт`]); }
      return r;
    },
    busy: () => st === "saw",
    snap: () => ({ seed, logN, st, ci, cx: +cx.toFixed(3), cph, sc: scanned }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; logN = clamp(s.logN | 0, 0, 1e4); scanned = !!s.sc;
      const nst = oneOf(s.st, ["idle", "saw", "done"], "idle"); if (!pl) replan();
      const nci = clamp(s.ci | 0, 0, pl.cuts.length);
      if (nst === "idle") { if (st !== "idle") { st = "idle"; resetCut(); } }
      else { if (nci < ci || st === "idle") resetCut(); while (ci < nci) { applyCut(pl.cuts[ci]); ci++; } st = nst; cph = oneOf(s.cph, ["feed", "ret", "turn"], "feed"); cx = num(s.cx, 0, 0, 1); if (nst === "done") ci = pl.cuts.length; }
      X.act("saw", st === "saw" ? { n: "Хөрөөдөж байна…", on: true, icon: "timer" } : { n: "Хөрөөдөх", on: false, icon: "play" }); dirty = true;
    },
    dispose() { B.free(); for (const m of logMs) m.geometry.dispose(); },
  };
  return I;
};

/* ======================= cnc — модны CNC фрезер (router): чипийн ачаалал, чадал, багажийн ачаалал, зам ======================= */
M.cnc = (X) => {
  const P = X.p, B = bag(), low = isLow(), SL = 2440, SW = 1220, KS = 0.005, YT = 0.98, NCH = low ? 80 : 220;
  // материал: f_z муж (D = 12 мм-д, мм/шүд), k_c1 (h = 0.1 мм-д, Н/мм²), ширхэгтэй эсэх, ламинат, өнгө — сургалтын (үйлдвэрлэгчийн хүснэгтийн жишгээр)
  const MAT = {
    mdf: { n: "MDF 18 мм", fz: [0.4, 0.6], kc: 40, gr: 0, lam: 0, c: "#c8a77e" }, ply: { n: "Хусан фанер 18 мм", fz: [0.38, 0.55], kc: 45, gr: 0, lam: 1, c: "#e9d3ac" },
    pine: { n: "Нарсан хавтан (бүтэн мод)", fz: [0.38, 0.55], kc: 30, gr: 1, lam: 0, c: "#e8c48d" }, oak: { n: "Царсан хавтан (хатуу мод)", fz: [0.3, 0.45], kc: 55, gr: 1, lam: 0, c: "#b98d5a" },
    pb: { n: "Меламинтай хавтан (ДСП)", fz: [0.4, 0.6], kc: 50, gr: 0, lam: 2, c: "#f1f5f9" },
  };
  const TOOL = { up: "Дээш спираль (up-cut)", down: "Доош спираль (down-cut)", comp: "Нийлмэл (compression)" };
  const PARTS = [["Хажуу", 720, 560], ["Дээд/доод", 764, 560], ["Тавиур", 762, 540], ["Хаалга", 716, 396], ["Шургуулганы урд", 396, 180], ["Ар хана", 780, 700], ["Суурь", 764, 100]];
  let seed = 1, parts = [], path = [], cum = [], plen = 0, st = "idle", sPos = 0, pass = 0, nPass = 1, cutT = 0, ev = null, runs = 0, dirty = true, g10 = gate(10), texDirty = true;
  const m = () => MAT[own(MAT, P.mat) ? P.mat : "mdf"];
  function nest() {
    const r = rng(seed), list = []; for (let i = 0; i < 9; i++) { const q = PARTS[(r() * PARTS.length) | 0]; list.push({ n: q[0], w: q[1], h: q[2] }); }
    list.sort((a, b) => b.h - a.h); parts = []; let x = 15, y = 15, rowH = 0; const g = 12 + 12; // хоорондын зай ≥ D + 12 мм
    for (const p of list) { if (x + p.w > SL - 15) { x = 15; y += rowH + g; rowH = 0; } if (y + p.h > SW - 15) continue; parts.push({ ...p, x, y }); x += p.w + g; rowH = Math.max(rowH, p.h); }
  }
  function mkPath() {
    const D = +P.D, o = D / 2; path = [[0, 0, 1]];
    for (const p of parts) { const x0 = p.x - o, y0 = p.y - o, x1 = p.x + p.w + o, y1 = p.y + p.h + o; path.push([x0, y0, 1], [x0, y0, 0], ...(P.dir === "climb" ? [[x0, y1, 0], [x1, y1, 0], [x1, y0, 0]] : [[x1, y0, 0], [x1, y1, 0], [x0, y1, 0]]), [x0, y0, 0], [x0, y0, 1]); }
    path.push([0, 0, 1]); cum = [0]; plen = 0; for (let i = 1; i < path.length; i++) { plen += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); cum.push(plen); }
  }
  // горимын тооцоо: f_z = v_f/(n·z), v_c = πDn, h_m = f_z·(2/π) (бүтэн ховил), F_c = k_c(h)·a_p·h_m, P = k_c·MRR, σ = 32F·L/(πd³), δ = FL³/(3EI)
  function evalM() {
    const q = m(), D = +P.D, z = +P.z, n = +P.n, vf = +P.vf * 1000, ap = Math.min(+P.ap, 18), fz = vf / (n * z), vc = Math.PI * D * n / 1000, hm = fz * 2 / Math.PI;
    const sc = D / 12, lo = q.fz[0] * sc, hi = q.fz[1] * sc, kc = q.kc * Math.pow(Math.max(hm, 0.01) / 0.1, -0.4), Fc = kc * ap * hm * Math.max(1, z / 2), mrr = ap * D * vf / 60, Pw = kc * mrr / 1e6;
    const Ls = ap + 10, dc = 0.75 * D, sig = 32 * Fc * Ls / (Math.PI * dc ** 3), dl = Fc * Ls ** 3 / (3 * 6e5 * Math.PI * dc ** 4 / 64);
    const burn = (lo / Math.max(fz, 1e-6)) * (vc / 700), tear = fz / hi;
    let edge = 0; if (q.gr && P.dir === "conv") edge += 0.35; if (q.lam === 2 && P.tool !== "comp") edge += 0.5; if (q.lam === 1 && P.tool === "up") edge += 0.3; if (tear > 1) edge += (tear - 1) * 2;
    nPass = Math.max(1, Math.ceil(18 / Math.max(ap, 1)) + (P.onion ? 1 : 0)); const cutL = parts.reduce((a, p) => a + 2 * (p.w + p.h + 2 * D), 0) * nPass, rap = plen - parts.reduce((a, p) => a + 2 * (p.w + p.h + 2 * D), 0);
    const time = cutL / vf * 60 + rap / 60000 * 60 + parts.length * nPass * 2;
    return { fz, vc, hm, lo, hi, kc, Fc, Pw, sig, dl, burn, tear, edge, time, cutL, ok: fz >= lo && fz <= hi && burn < 1.3 && sig < 700 && Pw < 9 && edge < 0.5 };
  }
  const lines = () => { const q = m(), sc = +P.D / 12, z = +P.z, ns = []; for (let n = 8000; n <= 24000; n += 1000) ns.push(n); X.plotSet(0, ns.map((n) => [n, q.fz[0] * sc * z * n / 1000])); X.plotSet(1, ns.map((n) => [n, q.fz[1] * sc * z * n / 1000])); };

  /* ---- 3D: CNC router — ширээ, вакуум хавтан, хөндлөн хүрээ (gantry), шпиндель, хавтан (canvas текстур) ---- */
  const bedW = SL * KS + 0.8, bedD = SW * KS + 0.6;
  X.add(X.box(bedW, 0.75, bedD, "#334155", { m: 0.4 }), 0, 0, 0); X.add(X.box(bedW - 0.2, 0.12, bedD - 0.2, "#a8a29e", { r: 0.9 }), 0, 0.75, 0);
  X.tag(X.g.children[X.g.children.length - 1], "Вакуум ширээ + MDF суурь хавтан (spoilboard)");
  const [scv, sctx] = canvas(1024, 512), sTex = B(ctex(scv)), sheetM = B(new T.MeshStandardMaterial({ map: sTex, roughness: 0.7 }));
  const sheet = new T.Mesh(boxG(SL * KS, 0.09, SW * KS), [X.mat("#d6c3a0"), X.mat("#d6c3a0"), sheetM, X.mat("#d6c3a0"), X.mat("#d6c3a0"), X.mat("#d6c3a0")]); sheet.position.y = 0.87 - 0.0; X.g.add(sheet);
  X.tag(sheet, "Хавтан 2440×1220×18 мм — эд ангийн байрлал (nesting)");
  const gan = new T.Group(); X.g.add(gan);
  for (const z of [-1, 1]) { const c = X.box(0.5, 2.6, 0.4, "#f97316", { m: 0.3 }); c.position.set(0, 0.75, z * (bedD / 2 + 0.25)); gan.add(c); }
  const beam = X.box(0.6, 0.6, bedD + 0.9, "#f97316", { m: 0.3 }); beam.position.set(0, 3.0, 0); gan.add(beam);
  const head = new T.Group(); gan.add(head); const spin = X.cyl(0.32, 0.32, 1.3, "#e5e7eb", { m: 0.6, r: 0.3 }); spin.position.set(0.45, 1.52, 0); head.add(spin);
  const collet = X.cyl(0.12, 0.08, 0.25, "#475569", { m: 0.8 }); collet.position.set(0.45, 1.3, 0); head.add(collet);
  const bit = X.cyl(0.03, 0.03, 0.4, "#cbd5e1", { m: 0.9, r: 0.2 }); bit.position.set(0.45, 0.92, 0); head.add(bit);
  X.tag(spin, "Шпиндель 9 кВт, 8 000–24 000 мин⁻¹ (HSK/ER цанга)");
  const cg = new T.BufferGeometry(), ca = new Float32Array(NCH * 3), cvl = new Float32Array(NCH * 3); cg.setAttribute("position", new T.BufferAttribute(ca, 3));
  const chips = new T.Points(cg, B(new T.PointsMaterial({ color: X.col("#d4b483"), size: 0.05 }))); X.g.add(chips); const cr = rng(17); for (let i = 0; i < NCH; i++) ca[i * 3 + 1] = -5;
  const { g: sg, scr } = stand(X, 4.2, 2.4, 3.0, { px: 800 }); X.add(sg, -3.2, 0, -3.6);
  const tx = (x) => -SL * KS / 2 + x * KS, tz = (y) => -SW * KS / 2 + y * KS;
  const TP = [0, 0, 1];
  function toolAt(s) { if (path.length < 2) { TP[0] = TP[1] = 0; TP[2] = 1; return TP; } let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const a = path[i - 1], b = path[i], seg = cum[i] - cum[i - 1], u = seg > 0 ? clamp((s - cum[i - 1]) / seg, 0, 1) : 1;
    TP[0] = lerp(a[0], b[0], u); TP[1] = lerp(a[1], b[1], u); TP[2] = b[2] && a[2] ? 1 : b[2] ? u : a[2] ? 1 - u : 0; return TP; }
  function drawSheet() {
    const q = m(), c = sctx, W = 1024, H = 512, kx = W / SL, ky = H / SW;
    c.fillStyle = q.c; c.fillRect(0, 0, W, H); if (q.gr) { const r = rng(5); c.strokeStyle = "rgba(120,70,30,0.25)"; for (let y = 4; y < H; y += 6 + r() * 8) { c.lineWidth = 1 + r() * 2; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= W; x += 32) c.lineTo(x, y + Math.sin(x * 0.01 + y) * 2); c.stroke(); } }
    c.strokeStyle = "rgba(30,41,59,0.55)"; c.setLineDash([10, 8]); c.lineWidth = 2; for (const p of parts) c.strokeRect(p.x * kx, p.y * ky, p.w * kx, p.h * ky); c.setLineDash([]);
    c.fillStyle = "rgba(30,41,59,0.75)"; c.font = F(22); c.textAlign = "center"; c.textBaseline = "middle"; for (const p of parts) c.fillText(p.n, (p.x + p.w / 2) * kx, (p.y + p.h / 2) * ky);
    if (st !== "idle" && ev) {
      const full = st === "done" ? plen : sPos, burnt = ev.burn > 1.3, tore = ev.edge >= 0.5;
      c.strokeStyle = burnt ? "#1c0f05" : "#3f2a17"; c.lineWidth = Math.max(3, +P.D * kx * (burnt ? 1.2 : 1)); c.lineJoin = "round"; c.beginPath(); let pen = false;
      for (let i = 1; i < path.length; i++) { if (cum[i - 1] > full) break; const a = path[i - 1], b = path[i]; if (a[2] || b[2]) { pen = false; continue; } const u = Math.min(1, (full - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]));
        if (!pen) { c.moveTo(a[0] * kx, a[1] * ky); pen = true; } c.lineTo(lerp(a[0], b[0], u) * kx, lerp(a[1], b[1], u) * ky); }
      c.stroke();
      if (tore) { c.strokeStyle = "#f8fafc"; c.lineWidth = 2; const r = rng(9); for (const p of parts) for (let k = 0; k < 14; k++) { const x = (p.x + r() * p.w) * kx, y = (r() < 0.5 ? p.y : p.y + p.h) * ky; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 4, y + (r() - 0.5) * 8); c.stroke(); } }
    }
    sTex.needsUpdate = true;
  }
  function draw() {
    const e = ev || evalM(), q = m();
    scr.set((c, W, H) => {
      txt(c, `${q.n} · Ø${+P.D} мм · z ${+P.z} · ${TOOL[P.tool].split(" (")[0]}`, 18, 26, { f: F(24), c: "#e2e8f0", mw: W - 36 });
      const L = [["n / v_c", `${grp(+P.n)} мин⁻¹ / ${nf(e.vc, 0)} м/мин`], ["v_f", `${+P.vf} м/мин`], ["f_z (муж)", `${nf(e.fz, 3)} (${nf(e.lo, 2)}–${nf(e.hi, 2)}) мм`], ["h_m / F_c", `${nf(e.hm, 3)} мм / ${nf(e.Fc, 0)} Н`], ["P шпиндель", `${nf(e.Pw, 2)} / 9 кВт`], ["σ багаж", `${nf(e.sig, 0)} / 700 МПа`]];
      let y = 66; for (const [a, b] of L) { txt(c, a, 18, y, { f: F(20, 600), c: "#94a3b8" }); txt(c, b, W - 18, y, { f: F(21), c: "#f8fafc", a: "right", mw: W * 0.6 }); y += 34; }
      const bar = (lbl, v, yy) => { c.fillStyle = "#1e293b"; c.fillRect(150, yy - 12, W - 170, 24); c.fillStyle = v > 1 ? "#ef4444" : v > 0.8 ? "#f59e0b" : "#22c55e"; c.fillRect(150, yy - 12, (W - 170) * clamp(v / 1.6, 0, 1), 24); txt(c, lbl, 18, yy, { f: F(19), c: "#cbd5e1" }); };
      bar("Түлэгдэлт", e.burn, H - 64); bar("Урагдал", Math.max(e.tear, e.edge * 2), H - 28);
    });
  }
  function finish() {
    st = "done"; runs++; const e = ev; texDirty = true;
    X.row([m().n.split(" ")[0], +P.D, +P.z, +P.n, +P.vf, nf(e.fz, 3), nf(e.hm, 3), nf(e.Pw, 2), Math.round(e.sig), e.burn > 1.3 ? "түлэгдсэн" : "үгүй", e.edge >= 0.5 ? "урагдалтай" : "цэвэр", nf(e.time / 60, 1)]);
    X.plot(2, +P.n, +P.vf); X.step(3); X.act("cut", { n: "Зүсэх (симуляц)", on: false, icon: "play" });
    const why = []; if (e.fz < e.lo) why.push("чипийн ачаалал бага — багаж «үрэлтээр» халж түлэгдэнэ, элэгдэл хурдсана"); if (e.fz > e.hi) why.push("чипийн ачаалал их — ирмэг урагдах, багаж хугарах эрсдэл"); if (e.burn > 1.3) why.push("v_c өндөр, f_z бага — түлэгдэлт"); if (e.sig >= 700) why.push("багажийн гулзайлтын хүчдэл хэтэрсэн — a_p-г бууруул");
    if (e.Pw >= 9) why.push("шпинделийн чадал хүрэхгүй"); if (m().gr && P.dir === "conv") why.push("бүтэн модонд эсрэг (conventional) чиглэл ширхэг урна"); if (m().lam === 2 && P.tool !== "comp") why.push("меламины гадаргуу цуурна — нийлмэл багаж хэрэгтэй");
    X.result(`<b>Хавтан ${runs}:</b> ${parts.length} эд анги, зүсэлтийн зам ${nf(e.cutL / 1000, 1)} м (${nPass} дамжлага), мөчлөг <b>${nf(e.time / 60, 1)} мин</b>. f<sub>z</sub> = ${nf(e.fz, 3)} мм (зөвлөмж ${nf(e.lo, 2)}–${nf(e.hi, 2)}), h<sub>m</sub> = ${nf(e.hm, 3)} мм, k<sub>c</sub> = ${nf(e.kc, 0)} Н/мм², P = ${nf(e.Pw, 2)} кВт, δ = ${nf(e.dl * 1000, 0)} мкм. ${e.ok ? "<b>Горим зөв — ирмэг цэвэр.</b>" : "<b>Засах:</b> " + why.join("; ") + "."}`);
  }
  const I = {
    title: "Модны CNC фрезер (router): чипийн ачаалал, шпинделийн чадал, багажийн ачаалал ба эд ангийн замнал",
    goal: "Тавилгын хавтанг CNC router дээр зүсэх горимыг сонгох: материал, багажийн диаметр ба шүдний тоогоор <b>чипийн ачаалал f<sub>z</sub> = v<sub>f</sub>/(n·z)</b>-ийг зөвлөмжийн мужид оруулах; <b>зүсэлтийн хурд v<sub>c</sub></b>, <b>дундаж чипийн зузаан h<sub>m</sub></b>, <b>зүсэх хүч ба чадал</b>, <b>багажийн гулзайлт</b>-ыг тооцож түлэгдэлт, урагдал, хугаралаас сэргийлэх; спираль багажийн төрөл, чиглэл (climb/conventional), дамжлагын гүнээр ирмэгийн чанар ба мөчлөгийн хугацааг харьцуулах.",
    kit: ["CNC router 2500×1300 мм, 9 кВт шпиндель, вакуум ширээ", "Карбид спираль фрез Ø6–12 мм (up, down, compression)", "Хавтан: MDF, фанер, ДСП меламин, бүтэн мод", "CAM программ (nesting, замнал), тахометр", "Штангенциркуль, ирмэгийн чанарын эталон"],
    theory: "<p><b>Чипийн ачаалал:</b> f<sub>z</sub> = v<sub>f</sub>/(n·z); зүсэлтийн хурд v<sub>c</sub> = π·D·n. Бага f<sub>z</sub> → чип биш үйрмэг, үрэлтийн дулаан (түлэгдэлт, багаж хурдан мохоно); их f<sub>z</sub> → урагдал, хугарал. Зөвлөмжийн муж ≈ D-тэй шугаман (D = 12 мм-д MDF 0.40–0.60 мм — сургалтын).</p>" +
      "<p><b>Дундаж чипийн зузаан</b> бүтэн ховилд h<sub>m</sub> = f<sub>z</sub>·(1 − cos φ)/φ = 2f<sub>z</sub>/π (φ = π). <b>Хувийн зүсэх хүч</b> k<sub>c</sub> = k<sub>c1</sub>·(h<sub>m</sub>/0.1)<sup>−0.4</sup> (Кинцле); F<sub>c</sub> ≈ k<sub>c</sub>·a<sub>p</sub>·h<sub>m</sub>; <b>P = k<sub>c</sub>·MRR</b>, MRR = a<sub>p</sub>·D·v<sub>f</sub>.</p>" +
      "<p><b>Багаж:</b> σ = 32·F<sub>c</sub>·L/(π·d<sub>c</sub>³), d<sub>c</sub> ≈ 0.75D; δ = F·L³/(3EI), E<sub>карбид</sub> ≈ 600 ГПа. Up-cut — чипийг дээш гаргана, дээд ирмэгийг урна; down-cut — дээд ирмэг цэвэр; compression — хоёр талын ламинатад. Бүтэн модонд эсрэг чиглэл (conventional) гарах ирмэгт ширхэг урна.</p>" +
      "<p><b>Мөчлөг:</b> t = L<sub>зүсэлт</sub>·N<sub>дамжлага</sub>/v<sub>f</sub> + хурдан шилжилт + шургалт; жижиг эд ангид «сонгины хальс» (0.3 мм үлдэц) вакуумын барилтыг хадгална.</p>",
    safety: "Шпиндель эргэж байхад хаалт, гэрлийн хөшгийг хаах; тоос сорогч заавал (MDF-ийн тоос — амьсгалын замын хорт бодис); багажийг зөвхөн зогсоосон үед солих; бага f<sub>z</sub>-ээр үрэлтээс гал гарах эрсдэлтэй — үртэсний цуглуулгыг хянах; чихэвч.",
    steps: ["Материал, багажийн төрөл, диаметр ба шүдийг сонгоно", "n ба v_f-ээр f_z-ийг зөвлөмжийн мужид оруулна", "Чадал, багажийн хүчдэл, түлэгдэлт/урагдлыг тооцож шалгана", "Хавтанг зүсэж ирмэгийн чанар ба мөчлөгийг үнэлнэ", "Дор хаяж 3 горимыг харьцуулж оновчтойг сонгоно"],
    params: [
      { k: "mat", n: "Материал", opts: Object.keys(MAT).map((k) => [k, MAT[k].n]), v: "mdf" },
      { k: "tool", n: "Багажийн төрөл", opts: Object.entries(TOOL), v: "comp" },
      { k: "D", n: "Багажийн диаметр D", opts: [["6", "6 мм"], ["8", "8 мм"], ["10", "10 мм"], ["12", "12 мм"]], v: "10" },
      { k: "z", n: "Шүдний тоо z", opts: [["1", "1"], ["2", "2"], ["3", "3"]], v: "2" },
      { k: "n", n: "Эргэлт n", u: "мин⁻¹", min: 8000, max: 24000, step: 500, v: 18000 },
      { k: "vf", n: "Тэжээл v_f", u: "м/мин", min: 1, max: 25, step: 0.5, v: 6 },
      { k: "ap", n: "Дамжлагын гүн a_p", u: "мм", min: 2, max: 18, step: 1, v: 9 },
      { k: "dir", n: "Чиглэл", opts: [["climb", "Дагуу (climb)"], ["conv", "Эсрэг (conventional)"]], v: "climb" },
      { k: "onion", n: "Сонгины хальс (0.3 мм)", bool: true, v: true },
      { k: "spd", n: "Симуляцын хурд", u: "×", min: 1, max: 20, step: 1, v: 6 },
    ],
    actions: [{ k: "calc", n: "Горим тооцоолох", icon: "board" }, { k: "cut", n: "Зүсэх (симуляц)", pri: true, icon: "play" }, { k: "rec", n: "Зөвлөмжийн f_z тавих", icon: "check" }, { k: "nest", n: "Шинэ захиалга", icon: "shuffle" }],
    chart: { x: "n, мин⁻¹", y: "v_f, м/мин", type: "both", series: [{ n: "f_z min", c: "#f59e0b" }, { n: "f_z max", c: "#e11d48" }, { n: "Туршсан горим", c: "#2563eb" }] },
    cols: ["Материал", "D, мм", "z", "n, мин⁻¹", "v_f, м/мин", "f_z, мм", "h_m, мм", "P, кВт", "σ, МПа", "Түлэгдэлт", "Ирмэг", "t, мин"],
    view: { pos: [0.6, 7.6, 12.6], target: [0, 1.2, 0] },
    reset() { seed = newSeed(); nest(); mkPath(); st = "idle"; sPos = 0; ev = null; runs = 0; lines(); X.clearRows(); X.result(null); texDirty = true; dirty = true; X.act("cut", { n: "Зүсэх (симуляц)", on: false, icon: "play" }); },
    onParam(k) {
      if (st === "cut") { X.note("Зүсэлт явагдаж байна — дараагийн хавтанд үйлчилнэ", true); return; }
      if (k === "D" || k === "dir") mkPath(); if (k === "mat" || k === "D" || k === "z") lines(); if (k === "n" || k === "vf") X.step(1); if (k === "mat" || k === "tool") X.step(0);
      if (st === "done") { st = "idle"; sPos = 0; } ev = null; texDirty = true; dirty = true;
    },
    onAction(k) {
      if (k === "calc") { ev = evalM(); X.step(2); dirty = true; X.result(`<b>Тооцоо:</b> v<sub>c</sub> = π·${+P.D}·${grp(+P.n)}/1000 = ${nf(ev.vc, 0)} м/мин; f<sub>z</sub> = ${+P.vf * 1000}/(${grp(+P.n)}·${+P.z}) = <b>${nf(ev.fz, 3)} мм</b> (муж ${nf(ev.lo, 2)}–${nf(ev.hi, 2)}); h<sub>m</sub> = ${nf(ev.hm, 3)} мм, F<sub>c</sub> ≈ ${nf(ev.Fc, 0)} Н, P ≈ ${nf(ev.Pw, 2)} кВт, σ = ${nf(ev.sig, 0)} МПа, δ ≈ ${nf(ev.dl * 1000, 0)} мкм; түлэгдэлтийн индекс ${nf(ev.burn, 2)}, урагдлын индекс ${nf(Math.max(ev.tear, ev.edge * 2), 2)}.`); }
      else if (k === "cut") { if (st === "cut") { X.note("Зүсэлт явагдаж байна"); return; } ev = evalM(); st = "cut"; sPos = 0; X.step(2); X.act("cut", { n: "Зүсэж байна…", on: true, icon: "timer" }); }
      else if (k === "rec") { if (st === "cut") return; const q = m(), mid = (q.fz[0] + q.fz[1]) / 2 * +P.D / 12, vf = clamp(Math.round(mid * +P.z * +P.n / 1000 * 2) / 2, 1, 25); X.setParam("vf", vf); if (m().lam === 2) X.setParam("tool", "comp"); if (m().gr) X.setParam("dir", "climb"); mkPath(); ev = evalM(); dirty = true; X.step(1); X.note(`v_f = ${vf} м/мин (f_z ≈ ${nf(mid, 2)} мм)`); }
      else if (k === "nest") { if (st === "cut") return; seed = newSeed(); nest(); mkPath(); st = "idle"; sPos = 0; ev = null; texDirty = true; dirty = true; }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); let tp = TP; if (st === "idle") { TP[0] = TP[1] = 0; TP[2] = 1; }
      if (st === "cut") { const vv = path.length && ev ? Math.max(+P.vf * 1000 / 60, 60) * +P.spd : 0; sPos += vv * dt; if (sPos >= plen) { sPos = plen; finish(); } texDirty = true; tp = toolAt(sPos); }
      else if (st === "done" && plen) tp = toolAt(plen);
      gan.position.x = tx(tp[0]) - 0.45; head.position.z = tz(tp[1]); head.position.y = tp[2] * 0.35; bit.rotation.y += st === "cut" ? dt * 40 : 0;
      const on = st === "cut" && tp[2] < 0.5; for (let i = 0; i < NCH; i++) {
        if (ca[i * 3 + 1] < 0.8) { if (on && cr() < 0.08) { ca[i * 3] = tx(tp[0]); ca[i * 3 + 1] = 0.95; ca[i * 3 + 2] = tz(tp[1]); cvl[i * 3] = (cr() - 0.5) * 2.4; cvl[i * 3 + 1] = 1 + cr() * 1.5; cvl[i * 3 + 2] = (cr() - 0.5) * 2.4; } else { ca[i * 3 + 1] = -5; continue; } }
        cvl[i * 3 + 1] -= 9.8 * dt; ca[i * 3] += cvl[i * 3] * dt; ca[i * 3 + 1] += cvl[i * 3 + 1] * dt; ca[i * 3 + 2] += cvl[i * 3 + 2] * dt;
      }
      cg.attributes.position.needsUpdate = true;
      if ((texDirty || dirty) && g10(dt)) { if (texDirty) { texDirty = false; drawSheet(); } if (dirty || st === "cut") { dirty = false; draw(); } }
    },
    read() {
      const e = ev || evalM(); return [["f_z = v_f/(n·z)", nf(e.fz, 3), "мм"], ["Зөвлөмжийн муж", `${nf(e.lo, 2)}–${nf(e.hi, 2)}`, "мм"], ["v_c", nf(e.vc, 0), "м/мин"], ["P шпиндель", nf(e.Pw, 2), "кВт"], ["σ / δ багаж", `${nf(e.sig, 0)} МПа / ${nf(e.dl * 1000, 0)} мкм`],
        ["Эд анги / дамжлага", `${parts.length} / ${nPass}`], ["Мөчлөг", nf(e.time / 60, 1), "мин"], ["Явц", st === "cut" ? nf(sPos / Math.max(plen, 1) * 100, 0) + " %" : st === "done" ? "дууссан" : "—"]];
    },
    busy: () => st === "cut",
    snap: () => ({ seed, st, s: Math.round(sPos), runs }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed || !parts.length) { seed = ns; nest(); mkPath(); texDirty = true; }
      runs = clamp(s.runs | 0, 0, 1e4); const nst = oneOf(s.st, ["idle", "cut", "done"], "idle"); if (nst !== "idle" && !ev) ev = evalM();
      st = nst; sPos = num(s.s, 0, 0, plen); if (st === "done") sPos = plen; X.act("cut", st === "cut" ? { n: "Зүсэж байна…", on: true, icon: "timer" } : { n: "Зүсэх (симуляц)", on: false, icon: "play" }); texDirty = true; dirty = true;
    },
    dispose() { B.free(); },
  };
  return I;
};

/* ======================= model — параметрт номын тавиур: холболт, эсгэлтийн жагсаалт, хавтанд байрлуулах ======================= */
M.model = (X) => {
  const P = X.p, B = bag(), S = 0.0028, KERF = 4, TRIM = 10, NJ = 96;
  // хавтан: хэмжээ мм, үнэ ₮ (сургалтын), ширхэгтэй эсэх, ирмэгийн тууз, хамгийн их тавиурын зай (18 мм, 25 кг/м — сургалтын)
  const MAT = {
    pb: { n: "ДСП меламин", sw: 2800, sh: 2070, pr: 95e3, gr: 0, eb: "ABS 2 мм", span: 700, c1: "#f5f5f4", c2: "#e7e5e4" },
    mdf: { n: "MDF (будаг)", sw: 2800, sh: 2070, pr: 120e3, gr: 0, eb: "будгийн ирмэг", span: 750, c1: "#d6c7b0", c2: "#c4b49a" },
    ply: { n: "Хусан фанер", sw: 2440, sh: 1220, pr: 260e3, gr: 1, eb: "шпон тууз", span: 900, c1: "#ecdcbf", c2: "#cdb48b" },
    pine: { n: "Нарсан мебель хавтан", sw: 3000, sh: 600, pr: 150e3, gr: 1, eb: "—", span: 900, c1: "#e8c48d", c2: "#b07a3c" },
  };
  const JN = { dowel: "Дюбель (шаант) 8×35 + цавуу", dado: "Ховил (dado) 1/3·t", cam: "Эксцентрик (минификс) + дюбель", mt: "Шип-ховил (M&T) 12 мм" };
  let parts = [], sheets = [], dirty = true, built = false, ex = 0, listed = false, nested = false, joints = 0, hw = { dw: 0, cam: 0, glue: 0 }, g10 = gate(10);
  const mt = () => MAT[own(MAT, P.mat) ? P.mat : "pb"], tt = () => +P.t;
  function makeParts() {
    const H = +P.H, W = +P.W, D = +P.D, t = tt(), ns = +P.ns, base = P.base ? 70 : 0, rab = P.back === "rab", Lin = W - 2 * t;
    const al = P.jn === "dado" ? 2 * Math.round(t / 3) : P.jn === "mt" ? 2 * 12 : 0, Dp = rab ? D - 11 : D, Ds = Dp - 20;
    const eb = mt().eb !== "—"; parts = [
      { n: "Хажуу хана", q: 2, L: H, w: D, gr: 1, eb: eb ? H : 0 },
      { n: "Дээд хавтан", q: 1, L: Lin + al, w: Dp, gr: 1, eb: eb ? Lin : 0 }, { n: "Доод хавтан", q: 1, L: Lin + al, w: Dp, gr: 1, eb: eb ? Lin : 0 },
      { n: "Тавиур", q: ns, L: Lin + al, w: Ds, gr: 1, eb: eb ? Lin : 0 },
    ];
    if (base) parts.push({ n: "Цокол", q: 1, L: Lin + al, w: base, gr: 1, eb: eb ? Lin : 0 });
    parts.push({ n: "Ар хана (HDF 3 мм)", q: 1, L: rab ? H - 2 * t + 14 - base : H - 2, w: rab ? Lin + 14 : W - 2, gr: 0, eb: 0, back: 1 });
    // холболтын тоо ба тоноглол: 32 мм систем — урд ирмэгээс 37 мм, дараа нь 32·k
    joints = 2 * (2 + ns + (base ? 1 : 0)); const nd = Math.max(2, Math.floor((Dp - 2 * 37) / 96) + 1);
    hw = { dw: P.jn === "dowel" ? joints * nd : P.jn === "cam" ? joints * 2 : 0, cam: P.jn === "cam" ? joints * 2 : 0, glue: P.jn === "cam" ? 0 : joints * Dp / 1000, nd };
  }
  // guillotine зурвасын (shelf) байрлуулалт: өндрөөр эрэмбэлж, зурвас дүүрвэл шинэ зурвас, хавтан дүүрвэл шинэ хавтан; ширхэгтэй бол эргүүлэхгүй
  function nest() {
    const m = mt(), pcs = [], bk = []; for (const p of parts) for (let i = 0; i < p.q; i++) (p.back ? bk : pcs).push({ n: p.n, L: p.L, w: p.w });
    const pack = (list, sw, sh, rotOK) => {
      const sh0 = []; list = list.map((p) => { let a = p.L, b = p.w; if (rotOK && b > a) [a, b] = [b, a]; return { ...p, a, b }; }).sort((x, y) => y.b - x.b || y.a - x.a);
      for (const p of list) {
        if (p.a > sw - 2 * TRIM || p.b > sh - 2 * TRIM) { if (rotOK && p.b <= sw - 2 * TRIM && p.a <= sh - 2 * TRIM) [p.a, p.b] = [p.b, p.a]; else { p.over = 1; continue; } }
        let placed = false;
        for (const s of sh0) { for (const r of s.rows) if (p.b <= r.h && r.x + p.a <= sw - TRIM) { s.pl.push({ ...p, x: r.x, y: r.y }); r.x += p.a + KERF; placed = true; break; }
          if (!placed && s.y + p.b <= sh - TRIM) { s.rows.push({ y: s.y, h: p.b, x: TRIM + p.a + KERF }); s.pl.push({ ...p, x: TRIM, y: s.y }); s.y += p.b + KERF; placed = true; } if (placed) break; }
        if (!placed) { const s = { rows: [{ y: TRIM, h: p.b, x: TRIM + p.a + KERF }], pl: [{ ...p, x: TRIM, y: TRIM }], y: TRIM + p.b + KERF }; sh0.push(s); }
      }
      return sh0.map((s) => ({ pl: s.pl, use: s.pl.reduce((a, p) => a + p.a * p.b, 0) / (sw * sh) * 100 }));
    };
    sheets = pack(pcs, m.sw, m.sh, !m.gr); const bsh = pack(bk, 2800, 2070, true);
    const area = pcs.reduce((a, p) => a + p.L * p.w, 0) / 1e6, ebL = parts.reduce((a, p) => a + p.q * p.eb, 0) / 1000;
    const cost = sheets.length * m.pr + bsh.length * 35e3 + ebL * 1800 + hw.dw * 50 + hw.cam * 900 + hw.glue * 400;
    return { area, ebL, cost, nb: bsh.length, over: pcs.filter((p) => p.over).length, Y: sheets.length ? area / (sheets.length * m.sw * m.sh / 1e6) * 100 : 0 };
  }
  function rules() {
    const m = mt(), t = tt(), Lin = +P.W - 2 * t, lim = m.span * Math.pow(t / 18, 1.5), out = [];
    out.push(Lin <= lim ? `✔ Тавиурын зай ${Lin} мм ≤ ${Math.round(lim)} мм (${m.n}, ${t} мм)` : `✘ Тавиурын зай ${Lin} мм > ${Math.round(lim)} мм — хотойлт их; дунд хана эсвэл зузаан хавтан («Тавилга зохион бүтээх» лабораторид тооцно)`);
    const hd = +P.H / +P.D; out.push(hd <= 5 ? `✔ H/D = ${nf(hd, 1)} — тогтвортой` : `✘ H/D = ${nf(hd, 1)} > 5 — хананд бэхлэх эсрэг хөмрөлтийн бэхэлгээ заавал (EN 14749)`);
    if (P.jn === "mt" && !m.gr) out.push("✘ Шип-ховил нь ДСП/MDF-д сул — бүтэн мод, фанерт хэрэглэ"); else out.push(`✔ Холболт: ${JN[P.jn]}`);
    if (P.jn === "cam" && t < 16) out.push("✘ Минификс 15 мм-д хавтан ≥ 16 мм"); if (P.jn === "dado" && t < 18) out.push("△ Ховил t/3 = " + Math.round(t / 3) + " мм — нимгэн хавтанд хажуу сулрах эрсдэл");
    const n = +P.ns, base = P.base ? 70 : 0, gap = (+P.H - base - 2 * t - n * t) / (n + 1), g32 = Math.round(gap / 32) * 32; out.push(`△ Тавиурын завсар ${nf(gap, 0)} мм → 32 мм торонд ${g32} мм (зөрүү ${nf(gap - g32, 0)} мм)`);
    out.push(`✔ Дюбелийн мөр: урд ирмэгээс 37 мм, ${hw.nd || 2} ш/холболт, алхам 32·k мм (≥ 2d = 16 мм ирмэгийн зай)`);
    return out;
  }

  /* ---- 3D: тавиурын загвар (эд анги тус бүр mesh), задлах харагдац, холболтын элементүүд ---- */
  const grp3 = new T.Group(); grp3.position.set(-3.2, 0.02, 0); X.g.add(grp3); let meshes = [];
  const dwIM = imesh(X, new T.CylinderGeometry(1, 1, 1, 10), X.mat("#d6b47c", { r: 0.7 }), NJ, grp3), tnIM = imesh(X, new T.BoxGeometry(1, 1, 1), X.mat("#9a6b3f", { r: 0.7 }), NJ, grp3);
  X.tag(dwIM, "Холболтын элемент (дюбель / эксцентрик / шип)"); X.tag(tnIM, "Ховил эсвэл шип");
  let pm = null, pmKey = "";
  function partMat() { const key = P.mat; if (pm && pmKey === key) return pm; const m = mt(); pmKey = key; const old = pm; const [cv] = woodCv(m.c1, m.c2, { w: 256, h: 256, ring: m.gr ? 10 : 400, seed: 11 }); pm = new T.MeshStandardMaterial({ map: ctex(cv), roughness: P.mat === "pb" ? 0.35 : 0.65 }); if (old) { old.map?.dispose(); old.dispose(); } return pm; }
  const backM = B(mtl(X, "#a8896b", { r: 0.8 }));
  function build() {
    for (const o of meshes) { grp3.remove(o.m); o.m.geometry.dispose(); } meshes = []; makeParts();
    const H = +P.H, W = +P.W, D = +P.D, t = tt(), ns = +P.ns, base = P.base ? 70 : 0, rab = P.back === "rab", Lin = W - 2 * t, Dp = rab ? D - 11 : D, mat = partMat();
    const add = (w, h, d, x, y, z, dx, dy, dz, name, m = mat) => { const ms = new T.Mesh(boxG(w * S, h * S, d * S), m); ms.position.set(x * S, y * S, z * S); grp3.add(ms); X.tag(ms, name); meshes.push({ m: ms, p: [x * S, y * S, z * S], d: [dx, dy, dz] }); };
    add(t, H, D, -W / 2 + t / 2, 0, 0, -1, 0, 0, "Хажуу хана (зүүн)"); add(t, H, D, W / 2 - t / 2, 0, 0, 1, 0, 0, "Хажуу хана (баруун)");
    const zp = rab ? 11 / 2 : 0; add(Lin, t, Dp, 0, H - t, zp, 0, 1, 0, "Дээд хавтан"); add(Lin, t, Dp, 0, base, zp, 0, -1, 0, "Доод хавтан");
    const ys = []; const gap = (H - base - 2 * t - ns * t) / (ns + 1); for (let i = 0; i < ns; i++) { const y = base + t + gap * (i + 1) + t * i; ys.push(y); add(Lin, t, Dp - 20, 0, y, zp - 10, 0, 0, 1, `Тавиур ${i + 1}`); }
    if (base) add(Lin, base, t, 0, 0, D / 2 - 20 - t / 2, 0, 0, 1, "Цокол");
    add(rab ? Lin + 14 : W - 2, rab ? H - 2 * t + 14 - base : H - 2, 3, 0, rab ? base + t - 7 : 1, -D / 2 + (rab ? 8 : -2), 0, 0, -1, "Ар хана HDF 3 мм", backM);
    // холболтын элементүүд: хэвтээ эд анги бүрийн хоёр үзүүрт
    const lv = [base, H - t, ...ys]; let id = 0, it = 0; const nd = hw.nd || 2;
    for (const y of lv) for (const sx of [-1, 1]) {
      if (P.jn === "dowel" || P.jn === "cam") for (let k = 0; k < nd && id < NJ; k++) { const z = D / 2 - 37 - k * 96 * (Dp - 74) / Math.max(96, (nd - 1) * 96); put(dwIM, id++, sx * (Lin / 2) * S, (y + t / 2) * S, z * S, 4 * S, 35 * S, 4 * S, 0, 0, Math.PI / 2); }
      if (P.jn === "cam") for (let k = 0; k < 2 && it < NJ; k++) put(tnIM, it++, sx * (Lin / 2 - 34) * S, (y + t / 2) * S, (D / 2 - 37 - k * (Dp - 74)) * S, 15 * S, t * 0.9 * S, 15 * S);
      if (P.jn === "dado" && it < NJ) put(tnIM, it++, sx * (Lin / 2 + t / 6) * S, (y + t / 2) * S, zp * S, (t / 3) * S, t * S, Dp * S);
      if (P.jn === "mt") for (const zz of [Dp / 4, -Dp / 4]) if (it < NJ) put(tnIM, it++, sx * (Lin / 2 + 6) * S, (y + t / 2) * S, (zp + zz) * S, 12 * S, t * 0.4 * S, Dp * 0.3 * S);
    }
    for (let i = id; i < NJ; i++) hide(dwIM, i); for (let i = it; i < NJ; i++) hide(tnIM, i); dwIM.instanceMatrix.needsUpdate = tnIM.instanceMatrix.needsUpdate = true;
    built = true; ex = -1; dirty = true;
  }
  const { g: sg, scr } = stand(X, 6.0, 4.0, 0.9, { px: 1024 }); X.add(sg, 3.6, 0, -1.4, -0.12);
  function draw(info) {
    const m = mt();
    scr.set((c, W, H) => {
      if (!nested || !sheets.length) { txt(c, `${JN[P.jn]}`, 20, 30, { f: F(26), c: "#e2e8f0", mw: W - 40 }); let y = 74;
        for (const p of parts) { txt(c, `${p.n} × ${p.q}`, 20, y, { f: F(22, 600), c: "#cbd5e1" }); txt(c, `${Math.round(p.L)} × ${Math.round(p.w)} × ${p.back ? 3 : tt()}`, W - 20, y, { f: F(22), c: "#f8fafc", a: "right" }); y += 36; }
        txt(c, `Дюбель ${hw.dw} · эксцентрик ${hw.cam} · цавуу ${nf(hw.glue, 1)} м`, 20, H - 30, { f: F(21), c: "#93c5fd", mw: W - 40 }); return; }
      const n = Math.min(sheets.length, 4), cols = n > 1 ? 2 : 1, rows = Math.ceil(n / cols), cw = (W - 30) / cols, chh = (H - 70) / rows;
      txt(c, `${m.n} ${m.sw}×${m.sh}: ${sheets.length} хавтан · ашиглалт ${nf(info?.Y, 1)} %`, 18, 28, { f: F(25), c: "#e2e8f0", mw: W - 36 });
      sheets.slice(0, n).forEach((s, i) => {
        const ox = 12 + (i % cols) * cw, oy = 56 + ((i / cols) | 0) * chh, k = Math.min((cw - 16) / m.sw, (chh - 34) / m.sh);
        c.fillStyle = "#334155"; c.fillRect(ox, oy, m.sw * k, m.sh * k);
        for (const p of s.pl) { c.fillStyle = p.n.startsWith("Хажуу") ? "#fbbf24" : p.n.startsWith("Тавиур") ? "#86efac" : "#93c5fd"; c.fillRect(ox + p.x * k, oy + p.y * k, p.a * k, p.b * k); c.strokeStyle = "#0f172a"; c.lineWidth = 1; c.strokeRect(ox + p.x * k, oy + p.y * k, p.a * k, p.b * k); }
        txt(c, `№${i + 1}: ${nf(s.use, 0)} %`, ox, oy + m.sh * k + 16, { f: F(18), c: "#cbd5e1" });
      });
    });
  }
  let info = null;
  const I = {
    title: "Модон эдлэлийн параметрт загвар: номын тавиурын холболт, эсгэлтийн жагсаалт ба хавтанд байрлуулалт",
    goal: "Номын тавиурыг <b>параметрээр</b> (H, W, D, тавиурын тоо, хавтангийн зузаан) загварчилж, <b>холболтын төрөл</b> (дюбель, ховил, эксцентрик, шип-ховил) эд ангийн хэмжээнд хэрхэн нөлөөлөхийг тооцох; <b>32 мм системийн</b> дүрмээр нүхний байрлал гаргах; <b>эсгэлтийн жагсаалт</b> (cut list), ирмэгийн тууз, тоноглолыг гаргаж <b>хавтанд байрлуулах</b> (guillotine) замаар материалын ашиглалт ба өртгийг тооцох.",
    kit: ["CAD/CAM тавилгын программ (параметрт загвар)", "Хавтан: ДСП меламин 2800×2070, MDF, хусан фанер 2440×1220, мебель хавтан", "Форматын хөрөө (зүслэг 4 мм), ирмэг наагч", "Дюбель 8×35, минификс 15 мм, PVAc цавуу", "32 мм системийн өрөмдлөгийн загвар (jig)"],
    theory: "<p><b>Хэмжээний гинж:</b> хажуу ханын хооронд L<sub>in</sub> = W − 2t; холболтын нэмэгдэл: ховил +2·t/3, шип +2·12 мм, дюбель/эксцентрик 0. Ар хана ховилд суувал (8 мм) хэвтээ эд анги D − 11 мм; тавиур урдаасаа 20 мм дотогшоо.</p>" +
      "<p><b>32 мм систем:</b> урд ирмэгээс 37 мм-т эхний нүх, цаашид 32·k мм алхам; тавиурын өндрийг 32 мм торонд зэрэгцүүлнэ — нэг jig-ээр бүх нүх.</p>" +
      "<p><b>Байрлуулалт:</b> эд ангийг өндрөөр нь буурахаар эрэмбэлж зурвас (shelf) аргаар; зүслэг 4 мм, ирмэгийн тайралт 10 мм; ширхэгтэй материалд (фанер, мебель хавтан) эд ангийг эргүүлэхгүй. Ашиглалт η = ΣA<sub>эд анги</sub>/(N<sub>хавтан</sub>·A<sub>хавтан</sub>).</p>" +
      "<p><b>Дүрэм:</b> H/D &gt; 5 бол хананд бэхлэх (EN 14749); тавиурын хамгийн их зай ≈ L<sub>18</sub>·(t/18)<sup>1.5</sup> (сургалтын). Үнэ — сургалтын.</p>",
    safety: "Форматын хөрөөнд хавтанг түлхэгч, хашлагатай дамжуулах; ирмэг наагчийн халуун цавуу (200 °C); өрөмдлөгийн үед хавчаар; ДСП/MDF-ийн тоосонд амьсгалын хамгаалалт; хүнд хавтанг хоёр хүн эсвэл вакуум өргөгчөөр.",
    steps: ["Тавиурын хэмжээ, хавтан, зузааныг тохируулна", "Холболтын төрлийг сонгож эд ангийн хэмжээг шалгана", "Эсгэлтийн жагсаалт ба тоноглолыг гаргана", "Хавтанд байрлуулж ашиглалт, өртгийг тооцно", "Дизайны дүрмээр (32 мм, H/D, тавиурын зай) шалгана"],
    params: [
      { k: "H", n: "Өндөр H", u: "мм", min: 900, max: 2200, step: 10, v: 1800 }, { k: "W", n: "Өргөн W", u: "мм", min: 500, max: 1200, step: 10, v: 800 }, { k: "D", n: "Гүн D", u: "мм", min: 250, max: 450, step: 10, v: 300 },
      { k: "ns", n: "Тавиурын тоо", min: 1, max: 6, step: 1, v: 4 },
      { k: "mat", n: "Хавтан", opts: Object.keys(MAT).map((k) => [k, MAT[k].n]), v: "pb" },
      { k: "t", n: "Зузаан t", opts: [["16", "16 мм"], ["18", "18 мм"], ["25", "25 мм"]], v: "18" },
      { k: "jn", n: "Холболт", opts: Object.entries(JN), v: "dowel" },
      { k: "back", n: "Ар хана", opts: [["rab", "Ховилд суулгах (8 мм)"], ["nail", "Араас нь хадах"]], v: "rab" },
      { k: "base", n: "Цокол 70 мм", bool: true, v: true },
      { k: "exp", n: "Задалсан харагдац", min: 0, max: 1, step: 0.05, v: 0 },
    ],
    actions: [{ k: "list", n: "Эсгэлтийн жагсаалт", pri: true, icon: "board" }, { k: "nest", n: "Хавтанд байрлуулах", icon: "dl" }, { k: "rules", n: "Дүрэм шалгах", icon: "check" }, { k: "expl", n: "Задлах / угсрах", icon: "eye" }],
    chart: { x: "Хавтан", y: "Ашиглалт, %", type: "line", series: [{ n: "Ашиглалт" }] },
    cols: ["Эд анги", "Тоо", "Урт, мм", "Өргөн, мм", "Зузаан, мм", "Материал", "Ирмэг, мм", "Ширхэг"],
    view: { pos: [0.4, 5.4, 12.6], target: [0, 2.6, 0] },
    reset() { listed = false; nested = false; info = null; build(); X.clearRows(); X.result(null); X.bars(null); },
    onParam(k) { if (k === "exp") return; build(); X.step(k === "jn" ? 1 : 0); if (nested) { info = nest(); X.bars(sheets.map((s, i) => [`№${i + 1}`, +s.use.toFixed(1), s.use >= 75 ? "#16a34a" : s.use >= 55 ? "#f59e0b" : "#e11d48"])); } },
    onAction(k) {
      if (k === "list") {
        X.clearRows(); const m = mt(); for (const p of parts) X.row([p.n, p.q, Math.round(p.L), Math.round(p.w), p.back ? 3 : tt(), p.back ? "HDF" : m.n, Math.round(p.eb * p.q), p.gr && m.gr ? "уртын дагуу" : "—"]);
        listed = true; X.step(1); X.step(2); X.result(`<b>Эсгэлтийн жагсаалт:</b> ${parts.reduce((a, p) => a + p.q, 0)} эд анги; холболт ${joints} (${JN[P.jn]}): дюбель ${hw.dw}, эксцентрик ${hw.cam}, цавуу ≈ ${nf(hw.glue, 1)} м; ирмэгийн тууз (${mt().eb}) ${nf(parts.reduce((a, p) => a + p.q * p.eb, 0) / 1000, 2)} м. Хэвтээ эд анги L = W − 2t${P.jn === "dado" ? " + 2·t/3" : P.jn === "mt" ? " + 2·12" : ""} = ${Math.round(parts[1].L)} мм.`); dirty = true;
      } else if (k === "nest") {
        info = nest(); nested = true; X.step(3); X.chartCfg({ x: "Хавтан", y: "Ашиглалт, %" }); X.bars(sheets.map((s, i) => [`№${i + 1}`, +s.use.toFixed(1), s.use >= 75 ? "#16a34a" : s.use >= 55 ? "#f59e0b" : "#e11d48"]));
        X.result(`<b>Байрлуулалт:</b> ${mt().n} ${mt().sw}×${mt().sh} мм — <b>${sheets.length} хавтан</b>, эд ангийн талбай ${nf(info.area, 2)} м², нийт ашиглалт <b>${nf(info.Y, 1)} %</b>${info.over ? `, ${info.over} эд анги хавтанд багтахгүй (наалт шаардлагатай)` : ""}; ар хана HDF ${info.nb} хавтан. Өртөг ≈ <b>${mnt(info.cost)}</b> (хавтан, ирмэг ${nf(info.ebL, 1)} м, тоноглол). ${mt().gr ? "Ширхэгтэй материал — эд ангийг эргүүлээгүй." : "Ширхэггүй — эргүүлэхийг зөвшөөрсөн."}`); dirty = true;
      } else if (k === "rules") { const r = rules(); X.step(4); X.result("<b>Дизайны шалгалт:</b><br>" + r.join("<br>")); }
      else if (k === "expl") X.setParam("exp", +P.exp > 0.5 ? 0 : 1);
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const tg = clamp(+P.exp, 0, 1);
      if (Math.abs(ex - tg) > 1e-3) { ex = ex < 0 ? tg : lerp(ex, tg, Math.min(1, dt * 6)); for (const o of meshes) o.m.position.set(o.p[0] + o.d[0] * ex * 1.2, o.p[1] + o.d[1] * ex * 1.2, o.p[2] + o.d[2] * ex * 1.4); }
      grp3.rotation.y = -0.35 + ex * 0.25;
      if (dirty && g10(dt)) { dirty = false; draw(info); }
    },
    read() {
      const t = tt(), Lin = +P.W - 2 * t; return [["Хэвтээ эд ангийн урт", Math.round(parts[1]?.L || 0), "мм"], ["L_in = W − 2t", Lin, "мм"], ["Холболт / элемент", `${joints} / ${hw.dw + hw.cam}`], ["Эд ангийн тоо", parts.reduce((a, p) => a + p.q, 0)],
        ["Хавтан / ашиглалт", info ? `${sheets.length} / ${nf(info.Y, 1)} %` : "—"], ["Өртөг", info ? mnt(info.cost) : "—"]];
    },
    busy: () => false,
    snap: () => ({ ls: listed, ns: nested }),
    load(s) { if (!s) return; listed = !!s.ls; const nn = !!s.ns; if (nn) { info = nest(); nested = true; } else { nested = false; info = null; } dirty = true; },
    dispose() { B.free(); if (pm) { pm.map?.dispose(); pm.dispose(); } },
  };
  return I;
};

/* ======================= furn — тавилгын бүтэц: тавиурын хотойлт, мөлхөлт, тулгуурын даац ======================= */
M.furn = (X) => {
  const P = X.p, B = bag(), S = 0.005, EXG = 6, NBK = 120, G = 9.81;
  // E ГПа, f_m МПа (дундаж MOR), k_def (EN 1995-1-1, ашиглалтын анги 1), k_mod (байнгын ачаалал), тээгийн даац Н (5 мм ган тээг, сургалтын)
  const MAT = {
    pb: { n: "ДСП (P2) меламин", E: 2.2, f: 11, kdef: 2.25, kmod: 0.3, pin: 250, c: "#f5f5f4" }, mdf: { n: "MDF", E: 3.0, f: 20, kdef: 2.25, kmod: 0.3, pin: 400, c: "#d6c7b0" },
    ply: { n: "Хусан фанер", E: 8.0, f: 40, kdef: 0.8, kmod: 0.6, pin: 600, c: "#ecdcbf" }, pine: { n: "Нарсан мебель хавтан", E: 9.0, f: 35, kdef: 0.6, kmod: 0.6, pin: 700, c: "#e8c48d" },
    oak: { n: "Царсан хавтан", E: 11.0, f: 50, kdef: 0.6, kmod: 0.6, pin: 800, c: "#b98d5a" },
  };
  const SUP = { pin: ["Тээг (чөлөөт тулгуур)", 5 / 384, 8], fix: ["Ховилд цавуудсан (хагас хатуу)", 2.5 / 384, 12], mid: ["Дунд тулгууртай (2 алгас)", 0.00541, 8] };
  let seed = 1, st = "idle", qc = 0, tc = 0, qf = NaN, fm = "", lstep = 0, acc = 0, dirty = true, books = [], n0 = 0, g10 = gate(10);
  const mt = () => MAT[own(MAT, P.mat) ? P.mat : "pb"], sp = () => SUP[own(SUP, P.sup) ? P.sup : "pin"];
  // хувиргасан огтлол: хавтан b×t (E_p) + урд хатууруулагч 20×h_n (E_n = 10 ГПа), дээд тал нь тэгш
  function sect() {
    const b = +P.b, t = +P.t, hn = +P.hn, n = 10 / mt().E, A1 = b * t, y1 = -t / 2, A2 = hn > 0 ? n * 20 * hn : 0, y2 = -hn / 2;
    const yc = (A1 * y1 + A2 * y2) / (A1 + A2), I = b * t ** 3 / 12 + A1 * (y1 - yc) ** 2 + (hn > 0 ? n * 20 * hn ** 3 / 12 + A2 * (y2 - yc) ** 2 : 0);
    return { I, yb: Math.max(t, hn) + yc, yt: -yc, n, hb: hn > t ? 1 : 0 };
  }
  const Leff = () => (P.sup === "mid" ? +P.L / 2 : +P.L);
  const phi = (days) => 1 - Math.exp(-Math.pow(Math.max(days, 0) / 180, 0.35));
  function calc(q, days) { // q кг/м
    const m = mt(), s = sect(), [, k, mk] = sp(), L = Leff(), w = q * G / 1000; // Н/мм
    const wi = k * w * L ** 4 / (m.E * 1e3 * s.I), wt = wi * (1 + m.kdef * phi(days)), wf = wi * (1 + m.kdef), M = w * L * L / mk;
    const sig = M * s.yb / s.I * (s.hb ? s.n : 1), R = w * +P.L / (P.sup === "mid" ? 2.6 : 2) / 2; // тээг бүрт (2 тээг/үзүүр)
    return { wi, wt, wf, sig, R, M, I: s.I };
  }
  // эвдрэх ачаалал: σ = f_m эсвэл тээгийн даац (зөвхөн тээгт тулгуурт)
  const qFail = () => { const c1 = calc(1, 0), m = mt(), qs = m.f / c1.sig, qp = P.sup === "pin" ? m.pin / c1.R : Infinity; return qs <= qp ? [qs, "хавтан гулзайлтаар хугарав (σ = f_m)"] : [qp, "тээгийн нүх няцарч тавиур унав"]; };

  /* ---- 3D: шүүгээний хажуу хана, хотойх тавиур (flexBox), ном (InstancedMesh), индикатор ---- */
  const shG = new T.Group(); shG.position.set(-1.4, 0, 0); X.g.add(shG); let flex = [], shM = [], sideM = [], bkIM = null, pins = [];
  const shelfMat = B(new T.MeshStandardMaterial({ roughness: 0.55 })), noseMat = B(mtl(X, "#b07a3c", { r: 0.6 })), carM = B(mtl(X, "#e7e5e4", { r: 0.5 }));
  bkIM = imesh(X, new T.BoxGeometry(1, 1, 1), B(new T.MeshStandardMaterial({ roughness: 0.75 })), NBK, shG); X.tag(bkIM, "Ном — жигд тархсан ачаалал q, кг/м");
  const dial = X.device({ w: 0.9, h: 0.9, d: 0.35, color: "#f8fafc", screen: { w: 0.72, h: 0.32, y: 0.62, fg: "#111827", bg: "#e2e8f0" }, label: "0.01 мм" }); shG.add(dial.g);
  const plg = X.cyl(0.025, 0.025, 1, "#94a3b8", { m: 0.9 }); shG.add(plg); X.tag(dial.g, "Индикатор (цагон төрлийн) — дунд цэгийн хотойлт w");
  const crack = X.box(0.06, 0.1, 1, "#1c1917"); crack.visible = false; shG.add(crack);
  const { g: sg, scr } = stand(X, 4.0, 2.6, 2.0, { px: 800 }); X.add(sg, 4.8, 0, -1.2, -0.3);
  const YS = 2.4;
  function build() {
    for (const m of [...shM, ...sideM, ...pins]) { shG.remove(m); m.geometry.dispose(); } shM = []; sideM = []; pins = []; flex = [];
    const L = +P.L * S, b = +P.b * S, t = +P.t * S, hn = +P.hn * S, m = mt(), H = 5.0;
    const [cv] = woodCv(m.c, m.c, { w: 256, h: 64, ring: P.mat === "pine" || P.mat === "oak" || P.mat === "ply" ? 8 : 400, seed: 3 }); const old = shelfMat.map; shelfMat.map = ctex(cv); shelfMat.needsUpdate = true; old?.dispose();
    const f1 = flexBox(L, t, b, 48); const sm = new T.Mesh(f1.g, shelfMat); sm.position.set(0, YS - t, 0); shG.add(sm); flex.push(f1); shM.push(sm); X.tag(sm, `Тавиур ${+P.L}×${+P.b}×${+P.t} мм — ${m.n}`);
    if (hn > 0) { const f2 = flexBox(L, hn, 20 * S, 48); const nm = new T.Mesh(f2.g, noseMat); nm.position.set(0, YS - hn, b / 2 + 10 * S); shG.add(nm); flex.push(f2); shM.push(nm); X.tag(nm, `Урд ирмэгийн хатууруулагч 20×${+P.hn} мм (бүтэн мод)`); }
    for (const sx of [-1, 1]) { const sd = new T.Mesh(boxG(0.09, H, b + 0.3), carM); sd.position.set(sx * (L / 2 + 0.045), 0, 0); shG.add(sd); sideM.push(sd); }
    const bk = new T.Mesh(boxG(L + 0.18, H, 0.03), carM); bk.position.set(0, 0, -b / 2 - 0.17); shG.add(bk); sideM.push(bk);
    if (P.sup === "mid") { const md = new T.Mesh(boxG(0.09, YS - t, b), carM); md.position.set(0, 0, 0); shG.add(md); sideM.push(md); }
    if (P.sup === "pin") for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const pn = rod(X, 0.025, 0.12, "#cbd5e1", "x"); pn.position.set(sx * (L / 2 - 0.04), YS - t - 0.03, sz * b * 0.35); shG.add(pn); pins.push(pn); }
    const r = rng(seed); books = []; let x = -L / 2 + 0.03, row = 0; for (let i = 0; i < NBK; i++) { const th = (22 + r() * 22) * S, h = (180 + r() * 90) * S, d = Math.min(b * 0.9, (130 + r() * 90) * S); if (x + th > L / 2 - 0.03) { x = -L / 2 + 0.03; row++; } books.push({ x: x + th / 2, th, h, d, row, c: ["#991b1b", "#1e3a8a", "#065f46", "#92400e", "#6b21a8", "#334155", "#b45309"][(r() * 7) | 0] }); x += th + 0.004; }
    books.forEach((k, i) => bkIM.setColorAt(i, X.col(k.c))); if (bkIM.instanceColor) bkIM.instanceColor.needsUpdate = true; n0 = books.filter((k) => k.row === 0).length;
    dial.g.position.set(0, 0.3, b * 0.3); dirty = true; pose();
  }
  let wv = 0; const bendF = (x) => { const L = +P.L * S, u = x / L; return P.sup === "mid" ? -wv * Math.abs(Math.sin(TAU * u)) : P.sup === "fix" ? -wv * (Math.cos(TAU * u) + 1) / 2 : -wv * Math.cos(Math.PI * u); };
  function pose() {
    const c = calc(qc, tc), wmm = st === "broken" ? c.wt * 4 : c.wt, t = +P.t * S, L = +P.L * S; wv = wmm * S * EXG; for (const f of flex) f.bend(bendF);
    // ном: эгнээ 0 — босоо (q ≤ q_ашиглалт хүртэл дүүрнэ), эгнээ 1 — эвдэх туршилтад дээр нь хэвтээ овоолго
    const r0 = clamp(qc / Math.max(+P.q, 1), 0, 1), r1 = clamp(qc / Math.max(+P.q, 1) - 1, 0, 2), z0 = -(+P.b * S) / 2;
    let j = 0; books.forEach((k, i) => {
      if (k.row === 0 && i < Math.round(n0 * r0)) put(bkIM, i, k.x, YS + bendF(k.x) + k.h / 2, z0 + k.d / 2 + 0.02, k.th, k.h, k.d);
      else if (k.row > 0 && j < Math.round(n0 * r1)) { const x = -L / 2 + ((j % 4) + 0.5) * L / 4; put(bkIM, i, x, YS + bendF(x) + 1.4 + ((j / 4) | 0) * 0.16, z0 + 0.7, L / 4 * 0.85, 0.15, k.d, 0, 0.1 * ((j % 3) - 1)); j++; }
      else hide(bkIM, i);
    });
    bkIM.instanceMatrix.needsUpdate = true;
    const wm = -bendF(P.sup === "mid" ? L / 4 : 0); plg.position.set(P.sup === "mid" ? L / 4 : 0, 1.2, +P.b * S * 0.3); plg.scale.y = Math.max(0.05, YS - t - wm - 1.2);
    dial.g.position.x = P.sup === "mid" ? L / 4 : 0; crack.visible = st === "broken" && fm.startsWith("хавтан"); crack.position.set(0, YS - t - wm - 0.02, 0); crack.scale.z = +P.b * S;
    dial.scr.set([nf(c.wt, 2) + " мм"]);
  }
  function draw() {
    const c = calc(qc, tc), m = mt(), L = +P.L;
    scr.set((ctx, W, H) => {
      txt(ctx, `${m.n} · L ${L} · t ${+P.t} · ${sp()[0].split(" (")[0]}`, 18, 26, { f: F(23), c: "#e2e8f0", mw: W - 36 });
      const rows = [["q", `${nf(qc, 1)} кг/м`], ["EI", `${nf(m.E * c.I / 1e6, 1)} Н·м²`], ["w_inst", `${nf(c.wi, 2)} мм (L/${Math.round(L / Math.max(c.wi, 1e-6))})`], ["w(t)", `${nf(c.wt, 2)} мм · ${tc >= 365 ? nf(tc / 365, 1) + " жил" : Math.round(tc) + " хоног"}`], ["w_fin = w(1+k_def)", `${nf(c.wf, 2)} мм`], ["σ / f_m", `${nf(c.sig, 2)} / ${m.f} МПа`], ["Тээгт R", `${nf(c.R, 0)} / ${m.pin} Н`]];
      let y = 64; for (const [a, b] of rows) { txt(ctx, a, 18, y, { f: F(20, 600), c: "#94a3b8" }); txt(ctx, b, W - 18, y, { f: F(21), c: "#f8fafc", a: "right", mw: W * 0.62 }); y += 33; }
      if (st === "broken") txt(ctx, "ЭВДЭРСЭН: " + fm, 18, H - 22, { f: F(20), c: "#f87171", mw: W - 36 });
    });
  }
  const CH_Q = { x: "Ачаалал q, кг/м", y: "Хотойлт w, мм", type: "both", series: [{ n: "w_inst (хэмжилт)", c: "#2563eb" }, { n: "Онол 5qL⁴/384EI", c: "#94a3b8" }, { n: "Эвдэх туршилт", c: "#e11d48" }] };
  const CH_T = { x: "lg t, хоног", y: "Хотойлт w, мм", type: "line", series: [{ n: "w(t) мөлхөлт", c: "#7c3aed" }], lines: [] };
  function verdict(c) {
    const L = +P.L, okI = c.wi <= L / 300, okF = c.wf <= L / 200, m = mt(), sd = c.sig / (m.kmod * m.f / 1.3), okP = P.sup !== "pin" || c.R <= m.pin / 1.5;
    return { ok: okI && okF && sd <= 1 && okP, txt: `w<sub>inst</sub> = ${nf(c.wi, 2)} мм ${okI ? "≤" : ">"} L/300 = ${nf(L / 300, 1)}; w<sub>fin</sub> = w<sub>inst</sub>(1 + k<sub>def</sub> = ${m.kdef}) = ${nf(c.wf, 2)} мм ${okF ? "≤" : ">"} L/200 = ${nf(L / 200, 1)}; σ = ${nf(c.sig, 2)} МПа, σ/(k<sub>mod</sub>·f<sub>m</sub>/γ<sub>M</sub>) = ${nf(sd, 2)}; ${P.sup === "pin" ? `тээгт ${nf(c.R, 0)} Н (даац ${m.pin}/1.5)` : "холболтоор тулгуурласан"}` };
  }
  const I = {
    title: "Тавилгын бүтэц: тавиурын хотойлт, мөлхөлт (k_def), тулгуурын нөхцөл ба холболтын даац",
    goal: "Номын шүүгээний тавиурыг <b>жигд тархсан ачаалал</b>-аар ачаалж индикатороор <b>хотойлт</b>-ыг хэмжих, онолын <b>w = k·qL⁴/(EI)</b>-тэй харьцуулах; <b>тулгуурын нөхцөл</b> (тээг, ховилд цавуудсан, дунд тулгуур), <b>урд ирмэгийн хатууруулагч</b> (хувиргасан огтлол), <b>материал</b>-ын нөлөөг судлах; <b>мөлхөлт k<sub>def</sub></b> (EN 1995-1-1)-ээр урт хугацааны хотойлт, <b>тээгийн даац</b>, эвдрэх ачааллыг тодорхойлж хэмжээг сонгох.",
    kit: ["Шүүгээний загвар, солих тавиурууд (ДСП, MDF, фанер, бүтэн мод)", "Цагон индикатор 0.01 мм, соронзон суурь", "Жигд ачаалал (ном, жин 1 кг)", "5 мм ган тээг, ховил, дунд тулгуур", "Бүтэн модон хатууруулагч 20×h мм"],
    theory: "<p><b>Хотойлт:</b> w = k·q·L⁴/(E·I); чөлөөт тулгуурт k = 5/384, хагас хатуу бэхэлгээнд ≈ 2.5/384, хоёр алгасад (L/2) 0.00541. Момент M = qL²/8 (12, 8), хүчдэл σ = M·y/I.</p>" +
      "<p><b>Хувиргасан огтлол:</b> n = E<sub>хатууруулагч</sub>/E<sub>хавтан</sub>; хатууруулагчийн өргөнийг n дахин өргөсгөж тэнхлэг y<sub>c</sub>, I<sub>eff</sub>-ийг олно — I ∝ h³ тул нимгэн хавтанд 30–40 мм хатууруулагч хотойлтыг хэд дахин бууруулна.</p>" +
      "<p><b>Мөлхөлт:</b> w(t) = w<sub>inst</sub>·(1 + k<sub>def</sub>·φ(t)), w<sub>fin</sub> = w<sub>inst</sub>(1 + k<sub>def</sub>); EN 1995-1-1-ийн ашиглалтын анги 1-д k<sub>def</sub>: бүтэн мод 0.6, фанер 0.8, ДСП/MDF 2.25 — ДСП-ийн тавиур жилийн дотор хоёр дахин хотойдог. Бат бөх: σ ≤ k<sub>mod</sub>·f<sub>m</sub>/γ<sub>M</sub>.</p>" +
      "<p><b>Шалгуур (сургалтын):</b> w<sub>inst</sub> ≤ L/300, w<sub>fin</sub> ≤ L/200; тээгийн даац ≥ 1.5·R. Туршилтын ачаалал — EN 16122-ийн жишгээр (тавиурын талбайд 1.5 кг/дм², сургалтын).</p>",
    safety: "Ачааллыг жигд, аажмаар тавих; эвдэх туршилтад шүүгээг хананд бэхэлж, хамгаалалтын тор; унах ачааллын доор хөлөө байлгахгүй; индикаторыг ачаалал тавихаас өмнө тэглэх.",
    steps: ["Тавиурын материал, хэмжээ, тулгуурыг тохируулж индикаторыг тэглэнэ", "Ачааллыг алхамтай тавьж w-г хэмжин онолтой харьцуулна", "Хатууруулагч, тулгуурын нөхцөлийн нөлөөг харьцуулна", "Мөлхөлтийн туршилтаар w_fin-ийг тодорхойлно", "Эвдэх туршилтаар даацын нөөцийг тогтооно"],
    params: [
      { k: "mat", n: "Тавиурын материал", opts: Object.keys(MAT).map((k) => [k, MAT[k].n]), v: "pb" },
      { k: "L", n: "Алгас L", u: "мм", min: 400, max: 1200, step: 10, v: 800 }, { k: "b", n: "Гүн b", u: "мм", min: 200, max: 400, step: 10, v: 280 }, { k: "t", n: "Зузаан t", u: "мм", min: 16, max: 30, step: 1, v: 18 },
      { k: "sup", n: "Тулгуур", opts: Object.keys(SUP).map((k) => [k, SUP[k][0]]), v: "pin" },
      { k: "hn", n: "Урд хатууруулагч h_n (0 — байхгүй)", u: "мм", min: 0, max: 60, step: 5, v: 0 },
      { k: "q", n: "Ачаалал q", u: "кг/м", min: 5, max: 80, step: 1, v: 35 },
    ],
    actions: [{ k: "load", n: "Ачаалах (6 алхам)", pri: true, icon: "play" }, { k: "creep", n: "Мөлхөлт: 10 жил", icon: "timer" }, { k: "brk", n: "Эвдэх туршилт", icon: "bolt" }, { k: "en", n: "EN 16122 ачаалал тавих", icon: "check" }, { k: "unl", n: "Ачаалал авах", icon: "reset" }],
    chart: CH_Q,
    cols: ["Материал", "L, мм", "t, мм", "Тулгуур", "h_n, мм", "q, кг/м", "w_inst, мм", "w_fin, мм", "L/w_fin", "σ, МПа", "Дүгнэлт"],
    view: { pos: [0.6, 5.2, 11.4], target: [0.4, 2.2, 0] },
    reset() { seed = newSeed(); st = "idle"; qc = 0; tc = 0; qf = NaN; fm = ""; build(); X.chartCfg(CH_Q); X.clearRows(); X.result(null); },
    onParam(k) {
      if (st === "load" || st === "break" || st === "creep") { X.note("Туршилт явагдаж байна", true); return; }
      if (k !== "q") { if (st === "broken") { st = "idle"; qc = 0; } tc = 0; build(); X.step(k === "hn" || k === "sup" ? 2 : 0); }
      else if (st !== "broken" && qc > 0) qc = +P.q;
      dirty = true; pose();
    },
    onAction(k) {
      if (st === "load" || st === "break" || st === "creep") { X.note("Туршилт явагдаж байна"); return; }
      if (k === "load") { if (st === "broken") { X.note("Тавиур эвдэрсэн — «Ачаалал авах»", true); return; } st = "load"; qc = 0; tc = 0; lstep = 0; acc = 0; X.chartCfg(CH_Q); const pts = []; for (let i = 0; i <= 20; i++) { const q = +P.q * 1.3 * i / 20; pts.push([q, calc(q, 0).wi]); } X.plotSet(1, pts); X.step(0); }
      else if (k === "creep") { if (st === "broken") return; if (qc <= 0) { qc = +P.q; } st = "creep"; tc = 1; X.chartCfg(CH_T); X.step(3); }
      else if (k === "brk") { if (st === "broken") return; st = "break"; tc = 0; if (qc <= 0) qc = 0; X.step(4); }
      else if (k === "en") { X.setParam("q", Math.round(1.5 * +P.b / 100 * 10)); if (qc > 0 && st !== "broken") qc = +P.q; X.note(`EN 16122 (сургалтын): 1.5 кг/дм² × ${+P.b / 100} дм = ${Math.round(1.5 * +P.b / 10)} кг/м`); }
      else if (k === "unl") { st = "idle"; qc = 0; tc = 0; fm = ""; X.chartCfg(CH_Q); }
      dirty = true; pose();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); let ch = false;
      if (st === "load") { acc += dt; if (acc >= 0.5) { acc = 0; lstep++; qc = +P.q * lstep / 6; const r = rng(seed + lstep * 17), w = calc(qc, 0).wi * (1 + 0.02 * r.g()) + 0.01 * r.g(); X.plot(0, +qc.toFixed(2), +w.toFixed(3)); ch = true;
        if (lstep >= 6) { st = "idle"; const c = calc(qc, 0), v = verdict(c); X.row([mt().n.split(" ")[0], +P.L, +P.t, sp()[0].split(" (")[0], +P.hn, +P.q, nf(w, 2), nf(c.wf, 2), Math.round(+P.L / c.wf), nf(c.sig, 2), v.ok ? "тэнцсэн" : "тэнцээгүй"]); X.step(1); X.result(`<b>Ачааллын туршилт:</b> ${v.txt}. <b>${v.ok ? "Тавиур шаардлага хангана." : "Хэмжээ хүрэлцэхгүй — зузаан, хатууруулагч, дунд тулгуур эсвэл илүү хатуу материал."}</b>`); } } }
      else if (st === "creep") { tc = Math.min(3650, tc * Math.exp(dt * 2.2)); X.plot(0, +Math.log10(tc).toFixed(3), +calc(qc, tc).wt.toFixed(3)); ch = true;
        if (tc >= 3650) { st = "idle"; const c = calc(qc, tc); X.result(`<b>Мөлхөлт (10 жил):</b> w<sub>inst</sub> = ${nf(c.wi, 2)} мм → w(10 жил) = <b>${nf(c.wt, 2)} мм</b> (${nf(c.wt / c.wi, 2)} дахин), w<sub>fin</sub> = ${nf(c.wf, 2)} мм; k<sub>def</sub> = ${mt().kdef} — ${mt().kdef > 1 ? "хавтан материалын мөлхөлт их: тавиурын алгасыг богиносго." : "бүтэн мод/фанерын мөлхөлт бага."}`); } }
      else if (st === "break") { qc += dt * 25; const [qF, why] = qFail(); X.plot(2, +qc.toFixed(2), +calc(qc, 0).wi.toFixed(3)); ch = true;
        if (qc >= qF) { qc = qF; qf = qF; fm = why; st = "broken"; const c = calc(qF, 0); X.row([mt().n.split(" ")[0], +P.L, +P.t, sp()[0].split(" (")[0], +P.hn, nf(qF, 1), nf(c.wi, 2), "—", "—", nf(c.sig, 2), "эвдэрсэн"]); X.result(`<b>Эвдэх туршилт:</b> q<sub>u</sub> = <b>${nf(qF, 1)} кг/м</b> — ${why}. Ашиглалтын ачаалал ${+P.q} кг/м-д нөөцийн коэффициент ${nf(qF / +P.q, 2)}.`); } }
      if (ch) { pose(); dirty = true; }
      if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() { const c = calc(qc, tc); return [["q одоо", nf(qc, 1), "кг/м"], ["w_inst / w(t)", `${nf(c.wi, 2)} / ${nf(c.wt, 2)}`, "мм"], ["w_fin", nf(c.wf, 2), "мм"], ["I_eff", nf(c.I / 1e4, 1), "см⁴"], ["σ", nf(c.sig, 2), "МПа"], ["Тээгт R", nf(c.R, 0), "Н"], ["Эвдрэх q_u", Number.isFinite(qf) ? nf(qf, 1) : nf(qFail()[0], 1) + " (онол)", "кг/м"]]; },
    busy: () => st === "load" || st === "creep" || st === "break",
    snap: () => ({ seed, st, qc: +qc.toFixed(3), tc: +tc.toFixed(3), qf: Number.isFinite(qf) ? +qf.toFixed(3) : null, fm, ls: lstep }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; build(); }
      st = oneOf(s.st, ["idle", "load", "creep", "break", "broken"], "idle"); qc = num(s.qc, 0, 0, 500); tc = num(s.tc, 0, 0, 3650); qf = s.qf == null ? NaN : num(s.qf, NaN, 0, 1000); lstep = clamp(s.ls | 0, 0, 6);
      fm = typeof s.fm === "string" ? s.fm.slice(0, 80) : ""; X.chartCfg(st === "creep" ? CH_T : CH_Q); pose(); dirty = true;
    },
    dispose() { B.free(); shelfMat.map?.dispose(); },
  };
  return I;
};

/* ======================= finish — гадаргуу: зүлгүүрийн дараалал, лакны хальс, гялалзалт ======================= */
M.finish = (X) => {
  const P = X.p, B = bag(), low = isLow(), ND = low ? 60 : 160;
  const GR = { P60: 269, P80: 201, P100: 162, P120: 125, P150: 100, P180: 82, P220: 68, P240: 58.5, P320: 46.2, P400: 35 }; // FEPA P — ширхэгийн дундаж хэмжээ, мкм
  // бүрээс: хатуу бодисын эзлэхүүний хувь, нэг давхаргын WFT-ийн дээд хязгаар, хатах хугацаа (ц), ширхэг сэргээх эсэх
  const PROD = { nc: { n: "Нитро лак (NC)", sol: 0.22, max: 100, dry: 0.5, raise: 0 }, pu: { n: "2K полиуретан (PU)", sol: 0.4, max: 150, dry: 4, raise: 0 }, wb: { n: "Усан суурьт акрил (WB)", sol: 0.32, max: 120, dry: 1, raise: 1 }, uv: { n: "UV хатуурах лак", sol: 0.95, max: 60, dry: 0.02, raise: 0 } };
  const SHEEN = { matt: ["Бүдэг (matt)", 20], satin: ["Хагас бүдэг (satin)", 45], gloss: ["Гялгар (gloss)", 90] };
  const GUN = { hvlp: ["HVLP (TE 65 %)", 0.65], conv: ["Ердийн агаарт (TE 40 %)", 0.4], airless: ["Airless (TE 50 %)", 0.5] };
  const SURF = { planed: ["Хуулсан (рейсмус) Ra 6, хутганы мөр 30 мкм", 6, 30], sawn: ["Хөрөөдсөн Ra 18, зураас 110 мкм", 18, 110] };
  let seed = 1, n = 0, Ra = 6, dres = 30, lastG = "", passes = 0, dust = 0, coats = [], dft = 0, nibs = 0, grain = 0, wet = 0, sagged = 0, dirty = true, anim = 0, kind = "", meas = null, g10 = gate(10), g5 = gate(5);
  const raOf = (g) => 0.045 * GR[g], rzOf = (g) => 5 * raOf(g), dlt = (g) => 0.12 * GR[g];
  const pr = () => PROD[own(PROD, P.prod) ? P.prod : "pu"];
  const wftOf = () => { const q = +P.Q / 60 * 1000, te = (GUN[own(GUN, P.gun) ? P.gun : "hvlp"] || GUN.hvlp)[1], v = +P.v * 1000, pitch = +P.w / 2; return q * te / (v * pitch) * 1000; };
  // хальсны гадаргуу: суурийн барзгар хальсаар тэгшрэх (λ = 25 мкм), тоосны бөөм, урсалт; гялалзалт G60 = G_max·exp(−Ra_f/0.4) — сургалтын
  const raF = () => coats.length ? Ra * Math.exp(-dft / 25) + 0.06 + 0.5 * nibs + 0.4 * sagged : Ra;
  const gloss = () => coats.length ? (SHEEN[own(SHEEN, P.sheen) ? P.sheen : "satin"][1]) * Math.exp(-raF() / 0.4) : 2 + 6 * Math.exp(-Ra / 3);
  const xcut = () => { let c = 0; if (coats.some((k) => k.nod)) c++; if (lastG === "P400") c++; if (dft > 150) c++; if (coats.some((k) => k.dust)) c++; if (coats.some((k) => k.wetOn)) c += 2; return clamp(c, 0, 5); };
  const OAK = { c1: "#c69c6d", c2: "#7d5a33" }, sp = () => (P.sp === "oak" ? OAK : spOf(P.sp));

  /* ---- 3D: ажлын ширээ, хавтан (MeshPhysical + clearcoat), эксцентрик зүлгүүр, шүршигч буу, хэмжүүр ---- */
  X.add(X.rbox(9.5, 1.0, 4.6, 0.06, "#64748b", { m: 0.3 }), -1.2, 0, 0);
  const [pcv, pcx] = canvas(1024, 512), pTex = B(ctex(pcv));
  const pan = new T.Mesh(boxG(7.0, 0.18, 3.2), B(new T.MeshPhysicalMaterial({ map: pTex, roughness: 0.8, clearcoat: 0, clearcoatRoughness: 0.4 }))); pan.position.set(-1.2, 1.0, 0); X.g.add(pan);
  X.tag(pan, "Хавтан (шпонтой самбар) — зүлгэж, лак түрхэх гадаргуу");
  const sander = new T.Group(); X.g.add(sander); sander.add(X.cyl(0.55, 0.55, 0.08, "#111827")); const disc = X.cyl(0.54, 0.54, 0.03, "#b45309"); sander.add(disc);
  const sb = X.cyl(0.42, 0.5, 0.5, "#1d4ed8", { m: 0.3 }); sb.position.y = 0.08; sander.add(sb); const hdl = X.box(0.3, 0.3, 0.9, "#111827"); hdl.position.set(0, 0.5, -0.2); sander.add(hdl);
  X.tag(sb, "Эксцентрик зүлгүүр Ø125 мм (5 мм тойрог), тоос сорогчтой");
  const gun = new T.Group(); X.g.add(gun); const gb = X.box(0.3, 0.5, 0.7, "#dc2626", { m: 0.4 }); gun.add(gb); const cup = X.cyl(0.18, 0.2, 0.55, "#e5e7eb", { op: 0.7 }); cup.position.set(0, 0.45, -0.1); gun.add(cup);
  const coneM = B(new T.MeshBasicMaterial({ color: X.col("#fde68a"), transparent: true, opacity: 0.25, depthWrite: false })); const cone = new T.Mesh(new T.ConeGeometry(0.6, 1.4, 24, 1, true), coneM); cone.position.y = -0.75; gun.add(cone); X.tag(gb, "HVLP шүршигч буу: урсгал Q, хурд v, цацлын өргөн w");
  const dg = new T.BufferGeometry(), da = new Float32Array(ND * 3), dv = new Float32Array(ND * 3); dg.setAttribute("position", new T.BufferAttribute(da, 3)); for (let i = 0; i < ND; i++) da[i * 3 + 1] = -5;
  const dpm = B(new T.PointsMaterial({ color: X.col("#d6c3a0"), size: 0.06, transparent: true, opacity: 0.7, depthWrite: false })), dust3 = new T.Points(dg, dpm); X.g.add(dust3); const dr = rng(23), cSpr = X.col("#fef3c7"), cDst = X.col("#d6c3a0");
  const gm = X.device({ w: 1.3, h: 0.8, d: 0.6, color: "#111827", screen: { w: 1.0, h: 0.4, y: 0.52, bg: "#020617", fg: "#7dffb2" }, label: "60°" }); X.add(gm.g, 3.4, 1.0, 1.4); X.tag(gm.g, "Гялалзалт хэмжигч 60° (ISO 2813)");
  const dm = X.device({ w: 1.0, h: 0.7, d: 0.5, color: "#f59e0b", screen: { w: 0.8, h: 0.34, y: 0.45, bg: "#020617", fg: "#fde68a" }, label: "DFT" }); X.add(dm.g, 3.4, 1.0, -0.4); X.tag(dm.g, "Хальсны зузаан хэмжигч (хэт авиан) ба нойтон хальсны сам");
  const { g: sg, scr } = stand(X, 3.6, 2.4, 2.1, { px: 768 }); X.add(sg, 5.6, 0, -1.6, -0.35);
  function drawPanel() {
    const s = sp(), [cv] = woodCv(s.c1, s.c2, { w: 1024, h: 512, ring: P.sp === "oak" ? 14 : 9, seed: seed }); pcx.drawImage(cv, 0, 0);
    const r = rng(seed + 5), deep = Math.max(0, dres - 8);
    pcx.strokeStyle = coats.length ? "rgba(60,30,10,0.35)" : "rgba(255,255,255,0.35)"; for (let i = 0; i < Math.min(220, deep * 2.2); i++) { const x = r() * 1024, y = r() * 512, rr = 6 + r() * 18; pcx.lineWidth = 0.6 + deep / 60; pcx.beginPath(); pcx.arc(x, y, rr, r() * 6, r() * 6 + 1.6); pcx.stroke(); }
    if (lastG === "" && P.surf === "planed") { pcx.strokeStyle = "rgba(90,50,20,0.25)"; pcx.lineWidth = 2; for (let x = 0; x < 1024; x += 18) { pcx.beginPath(); pcx.moveTo(x, 0); pcx.lineTo(x, 512); pcx.stroke(); } }
    if (nibs) { pcx.fillStyle = "rgba(40,20,5,0.6)"; for (let i = 0; i < 160 * nibs; i++) pcx.fillRect(r() * 1024, r() * 512, 2, 2); }
    if (sagged) { pcx.fillStyle = "rgba(120,70,20,0.35)"; for (let i = 0; i < 8; i++) { const x = r() * 1000; pcx.fillRect(x, 300 + r() * 120, 10, 60 + r() * 90); } }
    pTex.needsUpdate = true; const mm = pan.material, g = gloss();
    mm.clearcoat = coats.length ? 1 : 0; mm.clearcoatRoughness = clamp(0.62 - g / 160, 0.03, 0.62); mm.roughness = clamp(0.35 + Ra / 30, 0.35, 0.95);
  }
  function draw() {
    const g = gloss(), xc = xcut();
    scr.set((c, W, H) => {
      txt(c, `${pr().n} · ${SHEEN[P.sheen]?.[0] || ""}`, 18, 26, { f: F(23), c: "#e2e8f0", mw: W - 36 });
      const L = [["Сүүлийн ширхэглэл", lastG || "—"], ["Ra суурь / хальс", `${nf(Ra, 2)} / ${nf(raF(), 2)} мкм`], ["Үлдсэн гүн зураас", `${nf(dres, 1)} мкм`], ["WFT (тооцоо)", `${nf(wftOf(), 0)} мкм / ≤ ${pr().max}`], ["DFT нийт", `${nf(dft, 0)} мкм (${coats.length} давхарга)`], ["G60", `${nf(g, 0)} GU`], ["Тоос", dust ? "байна — арчих!" : "цэвэр"]];
      let y = 64; for (const [a, b] of L) { txt(c, a, 18, y, { f: F(20, 600), c: "#94a3b8" }); txt(c, b, W - 18, y, { f: F(21), c: a === "Тоос" && dust ? "#fca5a5" : "#f8fafc", a: "right", mw: W * 0.58 }); y += 33; }
      if (meas) txt(c, `ISO 2409 торон зүсэлт: анги ${xc}`, 18, H - 20, { f: F(20), c: xc <= 1 ? "#86efac" : "#fca5a5" });
    });
    gm.scr?.set([`${nf(g, 0)} GU`]); dm.scr?.set([`${nf(dft, 0)} мкм`]);
  }
  const log = (op, what, wft) => { n++; X.row([n, op, what, nf(Ra, 2), nf(dres, 1), wft == null ? "—" : nf(wft, 0), nf(dft, 0), nf(gloss(), 0)]); X.plot(0, n, +Ra.toFixed(2)); X.plot(1, n, +(dres / 10).toFixed(2)); };
  function sand() {
    const g = own(GR, P.grit) ? P.grit : "P120", d = dlt(g), coarse = lastG && GR[g] > GR[lastG] + 1;
    if (coats.length && wet) { X.note("Лак хатаагүй — эхлээд хатаа", true); return false; }
    if (coats.length) { X.note("Лакны давхарга хооронд «P320-оор зөөлөн зүлгэх» товчийг хэрэглэ", true); return false; }
    dres = Math.max(rzOf(g), dres - d); Ra = Math.max(raOf(g), dres / 5); if (grain) grain = 0; dust = 1; passes++;
    if (lastG && lastG !== g) { const ratio = GR[lastG] / GR[g]; if (ratio > 1.6) X.note(`${lastG} → ${g}: ширхэглэлийг алгассан (харьцаа ${nf(ratio, 2)} > 1.5) — өмнөх зураасыг арилгахад олон дамжлага хэрэгтэй`, true); }
    if (coarse) X.note("Бүдүүн ширхэглэл рүү буцлаа — шинэ гүн зураас үүсэв", true);
    lastG = g; log("Зүлгэх", g, null); X.step(0); return true;
  }
  function spray() {
    if (Ra > 4.5 && !coats.length) X.note("Суурь барзгар (Ra > 4.5 мкм) — зураас хальсаар тодорно", true);
    const p = pr(), wft = wftOf(), d = wft * p.sol, c = { prod: P.prod, wft, dft: d, dust: !!dust, wetOn: !!wet, nod: coats.length > 0 && !coats[coats.length - 1].den && P.prod === "pu" };
    if (wft > p.max) { sagged = 1; X.note(`WFT ${nf(wft, 0)} мкм > ${p.max} — босоо гадаргуу дээр урсалт (sag)`, true); }
    if (dust) { nibs = 1; X.note("Тоосыг арчаагүй — хальсанд бөөм (nibs) суув", true); }
    if (wet) X.note("Өмнөх давхарга хатаагүй байхад шүршлээ — уусгагч хоригдож цайрна/үрчлээтнэ", true);
    if (p.raise && !coats.length) { grain = 1; Ra += 2.2; X.note("Усан лак модны ширхгийг сэргээв — хатаасны дараа P320-оор зөөлөн зүлгэ"); }
    coats.push(c); dft += d; wet = 1; dust = 0; log("Шүрших", p.n.split(" (")[0], wft); X.step(1); X.step(2); return true;
  }
  const I = {
    title: "Модны гадаргуу боловсруулалт: зүлгүүрийн дараалал, лакны хальсны зузаан ба гялалзалт",
    goal: "Хуулсан шпонтой хавтанг <b>FEPA P ширхэглэлийн дарааллаар</b> зүлгэж, ширхэглэл бүрийн <b>зураасны гүн ба Ra</b>, өмнөх гүн зураасыг арилгахад шаардах дамжлагыг тооцох; <b>шүршигч бууны</b> урсгал, хурд, цацлын өргөн, дамжуулалтын үр ашгаас <b>нойтон хальсны зузаан WFT</b>, хатуу бодисын хувиар <b>хуурай хальс DFT</b>-ийг тооцож урсалтгүй давхарга тогтоох; <b>гялалзалт 60° (ISO 2813)</b>, <b>наалдац (ISO 2409)</b>-ыг хэмжиж дарааллыг оновчлох.",
    kit: ["Эксцентрик зүлгүүр Ø125 мм, тоос сорогч", "Зүлгүүрийн цаас FEPA P60–P400", "Наалдамхай даавуу (tack cloth)", "HVLP шүршигч буу, вискозиметр (DIN 4 мм аяга)", "Нойтон хальсны сам, хэт авианы DFT хэмжигч", "Гялалзалт хэмжигч 60°, торон зүсэгч (ISO 2409)"],
    theory: "<p><b>Зүлгэх:</b> P ширхэглэлийн дундаж хэмжээ d (P120 — 125 мкм, P180 — 82 мкм…); зураасны Ra ≈ 0.045·d, гүн Rz ≈ 5·Ra; нэг дамжлагаар ≈ 0.12·d мкм авна. Дараагийн ширхэглэл өмнөхийн хамгийн гүн зураасыг (Rz) бүрэн авах ёстой тул d<sub>i</sub>/d<sub>i+1</sub> ≤ 1.5 (нэг алхмаас илүү алгасахгүй) — эс тэгвээс эргэлдсэн зураас лакны дор тодорно.</p>" +
      "<p><b>Хальс:</b> WFT = Q·TE/(v·p), p = w·(1 − давхцал 50 %); <b>DFT = WFT·V<sub>хатуу</sub></b>. Нэг давхаргын WFT-ийн дээд хязгаараас хэтэрвэл урсалт; давхарга хооронд хатаах, PU-д P320-оор зөөлөн зүлгэх (механик наалдац); усан лак ширхэг сэргээнэ.</p>" +
      "<p><b>Гялалзалт:</b> хальсны гадаргуу Ra<sub>f</sub> ≈ Ra<sub>суурь</sub>·e<sup>−DFT/λ</sup> + бөөм; G60 = G<sub>max</sub>·e<sup>−Ra<sub>f</sub>/0.4</sup> (сургалтын); ISO 2813 — 60° геометр (10–70 GU), &gt; 70 GU бол 20°. <b>ISO 2409:</b> зүсэлтийн алхам DFT ≤ 60 мкм — 1 мм, 61–120 — 2 мм, 121–250 — 3 мм; анги 0 (огт ховхрохгүй) … 5.</p>",
    safety: "Лак, уусгагч шатамхай — шүрших камерт агааржуулалт, гал үүсгэгчгүй; органик уурын шүүлтүүртэй амьсгалын хамгаалалт (A2P2), бээлий, нүдний шил; 2K PU-ийн изоцианат — арьс, амьсгалд хортой; зүлгүүрийн тоос (ялангуяа царс) — тоос сорогч, FFP2; лакаар норсон даавууг усанд дүрж хаях (өөрөө асах эрсдэл).",
    steps: ["Ширхэглэлийн дарааллаар зүлгэж өмнөх гүн зураасыг арилгана", "Тоосыг арчиж, бууны тохиргоогоор WFT-ийг тооцно", "Давхарга бүрийг шүршиж, хатааж, хооронд нь зөөлөн зүлгэнэ", "Ra, DFT, гялалзалт, торон зүсэлтээр чанарыг хэмжинэ", "Дарааллаа өөрчилж үр дүнг харьцуулна"],
    params: [
      { k: "sp", n: "Модны шпон", opts: [["birch", "Хус"], ["pine", "Нарс"], ["oak", "Царс (том нүхтэй)"]], v: "birch" },
      { k: "surf", n: "Анхны гадаргуу", opts: Object.keys(SURF).map((k) => [k, SURF[k][0]]), v: "planed" },
      { k: "grit", n: "Зүлгүүрийн ширхэглэл", opts: Object.keys(GR).map((k) => [k, `${k} (${GR[k]} мкм)`]), v: "P120" },
      { k: "prod", n: "Бүрээс", opts: Object.keys(PROD).map((k) => [k, PROD[k].n]), v: "pu" },
      { k: "sheen", n: "Гялалзалтын төрөл", opts: Object.keys(SHEEN).map((k) => [k, SHEEN[k][0]]), v: "satin" },
      { k: "gun", n: "Шүршигч", opts: Object.keys(GUN).map((k) => [k, GUN[k][0]]), v: "hvlp" },
      { k: "Q", n: "Урсгал Q", u: "мл/мин", min: 100, max: 400, step: 10, v: 220 },
      { k: "v", n: "Бууны хурд v", u: "м/с", min: 0.3, max: 1.0, step: 0.05, v: 0.5 },
      { k: "w", n: "Цацлын өргөн w", u: "мм", min: 150, max: 300, step: 10, v: 200 },
    ],
    actions: [{ k: "sand", n: "Зүлгэх (1 дамжлага)", pri: true, icon: "play" }, { k: "clean", n: "Тоос арчих", icon: "drop" }, { k: "spray", n: "Лак шүрших (1 давхарга)", icon: "drop" }, { k: "dry", n: "Хатаах", icon: "timer" }, { k: "denib", n: "Давхарга хооронд P320", icon: "minus" }, { k: "meas", n: "Хэмжих (G60, DFT, ISO 2409)", icon: "search" }, { k: "new", n: "Шинэ хавтан", icon: "reset" }],
    chart: { x: "Үйлдэл №", y: "мкм", type: "both", series: [{ n: "Ra, мкм", c: "#2563eb" }, { n: "Гүн зураас / 10, мкм", c: "#e11d48" }] },
    cols: ["№", "Үйлдэл", "Ширхэглэл / бүрээс", "Ra, мкм", "Гүн зураас, мкм", "WFT, мкм", "DFT, мкм", "G60, GU"],
    view: { pos: [0.6, 6.4, 10.6], target: [0, 1.2, 0] },
    reset() { seed = newSeed(); const sf = SURF[own(SURF, P.surf) ? P.surf : "planed"]; Ra = sf[1]; dres = sf[2]; lastG = ""; passes = 0; dust = 0; coats = []; dft = 0; nibs = 0; grain = 0; wet = 0; sagged = 0; n = 0; meas = null; anim = 0; X.plotClear(); X.clearRows(); X.result(null); drawPanel(); dirty = true; },
    onParam(k) { if (k === "surf" || k === "sp") I.reset(); dirty = true; },
    onAction(k) {
      if (anim > 0 && k !== "meas") { X.note("Үйлдэл явагдаж байна"); return; }
      if (k === "sand") { if (sand()) { anim = 1.4; kind = "sand"; } }
      else if (k === "clean") { dust = 0; X.note("Тоосыг наалдамхай даавуугаар арчив"); }
      else if (k === "spray") { if (spray()) { anim = 1.8; kind = "spray"; } }
      else if (k === "dry") { if (!wet) { X.note("Хатаах нойтон давхарга алга"); return; } wet = 0; if (grain) X.note("Ширхэг сэргэсэн — P320-оор зөөлөн зүлгэ"); X.note(`${pr().n}: хатаалт ${pr().dry >= 1 ? pr().dry + " ц" : Math.round(pr().dry * 60) + " мин"} (20 °C)`); }
      else if (k === "denib") {
        if (!coats.length) { X.note("Лакны давхарга алга — «Зүлгэх» товчийг хэрэглэ", true); return; }
        if (wet) { X.note("Нойтон давхаргыг зүлгэхгүй — эхлээд хатаа", true); return; }
        coats[coats.length - 1].den = 1; nibs = 0; dft = Math.max(0, dft - 5); if (grain) { grain = 0; Ra = Math.max(0.5, Ra - 2.2); } dust = 1; anim = 1.0; kind = "sand"; log("P320 зөөлөн зүлгэх", "давхарга хооронд", null); X.step(2);
      } else if (k === "meas") {
        meas = { g: gloss(), dft, x: xcut() }; const g = meas.g, gs = SHEEN[P.sheen]?.[1] || 45, sp2 = dft <= 60 ? 1 : dft <= 120 ? 2 : 3; log("Хэмжилт", "G60 / DFT", null); X.step(3);
        const ok = coats.length && dft >= 60 && dft <= 150 && meas.x <= 1 && g >= gs * 0.8 && dres <= 2 * rzOf(lastG || "P400") && !sagged;
        X.result(`<b>Хэмжилт:</b> суурь Ra = ${nf(Ra, 2)} мкм (сүүлийн ширхэглэл ${lastG || "—"}, ${passes} дамжлага), үлдсэн гүн зураас ${nf(dres, 1)} мкм; ${coats.length} давхарга — <b>DFT = ${nf(dft, 0)} мкм</b> (${coats.map((c) => nf(c.dft, 0)).join(" + ") || "—"}); <b>G60 = ${nf(g, 0)} GU</b> (зорилт ${gs}); ISO 2409 (${sp2} мм алхам) — <b>анги ${meas.x}</b>. ${ok ? "<b>Тавилгын гадаргуу шаардлага хангана.</b>" : "<b>Засах:</b> " + [!coats.length && "лакгүй", coats.length && dft < 60 && "DFT нимгэн (≥ 60 мкм)", dft > 150 && "DFT хэт зузаан", meas.x > 1 && "наалдац муу (давхарга хооронд зүлгэ, тоосыг арч)", g < gs * 0.8 && "гялалзалт бага (суурь барзгар эсвэл бөөм)", dres > 2 * rzOf(lastG || "P400") && "өмнөх ширхэглэлийн гүн зураас үлдсэн", sagged && "урсалт"].filter(Boolean).join(", ") + "."}`);
      } else if (k === "new") I.reset();
      if (anim > 0) dpm.color.copy(kind === "spray" ? cSpr : cDst); drawPanel(); dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (anim > 0) { anim = Math.max(0, anim - dt); const u = 1 - anim / (kind === "spray" ? 1.8 : 1.4), x = -4.2 + u * 6, z = Math.sin(u * TAU * 3) * 1.1;
        if (kind === "sand") { sander.position.set(x, 1.18, z); disc.rotation.y += dt * 40; } else { gun.position.set(x, 2.6, z * 0.9); }
        for (let i = 0; i < ND; i++) { if (da[i * 3 + 1] < 1.0) { if (dr() < 0.1) { da[i * 3] = x + (dr() - 0.5) * (kind === "spray" ? 1.0 : 0.8); da[i * 3 + 1] = kind === "spray" ? 2.0 : 1.25; da[i * 3 + 2] = z + (dr() - 0.5) * 0.8; dv[i * 3] = (dr() - 0.5) * 1.5; dv[i * 3 + 1] = kind === "spray" ? -2.5 : 0.6 + dr(); dv[i * 3 + 2] = (dr() - 0.5) * 1.5; } else { da[i * 3 + 1] = -5; continue; } }
          da[i * 3] += dv[i * 3] * dt; da[i * 3 + 1] += dv[i * 3 + 1] * dt; da[i * 3 + 2] += dv[i * 3 + 2] * dt; if (kind === "sand") dv[i * 3 + 1] -= 1.5 * dt; }
        dg.attributes.position.needsUpdate = true; if (anim === 0) { for (let i = 0; i < ND; i++) da[i * 3 + 1] = -5; dg.attributes.position.needsUpdate = true; }
      }
      if (anim <= 0) { sander.position.set(-5.6, 1.0, 1.6); gun.position.set(-5.6, 1.5, -1.4); }
      cone.visible = kind === "spray" && anim > 0;
      if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() { return [["Ra суурь / хальс", `${nf(Ra, 2)} / ${nf(raF(), 2)}`, "мкм"], ["Үлдсэн гүн зураас", nf(dres, 1), "мкм"], ["Сүүлийн ширхэглэл / дамжлага", `${lastG || "—"} / ${passes}`], ["WFT = Q·TE/(v·p)", nf(wftOf(), 0), "мкм"], ["DFT нийт", nf(dft, 0), "мкм"], ["Давхарга", `${coats.length}${wet ? " (нойтон)" : ""}`], ["G60", nf(gloss(), 0), "GU"]]; },
    busy: () => anim > 0,
    snap: () => ({ seed, n, Ra: +Ra.toFixed(3), dres: +dres.toFixed(3), lastG, passes, dust, dft: +dft.toFixed(2), nibs, grain, wet, sagged, m: meas ? 1 : 0, coats: coats.map((c) => [c.prod, +c.wft.toFixed(1), +c.dft.toFixed(2), c.dust ? 1 : 0, c.wetOn ? 1 : 0, c.nod ? 1 : 0, c.den ? 1 : 0]) }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; n = clamp(s.n | 0, 0, 1e4); Ra = num(s.Ra, Ra, 0, 60); dres = num(s.dres, dres, 0, 300); lastG = own(GR, s.lastG) ? s.lastG : ""; passes = clamp(s.passes | 0, 0, 1e4);
      dust = s.dust ? 1 : 0; dft = num(s.dft, 0, 0, 2000); nibs = s.nibs ? 1 : 0; grain = s.grain ? 1 : 0; wet = s.wet ? 1 : 0; sagged = s.sagged ? 1 : 0;
      coats = (Array.isArray(s.coats) ? s.coats.slice(0, 20) : []).filter(Array.isArray).map((a) => ({ prod: own(PROD, a[0]) ? a[0] : "pu", wft: num(a[1], 0, 0, 1000), dft: num(a[2], 0, 0, 1000), dust: !!a[3], wetOn: !!a[4], nod: !!a[5], den: !!a[6] }));
      meas = s.m ? { g: gloss(), dft, x: xcut() } : null; drawPanel(); dirty = true;
    },
    dispose() { B.free(); },
  };
  return I;
};

/* ======================= join — цавуудаж хавчих: цавуу, хугацаа, даралтын тархалт, EN 205 туршилт ======================= */
M.join = (X) => {
  const P = X.p, B = bag(), S = 0.006, LL = 1000, TH = 20, BWD = 100, NCL = 8, NSQ = 160;
  // EN 204 цавуу (сургалтын): задгай хугацаа (20 °C, мин), хавчих хугацаа, τ₀ МПа, нойтон/буцалгасны харьцаа, MFFT °C, зөвлөмжийн түрхэлт г/м²
  const GL = {
    d2: { n: "PVAc D2", open: 10, clamp: 20, tau: 10.5, wet: 0.2, boil: 0, mfft: 5, sp: 160 }, d3: { n: "PVAc D3 (1К)", open: 8, clamp: 25, tau: 10.5, wet: 0.35, boil: 0.05, mfft: 7, sp: 170 },
    pu: { n: "Полиуретан D4", open: 20, clamp: 60, tau: 9.5, wet: 0.55, boil: 0.45, mfft: 0, sp: 140 }, uf: { n: "Карбамид (UF) хүйтэн", open: 30, clamp: 120, tau: 11, wet: 0.45, boil: 0.3, mfft: 10, sp: 200 },
  };
  const WD = { pine: { n: "Нарс", p: [0.6, 1.0], tw: 10 }, larch: { n: "Шинэс (давирхайлаг)", p: [0.7, 1.2], tw: 11 }, birch: { n: "Хус", p: [0.8, 1.4], tw: 13 } };
  let seed = 1, st = "idle", ta = 0, tc = 0, tcr = 0, taC = 0, prs = null, res = null, anim = 0, dirty = true, g10 = gate(10), g4 = gate(4);
  const gl = () => GL[own(GL, P.glue) ? P.glue : "d3"], wd = () => WD[own(WD, P.sp) ? P.sp : "pine"];
  const kT = () => Math.pow(2, (20 - +P.T) / 10);
  const tOpen = () => gl().open * kT() * Math.sqrt(clamp(+P.mc, 4, 20) / 10), tReq = () => gl().clamp * kT() * (1 + 0.08 * Math.max(0, +P.mc - 12));
  // холбоос j дахь даралт: хавчаар бүрийн хүч F нь ойрын ирмэгээс 45°-аар тархана (σ = s/2.5, s = 2d + 30 мм, наалт байвал + 300 мм)
  function press() {
    const nb = +P.nb, nc = +P.nc, F = +P.F * 1000, W = nb * BWD, lines = [], mn = wd().p[0], mx = wd().p[1];
    for (let j = 1; j < nb; j++) {
      const d = Math.min(j * BWD, W - j * BWD), s = Math.min(LL, 2 * d + 30 + (P.caul ? 300 : 0)), sg = s / 2.5, pts = []; let ok = 0, hi = 0, N = 100;
      for (let k = 0; k <= N; k++) { const x = k / N * LL; let p = 0; for (let i = 0; i < nc; i++) { const xi = LL * (i + 0.5) / nc; p += F / (TH * sg * Math.sqrt(TAU)) * Math.exp(-((x - xi) ** 2) / (2 * sg * sg)); } pts.push([x, p]); if (p >= mn) ok++; if (p > 2 * mx) hi++; }
      lines.push({ j, d, pts, cov: ok / (N + 1), hi: hi / (N + 1) });
    }
    const cov = Math.min(...lines.map((l) => l.cov)), hi = Math.max(...lines.map((l) => l.hi)), pm = nc * F / (LL * TH);
    return { lines, cov, hi, pm, mn, mx };
  }
  function strength() {
    const g = gl(), w = wd(), mc = +P.mc, T = +P.T, sr = +P.spread / g.sp, r = rng(seed + 77);
    const fCov = 0.4 + 0.6 * prs.cov, fHi = prs.hi > 0.1 ? 0.85 : 1, to = tOpen(), fOpen = taC <= to ? 1 : Math.exp(-1.5 * (taC - to) / to);
    const fCl = Math.pow(clamp(tcr / tReq(), 0.3, 1), 0.7), fMc = mc < 7 ? 0.85 : mc <= 12 ? 1 : Math.max(0.4, 1 - 0.04 * (mc - 12)) * (g === GL.pu ? 1.05 : 1), fT = T < g.mfft ? 0.3 : 1;
    const fSp = sr < 0.7 ? 0.6 + 0.4 * sr / 0.7 : sr > 1.6 ? 0.95 : 1, fRes = P.sp === "larch" && g !== GL.pu ? 0.9 : 1;
    const tb = g.tau * fCov * fHi * fOpen * fCl * fMc * fT * fSp * fRes, spec = [];
    for (let i = 0; i < 5; i++) { const b = tb * (1 + 0.08 * r.g()), wt = w.tw * (1 + 0.1 * r.g()), tau = Math.min(b, wt), wf = b >= wt ? clamp(70 + 30 * r(), 0, 100) : clamp(100 * ((b / wt) - 0.5) / 0.5 * 0.7, 0, 100); spec.push({ tau, wf, wet: b * g.wet * (1 + 0.1 * r.g()), boil: b * g.boil * (1 + 0.1 * r.g()) }); }
    const td = mean(spec.map((s) => s.tau)), twet = mean(spec.map((s) => s.wet)), tbo = mean(spec.map((s) => s.boil)), wf = mean(spec.map((s) => s.wf));
    const cls = td < 10 ? "D1-д хүрэхгүй" : tbo >= 4 && twet >= 4 ? "D4" : twet >= 2 ? "D3" : "D1/D2";
    return { td, twet, tbo, wf, cls, f: { fCov, fOpen, fCl, fMc, fT, fSp }, open: tcr < 0.5 * tReq() };
  }

  /* ---- 3D: ширээ, банзууд, хавчаар (ээлжлэн дээр/доор), даралтын өнгөт зураг, цавууны шахагдал, туршилтын машин ---- */
  X.add(X.rbox(10.5, 0.9, 5.0, 0.06, "#78716c", { r: 0.7 }), -1.4, 0, 0);
  const pg = new T.Group(); pg.position.set(-1.6, 1.25, 0); X.g.add(pg); let bms = [];
  const [ocv, octx] = canvas(1024, 512), oTex = B(ctex(ocv)), ovM = B(new T.MeshBasicMaterial({ map: oTex, transparent: true, depthWrite: false, toneMapped: false }));
  const ov = new T.Mesh(new T.PlaneGeometry(1, 1), ovM); ov.rotation.x = -Math.PI / 2; ov.renderOrder = 3; pg.add(ov);
  const clamps = []; for (let i = 0; i < NCL; i++) { const c = new T.Group(); pg.add(c); const bar = X.box(0.08, 0.1, 1, "#1f2937", { m: 0.7 }); c.add(bar); const j1 = X.box(0.14, 0.3, 0.1, "#dc2626", { m: 0.4 }), j2 = X.box(0.14, 0.3, 0.1, "#dc2626", { m: 0.4 }); c.add(j1, j2); const hd = rod(X, 0.05, 0.4, "#111827"); c.add(hd); clamps.push({ g: c, bar, j1, j2, hd }); }
  X.tag(clamps[0].bar, "Хавчаар (bar clamp) — хүч F, ээлжлэн дээд/доод талд");
  const cauls = [0, 1].map(() => { const m = X.box(1, 0.1, 0.12, "#a16207"); pg.add(m); return m; });
  const sqIM = imesh(X, new T.SphereGeometry(1, 6, 4), X.mat("#fef9c3", { r: 0.3 }), NSQ, pg); X.tag(sqIM, "Цавууны шахагдал (squeeze-out) — хангалттай түрхэлт, даралтын шинж");
  const roller = rod(X, 0.12, 0.8, "#e5e7eb", "z", { m: 0.3 }); X.g.add(roller); roller.visible = false;
  const tm = X.device({ w: 1.6, h: 2.4, d: 1.0, color: "#e2e8f0", screen: { w: 1.2, h: 0.45, y: 2.0 }, label: "EN 205" }); X.add(tm.g, 5.2, 0, 1.4); X.tag(tm.g, "Зүсэлтийн туршилтын машин (EN 205: давхцал 10×20 мм, 50 мм/мин)");
  const spc = X.box(0.12, 0.9, 0.3, "#e8c48d"); X.add(spc, 5.2, 0.6, 2.0);
  const { g: sg, scr } = stand(X, 3.6, 2.3, 2.2, { px: 768 }); X.add(sg, 5.4, 0, -1.8, -0.3);
  function build() {
    for (const m of bms) { pg.remove(m); m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); } bms = []; const nb = +P.nb, W = nb * BWD * S, L = LL * S, t = TH * S, s = spOf(P.sp);
    const r = rng(seed); for (let i = 0; i < nb; i++) { const [cv] = woodCv(s.c1, s.c2, { w: 256, h: 64, ring: 8, seed: seed + i * 7 }); const mtx = new T.MeshStandardMaterial({ map: ctex(cv), roughness: 0.7 });
      const m = new T.Mesh(boxG(L, t, BWD * S - 0.004), mtx); m.position.set(0, -t / 2 + (r() - 0.5) * 0.004, -W / 2 + (i + 0.5) * BWD * S); pg.add(m); bms.push(m); }
    X.tag(bms[0], `Банз ${spOf(P.sp).n} 1000×100×20 мм — ирмэгээр нь наах (edge gluing)`);
    ov.scale.set(L, W, 1); ov.position.y = t / 2 + 0.003; pose(); dirty = true;
  }
  function pose() {
    const nb = +P.nb, nc = +P.nc, W = nb * BWD * S, L = LL * S, t = TH * S, on = st === "clamped" || anim > 0 && st === "glued";
    clamps.forEach((c, i) => { const vis = i < nc; c.g.visible = vis; if (!vis) return; const x = -L / 2 + L * (i + 0.5) / nc, up = i % 2 ? 1 : -1, y = up * (t / 2 + 0.12);
      c.g.position.set(x, 0, 0); c.bar.scale.z = W + 0.9; c.bar.position.set(0, y - 0.05, 0); const gap = on || st === "released" && false ? 0 : 0.18; c.j1.position.set(0, y - 0.15 * up - 0.15, -W / 2 - 0.05 - gap); c.j2.position.set(0, y - 0.15 * up - 0.15, W / 2 + 0.05 + gap);
      c.hd.position.set(0, y - 0.15 * up, W / 2 + 0.35 + gap); c.g.visible = st !== "idle" && st !== "tested" && st !== "released" || anim > 0 && st === "glued"; });
    cauls.forEach((c, k) => { c.visible = !!P.caul && (st === "clamped"); c.scale.set(L, 1, 1); c.position.set(0, k ? t / 2 : -t / 2 - 0.1, (k ? -1 : 1) * 0.0); });
    const q = st === "clamped" || st === "released" || st === "tested" ? prs : null; let k = 0;
    if (q) { const sp = +P.spread / gl().sp; for (const l of q.lines) { const z = -W / 2 + l.j * BWD * S; const nn = Math.round(clamp(sp - 0.5, 0, 1.2) * 18 * l.cov); for (let i = 0; i < nn && k < NSQ; i++) { const x = -L / 2 + (i + 0.5) / nn * L; put(sqIM, k++, x, t / 2 + 0.01, z, 0.03, 0.015, 0.03); } } }
    for (; k < NSQ; k++) hide(sqIM, k); sqIM.instanceMatrix.needsUpdate = true;
  }
  const pc = (p, mn, mx) => (p < mn * 0.7 ? "#1d4ed8" : p < mn ? "#38bdf8" : p <= mx ? "#22c55e" : p <= 2 * mx ? "#f59e0b" : "#ef4444");
  function drawOv() {
    const c = octx, W = 1024, H = 512, nb = +P.nb; c.clearRect(0, 0, W, H);
    if (st === "glued" || st === "idle") { if (st === "glued") { c.fillStyle = "rgba(254,249,195,0.85)"; for (let j = 1; j < nb; j++) c.fillRect(0, j / nb * H - 3, W, 6); } }
    else if (prs) for (const l of prs.lines) { const y = l.j / nb * H; for (let i = 0; i < l.pts.length - 1; i++) { c.fillStyle = pc(l.pts[i][1], prs.mn, prs.mx); c.fillRect(l.pts[i][0] / LL * W, y - 7, W / (l.pts.length - 1) + 1, 14); } }
    oTex.needsUpdate = true;
  }
  function chartP() {
    if (!prs) return; const e = prs.lines[0], m = prs.lines[Math.floor((prs.lines.length - 1) / 2)];
    X.chartCfg({ x: "Холбоосын дагуу x, мм", y: "Даралт p, МПа", type: "line", series: [{ n: "1-р холбоос (ирмэгт ойр)", c: "#e11d48" }, { n: `${m.j}-р холбоос (дунд)`, c: "#2563eb" }], lines: [{ y: prs.mn, n: "p_min", c: "#16a34a" }, { y: prs.mx, n: "p_max", c: "#f59e0b" }] });
    X.plotSet(0, e.pts.map((p) => [p[0], +p[1].toFixed(3)])); X.plotSet(1, m.pts.map((p) => [p[0], +p[1].toFixed(3)]));
  }
  function draw() {
    const g = gl();
    scr.set((c, W, H) => {
      txt(c, `${g.n} · ${+P.T} °C · MC ${+P.mc} %`, 18, 26, { f: F(24), c: "#e2e8f0", mw: W - 36 });
      const to = tOpen(), tr = tReq(), stn = { idle: "Бэлтгэл", glued: "Цавуу түрхсэн — хавчих!", clamped: "Хавчигдсан", released: "Сулласан", tested: "Туршсан" }[st];
      const L = [["Төлөв", stn], ["Задгай хугацаа", `${nf(st === "glued" ? ta : taC, 1)} / ${nf(to, 1)} мин`], ["Хавчих хугацаа", `${nf(st === "clamped" ? tc : tcr, 0)} / ${nf(tr, 0)} мин`], ["p̄ = n·F/(L·t)", prs ? `${nf(prs.pm, 2)} МПа (${nf(wd().p[0], 1)}–${nf(wd().p[1], 1)})` : "—"], ["Хамрах хувь", prs ? `${nf(prs.cov * 100, 0)} %` : "—"], ["Түрхэлт", `${+P.spread} / ${g.sp} г/м²`]];
      let y = 64; for (const [a, b] of L) { txt(c, a, 18, y, { f: F(20, 600), c: "#94a3b8" }); txt(c, b, W - 18, y, { f: F(21), c: a === "Задгай хугацаа" && st === "glued" && ta > to ? "#f87171" : "#f8fafc", a: "right", mw: W * 0.6 }); y += 33; }
      if (res) txt(c, `τ ${nf(res.td, 2)} МПа · модны эвдрэл ${nf(res.wf, 0)} % · ${res.cls}`, 18, H - 20, { f: F(20), c: "#86efac", mw: W - 36 });
    });
    tm.scr?.set(res ? [`${nf(res.td, 2)} МПа`] : ["— МПа"]);
  }
  const I = {
    title: "Модон бүтээгдэхүүний угсралт: цавууны төрөл, задгай ба хавчих хугацаа, даралтын тархалт, EN 205 бат бөх",
    goal: "Банзуудыг ирмэгээр нь цавуудаж хавтан угсрах: <b>EN 204</b>-ийн D2–D4 цавуу, модны төрөл, чийг, цехийн температураар <b>задгай хугацаа</b> ба <b>хавчих хугацаа</b>-г тооцох; хавчаарын тоо, хүч, наалт (caul)-аар холбоос бүрийн <b>даралтын тархалт</b>-ыг (45° тархалтын загвар) зорилтот мужид оруулах; <b>EN 205</b> зүсэлтийн туршилтаар хуурай ба усанд дэвтээсний дараах бат бөх, <b>модны эвдрэлийн хувь</b>-аар холбоосын чанар, бат бөхийн ангийг үнэлэх.",
    kit: ["Хавчаар (bar clamp) 8 ш, наалт (caul) — тэгш модон зурвас", "Цавуу: PVAc D2/D3, PU D4, UF; цавуу түрхэгч бул, жин (г/м²)", "Чийг хэмжигч, термометр, цаг хэмжүүр", "EN 205 дээж (давхцал 10×20 мм), туршилтын машин", "Хүйтэн ус (4 хоног), буцалгах сав (D4)"],
    theory: "<p><b>Хугацаа:</b> задгай (open) — түрхсэнээс хавчих хүртэл; температур 10 °C буурах тутам химийн/хатах хурд ≈ 2 дахин удаашрах t(T) = t₂₀·2<sup>(20−T)/10</sup>; хуурай мод цавууны усыг хурдан шингээнэ (t ∝ √MC). Задгай хугацаа хэтэрвэл гадаргуу хальсжиж наалдахгүй. Цехийн T &lt; MFFT бол PVAc хальс үүсгэхгүй (цайвар, нунтаг шугам).</p>" +
      "<p><b>Даралт:</b> p̄ = n·F/(L·t); зөөлөн модонд 0.6–1.0, хатуу модонд 0.8–1.4 МПа (сургалтын). Хавчаарын хүч модонд ≈ 45°-аар тархах тул ирмэгт ойрын холбоос хавчаарын хооронд «нүх»-тэй, дунд холбоос жигд; наалт (caul) тархалтыг өргөсгөнө. Хэт их даралт (&gt; 2p<sub>max</sub>) цавууг шахаж «өлсгөнө».</p>" +
      "<p><b>EN 205:</b> τ = F<sub>max</sub>/(l·b), давхцал 10×20 мм; <b>EN 204</b>: D1 — хуурай ≥ 10 МПа; D3 — 4 хоног хүйтэн усны дараа ≥ 2 МПа; D4 — мөн буцалгасны дараа ≥ 4 МПа. Модны эвдрэлийн хувь их байх нь холбоос модноос бат бөх гэсэн үг. Цавууны үзүүлэлт — сургалтын.</p>",
    safety: "PU цавуу изоцианат агуулна — бээлий, нүдний шил; UF — формальдегид ялгаруулна, агааржуулалт; хавчаарыг чангалахдаа хуруугаа эрүүний завсарт хийхгүй; хавтан нурахаас сэргийлж хавчаарыг ээлжлэн тавих; туршилтын машинд хамгаалалтын хаалт.",
    steps: ["Мод, цавуу, T, MC-ийг шалгаж түрхэлтийн хэмжээг тогтооно", "Цавуу түрхэж задгай хугацаанд багтаан хавчина", "Хавчаарын тоо, хүч, наалтаар даралтын тархалтыг шалгана", "Шаардлагатай хугацаа хавчиж сулална", "EN 205 туршилтаар τ, модны эвдрэл, D ангийг тогтооно"],
    params: [
      { k: "sp", n: "Мод", opts: Object.keys(WD).map((k) => [k, WD[k].n]), v: "pine" }, { k: "glue", n: "Цавуу", opts: Object.keys(GL).map((k) => [k, GL[k].n]), v: "d3" },
      { k: "mc", n: "Модны чийг MC", u: "%", min: 5, max: 18, step: 1, v: 10 }, { k: "T", n: "Цехийн температур", u: "°C", min: 5, max: 30, step: 1, v: 20 },
      { k: "spread", n: "Түрхэлт", u: "г/м²", min: 60, max: 280, step: 10, v: 170 }, { k: "nb", n: "Банзны тоо", min: 3, max: 8, step: 1, v: 5 },
      { k: "nc", n: "Хавчаарын тоо", min: 2, max: 8, step: 1, v: 4 }, { k: "F", n: "Хавчаар тус бүрийн хүч F", u: "кН", min: 1, max: 8, step: 0.5, v: 4 },
      { k: "caul", n: "Наалт (caul) ашиглах", bool: true, v: false }, { k: "spd", n: "Хугацааны хурд", u: "мин/с", min: 0.5, max: 10, step: 0.5, v: 2 },
    ],
    actions: [{ k: "glue", n: "Цавуу түрхэх", pri: true, icon: "drop" }, { k: "clamp", n: "Хавчих", icon: "plus" }, { k: "rel", n: "Хавчаар суллах", icon: "minus" }, { k: "test", n: "EN 205 туршилт", icon: "bolt" }, { k: "new", n: "Шинэ угсралт", icon: "reset" }],
    chart: { x: "Холбоосын дагуу x, мм", y: "Даралт p, МПа", type: "line", series: [{ n: "1-р холбоос (ирмэгт ойр)", c: "#e11d48" }, { n: "Дунд холбоос", c: "#2563eb" }] },
    cols: ["Цавуу", "T, °C", "MC, %", "г/м²", "t_угс, мин", "p̄, МПа", "Хамрах, %", "t_хавч, мин", "τ хуурай, МПа", "Модны эвдрэл, %", "τ нойтон, МПа", "EN 204"],
    view: { pos: [0.4, 6.0, 10.8], target: [0.2, 1.2, 0] },
    reset() { seed = newSeed(); st = "idle"; ta = tc = tcr = taC = 0; prs = null; res = null; anim = 0; build(); drawOv(); X.plotClear(); X.clearRows(); X.result(null); dirty = true; },
    onParam(k) {
      if ((st === "glued" || st === "clamped") && (k === "nb" || k === "sp")) { X.note("Угсралт явагдаж байна — дараагийн угсралтад", true); return; }
      if (k === "nb" || k === "sp") build();
      if (st === "clamped" && (k === "nc" || k === "F" || k === "caul")) { prs = press(); chartP(); drawOv(); }
      else if (st === "idle" && (k === "nc" || k === "F" || k === "caul" || k === "nb")) { prs = press(); chartP(); prs = null; }
      pose(); dirty = true;
    },
    onAction(k) {
      if (k === "glue") { if (st !== "idle") { X.note("Шинэ угсралт эхлүүл", true); return; } st = "glued"; ta = 0; anim = 1.2; X.step(0); if (+P.T < gl().mfft) X.note(`T = ${+P.T} °C < MFFT ${gl().mfft} °C — цавуу хальс үүсгэхгүй`, true); }
      else if (k === "clamp") { if (st !== "glued") { X.note(st === "idle" ? "Эхлээд цавуу түрх" : "Аль хэдийн хавчсан", true); return; } taC = ta; st = "clamped"; tc = 0; prs = press(); chartP(); X.step(1); X.step(2); if (taC > tOpen()) X.note(`Задгай хугацаа хэтэрсэн (${nf(taC, 1)} > ${nf(tOpen(), 1)} мин) — гадаргуу хальсжсан`, true); }
      else if (k === "rel") { if (st !== "clamped") { X.note("Хавчаар тавигдаагүй", true); return; } tcr = tc; st = "released"; X.step(3); if (tcr < 0.5 * tReq()) X.note("Хэт эрт сулласан — холбоос ангайна", true); }
      else if (k === "test") {
        if (st !== "released" && st !== "tested") { X.note("Хавчаарыг сулласны дараа (24 ц) туршина", true); return; }
        res = strength(); st = "tested"; X.step(4);
        X.row([gl().n.split(" ")[0], +P.T, +P.mc, +P.spread, nf(taC, 1), nf(prs.pm, 2), Math.round(prs.cov * 100), Math.round(tcr), nf(res.td, 2), Math.round(res.wf), nf(res.twet, 2), res.cls]);
        const f = res.f, worst = [["даралтын хамралт", f.fCov], ["задгай хугацаа", f.fOpen], ["хавчих хугацаа", f.fCl], ["модны чийг", f.fMc], ["температур (MFFT)", f.fT], ["түрхэлт", f.fSp]].filter((x) => x[1] < 0.97).map((x) => `${x[0]} ×${nf(x[1], 2)}`);
        X.result(`<b>EN 205 (5 дээж):</b> хуурай τ = <b>${nf(res.td, 2)} МПа</b>, модны эвдрэл ${nf(res.wf, 0)} %; 4 хоног хүйтэн ус — ${nf(res.twet, 2)} МПа; буцалгасны дараа — ${nf(res.tbo, 2)} МПа → <b>EN 204: ${res.cls}</b>. ${res.open ? "Холбоос ангайсан (хавчих хугацаа хүрэлцээгүй). " : ""}${worst.length ? "Бууруулсан хүчин зүйл: " + worst.join(", ") + "." : "Технологийн бүх нөхцөл хангагдсан — эвдрэл модонд."}`);
      } else if (k === "new") I.reset();
      pose(); drawOv(); dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const sp = +P.spd;
      if (st === "glued") ta += dt * sp; else if (st === "clamped") tc += dt * sp;
      if (anim > 0) { anim = Math.max(0, anim - dt); const L = LL * S, u = 1 - anim / 1.2; roller.visible = anim > 0; roller.position.set(pg.position.x - L / 2 + u * L, pg.position.y + 0.15, 0); }
      if ((st === "glued" || st === "clamped") && g4(dt)) dirty = true;
      if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() {
      return [["Задгай t (одоо / хязгаар)", `${nf(st === "glued" ? ta : taC, 1)} / ${nf(tOpen(), 1)}`, "мин"], ["Хавчих t (одоо / шаардлага)", `${nf(st === "clamped" ? tc : tcr, 0)} / ${nf(tReq(), 0)}`, "мин"], ["p̄", prs ? nf(prs.pm, 2) : "—", "МПа"], ["Хамрах хувь (хамгийн муу холбоос)", prs ? nf(prs.cov * 100, 0) : "—", "%"],
        ["τ хуурай / нойтон", res ? `${nf(res.td, 2)} / ${nf(res.twet, 2)}` : "—", "МПа"], ["EN 204", res ? res.cls : "—"]];
    },
    busy: () => st === "glued" || st === "clamped" || anim > 0,
    snap: () => ({ seed, st, ta: +ta.toFixed(3), tc: +tc.toFixed(3), tcr: +tcr.toFixed(3), taC: +taC.toFixed(3) }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; build(); }
      st = oneOf(s.st, ["idle", "glued", "clamped", "released", "tested"], "idle"); ta = num(s.ta, 0, 0, 1e4); tc = num(s.tc, 0, 0, 1e5); tcr = num(s.tcr, 0, 0, 1e5); taC = num(s.taC, 0, 0, 1e4);
      prs = st === "idle" || st === "glued" ? null : press(); res = st === "tested" ? strength() : null; if (prs) chartP(); pose(); drawOv(); dirty = true;
    },
    dispose() { B.free(); },
  };
  return I;
};

/* ======================= qc — чанарын хяналт: чийг, хэмжээний хүлцэл, согог, түүвэр, SPC ======================= */
M.qc = (X) => {
  const P = X.p, B = bag(), S = 0.0026, NP = 40;
  const NOM = { j: ["Хуулсан банз 22×95×2400", 22, 95, 2400], s: ["Бүтээцийн банз 45×145×3000", 45, 145, 3000] };
  const CODE = [[280, 32, "G"], [500, 50, "H"], [1200, 80, "J"], [3200, 125, "K"]], QAC = { "1": [1, 1, 2, 3], "2.5": [2, 3, 5, 7], "4": [3, 5, 7, 10] }; // ISO 2859-1, II түвшин, хэвийн (сургалтын хураангуй)
  const GRD = { A: [15, 0, 0, 4], B: [30, 100, 10, 8], C: [45, 300, 25, 12] }; // [гишүү мм, ан цав мм, ирмэгийн дутуу %, муруйлт мм/2 м] — EN 1611-1/EN 942 жишгээр сургалтын
  const SPO = { pine: -0.5, larch: -1.0, spruce: 0.5 }, PQ = { good: [8, 0.03, 0.03, 2, 1.0, 0.18], avg: [14, 0.08, 0.08, 3.5, 1.6, 0.28], poor: [22, 0.18, 0.15, 5, 2.4, 0.4] };
  let seed = 1, smp = [], k = 0, recs = [], anim = 0, dirty = true, g10 = gate(10), lim = null;
  const nom = () => NOM[own(NOM, P.prod) ? P.prod : "j"], code = () => CODE.find((c) => +P.N <= c[0]) || CODE[3], nS = () => code()[1];
  const AcRe = () => { const a = QAC[own(QAC, P.aql) ? P.aql : "2.5"][CODE.indexOf(code())]; return [a, a + 1]; };
  const tolOf = (d) => P.tol === "T1" ? (d <= 100 ? [-1, 3] : [-2, 4]) : (d <= 100 ? [-1, 1] : [-1.5, 1.5]); // EN 336
  const rdOf = (mc, T) => mc * 0.881 * Math.pow(1.0056, T) - 0.567 + 0.026 * T - 0.000051 * T * T; // James (1988) урвуу — эсэргүүцлийн хэмжигчийн заалт
  const corrOf = (R, T) => (R + 0.567 - 0.026 * T + 0.000051 * T * T) / (0.881 * Math.pow(1.0056, T));
  function gen() {
    const r = rng(seed), [, t0, w0] = nom(), q = PQ[own(PQ, P.pq) ? P.pq : "avg"], n = nS(); smp = [];
    for (let i = 0; i < n; i++) {
      const tm = t0 + 0.1 + +P.drift * i / n + q[5] * r.g(), wm = w0 + 0.15 + q[5] * 1.3 * r.g();
      smp.push({ mc: +P.tgt + q[4] * r.g(), t: [0, 1, 2].map(() => tm + 0.05 * r.g()), w: [0, 1, 2].map(() => wm + 0.06 * r.g()), kn: Math.max(0, q[0] * (0.4 + 0.6 * r()) + q[0] * 0.5 * r.g()),
        sp: r() < q[1] ? 40 + 300 * r() : 0, wa: r() < q[2] ? 3 + 25 * r() : 0, bow: Math.abs(q[3] * r.g()), e: r.g(), sd: (r() * 1e9) | 0 });
    }
  }
  function judge(b) {
    const T = +P.T, R = rdOf(b.mc, T) + (SPO[P.sp] || 0) + 0.2 * b.e, mcc = P.corr ? corrOf(R - (SPO[P.sp] || 0), T) : R, [, t0, w0] = nom(), tt = mean(b.t), ww = mean(b.w), tl = tolOf(t0), wl = tolOf(w0);
    let gr = "R"; for (const g of ["A", "B", "C"]) { const L = GRD[g]; if (b.kn <= L[0] && b.sp <= L[1] && b.wa <= L[2] && b.bow <= L[3]) { gr = g; break; } }
    const okG = gr !== "R" && gr <= P.grade, okD = tt - t0 >= tl[0] && tt - t0 <= tl[1] && ww - w0 >= wl[0] && ww - w0 <= wl[1], mcOK = (m) => m <= +P.tgt + 3 && m >= +P.tgt - 4;
    const why = []; if (!okG) why.push(gr === "R" ? "согог (анги гаднах)" : `анги ${gr}`); if (!okD) why.push("хэмжээ"); if (!mcOK(mcc)) why.push("чийг");
    return { R, mcc, tt, ww, gr, ok: okG && okD && mcOK(mcc), why, truth: okG && okD && mcOK(b.mc) };
  }
  const tally = () => { const js = recs.map((i) => judge(smp[i])); const d = js.filter((j) => !j.ok).length, [ac, re] = AcRe(), mis = js.filter((j) => j.ok !== j.truth).length; return { d, ac, re, mis, dec: d >= re ? "rej" : recs.length >= nS() ? "acc" : "" }; };
  function spc() {
    if (recs.length < 5) return null; const xs = recs.map((i) => mean(smp[i].t)), rs = recs.map((i) => Math.max(...smp[i].t) - Math.min(...smp[i].t)), ph = Math.min(recs.length, 20);
    const xb = mean(xs.slice(0, ph)), rb = mean(rs.slice(0, ph)), A2 = 1.023, D4 = 2.574, d2 = 1.693, sg = rb / d2, [, t0] = nom(), tl = tolOf(t0), usl = t0 + tl[1], lsl = t0 + tl[0], xa = mean(xs);
    const ooc = xs.filter((x) => x > xb + A2 * rb || x < xb - A2 * rb).length;
    return { xs, xb, rb, ucl: xb + A2 * rb, lcl: xb - A2 * rb, url: D4 * rb, sg, usl, lsl, cp: (usl - lsl) / (6 * sg), cpk: Math.min(usl - xa, xa - lsl) / (3 * sg), ooc, xa };
  }

  /* ---- 3D: хяналтын ширээ, банз (согогийг canvas-д), штангенциркуль, чийг хэмжигч, багц ба ангилсан овоолго ---- */
  X.add(X.rbox(12.5, 1.0, 3.4, 0.05, "#475569", { m: 0.2 }), 0, 0, 0.4);
  const [bcv, bcx] = canvas(1024, 96), bTex = B(ctex(bcv)), bMat = B(new T.MeshStandardMaterial({ map: bTex, roughness: 0.7 }));
  const brd = new T.Mesh(new T.BoxGeometry(1, 1, 1), bMat); X.g.add(brd); X.tag(brd, "Шалгаж буй дээж — гишүү, ан цав, ирмэгийн дутуу (wane), муруйлт");
  const calp = new T.Group(); X.g.add(calp); calp.add(X.box(1.8, 0.05, 0.12, "#cbd5e1", { m: 0.9 })); const jw = X.box(0.06, 0.05, 0.5, "#94a3b8", { m: 0.9 }); jw.position.x = -0.85; calp.add(jw); const jw2 = jw.clone(); calp.add(jw2);
  X.tag(calp.children[0], "Дижитал штангенциркуль 0.01 мм — зузаан, өргөнийг 3 цэгт");
  const mm = X.device({ w: 0.9, h: 0.45, d: 1.4, color: "#16a34a", screen: { w: 0.7, h: 0.34, y: 0.36, bg: "#052e16", fg: "#bbf7d0" } }); X.g.add(mm.g); X.tag(mm.g, "Эсэргүүцлийн чийг хэмжигч (EN 13183-2) — зүү электрод");
  const lotIM = imesh(X, new T.BoxGeometry(1, 1, 1), X.mat("#e8c48d", { r: 0.8 }), 20), okIM = imesh(X, new T.BoxGeometry(1, 1, 1), X.mat("#d9f99d", { r: 0.8 }), NP), ngIM = imesh(X, new T.BoxGeometry(1, 1, 1), X.mat("#fca5a5", { r: 0.8 }), NP);
  X.tag(lotIM, "Багц (lot) — N ш"); X.tag(okIM, "Тэнцсэн дээж"); X.tag(ngIM, "Тэнцээгүй дээж");
  const { g: sg, scr } = stand(X, 4.2, 2.6, 2.2, { px: 800 }); X.add(sg, 0.4, 0, -2.6);
  function drawBoard(b) {
    const s = spOf(P.sp), [cv] = woodCv(s.c1, s.c2, { w: 1024, h: 96, ring: 7, seed: b ? b.sd : 5 }); bcx.drawImage(cv, 0, 0);
    if (b) { const r = rng(b.sd), sc = 96 / nom()[2]; if (b.kn > 0.5) for (let i = 0; i < 2; i++) { const x = 120 + r() * 780, y = 20 + r() * 56, kr = b.kn * sc * (i ? 0.6 : 1); bcx.fillStyle = "#4a2c12"; bcx.beginPath(); bcx.ellipse(x, y, kr * 1.3, kr, 0, 0, TAU); bcx.fill(); }
      if (b.sp) { bcx.strokeStyle = "#1c1006"; bcx.lineWidth = 2.5; const x0 = r() < 0.5 ? 0 : 1024 - b.sp / nom()[3] * 1024; bcx.beginPath(); bcx.moveTo(x0, 48); bcx.lineTo(x0 + b.sp / nom()[3] * 1024, 50 + r() * 6); bcx.stroke(); }
      if (b.wa) { bcx.fillStyle = "#5b3a26"; bcx.fillRect(300, 0, 400, b.wa / 100 * 96); } }
    bTex.needsUpdate = true;
  }
  function piles() {
    const [, t0, w0, l0] = nom(), bl = l0 * S, bt = t0 * S, bw = w0 * S; let a = 0, n = 0;
    for (let i = 0; i < 20; i++) put(lotIM, i, -4.4, 1.0 + (i % 10) * bt, -0.2 + ((i / 10) | 0) * (bw + 0.05) - 0.3, bl * 0.55, bt, bw);
    lotIM.count = clamp(20 - Math.round(k / nS() * 20), 2, 20);
    for (const i of recs) { const j = judge(smp[i]); if (j.ok && a < NP) put(okIM, a++, 4.6, 1.0 + (a % 20) * bt, -0.4 + ((a / 20) | 0) * (bw + 0.05), bl * 0.45, bt, bw); else if (!j.ok && n < NP) put(ngIM, n++, 4.6, 1.0 + (n % 20) * bt, 1.0 + ((n / 20) | 0) * (bw + 0.05), bl * 0.45, bt, bw); }
    okIM.count = a; ngIM.count = n; lotIM.instanceMatrix.needsUpdate = okIM.instanceMatrix.needsUpdate = ngIM.instanceMatrix.needsUpdate = true;
  }
  function setBoard() { const [, t0, w0, l0] = nom(); brd.scale.set(l0 * S * 0.75, t0 * S, w0 * S); brd.position.set(0, 1.0 + t0 * S / 2, 0.9); }
  function inspect() {
    if (k >= nS()) { X.note("Түүвэр бүрэн шалгагдсан — «Багцын шийдвэр»", true); return false; }
    const i = k++; recs.push(i); const b = smp[i], j = judge(b); drawBoard(b); anim = 1.2;
    X.row([i + 1, nf(j.R, 1), P.corr ? nf(j.mcc, 1) : "—", nf(j.tt, 2), nf(j.ww, 2), Math.round(b.kn), Math.round(b.sp), Math.round(b.wa), nf(b.bow, 1), j.gr === "R" ? "гадна" : j.gr, j.ok ? "тэнцсэн" : "✗ " + j.why.join(", ")]);
    X.plot(0, i + 1, +j.tt.toFixed(3)); return true;
  }
  function limits() { const s = spc(); lim = s; if (!s) return; const [, t0] = nom(); X.chartCfg({ lines: [{ y: s.ucl, n: "UCL", c: "#e11d48" }, { y: s.lcl, n: "LCL", c: "#e11d48" }, { y: s.usl, n: "USL", c: "#7c3aed" }, { y: s.lsl, n: "LSL", c: "#7c3aed" }, { y: t0, n: "Нэрлэсэн", c: "#94a3b8" }] }); }
  function draw() {
    const t = tally(), [ac, re] = [t.ac, t.re], c0 = code(), b = recs.length ? smp[recs[recs.length - 1]] : null, j = b ? judge(b) : null;
    scr.set((c, W, H) => {
      txt(c, `${nom()[0]} · багц ${+P.N} · ${c0[2]}: n = ${c0[1]}, Ac ${ac} / Re ${re}`, 18, 26, { f: F(22), c: "#e2e8f0", mw: W - 36 });
      const L = [["Шалгасан / тэнцээгүй", `${k} / ${t.d}`], ["Сүүлийн: MC уншилт → засвар", j ? `${nf(j.R, 1)} → ${P.corr ? nf(j.mcc, 1) : "засваргүй"} %` : "—"], ["t̄ / w̄", j ? `${nf(j.tt, 2)} / ${nf(j.ww, 2)} мм` : "—"], ["Анги / шийдвэр", j ? `${j.gr === "R" ? "гадна" : j.gr} / ${j.ok ? "тэнцсэн" : "тэнцээгүй"}` : "—"], ["Cp / Cpk", lim ? `${nf(lim.cp, 2)} / ${nf(lim.cpk, 2)}` : "≥ 5 дээж"]];
      let y = 64; for (const [a, v] of L) { txt(c, a, 18, y, { f: F(20, 600), c: "#94a3b8" }); txt(c, v, W - 18, y, { f: F(21), c: "#f8fafc", a: "right", mw: W * 0.5 }); y += 34; }
      const dec = t.dec === "rej" ? ["БАГЦЫГ БУЦААХ", "#ef4444"] : t.dec === "acc" ? ["БАГЦЫГ ХҮЛЭЭН АВАХ", "#22c55e"] : ["Шалгалт үргэлжилж байна", "#94a3b8"];
      rr(c, 18, H - 52, W - 36, 38, 8); c.fillStyle = dec[1]; c.globalAlpha = 0.25; c.fill(); c.globalAlpha = 1; txt(c, dec[0], W / 2, H - 33, { f: F(22), c: dec[1], a: "center" });
    });
    mm.scr?.set(j ? [`${nf(P.corr ? j.mcc : j.R, 1)} %`] : ["--.- %"]);
  }
  const I = {
    title: "Модон бүтээгдэхүүний чанарын хяналт: чийг, хэмжээний хүлцэл, согогийн анги, түүвэр ба SPC",
    goal: "Хуулсан банзны багцыг <b>ISO 2859-1</b>-ийн түүврийн төлөвлөгөөгөөр шалгах: эсэргүүцлийн чийг хэмжигчээр <b>MC</b> хэмжиж <b>температур ба модны төрлийн засвар</b> (EN 13183-2) хийх; штангенциркулиар зузаан, өргөнийг 3 цэгт хэмжиж <b>EN 336</b>-ийн хүлцлээр шалгах; гишүү, ан цав, ирмэгийн дутуу, муруйлтаар <b>харааны анги</b> тогтоох; <b>Ac/Re</b>-ээр багцын шийдвэр гаргаж, зузааны <b>X̄–R карт, Cp/Cpk</b>-ээр рейсмусын процессыг үнэлэх.",
    kit: ["Эсэргүүцлийн чийг хэмжигч (зүү электрод), температурын мэдрэгч", "Дижитал штангенциркуль 0.01 мм, туузан метр, шулуун шугам 2 м", "Гишүү хэмжих шаблон, гэрэлтүүлэгтэй хяналтын ширээ", "Түүврийн хүснэгт ISO 2859-1, SPC карт"],
    theory: "<p><b>Чийг (EN 13183-2):</b> эсэргүүцлийн хэмжигч 20 °C-д тохируулагдсан; хүйтэн мод бага заана. Температурын засвар (James): MC = (R + 0.567 − 0.026T + 0.000051T²)/(0.881·1.0056<sup>T</sup>); дараа нь модны төрлийн засвар (сургалтын нэмэгдэл). Засваргүй уншилтаар өвлийн хүйтэн агуулахад нойтон банзыг «хуурай» гэж алдаатай хүлээн авна.</p>" +
      "<p><b>EN 336 хүлцэл:</b> T2 анги — зузаан/өргөн ≤ 100 мм: ±1 мм, &gt; 100 мм: ±1.5 мм; T1 — −1/+3 (≤ 100), −2/+4 (&gt; 100). <b>Харааны анги</b> (EN 1611-1, EN 942-ийн жишгээр сургалтын хязгаар): гишүү, ан цав, ирмэгийн дутуу (wane), муруйлт.</p>" +
      "<p><b>ISO 2859-1:</b> багцын хэмжээ → кодын үсэг (II түвшин) → түүвэр n, AQL → Ac/Re; тэнцээгүй d ≥ Re бол буцаана. <b>SPC:</b> дэд бүлэг (банз бүрийн 3 хэмжилт) — X̄ карт: X̿ ± A₂R̄ (A₂ = 1.023), R карт: D₄R̄ (2.574); σ = R̄/d₂ (1.693); C<sub>p</sub> = (USL − LSL)/6σ, C<sub>pk</sub> = min(USL − x̄, x̄ − LSL)/3σ ≥ 1.33.</p>",
    safety: "Банзыг хоёр хүн өргөх, хурц ирмэг, үйрмэгт бээлий; чийг хэмжигчийн зүүг алхаар бус гараар шахах, хурц зүүг хамгаалалттай хадгалах; овоолгын өндрийг хязгаарлах.",
    steps: ["Багцын хэмжээ, AQL-ээр түүврийн төлөвлөгөөг (n, Ac, Re) тогтооно", "Дээж бүрийн чийгийг хэмжиж температур, төрлийн засвар хийнэ", "Зузаан, өргөнийг 3 цэгт хэмжиж EN 336-аар шалгана", "Согогоор харааны ангийг тогтооно", "Ac/Re-ээр багцын шийдвэр гаргана", "X̄–R карт, Cp/Cpk-ээр процессыг үнэлнэ"],
    params: [
      { k: "prod", n: "Бүтээгдэхүүн", opts: Object.keys(NOM).map((k) => [k, NOM[k][0]]), v: "j" }, { k: "sp", n: "Мод", opts: [["pine", "Нарс"], ["larch", "Шинэс"], ["spruce", "Гацуур"]], v: "pine" },
      { k: "N", n: "Багцын хэмжээ N", opts: [["200", "200 ш"], ["400", "400 ш"], ["1000", "1000 ш"], ["2000", "2000 ш"]], v: "400" }, { k: "aql", n: "AQL", opts: [["1", "1.0"], ["2.5", "2.5"], ["4", "4.0"]], v: "2.5" },
      { k: "grade", n: "Захиалсан анги", opts: [["A", "A"], ["B", "B"], ["C", "C"]], v: "B" }, { k: "tol", n: "Хүлцлийн анги (EN 336)", opts: [["T2", "T2 (хуулсан)"], ["T1", "T1 (хөрөөдсөн)"]], v: "T2" },
      { k: "tgt", n: "Зорилтот чийг", u: "%", min: 8, max: 18, step: 1, v: 12 }, { k: "T", n: "Модны температур", u: "°C", min: 0, max: 40, step: 1, v: 5 },
      { k: "corr", n: "Температур, төрлийн засвар хийх", bool: true, v: true }, { k: "pq", n: "Процессын түвшин", opts: [["good", "Сайн"], ["avg", "Дунд"], ["poor", "Муу"]], v: "avg" },
      { k: "drift", n: "Рейсмусын шилжилт (багцад)", u: "мм", min: 0, max: 1.5, step: 0.1, v: 0.4 },
    ],
    actions: [{ k: "next", n: "Дараагийн дээж шалгах", pri: true, icon: "search" }, { k: "all", n: "Түүврийг бүрэн шалгах", icon: "zap" }, { k: "dec", n: "Багцын шийдвэр (ISO 2859-1)", icon: "check" }, { k: "spc", n: "X̄–R карт, Cp/Cpk", icon: "board" }, { k: "lot", n: "Шинэ багц", icon: "shuffle" }],
    chart: { x: "Дээж №", y: "Зузаан x̄, мм", type: "both", series: [{ n: "x̄ (3 цэгийн дундаж)", c: "#2563eb" }] },
    cols: ["№", "MC уншилт, %", "MC засвар, %", "t̄, мм", "w̄, мм", "Гишүү, мм", "Ан цав, мм", "Wane, %", "Муруй, мм", "Анги", "Шийдвэр"],
    view: { pos: [0.4, 6.6, 11.2], target: [0, 1.6, 0] },
    reset() { seed = newSeed(); gen(); k = 0; recs = []; lim = null; anim = 0; setBoard(); drawBoard(null); piles(); X.plotClear(); X.clearRows(); X.chartCfg({ lines: [] }); X.result(null); dirty = true; },
    onParam(kk) { if (["prod", "sp", "N", "pq", "drift", "tgt"].includes(kk)) I.reset(); else { piles(); limits(); } if (kk === "N" || kk === "aql") X.step(0); dirty = true; },
    onAction(kk) {
      if (kk === "next") { if (inspect()) { X.step(1); X.step(2); X.step(3); } }
      else if (kk === "all") { let c = 0; while (k < nS() && c++ < 200) inspect(); X.step(1); X.step(2); X.step(3); }
      else if (kk === "dec") {
        const t = tally(), c0 = code(); X.step(4);
        X.result(`<b>ISO 2859-1:</b> N = ${+P.N} → код ${c0[2]}, n = ${c0[1]}, AQL ${P.aql} → Ac = ${t.ac}, Re = ${t.re}. Шалгасан ${recs.length}, тэнцээгүй <b>d = ${t.d}</b> → ${t.dec === "rej" ? "<b>багцыг буцаана</b> (d ≥ Re)" : t.dec === "acc" ? "<b>багцыг хүлээн авна</b> (d ≤ Ac)" : "шийдвэр гаргахад түүвэр дутуу"}. ${t.mis ? `<b>Анхаар:</b> ${t.mis} дээжийн шийдвэр жинхэнэ чийгтэй зөрж байна — ${P.corr ? "хэмжилтийн тархалт" : `T = ${+P.T} °C-д температурын засвар хийгээгүй`}.` : "Хэмжилтийн шийдвэр жинхэнэ төлөвтэй тохирсон."}`);
      } else if (kk === "spc") {
        limits(); if (!lim) { X.note("SPC-д дор хаяж 5 дээж шалгана", true); return; } X.step(5);
        X.result(`<b>X̄–R карт (n = 3):</b> X̿ = ${nf(lim.xb, 3)} мм, R̄ = ${nf(lim.rb, 3)} мм → UCL/LCL = ${nf(lim.ucl, 3)} / ${nf(lim.lcl, 3)}, UCL<sub>R</sub> = ${nf(lim.url, 3)}; σ = R̄/d₂ = ${nf(lim.sg, 3)} мм. Хяналтаас гарсан цэг ${lim.ooc}. <b>C<sub>p</sub> = ${nf(lim.cp, 2)}, C<sub>pk</sub> = ${nf(lim.cpk, 2)}</b> ${lim.cpk >= 1.33 ? "— процесс чадвартай." : "— < 1.33: рейсмусын хутгыг тохируулж (шилжилт, хутганы элэгдэл), процессыг төвлөрүүл."} Анхаар: X̄ картын хязгаар нь дэд бүлгийн дотоод тархалтаас тул банз хоорондын тархалт их үед олон цэг гарна.`);
      } else if (kk === "lot") I.reset();
      piles(); dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (anim > 0) { anim = Math.max(0, anim - dt); const u = 1 - anim / 1.2, [, t0, w0] = nom(); calp.position.set(lerp(-1.6, 1.6, u), 1.0 + t0 * S + 0.25, 0.9 + w0 * S / 2 + 0.2); jw2.position.x = -0.85 + w0 * S + 0.05; mm.g.position.set(lerp(2.6, -0.6, Math.min(1, u * 1.6)), 1.0 + t0 * S, 0.2); }
      else { calp.position.set(-2.4, 1.02, 1.8); mm.g.position.set(2.8, 1.0, 1.7); }
      if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() { const t = tally(), c0 = code(); return [["Түүвэр n (код)", `${c0[1]} (${c0[2]})`], ["Ac / Re", `${t.ac} / ${t.re}`], ["Шалгасан / тэнцээгүй", `${k} / ${t.d}`], ["Буруу шийдвэр (жинхэнэтэй зөрсөн)", String(t.mis)], ["Cp / Cpk", lim ? `${nf(lim.cp, 2)} / ${nf(lim.cpk, 2)}` : "—"]]; },
    busy: () => anim > 0,
    snap: () => ({ seed, k }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed || !smp.length) { seed = ns; gen(); k = 0; recs = []; }
      const nk = clamp(s.k | 0, 0, nS()); if (nk < k) { k = 0; recs = []; } while (k < nk) recs.push(k++);
      setBoard(); drawBoard(recs.length ? smp[recs[recs.length - 1]] : null); piles(); if (recs.length >= 5) { lim = spc(); limits(); } dirty = true;
    },
    dispose() { B.free(); },
  };
  return I;
};

/* ======================= line — мод боловсруулах шугам: материалын баланс, хүчин чадал, саатал, дайвар энерги ======================= */
M.line = (X) => {
  const P = X.p, B = bag(), LOG = 4, NPC = 110, NW = 60;
  const ST = [["Холтос хуулагч", "#92400e"], ["Тууз хөрөө + ирмэглэгч", "#b45309"], ["Хатаах камер", "#2563eb"], ["Рейсмус (4 талт)", "#0f766e"], ["Оновчлох хөрөө", "#7c3aed"], ["Хурууны холбоос", "#be185d"]];
  const XS = [-6.4, -3.9, -1.3, 1.3, 3.8, 6.3];
  let sim = null, run = false, tH = 0, bal = null, dirty = true, g10 = gate(10), ph = [0, 0, 0, 0, 0, 0, 0], MD = null;
  const vlog = () => { const s = +P.sed / 100, l = s + 0.009 * LOG * 100 / 100; return Math.PI / 8 * (s * s + l * l) * LOG; }; // Smalian, м³ (холтосгүй)
  // үе шат бүрийн гарц η ба хүчин чадал (тухайн шатны оролт, м³/ц), гуалинтай тэнцүү (гуалин/ц) — сургалтын загвар
  function model() {
    const sed = +P.sed, V = vlog(), th = +P.th, A = th * 150 / 1e6, Ap = (th - 4) * 144 / 1e6, clear = P.lg === "clear", Lp = clear ? 0.6 : 1.4;
    const eta = [0.9, clamp(0.66 - 3.6 / sed, 0.4, 0.62), 0.91, (th - 4) * 144 / (th * 150), clear ? 0.7 + 0.002 * sed : 0.92, 1 - 0.02 / Lp - 0.01];
    const nc = Math.round(2 + sed / 5), tc = nc * (LOG / +P.vf * 60 + LOG / 150 * 60 + 2.5), days = 3 + th / 12;
    const lph = [+P.vdeb * 60 * 0.8 / (LOG + 1), 3600 * 0.85 / tc];
    const cap = [lph[0] * V / 0.9, lph[1] * V, +P.nk * 50 / days / 8, +P.vpl * 60 * 0.7 * A, +P.vcc * 60 * 0.75 * Ap, +P.fj * Lp * 60 * 0.85 * Ap]; // камер 24 ц/хоног ажиллаж, шугам 1 ээлж (8 ц)
    let cum = V; const le = []; for (let i = 0; i < 6; i++) { le.push(i < 2 ? lph[i] : cap[i] / cum); cum *= i === 0 ? 1 : eta[i]; } // гуалин/ц эквивалент (0-р шат: холтостой оролт)
    let bi = 0; for (let i = 1; i < 6; i++) if (le[i] < le[bi]) bi = i;
    return { V, eta, cap, le, bi, thr: le[bi], mx: Math.max(...le), Y: eta.slice(1).reduce((a, e) => a * e, 1), nc, tc, days, Lp, A, Ap };
  }
  function balance(m, logs) {
    const V = logs * m.V, rows = []; let vin = V / 0.9, out;
    const names = ["холтос", "хавтгай, зах → чипс; үртэс", "агшилт, хатаалтын гэмтэл", "хусмал (стружка)", "согогтой хэсэг → тайрдас", "хурууны зүсэлт, тайрдас"];
    for (let i = 0; i < 6; i++) { out = vin * m.eta[i]; const capS = m.le[i] * 8 * m.V; rows.push({ n: ST[i][0], vin, eta: m.eta[i], out, by: vin - out, byn: names[i], capS, u: m.thr / m.le[i] }); vin = out; }
    // дайвар биомасс (хуурай тонн): холтос 0.35 т/м³, мод 0.42 т/м³; нойтон (100 %) түлшинд ууршилт 2.4 ГЖ/т ус; бойлер η = 0.8; хатаалт 3.6 ГЖ/м³ банз (сургалтын)
    const dryT = rows[0].by * 0.35 + (rows[1].by + rows[4].by + rows[5].by) * 0.42 + rows[3].by * 0.42, wet = rows[0].by * 0.35 + rows[1].by * 0.42, dryS = (rows[3].by + rows[4].by + rows[5].by) * 0.42;
    const E = (wet * (19 - 2.4 * 1.0) + dryS * (19 - 2.4 * 0.12)) * 0.8, need = rows[1].out * 3.6;
    const prod = rows[5].out, rev = prod * 1.4e6 + dryT * 60e3, cost = V * 180e3;
    return { rows, V, prod, dryT, E, need, self: E / Math.max(need, 1e-9) * 100, rev, cost };
  }
  function simInit() { sim = { b: [0, 0, 0, 0, 0, 0], done: [0, 0, 0, 0, 0, 0], f: [0, 0, 0, 0, 0, 0] }; tH = 0; }
  // шингэн урсгалын ээлж: шат бүр min(хүчин чадал, оролт + буфер) — гуалин/ц эквивалент
  function step(h) {
    const m = MD; let inflow = m.le[0];
    for (let i = 0; i < 6; i++) { const b = sim.b, avail = b[i] / h + inflow, pr = Math.min(m.le[i], avail); b[i] = Math.max(0, b[i] + (inflow - pr) * h); sim.done[i] += pr * h; sim.f[i] = pr; inflow = pr; }
    tH += h;
  }

  /* ---- 3D: шугамын диорам — машинууд, конвейер, урсах бүтээгдэхүүн (InstancedMesh), WIP овоолго, бойлер ---- */
  X.add(X.box(15.6, 0.12, 1.0, "#475569", { m: 0.4 }), 0, 0.35, 0);
  const lamp = ST.map(([n, c], i) => {
    const g = new T.Group(); g.position.set(XS[i], 0, 0); X.g.add(g); let body;
    if (i === 0) { body = rod(X, 0.55, 1.4, c, "x", { m: 0.3, r: 0.5 }); body.position.y = 1.0; }
    else if (i === 1) { body = X.box(0.9, 2.6, 1.6, c, { m: 0.3 }); const w = rod(X, 0.6, 0.12, "#64748b", "x"); w.position.set(0, 1.9, -0.3); g.add(w); }
    else if (i === 2) { body = X.box(1.9, 2.2, 2.4, c, { m: 0.2, r: 0.5 }); const dr = X.box(1.2, 1.6, 0.05, "#1e3a8a"); dr.position.set(0, 0.2, 1.22); g.add(dr); }
    else { body = X.box(1.4, 1.1, 1.3, c, { m: 0.35 }); }
    g.add(body); X.tag(body, n);
    const lm = B(mtl(X, "#22c55e", { e: "#22c55e", ei: 1.4 })), l = new T.Mesh(new T.SphereGeometry(0.16, 12, 8), lm); l.position.set(0, i === 1 ? 2.8 : i === 2 ? 2.45 : i === 0 ? 1.7 : 1.35, 0.55); g.add(l);
    X.label(n, [XS[i], i === 1 ? 3.3 : i === 2 ? 2.9 : 2.0, 0.4]); return lm;
  });
  const boil = X.cyl(0.6, 0.6, 1.8, "#57534e", { m: 0.4 }); X.add(boil, -3.2, 0, -2.4); const chim = X.cyl(0.12, 0.12, 1.6, "#44403c"); X.add(chim, -3.2, 1.8, -2.4); X.tag(boil, "Биомассын бойлер — холтос, чипс, үртэс → хатаах камерын дулаан");
  X.tube([[-2.6, 1.0, -2.4], [-1.8, 1.0, -2.0], [-1.3, 1.0, -1.25]], 0.07, "#b91c1c", { r: 0.4 });
  const pcIM = imesh(X, new T.BoxGeometry(1, 1, 1), B(new T.MeshStandardMaterial({ roughness: 0.8 })), NPC), wipIM = imesh(X, new T.BoxGeometry(1, 1, 1), X.mat("#d6b47c", { r: 0.8 }), NW);
  X.tag(pcIM, "Урсгал: гуалин → банз → хатаасан → хуулсан → цэвэр хэсэг → ламель"); X.tag(wipIM, "Хүлээгдэж буй бараа (WIP) — саатлын өмнө хуримтлагдана");
  const SEGC = ["#6b4a2f", "#8a5a33", "#e8c48d", "#efd9a8", "#f3e3bd", "#f5e7c8", "#fbe9c6"].map((h) => X.col(h));
  const { g: sg, scr } = stand(X, 7.0, 2.5, 3.6, { px: 1024 }); X.add(sg, 1.6, 0, -2.9);
  const sm = isLow() ? 40 : 90, smG = new T.BufferGeometry(), smA = new Float32Array(sm * 3); for (let i = 0; i < sm; i++) { smA[i * 3] = -3.2; smA[i * 3 + 1] = 3.4 + (i / sm) * 2; smA[i * 3 + 2] = -2.4; }
  smG.setAttribute("position", new T.BufferAttribute(smA, 3)); X.g.add(new T.Points(smG, B(new T.PointsMaterial({ color: X.col("#d6d3d1"), size: 0.14, transparent: true, opacity: 0.45, depthWrite: false })))); const sr = rng(41);
  const cG = X.col("#22c55e"), cA = X.col("#f59e0b"), cR = X.col("#ef4444");
  function lights(m) { lamp.forEach((lm, i) => { const u = m.thr / m.le[i], c = i === m.bi ? cR : u > 0.85 ? cA : cG; lm.color.copy(c); lm.emissive.copy(c); }); }
  function pieces(dt, m) {
    const fl = run && sim ? sim.f : null, mx = m.mx; let id = 0;
    for (let s = 0; s <= 6; s++) {
      const x0 = s === 0 ? -7.7 : XS[s - 1] + 0.7, x1 = s === 6 ? 7.7 : XS[s] - 0.7, f = s === 0 ? m.le[0] : fl ? fl[s - 1] : m.thr, n = clamp(Math.round(14 * f / mx), 1, 16);
      ph[s] = (ph[s] + dt * 0.25 * (run ? 1 : 0.3)) % 1;
      for (let k = 0; k < n && id < NPC; k++) { const u = (k / n + ph[s]) % 1, x = lerp(x0, x1, u), big = s <= 1; put(pcIM, id, x, 0.47 + (big ? 0.12 : 0.04), 0, big ? 0.5 : 0.42, big ? 0.24 : 0.07, big ? 0.24 : 0.16); pcIM.setColorAt(id++, SEGC[s]); }
    }
    for (; id < NPC; id++) hide(pcIM, id); pcIM.instanceMatrix.needsUpdate = true; if (pcIM.instanceColor) pcIM.instanceColor.needsUpdate = true;
    let w = 0; if (sim) for (let i = 1; i < 6; i++) { const nb = clamp(Math.round(sim.b[i] / Math.max(m.thr, 1e-6) * 2), 0, 10); for (let k = 0; k < nb && w < NW; k++) put(wipIM, w++, XS[i] - 0.4 + (k % 2) * 0.3, 0.1 + ((k / 2) | 0) * 0.14, 1.1, 0.26, 0.12, 0.6); }
    for (; w < NW; w++) hide(wipIM, w); wipIM.instanceMatrix.needsUpdate = true;
  }
  function draw(m) {
    const b = bal || balance(m, m.thr * 8);
    scr.set((c, W, H) => {
      txt(c, `Материалын урсгал (ээлж = 8 ц, саатал: ${ST[m.bi][0]})`, 18, 26, { f: F(24), c: "#e2e8f0", mw: W - 36 });
      const x0 = 20, x1 = W - 20, bw = (x1 - x0) / 7, y0 = 70, hmax = H - 150, v0 = b.rows[0].vin;
      txt(c, `Гуалин ${nf(v0, 1)} м³`, x0, y0 - 14, { f: F(18), c: "#cbd5e1" });
      for (let i = 0; i <= 6; i++) { const v = i === 0 ? v0 : b.rows[i - 1].out, h = hmax * v / v0, x = x0 + i * bw; c.fillStyle = i === 0 ? "#8a5a33" : i === m.bi + 1 ? "#ef4444" : "#e8c48d"; c.fillRect(x + 6, y0 + (hmax - h) / 2, bw - 12, h);
        if (i > 0) { const by = b.rows[i - 1].by, hb = hmax * by / v0; c.fillStyle = "#64748b"; c.fillRect(x - 6, y0 + hmax + 8, 12, Math.max(2, hb * 0.4)); } txt(c, nf(v, 1), x + bw / 2, y0 + hmax / 2, { f: F(19), c: "#0f172a", a: "center" }); }
      txt(c, `Ламель ${nf(b.prod, 1)} м³ · нийт гарц ${nf(b.prod / v0 * 100, 1)} % · дайвар ${nf(b.dryT, 1)} т (хуурай) · дулаан ${nf(b.self, 0)} %`, 18, H - 22, { f: F(20), c: "#86efac", mw: W - 36 });
    });
  }
  const I = {
    title: "Мод боловсруулах шугам: гуалингаас хурууны холбоост ламель хүртэлх материалын баланс ба хүчин чадал",
    goal: "Гуалингаас <b>хурууны холбоост ламель</b> хүртэлх 6 машины дарааллын <b>үе шат бүрийн гарц η</b>-ийг (холтос, хөрөөдөлт, хатаалтын агшилт, хусалт, согог тайрах, хурууны зүсэлт) тооцож <b>материалын баланс</b> гаргах; машин бүрийн параметрээс (тэжээлийн хурд, камерын тоо, хоногийн ээлж) <b>хүчин чадлыг гуалинтай тэнцүүлэн</b> харьцуулж <b>саатал</b>-ыг олох; дайвар бүтээгдэхүүний <b>биомассын энерги</b>-ээр хатаалтын дулааны хэрэгцээг хангах хувь ба ээлжийн эдийн засгийг үнэлэх.",
    kit: ["Шугамын технологийн схем ба машины паспорт", "Гуалины хэмжүүр (SED, Smalian)", "Ээлжийн бүртгэл, хугацаа хэмжүүр", "Материалын балансын хүснэгт, Sankey диаграм", "Биомассын бойлерын паспорт"],
    theory: "<p><b>Нийт гарц:</b> Y = Πη<sub>i</sub>; холтос ≈ 10 % (холтостой эзлэхүүнээс), хөрөөдлийн гарц η ≈ 0.66 − 3.6/SED (жижиг гуалинд бага), хатаалт ≈ 0.91 (агшилт 7 % + гэмтэл 2 %), хусалт (t − 4)(w − 6)/(t·w), согог тайралт (гишүүгүй ламельд их), хурууны холбоос 1 − 2·10 мм/L<sub>хэсэг</sub> — сургалтын утга.</p>" +
      "<p><b>Хүчин чадал:</b> холтос хуулагч v·η<sub>ашиг</sub>/(L + зай) гуалин/ц; тууз хөрөө 3600·0.85/t<sub>мөчлөг</sub>; камер N·50 м³/хатаах хоног (камер 24 ц, шугам 1 ээлж — 8 ц); урт дамжуулах машин v·60·η<sub>ашиг</sub>·A. Гуалинтай тэнцүү C<sub>i</sub><sup>лог</sup> = C<sub>i</sub>/(V<sub>гуалин</sub>·Πη<sub>j&lt;i</sub>); шугамын бүтээмж = min C<sub>i</sub><sup>лог</sup> — <b>саатал</b>; бусад машины ачаалал u<sub>i</sub> = бүтээмж/C<sub>i</sub>.</p>" +
      "<p><b>Энерги:</b> дайвар биомасс (холтос 0.35, мод 0.42 т/м³ хуурай), Q = Σm·(19 − 2.4·w)·η<sub>бойлер</sub> ГЖ (w — нэг тонн хуурай модонд ногдох ус); хатаалтын хэрэгцээ ≈ 3.6 ГЖ/м³ банз (≈ 1 МВт·ц/м³, сургалтын). Үнэ — сургалтын.</p>",
    safety: "Гуалины талбайд өргөгч техник ба явган хүний замыг тусгаарлах; хөрөө, рейсмус, оновчлох хөрөөний хамгаалалт ба яаралтай зогсоол; тоос (тэсрэх аюултай агаар) — аспирац, оч баригч; бойлерын даралт ба үнсний аюулгүй ажиллагаа; хатаах камерт LOTO.",
    steps: ["Гуалины SED, бүтээгдэхүүний төрлийг тогтооно", "Материалын балансаар үе шат бүрийн гарцыг тооцно", "Машин бүрийн хүчин чадлыг гуалинтай тэнцүүлж саатлыг олно", "Ээлжийг симуляцлаж WIP хуримтлалыг ажиглана", "Саатлыг арилгаж бүтээмжийн өсөлтийг шалгана", "Дайвар биомассын энерги ба эдийн засгийг үнэлнэ"],
    params: [
      { k: "sed", n: "Гуалины SED", u: "см", min: 16, max: 45, step: 1, v: 24 }, { k: "th", n: "Банзны зузаан", opts: [["32", "32 мм"], ["40", "40 мм"], ["50", "50 мм"]], v: "32" },
      { k: "lg", n: "Ламелийн анги", opts: [["clear", "Гишүүгүй (clear)"], ["sound", "Эрүүл гишүүтэй"]], v: "clear" },
      { k: "vdeb", n: "Холтос хуулагчийн хурд", u: "м/мин", min: 10, max: 60, step: 1, v: 25 }, { k: "vf", n: "Тууз хөрөөний тэжээл", u: "м/мин", min: 20, max: 100, step: 5, v: 45 },
      { k: "nk", n: "Хатаах камерын тоо (50 м³)", min: 1, max: 8, step: 1, v: 2 }, { k: "vpl", n: "Рейсмусын хурд", u: "м/мин", min: 20, max: 150, step: 5, v: 40 },
      { k: "vcc", n: "Оновчлох хөрөөний урсгал", u: "м/мин", min: 30, max: 300, step: 10, v: 90 }, { k: "fj", n: "Хурууны холбоосын хэмнэл", u: "холбоос/мин", min: 4, max: 40, step: 1, v: 14 },
    ],
    actions: [{ k: "bal", n: "Материалын баланс", pri: true, icon: "board" }, { k: "run", n: "Ээлж ажиллуулах (8 ц)", icon: "play" }, { k: "fix", n: "Саатлыг арилгах", icon: "zap" }, { k: "en", n: "Энерги ба эдийн засаг", icon: "fire" }],
    chart: { x: "Үе шат", y: "Хүчин чадал, м³ гуалин/ээлж" },
    cols: ["Үе шат", "Орох, м³", "η, %", "Гарах, м³", "Дайвар, м³", "C, м³ гуалин/ээлж", "Ачаалал, %"],
    view: { pos: [0.4, 7.4, 13.0], target: [0, 1.4, -0.4] },
    reset() { run = false; bal = null; simInit(); const m = (MD = model()); lights(m); X.bars(m.le.map((v, i) => [ST[i][0].split(" ")[0], +(v * 8 * m.V).toFixed(1), i === m.bi ? "#e11d48" : "#2563eb"])); X.clearRows(); X.result(null); X.act("run", { n: "Ээлж ажиллуулах (8 ц)", on: false, icon: "play" }); dirty = true; },
    onParam() { const m = (MD = model()); lights(m); X.bars(m.le.map((v, i) => [ST[i][0].split(" ")[0], +(v * 8 * m.V).toFixed(1), i === m.bi ? "#e11d48" : "#2563eb"])); if (bal) bal = balance(m, m.thr * 8); X.step(0); dirty = true; },
    onAction(k) {
      const m = MD || (MD = model());
      if (k === "bal") {
        bal = balance(m, m.thr * 8); X.clearRows(); for (const r of bal.rows) X.row([r.n, nf(r.vin, 2), nf(r.eta * 100, 1), nf(r.out, 2), nf(r.by, 2), nf(r.capS, 1), nf(r.u * 100, 0)]); X.step(1); X.step(2);
        X.result(`<b>Баланс (ээлж, бүтээмж ${nf(m.thr, 1)} гуалин/ц):</b> ${nf(bal.rows[0].vin, 1)} м³ холтостой гуалин → <b>${nf(bal.prod, 2)} м³ ламель</b>; нийт гарц Y = Πη = ${nf(bal.prod / bal.rows[0].vin * 100, 1)} % (холтосгүй гуалинаас ${nf(m.Y * 100, 1)} %). <b>Саатал: ${ST[m.bi][0]}</b> (${nf(bal.rows[m.bi].capS, 1)} м³ гуалин/ээлж); ${bal.rows.filter((r, i) => i !== m.bi && r.u < 0.6).map((r) => r.n).join(", ") || "бусад машин"} ${bal.rows.some((r, i) => i !== m.bi && r.u < 0.6) ? "60 %-иас бага ачаалалтай." : "тэнцвэртэй ачаалалтай."}`);
      } else if (k === "run") { if (!sim || tH >= 8) simInit(); run = !run; X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", on: run, icon: run ? "pause" : "play" }); X.step(3); }
      else if (k === "fix") {
        const i = m.bi, key = ["vdeb", "vf", "nk", "vpl", "vcc", "fj"][i], def = I.params.find((p) => p.k === key), nv = clamp(+P[key] + (key === "nk" ? 1 : def.step * Math.max(1, Math.round((+P[key]) * 0.25 / def.step))), def.min, def.max);
        if (nv === +P[key]) { X.note(`${ST[i][0]}: дээд хязгаарт хүрсэн — зэрэгцээ машин эсвэл ээлж нэмэх шаардлагатай`, true); return; }
        const old = m.thr; X.setParam(key, nv); const m2 = (MD = model()); lights(m2); X.bars(m2.le.map((v, j) => [ST[j][0].split(" ")[0], +(v * 8 * m2.V).toFixed(1), j === m2.bi ? "#e11d48" : "#2563eb"])); X.step(4);
        X.result(`<b>Саатал арилгах:</b> ${ST[i][0]} — ${def.n} ${nf(+P[key], 0)} болгов. Бүтээмж ${nf(old, 1)} → <b>${nf(m2.thr, 1)} гуалин/ц</b> (+${nf((m2.thr / old - 1) * 100, 0)} %). Шинэ саатал: <b>${ST[m2.bi][0]}</b> — саатал шугамын дагуу «нүүнэ».`); if (bal) bal = balance(m2, m2.thr * 8);
      } else if (k === "en") {
        const b = bal || balance(m, m.thr * 8); X.step(5);
        X.result(`<b>Энерги ба эдийн засаг (ээлж):</b> дайвар биомасс ${nf(b.dryT, 1)} т хуурай → бойлерын дулаан ≈ <b>${nf(b.E, 0)} ГЖ</b>; хатаалтын хэрэгцээ ${nf(b.rows[1].out, 1)} м³ × 3.6 = ${nf(b.need, 0)} ГЖ → өөрийгөө хангах <b>${nf(b.self, 0)} %</b>${b.self >= 100 ? " (илүүдлийг пеллет/чипсээр борлуулна)" : " (дутууг гаднаас)"}. Орлого ${mnt(b.rev)} (ламель 1.4 сая ₮/м³ + биомасс), гуалины зардал ${mnt(b.cost)} → ялгавар <b>${mnt(b.rev - b.cost)}</b> (хөдөлмөр, эрчим хүчгүй).`);
      }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const m = MD || (MD = model());
      if (run && sim) { let h = dt * 1.0; while (h > 1e-9 && tH < 8) { const s = Math.min(h, 0.05, 8 - tH); step(s); h -= s; }
        if (tH >= 8 - 1e-9) { run = false; X.act("run", { n: "Ээлж ажиллуулах (8 ц)", on: false, icon: "play" }); const out = sim.done[5] * m.V * m.Y, wip = sim.b.reduce((a, v) => a + v, 0);
          X.result(`<b>Ээлж дууслаа:</b> ${nf(sim.done[0], 0)} гуалин оруулж ${nf(out, 2)} м³ ламель гаргав; саатлын өмнө ${nf(wip, 1)} гуалинтай тэнцэх WIP хуримтлагдав (${ST[m.bi][0]}-ийн өмнө). Бүтээмжийг нэмэгдүүлэхийн тулд зөвхөн саатлын хүчин чадлыг нэмэх нь үр дүнтэй.`); } dirty = true; }
      pieces(dt, m); lights(m);
      for (let i = 0; i < sm; i++) { smA[i * 3 + 1] += dt * 0.5; smA[i * 3] += dt * 0.15 * (sr() - 0.3); if (smA[i * 3 + 1] > 5.6) { smA[i * 3] = -3.2; smA[i * 3 + 1] = 3.4; } } smG.attributes.position.needsUpdate = true;
      if (dirty && g10(dt)) { dirty = false; draw(m); }
    },
    read() {
      const m = MD || (MD = model()); return [["V гуалин (Smalian)", nf(m.V, 3), "м³"], ["Нийт гарц Πη", nf(m.Y * 100, 1), "%"], ["Саатал", ST[m.bi][0]], ["Бүтээмж", nf(m.thr, 1), "гуалин/ц"], ["Ламель / ээлж", nf(m.thr * 8 * m.V * m.Y, 2), "м³"],
        ["Тууз хөрөөний мөчлөг", nf(m.tc, 0), "с"], ["Хатаалт", nf(m.days, 1), "хоног"], ["Симуляц", sim ? `${nf(tH, 1)} / 8 ц` : "—"]];
    },
    busy: () => run,
    snap: () => ({ run, tH: +tH.toFixed(3), b: sim ? sim.b.map((v) => +v.toFixed(3)) : null, d: sim ? sim.done.map((v) => +v.toFixed(3)) : null, bal: !!bal }),
    load(s) {
      if (!s) return; MD = model(); if (!sim) simInit(); tH = num(s.tH, 0, 0, 8); run = !!s.run && tH < 8;
      if (Array.isArray(s.b) && s.b.length === 6) sim.b = s.b.map((v) => num(v, 0, 0, 1e6)); if (Array.isArray(s.d) && s.d.length === 6) sim.done = s.d.map((v) => num(v, 0, 0, 1e7));
      bal = s.bal ? balance(MD, MD.thr * 8) : null; X.act("run", { n: run ? "Түр зогсоох" : "Ээлж ажиллуулах (8 ц)", on: run, icon: run ? "pause" : "play" }); dirty = true;
    },
    dispose() { B.free(); },
  };
  return I;
};


L.sim("wood", (X, mode, sub) => (M[mode] || M.props)(X, sub));
})();
