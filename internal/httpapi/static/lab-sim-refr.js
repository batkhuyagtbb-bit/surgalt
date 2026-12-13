/* surgalt.mn — лабораторийн хөдөлгүүр «refr»: хөргөлт, дулааны насос, барилгын эрчим хүч, AHU-ийн автомат удирдлага (их сургуулийн бакалаврын түвшин).
   cycle  — хуваагдмал кондиционерын сургалтын стенд: компрессор, сэнстэй конденсатор, ТРВ, ууршуулагч, манометрийн коллектор, харах шил;
            R32/R410A/R134a-ийн ханалтын муруй (Антуан), Ватсоны далд дулаан, энтропиор изэнтроп шахалт; тогтворжсон төлвийн тэнцвэр
            (компрессорын эзэлхүүний ашигт үйл × ε-NTU дулаан солилцуур); p–h диаграмм, COP, хэт халалт/хэт хөргөлт, цэнэг, бохир конденсатор;
   cold   — хөргүүртэй агуулахын ачааллын тооцоо (ASHRAE Refrigeration ch.24): хана/тааз/шалаар дамжих, бүтээгдэхүүн хөргөх/хөлдөөх,
            амьсгалын дулаан, хаалгаар нэвчих агаар (Госни–Олама), хүн, гэрэл, сэнс, гэсгээлт; агрегат сонголт, хөргөлтийн симуляц;
   hp     — агаар/газрын дулааны насос: Карно × η, Улаанбаатарын сарын температур, бин аргаар SCOP, бивалент цэг, гэсгээлтийн алдагдал,
            нүүрс/цахилгаан халаалттай өртөг, CO₂, газрын зондын талбай;
   energy — градус-хоног (суурь 18 °C), H = ΣUA + 0.34·n·V, Q = H·HDD·24, дулаалгын хувилбарууд, хэмнэлт, нөхөх хугацаа, NPV, энергийн анги;
   ctrl   — агаар бэлтгэх төхөөрөмж (AHU): хаалт/эдийн засагч, шүүлтүүр, халаах/хөргөх калорифер, VFD сэнс; PID (anti-windup, D хэмжилтээр),
            үсрэлтийн хариу, хэт хазайлт, тогтох хугацаа, хөлдөлтийн хамгаалалт, BMS дэлгэц.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Кадр бүрд геометр/материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед л зурна. */
(() => {
"use strict";
const SG = window.SGLab; if (!SG) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, PATM = 86.5; // Улаанбаатар (1350 м): агаарын даралт ≈ 86.5 кПа
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const smo = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const nfs = (v, d) => { const t = nf(Math.abs(v), d); return (v < 0 && +t !== 0 ? "−" : "") + t; };
const money = (v) => { if (!Number.isFinite(v)) return "—"; const a = Math.abs(v), s = v < 0 ? "−" : ""; return a >= 1e9 ? s + (a / 1e9).toFixed(2) + " тэрбум" : a >= 1e6 ? s + (a / 1e6).toFixed(1) + " сая" : s + Math.round(a / 1000) + " мянга"; };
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
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
}
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false }); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// pipe(X, [[x,y,z],…], r, mat, parent) — шулуун хэсгүүдээс тогтсон хоолой (булангуудад бөмбөрцөг)
function pipe(X, pts, r, m, parent) {
  const P = parent || X.g, out = [];
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], c = X.cyl(r, r, 1, m, { seg: 12 }); P.add(c); seg(c, a[0], a[1], a[2], b[0], b[1], b[2]); out.push(c); }
  for (let i = 1; i < pts.length - 1; i++) { const s = X.sphere(r, m, { seg: 12 }); P.add(s); s.position.set(...pts[i]); out.push(s); }
  return out;
}
// Сэнсний далбаа (3–5), z тэнхлэгийг тойрон эргэнэ
function fanRotor(X, r, n, c, hub = "#1f2937") {
  const g = new T.Group(); const h = X.cyl(r * 0.18, r * 0.18, r * 0.22, hub); h.rotation.x = Math.PI / 2; h.position.z = r * 0.11; g.add(h);
  for (let i = 0; i < n; i++) { const piv = new T.Group(); piv.rotation.z = i * TAU / n; g.add(piv); const bl = X.box(r * 0.36, r * 0.8, 0.03, c); bl.position.set(0, r * 0.16, 0); bl.rotation.y = 0.45; piv.add(bl); }
  return g;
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
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = tc; c.fillText(o.yf ? o.yf(v) : String(v), X0 - 5, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = tc; c.fillText(o.xf ? o.xf(v) : String(v), xx, Y0 + ph + 3); }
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
// Канвас бүхий хавтгай (өөрийн текстуртай) → {mesh, cv, c, W, H, tex, refresh()}
function panelCv(X, w, h, px = 512, lit = false) {
  const W = px, H = Math.round(px * h / w), [cv, c] = canvas(W, H), tex = ctex(cv);
  const m = new T.Mesh(new T.PlaneGeometry(w, h), lit ? own(X, "#ffffff", { map: tex, r: 0.7 }) : basic(X, { map: tex }));
  return { mesh: m, cv, c, W, H, tex, refresh() { tex.needsUpdate = true; } };
}
// Чийглэг агаар (Улаанбаатарын даралтад): ханалтын уурын даралт (Магнус), чийгшил, энтальпи
const psatW = (t) => 0.61094 * Math.exp(17.625 * t / (t + 243.04)); // кПа
const wAir = (t, rh, p = PATM) => { const pv = clamp(rh, 0, 1) * psatW(t); return 0.622 * pv / Math.max(1, p - pv); };
const hAir = (t, w) => 1.006 * t + w * (2501 + 1.86 * t); // кЖ/кг хуурай агаар
const rhoAir = (t, p = PATM) => p / (0.287 * (t + 273.15));

/* ======================= хөргөгчийн шинж чанар ======================= */
// Ханалтын даралт: ln p = A − B/(T + C) (3 цэгээр тааруулсан Антуаны тэгшитгэл, p кПа, T °C);
// далд дулаан — Ватсоны тэгшитгэл L = L₀·((T_кр − T)/T_кр)^0.38; шингэний энтальпи h_f = 200 + a·T + b·T² (IIR: h_f(0 °C) = 200 кЖ/кг, s_f = 1 кЖ/кг·К)
const REFD = {
  R32: { n: "R32", M: 52.02, Tcr: 78.1, k: 1.24, L0: 315.3, a: 1.75, b: 0.0055, cv0: 1.15, cv1: 0.016, P: [[-20, 405.9], [20, 1474.5], [60, 3920]], Vd: 13, gwp: 675, hp: 4250, glide: 0, safe: "A2L (бага шатамхай)" },
  R410A: { n: "R410A", M: 72.58, Tcr: 71.36, k: 1.17, L0: 220.5, a: 1.48, b: 0.006, cv0: 1.0, cv1: 0.012, P: [[-20, 399.6], [20, 1444.2], [60, 3837]], Vd: 14.5, gwp: 2088, hp: 4250, glide: 0.1, safe: "A1" },
  R134a: { n: "R134a", M: 102.03, Tcr: 101.06, k: 1.12, L0: 198.6, a: 1.335, b: 0.0017, cv0: 0.88, cv1: 0.006, P: [[-20, 132.7], [20, 571.7], [60, 1681.8]], Vd: 28, gwp: 1430, hp: 2100, glide: 0, safe: "A1" },
};
function antoine(P) {
  const [[t1, p1], [t2, p2], [t3, p3]] = P, y1 = Math.log(p1), y2 = Math.log(p2), y3 = Math.log(p3), want = (y1 - y2) / (y2 - y3);
  const f = (C) => (1 / (t2 + C) - 1 / (t1 + C)) / (1 / (t3 + C) - 1 / (t2 + C)) - want;
  let a = 120, b = 600; for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (f(a) * f(m) <= 0) b = m; else a = m; }
  const C = (a + b) / 2, B = (y1 - y2) / (1 / (t2 + C) - 1 / (t1 + C)), A = y1 + B / (t1 + C); return { A, B, C };
}
const REF = {};
for (const k in REFD) {
  const d = REFD[k], an = antoine(d.P), K0 = 273.15;
  const R = Object.assign({}, d, {
    Rg: 8.314 / d.M,
    psat: (t) => Math.exp(an.A - an.B / (Math.min(t, d.Tcr) + an.C)),
    tsat: (p) => an.B / (an.A - Math.log(Math.max(p, 1))) - an.C,
    hf: (t) => 200 + d.a * t + d.b * t * t,
    L: (t) => d.L0 * Math.pow(Math.max(0, d.Tcr - t) / d.Tcr, 0.38),
    cpv: (t) => Math.max(0.6, d.cv0 + d.cv1 * t) * (1 + 3 / Math.max(3, d.Tcr - t)),
    sf: (t) => 1 + (d.a - 2 * d.b * K0) * Math.log((t + K0) / K0) + 2 * d.b * t,
  });
  R.hg = (t) => R.hf(t) + R.L(t); R.sg = (t) => R.sf(t) + R.L(t) / (t + K0);
  REF[k] = R;
}
// Тогтворжсон циклийн тэнцвэр: P = {ref, tin, tout, chg (%), foul (%)}
function cycSolve(P) {
  const R = REF[P.ref] || REF.R32, c = P.chg / 100, f = P.foul / 100, K0 = 273.15;
  const SC = c >= 1 ? 5 + 35 * (c - 1) : Math.max(0, 5 - 40 * (1 - c));
  const SH = 5 + Math.max(0, 0.95 - c) * 110;
  const Ce = 0.28 * rhoAir(P.tin) * 1.006, Cc = 0.55 * (1 - 0.4 * f) * rhoAir(P.tout) * 1.006;
  const UAe = 0.267 * (1 - 0.5 * clamp((0.95 - c) / 0.25, 0, 1)), UAc = 0.72 * (1 - 0.65 * f) * (1 - 1.2 * Math.max(0, c - 1));
  const ee = 1 - Math.exp(-UAe / Ce), ec = 1 - Math.exp(-UAc / Cc);
  let Te = P.tin - 18, Tc = P.tout + 12, o = null;
  for (let it = 0; it < 140; it++) {
    const pe = R.psat(Te), pc = R.psat(Tc), PR = pc / pe, T1 = Te + SH;
    const h1 = R.hg(Te) + R.cpv(Te) * SH, h3 = R.hf(Tc - SC), h4 = h3;
    const s1 = R.sg(Te) + R.cpv(Te) * Math.log((T1 + K0) / (Te + K0));
    const T2s = Math.max(Tc + 0.5, (Tc + K0) * Math.exp((s1 - R.sg(Tc)) / R.cpv(Tc)) - K0);
    const h2s = R.hg(Tc) + R.cpv(Tc) * (T2s - Tc);
    const etaV = clamp(0.98 - 0.045 * (Math.pow(PR, 1 / R.k) - 1) - 0.012 * PR, 0.3, 0.97), etaI = clamp(0.74 - 0.018 * Math.abs(PR - 3.2) - 0.004 * Math.max(0, SH - 10), 0.45, 0.75);
    const v1 = 0.93 * R.Rg * (T1 + K0) / pe, m = etaV * R.Vd * 1e-6 * 50 / v1;
    const qe = h1 - h4, Qe = m * qe, W = m * (h2s - h1) / etaI, h2 = h1 + (h2s - h1) / etaI, Qc = Qe + 0.92 * W;
    const T2 = Tc + (h2 - R.hg(Tc)) / R.cpv(Tc);
    o = { R, Te, Tc, pe, pc, PR, SH, SC, h1, h2, h2s, h3, h4, T1, T2, m, Qe, W, Qc, etaV, etaI, COP: qe / Math.max(1e-6, h2 - h1), COPis: qe / Math.max(1e-6, h2s - h1),
      Wel: W / 0.9 + 0.045 + 0.075, Ce, Cc, ee, ec };
    const TeN = P.tin - Qe / (ee * Ce), TcN = P.tout + Qc / (ec * Cc);
    const nTe = clamp(lerp(Te, TeN, 0.3), -35, P.tin - 1), nTc = clamp(lerp(Tc, TcN, 0.3), P.tout + 1, R.Tcr - 2);
    if (Math.abs(nTe - Te) < 1e-4 && Math.abs(nTc - Tc) < 1e-4) { Te = nTe; Tc = nTc; break; }
    Te = nTe; Tc = nTc;
  }
  o.EER = o.Qe / o.Wel; o.COPc = (o.Te + K0) / Math.max(1, o.Tc - o.Te); o.tsup = P.tin - o.Qe / o.Ce; o.tcx = P.tout + o.Qc / o.Cc;
  o.hpTrip = o.pc > R.hp; o.flash = o.SC < 1; o.ice = o.Te < -1;
  return o;
}

/* ======================= cycle — хөргөлтийн цикл (сургалтын стенд) ======================= */
// Манометрийн нүүр: илүүдэл даралт (бар) + хөргөгчийн ханалтын температурын дотоод хуваарь
function drawGauge(c, S, R, hi, max) {
  const cx = S / 2, cy = S / 2, r0 = S * 0.47, ang = (pb) => (-135 + 270 * (pb + 1) / (max + 1) - 90) * D2R;
  c.clearRect(0, 0, S, S); c.fillStyle = "#f8fafc"; c.beginPath(); c.arc(cx, cy, r0, 0, TAU); c.fill();
  c.lineWidth = S * 0.035; c.strokeStyle = hi ? "#dc2626" : "#2563eb"; c.beginPath(); c.arc(cx, cy, r0 - S * 0.018, 0, TAU); c.stroke();
  const st = max > 30 ? 10 : max > 12 ? 5 : 2;
  c.strokeStyle = "#0f172a";
  for (let k = -5; k <= max * 5 / st + 1e-6; k++) {
    const pb = k * st / 5; if (pb < -1 - 1e-6) continue;
    const a = ang(pb), maj = k % 5 === 0, r1 = r0 * 0.9, r2 = r1 - (maj ? S * 0.07 : S * 0.035);
    c.lineWidth = maj ? 2.6 : 1.2; c.beginPath(); c.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); c.stroke();
    if (maj) txt(c, String(Math.round(pb)), cx + Math.cos(a) * r0 * 0.66, cy + Math.sin(a) * r0 * 0.66, { f: F(S * 0.065, 800), a: "center" });
  }
  { const a = ang(-1), r1 = r0 * 0.9; c.lineWidth = 2.6; c.beginPath(); c.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.lineTo(cx + Math.cos(a) * (r1 - S * 0.07), cy + Math.sin(a) * (r1 - S * 0.07)); c.stroke(); }
  // ханалтын температурын хуваарь (°C) — өнгөт
  const tc = hi ? "#b91c1c" : "#1d4ed8"; c.strokeStyle = tc;
  const tmin = Math.ceil((R.tsat(PATM) + 0.5) / 10) * 10, tmax = Math.floor(R.tsat(PATM + max * 100) / 10) * 10;
  for (let t = tmin; t <= tmax; t += 10) {
    const pb = (R.psat(t) - PATM) / 100; if (pb < -1 || pb > max) continue; const a = ang(pb), r1 = r0 * 0.47;
    c.lineWidth = 1.6; c.beginPath(); c.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.lineTo(cx + Math.cos(a) * (r1 - S * 0.03), cy + Math.sin(a) * (r1 - S * 0.03)); c.stroke();
    txt(c, String(t), cx + Math.cos(a) * r0 * 0.36, cy + Math.sin(a) * r0 * 0.36, { f: F(S * 0.045, 700), a: "center", c: tc });
  }
  txt(c, "бар", cx, cy + r0 * 0.3, { f: F(S * 0.06, 800), a: "center" });
  txt(c, R.n + " · °C", cx, cy + r0 * 0.47, { f: F(S * 0.05, 700), a: "center", c: tc });
  txt(c, hi ? "ӨНДӨР" : "НАМ", cx, cy - r0 * 0.24, { f: F(S * 0.055, 800), a: "center", c: "#334155" });
}
function CYCLE(X) {
  const p = X.p, bag = [];
  const keep = (m) => { bag.push(m); return m; };
  const steel = X.mat("#94a3b8", { m: 0.6, r: 0.35 }), dark = X.mat("#1f2937", { r: 0.5 }), cuM = X.mat("#c2773a", { m: 0.75, r: 0.32 }), insM = X.mat("#111827", { r: 0.85 }), white = X.mat("#f8fafc", { r: 0.45 }), brass = X.mat("#b8862b", { m: 0.7, r: 0.35 });
  /* ---------- стендийн самбар ---------- */
  X.add(X.box(15.4, 0.22, 1.0, "#475569", { m: 0.4 }), 0, 0, -2.5);
  for (const x of [-7.65, 7.65]) X.add(X.box(0.24, 7.3, 0.3, steel), x, 0, -2.55);
  X.tag(X.add(X.box(15.06, 6.5, 0.12, "#eef2f6"), 0, 0.55, -2.55), "Сургалтын стендийн самбар");
  X.add(X.box(15.3, 0.16, 0.34, steel), 0, 7.05, -2.55);
  X.add(X.text("Хуваагдмал кондиционерын сургалтын стенд · 3.5 кВт", { w: 6.4, size: 46, color: "#1e293b" }), 3.9, 6.6, -2.48);
  /* ---------- дотор блок (ууршуулагч) ---------- */
  const IX = -4.2;
  X.add(X.box(5.0, 0.3, 1.0, white), IX, 5.8, -1.99); X.add(X.box(5.0, 0.22, 1.0, white), IX, 4.6, -1.99);
  for (const x of [-6.63, -1.77]) X.add(X.box(0.14, 1.5, 1.0, white), x, 4.6, -1.99);
  const [finCv, fc] = canvas(256, 64); fc.fillStyle = "#c7d2de"; fc.fillRect(0, 0, 256, 64); fc.strokeStyle = "#7c8a9c"; fc.lineWidth = 1.2; for (let i = 0; i < 256; i += 4) { fc.beginPath(); fc.moveTo(i, 0); fc.lineTo(i, 64); fc.stroke(); }
  fc.strokeStyle = "#b87333"; fc.lineWidth = 3; for (let j = 8; j < 64; j += 16) { fc.beginPath(); fc.moveTo(0, j); fc.lineTo(256, j); fc.stroke(); }
  const finT = keep(ctex(finCv)); finT.wrapS = finT.wrapT = T.RepeatWrapping;
  const evM = keep(own(X, "#dbeafe", { map: finT, r: 0.5, m: 0.3 }));
  const evap = X.add(X.box(4.5, 0.78, 0.26, evM), IX, 4.86, -2.17); evap.rotation.x = -0.12; X.tag(evap, "Ууршуулагч — ламельтай зэс хоолойн дулаан солилцуур (агаар → хөргөгч)");
  const cfG = new T.Group(); X.add(cfG, IX, 5.0, -1.74); cfG.rotation.z = Math.PI / 2;
  const [cfCv, cfc] = canvas(64, 64); cfc.fillStyle = "#e5e7eb"; cfc.fillRect(0, 0, 64, 64); cfc.fillStyle = "#64748b"; for (let i = 0; i < 64; i += 8) cfc.fillRect(i, 0, 3, 64);
  const cfT = keep(ctex(cfCv)); cfT.wrapS = cfT.wrapT = T.RepeatWrapping; cfT.repeat.set(4, 12);
  const cfan = X.cyl(0.15, 0.15, 4.3, keep(own(X, "#ffffff", { map: cfT, r: 0.5 })), { seg: 18 }); cfan.position.y = -2.15; cfG.add(cfan);
  X.tag(cfan, "Хөндлөн урсгалын (тангенциал) сэнс — өрөөний агаарыг ууршуулагчаар үлээнэ");
  X.tag(X.add(X.box(4.72, 0.98, 0.03, keep(own(X, "#e0f2fe", { op: 0.22, r: 0.1 }))), IX, 4.82, -1.5), "Дотор блокийн тунгалаг (сургалтын) нүүр");
  const flap = new T.Group(); X.add(flap, IX, 4.66, -1.5); { const f = X.box(4.4, 0.04, 0.34, white); f.position.z = 0.15; flap.add(f); }
  const iDisp = X.screen(0.62, 0.22, { px: 160, bg: "#020617", fg: "#7dd3fc" }); X.add(iDisp.mesh, -2.4, 5.95, -1.485);
  /* ---------- гадна блок (компрессор + конденсатор) ---------- */
  const OX = 4.6, coilM = keep(own(X, "#cbd5e1", { map: finT, r: 0.6, m: 0.25 })), sheet = X.mat("#e8ecf1", { r: 0.5, m: 0.15 });
  X.add(X.box(5.4, 0.22, 2.3, "#334155", { m: 0.3 }), OX, 0, -1.25); X.add(X.box(5.4, 0.12, 2.3, sheet), OX, 3.78, -1.25);
  X.tag(X.add(X.box(0.1, 3.56, 2.3, coilM), 7.25, 0.22, -1.25), "Конденсатор — ламельтай дулаан солилцуур (хөргөгч → гаднах агаар)");
  X.tag(X.add(X.box(5.3, 3.56, 0.1, coilM), OX, 0.22, -2.35), "Конденсаторын ар талын хэсэг");
  X.add(X.box(0.08, 3.56, 2.3, sheet), 1.95, 0.22, -1.25); X.add(X.box(0.05, 3.56, 2.2, sheet), 3.45, 0.22, -1.25);
  { const s = new T.Shape(); s.moveTo(-1.925, -1.78); s.lineTo(1.925, -1.78); s.lineTo(1.925, 1.78); s.lineTo(-1.925, 1.78); s.lineTo(-1.925, -1.78);
    const h = new T.Path(); h.absarc(0, 0, 1.45, 0, TAU, true); s.holes.push(h);
    X.add(new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 36 }), sheet), 5.375, 2.0, -0.2); }
  const fanO = fanRotor(X, 1.35, 3, "#475569"); X.add(fanO, 5.375, 2.0, -0.75); X.tag(fanO, "Конденсаторын тэнхлэгийн сэнс (≈ 2000 м³/ц)");
  for (const r of [0.55, 1.0, 1.45]) X.add(new T.Mesh(new T.TorusGeometry(r, 0.018, 6, 48), dark), 5.375, 2.0, -0.12);
  X.add(X.box(2.9, 0.035, 0.03, dark), 5.375, 1.98, -0.12); X.add(X.box(0.035, 2.9, 0.03, dark), 5.375, 0.55, -0.12);
  const oPlate = X.add(X.text("сургалтын стенд", { w: 1.3, size: 44, color: "#334155" }), 6.55, 0.4, -0.14);
  // компрессор, аккумулятор
  const comp = new T.Group(); X.add(comp, 2.6, 0.22, -1.45);
  comp.add(X.cyl(0.4, 0.4, 1.45, "#1f2937", { m: 0.35, r: 0.45 })); { const d = X.sphere(0.4, "#1f2937", { seg: 20 }); d.scale.y = 0.5; d.position.y = 1.45; comp.add(d); }
  { const tb = X.box(0.32, 0.3, 0.12, "#111827"); tb.position.set(0, 0.95, 0.42); comp.add(tb); comp.add(X.box(1.0, 0.06, 1.0, "#374151")); }
  X.tag(comp, "Компрессор (ротор төрлийн, герметик) — дарж асаах/унтраах", () => act("run"));
  const acc = new T.Group(); X.add(acc, 3.1, 0.22, -0.8); acc.add(X.cyl(0.16, 0.16, 1.1, "#334155", { m: 0.4 })); { const d = X.sphere(0.16, "#334155"); d.scale.y = 0.5; d.position.y = 1.1; acc.add(d); }
  X.tag(acc, "Аккумулятор (шингэн тусгаарлагч) — компрессорыг шингэн цохилтоос хамгаална");
  for (const [y, n] of [[0.9, "Шингэний шугамын засварын хавхлага (2 замт, сервис порттой)"], [1.5, "Сорох шугамын засварын хавхлага (3 замт, Шредер порт)"]]) {
    X.tag(X.add(X.box(0.26, 0.26, 0.26, brass), 2.25, y - 0.13, -0.3), n);
    const pt = X.cyl(0.05, 0.05, 0.2, brass); X.add(pt, 2.25, y, -0.17); pt.rotation.x = Math.PI / 2;
  }
  /* ---------- хоолойнууд ---------- */
  pipe(X, [[2.6, 1.85, -1.45], [2.6, 3.3, -1.45], [3.9, 3.3, -1.45], [3.9, 3.3, -2.2]], 0.05, cuM).forEach((m) => X.tag(m, "Шахах хоолой (халуун хий, T₂)"));
  pipe(X, [[3.7, 0.45, -2.2], [3.7, 0.45, -0.45], [2.25, 0.45, -0.45], [2.25, 0.9, -0.45], [2.25, 0.9, -0.3]], 0.05, cuM);
  pipe(X, [[2.12, 0.9, -0.3], [1.3, 0.9, -0.3], [1.3, 0.9, -2.32], [1.3, 5.35, -2.32], [-1.7, 5.35, -2.32]], 0.06, cuM).forEach((m) => X.tag(m, "Шингэний шугам (Ø 6.35 мм зэс)"));
  pipe(X, [[-1.7, 5.9, -2.3], [1.65, 5.9, -2.3], [1.65, 1.5, -2.3], [1.65, 1.5, -0.3], [2.12, 1.5, -0.3]], 0.14, insM).forEach((m) => X.tag(m, "Сорох шугам (Ø 9.52 мм зэс, Armaflex дулаалгатай)"));
  pipe(X, [[2.25, 1.5, -0.45], [2.25, 1.85, -0.45], [3.1, 1.85, -0.45], [3.1, 1.85, -0.8], [3.1, 1.38, -0.8]], 0.06, cuM);
  pipe(X, [[3.0, 0.62, -0.88], [2.86, 0.62, -1.2]], 0.05, cuM);
  // хуурайшуулагч шүүлтүүр, харах шил, ТРВ
  X.tag(X.add(X.cyl(0.12, 0.12, 0.75, "#64748b", { m: 0.5 }), 1.3, 1.5, -2.32), "Хуурайшуулагч шүүлтүүр (молекул шигшүүр)");
  const sgB = X.cyl(0.13, 0.13, 0.3, brass); X.add(sgB, 1.3, 2.45, -2.45); sgB.rotation.x = Math.PI / 2;
  const sgM = keep(own(X, "#fbbf24", { r: 0.1, e: "#78350f", ei: 0.25 }));
  const sgW = X.add(new T.Mesh(new T.CircleGeometry(0.09, 24), sgM), 1.3, 2.45, -2.14);
  X.add(new T.Mesh(new T.RingGeometry(0.092, 0.115, 24), X.mat("#16a34a", { e: "#15803d", ei: 0.4 })), 1.3, 2.45, -2.14);
  X.tag(sgW, "Харах шил ба чийгийн индикатор — бөмбөлөг = дутуу цэнэг/хэт хөргөлтгүй, ногоон = хуурай");
  const NB = 10, bubM = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), X.mat("#ffffff", { r: 0.1 }), NB); bubM.frustumCulled = false; X.add(bubM, 1.3, 2.45, -2.13);
  const bubP = new Float32Array(NB * 3); { const r = rng(9); for (let i = 0; i < NB; i++) { bubP[i * 3] = (r() - 0.5) * 0.12; bubP[i * 3 + 1] = r(); bubP[i * 3 + 2] = 0.006 + r() * 0.01; } }
  const txv = new T.Group(); X.add(txv, -1.25, 5.35, -2.32);
  { const b = X.box(0.32, 0.28, 0.3, brass); b.position.y = -0.14; txv.add(b); const pw = X.cyl(0.11, 0.11, 0.3, brass); pw.position.y = 0.14; txv.add(pw); const hd = X.cyl(0.2, 0.2, 0.08, "#9ca3af", { m: 0.6 }); hd.position.y = 0.44; txv.add(hd); }
  X.tag(txv, "Терморегуляторт өргөсгөх хавхлага (ТРВ) — ууршуулагчийн гаралтын хэт халалтыг ~5 K-д барина");
  X.add(X.tube([[-1.25, 5.87, -2.32], [-1.05, 6.25, -2.2], [-0.5, 6.2, -2.12], [-0.25, 6.0, -2.12]], 0.012, steel));
  const bulb = X.add(X.cyl(0.05, 0.05, 0.36, "#475569", { m: 0.6 }), -0.07, 5.98, -2.1); bulb.rotation.z = Math.PI / 2; X.tag(bulb, "ТРВ-ийн мэдрэгч колба (сорох шугам дээр)");
  for (const [x, y, z] of [[0.4, 5.9, -2.14], [1.3, 3.6, -2.24], [2.6, 2.6, -1.37]]) X.add(X.box(0.14, 0.14, 0.06, "#facc15"), x, y - 0.07, z);
  /* ---------- манометрийн коллектор ---------- */
  const gauges = [], GS = 256;
  for (const [x, hi] of [[-1.85, false], [-0.35, true]]) {
    const gg = new T.Group(); X.add(gg, x, 3.45, -2.22);
    const bd = X.cyl(0.62, 0.62, 0.22, hi ? "#b91c1c" : "#1d4ed8", { r: 0.4, seg: 32 }); bd.rotation.x = Math.PI / 2; bd.position.z = -0.22; gg.add(bd);
    const [gcv, gc] = canvas(GS, GS), gt = keep(ctex(gcv)); const face = new T.Mesh(new T.CircleGeometry(0.57, 40), basic(X, { map: gt })); face.position.z = 0.004; gg.add(face);
    const nd = new T.Group(); nd.position.z = 0.02; gg.add(nd); const nb = X.box(0.026, 0.5, 0.012, "#111827"); nb.position.y = -0.08; nd.add(nb);
    const cap = X.cyl(0.04, 0.04, 0.03, "#111827"); cap.rotation.x = Math.PI / 2; cap.position.z = 0.02; gg.add(cap);
    X.tag(face, hi ? "Өндөр даралтын манометр (улаан) — конденсацын даралт, дотор хуваарь нь T_к" : "Нам даралтын манометр (цэнхэр) — ууршилтын даралт, дотор хуваарь нь T₀");
    gauges.push({ gc, gt, nd, hi, max: 0 });
  }
  X.add(X.box(2.3, 0.32, 0.28, "#9ca3af", { m: 0.6, r: 0.3 }), -1.1, 2.48, -2.25);
  for (const [x, c] of [[-2.25, "#1d4ed8"], [0.05, "#b91c1c"]]) { const k = X.cyl(0.13, 0.13, 0.2, c); X.add(k, x, 2.64, -2.25); k.rotation.z = (x < 0 ? 1 : -1) * Math.PI / 2; }
  X.add(X.tube([[-1.7, 2.45, -2.1], [-1.6, 1.3, -1.4], [-0.7, 0.55, -0.1], [1.1, 0.6, 0.62], [2.05, 1.1, 0.6], [2.25, 1.5, 0.25], [2.25, 1.5, 0.0]], 0.045, "#2563eb", { r: 0.6 }));
  X.add(X.tube([[-0.5, 2.45, -2.1], [-0.35, 1.2, -1.2], [0.4, 0.32, 0.1], [1.6, 0.3, 0.5], [2.2, 0.6, 0.4], [2.25, 0.9, 0.2], [2.25, 0.9, 0.0]], 0.045, "#dc2626", { r: 0.6 }));
  X.add(X.tube([[-1.1, 2.45, -2.1], [-1.0, 1.4, -1.7], [-0.6, 0.4, -1.5], [-0.3, 0.06, -1.1]], 0.04, "#eab308", { r: 0.6 }));
  /* ---------- дэлгэцүүд: температур, чадал, p–h ---------- */
  X.add(X.rbox(2.8, 1.25, 0.06, 0.04, "#111827"), -1.1, 0.72, -2.47);
  const tScr = X.screen(2.7, 1.15, { px: 420, bg: "#04130d", fg: "#7dffb2", align: "left" }); X.add(tScr.mesh, -1.1, 1.345, -2.435);
  X.tag(tScr.mesh, "Термопарын заагч (T₁ сорох, T₂ шахах, T₃ шингэн, агаар)");
  const cb = new T.Group(); X.add(cb, -0.1, 0, 1.55); cb.add(X.rbox(2.6, 1.1, 1.1, 0.08, "#e2e8f0"));
  const pScr = X.screen(1.6, 0.6, { px: 300, bg: "#0b1020", fg: "#fde047", align: "left" }); pScr.mesh.position.set(-0.32, 0.66, 0.56); cb.add(pScr.mesh);
  const btn = X.cyl(0.2, 0.2, 0.12, "#16a34a", { e: "#16a34a", ei: 0.2 }); btn.rotation.x = Math.PI / 2; btn.position.set(0.85, 0.62, 0.5); cb.add(btn);
  const lampM = keep(own(X, "#64748b", { e: "#22c55e", ei: 0 })), lamp = X.sphere(0.07, lampM); lamp.position.set(0.85, 0.95, 0.5); cb.add(lamp);
  X.tag(cb, "Тэжээлийн самбар: ваттметр (U, I, P, кВт·ц) ба асаах товч", () => act("run"));
  const mon = X.monitor({ w: 4.6, h: 2.8 }); X.add(mon.g, -4.9, 0, 0.9); X.tag(mon.mesh, "p–h диаграмм (log p – h) — циклийн 1–2–3–4 цэгүүд шууд");
  /* ---------- хөргөгчийн урсгалын бөөм ---------- */
  const PATH = [
    [[2.6, 1.9, -1.45], [2.6, 3.3, -1.45], [3.9, 3.3, -1.45], [3.9, 3.3, -2.2]],
    [[3.9, 3.3, -2.2], [7.0, 3.3, -2.2], [7.0, 0.45, -2.2], [3.7, 0.45, -2.2]],
    [[3.7, 0.45, -2.2], [3.7, 0.45, -0.45], [2.25, 0.45, -0.45], [2.25, 0.9, -0.45], [2.25, 0.9, -0.3], [1.3, 0.9, -0.3], [1.3, 0.9, -2.32], [1.3, 5.35, -2.32], [-1.25, 5.35, -2.32]],
    [[-1.25, 5.35, -2.32], [-1.77, 5.35, -2.32], [-6.3, 5.2, -2.02], [-6.3, 5.5, -2.02], [-1.9, 5.62, -2.02], [-1.77, 5.9, -2.3]],
    [[-1.77, 5.9, -2.3], [1.65, 5.9, -2.3], [1.65, 1.5, -2.3], [1.65, 1.5, -0.3], [2.25, 1.5, -0.3], [2.25, 1.5, -0.45], [2.25, 1.85, -0.45], [3.1, 1.85, -0.45], [3.1, 1.85, -0.8], [3.1, 0.7, -0.8], [2.6, 0.7, -1.45], [2.6, 1.9, -1.45]],
  ];
  const SR = [0.06, 0.06, 0.07, 0.03, 0.15], SCOL = ["#ef4444", "#f97316", "#f59e0b", "#38bdf8", "#2563eb"], SPD = [1.3, 0.9, 0.55, 1.0, 1.6];
  const segs = []; let Ltot = 0;
  PATH.forEach((pts, si) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz); if (l < 1e-6) continue;
    const alongZ = Math.abs(dz) > 0.7 * l, off = SR[si]; segs.push({ a, d: [dx / l, dy / l, dz / l], l, s0: Ltot, si, o: alongZ ? [0, off, 0] : [0, 0, off] }); Ltot += l; } });
  const NPt = 120, flow = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), X.mat("#ffffff", { r: 0.3 }), NPt); flow.frustumCulled = false; X.add(flow, 0, 0, 0);
  const fS = new Float32Array(NPt), fSi = new Uint8Array(NPt), _m4 = new T.Matrix4(), SC3 = SCOL.map((h) => X.col(h));
  for (let i = 0; i < NPt; i++) { fS[i] = i / NPt * Ltot; flow.setColorAt(i, SC3[0]); }
  let segI = 0, flowOn = true;
  function placeFlow(vis) {
    if (!vis && !flowOn) return; flowOn = vis;
    for (let i = 0; i < NPt; i++) {
      const s = fS[i]; while (segI > 0 && segs[segI].s0 > s) segI--; while (segI < segs.length - 1 && segs[segI].s0 + segs[segI].l < s) segI++;
      const G = segs[segI], u = s - G.s0, k = vis ? 0.045 : 0; fSi[i] = G.si;
      _m4.makeScale(k, k, k); _m4.setPosition(G.a[0] + G.d[0] * u + G.o[0], G.a[1] + G.d[1] * u + G.o[1], G.a[2] + G.d[2] * u + G.o[2]);
      flow.setMatrixAt(i, _m4); flow.setColorAt(i, SC3[G.si]);
    }
    flow.instanceMatrix.needsUpdate = true; if (flow.instanceColor) flow.instanceColor.needsUpdate = true;
  }
  placeFlow(false);
  /* ---------- шошго ---------- */
  X.label("Дотор блок — ууршуулагч", [IX, 6.55, -1.9]); X.label("ТРВ", [-1.25, 4.95, -2.0]); X.label("Харах шил", [1.3, 3.2, -2.0]);
  X.label("Компрессор", [2.7, 2.45, -0.35]); X.label("Гадна блок — конденсатор", [5.4, 4.3, -1.0]);
  const lbWarn = X.label("", [4.6, 0.9, 0.3], { cls: "hot" }); lbWarn.show(false);

  /* ======= төлөв ======= */
  const st = { on: false, trip: false, pe: 0, pc: 0, SH: 0, SC: 0, m: 0, fo: 0, fi: 0, t: 0, rec: 0, ss: false, prog: null, scrT: 0, phT: 0, phK: "", wh: 0 };
  let S = null, rnd = rng(31);
  const Pm = () => ({ ref: p.ref, tin: +p.tin, tout: +p.tout, chg: +p.chg, foul: +p.foul });
  const peq = () => (REF[p.ref] || REF.R32).psat(Math.min(+p.tin, +p.tout));
  const SWN = "T_гадна 20→45 °C";
  function solve() { S = cycSolve(Pm()); }
  function model() {
    const a = [], b = [];
    for (let t = 15; t <= 50.01; t += 2.5) { a.push([t, +cycSolve({ ...Pm(), tout: t }).COP.toFixed(3)]); b.push([t, +cycSolve({ ...Pm(), tout: t, chg: 100, foul: 0 }).COP.toFixed(3)]); }
    X.plotSet(1, a); X.plotSet(2, b);
  }
  // Одоогийн (харагдаж буй) төлөвөөс циклийн цэгүүд
  function disp() {
    const R = S.R, run = st.on && st.m > 1e-4, K0 = 273.15;
    const Te = R.tsat(st.pe), Tc = R.tsat(st.pc), SH = st.SH, SC = st.SC;
    const h1 = R.hg(Te) + R.cpv(Te) * SH, h3 = R.hf(Tc - SC), h4 = h3;
    const s1 = R.sg(Te) + R.cpv(Te) * Math.log((Te + SH + K0) / (Te + K0)), T2s = Math.max(Tc + 0.5, (Tc + K0) * Math.exp((s1 - R.sg(Tc)) / R.cpv(Tc)) - K0);
    const h2s = R.hg(Tc) + R.cpv(Tc) * (T2s - Tc), h2 = h1 + (h2s - h1) / S.etaI, T2 = run ? Tc + (h2 - R.hg(Tc)) / R.cpv(Tc) : lerp(+p.tout, Tc, 0.5);
    const Qe = st.m * (h1 - h4), W = st.m * (h2 - h1), Wel = run ? W / 0.9 + 0.045 * st.fi + 0.075 * st.fo : 0.004;
    return { R, run, Te, Tc, SH, SC, h1, h2, h3, h4, T2, Qe, W, Wel, COP: run ? (h1 - h4) / Math.max(1e-6, h2 - h1) : NaN, EER: run ? Qe / Wel : NaN, T1: Te + SH, T3: Tc - SC };
  }
  /* ---------- дэлгэц зурах ---------- */
  function drawGauges(force) {
    const R = S.R, mx = [R.n === "R134a" ? 12 : 30, R.n === "R134a" ? 30 : 55];
    gauges.forEach((G, i) => { if (!force && G.max === mx[i] && G.ref === R.n) return; G.max = mx[i]; G.ref = R.n; drawGauge(G.gc, GS, R, G.hi, G.max); G.gt.needsUpdate = true; });
  }
  function needles(tt) {
    const jit = st.on ? 0.04 * Math.sin(tt * 31) + 0.03 * Math.sin(tt * 47) : 0;
    gauges.forEach((G, i) => { const pb = clamp(((i ? st.pc : st.pe) - PATM) / 100 + jit * (i ? 1.5 : 1), -1, G.max * 1.03); G.nd.rotation.z = -(-135 + 270 * (pb + 1) / (G.max + 1)) * D2R; });
  }
  function drawPH() {
    const c = mon.ctx, W = mon.W, H = mon.H, R = S.R, D = disp();
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, `p–h диаграмм · ${R.n}`, 22, 30, { f: F(28, 800), c: "#e2e8f0" });
    txt(c, D.run ? `COP = (h₁ − h₄)/(h₂ − h₁) = ${nf(D.COP, 2)}` : (st.trip ? "HP хамгаалалт ажилласан" : "Компрессор зогссон — даралт тэнцэнэ"), W - 22, 30, { f: F(24, 800), c: D.run ? "#fde047" : "#fca5a5", a: "right" });
    const tLo = -40, tHi = R.Tcr - 0.2, hmin = R.hf(tLo) - 15, hmax = Math.max(R.hg(0), R.hg(30)) + 95;
    const plo = Math.log10(R.psat(tLo) * 0.85), phi = Math.log10(R.psat(R.Tcr) * 1.25);
    const gp = gplot(c, 8, 52, W - 16, H - 60, [], { xr: [hmin, hmax], yr: [plo, phi], fs: 19, bg: "#0f172a", xl: "h, кЖ/кг", yl: "p, кПа (лог)", nx: 6,
      yt: [50, 100, 200, 500, 1000, 2000, 5000].map((v) => Math.log10(v)).filter((v) => v > plo && v < phi), yf: (v) => String(Math.round(10 ** v)) });
    const sx = gp.sx, sy = (pp) => gp.sy(Math.log10(Math.max(1, pp)));
    c.save(); c.beginPath(); c.rect(gp.X0, gp.Y0, gp.pw, gp.ph); c.clip();
    c.lineWidth = 3; c.strokeStyle = "#e2e8f0"; c.beginPath();
    for (let i = 0; i <= 50; i++) { const t = lerp(tLo, tHi, i / 50); i ? c.lineTo(sx(R.hf(t)), sy(R.psat(t))) : c.moveTo(sx(R.hf(t)), sy(R.psat(t))); }
    for (let i = 50; i >= 0; i--) { const t = lerp(tLo, tHi, i / 50); c.lineTo(sx(R.hg(t)), sy(R.psat(t))); } c.stroke();
    txt(c, "шингэн", sx(R.hf(-10)) - 8, sy(R.psat(-10)), { f: F(17, 700), c: "#94a3b8", a: "right" }); txt(c, "хэт халсан уур", sx(R.hg(-25)) + 10, sy(R.psat(-25)), { f: F(17, 700), c: "#94a3b8" });
    txt(c, "нойтон уур", sx((R.hf(-25) + R.hg(-25)) / 2), sy(R.psat(-25)), { f: F(17, 700), c: "#64748b", a: "center" });
    c.setLineDash([6, 6]); c.lineWidth = 1.5;
    for (const [t, cc] of [[D.Te, "#38bdf8"], [D.Tc, "#f87171"]]) { if (!(t < R.Tcr)) continue; c.strokeStyle = cc; c.beginPath(); c.moveTo(gp.X0, sy(R.psat(t))); c.lineTo(gp.X0 + gp.pw, sy(R.psat(t))); c.stroke(); }
    c.setLineDash([]);
    if (D.run) {
      const pe = st.pe, pc = st.pc, P1 = [sx(D.h1), sy(pe)], P2 = [sx(D.h2), sy(pc)], P3 = [sx(D.h3), sy(pc)], P4 = [sx(D.h4), sy(pe)];
      c.lineWidth = 4.5; c.lineJoin = "round";
      const ln = (a, b, cc) => { c.strokeStyle = cc; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };
      ln(P1, P2, "#ef4444"); ln(P2, P3, "#f97316"); ln(P3, P4, "#f59e0b"); ln(P4, P1, "#38bdf8");
      [[P1, "1", 14, 18], [P2, "2", 14, -18], [P3, "3", -14, -18], [P4, "4", -14, 18]].forEach(([q, n, dx, dy]) => { c.fillStyle = "#fde047"; c.beginPath(); c.arc(q[0], q[1], 8, 0, TAU); c.fill(); txt(c, n, q[0] + dx, q[1] + dy, { f: F(24, 800), c: "#fde047", a: "center", halo: "#0f172a" }); });
    }
    c.restore();
    const bx = gp.X0 + gp.pw - 300, by = gp.Y0 + gp.ph - 196;
    c.fillStyle = "rgba(15,23,42,.9)"; rr(c, bx, by, 292, 188, 10); c.fill(); c.strokeStyle = "#334155"; c.lineWidth = 1.5; c.stroke();
    const L = D.run ? [["T₀ / T_к", `${nfs(D.Te, 1)} / ${nf(D.Tc, 1)} °C`], ["SH / SC", `${nf(D.SH, 1)} / ${nf(D.SC, 1)} K`], ["h₁ / h₂", `${nf(D.h1, 1)} / ${nf(D.h2, 1)}`], ["h₃ = h₄", `${nf(D.h3, 1)} кЖ/кг`], ["T₂ шахалт", `${nf(D.T2, 1)} °C`], ["Q₀ / W", `${nf(D.Qe, 2)} / ${nf(D.W, 2)} кВт`]]
      : [["p тэнцсэн", `${nf((st.pe - PATM) / 100, 2)} бар`], ["T ханалт", `${nf(D.Te, 1)} °C`], ["", ""], ["«Асаах» товч", ""], ["эсвэл компрессор", "дээр дар"], ["", ""]];
    L.forEach(([a, b], i) => { txt(c, a, bx + 12, by + 18 + i * 30, { f: F(18, 700), c: "#94a3b8" }); txt(c, b, bx + 280, by + 18 + i * 30, { f: FM(18, 700), c: "#e2e8f0", a: "right" }); });
    mon.refresh();
  }
  function drawScreens() {
    const D = disp(), n = (v, d) => nfs(v + (D.run ? gss(rnd) * 0.08 : 0), d);
    tScr.set([`T1 сорох   ${n(D.run ? D.T1 : +p.tin, 1)} °C`, `T2 шахах   ${n(D.run ? D.T2 : +p.tout, 1)} °C`, `T3 шингэн  ${n(D.run ? D.T3 : +p.tout, 1)} °C`, `Агаар: өрөө ${nf(+p.tin, 1)} / гарах ${nf(D.run ? +p.tin - D.Qe / S.Ce : +p.tin, 1)} °C`]);
    pScr.set([`U 220 В  I ${nf(D.Wel * 1000 / 220 / 0.95, 2)} А`, `P ${nf(D.Wel * 1000, 0)} Вт  ${nf(st.wh, 3)} кВт·ц`]);
    iDisp.set(st.on ? `${nf(+p.tin, 0)}°C` : st.trip ? "E-HP" : "OFF");
  }
  const relabel = () => { oPlate.userData.tag = `Гадна блок: ${S.R.n}, GWP = ${S.R.gwp}, аюулгүйн ангилал ${S.R.safe}, HP реле ${nf((S.R.hp - PATM) / 100, 1)} бар`; };
  /* ---------- үйлдлүүд ---------- */
  function record(auto) {
    if (!st.on) { X.note("Эхлээд компрессорыг асаана уу", true); return false; }
    if (!st.ss && !auto) X.note("Даралт бүрэн тогтворжоогүй байна — тогтворжсоны дараа бүртгэх нь зөв");
    const D = disp(), e = () => gss(rnd);
    const peb = (st.pe - PATM) / 100 + e() * 0.05, pcb = (st.pc - PATM) / 100 + e() * 0.1, COP = D.COP * (1 + e() * 0.01);
    X.row([S.R.n, nf(+p.tout, 1), `${nf(peb, 2)} / ${nf(pcb, 2)}`, `${nfs(D.Te + e() * 0.1, 1)} / ${nf(D.Tc + e() * 0.1, 1)}`, `${nf(D.SH + e() * 0.15, 1)} / ${nf(D.SC + e() * 0.15, 1)}`, nf(D.Qe * (1 + e() * 0.01), 2), nf(D.Wel * (1 + e() * 0.008), 2), `${nf(COP, 2)} / ${nf(D.EER, 2)}`]);
    X.plot(0, +p.tout, +COP.toFixed(3)); st.rec++; X.step(3);
    if (+p.chg !== 100 || +p.foul > 0) X.step(5);
    return true;
  }
  function stopProg() { if (st.prog) { st.prog = null; X.act("sweep", { n: SWN, icon: "play", on: false }); } }
  function act(k) {
    if (k === "run") {
      stopProg();
      if (st.on) { st.on = false; X.note("Компрессор зогслоо — даралт тэнцэнэ"); }
      else { if (st.trip) X.note("HP хамгаалалтыг сэргээлээ"); st.trip = false; st.on = true; st.t = 0; X.step(1); }
      X.act("run", { n: st.on ? "Зогсоох" : "Асаах", icon: st.on ? "stop" : "play", on: st.on }); return;
    }
    if (k === "rec") { record(false); return; }
    if (k === "sweep") {
      if (st.prog) { stopProg(); return; }
      if (!st.on) act("run");
      st.prog = { list: [20, 25, 30, 35, 40, 45], i: 0, w: 0 };
      X.setParam("tout", 20); onParam("tout"); X.act("sweep", { n: "Хэмжилтийг зогсоох", icon: "stop", on: true }); X.note("Гаднах температурыг 20 → 45 °C алхмаар өөрчилж, тогтворжсон бүрд бүртгэнэ (шилжилтийг ×6 хурдасгав)");
    }
  }
  function onParam(k) {
    solve();
    if (k === "ref") { drawGauges(true); relabel(); st.pe = st.pc = peq(); st.on = false; st.trip = false; st.m = 0; X.act("run", { n: "Асаах", icon: "play", on: false }); stopProg(); X.plotClear(); }
    model(); if (k === "chg" || k === "foul") X.step(5); st.phK = "";
  }
  function conclude() {
    const pts = X.rows.filter((r) => r[0] === S.R.n).map((r) => [+r[1], +String(r[7]).split(" / ")[0]]).filter((q) => Number.isFinite(q[0]) && Number.isFinite(q[1]));
    const f = pts.length >= 3 ? X.linfit(pts) : null; if (!f) return;
    const c35 = f.a * 35 + f.b;
    X.result(`<b>Дүгнэлт (${S.R.n}).</b> COP ≈ ${nf(f.b, 2)} ${f.a < 0 ? "−" : "+"} ${nf(Math.abs(f.a), 3)}·T<sub>гадна</sub> (R² = ${nf(f.r2, 3)}): гаднах температур 1 K өсөхөд COP ≈ ${nf(Math.abs(f.a) / Math.max(0.1, c35) * 100, 1)} % буурна (35 °C-д COP ≈ ${nf(c35, 2)}). Шалтгаан — T_к ба шахалтын харьцаа өсч, q₀ буурч, w өснө. Конденсаторыг цэвэр байлгах, сүүдэрлэх, зөв цэнэг нь COP-ийг хадгалах үндсэн арга.`);
  }
  /* ---------- зааварчилгаа ---------- */
  const I = {
    title: "Уур шахалтын хөргөлтийн цикл: p–h диаграмм, COP, хэт халалт ба хэт хөргөлт",
    goal: "Хуваагдмал кондиционерын сургалтын стенд дээр манометр, термопарын заалтаас циклийн 1–2–3–4 цэгийг тодорхойлж <b>p–h диаграмм</b> дээр байгуулна; хөргөх чадал, <b>COP = (h₁ − h₄)/(h₂ − h₁)</b>, хэт халалт/хэт хөргөлтийг тооцож, гаднах температур, хөргөгчийн цэнэг, конденсаторын бохирдлын нөлөөг судална.",
    kit: ["Хуваагдмал кондиционерын стенд 3.5 кВт (ротор компрессор, тэнхлэгийн сэнстэй конденсатор, ТРВ, ууршуулагч, хөндлөн урсгалын сэнс)", "Хоёр манометртэй коллектор (нам/өндөр даралт, ханалтын T-ийн хуваарьтай), шланг", "Хуурайшуулагч шүүлтүүр, чийгийн индикатортой харах шил", "Хавчаартай K-төрлийн термопар (T₁ сорох, T₂ шахах, T₃ шингэн)", "Ваттметр (U, I, P, кВт·ц)", "p–h диаграммын дэлгэц", "R32 / R410A / R134a хувилбар"],
    theory: `<p><b>Цикл:</b> 1→2 шахалт (компрессор), 2→3 конденсац ба хэт хөргөлт (конденсатор), 3→4 тохируулга (ТРВ, h₃ = h₄ — изэнтальп), 4→1 ууршилт ба хэт халалт (ууршуулагч).</p>
<p>Хөргөх хувийн чадал q₀ = h₁ − h₄; шахалтын ажил w = h₂ − h₁ = (h₂ₛ − h₁)/η<sub>is</sub>; <b>COP = q₀/w</b>; хөргөх чадал Q₀ = ṁ·q₀; системийн EER = Q₀/N<sub>цахилгаан</sub>. Карногийн хязгаар COP<sub>C</sub> = T₀/(T_к − T₀) (К).</p>
<p><b>Хэт халалт</b> SH = T₁ − T₀(p_с), <b>хэт хөргөлт</b> SC = T_к(p_ш) − T₃. Ханалтын температурыг <i>абсолют</i> даралтаар олно: p<sub>абс</sub> = p<sub>ман</sub> + p<sub>атм</sub>; Улаанбаатарт (1350 м) p<sub>атм</sub> ≈ 86.5 кПа — далайн түвшний 101.3 кПа-аар бодвол T₀ ≈ 0.5–1 K алдана.</p>
<p>Шинж чанарын загвар: ln p = A − B/(T + C) (Антуан, 3 цэгээр), далд дулаан L = L₀·((T<sub>кр</sub> − T)/T<sub>кр</sub>)<sup>0.38</sup> (Ватсон), h<sub>f</sub> = 200 + aT + bT² (IIR), изэнтроп шахалт s₁ = s₂ₛ. Компрессорын урсгал ṁ = η<sub>V</sub>·V<sub>h</sub>·n/v₁; дулаан солилцуур Q = ε·C<sub>агаар</sub>·ΔT, ε = 1 − e<sup>−NTU</sup>.</p>
<p><b>Оношлогоо:</b> дутуу цэнэг — p_с бага, SH их, SC ≈ 0, харах шилэнд бөмбөлөг, T₂ өндөр; илүү цэнэг — SC их, p_ш өндөр; бохир конденсатор — T_к, p_ш, N өсч COP буурна; p_ш хэт өсвөл өндөр даралтын реле (HP) компрессорыг зогсооно.</p>
<p>Стандарт: ISO 5151 (T1 нөхцөл: дотор 27 °C, гадна 35 °C), EN 378 (аюулгүй ажиллагаа), Монреалийн протоколын Кигалийн нэмэлт (GWP: R410A 2088, R134a 1430, R32 675).</p>`,
    safety: "Хөргөгчийн шингэн арьс, нүдийг хөлдөөнө — хамгаалалтын шил, бээлий заавал. R32 нь A2L (бага шатамхай) — гал, оч ойртуулахгүй, агааржуулалттай өрөөнд ажиллана. Шланг залгах/салгахдаа хавхлагыг хаана; шахах хоолой (T₂ 60–100 °C) халуун. Хөргөгчийг агаарт гаргахыг хориглоно (заавал цуглуулна).",
    steps: ["Хөргөгч, өрөөний ба гаднах температурыг сонгоод стендийн бүрэлдэхүүнийг (компрессор, конденсатор, ТРВ, ууршуулагч, харах шил) танина.",
      "«Асаах» — компрессорыг асааж, манометрийн заалт тогтворжихыг хүлээнэ («хурдан» горим ашиглаж болно).",
      "Манометрийн дотоод хуваарь/даралтаас T₀, T_к-г олж, термопараар SH = T₁ − T₀, SC = T_к − T₃-ыг тооцно.",
      "p–h диаграмм дээрх 1–2–3–4 цэгээр q₀, w, COP-ийг тооцоод «Бүртгэх».",
      "«T_гадна 20→45 °C» — гаднах температурын нөлөөг автоматаар хэмжиж COP(T_гадна) графикийг байгуулна.",
      "Цэнэгийг 75 % ба 125 % болгож, конденсаторыг бохирдуулж алдааны шинж тэмдгийг (SH, SC, харах шил, p_ш, T₂) оношилно."],
    params: [
      { k: "ref", n: "Хөргөгч (стендийн хувилбар)", opts: [["R32", "R32 (GWP 675)"], ["R410A", "R410A (GWP 2088)"], ["R134a", "R134a (GWP 1430)"]], v: "R32" },
      { k: "tout", n: "Гаднах агаарын температур", u: "°C", min: 15, max: 46, step: 1, v: 35 },
      { k: "tin", n: "Өрөөний (буцах) агаар", u: "°C", min: 20, max: 32, step: 1, v: 27 },
      { k: "chg", n: "Хөргөгчийн цэнэг (нэрлэсэнтэй харьцуулахад)", u: "%", min: 70, max: 130, step: 5, v: 100 },
      { k: "foul", n: "Конденсаторын бохирдол (ламель бөглөрөлт)", u: "%", min: 0, max: 60, step: 5, v: 0 },
      { k: "fast", n: "Хурдан горим (шилжилтийг ×6 хурдасгах)", bool: true, v: false },
    ],
    actions: [{ k: "run", n: "Асаах", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "sweep", n: SWN, icon: "play" }],
    chart: { x: "Гаднах агаарын температур, °C", y: "COP (цикл)", type: "both", xr: [15, 50], fit: true, series: [{ n: "хэмжсэн", c: "#2563eb" }, { n: "загвар (одоогийн нөхцөл)", c: "#e11d48" }, { n: "хэвийн (100 %, цэвэр)", c: "#94a3b8" }] },
    cols: ["Хөргөгч", "T_гадна, °C", "p_с / p_ш, бар", "T₀ / T_к, °C", "SH / SC, K", "Q₀, кВт", "N, кВт", "COP / EER"],
    view: { pos: [0.8, 6.4, 17.2], target: [0, 3.0, -0.6] },
    reset() {
      Object.assign(st, { on: false, trip: false, SH: 0, SC: 0, m: 0, fo: 0, fi: 0, t: 0, rec: 0, ss: false, prog: null, wh: 0, phK: "" }); rnd = rng(31);
      solve(); st.pe = st.pc = peq(); drawGauges(true); relabel(); model(); X.result(null); lbWarn.show(false);
      X.act("run", { n: "Асаах", icon: "play", on: false }); X.act("sweep", { n: SWN, icon: "play", on: false });
      drawPH(); drawScreens(); needles(0); placeFlow(false); X.step(0);
    },
    onParam,
    onAction(k) { act(k); },
    tick(dt, tt) {
      dt = Math.min(dt, 0.1); const tau = p.fast || st.prog ? 1.1 : 6.5, a = 1 - Math.exp(-dt / tau), R = S.R; // автомат хэмжилт (sweep) — өгөгдөл цуглуулагч шилжилтийг хурдасгаж харуулна
      if (st.on && !st.trip) {
        st.t += dt; st.pe = lerp(st.pe, S.pe, a); st.pc = lerp(st.pc, S.pc, a * 0.85); st.SH = lerp(st.SH, S.SH, a * 0.7); st.SC = lerp(st.SC, S.SC, a * 0.7); st.m = lerp(st.m, S.m, Math.min(1, a * 1.4));
        st.fo = Math.min(1, st.fo + dt * 0.8); st.fi = Math.min(1, st.fi + dt * 0.8);
        if (st.pc > R.hp) { st.trip = true; st.on = false; stopProg(); X.act("run", { n: "Асаах", icon: "play", on: false });
          X.note(`Өндөр даралтын реле (HP ${nf((R.hp - PATM) / 100, 1)} бар) ажиллаж компрессор зогслоо — бохирдол, цэнэг, гаднах T-г шалга`, true); }
      } else {
        const pq = peq(), b = 1 - Math.exp(-dt / (tau * 1.6)); st.pe = lerp(st.pe, pq, b); st.pc = lerp(st.pc, pq, b); st.m = lerp(st.m, 0, Math.min(1, a * 3)); st.SH = lerp(st.SH, 0, a); st.SC = lerp(st.SC, 0, a);
        if (st.m < 2e-5) st.m = 0; st.fo = Math.max(0, st.fo - dt * 0.5); st.fi = Math.max(0, st.fi - dt * 0.5);
      }
      st.ss = st.on && Math.abs(st.pe / S.pe - 1) < 0.004 && Math.abs(st.pc / S.pc - 1) < 0.004 && Math.abs(st.SH - S.SH) < 0.3 && Math.abs(st.SC - S.SC) < 0.3;
      if (st.ss) X.step(2);
      const D = disp(); st.wh += D.Wel * dt / 3600;
      if (st.prog && st.on) { const P = st.prog; P.w += dt;
        if (st.ss && P.w > 1.5) { record(true); P.i++; P.w = 0;
          if (P.i >= P.list.length) { stopProg(); X.step(4); conclude(); }
          else { X.setParam("tout", P.list[P.i]); onParam("tout"); } } }
      fanO.rotation.z -= dt * 16 * st.fo; cfan.rotation.y += dt * 22 * st.fi; flap.rotation.x = 0.55 * st.fi;
      if (st.m > 1e-4) { const v = st.m / 0.021 * 1.5; for (let i = 0; i < NPt; i++) fS[i] = (fS[i] + dt * v * SPD[fSi[i]]) % Ltot; placeFlow(true); } else placeFlow(false);
      lampM.emissiveIntensity = st.on ? 1.6 : 0;
      const fl = D.run && D.SC < 1, sgc = fl ? "#e2e8f0" : "#fbbf24"; if (sgM.userData.c !== sgc) { sgM.userData.c = sgc; sgM.color.copy(X.col(sgc)); }
      if (fl || bubM.userData.on) { bubM.userData.on = fl;
        for (let i = 0; i < NB; i++) { let y = bubP[i * 3 + 1]; y += dt * (0.6 + (i % 3) * 0.3); if (y > 1) y -= 1; bubP[i * 3 + 1] = y; const k = fl ? 0.011 + (i % 3) * 0.004 : 0;
          _m4.makeScale(k, k, k); _m4.setPosition(bubP[i * 3], (y - 0.5) * 0.15, bubP[i * 3 + 2]); bubM.setMatrixAt(i, _m4); }
        bubM.instanceMatrix.needsUpdate = true; }
      needles(tt);
      const dirty = clamp(+p.foul / 60, 0, 1), cc = `rgb(${Math.round(lerp(203, 140, dirty))},${Math.round(lerp(213, 118, dirty))},${Math.round(lerp(225, 84, dirty))})`;
      if (coilM.userData.c !== cc) { coilM.userData.c = cc; coilM.color.set(cc).convertSRGBToLinear(); }
      const frost = D.run && D.Te < 0 ? clamp(-D.Te / 6, 0, 1) : 0, ec = `rgb(${Math.round(lerp(219, 248, frost))},${Math.round(lerp(234, 250, frost))},255)`;
      if (evM.userData.c !== ec) { evM.userData.c = ec; evM.color.set(ec).convertSRGBToLinear(); }
      const w = st.trip ? "HP реле ажилласан!" : D.run && D.T2 > 105 ? `T₂ = ${nf(D.T2, 0)} °C — компрессор хэт халж байна` : D.run && D.Te < -1 ? "T₀ < 0 °C — ууршуулагч мөсөрнө" : fl ? "Харах шилэнд бөмбөлөг — дутуу цэнэг" : "";
      setL(lbWarn, w); lbWarn.show(!!w);
      st.scrT += dt; if (st.scrT > 0.35) { st.scrT = 0; drawScreens(); }
      st.phT += dt; if (st.phT > 0.3) { st.phT = 0; const key = [st.pe.toFixed(0), st.pc.toFixed(0), st.SH.toFixed(1), st.SC.toFixed(1), st.on, st.trip, p.ref].join("|"); if (key !== st.phK) { st.phK = key; drawPH(); } }
    },
    read() {
      const D = disp(), cc = D.run ? (D.Te + 273.15) / Math.max(1, D.Tc - D.Te) : NaN;
      return [["Сорох / шахах даралт (манометр)", `${nf((st.pe - PATM) / 100, 2)} / ${nf((st.pc - PATM) / 100, 2)}`, "бар"], ["Ууршилт T₀ / конденсац T_к", `${nfs(D.Te, 1)} / ${nf(D.Tc, 1)}`, "°C"],
        ["Хэт халалт / хэт хөргөлт", D.run ? `${nf(D.SH, 1)} / ${nf(D.SC, 1)}` : "—", "K"], ["Шахалтын температур T₂", D.run ? nf(D.T2, 1) : "—", "°C"], ["Хөргөгчийн урсгал ṁ", nf(st.m * 1000, 1), "г/с"],
        ["Хөргөх чадал Q₀", nf(D.Qe, 2), "кВт"], ["Цахилгаан чадал N", nf(D.Wel, 3), "кВт"], ["COP (цикл) / EER (систем)", D.run ? `${nf(D.COP, 2)} / ${nf(D.EER, 2)}` : "—"],
        ["Карногийн COP / η_Карно", D.run ? `${nf(cc, 2)} / ${nf(D.COP / cc * 100, 0)} %` : "—"],
        ["Харах шил", !D.run ? "—" : D.SC < 1 ? "бөмбөлөгтэй (флаш хий)" : "тунгалаг шингэн"], ["Төлөв", st.trip ? "HP реле ажилласан" : !st.on ? "зогссон" : st.ss ? "тогтворжсон" : "шилжилтийн үе"]];
    },
    busy: () => !!st.prog || (st.on && !st.ss) || (!st.on && Math.abs(st.pc - st.pe) > 5),
    snap: () => ({ on: st.on, trip: st.trip, pe: +st.pe.toFixed(2), pc: +st.pc.toFixed(2), SH: +st.SH.toFixed(2), SC: +st.SC.toFixed(2), m: +st.m.toFixed(5), rec: st.rec, wh: +st.wh.toFixed(4) }),
    load(s) {
      if (!s) return; solve(); st.on = !!s.on; st.trip = !!s.trip; st.pe = fin(+s.pe, peq()); st.pc = fin(+s.pc, peq()); st.SH = fin(+s.SH); st.SC = fin(+s.SC); st.m = fin(+s.m); st.rec = s.rec || 0; st.wh = fin(+s.wh);
      stopProg(); X.act("run", { n: st.on ? "Зогсоох" : "Асаах", icon: st.on ? "stop" : "play", on: st.on });
      drawGauges(true); relabel(); model(); st.phK = ""; drawPH(); drawScreens();
      X.plotSet(0, X.rows.filter((r) => r[0] === S.R.n).map((r) => [+r[1], +String(r[7]).split(" / ")[0]]).filter((q) => Number.isFinite(q[0]) && Number.isFinite(q[1])));
    },
    dispose() { bag.forEach((m) => m.dispose()); bag.length = 0; },
  };
  shadow(X.g); return I;
}

/* ======================= cold — хөргүүртэй агуулахын ачаалал ======================= */
const PROD = {
  beef: { n: "Үхрийн мах (хагас гулууз, хөргөх)", s: "үхрийн мах", c1: 3.14, c2: 1.70, tf: -1.7, lf: 233, r5: 0, tr: 0, t1: 30, rho: 250, days: 3, dT: 8, tau: 7, rh: 0.9 },
  potato: { n: "Төмс (урт хугацааны хадгалалт)", s: "төмс", c1: 3.43, c2: 1.80, tf: -0.6, lf: 258, r5: 15, tr: 4, t1: 12, rho: 650, days: 45, dT: 6, tau: 20, rh: 0.93 },
  frozen: { n: "Хөлдүү мах, загас (хадгалах)", s: "хөлдүү мах", c1: 3.14, c2: 1.70, tf: -1.7, lf: 233, r5: 0, tr: -22, t1: -12, rho: 450, days: 20, dT: 8, tau: 6, rh: 0.9 },
  milk: { n: "Сүү, сүүн бүтээгдэхүүн (савласан)", s: "сүүн бүтээгдэхүүн", c1: 3.93, c2: 2.05, tf: -0.6, lf: 290, r5: 0, tr: 3, t1: 8, rho: 350, days: 2, dT: 6, tau: 5, rh: 0.85 },
};
const ROOMS = { s: { n: "6 × 4 × 3 м", L: 6, W: 4, H: 3, dw: 1.2, dh: 2.1 }, m: { n: "12 × 8 × 5 м", L: 12, W: 8, H: 5, dw: 2.0, dh: 2.6 }, l: { n: "24 × 15 × 7 м", L: 24, W: 15, H: 7, dw: 2.4, dh: 3.0 } };
const UNITS_MT = [3.1, 4.6, 6.4, 8.9, 12.5, 17.8, 24.6, 34.0, 47.5, 65, 90, 125], UNITS_LT = [2.0, 3.0, 4.3, 6.1, 8.6, 12.0, 17.0, 24.0, 33.0, 46.0, 64, 88];
// Хүйтэн агуулахын ачааллын тооцоо (ASHRAE Refrigeration Handbook ch.24) — P: {prod, room, tr, tamb, ins, mass, t1, doors, curtain, people}
function coldCalc(P) {
  const pr = PROD[P.prod] || PROD.beef, rm = ROOMS[P.room] || ROOMS.m, Tr = P.tr, Ta = P.tamb, Tg = 10;
  const dlt = P.ins / 1000, U = 1 / (1 / 8 + dlt / 0.023 + 1 / 9), Uf = 1 / (1 / 8 + 0.1 / 0.034 + 0.15 / 1.4);
  const Aw = 2 * (rm.L + rm.W) * rm.H, Ac = rm.L * rm.W, Af = Ac, V = Ac * rm.H;
  const qTr = (U * (Aw + Ac) * (Ta - Tr) + Uf * Af * Math.max(0, Tg - Tr)) / 1000; // кВт
  const m = P.mass * 1000; // кг/хоног
  const t1 = P.t1, sens1 = t1 > pr.tf ? pr.c1 * (t1 - Math.max(Tr, pr.tf)) : 0, lat = (t1 > pr.tf && Tr < pr.tf) ? pr.lf : 0, sens2 = Tr < pr.tf ? pr.c2 * (Math.min(t1, pr.tf) - Tr) : 0;
  const ePr = m * (sens1 + lat + sens2) / 3600 + 0.1 * m * 1.9 * Math.max(0, t1 - Tr) / 3600; // кВт·ц/хоног (+10 % сав баглаа)
  const cap = V * 0.45 * pr.rho / 1000, stock = Math.min(cap, P.mass * pr.days); // т
  const qResp = pr.r5 > 0 ? stock * pr.r5 * Math.pow(2.2, (Tr - 5) / 10) / 1000 : 0; // кВт
  // нэвчилт (Госни–Олама): q = 0.221·A·(h_i − h_r)·ρ_r·(1 − ρ_i/ρ_r)^0.5·(gH)^0.5·F_m
  const wi = wAir(Ta, 0.5), wr = wAir(Tr, pr.rh), hi = hAir(Ta, wi), hr = hAir(Tr, wr), ri = rhoAir(Ta) * (1 + wi) / (1 + 1.608 * wi), rr2 = rhoAir(Tr) * (1 + wr) / (1 + 1.608 * wr);
  const Fm = Math.pow(2 / (1 + Math.pow(rr2 / ri, 1 / 3)), 1.5), Ad = rm.dw * rm.dh;
  const qFull = 0.221 * Ad * Math.max(0, hi - hr) * rr2 * Math.sqrt(Math.max(0, 1 - ri / rr2)) * Math.sqrt(9.81 * rm.dh) * Fm;
  const Dt = clamp(P.doors * 15 / 3600, 0, 1), E = P.curtain ? 0.88 : 0, qInf = qFull * Dt * 0.8 * (1 - E); // кВт (ажлын 12 ц)
  const eInf = qInf * 12, wInf = qFull * Dt * 0.8 * (1 - E) * 12 * 3600 / Math.max(1, hi - hr) * Math.max(0, wi - wr); // кг ус/хоног (хяруу)
  const ePeople = P.people * (272 - 6 * Tr) / 1000 * 8, eLight = 8 * Af / 1000 * 10;
  const eBase = qTr * 24 + ePr + qResp * 24 + eInf + ePeople + eLight;
  const defrost = Tr < 2, tRun = defrost ? 18 : 20, qProv = eBase / tRun;
  const eFan = 0.05 * qProv * (defrost ? 22 : 24), eDef = defrost ? (Tr < -10 ? 4 : 3) * 0.7 * qProv * (25 / 60) * 0.35 : 0;
  const eTot = eBase + eFan + eDef, qReq = eTot / tRun * 1.1;
  const Te = Tr - pr.dT, lt = Te < -20, list = lt ? UNITS_LT : UNITS_MT, Ter = lt ? -35 : -10, kTe = lt ? 0.045 : 0.035;
  const capAt = (q0, te) => q0 * Math.max(0.25, 1 + kTe * (te - Ter)) * (1 - 0.012 * (Ta - 32));
  let sel = list[list.length - 1]; for (const q of list) if (capAt(q, Te) >= qReq) { sel = q; break; }
  const qSel = capAt(sel, Te), Tc = Ta + 12, COP = 0.5 * (Te + 273.15) / Math.max(5, Tc - Te);
  return { pr, rm, U, Uf, Aw, Ac, Af, V, qTr, ePr, qResp, qInf, eInf, ePeople, eLight, eFan, eDef, eTot, qReq, tRun, Te, sel, qSel, lt, capAt, COP, eEl: eTot / COP + eFan * 0.0,
    stock, cap, wInf, hi, hr, qFull, Dt, comp: [["Хана, тааз, шал", qTr * 24], ["Бүтээгдэхүүн", ePr], ["Амьсгал", qResp * 24], ["Агаар нэвчилт", eInf], ["Хүн", ePeople], ["Гэрэл", eLight], ["Сэнс", eFan], ["Гэсгээлт", eDef]] };
}
function COLD(X) {
  const p = X.p, bag = [], keep = (m) => { bag.push(m); return m; };
  const RX0 = -7, RX1 = 2.4, RZ0 = -2.8, RZ1 = 2.0, RH = 4.0, Y0 = 0.15, RCUT = -0.9;
  const panelM = X.mat("#f1f5f9", { r: 0.5 }), purM = X.mat("#facc15", { r: 0.8 }), steel = X.mat("#94a3b8", { m: 0.6, r: 0.35 }), dark = X.mat("#1f2937", { r: 0.5 });
  X.tag(X.add(X.box(RX1 - RX0 + 0.3, Y0, RZ1 - RZ0 + 0.3, "#cbd5e1", { r: 0.8 }), (RX0 + RX1) / 2, 0, (RZ0 + RZ1) / 2), "Дулаалгатай шал (XPS 100 мм + бетон) — хөлдөөх камерт доороос халаалт шаардлагатай");
  /* ---------- сэндвич хавтан (зузаан нь параметрээр) ---------- */
  const walls = new T.Group(); X.add(walls, 0, 0, 0);
  function buildWalls() {
    while (walls.children.length) { const c = walls.children[0]; walls.remove(c); c.geometry?.dispose?.(); }
    const t = 0.1 + (+p.ins) / 200 * 0.16, put = (w, h, d, x, y, z, m = panelM, tag) => { const b = X.box(w, h, d, m); walls.add(b); b.position.set(x, y, z); if (tag) X.tag(b, tag); return b; };
    const tg = `PUR сэндвич хавтан, δ = ${p.ins} мм (λ = 0.023 Вт/м·К), U = ${nf(1 / (1 / 8 + p.ins / 1000 / 0.023 + 1 / 9), 3)} Вт/м²·К`;
    put(RX1 - RX0, RH, t, (RX0 + RX1) / 2, Y0, RZ0 + t / 2, panelM, tg);
    put(t, RH, RZ1 - RZ0 - t, RX0 + t / 2, Y0, (RZ0 + RZ1 + t) / 2, panelM, tg);
    put(t, RH, RZ1 - RZ0 - t, RX1 - t / 2, Y0, (RZ0 + RZ1 + t) / 2, panelM, tg);
    put(RX1 - RX0, t, RCUT - RZ0, (RX0 + RX1) / 2, Y0 + RH, (RZ0 + RCUT) / 2, panelM, tg + " (тааз — урд хэсгийг зүсэж харуулав)");
    // урд хана: хаалганы хэсэг (x −0.4…2.4), хаалганы нүх 0.2…1.6, өндөр 2.7
    put(0.6, RH, t, -0.1, Y0, RZ1 - t / 2, panelM, tg); put(0.8, RH, t, 2.0, Y0, RZ1 - t / 2, panelM, tg); put(1.4, RH - 2.7, t, 0.9, Y0 + 2.7, RZ1 - t / 2, panelM, tg);
    // PUR цөмийг харуулах захын тууз (зүсэлт)
    for (const [x, z, w, d] of [[RX0 + t / 2, RZ1 - 0.005, t * 0.7, 0.02], [-0.4 + 0.01, RZ1 - t / 2, 0.02, t * 0.7]]) put(w, RH - 0.06, d, x, Y0 + 0.03, z, purM);
    put(RX1 - RX0 - 0.1, t * 0.7, 0.02, (RX0 + RX1) / 2, Y0 + RH + t * 0.15, RCUT + 0.002, purM);
    // зүсэлтийн тунгалаг хэсэг (зүүн урд)
    const gl = put(-0.4 - RX0 - t, RH, 0.03, (RX0 + t - 0.4) / 2, Y0, RZ1 - 0.02, keep(glassM), "Зүсэлт — камерын дотрыг харуулах тунгалаг хэсэг (бодит хана нь PUR хавтан)"); gl.castShadow = false;
    door.position.z = RZ1; curtain.position.z = RZ1 - t / 2; cu.position.y = Y0 + RH + t; // агрегат таазан дээр шууд суурилна shadow(walls); walls.children.forEach((m) => { if (m === gl) m.castShadow = m.receiveShadow = false; });
    wallT = t;
  }
  const glassM = own(X, "#e0f2fe", { op: 0.14, r: 0.05 }); let wallT = 0.2;
  /* ---------- хаалга, туузан хөшиг ---------- */
  const door = new T.Group(); X.add(door, 1.6, Y0, RZ1);
  { const d = X.box(1.4, 2.66, 0.14, "#e2e8f0"); d.position.set(-0.7, 0.02, 0.07); door.add(d); const h = X.box(0.08, 0.5, 0.08, steel); h.position.set(-1.22, 1.1, 0.18); door.add(h); X.tag(d, "Дулаалгатай нугастай хаалга 2.0 × 2.6 м (бодит)"); }
  const curtain = new T.Group(); X.add(curtain, 0.9, Y0, RZ1); const stripM = keep(own(X, "#bfdbfe", { op: 0.42, r: 0.15, side: true }));
  const strips = []; for (let i = 0; i < 6; i++) { const s = new T.Group(); s.position.set(-0.6 + i * 0.24, 2.68, 0); curtain.add(s); const b = X.box(0.22, 2.66, 0.01, stripM); b.position.y = -2.66; s.add(b); strips.push(s); }
  X.tag(curtain.children[0].children[0], "PVC туузан хөшиг — нэвчих агаарыг ~88 % бууруулна");
  /* ---------- агаар хөргөгч (ууршуулагч) ---------- */
  const ev = new T.Group(); X.add(ev, -3.2, Y0 + RH - 1.0, -2.0);
  const evM = keep(own(X, "#e2e8f0", { r: 0.5, m: 0.2 })); ev.add(X.box(3.6, 0.85, 1.0, evM));
  const fans = []; for (const x of [-0.9, 0.9]) { const f = fanRotor(X, 0.33, 4, "#475569"); f.position.set(x, 0.42, 0.45); ev.add(f); fans.push(f); const gd = new T.Mesh(new T.TorusGeometry(0.36, 0.02, 6, 32), dark); gd.position.set(x, 0.42, 0.52); ev.add(gd); }
  const heatM = keep(own(X, "#7f1d1d", { e: "#ef4444", ei: 0 })); { const hb = X.box(3.3, 0.05, 0.8, heatM); hb.position.y = -0.06; ev.add(hb); const tr = X.box(3.6, 0.06, 1.05, steel); tr.position.y = -0.14; ev.add(tr); }
  X.tag(ev, "Агаар хөргөгч (ууршуулагч) 2 сэнстэй, цахилгаан гэсгээлтийн халаагууртай, ус зайлуулах тавиуртай");
  for (const x of [-4.6, -1.8]) { const h = X.cyl(0.03, 0.03, 0.3, steel); X.add(h, -3.2 + (x + 3.2) * 0.9, Y0 + RH - 0.3, -2.0); }
  /* ---------- конденсацын агрегат (дээвэр дээр) ---------- */
  const cu = new T.Group(); X.add(cu, -0.6, Y0 + RH + 0.3, -1.85); cu.add(X.box(2.6, 0.12, 1.6, "#475569")); { const b = X.box(2.6, 1.3, 1.6, "#e5e7eb", { m: 0.2 }); b.position.y = 0.12; cu.add(b); }
  const cuFan = fanRotor(X, 0.5, 4, "#64748b"); cuFan.position.set(0.55, 0.77, 0.81); cu.add(cuFan); { const gd = new T.Mesh(new T.TorusGeometry(0.55, 0.025, 6, 32), dark); gd.position.set(0.55, 0.77, 0.83); cu.add(gd); }
  { const cp = X.cyl(0.28, 0.28, 0.7, "#1f2937"); cp.position.set(-0.75, 0.12, 0.35); cu.add(cp); }
  X.tag(cu, "Конденсацын агрегат (компрессор + агаар хөргөлттэй конденсатор)");
  X.add(X.tube([[-1.9, Y0 + RH + 0.55, -2.3], [-2.4, Y0 + RH + 0.55, -2.3], [-2.6, Y0 + RH + 0.35, -2.3], [-2.6, Y0 + RH - 0.15, -2.3]], 0.07, "#111827", { r: 0.8 }));
  X.add(X.tube([[-1.9, Y0 + RH + 0.45, -1.7], [-2.1, Y0 + RH + 0.45, -1.7], [-2.3, Y0 + RH + 0.3, -1.7], [-2.3, Y0 + RH - 0.15, -1.75]], 0.035, "#c2773a", { r: 0.35, m: 0.7 }));
  /* ---------- бүтээгдэхүүн (төрлөөр) ---------- */
  const prods = {};
  { const g = new T.Group(); X.add(g, 0, 0, 0); prods.beef = g; const meat = X.mat("#b4433a", { r: 0.7 }), fat = X.mat("#d98b7c", { r: 0.75 }), CPF = [[0, 0], [0.1, 0.06], [0.22, 0.35], [0.29, 0.8], [0.3, 1.25], [0.25, 1.65], [0.15, 1.95], [0.05, 2.08], [0, 2.1]];
    for (const z of [-1.3, 0.2]) { const r = X.box(5.6, 0.08, 0.08, steel); r.position.set(-3.7, Y0 + 3.55, z); g.add(r); for (let i = 0; i < 6; i++) { const x = -6.2 + i * 0.95, h = X.cyl(0.015, 0.015, 0.4, steel); h.position.set(x, Y0 + 3.15, z); g.add(h);
      const c = X.lathe(CPF, i % 2 ? meat : fat, { seg: 14 }); c.scale.set(1, 1, 0.62); c.position.set(x, Y0 + 1.05, z); g.add(c); } } X.tag(g, "Үхрийн хагас гулууз дэгээнд (24 ц-т 30 → 0…+2 °C хөргөнө)"); }
  { const g = new T.Group(); X.add(g, 0, 0, 0); prods.potato = g; const wood = X.mat("#a16207", { r: 0.85 }), pot = X.mat("#b08850", { r: 0.95, flat: true });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) { const x = -6.2 + i * 1.45, z = -2.0 + j * 1.35, y = Y0 + k * 1.02;
      const b = X.box(1.3, 0.95, 1.15, wood); b.position.set(x, y, z); g.add(b); if (k === 1) { const t = X.box(1.2, 0.06, 1.05, pot); t.position.set(x, y + 0.95, z); g.add(t); } }
    X.tag(g, "Төмсний модон контейнер (≈ 1 т) — амьсгалын дулаан ялгаруулна"); }
  { const g = new T.Group(); X.add(g, 0, 0, 0); prods.frozen = g; const pal = X.mat("#b45309", { r: 0.8 }), ct = X.mat("#e2e8f0", { r: 0.7 }), ct2 = X.mat("#93c5fd", { r: 0.7 });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = -6.1 + i * 1.5, z = -1.9 + j * 1.5, pl = X.box(1.2, 0.15, 1.0, pal); pl.position.set(x, Y0, z); g.add(pl);
      for (let k = 0; k < 4; k++) { const c = X.box(1.15, 0.42, 0.95, (k + i) % 2 ? ct : ct2); c.position.set(x, Y0 + 0.15 + k * 0.43, z); g.add(c); } }
    X.tag(g, "Хөлдүү бүтээгдэхүүний хайрцаг тавиур дээр (−18…−25 °C)"); }
  { const g = new T.Group(); X.add(g, 0, 0, 0); prods.milk = g; const cr = X.mat("#2563eb", { r: 0.6 }), bt = X.mat("#f8fafc", { r: 0.3 });
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const x = -6.2 + i * 1.15, z = -1.9 + j * 1.3;
      for (let k = 0; k < 5; k++) { const c = X.box(1.0, 0.36, 0.8, cr); c.position.set(x, Y0 + k * 0.38, z); g.add(c); }
      const tp = X.box(0.9, 0.06, 0.7, bt); tp.position.set(x, Y0 + 5 * 0.38, z); g.add(tp); }
    X.tag(g, "Сүүн бүтээгдэхүүний хуванцар сав (+2…+6 °C)"); }
  /* ---------- хүмүүс, гэрэл, удирдлага ---------- */
  const people = []; for (const [x, z, ry] of [[-1.0, 1.25, 0.4], [-2.6, 1.35, -0.6], [-4.4, 1.2, 0.3], [-5.9, 1.3, -0.4]]) {
    const g = new T.Group(); X.add(g, x, Y0, z, ry); const jk = X.mat("#ea580c", { r: 0.7 }), pn = X.mat("#1e3a8a", { r: 0.8 });
    for (const s of [-0.09, 0.09]) { const l = X.cyl(0.07, 0.07, 0.85, pn); l.position.x = s; g.add(l); }
    const b = X.cyl(0.2, 0.17, 0.75, jk); b.position.y = 0.85; g.add(b); const hd = X.sphere(0.13, "#f1c27d"); hd.position.y = 1.75; g.add(hd); const hat = X.sphere(0.135, "#334155"); hat.scale.y = 0.6; hat.position.y = 1.8; g.add(hat);
    X.tag(g, "Ажилтан (дулаан ялгаруулалт 272 − 6·T Вт)"); people.push(g); }
  const lightM = keep(own(X, "#f8fafc", { e: "#fffbe6", ei: 0 }));
  for (const x of [-6.0, -0.6]) X.add(X.box(1.2, 0.04, 0.5, lightM), x, Y0 + RH - 0.04, -1.6);
  const ctl = X.screen(0.6, 0.34, { px: 200, bg: "#020617", fg: "#fbbf24" }); X.add(ctl.mesh, 2.0, 2.35, RZ1 + 0.01); X.tag(ctl.mesh, "Температурын удирдлага (термостат, гэсгээлтийн таймер)");
  const mon = X.monitor({ w: 4.4, h: 3.0 }); X.add(mon.g, 5.3, 0, 0.6, -0.25); X.tag(mon.mesh, "Хөргөлтийн ачааллын тооцооны хуудас (24 ц)");
  /* ---------- шошго ---------- */
  X.label("Агаар хөргөгч", [-5.7, Y0 + RH - 0.5, -1.6]); X.label("Конденсацын агрегат", [-0.6, Y0 + RH + 2.0, -1.85]); X.label("Хаалга, туузан хөшиг", [0.9, Y0 + 3.05, RZ1 + 0.3]);
  const lbIns = X.label("", [RX0 + 2.2, Y0 + RH + 0.45, RCUT]); const lbT = X.label("", [-3.6, Y0 + 0.5, RZ1 + 0.1], { cls: "hot" });

  /* ======= төлөв ======= */
  const st = { sim: false, th: 0, Ta: 0, Tp: 0, on: false, dfr: 0, dfT: 0, frost: 0, door: 0, doorT: 0, rec: 0, runH: 0, reachH: -1, pReachH: -1, scrT: 0, simT: 0, pts: [[], []], ev: 0 };
  let C = null, rnd = rng(77);
  const Pm = () => ({ prod: p.prod, room: p.room, tr: +p.tr, tamb: +p.tamb, ins: +p.ins, mass: +p.mass, t1: +p.t1, doors: +p.doors, curtain: !!p.curtain, people: +p.people });
  function calc() { C = coldCalc(Pm()); }
  function showProd() { for (const k in prods) prods[k].visible = k === p.prod; people.forEach((g, i) => (g.visible = i < +p.people)); curtain.visible = !!p.curtain; }
  function chartMode() {
    if (p.chart === "pull") X.chartCfg({ x: "Хугацаа, ц", y: "Температур, °C", type: "line", xr: [0, 48], yr: undefined, fit: false, series: [{ n: "агаар T_а", c: "#2563eb" }, { n: "бүтээгдэхүүн T_б", c: "#ea580c" }], lines: [{ y: +p.tr, n: "тохируулга", c: "#16a34a" }] });
    else X.chartCfg({ x: "", y: "Дулааны ачаалал, кВт·ц/хоног", type: "line", xr: undefined, yr: undefined, fit: false, series: [{ n: "" }], lines: [] });
    redrawChart();
  }
  const BCOL = ["#2563eb", "#ea580c", "#16a34a", "#0891b2", "#a855f7", "#eab308", "#64748b", "#dc2626"];
  function redrawChart() {
    if (p.chart === "pull") { X.plotSet(0, st.pts[0]); X.plotSet(1, st.pts[1]); }
    else X.bars(C.comp.map(([n, v], i) => [n, +v.toFixed(2), BCOL[i]]));
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, "Хөргөлтийн ачаалал · 24 цаг", 24, 34, { f: F(30, 800), c: "#e2e8f0" });
    txt(c, `${C.pr.s}, ${C.rm.n}, T = ${nfs(+p.tr, 0)} °C`, W - 24, 34, { f: F(22, 700), c: "#94a3b8", a: "right" });
    const tot = C.eTot, mx = Math.max(...C.comp.map((q) => q[1]), 1);
    C.comp.forEach(([n, v], i) => { const y = 72 + i * 41; txt(c, n, 24, y + 14, { f: F(22, 700), c: "#cbd5e1" });
      c.fillStyle = BCOL[i]; c.fillRect(250, y + 2, Math.max(2, 420 * v / mx), 24); txt(c, `${nf(v, 1)} кВт·ц`, 690, y + 14, { f: FM(21, 700), c: "#e2e8f0" }); txt(c, `${nf(v / tot * 100, 0)} %`, W - 24, y + 14, { f: FM(21, 700), c: "#94a3b8", a: "right" }); });
    const y0 = 72 + 8 * 41 + 10; c.strokeStyle = "#334155"; c.lineWidth = 2; c.beginPath(); c.moveTo(24, y0); c.lineTo(W - 24, y0); c.stroke();
    txt(c, `Нийт ${nf(tot, 0)} кВт·ц/хоног · ажиллах ${C.tRun} ц → Q_шаардл = ${nf(C.qReq, 2)} кВт (+10 %)`, 24, y0 + 28, { f: F(23, 800), c: "#fde047" });
    txt(c, `Агрегат: ${C.lt ? "LT" : "MT"}-${C.sel} → ${nf(C.qSel, 2)} кВт @ T₀ = ${nfs(C.Te, 0)} °C (ачаалал ${nf(C.qReq / C.qSel * 100, 0)} %)${C.qSel < C.qReq ? " — ХҮРЭЛЦЭХГҮЙ" : ""}`, 24, y0 + 62, { f: F(22, 700), c: C.qSel < C.qReq ? "#fca5a5" : "#86efac" });
    txt(c, st.sim || st.th > 0 ? `Симуляц: t = ${nf(st.th, 1)} ц · T_а = ${nfs(st.Ta, 1)} °C · T_б = ${nfs(st.Tp, 1)} °C · ${st.dfr > 0 ? "ГЭСГЭЭЛТ" : st.on ? "компрессор ажиллаж байна" : "компрессор зогссон"}`
      : `Цахилгаан ≈ ${nf(C.eTot / C.COP, 0)} кВт·ц/хоног (COP ≈ ${nf(C.COP, 2)}), хяруу ≈ ${nf(C.wInf, 1)} кг/хоног`, 24, y0 + 96, { f: F(21, 700), c: "#93c5fd" });
    mon.refresh();
  }
  function ctlScr() { ctl.set(st.dfr > 0 ? ["dEF", "гэсгээлт"] : [`${nfs(st.sim || st.th > 0 ? st.Ta : +p.tr, 1)}°C`, `SP ${nfs(+p.tr, 0)} ${st.on ? "❄" : ""}`]); }
  /* ---------- хөргөлтийн симуляц (2 зангилаатай дулааны загвар) ---------- */
  function simInit() { st.th = 0; st.Ta = +p.tamb; st.Tp = +p.t1; st.on = true; st.dfr = 0; st.dfT = 0; st.frost = 0; st.runH = 0; st.reachH = -1; st.pReachH = -1; st.pts = [[[0, st.Ta]], [[0, st.Tp]]]; }
  function simStep(h) { // h — цаг
    const rm = C.rm, pr = C.pr, Ap = 2 * (rm.L + rm.W) * rm.H + 2 * rm.L * rm.W, Ca = 1.2 * C.V + 3.0 * Ap; // кЖ/К
    const mB = +p.mass * 1000, Cp = Math.max(500, mB * ((st.Tp > pr.tf ? pr.c1 : pr.c2) + 0.19)), hA = Cp / (pr.tau * 3600); // кВт/К
    const UA = (C.U * (C.Aw + C.Ac)) / 1000, UAf = C.Uf * C.Af / 1000, sp = +p.tr;
    const qIn = UA * (+p.tamb - st.Ta) + UAf * (10 - st.Ta) + (st.door > 0.05 ? C.qFull * 0.8 * (p.curtain ? 0.12 : 1) * st.door : C.qInf * 0.5) + (C.ePeople + C.eLight) / 24 + C.qResp;
    // термостат (±1 K), гэсгээлт (6 ц тутам 25 мин, T < 2 °C)
    if (st.dfr > 0) { st.dfr -= h; st.on = false; } else { if (st.Ta > sp + 1) st.on = true; else if (st.Ta < sp - 1) st.on = false; }
    if (sp < 2 && st.dfr <= 0) { st.dfT += h; if (st.dfT > 6) { st.dfT = 0; st.dfr = 25 / 60; } }
    const Te = st.Ta - pr.dT, qU = st.on ? Math.min(C.capAt(C.sel, Te), C.qSel * 1.7) * (1 - 0.25 * st.frost) : 0, qDf = st.dfr > 0 ? 0.7 * C.qReq / 1.1 * 0.35 : 0, qFan = st.on ? 0.05 * C.qSel : 0;
    const qPA = hA * (st.Tp - st.Ta), dt = h * 3600;
    st.Ta += (qIn + qPA + qDf + qFan - qU) * dt / Ca; st.Tp += (-qPA) * dt / Cp;
    st.frost = st.dfr > 0 ? Math.max(0, st.frost - h * 4) : Math.min(1, st.frost + h * (sp < 2 ? 0.16 : 0.03) * (st.on ? 1 : 0.2));
    if (st.on) st.runH += h; st.th += h;
    if (st.reachH < 0 && st.Ta <= sp + 1) st.reachH = st.th; if (st.pReachH < 0 && st.Tp <= sp + 2) st.pReachH = st.th;
  }
  function simEnd() {
    st.sim = false; X.act("pull", { n: "Хөргөлтийн симуляц (48 ц)", icon: "play", on: false }); X.step(5);
    X.result(`<b>Симуляц (${C.pr.s}, ${p.ins} мм, ${C.lt ? "LT" : "MT"}-${C.sel}).</b> Агаар тохируулгад (${nfs(+p.tr, 0)} ±1 °C) <b>${st.reachH >= 0 ? nf(st.reachH, 1) + " ц" : "48 ц-т хүрээгүй"}</b>-т, бүтээгдэхүүн ${st.pReachH >= 0 ? nf(st.pReachH, 1) + " ц" : "48 ц-т хүрээгүй"}-т хөрсөн. Компрессорын ажилласан хувь ${nf(st.runH / Math.max(0.1, st.th) * 100, 0)} % (зохистой 75–85 %). ${st.reachH < 0 ? "Агрегат хангалтгүй — илүү чадалтай загвар эсвэл дулаалга/хөшиг шаардлагатай." : ""}`);
  }
  /* ---------- үйлдлүүд ---------- */
  function record() {
    const e = () => 1 + gss(rnd) * 0.005;
    X.row([C.pr.s, `${nfs(+p.tr, 0)} / ${p.ins} мм`, nf(+p.mass, 1), `${p.doors}${p.curtain ? " +хөшиг" : ""}`, nf(C.qTr * e(), 2), nf(C.ePr / 24 * e(), 2), nf(C.eInf / 24 * e(), 2), nf((C.qResp * 24 + C.ePeople + C.eLight + C.eFan + C.eDef) / 24 * e(), 2), nf(C.eTot * e(), 0), nf(C.qReq * e(), 2), `${C.lt ? "LT" : "MT"}-${C.sel}`]);
    st.rec++; X.step(1); X.step(2); X.step(3); X.step(4);
    const ins = new Set(X.rows.map((r) => String(r[1]))); if (ins.size >= 2) { X.step(6); compare(); }
  }
  function compare() {
    const R = X.rows; if (R.length < 2) return; const a = R[R.length - 2], b = R[R.length - 1], qa = +a[8], qb = +b[8]; if (!(qa > 0)) return;
    X.result(`<b>Хувилбарын харьцуулалт.</b> ${a[1]}, ${a[3]} хаалга/ц → ${b[1]}, ${b[3]} хаалга/ц: хоногийн ачаалал ${nf(qa, 0)} → ${nf(qb, 0)} кВт·ц (${nfs((qb / qa - 1) * 100, 1)} %), шаардлагатай чадал ${a[9]} → ${b[9]} кВт. Дулаалга зузаарах тусам дамжуулалт ∝ 1/δ буурдаг ч бүтээгдэхүүн ба нэвчилтийн ачаалал өөрчлөгдөхгүй — хаалганы горим, хөшиг нь ихэвчлэн хамгийн хямд арга.`);
  }
  function act(k) {
    if (k === "calc") { record(); return; }
    if (k === "door") { if (st.doorT > 0) { X.note("Хаалга аль хэдийн нээлттэй байна"); return; } st.doorT = 4; X.note(p.curtain ? "Хаалгыг нээв — туузан хөшиг нэвчилтийг ~88 % бууруулна" : "Хаалгыг нээв — хүйтэн агаар доогуур гарч, бүлээн агаар дээгүүр орно"); return; }
    if (k === "pull") {
      if (st.sim) { st.sim = false; X.act("pull", { n: "Хөргөлтийн симуляц (48 ц)", icon: "play", on: false }); return; }
      if (p.chart !== "pull") { X.setParam("chart", "pull"); chartMode(); }
      simInit(); st.sim = true; X.act("pull", { n: "Симуляцийг зогсоох", icon: "stop", on: true }); X.plotSet(0, st.pts[0]); X.plotSet(1, st.pts[1]); X.result(null);
      X.note(`Камер ба ${nf(+p.mass, 1)} т бүтээгдэхүүнийг ${nf(+p.tamb, 0)} / ${nfs(+p.t1, 0)} °C-аас хөргөнө (48 ц)`);
    }
  }
  function onParam(k, v) {
    if (k === "prod") { const pr = PROD[v] || PROD.beef; X.setParam("tr", pr.tr); X.setParam("t1", pr.t1); X.step(0); }
    if (k === "chart") { chartMode(); return; }
    calc(); if (k === "ins") buildWalls(); showProd();
    if (st.sim && (k === "prod" || k === "room")) { st.sim = false; X.act("pull", { n: "Хөргөлтийн симуляц (48 ц)", icon: "play", on: false }); }
    if (p.chart === "pull") X.chartCfg({ lines: [{ y: +p.tr, n: "тохируулга", c: "#16a34a" }] });
    redrawChart(); drawMon(); ctlScr();
  }
  /* ---------- зааварчилгаа ---------- */
  const I = {
    title: "Хөргүүртэй агуулахын дулааны ачаалал, агрегат сонголт, хөргөлтийн симуляц",
    goal: "Хөргүүртэй агуулахын (камерын) хоногийн дулааны ачааллыг <b>хана/тааз/шалаар дамжих, бүтээгдэхүүн хөргөх/хөлдөөх, амьсгал, хаалгаар нэвчих агаар, хүн, гэрэл, сэнс, гэсгээлт</b>-ээр бүрэлдэхүүнээр нь тооцож, шаардлагатай хөргөх чадал ба конденсацын агрегатыг сонгоно; камерыг хөргөх (pull-down) явцыг загварчилна.",
    kit: ["Хөргүүртэй камерын загвар (PUR сэндвич хавтан 80–200 мм)", "Агаар хөргөгч (ууршуулагч) 2 сэнстэй, цахилгаан гэсгээлттэй", "Конденсацын агрегат (MT/LT)", "Термостат, гэсгээлтийн таймер", "Туузан хөшиг", "Тооцооны хуудас (ASHRAE Refrigeration ch.24)"],
    theory: `<p><b>Дамжуулалт:</b> Q = U·A·ΔT, U = 1/(1/α<sub>д</sub> + δ/λ + 1/α<sub>г</sub>), PUR λ ≈ 0.023 Вт/м·К. Шалаар: газрын T ≈ +10 °C; хөлдөөх камерын шалыг доороос халаахгүй бол хөрс хөлдөж (мөсөн тэлэлт) шал хөөнө.</p>
<p><b>Бүтээгдэхүүн:</b> Q = m·[c₁(T₁ − T<sub>хөлд</sub>) + L<sub>хөлд</sub> + c₂(T<sub>хөлд</sub> − T₂)] (24 ц-т хуваарилна), сав баглаа ≈ 10 %. Ногоо, жимс амьсгалдаг: q = q₅·2.2<sup>(T−5)/10</sup> (төмс ≈ 15 Вт/т, +5 °C).</p>
<p><b>Нэвчилт</b> (Госни–Олама): q = 0.221·A·(h<sub>г</sub> − h<sub>д</sub>)·ρ<sub>д</sub>·(1 − ρ<sub>г</sub>/ρ<sub>д</sub>)<sup>0.5</sup>·(gH)<sup>0.5</sup>·F<sub>m</sub>; Q = q·D<sub>t</sub>·D<sub>f</sub>·(1 − E), D<sub>t</sub> = P·θ<sub>p</sub>/3600 (θ<sub>p</sub> ≈ 15 с), D<sub>f</sub> = 0.8, туузан хөшиг E ≈ 0.85–0.95. Агаарын шинж чанарыг Улаанбаатарын 86.5 кПа даралтаар тооцно.</p>
<p><b>Дотоод:</b> хүн 272 − 6·T Вт/хүн, гэрэл (LED) ≈ 8 Вт/м², сэнс ≈ 5 % чадал, цахилгаан гэсгээлтийн ≈ 35 % нь камерт ачаалал болно.</p>
<p><b>Чадал:</b> Q<sub>шаардл</sub> = 1.1·ΣE/τ, τ = 18 ц (гэсгээлттэй, T < +2 °C) эсвэл 20 ц. T₀ = T<sub>камер</sub> − ΔT (6–8 K — их ΔT нь бүтээгдэхүүнийг хатаана). Агрегатын чадал T₀ 1 K буурахад ≈ 3.5–4.5 %-иар буурна.</p>`,
    safety: "Хөргүүртэй камерт ганцаараа удаан ажиллахгүй; хаалга дотроосоо онгойдог, «хүн түгжигдсэн» дохиоллын товчтой байна (EN 378). −20 °C-д дулаан хувцас, бээлий заавал. Аммиак/CO₂ системд хийн мэдрэгч шаардлагатай. Гэсгээлтийн халаагууртай ажиллахдаа тэжээлийг салгана.",
    steps: ["Бүтээгдэхүүний төрөл, хадгалах температур, камерын хэмжээг сонгоно.", "Хавтангийн зузаанаар U-г олж, дамжуулалтын ачааллыг тооцно («Тооцоог бүртгэх»).", "Хоногийн бүтээгдэхүүний орох хэмжээ, орох температур, (төмсөнд) амьсгалын дулааныг тодорхойлно.", "Хаалганы нээлтийн тоо, туузан хөшигний нөлөөгөөр нэвчилтийг тооцно.", "Нийт ачаалал, ажиллах цагаар шаардлагатай чадлыг олж агрегатыг сонгоно.", "«Хөргөлтийн симуляц» — камер ба бүтээгдэхүүн тохируулгад хүрэх хугацаа, компрессорын ажиллах хувийг үнэлнэ.", "Дулаалгын зузаан эсвэл хаалганы горимыг өөрчилсөн хоёр хувилбарыг харьцуулна."],
    params: [
      { k: "prod", n: "Бүтээгдэхүүн", opts: Object.entries(PROD).map(([k, v]) => [k, v.n]), v: "beef" },
      { k: "room", n: "Камерын дотоод хэмжээ (У × Ө × Ө)", opts: Object.entries(ROOMS).map(([k, v]) => [k, v.n]), v: "m" },
      { k: "tr", n: "Хадгалах температур", u: "°C", min: -28, max: 10, step: 1, v: 0 },
      { k: "ins", n: "PUR хавтангийн зузаан", u: "мм", min: 80, max: 200, step: 20, v: 100 },
      { k: "mass", n: "Хоногт орох бүтээгдэхүүн", u: "т", min: 0.5, max: 20, step: 0.5, v: 5 },
      { k: "t1", n: "Бүтээгдэхүүний орох температур", u: "°C", min: -18, max: 38, step: 1, v: 30 },
      { k: "tamb", n: "Камерын гаднах (ачих талбай) агаар", u: "°C", min: 10, max: 35, step: 1, v: 30 },
      { k: "doors", n: "Хаалганы нээлт (ажлын 12 ц)", u: "удаа/ц", min: 0, max: 60, step: 2, v: 10 },
      { k: "curtain", n: "PVC туузан хөшиг", bool: true, v: false },
      { k: "people", n: "Ажилтан (8 ц/хоног)", u: "хүн", min: 0, max: 4, step: 1, v: 2 },
      { k: "chart", n: "График", opts: [["bars", "Ачааллын бүрэлдэхүүн"], ["pull", "Хөргөлтийн муруй (симуляц)"]], v: "bars" },
      { k: "fast", n: "Хурдан симуляц (×4)", bool: true, v: false },
    ],
    actions: [{ k: "calc", n: "Тооцоог бүртгэх", icon: "rec", pri: true }, { k: "pull", n: "Хөргөлтийн симуляц (48 ц)", icon: "play" }, { k: "door", n: "Хаалга нээх", icon: "eye" }],
    chart: { x: "", y: "Дулааны ачаалал, кВт·ц/хоног", type: "line", series: [{ n: "" }] },
    cols: ["Бүтээгдэхүүн", "T / δ", "m, т/хоног", "Хаалга/ц", "Q_дамж, кВт", "Q_бүт, кВт", "Q_нэвч, кВт", "Q_бусад, кВт", "ΣE, кВт·ц", "Q_шаардл, кВт", "Агрегат"],
    view: { pos: [0.4, 8.9, 18.2], target: [0.2, 2.3, -0.5] },
    reset() {
      Object.assign(st, { sim: false, th: 0, on: false, dfr: 0, dfT: 0, frost: 0, door: 0, doorT: 0, rec: 0, runH: 0, reachH: -1, pReachH: -1, pts: [[], []] }); rnd = rng(77);
      calc(); st.Ta = +p.tr; st.Tp = +p.tr; buildWalls(); showProd(); chartMode(); drawMon(); ctlScr(); X.result(null);
      X.act("pull", { n: "Хөргөлтийн симуляц (48 ц)", icon: "play", on: false });
    },
    onParam, onAction(k) { act(k); },
    tick(dt, tt) {
      dt = Math.min(dt, 0.1);
      // хаалга
      if (st.doorT > 0) { st.doorT -= dt; } const want = st.doorT > 0.6 ? 1 : 0; st.door = clamp(st.door + (want ? dt * 1.6 : -dt * 1.2), 0, 1); door.rotation.y = -smo(st.door) * 1.75;
      strips.forEach((s, i) => { s.rotation.x = st.door > 0.05 ? 0.18 * st.door * Math.sin(tt * 3 + i) : 0; });
      if (st.sim) {
        const hps = (p.fast ? 4 : 1) * 1.35, H = dt * hps; let n = Math.ceil(H / (20 / 3600)); n = Math.min(n, 400); for (let i = 0; i < n; i++) simStep(H / n);
        st.simT += dt; if (st.simT > 0.25) { st.simT = 0; st.pts[0].push([+st.th.toFixed(3), +st.Ta.toFixed(2)]); st.pts[1].push([+st.th.toFixed(3), +st.Tp.toFixed(2)]); if (p.chart === "pull") { X.plotSet(0, st.pts[0]); X.plotSet(1, st.pts[1]); } }
        if (st.th >= 48) simEnd();
      }
      const run = st.sim ? st.on : true; fans.forEach((f) => (f.rotation.z -= dt * (st.dfr > 0 ? 0 : 18))); cuFan.rotation.z -= dt * (run && st.dfr <= 0 ? 15 : 0);
      heatM.emissiveIntensity = st.dfr > 0 ? 1.4 + 0.3 * Math.sin(tt * 4) : 0; lightM.emissiveIntensity = +p.people > 0 || st.door > 0 ? 1.2 : 0.15;
      const fr = st.sim ? st.frost : (+p.tr < 2 ? 0.35 : 0), ec = `rgb(${Math.round(lerp(226, 250, fr))},${Math.round(lerp(232, 252, fr))},${Math.round(lerp(240, 255, fr))})`; if (evM.userData.c !== ec) { evM.userData.c = ec; evM.color.set(ec).convertSRGBToLinear(); }
      setL(lbIns, `PUR δ = ${p.ins} мм · U = ${nf(C.U, 3)} Вт/м²К`);
      setL(lbT, st.sim || st.th > 0 ? `T_агаар ${nfs(st.Ta, 1)} °C · T_бүт ${nfs(st.Tp, 1)} °C` : `${C.pr.s}: ${nfs(+p.tr, 0)} °C`);
      st.scrT += dt; if (st.scrT > 0.4) { st.scrT = 0; drawMon(); ctlScr(); }
    },
    read() {
      return [["U (хана/тааз) / U (шал)", `${nf(C.U, 3)} / ${nf(C.Uf, 3)}`, "Вт/м²·К"], ["Дамжуулалт", nf(C.qTr, 2), "кВт"], ["Бүтээгдэхүүн (24 ц-т)", nf(C.ePr / 24, 2), "кВт"],
        ["Амьсгал (нөөц " + nf(C.stock, 0) + " т)", nf(C.qResp, 2), "кВт"], ["Нэвчилт (хаалга нээлттэй үед / дундаж)", `${nf(C.qFull * 0.8 * (p.curtain ? 0.12 : 1), 1)} / ${nf(C.qInf, 2)}`, "кВт"],
        ["Хоногийн нийт ачаалал ΣE", nf(C.eTot, 0), "кВт·ц"], ["Шаардлагатай чадал (τ = " + C.tRun + " ц, +10 %)", nf(C.qReq, 2), "кВт"], ["Ууршилтын T₀", nfs(C.Te, 0), "°C"],
        ["Сонгосон агрегат", `${C.lt ? "LT" : "MT"}-${C.sel} → ${nf(C.qSel, 2)} кВт${C.qSel < C.qReq ? " (хүрэлцэхгүй — 2 агрегат эсвэл ачааллыг бууруул)" : ""}`], ["Симуляц: T_агаар / T_бүт", st.th > 0 ? `${nfs(st.Ta, 1)} / ${nfs(st.Tp, 1)}` : "—", "°C"], ["Симуляцийн хугацаа", st.th > 0 ? nf(st.th, 1) : "—", "ц"]];
    },
    busy: () => st.sim || st.door > 0.01 || st.doorT > 0,
    snap: () => ({ th: +st.th.toFixed(3), Ta: +st.Ta.toFixed(3), Tp: +st.Tp.toFixed(3), pts: st.pts.map((s) => s.slice(-200)), reachH: st.reachH, pReachH: st.pReachH, runH: +st.runH.toFixed(3), rec: st.rec }),
    load(s) {
      if (!s) return; st.sim = false; X.act("pull", { n: "Хөргөлтийн симуляц (48 ц)", icon: "play", on: false });
      st.th = fin(+s.th); st.Ta = fin(+s.Ta, +p.tr); st.Tp = fin(+s.Tp, +p.tr); st.pts = Array.isArray(s.pts) ? s.pts : [[], []]; st.reachH = fin(+s.reachH, -1); st.pReachH = fin(+s.pReachH, -1); st.runH = fin(+s.runH); st.rec = s.rec || 0;
      calc(); buildWalls(); showProd(); chartMode(); drawMon(); ctlScr();
    },
    dispose() { bag.forEach((m) => m.dispose()); bag.length = 0; glassM.dispose(); },
  };
  shadow(X.g); return I;
}

/* ======================= hp — агаар/газрын дулааны насос ======================= */
// Улаанбаатарын сарын дундаж температур (°C, 1991–2020 орчим) ба хоног
const UBT = [-21.3, -16.4, -7.0, 2.0, 9.6, 15.6, 18.2, 16.0, 9.5, 1.2, -9.6, -18.6], MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MN = ["1-р сар", "2-р сар", "3-р сар", "4-р сар", "5-р сар", "6-р сар", "7-р сар", "8-р сар", "9-р сар", "10-р сар", "11-р сар", "12-р сар"];
const HPT = {
  std: { n: "Агаарын ДН (стандарт инвертор)", s: "Агаар (стандарт)", eta: 0.40, tmin: -15, kc: 0.024, inv: 1.6e6 },
  evi: { n: "Агаарын ДН (хүйтэн уур амьсгалын, EVI)", s: "Агаар (EVI)", eta: 0.43, tmin: -30, kc: 0.016, inv: 2.0e6 },
  gshp: { n: "Газрын ДН (босоо зонд)", s: "Газар (зонд)", eta: 0.50, tmin: -99, kc: 0.025, inv: 2.2e6 },
};
const EMIT = { ufh: { n: "Шалны халаалт 35/30 °C", tf: 35 }, rad: { n: "Нам температурын радиатор 50/40 °C", tf: 50 }, old: { n: "Хуучин радиатор 65/50 °C", tf: 65 } };
// P: {src, emit, phid (кВт @ −39 °C), pnom (кВт), tg, nb, depth}
function hpModel(P) {
  const H = HPT[P.src] || HPT.evi, tfd = (EMIT[P.emit] || EMIT.ufh).tf, Ti = 20, Td = -39, L = Math.max(1, P.nb * P.depth);
  const load = (T) => T < 15 ? P.phid * (Ti - T) / (Ti - Td) : 0;
  const tflow = (T) => Math.max(25, Ti + (tfd - Ti) * Math.pow(clamp((Ti - T) / (Ti - Td), 0, 1.2), 1 / 1.3));
  const defr = (T) => H === HPT.gshp ? 1 : 1 - 0.11 * Math.exp(-(((T - 0.5) / 4.5) ** 2)) - (T < -5 ? 0.02 : 0);
  let dTs = 0; // улирлын зондын температурын бууралт (давталтаар)
  const at = (T) => {
    const tf = tflow(T), tc = tf + 4, ld = load(T);
    let te, src = T, cop, cap, tb = NaN;
    if (H === HPT.gshp) {
      tb = P.tg - 1; for (let i = 0; i < 4; i++) { te = tb - 4; cop = clamp(H.eta * (tc + 273.15) / Math.max(5, tc - te), 1, 6.5); cap = P.pnom * (1 + H.kc * (tb - 0)); const used = Math.min(cap, ld), q = used * (1 - 1 / cop) * 1000 / L; tb = P.tg - 0.10 * q - dTs; }
      te = tb - 4; cop = clamp(H.eta * (tc + 273.15) / Math.max(5, tc - te), 1, 6.5); cap = P.pnom * (1 + H.kc * tb); src = tb;
    } else { te = T - 7; cop = clamp(H.eta * (tc + 273.15) / Math.max(5, tc - te), 1, 6.5) * defr(T); cap = Math.max(0.3 * P.pnom, P.pnom * (1 + H.kc * (T - 7))) * defr(T); }
    const ok = T >= H.tmin && cop > 1.02, used = ok ? Math.min(cap, ld) : 0, back = Math.max(0, ld - used);
    return { T, tf, tc, te, cop: ok ? cop : NaN, cap: ok ? cap : 0, load: ld, used, back, tb, src, ok, qExt: used * (1 - 1 / (cop || 1)) * 1000 / L };
  };
  // бин арга: сар бүрт T ~ N(Tm, σ), 1 K алхам
  const month = [], tot = { Q: 0, W: 0, B: 0, ext: 0, hrs: 0 };
  const run = () => {
    month.length = 0; tot.Q = tot.W = tot.B = tot.ext = tot.hrs = 0;
    for (let m = 0; m < 12; m++) {
      const Tm = UBT[m], sd = Tm < 0 ? 6 : 5, hrs = MDAYS[m] * 24; let Q = 0, W = 0, B = 0, X2 = 0, hh = 0;
      for (let T = -45; T <= 30; T++) { const w = Math.exp(-0.5 * ((T - Tm) / sd) ** 2) / (sd * Math.sqrt(TAU)), h = hrs * w; if (h < 1e-3) continue; const a = at(T); if (a.load <= 0) continue;
        Q += a.load * h; W += (a.used > 0 ? a.used / a.cop : 0) * h; B += a.back * h; X2 += a.used * (1 - 1 / (a.cop || 1)) * h; hh += h; }
      month.push({ m, Tm, Q, W, B, cop: (W + B) > 0 ? Q / (W + B) : NaN, hp: W > 0 ? (Q - B) / W : NaN, hrs: hh });
      tot.Q += Q; tot.W += W; tot.B += B; tot.ext += X2; tot.hrs += hh;
    }
  };
  run(); if (H === HPT.gshp) { dTs = clamp(0.012 * tot.ext / L, 0, 4); run(); }
  let biv = NaN; for (let T = 15; T >= -45; T -= 0.25) { const a = at(T); if (!a.ok || a.cap < a.load) { biv = T; break; } }
  const SCOP = tot.Q / Math.max(1e-6, tot.W + tot.B), des = at(-39), dsg = at(H === HPT.gshp ? -39 : Math.max(H.tmin, -20));
  const qDes = H === HPT.gshp ? at(-25).qExt : NaN;
  return { H, at, load, tflow, month, tot, biv, SCOP, des, dsg, L, dTs, qDes, tfd };
}
function HP(X) {
  const p = X.p, bag = [], keep = (m) => { bag.push(m); return m; };
  const steel = X.mat("#94a3b8", { m: 0.6, r: 0.35 }), dark = X.mat("#1f2937", { r: 0.5 }), white = X.mat("#f8fafc", { r: 0.45 }), insM = X.mat("#111827", { r: 0.85 });
  /* ---------- байшин (зүсэлт) ---------- */
  const HX0 = -7.3, HX1 = -2.5, HZ0 = -2.8, HZ1 = 0.6, WH = 2.6, hx = (HX0 + HX1) / 2, hz = (HZ0 + HZ1) / 2;
  const wallM = X.mat("#e7d9c4", { r: 0.85 }), roofM = X.mat("#7f1d1d", { r: 0.7 });
  X.add(X.box(HX1 - HX0 + 0.2, 0.15, HZ1 - HZ0 + 0.2, "#9ca3af"), hx, 0, hz);
  X.tag(X.add(X.box(HX1 - HX0, WH, 0.15, wallM), hx, 0.15, HZ0 + 0.075), "Байшингийн хана (зүсэлт) — дулааны алдагдал Φ = Φ_тооц·(20 − T)/(20 + 39)");
  for (const x of [HX0 + 0.075, HX1 - 0.075]) X.add(X.box(0.15, WH, HZ1 - HZ0 - 0.15, wallM), x, 0.15, hz + 0.075);
  X.add(X.box(HX1 - HX0, 0.12, HZ1 - HZ0, "#f5f5f4"), hx, 0.15 + WH, hz);
  { const a = 0.6, hd = (HZ1 - HZ0) / 2, rise = hd * Math.tan(a), len = hd / Math.cos(a) + 0.3;
    for (const s of [1, -1]) { const r = X.box(HX1 - HX0 + 0.4, 0.12, len, roofM); X.add(r, hx, 0.27 + WH + rise / 2 - 0.05, hz + s * hd / 2); r.rotation.x = s * a; }
    const sh = new T.Shape(); sh.moveTo(-hd, 0); sh.lineTo(hd, 0); sh.lineTo(0, rise); sh.lineTo(-hd, 0);
    for (const x of [HX0, HX1 - 0.15]) { const gm = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.15, bevelEnabled: false }), wallM); X.add(gm, x, 0.27 + WH, hz); gm.rotation.y = Math.PI / 2; } } // фронтон: x…x+0.15 (хананы зузаанд)
  X.add(X.box(HX1 - HX0 - 0.3, WH - 0.05, 0.03, keep(own(X, "#e0f2fe", { op: 0.12, r: 0.05 }))), hx, 0.17, HZ1 - 0.02).castShadow = false;
  // буфер сав + нөөц халаагуур, гидро модуль, газрын ДН-ийн дотор блок
  const tank = new T.Group(); X.add(tank, -6.65, 0.15, -2.15); tank.add(X.cyl(0.36, 0.36, 1.75, white)); { const d = X.sphere(0.36, white); d.scale.y = 0.35; d.position.y = 1.75; tank.add(d); }
  const heatM = keep(own(X, "#7f1d1d", { e: "#ef4444", ei: 0 })); { const r = new T.Mesh(new T.TorusGeometry(0.37, 0.04, 8, 32), heatM); r.rotation.x = Math.PI / 2; r.position.y = 0.6; tank.add(r); }
  X.tag(tank, "Буфер сав 200 л + цахилгаан нөөц халаагуур (бивалент цэгээс доош ачааллын дутууг хангана)");
  const hydro = new T.Group(); X.add(hydro, -5.7, 1.0, -2.6); hydro.add(X.box(0.85, 1.1, 0.3, white)); const hScr = X.screen(0.5, 0.26, { px: 160, bg: "#020617", fg: "#7dd3fc" }); hScr.mesh.position.set(0, 0.8, 0.16); hydro.add(hScr.mesh);
  X.tag(hydro, "Гидро модуль: эргэлтийн насос, 3 замт хавхлага, удирдлага");
  const gUnit = new T.Group(); X.add(gUnit, -4.55, 0.15, -2.2); gUnit.add(X.rbox(0.8, 1.25, 0.7, 0.05, "#334155")); { const s = X.box(0.4, 0.06, 0.02, "#22c55e", { e: "#22c55e", ei: 1 }); s.position.set(0, 1.0, 0.36); gUnit.add(s); }
  X.tag(gUnit, "Газрын дулааны насосны дотор блок (давсны уусмал → ус)");
  const rad = X.add(X.box(1.5, 0.7, 0.12, keep(own(X, "#f1f5f9", { r: 0.5 }))), -3.45, 0.45, -2.6); X.tag(rad, "Радиатор");
  const ufh = X.add(X.tube((() => { const pts = []; for (let i = 0; i <= 8; i++) { const x = -6.1 + i * 0.4; pts.push([x, 0.17, i % 2 ? 0.25 : -1.5]); pts.push([x, 0.17, i % 2 ? -1.5 : 0.25]); } return pts; })(), 0.025, "#dc2626", { seg: 160 }), 0, 0, 0);
  X.tag(ufh, "Шалны халаалтын хоолой (PE-Xa 16 мм, алхам 150 мм)");
  /* ---------- агаарын ДН-ийн гадна блок ---------- */
  const AX = 0.4, aM = keep(own(X, "#e5e7eb", { r: 0.5, m: 0.2 })), coilM = keep(own(X, "#94a3b8", { r: 0.6, m: 0.3 }));
  X.add(X.box(2.9, 0.3, 1.1, "#475569"), AX, 0, -0.6);
  X.add(X.box(0.08, 2.0, 1.0, coilM), AX - 1.36, 0.3, -0.6); X.add(X.box(0.08, 2.0, 1.0, aM), AX + 1.36, 0.3, -0.6); X.add(X.box(2.8, 0.1, 1.0, aM), AX, 2.3, -0.6);
  { const s = new T.Shape(); s.moveTo(-1.4, -1.0); s.lineTo(1.4, -1.0); s.lineTo(1.4, 1.0); s.lineTo(-1.4, 1.0); s.lineTo(-1.4, -1.0); const h = new T.Path(); h.absarc(-0.25, 0, 0.82, 0, TAU, true); s.holes.push(h);
    X.add(new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 32 }), aM), AX, 1.3, -0.15); }
  const aFan = fanRotor(X, 0.78, 3, "#475569"); X.add(aFan, AX - 0.25, 1.3, -0.6); for (const r of [0.4, 0.82]) X.add(new T.Mesh(new T.TorusGeometry(r, 0.016, 6, 40), dark), AX - 0.25, 1.3, -0.08);
  X.tag(aFan, "Агаарын дулааны насосны гадна блок: ууршуулагч ламель, сэнс, инвертор компрессор");
  X.tag(X.add(X.box(2.8, 2.0, 0.08, coilM), AX, 0.3, -1.06), "Агаарын ууршуулагч — 0…+5 °C-д хяруу тогтоож, үе үе гэсгээнэ");
  pipe(X, [[AX - 1.4, 0.55, -0.45], [-2.5, 0.55, -0.45]], 0.07, insM); pipe(X, [[AX - 1.4, 0.85, -0.75], [-2.5, 0.85, -0.75]], 0.07, insM);
  const NSt = 14, steam = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), keep(own(X, "#f8fafc", { op: 0.35, r: 0.9 })), NSt); steam.frustumCulled = false; X.add(steam, AX, 2.4, -0.6);
  const stP = new Float32Array(NSt * 3); { const r = rng(4); for (let i = 0; i < NSt; i++) { stP[i * 3] = (r() - 0.5) * 2.2; stP[i * 3 + 1] = r(); stP[i * 3 + 2] = (r() - 0.5) * 0.6; } }
  /* ---------- газрын зүсэлт, босоо зонд ---------- */
  const GX0 = 2.6, GX1 = 7.6, GY = 3.0, gx = (GX0 + GX1) / 2;
  const LAY = [[0, 1.0, "#6b7280", "Гранит (λ ≈ 3 Вт/м·К)"], [1.0, 1.8, "#9a6b3a", "Шавранцар (λ ≈ 1.5)"], [1.8, 2.55, "#c8a165", "Элс, хайрга (λ ≈ 2, усжилттай)"], [2.55, 2.94, "#8b95a5", "Улирлын хөлдөлтийн давхарга (УБ ≈ 2.5–3.5 м)"]];
  for (const [y0, y1, c, n] of LAY) { X.tag(X.add(X.box(GX1 - GX0, y1 - y0, 2.1, X.mat(c, { r: 0.95 })), gx, y0, -1.75), n);
    X.tag(X.add(X.box(GX1 - GX0, y1 - y0, 1.9, keep(own(X, c, { op: 0.45, r: 0.9 }))), gx, y0, 0.25), n + " (зүсэлт)"); }
  const topM = keep(own(X, "#65a30d", { r: 0.95 })); X.tag(X.add(X.box(GX1 - GX0, 0.06, 4.0, topM), gx, 2.94, -0.8), "Газрын гадаргуу");
  { const [cv, c] = canvas(64, 512); c.fillStyle = "rgba(255,251,235,.95)"; c.fillRect(0, 0, 64, 512); c.strokeStyle = c.fillStyle = "#111827";
    for (let m = 0; m <= 200; m += 10) { const y = 6 + m / 200 * 490; c.lineWidth = m % 50 ? 1 : 2.5; c.beginPath(); c.moveTo(0, y); c.lineTo(m % 50 ? 14 : 26, y); c.stroke(); if (m % 50 === 0) txt(c, m + " м", 62, y + (m ? 0 : 8), { f: F(15, 800), a: "right" }); }
    const rl = new T.Mesh(new T.PlaneGeometry(0.3, 2.94 * 512 / 496), basic(X, { map: keep(ctex(cv)), tr: true })); X.add(rl, GX0 + 0.2, GY - 2.94 * 512 / 496 / 2 + 0.03, 1.21); X.tag(rl, "Гүний хуваарь (загварын масштаб: 3 дм = 200 м)"); }
  const bores = new T.Group(); X.add(bores, 0, 0, 0); let bTubes = [];
  function buildBores() {
    while (bores.children.length) { const c = bores.children[0]; bores.remove(c); c.geometry?.dispose?.(); }
    bTubes = []; const n = Math.min(6, +p.nb), yb = GY - (+p.depth) / 200 * 2.85, xs = [];
    for (let i = 0; i < n; i++) xs.push(lerp(3.3, 7.1, n > 1 ? i / (n - 1) : 0.5));
    for (const x of xs) {
      const pts = [[x - 0.07, GY + 0.05, 0.2], [x - 0.07, yb + 0.1, 0.2], [x, yb, 0.2], [x + 0.07, yb + 0.1, 0.2], [x + 0.07, GY + 0.05, 0.2]];
      const tb = X.tube(pts, 0.025, "#1d4ed8", { seg: 40 }); bores.add(tb); X.tag(tb, `Босоо зонд: ${p.nb} × ${p.depth} м, PE 32 мм U хоолой, бетонит зуурмаг`);
      const gr = X.cyl(0.11, 0.11, GY - yb + 0.02, keep(own(X, "#cbd5e1", { op: 0.25, r: 0.8 })), { seg: 14 }); gr.position.set(x, yb - 0.04, 0.2); bores.add(gr);
      bTubes.push({ x, yb });
    }
    if (xs.length) pipe(X, [[xs[0] - 0.07, GY + 0.08, 0.2], [GX0 - 0.15, GY + 0.08, 0.2], [GX0 - 0.15, 0.3, 0.2], [GX0 - 0.15, 0.3, -2.35], [HX1, 0.3, -2.35]], 0.05, X.mat("#2563eb", { r: 0.5 }), bores);
    if (xs.length) pipe(X, [[xs[xs.length - 1] + 0.07, GY + 0.08, 0.32], [GX0 - 0.3, GY + 0.08, 0.32], [GX0 - 0.3, 0.45, 0.32], [GX0 - 0.3, 0.45, -2.15], [HX1, 0.45, -2.15]], 0.05, X.mat("#f97316", { r: 0.5 }), bores);
    shadow(bores);
  }
  const NG = 72, gPart = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), X.mat("#ffffff", { r: 0.3 }), NG); gPart.frustumCulled = false; X.add(gPart, 0, 0, 0);
  const gS = new Float32Array(NG); for (let i = 0; i < NG; i++) gS[i] = (i * 0.618) % 1; const cDn = X.col("#38bdf8"), cUp = X.col("#fb923c");
  /* ---------- хянах дэлгэц ---------- */
  X.add(X.cyl(0.08, 0.1, 2.75, steel), 0.3, 0, -3.15);
  X.add(X.rbox(4.7, 2.6, 0.12, 0.05, "#111827"), 0.3, 2.7, -3.1);
  const scr = panelCv(X, 4.5, 2.4, 900); keep(scr.tex); X.add(scr.mesh, 0.3, 4.0, -3.03); X.tag(scr.mesh, "Дулааны насосны хянах самбар: COP(T), чадал, ачаалал, бивалент цэг");
  /* ---------- шошго ---------- */
  X.label("Байшин: буфер сав, нөөц халаагуур", [hx, 4.55, hz]); X.label("Агаарын ДН — гадна блок", [AX + 0.9, 2.75, 0.1]); X.label("Газрын зонд (U хоолой)", [gx + 0.6, 3.55, 0.6]);
  const lbM = X.label("", [-0.2, 0.25, 1.0], { cls: "hot" });

  /* ======= төлөв ======= */
  const st = { yr: null, mi: 0, mt: 0, Tshow: 0, rec: 0, scrT: 0, key: "", dfT: 0, df: 0 };
  let M = null, rnd = rng(55);
  const Pm = () => ({ src: p.src, emit: p.emit, phid: +p.phid, pnom: +p.pnom, tg: +p.tg, nb: +p.nb, depth: +p.depth });
  const isG = () => p.src === "gshp";
  function calc() { M = hpModel(Pm()); }
  const curT = () => st.yr ? UBT[st.yr.order[Math.min(st.yr.i, st.yr.order.length - 1)]] : +p.tnow;
  function costs() {
    const Q = M.tot.Q, el = (M.tot.W + M.tot.B), tar = +p.tariff, coalKg = Q / (5.0 * 0.55), cc = coalKg / 1000 * (+p.coal);
    const inv = M.H.inv * (+p.pnom) + (isG() ? 140000 * M.L : 2.0e6), dSave = cc - el * tar;
    return { Q, el, coalKg, cCoal: cc, cEl: Q * tar, cHP: el * tar, co2Coal: Q / 0.55 * 0.36, co2El: Q * 1.1, co2HP: el * 1.1, inv, pay: dSave > 0 ? (inv - 3e6) / dSave : Infinity };
  }
  function chartMode() {
    if (p.chart === "cop") X.chartCfg({ x: "Гаднах агаарын температур, °C", y: "COP", type: "line", xr: [-35, 15], yr: [0, 6], fit: false, series: [{ n: "агаар (стандарт)", c: "#64748b" }, { n: "агаар (EVI)", c: "#2563eb" }, { n: "газар (зонд)", c: "#16a34a" }], lines: [] });
    else if (p.chart === "cap") X.chartCfg({ x: "Гаднах агаарын температур, °C", y: "Чадал, кВт", type: "line", xr: [-40, 15], yr: undefined, fit: false, series: [{ n: "ДН-ийн чадал", c: "#2563eb" }, { n: "дулааны ачаалал", c: "#e11d48" }, { n: "нөөц халаагуур", c: "#f59e0b" }], lines: Number.isFinite(M.biv) ? [{ x: M.biv, n: `бивалент ${nf(M.biv, 1)} °C`, c: "#7c3aed" }] : [] });
    else X.chartCfg({ x: "Сар", y: "Эрчим хүч, МВт·ц", type: "both", xr: [1, 12], yr: undefined, fit: false, series: [{ n: "дулааны хэрэгцээ", c: "#e11d48" }, { n: "ДН-ийн цахилгаан", c: "#2563eb" }, { n: "нөөц халаагуур", c: "#f59e0b" }], lines: [] });
    redraw();
  }
  function redraw() {
    if (p.chart === "cop") { for (const [i, k] of [[0, "std"], [1, "evi"], [2, "gshp"]]) { const m = k === p.src ? M : hpModel({ ...Pm(), src: k }), pts = []; for (let T = -35; T <= 15; T += 2.5) { const a = m.at(T); pts.push([T, a.ok ? +a.cop.toFixed(3) : NaN]); } X.plotSet(i, pts.filter((q) => Number.isFinite(q[1]))); } }
    else if (p.chart === "cap") { const a = [], b = [], c = []; for (let T = -40; T <= 15; T += 2.5) { const s = M.at(T); a.push([T, +s.cap.toFixed(2)]); b.push([T, +s.load.toFixed(2)]); c.push([T, +s.back.toFixed(2)]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c); X.chartCfg({ lines: Number.isFinite(M.biv) ? [{ x: M.biv, n: `бивалент ${nf(M.biv, 1)} °C`, c: "#7c3aed" }] : [] }); }
    else { X.plotSet(0, M.month.map((q) => [q.m + 1, +(q.Q / 1000).toFixed(3)])); X.plotSet(1, M.month.map((q) => [q.m + 1, +(q.W / 1000).toFixed(3)])); X.plotSet(2, M.month.map((q) => [q.m + 1, +(q.B / 1000).toFixed(3)])); }
  }
  function drawScr() {
    const c = scr.c, W = scr.W, H = scr.H, T0 = curT(), a = M.at(T0), cs = costs();
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, M.H.n, 20, 30, { f: F(26, 800), c: "#e2e8f0" }); txt(c, st.yr ? `${MN[st.yr.order[Math.min(st.yr.i, st.yr.order.length - 1)]]} (дундаж)` : "одоогийн нөхцөл", W - 20, 30, { f: F(22, 700), c: "#fbbf24", a: "right" });
    const L = [["T гадна", `${nfs(T0, 1)} °C`], ["T дамжуулах", `${nf(a.tf, 1)} °C`], [isG() ? "T зонд (давс)" : "T ууршилт", `${nfs(isG() ? a.tb : a.te, 1)} °C`], ["COP", a.ok ? nf(a.cop, 2) : "ажиллахгүй"], ["Ачаалал", `${nf(a.load, 2)} кВт`], ["ДН чадал", `${nf(a.cap, 2)} кВт`], ["Нөөц", `${nf(a.back, 2)} кВт`], ["SCOP", nf(M.SCOP, 2)]];
    L.forEach(([k, v], i) => { const y = 72 + i * 40; txt(c, k, 20, y, { f: F(21, 700), c: "#94a3b8" }); txt(c, v, 330, y, { f: FM(23, 800), c: i === 3 ? "#86efac" : i === 6 && a.back > 0.01 ? "#fca5a5" : "#e2e8f0", a: "right" }); });
    const pts = [], ld = []; for (let T = -40; T <= 15; T += 1) { const s = M.at(T); pts.push([T, s.cap]); ld.push([T, s.load]); }
    gplot(c, 350, 50, W - 360, H - 58, [{ pts: ld, c: "#f87171", w: 3 }, { pts, c: "#60a5fa", w: 3 }, { pts: [[T0, a.load]], c: "#fde047", dots: 7, line: false }], { xr: [-40, 15], yr: [0, Math.max(+p.phid, +p.pnom) * 1.25], fs: 18, bg: "#0f172a", xl: "T гадна, °C", yl: "кВт", nx: 6,
      lines: [...(Number.isFinite(M.biv) ? [{ x: M.biv, n: `бивалент ${nf(M.biv, 1)}°`, c: "#c084fc" }] : []), { x: T0, c: "#fde047" }] });
    txt(c, "— ачаалал", W - 220, 68, { f: F(17, 800), c: "#f87171" }); txt(c, "— ДН чадал", W - 110, 68, { f: F(17, 800), c: "#60a5fa" });
    txt(c, `Жилд: дулаан ${nf(cs.Q / 1000, 1)} МВт·ц · цахилгаан ${nf(cs.el / 1000, 1)} МВт·ц · ${money(cs.cHP)}₮`, 20, H - 18, { f: F(18, 700), c: "#cbd5e1" });
    scr.refresh();
  }
  function record() {
    const T0 = curT(), a = M.at(T0), e = () => 1 + gss(rnd) * 0.01;
    X.row([M.H.s, "шууд хэмжилт", nfs(T0, 1), nf(a.tf, 1), a.ok ? nf(a.cop * e(), 2) : "—", `${nf(a.used * e(), 2)} / ${nf(a.load, 2)} кВт`, `${nf(a.back, 2)} кВт`]);
    st.rec++; X.step(1); if (new Set(X.rows.map((r) => r[0])).size >= 2) X.step(2);
  }
  function yearEnd() {
    const cs = costs(), H = M.H, sh = M.tot.B / Math.max(1, M.tot.Q - 0) * 100;
    st.yr = null; X.act("year", { n: "Жилийн симуляц (9–5 сар)", icon: "play", on: false }); X.step(3); X.step(4); X.step(5);
    const gs = isG() ? ` Зондын талбай ${p.nb} × ${p.depth} м = ${nf(M.L, 0)} м, −25 °C-д хувийн татах чадал ${nf(M.qDes, 0)} Вт/м ${M.qDes > 35 ? "(&gt; 30–35 Вт/м — VDI 4640-ийн зөвлөмжөөс их: давсны уусмал хөлдөх эрсдэлтэй, зонд нэмэх)" : "(VDI 4640-д нийцнэ)"}, улирлын бууралт ${nf(M.dTs, 1)} K.` : "";
    X.result(`<b>Улирлын үр дүн — ${H.s}, ${EMIT[p.emit].n}.</b> SCOP = <b>${nf(M.SCOP, 2)}</b>; бивалент цэг ${Number.isFinite(M.biv) ? nf(M.biv, 1) + " °C" : "байхгүй (ДН бүрэн хангана)"}, нөөц халаагуурын хувь ${nf(sh, 1)} %. Жилийн дулаан ${nf(cs.Q / 1000, 1)} МВт·ц: нүүрс ${nf(cs.coalKg / 1000, 1)} т → ${money(cs.cCoal)}₮, шууд цахилгаан ${money(cs.cEl)}₮, ДН ${money(cs.cHP)}₮. CO₂: нүүрс ${nf(cs.co2Coal / 1000, 1)} т, цахилгаан ${nf(cs.co2El / 1000, 1)} т, ДН ${nf(cs.co2HP / 1000, 1)} т (сүлжээний EF ≈ 1.1 кг/кВт·ц). Нүүрсний зуухтай харьцуулсан нөхөх хугацаа ≈ ${Number.isFinite(cs.pay) ? nf(cs.pay, 1) + " жил" : "нөхөгдөхгүй"} (хөрөнгө ${money(cs.inv)}₮; зайлсхийсэн нүүрсний зуух, яндангийн ≈ 3 сая ₮-ийг хасав).${gs}`);
  }
  function act(k) {
    if (k === "rec") { record(); return; }
    if (k === "year") {
      if (st.yr) { st.yr = null; X.act("year", { n: "Жилийн симуляц (9–5 сар)", icon: "play", on: false }); return; }
      st.yr = { order: [8, 9, 10, 11, 0, 1, 2, 3, 4], i: 0, t: 0 }; X.act("year", { n: "Симуляцийг зогсоох", icon: "stop", on: true }); X.result(null);
      if (p.chart !== "month") { X.setParam("chart", "month"); chartMode(); }
      X.note("Халаалтын улирал: 9-р сараас 5-р сар хүртэл сар бүрийн бин тооцоо");
    }
  }
  function monthRow(m) { const q = M.month[m]; X.row([M.H.s, MN[m], nfs(q.Tm, 1), nf(M.tflow(q.Tm), 1), nf(q.cop, 2), `${nf(q.Q, 0)} кВт·ц`, `${nf(q.B, 0)} кВт·ц`]); }
  function onParam(k) {
    if (k === "chart") { chartMode(); return; }
    calc(); if (k === "nb" || k === "depth") buildBores(); if (k === "src") showSrc(); if (k === "emit") { rad.visible = p.emit !== "ufh"; ufh.visible = p.emit === "ufh"; }
    if (k === "tariff" || k === "coal") X.step(5);
    if (st.yr && k !== "tnow") { st.yr = null; X.act("year", { n: "Жилийн симуляц (9–5 сар)", icon: "play", on: false }); }
    chartMode(); st.key = "";
  }
  function showSrc() { const g = isG(); gUnit.visible = g; hydro.visible = !g; gPart.visible = g; X.step(0); }
  const I = {
    title: "Дулааны насос Улаанбаатарын уур амьсгалд: COP, бивалент цэг, SCOP, өртөг",
    goal: "Агаарын (стандарт ба хүйтэн уур амьсгалын EVI) болон газрын (босоо зонд) дулааны насосны <b>COP = η·T_к/(T_к − T₀)</b>, чадлыг гаднах температураас тооцож, Улаанбаатарын сарын температурын тархалтаар (бин арга) <b>SCOP</b>, <b>бивалент цэг</b>, нөөц халаагуурын хувь, жилийн зардлыг нүүрс ба шууд цахилгаан халаалттай харьцуулна.",
    kit: ["Байшингийн загвар (Φ_тооц −39 °C-д), буфер сав + нөөц халаагуур", "Агаарын дулааны насосны гадна блок (инвертор, EVI)", "Газрын дулааны насос, босоо U зонд (PE 32 мм)", "Шалны халаалт / радиатор", "Хянах самбар, цахилгаан тоолуур", "УБ-ын уур амьсгалын өгөгдөл (сарын дундаж T)"],
    theory: `<p><b>COP</b> = η<sub>C</sub>·T<sub>к</sub>/(T<sub>к</sub> − T<sub>0</sub>) (К); T<sub>к</sub> = T<sub>дамж</sub> + 4 K, агаарын ДН-д T<sub>0</sub> = T<sub>гадна</sub> − 7 K, газрынд T<sub>0</sub> = T<sub>зонд</sub> − 4 K; η<sub>C</sub> ≈ 0.40–0.50 (Карногийн ашигт үйл).</p>
<p><b>Ачаалал:</b> Φ(T) = Φ<sub>тооц</sub>·(20 − T)/(20 − (−39)), халаалтын хязгаар +15 °C. Цаг агаарын муруй: T<sub>дамж</sub> = 20 + (T<sub>дамж,тооц</sub> − 20)·((20 − T)/59)<sup>1/1.3</sup>.</p>
<p><b>Бин арга</b> (EN 14825-ийн санаа): сар бүрийн цагийн температурыг N(T<sub>сар</sub>, σ = 5–6 K) гэж үзэж, 1 K бин бүрт Q, W-г нэмнэ. <b>SCOP</b> = ΣQ/Σ(W<sub>ДН</sub> + W<sub>нөөц</sub>).</p>
<p><b>Бивалент цэг</b> — ДН-ийн чадал ачаалалтай тэнцэх T; түүнээс доош (ба T<sub>min</sub>-аас доош) цахилгаан нөөц халаагуур ажиллана. Агаарын ДН 0…+5 °C-д хяруу тогтоож гэсгээлт хийдэг (COP, чадал 5–11 % буурна); УБ-ын агаар хуурай тул −10 °C-аас доош хяруу бага.</p>
<p><b>Газрын зонд:</b> УБ-д 50–150 м гүнд T<sub>газар</sub> ≈ +1…+4 °C (мөнх цэвдгийн арлууд бий). T<sub>зонд</sub> ≈ T<sub>газар</sub> − R′·q′ − ΔT<sub>улирал</sub>, R′ ≈ 0.10 К/(Вт/м). VDI 4640: ≈ 2400 ц/жил ажиллагаатай үед q′ ≤ 30–35 Вт/м.</p>
<p><b>Өртөг, CO₂:</b> шахмал түлш ≈ 5.0 кВт·ц/кг, зуухны АҮК ≈ 55 %, 0.36 кг CO₂/кВт·ц түлш; төвийн сүлжээ ≈ 1.1 кг CO₂/кВт·ц. ДН нь гэрийн утаа (PM2.5)-гүй. Нөхөх хугацаа = (хөрөнгө − зуухны ≈ 3 сая ₮)/(нүүрсний зардал − ДН-ийн цахилгааны зардал).</p>`,
    safety: "Дулааны насосыг зөвхөн мэргэжлийн хүн суурилуулна (хөргөгчтэй ажиллах эрх). Гадна блокийг цаснаас хамгаалж өндөрт (≥ 0.5 м) суурилуулж, гэсгээлтийн усыг мөсөнд хөлдөхгүй зайлуулна. Зонд өрөмдөхөд газар доорх шугам, усны давхаргыг шалгана; давсны уусмал (этилен/пропилен гликоль) хүрээлэн буйд гоожуулахгүй.",
    steps: ["ДН-ийн төрөл, халаалтын систем (шалны/радиатор), байшингийн тооцооны алдагдлыг сонгоно.", "«Гаднах T» гулсуураар −35…+15 °C-д COP, чадал, нөөцийг харж «Бүртгэх».", "Агаарын (стандарт, EVI) ба газрын ДН-ийг ижил нөхцөлд харьцуулна.", "«Чадал» графикаар бивалент цэгийг тодорхойлно.", "«Жилийн симуляц» — сар бүрийн Q, W, нөөцийг тооцож SCOP-ийг олно.", "Цахилгааны тариф, нүүрсний үнээр жилийн зардал, CO₂, нөхөх хугацааг үнэлнэ."],
    params: [
      { k: "src", n: "Дулааны насосны төрөл", opts: Object.entries(HPT).map(([k, v]) => [k, v.n]), v: "evi" },
      { k: "emit", n: "Халаалтын систем", opts: Object.entries(EMIT).map(([k, v]) => [k, v.n]), v: "ufh" },
      { k: "phid", n: "Байшингийн тооцооны алдагдал (−39 °C)", u: "кВт", min: 4, max: 24, step: 1, v: 10 },
      { k: "pnom", n: "ДН-ийн нэрлэсэн чадал (A7/W35, B0/W35)", u: "кВт", min: 4, max: 20, step: 1, v: 8 },
      { k: "tnow", n: "Гаднах агаарын температур (шууд)", u: "°C", min: -39, max: 15, step: 1, v: -10 },
      { k: "tg", n: "Газрын хөрсний температур (50–150 м)", u: "°C", min: 0, max: 8, step: 0.5, v: 3 },
      { k: "nb", n: "Зондын тоо", u: "ш", min: 1, max: 8, step: 1, v: 2 },
      { k: "depth", n: "Зондын гүн", u: "м", min: 50, max: 200, step: 10, v: 120 },
      { k: "tariff", n: "Цахилгааны тариф", u: "₮/кВт·ц", min: 60, max: 300, step: 10, v: 140 },
      { k: "coal", n: "Шахмал түлшний үнэ", u: "₮/т", min: 80000, max: 400000, step: 10000, v: 180000 },
      { k: "chart", n: "График", opts: [["cop", "COP — гаднах T"], ["cap", "Чадал ба ачаалал (бивалент)"], ["month", "Сарын эрчим хүч"]], v: "cap" },
      { k: "fast", n: "Хурдан симуляц", bool: true, v: false },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "year", n: "Жилийн симуляц (9–5 сар)", icon: "play" }],
    chart: { x: "Гаднах агаарын температур, °C", y: "Чадал, кВт", type: "line", series: [{ n: "ДН-ийн чадал" }, { n: "дулааны ачаалал" }, { n: "нөөц халаагуур" }] },
    cols: ["Төрөл", "Нөхцөл", "T_гадна, °C", "T_дамж, °C", "COP", "Дулаан", "Нөөц халаагуур"],
    view: { pos: [0.2, 7.4, 17.6], target: [0.1, 2.3, -0.9] },
    reset() {
      st.yr = null; st.rec = 0; st.key = ""; st.df = 0; rnd = rng(55); calc(); buildBores(); showSrc(); rad.visible = p.emit !== "ufh"; ufh.visible = p.emit === "ufh";
      chartMode(); drawScr(); X.result(null); X.act("year", { n: "Жилийн симуляц (9–5 сар)", icon: "play", on: false });
    },
    onParam, onAction(k) { act(k); },
    tick(dt, tt) {
      dt = Math.min(dt, 0.1);
      if (st.yr) { const Y = st.yr; Y.t += dt; if (Y.t > (p.fast ? 0.35 : 1.4)) { Y.t = 0; monthRow(Y.order[Y.i]); Y.i++; if (Y.i >= Y.order.length) yearEnd(); } }
      const T0 = curT(), a = M.at(T0), g = isG(), runF = a.load > 0 ? clamp(a.used / Math.max(0.1, a.cap), 0.2, 1) : 0;
      // гэсгээлт (агаарын ДН, −10…+6 °C): 50 мин тутам 5 мин (загварын хугацаагаар хурдасгасан)
      const frostRisk = !g && a.ok && T0 > -10 && T0 < 6 ? Math.exp(-(((T0 - 0.5) / 5) ** 2)) : 0;
      st.dfT += dt * frostRisk; if (st.df > 0) st.df -= dt; else if (st.dfT > 6) { st.dfT = 0; st.df = 2.2; }
      aFan.rotation.z -= dt * (!g && a.ok && st.df <= 0 ? 14 * runF + 2 : 0);
      const fc = !g ? clamp(frostRisk * (st.df > 0 ? 0 : 1) * (0.4 + st.dfT / 6), 0, 1) : 0, cc = `rgb(${Math.round(lerp(148, 236, fc))},${Math.round(lerp(163, 242, fc))},${Math.round(lerp(184, 250, fc))})`;
      if (coilM.userData.c !== cc) { coilM.userData.c = cc; coilM.color.set(cc).convertSRGBToLinear(); }
      const _m = _mH; for (let i = 0; i < NSt; i++) { let y = stP[i * 3 + 1]; if (st.df > 0) { y += dt * 0.5; if (y > 1) y -= 1; } stP[i * 3 + 1] = y; const k = st.df > 0 ? 0.12 + 0.25 * y : 0; _m.makeScale(k, k, k); _m.setPosition(stP[i * 3] * (0.6 + y * 0.5), y * 1.6, stP[i * 3 + 2]); steam.setMatrixAt(i, _m); }
      steam.instanceMatrix.needsUpdate = true;
      if (g && bTubes.length) { const sp = 0.12 * runF + 0.02; for (let i = 0; i < NG; i++) { gS[i] = (gS[i] + dt * sp) % 1; const B = bTubes[i % bTubes.length], s = gS[i], depthL = GY - B.yb;
          let x, y; if (s < 0.47) { x = B.x - 0.07; y = GY - s / 0.47 * depthL; } else if (s < 0.53) { const u = (s - 0.47) / 0.06; x = B.x - 0.07 + u * 0.14; y = B.yb + 0.03; } else { x = B.x + 0.07; y = B.yb + (s - 0.53) / 0.47 * depthL; }
          _m.makeScale(0.035, 0.035, 0.035); _m.setPosition(x, y, 0.25); gPart.setMatrixAt(i, _m); gPart.setColorAt(i, s < 0.5 ? cDn : cUp); }
        gPart.instanceMatrix.needsUpdate = true; if (gPart.instanceColor) gPart.instanceColor.needsUpdate = true; }
      heatM.emissiveIntensity = a.back > 0.01 ? 0.8 + 1.2 * clamp(a.back / Math.max(1, +p.phid), 0, 1) + 0.2 * Math.sin(tt * 5) : 0;
      const snow = T0 < 0 ? "#f1f5f9" : "#65a30d"; if (topM.userData.c !== snow) { topM.userData.c = snow; topM.color.copy(X.col(snow)); }
      setL(lbM, st.yr ? `${MN[st.yr.order[Math.min(st.yr.i, st.yr.order.length - 1)]]}: T = ${nfs(T0, 1)} °C, COP ${a.ok ? nf(a.cop, 2) : "—"}` : st.df > 0 ? "Гэсгээлт явагдаж байна (урвуу цикл)" : `T = ${nfs(T0, 0)} °C · COP ${a.ok ? nf(a.cop, 2) : "— (T < T_min)"}`);
      st.scrT += dt; const key = [T0, p.src, p.emit, p.phid, p.pnom, p.tg, p.nb, p.depth, p.tariff, p.coal].join("|"); if (st.scrT > 0.3 && key !== st.key) { st.scrT = 0; st.key = key; drawScr(); hScr.set(`${nf(a.tf, 0)}°C`); }
    },
    read() {
      const T0 = curT(), a = M.at(T0), cs = costs();
      return [["Гаднах T / дамжуулах T", `${nfs(T0, 1)} / ${nf(a.tf, 1)}`, "°C"], [isG() ? "Зондын давсны уусмал T" : "Ууршилтын T₀", nfs(isG() ? a.tb : a.te, 1), "°C"], ["COP (шууд)", a.ok ? nf(a.cop, 2) : "ажиллахгүй (T < T_min)"],
        ["Ачаалал / ДН чадал / нөөц", `${nf(a.load, 2)} / ${nf(a.cap, 2)} / ${nf(a.back, 2)}`, "кВт"], ["Бивалент цэг", Number.isFinite(M.biv) ? nf(M.biv, 1) : "—", "°C"], ["SCOP (улирлын)", nf(M.SCOP, 2)],
        ["Жилийн дулаан / цахилгаан", `${nf(cs.Q / 1000, 1)} / ${nf(cs.el / 1000, 1)}`, "МВт·ц"], ["Нөөц халаагуурын хувь", nf(M.tot.B / Math.max(1, M.tot.Q) * 100, 1), "%"],
        ["Зардал: ДН / нүүрс / цахилгаан", `${money(cs.cHP)} / ${money(cs.cCoal)} / ${money(cs.cEl)}`, "₮/жил"], ["CO₂: ДН / нүүрс", `${nf(cs.co2HP / 1000, 1)} / ${nf(cs.co2Coal / 1000, 1)}`, "т/жил"],
        ...(isG() ? [["Зондын урт / q′ (−25 °C)", `${nf(M.L, 0)} м / ${nf(M.qDes, 0)} Вт/м`]] : [])];
    },
    busy: () => !!st.yr,
    snap: () => ({ rec: st.rec }),
    load(s) { if (!s) return; st.rec = s.rec || 0; st.yr = null; X.act("year", { n: "Жилийн симуляц (9–5 сар)", icon: "play", on: false }); calc(); buildBores(); showSrc(); rad.visible = p.emit !== "ufh"; ufh.visible = p.emit === "ufh"; chartMode(); st.key = ""; drawScr(); },
    dispose() { bag.forEach((m) => m.dispose()); bag.length = 0; },
  };
  const _mH = new T.Matrix4();
  shadow(X.g); return I;
}

/* ======================= energy — градус-хоног, дулаалгын хувилбар ======================= */
const BLD = {
  brick: { n: "Тоосгон байшин (1985), 2 давхар, 160 м²", s: "тоосгон 1985", Uw: 1.10, Uwin: 2.8, Ur: 0.90, Uf: 0.60, ach: 0.7, lay: [["тоосго 380", 0.38, 0.56, "#b45a3c"]] },
  wood: { n: "Модон дүнзэн байшин (гэр хороолол), 160 м²", s: "модон дүнз", Uw: 0.85, Uwin: 2.9, Ur: 1.20, Uf: 1.00, ach: 1.0, lay: [["дүнз 150", 0.15, 0.15, "#a16207"]] },
  new: { n: "Шинэ байшин (БНбД 23-02-09-д нийцсэн), 160 м²", s: "шинэ норм", Uw: 0.30, Uwin: 1.6, Ur: 0.20, Uf: 0.30, ach: 0.5, lay: [["тоосго 250", 0.25, 0.56, "#b45a3c"], ["ЭПС 100", 0.10, 0.038, "#e2e8f0"]] },
};
const WINS = { keep: { n: "Одоогийн (хуучин модон хүрээ)", U: 0, c: 0 }, pvc2: { n: "PVC 2 давхар шил (U = 1.6)", U: 1.6, c: 380000 }, pvc3: { n: "PVC 3 давхар шил, low-e, аргон (U = 0.9)", U: 0.9, c: 520000 } };
const GEO = { Aw: 175.6, Awin: 24, Ad: 2, Ar: 80, Af: 80, V: 380, A: 160 };
const CLS = [["A", 50, "#15803d"], ["B", 90, "#4d7c0f"], ["C", 130, "#84cc16"], ["D", 180, "#eab308"], ["E", 240, "#f59e0b"], ["F", 320, "#ea580c"], ["G", 1e9, "#dc2626"]];
const hddM = (tb) => UBT.map((t, i) => MDAYS[i] * Math.max(0, tb - t));
const clsOf = (q) => CLS.find((c) => q <= c[1]) || CLS[6];
// P: {bld, eps, win, roof, floor, seal, hrv, tb, price, rate}
function enCalc(P, asBuilt) {
  const B = BLD[P.bld] || BLD.brick, G = GEO, eps = asBuilt ? 0 : P.eps, roof = asBuilt ? 0 : P.roof, flr = asBuilt ? 0 : P.floor, win = asBuilt ? "keep" : P.win, seal = !asBuilt && P.seal, hrv = !asBuilt && P.hrv;
  const Uw = 1 / (1 / B.Uw + eps / 1000 / 0.038), Uwin = WINS[win].U || B.Uwin, Ur = 1 / (1 / B.Ur + roof / 1000 / 0.040), Uf = 1 / (1 / B.Uf + flr / 1000 / 0.034);
  const nInf = seal ? 0.15 : B.ach, nMech = hrv ? 0.5 : 0, eta = 0.8, nEff = hrv ? nInf + nMech * (1 - eta) : Math.max(nInf, seal ? 0.35 : nInf), nAir = hrv ? nInf + nMech : nEff;
  const comp = [["Хана", Uw * G.Aw], ["Цонх, хаалга", Uwin * G.Awin + 2.0 * G.Ad], ["Дээвэр", Ur * G.Ar], ["Шал (×0.6)", Uf * G.Af * 0.6], ["Агааржуулалт", 0.34 * G.V * nEff], ["Дулааны гүүр", 0.05 * (G.Aw + G.Awin + G.Ar + G.Af)]];
  const H = comp.reduce((s, c) => s + c[1], 0), hm = hddM(P.tb), HDD = hm.reduce((s, v) => s + v, 0);
  const Q = H * HDD * 24 / 1000, q = Q / G.A, cl = clsOf(q);
  const cost = (eps > 0 ? (95000 + 600 * eps) * G.Aw : 0) + WINS[win].c * G.Awin + (roof > 0 ? (25000 + 180 * roof) * G.Ar : 0) + (flr > 0 ? (30000 + 400 * flr) * G.Af : 0) + (hrv ? 9e6 : 0) + (seal ? 1.5e6 : 0);
  return { B, Uw, Uwin, Ur, Uf, nInf, nEff, nAir, comp, H, HDD, hm, Q, q, cl, cost, phi: H * 59 / 1000, mon: hm.map((d) => H * d * 24 / 1000), eps, win, roof, flr, seal, hrv };
}
function econ(E0, E1, P) {
  const S = (E0.Q - E1.Q) * P.price, r = P.rate / 100, e = 0.04, cf = [[0, -E1.cost / 1e6]]; let npv = -E1.cost, disc = 0;
  for (let t = 1; t <= 25; t++) { const v = S * Math.pow((1 + e) / (1 + r), t); npv += v; disc += v; cf.push([t, +((-E1.cost + disc) / 1e6).toFixed(3)]); }
  const dpp = cf.find((c) => c[1] >= 0); return { S, npv, pay: S > 0 ? E1.cost / S : Infinity, dpp: dpp ? dpp[0] : Infinity, cf };
}
const irCol = (t) => { t = clamp(t, 0, 1); const r = clamp(1.5 - Math.abs(4 * t - 3), 0, 1), g = clamp(1.5 - Math.abs(4 * t - 2), 0, 1), b = clamp(1.5 - Math.abs(4 * t - 1), 0, 1); return `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`; };
function ENERGY(X) {
  const p = X.p, bag = [], keep = (m) => { bag.push(m); return m; };
  const steel = X.mat("#94a3b8", { m: 0.6, r: 0.35 }), dark = X.mat("#1f2937", { r: 0.5 });
  /* ---------- байшин ---------- */
  const HX = -3.75, HZ = -0.6, W = 6.5, D = 4.2, HH = 3.64, PY = 0.25;
  X.add(X.box(W + 0.3, PY, D + 0.3, "#9ca3af", { r: 0.8 }), HX, 0, HZ);
  const wallM = keep(own(X, "#b45a3c", { r: 0.85 })), roofM = keep(own(X, "#475569", { r: 0.7 })), winM = keep(own(X, "#1e3a5f", { r: 0.15, m: 0.3 })), frameM = keep(own(X, "#7c4a21", { r: 0.6 })), floorM = keep(own(X, "#9ca3af", { r: 0.8 }));
  const body = X.add(X.box(W, HH, D, wallM), HX, PY, HZ); X.tag(body, "Гадна хана (дулаалгыг гаднаас нь ETICS аргаар нэмнэ)");
  const plinth = X.add(X.box(W + 0.02, 0.06, D + 0.02, floorM), HX, PY - 0.05, HZ); X.tag(plinth, "Шал / подвалын таазны дулаалга");
  const wins = new T.Group(); X.add(wins, 0, 0, 0);
  const winAt = [];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const x = HX - W / 2 + 0.85 + i * 1.6, y = PY + 0.65 + r * 1.82; if (r === 0 && i === 2) continue; winAt.push([x, y, "f"]); }
  for (let r = 0; r < 2; r++) for (let i = 0; i < 2; i++) winAt.push([HZ - D / 2 + 1.1 + i * 2.0, PY + 0.65 + r * 1.82, "s"]);
  const winMs = [];
  function placeWins(e) {
    while (wins.children.length) { const c = wins.children[0]; wins.remove(c); c.geometry?.dispose?.(); } winMs.length = 0;
    for (const [a, y, f] of winAt) { const fr = new T.Mesh(new T.PlaneGeometry(0.86, 0.96), frameM), gl = new T.Mesh(new T.PlaneGeometry(0.7, 0.8), winM); wins.add(fr, gl);
      if (f === "f") { fr.position.set(a, y + 0.42, HZ + D / 2 + e + 0.006); gl.position.set(a, y + 0.42, HZ + D / 2 + e + 0.012); }
      else { fr.rotation.y = gl.rotation.y = Math.PI / 2; fr.position.set(HX + W / 2 + e + 0.006, y + 0.42, a); gl.position.set(HX + W / 2 + e + 0.012, y + 0.42, a); }
      X.tag(gl, "Цонх (24 м², шалны 15 %)"); }
    const dr = new T.Mesh(new T.PlaneGeometry(0.75, 1.45), drM); dr.position.set(HX - W / 2 + 0.85 + 2 * 1.6, PY + 0.73, HZ + D / 2 + e + 0.008); wins.add(dr); X.tag(dr, "Гадна хаалга (U ≈ 2.0)");
  }
  const drM = own(X, "#78350f", { r: 0.6 });
  // дээвэр
  const a = 0.55, hd = D / 2 + 0.25, rise = (D / 2) * Math.tan(a), rlen = hd / Math.cos(a) + 0.05, RY = PY + HH;
  for (const s of [1, -1]) { const r = X.box(W + 0.6, 0.12, rlen, roofM); X.add(r, HX, RY + rise / 2 - 0.12, HZ + s * hd / 2); r.rotation.x = s * a; X.tag(r, "Дээвэр / мансардын таазны дулаалга (эрдэс хөвөн)"); }
  { const sh = new T.Shape(); sh.moveTo(-D / 2, 0); sh.lineTo(D / 2, 0); sh.lineTo(0, rise); sh.lineTo(-D / 2, 0);
    for (const x of [HX - W / 2, HX + W / 2 - 0.05]) { const gm = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }), wallM); X.add(gm, x, RY, HZ); gm.rotation.y = Math.PI / 2; } }
  X.add(X.box(0.5, 1.4, 0.5, "#7f1d1d", { r: 0.8 }), HX - 1.8, RY + 0.3, HZ - 0.9);
  const hrvG = new T.Group(); X.add(hrvG, HX + W / 2, PY + 3.1, HZ - 1.2);
  for (const z of [-0.35, 0.35]) { const gr = X.cyl(0.16, 0.16, 0.12, z < 0 ? "#2563eb" : "#dc2626"); gr.rotation.z = -Math.PI / 2; gr.position.set(0.02, 0, z); hrvG.add(gr); }
  X.tag(hrvG, "Дулаан эргүүлэн ашиглах агааржуулалт (HRV, η ≈ 80 %): цэвэр/бохир агаарын сараалж");
  // дулааны алдагдлын сум
  const arM = keep(own(X, "#ef4444", { r: 0.4, e: "#7f1d1d", ei: 0.4 })), arV = keep(own(X, "#7c3aed", { r: 0.4, e: "#4c1d95", ei: 0.4 }));
  const arrows = [[HX - 2.4, PY + 1.55, HZ + D / 2 + 0.2, 0, 0, 1], [HX + 1.6, PY + 2.85, HZ + D / 2 + 0.2, 0, 0, 1], [HX + 1.2, RY + rise + 0.15, HZ, 0, 1, 0], [HX + W / 2 + 0.2, PY + 0.25, HZ + 0.9, 1, -0.25, 0], [HX + W / 2 + 0.45, PY + 3.1, HZ - 1.55, 1, 0.6, 0]].map(([x, y, z, dx, dy, dz], i) => {
    const g = new T.Group(); X.add(g, x, y, z); const s = X.cyl(0.07, 0.07, 0.75, i === 4 ? arV : arM, { seg: 10 }); g.add(s); const h = new T.Mesh(new T.ConeGeometry(0.17, 0.3, 14), i === 4 ? arV : arM); h.position.y = 0.9; g.add(h);
    _d.set(dx, dy, dz).normalize(); g.quaternion.setFromUnitVectors(UP, _d); return g; });
  X.tag(arrows[0], "Дулааны алдагдал — хана"); X.tag(arrows[1], "Дулааны алдагдал — цонх"); X.tag(arrows[2], "Дулааны алдагдал — дээвэр"); X.tag(arrows[3], "Дулааны алдагдал — шал"); X.tag(arrows[4], "Агааржуулалтын алдагдал");
  /* ---------- энергийн гэрчилгээ ---------- */
  X.add(X.box(0.12, 4.3, 0.12, steel), 1.9, 0, -1.9);
  X.add(X.rbox(2.9, 3.8, 0.1, 0.05, "#f8fafc"), 1.9, 0.9, -1.82);
  const lab = panelCv(X, 2.7, 3.6, 540); keep(lab.tex); X.add(lab.mesh, 1.9, 2.8, -1.76); X.tag(lab.mesh, "Барилгын энергийн гэрчилгээ (A–G, халаалтын хувийн хэрэгцээгээр; ангийн хязгаар нь сургалтын хуваарь, албан ёсны норм биш)");
  /* ---------- ханын зүсэлт ба температурын профиль ---------- */
  for (const x of [3.95, 7.25]) X.add(X.box(0.1, 4.7, 0.1, steel), x, 0, -2.3);
  X.add(X.rbox(3.6, 2.7, 0.1, 0.05, "#111827"), 5.6, 1.95, -2.25);
  const prof = panelCv(X, 3.45, 2.55, 720); keep(prof.tex); X.add(prof.mesh, 5.6, 3.3, -2.19); X.tag(prof.mesh, "Ханын зүсэлт: температурын профиль, шүүдэр цэг, дотор гадаргуугийн T");
  const spec = new T.Group(); X.add(spec, 4.55, 0, 0.7); X.tag(spec, "Ханын дээж (зузааныг 4× томруулсан): шавар, үндсэн хана, ЭПС, гадна шавар");
  const sCache = {}, keepS = (c) => sCache[c] || (sCache[c] = keep(own(X, c, { r: 0.85 }))), specM = [keep(own(X, "#f5f5f4", { r: 0.9 })), keep(own(X, "#b45a3c", { r: 0.85 })), keep(own(X, "#f8fafc", { r: 0.95 })), keep(own(X, "#e7dcc8", { r: 0.8 }))];
  function buildSpec() {
    while (spec.children.length) { const c = spec.children[0]; spec.remove(c); c.geometry?.dispose?.(); }
    const B = BLD[p.bld] || BLD.brick, L = [[0.02, specM[0]], ...B.lay.map((l) => [l[1], keepS(l[3])]), [p.eps / 1000, specM[2]], [0.01, specM[3]]];
    let x = 0; for (const [d, m] of L) { if (d <= 0) continue; const w = d * 4, b = X.box(w, 1.7, 1.1, m); b.position.set(x + w / 2, 0, 0); spec.add(b); x += w; }
    shadow(spec);
  }
  /* ---------- шошго ---------- */
  X.label("Байшин 10 × 8 м, 2 давхар", [HX, RY + rise + 0.9, HZ]); X.label("Энергийн анги", [1.9, 4.95, -1.8]);
  const lbS = X.label("", [5.6, 2.0, 0.9]);

  /* ======= төлөв ======= */
  const st = { ir: false, rec: 0, key: "" };
  let E0 = null, E1 = null, EC = null, rnd = rng(88);
  const Pm = () => ({ bld: p.bld, eps: +p.eps, win: p.win, roof: +p.roof, floor: +p.floor, seal: !!p.seal, hrv: !!p.hrv, tb: +p.tb, price: +p.price, rate: +p.rate });
  function calc() { E0 = enCalc(Pm(), true); E1 = enCalc(Pm(), false); EC = econ(E0, E1, Pm()); }
  function paint() {
    const e = E1.eps > 0 ? 0.03 + E1.eps / 1000 * 0.5 : 0;
    body.scale.set((W + 2 * e) / W, 1, (D + 2 * e) / D);
    placeWins(e); hrvG.visible = E1.hrv; hrvG.position.x = HX + W / 2 + e;
    const col = (m, c) => { if (m.userData.c !== c) { m.userData.c = c; m.color.set(c).convertSRGBToLinear(); } };
    if (st.ir) { const q = (U) => irCol(U * 59 / 170); col(wallM, q(E1.Uw)); col(winM, q(E1.Uwin)); col(frameM, q(E1.Uwin * 0.9)); col(roofM, q(E1.Ur)); col(floorM, q(E1.Uf)); col(drM, q(2.0)); }
    else { col(wallM, E1.eps > 0 ? "#e7dcc8" : p.bld === "wood" ? "#a16207" : "#b45a3c"); col(winM, E1.win === "keep" ? "#1e3a5f" : "#1d4ed8"); col(frameM, E1.win === "keep" ? "#7c4a21" : "#f8fafc"); col(roofM, "#475569"); col(floorM, "#9ca3af"); col(drM, "#78350f"); }
    const tot = E1.H, idx = [0, 1, 2, 3, 4]; idx.forEach((i) => { const sh = E1.comp[i][1] / tot; arrows[i].scale.set(0.6 + sh * 1.6, 0.35 + sh * 3.2, 0.6 + sh * 1.6); });
    buildSpec(); shadow(wins);
  }
  function drawLab() {
    const c = lab.c, Wc = lab.W, Hc = lab.H; c.fillStyle = "#ffffff"; c.fillRect(0, 0, Wc, Hc);
    txt(c, "Энергийн гэрчилгээ", 24, 34, { f: F(32, 800) }); txt(c, "халаалтын хэрэгцээ, кВт·ц/м²·жил · сургалтын хуваарь", 24, 70, { f: F(19, 600), c: "#475569" });
    CLS.forEach(([n, lim, cc], i) => { const y = 96 + i * 62, w = 170 + i * 36, prev = i ? CLS[i - 1][1] : 0; c.fillStyle = cc; c.beginPath(); c.moveTo(24, y); c.lineTo(24 + w, y); c.lineTo(24 + w + 22, y + 26); c.lineTo(24 + w, y + 52); c.lineTo(24, y + 52); c.fill();
      txt(c, n, 40, y + 27, { f: F(34, 800), c: "#fff" }); txt(c, i === 6 ? `> ${prev}` : `${prev}–${lim}`, 24 + w - 10, y + 27, { f: F(20, 700), c: "#fff", a: "right" }); });
    const mk = (E, lbl, x) => { const i = CLS.indexOf(E.cl), y = 96 + i * 62; c.fillStyle = "#111827"; c.beginPath(); c.moveTo(x, y + 26); c.lineTo(x + 26, y); c.lineTo(x + 110, y); c.lineTo(x + 110, y + 52); c.lineTo(x + 26, y + 52); c.fill();
      txt(c, `${E.cl[0]} ${nf(E.q, 0)}`, x + 68, y + 20, { f: F(22, 800), c: "#fff", a: "center" }); txt(c, lbl, x + 68, y + 42, { f: F(15, 700), c: "#cbd5e1", a: "center" }); };
    mk(E0, "өмнө", Wc - 250); mk(E1, "дараа", Wc - 128);
    const y0 = 96 + 7 * 62 + 18; txt(c, `HDD₁₈ (УБ) = ${nf(E1.HDD, 0)} K·хоног`, 24, y0, { f: F(22, 700) }); txt(c, `H = ${nf(E0.H, 0)} → ${nf(E1.H, 0)} Вт/К`, 24, y0 + 34, { f: F(22, 700) });
    txt(c, `Q = ${nf(E0.Q / 1000, 1)} → ${nf(E1.Q / 1000, 1)} МВт·ц/жил`, 24, y0 + 68, { f: F(22, 700) }); txt(c, `Φ(−39 °C) = ${nf(E0.phi, 1)} → ${nf(E1.phi, 1)} кВт`, 24, y0 + 102, { f: F(22, 700) });
    lab.refresh();
  }
  function drawProf() {
    const c = prof.c, Wc = prof.W, Hc = prof.H, B = E1.B, eps = E1.eps / 1000;
    const Ls = [["шавар", 0.02, 0.87, "#e7e5e4"], ...B.lay, ["ЭПС +" + E1.eps, eps, 0.038, "#f1f5f9"], ["шавар", 0.01, 0.87, "#d6c7ae"]].filter((l) => l[1] > 0);
    const Ti = 20, Te = -39, Rsi = 0.13, Rse = 0.04, Rt = Rsi + Rse + Ls.reduce((s, l) => s + l[1] / l[2], 0), q = (Ti - Te) / Rt;
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, Wc, Hc); txt(c, `Ханын зүсэлт · U = ${nf(1 / Rt, 3)} Вт/м²К · q = ${nf(q, 1)} Вт/м² (T_г = −39 °C)`, 16, 26, { f: F(21, 800), c: "#e2e8f0" });
    const X0 = 80, X1 = Wc - 80, Y0 = 56, Y1 = Hc - 50, dt = Ls.reduce((s, l) => s + l[1], 0), sx = (d) => X0 + d / dt * (X1 - X0), sy = (t) => Y1 - (t + 45) / 70 * (Y1 - Y0);
    let d = 0; const pts = [[X0 - 60, sy(Ti)], [X0, sy(Ti - q * Rsi)]]; let T0 = Ti - q * Rsi;
    for (const [n, th, lam, cc] of Ls) { c.fillStyle = cc; c.fillRect(sx(d), Y0, sx(d + th) - sx(d), Y1 - Y0); txt(c, n, (sx(d) + sx(d + th)) / 2, Y1 + 18, { f: F(16, 700), c: "#cbd5e1", a: "center" }); d += th; T0 -= q * th / lam; pts.push([sx(d), sy(T0)]); }
    pts.push([X1 + 60, sy(Te)]);
    const Tdw = 6.0; c.setLineDash([8, 6]); c.strokeStyle = "#38bdf8"; c.lineWidth = 2; c.beginPath(); c.moveTo(X0 - 60, sy(Tdw)); c.lineTo(X1 + 60, sy(Tdw)); c.stroke(); c.setLineDash([]);
    txt(c, "шүүдэр цэг 6 °C (20 °C, 40 %)", X1 + 56, sy(Tdw) - 12, { f: F(15, 700), c: "#38bdf8", a: "right", halo: "#0b1020" });
    c.strokeStyle = "#f43f5e"; c.lineWidth = 4; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
    const tsi = Ti - q * Rsi, fR = (tsi - Te) / (Ti - Te);
    txt(c, `θ_si = ${nf(tsi, 1)} °C`, X0 + 6, sy(tsi) - 14, { f: F(18, 800), c: tsi < 12.6 ? "#fca5a5" : "#86efac", halo: "#0b1020" }); txt(c, "20 °C", 8, sy(Ti), { f: F(16, 700), c: "#e2e8f0" }); txt(c, "−39 °C", Wc - 8, sy(Te) - 14, { f: F(16, 700), c: "#e2e8f0", a: "right" });
    txt(c, `f_Rsi = ${nf(fR, 3)} ${fR < 0.7 ? "< 0.70 — хөгц үүсэх эрсдэлтэй" : "≥ 0.70 — хөгцний эрсдэлгүй"}`, Wc - 16, Hc - 16, { f: F(17, 700), c: fR < 0.7 ? "#fca5a5" : "#86efac", a: "right" });
    prof.refresh();
  }
  function chartMode() {
    if (p.chart === "month") X.chartCfg({ x: "Сар", y: "Халаалтын эрчим хүч, МВт·ц", type: "both", xr: [1, 12], yr: undefined, series: [{ n: "одоогийн байдал", c: "#dc2626" }, { n: "дулаалгын дараа", c: "#16a34a" }, { n: "HDD/100, K·хоног", c: "#94a3b8" }], lines: [] });
    else if (p.chart === "npv") X.chartCfg({ x: "Жил", y: "Хуримтлагдсан дискаунт мөнгөн урсгал, сая ₮", type: "line", xr: [0, 25], yr: undefined, series: [{ n: "NPV(t)", c: "#2563eb" }], lines: [{ y: 0, n: "нөхөгдөх", c: "#16a34a" }] });
    else X.chartCfg({ x: "", y: "Дулаан алдагдлын коэффициент H, Вт/К", type: "line", xr: undefined, yr: undefined, series: [{ n: "" }], lines: [] });
    redraw();
  }
  const BC = ["#b45a3c", "#1d4ed8", "#475569", "#9ca3af", "#7c3aed", "#f59e0b"];
  function redraw() {
    if (p.chart === "month") { X.plotSet(0, E0.mon.map((v, i) => [i + 1, +(v / 1000).toFixed(3)])); X.plotSet(1, E1.mon.map((v, i) => [i + 1, +(v / 1000).toFixed(3)])); X.plotSet(2, E1.hm.map((v, i) => [i + 1, +(v / 100).toFixed(2)])); }
    else if (p.chart === "npv") X.plotSet(0, EC.cf);
    else X.bars(E1.comp.map(([n, v], i) => [n, +v.toFixed(1), BC[i]]));
  }
  function refresh() { calc(); paint(); drawLab(); drawProf(); chartMode(); setL(lbS, `U_хана = ${nf(E1.Uw, 3)} Вт/м²К · ЭПС ${p.eps} мм`); }
  function variant() { const s = []; if (E1.eps) s.push(`ЭПС ${E1.eps}`); if (E1.win !== "keep") s.push(E1.win === "pvc3" ? "3×шил" : "2×шил"); if (E1.roof) s.push(`дээвэр ${E1.roof}`); if (E1.flr) s.push(`шал ${E1.flr}`); if (E1.seal) s.push("битүүмж"); if (E1.hrv) s.push("HRV"); return s.length ? s.join(" + ") : "одоогийн байдал"; }
  function record() {
    const e = () => 1 + gss(rnd) * 0.003;
    X.row([variant(), nf(E1.H * e(), 0), nf(E1.Q / 1000 * e(), 1), nf(E1.q, 0), E1.cl[0], money(E1.cost), money(EC.S), Number.isFinite(EC.pay) ? nf(EC.pay, 1) : "∞", money(EC.npv)]);
    st.rec++; X.step(1); if (E1.eps) X.step(2); if (E1.win !== "keep" || E1.roof || E1.flr) X.step(3); if (E1.hrv || E1.seal) X.step(4); if (E1.cost > 0) X.step(5);
    if (st.rec >= 2 && E1.cost > 0) { X.step(6);
      X.result(`<b>${variant()}</b>: H ${nf(E0.H, 0)} → ${nf(E1.H, 0)} Вт/К, жилийн халаалт ${nf(E0.Q / 1000, 1)} → ${nf(E1.Q / 1000, 1)} МВт·ц (−${nf((1 - E1.Q / E0.Q) * 100, 0)} %), анги <b>${E0.cl[0]} → ${E1.cl[0]}</b>. Хөрөнгө ${money(E1.cost)}₮, жилийн хэмнэлт ${money(EC.S)}₮, энгийн нөхөх хугацаа ${Number.isFinite(EC.pay) ? nf(EC.pay, 1) + " жил" : "∞"}, дискаунттай ${Number.isFinite(EC.dpp) ? EC.dpp + " жил" : "&gt; 25 жил"}, NPV(25 жил, ${p.rate} %) = ${money(EC.npv)}₮. ${EC.npv > 0 ? "Хувилбар эдийн засгийн хувьд үр ашигтай." : "NPV сөрөг — багцыг хямдруулах эсвэл үнэтэй арга хэмжээг (жишээ нь HRV) хасах."} Тооцооны дулааны ачаалал ${nf(E0.phi, 1)} → ${nf(E1.phi, 1)} кВт — халаалтын тоноглолыг багасгах боломжтой.`); }
  }
  const BEST = { eps: 150, win: "pvc3", roof: 250, floor: 80, seal: true, hrv: true }, NONE = { eps: 0, win: "keep", roof: 0, floor: 0, seal: false, hrv: false };
  function setAll(o) { for (const k in o) X.setParam(k, o[k]); refresh(); }
  const I = {
    title: "Градус-хоног ба барилгын дулаалга: жилийн халаалтын эрчим хүч, хэмнэлт, нөхөх хугацаа, NPV",
    goal: "Улаанбаатарын <b>халаалтын градус-хоног</b> (HDD, суурь 18 °C)-ийг сарын температураас тооцож, байшингийн дулаан алдагдлын коэффициент <b>H = ΣU·A + 0.34·n·V</b>, жилийн хэрэгцээ <b>Q = H·HDD·24</b>-ийг олно; ханын ЭПС, цонх, дээвэр, шалны дулаалга, битүүмжлэл, дулаан эргүүлэх агааржуулалт (HRV)-ын хувилбарын хэмнэлт, нөхөх хугацаа, NPV, энергийн ангийг харьцуулна.",
    kit: ["2 давхар байшингийн загвар (10 × 8 м, 160 м², V = 380 м³)", "Дулаан зургийн камер (IR харагдац)", "Ханын дээж ба температурын профиль", "Энергийн гэрчилгээний самбар (A–G)", "УБ-ын сарын дундаж температур, HDD", "Дулаалгын материалын үнэ (ЭПС, эрдэс хөвөн, XPS, PVC цонх, HRV)"],
    theory: `<p><b>Градус-хоног:</b> HDD = Σ<sub>сар</sub> N<sub>хоног</sub>·max(0, T<sub>суурь</sub> − T<sub>сар</sub>). УБ-д суурь 18 °C-д ≈ 6 600 K·хоног (Москва ≈ 4 600, Берлин ≈ 3 100). Суурь температур 20 °C-аас бага байгаа нь дотоод ба нарны дулааны олзыг тооцсон хэрэг.</p>
<p><b>Дулаан алдагдал:</b> H = Σ U<sub>i</sub>·A<sub>i</sub> + b<sub>шал</sub>·U<sub>шал</sub>·A<sub>шал</sub> + ΔU<sub>гүүр</sub>·ΣA + 0.34·n·V (Вт/К); HRV-тэй үед n<sub>эфф</sub> = n<sub>нэвч</sub> + n<sub>мех</sub>(1 − η). Нэмэлт дулаалгатай U = 1/(1/U₀ + δ/λ): ЭПС λ = 0.038, эрдэс хөвөн 0.040, XPS 0.034 Вт/м·К.</p>
<p><b>Жилийн хэрэгцээ</b> Q = H·HDD·24/1000 кВт·ц; хувийн хэрэгцээ q = Q/A<sub>шал</sub> → анги (A ≤ 50 … G &gt; 320 кВт·ц/м²·жил — сургалтын хуваарь). Тооцооны ачаалал Φ = H·(20 − (−39)).</p>
<p><b>Эдийн засаг:</b> жилийн хэмнэлт S = ΔQ·үнэ, энгийн нөхөх хугацаа C/S; NPV = −C + Σ<sub>t=1..25</sub> S·(1 + e)<sup>t</sup>/(1 + r)<sup>t</sup>, e = 4 % (эрчим хүчний үнийн өсөлт).</p>
<p><b>Чийг, хөгц:</b> дотор гадаргуугийн T θ<sub>si</sub> = T<sub>д</sub> − q·R<sub>si</sub>; f<sub>Rsi</sub> = (θ<sub>si</sub> − T<sub>г</sub>)/(T<sub>д</sub> − T<sub>г</sub>) ≥ 0.70 (ISO 13788). Битүүмжилсэн ч агааржуулалтгүй байшинд n &lt; 0.5 1/ц болж CO₂, чийг өснө — HRV шаардлагатай. Норм: БНбД 23-02-09 «Барилгын дулааны хамгаалалт».</p>`,
    safety: "ЭПС-ийг гаднаас нь ETICS системээр (галын хаалт — эрдэс хөвөнгийн тууз) суурилуулна; өндөр барилгад шатамхай бус дулаалга шаардлагатай. Шат, тавцан дээр хамгаалалтын бүс. Хуучин байшинд дулаалга хийхээс өмнө чийг, хөгцийг шалгана; битүүмжилсэн бол агааржуулалтыг заавал шийднэ (CO₂, нүүрсний утаа — CO хордлого!).",
    steps: ["Барилгын төрлийг сонгож, HDD (суурь 18 °C)-ийг сарын температураас тооцно (уншилт).", "Одоогийн байдлын H, Q, ангийг «Хувилбарыг бүртгэх»-ээр бүртгэнэ.", "Ханын ЭПС дулаалгыг нэмж U, θ_si, хэмнэлтийг харна.", "Цонх, дээвэр, шалны хувилбарыг нэмнэ.", "Битүүмжлэл ба HRV-ийн агааржуулалтын алдагдлын нөлөөг тооцно.", "Зардал, нөхөх хугацаа, NPV-г («NPV» график) үнэлнэ.", "Энергийн ангийн өөрчлөлтөөр дүгнэлт гаргана."],
    params: [
      { k: "bld", n: "Барилга", opts: Object.entries(BLD).map(([k, v]) => [k, v.n]), v: "brick" },
      { k: "eps", n: "Ханын ЭПС дулаалга (ETICS)", u: "мм", min: 0, max: 250, step: 10, v: 0 },
      { k: "win", n: "Цонх", opts: Object.entries(WINS).map(([k, v]) => [k, v.n]), v: "keep" },
      { k: "roof", n: "Мансардын эрдэс хөвөн (нэмэлт)", u: "мм", min: 0, max: 300, step: 25, v: 0 },
      { k: "floor", n: "Шал/подвалын таазны XPS", u: "мм", min: 0, max: 120, step: 20, v: 0 },
      { k: "seal", n: "Агаар нэвчилтийг битүүмжлэх (n → 0.15 1/ц)", bool: true, v: false },
      { k: "hrv", n: "Дулаан эргүүлэх агааржуулалт HRV (η = 80 %)", bool: true, v: false },
      { k: "tb", n: "HDD-ийн суурь температур", u: "°C", min: 12, max: 20, step: 1, v: 18 },
      { k: "price", n: "Дулааны эрчим хүчний үнэ", u: "₮/кВт·ц", min: 40, max: 300, step: 10, v: 120 },
      { k: "rate", n: "Дискаунтын хүү", u: "%", min: 3, max: 15, step: 1, v: 8 },
      { k: "chart", n: "График", opts: [["loss", "H-ийн бүрэлдэхүүн"], ["month", "Сарын эрчим хүч"], ["npv", "NPV — жилээр"]], v: "loss" },
    ],
    actions: [{ k: "rec", n: "Хувилбарыг бүртгэх", icon: "rec", pri: true }, { k: "ir", n: "Дулааны камер", icon: "eye" }, { k: "best", n: "Иж бүрэн багц", icon: "zap" }, { k: "base", n: "Одоогийн байдал", icon: "reset" }],
    chart: { x: "", y: "Дулаан алдагдлын коэффициент H, Вт/К", type: "line", series: [{ n: "" }] },
    cols: ["Хувилбар", "H, Вт/К", "Q, МВт·ц", "q, кВт·ц/м²", "Анги", "Хөрөнгө, ₮", "Хэмнэлт, ₮/жил", "Нөхөх, жил", "NPV, ₮"],
    view: { pos: [0.3, 7.6, 18.4], target: [0.1, 2.3, -0.6] },
    reset() { st.ir = false; st.rec = 0; rnd = rng(88); X.act("ir", { n: "Дулааны камер", on: false }); refresh(); X.result(null); X.step(0); },
    onParam(k) { if (k === "chart") { chartMode(); return; } refresh(); },
    onAction(k) {
      if (k === "rec") return record();
      if (k === "ir") { st.ir = !st.ir; X.act("ir", { n: st.ir ? "Энгийн харагдац" : "Дулааны камер", on: st.ir }); paint(); if (st.ir) X.note("Дулааны зураг: −39 °C-д гадаргуугийн дулааны урсгал q = U·ΔT (цэнхэр — бага, ногоон/шар — дунд, улаан — их)"); return; }
      if (k === "best") { setAll(BEST); X.note("Иж бүрэн багц: ЭПС 150, 3 давхар шил, дээвэр 250, шал 80 мм, битүүмжлэл + HRV"); return; }
      if (k === "base") { setAll(NONE); return; }
    },
    tick(dt, tt) { arrows.forEach((g, i) => { g.children[1].position.y = 0.9 + 0.06 * Math.sin(tt * 3 + i); }); },
    read() {
      const ti = 20 - 59 * 0.13 * E1.Uw;
      return [["HDD (суурь " + p.tb + " °C), УБ", nf(E1.HDD, 0), "K·хоног"], ["U: хана / цонх / дээвэр / шал", `${nf(E1.Uw, 2)} / ${nf(E1.Uwin, 2)} / ${nf(E1.Ur, 2)} / ${nf(E1.Uf, 2)}`, "Вт/м²К"],
        ["Агаар солилцоо n (эфф.)", `${nf(E1.nAir, 2)} (${nf(E1.nEff, 2)})`, "1/ц"], ["H (өмнө → дараа)", `${nf(E0.H, 0)} → ${nf(E1.H, 0)}`, "Вт/К"], ["Жилийн халаалт Q", `${nf(E0.Q / 1000, 1)} → ${nf(E1.Q / 1000, 1)}`, "МВт·ц"],
        ["Хувийн хэрэгцээ / анги", `${nf(E0.q, 0)} (${E0.cl[0]}) → ${nf(E1.q, 0)} (${E1.cl[0]})`, "кВт·ц/м²"], ["Тооцооны ачаалал Φ(−39 °C)", `${nf(E0.phi, 1)} → ${nf(E1.phi, 1)}`, "кВт"], ["Ханын дотор гадаргуу θ_si", nf(ti, 1), "°C"],
        ["Хөрөнгө / жилийн хэмнэлт", `${money(E1.cost)} / ${money(EC.S)}`, "₮"], ["Нөхөх хугацаа (энгийн / дискаунт)", `${Number.isFinite(EC.pay) ? nf(EC.pay, 1) : "∞"} / ${Number.isFinite(EC.dpp) ? EC.dpp : "> 25"}`, "жил"], ["NPV (25 жил)", money(EC.npv), "₮"],
        ...(E1.seal && !E1.hrv ? [["⚠ Агааржуулалт", "n < 0.5 1/ц — CO₂, чийг өснө"]] : [])];
    },
    busy: () => false,
    snap: () => ({ ir: st.ir, rec: st.rec }),
    load(s) { if (!s) return; st.ir = !!s.ir; st.rec = s.rec || 0; X.act("ir", { n: st.ir ? "Энгийн харагдац" : "Дулааны камер", on: st.ir }); refresh(); },
    dispose() { bag.forEach((m) => m.dispose()); bag.length = 0; drM.dispose(); },
  };
  shadow(X.g); return I;
}

/* ======================= ctrl — AHU-ийн PID удирдлага ======================= */
// PID (ISA зэрэгцээ хэлбэр): u = Kp·[e + (1/Ti)∫e dt − Td·dPV/dt]; интеграл хавчих anti-windup, D — хэмжилтээр, шүүлттэй
function pidNew(lo, hi) { return { i: 0, df: 0, pv0: NaN, u: 0, lo, hi }; }
function pidRun(c, kp, ti, td, sp, pv, dt) {
  const e = sp - pv, P = kp * e;
  if (!Number.isFinite(c.pv0)) c.pv0 = pv;
  const raw = td > 0 ? -kp * td * (pv - c.pv0) / dt : 0; c.pv0 = pv; c.df += (raw - c.df) * dt / (td / 8 + dt);
  const uu = P + c.i + c.df;
  if (ti > 0 && !((uu >= c.hi && e > 0) || (uu <= c.lo && e < 0))) c.i += kp * e * dt / ti;
  c.i = clamp(c.i, c.lo, c.hi); c.u = clamp(P + c.i + c.df, c.lo, c.hi); return c.u;
}
// AHU-ийн объект: холих, шүүлтүүр, халаах/хөргөх калорифер (тэнцүү хувийн хавхлага R = 30), VFD сэнс, VAV сүлжээ
const AHU = { a: 1200, b: 40, kc: 28, kf0: 12, Tw: 70, Tchw: 7, Q0: 3, fmin: 0.2, NB: 50 };
// тэнцүү хувийн шинж чанар (R = 30), 3 %-иас доош шугаман (хавхлагын хаалтын бүс)
const eqp = (v) => v <= 0 ? 0 : v < 3 ? v / 3 * Math.pow(30, 3 / 100 - 1) : Math.pow(30, v / 100 - 1);
function ahuNew() { return { t: 0, f: AHU.fmin, vh: 30, vc: 0, N: 35, Q: 2, P: 250, Pm: 250, Thc: 15, Tcc: 15, Ts: 18, Tsm: 18, frost: 0, alarm: false, buf: new Float32Array(AHU.NB), bi: 0, dpf: 0, fanDp: 0, cT: pidNew(-100, 100), cP: pidNew(0, 100), uT: 0, uP: 50, ret: 22, mix: 10 }; }
function ahuStep(S, P, dt, nz) {
  const occ = P.occ / 100, Tret = 21 + 2 * occ, th = 0.25 + 0.75 * occ, fmin = 0.3 + 0.4 * occ; S.fmin = fmin;
  // удирдлага
  const uT = pidRun(S.cT, P.kpT, P.tiT, P.tdT, P.spT, S.Tsm, dt), uP = pidRun(S.cP, P.kpP, P.tiP, P.tdP, P.spP, S.Pm, dt); S.uT = uT; S.uP = uP;
  let fC, vhC, vcC, NC;
  if (S.alarm) { fC = 0; vhC = 100; vcC = 0; NC = 0; }
  else { vhC = Math.max(0, uT); const econ = P.tout < P.spT - 2; fC = fmin + (econ ? (1 - fmin) * clamp(-uT / 100, 0, 1) : 0); vcC = econ ? 0 : clamp(-uT, 0, 100); NC = 10 + 40 * uP / 100; }
  S.vh += clamp(vhC - S.vh, -dt * 100 / 30, dt * 100 / 30); S.vc += clamp(vcC - S.vc, -dt * 100 / 30, dt * 100 / 30); S.f += clamp(fC - S.f, -dt / 30, dt / 30); S.N += clamp(NC - S.N, -dt * 5, dt * 5);
  // агаарын урсгал, даралт
  const kf = AHU.kf0 * (1 + 2.5 * P.filt / 100), kdn = 40 / (th * th), kup = kf + AHU.kc;
  S.Q = Math.max(0, S.N / 50) * Math.sqrt(AHU.a / (AHU.b + kup + kdn)); const Pt = kdn * S.Q * S.Q; S.P = Pt; S.Pm += (Pt - S.Pm) * Math.min(1, dt / 1.0); S.dpf = kf * S.Q * S.Q; S.fanDp = (kup + kdn) * S.Q * S.Q;
  // дулаан
  const Tm = S.f * P.tout + (1 - S.f) * Tret; S.mix = Tm; S.ret = Tret; const r = Math.max(0.05, S.Q / AHU.Q0);
  const ph = P.pump ? 0 : eqp(S.vh), eh = Math.min(0.95, 0.8 * (1 - Math.exp(-3.5 * ph)) / (1 - Math.exp(-3.5)) * Math.pow(r, -0.3));
  const tgt = S.Q < 0.1 ? (ph > 0 ? 40 : (P.tout + 15) / 2) : Tm + eh * (AHU.Tw - Tm);
  S.buf[S.bi] = tgt; S.bi = (S.bi + 1) % AHU.NB; const del = S.buf[S.bi]; // ≈ 5 с цэвэр саатал (dt = 0.1)
  S.Thc += (del - S.Thc) * Math.min(1, dt / 20);
  const pc = eqp(S.vc), ec = 0.7 * (1 - Math.exp(-3 * pc)) / (1 - Math.exp(-3));
  const tc = S.Thc > AHU.Tchw ? S.Thc - ec * (S.Thc - AHU.Tchw) : S.Thc; S.Tcc += (tc - S.Tcc) * Math.min(1, dt / 15);
  S.Ts = S.Tcc + (S.Q > 0.1 ? S.fanDp / 1000 * 1.2 : 0); S.Tsm += (S.Ts - S.Tsm) * Math.min(1, dt / 4); if (nz) S.Tsm += nz * 0.004;
  // хөлдөлтийн хамгаалалт (калориферын гаралт < 5 °C, 3 с)
  if (!S.alarm && S.Q > 0.1 && S.Thc < 5) { S.frost += dt; if (S.frost > 3) S.alarm = true; } else if (!S.alarm) S.frost = 0;
  S.t += dt;
}
function CTRL(X) {
  const p = X.p, bag = [], keep = (m) => { bag.push(m); return m; };
  const galv = X.mat("#b6bec9", { m: 0.65, r: 0.35 }), frameM = X.mat("#64748b", { m: 0.4, r: 0.45 }), dark = X.mat("#1f2937", { r: 0.5 }), brass = X.mat("#b8862b", { m: 0.7, r: 0.35 });
  /* ---------- AHU-ийн их бие ---------- */
  const AX0 = -7.2, AX1 = 1.2, AY0 = 0.3, AY1 = 2.9, AZ0 = -2.6, AZ1 = -0.2, AZ = (AZ0 + AZ1) / 2, AH = AY1 - AY0, AD = AZ1 - AZ0;
  X.add(X.box(AX1 - AX0 + 0.2, AY0, AD + 0.1, "#334155", { m: 0.4 }), (AX0 + AX1) / 2, 0, AZ);
  X.add(X.box(AX1 - AX0, AH, 0.06, "#e2e8f0", { r: 0.5 }), (AX0 + AX1) / 2, AY0, AZ0 + 0.03);
  X.add(X.box(AX1 - AX0, 0.06, AD, "#e2e8f0", { r: 0.5 }), (AX0 + AX1) / 2, AY1 - 0.06, AZ);
  X.add(X.box(0.06, AH, AD, "#e2e8f0", { r: 0.5 }), AX1 - 0.03, AY0, AZ);
  const pane = X.add(X.box(AX1 - AX0, AH, 0.03, keep(own(X, "#e0f2fe", { op: 0.1, r: 0.05 }))), (AX0 + AX1) / 2, AY0, AZ1 - 0.015); pane.castShadow = false; X.tag(pane, "AHU-ийн их бие (сургалтын тунгалаг нүүр), 3 м³/с");
  for (const x of [AX0, -5.6, -4.5, -3.5, -2.5, 0.3, AX1]) { X.add(X.box(0.08, AH, 0.08, frameM), x, AY0, AZ1); X.add(X.box(0.08, AH, 0.08, frameM), x, AY0, AZ0); }
  X.add(X.box(AX1 - AX0, 0.08, 0.08, frameM), (AX0 + AX1) / 2, AY1 - 0.08, AZ1); X.add(X.box(AX1 - AX0, 0.08, 0.08, frameM), (AX0 + AX1) / 2, AY0, AZ1);
  // гаднах агаарын хаалт (зүүн төгсгөл)
  const oaBl = []; for (let i = 0; i < 6; i++) { const g = new T.Group(); X.add(g, AX0 + 0.02, AY0 + 0.25 + i * 0.4, AZ); const b = X.box(0.04, 0.38, AD - 0.1, galv); b.position.y = -0.19; g.add(b); oaBl.push(g); }
  X.tag(oaBl[2].children[0], "Гаднах агаарын (OA) хаалт — эдийн засагч горимд 20…100 %");
  // буцах агаарын суваг, хаалт
  const RX = -6.4; X.add(X.box(1.4, 1.5, 1.6, galv), RX, AY1, AZ); X.add(X.box(1.5, 0.08, 1.7, frameM), RX, AY1 + 1.5, AZ);
  const raBl = []; for (let i = 0; i < 4; i++) { const g = new T.Group(); X.add(g, RX - 0.5 + i * 0.33, AY1 - 0.15, AZ); const b = X.box(0.3, 0.03, 1.5, galv); b.position.set(0, -0.015, 0); g.add(b); raBl.push(g); }
  X.tag(raBl[1].children[0], "Буцах агаарын (RA) хаалт — OA хаалттай эсрэгээр ажиллана");
  // шүүлтүүр
  const [fcv, fc] = canvas(128, 64); fc.fillStyle = "#ffffff"; fc.fillRect(0, 0, 128, 64); for (let i = 0; i < 128; i += 8) { const g2 = fc.createLinearGradient(i, 0, i + 8, 0); g2.addColorStop(0, "#cbd5e1"); g2.addColorStop(0.5, "#ffffff"); g2.addColorStop(1, "#94a3b8"); fc.fillStyle = g2; fc.fillRect(i, 0, 8, 64); }
  const fT = keep(ctex(fcv)); fT.wrapS = fT.wrapT = T.RepeatWrapping; fT.repeat.set(3, 1);
  const filtM = keep(own(X, "#ffffff", { map: fT, r: 0.95 })); X.tag(X.add(X.box(0.7, AH - 0.3, AD - 0.25, filtM), -5.05, AY0 + 0.15, AZ), "Халаас шүүлтүүр ePM1 55 % (F7) — бохирдохын хэрээр ΔP өснө");
  const dpScr = X.screen(0.7, 0.3, { px: 180, bg: "#020617", fg: "#7dd3fc" }); X.add(dpScr.mesh, -5.05, AY1 - 0.45, AZ1 + 0.02); X.tag(dpScr.mesh, "Шүүлтүүрийн дифференциал манометр (ΔP)");
  // калориферууд
  const [ccv, cc2] = canvas(64, 64); cc2.fillStyle = "#cbd5e1"; cc2.fillRect(0, 0, 64, 64); cc2.strokeStyle = "#64748b"; for (let i = 0; i < 64; i += 3) { cc2.beginPath(); cc2.moveTo(i, 0); cc2.lineTo(i, 64); cc2.stroke(); }
  const cT2 = keep(ctex(ccv)); cT2.wrapS = cT2.wrapT = T.RepeatWrapping; cT2.repeat.set(6, 1);
  const hcM = keep(own(X, "#f3c9a0", { map: cT2, r: 0.5, m: 0.3, e: "#ea580c", ei: 0 })), ccM = keep(own(X, "#bfdbfe", { map: cT2, r: 0.5, m: 0.3 }));
  X.tag(X.add(X.box(0.35, AH - 0.3, AD - 0.25, hcM), -4.0, AY0 + 0.15, AZ), "Халаах калорифер (ус 70/40 °C, гликольтой) — тэнцүү хувийн 3 замт хавхлагатай");
  X.tag(X.add(X.box(0.35, AH - 0.3, AD - 0.25, ccM), -3.0, AY0 + 0.15, AZ), "Хөргөх калорифер (хүйтэн ус 7/12 °C)");
  X.add(X.box(0.9, 0.06, AD - 0.1, galv), -3.0, AY0 + 0.02, AZ);
  X.add(X.tube((() => { const q = []; for (let i = 0; i <= 6; i++) { const y = AY0 + 0.3 + i * 0.36; q.push([-3.8, y, i % 2 ? AZ0 + 0.25 : AZ1 - 0.25]); } return q; })(), 0.012, "#f8fafc", { seg: 80 }));
  const fsBox = X.add(X.box(0.32, 0.22, 0.12, "#f8fafc"), -3.75, AY1 - 0.5, AZ1 + 0.06); X.tag(fsBox, "Хөлдөлтийн термостат (капилляр калориферын гаралт дээр, 5 °C)");
  // ус хангамжийн хэсэг (хавхлага, насос)
  const hotM = X.mat("#ea580c", { r: 0.4, m: 0.4 }), chwM = X.mat("#2563eb", { r: 0.4, m: 0.4 });
  pipe(X, [[-4.1, 2.3, AZ1 - 0.2], [-4.1, 2.3, 0.6], [-4.1, 0, 0.6]], 0.06, hotM); pipe(X, [[-3.9, 0.8, AZ1 - 0.2], [-3.9, 0.8, 1.0], [-4.6, 0.8, 1.0], [-4.6, 0, 1.0]], 0.06, hotM);
  const hv = new T.Group(); X.add(hv, -4.1, 1.15, 0.6); hv.add(X.box(0.3, 0.3, 0.3, brass)); { const ac = X.box(0.34, 0.36, 0.3, "#475569"); ac.position.y = 0.32; hv.add(ac); }
  const hvInd = X.box(0.04, 0.2, 0.02, "#f59e0b"); hvInd.position.set(0, 0.5, 0.16); hv.add(hvInd); X.tag(hv, "Халаалтын 3 замт хавхлага + 0–10 В идэвхжүүлэгч (30 с)");
  const pump = new T.Group(); X.add(pump, -4.6, 0.55, 1.0); { const b = X.cyl(0.2, 0.2, 0.4, "#16a34a"); b.position.y = -0.2; pump.add(b); const m = X.cyl(0.15, 0.15, 0.35, "#1f2937"); m.rotation.x = Math.PI / 2; m.position.set(0, 0, 0.18); pump.add(m); }
  X.tag(pump, "Калориферын эргэлтийн насос (гэмтэл → хөлдөлт)");
  pipe(X, [[-2.9, 2.3, AZ1 - 0.2], [-2.9, 2.3, 0.6], [-2.9, 0, 0.6]], 0.06, chwM); pipe(X, [[-3.1, 0.8, AZ1 - 0.2], [-3.1, 0.8, 1.0], [-3.1, 0, 1.0]], 0.06, chwM);
  const cv = new T.Group(); X.add(cv, -2.9, 1.15, 0.6); cv.add(X.box(0.3, 0.3, 0.3, brass)); { const ac = X.box(0.34, 0.36, 0.3, "#475569"); ac.position.y = 0.32; cv.add(ac); }
  const cvInd = X.box(0.04, 0.2, 0.02, "#38bdf8"); cvInd.position.set(0, 0.5, 0.16); cv.add(cvInd); X.tag(cv, "Хөргөлтийн 2 замт хавхлага");
  // сэнс
  const fan = new T.Group(); X.add(fan, -1.75, 1.6, AZ); fan.rotation.z = Math.PI / 2;
  { const bp = X.cyl(0.85, 0.85, 0.05, "#334155"); fan.add(bp); for (let i = 0; i < 10; i++) { const piv = new T.Group(); piv.rotation.y = i * TAU / 10; fan.add(piv); const bl = X.box(0.04, 0.5, 0.45, "#475569"); bl.position.set(0.55, 0.05, 0); bl.rotation.y = 0.5; piv.add(bl); }
    const ring = X.cyl(0.85, 0.85, 0.05, "#64748b", { open: true }); ring.position.y = 0.52; fan.add(ring); }
  X.add(X.lathe([[0.9, 0], [0.55, 0.2], [0.5, 0.35]], "#94a3b8", { m: 0.5 }), -2.35, 1.6, AZ).rotation.z = -Math.PI / 2;
  { const mt = X.cyl(0.32, 0.32, 0.7, "#1f2937", { m: 0.4 }); X.add(mt, -1.05, 1.6, AZ); mt.rotation.z = Math.PI / 2; X.add(X.box(0.6, 1.3, 0.8, frameM), -0.75, AY0, AZ); }
  X.tag(fan.children[0], "Чөлөөт эргэлттэй (plug) сэнс, EC/VFD хөдөлгүүр — статик даралтаар хурдыг тохируулна");
  const vfd = new T.Group(); X.add(vfd, -0.9, AY1, AZ1 - 0.5); vfd.add(X.box(0.8, 0.95, 0.4, "#e5e7eb")); const vScr = X.screen(0.6, 0.3, { px: 180, bg: "#020617", fg: "#86efac" }); vScr.mesh.position.set(0, 0.65, 0.205); vfd.add(vScr.mesh);
  X.tag(vfd, "Давтамж хувиргагч (VFD) 0–50 Гц");
  const beaconM = keep(own(X, "#7f1d1d", { e: "#ef4444", ei: 0, op: 0.9 })); X.tag(X.add(X.cyl(0.13, 0.13, 0.3, beaconM), 0.7, AY1, AZ0 + 0.5), "Ослын дохиоллын гэрэл (хөлдөлтийн хамгаалалт)");
  /* ---------- нийлүүлэх суваг, мэдрэгч, VAV ---------- */
  const DX0 = AX1, DX1 = 7.6, DY0 = 1.0, DY1 = 2.4, DZ0 = -2.1, DZ1 = -0.7;
  X.tag(X.add(X.box(DX1 - DX0, DY1 - DY0, DZ1 - DZ0, galv), (DX0 + DX1) / 2, DY0, (DZ0 + DZ1) / 2), "Нийлүүлэх агаарын суваг (1400 × 1400 мм)");
  X.add(X.box(0.1, DY1 - DY0 + 0.1, DZ1 - DZ0 + 0.1, frameM), DX1 - 0.05, DY0 - 0.05, (DZ0 + DZ1) / 2);
  const tsG = new T.Group(); X.add(tsG, 2.2, 1.95, DZ1); tsG.add(X.box(0.28, 0.32, 0.14, "#f8fafc")); { const pr = X.cyl(0.02, 0.02, 0.4, "#9ca3af"); pr.rotation.x = -Math.PI / 2; pr.position.set(0, 0.1, 0); tsG.add(pr); }
  X.tag(tsG, "Нийлүүлэх агаарын температур мэдрэгч (Pt1000, τ ≈ 4 с)");
  const psG = new T.Group(); X.add(psG, 5.3, 1.9, DZ1); psG.add(X.box(0.4, 0.4, 0.16, "#fde047")); X.tag(psG, "Сувгийн статик даралтын хувиргагч (0–1000 Па) — сувгийн 2/3-т");
  X.add(X.tube([[5.3, 1.95, DZ1 + 0.08], [5.6, 1.75, DZ1 + 0.05], [5.8, 1.6, DZ1 + 0.01]], 0.015, "#334155"));
  const vavInd = [];
  for (const x of [4.3, 6.7]) { X.add(X.cyl(0.38, 0.38, 0.9, galv), x, DY1, -1.4); X.add(X.box(1.0, 0.6, 1.0, "#cbd5e1", { m: 0.3 }), x, DY1 + 0.9, -1.4); X.add(X.cyl(0.38, 0.38, 0.6, galv), x, DY1 + 1.5, -1.4);
    const arm = new T.Group(); X.add(arm, x + 0.3, DY1 + 1.2, -0.88); arm.add(X.box(0.06, 0.32, 0.04, "#ef4444")); vavInd.push(arm);
    X.add(X.box(0.3, 0.26, 0.1, "#475569"), x - 0.25, DY1 + 1.07, -0.85); X.tag(arm, "VAV хайрцаг — бүсийн хэрэгцээгээр хаалт нээгдэж, сувгийн даралт буурна"); }
  /* ---------- BMS дэлгэц ---------- */
  for (const x of [-3.8, 3.8]) X.add(X.box(0.12, 7.35, 0.12, frameM), x, 0, -3.3);
  X.add(X.rbox(7.5, 3.55, 0.1, 0.05, "#111827"), 0, 3.8, -3.25);
  const bms = panelCv(X, 7.3, 3.35, 1200); keep(bms.tex); X.add(bms.mesh, 0, 5.57, -3.19); X.tag(bms.mesh, "BMS дэлгэц: AHU-ийн схем, шууд утга, тренд, осол");
  /* ---------- агаарын урсгалын бөөм ---------- */
  const NP = 90, air = new T.InstancedMesh(new T.SphereGeometry(1, 6, 5), X.mat("#ffffff", { r: 0.5 }), NP); air.frustumCulled = false; X.add(air, 0, 0, 0);
  const aX = new Float32Array(NP), aY = new Float32Array(NP), aZ = new Float32Array(NP); { const r = rng(12); for (let i = 0; i < NP; i++) { aX[i] = lerp(AX0, DX1, r()); aY[i] = r(); aZ[i] = r(); } }
  const cA = X.col("#ffffff").clone(), cB = X.col("#ffffff").clone(), tcol = (t, out) => { const u = clamp((t + 30) / 60, 0, 1); out.setRGB(u < 0.5 ? 0.2 + u * 1.6 : 1, u < 0.5 ? 0.45 + u : 1 - (u - 0.5) * 1.1, u < 0.5 ? 1 : 1 - (u - 0.5) * 1.8); return out; };
  /* ---------- шошго ---------- */
  // доод мөрөнд — хаалт, сэнс (урд нь хоолойгүй хэсэг); калориферууд — их биеийн дээгүүр 2 эгнээгээр (усны хоолой, насостой давхцахгүй)
  [["OA/RA хаалт", -6.4, 0.2], ["Сэнс + VFD", -1.3, 0.2]].forEach(([n, x, z]) => X.label(n, [x, 0.1, z]));
  X.label("Шүүлтүүр", [-5.2, AY1 + 0.45, AZ1]); X.label("Хөргөх калорифер", [-2.85, AY1 + 0.45, AZ1]); X.label("Халаах калорифер", [-4.0, AY1 + 0.95, AZ1]);
  X.label("T_нийл", [2.2, 2.75, DZ1]); X.label("P_стат", [5.3, 0.75, DZ1]);
  const lbA = X.label("", [0.7, AY1 + 0.4, AZ0 + 0.5], { cls: "hot" }); lbA.show(false);

  /* ======= төлөв ======= */
  let S = ahuNew(), rnd = rng(19);
  const st = { acc: 0, tr: [[], [], []], trP: [[], []], trU: [], trT: [], smpT: 0, test: null, rec: 0, dir: 1, bmsT: 0, chT: 0, alarmN: false };
  const Pm = () => ({ occ: +p.occ, tout: +p.tout, spT: +p.spT, spP: +p.spP, kpT: +p.kpT, tiT: +p.tiT, tdT: +p.tdT, kpP: +p.kpP, tiP: +p.tiP, tdP: +p.tdP, filt: +p.filt, pump: !!st.pump });
  function warm() { S = ahuNew(); S.cT.i = 20; S.cP.i = 50; const P = Pm(); for (let i = 0; i < 9000; i++) ahuStep(S, P, 0.1, 0); S.Tsm = S.Ts; S.Pm = S.P; S.t = 0; st.tr = [[], [], []]; st.trP = [[], []]; st.trU = []; st.trT = []; }
  function chartMode() {
    if (p.loop === "pc") X.chartCfg({ x: "Хугацаа t, с", y: "Сувгийн статик даралт, Па", type: "line", xr: undefined, series: [{ n: "PV (хэмжсэн)", c: "#2563eb" }, { n: "SP (тохируулга)", c: "#16a34a" }], lines: [] });
    else X.chartCfg({ x: "Хугацаа t, с", y: "Температур, °C", type: "line", xr: undefined, series: [{ n: "T_нийл PV", c: "#2563eb" }, { n: "SP", c: "#16a34a" }, { n: "калориферын гаралт", c: "#ea580c" }], lines: [{ y: 5, n: "хөлдөлтийн хязгаар 5 °C", c: "#dc2626" }] });
    replot();
  }
  function replot() { if (p.loop === "pc") { X.plotSet(0, st.trP[0]); X.plotSet(1, st.trP[1]); } else { X.plotSet(0, st.tr[0]); X.plotSet(1, st.tr[1]); X.plotSet(2, st.tr[2]); } }
  function sample() {
    const t = +S.t.toFixed(1), cap = (a, v) => { a.push(v); if (a.length > 400) a.shift(); };
    cap(st.tr[0], [t, +S.Tsm.toFixed(3)]); cap(st.tr[1], [t, +p.spT]); cap(st.tr[2], [t, +S.Thc.toFixed(2)]); cap(st.trP[0], [t, +S.Pm.toFixed(1)]); cap(st.trP[1], [t, +p.spP]);
    cap(st.trU, [t, S.uT]); cap(st.trT, [t, S.N]);
  }
  /* ---------- BMS ---------- */
  function drawBMS() {
    const c = bms.c, W = bms.W, H = bms.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, "BMS · AHU-1 (нийлүүлэх 3 м³/с)", 20, 28, { f: F(26, 800), c: "#e2e8f0" }); txt(c, `t = ${nf(S.t, 0)} с · ×${p.speed}`, W - 20, 28, { f: FM(22, 700), c: "#94a3b8", a: "right" });
    if (S.alarm) { c.fillStyle = (S.t * 2 | 0) % 2 ? "#dc2626" : "#7f1d1d"; rr(c, 440, 8, 540, 40, 8); c.fill(); txt(c, "ОСОЛ: ХӨЛДӨЛТИЙН ХАМГААЛАЛТ — сэнс зогсов", 710, 28, { f: F(22, 800), c: "#fff", a: "center" }); }
    // схем
    const y0 = 70, y1 = 250, bx = [[20, "OA", "#38bdf8"], [130, "", ""], [250, "F7", "#e2e8f0"], [350, "HC", "#fb923c"], [450, "CC", "#60a5fa"], [550, "FAN", "#a3e635"], [700, "→ SA", "#e2e8f0"]];
    c.strokeStyle = "#475569"; c.lineWidth = 3; c.strokeRect(120, y0 + 30, 560, y1 - y0 - 40);
    const box = (x, w, n, col) => { c.fillStyle = "#1e293b"; c.fillRect(x, y0 + 34, w, y1 - y0 - 48); c.strokeStyle = col; c.lineWidth = 3; c.strokeRect(x, y0 + 34, w, y1 - y0 - 48); txt(c, n, x + w / 2, y0 + 50, { f: F(18, 800), c: col, a: "center" }); };
    box(250, 70, "F7", "#e2e8f0"); box(350, 70, "HC", "#fb923c"); box(450, 70, "CC", "#60a5fa"); box(550, 110, "FAN", "#a3e635");
    c.strokeStyle = "#e2e8f0"; c.lineWidth = 3; for (let i = 0; i < 4; i++) { const yy = y0 + 70 + i * 32, a = S.f * Math.PI / 2; c.beginPath(); c.moveTo(130 - Math.sin(a) * 14, yy - Math.cos(a) * 14); c.lineTo(130 + Math.sin(a) * 14, yy + Math.cos(a) * 14); c.stroke(); }
    txt(c, "OA", 40, y0 + 120, { f: F(22, 800), c: "#38bdf8" }); txt(c, "RA ↓", 175, y0 + 18, { f: F(20, 800), c: "#fca5a5" }); txt(c, "SA →", 690, y0 + 120, { f: F(22, 800), c: "#e2e8f0" });
    const V = (x, y, s, col) => txt(c, s, x, y, { f: FM(19, 700), c: col || "#e2e8f0" });
    V(20, y0 + 150, `${nfs(+p.tout, 1)} °C`, "#38bdf8"); V(20, y0 + 175, `OA ${nf(S.f * 100, 0)} %`); V(160, y0 + 0, `${nf(S.ret, 1)} °C`, "#fca5a5");
    V(250, y1 + 6, `ΔP ${nf(S.dpf, 0)} Па`, S.dpf > 250 ? "#fca5a5" : null); V(345, y1 + 6, `V ${nf(S.vh, 0)} %`, "#fb923c"); V(345, y1 + 30, `${nf(S.Thc, 1)} °C`, S.Thc < 6 ? "#fca5a5" : "#fb923c"); V(450, y1 + 6, `V ${nf(S.vc, 0)} %`, "#60a5fa");
    V(550, y1 + 6, `${nf(S.N, 1)} Гц`, "#a3e635"); V(550, y1 + 30, `${nf(S.Q, 2)} м³/с`, "#a3e635"); V(160, y1 + 30, `T_хол ${nfs(S.mix, 1)} °C`);
    // баруун талын утгууд
    const L = [["T_нийл PV / SP", `${nf(S.Tsm, 2)} / ${nf(+p.spT, 1)} °C`, "#93c5fd"], ["TC гаралт u", `${nfs(S.uT, 1)} %`, "#e2e8f0"], ["P_стат PV / SP", `${nf(S.Pm, 0)} / ${nf(+p.spP, 0)} Па`, "#fde047"], ["PC гаралт u", `${nf(S.uP, 1)} %`, "#e2e8f0"], ["Ачаалал (VAV)", `${nf(+p.occ, 0)} %`, "#e2e8f0"], ["Насос", st.pump ? "ГЭМТЭЛ" : "ажиллаж байна", st.pump ? "#fca5a5" : "#86efac"]];
    L.forEach(([a, b, col], i) => { txt(c, a, 760, y0 + 10 + i * 34, { f: F(19, 700), c: "#94a3b8" }); txt(c, b, W - 20, y0 + 10 + i * 34, { f: FM(20, 800), c: col, a: "right" }); });
    // тренд
    const half = (W - 60) / 2, ty = 300, th = H - ty - 10, tw = st.tr[0], tp = st.trP[0];
    const xa = tw.length ? tw[0][0] : 0, xb = tw.length ? Math.max(xa + 1, tw[tw.length - 1][0]) : 1;
    gplot(c, 10, ty, half, th, [{ pts: st.tr[1], c: "#22c55e", w: 2 }, { pts: st.tr[2], c: "#fb923c", w: 2 }, { pts: tw, c: "#60a5fa", w: 3 }], { xr: [xa, xb], fs: 16, bg: "#0f172a", yl: "T, °C", xl: "t, с", nx: 4, lines: [{ y: 5, c: "#dc2626" }] });
    gplot(c, 30 + half, ty, half, th, [{ pts: st.trP[1], c: "#22c55e", w: 2 }, { pts: tp, c: "#fde047", w: 3 }], { xr: [xa, xb], fs: 16, bg: "#0f172a", yl: "P, Па", xl: "t, с", nx: 4 });
    bms.refresh();
  }
  /* ---------- үсрэлтийн туршилт ---------- */
  function startStep() {
    if (S.alarm) { X.note("Эхлээд ослыг сэргээнэ үү", true); return; }
    if (st.test) { X.note("Туршилт явагдаж байна — дуусахыг хүлээнэ үү"); return; }
    const pc = p.loop === "pc", k = pc ? "spP" : "spT", d = pc ? 50 : 2, cur = +p[k], lo = pc ? 150 : 12, hi = pc ? 450 : 24;
    let nv = cur + d * st.dir; if (nv > hi || nv < lo) { st.dir = -st.dir; nv = cur + d * st.dir; } st.dir = -st.dir;
    // dur — хамгийн урт хугацаа; PV ±5 %-ийн зурваст hold секунд тасралтгүй байвал туршилт эрт дуусна
    st.test = { pc, sp0: cur, sp1: nv, t0: S.t, dur: pc ? 40 : 240, hold: pc ? 6 : 40, inb: 0, pv: [], iae: 0, kp: pc ? +p.kpP : +p.kpT, ti: pc ? +p.tiP : +p.tiT, td: pc ? +p.tdP : +p.tdT };
    X.setParam(k, nv); X.act("step", { n: "Туршилт явагдаж байна…", icon: "timer", on: true }); X.step(2);
    if (+p.speed < 20) X.note(`Туршилт ${pc ? "≤ 40" : "≤ 240"} с (симуляцийн) үргэлжилнэ — «Симуляцийн хурд» ×20 бол хурдан дуусна`);
  }
  function endStep(abort) { // abort — хөлдөлтийн ослоор тасарсан туршилт (хариуг тэр хүртэлх өгөгдлөөр бүртгэнэ)
    const R = st.test; st.test = null; X.act("step", { n: "Үсрэлтийн туршилт", icon: "play", on: false }); if (!R.pv.length) return;
    const d = R.sp1 - R.sp0, s = Math.sign(d), band = Math.abs(d) * 0.05;
    let mx = -Infinity, t10 = NaN, t90 = NaN, ts = 0;
    for (const [t, v] of R.pv) { const y = (v - R.sp0) * s; mx = Math.max(mx, y); if (!Number.isFinite(t10) && y >= 0.1 * Math.abs(d)) t10 = t; if (!Number.isFinite(t90) && y >= 0.9 * Math.abs(d)) t90 = t; if (Math.abs(v - R.sp1) > band) ts = t; }
    const tEnd = R.pv[R.pv.length - 1][0], os = Math.max(0, (mx - Math.abs(d)) / Math.abs(d) * 100), tr = t90 - t10, settled = !abort && ts < tEnd - 1;
    X.row([R.pc ? "PC (ΔP)" : "TC (T)", nf(R.kp, R.pc ? 3 : 1), nf(R.ti, 0), nf(R.td, 1), `${R.sp0}→${R.sp1}`, nf(os, 1), Number.isFinite(tr) ? nf(tr, 1) : "—", settled ? nf(ts, 1) : abort ? `осол (${nf(tEnd, 0)} с)` : `> ${R.dur}`, nf(R.iae, R.pc ? 0 : 1)]);
    st.rec++; X.step(3); if (X.rows.length >= 2) X.step(4);
    if (abort) { X.result(`<b>Үсрэлтийн туршилт ${nf(tEnd, 0)} с-д хөлдөлтийн ослоор тасарлаа</b> (Kp = ${nf(R.kp, R.pc ? 3 : 1)}, Ti = ${R.ti} с). Калориферын гаралт 5 °C-аас доош унав — насос, хавхлагын нээлт, гаднах T-г шалгаж, ослыг сэргээгээд дахин хэмжинэ.`); return; }
    X.result(`<b>${R.pc ? "Даралтын (PC)" : "Температурын (TC)"} хүрдний үсрэлтийн хариу</b> (Kp = ${nf(R.kp, R.pc ? 3 : 1)}, Ti = ${R.ti} с, Td = ${R.td} с): хэт хазайлт ${nf(os, 1)} %, өсөлтийн хугацаа ${Number.isFinite(tr) ? nf(tr, 1) + " с" : "—"}, тогтох хугацаа (±5 %) ${settled ? nf(ts, 1) + " с" : "&gt; " + R.dur + " с"}, IAE = ${nf(R.iae, 1)}. ${os > 20 ? "Хэт хазайлт их — Kp-г бууруулах эсвэл Ti-г ихэсгэ." : !settled ? "Удаан — Kp-г ихэсгэ эсвэл Ti-г багасга." : "Тааруулга хангалттай (хэт хазайлт ≤ 20 %)."}`);
  }
  function tune() {
    if (S.alarm) { X.note("Эхлээд ослыг сэргээнэ үү", true); return; }
    if (st.test) { X.note("Үсрэлтийн туршилт дуусахыг хүлээнэ үү"); return; }
    // Объектын хуулбар дээр нээлттэй хүрдийн үсрэлтийн туршилт (bump test): гаралтыг u₀ → u₀ + Δu болгож PV-ийн 28.3 % ба 63.2 %-ийн
    // хугацаагаар FOPDT загварыг олно (Смитийн 2 цэгийн арга): τ = 1.5·(t₆₃ − t₂₈), θ = t₆₃ − τ, K = ΔPV/Δu.
    const P2 = { ...Pm(), kpT: 0, tiT: 0, tdT: 0, kpP: 0, tiP: 0, tdP: 0 }, pc = p.loop === "pc", u0 = pc ? S.uP : S.uT, du = u0 > 80 ? -10 : 10;
    const Q = { ...S, buf: S.buf.slice(), cT: pidNew(-100, 100), cP: pidNew(0, 100) }; Q.cT.i = S.uT; Q.cP.i = S.uP;
    const pv = () => pc ? Q.Pm : Q.Tsm;
    for (let i = 0; i < 3000; i++) ahuStep(Q, P2, 0.1, 0); // u₀-д тогтворжуулна
    const y0 = pv(); if (pc) Q.cP.i = u0 + du; else Q.cT.i = u0 + du;
    const n = pc ? 600 : 6000, ys = new Float32Array(n); for (let i = 0; i < n; i++) { ahuStep(Q, P2, 0.1, 0); ys[i] = pv(); }
    const dy = ys[n - 1] - y0; let t28 = NaN, t63 = NaN;
    if (Math.abs(dy) > (pc ? 0.5 : 0.02)) for (let i = 0; i < n; i++) { const f = (ys[i] - y0) / dy; if (!Number.isFinite(t28) && f >= 0.283) t28 = (i + 1) * 0.1; if (f >= 0.632) { t63 = (i + 1) * 0.1; break; } }
    if (Q.alarm || !Number.isFinite(t63) || !Number.isFinite(t28)) { X.note("Объектын хариу тодорхойгүй (осол эсвэл хавхлага хязгаарт) — нөхцөлийг өөрчлөөд дахин оролдоно уу", true); return; }
    const K = Math.abs(dy / du), tau = Math.max(0.2, 1.5 * (t63 - t28)), th = Math.max(0.1, t63 - tau), tc = th; // SIMC (Skogestad): τc = θ
    const kc = tau / (K * (tc + th)), ti = Math.min(tau, 4 * (tc + th));
    if (pc) { X.setParam("kpP", +clamp(kc, 0.01, 1).toFixed(2)); X.setParam("tiP", Math.round(clamp(ti, 1, 60))); X.setParam("tdP", 0); }
    else { X.setParam("kpT", clamp(Math.round(kc * 2) / 2, 0.5, 30)); X.setParam("tiT", clamp(Math.round(ti / 5) * 5, 5, 300)); X.setParam("tdT", 0); }
    X.note(`Bump test (u ${nfs(u0, 0)} → ${nfs(u0 + du, 0)} %): K = ${nf(K, pc ? 2 : 3)} ${pc ? "Па/%" : "K/%"}, τ = ${nf(tau, 1)} с, θ = ${nf(th, 1)} с → SIMC: Kp = ${nf(kc, 3)}, Ti = ${nf(ti, 0)} с`); X.step(5);
  }
  function act(k) {
    if (k === "step") return startStep();
    if (k === "tune") return tune();
    if (k === "pump") { st.pump = !st.pump; X.act("pump", { n: st.pump ? "Насосыг засах" : "Насосны гэмтэл", on: st.pump }); X.note(st.pump ? "Калориферын насос зогслоо — хүйтэн өдөр калорифер хөлдөх аюултай!" : "Насос ажиллаж эхэллээ"); if (st.pump) X.step(6); return; }
    if (k === "reset") { if (!S.alarm) { X.note("Идэвхтэй осол алга"); return; } if (S.Thc < 8) { X.note(st.pump ? "Насос зогссон тул калорифер халахгүй — эхлээд «Насосыг засах»" : `Калориферын гаралт ${nf(S.Thc, 1)} °C — 8 °C-аас дээш халахыг хүлээнэ үү`, true); return; } S.alarm = false; S.frost = 0; S.cT.i = 30; st.alarmN = false; X.note("Осол сэргээгдэж, сэнс дахин асав"); }
  }
  const SPD = { 1: 1, 5: 5, 20: 20 };
  const I = {
    title: "AHU-ийн автомат удирдлага: PID тааруулга, үсрэлтийн хариу, хөлдөлтийн хамгаалалт",
    goal: "Агаар бэлтгэх төхөөрөмжийн (AHU) <b>нийлүүлэх агаарын температур</b> (халаах/хөргөх хавхлага, эдийн засагч — дараалсан удирдлага) ба <b>сувгийн статик даралт</b> (VFD сэнс) гэсэн хоёр PID хүрдийг тааруулж, үсрэлтийн хариуны хэт хазайлт, өсөлт, тогтох хугацааг хэмжинэ; гаднах температур, ачааллын саад, насосны гэмтлийн үеийн хөлдөлтийн хамгаалалтыг BMS дэлгэцээр ажиглана.",
    kit: ["AHU 3 м³/с: OA/RA хаалт (эдийн засагч), F7 шүүлтүүр, халаах калорифер + 3 замт хавхлага, хөргөх калорифер, plug сэнс + VFD", "Мэдрэгч: T_нийл (Pt1000), сувгийн статик даралт, шүүлтүүрийн ΔP, хөлдөлтийн термостат", "2 VAV хайрцаг (бүсийн ачаалал)", "DDC контроллер (PID), BMS дэлгэц"],
    theory: `<p><b>PID</b> (ISA): u = K<sub>p</sub>·[e + (1/T<sub>i</sub>)∫e dt − T<sub>d</sub>·dPV/dt], e = SP − PV. Интеграл хавчих <i>anti-windup</i> (гаралт хязгаарт хүрсэн үед интеграл зогсоно), D-г хэмжилтээр (SP-ийн үсрэлтэд «цохилт» өгөхгүй), шүүлттэй (T<sub>d</sub>/8).</p>
<p><b>Дараалал (sequencing):</b> u ∈ [−100, 100]: u &gt; 0 — халаах хавхлага; u &lt; 0 — гаднах агаар хангалттай хүйтэн (T<sub>гадна</sub> &lt; SP − 2 K) бол эдийн засагч (OA OA<sub>min</sub> → 100 %), эс бөгөөс хөргөх хавхлага. Хамгийн бага OA нь ачааллаар (DCV): OA<sub>min</sub> = 30 + 40·ачаалал %. Хавхлага тэнцүү хувийн: φ = R<sup>(v−1)</sup>, R = 30 — калориферын хотгор шинж чанарыг нөхнө.</p>
<p><b>Объект:</b> температурын зам = 5 с тээвэрлэлтийн саатал + калорифер (20 с) + хөргөх калорифер (15 с) + мэдрэгч (4 с) инерц; эхний эрэмбийн + цэвэр саатлаар (FOPDT) ойролцоолбол τ ≈ 25–30 с, θ ≈ 15–20 с; даралтын зам τ ≈ 1 с, θ ≈ 0.5 с. Сэнс: Δp<sub>сэнс</sub> = a·(n/n₀)² − b·Q², сүлжээ Δp = (k<sub>өмнө</sub> + k<sub>VAV</sub>)·Q², P<sub>стат</sub> = k<sub>VAV</sub>·Q² — VAV нээгдэхэд даралт буурч PID хурдыг нэмнэ (сэнсний хууль P ∝ n³ → эрчим хүч хэмнэнэ).</p>
<p><b>SIMC тааруулга</b> (Skogestad): объектын хуулбар дээр нээлттэй хүрдийн үсрэлт (bump test, Δu = 10 %) хийж, PV-ийн 28.3 % ба 63.2 %-д хүрэх хугацаагаар τ = 1.5(t₆₃ − t₂₈), θ = t₆₃ − τ, K = ΔPV/Δu-г олно (Смитийн арга); K<sub>p</sub> = τ/(K·(τ<sub>c</sub> + θ)), T<sub>i</sub> = min(τ, 4(τ<sub>c</sub> + θ)), τ<sub>c</sub> = θ. Чанарын үзүүлэлт: хэт хазайлт, өсөлтийн хугацаа (10–90 %), тогтох хугацаа (±5 %), IAE = ∫|e|dt.</p>
<p><b>Хөлдөлтийн хамгаалалт:</b> Улаанбаатарт T<sub>гадна</sub> −39 °C хүрдэг тул калориферын гаралт &lt; 5 °C болоход (3 с) сэнс зогсож, OA хаалт хаагдаж, хавхлага 100 % нээгдэнэ (VDI 3803, EN 16798-3). Насос зогсох, хавхлага удаан, K<sub>p</sub> хэт бага үед хөлддөг.</p>`,
    safety: "AHU-ийн хаалга, сэнсний хэсгийг онгойлгохоос өмнө тэжээлийг салгаж түгжинэ (LOTO); сэнс VFD-ээр зогссон ч дахин асаж болно. Калорифер 70 °C — түлэгдэх аюултай. Хөлдөлтийн хамгаалалтыг хэзээ ч тойруулахгүй — калорифер хагарвал гликоль/ус асгарна.",
    steps: ["BMS дэлгэцээр AHU-ийн бүрэлдэхүүн, мэдрэгч, дарааллыг танина.", "Гаднах температур, ачааллыг өөрчилж хоёр хүрдний саадыг даахыг ажиглана.", "«Үсрэлтийн туршилт» — сонгосон хүрдний SP-г алхмаар өөрчилж хариуг хэмжинэ.", "Хэт хазайлт, өсөлт, тогтох хугацаа, IAE-г хүснэгтэд бүртгэнэ.", "Kp, Ti, Td-г өөрчилж (≥ 2 тохиргоо) хариуг харьцуулна.", "«SIMC тааруулга»-аар объектын загвараас параметр олж шалгана.", "T_гадна = −30 °C-д «Насосны гэмтэл» — хөлдөлтийн хамгаалалт ажиллахыг шалгаж, ослыг сэргээнэ."],
    params: [
      { k: "loop", n: "Хүрд (график, туршилт)", opts: [["tc", "TC — нийлүүлэх агаарын температур"], ["pc", "PC — сувгийн статик даралт"]], v: "tc" },
      { k: "kpT", n: "TC: Kp", u: "%/K", min: 0.5, max: 30, step: 0.5, v: 2.5 },
      { k: "tiT", n: "TC: Ti", u: "с", min: 5, max: 300, step: 5, v: 60 },
      { k: "tdT", n: "TC: Td", u: "с", min: 0, max: 20, step: 1, v: 0 },
      { k: "kpP", n: "PC: Kp", u: "%/Па", min: 0.01, max: 1, step: 0.01, v: 0.12 },
      { k: "tiP", n: "PC: Ti", u: "с", min: 1, max: 60, step: 1, v: 4 },
      { k: "tdP", n: "PC: Td", u: "с", min: 0, max: 5, step: 0.5, v: 0 },
      { k: "spT", n: "T_нийл тохируулга", u: "°C", min: 12, max: 24, step: 0.5, v: 18 },
      { k: "spP", n: "Статик даралтын тохируулга", u: "Па", min: 150, max: 450, step: 10, v: 250 },
      { k: "tout", n: "Гаднах агаарын температур", u: "°C", min: -39, max: 32, step: 1, v: -20 },
      { k: "occ", n: "Бүсийн ачаалал (VAV нээлт)", u: "%", min: 0, max: 100, step: 5, v: 60 },
      { k: "filt", n: "Шүүлтүүрийн бохирдол", u: "%", min: 0, max: 100, step: 10, v: 20 },
      { k: "speed", n: "Симуляцийн хурд", opts: [[20, "×20 (хурдан)"], [5, "×5"], [1, "×1 (бодит)"]], v: 20 },
    ],
    actions: [{ k: "step", n: "Үсрэлтийн туршилт", icon: "play", pri: true }, { k: "tune", n: "SIMC тааруулга", icon: "zap" }, { k: "pump", n: "Насосны гэмтэл", icon: "bolt" }, { k: "reset", n: "Ослыг сэргээх", icon: "reset" }],
    chart: { x: "Хугацаа t, с", y: "Температур, °C", type: "line", series: [{ n: "T_нийл PV" }, { n: "SP" }, { n: "калориферын гаралт" }] },
    cols: ["Хүрд", "Kp", "Ti, с", "Td, с", "SP алхам", "Хэт хазайлт, %", "t_өсөлт, с", "t_тогтох, с", "IAE"],
    view: { pos: [0.1, 6.4, 17.0], target: [0.1, 2.5, -1.1] },
    reset() { st.pump = false; st.test = null; st.rec = 0; st.dir = 1; st.alarmN = false; rnd = rng(19); warm(); chartMode(); drawBMS(); X.result(null); X.act("pump", { n: "Насосны гэмтэл", on: false }); X.act("step", { n: "Үсрэлтийн туршилт", icon: "play", on: false }); X.step(0); },
    onParam(k) { if (k === "loop") { chartMode(); return; } if (k === "tout" || k === "occ" || k === "filt") X.step(1); if ((k === "kpT" || k === "tiT" || k === "kpP" || k === "tiP") && st.rec) X.step(4); },
    onAction(k) { act(k); },
    tick(dt, tt) {
      dt = Math.min(dt, 0.1); const P = Pm(), sp = SPD[p.speed] || 5;
      st.acc += dt * sp; let n = Math.min(400, Math.floor(st.acc / 0.1)); st.acc -= n * 0.1;
      for (let i = 0; i < n; i++) { ahuStep(S, P, 0.1, gss(rnd)); st.smpT += 0.1; if (st.smpT >= (p.loop === "pc" ? 0.2 : 1.0) - 1e-6) { st.smpT = 0; sample(); }
        if (st.test) { const R = st.test, tl = S.t - R.t0, pv = R.pc ? S.Pm : S.Tsm; R.pv.push([+tl.toFixed(1), pv]); if (R.pv.length > 4000) R.pv.shift(); R.iae += Math.abs(R.sp1 - pv) * 0.1;
          R.inb = Math.abs(pv - R.sp1) <= Math.abs(R.sp1 - R.sp0) * 0.05 ? R.inb + 0.1 : 0; if (tl >= R.dur || (R.inb >= R.hold && tl > R.hold + 5)) endStep(); } }
      if (S.alarm && !st.alarmN) { st.alarmN = true; X.note("ОСОЛ: хөлдөлтийн хамгаалалт ажиллав — сэнс зогсож, OA хаалт хаагдаж, хавхлага 100 % нээгдэв", true); X.step(6); if (st.test) endStep(true); }
      // 3D
      oaBl.forEach((g) => (g.rotation.z = S.f * Math.PI / 2 * 0.95)); raBl.forEach((g) => (g.rotation.z = (1 - S.f) * Math.PI / 2 * 0.95));
      fan.rotation.y += dt * S.N * 0.5; hvInd.rotation.z = -S.vh / 100 * 1.4; cvInd.rotation.z = -S.vc / 100 * 1.4;
      const th = 0.25 + 0.75 * (+p.occ / 100); vavInd.forEach((a) => (a.rotation.z = -th * 1.2));
      hcM.emissiveIntensity = clamp((S.Thc - S.mix) / 50, 0, 1) * 0.8; beaconM.emissiveIntensity = S.alarm ? (Math.sin(tt * 10) > 0 ? 2.5 : 0.2) : 0;
      const fm = clamp(+p.filt / 100, 0, 1), fcol = `rgb(${Math.round(lerp(255, 150, fm))},${Math.round(lerp(255, 135, fm))},${Math.round(lerp(255, 105, fm))})`; if (filtM.userData.c !== fcol) { filtM.userData.c = fcol; filtM.color.set(fcol).convertSRGBToLinear(); }
      const v = S.Q * 1.4, _m = _m4c; tcol(S.mix, cA); tcol(S.Ts, cB);
      for (let i = 0; i < NP; i++) { aX[i] += dt * v * (aX[i] > DX0 ? 1.3 : 1); if (aX[i] > DX1) aX[i] = AX0 + 0.1; const inA = aX[i] < AX1, y = inA ? lerp(AY0 + 0.2, AY1 - 0.2, aY[i]) : lerp(DY0 + 0.15, DY1 - 0.15, aY[i]), z = inA ? lerp(AZ0 + 0.2, AZ1 - 0.2, aZ[i]) : lerp(DZ0 + 0.15, DZ1 - 0.15, aZ[i]);
        const k = S.Q > 0.1 ? 0.04 : 0; _m.makeScale(k, k, k); _m.setPosition(aX[i], y, z); air.setMatrixAt(i, _m); air.setColorAt(i, aX[i] < -3.8 ? cA : cB); }
      air.instanceMatrix.needsUpdate = true; if (air.instanceColor) air.instanceColor.needsUpdate = true;
      setL(lbA, S.alarm ? "ХӨЛДӨЛТИЙН ОСОЛ" : S.Thc < 7 && S.Q > 0.1 ? `Калорифер ${nf(S.Thc, 1)} °C — хөлдөх эрсдэл` : ""); lbA.show(S.alarm || (S.Thc < 7 && S.Q > 0.1));
      st.bmsT += dt; if (st.bmsT > 0.3) { st.bmsT = 0; drawBMS(); dpScr.set(`ΔP ${nf(S.dpf, 0)} Па`); vScr.set(`${nf(S.N, 1)} Гц`); }
      st.chT += dt; if (st.chT > 0.3) { st.chT = 0; replot(); }
    },
    read() {
      const eff = Math.pow(Math.max(0, S.N) / 50, 3);
      return [["T_нийл PV / SP", `${nf(S.Tsm, 2)} / ${nf(+p.spT, 1)}`, "°C"], ["Статик даралт PV / SP", `${nf(S.Pm, 0)} / ${nf(+p.spP, 0)}`, "Па"], ["TC гаралт u / PC гаралт u", `${nfs(S.uT, 1)} / ${nf(S.uP, 1)}`, "%"],
        ["Хавхлага: халаах / хөргөх", `${nf(S.vh, 0)} / ${nf(S.vc, 0)}`, "%"], ["OA хаалт (эдийн засагч) / OA_min", `${nf(S.f * 100, 0)} / ${nf((S.fmin || 0.3) * 100, 0)}`, "%"], ["T холимог / калориферын гаралт", `${nfs(S.mix, 1)} / ${nfs(S.Thc, 1)}`, "°C"],
        ["Сэнс: давтамж / урсгал", `${nf(S.N, 1)} Гц / ${nf(S.Q, 2)} м³/с`], ["Сэнсний чадал (∝ n³)", nf(eff * 100, 0), "% нэрлэсэн"], ["Шүүлтүүрийн ΔP", nf(S.dpf, 0), "Па"],
        ["Туршилт", st.test ? `${nf(S.t - st.test.t0, 0)} / ${st.test.dur} с` : "—"], ["Осол", S.alarm ? "ХӨЛДӨЛТИЙН ХАМГААЛАЛТ" : "хэвийн"]];
    },
    busy: () => !!st.test,
    snap: () => ({ pump: !!st.pump, alarm: S.alarm, rec: st.rec, dir: st.dir }),
    load(s) { if (!s) return; st.pump = !!s.pump; st.rec = s.rec || 0; st.dir = s.dir || 1; st.test = null; warm(); S.alarm = !!s.alarm; st.alarmN = S.alarm; X.act("pump", { n: st.pump ? "Насосыг засах" : "Насосны гэмтэл", on: st.pump }); X.act("step", { n: "Үсрэлтийн туршилт", icon: "play", on: false }); chartMode(); drawBMS(); },
    dispose() { bag.forEach((m) => m.dispose()); bag.length = 0; },
  };
  const _m4c = new T.Matrix4();
  shadow(X.g); return I;
}

/* ======================= бүртгэл ======================= */
const MODES = { cycle: CYCLE, cold: COLD, hp: HP, energy: ENERGY, ctrl: CTRL };
SG.sim("refr", (X, mode) => (MODES[mode] || CYCLE)(X));
})();
