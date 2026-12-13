/* surgalt.mn — лабораторийн хөдөлгүүр «wproc»: хаягдал боловсруулах технологи (их сургуулийн бакалаврын түвшин).
   biogas  — агааргүй задралын CSTR реактор: тэжээл (бууц, хүнсний хаягдал, бохир усны лаг, сүрэл), горим 20/35/55 °C,
             HRT, OLR, C/N, pH; динамик загвар (1-р эрэмбийн гидролиз → ДТХ → Монод–Халдейн метанжилт, pH/NH₃ саатал),
             Chen–Hashimoto (1978)-ийн тэгшитгэл, хийн сав, CHP, УБ-ын уур амьсгалд халаалтын хэрэгцээ;
   airctl  — утааны хий цэвэрлэх шугам: циклон (Лапплийн d50, ширхгийн үр ашиг), ууттай шүүлтүүр (ΔP = ΔP₀ + μαWV, импульсийн
             цэвэрлэгээ), цахилгаан шүүлтүүр (Дойч–Андерсон, Потенье цэнэг, эсэргүүцэл), шохойн нойтон скруббер (SO₂), ширхгийн
             хэмжээний лог-хэвийн тархалт, яндангийн анализатор, хязгаар;
   thermal — сараалжтай шатаах зуух (элементийн найрлагаас LHV, агаар, утааны хий, 850 °C / 2 с, уурын зуух, цахилгаан),
             Таннерын гурвалжин; пиролизийн хоолой зуух (Аррениусын задрал, нүүрс/тос/хийн гарц температур, халаах хурдаас);
   mfa     — Улаанбаатар хотын хаягдлын материалын урсгал (Санкей), цуглуулалтын маршрут (хамгийн ойрын хөрш + 2-opt),
             хогийн цэгийн эзэлхүүн, насжилт, IPCC FOD метан, хүлэмжийн хийн тэнцэл, сценари.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (загварууд масштабтай). Кадр бүрд геометр/материал үүсгэхгүй;
   канвасыг зөвхөн өөрчлөгдсөн үед дахин зурна. */
(() => {
"use strict";
const SG = window.SGLab; if (!SG) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const lg = (v) => Math.log10(Math.max(v, 1e-12));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
// own — энэ туршилтын өөрийн материал (өнгийг нь өөрчилж болно; X.g-тэй хамт core чөлөөлнө)
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const glow = (X, hex, op = 0.6) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null;
// seg(mesh, a, b) — суурь нь y=0, өндөр нь 1 мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 12 }, o || {}));
// setC — own() материалын өнгийг зөвхөн өөрчлөгдсөн үед шинэчилнэ (кадр бүрд THREE.Color үүсгэхгүй)
const setC = (X, m, hex) => { if (m._h !== hex) { m._h = hex; m.color.copy(X.col(hex)); } };
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const setS = (scr, lines) => { const key = lines.join("|"); if (scr._s !== key) { scr._s = key; scr.set(lines); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
function interp(xs, ys, x) { const n = xs.length; if (!n) return NaN; if (x <= xs[0]) return ys[0]; for (let i = 1; i < n; i++) if (x <= xs[i]) { const d = xs[i] - xs[i - 1]; return d > 0 ? lerp(ys[i - 1], ys[i], (x - xs[i - 1]) / d) : ys[i]; } return ys[n - 1]; }
// erf (Абрамовиц–Стеган 7.1.26) — лог-хэвийн тархалтын хуримтлагдсан функц
function erf(x) { const s = x < 0 ? -1 : 1; x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); return s * (1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)); }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, logx, logy, xt, yt, xl, yl, lines, fs}) → {sx, sy, X0, Y0, pw, ph}
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b;
  const fx = o.logx ? lg : (v) => v, fy = o.logy ? lg : (v) => v;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, A = fx(xa), B = fx(xb), C = fy(ya), D = fy(yb);
  const sx = (v) => X0 + (fx(v) - A) / (B - A) * pw, sy = (v) => Y0 + ph - (fy(v) - C) / (D - C) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = "#e2e8f0"; c.font = F(fs, 600);
  const xt = o.xt || (o.logx ? [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].filter((v) => v >= xa - 1e-9 && v <= xb + 1e-9) : ticks(xa, xb, o.nx || 5));
  const yt = o.yt || (o.logy ? [0.001, 0.01, 0.1, 1, 10, 100, 1000].filter((v) => v >= ya * 0.999 && v <= yb * 1.001) : ticks(ya, yb, o.ny || 4));
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = "#475569"; c.fillText(o.yf ? o.yf(v) : String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = "#475569"; c.fillText(o.xf ? o.xf(v) : String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  if (o.under) o.under(sx, sy, X0, Y0, pw, ph);
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let pen = false; for (const p of s.pts) { if (!Number.isFinite(p[1])) { pen = false; continue; } const X1 = sx(p[0]), Y1 = sy(p[1]); if (pen) c.lineTo(X1, Y1); else { c.moveTo(X1, Y1); pen = true; } } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { if (!Number.isFinite(p[1])) continue; c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? (ln.left ? X0 + 6 : X0 + pw - 6) : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.9, 700), c: ln.c || "#e11d48", a: ln.y != null ? (ln.left ? "left" : "right") : "left", b: ln.y != null ? "bottom" : "top", halo: "#ffffff" });
  }
  if (o.over) o.over(sx, sy, X0, Y0, pw, ph);
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
// legend(ctx, x, y, [[нэр, өнгө], …], fs) — хэвтээ тайлбар
function legend(c, x, y, items, fs = 16) { c.font = F(fs, 700); let cx = x; for (const [n, col] of items) { c.fillStyle = col; c.fillRect(cx, y - fs * 0.25, fs * 1.1, fs * 0.5); txt(c, n, cx + fs * 1.4, y, { f: F(fs, 700), c: "#1e293b" }); cx += fs * 2.2 + c.measureText(n).width; } }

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
// хоолой: цэгүүдийн дагуу шулуун хэсгүүд + тохойн бөмбөлөг (X.g координат)
function pipe(X, pts, r, c, o) {
  const g = new T.Group(), m = typeof c === "string" ? X.mat(c, o || { m: 0.5, r: 0.4 }) : c;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], s = rod(X, r, m); seg(s, a[0], a[1], a[2], b[0], b[1], b[2]); g.add(s); }
  for (let i = 1; i < pts.length - 1; i++) { const k = X.sphere(r * 1.02, m, { seg: 10 }); k.position.set(...pts[i]); g.add(k); }
  X.g.add(g); return g;
}
// хаалт (фланц) — хоолойн тойрог
function flange(X, r, c = "#64748b") { const f = X.cyl(r, r, 0.06, c, { m: 0.6, r: 0.4, seg: 18 }); return f; }

const WP = {};
// YM, YA — метанжуулагч/ацидогенийн гарц; KX — Контуагийн хагас ханалтын коэффициент (г ХХТ/г биомасс), KI — Халдейн саатал (г ХХТ/л), KAC — цууны хүчлийн Ka
const YM = 0.05, YA = 0.05, KX = 1.5, KI = 6.0, KAC = 10 ** -4.76, PATM = 0.86; // УБ (1350 м): агаарын даралт ≈ 86–87 кПа

/* ======================= biogas — агааргүй задралын CSTR реактор ======================= */
WP.biogas = (X) => {
  // тэжээл: ts — ердийн хуурай бодис %, vsts — ОБ/ХБ, B0 — хамгийн их метаны гарц м³ CH₄/кг ОБ (BMP), cv — ХХТ/ОБ, kh — гидролизын тогтмол 35 °C-д,
  // cn — C/N, alk — нийт шүлтлэг г CaCO₃/л (ts үед), ain — тэжээл дэх ДТХ г ХХТ/л, nh — тэжээл дэх N-ийн аммонийн хэсэг, h2s — ppm
  const FEED = {
    cow: { n: "Үхрийн бууц", sh: "Бууц", ts: 10, vsts: 0.80, B0: 0.24, cv: 1.40, ch4: 0.57, kh: 0.13, cn: 19, alk: 9.0, ain: 1.2, nh: 0.5, h2s: 2500, c: "#5e4426" },
    food: { n: "Хүнсний хаягдал (нухсан)", sh: "Хүнс", ts: 12, vsts: 0.90, B0: 0.42, cv: 1.55, ch4: 0.60, kh: 0.35, cn: 15, alk: 2.4, ain: 3.0, nh: 0.1, h2s: 900, c: "#9a6a30" },
    sludge: { n: "Бохир усны лаг (анхдагч + идэвхт)", sh: "Лаг", ts: 5, vsts: 0.72, B0: 0.31, cv: 1.48, ch4: 0.64, kh: 0.22, cn: 8, alk: 3.5, ain: 0.6, nh: 0.3, h2s: 3000, c: "#45443c" },
  };
  const STRAW = { B0: 0.22, cv: 1.20, ch4: 0.52, kh: 0.06, cn: 80 };
  const TEMP = { psy: { n: "Психрофил 20 °C", T: 20 }, meso: { n: "Мезофил 35 °C", T: 35 }, thermo: { n: "Термофил 55 °C", T: 55 } };
  const AMB = { jan: { n: "1-р сар (дундаж ≈ −21.5 °C)", T: -21.5 }, apr: { n: "4-р сар (≈ +2 °C)", T: 2 }, jul: { n: "7-р сар (≈ +18.5 °C)", T: 18.5 }, des: { n: "Тооцооны хүйтэн (−39 °C)", T: -39 } };
  const VR = 600, AREA = 395, UVAL = 0.30, CPW = 4.18, VGH = 300, PEL = 160, ETA_E = 0.38, ETA_T = 0.45, LHV_CH4 = 9.97, ETA_B = 0.88;
  const FDIV = 0.35 * (1 - YA) * (1 - 1.42 * YM); // м³ CH₄ / кг ХХТ (задарсан) — биомассын хэсгийг хассан
  const QCH4MAX = PEL * 24 / (ETA_E * LHV_CH4); // CHP-ийн нэрлэсэн CH₄ хэрэглээ, м³/хон

  // параметрээс оролт
  function inp() {
    const f = FEED[X.p.feed] || FEED.cow, s = clamp(X.p.straw / 100, 0, 0.6), Tr = (TEMP[X.p.temp] || TEMP.meso).T, ts = clamp(X.p.ts, 1, 20);
    const S0 = ts * 10 * f.vsts, th = 1.04 ** (Tr - 35);
    const fa = f.B0 / (f.cv * FDIV), fb = STRAW.B0 / (STRAW.cv * FDIV);
    const Ca = 0.5 * S0 * (1 - s), Cb = 0.5 * S0 * s, Na = Ca / f.cn, Nb = Cb / STRAW.cn, Ntot = Na + Nb;
    const wB = (1 - s) * f.B0, wS = s * STRAW.B0;
    return { f, s, T: Tr, ts, S0, Sa: fa * S0 * (1 - s), Sb: fb * S0 * s, cva: f.cv, cvb: STRAW.cv, ka: f.kh * th, kb: STRAW.kh * th,
      Ntot, Nin: Ntot * f.nh * (1 - s), CN: (Ca + Cb) / Math.max(1e-6, Ntot), Zin: f.alk * ts / f.ts * (1 - s * 0.9), Ain: f.ain * ts / f.ts * (1 - s),
      ch4: (f.ch4 * wB + STRAW.ch4 * wS) / Math.max(1e-6, wB + wS), B0: wB + wS, h2s: f.h2s * (1 - s * 0.7) };
  }
  const mu = (Tr) => Math.max(0.02, 0.013 * Tr - 0.129); // Chen–Hashimoto: μm = 0.013·T − 0.129, хон⁻¹
  // дасан зохицсон тариалгатай реакторын эхний төлөв (θ хоногийн тогтвортой төлөвт ойролцоо)
  function newState(p, th = 25) {
    const D = 1 / th, Sa = p.Sa / (1 + p.ka * th), Sb = p.Sb / (1 + p.kb * th), rh = p.ka * Sa + p.kb * Sb, rA = (p.cva * p.ka * Sa + p.cvb * p.kb * Sb) * (1 - YA) + D * p.Ain;
    const rN = p.Ntot / Math.max(1e-6, p.S0) * rh * 0.9;
    return { Sa, Sb, A: 0.5, Xm: 1.3 * YM * rA / (D + 0.1 * mu(p.T)), N: p.Nin + rN / D, Z: p.Zin + 3.57 * rN / D, pH: 7.2, pco2: 0.35, ch4: 0, co2: 0, rA: 0, rM: 0, fan: 0, rV: 0 };
  }
  // нэг алхам (хагас далд Эйлер — хатуу системд тогтвортой); D — шингэлэлтийн хурд 1/HRT, k — тэжээлийн концентрацын коэффициент
  function step(s, p, D, dt, k) {
    const pH = s.pH, IpH = pH >= 7 ? 1 : Math.exp(-3 * (pH - 7) ** 2), Ih = pH >= 5.6 ? 1 : Math.exp(-3 * ((pH - 5.6) / 1.2) ** 2);
    const pKa = 0.09018 + 2729.92 / (p.T + 273.15), fan = s.N / (1 + 10 ** (pKa - pH)), Inh = 1 / (1 + fan / 0.45);
    const In = p.CN > 30 ? 1 / (1 + ((p.CN - 30) / 25) ** 2) : 1, m = mu(p.T), q = m / YM * IpH * Inh * In;
    const ra = p.ka * s.Sa * Ih, rb = p.kb * s.Sb * Ih, rA = (p.cva * ra + p.cvb * rb) * (1 - YA);
    s.Sa = (s.Sa + dt * D * p.Sa * k) / (1 + dt * (D + p.ka * Ih));
    s.Sb = (s.Sb + dt * D * p.Sb * k) / (1 + dt * (D + p.kb * Ih));
    const kA = q * s.Xm / (KX * s.Xm + s.A + s.A * s.A / KI); // Контуа–Халдейн: K = KX·X — өтгөн тэжээлд ДТХ илүү хуримтлагдана
    s.A = (s.A + dt * (D * p.Ain * k + rA)) / (1 + dt * (D + kA));
    const rM = kA * s.A;
    s.Xm = Math.max(1e-4, (s.Xm + dt * YM * rM) / (1 + dt * (D + 0.1 * m)));
    const rN = p.Ntot / Math.max(1e-6, p.S0) * (ra + rb) * 0.9;
    s.N = (s.N + dt * (D * p.Nin * k + rN)) / (1 + dt * D);
    s.Z = (s.Z + dt * (D * p.Zin * k + 3.57 * rN)) / (1 + dt * D);
    const ch4 = 0.35 * (1 - 1.42 * YM) * rM, co2 = ch4 * (1 - p.ch4) / p.ch4 + 0.08 * Math.max(0, rA - rM);
    s.ch4 = ch4; s.co2 = co2; s.rA = rA; s.rM = rM; s.fan = fan; s.rV = ra + rb;
    s.pco2 = clamp(co2 / Math.max(1e-6, ch4 + co2), 0.2, 0.9) * PATM;
    // pH — цэнэгийн тэнцэл: шүлтлэг Z (экв/л) = [HCO₃⁻] + [Ac⁻]; [HCO₃⁻] = a/[H⁺] (a = K₁·K_H·p_CO₂), [Ac⁻] = C·Ka/(Ka + [H⁺]) →
    // Z·H² + (Z·Ka − a − C·Ka)·H − a·Ka = 0 — квадрат тэгшитгэлийн эерэг шийд (тоон алдаагүй хэлбэрээр)
    const KH = 0.034 * Math.exp(2400 * (1 / (p.T + 273.15) - 1 / 298.15)), a = 10 ** -(6.35 - 0.0035 * (p.T - 25)) * KH * Math.max(1e-4, s.pco2), VT = s.A / 64, Ze = Math.max(1e-5, s.Z / 50);
    const b = Ze * KAC - a - VT * KAC, sq = Math.sqrt(b * b + 4 * Ze * a * KAC), H = b > 0 ? 2 * a * KAC / (b + sq) : (sq - b) / (2 * Ze);
    s.pH = clamp(fin(-Math.log10(H), 7), 3.5, 9);
  }
  // Chen–Hashimoto: γv = B0·S0/θ·(1 − K/(θ·μm − 1 + K)), K = 0.6 + 0.0206·e^(0.051·S0)
  function chen(p, th) { const K = 0.6 + 0.0206 * Math.exp(0.051 * Math.min(p.S0, 150)), m = mu(p.T), d = th * m - 1 + K; if (th * m <= 1 || d <= 0) return 0; return Math.max(0, p.B0 * p.S0 / th * (1 - K / d)); }

  /* ---- 3D ---- */
  const DX = -2.7, DZ = -0.3, R = 1.5, H = 3.3, HS = 2.75, CUT = 1.35, C0 = 0.18; // реактор; CUT — зүсэлтийн өнцөг (камер тийш)
  const th0 = C0 + CUT / 2, thL = TAU - CUT;
  const steel = X.mat("#9aa3ad", { m: 0.75, r: 0.35 }), dark = X.mat("#334155", { m: 0.4, r: 0.5 }), pipeM = X.mat("#8b97a5", { m: 0.65, r: 0.35 });
  X.add(X.cyl(R + 0.12, R + 0.16, 0.14, "#a8a29e", { r: 0.9 }), DX, 0, DZ); // суурь
  const shellM = own(X, "#5f7f6a", { m: 0.35, r: 0.55, side: 1 });
  const shG = new T.CylinderGeometry(R, R, H, 56, 1, true, th0, thL); shG.translate(0, H / 2, 0);
  const shell = X.add(new T.Mesh(shG, shellM), DX, 0.14, DZ); X.tag(shell, "Реактор (CSTR) — 600 м³, дулаалгатай ган сав (загвар 1:60, зүсэлттэй)");
  const inG = new T.CylinderGeometry(R - 0.1, R - 0.1, H, 56, 1, true, th0, thL); inG.translate(0, H / 2, 0);
  X.add(new T.Mesh(inG, X.mat("#7c8794", { m: 0.5, r: 0.5, side: 2 })), DX, 0.14, DZ);
  [th0, th0 + thL].forEach((a) => { const e = X.box(0.1, H, 0.1, "#e7e5e4", { r: 0.9 }); e.position.set(DX + Math.sin(a) * (R - 0.05), 0.14, DZ + Math.cos(a) * (R - 0.05)); e.rotation.y = a; X.g.add(e); });
  [0.9, 1.9, 2.9].forEach((y) => { const b = new T.Mesh(new T.TorusGeometry(R + 0.015, 0.03, 6, 56, thL), steel); b.rotation.x = -Math.PI / 2; b.rotation.z = th0 - Math.PI / 2; b.position.set(DX, 0.14 + y, DZ); X.g.add(b); });
  // шлам (зүсэлттэй) — өнгө тэжээл, төлөвөөс хамаарна
  const slM = own(X, "#5e4426", { r: 0.35, m: 0.05, side: 1 });
  const slG = new T.CylinderGeometry(R - 0.11, R - 0.11, HS, 48, 1, false, th0, thL); slG.translate(0, HS / 2, 0);
  X.add(new T.Mesh(slG, slM), DX, 0.15, DZ);
  [th0, th0 + thL].forEach((a) => { const pg = new T.PlaneGeometry(R - 0.11, HS); pg.translate((R - 0.11) / 2, HS / 2, 0); const pl = new T.Mesh(pg, slM); pl.position.set(DX, 0.15, DZ); pl.rotation.y = a - Math.PI / 2; X.g.add(pl); });
  // дээвэр (конус, зүсэлттэй) ба хийн бүс
  const rfG = new T.ConeGeometry(R + 0.06, 0.7, 56, 1, true, th0, thL); rfG.translate(0, 0.35, 0);
  X.add(new T.Mesh(rfG, own(X, "#6b8a76", { m: 0.4, r: 0.5, side: 1 })), DX, 0.14 + H, DZ);
  // холигч: мотор, гол, сэнс
  X.add(X.cyl(0.22, 0.22, 0.45, "#1e3a5f", { m: 0.4 }), DX, 0.14 + H + 0.62, DZ);
  X.add(X.box(0.5, 0.12, 0.5, dark), DX, 0.14 + H + 0.5, DZ);
  const shaft = X.add(X.cyl(0.045, 0.045, H + 0.2, steel, { seg: 10 }), DX, 0.6, DZ);
  const imp = new T.Group(); X.add(imp, DX, 0.95, DZ);
  imp.add(X.cyl(0.1, 0.1, 0.16, dark));
  for (let i = 0; i < 3; i++) { const bl = X.box(0.62, 0.05, 0.2, X.mat("#cbd5e1", { m: 0.7, r: 0.3 })); bl.geometry.translate(0.36, 0.05, 0); bl.rotation.y = i * TAU / 3; bl.rotation.x = 0.35; imp.add(bl); }
  const imp2 = imp.clone(); X.add(imp2, DX, 2.0, DZ);
  X.tag(shaft, "Механик холигч — 2 давхар сэнс, 10–30 эрг/мин (шлам жигд, хөөс, тунадасгүй)");
  // халаах ороомог (шламан дотор, хананы ойролцоо)
  // халаах ороомог: эргэлт бүр зүсэлтийн хоёр нүүрний хооронд (зүсэлтэнд хөндлөн огтлол нь харагдана)
  const coilM = own(X, "#7f1d1d", { m: 0.6, r: 0.4, e: "#ff4b1f", ei: 0 }), coilG = new T.TorusGeometry(R - 0.24, 0.05, 6, 64, thL - 0.02);
  for (let i = 0; i < 6; i++) { const c = new T.Mesh(coilG, coilM); c.rotation.x = -Math.PI / 2; c.rotation.z = th0 + 0.01 - Math.PI / 2; c.position.set(DX, 0.5 + i * 0.32, DZ); X.g.add(c); X.tag(c, "Халаах ороомог (хананы дагуу) — CHP-ийн халуун ус 70–90 °C"); }
  // мэдрэгч
  [[0.65, "#e11d48"], [-0.7, "#2563eb"]].forEach(([dx, c]) => { X.add(X.cyl(0.035, 0.035, 1.6, c, { seg: 8 }), DX + dx, 0.14 + H - 0.9, DZ - 0.5); X.add(X.cyl(0.07, 0.07, 0.25, "#1f2937"), DX + dx, 0.14 + H + 0.4, DZ - 0.5); });
  // хийн бөмбөлөг (шламын гадаргууд)
  const bub = X.bubbles({ x: DX - 0.35, z: DZ - 0.55, r: 0.75, y0: 0.15 + HS - 0.25, y1: 0.15 + HS + 0.12, size: 0.05, n: 50, speed: 0.35, color: "#e7dccb" });
  // хөөс (ачаалал ихэд): CircleGeometry-ийн θ өнцөг X-ээр −90° эргүүлэхэд цилиндрийн θ − π/2-д харгалзана
  const foam = X.add(new T.Mesh(new T.CircleGeometry(R - 0.12, 48, th0 - Math.PI / 2, thL), own(X, "#c8b48f", { r: 0.95 })), DX, 0.15 + HS + 0.01, DZ); foam.rotation.x = -Math.PI / 2; foam.visible = false;

  // тэжээлийн сав, насос
  const FX = -6.5, FZ = 0.7;
  const ftank = X.add(X.rbox(1.8, 1.2, 1.8, 0.06, "#a8a29e", { r: 0.9 }), FX, 0, FZ); X.tag(ftank, "Тэжээлийн сав (урьдчилан холих; өвөл дулаалгатай байранд)");
  const feedM = own(X, "#5e4426", { r: 0.4 });
  X.add(X.box(1.6, 0.02, 1.6, feedM), FX, 1.12, FZ);
  X.add(X.cyl(0.03, 0.03, 0.9, steel, { seg: 8 }), FX + 0.3, 0.6, FZ);
  X.add(X.cyl(0.14, 0.14, 0.3, "#1e3a5f", { m: 0.4 }), FX + 0.3, 1.25, FZ);
  const feedT = X.text("Тэжээл", { w: 0.75, size: 48, color: "#0f172a", bg: "#fef3c7" }); X.add(feedT, FX, 0.75, FZ + 0.92);
  const pump = X.add(X.cyl(0.24, 0.24, 0.42, "#2563eb", { m: 0.3 }), -5.0, 0.0, 1.35); X.tag(pump, "Шнек/эксцентрик насос — тэжээлийг өдөрт хэд хэдэн удаа шахна");
  X.add(X.box(0.45, 0.3, 0.3, "#1f2937"), -5.0, 0.42, 1.35);
  pipe(X, [[FX + 0.9, 0.3, FZ + 0.5], [-5.25, 0.3, 1.35]], 0.06, pipeM);
  pipe(X, [[-4.76, 0.25, 1.35], [-4.2, 0.25, 1.35], [-4.2, 0.6, 0.3], [DX - R + 0.05, 0.6, DZ + 0.1]], 0.06, pipeM);
  // гарцын (дижестат) сав
  const EX = -0.35, EZ = -2.35;
  const dgt = X.add(X.cyl(0.62, 0.62, 1.0, "#78716c", { r: 0.8 }), EX, 0, EZ); X.tag(dgt, "Дижестат (бордоо) — хадгалах сав");
  const dgs = X.add(new T.Mesh(new T.CircleGeometry(0.56, 24), own(X, "#3f3a2e", { r: 0.3 })), EX, 0.92, EZ); dgs.rotation.x = -Math.PI / 2;
  pipe(X, [[DX + 0.9, 0.15 + HS - 0.15, DZ - 1.15], [EX - 0.2, 0.15 + HS - 0.15, EZ + 0.1], [EX - 0.2, 1.0, EZ + 0.1]], 0.06, pipeM);
  // хийн сав (хөвөгч хонх, усан битүүмж)
  const GX = 1.75, GZ = -0.9, GR = 1.15;
  const wt = X.add(X.cyl(GR, GR, 1.7, X.mat("#64748b", { m: 0.5, r: 0.45, side: 2 }), { open: true, seg: 40 }), GX, 0, GZ);
  X.add(X.cyl(GR, GR, 0.04, "#475569"), GX, 0, GZ);
  const water = X.add(new T.Mesh(new T.RingGeometry(1.03, GR - 0.01, 40), own(X, "#3b82a6", { r: 0.15, op: 0.85, side: 1 })), GX, 1.55, GZ); water.rotation.x = -Math.PI / 2;
  X.tag(wt, "Усан битүүмжтэй сав — хонхны доод ирмэг усанд дүрэгдсэн");
  const bell = new T.Group(); X.add(bell, GX, 0.2, GZ);
  bell.add(X.cyl(1.0, 1.0, 1.55, X.mat("#1f2a37", { m: 0.45, r: 0.5, side: 2 }), { open: true, seg: 40 }));
  const btop = X.cyl(1.0, 1.0, 0.05, "#1f2a37", { m: 0.45, seg: 40 }); btop.position.y = 1.5; bell.add(btop);
  const stripe = X.cyl(1.005, 1.005, 0.12, "#f59e0b", { seg: 40, open: true }); stripe.position.y = 1.3; bell.add(stripe);
  X.tag(bell.children[0], "Хөвөгч хонх — хийгээр дүүрэхэд дээш өргөгдөнө (300 м³)");
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.5; X.add(X.cyl(0.04, 0.04, 3.5, steel, { seg: 8 }), GX + Math.sin(a) * 1.3, 0, GZ + Math.cos(a) * 1.3); }
  const ring = X.add(new T.Mesh(new T.TorusGeometry(1.3, 0.035, 6, 40), steel), GX, 3.5, GZ); ring.rotation.x = Math.PI / 2;
  pipe(X, [[DX, 0.14 + H + 0.62, DZ + 0.45], [DX, 4.55, DZ + 0.45], [GX - 1.4, 4.55, GZ + 0.3], [GX - 1.4, 0.35, GZ + 0.3], [GX - GR, 0.35, GZ + 0.3]], 0.055, X.mat("#ca8a04", { m: 0.4, r: 0.4 }));
  // бамбар
  const FLX = 0.75, FLZ = -3.0;
  const fst = X.add(X.cyl(0.09, 0.11, 2.9, steel, { seg: 12 }), FLX, 0, FLZ); X.tag(fst, "Бамбар — илүүдэл хийг шатаана (хийн сав дүүрэхэд)"); X.add(X.cyl(0.16, 0.12, 0.2, dark), FLX, 2.9, FLZ);
  const flame = new T.Group(); X.add(flame, FLX, 3.1, FLZ);
  const fo = new T.Mesh(new T.ConeGeometry(0.16, 0.8, 14, 1, true), glow(X, "#ff9d3d", 0.6)); fo.position.y = 0.4; flame.add(fo);
  const fi = new T.Mesh(new T.ConeGeometry(0.08, 0.4, 14, 1, true), glow(X, "#ffe08a", 0.8)); fi.position.y = 0.2; flame.add(fi);
  flame.visible = false;
  pipe(X, [[GX - 0.3, 0.35, GZ - 1.12], [GX - 0.3, 0.35, FLZ], [FLX + 0.12, 0.35, FLZ]], 0.04, X.mat("#ca8a04", { m: 0.4, r: 0.4 }));
  // CHP (когенерац)
  const CX = 4.9, CZ = 1.3;
  const chp = X.add(X.rbox(2.6, 1.35, 1.3, 0.05, "#e2e8f0", { m: 0.2, r: 0.5 }), CX, 0, CZ); X.tag(chp, "CHP — хийн хөдөлгүүр-генератор: 160 кВт(эл), ηэл 38 %, ηдул 45 %");
  for (let i = 0; i < 7; i++) X.add(X.box(0.04, 0.7, 0.02, "#94a3b8"), CX - 1.1 + i * 0.14, 0.35, CZ + 0.66);
  X.add(X.cyl(0.09, 0.09, 0.7, "#6b7280", { m: 0.6, seg: 12 }), CX - 0.6, 1.35, CZ - 0.35);
  const chpS = X.screen(0.95, 0.42, { px: 260, bg: "#06140d" }); X.add(chpS.mesh, CX + 0.55, 0.85, CZ + 0.66);
  const fan = X.add(new T.Mesh(new T.CircleGeometry(0.22, 6), X.mat("#475569", { m: 0.4, side: 2 })), CX + 0.75, 1.36, CZ); fan.rotation.x = -Math.PI / 2;
  pipe(X, [[GX + 0.9, 0.3, GZ + 0.9], [3.0, 0.3, CZ], [CX - 1.3, 0.3, CZ]], 0.04, X.mat("#ca8a04", { m: 0.4, r: 0.4 }));
  // удирдлагын самбар ба хийн анализатор
  const ctl = X.device({ w: 1.7, h: 1.15, d: 0.5, color: "#e5e7eb", screen: { w: 1.5, h: 0.78, y: 0.66, bg: "#06140d", px: 420 } }); X.add(ctl.g, -0.75, 0, 2.55); X.tag(ctl.g, "Удирдлагын самбар: T, pH, ДТХ, IA/PA");
  const ana = X.device({ w: 1.5, h: 1.0, d: 0.6, color: "#dbeafe", screen: { w: 1.3, h: 0.62, y: 0.6, bg: "#0b1220", fg: "#93c5fd", px: 380 } }); X.add(ana.g, 1.55, 0, 2.55); X.tag(ana.g, "Биохийн анализатор (ИУ: CH₄, CO₂; электрохими: H₂S)");
  // самбар (график)
  const bd = board(X, 5.0, 3.2, { px: 1280, y: 1.15 }); X.add(bd.g, 5.55, 0, -2.95); X.tag(bd.g, "Ажиллагааны явц: биохий, pH, IA/PA");
  const lblD = X.label("", [DX, 5.0, DZ]), lblG = X.label("", [GX, 3.95, GZ]), lblC = X.label("", [CX, 1.6, CZ + 0.3]), lblF = X.label("Тэжээлийн сав", [FX, 1.75, FZ]);

  /* ---- төлөв ---- */
  const NH = 720;
  let p = inp(), S = null, run = false, day = 0, acc = 0, hist = [], fill = 0.5, chpOn = true, flare = 0, shock = 0, tChange = 0, pending = false, lastLog = -1, recs = [], curve = null, cq = null, dose = 0;
  let qb = 0, qc = 0, Pel = 0, Qth = 0, Qneed = 0, rot = 0;
  const g4 = gate(4), g10 = gate(10);
  const D = () => 1 / clamp(X.p.hrt, 2, 120);
  const SHK = 3, SHD = 4; // шокон ачаалал: OLR × 3, 4 хоног
  // дасан зохицсон тариалга: сонгосон HRT-д тогтвортой бол тэр төлвөөс, үгүй бол аюулгүй HRT-д (≥ 40/60 хон) тогтворжсон төлвөөс эхэлнэ —
  // ингэснээр «Ажиллуулах»-д хэт ачааллын үед ДТХ хуримтлагдаж исэлдэх явц харагдана
  function healthy() {
    const q = inp(), h = clamp(X.p.hrt, 2, 120), safe = Math.max(h, X.p.temp === "psy" ? 60 : 40);
    for (const th of h < safe ? [h, safe] : [h]) { const s = newState(q, th); for (let i = 0; i < 1500; i++) step(s, q, 1 / th, 0.2, 1); if (th === safe || (s.pH > 6.9 && fos(s) < 0.6)) return s; }
    return newState(q, safe);
  }
  function heat(s) {
    const Ta = (AMB[X.p.amb] || AMB.jan).T, Tf = clamp(Ta + 12, 4, 20), qf = VR * D();
    const Qf = qf * 1000 * CPW * Math.max(0, p.T - Tf) / 86400, Ql = UVAL * AREA * Math.max(0, p.T - Ta) / 1000;
    return { Qf, Ql, Q: (Qf + Ql), Ta, Tf };
  }
  // IA/PA (Ripley, 1986): pH 5.75 хүртэл титрлэсэн хэсэг PA ≈ 0.80·HCO₃⁻, 5.75→4.3 хэсэг IA ≈ 0.19·HCO₃⁻ + 0.65·ДТХ (бүгд CaCO₃ экв.)
  function fos(s) { const V = 0.833 * s.A / 1.067, Hc = Math.max(0, s.Z - V); return clamp((0.19 * Hc + 0.65 * V) / Math.max(0.05, 0.8 * Hc + 0.093 * V), 0, 5); }
  function colorSlurry() { const sour = clamp((7.0 - S.pH) / 1.2, 0, 1); setC(X, slM, mix(p.f.c, "#8a8a3a", sour * 0.7)); setC(X, feedM, mix(p.f.c, "#c2a36b", p.s * 0.8)); }
  function simDay(dt) { // dt — хоног
    const n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const k = shock > 0 ? SHK : 1; step(S, p, D(), h, k); if (shock > 0) shock = Math.max(0, shock - h);
      // хийн сав: CHP ачааллыг дүүргэлтээр тохируулна (тэнцвэрт 50 %), 8 %-иас доош зогсоно, 30 %-д дахин асна, 98 %-д бамбар
      const xch = S.ch4 / Math.max(1e-6, S.ch4 + S.co2); qb = (S.ch4 + S.co2) * VR;
      if (fill < 0.08 || xch < 0.4) chpOn = false; else if (fill > 0.3 && xch > 0.45) chpOn = true; // хийн хөдөлгүүр CH₄ < 40 %-д ажиллахгүй
      const qmax = QCH4MAX / Math.max(0.2, xch); qc = chpOn ? clamp(qb + 3 * (fill - 0.5) * VGH, 0, qmax) : 0;
      fill += (qb - qc) * h / VGH; flare = 0; if (fill > 0.98) { flare = (fill - 0.98) * VGH / h; fill = 0.98; }
      fill = clamp(fill, 0, 0.98);
      Pel = qc * xch * LHV_CH4 * ETA_E / 24; Qth = qc * xch * LHV_CH4 * ETA_T / 24;
    }
  }
  function logRow(tag) {
    const xc = S.ch4 / Math.max(1e-6, S.ch4 + S.co2) * 100;
    X.row([tag || String(Math.round(day)), nf(X.p.hrt, 0), nf(p.S0 / X.p.hrt * (shock > 0 ? SHK : 1), 2), nf(qb, 0), nf(xc, 1), nf(S.A / 1.067, 2), nf(S.pH, 2), nf(fos(S), 2)]);
  }
  function startCurve() { p = inp(); cq = { i: 0, th: [4, 5, 6, 8, 10, 12, 15, 18, 21, 25, 30, 35, 40, 50, 60], pts: [] }; plotChen(); }
  function curveStep() { // тогтвортой төлвийн муруйг хэсэгчлэн (кадр бүрд 2 цэг) тооцоолно — UI түгжигдэхгүй
    if (!cq) return;
    for (let j = 0; j < 2 && cq.i < cq.th.length; j++, cq.i++) {
      const th = cq.th[cq.i], q = p, s = newState(q, th), days = Math.max(200, th * 7), n = Math.ceil(days / 0.2); // dt 0.2 хон — хагас далд схем, 0.05-тай ижил үр дүн
      for (let i = 0; i < n; i++) step(s, q, 1 / th, days / n, 1);
      cq.pts.push([th, s.ch4]);
    }
    curve = cq.pts.slice(); X.plotSet(0, curve);
    if (cq.i >= cq.th.length) cq = null;
  }
  function plotChen() { const pts = []; for (let th = 2; th <= 60; th += th < 10 ? 0.5 : 2) pts.push([th, +chen(p, th).toFixed(3)]); X.plotSet(1, pts); }
  function plotRecs() { const k = key(); X.plotSet(2, recs.filter((r) => r.k === k).map((r) => [r.th, r.ch4]).sort((a, b) => a[0] - b[0])); }
  function record() {
    const xc = S.ch4 / Math.max(1e-6, S.ch4 + S.co2);
    recs = recs.filter((r) => !(r.th === X.p.hrt && r.k === key())); recs.push({ th: X.p.hrt, ch4: +S.ch4.toFixed(3), k: key() }); plotRecs();
    logRow(Math.round(day) + " ★"); pending = false; X.step(4);
    const B = S.ch4 / Math.max(1e-6, p.S0 / X.p.hrt), Bc = chen(p, X.p.hrt) / Math.max(1e-6, p.S0 / X.p.hrt);
    X.note(`Тогтвортой төлөв бүртгэв: HRT ${X.p.hrt} хон — ${nf(S.ch4, 2)} м³ CH₄/(м³·хон), ${nf(B, 3)} м³/кг ОБ (Chen–Hashimoto ${nf(Bc, 3)})`);
    conclude(); X.sync(); void xc;
  }
  const key = () => `${X.p.feed}|${X.p.temp}|${X.p.ts}|${X.p.straw}`;
  function steady() {
    if (day - tChange < 2 * X.p.hrt || hist.length < 8 || shock > 0) return false;
    const a = hist[hist.length - 1], b = hist[hist.length - 7];
    return Math.abs(a.g - b.g) / Math.max(0.05, a.g) < 0.015 && Math.abs(a.v - b.v) < 0.08;
  }
  function conclude() {
    if (!S) return;
    const xc = S.ch4 / Math.max(1e-6, S.ch4 + S.co2) * 100, f = fos(S), olr = p.S0 / X.p.hrt, hb = heat(S), B = S.ch4 / Math.max(1e-6, olr);
    const state = S.pH < 6.6 || f > 0.5 ? "<b style='color:#b91c1c'>тогтворгүй — исэлдэж (ДТХ хуримтлагдаж) байна</b>" : f > 0.3 ? "<b style='color:#b45309'>анхааруулга: IA/PA > 0.3</b>" : "<b style='color:#15803d'>тогтвортой</b>";
    const net = Qth - hb.Q / ETA_B;
    X.result(`${p.f.sh}${p.s > 0 ? ` + сүрэл ${nf(p.s * 100, 0)} %` : ""}, ${(TEMP[X.p.temp] || TEMP.meso).n}, HRT ${X.p.hrt} хон, OLR ${nf(olr, 2)} кг ОБ/(м³·хон), C/N ${nf(p.CN, 0)}: ` +
      `CH₄ ${nf(S.ch4, 2)} м³/(м³·хон) = ${nf(B, 3)} м³/кг ОБ (B₀ = ${nf(p.B0, 2)}), биохий ${nf(qb, 0)} м³/хон, CH₄ ${nf(xc, 1)} %; pH ${nf(S.pH, 2)}, IA/PA ${nf(f, 2)} — ${state}. ` +
      `Халаалт ${nf(hb.Q, 0)} кВт (${nf(hb.Ta, 1)} °C), CHP-ийн дулаан ${nf(Qth, 0)} кВт → ${net >= 0 ? "дулаан хүрэлцэнэ" : "<b>дулаан дутна — нэмэлт зуух</b>"}; цахилгаан ${nf(Pel, 0)} кВт.` +
      (recs.length >= 3 ? ` Бүртгэсэн ${recs.length} тогтвортой цэг: HRT багасахад эзэлхүүний гарц өсөх боловч кг ОБ-д ногдох гарц буурч, угаагдах (washout) хязгаарт ойртоно.` : ""));
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      txt(c, `Ажиллагааны явц — ${Math.round(day)}-р хоног`, 24, 32, { f: F(40, 800) });
      const n = hist.length, a = Math.max(0, n - 160), xs = n ? [hist[a].d, Math.max(hist[a].d + 20, hist[n - 1].d)] : [0, 60];
      const G = [], PH = [], FT = [];
      for (let i = a; i < n; i++) { const h = hist[i]; G.push([h.d, h.q]); PH.push([h.d, h.ph]); FT.push([h.d, h.f]); }
      const gmax = Math.max(400, ...G.map((q) => q[1])) * 1.15, hh = (H - 66) / 3;
      gplot(c, 8, 64, W - 16, hh, [{ pts: G, c: "#16a34a", w: 6 }], { xr: xs, yr: [0, gmax], fs: 30, yl: "Биохий, м³/хон", b: 40, l: 124, nx: 5, ny: 2 });
      gplot(c, 8, 64 + hh, W - 16, hh, [{ pts: PH, c: "#2563eb", w: 6 }], { xr: xs, yr: [4, 8.5], fs: 30, yl: "pH", b: 40, l: 124, nx: 5, ny: 2, lines: [{ y: 6.8, n: "pH 6.8 — метанжилт саатна", c: "#e11d48", left: true }] });
      gplot(c, 8, 64 + 2 * hh, W - 16, hh, [{ pts: FT, c: "#b45309", w: 6 }], { xr: xs, yr: [0, Math.max(0.8, ...FT.map((q) => q[1])) * 1.1], fs: 30, yl: "IA/PA", xl: "хоног", b: 62, l: 124, nx: 5, ny: 2, lines: [{ y: 0.3, n: "0.3 — тогтвортой", c: "#16a34a", left: true }, { y: 0.5, n: "0.5 — хэт ачаалал", c: "#e11d48" }] });
    });
  }
  function screens() {
    const xc = S.ch4 / Math.max(1e-6, S.ch4 + S.co2) * 100, h2s = p.h2s * (0.6 + 0.4 * clamp(S.rM / 3, 0, 1));
    setS(ctl.scr, [`T ${nf(p.T, 1)} °C  pH ${nf(S.pH, 2)}`, `ДТХ ${nf(S.A / 1.067, 2)} г/л`, `IA/PA ${nf(fos(S), 2)}`]);
    setS(ana.scr, [`CH₄ ${nf(xc, 1)} %`, `CO₂ ${nf(100 - xc - 0.6, 1)} %`, `H₂S ${nf(h2s, 0)} ppm`]);
    setS(chpS, [chpOn && qc > 1 ? `${nf(Pel, 0)} кВт(эл)` : "ЗОГССОН"]);
  }
  function snapHist() { const h = heat(S); hist.push({ d: +day.toFixed(2), q: +qb.toFixed(1), ph: +S.pH.toFixed(3), f: +fos(S).toFixed(3), olr: +(p.S0 / X.p.hrt).toFixed(2), g: S.ch4, v: S.A, Q: h.Q }); if (hist.length > NH) hist.shift(); }
  function toggleRun(on) {
    run = on ?? !run; X.act("run", { n: run ? "Түр зогсоох" : "Ажиллуулах", icon: run ? "pause" : "play", on: run });
    if (run) { X.step(0); X.step(1); if (lastLog < 0) { logRow(String(Math.round(day))); lastLog = day; } }
  }

  const I = {
    title: "Биохийн реактор (агааргүй задрал, CSTR)",
    goal: "Агааргүй задралын тасралтгүй холигчтой реакторт (CSTR) тэжээлийн төрөл, температурын горим, <b>хадгалах хугацаа HRT</b>, органик ачаалал <b>OLR</b>, C/N-ийг өөрчилж биохий ба метаны гарц, тогтвортой байдлыг (ДТХ, pH, IA/PA) судална; Chen–Hashimoto-гийн загвартай харьцуулж, Улаанбаатарын хүйтэнд халаалт, CHP-ийн эрчим хүчний тэнцлийг үнэлнэ.",
    kit: ["CSTR реактор 600 м³ (Ø9.6 × 8.3 м, 120 мм дулаалга, U ≈ 0.30 Вт/(м²·К)) — загвар 1:60", "Механик холигч, халаах ороомог, T/pH мэдрэгч", "Тэжээлийн сав, эксцентрик насос; дижестатын сав", "Хөвөгч хонхтой хийн сав 300 м³, бамбар", "CHP 160 кВт(эл) — ηэл 38 %, ηдул 45 %", "Биохийн анализатор (CH₄/CO₂ ИУ, H₂S), титратор (IA/PA — Ripley: pH 5.75 ба 4.3 хүртэл)"],
    theory: "<p><b>Үе шат:</b> гидролиз → ацидогенез (ДТХ — дэгдэмхий тосны хүчил) → ацетогенез → метаногенез. Гидролиз — 1-р эрэмбийн: r<sub>h</sub> = k<sub>h</sub>·S, k<sub>h</sub>(T) = k<sub>h,35</sub>·1.04<sup>T−35</sup>; тогтвортой CSTR-д задрах хэсэг E = k<sub>h</sub>θ/(1 + k<sub>h</sub>θ). Метанжуулагчид Контуа–Халдейн: r = q<sub>max</sub>X·A/(K<sub>X</sub>X + A + A²/K<sub>I</sub>)·I<sub>pH</sub>·I<sub>NH₃</sub> (K<sub>X</sub> = 1.5, K<sub>I</sub> = 6 г ХХТ/л); μ<sub>max</sub> = Y·q<sub>max</sub>. Хагас ханалт биомасстай пропорциональ (Контуа — Chen–Hashimoto-гийн үндэс) тул өтгөн тэжээл ижил HRT-д ч ДТХ-ийг өсгөнө; ДТХ саатлын (A²/K<sub>I</sub>) ба pH-ийн эерэг эргэх холбоосоор хэт ачаалалд реактор <b>исэлдэж</b> (ДТХ ↑, pH ↓, метан → 0) эргэж сэргэхгүй төлөвт шилжинэ. HRT &lt; ≈1/μ бол бактери <b>угаагдана</b>.</p>" +
      "<p><b>Chen–Hashimoto (1978):</b> γ<sub>v</sub> = B₀S₀/θ·[1 − K/(θμ<sub>m</sub> − 1 + K)], μ<sub>m</sub> = 0.013T − 0.129 (хон⁻¹), K = 0.6 + 0.0206·e<sup>0.051·S₀</sup> (бууцанд). OLR = S₀/θ (кг ОБ/(м³·хон)); мезофил реакторт ихэвчлэн 2–4, хүнсний хаягдалд 3–5.</p>" +
      "<p><b>Тогтвортой байдал:</b> ДТХ шүлтлэгийг (HCO₃⁻) зарцуулж pH буурна; pH-ийг цэнэгийн тэнцлээс олно: Alk = [HCO₃⁻] + [Ac⁻], [HCO₃⁻] = K₁K<sub>H</sub>p<sub>CO₂</sub>/[H⁺], [Ac⁻] = C<sub>ДТХ</sub>K<sub>a</sub>/(K<sub>a</sub> + [H⁺]). Шүлтлэг их (бууц) бол pH удаан хэвийн байж, IA/PA эрт өснө — pH бол <b>хоцорсон</b> үзүүлэлт. Шүлтлэгийн харьцаа IA/PA (Ripley, 1986; FOS/TAC-тай төстэй): &lt; 0.3 — тогтвортой, 0.3–0.5 — анхаар, &gt; 0.5 — хэт ачаалал. pH &lt; 6.8-д метанжилт саатаж исэлдэлт өөрийгөө хурдасгана. C/N 20–30 оновчтой; бага C/N-д чөлөөт NH₃ (термофилд илүү) саатуулна: NH₃ = TAN/(1 + 10<sup>pKa−pH</sup>), pKa = 0.09018 + 2729.92/T(K).</p>" +
      "<p><b>Эрчим хүч:</b> CH₄ — 9.97 кВт·ц/Нм³. Халаалт Q = ṁc<sub>p</sub>(T − T<sub>тэжээл</sub>) + UA(T − T<sub>гадна</sub>); УБ-д өвөл (−39 °C тооцооны) тэжээл халаах нь гол хэрэгцээ, термофил горимд CHP-ийн дулаан дутагдаж болно.</p>",
    safety: "Биохий (CH₄ 5–15 % агаартай) тэсрэмтгий — реактор, хийн савны орчинд гал, оч гаргахгүй (ATEX бүс). H₂S маш хортой (> 100 ppm аюултай, үнэр мэдрэхүйг саажуулна) — хаалттай орон зайд хийн мэдрэгчтэй, хоёулаа орно. Хийн савны даралт хамгаалах хавхлага, бамбар заавал ажиллагаатай байна.",
    steps: ["Тэжээл, температурын горим, HRT, хуурай бодис (TS), сүрэл (C/N)-ийг тохируулна", "Реакторыг ажиллуулж биохий, CH₄ %, pH, IA/PA-ийн явцыг ажиглана", "Шокон ачаалал өгч (эсвэл HRT-г багасгаж) ДТХ, IA/PA өсөх, pH буурахыг ажиглана; HRT ↑, NaHCO₃-аар сэргээнэ", "Гадна температурыг өөрчилж халаалт ба CHP-ийн дулааны тэнцлийг үнэлнэ", "HRT-ийг 3–4 өөр утгаар тогтвортой төлөвт бүртгэж графикт Chen–Hashimoto-той харьцуулна", "Оновчтой HRT/OLR, горимын талаар дүгнэнэ"],
    params: [
      { k: "feed", n: "Тэжээл", opts: Object.entries(FEED).map(([k, v]) => [k, v.n]), v: "cow" },
      { k: "temp", n: "Температурын горим", opts: Object.entries(TEMP).map(([k, v]) => [k, v.n]), v: "meso" },
      { k: "hrt", n: "Хадгалах хугацаа HRT", u: "хон", min: 4, max: 60, step: 1, v: 25 },
      { k: "ts", n: "Тэжээлийн хуурай бодис TS", u: "%", min: 3, max: 15, step: 0.5, v: 10 },
      { k: "straw", n: "Сүрэл нэмэх (ОБ-ийн хувь, C/N ↑)", u: "%", min: 0, max: 50, step: 5, v: 0 },
      { k: "amb", n: "Гадна агаар (Улаанбаатар)", opts: Object.entries(AMB).map(([k, v]) => [k, v.n]), v: "jan" },
      { k: "fast", n: "Хурдан горим (5 хоног/с; унтраавал 1 хоног/с)", bool: true, v: true },
    ],
    actions: [{ k: "run", n: "Ажиллуулах", icon: "play", pri: true }, { k: "shock", n: "Шокон ачаалал (OLR × 3, 4 хоног)", icon: "zap" }, { k: "soda", n: "NaHCO₃ нэмэх (+2 г/л)", icon: "plus" }, { k: "rec", n: "Тогтвортой төлөв бүртгэх", icon: "check" }],
    chart: { x: "HRT, хоног", y: "CH₄, м³/(м³·хон)", type: "both", xr: [0, 60], series: [{ n: "Загвар (тогтв. төлөв)", c: "#16a34a" }, { n: "Chen–Hashimoto", c: "#7c3aed" }, { n: "Хэмжсэн", c: "#e11d48" }] },
    cols: ["Хоног", "HRT, хон", "OLR, кг/(м³·хон)", "Биохий, м³/хон", "CH₄, %", "ДТХ, г/л", "pH", "IA/PA"],
    view: { pos: [0.6, 8.6, 16.8], target: [0.3, 1.9, -0.3] },
    reset() {
      p = inp(); S = healthy(); run = false; day = 0; acc = 0; hist = []; fill = 0.5; chpOn = true; flare = 0; shock = 0; tChange = 0; pending = false; lastLog = -1; recs = []; dose = 0;
      simDay(0.5); snapHist(); colorSlurry(); X.plotClear(); startCurve(); plotRecs(); drawBoard(); screens(); conclude();
      X.act("run", { n: "Ажиллуулах", icon: "play", on: false });
    },
    onParam(k) {
      if (k === "fast" || k === "amb") { conclude(); return; }
      p = inp(); tChange = day; colorSlurry();
      if (k !== "hrt") { startCurve(); plotRecs(); }
      if (k === "straw" || k === "feed") X.step(0);
      conclude();
    },
    onAction(k) {
      if (k === "run") { toggleRun(); return; }
      if (k === "shock") {
        if (shock > 0) { X.note(`Шокон ачаалал үргэлжилж байна (${nf(shock, 1)} хоног үлдсэн)`); return; }
        if (!run) toggleRun(true); shock = SHD; tChange = day; X.step(2);
        X.note(`Шокон ачаалал: ${SHD} хоногийн турш OLR ${SHK} дахин (${nf(p.S0 / X.p.hrt * SHK, 1)} кг ОБ/(м³·хон)). Эхлээд IA/PA өснө (эрт дохио), шүлтлэг дуусахад л pH унана — бууцны шүлтлэг их тул тэсвэртэй, хүнсний хаягдал эмзэг`);
        return;
      }
      if (k === "soda") { S.Z += 2; dose += 2 * 1.68 * VR / 1000; X.step(2); X.note(`NaHCO₃ ${nf(2 * 1.68 * VR / 1000, 1)} т нэмэв (шүлтлэг +2 г CaCO₃/л) — pH сэргэнэ`); conclude(); return; }
      if (k === "rec") {
        if (steady()) { record(); return; }
        pending = true; if (!run) toggleRun(true);
        X.note(`Тогтворжоогүй байна (өөрчлөлтөөс хойш ≥ 2·HRT = ${2 * X.p.hrt} хоног, гарц ±1.5 %) — тогтворжмогц автоматаар бүртгэнэ`);
      }
    },
    tick(dt) {
      if (run) {
        const sp = X.p.fast ? 5 : 1, dd = dt * sp;
        simDay(dd); day += dd; acc += dd;
        if (acc >= 1) { acc = 0; snapHist(); }
        if (day - lastLog >= 5) { lastLog = day; logRow(); }
        if (pending && steady()) record();
        const fw = fos(S);
        if ((S.pH < 6.6 || fw > 0.5) && !I._warn) { I._warn = true; X.note(S.pH < 6.6 ? "Анхаар: pH 6.6-аас доош — шүлтлэг дуусч метанжилт саатаж байна (тэжээлийг багасга: HRT ↑, NaHCO₃ нэм)" : "Анхаар: IA/PA > 0.5 — ДТХ хуримтлагдаж байна (хэт ачаалал). pH одоохондоо хэвийн ч энэ нь эрт дохио: HRT-г нэмэгдүүл", true); }
        else if (S.pH > 6.9 && fw < 0.4) I._warn = false;
        if (day > 20) X.step(1);
        if (g4(dt)) { drawBoard(); conclude(); colorSlurry(); }
      }
      curveStep();
      // хөдөлгөөн
      rot += dt * (run ? 2.2 : 0); imp.rotation.y = rot; imp2.rotation.y = rot + 0.6; shaft.rotation.y = rot;
      bub.set(run ? clamp(qb / 1400, 0.08, 1) : 0); foam.visible = S && (S.A > 3 || shock > 0);
      bell.position.y = 0.2 + fill * 1.25;
      const hb = S ? heat(S) : { Q: 0 }; coilM.emissiveIntensity = run ? clamp(hb.Q / 90, 0.05, 1) * 1.4 : 0;
      flame.visible = run && flare > 1 && S.ch4 > 0.4 * (S.ch4 + S.co2); if (flame.visible) { const f = 0.8 + 0.2 * Math.sin(performance.now() * 0.02); flame.scale.set(1, f * clamp(0.6 + flare / 800, 0.6, 1.6), 1); }
      fan.rotation.z += run && qc > 1 ? dt * 20 : 0;
      if (g10(dt) && S) {
        screens();
        setL(lblD, `Реактор ${nf(p.T, 0)} °C · HRT ${X.p.hrt} хон · OLR ${nf(p.S0 / X.p.hrt, 1)}`);
        setL(lblG, `Хийн сав ${nf(fill * 100, 0)} %${flare > 1 ? (flame.visible ? " · бамбар" : " · хавхлага нээлттэй") : ""}`);
        setL(lblC, chpOn && qc > 1 ? `CHP ${nf(Pel, 0)} кВт(эл) · ${nf(Qth, 0)} кВт(дул)` : "CHP зогссон");
      }
    },
    read() {
      if (!S) return [];
      const xc = S.ch4 / Math.max(1e-6, S.ch4 + S.co2) * 100, hb = heat(S);
      return [["Хоног", nf(day, 0)], ["OLR", nf(p.S0 / X.p.hrt * (shock > 0 ? SHK : 1), 2), "кг ОБ/(м³·хон)"], ["C/N", nf(p.CN, 0)], ["Биохий", nf(qb, 0), "м³/хон"], ["CH₄", nf(xc, 1), "%"],
        ["ДТХ", nf(S.A / 1.067, 2), "г/л"], ["pH", nf(S.pH, 2)], ["IA/PA", nf(fos(S), 2)], ["NH₃ (чөлөөт)", nf(S.fan * 1000, 0), "мг N/л"], ["Халаалт", nf(hb.Q, 0), "кВт"], ["CHP", nf(Pel, 0), "кВт(эл)"]];
    },
    busy: () => run,
    snap: () => ({ S, day: +day.toFixed(2), fill: +fill.toFixed(3), chpOn, recs, hist: hist.slice(-200), run, tChange, lastLog, shock }),
    load(s) {
      if (!s || !s.S) return; p = inp();
      const n = (v, d) => Number.isFinite(+v) ? +v : d; S = newState(p); for (const k of Object.keys(S)) S[k] = n(s.S[k], S[k]);
      day = n(s.day, 0); fill = clamp(n(s.fill, 0.5), 0, 0.98); chpOn = !!s.chpOn; tChange = n(s.tChange, 0); lastLog = n(s.lastLog, -1); shock = n(s.shock, 0);
      recs = Array.isArray(s.recs) ? s.recs.filter((r) => r && Number.isFinite(+r.th) && Number.isFinite(+r.ch4)).map((r) => ({ th: +r.th, ch4: +r.ch4, k: String(r.k) })) : [];
      hist = Array.isArray(s.hist) ? s.hist.filter((h) => h && Number.isFinite(+h.d)).map((h) => ({ d: +h.d, q: n(h.q, 0), ph: n(h.ph, 7), f: n(h.f, 0), olr: n(h.olr, 0), g: n(h.g, 0), v: n(h.v, 0), Q: n(h.Q, 0) })) : [];
      toggleRun(!!s.run); simDay(0.01); colorSlurry(); startCurve(); plotRecs(); drawBoard(); screens(); conclude();
    },
  };
  return I;
};

/* ======================= airctl — утааны хий цэвэрлэх шугам ======================= */
// полишугам: {P, C, L, n} — цэгүүд ба хуримтлагдсан урт (зөвхөн параметр өөрчлөгдөхөд үүсгэнэ)
function poly(pts) {
  const n = pts.length, P = new Float32Array(n * 3), C = new Float32Array(n); let L = 0;
  for (let i = 0; i < n; i++) { P[i * 3] = pts[i][0]; P[i * 3 + 1] = pts[i][1]; P[i * 3 + 2] = pts[i][2]; if (i) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); C[i] = L; }
  return { P, C, L, n };
}
// polyAt(pl, s, q) — s зай дахь цэгийг q.{x,y,z}-д бичнэ; q.i — хайлтын эхлэх индекс (s өсөх дарааллаар)
function polyAt(pl, s, q) {
  let i = Math.min(q.i || 0, pl.n - 2); if (pl.C[i] > s) i = 0;
  while (i < pl.n - 2 && pl.C[i + 1] < s) i++; q.i = i;
  const a = pl.C[i], b = pl.C[i + 1], t = b > a ? clamp((s - a) / (b - a), 0, 1) : 0, P = pl.P, k = i * 3;
  q.x = lerp(P[k], P[k + 3], t); q.y = lerp(P[k + 1], P[k + 4], t); q.z = lerp(P[k + 2], P[k + 5], t);
}
WP.airctl = (X) => {
  const BOIL = {
    hob: { n: "Усны халаалтын зуух, сараалжтай (58 МВт)", sh: "HOB 58 МВт", P: 58, mmd: 45, sg: 3.2, c0: 3.5, ret: 0.15, eL: 20, sL: 400 },
    cfb: { n: "Буцалтат давхарга CFB (120 МВт, зууханд шохойн чулуу)", sh: "CFB 120 МВт", P: 120, mmd: 12, sg: 2.6, c0: 30, ret: 0.85, eL: 20, sL: 200 },
    pc: { n: "Тоосонцорт нүүрсний зуух, ДЦС (350 МВт)", sh: "PC 350 МВт", P: 350, mmd: 16, sg: 3.0, c0: 15, ret: 0.1, eL: 10, sL: 150 },
  };
  const COAL = {
    bag: { n: "Багануур (хүрэн нүүрс, S ≈ 0.4 %, үнс ≈ 12 %)", sh: "Багануур", S: 0.4, A: 12, Q: 15.0 },
    shiv: { n: "Шивээ-Овоо (хүрэн нүүрс, S ≈ 0.8 %, үнс ≈ 14 %)", sh: "Шивээ-Овоо", S: 0.8, A: 14, Q: 13.5 },
    hs: { n: "Өндөр хүхэртэй нүүрс (S 2.0 %, үнс 15 %)", sh: "Өндөр S", S: 2.0, A: 15, Q: 18.0 },
  };
  const ST2 = { none: "Байхгүй (зөвхөн циклон)", bag: "Ууттай шүүлтүүр (импульсийн цэвэрлэгээ)", esp: "Цахилгаан шүүлтүүр (ЦШ)" };
  const MU = 2.4e-5, RHOP = 2200, TG = 150, RHOG = 86000 * 0.0295 / (8.314 * (TG + 273.15)), E0 = 8.854e-12, LAM = 0.12;
  const RR = 1.2e9, ALPHA = 1.5e11, DPSET = 1500, O2M = 7.2;
  const ND = 72, DB = new Float64Array(ND); for (let i = 0; i < ND; i++) DB[i] = 0.05 * (300 / 0.05) ** ((i + 0.5) / ND);
  const bo = () => BOIL[X.p.boiler] || BOIL.hob, co = () => COAL[X.p.coal] || COAL.bag;
  // массын лог-хэвийн тархалт: bin бүрийн массын хувь (0.05–300 мкм-ээр нормчилсон)
  function psd(mmd, sg) { const m = new Float64Array(ND), ls = Math.log(sg); let prev = 0.5 * (1 + erf(Math.log(0.05 / mmd) / (Math.SQRT2 * ls))), s = 0; for (let i = 0; i < ND; i++) { const de = 0.05 * (300 / 0.05) ** ((i + 1) / ND), c = 0.5 * (1 + erf(Math.log(de / mmd) / (Math.SQRT2 * ls))); m[i] = Math.max(0, c - prev); prev = c; s += m[i]; } for (let i = 0; i < ND; i++) m[i] /= s || 1; return m; }
  const Cc = (d) => 1 + 2 * LAM / d * (1.257 + 0.4 * Math.exp(-0.55 * d / LAM));
  let R = null;
  function calc() {
    const b = bo(), c = co(), load = clamp(X.p.load, 20, 120) / 100;
    const Qn = b.P * load * 0.36 / 0.85, Qa = Qn * 1.12 * (TG + 273.15) / 273.15 * (101.3 / 86);
    const cin = b.c0 * 1000 * c.A / 12, so2in = 2 * c.S / 100 * (1 - b.ret) * 1e6 / (c.Q * 0.36), m = psd(b.mmd, b.sg);
    const D = clamp(X.p.cd, 0.2, 2), Vi = clamp(X.p.vi, 8, 30), W = D / 4, Hi = D / 2, Ne = 6;
    const ncyc = Math.max(1, Math.ceil(Qa / (Vi * W * Hi))), d50 = Math.sqrt(9 * MU * W / (2 * Math.PI * Ne * Vi * (RHOP - RHOG))) * 1e6, dpc = 8 * RHOG * Vi * Vi / 2;
    const st = X.p.st2, V = clamp(X.p.ac, 0.4, 3), sca = clamp(X.p.sca, 10, 200);
    const rho = 10 ** (11.8 - 1.5 * c.S) / (X.p.so3 ? 30 : 1), fr = rho > 1e10 ? 1 / (1 + 0.45 * Math.log10(rho / 1e10)) : 1, E = 3.5e5 * fr;
    const LG = clamp(X.p.lg, 2, 25), CaS = clamp(X.p.cas, 0.8, 2), scr = !!X.p.scr;
    const etaC = new Float64Array(ND), pt2 = new Float64Array(ND), pt3 = new Float64Array(ND);
    let c1 = 0, c2 = 0, c3 = 0, pm25in = 0, pm25out = 0, wm = 0;
    for (let i = 0; i < ND; i++) {
      const d = DB[i]; etaC[i] = 1 / (1 + (d50 / d) ** 2); let w = 0;
      if (st === "bag") pt2[i] = Math.min(1, (1e-3 + 5e-3 * Math.exp(-0.5 * Math.log(d / 0.4) ** 2)) * (V / 1.2) ** 1.5 + 2e-3); // + 0.2 % — битүүмж, уутны цоорхойгоор алдагдал
      else if (st === "esp") { w = 2 * E0 * E * E * d * 1e-6 * Cc(d) / (3 * MU) + 0.012 * Math.exp(-d / 0.3); pt2[i] = Math.exp(-w * sca) * (1 - 5e-4) + 5e-4; }
      else pt2[i] = 1;
      pt3[i] = scr ? Math.exp(-0.12 * d ** 1.5 * Math.sqrt(LG / 10)) : 1;
      const a1 = m[i] * (1 - etaC[i]), a2 = a1 * pt2[i], a3 = a2 * pt3[i];
      c1 += a1; c2 += a2; c3 += a3; wm += a1 * w; if (d <= 2.5) { pm25in += m[i]; pm25out += a3; }
    }
    const ntu = 0.6 * LG ** 0.65 * (1 - Math.exp(-2.5 * Math.max(0, CaS - 0.35))), eSO2 = scr ? 1 - Math.exp(-ntu) : 0;
    R = { b, c, load, Qn, Qa, cin, so2in, m, D, Vi, ncyc, d50, dpc, st, V, sca, rho, fr, E, LG, CaS, scr, etaC, pt2, pt3, c1, c2, c3, pm25in, pm25out, eSO2,
      dp2: st === "esp" ? 200 : 0, dps: scr ? 600 + 45 * LG : 0, dpd: 500, area: Qa * 60 / V, wEff: c1 > 0 ? wm / c1 : 0, so2out: so2in * (1 - eSO2), Ts: scr ? 55 : TG - 10 };
    return R;
  }
  // бодит цагийн утга (импульс / сэгсрэлтийн дараах оргил)
  const spike = () => R.st === "bag" ? 1 + 8 * Math.exp(-tp / 1.5) : R.st === "esp" ? 1 + 4 * Math.exp(-tr / 1.0) : 1;
  const dustNow = () => R.cin * R.c3 * spike();
  const dpBag = () => MU * RR * R.V / 60 + MU * ALPHA * Wc * R.V / 60;

  /* ---- 3D ---- */
  const TZ = -1.2, CYX = -4.2, SCX = 2.6, STX = 5.4, m4 = new T.Matrix4();
  const casing = X.mat("#8796a8", { m: 0.45, r: 0.45 }), duct = X.mat("#a3acb7", { m: 0.55, r: 0.4 }), steel = X.mat("#9aa3ad", { m: 0.75, r: 0.35 }), dark = X.mat("#334155", { m: 0.4, r: 0.5 });
  // зуух
  const boil = X.add(X.rbox(1.6, 2.8, 1.9, 0.06, "#7b8794", { m: 0.35, r: 0.5 }), -6.15, 0, TZ); X.tag(boil, "Нүүрсний зуух — утааны хий 150 °C, тоостой");
  X.add(X.box(1.0, 0.7, 0.05, "#1f2937"), -6.15, 0.55, TZ + 0.96);
  const fireM = own(X, "#7c2d12", { e: "#ff7a1a", ei: 1.6 }); X.add(X.box(0.86, 0.56, 0.02, fireM), -6.15, 0.62, TZ + 0.985);
  X.add(X.box(0.7, 0.6, 1.0, "#57534e", { r: 0.8 }), -6.6, 2.8, TZ); X.add(X.box(0.5, 0.25, 0.7, "#292524", { r: 0.9 }), -6.6, 3.4, TZ);
  X.add(X.box(1.15, 0.42, 0.24, duct), -5.03, 2.55, TZ + 0.3); // тангенциал оролт
  X.add(X.box(0.6, 0.6, 0.6, duct), -5.6, 2.4, TZ + 0.3);
  // циклон (тунгалаг)
  const cycM = own(X, "#b8c2cc", { m: 0.5, r: 0.3, op: 0.32, side: 1 });
  const cb = X.add(X.cyl(0.42, 0.42, 1.0, cycM, { open: true, seg: 32 }), CYX, 2.0, TZ); cb.renderOrder = 2; X.tag(cb, "Циклон (Лапплийн стандарт харьцаа: W = D/4, H = D/2, L = 2D, Lc = 2D)");
  const cc = X.add(X.cyl(0.42, 0.11, 1.0, cycM, { open: true, seg: 32 }), CYX, 1.0, TZ); cc.renderOrder = 2; X.tag(cc, "Циклоны конус — баригдсан тоос доош гулсана");
  X.add(X.cyl(0.43, 0.43, 0.04, steel, { seg: 32 }), CYX, 3.0, TZ);
  X.add(X.cyl(0.14, 0.14, 1.25, duct, { seg: 16 }), CYX, 2.45, TZ);
  X.add(X.cyl(0.11, 0.11, 0.25, steel, { seg: 12 }), CYX, 0.75, TZ); X.add(X.box(0.3, 0.16, 0.3, dark), CYX, 0.6, TZ);
  const bin = X.add(X.rbox(0.8, 0.58, 0.8, 0.04, "#475569", { m: 0.3 }), CYX, 0, TZ); X.tag(bin, "Тоосны сав — циклоны барьсан бүдүүн ширхэг");
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.785; const l = rod(X, 0.035, steel); seg(l, CYX + Math.sin(a) * 0.62, 0, TZ + Math.cos(a) * 0.62, CYX + Math.sin(a) * 0.43, 2.02, TZ + Math.cos(a) * 0.43); X.g.add(l); }
  pipe(X, [[CYX, 3.6, TZ], [CYX, 3.85, TZ], [-3.1, 3.85, TZ], [-3.1, 2.2, TZ], [-2.7, 2.2, TZ]], 0.15, duct);
  // 2-р шат: бүрхүүл (урд хана тунгалаг)
  const hs = new T.Group(); X.add(hs, -1.3, 0, TZ);
  const frontM = own(X, "#cbd5e1", { op: 0.16, r: 0.2, side: 1 });
  [[2.8, 2.4, 0.05, 0, 1.0, -0.9], [0.05, 2.4, 1.8, -1.4, 1.0, 0], [0.05, 2.4, 1.8, 1.4, 1.0, 0], [2.85, 0.06, 1.85, 0, 3.4, 0]].forEach(([w, h, d, x, y, z]) => { const b = X.box(w, h, d, casing); b.position.set(x, y, z); hs.add(b); });
  const fp = X.box(2.8, 2.4, 0.02, frontM); fp.position.set(0, 1.0, 0.9); fp.renderOrder = 2; hs.add(fp);
  const hopG = new T.CylinderGeometry(1, 0.12, 0.7, 4, 1); hopG.rotateY(Math.PI / 4); hopG.translate(0, 0.35, 0);
  const hop = new T.Mesh(hopG, casing); hop.scale.set(1.4 * Math.SQRT2, 1, 0.9 * Math.SQRT2); hop.position.y = 0.3; hs.add(hop);
  [[-1.3, -0.8], [1.3, -0.8], [-1.3, 0.8], [1.3, 0.8]].forEach(([x, z]) => { const l = X.box(0.1, 1.0, 0.1, steel); l.position.set(x, 0, z); hs.add(l); });
  const hv = X.box(0.22, 0.22, 0.22, dark); hv.position.set(0, 0.08, 0); hs.add(hv);
  // ууттай шүүлтүүр
  const BXs = [-2.25, -1.6, -0.95, -0.3], BZs = [TZ - 0.4, TZ + 0.4];
  const bagG = new T.Group(); hs.add(bagG);
  const bagM = own(X, "#efe6cf", { r: 0.95 });
  const ts = X.box(2.75, 0.06, 1.75, steel); ts.position.y = 3.05; bagG.add(ts);
  BXs.forEach((x) => BZs.forEach((z) => { const b = X.cyl(0.12, 0.12, 1.75, bagM, { seg: 14 }); b.position.set(x + 1.3, 1.3, z - TZ); bagG.add(b); X.tag(b, "Шүүлтүүр уут Ø160 мм — PPS/PTFE эсгий, гадна талд тоосны үе (cake) тогтоно"); }));
  BZs.forEach((z) => { const h = X.cyl(0.04, 0.04, 2.7, steel, { seg: 8 }); h.rotation.z = Math.PI / 2; h.position.set(0, 3.25, z - TZ); bagG.add(h); const v = X.cyl(0.07, 0.07, 0.14, "#dc2626"); v.rotation.z = Math.PI / 2; v.position.set(1.46, 3.25, z - TZ); bagG.add(v); });
  // цахилгаан шүүлтүүр
  const espG = new T.Group(); hs.add(espG);
  const plM = own(X, "#b6bec8", { m: 0.6, r: 0.35 });
  [-0.8, -0.4, 0, 0.4, 0.8].forEach((z) => { const p = X.box(2.3, 2.0, 0.025, plM); p.position.set(0.05, 1.15, z); espG.add(p); X.tag(p, "Хуримтлуулах хавтан (газардсан), 400 мм зайтай; дунд нь коронын утас (−50…−70 кВ)"); });
  [-0.6, -0.2, 0.2, 0.6].forEach((z) => { for (let i = 0; i < 6; i++) { const w = X.cyl(0.012, 0.012, 2.0, "#f8fafc", { seg: 6 }); w.position.set(-0.95 + i * 0.4, 1.15, z); espG.add(w); } });
  const tr1 = X.box(0.7, 0.45, 0.6, "#4b5563"); tr1.position.set(0.5, 3.43, 0); espG.add(tr1); X.tag(tr1, "Өндөр хүчдэлийн трансформатор-шулуутгагч");
  const ins = X.cyl(0.07, 0.1, 0.35, "#a16207"); ins.position.set(-0.2, 3.43, 0); espG.add(ins);
  // гаргах хоолой (шатаас хамаарна)
  const outB = pipe(X, [[0.1, 3.2, TZ], [0.65, 3.2, TZ], [0.65, 0.95, TZ], [0.85, 0.95, TZ]], 0.15, duct);
  const outE = pipe(X, [[0.1, 2.2, TZ], [0.65, 2.2, TZ], [0.65, 0.95, TZ], [0.85, 0.95, TZ]], 0.15, duct);
  const byp = pipe(X, [[-2.7, 2.2, TZ], [0.1, 2.2, TZ]], 0.15, duct);
  // сорох сэнс (ID)
  const fanH = X.add(X.cyl(0.5, 0.5, 0.36, X.mat("#2f5d8a", { m: 0.4, r: 0.45 }), { seg: 28 }), 1.25, 0.95, TZ - 0.18); fanH.rotation.x = Math.PI / 2; X.tag(fanH, "Сорох сэнс (ID) — бүх шатны даралтын алдагдлыг даван хий татна");
  X.add(X.box(0.9, 0.45, 0.7, dark), 1.25, 0, TZ);
  const mot = X.add(X.cyl(0.2, 0.2, 0.5, "#1e3a5f", { m: 0.4 }), 1.25, 0.95, TZ - 0.68); mot.rotation.x = Math.PI / 2;
  const rotor = X.add(new T.Mesh(new T.CircleGeometry(0.3, 8), X.mat("#cbd5e1", { m: 0.6, side: 2 })), 1.25, 0.95, TZ + 0.19);
  pipe(X, [[1.55, 1.25, TZ], [1.55, 1.6, TZ], [2.12, 1.6, TZ]], 0.15, duct);
  // скруббер
  const scM = own(X, "#c7d2dc", { m: 0.3, r: 0.25, op: 0.28, side: 1 });
  const scol = X.add(X.cyl(0.5, 0.5, 3.35, scM, { open: true, seg: 32 }), SCX, 0.95, TZ); scol.renderOrder = 2; X.tag(scol, "Нойтон скруббер (шүршигч цамхаг): Ca(OH)₂ зуурмаг SO₂-ийг шингээж гипс болгоно");
  X.add(X.cyl(0.5, 0.18, 0.3, casing, { seg: 32 }), SCX, 4.3, TZ);
  const tank = X.add(X.cyl(0.75, 0.75, 0.95, "#9ca3af", { r: 0.8 }), SCX, 0, TZ); X.tag(tank, "Урвалын сав — CaSO₃ исэлдэж гипс (CaSO₄·2H₂O) үүснэ");
  const slur = X.add(new T.Mesh(new T.CircleGeometry(0.5, 28), own(X, "#e7e2d4", { r: 0.5 })), SCX, 0.96, TZ); slur.rotation.x = -Math.PI / 2;
  [2.6, 3.1, 3.6].forEach((y) => { const h = X.cyl(0.035, 0.035, 0.96, steel, { seg: 8 }); h.rotation.z = Math.PI / 2; h.position.set(SCX + 0.48, y, TZ); X.g.add(h); });
  X.add(X.box(0.96, 0.08, 0.96, X.mat("#64748b", { op: 0.7 })), SCX, 3.95, TZ);
  pipe(X, [[SCX + 0.75, 0.5, TZ], [SCX + 0.95, 0.5, TZ], [SCX + 0.95, 3.6, TZ], [SCX + 0.5, 3.6, TZ]], 0.05, X.mat("#16a34a", { m: 0.3, r: 0.5 }));
  X.add(X.cyl(0.14, 0.14, 0.3, "#16a34a"), SCX + 0.95, 0.3, TZ);
  const NDR = 60, drIM = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), own(X, "#dbeafe", { r: 0.2, op: 0.8 }), NDR); drIM.frustumCulled = false; X.add(drIM, 0, 0, 0);
  const dr = rng(7), drops = Array.from({ length: NDR }, (_, i) => ({ x: (dr() - 0.5) * 0.8, z: (dr() - 0.5) * 0.8, y: 1 + dr() * 2.6, y0: [2.6, 3.1, 3.6][i % 3], v: 2 + dr() }));
  // шохойн силос
  const silo = X.add(X.cyl(0.42, 0.42, 1.5, "#e5e7eb", { m: 0.2, seg: 24 }), 4.05, 1.0, -2.7); X.tag(silo, "Шохойн силос (CaO) — унтрааж Ca(OH)₂ зуурмаг болгоно");
  X.add(X.cyl(0.42, 0.1, 0.5, "#d1d5db", { seg: 24 }), 4.05, 0.5, -2.7);
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.785; X.add(X.cyl(0.03, 0.03, 1.05, steel, { seg: 6 }), 4.05 + Math.sin(a) * 0.38, 0, -2.7 + Math.cos(a) * 0.38); }
  pipe(X, [[4.05, 0.5, -2.7], [4.05, 0.3, -2.7], [4.05, 0.3, TZ - 0.5], [SCX + 0.55, 0.3, TZ - 0.5]], 0.04, X.mat("#a3a3a3", { m: 0.3 }));
  pipe(X, [[SCX, 4.6, TZ], [SCX, 4.75, TZ], [STX - 0.3, 4.75, TZ]], 0.15, duct);
  // яндан ба CEMS
  const stk = X.add(X.cyl(0.28, 0.34, 6.4, "#cbd5e1", { m: 0.3, r: 0.5, seg: 24 }), STX, 0, TZ); X.tag(stk, "Яндан (загвар) — CEMS, изокинетик дээжийн нүх, тавцан");
  [5.9, 6.15].forEach((y) => X.add(X.cyl(0.29, 0.29, 0.12, "#dc2626", { seg: 24 }), STX, y, TZ));
  const plat = X.add(new T.Mesh(new T.TorusGeometry(0.55, 0.03, 6, 28), steel), STX, 3.9, TZ); plat.rotation.x = Math.PI / 2;
  const platF = X.add(new T.Mesh(new T.RingGeometry(0.3, 0.55, 28), X.mat("#64748b", { side: 2 })), STX, 3.88, TZ); platF.rotation.x = -Math.PI / 2;
  const cems = X.add(X.box(0.42, 0.5, 0.25, "#f8fafc"), STX + 0.15, 3.9, TZ + 0.45); X.tag(cems, "Яндангийн анализатор (CEMS): тоос (оптик), SO₂ (ИУ), O₂ (цирконы)");
  // утаа
  const NPF = 16, plM2 = own(X, "#e5e7eb", { r: 1, op: 0.5 }), plIM = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), plM2, NPF); plIM.frustumCulled = false; X.add(plIM, 0, 0, 0);
  const puffs = Array.from({ length: NPF }, (_, i) => ({ t: i / NPF }));
  // тоосонцор
  const NP = 150, pIM = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), own(X, "#4b433c", { r: 0.9, flat: true }), NP); pIM.frustumCulled = false; X.add(pIM, 0, 0, 0);
  X.tag(pIM, "Үнсний ширхэг (томруулж харуулав): том нь циклонд, жижиг нь уут/ЦШ-д баригдана");
  const parts = Array.from({ length: NP }, () => ({ r: -1, v: 0, s: 0, sp: 2.4, sz: 0.02, wait: 0, hold: 0, q: { i: 0, x: 0, y: -5, z: 0 } }));
  // самбарууд (урд эгнээ — нам)
  const con = board(X, 3.7, 1.7, { px: 1280, y: 0.22 }); X.add(con.g, -4.75, 0, 2.35); X.tag(con.g, "Ширхгийн хэмжээний тархалт ба нэвтрэлт");
  const dpb = board(X, 2.6, 1.45, { px: 1024, y: 0.22 }); X.add(dpb.g, -0.6, 0, 2.45); X.tag(dpb.g, "2-р шатны ажиллагаа");
  const cem = X.device({ w: 2.6, h: 1.7, d: 0.5, color: "#e2e8f0", screen: { w: 2.35, h: 1.3, y: 0.92, bg: "#06140d", px: 640 } }); X.add(cem.g, 3.6, 0, 2.45); X.tag(cem.g, "CEMS дэлгэц: 6 % O₂, хуурай хийд шилжүүлсэн утга");
  const lblC = X.label("", [CYX, 4.45, TZ]), lblH = X.label("", [-0.9, 3.95, TZ]), lblS = X.label("", [SCX, 5.3, TZ]); X.label("Яндан + CEMS", [STX + 0.9, 5.2, TZ]); X.label("Нүүрсний зуух", [-6.15, 3.95, TZ]);

  /* ---- ширхгийн замууд: хувь заяа (0 — яндан, 1 — циклон, 2 — уут/ЦШ, 3 — скруббер) × 8 хувилбар ---- */
  let routes = null;
  function buildRoutes() {
    const st = X.p.st2, out = [];
    for (let f = 0; f < 4; f++) { out.push([]); for (let v = 0; v < 8; v++) {
      const P = [[-5.6, 2.62, TZ + 0.3], [CYX - 0.05, 2.75, TZ + 0.34]], ph = v * 0.13, j = (k) => ((v * k) % 1);
      for (let i = 1; i <= 90; i++) { const u = i / 90, y = lerp(2.75, 1.25, u), r = y >= 2 ? 0.34 : 0.1 + 0.24 * (y - 1.0), a = u * 5 * TAU + ph; P.push([CYX + Math.sin(a) * r, y, TZ + Math.cos(a) * r]); }
      if (f === 1) { P.push([CYX, 0.9, TZ], [CYX + (j(0.37) - 0.5) * 0.4, 0.4, TZ + (j(0.61) - 0.5) * 0.4]); out[f].push(poly(P)); continue; }
      for (let i = 1; i <= 40; i++) { const u = i / 40, a = 5 * TAU + ph + u * 3 * TAU; P.push([CYX + Math.sin(a) * 0.07, lerp(1.25, 3.6, u), TZ + Math.cos(a) * 0.07]); }
      P.push([CYX, 3.85, TZ], [-3.1, 3.85, TZ], [-3.1, 2.2, TZ], [-2.7, 2.2, TZ]);
      if (st === "bag") {
        const bx = BXs[v % 4], bz = BZs[v >> 2], yb = 1.45 + j(0.37) * 1.4, a = Math.PI + (j(0.71) - 0.5) * 2.4;
        P.push([-2.55, 1.9, TZ], [-2.2, 1.12, TZ], [bx + Math.sin(a) * 0.3, 1.12, bz + Math.cos(a) * 0.3], [bx + Math.sin(a) * 0.14, yb, bz + Math.cos(a) * 0.14]);
        if (f === 2) { out[f].push(poly(P)); continue; }
        P.push([bx, yb, bz], [bx, 3.25, bz], [bx, 3.25, TZ], [0.1, 3.2, TZ], [0.65, 3.2, TZ]);
      } else if (st === "esp") {
        const zl = TZ + [-0.6, -0.2, 0.2, 0.6][v % 4], y0 = 1.5 + j(0.53) * 1.4, sgn = j(0.29) < 0.5 ? -1 : 1, xc = -2.25 + j(0.31) * 1.7;
        P.push([-2.6, 2.2, TZ], [-2.45, y0, zl]);
        if (f === 2) { P.push([xc, y0, zl], [xc + 0.2, y0, zl + sgn * 0.17], [xc + 0.25, 0.55, zl + sgn * 0.17]); out[f].push(poly(P)); continue; }
        P.push([0.0, y0, zl], [0.1, 2.2, TZ], [0.65, 2.2, TZ]);
      } else P.push([0.1, 2.2, TZ], [0.65, 2.2, TZ]);
      P.push([0.65, 0.95, TZ], [1.25, 0.95, TZ], [1.55, 1.35, TZ], [1.55, 1.6, TZ], [2.12, 1.6, TZ]);
      const jx = (j(0.43) - 0.5) * 0.6, jz = (j(0.83) - 0.5) * 0.6, yc = 2.4 + j(0.47) * 1.4;
      if (f === 3) { P.push([SCX + jx, 1.7, TZ + jz], [SCX + jx, yc, TZ + jz], [SCX + jx * 1.1, 0.9, TZ + jz * 1.1]); out[f].push(poly(P)); continue; }
      P.push([SCX + jx, 1.7, TZ + jz], [SCX + jx, 4.2, TZ + jz], [SCX, 4.75, TZ], [STX - 0.3, 4.75, TZ], [STX, 5.0, TZ], [STX, 6.45, TZ], [STX + 0.4, 7.2, TZ - 0.5], [STX + 0.9, 7.8, TZ - 1.3]);
      out[f].push(poly(P));
    } }
    routes = out;
  }
  // шинэ ширхэг: массаар жигнэсэн лог-хэвийн түүвэр → шат бүрд барих магадлал = тухайн хэмжээний үр ашиг (зөвхөн дүрслэл)
  function spawn(q) {
    const b = R.b, d = clamp(b.mmd * b.sg ** gss(Math.random), 0.06, 280); let k = 0; while (k < ND - 1 && DB[k] < d) k++;
    let f = 0; if (Math.random() < R.etaC[k]) f = 1; else if (Math.random() > R.pt2[k]) f = 2; else if (Math.random() > R.pt3[k]) f = 3;
    q.r = f; q.v = (Math.random() * 8) | 0; q.s = 0; q.q.i = 0; q.sz = 0.014 + 0.011 * Math.log10(1 + d); q.sp = 2.2 + Math.random() * 0.6; q.wait = 0; q.hold = 0;
  }

  /* ---- төлөв ---- */
  let run = false, tmin = 0, Wc = 0.004, tp = 99, tr = 99, dpH = [], samp = null, rows = [], tEsp = 0;
  const r0 = rng(20261213), g6 = gate(6), g2 = gate(2);
  function setStage() {
    const st = X.p.st2; hs.visible = st !== "none"; bagG.visible = st === "bag"; espG.visible = st === "esp"; byp.visible = st === "none"; outB.visible = st === "bag"; outE.visible = st !== "bag";
    X.act("pulse", { n: st === "esp" ? "Электрод сэгсрэх (rapping)" : "Импульсийн цэвэрлэгээ", disabled: st === "none" });
  }
  function plotEff() {
    const C = [], B = [], S = [], O = [];
    for (let i = 0; i < ND; i++) { const d = +DB[i].toFixed(3); if (d < 0.2 || d > 21) continue; C.push([d, +(R.etaC[i] * 100).toFixed(3)]); if (R.st !== "none") B.push([d, +((1 - R.pt2[i]) * 100).toFixed(3)]); if (R.scr) S.push([d, +((1 - R.pt3[i]) * 100).toFixed(3)]); O.push([d, +((1 - (1 - R.etaC[i]) * R.pt2[i] * R.pt3[i]) * 100).toFixed(3)]); }
    X.plotSet(0, C); X.plotSet(1, B); X.plotSet(2, S); X.plotSet(3, O);
  }
  function drawCon() {
    con.scr.set((c, W, H) => {
      const m = R.m, A = [], Bp = [], O = [], P1 = [], P2 = [], P3 = [], PT = []; let m1 = 0, m2 = 0, m3 = 0;
      for (let i = 0; i < ND; i++) { const a1 = m[i] * (1 - R.etaC[i]); m1 = Math.max(m1, m[i]); m2 = Math.max(m2, a1); m3 = Math.max(m3, a1 * R.pt2[i] * R.pt3[i]); }
      for (let i = 0; i < ND; i++) { const d = DB[i], a1 = m[i] * (1 - R.etaC[i]), a3 = a1 * R.pt2[i] * R.pt3[i]; A.push([d, m[i] / Math.max(1e-15, m1) * 100]); Bp.push([d, a1 / Math.max(1e-15, m2) * 100]); O.push([d, a3 / Math.max(1e-18, m3) * 100]);
        if (d >= 0.1 && d <= 100) { P1.push([d, Math.max(1e-3, (1 - R.etaC[i]) * 100)]); if (R.st !== "none") P2.push([d, Math.max(1e-3, R.pt2[i] * 100)]); if (R.scr) P3.push([d, Math.max(1e-3, R.pt3[i] * 100)]); PT.push([d, Math.max(1e-3, (1 - R.etaC[i]) * R.pt2[i] * R.pt3[i] * 100)]); } }
      txt(c, "Масс-тархалт dM/d(lg d), max = 100", 16, 28, { f: F(32, 800) }); txt(c, "Нэвтрэлт Pt = 1 − η, %", W / 2 + 16, 28, { f: F(32, 800) });
      gplot(c, 6, 52, W / 2 - 12, H - 106, [{ pts: A, c: "#78716c", w: 4 }, { pts: Bp, c: "#2563eb", w: 4 }, { pts: O, c: "#dc2626", w: 4 }], { logx: true, xr: [0.1, 300], yr: [0, 105], fs: 26, xl: "d, мкм", yl: "%", l: 84, b: 60, xt: [0.1, 1, 10, 100], ny: 2 });
      gplot(c, W / 2 + 6, 52, W / 2 - 12, H - 106, [{ pts: P1, c: "#2563eb", w: 4 }, { pts: P2, c: "#7c3aed", w: 4 }, { pts: P3, c: "#0891b2", w: 4 }, { pts: PT, c: "#dc2626", w: 4, dash: [10, 6] }], { logx: true, logy: true, xr: [0.1, 100], yr: [0.001, 100], fs: 26, xl: "d, мкм", l: 96, b: 60, xt: [0.1, 1, 10, 100], yt: [0.001, 0.1, 10], yf: (v) => String(v) });
      legend(c, 16, H - 16, [["зуух", "#78716c"], ["циклоны дараа", "#2563eb"], ["яндан", "#dc2626"]], 24);
      legend(c, W / 2 + 20, H - 16, [["циклон", "#2563eb"], [R.st === "esp" ? "ЦШ" : "уут", "#7c3aed"], ["скруббер", "#0891b2"], ["нийт", "#dc2626"]], 24);
    });
  }
  function drawDp() {
    dpb.scr.set((c, W, H) => {
      if (R.st === "bag") {
        txt(c, `Ууттай шүүлтүүр: A/C ${nf(R.V, 1)} м/мин · ${nf(R.area, 0)} м² (${Math.ceil(R.area / 3.0)} уут)`, 14, 28, { f: F(31, 800) });
        gplot(c, 4, 54, W - 8, H - 58, [{ pts: dpH, c: "#7c3aed", w: 6 }], { xr: [Math.max(0, tmin - 240), Math.max(60, tmin)], yr: [0, 2000], fs: 27, xl: "хугацаа, мин", yl: "ΔP, Па", l: 104, b: 60, ny: 4, lines: [{ y: DPSET, n: "импульс 1500 Па", c: "#e11d48" }] });
      } else if (R.st === "esp") {
        const L = [`Цахилгаан шүүлтүүр: A/Q = ${nf(R.sca, 0)} с/м`, `Тоосны эсэргүүцэл ρ ≈ ${R.rho.toExponential(1)} Ом·см${R.rho > 1e11 ? " (өндөр)" : ""}`, `Талбайн хүчлэг E = ${nf(R.E / 1e5, 2)} кВ/см${R.fr < 0.98 ? " (буцах корона)" : ""}`, `Үр ашигт шилжих хурд w = ${nf(R.wEff * 100, 1)} см/с`, `η(ЦШ) = ${nf((1 - R.c2 / Math.max(1e-12, R.c1)) * 100, 2)} %`, `Хуримтлуулах талбай ${nf(R.sca * R.Qa, 0)} м²`];
        L.forEach((s, i) => txt(c, s, 20, 40 + i * (H - 56) / 6 + 10, { f: F(i ? 37 : 40, i ? 700 : 800), c: i === 4 ? "#15803d" : "#0f172a" }));
      } else { txt(c, "2-р шат байхгүй", W / 2, H / 2 - 36, { f: F(56, 800), a: "center" }); txt(c, "Циклон PM₂.₅-ийг бараг барихгүй", W / 2, H / 2 + 40, { f: F(42, 700), a: "center", c: "#b91c1c" }); }
    });
  }
  function drawCem() {
    const dRef = dustNow(), dAct = dRef * (21 - O2M) / 15, so2 = R.so2out, b = R.b;
    const key = run ? `${dRef.toFixed(1)}|${so2.toFixed(0)}|${b.eL}` : "off|" + b.eL; if (cem._k === key) return; cem._k = key;
    cem.scr.set((c, W, H) => {
      txt(c, "CEMS — яндан", 20, 30, { f: F(30, 800), c: "#7dffb2" }); txt(c, run ? "● хэмжиж байна" : "○ зогссон", W - 20, 30, { f: F(26, 700), c: run ? "#7dffb2" : "#94a3b8", a: "right" });
      [["Тоос", run ? nf(dRef, dRef < 1 ? 2 : dRef < 10 ? 1 : 0) : "—", b.eL, dRef], ["SO₂", run ? nf(so2, 0) : "—", b.sL, so2]].forEach(([n, v, lim, val], i) => {
        const y = 100 + i * 96, bad = run && val > lim; txt(c, n, 20, y, { f: F(40, 800), c: "#d1fae5" }); txt(c, v, 360, y, { f: F(54, 800), c: bad ? "#fca5a5" : "#7dffb2", a: "right" });
        txt(c, "мг/Нм³", 372, y + 6, { f: F(24, 700), c: "#86efac" }); txt(c, `хязгаар ${lim}`, W - 20, y, { f: F(26, 700), c: bad ? "#fca5a5" : "#86efac", a: "right" }); });
      txt(c, `O₂ ${nf(O2M, 1)} % · T ${nf(R.Ts, 0)} °C · бодит ${run ? nf(dAct, 1) : "—"} мг/м³`, 20, H - 30, { f: F(25, 700), c: "#a7f3d0" });
    });
  }
  function sampleStart() {
    if (samp) { X.note("Изокинетик дээж авч байна — дуусахыг хүлээнэ үү"); return; }
    if (!run) toggleRun(true);
    const vs = 15, Ds = Math.sqrt(4 * R.Qa * (R.Ts + 273.15) / (TG + 273.15) / (Math.PI * vs)), q = 1.2 / 3600, dn = Math.sqrt(4 * q / (Math.PI * vs)) * 1000;
    samp = { t0: tmin, acc: 0, n: 0 }; X.step(4);
    X.note(`Изокинетик дээж (EN 13284-1): яндан Ø${nf(Ds, 1)} м, хурд ≈ ${vs} м/с → хошуу Ø${nf(dn, 1)} мм, 1.2 м³/ц, 30 мин`);
  }
  function sampleEnd() {
    const k = R.b, avg = samp.acc / Math.max(1, samp.n) * (1 + 0.03 * gss(r0)), eta = (1 - avg / R.cin) * 100, ok = avg <= k.eL && R.so2out <= k.sL;
    X.row([`${k.sh} · ${R.c.sh}`, R.st === "none" ? "—" : R.st === "bag" ? `уут ${nf(R.V, 1)} м/мин` : `ЦШ ${nf(R.sca, 0)} с/м`, nf(R.d50, 1), nf((1 - R.c1) * 100, 1), nf(eta, 3), nf(avg, 1), nf(R.so2out, 0), ok ? "хангана" : "хэтэрсэн"]);
    rows.push({ avg: +avg.toFixed(2), so2: +R.so2out.toFixed(0) }); samp = null; X.step(5); conclude(); X.sync();
  }
  function conclude() {
    const k = R.b, dust = R.cin * R.c3, eta = (1 - R.c3) * 100, pm = R.pm25in > 0 ? (1 - R.pm25out / R.pm25in) * 100 : 0;
    const dp = R.dpc + (R.st === "bag" ? dpBag() : R.dp2) + R.dps + R.dpd, Pf = R.Qa * dp / 0.75 / 1000;
    const molS = R.so2in * R.Qn / 64 / 1000 * 3600, lime = R.scr ? R.CaS * molS * 56 / 1e6 : 0, gyp = R.scr ? molS * R.eSO2 * 172 / 1e6 : 0;
    X.result(`${k.sh}, ${R.c.sh}: хий ${nf(R.Qn, 1)} Нм³/с (бодит ${nf(R.Qa, 0)} м³/с), орох тоос ${nf(R.cin / 1000, 1)} г/Нм³ (MMD ${k.mmd} мкм, σg ${k.sg}). ` +
      `Циклон ${R.ncyc} × Ø${nf(R.D, 2)} м: d50 = ${nf(R.d50, 1)} мкм, η = ${nf((1 - R.c1) * 100, 1)} %, ΔP ${nf(R.dpc, 0)} Па. ` +
      `Нийт тоосны η = <b>${nf(eta, eta > 99.9 ? 3 : 2)} %</b> (PM₂.₅: ${nf(pm, 1)} %) → <b>${nf(dust, 1)} мг/Нм³</b> ${dust <= k.eL ? "≤" : "<b style='color:#b91c1c'>&gt;</b>"} ${k.eL}; ` +
      `SO₂ ${nf(R.so2in, 0)} → <b>${nf(R.so2out, 0)} мг/Нм³</b> ${R.so2out <= k.sL ? "≤" : "<b style='color:#b91c1c'>&gt;</b>"} ${k.sL} (IED 2010/75/EU, V хавсралт, шинэ байгууламж)` +
      (R.scr ? `; скруббер η<sub>SO₂</sub> ${nf(R.eSO2 * 100, 1)} %, CaO ${nf(lime, 2)} т/ц, гипс ${nf(gyp, 2)} т/ц` : "") + `. Сэнсний ΔP ${nf(dp, 0)} Па → ${nf(Pf, 0)} кВт.` +
      (R.st === "esp" && R.fr < 0.9 ? " Бага хүхэртэй нүүрсний үнсний эсэргүүцэл өндөр тул ЦШ-д буцах корона үүсч үр ашиг буурч байна — SO₃ кондиционер эсвэл ууттай шүүлтүүр." : ""));
    if (dust <= k.eL && R.so2out <= k.sL) X.step(3);
  }
  function refresh() {
    calc(); plotEff(); drawCon(); drawDp(); cem._k = null; drawCem(); conclude();
    setC(X, plM2, (mix("#f1f5f9", "#6b5d50", clamp(Math.log10(1 + R.cin * R.c3) / 3, 0, 1))));
    setL(lblC, `Циклон ${R.ncyc}×Ø${nf(R.D, 2)} м`); setL(lblH, R.st === "none" ? "2-р шат байхгүй" : R.st === "bag" ? "Ууттай шүүлтүүр" : "Цахилгаан шүүлтүүр");
    setL(lblS, R.scr ? `Скруббер · SO₂ η ${nf(R.eSO2 * 100, 0)} %` : "Скруббер (унтраалттай)");
  }
  function toggleRun(on) { run = on ?? !run; X.act("run", { n: run ? "Зогсоох" : "Ажиллуулах", icon: run ? "pause" : "play", on: run }); if (run) X.step(0); cem._k = null; drawCem(); }
  function pulse() {
    if (R.st === "none") { X.note("2-р шат байхгүй — цэвэрлэх зүйлгүй", true); return; }
    if (R.st === "bag") { Wc *= 0.1; tp = 0; X.note("Шахсан агаарын импульс (0.6 МПа, 100 мс): уутны гадна талын тоосны үе унав — ΔP буурч, богино хугацаанд ялгарал өснө"); }
    else { tr = 0; tEsp = 0; X.note("Хавтанг цохиж тоосыг бункерт унагав — дахин хийсэлтээс ялгарал түр өснө"); }
    X.step(2);
  }

  const I = {
    title: "Утааны хийн тоос, SO₂ цэвэрлэгээ",
    goal: "Нүүрсний зуухны утааны хийг <b>циклон → ууттай шүүлтүүр / цахилгаан шүүлтүүр → шохойн нойтон скруббер</b> дамжуулан цэвэрлэж, ширхгийн хэмжээ бүрийн үр ашиг (grade efficiency), нийт үр ашиг, яндангийн ялгарлыг хязгаартай харьцуулна; Лапплийн d50, Дойч–Андерсоны тэгшитгэл, уутны ΔP-ийг хэрэглэнэ.",
    kit: ["Нүүрсний зуух (HOB 58 МВт / CFB 120 МВт / PC 350 МВт)", "Циклоны батарей (Лапплийн стандарт харьцаа)", "Импульсийн цэвэрлэгээтэй ууттай шүүлтүүр (PPS/PTFE эсгий)", "Цахилгаан шүүлтүүр (−50…−70 кВ), SO₃ кондиционер", "Шохойн нойтон скруббер, силос, урвалын сав", "Сорох сэнс, яндан, CEMS анализатор, изокинетик дээж авагч (EN 13284-1)"],
    theory: "<p><b>Тоосны тархалт:</b> зуухны үнс лог-хэвийн: MMD (массын медиан), σ<sub>g</sub>. Шатны нийт үр ашиг η = Σ m<sub>i</sub>·η(d<sub>i</sub>); дараалсан шатуудын нэвтрэлт үржигдэнэ: Pt = Π(1 − η<sub>k</sub>).</p>" +
      "<p><b>Циклон (Лапп):</b> d<sub>50</sub> = √(9μW / (2πN<sub>e</sub>V<sub>i</sub>(ρ<sub>p</sub> − ρ<sub>g</sub>))), η(d) = 1/(1 + (d<sub>50</sub>/d)²), N<sub>e</sub> = 6, W = D/4; ΔP ≈ 8·ρV<sub>i</sub>²/2 (Шепферд–Лапп, K = 16). Жижиг D, их V<sub>i</sub> → бага d50 боловч ΔP өснө.</p>" +
      "<p><b>Ууттай шүүлтүүр:</b> ΔP = μR<sub>f</sub>V + μαWV (W — тоосны үеийн гадаргын нягт, кг/м², α — хувийн эсэргүүцэл, м/кг); A/C = Q/A = 0.8–1.5 м/мин. ΔP 1500 Па хүрэхэд импульсээр цэвэрлэнэ. Хамгийн их нэвтрэх ширхэг ≈ 0.3–0.5 мкм.</p>" +
      "<p><b>Цахилгаан шүүлтүүр (Deutsch–Anderson):</b> η = 1 − exp(−wA/Q). Потенье: w = pε₀E²dC<sub>c</sub>/(3μ), p = 3ε<sub>r</sub>/(ε<sub>r</sub> + 2). Тоосны эсэргүүцэл &gt; 10¹⁰–10¹¹ Ом·см (бага хүхэртэй нүүрс) бол буцах корона E-г бууруулна.</p>" +
      "<p><b>Скруббер:</b> SO₂ + Ca(OH)₂ → CaSO₃ + H₂O, исэлдэж CaSO₄·2H₂O; η<sub>SO₂</sub> = 1 − e<sup>−NTU</sup>, NTU нь L/G ба Ca/S-ээс хамаарна (ердийн L/G 8–20 л/м³, Ca/S 1.02–1.2). <b>Хязгаар:</b> IED 2010/75/EU V хавсралт, 2-р хэсэг (шинэ, хатуу түлш, 6 % O₂): 50–100 МВт — тоос 20, SO₂ 400; 100–300 — 20/200; &gt;300 — 10/150 мг/Нм³. C<sub>ref</sub> = C·(21 − 6)/(21 − O₂).</p>",
    safety: "ЦШ-ийн өндөр хүчдэл (−70 кВ) — газардуулж түгжихээс өмнө орох хориотой. Уутны орон сууцанд нүүрсний тоос тэсрэх аюултай, CO мэдрэгч. Шохой түлэгдэл үүсгэнэ — нүдний шил, бээлий. Яндангийн тавцан өндөрт — хамгаалах бүс.",
    steps: ["Зуух, нүүрс, ачааллыг сонгож шугамыг ажиллуулна", "Циклоны D, оролтын хурдыг өөрчилж d50 ба ширхгийн үр ашгийн муруйг ажиглана", "2-р шатыг сонгож (уут / ЦШ) ΔP, импульсийн цэвэрлэгээ, эсэргүүцлийн нөлөөг судална", "Скрубберийн L/G, Ca/S-ийг тохируулж ялгарлыг хязгаарт хүргэнэ", "Изокинетик дээж авч яндангийн тоосыг хэмжинэ", "Хэд хэдэн хувилбарыг харьцуулж дүгнэнэ"],
    params: [
      { k: "boiler", n: "Зуух", opts: Object.entries(BOIL).map(([k, v]) => [k, v.n]), v: "hob" },
      { k: "coal", n: "Нүүрс", opts: Object.entries(COAL).map(([k, v]) => [k, v.n]), v: "bag" },
      { k: "load", n: "Зуухны ачаалал", u: "%", min: 40, max: 110, step: 5, v: 100 },
      { k: "cd", n: "Циклоны диаметр D", u: "м", min: 0.25, max: 1.5, step: 0.05, v: 0.6 },
      { k: "vi", n: "Циклоны оролтын хурд Vi", u: "м/с", min: 10, max: 28, step: 1, v: 18 },
      { k: "st2", n: "2-р шат", opts: Object.entries(ST2), v: "bag" },
      { k: "ac", n: "Уут: агаар/даавууны харьцаа A/C", u: "м/мин", min: 0.6, max: 2.4, step: 0.1, v: 1.2 },
      { k: "sca", n: "ЦШ: хуримтлуулах талбай A/Q", u: "с/м", min: 20, max: 150, step: 5, v: 80 },
      { k: "so3", n: "ЦШ: SO₃ кондиционер", bool: true, v: false },
      { k: "scr", n: "Шохойн нойтон скруббер", bool: true, v: true },
      { k: "lg", n: "Скруббер L/G", u: "л/м³", min: 4, max: 20, step: 1, v: 12 },
      { k: "cas", n: "Ca/S моль харьцаа", min: 0.9, max: 1.5, step: 0.05, v: 1.05 },
      { k: "fast", n: "Хурдан горим (1 с = 5 мин; унтраавал 1 мин)", bool: true, v: true },
    ],
    actions: [{ k: "run", n: "Ажиллуулах", icon: "play", pri: true }, { k: "pulse", n: "Импульсийн цэвэрлэгээ", icon: "zap" }, { k: "samp", n: "Изокинетик дээж (30 мин)", icon: "timer" }],
    chart: { x: "Ширхгийн хэмжээ d, мкм", y: "Үр ашиг η, %", type: "line", xr: [0, 20], yr: [0, 100], series: [{ n: "Циклон", c: "#2563eb" }, { n: "Уут/ЦШ", c: "#7c3aed" }, { n: "Скруббер", c: "#0891b2" }, { n: "Нийт", c: "#dc2626" }] },
    cols: ["Зуух · нүүрс", "2-р шат", "d50, мкм", "η цикл., %", "η нийт, %", "Тоос, мг/Нм³", "SO₂, мг/Нм³", "Хязгаар"],
    view: { pos: [0, 10.8, 18], target: [0, 2.5, -0.6] },
    reset() {
      run = false; tmin = 0; Wc = 0.004; tp = 99; tr = 99; dpH = []; samp = null; rows = []; tEsp = 0;
      calc(); buildRoutes(); refresh(); setStage(); parts.forEach((q) => { q.r = -1; q.wait = Math.random() * 6; });
      X.act("run", { n: "Ажиллуулах", icon: "play", on: false });
    },
    onParam(k) {
      if (k === "fast") return;
      if (k === "st2") { buildRoutes(); setStage(); Wc = 0.004; dpH = []; tp = tr = 99; X.step(2); }
      if (k === "cd" || k === "vi") X.step(1);
      if (k === "lg" || k === "cas" || k === "scr") X.step(3);
      refresh(); parts.forEach((q) => { if (q.r >= 0) { q.r = -1; q.wait = Math.random() * 1.5; } });
    },
    onAction(k) { if (k === "run") toggleRun(); else if (k === "pulse") pulse(); else if (k === "samp") sampleStart(); },
    tick(dt, t) {
      fireM.emissiveIntensity = 1.3 + 0.4 * Math.sin(t * 9) * Math.sin(t * 5.3);
      if (run) {
        const dm = dt * (X.p.fast ? 5 : 1); tmin += dm; tp += dm; tr += dm;
        if (R.st === "bag") { const c2a = R.cin * R.c1 * R.Qn / R.Qa * 1e-6; Wc += c2a * R.V * dm; if (dpBag() >= DPSET) { Wc *= 0.1; tp = 0; } setC(X, bagM, mix("#efe6cf", "#7c7468", clamp(Wc / 0.02, 0, 1))); }
        if (R.st === "esp") { tEsp += dm; if (tEsp > 20) { tEsp = 0; tr = 0; } setC(X, plM, mix("#b6bec8", "#6b625a", clamp(tEsp / 20, 0, 1) * 0.6)); }
        if (g2(dt)) { dpH.push([+tmin.toFixed(1), R.st === "bag" ? +dpBag().toFixed(0) : 0]); if (dpH.length > 300) dpH.shift(); }
        if (samp) { samp.acc += dustNow(); samp.n++; if (tmin - samp.t0 >= 30) sampleEnd(); }
        rotor.rotation.z -= dt * 14; if (tmin > 10) X.step(0);
      }
      for (let i = 0; i < NP; i++) {
        const q = parts[i];
        if (!run || q.r < 0) { if (run) { q.wait -= dt; if (q.wait <= 0) spawn(q); } m4.makeScale(0, 0, 0); pIM.setMatrixAt(i, m4); continue; }
        const pl = routes[q.r][q.v]; q.s += q.sp * dt;
        if (q.s >= pl.L) { q.hold += dt; q.s = pl.L; if (q.hold > (q.r === 2 && R.st === "bag" ? 2.5 : 0.3)) { q.r = -1; q.wait = Math.random() * 0.5; } }
        polyAt(pl, q.s, q.q); const sz = q.sz * (q.q.y > 6.4 ? 1.6 : 1);
        m4.makeScale(sz, sz, sz); m4.setPosition(q.q.x, q.q.y, q.q.z); pIM.setMatrixAt(i, m4);
      }
      pIM.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NDR; i++) { const d = drops[i]; if (run && R.scr) { d.y -= d.v * dt; if (d.y < 1.0) d.y = d.y0; m4.makeScale(0.018, 0.035, 0.018); m4.setPosition(SCX + d.x, d.y, TZ + d.z); } else m4.makeScale(0, 0, 0); drIM.setMatrixAt(i, m4); }
      drIM.instanceMatrix.needsUpdate = true;
      const dust = R.cin * R.c3; plM2.opacity = R.scr ? 0.55 : clamp(0.15 + Math.log10(1 + dust) / 4, 0.15, 0.7);
      for (let i = 0; i < NPF; i++) { const p = puffs[i]; if (run) p.t = (p.t + dt * 0.22) % 1; const s = run ? 0.2 + p.t * 0.6 : 0; m4.makeScale(s, s, s); m4.setPosition(STX + p.t * 1.2, 6.55 + p.t * 1.4, TZ - p.t * 1.4); plIM.setMatrixAt(i, m4); }
      plIM.instanceMatrix.needsUpdate = true;
      if (g6(dt)) { drawCem(); if (run && R.st === "bag") drawDp(); }
    },
    read() {
      const dp = R.st === "bag" ? dpBag() : R.dp2;
      return [["Хийн зарцуулалт", nf(R.Qa, 0), "м³/с"], ["Орох тоос", nf(R.cin / 1000, 2), "г/Нм³"], ["Циклон d50", nf(R.d50, 2), "мкм"], ["Циклон η", nf((1 - R.c1) * 100, 1), "%"],
        ["Нийт η", nf((1 - R.c3) * 100, 3), "%"], ["Яндан: тоос", run ? nf(dustNow(), 1) : "—", "мг/Нм³"], ["SO₂ орох/гарах", `${nf(R.so2in, 0)} / ${nf(R.so2out, 0)}`, "мг/Нм³"], ["2-р шатны ΔP", nf(dp, 0), "Па"], ["Хугацаа", nf(tmin, 0), "мин"]];
    },
    busy: () => run,
    snap: () => ({ run, tmin: +tmin.toFixed(1), Wc: +Wc.toFixed(5), dpH: dpH.slice(-200), rows }),
    load(s) {
      if (!s) return; tmin = fin(+s.tmin, 0); Wc = clamp(fin(+s.Wc, 0.004), 0, 1); dpH = Array.isArray(s.dpH) ? s.dpH.filter((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)).slice(-300) : []; rows = Array.isArray(s.rows) ? s.rows : []; samp = null;
      calc(); buildRoutes(); setStage(); refresh(); toggleRun(!!s.run);
    },
  };
  return I;
};

/* ======================= thermal — шатаах зуух ба пиролиз ======================= */
WP.thermal = (X) => {
  // хог: w — чийг, a — үнс (хүлээн авсан төлөв, массын хувь); C,H,O,N,S — шатах хэсгийн (daf) элементийн найрлага, %
  const WASTE = {
    sum: { n: "УБ, орон сууцны ХАХ (зун)", sh: "ХАХ зун", w: 0.35, a: 0.18, C: 52, H: 7.0, O: 39.0, N: 1.5, S: 0.5 },
    win: { n: "Гэр хороолол (өвөл, түлшний үнс ихтэй)", sh: "Гэр хор. өвөл", w: 0.20, a: 0.55, C: 62, H: 4.5, O: 31.0, N: 1.5, S: 1.0 },
    rdf: { n: "RDF (ялгасан шатах фракц)", sh: "RDF", w: 0.15, a: 0.10, C: 58, H: 8.0, O: 32.6, N: 1.0, S: 0.4 },
  };
  // пиролизийн түүхий эд: Ea, A — Аррениус (1-р эрэмбэ), ci — эцсийн нүүрс [удаан, хурдан], Tc/sc — задралын эхлэл/өргөн,
  // ph — дэгдэмхийн конденсацлагдах хэсэг [удаан, хурдан], Tp — хоёрдогч задралын эхлэл, LHV-үүд МДж/кг
  const PF = {
    wood: { n: "Мод/биомасс (нарсны үртэс)", sh: "Мод", Ea: 120e3, A: 1e9, ci: [0.22, 0.12], Tc: 250, sc: 80, ph: [0.70, 0.85], Tp: [480, 500], LHVf: 18.5, oil: 17, gas: (T) => 7 + 0.013 * (T - 400), ch: (T) => 24 + 0.016 * (T - 300), c: "#c08a4a" },
    pe: { n: "Хуванцар (PE/PP холимог)", sh: "PE/PP", Ea: 240e3, A: 1e15, ci: [0.03, 0.02], Tc: 360, sc: 30, ph: [0.82, 0.92], Tp: [470, 500], LHVf: 43, oil: 42.5, gas: (T) => 46 - 0.02 * (T - 450), ch: () => 12, c: "#e5e7eb" },
    tire: { n: "Дугуйн резин (хэрчсэн)", sh: "Дугуй", Ea: 160e3, A: 5e10, ci: [0.38, 0.36], Tc: 280, sc: 55, ph: [0.75, 0.82], Tp: [450, 480], LHVf: 36, oil: 42, gas: (T) => 36 - 0.012 * (T - 450), ch: () => 28, c: "#27272a" },
  };
  const HR = { slow: { n: "Удаан — 10 °C/мин, 30 мин барина", b: 10 / 60, f: 0, hold: 1800 }, med: { n: "Дунд — 100 °C/мин, 15 мин", b: 100 / 60, f: 0.45, hold: 900 }, fast: { n: "Хурдан — халсан бүсэд унагаах (~1000 °C/с), 2 мин", b: 1000, f: 1, hold: 120 } };
  const VPC = 230, DHS = 3214 - 546, ETA_C = 0.27, RG = 8.314;
  const wst = () => WASTE[X.p.waste] || WASTE.sum, pf = () => PF[X.p.feed] || PF.wood, hr = () => HR[X.p.rate] || HR.slow;

  /* ---- шатаах зуухны тооцоо ---- */
  let IR = null;
  function incCalc() {
    const W = wst(), s = W.C + W.H + W.O + W.N + W.S, cb = 1 - W.w - W.a, f = (k) => W[k] / s * cb; // хүлээн авсан төлөвийн хувь (0..1)
    const C = f("C"), H = f("H"), O = f("O"), N = f("N"), S = f("S");
    const HHVd = 0.3491 * W.C / s * 100 + 1.1783 * W.H / s * 100 + 0.1005 * W.S / s * 100 - 0.1034 * W.O / s * 100 - 0.0151 * W.N / s * 100; // Channiwala–Parikh, daf
    const HHV = HHVd * cb, LHV = HHV - 2.442 * (W.w + 8.937 * H);
    const A0 = 11.51 * C + 34.3 * (H - O / 8) + 4.31 * S, Va0 = A0 / 1.293, lam = clamp(X.p.lam, 1.1, 3), mt = clamp(X.p.mfeed, 2, 25), ms = mt / 3.6; // кг/с
    const mfg = 1 - W.a + lam * A0, Ta = clamp(X.p.tair, 0, 300), Qpre = lam * A0 * 1.01 * (Ta - 25), Qash = W.a * 0.84 * 575;
    const vCO2 = 1.868 * C, vH2O = 11.12 * H + 1.244 * W.w, vSO2 = 0.7 * S, vN2 = 0.79 * lam * Va0 + 0.8 * N, vO2 = 0.21 * (lam - 1) * Va0, vDry = vCO2 + vSO2 + vN2 + vO2, vWet = vDry + vH2O;
    let T0 = 25 + ((LHV * 1000 - Qash) * 0.85 + Qpre) / (mfg * 1.25), Qaux = 0;
    if (X.p.aux && T0 < 870) { Qaux = (870 - T0) * mfg * 1.25 / 0.85; T0 = 870; }
    // дожиг бүс: 30 хэсэг; хий ханад дулаан алдаж хөрнө; УБ-ын даралт 86 кПа → эзэлхүүн их, хугацаа богино
    const prof = [[0, +T0.toFixed(1)]]; let t = 0, t850 = 0, T2 = null;
    for (let i = 0; i < 30; i++) { const x = (i + 0.5) / 30, Ti = T0 - 0.1 * (T0 - 300) * x, rho = 1.27 * 273 / (Ti + 273) * (86 / 101.3), dti = VPC / 30 / (ms * mfg / rho);
      if (T2 == null && t + dti >= 2) T2 = Ti; t += dti; if (Ti >= 850) t850 += dti; prof.push([+t.toFixed(3), +(T0 - 0.1 * (T0 - 300) * (i + 1) / 30).toFixed(1)]); }
    const Texit = prof[prof.length - 1][1], fuel = ms * LHV; // МВт
    const Qst = ms * ((LHV * 1000 + Qaux + Qpre) - mfg * 1.1 * (190 - 25) - Qash) * 0.985 - ms * Qpre; // кВт
    const steam = Math.max(0, Qst) / DHS, Pg = Math.max(0, Qst) * ETA_C / 1000, Pn = Pg * 0.86;
    const CO = Math.min(3000, 12 + 2500 * Math.exp(-(lam - 1.15) / 0.1) + 250 * Math.max(0, (850 - Texit) / 50) ** 2 + 40 * Math.max(0, mt - 15));
    const LOI = 1.0 + 6 * Math.exp(-(lam - 1.25) / 0.15) + 0.75 * Math.max(0, mt - 14) + 3 * Math.max(0, (850 - T0) / 100) + (W.w > 0.4 ? 1.5 : 0);
    IR = { W, C, H, O, S, HHV, LHV, A0, lam, mt, ms, mfg, T0, Texit, t, t850, T2, prof, fuel, steam, Pg, Pn, CO, LOI, Qaux, aux: Qaux * ms * 3600 / 42700, Ta,
      O2: vO2 / vDry * 100, Vn: vWet * ms * 3600, ashT: mt * W.a * (1 + LOI / 100), tanner: W.w <= 0.5 && W.a <= 0.6 && cb >= 0.25, cb, eta: Pn / Math.max(1e-6, fuel + Qaux * ms / 1000) * 100 };
    return IR;
  }
  /* ---- пиролизийн загвар ---- */
  function yields(T, X1, k) { const P = PF[k], f = hr().f, ci = lerp(P.ci[0], P.ci[1], f), Veq = (1 - ci) * (1 - Math.exp(-Math.max(0, T - P.Tc) / P.sc)), Tp = lerp(P.Tp[0], P.Tp[1], f), ph = lerp(P.ph[0], P.ph[1], f) * (T > Tp ? Math.exp(-(T - Tp) / 250) : 1), v = Veq * X1; return { char: 1 - v, oil: v * ph, gas: v * (1 - ph) }; }
  const kArr = (P, T) => P.A * Math.exp(-P.Ea / (RG * (T + 273.15)));

  /* ---- 3D: шатаах зуух ---- */
  const IZ = -0.4, refr = X.mat("#8a6f5c", { r: 0.9 }), shellM = X.mat("#7b8794", { m: 0.35, r: 0.5 }), steel = X.mat("#9aa3ad", { m: 0.75, r: 0.35 }), dark = X.mat("#334155", { m: 0.4, r: 0.5 });
  const glassF = own(X, "#dbeafe", { op: 0.12, r: 0.1, side: 1 });
  X.add(X.box(3.2, 0.6, 2.1, "#57534e", { r: 0.9 }), -5.0, 0, IZ); // суурь (салхин хайрцаг)
  for (let i = 0; i < 3; i++) X.add(X.box(0.7, 0.4, 0.04, "#1e3a5f"), -6.1 + i * 0.9, 0.1, IZ + 1.06);
  const bwall = X.add(X.box(4.1, 2.4, 0.08, refr), -4.45, 0.6, IZ - 1.0); // арын хана
  X.add(X.box(0.1, 2.4, 2.0, refr), -6.55, 0.6, IZ);
  X.add(X.box(2.95, 0.1, 2.0, refr), -5.05, 3.0, IZ);
  const fr = X.add(X.box(4.1, 2.4, 0.02, glassF), -4.45, 0.6, IZ + 1.0); fr.renderOrder = 2;
  X.tag(bwall, "Шатаах зуух — шамот доторлогоо, урд хана тунгалаг (зүсэлт)");
  // дожиг бүс (босоо) ба уурын зуухны хоолой
  X.add(X.box(0.08, 2.6, 2.0, refr), -3.6, 3.0, IZ); X.add(X.box(1.2, 2.6, 0.08, refr), -3.0, 3.0, IZ - 1.0);
  const fr2 = X.add(X.box(1.2, 2.6, 0.02, glassF), -3.0, 3.0, IZ + 1.0); fr2.renderOrder = 2;
  const pcM = glow(X, "#ff9a3c", 0.3); const pcGlow = X.add(new T.Mesh(new T.BoxGeometry(1.0, 4.6, 1.6).translate(0, 2.3, 0), pcM), -3.0, 0.95, IZ); pcGlow.renderOrder = 3;
  X.tag(pcGlow, "Дожиг бүс (2-р агаарын дараа): IED — хий ≥ 850 °C-д ≥ 2 с байх ёстой");
  const boiler = X.add(X.box(1.45, 5.6, 2.0, shellM), -1.6, 0, IZ - 0.02); boiler.material = own(X, "#7b8794", { m: 0.35, r: 0.5, op: 0.55 }); boiler.renderOrder = 2;
  X.tag(boiler, "Уурын зуух (хэт халаагч, ууршуулагч, экономайзер) — 40 бар / 400 °C");
  [["#b91c1c", -2.15], ["#ea580c", -1.65], ["#2563eb", -1.15]].forEach(([c, x]) => { for (let i = 0; i < 5; i++) X.add(X.cyl(0.035, 0.035, 4.2, c, { seg: 6 }), x + (i % 2) * 0.12 - 0.06, 1.0, IZ - 0.7 + i * 0.35); });
  const drum = X.add(X.cyl(0.28, 0.28, 2.5, steel, { seg: 20 }), -1.1, 5.95, IZ); drum.rotation.z = Math.PI / 2; // −3.6…−1.1 — тавцан дээр X.tag(drum, "Уурын бөмбөр");
  X.add(X.box(0.12, 0.35, 0.12, steel), -3.0, 5.6, IZ); X.add(X.box(0.12, 0.35, 0.12, steel), -1.6, 5.6, IZ);
  X.add(X.box(2.6, 0.1, 2.0, refr), -2.35, 5.6, IZ);
  // тэжээлийн юүлүүр, шахагч
  const hopG = new T.CylinderGeometry(0.85, 0.42, 0.9, 4, 1); hopG.rotateY(Math.PI / 4); hopG.translate(0, 0.45, 0);
  const hopper = X.add(new T.Mesh(hopG, X.mat("#6b7280", { m: 0.4, r: 0.5 })), -6.0, 4.15, IZ); X.tag(hopper, "Тэжээлийн юүлүүр — краны хясаагаар хог хийнэ");
  X.add(X.box(0.6, 1.2, 0.6, X.mat("#6b7280", { m: 0.4 })), -6.0, 3.0, IZ);
  const ram = X.add(X.box(0.6, 0.3, 1.2, "#1e3a5f", { m: 0.4 }), -6.35, 1.45, IZ); X.tag(ram, "Гидравлик шахагч — хогийг сараалж руу түлхэнэ");
  // хөдөлгөөнт сараалж (налуу)
  const G0 = [-6.2, 1.5], G1 = [-3.45, 0.95], NG = 7, grates = [];
  for (let i = 0; i < NG; i++) { const u = (i + 0.5) / NG, b = X.box(0.42, 0.12, 1.7, X.mat(i % 2 ? "#57534e" : "#44403c", { m: 0.5, r: 0.6 })); b.rotation.z = -0.2; X.add(b, lerp(G0[0], G1[0], u), lerp(G0[1], G1[1], u) - 0.12, IZ); grates.push(b);
    const hgt = lerp(G0[1], G1[1], u) - 0.12 - 0.6 - 0.05; if (hgt > 0.05) X.add(X.box(0.38, hgt, 1.7, "#3f3f46", { r: 0.8 }), lerp(G0[0], G1[0], u), 0.6, IZ); }
  X.tag(grates[3], "Хөдөлгөөнт сараалж (урагш-хойш гүйх мөрүүд): хатах → шатах → шатаж дуусах бүс; доороос 1-р агаар");
  const ashB = X.add(X.box(0.9, 0.6, 1.9, X.mat("#475569", { m: 0.3 })), -2.95, 0.0, IZ); X.add(X.box(0.8, 0.02, 1.8, own(X, "#1e3a4a", { r: 0.2 })), -2.95, 0.6, IZ); X.tag(ashB, "Шлак/үнс гаргагч (усан битүүмж) — LOI ≤ 5 %, TOC ≤ 3 %");
  // хогийн давхарга (InstancedMesh, өнгө бүс бүрт)
  const NB = 70, bedIM = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.8 }), NB); bedIM.frustumCulled = false; X.add(bedIM, 0, 0, 0);
  const br = rng(31), bed = Array.from({ length: NB }, (_, i) => ({ u: i / NB, z: (br() - 0.5) * 1.4, h: br() * 0.18, s: 0.1 + br() * 0.08, col: X.col(["#a16207", "#e5e7eb", "#2563eb", "#65a30d", "#78716c", "#f59e0b"][i % 6]), ry: br() * 3 }));
  const tmpC = new T.Color(), cBurn = X.col("#ff7a1a"), cAsh = X.col("#9ca3af");
  const flames = []; for (let i = 0; i < 6; i++) { const u = 0.25 + i * 0.09, f = new T.Group(); X.add(f, lerp(G0[0], G1[0], u), lerp(G0[1], G1[1], u) + 0.05, IZ + (i % 2 ? 0.35 : -0.35));
    const fo = new T.Mesh(new T.ConeGeometry(0.22, 1.0, 12, 1, true), glow(X, "#ff8a2b", 0.55)); fo.position.y = 0.5; f.add(fo); const fi = new T.Mesh(new T.ConeGeometry(0.1, 0.5, 12, 1, true), glow(X, "#ffe08a", 0.7)); fi.position.y = 0.25; f.add(fi); flames.push(f); }
  // 2-р агаарын хошуу
  [-0.6, 0.6].forEach((z) => X.add(X.cyl(0.05, 0.05, 0.3, steel, { seg: 8 }), -3.65, 2.7, IZ + z).rotation.z = Math.PI / 2);
  const lblI = X.label("", [-4.8, 3.6, IZ]), lblP = X.label("", [-3.0, 6.55, IZ]);

  /* ---- 3D: пиролизийн хоолой зуух ---- */
  const PX = 3.3, PY = 0.85, PZ = 0.1, TZ2 = PZ + 0.28;
  const fbody = X.mat("#e5e7eb", { m: 0.2, r: 0.5 });
  const fbase = X.add(X.box(2.4, 0.3, 1.2, fbody), PX, 0, PZ); X.add(X.box(2.4, 0.25, 1.2, fbody), PX, 1.15, PZ); X.add(X.box(0.8, 0.85, 1.2, fbody), PX - 0.8, 0.3, PZ); X.add(X.box(0.8, 0.85, 1.2, fbody), PX + 0.8, 0.3, PZ);
  X.add(X.box(0.8, 0.85, 0.6, fbody), PX, 0.3, PZ - 0.3);
  const hotM = own(X, "#3f1d1d", { e: "#ff5a1f", ei: 0 }); X.add(X.box(0.8, 0.85, 0.02, hotM), PX, 0.3, PZ + 0.015);
  const pwin = X.add(X.box(0.8, 0.85, 0.02, glassF), PX, 0.3, PZ + 0.59); pwin.renderOrder = 2;
  X.tag(fbase, "Хоолой зуух (1100 °C хүртэл) — харах цонхтой");
  const tube = X.add(X.cyl(0.15, 0.15, 4.0, X.glass(), { open: true, seg: 20 }), PX - 2.0, PY, TZ2); tube.rotation.z = -Math.PI / 2; tube.renderOrder = 2; X.tag(tube, "Кварц хоолой Ø30 мм — N₂ урсгалд (хүчилтөрөгчгүй)");
  [PX - 2.0, PX + 2.0].forEach((x) => { const f = X.cyl(0.2, 0.2, 0.12, steel, { seg: 16 }); f.rotation.z = Math.PI / 2; X.add(f, x + 0.06, PY, TZ2); });
  X.add(X.box(0.55, 0.06, 0.2, "#f5f5f4"), PX, 0.72, TZ2);
  const sampM = own(X, "#c08a4a", { r: 0.9, flat: true }), sample = X.add(X.box(0.46, 1, 0.15, sampM), PX, 0.78, TZ2); sample.scale.y = 0.08;
  X.tag(sample, "Дээж 10 г, керамик завь");
  const ctrl = X.device({ w: 1.7, h: 0.95, d: 0.5, color: "#f1f5f9", screen: { w: 1.5, h: 0.6, y: 0.55, bg: "#140606", fg: "#fca5a5", px: 400 } }); X.add(ctrl.g, PX, 0, 1.75); X.tag(ctrl.g, "Температурын программ удирдлага (PID, термопар K)");
  const bal = X.device({ w: 1.2, h: 0.45, d: 1.0, color: "#e5e7eb", screen: { w: 0.85, h: 0.24, y: 0.28, bg: "#06140d", px: 260 } }); X.add(bal.g, 1.35, 0, 1.7); X.tag(bal.g, "Аналитик жин 0.001 г");
  const n2 = X.add(X.cyl(0.24, 0.24, 2.6, "#1f2937", { m: 0.4, seg: 20 }), 1.05, 0, -1.95); X.tag(n2, "N₂ баллон, редуктор, ротаметр (200 мл/мин)");
  X.add(X.sphere(0.24, "#1f2937", { seg: 16 }), 1.05, 2.6, -1.95); X.add(X.cyl(0.06, 0.06, 0.25, steel), 1.05, 2.8, -1.95);
  const n2t = X.text("N₂", { w: 0.36, size: 64, color: "#ffffff" }); X.add(n2t, 1.05, 1.6, -1.69);
  pipe(X, [[1.05, 2.95, -1.95], [1.05, 3.05, -1.95], [1.05, 3.05, -1.2], [1.05, PY, -1.2], [1.05, PY, TZ2], [PX - 2.12, PY, TZ2]], 0.025, X.mat("#16a34a", { r: 0.5 }));
  // конденсатор (мөсөн банн) ба хийн уут
  const CX = 6.5, CZ = 0.25;
  const bath = X.add(X.box(1.5, 0.55, 0.95, own(X, "#e0f2fe", { r: 0.1, op: 0.28, side: 1 })), CX, 0, CZ); bath.renderOrder = 2; const ice = X.add(X.box(1.4, 0.12, 0.85, "#dbeafe", { r: 0.3 }), CX, 0.0, CZ);
  for (let i = 0; i < 9; i++) X.add(X.box(0.14, 0.12, 0.14, own(X, "#f0f9ff", { r: 0.1, op: 0.75 })), CX - 0.6 + (i % 5) * 0.3, 0.12 + (i > 4 ? 0.12 : 0), CZ + (i % 2 ? 0.38 : -0.38));
  X.tag(ice, "Мөсөн банн 0 °C — уур конденсацлагдаж тос (тар) болно");
  const fl = [CX - 0.38, CX + 0.38].map((x) => { const v = X.vessel("flask", { r: 0.28, h: 0.85, color: "#5b3a1a", level: 0, op: 0.9 }); X.add(v.g, x, 0.15, CZ); return v; });
  pipe(X, [[PX + 2.12, PY, TZ2], [CX - 0.38, PY + 0.35, TZ2], [CX - 0.38, 0.95, CZ]], 0.025, X.mat("#d6d3d1", { r: 0.3 }));
  pipe(X, [[CX - 0.32, 1.02, CZ], [CX - 0.32, 1.25, CZ], [CX + 0.38, 1.25, CZ], [CX + 0.38, 0.95, CZ]], 0.025, X.mat("#d6d3d1", { r: 0.3 }));
  const BGX = 7.35, BGZ = -1.0;
  X.add(X.cyl(0.03, 0.03, 0.75, steel, { seg: 6 }), BGX, 0, BGZ); X.add(X.box(0.5, 0.04, 0.5, dark), BGX, 0, BGZ);
  const bagM = own(X, "#cbd5e1", { r: 0.3, m: 0.1, op: 0.85 }), gbag = X.add(new T.Mesh(new T.SphereGeometry(0.5, 20, 12), bagM), BGX, 1.05, BGZ); gbag.scale.set(0.3, 0.12, 0.25);
  X.tag(gbag, "Тедлар хийн уут — пиролизийн хий (H₂, CO, CH₄, CO₂, C₂+), ГХ-аар шинжилнэ");
  pipe(X, [[CX + 0.44, 1.02, CZ], [CX + 0.44, 1.3, CZ], [BGX, 1.3, CZ], [BGX, 1.3, BGZ + 0.3]], 0.025, X.mat("#d6d3d1", { r: 0.3 }));
  const bd = board(X, 5.0, 2.5, { px: 1280, y: 1.35 }); X.add(bd.g, 4.75, 0, -2.75); X.tag(bd.g, "Шинжилгээний самбар");
  const lblF = X.label("", [PX, 1.5, PZ + 0.62]), lblC = X.label("Конденсатор (0 °C)", [CX - 0.2, 1.3, CZ + 0.5]), lblB = X.label("", [BGX, 1.45, BGZ + 0.45]);

  /* ---- төлөв ---- */
  let on = false, pr = null, runs = [], incRecs = [], tg = [], tgRef = [], anim = 0;
  const g4 = gate(4), g10 = gate(10), m4 = new T.Matrix4(), q4 = new T.Quaternion(), e4 = new T.Euler(), v4 = new T.Vector3(), s4 = new T.Vector3();
  const isInc = () => X.p.proc !== "pyr";
  function cfgChart() {
    if (isInc()) X.chartCfg({ x: "Дожиг бүсэд байх хугацаа t, с", y: "Хийн температур, °C", type: "line", xr: [0, 4], yr: [600, 1250], lines: [{ y: 850, n: "850 °C", c: "#e11d48" }, { x: 2, n: "2 с", c: "#e11d48" }], series: [{ n: "Одоогийн", c: "#ea580c" }, { n: "Бүртгэсэн", c: "#94a3b8" }] });
    else X.chartCfg({ x: "Эцсийн температур, °C", y: "Бүтээгдэхүүний гарц, %", type: "both", xr: [300, 800], yr: [0, 100], lines: [], series: [{ n: "Нүүрс/үлдэгдэл", c: "#44403c" }, { n: "Тос/тар", c: "#b45309" }, { n: "Хий", c: "#0891b2" }, { n: "", c: "#44403c" }, { n: "", c: "#b45309" }, { n: "", c: "#0891b2" }] });
  }
  function plotInc() { X.plotSet(0, IR.prof); X.plotSet(1, incRecs.length ? incRecs[incRecs.length - 1].prof : []); }
  function plotPyr() {
    const k = X.p.feed, C = [], O = [], G = [];
    for (let T = 300; T <= 800; T += 50) { const y = yields(T, 1, k); C.push([T, +(y.char * 100).toFixed(1)]); O.push([T, +(y.oil * 100).toFixed(1)]); G.push([T, +(y.gas * 100).toFixed(1)]); }
    X.plotSet(0, C); X.plotSet(1, O); X.plotSet(2, G);
    const R = runs.filter((r) => r.k === k && r.rate === X.p.rate).sort((a, b) => a.T - b.T);
    X.plotSet(3, R.map((r) => [r.T, r.char])); X.plotSet(4, R.map((r) => [r.T, r.oil])); X.plotSet(5, R.map((r) => [r.T, r.gas]));
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      if (isInc()) {
        const R = IR; txt(c, `Таннерын гурвалжин — ${R.W.sh}`, 16, 32, { f: F(34, 800) });
        // гурвалжин: дээд — шатах, зүүн доод — ус, баруун доод — үнс
        const ox = 50, oy = H - 64, L = 470, P = (w, a) => { const cb = 1 - w - a; return [ox + L * (a + cb / 2), oy - L * 0.866 * cb]; };
        c.beginPath(); [[1, 0], [0, 1], [0, 0]].forEach(([w, a], i) => { const [x, y] = P(w, a); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fillStyle = "#f1f5f9"; c.fill(); c.strokeStyle = "#475569"; c.lineWidth = 2; c.stroke();
        c.beginPath(); [[0.5, 0.25], [0.15, 0.6], [0, 0.6], [0, 0], [0.5, 0]].forEach(([w, a], i) => { const [x, y] = P(w, a); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fillStyle = "rgba(22,163,74,.22)"; c.fill(); c.strokeStyle = "#16a34a"; c.stroke();
        txt(c, "Ус", P(1, 0)[0] + 6, oy + 30, { f: F(30, 800), a: "center" }); txt(c, "Үнс", P(0, 1)[0] - 6, oy + 30, { f: F(30, 800), a: "center" }); txt(c, "Шатах", P(0, 0)[0], P(0, 0)[1] - 20, { f: F(30, 800), a: "center" });
        txt(c, "өөрөө шатах муж: w ≤ 50, a ≤ 60, шатах ≥ 25 %", 16, 72, { f: F(25, 700), c: "#15803d" });
        const [px, py] = P(R.W.w, R.W.a); c.fillStyle = R.tanner ? "#16a34a" : "#dc2626"; c.beginPath(); c.arc(px, py, 12, 0, TAU); c.fill();
        txt(c, `w ${nf(R.W.w * 100, 0)} %, a ${nf(R.W.a * 100, 0)} %`, px > 300 ? px - 18 : px + 18, py - 22, { f: F(27, 800), c: R.tanner ? "#15803d" : "#b91c1c", halo: "#fff", a: px > 300 ? "right" : "left" });
        const x2 = 560; txt(c, "Эрчим хүчний тэнцэл", x2, 32, { f: F(34, 800) });
        const L2 = [["LHV (Channiwala–Parikh)", `${nf(R.LHV, 2)} МДж/кг`], ["Түлшний чадал", `${nf(R.fuel, 1)} МВт`], ["Онолын агаар A₀", `${nf(R.A0, 2)} кг/кг`], ["Утааны хий", `${nf(R.Vn / 1000, 1)} мян. Нм³/ц`], ["O₂ (хуурай)", `${nf(R.O2, 1)} %`], ["T дожиг эхэнд / 2 с-д", `${nf(R.T0, 0)} / ${R.T2 == null ? "—" : nf(R.T2, 0)} °C`], ["≥ 850 °C-д байх хугацаа", `${nf(R.t850, 2)} с`], ["Уур 40 бар/400 °C", `${nf(R.steam * 3.6, 1)} т/ц`], ["Цахилгаан (цэвэр)", `${nf(R.Pn, 2)} МВт · η ${nf(R.eta, 1)} %`], ["CO / LOI", `${nf(R.CO, 0)} мг/Нм³ · ${nf(R.LOI, 1)} %`]];
        L2.forEach(([a, b], i) => { const y = 84 + i * ((H - 100) / L2.length); txt(c, a, x2, y, { f: F(27, 700), c: "#334155" }); txt(c, b, W - 16, y, { f: F(29, 800), a: "right", c: (i === 6 && R.t850 < 2) || (i === 9 && R.CO > 50) ? "#b91c1c" : "#0f172a" }); });
      } else {
        const P = pf(); txt(c, `Масс алдагдал (TG) — ${P.sh}, ${hr().n.split(" —")[0]}`, 16, 32, { f: F(34, 800) });
        gplot(c, 6, 54, W * 0.56, H - 60, [{ pts: tgRef, c: "#94a3b8", w: 4, dash: [10, 7] }, { pts: tg, c: "#dc2626", w: 6 }], { xr: [25, 820], yr: [0, 105], fs: 28, xl: "T, °C", yl: "Масс, %", l: 96, b: 62, xt: [100, 300, 500, 700], ny: 4 });
        txt(c, "Сүүлийн туршилтууд", W * 0.6, 32, { f: F(34, 800) });
        const last = runs.slice(-5); if (!last.length) txt(c, "— дээж задлаагүй байна —", W * 0.6, 96, { f: F(28, 600), c: "#64748b" });
        last.forEach((r, i) => { const y = 66 + i * ((H - 80) / 5), x0 = W * 0.6, bw = W * 0.4 - 16;
          txt(c, `${PF[r.k].sh} ${r.T} °C · ${HR[r.rate].n.split(" —")[0]}`, x0, y + 8, { f: F(26, 700) });
          let x = x0; [["#44403c", r.char], ["#b45309", r.oil], ["#0891b2", r.gas]].forEach(([cc, v]) => { c.fillStyle = cc; c.fillRect(x, y + 26, bw * v / 100, 40); if (v > 10) txt(c, nf(v, 0), x + bw * v / 200, y + 46, { f: F(25, 800), c: "#fff", a: "center" }); x += bw * v / 100; }); });
      }
    });
  }
  function conclude() {
    if (isInc()) {
      const R = IR, ok = R.t850 >= 2;
      X.result(`${R.W.sh}: LHV <b>${nf(R.LHV, 2)} МДж/кг</b> (HHV ${nf(R.HHV, 2)}), ${R.tanner ? "Таннерын өөрөө шатах мужид" : "<b>Таннерын мужаас гадна — нэмэлт түлш шаардлагатай</b>"}. λ = ${nf(R.lam, 2)} (O₂ ${nf(R.O2, 1)} %), агаар ${nf(R.Ta, 0)} °C: дожиг бүсийн эхэнд ${nf(R.T0, 0)} °C, ` +
        `≥ 850 °C-д <b>${nf(R.t850, 2)} с</b> → ${ok ? "IED 2010/75/EU 50(2)-р зүйл (850 °C, 2 с) <b style='color:#15803d'>хангана</b>" : "<b style='color:#b91c1c'>850 °C / 2 с хангахгүй</b> (λ багасгах, агаар халаах, тэжээл бууруулах, туслах шатаагч)"}` +
        (R.Qaux > 0 ? `; туслах шатаагч ${nf(R.aux, 0)} кг/ц дизель` : "") + `. Уур ${nf(R.steam * 3.6, 1)} т/ц → цэвэр цахилгаан ${nf(R.Pn, 2)} МВт (η<sub>эл</sub> ${nf(R.eta, 1)} %), CO ${nf(R.CO, 0)} мг/Нм³ (хязгаар 50), шлак ${nf(R.ashT, 2)} т/ц, LOI ${nf(R.LOI, 1)} %.`);
      if (ok) X.step(1);
    } else {
      const k = X.p.feed, R = runs.filter((r) => r.k === k); if (!R.length) { X.result(null); return; }
      const r = R[R.length - 1], P = PF[k], eIn = P.LHVf, eo = r.oil / 100 * P.oil, eg = r.gas / 100 * P.gas(r.T) * 0.85, ec = r.char / 100 * P.ch(r.T);
      X.result(`${P.n}, ${r.T} °C, ${HR[r.rate].n.split(",")[0]}: нүүрс <b>${nf(r.char, 1)} %</b>, тос/тар <b>${nf(r.oil, 1)} %</b>, хий <b>${nf(r.gas, 1)} %</b> (задралын зэрэг ${nf(r.X * 100, 1)} %). Энерги: тос ${nf(eo / eIn * 100, 0)} %, хий ${nf(eg / eIn * 100, 0)} %, нүүрс ${nf(ec / eIn * 100, 0)} % (түүхий эд ${eIn} МДж/кг). ` +
        (R.length >= 3 ? "Температур өсөхөд нүүрс багасаж, 450–500 °C-аас дээш уур хоёрдогч задарч хийн гарц өснө; хурдан халаалт тосны гарцыг нэмэгдүүлнэ." : "3-аас дээш температурт давтаж муруйг байгуул."));
      if (R.length >= 3) X.step(5);
    }
  }
  function setProc(look) {
    const inc = isInc(); cfgChart(); if (look) X.look(inc ? [-3.2, 2.6, -0.4] : [4.8, 1.2, -0.4], inc ? 15 : 12.5);
    X.act("go", { n: inc ? (on ? "Зуух зогсоох" : "Зуух ажиллуулах") : (pr ? "Пиролиз явагдаж байна…" : "Пиролиз эхлүүлэх"), icon: inc && on ? "pause" : "play", on: inc && on });
    X.act("rec", { n: inc ? "Горим бүртгэх" : "Дээжийг жигнэх (тэнцэл)", disabled: false });
    if (inc) plotInc(); else plotPyr(); drawBoard(); conclude();
  }
  function startPyr() {
    if (pr) { X.note("Пиролиз явагдаж байна — дуусахыг хүлээнэ үү"); return; }
    const P = pf(), H = hr(), Tf = clamp(X.p.tfin, 300, 800);
    pr = { k: X.p.feed, rate: X.p.rate, Tf, T: H.f >= 1 ? Tf : 25, t: 0, X: 0, ph: H.f >= 1 ? "hold" : "purge", th: 0, m0: 10 };
    tg = [[25, 100]]; tgRef = []; for (let T = 50; T <= 820; T += 10) { const y = yields(Math.min(T, Tf), 1, pr.k); tgRef.push([T, +(y.char * 100).toFixed(1)]); }
    setC(X, sampM, P.c); sample.scale.y = 0.08; fl.forEach((v) => v.setLevel(0)); gbag.scale.set(0.3, 0.12, 0.25); X.step(3);
    X.act("go", { n: "Пиролиз явагдаж байна…" });
    X.note(H.f >= 1 ? `Хоолой ${Tf} °C-д халсан — дээжийг шууд унагав (хурдан пиролиз, уурын хугацаа < 2 с)` : `N₂-оор үлээж хүчилтөрөгчийг гаргаад ${nf(H.b * 60, 0)} °C/мин хурдаар ${Tf} °C хүртэл халаана`);
  }
  function finishPyr() {
    const y = yields(pr.Tf, pr.X, pr.k), rn = rng(1000 + runs.length * 7 + pr.Tf), nz = (v) => clamp(v * 100 + 0.6 * gss(rn), 0, 100);
    let ch = nz(y.char), oil = nz(y.oil), gas = 100 - ch - oil; if (gas < 0) { oil += gas; gas = 0; }
    const r = { k: pr.k, rate: pr.rate, T: pr.Tf, char: +ch.toFixed(1), oil: +oil.toFixed(1), gas: +gas.toFixed(1), X: +pr.X.toFixed(4) }; runs.push(r); if (runs.length > 40) runs.shift();
    const P = PF[r.k];
    X.row(["Пиролиз", P.sh, HR[r.rate].n.split(" —")[0], String(r.T), `нүүрс/үлд. ${nf(r.char, 1)} %`, `тос ${nf(r.oil, 1)} %`, `хий ${nf(r.gas, 1)} % (${nf(P.gas(r.T), 1)} МДж/Нм³)`]);
    pr = null; X.act("go", { n: "Пиролиз эхлүүлэх" }); X.step(4); plotPyr(); drawBoard(); conclude(); X.sync();
  }
  function recInc() {
    const R = IR; incRecs.push({ prof: R.prof }); if (incRecs.length > 10) incRecs.shift();
    X.row(["Шатаах", R.W.sh, `λ ${nf(R.lam, 2)} · ${nf(R.mt, 1)} т/ц · агаар ${nf(R.Ta, 0)} °C`, nf(R.T0, 0), `τ850 = ${nf(R.t850, 2)} с`, `O₂ ${nf(R.O2, 1)} %, CO ${nf(R.CO, 0)}`, `уур ${nf(R.steam * 3.6, 1)} т/ц, P ${nf(R.Pn, 2)} МВт`]);
    X.step(2); plotInc(); conclude(); X.sync();
  }

  const I = {
    title: "Шатаах зуух ба пиролиз",
    goal: "Хатуу хаягдлын <b>сараалжтай шатаах зууханд</b> найрлагаас LHV, агаарын хэрэгцээ, утааны хийг тооцож, илүүдэл агаар, тэжээл, агаар халаалтаас <b>850 °C / 2 с</b> шаардлага, уурын зуух ба цахилгааны гарц хэрхэн хамаарахыг судална; <b>пиролизийн</b> хоолой зууханд нүүрс/тос/хийн гарцыг температур, халаах хурдаас хамааруулан хэмжинэ.",
    kit: ["Сараалжтай шатаах зуух 12.5 т/ц (загвар), гидравлик шахагч, 1/2-р агаар", "Дожиг бүс 230 м³, термопар", "Уурын зуух 40 бар/400 °C, турбин-генератор (η ≈ 27 %)", "Хоолой зуух 1100 °C, кварц хоолой, керамик завь", "N₂ баллон, ротаметр, мөсөн банн конденсатор, Тедлар уут", "Аналитик жин 0.001 г, PID температур удирдлага"],
    theory: "<p><b>Илчлэг:</b> HHV<sub>daf</sub> = 0.3491C + 1.1783H + 0.1005S − 0.1034O − 0.0151N (Channiwala–Parikh, % масс, МДж/кг); LHV = HHV·(1 − w − a) − 2.442·(w + 8.94H<sub>ar</sub>). <b>Таннерын гурвалжин:</b> чийг ≤ 50 %, үнс ≤ 60 %, шатах ≥ 25 % (LHV ≳ 5–6 МДж/кг) бол нэмэлт түлшгүй шатна.</p>" +
      "<p><b>Агаар:</b> A₀ = 11.51C + 34.3(H − O/8) + 4.31S (кг/кг), λ = 1.6–2.0; утааны хий m<sub>fg</sub> = 1 − a + λA₀. Хийн температур T ≈ 25 + [(LHV − Q<sub>үнс</sub>)·0.85 + Q<sub>агаар</sub>]/(m<sub>fg</sub>c<sub>p</sub>). λ өсөхөд хий шингэрч T буурч, эзэлхүүн өсөж хугацаа богиносно.</p>" +
      "<p><b>IED 2010/75/EU 50(2)-р зүйл:</b> сүүлийн агаарын дараа хий ≥ 850 °C-д ≥ 2 с (Cl &gt; 1 % бол 1100 °C) — диоксин/фуран задлах; шлакны TOC &lt; 3 % (LOI &lt; 5 %). Хугацаа τ = ∫dV/Q(T); УБ-д агаарын даралт 86 кПа тул хийн эзэлхүүн ~18 % их.</p>" +
      "<p><b>Эрчим хүч:</b> уур = Q/(h<sub>уур</sub> − h<sub>тэжээл</sub>), цахилгаан ≈ 20–25 % (цэвэр ~18–22 %). <b>Пиролиз</b> (O₂-гүй, 300–800 °C): задрал dX/dt = A·e<sup>−Ea/RT</sup>(1 − X); бага температур, удаан халаалт → нүүрс их; 450–550 °C, хурдан халаалт, богино уурын хугацаа → тос их; &gt; 600 °C хоёрдогч задралаар хий их.</p>",
    safety: "Шатаах зуухны ажиглалтын цонхоор зөвхөн хамгаалалтын шилээр харна; зуухны даралт сөрөг байх ёстой (утаа гарахгүй). Пиролизийн хий (CO, H₂) хортой, шатамхай — татах шүүгээнд, CO мэдрэгчтэй. Хоолой зуухыг N₂ урсгалгүйгээр халаахгүй; халуун завийг хясаагаар авна.",
    steps: ["Хогийн төрлийг сонгож Таннерын гурвалжинд байршлыг, LHV-ийг үнэлнэ", "Илүүдэл агаар λ, тэжээл, агаарын температурыг өөрчилж 850 °C / 2 с шалгана", "Горимыг бүртгэж уур, цахилгаан, CO, LOI-г харьцуулна", "Пиролиз: түүхий эд, халаах хурд, эцсийн температурыг сонгож эхлүүлнэ", "Нүүрс, тос, хийн гарцыг жигнэж бүртгэнэ", "3-аас дээш температурт давтаж гарцын муруйг загвартай харьцуулна"],
    params: [
      { k: "proc", n: "Судлах процесс", opts: [["inc", "Сараалжтай шатаах зуух"], ["pyr", "Пиролиз (хоолой зуух)"]], v: "inc" },
      { k: "waste", n: "Шатаах: хог", opts: Object.entries(WASTE).map(([k, v]) => [k, v.n]), v: "sum" },
      { k: "lam", n: "Шатаах: илүүдэл агаар λ", min: 1.2, max: 2.6, step: 0.05, v: 1.8 },
      { k: "mfeed", n: "Шатаах: тэжээл", u: "т/ц", min: 6, max: 18, step: 0.5, v: 12.5 },
      { k: "tair", n: "Шатаах: 1-р агаарын температур", u: "°C", min: 20, max: 250, step: 10, v: 20 },
      { k: "aux", n: "Шатаах: туслах шатаагч (T < 850 °C үед)", bool: true, v: false },
      { k: "feed", n: "Пиролиз: түүхий эд", opts: Object.entries(PF).map(([k, v]) => [k, v.n]), v: "wood" },
      { k: "rate", n: "Пиролиз: халаах хурд", opts: Object.entries(HR).map(([k, v]) => [k, v.n]), v: "slow" },
      { k: "tfin", n: "Пиролиз: эцсийн температур", u: "°C", min: 300, max: 800, step: 50, v: 500 },
      { k: "fast", n: "Хурдан горим (1 с = 10 мин; унтраавал 2 мин)", bool: true, v: true },
    ],
    actions: [{ k: "go", n: "Зуух ажиллуулах", icon: "play", pri: true }, { k: "rec", n: "Горим бүртгэх", icon: "check" }],
    chart: { x: "Дожиг бүсэд байх хугацаа t, с", y: "Хийн температур, °C", type: "line", xr: [0, 4], yr: [600, 1250], series: [{ n: "Одоогийн", c: "#ea580c" }, { n: "Бүртгэсэн", c: "#94a3b8" }] },
    cols: ["Процесс", "Түүхий эд", "Нөхцөл", "T, °C", "Үр дүн 1", "Үр дүн 2", "Үр дүн 3"],
    view: { pos: [0.4, 10.2, 19.5], target: [0.2, 2.6, -0.4] },
    reset() { on = false; pr = null; runs = []; incRecs = []; tg = []; tgRef = []; incCalc(); setProc(); },
    onParam(k) {
      if (k === "fast") return;
      if (k === "proc") { setProc(true); return; }
      if (["waste", "lam", "mfeed", "tair", "aux"].includes(k)) { incCalc(); if (k === "waste") X.step(0); if (isInc()) { plotInc(); drawBoard(); conclude(); } return; }
      if (!isInc()) { if (pr && (k === "feed" || k === "rate")) X.note("Явагдаж буй туршилтад нөлөөлөхгүй — дараагийн дээжид хэрэглэгдэнэ"); plotPyr(); drawBoard(); conclude(); }
    },
    onAction(k) {
      if (k === "go") { if (isInc()) { on = !on; X.step(0); setProc(); } else startPyr(); return; }
      if (k === "rec") { if (isInc()) { if (!on) { on = true; X.note("Зуухыг асаалаа — тогтвортой горимыг бүртгэв"); setProc(); } recInc(); } else if (pr) X.note("Туршилт дууссаны дараа завь, конденсатор, хийн уутыг жигнэж автоматаар бүртгэнэ"); else if (runs.length) { const r = runs[runs.length - 1]; X.note(`Сүүлийн дээж: нүүрс ${nf(r.char * 0.1, 3)} г, тос ${nf(r.oil * 0.1, 3)} г, хий (зөрүүгээр) ${nf(r.gas * 0.1, 3)} г — 10 г-аас`); } else X.note("Эхлээд «Пиролиз эхлүүлэх»-ээр дээжийг задлана уу", true); }
    },
    tick(dt, t) {
      // шатаах зуух: хөдөлгөөн
      const R = IR, heat = on ? clamp((R.T0 - 600) / 500, 0.15, 1) : 0; anim += on ? dt : 0;
      grates.forEach((g, i) => { g.position.x = lerp(G0[0], G1[0], (i + 0.5) / NG) + (i % 2 ? Math.sin(anim * 2.2) * 0.05 : 0); });
      ram.position.x = -6.35 + (on ? 0.12 * (0.5 + 0.5 * Math.sin(anim * 0.9)) : 0);
      const sp = on ? 0.025 * R.mt / 12.5 : 0;
      for (let i = 0; i < NB; i++) { const b = bed[i]; b.u += sp * dt; if (b.u > 1.12) b.u -= 1.12;
        const u = Math.min(b.u, 1), x = lerp(G0[0], G1[0], u) + 0.1, y = b.u > 1 ? lerp(G1[1], 0.55, (b.u - 1) / 0.12) : lerp(G0[1], G1[1], u) + 0.02 + b.h * (1 - u * 0.6), s = b.s * (1 - 0.45 * clamp((u - 0.3) / 0.6, 0, 1));
        e4.set(0, b.ry, -0.2); q4.setFromEuler(e4); s4.set(s, s * 0.7, s); v4.set(x, y + s * 0.35, IZ + b.z); m4.compose(v4, q4, s4); bedIM.setMatrixAt(i, m4);
        if (u < 0.25) tmpC.copy(b.col); else if (u < 0.75) tmpC.copy(cBurn).lerp(b.col, on ? 0.15 : 0.8); else tmpC.copy(cAsh); bedIM.setColorAt(i, tmpC); }
      bedIM.instanceMatrix.needsUpdate = true; if (bedIM.instanceColor) bedIM.instanceColor.needsUpdate = true;
      flames.forEach((f, i) => { f.visible = heat > 0; if (f.visible) { const k = heat * (0.85 + 0.15 * Math.sin(t * 13 + i * 1.7)); f.scale.set(0.8 + heat * 0.4, k * 1.5, 0.8 + heat * 0.4); } });
      pcM.opacity = on ? 0.12 + 0.3 * clamp((R.T0 - 700) / 400, 0, 1) : 0; setC(X, pcM, R.t850 >= 2 ? "#ffb347" : "#ff5a2a");
      // пиролиз
      if (pr) {
        const P = PF[pr.k], H = HR[pr.rate], sc = (X.p.fast ? 600 : 120) / (H.f >= 1 ? 30 : 1), dts = dt * sc, n = Math.max(1, Math.ceil(dts / 10)), h = dts / n;
        for (let j = 0; j < n; j++) {
          if (pr.ph === "purge") { pr.t += h; if (pr.t > 300) { pr.ph = "ramp"; pr.t = 0; } continue; }
          if (pr.ph === "ramp") { pr.T = Math.min(pr.Tf, pr.T + H.b * h); if (pr.T >= pr.Tf) { pr.ph = "hold"; pr.th = 0; } } else pr.th += h;
          pr.X = 1 - (1 - pr.X) * Math.exp(-kArr(P, pr.T) * h);
          if (pr.ph === "hold" && pr.th >= H.hold) { pr.ph = "cool"; pr.th = 0; break; }
        }
        const y = yields(pr.T, pr.X, pr.k), vy = yields(pr.Tf, pr.X, pr.k); // одоогийн масс, эцсийн хуваарилалт (дэлгэцэнд)
        if (g4(dt) && pr.ph !== "purge") { tg.push([+pr.T.toFixed(1), +(y.char * 100).toFixed(2)]); if (tg.length > 400) tg.shift(); drawBoard(); }
        sample.scale.y = 0.08 * clamp(y.char, 0.05, 1); setC(X, sampM, mix(P.c, "#1c1917", clamp(pr.X * 1.2, 0, 1) * (pr.k === "pe" ? 0.3 : 1)));
        fl[0].setLevel(clamp(vy.oil * 0.9, 0, 0.6)); fl[1].setLevel(clamp(vy.oil * 0.25, 0, 0.3)); const gv = clamp(vy.gas * 2.2, 0, 1); gbag.scale.set(0.3 + gv * 0.5, 0.12 + gv * 0.38, 0.25 + gv * 0.4);
        hotM.emissiveIntensity = clamp((pr.T - 250) / 500, 0, 1) * 1.8;
        if (pr.ph === "cool") finishPyr();
      } else hotM.emissiveIntensity = 0;
      if (g10(dt)) {
        setL(lblI, `Сараалжтай зуух · ${R.W.sh} · LHV ${nf(R.LHV, 1)} МДж/кг`); setL(lblP, on ? `Дожиг бүс: ${nf(R.T0, 0)} °C, τ850 = ${nf(R.t850, 1)} с` : "Дожиг бүс (850 °C / 2 с)");
        setL(lblF, pr ? `${pr.ph === "purge" ? "N₂ үлээлт" : pr.ph === "ramp" ? "Халааж байна" : "Барьж байна"} · ${nf(pr.T, 0)} °C · задрал ${nf(pr.X * 100, 0)} %` : "Хоолой зуух (пиролиз)");
        setL(lblB, "Хийн уут");
        setS(ctrl.scr, pr ? [`PV ${nf(pr.T, 0)} °C`, `SP ${pr.Tf} °C`] : ["PV 25 °C", `SP ${X.p.tfin} °C`]);
        const last = runs[runs.length - 1]; setS(bal.scr, [pr ? "— г" : last ? `${nf(last.char * 0.1, 3)} г` : "0.000 г"]);
      }
    },
    read() {
      const R = IR;
      if (isInc()) return [["LHV", nf(R.LHV, 2), "МДж/кг"], ["Түлшний чадал", nf(R.fuel, 1), "МВт"], ["O₂ (хуурай)", nf(R.O2, 1), "%"], ["T дожиг", nf(R.T0, 0), "°C"], ["τ ≥ 850 °C", nf(R.t850, 2), "с"], ["Уур", nf(R.steam * 3.6, 1), "т/ц"], ["Цахилгаан", nf(R.Pn, 2), "МВт"], ["CO", nf(R.CO, 0), "мг/Нм³"]];
      const y = pr ? yields(pr.T, pr.X, pr.k) : null, last = runs[runs.length - 1];
      return [["Температур", pr ? nf(pr.T, 0) : "25", "°C"], ["Задралын зэрэг", pr ? nf(pr.X * 100, 1) : "—", "%"], ["Үлдсэн масс", y ? nf(y.char * 100, 1) : last ? nf(last.char, 1) : "—", "%"], ["Сүүлийн: тос / хий", last ? `${nf(last.oil, 1)} / ${nf(last.gas, 1)}` : "—", "%"]];
    },
    busy: () => !!pr, // шатаах зуухны горим тогтмол (параметрээс шууд тооцно) — зөвхөн пиролиз явагдах үед өөрчлөгдөнө
    snap: () => ({ on, runs, incRecs: incRecs.slice(-3) }),
    load(s) {
      if (!s) return; on = !!s.on; pr = null;
      runs = Array.isArray(s.runs) ? s.runs.filter((r) => r && PF[r.k] && HR[r.rate] && [r.T, r.char, r.oil, r.gas].every((v) => Number.isFinite(+v))).map((r) => ({ k: r.k, rate: r.rate, T: +r.T, char: +r.char, oil: +r.oil, gas: +r.gas, X: fin(+r.X, 1) })) : [];
      incRecs = Array.isArray(s.incRecs) ? s.incRecs.filter((r) => r && Array.isArray(r.prof)) : [];
      incCalc(); setProc();
    },
  };
  return I;
};

/* ======================= mfa — хотын хаягдлын урсгал, маршрут, хогийн цэг ======================= */
WP.mfa = (X) => {
  // жилийн дундаж найрлага (жишээ, УБ, %), DOC — IPCC 2006 (5-р боть, 2-р бүлэг) нойтон жингийн утга, LHV МДж/кг, rc — дахин боловсруулалтын ХХИ-ийн хэмнэлт т CO₂e/т
  const COMP = [
    { k: "food", n: "Хүнс/органик", f: 28, doc: 0.15, lhv: 4.2, c: "#65a30d" },
    { k: "paper", n: "Цаас, картон", f: 12, doc: 0.40, lhv: 14, rec: 1, rc: -0.9, c: "#2563eb" },
    { k: "plast", n: "Хуванцар", f: 16, doc: 0, lhv: 32, rec: 1, rc: -1.0, fos: 2.75, c: "#eab308" },
    { k: "glass", n: "Шил", f: 6, doc: 0, lhv: 0, rec: 1, rc: -0.3, c: "#0891b2" },
    { k: "metal", n: "Металл", f: 3, doc: 0, lhv: 0, rec: 1, rc: -2.0, c: "#64748b" },
    { k: "text", n: "Нэхмэл", f: 4, doc: 0.24, lhv: 16, fos: 0.9, c: "#db2777" },
    { k: "ash", n: "Үнс, шороо (гэр хороолол)", f: 22, doc: 0, lhv: 0, c: "#a8a29e" },
    { k: "other", n: "Бусад", f: 9, doc: 0.20, lhv: 10, c: "#7c3aed" },
  ];
  const SCEN = {
    base: { n: "Одоогийн байдал (≈ 2024)", p: { coll: 85, recy: 8, org: 2, wte: 0, lfg: 0, dens: 0.6 } },
    rec: { n: "Дахин боловсруулалт 30 %", p: { coll: 95, recy: 30, org: 5, wte: 0, lfg: 0, dens: 0.8 } },
    org: { n: "Органик ялгалт, компост 40 %", p: { coll: 95, recy: 10, org: 40, wte: 0, lfg: 0, dens: 0.8 } },
    wte: { n: "Хог шатааж эрчим хүч (WtE 50 %)", p: { coll: 95, recy: 10, org: 5, wte: 50, lfg: 30, dens: 0.8 } },
    int: { n: "Нэгдсэн: 40 % дахин бол., 40 % компост, WtE 50 %, LFG 50 %", p: { coll: 98, recy: 40, org: 40, wte: 50, lfg: 50, dens: 0.9 } },
    cus: { n: "Гараар тохируулах", p: null },
  };
  const Y0 = 2025, NY = 51, GWP = 28, GRID = 1.1; // CH₄ GWP₁₀₀ (IPCC AR5), сүлжээний ялгарлын коэффициент т CO₂/МВт·ц (нүүрсний эх үүсвэр давамгай)
  let M = null;
  function calc() {
    const P = clamp(X.p.pop, 0.5, 3), g = clamp(X.p.gpc, 0.3, 2), c = clamp(X.p.coll, 0, 100) / 100, r = clamp(X.p.recy, 0, 100) / 100, o = clamp(X.p.org, 0, 100) / 100, e = clamp(X.p.wte, 0, 100) / 100, rho = clamp(X.p.dens, 0.3, 1.3), gc = clamp(X.p.lfg, 0, 90) / 100;
    const G = P * g * 365, Gc = G * c, U = G - Gc; // мян.т/жил
    let Rin = 0, Cin = 0, rec = 0, lfm = {}, res = {}, credit = 0;
    for (const m of COMP) { const x = Gc * m.f / 100; let left = x;
      if (m.rec) { const a = x * r; Rin += a; rec += a * 0.85; credit += a * 0.85 * m.rc; left -= a; }
      if (m.k === "food") { const a = x * o; Cin += a; left -= a; }
      res[m.k] = left; }
    const rejR = Rin * 0.15, cp = Cin * 0.45, rejC = Cin * 0.10, lossC = Cin - cp - rejC;
    let Res = 0, inc = 0, lhvR = 0, fosCO2 = 0; for (const m of COMP) { Res += res[m.k]; }
    for (const m of COMP) { const a = res[m.k] * e; inc += a; lhvR += a * m.lhv; fosCO2 += a * (m.fos || 0); lfm[m.k] = res[m.k] - a; }
    const ash = inc * 0.22, lhv = inc > 0 ? lhvR / inc : 0, MWh = inc * 1000 * lhv * 0.20 / 3.6; // МВт·ц/жил
    const LF = Res - inc + rejR + rejC + ash;
    let docLF = 0; for (const m of COMP) docLF += lfm[m.k] * m.doc; docLF += rejC * 0.15;
    const L0 = 0.5 * 1.0 * 0.5 * 16 / 12; // DOCf·MCF·F·16/12
    const ch4LF = docLF * L0 * (1 - gc) * (1 - 0.1), ch4U = U * (0.28 * 0.15 + 0.12 * 0.4 + 0.09 * 0.2) * 0.5 * 0.4 * 0.5 * 16 / 12;
    const ghg = { lf: ch4LF * GWP, dump: ch4U * GWP, comp: Cin * 0.1756, inc: fosCO2 - MWh * GRID / 1000, rec: credit, coll: Gc * 0.015 };
    const net = Object.values(ghg).reduce((a, b) => a + b, 0);
    // хогийн цэгийн эзэлхүүн (15 % өдөр тутмын хучилт), хүн ам 1.8 %/жил, нэг хүнд ногдох 1 %/жил өснө
    const cap = clamp(X.p.cap, 1, 100), cum = []; let V = 0, life = null;
    for (let i = 0; i < NY; i++) { const f = 1.018 ** i * Math.min(1.01 ** i, Math.max(g, 1.4) / g), v = LF * f / rho * 1.15 / 1000; V += v; cum.push([Y0 + i, +V.toFixed(3)]); if (life == null && V >= cap) life = i + (cap - (V - v)) / v; }
    M = { P, g, G, Gc, U, Rin, Cin, rec, cp, rejR, rejC, lossC, Res, inc, ash, LF, MWh, ghg, net, cum, cap, life, rho, gc, Vy: LF / rho * 1.15, recRate: (rec + cp) / G * 100, lhv };
    return M;
  }

  /* ---- 3D: хотын загвар (1 дм ≈ 1 км) ---- */
  const MX0 = -7.6, MZ0 = -3.0, MW = 8.2, MD = 5.6, CW = 1024, CH = Math.round(1024 * MD / MW);
  const [mcv, mc] = canvas(CW, CH), mtex = ctex(mcv), mapM = new T.MeshStandardMaterial({ map: mtex, roughness: 0.9 });
  const mapG = new T.PlaneGeometry(MW, MD), map = new T.Mesh(mapG, mapM); map.rotation.x = -Math.PI / 2; X.add(map, MX0 + MW / 2, 0.05, MZ0 + MD / 2); map.rotation.x = -Math.PI / 2;
  X.add(X.box(MW + 0.1, 0.04, MD + 0.1, "#475569"), MX0 + MW / 2, 0, MZ0 + MD / 2);
  X.tag(map, "Хотын схем зураг (1 дм ≈ 1 км): гудамжны тор, гэр хороолол (хойд), орон сууцны хороолол, Туул гол");
  const px = (x) => (x - MX0) / MW * CW, py = (z) => (z - MZ0) / MD * CH;
  const SP = 0.82, NXs = 10, NZs = 7, sx0 = MX0 + 0.28, sz0 = MZ0 + 0.35; // гудамжны тор
  // орон сууцны байр (өмнөд хэсэг) ба гэр (хойд хэсэг) — InstancedMesh
  const blk = [], gers = [], cr = rng(77);
  for (let i = 0; i < NXs - 1; i++) for (let j = 0; j < NZs - 1; j++) { const cx = sx0 + (i + 0.5) * SP, cz = sz0 + (j + 0.5) * SP; if (j >= 3) { if (cr() < 0.75) blk.push([cx + (cr() - 0.5) * 0.15, cz + (cr() - 0.5) * 0.15, 0.25 + cr() * 0.55, cr() < 0.5]); } else if (j <= 1) for (let k = 0; k < 3; k++) gers.push([cx + (cr() - 0.5) * 0.5, cz + (cr() - 0.5) * 0.5]); }
  const blkIM = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), X.mat("#e2e8f0", { r: 0.7 }), blk.length), m4 = new T.Matrix4(), q4 = new T.Quaternion(), e4 = new T.Euler(), v4 = new T.Vector3(), s4 = new T.Vector3();
  blk.forEach(([x, z, h, rot], i) => { m4.makeScale(rot ? 0.22 : 0.5, h, rot ? 0.5 : 0.22); m4.setPosition(x, 0.05, z); blkIM.setMatrixAt(i, m4); }); X.add(blkIM, 0, 0, 0); X.tag(blkIM, "Орон сууцны хороолол");
  const gerIM = new T.InstancedMesh(new T.CylinderGeometry(0.07, 0.07, 0.06, 10).translate(0, 0.03, 0), X.mat("#f8fafc", { r: 0.8 }), gers.length);
  const gerR = new T.InstancedMesh(new T.ConeGeometry(0.075, 0.05, 10).translate(0, 0.085, 0), X.mat("#cbd5e1", { r: 0.8 }), gers.length);
  gers.forEach(([x, z], i) => { m4.makeTranslation(x, 0.05, z); gerIM.setMatrixAt(i, m4); gerR.setMatrixAt(i, m4); }); X.add(gerIM, 0, 0, 0); X.add(gerR, 0, 0, 0); X.tag(gerIM, "Гэр хороолол — өвөл түлшний үнс хогийн масс ихэсгэнэ");
  // хогийн сав (InstancedMesh) ба депо
  const NBMAX = 40, binIM = new T.InstancedMesh(new T.CylinderGeometry(0.06, 0.055, 0.14, 10).translate(0, 0.07, 0), X.mat("#16a34a", { r: 0.5 }), NBMAX); X.add(binIM, 0, 0, 0); X.tag(binIM, "Хогийн цэгцлэх сав 1.1 м³");
  const DEP = [MX0 + 0.28, MZ0 + MD - 0.35];
  const depot = X.add(X.box(0.5, 0.25, 0.35, "#1e3a5f", { m: 0.3 }), DEP[0] + 0.05, 0.05, DEP[1] + 0.25); X.tag(depot, "Депо / шилжүүлэн ачих станц — маршрутын эхлэл, төгсгөл");
  // хог тээврийн машин (шахагчтай)
  const truck = new T.Group(); X.add(truck, DEP[0], 0.05, DEP[1]);
  const tb = X.box(0.34, 0.16, 0.16, "#f97316", { r: 0.5 }); tb.position.set(-0.05, 0.05, 0); truck.add(tb);
  const tc = X.box(0.12, 0.14, 0.15, "#f1f5f9", { r: 0.4 }); tc.position.set(0.18, 0.05, 0); truck.add(tc);
  [[-0.14, 0.08], [-0.14, -0.08], [0.16, 0.08], [0.16, -0.08]].forEach(([x, z]) => { const w = X.cyl(0.04, 0.04, 0.03, "#111827", { seg: 10 }); w.rotation.x = Math.PI / 2; w.position.set(x, 0.04, z - 0.015 * Math.sign(z)); truck.add(w); });
  X.tag(tb, "Шахагчтай хог тээврийн машин 16 м³");
  // байгууламжууд (баруун тал)
  const mrf = X.add(X.rbox(1.5, 0.7, 1.0, 0.04, "#0ea5e9", { m: 0.2, r: 0.5 }), 2.1, 0, 1.6); X.tag(mrf, "Ангилах үйлдвэр (MRF) — 15 % хольц хогийн цэг рүү");
  const conv = seg(X.box(0.3, 1, 0.05, "#374151"), 2.1, 0.03, 2.95, 2.1, 0.55, 2.12); X.g.add(conv); X.tag(conv, "Тэжээлийн тууз дамжуулагч → ангилах кабин");
  const wr = []; for (let i = 0; i < 3; i++) { const w = X.add(X.cyl(0.2, 0.2, 1.3, X.mat("#6b4f2a", { r: 1 }), { seg: 12 }), 3.7 + 0.65, 0.0, 1.25 + i * 0.42); w.rotation.z = Math.PI / 2; w.scale.set(0.7, 1, 1); wr.push(w); }
  X.tag(wr[1], "Компостын эгнээ (windrow) — 8–12 долоо хоног, 55–65 °C");
  const wte = X.add(X.rbox(1.1, 0.9, 0.9, 0.04, "#94a3b8", { m: 0.3 }), 2.1, 0, -0.3); X.tag(wte, "Хог шатааж эрчим хүч гаргах үйлдвэр (WtE)");
  X.add(X.cyl(0.07, 0.09, 1.3, "#cbd5e1", { seg: 12 }), 2.45, 0.9, -0.55);
  const wteGlow = X.add(X.box(0.5, 0.25, 0.02, own(X, "#3f1d1d", { e: "#ff6a1f", ei: 0 })), 2.1, 0.25, 0.16);
  // хогийн цэг: суурь (тусгаарлагч), давхаргат овоо
  const LX = 6.0, LZ = 0.3;
  X.add(X.box(3.2, 0.06, 2.6, "#1f2937", { r: 0.7 }), LX, 0, LZ);
  const lfM = own(X, "#7c6a55", { r: 1, flat: true }), mound = new T.Group(); X.add(mound, LX, 0.06, LZ);
  [[2.9, 2.3], [2.3, 1.75], [1.65, 1.15], [1.0, 0.6]].forEach(([w, d], i) => { const b = new T.Mesh(new T.BoxGeometry(w, 0.25, d).translate(0, 0.125 + i * 0.25, 0), lfM); mound.add(b); });
  X.tag(mound.children[0], "Ариун цэврийн хогийн цэг: нягтруулж, өдөр бүр хучина; LFG цуглуулах худаг");
  const wells = []; for (let i = 0; i < 4; i++) { const w = X.add(X.cyl(0.03, 0.03, 1.3, "#e2e8f0", { seg: 6 }), LX - 0.9 + i * 0.6, 0.06, LZ - 0.6 + (i % 2) * 0.9); wells.push(w); }
  const comp = X.add(X.box(0.4, 0.3, 0.3, "#16a34a"), LX + 1.2, 0.06, LZ + 1.05); X.tag(comp, "Хогийн цэгийн хийн (LFG) соруулах станц / бамбар");
  // самбар (Санкей)
  const bd = board(X, 5.8, 3.0, { px: 1400, y: 1.05 }); X.add(bd.g, 4.75, 0, -2.85); X.tag(bd.g, "Материалын урсгалын шинжилгээ (Санкей), ХХИ");
  const lblM = X.label("", [MX0 + MW / 2, 1.2, MZ0 + 0.2]), lblT = X.label("", [DEP[0], 0.6, DEP[1]]), lblL = X.label("", [LX, 1.6, LZ]);
  X.label("MRF", [2.1, 0.95, 1.6]); X.label("Компост", [3.7, 0.55, 2.2]); X.label("WtE", [1.75, 1.15, 0.0]);

  /* ---- маршрут ---- */
  const gm = gate(8);
  let seed = 11, bins = [], tour = [], nnLen = 0, optLen = 0, opt = null, drive = null, routePl = null, nimp = 0;
  const dist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); // Манхэттэн (гудамжны тор)
  const tourLen = (t) => { let L = 0; for (let i = 0; i < t.length; i++) L += dist(bins[t[i]], bins[t[(i + 1) % t.length]]); return L; };
  function placeBins() {
    const r = rng(seed * 9973 + 1), n = clamp(Math.round(X.p.nbins), 4, NBMAX), used = new Set(); bins = [DEP.slice()];
    while (bins.length < n + 1) { const i = (r() * NXs) | 0, j = (r() * NZs) | 0, k = i + "," + j; if (used.has(k) || (i === 0 && j === NZs - 1)) continue; used.add(k); bins.push([sx0 + i * SP, sz0 + j * SP]); } // уулзвар дээр — маршрут гудамжаар явна (Манхэттэн зай = бодит зай)
    for (let i = 0; i < NBMAX; i++) { if (i < n) { m4.makeTranslation(bins[i + 1][0], 0.05, bins[i + 1][1] + 0.08); } else m4.makeScale(0, 0, 0); binIM.setMatrixAt(i, m4); }
    binIM.instanceMatrix.needsUpdate = true; tour = []; nnLen = optLen = 0; opt = null; drive = null; routePl = null; truck.position.set(DEP[0], 0.05, DEP[1]); truck.rotation.y = 0; drawMap();
  }
  function nearest() { const n = bins.length, vis = new Uint8Array(n), t = [0]; vis[0] = 1; for (let k = 1; k < n; k++) { const a = bins[t[t.length - 1]]; let b = -1, bd2 = Infinity; for (let j = 1; j < n; j++) if (!vis[j]) { const d = dist(a, bins[j]); if (d < bd2) { bd2 = d; b = j; } } vis[b] = 1; t.push(b); } return t; }
  function startOpt() { tour = nearest(); nnLen = tourLen(tour); optLen = nnLen; nimp = 0; opt = { i: 1, j: 2, imp: false }; drawMap(); X.step(1); }
  // 2-opt: кадр бүрд хязгаартай тооны шалгалт (UI түгжигдэхгүй, сайжрал харагдана)
  function optStep(budget) {
    const n = tour.length, t = tour;
    while (budget-- > 0 && opt) {
      const { i, j } = opt, a = bins[t[i - 1]], b = bins[t[i]], c = bins[t[j]], d = bins[t[(j + 1) % n]];
      if (dist(a, c) + dist(b, d) < dist(a, b) + dist(c, d) - 1e-9) { for (let p = i, q = j; p < q; p++, q--) { const s = t[p]; t[p] = t[q]; t[q] = s; } opt.imp = true; nimp++; }
      opt.j++; if (opt.j >= n) { opt.i++; opt.j = opt.i + 1; if (opt.i >= n - 1) { if (opt.imp) { opt.i = 1; opt.j = 2; opt.imp = false; } else { opt = null; optLen = tourLen(t); routePl = buildPath(); X.step(2); X.row(rowScen("маршрут")); X.note(`2-opt дууслаа: ${nf(nnLen, 1)} → ${nf(optLen, 1)} км (−${nf((1 - optLen / nnLen) * 100, 1)} %), ${nimp} солилт`); if (drive === "queued") startDrive(); conclude(); X.sync(); } } }
    }
    if (opt) optLen = tourLen(t);
  }
  function buildPath() { const P = []; for (let k = 0; k <= tour.length; k++) { const p = bins[tour[k % tour.length]]; if (k) { const q = P[P.length - 1]; P.push([p[0], 0.05, q[2]]); } P.push([p[0], 0.05, p[1]]); } return poly(P); }
  function startDrive() {
    if (opt) { drive = "queued"; X.note("Маршрутыг оновчилж дуусмагц машин хөдөлнө"); return; }
    if (!routePl) { drive = "queued"; startOpt(); X.note("Эхлээд маршрутыг оновчилно (NN + 2-opt), дараа нь машин хөдөлнө"); return; }
    drive = { s: 0, q: { i: 0, x: 0, y: 0, z: 0 }, stop: 0 }; X.step(3);
  }
  function drawMap() {
    const c = mc; c.fillStyle = "#9f9579"; c.fillRect(0, 0, CW, CH);
    c.fillStyle = "#86a35f"; c.fillRect(0, 0, CW, py(sz0 + 1.9 * SP)); // гэр хороолол
    c.strokeStyle = "#7dd3fc"; c.lineWidth = 16; c.beginPath(); c.moveTo(0, CH - 18); c.bezierCurveTo(CW * 0.3, CH - 40, CW * 0.6, CH + 4, CW, CH - 30); c.stroke(); // Туул
    c.strokeStyle = "#5b6473"; c.lineWidth = 9; for (let i = 0; i < NXs; i++) { c.beginPath(); c.moveTo(px(sx0 + i * SP), py(sz0)); c.lineTo(px(sx0 + i * SP), py(sz0 + (NZs - 1) * SP)); c.stroke(); }
    for (let j = 0; j < NZs; j++) { c.beginPath(); c.moveTo(px(sx0), py(sz0 + j * SP)); c.lineTo(px(sx0 + (NXs - 1) * SP), py(sz0 + j * SP)); c.stroke(); }
    if (tour.length > 1) { c.strokeStyle = opt ? "#fbbf24" : "#f97316"; c.lineWidth = 8; c.lineJoin = "round"; c.beginPath(); for (let k = 0; k <= tour.length; k++) { const p = bins[tour[k % tour.length]]; if (!k) c.moveTo(px(p[0]), py(p[1])); else { const q = bins[tour[k - 1]]; c.lineTo(px(p[0]), py(q[1])); c.lineTo(px(p[0]), py(p[1])); } } c.stroke(); }
    bins.forEach((b, i) => { c.fillStyle = i ? "#15803d" : "#1e3a5f"; c.beginPath(); c.arc(px(b[0]), py(b[1]), i ? 9 : 14, 0, TAU); c.fill(); });
    txt(c, "Гэр хороолол", 16, 24, { f: F(24, 800), c: "#1a2e05", halo: "#c5d6a8" }); txt(c, "Орон сууцны хороолол", 16, py(sz0 + 3 * SP) + 4, { f: F(24, 800), c: "#1e293b", halo: "#cfc7ad" }); txt(c, "Туул гол", CW - 130, CH - 46, { f: F(22, 700), c: "#0369a1" });
    if (tour.length > 1) { rr(c, CW - 330, 8, 320, 70, 10); c.fillStyle = "rgba(255,255,255,.9)"; c.fill(); txt(c, `NN: ${nf(nnLen, 1)} км`, CW - 316, 30, { f: F(22, 800) }); txt(c, `2-opt: ${nf(optLen, 1)} км${opt ? " …" : ""}`, CW - 316, 60, { f: F(22, 800), c: "#c2410c" }); }
    mtex.needsUpdate = true;
  }

  /* ---- самбар ---- */
  function drawBoard() {
    const m = M;
    bd.scr.set((c, W, H) => {
      txt(c, `Улаанбаатар: ${nf(m.P, 2)} сая хүн × ${nf(m.g, 2)} кг/хүн/хон = ${nf(m.G, 0)} мян.т/жил (${nf(m.G / 365 * 1000, 0)} т/хон)`, 20, 30, { f: F(34, 800) });
      // Санкей: 4 багана
      const top = 70, hA = H * 0.55, k = (hA - 5 * 14) / Math.max(1, m.G), cx = [40, 330, 640, 960], nw = 26, gap = 14;
      const N = {}, node = (id, col, v, y, name, color) => { N[id] = { x: cx[col], y, h: Math.max(2, v * k), v, name, color, oi: 0, ii: 0 }; return y + Math.max(2, v * k) + gap; };
      node("G", 0, m.G, top, "Үүсгэсэн", "#475569");
      let y = node("Gc", 1, m.Gc, top, "Цуглуулсан", "#334155"); node("U", 1, m.U, y, "Цуглуулаагүй", "#b91c1c");
      y = node("Rin", 2, m.Rin, top, "Ангилах (MRF)", "#2563eb"); y = node("Cin", 2, m.Cin, y, "Органик → компост", "#65a30d"); node("Res", 2, m.Res, y, "Холимог үлдэгдэл", "#78716c");
      y = node("Rec", 3, m.rec, top, "Дахин боловсруулсан", "#2563eb"); y = node("Cp", 3, m.cp, y, "Компост", "#65a30d"); y = node("Loss", 3, m.lossC, y, "Ус, CO₂ (задрал)", "#94a3b8"); y = node("Inc", 3, m.inc, y, "Шатаасан (WtE)", "#ea580c"); y = node("LF", 3, m.LF - m.ash, y, "Хогийн цэг", "#7c6a55"); node("Dump", 3, m.U, y, "Хууль бус овоолго", "#b91c1c");
      const flow = (a, b, v, col) => { if (v <= 0) return; const A = N[a], B = N[b], w = v * k, y1 = A.y + A.oi, y2 = B.y + B.ii; A.oi += w; B.ii += w; const x1 = A.x + nw, x2 = B.x, xm = (x1 + x2) / 2;
        c.beginPath(); c.moveTo(x1, y1); c.bezierCurveTo(xm, y1, xm, y2, x2, y2); c.lineTo(x2, y2 + w); c.bezierCurveTo(xm, y2 + w, xm, y1 + w, x1, y1 + w); c.closePath(); c.fillStyle = col; c.globalAlpha = 0.35; c.fill(); c.globalAlpha = 1; };
      flow("G", "Gc", m.Gc, "#64748b"); flow("G", "U", m.U, "#ef4444");
      flow("Gc", "Rin", m.Rin, "#3b82f6"); flow("Gc", "Cin", m.Cin, "#84cc16"); flow("Gc", "Res", m.Res, "#a8a29e");
      flow("Rin", "Rec", m.rec, "#3b82f6"); flow("Cin", "Cp", m.cp, "#84cc16"); flow("Cin", "Loss", m.lossC, "#cbd5e1"); flow("Res", "Inc", m.inc, "#f97316");
      flow("Rin", "LF", m.rejR, "#a8a29e"); flow("Cin", "LF", m.rejC, "#a8a29e"); flow("Res", "LF", m.Res - m.inc, "#a8a29e"); flow("U", "Dump", m.U, "#ef4444");
      const lastY = {}; // багана бүрт шошго давхцахгүй (≥ 27 px зай)
      for (const id in N) { const n = N[id]; c.fillStyle = n.color; c.fillRect(n.x, n.y, nw, n.h); const lx = n.x + nw + 8;
        if (!(n.v > 0.5 || id === "G")) continue;
        const ly = Math.max(n.y + Math.min(n.h / 2, 22) + (n.h < 22 ? 2 : 0), (lastY[n.x] ?? -99) + 27); lastY[n.x] = ly;
        txt(c, id === "LF" && m.ash > 0 ? `${n.name} ${nf(n.v, 0)} + WtE үнс ${nf(m.ash, 0)}` : `${n.name} ${nf(n.v, 0)}`, lx, ly, { f: F(25, 800), c: "#0f172a", halo: "#ffffff", hw: 6 }); }
      txt(c, "мян.т/жил", 40, top + hA + 22, { f: F(22, 700), c: "#64748b" });
      // доод хэсэг: үзүүлэлт ба ХХИ
      const y0 = H * 0.66 + 26, G = m.ghg;
      c.fillStyle = "#f1f5f9"; c.fillRect(10, y0 - 22, W - 20, H - y0 + 12);
      const K = [["Хогийн цэгт", `${nf(m.LF, 0)} мян.т/жил`], ["Эзэлхүүн", `${nf(m.Vy, 0)} мян.м³/жил`], ["Насжилт", m.life == null ? `> ${NY} жил` : `${nf(m.life, 1)} жил`], ["Дахин ашиглалт", `${nf(m.recRate, 1)} %`]];
      K.forEach(([a, b], i) => { txt(c, a, 24, y0 + 4 + i * 46, { f: F(27, 700), c: "#334155" }); txt(c, b, 400, y0 + 4 + i * 46, { f: F(29, 800), a: "right", c: i === 2 && m.life != null && m.life < 15 ? "#b91c1c" : "#0f172a" }); });
      const items = [["Хогийн цэг CH₄", G.lf, "#7c6a55"], ["Овоолго CH₄", G.dump, "#b91c1c"], ["Компост", G.comp, "#65a30d"], ["Шатаах (цэвэр)", G.inc, "#ea580c"], ["Дахин бол. хэмнэлт", G.rec, "#2563eb"], ["Тээвэр", G.coll, "#475569"]];
      const bx = 440, bw = W - bx - 30, zx = bx + 250 + (bw - 310) * 0.4, mp = Math.max(20, ...items.map((q) => q[1])), mn = Math.max(20, ...items.map((q) => -q[1])), sc = Math.min((zx - bx - 255) / mn, (bx + bw - zx - 80) / mp);
      txt(c, `ХХИ, мян.т CO₂e/жил (цэвэр ${nf(m.net, 0)}; ${nf(m.net / m.P, 0)} кг/хүн)`, bx, y0 - 2, { f: F(26, 800) });
      items.forEach(([n, v, col], i) => { const yy = y0 + 30 + i * 31; txt(c, n, bx, yy, { f: F(23, 700), c: "#334155" }); c.fillStyle = col; c.fillRect(v >= 0 ? zx : zx + v * sc, yy - 11, Math.abs(v) * sc, 22); txt(c, nf(v, 0), v >= 0 ? zx + v * sc + 6 : zx + v * sc - 6, yy, { f: F(22, 800), a: v >= 0 ? "left" : "right" }); });
      c.strokeStyle = "#0f172a"; c.beginPath(); c.moveTo(zx, y0 + 14); c.lineTo(zx, y0 + 30 + 6 * 31 - 14); c.stroke();
    });
  }
  let recs = [], recN = 0;
  const scenName = () => X.p.scen && X.p.scen !== "cus" ? SCEN[X.p.scen].n.split(" (")[0].split(":")[0] : "Гараар";
  function rowScen(tag) { return [tag === "маршрут" ? `Маршрут: ${bins.length - 1} сав` : (tag ? tag + " · " : "") + scenName(), nf(M.LF, 0), nf(M.Vy, 0), M.life == null ? `> ${NY}` : nf(M.life, 1), nf(M.recRate, 1), nf(M.net, 0), tour.length > 1 && !opt ? `${nf(nnLen, 1)} → ${nf(optLen, 1)}` : "—"]; }
  const RC = ["#2563eb", "#16a34a", "#7c3aed", "#64748b"];
  function plotChart() {
    const R4 = recs.slice(-4);
    X.chartCfg({ lines: [{ y: M.cap, n: `багтаамж ${nf(M.cap, 0)} сая м³`, c: "#e11d48" }], series: [{ n: "Одоогийн", c: "#ea580c" }].concat(R4.map((r, i) => ({ n: r.name, c: RC[i] }))) });
    X.plotSet(0, M.cum); R4.forEach((r, i) => X.plotSet(i + 1, r.cum));
  }
  function updLandfill() {
    const i10 = M.cum[10][1], f = clamp(i10 / M.cap, 0.02, 1); mound.scale.set(1, f, 1); mound.children.forEach((b, i) => (b.visible = f > i * 0.22 || i === 0));
    wteGlow.material.emissiveIntensity = M.inc > 0 ? 1.4 : 0; wells.forEach((w) => (w.visible = M.gc > 0)); wr.forEach((w, i) => (w.visible = M.Cin > i * 30 + 1));
    setL(lblL, `Хогийн цэг: 2035 онд ${nf(f * 100, 0)} % · насжилт ${M.life == null ? `> ${NY}` : nf(M.life, 0)} жил`);
  }
  function conclude() {
    const m = M;
    X.result(`${scenName()}: ${nf(m.G, 0)} мян.т/жил үүсч, ${nf(m.Gc / m.G * 100, 0)} % цуглуулагдана; дахин ашиглалт (дахин бол. + компост) <b>${nf(m.recRate, 1)} %</b>, шатаалт ${nf(m.inc, 0)} мян.т (${nf(m.MWh / 1000, 0)} ГВт·ц цахилгаан). ` +
      `Хогийн цэгт <b>${nf(m.LF, 0)} мян.т/жил</b> → ${nf(m.Vy, 0)} мян.м³/жил (нягт ${nf(m.rho, 2)} т/м³, 15 % хучилт) → ${nf(m.cap, 0)} сая м³ багтаамж <b>${m.life == null ? `${NY}+ жил` : nf(m.life, 1) + " жилд"}</b> дүүрнэ. ` +
      `ХХИ (IPCC, CH₄ GWP 28): цэвэр <b>${nf(m.net, 0)} мян.т CO₂e/жил</b>.` + (tour.length > 1 && !opt ? ` Маршрут: хамгийн ойрын хөрш ${nf(nnLen, 1)} км → 2-opt ${nf(optLen, 1)} км (−${nf((1 - optLen / Math.max(1e-6, nnLen)) * 100, 1)} %, ≈ ${nf((nnLen - optLen) * 0.45 * 2.68 * 300 / 1000, 1)} т CO₂/жил хэмнэлт нэг машинд).` : ""));
  }
  function refresh() { calc(); drawBoard(); plotChart(); updLandfill(); conclude(); setL(lblM, `Хотын схем: ${bins.length - 1} сав, 1 дм ≈ 1 км`); }

  const I = {
    title: "Хотын хаягдлын урсгал, маршрут, хогийн цэг",
    goal: "Улаанбаатар хотын хатуу хог хаягдлын <b>материалын урсгалыг</b> (үүсэл → цуглуулалт → ангилах/дахин боловсруулах → компост → шатаах → хогийн цэг) Санкей диаграммаар тэнцүүлж, <b>цуглуулалтын маршрутыг</b> хамгийн ойрын хөрш + 2-opt аргаар оновчилж, сценари бүрийн <b>хогийн цэгийн насжилт</b> ба хүлэмжийн хийн ялгарлыг харьцуулна.",
    kit: ["Хотын схем загвар (1 дм ≈ 1 км), хогийн сав, депо", "Шахагчтай хог тээврийн машин 16 м³", "Ангилах үйлдвэр (MRF), компостын талбай, WtE үйлдвэр", "Ариун цэврийн хогийн цэг, LFG соруулах худаг", "Материалын урсгалын самбар (Санкей), ХХИ-ийн тооцоо (IPCC 2006)"],
    theory: "<p><b>Масс тэнцэл:</b> G = P·g·365; G = цуглуулсан + цуглуулаагүй; цуглуулсан = дахин бол. + компост + шатаах + хогийн цэг (+ алдагдал). MRF-ийн хольц ≈ 15 %, компостын бүтээгдэхүүн ≈ 45 % (ус, CO₂ алдагдана), шатаалтын үнс ≈ 22 %.</p>" +
      "<p><b>Хогийн цэг:</b> эзэлхүүн V = m/ρ·(1 + хучилт), ρ = 0.5–1.1 т/м³ (нягтруулагч); насжилт — хуримтлагдсан эзэлхүүн багтаамжид хүрэх хугацаа (хүн ам 1.8 %/жил, нэг хүнд ногдох 1 %/жил өснө).</p>" +
      "<p><b>Метан (IPCC 2006):</b> L₀ = DOC·DOC<sub>f</sub>·MCF·F·16/12 (DOC<sub>f</sub> = 0.5, F = 0.5, MCF = 1.0 удирдлагатай, 0.4 гүехэн овоолго); ялгарал = L₀·m·(1 − R<sub>LFG</sub>)·(1 − OX), OX = 0.1. Энд тухайн жилд булсан хогийн нийт (committed) ялгарлаар тооцов (FOD-ийн нийлбэр). Компост: CH₄ 4 г/кг, N₂O 0.24 г/кг.</p>" +
      "<p><b>Маршрут (TSP):</b> хамгийн ойрын хөрш — шунахай эхний шийд; <b>2-opt</b>: хоёр ирмэг (a,b),(c,d)-ийг (a,c),(b,d)-ээр сольж, d(a,c) + d(b,d) &lt; d(a,b) + d(c,d) бол хэсгийг урвуулна; сайжрал алга болтол давтана. Гудамжны торонд Манхэттэн зай |Δx| + |Δz|.</p>",
    safety: "Хогийн цэг дээр метан хуримтлагдаж гал гарах, нурах аюултай — тамхи татах, гал түлэхийг хориглоно. Хог ачигч ажилчид тусгай хувцас, бээлий, гэрэл ойлгогч хантааз өмсөнө; шахагчийн хөдөлгөөнт хэсэгт ойртохгүй.",
    steps: ["Хүн ам, нэг хүнд ногдох хаягдлыг оруулж урсгалын Санкейг уншина", "Сценари сонгож (эсвэл гараар) дахин боловсруулалт, компост, WtE-ийг өөрчилнө", "Хогийн цэгийн нягт, багтаамжаас насжилтыг тодорхойлно", "Савны байршлыг үүсгэж маршрутыг NN + 2-opt-оор оновчилно", "Машиныг маршрутаар явуулж урт, түлшийг тооцно", "Сценариудыг бүртгэж насжилт, ХХИ-ийг харьцуулна"],
    params: [
      { k: "scen", n: "Сценари", opts: Object.entries(SCEN).map(([k, v]) => [k, v.n]), v: "base" },
      { k: "pop", n: "Хүн ам", u: "сая", min: 1.0, max: 2.5, step: 0.05, v: 1.6 },
      { k: "gpc", n: "Нэг хүнд ногдох хаягдал", u: "кг/хүн/хон", min: 0.5, max: 1.4, step: 0.05, v: 0.9 },
      { k: "coll", n: "Цуглуулалтын хамрах хүрээ", u: "%", min: 50, max: 100, step: 1, v: 85 },
      { k: "recy", n: "Дахин боловсруулах материалын ялгалт", u: "%", min: 0, max: 80, step: 1, v: 8 },
      { k: "org", n: "Органикийг компостод", u: "%", min: 0, max: 80, step: 1, v: 2 },
      { k: "wte", n: "Үлдэгдлийг шатаах (WtE)", u: "%", min: 0, max: 80, step: 5, v: 0 },
      { k: "lfg", n: "Хогийн цэгийн хий барих", u: "%", min: 0, max: 75, step: 5, v: 0 },
      { k: "dens", n: "Нягтруулалтын нягт", u: "т/м³", min: 0.5, max: 1.1, step: 0.05, v: 0.6 },
      { k: "cap", n: "Хогийн цэгийн багтаамж", u: "сая м³", min: 5, max: 40, step: 1, v: 15 },
      { k: "nbins", n: "Маршрут: савны тоо", min: 8, max: 40, step: 1, v: 24 },
      { k: "fast", n: "Хурдан хөдөлгөөн", bool: true, v: true },
    ],
    actions: [{ k: "route", n: "Маршрут оновчлох (NN + 2-opt)", icon: "shuffle", pri: true }, { k: "drive", n: "Машин явуулах", icon: "play" }, { k: "newb", n: "Савны шинэ байршил", icon: "reset" }, { k: "rec", n: "Сценари бүртгэх", icon: "check" }],
    chart: { x: "Он", y: "Хуримтлагдсан эзэлхүүн, сая м³", type: "line", xr: [Y0, Y0 + NY - 1], legend: true, series: [{ n: "Одоогийн", c: "#ea580c" }] },
    cols: ["Сценари", "Хогийн цэг, мян.т/жил", "Эзэлхүүн, мян.м³/жил", "Насжилт, жил", "Дахин ашиглалт, %", "ХХИ, мян.т CO₂e", "Маршрут, км"],
    view: { pos: [0.1, 11.2, 14.9], target: [0.1, 1.2, -0.5] },
    reset() { seed = 11; recs = []; recN = 0; placeBins(); refresh(); },
    onParam(k, v) {
      if (k === "fast") return;
      if (k === "scen") { const s = SCEN[v]; if (s && s.p) for (const [pk, pv] of Object.entries(s.p)) X.setParam(pk, pv); X.step(1); }
      else if (["coll", "recy", "org", "wte", "lfg", "dens"].includes(k) && X.p.scen !== "cus") X.setParam("scen", "cus");
      if (k === "nbins") { placeBins(); }
      if (k === "pop" || k === "gpc") X.step(0); if (k === "dens" || k === "cap") X.step(2);
      refresh();
    },
    onAction(k) {
      if (k === "route") { if (opt) { X.note("Оновчилж байна…"); return; } startOpt(); }
      else if (k === "drive") { if (drive && drive !== "queued") { X.note("Машин маршрут дээр явж байна"); return; } startDrive(); }
      else if (k === "newb") { seed++; placeBins(); refresh(); X.note("Савны шинэ байршил — маршрутыг дахин оновчил"); }
      else if (k === "rec") { const nm = "Б" + (++recN); recs.push({ cum: M.cum.slice(), name: nm }); if (recs.length > 8) recs.shift(); X.row(rowScen(nm)); X.step(5); plotChart(); X.sync(); }
    },
    tick(dt) {
      if (opt) { optStep(X.p.fast ? 120 : 25); if (!opt || gm(dt)) drawMap(); }
      if (drive && drive !== "queued" && routePl) {
        const d = drive; if (d.stop > 0) d.stop -= dt; else { d.s += dt * (X.p.fast ? 3.0 : 1.2); }
        polyAt(routePl, Math.min(d.s, routePl.L), d.q); const ox = truck.position.x, oz = truck.position.z; truck.position.set(d.q.x, 0.05, d.q.z);
        const dx = d.q.x - ox, dz = d.q.z - oz; if (dx * dx + dz * dz > 1e-8) truck.rotation.y = Math.atan2(-dz, dx);
        if (d.s >= routePl.L) { drive = null; X.step(4); const fuel = optLen * 0.45; X.note(`Машин буцаж ирэв: ${nf(optLen, 1)} км, ${bins.length - 1} сав, түлш ≈ ${nf(fuel, 1)} л (0.45 л/км), CO₂ ≈ ${nf(fuel * 2.68, 0)} кг`); }
      }
      setL(lblT, drive && drive !== "queued" ? `Машин: ${nf(drive.s, 1)} / ${nf(routePl.L, 1)} км` : "Депо");
    },
    read() {
      const m = M;
      return [["Үүсэх хаягдал", nf(m.G / 365 * 1000, 0), "т/хон"], ["Цуглуулсан", nf(m.Gc, 0), "мян.т/жил"], ["Хогийн цэгт", nf(m.LF, 0), "мян.т/жил"], ["Насжилт", m.life == null ? `> ${NY}` : nf(m.life, 1), "жил"], ["ХХИ (цэвэр)", nf(m.net, 0), "мян.т CO₂e"],
        ["Маршрут NN", tour.length > 1 ? nf(nnLen, 1) : "—", "км"], ["Маршрут 2-opt", tour.length > 1 ? nf(optLen, 1) + (opt ? " …" : "") : "—", "км"]];
    },
    busy: () => !!opt || (!!drive && drive !== "queued"),
    snap: () => ({ seed, tour: opt ? [] : tour, nn: nnLen, opt: optLen, recs: recs.map((r) => ({ n: r.name, v: r.cum.map((p) => p[1]) })) }),
    load(s) {
      if (!s) return; seed = Math.max(1, Math.round(fin(+s.seed, 11))); placeBins();
      if (Array.isArray(s.tour) && s.tour.length === bins.length && s.tour.every((i) => Number.isInteger(i) && i >= 0 && i < bins.length)) { tour = s.tour.slice(); nnLen = fin(+s.nn, 0); optLen = tourLen(tour); routePl = buildPath(); drawMap(); }
      recs = Array.isArray(s.recs) ? s.recs.filter((r) => r && Array.isArray(r.v) && r.v.length === NY).map((r, i) => ({ name: String(r.n || "Б" + (i + 1)).slice(0, 6), cum: r.v.map((v, i) => [Y0 + i, fin(+v, 0)]) })) : []; recN = recs.length;
      refresh();
    },
    dispose() { mtex.dispose(); mapM.dispose(); },
  };
  return I;
};

/* ======================= бүртгэл ======================= */
const ORDER = ["biogas", "airctl", "thermal", "mfa"];
SG.sim("wproc", (X, mode) => (WP[mode] || WP[ORDER.find((k) => WP[k])])(X));
})();
