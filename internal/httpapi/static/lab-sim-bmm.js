/* surgalt.mn — лабораторийн хөдөлгүүр «bmm»: барилгын материалын үйлдвэрийн машин, тоног төхөөрөмж (ангилал bmmech, 1-р хөдөлгүүр;
   их сургуулийн «Барилгын материалын үйлдвэрийн машин, тоноглол», «Бетон, төмөр бетон эдлэлийн технологи», «Дүүргэгчийн шинжилгээ» хөтөлбөрийн түвшин).
   kiln  — эргэдэг зуухны МЕХАНИК: материалын байх хугацаа τ = 1.77·L·√θ/(p·D·n) (USBM), дүүргэлт φ ба сегментийн өнцөг 2β, хөтлөгчийн
           чадал (материалын давхаргын хүндийн төвийн момент + түшлэг булны үрэлт), бүрхүүлийг 3 тулгууртай уян дам нуруугаар (МЭА, пүршин тулгуур)
           → булны урвал, гулзайлтын хүчдэл, овальчлал, бандажийн шилжилт; Гертцийн даралт; лазераар тэнхлэг хэмжиж булыг шилжүүлэх
           (Δh = Δs·tan 30°); бүрхүүлийн сканнер (дулааны цуваа эсэргүүцэл + цацраг/конвекц) → халуун толбо → доторлогооны үлдэгдэл
   batch — бетон зуурмагийн үйлдвэрийн ТУНЛАЛТ: дүүргэгчийн чийгийн засвар, хоёр хурдтай тэжээлтэй жигнүүр, урьдчилсан таслалт (агаар дахь
           материал), EN 206-ийн тунлалтын хүлцэл (±3 % / нэмэлт ±5 %), хос голт холигчийн жигдрэл CV(t) = CV₀·e^(−t/τ) + CV∞, чадлын
           муруйгаар өтгөрөл хянах, w/c хазайлт → бат бэхийн таамаг, бүтээмж м³/ц
   split — бетоны бат бэхийн лаборатори: прессийг эталон динамометрээр шалгах (ISO 7500-1 зарчим: q, b, ангилал, тохируулга), хуваах суналт
           f_ct = 2P/(π·L·d) (EN 12390-6), призмийн 4 цэгийн гулзайлт f_cf = F·l/(b·d²) (EN 12390-5), компрессометрээр E (ASTM C469 /
           EN 12390-13 B), ачааллын хурд, төвлөрөлт, ачааллын хүрээний нөлөө
   aggr  — дүүргэгчийн лаборатори: пикнометр ба усан жингийн сагсаар ρ_a, ρ_rd, ρ_ssd, WA₂₄ (EN 1097-6), SSD-г конусын сорилоор тогтоох,
           асгасан ба нягтруулсан эзэлхүүн нягт, хоосон зай (EN 1097-3 / ASTM C29), элсний хавдалт, элсний эквивалент SE (EN 933-8),
           угаагдах тоосорхог хэсэг (EN 933-1), жорын усны засварт нөлөө
   press — шнекэн вакуум пресс: шнекийн чирэх урсгал − буцах урсгал ба мундштукийн Бенбоу–Бриджуотерын тэгшитгэлийн огтлолцол → Q, Δp,
           чадал, кВт·ц/т; чийг ба вакуумын нөлөө, давхаргажилтын индекс; хатаах камерын h–x диаграмм (холих → халаах → адиабат хатаалт),
           шавар тоосгоны 1-D чийгийн диффуз (тогтмол ба буурах хурдны үе), агшилтын градиент → хагарлын эрсдэл, кЖ/кг ус
   Давхцалгүй: клинкерийн хими/шатаалт (bprod.plant), тоосгоны шатаалт ба Биготын муруй (bprod.brick), бетоны жор (bmat.mix), шахалтын
   бат бэх (tens.comp), чулуулгийн Бразил сорил (rock.braz), ширхэглэл ба элэгдэл (sep.sieve, road.agg) энд байхгүй.
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Санамсаргүй тоо — зөвхөн seed-тэй mulberry32. Канвасыг өөрчлөгдсөн үед
   ≤ 10 Гц-ээр зурна; tick дотор геометр, материал үүсгэхгүй. Норматив, загварын тоонууд — сургалтын утга (theory-д тэмдэглэсэн). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE; if (!T) return;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, GV = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => { const x = +v; return Number.isFinite(x) ? clamp(x, a, b) : d; };
const pickOf = (tbl, k, d) => (Object.prototype.hasOwnProperty.call(tbl, k) ? k : d);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const sg = (v, d = 1) => (!Number.isFinite(v) ? "—" : (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(d));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide;
  if (o.map) m.map = o.map;
  if (o.vc) m.vertexColors = true;
  return m;
};
const mt = (X, c, o) => (typeof c === "string" ? X.mat(c, o || {}) : c);
const cylA = (X, r, len, c, ax = "y", seg = 20, r2) => { const g = new T.CylinderGeometry(r2 ?? r, r, len, seg); if (ax === "x") g.rotateZ(-Math.PI / 2); else if (ax === "z") g.rotateX(Math.PI / 2); return new T.Mesh(g, mt(X, c)); };
const boxC = (X, w, h, d, c) => new T.Mesh(new T.BoxGeometry(w, h, d), mt(X, c));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  f.u = (a, b) => a + (b - a) * f();
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const low = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
// өнгөт шкал (0 — цэнхэр … 1 — улаан)
function cmap(t, out) { t = clamp(t, 0, 1); const S = [[0.19, 0.27, 0.73], [0.12, 0.62, 0.92], [0.16, 0.80, 0.55], [0.75, 0.88, 0.22], [0.98, 0.70, 0.13], [0.86, 0.18, 0.12]];
  const f = t * (S.length - 1), i = Math.min(S.length - 2, Math.floor(f)), u = f - i; out[0] = lerp(S[i][0], S[i + 1][0], u); out[1] = lerp(S[i][1], S[i + 1][1], u); out[2] = lerp(S[i][2], S[i + 1][2], u); return out; }
const s2l = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const rgbS = (a) => `rgb(${a[0] * 255 | 0},${a[1] * 255 | 0},${a[2] * 255 | 0})`;

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y, o.mw || c.canvas.width); } c.fillStyle = o.c || "#0f172a"; const W = c.canvas.width, a = c.textAlign, mw = Math.max(20, o.mw || (a === "center" ? 2 * Math.min(x, W - x) - 8 : a === "right" ? x - 6 : W - x - 6)); c.fillText(s, x, y, mw); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, xl, yl, lines, fs, bg}) — канвас дээрх жижиг график
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b, fg = o.fg || "#475569";
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, sx = (v) => X0 + (v - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (v - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = o.grid || "#e2e8f0"; c.font = F(fs, 600);
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of ticks(ya, yb, o.ny || 4)) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = fg; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of ticks(xa, xb, o.nx || 5)) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = fg; c.fillText(String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); s.pts.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1])))); c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
  }
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: o.lc || "#334155", a: "center", mw: ph }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: o.lc || "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}

/* ---------- 3D туслах ---------- */
// хөлтэй самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0;
  const scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// заагч багаж: 270° шкал; нүүр +z тийш → {g, set(v)}
function gauge(X, o = {}) {
  const r = o.r || 0.3, max = o.max || 250, min = o.min || 0, g = new T.Group();
  const body = X.cyl(r, r, 0.12, o.body || "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const bez = new T.Mesh(new T.TorusGeometry(r * 0.97, 0.022, 8, 36), X.mat("#c7ccd4", { m: 0.85, r: 0.25 })); bez.position.z = 0.062; g.add(bez);
  const [cv, c] = canvas(256, 256), span = max - min;
  c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const st = o.step || ticks(min, max, 5)[1] - ticks(min, max, 5)[0] || span / 5;
  if (o.red != null) { c.strokeStyle = "#ef4444"; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 108, (-225 + 270 * (o.red - min) / span) * D2R, 45 * D2R); c.stroke(); }
  for (let v = min; v <= max + 1e-9; v += st / 5) { const a = (-135 + 270 * (v - min) / span) * D2R, maj = Math.abs((v - min) / st - Math.round((v - min) / st)) < 1e-6, l = maj ? 20 : 10; c.strokeStyle = "#111827"; c.lineWidth = maj ? 3 : 1.4; c.beginPath(); c.moveTo(Math.sin(a) * 116, -Math.cos(a) * 116); c.lineTo(Math.sin(a) * (116 - l), -Math.cos(a) * (116 - l)); c.stroke(); }
  c.font = F(22, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = min; v <= max + 1e-9; v += st) { const a = (-135 + 270 * (v - min) / span) * D2R; c.fillText(String(+v.toFixed(2)), Math.sin(a) * 78, -Math.cos(a) * 78); }
  c.font = F(20, 800); c.fillStyle = "#334155"; c.fillText(o.unit || "", 0, 52);
  const tex = ctex(cv), face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); face.position.z = 0.063; g.add(face);
  const ng = new T.BoxGeometry(0.018 * r / 0.3, r * 0.82, 0.006); ng.translate(0, r * 0.82 / 2 - r * 0.12, 0);
  const needle = new T.Mesh(ng, X.mat("#dc2626", { r: 0.4 })); needle.position.z = 0.07; g.add(needle);
  return { g, set(v) { const cur = clamp(fin(v, min), min - 0.02 * span, max + 0.04 * span); needle.rotation.z = -(-135 + 270 * (cur - min) / span) * D2R; } };
}
// procTex(w, h, fn) — процедур канвас текстур (давтагддаг)
function procTex(w, h, fn, rep) { const [cv, c] = canvas(w, h); fn(c, w, h); const t = ctex(cv); if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
// ширхэгийн хэлбэр (бага полигонт чулуу) — нэг удаа үүсгэнэ
function stoneGeo(r = 1) { const g = new T.IcosahedronGeometry(r, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const h = Math.sin(p.getX(i) * 12.9898 + p.getY(i) * 78.233 + p.getZ(i) * 37.719) * 43758.5453, k = 0.78 + 0.22 * (h - Math.floor(h)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.8, p.getZ(i) * k); } g.computeVertexNormals(); return g; }

const M = {};

/* ======================= kiln — эргэдэг зуухны механик ======================= */
// 4.2 × 60 м, 3 тулгууртай цементийн зуух (хуурай арга, декарбонатжуулагчтай) — бүх тоо сургалтын утга
const KN = { L: 60, D: 4.2, ts: 0.035, tl: 0.22, rhoS: 7.85, rhoL: 2.9, rhoB: 1.45, xs: [9, 33, 55], xg: 38, mT: 62, mG: 55,
  Rt: 2.45, rr: 0.8, dj: 0.45, Dr: 1.6, bw: 0.8, ks: 3.0e9, E: 190e9, mub: 0.025, fr: 0.0015, eta: 0.92, Pn: 450, Ta: 20, hin: 120, NE: 60, NPH: 36 };
KN.Di = KN.D - 2 * KN.ts - 2 * KN.tl;
const TAN30 = Math.tan(30 * D2R), COS30 = Math.cos(30 * D2R);
// сегментийн төв өнцөг 2β: 2β − sin 2β = 2π·φ
function segAngle(phi) { const t = TAU * clamp(phi, 0, 0.999); let lo = 0, hi = TAU; for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (m - Math.sin(m) < t) lo = m; else hi = m; } return (lo + hi) / 2; }
// бүрхүүл = Эйлер–Бернуллийн дам нуруу (60 элемент), тулгуур = пүрш k_s, тулгуурын өндрийн зөрүү y_i (мм)
const KND = (KN.NE + 1) * 2, KK = new Float64Array(KND * KND), KF = new Float64Array(KND);
function kilnFem(qN, yMM, out) {
  const n = KND, h = KN.L / KN.NE, r = (KN.D - KN.ts) / 2, EI = KN.E * Math.PI * r ** 3 * KN.ts, k = EI / h ** 3;
  KK.fill(0); KF.fill(0);
  const ke = [12, 6 * h, -12, 6 * h, 6 * h, 4 * h * h, -6 * h, 2 * h * h, -12, -6 * h, 12, -6 * h, 6 * h, 2 * h * h, -6 * h, 4 * h * h];
  for (let e = 0; e < KN.NE; e++) { const b = 2 * e; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) KK[(b + i) * n + b + j] += k * ke[i * 4 + j];
    KF[b] -= qN * h / 2; KF[b + 1] -= qN * h * h / 12; KF[b + 2] -= qN * h / 2; KF[b + 3] += qN * h * h / 12; }
  for (const x of KN.xs) KF[2 * Math.round(x / h)] -= KN.mT * 1000 * GV;
  KF[2 * Math.round(KN.xg / h)] -= KN.mG * 1000 * GV;
  KN.xs.forEach((x, i) => { const d = 2 * Math.round(x / h); KK[d * n + d] += KN.ks; KF[d] += KN.ks * fin(yMM[i]) / 1000; });
  // туузан (хагас өргөн 3) тэгш хэмт матриц — Гауссын арилгалт
  for (let p = 0; p < n; p++) { const piv = KK[p * n + p]; for (let i = p + 1; i < Math.min(n, p + 4); i++) { const f = KK[i * n + p] / piv; if (!f) continue; for (let j = p; j < Math.min(n, p + 4); j++) KK[i * n + j] -= f * KK[p * n + j]; KF[i] -= f * KF[p]; } }
  for (let i = n - 1; i >= 0; i--) { let s = KF[i]; for (let j = i + 1; j < Math.min(n, i + 4); j++) s -= KK[i * n + j] * KF[j]; KF[i] = s / KK[i * n + i]; }
  let Mx = 0; for (let e = 0; e < KN.NE; e++) Mx = Math.max(Mx, Math.abs(EI * (KF[2 * e + 3] - KF[2 * e + 1]) / h));
  for (let i = 0; i <= KN.NE; i++) out.w[i] = KF[2 * i];
  KN.xs.forEach((x, i) => { out.R[i] = KN.ks * (fin(yMM[i]) / 1000 - KF[2 * Math.round(x / h)]); });
  out.Mmax = Mx; return out;
}
const gasT = (x) => 1040 + 480 * Math.exp(-(((x - 50) / 12.5) ** 2));
const hOut = (Ts) => { const a = Ts + 273.15, b = KN.Ta + 273.15; return 12 + 0.85 * 5.67e-8 * (a * a + b * b) * (a + b); };
function shellT(Tg, Rin) { let lo = KN.Ta, hi = Tg; for (let k = 0; k < 36; k++) { const m = (lo + hi) / 2; if ((Tg - m) / Rin - hOut(m) * (m - KN.Ta) > 0) lo = m; else hi = m; } return (lo + hi) / 2; }
const lamL = (x) => (x > 38 ? 2.6 : 1.5); // доторлогоо: шатаах бүс — магнези-шпинель, бусад — өндөр хөнгөн цагаан исэлт
const coatT = (x) => (x > 40 && x < 57 ? 0.17 * Math.sin(Math.PI * (x - 40) / 17) : 0);
const wearT = (x) => 0.025 * ease((x - 30) / 20);

M.kiln = (X) => {
  const P = X.p, NE = KN.NE, NPH = KN.NPH, SX = 0.187, SR = SX * 1.5, XI = -7.45, YI = 2.15, Lm = KN.L * SX;
  const rS = KN.D / 2 * SR, rT = KN.Rt * SR, rR = KN.rr * SR, dRT = (KN.Rt + KN.rr) * SR, rG = rS + 0.09;
  let seed = newSeed(), spots = [], off = [0, 0, 0], adj = [0, 0, 0], adjVer = 0, meas = null, ph0 = 0;
  let scan = { on: false, p: 0, done: false }, run = true, ang = 0, angS = 0, dirty = true, paint = true, marks = [], recs = 0, lastMark = null;
  const scanned = new Uint8Array(NPH), TS = new Float32Array((NE + 1) * NPH), TL = new Float32Array((NE + 1) * NPH), TMX = new Float32Array(NE + 1);
  const FE = { w: new Float64Array(NE + 1), R: [0, 0, 0], Mmax: 0 }, F0 = { w: new Float64Array(NE + 1), R: [0, 0, 0], Mmax: 0 };
  const C = {}, c3 = [0, 0, 0];
  const cfg = () => ({ sl: num(P.sl, 2, 5, 3.5), n: num(P.n, 0.8, 5, 3.2), q: num(P.q, 60, 220, 140), th: num(P.th, 30, 42, 35), gap: num(P.gap, 1, 12, 4) });

  function generate() {
    const r = rng(seed); ph0 = r.u(0, TAU);
    off = [r.u(-4, 4), (r() < 0.5 ? -1 : 1) * r.u(4.5, 9), r.u(-6, 6)].map((v) => Math.round(v * 10) / 10);
    spots = [{ x: r.u(41, 55), ph: r.u(0, TAU), d: r.u(0.09, 0.15), sx: r.u(1.2, 2.2), sp: r.u(0.35, 0.6) }];
    if (r() < 0.6) { let x2 = r.u(36, 56); if (Math.abs(x2 - spots[0].x) < 5) x2 = spots[0].x > 46 ? spots[0].x - 7 : spots[0].x + 6; spots.push({ x: x2, ph: r.u(0, TAU), d: r.u(0.05, 0.085), sx: r.u(1.0, 1.8), sp: r.u(0.3, 0.5) }); }
    // бүрхүүлийн температурын талбар (тогтвортой, 1-D цуваа эсэргүүцэл)
    for (let i = 0; i <= NE; i++) { const x = i, Tg = gasT(x), lam = lamL(x); let mx = 0;
      for (let j = 0; j < NPH; j++) { const ph = j / NPH * TAU; let th = 0, cut = 0;
        for (const s of spots) { let dp = Math.abs(ph - s.ph); if (dp > Math.PI) dp = TAU - dp; const g = Math.exp(-(((x - s.x) / s.sx) ** 2) - (dp / s.sp) ** 2); th += s.d * g; cut += 1.6 * g; }
        const tl = Math.max(0.03, KN.tl - wearT(x) - th), tc = coatT(x) * Math.max(0, 1 - cut), Rin = 1 / KN.hin + tc / 1.1 + tl / lam + KN.ts / 45;
        const T0 = shellT(Tg, Rin) + 6 * Math.sin(1.3 * x + 2 * ph + ph0) + 4 * Math.sin(0.37 * x - ph + 2 * ph0);
        TS[i * NPH + j] = T0; TL[i * NPH + j] = tl; mx = Math.max(mx, T0); }
      TMX[i] = mx; }
    adj = [0, 0, 0]; adjVer++; meas = null; scan = { on: false, p: 0, done: false }; scanned.fill(0); marks = []; lastMark = null; recs = 0; paint = true;
  }
  function calc() {
    const c = cfg(), pd = Math.atan(c.sl / 100) * R2D;
    const tau = 1.77 * KN.L * Math.sqrt(c.th) / (pd * KN.Di * c.n), H = c.q * tau / 60, Vk = Math.PI * KN.Di ** 2 / 4 * KN.L, phi = H / KN.rhoB / Vk;
    const b2 = segAngle(phi), Rr = KN.Di / 2, rc = 4 * Rr * Math.sin(b2 / 2) ** 3 / (3 * Math.max(1e-6, b2 - Math.sin(b2)));
    const W = H * 1000 * GV, Mm = W * rc * Math.sin(c.th * D2R);
    const ws = Math.PI * (KN.D - KN.ts) * KN.ts * KN.rhoS, wl = Math.PI * (KN.Di + KN.tl) * KN.tl * KN.rhoL, qN = (ws + wl + H / KN.L) * 1000 * GV * Math.cos(pd * D2R);
    const y = off.map((v, i) => v + TAN30 * adj[i]);
    kilnFem(qN, y, FE); kilnFem(qN, [0, 0, 0], F0);
    const NS = FE.R.reduce((a, b) => a + Math.max(0, b), 0) / COS30, mue = KN.mub * KN.dj / KN.Dr + KN.fr, Mf = NS * mue * KN.Rt, w = c.n * TAU / 60;
    const Pm = (Mm + Mf) * w / KN.eta / 1000, Wsec = Math.PI * ((KN.D - KN.ts) / 2) ** 2 * KN.ts;
    const ov = FE.R.map((R, i) => 0.05 + 0.11 * Math.max(0, R / F0.R[i]) * (1 + c.gap / 5));
    const hz = FE.R.map((R) => { const q = Math.max(0, R) / (2 * COS30) / KN.bw, Es = 210e9 / (2 * 0.91); return Math.sqrt(q * Es * (1 / KN.Rt + 1 / KN.rr) / Math.PI) / 1e6; });
    const x1 = KN.xs[0], x2 = KN.xs[1], x3 = KN.xs[2], st = y[1] - (y[0] + (y[2] - y[0]) * (x2 - x1) / (x3 - x1));
    Object.assign(C, c, { pd, tau, H, phi, b2, rc, W, Mm, Mf, Pm, qN, y, st, ov, hz, sb: FE.Mmax / Wsec / 1e6, sb0: F0.Mmax / Wsec / 1e6, mig: Math.PI * c.gap, dev: FE.R.map((R, i) => (R / F0.R[i] - 1) * 100), ovl: KN.D / 10 });
    dirty = true; return C;
  }

  /* ---- 3D: налуу зуух, бандаж, түшлэг бул, титэм араа, хөтлөгч, бүрхүүлийн сканнер, хөндлөн огтлол ---- */
  const kg = new T.Group(); X.add(kg, XI, YI, 0);
  const rot = new T.Group(); kg.add(rot);
  const sgeo = new T.CylinderGeometry(rS, rS, Lm, NPH, NE, true); sgeo.rotateZ(-Math.PI / 2); sgeo.translate(Lm / 2, 0, 0);
  const scol = new Float32Array(sgeo.attributes.position.count * 3); sgeo.setAttribute("color", new T.BufferAttribute(scol, 3));
  const smat = own(X, "#ffffff", { m: 0.45, r: 0.55, vc: true, side: true }), shell = new T.Mesh(sgeo, smat); rot.add(shell);
  X.tag(shell, "Зуухны бүрхүүл Ø 4.2 × 60 м (ган 35 мм + галд тэсвэртэй доторлогоо 220 мм); загварт диаметрийг ×1.5 томруулсан");
  const steelM = X.mat("#3b4048", { m: 0.75, r: 0.35 }), darkM = X.mat("#22262c", { m: 0.6, r: 0.4 }), concM = X.mat("#a8a29e", { r: 0.9 }), paintM = X.mat("#c2410c", { m: 0.3, r: 0.5 });
  const tyreG = new T.CylinderGeometry(rT, rT, 0.17, 56); tyreG.rotateZ(-Math.PI / 2);
  const rolG = new T.CylinderGeometry(rR, rR, 0.22, 28); rolG.rotateZ(-Math.PI / 2);
  const rollers = [], piers = [], pierLbl = [];
  KN.xs.forEach((xm, i) => {
    const x = xm * SX, ty = new T.Mesh(tyreG, steelM); ty.position.x = x; rot.add(ty);
    X.tag(ty, `Бандаж ${i + 1} (дугуй, ${KN.mT} т): бүрхүүлтэй завсартай (дулааны тэлэлт), түшлэг булан дээр эргэнэ`);
    [-1, 1].forEach((s) => { const m = new T.Mesh(rolG, steelM); m.position.set(x, -dRT * COS30, s * dRT * 0.5); kg.add(m); rollers.push(m);
      X.tag(m, `Түшлэг бул (тулгуур ${i + 1}): Ø 1.6 м, 30°-ийн өнцөгт; голыг шилжүүлж тэнхлэгийг тохируулна (Δh = Δs·tan 30°)`);
      [-0.17, 0.17].forEach((dx) => { const b = X.box(0.1, 0.18, 0.22, darkM); b.position.set(x + dx, -dRT * COS30 - 0.18, s * dRT * 0.5); kg.add(b); }); });
    const base = X.box(0.62, 0.08, 2 * dRT * 0.5 + 0.5, darkM); base.position.set(x, -dRT * COS30 - 0.26, 0); kg.add(base);
    const pr = X.box(0.72, 1, 1.7, concM); X.add(pr, 0, 0, 0); piers.push(pr); X.tag(pr, `Тулгуур ${i + 1}: бетон суурь (суулт, булны элэгдэл → тэнхлэгийн хазайлт)`);
  });
  // титэм араа ба хөтлөгч (шүдлэг, бууруулагч, хөдөлгүүр)
  const gearG = new T.CylinderGeometry(rG, rG, 0.08, 72); gearG.rotateZ(-Math.PI / 2);
  const gear = new T.Mesh(gearG, X.mat("#52565e", { m: 0.7, r: 0.35, flat: true })); gear.position.x = KN.xg * SX; rot.add(gear);
  X.tag(gear, "Титэм араа (55 т): зуухыг шүдлэгээр эргүүлнэ");
  const pa = 40 * D2R, pR = 0.1, pc = [-(rG + pR) * Math.cos(pa), (rG + pR) * Math.sin(pa)];
  const pinG = new T.CylinderGeometry(pR, pR, 0.1, 14); pinG.rotateZ(-Math.PI / 2); const pin = new T.Mesh(pinG, X.mat("#71717a", { m: 0.7, r: 0.3, flat: true })); pin.position.set(KN.xg * SX, pc[0], pc[1]); kg.add(pin);
  const gbx = X.rbox(0.4, 0.36, 0.5, 0.04, paintM); gbx.position.set(KN.xg * SX, pc[0] - 0.18, pc[1] + 0.5); kg.add(gbx);
  const mot = cylA(X, 0.16, 0.55, X.mat("#1d4ed8", { m: 0.3, r: 0.45 }), "z", 20); mot.position.set(KN.xg * SX, pc[0], pc[1] + 1.0); kg.add(mot);
  const shf = cylA(X, 0.03, 0.4, steelM, "z", 10); shf.position.set(KN.xg * SX, pc[0], pc[1] + 0.2); kg.add(shf);
  X.tag(gbx, "Хөтлөгч: бууруулагч + цахилгаан хөдөлгүүр (нэрлэсэн 450 кВт, сургалтын)"); X.tag(mot, "Хөдөлгүүр — давтамж хувиргагчаар n = 0.8…5 мин⁻¹");
  const dpier = X.box(0.6, 1, 1.0, concM); X.add(dpier, 0, 0, 0);
  // оролт (утааны камер), гаралт (толгой бүрээс, шатаагч)
  const inl = X.rbox(0.42, 1.8, 1.5, 0.05, X.mat("#6b7280", { m: 0.4, r: 0.5 })); inl.position.set(-0.24, -0.75, 0); kg.add(inl);
  const riser = X.cyl(0.36, 0.36, 1.2, X.mat("#6b7280", { m: 0.4, r: 0.5 })); riser.position.set(-0.24, 1.0, 0); kg.add(riser);
  kg.add(X.tube([[-1.0, 1.4, 0.35], [-0.6, 0.9, 0.3], [-0.3, 0.4, 0.25]], 0.07, "#9ca3af"));
  X.tag(inl, "Оролтын камер: түүхий хольц (декарбонатжуулсан) орж, хий гарна — уян битүүмжлэл");
  const hood = X.rbox(0.62, 1, 1.8, 0.05, X.mat("#57534e", { r: 0.7 })); X.add(hood, 0, 0, 0);
  const peep = X.box(0.2, 0.2, 0.02, own(X, "#7c2d12", { e: "#ff7a1a", ei: 2.2 })); X.add(peep, 0, 0, 0);
  const burner = cylA(X, 0.07, 1.0, X.mat("#9ca3af", { m: 0.8, r: 0.3 }), "x", 14); X.add(burner, 0, 0, 0);
  X.tag(hood, "Толгойн бүрээс ба шатаагч (гаралтын тал); доор нь клинкер хөргөгч");
  const ringG = new T.RingGeometry(rS * 0.7, rS * 0.98, 40); ringG.rotateY(Math.PI / 2);
  const lin = new T.Mesh(ringG, X.mat("#b45309", { r: 0.9, side: 2 })); lin.position.x = Lm - 0.002; kg.add(lin);
  // лазерын тэнхлэг
  const lgeo = new T.BufferGeometry(); lgeo.setAttribute("position", new T.Float32BufferAttribute([-0.6, -rS - 0.05, 0, Lm + 0.6, -rS - 0.05, 0], 3));
  const lmat = new T.LineBasicMaterial({ color: X.col("#ef4444") }), laser = new T.Line(lgeo, lmat); laser.visible = false; kg.add(laser);
  // бүрхүүлийн сканнер (шугаман пирометр)
  const scG = new T.Group(); X.add(scG, XI + 0.55 * Lm, 0, 2.7);
  scG.add(X.cyl(0.05, 0.07, 1.35, "#64748b", { m: 0.5 })); const sh = X.rbox(0.42, 0.3, 0.32, 0.04, "#0f172a"); sh.position.y = 1.35; scG.add(sh);
  const lens = cylA(X, 0.08, 0.05, own(X, "#1e293b", { e: "#38bdf8", ei: 0.6 }), "z"); lens.position.set(0, 1.5, -0.18); scG.add(lens);
  X.tag(sh, "Бүрхүүлийн сканнер (шугаман ИУ пирометр): эргэлт бүрт T(x, φ)-ийн зураглал");
  const fanG = new T.BufferGeometry(), fanP = new Float32Array(9); fanG.setAttribute("position", new T.BufferAttribute(fanP, 3));
  const fanM = new T.MeshBasicMaterial({ color: X.col("#ef4444"), transparent: true, opacity: 0.16, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
  const fan = new T.Mesh(fanG, fanM); fan.visible = false; X.g.add(fan);
  // хөндлөн огтлол (материалын сегмент) — x ≈ 30 м
  const cs = new T.Group(); X.add(cs, 6.45, 1.45, 0.9);
  const csb = X.box(2.3, 2.3, 0.05, "#1e293b"); csb.position.set(0, -1.15, -0.05); cs.add(csb);
  const csl = X.cyl(0.05, 0.05, 0.3, "#64748b"); csl.position.set(0, -1.45, -0.08); cs.add(csl);
  const gas = new T.Mesh(new T.CircleGeometry(0.75, 48), own(X, "#7c2d12", { e: "#f97316", ei: 0.9 })); gas.position.z = 0.005; cs.add(gas);
  const csR = new T.Group(); csR.position.z = 0.01; cs.add(csR);
  const brickT = procTex(512, 64, (c, w, h) => { c.fillStyle = "#c2773a"; c.fillRect(0, 0, w, h); c.strokeStyle = "#7c3f16"; c.lineWidth = 3; for (let i = 0; i < 48; i++) { const x = i * w / 48; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); });
  const linR = new T.Mesh(new T.RingGeometry(0.75, 0.93, 64, 1), new T.MeshStandardMaterial({ map: brickT, roughness: 0.9 })); csR.add(linR);
  const shR = new T.Mesh(new T.RingGeometry(0.93, 1.0, 64, 1), X.mat("#4b5563", { m: 0.7, r: 0.35 })); csR.add(shR);
  for (let i = 0; i < 4; i++) { const mk = X.box(0.05, 0.08, 0.02, "#f8fafc"); mk.position.set(Math.cos(i * TAU / 4) * 0.965, Math.sin(i * TAU / 4) * 0.965 - 0.04, 0.01); csR.add(mk); }
  const segM = X.mat("#5b4636", { r: 0.95 }); let seg = new T.Mesh(new T.BufferGeometry(), segM); seg.position.z = 0.02; cs.add(seg);
  const arr = new T.Mesh(new T.TorusGeometry(1.08, 0.025, 6, 32, 1.3), X.mat("#facc15", { r: 0.5 })); arr.rotation.z = -0.2; cs.add(arr);
  const tip = new T.Mesh(new T.ConeGeometry(0.07, 0.16, 12), X.mat("#facc15", { r: 0.5 })); tip.position.set(Math.cos(1.1) * 1.08, Math.sin(1.1) * 1.08, 0); tip.rotation.z = 1.1; cs.add(tip);
  X.tag(gas, "Хөндлөн огтлол: материалын давхарга (сегмент) эргэлтийн зүгт θ өнцгөөр өргөгдөнө → хөтлөгчийн момент M = W·r_c·sin θ");
  const csLb = X.label("", [6.45, 0.05, 0.95]);
  function buildSeg() {
    setL(csLb, `Огтлол: φ ${nf(C.phi * 100, 1)} % · 2β ${nf(C.b2 * R2D, 0)}°`);
    if (buildSeg.k === C.b2) { seg.rotation.z = C.th * D2R; return; } buildSeg.k = C.b2;
    const r = 0.75, b = C.b2 / 2, s = new T.Shape(), a0 = -Math.PI / 2 - b, a1 = -Math.PI / 2 + b;
    s.moveTo(r * Math.cos(a0), r * Math.sin(a0)); s.absarc(0, 0, r, a0, a1, false); s.lineTo(r * Math.cos(a0), r * Math.sin(a0));
    seg.geometry.dispose(); seg.geometry = new T.ShapeGeometry(s, 24); seg.rotation.z = C.th * D2R;
    setL(csLb, `Огтлол: φ ${nf(C.phi * 100, 1)} % · 2β ${nf(C.b2 * R2D, 0)}°`);
  }
  const lbl = KN.xs.map((xm, i) => X.label("", [0, 0, 0]));
  const lbScan = X.label("", [XI + 0.55 * Lm, 2.15, 2.7]);
  // дэлгэц
  const bd = board(X, 6.4, 2.3, { y: 2.75, px: 1024, bg: "#0b1220" }); X.add(bd.g, -1.5, 0, -2.95);
  X.tag(bd.scr.mesh, "Зуухны хяналтын дэлгэц: сканнерын зураглал, τ, дүүргэлт, чадал, урвал, овальчлал");
  function place() { // налуу өөрчлөгдөхөд зуух, тулгуур, бүрээсийг байрлуулна
    const a = Math.atan(C.sl / 100); kg.rotation.z = -a; const ca = Math.cos(a), sa = Math.sin(a), wp = (x, y) => [XI + x * ca + y * sa, YI - x * sa + y * ca];
    KN.xs.forEach((xm, i) => { const [wx, wy] = wp(xm * SX, -dRT * COS30 - 0.3); piers[i].position.set(wx, 0, 0); piers[i].scale.y = Math.max(0.1, wy);
      const [lx, ly] = wp(xm * SX, rT + 0.25); lbl[i].pos = [lx, ly, 0]; });
    const [dx, dy] = wp(KN.xg * SX, pc[0] - 0.36); dpier.position.set(dx, 0, pc[1] + 0.75); dpier.scale.y = Math.max(0.1, dy);
    const [hx, hy] = wp(Lm + 0.3, 0); hood.position.set(hx, 0, 0); hood.scale.y = hy + 0.9; peep.position.set(hx, hy + 0.2, 0.91); burner.position.set(hx + 0.75, hy, 0);
    const [ax, ay] = wp(0, -rS * 0.6), [bx, by] = wp(Lm, -rS * 0.6), hp = [XI + 0.55 * Lm, 1.5, 2.55];
    fanP.set([hp[0], hp[1], hp[2], ax, ay, rS * 0.8, bx, by, rS * 0.8]); fanG.attributes.position.needsUpdate = true; fanG.computeBoundingSphere();
  }
  function paintShell() {
    paint = false; const th = !!P.thv && scan.p > 0;
    for (let iy = 0; iy <= NE; iy++) { const ix = NE - iy; for (let j = 0; j <= NPH; j++) { const jj = j % NPH, k = (iy * (NPH + 1) + j) * 3;
      if (th && scanned[jj]) { cmap((TS[ix * NPH + jj] - 150) / 380, c3); scol[k] = s2l(c3[0]); scol[k + 1] = s2l(c3[1]); scol[k + 2] = s2l(c3[2]); }
      else { const v = 0.1 + 0.012 * Math.sin(ix * 0.9 + jj); scol[k] = v; scol[k + 1] = v * 1.06; scol[k + 2] = v * 1.14; } } }
    sgeo.attributes.color.needsUpdate = true;
  }
  function scanMax() { let bx = -1, bj = 0, bt = -1; for (let i = 0; i <= NE; i++) for (let j = 0; j < NPH; j++) if (scanned[j] && TS[i * NPH + j] > bt) { bt = TS[i * NPH + j]; bx = i; bj = j; } return { x: bx, j: bj, T: bt }; }
  function ringMax(i) { let bt = -1, bj = -1; for (let j = 0; j < NPH; j++) if (scanned[j] && TS[i * NPH + j] > bt) { bt = TS[i * NPH + j]; bj = j; } return { T: bt, j: bj }; }
  function drawBoard() {
    dirty = false; const c = C;
    bd.scr.set((g, W, H) => {
      g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H);
      txt(g, "Бүрхүүлийн сканнер T(x, φ), °C", 24, 22, { f: F(22, 800), c: "#e2e8f0" });
      const mx0 = 60, my0 = 44, mw = 470, mh = 250, cw = mw / (NE + 1), ch = mh / NPH;
      for (let i = 0; i <= NE; i++) for (let j = 0; j < NPH; j++) { if (scanned[j]) { cmap((TS[i * NPH + j] - 150) / 380, c3); g.fillStyle = rgbS(c3); } else g.fillStyle = "#1f2937"; g.fillRect(mx0 + i * cw, my0 + j * ch, cw + 0.6, ch + 0.6); }
      g.strokeStyle = "#475569"; g.strokeRect(mx0, my0, mw, mh);
      for (const v of [0, 10, 20, 30, 40, 50, 60]) txt(g, String(v), mx0 + (v + 0.5) * cw, my0 + mh + 16, { f: F(16, 700), c: "#94a3b8", a: "center" });
      txt(g, "x, м →  (оролт … шатаагч)", mx0 + mw / 2, my0 + mh + 40, { f: F(17, 700), c: "#94a3b8", a: "center" });
      for (const v of [0, 90, 180, 270]) txt(g, v + "°", mx0 - 8, my0 + v / 360 * mh + ch / 2, { f: F(16, 700), c: "#94a3b8", a: "right" });
      for (let k = 0; k < 120; k++) { cmap(k / 119, c3); g.fillStyle = rgbS(c3); g.fillRect(mx0 + mw + 14, my0 + mh - (k + 1) * mh / 120, 18, mh / 120 + 0.5); }
      txt(g, "530", mx0 + mw + 36, my0 + 6, { f: F(15, 700), c: "#cbd5e1" }); txt(g, "150", mx0 + mw + 36, my0 + mh - 6, { f: F(15, 700), c: "#cbd5e1" });
      if (lastMark) { g.strokeStyle = "#f8fafc"; g.lineWidth = 3; g.beginPath(); g.moveTo(mx0 + (lastMark.x + 0.5) * cw, my0); g.lineTo(mx0 + (lastMark.x + 0.5) * cw, my0 + mh); g.stroke(); }
      const X1 = 600, ln = (s, y, col, f) => txt(g, s, X1, y, { f: f || F(21, 700), c: col || "#e2e8f0" });
      ln(`τ = ${nf(c.tau, 1)} мин · φ = ${nf(c.phi * 100, 1)} % · 2β = ${nf(c.b2 * R2D, 0)}°`, 26, c.phi < 0.07 || c.phi > 0.13 ? "#fbbf24" : "#7dffb2", F(23, 800));
      ln(`P = ${nf(c.Pm, 0)} кВт (M_мат ${nf(c.Mm / 1000, 0)} + M_үр ${nf(c.Mf / 1000, 0)} кН·м)`, 62, c.Pm > KN.Pn ? "#f87171" : "#e2e8f0");
      ln(`R = ${FE.R.map((R) => nf(R / 1e6, 2)).join(" / ")} МН`, 98);
      ln(`ΔR = ${c.dev.map((d) => sg(d, 1)).join(" / ")} %`, 130, c.dev.some((d) => Math.abs(d) > 10) ? "#f87171" : "#7dffb2");
      ln(`Овальчлал ${c.ov.map((v) => nf(v, 2)).join(" / ")} % (≤ ${nf(c.ovl, 2)})`, 164, c.ov.some((v) => v > c.ovl) ? "#f87171" : "#e2e8f0");
      ln(`σ_гулз ${nf(c.sb, 1)} МПа · Гертц ${nf(Math.max(...c.hz), 0)} МПа`, 198, c.sb > 18 || Math.max(...c.hz) > 550 ? "#f87171" : "#e2e8f0");
      ln(meas ? `Лазер: ${meas.y.map((v) => sg(v, 1)).join(" / ")} мм${meas.ver !== adjVer ? " (хуучирсан)" : ""}` : "Лазер: хэмжээгүй", 232, meas && meas.ver === adjVer ? "#93c5fd" : "#94a3b8");
      ln(`Бандажийн шилжилт ≈ ${nf(c.mig, 1)} мм/эрг`, 266, "#cbd5e1");
      const sm = scan.p > 0 ? scanMax() : null;
      ln(scan.done ? `Скан: T_max ${nf(sm.T, 0)} °C (x ≈ ${sm.x} м)` : scan.on ? `Скан: ${nf(scan.p * 100, 0)} %…` : "Скан: хийгээгүй", 300, sm && sm.T > 400 ? "#f87171" : "#cbd5e1");
      if (lastMark) ln(`Тэмдэг x = ${lastMark.x} м: t ≈ ${nf(lastMark.t * 1000, 0)} мм → ${lastMark.dec}`, 336, lastMark.t < 0.1 ? "#f87171" : "#fbbf24", F(19, 700));
    });
    const R = FE.R; lbl.forEach((l, i) => setL(l, `${i + 1}: R ${nf(R[i] / 1e6, 2)} МН · ${sg(C.dev[i], 1)} %`));
    setL(lbScan, scan.on ? `Скан ${nf(scan.p * 100, 0)} %` : scan.done ? "Скан бэлэн" : "Сканнер");
  }
  function setChart() {
    const cv = P.cv || "tx"; X.plotClear();
    if (cv === "tx") { X.chartCfg({ x: "x, м (оролтоос)", y: "T_бүрх max, °C", type: "line", xr: [0, 60], yr: [100, 600], fit: false, lines: [{ y: 350, n: "анхааруулга", c: "#f59e0b" }, { y: 400, n: "зогсоох", c: "#dc2626" }], series: [{ n: "T_max(x) — скан", c: "#e11d48" }] });
      if (scan.p > 0) { const a = []; for (let i = 0; i <= NE; i++) { const m = ringMax(i); if (m.j >= 0) a.push([i, +m.T.toFixed(0)]); } X.plotSet(0, a); } }
    else if (cv === "w") { X.chartCfg({ x: "x, м", y: "Тэнхлэгийн хотойлт w, мм", type: "line", xr: [0, 60], yr: null, fit: false, lines: [], series: [{ n: "Одоогийн", c: "#2563eb" }, { n: "Төслийн (шулуун тулгуур)", c: "#94a3b8" }, { n: "Тулгуурын өндөр", c: "#e11d48" }] });
      const a = [], b = []; for (let i = 0; i <= NE; i++) { a.push([i, +(FE.w[i] * 1000).toFixed(2)]); b.push([i, +(F0.w[i] * 1000).toFixed(2)]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, KN.xs.map((x, i) => [x, +C.y[i].toFixed(2)])); }
    else { X.chartCfg({ x: "n, мин⁻¹", y: "τ, мин · φ, %", type: "line", xr: [0.8, 5], yr: [0, 60], fit: false, lines: [{ y: 7, n: "φ мин", c: "#16a34a" }, { y: 13, n: "φ макс", c: "#16a34a" }], series: [{ n: "τ(n), мин", c: "#7c3aed" }, { n: "φ(n), %", c: "#ea580c" }, { n: "Одоогийн", c: "#0f172a" }] });
      const a = [], b = []; for (let n = 0.8; n <= 5.001; n += 0.1) { const t = 1.77 * KN.L * Math.sqrt(C.th) / (C.pd * KN.Di * n), ph = C.q * t / 60 / KN.rhoB / (Math.PI * KN.Di ** 2 / 4 * KN.L) * 100; a.push([+n.toFixed(1), +t.toFixed(2)]); b.push([+n.toFixed(1), +Math.min(60, ph).toFixed(2)]); }
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, [[C.n, +C.tau.toFixed(2)], [C.n, +(C.phi * 100).toFixed(2)]]); }
  }
  function refresh() { calc(); place(); buildSeg(); setChart(); }
  function finishScan() { scan.on = false; scan.done = true; scan.p = 1; scanned.fill(1); fan.visible = false; paint = true; X.act("scan", { n: "Дахин сканнердах", on: false }); X.step(4); setChart();
    const m = scanMax(); X.note(`Скан дууссан: T_max = ${nf(m.T, 0)} °C, x ≈ ${m.x} м`, m.T > 400); }
  function verdict() {
    const c = C, mv = meas && meas.ver === adjVer, it = [];
    const ok1 = c.phi >= 0.07 && c.phi <= 0.13 && c.Pm <= KN.Pn; it.push([ok1, `Ажлын горим: φ = ${nf(c.phi * 100, 1)} % (7–13 %), τ = ${nf(c.tau, 1)} мин, P = ${nf(c.Pm, 0)} кВт (≤ ${KN.Pn})`]);
    const ok2 = mv && meas.y.every((v) => Math.abs(v) <= 2) && Math.abs(c.st) <= 1; it.push([ok2, mv ? `Тэнхлэг: y = ${meas.y.map((v) => sg(v, 1)).join(" / ")} мм (|y| ≤ 2), шулуун байдал ${nf(Math.abs(c.st), 1)} мм (≤ 1)` : "Тэнхлэг: тохируулсны дараа лазераар дахин хэмжээгүй"]);
    const ok3 = c.dev.every((d) => Math.abs(d) <= 10); it.push([ok3, `Булны урвалын хазайлт ${c.dev.map((d) => sg(d, 1)).join(" / ")} % (±10 %), σ_гулз ${nf(c.sb, 1)} МПа`]);
    const ok4 = c.ov.every((v) => v <= c.ovl) && Math.max(...c.hz) <= 550; it.push([ok4, `Овальчлал max ${nf(Math.max(...c.ov), 2)} % (≤ ${nf(c.ovl, 2)} %, бандажийн завсар ${nf(c.gap, 1)} мм), Гертц ${nf(Math.max(...c.hz), 0)} МПа (≤ 550)`]);
    const ok5 = marks.some((m) => m.ok); it.push([ok5, scan.done ? (ok5 ? `Халуун толбыг зөв олсон (x ≈ ${nf(spots[0].x, 1)} м, үлдэгдэл ${nf(TL[clamp(Math.round(spots[0].x), 0, NE) * NPH + Math.round(spots[0].ph / TAU * NPH) % NPH] * 1000, 0)} мм орчим)` : "Халуун толбыг тэмдэглээгүй / буруу байрлал") : "Бүрхүүлийг сканнердаагүй"]);
    const sc = it.filter((a) => a[0]).length;
    X.result(`<b>Үнэлгээ: ${sc}/5</b><br>` + it.map(([o, s]) => `${o ? "✅" : "❌"} ${s}`).join("<br>") + `<br><small>Δh = Δs·tan 30° = 0.577·Δs: булыг Δs-ээр дотогш шилжүүлэхэд бандаж (зуух) тэр хэмжээгээр өргөгдөнө. Бүх тоо — сургалтын утга.</small>`);
    if (sc === 5) X.step(5);
  }
  const I = {
    title: "Эргэдэг зуухны механик: байх хугацаа, дүүргэлт, хөтлөгчийн чадал, түшлэг булны урвал, тэнхлэг шулуутгах, бүрхүүлийн скан",
    goal: "Цементийн эргэдэг зуухны <b>налуу, эргэлт, материалын урсгалаас</b> материалын байх хугацаа <b>τ</b>, <b>дүүргэлт φ</b>-г тооцож зөв мужид оруулах; материалын давхаргын хүндийн төвийн моментоор <b>хөтлөгчийн чадлыг</b> үнэлэх; <b>лазераар тэнхлэгийг</b> хэмжиж түшлэг булыг шилжүүлэн тулгуурын <b>урвал, гулзайлтын хүчдэл, овальчлалыг</b> төслийн түвшинд буцаах; бүрхүүлийн <b>сканнераар халуун толбыг</b> олж доторлогооны үлдэгдлийг тооцон шийдвэр гаргах.",
    kit: ["Эргэдэг зуух Ø 4.2 × 60 м, 3 тулгуур, бандаж 62 т, титэм араа (загвар)", "Түшлэг бул Ø 1.6 м (30°), гулсах холхивч, шилжүүлэх боолт", "Лазер тэнхлэг хэмжигч (тулгуур бүрийн бай)", "Шугаман ИУ сканнер (бүрхүүлийн T)", "Овальчлал хэмжигч (shell test), хөтлөгчийн ваттметр"],
    theory: "<p><b>Байх хугацаа (USBM, Салливан):</b> τ = 1.77·L·√θ/(p·D·n) мин; L — урт, м; θ — материалын байгалийн налуугийн өнцөг, °; p — зуухны налуу, °; D — доторлогооны дотор диаметр, м; n — мин⁻¹. Материалын хэмжээ H = Q·τ, <b>дүүргэлт</b> φ = H/(ρ<sub>b</sub>·πD²L/4); сегментийн өнцөг: 2β − sin 2β = 2πφ. Хуурай аргын зуухны дүүргэлт ≈ 7–13 % (сургалтын): бага — бүтээмж, доторлогоо ил; их — дулаан солилцоо муудна.</p>" +
      "<p><b>Хөтлөгчийн чадал:</b> давхаргын хүндийн төв r<sub>c</sub> = 4R·sin³β/(3(2β − sin 2β)) эргэлтийн зүгт θ өнцгөөр өргөгдсөн тул M<sub>мат</sub> = W·r<sub>c</sub>·sin θ; булны үрэлт M<sub>үр</sub> = ΣN·(μ·d<sub>гол</sub>/D<sub>бул</sub> + f)·R<sub>бандаж</sub>, ΣN = ΣR/cos 30°; P = (M<sub>мат</sub> + M<sub>үр</sub>)·ω/η.</p>" +
      "<p><b>Тулгуурын урвал:</b> бүрхүүл — 3 тулгуурт статик тодорхой бус дам нуруу (EI, жигд ачаалал + бандаж, араа), тулгуур — пүрш k<sub>s</sub> (бул + бетон). Тулгуурын өндрийн зөрүү y<sub>i</sub> нь урвалыг дахин хуваарилж, бүрхүүлийн гулзайлтын хүчдэл σ = M/(πr²t), бандажийн дор овальчлал ω, бул–бандажийн <b>Гертцийн даралт</b> p = √(q·E*·(1/R₁ + 1/R₂)/π)-г өсгөнө. Хоёр булыг Δs-ээр дотогш шилжүүлэхэд Δh = Δs·tan 30°. Овальчлалын хязгаар ≈ D/10 % (сургалтын), бандажийн шилжилт ≈ π·завсар (мм/эрг).</p>" +
      "<p><b>Бүрхүүлийн температур:</b> q = (T<sub>хий</sub> − T<sub>бүрх</sub>)/(1/h<sub>д</sub> + t<sub>өнгөр</sub>/λ<sub>өнгөр</sub> + t<sub>дот</sub>/λ<sub>дот</sub>) = h<sub>г</sub>(T)·(T<sub>бүрх</sub> − T<sub>а</sub>), h<sub>г</sub> = h<sub>конв</sub> + εσ(T⁴ − T<sub>а</sub>⁴)/(T − T<sub>а</sub>). Урвуу тооцоо (өнгөргүй гэж): t<sub>дот</sub> ≈ λ·[(T<sub>хий</sub> − T<sub>бүрх</sub>)/q − 1/h<sub>д</sub>]. Шийдвэрийн босго: 350 °C — анхааруулга, 400 °C эсвэл t &lt; 100 мм — зогсоож доторлогоо солих (сургалтын).</p>",
    safety: "Эргэж буй зуухны бандаж, бул, титэм арааны орчинд хамгаалалтгүй ойртохгүй; булыг шилжүүлэх ажлыг зөвхөн бага эргэлтэд, бага алхмаар (≤ 0.5 мм), хоёр булыг тэгш хэмтэй, урвалыг хянаж хийнэ. Халуун бүрхүүл (200–500 °C) — түлэгдэх аюул, дулаан тусгаарлагч бээлий, нүүрний хамгаалалт. Зуухыг зогсоохдоо туслах хөтлөгчөөр тогтмол эргүүлж бүрхүүлийн гажилтаас сэргийлнэ.",
    steps: ["Налуу, эргэлт, урсгалаас τ ба дүүргэлтийг тооцно", "Ажлын горимыг бүртгэж дүүргэлтийг 7–13 %-д оруулна", "Лазераар тэнхлэгийг хэмжиж урвал, овальчлалыг шинжилнэ", "Булыг шилжүүлж тэнхлэгийг шулуутгаад дахин хэмжинэ", "Бүрхүүлийг сканнердаж халуун толбыг олно", "Дүгнэлт: бүх шалгуурыг хангана"],
    params: [
      { k: "sl", n: "Зуухны налуу", u: "%", min: 2, max: 5, step: 0.25, v: 3.5 },
      { k: "n", n: "Эргэлт n", u: "мин⁻¹", min: 0.8, max: 5, step: 0.1, v: 3.2 },
      { k: "q", n: "Материалын урсгал Q", u: "т/ц", min: 60, max: 220, step: 5, v: 140 },
      { k: "th", n: "Налуугийн өнцөг θ", u: "°", min: 30, max: 42, step: 1, v: 35 },
      { k: "gap", n: "Бандажийн завсар", u: "мм", min: 1, max: 12, step: 0.5, v: 4 },
      { k: "pier", n: "Тохируулах тулгуур", opts: [["0", "1 (хүйтэн тал)"], ["1", "2 (дунд)"], ["2", "3 (халуун тал)"]], v: "1" },
      { k: "ds", n: "Булны шилжилт Δs (+ дотогш)", u: "мм", min: -20, max: 20, step: 0.5, v: 0 },
      { k: "xs", n: "Тэмдэглэх байрлал x", u: "м", min: 0, max: 60, step: 0.5, v: 30 },
      { k: "thv", n: "Дулааны дүрс (сканы дараа)", bool: true, v: true },
      { k: "cv", n: "График", opts: [["tx", "Бүрхүүлийн T(x)"], ["w", "Тэнхлэгийн хотойлт"], ["tn", "τ ба φ — эргэлт"]], v: "tn" },
    ],
    actions: [{ k: "run", n: "Зогсоох", icon: "pause" }, { k: "rec", n: "Горим бүртгэх", pri: true, icon: "rec" }, { k: "laser", n: "Тэнхлэг хэмжих", icon: "check" }, { k: "scan", n: "Бүрхүүл сканнердах", icon: "play" }, { k: "mark", n: "Халуун толбо тэмдэглэх", icon: "check" }, { k: "chk", n: "Дүгнэх", icon: "check" }, { k: "new", n: "Шинэ зуух", icon: "reset" }],
    chart: { x: "n, мин⁻¹", y: "τ, мин · φ, %", type: "line", series: [{ n: "τ(n), мин" }, { n: "φ(n), %" }, { n: "Одоогийн" }] },
    cols: ["Налуу, %", "n, мин⁻¹", "Q, т/ц", "τ, мин", "φ, %", "P, кВт", "R₁, кН", "R₂, кН", "R₃, кН", "ω max, %", "Шулуун, мм"],
    view: { pos: [0.2, 7.2, 16.4], target: [-0.6, 2.0, 0] },
    reset() { run = true; X.act("run", { n: "Зогсоох", icon: "pause" }); generate(); X.setParam("ds", 0); refresh(); X.result(null); paintShell(); drawBoard(); },
    onParam(k, v) {
      if (k === "pier") { X.setParam("ds", adj[clamp(+v | 0, 0, 2)]); return; }
      if (k === "ds") { const i = clamp(+P.pier | 0, 0, 2); adj[i] = num(v, -20, 20, 0); adjVer++; calc(); setChart(); if (meas) X.note("Тохируулга өөрчлөгдсөн — лазераар дахин хэмжинэ үү"); X.step(3); return; }
      if (k === "thv") { paint = true; return; }
      if (k === "cv") { setChart(); return; }
      if (k === "xs") { dirty = true; return; }
      refresh(); X.step(0);
    },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { n: run ? "Зогсоох" : "Эргүүлэх", icon: run ? "pause" : "play" }); if (!run && scan.on) X.note("Зуух зогссон — скан түр зогсов"); }
      else if (k === "rec") { const c = C; recs++; X.row([+c.sl.toFixed(2), +c.n.toFixed(1), c.q, +c.tau.toFixed(1), +(c.phi * 100).toFixed(1), +c.Pm.toFixed(0), ...FE.R.map((R) => +(R / 1000).toFixed(0)), +Math.max(...c.ov).toFixed(2), +Math.abs(c.st).toFixed(1)]);
        X.step(0); if (c.phi >= 0.07 && c.phi <= 0.13) X.step(1); else X.note(c.phi > 0.13 ? "Дүүргэлт их — эргэлтийг нэмэх эсвэл урсгалыг багасгана" : "Дүүргэлт бага — эргэлтийг бууруулах эсвэл урсгалыг нэмнэ", true); }
      else if (k === "laser") { const r = rng(seed ^ (adjVer * 2654435761)); meas = { y: C.y.map((v) => Math.round((v + 0.15 * r.g()) * 10) / 10), ver: adjVer }; laser.visible = true; dirty = true; X.step(2);
        if (meas.y.every((v) => Math.abs(v) <= 2) && Math.abs(C.st) <= 1) { X.note("Тэнхлэг хүлцэлд байна"); X.step(3); } else X.note(`Тэнхлэгийн хазайлт: ${meas.y.map((v) => sg(v, 1)).join(" / ")} мм — шаардлагатай Δs ≈ ${meas.y.map((v) => sg(-v / TAN30, 1)).join(" / ")} мм`); }
      else if (k === "scan") { if (!run) { X.note("Зуухыг эргүүлж байж сканнердана", true); return; } scan = { on: true, p: 0, done: false }; scanned.fill(0); angS = ang; fan.visible = true; paint = true; X.act("scan", { n: "Сканнердаж байна…", on: true }); }
      else if (k === "mark") { if (!scan.done) { X.note("Эхлээд бүрхүүлийг бүтэн эргэлтээр сканнердана уу", true); return; }
        const x = Math.round(num(P.xs, 0, 60, 30)), m = ringMax(x), q = hOut(m.T) * (m.T - KN.Ta), t = Math.max(0, lamL(x) * ((gasT(x) - m.T) / q - 1 / KN.hin - KN.ts / 45));
        const dec = m.T >= 400 || t < 0.1 ? "зогсоож доторлогоо солих" : m.T >= 350 ? "ажиглах, сэнсээр хөргөх" : "хэвийн";
        const ok = Math.abs(x - spots[0].x) <= 1.5; lastMark = { x, T: m.T, t, dec, ok }; marks.push({ x, ok }); if (marks.length > 20) marks.shift(); dirty = true;
        X.note(`x = ${x} м: T_max ${nf(m.T, 0)} °C, доторлогоо ≈ ${nf(t * 1000, 0)} мм → ${dec}`, m.T >= 400); if (ok) X.step(4); }
      else if (k === "chk") verdict();
      else if (k === "new") { seed = newSeed(); I.reset(); X.clearRows(); }
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05);
      if (run) { const w = C.n * TAU / 60; ang += w * st;
        if (scan.on) { const p = (ang - angS) / TAU; for (let j = Math.floor(scan.p * NPH); j <= Math.min(NPH - 1, Math.floor(p * NPH)); j++) if (!scanned[j]) { scanned[j] = 1; paint = true; dirty = true; } scan.p = p; if (p >= 1) finishScan(); } }
      rot.rotation.x = ang; csR.rotation.z = ang; pin.rotation.x = -ang * rG / pR;
      for (const m of rollers) m.rotation.x = -ang * rT / rR;
      if (scan.on) fanM.opacity = 0.12 + 0.06 * Math.sin(ang * 40);
      if (I._g(dt)) { if (paint) paintShell(); if (dirty) drawBoard(); if (scan.on && (P.cv || "tn") === "tx") setChart(); }
    },
    _g: gate(8),
    read() {
      const c = C; return [["τ", nf(c.tau, 1), "мин"], ["Дүүргэлт φ / 2β", `${nf(c.phi * 100, 1)} / ${nf(c.b2 * R2D, 0)}`, "% / °"], ["Материал H", nf(c.H, 1), "т"], ["P хөтлөгч", nf(c.Pm, 0), "кВт"],
        ["R₁ / R₂ / R₃", FE.R.map((R) => nf(R / 1e6, 2)).join(" / "), "МН"], ["Овальчлал max", nf(Math.max(...c.ov), 2), "%"], ["σ_гулз max", nf(c.sb, 1), "МПа"], ["Тулгуурын y", c.y.map((v) => sg(v, 1)).join(" / "), "мм"], ["Скан", scan.done ? "бэлэн" : scan.on ? nf(scan.p * 100, 0) + " %" : "—"]];
    },
    busy: () => scan.on && run,
    snap: () => ({ seed, adj: adj.map((v) => +v.toFixed(2)), sc: scan.done ? 1 : 0, mk: marks.slice(-10).map((m) => [m.x, m.ok ? 1 : 0]), ms: meas && meas.ver === adjVer ? meas.y : null }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = (s.seed >>> 0) || seed;
      if (sd !== seed) { seed = sd; generate(); paint = true; }
      let ch = false; if (Array.isArray(s.adj)) s.adj.slice(0, 3).forEach((v, i) => { const a = num(v, -20, 20, 0); if (a !== adj[i]) { adj[i] = a; ch = true; } });
      if (ch) { adjVer++; X.setParam("ds", adj[clamp(+P.pier | 0, 0, 2)]); }
      calc();
      if (Array.isArray(s.ms) && s.ms.length === 3) { const y = s.ms.map((v) => num(v, -50, 50, 0)); if (!meas || meas.ver !== adjVer || y.some((v, i) => v !== meas.y[i])) meas = { y, ver: adjVer }; }
      if (s.sc && !scan.done && !scan.on) { scanned.fill(1); scan.p = 1; scan.done = true; fan.visible = false; paint = true; }
      if (Array.isArray(s.mk)) marks = s.mk.slice(-10).filter(Array.isArray).map((m) => ({ x: num(m[0], 0, 60, 0), ok: !!m[1] }));
      laser.visible = !!meas; refresh(); dirty = true;
    },
    dispose() { lgeo.dispose(); fanG.dispose(); brickT.dispose(); },
  };
  return I;
};

/* ======================= batch — бетон зуурмагийн үйлдвэрийн тунлалт ======================= */
// Үйлдвэрийн батлагдсан жор (1 м³, дүүргэгч — SSD): жорыг энд тооцохгүй, зөвхөн тунлана (сургалтын утга)
const REC = {
  c25: { n: "C20/25 · S3", c: 300, w: 180, s: 840, g: 1010, a: 0.8, fc: 33, sl: 120 },
  c30: { n: "C30/37 · S3", c: 360, w: 176, s: 780, g: 1030, a: 1.0, fc: 45, sl: 120 },
  c40: { n: "C40/50 · S4", c: 430, w: 168, s: 720, g: 1050, a: 1.4, fc: 58, sl: 180 },
};
const WAS = 1.0, WAG = 0.6; // дүүргэгчийн ус шингээлт, % (элсний лабораториос)
// тэжээгч: cr/fr — их/бага хурд кг/с, sw — бага хурданд шилжих хувь, td — хаалт хаагдах хугацаа с, col — агаар дахь баганa кг, n — нэр
const FD = {
  s: { n: "Элс 0/4", cr: 140, fr: 40, sw: 0.88, td: 0.55, col: 10, tol: 3, c: [0.78, 0.63, 0.40] },
  g: { n: "Хайрга 4/16", cr: 170, fr: 50, sw: 0.88, td: 0.5, col: 14, tol: 3, c: [0.55, 0.54, 0.52] },
  c: { n: "Цемент", cr: 30, fr: 12, sw: 0.9, td: 1.2, col: 3.5, tol: 3, c: [0.72, 0.72, 0.70] },
  w: { n: "Ус", cr: 16, fr: 4, sw: 0.9, td: 0.7, col: 1.0, tol: 3, c: [0.35, 0.62, 0.95] },
  a: { n: "Хуванцаржуулагч", cr: 0.25, fr: 0.08, sw: 0.85, td: 0.6, col: 0.01, tol: 5, c: [0.95, 0.55, 0.15] },
};
const MK = ["s", "g", "c", "w", "a"], BTC = 14, BTD = 12, VNOM = 2.0;

M.batch = (X) => {
  const P = X.p; let seed = newSeed(), rn = rng(seed), base = { s: 5, g: 1.5 }, B = null, run = false, acc = 0, hist = [], nB = 0, truckV = 0, meas = null, dirty = true, plotT = 0;
  const pre = () => ({ s: num(P.ps, 0, 80, 0), g: num(P.pg, 0, 80, 0), c: num(P.pc, 0, 40, 0), w: num(P.pw, 0, 12, 0), a: 0 });
  function newShift() { rn = rng(seed); base = { s: Math.round(rn.u(3.5, 8.0) * 10) / 10, g: Math.round(rn.u(0.8, 2.4) * 10) / 10 }; hist = []; nB = 0; truckV = 0; B = null; meas = null; dirty = true; }
  const tauM = (V, sl) => 6 * Math.pow(120 / Math.max(30, sl), 0.35) * (1 + 0.6 * Math.max(0, V / VNOM - 0.8));
  const cvAt = (V, sl, t) => 45 * Math.exp(-t / tauM(V, sl)) + 1.2 + (V > 2.25 ? 1.6 : 0);
  const pStable = (V, sl) => 11 + V * 26 * Math.pow(100 / Math.max(25, sl), 0.55);

  function startBatch() {
    const R = REC[pickOf(REC, P.rec, "c30")], V = num(P.vb, 0.5, 2.5, 1.5);
    const wS = clamp(base.s + 0.25 * rn.g(), 0.5, 14), wG = clamp(base.g + 0.08 * rn.g(), 0.2, 6);
    const uS = P.probe ? clamp(wS + 0.12 * rn.g(), 0, 14) : num(P.ws, 0, 12, 4), uG = num(P.wg, 0, 5, 1);
    const tg = { s: R.s * V * (1 + uS / 100) / (1 + WAS / 100), g: R.g * V * (1 + uG / 100) / (1 + WAG / 100), c: R.c * V, a: R.a / 100 * R.c * V };
    tg.w = Math.max(0, R.w * V - R.s * V * (uS - WAS) / 100 / (1 + WAS / 100) - R.g * V * (uG - WAG) / 100 / (1 + WAG / 100));
    const pr = pre(), m = {};
    for (const k of MK) m[k] = { tgt: tg[k], pre: pr[k], cut: tg[k] - pr[k], rd: 0, st: k === "g" ? 0 : 1, rate: 0, fly: 0, rem: 0, t: 0 };
    B = { R, V, wS, wG, uS, uG, m, ph: 0, t: 0, tw: 0, mixT: num(P.tm, 10, 120, 30), cv: 45, pw: 11, fill: 0, dis: 0, res: null };
    if (V > 2.25) X.note("Багц холигчийн нэрлэсэн багтаамжаас (2.0 м³) их — асгарал, жигдрэл муудна", true);
    X.plotClear(); plotT = 0; dirty = true;
  }
  function wStep(m, f, dt) {
    if (m.st === 1) {
      if (m.cut <= 0) { m.st = 3; m.rate = 0; return; }
      const rate = m.rd < f.sw * m.tgt ? f.cr : f.fr, nx = m.rd + rate * dt; m.t += dt;
      if (nx >= m.cut) { m.rd = Math.max(m.rd, m.cut); m.st = 2; m.fly = Math.max(0, rate * f.td * (1 + 0.08 * rn.g()) + f.col * (1 + 0.2 * rn.g())); m.rem = m.fly; m.rate = rate; }
      else { m.rd = nx; m.rate = rate; }
    } else if (m.st === 2) { const d = Math.min(m.rem, m.fly * dt / f.td * 1.25 + 1e-9); m.rd += d; m.rem -= d; m.rate = d / dt; m.t += dt; if (m.rem <= 1e-6) { m.st = 3; m.rate = 0; } }
  }
  function compose() {
    const b = B, m = b.m, R = b.R, V = b.V;
    const sS = m.s.rd * (1 + WAS / 100) / (1 + b.wS / 100), gS = m.g.rd * (1 + WAG / 100) / (1 + b.wG / 100);
    const W = m.w.rd + m.s.rd * (b.wS - WAS) / (100 + b.wS) + m.g.rd * (b.wG - WAG) / (100 + b.wG);
    const wc = W / Math.max(1, m.c.rd), wcd = R.w / R.c, dW = (W - R.w * V) / V, sl = clamp(R.sl + 5 * dW, 0, 260);
    const e = {}; for (const k of MK) e[k] = m[k].tgt > 0 ? (m[k].rd - m[k].tgt) / m[k].tgt * 100 : 0;
    const eAgg = (m.s.rd + m.g.rd - m.s.tgt - m.g.tgt) / (m.s.tgt + m.g.tgt) * 100;
    b.res = { e, eAgg, sS: sS / V, gS: gS / V, W: W / V, C: m.c.rd / V, wc, wcd, dW, sl, f: R.fc * Math.pow(14, -(wc - wcd)), tau: tauM(V, sl), Ps: pStable(V, sl) };
  }
  function stepB(dt) {
    const b = B; if (!b) return;
    if (b.ph === 0) {
      for (const k of MK) wStep(b.m[k], FD[k], dt);
      if (b.m.s.st === 3 && b.m.g.st === 0) { b.m.g.st = 1; }
      b.t += dt; if (MK.every((k) => b.m[k].st === 3)) { b.tw = b.t; b.ph = 1; b.t = 0; compose(); }
    } else if (b.ph === 1) { b.t += dt; b.fill = clamp(b.t / BTC, 0, 1); const r = b.res, wet = Math.exp(-(((b.t - 7) / 3) ** 2)); b.pw = 11 + (r.Ps - 11) * b.fill * (1 + 0.9 * wet); b.cv = 45; if (b.t >= BTC) { b.ph = 2; b.t = 0; } }
    else if (b.ph === 2) { b.t += dt; const r = b.res; b.cv = cvAt(b.V, r.sl, b.t); b.pw = r.Ps + (r.Ps - 11) * 0.6 * Math.exp(-b.t / r.tau); if (b.t >= b.mixT) { b.ph = 3; b.t = 0; } }
    else if (b.ph === 3) { b.t += dt; b.dis = clamp(b.t / BTD, 0, 1); b.pw = 11 + (b.res.Ps - 11) * (1 - b.dis); if (b.t >= BTD) finish(); }
  }
  function finish() {
    const b = B, r = b.res; b.ph = 4; run = false; X.act("go", { n: "Багц гаргах", on: false }); nB++;
    const cycle = BTC + Math.max(b.mixT + BTD, b.tw) + 4, prod = b.V * 3600 / cycle, cv = cvAt(b.V, r.sl, b.mixT);
    const okW = Math.abs(r.e.c) <= 3 && Math.abs(r.e.w) <= 3 && Math.abs(r.eAgg) <= 3 && Math.abs(r.e.a) <= 5;
    const rec = { n: nB, V: b.V, eC: r.e.c, eW: r.e.w, eS: r.e.s, eG: r.e.g, eAgg: r.eAgg, eA: r.e.a, wc: r.wc, wcd: r.wcd, cv, f: r.f, fc: b.R.fc, prod, sl: r.sl, sld: b.R.sl, Ps: r.Ps, dS: b.uS - b.wS, dG: b.uG - b.wG, okW, rec: pickOf(REC, P.rec, "c30") };
    hist.push(rec); if (hist.length > 30) hist.shift();
    truckV += b.V; if (truckV > 7.9) { X.note(`Автомиксер дүүрэв (${nf(truckV, 1)} м³) — дараагийн машин`); truckV = 0; }
    X.row([nB, b.V, +r.e.c.toFixed(2), +r.e.w.toFixed(2), +r.eAgg.toFixed(2), +r.e.a.toFixed(2), +r.wc.toFixed(3), +cv.toFixed(1), +r.f.toFixed(1), +prod.toFixed(0), okW && cv <= 3 && Math.abs(r.wc - r.wcd) <= 0.02 ? "✓" : "✗"]);
    X.step(1); if (okW) X.step(2); if (cv <= 3) X.step(3);
    if (P.ad) { const nm = { s: "ps", g: "pg", c: "pc", w: "pw" }, mx = { s: 80, g: 80, c: 40, w: 12 }, stp = { s: 1, g: 1, c: 0.5, w: 0.2 };
      for (const k of ["s", "g", "c", "w"]) { const m = b.m[k], v = clamp(m.pre + 0.7 * (m.rd - m.tgt), 0, mx[k]); X.setParam(nm[k], Math.round(v / stp[k]) * stp[k]); } }
    setChart(); verdict(false); dirty = true;
  }
  function verdict(show) {
    const h = hist[hist.length - 1]; if (!h) { if (show) X.note("Эхлээд багц гаргана уу", true); return; }
    const it = [];
    it.push([Math.abs(h.dS) <= 0.3 && Math.abs(h.dG) <= 0.3, `Чийгийн засвар: оруулсан − бодит = элс ${sg(h.dS, 2)} %, хайрга ${sg(h.dG, 2)} % (±0.3 %)`]);
    it.push([h.okW, `Тунлалт (EN 206): цемент ${sg(h.eC, 2)} %, ус ${sg(h.eW, 2)} %, дүүргэгч ${sg(h.eAgg, 2)} % (±3 %), нэмэлт ${sg(h.eA, 1)} % (±5 %)`]);
    it.push([h.cv <= 3, `Холих жигдрэл CV = ${nf(h.cv, 1)} % (≤ 3 %)`]);
    it.push([Math.abs(h.wc - h.wcd) <= 0.02 && Math.abs(h.sl - h.sld) <= 30, `w/c = ${nf(h.wc, 3)} (жор ${nf(h.wcd, 3)}, ±0.02), суулт ≈ ${nf(h.sl, 0)} мм (жор ${h.sld} ± 30), f таамаг ${nf(h.f, 1)} МПа (зорилт ${h.fc})`]);
    const all = it.every((a) => a[0]); it.push([all && h.prod >= 80, `Бүтээмж ${nf(h.prod, 0)} м³/ц (≥ 80 м³/ц, бусад шалгуур хангагдсан үед)`]);
    const sc = it.filter((a) => a[0]).length;
    X.result(`<b>${h.n}-р багц — үнэлгээ ${sc}/5</b><br>` + it.map(([o, s]) => `${o ? "✅" : "❌"} ${s}`).join("<br>") + "<br><small>Хүлцэл — EN 206-ийн тунлалтын нарийвчлалын зарчмаар; бат бэхийн таамаг f = f<sub>зорилт</sub>·14<sup>−Δ(w/c)</sup> — сургалтын харьцаа.</small>");
    if (sc === 5) X.step(4);
  }

  /* ---- 3D: бункер, жинлүүр, тууз, силос + шнек, усны тунлагч, хос голт холигч, автомиксер ---- */
  const steel = X.mat("#64748b", { m: 0.6, r: 0.4 }), frameM = X.mat("#1e3a8a", { m: 0.4, r: 0.5 }), galv = X.mat("#cbd5e1", { m: 0.7, r: 0.35 }), conc = X.mat("#a8a29e", { r: 0.9 });
  const post = (x, z, h, y = 0, r = 0.06, m = frameM) => { const c = X.cyl(r, r, h, m, { seg: 8 }); X.add(c, x, y, z); return c; };
  // дүүргэгчийн бункер (2 тасалгаа)
  const binG = new T.Group(); X.add(binG, -6.35, 0, 0);
  [[-1.2, -0.7], [1.2, -0.7], [-1.2, 0.7], [1.2, 0.7]].forEach(([x, z]) => post(-6.35 + x, z, 3.45));
  const binW = X.box(2.5, 1.35, 1.5, X.mat("#94a3b8", { m: 0.5, r: 0.45, op: 0.35 })); binW.position.y = 3.9; binG.add(binW);
  const binsF = [], gates = [];
  [-0.6, 0.6].forEach((x, i) => { const fu = X.cyl(0.85, 0.16, 0.5, steel, { seg: 4 }); fu.rotation.y = Math.PI / 4; fu.position.set(x, 3.4, 0); binG.add(fu);
    const f = X.box(1.12, 1, 1.4, X.mat(i ? "#8d8a84" : "#c8a165", { r: 0.95 })); f.position.set(x, 3.92, 0); binG.add(f); binsF.push(f);
    const gt = X.box(0.3, 0.06, 0.3, "#334155"); gt.position.set(x, 3.36, 0); binG.add(gt); gates.push(gt);
    X.tag(f, i ? "Хайрга 4/16 — бункер (хоёр хурдтай пневмат хаалт)" : "Элс 0/4 — бункер (чийг их хэлбэлздэг)"); });
  const part = X.box(0.04, 1.35, 1.5, steel); part.position.y = 3.9; binG.add(part);
  // дүүргэгчийн жинлүүр (нэмэгдүүлэх жигнэлт)
  const ahG = X.cyl(0.95, 0.22, 0.65, X.mat("#94a3b8", { m: 0.5, r: 0.4, op: 0.5 }), { seg: 4 }); ahG.rotation.y = Math.PI / 4; X.add(ahG, -6.35, 2.5, 0);
  const ahF = X.cyl(0.8, 0.18, 0.55, X.mat("#a8957a", { r: 0.95 }), { seg: 4 }); ahF.rotation.y = Math.PI / 4; X.add(ahF, -6.35, 2.52, 0);
  X.tag(ahG, "Дүүргэгчийн жинлүүр (3 ачааллын эс): элс → хайрга нэмэгдүүлэх жигнэлт");
  // налуу туузан конвейер
  const b0 = [-6.35, 2.3], b1 = [-1.05, 3.9], bl = Math.hypot(b1[0] - b0[0], b1[1] - b0[1]), ba = Math.atan2(b1[1] - b0[1], b1[0] - b0[0]);
  const beltT = procTex(256, 64, (c, w, h) => { c.fillStyle = "#26272b"; c.fillRect(0, 0, w, h); const r = rng(77); for (let i = 0; i < 260; i++) { c.fillStyle = r() < 0.5 ? "#b08d5a" : "#7d7a73"; c.beginPath(); c.arc(r() * w, 8 + r() * (h - 16), 2 + r() * 4, 0, TAU); c.fill(); } }, [6, 1]);
  const beltM = new T.MeshStandardMaterial({ map: beltT, roughness: 0.85 }), belt = new T.Mesh(new T.BoxGeometry(bl, 0.05, 0.5), [X.mat("#111827"), X.mat("#111827"), beltM, X.mat("#111827"), X.mat("#111827"), X.mat("#111827")]);
  belt.position.set((b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2, 0); belt.rotation.z = ba; X.g.add(belt); X.tag(belt, "Налуу туузан конвейер: жигнэсэн дүүргэгчийг холигч руу");
  const bfr = new T.Mesh(new T.BoxGeometry(bl, 0.14, 0.6), frameM); bfr.position.set((b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2 - 0.1, 0); bfr.rotation.z = ba; X.g.add(bfr);
  [0.3, 0.55, 0.8].forEach((u) => post(lerp(b0[0], b1[0], u), 0, lerp(b0[1], b1[1], u) - 0.15, 0, 0.05));
  // холигчийн тавцан, хос голт холигч (урд хана — шил)
  [[-1.6, -0.8], [0.6, -0.8], [-1.6, 0.8], [0.6, 0.8]].forEach(([x, z]) => post(x, z, 2.3, 0, 0.08));
  const plat = X.box(2.6, 0.12, 1.9, frameM); X.add(plat, -0.5, 2.3, 0);
  const mxG = new T.Group(); X.add(mxG, -0.55, 2.42, 0);
  const mw = (w, h, d, x, y, z, m) => { const b = X.box(w, h, d, m || galv); b.position.set(x, y, z); mxG.add(b); return b; };
  mw(1.9, 0.08, 1.2, 0, 0, 0); mw(1.9, 0.95, 0.06, 0, 0, -0.57); mw(0.06, 0.95, 1.2, -0.92, 0, 0); mw(0.06, 0.95, 1.2, 0.92, 0, 0);
  mw(1.9, 0.08, 0.55, 0, 0.95, -0.32, X.mat("#475569", { m: 0.5 }));
  const glass = mw(1.9, 0.95, 0.03, 0, 0, 0.6, X.glass()); glass.renderOrder = 2;
  const cfM = own(X, "#8a7d6a", { r: 0.9 }), cfill = X.box(1.78, 1, 1.08, cfM); cfill.position.set(0, 0.08, 0); cfill.scale.y = 0.001; mxG.add(cfill);
  const cA = X.col("#7a6a55"), cB = X.col("#9ca3af");
  const shafts = [-0.26, 0.26].map((z) => { const s = new T.Group(); s.position.set(0, 0.42, z); mxG.add(s); s.add(cylA(X, 0.05, 1.8, steel, "x", 10));
    for (let i = 0; i < 7; i++) { const arm = new T.Group(); arm.position.x = -0.75 + i * 0.25; arm.rotation.x = i * 1.1; s.add(arm); const a = X.box(0.05, 0.3, 0.05, steel); arm.add(a); const pd = X.box(0.14, 0.05, 0.12, X.mat("#334155", { m: 0.5 })); pd.position.y = 0.3; pd.rotation.y = 0.5; arm.add(pd); }
    return s; });
  [-1.05, 1.05].forEach((x) => { const mo = cylA(X, 0.16, 0.36, X.mat("#1d4ed8", { m: 0.3 }), "x", 16); mo.position.set(x, 0.45, 0); mxG.add(mo); });
  X.tag(glass, "Хос голт албадан холигч (2.0 м³, 2 × 37 кВт): сэлүүр эсрэг эргэнэ; чадлын муруйгаар өтгөрөл хянана");
  const chute = X.cyl(0.18, 0.12, 0.35, steel, { seg: 4 }); chute.rotation.y = Math.PI / 4; X.add(chute, -0.55, 1.98, 0);
  // цемент, ус, нэмэлтийн жинлүүр (холигчийн дээр)
  [[-1.4, -0.7], [1.5, -0.7], [-1.4, 0.7], [1.5, 0.7]].forEach(([x, z]) => post(x, z, 1.75, 2.42, 0.05));
  const top = X.box(3.0, 0.08, 1.5, frameM); X.add(top, 0.05, 4.15, 0);
  const chop = X.cyl(0.48, 0.14, 0.7, X.mat("#94a3b8", { m: 0.5, op: 0.55 }), { seg: 20 }); X.add(chop, -0.25, 3.5, -0.15);
  const chopT = X.cyl(0.48, 0.48, 0.45, X.mat("#94a3b8", { m: 0.5, op: 0.55 }), { seg: 20 }); X.add(chopT, -0.25, 4.2, -0.15);
  const cfl = X.cyl(0.44, 0.12, 0.66, X.mat("#b9b8b3", { r: 0.95 }), { seg: 20 }); X.add(cfl, -0.25, 3.52, -0.15); cfl.scale.y = 0.001;
  X.tag(chop, "Цементийн жинлүүр (шнекээр тэжээнэ; урьдчилсан таслалт — шнек зогссоны дараах «агаар дахь» цемент)");
  const whG = X.cyl(0.3, 0.3, 0.7, X.glass(), { seg: 24 }); whG.renderOrder = 2; X.add(whG, 0.75, 3.55, -0.1);
  const whF = X.cyl(0.28, 0.28, 1, own(X, "#3b82f6", { op: 0.65, r: 0.1 }), { seg: 24 }); X.add(whF, 0.75, 3.57, -0.1); whF.scale.y = 0.001;
  X.tag(whG, "Усны жинлүүр (хоёр хурдтай хавхлага)"); X.g.add(X.tube([[0.75, 3.56, -0.1], [0.62, 3.47, -0.1], [0.28, 3.5, -0.1]], 0.04, "#2563eb"));
  const adG = X.cyl(0.14, 0.14, 0.4, own(X, "#f97316", { op: 0.7 }), { seg: 16 }); X.add(adG, 1.3, 3.6, -0.15); X.tag(adG, "Химийн нэмэлтийн тунлагч (хуванцаржуулагч, ±5 %)");
  // цементийн силос ба шнек
  [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].forEach(([x, z]) => post(3.1 + x, -0.9 + z, 2.35, 0, 0.06, steel));
  const silo = X.cyl(0.62, 0.62, 4.0, X.mat("#e5e7eb", { m: 0.3, r: 0.5 }), { seg: 28 }); X.add(silo, 3.1, 2.3, -0.9);
  const scone = X.cyl(0.62, 0.12, 0.95, X.mat("#e5e7eb", { m: 0.3, r: 0.5 }), { seg: 28 }); X.add(scone, 3.1, 1.35, -0.9);
  X.tag(silo, "Цементийн силос (CEM I 42.5R), агааржуулагч, шүүлтүүр");
  const s0 = new T.Vector3(3.1, 1.25, -0.9), s1 = new T.Vector3(-0.1, 5.35, -0.2), sd = s1.clone().sub(s0), sl0 = sd.length();
  const scr = cylA(X, 0.11, sl0, X.mat("#9ca3af", { m: 0.6, r: 0.4 }), "y", 14); scr.position.copy(s0).addScaledVector(sd, 0.5); scr.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), sd.clone().normalize()); X.g.add(scr);
  const smot = X.cyl(0.13, 0.13, 0.3, X.mat("#1d4ed8", { m: 0.3 }), { seg: 14 }); smot.position.set(-0.2, 5.25, -0.2); X.g.add(smot);
  const sfan = X.box(0.32, 0.03, 0.06, "#e5e7eb"); sfan.position.set(-0.2, 5.58, -0.2); X.g.add(sfan);
  X.tag(scr, "Цементийн шнек (давтамж хувиргагчтай): энд зөвхөн тунлах хугацаа ба таслалтын төхөөрөмж");
  // ус хадгалах сав
  const wt = X.cyl(0.55, 0.55, 1.3, X.mat("#64748b", { m: 0.4 }), { seg: 24 }); X.add(wt, 1.9, 0, -2.3); X.tag(wt, "Усны сав, насос");
  X.g.add(X.tube([[1.9, 1.3, -2.3], [1.9, 4.7, -2.3], [1.2, 4.75, -1.0], [0.75, 4.6, -0.1]], 0.05, "#2563eb"));
  // автомиксер
  const trk = new T.Group(); X.add(trk, 0, 0, 0);
  const tb = X.box(3.1, 0.2, 1.1, "#1f2937"); tb.position.set(0.55, 0.35, 0); trk.add(tb);
  const cab = X.rbox(0.75, 1.2, 1.15, 0.1, "#dc2626", { m: 0.3, r: 0.4 }); cab.position.set(1.85, 0.55, 0); trk.add(cab);
  const win = X.box(0.04, 0.4, 0.95, own(X, "#0f172a", { m: 0.3, r: 0.1 })); win.position.set(2.23, 1.2, 0); trk.add(win);
  const wg = new T.CylinderGeometry(0.28, 0.28, 0.2, 20); wg.rotateX(Math.PI / 2);
  [[-0.6], [0.2], [1.95]].forEach(([x]) => [-0.48, 0.48].forEach((z) => { const w = new T.Mesh(wg, X.mat("#111827", { r: 0.9 })); w.position.set(x, 0.28, z); trk.add(w); }));
  const drT = new T.Group(); drT.position.set(0.55, 1.2, 0); drT.rotation.z = -0.18; trk.add(drT); const drum = new T.Group(); drT.add(drum);
  const dpts = [[0.02, -1.05], [0.3, -0.95], [0.6, -0.4], [0.62, 0.2], [0.45, 0.85], [0.25, 1.1], [0.24, 1.15]].map(([r, y]) => new T.Vector2(r, y));
  const dg = new T.LatheGeometry(dpts, 28); dg.rotateZ(Math.PI / 2);
  const drM = X.mat("#f59e0b", { m: 0.3, r: 0.5 }), dm = new T.Mesh(dg, drM); drum.add(dm);
  for (let i = 0; i < 3; i++) { const st = X.box(1.6, 0.04, 0.04, "#1f2937"); st.position.set(0.1, 0, 0); st.rotation.x = i * 2.1; st.translateY(0.6); drum.add(st); }
  const thop = X.cyl(0.3, 0.12, 0.3, steel, { seg: 12 }); thop.position.set(-0.6, 1.62, 0); trk.add(thop);
  X.tag(dm, "Автомиксер 8 м³: багцуудыг хүлээн авч эргүүлж тээвэрлэнэ");
  // SCADA
  const bd = board(X, 3.4, 2.4, { y: 0.7, px: 1024, bg: "#0b1220" }); X.add(bd.g, 6.05, 0, 0.9, -0.45);
  X.tag(bd.scr.mesh, "SCADA: зорилт ба бодит жин, урьдчилсан таслалт, чийгийн засвар, холигчийн чадал");
  const lbG = [X.label("Элс / хайрга", [-6.35, 5.55, 0]), X.label("Силос", [3.1, 6.55, -0.9]), X.label("Холигч", [-0.55, 1.9, 0.9])];
  // урсгалын бөөмс (Points): элс, хайрга, цемент, ус, туузаас холигч, холигчоос автомиксер
  const NPT = low() ? 500 : 1200, pp = new Float32Array(NPT * 3), pc = new Float32Array(NPT * 3), pv = new Float32Array(NPT), pty = new Float32Array(NPT);
  for (let i = 0; i < NPT; i++) pp[i * 3 + 1] = -50;
  const pg = new T.BufferGeometry(); pg.setAttribute("position", new T.BufferAttribute(pp, 3)); pg.setAttribute("color", new T.BufferAttribute(pc, 3));
  const pm = new T.PointsMaterial({ size: 0.06, vertexColors: true, sizeAttenuation: true }), pts = new T.Points(pg, pm); pts.frustumCulled = false; X.g.add(pts);
  const EM = [
    { x: -6.95, y: 3.3, z: 0, ty: 2.95, r: 0.08, c: FD.s.c, rate: 0, acc: 0 }, { x: -5.75, y: 3.3, z: 0, ty: 2.95, r: 0.08, c: FD.g.c, rate: 0, acc: 0 },
    { x: -0.12, y: 5.3, z: -0.18, ty: 4.45, r: 0.05, c: FD.c.c, rate: 0, acc: 0 }, { x: 0.75, y: 4.6, z: -0.1, ty: 4.2, r: 0.03, c: FD.w.c, rate: 0, acc: 0 },
    { x: -6.35, y: 2.48, z: 0, ty: 2.33, r: 0.1, c: [0.68, 0.6, 0.48], rate: 0, acc: 0 }, { x: -1.0, y: 3.88, z: 0, ty: 2.9, r: 0.12, c: [0.68, 0.6, 0.48], rate: 0, acc: 0 },
    { x: -0.25, y: 3.48, z: -0.15, ty: 3.0, r: 0.06, c: FD.c.c, rate: 0, acc: 0 }, { x: 0.28, y: 3.45, z: -0.1, ty: 3.0, r: 0.04, c: FD.w.c, rate: 0, acc: 0 },
    { x: -0.55, y: 1.98, z: 0, ty: 1.62, r: 0.08, c: [0.6, 0.62, 0.64], rate: 0, acc: 0 },
  ];
  let pNext = 0;
  function particles(dt) {
    for (const e of EM) { e.acc += e.rate * dt; let k = 0; while (e.acc >= 1 && k++ < 40) { e.acc -= 1; const i = pNext; pNext = (pNext + 1) % NPT;
      pp[i * 3] = e.x + (Math.sin(i * 7.31 + e.acc) * 0.5) * e.r * 2; pp[i * 3 + 1] = e.y; pp[i * 3 + 2] = e.z + (Math.cos(i * 3.17) * 0.5) * e.r * 2; pv[i] = 0.3; pty[i] = e.ty; pc[i * 3] = e.c[0]; pc[i * 3 + 1] = e.c[1]; pc[i * 3 + 2] = e.c[2]; } if (e.acc > 2) e.acc = 0; }
    for (let i = 0; i < NPT; i++) { if (pp[i * 3 + 1] < -40) continue; pv[i] += 9.8 * dt; pp[i * 3 + 1] -= pv[i] * dt; if (pp[i * 3 + 1] < pty[i]) pp[i * 3 + 1] = -50; }
    pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true;
  }
  function drawScada() {
    dirty = false; const b = B, R = b ? b.R : REC[pickOf(REC, P.rec, "c30")];
    bd.scr.set((g, W, H) => {
      g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H);
      txt(g, `SCADA · ${R.n} · ${nf(b ? b.V : num(P.vb, 0.5, 2.5, 1.5), 2)} м³`, 22, 30, { f: F(30, 800), c: "#e2e8f0" });
      const ph = !b ? "Бэлэн" : ["Жигнэлт", "Ачилт", "Холих", "Буулгалт", "Дууссан"][b.ph];
      txt(g, `${nB + (b && b.ph < 4 ? 1 : 0)}-р багц · ${ph}`, W - 22, 30, { f: F(26, 800), c: "#fbbf24", a: "right" });
      const cx = [22, 300, 470, 640, 810], hy = 82; ["Материал", "Зорилт, кг", "Жин, кг", "Алдаа, %", "Таслалт"].forEach((s, i) => txt(g, s, cx[i], hy, { f: F(22, 700), c: "#93c5fd" }));
      MK.forEach((k, i) => { const y = 124 + i * 44, m = b && b.m[k], f = FD[k];
        txt(g, f.n, cx[0], y, { f: F(24, 700), c: "#e2e8f0" });
        if (m) { const e = m.tgt > 0 ? (m.rd - m.tgt) / m.tgt * 100 : 0, done = m.st === 3, col = !done ? "#fbbf24" : Math.abs(e) <= f.tol ? "#7dffb2" : "#f87171", d = k === "a" ? 2 : 1;
          txt(g, nf(m.tgt, d), cx[1], y, { f: F(24, 700), c: "#e2e8f0" }); txt(g, nf(m.rd, d), cx[2], y, { f: F(24, 800), c: col }); txt(g, done ? sg(e, 2) : "…", cx[3], y, { f: F(24, 800), c: col }); txt(g, nf(m.pre, 1), cx[4], y, { f: F(24, 700), c: "#cbd5e1" });
          g.fillStyle = "#1f2937"; g.fillRect(900, y - 12, 100, 24); g.fillStyle = col; g.fillRect(900, y - 12, 100 * clamp(m.rd / Math.max(1e-6, m.tgt), 0, 1.06) / 1.06, 24); }
        else txt(g, "—", cx[1], y, { f: F(24, 700), c: "#64748b" }); });
      const y2 = 360; txt(g, `Чийг (элс/хайрга): ${P.probe ? "мэдрэгч" : "оруулсан"} ${b ? nf(b.uS, 1) : nf(num(P.ws, 0, 12, 4), 1)} / ${b ? nf(b.uG, 1) : nf(num(P.wg, 0, 5, 1), 1)} %` + (meas ? ` · хэмжсэн ${nf(meas.s, 1)} / ${nf(meas.g, 1)} %` : ""), 22, y2, { f: F(23, 700), c: "#cbd5e1" });
      if (b && b.res) { const r = b.res;
        txt(g, `w/c = ${nf(r.wc, 3)} (жор ${nf(r.wcd, 3)}) · ус ${sg(r.dW, 1)} л/м³`, 22, y2 + 44, { f: F(24, 800), c: Math.abs(r.wc - r.wcd) <= 0.02 ? "#7dffb2" : "#f87171" });
        txt(g, `Холигч: P = ${nf(b.pw, 1)} кВт · CV = ${nf(b.cv, 1)} % · t = ${nf(b.ph === 2 ? b.t : b.ph > 2 ? b.mixT : 0, 0)}/${nf(b.mixT, 0)} с`, 22, y2 + 88, { f: F(24, 700), c: b.cv <= 3 ? "#7dffb2" : "#e2e8f0" });
        const slE = clamp(100 / Math.pow((r.Ps - 11) / (b.V * 26), 1 / 0.55), 0, 300);
        txt(g, `Өтгөрөл (чадлаар): суулт ≈ ${nf(slE, 0)} мм · жор ${b.R.sl} мм`, 22, y2 + 132, { f: F(23, 700), c: Math.abs(slE - b.R.sl) <= 30 ? "#cbd5e1" : "#fbbf24" }); }
      const h = hist[hist.length - 1];
      if (h) txt(g, `Сүүлийн багц: ${nf(h.prod, 0)} м³/ц · f ≈ ${nf(h.f, 1)} МПа · ${h.okW ? "тунлалт OK" : "тунлалт хүлцлээс гарсан"}`, 22, y2 + 180, { f: F(23, 700), c: h.okW ? "#7dffb2" : "#f87171" });
      txt(g, `Автомиксер: ${nf(truckV, 2)} / 8 м³`, 22, H - 34, { f: F(23, 700), c: "#94a3b8" });
      g.fillStyle = "#1f2937"; g.fillRect(380, H - 46, 600, 24); g.fillStyle = "#f59e0b"; g.fillRect(380, H - 46, 600 * clamp(truckV / 8, 0, 1), 24);
    });
  }
  function setChart() {
    const cv = P.cv || "wt"; X.plotClear(); plotT = 0;
    if (cv === "wt") X.chartCfg({ x: "t, с (жигнэлт)", y: "Жин / зорилт, %", type: "line", xr: null, yr: [0, 110], fit: false, lines: [{ y: 97, n: "−3 %", c: "#dc2626" }, { y: 103, n: "+3 %", c: "#dc2626" }], series: [{ n: "Цемент", c: "#64748b" }, { n: "Ус", c: "#2563eb" }, { n: "Элс + хайрга", c: "#b45309" }] });
    else if (cv === "mix") X.chartCfg({ x: "t, с (ачилтаас)", y: "CV, % · P, кВт", type: "line", xr: null, yr: [0, 90], fit: false, lines: [{ y: 3, n: "CV ≤ 3 %", c: "#16a34a" }], series: [{ n: "CV(t), %", c: "#7c3aed" }, { n: "P(t), кВт", c: "#ea580c" }] });
    else if (cv === "err") { X.chartCfg({ x: "Материал", y: "|алдаа|, %", type: "line", series: [], xr: null, yr: null, lines: [] }); const h = hist[hist.length - 1];
      if (h) X.bars([["Цемент", +Math.abs(h.eC).toFixed(2), Math.abs(h.eC) > 3 ? "#dc2626" : "#16a34a"], ["Ус", +Math.abs(h.eW).toFixed(2), Math.abs(h.eW) > 3 ? "#dc2626" : "#16a34a"], ["Дүүргэгч", +Math.abs(h.eAgg).toFixed(2), Math.abs(h.eAgg) > 3 ? "#dc2626" : "#16a34a"], ["Нэмэлт", +Math.abs(h.eA).toFixed(2), Math.abs(h.eA) > 5 ? "#dc2626" : "#16a34a"]]); }
    else { X.chartCfg({ x: "Багцын №", y: "w/c", type: "both", xr: null, yr: null, fit: false, lines: hist.length ? [{ y: +hist[hist.length - 1].wcd.toFixed(3), n: "жор", c: "#16a34a" }] : [], series: [{ n: "w/c бодит", c: "#e11d48" }] }); X.plotSet(0, hist.map((h) => [h.n, +h.wc.toFixed(3)])); }
  }
  let ang = 0, drumA = 0, beltO = 0;
  const I = {
    title: "Бетон зуурмагийн үйлдвэр: чийгийн засвар, жигнэлтийн нарийвчлал (EN 206), урьдчилсан таслалт, холих жигдрэл, бүтээмж",
    goal: "Үйлдвэрийн батлагдсан жорыг <b>дүүргэгчийн бодит чийгээр засаж</b> тунлах; хоёр хурдтай жинлүүрийн <b>агаар дахь материал</b>ыг урьдчилсан таслалтаар нөхөж цемент, ус, дүүргэгчийг <b>EN 206-ийн ±3 % (нэмэлт ±5 %)</b> хүлцэлд оруулах; хос голт холигчийн <b>жигдрэлийн хугацаа</b>г CV(t)-ээр сонгох, <b>чадлын муруй</b>гаар өтгөрөл ба w/c хазайлтыг илрүүлэх, бүтээмж м³/ц-ийг үнэлэх.",
    kit: ["Дүүргэгчийн 2 тасалгаат бункер, пневмат хаалт (их/бага хурд)", "Дүүргэгчийн жинлүүр 3 т (ачааллын эс), налуу туузан конвейер", "Цементийн силос 60 т, шнек, цементийн жинлүүр 1 т", "Усны жинлүүр 500 кг, химийн нэмэлтийн тунлагч", "Хос голт албадан холигч 2.0 м³ (2 × 37 кВт, ваттметр)", "Микродолгионы чийг мэдрэгч (элс), хатаах сорилын жин", "Автомиксер 8 м³, SCADA"],
    theory: "<p><b>Чийгийн засвар:</b> жор нь хуурай гадаргуутай ханасан (SSD) дүүргэгчээр. Жинлэх нойтон масс m<sub>н</sub> = m<sub>SSD</sub>·(1 + w)/(1 + WA); дүүргэгчээр орох чөлөөт ус m<sub>SSD</sub>·(w − WA)/(1 + WA)-г жорын уснаас хасна (w — нийт чийг, WA — ус шингээлт). Чийгийг 1 %-иар дутуу оруулахад элс ≈ 8 кг/м³ дутаж, ≈ 8 л/м³ илүү ус орно.</p>" +
      "<p><b>Жигнэлт:</b> тэжээл их хурдаар зорилтын ~88–90 % хүртэл, дараа нь бага хурдаар; хаалт хаагдах үед <b>агаар дахь материал</b> m<sub>аг</sub> ≈ ṁ<sub>бага</sub>·t<sub>хаалт</sub> + баганa жинлүүрт нэмэгдэнэ. Урьдчилсан таслалт (preact) = хүлээгдэх m<sub>аг</sub>; таслах уншилт = зорилт − таслалт. Адаптив горимд: таслалт<sub>шинэ</sub> = таслалт + 0.7·(жин − зорилт). Тунлалтын хүлцэл (EN 206-ийн зарчим): цемент, ус, нийт дүүргэгч ±3 %, химийн нэмэлт ±5 %. Жижиг багцад харьцангуй алдаа өснө.</p>" +
      "<p><b>Холих жигдрэл:</b> CV(t) = CV₀·e<sup>−t/τ</sup> + CV<sub>∞</sub>; τ нь хуурай (бага суулттай) хольц, хэт дүүргэлтэд өснө. Шаардлага CV ≤ 3 % (сургалтын). <b>Чадал</b>: P ≈ P<sub>сул</sub> + V·k·(100/S)<sup>0.55</sup> — ус илүү ↔ суулт S их ↔ чадал бага, иймээс ваттметрээр өтгөрлийг багц бүрт хянадаг. Суулт ≈ 5 мм/(л/м³) (сургалтын). <b>Бат бэхийн таамаг:</b> f ≈ f<sub>зорилт</sub>·14<sup>−Δ(w/c)</sup> (Абрамсын хуулийн харьцаа — сургалтын).</p>" +
      "<p><b>Бүтээмж:</b> мөчлөг = ачилт + max(холих + буулгалт, жигнэлт) + хаалт ≈ 4 с; Q = V·3600/мөчлөг, м³/ц.</p>",
    safety: "Холигч, туузан конвейер, шнекийн засвар үйлчилгээг зөвхөн цахилгаан тасалж, түгжиж (LOTO) хийнэ; холигчийн таг нээлттэй үед ажиллахыг хориглоно. Цементийн тоос — амьсгалын хамгаалалт (FFP2), нүдний шил; цемент арьсанд шүлтлэг түлэгдэл үүсгэнэ. Автомиксер буулгах бүсэд хүн зогсохгүй; силосыг дээгүүр нь хэт дүүргэхээс сэргийлж түвшин мэдрэгч, даралтын хавхлага шалгана.",
    steps: ["Жор, багцын хэмжээг сонгож дүүргэгчийн чийгийг хэмжиж оруулна", "Эхний багцыг гаргаж жигнэлтийн алдааг EN 206-тай тулгана", "Урьдчилсан таслалтаар бүх материалыг хүлцэлд оруулна", "Холих хугацааг CV ≤ 3 %-аар сонгоно", "w/c, өтгөрөл, бүтээмжийг дүгнэнэ"],
    params: [
      { k: "rec", n: "Жор (батлагдсан)", opts: Object.entries(REC).map(([k, r]) => [k, r.n]), v: "c30" },
      { k: "vb", n: "Багцын эзэлхүүн", u: "м³", min: 0.5, max: 2.5, step: 0.25, v: 1.5 },
      { k: "ws", n: "Элсний чийг (оруулах)", u: "%", min: 0, max: 12, step: 0.1, v: 4.0 },
      { k: "wg", n: "Хайрганы чийг (оруулах)", u: "%", min: 0, max: 5, step: 0.1, v: 1.0 },
      { k: "probe", n: "Элсэнд чийг мэдрэгч", bool: true, v: false },
      { k: "ps", n: "Таслалт: элс", u: "кг", min: 0, max: 80, step: 1, v: 0 },
      { k: "pg", n: "Таслалт: хайрга", u: "кг", min: 0, max: 80, step: 1, v: 0 },
      { k: "pc", n: "Таслалт: цемент", u: "кг", min: 0, max: 40, step: 0.5, v: 0 },
      { k: "pw", n: "Таслалт: ус", u: "кг", min: 0, max: 12, step: 0.2, v: 0 },
      { k: "ad", n: "Адаптив таслалт", bool: true, v: false },
      { k: "tm", n: "Холих хугацаа", u: "с", min: 10, max: 120, step: 5, v: 30 },
      { k: "spd", n: "Симуляцийн хурд", u: "×", min: 1, max: 20, step: 1, v: 5 },
      { k: "cv", n: "График", opts: [["wt", "Жигнэлтийн явц"], ["mix", "Жигдрэл CV ба чадал"], ["err", "Багцын алдаа"], ["hist", "w/c — багцаар"]], v: "wt" },
    ],
    actions: [{ k: "meas", n: "Чийг хэмжих (хатаах)", icon: "check" }, { k: "go", n: "Багц гаргах", pri: true, icon: "play" }, { k: "fast", n: "Шууд тооцох", icon: "rec" }, { k: "chk", n: "Дүгнэх", icon: "check" }, { k: "new", n: "Шинэ ээлж", icon: "reset" }],
    chart: { x: "t, с (жигнэлт)", y: "Жин / зорилт, %", type: "line", series: [{ n: "Цемент" }, { n: "Ус" }, { n: "Элс + хайрга" }] },
    cols: ["№", "V, м³", "Цем., %", "Ус, %", "Дүүрг., %", "Нэмэлт, %", "w/c", "CV, %", "f, МПа", "м³/ц", "Дүгнэлт"],
    view: { pos: [0.3, 6.9, 16.2], target: [-0.2, 2.8, 0] },
    reset() { run = false; X.act("go", { n: "Багц гаргах", on: false }); newShift(); setChart(); X.result(null); drawScada(); },
    onParam(k) {
      if (k === "cv") { setChart(); return; }
      if (k === "spd") return;
      if (run && ["rec", "vb", "ws", "wg", "probe", "ps", "pg", "pc", "pw"].includes(k)) X.note("Шинэ утга дараагийн багцад үйлчилнэ");
      if (B && k === "tm") B.mixT = Math.max(B.ph === 2 ? B.t : 0, num(P.tm, 10, 120, 30));
      if (k === "ws" || k === "wg" || k === "probe") X.step(0);
      dirty = true;
    },
    onAction(k) {
      if (k === "meas") { const r = rng(seed ^ (nB * 7919 + 13)); meas = { s: Math.round((base.s + 0.15 * r.g()) * 10) / 10, g: Math.round((base.g + 0.1 * r.g()) * 10) / 10 }; dirty = true; X.step(0);
        X.note(`Хатаах сорил (110 °C): элс ${nf(meas.s, 1)} %, хайрга ${nf(meas.g, 1)} % — гулсуурт оруулна уу`); }
      else if (k === "go") { if (run) { X.note("Багц явагдаж байна"); return; } startBatch(); run = true; acc = 0; X.act("go", { n: "Явагдаж байна…", on: true }); }
      else if (k === "fast") { if (!run) startBatch(); run = false; let g2 = 0; while (B && B.ph < 4 && g2++ < 20000) stepB(0.02); dirty = true; }
      else if (k === "chk") verdict(true);
      else if (k === "new") { seed = newSeed(); X.clearRows(); I.reset(); X.note("Шинэ ээлж: овоолгын чийг өөрчлөгдсөн"); }
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05), b = B;
      if (run && b && b.ph < 4) { acc += st * num(P.spd, 1, 20, 5); let g2 = 0; while (acc >= 0.02 && g2++ < 600 && B.ph < 4) { stepB(0.02); acc -= 0.02; } if (!run) acc = 0; }
      const ph = b ? b.ph : 4, m = b && b.m, k = run ? num(P.spd, 1, 20, 5) : 1;
      // урсгал: харагдах эрчим (ширхэг/с)
      EM[0].rate = m && ph === 0 && m.s.st > 0 && m.s.st < 3 ? 60 : 0; EM[1].rate = m && ph === 0 && m.g.st > 0 && m.g.st < 3 ? 60 : 0;
      EM[2].rate = m && ph === 0 && m.c.st > 0 && m.c.st < 3 ? 45 : 0; EM[3].rate = m && ph === 0 && m.w.st > 0 && m.w.st < 3 ? 40 : 0;
      EM[4].rate = EM[5].rate = ph === 1 ? 70 : 0; EM[6].rate = ph === 1 && b.t > 2 && b.t < 12 ? 50 : 0; EM[7].rate = ph === 1 && b.t < 10 ? 40 : 0; EM[8].rate = ph === 3 ? 90 : 0;
      particles(st);
      // түвшин
      if (m) { const ag = (m.s.rd + m.g.rd) / Math.max(1, m.s.tgt + m.g.tgt), u = ph === 0 ? ag : ph === 1 ? 1 - b.fill : 0; ahF.scale.y = Math.max(0.001, u * 0.95);
        const cu = ph === 0 ? m.c.rd / Math.max(1, m.c.tgt) : ph === 1 ? 1 - clamp((b.t - 2) / 10, 0, 1) : 0; cfl.scale.y = Math.max(0.001, cu * 0.95);
        const wu = ph === 0 ? m.w.rd / Math.max(1, m.w.tgt) : ph === 1 ? 1 - clamp(b.t / 10, 0, 1) : 0; whF.scale.y = Math.max(0.001, wu * 0.62);
        const fl = ph === 1 ? b.fill : ph === 2 ? 1 : ph === 3 ? 1 - b.dis : 0; cfill.scale.y = Math.max(0.001, fl * 0.75 * clamp(b.V / VNOM, 0.3, 1.25));
        const cvn = clamp((b.cv - 1.2) / 30, 0, 1); cfM.color.copy(cB).lerp(cA, cvn);
        gates[0].position.x = -0.6 + (m.s.st === 1 ? 0.22 : 0); gates[1].position.x = 0.6 + (m.g.st === 1 ? 0.22 : 0); }
      else { ahF.scale.y = cfl.scale.y = whF.scale.y = cfill.scale.y = 0.001; }
      binsF[0].scale.y = 0.85; binsF[1].scale.y = 0.8;
      const mixOn = ph >= 1 && ph <= 3; ang += (mixOn ? 3.2 : 0) * st * Math.min(k, 3); shafts[0].rotation.x = ang; shafts[1].rotation.x = -ang;
      if (ph === 1) { beltO -= st * 0.9 * Math.min(k, 3); beltT.offset.x = beltO; }
      drumA += st * (ph === 3 ? 2.5 : 0.8); drum.rotation.x = drumA; sfan.rotation.y += (m && ph === 0 && m.c.st > 0 && m.c.st < 3 ? 14 : 0) * st;
      if (I._g(dt)) { if (dirty || (b && ph < 4)) drawScada();
        if (b && ph < 4) { plotT += 1; const cv = P.cv || "wt";
          if (cv === "wt" && ph === 0) { X.plot(0, +b.t.toFixed(2), +(m.c.rd / Math.max(1e-6, m.c.tgt) * 100).toFixed(2)); X.plot(1, +b.t.toFixed(2), +(m.w.rd / Math.max(1e-6, m.w.tgt) * 100).toFixed(2)); X.plot(2, +b.t.toFixed(2), +((m.s.rd + m.g.rd) / Math.max(1e-6, m.s.tgt + m.g.tgt) * 100).toFixed(2)); }
          if (cv === "mix" && ph >= 1) { const tt = ph === 1 ? b.t : ph === 2 ? BTC + b.t : BTC + b.mixT + b.t; X.plot(0, +tt.toFixed(1), +b.cv.toFixed(2)); X.plot(1, +tt.toFixed(1), +b.pw.toFixed(1)); } } }
    },
    _g: gate(8),
    read() {
      const b = B, h = hist[hist.length - 1]; const out = [["Багц", b ? `${nB + (b.ph < 4 ? 1 : 0)} · ${["жигнэлт", "ачилт", "холих", "буулгалт", "дууссан"][b.ph]}` : "—"]];
      if (b) { out.push(["Цемент жин/зорилт", `${nf(b.m.c.rd, 1)} / ${nf(b.m.c.tgt, 1)}`, "кг"], ["Ус жин/зорилт", `${nf(b.m.w.rd, 1)} / ${nf(b.m.w.tgt, 1)}`, "кг"], ["Дүүргэгч", `${nf(b.m.s.rd + b.m.g.rd, 0)} / ${nf(b.m.s.tgt + b.m.g.tgt, 0)}`, "кг"], ["Холигч P / CV", `${nf(b.pw, 1)} / ${nf(b.cv, 1)}`, "кВт / %"]);
        if (b.res) out.push(["w/c", `${nf(b.res.wc, 3)} (жор ${nf(b.res.wcd, 3)})`]); }
      if (h) out.push(["Бүтээмж", nf(h.prod, 0), "м³/ц"]);
      return out;
    },
    busy: () => run,
    snap: () => ({ seed, n: nB, tv: +truckV.toFixed(2), h: hist.slice(-20).map((h) => [h.n, h.V, +h.eC.toFixed(3), +h.eW.toFixed(3), +h.eAgg.toFixed(3), +h.eA.toFixed(3), +h.wc.toFixed(4), +h.wcd.toFixed(4), +h.cv.toFixed(2), +h.f.toFixed(2), h.fc, +h.prod.toFixed(1), +h.sl.toFixed(0), h.sld, +h.dS.toFixed(2), +h.dG.toFixed(2), h.okW ? 1 : 0]), ms: meas ? [meas.s, meas.g] : null }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = (s.seed >>> 0) || seed;
      if (sd !== seed) { run = false; X.act("go", { n: "Багц гаргах", on: false }); seed = sd; newShift(); }
      const hl = hist.length ? hist[hist.length - 1].n : -1;
      nB = Math.max(B && B.ph < 4 ? nB : 0, Math.round(num(s.n, 0, 1e5, 0))); truckV = num(s.tv, 0, 8, truckV); hist = [];
      if (Array.isArray(s.h)) for (const a of s.h.slice(-20)) { if (!Array.isArray(a) || a.length < 17) continue; const v = a.map((x) => +x || 0);
        hist.push({ n: Math.round(clamp(v[0], 0, 1e5)), V: clamp(v[1], 0.5, 2.5), eC: clamp(v[2], -100, 100), eW: clamp(v[3], -100, 100), eAgg: clamp(v[4], -100, 100), eA: clamp(v[5], -100, 100), wc: clamp(v[6], 0, 3), wcd: clamp(v[7], 0, 3), cv: clamp(v[8], 0, 100), f: clamp(v[9], 0, 200), fc: clamp(v[10], 0, 200), prod: clamp(v[11], 0, 1000), sl: clamp(v[12], 0, 300), sld: clamp(v[13], 0, 300), dS: clamp(v[14], -20, 20), dG: clamp(v[15], -20, 20), okW: !!v[16], eS: 0, eG: 0 }); }
      if (Array.isArray(s.ms) && s.ms.length === 2) { const a = num(s.ms[0], 0, 20, 0), g = num(s.ms[1], 0, 20, 0); if (!meas || meas.s !== a || meas.g !== g) meas = { s: a, g }; }
      if ((hist.length ? hist[hist.length - 1].n : -1) !== hl) { if (!run) setChart(); if (hist.length) verdict(false); } dirty = true;
    },
    dispose() { pg.dispose(); pm.dispose(); beltT.dispose(); beltM.dispose(); cfM.dispose(); },
  };
  return I;
};

/* ======================= split — прессийн шалгалт, хуваах суналт, 4 цэгийн гулзайлт, E модуль ======================= */
const SAGG = { q: { n: "Кварц хайрга", kE: 1.0 }, b: { n: "Базальт", kE: 1.2 }, l: { n: "Шохойн чулуу", kE: 0.9 }, s: { n: "Элсэн чулуу", kE: 0.7 } };
const STEST = { ver: "Прессийн шалгалт", sp: "Хуваах (цилиндр)", fl: "4 цэгийн гулзайлт", em: "E модуль" };
const SRNG = { r3: { n: "3000 кН", F: 3000 }, r03: { n: "300 кН", F: 300 } };
const VLEV = [0.1, 0.2, 0.4, 0.6, 0.8, 1.0], VCLS = [[0.5, "0.5"], [1, "1"], [2, "2"], [3, "3"]];
const SPK = 3.14159265 * 300 * 150 / 2 / 1000, FLK = 150 * 150 * 150 / 450 / 1000, CYA = Math.PI * 75 * 75 / 1000; // σ(МПа) → F(кН)
const EMR = { astm: { n: "ASTM C469 (0.4·f_c)", lo: 0.206, hi: 0.275 }, en: { n: "EN 12390-13 B (f_c/3)", lo: 0.4, hi: 0.8 } };
function concProps(fcm, kE) { const fck = fcm - 8, fctm = fck <= 50 ? 0.3 * Math.pow(Math.max(fck, 5), 2 / 3) : 2.12 * Math.log(1 + fcm / 10); return { fctm, fsp: fctm / 0.9, ffl: 1.45 * fctm, Ecm: 22 * Math.pow(fcm / 10, 0.3) * kE }; }

M.split = (X) => {
  const P = X.p, PX = -3.0, YL = 3.4;
  let seed = newSeed(), pe = {}, kc = { r3: 1, r03: 1 }, zc = { r3: 0, r03: 0 }, vres = { r3: null, r03: null }, res = { sp: [], fl: [], em: [] }, idx = { sp: 1, fl: 1, em: 1 };
  let job = null, spec = null, dirty = true, lastF = 0, emPts = [];
  const cfg = () => ({ tst: pickOf(STEST, P.tst, "ver"), rk: pickOf(SRNG, P.rng, "r03"), fc: num(P.fc, 20, 70, 38), agg: pickOf(SAGG, P.agg, "q"), rate: num(P.rate, 0.01, 1, 0.05), e: num(P.ecc, 0, 20, 0), strip: !!P.strip, em: pickOf(EMR, P.em, "astm") });
  function genPress() { const r = rng(seed ^ 0x51ed); pe = { r3: { g: (r() < 0.5 ? -1 : 1) * r.u(0.6, 2.2), nl: r.u(-0.6, 0.6), z: r.u(-0.25, 0.25) }, r03: { g: (r() < 0.5 ? -1 : 1) * r.u(0.4, 1.8), nl: r.u(-0.7, 0.7), z: r.u(-0.4, 0.4) } }; }
  const ind = (F, rk) => { const e = pe[rk], Fr = SRNG[rk].F, u = clamp(F / Fr, 0, 1.2); return kc[rk] * (F * (1 + e.g / 100 + e.nl / 100 * (4 * u * (1 - u) - 0.5)) + e.z / 100 * Fr) - zc[rk]; };
  const trueOf = (Fi, rk) => { let lo = 0, hi = SRNG[rk].F * 1.3; for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (ind(m, rk) < Fi) lo = m; else hi = m; } return (lo + hi) / 2; };
  const vOK = (rk) => vres[rk] && !vres[rk].stale && vres[rk].cls <= 1;
  function newSpec() {
    const c = cfg(), pr = concProps(c.fc, SAGG[c.agg].kE), t = c.tst, i = idx[t] || 1, r = rng(seed ^ ((t.charCodeAt(0) * 131 + i * 977 + c.fc * 13) >>> 0));
    spec = { t, i, fsp: pr.fsp * (1 + 0.07 * r.g()), ffl: pr.ffl * (1 + 0.07 * r.g()), E: pr.Ecm * (1 + 0.04 * r.g()), pr, xc: r(), out: r(), noise: r.g() };
    build(); dirty = true;
  }

  /* ---- 3D: 2 баганат пресс 1:1, эталон динамометр, тоноглол, консол, дээжийн тэрэг ---- */
  const steel = X.mat("#475569", { m: 0.7, r: 0.35 }), blue = X.mat("#1e40af", { m: 0.4, r: 0.45 }), chrome = X.mat("#cbd5e1", { m: 0.9, r: 0.2 }), concM = X.mat("#b8b2a7", { r: 0.92 }), darkM = X.mat("#1f2937", { m: 0.5, r: 0.4 });
  const base = X.rbox(7.2, 3.0, 2.2, 0.12, blue); X.add(base, PX, 0, 0);
  const ram = X.cyl(1.2, 1.2, 0.12, chrome, { seg: 40 }); X.add(ram, PX, 3.0, 0);
  const lowP = X.cyl(1.6, 1.6, 0.28, steel, { seg: 48 }); X.add(lowP, PX, 3.12, 0); X.tag(lowP, "Доод хавтан (поршень дээр)");
  [-3.2, 3.2].forEach((dx) => { const c = X.cyl(0.22, 0.22, 7.2, chrome, { seg: 20 }); X.add(c, PX + dx, 3.0, 0); });
  const xh = X.rbox(7.4, 1.0, 1.6, 0.1, blue); X.add(xh, PX, 9.4, 0); X.tag(xh, "Хөндлөвч (ачааллын хүрээ)");
  const upG = new T.Group(); X.add(upG, PX, 6, 0);
  const upP = X.cyl(1.6, 1.6, 0.3, steel, { seg: 48 }); upG.add(upP); const seat = X.sphere(0.55, chrome, { seg: 24 }); seat.position.y = 0.4; upG.add(seat);
  const spacer = X.cyl(0.8, 0.8, 1, steel, { seg: 32 }); X.add(spacer, PX, 6.7, 0);
  X.tag(upP, "Дээд хавтан бөмбөрцөг суудалтай (дээжийн налууг тэгшилнэ)");
  const pressLb = X.label("Пресс 3000 кН, хоёр хүрээтэй", [PX, 10.75, 0]);
  // консол
  const con = X.device({ w: 2.6, h: 1.8, d: 1.4, color: "#e5e7eb", screen: { w: 2.2, h: 1.05, px: 560, bg: "#06131f", fg: "#7dffb2" }, label: "Удирдлагын консол", knobs: [[-0.8, 0.35, "#16a34a"], [0.8, 0.35, "#dc2626"]] });
  X.add(con.g, 2.4, 0, 0.6, -0.25); X.tag(con.g.children[0], "Удирдлагын консол: хүч, ачааллын хурд, оргил утга");
  // эталон динамометрийн заагч
  const ref = X.device({ w: 1.5, h: 0.9, d: 1.0, color: "#fef3c7", screen: { w: 1.2, h: 0.45, px: 360, bg: "#0b1a10", fg: "#fde047" }, label: "Эталон 0.5 анги" });
  X.add(ref.g, 4.5, 0, 2.0, -0.35); X.tag(ref.g.children[0], "Эталон динамометрийн заагч (ISO 376 анги 0.5)");
  // дээжийн тэрэг
  const cart = X.box(2.4, 0.12, 1.6, darkM); X.add(cart, 6.2, 1.5, 0);
  [[-1.1, -0.7], [1.1, -0.7], [-1.1, 0.7], [1.1, 0.7]].forEach(([x, z]) => { const l = X.cyl(0.04, 0.04, 1.5, steel, { seg: 8 }); X.add(l, 6.2 + x, 0, z); });
  const spare = []; for (let i = 0; i < 3; i++) { const c = X.cyl(0.75, 0.75, 3.0, concM, { seg: 24 }); c.scale.set(0.5, 0.5, 0.5); X.add(c, 5.6 + i * 0.6, 1.62, -0.3); spare.push(c); }
  const spP = X.box(3, 0.75, 0.75, concM); X.add(spP, 6.2, 1.62, 0.5); X.tag(spP, "Дээж: цилиндр 150 × 300 мм, призм 150 × 150 × 600 мм (28 хоног, усанд хадгалсан)");
  // тоноглол — горим бүрд шинээр барина
  let fx = null, halves = [], ring = [], crackX = 0;
  // fx доторх бүх геометр (X.cyl/box/sphere/tube, cylA, шууд үүсгэсэн) нь зөвхөн энэ тоноглолынх тул бүгдийг чөлөөлнө; материалууд X.mat-ийн хуваалцсан кэш тул устгахгүй
  function disposeFx() { if (!fx) return; X.g.remove(fx); fx.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); fx = null; halves = []; ring = []; }
  function build() {
    disposeFx(); const c = cfg(); fx = new T.Group(); X.add(fx, PX, 0, 0); let top = YL + 2.0;
    if (c.tst === "ver") {
      const lc = X.cyl(0.7, 0.7, 1.9, X.mat("#f8fafc", { m: 0.8, r: 0.25 }), { seg: 36 }); lc.position.y = YL; fx.add(lc); const cap = X.sphere(0.35, chrome, { seg: 16 }); cap.position.y = YL + 1.9; fx.add(cap);
      X.tag(lc, "Эталон динамометр (хүч хэмжих эс, ISO 376 анги 0.5)"); top = YL + 2.2;
      fx.add(X.tube([[0.7, YL + 0.8, 0.3], [3.4, YL - 0.9, -0.5], [7.3, 1.0, -0.6], [7.4, 0.9, 1.7]], 0.03, "#111827"));
    } else if (c.tst === "sp") {
      const bp = X.box(1.0, 0.12, 3.4, steel); bp.position.y = YL; fx.add(bp);
      const s1 = X.box(0.15, 0.04, 3.2, X.mat("#a16207", { r: 0.9 })); s1.position.y = YL + 0.12; fx.add(s1); s1.visible = c.strip;
      const ec = c.e / 100, yc = YL + 0.16 + 0.75;
      [0, Math.PI].forEach((th, k) => { const g = new T.CylinderGeometry(0.75, 0.75, 3.0, 24, 1, false, th, Math.PI); g.rotateX(Math.PI / 2); const m = new T.Mesh(g, concM); m.position.set(-ec, yc, 0); fx.add(m); halves.push(m); });
      const s2 = X.box(0.15, 0.04, 3.2, X.mat("#a16207", { r: 0.9 })); s2.position.y = yc + 0.75; fx.add(s2); s2.visible = c.strip;
      const bar = X.box(0.3, 0.12, 3.4, steel); bar.position.y = yc + 0.79; fx.add(bar); top = yc + 0.91;
      X.tag(halves[0], `Цилиндр 150 × 300 мм хуваах тоноглолд (EN 12390-6), төвлөрөлт e = ${nf(c.e, 1)} мм`);
    } else if (c.tst === "fl") {
      const bb = X.box(5.6, 0.3, 1.6, steel); bb.position.y = YL; fx.add(bb);
      [-2.25, 2.25].forEach((x) => { const r = cylA(X, 0.15, 1.7, chrome, "z", 16); r.position.set(x, YL + 0.45, 0); fx.add(r); });
      const L = 6.0, xcut = spec ? lerp(-0.75, 0.75, spec.xc) + c.e / 100 * 0.5 : 0; crackX = xcut;
      const outT = spec && spec.out < 0.06 + 1.5 * c.e / 450; if (outT) crackX = (spec.xc < 0.5 ? -1 : 1) * (0.75 + 0.25 + 0.3 * spec.xc);
      const la = L / 2 + crackX, lb = L / 2 - crackX;
      [[-L / 2 + la / 2, la], [L / 2 - lb / 2, lb]].forEach(([x, w]) => { const m = new T.Mesh(new T.BoxGeometry(w, 1.5, 1.5), concM); m.position.set(x, YL + 0.6 + 0.75, 0); fx.add(m); halves.push(m); });
      [-0.75, 0.75].forEach((x) => { const r = cylA(X, 0.15, 1.7, chrome, "z", 16); r.position.set(x + c.e / 100, YL + 2.25, 0); fx.add(r); });
      const lb2 = X.box(2.2, 0.3, 1.6, steel); lb2.position.set(c.e / 100, YL + 2.4, 0); fx.add(lb2); top = YL + 2.7;
      X.tag(halves[0], `Призм 150 × 150 × 600 мм, алгас l = 450 мм, 2 ачааллын бул (l/3), хазайлт e = ${nf(c.e, 1)} мм`);
    } else {
      const ec = c.e / 100, cy = X.cyl(0.75, 0.75, 3.0, concM, { seg: 36 }); cy.position.set(ec, YL, 0); fx.add(cy); halves.push(cy);
      [0.75, 2.25].forEach((y) => { const t = new T.Mesh(new T.TorusGeometry(0.86, 0.035, 8, 40), chrome); t.rotation.x = Math.PI / 2; t.position.set(ec, YL + y, 0); fx.add(t); ring.push(t); });
      [-1, 1].forEach((s) => { const l = X.cyl(0.04, 0.04, 1.5, X.mat("#f59e0b", { m: 0.4 }), { seg: 8 }); l.position.set(ec + s * 0.9, YL + 0.75, 0.0); fx.add(l); });
      X.tag(cy, "Цилиндр 150 × 300 мм компрессометртэй: хэмжих бааз 150 мм, эсрэг талын 2 шилжилт мэдрэгч (LVDT)"); top = YL + 3.0;
    }
    upG.position.y = top; spacer.position.y = top + 0.55; spacer.scale.y = Math.max(0.05, 9.4 - top - 0.55);
  }
  function verRun(rk) { const lv = []; for (let l = 0; l < VLEV.length; l++) lv.push({ Fi: VLEV[l] * SRNG[rk].F, ref: [] }); return { k: "ver", rk, s: 0, l: 0, t: 0, ph: 0, lv, F: 0, Fr: 0 }; }
  function verFinish(j) {
    // нийт анги = түвшин бүрийн хамгийн муу анги (9 — ангилалд хамаарахгүй); нэг түвшин унавал нийт ангилалгүй
    const rk = j.rk; let worst = 0, cls = 0; const q = [], b = [];
    j.lv.forEach((L, i) => { const m = L.ref.reduce((a, v) => a + v, 0) / L.ref.length, qq = (L.Fi - m) / m * 100, bb = (Math.max(...L.ref) - Math.min(...L.ref)) / m * 100; q.push(qq); b.push(bb);
      const ci = VCLS.findIndex(([lim]) => Math.abs(qq) <= lim && bb <= lim); cls = Math.max(cls, ci < 0 ? 9 : ci); worst = Math.max(worst, Math.abs(qq));
      X.row([`Шалгалт ${SRNG[rk].n}`, `${nf(VLEV[i] * 100, 0)} %`, `${nf(L.Fi, 1)} / ${nf(m, 1)}`, `q = ${sg(qq, 2)} %`, `b = ${nf(bb, 2)} %`]); });
    const ccls = cls >= 9 ? 9 : +VCLS[cls][0]; vres[rk] = { cls: ccls, q, b, worst, stale: false };
    X.result(`<b>Прессийн шалгалт (${SRNG[rk].n}):</b> хамгийн их |q| = ${nf(worst, 2)} %, b<sub>max</sub> = ${nf(Math.max(...b), 2)} % → <b>${ccls >= 9 ? "ангилалд хамаарахгүй" : ccls + "-р анги"}</b> (10–100 % мужид).` + (ccls > 1 ? " Хүч хэмжих системийг тохируулах шаардлагатай («Тохируулга оруулах»), дараа нь дахин шалгана." : " EN 12390-4 зарчмаар бетоны сорилд хүчинтэй (1-р анги ба түүнээс сайн)."));
    X.step(0); if (ccls <= 1) X.step(1); setChart(); dirty = true;
  }
  function testRun() {
    const c = cfg(), t = c.tst; if (!spec || spec.t !== t) newSpec();
    const s = spec, rf = 1 + 0.06 * Math.log10(c.rate / 0.05);
    if (t === "sp") { const f = s.fsp * rf * (1 - 1.2 * c.e / 150) * (c.strip ? 1 : 0.93); return { k: "sp", t: 0, sig: 0, fail: f, Fk: SPK, done: false, br: 0 }; }
    if (t === "fl") { const l = 450, e = c.e, mf = (l - 2 * e) * (l / 3 + e) / (2 * l) / (l / 6); return { k: "fl", t: 0, sig: 0, fail: s.ffl * rf / mf, Fk: FLK, done: false, br: 0, mf }; }
    // EN 12390-13 B: σ_a = f_c/3, доод хүчдэл σ_b = 0.10·f_c (0.10–0.15·f_c); 0 → σ_a эхний ачаалалт, дараа нь σ_b ↔ σ_a мөчлөг. ASTM C469: 0 ↔ 0.4·f_c
    const sa = c.em === "en" ? c.fc / 3 : 0.4 * c.fc, sb = c.em === "en" ? 0.10 * c.fc : 0.0; emPts = [];
    return { k: "em", t: 0, sig: 0, sa, sb, cyc: 1, up: true, er: 0, E0: s.E * 1.12, a: 0.3, fc: c.fc, rec: [], ncyc: 3, done: false };
  }
  const emStrain = (j, sig, cyc) => { const seat = cyc === 1 ? 25e-6 * (1 - Math.exp(-sig / 1.0)) : 0; return j.er + seat + sig / (j.E0 * 1000) * (1 + j.a * sig / j.fc); };
  function emFinish(j) {
    const c = cfg(), k = 8 * c.e / 150, n = spec.noise * 1e-6;
    let E; const sa = j.sa, sb = j.sb;
    if (c.em === "en") { const L = j.rec[2]; E = (sa - sb) / Math.max(1e-9, L.ea - L.eb) / 1000; }
    else { const Es = []; for (const L of [j.rec[1], j.rec[2]]) { // S1 — 50 мкε дахь хүчдэл (ачаалах салбар)
        let lo = 0, hi = sa; for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (L.f(m) - L.f(0) < 50e-6) lo = m; else hi = m; } const S1 = (lo + hi) / 2; Es.push((sa - S1) / Math.max(1e-9, L.f(sa) - L.f(0) - 50e-6) / 1000); }
      E = (Es[0] + Es[1]) / 2; }
    E *= 1 + n * 20; const dif = k * 100, Fa = sa * CYA, rk = c.rk, rOK = vOK(rk) && Fa >= 0.1 * SRNG[rk].F && Fa <= SRNG[rk].F;
    const rateOK = c.rate >= EMR[c.em].lo && c.rate <= EMR[c.em].hi, eOK = dif <= 20, valid = rOK && rateOK && eOK;
    const notes = [!rOK ? "хүрээ" : "", !rateOK ? "хурд" : "", !eOK ? `ε₁/ε₂ ±${nf(dif, 0)} %` : ""].filter(Boolean).join(", ");
    res.em.push({ v: E, valid, i: spec.i }); if (res.em.length > 12) res.em.shift();
    const rng2 = `σ ${nf(sb, 1)}–${nf(sa, 1)} МПа`;
    X.row(["E модуль", `${spec.i} · ${c.em === "en" ? "EN B" : "ASTM"} · ${rng2}`, nf(ind(Fa, rk), 1), `E${c.em === "en" ? "_c,s" : ""} = ${nf(E, 1)} ГПа`, valid ? `хүчинтэй (EC2: ${nf(spec.pr.Ecm, 1)})` : "✗ " + notes]);
    X.note(`E${c.em === "en" ? "_c,s" : ""} = ${nf(E, 1)} ГПа (${rng2}; EC2 таамаг ${nf(spec.pr.Ecm, 1)} ГПа)${valid ? "" : " — нөхцөл зөрчсөн: " + notes}`, !valid); X.step(4);
  }
  function failDone(j) {
    const c = cfg(), rk = c.rk, Ft = j.fail * j.Fk, Fi = ind(Ft, rk) * (1 + 0.0012 * spec.noise), rOK = vOK(rk) && Ft >= 0.1 * SRNG[rk].F && Ft <= SRNG[rk].F, rateOK = c.rate >= 0.04 && c.rate <= 0.06, eOK = c.e <= 2;
    lastF = Fi;
    if (j.k === "sp") { const f = 2 * Fi * 1000 / (Math.PI * 300 * 150), valid = rOK && rateOK && eOK && c.strip;
      const notes = [!rOK ? (vOK(rk) ? "хүрээний 10 %-аас бага" : "хүрээ шалгаагүй/анги > 1") : "", !rateOK ? "хурд 0.04–0.06 биш" : "", !eOK ? "төвлөрөлт" : "", !c.strip ? "жийргэвчгүй" : ""].filter(Boolean).join(", ");
      res.sp.push({ v: f, valid, i: spec.i }); if (res.sp.length > 12) res.sp.shift();
      X.row(["Хуваах", String(spec.i), nf(Fi, 1), `f_ct = ${nf(f, 2)} МПа`, valid ? "хүчинтэй" : "✗ " + notes]); X.step(2);
      X.note(`P = ${nf(Fi, 1)} кН → f_ct = 2P/(πLd) = ${nf(f, 2)} МПа${valid ? "" : " (" + notes + ")"}`, !valid); }
    else { const f = Fi * 1000 * 450 / (150 * 150 * 150), mid = Math.abs(crackX) <= 0.75 + 0.225, valid = rOK && rateOK && eOK && mid;
      const notes = [!rOK ? (vOK(rk) ? "хүрээний 10 %-аас бага" : "хүрээ шалгаагүй/анги > 1") : "", !rateOK ? "хурд 0.04–0.06 биш" : "", !eOK ? "төвлөрөлт" : "", !mid ? "хагарал дунд гуравны гадна" : ""].filter(Boolean).join(", ");
      res.fl.push({ v: f, valid, i: spec.i }); if (res.fl.length > 12) res.fl.shift();
      X.row(["Гулзайлт", String(spec.i), nf(Fi, 2), `f_cf = ${nf(f, 2)} МПа`, (valid ? "хүчинтэй" : "✗ " + notes) + ` · хагарал ${sg(crackX * 100, 0)} мм`]); X.step(3);
      X.note(`F = ${nf(Fi, 2)} кН → f_cf = F·l/(b·d²) = ${nf(f, 2)} МПа, хагарал төвөөс ${sg(crackX * 100, 0)} мм`, !valid); }
  }
  // дээж бүрийг (дугаар i) нэг л удаа тооцно — сүүлийн хүчинтэй үр дүн
  const stat = (a) => { const by = new Map(); for (const x of a) if (x.valid) by.set(x.i, x.v); const v = [...by.values()]; if (!v.length) return null; const m = v.reduce((s, x) => s + x, 0) / v.length, sd = v.length > 1 ? Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - 1)) : 0; return { m, n: v.length, cv: m ? sd / m * 100 : 0 }; };
  function verdict() {
    const c = cfg(), pr = concProps(c.fc, SAGG[c.agg].kE), it = [];
    it.push([vOK("r03"), vres.r03 ? `300 кН хүрээ: ${vres.r03.cls >= 9 ? "ангилалгүй" : vres.r03.cls + "-р анги"}${vres.r03.stale ? " (тохируулсны дараа дахин шалгаагүй)" : ""}` : "300 кН хүрээг эталоноор шалгаагүй"]);
    const a = stat(res.sp), b = stat(res.fl), e = stat(res.em);
    it.push([a && a.n >= 3, a ? `Хуваах: ${a.n} хүчинтэй, f_ct,sp = ${nf(a.m, 2)} МПа (CV ${nf(a.cv, 1)} %)` : "Хуваах: хүчинтэй дээж алга (≥ 3)"]);
    it.push([b && b.n >= 3, b ? `Гулзайлт: ${b.n} хүчинтэй, f_cf = ${nf(b.m, 2)} МПа (CV ${nf(b.cv, 1)} %)` : "Гулзайлт: хүчинтэй дээж алга (≥ 3)"]);
    it.push([!!e, e ? `E = ${nf(e.m, 1)} ГПа (${e.n} дээж)` : "E модуль: хүчинтэй сорил алга"]);
    const ok5 = a && e && Math.abs(0.9 * a.m / pr.fctm - 1) <= 0.2 && Math.abs(e.m / pr.Ecm - 1) <= 0.2;
    it.push([!!ok5, `EC2 харьцаа: f_ctm ≈ 0.9·f_ct,sp = ${a ? nf(0.9 * a.m, 2) : "—"} (0.30·f_ck<sup>2/3</sup> = ${nf(pr.fctm, 2)}), E/E_cm = ${e ? nf(e.m / pr.Ecm, 2) : "—"} (±20 %)`]);
    const sc = it.filter((x) => x[0]).length;
    X.result(`<b>Үнэлгээ ${sc}/5</b> · f<sub>cm</sub> = ${c.fc} МПа, ${SAGG[c.agg].n}<br>` + it.map(([o, s]) => `${o ? "✅" : "❌"} ${s}`).join("<br>") + "<br><small>Ангиллын хязгаар (q, b) ба хурд, төвлөрлийн нөлөөний коэффициент — сургалтын утга.</small>");
    if (sc === 5) X.step(5);
  }
  function setChart() {
    const t = cfg().tst; X.plotClear();
    if (t === "ver") { X.chartCfg({ x: "F_i / F_хүрээ, %", y: "q, %", type: "both", xr: [0, 105], yr: [-4, 4], fit: false, lines: [{ y: 1, n: "1-р анги", c: "#16a34a" }, { y: -1, n: "", c: "#16a34a" }, { y: 2, n: "2-р анги", c: "#f59e0b" }, { y: -2, n: "", c: "#f59e0b" }], series: [{ n: "300 кН", c: "#2563eb" }, { n: "3000 кН", c: "#e11d48" }] });
      ["r03", "r3"].forEach((rk, si) => { if (vres[rk]) X.plotSet(si, vres[rk].q.map((q, i) => [VLEV[i] * 100, +q.toFixed(3)])); }); }
    else if (t === "em") X.chartCfg({ x: "ε, мкε (2 мэдрэгчийн дундаж)", y: "σ, МПа", type: "line", xr: null, yr: null, fit: false, lines: [], series: [{ n: "1-р мөчлөг", c: "#94a3b8" }, { n: "2-р мөчлөг", c: "#2563eb" }, { n: "3-р мөчлөг", c: "#e11d48" }] });
    else X.chartCfg({ x: "t, с", y: "F, кН", type: "line", xr: null, yr: null, fit: false, lines: [], series: [{ n: "Ачаалал", c: "#e11d48" }] });
  }
  function drawCon() {
    dirty = false; const c = cfg(), j = job;
    const F = j ? (j.k === "ver" ? j.F : j.k === "em" ? ind(j.sig * CYA, c.rk) : ind(j.sig * j.Fk, c.rk)) : lastF;
    const L = [`${STEST[c.tst]} · ${SRNG[c.rk].n}`, `F = ${nf(F, F < 100 ? 2 : 1)} кН`];
    if (j && j.k === "ver") L.push(`Цуврал ${j.s + 1}/3 · ${nf(VLEV[Math.min(j.l, 5)] * 100, 0)} %`);
    else if (j && j.k === "em") L.push(`σ = ${nf(j.sig, 2)} МПа · мөчлөг ${j.cyc}/3`);
    else L.push(`ṡ = ${nf(c.rate, 2)} МПа/с · e = ${nf(c.e, 1)} мм`);
    L.push(vOK(c.rk) ? "Хүрээ: шалгасан ✓" : "Хүрээ: шалгаагүй");
    con.scr.set(L);
    const Fr = j && j.k === "ver" ? j.Fr : 0; ref.scr.set([`${nf(Fr, Fr < 100 ? 2 : 1)} кН`]);
    setL(pressLb, `Пресс · ${SRNG[c.rk].n} хүрээ${vres[c.rk] && !vres[c.rk].stale ? " · анги " + (vres[c.rk].cls >= 9 ? "—" : vres[c.rk].cls) : ""}`);
  }
  const I = {
    title: "Бетоны суналт ба уян харимхай: прессийг эталоноор шалгах, хуваах сорил, 4 цэгийн гулзайлт, E модуль",
    goal: "Шахалтын прессийн хүч хэмжих системийг <b>эталон динамометрээр шалгаж</b> (q, b → анги), шаардлагатай бол тохируулах; бетоны цилиндрийг <b>хуваах аргаар</b> (f<sub>ct</sub> = 2P/(πLd)), призмийг <b>4 цэгийн гулзайлтаар</b> (f<sub>cf</sub> = F·l/(b·d²)) сорих, компрессометрээр <b>уян харимхайн модуль E</b>-г тодорхойлох; <b>ачааллын хурд, дээжийн төвлөрөлт, хүчний хүрээ</b>ний сонголт үр дүнд хэрхэн нөлөөлөхийг тогтоож EN 1992-1-1-ийн харьцаатай тулгах.",
    kit: ["Шахалтын пресс 3000 кН, хоёр хүрээ (3000 / 300 кН), бөмбөрцөг суудалтай дээд хавтан", "Эталон динамометр (ISO 376, анги 0.5) ба заагч", "Хуваах тоноглол (EN 12390-6), хатуу хавтан жийргэвч 4 × 15 мм", "4 цэгийн гулзайлтын тоноглол (алгас 450 мм, булууд Ø 30 мм)", "Компрессометр: хэмжих бааз 150 мм, 2 LVDT (±1 мкм)", "Цилиндр 150 × 300 мм, призм 150 × 150 × 600 мм"],
    theory: "<p><b>Прессийн шалгалт (ISO 7500-1 зарчим, EN 12390-4):</b> тогтмол заасан хүчний арга — пресс F<sub>i</sub>-г заах үед эталон F-г уншина, 3 цуврал. Харьцангуй алдаа q = (F<sub>i</sub> − F̄)/F̄·100, давтагдал b = (F<sub>max</sub> − F<sub>min</sub>)/F̄·100. Анги: 0.5 (q, b ≤ 0.5 %), 1 (≤ 1 %), 2 (≤ 2 %), 3 (≤ 3 %). Бетоны сорилд 1-р анги, хүрээний 10 %-аас дээш хэсэгт. Тохируулга: k<sub>шинэ</sub> = k/(1 + q̄/100).</p>" +
      "<p><b>Хуваах суналт (EN 12390-6):</b> f<sub>ct</sub> = 2P/(π·L·d); ачааллын хурд 0.04–0.06 МПа/с; хатуу хавтан жийргэвч, төвлөрөлт. EN 1992-1-1: f<sub>ctm</sub> ≈ 0.9·f<sub>ct,sp</sub> ≈ 0.30·f<sub>ck</sub><sup>2/3</sup>.</p>" +
      "<p><b>Гулзайлтын суналт (EN 12390-5, 2 ачааллын цэг):</b> f<sub>cf</sub> = F·l/(d₁·d₂²); дунд гуравны (тогтмол моментийн) мужид хугарах ёстой. Ачааллын булууд e-ээр хазайвал жинхэнэ M<sub>max</sub> = F(l − 2e)(l/3 + e)/(2l) нь томьёоны F·l/6-аас их → тооцсон f<sub>cf</sub> бага гарна.</p>" +
      "<p><b>Уян харимхайн модуль:</b> ASTM C469 — E = (S₂ − S₁)/(ε₂ − 50·10⁻⁶), S₂ = 0.4·f<sub>c</sub>, S₁ — 50 мкε дахь хүчдэл, 1-р ачаалалт (суултын) тооцогдохгүй, 2 мөчлөгийн дундаж; EN 12390-13 B — дээд хүчдэл σ<sub>a</sub> = f<sub>c</sub>/3, доод хүчдэл σ<sub>b</sub> = 0.10·f<sub>c</sub> (стандартаар 0.10–0.15·f<sub>c</sub>; σ<sub>p</sub> = 0.5 МПа нь зөвхөн урьдчилсан ачаалал), эхний ачаалалтын дараа σ<sub>b</sub> ↔ σ<sub>a</sub> мөчлөг, 3-р мөчлөгөөр тогтворжсон секант модуль E<sub>c,s</sub> = (σ<sub>a</sub> − σ<sub>b</sub>)/(ε<sub>a</sub> − ε<sub>b</sub>). Төвлөрөлтийн хазайлтад эсрэг талын мэдрэгчүүдийн зөрүү ≈ ±8e/d (≤ 20 % — сургалтын). EC2: E<sub>cm</sub> = 22·(f<sub>cm</sub>/10)<sup>0.3</sup> ГПа × дүүргэгчийн коэффициент (базальт 1.2, шохойн чулуу 0.9, элсэн чулуу 0.7).</p>" +
      "<p>Ачааллын хурдны нөлөө ≈ +6 % / хурдны 10 дахин өсөлт (сургалтын). Шахалтын бат бэхийн үндсэн сорил энд хийгдэхгүй — f<sub>cm</sub>-ийг хос дээжээр өгөгдсөнөөр авна.</p>",
    safety: "Прессийг хамгаалалтын хаалт хаалттай үед л ачаална; бетоны хугарлын үед хэлтэрхий үсэрнэ — нүдний шил, хамгаалалтын бээлий. Эталон динамометрийг хэт ачаалахгүй (хүрээний 100 %-аас хэтрүүлэхгүй), хавтангийн төвд байрлуулна. Призм, цилиндрийг (13–30 кг) хоёр хүн буюу өргөгчөөр зөөнө. Гидравлик шланг даралттай үед салгахгүй.",
    steps: ["300 кН хүрээг эталоноор шалгаж ангилна", "Шаардлагатай бол тохируулж 1-р ангид оруулна", "Хуваах сорилыг 3 дээжээр хийнэ", "Гулзайлтын сорилыг 3 призмээр хийнэ", "Компрессометрээр E модулийг тодорхойлно", "EC2 харьцаатай тулгаж дүгнэнэ"],
    params: [
      { k: "tst", n: "Сорил", opts: Object.entries(STEST), v: "ver" },
      { k: "rng", n: "Хүчний хүрээ", opts: Object.entries(SRNG).map(([k, r]) => [k, r.n]), v: "r03" },
      { k: "fc", n: "Бетоны f_cm (хос дээжээр)", u: "МПа", min: 20, max: 70, step: 1, v: 38 },
      { k: "agg", n: "Бүдүүн дүүргэгч", opts: Object.entries(SAGG).map(([k, a]) => [k, a.n]), v: "q" },
      { k: "rate", n: "Ачааллын хурд ṡ", u: "МПа/с", min: 0.01, max: 1, step: 0.01, v: 0.05 },
      { k: "ecc", n: "Төвлөрөлтийн алдаа e", u: "мм", min: 0, max: 20, step: 0.5, v: 0 },
      { k: "strip", n: "Жийргэвч тууз (хуваах)", bool: true, v: true },
      { k: "em", n: "E модулийн арга", opts: Object.entries(EMR).map(([k, r]) => [k, r.n]), v: "astm" },
      { k: "spd", n: "Симуляцийн хурд", u: "×", min: 1, max: 40, step: 1, v: 10 },
    ],
    actions: [{ k: "run", n: "Сорил эхлүүлэх", pri: true, icon: "play" }, { k: "next", n: "Шинэ дээж", icon: "reset" }, { k: "cal", n: "Тохируулга оруулах", icon: "check" }, { k: "chk", n: "Дүгнэх", icon: "check" }, { k: "new", n: "Шинэ цуврал", icon: "reset" }],
    chart: { x: "F_i / F_хүрээ, %", y: "q, %", type: "both", series: [{ n: "300 кН" }, { n: "3000 кН" }] },
    cols: ["Сорил", "Дээж / шат", "F, кН", "Үр дүн", "Тэмдэглэл"],
    view: { pos: [0.6, 7.4, 19.5], target: [-0.6, 4.6, 0] },
    reset() { job = null; genPress(); kc = { r3: 1, r03: 1 }; zc = { r3: 0, r03: 0 }; vres = { r3: null, r03: null }; res = { sp: [], fl: [], em: [] }; idx = { sp: 1, fl: 1, em: 1 }; lastF = 0; newSpec(); setChart(); X.result(null); drawCon(); },
    onParam(k) {
      if (k === "spd") return;
      if (job) { job = null; X.note("Сорил тасарсан — тохиргоо өөрчлөгдсөн"); }
      if (k === "tst") { const t = cfg().tst; newSpec(); setChart(); if (t === "em") X.note(`E модуль: хурд ${EMR[cfg().em].n.startsWith("ASTM") ? "0.21–0.28" : "0.4–0.8"} МПа/с`); else if (t !== "ver") X.note("Хуваах, гулзайлт: 0.04–0.06 МПа/с"); }
      else if (["ecc", "strip", "fc", "agg"].includes(k)) newSpec();
      dirty = true;
    },
    onAction(k) {
      const c = cfg();
      if (k === "run") { if (job) { X.note("Сорил явагдаж байна"); return; }
        if (c.tst === "ver") { job = verRun(c.rk); build(); X.plotClear(); }
        else { const t = c.tst, i0 = idx[t] || 1, tested = (i) => res[t].some((x) => x.i === i);
          // сорьсон дээж эвдэрсэн — дахин сорихгүй: дараагийн сорьоогүй дугаарыг автоматаар байрлуулна (ижил дээжээр CV = 0 болж ≥ 3 дээжийн шалгуурыг хуурахаас сэргийлнэ)
          if ((spec && spec.t === t && spec.used) || tested(i0)) { let n = i0; for (let k = 0; k < 9; k++) { n = n % 9 + 1; if (!tested(n)) break; } idx[t] = n; spec = null; X.note(`${i0}-р дээж сорьсон (эвдэрсэн) — ${n}-р дээжийг байрлууллаа`); }
          if (!spec || spec.t !== t) newSpec(); const j = testRun(); if (j.k === "em" && j.sa * CYA > SRNG[c.rk].F) { X.note(`σ_a (${c.em === "en" ? "f_c/3" : "0.4·f_c"})-д хүч ${nf(j.sa * CYA, 0)} кН — хүрээнээс их, 3000 кН хүрээг сонгоно уу`, true); return; } job = j; X.plotClear(); }
        X.act("run", { n: "Явагдаж байна…", on: true }); }
      else if (k === "next") { if (job) { X.note("Сорил дуусахыг хүлээнэ үү"); return; } if (c.tst === "ver") { X.note("Шалгалтад дээж шаардахгүй"); return; } idx[c.tst] = (idx[c.tst] || 1) + 1; if (idx[c.tst] > 9) idx[c.tst] = 1; newSpec(); X.note(`${idx[c.tst]}-р дээж байрлууллаа`); }
      else if (k === "cal") { const v = vres[c.rk]; if (!v) { X.note("Эхлээд энэ хүрээг эталоноор шалгана уу", true); return; } if (v.stale) { X.note("Тохируулга аль хэдийн оруулсан — дахин шалгана уу", true); return; }
        const Fr = SRNG[c.rk].F, xs = VLEV.map((u, i) => u * Fr / (1 + v.q[i] / 100)), ys = VLEV.map((u) => u * Fr), n = xs.length, ww = ys.map((y) => 1 / (y * y)), sw = ww.reduce((a, x) => a + x, 0), mx = xs.reduce((a, x, i) => a + ww[i] * x, 0) / sw, my = ys.reduce((a, y, i) => a + ww[i] * y, 0) / sw;
        let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += ww[i] * (xs[i] - mx) * (ys[i] - my); sxx += ww[i] * (xs[i] - mx) ** 2; } const sl = sxx > 0 ? sxy / sxx : 1, of = my - sl * mx, qm = (sl - 1) * 100;
        kc[c.rk] /= sl; zc[c.rk] = (zc[c.rk] + of) / sl; v.stale = true; X.note(`Тохируулга (шугаман, 2 параметр): өсгөлт ×${nf(1 / sl, 4)}, тэг ${sg(-of / sl, 2)} кН (налуугийн алдаа ${sg(qm, 2)} %) — дахин шалгана уу`); dirty = true; }
      else if (k === "chk") verdict();
      else if (k === "new") { seed = newSeed(); X.clearRows(); I.reset(); }
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05) * num(P.spd, 1, 40, 10), j = job;
      if (j && j.k === "ver") { j.t += st; const Fi = j.lv[Math.min(j.l, 5)].Fi;
        if (j.ph === 0) { j.F = Fi * clamp(j.t / 1.2, 0, 1); if (j.t >= 1.2) { j.ph = 1; j.t = 0; } }
        else if (j.ph === 1) { j.F = Fi; if (j.t >= 0.6) { const r = rng(seed ^ ((j.s * 31 + j.l * 7 + 1) * 2654435761 >>> 0) ^ (kc[j.rk] * 1e6 | 0)); const Ft = trueOf(Fi, j.rk); j.Fr = Ft * (1 + 0.0012 * r.g() + 0.0003 * j.s); j.lv[j.l].ref.push(j.Fr); X.plot(j.rk === "r03" ? 0 : 1, VLEV[j.l] * 100, +((Fi - j.Fr) / j.Fr * 100).toFixed(3)); j.l++; j.ph = 0; j.t = 0;
          if (j.l >= VLEV.length) { j.l = 0; j.s++; j.ph = 2; } } }
        else if (j.ph === 2) { j.F = Math.max(0, j.F * (1 - st * 2)); if (j.t >= 0.8) { j.ph = 0; j.t = 0; j.F = 0; if (j.s >= 3) { job = null; X.act("run", { n: "Сорил эхлүүлэх", on: false }); verFinish(j); } } }
        dirty = true; }
      else if (j && (j.k === "sp" || j.k === "fl")) {
        if (!j.done) { const r = num(P.rate, 0.01, 1, 0.05); j.t += st; j.sig = r * j.t; if (I._p(dt)) X.plot(0, +j.t.toFixed(1), +ind(j.sig * j.Fk, pickOf(SRNG, P.rng, "r03")).toFixed(2)); if (j.sig >= j.fail) { j.done = true; j.sig = j.fail; failDone(j); spec.used = true; } }
        else { j.br += clamp(dt, 0, 0.05); const u = ease(j.br / 0.6);
          if (j.k === "sp") { const ex = num(P.ecc, 0, 20, 0) / 100; if (halves[0]) halves[0].position.x = -ex + 0.06 * u; if (halves[1]) halves[1].position.x = -ex - 0.06 * u; }
          else if (halves.length === 2) { halves[0].rotation.z = 0.05 * u; halves[1].rotation.z = -0.05 * u; halves[0].position.y = halves[1].position.y = YL + 1.35 - 0.05 * u; }
          if (j.br > 0.7) { job = null; X.act("run", { n: "Сорил эхлүүлэх", on: false }); } }
        dirty = true; }
      else if (j && j.k === "em") {
        const r = num(P.rate, 0.01, 1, 0.05), hi = j.sa, lo = j.sb;
        if (!j.rec[j.cyc - 1]) { const cyc = j.cyc, er = j.er; j.rec[j.cyc - 1] = { f: (s) => (cyc === 1 ? 25e-6 * (1 - Math.exp(-s / 1.0)) : 0) + er + s / (j.E0 * 1000) * (1 + j.a * s / j.fc) }; }
        const L = j.rec[j.cyc - 1];
        if (j.up) { j.sig = Math.min(hi, j.sig + r * st); if (j.sig >= hi) { j.up = false; L.ea = L.f(hi); L.eb = L.f(lo); j.peak = L.ea; j.erN = j.er + (j.cyc === 1 ? 31e-6 : 1.5e-6); } }
        else { j.sig = Math.max(lo, j.sig - r * st); if (j.sig <= lo + 1e-9) { j.er = j.erN; j.cyc++; j.up = true; if (j.cyc > j.ncyc) { job = null; X.act("run", { n: "Сорил эхлүүлэх", on: false }); spec.used = true; emFinish(j); } } }
        if (job && I._p(dt)) { const e = j.up ? L.f(j.sig) : j.erN + (j.peak - j.erN) * Math.pow(Math.max(0, j.sig) / hi, 1.08); X.plot(Math.min(2, j.cyc - 1), +(e * 1e6).toFixed(1), +j.sig.toFixed(3)); }
        dirty = true; }
      if (I._g(dt) && dirty) drawCon();
    },
    _g: gate(8), _p: gate(6),
    read() {
      const c = cfg(), pr = concProps(c.fc, SAGG[c.agg].kE), j = job;
      return [["Сорил", STEST[c.tst]], ["Хүрээ / анги", `${SRNG[c.rk].n} / ${vres[c.rk] ? (vres[c.rk].stale ? "дахин шалга" : vres[c.rk].cls >= 9 ? "—" : vres[c.rk].cls) : "шалгаагүй"}`], ["Дээж", c.tst === "ver" ? "эталон" : `${idx[c.tst] || 1}-р`],
        ["σ (одоо)", j && j.k !== "ver" ? nf(j.sig, 3) : "—", "МПа"], ["f_ctm (EC2)", nf(pr.fctm, 2), "МПа"], ["E_cm (EC2)", nf(pr.Ecm, 1), "ГПа"], ["Сүүлийн оргил", nf(lastF, 2), "кН"]];
    },
    busy: () => !!job,
    snap: () => ({ seed, kc: [+kc.r3.toFixed(6), +kc.r03.toFixed(6)], zc: [+zc.r3.toFixed(4), +zc.r03.toFixed(4)], vr: ["r3", "r03"].map((rk) => (vres[rk] ? [vres[rk].cls, vres[rk].stale ? 1 : 0, ...vres[rk].q.map((q) => +q.toFixed(3)), ...vres[rk].b.map((b) => +b.toFixed(3))] : null)),
      res: ["sp", "fl", "em"].map((t) => res[t].slice(-12).map((x) => [+x.v.toFixed(3), x.valid ? 1 : 0, x.i])), idx: [idx.sp, idx.fl, idx.em] }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = (s.seed >>> 0) || seed, nRes = res.sp.length + res.fl.length + res.em.length, oi = idx[cfg().tst];
      let reb = false; if (sd !== seed) { if (job) { job = null; X.act("run", { n: "Сорил эхлүүлэх", on: false }); } seed = sd; genPress(); reb = true; }
      if (Array.isArray(s.kc)) { kc.r3 = num(s.kc[0], 0.8, 1.2, 1); kc.r03 = num(s.kc[1], 0.8, 1.2, 1); }
      if (Array.isArray(s.zc)) { zc.r3 = num(s.zc[0], -60, 60, 0); zc.r03 = num(s.zc[1], -6, 6, 0); }
      vres = { r3: null, r03: null };
      if (Array.isArray(s.vr)) ["r3", "r03"].forEach((rk, i) => { const a = s.vr[i]; if (!Array.isArray(a) || a.length < 14) return; const v = a.map((x) => +x || 0); vres[rk] = { cls: clamp(v[0], 0, 9), stale: !!v[1], q: v.slice(2, 8).map((x) => clamp(x, -50, 50)), b: v.slice(8, 14).map((x) => clamp(x, 0, 50)) }; vres[rk].worst = Math.max(...vres[rk].q.map(Math.abs)); });
      res = { sp: [], fl: [], em: [] };
      if (Array.isArray(s.res)) ["sp", "fl", "em"].forEach((t, i) => { const a = s.res[i]; if (!Array.isArray(a)) return; for (const x of a.slice(-12)) if (Array.isArray(x) && x.length >= 3) res[t].push({ v: num(x[0], 0, 200, 0), valid: !!x[1], i: Math.round(num(x[2], 1, 9, 1)) }); });
      if (Array.isArray(s.idx)) { idx.sp = Math.round(num(s.idx[0], 1, 9, 1)); idx.fl = Math.round(num(s.idx[1], 1, 9, 1)); idx.em = Math.round(num(s.idx[2], 1, 9, 1)); }
      if (!job && (reb || idx[cfg().tst] !== oi || !spec)) newSpec();
      if (!job && (reb || res.sp.length + res.fl.length + res.em.length !== nRes)) setChart(); dirty = true;
    },
    dispose() { disposeFx(); },
  };
  return I;
};

/* ======================= aggr — дүүргэгчийн нягт, ус шингээлт, эзэлхүүн нягт, хоосон зай, элсний эквивалент ======================= */
// жинхэнэ шинж (сургалтын): ra — ρ_a Mg/m³, wa — WA₂₄ %, lb — асгасан эзэлхүүн нягт (хуурай), fines — < 0.063 мм %, se — SE, B — 5 %-ийн чийгт хавдалт, kc — нягтруулалт
const AMAT = {
  bas: { n: "Базальт хайрга 4/16", co: 1, ra: 2.95, wa: 0.8, lb: 1.58, fines: 0.8, se: 0, B: 1.02, kc: 1.10, D: 16, col: "#57534e" },
  lim: { n: "Шохойн чул. хайрга 4/16", co: 1, ra: 2.72, wa: 1.6, lb: 1.46, fines: 1.2, se: 0, B: 1.02, kc: 1.10, D: 16, col: "#d6d3c4" },
  riv: { n: "Голын элс 0/4", co: 0, ra: 2.66, wa: 1.1, lb: 1.56, fines: 2.5, se: 86, B: 1.25, kc: 1.12, D: 4, col: "#c8a165" },
  cru: { n: "Бутласан элс 0/4", co: 0, ra: 2.71, wa: 2.2, lb: 1.62, fines: 11, se: 63, B: 1.30, kc: 1.12, D: 4, col: "#a8a29e" },
};
const ATEST = { dens: "Нягт, ус шингээлт", bulk: "Эзэлхүүн нягт, хоосон зай", se: "Элсний эквивалент" };
const ACONT = { v1: { n: "1 л (D ≤ 4)", V: 1, r: 0.54, h: 1.09, m: 820, D: 4 }, v5: { n: "5 л (D ≤ 16)", V: 5, r: 0.925, h: 1.86, m: 2450, D: 16 }, v10: { n: "10 л (D ≤ 31.5)", V: 10, r: 1.17, h: 2.33, m: 4100, D: 31.5 } };
const RHOW = 0.9978; // ус 22 °C
const STG = {
  dco: ["Угааж, усанд дүрэх (норгох)", "Сагсыг усанд жинлэх (M₂)", "Хоосон сагсыг усанд жинлэх (M₃)", "Арчиж агаарт жинлэх (M₁)", "Хатааж жинлэх (M₄)", "Тооцоолох"],
  dfi: ["Усанд дүрэх (норгох)", "SSD-г конусаар тогтоох", "Пикнометрт жинлэх (M₂)", "Пикнометр + ус (M₃)", "Хатааж жинлэх (M₄)", "Тооцоолох"],
  bulk: ["Савыг усаар тохируулах (V)", "Сав дүүргэж тэгшлэх", "Жинлэх (m₂)", "Тооцоолох"],
  se: ["Уусмал + 120 г дээж, 10 мин", "Сэгсрэх", "Угааж 380 мм хүртэл", "Тогтоох", "h₁, h₂ унших", "Угаах (0.063 мм)", "Тооцоолох"],
};

M.aggr = (X) => {
  const P = X.p; let seed = newSeed(), mats = {}, S = null, an = null, done = {}, dirty = true, vis = { bY: 1, mY: 0, sl: 0, fill: 0, pw: 0, ps: 0 }, tgt = { bY: 1, mY: 0, sl: 0, fill: 0, pw: 0, ps: 0 };
  const cfg = () => ({ m: pickOf(AMAT, P.mat, "bas"), t: pickOf(ATEST, P.tst, "dens"), ts: num(P.ts, 1, 48, 24), to: num(P.to, 1, 24, 16), ct: pickOf(ACONT, P.ct, "v5"), comp: !!P.comp, moist: !!P.moist, shk: num(P.shk, 30, 150, 90), tset: num(P.tset, 2, 40, 20) });
  function genMats() { const r = rng(seed); mats = {}; for (const k of Object.keys(AMAT)) { const a = AMAT[k]; mats[k] = { ra: a.ra + 0.01 * r.g(), wa: a.wa * (1 + 0.08 * r.g()), lb: a.lb * (1 + 0.008 * r.g()), fines: Math.max(0.2, a.fines + 0.4 * r.g()), se: a.se ? a.se + 3 * r.g() : 0 }; } }
  const rrd = (k) => { const m = mats[k]; return RHOW / (m.wa / 100 + RHOW / m.ra); };
  function newSample() {
    const c = cfg(), a = AMAT[c.m], r = rng(seed ^ ((c.m.charCodeAt(0) * 7 + c.t.charCodeAt(0) * 131 + (done[c.m]?.[c.t] ? 977 : 0)) >>> 0));
    S = { k: c.m, t: c.t, co: a.co, st: 0, r, Md: a.co ? 2000 + 120 * r.g() : 500 + 15 * r.g(), M: {}, w: 0, dryN: 0, hist: [], cone: null, reps: [], V: 0, se: null, f: null, ssdW: null };
    vis.bY = tgt.bY = 1; tgt.mY = 0; tgt.sl = 0; tgt.fill = 0; tgt.pw = 0; tgt.ps = 0; if (an) an = null; dirty = true; stones(); setChart(); actNames();
  }
  const stg = () => (S.t === "dens" ? (S.co ? STG.dco : STG.dfi) : STG[S.t]);
  function actNames() { if (!S) return; const L = stg(), nm = S.st < L.length ? L[S.st] : "Дууссан — шинэ дээж";
    X.act("next", { n: nm, disabled: S.st >= L.length });
    const fineSSD = S.t === "dens" && !S.co && S.st === 1; X.act("dry", { disabled: !fineSSD }); X.act("cone", { disabled: !fineSSD }); X.act("ssd", { disabled: !fineSSD }); }
  const anim = (k, dur) => { an = { k, t: 0, dur }; };
  // ---- алхам бүрийн тооцоо ----
  function doNext() {
    const c = cfg(), m = mats[S.k], a = AMAT[S.k], r = S.r, L = stg(); if (S.st >= L.length) return;
    if (S.t === "se" && a.co) { X.note("Элсний эквивалент — зөвхөн элсэнд (0/2 хэсэг)", true); return; }
    const name = L[S.st];
    if (S.t === "dens" && S.co) {
      if (S.st === 0) { S.ts = c.ts; S.mabs = m.wa / 100 * S.Md * (1 - Math.exp(-c.ts / 5)); S.M3 = 512.6 + 2.5 * r.g(); tgt.bY = 0; anim("soak", 1.2); }
      else if (S.st === 1) { S.M.M2 = S.M3 + S.Md + S.mabs - RHOW * S.Md / m.ra - m.wa / 100 * S.Md; tgt.bY = 0; }
      else if (S.st === 2) { S.M.M3 = S.M3; tgt.bY = 0; }
      else if (S.st === 3) { S.M.M1 = S.Md + S.mabs + S.Md * (0.0012 + 0.0006 * Math.abs(r.g())); tgt.bY = 1; anim("wipe", 0.8); }
      else if (S.st === 4) { S.to = c.to; S.M.M4 = S.Md + (S.M.M1 - S.Md) * Math.exp(-c.to / 2.2); anim("oven", 1.4); }
      else calcDens();
    } else if (S.t === "dens") {
      if (S.st === 0) { S.ts = c.ts; const f = 1 - Math.exp(-c.ts / 3); S.wabs = m.wa * f; S.w = S.wabs + 4 + 2 * r(); tgt.ps = 0; anim("soak", 1.2); S.hist = [[0, +S.w.toFixed(2)]]; }
      else if (S.st === 1) { if (S.ssdW == null) { X.note("Эхлээд конусын сорилоор SSD төлвийг тогтооно уу («SSD гэж тогтоох»)", true); return; } }
      else if (S.st === 2) { const pb = 1648.3 + 1.8 * r.g(); S.M.M2 = pb + 0.12 * r.g() + S.Md * (1 - RHOW / m.ra); S.M3p = pb + 0.12 * r.g(); tgt.pw = 1; tgt.ps = 1; anim("pyc", 1.0); }
      else if (S.st === 3) { S.M.M3 = S.M3p; tgt.ps = 0; }
      else if (S.st === 4) { S.to = c.to; S.M.M4 = S.Md + (S.M.M1 - S.Md) * Math.exp(-c.to / 1.5); tgt.pw = 0; anim("oven", 1.4); }
      else calcDens();
    } else if (S.t === "bulk") {
      const ct = ACONT[c.ct];
      if (S.st === 0) { S.ct = c.ct; S.V = ct.V * (1 + 0.002 * r.g()); S.m1 = ct.m + 3 * r.g(); tgt.fill = 0; }
      else if (S.st === 1) { if (c.ct !== S.ct) { X.note("Сав солигдсон — эхнээс нь тохируулна", true); S.st = 0; actNames(); return; }
        S.comp = c.comp; S.moist = c.moist; S.wall = ct.D < a.D; tgt.fill = 1; anim("fill", 1.2); }
      else if (S.st === 2) { const rb = m.lb * (S.comp ? a.kc : 1) * (S.wall ? 0.95 : 1) * (S.moist ? 1.05 / a.B : 1), m2 = S.m1 + rb * S.V * 1000 * (1 + 0.004 * r.g());
        S.reps.push((m2 - S.m1) / S.V / 1000); S.M["m₂"] = m2; X.row([a.n, "Эзэлхүүн нягт", `m₂ = ${nf(m2, 0)} г, V = ${nf(S.V, 3)} л`, `ρ_b = ${nf(S.reps[S.reps.length - 1], 3)} Mg/m³`, `${S.comp ? "нягтруулсан" : "сул"}${S.moist ? ", чийгтэй" : ""}${S.wall ? ", сав жижиг" : ""}`]);
        tgt.fill = 0; if (S.reps.length < 3) { S.st = 1; actNames(); dirty = true; setChart(); return; } }
      else calcBulk();
    } else {
      if (S.st === 0) { S.se = { h2: [100 + 5 * r.g(), 100 + 5 * r.g()], n: [r.g(), r.g()] }; tgt.fill = 0.25; anim("seprep", 1.0); }
      else if (S.st === 1) { S.se.shk = c.shk; anim("shake", 1.2); }
      else if (S.st === 2) { tgt.fill = 1; anim("irr", 1.0); }
      else if (S.st === 3) { S.se.tset = c.tset; anim("settle", 1.4); }
      else if (S.st === 4) { const sh = (90 - S.se.shk) * 0.12; S.se.v = S.se.h2.map((h2, i) => { const se = clamp(m.se + sh + 1.2 * S.se.n[i], 20, 99), h1f = h2 * 100 / se, h1 = h2 + (h1f - h2) * (1 + 0.8 * Math.exp(-S.se.tset / 5)); const H1 = Math.round(h1), H2 = Math.round(h2); return { h1: H1, h2: H2, se: 100 * H2 / H1 }; });
        S.se.v.forEach((v, i) => X.row([a.n, `SE · цилиндр ${i + 1}`, `h₁ = ${v.h1} мм, h₂ = ${v.h2} мм`, `SE = ${nf(v.se, 1)}`, `${S.se.shk} удаа, ${S.se.tset} мин`])); }
      else if (S.st === 5) { S.f = m.fines + 0.2 * r.g(); X.row([a.n, "Угаалт 0.063 мм", `M₁ = ${nf(S.Md, 1)} г`, `f = ${nf(S.f, 1)} %`, "EN 933-1"]); }
      else calcSE();
    }
    if (S.t === "dens" && S.M && name.includes("(M")) { const key = Object.keys(S.M).pop(); X.row([a.n, name, `${key} = ${nf(S.M[key], 1)} г`, "", S.st === 4 ? `хатаалт ${S.to} ц` : S.st === 0 ? `норгосон ${S.ts} ц` : ""]); }
    S.st++; X.step(0); actNames(); dirty = true; setChart();
  }
  function calcDens() {
    const a = AMAT[S.k], m = mats[S.k], M1 = S.M.M1, M2 = S.M.M2, M3 = S.M.M3, M4 = S.M.M4, d = M2 - M3;
    const ra = RHOW * M4 / (M4 - d), rd = RHOW * M4 / (M1 - d), rs = RHOW * M1 / (M1 - d), WA = 100 * (M1 - M4) / M4, rdT = rrd(S.k);
    const tR = S.co ? 0.02 : 0.03, tW = S.co ? 0.3 : 0.45, ok = Math.abs(rd - rdT) <= tR && Math.abs(WA - m.wa) <= tW, why = [];
    if (S.ts < 22) why.push(`норгосон ${S.ts} ц < 24 ц`); if (S.to < 10) why.push(`хатаалт ${S.to} ц — тогтмол масст хүрээгүй`); if (!S.co && S.ssdW != null && Math.abs(S.ssdW - S.wabs) > 0.4) why.push(S.ssdW > S.wabs ? "SSD-г нойтон байхад тогтоосон" : "хэт хатаасан"); if (!ok && !why.length) why.push(`лавлахаас зөрүү их (ρ_rd ±${tR}, WA ±${tW} %)`);
    (done[S.k] ||= {}).dens = { ra, rd, rs, WA, ok };
    X.row([a.n, S.co ? "EN 1097-6 (сагс)" : "EN 1097-6 (пикнометр)", `ρ_a ${nf(ra, 3)} · ρ_rd ${nf(rd, 3)} · ρ_ssd ${nf(rs, 3)}`, `WA₂₄ = ${nf(WA, 2)} %`, ok ? "✓" : "✗ " + why.join(", ")]);
    const dW = 780 * (m.wa - WA) / 100;
    X.result(`<b>${a.n}:</b> ρ<sub>a</sub> = ${nf(ra, 3)}, ρ<sub>rd</sub> = ${nf(rd, 3)}, ρ<sub>ssd</sub> = ${nf(rs, 3)} Mg/m³, WA₂₄ = ${nf(WA, 2)} %.` + (why.length ? `<br>⚠️ ${why.join("; ")}.` : "") +
      `<br>Жорын нөлөө: 1 м³-д 780 кг SSD дүүргэгчид WA-ийн алдаа ${sg(m.wa - WA, 2)} % → чөлөөт ус ≈ ${sg(dW, 1)} л/м³ ${Math.abs(dW) > 3 ? "(w/c-д мэдэгдэхүйц)" : "(бага)"}.`);
    X.step(1); if (ok) X.step(2);
  }
  function calcBulk() {
    const a = AMAT[S.k], n = S.reps.length, mb = S.reps.reduce((s, x) => s + x, 0) / n, spread = (Math.max(...S.reps) - Math.min(...S.reps)) / mb * 100;
    const dd = done[S.k]?.dens, rp = dd ? dd.rd : rrd(S.k), v = (rp - mb) / rp * 100, ok = !S.wall && !S.moist && spread <= 1.5;
    (done[S.k] ||= {}).bulk = { mb, v, ok, comp: S.comp, meas: !!dd };
    X.row([a.n, `EN 1097-3 (${S.comp ? "нягтруулсан" : "сул"})`, `ρ_b = ${nf(mb, 3)} Mg/m³ (${n} удаа, ${nf(spread, 1)} %)`, `хоосон зай ${nf(v, 1)} %`, ok ? (dd ? "✓ ρ_rd хэмжсэн" : "✓ ρ_rd лавлах") : "✗ " + [S.wall ? "сав жижиг" : "", S.moist ? "чийгтэй дээж" : "", spread > 1.5 ? "тархалт их" : ""].filter(Boolean).join(", ")]);
    X.result(`<b>${a.n}:</b> ${S.comp ? "нягтруулсан" : "сул"} эзэлхүүн нягт ρ<sub>b</sub> = ${nf(mb, 3)} Mg/m³, хоосон зай v = (ρ<sub>rd</sub> − ρ<sub>b</sub>)/ρ<sub>rd</sub>·100 = ${nf(v, 1)} % (ρ<sub>rd</sub> = ${nf(rp, 3)}${dd ? ", хэмжсэн" : ", лавлах — эхлээд нягтыг хэмжинэ"}).` +
      (S.moist ? `<br>Чийгтэй (5 %) элс <b>хавдана</b>: хуурайгаас ≈ ${nf((a.B - 1) * 100, 0)} % их эзэлхүүн эзэлнэ — эзэлхүүнээр тунлахад элс дутна.` : "") + (S.wall ? "<br>Сав D-д тохирохгүй (EN 1097-3 Хүснэгт 1) — хананы нөлөөгөөр нягт бага гарна." : ""));
    X.step(3);
  }
  function calcSE() {
    const a = AMAT[S.k], v = S.se.v, mean = (v[0].se + v[1].se) / 2, diff = Math.abs(v[0].se - v[1].se), std = S.se.shk === 90 && S.se.tset >= 20, ok = diff <= 4 && std;
    (done[S.k] ||= {}).se = { se: mean, f: S.f, ok };
    X.row([a.n, "EN 933-8", `SE₁ ${nf(v[0].se, 1)} · SE₂ ${nf(v[1].se, 1)}`, `SE = ${Math.round(mean)}`, ok ? `✓ f = ${nf(S.f, 1)} %` : `✗ ${diff > 4 ? "зөрүү > 4 — давтах" : ""}${!std ? " нөхцөл стандарт бус" : ""}`]);
    X.result(`<b>${a.n}:</b> SE = 100·h₂/h₁ = <b>${Math.round(mean)}</b> (зөрүү ${nf(diff, 1)}), тоосорхог хэсэг f = ${nf(S.f, 1)} %. ${mean >= 75 ? "Цэвэр элс — бетонд тохиромжтой." : mean >= 60 ? "Шаварлаг хэсэг мэдэгдэхүйц — метилен цэнхэр (MB) сорилоор нэмж шалгана, усны хэрэгцээ өснө." : "Шавар их — угаах шаардлагатай."}` +
      (S.se.shk !== 90 ? `<br>⚠️ Сэгсрэлт ${S.se.shk} удаа (стандарт 90 ± 30 с-д) — шавар бүрэн салаагүй/хэт.` : "") + (S.se.tset < 20 ? `<br>⚠️ ${S.se.tset} мин тогтоосон (стандарт 20 мин) — флоккулят суугаагүй тул h₁ их, SE бага гарна.` : ""));
    X.step(4);
  }
  function verdict() {
    const all = Object.entries(done), it = [];
    const dc = all.find(([k, d]) => AMAT[k].co && d.dens), df = all.find(([k, d]) => !AMAT[k].co && d.dens), bl = all.find(([, d]) => d.bulk), se = all.find(([, d]) => d.se);
    it.push([!!(dc && dc[1].dens.ok), dc ? `Хайрга (сагс): ρ_rd ${nf(dc[1].dens.rd, 3)}, WA ${nf(dc[1].dens.WA, 2)} % ${dc[1].dens.ok ? "— лавлах утгатай нийцсэн (±0.02 / ±0.3 %)" : "— зөрүү их (норгох/хатаах хугацаа)"}` : "Хайрганы нягтыг хэмжээгүй"]);
    it.push([!!(df && df[1].dens.ok), df ? `Элс (пикнометр, SSD): ρ_rd ${nf(df[1].dens.rd, 3)}, WA ${nf(df[1].dens.WA, 2)} % ${df[1].dens.ok ? "— зөв" : "— зөрүү их (±0.03 / ±0.45 %)"}` : "Элсний нягтыг хэмжээгүй"]);
    it.push([!!(bl && bl[1].bulk.ok), bl ? `Эзэлхүүн нягт ${nf(bl[1].bulk.mb, 3)} Mg/m³ ${bl[1].bulk.ok ? "— зөв нөхцөлд" : "— сав/чийг/тархалтын алдаатай"}` : "Эзэлхүүн нягтыг хэмжээгүй"]);
    it.push([!!(bl && bl[1].bulk.ok && bl[1].bulk.meas), bl ? `Хоосон зай ${nf(bl[1].bulk.v, 1)} % ${bl[1].bulk.meas ? "— хэмжсэн ρ_rd-ээр" : "— лавлах ρ_rd-ээр (эхлээд нягтыг хэмж)"}` : "Хоосон зай тооцоогүй"]);
    it.push([!!(se && se[1].se.ok), se ? `SE = ${Math.round(se[1].se.se)} ${se[1].se.ok ? "(зөрүү ≤ 4, стандарт нөхцөл)" : "(давтах шаардлагатай)"}` : "Элсний эквивалентыг хийгээгүй"]);
    const sc = it.filter((x) => x[0]).length;
    X.result(`<b>Үнэлгээ ${sc}/5</b><br>` + it.map(([o, s]) => `${o ? "✅" : "❌"} ${s}`).join("<br>") + "<br><small>Лавлах шинж, хүлцэл — сургалтын утга.</small>"); if (sc === 5) X.step(5);
  }

  /* ---- 3D: лабораторийн ширээ 1:1 ---- */
  const steel = X.mat("#9ca3af", { m: 0.8, r: 0.3 }), dark = X.mat("#334155", { m: 0.4, r: 0.5 }), waterM = own(X, "#60a5fa", { op: 0.35, r: 0.05 });
  // усан жингийн жин: хүрээ + сав + сагс
  const hb = new T.Group(); X.add(hb, -6.0, 0, -0.4);
  [[-0.95, -0.7], [0.95, -0.7], [-0.95, 0.7], [0.95, 0.7]].forEach(([x, z]) => { const p = X.cyl(0.05, 0.05, 4.6, steel, { seg: 8 }); p.position.set(x, 0, z); hb.add(p); });
  const hbt = X.box(2.1, 0.1, 1.6, dark); hbt.position.y = 4.6; hb.add(hbt);
  const bal1 = X.device({ w: 1.6, h: 0.5, d: 1.3, color: "#f1f5f9", screen: { w: 1.0, h: 0.28, px: 300, y: 0.25, bg: "#0b1a10", fg: "#7dffb2" } }); bal1.g.position.y = 4.7; hb.add(bal1.g);
  const tank = X.box(1.7, 2.1, 1.3, X.glass()); tank.renderOrder = 2; hb.add(tank); const tw = X.box(1.62, 1.8, 1.22, waterM); tw.position.y = 0.04; hb.add(tw);
  const bask = new T.Group(); hb.add(bask);
  const bm = new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 0.7, 20, 4, true), new T.MeshStandardMaterial({ color: X.col("#d1d5db"), wireframe: true })); bm.position.y = 0.35; bask.add(bm);
  const wire = X.cyl(0.01, 0.01, 1, X.mat("#e5e7eb"), { seg: 4 }); hb.add(wire);
  X.tag(bm, "Утсан сагс 3.15 мм-ийн тортой (EN 1097-6, усан жин)"); X.tag(tank, "Усны сав (22 ± 3 °C)");
  const stoneG = stoneGeo(1), NB = 70, stM = own(X, "#ffffff", { r: 0.8, flat: true }), bst = new T.InstancedMesh(stoneG, stM, NB); bask.add(bst);
  // тавиур дээрх дээж (InstancedMesh)
  const NTr = low() ? 120 : 200, tray = X.box(2.4, 0.15, 1.5, X.mat("#cbd5e1", { m: 0.6, r: 0.4 })); X.add(tray, -1.2, 0, 1.6);
  const tst = new T.InstancedMesh(stoneG, stM, NTr); X.g.add(tst); X.tag(tray, "Дээжийн тавиур");
  // пикнометр + жин
  const bal2 = X.device({ w: 1.7, h: 0.45, d: 1.7, color: "#f1f5f9", screen: { w: 1.0, h: 0.26, px: 300, y: 0.22, bg: "#0b1a10", fg: "#7dffb2" } }); X.add(bal2.g, -3.3, 0, 0.6);
  const pan = X.cyl(0.6, 0.6, 0.04, steel); X.add(pan, -3.3, 0.45, 0.4);
  const pyc = X.vessel("flask", { r: 0.55, h: 1.9, level: 0, color: "#93c5fd", op: 0.45 }); X.add(pyc.g, -3.3, 0.49, 0.4);
  const pSand = X.cyl(0.42, 0.5, 0.3, X.mat("#c8a165", { r: 0.95 }), { seg: 20 }); X.add(pSand, -3.3, 0.53, 0.4); pSand.visible = false;
  X.tag(pyc.glass, "Пикнометр 1 л (тэмдэг хүртэл ус, 22 °C)");
  // SSD конус
  const plate = X.box(1.4, 0.04, 1.4, X.glass()); X.add(plate, -0.6, 0, -0.9);
  const mould = X.lathe([[0.45, 0], [0.2, 0.75], [0.22, 0.75], [0.47, 0]], steel, { seg: 32 }); X.add(mould, -0.6, 0.04, -0.9); mould.material = X.mat("#9ca3af", { m: 0.8, r: 0.3, side: 2 });
  const tamp = new T.Group(); X.add(tamp, 0.25, 0, -0.9); tamp.add(X.cyl(0.125, 0.125, 0.06, steel)); const tr = X.cyl(0.03, 0.03, 1.1, steel); tr.position.y = 0.06; tamp.add(tr);
  X.tag(mould, "SSD конус хэв (Ø 40/90 × 75 мм) ба 340 г нүдүүр: 25 удаа нүдэж, хэвийг өргөөд нуралтыг харна");
  const NC = 14, NS = 32, cg = new T.BufferGeometry(), cpos = new Float32Array((NC + 1) * (NS + 1) * 3), cidx = [];
  for (let i = 0; i < NC; i++) for (let j = 0; j < NS; j++) { const a = i * (NS + 1) + j; cidx.push(a, a + NS + 1, a + 1, a + 1, a + NS + 1, a + NS + 2); }
  cg.setIndex(cidx); cg.setAttribute("position", new T.BufferAttribute(cpos, 3));
  const coneM = new T.Mesh(cg, X.mat("#c8a165", { r: 0.95, side: 2 })); X.add(coneM, -0.6, 0.04, -0.9); coneM.visible = false; X.tag(coneM, "Нүдсэн элсний конус: хэлбэрээ хадгалвал — нойтон, бага зэрэг нурвал — SSD, бүрэн нурвал — хэт хатсан");
  function coneShape(s) { const H = 0.75 * (1 - 0.72 * s), rb = 0.45 + 0.35 * s, rt = 0.2 * (1 - s);
    for (let i = 0; i <= NC; i++) { const u = i / NC, y = H * (s > 0.3 ? 1 - Math.pow(1 - u, 1.6) : u), rad = u === 1 ? 0 : lerp(rb, rt, Math.pow(u, 1 + s)) * (u > 0.93 ? (1 - u) / 0.07 * 0.9 + 0.1 : 1);
      for (let j = 0; j <= NS; j++) { const a = j / NS * TAU, k = (i * (NS + 1) + j) * 3; cpos[k] = Math.cos(a) * rad; cpos[k + 1] = Math.min(y, H); cpos[k + 2] = Math.sin(a) * rad; } }
    cg.attributes.position.needsUpdate = true; cg.computeVertexNormals(); cg.computeBoundingSphere(); }
  coneShape(0);
  // эзэлхүүн нягтын сав + платформ жин
  const bal3 = X.device({ w: 2.4, h: 0.35, d: 2.2, color: "#e2e8f0", screen: { w: 1.0, h: 0.22, px: 300, y: 0.18, bg: "#0b1a10", fg: "#7dffb2" } }); X.add(bal3.g, 1.9, 0, 0.3);
  const ctn = new T.Group(); X.add(ctn, 1.9, 0.35, 0.2);
  let ctnMesh = null, ctnFill = null; const ctnFM = X.mat("#57534e", { r: 0.95 });
  function buildCtn() { const ct = ACONT[cfg().ct]; if (ctnMesh) { ctn.remove(ctnMesh); ctnMesh.geometry.dispose(); ctn.remove(ctnFill); ctnFill.geometry.dispose(); }
    ctnMesh = X.cyl(ct.r, ct.r, ct.h, X.mat("#94a3b8", { m: 0.85, r: 0.3, side: 2 }), { open: true, seg: 32 }); ctn.add(ctnMesh);
    ctnFill = X.cyl(ct.r * 0.97, ct.r * 0.97, ct.h, ctnFM, { seg: 32 }); ctnFill.scale.y = 0.001; ctn.add(ctnFill); X.tag(ctnMesh, `Хэмжих сав ${ct.n} (EN 1097-3)`); }
  // элсний эквивалентын цилиндр (2)
  const seG = [], seL = [];
  [4.1, 4.7].forEach((x, i) => { const g = new T.Group(); X.add(g, x, 0, -0.2);
    const base = X.cyl(0.32, 0.34, 0.08, dark); g.add(base);
    const tube = X.cyl(0.16, 0.16, 4.3, X.glass(), { open: true, seg: 20 }); tube.position.y = 0.08; tube.renderOrder = 2; g.add(tube);
    const sand = X.cyl(0.15, 0.15, 1, X.mat("#c8a165", { r: 0.95 }), { seg: 16 }); sand.position.y = 0.08; sand.scale.y = 0.001; g.add(sand);
    const floc = X.cyl(0.15, 0.15, 1, own(X, "#a16207", { op: 0.55 }), { seg: 16 }); floc.scale.y = 0.001; g.add(floc);
    const sol = X.cyl(0.15, 0.15, 1, own(X, "#fde68a", { op: 0.3 }), { seg: 16 }); sol.scale.y = 0.001; g.add(sol);
    const pist = new T.Group(); g.add(pist); pist.add(X.cyl(0.13, 0.13, 0.04, steel)); const rod = X.cyl(0.02, 0.02, 4.2, steel); pist.add(rod); pist.visible = false;
    seG.push({ g, sand, floc, sol, pist }); X.tag(tube, `Элсний эквивалентын цилиндр ${i + 1} (Ø 32 мм, 100 ба 380 мм-ийн тэмдэг)`); });
  const stk = X.bottle({ color: "#fef3c7", label: "CaCl₂ уусмал", h: 1.4, r: 0.4, amber: false }); X.add(stk, 5.6, 0, -1.4);
  // хатаах зуух
  const oven = X.device({ w: 1.9, h: 2.2, d: 1.7, color: "#e5e7eb", screen: { w: 0.8, h: 0.3, px: 260, x: 0.45, y: 1.95, bg: "#1a0b05", fg: "#fb923c" } }); X.add(oven.g, 6.6, 0, -1.6, -0.35);
  const oW = X.box(0.9, 0.8, 0.02, own(X, "#1c1917", { e: "#f97316", ei: 0 })); oW.position.set(-0.3, 0.7, 0.86); oven.g.add(oW); X.tag(oW, "Хатаах зуух 110 ± 5 °C (тогтмол масс хүртэл)");
  // тэмдэглэлийн самбар
  const bd = board(X, 5.4, 2.2, { y: 3.4, px: 1024, bg: "#fffdf7" }); X.add(bd.g, -0.9, 0, -3.0); X.tag(bd.scr.mesh, "Лабораторийн журнал: масс, тооцоо");
  const _m4 = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _s = new T.Vector3(), _p = new T.Vector3(), _c = new T.Color(), cDry = new T.Color(), cWet = new T.Color();
  function stones() {
    const a = AMAT[S ? S.k : "bas"], r = rng(seed ^ 0x77), co = a.co; cDry.copy(X.col(a.col)); cWet.copy(cDry).multiplyScalar(0.55);
    for (let i = 0; i < NTr; i++) { const sz = co ? 0.05 + 0.05 * r() : 0.022 + 0.012 * r(), x = -1.2 + (r() - 0.5) * 2.1, z = 1.6 + (r() - 0.5) * 1.25, y = 0.15 + sz * 0.6 + (co ? 0 : r() * 0.05);
      _e.set(r() * 6, r() * 6, r() * 6); _q.setFromEuler(_e); _s.set(sz, sz, sz); _p.set(x, y, z); _m4.compose(_p, _q, _s); tst.setMatrixAt(i, _m4); }
    for (let i = 0; i < NB; i++) { const sz = co ? 0.06 + 0.04 * r() : 0.0001, rad = Math.sqrt(r()) * 0.5, a2 = r() * TAU; _e.set(r() * 6, r() * 6, r() * 6); _q.setFromEuler(_e); _s.set(sz, sz, sz); _p.set(Math.cos(a2) * rad, 0.06 + r() * 0.45, Math.sin(a2) * rad); _m4.compose(_p, _q, _s); bst.setMatrixAt(i, _m4); }
    tst.instanceMatrix.needsUpdate = bst.instanceMatrix.needsUpdate = true; tint(); }
  let wetK = -1, ovS = null;
  function tint() { const wet = S ? (S.t === "dens" ? (S.co ? (S.st >= 1 && S.st <= 4 ? 1 : 0) : clamp(((S.w || 0) - (S.wabs || 0)) / 3, 0, 1) * (S.st >= 1 && S.st <= 2 ? 1 : 0)) : S.t === "bulk" && S.moist ? 0.6 : 0) : 0;
    if (Math.abs(wet - wetK) < 0.02) return; wetK = wet; _c.copy(cDry).lerp(cWet, wet); for (let i = 0; i < NTr; i++) tst.setColorAt(i, _c); for (let i = 0; i < NB; i++) bst.setColorAt(i, _c); if (tst.instanceColor) tst.instanceColor.needsUpdate = true; if (bst.instanceColor) bst.instanceColor.needsUpdate = true; }
  function drawBoard() {
    dirty = false; const c = cfg(), a = AMAT[c.m], s = S;
    bd.scr.set((g, W, H) => {
      g.fillStyle = "#fffdf7"; g.fillRect(0, 0, W, H); g.strokeStyle = "#e5e7eb"; for (let y = 60; y < H; y += 36) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      txt(g, `${a.n} · ${ATEST[c.t]}`, 20, 30, { f: F(30, 800), c: "#1e3a8a" });
      if (!s) return; const L = stg(); txt(g, s.st < L.length ? `Дараагийн алхам: ${L[s.st]}` : "Сорил дууссан", 20, 74, { f: F(24, 700), c: "#b45309" });
      let y = 116; const ln = (t, col) => { txt(g, t, 20, y, { f: F(24, 700), c: col || "#0f172a" }); y += 36; };
      if (s.t === "dens") { if (!s.co && s.st === 1) ln(`Конус: ${s.cone || "—"} · хатаалт ${s.dryN} удаа`, "#7c2d12"); for (const [k, v] of Object.entries(s.M)) ln(`${k} = ${nf(v, 1)} г`); const d = done[s.k]?.dens; if (d) ln(`ρ_rd = ${nf(d.rd, 3)} Mg/m³ · WA₂₄ = ${nf(d.WA, 2)} %`, d.ok ? "#15803d" : "#b91c1c"); }
      else if (s.t === "bulk") { if (s.V) ln(`V = ${nf(s.V, 3)} л · m₁ = ${nf(s.m1, 0)} г`); s.reps.forEach((v, i) => ln(`${i + 1}: ρ_b = ${nf(v, 3)} Mg/m³`)); const d = done[s.k]?.bulk; if (d) ln(`Хоосон зай = ${nf(d.v, 1)} %`, d.ok ? "#15803d" : "#b91c1c"); }
      else { if (s.se?.v) s.se.v.forEach((v, i) => ln(`Цил. ${i + 1}: h₁ ${v.h1} · h₂ ${v.h2} → SE ${nf(v.se, 1)}`)); if (s.f != null) ln(`Тоосорхог f = ${nf(s.f, 1)} %`); const d = done[s.k]?.se; if (d) ln(`SE = ${Math.round(d.se)}`, d.ok ? "#15803d" : "#b91c1c"); }
    });
  }
  const balTxt = [null, null, null];
  function balances() { const s = S; let a = "0.0 г", b = "0.0 г", c = "0 г";
    if (s && s.t === "dens" && s.co) { const k = s.st; a = k === 2 && s.M.M2 ? nf(s.M.M2, 1) + " г" : k === 3 && s.M.M3 ? nf(s.M.M3, 1) + " г" : k === 4 && s.M.M1 ? nf(s.M.M1, 1) + " г" : "0.0 г"; }
    if (s && s.t === "dens" && !s.co) { const k = s.st; b = k === 3 && s.M.M2 ? nf(s.M.M2, 1) + " г" : k === 4 && s.M.M3 ? nf(s.M.M3, 1) + " г" : k === 2 && s.M.M1 ? nf(s.M.M1, 1) + " г" : "0.0 г"; }
    if (s && s.t === "bulk") c = s.M["m₂"] ? nf(s.M["m₂"], 0) + " г" : s.m1 ? nf(s.m1, 0) + " г" : "0 г";
    if (balTxt[0] !== a) { balTxt[0] = a; bal1.scr.set([a]); } if (balTxt[1] !== b) { balTxt[1] = b; bal2.scr.set([b]); } if (balTxt[2] !== c) { balTxt[2] = c; bal3.scr.set([c]); } }
  function setChart() {
    const s = S; X.plotClear(); if (!s) return;
    if (s.t === "dens" && !s.co) { X.chartCfg({ x: "Хатаалтын алхам", y: "Нийт чийг w, %", type: "both", xr: null, yr: null, fit: false, lines: s.ssdW != null ? [{ y: +s.ssdW.toFixed(2), n: "SSD гэж тогтоосон", c: "#16a34a" }] : [], series: [{ n: "w (дээжийн чийг)", c: "#0891b2" }] }); X.plotSet(0, s.hist); }
    else if (s.t === "dens") { X.chartCfg({ x: "Масс", y: "г", type: "line", series: [], xr: null, yr: null, lines: [] }); const b = Object.entries(s.M).map(([k, v], i) => [k, +v.toFixed(1), ["#2563eb", "#0891b2", "#16a34a", "#ea580c"][i % 4]]); if (b.length) X.bars(b); }
    else if (s.t === "bulk") { X.chartCfg({ x: "Давталт", y: "ρ_b, Mg/m³", type: "line", series: [], xr: null, yr: null, lines: [] }); if (s.reps.length) X.bars(s.reps.map((v, i) => [String(i + 1), +v.toFixed(3), "#7c3aed"])); }
    else { X.chartCfg({ x: "Цилиндр", y: "SE", type: "line", series: [], xr: null, yr: null, lines: [] }); if (s.se?.v) X.bars(s.se.v.map((v, i) => [`SE ${i + 1}`, +v.se.toFixed(1), "#b45309"])); }
  }
  function syncTgt() { const s = S; if (!s) return; const den = s.t === "dens";
    tgt.bY = den && s.co && s.st >= 1 && s.st <= 3 ? 0 : 1; tgt.pw = den && !s.co && (s.st === 3 || s.st === 4) ? 1 : 0; tgt.ps = den && !s.co && s.st === 3 ? 1 : 0;
    tgt.fill = s.t === "bulk" ? (s.st === 2 ? 1 : 0) : s.t === "se" ? (s.st === 0 ? 0 : s.st === 1 ? 0.25 : 1) : 0; }
  const I = {
    title: "Элс, хайрганы лаборатори: хувийн нягт ба ус шингээлт (EN 1097-6), эзэлхүүн нягт ба хоосон зай (EN 1097-3), элсний эквивалент (EN 933-8)",
    goal: "Дүүргэгчийн <b>хувийн нягт ρ<sub>a</sub>, ρ<sub>rd</sub>, ρ<sub>ssd</sub></b> ба <b>ус шингээлт WA₂₄</b>-ийг усан жингийн сагс (хайрга) ба пикнометрээр (элс) тодорхойлох, элсний <b>SSD төлвийг конусын сорилоор</b> тогтоох; <b>асгасан/нягтруулсан эзэлхүүн нягт</b>, <b>хоосон зай</b>, чийгтэй элсний <b>хавдалт</b>, <b>элсний эквивалент SE</b> ба угаагдах тоосорхог хэсгийг хэмжиж, үр дүнгийн <b>бетоны жорын усны засварт</b> үзүүлэх нөлөөг үнэлэх.",
    kit: ["Усан жингийн жин 5 кг / 0.1 г, утсан сагс 3.15 мм, усны сав", "Пикнометр 1 л, жин 2 кг / 0.01 г, термометр", "SSD конус хэв Ø 40/90 × 75 мм, 340 г нүдүүр, халуун агаар үлээгч", "Хэмжих сав 1, 5, 10 л, тэгшлэгч, платформ жин 20 кг / 1 г", "Элсний эквивалентын 2 цилиндр, CaCl₂ уусмал, угаах хоолой, жинтэй поршень, сэгсрэгч", "Шигшүүр 0.063 мм, хатаах зуух 110 ± 5 °C"],
    theory: "<p><b>EN 1097-6 (сагс ба пикнометр):</b> M₁ — SSD масс агаарт, M₂ — сагс + дээж усанд (эсвэл пикнометр + дээж + ус), M₃ — хоосон сагс усанд (эсвэл пикнометр + ус), M₄ — хуурай масс. ρ<sub>a</sub> = ρ<sub>w</sub>·M₄/(M₄ − (M₂ − M₃)); ρ<sub>rd</sub> = ρ<sub>w</sub>·M₄/(M₁ − (M₂ − M₃)); ρ<sub>ssd</sub> = ρ<sub>w</sub>·M₁/(M₁ − (M₂ − M₃)); WA₂₄ = 100·(M₁ − M₄)/M₄. ρ<sub>w</sub>(22 °C) = 0.9978 Mg/m³. Норгох хугацаа богино бол сүв дүүрэхгүй (WA, ρ<sub>a</sub> бага), хатаалт дутуу бол M₄ их (WA бага).</p>" +
      "<p><b>SSD (элс):</b> норгосон элсийг халуун агаараар хатааж, конус хэвт 25 удаа нүдээд хэвийг өргөнө: хэлбэрээ хадгалвал гадаргуу нойтон, <b>бага зэрэг нурвал SSD</b>, бүрэн нурвал хэт хатсан. SSD-г буруу тогтоовол зөвхөн M₁ алдаатай → ρ<sub>rd</sub>, ρ<sub>ssd</sub>, WA алдаатай, ρ<sub>a</sub> өөрчлөгдөхгүй.</p>" +
      "<p><b>EN 1097-3:</b> ρ<sub>b</sub> = (m₂ − m₁)/V; хоосон зай v = (ρ<sub>p</sub> − ρ<sub>b</sub>)/ρ<sub>p</sub>·100, ρ<sub>p</sub> = ρ<sub>rd</sub>. Савны багтаамж D-ээс: ≤ 4 мм — 1 л, ≤ 16 мм — 5 л, ≤ 31.5 мм — 10 л. Нягтруулсан нягт — ASTM C29 (шивэх). Чийгтэй элс <b>хавдана</b> (≈ 4–6 %-д 20–30 %) — эзэлхүүнээр тунлахад анхаарна.</p>" +
      "<p><b>EN 933-8:</b> 0/2 хэсэг 120 г, CaCl₂ уусмалд 10 мин, 90 удаа / 30 с сэгсэрч, 380 мм хүртэл угааж, 20 мин тогтооно; SE = 100·h₂/h₁ (h₁ — флоккулятын дээд, h₂ — элсний дээд, поршеноор). Хоёр утгын зөрүү > 4 бол давтана. <b>EN 933-1</b> угаалт: f = (M₁ − M₂)/M₁·100.</p>" +
      "<p><b>Жорын нөлөө:</b> чөлөөт ус = m<sub>SSD</sub>·(w − WA)/(1 + WA); WA 0.5 %-иар алдвал 780 кг элсэнд ≈ 4 л/м³ ус зөрнө.</p>",
    safety: "Хатаах зуухнаас (110 °C) дээжийг халуунд тэсвэртэй бээлийгээр авна; шилэн пикнометр, цилиндрийг болгоомжтой (хагарал — зүсэгдэх аюул). CaCl₂ уусмал нүд, арьсыг цочрооно — хамгаалалтын шил. Тоосорхог элсийг хатаах, шигших үед тоосны маск (кварцын тоос). Усан жингийн дэргэд цахилгаан утас, залгуурыг хуурай байлгана.",
    steps: ["Материал, сорилыг сонгож дээжийг бэлтгэнэ", "Нягт, ус шингээлтийг тооцно", "Үр дүн лавлах утгатай нийцнэ (±0.02 Mg/m³, ±0.3 %)", "Эзэлхүүн нягт, хоосон зайг тооцно", "Элсний эквивалентыг тогтооно", "Дүгнэлт"],
    params: [
      { k: "mat", n: "Материал", opts: Object.entries(AMAT).map(([k, a]) => [k, a.n]), v: "bas" },
      { k: "tst", n: "Сорил", opts: Object.entries(ATEST), v: "dens" },
      { k: "ts", n: "Норгох хугацаа", u: "ц", min: 1, max: 48, step: 1, v: 24 },
      { k: "to", n: "Хатаах хугацаа (110 °C)", u: "ц", min: 1, max: 24, step: 1, v: 16 },
      { k: "ct", n: "Хэмжих сав", opts: Object.entries(ACONT).map(([k, c]) => [k, c.n]), v: "v5" },
      { k: "comp", n: "Нягтруулах (ASTM C29)", bool: true, v: false },
      { k: "moist", n: "Чийгтэй дээж (5 %)", bool: true, v: false },
      { k: "shk", n: "Сэгсрэлт (SE)", u: "удаа", min: 30, max: 150, step: 10, v: 90 },
      { k: "tset", n: "Тогтоох хугацаа (SE)", u: "мин", min: 2, max: 40, step: 1, v: 20 },
    ],
    actions: [{ k: "next", n: "Дараагийн алхам", pri: true, icon: "play" }, { k: "dry", n: "Халуун агаараар хатаах", icon: "rec" }, { k: "cone", n: "Конусын сорил", icon: "check" }, { k: "ssd", n: "SSD гэж тогтоох", icon: "check" }, { k: "redo", n: "Дээжийг шинээр", icon: "reset" }, { k: "chk", n: "Дүгнэх", icon: "check" }, { k: "new", n: "Шинэ багц материал", icon: "reset" }],
    chart: { x: "Масс", y: "г", type: "line", series: [] },
    cols: ["Материал", "Сорил / алхам", "Хэмжилт", "Үр дүн", "Тэмдэглэл"],
    view: { pos: [0.2, 7.0, 14.6], target: [-0.3, 1.9, 0] },
    reset() { an = null; done = {}; genMats(); buildCtn(); wetK = -1; newSample(); syncTgt(); tint(); X.result(null); drawBoard(); },
    onParam(k) {
      if (k === "mat" || k === "tst") { newSample(); syncTgt(); if (k === "tst" && cfg().t === "se" && AMAT[cfg().m].co) X.note("SE-д элс сонгоно уу", true); }
      else if (k === "ct") { buildCtn(); if (S && S.t === "bulk" && S.st > 0) { S.st = 0; S.reps = []; actNames(); } }
      dirty = true;
    },
    onAction(k) {
      if (an) { X.note("Үйлдэл явагдаж байна…"); return; }
      const fineSSD = S && S.t === "dens" && !S.co && S.st === 1, r = S && rng(seed ^ ((S.dryN + 1) * 40503));
      if (k === "next") { doNext(); syncTgt(); }
      else if (k === "dry") { if (!fineSSD) { X.note("Хатаах нь норгосон элсний SSD алхамд л", true); return; } S.dryN++; S.w = Math.max(0, S.w - 0.45 * (0.8 + 0.4 * r())); S.hist.push([S.dryN, +S.w.toFixed(2)]); S.cone = null; coneM.visible = false; tgt.mY = 0; anim("dry", 0.7); setChart(); }
      else if (k === "cone") { if (!fineSSD) { X.note("Конусын сорил — элсний SSD алхамд", true); return; } const d = S.w - S.wabs - 0.25 * (r() - 0.5);
        tgt.sl = d > 0.4 ? 0.04 : d < -0.4 ? 0.85 : clamp(0.3 - d * 0.5, 0.1, 0.5); S.cone = d > 0.4 ? "хэлбэрээ хадгалсан (нойтон)" : d < -0.4 ? "бүрэн нурсан (хэт хатсан)" : "бага зэрэг нурсан (SSD)";
        vis.sl = 0; coneShape(0); coneM.visible = true; tgt.mY = 1.2; anim("cone", 1.0); X.note(`Конус: ${S.cone}`); }
      else if (k === "ssd") { if (!fineSSD) { X.note("SSD-г зөвхөн элсний пикнометрийн сорилд тогтооно", true); return; } if (!S.cone) { X.note("Эхлээд конусын сорил хийнэ үү", true); return; }
        S.ssdW = S.w; S.M.M1 = S.Md * (1 + S.w / 100); X.row([AMAT[S.k].n, "SSD тогтоосон (M₁)", `M₁ = ${nf(S.M.M1, 1)} г`, `конус: ${S.cone}`, `${S.dryN} удаа хатаасан`]); S.st = 2; actNames(); setChart(); dirty = true; syncTgt(); }
      else if (k === "redo") { newSample(); syncTgt(); }
      else if (k === "chk") verdict();
      else if (k === "new") { seed = newSeed(); X.clearRows(); I.reset(); }
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05);
      if (an) { an.t += st; if (an.t >= an.dur) an = null; }
      const k = 1 - Math.exp(-st * 5); vis.bY += (tgt.bY - vis.bY) * k; vis.fill += (tgt.fill - vis.fill) * k; vis.pw += (tgt.pw - vis.pw) * k; vis.ps += (tgt.ps - vis.ps) * k;
      vis.mY += (tgt.mY - vis.mY) * k; if (coneM.visible && Math.abs(tgt.sl - vis.sl) > 0.002) { vis.sl += (tgt.sl - vis.sl) * k; coneShape(vis.sl); }
      // сагс, утас
      const by = lerp(0.35, 2.45, vis.bY); bask.position.y = by; wire.position.y = by + 0.7; wire.scale.y = Math.max(0.05, 4.6 - by - 0.7);
      bst.visible = !!S && S.t === "dens" && S.co && S.st >= 1 && S.st <= 3; tst.visible = !bst.visible;
      mould.position.y = 0.04 + vis.mY; tamp.position.set(0.25, 0, -0.9);
      if (an && an.k === "cone") tamp.position.set(-0.6, 0.85 + 0.15 * Math.abs(Math.sin(an.t * 25)), -0.9);
      pyc.setLevel(vis.pw * 0.92); pSand.visible = vis.ps > 0.5;
      const s = S;
      if (ctnFill) ctnFill.scale.y = Math.max(0.001, s && s.t === "bulk" ? vis.fill : 0.001);
      seG.forEach((q, i) => { const se = s && s.t === "se", f = se ? vis.fill : 0, h2 = 0.1 * (se && s.se ? s.se.h2[i] / 100 : 1), seT = s && s.se && s.se.v ? s.se.v[i] : null;
        const settle = se && s.st >= 4 ? 1 : se && an && an.k === "settle" ? an.t / an.dur : se && s.st >= 4 ? 1 : 0;
        const hs = f > 0.2 ? (settle > 0 ? h2 * 1.0 : h2 * 0.6) : 0, hf = f > 0.9 ? (seT ? (seT.h1 - seT.h2) / 100 : 0.4 * (1 - 0.5 * settle) + 0.25) : f > 0.2 ? 0.2 : 0, top = f > 0.9 ? 3.8 : f * 4;
        q.sand.scale.y = Math.max(0.001, hs); q.floc.position.y = 0.08 + hs; q.floc.scale.y = Math.max(0.001, hf); q.sol.position.y = 0.08 + hs + hf; q.sol.scale.y = Math.max(0.001, top - hs - hf);
        q.g.rotation.z = an && an.k === "shake" ? 0.25 * Math.sin(an.t * 30) : 0; q.pist.visible = !!seT && se && s.st >= 5; q.pist.position.y = 0.08 + hs; });
      const ovOn = an && an.k === "oven"; oW.material.emissiveIntensity = ovOn ? 1.2 : 0.15;
      if (I._g(dt)) { tint(); balances(); if (dirty) drawBoard(); if (ovS !== !!ovOn) { ovS = !!ovOn; oven.scr.set([ovOn ? "110 °C" : "—"]); } }
    },
    _g: gate(8),
    read() { const s = S; if (!s) return []; const L = stg(); const o = [["Материал", AMAT[s.k].n], ["Сорил", ATEST[s.t]], ["Алхам", s.st < L.length ? `${s.st + 1}/${L.length}` : "дууссан"]];
      if (s.t === "dens" && !s.co && s.st >= 1) o.push(["Элсний чийг", s.st === 1 ? nf(s.w, 2) : "—", "%"]);
      for (const [k, v] of Object.entries(s.M)) o.push([k, nf(v, 1), "г"]); return o; },
    busy: () => !!an,
    snap: () => ({ seed, d: Object.fromEntries(Object.entries(done).map(([k, d]) => [k, [d.dens ? [+d.dens.ra.toFixed(4), +d.dens.rd.toFixed(4), +d.dens.rs.toFixed(4), +d.dens.WA.toFixed(3), d.dens.ok ? 1 : 0] : null, d.bulk ? [+d.bulk.mb.toFixed(4), +d.bulk.v.toFixed(2), d.bulk.ok ? 1 : 0, d.bulk.comp ? 1 : 0, d.bulk.meas ? 1 : 0] : null, d.se ? [+d.se.se.toFixed(2), +fin(d.se.f).toFixed(2), d.se.ok ? 1 : 0] : null]])) }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = (s.seed >>> 0) || seed;
      if (sd !== seed) { seed = sd; genMats(); newSample(); syncTgt(); }
      done = {};
      if (s.d && typeof s.d === "object") for (const k of Object.keys(s.d)) { if (!Object.prototype.hasOwnProperty.call(AMAT, k)) continue; const a = s.d[k]; if (!Array.isArray(a)) continue; const o = {};
        if (Array.isArray(a[0]) && a[0].length >= 5) { const v = a[0].map((x) => +x || 0); o.dens = { ra: clamp(v[0], 0, 5), rd: clamp(v[1], 0, 5), rs: clamp(v[2], 0, 5), WA: clamp(v[3], -10, 30), ok: !!v[4] }; }
        if (Array.isArray(a[1]) && a[1].length >= 5) { const v = a[1].map((x) => +x || 0); o.bulk = { mb: clamp(v[0], 0, 5), v: clamp(v[1], -100, 100), ok: !!v[2], comp: !!v[3], meas: !!v[4] }; }
        if (Array.isArray(a[2]) && a[2].length >= 3) { const v = a[2].map((x) => +x || 0); o.se = { se: clamp(v[0], 0, 100), f: clamp(v[1], 0, 50), ok: !!v[2] }; }
        done[k] = o; }
      dirty = true;
    },
    dispose() { cg.dispose(); stoneG.dispose(); stM.dispose(); },
  };
  return I;
};

/* ======================= press — шнекэн вакуум пресс ба хатаах камерын горим ======================= */
// пресс: шнек Ø 450 мм, алхам 360 мм, сувгийн гүн 80 мм, шахах бүс 1.2 м; шавар — Бенбоу–Бриджуотерын параметр (сургалтын)
const EX = { D: 0.45, h: 0.08, Lc: 1.2, psi: 0.75, Pr: 132, rho: 2.0 }; EX.phi = Math.atan(0.36 / (Math.PI * EX.D)); EX.A0 = Math.PI * EX.D ** 2 / 4;
const DIE = { solid: { n: "Цул 250×120", A: 0.03, Per: 0.74, L: 0.10 }, perf: { n: "Нүхтэй 250×120 (18 нүх)", A: 0.0228, Per: 2.18, L: 0.10 } };
function extr(w, N, pv, die, cl, out) {
  const dw = w - 19, ea = 0.07 * clamp(pv / 101.3, 0, 1);
  const s0 = cl.s0 * Math.exp(-0.22 * dw) * (1 + 1.5 * (0.07 - ea)), t0 = cl.t0 * Math.exp(-0.22 * dw), al = 2.0 * Math.exp(-0.15 * dw), be = 0.25 * Math.exp(-0.15 * dw), mu = 3000 * Math.exp(-0.3 * dw);
  const Qd = 0.5 * Math.PI ** 2 * EX.D ** 2 * EX.h * (N / 60) * Math.sin(EX.phi) * Math.cos(EX.phi) * EX.psi, Cp = Math.PI * EX.D * EX.h ** 3 * Math.sin(EX.phi) ** 2 / (12 * EX.Lc);
  const dP = (Q) => { const V = Q / die.A; return (s0 + al * V) * Math.log(EX.A0 / die.A) + (t0 + be * V) * die.Per * die.L / die.A; };
  let lo = 0, hi = Qd; for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (m < Qd - Cp * dP(m) * 1e6 / mu) lo = m; else hi = m; }
  const Q = (lo + hi) / 2, p = dP(Q), V = Q / die.A, wall = (t0 + be * V) * die.Per * die.L / die.A, bulk = (s0 + al * V) * Math.log(EX.A0 / die.A);
  const P = 12 + p * 1e6 * Q / 0.11 / 1000 + 0.9 * N * Math.sqrt(s0 / 0.45), rho = EX.rho * (1 - ea), tph = Q * rho * 3600;
  const LI = 0.35 * Math.pow(N / 24, 0.7) * Math.pow(wall / bulk / 0.15, 0.6) * (1 + 10 * ea) * Math.pow(s0 / 0.45, 0.3);
  return Object.assign(out || {}, { Q, p, V, P, tph, kwh: P / Math.max(0.1, tph), bph: V * 3600 / 0.065, LI, ea, Qd, Cp, mu, s0, t0, al, be, wall, bulk, dP, stall: Q < 1e-5, ovl: P > EX.Pr });
}
// чийглэг агаар (p = 101.325 кПа): Антуаны тэгшитгэл, x — кг/кг хуурай агаар, h — кЖ/кг
const PATM = 101325, pws = (T) => 133.322 * Math.pow(10, 8.07131 - 1730.63 / (233.426 + T));
const xOf = (T, ph) => { const pv = ph * pws(T); return 0.622 * pv / Math.max(500, PATM - pv); };
const hOf = (T, x) => 1.006 * T + x * (2501 + 1.86 * T);
const phiOf = (T, x) => x * PATM / (0.622 + x) / pws(T);
function wetBulb(T, x) { const h = hOf(T, x); let lo = -5, hi = T; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (hOf(m, xOf(m, 1)) < h) lo = m; else hi = m; } return (lo + hi) / 2; }
const DRY = { H: 0.0325, NZ: 16, rho: 1700, beta: 0.45, eAl: 0.015, Xsc: 0.07, T0: 15, ph0: 0.6, Ea: 25000, dt: 8 };
const SCHED = [[0.165, 40, 0.74], [0.15, 43, 0.7], [0.135, 46, 0.66], [0.12, 49, 0.62], [0.105, 53, 0.55], [0.09, 60, 0.38], [0.07, 72, 0.22], [0, 88, 0.1]];
function airState(T, ph, out) {
  const x0 = xOf(DRY.T0, DRY.ph0), h0 = hOf(DRY.T0, x0); let x1 = xOf(T, ph), lim = false; if (x1 < x0) { x1 = x0; lim = true; }
  const h1 = hOf(T, x1), Tw = wetBulb(T, x1), x2 = x1 + 0.5 * (xOf(Tw, 1) - x1), T2 = (h1 - 2501 * x2) / (1.006 + 1.86 * x2), r = clamp((x1 - x0) / Math.max(1e-6, x2 - x0), 0, 1);
  const q = (h1 - h0) / Math.max(1e-5, x2 - x0) * 1.15;
  return Object.assign(out, { x0, h0, x1, h1, Tw, x2, T2, r, q, lim, ph1: phiOf(T, x1), Tm: lerp(DRY.T0, T2, r) });
}

M.press = (X) => {
  const P = X.p; let seed = newSeed(), cl = null, E = {}, A = {}, Dz = null, ext = true, drun = false, acc = 0, dirty = true, recs = [], lastCut = null, pos = 0, cutT = 0, ang = 0, fanA = 0;
  const NZ = DRY.NZ, Xa = new Float64Array(NZ + 1), Xb = new Float64Array(NZ + 1);
  const C = {}, cfg = () => { C.w = num(P.w, 14, 26, 19); C.N = num(P.N, 10, 40, 24); C.pv = num(P.pv, 5, 100, 15); C.die = pickOf(DIE, P.die, "solid"); C.T = num(P.T, 25, 100, 35); C.ph = num(P.ph, 5, 95, 85) / 100; C.va = num(P.va, 0.5, 4, 2); C.auto = P.sch === "auto"; C.spd = num(P.spd, 0.5, 8, 2); return C; };
  function genClay() { const r = rng(seed); cl = { s0: 0.45 * (1 + 0.1 * r.g()), t0: 0.04 * (1 + 0.1 * r.g()), D0: 1.6e-8 * (1 + 0.12 * r.g()), Xc: clamp(0.1 + 0.006 * r.g(), 0.085, 0.115) }; }
  function calcE() { const c = cfg(); extr(c.w, c.N, c.pv, DIE[c.die], cl, E); airState(c.T, c.ph, A); dirty = true; }
  function newDry() { const X0 = cfg().w / 100; Xa.fill(X0); Dz = { X0, t: 0, mw: 0, Ej: 0, crMax: 0, cracked: false, done: false, hist: [[0, +(X0 * 100).toFixed(2)]], rate: 0, cr: 0, Xm: X0, stg: 0, Tair: cfg().T }; }
  const Xmean = () => { let s = 0; for (let i = 0; i < NZ; i++) s += (Xa[i] + Xa[i + 1]) / 2; return s / NZ; };
  function dStep(dt) {
    const c = cfg(), dz = DRY.H / NZ, hc = 8 + 6 * c.va, Xeq = 0.002 + 0.025 * Math.pow(A.ph1, 3), Xs = Xa[NZ];
    const fs = clamp((Xs - Xeq) / (DRY.Xsc - Xeq), 0, 1), rv = 2501e3 - 2380 * A.Tw, mc = Math.max(0, hc * (c.T - A.Tw) / rv), Fx = mc * fs, Tb = lerp(A.Tw, c.T, 1 - fs);
    const Df = cl.D0 * Math.exp(-DRY.Ea / 8.314 * (1 / (Tb + 273.15) - 1 / 293.15));
    for (let i = 0; i <= NZ; i++) { const D = Df * (0.25 + 0.75 * clamp(Xa[i] / 0.2, 0, 1.2));
      if (i === 0) Xb[0] = Xa[0] + dt * D * 2 * (Xa[1] - Xa[0]) / (dz * dz);
      else if (i === NZ) Xb[NZ] = Xa[NZ] + dt * (2 / dz) * (D * (Xa[NZ - 1] - Xa[NZ]) / dz - Fx / DRY.rho);
      else Xb[i] = Xa[i] + dt * D * (Xa[i + 1] - 2 * Xa[i] + Xa[i - 1]) / (dz * dz); }
    for (let i = 0; i <= NZ; i++) Xa[i] = Math.max(Xeq * 0.5, fin(Xb[i], Xeq));
    const m = Fx * dt; Dz.mw += m; Dz.Ej += A.q * m; Dz.t += dt; Dz.rate = Fx * 3600;
    const de = DRY.beta * (Math.max(Xa[0], cl.Xc) - Math.max(Xa[NZ], cl.Xc)); Dz.cr = de / DRY.eAl; if (Dz.cr > Dz.crMax) Dz.crMax = Dz.cr;
    if (Dz.cr > 1 && !Dz.cracked) { Dz.cracked = true; X.note(`Агшилтын градиент Δε = ${nf(de * 100, 2)} % > ${nf(DRY.eAl * 100, 1)} % — тоосгонд хагарал үүслээ!`, true); }
  }
  function applySched() { const xm = Dz.Xm; let k = SCHED.length - 1; for (let i = 0; i < SCHED.length; i++) if (xm >= SCHED[i][0]) { k = i; break; }
    if (k !== Dz.stg || P.T !== SCHED[k][1]) { Dz.stg = k; X.setParam("T", SCHED[k][1]); X.setParam("ph", Math.round(SCHED[k][2] * 100)); airState(SCHED[k][1], SCHED[k][2], A); } }
  function dryFinish() { drun = false; Dz.done = true; X.act("dry", { n: "Хатаалт эхлүүлэх", on: false });
    const kj = Dz.Ej / Math.max(1e-6, Dz.mw), th = Dz.t / 3600; X.row(["Хатаагч", `${cfg().auto ? "автомат хуваарь" : "гар удирдлага"}`, `${nf(th, 1)} ц · ${nf(kj, 0)} кЖ/кг ус`, Dz.cracked ? `✗ хагарсан (CR max ${nf(Dz.crMax, 2)})` : `✓ CR max ${nf(Dz.crMax, 2)}`]);
    recs.push({ k: "dry", th, kj, cr: Dz.crMax, ok: !Dz.cracked }); if (recs.length > 30) recs.shift(); X.step(4); verdict(false); setChart(); }

  /* ---- 3D: хутгагч, вакуум камер, шнек (тунгалаг цилиндр), толгой, багана, огтлогч, хатаах камер ---- */
  const steel = X.mat("#64748b", { m: 0.6, r: 0.4 }), green = X.mat("#166534", { m: 0.3, r: 0.5 }), dark = X.mat("#1f2937", { m: 0.5, r: 0.4 }), clayM = X.mat("#9a5b3a", { r: 0.9 });
  const leg = (x, z, h, y = 0) => { const c = X.cyl(0.06, 0.06, h, dark, { seg: 8 }); X.add(c, x, y, z); };
  // хос голт хутгагч
  [[-7.5, -0.45], [-5.1, -0.45], [-7.5, 0.45], [-5.1, 0.45]].forEach(([x, z]) => leg(x, z, 3.4));
  const tro = X.box(2.6, 0.8, 1.0, green); X.add(tro, -6.3, 3.4, 0); X.tag(tro, "Хос голт хутгагч-тэжээгч: шаврыг чийгшүүлж, вакуум камерыг битүүмжлэх «залгуур» үүсгэнэ");
  const hop = X.cyl(0.62, 0.3, 0.6, steel, { seg: 4 }); hop.rotation.y = Math.PI / 4; X.add(hop, -7.1, 4.2, 0);
  const clT = X.box(2.4, 0.04, 0.85, clayM); X.add(clT, -6.3, 4.21, 0);
  const pugS = [-0.22, 0.22].map((z) => { const g = new T.Group(); X.add(g, -6.3, 4.32, z); for (let i = 0; i < 8; i++) { const a = new T.Group(); a.position.x = -1.05 + i * 0.3; a.rotation.x = i * 0.8; g.add(a); const b = X.box(0.06, 0.18, 0.04, steel); a.add(b); } return g; });
  // вакуум камер, насос
  const vc = X.rbox(0.9, 1.6, 1.0, 0.06, green); X.add(vc, -4.6, 2.4, 0);
  const sight = new T.Mesh(new T.CircleGeometry(0.2, 24), own(X, "#3f2a1e", { e: "#7c4a2d", ei: 0.25 })); X.add(sight, -4.6, 3.55, 0.505); X.tag(vc, "Вакуум камер: шаврыг жижиглэж агааргүйжүүлнэ (үлдэгдэл даралт 5–20 кПа)");
  const vg = gauge(X, { r: 0.24, min: -100, max: 0, unit: "кПа", red: -10 }); X.add(vg.g, -4.6, 2.85, 0.52);
  const vp = X.rbox(0.7, 0.6, 0.6, 0.05, "#1d4ed8"); X.add(vp, -4.6, 0, -1.7); X.g.add(X.tube([[-4.6, 0.6, -1.7], [-4.6, 2.0, -1.4], [-4.6, 3.2, -0.5]], 0.05, "#475569"));
  X.tag(vp, "Вакуум насос (усан цагирагт)");
  // хөтлөгч
  const gbx = X.rbox(1.0, 1.9, 1.2, 0.08, green); X.add(gbx, -5.75, 0.3, 0); const mot = cylA(X, 0.3, 0.9, X.mat("#1d4ed8", { m: 0.3 }), "z", 20); mot.position.set(-5.75, 1.3, -1.15); X.g.add(mot);
  X.tag(gbx, `Бууруулагч + хөдөлгүүр ${EX.Pr} кВт (давтамж хувиргагч)`);
  // шнекийн цилиндр (тунгалаг зүсэлт) ба шнек
  [-3.6, -1.1].forEach((x) => leg(x, 0, 1.75));
  const bar = cylA(X, 0.5, 3.95, own(X, "#94a3b8", { op: 0.22, m: 0.4, r: 0.2, side: true }), "x", 32); bar.position.set(-2.175, 2.2, 0); bar.renderOrder = 2; X.g.add(bar);
  X.tag(bar, "Шнекийн цилиндр (зүсэлтээр тунгалаг): ховилтой доторлогоо — шавар шнектэй хамт эргэхээс сэргийлнэ");
  function helicoid(r0, r1, pitch, len, nA) { const g = new T.BufferGeometry(), p = [], ix = [], turns = len / pitch; for (let i = 0; i <= nA; i++) { const u = i / nA * turns * TAU, x = pitch * u / TAU; for (const r of [r0, r1]) p.push(x, r * Math.cos(u), r * Math.sin(u)); }
    for (let i = 0; i < nA; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; }
  const aug = new T.Group(); aug.position.set(-4.1, 2.2, 0); X.g.add(aug);
  const hg = helicoid(0.1, 0.45, 0.72, 3.85, 220), hel = new T.Mesh(hg, X.mat("#cbd5e1", { m: 0.85, r: 0.3, side: 2 })); aug.add(hel);
  const shaft = cylA(X, 0.1, 3.9, X.mat("#94a3b8", { m: 0.8, r: 0.3 }), "x", 16); shaft.position.x = 1.95; aug.add(shaft);
  X.tag(hel, "Шнек: чирэх урсгал Q_d ∝ D²·h·n·sinφ·cosφ, толгойн даралтаас буцах урсгал Q_p ∝ D·h³·Δp/μ");
  // толгой, мундштук, гаралтын багана
  const head = cylA(X, 0.5, 0.8, X.mat("#475569", { m: 0.6, r: 0.4 }), "x", 28, 0.34); head.position.set(0.2, 2.2, 0); X.g.add(head);
  const dieB = X.box(0.2, 0.62, 0.84, steel); X.add(dieB, 0.7, 1.89, 0); X.tag(dieB, "Мундштук: P = (σ₀ + αV)·ln(A₀/A) + (τ₀ + βV)·Π·L/A (Бенбоу–Бриджуотер)");
  const pg = gauge(X, { r: 0.24, min: 0, max: 5, unit: "МПа", red: 4 }); X.add(pg.g, 0.15, 2.95, 0.25);
  const colT = procTex(256, 64, (c, w, h) => { c.fillStyle = "#a0613e"; c.fillRect(0, 0, w, h); const r = rng(5); for (let i = 0; i < 60; i++) { c.strokeStyle = r() < 0.5 ? "rgba(70,35,20,0.25)" : "rgba(220,170,130,0.2)"; c.lineWidth = 1 + r() * 2; const y = r() * h; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + (r() - 0.5) * 4); c.stroke(); } }, [3, 1]);
  const colM = new T.MeshStandardMaterial({ map: colT, roughness: 0.85 }), col = new T.Mesh(new T.BoxGeometry(2.5, 0.24, 0.5), colM); col.position.set(2.05, 2.2, 0); X.g.add(col); X.tag(col, "Шаврын багана 250 × 120 мм (загвар 1:5)");
  const rol = new T.InstancedMesh(new T.CylinderGeometry(0.04, 0.04, 0.6, 10).rotateX(Math.PI / 2), X.mat("#9ca3af", { m: 0.7, r: 0.3 }), 14); X.g.add(rol);
  { const m4 = new T.Matrix4(); for (let i = 0; i < 14; i++) { m4.makeTranslation(0.95 + i * 0.3, 2.04, 0); rol.setMatrixAt(i, m4); } rol.instanceMatrix.needsUpdate = true; }
  const tbl = X.box(4.4, 0.06, 0.7, dark); X.add(tbl, 2.95, 1.95, 0); [1.0, 4.9].forEach((x) => leg(x, 0, 1.95));
  // огтлогч
  const cutG = new T.Group(); X.add(cutG, 3.3, 0, 0);
  [-0.42, 0.42].forEach((z) => { const p = X.box(0.08, 0.95, 0.08, X.mat("#f59e0b", { m: 0.3 })); p.position.set(0, 1.95, z); cutG.add(p); });
  const cbar = X.box(0.1, 0.08, 0.95, X.mat("#f59e0b", { m: 0.3 })); cbar.position.y = 2.86; cutG.add(cbar);
  const wireM = X.box(0.012, 0.012, 0.86, X.mat("#e5e7eb", { m: 0.9 })); wireM.position.y = 2.7; cutG.add(wireM); X.tag(cbar, "Олон утастай огтлогч (65 мм)");
  const secT = procTex(256, 64, (c, w, h) => { c.fillStyle = "#a0613e"; c.fillRect(0, 0, w, h); c.strokeStyle = "#5b3220"; c.lineWidth = 3; for (let i = 0; i <= 10; i++) { const x = i * w / 10; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } });
  const secM = new T.MeshStandardMaterial({ map: secT, roughness: 0.85 }), secG = new T.BoxGeometry(1.0, 0.24, 0.5), secs = [0, 1, 2].map(() => { const m = new T.Mesh(secG, secM); m.visible = false; X.g.add(m); return { m, x: 0, on: false }; });
  // хатаах камер
  const dr = new T.Group(); X.add(dr, 6.55, 0, -0.1);
  const dwall = (w, h, d, x, y, z, m) => { const b = X.box(w, h, d, m || X.mat("#d6d3d1", { r: 0.8 })); b.position.set(x, y, z); dr.add(b); return b; };
  dwall(2.9, 3.0, 0.1, 0, 0, -1.4); dwall(0.1, 3.0, 2.8, -1.45, 0, 0); dwall(0.1, 3.0, 2.8, 1.45, 0, 0); dwall(3.0, 0.12, 2.9, 0, 3.0, 0, X.mat("#a8a29e", { r: 0.8 }));
  const dgl = dwall(2.8, 3.0, 0.03, 0, 0, 1.4, X.glass()); dgl.renderOrder = 2; X.tag(dgl, "Камерын хатаагч: агаарын T, φ, хурдыг шатлалаар удирдана");
  dwall(2.6, 0.08, 2.4, 0, 0.3, 0, dark);
  for (let l = 0; l < 4; l++) dwall(2.6, 0.03, 2.2, 0, 0.42 + l * 0.6, 0, X.mat("#78716c", { m: 0.3 }));
  const NBR = 60, brG = new T.BoxGeometry(0.42, 0.13, 0.24), brM = own(X, "#ffffff", { r: 0.85 }), bricks = new T.InstancedMesh(brG, brM, NBR); dr.add(bricks);
  { const m4 = new T.Matrix4(); let i = 0; for (let l = 0; l < 4; l++) for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) { m4.makeTranslation(-1.0 + a * 0.5, 0.52 + l * 0.6, -0.65 + b * 0.65); bricks.setMatrixAt(i++, m4); } bricks.instanceMatrix.needsUpdate = true; const c0 = X.col("#5b2f1b"); for (let k = 0; k < NBR; k++) bricks.setColorAt(k, c0); bricks.instanceColor.needsUpdate = true; }
  X.tag(bricks, "Түүхий тоосго 250 × 120 × 65 мм (өнгө — чийг: бараан → нойтон)");
  const unit = X.rbox(1.2, 0.5, 0.9, 0.05, "#475569"); X.add(unit, 6.55, 3.12, -0.6); const fanB = X.box(0.6, 0.05, 0.08, "#e5e7eb"); X.add(fanB, 6.55, 3.4, -0.14);
  X.tag(unit, "Халаагч + сэнс (эргэлтийн агаар, хаягдал агаарын хаалт)");
  const NAP = low() ? 150 : 320, ap = new Float32Array(NAP * 3), ar = rng(99); for (let i = 0; i < NAP; i++) { ap[i * 3] = 5.3 + ar() * 2.5; ap[i * 3 + 1] = 0.4 + ar() * 2.4; ap[i * 3 + 2] = -1.2 + ar() * 2.4; }
  const apg = new T.BufferGeometry(); apg.setAttribute("position", new T.BufferAttribute(ap, 3));
  const apm = new T.PointsMaterial({ color: X.col("#60a5fa"), size: 0.05, transparent: true, opacity: 0.7, depthWrite: false }), air = new T.Points(apg, apm); air.frustumCulled = false; X.g.add(air);
  const cW = X.col("#5b2f1b"), cD = X.col("#d9a37a"), _c = new T.Color(), _cA = X.col("#3b82f6"), _cB = X.col("#ef4444");
  // HMI, h–x самбар
  const hmi = X.device({ w: 1.9, h: 1.7, d: 1.0, color: "#e7e5e4", screen: { w: 1.6, h: 0.95, px: 480, bg: "#06131f", fg: "#7dffb2" }, label: "Пресс HMI" }); X.add(hmi.g, -6.6, 0, 1.9, 0.25);
  const bd = board(X, 5.6, 2.6, { y: 4.2, px: 1024, bg: "#0b1220" }); X.add(bd.g, -1.6, 0, -2.95); X.tag(bd.scr.mesh, "Хатаагчийн дэлгэц: h–x (Молльер) диаграмм, тоосгоны чийг, хагарлын эрсдэл");
  X.label("Шнекэн вакуум пресс", [-3.0, 3.35, 0]); X.label("Хатаах камер", [6.55, 3.75, -0.1]);
  // зүсэлт (overlay)
  const ov = X.overlay({ title: "Тоосгоны зүсэлт", w: 300, h: 200, hidden: true });
  function drawCut() {
    const c = ov.ctx, W = ov.W, H = ov.H, L = lastCut; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); if (!L) return;
    const x0 = 25, y0 = 30, bw = 250, bh = 120; c.fillStyle = "#a0613e"; c.fillRect(x0, y0, bw, bh);
    if (L.die === "perf") { c.fillStyle = "#f8fafc"; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) c.fillRect(x0 + 18 + i * 38, y0 + 18 + j * 32, 22, 20); }
    const r = rng(seed ^ 0x3c), n = Math.round(clamp(L.LI, 0, 1.6) * 10);
    c.strokeStyle = `rgba(40,20,10,${clamp(0.25 + L.LI * 0.5, 0.25, 0.95)})`; c.lineWidth = 1 + L.LI * 2;
    for (let k = 0; k < n; k++) { const cx = x0 + bw / 2 + (r() - 0.5) * 60, cy = y0 + bh / 2 + (r() - 0.5) * 40, rad = 15 + k * 6; c.beginPath(); c.arc(cx, cy, rad, k * 0.7, k * 0.7 + 2.2 + L.LI); c.stroke(); }
    c.fillStyle = "rgba(255,255,255,0.8)"; for (let k = 0; k < Math.round(L.ea * 900); k++) { c.beginPath(); c.arc(x0 + r() * bw, y0 + r() * bh, 1 + r() * 2, 0, TAU); c.fill(); }
    txt(c, `LI = ${nf(L.LI, 2)} — ${L.cls}`, W / 2, 175, { mw: W - 16, f: F(17, 800), c: L.LI < 0.5 ? "#15803d" : L.LI < 0.8 ? "#b45309" : "#b91c1c", a: "center" });
    txt(c, `агаар ${nf(L.ea * 100, 1)} %`, W / 2, 16, { mw: W - 16, f: F(15, 700), c: "#475569", a: "center" });
  }
  const liCls = (li) => (li < 0.5 ? "давхаргажилтгүй" : li < 0.8 ? "сул давхаргажилт" : "S хэлбэрийн хагарал");
  function drawHMI() { const e = E; hmi.scr.set([`Q ${nf(e.Q * 3600, 1)} м³/ц · ${nf(e.tph, 1)} т/ц`, `Δp ${nf(e.p, 2)} МПа · P ${nf(e.P, 0)} кВт${e.ovl ? " !" : ""}`, `${nf(e.kwh, 2)} кВт·ц/т · ${nf(e.bph / 1000, 1)}k ш/ц`, `LI ${nf(e.LI, 2)} · вакуум ${nf(cfg().pv, 0)} кПа`]); }
  function drawBoard() {
    dirty = false; const a = A, c = cfg();
    bd.scr.set((g, W, H) => {
      g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H);
      const gx = 70, gy = 40, gw = 500, gh = 360, xm = 0.15, Tm = 105, sx = (x) => gx + x / xm * gw, sy = (T) => gy + gh - T / Tm * gh;
      txt(g, "h–x (Молльер) диаграмм", gx, 22, { f: F(22, 800), c: "#e2e8f0" });
      g.fillStyle = "#111827"; g.fillRect(gx, gy, gw, gh); g.save(); g.beginPath(); g.rect(gx, gy, gw, gh); g.clip();
      g.strokeStyle = "#334155"; g.lineWidth = 1; for (let h = 50; h <= 450; h += 50) { g.beginPath(); for (let x = 0; x <= xm; x += 0.005) { const T = (h - 2501 * x) / (1.006 + 1.86 * x); x ? g.lineTo(sx(x), sy(T)) : g.moveTo(sx(x), sy(T)); } g.stroke(); }
      for (const ph of [0.1, 0.2, 0.4, 0.6, 0.8, 1]) { g.strokeStyle = ph === 1 ? "#60a5fa" : "#1e40af"; g.lineWidth = ph === 1 ? 2.5 : 1.2; g.beginPath(); let f = true; for (let T = 0; T <= Tm; T += 1) { const x = xOf(T, ph); if (x > xm * 1.05) break; f ? g.moveTo(sx(x), sy(T)) : g.lineTo(sx(x), sy(T)); f = false; } g.stroke(); }
      const pt = (x, T, col, s) => { g.fillStyle = col; g.beginPath(); g.arc(sx(x), sy(T), 7, 0, TAU); g.fill(); txt(g, s, sx(x) + 10, sy(T) - 10, { f: F(18, 800), c: col }); };
      const xmix = a.x1, Tmix = a.Tm; g.setLineDash([8, 6]); g.strokeStyle = "#94a3b8"; g.lineWidth = 2; g.beginPath(); g.moveTo(sx(a.x0), sy(DRY.T0)); g.lineTo(sx(a.x2), sy(a.T2)); g.stroke(); g.setLineDash([]);
      g.strokeStyle = "#f97316"; g.lineWidth = 3; g.beginPath(); g.moveTo(sx(xmix), sy(Tmix)); g.lineTo(sx(a.x1), sy(c.T)); g.stroke();
      g.strokeStyle = "#22c55e"; g.beginPath(); g.moveTo(sx(a.x1), sy(c.T)); g.lineTo(sx(a.x2), sy(a.T2)); g.stroke();
      pt(a.x0, DRY.T0, "#e2e8f0", "0"); pt(xmix, Tmix, "#94a3b8", "M"); pt(a.x1, c.T, "#f97316", "1"); pt(a.x2, a.T2, "#22c55e", "2"); pt(xOf(a.Tw, 1), a.Tw, "#60a5fa", "t_w");
      g.restore(); g.strokeStyle = "#475569"; g.strokeRect(gx, gy, gw, gh);
      for (const v of [0, 0.05, 0.1, 0.15]) txt(g, String(v), sx(v), gy + gh + 16, { f: F(16, 700), c: "#94a3b8", a: "center" });
      for (const v of [0, 25, 50, 75, 100]) txt(g, String(v), gx - 8, sy(v), { f: F(16, 700), c: "#94a3b8", a: "right" });
      txt(g, "x, кг/кг", gx + gw - 4, gy + gh + 40, { f: F(17, 700), c: "#94a3b8", a: "right" }); txt(g, "T, °C", gx - 8, gy - 8, { f: F(16, 700), c: "#94a3b8", a: "right" });
      const X1 = 600, ln = (s, y, col, f) => txt(g, s, X1, y, { f: f || F(21, 700), c: col || "#e2e8f0" });
      ln(`Агаар 1: ${nf(c.T, 0)} °C, φ ${nf(a.ph1 * 100, 0)} %, x ${nf(a.x1 * 1000, 1)} г/кг`, 30, "#fdba74", F(22, 800));
      ln(`Нойтон термометр t_w = ${nf(a.Tw, 1)} °C · ΔT = ${nf(c.T - a.Tw, 1)} K`, 66, "#93c5fd");
      ln(`Хаягдал 2: ${nf(a.T2, 1)} °C · эргэлт r = ${nf(a.r * 100, 0)} %`, 100, "#86efac");
      ln(`Дулаан q = ${nf(a.q, 0)} кЖ/кг ус${a.lim ? " (x₁ < x₀!)" : ""}`, 134, a.q > 4500 ? "#f87171" : "#e2e8f0");
      if (Dz) { const xm2 = Dz.Xm * 100, kj = Dz.mw > 0 ? Dz.Ej / Dz.mw : NaN;
        ln(`t = ${nf(Dz.t / 3600, 1)} ц · X̄ = ${nf(xm2, 2)} % (эхэнд ${nf(Dz.X0 * 100, 1)})`, 184, "#e2e8f0", F(22, 800));
        ln(`X гадарга / төв: ${nf(Xa[NZ] * 100, 2)} / ${nf(Xa[0] * 100, 2)} %`, 218);
        ln(`Хурд ${nf(Dz.rate, 3)} кг/м²ц · Q ${nf(kj, 0)} кЖ/кг`, 252);
        ln(`Хагарлын эрсдэл CR = ${nf(Dz.cr, 2)} (max ${nf(Dz.crMax, 2)})`, 286, Dz.crMax > 1 ? "#f87171" : Dz.crMax > 0.8 ? "#fbbf24" : "#7dffb2");
        const w0 = 600, w1 = 1000, y0 = 310, y1 = 400; g.strokeStyle = "#334155"; g.strokeRect(w0, y0, w1 - w0, y1 - y0);
        const tm = Math.max(10, Dz.t / 3600), hs = Dz.hist; g.strokeStyle = "#fbbf24"; g.lineWidth = 2; g.beginPath(); hs.forEach((p, i) => { const xx = w0 + p[0] / tm * (w1 - w0), yy = y1 - p[1] / 26 * (y1 - y0); i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); }); g.stroke(); }
      else ln("Хатаалт эхлээгүй", 200, "#94a3b8");
    });
  }
  function setChart() {
    const cv = P.cv || "op", c = cfg(); X.plotClear();
    if (cv === "op") { const e = E, mx = Math.max(0.5, e.Qd * 3600 * 1.05); X.chartCfg({ x: "Q, м³/ц", y: "Δp, МПа", type: "line", xr: [0, +mx.toFixed(1)], yr: [0, 6], fit: false, lines: [], series: [{ n: "Шнек: Q_d − Q_p", c: "#2563eb" }, { n: "Мундштук (Б–Б)", c: "#e11d48" }, { n: "Ажлын цэг", c: "#0f172a" }] });
      const a = [], b = []; for (let i = 0; i <= 30; i++) { const q = e.Qd * i / 30; a.push([+(q * 3600).toFixed(2), +Math.min(6, (e.Qd - q) * e.mu / e.Cp / 1e6).toFixed(3)]); b.push([+(q * 3600).toFixed(2), +Math.min(6, e.dP(q)).toFixed(3)]); }
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, [[+(e.Q * 3600).toFixed(2), +e.p.toFixed(3)]]); }
    else if (cv === "pw") { X.chartCfg({ x: "Шаврын чийг w, %", y: "Δp, МПа · LI", type: "line", xr: [14, 26], yr: null, fit: false, lines: [{ x: c.w, n: "одоо", c: "#0f172a" }], series: [{ n: "Δp(w), МПа", c: "#e11d48" }, { n: "LI(w)", c: "#7c3aed" }, { n: "Q(w), м³/ц ÷ 10", c: "#16a34a" }] });
      const a = [], b = [], q = [], t = {}; for (let w = 14; w <= 26.001; w += 0.5) { extr(w, c.N, c.pv, DIE[c.die], cl, t); a.push([w, +t.p.toFixed(3)]); b.push([w, +t.LI.toFixed(3)]); q.push([w, +(t.Q * 360).toFixed(3)]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, q); }
    else if (cv === "dry") { X.chartCfg({ x: "t, ц", y: "X, % (хуурай массаар)", type: "line", xr: null, yr: [0, 27], fit: false, lines: [{ y: +(cl.Xc * 100).toFixed(1), n: "X_c (агшилт зогсох)", c: "#f59e0b" }, { y: 2, n: "зорилт 2 %", c: "#16a34a" }], series: [{ n: "Дундаж X̄", c: "#0891b2" }, { n: "Гадарга", c: "#e11d48" }, { n: "Төв", c: "#7c3aed" }] });
      if (Dz) { X.plotSet(0, Dz.hist.map((p) => [p[0], p[1]])); X.plotSet(1, Dz.hist.map((p) => [p[0], p[2] ?? p[1]])); X.plotSet(2, Dz.hist.map((p) => [p[0], p[3] ?? p[1]])); } }
    else { X.chartCfg({ x: "X̄, %", y: "Хатаалтын хурд, кг/(м²·ц)", type: "line", xr: null, yr: null, fit: false, lines: [], series: [{ n: "Кришерийн муруй", c: "#ea580c" }] }); if (Dz) X.plotSet(0, Dz.hist.filter((p) => p[4] != null).map((p) => [p[1], p[4]])); }
  }
  function rec() { const c = cfg(), e = E; X.row(["Шнек", `w ${nf(c.w, 1)} % · ${nf(c.N, 0)} мин⁻¹ · ${nf(c.pv, 0)} кПа · ${DIE[c.die].n}`, `Q ${nf(e.Q * 3600, 1)} м³/ц · Δp ${nf(e.p, 2)} МПа · ${nf(e.P, 0)} кВт · ${nf(e.kwh, 2)} кВт·ц/т`, `LI ${nf(e.LI, 2)} — ${liCls(e.LI)}${e.ovl ? " · хэт ачаалал" : ""}`]);
    recs.push({ k: "ext", Q: e.Q * 3600, P: e.P, LI: e.LI, pv: c.pv, ovl: e.ovl, stall: e.stall }); if (recs.length > 30) recs.shift(); X.step(0); if (e.LI < 0.5 && !e.ovl && e.Q * 3600 >= 14) X.step(1); }
  function verdict(show) {
    const ex = recs.filter((r) => r.k === "ext").pop(), dr2 = recs.filter((r) => r.k === "dry").pop(), it = [];
    if (!ex && !dr2) { if (show) X.note("Эхлээд горим бүртгэх эсвэл хатаалт хийнэ үү", true); return; }
    it.push([!!ex && ex.Q >= 14 && !ex.ovl && !ex.stall, ex ? `Пресс: Q = ${nf(ex.Q, 1)} м³/ц (≥ 14), P = ${nf(ex.P, 0)} кВт (≤ ${EX.Pr})` : "Прессийн горим бүртгээгүй"]);
    it.push([!!ex && ex.LI < 0.5 && ex.pv <= 20, ex ? `Чанар: LI = ${nf(ex.LI, 2)} (< 0.5), вакуум ${nf(ex.pv, 0)} кПа (≤ 20)` : "—"]);
    it.push([!!dr2 && dr2.ok, dr2 ? `Хатаалт: ${dr2.ok ? "хагаралгүй" : "хагарсан"} (CR max ${nf(dr2.cr, 2)} ≤ 1)` : "Хатаалтыг дуусгаагүй"]);
    it.push([!!dr2 && dr2.th <= 40, dr2 ? `Хатаалтын хугацаа ${nf(dr2.th, 1)} ц (≤ 40)` : "—"]);
    it.push([!!dr2 && dr2.kj <= 4500 && dr2.ok, dr2 ? `Дулааны хувийн зарцуулалт ${nf(dr2.kj, 0)} кЖ/кг ус (≤ 4500)` : "—"]);
    const sc = it.filter((x) => x[0]).length;
    X.result(`<b>Үнэлгээ ${sc}/5</b><br>` + it.map(([o, s]) => `${o ? "✅" : "❌"} ${s}`).join("<br>") + "<br><small>Шаврын рeологи, диффузийн коэффициент, хагарлын шалгуур — сургалтын утга.</small>"); if (sc === 5) X.step(5);
  }
  const I = {
    title: "Шнекэн вакуум пресс ба хатаах камер: бүтээмж, шахах даралт, давхаргажилт, h–x горим, хагарлын эрсдэл",
    goal: "Шнекийн <b>чирэх ба буцах урсгалын</b> тэнцвэр ба мундштукийн эсэргүүцлийн огтлолцлоор прессийн <b>бүтээмж Q, шахах даралт Δp, чадал, кВт·ц/т</b>-г тодорхойлж, <b>шаврын чийг, эргэлт, вакуум</b>ын нөлөөг судлан <b>давхаргажилтгүй</b> горим сонгох; хатаах камерын агаарын төлвийг <b>h–x диаграмм</b> дээр удирдаж (холих → халаах → адиабат хатаалт), тоосгоны <b>тогтмол ба буурах хурдны үе</b>, гадарга–төвийн <b>агшилтын градиент → хагарлын эрсдэл</b>, дулааны хувийн зарцуулалтыг үнэлэх.",
    kit: ["Хос голт хутгагч-тэжээгч", "Вакуум камер, усан цагирагт вакуум насос, вакуумметр", "Шнекэн пресс Ø 450 мм, 132 кВт, давтамж хувиргагч, толгойн манометр", "Мундштук 250 × 120 мм (цул / 18 нүхтэй)", "Олон утастай огтлогч, туузан конвейер", "Камерын хатаагч: халаагч, сэнс, эргэлтийн хаалт, T ба φ мэдрэгч", "Чийг хэмжих жин (хатаах арга)"],
    theory: "<p><b>Шнекийн бүтээмж:</b> Q = ψ·Q<sub>d</sub> − Q<sub>p</sub>, Q<sub>d</sub> = ½π²D²·h·n·sinφ·cosφ (чирэх урсгал, ψ — цилиндр дээр шаврын гулсалтын коэффициент), Q<sub>p</sub> = πD·h³·sin²φ·Δp/(12μ·L) (буцах урсгал, μ — шаврын илэрхий зуурамтгай чанар). <b>Мундштук</b> (Бенбоу–Бриджуотер): Δp = (σ₀ + αV)·ln(A₀/A) + (τ₀ + βV)·Π·L/A; V = Q/A. Ажлын цэг — хоёр шугамын огтлолцол. Чадал ≈ P₀ + Δp·Q/η + үрэлт; кВт·ц/т = P/ṁ.</p>" +
      "<p><b>Чийг ба вакуум:</b> σ₀, τ₀ чийг 1 %-иар буурахад ≈ 25 % өснө (хатуу хэвлэлт 14–16 % → 2.5–4 МПа, зөөлөн 22–26 % → &lt; 1 МПа). Вакуум (5–20 кПа) агаарыг ≈ 7 %-иас &lt; 1.5 % хүртэл бууруулж нягт, хуванцар чанарыг сайжруулна. <b>Давхаргажилт</b> (S хагарал): шнекийн үзүүр ба мундштук дахь хурдны жигд бус байдлаас үүснэ — хананы үрэлтийн хэсэг (τ₀ + βV)·Π·L/A их, эргэлт өндөр, агаар их бол ихсэнэ (LI — сургалтын индекс).</p>" +
      "<p><b>h–x диаграмм:</b> x = 0.622·p<sub>v</sub>/(p − p<sub>v</sub>), h = 1.006·T + x·(2501 + 1.86·T) кЖ/кг. Шинэ агаар 0 ба хаягдал 2-ыг холино (M), халаана (M → 1, x тогтмол), тоосгыг хатаахад адиабат (h ≈ const) 1 → 2. Дулааны хувийн зарцуулалт q = (h₁ − h₀)/(x₂ − x₀) (+ ханын алдагдал 15 %). Нойтон термометрийн t<sub>w</sub> — тогтмол хурдны үеийн гадаргын температур.</p>" +
      "<p><b>Тоосгоны хатаалт:</b> 1-D диффуз ∂X/∂t = ∂(D·∂X/∂z)/∂z, D = D₀·e<sup>−E/R(1/T − 1/293)</sup>·f(X); гадаргын урсгал ṁ = h<sub>c</sub>(T − t<sub>w</sub>)/r (тогтмол хурдны үе), гадарга X<sub>c,s</sub>-ээс хуурайшихад буурах хурдны үе (Кришерийн муруй). Агшилт X > X<sub>c</sub> үед л явагдана: Δε = β·(X<sub>төв</sub> − X<sub>гадарга</sub>); CR = Δε/ε<sub>зөвш</sub> &gt; 1 → хагарал. Иймээс эхэнд чийглэг, сэрүүн агаар (φ ≈ 80–85 %), X &lt; X<sub>c</sub> болсны дараа халуун, хуурай агаар.</p>",
    safety: "Шнек, хутгагч, огтлогчийн хамгаалалтын тор, яаралтай зогсоох олс ажиллагаатай байна; бөглөрлийг зөвхөн хөдөлгүүрийг тасалж, түгжиж (LOTO), вакуумыг тэглэж арилгана. Толгойн даралт 4 МПа-аас хэтэрвэл аюулгүйн шон тасарна — урд нь зогсохгүй. Огтлогчийн утас — зүсэгдэх аюул. Хатаах камерт 60 °C-аас дээш үед орохгүй, CO ба чийгийг хянана.",
    steps: ["Шаврын чийг, эргэлт, вакуумыг сонгож ажлын цэгийг тогтооно", "Давхаргажилтгүй, хэт ачаалалгүй горимыг бүртгэнэ", "Тоосгыг зүсэж давхаргажилтыг шалгана", "Хатаагчийн агаарын шатлалыг h–x-ээр тохируулна", "Хатаалтыг хагаралгүй дуусгана", "Дүгнэлт"],
    params: [
      { k: "w", n: "Шаврын чийг (хуурай массаар)", u: "%", min: 14, max: 26, step: 0.5, v: 19 },
      { k: "N", n: "Шнекийн эргэлт", u: "мин⁻¹", min: 10, max: 40, step: 1, v: 24 },
      { k: "pv", n: "Вакуум (үлдэгдэл даралт)", u: "кПа", min: 5, max: 100, step: 5, v: 15 },
      { k: "die", n: "Мундштук", opts: Object.entries(DIE).map(([k, d]) => [k, d.n]), v: "solid" },
      { k: "sch", n: "Хатаалтын удирдлага", opts: [["man", "Гар удирдлага"], ["auto", "Санал болгох хуваарь"]], v: "man" },
      { k: "T", n: "Хатаах агаарын T", u: "°C", min: 25, max: 100, step: 1, v: 35 },
      { k: "ph", n: "Агаарын харьцангуй чийг φ", u: "%", min: 5, max: 95, step: 1, v: 85 },
      { k: "va", n: "Агаарын хурд", u: "м/с", min: 0.5, max: 4, step: 0.1, v: 2 },
      { k: "spd", n: "Хатаалтын хурдасгал", u: "ц/с", min: 0.5, max: 8, step: 0.5, v: 2 },
      { k: "cv", n: "График", opts: [["op", "Ажлын цэг Q–Δp"], ["pw", "Даралт — чийг"], ["dry", "Хатаалтын муруй X(t)"], ["kr", "Хурд — чийг (Кришер)"]], v: "op" },
    ],
    actions: [{ k: "rec", n: "Горим бүртгэх", pri: true, icon: "rec" }, { k: "ext", n: "Шахалт зогсоох", icon: "pause" }, { k: "cut", n: "Тоосго зүсэж шалгах", icon: "check" }, { k: "dry", n: "Хатаалт эхлүүлэх", icon: "play" }, { k: "dnew", n: "Шинэ вагон", icon: "reset" }, { k: "chk", n: "Дүгнэх", icon: "check" }, { k: "new", n: "Шинэ шавар", icon: "reset" }],
    chart: { x: "Q, м³/ц", y: "Δp, МПа", type: "line", series: [{ n: "Шнек" }, { n: "Мундштук" }, { n: "Ажлын цэг" }] },
    cols: ["Хэсэг", "Горим", "Гол үр дүн", "Чанар"],
    view: { pos: [0.4, 7.6, 17.6], target: [-0.1, 2.5, 0] },
    reset() { ext = true; drun = false; X.act("ext", { n: "Шахалт зогсоох", icon: "pause" }); X.act("dry", { n: "Хатаалт эхлүүлэх", on: false }); genClay(); recs = []; lastCut = null; pos = cutT = 0; secs.forEach((s) => { s.on = false; s.m.visible = false; }); calcE(); newDry(); ov.show(false); setChart(); X.result(null); drawBoard(); drawHMI(); },
    onParam(k) {
      if (k === "spd") return; if (k === "cv") { setChart(); return; }
      if (k === "sch") { if (cfg().auto && Dz) applySched(); }
      if (k === "w" && Dz && Dz.t === 0) newDry();
      calcE(); if (["w", "N", "pv", "die"].includes(k)) { drawHMI(); X.step(0); } if (["T", "ph", "va"].includes(k)) X.step(3);
      if ((P.cv || "op") === "op" || (P.cv || "op") === "pw") setChart();
    },
    onAction(k) {
      if (k === "rec") rec();
      else if (k === "ext") { ext = !ext; X.act("ext", { n: ext ? "Шахалт зогсоох" : "Шахалт эхлүүлэх", icon: ext ? "pause" : "play" }); }
      else if (k === "cut") { const c = cfg(); lastCut = { LI: E.LI, ea: E.ea, die: c.die, cls: liCls(E.LI) }; drawCut(); ov.title(`Тоосгоны зүсэлт — ${DIE[c.die].n}`); ov.show(true); X.step(2);
        X.note(`Зүсэлт: LI = ${nf(E.LI, 2)} — ${liCls(E.LI)}`, E.LI >= 0.8); }
      else if (k === "dry") { if (Dz.done) { X.note("Вагон хатсан — «Шинэ вагон»", true); return; } drun = !drun; X.act("dry", { n: drun ? "Түр зогсоох" : "Үргэлжлүүлэх", on: drun }); if (drun) { X.step(3); if (cfg().auto) applySched(); } }
      else if (k === "dnew") { drun = false; X.act("dry", { n: "Хатаалт эхлүүлэх", on: false }); newDry(); setChart(); dirty = true; }
      else if (k === "chk") verdict(true);
      else if (k === "new") { seed = newSeed(); X.clearRows(); I.reset(); }
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05), c = cfg();
      if (drun && Dz && !Dz.done) { acc += st * c.spd * 3600; let n = 0; while (acc >= DRY.dt && n++ < 600) { dStep(DRY.dt); acc -= DRY.dt; if (Math.floor(Dz.t / 900) !== Math.floor((Dz.t - DRY.dt) / 900)) { Dz.Xm = Xmean(); if (c.auto) applySched(); if (Dz.hist.length < 600) Dz.hist.push([+(Dz.t / 3600).toFixed(2), +(Dz.Xm * 100).toFixed(2), +(Xa[NZ] * 100).toFixed(2), +(Xa[0] * 100).toFixed(2), +Dz.rate.toFixed(4)]); }
          if (Dz.Xm <= 0.02 || Dz.t > 120 * 3600) { Dz.Xm = Xmean(); if (Dz.Xm > 0.02) X.note(`120 ц-т X̄ = ${nf(Dz.Xm * 100, 1)} % — агаарын φ өндөр тул тэнцвэрийн чийгээс доош хатахгүй`, true); dryFinish(); break; } } if (n >= 600) acc = 0; dirty = true; }
      // пресс: шнек, багана, огтлогч
      const run = ext && !E.stall && !E.ovl; ang += (run ? c.N / 60 * TAU : 0) * st; aug.rotation.x = ang; pugS[0].rotation.x = ang * 1.6; pugS[1].rotation.x = -ang * 1.6;
      const vm = run ? E.V * 2 : 0; pos += vm * st; colT.offset.x = -pos / 2.5 * 3;
      vg.set(-(101.3 - c.pv)); pg.set(run ? E.p : 0);
      cutT += vm * st; if (cutT >= 1.0) { cutT -= 1.0; for (const s of secs) if (!s.on) { s.on = true; s.x = 3.85; s.m.visible = true; break; } }
      wireM.position.y = cutT < 0.15 ? lerp(2.7, 2.0, cutT / 0.15) : 2.7;
      for (const s of secs) if (s.on) { s.x += Math.max(vm, 0.25) * st; s.m.position.set(s.x, 2.2, 0); if (s.x > 4.6) { s.on = false; s.m.visible = false; } }
      // хатаагч: агаарын бөөмс ба тоосгоны өнгө
      const sp = drun ? c.va * 0.8 : 0.15; for (let i = 0; i < NAP; i++) { ap[i * 3] += sp * st; if (ap[i * 3] > 7.8) ap[i * 3] = 5.3; } apg.attributes.position.needsUpdate = true;
      fanA += (drun ? 12 : 2) * st; fanB.rotation.y = fanA;
      if (I._g(dt)) { if (Dz) { const xm = Dz.Xm, xs = Xa[NZ]; for (let i = 0; i < NBR; i++) { const lv = Math.floor(i / 15), u = clamp((lerp(xm, xs, 0.4) + (lv - 1.5) * 0.004 * (drun ? 1 : 0) - 0.02) / Math.max(0.05, Dz.X0 - 0.02), 0, 1); _c.copy(cD).lerp(cW, u); if (Dz.cracked && i % 7 === 0) _c.lerp(_cB, 0.35); bricks.setColorAt(i, _c); } if (bricks.instanceColor) bricks.instanceColor.needsUpdate = true; }
        apm.color.copy(_cA).lerp(_cB, clamp((c.T - 25) / 75, 0, 1));
        if (dirty) { drawBoard(); drawHMI(); if (drun && ((P.cv || "op") === "dry" || P.cv === "kr")) setChart(); } }
    },
    _g: gate(6),
    read() { const e = E, c = cfg(); return [["Q", `${nf(e.Q * 3600, 2)} м³/ц · ${nf(e.tph, 1)} т/ц`], ["Δp толгой", nf(e.p, 2), "МПа"], ["Чадал", nf(e.P, 0), "кВт"], ["Хувийн энерги", nf(e.kwh, 2), "кВт·ц/т"], ["Давхаргажилт LI", `${nf(e.LI, 2)} (${liCls(e.LI)})`],
      ["Агаар 1", `${nf(c.T, 0)} °C · ${nf(A.ph1 * 100, 0)} %`], ["t_w", nf(A.Tw, 1), "°C"], ["Тоосгоны X̄", Dz ? nf(Dz.Xm * 100, 2) : "—", "%"], ["CR (max)", Dz ? `${nf(Dz.cr, 2)} (${nf(Dz.crMax, 2)})` : "—"], ["Хатаалт", Dz ? nf(Dz.t / 3600, 1) : "—", "ц"]]; },
    busy: () => drun,
    snap: () => ({ seed, recs: recs.slice(-20).map((r) => (r.k === "ext" ? ["e", +r.Q.toFixed(2), +r.P.toFixed(1), +r.LI.toFixed(3), r.pv, r.ovl ? 1 : 0, r.stall ? 1 : 0] : ["d", +r.th.toFixed(2), +r.kj.toFixed(0), +r.cr.toFixed(3), r.ok ? 1 : 0])),
      dz: Dz ? { t: Math.round(Dz.t), X: Array.from(Xa, (v) => +v.toFixed(5)), mw: +Dz.mw.toFixed(5), ej: +Dz.Ej.toFixed(3), cm: +Dz.crMax.toFixed(3), ck: Dz.cracked ? 1 : 0, dn: Dz.done ? 1 : 0, x0: +Dz.X0.toFixed(4) } : null }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = (s.seed >>> 0) || seed;
      if (sd !== seed) { seed = sd; genClay(); calcE(); newDry(); }
      recs = []; if (Array.isArray(s.recs)) for (const a of s.recs.slice(-20)) { if (!Array.isArray(a)) continue; const v = a.map((x) => +x || 0);
        if (a[0] === "e" && a.length >= 7) recs.push({ k: "ext", Q: clamp(v[1], 0, 500), P: clamp(v[2], 0, 1000), LI: clamp(v[3], 0, 10), pv: clamp(v[4], 0, 101), ovl: !!v[5], stall: !!v[6] });
        else if (a[0] === "d" && a.length >= 5) recs.push({ k: "dry", th: clamp(v[1], 0, 500), kj: clamp(v[2], 0, 1e5), cr: clamp(v[3], 0, 100), ok: !!v[4] }); }
      const d = s.dz; if (d && typeof d === "object" && Array.isArray(d.X) && d.X.length === NZ + 1) { if (!Dz) newDry();
        d.X.forEach((v, i) => { Xa[i] = num(v, 0, 0.4, 0.1); }); Dz.t = num(d.t, 0, 1e7, 0); Dz.mw = num(d.mw, 0, 1e3, 0); Dz.Ej = num(d.ej, 0, 1e8, 0); Dz.crMax = num(d.cm, 0, 100, 0); Dz.cracked = !!d.ck; Dz.done = !!d.dn; Dz.X0 = num(d.x0, 0.1, 0.3, Dz.X0); Dz.Xm = Xmean();
        if (Dz.done && drun) { drun = false; X.act("dry", { n: "Хатаалт эхлүүлэх", on: false }); } }
      dirty = true;
    },
    dispose() { hg.dispose(); apg.dispose(); colT.dispose(); secT.dispose(); secG.dispose(); colM.dispose(); secM.dispose(); },
  };
  return I;
};

L.sim("bmm", (X, mode, sub) => (M[mode] || M.kiln)(X, sub));
})();
