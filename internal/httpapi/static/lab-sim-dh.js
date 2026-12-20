/* surgalt.mn — лабораторийн хөдөлгүүр «dh»: дулаан хангамжийн инженерчлэл (их сургуулийн «Дулаан хангамж» хөтөлбөр).
   Нөхцөл: Улаанбаатар — халаалтын тооцооны гадна температур −39 °C, халаалтын улирал ≈ 8 сар (≈ 240 хоног, дундаж −11 °C),
   ДЦС-аас 150/70 эсвэл 130/70 °C чанарын температурын графикаар (70 °C-ийн хугаралттай) хаалттай хоёр хоолойт сүлжээ.
   net  — дулааны сүлжээ: ДЦС → гол шугам → 6 хэрэглэгч, модны сүлжээний гидравлик (Дарси–Вейсбах, Альтшуль), хоолойн дулааны
          алдагдал (ППУ/эрдэс хөвөн, суваг/суваггүй/агаарт), гидравлик тэнцвэргүй байдал, диафрагм (d = 10·⁴√(G²/ΔH)), хоолой хагарах;
   cond — дулаан дамжуулалт: олон давхар хана ба хоолойн тусгаарлалтын эсэргүүцлийн хэлхээ, температурын профиль, критик радиус,
          эдийн засгийн зузаан, урсгал зогсоход хөлдөх хугацаа (1D радиаль FDM + хайлалтын далд дулаан), чийгтэй тусгаарлалт;
   load — дулааны ачаалал: q₀·V·(t_д − t_г), агааржуулалт, халуун ус (цагийн тэгш бус коэф.), Q(t_г) график, градус-хоног,
          ачааллын үргэлжлэх муруй (Россандер), жилийн Гкал, суурь/оргил эх үүсвэрийн хуваарилалт;
   hx   — кожух-хоолойт дулаан солилцуур (TEMA): хоолойн/кожухын тал (Диттус–Бёльтер, Керн), U, LMTD·F (1-2, 2-4), ε-NTU, бохирдол
          R_f(τ), даралтын уналт, дулааны тэнцлээр хэмжих, ПСВ (уурын конденсац);
   heat — дулааны төв (ИТП): элеватор (u, хошууны диаметр), хамааралгүй холболт (ДС + насос), цаг агаарын муруйгаар удирдах,
          халуун усны 1 ба 2 шатлалт бэлтгэл, барилгын дотоод температурын тэнцэл (радиатор Q ∝ Δt^1.3);
   hyd  — пьезометрийн график: газрын профиль, барилгын өндөр, статик даралт, буцалт/вакуум/60 м хязгаар, R ба диаметр сонголт,
          дарах насосны станц;
   pump — сүлжээний насосны станц: 1–3 насос зэрэгцээ/цуваа, ойртолтын хууль, тогтмол/пропорциональ/алсын Δp удирдлага, NPSH
          (халуун усны ханасан даралт), шавар баригч, тэлэлтийн сав, нэмэлт тэжээл, жилийн цахилгааны зардал;
   bldg — барилгын дулаан алдагдал (EN 12831 маягаар): Σ U·A·b + Σ ψ·L, агааржуулалт/нэвчилт (n₅₀, blower-door), нэмэгдэл,
          ГСОП-оос хамаарсан шаардлагатай R-тай харьцуулах, өрөөний задаргаа;
   eff  — дулаан хангамжийн үр ашиг: эх үүсвэр → дамжуулах → түгээх → хэрэглэгч Sankey, дулааны тоолуур (EN 1434 MPE),
          буцах усны температурын нөлөө, арга хэмжээний хөрөнгө оруулалт, хэмнэлт, эргэн төлөгдөх хугацаа, NPV.
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (том объектыг масштабтай загвараар). Шуугиан — сийдтэй rng.
   Кадр бүрд геометр, материал үүсгэхгүй; канвасыг зөвхөн өөрчлөгдсөн үед, хязгаарлагдсан давтамжтай дахин зурна. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, GR = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending }); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null;
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 14 }, o || {}));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// сийдтэй санамсаргүй тоо (mulberry32) ба Гауссын шуугиан — хамтрагчид ижил дараалал авна
function rng(seed) { let s = (seed >>> 0) || 1; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.g = () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); }; r.seed = (v) => { s = (v >>> 0) || 1; }; return r; }
// хоёртын хайлт: f(a)·f(b) ≤ 0 гэж үзнэ (эсрэг тохиолдолд ойрын төгсгөл)
function bisect(f, a, b, n = 48) { let fa = f(a); const fb = f(b); if (fa * fb > 0) return Math.abs(fa) < Math.abs(fb) ? a : b; for (let i = 0; i < n; i++) { const m = (a + b) / 2, fm = f(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } } return (a + b) / 2; }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px) => `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots}], {xr, yr, xl, yl, lines, fs, dark}) — самбар / HMI дээрх график
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b, dk = !!o.dark;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t;
  const sx = (v) => X0 + (v - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (v - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = o.bg || (dk ? "#0b1220" : "#ffffff"); c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = dk ? "#1e293b" : "#e2e8f0"; c.font = F(fs, 600);
  const xt = o.xt || ticks(xa, xb, o.nx || 5), yt = o.yt || ticks(ya, yb, o.ny || 4), lc = dk ? "#94a3b8" : "#475569";
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = lc; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = lc; c.fillText(String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = dk ? "#475569" : "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  if (o.under) o.under(sx, sy, X0, Y0, pw, ph);
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let pen = false; for (const p of s.pts) { if (!Number.isFinite(p[1])) { pen = false; continue; } if (pen) c.lineTo(sx(p[0]), sy(p[1])); else { c.moveTo(sx(p[0]), sy(p[1])); pen = true; } } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 6 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.9, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top", halo: dk ? "#0b1220" : "#ffffff" });
  }
  if (o.over) o.over(sx, sy, X0, Y0, pw, ph);
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: dk ? "#cbd5e1" : "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: dk ? "#cbd5e1" : "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
function chip(c, s, x, y, bg, fg = "#ffffff", fs = 16) { c.font = F(fs, 800); const w = c.measureText(s).width + fs; rr(c, x, y - fs * 0.75, w, fs * 1.5, fs * 0.4); c.fillStyle = bg; c.fill(); txt(c, s, x + fs / 2, y, { f: F(fs, 800), c: fg }); return w; }
// температур → өнгө (0 °C хөх → 60 шар → 150 улаан)
const TSTOP = [[-40, [76, 29, 149]], [0, [37, 99, 235]], [40, [6, 182, 212]], [70, [250, 204, 21]], [100, [249, 115, 22]], [150, [220, 38, 38]]];
function tcol(t) { t = fin(t, 0); let i = 1; while (i < TSTOP.length - 1 && t > TSTOP[i][0]) i++; const [a, ca] = TSTOP[i - 1], [b, cb] = TSTOP[i], u = clamp((t - a) / (b - a), 0, 1);
  return "#" + ca.map((v, k) => Math.round(lerp(v, cb[k], u)).toString(16).padStart(2, "0")).join(""); }

/* ---------- физик: ус, хоолой, дулааны алдагдал ---------- */
// усны шинж (0–180 °C, даралттай): ρ кг/м³, c_p Ж/(кг·К), μ Па·с (Фогел), λ Вт/(м·К), p_s кПа (Антуан)
const WP = {
  rho: (t) => 1000 - 0.0178 * Math.abs(t - 4) ** 1.7,
  cp: (t) => 4177 + 0.01 * (t - 35) ** 2,
  mu: (t) => 2.414e-5 * 10 ** (247.8 / (clamp(t, -5, 250) + 133.15)),
  lam: (t) => 0.569 + 0.00188 * t - 7.9e-6 * t * t,
  pr: (t) => WP.mu(t) * WP.cp(t) / WP.lam(t),
  ps: (t) => (t <= 100 ? 10 ** (8.07131 - 1730.63 / (233.426 + t)) : 10 ** (8.14019 - 1810.94 / (244.485 + t))) * 0.133322,
  hs: (t) => Math.max(0, WP.ps(t) - 101.325) * 1000 / (WP.rho(t) * GR), // буцалтаас сэргийлэх илүүдэл даралт, м
};
// гидравлик: G кг/с, d м (дотоод), k_э = 0.5 мм (дулааны сүлжээ) → v, Re, λ (Альтшуль / ламинар), R Па/м
function hydro(G, d, t = 90, ke = 5e-4) {
  const rho = WP.rho(t), mu = WP.mu(t), A = Math.PI * d * d / 4, v = Math.abs(G) / (rho * A), Re = Math.max(1, rho * v * d / mu);
  const ft = 0.11 * (ke / d + 68 / Re) ** 0.25, fl = 64 / Re, f = Re < 2300 ? fl : Re > 4000 ? ft : lerp(fl, ft, (Re - 2300) / 1700);
  return { v, Re, f, R: f / d * rho * v * v / 2, rho };
}
// ГОСТ 10704 хоолой: [DN, гадна мм, хана мм, ППУ бүрээсийн гадна мм]
const DN = [[50, 57, 3.5, 125], [65, 76, 3.5, 140], [80, 89, 4, 160], [100, 108, 4, 200], [125, 133, 4, 225], [150, 159, 4.5, 250], [200, 219, 6, 315], [250, 273, 7, 400],
  [300, 325, 8, 450], [350, 377, 9, 500], [400, 426, 9, 560], [500, 530, 8, 710], [600, 630, 9, 800], [700, 720, 10, 900], [800, 820, 10, 1000], [1000, 1020, 12, 1200]];
const pipeOf = (dn) => { const r = DN.find((x) => x[0] >= dn) || DN[DN.length - 1]; return { dn: r[0], d: (r[1] - 2 * r[2]) / 1000, dout: r[1] / 1000, Dppu: r[3] / 1000 }; };
// R ≤ Rmax байх хамгийн бага DN
function dnFor(G, t = 110, Rmax = 80) { for (const r of DN) { const p = pipeOf(r[0]); if (hydro(G, p.d, t).R <= Rmax) return p; } return pipeOf(1000); }
// тусгаарлалт: λ Вт/(м·К), зузаан (ППУ-д бүрээсээс), суурилуулалт
const INS = {
  ppu: { n: "ППУ, суваггүй (полиэтилен бүрээс)", lam: 0.033, lay: "soil" },
  mw: { n: "Эрдэс хөвөн, төмөр бетон сувагт", lam: 0.048, lay: "chan" },
  mwwet: { n: "Эрдэс хөвөн, сувагт — чийгтэй (хуучин)", lam: 0.13, lay: "chan" },
  air: { n: "Эрдэс хөвөн, агаарт (тулгуур дээр)", lam: 0.05, lay: "air" },
};
// нэг хоолойн шугаман дулааны алдагдал q, Вт/м: R_тус = ln(D/d)/(2πλ) + гадна (хөрс ln(4h/D)/(2πλ_х) | суваг | агаар 1/(πDα))
function qLoss(o) {
  const d = o.d, D = Math.max(o.D, d * 1.0001), li = o.li, h = o.h ?? 1.5, ls = o.ls ?? 1.6, w = o.w ?? 3;
  const Ri = Math.log(D / d) / (TAU * li);
  let Ro;
  if (o.lay === "air") Ro = 1 / (Math.PI * D * (11.6 + 7 * Math.sqrt(Math.max(0, w))));
  else if (o.lay === "chan") { const Dc = 2.2 * D + 0.3; Ro = 1 / (Math.PI * D * 8) + 1 / (Math.PI * Dc * 8) + Math.log(4 * h / Dc) / (TAU * ls); }
  else Ro = Math.log(4 * h / D) / (TAU * ls);
  const q = (o.t - o.te) / (Ri + Ro);
  return { q, Ri, Ro, ts: o.te + q * Ro };
}
// температурын график (чанарын удирдлага, Соколов): Q̄ = (t_д − t_г)/(t_д − t_г.т); n = 0.25 → 1/(1+n) = 0.8
function tGraph(to, s = 150, ti = 20, tod = -39) {
  const Q = clamp((ti - to) / (ti - tod), 0, 1.3), a = 62.5 * Q ** 0.8, th = 25, dn = s - 70;
  let t1 = ti + a + (dn - th / 2) * Q; const t2 = ti + a - th / 2 * Q, t3 = ti + a + th / 2 * Q, brk = t1 < 70; if (brk) t1 = 70;
  return { Q, t1, t2, t3, brk };
}
// Улаанбаатарын сарын дундаж температур (I…XII), °C
const UBT = [-21.6, -16.6, -7.4, 1.2, 9.6, 15.0, 17.3, 15.4, 8.9, 0.0, -10.9, -19.0];
const MON = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
// халаалтын улирлын хоногууд (IX 15 – V 15): сар бүрийн халаалттай хоног
const HDAYS = [31, 28, 31, 30, 15, 0, 0, 0, 16, 31, 30, 31];
const GCAL = 1.163; // МВт·ц / Гкал

/* ---------- 3D туслахууд ---------- */
// хөлтэй / хананд өлгөх самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0;
  const scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  if (o.legs !== false) [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// гэрэлт дохио: {g, set(on, hex?)}
function lamp(X, hex = "#22c55e", r = 0.09) {
  const m = own(X, hex, { r: 0.3, e: hex, ei: 0 }), g = new T.Group();
  const base = X.cyl(r * 1.25, r * 1.25, 0.06, "#1f2937", { seg: 16 }); base.rotation.x = Math.PI / 2; g.add(base);
  const lens = new T.Mesh(new T.SphereGeometry(r, 16, 10, 0, TAU, 0, Math.PI / 2), m); lens.rotation.x = Math.PI / 2; lens.position.z = 0.06; g.add(lens);
  let st = null, hc = hex;
  return { g, m, set(on, hx) { const c = hx || hex; if (st === on && hc === c) return; st = on; if (hc !== c) { hc = c; m.color.copy(X.col(c)); m.emissive.copy(X.col(c)); } m.emissiveIntensity = on ? 1.6 : 0.02; } };
}
// аналог хэмжүүр (манометр/термометр): {g, set(0..1)} — нүүр +z
function meter(X, title, o = {}) {
  const w = o.w || 0.9, h = o.h || 0.75, g = new T.Group();
  const fr = o.round ? X.cyl(w * 0.55, w * 0.55, 0.14, o.frame || "#1f2937", { seg: 28, m: 0.5 }) : X.box(w, h, 0.18, o.frame || "#1f2937", { r: 0.5 });
  if (o.round) { fr.rotation.x = Math.PI / 2; fr.position.set(0, -h / 2, -0.07); } else fr.position.set(0, -h / 2, -0.095); g.add(fr);
  const [cv, c] = canvas(256, 214); c.fillStyle = "#fbfbf5"; c.fillRect(0, 0, 256, 214);
  c.translate(128, 170); c.strokeStyle = "#111827"; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 118, -Math.PI * 0.8, -Math.PI * 0.2); c.stroke();
  const sc = o.scale || [0, 1], n = 10;
  for (let i = 0; i <= n * 5; i++) { const a = -Math.PI * 0.8 + (i / (n * 5)) * Math.PI * 0.6, l = i % 5 ? 8 : 16; c.lineWidth = i % 5 ? 1.2 : 2.4; c.beginPath(); c.moveTo(Math.cos(a) * 118, Math.sin(a) * 118); c.lineTo(Math.cos(a) * (118 - l), Math.sin(a) * (118 - l)); c.stroke(); }
  c.font = F(17, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let i = 0; i <= n; i += 2) { const a = -Math.PI * 0.8 + (i / n) * Math.PI * 0.6, v = sc[0] + (sc[1] - sc[0]) * i / n; c.fillText(String(+v.toPrecision(3)), Math.cos(a) * 86, Math.sin(a) * 86); }
  if (o.red != null) { const a = -Math.PI * 0.8 + o.red * Math.PI * 0.6; c.strokeStyle = "#dc2626"; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 112, a, -Math.PI * 0.2); c.stroke(); }
  c.font = F(26, 800); c.fillText(title, 0, -36);
  const face = new T.Mesh(new T.PlaneGeometry(w * 0.9, h * 0.9), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.005; g.add(face);
  const pv = new T.Group(); pv.position.set(0, -h * 0.45 + h * 0.9 * (44 / 214), 0.012); g.add(pv);
  const ng = new T.BoxGeometry(0.012, h * 0.62, 0.004); ng.translate(0, h * 0.31, 0);
  pv.add(new T.Mesh(ng, X.mat("#b91c1c", { r: 0.4 })));
  let lastA = 99;
  return { g, set(f) { const a = 0.3 * Math.PI * (1 - 2 * clamp(fin(f), -0.02, 1.05)); if (Math.abs(a - lastA) > 1e-4) { lastA = a; pv.children[0].rotation.z = a; } } };
}
// аппаратын шүүгээ
function cabinet(X, w, h, d, hex = "#d4d9df", o = {}) {
  const g = new T.Group(); g.add(X.rbox(w, h, d, 0.04, hex, { r: 0.55, m: 0.15 }));
  const nd = o.doors || 1, dw = w / nd;
  for (let i = 0; i < nd; i++) {
    const s = X.box(0.012, h * 0.94, 0.01, "#6b7280"); s.position.set(-w / 2 + dw * i + 0.02, h * 0.03, d / 2 + 0.004); if (i) g.add(s);
    const hd = X.box(0.05, 0.28, 0.05, "#374151", { m: 0.5 }); hd.position.set(-w / 2 + dw * (i + 1) - 0.12, h * 0.48, d / 2 + 0.02); g.add(hd);
  }
  g.add(X.box(w, 0.12, d * 0.96, "#1f2937"));
  return g;
}
// асинхрон хөдөлгүүрийн их бие (тэнхлэг +x): {g, shaft, box}
function motorBody(X, r = 0.45, len = 1.2, hex = "#2f6f9f") {
  const g = new T.Group(), m = X.mat(hex, { r: 0.45, m: 0.35 });
  const body = X.cyl(r, r, len, m, { seg: 28 }); body.rotation.z = -Math.PI / 2; body.position.set(-len / 2, r + 0.12, 0); g.add(body);
  const fg = new T.BoxGeometry(len * 0.92, 0.05, r * 0.16);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; if (Math.abs(Math.sin(a) + 1) < 0.3) continue; const f = new T.Mesh(fg, m); f.position.set(0, r + 0.12 + Math.sin(a) * r, Math.cos(a) * r); f.rotation.x = a; g.add(f); }
  const cowl = X.cyl(r * 0.95, r * 0.95, len * 0.24, "#3b4652", { seg: 28, r: 0.5 }); cowl.rotation.z = -Math.PI / 2; cowl.position.set(-len / 2 - len * 0.24, r + 0.12, 0); g.add(cowl);
  const box = X.box(r * 0.8, r * 0.4, r * 0.8, m); box.position.set(0, 2 * r + 0.1, 0); g.add(box);
  [-1, 1].forEach((s) => { const ft = X.box(len * 0.75, 0.14, 0.16, "#27313b", { m: 0.4 }); ft.position.set(0, 0, s * r * 0.72); g.add(ft); });
  const shaft = new T.Group(); shaft.position.set(len / 2 + 0.05, r + 0.12, 0); g.add(shaft);
  const sm = X.cyl(r * 0.14, r * 0.14, 0.4, "#c7ccd4", { m: 0.85, r: 0.25, seg: 14 }); sm.rotation.z = -Math.PI / 2; shaft.add(sm);
  const key = X.box(0.2, 0.03, 0.04, "#9ca3af", { m: 0.8 }); key.position.set(0.2, r * 0.14, 0); shaft.add(key);
  return { g, shaft, box, axisY: r + 0.12 };
}
// урсгалын «бөөмс» (зам дагуу хөдлөх бөмбөлгүүд): {mesh, set(on, speed, upTo), tick(dt), color(hex)} — нэг InstancedMesh
function pulses(X, pts, n = 24, r = 0.07, hex = "#fde047") {
  const V = pts.map((p) => new T.Vector3(...p)), Ls = [0]; for (let i = 1; i < V.length; i++) Ls.push(Ls[i - 1] + V[i].distanceTo(V[i - 1]));
  const tot = Ls[Ls.length - 1] || 1, mt = basic(X, { c: hex, op: 0.95 }), im = new T.InstancedMesh(new T.SphereGeometry(r, 10, 8), mt, n);
  im.renderOrder = 5; im.frustumCulled = false; const m4 = new T.Matrix4(), v = new T.Vector3(); let ph = 0, on = false, sp = 1, lim = tot, hc = hex;
  const at = (d) => { let i = 1; while (i < Ls.length - 1 && Ls[i] < d) i++; const u = (d - Ls[i - 1]) / Math.max(1e-6, Ls[i] - Ls[i - 1]); v.lerpVectors(V[i - 1], V[i], clamp(u, 0, 1)); return v; };
  const P = { mesh: im, set(o, s = 1, upTo) { on = o; sp = s; lim = upTo != null ? clamp(upTo, 0, 1) * tot : tot; },
    color(h) { if (h !== hc) { hc = h; mt.color.copy(X.col(h)); } },
    tick(dt) { if (!on) { if (P._v) { for (let i = 0; i < n; i++) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; P._v = false; } return; }
      P._v = true; ph = (ph + dt * sp / Math.max(tot, 1) * 3) % 1; if (ph < 0) ph += 1;
      for (let i = 0; i < n; i++) { const d = ((i / n + ph) % 1) * tot; if (d > lim) m4.makeScale(0, 0, 0); else { const p = at(d); m4.makeScale(1, 1, 1); m4.setPosition(p.x, p.y, p.z); } im.setMatrixAt(i, m4); }
      im.instanceMatrix.needsUpdate = true; } };
  for (let i = 0; i < n; i++) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); } return P;
}
// Олон цэгт хоолой (тохойтой): цилиндр + бөмбөрцөг холбоос; бүх хэсэг нэг материалтай (m)
function pipeRun(X, parent, pts, r, m) {
  const out = []; for (let i = 0; i + 1 < pts.length; i++) { const c = rod(X, r, m); seg(c, ...pts[i], ...pts[i + 1]); parent.add(c); out.push(c); }
  for (let i = 1; i + 1 < pts.length; i++) { const s = X.sphere(r * 1.08, m, { seg: 12 }); s.position.set(...pts[i]); parent.add(s); out.push(s); }
  return out;
}
// барилгын фасадын текстур (давхар × цонх)
function facade(X, nx, ny, o = {}) {
  const [cv, c] = canvas(256, 256); c.fillStyle = o.wall || "#e7dcc6"; c.fillRect(0, 0, 256, 256);
  const cw = 256 / nx, chh = 256 / ny;
  for (let j = 0; j < ny; j++) { c.fillStyle = "rgba(0,0,0,0.06)"; c.fillRect(0, j * chh, 256, 2); for (let i = 0; i < nx; i++) { c.fillStyle = o.win || "#3b4a5e"; c.fillRect(i * cw + cw * 0.22, j * chh + chh * 0.25, cw * 0.56, chh * 0.5); c.fillStyle = "rgba(255,255,255,0.35)"; c.fillRect(i * cw + cw * 0.22, j * chh + chh * 0.25, cw * 0.56, 2); } }
  return ctex(cv);
}
// барилга: {g, m (фасадын материал — өнгө/emissive-ийг өөрчилж болно), roof}
function house(X, w, h, d, o = {}) {
  const g = new T.Group(), fl = o.floors || Math.max(1, Math.round(h / 0.5)), tx = facade(X, o.nx || Math.max(2, Math.round(w / 0.35)), fl, o), tz = facade(X, o.nz || Math.max(2, Math.round(d / 0.35)), fl, o);
  const mx = own(X, "#ffffff", { r: 0.85, map: tx }), mz = own(X, "#ffffff", { r: 0.85, map: tz }), roof = own(X, o.roof || "#6b7280", { r: 0.8 });
  mx.emissive = X.col("#ffb347"); mx.emissiveIntensity = 0; mz.emissive = X.col("#ffb347"); mz.emissiveIntensity = 0; mx.emissiveMap = tx; mz.emissiveMap = tz;
  const geo = new T.BoxGeometry(w, h, d); geo.translate(0, h / 2, 0);
  const body = new T.Mesh(geo, [mz, mz, roof, roof, mx, mx]); g.add(body);
  const par = X.box(w + 0.04, 0.06, d + 0.04, o.roof || "#6b7280"); par.position.y = h; g.add(par);
  return { g, body, m: [mx, mz], roof,
    tint(hex, glow = 0) { if (this._t === hex + glow) return; this._t = hex + glow; const c = X.col(hex); mx.color.copy(c); mz.color.copy(c); mx.emissiveIntensity = mz.emissiveIntensity = glow; } };
}
// гар хаалт (вентиль): {g, wheel}
function valve(X, r = 0.12, hex = "#dc2626") {
  const g = new T.Group(); const b = X.sphere(r * 0.9, "#4b5563", { seg: 14 }); b.scale.set(1.3, 1, 1); g.add(b);
  const st = X.cyl(0.025, 0.025, r * 2.2, "#9ca3af", { m: 0.8, seg: 8 }); g.add(st);
  const wheel = new T.Mesh(new T.TorusGeometry(r * 1.1, 0.022, 6, 20), X.mat(hex, { r: 0.4 })); wheel.rotation.x = Math.PI / 2; wheel.position.y = r * 2.2; g.add(wheel);
  return { g, wheel };
}
// цацрах ус/уур (хагарал): {mesh, set(on, [x,y,z], strength), tick(dt)}
function spray(X, n = 70, hex = "#bfdbfe") {
  const im = new T.InstancedMesh(new T.SphereGeometry(0.05, 8, 6), basic(X, { c: hex, op: 0.75 }), n); im.frustumCulled = false; im.renderOrder = 5;
  const P = Array.from({ length: n }, (_, i) => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, a: 0, k: i })), m4 = new T.Matrix4(); let on = false, o = [0, 0, 0], s = 1, R = rng(4242);
  const S = { mesh: im, set(b, pos, st = 1) { on = b; if (pos) o = pos; s = st; }, tick(dt) {
    P.forEach((p, i) => { p.a -= dt; if (p.a <= 0) { if (!on) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); return; } p.x = o[0]; p.y = o[1]; p.z = o[2]; p.vx = (R() - 0.5) * 1.2; p.vz = (R() - 0.5) * 1.2; p.vy = (2.5 + R() * 2.5) * s; p.a = 0.6 + R() * 0.8; }
      p.vy -= 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const sc = 0.6 + (1.4 - p.a) * 1.5; m4.makeScale(sc, sc, sc); m4.setPosition(p.x, Math.max(p.y, 0.02), p.z); im.setMatrixAt(i, m4); });
    im.instanceMatrix.needsUpdate = true; } };
  return S;
}
// ДЦС-ын загвар (тавцан дээр масштабтай): {g, smoke(on), stacks}
function chp(X, s = 1) {
  const g = new T.Group();
  const mb = X.box(2.2 * s, 1.7 * s, 1.6 * s, "#9aa4b1", { r: 0.8 }); g.add(mb);
  const tb = X.box(1.4 * s, 1.1 * s, 1.5 * s, "#b9c1cc", { r: 0.8 }); tb.position.x = 1.7 * s; g.add(tb);
  const stacks = [-0.5, 0.3].map((x) => { const st = X.cyl(0.16 * s, 0.24 * s, 3.4 * s, "#d1d5db", { seg: 18, r: 0.8 }); st.position.set(x * s, 0, -0.95 * s); g.add(st);
    [0.5, 0.75].forEach((f) => { const band = X.cyl(0.17 * s, 0.18 * s, 0.12 * s, "#dc2626", { seg: 18 }); band.position.set(x * s, 3.4 * s * f, -0.95 * s); g.add(band); }); return st; });
  const ct = X.lathe([[0.75 * s, 0], [0.55 * s, 0.9 * s], [0.5 * s, 1.3 * s], [0.58 * s, 1.7 * s]], "#cbd5e1", { r: 0.9, seg: 28 }); ct.position.set(-1.7 * s, 0, 0.2 * s); g.add(ct);
  const puff = []; const pm = basic(X, { c: "#e5e7eb", op: 0.5 });
  for (let i = 0; i < 10; i++) { const p = new T.Mesh(new T.SphereGeometry(0.2 * s, 10, 8), pm); p.visible = false; g.add(p); puff.push({ m: p, k: i }); }
  let on = true, t0 = 0;
  return { g, stacks, setOn(b) { on = b; }, tick(dt) { t0 += dt; puff.forEach((p, i) => { const ph = (t0 * 0.25 + i / puff.length) % 1, src = i % 2 ? [-1.7 * s, 1.75 * s, 0.2 * s] : [-0.5 * s, 3.45 * s, -0.95 * s];
    p.m.visible = on; p.m.position.set(src[0] + ph * 0.8 * s, src[1] + ph * 1.6 * s, src[2]); p.m.scale.setScalar(0.6 + ph * 2.2); }); pm.opacity = 0.45; } };
}
// бэлэн графикийн цуваа тохируулах товчлол
const sers = (arr) => arr.map(([n, c]) => ({ n, c }));

const ME = {};

/* ============ net — дулааны сүлжээ: модны гидравлик, температурын уналт, алдагдал, тэнцвэржүүлэлт, гэмтэл ============ */
ME.net = (X) => {
  const R = rng(1101), gT = gate(4), CP = 4190, X0 = -6.2, XE = 6.6;
  const C = [
    { n: "Б1 Сургууль", Q: 1.8, x: -3.6, z: 2.15, Lb: 120, fl: 3, w: 1.5, d: 0.8 },
    { n: "Б2 9 давхар", Q: 3.2, x: -1.5, z: -2.15, Lb: 90, fl: 9, w: 1.3, d: 0.7 },
    { n: "Б3 16 давхар", Q: 5.0, x: 0.6, z: 2.15, Lb: 150, fl: 16, w: 1.0, d: 1.0 },
    { n: "Б4 Эмнэлэг", Q: 3.6, x: 2.6, z: -2.15, Lb: 110, fl: 5, w: 1.6, d: 0.9 },
    { n: "Б5 12 давхар", Q: 4.2, x: 4.5, z: 2.15, Lb: 140, fl: 12, w: 1.2, d: 0.8 },
    { n: "Б6 ЦТП (гэр хороолол)", Q: 6.0, x: 6.5, z: -2.15, Lb: 200, fl: 2, w: 1.1, d: 0.9 },
  ];
  const NC = C.length, KB = 3; // хагарал: 4-р хэсэг (Б3 → Б4)
  let D = null, S = null, bal = false, So = new Array(NC).fill(0), dOr = new Array(NC).fill(0), iso = false, dirty = true, nz = new Array(NC).fill(1);
  const Gd = () => C.map((c) => c.Q * 1e6 / (CP * 80));            // тооцооны зарцуулалт (150/70, −39 °C)
  const segL = () => C.map((c, k) => (c.x - (k ? C[k - 1].x : X0)) / (XE - X0) * +X.p.Lm * 1000);
  function design() {
    const g = Gd(), Rd = +X.p.Rd;
    D = { seg: C.map((c, k) => dnFor(g.slice(k).reduce((a, b) => a + b, 0), 110, Rd)), br: C.map((c, i) => dnFor(g[i], 110, Rd * 1.5)) };
  }
  // нэг хоолойн шугаман дамжуулалт K = 1/(R_тус + R_гадна), Вт/(м·К)
  function Kp(p, wet) {
    const ins = INS[X.p.ins], li = wet ? 0.16 : ins.lam;
    const Dins = ins.lay === "soil" && !wet ? p.Dppu : p.dout + 2 * (0.05 + 0.1 * p.dout);
    const r = qLoss({ d: p.dout, D: Dins, li, t: 1, te: 0, lay: wet && ins.lay === "soil" ? "chan" : ins.lay, h: 1.5, w: 4 }); return r.q;
  }
  function solve() {
    if (!D) design();
    const to = +X.p.to, gr = tGraph(to, +X.p.sch), te = INS[X.p.ins].lay === "air" ? to : clamp(2 + 0.12 * to, -4, 6), L = segL(), gd = Gd(), dpS = +X.p.dp * 1000;
    const burst = X.p.flt === "burst", flood = X.p.flt === "flood", clog = X.p.flt === "clog";
    const off = (i) => burst && iso && i >= KB;
    const G = gd.slice(), Sc = gd.map((g, i) => 100e3 / (g * g) * (clog && i === 4 ? 7 : 1));
    let Gl = 0, P = [];
    const tm = 110;
    for (let it = 0; it < 70; it++) {
      let Pk = dpS; P = [];
      const Gs = C.map((c, k) => G.slice(k).reduce((a, b) => a + b, 0));
      for (let k = 0; k < NC; k++) {
        const Gsup = Gs[k] + (burst && !iso && k <= KB ? Gl : 0);
        const dl = (hydro(Gsup, D.seg[k].d, tm).R + hydro(Gs[k], D.seg[k].d, 60).R) * L[k] * 1.3;
        Pk -= dl; P.push(Pk);
      }
      for (let i = 0; i < NC; i++) {
        if (off(i)) { G[i] = 0; continue; }
        const gi = Math.max(G[i], 0.05), Sb = 2 * hydro(gi, D.br[i].d, tm).R * C[i].Lb * 1.3 / (gi * gi);
        const gn = P[i] > 0 ? Math.sqrt(P[i] / (Sb + Sc[i] + (bal ? So[i] : 0))) : 0;
        G[i] = 0.55 * G[i] + 0.45 * gn;
      }
      if (burst && !iso) { const pg = 350e3 + Math.max(0, P[KB - 1]) * 0.5; Gl = 0.62 * 0.0025 * Math.sqrt(2 * WP.rho(tm) * pg); } else Gl = 0;
    }
    const Gs = C.map((c, k) => G.slice(k).reduce((a, b) => a + b, 0)), Gsup = Gs.map((g, k) => g + (burst && !iso && k <= KB ? Gl : 0));
    // дулаан: шугамын дагуу экспоненциал хөргөлт T = t_х + (T₀ − t_х)·exp(−K·L/(G·c_p))
    const cool = (T0, K, Lm, g) => te + (T0 - te) * Math.exp(-K * Lm / (Math.max(g, 0.03) * CP));
    const Ts = [], Kseg = D.seg.map((p, k) => Kp(p, flood && k === 1)), Kbr = D.br.map((p) => Kp(p)); let T = gr.t1, lossS = 0, lossR = 0;
    for (let k = 0; k < NC; k++) { const T2 = cool(T, Kseg[k], L[k], Gsup[k]); lossS += Kseg[k] * L[k] * ((T + T2) / 2 - te); T = T2; Ts.push(T); }
    const cons = C.map((c, i) => {
      const g = G[i], gd0 = gd[i], Hb = c.Q * 1e6 / 59, UA = -Math.log(1 - 80 / 130) * gd0 * CP;
      const t1 = cool(Ts[i], Kbr[i], c.Lb, g); lossS += g > 0.03 ? Kbr[i] * c.Lb * ((Ts[i] + t1) / 2 - te) : 0;
      const eps = g > 1e-4 ? 1 - Math.exp(-UA / (g * CP)) : 0, a = eps * g * CP;
      const tin = (a * t1 + Hb * to) / (a + Hb), Qd = Math.max(0, a * (t1 - tin)), t2 = g > 1e-4 ? t1 - Qd / (g * CP) : t1;
      const t2b = cool(t2, Kbr[i], c.Lb, g); lossR += g > 0.03 ? Kbr[i] * c.Lb * ((t2 + t2b) / 2 - te) : 0;
      return { g, r: g / gd0, P: (Sc[i] + (bal ? So[i] : 0)) * g * g / 1000, t1, t2, t2b, tin, Q: Qd / 1e6, Qn: Hb * (20 - to) / 1e6 };
    });
    // буцах шугам: төгсгөлөөс эх үүсвэр рүү холих + хөргөлт
    let Tr = te, Gr = 0;
    for (let k = NC - 1; k >= 0; k--) { const gm = Gr + cons[k].g; const Tm = gm > 1e-6 ? (Gr * Tr + cons[k].g * cons[k].t2b) / gm : te; const T2 = cool(Tm, Kseg[k], L[k], gm); if (gm > 0.03) lossR += Kseg[k] * L[k] * ((Tm + T2) / 2 - te); Tr = T2; Gr = gm; }
    const t2s = Tr, Qc = cons.reduce((a, c) => a + c.Q, 0), Qleak = Gl * CP * (Ts[KB] - 10) / 1e6;
    const Qsrc = Gs[0] * CP * (gr.t1 - t2s) / 1e6 + Gl * CP * (gr.t1 - 10) / 1e6, Lm = (lossS + lossR) / 1e6;
    const Hp = dpS * (Gsup[0] / WP.rho(tm)) / 0.75 / 1000; // сүлжээний насосны чадал, кВт (η 0.75)
    S = { gr, te, L, G, Gs, Gsup, P, Ts, cons, t2s, Qc, Qsrc, Lm, lossS, lossR, Gl, Qleak, Hp, Kseg, burst, flood, clog };
    return S;
  }
  // диафрагм: тооцооны горимд (−39 °C, 150/70) илүүдэл даралтыг унтраана, d = 10·⁴√(G²/ΔH) мм (G т/ц, ΔH м)
  function sizeOrifices() {
    const gd = Gd(), L = segL(), dpS = +X.p.dp * 1000; let Pk = dpS; const P = [];
    for (let k = 0; k < NC; k++) { const g = gd.slice(k).reduce((a, b) => a + b, 0); Pk -= (hydro(g, D.seg[k].d, 110).R + hydro(g, D.seg[k].d, 60).R) * L[k] * 1.3; P.push(Pk); }
    const lack = [];
    C.forEach((c, i) => { const ex = P[i] - 2 * hydro(gd[i], D.br[i].d, 110).R * c.Lb * 1.3 - 100e3;
      if (ex > 2000) { So[i] = ex / (gd[i] * gd[i]); const Gt = gd[i] * 3.6, dH = ex / (WP.rho(110) * GR); dOr[i] = 10 * Math.pow(Gt * Gt / dH, 0.25); } else { So[i] = 0; dOr[i] = 0; if (ex < -2000) lack.push(c.n.split(" ")[0]); } });
    return lack;
  }

  /* ---------------- 3D: хорооллын загвар ---------------- */
  const gnd = X.box(16.4, 0.06, 7.0, "#eef2f6", { r: 0.95 }); X.add(gnd, 0, -0.06, 0);
  const road = X.box(14.2, 0.012, 0.9, "#cbd5e1", { r: 0.9 }); X.add(road, 0.3, 0, 0.75);
  const plant = chp(X, 0.55); X.add(plant.g, -7.2, 0, -0.3); X.tag(plant.g.children[0], "ДЦС — дулааны эх үүсвэр (сүлжээний халаагуур + сүлжээний насос)");
  const supM = own(X, "#dc2626", { r: 0.45, m: 0.2 }), retM = own(X, "#2563eb", { r: 0.45, m: 0.2 }), brS = [], brR = [];
  const yP = 0.2, zs = -0.12, zr = 0.12;
  X.tag(pipeRun(X, X.g, [[X0 - 0.4, yP, zs], [XE, yP, zs]], 0.07, supM)[0], "Нийлүүлэх шугам (өнгө — температур)"); X.tag(pipeRun(X, X.g, [[X0 - 0.4, yP, zr], [XE, yP, zr]], 0.07, retM)[0], "Буцах шугам");
  for (let x = X0; x < XE; x += 1.1) { const s = X.box(0.12, yP - 0.02, 0.5, "#9ca3af"); X.add(s, x, 0, 0); }
  const trench = own(X, "#a8a29e", { r: 0.95, op: 0.55 }), tr = X.box(13.4, 0.36, 0.62, trench); X.add(tr, (X0 + XE) / 2 - 0.2, 0.02, 0); X.tag(tr, "Шуудуу / суваг (ППУ — суваггүй; эрдэс хөвөн — төмөр бетон суваг)");
  const houses = C.map((c, i) => {
    const h = Math.min(2.4, 0.13 * c.fl + 0.3), hs = house(X, c.w, h, c.d, { floors: c.fl, wall: i === 0 ? "#f3d9b1" : i === 3 ? "#e2e8f0" : "#e7dcc6", roof: "#64748b" });
    X.add(hs.g, c.x, 0, c.z + Math.sign(c.z) * 0.35); X.tag(hs.body, `${c.n}: тооцооны ачаалал ${c.Q} МВт, салаа ${c.Lb} м`);
    const zb = c.z + Math.sign(c.z) * (0.35 - c.d / 2);
    brS.push(own(X, "#dc2626", { r: 0.45 })); brR.push(own(X, "#2563eb", { r: 0.45 }));
    pipeRun(X, X.g, [[c.x - 0.09, yP, c.z > 0 ? zr : zs], [c.x - 0.09, yP, zb]], 0.045, brS[i]);
    pipeRun(X, X.g, [[c.x + 0.09, yP, c.z > 0 ? zr : zs], [c.x + 0.09, yP, zb]], 0.045, brR[i]);
    const orf = new T.Mesh(new T.TorusGeometry(0.075, 0.025, 8, 18), X.mat("#facc15", { r: 0.4, m: 0.5 })); orf.rotation.x = 0; orf.position.set(c.x - 0.09, yP, (c.z > 0 ? 1 : -1) * 0.75); X.g.add(orf); X.tag(orf, `Тэнцвэржүүлэх диафрагм — ${c.n}`);
    const lb = X.label("", [c.x, h + 0.55, c.z + Math.sign(c.z) * 0.35]);
    return { hs, orf, lb, h };
  });
  const burstX = (C[KB - 1].x + C[KB].x) / 2;
  const sv = [burstX - 0.55, burstX + 0.55].map((x) => { const v = valve(X, 0.11, "#dc2626"); v.g.position.set(x, yP + 0.1, zs); X.g.add(v.g); X.tag(v.g.children[0], "Секцийн хаалт (гэмтэлтэй хэсгийг тусгаарлах)"); return v; });
  const sp = spray(X, 80, "#dbeafe"); X.g.add(sp.mesh);
  const steam = spray(X, 40, "#f8fafc"); X.g.add(steam.mesh);
  const pS = pulses(X, [[X0 - 0.4, yP + 0.09, zs], [XE, yP + 0.09, zs]], 34, 0.045, "#fecaca"); X.g.add(pS.mesh);
  const pR = pulses(X, [[XE, yP + 0.09, zr], [X0 - 0.4, yP + 0.09, zr]], 34, 0.045, "#bfdbfe"); X.g.add(pR.mesh);
  const bd = board(X, 3.4, 1.9, { y: 2.4, px: 1024, bg: "#0b1220" }); X.add(bd.g, -3.2, 0, -3.25); X.tag(bd.scr.mesh, "Диспетчерийн мнемосхем: хэрэглэгч бүрийн ΔP ба зарцуулалт");
  const lbS = X.label("", [X0 - 0.6, 2.4, 0.4]);

  function drawBoard(s) {
    bd.scr.set((c, W, H) => {
      txt(c, `ДЦС  τ₁ ${nf(s.gr.t1, 0)} / τ₂ ${nf(s.t2s, 0)} °C   G ${nf(s.Gsup[0] * 3.6, 0)} т/ц   ΔP ${X.p.dp} кПа`, 24, 40, { f: F(40, 800), c: "#e2e8f0" }); if (s.Gl > 0) txt(c, `ХАГАРАЛ: нэмэлт тэжээл ${nf(s.Gl * 3.6, 0)} т/ц`, W - 24, 92, { f: F(34, 800), c: "#fca5a5", a: "right" });
      const bw = (W - 80) / NC;
      s.cons.forEach((k, i) => { const x = 50 + i * bw, h1 = clamp(k.r, 0, 1.6) / 1.6 * 300, h2 = clamp(k.P / Math.max(1, +X.p.dp), 0, 1) * 300, yb = 430;
        c.fillStyle = "#1e293b"; c.fillRect(x, yb - 300, bw * 0.8, 300);
        c.fillStyle = k.r < 0.9 ? "#3b82f6" : k.r > 1.12 ? "#f97316" : "#22c55e"; c.fillRect(x + 6, yb - h1, bw * 0.36, h1);
        c.fillStyle = "#a78bfa"; c.fillRect(x + bw * 0.42, yb - h2, bw * 0.32, h2);
        c.strokeStyle = "#e2e8f0"; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(x, yb - 300 / 1.6); c.lineTo(x + bw * 0.8, yb - 300 / 1.6); c.stroke(); c.setLineDash([]);
        txt(c, C[i].n.split(" ")[0], x + bw * 0.4, yb + 24, { f: F(26, 800), c: "#e2e8f0", a: "center" });
        txt(c, `${nf(k.r * 100, 0)}%`, x + bw * 0.4, yb + 56, { f: F(24, 700), c: "#94a3b8", a: "center" });
        txt(c, `${nf(k.tin, 1)}°`, x + bw * 0.4, yb + 86, { f: F(24, 800), c: k.tin < 18 ? "#93c5fd" : k.tin > 23 ? "#fdba74" : "#86efac", a: "center" }); });
      txt(c, "■ G/G_т  ■ ΔP хэрэглэгч / ΔP эх  - - 100 %", 24, H - 22, { f: F(22, 700), c: "#94a3b8" });
    });
  }
  function setChart() {
    const s = S || solve(), gv = X.p.gv, xs = [0]; segL().forEach((l, k) => xs.push(xs[k] + l / 1000));
    if (gv === "flow") { X.chartCfg({ x: "Хэрэглэгч", y: "G / G_тооц, %", type: "bar", series: [], lines: [{ y: 100, n: "100 %", c: "#16a34a" }, { y: 90, n: "−10 %", c: "#dc2626" }], xr: null, yr: [0, 160] });
      X.bars(s.cons.map((k, i) => [C[i].n.split(" ")[0], +(k.r * 100).toFixed(1), k.r < 0.9 ? "#2563eb" : k.r > 1.1 ? "#f97316" : "#16a34a"])); }
    else if (gv === "tin") { X.chartCfg({ x: "Хэрэглэгч", y: "Дотор t, °C", type: "bar", series: [], lines: [{ y: 18, n: "18 °C", c: "#2563eb" }, { y: 22, n: "22 °C", c: "#f97316" }], xr: null, yr: [0, 30] });
      X.bars(s.cons.map((k, i) => [C[i].n.split(" ")[0], +k.tin.toFixed(1), k.tin < 18 ? "#2563eb" : k.tin > 23 ? "#f97316" : "#16a34a"])); }
    else if (gv === "dp") { X.chartCfg({ x: "Эх үүсвэрээс зай, км", y: "ΔP (нийлүүлэх − буцах), кПа", type: "line", series: sers([["ΔP гол шугам", "#7c3aed"], ["ΔP хэрэглэгчид хүрэх", "#16a34a"]]), lines: [{ y: 100, n: "Шаардлагатай 100 кПа", c: "#dc2626" }], xr: [0, +X.p.Lm], yr: [Math.min(0, ...s.P.map((p) => p / 1000)), +X.p.dp * 1.05] });
      X.bars(null); X.plotSet(0, [[0, +X.p.dp], ...s.P.map((p, k) => [xs[k + 1], p / 1000])]); X.plotSet(1, s.cons.map((k, i) => [xs[i + 1], k.P])); }
    else { X.chartCfg({ x: "Эх үүсвэрээс зай, км", y: "Температур, °C", type: "line", series: sers([["τ₁ гол шугам", "#dc2626"], ["τ₁ хэрэглэгч (салааны төгсгөл)", "#f97316"], ["τ₂ хэрэглэгч", "#2563eb"]]), lines: [], xr: [0, +X.p.Lm], yr: null });
      X.bars(null); X.plotSet(0, [[0, s.gr.t1], ...s.Ts.map((t, k) => [xs[k + 1], t])]); X.plotSet(1, s.cons.map((k, i) => [xs[i + 1], k.t1])); X.plotSet(2, s.cons.map((k, i) => [xs[i + 1], k.t2])); }
  }
  function meas() {
    const s = solve(), xs = [0]; segL().forEach((l, k) => xs.push(xs[k] + l / 1000));
    s.cons.forEach((k, i) => { const n = 1 + 0.01 * R.g(); X.row([C[i].n, nf(xs[i + 1], 2), `DN${D.br[i].dn}`, nf(k.g * 3.6 * n, 1), nf(k.r * 100, 0), nf(k.P, 0), nf(k.t1 + 0.2 * R.g(), 1), nf(k.t2 + 0.2 * R.g(), 1), nf(k.tin, 1), nf(k.Q, 2)]); });
  }
  const I = {
    title: "Дулааны шугам сүлжээ: урсгал хуваарилалт, температурын уналт, хоолойн дулааны алдагдал, тэнцвэржүүлэлт, гэмтэл",
    goal: "ДЦС-аас 6 хэрэглэгч бүхий хорооллын модны сүлжээнд <b>урсгалын хуваарилалт</b>, хэрэглэгч бүрт ирэх <b>даралтын зөрүү ΔP</b> ба <b>температур</b>-ыг тооцоолж хэмжих; тусгаарлалтын төрөл, суурилуулалтаас хамаарах <b>дулааны алдагдал</b>-ыг харьцуулах; хол хэрэглэгч дутуу халах <b>гидравлик тэнцвэргүй байдал</b>-ыг илрүүлж <b>диафрагм</b>-аар тэнцвэржүүлэх; хоолой хагарах гэмтэлд нэмэлт тэжээл, хэрэглэгчдэд үзүүлэх нөлөөг ажиглаж хэсгийг тусгаарлах.",
    kit: ["ДЦС-ын сүлжээний насос (ΔP тохируулга), температурын график 150/70 · 130/70", "Гол шугам (6 хэсэг) ба салаа, ППУ / эрдэс хөвөн (суваг, агаар)", "Хэрэглэгч бүрийн ИТП: зарцуулалт, даралт, температур мэдрэгч", "Тэнцвэржүүлэх диафрагм (хаалт), секцийн хаалт", "Диспетчерийн мнемосхем"],
    theory: "<p><b>Гидравлик:</b> ΔP = R·L·(1 + α), R = λ/d·ρv²/2 (Дарси–Вейсбах); Альтшуль λ = 0.11·(k<sub>э</sub>/d + 68/Re)<sup>0.25</sup>, k<sub>э</sub> = 0.5 мм; орон нутгийн эсэргүүцэл α ≈ 0.3. Модны сүлжээнд хэрэглэгч i-ийн зарцуулалт G<sub>i</sub> = √(ΔP<sub>i</sub>/S<sub>i</sub>), S = ΔP/G² — эсэргүүцлийн шинж. Эх үүсвэрт ойр хэрэглэгч илүүдэл ΔP-тай → <b>хэт урсгал</b>, хол хэрэглэгч <b>дутуу</b> (тэнцвэргүй байдал).</p>" +
      "<p><b>Тэнцвэржүүлэлт:</b> илүүдэл даралтыг диафрагмаар унтраана: d = 10·⁴√(G²/ΔH) мм (G т/ц, ΔH м ус. багана). Диаметр сонголт — тооцооны R (гол шугам 30–80 Па/м).</p>" +
      "<p><b>Дулааны алдагдал:</b> q = (t − t<sub>х</sub>)/(R<sub>тус</sub> + R<sub>гадна</sub>), R<sub>тус</sub> = ln(D/d)/(2πλ); хөрсөнд R = ln(4h/D)/(2πλ<sub>хөрс</sub>); агаарт R = 1/(πDα), α = 11.6 + 7√w. Шугамын дагуу τ(L) = t<sub>х</sub> + (τ<sub>0</sub> − t<sub>х</sub>)·exp(−K·L/(G·c<sub>p</sub>)) — бага урсгалтай хол хэрэглэгчид хүрэх температур илүү буурна. ППУ λ ≈ 0.033, эрдэс хөвөн 0.045–0.05, чийгтэй хөвөн 0.1–0.2 Вт/(м·К).</p>" +
      "<p><b>Хэрэглэгч:</b> Q = ε·G·c<sub>p</sub>·(τ<sub>1</sub> − t<sub>д</sub>) = H<sub>б</sub>·(t<sub>д</sub> − t<sub>г</sub>), ε = 1 − exp(−UA/(G·c<sub>p</sub>)); t<sub>г.т</sub> = −39 °C. <b>Хагарал:</b> G<sub>алд</sub> = μ·A·√(2ρΔp) → нэмэлт тэжээл, доод талын хэрэглэгчдэд ΔP буурна.</p>",
    safety: "Халуун ус 100 °C-аас дээш — хагарсан хоолойн ойролцоо уур, угаалт (шороо суух) аюултай; камерт орохдоо хийн шинжилгээ, хоёр хүн; секцийн хаалтыг удаан хааж гидравлик цохилтоос сэргийлэх; хаасан хэсгийг хоослохоос өмнө даралтгүй болсныг шалгах.",
    steps: ["Тооцооны R-ээр гол шугам ба салааны диаметрийг сонгоно", "Гадна −39 °C, 150/70 горимд хэрэглэгч бүрийн G, ΔP, τ₁, t_д-ийг хэмжинэ", "Ойр ба хол хэрэглэгчийн тэнцвэргүй байдлыг (G/G_т) үнэлнэ", "Диафрагмаар тэнцвэржүүлж дахин хэмжинэ", "Тусгаарлалтын төрлүүдийн дулааны алдагдлыг харьцуулна", "130/70 горим ба гадна температурын нөлөөг шалгана", "Хоолой хагарах гэмтэл оруулж хэсгийг тусгаарлана"],
    params: [
      { k: "to", n: "Гадна температур t_г", u: "°C", min: -39, max: 8, step: 1, v: -39 },
      { k: "sch", n: "Температурын график", opts: [["150", "150/70 °C"], ["130", "130/70 °C"]], v: "150" },
      { k: "dp", n: "Эх үүсвэрийн ΔP (насос)", u: "кПа", min: 150, max: 1200, step: 10, v: 600 },
      { k: "Lm", n: "Гол шугамын урт", u: "км", min: 1, max: 8, step: 0.5, v: 3.5 },
      { k: "Rd", n: "Диаметр сонгох R", u: "Па/м", min: 30, max: 200, step: 5, v: 80 },
      { k: "ins", n: "Тусгаарлалт / суурилуулалт", opts: Object.entries(INS).map(([k, v]) => [k, v.n]), v: "ppu" },
      { k: "flt", n: "Гэмтэл", opts: [["none", "Байхгүй"], ["burst", "Гол шугам хагарсан (Б3–Б4)"], ["clog", "Б5-ын шавар баригч бөглөрсөн"], ["flood", "2-р хэсгийн суваг усанд автсан"]], v: "none" },
      { k: "gv", n: "График", opts: [["flow", "G/G_т хэрэглэгчээр"], ["dp", "ΔP шугамын дагуу"], ["temp", "Температур шугамын дагуу"], ["tin", "Дотор температур"]], v: "flow" },
    ],
    actions: [{ k: "meas", n: "Хэмжих (бүх ИТП)", icon: "search", pri: true }, { k: "bal", n: "Диафрагм тооцож суулгах", icon: "zap" }, { k: "loss", n: "Дулааны алдагдлын тайлан", icon: "list" }, { k: "iso", n: "Гэмтэлтэй хэсгийг тусгаарлах", icon: "lock" }, { k: "check", n: "Шалгах", icon: "check" }],
    chart: { x: "Хэрэглэгч", y: "G / G_тооц, %", type: "bar", series: [] },
    cols: ["Хэрэглэгч", "L, км", "Салаа", "G, т/ц", "G/G_т, %", "ΔP, кПа", "τ₁, °C", "τ₂, °C", "t_д, °C", "Q, МВт"],
    view: { pos: [-0.6, 9.4, 12.4], target: [-0.4, 0.3, -0.3] },
    reset() { bal = false; iso = false; So.fill(0); dOr.fill(0); design(); X.act("bal", { on: false }); X.act("iso", { on: false }); X.result(null); solve(); setChart(); dirty = true; },
    onParam(k) { if (k === "Rd") { design(); if (bal) sizeOrifices(); X.step(0); } if (k === "dp" && bal) sizeOrifices(); if (k === "flt" && X.p.flt !== "burst") { iso = false; X.act("iso", { on: false }); }
      if (k === "ins") X.step(4); if (k === "sch" || (k === "to" && +X.p.to > -30)) X.step(5); if (k === "flt" && X.p.flt !== "none") X.step(6); solve(); setChart(); dirty = true; },
    onAction(k) {
      if (k === "meas") { meas(); X.step(1); const s = S, lo = s.cons.reduce((a, c, i) => (c.r < s.cons[a].r ? i : a), 0), hi = s.cons.reduce((a, c, i) => (c.r > s.cons[a].r ? i : a), 0);
        X.note(`Хамгийн их: ${C[hi].n} ${nf(s.cons[hi].r * 100, 0)} %, хамгийн бага: ${C[lo].n} ${nf(s.cons[lo].r * 100, 0)} % (t_д ${nf(s.cons[lo].tin, 1)} °C).`); if (s.cons[hi].r / Math.max(0.01, s.cons[lo].r) > 1.15) X.step(2); }
      else if (k === "bal") { bal = !bal; X.act("bal", { on: bal }); if (bal) { const lack = sizeOrifices(); X.step(3);
          X.note(`Диафрагм: ${C.map((c, i) => dOr[i] ? `${c.n.split(" ")[0]} Ø${nf(dOr[i], 1)} мм` : `${c.n.split(" ")[0]} —`).join(", ")}${lack.length ? `. ΔP хүрэлцэхгүй: ${lack.join(", ")} — насосны ΔP-ыг нэмэх эсвэл диаметрийг томруулах!` : ""}`, lack.length > 0);
          C.forEach((c, i) => dOr[i] && X.row([`Диафрагм ${c.n.split(" ")[0]}`, "—", `DN${D.br[i].dn}`, nf(Gd()[i] * 3.6, 1), "—", nf(So[i] * Gd()[i] ** 2 / 1000, 0) + " (унтраах)", "—", "—", "—", `d = ${nf(dOr[i], 1)} мм`])); }
        else X.note("Диафрагмуудыг авлаа — тэнцвэргүй байдал эргэн гарна."); }
      else if (k === "loss") { const s = solve(), ins = INS[X.p.ins];
        D.seg.forEach((p, i) => X.row([`Хэсэг ${i + 1}`, nf(s.L[i] / 1000, 2), `DN${p.dn}`, nf(s.Gsup[i] * 3.6, 0), "—", `R ${nf(hydro(s.Gsup[i], p.d, 110).R, 0)} Па/м`, nf(s.Ts[i], 1), "—", `q ${nf(s.Kseg[i] * ((i ? s.Ts[i - 1] : s.gr.t1) - s.te), 0)} Вт/м`, nf(s.Kseg[i] * s.L[i] * ((i ? s.Ts[i - 1] : s.gr.t1) - s.te) / 1e6, 3)]));
        X.result(`<b>Дулааны алдагдал (${ins.n}):</b> нийлүүлэх ${nf(s.lossS / 1e6, 2)} МВт, буцах ${nf(s.lossR / 1e6, 2)} МВт, нийт <b>${nf(s.Lm, 2)} МВт = ${nf(s.Lm / Math.max(s.Qsrc, 1e-6) * 100, 1)} %</b> эх үүсвэрийн ${nf(s.Qsrc, 2)} МВт-аас; t_хөрс/агаар ${nf(s.te, 1)} °C. Жилийн ойролцоо алдагдал ≈ ${nf(s.Lm * 0.75 * 5800 / GCAL, 0)} Гкал (дундаж ачаалал ~75 %, 5800 ц). ${s.flood ? "2-р хэсгийн чийгтэй тусгаарлалтын q 3–4 дахин өссөн!" : ""}`); X.step(4); }
      else if (k === "iso") { if (X.p.flt !== "burst") { X.note("Хагарлын гэмтэл идэвхгүй байна (Гэмтэл → «Гол шугам хагарсан»).", true); return; } iso = !iso; X.act("iso", { on: iso });
        X.note(iso ? "Секцийн хаалтуудыг хаалаа: Б4–Б6 тасарсан, нэмэлт тэжээл хэвийн болно. Засварын дараа «Тусгаарлах»-ыг дахин дарж нээнэ." : "Хаалтуудыг нээв."); X.step(6); }
      else if (k === "check") { const s = solve(), bad = s.cons.filter((c) => c.r < 0.9 || c.r > 1.1 || c.tin < 18 || c.tin > 24);
        X.result(`<b>Шалгалт:</b> ${bad.length ? `${bad.length} хэрэглэгч хэм хэмжээнээс гадуур (G/G_т 90–110 %, t_д 18–24 °C): ${s.cons.map((c, i) => (c.r < 0.9 || c.r > 1.1 || c.tin < 18 || c.tin > 24) ? `${C[i].n.split(" ")[0]} ${nf(c.r * 100, 0)} % / ${nf(c.tin, 1)} °C` : null).filter(Boolean).join(", ")}.` : "бүх хэрэглэгч хэвийн хангамжтай ✔."} Алдагдал ${nf(s.Lm / Math.max(s.Qsrc, 1e-6) * 100, 1)} % (зорилт ≤ 8–10 %), насосны чадал ${nf(s.Hp, 0)} кВт.${s.Gl > 0 ? ` <b>Нэмэлт тэжээл ${nf(s.Gl * 3.6, 0)} т/ц — гэмтэл!</b>` : ""}`); }
      solve(); setChart(); dirty = true;
    },
    tick(dt) {
      const s = S || solve(); plant.tick(dt);
      pS.set(true, 0.6 + s.Gsup[0] / 25); pR.set(true, 0.6 + s.Gs[0] / 25); pS.tick(dt); pR.tick(dt);
      const brst = s.burst && !iso; sp.set(brst, [burstX, yP + 0.1, zs], 1); steam.set(brst && s.Ts[KB - 1] > 100, [burstX, yP + 0.3, zs], 0.5); sp.tick(dt); steam.tick(dt);
      sv.forEach((v) => { const tgt = iso ? Math.PI * 2 : 0; v.wheel.rotation.z += (tgt - v.wheel.rotation.z) * Math.min(1, dt * 3); });
      if (gT(dt) || dirty) { dirty = false; nz = nz.map(() => 1 + 0.008 * R.g());
        supM.color.copy(X.col(tcol(s.gr.t1))); retM.color.copy(X.col(tcol(s.t2s))); tr.visible = INS[X.p.ins].lay !== "air";
        s.cons.forEach((k, i) => { const H = houses[i]; brS[i].color.copy(X.col(tcol(k.t1))); brR[i].color.copy(X.col(tcol(k.t2)));
          H.hs.tint(k.g < 1e-3 ? "#9fb6d9" : k.tin < 17 ? "#b8cff0" : k.tin > 24 ? "#ffd7b0" : "#ffffff", k.g < 1e-3 ? 0 : clamp((k.tin - 12) / 30, 0, 0.35)); H.orf.visible = bal && dOr[i] > 0;
          setL(H.lb, `${C[i].n.split(" ")[0]} · ${nf(k.tin, 1)} °C · ${nf(k.r * 100, 0)} %`); });
        setL(lbS, `ДЦС τ₁ ${nf(s.gr.t1, 0)}/${nf(s.t2s, 0)} °C · ${nf(s.Qsrc, 1)} МВт`); drawBoard(s); if (X.p.gv !== "flow") setChart(); }
    },
    read() {
      const s = S || solve(), lo = s.cons.reduce((a, c) => Math.min(a, c.tin), 99), hi = s.cons.reduce((a, c) => Math.max(a, c.tin), -99);
      return [["τ₁ / τ₂ эх үүсвэрт", `${nf(s.gr.t1, 1)} / ${nf(s.t2s, 1)} °C${s.gr.brk ? " (хугаралт)" : ""}`], ["Сүлжээний зарцуулалт", nf(s.Gsup[0] * 3.6 * nz[0], 0), "т/ц"], ["Эх үүсвэрийн ΔP", X.p.dp, "кПа"],
        ["Гол шугамын DN", D.seg.map((p) => p.dn).join("→")], ["Q эх үүсвэр / хэрэглэгч", `${nf(s.Qsrc, 2)} / ${nf(s.Qc, 2)} МВт`], ["Хоолойн алдагдал", `${nf(s.Lm, 2)} МВт (${nf(s.Lm / Math.max(s.Qsrc, 1e-6) * 100, 1)} %)`],
        ["Хол хэрэглэгч Б6: G/G_т", nf(s.cons[5].r * 100, 0), "%"], ["Ойр хэрэглэгч Б1: G/G_т", nf(s.cons[0].r * 100, 0), "%"], ["Дотор t (min…max)", `${nf(lo, 1)} … ${nf(hi, 1)} °C`],
        ["τ₁ Б6-д ирэх", nf(s.cons[5].t1, 1), "°C"], ["Нэмэлт тэжээл", nf(s.Gl * 3.6, 0), "т/ц"], ["Сүлжээний насос", nf(s.Hp, 0), "кВт"], ["Диафрагм", bal ? "суурилсан" : "байхгүй"]];
    },
    snap: () => ({ bal, iso }),
    load(s) { if (!s) return; bal = !!s.bal; iso = !!s.iso; design(); if (bal) sizeOrifices(); X.act("bal", { on: bal }); X.act("iso", { on: iso }); solve(); setChart(); dirty = true; },
  };
  shadow(plant.g); houses.forEach((h) => shadow(h.hs.g));
  return I;
};

/* ============ cond — дулаан дамжуулалт: эсэргүүцлийн хэлхээ, профиль, критик радиус, эдийн засгийн зузаан, хөлдөлт (FDM) ============ */
ME.cond = (X) => {
  const R = rng(2202), gT = gate(5), NR = 6;
  const MAT = {
    ppu: { n: "ППУ (полиуретан хөөс)", lam: 0.033, rho: 60, c: 1500, cost: 900e3, col: "#facc15" },
    mw: { n: "Эрдэс хөвөн", lam: 0.045, rho: 100, c: 840, cost: 450e3, col: "#d6b36a" },
    gw: { n: "Шилэн хөвөн", lam: 0.040, rho: 30, c: 840, cost: 380e3, col: "#fde68a" },
    prl: { n: "Перлит-цемент", lam: 0.085, rho: 350, c: 900, cost: 300e3, col: "#d4d4d8" },
    asb: { n: "Совелит шавардлага", lam: 0.14, rho: 450, c: 900, cost: 200e3, col: "#e7e5e4" },
  };
  const PIPE = { 10: [10, 1], 57: [57, 3.5], 159: [159, 4.5], 325: [325, 8], 530: [530, 8] };
  let tr = null, play = -1, sweep = null, dirty = true, geoDirty = true;
  const lamE = () => MAT[X.p.mat].lam + 0.0055 * +X.p.wet;   // чийгийн нөлөө: +0.0055 Вт/(м·К) эзлэхүүний 1 %-д
  const aOut = () => X.p.env === "room" ? 10 : 11.6 + 7 * Math.sqrt(+X.p.w);
  // эсэргүүцлийн хэлхээ: хоолой — Вт/м, хавтгай — Вт/м²
  function calc(delMM = +X.p.del, lamOver, teOver) {
    const pipe = X.p.geom === "pipe", del = delMM / 1000, li = lamOver ?? lamE(), tw = +X.p.tw, te = teOver ?? +X.p.te, ppu = X.p.mat === "ppu";
    const jt = ppu ? 0.005 : 0.0007, jl = ppu ? 0.43 : 50, jn = ppu ? "ПЭ бүрээс" : "Цайрдсан бүрээс";
    if (pipe) {
      const [Do, s] = PIPE[X.p.dn], r2 = Do / 2000, r1 = r2 - s / 1000, r3 = r2 + del, r4 = r3 + (del > 0 ? jt : 0);
      const Rs = [["Ус → хана (α_д = 3000)", 1 / (TAU * r1 * 3000)], ["Ган хана", Math.log(r2 / r1) / (TAU * 50)], ["Тусгаарлалт", del > 0 ? Math.log(r3 / r2) / (TAU * li) : 0], [jn, del > 0 ? Math.log(r4 / r3) / (TAU * jl) : 0],
        X.p.env === "soil" ? ["Хөрс (h = 1.5 м, λ 1.6)", Math.log(2 * 1.5 / r4) / (TAU * 1.6)] : ["Гадна гадаргуу (α_г)", 1 / (TAU * r4 * aOut())]];
      const Rt = Rs.reduce((a, r) => a + r[1], 0), q = (tw - te) / Rt; let T = tw; const Ti = [tw];
      Rs.forEach((r) => { T -= q * r[1]; Ti.push(T); });
      const rad = [r1, r1, r2, r3, r4, r4 + 0.02];
      return { pipe, q, Rs, Rt, Ti, r1, r2, r3, r4, li, del, te, tw, ts: Ti[4], rad, unit: "Вт/м" };
    }
    const Ls = [["Ус → хана (α_д = 1000)", 1 / 1000], ["Ган хуудас 12 мм", 0.012 / 50], ["Тусгаарлалт", del / li], [jn, jt / jl], ["Гадна гадаргуу (α_г)", X.p.env === "soil" ? 0.9 : 1 / aOut()]];
    const Rt = Ls.reduce((a, r) => a + r[1], 0), q = (tw - te) / Rt; let T = tw; const Ti = [tw]; Ls.forEach((r) => { T -= q * r[1]; Ti.push(T); });
    return { pipe, q, Rs: Ls, Rt, Ti, li, del, te, tw, ts: Ti[4], x: [0, 0, 12, 12 + delMM, 12 + delMM + jt * 1000], unit: "Вт/м²" };
  }
  // критик радиус: q(r_гадна) — тусгаарлалт нимгэн хоолойд алдагдлыг ихэсгэж болно (r_кр = λ/α)
  function critSweep() { const pts = [], r2 = PIPE[X.p.dn][0] / 2000, top = Math.max(0.06, r2 * 1.8); for (let i = 0; i <= 60; i++) { const dm = (top - r2) * 1000 * i / 60; pts.push([(r2 * 1000 + dm), calc(dm).q]); } return pts; }
  // эдийн засгийн зузаан: C = (V_тус·c_тус + A_бүр·25 000)·CRF + q·8760 ц·үнэ (жилийн дундаж t_г)
  function econ() {
    const crf = 0.1 * 1.1 ** 20 / (1.1 ** 20 - 1), price = 45000, teA = X.p.env === "air" ? -0.4 : X.p.env === "soil" ? 3 : 18, out = [];
    for (let d = 0; d <= 250; d += 5) { const r = calc(d, undefined, teA), cst = MAT[X.p.mat].cost;
      const cap = r.pipe ? (Math.PI * (r.r3 ** 2 - r.r2 ** 2) * cst + TAU * r.r4 * 25000) : (d / 1000 * cst + 25000);
      const heat = r.q * 8760 * 3600 / 4.1868e9 * price; out.push({ d, cap: cap * crf, heat, tot: cap * crf + heat, q: r.q }); }
    const best = out.reduce((a, b) => (b.tot < a.tot ? b : a)); return { out, best, crf, teA };
  }
  // урсгал зогсоход хөлдөх: 1D радиаль FDM (ус+ган — нэг зангилаа, тусгаарлалт — 12 зангилаа), хайлалтын далд дулаан 334 кЖ/кг
  function freeze() {
    const r = calc(), m = MAT[X.p.mat], N = r.del > 0 ? 12 : 0, dr = r.del / Math.max(N, 1), lam = r.li, te = r.te;
    const mw = WP.rho(4) * Math.PI * r.r1 ** 2, Cw = mw * 4190 + 7850 * 490 * Math.PI * (r.r2 ** 2 - r.r1 ** 2);
    const rc = [], Cn = [], T = [r.tw], Gc = [];
    const Rso = r.Rs[3][1] + r.Rs[4][1], Rst = r.Rs[1][1];
    for (let j = 1; j <= N; j++) { const a = r.r2 + (j - 1) * dr, b = a + dr; rc.push((a + b) / 2); Cn.push((m.rho * m.c + 0.01 * +X.p.wet * 4.19e6) * Math.PI * (b * b - a * a)); T.push(r.tw - (r.tw - r.ts) * Math.log(((a + b) / 2) / r.r2) / Math.log(r.r3 / r.r2) * 0.98); }
    if (N) { Gc.push(1 / (Rst + Math.log(rc[0] / r.r2) / (TAU * lam))); for (let j = 0; j < N - 1; j++) Gc.push(TAU * lam / Math.log(rc[j + 1] / rc[j])); Gc.push(1 / (Math.log(r.r3 / rc[N - 1]) / (TAU * lam) + Rso)); }
    else Gc.push(1 / (Rst + Rso));
    // далд (implicit) Эйлерийн схем — тогтвортой, Δt = 60 с; гурван диагональт системийг Томасын аргаар
    const Cs = [Cw, ...Cn], dt = 60, n = N + 1, a = new Float64Array(n), b = new Float64Array(n), c = new Float64Array(n), d = new Float64Array(n);
    let t = 0, ice = 0, t0 = null, t50 = null, tf = null, nx = 0; const pts = [], H = 240 * 3600;
    for (let it = 0; it < 20000 && t < H; it++) {
      const latent = T[0] <= 0 && ice < 1;
      for (let j = 0; j < n; j++) { const Gl = j ? Gc[j - 1] : 0, Gr = Gc[j]; a[j] = -Gl; c[j] = j < N ? -Gr : 0; b[j] = Cs[j] / dt + Gl + Gr; d[j] = Cs[j] / dt * T[j] + (j === N ? Gr * te : 0); }
      if (latent) { b[0] = 1; c[0] = 0; d[0] = 0; }
      for (let j = 1; j < n; j++) { const m = a[j] / b[j - 1]; b[j] -= m * c[j - 1]; d[j] -= m * d[j - 1]; }
      T[N] = d[N] / b[N]; for (let j = N - 1; j >= 0; j--) T[j] = (d[j] - c[j] * T[j + 1]) / b[j];
      if (latent) { const q = Gc[0] * (0 - (N ? T[1] : te)); ice = Math.min(1, ice + q * dt / (mw * 334e3)); T[0] = 0; }
      else if (T[0] < 0 && ice < 1) { ice = Math.min(1, ice + Cw * -T[0] / (mw * 334e3)); T[0] = 0; }
      t += dt;
      if (T[0] <= 0 && t0 == null) t0 = t; if (ice >= 0.5 && t50 == null) t50 = t; if (ice >= 1 && tf == null) tf = t;
      if (t >= nx) { pts.push([t / 3600, T[0], ice * 100]); nx += 900; }
      if (tf != null && t > tf + 6 * 3600) break; if (te >= 0 && T[0] < te + 0.5) break;
    }
    return { pts, t0, t50, tf, dt, N, te };
  }

  /* ---------------- 3D: уур амьсгалын камер + хоолойн дээж + хавтгай хана + логгер ---------------- */
  X.add(X.box(15.6, 0.08, 6.4, "#cbd5e1", { r: 0.9 }), 0, -0.08, 0);
  const ch = new T.Group(); X.add(ch, -3.9, 0, -0.3);
  const glass = own(X, "#bae6fd", { op: 0.16, r: 0.1, side: true }), frm = X.mat("#94a3b8", { m: 0.6, r: 0.35 });
  [[6.4, 0.12, 4.6, 0, 0, 0], [6.4, 0.1, 4.6, 0, 3.4, 0]].forEach(([w, h, d, x, y, z]) => { const b = X.box(w, h, d, frm); b.position.set(x, y, z); ch.add(b); });
  [[-3.15, -2.25], [3.15, -2.25], [-3.15, 2.25], [3.15, 2.25]].forEach(([x, z]) => { const p = X.box(0.1, 3.4, 0.1, frm); p.position.set(x, 0, z); ch.add(p); });
  const gb = X.box(6.3, 3.3, 0.02, glass); gb.position.set(0, 0.1, -2.25); ch.add(gb); const gs = X.box(0.02, 3.3, 4.5, glass); gs.position.set(-3.15, 0.1, 0); ch.add(gs);
  const frost = X.box(6.2, 0.03, 4.4, own(X, "#e0f2fe", { r: 0.95 })); frost.position.y = 0.12; ch.add(frost); X.tag(frost, "Уур амьсгалын камер: t_г = −40 … +20 °C, салхи 0–15 м/с");
  const fan = new T.Group(); fan.position.set(-2.6, 2.6, -2.1); ch.add(fan); fan.add(X.cyl(0.5, 0.5, 0.12, "#475569", { seg: 24 })); for (let k = 0; k < 5; k++) { const bl = X.box(0.12, 0.42, 0.03, "#cbd5e1"); bl.position.y = 0.13; bl.rotation.y = k * TAU / 5; bl.geometry.translate(0, 0, 0.2); fan.add(bl); } fan.rotation.x = Math.PI / 2;
  // хоолойн дээж (тэнхлэг z): гадна бүрээс + огтлолын цагиргууд
  const pg = new T.Group(); pg.position.set(0.2, 1.7, 0); ch.add(pg);
  const jm = own(X, "#1f2937", { r: 0.5 }), body = X.cyl(1, 1, 1, jm, { seg: 40 }); body.rotation.x = Math.PI / 2; pg.add(body); X.tag(body, "Тусгаарлалттай хоолойн дээж (урт 1 м-т ногдох)");
  const steelEnd = X.cyl(1, 1, 1, X.mat("#9ca3af", { m: 0.8, r: 0.3 }), { seg: 32 }); steelEnd.rotation.x = Math.PI / 2; pg.add(steelEnd); X.tag(steelEnd, "Ган хоолой");
  const ringM = Array.from({ length: NR + 4 }, () => own(X, "#ffffff", { r: 0.7 }));
  const rings = ringM.map((m) => { const r = new T.Mesh(new T.RingGeometry(0.5, 1, 40), m); r.position.z = 1.02; r.renderOrder = 2; pg.add(r); return r; });
  const iceM = own(X, "#f8fafc", { r: 0.2 }), iceD = new T.Mesh(new T.CircleGeometry(1, 36), iceM); iceD.position.z = 1.015; pg.add(iceD);
  const supM = [X.box(0.3, 1.0, 1.0, "#475569"), X.box(0.3, 1.0, 1.0, "#475569")]; supM.forEach((s, i) => { s.position.set(0, 0.12 - 1.7, i ? -1.6 : 0.2); pg.add(s); });
  const arrows = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * TAU, c = new T.Mesh(new T.ConeGeometry(0.07, 0.25, 10), basic(X, { c: "#f97316" })); c.userData.a = a; pg.add(c); return c; });
  const tcs = [0, 1, 2, 3].map((i) => { const s = X.sphere(0.035, "#fde047", { seg: 8 }); pg.add(s); return s; });
  // хавтгай хана (савны хананы дээж): x — зузааны чиглэл
  const fg = new T.Group(); X.add(fg, 3.2, 0, 0.2);
  const hotBox = X.box(0.9, 2.6, 1.8, own(X, "#ef4444", { op: 0.55 })); hotBox.position.x = -0.9; fg.add(hotBox); X.tag(hotBox, "Халуун тал: савны ус (термостат)");
  const lyM = [0, 1, 2].map(() => own(X, "#ffffff", { r: 0.75 })), lay = lyM.map((m) => { const b = X.box(1, 2.6, 1.8, m); fg.add(b); return b; });
  X.tag(lay[0], "Ган хуудас 12 мм"); X.tag(lay[1], "Тусгаарлалтын давхарга δ"); X.tag(lay[2], "Бүрээс");
  const fArr = [0, 1, 2].map((i) => { const c = new T.Mesh(new T.ConeGeometry(0.1, 0.3, 10), basic(X, { c: "#f97316" })); c.rotation.z = -Math.PI / 2; fg.add(c); return c; });
  // өгөгдлийн логгер + самбар
  const lg = X.device({ w: 2.2, h: 1.3, d: 1.0, color: "#e5e7eb", screen: { w: 1.9, h: 0.8, px: 512, bg: "#04110c", fg: "#7dffb2" }, label: "ТЕРМОПАР ЛОГГЕР" }); X.add(lg.g, 1.0, 0, 2.2); X.tag(lg.g.children[0], "Термопарын логгер (K төрөл, 8 суваг)");
  tcs.forEach((s, i) => X.wire([-3.5 + 0.08 * i, 0.9, 0.75], [0.4 + i * 0.18, 1.0, 2.2], ["#fde047", "#f97316", "#22c55e", "#3b82f6"][i], { sag: 0.35, r: 0.015 }));
  const bd = board(X, 3.6, 2.0, { y: 1.5, px: 1024 }); X.add(bd.g, 4.6, 0, -2.6); X.tag(bd.scr.mesh, "Температурын профиль ба эсэргүүцлийн хэлхээ");
  const lbP = X.label("", [-3.6, 3.85, 0]), lbF = X.label("", [3.2, 3.05, 0.2]);
  let K = 1;
  function rebuild() {
    geoDirty = false; const r = calc(), pipe = r.pipe; pg.visible = pipe; fg.visible = !pipe; arrows.forEach((a) => (a.visible = pipe));
    if (pipe) { K = 0.9 / Math.max(r.r4, 0.11); const rr2 = [r.r1, r.r2, ...Array.from({ length: NR + 1 }, (_, i) => r.r2 + (r.r3 - r.r2) * i / NR), r.r4];
      rings.concat([iceD]).forEach((m) => { m.receiveShadow = false; m.castShadow = false; });
      rings.forEach((m, i) => { m.geometry.dispose(); const a = i === 0 ? 0.0001 : rr2[i - 1], b = i === 0 ? r.r1 : rr2[i]; const inn = i === 0 ? 0 : a * K, out = Math.max(b * K, inn + 0.002);
        m.geometry = i === 0 ? new T.CircleGeometry(out, 36) : new T.RingGeometry(inn, out, 40); m.visible = i < 2 || i >= rr2.length ? i < 2 : (b > a + 1e-6); });
      body.scale.set(r.r4 * K, 2.97, r.r4 * K); body.position.z = -1.98; steelEnd.scale.set(r.r2 * K, 3.2, r.r2 * K); steelEnd.position.z = -2.4;
      arrows.forEach((c) => { const a = c.userData.a, rr = r.r4 * K + 0.22; c.position.set(Math.cos(a) * rr, Math.sin(a) * rr, 0.9); c.rotation.z = a - Math.PI / 2; });
      tcs.forEach((s, i) => { const rr = [r.r1, r.r2, (r.r2 + r.r3) / 2, r.r4][i] * K; s.position.set(rr * 0.7, -rr * 0.7, 1.05); }); }
    else { const w = [0.12, Math.max(0.02, +X.p.del / 1000 * 8), 0.05]; let x = -0.45; lay.forEach((b, i) => { b.scale.x = w[i]; b.position.x = x + w[i] / 2; x += w[i]; }); fArr.forEach((c, i) => c.position.set(x + 0.3, 0.6 + i * 0.7, 0.4)); }
  }
  function paint(r, ice = 0, Tw) {
    if (r.pipe) { const rr2 = [r.r1, r.r2, ...Array.from({ length: NR + 1 }, (_, i) => r.r2 + (r.r3 - r.r2) * i / NR), r.r4];
      const Tat = (x) => { if (x <= r.r2) return lerp(r.Ti[1], r.Ti[2], clamp((x - r.r1) / (r.r2 - r.r1), 0, 1)); if (x <= r.r3) return lerp(r.Ti[2], r.Ti[3], Math.log(x / r.r2) / Math.log(Math.max(r.r3, r.r2 * 1.0001) / r.r2)); return r.Ti[4]; };
      ringM.forEach((m, i) => { const a = i ? rr2[i - 1] : 0, b = i ? rr2[i] : r.r1; m.color.copy(X.col(i === 0 ? tcol(Tw ?? r.tw) : tcol(Tat((a + b) / 2)))); });
      iceD.visible = ice > 0.001; iceD.scale.setScalar(r.r1 * K); iceD.position.z = 1.025; ringM[0].opacity = 1; rings[0].scale.setScalar(Math.sqrt(Math.max(0.001, 1 - ice)));
      arrows.forEach((c) => c.scale.setScalar(clamp(0.5 + Math.abs(r.q) / 150, 0.5, 2.4))); }
    else { lyM.forEach((m, i) => m.color.copy(X.col(tcol((r.Ti[i + 1] + r.Ti[i + 2]) / 2)))); fArr.forEach((c) => c.scale.setScalar(clamp(0.5 + Math.abs(r.q) / 60, 0.5, 2.6))); }
  }
  function drawBoard(r) {
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
      txt(c, r.pipe ? `Хоолой Ø${X.p.dn} мм · ${MAT[X.p.mat].n} δ ${X.p.del} мм · λ_эф ${nf(r.li, 3)}` : `Хавтгай хана · ${MAT[X.p.mat].n} δ ${X.p.del} мм · λ_эф ${nf(r.li, 3)}`, 24, 34, { f: F(30, 800) });
      const xs = r.pipe ? [r.r1, r.r1, r.r2, r.r3, r.r4, r.r4 + 0.01].map((v) => v * 1000) : [0, 0, 12, 12 + +X.p.del, 12 + +X.p.del + 1, 30 + +X.p.del];
      const pts = r.Ti.map((t, i) => [xs[i], t]); pts.push([xs[5], r.te]);
      gplot(c, 20, 60, W * 0.62, H - 70, [{ pts, c: "#dc2626", w: 5, dots: 6 }], { fs: 22, xl: r.pipe ? "Радиус r, мм" : "Зузаан x, мм", yl: "T, °C", xr: [xs[0] - 2, xs[5] + 2],
        under: (sx, sy, x0, y0, pw, ph) => { const bands = [[xs[1], xs[2], "#9ca3af"], [xs[2], xs[3], MAT[X.p.mat].col], [xs[3], xs[4], "#1f2937"]]; bands.forEach(([a, b, cc]) => { c.globalAlpha = 0.28; c.fillStyle = cc; c.fillRect(sx(a), y0, Math.max(2, sx(b) - sx(a)), ph); c.globalAlpha = 1; }); } });
      const x0 = W * 0.66; txt(c, "Эсэргүүцлийн хэлхээ", x0, 90, { f: F(26, 800) }); let y = 130;
      r.Rs.forEach(([n, v]) => { const sh = v / r.Rt; c.fillStyle = "#e2e8f0"; c.fillRect(x0, y - 12, W - x0 - 24, 24); c.fillStyle = sh > 0.5 ? "#16a34a" : "#2563eb"; c.fillRect(x0, y - 12, (W - x0 - 24) * sh, 24); txt(c, `${n}: ${nf(sh * 100, 1)} %`, x0 + 6, y + 26, { f: F(20, 700), c: "#334155" }); y += 66; });
      txt(c, `q = ${nf(r.q, 1)} ${r.unit}`, x0, y + 8, { f: F(34, 800), c: "#b91c1c" }); txt(c, `ΣR = ${nf(r.Rt, 3)} ${r.pipe ? "м·К/Вт" : "м²·К/Вт"}`, x0, y + 52, { f: F(26, 700) });
    });
  }
  function setChart() {
    const gv = X.p.gv, r = calc();
    if (gv === "crit") { const pts = critSweep(), rc = r.li / aOut() * 1000; X.chartCfg({ x: "Тусгаарлалтын гадна радиус r, мм", y: "q, Вт/м", type: "line", series: sers([["q(r)", "#dc2626"]]), lines: X.p.env !== "soil" ? [{ x: rc, n: `r_кр = λ/α = ${nf(rc, 1)} мм`, c: "#7c3aed" }, { x: PIPE[X.p.dn][0] / 2, n: "r₂ (хоолой)", c: "#64748b" }] : [], xr: null, yr: null }); X.plotSet(0, pts); }
    else if (gv === "econ") { const e = econ(); X.chartCfg({ x: "Тусгаарлалтын зузаан δ, мм", y: "Жилийн зардал, ₮/(м·жил)", type: "line", series: sers([["Хөрөнгө (CRF)", "#7c3aed"], ["Дулааны алдагдал", "#dc2626"], ["Нийт", "#0f172a"]]), lines: [{ x: e.best.d, n: `δ_эд = ${e.best.d} мм`, c: "#16a34a" }], xr: [0, 250], yr: null });
      X.plotSet(0, e.out.map((o) => [o.d, o.cap])); X.plotSet(1, e.out.map((o) => [o.d, o.heat])); X.plotSet(2, e.out.map((o) => [o.d, o.tot])); }
    else if (gv === "trans") { X.chartCfg({ x: "Урсгал зогссоноос хойш, ц", y: "T_ус, °C  /  мөс, %", type: "line", series: sers([["T ус", "#2563eb"], ["Мөсний хувь", "#94a3b8"]]), lines: [{ y: 0, n: "0 °C", c: "#0891b2" }], xr: null, yr: null });
      if (tr) { X.plotSet(0, tr.pts.map((p) => [p[0], p[1]])); X.plotSet(1, tr.pts.map((p) => [p[0], p[2]])); } }
    else if (gv === "lam") { X.chartCfg({ x: "Тусгаарлалтын чийгшил, эзлэхүүний %", y: "q, " + r.unit, type: "line", series: sers([["q(w)", "#dc2626"], ["λ_эф ×1000", "#2563eb"]]), lines: [{ x: +X.p.wet, n: "одоо", c: "#64748b" }], xr: [0, 40], yr: null });
      const a = [], b = []; for (let w = 0; w <= 40; w += 2) { const l = MAT[X.p.mat].lam + 0.0055 * w; a.push([w, calc(undefined, l).q]); b.push([w, l * 1000]); } X.plotSet(0, a); X.plotSet(1, b); }
    else { X.chartCfg({ x: r.pipe ? "r, мм" : "x, мм", y: "T, °C", type: "line", series: sers([["T профиль", "#dc2626"]]), lines: [{ y: 0, c: "#0891b2" }], xr: null, yr: null });
      const xs = r.pipe ? [r.r1, r.r1, r.r2, r.r3, r.r4].map((v) => v * 1000) : r.x; X.plotSet(0, r.Ti.slice(0, 5).map((t, i) => [xs[i], t])); }
  }
  const I = {
    title: "Дулаан дамжуулалт: олон давхар хана ба хоолойн тусгаарлалт, критик радиус, эдийн засгийн зузаан, хөлдөлтийн тогтворгүй горим",
    goal: "Олон давхар хавтгай хана ба цилиндр хоолойн тусгаарлалтын <b>дулааны эсэргүүцлийн хэлхээ</b>-г байгуулж давхарга бүрийн температурыг термопараар хэмжих; <b>критик радиус</b>-ыг шалгах; тусгаарлалтын <b>эдийн засгийн зузаан</b>-ыг олох; урсгал зогсоход хоолой дахь ус хэдэн цагт <b>хөлдөх</b>-ийг 1D тоон аргаар (FDM) тооцоолох; <b>чийгтэй тусгаарлалт</b>-ын λ ба алдагдлын өсөлтийг үнэлэх.",
    kit: ["Уур амьсгалын камер (−40 … +20 °C, сэнс)", "Тусгаарлалттай хоолойн дээж (Ø10–530 мм), савны хананы дээж", "K төрлийн термопар 4 ш, өгөгдлийн логгер", "Тусгаарлалтын материалууд: ППУ, эрдэс/шилэн хөвөн, перлит, совелит", "Чийгшүүлэх шүршүүр"],
    theory: "<p><b>Фурье:</b> q = −λ·dT/dx. Хавтгай: R = Σδ<sub>i</sub>/λ<sub>i</sub> + 1/α<sub>д</sub> + 1/α<sub>г</sub>, q = ΔT/R (Вт/м²). Цилиндр: R<sub>i</sub> = ln(r<sub>i+1</sub>/r<sub>i</sub>)/(2πλ<sub>i</sub>), гадаргуу 1/(2πrα), q<sub>l</sub> = ΔT/ΣR (Вт/м); давхарга дахь температур логарифмаар өөрчлөгдөнө. Хөрсөнд R = ln(4h/D)/(2πλ<sub>хөрс</sub>).</p>" +
      "<p><b>Критик радиус:</b> r<sub>кр</sub> = λ<sub>тус</sub>/α<sub>г</sub>; r<sub>2</sub> &lt; r<sub>кр</sub> бол нимгэн тусгаарлалт алдагдлыг <i>ихэсгэнэ</i> (жижиг хоолой, кабель; λ их материал, салхигүй).</p>" +
      "<p><b>Эдийн засгийн зузаан:</b> min[(V<sub>тус</sub>·c + A·c<sub>бүр</sub>)·CRF + q·τ·Ц<sub>дулаан</sub>], CRF = i(1+i)<sup>n</sup>/((1+i)<sup>n</sup> − 1) (i = 10 %, n = 20 жил, 45 000 ₮/Гкал — жишээ).</p>" +
      "<p><b>Тогтворгүй горим:</b> ρc·∂T/∂t = (1/r)·∂/∂r(λr·∂T/∂r) — хязгаарлагдмал ялгаварын (FDM) тодорхой схем, Δt ≤ 0.3·C/ΣG. Ус 0 °C хүрмэгц m·L (L = 334 кЖ/кг) далд дулаан алдаж хөлдөнө; мөс тэлэлт (≈ 9 %) хоолойг хагалах эрсдэлтэй.</p>" +
      "<p><b>Чийг:</b> λ<sub>эф</sub> ≈ λ<sub>хуурай</sub> + 0.0055·w (w — эзлэхүүний %); усны λ = 0.6, мөсний 2.2 Вт/(м·К) — 10 % чийг хөвөнгийн λ-г ~2 дахин өсгөнө.</p>",
    safety: "Камерын −40 °C-д хамгаалалтын бээлий; 100 °C-аас дээш дээжид хүрэхгүй; термопарын утсыг халуун гадаргуунаас тусгаарлах; эрдэс/шилэн хөвөнтэй ажиллахдаа амьсгалын хамгаалалт, бээлий.",
    steps: ["Хоолой, тусгаарлалт, зузааныг сонгож тогтворжсон горимд температуруудыг хэмжинэ", "Эсэргүүцлийн хэлхээний хувь ба профилийг шинжилнэ", "Жижиг хоолой (Ø10) + λ их материалаар критик радиусыг шалгана", "Эдийн засгийн зузааныг олно", "Урсгалыг зогсоож хөлдөх хугацааг тооцоолно", "Тусгаарлалтыг чийгшүүлж алдагдлын өсөлтийг хэмжинэ", "Хавтгай (савны) хананы профилийг харьцуулна"],
    params: [
      { k: "geom", n: "Дээж", opts: [["pipe", "Цилиндр хоолой"], ["flat", "Хавтгай хана (савны хана)"]], v: "pipe" },
      { k: "dn", n: "Хоолойн гадна диаметр", opts: [["10", "Ø10 мм (жижиг хоолой/кабель)"], ["57", "Ø57×3.5 (DN50)"], ["159", "Ø159×4.5 (DN150)"], ["325", "Ø325×8 (DN300)"], ["530", "Ø530×8 (DN500)"]], v: "159" },
      { k: "mat", n: "Тусгаарлалт", opts: Object.entries(MAT).map(([k, v]) => [k, `${v.n} (λ ${v.lam})`]), v: "mw" },
      { k: "del", n: "Зузаан δ", u: "мм", min: 0, max: 200, step: 5, v: 60 },
      { k: "wet", n: "Чийгшил w", u: "% эзл.", min: 0, max: 40, step: 1, v: 0 },
      { k: "tw", n: "Усны температур", u: "°C", min: 20, max: 150, step: 1, v: 110 },
      { k: "te", n: "Орчны температур", u: "°C", min: -40, max: 20, step: 1, v: -30 },
      { k: "env", n: "Орчин", opts: [["air", "Гадна агаар (салхитай)"], ["soil", "Хөрс (суваггүй, h 1.5 м)"], ["room", "Дотор (подвал, α = 10)"]], v: "air" },
      { k: "w", n: "Салхины хурд", u: "м/с", min: 0, max: 15, step: 0.5, v: 4 },
      { k: "gv", n: "График", opts: [["prof", "Температурын профиль"], ["crit", "Критик радиус q(r)"], ["econ", "Эдийн засгийн зузаан"], ["trans", "Хөлдөлт (FDM)"], ["lam", "Чийгийн нөлөө"]], v: "prof" },
    ],
    actions: [{ k: "meas", n: "Термопараар хэмжих", icon: "search", pri: true }, { k: "crit", n: "Критик радиус шалгах", icon: "target" }, { k: "econ", n: "Эдийн засгийн зузаан", icon: "check" }, { k: "stop", n: "Урсгал зогсоох (хөлдөлт)", icon: "pause" }, { k: "wet", n: "Чийгшүүлэх (+10 %)", icon: "droplet" }],
    chart: { x: "r, мм", y: "T, °C", type: "line", series: [{ n: "T профиль" }] },
    cols: ["Дээж", "Тусгаарлалт", "δ, мм", "λ_эф", "t₁ (ган), °C", "t₂ (тус. дотор), °C", "t₃ (гадаргуу), °C", "q", "ΣR", "Тайлбар"],
    view: { pos: [0.4, 6.4, 12.8], target: [-0.2, 1.6, -0.3] },
    reset() { tr = null; play = -1; sweep = null; X.result(null); geoDirty = true; setChart(); dirty = true; },
    onParam(k) { if (["geom", "dn", "del", "mat"].includes(k)) geoDirty = true; if (k === "wet" && +X.p.wet > 0) X.step(5); if (k === "geom" && X.p.geom === "flat") X.step(6); if (k !== "gv") { tr = null; play = -1; } setChart(); dirty = true; },
    onAction(k) {
      const r = calc();
      if (k === "meas") { const n = () => 0.15 * R.g(), b = calc(0); X.row([r.pipe ? `Ø${X.p.dn}` : "Хавтгай", MAT[X.p.mat].n, X.p.del, nf(r.li, 3), nf(r.Ti[1] + n(), 1), nf(r.Ti[2] + n(), 1), nf(r.Ti[4] + n(), 1), `${nf(r.q, 1)} ${r.unit}`, nf(r.Rt, 3), `η_тус = ${nf((1 - r.q / b.q) * 100, 1)} % (нүцгэнтэй харьц.)`]);
        X.step(0); X.step(1); if (r.ts > 45 && X.p.env !== "soil") X.note(`Гадаргуугийн температур ${nf(r.ts, 0)} °C > 45 °C — түлэгдэх аюултай (тусгаарлалт хангалтгүй).`, true); }
      else if (k === "crit") { if (!r.pipe) { X.note("Критик радиус зөвхөн цилиндр хоолойд утгатай.", true); return; } const rc = r.li / aOut() * 1000, r2 = PIPE[X.p.dn][0] / 2, pts = critSweep(), mx = pts.reduce((a, p) => (p[1] > a[1] ? p : a));
        X.setParam("gv", "crit"); X.row([`Ø${X.p.dn}`, MAT[X.p.mat].n, "0…", nf(r.li, 3), "—", "—", "—", `q_max ${nf(mx[1], 1)} Вт/м @ r ${nf(mx[0], 1)} мм`, "—", `r_кр = ${nf(rc, 1)} мм ${rc > r2 ? "> r₂ — нимгэн тусгаарлалт алдагдлыг ихэсгэнэ!" : "< r₂ — тусгаарлалт үргэлж бууруулна"}`]);
        X.note(rc > r2 ? `r_кр = λ/α = ${nf(rc, 1)} мм > r₂ = ${nf(r2, 1)} мм: тусгаарлалтын гадна радиус r_кр хүртэл алдагдал өснө.` : `r_кр = ${nf(rc, 1)} мм < r₂ = ${nf(r2, 1)} мм — дулааны сүлжээний хоолойд критик радиус хамаагүй. Ø10 мм + совелит + салхигүй туршина уу.`); X.step(2); }
      else if (k === "econ") { const e = econ(); X.setParam("gv", "econ"); X.row([r.pipe ? `Ø${X.p.dn}` : "Хавтгай", MAT[X.p.mat].n, e.best.d, nf(r.li, 3), "—", "—", "—", `${nf(e.best.q, 1)} ${r.unit}`, "—", `δ_эд = ${e.best.d} мм, ${nf(e.best.tot, 0)} ₮/жил`]);
        X.result(`<b>Эдийн засгийн зузаан</b> (${MAT[X.p.mat].n}, жилийн дундаж t_г ${e.teA} °C, 8760 ц, CRF ${nf(e.crf, 4)}): <b>δ = ${e.best.d} мм</b>, нийт ${nf(e.best.tot, 0)} ₮/(м·жил) — хөрөнгө ${nf(e.best.cap, 0)}, алдагдал ${nf(e.best.heat, 0)}. Одоогийн δ ${X.p.del} мм-д ${nf(e.out[Math.round(+X.p.del / 5)]?.tot, 0)} ₮. Муруй тэгш ёроолтой — ±20 % зузаан зардлыг бага өөрчилнө.`); X.step(3); }
      else if (k === "stop") { if (!r.pipe) { X.note("Хөлдөлтийн тооцоог хоолойд хийнэ (Дээж → Цилиндр хоолой).", true); return; } tr = freeze(); play = 0; X.setParam("gv", "trans");
        const h = (s) => (s == null ? "> 240" : nf(s / 3600, 1)); X.row([`Ø${X.p.dn}`, MAT[X.p.mat].n, X.p.del, nf(r.li, 3), "—", "—", "—", "—", "—", `0 °C: ${h(tr.t0)} ц, 50 % мөс: ${h(tr.t50)} ц, бүрэн: ${h(tr.tf)} ц (Δt ${nf(tr.dt, 1)} с)`]);
        X.result(r.te >= 0 ? `Орчны температур ${r.te} °C ≥ 0 — ус хөлдөхгүй, ${r.te} °C хүртэл хөрнө.` : `<b>Хөлдөлт</b> (t_г ${r.te} °C, усны анхны ${r.tw} °C): 0 °C хүрэх <b>${h(tr.t0)} ц</b>, 50 % мөс ${h(tr.t50)} ц (хагарах эрсдэл), бүрэн хөлдөх ${h(tr.tf)} ц. Ослын үед хоолойг энэ хугацаанаас өмнө <b>хоослох</b> эсвэл эргэлт сэргээх; жижиг диаметр, нимгэн/чийгтэй тусгаарлалт хугацааг богиносгоно.`); X.step(4); }
      else if (k === "wet") { const v = Math.min(40, +X.p.wet + 10); X.setParam("wet", v); I.onParam("wet", v); const r2 = calc(); X.note(`Чийгшил ${v} %: λ_эф ${nf(r2.li, 3)} Вт/(м·К), q ${nf(r.q, 1)} → ${nf(r2.q, 1)} ${r2.unit} (+${nf((r2.q / r.q - 1) * 100, 0)} %).`); X.step(5); }
      setChart(); dirty = true;
    },
    tick(dt) {
      fan.rotation.y += dt * (2 + +X.p.w * 2);
      if (geoDirty) rebuild();
      if (play >= 0 && tr) { play += dt * 6; const last = tr.pts[tr.pts.length - 1][0]; if (play > last) play = last; dirty = true; }
      if (gT(dt) || dirty) { dirty = false; const r = calc(); let ice = 0, Tw;
        if (play >= 0 && tr) { const p = tr.pts.find((q) => q[0] >= play) || tr.pts[tr.pts.length - 1]; ice = p[2] / 100; Tw = p[1]; }
        paint(r, ice, Tw); drawBoard(r);
        lg.scr.set([`T1 ${nf(r.Ti[1], 1)}  T2 ${nf(r.Ti[2], 1)}`, `T3 ${nf(r.Ti[3], 1)}  T4 ${nf(r.Ti[4], 1)}`, play >= 0 && tr ? `τ ${nf(play, 1)} ц: ${nf(Tw, 1)}°C мөс ${nf(ice * 100, 0)}%` : `q ${nf(r.q, 1)} ${r.unit}`]);
        lbP.show(r.pipe); lbF.show(!r.pipe); setL(r.pipe ? lbP : lbF, `q = ${nf(r.q, 1)} ${r.unit} · t_гадаргуу ${nf(r.ts, 1)} °C`); }
    },
    read() {
      const r = calc(), b = calc(0), rc = r.li / aOut() * 1000;
      return [["Дулааны урсгал q", nf(r.q, 1), r.unit], ["ΣR", nf(r.Rt, 3), r.pipe ? "м·К/Вт" : "м²·К/Вт"], ["Тусгаарлалтын хувь R_тус/ΣR", nf(r.Rs[2][1] / r.Rt * 100, 1), "%"], ["λ_эф (чийгтэй)", nf(r.li, 4), "Вт/(м·К)"],
        ["t ган / тус. гадна", `${nf(r.Ti[2], 1)} / ${nf(r.Ti[3], 1)} °C`], ["Гадаргуугийн t", nf(r.ts, 1), "°C"], ["Нүцгэн үеийн q", nf(b.q, 1), r.unit], ["Тусгаарлалтын үр ашиг", nf((1 - r.q / b.q) * 100, 1), "%"],
        ["α_гадна", X.p.env === "soil" ? "хөрс" : nf(aOut(), 1), X.p.env === "soil" ? "" : "Вт/(м²·К)"], ["r_кр = λ/α", r.pipe ? nf(rc, 1) : "—", "мм"], ["Хөлдөх (0 °C / бүрэн)", tr ? `${tr.t0 == null ? ">240" : nf(tr.t0 / 3600, 1)} / ${tr.tf == null ? ">240" : nf(tr.tf / 3600, 1)} ц` : "—"]];
    },
    snap: () => ({ fr: !!tr, play }),
    load(s) { if (!s) return; tr = s.fr ? freeze() : null; play = tr ? +s.play || 0 : -1; geoDirty = true; setChart(); dirty = true; },
  };
  shadow(ch); shadow(lg.g);
  return I;
};

/* ============ load — дулааны ачаалал: q₀·V·Δt, агааржуулалт, халуун ус, Q(t_г), градус-хоног, Россандерын муруй ============ */
ME.load = (X) => {
  const R = rng(3303), gT = gate(4), TOD = -39;
  const B = [
    { n: "5 давхар панель (1970-аад)", V: 14000, q0: 0.44, qv: 0, ti: 20, x: -6.4, z: -1.6, w: 1.9, h: 1.0, d: 0.75, fl: 5 },
    { n: "9 давхар панель", V: 32000, q0: 0.37, qv: 0, ti: 20, x: -4.2, z: -1.9, w: 1.6, h: 1.6, d: 0.8, fl: 9 },
    { n: "16 давхар (шинэ)", V: 48000, q0: 0.27, qv: 0, ti: 20, x: -2.0, z: -1.7, w: 1.0, h: 2.5, d: 1.0, fl: 16 },
    { n: "Сургууль", V: 22000, q0: 0.38, qv: 0.10, ti: 18, x: -5.6, z: 1.6, w: 2.0, h: 0.7, d: 1.0, fl: 3, wall: "#f3d9b1" },
    { n: "Эмнэлэг", V: 18000, q0: 0.36, qv: 0.30, ti: 22, x: -2.9, z: 1.7, w: 1.7, h: 0.9, d: 0.9, fl: 4, wall: "#e2e8f0" },
    { n: "Худалдааны төв", V: 40000, q0: 0.30, qv: 0.25, ti: 18, x: -0.3, z: 1.4, w: 1.6, h: 0.8, d: 1.4, fl: 3, wall: "#cbd5e1" },
  ];
  let curve = null, anim = -1, dirty = true, nowNz = 1;
  const corr = (ti) => 0.54 + 22 / (ti - TOD);                        // α — тооцооны t_г-ийн засвар
  const qh = (b, to) => corr(b.ti) * b.q0 * (+X.p.q0f / 100) * b.V * Math.max(0, b.ti - to);
  const qv = (b, to) => b.qv * b.V * Math.max(0, b.ti - Math.max(to, TOD));
  const hwAvg = (tc = 5) => 1.2 * +X.p.pop * +X.p.a * 0.98 * 4190 * (55 - tc) / 86400;   // Вт (1.2 — эргэлтийн алдагдал)
  // халуун усны хоногийн хуваарь: дундаж 1, оргил K_ц
  const dayShape = (() => { const s = []; for (let h = 0; h < 24; h++) s.push(0.15 + 0.85 * Math.exp(-(((h - 7.5) / 1.4) ** 2)) + Math.exp(-(((h - 20.5) / 1.9) ** 2)) + 0.25 * Math.exp(-(((h - 13) / 2) ** 2))); return s; })();
  const dayK = () => { const Kh = +X.p.Kh, m = dayShape.reduce((a, b) => a + b, 0) / 24, mx = Math.max(...dayShape); return dayShape.map((v) => Math.max(0.1, 1 + (Kh - 1) * (v - m) / (mx - m))); };
  function at(to, hour) {
    const H = B.reduce((a, b) => a + qh(b, to), 0), V = B.reduce((a, b) => a + qv(b, to), 0), heat = to < 8;
    const hw = hwAvg(heat ? 5 : 15) * (heat ? 1 : 0.8), k = hour == null ? 1 : dayK()[hour % 24];
    return { H: heat ? H : 0, V: heat ? V : 0, W: hw * k, Wa: hw, tot: (heat ? H + V : 0) + hw * k };
  }
  const design = () => { const a = at(TOD); return { Qh: a.H, Qv: a.V, Qw: a.Wa, Qwm: a.Wa * +X.p.Kh, Q: a.H + a.V + a.Wa }; };
  // жилийн цагийн температур (8760): сарын дундаж + өдрийн хазайлт AR(1) σ ≈ 5 °C + хоногийн хэлбэлзэл ±6 °C — сийдтэй
  function climate() {
    const r = rng(77), T = new Float32Array(8760); let an = 0, day = 0; const mid = []; let acc = 0; DAYS.forEach((d) => { mid.push(acc + d / 2); acc += d; });
    for (let d = 0; d < 365; d++) {
      let i = 0; while (i < 11 && mid[i + 1] <= d) i++; const j = (i + 1) % 12, m0 = mid[i], m1 = i < 11 ? mid[i + 1] : mid[0] + 365, u = d < mid[0] ? (d + 365 - mid[11]) / (mid[0] + 365 - mid[11]) : (d - m0) / (m1 - m0);
      const base = d < mid[0] ? lerp(UBT[11], UBT[0], u) : lerp(UBT[i], UBT[j], clamp(u, 0, 1));
      an = 0.7 * an + 0.71 * 5 * r.g(); day = base + an;
      for (let h = 0; h < 24; h++) T[d * 24 + h] = clamp(day + 6 * Math.cos((h - 15) / 24 * TAU), -42, 36);
    }
    return T;
  }
  const CL = climate();
  const inSeason = (d) => d >= 257 || d < 135;
  function annual() {
    const L = new Float32Array(8760), mon = new Array(12).fill(0), dd = new Array(12).fill(0), base = +X.p.base / 100 * design().Q; let E = 0, Eb = 0, hrs = 0; let m = 0, acc = DAYS[0];
    for (let d = 0; d < 365; d++) { if (d >= acc) { m++; acc += DAYS[m]; } const hs = inSeason(d); let tm = 0;
      for (let h = 0; h < 24; h++) { const t = CL[d * 24 + h]; tm += t / 24; const a = at(hs ? t : 30), q = a.H + a.V + a.Wa; L[d * 24 + h] = q; E += q; Eb += Math.min(q, base); mon[m] += q / 1e6 / GCAL; }
      if (hs) { dd[m] += Math.max(0, 20 - tm); hrs += 24; } }
    const sorted = Array.from(L).sort((a, b) => b - a);
    return { L, sorted, mon, dd, D: dd.reduce((a, b) => a + b, 0), E: E / 1e6 / GCAL, Eb: Eb / 1e6 / GCAL, base, hrs, tmin: Math.min(...CL) };
  }

  /* ---------------- 3D: хороолол, цаг агаарын станц, ЦТП, HMI ---------------- */
  X.add(X.box(15.8, 0.06, 6.6, "#f1f5f9", { r: 0.95 }), 0, -0.06, 0);
  const houses = B.map((b, i) => { const hs = house(X, b.w, b.h, b.d, { floors: b.fl, wall: b.wall || "#e7dcc6" }); X.add(hs.g, b.x, 0, b.z); X.tag(hs.body, `${b.n}: V = ${b.V} м³, q₀ = ${b.q0} Вт/(м³·К)${b.qv ? `, q_v = ${b.qv}` : ""}`); return { hs, lb: X.label("", [b.x, b.h + 0.4, b.z]) }; });
  const ctp = X.box(1.2, 0.7, 0.9, "#a8a29e", { r: 0.8 }); X.add(ctp, -3.4, 0, 0); X.tag(ctp, "ЦТП: дулааны тоолуур (нийт ачаалал), халуун усны бэлтгэл");
  const ctpS = X.screen(0.8, 0.32, { px: 256, bg: "#04110c", fg: "#7dffb2" }); ctpS.mesh.position.set(-3.4, 0.42, 0.46); X.g.add(ctpS.mesh);
  const mainS = own(X, "#dc2626", { r: 0.5 }), mainR = own(X, "#2563eb", { r: 0.5 });
  B.forEach((b) => { pipeRun(X, X.g, [[-3.4, 0.08, -0.12], [b.x, 0.08, -0.12], [b.x, 0.08, b.z - Math.sign(b.z) * b.d / 2]], 0.03, mainS); });
  pipeRun(X, X.g, [[-7.6, 0.08, 0.12], [1.2, 0.08, 0.12]], 0.035, mainR); pipeRun(X, X.g, [[-7.6, 0.08, -0.12], [-3.4, 0.08, -0.12]], 0.04, mainS);
  const flow = pulses(X, [[-7.6, 0.14, -0.12], [-3.4, 0.14, -0.12]], 12, 0.035, "#fecaca"); X.g.add(flow.mesh);
  // цаг агаарын станц: мачт, аяган анемометр, Стивенсоны бүхээг
  const ws = new T.Group(); X.add(ws, 1.6, 0, -2.2);
  ws.add(X.cyl(0.05, 0.06, 3.2, "#9ca3af", { m: 0.6, seg: 10 })); const cups = new T.Group(); cups.position.y = 3.25; ws.add(cups);
  for (let k = 0; k < 3; k++) { const arm = X.box(0.5, 0.02, 0.02, "#6b7280"); arm.geometry.translate(0.25, 0, 0); arm.rotation.y = k * TAU / 3; cups.add(arm); const cp = X.sphere(0.07, "#111827", { seg: 10 }); cp.position.set(Math.cos(-k * TAU / 3) * 0.5, 0, Math.sin(-k * TAU / 3) * 0.5); cups.add(cp); }
  const sc = X.box(0.6, 0.6, 0.5, "#f8fafc", { r: 0.7 }); sc.position.set(0.4, 1.2, 0); ws.add(sc); X.tag(sc, "Стивенсоны бүхээг: гадна агаарын температур (Pt100)");
  const tScr = X.screen(0.62, 0.3, { px: 256, bg: "#0b1220", fg: "#93c5fd" }); tScr.mesh.position.set(0.4, 1.95, 0.27); ws.add(tScr.mesh);
  const bd = board(X, 4.6, 2.6, { y: 0.9, px: 1024 }); X.add(bd.g, 4.9, 0, -1.6); bd.g.rotation.y = -0.25; X.tag(bd.scr.mesh, "Ачааллын график ба үргэлжлэх муруй (HMI)");
  const lbD = X.label("", [-3.4, 1.4, 0]);
  const smoke = chp(X, 0.32); X.add(smoke.g, -7.3, 0, 0.6); X.tag(smoke.g.children[0], "Эх үүсвэр (ДЦС / дулааны станц)");

  function drawBoard() {
    const d = design(), an = curve || annual(), to = +X.p.to, a = at(to);
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
      txt(c, `Тооцооны ачаалал (−39 °C): ${nf(d.Q / 1e6, 2)} МВт = ${nf(d.Q / 1e6 / GCAL, 2)} Гкал/ц`, 22, 30, { f: F(28, 800) });
      txt(c, `Одоо t_г ${to} °C: Q = ${nf(a.tot / 1e6, 2)} МВт (${nf(a.tot / d.Q * 100, 0)} %)`, 22, 66, { f: F(24, 700), c: "#b91c1c" });
      const pts = []; for (let t = -42; t <= 10; t++) pts.push([t, at(t).H / 1e6 + at(t).V / 1e6 + at(t).Wa / 1e6]);
      gplot(c, 10, 90, W * 0.48, H - 96, [{ pts, c: "#dc2626", w: 4 }, { pts: [[to, a.H / 1e6 + a.V / 1e6 + a.Wa / 1e6]], c: "#111827", dots: 9, line: false }], { fs: 18, xl: "t_г, °C", yl: "Q, МВт", xr: [-42, 10], yr: [0, d.Q / 1e6 * 1.1], lines: [{ x: 8, c: "#16a34a", n: "+8" }] });
      const s = an.sorted, n = s.length, pp = []; const lim = anim >= 0 ? Math.floor(anim * n) : n;
      for (let i = 0; i < lim; i += 40) pp.push([i, s[i] / 1e6]);
      gplot(c, W * 0.5, 90, W * 0.5 - 10, H - 96, [{ pts: pp, c: "#7c3aed", w: 4 }], { fs: 18, xl: "Цаг (эрэмбэлсэн), ц/жил", yl: "Q, МВт", xr: [0, 8760], yr: [0, d.Q / 1e6 * 1.1], lines: [{ y: an.base / 1e6, c: "#0891b2", n: `суурь ${X.p.base} %` }], xt: [0, 2000, 4000, 6000, 8760] });
    });
  }
  function setChart() {
    const gv = X.p.gv, d = design();
    if (gv === "dur") { const an = curve || annual(), s = an.sorted, pts = []; for (let i = 0; i < 8760; i += 30) pts.push([i, s[i] / 1e6]); pts.push([8759, s[8759] / 1e6]);
      X.chartCfg({ x: "Үргэлжлэх хугацаа, ц/жил", y: "Q, МВт", type: "line", series: sers([["Ачааллын үргэлжлэх муруй", "#7c3aed"], ["Суурь эх үүсвэр", "#0891b2"]]), lines: [], xr: [0, 8760], yr: [0, d.Q / 1e6 * 1.08] }); X.bars(null);
      X.plotSet(0, pts); X.plotSet(1, [[0, an.base / 1e6], [8760, an.base / 1e6]]); }
    else if (gv === "month") { const an = curve || annual(); X.chartCfg({ x: "Сар", y: "Гкал/сар", type: "bar", series: [], lines: [], xr: null, yr: null }); X.bars(an.mon.map((v, i) => [MON[i], +v.toFixed(0), HDAYS[i] ? "#dc2626" : "#f59e0b"])); }
    else if (gv === "day") { const k = dayK(), w = hwAvg() / 1e6; X.chartCfg({ x: "Цаг", y: "Q_хус, МВт", type: "bar", series: [], lines: [{ y: w, n: "дундаж", c: "#16a34a" }], xr: null, yr: null }); X.bars(k.map((v, h) => [String(h), +(v * w).toFixed(3), v > 1.5 ? "#dc2626" : "#0891b2"])); }
    else { const H = [], V = [], W = [], S = []; for (let t = -39; t <= 12; t++) { const a = at(t); H.push([t, a.H / 1e6]); V.push([t, a.V / 1e6]); W.push([t, a.Wa / 1e6]); S.push([t, a.tot / 1e6]); }
      X.chartCfg({ x: "Гадна температур t_г, °C", y: "Q, МВт", type: "line", series: sers([["Халаалт", "#dc2626"], ["Агааржуулалт", "#7c3aed"], ["Халуун ус (дундаж)", "#0891b2"], ["Нийт", "#0f172a"]]), lines: [{ x: +X.p.to, n: "одоо", c: "#64748b" }, { x: 8, n: "+8 °C улирлын төгсгөл", c: "#16a34a" }], xr: [-39, 12], yr: [0, d.Q / 1e6 * 1.08] }); X.bars(null);
      X.plotSet(0, H); X.plotSet(1, V); X.plotSet(2, W); X.plotSet(3, S); }
  }
  const I = {
    title: "Дулааны ачааллын тооцоо: халаалт, агааржуулалт, халуун ус, Q(t_г), градус-хоног, Россандерын муруй, суурь/оргил эх үүсвэр",
    goal: "Хорооллын 6 барилгын <b>халаалтын</b> (q₀·V·(t_д − t_г)), <b>агааржуулалтын</b> ба <b>халуун усны</b> ачааллыг Улаанбаатарын тооцооны −39 °C-д тодорхойлох; гадна температураас хамаарсан <b>ачааллын график</b>, <b>градус-хоног</b>, цагийн цаг уурын өгөгдлөөс <b>ачааллын үргэлжлэх муруй</b> (Россандер)-г байгуулж <b>жилийн Гкал</b>-ыг тооцох; <b>суурь (ДЦС) ба оргил (усан халаах зуух)</b> эх үүсвэрийн хүчин чадал ба эрчим хүчний хуваарилалтыг оновчлох.",
    kit: ["Хорооллын барилгууд (эзэлхүүн V, хувийн шинж q₀, q_v)", "Цаг уурын станц (Pt100, анемометр), жилийн цагийн температурын цуваа", "ЦТП-ийн дулааны тоолуур", "HMI: Q(t_г) график ба үргэлжлэх муруй"],
    theory: "<p><b>Халаалт:</b> Q<sub>х</sub> = α·q<sub>0</sub>·V·(t<sub>д</sub> − t<sub>г</sub>), α = 0.54 + 22/(t<sub>д</sub> − t<sub>г.т</sub>) (t<sub>г.т</sub> = −39 °C → α ≈ 0.91); q<sub>0</sub> = 0.25–0.5 Вт/(м³·К). <b>Агааржуулалт</b> (олон нийтийн барилга): Q<sub>а</sub> = q<sub>v</sub>·V·(t<sub>д</sub> − t<sub>г</sub>).</p>" +
      "<p><b>Халуун ус:</b> Q<sub>хус,дун</sub> = 1.2·m·a·c·(55 − t<sub>х</sub>)/86400 (a — л/(хүн·хоног), t<sub>х</sub> = 5 °C өвөл, 15 °C зун, зун ×0.8); оргил Q<sub>max</sub> = K<sub>ц</sub>·Q<sub>дун</sub> (K<sub>ц</sub> = 2–3.5 — цагийн тэгш бус байдлын коэф.).</p>" +
      "<p><b>Тооцооны ачаалал:</b> Q = Q<sub>х</sub> + Q<sub>а</sub> + Q<sub>хус,дун</sub> (эх үүсвэрт). <b>Градус-хоног:</b> D = Σ(t<sub>д</sub> − t<sub>өдөр</sub>), УБ-д ≈ 6800–7500 °C·хоног (IX 15 – V 15, ≈ 240 хоног). Жилийн халаалт ≈ Q<sub>х</sub>·24·D/(t<sub>д</sub> − t<sub>г.т</sub>).</p>" +
      "<p><b>Россандерын муруй:</b> жилийн 8760 цагийн ачааллыг буурах дарааллаар эрэмбэлсэн үргэлжлэх муруй; доорх талбай — жилийн эрчим хүч. Суурь эх үүсвэр (ДЦС, хүчин чадлын 50–60 %) жилийн дулааны 85–95 %-ийг, оргил зуух үлдсэнийг хангана — ДЦС-ын ашиглалтын цаг их, хөрөнгө оруулалт хэмнэлттэй.</p>",
    safety: "Тооцооны туршилт. ЦТП-д хэмжилт хийхдээ халуун хоолой (≥ 70 °C), даралттай тоног төхөөрөмжөөс болгоомжлох; тоолуурын пломбыг бүү эвд.",
    steps: ["Барилга бүрийн тооцооны халаалт, агааржуулалтын ачааллыг тооцоолно", "Халуун усны дундаж ба цагийн оргил ачааллыг гаргана", "Q(t_г) графикийг байгуулж одоогийн ачааллыг тоолууртай харьцуулна", "Сарын градус-хоног ба жилийн D-г тооцоолно", "Ачааллын үргэлжлэх муруйг байгуулна", "Суурь эх үүсвэрийн хувийг өөрчилж эрчим хүчний хуваарилалтыг оновчилно"],
    params: [
      { k: "to", n: "Гадна температур (одоо)", u: "°C", min: -39, max: 15, step: 1, v: -20 },
      { k: "q0f", n: "q₀ засвар (дулаалгын түвшин)", u: "%", min: 50, max: 140, step: 5, v: 100 },
      { k: "pop", n: "Оршин суугчид", u: "хүн", min: 500, max: 10000, step: 100, v: 2600 },
      { k: "a", n: "Халуун усны норм", u: "л/(хүн·хоног)", min: 40, max: 140, step: 5, v: 100 },
      { k: "Kh", n: "Цагийн тэгш бус коэф. K_ц", min: 1.6, max: 3.6, step: 0.1, v: 2.4 },
      { k: "base", n: "Суурь эх үүсвэр (ДЦС)", u: "% Q_max", min: 20, max: 100, step: 5, v: 55 },
      { k: "gv", n: "График", opts: [["qt", "Q(t_г) ачааллын график"], ["dur", "Үргэлжлэх муруй (Россандер)"], ["month", "Сарын Гкал"], ["day", "Халуун усны хоногийн хуваарь"]], v: "qt" },
    ],
    actions: [{ k: "calc", n: "Тооцооны ачаалал", icon: "list", pri: true }, { k: "now", n: "Тоолуур уншиж харьцуулах", icon: "search" }, { k: "dd", n: "Градус-хоног", icon: "thermometer" }, { k: "curve", n: "Үргэлжлэх муруй байгуулах", icon: "play" }, { k: "split", n: "Суурь/оргил хуваарилалт", icon: "check" }],
    chart: { x: "Гадна температур t_г, °C", y: "Q, МВт", type: "line", series: [{ n: "Халаалт" }] },
    cols: ["Объект", "V, м³ / үзүүлэлт", "q₀", "Q_х, кВт", "Q_а, кВт", "Q_хус, кВт", "Q нийт, кВт", "Тайлбар"],
    view: { pos: [-0.2, 7.6, 14.6], target: [-0.2, 0.8, -0.5] },
    reset() { curve = null; anim = -1; X.result(null); setChart(); dirty = true; },
    onParam(k) { if (k !== "to" && k !== "gv") curve = null; if (k === "base") X.step(5); setChart(); dirty = true; },
    onAction(k) {
      const d = design();
      if (k === "calc") { B.forEach((b) => { const h = qh(b, TOD), v = qv(b, TOD); X.row([b.n, b.V, nf(b.q0 * +X.p.q0f / 100, 3), nf(h / 1e3, 0), nf(v / 1e3, 0), "—", nf((h + v) / 1e3, 0), `t_д ${b.ti} °C, α ${nf(corr(b.ti), 3)}`]); });
        X.row(["Халуун ус (дундаж / оргил)", `${X.p.pop} хүн`, "—", "—", "—", `${nf(d.Qw / 1e3, 0)} / ${nf(d.Qwm / 1e3, 0)}`, nf(d.Qw / 1e3, 0), `a ${X.p.a} л, K_ц ${X.p.Kh}`]);
        X.row(["НИЙТ (тооцооны)", B.reduce((a, b) => a + b.V, 0), "—", nf(d.Qh / 1e3, 0), nf(d.Qv / 1e3, 0), nf(d.Qw / 1e3, 0), nf(d.Q / 1e3, 0), `${nf(d.Q / 1e6 / GCAL, 2)} Гкал/ц`]); X.step(0); X.step(1); }
      else if (k === "now") { const to = +X.p.to, h = (new Date().getHours()), a = at(to, h), mtr = a.tot * (1 + 0.03 * R.g());
        X.row([`Тоолуур, t_г ${to} °C, ${h} ц`, "—", "—", nf(a.H / 1e3, 0), nf(a.V / 1e3, 0), nf(a.W / 1e3, 0), nf(mtr / 1e3, 0), `тооцоо ${nf(a.tot / 1e3, 0)} кВт, зөрүү ${nf((mtr / a.tot - 1) * 100, 1)} %`]); X.step(2); }
      else if (k === "dd") { const an = curve || (curve = annual()); an.dd.forEach((v, i) => { if (HDAYS[i]) X.row([`Сар ${MON[i]} (${HDAYS[i]} хоног)`, `t_дун ${nf(UBT[i], 1)} °C`, "—", "—", "—", "—", nf(an.mon[i] * GCAL * 1e3 / (DAYS[i] * 24), 0), `D = ${nf(v, 0)} °C·хоног`]); });
        X.result(`<b>Градус-хоног</b> (t_д = 20 °C, IX 15 – V 15, ${nf(an.hrs / 24, 0)} хоног): <b>D ≈ ${nf(an.D, 0)} °C·хоног</b>; хамгийн хүйтэн цаг ${nf(an.tmin, 1)} °C. Жилийн халаалт ≈ Q_х·24·D/(t_д − t_г.т) = ${nf(d.Qh / 1e6 * 24 * an.D / 59 / GCAL, 0)} Гкал.`); X.step(3); }
      else if (k === "curve") { curve = annual(); anim = 0; X.setParam("gv", "dur"); X.step(4);
        X.note(`Жилийн дулаан ${nf(curve.E, 0)} Гкал; Q_max ашиглалтын цаг τ = E/Q_max = ${nf(curve.E * GCAL / (d.Q / 1e6), 0)} ц.`); }
      else if (k === "split") { const an = curve || (curve = annual()), sh = an.Eb / an.E, ph = an.sorted.filter((q) => q > an.base).length;
        X.row([`Суурь ${X.p.base} %`, `${nf(an.base / 1e6, 2)} МВт`, "—", "—", "—", "—", nf(an.base / 1e3, 0), `энерги ${nf(sh * 100, 1)} %, оргил ${ph} ц/жил`]);
        X.result(`<b>Хуваарилалт:</b> суурь эх үүсвэр ${nf(an.base / 1e6, 2)} МВт (${X.p.base} % Q_max) жилийн ${nf(an.E, 0)} Гкал-ийн <b>${nf(sh * 100, 1)} %</b>-ийг (${nf(an.Eb, 0)} Гкал) хангана; оргил зуух ${nf((d.Q - an.base) / 1e6, 2)} МВт, ажиллах ${ph} ц/жил, ${nf(an.E - an.Eb, 0)} Гкал. ${sh > 0.85 && +X.p.base <= 65 ? "Сонгодог харьцаа (α_ДЦС ≈ 0.5–0.6) ✔" : "Суурийн хувийг 50–60 % орчимд тохируулж харьцуул."}`); X.step(5); }
      setChart(); dirty = true;
    },
    tick(dt) {
      cups.rotation.y += dt * 5; smoke.tick(dt); flow.set(true, 1 + design().Q / 4e6); flow.tick(dt);
      if (anim >= 0) { anim += dt * 0.5; if (anim >= 1) anim = -1; dirty = true; }
      if (gT(dt) || dirty) { dirty = false; const to = +X.p.to, d = design(), a = at(to); nowNz = 1 + 0.01 * R.g();
        B.forEach((b, i) => { const q = qh(b, to) + qv(b, to), qd = qh(b, TOD) + qv(b, TOD); houses[i].hs.tint("#ffffff", clamp(q / qd, 0, 1) * 0.3); setL(houses[i].lb, `${nf(q / 1e3, 0)} кВт`); });
        ctpS.set([`${nf(a.tot * nowNz / 1e6, 2)} МВт`, `${nf(a.tot * nowNz / 1e6 / GCAL, 2)} Гкал/ц`]); tScr.set([`${to} °C`]);
        setL(lbD, `Q ${nf(a.tot / 1e6, 2)} / ${nf(d.Q / 1e6, 2)} МВт`); drawBoard(); }
    },
    read() {
      const d = design(), a = at(+X.p.to), an = curve;
      return [["Q_х тооцооны (−39 °C)", nf(d.Qh / 1e6, 2), "МВт"], ["Q_агааржуулалт", nf(d.Qv / 1e6, 2), "МВт"], ["Q_хус дундаж / оргил", `${nf(d.Qw / 1e6, 2)} / ${nf(d.Qwm / 1e6, 2)} МВт`], ["Тооцооны нийт Q", `${nf(d.Q / 1e6, 2)} МВт = ${nf(d.Q / 1e6 / GCAL, 2)} Гкал/ц`],
        ["Одоогийн Q (t_г " + X.p.to + " °C)", nf(a.tot * nowNz / 1e6, 2), "МВт"], ["Q/Q_max", nf(a.tot / d.Q * 100, 0), "%"], ["Хувийн ачаалал", nf(d.Qh / B.reduce((s, b) => s + b.V, 0), 1), "Вт/м³"],
        ["Градус-хоног D", an ? nf(an.D, 0) : "—", "°C·хоног"], ["Жилийн дулаан", an ? nf(an.E, 0) : "—", "Гкал"], ["Суурь эх үүсвэрийн хувь", an ? nf(an.Eb / an.E * 100, 1) : "—", "%"]];
    },
    snap: () => ({ c: !!curve }),
    load(s) { if (!s) return; curve = s.c ? annual() : null; setChart(); dirty = true; },
  };
  houses.forEach((h) => shadow(h.hs.g)); shadow(ws);
  return I;
};

/* ============ hx — кожух-хоолойт дулаан солилцуур: Диттус–Бёльтер, Керн, U, LMTD·F, ε-NTU, бохирдол, ΔP, ПСВ ============ */
ME.hx = (X) => {
  const R = rng(4404), gT = gate(5);
  const CFG = { cc: { n: "1-1 эсрэг урсгал", np: 1, ns: 1 }, pf: { n: "1-1 зэрэгцээ урсгал", np: 1, ns: 1 }, 12: { n: "1-2 (TEMA E, 2 хоолойн урсгал)", np: 2, ns: 1 }, 24: { n: "2-4 (TEMA F, уртын хаалттай)", np: 4, ns: 2 }, st: { n: "ПСВ: уурын конденсац (1-2)", np: 2, ns: 1 } };
  const TUBE = { 16: [16, 1.0], 20: [20, 1.5], 25: [25, 2.0] };
  let plug = 0, dirty = true, hist = [], run = true;
  const RfT = (m) => 0.00035 * (1 - Math.exp(-m / 8)), RfS = (m) => 0.00012 * (1 - Math.exp(-m / 10)); // Керн–Ситон: R_f(τ) = R_f∞·(1 − e^(−τ/τ_c))
  // ε-NTU: тохиргоо бүрээр (Cr = C_min/C_max)
  function epsOf(cfg, N, Cr) {
    N = Math.max(N, 1e-6);
    if (cfg === "st" || Cr < 1e-6) return 1 - Math.exp(-N);
    if (cfg === "pf") return (1 - Math.exp(-N * (1 + Cr))) / (1 + Cr);
    if (cfg === "cc") return Math.abs(1 - Cr) < 1e-6 ? N / (1 + N) : (1 - Math.exp(-N * (1 - Cr))) / (1 - Cr * Math.exp(-N * (1 - Cr)));
    const e12 = (n) => { const s = Math.sqrt(1 + Cr * Cr), e = Math.exp(-n * s); return 2 / (1 + Cr + s * (1 + e) / (1 - e)); };
    if (cfg === "12") return e12(N);
    const e1 = e12(N / 2); if (Math.abs(1 - Cr) < 1e-6) return 2 * e1 / (1 + e1); const z = ((1 - e1 * Cr) / (1 - e1)) ** 2; return (z - 1) / (z - Cr);
  }
  // F-засвар (Боуман): 1-2 ба N бүрхүүлийн хувьд P₁ рүү шилжүүлнэ
  function F12(P, Rr) {
    if (P <= 1e-6) return 1; const s = Math.sqrt(Rr * Rr + 1);
    if (Math.abs(Rr - 1) < 1e-4) { const a = (2 - P * (2 - Math.SQRT2)) / (2 - P * (2 + Math.SQRT2)); return a > 0 ? (Math.SQRT2 * P / (1 - P)) / Math.log(a) : NaN; }
    const a = (2 - P * (Rr + 1 - s)) / (2 - P * (Rr + 1 + s)), b = (1 - P) / (1 - Rr * P); if (!(a > 0) || !(b > 0)) return NaN;
    return s * Math.log(b) / ((Rr - 1) * Math.log(a));
  }
  function Fof(cfg, P, Rr) {
    if (cfg === "cc" || cfg === "st") return 1; if (cfg === "12") return F12(P, Rr);
    if (cfg === "24") { let P1; if (Math.abs(Rr - 1) < 1e-4) P1 = P / (2 - P); else { const q = Math.sqrt((1 - Rr * P) / (1 - P)); P1 = (1 - q) / (Rr - q); } return F12(P1, Rr); }
    return NaN;
  }
  function calc(mon = +X.p.mon) {
    const cfg = X.p.cfg, C = CFG[cfg], steam = cfg === "st", [doM, s] = TUBE[X.p.do], dO = doM / 1000, di = (doM - 2 * s) / 1000, L = +X.p.L, Nt = Math.max(4, Math.round(+X.p.Nt * (1 - plug)));
    const Gh = +X.p.Gh / 3.6, Gc = +X.p.Gc / 3.6, th = +X.p.th, tc = +X.p.tc, rfi = RfT(mon), rfo = steam ? 0.00005 : RfS(mon);
    // бүтэц: гурвалжин алхам 1.25d, багцын диаметр D_b = d·(N/K₁)^(1/n₁), хаалт B = 0.6·D_s
    const K1 = { 1: [0.319, 2.142], 2: [0.249, 2.207], 4: [0.175, 2.285] }[C.np], pt = 1.25 * dO, Db = dO * (+X.p.Nt / K1[0]) ** (1 / K1[1]), Ds = Db + 0.02, Bs = 0.6 * Ds, Nb = Math.max(1, Math.round(L / Bs) - 1);
    let tcm = tc + 10, thm = th - 10, hi = 0, ho = 0, U = 0, eps = 0, Q = 0, tco = tc, tho = th, NTU = 0, Cr = 0, Cmin = 1, Re_t = 0, Re_s = 0, v = 0, us = 0, Gst = 0;
    const scale = rfi * 1.2; const dI = Math.max(di - 2 * scale, di * 0.8);  // накип (λ ≈ 1.2 Вт/(м·К)) — дотоод диаметр нарийсна
    for (let it = 0; it < 6; it++) {
      // хоолойн тал (хүйтэн): Диттус–Бёльтер Nu = 0.023·Re^0.8·Pr^0.4
      const rc = WP.rho(tcm), Ac = Nt / C.np * Math.PI * dI * dI / 4; v = Gc / (rc * Ac); Re_t = rc * v * dI / WP.mu(tcm);
      const Prc = WP.pr(tcm), NuDB = 0.023 * Re_t ** 0.8 * Prc ** 0.4, Nu = Re_t > 1e4 ? NuDB : Re_t < 2300 ? 3.66 : lerp(3.66, NuDB, (Re_t - 2300) / 7700); hi = Nu * WP.lam(tcm) / dI;
      if (steam) { // Нуссельт: хэвтээ хоолойн багц дээрх хальсан конденсац
        const Ts = th, rl = WP.rho(Ts), hfg = (2501 - 2.37 * Ts) * 1e3, dT = Math.max(2, (Ts - tcm) * 0.35), nr = Math.max(1, Math.sqrt(Nt));
        ho = 0.725 * (rl * (rl - 1.5) * GR * hfg * WP.lam(Ts) ** 3 / (WP.mu(Ts) * dT * dO)) ** 0.25 * nr ** (-1 / 6); Re_s = 0; us = 0;
      } else { // кожухын тал (Керн): D_e = 1.10/d·(p_t² − 0.917·d²), Nu = 0.36·Re^0.55·Pr^⅓
        const rh = WP.rho(thm), As = (pt - dO) * Ds * Bs / pt / C.ns, De = 1.10 / dO * (pt * pt - 0.917 * dO * dO), Gs = Gh / As; us = Gs / rh; Re_s = Gs * De / WP.mu(thm);
        ho = 0.36 * Math.max(Re_s, 10) ** 0.55 * WP.pr(thm) ** (1 / 3) * WP.lam(thm) / De;
      }
      U = 1 / (1 / ho + rfo + dO * Math.log(dO / di) / (2 * 105) + (dO / di) * rfi + (dO / dI) / hi);
      const A = Math.PI * dO * L * Nt, Ch = steam ? Infinity : Gh * WP.cp(thm), Cc = Gc * WP.cp(tcm);
      Cmin = Math.min(Ch, Cc); Cr = steam ? 0 : Cmin / Math.max(Ch, Cc); NTU = U * A / Cmin; eps = epsOf(cfg, NTU, Cr); Q = eps * Cmin * (th - tc);
      tco = tc + Q / Cc; tho = steam ? th : th - Q / Ch; tcm = (tc + tco) / 2; thm = steam ? th : (th + tho) / 2;
      if (steam) Gst = Q / ((2501 - 2.37 * th) * 1e3 + 4190 * 0);
    }
    const A = Math.PI * dO * L * Nt, dT1 = th - tco, dT2 = tho - tc, lmtdC = Math.abs(dT1 - dT2) < 1e-6 ? dT1 : (dT1 - dT2) / Math.log(dT1 / dT2);
    const pA = th - tc, pB = tho - tco, lmtdP = Math.abs(pA - pB) < 1e-6 ? pA : (pA - pB) / Math.log(Math.max(pA, 1e-9) / Math.max(pB, 1e-9));
    const P = (tco - tc) / Math.max(th - tc, 1e-9), Rr = steam ? 0 : (th - tho) / Math.max(tco - tc, 1e-9), F = X.p.cfg === "pf" ? lmtdP / lmtdC : Fof(X.p.cfg, P, Rr);
    // даралтын уналт: хоолой ΔP = n_p·(λ·L/d + 4)·ρv²/2; кожух (Керн) ΔP = f·G_s²·(N_b+1)·D_s/(2ρ·D_e)·n_s, f = exp(0.576 − 0.19·lnRe)
    const rc = WP.rho(tcm), ft = hydro(Gc / Math.max(1, Nt / C.np), dI, tcm, 1.5e-6 + scale * 0.3).f, dPt = C.np * (ft * L / dI + 4) * rc * v * v / 2;
    const De = 1.10 / dO * (pt * pt - 0.917 * dO * dO), rh = WP.rho(thm), Gs = us * rh, fs = Math.exp(0.576 - 0.19 * Math.log(Math.max(Re_s, 10))), dPs = steam ? 2000 : fs * Gs * Gs * (Nb + 1) * Ds / (2 * rh * De) * C.ns;
    return { cfg, steam, Nt, dO, di, dI, L, A, Ds, Db, Bs, Nb, hi, ho, U, U0: null, eps, NTU, Cr, Cmin, Q, th, tc, tho, tco, lmtdC, lmtdP, F, P, Rr, dPt, dPs, v, us, Re_t, Re_s, rfi, rfo, Gst, Gh, Gc };
  }
  /* ---------------- 3D: хэвтээ кожух-хоолойт ДС ---------------- */
  X.add(X.box(15.4, 0.06, 6.4, "#cbd5e1", { r: 0.9 }), 0, -0.06, 0);
  const hx = new T.Group(); X.add(hx, -0.8, 1.6, 0);
  const SL = 7.0, SR = 0.78;
  const shellM = own(X, "#94a3b8", { op: 0.28, r: 0.3, m: 0.4, side: true });
  const shell = X.cyl(SR, SR, SL, shellM, { seg: 40, open: true }); shell.rotation.z = -Math.PI / 2; shell.position.x = -SL / 2; hx.add(shell); X.tag(shell, "Кожух (бүрхүүл) — тунгалаг харагдац");
  const backHalf = new T.Mesh(new T.CylinderGeometry(SR * 0.995, SR * 0.995, SL, 40, 1, true, Math.PI / 2, Math.PI), X.mat("#64748b", { m: 0.5, r: 0.4, side: 2 })); backHalf.rotation.z = -Math.PI / 2; hx.add(backHalf);
  const ts = [-SL / 2, SL / 2].map((x) => { const t = X.cyl(SR * 1.08, SR * 1.08, 0.08, "#475569", { m: 0.6, seg: 40 }); t.rotation.z = Math.PI / 2; t.position.x = x - 0.04; hx.add(t); X.tag(t, "Хоолойн хавтан (tube sheet)"); return t; });
  const head = X.cyl(SR, SR, 0.9, own(X, "#64748b", { m: 0.5, r: 0.4, op: 0.55 }), { seg: 40 }); head.rotation.z = Math.PI / 2; head.position.x = -SL / 2; hx.add(head); X.tag(head, "Сувгийн толгой (channel head), урсгал хуваах хаалт");
  const part = X.box(0.88, 0.03, SR * 1.9, "#334155"); part.position.set(-SL / 2 - 0.45, -0.015, 0); hx.add(part);
  const rear = X.cyl(SR, SR * 0.5, 0.55, "#64748b", { m: 0.5, seg: 40 }); rear.rotation.z = -Math.PI / 2; rear.position.x = SL / 2; hx.add(rear);
  const lbaf = X.box(SL, 0.025, SR * 1.9, own(X, "#475569", { op: 0.7 })); lbaf.position.set(0, -0.012, 0); hx.add(lbaf); X.tag(lbaf, "Уртын хаалт (2 кожухын урсгал, TEMA F)");
  // хоолойн багц (InstancedMesh, өнгө — бохирдол/бөглөөс)
  const TP = []; for (let r = 0; r < 5; r++) for (let k = 0; k < 6 * Math.max(1, r); k++) { const a = k / (6 * Math.max(1, r)) * TAU; TP.push([Math.cos(a) * r * 0.14, Math.sin(a) * r * 0.14]); if (!r) break; }
  const tgeo = new T.CylinderGeometry(0.028, 0.028, SL, 8); tgeo.rotateZ(Math.PI / 2);
  const tubes = new T.InstancedMesh(tgeo, new T.MeshStandardMaterial({ color: 0xffffff, metalness: 0.6, roughness: 0.35 }), TP.length); hx.add(tubes); X.tag(tubes, "Хоолойн багц (гуулин Л68), гурвалжин алхам 1.25·d");
  const m4 = new T.Matrix4(), cl = new T.Color(); TP.forEach(([y, z], i) => { m4.makeTranslation(0, y, z); tubes.setMatrixAt(i, m4); tubes.setColorAt(i, cl.set(0xd4a373)); });
  const plugs = new T.InstancedMesh(new T.CylinderGeometry(0.036, 0.036, 0.06, 8).rotateZ(Math.PI / 2), X.mat("#111827"), TP.length); hx.add(plugs);
  const bafM = X.mat("#cbd5e1", { m: 0.5, r: 0.4, side: 2 }), bafs = [];
  for (let i = 0; i < 12; i++) { const b = new T.Mesh(new T.CylinderGeometry(SR * 0.97, SR * 0.97, 0.03, 32, 1, false, 0, TAU * 0.75), bafM); b.rotation.z = Math.PI / 2; hx.add(b); bafs.push(b); }
  X.tag(bafs[0], "Сегментэн хаалт (baffle), зүсэлт 25 %");
  const steamV = X.box(SL * 0.98, 0.18, SR * 1.4, own(X, "#60a5fa", { op: 0.6 })); steamV.position.set(0, -SR + 0.12, 0); hx.add(steamV); X.tag(steamV, "Конденсатын түвшин");
  // хушуу, тулгуур
  const noz = (x, y, z, ry, c, nm) => { const n = X.cyl(0.13, 0.13, 0.5, c, { seg: 16, m: 0.5 }); n.position.set(x, y, z); n.rotation.set(ry[0], 0, ry[1]); hx.add(n); const f = X.cyl(0.2, 0.2, 0.06, "#475569", { seg: 16 }); f.position.copy(n.position); f.rotation.copy(n.rotation); f.translateY(0.5); hx.add(f); X.tag(n, nm); return n; };
  noz(-SL / 2 + 0.7, SR - 0.05, 0, [0, 0], "#dc2626", "Кожухын оролт (халуун ус / уур)"); noz(SL / 2 - 0.7, -SR + 0.05, 0, [Math.PI, 0], "#ef4444", "Кожухын гаралт (хөрсөн / конденсат)");
  noz(-SL / 2 - 0.5, 0.35, SR - 0.05, [Math.PI / 2, 0], "#2563eb", "Хоолойн оролт (халаагдах ус)"); noz(-SL / 2 - 0.5, -0.35, SR - 0.05, [Math.PI / 2, 0], "#7c3aed", "Хоолойн гаралт");
  [-2.2, 2.2].forEach((x) => { const s = X.box(0.4, 1.0, 1.4, "#334155", { m: 0.3 }); s.position.set(x, -1.6, 0); hx.add(s); const c = new T.Mesh(new T.CylinderGeometry(SR * 1.02, SR * 1.02, 0.42, 24, 1, true, Math.PI * 0.6, Math.PI * 0.8), X.mat("#334155", { side: 2 })); c.rotation.z = Math.PI / 2; c.position.x = x; hx.add(c); });
  // хэмжүүр: 4 термометр, 2 ΔP манометр
  const TH = [["t_х.ор", -SL / 2 + 0.7, SR + 0.7, 0], ["t_х.гар", SL / 2 - 0.7, -SR - 0.1, 0.9], ["t_к.ор", -SL / 2 - 0.5, 0.35, SR + 0.7], ["t_к.гар", -SL / 2 - 0.5, -0.35, SR + 0.7]].map(([n, x, y, z]) => { const m = meter(X, "°C", { scale: [0, 160], w: 0.5, h: 0.42 }); m.g.position.set(x, y + 0.42, z); hx.add(m.g); return m; });
  const dP = [meter(X, "ΔP_кож кПа", { scale: [0, 100], w: 0.7, h: 0.6 }), meter(X, "ΔP_хоол кПа", { scale: [0, 100], w: 0.7, h: 0.6 })]; dP[0].g.position.set(0.6, SR + 1.0, 0.1); dP[1].g.position.set(-1.0, SR + 1.0, 0.1); dP.forEach((m) => hx.add(m.g));
  // урсгал: хүйтэн — хоолойгоор нааш цааш, халуун — хаалтуудын хооронд зиг-заг
  const cP = pulses(X, [[-SL / 2 - 0.5, 0.35, SR + 0.4], [-SL / 2 - 0.3, 0.3, 0.2], [SL / 2, 0.3, 0.2], [SL / 2 + 0.2, 0, 0], [SL / 2, -0.3, 0.2], [-SL / 2 - 0.3, -0.3, 0.2], [-SL / 2 - 0.5, -0.35, SR + 0.4]], 40, 0.05, "#93c5fd"); hx.add(cP.mesh);
  const zz = [[-SL / 2 + 0.7, SR + 0.3, 0]]; for (let i = 0; i <= 8; i++) zz.push([-SL / 2 + 0.7 + i * (SL - 1.4) / 8, i % 2 ? -0.55 : 0.55, -0.35]); zz.push([SL / 2 - 0.7, -SR - 0.3, 0]);
  const hP = pulses(X, zz, 40, 0.06, "#fca5a5"); hx.add(hP.mesh);
  const hmi = board(X, 3.6, 2.2, { y: 0.7, px: 1024, bg: "#0b1220" }); X.add(hmi.g, 5.6, 0, -1.9); hmi.g.rotation.y = -0.35; X.tag(hmi.scr.mesh, "HMI: T–Q диаграмм, U, ε, F");
  const lb = X.label("", [-0.8, 4.3, 0]);

  function paint(r) {
    const nP = Math.round(TP.length * plug), fo = clamp(r.rfi / 0.00035, 0, 1);
    const brown = cl.clone().set(0x6b4f2a); TP.forEach((p, i) => tubes.setColorAt(i, cl.set(0xd4a373).lerp(brown, fo * 0.8)));
    let k = 0; TP.forEach(([y, z], i) => { const isP = k < nP && (i * 7919) % TP.length < nP * 1.0; if (isP) k++; m4.makeTranslation(-SL / 2 - 0.02, isP ? y : 99, z); plugs.setMatrixAt(i, m4); });
    tubes.instanceColor.needsUpdate = true; plugs.instanceMatrix.needsUpdate = true;
    const nb = Math.min(12, r.Nb); bafs.forEach((b, i) => { b.visible = i < nb && !r.steam; b.position.x = -SL / 2 + SL * (i + 1) / (nb + 1); b.rotation.x = i % 2 ? Math.PI : 0; });
    lbaf.visible = r.cfg === "24"; part.visible = r.cfg !== "cc" && r.cfg !== "pf"; steamV.visible = r.steam;
    TH[0].set(r.th / 160); TH[1].set(r.tho / 160); TH[2].set(r.tc / 160); TH[3].set(r.tco / 160); dP[0].set(r.dPs / 1e5); dP[1].set(r.dPt / 1e5);
    cP.color(tcol((r.tc + r.tco) / 2)); hP.color(r.steam ? "#f8fafc" : tcol((r.th + r.tho) / 2));
  }
  function drawHMI(r) {
    hmi.scr.set((c, W, H) => {
      txt(c, `${CFG[r.cfg].n} · A = ${nf(r.A, 1)} м² · N = ${r.Nt} хоолой`, 22, 32, { f: F(30, 800), c: "#e2e8f0" });
      const Qm = r.Q / 1e6, hot = r.steam ? [[0, r.th], [Qm, r.th]] : [[0, r.tho], [Qm, r.th]], cold = [[0, r.tc], [Qm, r.tco]];
      gplot(c, 10, 56, W * 0.58, H - 62, [{ pts: hot, c: "#f87171", w: 6 }, { pts: cold, c: "#60a5fa", w: 6 }], { fs: 20, dark: true, xl: "Q, МВт (T–Q диаграмм)", yl: "T, °C", xr: [0, Math.max(Qm, 0.01)], yr: [0, 170] });
      const rows = [["U", `${nf(r.U, 0)} Вт/(м²·К)`], ["α_хоол / α_кож", `${nf(r.hi, 0)} / ${nf(r.ho, 0)}`], ["NTU · ε", `${nf(r.NTU, 2)} · ${nf(r.eps, 3)}`], ["LMTD · F", `${nf(r.lmtdC, 1)} К · ${Number.isFinite(r.F) ? nf(r.F, 3) : "—"}`], ["Q", `${nf(r.Q / 1e3, 0)} кВт`], ["ΔP хоол/кож", `${nf(r.dPt / 1e3, 1)} / ${nf(r.dPs / 1e3, 1)} кПа`], ["R_f", `${nf(r.rfi * 1e4, 2)}·10⁻⁴ м²К/Вт`]];
      rows.forEach(([a, b], i) => { txt(c, a, W * 0.62, 100 + i * 56, { f: F(24, 700), c: "#94a3b8" }); txt(c, b, W - 20, 100 + i * 56, { f: FM(26), c: i === 3 && r.F < 0.75 ? "#fca5a5" : "#a7f3d0", a: "right" }); });
    });
  }
  function setChart() {
    const gv = X.p.gv, r = calc();
    if (gv === "entu") { const ks = ["cc", "12", "24", "pf"], cs = ["#16a34a", "#2563eb", "#7c3aed", "#dc2626"]; X.chartCfg({ x: "NTU", y: "ε", type: "line", series: sers([["Эсрэг", cs[0]], ["1-2", cs[1]], ["2-4", cs[2]], ["Зэрэгцээ", cs[3]], ["Одоогийн цэг", "#0f172a"]]), lines: [], xr: [0, 5], yr: [0, 1] });
      ks.forEach((k, i) => { const p = []; for (let n = 0; n <= 5.001; n += 0.1) p.push([n, epsOf(k, n, r.Cr)]); X.plotSet(i, p); }); X.plotSet(4, [[r.NTU, r.eps], [r.NTU + 0.001, r.eps]]); }
    else if (gv === "foul") { X.chartCfg({ x: "Ашиглалтын хугацаа, сар", y: "U, Вт/(м²·К)", type: "line", series: sers([["U(τ) — бохирдол", "#b45309"], ["Хэмжсэн", "#0f172a"]]), lines: [{ x: +X.p.mon, n: "одоо", c: "#64748b" }], xr: [0, 48], yr: null });
      const p = []; for (let m = 0; m <= 48; m += 2) p.push([m, calc(m).U]); X.plotSet(0, p); X.plotSet(1, hist.slice()); }
    else if (gv === "F") { X.chartCfg({ x: "P = (t_к.гар − t_к.ор)/(t_х.ор − t_к.ор)", y: "F", type: "line", series: sers([["1-2, R одоогийн", "#2563eb"], ["2-4, R одоогийн", "#7c3aed"], ["Одоогийн цэг", "#0f172a"]]), lines: [{ y: 0.75, n: "F ≥ 0.75 (зөвлөмж)", c: "#dc2626" }], xr: [0, 1], yr: [0.3, 1.02] });
      const a = [], b = []; for (let P = 0.02; P < 0.99; P += 0.01) { const f1 = F12(P, r.Rr), f2 = Fof("24", P, r.Rr); if (f1 > 0.3 && f1 <= 1) a.push([P, f1]); if (f2 > 0.3 && f2 <= 1) b.push([P, f2]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, Number.isFinite(r.F) ? [[r.P, r.F]] : []); }
    else { X.chartCfg({ x: "Q, кВт (хуримтлагдсан)", y: "T, °C", type: "line", series: sers([["Халуун (кожух)", "#dc2626"], ["Хүйтэн (хоолой)", "#2563eb"]]), lines: [], xr: [0, Math.max(r.Q / 1e3, 1)], yr: null });
      X.plotSet(0, r.steam ? [[0, r.th], [r.Q / 1e3, r.th]] : [[0, r.tho], [r.Q / 1e3, r.th]]); X.plotSet(1, [[0, r.tc], [r.Q / 1e3, r.tco]]); }
  }
  function meas(tag) {
    const r = calc(), n = (sd) => sd * R.g();
    const th = r.th + n(0.15), tho = r.tho + n(0.15), tc = r.tc + n(0.15), tco = r.tco + n(0.15), Gh = r.Gh * (1 + n(0.01)), Gc = r.Gc * (1 + n(0.01));
    const Qh = r.steam ? r.Gst * (2501 - 2.37 * r.th) * 1e3 * (1 + n(0.015)) : Gh * WP.cp(r.th) * (th - tho) * 1, Qc = Gc * WP.cp(r.tc) * (tco - tc) * (1 - 0.012);
    const lm = r.lmtdC, Ue = Qc / (r.A * (Number.isFinite(r.F) ? r.F : 1) * lm);
    X.row([tag || CFG[r.cfg].n, X.p.mon, nf(th, 1), nf(tho, 1), nf(tc, 1), nf(tco, 1), nf(Qh / 1e3, 0), nf(Qc / 1e3, 0), nf((Qh - Qc) / ((Qh + Qc) / 2) * 100, 1), nf(Ue, 0), nf(r.dPt / 1e3, 1) + " / " + nf(r.dPs / 1e3, 1)]);
    hist.push([+X.p.mon, Ue]); if (hist.length > 40) hist.shift(); return { Qh, Qc, Ue, r };
  }
  const I = {
    title: "Кожух-хоолойт дулаан солилцуур (бойлер, сүлжээний халаагуур): TEMA, LMTD·F, ε-NTU, бохирдол, даралтын уналт",
    goal: "Кожух-хоолойт дулаан солилцуурын <b>хоолой доторх</b> (Диттус–Бёльтер) ба <b>кожухын тал</b> (Керн)-ын дулаан өгөлтийн коэффициент, <b>U</b>-г тооцоолох; <b>LMTD·F</b> (1-2, 2-4) ба <b>ε-NTU</b> аргаар чадал, гаралтын температурыг тодорхойлж <b>дулааны тэнцлээр</b> хэмжилттэй харьцуулах; урсгалын чиглэл, хоолой/урсгалын тоо, <b>бохирдол</b> (хугацаатай өсөх R_f), бөглөрсөн хоолой, <b>даралтын уналт</b>-ын нөлөөг судлах; ДЦС-ын сүлжээний халаагуур (ПСВ — уурын конденсац)-ыг харьцуулах.",
    kit: ["Кожух-хоолойт ДС (TEMA BEM/BFM), гуулин хоолой 16–25 мм, сегментэн хаалт", "Халуун/хүйтэн талын эргэлтийн насос, зарцуулалт хэмжүүр (±1 %)", "Pt100 термометр 4 ш (±0.15 °C), ΔP манометр 2 ш", "Уурын эх үүсвэр (ПСВ горим), конденсатын сав", "Химийн угаалгын төхөөрөмж (CIP)"],
    theory: "<p><b>Хоолойн тал:</b> Nu = 0.023·Re<sup>0.8</sup>·Pr<sup>0.4</sup> (Re &gt; 10⁴), α<sub>д</sub> = Nu·λ/d<sub>д</sub>. <b>Кожухын тал (Керн):</b> D<sub>e</sub> = 1.10/d·(p<sub>t</sub>² − 0.917d²), A<sub>s</sub> = (p<sub>t</sub> − d)·D<sub>s</sub>·B/p<sub>t</sub>, Nu = 0.36·Re<sub>s</sub><sup>0.55</sup>·Pr<sup>1/3</sup>. <b>Уурын конденсац</b> (Нуссельт): α = 0.725·[ρ²gr·λ³/(μ·ΔT·d)]<sup>1/4</sup>·n<sup>−1/6</sup>.</p>" +
      "<p><b>U</b> (гадна талбайгаар): 1/U = 1/α<sub>г</sub> + R<sub>f,г</sub> + d<sub>г</sub>ln(d<sub>г</sub>/d<sub>д</sub>)/(2λ<sub>х</sub>) + (d<sub>г</sub>/d<sub>д</sub>)·R<sub>f,д</sub> + (d<sub>г</sub>/d<sub>д</sub>)/α<sub>д</sub>. Бохирдол R<sub>f</sub>(τ) = R<sub>f∞</sub>·(1 − e<sup>−τ/τc</sup>) (Керн–Ситон).</p>" +
      "<p><b>LMTD·F:</b> Q = U·A·F·ΔT<sub>лог</sub>; R = (T<sub>1</sub> − T<sub>2</sub>)/(t<sub>2</sub> − t<sub>1</sub>), P = (t<sub>2</sub> − t<sub>1</sub>)/(T<sub>1</sub> − t<sub>1</sub>); 1-2: F = √(R²+1)·ln[(1−P)/(1−RP)] / {(R−1)·ln[(2 − P(R+1−√(R²+1)))/(2 − P(R+1+√(R²+1)))]}; 2-4 — P₁ руу шилжүүлж; F &lt; 0.75 бол «температурын огтлолцол» — бүрхүүлийн тоог нэмнэ.</p>" +
      "<p><b>ε-NTU:</b> NTU = UA/C<sub>min</sub>, Q = ε·C<sub>min</sub>·(T<sub>1</sub> − t<sub>1</sub>); эсрэг ε = [1 − e<sup>−N(1−Cr)</sup>]/[1 − Cr·e<sup>−N(1−Cr)</sup>], зэрэгцээ ε = [1 − e<sup>−N(1+Cr)</sup>]/(1+Cr), фаз шилжилт (Cr = 0) ε = 1 − e<sup>−N</sup>. <b>ΔP</b>: хоолой n<sub>p</sub>(λL/d + 4)ρv²/2; кожух f·G<sub>s</sub>²(N<sub>b</sub>+1)D<sub>s</sub>/(2ρD<sub>e</sub>).</p>",
    safety: "Халуун ус/уур (≥ 100 °C) — фланц, хушууг даралтгүй болгож хөргөсний дараа нээх; уурын горимд конденсат цохилтоос сэргийлж аажим халаах; химийн угаалгад (хүчил) хамгаалалтын нүдний шил, бээлий; бөглөөс суулгахдаа хоолойн хавтанг гэмтээхгүй.",
    steps: ["Тохиргоо (1-1, 1-2, 2-4), хоолойн тоо, уртыг сонгож тогтворжсон горимд температур, зарцуулалтыг хэмжинэ", "Халуун ба хүйтэн талын дулааны тэнцлийг шалгана (зөрүү ≤ 3 %)", "α_д, α_г, U-г онолоор ба туршилтаар (Q/(A·F·LMTD)) харьцуулна", "ε-NTU ба LMTD·F аргаар үр дүнг тулгана", "Эсрэг ↔ зэрэгцээ урсгалыг харьцуулна", "Ашиглалтын хугацааг нэмж бохирдлын нөлөөг (U, ΔP) хэмжиж химийн угаалга хийнэ", "ПСВ (уурын конденсац) горимыг туршина"],
    params: [
      { k: "cfg", n: "Тохиргоо", opts: Object.entries(CFG).map(([k, v]) => [k, v.n]), v: "12" },
      { k: "Nt", n: "Хоолойн тоо N", min: 40, max: 600, step: 10, v: 200 },
      { k: "do", n: "Хоолой d×s", opts: [["16", "16×1.0 мм"], ["20", "20×1.5 мм"], ["25", "25×2.0 мм"]], v: "20" },
      { k: "L", n: "Хоолойн урт L", u: "м", min: 1.5, max: 6, step: 0.5, v: 2.5 },
      { k: "th", n: "Халуун оролт T₁ (уур — t_ханасан)", u: "°C", min: 70, max: 160, step: 1, v: 130 },
      { k: "Gh", n: "Халуун талын зарцуулалт", u: "т/ц", min: 5, max: 250, step: 1, v: 70 },
      { k: "tc", n: "Хүйтэн оролт t₁", u: "°C", min: 5, max: 90, step: 1, v: 65 },
      { k: "Gc", n: "Хүйтэн талын зарцуулалт", u: "т/ц", min: 5, max: 250, step: 1, v: 90 },
      { k: "mon", n: "Ашиглалт (бохирдол)", u: "сар", min: 0, max: 48, step: 1, v: 0 },
      { k: "gv", n: "График", opts: [["tq", "T–Q диаграмм"], ["entu", "ε–NTU муруй"], ["F", "F-засвар (P, R)"], ["foul", "U(τ) — бохирдол"]], v: "tq" },
    ],
    actions: [{ k: "meas", n: "Хэмжих (дулааны тэнцэл)", icon: "search", pri: true }, { k: "flip", n: "Урсгалын чиглэл солих", icon: "swap" }, { k: "foul", n: "+6 сар ашиглалт", icon: "timer" }, { k: "clean", n: "Химийн угаалга", icon: "droplet" }, { k: "plug", n: "Гоожсон хоолойг бөглөх (+5 %)", icon: "minus" }, { k: "check", n: "Аргуудыг тулгах", icon: "check" }],
    chart: { x: "Q, кВт", y: "T, °C", type: "line", series: [{ n: "Халуун" }, { n: "Хүйтэн" }] },
    cols: ["Горим", "τ, сар", "T₁, °C", "T₂, °C", "t₁, °C", "t₂, °C", "Q_х, кВт", "Q_к, кВт", "Тэнцэл, %", "U_туршл, Вт/(м²К)", "ΔP хоол/кож, кПа"],
    view: { pos: [1.4, 5.8, 12.6], target: [1.0, 1.6, -0.3] },
    reset() { plug = 0; hist = []; X.result(null); setChart(); dirty = true; },
    onParam(k) { if (k === "cfg" && X.p.cfg === "st") X.step(6); if (k === "mon") X.step(5); setChart(); dirty = true; },
    onAction(k) {
      if (k === "meas") { const m = meas(); X.step(0); if (Math.abs((m.Qh - m.Qc) / m.Qc) < 0.03) X.step(1); X.step(2);
        X.note(`U_онол ${nf(m.r.U, 0)} ↔ U_туршл ${nf(m.Ue, 0)} Вт/(м²·К); тэнцлийн зөрүү ${nf((m.Qh - m.Qc) / m.Qc * 100, 1)} % (гадна алдагдал ~1.2 % + хэмжилтийн алдаа).`); }
      else if (k === "flip") { const c = X.p.cfg; if (c === "cc" || c === "pf") { const n = c === "cc" ? "pf" : "cc"; const a = calc(); X.setParam("cfg", n); const b = calc(); meas(CFG[n].n);
          X.note(`${CFG[c].n} → ${CFG[n].n}: Q ${nf(a.Q / 1e3, 0)} → ${nf(b.Q / 1e3, 0)} кВт, t₂ ${nf(a.tco, 1)} → ${nf(b.tco, 1)} °C${n === "pf" ? " — зэрэгцээ урсгалд t₂ < T₂ хязгаартай." : ""}`); X.step(4); }
        else X.note("Урсгалын чиглэлийг 1-1 тохиргоонд солино (Тохиргоо → 1-1 эсрэг).", true); }
      else if (k === "foul") { const v = Math.min(48, +X.p.mon + 6); X.setParam("mon", v); meas(`τ = ${v} сар`); X.step(5); X.setParam("gv", "foul"); }
      else if (k === "clean") { const a = calc(); X.setParam("mon", 0); const b = calc(); X.note(`Угаалга: U ${nf(a.U, 0)} → ${nf(b.U, 0)} Вт/(м²·К), ΔP_хоол ${nf(a.dPt / 1e3, 1)} → ${nf(b.dPt / 1e3, 1)} кПа.`); meas("Угаалгын дараа"); }
      else if (k === "plug") { plug = Math.min(0.4, plug + 0.05); const r = calc(); X.note(`${nf(plug * 100, 0)} % хоолой бөглөгдсөн (N = ${r.Nt}): A ${nf(r.A, 1)} м², v_хоол ${nf(r.v, 2)} м/с, ΔP_хоол ${nf(r.dPt / 1e3, 1)} кПа, Q ${nf(r.Q / 1e3, 0)} кВт.`, plug >= 0.15); meas(`Бөглөөс ${nf(plug * 100, 0)} %`); }
      else if (k === "check") { const r = calc(), Qlm = r.U * r.A * (Number.isFinite(r.F) ? r.F : 1) * (r.cfg === "pf" ? r.lmtdP : r.lmtdC);
        X.result(`<b>Тулгалт:</b> ε-NTU → Q = ${nf(r.Q / 1e3, 1)} кВт (NTU ${nf(r.NTU, 2)}, Cr ${nf(r.Cr, 3)}, ε ${nf(r.eps, 3)}); LMTD·F → Q = U·A·F·ΔT = ${nf(r.U, 0)}·${nf(r.A, 1)}·${Number.isFinite(r.F) ? nf(r.F, 3) : "—"}·${nf(r.cfg === "pf" ? r.lmtdP : r.lmtdC, 2)} = <b>${nf(Qlm / 1e3, 1)} кВт</b> (зөрүү ${nf((Qlm / r.Q - 1) * 100, 2)} %). ` +
          `v_хоол = ${nf(r.v, 2)} м/с (зөвлөмж 0.5–2.5)${r.steam ? "" : `, v_кож = ${nf(r.us, 2)} м/с`}, Re_хоол ${nf(r.Re_t, 0)}${r.Re_t < 1e4 ? " (Диттус–Бёльтерийн мужаас гадуур!)" : ""}. ${Number.isFinite(r.F) && r.F < 0.75 ? "<b>F < 0.75 — 2-4 эсвэл цуваа бүрхүүл ашигла.</b>" : ""}${r.steam ? ` Уурын зарцуулалт ${nf(r.Gst * 3.6, 2)} т/ц.` : ""}`); X.step(3); }
      setChart(); dirty = true;
    },
    tick(dt) {
      const r = calc(); cP.set(run, 1.5 + r.v * 3); hP.set(run, 1.5 + (r.steam ? 1 : r.us * 6)); cP.tick(dt); hP.tick(dt);
      if (gT(dt) || dirty) { dirty = false; paint(r); drawHMI(r); setL(lb, `Q ${nf(r.Q / 1e3, 0)} кВт · U ${nf(r.U, 0)} · t₂ ${nf(r.tco, 1)} °C${Number.isFinite(r.F) && r.F < 0.75 ? " · F < 0.75!" : ""}`); if (X.p.gv === "tq" || X.p.gv === "entu") setChart(); }
    },
    read() {
      const r = calc();
      return [["Q (ε-NTU)", nf(r.Q / 1e3, 0), "кВт"], ["T₂ / t₂ (гаралт)", `${nf(r.tho, 1)} / ${nf(r.tco, 1)} °C`], ["α_хоол / α_кож", `${nf(r.hi, 0)} / ${nf(r.ho, 0)} Вт/(м²·К)`], ["U", nf(r.U, 0), "Вт/(м²·К)"], ["A = π·d·L·N", nf(r.A, 2), "м²"],
        ["NTU / Cr / ε", `${nf(r.NTU, 2)} / ${nf(r.Cr, 3)} / ${nf(r.eps, 3)}`], ["ΔT_лог (эсрэг)", nf(r.lmtdC, 2), "К"], ["F (P, R)", `${Number.isFinite(r.F) ? nf(r.F, 3) : "—"} (${nf(r.P, 3)}, ${nf(r.Rr, 2)})`],
        ["v_хоол / Re", `${nf(r.v, 2)} м/с / ${nf(r.Re_t, 0)}`], ["ΔP хоол / кож", `${nf(r.dPt / 1e3, 1)} / ${nf(r.dPs / 1e3, 1)} кПа`], ["D_s / хаалт B × N_b", `${nf(r.Ds * 1000, 0)} мм / ${nf(r.Bs * 1000, 0)} мм × ${r.Nb}`], ["R_f дотор / гадна", `${nf(r.rfi * 1e4, 2)} / ${nf(r.rfo * 1e4, 2)} ·10⁻⁴`], ["Бөглөсөн хоолой", nf(plug * 100, 0), "%"]];
    },
    snap: () => ({ plug, hist }),
    load(s) { if (!s) return; plug = clamp(+s.plug || 0, 0, 0.4); hist = Array.isArray(s.hist) ? s.hist.slice(-40) : []; setChart(); dirty = true; },
  };
  shadow(hx);
  return I;
};

/* ============ heat — дулааны төв (ИТП): элеватор, холих насос, хамааралгүй холболт, цаг агаарын удирдлага, халуун ус ============ */
ME.heat = (X) => {
  const R = rng(5505), gT = gate(5), CP = 4190, QD = 600e3, HB = QD / 59, GSD = QD / (CP * 25), HSYS = 1.5;   // 9 давхар барилга, 95/70
  const QHW = 150e3, GHW = QHW / (CP * 55);
  let tinD = 20, th1 = 95, hist = [], tsim = 0, dirty = true, ctlK = 1;
  const tau1 = (to) => Math.min(tGraph(to, +X.p.sch).t1, +X.p.cut);
  const setp = (to) => tGraph(to, 150).t3;                                  // барилгын 95/70 муруй — θ₁ зорилт
  const G1d = () => QD / (CP * (+X.p.sch - 70));
  const d3 = () => 3.2 * 9.6 * Math.pow((G1d() * 3.6) ** 2 / (1.4 * HSYS * 10.24), 0.25);   // холих камер: тооцооны элеватороор (u = 2.2)
  // барилгын тэнцэл: Q_рад = Q_т·(Δt_дун/62.5)^1.3 = H_б·(t_д − t_г) → t_д (хоёртын хайлт)
  function bldDep(t1, G1, u, to) {
    const Gs = G1 * (1 + u), air = X.p.flt === "air" ? 0.7 : 1; let o = null;
    const f = (ti) => { const Q = HB * (ti - to), th2 = t1 - Q / (G1 * CP), th1v = th2 + Q / (Gs * CP), Qr = air * QD * Math.max(0, ((th1v + th2) / 2 - ti) / 62.5) ** 1.3; o = { Q, th1: th1v, th2, Gs }; return Qr - Q; };
    const ti = bisect(f, to, t1, 40); f(ti); return Object.assign(o, { ti, t2: o.th2 });
  }
  function bldInd(t1, G1, to) {
    const G2 = GSD, UA = QD / ((55 - 5) / Math.log(55 / 5)), air = X.p.flt === "air" ? 0.7 : 1; let o = null;
    const f = (ti) => { const Q = HB * (ti - to), thm = ti + 62.5 * Math.pow(Math.max(Q, 0) / (QD * air), 1 / 1.3), th1v = thm + Q / (2 * G2 * CP), th2 = thm - Q / (2 * G2 * CP);
      const C1 = G1 * CP, C2 = G2 * CP, Cmin = Math.min(C1, C2), Cr = Cmin / Math.max(C1, C2), N = UA / Math.max(Cmin, 1e-6), e = Math.abs(1 - Cr) < 1e-6 ? N / (1 + N) : (1 - Math.exp(-N * (1 - Cr))) / (1 - Cr * Math.exp(-N * (1 - Cr)));
      const Qh = e * Cmin * (t1 - th2); o = { Q, th1: th1v, th2, Gs: G2, t2: t1 - Q / Math.max(C1, 1e-6) }; return Qh - Q; };
    const ti = bisect(f, to, t1, 40); f(ti); return Object.assign(o, { ti });
  }
  function solve() {
    const to = +X.p.to, t1 = tau1(to), conn = X.p.conn, H = +X.p.dp * 1000 / (WP.rho(t1) * GR), ctl = X.p.ctl === "weather", toS = X.p.flt === "sensor" ? to + 10 : to, sp = setp(toS);
    const stuck = X.p.flt === "stuck", dc = +X.p.dc * (X.p.flt === "wear" ? 1.3 : 1);
    let run;
    if (conn === "elev") { const u = Math.max(0.3, d3() / dc - 1); run = (k) => { const G1 = (dc / 9.6) ** 2 * Math.sqrt(Math.max(H * k, 0.01)) / 3.6; return Object.assign(bldDep(t1, G1, u, to), { G1, u, k }); }; }
    else if (conn === "pump") { const Gm = G1d() * Math.sqrt(+X.p.dp / 100); run = (k) => { const G1 = Math.max(Gm * k, 1e-4), u = Math.max(0, GSD / G1 - 1); return Object.assign(bldDep(t1, G1, u, to), { G1, u, k }); }; }
    else { const Gm = QD / (CP * 75) * Math.sqrt(+X.p.dp / 100); run = (k) => { const G1 = Math.max(Gm * k, 1e-4); return Object.assign(bldInd(t1, G1, to), { G1, u: 0, k }); }; }
    let k = conn === "elev" ? 1 : 0.62;                                         // гараар тохируулсан нээлт (хавхлага), элеватор — бүрэн
    if (stuck) k = 0.4; else if (ctl) { const top = run(1); k = top.th1 <= sp ? 1 : bisect((kk) => run(kk).th1 - sp, 0.02, 1, 30); }
    const r = run(k);
    // халуун ус: 1 шатлалт (зэрэгцээ) эсвэл 2 шатлалт (холимог)
    let Ghw = 0, t2n = r.t2, Q1 = 0;
    if (X.p.dhw === "par") { Ghw = QHW / (CP * Math.max(t1 - 30, 10)); t2n = (r.G1 * r.t2 + Ghw * 30) / (r.G1 + Ghw); }
    else if (X.p.dhw === "two") { let tm = r.t2; for (let i = 0; i < 6; i++) { Q1 = Math.min(QHW * 0.9, 0.6 * Math.min(GHW, r.G1 + Ghw) * CP * Math.max(tm - 5, 0)); const tA = Math.max(5 + Q1 / (GHW * CP) + 10, 40); Ghw = Math.max(0, QHW - Q1) / (CP * Math.max(t1 - tA, 10)); tm = (r.G1 * r.t2 + Ghw * tA) / (r.G1 + Ghw); t2n = tm - Q1 / ((r.G1 + Ghw) * CP); } }
    const Hreq = conn === "elev" ? 1.4 * HSYS * (1 + r.u) ** 2 : conn === "pump" ? 8 : 10;
    return Object.assign(r, { to, t1, H, Hreq, sp, ctl, Ghw, t2n, Gnet: r.G1 + Ghw, Q1, toS, dcEff: dc });
  }
  /* ---------------- 3D: ИТП-ийн өрөө + барилгын өрөө ---------------- */
  X.add(X.box(15.6, 0.06, 6.6, "#9ca3af", { r: 0.95 }), 0, -0.06, 0); X.add(X.box(15.6, 4.4, 0.16, "#e5e7eb", { r: 0.9 }), 0, 0, -3.2);
  X.add(X.box(0.16, 4.4, 6.4, "#e5e7eb", { r: 0.9 }), -7.8, 0, 0); X.add(X.box(0.12, 4.4, 2.2, "#d6d3d1", { r: 0.9 }), 3.6, 0, -2.1);
  const sM = own(X, "#dc2626", { r: 0.45, m: 0.3 }), rM = own(X, "#2563eb", { r: 0.45, m: 0.3 }), bsM = own(X, "#f97316", { r: 0.45, m: 0.3 }), brM = own(X, "#0ea5e9", { r: 0.45, m: 0.3 });
  const yS = 2.3, yR = 1.0, zP = -2.2;
  X.tag(pipeRun(X, X.g, [[-7.8, yS, zP], [-2.6, yS, zP]], 0.09, sM)[0], "Сүлжээний нийлүүлэх шугам (τ₁)"); X.tag(pipeRun(X, X.g, [[-7.8, yR, zP], [3.6, yR, zP]], 0.09, rM)[0], "Сүлжээний буцах шугам (τ₂)");
  pipeRun(X, X.g, [[-2.6, yS, zP], [0.6, yS, zP], [3.6, yS, zP]], 0.08, bsM);
  [-7.1, -6.6].forEach((x) => { [yS, yR].forEach((y) => { const v = valve(X, 0.12, "#b91c1c"); v.g.position.set(x, y + 0.08, zP); X.g.add(v.g); }); });
  const mud = X.cyl(0.32, 0.32, 1.2, "#64748b", { m: 0.5, seg: 22 }); X.add(mud, -5.9, yS - 0.6, zP); X.tag(mud, "Шавар баригч (грязевик)");
  const hm = X.box(0.5, 0.5, 0.3, "#1e3a8a"); X.add(hm, -5.0, yS + 0.15, zP + 0.25); X.tag(hm, "Дулааны тоолуур (вычислитель): Q = G·c·(τ₁ − τ₂)");
  const hmS = X.screen(0.42, 0.22, { px: 256, bg: "#0b1220", fg: "#a7f3d0" }); hmS.mesh.position.set(-5.0, yS + 0.42, zP + 0.41); X.g.add(hmS.mesh);
  const cv = new T.Group(); X.add(cv, -4.1, yS, zP); cv.add(X.sphere(0.16, "#374151", { seg: 14 })); const act = X.box(0.26, 0.4, 0.26, "#f59e0b"); act.position.y = 0.18; cv.add(act); X.tag(act, "Удирдах хавхлага (цахилгаан идэвхжүүлэгчтэй)");
  const cvStem = X.box(0.04, 0.2, 0.04, "#111827"); cvStem.position.y = 0.6; cv.add(cvStem);
  // элеватор: хошуу (конус) + холих камер + диффузор, доороос холих шугам
  const elev = new T.Group(); X.add(elev, -2.4, yS, zP);
  const e1 = X.cyl(0.05, 0.16, 0.5, "#a8a29e", { m: 0.6, seg: 20 }); e1.rotation.z = -Math.PI / 2; e1.position.x = 0.5; elev.add(e1);
  const e2 = X.cyl(0.08, 0.08, 0.6, "#a8a29e", { m: 0.6, seg: 20 }); e2.rotation.z = -Math.PI / 2; e2.position.x = 1.1; elev.add(e2);
  const e3 = X.cyl(0.16, 0.08, 0.9, "#a8a29e", { m: 0.6, seg: 20 }); e3.rotation.z = -Math.PI / 2; e3.position.x = 2.0; elev.add(e3);
  const jmp = pipeRun(X, elev, [[0.75, -0.02, 0], [0.75, yR - yS, 0]], 0.06, brM); X.tag(e2, "Элеватор: хошуу d_c, холих камер d₃, диффузор — холих коэф. u");
  const mpump = new T.Group(); X.add(mpump, -1.6, yR + 0.45, zP + 0.35); const mb = motorBody(X, 0.16, 0.36, "#16a34a"); mb.g.rotation.z = Math.PI / 2; mpump.add(mb.g); X.tag(mb.box, "Холих насос (перемычка)");
  const phx = new T.Group(); X.add(phx, -1.2, 0.3, zP + 0.4); for (let i = 0; i < 18; i++) { const p = X.box(0.04, 1.3, 0.7, i % 2 ? "#cbd5e1" : "#94a3b8", { m: 0.6 }); p.position.x = i * 0.05; phx.add(p); }
  const fr1 = X.box(0.12, 1.6, 0.9, "#1e3a8a"); fr1.position.x = -0.1; phx.add(fr1); const fr2 = fr1.clone(); fr2.position.x = 0.98; phx.add(fr2); X.tag(fr1, "Хавтант дулаан солилцуур (хамааралгүй холболт)");
  const cpump = new T.Group(); X.add(cpump, 0.9, yR + 0.25, zP + 0.6); const cm = motorBody(X, 0.18, 0.4, "#0369a1"); cpump.add(cm.g); X.tag(cm.box, "Эргэлтийн насос (дотоод хэлхээ)");
  const exv = X.sphere(0.32, "#dc2626", { seg: 18 }); exv.scale.y = 1.4; X.add(exv, 1.9, 0.45, zP + 0.9); X.tag(exv, "Тэлэлтийн мембрант сав");
  const dhw1 = X.cyl(0.22, 0.22, 1.5, "#94a3b8", { m: 0.5, seg: 18 }); X.add(dhw1, -5.0, 0.1, zP + 1.4); X.tag(dhw1, "ХУ халаагуур I шат (буцах усаар)");
  const dhw2 = X.cyl(0.22, 0.22, 1.5, "#cbd5e1", { m: 0.5, seg: 18 }); X.add(dhw2, -4.3, 0.1, zP + 1.4); X.tag(dhw2, "ХУ халаагуур II шат (нийлүүлэх усаар)");
  const cab = cabinet(X, 1.0, 1.7, 0.45, "#e5e7eb"); X.add(cab, 2.6, 0, -2.75); X.tag(cab, "Цаг агаарын удирдлагын контроллер (ECL)");
  const cS = X.screen(0.74, 0.5, { px: 384, bg: "#04110c" }); cS.mesh.position.set(2.6, 1.15, -2.52); X.g.add(cS.mesh);
  const osn = X.box(0.2, 0.26, 0.1, "#f8fafc"); X.add(osn, 3.4, 2.8, -1.0); osn.rotation.y = -Math.PI / 2; X.tag(osn, "Гадна агаарын мэдрэгч (хойд хана)");
  const gauges = [["τ₁", -3.5, yS], ["τ₂", -3.5, yR], ["θ₁", 1.4, yS], ["θ₂", 1.4, yR]].map(([n, x, y]) => { const m = meter(X, n + " °C", { scale: [0, 160], w: 0.7, h: 0.6 }); m.g.position.set(x, y + 0.8, zP); X.g.add(m.g); return m; });
  // барилгын өрөө: радиатор, цонх, термометр
  const room = new T.Group(); X.add(room, 5.6, 0, -0.4);
  const rad = new T.Group(); rad.position.set(0, 0.4, -2.6); room.add(rad); const radM = own(X, "#f5f5f4", { r: 0.5 });
  for (let i = 0; i < 12; i++) { const f = X.rbox(0.13, 0.9, 0.16, 0.03, radM); f.position.x = -0.8 + i * 0.145; rad.add(f); } X.tag(rad.children[5], "Ширэм радиатор МС-140 (n = 1.3)");
  const win = X.box(1.8, 1.4, 0.06, own(X, "#bfdbfe", { op: 0.5 })); win.position.set(0, 1.8, -2.75); room.add(win);
  pipeRun(X, X.g, [[3.6, yS, zP], [4.2, yS, zP], [4.2, 1.2, -2.85], [5.0, 1.2, -2.85]], 0.05, bsM); pipeRun(X, X.g, [[3.6, yR, zP], [4.0, yR, zP], [4.0, 0.45, -2.85], [5.0, 0.45, -2.85]], 0.05, brM);
  const thermo = X.label("", [5.6, 3.0, -2.4]);
  const pS = pulses(X, [[-7.8, yS + 0.12, zP], [-2.4, yS + 0.12, zP]], 16, 0.05, "#fecaca"), pB = pulses(X, [[-0.4, yS + 0.12, zP], [3.6, yS + 0.12, zP], [4.2, 1.3, -2.85]], 18, 0.05, "#fed7aa"), pR = pulses(X, [[3.6, yR + 0.12, zP], [-7.8, yR + 0.12, zP]], 24, 0.05, "#bfdbfe");
  [pS, pB, pR].forEach((p) => X.g.add(p.mesh));
  const lbI = X.label("", [-2.0, 3.6, zP]);
  function vis() { const c = X.p.conn; elev.visible = c === "elev"; mpump.visible = c === "pump"; phx.visible = cpump.visible = exv.visible = c === "indep"; dhw1.visible = X.p.dhw === "two"; dhw2.visible = X.p.dhw !== "off"; }
  function drawCtl(r) {
    cS.set((c, W, H) => { txt(c, `t_г ${nf(r.toS, 0)}°C${X.p.flt === "sensor" ? "!" : ""}  θ₁* ${nf(r.sp, 1)}`, 12, 24, { f: F(24, 800), c: "#a7f3d0" });
      const pts = []; for (let t = -40; t <= 10; t += 2) pts.push([t, setp(t)]);
      gplot(c, 0, 40, W, H - 40, [{ pts, c: "#22c55e", w: 3 }, { pts: [[r.toS, r.th1]], c: "#fbbf24", dots: 7, line: false }], { fs: 14, dark: true, xr: [-40, 10], yr: [20, 110] }); });
  }
  function setChart() {
    const gv = X.p.gv, r = solve();
    if (gv === "trend") { X.chartCfg({ x: "Хугацаа, с (загварын)", y: "T, °C", type: "line", series: sers([["t_дотор", "#16a34a"], ["θ₁ (барилга)", "#f97316"], ["τ₂ (сүлжээ рүү)", "#2563eb"]]), lines: [{ y: 20, n: "20 °C", c: "#64748b" }], xr: null, yr: null }); X.bars(null);
      X.plotSet(0, hist.map((h) => [h[0], h[1]])); X.plotSet(1, hist.map((h) => [h[0], h[2]])); X.plotSet(2, hist.map((h) => [h[0], h[3]])); }
    else if (gv === "dhw") { const save = X.p.dhw, out = []; ["off", "par", "two"].forEach((m) => { X.p.dhw = m; const s = solve(); out.push([m, s]); }); X.p.dhw = save;
      X.chartCfg({ x: "Схем", y: "т/ц  ·  °C", type: "bar", series: [], lines: [], xr: null, yr: null });
      X.bars(out.flatMap(([m, s]) => [[`G ${{ off: "ХУгүй", par: "1шат", two: "2шат" }[m]}`, +(s.Gnet * 3.6).toFixed(2), "#7c3aed"], [`τ₂ ${{ off: "ХУгүй", par: "1шат", two: "2шат" }[m]}`, +s.t2n.toFixed(1), "#2563eb"]])); }
    else { const a = [], b = [], c = [], d = []; for (let t = -39; t <= 10; t++) { a.push([t, tau1(t)]); b.push([t, tGraph(t, +X.p.sch).t2]); c.push([t, setp(t)]); d.push([t, tGraph(t, 150).t2]); }
      X.chartCfg({ x: "Гадна температур t_г, °C", y: "T, °C", type: "line", series: sers([["τ₁ сүлжээ (хязгаартай)", "#dc2626"], ["τ₂ график", "#2563eb"], ["θ₁ барилга (95/70)", "#f97316"], ["θ₂ барилга", "#0ea5e9"], ["Одоогийн θ₁", "#111827"], ["Одоогийн τ₂", "#7c3aed"]]), lines: [{ x: r.to, c: "#64748b" }], xr: [-39, 10], yr: [10, 160] }); X.bars(null);
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c); X.plotSet(3, d); X.plotSet(4, [[r.to, r.th1], [r.to + 0.3, r.th1]]); X.plotSet(5, [[r.to, r.t2n], [r.to + 0.3, r.t2n]]); }
  }
  function meas(tag) { const r = solve(), n = () => 0.2 * R.g(); X.row([tag || { elev: "Элеватор", pump: "Холих насос", indep: "Хамааралгүй" }[X.p.conn], X.p.to, nf(r.t1 + n(), 1), nf(r.t2n + n(), 1), nf(r.th1 + n(), 1), nf(r.th2 + n(), 1), nf(r.Gnet * 3.6 * (1 + 0.01 * R.g()), 2), nf(r.u, 2), nf(r.ti, 1), nf(r.Q / 1e3, 0)]); return r; }
  const I = {
    title: "Дулааны төв (ИТП): элеватор ба хамааралгүй холболт, цаг агаарын муруйгаар удирдах, халуун усны 2 шатлалт бэлтгэл",
    goal: "9 давхар барилгын ИТП-ийн <b>хамааралтай</b> (элеватор, холих насос) ба <b>хамааралгүй</b> (хавтант ДС + эргэлтийн насос) холболтыг харьцуулах; элеваторын <b>холих коэффициент u</b>, <b>хошууны диаметр</b>, шаардлагатай даралтыг тооцох; <b>цаг агаарын муруйгаар</b> удирдах хавхлагаар θ₁-ийг барьж <b>хэт халаалт / дутуу халаалт</b>-ыг арилгах; ДЦС-ын температурын хязгаар (срезка)-ын нөлөө; <b>халуун усны 1 ба 2 шатлалт</b> бэлтгэлийн сүлжээний зарцуулалт, буцах усны температурыг харьцуулах.",
    kit: ["Оролтын хаалт, шавар баригч, дулааны тоолуур", "Элеватор (№ 3, d₃ ≈ 35 мм, солих хошуу), холих насос", "Хавтант ДС, эргэлтийн насос, тэлэлтийн сав", "Цаг агаарын контроллер + удирдах хавхлага + гадна мэдрэгч", "ХУ халаагуур I ба II шат", "Барилга: Q_т = 600 кВт, 95/70 °C, ширэм радиатор"],
    theory: "<p><b>Элеватор:</b> u = (τ<sub>1</sub> − θ<sub>1</sub>)/(θ<sub>1</sub> − θ<sub>2</sub>) (150/70 → u = 2.2; 130/70 → 1.4); θ<sub>1</sub> = (τ<sub>1</sub> + u·θ<sub>2</sub>)/(1 + u). Хошуу d<sub>c</sub> = 9.6·⁴√(G²/ΔH) мм (G т/ц, ΔH м); шаардлагатай сүлжээний даралт ΔH ≥ 1.4·h<sub>с</sub>·(1 + u)²; d₃/d<sub>c</sub> ≈ 1 + u. Хошуу элэгдэхэд u буурч, G<sub>1</sub> өсөж хэт халаана.</p>" +
      "<p><b>Хамааралгүй:</b> Q = ε·C<sub>min</sub>·(τ<sub>1</sub> − θ<sub>2</sub>) (эсрэг урсгал), дотоод хэлхээ насос + тэлэлтийн сав — барилга сүлжээний даралтаас тусгаарлагдана.</p>" +
      "<p><b>Барилга:</b> Q = Q<sub>т</sub>·(Δt<sub>дун</sub>/62.5)<sup>1.3</sup> = H<sub>б</sub>·(t<sub>д</sub> − t<sub>г</sub>), Δt<sub>дун</sub> = (θ<sub>1</sub> + θ<sub>2</sub>)/2 − t<sub>д</sub>. <b>Цаг агаарын муруй:</b> θ<sub>1</sub>* = t<sub>д</sub> + 62.5·Q̄<sup>0.8</sup> + 12.5·Q̄ — контроллер хавхлагаар G<sub>1</sub>-ийг тохируулна. Сүлжээний 70 °C-ийн хугаралтын үед (дулаан цаг) удирдлагагүй ИТП хэт халаана.</p>" +
      "<p><b>Халуун ус:</b> 2 шатлалт холимог схемд I шат халаалтын буцах усаар урьдчилан халааж τ<sub>2</sub>-ыг бууруулж, сүлжээний нэмэлт зарцуулалтыг багасгана.</p>",
    safety: "ИТП-д 150 °C, 1.6 МПа хүртэл — хаалтыг аажим нээх (гидравлик цохилт), хошуу солихдоо хоёр талыг хааж даралтгүй болгох; насосны эргэлдэх хэсэгт хамгаалалт; халуун гадаргуунд бүү хүр.",
    steps: ["Элеваторын схемд −39 °C-д θ₁, θ₂, u, G₁, t_д-ийг хэмжинэ", "Хошууны диаметрийг тооцож суулгана", "130/70 график ба ДЦС-ын срезкагийн нөлөөг шалгана", "Хамааралгүй схемд шилжүүлж харьцуулна", "Цаг агаарын удирдлагыг асааж дулаан цагт (+5 °C) хэт халаалтыг арилгана", "Халуун усны 1 ба 2 шатлалт бэлтгэлийг харьцуулна", "Гэмтэл (хошуу элэгдэх, мэдрэгч, хавхлага гацах) оношилно"],
    params: [
      { k: "conn", n: "Холболтын схем", opts: [["elev", "Хамааралтай — элеватор"], ["pump", "Хамааралтай — холих насос"], ["indep", "Хамааралгүй — хавтант ДС"]], v: "elev" },
      { k: "to", n: "Гадна температур t_г", u: "°C", min: -39, max: 10, step: 1, v: -39 },
      { k: "sch", n: "Сүлжээний график", opts: [["150", "150/70 °C"], ["130", "130/70 °C"]], v: "150" },
      { k: "cut", n: "ДЦС-ийн τ₁ хязгаар (срезка)", u: "°C", min: 80, max: 150, step: 5, v: 150 },
      { k: "dp", n: "Оролтын ΔP (сүлжээ)", u: "кПа", min: 40, max: 600, step: 10, v: 250 },
      { k: "dc", n: "Элеваторын хошуу d_c", u: "мм", min: 5, max: 25, step: 0.5, v: 11 },
      { k: "ctl", n: "Удирдлага", opts: [["none", "Гар тохируулга"], ["weather", "Цаг агаарын муруй (автомат)"]], v: "none" },
      { k: "dhw", n: "Халуун ус", opts: [["off", "Байхгүй"], ["par", "1 шатлалт (зэрэгцээ)"], ["two", "2 шатлалт (холимог)"]], v: "off" },
      { k: "flt", n: "Гэмтэл", opts: [["none", "Байхгүй"], ["wear", "Хошуу элэгдсэн (+30 %)"], ["sensor", "Гадна мэдрэгч +10 °C буруу"], ["stuck", "Хавхлага 40 %-д гацсан"], ["air", "Систем агаартсан (−30 % Q)"]], v: "none" },
      { k: "gv", n: "График", opts: [["curve", "Температурын график"], ["trend", "Тренд (t_д, θ₁, τ₂)"], ["dhw", "ХУ схемийн харьцуулалт"]], v: "curve" },
    ],
    actions: [{ k: "meas", n: "Хэмжих", icon: "search", pri: true }, { k: "nozzle", n: "Хошуу тооцож солих", icon: "settings" }, { k: "warm", n: "Дулаан өдөр (+5 °C)", icon: "sun" }, { k: "cmp", n: "3 схемийг харьцуулах", icon: "list" }, { k: "diag", n: "Оношлох", icon: "check" }],
    chart: { x: "Гадна температур t_г, °C", y: "T, °C", type: "line", series: [{ n: "τ₁" }] },
    cols: ["Схем", "t_г, °C", "τ₁, °C", "τ₂, °C", "θ₁, °C", "θ₂, °C", "G_сүлж, т/ц", "u", "t_д, °C", "Q, кВт"],
    view: { pos: [1.0, 4.9, 11.2], target: [0.0, 1.5, -1.8] },
    reset() { hist = []; tsim = 0; const r = solve(); tinD = r.ti; X.result(null); vis(); setChart(); dirty = true; },
    onParam(k) { vis(); if (k === "conn" && X.p.conn === "indep") X.step(3); if ((k === "sch" || k === "cut") && (+X.p.cut < 150 || X.p.sch === "130")) X.step(2); if (k === "ctl" && X.p.ctl === "weather") X.step(4); if (k === "dhw" && X.p.dhw !== "off") X.step(5); setChart(); dirty = true; },
    onAction(k) {
      if (k === "meas") { const r = meas(); X.step(0); if (r.ti > 23) X.note(`Хэт халаалт: t_д = ${nf(r.ti, 1)} °C (θ₁ ${nf(r.th1, 1)} > зорилт ${nf(r.sp, 1)} °C).`, true); else if (r.ti < 18) X.note(`Дутуу халаалт: t_д = ${nf(r.ti, 1)} °C.`, true); }
      else if (k === "nozzle") { const H = +X.p.dp * 1000 / (WP.rho(150) * GR) * 0.9, G = G1d() * 3.6, d = clamp(9.6 * Math.pow(G * G / H, 0.25), 5, 25), u = d3() / d - 1, Hr = 1.4 * HSYS * (1 + u) ** 2;
        X.setParam("dc", Math.round(d * 2) / 2); X.note(`d_c = 9.6·⁴√(G²/ΔH) = 9.6·⁴√(${nf(G, 2)}²/${nf(H, 1)}) = ${nf(d, 2)} мм → ${nf(Math.round(d * 2) / 2, 1)} мм; u = ${nf(u, 2)}, шаардлагатай ΔH ≥ 1.4·h·(1+u)² = ${nf(Hr, 1)} м${H < Hr ? " — сүлжээний даралт хүрэлцэхгүй!" : " ✔"}`, H < Hr); meas("Шинэ хошуу"); X.step(1); }
      else if (k === "warm") { X.setParam("to", 5); const r = meas(`t_г = +5 °C (${X.p.ctl === "weather" ? "автомат" : "гар"})`); X.note(r.ti > 23 ? `+5 °C: сүлжээ 70 °C-ийн хугаралттай — θ₁ ${nf(r.th1, 1)} °C, t_д ${nf(r.ti, 1)} °C хэт халаалт. Цаг агаарын удирдлагыг асаа!` : r.ti < 19 && X.p.conn === "elev" ? `+5 °C: t_д ${nf(r.ti, 1)} °C — элеваторын өмнө хавхлагаар (${nf(r.k * 100, 0)} %) тоон удирдахад барилгын эргэлт G_с хамт буурч θ₁ − θ₂ өргөсөж дутуу халаана. Холих насос/ДС-тэй схемд θ₁-ийг тогтмол эргэлттэй барина.` : `+5 °C: t_д ${nf(r.ti, 1)} °C — хавхлага ${nf(r.k * 100, 0)} % нээлттэй, хэт халаалтгүй ✔`, r.ti > 23 || r.ti < 18); if (X.p.ctl === "weather" && r.ti <= 23) X.step(4); }
      else if (k === "cmp") { const save = X.p.conn; ["elev", "pump", "indep"].forEach((c) => { X.p.conn = c; meas(); }); X.p.conn = save; X.step(3); }
      else if (k === "diag") { const r = solve(), f = X.p.flt, msg = { none: "Гэмтэл илрээгүй.", wear: X.p.conn !== "elev" ? "Хошууны элэгдэл зөвхөн элеваторын схемд нөлөөлнө (одоо элеваторгүй)." : `Хошуу элэгдсэн: d_c эф ${nf(r.dcEff, 1)} мм, u = ${nf(r.u, 2)} (тооцоо 2.2) — G₁ ${nf(r.G1 * 3.6, 2)} т/ц өсөж θ₁ ${nf(r.th1, 1)} °C. Хошууг солих.`, sensor: `Гадна мэдрэгч ${nf(r.toS, 0)} °C заана (бодит ${r.to} °C) — контроллер θ₁* ${nf(r.sp, 1)} °C гэж бага тохируулж дутуу халаана. Мэдрэгчийг шалгах/сүүдэрт байрлуулах.`, stuck: `Хавхлага гацсан (40 %): удирдлага ажиллахгүй, G₁ ${nf(r.G1 * 3.6, 2)} т/ц.`, air: "Систем агаартсан: радиаторын дээд хэсэг хүйтэн, Q −30 % — Маевскийн краноор агаар гаргах." }[f];
        X.result(`<b>Оношилгоо:</b> ${msg} Одоо t_д = ${nf(r.ti, 1)} °C, θ₁/θ₂ = ${nf(r.th1, 1)}/${nf(r.th2, 1)} °C, τ₂ = ${nf(r.t2n, 1)} °C (график ${nf(tGraph(r.to, +X.p.sch).t2, 1)} °C)${r.t2n > tGraph(r.to, +X.p.sch).t2 + 3 ? " — буцах ус хэт халуун (торгууль)!" : ""}.`); if (f !== "none") X.step(6); }
      setChart(); dirty = true;
    },
    tick(dt) {
      const r = solve(); tsim += dt; tinD += (r.ti - tinD) * Math.min(1, dt / 3); th1 = r.th1;
      if (Math.floor(tsim * 2) !== Math.floor((tsim - dt) * 2)) { hist.push([+tsim.toFixed(1), tinD, r.th1, r.t2n]); if (hist.length > 240) hist.shift(); if (X.p.gv === "trend") setChart(); }
      const sp = 0.6 + r.G1 / 1.5; pS.set(true, sp); pB.set(true, 0.6 + r.Gs / 4); pR.set(true, sp); [pS, pB, pR].forEach((p) => p.tick(dt));
      mb.shaft.rotation.x += dt * 25; cm.shaft.rotation.x += dt * 25; cvStem.position.y = 0.45 + 0.25 * r.k;
      if (gT(dt) || dirty) { dirty = false; vis();
        sM.color.copy(X.col(tcol(r.t1))); rM.color.copy(X.col(tcol(r.t2n))); bsM.color.copy(X.col(tcol(r.th1))); brM.color.copy(X.col(tcol(r.th2))); radM.color.copy(X.col(tcol((r.th1 + r.th2) / 2)));
        gauges[0].set(r.t1 / 160); gauges[1].set(r.t2n / 160); gauges[2].set(r.th1 / 160); gauges[3].set(r.th2 / 160);
        hmS.set([`${nf(r.Q / 1e3 * (1 + 0.005 * R.g()), 0)} кВт`, `${nf(r.Gnet * 3.6, 2)} т/ц`]); drawCtl(r);
        setL(thermo, `Өрөө: ${nf(tinD, 1)} °C${tinD > 23 ? " — хэт халуун" : tinD < 18 ? " — хүйтэн" : ""}`);
        setL(lbI, `${{ elev: `Элеватор u = ${nf(r.u, 2)}, ΔH ${nf(r.H, 0)}/${nf(r.Hreq, 0)} м`, pump: `Холих насос u = ${nf(r.u, 2)}`, indep: "Хамааралгүй (ДС)" }[X.p.conn]} · хавхлага ${nf(r.k * 100, 0)} %`); setChart(); }
    },
    read() {
      const r = solve();
      return [["τ₁ / τ₂ (сүлжээ)", `${nf(r.t1, 1)} / ${nf(r.t2n, 1)} °C`], ["θ₁ / θ₂ (барилга)", `${nf(r.th1, 1)} / ${nf(r.th2, 1)} °C`], ["θ₁ зорилт (муруй)", nf(r.sp, 1), "°C"], ["Дотор t_д", nf(tinD, 1), "°C"],
        ["Q барилга", nf(r.Q / 1e3, 0), "кВт"], ["G сүлжээ (халаалт + ХУ)", `${nf(r.G1 * 3.6, 2)} + ${nf(r.Ghw * 3.6, 2)} т/ц`], ["G барилгын хэлхээ", nf(r.Gs * 3.6, 2), "т/ц"], ["Холих коэф. u", X.p.conn === "indep" ? "—" : nf(r.u, 2)],
        ["ΔH байгаа / шаардлагатай", `${nf(r.H, 1)} / ${nf(r.Hreq, 1)} м`], ["Хавхлагын нээлт", nf(r.k * 100, 0), "%"], ["ХУ I шатны дулаан", nf(r.Q1 / 1e3, 0), "кВт"], ["Сүлжээний Δτ", nf(r.t1 - r.t2n, 1), "К"]];
    },
    snap: () => ({ tinD }),
    load(s) { if (!s) return; tinD = fin(+s.tinD, 20); vis(); setChart(); dirty = true; },
  };
  [elev, mpump, phx, cpump, room, cab].forEach(shadow);
  return I;
};

/* ============ hyd — гидравлик тооцоо: пьезометрийн график, R ба диаметр, хязгаарууд, статик горим, дарах насосны станц ============ */
ME.hyd = (X) => {
  const R = rng(6606), gT = gate(5), VS = 20;   // босоо масштаб: 1 нэгж = 20 м
  const N = [
    { n: "Х1", f: 0.15, q: 0.22, fl: 9 }, { n: "Х2", f: 0.3, q: 0.15, fl: 5 }, { n: "Х3", f: 0.47, q: 0.2, fl: 16 },
    { n: "Х4", f: 0.63, q: 0.18, fl: 12 }, { n: "Х5", f: 0.8, q: 0.12, fl: 9 }, { n: "Х6", f: 1.0, q: 0.13, fl: 5 },
  ];
  const XB = 0.55;   // дарах станцын байрлал (L-ийн хэсэг)
  let stat = false, dirty = true, terrDirty = true;
  const zOf = (u) => X.p.prof === "rise" ? 42 * u : X.p.prof === "hill" ? 34 * Math.sin(Math.PI * Math.min(u * 1.25, 1)) + 6 * u : 0;   // газрын түвшин, м (эх үүсвэрээс)
  const hB = (n) => n.fl * 3 + 2;
  function solve() {
    const L = +X.p.Lm * 1000, G = +X.p.G / 3.6, t1 = +X.p.t1, rho = WP.rho(110), Hp = +X.p.Hp, Hr0 = +X.p.Hr, Hs0 = Hr0 + Hp - 15, bst = X.p.bst, Hb = +X.p.Hb;
    let hs = Hs0, hr = Hr0, x0 = 0; const seg = [], nodes = [], ps = [[0, Hs0]], pr = [[0, Hr0]];
    N.forEach((n, k) => {
      const Gk = G * N.slice(k).reduce((a, b) => a + b.q, 0), p = dnFor(Gk, 110, +X.p.Rt), h = hydro(Gk, p.d, 110), x1 = n.f * L, Ls = x1 - x0, dH = h.R * Ls * 1.3 / (rho * GR);
      if (bst !== "off" && x0 < XB * L && x1 >= XB * L) { const u = (XB * L - x0) / Ls, a = hs - dH * u, b = hr + dH * u; ps.push([XB * L / 1000, a]); pr.push([XB * L / 1000, b]);
        if (bst === "sup") { hs += Hb; ps.push([XB * L / 1000, a + Hb]); pr.push([XB * L / 1000, b]); } else { hr -= Hb; pr.push([XB * L / 1000, b - Hb]); ps.push([XB * L / 1000, a]); } }
      hs -= dH; hr += dH; seg.push({ k, L: Ls, G: Gk, dn: p.dn, v: h.v, R: h.R, dH, Hs: hs, Hr: hr }); ps.push([x1 / 1000, hs]); pr.push([x1 / 1000, hr]);
      const z = zOf(n.f), hh = hB(n), dHc = hs - hr, pS = hs - z, pR = hr - z, bad = [];
      if (dHc < 15) bad.push("ΔH < 15 м"); if (pR < hh + 5) bad.push("буцах < h+5 (хоосорно)"); if (pR > 60) bad.push("буцах > 60 м (радиатор)"); if (pS < WP.hs(t1) + 5) bad.push("буцалт!"); if (pS > 160) bad.push("> 1.6 МПа"); if (pR < 5) bad.push("вакуум");
      const S = +X.p.S, sbad = []; if (S - z < hh + 5) sbad.push("статик < h+5"); if (S - z > 60) sbad.push("статик > 60 м");
      nodes.push({ n, z, h: hh, Hs: hs, Hr: hr, dH: dHc, pS, pR, bad, sbad, x: x1 / 1000 }); x0 = x1;
    });
    // эх үүсвэр ба дарах станцын сорох талын хамгийн бага даралт
    const minP = Math.min(Hr0, ...pr.map(([x, H]) => H - zOf(x * 1000 / L)));
    return { L, G, t1, Hs0, Hr0, seg, nodes, ps, pr, minP, hsat: WP.hs(t1), S: +X.p.S };
  }
  /* ---------------- 3D: газрын профиль, хоолой, пьезометр хоолойнууд ---------------- */
  const xm = (km) => -6.4 + 12.8 * km / +X.p.Lm, ym = (z) => 0.15 + z / VS;
  const terrM = own(X, "#a3825a", { r: 0.95 }); let terr = null, pipeS = null, pipeR = null;
  const plant = chp(X, 0.36); X.add(plant.g, -7.3, 0, -0.6); X.tag(plant.g.children[0], "ДЦС: сүлжээний ба нэмэлт тэжээлийн насос (H_буцах, H_нас)");
  const supM = own(X, "#dc2626", { r: 0.45 }), retM = own(X, "#2563eb", { r: 0.45 });
  const glassM = own(X, "#e0f2fe", { op: 0.22, r: 0.05 }), colS = X.mat("#ef4444", { r: 0.3 }), colR = X.mat("#3b82f6", { r: 0.3 });
  const tubes = [-1, 0, 1, 2, 3, 4, 5].map((i) => { const g = new T.Group(); X.g.add(g);
    const gS = X.cyl(0.075, 0.075, 7.2, glassM, { seg: 14 }); gS.position.z = 0.75; g.add(gS); const gR = X.cyl(0.075, 0.075, 7.2, glassM, { seg: 14 }); gR.position.z = 1.2; g.add(gR);
    const cS = X.cyl(0.055, 0.055, 1, colS, { seg: 12 }); cS.position.z = 0.75; g.add(cS); const cR = X.cyl(0.055, 0.055, 1, colR, { seg: 12 }); cR.position.z = 1.2; g.add(cR);
    X.tag(gS, "Пьезометр: усны баганын өндөр = даралтын напор p/(ρg)"); return { g, cS, cR, gS }; });
  const mkLine = (hex) => { const P = new Float32Array(16 * 3), geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(P, 3)); const l = new T.Line(geo, new T.LineBasicMaterial({ color: X.col(hex) })); l.frustumCulled = false; X.g.add(l); return { l, P, geo }; };
  const lS = mkLine("#b91c1c"), lR = mkLine("#1d4ed8"), lSt = mkLine("#16a34a");
  const blds = N.map((n) => { const hs = house(X, 0.8, hB(n) / VS, 0.7, { floors: n.fl }); X.g.add(hs.g); X.tag(hs.body, `${n.n}: ${n.fl} давхар (h = ${hB(n)} м), ачааллын ${n.q * 100} %`); return { hs, lb: X.label("", [0, 0, 0]) }; });
  const booster = new T.Group(); X.g.add(booster); const bh = X.box(0.9, 0.55, 0.7, "#d6d3d1"); booster.add(bh); const bm = motorBody(X, 0.12, 0.3, "#16a34a"); bm.g.position.set(0, 0.55, 0); booster.add(bm.g); X.tag(bh, "Дарах насосны станц (ДНС)");
  const lbSrc = X.label("", [-6.6, 7.6, 1.0]);
  function terrain() {
    terrDirty = false; [terr, pipeS, pipeR].forEach((m) => { if (m) { X.g.remove(m); m.geometry.dispose(); } });
    const sh = new T.Shape(), n = 48, L = +X.p.Lm; sh.moveTo(xm(0) - 1, 0); sh.lineTo(xm(0) - 1, ym(0));
    for (let i = 0; i <= n; i++) sh.lineTo(xm(L * i / n), ym(zOf(i / n))); sh.lineTo(xm(L) + 0.6, ym(zOf(1))); sh.lineTo(xm(L) + 0.6, 0); sh.closePath();
    const geo = new T.ExtrudeGeometry(sh, { depth: 3.6, bevelEnabled: false }); geo.translate(0, 0, -2.2); terr = new T.Mesh(geo, terrM); terr.receiveShadow = true; X.g.add(terr); X.tag(terr, "Газрын профиль (босоо масштаб 1:20 м)");
    const ptsS = [], ptsR = []; for (let i = 0; i <= n; i++) { const x = xm(L * i / n), y = ym(zOf(i / n)) + 0.07; ptsS.push([x, y, 0.75]); ptsR.push([x, y, 1.2]); }
    pipeS = X.tube(ptsS, 0.06, supM, { seg: 96 }); pipeR = X.tube(ptsR, 0.06, retM, { seg: 96 }); X.g.add(pipeS, pipeR); X.tag(pipeS, "Нийлүүлэх шугам"); X.tag(pipeR, "Буцах шугам");
    N.forEach((nd, i) => { const z = zOf(nd.f); blds[i].hs.g.position.set(xm(nd.f * L), ym(z) - 0.02, -0.9); });
    tubes.forEach((t, i) => { const f = i ? N[i - 1].f : 0; t.g.position.set(xm(f * L) + (i ? 0.45 : 0.6), ym(zOf(f)) + 0.07, 0); });
    booster.position.set(xm(XB * L), ym(zOf(XB)), 1.0);
  }
  function lines(s) {
    const L = +X.p.Lm, set = (o, arr) => { for (let i = 0; i < 16; i++) { const p = arr[Math.min(i, arr.length - 1)]; o.P[i * 3] = p[0]; o.P[i * 3 + 1] = p[1]; o.P[i * 3 + 2] = p[2]; } o.geo.attributes.position.needsUpdate = true; };
    const toP = (a, z) => a.map(([x, H]) => [xm(x), ym(stat ? s.S : H), z]);
    set(lS, toP(s.ps, 0.75)); set(lR, toP(s.pr, 1.2)); set(lSt, [[xm(0) - 0.6, ym(s.S), 1.45], [xm(L) + 0.4, ym(s.S), 1.45]]); lSt.l.visible = stat;
    tubes.forEach((t, i) => { const f = i ? N[i - 1].f : 0, z = zOf(f), Hs = stat ? s.S : i ? s.nodes[i - 1].Hs : s.Hs0, Hr = stat ? s.S : i ? s.nodes[i - 1].Hr : s.Hr0;
      const hS = Math.max(0.01, (Hs - z) / VS), hR = Math.max(0.01, (Hr - z) / VS); t.cS.scale.y = Math.min(hS, 7.2); t.cR.scale.y = Math.min(hR, 7.2); });
  }
  function setChart() {
    const s = solve(), L = +X.p.Lm, gv = X.p.gv;
    if (gv === "R") { X.chartCfg({ x: "Хэсэг (DN)", y: "R, Па/м", type: "bar", series: [], lines: [{ y: +X.p.Rt, n: `R_зорилт ${X.p.Rt}`, c: "#dc2626" }], xr: null, yr: null }); X.bars(s.seg.map((g) => [`${g.k + 1} DN${g.dn}`, +g.R.toFixed(1), g.R > +X.p.Rt * 1.05 ? "#dc2626" : "#2563eb"])); return; }
    if (gv === "dp") { X.chartCfg({ x: "Хэрэглэгч", y: "ΔH = H_н − H_б, м", type: "bar", series: [], lines: [{ y: 15, n: "шаардлага 15 м (элеватор)", c: "#dc2626" }], xr: null, yr: null }); X.bars(s.nodes.map((n) => [n.n.n, +n.dH.toFixed(1), n.dH < 15 ? "#dc2626" : "#16a34a"])); return; }
    const gr = [], bl = [], boil = [], lim = [];
    for (let i = 0; i <= 40; i++) { const u = i / 40, x = u * L, z = zOf(u); gr.push([x, z]); boil.push([x, z + s.hsat + 5]); lim.push([x, z + 60]); }
    N.forEach((n) => { const x = n.f * L, z = zOf(n.f), w = L * 0.012; bl.push([x - w, z], [x - w, z + hB(n)], [x + w, z + hB(n)], [x + w, z]); });
    X.chartCfg({ x: "Эх үүсвэрээс зай, км", y: "Пьезометрийн напор H, м (эх үүсвэрийн газраас)", type: "line", series: sers([["Газар", "#a16207"], ["Барилга", "#78716c"], ["H нийлүүлэх", "#dc2626"], ["H буцах", "#2563eb"], ["Статик S", "#16a34a"], ["Буцалтын хязгаар", "#f59e0b"], ["z + 60 м", "#7c3aed"]]), lines: [], xr: [0, L], yr: [0, Math.max(s.Hs0, s.S, ...s.ps.map((p) => p[1])) + 20] }); X.bars(null);
    X.plotSet(0, gr); X.plotSet(1, bl); X.plotSet(2, s.ps); X.plotSet(3, s.pr); X.plotSet(4, [[0, s.S], [L, s.S]]); X.plotSet(5, boil); X.plotSet(6, lim);
  }
  const I = {
    title: "Гидравлик тооцоо: пьезометрийн график, хувийн даралтын уналт R ба диаметр, даралтын хязгаар, статик горим, дарах насосны станц",
    goal: "Дулааны сүлжээний <b>пьезометрийн график</b>-ийг газрын профиль, барилгын өндөртэй хамт байгуулж нийлүүлэх ба буцах шугамын напорыг пьезометрээр хэмжих; <b>хувийн даралтын уналт R</b>-ээр <b>диаметр сонгох</b>; буцах шугамын даралт (барилгыг дүүргэх h + 5 м, радиатор ≤ 60 м), <b>буцалт</b>, вакуум, хэрэглэгчийн <b>ΔH</b> шаардлагыг шалгах; насос зогсох <b>статик горим</b>, <b>дарах насосны станц</b> нэмэх, буцах шугамын напор (нэмэлт тэжээл)-ыг оновчлох.",
    kit: ["Сүлжээний гол шугам (6 хэрэглэгч), газрын профиль (тэгш / өгсүүр / толгод)", "Пьезометр (шилэн багана) зангилаа бүрт, манометр", "Сүлжээний ба нэмэлт тэжээлийн насос, дарах насосны станц", "Хоолойн сонголтын хүснэгт (ГОСТ 10704, k_э = 0.5 мм)"],
    theory: "<p><b>Пьезометрийн напор:</b> H = z + p/(ρg) — газрын түвшнээс дээших усны баганы өндөр. Шугамын дагуу H<sub>н</sub>(x) = H<sub>н0</sub> − ΣR·L·(1+α)/(ρg), H<sub>б</sub>(x) = H<sub>б0</sub> + Σ…; хэрэглэгчийн ΔH = H<sub>н</sub> − H<sub>б</sub> ≥ 15 м (элеватор), 8–10 м (ИТП).</p>" +
      "<p><b>R ба диаметр:</b> R = λ·ρv²/(2d), Альтшуль λ = 0.11(k<sub>э</sub>/d + 68/Re)<sup>0.25</sup>; гол шугамд R ≈ 30–80 Па/м — R ихсэх тусам диаметр, хөрөнгө оруулалт буурч насосны зардал өснө.</p>" +
      "<p><b>Хязгаарууд:</b> (1) буцах: p<sub>б</sub> ≥ h<sub>барилга</sub> + 3–5 м (дээд давхарт ус хүрэх), p<sub>б</sub> ≤ 60 м (ширэм радиатор 0.6 МПа); (2) нийлүүлэх: p<sub>н</sub> ≥ p<sub>ханасан</sub>(τ<sub>1</sub>)/(ρg) + 5 м (150 °C → ≈ 42 + 5 м), ≤ 160 м (PN16); (3) аль ч цэгт ≥ 5 м (вакуум, кавитаци). <b>Статик напор</b> S (насос зогсоход нэмэлт тэжээлийн насос барина): бүх барилгыг дүүргэж, 60 м-ээс хэтрэхгүй байх. Өндөр газарт <b>ДНС</b>: нийлүүлэх дээр — ΔH нэмнэ, буцах дээр — буцах даралтыг бууруулна.</p>",
    safety: "Пьезометрийн хэмжилтэд халуун ус (≥ 100 °C) — шилэн баганыг хамгаалалтын хаалттай, гараар хүрэхгүй; насос зогсоох/асаахдаа хаалтыг аажим ажиллуулж гидравлик цохилтоос сэргийлэх; статик горимд буцалтын эрсдэл (халуун ус, бага даралт).",
    steps: ["R_зорилтоор хэсэг бүрийн диаметрийг сонгож гидравлик тооцоо хийнэ", "Пьезометрийн графикийг байгуулж хэрэглэгч бүрийн ΔH-ыг шалгана", "Буцах, нийлүүлэх шугамын даралтын хязгаарыг шалгана", "Буцах напорыг (H_б0) оновчлон тохируулна", "Өгсүүр газарт дарах насосны станц нэмж үр дүнг харьцуулна", "Насос зогсоох — статик горимыг шалгана"],
    params: [
      { k: "G", n: "Сүлжээний зарцуулалт", u: "т/ц", min: 300, max: 3000, step: 50, v: 1500 },
      { k: "Lm", n: "Гол шугамын урт", u: "км", min: 2, max: 10, step: 0.5, v: 6 },
      { k: "Rt", n: "Диаметр сонгох R", u: "Па/м", min: 20, max: 200, step: 5, v: 50 },
      { k: "prof", n: "Газрын профиль", opts: [["flat", "Тэгш"], ["rise", "Өгсүүр (+42 м)"], ["hill", "Толгод (+34 м)"]], v: "rise" },
      { k: "Hr", n: "Буцах напор эх үүсвэрт H_б0", u: "м", min: 10, max: 90, step: 1, v: 40 },
      { k: "Hp", n: "Сүлжээний насосны напор", u: "м", min: 40, max: 160, step: 2, v: 120 },
      { k: "t1", n: "Нийлүүлэх τ₁", u: "°C", min: 95, max: 150, step: 5, v: 150 },
      { k: "bst", n: "Дарах насосны станц", opts: [["off", "Байхгүй"], ["sup", "Нийлүүлэх шугам дээр"], ["ret", "Буцах шугам дээр"]], v: "off" },
      { k: "Hb", n: "ДНС-ын напор", u: "м", min: 5, max: 60, step: 1, v: 25 },
      { k: "S", n: "Статик напор S", u: "м", min: 20, max: 100, step: 1, v: 55 },
      { k: "gv", n: "График", opts: [["piezo", "Пьезометрийн график"], ["R", "Хувийн уналт R хэсгээр"], ["dp", "Хэрэглэгчийн ΔH"]], v: "piezo" },
    ],
    actions: [{ k: "calc", n: "Гидравлик тооцоо", icon: "list", pri: true }, { k: "meas", n: "Пьезометр унших", icon: "search" }, { k: "opt", n: "H_б0 оновчлох", icon: "target" }, { k: "stop", n: "Насос зогсоох (статик)", icon: "pause" }, { k: "check", n: "Хязгаар шалгах", icon: "check" }],
    chart: { x: "Эх үүсвэрээс зай, км", y: "H, м", type: "line", series: [{ n: "Газар" }] },
    cols: ["Цэг", "x, км", "DN", "G, т/ц", "R, Па/м", "H_н, м", "H_б, м", "ΔH, м", "p_б − h, м", "Дүгнэлт"],
    view: { pos: [0.2, 5.6, 15.2], target: [0.2, 2.6, 0] },
    reset() { stat = false; X.act("stop", { on: false }); X.result(null); terrDirty = true; setChart(); dirty = true; },
    onParam(k) { if (k === "prof" || k === "Lm") terrDirty = true; if (k === "bst" && X.p.bst !== "off") X.step(4); if (k === "Rt") X.step(0); setChart(); dirty = true; },
    onAction(k) {
      const s = solve();
      if (k === "calc") { s.seg.forEach((g) => X.row([`Хэсэг ${g.k + 1}`, nf(N[g.k].f * s.L / 1000, 2), g.dn, nf(g.G * 3.6, 0), nf(g.R, 1), nf(g.Hs, 1), nf(g.Hr, 1), nf(g.Hs - g.Hr, 1), "—", `v ${nf(g.v, 2)} м/с, ΔH_хэсэг ${nf(g.dH, 2)} м`])); X.step(0); }
      else if (k === "meas") { s.nodes.forEach((n) => X.row([n.n.n, nf(n.x, 2), "—", "—", "—", nf(n.Hs + 0.3 * R.g(), 1), nf(n.Hr + 0.3 * R.g(), 1), nf(n.dH, 1), nf(n.pR - n.h, 1), n.bad.length ? n.bad.join("; ") : "хэвийн"])); X.step(1); }
      else if (k === "opt") { let lo = -Infinity, hi = Infinity; s.nodes.forEach((n) => { const acc = n.Hr - s.Hr0; lo = Math.max(lo, n.z + n.h + 5 - acc, n.z + 5 - acc); hi = Math.min(hi, n.z + 60 - acc); });
        if (lo <= hi) { const v = clamp(Math.round((lo + Math.min(hi, lo + 10)) / 2), 10, 90); X.setParam("Hr", v); X.note(`H_б0-ийн зөвшөөрөгдөх муж ${nf(lo, 1)} … ${nf(hi, 1)} м → ${v} м сонгов (доод хязгаарт ойр — нийлүүлэхэд илүү напор үлдэнэ).`); }
        else X.note(`Буцах шугамын бүх хязгаарыг нэг H_б0-оор хангах боломжгүй (${nf(lo, 1)} > ${nf(hi, 1)} м) — өндөр газрын бүсийг хамааралгүй (ДС) холболттой болгох эсвэл буцах шугам дээр ДНС/даралт бууруулагч хэрэгтэй.`, true); X.step(3); }
      else if (k === "stop") { stat = !stat; X.act("stop", { on: stat }); const bad = s.nodes.filter((n) => n.sbad.length); X.note(stat ? `Статик горим S = ${s.S} м: ${bad.length ? bad.map((n) => `${n.n.n} — ${n.sbad.join(", ")}`).join("; ") : "бүх барилга дүүрэн, 60 м-ээс хэтрэхгүй ✔"}` : "Насос ажиллав — динамик горим.", bad.length > 0); X.step(5); }
      else if (k === "check") { const bad = s.nodes.filter((n) => n.bad.length); s.nodes.forEach((n) => X.row([n.n.n, nf(n.x, 2), "—", "—", "—", nf(n.Hs, 1), nf(n.Hr, 1), nf(n.dH, 1), nf(n.pR - n.h, 1), n.bad.length ? "✖ " + n.bad.join("; ") : "✔"]));
        X.result(`<b>Шалгалт:</b> ${bad.length ? `${bad.length} цэгт зөрчил — ${bad.map((n) => `${n.n.n}: ${n.bad.join(", ")}`).join("; ")}.` : "бүх хэрэглэгчийн даралт хэвийн ✔."} Буцалтын хязгаар p_н ≥ ${nf(s.hsat + 5, 1)} м (τ₁ ${s.t1} °C); хамгийн бага даралт ${nf(s.minP, 1)} м${s.minP < 5 ? " — вакуум/кавитацийн эрсдэл!" : ""}. Эх үүсвэрт H_н0 = ${nf(s.Hs0, 1)}, H_б0 = ${s.Hr0} м.`); X.step(2); }
      setChart(); dirty = true;
    },
    tick(dt) {
      plant.tick(dt); if (terrDirty) terrain();
      if (gT(dt) || dirty) { dirty = false; const s = solve(); lines(s); booster.visible = X.p.bst !== "off"; bm.shaft.rotation.x += 0.3;
        s.nodes.forEach((n, i) => { const b = blds[i]; b.lb.pos = [xm(n.x), ym(n.z) + n.h / VS + 0.5, -0.9]; const bad = stat ? n.sbad : n.bad; setL(b.lb, `${n.n.n} ΔH ${nf(n.dH, 0)} м${bad.length ? " ⚠" : ""}`); b.hs.tint(bad.length ? "#fecaca" : "#ffffff"); });
        setL(lbSrc, stat ? `СТАТИК S = ${X.p.S} м` : `H_н0 ${nf(s.Hs0, 0)} м · H_б0 ${X.p.Hr} м`); }
    },
    read() {
      const s = solve(), e = s.nodes[5], worst = s.nodes.reduce((a, n) => (n.dH < a.dH ? n : a));
      return [["H_н0 / H_б0 (эх үүсвэр)", `${nf(s.Hs0, 1)} / ${s.Hr0} м`], ["Гол шугамын DN", s.seg.map((g) => g.dn).join("→")], ["R (1-р хэсэг)", nf(s.seg[0].R, 1), "Па/м"], ["v (1-р хэсэг)", nf(s.seg[0].v, 2), "м/с"],
        ["Нийт ΔH алдагдал (нэг шугам)", nf(s.seg.reduce((a, g) => a + g.dH, 0), 1), "м"], ["Төгсгөлийн ΔH (Х6)", nf(e.dH, 1), "м"], ["Хамгийн бага ΔH", `${worst.n.n} ${nf(worst.dH, 1)} м`], ["Буцалтын хязгаар p_н,min", nf(s.hsat + 5, 1), "м"],
        ["Хамгийн бага даралт", nf(s.minP, 1), "м"], ["Зөрчилтэй цэг", s.nodes.filter((n) => (stat ? n.sbad : n.bad).length).length], ["Горим", stat ? "статик (насос зогссон)" : "динамик"]];
    },
    snap: () => ({ stat }),
    load(s) { if (!s) return; stat = !!s.stat; X.act("stop", { on: stat }); terrDirty = true; setChart(); dirty = true; },
  };
  return I;
};

/* ============ pump — сүлжээний насосны станц: зэрэгцээ/цуваа, давтамж, Δp удирдлага, NPSH (халуун ус), туслах төхөөрөмж ============ */
ME.pump = (X) => {
  const R = rng(7707), gT = gate(5), QD = 800, HD = 100, H0 = 122, A = (H0 - HD) / QD ** 2, ETA = 0.82, NPD = 10;   // СЭ 800-100 маягийн насос
  const QS = 1500, DPC = 25, SN = (90 - DPC) / QS ** 2;                                                                // сүлжээ: 1500 м³/ц-д 90 м
  const BINS = [[1.0, 350], [0.9, 650], [0.8, 900], [0.7, 1100], [0.6, 1150], [0.5, 950], [0.4, 732], [0.3, 2928]];   // ачаалал × цаг/жил (УБ, автоматжсан ИТП)
  let pin = 3, mk = true, hist = [], tsim = 0, dirty = true, cavT = 0;
  const nOn = () => +X.p.n, ser = () => X.p.arr === "ser";
  const Hp = (Q, s, n = nOn(), sr = ser()) => sr ? n * (H0 * s * s - A * Q * Q) : H0 * s * s - A * (Q / n) ** 2;
  const Hreq = (Q) => SN * Q * Q + DPC;
  const eta = (q, s) => { const x = q / (QD * Math.max(s, 0.05)); return Math.max(0.05, ETA * (2 * x - x * x)); };
  const npshR = (q, s) => NPD * s * s * (0.4 + 0.6 * (q / (QD * Math.max(s, 0.05))) ** 2);
  function op(load = +X.p.load / 100, ctl = X.p.ctl) {
    const n = nOn(), sr = ser(), Qd = load * QS, wear = X.p.flt === "wear" ? 0.9 : 1;
    const Hpw = (Q, s) => Hp(Q, s * Math.sqrt(wear), n, sr);
    let s = ctl === "fixed" ? +X.p.spd / 100 : 1, Hset = null;
    if (ctl === "constp") Hset = 90; else if (ctl === "propp") Hset = 90 * (0.45 + 0.55 * load); else if (ctl === "remote") Hset = Hreq(Qd) + 2;
    if (Hset != null) { const per = sr ? Hset / n : Hset, q = sr ? Qd : Qd / n; s = clamp(Math.sqrt((per + A * q * q) / (H0 * wear)), 0.3, 1); }
    let Q = Qd, H = Hpw(Qd, s), deficit = false;
    if (H < Hreq(Qd)) { deficit = true; Q = bisect((q) => Hpw(q, s) - Hreq(q), 0, Qd, 40); H = Hreq(Q); }
    const q = sr ? Q : Q / n, e = eta(q, s * Math.sqrt(wear)), vfd = ctl !== "fixed" || s < 0.999 ? 0.97 : 1, rho = WP.rho(+X.p.tw);
    const P = rho * GR * (Q / 3600) * H / (e * 0.95 * vfd) / 1000, thr = Math.max(0, H - Hreq(Q));
    const hm = (X.p.flt === "mud" ? 6 : 0.5) * (Q / QS) ** 2, NPa = ((pin * 1e5 + 101325) - WP.ps(+X.p.tw) * 1000) / (rho * GR) - hm, NPr = npshR(sr ? Q : q, s);
    return { n, sr, Qd, Q, H, s, e, P, thr, deficit, Hset, NPa, NPr, hm, cav: NPa < 1.1 * NPr, Pthr: rho * GR * (Q / 3600) * thr / (e * 0.95) / 1000 };
  }
  function annual(ctl) { let E = 0; BINS.forEach(([l, h]) => { E += op(l, ctl).P * h; }); return E; }
  /* ---------------- 3D: насосны танхим ---------------- */
  X.add(X.box(15.6, 0.06, 6.6, "#9ca3af", { r: 0.95 }), 0, -0.06, 0); X.add(X.box(15.6, 4.4, 0.16, "#e2e8f0", { r: 0.9 }), 0, 0, -3.25);
  const suM = own(X, "#2563eb", { r: 0.45, m: 0.3 }), diM = own(X, "#dc2626", { r: 0.45, m: 0.3 });
  X.tag(pipeRun(X, X.g, [[-7.6, 0.75, -2.2], [3.6, 0.75, -2.2]], 0.2, suM)[0], "Сорох коллектор"); X.tag(pipeRun(X, X.g, [[-3.6, 2.4, -2.2], [7.6, 2.4, -2.2]], 0.2, diM)[0], "Шахах коллектор");
  const units = [-2.4, 0.2, 2.8].map((x, i) => {
    const g = new T.Group(); X.add(g, x, 0, 0.2);
    g.add(X.box(2.4, 0.3, 1.1, "#475569", { m: 0.3 }));
    const vol = X.cyl(0.55, 0.55, 0.5, "#1e40af", { m: 0.4, seg: 28 }); vol.rotation.x = Math.PI / 2; vol.position.set(0.7, 0.85, 0); g.add(vol); X.tag(vol, `Н${i + 1}: сүлжээний насос (Q = 800 м³/ц, H = 100 м, η = 82 %)`);
    const imp = new T.Group(); imp.position.set(0.7, 0.85, 0.26); g.add(imp); for (let k = 0; k < 6; k++) { const b = X.box(0.06, 0.42, 0.03, "#cbd5e1", { m: 0.6 }); b.rotation.z = k * TAU / 6; imp.add(b); }
    const m = motorBody(X, 0.38, 1.0, "#2f6f9f"); m.g.rotation.y = Math.PI; m.g.position.set(-0.25, 0.3, 0); g.add(m.g);
    const lp = lamp(X, "#22c55e", 0.07); lp.g.position.set(-0.7, 1.3, 0.4); g.add(lp.g);
    pipeRun(X, g, [[0.7, 0.85, -0.25], [0.7, 0.85, -0.8], [0.7, 0.75, -2.4]], 0.14, suM); pipeRun(X, g, [[0.7, 1.4, 0], [0.7, 2.4, 0], [0.7, 2.4, -2.4]], 0.13, diM);
    const ck = X.box(0.34, 0.34, 0.34, "#334155"); ck.position.set(0.7, 1.9, 0); g.add(ck); X.tag(ck, "Буцахгүй хавхлага + хаалт");
    const bub = pulses(X, [[0.7, 0.85, -2.3], [0.7, 0.85, -0.3], [0.7, 0.85, 0.1]], 16, 0.05, "#f8fafc"); g.add(bub.mesh);
    return { g, imp, m, lp, bub, x };
  });
  const mud = X.cyl(0.45, 0.45, 1.6, "#64748b", { m: 0.5, seg: 24 }); X.add(mud, -5.6, 0, -2.2); X.tag(mud, "Шавар баригч (грязевик) — ΔP ихсэх нь бөглөрлийн шинж");
  const exv = X.sphere(0.55, "#dc2626", { seg: 20 }); exv.scale.y = 1.5; X.add(exv, 5.2, 0.85, -1.4); X.tag(exv, "Тэлэлтийн сав (мембрант) — статик даралтыг тогтворжуулна");
  const mku = motorBody(X, 0.16, 0.4, "#16a34a"); X.add(mku.g, 6.2, 0, -1.0); X.tag(mku.box, "Нэмэлт тэжээлийн насос (подпитка), химийн цэвэршүүлсэн ус");
  pipeRun(X, X.g, [[6.2, 0.3, -1.0], [6.2, 0.75, -2.2]], 0.05, suM);
  const vfd = cabinet(X, 1.4, 2.1, 0.5, "#e5e7eb", { doors: 2 }); X.add(vfd, -6.6, 0, 0.8); vfd.rotation.y = Math.PI / 2; X.tag(vfd, "Давтамж хувиргагч (VFD) ба удирдлагын шүүгээ");
  const vS = X.screen(0.5, 0.32, { px: 256, bg: "#0b1220", fg: "#fbbf24" }); vS.mesh.position.set(-6.34, 1.5, 0.8); vS.mesh.rotation.y = Math.PI / 2; X.g.add(vS.mesh);
  const gS = meter(X, "p_сорох бар", { scale: [0, 10] }), gD = meter(X, "p_шахах бар", { scale: [0, 16] }); gS.g.position.set(-4.2, 1.6, -2.0); gD.g.position.set(-4.2, 3.4, -2.0); gS.g.scale.setScalar(0.7); gD.g.scale.setScalar(0.7); X.g.add(gS.g, gD.g);
  const hmi = board(X, 3.6, 2.1, { y: 1.9, px: 1024, bg: "#0b1220", legs: false }); X.add(hmi.g, 5.2, 0, -3.12); X.tag(hmi.scr.mesh, "HMI: H–Q, ажлын цэг, NPSH");
  const lb = X.label("", [0.2, 3.3, 0.4]);
  function drawHMI(o) {
    hmi.scr.set((c, W, H) => {
      txt(c, `${o.n} насос ${o.sr ? "цуваа" : "зэрэгцээ"} · ${{ fixed: "тогтмол хурд", constp: "тогтмол Δp", propp: "пропорциональ Δp", remote: "алсын Δp" }[X.p.ctl]} · n ${nf(o.s * 100, 0)} %`, 20, 30, { f: F(28, 800), c: "#e2e8f0" });
      const a = [], b = [], c2 = []; for (let Q = 0; Q <= 2600; Q += 50) { a.push([Q, Hp(Q, o.s)]); b.push([Q, Hreq(Q)]); c2.push([Q, Hp(Q, 1)]); }
      gplot(c, 8, 50, W * 0.64, H - 56, [{ pts: c2, c: "#475569", w: 2 }, { pts: a, c: "#60a5fa", w: 4 }, { pts: b, c: "#f59e0b", w: 4 }, { pts: [[o.Q, o.H]], c: "#f87171", dots: 10, line: false }], { fs: 20, dark: true, xl: "Q, м³/ц", yl: "H, м", xr: [0, 2600], yr: [0, o.sr ? 260 : 140] });
      const rows = [["Q", `${nf(o.Q, 0)} м³/ц`], ["H", `${nf(o.H, 1)} м`], ["η", `${nf(o.e * 100, 1)} %`], ["P", `${nf(o.P, 0)} кВт`], ["Хаалтад", `${nf(o.thr, 1)} м`], ["NPSHa/r", `${nf(o.NPa, 1)}/${nf(o.NPr, 1)}`]];
      rows.forEach(([k, v], i) => { txt(c, k, W * 0.67, 100 + i * 62, { f: F(24, 700), c: "#94a3b8" }); txt(c, v, W - 18, 100 + i * 62, { f: FM(28), c: i === 5 && o.cav ? "#fca5a5" : "#a7f3d0", a: "right" }); });
    });
  }
  function setChart() {
    const gv = X.p.gv, o = op();
    if (gv === "pw") { const ks = [["fixed", "Тогтмол хурд (хаалт)", "#dc2626"], ["constp", "Тогтмол Δp", "#f59e0b"], ["propp", "Пропорциональ Δp", "#2563eb"], ["remote", "Алсын Δp", "#16a34a"]];
      X.chartCfg({ x: "Ачаалал (зарцуулалт), % Q_т", y: "Цахилгаан чадал, кВт", type: "line", series: sers(ks.map((k) => [k[1], k[2]])), lines: [{ x: +X.p.load, n: "одоо", c: "#64748b" }], xr: [30, 110], yr: null }); X.bars(null);
      ks.forEach(([k], i) => { const p = []; for (let l = 30; l <= 110; l += 5) p.push([l, op(l / 100, k === "fixed" ? "fixed" : k).P]); X.plotSet(i, p); }); }
    else if (gv === "npsh") { X.chartCfg({ x: "Усны температур, °C", y: "NPSH, м", type: "line", series: sers([["NPSHa (p_сорох одоо)", "#2563eb"], ["1.1·NPSHr", "#dc2626"]]), lines: [{ x: +X.p.tw, n: "одоо", c: "#64748b" }], xr: [40, 160], yr: null }); X.bars(null);
      const a = [], b = []; for (let t = 40; t <= 160; t += 5) { const rho = WP.rho(t); a.push([t, (pin * 1e5 + 101325 - WP.ps(t) * 1000) / (rho * GR) - o.hm]); b.push([t, 1.1 * o.NPr]); } X.plotSet(0, a); X.plotSet(1, b); }
    else if (gv === "trend") { X.chartCfg({ x: "Хугацаа, с", y: "бар · м/10", type: "line", series: sers([["p_сорох, бар", "#2563eb"], ["H/10, м", "#dc2626"], ["NPSHa/10", "#16a34a"]]), lines: [], xr: null, yr: null }); X.bars(null);
      X.plotSet(0, hist.map((h) => [h[0], h[1]])); X.plotSet(1, hist.map((h) => [h[0], h[2] / 10])); X.plotSet(2, hist.map((h) => [h[0], h[3] / 10])); }
    else { const a = [], b = [], c = [], d = []; for (let Q = 0; Q <= 2600; Q += 50) { a.push([Q, Hp(Q, o.s)]); b.push([Q, Hreq(Q)]); c.push([Q, Hp(Q, 1, 1, false)]); d.push([Q, eta(o.sr ? Q : Q / o.n, o.s) * 100]); }
      X.chartCfg({ x: "Q, м³/ц", y: "H, м  ·  η, %", type: "line", series: sers([[`${o.n} насос, n ${nf(o.s * 100, 0)} %`, "#2563eb"], ["Сүлжээ H = S·Q² + Δp_хэр", "#f59e0b"], ["1 насос, 100 %", "#94a3b8"], ["η, %", "#16a34a"], ["Ажлын цэг", "#dc2626"]]), lines: o.Hset != null ? [{ y: o.Hset, n: "H_тохир", c: "#7c3aed" }] : [], xr: [0, 2600], yr: [0, o.sr ? 260 : 140] }); X.bars(null);
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c); X.plotSet(3, d); X.plotSet(4, [[o.Q, o.H], [o.Q + 8, o.H]]); }
  }
  const I = {
    title: "Сүлжээний насосны станц: зэрэгцээ/цуваа ажиллагаа, давтамж ба Δp удирдлага, NPSH ба кавитаци, жилийн цахилгааны зардал",
    goal: "ДЦС-ын <b>сүлжээний насосны станц</b>-ын 1–3 насосыг <b>зэрэгцээ ба цуваа</b> ажиллуулж ажлын цэгийг сүлжээний муруйтай олох; <b>давтамжийн удирдлага</b> (ойртолтын хууль) ба <b>тогтмол / пропорциональ / алсын Δp</b> удирдлагын цахилгаан зарцуулалт, хаалтад алдах напорыг харьцуулах; халуун усны <b>ханасан уурын даралт</b>-аас хамаарах <b>NPSH</b>, кавитацийн нөхцөлийг шалгах; шавар баригч, тэлэлтийн сав, нэмэлт тэжээлийн насосны үүргийг туршиж <b>жилийн цахилгааны зардал</b>-ыг тооцох.",
    kit: ["Сүлжээний насос 3 ш (СЭ 800-100 маягийн, 800 м³/ц, 100 м)", "Давтамж хувиргагч, удирдлагын контроллер, алсын Δp мэдрэгч", "Сорох/шахах коллектор, манометр, буцахгүй хавхлага", "Шавар баригч, тэлэлтийн сав, нэмэлт тэжээлийн насос", "Цахилгаан тоолуур"],
    theory: "<p><b>Насос:</b> H = H<sub>0</sub>·s² − a·q² (s = n/n<sub>н</sub>); <b>ойртолтын хууль:</b> Q ∝ s, H ∝ s², P ∝ s³. Зэрэгцээ: q = Q/N, цуваа: H = N·H<sub>1</sub>. <b>Сүлжээ:</b> H<sub>шаард</sub> = S·Q² + Δp<sub>хэр</sub> (хамгийн хол хэрэглэгчийн шаардлагатай зөрүү). Хэрэглэгчийн хавхлагууд зарцуулалтыг тодорхойлж, илүүдэл напор хаалтад алдагдана.</p>" +
      "<p><b>Удирдлага:</b> тогтмол Δp — H = const; пропорциональ — H = H<sub>т</sub>(0.45 + 0.55·Q/Q<sub>т</sub>); алсын Δp — хол хэрэглэгчийн Δp-г барина (H ≈ S·Q² + Δp<sub>хэр</sub>) — хамгийн хэмнэлттэй. P = ρgQH/(η<sub>н</sub>·η<sub>хөд</sub>·η<sub>VFD</sub>).</p>" +
      "<p><b>NPSH:</b> NPSH<sub>a</sub> = (p<sub>сорох</sub> + p<sub>атм</sub> − p<sub>s</sub>(t))/(ρg) − h<sub>шүүр</sub>; 150 °C-д p<sub>s</sub> ≈ 4.76 бар → халуун ус шахахад сорох даралт их байх ёстой (тиймээс сүлжээний насос <b>буцах шугам</b> дээр, 70 °C). Нөхцөл: NPSH<sub>a</sub> ≥ 1.1·NPSH<sub>r</sub>. Нэмэлт тэжээлийн насос + тэлэлтийн сав сорох (статик) даралтыг барина; шавар баригч бөглөрөхөд h<sub>шүүр</sub> өсч кавитаци үүснэ.</p>",
    safety: "Насосыг шахах хаалт хаалттай удаан ажиллуулахгүй (халалт); кавитацийн дуу, чичиргээ илэрвэл ачааллыг бууруулж сорох даралтыг шалгах; эргэлдэх холбоосын хамгаалалт; VFD шүүгээнд DC шугамын цэнэг — зөвшөөрөлтэй ажилтан.",
    steps: ["1 насос тогтмол хурдаар ажиллуулж ажлын цэг, хаалтын алдагдлыг хэмжинэ", "2–3 насос зэрэгцээ ба цуваа холбож H–Q-г харьцуулна", "Давтамжийн удирдлага: Δp-ийн 3 стратегийг ачааллын мужид харьцуулна", "Жилийн цахилгааны зарцуулалт, хэмнэлтийг тооцоолно", "Усны температур, сорох даралтыг өөрчилж NPSH-ийг шалгана", "Шавар баригч бөглөрөх / нэмэлт тэжээл зогсох гэмтлийг оношилно"],
    params: [
      { k: "n", n: "Ажиллаж буй насос", opts: [["1", "1"], ["2", "2"], ["3", "3"]], v: "2" },
      { k: "arr", n: "Холболт", opts: [["par", "Зэрэгцээ"], ["ser", "Цуваа"]], v: "par" },
      { k: "ctl", n: "Удирдлага", opts: [["fixed", "Тогтмол хурд (хаалтаар)"], ["constp", "Тогтмол Δp (VFD)"], ["propp", "Пропорциональ Δp (VFD)"], ["remote", "Алсын Δp мэдрэгч (VFD)"]], v: "fixed" },
      { k: "spd", n: "Хурд (тогтмол горимд)", u: "%", min: 50, max: 100, step: 1, v: 100 },
      { k: "load", n: "Сүлжээний ачаалал (зарцуулалт)", u: "% Q_т", min: 30, max: 110, step: 5, v: 80 },
      { k: "tw", n: "Шахах усны температур", u: "°C", min: 40, max: 150, step: 5, v: 70 },
      { k: "pin", n: "Сорох даралт (тэжээлийн тохиргоо)", u: "бар", min: 0.5, max: 8, step: 0.1, v: 3 },
      { k: "flt", n: "Гэмтэл", opts: [["none", "Байхгүй"], ["mud", "Шавар баригч бөглөрсөн"], ["makeup", "Нэмэлт тэжээл зогссон + гоожилт"], ["wear", "Ажлын дугуй элэгдсэн (−10 % H)"]], v: "none" },
      { k: "gv", n: "График", opts: [["hq", "H–Q ба ажлын цэг"], ["pw", "Чадал — удирдлагын стратеги"], ["npsh", "NPSH(t)"], ["trend", "Тренд"]], v: "hq" },
    ],
    actions: [{ k: "meas", n: "Хэмжих", icon: "search", pri: true }, { k: "sweep", n: "Ачааллын муж (30–110 %)", icon: "play" }, { k: "year", n: "Жилийн зардал (4 стратеги)", icon: "list" }, { k: "mk", n: "Нэмэлт тэжээл асаах", icon: "zap" }, { k: "check", n: "Оношлох", icon: "check" }],
    chart: { x: "Q, м³/ц", y: "H, м", type: "line", series: [{ n: "Насос" }] },
    cols: ["Горим", "Ачаалал, %", "Q, м³/ц", "H, м", "n, %", "η, %", "P, кВт", "Хаалтад, м", "NPSHa / r, м", "Тайлбар"],
    view: { pos: [0.4, 5.4, 11.8], target: [0.2, 1.5, -1.0] },
    reset() { pin = +X.p.pin; mk = true; hist = []; tsim = 0; cavT = 0; X.result(null); setChart(); dirty = true; },
    onParam(k) { if (k === "pin") { pin = +X.p.pin; X.step(4); } if (k === "tw") X.step(4); if (k === "n" || k === "arr") X.step(1); if (k === "ctl" && X.p.ctl !== "fixed") X.step(2); if (k === "flt") { mk = X.p.flt !== "makeup"; if (mk) pin = +X.p.pin; } setChart(); dirty = true; },
    onAction(k) {
      const o = op();
      const row = (tag, oo, l) => X.row([tag, l ?? X.p.load, nf(oo.Q * (1 + 0.01 * R.g()), 0), nf(oo.H + 0.4 * R.g(), 1), nf(oo.s * 100, 0), nf(oo.e * 100, 1), nf(oo.P * (1 + 0.01 * R.g()), 0), nf(oo.thr, 1), `${nf(oo.NPa, 1)} / ${nf(oo.NPr, 1)}`, oo.deficit ? "Зарцуулалт дутуу!" : oo.cav ? "КАВИТАЦИ" : `хаалтын алдагдал ${nf(oo.Pthr, 0)} кВт`]);
      if (k === "meas") { row(`${o.n}×${o.sr ? "цуваа" : "зэрэгцээ"}, ${X.p.ctl}`, o); X.step(0); if (o.n > 1) X.step(1); }
      else if (k === "sweep") { for (let l = 30; l <= 110; l += 20) row(`Муж ${X.p.ctl}`, op(l / 100), l); X.setParam("gv", "pw"); X.step(2); }
      else if (k === "year") { const tf = 180, base = annual("fixed"); [["fixed", "Тогтмол хурд"], ["constp", "Тогтмол Δp"], ["propp", "Пропорциональ Δp"], ["remote", "Алсын Δp"]].forEach(([kk, n]) => { const E = annual(kk); X.row([n, "жил", "—", "—", "—", "—", nf(E / 8760, 0) + " (дунд)", "—", "—", `${nf(E / 1e3, 0)} МВт·ц, ${nf(E * tf / 1e6, 0)} сая ₮, хэмнэлт ${nf((1 - E / base) * 100, 0)} %`]); });
        const Er = annual("remote"); X.result(`<b>Жилийн цахилгаан</b> (${o.n} насос, ${BINS.reduce((a, b) => a + b[1], 0)} ц, тариф 180 ₮/кВт·ц — жишээ): тогтмол хурд ${nf(base / 1e3, 0)} МВт·ц → алсын Δp ${nf(Er / 1e3, 0)} МВт·ц, хэмнэлт <b>${nf((base - Er) / 1e3, 0)} МВт·ц = ${nf((base - Er) * tf / 1e6, 0)} сая ₮/жил</b>. VFD (2 × 315 кВт × 250 мян ₮/кВт ≈ ${nf(2 * 315 * 0.25, 0)} сая ₮) эргэн төлөгдөх ≈ ${nf(2 * 315 * 250e3 / Math.max(1, (base - Er) * tf), 1)} жил.`); X.step(3); }
      else if (k === "mk") { mk = true; pin = +X.p.pin; if (X.p.flt === "makeup") X.setParam("flt", "none"); X.note(`Нэмэлт тэжээлийн насос асаалттай: сорох даралт ${X.p.pin} бар-д барина.`); }
      else if (k === "check") { const f = X.p.flt, msg = { none: o.cav ? "Кавитаци: NPSHa < 1.1·NPSHr — сорох даралтыг нэмэх эсвэл усны температурыг бууруулах (насосыг буцах шугамд)." : "Хэвийн.", mud: `Шавар баригчийн ΔP ${nf(o.hm, 1)} м (хэвийн 0.5 м) — бөглөрсөн; NPSHa ${nf(o.NPa, 1)} м. Цэвэрлэх.`, makeup: `Нэмэлт тэжээл зогсож сүлжээ гоожиж байна — сорох даралт ${nf(pin, 2)} бар хүртэл буурсан. Тэжээлийн насосыг асааж гоожилтыг хай.`, wear: `Ажлын дугуй элэгдсэн: ижил хурдад H ≈ −10 %, η буурна; ${o.deficit ? "зарцуулалт дутуу!" : "VFD хурдыг нэмж нөхөж байна."}` }[f];
        X.result(`<b>Оношилгоо:</b> ${msg} Ажлын цэг Q = ${nf(o.Q, 0)} м³/ц, H = ${nf(o.H, 1)} м, η = ${nf(o.e * 100, 1)} % (BEP 82 %), P = ${nf(o.P, 0)} кВт; хаалтад ${nf(o.thr, 1)} м (${nf(o.Pthr, 0)} кВт) алдагдаж байна.`); if (f !== "none" || o.cav) X.step(5); }
      setChart(); dirty = true;
    },
    tick(dt) {
      tsim += dt;
      if (!mk || X.p.flt === "makeup") { pin = Math.max(0.2, pin - dt * 0.08); dirty = true; }
      const o = op(), on = o.n; mku.shaft.rotation.x += mk && X.p.flt !== "makeup" ? dt * 30 : 0;
      cavT += dt; const shake = o.cav ? 0.012 * Math.sin(cavT * 90) : 0;
      units.forEach((u, i) => { const run = i < on; u.imp.rotation.z -= run ? dt * 40 * o.s : 0; u.m.shaft.rotation.x -= run ? dt * 40 * o.s : 0; u.lp.set(run, o.cav && run ? "#f59e0b" : "#22c55e"); u.g.position.x = u.x + (run ? shake : 0); u.bub.set(run && o.cav, 2); u.bub.tick(dt); });
      if (Math.floor(tsim * 2) !== Math.floor((tsim - dt) * 2)) { hist.push([+tsim.toFixed(1), pin, o.H, o.NPa]); if (hist.length > 240) hist.shift(); if (X.p.gv === "trend") setChart(); }
      if (gT(dt) || dirty) { dirty = false; suM.color.copy(X.col(tcol(+X.p.tw))); diM.color.copy(X.col(tcol(+X.p.tw + 1)));
        gS.set(pin / 10); gD.set((pin + o.H * WP.rho(+X.p.tw) * GR / 1e5) / 16); vS.set([`${nf(50 * o.s, 1)} Гц`, `${nf(o.P, 0)} кВт`]); drawHMI(o);
        setL(lb, `Q ${nf(o.Q, 0)} м³/ц · H ${nf(o.H, 0)} м · ${nf(o.P, 0)} кВт${o.cav ? " · КАВИТАЦИ!" : ""}${o.deficit ? " · ДУТУУ" : ""}`); if (X.p.gv === "hq" || X.p.gv === "npsh") setChart(); }
    },
    read() {
      const o = op();
      return [["Ажлын цэг Q / H", `${nf(o.Q, 0)} м³/ц / ${nf(o.H, 1)} м`], ["Шаардлагатай H (сүлжээ)", nf(Hreq(o.Q), 1), "м"], ["Хаалтад алдагдах напор", `${nf(o.thr, 1)} м (${nf(o.Pthr, 0)} кВт)`], ["Хурд n", `${nf(o.s * 100, 0)} % (${nf(50 * o.s, 1)} Гц)`],
        ["η насос", nf(o.e * 100, 1), "%"], ["Цахилгаан чадал", nf(o.P, 0), "кВт"], ["Сорох даралт", nf(pin, 2), "бар"], ["p_s(t) ханасан", nf(WP.ps(+X.p.tw) / 100, 2), "бар(абс)"], ["NPSHa / NPSHr", `${nf(o.NPa, 1)} / ${nf(o.NPr, 1)} м`],
        ["Кавитаци", o.cav ? "ТИЙМ" : "үгүй"], ["Шавар баригчийн ΔH", nf(o.hm, 2), "м"], ["Жилийн цахилгаан (одоогийн стратеги)", nf(annual(X.p.ctl) / 1e3, 0), "МВт·ц"]];
    },
    snap: () => ({ pin, mk }),
    load(s) { if (!s) return; pin = clamp(+s.pin || 3, 0.2, 8); mk = !!s.mk; setChart(); dirty = true; },
  };
  units.forEach((u) => shadow(u.g)); shadow(vfd);
  return I;
};

/* ============ bldg — барилгын дулаан алдагдал (EN 12831 маягаар): U·A·b, ψ·L, нэвчилт/агааржуулалт, R_шаард, өрөөний задаргаа ============ */
ME.bldg = (X) => {
  const R = rng(8808), gT = gate(4), LB = 48, WB = 12, HB = 15, V = LB * WB * HB, VA = 0.8 * V, DD = 7000, TI = 20;
  const WIN = { w2: ["Давхар шил, модон хүрээ (1970-аад)", 2.8], pvc1: ["1 камерт шилэн пакет, PVC", 1.9], pvc2: ["2 камерт шилэн пакет, PVC", 1.3], pvc3: ["3 давхар low-e, дулаан хүрээ", 0.8] };
  const REQ = { wall: 0.00035 * DD + 1.4, roof: 0.0005 * DD + 2.2, floor: 0.00045 * DD + 1.9, win: 0.00005 * DD + 0.3 };   // ГСОП-оос R_шаард = a·D + b
  const ORI = { N: 0.10, E: 0.10, S: 0, W: 0.05 };   // чиглэлийн нэмэгдэл (хойд, зүүн +10 %, баруун +5 %)
  let room = null, bd = null, dirty = true, blow = -1;
  const Uw = () => 1 / (0.8 + +X.p.dW / 1000 / 0.038), Ur = () => 1 / (1.05 + +X.p.dR / 1000 / 0.042), Uf = 1 / 1.2, Uwin = () => WIN[X.p.win][1], psiB = () => X.p.bal === "brk" ? 0.15 : 0.9;
  // бүх барилга
  function calc(to = +X.p.to) {
    const dT = TI - to, fac = { S: LB * HB, N: LB * HB, E: WB * HB, W: WB * HB }, wr = { S: 0.22, N: 0.18, E: 0.08, W: 0.08 }, el = [];
    Object.keys(fac).forEach((o) => { const Aw = fac[o] * wr[o], Ad = o === "N" ? 8.8 : 0; el.push({ n: `Хана (${o})`, k: "wall", A: fac[o] - Aw - Ad, U: Uw(), b: 1, add: ORI[o] }); el.push({ n: `Цонх (${o})`, k: "win", A: Aw, U: Uwin(), b: 1, add: ORI[o] }); if (Ad) el.push({ n: "Орцны хаалга", k: "door", A: Ad, U: 2.5, b: 1, add: ORI.N }); });
    el.push({ n: "Дээвэр (хучилт)", k: "roof", A: LB * WB, U: Ur(), b: 0.9, add: 0 }, { n: "Шал (халаалтгүй подвал)", k: "floor", A: LB * WB, U: Uf, b: 0.5, add: 0 });
    const nWin = Object.keys(fac).reduce((a, o) => a + fac[o] * wr[o], 0) / 2.25;
    const br = [{ n: "Тагтны хавтан ψ", L: 40 * 3.6, psi: psiB() }, { n: "Цонхны тойрог ψ", L: nWin * 6, psi: X.p.win === "w2" ? 0.15 : 0.06 }, { n: "Давхар хоорондын хавтан ψ", L: 2 * (LB + WB) * 4, psi: +X.p.dW > 0 ? 0.03 : 0.12 }];
    el.forEach((e) => (e.Phi = e.A * e.U * e.b * (1 + e.add) * dT)); br.forEach((b) => (b.Phi = b.psi * b.L * dT));
    const Vinf = 2 * VA * +X.p.n50 * 0.03 * 1.2, Vmin = 0.5 * VA, mv = X.p.vent === "mvhr", Vef = mv ? Vinf + Vmin * (1 - 0.8) : Math.max(Vinf, Vmin);
    const PhiT = el.reduce((a, e) => a + e.Phi, 0) + br.reduce((a, b) => a + b.Phi, 0), PhiV = 0.34 * Vef * dT, Phi = PhiT + PhiV;
    const q0 = Phi / (V * dT), E = Phi / dT * 24 * DD / 1e6;   // МВт·ц/жил
    return { el, br, PhiT, PhiV, Phi, Vinf, Vmin, Vef, q0, E, dT, A: LB * WB * (HB / 3) * 0.82 };
  }
  // өрөөний задаргаа: гадна хана, цонх, дээвэр/шал, ψ, агааржуулалт (өрөөний эзлэхүүнээр)
  const ROOMS = { corner: { n: "Булангийн унтлагын өрөө, 5-р давхар (Х+З)", w: 3.6, d: 4.2, h: 2.7, walls: [["N", 3.6, 1.8], ["E", 4.2, 0]], roof: true, floor: false, psi: 0, pos: [5.55, 3.52, -0.98] },
    mid: { n: "Зочны өрөө, 3-р давхар (Өмнөд, тагттай)", w: 3.6, d: 5.0, h: 2.7, walls: [["S", 3.6, 2.4]], roof: false, floor: false, psi: 3.6, pos: [0.9, 2.02, 0.87] },
    ground: { n: "1-р давхрын өрөө (Баруун захад)", w: 3.6, d: 4.2, h: 2.7, walls: [["W", 4.2, 1.8]], roof: false, floor: true, psi: 0, pos: [-5.55, 0.6, -0.3] } };
  function roomCalc(to = +X.p.to) {
    const r = ROOMS[X.p.room], dT = TI - to, it = []; const corner = r.walls.length > 1 ? 0.05 : 0;
    r.walls.forEach(([o, w, aw]) => { const Ag = w * r.h; it.push([`Хана ${o}`, (Ag - aw) * Uw() * (1 + ORI[o] + corner) * dT]); if (aw) it.push([`Цонх ${o}`, aw * Uwin() * (1 + ORI[o] + corner) * dT]); });
    if (r.roof) it.push(["Дээвэр", r.w * r.d * Ur() * 0.9 * dT]); if (r.floor) it.push(["Шал", r.w * r.d * Uf * 0.5 * dT]); if (r.psi) it.push(["Тагтны ψ", r.psi * psiB() * dT]);
    const Vr = r.w * r.d * r.h, c = calc(to), ach = c.Vef / VA; it.push(["Агааржуулалт/нэвчилт", 0.34 * Vr * ach * dT]);
    const tot = it.reduce((a, x) => a + x[1], 0); return { r, it, tot, A: r.w * r.d, Vr };
  }
  /* ---------------- 3D: 5 давхар 4 орцтой орон сууц (1 нэгж = 4 м) ---------------- */
  X.add(X.box(15.8, 0.06, 7.2, "#e2e8f0", { r: 0.95 }), 0, -0.06, 0);
  const S = 0.25, bw = LB * S, bdp = WB * S, bh = HB * S;
  const base = X.box(bw, 0.5, bdp, "#78716c", { r: 0.9 }); X.add(base, 0, 0, 0); X.tag(base, "Халаалтгүй подвал (b = 0.5)");
  const bl = house(X, bw, bh, bdp, { floors: 5, nx: 24, nz: 6, wall: "#e7dcc6", roof: "#475569" }); X.add(bl.g, 0, 0.5, 0); X.tag(bl.body, "Орон сууц: 48 × 12 × 15 м, V = 8640 м³, 5 давхар, 4 орц");
  const balM = own(X, "#9ca3af", { r: 0.7 }), bals = [];
  for (let f = 0; f < 5; f++) for (let k = 0; k < 8; k++) { const b = X.box(0.8, 0.06, 0.38, balM); b.position.set(-bw / 2 + 0.9 + k * (bw - 1.8) / 7, 0.5 + (f + 0.95) * bh / 5 - bh / 5 + 0.02, bdp / 2 + 0.19); X.g.add(b); bals.push(b); }
  X.tag(bals[0], "Тагтны хавтан — дулааны гүүр ψ (тасалгүй 0.9, дулааны тасалгатай 0.15 Вт/(м·К))");
  const door = X.box(0.55, 0.6, 0.04, "#7c2d12"); X.add(door, -1.5, 0.5, -bdp / 2 - 0.02); X.tag(door, "Орцны хаалга (blower-door суурилуулах)");
  const fan = new T.Group(); fan.position.set(-1.5, 0.82, -bdp / 2 - 0.08); X.g.add(fan); fan.add(new T.Mesh(new T.CircleGeometry(0.24, 24), X.mat("#dc2626", { side: 2 }))); for (let k = 0; k < 4; k++) { const b = X.box(0.05, 0.2, 0.02, "#111827"); b.rotation.z = k * Math.PI / 2; b.position.z = -0.02; fan.add(b); }
  fan.rotation.y = Math.PI; fan.visible = false;
  const roomBox = X.box(3.6 * S, 2.7 * S, 4.2 * S, own(X, "#f97316", { op: 0.5, e: "#f97316", ei: 0.7 })); roomBox.material.depthTest = false; roomBox.renderOrder = 10; X.g.add(roomBox); X.tag(roomBox, "Сонгосон өрөө");
  // дулааны урсгалын сумнууд (хэмжээ ∝ элементийн алдагдал)
  const arr = [["S", [0, 2.4, bdp / 2 + 0.6], [0, 0, 1]], ["N", [0, 2.4, -bdp / 2 - 0.6], [0, 0, -1]], ["E", [bw / 2 + 0.6, 2.4, 0], [1, 0, 0]], ["W", [-bw / 2 - 0.6, 2.4, 0], [-1, 0, 0]], ["roof", [0, 0.5 + bh + 0.6, 0], [0, 1, 0]], ["floor", [2.5, 0.25, bdp / 2 + 0.4], [0, -1, 0]]].map(([k, p, d]) => {
    const g = new T.Group(); g.position.set(...p); X.g.add(g); const m = basic(X, { c: "#f97316", op: 0.85 }); const c = new T.Mesh(new T.ConeGeometry(0.22, 0.5, 14), m); c.position.y = 0.25; g.add(c); const s = X.cyl(0.08, 0.08, 0.4, m); s.position.y = -0.2; g.add(s);
    g.quaternion.setFromUnitVectors(UP, new T.Vector3(...d)); return { k, g }; });
  const cmp = X.text("Х ↑", { w: 0.9, size: 64, color: "#1e293b" }); cmp.rotation.x = -Math.PI / 2; X.add(cmp, 7.0, 0.02, -2.8);
  const lbB = X.label("", [0, 0.5 + bh + 1.4, 0]), lbR = X.label("", [0, 0, 0]);
  const brd = board(X, 3.6, 2.1, { y: 4.5, px: 1024, legs: false }); X.add(brd.g, 4.0, 0, -3.0); X.tag(brd.scr.mesh, "Элементийн алдагдал ба БНбД-ийн шаардлага");
  function drawBoard(c0) {
    brd.scr.set((c, W, H) => { c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
      txt(c, `Φ = ${nf(c0.Phi / 1e3, 1)} кВт (t_г ${X.p.to} °C) · q₀ = ${nf(c0.q0, 3)} Вт/(м³·К)`, 20, 34, { f: F(32, 800) });
      const grp = [["Хана", c0.el.filter((e) => e.k === "wall"), "#a16207"], ["Цонх", c0.el.filter((e) => e.k === "win"), "#0284c7"], ["Дээвэр", c0.el.filter((e) => e.k === "roof"), "#475569"], ["Шал", c0.el.filter((e) => e.k === "floor"), "#78716c"], ["Хаалга", c0.el.filter((e) => e.k === "door"), "#7c2d12"]]
        .map(([n, a, cc]) => [n, a.reduce((s, e) => s + e.Phi, 0), cc]).concat([["ψ гүүр", c0.br.reduce((s, b) => s + b.Phi, 0), "#dc2626"], ["Агаар", c0.PhiV, "#7c3aed"]]);
      const mx = Math.max(...grp.map((g) => g[1])); grp.forEach(([n, v, cc], i) => { const y = 80 + i * 56; txt(c, n, 20, y + 18, { f: F(24, 700) }); c.fillStyle = cc; c.fillRect(150, y, (W * 0.5 - 150) * v / mx, 36); txt(c, `${nf(v / 1e3, 1)} кВт ${nf(v / c0.Phi * 100, 0)}%`, 160 + (W * 0.5 - 150) * v / mx, y + 18, { f: F(22, 700), c: "#334155" }); });
      const x0 = W * 0.62; txt(c, "R ба R_шаард (D = 7000)", x0, 90, { f: F(26, 800) });
      [["Хана", 1 / Uw(), REQ.wall], ["Дээвэр", 1 / Ur(), REQ.roof], ["Шал", 1 / Uf, REQ.floor], ["Цонх", 1 / Uwin(), REQ.win]].forEach(([n, r, q], i) => { const ok = r >= q; txt(c, `${n}: ${nf(r, 2)} / ${nf(q, 2)} ${ok ? "✔" : "✖"}`, x0, 140 + i * 56, { f: F(26, 800), c: ok ? "#15803d" : "#b91c1c" }); });
      txt(c, `Жилд ${nf(c0.E, 0)} МВт·ц = ${nf(c0.E / GCAL, 0)} Гкал`, x0, 380, { f: F(24, 700), c: "#334155" }); txt(c, `n₅₀ ${X.p.n50} · ${X.p.vent === "mvhr" ? "рекуператор 80 %" : "байгалийн"}`, x0, 420, { f: F(22, 700), c: "#64748b" });
    });
  }
  function setChart() {
    const gv = X.p.gv, c0 = calc();
    if (gv === "room") { const rc = roomCalc(); X.chartCfg({ x: "Өрөөний элемент", y: "Φ, Вт", type: "bar", series: [], lines: [], xr: null, yr: null }); X.bars(rc.it.map(([n, v], i) => [n, +v.toFixed(0), ["#a16207", "#0284c7", "#475569", "#78716c", "#dc2626", "#7c3aed"][i % 6]])); }
    else if (gv === "qt") { const vs = [["old", "Анхны (1970-аад)"], ["now", "Одоогийн хувилбар"]]; X.chartCfg({ x: "t_г, °C", y: "Φ, кВт", type: "line", series: sers([["Одоогийн хувилбар", "#2563eb"], ["Анхны байдал (тусгаарлалтгүй)", "#dc2626"]]), lines: [{ x: +X.p.to, c: "#64748b" }], xr: [-39, 8], yr: null }); X.bars(null);
      const a = [], b = [], sv = { dW: X.p.dW, dR: X.p.dR, win: X.p.win, n50: X.p.n50, bal: X.p.bal, vent: X.p.vent }; for (let t = -39; t <= 8; t += 1) a.push([t, calc(t).Phi / 1e3]);
      Object.assign(X.p, { dW: 0, dR: 0, win: "w2", n50: 8, bal: "raw", vent: "nat" }); for (let t = -39; t <= 8; t += 1) b.push([t, calc(t).Phi / 1e3]); Object.assign(X.p, sv); X.plotSet(0, a); X.plotSet(1, b); }
    else if (gv === "blow") { X.chartCfg({ x: "ln Δp, Па", y: "ln V̇, м³/ц", type: "scatter", series: sers([["Blower-door хэмжилт", "#7c3aed"]]), lines: [], xr: null, yr: null, fit: true }); X.bars(null); }
    else { X.chartCfg({ x: "Элемент", y: "Φ, кВт", type: "bar", series: [], lines: [], xr: null, yr: null });
      const g = (k) => c0.el.filter((e) => e.k === k).reduce((s, e) => s + e.Phi, 0) / 1e3; X.bars([["Хана", +g("wall").toFixed(1), "#a16207"], ["Цонх", +g("win").toFixed(1), "#0284c7"], ["Дээвэр", +g("roof").toFixed(1), "#475569"], ["Шал", +g("floor").toFixed(1), "#78716c"], ["Хаалга", +g("door").toFixed(1), "#7c2d12"], ["ψ", +(c0.br.reduce((s, b) => s + b.Phi, 0) / 1e3).toFixed(1), "#dc2626"], ["Агаар", +(c0.PhiV / 1e3).toFixed(1), "#7c3aed"]]); }
  }
  function blowerTest() {
    const n = 0.65, V50 = +X.p.n50 * VA, C = V50 / 50 ** n, pts = [];
    for (let dp = 10; dp <= 70; dp += 10) { const v = C * dp ** n * (1 + 0.025 * R.g()); pts.push([Math.log(dp), Math.log(v)]); X.row([`Blower-door Δp = ${dp} Па`, "—", "—", "—", nf(v, 0) + " м³/ц", "—", "—"]); }
    const m = pts.length, sx = pts.reduce((a, p) => a + p[0], 0), sy = pts.reduce((a, p) => a + p[1], 0), sxx = pts.reduce((a, p) => a + p[0] * p[0], 0), sxy = pts.reduce((a, p) => a + p[0] * p[1], 0);
    const nn = (m * sxy - sx * sy) / (m * sxx - sx * sx), lc = (sy - nn * sx) / m, v50 = Math.exp(lc) * 50 ** nn; return { pts, n: nn, C: Math.exp(lc), n50: v50 / VA, v50 };
  }
  const I = {
    title: "Барилгын дулаан алдагдал: бүрхүүлийн U, дулааны гүүр ψ, агааржуулалт ба нэвчилт, тооцооны ачаалал, БНбД-ийн шаардлага, өрөөний задаргаа",
    goal: "5 давхар орон сууцны бүрхүүлийн элемент бүрийн <b>U, талбай</b>-аар <b>дамжуулалтын</b> алдагдал, <b>дулааны гүүр ψ·L</b>, <b>агааржуулалт ба нэвчилт</b>-ийн алдагдлыг (EN 12831 маягаар) −39 °C-д тооцоолох; чиглэлийн нэмэгдэлтэйгээр <b>өрөө бүрийн</b> алдагдлыг задлах; blower-door туршилтаар n₅₀-ыг хэмжих; дулаалгын хувилбаруудыг ГСОП (D ≈ 7000 °C·хоног)-оос хамаарсан <b>шаардлагатай R</b>-тай харьцуулж, хувийн шинж q₀, жилийн Гкал-ыг гаргах.",
    kit: ["Орон сууцны барилга (48 × 12 × 15 м), бүрхүүлийн материалын паспорт", "Blower-door (сэнс, Δp 10–70 Па, урсгал хэмжүүр)", "Дулаалгын хувилбар: EPS фасад, эрдэс хөвөн дээвэр, PVC цонх, тагтны дулааны тасалга, рекуператор", "Тооцооны программ (EN 12831 / БНбД 23-02)"],
    theory: "<p><b>Дамжуулалт:</b> Φ<sub>T</sub> = [Σ A<sub>k</sub>·U<sub>k</sub>·b<sub>k</sub>·(1 + β<sub>k</sub>) + Σ ψ<sub>j</sub>·L<sub>j</sub>]·(θ<sub>д</sub> − θ<sub>г</sub>); U = 1/(R<sub>si</sub> + Σδ/λ + R<sub>se</sub>); b — халаалтгүй орон зайн засвар (подвал 0.5); β — чиглэлийн нэмэгдэл (Х, З +10 %, Б +5 %; булан +5 %).</p>" +
      "<p><b>Агааржуулалт:</b> Φ<sub>V</sub> = 0.34·V̇·(θ<sub>д</sub> − θ<sub>г</sub>) (V̇, м³/ц); нэвчилт V̇<sub>inf</sub> = 2·V·n<sub>50</sub>·e·ε (дунд зэрэг хаалттай e = 0.03, өндрийн ε = 1.2); байгалийн: V̇ = max(V̇<sub>inf</sub>, n<sub>min</sub>·V); рекуператортой: V̇<sub>inf</sub> + n<sub>min</sub>V·(1 − η). <b>Blower-door:</b> V̇ = C·Δp<sup>n</sup> (ln-ln шулуун), n<sub>50</sub> = V̇<sub>50</sub>/V.</p>" +
      "<p><b>Шаардлага:</b> R<sub>шаард</sub> = a·D + b (ГСОП D = (θ<sub>д</sub> − θ<sub>хал</sub>)·z): хана 0.00035D + 1.4 ≈ 3.85, дээвэр 0.0005D + 2.2 ≈ 5.7, подвалын хучилт 0.00045D + 1.9 ≈ 5.05, цонх 0.00005D + 0.3 ≈ 0.65 м²·К/Вт (СП 50 / БНбД 23-02 маяг). <b>q<sub>0</sub></b> = Φ/(V·Δθ); жилийн Q = Φ/Δθ·24·D.</p>",
    safety: "Blower-door туршилтын үед бүх гадна нүхийг хаах, яндан/зуухтай байранд утааны буцалтаас сэргийлэх; фасадын хэмжилтийг өндөрт хийхдээ хамгаалалтын бүс, шат.",
    steps: ["Анхны (1970-аад) хувилбарын элемент бүрийн U, A-г бүртгэж тооцооны алдагдлыг гаргана", "Blower-door туршилтаар n₅₀-ыг хэмжинэ", "Өрөө бүрийн алдагдлыг (булан, дунд, 1-р давхар) задлана", "Хана, дээвэр, цонхны R-ыг БНбД-ийн шаардлагатай харьцуулна", "Дулаалгын хувилбар (EPS, PVC, тагтны тасалга, рекуператор)-аар алдагдлыг бууруулна", "q₀ ба жилийн Гкал-ийг харьцуулж дүгнэнэ"],
    params: [
      { k: "to", n: "Гадна температур θ_г", u: "°C", min: -39, max: 8, step: 1, v: -39 },
      { k: "dW", n: "Фасадын EPS (λ 0.038)", u: "мм", min: 0, max: 250, step: 10, v: 0 },
      { k: "dR", n: "Дээврийн эрдэс хөвөн (λ 0.042)", u: "мм", min: 0, max: 300, step: 10, v: 0 },
      { k: "win", n: "Цонх", opts: Object.entries(WIN).map(([k, v]) => [k, `${v[0]} (U ${v[1]})`]), v: "w2" },
      { k: "n50", n: "Агаар нэвтрэлт n₅₀", u: "1/ц", min: 1, max: 12, step: 0.5, v: 8 },
      { k: "bal", n: "Тагтны хавтан", opts: [["raw", "Тасалгагүй (ψ 0.9)"], ["brk", "Дулааны тасалгатай (ψ 0.15)"]], v: "raw" },
      { k: "vent", n: "Агааржуулалт", opts: [["nat", "Байгалийн (0.5 1/ц)"], ["mvhr", "Механик, рекуператор 80 %"]], v: "nat" },
      { k: "room", n: "Өрөө", opts: Object.entries(ROOMS).map(([k, v]) => [k, v.n]), v: "corner" },
      { k: "gv", n: "График", opts: [["el", "Элементийн алдагдал"], ["room", "Өрөөний задаргаа"], ["qt", "Φ(θ_г): хувилбар"], ["blow", "Blower-door ln-ln"]], v: "el" },
    ],
    actions: [{ k: "calc", n: "Тооцооны алдагдал", icon: "list", pri: true }, { k: "blow", n: "Blower-door туршилт", icon: "wind" }, { k: "room", n: "Өрөөний задаргаа", icon: "home" }, { k: "req", n: "БНбД-тэй харьцуулах", icon: "check" }, { k: "retro", n: "Иж бүрэн дулаалга", icon: "zap" }],
    chart: { x: "Элемент", y: "Φ, кВт", type: "bar", series: [] },
    cols: ["Элемент", "A, м² / L, м", "U / ψ", "b·(1+β)", "Φ, Вт", "R / R_шаард", "Тайлбар"],
    view: { pos: [1.2, 7.4, 15.8], target: [0.6, 2.5, -0.4] },
    reset() { room = null; blow = -1; fan.visible = false; X.result(null); setChart(); dirty = true; },
    onParam(k) { if (["dW", "dR", "win", "bal", "vent"].includes(k)) X.step(4); if (k === "room") X.step(2); setChart(); dirty = true; },
    onAction(k) {
      const c0 = calc();
      if (k === "calc") { c0.el.forEach((e) => X.row([e.n, nf(e.A, 1), nf(e.U, 3), nf(e.b * (1 + e.add), 2), nf(e.Phi, 0), e.k in REQ ? `${nf(1 / e.U, 2)} / ${nf(REQ[e.k], 2)}` : "—", e.add ? `чиглэл +${e.add * 100} %` : ""]));
        c0.br.forEach((b) => X.row([b.n, nf(b.L, 0), nf(b.psi, 2), "1", nf(b.Phi, 0), "—", "дулааны гүүр"]));
        X.row(["Агааржуулалт/нэвчилт", nf(c0.Vef, 0) + " м³/ц", `n ${nf(c0.Vef / VA, 2)} 1/ц`, "0.34", nf(c0.PhiV, 0), "—", `V̇_inf ${nf(c0.Vinf, 0)}, V̇_min ${nf(c0.Vmin, 0)}`]);
        X.row(["НИЙТ Φ", nf(V, 0) + " м³", `q₀ ${nf(c0.q0, 3)}`, "—", nf(c0.Phi, 0), "—", `${nf(c0.Phi / c0.A, 0)} Вт/м² · ${nf(c0.E / GCAL, 0)} Гкал/жил`]); X.step(0); }
      else if (k === "blow") { const b = blowerTest(); blow = 4; fan.visible = true; X.setParam("gv", "blow"); X.chartCfg({ x: "ln Δp, Па", y: "ln V̇, м³/ц", type: "scatter", series: sers([["Blower-door хэмжилт", "#7c3aed"]]), fit: true }); X.plotSet(0, b.pts);
        X.note(`V̇ = ${nf(b.C, 1)}·Δp^${nf(b.n, 3)} → V̇₅₀ = ${nf(b.v50, 0)} м³/ц, n₅₀ = ${nf(b.n50, 2)} 1/ц (V_агаар ${nf(VA, 0)} м³)${b.n50 > 4 ? " — ихээр нэвчилттэй (шинэ барилгад ≤ 2–4)" : ""}.`); X.step(1); return; }
      else if (k === "room") { const rc = roomCalc(); rc.it.forEach(([n, v]) => X.row([`${rc.r.n.split(",")[0]}: ${n}`, "—", "—", "—", nf(v, 0), "—", ""])); X.row([`${rc.r.n} — нийт`, nf(rc.A, 1), "—", "—", nf(rc.tot, 0), "—", `${nf(rc.tot / rc.A, 0)} Вт/м² → радиатор ≈ ${nf(rc.tot / 1.15, 0)}–${nf(rc.tot * 1.15, 0)} Вт`]); X.setParam("gv", "room"); X.step(2); }
      else if (k === "req") { const L = [["Хана", 1 / Uw(), REQ.wall], ["Дээвэр", 1 / Ur(), REQ.roof], ["Подвалын хучилт", 1 / Uf, REQ.floor], ["Цонх", 1 / Uwin(), REQ.win]], bad = L.filter((l) => l[1] < l[2]);
        L.forEach(([n, r, q]) => X.row([n, "—", nf(1 / r, 3), "—", "—", `${nf(r, 2)} / ${nf(q, 2)}`, r >= q ? "✔ хангана" : `✖ ΔR = ${nf(q - r, 2)} → EPS ≈ ${nf((q - r) * 38, 0)} мм`]));
        X.result(`<b>БНбД-ийн шалгалт</b> (D = ${DD} °C·хоног): ${bad.length ? `${bad.map((l) => l[0]).join(", ")} шаардлага хангахгүй.` : "бүх элемент шаардлага хангана ✔."} q₀ = ${nf(c0.q0, 3)} Вт/(м³·К) (1970-аад панель ≈ 0.4–0.5, шинэ норм ≈ 0.25–0.3).`); X.step(3); }
      else if (k === "retro") { const a = calc(); X.setParam("dW", 150); X.setParam("dR", 200); X.setParam("win", "pvc2"); X.setParam("bal", "brk"); X.setParam("n50", 3); const b = calc();
        X.result(`<b>Иж бүрэн дулаалга</b> (EPS 150, хөвөн 200, 2 камерт цонх, тагтны тасалга, n₅₀ 3): Φ ${nf(a.Phi / 1e3, 0)} → <b>${nf(b.Phi / 1e3, 0)} кВт</b> (−${nf((1 - b.Phi / a.Phi) * 100, 0)} %), q₀ ${nf(a.q0, 3)} → ${nf(b.q0, 3)}, жилд ${nf(a.E / GCAL, 0)} → ${nf(b.E / GCAL, 0)} Гкал. Үлдсэн алдагдлын ${nf(b.PhiV / b.Phi * 100, 0)} % агаарын — рекуператор нэмбэл цааш буурна.`); X.step(4); X.step(5); }
      setChart(); dirty = true;
    },
    tick(dt) {
      if (blow > 0) { blow -= dt; fan.children.forEach((c, i) => i && (c.rotation.z += dt * 30)); if (blow <= 0) fan.visible = false; }
      if (gT(dt) || dirty) { dirty = false; const c0 = calc(), rc = roomCalc(), r = ROOMS[X.p.room];
        const g = { S: 0, N: 0, E: 0, W: 0, roof: 0, floor: 0 }; c0.el.forEach((e) => { const o = e.n.match(/\((.)\)/)?.[1]; if (o) g[o] += e.Phi; else if (e.k === "roof") g.roof += e.Phi; else if (e.k === "floor") g.floor += e.Phi; else g.N += e.Phi; }); g.S += c0.br[0].Phi;
        const mx = Math.max(...Object.values(g)); arr.forEach((a) => a.g.scale.setScalar(clamp(0.4 + 1.4 * g[a.k] / mx, 0.3, 1.8)));
        balM.color.copy(X.col(X.p.bal === "brk" ? "#9ca3af" : "#ef4444")); bl.tint(+X.p.dW > 0 ? "#f5f5f4" : "#ffffff");
        roomBox.scale.set(r.w / 3.6, 1, r.d / 4.2); roomBox.position.set(...r.pos); lbR.pos = [r.pos[0], r.pos[1] + 1.3, r.pos[2]];
        setL(lbB, `Φ = ${nf(c0.Phi / 1e3, 1)} кВт · q₀ ${nf(c0.q0, 3)} · ${nf(c0.E / GCAL, 0)} Гкал/жил`); setL(lbR, `${nf(rc.tot, 0)} Вт (${nf(rc.tot / rc.A, 0)} Вт/м²)`); drawBoard(c0); }
    },
    read() {
      const c0 = calc(), rc = roomCalc();
      return [["Тооцооны алдагдал Φ", nf(c0.Phi / 1e3, 1), "кВт"], ["Дамжуулалт / агаар", `${nf(c0.PhiT / 1e3, 1)} / ${nf(c0.PhiV / 1e3, 1)} кВт`], ["Дулааны гүүр Σψ·L·Δθ", nf(c0.br.reduce((a, b) => a + b.Phi, 0) / 1e3, 1), "кВт"],
        ["U хана / дээвэр / цонх", `${nf(Uw(), 3)} / ${nf(Ur(), 3)} / ${nf(Uwin(), 2)}`], ["R хана (шаард 3.85)", nf(1 / Uw(), 2), "м²·К/Вт"], ["V̇ агаар (эффектив)", nf(c0.Vef, 0), "м³/ц"], ["Хувийн шинж q₀", nf(c0.q0, 3), "Вт/(м³·К)"],
        ["Талбайн хувийн алдагдал", nf(c0.Phi / c0.A, 0), "Вт/м²"], ["Жилийн дулаан", nf(c0.E / GCAL, 0), "Гкал"], ["Сонгосон өрөө", `${nf(rc.tot, 0)} Вт`]];
    },
    snap: () => ({}),
    load() { setChart(); dirty = true; },
  };
  shadow(bl.g);
  return I;
};

/* ============ eff — дулаан хангамжийн үр ашиг: Sankey тэнцэл, тоолуур (EN 1434), буцах усны t, хэмнэлтийн арга хэмжээний эдийн засаг ============ */
ME.eff = (X) => {
  const R = rng(9909), gT = gate(3), HRS = 8000, TS = 2;
  const LT = 40, LD = 120, PT = pipeOf(600), PD = pipeOf(150);    // дамжуулах 40 км (DN600), түгээх 120 км (DN150) — хос шугам
  let meterPts = [], dirty = true, base = null;
  // нэг хос шугамын жилийн алдагдал, Гкал: эвдэрсэн хэсэг — чийгтэй эрдэс хөвөн (сувагт), бусад — ППУ
  function netLoss(p, Lkm, dam, t1, t2) {
    const q = (t, wet) => wet ? qLoss({ d: p.dout, D: p.dout + 2 * (0.05 + 0.1 * p.dout), li: 0.13, t, te: TS, lay: "chan" }).q : qLoss({ d: p.dout, D: p.Dppu, li: 0.033, t, te: TS, lay: "soil" }).q;
    const qq = dam * (q(t1, 1) + q(t2, 1)) + (1 - dam) * (q(t1, 0) + q(t2, 0)); return qq * Lkm * 1000 * HRS * 3600 / 4.1868e9;
  }
  function bal(o = {}) {
    const P = Object.assign({ Q: +X.p.Q * 1000, dam: +X.p.dam / 100, mk: +X.p.mk, t2: +X.p.t2, auto: +X.p.auto / 100, bal: !!X.p.bal }, o), t1 = 95;
    const use = P.Q, over = use * (1 - P.auto) * 0.12, imb = P.bal ? use * 0.005 : use * 0.04, bld = use + over + imb;
    const dist = netLoss(PD, LD, P.dam, t1, P.t2), trans = netLoss(PT, LT, P.dam * 0.6, t1 + 10, P.t2);
    const Vn = 2 * (LT * 1000 * Math.PI * PT.d ** 2 / 4 + LD * 1000 * Math.PI * PD.d ** 2 / 4) + 20000, mkm3 = P.mk / 100 * Vn, leak = mkm3 * HRS * ((t1 + P.t2) / 2 - 5) / 1000;
    const src = bld + dist + trans + leak, fuel = src / 0.88;
    const dt = Math.max(10, t1 - P.t2), G = bld / HRS * 1000 / dt, pumpE = 1.5e-7 * G ** 3 * HRS / 1000;   // G т/ц; насосны чадал ∝ G³ (H ∝ G²), МВт·ц
    const chpEl = 0.5 * use * 0.002 * Math.max(0, 65 - P.t2);   // МВт·ц: буцах усны 1 °C бууралтад ДЦС-ын цахилгаан +0.2 % (жишээ)
    return { P, use, over, imb, bld, dist, trans, leak, src, fuel, Vn, mkm3, G, pumpE, chpEl, eta: use / src };
  }
  // EN 1434 2-р анги: E = E_f + E_t + E_c, %
  const mpe = (dth, qr) => { const Ef = Math.min(5, 2 + 0.02 * 100 / Math.max(qr, 1)), Et = 0.5 + 3 * 3 / dth, Ec = 0.5 + 3 / dth; return { Ef, Et, Ec, E: Ef + Et + Ec }; };
  const MEAS = { m1: { n: "Тусгаарлалт солих (ППУ)", o: { dam: 0.08 }, inv: (b) => b.P.dam * LD * 0.7 * 450e6 + b.P.dam * LT * 0.4 * 1.2e9 }, m2: { n: "ИТП автоматжуулалт", o: { auto: 0.95 }, inv: (b) => (0.95 - b.P.auto) * 600 * 28e6 },
    m3: { n: "Гидравлик тэнцвэржүүлэлт", o: { bal: true }, inv: (b) => (b.P.bal ? 0 : 600 * 3.5e6) }, m4: { n: "Гоожилт бууруулах (0.25 %/ц)", o: { mk: 0.25 }, inv: (b) => Math.max(0, b.P.mk - 0.25) * 4e9 }, m5: { n: "Буцах усны t −10 °C", o: { t2: null }, inv: () => 2.5e9 } };
  // арга хэмжээг «суурь» төлөв (сүүлд тэнцэл байгуулсан / эхний) -тэй харьцуулна
  function econ(m) { const b = bal(base || {}), o = Object.assign({}, base || {}, MEAS[m].o); if (m === "m5") o.t2 = b.P.t2 - 10; const a = bal(o), price = +X.p.price;
    const sv = (b.src - a.src) * price + (a.chpEl - b.chpEl) * 150e3 + (b.pumpE - a.pumpE) * 180e3, inv = MEAS[m].inv(b); let npv = -inv; for (let y = 1; y <= 15; y++) npv += sv / 1.1 ** y;
    return { n: MEAS[m].n, dQ: b.src - a.src, sv, inv, pb: sv > 0 ? inv / sv : Infinity, npv }; }
  /* ---------------- 3D: ДЦС → дамжуулах → ЦТП → түгээх → барилга, тоолуур, Sankey самбар ---------------- */
  X.add(X.box(15.8, 0.06, 6.8, "#e2e8f0", { r: 0.95 }), 0, -0.06, 0);
  const plant = chp(X, 0.5); X.add(plant.g, -6.6, 0, -0.4); X.tag(plant.g.children[0], "Эх үүсвэр (ДЦС): түлш → дулаан, η ≈ 0.88");
  const tS = own(X, "#dc2626", { r: 0.5 }), tR = own(X, "#2563eb", { r: 0.5 }), wetM = own(X, "#78350f", { r: 0.9 });
  X.tag(pipeRun(X, X.g, [[-5.2, 0.3, 0.9], [-1.2, 0.3, 0.9]], 0.12, tS)[0], "Дамжуулах шугам DN600 (40 км)"); pipeRun(X, X.g, [[-5.2, 0.3, 1.25], [-1.2, 0.3, 1.25]], 0.12, tR);
  const wetSeg = X.cyl(0.14, 0.14, 1.4, wetM, { seg: 16 }); wetSeg.rotation.z = Math.PI / 2; wetSeg.position.set(-3.0, 0.3, 0.9); X.g.add(wetSeg); X.tag(wetSeg, "Чийгтэй/эвдэрсэн тусгаарлалт (λ ≈ 0.13)");
  const ctp = X.box(1.4, 1.0, 1.2, "#a8a29e", { r: 0.8 }); X.add(ctp, -0.5, 0, 1.0); X.tag(ctp, "ЦТП — төвийн дулааны цэг (халуун ус бэлтгэл, түгээх)");
  const blds = [[1.8, -0.6], [3.4, 0.4], [5.2, -0.4]].map(([x, z], i) => { const h = house(X, 1.1, 1.6 + i * 0.4, 0.8, { floors: 6 + i * 2 }); X.add(h.g, x, 0, z - 1.4); pipeRun(X, X.g, [[0.2, 0.2, 1.0], [x, 0.2, 1.0], [x, 0.2, z - 1.0]], 0.05, tS); return h; });
  const dP = pulses(X, [[-5.2, 0.45, 0.9], [-1.2, 0.45, 0.9]], 14, 0.06, "#fecaca"), dR = pulses(X, [[-1.2, 0.45, 1.25], [-5.2, 0.45, 1.25]], 14, 0.06, "#bfdbfe"); X.g.add(dP.mesh, dR.mesh);
  const leakS = spray(X, 40, "#bfdbfe"); X.g.add(leakS.mesh);
  // дулааны тоолуур (томсгосон): хэт авианы урсгал хэмжүүр + вычислитель + 2 Pt500
  const mt = new T.Group(); X.add(mt, 2.2, 0, 2.3);
  const sp = X.cyl(0.22, 0.22, 1.6, "#cbd5e1", { m: 0.6, seg: 24 }); sp.rotation.z = Math.PI / 2; sp.position.set(0, 0.5, 0); mt.add(sp); X.tag(sp, "Хэт авианы урсгал хэмжүүр (q_p, анги 2)");
  [-0.4, 0.4].forEach((x) => { const tr = X.box(0.2, 0.18, 0.2, "#1f2937"); tr.position.set(x, 0.68, 0); mt.add(tr); });
  const calcB = X.box(0.8, 0.6, 0.25, "#1e3a8a"); calcB.position.set(0, 1.0, -0.15); mt.add(calcB); X.tag(calcB, "Вычислитель: Q = ∫ρ·V̇·(h₁ − h₂)dt (EN 1434)");
  const mS = X.screen(0.62, 0.3, { px: 256, bg: "#0b1220", fg: "#a7f3d0" }); mS.mesh.position.set(0, 1.32, -0.01); mt.add(mS.mesh);
  [-0.75, 0.75].forEach((x, i) => { const pr = X.cyl(0.03, 0.03, 0.5, i ? "#2563eb" : "#dc2626", { seg: 10 }); pr.position.set(x, 0.55, 0.0); mt.add(pr); X.tag(pr, i ? "Pt500 буцах t₂" : "Pt500 нийлүүлэх t₁"); });
  const bd = board(X, 6.6, 2.9, { y: 2.0, px: 1024, legs: false }); X.add(bd.g, 0.4, 0, -3.1); X.tag(bd.scr.mesh, "Жилийн дулааны тэнцэл (Sankey), Гкал");
  const lbS = X.label("", [-6.6, 2.4, -0.4]);
  function sankey(b) {
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); txt(c, `Жилийн тэнцэл: эх үүсвэр ${nf(b.src / 1e3, 0)} мян Гкал → ашигтай ${nf(b.use / 1e3, 0)} мян Гкал (η_сүлжээ ${nf(b.eta * 100, 1)} %)`, 16, 26, { f: F(24, 800) });
      const k = 260 / b.fuel, y0 = 70, x = [30, 230, 470, 700, 900];
      const band = (xa, ya, xb, yb, w, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(xa, ya); c.bezierCurveTo((xa + xb) / 2, ya, (xa + xb) / 2, yb, xb, yb); c.lineTo(xb, yb + w); c.bezierCurveTo((xa + xb) / 2, yb + w, (xa + xb) / 2, ya + w, xa, ya + w); c.closePath(); c.fill(); };
      const stages = [["Түлш", b.fuel], ["Эх үүсвэр", b.src], ["ЦТП", b.src - b.trans - b.leak], ["Барилга", b.bld], ["Ашигтай", b.use]], offs = [["Зуухны алдагдал", b.fuel - b.src, "#94a3b8"], ["Дамжуулах + гоожилт", b.trans + b.leak, "#f97316"], ["Түгээх", b.dist, "#ef4444"], ["Хэт халаалт, тэнцвэргүй", b.over + b.imb, "#a855f7"]];
      for (let i = 0; i < 4; i++) { const w1 = stages[i + 1][1] * k, wo = offs[i][1] * k; band(x[i] + 20, y0, x[i + 1], y0, w1, "rgba(220,38,38,0.55)"); band(x[i] + 20, y0 + w1, x[i] + 150, y0 + 290 + i * 8, Math.max(1, wo), offs[i][2]);
        txt(c, `${offs[i][0]}: ${nf(offs[i][1] / 1e3, 1)}`, x[i] + 60, y0 + 306 + i * 8 + Math.max(1, wo) + 14, { f: F(19, 700), c: offs[i][2] }); }
      stages.forEach(([n, v], i) => { c.fillStyle = "#7f1d1d"; c.fillRect(x[i], y0, 20, v * k); txt(c, n, x[i], y0 - 12, { f: F(20, 800) }); txt(c, `${nf(v / 1e3, 0)}`, x[i] + 24, y0 + v * k / 2, { f: F(19, 700), c: "#ffffff", halo: "#7f1d1d" }); });
      txt(c, `Нэмэлт тэжээл ${nf(b.mkm3, 0)} м³/ц · τ₂ ${b.P.t2} °C · автомат ИТП ${nf(b.P.auto * 100, 0)} %`, 16, H - 18, { f: F(20, 700), c: "#475569" });
    });
  }
  function setChart() {
    const gv = X.p.gv, b = bal();
    if (gv === "meter") { X.chartCfg({ x: "Δθ, К", y: "Алдаа, %", type: "both", series: sers([["MPE (q = q_p)", "#16a34a"], [`MPE (q = ${X.p.qr} % q_p)`, "#f59e0b"], ["Хэмжсэн |алдаа|", "#7c3aed"]]), lines: [{ x: +X.p.dth, c: "#64748b" }], xr: [2, 80], yr: [0, 12] }); X.bars(null);
      const a = [], c2 = []; for (let d = 3; d <= 80; d += 1) { a.push([d, mpe(d, 100).E]); c2.push([d, mpe(d, +X.p.qr).E]); } X.plotSet(0, a); X.plotSet(1, c2); X.plotSet(2, meterPts.slice()); }
    else if (gv === "ret") { X.chartCfg({ x: "Буцах усны дундаж t₂, °C", y: "% (t₂ = 65 °C-тэй харьцуулахад)", type: "line", series: sers([["Сүлжээний зарцуулалт", "#2563eb"], ["Насосны цахилгаан", "#7c3aed"], ["Сүлжээний алдагдал", "#dc2626"]]), lines: [{ x: b.P.t2, n: "одоо", c: "#64748b" }], xr: [35, 65], yr: null }); X.bars(null);
      const r0 = bal({ t2: 65 }), a = [], c2 = [], d = []; for (let t = 35; t <= 65; t += 1) { const r = bal({ t2: t }); a.push([t, r.G / r0.G * 100]); c2.push([t, r.pumpE / r0.pumpE * 100]); d.push([t, (r.dist + r.trans) / (r0.dist + r0.trans) * 100]); } X.plotSet(0, a); X.plotSet(1, c2); X.plotSet(2, d); }
    else if (gv === "econ") { const ks = ["m1", "m2", "m3", "m4", "m5"], cs = ["#dc2626", "#2563eb", "#16a34a", "#0891b2", "#7c3aed"]; X.chartCfg({ x: "Жил", y: "Хуримтлагдсан дискаунтласан мөнгөн урсгал, тэрбум ₮", type: "line", series: sers(ks.map((k, i) => [MEAS[k].n, cs[i]])), lines: [{ y: 0, c: "#64748b" }], xr: [0, 15], yr: null }); X.bars(null);
      ks.forEach((k, i) => { const e = econ(k), p = [[0, -e.inv / 1e9]]; let v = -e.inv; for (let y = 1; y <= 15; y++) { v += e.sv / 1.1 ** y; p.push([y, v / 1e9]); } X.plotSet(i, p); }); }
    else { X.chartCfg({ x: "Тэнцлийн бүрэлдэхүүн", y: "мян Гкал/жил", type: "bar", series: [], lines: [], xr: null, yr: null });
      X.bars([["Ашигтай", +(b.use / 1e3).toFixed(1), "#16a34a"], ["Хэт халаалт", +(b.over / 1e3).toFixed(1), "#a855f7"], ["Тэнцвэргүй", +(b.imb / 1e3).toFixed(1), "#c084fc"], ["Түгээх", +(b.dist / 1e3).toFixed(1), "#ef4444"], ["Дамжуулах", +(b.trans / 1e3).toFixed(1), "#f97316"], ["Гоожилт", +(b.leak / 1e3).toFixed(1), "#0891b2"], ["Эх үүсвэр", +(b.src / 1e3).toFixed(1), "#7f1d1d"]]); }
  }
  const I = {
    title: "Дулаан хангамжийн үр ашиг: эх үүсвэрээс хэрэглэгч хүртэлх тэнцэл (Sankey), дулааны тоолуур, буцах усны температур, хэмнэлтийн арга хэмжээний эдийн засаг",
    goal: "Дүүргийн дулаан хангамжийн <b>жилийн дулааны тэнцэл</b>-ийг эх үүсвэр → дамжуулах → ЦТП → түгээх → барилга → ашигтай хэрэглээ гэсэн гинжээр (Sankey) байгуулж алдагдлыг (тусгаарлалт, гоожилт, хэт халаалт, тэнцвэргүй байдал) тоон үнэлэх; <b>дулааны тоолуур</b>-ын хэмжилтийн алдааг EN 1434-ийн MPE-тэй харьцуулах; <b>буцах усны температур</b>-ыг бууруулах нөлөөг (зарцуулалт, насосны цахилгаан, алдагдал, ДЦС-ын цахилгаан) үнэлэх; <b>хэмнэлтийн арга хэмжээ</b>-ний хөрөнгө оруулалт, хэмнэлт, <b>эргэн төлөгдөх хугацаа, NPV</b>-г харьцуулж эрэмбэлэх.",
    kit: ["Эх үүсвэр ба сүлжээний жилийн тоолуурын өгөгдөл", "Хэт авианы дулааны тоолуур (2-р анги, Pt500 хос), лавлагаа стенд", "Сүлжээний паспорт: урт, DN, тусгаарлалтын байдал, нэмэлт тэжээл", "Арга хэмжээний өртгийн тооцоо (жишээ үнэ)"],
    theory: "<p><b>Тэнцэл:</b> Q<sub>эх</sub> = Q<sub>ашиг</sub> + Q<sub>хэт</sub> + Q<sub>тэнцв</sub> + Q<sub>түг</sub> + Q<sub>дамж</sub> + Q<sub>гоож</sub>; сүлжээний ашигт үйл η = Q<sub>ашиг</sub>/Q<sub>эх</sub>. Хоолойн алдагдал q = Δt/ΣR (чийгтэй хөвөн λ ≈ 0.13 ↔ ППУ 0.033), гоожилт Q = m·c·(t<sub>дун</sub> − t<sub>х.ус</sub>), норм 0.25 % V<sub>сүлжээ</sub>/ц.</p>" +
      "<p><b>Тоолуур:</b> Q = ∫ρ·V̇·(h<sub>1</sub> − h<sub>2</sub>)dt ≈ V·ρ·c<sub>p</sub>·Δθ; EN 1434 2-р анги MPE: E<sub>f</sub> = 2 + 0.02·q<sub>p</sub>/q (≤ 5 %), E<sub>t</sub> = 0.5 + 3·Δθ<sub>min</sub>/Δθ, E<sub>c</sub> = 0.5 + Δθ<sub>min</sub>/Δθ (Δθ<sub>min</sub> = 3 К) — бага Δθ, бага урсгалд алдаа огцом өснө.</p>" +
      "<p><b>Буцах усны t:</b> G = Q/(c·(τ<sub>1</sub> − τ<sub>2</sub>)) — τ<sub>2</sub> буурахад зарцуулалт, насосны цахилгаан (∝ G³), буцах шугамын алдагдал буурч, ДЦС-ын сорогчийн даралт буурснаар цахилгаан үйлдвэрлэл өснө (жишээ: +0.2 %/°C).</p>" +
      "<p><b>Эдийн засаг:</b> энгийн эргэн төлөгдөх = I/S; NPV = −I + Σ S/(1+i)<sup>t</sup> (i = 10 %, 15 жил). Үнэ, өртөг — сургалтын жишээ утга.</p>",
    safety: "Тоолуур суурилуулах/шалгахад шугамыг хааж даралтгүй болгох, Pt500 мэдрэгчийг гильзэнд хийх; пломбыг эвдэхгүй; камерт орохдоо хийн шинжилгээ.",
    steps: ["Одоогийн байдлын жилийн дулааны тэнцлийг (Sankey) байгуулна", "Дулааны тоолуурын туршилт: Δθ ба урсгалаас хамаарах алдааг MPE-тэй харьцуулна", "Буцах усны температурын нөлөөг үнэлнэ", "Тусгаарлалт солих, ИТП автоматжуулалт, тэнцвэржүүлэлтийн арга хэмжээг туршина", "Арга хэмжээ бүрийн хөрөнгө оруулалт, хэмнэлт, эргэн төлөгдөх хугацаа, NPV-г харьцуулна", "Эрэмбэлж зөвлөмж гаргана"],
    params: [
      { k: "Q", n: "Ашигтай хэрэглээ (жил)", u: "мян Гкал", min: 100, max: 1500, step: 10, v: 500 },
      { k: "dam", n: "Эвдэрсэн/чийгтэй тусгаарлалт", u: "%", min: 0, max: 80, step: 1, v: 35 },
      { k: "mk", n: "Нэмэлт тэжээл (гоожилт)", u: "% V/ц", min: 0.1, max: 2, step: 0.05, v: 0.35 },
      { k: "t2", n: "Буцах усны дундаж t₂", u: "°C", min: 35, max: 65, step: 1, v: 55 },
      { k: "auto", n: "Автомат ИТП-тэй барилга", u: "%", min: 0, max: 100, step: 5, v: 30 },
      { k: "bal", n: "Сүлжээ тэнцвэржсэн", bool: true, v: false },
      { k: "dth", n: "Тоолуур: Δθ", u: "К", min: 3, max: 80, step: 1, v: 20 },
      { k: "qr", n: "Тоолуур: q / q_p", u: "%", min: 2, max: 120, step: 1, v: 30 },
      { k: "price", n: "Дулааны өртөг (жишээ)", u: "₮/Гкал", min: 15000, max: 80000, step: 1000, v: 35000 },
      { k: "gv", n: "График", opts: [["sk", "Тэнцлийн бүрэлдэхүүн"], ["meter", "Тоолуурын алдаа (MPE)"], ["ret", "Буцах усны t-ийн нөлөө"], ["econ", "Арга хэмжээний NPV"]], v: "sk" },
    ],
    actions: [{ k: "bal", n: "Тэнцэл байгуулах", icon: "list", pri: true }, { k: "meter", n: "Тоолуурын туршилт", icon: "search" }, { k: "m1", n: "Тусгаарлалт солих", icon: "settings" }, { k: "m2", n: "ИТП автоматжуулах", icon: "zap" }, { k: "m3", n: "Тэнцвэржүүлэх", icon: "target" }, { k: "econ", n: "Эдийн засгийн харьцуулалт", icon: "check" }],
    chart: { x: "Тэнцлийн бүрэлдэхүүн", y: "мян Гкал/жил", type: "bar", series: [] },
    cols: ["Үзүүлэлт / арга хэмжээ", "Утга", "Нэгж / ΔQ, Гкал", "Хөрөнгө, сая ₮", "Хэмнэлт, сая ₮/жил", "Эргэн төлөгдөх, жил", "NPV, сая ₮"],
    view: { pos: [-0.6, 6.4, 13.6], target: [-0.6, 2.0, -0.8] },
    reset() { meterPts = []; base = Object.assign({}, bal().P); X.result(null); setChart(); dirty = true; },
    onParam(k) { if (k === "dth" || k === "qr") X.step(1); if (k === "t2") X.step(2); setChart(); dirty = true; },
    onAction(k) {
      const b = bal();
      if (k === "bal") { base = Object.assign({}, b.P); [["Ашигтай хэрэглээ", b.use], ["Хэт халаалт (автоматгүй ИТП)", b.over], ["Гидравлик тэнцвэргүй байдал", b.imb], ["Түгээх сүлжээний алдагдал", b.dist], ["Дамжуулах сүлжээний алдагдал", b.trans], ["Гоожилт (нэмэлт тэжээл)", b.leak], ["Эх үүсвэрийн гаргалт", b.src], ["Түлш (η 0.88)", b.fuel]].forEach(([n, v]) => X.row([n, nf(v / 1e3, 1), "мян Гкал", "—", "—", "—", "—"]));
        X.row(["Сүлжээний ашигт үйл", nf(b.eta * 100, 1), "%", "—", "—", "—", "—"]); X.setParam("gv", "sk"); X.step(0);
        X.result(`<b>Тэнцэл:</b> эх үүсвэр ${nf(b.src / 1e3, 0)} мян Гкал-ийн <b>${nf(b.eta * 100, 1)} %</b> нь ашигтай хэрэглээ; хамгийн том алдагдал — ${[["түгээх сүлжээ", b.dist], ["дамжуулах", b.trans], ["гоожилт", b.leak], ["хэт халаалт", b.over], ["тэнцвэргүй", b.imb]].sort((a, c) => c[1] - a[1]).slice(0, 2).map(([n, v]) => `${n} ${nf(v / 1e3, 1)} мян`).join(", ")} Гкал. Сүлжээний ус ${nf(b.Vn, 0)} м³, нэмэлт тэжээл ${nf(b.mkm3, 0)} м³/ц.`); }
      else if (k === "meter") { const m = mpe(+X.p.dth, +X.p.qr); for (let i = 0; i < 5; i++) { const ef = (m.Ef / 2.5) * R.g(), et = (0.08 / +X.p.dth) * 100 * R.g() + 0.3 * R.g(), err = ef + et; const Qref = 50 + 10 * R(); meterPts.push([+X.p.dth, Math.abs(err)]);
          X.row([`Тоолуур #${i + 1}: Δθ ${X.p.dth} К, q ${X.p.qr} % q_p`, nf(Qref, 2) + " → " + nf(Qref * (1 + err / 100), 2), "кВт·ц", "—", "—", `алдаа ${nf(err, 2)} %`, `MPE ±${nf(m.E, 2)} % ${Math.abs(err) <= m.E ? "✔" : "✖"}`]); }
        X.setParam("gv", "meter"); X.note(`MPE = E_f ${nf(m.Ef, 2)} + E_t ${nf(m.Et, 2)} + E_c ${nf(m.Ec, 2)} = ±${nf(m.E, 2)} %. Бага Δθ (≤ 5 К) ба q < 10 % q_p-д тоолуур итгэлгүй — зөв хэмжээтэй (q_p) тоолуур сонгох.`); X.step(1); }
      else if (k === "m1" || k === "m2" || k === "m3") { const sv = base; base = Object.assign({}, b.P); const e = econ(k); base = sv; if (k === "m1") X.setParam("dam", 8); if (k === "m2") X.setParam("auto", 95); if (k === "m3") X.setParam("bal", true);
        X.row([MEAS[k].n, "хэрэгжүүлэв", nf(e.dQ, 0), nf(e.inv / 1e6, 0), nf(e.sv / 1e6, 0), Number.isFinite(e.pb) ? nf(e.pb, 1) : "—", nf(e.npv / 1e6, 0)]); X.step(3); }
      else if (k === "econ") { const L = ["m1", "m2", "m3", "m4", "m5"].map(econ).sort((a, c) => a.pb - c.pb); L.forEach((e) => X.row([e.n, "харьцуулалт", nf(e.dQ, 0), nf(e.inv / 1e6, 0), nf(e.sv / 1e6, 0), Number.isFinite(e.pb) ? nf(e.pb, 1) : "—", nf(e.npv / 1e6, 0)]));
        X.setParam("gv", "econ"); X.result(`<b>Эрэмбэ</b> (эргэн төлөгдөх хугацаагаар): ${L.map((e, i) => `${i + 1}. ${e.n} — ${Number.isFinite(e.pb) ? nf(e.pb, 1) + " жил" : "хэмнэлтгүй"}, NPV ${nf(e.npv / 1e9, 2)} тэрбум ₮`).join("; ")}. Хямд «зөөлөн» арга хэмжээ (тэнцвэржүүлэлт, гоожилт) эхэнд, их хөрөнгийн (тусгаарлалт) — NPV-ээр шийднэ.`); X.step(4); X.step(5); }
      setChart(); dirty = true;
    },
    tick(dt) {
      plant.tick(dt); const b = bal(); dP.set(true, 1 + b.G / 2000); dR.set(true, 1 + b.G / 2000); dP.tick(dt); dR.tick(dt); leakS.set(b.P.mk > 0.3, [-2.2, 0.35, 1.25], clamp(b.P.mk / 2, 0.15, 0.6)); leakS.tick(dt);
      if (gT(dt) || dirty) { dirty = false; wetSeg.visible = b.P.dam > 0.05; wetSeg.scale.y = clamp(b.P.dam / 0.5, 0.2, 2); tR.color.copy(X.col(tcol(b.P.t2)));
        blds.forEach((h) => h.tint(b.P.auto < 0.5 ? "#ffe4cc" : "#ffffff", (1 - b.P.auto) * 0.3)); sankey(b);
        const m = mpe(+X.p.dth, +X.p.qr); mS.set([`Δθ ${X.p.dth} К  q ${X.p.qr}%`, `MPE ±${nf(m.E, 1)} %`]); setL(lbS, `Эх үүсвэр ${nf(b.src / 1e3, 0)} мян Гкал · η_сүлжээ ${nf(b.eta * 100, 1)} %`); }
    },
    read() {
      const b = bal(), m = mpe(+X.p.dth, +X.p.qr);
      return [["Эх үүсвэрийн гаргалт", nf(b.src / 1e3, 1), "мян Гкал"], ["Ашигтай хэрэглээ", nf(b.use / 1e3, 1), "мян Гкал"], ["Сүлжээний η", nf(b.eta * 100, 1), "%"], ["Түгээх / дамжуулах алдагдал", `${nf(b.dist / 1e3, 1)} / ${nf(b.trans / 1e3, 1)} мян Гкал`],
        ["Гоожилт (нэмэлт тэжээл)", `${nf(b.mkm3, 0)} м³/ц · ${nf(b.leak / 1e3, 1)} мян Гкал`], ["Хэт халаалт + тэнцвэргүй", nf((b.over + b.imb) / 1e3, 1), "мян Гкал"], ["Сүлжээний зарцуулалт (дундаж)", nf(b.G, 0), "т/ц"], ["Насосны цахилгаан", nf(b.pumpE / 1e3, 1), "ГВт·ц"],
        ["Тоолуурын MPE", `±${nf(m.E, 2)} % (E_f ${nf(m.Ef, 1)}, E_t ${nf(m.Et, 1)})`], ["Жилийн алдагдлын өртөг", nf((b.src - b.use) * +X.p.price / 1e9, 2), "тэрбум ₮"]];
    },
    snap: () => ({ meterPts }),
    load(s) { if (!s) return; meterPts = Array.isArray(s.meterPts) ? s.meterPts.slice(-50) : []; setChart(); dirty = true; },
  };
  shadow(plant.g); shadow(mt);
  return I;
};

L.sim("dh", (X, mode, sub) => (ME[mode] || ME.net)(X, sub));
})();
