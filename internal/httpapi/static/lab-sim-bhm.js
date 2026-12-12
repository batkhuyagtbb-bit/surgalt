/* surgalt.mn — лабораторийн хөдөлгүүр «bhm»: гүүрийн гидравлик, аэродинамик, үзлэг, мониторинг (их сургуулийн бакалаврын түвшин).
   scour — усны суваг (flume) дахь тулгуурын загвар: орон нутгийн угаагдлын хугацааны хөгжил (Мелвилл–Чью), тэнцвэрийн гүн
           (HEC-18 CSU ба Мелвилл–Колман), тунгалаг ус / хөдөлгөөнт ёроол, хэлбэр·налуу·бүлэг гадас, хад чулуун бэхэлгээ (HEC-23),
           хэв гажих 3D элсэн ёроол, тах хэлбэрийн эргүүлэг, d_s–t ба d_s/a–V/V_c график;
   wind  — салхин хонгил: пүршин түшлэгтэй хавтангийн хэсгийн загвар (босоо + мушгирах 2 чөлөөний зэрэг, RK4), эргүүлгийн салалт
           f = St·U/D, lock-in, Селбергийн флаттер (хайрцаг ба H хэлбэр), чөлөөт унтралтаар уналт ζ(U), утааны шугам, амплитуд–U;
   ndt   — бетон тулгуурын үзлэг: Шмидт алх (EN 12504-2 / ASTM C805), хэт авианы импульсийн хурд (EN 12504-4; BS 1881-203 цууралтын гүн),
           хамгаалах үе (BS 1881-204), хагас элементийн потенциал (ASTM C876), цууралтын өргөн; процедурын гэмтэл, 1–5 үнэлгээ;
   shm   — бүтээцийн мониторинг: 3 алгалтай тасралтгүй гүүрийн FEM (Жакобийн арга), модаль суперпозиц (нарийн ZOH шилжилт),
           хурдатгал/деформаци/температур/LVDT/WIM мэдрэгч, өөрийн FFT (Уэлч, ANPSD), оргил сонголт, MAC, температурын нөлөө,
           гэмтлийн хувилбар, сэрэмжлүүлгийн түвшин, тэнхлэгийн ачааллын гистограмм.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Кадр бүрд геометр/материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед л зурна. */
(() => {
"use strict";
const SG = window.SGLab; if (!SG) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, GRAV = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const smo = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const nfs = (v, d) => { const t = nf(Math.abs(v), d); return (v < 0 && +t !== 0 ? "−" : "") + t; };
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null;
// seg(mesh, a, b) — суурь нь y=0, өндөр нь 1 мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
function own(X, hex, o = {}) {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true; return m;
}
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false }); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// Хөдөлгөөнт шугам (кабель, утас): n цэгтэй THREE.Line — set(a, b, sag) нь байрлалыг шинэчилнэ (шинэ объектгүй)
function cable(X, n, hex, parent) {
  const P = new Float32Array(n * 3), geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(P, 3));
  const line = new T.Line(geo, new T.LineBasicMaterial({ color: X.col(hex) })); line.frustumCulled = false; (parent || X.g).add(line);
  return { line, set(a, b, sag = 0.4) { for (let i = 0; i < n; i++) { const t = i / (n - 1), s = 4 * t * (1 - t); P[i * 3] = lerp(a[0], b[0], t); P[i * 3 + 1] = lerp(a[1], b[1], t) - sag * s; P[i * 3 + 2] = lerp(a[2], b[2], t); } geo.attributes.position.needsUpdate = true; } };
}
// Нэгж өндөртэй (y 0…1) пүршний геометр — scale.y-аар уртыг өгнө
function springGeo(r, turns, tr) {
  const pts = [], n = turns * 16;
  pts.push(new T.Vector3(0, 0, 0), new T.Vector3(r, 0.04, 0));
  for (let i = 0; i <= n; i++) { const a = i / n * turns * TAU; pts.push(new T.Vector3(Math.cos(a) * r, 0.06 + 0.88 * i / n, Math.sin(a) * r)); }
  pts.push(new T.Vector3(0, 1, 0));
  return new T.TubeGeometry(new T.CatmullRomCurve3(pts), n + 8, tr, 6, false);
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px, w = 700) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, xl, yl, lines, fs, bg, grid, tc}) → {sx, sy}
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.2, b = o.b ?? fs * 2.4, t = o.t ?? 8, r = o.r ?? 10, pw = w - l - r, ph = h - t - b;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.1 || Math.abs(ya) * 0.1 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, sx = (v) => X0 + (v - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (v - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = o.bg || "#0b1220"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = o.grid || "rgba(148,163,184,.22)"; c.font = F(fs, 600);
  const xt = o.xt || ticks(xa, xb, o.nx || 5), yt = o.yt || ticks(ya, yb, o.ny || 3), tc = o.tc || "#94a3b8";
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = tc; c.fillText(String(v), X0 - 5, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = tc; c.fillText(String(v), xx, Y0 + ph + 3); }
  c.strokeStyle = "rgba(148,163,184,.6)"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#f43f5e"; c.lineWidth = 2; c.setLineDash([7, 5]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 5 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 3 : Y0 + 4 + (ln.row || 0) * fs * 0.95, { f: F(fs * 0.85, 700), c: ln.c || "#f43f5e", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top" });
  }
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#38bdf8"; c.lineWidth = s.w || 2.5; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let st = false; for (const p of s.pts) { if (!Number.isFinite(p[1])) { st = false; continue; } const X1 = sx(p[0]), Y1 = sy(p[1]); if (st) c.lineTo(X1, Y1); else { c.moveTo(X1, Y1); st = true; } } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { if (!Number.isFinite(p[1])) continue; c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  if (o.over) o.over(sx, sy, X0, Y0, pw, ph);
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.62, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs * 0.9, 700), c: tc, a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.55, { f: F(fs * 0.9, 700), c: tc, a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
// Радикс-2 FFT (байран дээр): re, im — Float64Array, урт 2^k
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -TAU / len, wr = Math.cos(a), wi = Math.sin(a), h = len >> 1;
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
      for (let k = 0; k < h; k++) { const ur = re[i + k], ui = im[i + k], xr = re[i + k + h] * cr - im[i + k + h] * ci, xi = re[i + k + h] * ci + im[i + k + h] * cr;
        re[i + k] = ur + xr; im[i + k] = ui + xi; re[i + k + h] = ur - xr; im[i + k + h] = ui - xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
  }
}
// Бөөрөнхий тэгш өнцөгтийн тэмдэгт зай (2D)
function sdBox(px, pz, hx, hz, r) { const qx = Math.abs(px) - hx + r, qz = Math.abs(pz) - hz + r; return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r; }

/* ======================= scour — тулгуурын орон нутгийн угаагдал ======================= */
const TANPHI = Math.tan(32 * D2R); // элсний байгалийн налуугийн өнцөг (усан доор) ≈ 32°
const SHP = {
  circ: { n: "Дугуй цилиндр", s: "дугуй", K1: 1.0, l: 1, Kr: 1.5 },
  sq: { n: "Дөрвөлжин (хурц өнцөгт, l/a = 1)", s: "дөрвөлжин", K1: 1.1, l: 1, Kr: 1.7 },
  rnose: { n: "Бөөрөнхий хамартай хана (l/a = 4)", s: "бөөрөнхий хамар", K1: 1.0, l: 4, Kr: 1.5 },
  grp: { n: "Бүлэг гадас (3 × Ø a, s = 3a)", s: "бүлэг гадас", K1: 1.0, l: 1, Kr: 1.5 },
};
// HEC-18: эгзэгтэй хурд V_c = K_u·y^(1/6)·D50^(1/3), K_u = 6.19 (SI)
const vcrit = (y, d50) => 6.19 * Math.pow(Math.max(y, 1e-3), 1 / 6) * Math.pow(Math.max(d50, 1e-5), 1 / 3);
// P: {sh, a, y, V, th (°), d50} — SI (м, м/с)
function scourCalc(P) {
  const S = SHP[P.sh] || SHP.circ, th = P.th * D2R, a = P.a, y = Math.max(0.01, P.y), V = Math.max(0.005, P.V), d = P.d50;
  const Fr = V / Math.sqrt(GRAV * y), Vc = vcrit(y, d), r = V / Vc;
  let ae = a, K1 = S.K1, K2 = 1, Ksp = 1, Km = 1, ap = a;
  if (P.sh === "grp") { const n = 3, s = 3 * a; ap = Math.min(n * a, a + (n - 1) * s * Math.abs(Math.sin(th))); Ksp = 1 - 4 / 3 * (1 - a / ap) * (1 - Math.pow(s / a, -0.6)); Km = 1 + 0.05 * (n - 1) * Math.abs(Math.cos(th)); ae = ap * Ksp * Km; K1 = 1; }
  else if (P.sh !== "circ") { K2 = Math.pow(Math.cos(th) + S.l * Math.sin(th), 0.65); if (P.th > 5) K1 = 1; }
  const K3 = 1.1;
  let Kw = 1; if (y / ae < 0.8 && ae / d > 50 && Fr < 1) Kw = Math.min(1, r < 1 ? 2.58 * Math.pow(y / ae, 0.34) * Math.pow(Fr, 0.65) : Math.pow(y / ae, 0.13) * Math.pow(Fr, 0.25));
  const lim = (Fr <= 0.8 ? 2.4 : 3.0) * ae * K2;
  const ysC = Math.min(2.0 * K1 * K2 * K3 * Kw * ae * Math.pow(y / ae, 0.35) * Math.pow(Fr, 0.43), lim);
  // Мелвилл–Колман (2000): d_se = K_yb·K_I·K_d·K_s·K_θ·K_G
  const Kyb = ae / y < 0.7 ? 2.4 * ae : ae / y <= 5 ? 2 * Math.sqrt(y * ae) : 4.5 * y;
  const KI = r <= 0.4 ? 0 : r < 0.55 ? 0.55 * (r - 0.4) / 0.15 : r <= 1 ? r : 1 - 0.12 * Math.sin(Math.PI * Math.min(1, (r - 1) / 2));
  const Kd = ae / d > 25 ? 1 : Math.max(0.2, 0.57 * Math.log10(2.24 * ae / d));
  const Ks = P.sh === "sq" && P.th <= 5 ? 1.1 : 1, Kth = P.sh === "grp" || P.sh === "circ" ? 1 : K2;
  const dse = Kyb * KI * Kd * Ks * Kth;
  const live = r > 1;
  // Мелвилл–Чью (1999): t_e (хоног) → цаг
  const te = r > 0.4 ? (y / ae > 6 ? 48.26 : 30.89 * Math.pow(y / ae, 0.25)) * (ae / V) * (Math.min(r, 1) - 0.4) * 24 : Infinity;
  const tau = 0.4 + 0.8 * ae / 0.06; // хөдөлгөөнт ёроолд тэнцвэрт хүрэх хугацааны тогтмол, ц
  const D50r = 0.692 * Math.pow(S.Kr * V, 2) / (1.65 * 2 * GRAV); // HEC-23 DG 11
  return { Fr, Vc, r, ae, ap, K1, K2, K3, Kw, Ksp, Km, ysC, lim, Kyb, KI, Kd, Ks, Kth, dse, live, te, tau, D50r };
}
const gMC = (t, te, r) => t <= 0 ? 0 : t >= te ? 1 : Math.exp(-0.03 * Math.pow(Math.abs(Math.log(t / te) / Math.max(r, 0.05)), 1.6));
const tMC = (g, te, r) => g <= 0 ? 0 : g >= 1 ? te : te * Math.exp(-Math.max(r, 0.05) * Math.pow(-Math.log(g) / 0.03, 0.625));

function SCOUR(X) {
  const p = X.p;
  const YF = 0.7, BED = 3.0, YS = YF + BED, YT = 7.2, HW = 2.2, XL = 7.2, XS = 5.4, NX = 88, NZ = 36;
  const steel = X.mat("#64748b", { m: 0.6, r: 0.38 }), steelD = X.mat("#334155", { m: 0.55, r: 0.45 }), paint = X.mat("#2563a8", { m: 0.25, r: 0.45 });
  /* ---------- суваг: рам, ёроол, шилэн хана ---------- */
  for (const z of [-HW - 0.2, HW + 0.2]) X.add(X.box(2 * XL + 1.6, 0.42, 0.26, steelD), 0, 0, z);
  for (const x of [-6.6, -3.3, 0, 3.3, 6.6]) X.add(X.box(0.22, 0.22, 2 * HW + 0.7, steelD), x, 0.2, 0);
  X.tag(X.add(X.box(2 * XL, YF - 0.42, 2 * HW + 0.5, steel), 0, 0.42, 0), "Хазайлгадаг сувгийн ган ёроол, рам");
  const glassM = new T.MeshStandardMaterial({ color: X.col("#eef6ff"), roughness: 0.05, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false, envMapIntensity: 0.4 });
  for (const s of [-1, 1]) {
    X.tag(X.add(X.box(2 * XL, YT - YF, 0.05, glassM), 0, YF, s * (HW + 0.025)), "Шилэн хана — ёроолын хэлбэр, угаагдлыг хажуугаас ажиглана");
    for (const x of [-XL, -3.6, 3.6, XL]) X.add(X.box(0.12, YT - YF + 0.12, 0.12, paint), x, YF - 0.06, s * (HW + 0.11));
    X.add(X.box(2 * XL + 0.3, 0.12, 0.2, steel), 0, YT, s * (HW + 0.11));
    X.add(X.box(2 * XL + 0.3, 0.18, 0.2, paint), 0, YF - 0.12, s * (HW + 0.11));
  }
  const ffM = X.mat("#8a8378", { r: 0.9 });
  for (const s of [-1, 1]) X.tag(X.add(X.box(XL - XS, BED, 2 * HW, ffM), s * (XS + XL) / 2, YF, 0), "Хатуу ёроол (барзгар гадаргуутай хавтан) — элсэн хэсгийн өмнө, ард");
  X.tag(X.add(X.box(1.0, 7.8, 2 * HW + 0.7, paint), -XL - 0.5, 0, 0), "Даралтын сав (оролт) — зөгийн сархинаган тэгшрүүлэгчтэй");
  { const [cv, c] = canvas(256, 256); c.fillStyle = "#cbd5e1"; c.fillRect(0, 0, 256, 256); c.strokeStyle = "#475569"; c.lineWidth = 3;
    for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) { const cx = i * 22 + (j % 2) * 11, cy = j * 19 + 8; c.beginPath(); for (let k = 0; k <= 6; k++) { const a = k * Math.PI / 3; c.lineTo(cx + 10 * Math.cos(a), cy + 10 * Math.sin(a)); } c.stroke(); }
    const hc = new T.Mesh(new T.PlaneGeometry(2 * HW, YT - YS), own(X, "#ffffff", { map: ctex(cv), r: 0.6 })); hc.rotation.y = Math.PI / 2; X.add(hc, -XL + 0.012, (YT + YS) / 2, 0); hc.rotation.y = Math.PI / 2; }
  X.tag(X.add(X.box(1.0, YS + 0.35, 2 * HW + 0.7, paint), XL + 0.5, 0, 0), "Гаралтын сав (ус буцах)");
  const gate = X.add(X.box(0.07, 1, 2 * HW - 0.04, X.mat("#94a3b8", { m: 0.5, r: 0.35 })), XL - 0.06, YS, 0); X.tag(gate, "Сүүлийн хаалт (tailgate) — урсгалын гүнийг тохируулна");
  const pipeM = X.mat("#475569", { m: 0.5, r: 0.4 });
  X.add(X.tube([[XL + 0.5, 0.32, -HW - 0.35], [XL + 0.5, 0.32, -3.15], [4.6, 0.32, -3.15]], 0.2, pipeM));
  X.add(X.tube([[2.6, 0.45, -3.15], [-XL - 0.5, 0.45, -3.15], [-XL - 0.5, 0.45, -HW - 0.35]], 0.2, pipeM));
  { const pg = new T.Group(); X.add(pg, 3.6, 0, -3.15);
    const base = X.box(2.2, 0.12, 0.9, steelD); pg.add(base);
    const mot = X.cyl(0.4, 0.4, 1.3, "#1d4ed8", { m: 0.35, r: 0.4 }); mot.rotation.z = Math.PI / 2; mot.position.set(1.05, 0.55, 0); pg.add(mot);
    const vol = X.cyl(0.5, 0.5, 0.42, "#1e3a8a", { m: 0.35, r: 0.4 }); vol.rotation.x = Math.PI / 2; vol.position.set(-0.7, 0.62, -0.21); pg.add(vol);
    X.tag(pg, "Эргэлтийн насос (100 л/с хүртэл, давтамжийн хувиргагчтай)"); }
  { const fm = X.cyl(0.3, 0.3, 0.7, "#0f766e", { m: 0.3, r: 0.4 }); fm.rotation.z = Math.PI / 2; X.add(fm, -2.2, 0.45, -3.15); fm.rotation.z = Math.PI / 2;
    const fb = X.box(0.5, 0.35, 0.4, "#134e4a"); X.add(fb, -2.55, 0.75, -3.15); X.tag(fm, "Цахилгаан соронзон зарцуулга хэмжигч (Q)"); }
  /* ---------- дэлгэц (тулгуур шон дээр) ---------- */
  X.add(X.cyl(0.07, 0.09, 7.8, steelD), -3.0, 0, -3.4);
  X.add(X.rbox(5.3, 2.8, 0.14, 0.05, "#111827"), -3.0, 7.6, -3.36);
  const scr = X.screen(5.0, 2.5, { px: 600, bg: "#07131f", fg: "#7dffb2", align: "left" }); X.add(scr.mesh, -3.0, 7.6 + 1.4, -3.28);
  X.tag(scr.mesh, "Хэмжилтийн дэлгэц: V, Q, y, Fr, V/V_c, t, d_s");
  /* ---------- шилэн дээрх шугам (0 = анхны ёроол) ---------- */
  { const [cv, c] = canvas(96, 1024); c.fillStyle = "rgba(255,251,235,.92)"; c.fillRect(0, 0, 96, 1024); c.fillStyle = "#111827"; c.strokeStyle = "#111827";
    const pxmm = 1024 / ((YT - YF) * 100), y0 = 1024 - (YS - YF) * 100 * pxmm;
    for (let mm = -300; mm <= 350; mm += 10) { const yy = y0 - mm * pxmm, maj = mm % 50 === 0; c.lineWidth = maj ? 2.5 : 1.2; c.beginPath(); c.moveTo(0, yy); c.lineTo(maj ? 40 : 22, yy); c.stroke(); if (maj && mm % 100 === 0) txt(c, String(mm), 92, yy, { f: F(24, 800), a: "right", c: mm === 0 ? "#dc2626" : "#111827" }); }
    const rl = new T.Mesh(new T.PlaneGeometry(0.42, YT - YF), basic(X, { map: ctex(cv), tr: true })); X.add(rl, -1.75, (YF + YT) / 2, HW + 0.06); X.tag(rl, "Хэмжүүрийн шугам, мм (0 — анхны ёроолын түвшин)"); }
  /* ---------- элсэн ёроол (хэв гажих тор) ---------- */
  const bgeo = new T.PlaneGeometry(2 * XS, 2 * HW, NX, NZ); bgeo.rotateX(-Math.PI / 2);
  const bpos = bgeo.attributes.position, nV = bpos.count, bcol = new Float32Array(nV * 3); bgeo.setAttribute("color", new T.BufferAttribute(bcol, 3));
  const bnz = new Float32Array(nV); { const r = rng(77); for (let i = 0; i < nV; i++) bnz[i] = r(); }
  const bed = X.add(new T.Mesh(bgeo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })), 0, 0, 0); bed.frustumCulled = false;
  X.tag(bed, "Элсэн ёроол (d₅₀ сонгосон, σ_g ≈ 1.3) — угаагдлын нүх, хуримтлал");
  const [sandCv, sc] = canvas(256, 256); { sc.fillStyle = "#cdb58a"; sc.fillRect(0, 0, 256, 256); const r = rng(5); for (let i = 0; i < 2600; i++) { const v = 150 + r() * 90 | 0; sc.fillStyle = `rgb(${v},${v * 0.86 | 0},${v * 0.62 | 0})`; sc.fillRect(r() * 256, r() * 256, 1 + r() * 2.5, 1 + r() * 2); } sc.fillStyle = "rgba(90,70,40,.18)"; for (let k = 0; k < 6; k++) sc.fillRect(0, 20 + k * 42 + r() * 8, 256, 2); }
  const sandT = ctex(sandCv); sandT.wrapS = sandT.wrapT = T.RepeatWrapping;
  const skM = own(X, "#ffffff", { map: sandT, r: 0.95, side: true });
  const skirts = [HW - 0.004, -HW + 0.004].map((z) => { const geo = new T.BufferGeometry(), P = new Float32Array((NX + 1) * 6), U = new Float32Array((NX + 1) * 4), I = [];
    for (let i = 0; i < NX; i++) { const k = i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    for (let i = 0; i <= NX; i++) { const x = -XS + 2 * XS * i / NX; P[i * 6] = x; P[i * 6 + 1] = YF; P[i * 6 + 2] = z; P[i * 6 + 3] = x; P[i * 6 + 5] = z; U[i * 4] = x / 2; U[i * 4 + 1] = YF / 2; U[i * 4 + 2] = x / 2; }
    geo.setAttribute("position", new T.BufferAttribute(P, 3)); geo.setAttribute("uv", new T.BufferAttribute(U, 2)); geo.setIndex(I);
    const m = X.add(new T.Mesh(geo, skM), 0, 0, 0); m.frustumCulled = false; m.userData.z = z; return m; });
  /* ---------- ус ---------- */
  const wM = own(X, "#3b8fd4", { op: 0.3, r: 0.06, m: 0.1 });
  const water = new T.Mesh(new T.PlaneGeometry(2 * XL, 2 * HW), wM); water.rotation.x = -Math.PI / 2; X.add(water, 0, YS + 1.5, 0); water.rotation.x = -Math.PI / 2;
  X.tag(water, "Усны гадаргуу");
  const wfront = X.add(new T.Mesh(new T.PlaneGeometry(2 * XL, 1), own(X, "#4a9ad8", { op: 0.16, r: 0.1 })), 0, 0, HW - 0.012);
  /* ---------- тулгуурын загвар ---------- */
  const pierG = new T.Group(); X.add(pierG, 0, 0, 0); X.tag(pierG, "Тулгуурын загвар (органик шил)");
  const pierM = X.mat("#e2e8f0", { r: 0.3 }), capM = X.mat("#94a3b8", { r: 0.4, m: 0.3 });
  let geo = { a: 0.6, c: 1, s: 0, sh: "circ", sp: 1.8, hx: 0.3, hz: 0.3 };
  function setGeo() { const a = p.a / 100, th = p.th * D2R, c = Math.cos(th), s = Math.sin(th);
    geo = { a, c, s, sh: p.sh, sp: 3 * a, hx: a / 2, hz: a / 2 };
    if (p.sh === "sq") geo.hx = geo.hz = a / 2 * (Math.abs(c) + Math.abs(s));
    else if (p.sh === "rnose") { geo.hx = 1.5 * a * Math.abs(c) + a / 2; geo.hz = 1.5 * a * Math.abs(s) + a / 2; }
    else if (p.sh === "grp") { geo.hx = 3 * a * Math.abs(c) + a / 2; geo.hz = 3 * a * Math.abs(s) + a / 2; } }
  function dist(x, z) {
    const G = geo, a = G.a;
    if (G.sh === "circ") return Math.hypot(x, z) - a / 2;
    const xl = x * G.c + z * G.s, zl = -x * G.s + z * G.c;
    if (G.sh === "sq") return sdBox(xl, zl, a / 2, a / 2, 0);
    if (G.sh === "rnose") return sdBox(xl, zl, 2 * a, a / 2, a / 2);
    let d = 1e9; for (let k = -1; k <= 1; k++) d = Math.min(d, Math.hypot(xl - k * G.sp, zl) - a / 2); return d;
  }
  function buildPier() {
    while (pierG.children.length) { const c = pierG.children[0]; pierG.remove(c); c.geometry?.dispose?.(); }
    const a = p.a / 100, H = 7.9 - YF, put = (m, x, y, z) => { pierG.add(m); m.position.set(x, y, z); return m; };
    if (p.sh === "circ") put(X.cyl(a / 2, a / 2, H, pierM, { seg: 32 }), 0, YF, 0);
    else if (p.sh === "sq") put(X.box(a, H, a, pierM), 0, YF, 0);
    else if (p.sh === "rnose") { put(X.box(3 * a, H, a, pierM), 0, YF, 0); for (const s of [-1, 1]) put(X.cyl(a / 2, a / 2, H, pierM, { seg: 24 }), s * 1.5 * a, YF, 0); }
    else { for (const k of [-1, 0, 1]) put(X.cyl(a / 2, a / 2, H - 0.4, pierM, { seg: 24 }), k * 3 * a, YF, 0); put(X.box(7.2 * a, 0.4, 1.6 * a, capM), 0, YF + H - 0.4, 0); }
    pierG.rotation.y = -p.th * D2R; shadow(pierG);
  }
  /* ---------- хад чулуун бэхэлгээ (InstancedMesh) ---------- */
  const NST = 360, stones = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), X.mat("#80848c", { r: 0.85, flat: true }), NST);
  stones.count = 0; stones.frustumCulled = false; X.add(stones, 0, 0, 0); X.tag(stones, "Хад чулуун бэхэлгээ (riprap) — тулгуурын нүүрнээс 2a хүртэл, зузаан 3·D₅₀");
  const SPx = new Float32Array(NST), SPz = new Float32Array(NST), SPs = new Float32Array(NST), SPq = []; let nSt = 0;
  const _m4 = new T.Matrix4(), _q = new T.Quaternion(), _v3 = new T.Vector3(), _s3 = new T.Vector3(), _e = new T.Euler();
  for (let i = 0; i < NST; i++) SPq.push(new T.Quaternion());
  function layStones() {
    nSt = 0; if (!p.rip) { stones.count = 0; return; }
    const a = geo.a, D = clamp(p.drip / 100, 0.03, 0.3), R = Math.max(geo.hx, geo.hz) + 2 * a + 0.15, r = rng(1000 + p.a * 13 + p.drip * 7 + p.th);
    let sp = D * 1.1;
    for (let pass = 0; pass < 6; pass++) { let cnt = 0; for (let x = -R; x <= R; x += sp) for (let z = -R; z <= R; z += sp) { const d = dist(x, z); if (d > 0.01 && d < 2 * a) cnt++; } if (cnt <= NST) break; sp *= Math.sqrt(cnt / (NST - 10)); }
    for (let x = -R; x <= R && nSt < NST; x += sp) for (let z = -R; z <= R && nSt < NST; z += sp) {
      const jx = x + (r() - 0.5) * sp * 0.5, jz = z + (r() - 0.5) * sp * 0.5, d = dist(jx, jz); if (!(d > 0.01 && d < 2 * a)) continue;
      SPx[nSt] = jx; SPz[nSt] = jz; SPs[nSt] = 0.5 * sp * (0.75 + 0.5 * r()); SPq[nSt].setFromEuler(_e.set(r() * 6, r() * 6, r() * 6)); nSt++; }
    stones.count = nSt;
  }
  /* ---------- хэмжих багаж: цэгэн хэмжигч, ADV ---------- */
  const pgG = new T.Group(); X.add(pgG, -0.6, YT + 0.12, 0);
  { const cb = X.box(0.32, 0.16, 2 * HW + 0.55, steel); pgG.add(cb); const hs = X.box(0.3, 1.25, 0.3, "#ca8a04", { m: 0.3, r: 0.4 }); hs.position.set(0, 0.16, 0); pgG.add(hs);
    const kn = X.cyl(0.12, 0.12, 0.16, "#111827"); kn.rotation.x = Math.PI / 2; kn.position.set(0, 0.9, 0.22); pgG.add(kn);
    const vt = X.text("Вернье 0.1 мм", { w: 0.95, size: 40, color: "#111827", bg: "#fde68a" }); vt.position.set(0, 0.62, 0.16); pgG.add(vt); }
  X.tag(pgG, "Цэгэн хэмжигч (point gauge, ±0.1 мм) — ёроолын түвшинг хэмжинэ");
  const rod = X.add(X.cyl(0.03, 0.03, 1, steel, { seg: 10 }), 0, 0, 0); X.tag(rod, "Цэгэн хэмжигчийн зүү");
  const advB = X.add(X.box(0.26, 0.14, 2 * HW + 0.55, steel), -3.9, YT + 0.12, 0);
  const advS = X.add(X.cyl(0.035, 0.035, 1, steelD, { seg: 10 }), 0, 0, 0);
  const advH = new T.Group(); X.add(advH, -3.9, 5, 0.9);
  { const hd = X.cyl(0.08, 0.08, 0.3, "#111827"); advH.add(hd); for (let k = 0; k < 3; k++) { const a = k * TAU / 3, arm = X.cyl(0.012, 0.012, 0.24, "#9ca3af"); arm.rotation.z = 0.6; arm.rotation.y = a; arm.position.set(Math.cos(a) * 0.05, -0.02, Math.sin(a) * 0.05); advH.add(arm); } }
  X.tag(advH, "ADV — акустик Доплер хурд хэмжигч (5 см-ийн эзэлхүүн)"); X.tag(advB, "ADV-ийн бэхэлгээ");
  /* ---------- урсгалын бөөм ба тах хэлбэрийн эргүүлэг ---------- */
  const NP = 220, pp = new Float32Array(NP * 3), pgeo = new T.BufferGeometry(); pgeo.setAttribute("position", new T.BufferAttribute(pp, 3));
  const pts = new T.Points(pgeo, new T.PointsMaterial({ color: X.col("#f8fafc"), size: 0.09, transparent: true, opacity: 0.85, depthWrite: false })); pts.frustumCulled = false; X.add(pts, 0, 0, 0);
  const NH = 44, hp = new Float32Array(NH * 3), hgeo = new T.BufferGeometry(); hgeo.setAttribute("position", new T.BufferAttribute(hp, 3));
  const hpts = new T.Points(hgeo, new T.PointsMaterial({ color: X.col("#fde047"), size: 0.08, transparent: true, opacity: 0.9, depthWrite: false })); hpts.frustumCulled = false; X.add(hpts, 0, 0, 0);
  const HS = new Float32Array(NH), HPh = new Float32Array(NH), HSd = new Int8Array(NH); { const r = rng(3); for (let i = 0; i < NH; i++) { HS[i] = r(); HPh[i] = r() * TAU; HSd[i] = r() < 0.5 ? -1 : 1; } }
  const prand = rng(11);
  const spawn = (i, x) => { pp[i * 3] = x ?? -XL + 0.05; pp[i * 3 + 1] = YS + 0.06 + prand() * (p.y / 100 - 0.12); pp[i * 3 + 2] = (prand() * 2 - 1) * (HW - 0.1); };
  /* ---------- шошго ---------- */
  const lbP = X.label("", [1.5, 8.35, 0]), lbF = X.label("", [-5.6, YT + 0.5, 0]), lbD = X.label("", [-2.6, YS - 0.2, HW + 0.1], { cls: "hot" });

  /* ======= төлөв ======= */
  let C = null, t = 0, ds = 0, run = false, dsF = 0, ring = 0, dune = 0, duneX = 0, lam = 3, eqHit = false, logs = [], eqPts = [], lastLog = -1, bedT = 0, bedDs = -1, pgT = -1, pgY = YT - 0.4, pgTo = YS, scrT = 0, mcT = 0, lastP = "";
  const P_ = () => ({ sh: p.sh, a: p.a / 1000, y: p.y / 1000, V: +p.V, th: +p.th, d50: +p.d50 / 1000 });
  function recalc() { C = scourCalc(P_()); }
  function face() { // тулгуурын нүүр дээрх гүн (нэгж) ба хаалтын захын угаагдал
    const raw = Math.min(ds * 10, BED - 0.15);
    if (!p.rip) return [raw, 0];
    const ratio = p.drip / 1000 / Math.max(1e-6, C.D50r), fail = clamp((1 - ratio) / 0.5, 0, 1);
    return [fail > 0 ? raw * (0.15 + 0.7 * fail) : 0, raw * 0.32 * (1 - fail)];
  }
  function bedY(x, z, d) {
    let y = YS;
    if (dsF > 0.003) {
      const R0 = dsF / TANPHI, dn = x <= 0 ? 0 : smo(x / (geo.hx + 1.2 * R0 + 0.05)), dsL = dsF * (1 - 0.45 * dn), R = R0 * (1 + 0.9 * dn) + 1e-3;
      if (d < R) y -= dsL * Math.pow(1 - Math.max(0, d) / R, 1.25);
      const mx = geo.hx + 1.6 * R0 + 0.4, sx = 0.8 * R0 + 0.35, sz = 0.6 * R0 + geo.hz + 0.25;
      y += 0.26 * dsF * Math.exp(-(((x - mx) / sx) ** 2) - ((z / sz) ** 2));
    }
    if (ring > 0.003) { const w = ring / TANPHI + 0.12, q = (d - 2 * geo.a) / w; if (q > -1 && q < 1) y -= ring * (1 - q * q) * (q < 0 ? 0.55 : 1); }
    if (dune > 0.002) y += dune * Math.sin(TAU * (x - duneX) / lam + 0.5 * Math.sin(z * 1.4)) * clamp(d / 0.4, 0, 1);
    return y;
  }
  const g22 = (v) => Math.pow(clamp(v, 0, 1), 2.2);
  function updBed() {
    const P = bpos.array;
    for (let i = 0; i < nV; i++) { const x = P[i * 3], z = P[i * 3 + 2], y = bedY(x, z, dist(x, z)); P[i * 3 + 1] = y;
      const dd = YS - y, dep = clamp(dd / 0.9, -0.6, 1), n = bnz[i] * 0.09 - 0.045; let r = 0.84 + n, gg = 0.74 + n, b = 0.55 + n;
      if (dep > 0) { r -= 0.3 * dep; gg -= 0.3 * dep; b -= 0.2 * dep; const band = (dd * 5) % 1; if (dd > 0.05 && (band < 0.1 || band > 0.95)) { r -= 0.12; gg -= 0.1; b -= 0.04; } } else { r += 0.1 * -dep; gg += 0.09 * -dep; b += 0.08 * -dep; }
      bcol[i * 3] = g22(r); bcol[i * 3 + 1] = g22(gg); bcol[i * 3 + 2] = g22(b); }
    bpos.needsUpdate = true; bgeo.attributes.color.needsUpdate = true; bgeo.computeVertexNormals();
    for (const m of skirts) { const A = m.geometry.attributes.position.array, U = m.geometry.attributes.uv.array, z = m.userData.z;
      for (let i = 0; i <= NX; i++) { const x = A[i * 6], y = bedY(x, z, dist(x, z)); A[i * 6 + 4] = y; U[i * 4 + 3] = y / 2; }
      m.geometry.attributes.position.needsUpdate = true; m.geometry.attributes.uv.needsUpdate = true; m.geometry.computeVertexNormals(); }
    for (let i = 0; i < nSt; i++) { const s = SPs[i], x = SPx[i], z = SPz[i], y = (dsF > 0.003 ? bedY(x, z, dist(x, z)) + 0.3 * s : YS - 0.12 * s);
      _v3.set(x, y, z); _s3.set(s, s * 0.75, s); _m4.compose(_v3, SPq[i], _s3); stones.setMatrixAt(i, _m4); }
    stones.instanceMatrix.needsUpdate = true; bedDs = dsF;
  }
  function placeWater() {
    const yw = YS + p.y / 100; water.position.y = yw; wfront.scale.y = yw - YF; wfront.position.y = (yw + YF) / 2;
    gate.scale.y = Math.max(0.05, yw - YS - 0.02); gate.rotation.z = 0.1;
    advH.position.y = YS + 0.42 * (p.y / 100); seg(advS, -3.9, advH.position.y + 0.15, 0.9, -3.9, YT + 0.2, 0.9);
  }
  function placeGauge() { const x = -geo.hx - 0.06; pgG.position.x = x; seg(rod, x, pgY, 0, x, YT + 1.7, 0); }
  function setTargets() { const [f] = face(); pgTo = bedY(-geo.hx - 0.06, 0, dist(-geo.hx - 0.06, 0)); return f; }
  function mcurve() { // Мелвилл–Чью загварын муруй (шинэ ёроол, одоогийн тохиргоо)
    const tmax = Math.max(2, t * 1.35), out = [];
    for (let i = 0; i <= 60; i++) { const tt = tmax * i / 60; let v; if (C.live) v = C.dse * (1 - Math.exp(-tt / C.tau)); else v = C.te < Infinity ? C.dse * gMC(tt, C.te, C.r) : 0; out.push([tt, Math.min(v, BED / 10 - 0.015) * 1000]); }
    return out;
  }
  function cfgChart() {
    if (p.chart === "v") X.chartCfg({ x: "Харьцангуй хурд V / V_c", y: "Тэнцвэрийн гүн d_se / a", type: "line", xr: [0, 3], yr: [0, 3.2], logy: false,
      series: [{ n: "Мелвилл–Колман (лаб.)", c: "#2563eb" }, { n: "HEC-18 CSU", c: "#e11d48" }, { n: "хэмжсэн (тэнцвэр)", c: "#16a34a" }], lines: [{ x: 1, n: "V = V_c", c: "#64748b" }] });
    else X.chartCfg({ x: "Хугацаа t, ц", y: "Угаагдлын гүн d_s, мм", type: "line", xr: undefined, yr: undefined, logy: false,
      series: [{ n: "хэмжсэн", c: "#2563eb" }, { n: "Мелвилл–Чью загвар", c: "#94a3b8" }], lines: chartLines() });
    replot();
  }
  function chartLines() { return [{ y: C.ysC * 1000, n: `HEC-18 CSU ${nf(C.ysC * 1000, 0)} мм`, c: "#e11d48" }, { y: Math.min(C.dse, BED / 10) * 1000, n: `d_se ${nf(C.dse * 1000, 0)} мм`, c: "#16a34a" }]; }
  let vcurve = null;
  function replot() {
    if (p.chart === "v") { if (vcurve) { X.plotSet(0, vcurve.a); X.plotSet(1, vcurve.b); } X.plotSet(2, eqPts.slice().sort((a, b) => a[0] - b[0])); }
    else { X.plotSet(0, logs); X.plotSet(1, mcurve()); }
  }
  function curves() {
    const P = P_(), a = [], b = [];
    for (let i = 0; i <= 52; i++) { const r = 0.2 + i * 0.05, V = r * vcrit(P.y, P.d50), c = scourCalc(Object.assign({}, P, { V })); a.push([r, c.dse / P.a]); b.push([r, c.ysC / P.a]); }
    vcurve = { a, b };
  }
  function regime() { return C.r <= 0.4 ? "угаагдал үүсэхгүй (V/V_c ≤ 0.4)" : C.live ? "хөдөлгөөнт ёроол (live-bed)" : "тунгалаг ус (clear-water)"; }
  function adv(dth) {
    if (dth <= 0) return;
    const tgt = Math.min(C.dse, BED / 10 - 0.015);
    if (!C.live) { if (C.te < Infinity && ds < tgt * 0.9995) { const g0 = clamp(ds / tgt, 0, 0.99999), ts = g0 <= 0 ? 0 : tMC(g0, C.te, C.r); ds = Math.max(ds, tgt * gMC(ts + dth, C.te, C.r)); } }
    else ds += (tgt - ds) * (1 - Math.exp(-dth / C.tau));
    t += dth;
  }
  function logPoint(force) { if (force || t - lastLog >= Math.max(0.01, 0.025 * t)) { lastLog = t; const [f] = face(); logs.push([+t.toPrecision(5), +(f * 100).toFixed(1)]); if (logs.length > 560) logs.splice(1, 2); if (p.chart !== "v") X.plotSet(0, logs); } }
  function eqNow() { return C.r > 0.4 && (C.live ? t > 3 * C.tau : ds >= 0.97 * Math.min(C.dse, BED / 10 - 0.015)); }
  function onEq() {
    if (eqHit || !eqNow()) return; eqHit = true; X.step(4);
    const [f] = face(), dm = f * 100, ratio = dm / Math.max(1e-6, C.ysC * 1000);
    X.result(`Тэнцвэрт хүрлээ (t = ${nf(t, 1)} ц, ${regime()}): хэмжсэн <b>d_se ≈ ${nf(dm, 0)} мм</b> (d_se/a = ${nf(dm / p.a, 2)}), Мелвилл–Колман ${nf(C.dse * 1000, 0)} мм, <b>HEC-18 CSU ${nf(C.ysC * 1000, 0)} мм</b> — харьцаа ${nf(ratio, 2)}. ${ratio < 1 ? "CSU тэгшитгэл нь зураг төслийн «бүрхүүл» тул лабораторийн утгаас их буюу аюулгүй талд гарав." : "Хэмжсэн гүн CSU-аас их: Fr-ээр масштабласан CSU нь жижиг загварт (Fr бага) тунгалаг усны оргил гүнийг дутуу үнэлдэг — HEC-18 (2012) ийм үед Шеппард–Мелвиллийн тэгшитгэлийг мөн санал болгодог; бодит гүүрт масштабын нөлөөг (a/d₅₀, Fr) тооцно."}${p.rip ? ` Хад чулуун бэхэлгээ: D₅₀ = ${p.drip} мм, шаардлагатай ${nf(C.D50r * 1000, 1)} мм (HEC-23) → ${p.drip / 1000 >= C.D50r ? "тогтвортой ✓" : "чулуу зөөгдөж эвдэрсэн ✗"}.` : ""}`);
  }
  function screenUpd() {
    const [f] = face(), Q = p.V * (2 * HW / 10) * (p.y / 1000) * 1000;
    const L = [`V = ${nf(+p.V, 2)} м/с   Q = ${nf(Q, 1)} л/с`, `y = ${p.y} мм   Fr = ${nf(C.Fr, 2)}`, `V/Vc = ${nf(C.r, 2)}  (Vc ${nf(C.Vc, 3)})`, `t = ${nf(t, t < 10 ? 2 : 1)} ц  ${run ? "▶ урсгал" : "■ зогссон"}`, `ds = ${nf(f * 100, 1)} мм  (ds/a ${nf(f * 100 / p.a, 2)})`];
    const s = L.join("|"); if (s !== lastP) { lastP = s; scr.set(L); }
  }
  function labels() {
    setL(lbP, `${SHP[p.sh].s}, a = ${p.a} мм${p.th ? `, θ = ${p.th}°` : ""}${p.rip ? ` · чулуу D₅₀ ${p.drip} мм` : ""}`);
    setL(lbF, run && C.r > 0 ? `Урсгал → V = ${nf(+p.V, 2)} м/с · V/V_c = ${nf(C.r, 2)}` : "Урсгал зогссон");
    const [f] = face(); setL(lbD, `d_s = ${nf(f * 100, 0)} мм${eqNow() ? " (тэнцвэр)" : ""}`); lbD.show(f > 0.02 || !!p.rip);
  }
  function rebuildAll() { recalc(); setGeo(); buildPier(); layStones(); placeWater(); [dsF, ring] = face(); placeGauge(); updBed(); labels(); screenUpd(); }
  function levelBed(keepRun) { t = 0; ds = 0; dsF = 0; ring = 0; eqHit = false; logs = [[0, 0]]; lastLog = 0; if (!keepRun) run = false; updBed(); cfgChart(); X.act("run", { n: run ? "Урсгал зогсоох" : "Урсгал нээх", on: run }); }

  const I = {
    title: "Тулгуурын орон нутгийн угаагдал: хугацааны хөгжил, тэнцвэрийн гүн, бэхэлгээ",
    goal: "Усны сувагт тулгуурын загварыг элсэн ёроолд суулгаж, урсгалын хурд V, гүн y, тулгуурын өргөн a, хэлбэр ба налуу θ-ээс хамааран <b>орон нутгийн угаагдлын гүн d<sub>s</sub></b> хугацаагаар хэрхэн хөгжиж тэнцвэрт хүрэхийг хэмжинэ; тунгалаг ус (V < V<sub>c</sub>) ба хөдөлгөөнт ёроолын (V > V<sub>c</sub>) горимыг ялгаж, хэмжсэн d<sub>se</sub>-г <b>HEC-18 CSU</b> тэгшитгэлтэй харьцуулан, <b>хад чулуун бэхэлгээг HEC-23</b>-аар сонгож шалгана.",
    kit: ["Хазайлгадаг усны суваг: туршилтын хэсэг 1.44 × 0.44 × 0.65 м, шилэн хана, эргэлтийн насос (≤ 100 л/с), Q хэмжигч", "Элсэн хэсэг 1.08 м, зузаан 0.30 м; кварцын элс d₅₀ = 0.45 / 0.8 / 1.6 мм, σ_g ≈ 1.3", "Тулгуурын загвар (органик шил): дугуй, дөрвөлжин, бөөрөнхий хамартай хана, 3 гадастай бүлэг; a = 20–100 мм", "Цэгэн хэмжигч (вернье 0.1 мм), ADV хурд хэмжигч, сүүлийн хаалт (гүн тохируулга)", "Хад чулуу (riprap) D₅₀ = 3–30 мм, ρ_s = 2650 кг/м³"],
    theory: `<p><b>Эгзэгтэй хурд</b> (HEC-18): V<sub>c</sub> = 6.19·y<sup>1/6</sup>·D<sub>50</sub><sup>1/3</sup> (м, м/с). V/V<sub>c</sub> ≤ 0.4 үед угаагдал эхлэхгүй; 0.4 < V/V<sub>c</sub> ≤ 1 — <b>тунгалаг ус</b> (нүх руу элс орж ирэхгүй, тэнцвэрт удаан хүрнэ); V/V<sub>c</sub> > 1 — <b>хөдөлгөөнт ёроол</b> (манхан дамжих тул гүн хэлбэлзэнэ, тэнцвэр хурдан).</p>
<p><b>HEC-18 CSU</b> (FHWA 2012): d<sub>s</sub> = 2.0·K<sub>1</sub>K<sub>2</sub>K<sub>3</sub>·a·(y/a)<sup>0.35</sup>·Fr<sup>0.43</sup>, Fr = V/√(gy); d<sub>s</sub>/a ≤ 2.4 (Fr ≤ 0.8) эсвэл 3.0. K<sub>1</sub> — хамрын хэлбэр (дөрвөлжин 1.1, дугуй/бөөрөнхий 1.0; θ > 5° бол 1.0), K<sub>2</sub> = (cosθ + (L/a)·sinθ)<sup>0.65</sup> — налуу, K<sub>3</sub> = 1.1 — ёроолын хэлбэр. Өргөн тулгуур (y/a < 0.8) — K<sub>w</sub>. Бүлэг гадас: a* = a<sub>proj</sub>·K<sub>sp</sub>·K<sub>m</sub>, K<sub>sp</sub> = 1 − 4/3·(1 − a/a<sub>proj</sub>)·(1 − (s/a)<sup>−0.6</sup>).</p>
<p><b>Мелвилл–Колман</b> (лабораторийн загвар): d<sub>se</sub> = K<sub>yb</sub>·K<sub>I</sub>·K<sub>d</sub>·K<sub>s</sub>·K<sub>θ</sub>; K<sub>yb</sub> = 2.4a (a/y < 0.7), 2√(ya) (0.7–5), 4.5y; K<sub>I</sub> = V/V<sub>c</sub> (тунгалаг ус), ≈ 0.9–1 (хөдөлгөөнт ёроол); K<sub>d</sub> = 0.57·lg(2.24a/d<sub>50</sub>) (a/d<sub>50</sub> < 25).</p>
<p><b>Хугацааны хөгжил</b> (Мелвилл–Чью 1999): d<sub>s</sub>(t)/d<sub>se</sub> = exp{−0.03·|(V<sub>c</sub>/V)·ln(t/t<sub>e</sub>)|<sup>1.6</sup>}, t<sub>e</sub> (хоног) = 30.89·(a/V)·(V/V<sub>c</sub> − 0.4)·(y/a)<sup>0.25</sup> (y/a ≤ 6). Нүхний налуу ≈ байгалийн налуугийн өнцөг φ ≈ 32°, ар талд хуримтлал үүснэ; угаагдлын шалтгаан — тулгуурын өмнөх доош чиглэсэн урсгал ба <b>тах хэлбэрийн эргүүлэг</b>.</p>
<p><b>Хад чулуун бэхэлгээ</b> (HEC-23 DG 11): D<sub>50</sub> = 0.692·(K·V)²/((S<sub>s</sub> − 1)·2g), K = 1.5 (дугуй хамар), 1.7 (тэгш өнцөгт); тулгуурын нүүрнээс 2a хүртэл, зузаан 3D<sub>50</sub>. Хангалтгүй хэмжээтэй чулуу зөөгдөж, угаагдал дахин хөгжинө.</p>`,
    safety: "Насосыг асаахын өмнө сувгийн хаалт, хоолойн холболтыг шалгаж, цахилгааныг газардуулсан (RCD) залгуурт залгана. Шилэн ханыг цохихгүй; сувгийг хазайлгах үед хүн доор нь байхгүй байна. Нойтон шал гулгамтгай — резин гутал өмсөнө. Элсийг тэгшлэхдээ насосыг унтраан, усыг аажмаар шавхана (ёроол эвдэрнэ).",
    steps: ["Ёроолыг тэгшилж, тулгуурын хэлбэр, өргөн a, налуу θ, элсний d₅₀-г сонго", "Хурд V, гүн y-г тохируулж V/V_c, Fr-ийг тооцоол (тунгалаг ус уу, хөдөлгөөнт ёроол уу)", "Урсгалыг нээж угаагдлын хөгжлийг хугацаагаар ажигла (тах хэлбэрийн эргүүлэг)", "Цэгэн хэмжигчээр тулгуурын нүүрэн дэх d_s-г хэмжиж бүртгэ", "Тэнцвэрийн d_se-г HEC-18 CSU ба Мелвилл–Колманы тооцоотой харьцуул", "Хэд хэдэн хурдаар давтаж d_s/a – V/V_c муруйг байгуул", "Хад чулуун бэхэлгээг HEC-23-аар сонгож тогтворжилтыг шалга"],
    params: [
      { k: "sh", n: "Тулгуурын хэлбэр", opts: Object.keys(SHP).map((k) => [k, SHP[k].n]), v: "circ" },
      { k: "a", n: "Тулгуурын өргөн a", u: "мм", min: 20, max: 100, step: 5, v: 60 },
      { k: "th", n: "Урсгалтай үүсгэх налуу θ", u: "°", min: 0, max: 45, step: 5, v: 0 },
      { k: "V", n: "Урсгалын дундаж хурд V", u: "м/с", min: 0.1, max: 0.7, step: 0.01, v: 0.32 },
      { k: "y", n: "Урсгалын гүн y", u: "мм", min: 50, max: 300, step: 10, v: 150 },
      { k: "d50", n: "Элсний дундаж ширхэг d₅₀", opts: [["0.45", "0.45 мм — нарийн элс"], ["0.8", "0.8 мм — дунд элс"], ["1.6", "1.6 мм — бүдүүн элс"]], v: "0.8" },
      { k: "rip", n: "Хад чулуун бэхэлгээ (riprap) байрлуулах", bool: true, v: false },
      { k: "drip", n: "Чулууны дундаж хэмжээ D₅₀", u: "мм", min: 3, max: 30, step: 1, v: 12 },
      { k: "spd", n: "Хугацааны хурдасгал", opts: [["900", "×900 (1 с = 15 мин)"], ["3600", "×3600 (1 с = 1 ц)"], ["14400", "×14400 (1 с = 4 ц)"]], v: "3600" },
      { k: "chart", n: "График", opts: [["t", "d_s — хугацаа t"], ["v", "d_se/a — V/V_c (HEC-18 ба лаб.)"]], v: "t" },
    ],
    actions: [{ k: "run", n: "Урсгал нээх", icon: "play", pri: true }, { k: "level", n: "Ёроолыг тэгшлэх (шинэ туршилт)", icon: "reset" }, { k: "ff", n: "Тэнцвэр хүртэл гүйлгэх", icon: "zap" }, { k: "meas", n: "Цэгэн хэмжигчээр хэмжих", icon: "search" }, { k: "curve", n: "d_s/a – V/V_c муруй байгуулах", icon: "board" }],
    chart: { x: "Хугацаа t, ц", y: "Угаагдлын гүн d_s, мм", type: "line", series: [{ n: "хэмжсэн", c: "#2563eb" }, { n: "Мелвилл–Чью загвар", c: "#94a3b8" }] },
    cols: ["Хэлбэр, θ", "a, мм", "y, мм", "V, м/с", "V/V_c", "t, ц", "d_s, мм", "HEC-18, мм", "Тэмдэглэл"],
    view: { pos: [8.6, 17.6, 20.6], target: [1.0, 3.5, -0.3] },
    reset() { run = false; vcurve = null; eqPts = []; X.clearRows(); X.result(null); for (let i = 0; i < NP; i++) spawn(i, -XL + prand() * 2 * XL); rebuildAll(); levelBed(false); },
    onParam(k) {
      if (k === "chart") { cfgChart(); return; }
      if (k === "spd") return;
      const prevLive = C.live; recalc();
      if (k === "sh" || k === "a" || k === "th") { setGeo(); buildPier(); layStones(); X.step(0); if (t > 0) { levelBed(run); X.note("Тулгуур өөрчлөгдсөн тул ёроолыг тэгшиллээ"); } }
      if (k === "rip" || k === "drip") { layStones(); if (k === "rip") { if (t > 0) levelBed(run); X.note(p.rip ? "Ёроолыг тэгшилж хад чулуун бэхэлгээ байрлууллаа" : "Бэхэлгээг авч ёроолыг тэгшиллээ"); } X.step(6); }
      if (k === "d50" && t > 0) { levelBed(run); X.note("Элс солигдсон тул ёроолыг шинээр тэгшиллээ"); }
      if (k === "V" || k === "y") { X.step(1); eqHit = false; if (prevLive !== C.live) X.note(C.live ? "V > V_c — хөдөлгөөнт ёроолын горим (манхан үүснэ)" : "V < V_c — тунгалаг усны горим"); }
      placeWater(); [dsF, ring] = face(); placeGauge(); updBed(); X.chartCfg({ lines: p.chart === "v" ? [{ x: 1, n: "V = V_c", c: "#64748b" }] : chartLines() }); if (p.chart !== "v") X.plotSet(1, mcurve()); labels(); screenUpd();
    },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { n: run ? "Урсгал зогсоох" : "Урсгал нээх", on: run }); if (run) { X.step(2); if (C.r <= 0.4) X.note("V/V_c ≤ 0.4 — тулгуурын дэргэд угаагдал эхлэхгүй"); } return; }
      if (k === "level") { levelBed(run); X.step(0); X.result(null); return; }
      if (k === "ff") {
        if (C.r <= 0.4) { X.note("V/V_c ≤ 0.4 — угаагдал үүсэхгүй, хурдаа нэмнэ үү", true); return; }
        const tEnd = C.live ? t + 4 * C.tau : Math.max(t, C.te); const t0 = Math.max(t, 0.01);
        for (let i = 1; i <= 40; i++) { const tt = t0 * Math.pow(tEnd / t0, i / 40); adv(tt - t); logPoint(true); }
        run = true; X.act("run", { n: "Урсгал зогсоох", on: true }); X.step(2); [dsF, ring] = face(); updBed(); replot(); onEq(); return;
      }
      if (k === "meas") {
        if (t <= 0) { X.note("Эхлээд урсгалыг нээнэ үү", true); return; }
        const [f] = face(), dm = Math.max(0, f * 100 + X.noise(0.6)); pgT = 0; setTargets();
        X.row([`${SHP[p.sh].s}${p.th ? ", " + p.th + "°" : ""}`, String(p.a), String(p.y), nf(+p.V, 2), nf(C.r, 2), nf(t, t < 10 ? 2 : 1), nf(dm, 1), nf(C.ysC * 1000, 0), (eqNow() ? "тэнцвэр" : "хөгжиж буй") + (p.rip ? ", чулуу " + p.drip + " мм" : "") + (C.live ? ", live-bed" : "")]);
        X.step(3); if (eqNow()) { eqPts = eqPts.filter((q) => Math.abs(q[0] - C.r) > 0.02); eqPts.push([+C.r.toFixed(3), +(dm / p.a).toFixed(3)]); X.step(4); if (eqPts.length >= 3) X.step(5); if (p.chart === "v") replot(); }
        if (p.rip) X.step(6); return;
      }
      if (k === "curve") { curves(); X.setParam("chart", "v"); cfgChart(); X.step(5); const P = P_();
        X.result(`Тогтмол a = ${p.a} мм, y = ${p.y} мм, d₅₀ = ${p.d50} мм үед V/V_c-ээс хамаарсан d_se/a: тунгалаг усанд шугаман өсөж <b>V/V_c = 1</b> дээр дээд утгандаа (≈ ${nf(scourCalc(Object.assign({}, P, { V: vcrit(P.y, P.d50) })).dse / P.a, 2)}) хүрнэ, хөдөлгөөнт ёроолд манхны нөлөөгөөр бага зэрэг буурч дахин өснө. HEC-18 CSU нь V/V_c-ийг шууд агуулахгүй (Fr-ээр) — зураг төслийн бүрхүүл муруй. Ногоон цэг — таны хэмжсэн тэнцвэрийн утгууд (${eqPts.length}).`); return; }
    },
    tick(dt, tt) {
      const yw = YS + p.y / 100;
      if (run) { adv(dt * (+p.spd) / 3600); logPoint(false); onEq(); }
      const [f, rg] = face(); dsF = f; ring = rg;
      // манхан (хөдөлгөөнт ёроол)
      const dA = run && C.live ? 0.07 * (p.y / 100) * Math.min(1, (C.r - 1) * 3) * clamp(1.9 - 0.45 * C.r, 0.15, 1) : 0;
      if (Math.abs(dA - dune) > 1e-4) dune = lerp(dune, dA, Math.min(1, dt * 2)); lam = 4 * p.y / 100 + 1.2; if (run && C.live) duneX += dt * Math.min(0.55, 0.15 + 0.4 * (C.r - 1));
      bedT += dt; if ((Math.abs(dsF - bedDs) > 0.004 && bedT > 0.12) || (dune > 0.002 && bedT > 0.1)) { bedT = 0; updBed(); }
      // урсгалын бөөм
      const flow = run && p.V > 0; pts.visible = flow;
      if (flow) {
        const dep = yw - YS, U = p.V * 10, Rp = Math.max(geo.hz, 0.12) + 0.06, Rp2 = Rp * Rp, fsh = 0.2 * p.V / Math.max(0.01, p.a / 1000), dts = Math.min(dt, 0.05);
        for (let i = 0; i < NP; i++) { const k = i * 3; let x = pp[k], y = pp[k + 1], z = pp[k + 2];
          const eta = clamp((y - YS) / dep, 0.03, 1), u = U * 1.14 * Math.pow(eta, 1 / 7);
          let r2 = x * x + z * z; if (r2 < Rp2) { const r = Math.sqrt(r2) || 1e-3; x *= Rp / r; z *= Rp / r; r2 = Rp2; }
          const q = Rp2 / (r2 * r2); let ux = u * (1 - q * (x * x - z * z)), uz = -u * 2 * q * x * z, uy = 0;
          if (x < 0 && r2 < 6 * Rp2) uy = -0.55 * u * Rp2 / r2 * (1.1 - eta);
          if (x > 0 && Math.abs(z) < 2.5 * Rp) uz += 0.55 * u * Math.sin(TAU * fsh * tt - x * 2.2) * Math.exp(-x / (8 * Rp));
          x += ux * dts; z += uz * dts; y += uy * dts;
          const yb = (r2 < (Rp + dsF / TANPHI) ** 2 ? YS - dsF * 0.7 : YS) + 0.04;
          if (x > XL - 0.08 || !Number.isFinite(x)) { spawn(i); continue; }
          pp[k] = x; pp[k + 1] = clamp(y, yb, yw - 0.03); pp[k + 2] = clamp(z, -HW + 0.06, HW - 0.06); }
        pgeo.attributes.position.needsUpdate = true;
      }
      // тах хэлбэрийн эргүүлэг (нүхэн дотор)
      const hv = flow && C.r > 0.4 && dsF > 0.04; hpts.visible = hv;
      if (hv) {
        const Rh = Math.max(geo.hz, geo.hx) * 0.95 + 0.12 + 0.3 * dsF / TANPHI, yh = YS - 0.5 * dsF + 0.1, rc = 0.08 + 0.06 * dsF, Ll = 2.2 * Rh, sp = p.V * 1.4;
        for (let i = 0; i < NH; i++) { HS[i] += dt * sp / (Math.PI * Rh / 2 + Ll) * 1.2; HPh[i] += dt * (5 + 8 * p.V); if (HS[i] > 1) { HS[i] = 0; HSd[i] = -HSd[i]; }
          const s = HS[i], sd = HSd[i]; let px, pz, rx, rz;
          if (s < 0.5) { const b = sd * s / 0.5 * Math.PI / 2; px = -Rh * Math.cos(b); pz = Rh * Math.sin(b); rx = -Math.cos(b); rz = Math.sin(b); }
          else { px = (s - 0.5) / 0.5 * Ll; pz = sd * Rh; rx = 0; rz = sd; }
          const ph = HPh[i]; hp[i * 3] = px + rx * rc * Math.cos(ph); hp[i * 3 + 1] = yh + rc * Math.sin(ph) * 1.3; hp[i * 3 + 2] = clamp(pz + rz * rc * Math.cos(ph), -HW + 0.05, HW - 0.05); }
        hgeo.attributes.position.needsUpdate = true;
      }
      // цэгэн хэмжигч
      if (pgT >= 0) { pgT += dt; const fdn = pgT < 0.7 ? smo(pgT / 0.7) : pgT < 1.3 ? 1 : 1 - smo((pgT - 1.3) / 0.7); setTargets(); pgY = lerp(YT - 0.4, pgTo + 0.01, fdn); if (pgT > 2.0) { pgT = -1; pgY = YT - 0.4; } placeGauge(); }
      water.material.opacity = 0.28 + 0.03 * Math.sin(tt * 2.1);
      scrT += dt; if (scrT > 0.25) { scrT = 0; screenUpd(); labels(); }
      mcT += dt; if (run && p.chart !== "v" && mcT > 1.5) { mcT = 0; X.plotSet(1, mcurve()); }
    },
    read() {
      const [f] = face(), Q = p.V * (2 * HW / 10) * (p.y / 1000) * 1000;
      return [["Урсгалын хурд V", nf(+p.V, 2), "м/с"], ["Зарцуулга Q = V·B·y", nf(Q, 1), "л/с"], ["Фрудын тоо Fr", nf(C.Fr, 3)], ["Эгзэгтэй хурд V_c (HEC-18)", nf(C.Vc, 3), "м/с"],
        ["V / V_c", `${nf(C.r, 2)} — ${regime()}`], ["Хугацаа t", nf(t, t < 10 ? 2 : 1), "ц"], ["Угаагдлын гүн d_s (одоо)", nf(f * 100, 1), "мм"],
        ["d_se Мелвилл–Колман", nf(C.dse * 1000, 0), "мм"], ["d_s HEC-18 CSU", `${nf(C.ysC * 1000, 0)} (K₁ ${nf(C.K1, 2)} · K₂ ${nf(C.K2, 2)} · K₃ ${nf(C.K3, 1)}${C.Kw < 1 ? " · K_w " + nf(C.Kw, 2) : ""})`, "мм"],
        ["Тооцооны өргөн a*", nf(C.ae * 1000, 1), "мм"], ["t_e (тэнцвэрт хүрэх)", C.live ? `≈ ${nf(3 * C.tau, 1)} (хөдөлгөөнт ёроол)` : C.te < Infinity ? nf(C.te, 0) : "∞", "ц"],
        ["Чулууны D₅₀ шаардлагатай (HEC-23)", nf(C.D50r * 1000, 1), "мм"]];
    },
    busy: () => (run && !eqNow()) || pgT >= 0,
    snap: () => ({ t: +t.toFixed(4), ds: +ds.toFixed(5), run, eq: eqPts, lg: logs.slice(-200) }),
    load(s) { if (!s) return; t = fin(+s.t); ds = clamp(fin(+s.ds), 0, 0.3); run = !!s.run; if (Array.isArray(s.eq)) eqPts = s.eq; if (Array.isArray(s.lg)) logs = s.lg; recalc(); eqHit = eqNow(); [dsF, ring] = face(); updBed(); replot(); X.act("run", { n: run ? "Урсгал зогсоох" : "Урсгал нээх", on: run }); labels(); screenUpd(); },
  };
  return I;
}

/* ======================= wind — салхин хонгил, хэсгийн загвар ======================= */
// D — өндөр (м), St — Струхалын тоо (D-ээр), Cl — эргүүлгийн өргөх хүчний коэфф. (lock-in), CLa/CMa — dC/dα, eta — Клёппел–Тиле засвар (U_f/U_Селберг),
// nfl — аэродинамик уналтын зэрэг (ζ_ae ∝ (U/U_fl)^n), kap — мушгиралтын давтамжийн аэродинамик бууралт
const SEC = {
  box: { n: "Урсгалд тохирсон хайрцаг (B/D = 8)", s: "хайрцаг", D: 0.030, St: 0.16, Cl: 0.6, CLa: 5.0, CMa: 1.1, eta: 0.92, nfl: 8, kap: 0.22 },
  H: { n: "Блаф H хэлбэр (B/D = 5, Такомагийн төрөл)", s: "H хэлбэр", D: 0.048, St: 0.115, Cl: 1.1, CLa: 1.6, CMa: 1.8, eta: 0.38, nfl: 3, kap: 0.06 },
};
const WB = 0.24, WM = 1.8, WRG = 0.3 * WB, RHO = 1.05, NU = 1.7e-5, ZREF = 0.005; // B (м), m (кг/м), эргэлтийн радиус r (м), ρ (УБ, 1350 м), ν
const selberg = (fa, fh) => 3.71 * fa * WB * Math.sqrt((WM * WRG / (RHO * WB ** 3)) * Math.max(0.01, 1 - (fh / fa) ** 2));

function WIND(X) {
  const p = X.p;
  const YC = 3.6, HZ = 2.3, HY = 2.2, X0 = -3.0, X1 = 2.6, XM = -0.6, ZS = 1.3, EXA = 8, EXAa = 2;
  const alu = X.mat("#cbd5e1", { m: 0.6, r: 0.3 }), steelD = X.mat("#334155", { m: 0.55, r: 0.45 }), steel = X.mat("#64748b", { m: 0.6, r: 0.38 });
  const fib = own(X, "#e2e8f0", { r: 0.5, side: true });
  /* ---------- хонгилын бүтэц ---------- */
  function loft(xs, hz, hy, m) {
    const P = [], I = [], n = xs.length;
    for (let f = 0; f < 4; f++) { const base = P.length / 3;
      for (let i = 0; i < n; i++) { const c = [[hz[i], hy[i]], [-hz[i], hy[i]], [-hz[i], -hy[i]], [hz[i], -hy[i]]], A = c[f], B = c[(f + 1) % 4]; P.push(xs[i], YC + A[1], A[0], xs[i], YC + B[1], B[0]); }
      for (let i = 0; i < n - 1; i++) { const k = base + i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals();
    return X.add(new T.Mesh(geo, m), 0, 0, 0);
  }
  { const xs = [], hz = [], hy = []; for (let i = 0; i <= 16; i++) { const s = i / 16, f = 10 * s ** 3 - 15 * s ** 4 + 6 * s ** 5; xs.push(lerp(-7.5, X0, s)); hz.push(lerp(3.4, HZ + 0.06, f)); hy.push(lerp(3.15, HY + 0.06, f)); }
    X.tag(loft(xs, hz, hy, fib), "Агшилтын хэсэг (5-р зэргийн муруй, агшилтын харьцаа ≈ 4) — урсгалыг жигдрүүлж хурдасгана");
    for (const [a, b, c, d] of [[3.5, 0.14, -7.5, 3.3], [-3.5, 0.14, -7.5, 3.3]]) X.add(X.box(0.16, 6.5, 0.14, alu), c, YC - 3.25, a);
    X.add(X.box(0.16, 0.14, 7.0, alu), -7.5, YC + 3.2, 0); X.add(X.box(0.16, 0.14, 7.0, alu), -7.5, YC - 3.3, 0);
    const [cv, c] = canvas(256, 256); c.fillStyle = "#94a3b8"; c.fillRect(0, 0, 256, 256); c.strokeStyle = "#334155"; c.lineWidth = 2.5;
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const cx = i * 17 + (j % 2) * 8.5, cy = j * 15 + 6; c.beginPath(); for (let k = 0; k <= 6; k++) { const a = k * Math.PI / 3; c.lineTo(cx + 8 * Math.cos(a), cy + 8 * Math.sin(a)); } c.stroke(); }
    const hc = new T.Mesh(new T.PlaneGeometry(6.8, 6.3), own(X, "#ffffff", { map: ctex(cv), r: 0.7, side: true })); hc.rotation.y = -Math.PI / 2; X.add(hc, -7.45, YC, 0); X.tag(hc, "Зөгийн сархинаган тор ба тор шүүр (турбулентыг бууруулна)"); }
  { const xs = [], hz = [], hy = []; for (let i = 0; i <= 4; i++) { const s = i / 4; xs.push(lerp(X1, 6.0, s)); hz.push(lerp(HZ + 0.06, 2.72, s)); hy.push(lerp(HY + 0.06, 2.62, s)); }
    X.tag(loft(xs, hz, hy, fib), "Диффузор (тэлэлтийн өнцөг < 7°)"); }
  const fanH = X.cyl(2.75, 2.75, 1.7, own(X, "#cbd5e1", { m: 0.5, r: 0.35, side: true }), { open: true, seg: 40 }); fanH.rotation.z = -Math.PI / 2; X.add(fanH, 6.0, YC, 0); fanH.rotation.z = -Math.PI / 2; X.tag(fanH, "Сэнсний хоолой");
  for (const [w, h, y, z] of [[0.16, 5.9, YC - 2.95, 2.9], [0.16, 5.9, YC - 2.95, -2.9], [0.16, 0.16, YC + 2.8, 0], [0.16, 0.16, YC - 2.95, 0]]) X.add(X.box(w, h, z === 0 ? 5.9 : 0.16, alu), 6.0, y, z);
  const fanG = new T.Group(); X.add(fanG, 6.55, YC, 0); X.tag(fanG, "Тэнхлэгийн сэнс (давтамжийн хувиргагчтай мотор)");
  { const hub = X.cyl(0.45, 0.45, 0.6, "#1f2937", { m: 0.5, r: 0.4 }); hub.rotation.z = -Math.PI / 2; hub.position.x = -0.3; fanG.add(hub);
    for (let k = 0; k < 6; k++) { const pv = new T.Group(); pv.rotation.x = k * Math.PI / 3; fanG.add(pv); const bl = X.box(0.07, 2.1, 0.6, "#475569", { m: 0.4, r: 0.4 }); bl.position.y = 0.4; bl.rotation.y = 0.45; pv.add(bl); } }
  { const mot = X.cyl(0.55, 0.55, 1.1, "#1d4ed8", { m: 0.35, r: 0.4 }); mot.rotation.z = -Math.PI / 2; X.add(mot, 6.6, YC, 0); mot.rotation.z = -Math.PI / 2;
    for (const z of [-1, 1]) { const st = X.box(0.1, 0.1, 2.2, steel); X.add(st, 7.1, YC - 0.05, z * 1.1 + 0); } }
  // тулгуур хөлүүд
  for (const [x, yb] of [[-7.0, YC - 3.1], [-4.6, YC - 2.6], [-2.7, YC - HY - 0.1], [2.3, YC - HY - 0.1], [4.6, YC - 2.5], [6.8, YC - 2.75]]) for (const z of [-2.0, 2.0]) X.add(X.box(0.18, yb, 0.18, steelD), x, 0, z);
  /* ---------- туршилтын хэсэг ---------- */
  X.tag(X.add(X.box(X1 - X0, 0.1, 2 * HZ + 0.12, X.mat("#475569", { r: 0.6 })), (X0 + X1) / 2, YC - HY - 0.1, 0), "Туршилтын хэсгийн шал");
  X.tag(X.add(X.box(X1 - X0, 2 * HY, 0.06, X.mat("#1e293b", { r: 0.75 })), (X0 + X1) / 2, YC - HY, -HZ - 0.03), "Арын хана (утааг тод харуулах бараан өнгө)");
  X.tag(X.add(X.box(X1 - X0, 2 * HY, 0.04, X.glass()), (X0 + X1) / 2, YC - HY, HZ + 0.02), "Туршилтын хэсэг 0.46 × 0.44 м, органик шил; хаалтын харьцаа D/H ≤ 11 %");
  X.add(X.box(X1 - X0, 0.04, 2 * HZ + 0.1, X.glass()), (X0 + X1) / 2, YC + HY, 0);
  for (const [y, z] of [[YC - HY, HZ], [YC + HY, HZ], [YC + HY, -HZ], [YC - HY, -HZ]]) X.add(X.box(X1 - X0 + 0.12, 0.1, 0.1, alu), (X0 + X1) / 2, y - 0.05, z + Math.sign(z) * 0.06);
  for (const x of [X0, X1]) for (const z of [-HZ - 0.06, HZ + 0.06]) X.add(X.box(0.1, 2 * HY + 0.1, 0.1, alu), x, YC - HY - 0.05, z);
  // Пито хоолой, утааны сам
  X.add(X.cyl(0.03, 0.03, HY - 1.55, steel, { seg: 8 }), -2.35, YC + 1.55, 0.9);
  { const pt = X.cyl(0.03, 0.03, 0.5, steel, { seg: 8 }); pt.rotation.z = Math.PI / 2; X.add(pt, -2.32, YC + 1.55, 0.9); pt.rotation.z = Math.PI / 2; X.tag(pt, "Пито–статик хоолой (U = √(2Δp/ρ))"); }
  X.add(X.cyl(0.04, 0.04, 2.3, X.mat("#a16207", { m: 0.5, r: 0.35 }), { seg: 8 }), -2.8, YC - 1.15, ZS);
  for (let k = -3; k <= 3; k++) { const nz = X.cyl(0.018, 0.018, 0.16, "#a16207", { seg: 6 }); nz.rotation.z = -Math.PI / 2; X.add(nz, -2.8, YC + k * 0.3, ZS); nz.rotation.z = -Math.PI / 2; }
  X.tag(X.add(X.box(0.04, 0.04, 0.04, "#a16207"), -2.8, YC + 1.15, ZS), "Утааны сам (7 хошуу) — гликолын утаа");
  X.tag(X.add(X.rbox(0.9, 0.7, 0.7, 0.05, "#374151"), -3.55, 0, 3.15), "Утаа үүсгэгч");
  X.add(X.tube([[-3.55, 0.7, 3.15], [-3.4, 1.0, 3.0], [-3.0, 1.2, 2.6], [-2.8, YC - 1.15, ZS]], 0.03, X.mat("#111827")));
  /* ---------- пүршний тулгуур (2 тал) ---------- */
  const YTB = YC + 1.95, YBB = YC - 1.95, ZR = 3.05, sgeo = springGeo(0.1, 7, 0.016), sM = X.mat("#9ca3af", { m: 0.85, r: 0.25 });
  const springs = [], beams = [], lasers = [];
  for (const s of [-1, 1]) {
    for (const dx of [-1.6, 1.6]) X.add(X.box(0.12, YTB + 0.25, 0.12, alu), XM + dx, 0, s * ZR);
    X.add(X.box(3.4, 0.14, 0.2, alu), XM, YTB, s * ZR); X.add(X.box(3.4, 0.14, 0.2, alu), XM, YBB - 0.14, s * ZR);
    X.add(X.box(3.6, 0.08, 0.6, steelD), XM, 0, s * ZR);
    for (const e of [-1, 1]) {
      const up = X.add(new T.Mesh(sgeo, sM), 0, 0, 0), dn = X.add(new T.Mesh(sgeo, sM), 0, 0, 0); springs.push({ up, dn, e, s });
      const ls = X.add(X.box(0.18, 0.24, 0.2, "#111827"), XM + e * 0.6, YTB - 0.24, s * ZR); X.tag(ls, "Лазер шилжилт хэмжигч (±10 мм, 2 кГц)");
      const bm = X.add(X.cyl(0.008, 0.008, 1, basic(X, { c: "#ff2d2d", op: 0.8 }), { seg: 6 }), 0, 0, 0); beams.push({ bm, e, s }); lasers.push(ls);
    }
  }
  X.tag(springs[0].up, "Ороомог пүрш (8 ш) — босоо k_h ба мушгирах k_α хатуулгийг өгнө");
  /* ---------- хэсгийн загвар ---------- */
  const mg = new T.Group(); X.add(mg, XM, YC, 0); const body = new T.Group(); mg.add(body);
  X.tag(mg, "Гүүрийн хавтангийн хэсгийн загвар (1:117), урт 0.44 м, захын хавтантай");
  for (const s of [-1, 1]) { const rd = X.cyl(0.05, 0.05, ZR - 2.2, steel, { seg: 10 }); rd.rotation.x = s * Math.PI / 2; rd.position.set(0, 0, s * 2.2); mg.add(rd);
    const arm = X.box(2.25, 0.1, 0.12, steelD); arm.position.set(0, -0.05, s * ZR); mg.add(arm); }
  const mBody = X.mat("#f1f5f9", { r: 0.45 }), mDeck = X.mat("#475569", { r: 0.8 }), mEnd = own(X, "#bfdbfe", { op: 0.35, r: 0.2 });
  function buildModel() {
    while (body.children.length) { const c = body.children[0]; body.remove(c); c.geometry?.dispose?.(); }
    const S = SEC[p.sec], D = S.D * 10, B = WB * 10, put = (m, x, y, z) => { body.add(m); m.position.set(x, y, z); return m; };
    if (p.sec === "box") {
      const sh = new T.Shape(), h = D / 2; sh.moveTo(-B / 2, 0.1 * D); sh.lineTo(-0.41 * B, h); sh.lineTo(0.41 * B, h); sh.lineTo(B / 2, 0.1 * D); sh.lineTo(0.3 * B, -h); sh.lineTo(-0.3 * B, -h); sh.closePath();
      const g = new T.ExtrudeGeometry(sh, { depth: 4.4, bevelEnabled: false }); g.translate(0, 0, -2.2); put(new T.Mesh(g, mBody), 0, 0, 0);
      put(X.box(0.8 * B, 0.006, 4.38, mDeck), 0, h, 0); for (const s of [-1, 1]) put(X.box(0.02, 0.05, 4.38, "#64748b"), s * 0.4 * B, h, 0);
    } else {
      put(X.box(B, 0.06, 4.4, mBody), 0, D / 2 - 0.06, 0); for (const s of [-1, 1]) put(X.box(0.06, D, 4.4, mBody), s * 0.45 * B, -D / 2, 0);
      put(X.box(0.9 * B, 0.006, 4.38, mDeck), 0, D / 2, 0);
    }
    const eh = p.sec === "box" ? 0.9 : 1.2; for (const s of [-1, 1]) put(X.box(1.25 * B, eh, 0.03, mEnd), 0, -eh / 2, s * 2.17);
    shadow(body);
  }
  /* ---------- DAQ ---------- */
  const daq = X.device({ w: 2.2, h: 1.5, d: 0.8, screen: { w: 2.0, h: 0.95, px: 400, bg: "#06121e", fg: "#7dffb2" }, label: "DAQ · лазер · Пито" });
  X.add(daq.g, 4.3, 0, 3.1, -0.15); X.tag(daq.g, "Өгөгдөл цуглуулагч: лазер (y₁, y₂), Пито, халуун утас (сэрүүн)");
  for (const s of [1]) for (const L of lasers.filter((_, i) => i >= 2)) { const a = L.position; X.add(X.tube([[a.x, a.y + 0.24, a.z], [a.x + 0.5, a.y + 0.6, a.z + 0.2 * s], [3.4, 2.4, 3.3], [3.9, 1.0, 3.2]], 0.02, X.mat("#111827"))); }
  /* ---------- утаа ---------- */
  const NSTR = 7, NPS = 46, NSM = NSTR * NPS, sp = new Float32Array(NSM * 3), sx = new Float32Array(NSM), sj = new Float32Array(NSM), sgeoP = new T.BufferGeometry(); sgeoP.setAttribute("position", new T.BufferAttribute(sp, 3));
  const smoke = new T.Points(sgeoP, new T.PointsMaterial({ color: X.col("#f8fafc"), size: 0.1, transparent: true, opacity: 0.8, depthWrite: false })); smoke.frustumCulled = false; X.add(smoke, 0, 0, 0);
  { const r = rng(21); for (let i = 0; i < NSM; i++) { sx[i] = -2.7 + r() * (X1 - 0.1 + 2.7); sj[i] = r() * 2 - 1; } }
  /* ---------- шошго ---------- */
  const lbM = X.label("", [XM, YC + HY + 0.7, HZ]), lbU = X.label("", [-5.4, YC + 3.6, 0]), lbS = X.label("", [XM, YC - HY - 0.55, HZ + 0.9], { cls: "hot" });

  /* ======= динамик ======= */
  const S = { y: 0, vy: 0, a: 0, va: 0, nL: 0, nM: 0, t: 0 }, K = {};
  let run = false, Ueff = 0, sw = null, ampY = 0, ampA = 0, scrT = 0, lastS = "", tVis = 0, AMP = [], FRQ = [], DMP = [], resF = {}, lastWin = null, fanA = 0;
  const W = () => ({ t: 0, sy: 0, sa: 0, cy: 0, ca: 0, py: 0, pa: 0, n: 0, pk: [], pva: 0 });
  let win = W(), sweepW = W();
  function coef(U) {
    const Sx = SEC[p.sec], fh = +p.fh, fa = fh * p.ratio, z = p.zeta / 100, D = Sx.D, q = 0.5 * RHO * U * U, I = WM * WRG * WRG;
    const US = selberg(fa, fh), Ufl = Sx.eta * US, fs = Sx.St * U / D, bell = Math.exp(-((((fs / fh) - 1) / 0.075) ** 2)), kt = p.flow === "turb" ? 0.4 : 1, Iu = p.flow === "turb" ? 0.08 : 0.008;
    const ur = U / Ufl;
    Object.assign(K, { fh, fa, z, D, q, US, Ufl, fs, bell, Iu, wh: TAU * fh, wh2: (TAU * fh) ** 2, ws: TAU * fs, eps2: (0.002 * D) ** 2,
      wa: TAU * fa * Math.sqrt(Math.max(0.3, 1 - Sx.kap * ur * ur)), za: z - ZREF * Math.pow(ur, Sx.nfl), Fv: q * D * Sx.Cl * kt * bell / WM, Fo: q * D * 0.03 * (1 - bell) / WM,
      Fc: q * WB * Sx.CLa / WM, ch: 0.5 * RHO * U * WB * Sx.CLa * (1 - bell) / WM, Fb: q * WB * Sx.CLa * 0.6 * Iu / WM, Mb: q * WB * WB * Sx.CMa * 0.6 * Iu / I,
      Ucr: fh * D / Sx.St, Sc: 4 * Math.PI * WM * z / (RHO * D * D), Uf: Ufl * Math.pow(Math.max(z, 1e-4) / ZREF, 1 / Sx.nfl) });
    K.wa2 = K.wa * K.wa; K.AD = Sx.Cl * kt / (4 * Math.PI * Sx.St * Sx.St * K.Sc);
  }
  const k1 = new Float64Array(4), k2 = new Float64Array(4), k3 = new Float64Array(4), k4 = new Float64Array(4);
  function der(y, vy, a, va, tt, o) {
    const w = vy / K.wh, s = w / Math.sqrt(y * y + w * w + K.eps2);
    o[0] = vy; o[1] = -(2 * K.z * K.wh + K.ch) * vy - K.wh2 * y + K.Fv * s + K.Fo * Math.sin(K.ws * tt) + K.Fc * a + K.Fb * S.nL;
    o[2] = va; o[3] = -2 * K.za * K.wa * va - K.wa2 * a + K.Mb * S.nM;
  }
  function rk(h) {
    der(S.y, S.vy, S.a, S.va, S.t, k1);
    der(S.y + h / 2 * k1[0], S.vy + h / 2 * k1[1], S.a + h / 2 * k1[2], S.va + h / 2 * k1[3], S.t + h / 2, k2);
    der(S.y + h / 2 * k2[0], S.vy + h / 2 * k2[1], S.a + h / 2 * k2[2], S.va + h / 2 * k2[3], S.t + h / 2, k3);
    der(S.y + h * k3[0], S.vy + h * k3[1], S.a + h * k3[2], S.va + h * k3[3], S.t + h, k4);
    S.y += h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); S.vy += h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    S.a += h / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]); S.va += h / 6 * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]); S.t += h;
    const e = Math.exp(-h / 0.05), sq = Math.sqrt(1 - e * e); S.nL = S.nL * e + sq * X.noise(1); S.nM = S.nM * e + sq * X.noise(1);
    if (!Number.isFinite(S.y + S.vy + S.a + S.va) || Math.abs(S.a) > 0.6 || Math.abs(S.y) > 0.05) { S.y = clamp(fin(S.y), -0.05, 0.05); S.a = clamp(fin(S.a), -0.6, 0.6); S.vy = 0; S.va = 0; }
  }
  function wAdd(w, h) {
    const ym = S.y + X.noise(5e-6), am = S.a + X.noise(2e-5);
    w.t += h; w.sy += ym * ym * h; w.sa += am * am * h; w.n++;
    if (w.py < 0 && ym >= 0) w.cy++; if (w.pa < 0 && am >= 0) w.ca++;
    if (w.pva > 0 && S.va <= 0 && am > 0) w.pk.push(am);
    w.py = ym; w.pa = am; w.pva = S.va;
  }
  function wRes(w) { const T0 = Math.max(1e-6, w.t); return { ym: Math.SQRT2 * Math.sqrt(w.sy / T0) * 1000, am: Math.SQRT2 * Math.sqrt(w.sa / T0) * R2D, fy: w.cy / T0, fa: w.ca / T0 }; }
  function zetaFromPeaks(pk) { // ln(пик)-ийг индексээр шугаман регресс → ζ = −налалт/2π
    const L = pk.filter((v) => v > 1e-6); if (L.length < 4) return NaN;
    let sx = 0, sy = 0, sxx = 0, sxy = 0; const n = L.length; L.forEach((v, i) => { const y = Math.log(v); sx += i; sy += y; sxx += i * i; sxy += i * y; });
    const b = (n * sxy - sx * sy) / (n * sxx - sx * sx); return -b / TAU;
  }
  function lockOn() { return K.bell > 0.35 && ampY > 0.004 * K.D; }
  function fWake() { return lockOn() ? K.fh * (1 + 0.01 * (K.fs / K.fh - 1)) : K.fs; }
  function simulate(T_, w) { const h = 1 / 500, n = Math.max(1, Math.round(T_ / h)); for (let i = 0; i < n; i++) { rk(h); if (w) wAdd(w, h); wAdd(win, h); } }
  /* ---------- график ---------- */
  function cfgChart() {
    const lines = [{ x: K.Ucr, n: "U_cr (VIV)", c: "#2563eb" }, { x: K.Uf, n: "U_f (Селберг·η)", c: "#e11d48" }], um = Math.max(0, ...AMP.map((q0) => q0[0])), xr = [0, Math.max(um * 1.05, um > 2.2 * K.Ucr ? 1.2 * K.Uf : 2 * K.Ucr)];
    if (p.chart === "freq") X.chartCfg({ x: "Салхины хурд U, м/с", y: "Давтамж f, Гц", type: "both", logy: false, xr: undefined, series: [{ n: "f_s = St·U/D", c: "#94a3b8" }, { n: "сэрүүн дэх f (халуун утас)", c: "#e11d48" }, { n: "загварын f_y", c: "#2563eb" }], lines: [{ y: K.fh, n: "f_h", c: "#16a34a" }, { x: K.Ucr, n: "U_cr", c: "#2563eb" }] });
    else if (p.chart === "damp") X.chartCfg({ x: "Салхины хурд U, м/с", y: "Мушгиралтын уналт ζ_α, %", type: "both", logy: false, xr: [0, Math.max(1.25 * K.Uf, ...DMP.map((q0) => q0[0]))], series: [{ n: "ζ_α (чөлөөт унтралт)", c: "#7c3aed" }], lines: [{ y: 0, n: "ζ = 0 → флаттер", c: "#e11d48" }, { x: K.Uf, n: "U_f (Селберг·η)", c: "#e11d48" }] });
    else X.chartCfg({ x: "Салхины хурд U, м/с", y: "Амплитуд: y — мм · α — °", type: "both", logy: false, xr, series: [{ n: "босоо y_max, мм", c: "#2563eb" }, { n: "мушгирал α_max, °", c: "#e11d48" }], lines });
    replot();
  }
  function replot() {
    if (p.chart === "freq") { const Um = Math.max(1, ...FRQ.map((q) => q[0])) * 1.05; X.plotSet(0, [[0, 0], [Um, SEC[p.sec].St * Um / SEC[p.sec].D]]); X.plotSet(1, FRQ.map((q) => [q[0], q[2]])); X.plotSet(2, FRQ.map((q) => [q[0], q[3]])); }
    else if (p.chart === "damp") X.plotSet(0, DMP.map((q) => [q[0], q[1]]));
    else { X.plotSet(0, AMP.map((q) => [q[0], q[1]])); X.plotSet(1, AMP.map((q) => [q[0], q[2]])); }
  }
  function addPoint(U, r, fw, zeta) {
    const ins = (arr, v) => { const i = arr.findIndex((q) => Math.abs(q[0] - v[0]) < 1e-3); if (i >= 0) arr[i] = v; else arr.push(v); arr.sort((a, b) => a[0] - b[0]); };
    ins(AMP, [+U.toFixed(3), +r.ym.toFixed(3), +r.am.toFixed(3)]); ins(FRQ, [+U.toFixed(3), +(SEC[p.sec].St * U / SEC[p.sec].D).toFixed(3), +fw.toFixed(3), +r.fy.toFixed(3)]);
    if (Number.isFinite(zeta)) ins(DMP, [+U.toFixed(3), +(zeta * 100).toFixed(3)]);
    cfgChart();
  }
  function rowOf(kind, U, r, fw, zeta, note) { X.row([kind, nf(U, 2), nf(U / (K.fh * K.D), 1), nf(fw, 2), nf(r.fy, 2), nf(r.ym, 2), nf(r.am, 2), Number.isFinite(zeta) ? nf(zeta * 100, 2) : "—", note]); }
  /* ---------- шатлалт (sweep) ---------- */
  function startSweep(kind) {
    coef(+p.U || 1);
    const list = []; if (kind === "viv") { const a = 0.45 * K.Ucr, b = 1.6 * K.Ucr; for (let i = 0; i <= 26; i++) list.push(a + (b - a) * i / 26); }
    else { const a = Math.max(0.5, 0.3 * K.Uf), b = 1.18 * K.Uf; for (let i = 0; i <= 16; i++) list.push(a + (b - a) * i / 16); }
    sw = { kind, list, i: 0, ph: "set", tp: 0, prevZ: NaN, prevU: NaN }; run = true; X.act("fan", { n: "Сэнс унтраах", on: true });
    if (kind === "viv") X.step(2); else X.step(4);
  }
  function setU(U) { X.setParam("U", Math.round(U * 100) / 100); coef(+p.U); Ueff = +p.U; }
  function sweepTick(dt) {
    const s = sw;
    if (s.ph === "set") { setU(s.list[s.i]); sweepW = W(); s.ph = s.kind === "viv" ? "settle" : "decay"; s.tp = 0; if (s.kind === "fl") { S.a = 1 * D2R; S.va = 0; } return; }
    if (s.ph === "flutter") { const n = Math.max(1, Math.round(dt * 500)); for (let i = 0; i < n; i++) { rk(1 / 500); wAdd(win, 1 / 500); } s.tp += dt;
      if (Math.abs(S.a) > 5 * D2R || s.tp > 14) { run = false; X.act("fan", { n: "Сэнс асаах", on: false }); const Uf = s.Uf; resF[p.sec] = Uf; X.step(4); if (Object.keys(resF).length >= 2) X.step(5);
        X.note("⚠ Флаттер — α > 5°, сэнсийг яаралтай зогсоов", true);
        addPoint(+p.U, { ym: ampY * 1000, am: Math.max(ampA * R2D, 5), fy: K.fa }, fWake(), NaN);
        X.row(["Флаттер", nf(Uf, 2), nf(Uf / (K.fh * K.D), 0), "—", nf(K.wa / TAU, 2), nf(ampY * 1000, 2), "> 5", "< 0", `U_f ≈ ${nf(Uf, 2)} м/с (Селберг·η ${nf(K.Uf, 2)})`]);
        const other = Object.keys(resF).filter((k) => k !== p.sec);
        X.result(`<b>Флаттер</b> (${SEC[p.sec].s}): чөлөөт унтралтаар хэмжсэн мушгиралтын уналт ζ_α(U) тэг болох хурд <b>U_f ≈ ${nf(Uf, 2)} м/с</b>; Селбергийн томьёо U_S = ${nf(K.US, 2)} м/с, хэлбэрийн засвартай (η = ${SEC[p.sec].eta}) ${nf(K.Ufl, 2)} м/с. ${p.sec === "box" ? "Урсгалд тохирсон хайрцагт босоо ба мушгирах хэлбэр нийлсэн (coupled) флаттер үүсч, U_f нь уналтаас бараг хамаарахгүй." : "Блаф H хэлбэрт мушгирах ганц чөлөөний (A₂* > 0) флаттер маш бага хурдад үүсэв — Такома-Нарроусын (1940) осолтой ижил механизм."}${other.length ? ` Харьцуулалт: ${other.map((k) => `${SEC[k].s} U_f ≈ ${nf(resF[k], 2)} м/с`).join(", ")} — хайрцаг хэлбэр ${nf((resF.box || 0) / Math.max(0.01, resF.H || 1), 1)} дахин тогтвортой.` : " Нөгөө хэлбэрээр давтан харьцуулна уу."} Бодит гүүрт (1:117, Фрудын бус, Струхалын масштаб) U_гүүр = U_загвар·(f_гүүр·B_гүүр)/(f_загвар·B_загвар).`);
        sw = null; } return; }
    simulate(1.0, sweepW); s.tp += 1.0;
    if (s.ph === "settle" && s.tp >= 12) { s.ph = "meas"; s.tp = 0; sweepW = W(); return; }
    if (s.ph === "decay" && s.tp >= 6) { s.zeta = zetaFromPeaks(sweepW.pk); s.ph = "meas"; s.tp = 0; sweepW = W(); return; }
    if (s.ph === "meas" && s.tp >= 5) {
      const r = wRes(sweepW), U = +p.U, fw = fWake();
      addPoint(U, r, fw, s.kind === "fl" ? s.zeta : NaN);
      rowOf(s.kind === "viv" ? "VIV шатлал" : "Флаттер шатлал", U, r, fw, s.kind === "fl" ? s.zeta : NaN, s.kind === "viv" ? (lockOn() ? "lock-in" : "") : "");
      if (s.kind === "viv") X.step(3);
      if (s.kind === "fl" && Number.isFinite(s.zeta) && s.zeta < 0) { // ζ = 0 огтлолцол → U_f
        const Uf = Number.isFinite(s.prevZ) ? s.prevU + (U - s.prevU) * s.prevZ / (s.prevZ - s.zeta) : U;
        s.Uf = Uf; s.ph = "flutter"; s.tp = 0; const Sx = SEC[p.sec]; setU(Math.min(25, K.Ufl * Math.pow((K.z + 0.006) / ZREF, 1 / Sx.nfl))); S.a = 1.5 * D2R; S.va = 0;
        X.note(`ζ_α < 0 — флаттерын хил U_f ≈ ${nf(Uf, 2)} м/с. Хурдыг бага зэрэг өсгөж хэлбэлзлийн өсөлтийг ажиглана`); return; }
      s.prevZ = s.zeta; s.prevU = U; s.i++;
      if (s.i >= s.list.length) {
        sw = null;
        if (s.kind === "viv") { const pk = AMP.reduce((a, q) => q[1] > a[1] ? q : a, [0, 0]);
          X.result(`<b>VIV (эргүүлгийн салалтын хэлбэлзэл)</b>, ${SEC[p.sec].s}: амплитудын оргил y_max ≈ ${nf(pk[1], 2)} мм (y/D = ${nf(pk[1] / (K.D * 1000), 3)}) U ≈ ${nf(pk[0], 2)} м/с-д — онолын lock-in U_cr = f_h·D/St = ${nf(K.Ucr, 2)} м/с. EN 1991-1-4 (E.1.5.2) үнэлгээ: y/D = c_lat/(4π·St²·Sc) = ${nf(K.AD, 3)} (Sc = ${nf(K.Sc, 1)}). Lock-in мужид сэрүүний давтамж f_h дээр «түгжигдэж», f = St·U/D шугамаас хазайдгийг давтамжийн графикаас харна уу.`); }
        else X.result(`Флаттерын шатлал U ≤ ${nf(+p.U, 2)} м/с хүртэл ζ_α > 0 хэвээр — флаттер илрээгүй (Селберг·η ${nf(K.Uf, 2)} м/с). Уналтыг багасгах эсвэл хэлбэрийг солиж давтана уу.`);
        return; }
      s.ph = "set";
    }
  }
  /* ---------- дүрслэл ---------- */
  function place() {
    const hV = S.y * 10 * EXA, aV = S.a * EXAa; mg.position.y = YC + hV; mg.rotation.z = aV;
    const ca = Math.cos(aV), sa = Math.sin(aV);
    for (const q of springs) { const xE = XM + q.e * 1.0 * ca, yE = YC + hV + q.e * 1.0 * sa, z = q.s * ZR;
      seg(q.up, xE, yE + 0.05, z, xE, YTB, z); seg(q.dn, xE, YBB, z, xE, yE - 0.1, z); }
    for (const b of beams) { const xE = XM + b.e * 0.6 * ca, yE = YC + hV + b.e * 0.6 * sa; seg(b.bm, xE, yE + 0.06, b.s * ZR, XM + b.e * 0.6, YTB - 0.24, b.s * ZR); }
  }
  function smokeUpd(dt) {
    const on = !!p.smoke && Ueff > 0.05; smoke.visible = on; if (!on) return;
    const Sx = SEC[p.sec], D = Sx.D * 10, B = WB * 10, vv = Math.min(3.2, 1.2 + 0.25 * Ueff), fw = Math.max(0.05, fWake()), lam = Ueff / fw * 10;
    tVis += dt * vv / (10 * Ueff); const hV = S.y * 10 * EXA, aV = S.a * EXAa, Aw = (p.sec === "H" ? 0.2 : 0.11) + 2.2 * Math.abs(ampY * 10 * EXA) + 1.2 * Math.abs(ampA * EXAa), turb = p.flow === "turb" ? 0.05 : 0.008;
    for (let i = 0; i < NSM; i++) { let x = sx[i] + vv * dt; if (x > X1 - 0.05) x = -2.72; sx[i] = x;
      const k = (i / NPS | 0), y0 = (k - 3) * 0.3, xr = x - XM, e1 = Math.exp(-((xr / (0.55 * B)) ** 2)), e2 = Math.exp(-((xr / B) ** 2)), sg = y0 >= 0 ? 1 : -1;
      let dy = sg * (D / 2 + 0.07) * e1 * Math.exp(-Math.abs(y0) / 0.55) + (xr * Math.tan(aV) + hV) * e2 * Math.exp(-Math.abs(y0) / 0.7);
      if (xr > B / 2) { const xw = xr - B / 2; dy += Aw * Math.exp(-Math.abs(y0) / 0.6) * Math.sin(TAU * (fw * tVis - xw / Math.max(0.3, lam))) * Math.min(1, xw / 0.5); }
      dy += turb * sj[i] * Math.sin(x * 7 + i);
      sp[i * 3] = x; sp[i * 3 + 1] = YC + y0 + dy; sp[i * 3 + 2] = ZS + sj[i] * 0.05; }
    sgeoP.attributes.position.needsUpdate = true;
  }
  function screenUpd() {
    const L = [`U = ${nf(Ueff, 2)} м/с  q = ${nf(0.5 * RHO * Ueff * Ueff, 1)} Па`, `y = ${nfs(S.y * 1000, 2)} мм  α = ${nfs(S.a * R2D, 2)}°`, `f_s = ${nf(K.fs, 2)} Гц  ${lockOn() ? "LOCK-IN" : ""}`, sw ? `шатлал ${sw.kind === "viv" ? "VIV" : "флаттер"} ${sw.i + 1}/${sw.list.length}` : run ? "▶ сэнс ажиллаж байна" : "■ зогссон"];
    const s = L.join("|"); if (s !== lastS) { lastS = s; daq.scr.set(L); }
  }
  function labels() {
    const Sx = SEC[p.sec]; setL(lbM, `${Sx.s}: B = 240 мм, D = ${nf(Sx.D * 1000, 0)} мм · f_h = ${nf(+p.fh, 1)} Гц, f_α = ${nf(p.fh * p.ratio, 1)} Гц · хөдөлгөөн ×${EXA}`);
    setL(lbU, run || Ueff > 0.05 ? `U = ${nf(Ueff, 2)} м/с · f_s = St·U/D = ${nf(K.fs, 2)} Гц` : "Сэнс зогссон");
    const st = sw?.ph === "flutter" || K.za < 0 && Ueff > 0.1 ? "ФЛАТТЕР — ζ_α < 0!" : lockOn() ? `LOCK-IN: f_s ≈ f_h, y = ${nf(ampY * 1000, 2)} мм` : "";
    setL(lbS, st); lbS.show(!!st);
  }
  function rebuild() { coef(Ueff); buildModel(); cfgChart(); labels(); screenUpd(); place(); }

  const I = {
    title: "Салхин хонгил: эргүүлгийн салалт, lock-in, флаттер (хэсгийн загвар)",
    goal: "Пүршин тулгуурт өлгөсөн гүүрийн хавтангийн <b>хэсгийн загварыг</b> салхин хонгилд туршиж, салхины хурдыг шатлан өсгөхөд эргүүлгийн салалтын давтамж <b>f<sub>s</sub> = St·U/D</b> загварын давтамжтай давхцах <b>lock-in</b> мужид амплитуд огцом өсөхийг хэмжинэ; чөлөөт унтралтын аргаар мушгиралтын аэродинамик уналтыг тодорхойлж, тэг болох <b>флаттерын хурдыг</b> урсгалд тохирсон хайрцаг ба блаф H хэлбэрийн хувьд олж, <b>Селбергийн</b> томьёотой харьцуулна.",
    kit: ["Нээлттэй (Эйфелийн) салхин хонгил: агшилт 4:1, туршилтын хэсэг 0.46 × 0.44 м, U ≤ 25 м/с, Iu ≈ 0.8 % (тортой үед 8 %)", "Хэсгийн загвар B = 240 мм (1:117): хайрцаг D = 30 мм, H хэлбэр D = 48 мм, урт 0.44 м, захын хавтан; m = 1.8 кг/м, r = 0.3B", "8 ороомог пүрш, гарын хөшүүрэг — f_h = 2–6 Гц, f_α/f_h = 1.3–3; цахилгаан соронзон уналт ζ = 0.2–2 %", "2 лазер шилжилт хэмжигч (y = (y₁+y₂)/2, α = (y₁−y₂)/s), Пито–статик хоолой, халуун утсан анемометр", "Утааны сам ба утаа үүсгэгч, өгөгдөл цуглуулагч (2 кГц)"],
    theory: `<p><b>Эргүүлгийн салалт.</b> Блаф биеийн ард Карманы мөр f<sub>s</sub> = St·U/D давтамжтай үүснэ. f<sub>s</sub> ≈ f<sub>h</sub> болох <b>U<sub>cr</sub> = f<sub>h</sub>·D/St</b> орчимд сэрүүн биеийн хөдөлгөөнд «түгжигдэж» (<b>lock-in</b>), өргөх хүч хөдөлгөөнтэй фазаараа давхцаж резонанс үүснэ. Хамгийн их амплитуд (EN 1991-1-4, E.1.5.2): <b>y<sub>max</sub>/D = c<sub>lat</sub>/(4π·St²·Sc)</b>, Скрутоны тоо <b>Sc = 4π·m·ζ/(ρD²)</b> — масс, уналтыг нэмбэл VIV буурна. Турбулент урсгал сэрүүний уялдааг сулруулж VIV-ийг бууруулна.</p>
<p><b>Тооцооны загвар.</b> m(ÿ + 2ζω<sub>h</sub>ẏ + ω<sub>h</sub>²y) = ½ρU²D·C<sub>lat</sub>·L(U)·ẏ/|ẏ|<sub>фаз</sub> + ½ρU²B·C<sub>L,α</sub>·α + F<sub>b</sub>; I(α̈ + 2ζ<sub>α,нийт</sub>ω<sub>α</sub>α̇ + ω<sub>α</sub>²α) = M<sub>b</sub>; RK4, Δt = 2 мс. Lock-in муж L(U) = exp{−[(f<sub>s</sub>/f<sub>h</sub> − 1)/0.075]²}.</p>
<p><b>Флаттер</b> — өөрөө өдөөгдөх хэлбэлзэл: аэродинамик уналт бүтцийн уналтыг давж <b>ζ<sub>α,нийт</sub> = ζ − ζ<sub>ae</sub>(U) < 0</b> болоход амплитуд экспоненциалаар өснө. Хавтгай хавтанд ойр хэсэгт <b>Селбергийн</b> томьёо: <b>U<sub>f</sub> = 3.71·f<sub>α</sub>·B·√[(m·r/(ρB³))·(1 − (f<sub>h</sub>/f<sub>α</sub>)²)]</b>; бодит хэсэгт Клёппел–Тилегийн засвар η: хайрцаг 0.8–1.0 (босоо+мушгирах нийлсэн флаттер), H хэлбэр 0.2–0.5 (мушгирах ганц чөлөөний флаттер, A₂* > 0 — Такома-Нарроус 1940). Иймээс f<sub>α</sub>/f<sub>h</sub> их, мушгиралтын хатуулаг өндөр, хэлбэр нь урсгалд тохирсон хавтан илүү тогтвортой.</p>
<p><b>Чөлөөт унтралт</b>: загварыг α₀ = 1° мушгиж тавиад оргилуудаас ζ = −(1/2π)·d(ln α<sub>n</sub>)/dn. Агаарын нягт УБ-т ρ ≈ 1.05 кг/м³ (1350 м), ν ≈ 1.7·10⁻⁵ м²/с; Re = UB/ν.</p>`,
    safety: "Сэнс ажиллаж байхад туршилтын хэсгийн хаалгыг онгойлгохгүй, гараа хоолой руу хийхгүй. Флаттерын туршилтад амплитуд 5°-ээс давбал сэнсийг яаралтай зогсооно (пүрш тасрах, загвар шидэгдэх аюул). Утаа үүсгэгчийг агааржуулалттай орчинд ажиллуулна; лазер хэмжигч рүү шууд харахгүй (2-р анги). Чимээ > 85 дБ үед чих хамгаалагч зүүнэ.",
    steps: ["Хэсгийн загвар (хайрцаг / H), пүршний давтамж f_h, f_α/f_h, уналт ζ-г тохируул", "Сэнсийг асааж утааны шугамаар урсгал, Карманы мөрийг ажигла", "VIV муж: хурдыг шатлан өсгөж lock-in-ий амплитудын оргилыг ол", "f_s = St·U/D ба хариу давтамжийн түгжрэлийг давтамжийн графикаар шалга", "Флаттер: чөлөөт унтралтаар ζ_α(U)-г хэмжиж ζ = 0 болох U_f-г ол", "Хайрцаг ба H хэлбэрийн U_f-г Селбергийн томьёотой харьцуулж дүгнэ"],
    params: [
      { k: "sec", n: "Хавтангийн хэлбэр", opts: Object.keys(SEC).map((k) => [k, SEC[k].n]), v: "box" },
      { k: "U", n: "Салхины хурд U", u: "м/с", min: 0, max: 25, step: 0.01, v: 0 },
      { k: "fh", n: "Босоо хэлбэлзлийн давтамж f_h", u: "Гц", min: 2, max: 6, step: 0.1, v: 3.2 },
      { k: "ratio", n: "Давтамжийн харьцаа f_α / f_h", min: 1.3, max: 3, step: 0.05, v: 2 },
      { k: "zeta", n: "Бүтцийн уналт ζ", u: "%", min: 0.2, max: 2, step: 0.1, v: 0.5 },
      { k: "flow", n: "Урсгал", opts: [["smooth", "Жигд (Iu ≈ 0.8 %)"], ["turb", "Турбулент тортой (Iu ≈ 8 %)"]], v: "smooth" },
      { k: "smoke", n: "Утааны шугам", bool: true, v: true },
      { k: "chart", n: "График", opts: [["amp", "Амплитуд — U"], ["freq", "Давтамж — U (lock-in)"], ["damp", "Уналт ζ_α — U (флаттер)"]], v: "amp" },
    ],
    actions: [{ k: "fan", n: "Сэнс асаах", icon: "play", pri: true }, { k: "viv", n: "VIV шатлал (U-г шатлан өсгөх)", icon: "timer" }, { k: "flut", n: "Флаттерын шатлал (чөлөөт унтралт)", icon: "zap" }, { k: "rec", n: "Одоогийн цэгийг бүртгэх", icon: "rec" }],
    chart: { x: "Салхины хурд U, м/с", y: "Амплитуд: y — мм · α — °", type: "both", series: [{ n: "босоо y_max, мм", c: "#2563eb" }, { n: "мушгирал α_max, °", c: "#e11d48" }] },
    cols: ["Сорил", "U, м/с", "U/(f_h·D)", "f_сэрүүн, Гц", "f_y, Гц", "y_max, мм", "α_max, °", "ζ_α, %", "Тэмдэглэл"],
    view: { pos: [-1.2, 10.8, 23.6], target: [-0.3, 3.3, 0] },
    reset() { run = false; sw = null; Ueff = 0; S.y = S.vy = S.a = S.va = 0; S.t = 0; ampY = ampA = 0; AMP = []; FRQ = []; DMP = []; resF = {}; win = W(); lastWin = null; X.clearRows(); X.result(null); X.act("fan", { n: "Сэнс асаах", on: false }); rebuild(); },
    onParam(k) {
      if (k === "chart") { cfgChart(); if (p.chart === "freq") X.step(3); return; }
      if (k === "sec") { if (sw) { sw = null; X.note("Шатлал зогсов — хэлбэр солигдсон"); } buildModel(); AMP = []; FRQ = []; DMP = []; S.y = S.vy = S.a = S.va = 0; X.step(0); }
      if (k === "fh" || k === "ratio" || k === "zeta") { X.step(0); }
      if (k === "smoke" && p.smoke && run) X.step(1);
      if (k === "U" && !sw) { /* сэнсний инерц — Ueff аажмаар */ }
      coef(Ueff); if (k !== "U") cfgChart(); labels();
    },
    onAction(k) {
      if (k === "fan") { if (sw) { sw = null; run = false; X.note("Шатлалыг зогсоолоо"); } else { run = !run; if (run && +p.U < 0.05) { X.setParam("U", Math.round(Math.max(0.3, 0.9 * (+p.fh) * SEC[p.sec].D / SEC[p.sec].St) * 100) / 100); X.note("Салхины хурдыг VIV мужийн ойролцоо тохирууллаа"); } } X.act("fan", { n: run ? "Сэнс унтраах" : "Сэнс асаах", on: run }); if (run) X.step(1); return; }
      if (k === "viv") { startSweep("viv"); return; }
      if (k === "flut") { startSweep("fl"); return; }
      if (k === "rec") { if (!run || Ueff < 0.05) { X.note("Эхлээд сэнсийг асаана уу", true); return; } const r = lastWin || wRes(win), fw = fWake(); addPoint(Ueff, r, fw, NaN); rowOf("Гар хэмжилт", Ueff, r, fw, NaN, lockOn() ? "lock-in" : K.za < 0 ? "ζ_α < 0" : ""); return; }
    },
    tick(dt) {
      if (sw) sweepTick(dt);
      else {
        const tgt = run ? +p.U : 0; Ueff += (tgt - Ueff) * (1 - Math.exp(-dt / 1.2)); if (Math.abs(tgt - Ueff) < 0.005) Ueff = tgt; coef(Ueff);
        const n = Math.max(1, Math.round(Math.min(dt, 0.05) * 500)); for (let i = 0; i < n; i++) { rk(1 / 500); wAdd(win, 1 / 500); }
        if (run && Math.abs(S.a) > 6 * D2R) { run = false; X.act("fan", { n: "Сэнс асаах", on: false }); X.note("⚠ Флаттер — α > 6°, сэнсийг яаралтай зогсоов", true); }
      }
      if (win.t >= 4) { lastWin = wRes(win); win = W(); }
      ampY = Math.max(Math.abs(S.y), ampY * Math.exp(-dt / 2)); ampA = Math.max(Math.abs(S.a), ampA * Math.exp(-dt / 2));
      place(); smokeUpd(Math.min(dt, 0.05));
      fanA += dt * Ueff * 1.6; fanG.rotation.x = fanA;
      scrT += dt; if (scrT > 0.2) { scrT = 0; screenUpd(); labels(); }
    },
    read() {
      const Sx = SEC[p.sec], r = lastWin;
      return [["Салхины хурд U (Пито)", nf(Ueff, 2), "м/с"], ["Рейнольдсын тоо Re = UB/ν", Ueff > 0.01 ? nf(Ueff * WB / NU / 1000, 1) + "·10³" : "—"], ["Эргүүлгийн давтамж f_s = St·U/D", `${nf(K.fs, 2)} (St = ${Sx.St})`, "Гц"],
        ["Бууруулсан хурд U/(f_h·D)", nf(Ueff / (K.fh * K.D), 2)], ["Lock-in", lockOn() ? "тийм — f_сэрүүн ≈ f_h" : "үгүй"], ["Босоо амплитуд y_max (дээд)", nf(ampY * 1000, 3), "мм"], ["Мушгирал α_max", nf(ampA * R2D, 3), "°"],
        ["f_y хэмжсэн (4 с цонх)", r ? nf(r.fy, 2) : "—", "Гц"], ["Скрутоны тоо Sc", nf(K.Sc, 1)], ["U_cr = f_h·D/St (VIV)", nf(K.Ucr, 2), "м/с"], ["y/D онол (EN 1991-1-4)", nf(K.AD, 3)],
        ["U_S Селберг / U_f (η = " + Sx.eta + ")", `${nf(K.US, 2)} / ${nf(K.Uf, 2)}`, "м/с"], ["ζ_α нийт (бүтэц − аэро)", nfs(K.za * 100, 2), "%"]];
    },
    busy: () => run || !!sw,
    snap: () => ({ U: +Ueff.toFixed(3), run, AMP, FRQ, DMP, resF }),
    load(s) { if (!s) return; run = !!s.run; Ueff = fin(+s.U); for (const k of ["AMP", "FRQ", "DMP"]) if (Array.isArray(s[k])) { if (k === "AMP") AMP = s[k]; else if (k === "FRQ") FRQ = s[k]; else DMP = s[k]; } if (s.resF) resF = s.resF; coef(Ueff); X.act("fan", { n: run ? "Сэнс унтраах" : "Сэнс асаах", on: run }); replot(); labels(); },
  };
  return I;
}

/* ======================= ndt — бетон тулгуурын үл эвдэх сорил, үзлэг ======================= */
const NDM = {
  reb: { n: "Шмидт алх — дахилтын тоо R", s: "Шмидт алх" },
  upv: { n: "Хэт авианы импульсийн хурд (UPV)", s: "Хэт авиа (UPV)" },
  cov: { n: "Хамгаалах үе — ковермер", s: "Ковермер" },
  hcp: { n: "Хагас элементийн потенциал (Cu/CuSO₄)", s: "Хагас элемент" },
  crk: { n: "Цууралтын өргөн ба гүн", s: "Цууралт" },
};
const SCN = {
  A: { n: "А — 6 жилийн, сайн төлөвтэй", age: 6, fc: 44, fsd: 3, carb: 3, cov: 53, csd: 4, E0: -105, Esd: 25 },
  B: { n: "Б — 28 жилийн, давсны (хлорид) нөлөөтэй", age: 28, fc: 37, fsd: 4.5, carb: 12, cov: 46, csd: 6, E0: -175, Esd: 35 },
  C: { n: "В — 52 жилийн, ноцтой гэмтэлтэй", age: 52, fc: 29, fsd: 6, carb: 26, cov: 41, csd: 8, E0: -245, Esd: 45 },
};
const GCOL = "ABCDEFGHIJ", RWORD = ["", "маш сайн", "сайн", "хангалттай (ажиглах)", "муу — засвар шаардлагатай", "аюултай — яаралтай арга хэмжээ"], RCOL = ["#94a3b8", "#16a34a", "#65a30d", "#eab308", "#f97316", "#dc2626"];
const fcR = (R) => 0.066 * Math.pow(Math.max(R, 1), 1.74); // хэвтээ цохилтын тохируулгын муруй (N төрөл)
const Rfc = (f) => Math.pow(Math.max(f, 1) / 0.066, 1 / 1.74);
const upvGrade = (v) => v > 4.5 ? [1, "маш сайн"] : v >= 3.5 ? [2, "сайн"] : v >= 3.0 ? [3, "дунд"] : [4, "эргэлзээтэй"];
const hcpClass = (e) => e > -200 ? [1, "< 10 % (идэвхгүй)"] : e >= -350 ? [2, "10–90 % (тодорхойгүй)"] : [3, "> 90 % (идэвхтэй зэврэлт)"];
const hexMix = (a, b, t) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), f = (s) => Math.round(((A >> s) & 255) + ((((B >> s) & 255) - ((A >> s) & 255)) * clamp(t, 0, 1))); return `rgb(${f(16)},${f(8)},${f(0)})`; };
const ramp = (stops, v) => { if (v <= stops[0][0]) return stops[0][1]; for (let i = 1; i < stops.length; i++) if (v <= stops[i][0]) return hexMix(stops[i - 1][1], stops[i][1], (v - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])); return stops[stops.length - 1][1]; };
const CSC = { // карт өнгө
  reb: [[18, "#dc2626"], [25, "#f97316"], [30, "#eab308"], [38, "#84cc16"], [48, "#15803d"]],
  upv: [[3.0, "#dc2626"], [3.5, "#f97316"], [4.0, "#eab308"], [4.5, "#22c55e"], [4.8, "#15803d"]],
  cov: [[25, "#dc2626"], [35, "#f97316"], [42, "#eab308"], [50, "#22c55e"], [62, "#2563eb"]],
  hcp: [[-450, "#b91c1c"], [-350, "#f97316"], [-275, "#eab308"], [-200, "#84cc16"], [-100, "#15803d"]],
};

function NDT(X) {
  const p = X.p;
  const ZF = -4.3, PX = 64, FW = 19, FH = 13, FX0 = -9.5, FY1 = 12, NI = 10, NJ = 6, NPT = NI * NJ, LUPV = 800;
  const GX = (i) => -6.75 + 1.5 * i, GY = (j) => 1.0 + 1.5 * j, PXx = (x) => (x - FX0) * PX, PXy = (y) => (FY1 - y) * PX;
  const pname = (k) => GCOL[k % NI] + (NJ - (k / NI | 0)), ptX = (k) => GX(k % NI), ptY = (k) => GY(k / NI | 0);
  /* ---------- тулгуур, далбаа, хавтан ---------- */
  const conc = X.mat("#aaa59c", { r: 0.92 }), conc2 = X.mat("#9e998f", { r: 0.9 });
  X.tag(X.add(X.box(19, 30, 8, conc), 0, -9, -8.3), "Хананы төрлийн бетон тулгуур (1.9 × 0.8 м), C30/37, XD3/XF4 орчин");
  X.add(X.box(23, 3.2, 10.6, conc2), 0, 21, -8.3);
  for (const x of [-7.5, -2.5, 2.5, 7.5]) X.add(X.box(1.6, 0.6, 1.6, "#374151"), x, 24.2, -8.3);
  X.add(X.box(150, 1.4, 15, conc2), 0, 26.8, -8.3); for (const z of [-13.2, -9.9, -6.7, -3.4]) X.add(X.box(150, 2.0, 1.0, conc), 0, 24.8, z);
  // үзлэгийн тавцангийн хашлага (хажуу талууд)
  const yel = X.mat("#eab308", { r: 0.5, m: 0.2 });
  for (const x of [-8.25, 8.25]) { for (const z of [-3.5, 3.5]) X.add(X.box(0.14, 10.6, 0.14, yel), x, 0, z); for (const y of [5.2, 10.5]) X.add(X.box(0.1, 0.1, 7.1, yel), x, y, 0); X.add(X.box(0.05, 1.5, 7.1, "#f59e0b"), x, 0, 0); }
  X.tag(X.add(X.box(0.6, 0.5, 0.6, "#1f2937"), 7.4, 0, -3.0), "Хамгаалалтын бүсний бэхэлгээний цэг");
  /* ---------- нүүрний канвас ---------- */
  const [bcv, bc] = canvas(FW * PX, FH * PX), [fcv, fcx] = canvas(FW * PX, FH * PX), faceT = ctex(fcv);
  const face = X.add(new T.Mesh(new T.PlaneGeometry(FW, FH), new T.MeshStandardMaterial({ map: faceT, roughness: 0.92 })), 0, FY1 - FH / 2, ZF + 0.012);
  X.tag(face, "Тулгуурын урд нүүр — шалгалтын тор 150 мм (A–J × 1–6)");
  // сонгох цэгүүд (үл үзэгдэх диск)
  const dotG = new T.CircleGeometry(0.34, 14), dotM = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  for (let k = 0; k < NPT; k++) { const d = new T.Mesh(dotG, dotM); X.add(d, ptX(k), ptY(k), ZF + 0.04); X.tag(d, `Цэг ${pname(k)} — дарж хэмжинэ`, () => { if (busy()) { X.note(scan ? "Скан хийж байна — дууссаны дараа цэг сонгоно уу" : "Багаж хэмжилт хийж байна — түр хүлээнэ үү", true); return; } sel = k; measureOne(); }); }
  const ring = X.add(new T.Mesh(new T.TorusGeometry(0.42, 0.045, 8, 32), basic(X, { c: "#f97316" })), 0, 0, ZF + 0.06);
  /* ---------- багаж ---------- */
  const tools = {};
  function mkTool(kind) {
    const g = new T.Group(), put = (m, x, y, z, rx) => { g.add(m); m.position.set(x, y, z); if (rx) m.rotation.x = rx; return m; }; let len = 1, rad = 0.2, name = "";
    if (kind === "reb") { put(X.cyl(0.09, 0.09, 0.5, "#9ca3af", { m: 0.8, r: 0.25, seg: 12 }), 0, 0, 0, Math.PI / 2); put(X.cyl(0.27, 0.27, 2.4, "#d4d4d8", { r: 0.4, seg: 20 }), 0, 0, 0.5, Math.PI / 2); put(X.cyl(0.28, 0.28, 0.35, "#18181b", { r: 0.5, seg: 20 }), 0, 0, 2.6, Math.PI / 2);
      put(X.box(0.16, 0.06, 0.9, "#fef3c7"), 0, 0.25, 1.4); len = 2.95; rad = 0.28; name = "Шмидт алх, N төрөл (2.207 Ж)"; }
    else if (kind === "upv") { put(X.cyl(0.25, 0.25, 0.45, "#1f2937", { r: 0.4, seg: 20 }), 0, 0, 0, Math.PI / 2); put(X.cyl(0.2, 0.2, 0.012, "#ca8a04", { m: 0.8, r: 0.3, seg: 20 }), 0, 0, -0.005, Math.PI / 2); put(X.cyl(0.08, 0.08, 0.55, "#334155", { seg: 10 }), 0, 0, 0.45, Math.PI / 2); len = 1.0; rad = 0.25; name = "Хэт авианы хувиргагч 54 кГц (шууд дамжуулалт)"; }
    else if (kind === "cov") { put(X.box(1.0, 0.45, 0.35, "#f59e0b", { r: 0.5 }), 0, -0.225, 0); put(X.box(0.2, 0.2, 0.6, "#1f2937"), 0, -0.1, 0.35); len = 0.95; rad = 0.23; name = "Ковермерийн мэдрэгч (эргүүлэг гүйдэл, BS 1881-204)"; }
    else if (kind === "hcp") { put(X.cyl(0.15, 0.15, 0.12, "#d6c08a", { r: 0.9, seg: 14 }), 0, 0, 0, Math.PI / 2); put(X.cyl(0.16, 0.16, 1.4, own(X, "#3b82f6", { op: 0.6, r: 0.2 }), { seg: 16 }), 0, 0, 0.12, Math.PI / 2); put(X.cyl(0.17, 0.17, 0.2, "#dc2626", { seg: 14 }), 0, 0, 1.52, Math.PI / 2); len = 1.72; rad = 0.17; name = "Зэс/зэсийн сульфатын жишиг электрод (CSE)"; }
    else { put(X.cyl(0.13, 0.13, 0.75, "#111827", { r: 0.4, seg: 14 }), 0, 0, 0, Math.PI / 2); put(X.cyl(0.15, 0.15, 0.05, "#e5e7eb", { e: "#fef9c3", ei: 0.8, seg: 14 }), 0, 0, 0.02, Math.PI / 2); put(X.box(0.9, 0.5, 0.02, "#f8fafc"), 0.62, -0.13, 0.3); len = 0.8; rad = 0.13; name = "Цууралтын микроскоп ×40 ба харьцуулах карт"; }
    X.add(g, 0, 0, 0); X.tag(g, name); shadow(g); return { g, len, rad };
  }
  const HOME = { reb: [-7.0, 0, 2.2], upv: [-3.4, 0, 2.6], cov: [-1.7, 0, 2.4], hcp: [0.3, 0, 2.6], crk: [2.6, 0, 2.7] };
  const qHome = new T.Quaternion().setFromEuler(new T.Euler(0, Math.PI / 2, 0)), qWork = new T.Quaternion();
  for (const k of Object.keys(NDM)) { const t = mkTool(k); t.home = new T.Vector3(HOME[k][0], t.rad, HOME[k][2]); t.g.position.copy(t.home); t.g.quaternion.copy(qHome); tools[k] = t; }
  const dev = X.device({ w: 2.6, h: 1.7, d: 1.3, screen: { w: 2.3, h: 1.05, px: 460, bg: "#06121e", fg: "#7dffb2" }, label: "Үзлэгийн төхөөрөмж" });
  X.add(dev.g, 5.6, 0, 1.4, -0.32); X.tag(dev.g, "Хэмжилтийн төхөөрөмж ба таблет (өгөгдөл, тор, тайлан)");
  const cab = cable(X, 14, "#111827"), refW = cable(X, 14, "#dc2626"), clampM = X.add(X.box(0.25, 0.25, 0.2, "#b91c1c"), 0, 0, 0);
  X.tag(clampM, "Арматурт холбох хавчаар (хагас элементийн «−» утас)");
  /* ---------- шошго ---------- */
  const lbT = X.label("", [0, 0, 0], { cls: "hot" }), lbG = X.label("Тор 150 мм · A–J × 1–6", [-6.75, 10.35, ZF]);

  /* ======= гэмтлийн үүсгэлт (процедурын) ======= */
  let D = null;
  const g2 = (dx, dy, s) => Math.exp(-(dx * dx + dy * dy) / (2 * s * s));
  function walk(r, x, y, ang, n, st, jit) { const pts = [[x, y]]; for (let i = 0; i < n; i++) { ang += (r() - 0.5) * jit; x += Math.cos(ang) * st; y += Math.sin(ang) * st; pts.push([x, y]); } return pts; }
  function segDist(x, y, P) { let d = 1e9; for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], [bx, by] = P[i], vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy || 1e-9, t = clamp(((x - ax) * vx + (y - ay) * vy) / L2, 0, 1); d = Math.min(d, Math.hypot(x - ax - t * vx, y - ay - t * vy)); } return d; }
  function gen() {
    const sc = p.scn, S = SCN[sc], r = rng(9001 + p.seed * 131 + sc.charCodeAt(0) * 7), ph = Array.from({ length: 8 }, () => r() * TAU);
    const sm = (x, y, k) => 0.6 * Math.sin(0.42 * x + ph[k]) * Math.cos(0.37 * y + ph[k + 1]) + 0.4 * Math.sin(0.9 * x - 0.7 * y + ph[k + 2]);
    const blob = (n, amp, rad, ylo, yhi) => Array.from({ length: n }, () => ({ x: -6.2 + r() * 12.4, y: ylo + r() * (yhi - ylo), a: amp * (0.75 + 0.5 * r()), s: rad * (0.75 + 0.5 * r()) }));
    const cfg = { A: [0, 0, 1, 6, 0], B: [2, 170, 1, 15, 1], C: [3, 240, 2, 20, 1] }[sc];
    D = { sc, S, sm, carb: S.carb * (0.85 + 0.3 * r()), corr: blob(cfg[0], cfg[1], 2.0, 0.3, 4.6), lowc: blob(cfg[2], cfg[3], 1.7, 0.6, 9), honey: blob(cfg[4], 1, sc === "C" ? 1.1 : 0.75, 0.8, 7), cracks: [], spall: null };
    const add = (pts, w, h, type) => D.cracks.push({ pts, w, h, type, id: D.cracks.length + 1 });
    if (sc === "A") { for (let i = 0; i < 2; i++) add(walk(r, -5 + r() * 10, 2 + r() * 5, Math.PI / 2 + (r() - 0.5) * 0.4, 9, 0.25, 0.5), 0.04 + 0.04 * r(), 15 + 15 * r(), "агшилтын үс цууралт"); }
    else if (sc === "B") {
      add(walk(r, -2.5 + r() * 5, -0.4, Math.PI / 2 + (r() - 0.5) * 0.2, 34, 0.27, 0.35), 0.22 + 0.08 * r(), 85 + 60 * r(), "температур-агшилтын босоо цууралт");
      for (let i = 0; i < 2; i++) { const cx = -6 + r() * 12, cy = 1 + r() * 4; for (let q = 0; q < 3; q++) add(walk(r, cx + (r() - 0.5), cy + (r() - 0.5), r() * TAU, 6, 0.25, 1.2), 0.08 + 0.07 * r(), 12 + 12 * r(), "торлог (ASR/хөлдөлт) цууралт"); }
    } else {
      for (const yb of [1.6 + r() * 0.6, 6.3 + r() * 0.8]) add(walk(r, -7 + r() * 3, yb, (r() - 0.5) * 0.08, 30 + (r() * 10 | 0), 0.3, 0.12), 0.55 + 0.6 * r(), 38 + 8 * r(), "зэврэлтийн уртааш цууралт (арматурын дагуу)");
      add(walk(r, 2 + r() * 3, 0.3, 2.2 + r() * 0.3, 22, 0.3, 0.25), 0.3 + 0.1 * r(), 110 + 40 * r(), "налуу (зүсэлтийн) цууралт");
      D.spall = { x: -4 + r() * 3, y: 1.6 + r() * 0.8, r: 0.9 + 0.3 * r(), yb: 0 }; D.spall.yb = D.spall.y;
    }
    const fc = (x, y) => { let f = S.fc + S.fsd * sm(x, y, 0); for (const h of D.honey) f -= 12 * h.a * g2(x - h.x, y - h.y, h.s); if (D.spall) f -= 6 * g2(x - D.spall.x, y - D.spall.y, D.spall.r); return Math.max(8, f); };
    const cv = (x, y) => { let c = S.cov + S.csd * sm(x, y, 2); for (const b of D.lowc) c -= b.a * g2(x - b.x, y - b.y, b.s); return clamp(c, 8, 95); };
    const E = (x, y) => { let e = S.E0 + S.Esd * sm(x, y, 4); for (const b of D.corr) e -= b.a * g2(x - b.x, y - b.y, b.s); if (sc !== "A") for (const c of D.cracks) e -= (c.w > 0.2 ? 60 : 25) * Math.exp(-segDist(x, y, c.pts) / 0.6); if (D.spall) e -= 120 * g2(x - D.spall.x, y - D.spall.y, D.spall.r * 1.4); return clamp(e, -650, 0); };
    const V = (x, y) => { let v = 4.15 + 0.022 * (fc(x, y) - 35) - (sc === "C" ? 0.12 : 0); for (const h of D.honey) v -= 1.25 * h.a * g2(x - h.x, y - h.y, h.s * 0.9); if (D.spall) v -= 1.3 * g2(x - D.spall.x, y - D.spall.y, D.spall.r); for (const c of D.cracks) if (c.h > 100) v -= 0.35 * Math.exp(-segDist(x, y, c.pts) / 0.45); return clamp(v, 1.6, 4.9); };
    Object.assign(D, { fc, cv, E, V });
    drawBase(r);
  }
  function drawBase(r) {
    const c = bc, W = bcv.width, H = bcv.height;
    c.fillStyle = "#b8b3aa"; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 14000; i++) { const v = 140 + r() * 70 | 0; c.fillStyle = `rgba(${v},${v - 4},${v - 12},${0.35 + 0.4 * r()})`; c.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3); }
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(90,86,80,${0.15 + 0.2 * r()})`; c.beginPath(); c.arc(r() * W, r() * H, 1 + r() * 2.2, 0, TAU); c.fill(); }
    c.strokeStyle = "rgba(80,76,70,.45)"; c.lineWidth = 2; for (const x of [-6.1, 5.9]) { c.beginPath(); c.moveTo(PXx(x), 0); c.lineTo(PXx(x), H); c.stroke(); } c.beginPath(); c.moveTo(0, PXy(7.8)); c.lineTo(W, PXy(7.8)); c.stroke();
    for (const x of [-8.1, -3.1, 2.9, 7.9]) for (const y of [0.0, 4.8, 9.6]) { c.fillStyle = "#6b665e"; c.beginPath(); c.arc(PXx(x), PXy(y), 5, 0, TAU); c.fill(); }
    if (D.sc !== "A") for (const b of D.corr) { const gr = c.createLinearGradient(0, PXy(b.y + 0.4), 0, PXy(b.y - 2.6)); gr.addColorStop(0, "rgba(146,64,14,.0)"); gr.addColorStop(0.25, `rgba(146,64,14,${D.sc === "C" ? 0.35 : 0.2})`); gr.addColorStop(1, "rgba(146,64,14,0)"); c.fillStyle = gr; c.fillRect(PXx(b.x - 0.5), PXy(b.y + 0.4), 0.9 * PX, 3 * PX); }
    for (const h of D.honey) { for (let i = 0; i < 70 * h.a; i++) { const a = r() * TAU, rr0 = Math.sqrt(r()) * h.s * 0.8; c.fillStyle = `rgba(40,38,34,${0.5 + 0.4 * r()})`; c.beginPath(); c.ellipse(PXx(h.x + Math.cos(a) * rr0), PXy(h.y + Math.sin(a) * rr0 * 0.7), 2 + r() * 5, 1.5 + r() * 3.5, r() * 3, 0, TAU); c.fill(); } }
    if (D.spall) { const s = D.spall; c.fillStyle = "#857f75"; c.beginPath(); for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU, rr0 = s.r * (0.75 + 0.35 * Math.sin(a * 3 + 1) * r()); c.lineTo(PXx(s.x + Math.cos(a) * rr0 * 1.3), PXy(s.y + Math.sin(a) * rr0)); } c.closePath(); c.fill();
      c.fillStyle = "rgba(60,56,50,.5)"; for (let i = 0; i < 60; i++) c.fillRect(PXx(s.x + (r() - 0.5) * s.r * 2), PXy(s.y + (r() - 0.5) * s.r * 1.4), 3, 3);
      c.strokeStyle = "#7c2d12"; c.lineWidth = 12; c.beginPath(); c.moveTo(PXx(s.x - s.r * 1.25), PXy(s.yb)); c.lineTo(PXx(s.x + s.r * 1.25), PXy(s.yb)); c.stroke();
      c.strokeStyle = "#9a3412"; c.lineWidth = 3; for (let x = s.x - s.r * 1.2; x < s.x + s.r * 1.2; x += 0.12) { c.beginPath(); c.moveTo(PXx(x), PXy(s.yb) - 7); c.lineTo(PXx(x + 0.05), PXy(s.yb) + 7); c.stroke(); } }
    for (const cr of D.cracks) {
      if (D.sc !== "A" && cr.w > 0.15) { c.strokeStyle = "rgba(248,250,252,.35)"; c.lineWidth = 6; c.beginPath(); cr.pts.forEach(([x, y], i) => i ? c.lineTo(PXx(x), PXy(y - 0.25)) : c.moveTo(PXx(x), PXy(y - 0.25))); c.stroke(); }
      c.strokeStyle = "#2f2b26"; c.lineWidth = Math.max(1.3, cr.w * 3.4); c.lineJoin = "round"; c.beginPath(); cr.pts.forEach(([x, y], i) => i ? c.lineTo(PXx(x), PXy(y)) : c.moveTo(PXx(x), PXy(y))); c.stroke(); }
  }
  /* ======= хэмжилт ======= */
  let M = null, sel = 24, mode = "", faceDirty = true, faceT0 = 0, anim = null, scan = null, last = null, rated = null, lastScr = "", scrT = 0;
  const newM = () => ({ reb: new Array(NPT).fill(null), upv: new Array(NPT).fill(null), cov: new Array(NPT).fill(null), hcp: new Array(NPT).fill(null), crk: [] });
  const nDone = (k) => k === "crk" ? M.crk.filter(Boolean).length : M[k].filter(Boolean).length;
  function doMeasure(k, method) {
    const x = ptX(k), y = ptY(k);
    if (method === "reb") { const Rt = Rfc(D.fc(x, y)) * Math.min(1.25, 1 + 0.008 * D.carb), Ri = [];
      for (let i = 0; i < 10; i++) Ri.push(Math.round(Rt + X.noise(2.0) - (Math.random() < 0.08 ? 7 : 0)));
      const av0 = Ri.reduce((a, b) => a + b, 0) / 10, keep = Ri.filter((v) => Math.abs(v - av0) <= 6), nd = 10 - keep.length, Rm = keep.reduce((a, b) => a + b, 0) / Math.max(1, keep.length);
      const Rc = Rm / (1 + 0.008 * D.carb), f = fcR(Rc); return M.reb[k] = { Ri, R: Rm, Rc, f, nd, bad: nd > 2 }; }
    if (method === "upv") { const v = D.V(x, y), t = LUPV / v + X.noise(0.4), vm = LUPV / t; return M.upv[k] = { t, v: vm, g: upvGrade(vm) }; }
    if (method === "cov") { const c = Math.round(D.cv(x, y) + X.noise(1.5)); return M.cov[k] = { c }; }
    if (method === "hcp") { const e = Math.round(D.E(x, y) + X.noise(8)); return M.hcp[k] = { e, cl: hcpClass(e) }; }
  }
  function crackMeasure(ci) {
    const cr = D.cracks[ci]; if (!cr) return null; const mid = cr.pts[cr.pts.length >> 1], v = D.V(mid[0], mid[1]) * 1000; // м/с → мм/мс
    const w = Math.max(0.02, Math.round((cr.w + X.noise(0.015)) / 0.02) * 0.02), t1 = 2 * Math.sqrt(150 ** 2 + cr.h ** 2) / v * 1000 + X.noise(0.25), t2 = 2 * Math.sqrt(300 ** 2 + cr.h ** 2) / v * 1000 + X.noise(0.25);
    const arg = (4 * t1 * t1 - t2 * t2) / Math.max(1e-6, t2 * t2 - t1 * t1), h = arg > 0 ? 150 * Math.sqrt(arg) : 0;
    return M.crk[ci] = { w, t1, t2, h, id: cr.id, type: cr.type };
  }
  function nearestCrack(x, y) { let bi = -1, bd = 1e9; D.cracks.forEach((c, i) => { const d = segDist(x, y, c.pts); if (d < bd) { bd = d; bi = i; } }); return bd < 1.0 ? bi : -1; }
  function crackPos(ci) { const cr = D.cracks[ci], mid = cr.pts[cr.pts.length >> 1]; return [clamp(mid[0], -9, 9), clamp(mid[1], 0.2, 11)]; }
  function rowFor(method, k, r) {
    const nm = NDM[method].s;
    if (method === "reb") X.row([nm, pname(k), `R̄ = ${nf(r.R, 1)} (${10 - r.nd}/10 уншилт)`, `f_c ≈ ${nf(r.f, 1)} МПа`, r.bad ? "> 2 уншилт хасагдсан — давтах" : `R засвар (d_c = ${nf(D.carb, 0)} мм)`]);
    else if (method === "upv") X.row([nm, pname(k), `t = ${nf(r.t, 1)} мкс (L = ${LUPV} мм)`, `V = ${nf(r.v, 2)} км/с`, r.g[1]]);
    else if (method === "cov") X.row([nm, pname(k), `c = ${r.c} мм`, "c_nom 50 / c_min 40 мм", r.c >= 40 ? "хангасан" : "дутуу ✗"]);
    else if (method === "hcp") X.row([nm, pname(k), `E = ${r.e} мВ (CSE)`, "ASTM C876", r.cl[1]]);
  }
  function rowCrack(r) { X.row([NDM.crk.s, `Ц${r.id}`, `w = ${nf(r.w, 2)} мм`, `h ≈ ${nf(r.h, 0)} мм (t₁ ${nf(r.t1, 1)}, t₂ ${nf(r.t2, 1)} мкс)`, r.w > 0.3 ? "w > 0.3 мм ✗" : r.w > 0.2 ? "w > 0.2 мм (XD/XS)" : "зөвшөөрөгдөх"]); }
  /* ---------- багажны нислэг ---------- */
  const _p = new T.Vector3(), _w = new T.Vector3();
  function workPos(x, y) { return new T.Vector3(x, y, ZF + 0.03); }
  function fly(tool, to, toQ, dur, arc, cb) { anim = { tool, p0: tool.g.position.clone(), q0: tool.g.quaternion.clone(), p1: to, q1: toQ, t: 0, dur, arc, cb }; }
  function toolOf() { return tools[p.m]; }
  function snapHome() { for (const k of Object.keys(tools)) { const t = tools[k]; t.g.position.copy(t.home); t.g.quaternion.copy(qHome); } anim = null; scan = null; delay = null; }
  function busy() { return !!anim || !!scan || !!delay; }
  function measureOne() {
    if (busy()) return; placeRing(); const t = toolOf(), method = p.m;
    if (method === "crk") { const ci = nearestCrack(ptX(sel), ptY(sel)); if (ci < 0) { X.note(`${pname(sel)} цэгийн 100 мм орчимд цууралт алга — цууралт дээрх цэгийг сонгоно уу`, true); return; }
      const [cx, cy] = crackPos(ci); fly(t, workPos(cx, cy), qWork, 0.7, 2.2, () => { const r = crackMeasure(ci); rowCrack(r); last = { method, r, k: sel, ci }; afterMeas(method); setTimeout0(() => fly(t, t.home.clone(), qHome, 0.7, 2.2, null), 0.6); }); return; }
    const k = sel; fly(t, workPos(ptX(k), ptY(k)), qWork, 0.7, 2.2, () => { const r = doMeasure(k, method); rowFor(method, k, r); last = { method, r, k }; afterMeas(method); setTimeout0(() => fly(t, t.home.clone(), qHome, 0.7, 2.2, null), 0.6); });
  }
  let delay = null; function setTimeout0(fn, s) { delay = { fn, t: s }; }
  function startScan() {
    if (busy()) { X.note("Багаж хэмжилт хийж байна", true); return; }
    const method = p.m; let list;
    if (method === "crk") { list = D.cracks.map((_, i) => i); if (!list.length) { X.note("Цууралт илрээгүй", true); return; } }
    else { list = []; for (let j = NJ - 1; j >= 0; j--) for (let ii = 0; ii < NI; ii++) { const i = (NJ - 1 - j) % 2 ? NI - 1 - ii : ii; list.push(j * NI + i); } }
    scan = { method, list, i: 0 }; nextScan();
  }
  function nextScan() {
    const s = scan; if (!s) return; const t = tools[s.method];
    if (s.i >= s.list.length) { scan = null; fly(t, t.home.clone(), qHome, 0.7, 2.2, null); scanDone(s.method); return; }
    const k = s.list[s.i]; let x, y; if (s.method === "crk") [x, y] = crackPos(k); else { x = ptX(k); y = ptY(k); sel = k; placeRing(); }
    fly(t, workPos(x, y), qWork, s.i === 0 ? 0.7 : (s.method === "crk" ? 0.45 : 0.16), s.i === 0 ? 2.2 : 0.15, () => {
      if (s.method === "crk") { const r = crackMeasure(k); last = { method: "crk", r, ci: k }; } else last = { method: s.method, r: doMeasure(k, s.method), k };
      faceDirty = true; s.i++; setTimeout0(nextScan, s.method === "crk" ? 0.35 : 0.06); });
  }
  function stats(a) { const n = a.length, m = a.reduce((x, y) => x + y, 0) / Math.max(1, n), sd = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, n - 1)); return { n, m, sd, min: Math.min(...a), max: Math.max(...a) }; }
  function pct(a, q) { const s = a.slice().sort((x, y) => x - y); return s[clamp(Math.floor(q * (s.length - 1)), 0, s.length - 1)]; }
  function scanDone(method) {
    afterMeas(method);
    if (method === "crk") { M.crk.forEach((r) => r && rowCrack(r)); return; }
    const sum = summary(method); if (sum) X.row([NDM[method].s, `тор ${sum.n} цэг`, sum.meas, sum.ind, `зэрэглэл ${sum.rate}`]);
  }
  function summary(method) {
    if (method === "crk") { const L = M.crk.filter(Boolean); if (!L.length) return null; const wm = Math.max(...L.map((r) => r.w)); return { n: L.length, meas: `w_max = ${nf(wm, 2)} мм`, ind: `${L.length} цууралт, h_max ≈ ${nf(Math.max(...L.map((r) => r.h)), 0)} мм`, rate: wm < 0.1 ? 1 : wm < 0.2 ? 2 : wm <= 0.3 ? 3 : wm < 1.0 ? 4 : 5, need: L.length >= Math.min(1, D.cracks.length) }; }
    const L = M[method].filter(Boolean); if (!L.length) return null; const n = L.length, need = n >= NPT / 2;
    if (method === "reb") { const f = L.filter((r) => !r.bad).map((r) => r.f); if (!f.length) return null; const s = stats(f), fis = Math.min(s.m - 1.48 * s.sd, s.min + 4), q = fis / 30;
      return { n, meas: `f_m = ${nf(s.m, 1)}, s = ${nf(s.sd, 1)} МПа`, ind: `f_ck,is = ${nf(fis, 1)} МПа (EN 13791)`, rate: q >= 1 ? 1 : q >= 0.9 ? 2 : q >= 0.8 ? 3 : q >= 0.65 ? 4 : 5, need, fis }; }
    if (method === "upv") { const v = L.map((r) => r.v), s = stats(v), v10 = pct(v, 0.1);
      return { n, meas: `V̄ = ${nf(s.m, 2)} км/с, V₁₀ = ${nf(v10, 2)}`, ind: `< 3.5 км/с: ${nf(100 * v.filter((q) => q < 3.5).length / n, 0)} %`, rate: v10 >= 4.5 ? 1 : v10 >= 4.0 ? 2 : v10 >= 3.5 ? 3 : v10 >= 3.0 ? 4 : 5, need }; }
    if (method === "cov") { const c = L.map((r) => r.c), s = stats(c), sh = c.filter((q) => q < 40).length / n;
      return { n, meas: `c̄ = ${nf(s.m, 0)} мм, c_min = ${s.min} мм`, ind: `c < 40 мм: ${nf(sh * 100, 0)} %`, rate: sh < 0.05 ? 1 : sh < 0.1 ? 2 : sh < 0.25 ? 3 : sh < 0.5 ? 4 : 5, need }; }
    if (method === "hcp") { const e = L.map((r) => r.e), s = stats(e), sh = e.filter((q) => q < -350).length / n;
      return { n, meas: `Ē = ${nf(s.m, 0)} мВ, E_min = ${s.min} мВ`, ind: `E < −350 мВ: ${nf(sh * 100, 0)} %`, rate: sh <= 0 ? 1 : sh < 0.05 ? 2 : sh < 0.15 ? 3 : sh < 0.3 ? 4 : 5, need }; }
  }
  function afterMeas(method) {
    faceDirty = true; chartUpd(); X.step({ reb: 1, upv: 2, cov: 3, hcp: 4, crk: 5 }[method]);
  }
  function rateAll() {
    const out = []; for (const k of Object.keys(NDM)) { const s = summary(k); if (s && s.need) out.push([k, s]); }
    if (!out.length) { X.note("Үнэлгээ хийхэд дор хаяж нэг аргаар торын 50 %-иас доошгүй цэгийг хэмжинэ үү", true); return; }
    const worst = Math.max(...out.map(([, s]) => s.rate)); rated = { list: out.map(([k, s]) => [k, s.rate]), R: worst };
    for (const [k, s] of out) X.row(["Үнэлгээ", NDM[k].s, s.meas, s.ind, `${s.rate} — ${RWORD[s.rate]}`]);
    X.row(["НИЙТ ТӨЛӨВ", SCN[p.scn].n.split(" — ")[0], `${out.length}/5 арга`, "хамгийн муу үзүүлэлт", `${worst} — ${RWORD[worst]}`]);
    const rec = [], has = (k, r) => out.some(([q, s]) => q === k && s.rate >= r);
    if (has("hcp", 3)) rec.push("хлоридын агууламжийг (EN 14629) өрөмдсөн дээжээр тодорхойлж, катодын хамгаалалт эсвэл бохирдсон бетоныг солих");
    if (has("crk", 4)) rec.push("≥ 0.3 мм цууралтыг эпокси шахалтаар (EN 1504-5) битүүмжилж, зэврэлтийн уртааш цууралтын дагуу бетоныг ил гаргаж арматурыг цэвэрлэх");
    if (has("cov", 3)) rec.push("хамгаалах үе дутуу хэсэгт силан импрегнац/бүрээс (EN 1504-2) хийх");
    if (has("reb", 3)) rec.push("Шмидт алхны үр дүнг гол сорьцоор (EN 12504-1, ≥ 3 ш) баталгаажуулах");
    if (has("upv", 3)) rec.push("хөндий/сийрэг хэсгийг (UPV < 3.5 км/с) зуурмагаар шахаж бөглөх");
    X.result(`<b>Төлөвийн үнэлгээ: ${worst} — ${RWORD[worst]}</b> (${SCN[p.scn].n}). Арга тус бүр: ${out.map(([k, s]) => `${NDM[k].s} ${s.rate}`).join(", ")}; нийт үнэлгээг <b>хамгийн муу</b> үзүүлэлтээр тогтоов. Карбонатжилтын гүн (фенолфталеин) d_c ≈ ${nf(D.carb, 0)} мм ${D.carb >= 35 ? "— арматурт хүрэх дөхсөн!" : "< хамгаалах үе"}. ${rec.length ? "Зөвлөмж: " + rec.join("; ") + "." : "Ердийн 2 жилийн давтамжтай үзлэгээр ажиглана."}`);
    X.step(6); chartRate();
  }
  /* ---------- нүүр зурах ---------- */
  function drawFace() {
    const c = fcx; c.drawImage(bcv, 0, 0);
    const meth = p.m, cell = 1.5 * PX;
    if (p.map && meth !== "crk") { const sc = CSC[meth]; c.font = F(21, 800); c.textAlign = "center"; c.textBaseline = "middle";
      M[meth].forEach((r, k) => { if (!r) return; const v = meth === "reb" ? r.f : meth === "upv" ? r.v : meth === "cov" ? r.c : r.e, x = PXx(ptX(k)), y = PXy(ptY(k));
        c.globalAlpha = 0.58; c.fillStyle = ramp(sc, v); c.fillRect(x - cell / 2, y - cell / 2, cell, cell); c.globalAlpha = 1;
        txt(c, meth === "upv" ? nf(v, 2) : meth === "reb" ? nf(v, 0) : String(v), x, y + 20, { f: F(20, 800), a: "center", c: "#0f172a", halo: "rgba(255,255,255,.8)", hw: 4 }); }); }
    c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = 2.2;
    for (let i = 0; i < NI; i++) { c.beginPath(); c.moveTo(PXx(GX(i)), PXy(GY(NJ - 1) + 0.75)); c.lineTo(PXx(GX(i)), PXy(GY(0) - 0.75)); c.stroke(); }
    for (let j = 0; j < NJ; j++) { c.beginPath(); c.moveTo(PXx(GX(0) - 0.75), PXy(GY(j))); c.lineTo(PXx(GX(NI - 1) + 0.75), PXy(GY(j))); c.stroke(); }
    for (let i = 0; i < NI; i++) txt(c, GCOL[i], PXx(GX(i)), PXy(GY(NJ - 1) + 1.15), { f: F(34, 800), a: "center", c: "#f8fafc", halo: "rgba(30,41,59,.6)" });
    for (let j = 0; j < NJ; j++) txt(c, String(NJ - j), PXx(GX(0) - 1.15), PXy(GY(j)), { f: F(34, 800), a: "center", c: "#f8fafc", halo: "rgba(30,41,59,.6)" });
    if (meth === "crk" || p.map) for (const cr of D.cracks) { const r = M.crk[cr.id - 1], mid = cr.pts[cr.pts.length >> 1];
      txt(c, r ? `Ц${cr.id}: ${nf(r.w, 2)} мм / ${nf(r.h, 0)} мм` : `Ц${cr.id}`, PXx(mid[0]) + 14, PXy(mid[1]) - 16, { f: F(meth === "crk" ? 26 : 20, 800), c: r ? (r.w > 0.3 ? "#b91c1c" : "#0f172a") : "#1e293b", halo: "rgba(255,255,255,.85)", hw: 5 }); }
    faceT.needsUpdate = true; faceDirty = false;
  }
  function placeRing() { ring.position.set(ptX(sel), ptY(sel), ZF + 0.06); }
  /* ---------- график ---------- */
  function chartUpd() {
    const m = p.m;
    if (rated && mode === "rate") return chartRate();
    if (m === "reb") { X.bars([]); X.chartCfg({ x: "Засвартай дахилтын тоо R", y: "Шахалтын бат бэх f_c, МПа", type: "both", xr: [15, 55], yr: [0, 70], series: [{ n: "тохируулгын муруй (хэвтээ)", c: "#94a3b8" }, { n: "хэмжсэн цэгүүд", c: "#2563eb" }], lines: [{ y: 30, n: "f_ck = 30 МПа (C30/37)", c: "#e11d48" }] });
      const cur = []; for (let R = 15; R <= 55; R += 5) cur.push([R, fcR(R)]); X.plotSet(0, cur); X.plotSet(1, M.reb.filter((r) => r && !r.bad).map((r) => [r.Rc, r.f]).sort((a, b) => a[0] - b[0])); return; }
    X.chartCfg({ x: { upv: "Чанарын зэрэг (IS 13311-1)", cov: "Хамгаалах үе c, мм", hcp: "Потенциал E, мВ (CSE) — ASTM C876", crk: "Цууралт" }[m], y: m === "crk" ? "Өргөн w, мм" : "Цэгийн тоо", type: "line", xr: undefined, yr: undefined,
      lines: m === "crk" ? [{ y: 0.3, n: "0.3 мм (XC)", c: "#e11d48" }, { y: 0.2, n: "0.2 мм (XD/XS)", c: "#f59e0b" }] : [] });
    if (m === "upv") { const c = [0, 0, 0, 0]; M.upv.forEach((r) => { if (r) c[r.g[0] - 1]++; }); X.bars([["> 4.5 маш сайн", c[0], "#15803d"], ["3.5–4.5 сайн", c[1], "#22c55e"], ["3.0–3.5 дунд", c[2], "#f59e0b"], ["< 3.0 эргэлзээтэй", c[3], "#dc2626"]]); }
    else if (m === "cov") { const b = [[0, 30], [30, 40], [40, 50], [50, 60], [60, 99]], c = b.map(() => 0); M.cov.forEach((r) => { if (r) c[b.findIndex(([a, z]) => r.c >= a && r.c < z)]++; }); X.bars(b.map(([a, z], i) => [i === 0 ? "< 30" : i === 4 ? "≥ 60" : `${a}–${z}`, c[i], ["#dc2626", "#f97316", "#eab308", "#22c55e", "#2563eb"][i]])); }
    else if (m === "hcp") { const c = [0, 0, 0]; M.hcp.forEach((r) => { if (r) c[r.cl[0] - 1]++; }); X.bars([["> −200 (<10 %)", c[0], "#16a34a"], ["−200…−350", c[1], "#f59e0b"], ["< −350 (>90 %)", c[2], "#dc2626"]]); }
    else X.bars(D.cracks.map((cr, i) => { const r = M.crk[i]; return [`Ц${cr.id}`, r ? +r.w.toFixed(2) : 0, r ? (r.w > 0.3 ? "#dc2626" : r.w > 0.2 ? "#f59e0b" : "#16a34a") : "#cbd5e1"]; }));
  }
  function chartRate() { mode = "rate"; X.chartCfg({ x: "Арга", y: "Төлөвийн зэрэглэл (1 — сайн … 5 — аюултай)", type: "line", xr: undefined, yr: [0, 5], lines: [{ y: 3, n: "3 — ажиглах", c: "#f59e0b" }, { y: 4, n: "4 — засвар", c: "#e11d48" }] });
    X.bars(rated.list.map(([k, r]) => [NDM[k].s, r, RCOL[r]]).concat([["НИЙТ", rated.R, RCOL[rated.R]]])); }
  /* ---------- дэлгэц, шошго ---------- */
  function screenUpd() {
    const m = p.m; let L;
    if (!last || last.method !== m) L = [NDM[m].s, `цэг ${pname(sel)}`, `хэмжсэн ${nDone(m)}${m === "crk" ? "/" + D.cracks.length : "/" + NPT}`, scan ? "▶ скан хийж байна" : "бэлэн"];
    else { const r = last.r;
      if (m === "reb") L = [`R̄ = ${nf(r.R, 1)}  (${10 - r.nd}/10)`, `R_засв = ${nf(r.Rc, 1)}`, `f_c ≈ ${nf(r.f, 1)} МПа`, `${pname(last.k)} · ${nDone(m)}/${NPT}`];
      else if (m === "upv") L = [`t = ${nf(r.t, 1)} мкс`, `V = ${nf(r.v, 2)} км/с`, r.g[1], `${pname(last.k)} · ${nDone(m)}/${NPT}`];
      else if (m === "cov") L = [`c = ${r.c} мм`, "Ø20 · c_nom 50", r.c >= 40 ? "хангасан" : "ДУТУУ", `${pname(last.k)} · ${nDone(m)}/${NPT}`];
      else if (m === "hcp") L = [`E = ${r.e} мВ`, "CSE, 20 °C", r.cl[1].split(" (")[0], `${pname(last.k)} · ${nDone(m)}/${NPT}`];
      else L = [`Ц${r.id}: w = ${nf(r.w, 2)} мм`, `t₁ ${nf(r.t1, 1)} t₂ ${nf(r.t2, 1)}`, `h ≈ ${nf(r.h, 0)} мм`, `${nDone(m)}/${D.cracks.length} цууралт`]; }
    const s = L.join("|"); if (s !== lastScr) { lastScr = s; dev.scr.set(L); }
  }
  function lblUpd() {
    const t = toolOf(); if (anim || scan) { lbT.pos[0] = t.g.position.x; lbT.pos[1] = t.g.position.y + 0.85; lbT.pos[2] = t.g.position.z + 0.5; } else { lbT.pos[0] = ptX(sel); lbT.pos[1] = ptY(sel) + 0.8; lbT.pos[2] = ZF + 0.3; }
    let s = `${pname(sel)}`; const m = p.m;
    if (last && last.method === m) { const r = last.r; s = m === "reb" ? `${pname(last.k)}: R̄ ${nf(r.R, 1)} → f_c ${nf(r.f, 0)} МПа` : m === "upv" ? `${pname(last.k)}: V = ${nf(r.v, 2)} км/с` : m === "cov" ? `${pname(last.k)}: c = ${r.c} мм` : m === "hcp" ? `${pname(last.k)}: E = ${r.e} мВ` : `Ц${r.id}: w ${nf(r.w, 2)} мм, h ${nf(r.h, 0)} мм`; }
    setL(lbT, s);
  }
  function cables() {
    const m = p.m, t = toolOf(); cab.line.visible = m === "upv" || m === "cov" || m === "hcp"; refW.line.visible = m === "hcp"; clampM.visible = m === "hcp";
    if (cab.line.visible) { t.g.updateMatrixWorld(); t.g.localToWorld(_w.set(0, 0, t.len)); dev.g.updateMatrixWorld(); dev.g.localToWorld(_p.set(-1.0, 0.5, 0.66)); cab.set([_p.x, _p.y, _p.z], [_w.x, _w.y, _w.z], 0.5 + 0.08 * Math.abs(_w.z - _p.z)); }
    if (refW.line.visible) { const cx = D.spall ? D.spall.x - D.spall.r : -8.6, cy = D.spall ? D.spall.yb : 0.6; clampM.position.set(cx, cy - 0.12, ZF + 0.03); dev.g.localToWorld(_p.set(-0.6, 0.5, 0.66)); refW.set([_p.x, _p.y, _p.z], [cx, cy, ZF + 0.15], 0.8); }
  }
  function regen() { snapHome(); gen(); M = newM(); last = null; rated = null; mode = ""; faceDirty = true; X.clearRows(); X.result(null); chartUpd(); }

  const I = {
    title: "Бетон тулгуурын үл эвдэх сорил: Шмидт алх, хэт авиа, хамгаалах үе, хагас элемент, цууралт",
    goal: "Ашиглалтын гүүрийн бетон тулгуурын нүүрэнд <b>150 мм-ийн тор</b> тэмдэглэж, үзлэгийн тавцан дээрээс таван үл эвдэх аргаар хэмжилт хийнэ: <b>Шмидт алхаар</b> бат бэхийг, <b>хэт авианы импульсийн хурдаар</b> бетоны нэгэн төрөл, хөндийг, <b>ковермерээр</b> хамгаалах үеийн зураглалыг, <b>хагас элементийн потенциалаар</b> (ASTM C876) арматурын зэврэлтийн магадлалыг, цууралтын <b>өргөн, гүнийг</b> тодорхойлж, үр дүнг нэгтгэн <b>1–5 төлөвийн зэрэглэл</b>, засварын зөвлөмж гаргана.",
    kit: ["Үзлэгийн тавцан (хашлагатай), хамгаалалтын бүс, торын шохой, фенолфталеины 1 % уусмал", "Шмидт алх N (2.207 Ж), шалгах ган цагираг (R = 80 ± 2)", "UPV багаж: 54 кГц хувиргагч ×2, холбох гель, шалгах саваа (25.0 мкс)", "Ковермер (эргүүлэг гүйдэл), Ø8–Ø32 арматурын тохиргоо", "Хагас элемент: Cu/CuSO₄ жишиг электрод, өндөр эсэргүүцэлтэй вольтметр (> 10 МОм), арматурт холбох хавчаар", "Цууралтын микроскоп ×40 (0.02 мм), харьцуулах карт"],
    theory: `<p><b>Шмидт алх</b> (EN 12504-2, ASTM C805): цэг бүрт 10 цохилт, дунджаас ±6-аас их зөрүүтэйг хасна (> 2 хасагдвал давтана). Карбонатжсан үе гадаргууг хатууруулж R-г өсгөдөг тул R<sub>засв</sub> = R̄/(1 + 0.008·d<sub>c</sub>). Тохируулгын муруй (хэвтээ): <b>f<sub>c</sub> ≈ 0.066·R<sup>1.74</sup></b> МПа. Бетоны бодит бат бэх (EN 13791): <b>f<sub>ck,is</sub> = min(f<sub>m</sub> − 1.48·s; f<sub>min</sub> + 4)</b> — гол сорьцоор баталгаажуулна.</p>
<p><b>Хэт авианы хурд</b> (EN 12504-4): шууд дамжуулалт V = L/t (L = 800 мм). IS 13311-1: V > 4.5 км/с маш сайн, 3.5–4.5 сайн, 3.0–3.5 дунд, < 3.0 эргэлзээтэй (хөндий, сийрэг). <b>Цууралтын гүн</b> (BS 1881-203): хувиргагчийг цууралтаас x = 150 ба 300 мм-т тэгш хэмтэй тавьж t₁, t₂ хэмжинэ: <b>h = x·√[(4t₁² − t₂²)/(t₂² − t₁²)]</b>.</p>
<p><b>Хамгаалах үе</b> (BS 1881-204): эргүүлэг гүйдлийн ковермер ±2 мм (Ø20 арматурын тохиргоо). Обьектын зураг төсөлд c<sub>nom</sub> = 50 мм, гүйцэтгэлийн хазайлт Δc<sub>dev</sub> = 10 мм тул зөвшөөрөгдөх доод утга <b>c<sub>min</sub> = 40 мм</b>; үүнээс бага хэсэгт хлорид, карбонатжилт арматурт хурдан хүрнэ. (Харьцуулахад шинэ гүүрт EN 1992-1-1-ээр XD3, S4 ангид c<sub>min,dur</sub> = 45 мм, c<sub>nom</sub> = 55 мм.)</p>
<p><b>Хагас элементийн потенциал</b> (ASTM C876, Cu/CuSO₄): E > −200 мВ — зэврэлтийн магадлал < 10 %, −200…−350 мВ — тодорхойгүй, E < −350 мВ — > 90 %. Гадаргууг чийгшүүлж, «−» утсыг ил гарсан арматурт холбоно. <b>Цууралтын зөвшөөрөгдөх өргөн</b> (EN 1992): XC — 0.3 мм, XD/XS — 0.2 мм.</p>
<p><b>Төлөвийн зэрэглэл</b>: арга тус бүрийг 1–5-аар үнэлж (бат бэх f<sub>ck,is</sub>/f<sub>ck</sub>, V<sub>10 %</sub>, c < 40 мм хувь, E < −350 мВ хувь, w<sub>max</sub>), нийт үнэлгээг хамгийн муу үзүүлэлтээр тогтооно: 1 — маш сайн, 2 — сайн, 3 — хангалттай, 4 — муу, 5 — аюултай.</p>`,
    safety: "Үзлэгийн тавцан дээр хамгаалалтын бүс зүүж бэхэлгээний цэгт холбоно, малгай, нүдний шил өмсөнө. Гүүрэн доорх замын хөдөлгөөнийг хааж тэмдэг байрлуулна. Фенолфталеин ба зэсийн сульфатын уусмалтай бээлийтэй ажиллана (арьс, нүд цочроох). Хагас элементийн хэмжилтэд арматурыг ил гаргахдаа зүсэх/өрөмдөх багажаар хамгаалалтын хэрэгсэлтэй ажиллана; цахилгаан холболтыг хуурай гараар хийнэ.",
    steps: ["Тавцан дээр торыг тэмдэглэж, обьектын хувилбар (нас, төлөв)-ыг сонго", "Шмидт алхаар 10 цохилт/цэг, ASTM C805-аар дундажлаж f_c-г үнэл", "Хэт авианы хурдаар бетоны чанарын зэрэг, хөндийг тодорхойл", "Ковермерээр арматурын хамгаалах үеийн зураглал хий", "Хагас элементийн потенциалын зураглал (ASTM C876) — зэврэлтийн магадлал", "Цууралтын өргөн, гүнийг (BS 1881-203) хэмж", "Үр дүнг нэгтгэж төлөвийн зэрэглэл (1–5), зөвлөмж гарга"],
    params: [
      { k: "scn", n: "Обьектын хувилбар", opts: Object.keys(SCN).map((k) => [k, SCN[k].n]), v: "B" },
      { k: "seed", n: "Гэмтлийн байршлын хувилбар №", min: 1, max: 20, step: 1, v: 3 },
      { k: "m", n: "Сорилын арга", opts: Object.keys(NDM).map((k) => [k, NDM[k].n]), v: "reb" },
      { k: "map", n: "Тор дээр карт (өнгөт зураглал) харуулах", bool: true, v: true },
    ],
    actions: [{ k: "meas", n: "Сонгосон цэгт хэмжих", icon: "search", pri: true }, { k: "scan", n: "Бүх торыг хэмжих (скан)", icon: "play" }, { k: "next", n: "Дараагийн цэг", icon: "plus" }, { k: "rate", n: "Төлөв үнэлэх (1–5)", icon: "check" }],
    chart: { x: "Засвартай дахилтын тоо R", y: "Шахалтын бат бэх f_c, МПа", type: "both", series: [{ n: "тохируулгын муруй (хэвтээ)", c: "#94a3b8" }, { n: "хэмжсэн цэгүүд", c: "#2563eb" }] },
    cols: ["Арга", "Цэг", "Хэмжсэн", "Үзүүлэлт", "Ангилал / тэмдэглэл"],
    view: { pos: [0.8, 7.6, 19.0], target: [0, 4.0, -2.0] },
    reset() { sel = 24; regen(); placeRing(); drawFace(); screenUpd(); lblUpd(); cables(); },
    onParam(k) {
      if (k === "scn" || k === "seed") { regen(); X.step(0); X.note("Шинэ обьект: хэмжилтийг эхнээс нь хийнэ"); }
      if (k === "m") { if (busy()) snapHome(); mode = ""; chartUpd(); }
      faceDirty = true; screenUpd(); cables();
    },
    onAction(k) {
      if (k === "meas") { if (busy()) { X.note("Багаж хэмжилт хийж байна", true); return; } measureOne(); return; }
      if (k === "scan") { startScan(); return; }
      if (k === "next") { if (scan) return; sel = (sel + 1) % NPT; placeRing(); lblUpd(); screenUpd(); return; }
      if (k === "rate") { rateAll(); return; }
    },
    tick(dt) {
      if (delay) { delay.t -= dt; if (delay.t <= 0) { const f = delay.fn; delay = null; f(); } }
      if (anim) { const a = anim; a.t += dt; const s = smo(a.t / a.dur); a.tool.g.position.lerpVectors(a.p0, a.p1, s); a.tool.g.position.y += a.arc * Math.sin(Math.PI * s); a.tool.g.quaternion.copy(a.q0).slerp(a.q1, s);
        if (a.t >= a.dur) { anim = null; a.tool.g.position.copy(a.p1); a.tool.g.quaternion.copy(a.q1); a.cb?.(); } }
      faceT0 += dt; if (faceDirty && faceT0 > 0.15) { faceT0 = 0; drawFace(); }
      scrT += dt; if (scrT > 0.2) { scrT = 0; screenUpd(); lblUpd(); }
      cables();
    },
    read() {
      const x = ptX(sel), y = ptY(sel), m = p.m, rows = [["Обьект", SCN[p.scn].n], ["Сонгосон цэг", pname(sel)], ["Карбонатжилтын гүн d_c (фенолфталеин)", nf(D.carb, 0), "мм"]];
      const r = m === "crk" ? null : M[m][sel];
      if (m === "reb") rows.push(["Уншилтууд R_i", r ? r.Ri.join(" ") : "—"], ["R̄ / R_засв", r ? `${nf(r.R, 1)} / ${nf(r.Rc, 1)}` : "—"], ["f_c (тохируулга)", r ? nf(r.f, 1) : "—", "МПа"]);
      else if (m === "upv") rows.push(["Дамжих хугацаа t", r ? nf(r.t, 1) : "—", "мкс"], ["Импульсийн хурд V", r ? nf(r.v, 2) : "—", "км/с"], ["Чанарын зэрэг", r ? r.g[1] : "—"]);
      else if (m === "cov") rows.push(["Хамгаалах үе c", r ? String(r.c) : "—", "мм"], ["Шаардлага c_nom / c_min", "50 / 40", "мм"]);
      else if (m === "hcp") rows.push(["Потенциал E (CSE)", r ? String(r.e) : "—", "мВ"], ["Зэврэлтийн магадлал", r ? r.cl[1] : "—"]);
      else { const ci = nearestCrack(x, y), q = ci >= 0 ? M.crk[ci] : null; rows.push(["Ойрын цууралт", ci >= 0 ? `Ц${D.cracks[ci].id} — ${D.cracks[ci].type}` : "алга"], ["Өргөн w", q ? nf(q.w, 2) : "—", "мм"], ["Гүн h (BS 1881-203)", q ? nf(q.h, 0) : "—", "мм"]); }
      const s = summary(m); rows.push(["Хэмжсэн цэг", `${nDone(m)} / ${m === "crk" ? D.cracks.length : NPT}`]); if (s) rows.push(["Нэгтгэл", `${s.meas}; ${s.ind}`], ["Аргын зэрэглэл", `${s.rate} — ${RWORD[s.rate]}`]);
      if (rated) rows.push(["Нийт төлөв", `${rated.R} — ${RWORD[rated.R]}`]);
      return rows;
    },
    busy: () => busy(),
    snap: () => ({ sel, reb: M.reb.map((r) => r ? +r.R.toFixed(2) : null), upv: M.upv.map((r) => r ? +r.t.toFixed(2) : null), cov: M.cov.map((r) => r ? r.c : null), hcp: M.hcp.map((r) => r ? r.e : null), crk: M.crk.map((r) => r ? [r.w, +r.t1.toFixed(2), +r.t2.toFixed(2)] : null) }),
    load(s) {
      if (!s || !D) return; sel = clamp(+s.sel || 0, 0, NPT - 1);
      const ok = (a) => Array.isArray(a) && a.length === NPT;
      if (ok(s.reb)) M.reb = s.reb.map((R) => R == null ? null : { Ri: [], R: +R, Rc: R / (1 + 0.008 * D.carb), f: fcR(R / (1 + 0.008 * D.carb)), nd: 0, bad: false });
      if (ok(s.upv)) M.upv = s.upv.map((t) => t == null ? null : { t: +t, v: LUPV / t, g: upvGrade(LUPV / t) });
      if (ok(s.cov)) M.cov = s.cov.map((c) => c == null ? null : { c: +c });
      if (ok(s.hcp)) M.hcp = s.hcp.map((e) => e == null ? null : { e: +e, cl: hcpClass(+e) });
      if (Array.isArray(s.crk)) M.crk = s.crk.map((q, i) => { if (!q || !D.cracks[i]) return null; const [w, t1, t2] = q, arg = (4 * t1 * t1 - t2 * t2) / Math.max(1e-6, t2 * t2 - t1 * t1); return { w, t1, t2, h: arg > 0 ? 150 * Math.sqrt(arg) : 0, id: D.cracks[i].id, type: D.cracks[i].type }; });
      placeRing(); faceDirty = true; chartUpd(); },
  };
  return I;
}

/* ======================= shm — бүтээцийн мониторинг ======================= */
/* --- SHM тоон загвар (FEM, хувийн утга, нөлөөллийн шугам) --- */
const LEL = 5, NEL = 20, NNO = 21, SUPN = [0, 6, 14, 20], EI0 = 36e9 * 4.2, MBR = 20000, YBOT = 1.3, YTOP = 0.9, NMOD = 5, KRMAX = 3 * EI0 / 30;
const SENS = [10, 20, 40, 50, 60, 80, 90]; // хурдатгал мэдрэгч A1…A7, м
const SGX = [15, 50, 30]; // деформаци: SG1 1-р алгал (доод), SG2 2-р алгал (доод), SG3 P1 тулгуур дээр (дээд)
const frT = (tC) => clamp(-tC / 15, 0, 1);
const eiT = (tC) => (1 - 0.0025 * (tC - 10)) * (1 + 0.04 * frT(tC));
const DMID = [[2, 3], [9, 10], [16, 17]];
const dmgEl = (e, span) => !!span && DMID[span - 1].includes(e);
function feAsm(span, sev, kr) {
  const nd = NNO * 2, K = new Float64Array(nd * nd), Mm = new Float64Array(nd * nd), l = LEL;
  const ke = [12, 6 * l, -12, 6 * l, 6 * l, 4 * l * l, -6 * l, 2 * l * l, -12, -6 * l, 12, -6 * l, 6 * l, 2 * l * l, -6 * l, 4 * l * l];
  const me = [156, 22 * l, 54, -13 * l, 22 * l, 4 * l * l, 13 * l, -3 * l * l, 54, 13 * l, 156, -22 * l, -13 * l, -3 * l * l, -22 * l, 4 * l * l];
  for (let e = 0; e < NEL; e++) {
    const k = EI0 * (dmgEl(e, span) ? 1 - sev : 1) / l ** 3, m = MBR * l / 420, d = [2 * e, 2 * e + 1, 2 * e + 2, 2 * e + 3];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { K[d[i] * nd + d[j]] += k * ke[i * 4 + j]; Mm[d[i] * nd + d[j]] += m * me[i * 4 + j]; }
  }
  K[1 * nd + 1] += kr; K[(nd - 1) * nd + nd - 1] += kr;
  const fr = []; for (let i = 0; i < nd; i++) if (!(i % 2 === 0 && SUPN.includes(i / 2))) fr.push(i);
  const n = fr.length, Kr = new Float64Array(n * n), Mr = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { Kr[i * n + j] = K[fr[i] * nd + fr[j]]; Mr[i * n + j] = Mm[fr[i] * nd + fr[j]]; }
  return { Kr, Mr, n, fr, nd };
}
function chol(A, n) { const L = new Float64Array(n * n); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i * n + j]; for (let k = 0; k < j; k++) s -= L[i * n + k] * L[j * n + k]; if (i === j) L[i * n + i] = Math.sqrt(Math.max(s, 1e-30)); else L[i * n + j] = s / L[j * n + j]; } return L; }
function fwdL(L, b, n) { for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i * n + k] * b[k]; b[i] = s / L[i * n + i]; } }
function bwdLT(L, b, n) { for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let k = i + 1; k < n; k++) s -= L[k * n + i] * b[k]; b[i] = s / L[i * n + i]; } }
// Жакобийн эргүүлэлтийн арга (тэгш хэмт A) → хувийн утга w, хувийн вектор V (баганаар)
function jacobi(A, n) {
  const V = new Float64Array(n * n); for (let i = 0; i < n; i++) V[i * n + i] = 1;
  for (let sw = 0; sw < 60; sw++) {
    let off = 0, dia = 0; for (let i = 0; i < n; i++) { dia += A[i * n + i] ** 2; for (let j = i + 1; j < n; j++) off += A[i * n + j] ** 2; } if (off < 1e-24 * dia) break;
    for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) { const apq = A[p * n + q]; if (Math.abs(apq) < 1e-300) continue;
      const th = (A[q * n + q] - A[p * n + p]) / (2 * apq), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const akp = A[k * n + p], akq = A[k * n + q]; A[k * n + p] = c * akp - s * akq; A[k * n + q] = s * akp + c * akq; }
      for (let k = 0; k < n; k++) { const apk = A[p * n + k], aqk = A[q * n + k]; A[p * n + k] = c * apk - s * aqk; A[q * n + k] = s * apk + c * aqk; }
      for (let k = 0; k < n; k++) { const vkp = V[k * n + p], vkq = V[k * n + q]; V[k * n + p] = c * vkp - s * vkq; V[k * n + q] = s * vkp + c * vkq; } }
  }
  return { w: Array.from({ length: n }, (_, i) => A[i * n + i]), V };
}
// K·φ = ω²·M·φ → массаар нормчилсон эхний NMOD хэлбэр (бүрэн DOF вектор)
function feModes(span, sev, kr) {
  const { Kr, Mr, n, fr, nd } = feAsm(span, sev, kr), L = chol(Mr, n), A = new Float64Array(n * n), Y = new Float64Array(n * n), col = new Float64Array(n);
  for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) col[i] = Kr[i * n + j]; fwdL(L, col, n); for (let i = 0; i < n; i++) Y[i * n + j] = col[i]; }
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) col[j] = Y[i * n + j]; fwdL(L, col, n); for (let j = 0; j < n; j++) A[i * n + j] = col[j]; }
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const v = 0.5 * (A[i * n + j] + A[j * n + i]); A[i * n + j] = A[j * n + i] = v; }
  const { w, V } = jacobi(A, n), ord = w.map((_, i) => i).sort((a, b) => w[a] - w[b]), modes = [];
  for (let m = 0; m < NMOD; m++) { const i = ord[m]; for (let k = 0; k < n; k++) col[k] = V[k * n + i]; bwdLT(L, col, n);
    const phi = new Float64Array(nd); fr.forEach((d, k) => { phi[d] = col[k]; });
    let mx = 0; for (let d = 0; d < nd; d += 2) if (Math.abs(phi[d]) > Math.abs(mx) + 1e-12) mx = phi[d]; if (mx < 0) for (let d = 0; d < nd; d++) phi[d] = -phi[d];
    modes.push({ w: Math.sqrt(Math.max(w[i], 0)), phi }); }
  return { modes, Kr, n, fr, nd };
}
function shapeAt(phi, x) { const xx = clamp(x, 0, 100), e = Math.min(NEL - 1, Math.floor(xx / LEL)), l = LEL, s = (xx - e * l) / l, d = 2 * e, s2 = s * s, s3 = s2 * s;
  return (1 - 3 * s2 + 2 * s3) * phi[d] + l * (s - 2 * s2 + s3) * phi[d + 1] + (3 * s2 - 2 * s3) * phi[d + 2] + l * (-s2 + s3) * phi[d + 3]; }
function curvAt(phi, x) { const xx = clamp(x, 0, 100), e = Math.min(NEL - 1, Math.floor(xx / LEL)), l = LEL, s = (xx - e * l) / l, d = 2 * e;
  return ((-6 + 12 * s) * phi[d] + l * (-4 + 6 * s) * phi[d + 1] + (6 - 12 * s) * phi[d + 2] + l * (-2 + 6 * s) * phi[d + 3]) / (l * l); }
const eiAt = (x, span, sev) => EI0 * (dmgEl(Math.min(NEL - 1, Math.floor(clamp(x, 0, 100) / LEL)), span) ? 1 - sev : 1);
// Моментийн нөлөөллийн шугам (1 Н доош чиглэсэн хүч, 1 м алхам): IL[s][x]
function momentIL(span, sev) {
  const { Kr, n, fr, nd } = feAsm(span, sev, 0), L = chol(Kr, n), b = new Float64Array(n), u = new Float64Array(nd), out = SGX.map(() => new Float64Array(101));
  for (let xi = 0; xi <= 100; xi++) { const e = Math.min(NEL - 1, Math.floor(xi / LEL)), l = LEL, s = (xi - e * l) / l, s2 = s * s, s3 = s2 * s, d = 2 * e, F = new Float64Array(nd);
    F[d] = -(1 - 3 * s2 + 2 * s3); F[d + 1] = -l * (s - 2 * s2 + s3); F[d + 2] = -(3 * s2 - 2 * s3); F[d + 3] = -l * (-s2 + s3);
    for (let k = 0; k < n; k++) b[k] = F[fr[k]]; fwdL(L, b, n); bwdLT(L, b, n); u.fill(0); fr.forEach((dd, k) => { u[dd] = b[k]; });
    SGX.forEach((xs, si) => { out[si][xi] = eiAt(xs, span, sev) * curvAt(u, xs); }); }
  return out;
}
// Температурын хүснэгт: хөлдөлтийн зэрэг fr = 0…1 (тулгуурын эргэлтийн пүрш, асфальтын хатуурал)
function feTable(span, sev) { const tab = [0, 0.25, 0.5, 0.75, 1].map((f) => feModes(span, sev, f * KRMAX).modes);
  for (let i = 1; i < tab.length; i++) tab[i].forEach((m, k) => { let dot = 0; for (let d = 0; d < m.phi.length; d += 2) dot += m.phi[d] * tab[0][k].phi[d]; if (dot < 0) for (let d = 0; d < m.phi.length; d++) m.phi[d] = -m.phi[d]; });
  return tab; }
function tabFreq(tab, tC, m) { const s = frT(tC) * 4, i0 = Math.min(3, Math.floor(s)), t = s - i0; return lerp(tab[i0][m].w, tab[i0 + 1][m].w, t) * Math.sqrt(eiT(tC)) / TAU; }
const MAC = (a, b) => { let ab = 0, aa = 0, bb = 0; for (let i = 0; i < a.length; i++) { ab += a[i] * b[i]; aa += a[i] * a[i]; bb += b[i] * b[i]; } return aa > 0 && bb > 0 ? ab * ab / (aa * bb) : 0; };
function solveSmall(A, b, n) { const M = A.slice(), x = b.slice(); for (let k = 0; k < n; k++) { let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(M[i * n + k]) > Math.abs(M[p * n + k])) p = i; if (Math.abs(M[p * n + k]) < 1e-12) return null;
  if (p !== k) { for (let j = 0; j < n; j++) { const t = M[k * n + j]; M[k * n + j] = M[p * n + j]; M[p * n + j] = t; } const t = x[k]; x[k] = x[p]; x[p] = t; }
  for (let i = k + 1; i < n; i++) { const f = M[i * n + k] / M[k * n + k]; for (let j = k; j < n; j++) M[i * n + j] -= f * M[k * n + j]; x[i] -= f * x[k]; } }
  for (let i = n - 1; i >= 0; i--) { let s = x[i]; for (let j = i + 1; j < n; j++) s -= M[i * n + j] * x[j]; x[i] = s / M[i * n + i]; } return x; }
// f = a + b·max(T,0) + c·min(T,0) (0 °C-д хугарсан хоёр шугам); зөвхөн хэлбэлзэлтэй регрессорыг ашиглана
function fitBL(pts) {
  const reg = [(T) => 1, (T) => Math.max(T, 0), (T) => Math.min(T, 0)], use = [0];
  for (const k of [1, 2]) { const v = pts.map(([T]) => reg[k](T)), m = v.reduce((a, b) => a + b, 0) / v.length; if (v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length > 0.25) use.push(k); }
  const n = use.length, A = new Array(n * n).fill(0), b = new Array(n).fill(0);
  for (const [T, f] of pts) { const r = use.map((k) => reg[k](T)); for (let i = 0; i < n; i++) { b[i] += r[i] * f; for (let j = 0; j < n; j++) A[i * n + j] += r[i] * r[j]; } }
  const c = solveSmall(A, b, n) || [pts.reduce((a, q) => a + q[1], 0) / pts.length].concat(new Array(n - 1).fill(0)), co = [0, 0, 0]; use.forEach((k, i) => { co[k] = c[i]; });
  if (!use.includes(1)) co[1] = co[2]; if (!use.includes(2)) co[2] = co[1];
  const pred = (T) => co[0] + co[1] * Math.max(T, 0) + co[2] * Math.min(T, 0), res = pts.map(([T, f]) => f - pred(T)), sd = Math.sqrt(res.reduce((a, r) => a + r * r, 0) / Math.max(1, res.length - n));
  return { co, pred, sd };
}
/* --- тээврийн хэрэгсэл (тэнхлэгийн байрлал м, ачаалал т) --- */
const VT = {
  car: { n: "Суудлын", s: "Суудлын", ax: [0, -2.7], P: [0.8, 0.7], L: 4.4, H: 1.5, W: 1.8, v: [60, 85] },
  bus: { n: "Автобус", s: "Автобус", ax: [0, -6.0], P: [5.5, 9.0], L: 12, H: 3.2, W: 2.5, v: [50, 70] },
  t2: { n: "2 тэнхлэгт ачааны", s: "2 тэнх. ачааны", ax: [0, -5.0], P: [5.5, 9], L: 8.5, H: 3.4, W: 2.5, v: [45, 70] },
  t3: { n: "3 тэнхлэгт самосвал", s: "3 тэнх. самосвал", ax: [0, -4.4, -5.75], P: [6.5, 8.5, 8.5], L: 9.5, H: 3.3, W: 2.5, v: [45, 65] },
  s5: { n: "5 тэнхлэгт чиргүүлтэй", s: "5 тэнх. чиргүүл", ax: [0, -3.8, -11.2, -12.5, -13.8], P: [6.5, 9.5, 7, 7, 7], L: 16.5, H: 3.9, W: 2.5, v: [45, 70] },
};
const GVWL = (n) => n <= 2 ? 18 : n === 3 ? 25 : n === 4 ? 32 : 40;
const XW = -12; // WIM-ийн байрлал (зүүн хандах зам), м

function SHM(X) {
  const p = X.p;
  const SC = 0.12, XM = (x) => -6 + SC * x, YG = 0.38, YD = 2.3, NST = 120, EXG = 1000, FS = 50, NB = 2048, NSG = 1024, NSEN = SENS.length, DF = FS / NSG;
  /* ---------- диорама: газар, гол, эргийн тулгуур, тулгуур ---------- */
  X.add(X.box(16.2, 0.2, 4.8, X.mat("#6b5a44", { r: 0.95 })), 0, 0, 0);
  for (const s of [-1, 1]) X.add(X.box(6.2, YG - 0.2, 4.8, X.mat("#6f9a4a", { r: 0.95 })), s * 4.95, 0.2, 0);
  { const rv = new T.Mesh(new T.PlaneGeometry(3.7, 4.8), X.mat("#3b82c4", { r: 0.15, m: 0.15 })); rv.rotation.x = -Math.PI / 2; X.add(rv, 0, 0.3, 0); rv.rotation.x = -Math.PI / 2; X.tag(rv, "Гол (2-р алгал доор)"); }
  const concM = X.mat("#b4b0a8", { r: 0.85 }), conc2 = X.mat("#9ca3af", { r: 0.8 });
  const GB = YD - 0.31; // гулдмайн доод ирмэг
  for (const s of [-1, 1]) { X.tag(X.add(X.box(0.5, GB - 0.05 - YG, 1.9, concM), s * 6.0, YG, 0), "Эргийн тулгуур (абатмент)"); X.add(X.box(0.1, YD - YG, 1.9, concM), s * 6.07, YG, 0); X.tag(X.add(X.box(1.94, YD - 0.005 - YG, 2.2, X.mat("#8a7356", { r: 0.95 })), s * 7.09, YG, 0), "Хандах замын далан"); }
  { const rt = canvas(256, 64), c = rt[1]; c.fillStyle = "#3f4652"; c.fillRect(0, 0, 256, 64); c.fillStyle = "#f8fafc"; c.fillRect(0, 3, 256, 3); c.fillRect(0, 58, 256, 3); c.fillStyle = "#facc15"; for (let x = 0; x < 256; x += 32) c.fillRect(x, 30, 18, 3);
    const tx0 = ctex(rt[0]); tx0.wrapS = T.RepeatWrapping; tx0.repeat.set(2, 1);
    for (const s of [-1, 1]) { const rd = new T.Mesh(new T.PlaneGeometry(1.92, 1.3), new T.MeshStandardMaterial({ map: tx0, roughness: 0.9 })); rd.rotation.x = -Math.PI / 2; X.add(rd, s * 7.08, YD + 0.004, 0); rd.rotation.x = -Math.PI / 2; } }
  for (const xr of [30, 70]) { const g = new T.Group(); X.add(g, XM(xr), 0, 0); X.tag(g, `Тулгуур P${xr === 30 ? 1 : 2} (2 багана, ригель)`);
    for (const z of [-0.42, 0.42]) { const c = X.cyl(0.13, 0.15, GB - 0.05 - 0.18 - YG + 0.02, concM, { seg: 16 }); g.add(c); c.position.set(0, YG - 0.02, z); }
    const cap = X.box(0.42, 0.18, 1.35, conc2); g.add(cap); cap.position.set(0, GB - 0.05 - 0.18, 0); }
  for (const xr of [0, 30, 70, 100]) for (const z of [-0.25, 0.25]) X.add(X.box(0.12, 0.05, 0.12, "#1f2937"), XM(xr) + (xr === 0 ? 0.08 : xr === 100 ? -0.08 : 0), GB - 0.05, z);
  /* ---------- хавтан (нугардаг тор) ---------- */
  const bend = [], stIdx = [];
  function bendBox(w, h, d, m, y, z) { const geo = new T.BoxGeometry(12, h, d, NST, 1, 1); geo.translate(0, y + h / 2, z); const ms = X.add(new T.Mesh(geo, m), 0, 0, 0); ms.frustumCulled = false;
    const P = geo.attributes.position.array, idx = new Int16Array(P.length / 3); for (let i = 0; i < idx.length; i++) idx[i] = clamp(Math.round((P[i * 3] + 6) / 12 * NST), 0, NST);
    bend.push({ geo, base: Float32Array.from(P), idx }); return ms; }
  X.tag(bendBox(12, 0.26, 0.74, X.mat("#a8a29e", { r: 0.8 }), YD - 0.31, 0), "Хайрцаг огтлолтой урьдчилан хүчитгэсэн гулдмай (30 + 40 + 30 м), I = 4.2 м⁴");
  bendBox(12, 0.05, 1.46, concM, YD - 0.05, 0);
  { const rt = canvas(512, 64), c = rt[1]; c.fillStyle = "#3f4652"; c.fillRect(0, 0, 512, 64); c.fillStyle = "#f8fafc"; c.fillRect(0, 4, 512, 3); c.fillRect(0, 57, 512, 3); c.fillStyle = "#facc15"; for (let x = 0; x < 512; x += 24) c.fillRect(x, 30, 14, 3);
    const tx = ctex(rt[0]); const geo = new T.PlaneGeometry(12, 1.3, NST, 1); geo.rotateX(-Math.PI / 2); geo.translate(0, YD + 0.003, 0); const ms = X.add(new T.Mesh(geo, new T.MeshStandardMaterial({ map: tx, roughness: 0.85 })), 0, 0, 0); ms.frustumCulled = false;
    const P = geo.attributes.position.array, idx = new Int16Array(P.length / 3); for (let i = 0; i < idx.length; i++) idx[i] = clamp(Math.round((P[i * 3] + 6) / 12 * NST), 0, NST); bend.push({ geo, base: Float32Array.from(P), idx }); }
  for (const z of [-0.7, 0.7]) bendBox(12, 0.09, 0.05, X.mat("#e5e7eb", { r: 0.5 }), YD, z);
  // гэмтлийн цууралт (2-р алгалын хажуу дээрх наалт)
  const [ccv, ccx] = canvas(256, 64), crkT = ctex(ccv), crkM = new T.MeshBasicMaterial({ map: crkT, transparent: true, depthWrite: false, opacity: 0 });
  const crk = X.add(new T.Mesh(new T.PlaneGeometry(1.4, 0.26), crkM), 0, YD - 0.31 + 0.13, 0.372); X.tag(crk, "Гэмтлийн бүс: гулзайлтын цууралт, хүчитгэх тросны зэврэлт (EI бууралт)");
  /* ---------- мэдрэгчүүд, DAQ, WIM ---------- */
  const acc = SENS.map((x, i) => { const m = X.add(X.box(0.1, 0.07, 0.1, "#f97316", { r: 0.4 }), XM(x), YD + 0.09, 0.66); X.tag(m, `A${i + 1} — 3 тэнхлэгт MEMS хурдатгал мэдрэгч (x = ${x} м)`); return m; });
  const sgs = SGX.map((x, i) => { const m = X.add(i === 2 ? X.box(0.16, 0.06, 0.02, "#0ea5e9") : X.box(0.16, 0.02, 0.06, "#16a34a"), XM(x), i === 2 ? YD - 0.16 : GB - 0.02, i === 2 ? 0.38 : 0.25); X.tag(m, `SG${i + 1} — тензо/оптик деформаци мэдрэгч (x = ${x} м, ${i === 2 ? "дээд" : "доод"} ирмэг)`); return m; });
  X.tag(X.add(X.cyl(0.03, 0.03, 0.1, "#f8fafc"), XM(50), YD - 0.25, 0.38), "TT — температур мэдрэгч (агаар, хавтан, хайрцаг дотор)");
  for (const [xr, nm, L0] of [[100, "LVDT1 — баруун дэлгэх заадас (тогтмол тулгуур P1-ээс 70 м)", 1], [0, "LVDT2 — зүүн дэлгэх заадас (P1-ээс 30 м)", -1]]) { const lv = X.add(X.cyl(0.035, 0.035, 0.3, "#94a3b8", { m: 0.6, r: 0.3 }), XM(xr) + L0 * 0.17, YD - 0.15, 0.5); lv.rotation.z = Math.PI / 2; X.tag(lv, nm + ", ±50 мм"); }
  for (const s of [-1, 1]) X.add(X.box(0.04, 0.012, 1.3, "#111827"), XM(XW) + s * 0.06, YD, 0);
  X.tag(X.add(X.box(0.3, 0.45, 0.25, "#e2e8f0"), XM(XW), YD, 0.92), "WIM — хөдөлгөөнт жинлүүр (кварц мэдрэгч, COST 323 B(10))");
  const cabG = new T.Group(); X.add(cabG, -5.2, YG, 1.75); X.tag(cabG, "DAQ шүүгээ: 50 Гц синхрон цуглуулга, 4G, нарны хавтан");
  { const bx = X.box(0.5, 0.75, 0.35, "#e5e7eb", { r: 0.5 }); cabG.add(bx); const pole = X.cyl(0.025, 0.025, 1.6, "#64748b"); cabG.add(pole); pole.position.set(0.32, 0, 0);
    const sol = X.box(0.6, 0.03, 0.4, "#1e3a8a", { m: 0.5, r: 0.3 }); cabG.add(sol); sol.position.set(0.32, 1.55, 0); sol.rotation.x = -0.5; }
  const beaconM = own(X, "#22c55e", { e: "#22c55e", ei: 1.2 }), beacon = X.sphere(0.07, beaconM); cabG.add(beacon); beacon.position.set(0, 0.82, 0);
  { const cl = cable(X, 2, "#1f2937"); cl.set([XM(5), YD - 0.03, 0.735], [XM(95), YD - 0.03, 0.735], 0); const c2 = cable(X, 8, "#1f2937"); c2.set([XM(5), YD - 0.03, 0.735], [-5.2, YG + 0.6, 1.75], 0.3); }
  /* ---------- хяналтын самбар (дэлгэц) ---------- */
  X.add(X.box(1.3, 2.0, 0.8, "#374151", { r: 0.6 }), 0, 0, -3.3);
  const mon = X.monitor({ w: 10.4, h: 4.9 }); X.add(mon.g, 0, 2.0, -3.3); X.tag(mon.g, "Мониторингийн самбар: шууд өгөгдөл, FFT, хэлбэр, WIM, сэрэмжлүүлэг");
  /* ---------- тээврийн хэрэгслийн сан ---------- */
  const pool = [];
  // Диорамын (далангийн) захаас гадна машиныг харуулахгүй: ±8.06 дм-ийн хавтгайгаар тайрна (рендерерт localClipping асаалттай)
  const VCLIP = [new T.Plane(new T.Vector3(1, 0, 0), 8.06), new T.Plane(new T.Vector3(-1, 0, 0), 8.06)], vmC = new Map();
  const clipM = (m) => { let c = vmC.get(m); if (!c) { c = m.clone(); c.clippingPlanes = VCLIP; c.clipShadows = true; vmC.set(m, c); } return c; };
  function mkVeh(type, colr) {
    const V = VT[type], g = new T.Group(), s = SC, L = V.L * s, H = V.H * s, W = V.W * s, put = (m, x, y, z) => { g.add(m); m.position.set(x, y, z); return m; }, dk = X.mat("#111827", { r: 0.7 });
    if (type === "car") { put(X.rbox(L, 0.5 * H, W, 0.04, colr), -L / 2, 0.04, 0); put(X.rbox(0.5 * L, 0.4 * H, 0.9 * W, 0.03, "#1e293b"), -0.55 * L, 0.04 + 0.5 * H, 0); }
    else if (type === "bus") { put(X.rbox(L, 0.92 * H, W, 0.05, colr), -L / 2, 0.05, 0); put(X.box(L * 0.9, 0.18 * H, W + 0.01, "#1e293b"), -L / 2, 0.05 + 0.6 * H, 0); }
    else { put(X.rbox(2.3 * s, H, W, 0.04, colr), -1.15 * s, 0.05, 0); put(X.box(0.05, 0.3 * H, 0.9 * W, "#1e3a5f"), -0.02, 0.05 + 0.55 * H, 0);
      const cl = (V.L - 2.8) * s; put(X.box(cl, 0.85 * H, W, type === "t3" ? "#a16207" : "#cbd5e1"), -2.6 * s - cl / 2, 0.08, 0); }
    for (const a of V.ax) for (const z of [-0.42 * W, 0.42 * W]) { const w = X.cyl(0.06, 0.06, 0.05, dk, { seg: 10 }); w.rotation.x = Math.PI / 2; g.add(w); w.position.set((a - 1.0) * s, 0.06, z - 0.025 * Math.sign(z) * 0); }
    g.traverse((o) => { if (o.isMesh) o.material = clipM(o.material); });
    g.visible = false; X.add(g, 0, -20, 0); shadow(g); return { type, g, on: false };
  }
  [["car", "#dc2626"], ["car", "#2563eb"], ["car", "#f8fafc"], ["car", "#16a34a"], ["car", "#64748b"], ["bus", "#eab308"], ["bus", "#0ea5e9"], ["t2", "#7c3aed"], ["t2", "#ea580c"], ["t3", "#f59e0b"], ["t3", "#dc2626"], ["s5", "#2563eb"], ["s5", "#16a34a"]].forEach(([t, c]) => pool.push(mkVeh(t, c)));
  /* ---------- шошго ---------- */
  const lbW = X.label("", [XM(XW) + 0.55, YD + 0.85, 0.92]), lbS = X.label("A1…A7 хурдатгал · SG деформаци · TT · LVDT", [XM(50), 0.75, 2.3]), lbD = X.label("", [XM(50), YD - 0.75, 0.8], { cls: "hot" });

  /* ======= төлөв ======= */
  let tabH = null, tabD = null, ILs = null, modes = [], phiS = [], phiSt = [], curvS = [], q = new Float64Array(NMOD), v = new Float64Array(NMOD), acc0 = new Float64Array(NMOD), Fm = new Float64Array(NMOD), co = [];
  const buf = SENS.map(() => new Float32Array(NB)), sgBuf = new Float32Array(1500); let wi = 0, nsamp = 0, sgi = 0, simT = 0, acc_ = 0, fftT = 0, monT = 0, modelDirty = true, modelT = 1, idn = null, base = null, camp = null, wim = [], vehs = [], nextSp = [0, 0], alarms = {}, lastRowT = -99, sgMax = 0, lvd = 0, animT = 0, lastLbl = "";
  const won = (k, lvl, msg) => { alarms[k] = { lvl, msg, t: simT }; };
  function rebuildModel() {
    if (!tabH) tabH = feTable(0, 0);
    const span = +p.dmg, sev = p.sev / 100; tabD = span && sev > 0 ? feTable(span, sev) : tabH; ILs = momentIL(span, span ? sev : 0); setModes(); modelDirty = false; stab = simT;
    // цууралтын наалт
    ccx.clearRect(0, 0, 256, 64); crk.visible = span > 0 && sev > 0;
    if (crk.visible) { const r = rng(span * 97 + p.sev); ccx.strokeStyle = "#1f1a17"; ccx.lineCap = "round"; const n = 4 + Math.round(p.sev / 6);
      for (let i = 0; i < n; i++) { let x = 20 + r() * 216, y = 64; ccx.lineWidth = 1.2 + r() * 1.8; ccx.beginPath(); ccx.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 8; y -= 4 + r() * 6; ccx.lineTo(x, y); } ccx.stroke(); }
      crkT.needsUpdate = true; crkM.opacity = clamp(0.3 + p.sev / 60, 0.3, 1); crk.position.x = XM([15, 50, 85][span - 1]); }
  }
  function setModes() {
    const tC = +p.T, s = frT(tC) * 4, i0 = Math.min(3, Math.floor(s)), t = s - i0, ef = Math.sqrt(eiT(tC)), z = 0.015, h = 1 / FS;
    modes = []; co = [];
    for (let m = 0; m < NMOD; m++) { const A = tabD[i0][m], B = tabD[i0 + 1][m], phi = new Float64Array(A.phi.length); for (let d = 0; d < phi.length; d++) phi[d] = lerp(A.phi[d], B.phi[d], t);
      const w = lerp(A.w, B.w, t) * ef; modes.push({ w, phi });
      const a = z * w, wd = w * Math.sqrt(1 - z * z); co.push({ w2: w * w, a, wd, E: Math.exp(-a * h), c: Math.cos(wd * h), s: Math.sin(wd * h) }); }
    phiS = modes.map((m) => SENS.map((x) => shapeAt(m.phi, x))); curvS = modes.map((m) => SGX.map((x) => curvAt(m.phi, x)));
    phiSt = modes.map((m) => { const a = new Float32Array(NST + 1); for (let i = 0; i <= NST; i++) a[i] = shapeAt(m.phi, i / NST * 100); return a; });
  }
  const ILat = (si, x) => { if (x <= 0 || x >= 100) return 0; const i = Math.floor(x), f = x - i; return lerp(ILs[si][i], ILs[si][Math.min(100, i + 1)], f); };
  /* ---------- тээвэр ---------- */
  const headway = () => ({ light: 18, normal: 8, heavy: 3.5 }[p.traffic] || 8);
  function spawn(lane, force) {
    let type = force || "car"; if (!force) { const u = Math.random(); type = u < 0.58 ? "car" : u < 0.66 ? "bus" : u < 0.78 ? "t2" : u < 0.9 ? "t3" : "s5"; }
    const pv = pool.find((q0) => !q0.on && q0.type === type); if (!pv) return false;
    const x0 = lane > 0 ? -22 : 122; if (vehs.some((o) => o.lane === lane && Math.abs(o.x - x0) < 28)) return false;
    const V = VT[type], over = force === "s5" ? 1.42 : type !== "car" && type !== "bus" && Math.random() < 0.1 ? 1.2 + 0.25 * Math.random() : 1;
    const P = V.P.map((w) => w * over * (type === "car" ? 0.8 + 0.4 * Math.random() : 0.9 + 0.2 * Math.random()));
    const sp = (V.v[0] + Math.random() * (V.v[1] - V.v[0])) / 3.6; pv.on = true; pv.g.visible = true; pv.g.rotation.y = lane > 0 ? 0 : Math.PI;
    vehs.push({ pv, type, lane, x: x0, sp, P, ax: V.ax, wim: false, over, z: lane > 0 ? 0.33 : -0.33 }); return true;
  }
  function wimRec(o) {
    const ax = o.P.map((w) => Math.max(0.2, w * (1 + X.noise(0.04)))), gvw = ax.reduce((a, b) => a + b, 0), am = Math.max(...ax), lim = GVWL(ax.length), over = am > +p.axlim || gvw > lim;
    const rec = { t: simT, type: o.type, ax, gvw, am, v: o.sp * 3.6, over, lane: o.lane }; wim.push(rec); if (wim.length > 400) wim.shift();
    if (over && !pre) { won("wim", 3, `WIM: ${VT[o.type].n} ${nf(gvw, 1)} т, тэнхлэг ${nf(am, 1)} т`); X.row(["WIM ХЭТРЭЛТ", nf(+p.T, 0), VT[o.type].n, `${ax.length} тэнхлэг`, `GVW ${nf(gvw, 1)} т (≤ ${lim})`, `тэнхлэг ${nf(am, 1)} т (≤ ${p.axlim})`, `${nf(rec.v, 0)} км/ц`, "⚠ хэт ачаалал"]); X.step(5); }
    if (p.chart === "wim") chartUpd();
  }
  /* ---------- нэг алхам (1/FS с) ---------- */
  const sgNow = new Float64Array(3), st = new Float64Array(3); let pre = false;
  function laneSpawn(lane) { const li = lane > 0 ? 0 : 1; if (simT >= nextSp[li]) { if (spawn(lane)) nextSp[li] = simT - Math.log(1 - Math.random() * 0.999) * headway(); else nextSp[li] = simT + 1.5; } }
  function step() {
    const h = 1 / FS; simT += h;
    laneSpawn(1); laneSpawn(-1);
    Fm.fill(0); st.fill(0);
    for (let i = vehs.length - 1; i >= 0; i--) { const o = vehs[i], xo = o.x; o.x += o.lane * o.sp * h;
      if (!o.wim && ((o.lane > 0 && xo < XW && o.x >= XW) || (o.lane < 0 && xo > XW && o.x <= XW))) { o.wim = true; wimRec(o); }
      if (o.x > 140 || o.x < -40) { o.pv.on = false; o.pv.g.visible = false; vehs.splice(i, 1); continue; }
      for (let a = 0; a < o.ax.length; a++) { const xa = o.x + o.lane * o.ax[a]; if (xa <= 0 || xa >= 100) continue; const P = o.P[a] * 9810;
        for (let m = 0; m < NMOD; m++) Fm[m] -= P * shapeAt(modes[m].phi, xa); for (let s = 0; s < 3; s++) st[s] += P * ILat(s, xa); } }
    const amb = 1.6 * (p.traffic === "light" ? 0.8 : 1);
    for (let m = 0; m < NMOD; m++) { const c = co[m], f = Fm[m] + amb * X.noise(1), xs = f / c.w2, y0 = q[m] - xs, v0 = v[m];
      q[m] = xs + c.E * (y0 * c.c + (v0 + c.a * y0) / c.wd * c.s); v[m] = c.E * (v0 * c.c - (c.a * v0 + c.w2 * y0) / c.wd * c.s); acc0[m] = f - 2 * c.a * v[m] - c.w2 * q[m];
      if (!Number.isFinite(q[m] + v[m])) { q[m] = 0; v[m] = 0; acc0[m] = 0; } }
    for (let s = 0; s < NSEN; s++) { let a = 0; for (let m = 0; m < NMOD; m++) a += phiS[m][s] * acc0[m]; buf[s][wi] = a + X.noise(2e-4); }
    wi = (wi + 1) % NB; nsamp++;
    const span = +p.dmg, sev = p.sev / 100;
    for (let s = 0; s < 3; s++) { let Md = 0; for (let m = 0; m < NMOD; m++) Md += (q[m] - Fm[m] / co[m].w2) * curvS[m][s]; const EI = eiAt(SGX[s], span, span ? sev : 0), M = st[s] + EI * Md;
      sgNow[s] = (s === 2 ? -M * YTOP : M * YBOT) / EI * 1e6 + X.noise(0.6); }
    sgBuf[sgi] = sgNow[1]; sgi = (sgi + 1) % sgBuf.length; sgMax = Math.max(sgMax * Math.exp(-h / 20), Math.abs(sgNow[1]), Math.abs(sgNow[0]), Math.abs(sgNow[2]));
  }
  /* ---------- FFT (Уэлч, ANPSD), оргил сонголт, хэлбэр ---------- */
  const reA = new Float64Array(NSG), imA = new Float64Array(NSG), han = new Float64Array(NSG), NK = NSG / 2 + 1, PSD = SENS.map(() => new Float64Array(NK)), SRe = SENS.map(() => [0, 1, 2].map(() => new Float64Array(NK))), SIm = SENS.map(() => [0, 1, 2].map(() => new Float64Array(NK)));
  for (let i = 0; i < NSG; i++) han[i] = 0.5 - 0.5 * Math.cos(TAU * i / (NSG - 1));
  function identify() {
    if (nsamp < NB) return null;
    for (let s = 0; s < NSEN; s++) { PSD[s].fill(0);
      for (let g = 0; g < 3; g++) { const st0 = wi + g * (NSG / 2); let mean = 0; for (let i = 0; i < NSG; i++) mean += buf[s][(st0 + i) % NB]; mean /= NSG;
        for (let i = 0; i < NSG; i++) { reA[i] = (buf[s][(st0 + i) % NB] - mean) * han[i]; imA[i] = 0; } fft(reA, imA);
        for (let k = 0; k < NK; k++) { PSD[s][k] += reA[k] * reA[k] + imA[k] * imA[k]; SRe[s][g][k] = reA[k]; SIm[s][g][k] = imA[k]; } } }
    const an = new Float64Array(NK); for (let s = 0; s < NSEN; s++) { let tot = 0; for (let k = 1; k < NK; k++) tot += PSD[s][k]; for (let k = 1; k < NK; k++) an[k] += PSD[s][k] / Math.max(1e-30, tot) / NSEN; }
    const tC = +p.T, f = [], phi = [];
    for (let m = 0; m < 3; m++) { const fe = tabFreq(tabH, tC, m), k0 = Math.max(2, Math.floor(fe * 0.84 / DF)), k1 = Math.min(NK - 2, Math.ceil(fe * 1.12 / DF)); let kb = k0; for (let k = k0; k <= k1; k++) if (an[k] > an[kb]) kb = k;
      const ya = Math.log(an[kb - 1] + 1e-30), yb = Math.log(an[kb] + 1e-30), yc = Math.log(an[kb + 1] + 1e-30), den = ya - 2 * yb + yc, dl = Math.abs(den) > 1e-12 ? clamp(0.5 * (ya - yc) / den, -0.5, 0.5) : 0; f.push((kb + dl) * DF);
      let r = 0; for (let s = 1; s < NSEN; s++) if (PSD[s][kb] > PSD[r][kb]) r = s;
      const sh = SENS.map((_, s) => { let G = 0; for (let g = 0; g < 3; g++) G += SRe[s][g][kb] * SRe[r][g][kb] + SIm[s][g][kb] * SIm[r][g][kb]; return (G >= 0 ? 1 : -1) * Math.sqrt(PSD[s][kb]); });
      let mx = 0; sh.forEach((q0) => { if (Math.abs(q0) > Math.abs(mx)) mx = q0; }); const fe0 = phiS[m], dotS = sh.reduce((a, q0, i) => a + q0 * fe0[i], 0); phi.push(sh.map((q0) => q0 / (Math.abs(mx) || 1) * (dotS < 0 ? -1 : 1))); }
    const kmax = Math.ceil(12 / DF), spec = []; for (let k = 2; k <= kmax; k++) spec.push([+(k * DF).toFixed(3), an[k]]);
    return { f, phi, spec, T: tC, t: simT };
  }
  /* ---------- сэрэмжлүүлэг ---------- */
  function predF1(tC) { // температурын нөлөөг хасах: регресс (байвал) эсвэл загвар
    if (camp && camp.fit) return camp.fit.pred(tC);
    if (base) return base.f[0] * tabFreq(tabH, tC, 0) / tabFreq(tabH, base.T, 0);
    return tabFreq(tabH, tC, 0);
  }
  function evalAlarms() {
    if (idn && base) { const df = (idn.f[0] / predF1(idn.T) - 1) * 100, macs = [0, 1, 2].map((m) => MAC(idn.phi[m], base.phi[m])), mm = Math.min(...macs);
      if (df < -2) won("freq", 3, `Δf₁ = ${nfs(df, 1)} % (T-засв.)`); else if (df < -1) won("freq", 2, `Δf₁ = ${nfs(df, 1)} % (T-засв.)`); else delete alarms.freq;
      if (mm < 0.9) won("mac", 3, `MAC_min = ${nf(mm, 3)}`); else if (mm < 0.95) won("mac", 2, `MAC_min = ${nf(mm, 3)}`); else delete alarms.mac; }
    if (sgMax > 40) won("sg", 3, `ε_max = ${nf(sgMax, 0)} με`); else if (sgMax > 25) won("sg", 2, `ε_max = ${nf(sgMax, 0)} με`); else delete alarms.sg;
    lvd = 1e-5 * 70 * (+p.T - 10) * 1000; if (Math.abs(lvd) > 36) won("lvdt", 3, `LVDT ${nfs(lvd, 1)} мм`); else if (Math.abs(lvd) > 30) won("lvdt", 2, `LVDT ${nfs(lvd, 1)} мм`); else delete alarms.lvdt;
    if (alarms.wim && simT - alarms.wim.t > 30) delete alarms.wim;
    const L = Math.max(0, ...Object.values(alarms).map((a) => a.lvl)); beaconM.color.copy(X.col(L >= 3 ? "#ef4444" : L === 2 ? "#f59e0b" : "#22c55e")); beaconM.emissive.copy(beaconM.color);
    return L;
  }
  /* ---------- 7 хоногийн мониторинг ---------- */
  function campaign() {
    const r = rng(seedC++), season = { win: [-26, -12, 7], spr: [-9, 7, 8], sum: [14, 22, 7] }[p.season], span = +p.dmg, pts = [];
    for (let hr = 0; hr < 168; hr++) { const d = hr / 24, Tm = lerp(season[0], season[1], d / 7) + 3 * Math.sin(d * 1.7 + 1), tC = Tm + season[2] * Math.sin(TAU * (hr % 24 - 9) / 24) + gss(r) * 1.2;
      const tab = span && d >= 4 ? tabD : tabH; pts.push([+tC.toFixed(2), tabFreq(tab, tC, 0) * (1 + gss(r) * 0.0018), d]); }
    const train = pts.filter((q0) => q0[2] < 3), fit = fitBL(train.map(([T0, f]) => [T0, f])), res = pts.map(([T0, f, d]) => [d, (f / fit.pred(T0) - 1) * 100]), sdp = fit.sd / fit.pred(0) * 100;
    const mon = res.filter((q0) => q0[0] >= 3), bad = mon.filter((q0) => q0[1] < -3 * sdp), first = bad.length ? bad[0][0] : null;
    camp = { pts, fit, res, sdp, bad: bad.length, nmon: mon.length, first, det: bad.length >= 0.25 * mon.length };
    X.row(["7 хоног", `${nf(Math.min(...pts.map((q0) => q0[0])), 0)}…${nf(Math.max(...pts.map((q0) => q0[0])), 0)}`, `${nf(Math.min(...pts.map((q0) => q0[1])), 3)}…${nf(Math.max(...pts.map((q0) => q0[1])), 3)}`, `∂f/∂T = ${nf(fit.co[1] * 1000, 2)} / ${nf(fit.co[2] * 1000, 2)} мГц/°C`, `σ = ${nf(sdp, 2)} %`, `${camp.bad}/${camp.nmon} < −3σ`, "", camp.det ? "⚠ гэмтэл илэрлээ" : "хэвийн"]);
    X.result(`<b>7 хоногийн мониторинг</b> (${{ win: "өвөл", spr: "хавар", sum: "зун" }[p.season]}): f₁–T хамаарлыг эхний 3 хоногийн (сургалтын) өгөгдлөөр 0 °C-д хугарсан хоёр шугамаар регресслэв — T ≥ 0: ${nf(fit.co[1] * 1000, 2)} мГц/°C, T < 0: ${nf(fit.co[2] * 1000, 2)} мГц/°C (хөлдөхөд тулгуур, асфальт хатуурч давтамж огцом өснө). Үлдэгдлийн σ = ${nf(sdp, 2)} %, хяналтын хязгаар ±3σ. ${camp.det ? `<b>4-р өдрөөс хойш үлдэгдэл −3σ-оос доош шилжив</b> (${camp.bad}/${camp.nmon} цэг) → температурын нөлөөнөөс үл хамаарах хатуулгийн бууралт: <b>гэмтэл</b> (${span}-р алгал, EI −${p.sev} %).` : "Үлдэгдэл хяналтын хязгаар дотор — бүтэц хэвийн; температурын нөлөөг хасаагүй бол хэлбэлзэл ±" + nf((Math.max(...pts.map((q0) => q0[1])) / Math.min(...pts.map((q0) => q0[1])) - 1) * 100, 1) + " % хүрч хуурамч сэрэмжлүүлэг өгөх байсан."}`);
    X.step(3); if (span && p.sev > 0) X.step(4); X.setParam("chart", "ctrl"); chartUpd();
  }
  let seedC = 5;
  /* ---------- график ---------- */
  function chartUpd() {
    const c = p.chart;
    if (c === "wim") { const bins = [0, 2, 4, 6, 8, 10, 12, 14, 99], cnt = bins.slice(0, -1).map(() => 0); for (const w of wim) for (const a of w.ax) { const i = bins.findIndex((b, k) => a >= b && a < bins[k + 1]); if (i >= 0 && i < cnt.length) cnt[i]++; }
      X.chartCfg({ x: "Тэнхлэгийн ачаалал, т (WIM)", y: "Тэнхлэгийн тоо", type: "line", logy: false, xr: undefined, yr: undefined, lines: [] });
      X.bars(cnt.map((n, i) => [i === cnt.length - 1 ? "≥ 14" : `${bins[i]}–${bins[i + 1]}`, n, bins[i] >= +p.axlim ? "#dc2626" : bins[i + 1] > +p.axlim ? "#f59e0b" : "#2563eb"])); return; }
    X.bars([]);
    if (c === "fT") { X.chartCfg({ x: "Агаарын температур T, °C", y: "Анхны давтамж f₁, Гц", type: "scatter", logy: false, xr: undefined, yr: undefined, series: [{ n: "1–3-р өдөр (сургалт)", c: "#2563eb" }, { n: "4–7-р өдөр", c: "#e11d48" }, { n: "регресс (2 шугам)", c: "#0f172a" }], lines: [{ x: 0, n: "0 °C", c: "#64748b" }] });
      if (camp) { X.plotSet(0, camp.pts.filter((q0) => q0[2] < 3).map((q0) => [q0[0], q0[1]])); X.plotSet(1, camp.pts.filter((q0) => q0[2] >= 3).map((q0) => [q0[0], q0[1]])); const a = Math.min(...camp.pts.map((q0) => q0[0])), b = Math.max(...camp.pts.map((q0) => q0[0])), cv = []; for (let i = 0; i <= 50; i++) { const T0 = a + (b - a) * i / 50; cv.push([T0, camp.fit.pred(T0)]); } X.plotSet(2, cv); } return; }
    if (c === "ctrl") { const s3 = camp ? 3 * camp.sdp : 1; X.chartCfg({ x: "Хугацаа, хоног", y: "f₁-ийн үлдэгдэл (T-засвартай), %", type: "scatter", logy: false, xr: [0, 7], yr: undefined, series: [{ n: "сургалт", c: "#2563eb" }, { n: "хяналт", c: "#e11d48" }], lines: [{ y: s3, n: "+3σ", c: "#f59e0b" }, { y: -s3, n: "−3σ", c: "#f59e0b" }, { y: 0, c: "#94a3b8" }, { x: 3, n: "сургалт | хяналт", c: "#64748b" }] });
      if (camp) { X.plotSet(0, camp.res.filter((q0) => q0[0] < 3)); X.plotSet(1, camp.res.filter((q0) => q0[0] >= 3)); } return; }
    if (c === "mode") { const k = +p.mode - 1; X.chartCfg({ x: "Байрлал x, м", y: `φ${k + 1} (нормчилсон)`, type: "both", logy: false, xr: [0, 100], yr: [-1.25, 1.25], series: [{ n: "FEM (эрүүл)", c: "#94a3b8" }, { n: "суурь (хэмжсэн)", c: "#2563eb" }, { n: "одоо (хэмжсэн)", c: "#e11d48" }], lines: [{ x: 30, n: "P1", c: "#64748b" }, { x: 70, n: "P2", c: "#64748b" }] });
      const fe = tabH[0][k].phi, pts = []; let mx = 0; for (let x = 0; x <= 100; x += 2.5) { const vv = shapeAt(fe, x); pts.push([x, vv]); if (Math.abs(vv) > Math.abs(mx)) mx = vv; } X.plotSet(0, pts.map(([x, y]) => [x, y / (mx || 1)]));
      const wrap = (ph) => [[0, 0]].concat(SENS.map((x, i) => [x, ph[i]]), [[100, 0]]); X.plotSet(1, base ? wrap(base.phi[k]) : []); X.plotSet(2, idn ? wrap(idn.phi[k]) : []); return; }
    X.chartCfg({ x: "Давтамж f, Гц", y: "ANPSD (нормчилсон)", type: "line", logy: true, xr: [0, 12], yr: undefined, series: [{ n: "одоо", c: "#e11d48" }, { n: "суурь", c: "#2563eb" }], lines: idn ? idn.f.map((f, i) => ({ x: f, n: `f${i + 1} ${nf(f, 3)}`, c: "#16a34a" })) : [] });
    X.plotSet(0, idn ? idn.spec : []); X.plotSet(1, base ? base.spec : []);
  }
  /* ---------- самбар зурах ---------- */
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const L = evalAlarms(); txt(c, "Гүүрийн мониторинг · 30+40+30 м · 50 Гц", 16, 22, { f: F(24, 800), c: "#e2e8f0" }); txt(c, `t = ${nf(simT / 60, 1)} мин  T = ${nf(+p.T, 0)} °C`, W - 16, 22, { f: FM(22), c: "#94a3b8", a: "right" });
    c.fillStyle = L >= 3 ? "#ef4444" : L === 2 ? "#f59e0b" : "#22c55e"; c.beginPath(); c.arc(W - 300, 22, 9, 0, TAU); c.fill();
    const pw = (W - 40) / 3, ph = (H - 60) / 2, PX0 = (i) => 10 + i * (pw + 10), PY0 = (j) => 44 + j * (ph + 6);
    const panel = (i, j, ttl) => { c.fillStyle = "#111a2e"; rr(c, PX0(i), PY0(j), pw, ph, 10); c.fill(); txt(c, ttl, PX0(i) + 10, PY0(j) + 16, { f: F(19, 800), c: "#cbd5e1" }); };
    // 1 — хурдатгал
    panel(0, 0, "A4 хурдатгал (x = 50 м), мg");
    { const n = 500, pts = []; for (let i = 0; i < n; i++) { const k = (wi - n + i + NB) % NB; pts.push([i / FS - 10, buf[3][k] / 9.81 * 1000]); } const am = Math.max(1, ...pts.map((q0) => Math.abs(q0[1])));
      gplot(c, PX0(0) + 4, PY0(0) + 26, pw - 8, ph - 30, [{ pts, c: "#38bdf8", w: 1.6 }], { xr: [-10, 0], yr: [-am * 1.1, am * 1.1], fs: 15, bg: "#0b1220", ny: 2, nx: 5 }); }
    // 2 — спектр
    panel(1, 0, "ANPSD · оргил сонголт");
    if (idn) { const lg = (v0) => Math.log10(Math.max(v0, 1e-9)), S = [{ pts: idn.spec.map(([f, a]) => [f, lg(a)]), c: "#f87171", w: 1.8 }]; if (base) S.unshift({ pts: base.spec.map(([f, a]) => [f, lg(a)]), c: "#60a5fa", w: 1.4 });
      gplot(c, PX0(1) + 4, PY0(0) + 26, pw - 8, ph - 30, S, { xr: [0, 12], fs: 15, bg: "#0b1220", ny: 2, nx: 6, lines: idn.f.map((f, i) => ({ x: f, n: `f${i + 1}=${nf(f, 2)}`, c: "#4ade80", row: i })) }); }
    else txt(c, "өгөгдөл цуглуулж байна…", PX0(1) + pw / 2, PY0(0) + ph / 2, { f: F(20, 700), c: "#94a3b8", a: "center" });
    // 3 — хэлбэр
    const k = +p.mode - 1; panel(2, 0, `Хэлбэр φ${k + 1}: суурь (цэнхэр) / одоо`);
    { const wrap = (ph0) => [[0, 0]].concat(SENS.map((x, i) => [x, ph0[i]]), [[100, 0]]), S = []; if (base) S.push({ pts: wrap(base.phi[k]), c: "#60a5fa", w: 2, dots: 4 }); if (idn) S.push({ pts: wrap(idn.phi[k]), c: "#f87171", w: 2, dots: 4 });
      gplot(c, PX0(2) + 4, PY0(0) + 26, pw - 8, ph - 30, S, { xr: [0, 100], yr: [-1.3, 1.3], fs: 15, bg: "#0b1220", ny: 2, nx: 5, lines: [{ x: 30, c: "#64748b" }, { x: 70, c: "#64748b" }] });
      if (idn && base) txt(c, `MAC = ${nf(MAC(idn.phi[k], base.phi[k]), 3)}`, PX0(2) + pw - 22, PY0(0) + 50, { f: FM(17), c: "#e2e8f0", a: "right", halo: "#0b1220", hw: 4 }); }
    // 4 — деформаци
    panel(0, 1, "SG2 деформаци, x = 50 м (доод), με");
    { const n = 1500, pts = []; for (let i = 0; i < n; i += 2) pts.push([i / FS - 30, sgBuf[(sgi + i) % n]]); const mx = Math.max(48, ...pts.map((q0) => Math.abs(q0[1])));
      gplot(c, PX0(0) + 4, PY0(1) + 26, pw - 8, ph - 30, [{ pts, c: "#4ade80", w: 1.6 }], { xr: [-30, 0], yr: [-12, mx * 1.05], fs: 15, bg: "#0b1220", ny: 3, nx: 3, lines: [{ y: 25, n: "25", c: "#f59e0b" }, { y: 40, n: "40", c: "#ef4444" }] }); }
    // 5 — WIM
    panel(1, 1, `WIM · ${wim.length} машин · хэтрэлт ${wim.filter((w) => w.over).length}`);
    txt(c, "GVW / тэнхлэг max, т", PX0(1) + pw - 12, PY0(1) + 40, { f: F(14, 700), c: "#64748b", a: "right" });
    wim.slice(-4).reverse().forEach((w, i) => { const y = PY0(1) + 62 + i * 32; txt(c, VT[w.type].s, PX0(1) + 14, y, { f: F(17, 700), c: "#e2e8f0" }); txt(c, `${nf(w.gvw, 1)} / ${nf(w.am, 1)}`, PX0(1) + pw - 12, y, { f: FM(17), c: w.over ? "#f87171" : "#94a3b8", a: "right" }); });
    // 6 — төлөв
    panel(2, 1, "Төлөв · сэрэмжлүүлэг");
    { const lines = [[`LVDT ${nfs(lvd, 1)} мм`, Math.abs(lvd) > 36 ? 3 : Math.abs(lvd) > 30 ? 2 : 1], [idn ? `f₁ ${nf(idn.f[0], 3)} Гц (FEM ${nf(tabFreq(tabD, +p.T, 0), 3)})` : "f₁ —", 1], [base && idn ? `Δf₁ T-засв. ${nfs((idn.f[0] / predF1(idn.T) - 1) * 100, 2)} %` : "суурь бүртгээгүй", alarms.freq ? alarms.freq.lvl : 1]];
      Object.values(alarms).filter((a) => a.lvl >= 2).slice(0, 3).forEach((a) => lines.push([a.msg, a.lvl]));
      lines.slice(0, 6).forEach(([s, l], i) => { const y = PY0(1) + 48 + i * 28; c.fillStyle = l >= 3 ? "#ef4444" : l === 2 ? "#f59e0b" : "#22c55e"; c.beginPath(); c.arc(PX0(2) + 18, y, 6, 0, TAU); c.fill(); txt(c, s, PX0(2) + 32, y, { f: F(17, 700), c: "#e2e8f0" }); }); }
    mon.refresh();
  }
  /* ---------- 3D хотойлт ---------- */
  const dyS = new Float32Array(NST + 1), dyAt = (x) => x <= 0 || x >= 100 ? 0 : dyS[clamp(Math.round(x / 100 * NST), 0, NST)];
  function bendUpd(tt) {
    const k = +p.mode - 1;
    if (p.anim) { const ph = phiSt[k]; let mx = 0; for (let i = 0; i <= NST; i++) mx = Math.max(mx, Math.abs(ph[i])); const s = 0.32 * Math.sin(TAU * 0.8 * tt) / (mx || 1); for (let i = 0; i <= NST; i++) dyS[i] = ph[i] * s; }
    else for (let i = 0; i <= NST; i++) { let w = 0; for (let m = 0; m < NMOD; m++) w += phiSt[m][i] * q[m]; dyS[i] = clamp(w * EXG * SC, -0.6, 0.6); }
    for (const b of bend) { const P = b.geo.attributes.position.array, B = b.base, I = b.idx; for (let i = 0; i < I.length; i++) P[i * 3 + 1] = B[i * 3 + 1] + dyS[I[i]]; b.geo.attributes.position.needsUpdate = true; }
    SENS.forEach((x, i) => { acc[i].position.y = YD + 0.09 + dyAt(x); }); sgs.forEach((m, i) => { m.position.y = (i === 2 ? YD - 0.16 : GB - 0.02) + dyAt(SGX[i]); });
    crk.position.y = YD - 0.31 + 0.13 + dyAt([15, 50, 85][Math.max(0, +p.dmg - 1)]);
    for (const o of vehs) { const xo = o.x + o.lane * 1.0; o.pv.g.position.set(XM(xo), YD + 0.003 + dyAt(o.x), o.z); }
  }
  function labels() {
    const last = wim[wim.length - 1]; setL(lbW, last ? `WIM: ${VT[last.type].n} ${nf(last.gvw, 1)} т${last.over ? " ⚠" : ""}` : "WIM — хөдөлгөөнт жинлүүр");
    const span = +p.dmg; setL(lbD, span && p.sev > 0 ? `Гэмтэл: ${span}-р алгал, EI −${p.sev} %` : ""); lbD.show(!!(span && p.sev > 0)); if (span) lbD.pos[0] = XM([15, 50, 85][span - 1]);
    lbS.show(!p.anim);
  }
  let stab = 0; const fresh = () => { const need = Math.ceil((NB / FS + 1 - (simT - stab)) * FS); if (need > 0) { pre = true; for (let i = 0; i < Math.min(need, NB + 50); i++) step(); pre = false; } };
  function prefill() { pre = true; for (let i = 0; i < NB + 50; i++) step(); pre = false; idn = identify(); }
  function rowIdent(kind) {
    if (!idn) return; const macs = base ? [0, 1, 2].map((m) => MAC(idn.phi[m], base.phi[m])) : null, df = base ? (idn.f[0] / predF1(idn.T) - 1) * 100 : NaN, L = evalAlarms();
    X.row([kind, nf(idn.T, 0), nf(idn.f[0], 3), nf(idn.f[1], 3), nf(idn.f[2], 3), macs ? macs.map((m) => nf(m, 3)).join(" / ") : "—", Number.isFinite(df) ? nfs(df, 2) : "—", L >= 3 ? "⚠ сэрэмжлүүлэг" : L === 2 ? "анхааруулга" : "хэвийн"]);
  }

  const I = {
    title: "Гүүрийн бүтцийн мониторинг: FFT, давтамжийн шилжилт, температурын нөлөө, WIM",
    goal: "Гурван алгалтай (30 + 40 + 30 м) тасралтгүй гүүрт суурилуулсан <b>мэдрэгчийн сүлжээний</b> (7 хурдатгал, 3 деформаци, температур, LVDT, хөдөлгөөнт жинлүүр) шууд өгөгдлөөс <b>өөрийн FFT</b>-ээр (Уэлч, ANPSD, оргил сонголт) хувийн давтамж, хэлбэрийг тодорхойлж, <b>температурын нөлөөг</b> регрессээр хасан, <b>гэмтлийн</b> (алгалын хатуулгийн бууралт) үеийн давтамжийн шилжилт, хэлбэрийн өөрчлөлтийг (MAC) илрүүлнэ; WIM-ээр тэнхлэгийн ачааллын гистограмм гаргаж, <b>хэт ачааллыг</b> илрүүлж, сэрэмжлүүлгийн түвшинг тогтооно.",
    kit: ["Гүүрийн загвар 1:83 (30 + 40 + 30 м, хайрцаг огтлолтой урьдчилан хүчитгэсэн гулдмай, m = 20 т/м, EI = 1.5·10¹¹ Н·м²)", "7 × MEMS хурдатгал мэдрэгч (±2 g, 25 мкg/√Гц), 3 × деформаци мэдрэгч, 3 × температур, LVDT (±50 мм)", "Хөдөлгөөнт жинлүүр (кварц, 2 эгнээ, COST 323 B(10)), DAQ (24 бит, 50 Гц, GPS синхрон, 4G)", "Мониторингийн самбар: FFT, оргил сонголт, MAC, регресс, сэрэмжлүүлэг"],
    theory: `<p><b>Модаль загвар.</b> Эйлер–Бернуллийн дам нуруу (20 элемент, Эрмитийн функц), K·φ = ω²·M·φ-г Холецкийн задаргаа + Жакобийн аргаар бодно; φ — массаар нормчилсон. Хариу: q̈<sub>i</sub> + 2ζω<sub>i</sub>q̇<sub>i</sub> + ω<sub>i</sub>²q<sub>i</sub> = Σ P<sub>a</sub>·φ<sub>i</sub>(x<sub>a</sub>) + орчны чичиргээ; ζ = 1.5 %. Деформаци — <b>модаль хурдатгалын арга</b>: M = Σ P·IL<sub>M</sub>(x) + Σ(q<sub>i</sub> − F<sub>i</sub>/ω<sub>i</sub>²)·EIφ<sub>i</sub>″, ε = M·y/EI.</p>
<p><b>Ажиллагааны модаль шинжилгээ (OMA).</b> 2048 цэг (41 с), 1024 цэгийн Ханны цонх, 50 % давхцал (Уэлч) → PSD; бүх мэдрэгчийн нормчилсон дундаж <b>ANPSD</b>-ийн оргилоос f<sub>i</sub> (параболт интерполяц, Δf = 0.049 Гц), харилцан спектрийн фазаас ажиллагааны хэлбэр φ. Хэлбэрийн харьцуулалт: <b>MAC = (φ<sub>a</sub>ᵀφ<sub>b</sub>)²/(φ<sub>a</sub>ᵀφ<sub>a</sub>·φ<sub>b</sub>ᵀφ<sub>b</sub>)</b> (1 — ижил).</p>
<p><b>Температурын нөлөө.</b> E(T) буурахад f ∝ √(EI/m) бага зэрэг буурна (≈ −0.12 %/°C); 0 °C-оос доош тулгуурын холбоос, асфальт хөлдөж хатуурснаар f огцом өснө (Z24 гүүрийн туршлага). УБ-т −39 °C хүртэл хүйтэрдэг тул энэ нөлөө гэмтлийн нөлөөнөөс их байж болно → f–T <b>регресс</b> (0 °C-д хугарсан хоёр шугам) байгуулж үлдэгдлийг ±3σ хяналтын хязгаартай харьцуулна (шинэлэг байдлыг илрүүлэх).</p>
<p><b>Гэмтэл</b>: алгалын дунд 10 м-т EI буурахад тухайн алгалд их оролцдог хэлбэрийн давтамж буурч, хэлбэр (MAC, муруйлт) өөрчлөгдөнө. <b>WIM</b>: тэнхлэгийн ачааллын гистограмм, хэт ачаалал (тэнхлэг > хязгаар, нийт жин > 18/25/32/40 т — 2/3/4/5+ тэнхлэг). Сэрэмжлүүлэг: Δf₁ < −1 % / −2 %, MAC < 0.95 / 0.90, ε > 25 / 40 με (зураг төслийн ачааллын ≈ 35 / 55 %), LVDT > 30 / 36 мм.</p>`,
    safety: "Мэдрэгч суурилуулах, засварлах ажлыг гүүрэн доорх үзлэгийн тэрэг/өргөгчөөр, хөдөлгөөнийг хэсэгчлэн хааж гүйцэтгэнэ; өндрийн ажилд хамгаалалтын бүс зүүнэ. DAQ шүүгээ, нарны хавтангийн цахилгааныг газардуулж, аянгын хамгаалалт хийнэ. WIM-ийн мэдрэгчийг хучилтад суулгахад замын хөдөлгөөний зохицуулалтын тэмдэг байрлуулна. Өгөгдлийн сэрэмжлүүлэг ирэхэд гүүрийг хаах шийдвэрийг инженерийн үзлэгээр баталгаажуулна.",
    steps: ["Мэдрэгчийн сүлжээ, өгөгдөл цуглуулах системтэй танилц (самбар)", "Орчны чичиргээнээс FFT-ээр f₁…f₃, хэлбэрийг тодорхойлж суурь төлвийг бүртгэ", "Температурыг өөрчилж давтамжийн шилжилтийг ажигла (хөлдөлтийн нөлөө)", "7 хоногийн мониторингоор f–T регресс, ±3σ хяналтын хязгаар байгуул", "Гэмтлийн хувилбар оруулж давтамжийн шилжилт, MAC, хэлбэрийн өөрчлөлтийг илрүүл", "WIM: тэнхлэгийн ачааллын гистограмм, хэт ачааллыг илрүүл", "Сэрэмжлүүлгийн түвшин, дүгнэлт гарга"],
    params: [
      { k: "T", n: "Агаарын температур T", u: "°C", min: -40, max: 40, step: 1, v: 10 },
      { k: "dmg", n: "Гэмтлийн хувилбар (алгалын дунд 10 м)", opts: [["0", "Гэмтэлгүй"], ["1", "1-р алгал (30 м)"], ["2", "2-р алгал (40 м, голын дээр)"], ["3", "3-р алгал (30 м)"]], v: "0" },
      { k: "sev", n: "Хатуулгийн бууралт EI", u: "%", min: 0, max: 60, step: 5, v: 35 },
      { k: "speed", n: "Симуляцийн хурд", opts: [["1", "×1 (бодит хугацаа)"], ["5", "×5"], ["20", "×20"]], v: "5" },
      { k: "traffic", n: "Хөдөлгөөний эрчим", opts: [["light", "Бага (~200 машин/ц)"], ["normal", "Дунд (~450 машин/ц)"], ["heavy", "Их (~1000 машин/ц)"]], v: "normal" },
      { k: "axlim", n: "Тэнхлэгийн ачааллын хязгаар", u: "т", min: 8, max: 13, step: 0.5, v: 10 },
      { k: "season", n: "Мониторингийн улирал", opts: [["spr", "Хавар (−12…+12 °C)"], ["win", "Өвөл (−33…−5 °C)"], ["sum", "Зун (+8…+30 °C)"]], v: "spr" },
      { k: "chart", n: "График", opts: [["spec", "ANPSD спектр"], ["mode", "Хэлбэр φ: FEM / суурь / одоо"], ["fT", "f₁ — температур (регресс)"], ["ctrl", "Хяналтын график (үлдэгдэл)"], ["wim", "WIM тэнхлэгийн гистограмм"]], v: "spec" },
      { k: "mode", n: "Хэлбэрийн дугаар", opts: [["1", "1-р хэлбэр"], ["2", "2-р хэлбэр"], ["3", "3-р хэлбэр"]], v: "1" },
      { k: "anim", n: "Сонгосон хэлбэрийг 3D-д хөдөлгөөнөөр харуулах", bool: true, v: false },
    ],
    actions: [{ k: "base", n: "Суурь төлөв бүртгэх (FFT)", icon: "check", pri: true }, { k: "ident", n: "Давтамж тодорхойлж бүртгэх", icon: "search" }, { k: "camp", n: "7 хоногийн мониторинг", icon: "timer" }, { k: "heavy", n: "Хэт ачаатай машин илгээх", icon: "zap" }, { k: "clr", n: "Сэрэмжлүүлэг цэвэрлэх", icon: "reset" }],
    chart: { x: "Давтамж f, Гц", y: "ANPSD (нормчилсон)", type: "line", logy: true, series: [{ n: "одоо", c: "#e11d48" }, { n: "суурь", c: "#2563eb" }] },
    cols: ["Бүртгэл", "T, °C", "f₁, Гц", "f₂, Гц", "f₃, Гц", "MAC₁/₂/₃", "Δf₁ T-засв., %", "Төлөв"],
    view: { pos: [0.2, 8.9, 19.9], target: [0, 3.3, -0.6] },
    reset() {
      vehs.forEach((o) => { o.pv.on = false; o.pv.g.visible = false; }); vehs = []; wim = []; alarms = {}; stab = 0; base = null; camp = null; idn = null; q.fill(0); v.fill(0); simT = 0; nsamp = 0; wi = 0; sgBuf.fill(0); sgMax = 0; nextSp = [0, 2];
      X.clearRows(); X.result(null); rebuildModel(); prefill(); X.step(0); chartUpd(); drawMon(); bendUpd(0); labels();
    },
    onParam(k) {
      if (k === "dmg" || k === "sev") { modelDirty = true; modelT = 1; }
      if (k === "T") { setModes(); stab = simT; X.step(2); }
      if (k === "chart" || k === "mode") chartUpd();
      if (k === "axlim" && p.chart === "wim") chartUpd();
      labels();
    },
    onAction(k) {
      if (k === "base") { fresh(); idn = identify(); if (!idn) { X.note("Өгөгдөл хангалтгүй (41 с шаардлагатай)", true); return; } base = { f: idn.f.slice(), phi: idn.phi.map((a) => a.slice()), spec: idn.spec, T: idn.T }; rowIdent("Суурь"); X.step(0); X.step(1); chartUpd();
        X.result(`Суурь төлөв (T = ${nf(base.T, 0)} °C): f₁ = ${nf(base.f[0], 3)}, f₂ = ${nf(base.f[1], 3)}, f₃ = ${nf(base.f[2], 3)} Гц (FEM: ${[0, 1, 2].map((m) => nf(tabFreq(tabD, base.T, m), 3)).join(", ")} Гц). Ажиллагааны хэлбэрийг 7 мэдрэгчээр бүртгэв — цаашид MAC, Δf-ийг үүнтэй харьцуулна.`); return; }
      if (k === "ident") { fresh(); idn = identify(); if (!idn) return; rowIdent("Тодорхойлолт"); if (base && Math.abs(idn.T - base.T) >= 5) X.step(2); if (+p.dmg && p.sev > 0 && base) X.step(4); X.step(6); chartUpd();
        if (base) { const dr = (idn.f[0] / base.f[0] - 1) * 100, dc = (idn.f[0] / predF1(idn.T) - 1) * 100, macs = [0, 1, 2].map((m) => MAC(idn.phi[m], base.phi[m]));
          X.result(`T = ${nf(idn.T, 0)} °C (суурь ${nf(base.T, 0)} °C): f₁ = ${nf(idn.f[0], 3)} Гц — суурьтай шууд харьцуулбал <b>${nfs(dr, 2)} %</b>, температурын нөлөөг хассаны дараа <b>${nfs(dc, 2)} %</b>; MAC₁…₃ = ${macs.map((m) => nf(m, 3)).join(" / ")}. ${dc < -1 ? "Температураар тайлбарлагдахгүй давтамжийн бууралт → <b>хатуулгийн бууралт (гэмтэл)</b> сэжиглэнэ; хамгийн их өөрчлөгдсөн хэлбэрээс гэмтлийн алгалыг тодорхойлж, үзлэг хийнэ." : Math.abs(dr) > 1 ? "Шууд зөрүү их боловч температурын засварын дараа хэвийн — хуурамч сэрэмжлүүлгээс сэргийлэв." : "Хэвийн хэлбэлзлийн хүрээнд."}`); }
        return; }
      if (k === "camp") { campaign(); return; }
      if (k === "heavy") { if (!spawn(1, "s5")) { pendHeavy = true; X.note("Хэт ачаатай машин эгнээ чөлөөлөгдмөгц орж ирнэ"); } else X.note("5 тэнхлэгт хэт ачаатай (≈ 52 т) машин WIM-ээр орж ирж байна"); X.step(5); return; }
      if (k === "clr") { alarms = {}; sgMax = 0; X.note("Сэрэмжлүүлгийг цэвэрлэв"); return; }
    },
    tick(dt, tt) {
      if (modelDirty) { modelT += dt; if (modelT > 0.3) rebuildModel(); }
      acc_ += Math.min(dt, 0.1) * (+p.speed) * FS; let n = Math.floor(acc_); acc_ -= n; n = Math.min(n, 400); for (let i = 0; i < n; i++) step();
      if (pendHeavy && spawn(1, "s5")) pendHeavy = false;
      fftT += dt; if (fftT > 1.0) { fftT = 0; idn = identify(); if (p.chart === "spec" || p.chart === "mode") chartUpd(); }
      monT += dt; if (monT > 0.33) { monT = 0; drawMon(); labels(); }
      bendUpd(tt);
    },
    read() {
      const tC = +p.T, mx = Math.max(...buf[3].slice(0, Math.min(NB, nsamp)).map((a) => Math.abs(a)), 0), ov = wim.filter((w) => w.over).length, L = Math.max(0, ...Object.values(alarms).map((a) => a.lvl));
      return [["Агаарын / хавтангийн температур", `${nf(tC, 0)} / ${nf(tC + 1.5, 1)}`, "°C"], ["f₁ / f₂ / f₃ (FFT)", idn ? idn.f.map((f) => nf(f, 3)).join(" / ") : "—", "Гц"], ["f₁ FEM (одоогийн төлөв)", nf(tabFreq(tabD, tC, 0), 3), "Гц"],
        ["Δf₁ суурьтай (шууд / T-засв.)", base && idn ? `${nfs((idn.f[0] / base.f[0] - 1) * 100, 2)} / ${nfs((idn.f[0] / predF1(idn.T) - 1) * 100, 2)}` : "—", "%"], ["MAC₁ / MAC₂ / MAC₃", base && idn ? [0, 1, 2].map((m) => nf(MAC(idn.phi[m], base.phi[m]), 3)).join(" / ") : "—"],
        ["A4 хурдатгал (41 с max)", nf(mx / 9.81 * 1000, 2), "мg"], ["SG2 деформаци (одоо / max)", `${nf(sgNow[1], 1)} / ${nf(sgMax, 1)}`, "με"], ["LVDT1 / LVDT2 заадас (α·L·ΔT)", `${nfs(lvd, 1)} / ${nfs(lvd * 30 / 70, 1)}`, "мм"],
        ["WIM: машин / хэтрэлт", `${wim.length} / ${ov}`], ["Сэрэмжлүүлгийн түвшин", L >= 3 ? "3 — УЛААН" : L === 2 ? "2 — ШАР" : "1 — НОГООН"]];
    },
    busy: () => false,
    dispose() { vmC.forEach((m) => m.dispose()); vmC.clear(); },
    snap: () => ({ base: base ? { f: base.f, phi: base.phi, T: base.T } : null }),
    load(s) { if (!s) return; if (s.base && Array.isArray(s.base.f)) base = { f: s.base.f, phi: s.base.phi, T: s.base.T, spec: [] }; chartUpd(); },
  };
  let pendHeavy = false;
  return I;
}

/* ======================= бүртгэл ======================= */
const MODES = { scour: SCOUR, wind: WIND, ndt: NDT, shm: SHM };
SG.sim("bhm", (X, mode) => (MODES[mode] || SCOUR)(X));
})();
