/* surgalt.mn — лабораторийн хөдөлгүүр «mmach»: уурхайн машин механизм (их сургуулийн уул уурхайн машин, тоног төхөөрөмжийн хөтөлбөр).
   hoist — босоо амны өргөх машин (хурдны диаграмм, татлагын нөөц, хүрдний момент, RMS чадал, Кёпегийн гулсалт, аваарын тоормос)
   hyd   — гидравлик хөтлөгчийн стенд (насосны P–Q, аюулгүйн хавхлага, 4/3 хуваарилагч, дроссель, цилиндр; :pneu — пневматик хувилбар)
   elem  — машины эд анги (хоёр шатлалт редуктор: i, η, шүдний σ_F/σ_H, гол, шпонк, холхивчийн L10h, V-тууз)
   vib   — чичиргээний оношилгоо (JS FFT спектр, огторгуйн спектр, ISO 10816, нэг хавтгайн тэнцвэржүүлэлт)
   drive — цахилгаан механик хөтлөгч (Клоссын томьёо, асаалтын динамик DOL/Y–Δ/зөөлөн/VFD, 2 масстай тууз, T_eq)
   maint — найдвартай ажиллагаа (Вейбулл, MTBF, бэлэн байдал, солилтын оновчтой хугацаа, сэлбэг, LOTO засвар)
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Том тоног төхөөрөмжийг масштабтай ажиллах загвараар үзүүлнэ.
   Канвасыг зөвхөн өөрчлөгдсөн үед дахин зурна; кадр бүрд геометр, материал үүсгэхгүй; хэмжилтийн шуугиан — seed-тэй. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, GW = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const lg = (v) => Math.log10(Math.max(v, 1e-12));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false }); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null;
// seg(mesh, a, b) — y∈[0,1] геометртэй (bar/rod) мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const bar = (X, w, d, c, o) => { const g = new T.BoxGeometry(w, 1, d); g.translate(0, 0.5, 0); return new T.Mesh(g, typeof c === "string" ? X.mat(c, o || {}) : c); };
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 12 }, o || {}));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const setS = (scr, lines) => { const key = [].concat(lines).join("|"); if (scr._s !== key) { scr._s = key; scr.set(lines); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// kill(obj) — объектыг үзэгдлээс авч геометр, өөрийн материалыг чөлөөлнө (параметр өөрчлөгдөхөд дахин барихын өмнө)
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, logy, xl, yl, lines, fs, bg, fg}) — канвас дээрх жижиг график
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b;
  const fy = o.logy ? lg : (v) => v, fg = o.fg || "#475569";
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, C = fy(ya), D = fy(yb);
  const sx = (v) => X0 + (v - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (fy(v) - C) / (D - C) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = o.grid || "#e2e8f0"; c.font = F(fs, 600);
  const xt = o.xt || ticks(xa, xb, o.nx || 5), yt = o.yt || (o.logy ? [0.01, 0.1, 1, 10, 100, 1000, 1e4, 1e5, 1e6].filter((v) => v >= ya && v <= yb) : ticks(ya, yb, o.ny || 4));
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = fg; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = fg; c.fillText(String(v), xx, Y0 + ph + 4); }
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
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 6 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.9, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top", halo: o.bg || "#ffffff" });
  }
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: o.lc || "#334155", a: "center" }); c.restore(); }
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
// заагч багаж (манометр, тахометр): 270° шкал; нүүр +z тийш → {g, set(v)}
function gauge(X, o = {}) {
  const r = o.r || 0.3, max = o.max || 250, g = new T.Group();
  const body = X.cyl(r, r, 0.12, o.body || "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const bez = new T.Mesh(new T.TorusGeometry(r * 0.97, 0.022, 8, 36), X.mat("#c7ccd4", { m: 0.85, r: 0.25 })); bez.position.z = 0.062; g.add(bez);
  const [cv, c] = canvas(256, 256);
  c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const st = o.step || ticks(0, max, 5)[1] || max / 5, nMin = 5;
  if (o.red != null) { c.strokeStyle = "#ef4444"; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 108, (-225 + 270 * o.red / max) * D2R, 45 * D2R); c.stroke(); }
  for (let v = 0; v <= max + 1e-9; v += st / nMin) { const a = (-135 + 270 * v / max) * D2R, maj = Math.abs(v / st - Math.round(v / st)) < 1e-6, l = maj ? 20 : 10; c.strokeStyle = "#111827"; c.lineWidth = maj ? 3 : 1.4; c.beginPath(); c.moveTo(Math.sin(a) * 116, -Math.cos(a) * 116); c.lineTo(Math.sin(a) * (116 - l), -Math.cos(a) * (116 - l)); c.stroke(); }
  c.font = F(20, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = 0; v <= max + 1e-9; v += st) { const a = (-135 + 270 * v / max) * D2R; c.fillText(String(+v.toFixed(2)), Math.sin(a) * 78, -Math.cos(a) * 78); }
  c.font = F(19, 800); c.fillStyle = "#334155"; c.fillText(o.unit || "бар", 0, 52);
  const face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.063; g.add(face);
  const ng = new T.BoxGeometry(0.018, r * 0.82, 0.006); ng.translate(0, r * 0.82 / 2 - r * 0.12, 0);
  const needle = new T.Mesh(ng, X.mat("#dc2626", { r: 0.4 })); needle.position.z = 0.07; g.add(needle);
  const hub = X.cyl(0.03, 0.03, 0.02, "#111827"); hub.rotation.x = Math.PI / 2; hub.position.z = 0.068; g.add(hub);
  let cur = 0;
  return { g, set(v) { cur = clamp(fin(v), -0.02 * max, max * 1.04); needle.rotation.z = -(-135 + 270 * cur / max) * D2R; } };
}
// хүчний сум (+y чиглэлтэй, суурь нь эх цэг дээр): {g, set(урт)}
function arrow(X, c = "#dc2626", r = 0.05) {
  const g = new T.Group(), m = X.mat(c, { r: 0.4 });
  const sg = new T.CylinderGeometry(r, r, 1, 10); sg.translate(0, 0.5, 0); const sh = new T.Mesh(sg, m); g.add(sh);
  const hd = new T.Mesh(new T.ConeGeometry(r * 2.4, r * 6, 14), m); g.add(hd);
  return { g, set(len) { const l = Math.max(0.02, len); sh.scale.y = Math.max(0.001, l - r * 6); hd.position.y = Math.max(0, l - r * 3); g.visible = len > 0.01; } };
}
// туузан/хэлхээний урсгалын судалтай текстур (offset-ийг tick-д өөрчилнө)
function stripeTex(X, a, b) {
  const [cv, c] = canvas(64, 8); c.fillStyle = a; c.fillRect(0, 0, 64, 8); c.fillStyle = b; c.fillRect(0, 0, 22, 8);
  const t = ctex(cv); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
// чулуулгийн давхаргатай канвас (зүсэлтийн загварын нүүр)
function strataTex(X, layers) {
  const [cv, c] = canvas(256, 512); let y = 0; const R = rng(7);
  for (const [h, col] of layers) { c.fillStyle = col; c.fillRect(0, y, 256, h * 512); for (let i = 0; i < 160 * h; i++) { c.fillStyle = `rgba(0,0,0,${0.05 + R() * 0.12})`; c.fillRect(R() * 256, y + R() * h * 512, 2 + R() * 5, 1 + R() * 3); } y += h * 512; }
  return ctex(cv);
}

const MM = {};

/* ======================= hoist — Босоо амны өргөх машин ======================= */
MM.hoist = (X) => {
  const P = X.p;
  const MOT = [250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000, 12500, 16000, 20000];
  const MU = 0.25, ALPHA = 190 * D2R, EMA = Math.exp(MU * ALPHA), HCR = 5, VCR = 0.5, KRES = 1.15, KCOOL = 3, LCH = 60;
  const REQ = { ore: 6.5, mix: 7.5, man: 9 }, SYSN = { drum: "Хос хүрдэт", koepe: "Кёпе (доод татлагатай)" };
  // ---- загвар: кинематик (яг интеграл), масс, момент, чадал ----
  function model(sys) {
    sys = sys || P.sys; const kp = sys === "koepe";
    const H = +P.H, mp = +P.pay, ms = +P.ms, n = +P.nr, d = +P.d, a = +P.a, eta = +P.eta, D = +P.D, R = D / 2;
    const q = n * 0.0039 * d * d / 1000;             // т/м (бүх татлага)
    const Fb1 = 0.6 * d * d, Fb = n * Fb1;            // кН, 1770 МПа
    const Wmax = (ms + mp + q * H) * GW, SF = Fb / Wmax, SFsa = 25000 / (4000 + H), req = REQ[P.duty] || 6.5;
    const Htr = Math.max(1, H - HCR); let v = +P.v, tri = false;
    if (v * v / (2 * a) + (v * v - VCR * VCR) / (2 * a) > Htr) { v = Math.sqrt((2 * a * Htr + VCR * VCR) / 2); tri = true; }
    const ta = v / a, td = (v - VCR) / a, xa = v * v / (2 * a), xd = (v * v - VCR * VCR) / (2 * a), xc = Math.max(0, Htr - xa - xd), tc = xc / v, tcr = HCR / VCR;
    const tRun = ta + tc + td + tcr, tTrip = tRun + +P.dw;
    const segs = [[0, ta, a, 0, 0], [ta, ta + tc, 0, v, xa], [ta + tc, ta + tc + td, -a, v, xa + xc], [ta + tc + td, tRun, 0, VCR, Htr]];
    const mrot = (kp ? 3.5 : 6) * D * D, mrope = kp ? q * (2 * H + 70) : q * 2 * (H + LCH), Sm = 2 * ms + mp + mrope + mrot;
    const Fst = (x) => kp ? KRES * mp * GW : (KRES * mp + q * (H - 2 * x)) * GW;
    const st = (t) => { t = clamp(t, 0, tRun); let s = segs[3]; for (const g of segs) if (t <= g[1]) { s = g; break; } const u = t - s[0]; return { x: s[4] + s[3] * u + s[2] * u * u / 2, v: s[3] + s[2] * u, a: s[2] }; };
    const force = (x, acc) => Fst(x) + Sm * acc;
    const pw = (Fk, vv) => (Fk * vv >= 0 ? Fk * vv / eta : Fk * vv * eta);
    const NS = 480, dt = tRun / NS, tr = [];
    let E = 0, P2 = 0, Ppk = 0, Tpk = 0, Tmin = Infinity;
    for (let i = 0; i <= NS; i++) {
      const t = i * dt, s = st(t), Fk = force(s.x, s.a), Tq = Fk * R, Pk = pw(Fk, s.v);
      tr.push([t, s.v, Tq, Pk]); const w = i === 0 || i === NS ? 0.5 : 1;
      P2 += Pk * Pk * dt * w; if (Pk > 0) E += Pk * dt * w; Ppk = Math.max(Ppk, Pk); Tpk = Math.max(Tpk, Math.abs(Tq)); Tmin = Math.min(Tmin, Tq);
    }
    const Prms = Math.sqrt(P2 / (tRun + +P.dw / KCOOL));
    let Pn = MOT.find((m) => m >= 1.1 * Prms && Ppk <= 2 * m) || MOT[MOT.length - 1];
    const Q = 3600 * mp / tTrip, Qy = Q * +P.hrs, kwh = E / 3600 / mp;
    const Fbr = 3 * Math.max(Math.abs(Fst(0)), Math.abs(Fst(H))), ab = (Fbr + Fst(xa)) / Sm;
    const Ts1 = (ms + mp + q * H) * GW + (KRES - 1) * mp * GW, Ts2 = (ms + q * H) * GW, mL = ms + mp + q * H, mE = ms + q * H;
    const rAcc = (Ts1 + mL * a) / Math.max(1, Ts2 - mE * a), abLim = (EMA * (Ts1) - Ts2) / (mE + EMA * mL);
    const nDrum = 60 * v / (Math.PI * D);
    return { sys, kp, H, mp, ms, n, d, a, v, tri, q, Fb1, Fb, Wmax, SF, SFsa, req, ok: SF >= req, Dd: D * 1000 / d, Ddreq: kp ? 100 : 80, ta, tc, td, tcr, tRun, tTrip, segs, st, Sm, mrot, Fst, tr,
      Ppk, Prms, Tpk, Tmin, Pn, Q, Qy, kwh, ab, Fbr, rAcc, abLim, nDrum, R };
  }
  let M = model();

  /* ---- 3D: зүсэлтийн диорама (чулуулаг, босоо ам), копёр, өргөх машины байр ---- */
  const XS = -4.6, YC = 4.2, ZS = -0.25, YB = 0.75, YT = 5.75, SR = 0.32;
  const stM = new T.MeshStandardMaterial({ map: strataTex(X, [[0.07, "#8b7a5c"], [0.16, "#b99d6b"], [0.12, "#8d8478"], [0.2, "#6f6a63"], [0.14, "#8a6f55"], [0.17, "#5f6670"], [0.14, "#4f565e"]]), roughness: 0.95 });
  const topM = X.mat("#a29277", { r: 0.95 }), botM = X.mat("#3f3a34", { r: 0.95 });
  const mats6 = [stM, stM, topM, botM, stM, stM];
  const blk = (w, d, x, z) => { const g = new T.BoxGeometry(w, YC, d); g.translate(0, YC / 2, 0); const m = new T.Mesh(g, mats6); m.position.set(x, 0, z); X.add(m, x, 0, z); return m; };
  const bl = blk(2.1, 3.1, -6.35, -0.85), br = blk(3.7, 3.1, -2.05, -0.85), bb = blk(1.4, 1.2, XS, -1.8);
  [bl, br, bb].forEach((m) => X.tag(m, "Зүсэлтийн загвар: хурдас, элсэн чулуу, алевролит, үндсэн чулуулаг (масштаб ≈ 1:2000 гүнээр)"));
  // босоо амны бэхэлгээ, чиглүүлэгч, зоорь, ачих бункер
  const col4 = X.add(X.box(1.6, 0.22, 1.45, "#9ca3af", { r: 0.8 }), XS, YC - 0.2, ZS - 0.17); X.tag(col4, "Босоо амны амсар (бетон хүзүүвч)");
  [-0.5, -0.14, 0.14, 0.5].forEach((dx) => { const gd = X.add(X.box(0.045, YT + 0.4 - 0.3, 0.06, "#7c5a3a", { r: 0.7 }), XS + dx, 0.3, ZS - 0.22); gd.castShadow = false; });
  X.add(X.box(1.4, 0.3, 1.2, "#2d2a26", { r: 0.95 }), XS, 0, ZS - 0.35);
  const pocket = new T.Group(); X.add(pocket, XS + 1.1, 0.3, ZS - 0.4);
  pocket.add(X.box(0.6, 0.9, 0.8, "#4b5563", { m: 0.4, r: 0.6 })); const chute = X.box(0.5, 0.06, 0.5, "#64748b", { m: 0.5 }); chute.position.set(-0.5, 0.75, 0); chute.rotation.z = 0.5; pocket.add(chute);
  X.tag(pocket, "Ачих хэмжүүрт бункер (доод талбай) — скипэнд тогтмол даацыг ачна");
  const oreM = X.mat("#5b544c", { r: 0.95, flat: true });
  // копёр (ган тулгуур)
  const hf = new T.Group(); X.add(hf, XS, YC, ZS); const sm = X.mat("#c2410c", { m: 0.45, r: 0.5 });
  const HF = 3.55, legs = [[-0.9, -0.75], [0.9, -0.75], [-0.9, 0.55], [0.9, 0.55]];
  legs.forEach(([x, z]) => hf.add(seg(rod(X, 0.055, sm), x, 0, z, x * 0.42, HF, z * 0.6)));
  [0.9, 1.8, 2.7].forEach((y) => { const f = y / HF, wv = lerp(0.9, 0.38, f); [[-1, -1, 1, -1], [-1, 1, 1, 1], [-1, -1, -1, 1], [1, -1, 1, 1]].forEach(([a1, b1, a2, b2]) => hf.add(seg(rod(X, 0.03, sm), a1 * wv, y, (b1 < 0 ? -0.75 : 0.55) * lerp(1, 0.6, f), a2 * wv, y, (b2 < 0 ? -0.75 : 0.55) * lerp(1, 0.6, f)))); });
  hf.add(seg(rod(X, 0.04, sm), 0.9, 0, 0.55, 1.9, 0.0, 0.55)); // тулгуур-хөл
  const deck = X.box(1.25, 0.1, 1.1, "#7c2d12", { m: 0.4 }); deck.position.set(0.1, HF, -0.15); hf.add(deck);
  X.tag(hf, "Копёр (босоо амны цамхаг): чиглүүлэх дугуй, буулгах муруй, бункер");
  // буулгах бункер ба муруй
  const bin = new T.Group(); X.add(bin, XS + 1.35, YC + 0.75, ZS); bin.add(X.box(0.8, 0.9, 0.9, "#57534e", { m: 0.3, r: 0.6 })); const scroll = X.box(0.5, 0.05, 0.3, "#9ca3af", { m: 0.6 }); scroll.position.set(-0.45, 1.05, 0); scroll.rotation.z = -0.6; bin.add(scroll);
  X.tag(bin, "Буулгах бункер ба муруй — скип дээд цэгтээ хөмрөгдөж хүдрээ асгана");
  // скипүүд
  const mkSkip = (x) => { const g = new T.Group(); const body = new T.Group(); g.add(body);
    body.add(X.box(0.34, 0.62, 0.34, "#e5e7eb", { m: 0.5, r: 0.45 })); const bail = X.box(0.4, 0.06, 0.08, "#475569", { m: 0.6 }); bail.position.y = 0.68; body.add(bail);
    const ore = X.box(0.3, 0.12, 0.3, oreM); ore.position.y = 0.52; body.add(ore); X.add(g, x, YB, ZS); return { g, body, ore }; };
  const sk = [mkSkip(XS - SR), mkSkip(XS + SR)];
  sk.forEach((s, i) => X.tag(s.g, `Скип ${i ? "Б" : "А"} — масс m_s, даац m_p (жолоогоор чиглэнэ)`));
  // татлагууд (босоо хэсэг, хөвч, доод татлага)
  const rpM = X.mat("#1f2937", { m: 0.5, r: 0.5 });
  const rv = [rod(X, 0.022, rpM), rod(X, 0.022, rpM)].map((m) => X.add(m)), rch = [rod(X, 0.02, rpM), rod(X, 0.02, rpM)].map((m) => X.add(m)), rtl = [rod(X, 0.026, rpM), rod(X, 0.026, rpM)].map((m) => X.add(m));
  const loop = X.add(new T.Mesh(new T.TorusGeometry(SR, 0.026, 8, 24, Math.PI), rpM), XS, 0.4, ZS); loop.rotation.z = Math.PI;
  // чиглүүлэх дугуйнууд (хүрдэт) ба Кёпе шкив
  const wheel = (r) => { const g = new T.Group(); const tor = new T.Mesh(new T.TorusGeometry(r, 0.045, 10, 40), X.mat("#334155", { m: 0.7, r: 0.35 })); g.add(tor);
    for (let i = 0; i < 6; i++) { const s = bar(X, 0.03, 0.03, "#475569", { m: 0.6 }); s.scale.y = r; s.rotation.z = i * TAU / 6; g.add(s); } const hub = X.cyl(0.07, 0.07, 0.12, "#111827", { m: 0.6 }); hub.rotation.x = Math.PI / 2; hub.position.z = -0.06; g.add(hub); return g; };
  const shA = wheel(SR), shB = wheel(SR); X.add(shA, XS, YC + HF + 0.45, ZS - 0.15); X.add(shB, XS + 2 * SR, YC + HF + 0.05, ZS + 0.15);
  const koepeW = wheel(SR); X.add(koepeW, XS, YC + HF + 0.45, ZS); X.tag(koepeW, "Кёпе шкив (үрэлтийн): T₁/T₂ ≤ e^{μα}, μ = 0.25, α = 190°");
  X.tag(shA, "Чиглүүлэх дугуй (D/d ≥ 80)"); X.tag(shB, "Чиглүүлэх дугуй");
  const kMot = new T.Group(); X.add(kMot, XS + 0.15, YC + HF + 0.1, ZS - 0.75); kMot.add(X.box(0.6, 0.45, 0.4, "#1e3a8a", { m: 0.4, r: 0.4 }));
  // өргөх машины байр: хүрд, тоормос, редуктор, хөдөлгүүр
  const XD = -1.45, YD = YC + 0.72, RD = 0.5;
  const house = new T.Group(); X.add(house, XD, YC, -0.45);
  const hw = X.box(2.1, 1.9, 0.08, "#cbd5e1", { r: 0.8 }); hw.position.z = -1.0; house.add(hw);
  const hr = X.box(2.2, 0.08, 2.15, "#64748b", { r: 0.7 }); hr.position.set(0, 1.9, 0.05); house.add(hr);
  const hs = X.box(0.08, 1.9, 2.1, "#cbd5e1", { r: 0.8 }); hs.position.set(1.05, 0, 0); house.add(hs);
  X.tag(house, "Өргөх машины байр (зүсэж харуулав): хүрд, диск тоормос, редуктор, хөдөлгүүр, жолоочийн пульт");
  const drum = new T.Group(); X.add(drum, XD, YD, ZS);
  const dGeo = new T.CylinderGeometry(RD, RD, 0.62, 36); dGeo.rotateX(Math.PI / 2); const [dcv, dc] = canvas(256, 64);
  dc.fillStyle = "#6b7280"; dc.fillRect(0, 0, 256, 64); dc.strokeStyle = "#1f2937"; dc.lineWidth = 3; for (let i = 0; i < 26; i++) { dc.beginPath(); dc.moveTo(0, i * 2.6); dc.lineTo(256, i * 2.6 + 6); dc.stroke(); }
  const dTex = ctex(dcv); const drumBody = new T.Mesh(dGeo, own(X, "#9ca3af", { m: 0.6, r: 0.4, map: dTex })); drum.add(drumBody);
  [-0.33, 0, 0.33].forEach((z) => { const f = X.cyl(RD + 0.08, RD + 0.08, 0.04, "#475569", { m: 0.6, r: 0.35, seg: 36 }); f.rotation.x = Math.PI / 2; f.position.z = z - 0.02; drum.add(f); });
  const dmark = X.box(0.06, 0.06, 0.7, "#f59e0b"); dmark.position.y = RD + 0.02; dmark.position.z = -0.35; drum.add(dmark);
  X.tag(drumBody, "Хос хүрд: нэг татлага дээрээс, нөгөө нь доороос ороогдоно");
  const shaftD = X.cyl(0.06, 0.06, 1.6, "#9ca3af", { m: 0.8, r: 0.25 }); shaftD.rotation.x = Math.PI / 2; shaftD.position.set(XD, YD, ZS - 0.5); X.add(shaftD, XD, YD, ZS - 0.1);
  const brakeM = own(X, "#b91c1c", { m: 0.3, r: 0.5 }), hotM = X.mat("#ef4444", { e: "#7f1d1d", ei: 0.8 });
  const cal = []; [-0.36, 0.36].forEach((z) => [1, -1].forEach((s) => { const c = X.box(0.16, 0.22, 0.12, brakeM); X.add(c, XD + s * 0.3, YD + RD - 0.08, ZS + z); cal.push(c); }));
  X.tag(cal[0], "Диск тоормос (хос хэлхээтэй): момент ≥ 3 × статик");
  const gbx = X.add(X.rbox(0.7, 0.7, 0.45, 0.06, "#334155", { m: 0.3, r: 0.5 }), XD, YC, ZS - 0.95); X.tag(gbx, "Редуктор (бага хурдтай хөдөлгүүрт шаардлагагүй)");
  const mot = X.add(X.cyl(0.32, 0.32, 0.6, "#1e40af", { m: 0.4, r: 0.45 }), XD + 0.65, YD - 0.05, ZS - 0.95); mot.rotation.x = Math.PI / 2; X.tag(mot, "Хөдөлгүүр (VFD-тэй) — RMS чадлаар сонгоно");
  const desk = X.add(X.box(0.6, 0.55, 0.4, "#475569", { r: 0.6 }), XD + 0.55, YC, 0.2); X.tag(desk, "Жолоочийн пульт");
  // гүн заагч ба хурдны самбар (вандан дээр)
  const ind = board(X, 2.6, 3.0, { px: 520, y: 0.9, bg: "#0b1220" }); X.add(ind.g, 1.85, 0, -0.6, -0.12);
  X.tag(ind.g, "Гүн заагч, хурдны диаграмм (жолоочийн пультын давхардсан самбар)");
  // татлагын сорилын машин
  const tt = new T.Group(); X.add(tt, 5.6, 0, -0.4);
  tt.add(X.rbox(1.8, 0.35, 1.0, 0.05, "#334155", { r: 0.5 }));
  [-0.6, 0.6].forEach((x) => { const c = X.cyl(0.07, 0.07, 3.6, "#cbd5e1", { m: 0.85, r: 0.25 }); c.position.set(x, 0.3, 0); tt.add(c); });
  const topX = X.box(1.6, 0.3, 0.5, "#1e40af", { m: 0.4 }); topX.position.y = 3.6; tt.add(topX);
  const midX = X.box(1.5, 0.26, 0.45, "#2563eb", { m: 0.4 }); midX.position.y = 0.9; tt.add(midX);
  const smp = rod(X, 0.05, X.mat("#6b7280", { m: 0.75, r: 0.35 })), smp2 = rod(X, 0.05, X.mat("#6b7280", { m: 0.75, r: 0.35 })); tt.add(smp, smp2); smp2.visible = false;
  const tScr = X.screen(1.0, 0.36, { px: 260, bg: "#0b1a12", init: "0 кН" }); tScr.mesh.position.set(0, 3.98, 0.26); tt.add(tScr.mesh);
  X.tag(tt, "Татлагын дээжийн сунгалтын машин — тасрах хүч F_b-г хэмжинэ");
  X.label("Копёр", [XS, YC + HF + 1.05, ZS]); X.label("Өргөх машин", [XD, YC + 2.15, ZS]); X.label("Гүн заагч", [1.85, 4.15, -0.6]); X.label("Татлагын сорил", [5.6, 4.3, -0.4]);
  const lblS = X.label("", [XS + 1.2, 2.4, 0.75], { cls: "big" });

  /* ---- төлөв ---- */
  let st = "idle", tau = 0, x = 0, v = 0, acc = 0, upA = true, dw = 0, gA = 0, nTr = 0, R1 = rng(newSeed()), seed = newSeed(), tens = null, tq = 0, brk = null, cmp = false, lastRun = null;
  const g15 = gate(15), g8 = gate(8);
  const ks = () => M.tTrip / 14;   // анимацийн хурдасгалт
  function mapY(xx) { return lerp(YB, YT, clamp(xx / M.H, 0, 1)); }
  function place() {
    const yL = mapY(x), yE = mapY(M.H - x), yA = upA ? yL : yE, yB = upA ? yE : yL, kp = M.kp;
    sk[0].g.position.y = yA; sk[1].g.position.y = yB;
    const tipA = st === "dwell" && upA ? Math.sin(Math.min(1, dw / (+P.dw * 0.5)) * Math.PI) * 0.55 : 0, tipB = st === "dwell" && !upA ? Math.sin(Math.min(1, dw / (+P.dw * 0.5)) * Math.PI) * 0.55 : 0;
    sk[0].body.rotation.z = tipA; sk[1].body.rotation.z = -tipB;
    const topY = YC + HF + 0.45;
    seg(rv[0], XS - SR, yA + 0.7, ZS, XS - SR, kp ? topY : YC + HF + 0.45, kp ? ZS : ZS - 0.15);
    seg(rv[1], XS + SR, yB + 0.7, ZS, XS + SR, kp ? topY : YC + HF + 0.05, kp ? ZS : ZS + 0.15);
    seg(rch[0], XS, YC + HF + 0.45 + SR, ZS - 0.15, XD, YD + RD, ZS - 0.15);
    seg(rch[1], XS + 2 * SR, YC + HF + 0.05 + SR, ZS + 0.15, XD - RD, YD, ZS + 0.15);
    seg(rtl[0], XS - SR, 0.4, ZS, XS - SR, yA, ZS); seg(rtl[1], XS + SR, 0.4, ZS, XS + SR, yB, ZS);
    rch.forEach((m) => (m.visible = !kp)); [shA, shB, drum, shaftD, gbx, mot, ...cal].forEach((m) => (m.visible = !kp));
    rtl.forEach((m) => (m.visible = kp)); loop.visible = koepeW.visible = kMot.visible = kp;
    const ang = (upA ? x : -x) / M.H * 7 * TAU;
    drum.rotation.z = ang * 0.3; shA.rotation.z = -ang; shB.rotation.z = ang; koepeW.rotation.z = -ang;
    const loadedA = upA ? st !== "dwell" || dw < +P.dw * 0.3 : st === "dwell" && dw > +P.dw * 0.5;
    sk[0].ore.visible = upA ? (st === "idle" ? x < M.H * 0.5 : loadedA) : st === "dwell" && dw > +P.dw * 0.5;
    sk[1].ore.visible = !upA ? (st === "idle" ? x < M.H * 0.5 : st !== "dwell" || dw < +P.dw * 0.3) : st === "dwell" && dw > +P.dw * 0.5;
    const hot = st === "brake"; cal.forEach((c) => (c.material = hot ? hotM : brakeM));
  }
  function drawInd() {
    ind.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, "ГҮН ЗААГЧ", 20, 26, { f: F(22, 800), c: "#93c5fd" }); txt(c, `${SYSN[M.sys]}`, W - 18, 26, { f: F(16, 700), c: "#cbd5e1", a: "right" });
      const x0 = 60, y0 = 60, hh = H * 0.56, sx = 70;
      c.strokeStyle = "#475569"; c.lineWidth = 2; c.strokeRect(x0, y0, sx, hh); c.strokeRect(x0 + sx + 30, y0, sx, hh);
      for (let i = 0; i <= 10; i++) { const yy = y0 + hh * i / 10; c.beginPath(); c.moveTo(x0 - 8, yy); c.lineTo(x0, yy); c.stroke(); if (i % 2 === 0) txt(c, String(Math.round(M.H * i / 10)), x0 - 12, yy, { f: F(14, 600), c: "#94a3b8", a: "right" }); }
      const dA = upA ? M.H - x : x, dB = M.H - dA, mk = (xx, d, col) => { const yy = y0 + hh * d / M.H; c.fillStyle = col; c.fillRect(xx + 6, yy - 9, sx - 12, 18); };
      mk(x0, dA, "#fbbf24"); mk(x0 + sx + 30, dB, "#38bdf8");
      txt(c, "А", x0 + sx / 2, y0 + hh + 18, { f: F(16, 800), c: "#fbbf24", a: "center" }); txt(c, "Б", x0 + sx * 1.5 + 30, y0 + hh + 18, { f: F(16, 800), c: "#38bdf8", a: "center" });
      const rx = 260; txt(c, `v = ${nf(Math.abs(v), 2)} м/с`, rx, 90, { f: F(28, 800), c: "#7dffb2" }); txt(c, `a = ${nf(acc, 2)} м/с²`, rx, 130, { f: F(20, 700), c: "#cbd5e1" });
      txt(c, `гүн А: ${nf(dA, 0)} м`, rx, 168, { f: F(20, 700), c: "#fbbf24" }); txt(c, `t = ${nf(tau, 1)} / ${nf(M.tRun, 1)} с`, rx, 204, { f: F(18, 600), c: "#cbd5e1" });
      txt(c, st === "brake" ? "АВАРИЙН ТООРМОС" : st === "dwell" ? "АЧИХ / БУУЛГАХ" : st === "run" ? "ӨРГӨЖ БАЙНА" : "ЗОГСОЛТ", rx, 244, { f: F(20, 800), c: st === "brake" ? "#f87171" : "#fde68a" });
      // хурдны диаграмм
      const gy = y0 + hh + 40, gh = H - gy - 14;
      gplot(c, 10, gy, W - 20, gh, [{ pts: M.tr.map((p) => [p[0], p[1]]), c: "#38bdf8", w: 2 }, { pts: st === "run" || st === "brake" ? [[tau, Math.abs(v)]] : [], c: "#fbbf24", dots: 6, line: false }],
        { fs: 13, bg: "#0f172a", grid: "#1e293b", fg: "#94a3b8", lc: "#cbd5e1", yr: [0, M.v * 1.15], xr: [0, M.tRun], xl: "t, с", yl: "v, м/с", b: 32, l: 40 });
    });
  }
  /* ---- график ---- */
  const CV = { v: ["Хурд v, м/с", 1], T: ["Хүрдний момент M, кН·м", 2], P: ["Хөдөлгүүрийн чадал P, кВт", 3] };
  function setChart() {
    const cv = P.cv || "v";
    if (cv === "SF") {
      const req = M.req;
      X.chartCfg({ x: "Гүн H, м", y: "Нөөцийн коэффициент SF", type: "line", series: [{ n: `SF (${M.n}×Ø${M.d} мм)`, c: "#2563eb" }, { n: "SA: 25000/(4000 + H)", c: "#16a34a" }, { n: "Сонгосон H", c: "#e11d48" }], lines: [{ y: req, n: `ПБ: SF ≥ ${req}`, c: "#e11d48" }], xr: [200, 1500] });
      const a = [], b = [];
      for (let H = 200; H <= 1500; H += 25) { const q = M.q; a.push([H, M.Fb / ((M.ms + M.mp + q * H) * GW)]); b.push([H, 25000 / (4000 + H)]); }
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, [[M.H, M.SF]]);
      return;
    }
    const [yl, k] = CV[cv] || CV.v, other = cmp ? model(M.kp ? "drum" : "koepe") : null;
    const ser = [{ n: `Тооцоо (${SYSN[M.sys]})`, c: "#2563eb" }, { n: "Хэмжилт", c: "#f59e0b" }];
    if (other) ser.push({ n: SYSN[other.sys], c: "#16a34a" });
    const lines = cv === "P" ? [{ y: +M.Prms.toFixed(0), n: `P_RMS = ${nf(M.Prms, 0)} кВт`, c: "#e11d48" }, { y: M.Pn, n: `P_n = ${M.Pn} кВт`, c: "#7c3aed" }] : cv === "T" ? [{ y: 0, c: "#94a3b8" }] : [];
    X.chartCfg({ x: "t, с", y: yl, type: "line", series: ser, lines });
    X.plotSet(0, M.tr.map((p) => [p[0], p[k]])); X.plotSet(1, lastRun ? lastRun.map((p) => [p[0], p[k]]) : []);
    if (other) X.plotSet(2, other.tr.map((p) => [p[0], p[k]]));
  }
  function measure(t) { const s = M.st(t), Fk = M.Fst(s.x) + M.Sm * s.a, Tq = Fk * M.R, Pk = Fk * s.v >= 0 ? Fk * s.v / +P.eta : Fk * s.v * +P.eta; return [t, s.v * (1 + R1.g() * 0.004), Tq * (1 + R1.g() * 0.01), Pk * (1 + R1.g() * 0.01)]; }
  function startRun() {
    if (st === "run" || st === "brake") return; if (tens && tens.st === "run") { X.note("Татлагын сорил явагдаж байна", true); return; }
    if (!M.ok) X.note(`SF = ${nf(M.SF, 2)} < ${M.req}: ПБ-аар ийм татлагаар ${P.duty === "ore" ? "ачаа" : "хүн"} өргөхийг зөвшөөрөхгүй — сургалтын горимоор ажиллуулав`, true);
    st = "run"; tau = 0; x = 0; v = 0; dw = 0; lastRun = []; brk = null; X.plotSet(1, []); X.step(0); X.step(4);
  }
  function finishRun(br) {
    nTr++; const r = lastRun;
    if (!br) { X.step(1); X.result(`<b>Мөчлөг дууслаа (${SYSN[M.sys]}).</b> t<sub>мөчлөг</sub> = ${nf(M.tTrip, 1)} с (хурдатгал ${nf(M.ta, 1)} + тогтмол ${nf(M.tc, 1)} + удаашрал ${nf(M.td, 1)} + мөлхөх ${nf(M.tcr, 0)} + ачих/буулгах ${+P.dw} с) → Q = ${nf(M.Q, 0)} т/ц, ${nf(M.Qy / 1e6, 2)} сая т/жил. ` +
      `P<sub>оргил</sub> = ${nf(M.Ppk, 0)} кВт, P<sub>RMS</sub> = ${nf(M.Prms, 0)} кВт → хөдөлгүүр <b>${M.Pn} кВт</b> (оргил/RMS = ${nf(M.Ppk / M.Prms, 2)}${M.Ppk / M.Prms > 2 ? " — 2-оос их, хэт ачааллыг шалга" : ""}). ${M.kp ? "Доод татлага татлагын жинг тэнцвэржүүлж моментыг бараг тогтмол болгов." : `Хүрдний момент татлагын жингээс болж ${nf(M.Tpk, 0)} → ${nf(M.Tmin, 0)} кН·м хүртэл өөрчлөгдөнө${M.Tmin < 0 ? " (төгсгөлд сөрөг — сэргээх тоормослолт)" : ""}.`}`); }
    if (r && r.length) setChart();
  }
  function brakeTest() {
    if (st === "idle" || st === "dwell") { startRun(); brk = { at: M.ta + 0.5 }; X.note("Мөчлөг эхэлж, бүрэн хурдад хүрэхэд аваарын тоормос дарагдана"); return; }
    if (st === "run") brk = { at: tau };
  }
  function brakeResult() {
    const ab = M.ab, okA = ab <= 5, slip = M.kp && ab > M.abLim, sd = brk.v0 * brk.v0 / (2 * ab);
    X.step(5);
    X.result(`<b>Аваарын тоормосны сорил (өгсөж байхад).</b> Тоормосны хүч F<sub>т</sub> = 3 × статик = ${nf(M.Fbr, 0)} кН; удаашрал a<sub>т</sub> = (F<sub>т</sub> + F<sub>ст</sub>)/Σm = ${nf(ab, 2)} м/с² ${okA ? "≤ 5 м/с² — зөвшөөрөгдөнө" : "> 5 м/с² — <b>хэт хүчтэй</b>: татлага сулрах, скип үсрэх аюултай, 2 шатлалт (удирдлагатай) тоормос хэрэгтэй"}; зогсох зам ${nf(sd, 1)} м.` +
      (M.kp ? ` Кёпе: гулсалтгүй хамгийн их удаашрал a<sub>max</sub> = ${nf(M.abLim, 2)} м/с² → ${slip ? "<b>татлага шкив дээр ГУЛСАНА</b>" : "гулсалтгүй"}.` : ""));
    if (slip) X.note("Кёпе: тоормослолтоор татлага шкив дээр гулслаа!", true);
  }
  function tensile() {
    if (tens && tens.st === "run") return;
    const fb = M.Fb1 * (1 + (R1() * 2 - 1) * 0.03);
    tens = { st: "run", fb, F: 0 }; tq = 0; smp.visible = true; smp2.visible = false; X.step(2);
  }
  function placeTens() {
    const F0 = tens ? tens.F : 0, e = tens ? F0 / Math.max(1, tens.fb) * 0.25 : 0;
    const yL = 0.9 + 0.26 - e * 0.6;
    midX.position.y = 0.9 - e * 0.6;
    if (!tens || tens.st !== "broke") { seg(smp, 0, yL, 0, 0, 3.6, 0); smp.scale.x = smp.scale.z = Math.max(0.6, 1 - e * 0.5); }
    else { seg(smp, 0, yL, 0, 0, yL + 0.95, 0); seg(smp2, 0, 3.6 - 0.95, 0, 0, 3.6, 0); smp.scale.x = smp.scale.z = smp2.scale.x = smp2.scale.z = 0.8; }
  }

  const I = {
    title: "Уурхайн машин механизм: босоо амны өргөх төхөөрөмж — хурдны диаграмм, татлагын бат бэх, хөдөлгүүрийн чадал",
    goal: "Өргөх өндөр, скипийн даац, жилийн бүтээмжээр <b>өргөлтийн мөчлөг</b> (хурдатгал, тогтмол хурд, удаашрал, ачих-буулгах)-ийн хурдны диаграмм байгуулж цагийн бүтээмжийг тооцоолох; татлагын шугаман масс, тасрах хүчээр <b>бат бэхийн нөөцийн коэффициент</b>-ийг шалгах; хүрдний моментын диаграммаас <b>эквивалент (RMS) чадал</b>-аар хөдөлгүүр сонгож, хүрдэт ба үрэлтийн (Кёпе) өргүүр, тэнцвэржүүлэх татлагын үр нөлөөг харьцуулах.",
    kit: ["Өргөх төхөөрөмжийн ажиллах загвар: копёр, чиглүүлэх дугуй, хос хүрд/үрэлтийн шкив, редуктор, хөдөлгүүр (VFD), тоормос", "Скип 2 ш, ачих бункер, буулгах муруй", "Гүн заагч, хурд хязгаарлагч", "Татлагын дээж, динамометр", "Секундомер"],
    theory: "<p><b>Мөчлөг:</b> t = t<sub>a</sub> + t<sub>c</sub> + t<sub>d</sub> + t<sub>мөлх</sub> + t<sub>зогс</sub>; трапец диаграмм: H = v²/(2a) + v·t<sub>c</sub> + v²/(2d). Хамгийн их хурд v<sub>max</sub> ≈ (0.3–0.5)·√H (практикт 8–18 м/с), a, d = 0.6–1.0 м/с² (чулуулаг), ≤ 0.75 м/с² (хүн). Энд сүүлийн 5 м-ийг 0.5 м/с-ээр мөлхөнө. Хэрэв H бага бол диаграмм гурвалжин болно.</p>" +
      "<p><b>Бүтээмж:</b> Q = 3600·m<sub>ачаа</sub>/t<sub>мөчлөг</sub> (т/ц); шаардлагатай даац = Q<sub>жил</sub>·k/(цаг·3600/t).</p>" +
      "<p><b>Татлага:</b> q ≈ 0.0038–0.0041·d² кг/м (d — мм); тасрах хүч F<sub>b</sub> ≈ (0.55–0.65)·d²·σ/1770 кН (1770 МПа-д ≈ 0.6·d² кН). Статик нөөцийн коэффициент <b>SF = F<sub>b</sub>/((m<sub>скип</sub> + m<sub>ачаа</sub> + q·H)·g)</b> ≥ 6.5 (ачааны), 7.5 (ачаа-хүн), 9 (хүн) — ПБ; эсвэл гүнээс хамаарах SF = 25000/(4000 + H) (SA). Хүрд: D/d ≥ 80 (Кёпе ≥ 100).</p>" +
      "<p><b>Хүрдний момент</b> (тэнцвэржээгүй): T(t) = [(m<sub>p</sub> + q·(H − 2x))·g + Σm·a]·R, Σm = скипүүд + ачаа + татлага + эргэх хэсгийн шилжүүлсэн масс; доод татлагатай үед статик гишүүн = m<sub>p</sub>·g тогтмол. Уурхайн эсэргүүцэл k = 1.15.</p>" +
      "<p><b>Чадал:</b> P = T·ω/η; <b>P<sub>RMS</sub> = √(ΣP<sub>i</sub>²·t<sub>i</sub>/(Σt<sub>ажил</sub> + t<sub>зогс</sub>/k<sub>хөрг</sub>))</b> (k<sub>хөрг</sub> = 3); оргил/RMS ≤ 1.8–2.</p>" +
      "<p><b>Кёпе (үрэлт):</b> T<sub>1</sub>/T<sub>2</sub> ≤ e<sup>μα</sup> (μ = 0.25, α = π–1.1π) динамик коэффициенттэй; татлагын суналт ΔL = F·L/(E·A) (E ≈ 100–110 ГПа). Аваарын тоормос: удаашрал ≤ 5 м/с² (өгсөхөд). Эрчим хүч ≈ g·H/(3.6·η) кВт·ц/т (H = 1000 м → ≈ 3.2 кВт·ц/т). Оюу Толгойн 2-р босоо ам: гүн ≈ 1284 м (жишээ).</p>" +
      "<p><b>Дүгнэлт:</b> гүн босоо аманд татлага нь өргөж буй хүдрээсээ хүнд болдог тул нэг шатлалт өргүүрийг хөдөлгүүрийн чадал биш, <b>гүн</b> хязгаарлана — тэнцвэржүүлэлт (хос скип, доод татлага) хөдөлгүүрт зөвхөн ачааг өргүүлнэ.</p>",
    safety: "Хурд хязгаарлагч, дээд/доод төгсгөлийн унтраалга, аваарын тоормос, парашют (клеть)-ыг ээлж бүр шалгах; татлагын өдөр тутмын үзлэг, утас тасралтын хэмжээ; босоо амны дохиоллын систем; хүн буулгах үед хурд, хурдатгалын хязгаар.",
    steps: ["Гүн, шаардлагатай бүтээмжийг оруулж скипийн даац, хурдыг сонгоно", "Хурдны диаграмм байгуулж мөчлөгийн хугацаа, бүтээмжийг шалгана", "Татлагын диаметрийг сонгож нөөцийн коэффициентийг тооцоолно", "Момент, чадлын диаграмм гаргаж RMS чадлаар хөдөлгүүр сонгоно", "Загвар өргүүрийг ажиллуулж хэмжилттэй тулгана", "Хүрдэт ба Кёпе системийг харьцуулна"],
    params: [
      { k: "H", n: "Өргөх өндөр (гүн) H", u: "м", min: 200, max: 1500, step: 10, v: 800 },
      { k: "pay", n: "Скипийн даац m_p", u: "т", min: 5, max: 60, step: 1, v: 25 },
      { k: "ms", n: "Скипийн масс m_s", u: "т", min: 5, max: 50, step: 1, v: 20 },
      { k: "v", n: "Хамгийн их хурд v_max", u: "м/с", min: 4, max: 18, step: 0.5, v: 12 },
      { k: "a", n: "Хурдатгал / удаашрал a", u: "м/с²", min: 0.4, max: 1.2, step: 0.05, v: 0.8 },
      { k: "dw", n: "Ачих-буулгах зогсолт", u: "с", min: 8, max: 30, step: 1, v: 15 },
      { k: "d", n: "Татлагын диаметр d", u: "мм", min: 28, max: 64, step: 1, v: 44 },
      { k: "nr", n: "Татлагын тоо n", min: 1, max: 6, step: 1, v: 1 },
      { k: "sys", n: "Систем", opts: [["drum", "Хос хүрдэт (тэнцвэржүүлэх татлагагүй)"], ["koepe", "Кёпе, цамхагт, доод татлагатай"]], v: "drum" },
      { k: "D", n: "Хүрд/шкивийн диаметр D", u: "м", min: 3, max: 6.5, step: 0.1, v: 4.5 },
      { k: "eta", n: "Ашигт үйл η", min: 0.85, max: 0.95, step: 0.01, v: 0.9 },
      { k: "duty", n: "Зориулалт", opts: [["ore", "Ачааны (SF ≥ 6.5)"], ["mix", "Ачаа-хүн (SF ≥ 7.5)"], ["man", "Хүн (SF ≥ 9)"]], v: "ore" },
      { k: "hrs", n: "Жилийн ажлын цаг (жишээ)", u: "ц", min: 3000, max: 7000, step: 100, v: 6000 },
      { k: "cv", n: "График", opts: [["v", "Хурдны диаграмм v(t)"], ["T", "Моментын диаграмм M(t)"], ["P", "Чадал P(t) ба RMS"], ["SF", "SF — гүний хамаарал"]], v: "v" },
    ],
    actions: [{ k: "run", n: "Нэг мөчлөг ажиллуулах", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "tens", n: "Татлагын сунгалтын сорил", icon: "zap" }, { k: "brake", n: "Аваарын тоормосны сорил", icon: "stop" }, { k: "cmp", n: "Системүүдийг харьцуулах", icon: "shuffle" }],
    chart: { x: "t, с", y: "Хурд v, м/с", type: "line", series: [{ n: "Тооцоо", c: "#2563eb" }, { n: "Хэмжилт", c: "#f59e0b" }] },
    cols: ["H, м", "Даац, т", "v, м/с", "t мөчлөг, с", "Q, т/ц", "q·H, т", "SF", "P оргил, кВт", "P RMS, кВт"],
    view: { pos: [-0.6, 6.4, 16.2], target: [-1.2, 3.9, -0.6] },
    reset() {
      st = "idle"; tau = 0; x = 0; v = 0; acc = 0; dw = 0; upA = true; nTr = 0; tens = null; brk = null; cmp = false; lastRun = null; seed = newSeed(); R1 = rng(seed);
      M = model(); smp.visible = true; smp2.visible = false; setS(tScr, "0 кН");
      X.plotClear(); setChart(); X.result(null); place(); placeTens(); drawInd();
    },
    onParam(k) {
      if (k === "cv") { setChart(); return; }
      if (st === "run" || st === "brake") { st = "idle"; x = 0; v = 0; X.note("Параметр өөрчлөгдсөн тул мөчлөгийг зогсоолоо"); }
      M = model(); lastRun = null;
      if (k === "d" || k === "nr" || k === "duty") X.step(2);
      if (k === "sys") { X.step(5); X.note(M.kp ? "Кёпе: шкив копёрын оройд, доод (тэнцвэржүүлэх) татлагатай" : "Хос хүрдэт: татлага хүрдэнд ороогдоно"); }
      if (k === "duty" && P.duty !== "ore" && +P.a > 0.75) X.note("Хүн тээхэд a ≤ 0.75 м/с² байх ёстой", true);
      setChart(); place(); drawInd();
    },
    onAction(k) {
      if (k === "run") startRun();
      else if (k === "brake") brakeTest();
      else if (k === "tens") tensile();
      else if (k === "cmp") {
        cmp = true; const a = model("drum"), b = model("koepe"), row = (n, f, d) => `<tr><td>${n}</td><td>${f(a)}</td><td>${f(b)}</td></tr>`;
        X.result(`<b>Хүрдэт ба Кёпе (H = ${M.H} м, m<sub>p</sub> = ${M.mp} т, ${M.n}×Ø${M.d} мм).</b><table class="lab-mini-t"><tr><th></th><th>Хос хүрдэт</th><th>Кёпе</th></tr>` +
          row("M оргил, кН·м", (m) => nf(m.Tpk, 0)) + row("M хамгийн бага, кН·м", (m) => nf(m.Tmin, 0)) + row("P оргил, кВт", (m) => nf(m.Ppk, 0)) + row("P RMS, кВт", (m) => nf(m.Prms, 0)) + row("Хөдөлгүүр, кВт", (m) => m.Pn) +
          row("Σm (шилж.), т", (m) => nf(m.Sm, 0)) + row("кВт·ц/т", (m) => nf(m.kwh, 2)) + row("D/d (≥)", (m) => `${nf(m.Dd, 0)} (${m.Ddreq})`) + row("Тоормос a, м/с²", (m) => nf(m.ab, 2)) + `</table>` +
          `Доод татлага татлагын жингийн шилжилтийг тэнцвэржүүлдэг тул Кёпегийн P<sub>RMS</sub> ${nf((1 - b.Prms / a.Prms) * 100, 0)} %-иар бага; харин гулсалтын нөхцөл (T₁/T₂ = ${nf(b.rAcc, 2)} ≤ e<sup>μα</sup> = ${nf(EMA, 2)}) хурдатгал, тоормослолтыг хязгаарлана.`);
        if (P.cv === "SF") X.setParam("cv", "P"); setChart(); X.step(5);
      } else if (k === "rec") {
        X.row([M.H, M.mp, +M.v.toFixed(2), +M.tTrip.toFixed(1), Math.round(M.Q), +(M.q * M.H).toFixed(2), +M.SF.toFixed(2), Math.round(M.Ppk), Math.round(M.Prms)]); X.step(3);
      }
    },
    tick(dt) {
      if (st === "run") {
        const k = ks(); tau += dt * k;
        if (brk && tau >= brk.at) { const s = M.st(brk.at); x = s.x; v = s.v; brk.v0 = v; st = "brake"; acc = -M.ab; X.note(`Аваарын тоормос! a = ${nf(M.ab, 2)} м/с²`, M.ab > 5); }
        else if (tau >= M.tRun) { x = M.H; v = 0; acc = 0; st = "dwell"; dw = 0; lastRun.push(measure(M.tRun)); finishRun(false); }
        else { const s = M.st(tau); x = s.x; v = s.v; acc = s.a; if (g15(dt)) { const m = measure(tau); lastRun.push(m); const kk = (CV[P.cv] || CV.v)[1]; if (P.cv !== "SF") X.plot(1, m[0], m[kk]); } }
      } else if (st === "brake") {
        const k = ks(), h = dt * k; v = Math.max(0, v - M.ab * h); x = Math.min(M.H, x + v * h); tau += h;
        if (v <= 0) { st = "idle"; acc = 0; brakeResult(); if (x >= M.H * 0.5) { upA = !upA; x = M.H - x; } }
      } else if (st === "dwell") {
        dw += dt * ks();
        if (dw >= +P.dw) { st = "idle"; upA = !upA; x = 0; dw = 0; }
      }
      if (tens && tens.st === "run") {
        tq += dt; tens.F = tens.fb * ease(clamp(tq / 4, 0, 1)) * (tq < 4 ? 0.98 + 0.02 * Math.min(1, tq / 3.6) : 1);
        if (tq >= 4) { tens.st = "broke"; tens.F = 0; smp2.visible = true;
          const sfm = M.n * tens.fb / M.Wmax, okm = sfm >= M.req;
          X.result(`<b>Татлагын дээж тасарлаа:</b> F<sub>b</sub> = ${nf(tens.fb, 0)} кН (тооцоо 0.6·d² = ${nf(M.Fb1, 0)} кН, зөрүү ${nf((tens.fb / M.Fb1 - 1) * 100, 1)} %). ${M.n} татлагаар SF = ${M.n}·F<sub>b</sub>/W<sub>max</sub> = ${nf(sfm, 2)} ${okm ? "≥" : "<"} ${M.req} → ${okm ? "<b>зөвшөөрнө</b>" : "<b>ЗӨВШӨӨРӨХГҮЙ</b> — d эсвэл n-ийг ихэсгэ, эсвэл даацыг багасга"}.`);
          if (!okm) X.note("Татлагын нөөц хүрэлцэхгүй — ашиглахыг хориглоно", true); }
        setS(tScr, `${nf(tens.F, 0)} кН`); placeTens();
      }
      gA += dt; place(); if (g8(dt)) drawInd();
      setL(lblS, st === "idle" ? `SF = ${nf(M.SF, 2)}${M.ok ? " ✓" : " ✗"}` : `v = ${nf(v, 1)} м/с`);
    },
    read() {
      const m = M, slip = m.kp ? `${nf(m.rAcc, 2)} / ${nf(EMA, 2)}` : "—";
      return [["Мөчлөг t", nf(m.tTrip, 1), "с"], ["Аялал/цаг", nf(3600 / m.tTrip, 1)], ["Бүтээмж Q", nf(m.Q, 0), "т/ц"], ["Жилийн бүтээмж", nf(m.Qy / 1e6, 2), "сая т"], ["Татлагын масс q·H", nf(m.q * m.H, 2), "т"],
        ["Статик ачаалал W_max", nf(m.Wmax, 0), "кН"], ["SF / шаардлага", `${nf(m.SF, 2)} / ${m.req}${m.ok ? " ✓" : " ✗"}`], ["SF (SA томьёо)", nf(m.SFsa, 2)], ["D/d", `${nf(m.Dd, 0)} (≥ ${m.Ddreq})${m.Dd >= m.Ddreq ? "" : " ✗"}`],
        ["M оргил / хамгийн бага", `${nf(m.Tpk, 0)} / ${nf(m.Tmin, 0)}`, "кН·м"], ["P оргил", nf(m.Ppk, 0), "кВт"], ["P RMS", nf(m.Prms, 0), "кВт"], ["Сонгосон хөдөлгүүр", String(m.Pn), "кВт"], ["Хүрдний эргэлт", nf(m.nDrum, 1), "эрг/мин"],
        ["Эрчим хүч", nf(m.kwh, 2), "кВт·ц/т"], ["Кёпе T₁/T₂ / e^μα", slip], ["Гүн (А скип)", nf(upA ? m.H - x : x, 0), "м"], ["v / a", `${nf(Math.abs(v), 2)} / ${nf(acc, 2)}`, "м/с, м/с²"]];
    },
    busy: () => st !== "idle" || (tens && tens.st === "run"),
    snap: () => ({ st, tau, x, v, upA, dw, cmp, tens: tens ? { st: tens.st, fb: tens.fb } : null, run: lastRun ? lastRun.slice(-200) : null, nTr }),
    load(s) {
      if (!s) return; M = model();
      st = ["idle", "run", "dwell", "brake"].includes(s.st) ? s.st : "idle"; tau = +s.tau || 0; x = clamp(+s.x || 0, 0, M.H); v = +s.v || 0; upA = s.upA !== false; dw = +s.dw || 0; cmp = !!s.cmp; nTr = +s.nTr || 0;
      if (st === "brake") brk = { at: tau, v0: v };
      lastRun = Array.isArray(s.run) ? s.run.map((p) => p.map((q) => +q || 0)) : null;
      if (s.tens) { tens = { st: s.tens.st === "broke" ? "broke" : "run", fb: +s.tens.fb || M.Fb1, F: 0 }; tq = tens.st === "run" ? 0 : 4; smp2.visible = tens.st === "broke"; } else tens = null;
      setChart(); place(); placeTens(); drawInd();
    },
    dispose() { dTex.dispose(); stM.map?.dispose(); stM.dispose(); brakeM.dispose(); },
  };
  shadow(hf); shadow(house); shadow(tt);
  return I;
};

/* ======================= hyd — Гидравлик (:pneu — пневматик) хөтлөгчийн стенд ======================= */
// сургалтын босоо самбар (ховилтой хөнгөн цагаан хавтан, хөлтэй): {g, PZ — хавтангийн урд гадаргуу}
function trainer(X) {
  const g = new T.Group(); X.add(g, 0, 0, 0);
  const [cv, c] = canvas(512, 256); c.fillStyle = "#d7dce2"; c.fillRect(0, 0, 512, 256); c.fillStyle = "#a9b1bb"; for (let y = 6; y < 256; y += 21) c.fillRect(0, y, 512, 5);
  const tex = ctex(cv); const pm = own(X, "#ffffff", { m: 0.55, r: 0.4, map: tex }); pm.userData.keep = false;
  const pl = new T.Mesh(new T.BoxGeometry(9.8, 4.5, 0.12), pm); pl.position.set(0.3, 2.95, -1.3); g.add(pl);
  [-4.65, 5.25].forEach((x) => { const p = X.box(0.18, 5.3, 0.18, "#475569", { m: 0.6, r: 0.4 }); p.position.set(x, 0, -1.3); g.add(p); const f = X.box(0.3, 0.06, 1.6, "#334155"); f.position.set(x, 0, -1.0); g.add(f); });
  X.tag(pl, "Сургалтын самбар: элементүүдийг хурдан холбогчтой хоолойгоор угсарна");
  return { g, PZ: -1.24, tex, pm };
}
const VIS = { "32hv": { n: "ISO VG 32 HV", v40: 32, v100: 6.4 }, "46": { n: "ISO VG 46", v40: 46, v100: 6.8 }, "68": { n: "ISO VG 68", v40: 68, v100: 8.6 } };
// Уолтерийн тэгшитгэл: lg lg(ν + 0.7) = A − B·lg T
function walther(o, tC) { const W = (v) => Math.log10(Math.log10(v + 0.7)), l1 = Math.log10(313.15), l2 = Math.log10(373.15), B = (W(o.v40) - W(o.v100)) / (l2 - l1), A = W(o.v40) + B * l1; return 10 ** (10 ** (A - B * Math.log10(tC + 273.15))) - 0.7; }

MM.hyd = (X, sub) => (sub === "pneu" ? MM.pneu(X) : MM.hydr(X));

MM.hydr = (X) => {
  const P = X.p, RHO = 870, CYD = 0.05, CYR = 0.028, A = Math.PI * CYD * CYD / 4, AR = Math.PI * (CYD * CYD - CYR * CYR) / 4, S = 0.3, DH = 0.010, AH = Math.PI * DH * DH / 4;
  const CD = 0.65, AMAX = 1.44e-5, KRV = 1.5, V0A = 1.0, P0A = 40, NA = 1.3, KA = 3;
  const CIRC = { basic: "Энгийн (дросселгүй)", min: "Оролтын дроссель (meter-in)", mout: "Гаралтын дроссель (meter-out)", regen: "Регенератив", acc: "Гидроаккумулятортай" };
  // ---- тооцооны туслахууд (бар, л/мин, Н, м/с) ----
  const nu = () => walther(VIS[P.oil] || VIS["46"], +P.temp);                       // cSt
  const pump = () => P.pump === "pist" ? { Vg: +P.vg, cL: 0.0022, hm: 0.93 } : { Vg: 8, cL: 0.0055, hm: 0.88 };
  const Qth = () => pump().Vg * +P.rpm / 1000;
  const leak = (p) => pump().cL * Math.max(0, p) * Math.min(4, 46 / nu());
  const qrv = (p) => KRV * Math.max(0, p - +P.prv);
  function dpLine(Q, L, d = DH) { if (Q <= 1e-9) return 0; const a = Math.PI * d * d / 4, v = Q / 60000 / a, ny = nu() * 1e-6, Re = v * d / ny, f = Re < 2300 ? 64 / Math.max(Re, 1e-6) : 0.316 / Re ** 0.25; return (f * L / d + 3) * RHO * v * v / 2 / 1e5; }
  const dpV = (Q) => 2.5 * (Q / 20) ** 2;
  const dpT = (Q) => { const ao = AMAX * clamp(+P.thr, 1, 100) / 100, q = Q / 60000; return RHO / 2 * (q / (CD * ao)) ** 2 / 1e5; };
  const pAcc = (V) => (P0A + 1) * (V0A / Math.max(0.02, V0A - V)) ** NA - 1;
  // ---- хэлхээг тухайн агшинд бодох ----
  function solve(pos, x, Voil) {
    const c = P.circ, Qt = Qth(), L = +P.hose, ny = nu(), acc = c === "acc";
    const Fload = (P.dir === "over" ? -1 : 1) * +P.load * 1000;                      // гаргалтын эсрэг (+)
    const out = { v: 0, pp: 0, pc: 0, pr: 0, Qp: 0, Qrv: 0, Ql: 0, Qacc: 0, dpL: 0, dpTh: 0, Qth_: 0, run: false, cav: false, stall: false, Fc: 0, Fag: 0, ny };
    const Qs = (p) => Qt - leak(p) - qrv(p) + (acc ? KA * (pAcc(Voil) - p) : 0);
    const pEq = () => { let a = 0, b = +P.prv + 60; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (Qs(m) > 0) a = m; else b = m; } return (a + b) / 2; };
    if (pos === 0 || (pos > 0 && x >= S - 1e-4) || (pos < 0 && x <= 1e-4)) {
      // зогсолт: тандем төв (P→T) эсвэл цилиндр төгсгөлд тулсан / аккумулятор цэнэглэх (хаалттай төв)
      if (pos === 0 && !acc) { const pc = dpLine(Qt, L) * 2 + dpV(Qt) * 2; out.pp = pc; out.dpL = pc; out.Ql = leak(pc); }
      else { out.pp = pEq(); out.Qrv = qrv(out.pp); out.Ql = leak(out.pp); out.stall = pos !== 0; if (acc) out.Qacc = KA * (out.pp - pAcc(Voil)); }
      out.Fag = pos >= 0 ? Fload : -Fload;
      if (pos > 0) { out.pc = out.pp; out.pr = 0; } else if (pos < 0) { out.pr = out.pp; out.pc = 0; } else { out.pc = Math.max(0, Fload) / A / 1e5; out.pr = Math.max(0, -Fload) / AR / 1e5; }
      out.Fc = pos > 0 ? out.pc * 1e5 * A / 1000 : pos < 0 ? out.pr * 1e5 * AR / 1000 : 0;
      return out;
    }
    const ext = pos > 0, rg = c === "regen" && ext, Fag = ext ? Fload : -Fload;     // хөдөлгөөний эсрэг хүч
    const Ain = rg ? A - AR : ext ? A : AR, Aout = rg ? 0 : ext ? AR : A, mi = c === "min", mo = c === "mout";
    const Ff = 150 + 0.04 * Math.abs(Fag);
    const at = (v) => {
      const Qin = v * Ain * 60000, Qout = v * Aout * 60000;
      const po = rg ? 0 : dpLine(Qout, L) + dpV(Qout) + (mo ? dpT(Qout) : 0);
      const pin = rg ? (Fag + Ff) / Ain / 1e5 : (Fag + Ff + po * 1e5 * Aout) / Ain / 1e5;
      const pp = pin + dpLine(Qin, L) + dpV(Qin) + (mi ? dpT(Qin) : 0);
      return { Qin, Qout, po, pin, pp };
    };
    let lo = 0, hi = Math.max(0.05, (Qt + (acc ? 40 : 0)) / 60000 / Ain * 1.2);
    if (Qs(Math.max(0, at(0).pp)) <= 0) { out.stall = true; hi = 0; }
    for (let i = 0; i < 60 && hi > 0; i++) { const m = (lo + hi) / 2, s = at(m); if (Qs(Math.max(0, s.pp)) - s.Qin > 0) lo = m; else hi = m; }
    let v = (lo + hi) / 2, s = at(v);
    // давхардан урсах ачаалал: бүлүүрийн хөндий вакуумд орвол хурдыг гаралтын урсгал тодорхойлно
    if (!rg && s.pin < -0.8) {
      let a = v, b = 6;
      const g = (vv) => { const Qo = vv * Aout * 60000, po = dpLine(Qo, L) + dpV(Qo) + (mo ? dpT(Qo) : 0); return po * 1e5 * Aout - (-Fag - Ff - 0.8e5 * Ain); };
      if (g(a) < 0) { for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (g(m) < 0) a = m; else b = m; } v = (a + b) / 2; out.run = true; out.cav = true; s = at(v); s.pin = -0.8; s.pp = Math.max(0, dpLine(Math.min(Qt, s.Qin), L)); }
    }
    const pp = Math.max(0, s.pp);
    Object.assign(out, { v, pp, Qrv: qrv(pp), Ql: leak(pp), Fag, Ff });
    out.Qacc = acc ? KA * (pp - pAcc(Voil)) : 0;
    if (ext) { out.pc = s.pin; out.pr = rg ? s.pin : s.po; } else { out.pr = s.pin; out.pc = s.po; }
    out.Fc = (ext ? (rg ? (A - AR) * s.pin : A * s.pin - AR * s.po) : AR * s.pin - A * s.po) * 1e5 / 1000;
    const Qin = Math.min(s.Qin, Qt + 1e3);
    out.dpL = dpLine(Qin, L) + dpV(Qin) + (rg ? 0 : dpLine(s.Qout, L) + dpV(s.Qout));
    out.dpTh = mi ? dpT(s.Qin) : mo ? dpT(s.Qout) : 0; out.Qth_ = mi ? s.Qin : mo ? s.Qout : 0;
    return out;
  }
  function power(o) {
    const pm = pump(), Qt = Qth(), Pin = o.pp * Qt / 600 / pm.hm, use = Math.max(0, o.Fag * o.v) / 1000;
    const thr = o.dpTh * o.Qth_ / 600, rel = o.pp * o.Qrv / 600, line = o.dpL * Math.max(0, Qt - o.Ql - o.Qrv) / 600, lk = o.pp * o.Ql / 600, mech = o.pp * Qt / 600 * (1 / pm.hm - 1), fr = (o.Ff || 0) * o.v / 1000;
    const loss = Math.max(0, Pin - use);
    return { Pin, use, thr, rel, line, lk, mech, fr, loss, eta: Pin > 1e-4 ? use / Pin * 100 : 0, heat: loss * 1000 * 60 / (35 * 1900) };
  }

  /* ---- 3D: самбар, тосны станц, хуваарилагч, дроссель, цилиндр, жин ---- */
  const TR = trainer(X), PZ = TR.PZ;
  const pack = new T.Group(); X.add(pack, -6.35, 0, 0.2);
  pack.add(X.rbox(1.9, 1.15, 1.4, 0.06, "#1d4ed8", { m: 0.35, r: 0.45 }));
  const motor = X.cyl(0.36, 0.36, 1.0, "#334155", { m: 0.45, r: 0.45 }); motor.rotation.z = Math.PI / 2; motor.position.set(0.25, 1.55, -0.1); pack.add(motor);
  const fan = X.box(0.05, 0.6, 0.08, "#94a3b8"); fan.position.set(0.8, 1.55, -0.1); pack.add(fan);
  const pmp = X.cyl(0.22, 0.22, 0.4, "#9ca3af", { m: 0.8, r: 0.3 }); pmp.rotation.z = Math.PI / 2; pmp.position.set(-0.55, 1.55, -0.1); pack.add(pmp);
  const rvB = X.box(0.32, 0.32, 0.3, "#475569", { m: 0.5 }); rvB.position.set(-0.55, 1.15, 0.45); pack.add(rvB);
  const rvK = X.cyl(0.07, 0.07, 0.3, "#111827"); rvK.position.set(-0.55, 1.47, 0.45); pack.add(rvK);
  const flt = X.cyl(0.14, 0.14, 0.5, "#e5e7eb", { m: 0.4 }); flt.position.set(0.6, 1.15, 0.45); pack.add(flt);
  const sight = X.box(0.5, 0.18, 0.02, own(X, "#fbbf24", { op: 0.75 })); sight.position.set(0.3, 0.55, 0.71); pack.add(sight);
  X.tag(pack, "Гидравлик станц: сав 40 л, хөдөлгүүр 1450 эрг/мин, насос, шүүлтүүр, аюулгүйн хавхлага");
  X.tag(rvK, "Аюулгүйн (даралт хязгаарлах) хавхлага — p_RV");
  const gP = gauge(X, { r: 0.33, max: 250, unit: "бар", step: 50 }); X.add(gP.g, -5.6, 2.35, 0.75); X.add(X.cyl(0.03, 0.03, 0.85, "#94a3b8", { m: 0.7 }), -5.6, 1.15, 0.6); X.tag(gP.g, "Насосны манометр p_н");
  const thermo = X.screen(0.6, 0.24, { px: 200, bg: "#0b1a12", init: "40 °C" }); X.add(thermo.mesh, -6.9, 0.92, 0.915);
  // хуваарилагч 4/3
  const valve = new T.Group(); X.add(valve, -1.6, 2.6, PZ + 0.25);
  valve.add(X.rbox(1.0, 0.5, 0.45, 0.04, "#1f2937", { m: 0.5, r: 0.4 }));
  [-0.62, 0.62].forEach((s) => { const so = X.box(0.25, 0.42, 0.4, "#111827", { m: 0.3 }); so.position.set(s, 0.04, 0); valve.add(so); });
  const lever = new T.Group(); lever.position.set(0, 0.5, 0.05); valve.add(lever);
  const lv = X.cyl(0.03, 0.03, 0.75, "#cbd5e1", { m: 0.85, r: 0.25 }); lever.add(lv); const lk = X.sphere(0.08, "#dc2626"); lk.position.y = 0.78; lever.add(lk);
  X.tag(valve, "4/3 хуваарилагч (тандем төв: P→T) — гараар/цахилгаанаар", () => I.onAction("shift"));
  // дроссель-буцах хавхлага (A ба B шугамд)
  const mkThr = (x, y) => { const g = new T.Group(); X.add(g, x, y, PZ + 0.2); g.add(X.rbox(0.55, 0.32, 0.32, 0.04, "#b45309", { m: 0.5, r: 0.4 })); const k = X.cyl(0.11, 0.11, 0.16, "#111827"); k.rotation.x = Math.PI / 2; k.position.set(0, 0.16, 0.2); g.add(k); return { g, k }; };
  const thA = mkThr(0.6, 2.3), thB = mkThr(0.6, 4.15);
  X.tag(thA.g, "Дроссель-буцах хавхлага, A шугам — «оролтын дроссель» хэлхээнд идэвхтэй (улаан бариул)"); X.tag(thB.g, "Дроссель-буцах хавхлага, B шугам — «гаралтын дроссель» хэлхээнд идэвхтэй (улаан бариул)");
  // аккумулятор
  const accG = new T.Group(); X.add(accG, -3.4, 1.0, PZ + 0.3);
  accG.add(X.cyl(0.26, 0.26, 1.2, "#dc2626", { m: 0.4, r: 0.4 })); const accT = X.sphere(0.26, "#dc2626", { m: 0.4 }); accT.position.y = 1.2; accG.add(accT); const accB = X.sphere(0.26, "#dc2626", { m: 0.4 }); accG.add(accB);
  X.tag(accG, "Гидроаккумулятор (мембрант, V₀ = 1 л, азот p₀ = 40 бар): p₀·V₀ⁿ = p₁·V₁ⁿ");
  // манометрүүд (бүлүүр, шток)
  const gC = gauge(X, { r: 0.27, max: 250, unit: "бар", step: 50 }); X.add(gC.g, 1.75, 1.6, PZ + 0.1); X.tag(gC.g, "Манометр — бүлүүрийн хөндий (A)");
  const gR = gauge(X, { r: 0.27, max: 250, unit: "бар", step: 50 }); X.add(gR.g, 1.75, 3.6, PZ + 0.1); X.tag(gR.g, "Манометр — штокийн хөндий (B)");
  // цилиндр Ø50/28, ачааллын жин
  const CX = 3.45, CZ = PZ + 0.5, CY0 = 0.75, CL = 2.45, XV = 2.0;
  const cyl = X.add(X.cyl(0.3, 0.3, CL, "#cbd5e1", { m: 0.8, r: 0.25 }), CX, CY0, CZ); X.tag(cyl, "Хоёр талт цилиндр Ø50/28, ход 300 мм: A = πD²/4, A_r = π(D² − d²)/4");
  [CY0 + 0.05, CY0 + CL - 0.1].forEach((y) => X.add(X.cyl(0.34, 0.34, 0.12, "#64748b", { m: 0.6 }), CX, y, CZ));
  [0.3, CL - 0.3].forEach((y) => { const cl = X.box(0.2, 0.18, 0.72, "#475569", { m: 0.5 }); X.add(cl, CX, CY0 + y, CZ - 0.42); });
  const rodM = rod(X, 0.14, X.mat("#e5e7eb", { m: 0.95, r: 0.12 })); X.add(rodM, CX, CY0 + CL, CZ);
  const plat = new T.Group(); X.add(plat, CX, CY0 + CL, CZ); plat.add(X.box(1.1, 0.1, 0.8, "#374151", { m: 0.5 }));
  const plates = []; for (let i = 0; i < 8; i++) { const w = X.box(0.95, 0.16, 0.7, i % 2 ? "#4b5563" : "#6b7280", { m: 0.6, r: 0.4 }); w.position.y = 0.1 + i * 0.17; plat.add(w); plates.push(w); }
  X.tag(plat, "Ачааллын жин (стек) — ачаалал F, кН");
  [-0.75, 0.75].forEach((dx) => X.add(X.cyl(0.035, 0.035, 5.2, "#94a3b8", { m: 0.85 }), CX + dx, 0, CZ));
  const fArr = arrow(X, "#dc2626", 0.05); X.add(fArr.g, CX + 0.95, CY0 + CL + 0.4, CZ + 0.3);
  // хоолойнууд: улаан — даралт, хөх — буцах, саарал — сул
  const texR = stripeTex(X, "#dc2626", "#fca5a5"), texB = stripeTex(X, "#2563eb", "#93c5fd");
  [texR, texB].forEach((t) => t.repeat.set(26, 1));
  const mR = own(X, "#ffffff", { r: 0.35, map: texR, op: 0.92 }), mB = own(X, "#ffffff", { r: 0.35, map: texB, op: 0.92 }), mI = own(X, "#cbd5e1", { r: 0.3, op: 0.6 });
  const VPx = -1.6, VPy = 2.6, VZ = PZ + 0.5;
  const H = {
    P: X.add(X.tube([[-5.9, 1.55, 0.1], [-5.0, 1.75, 0.6], [-3.6, 2.1, 0.1], [-2.0, 2.2, VZ + 0.05], [VPx - 0.2, VPy, VZ]], 0.05, mI)),
    T: X.add(X.tube([[VPx + 0.2, VPy, VZ], [-1.0, 2.0, VZ + 0.3], [-3.0, 1.3, 0.3], [-5.2, 1.0, 0.9], [-5.9, 1.12, 0.8]], 0.05, mI)),
    A1: X.add(X.tube([[VPx - 0.2, VPy + 0.25, VZ], [-1.6, 3.2, VZ + 0.3], [-0.4, 2.9, VZ + 0.3], [0.33, 2.46, VZ - 0.05]], 0.045, mI)),
    A2: X.add(X.tube([[0.87, 2.46, VZ - 0.05], [1.8, 2.0, VZ + 0.4], [2.9, 1.2, VZ + 0.3], [CX - 0.3, CY0 + 0.3, CZ]], 0.045, mI)),
    B1: X.add(X.tube([[VPx + 0.2, VPy + 0.25, VZ], [-1.2, 3.9, VZ + 0.3], [-0.2, 4.3, VZ + 0.3], [0.33, 4.31, VZ - 0.05]], 0.045, mI)),
    B2: X.add(X.tube([[0.87, 4.31, VZ - 0.05], [2.0, 4.6, VZ + 0.4], [3.0, 3.6, VZ + 0.3], [CX - 0.3, CY0 + CL - 0.3, CZ]], 0.045, mI)),
    AC: X.add(X.tube([[-3.4, 1.0, PZ + 0.3], [-3.2, 0.7, PZ + 0.7], [-2.4, 1.6, VZ + 0.1], [-2.0, 2.2, VZ + 0.05]], 0.045, mI)),
  };
  Object.values(H).forEach((h) => (h.castShadow = false));
  X.tag(H.P, "Даралтын шугам (P)"); X.tag(H.T, "Буцах шугам (T)");
  X.label("Тосны станц", [-6.35, 2.95, 0.2]); X.label("4/3 хуваарилагч", [-1.6, 3.55, PZ + 0.3]); X.label("Цилиндр", [CX + 0.6, 0.6, CZ + 0.3]);
  const lblV = X.label("", [CX, CY0 + CL + 1.9, CZ], { cls: "big" });
  const ov = X.overlay({ title: "ISO 1219 хэлхээ", w: 250, h: 260 });

  /* ---- төлөв ---- */
  let con = false, conT = 0, on = false, pos = 0, x = 0, v = 0, Voil = 0, o = null, pw = null, pqRun = null, R1 = rng(newSeed()), runT = 0, strokeT = null, t0 = 0, sum = 0, ovKey = "";
  const g10 = gate(10), g5 = gate(5);
  const posOf = () => (P.pos === "ext" ? 1 : P.pos === "ret" ? -1 : 0);
  function setChart() {
    const cv = P.cv || "pq";
    if (cv === "pq") {
      X.chartCfg({ x: "p, бар", y: "Q, л/мин", type: "line", series: [{ n: "Насосны шинж (тооцоо)", c: "#2563eb" }, { n: "Хэмжилт", c: "#f59e0b" }], lines: [{ x: +P.prv, n: "p_RV", c: "#e11d48" }] });
      const pts = []; for (let p = 0; p <= +P.prv + 20; p += 2) pts.push([p, Math.max(0, Qth() - leak(p) - qrv(p))]); X.plotSet(0, pts); X.plotSet(1, pqRun ? pqRun.pts : []);
    } else if (cv === "sp") {
      X.chartCfg({ x: "Дросселийн нээлт, %", y: "Цилиндрийн хурд v, м/с", type: "line", series: [{ n: "Эсэргүүцэх ачаалал", c: "#2563eb" }, { n: "Давхардан урсах ачаалал", c: "#e11d48" }, { n: "Одоогийн цэг", c: "#16a34a" }], lines: [] });
      const keep = [P.thr, P.dir], a = [], b = [], p = posOf() || 1;
      for (let t = 5; t <= 100; t += 5) { P.thr = t; P.dir = "res"; a.push([t, solve(p, S / 2, Voil).v]); P.dir = "over"; b.push([t, solve(p, S / 2, Voil).v]); }
      [P.thr, P.dir] = keep; X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, [[+P.thr, Math.abs(solve(p, S / 2, Voil).v)]]);
    } else { X.chartCfg({ x: "Чадлын баланс", y: "P, кВт", type: "line", series: [{ n: "" }], lines: [] }); bars(); }
  }
  function bars() { if ((P.cv || "pq") !== "pw" || !pw) return; X.bars([["Ашигтай", pw.use, "#16a34a"], ["Дроссель", pw.thr, "#f59e0b"], ["Аюулгүйн хав.", pw.rel, "#dc2626"], ["Шугам, хав.", pw.line, "#7c3aed"], ["Алдагдал (leak)", pw.lk, "#0891b2"], ["Насос (мех.)", pw.mech, "#64748b"]]); }
  function drawOv() {
    const key = [P.circ, pos, on, con, o && o.run, o && o.stall, P.thr].join("|"); if (key === ovKey) return; ovKey = key;
    const c = ov.ctx, W = ov.W, Hh = ov.H; c.clearRect(0, 0, W, Hh); c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, Hh);
    const act = on && con, red = "#dc2626", blu = "#2563eb", gry = "#94a3b8", ext = pos > 0, ret = pos < 0;
    const ln = (pts, col, w = 2.5) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); };
    // цилиндр
    c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.strokeRect(150, 20, 70, 34); const px = 160 + 40 * (x / S); c.fillStyle = "#0f172a"; c.fillRect(px, 20, 5, 34); c.fillRect(px + 5, 35, 70 - (px - 150), 4);
    // хуваарилагч
    const vx = 70, vy = 140, bw = 34; ["ext", "neu", "ret"].forEach((k, i) => { c.strokeStyle = "#0f172a"; c.lineWidth = (k === "ext" && ext) || (k === "ret" && ret) || (k === "neu" && pos === 0) ? 3.5 : 1.5; c.strokeRect(vx + i * bw, vy, bw, 30); });
    c.lineWidth = 1.5; c.beginPath(); c.moveTo(vx + 8, vy + 30); c.lineTo(vx + 8, vy + 2); c.moveTo(vx + 26, vy + 30); c.lineTo(vx + 26, vy + 2); c.stroke();
    c.beginPath(); c.moveTo(vx + bw * 2 + 8, vy + 30); c.lineTo(vx + bw * 2 + 26, vy + 2); c.moveTo(vx + bw * 2 + 26, vy + 30); c.lineTo(vx + bw * 2 + 8, vy + 2); c.stroke();
    c.beginPath(); c.moveTo(vx + bw + 8, vy + 22); c.lineTo(vx + bw + 26, vy + 22); c.stroke();
    // насос, сав, аюулгүйн хавхлага
    c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.beginPath(); c.arc(60, 225, 14, 0, TAU); c.stroke(); c.fillStyle = "#0f172a"; c.beginPath(); c.moveTo(54, 218); c.lineTo(66, 218); c.lineTo(60, 211); c.fill();
    c.strokeRect(150, 200, 30, 40); c.beginPath(); c.moveTo(150, 232); c.lineTo(180, 210); c.stroke(); txt(c, "p_RV", 184, 220, { f: F(11, 700) });
    const pC = act ? red : gry, rC = act ? blu : gry;
    ln([[60, 211], [60, 185], [vx + 17, 185], [vx + 17, vy + 30]], pC);
    ln([[60, 185], [165, 185], [165, 200]], act && o && o.Qrv > 0.05 ? red : gry);
    ln([[vx + 51, vy + 30], [vx + 51, 250], [20, 250]], rC); txt(c, "T", 14, 250, { f: F(12, 800) });
    const aC = act && ext ? red : act && ret ? blu : gry, bC = act && ret ? red : act && ext ? blu : gry;
    ln([[vx + 17, vy], [vx + 17, 100], [160, 100], [160, 54]], aC); ln([[vx + 51, vy], [vx + 51, 115], [215, 115], [215, 54]], bC);
    if (P.circ === "min" || P.circ === "mout") { const tx = P.circ === "min" ? 110 : 150, ty = P.circ === "min" ? 100 : 115; c.fillStyle = "#ffffff"; c.fillRect(tx - 9, ty - 9, 18, 18); c.strokeStyle = "#b45309"; c.lineWidth = 2; c.beginPath(); c.moveTo(tx - 7, ty - 6); c.quadraticCurveTo(tx, ty, tx - 7, ty + 6); c.moveTo(tx + 7, ty - 6); c.quadraticCurveTo(tx, ty, tx + 7, ty + 6); c.stroke(); c.beginPath(); c.moveTo(tx - 9, ty + 9); c.lineTo(tx + 9, ty - 9); c.stroke(); }
    if (P.circ === "regen") ln([[215, 115], [215, 128], [160, 128], [160, 100]], act && ext ? red : gry, 1.6);
    if (P.circ === "acc") { ln([[100, 185], [100, 205]], pC); c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.beginPath(); c.ellipse(100, 218, 9, 13, 0, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(91, 218); c.lineTo(109, 218); c.stroke(); }
    txt(c, CIRC[P.circ] || "", 8, 12, { f: F(11, 800), c: "#334155" }); txt(c, o && o.run ? "ДАВХАРДАН УРСАЛТ!" : o && o.stall ? "Зогссон: аюулгүйн хавхлагаар" : "", 8, 70, { f: F(11, 800), c: red });
  }
  function hoseMats() {
    const act = on && con; H.P.material = act ? mR : mI; H.T.material = act ? mB : mI;
    const aM = act && pos > 0 ? mR : act && pos < 0 ? mB : mI, bM = act && pos < 0 ? mR : act && pos > 0 ? (P.circ === "regen" ? mR : mB) : mI;
    H.A1.material = H.A2.material = aM; H.B1.material = H.B2.material = bM; H.AC.material = P.circ === "acc" && act ? mR : mI;
    H.AC.visible = accG.visible = P.circ === "acc"; thA.k.material = P.circ === "min" ? X.mat("#dc2626") : X.mat("#111827"); thB.k.material = P.circ === "mout" ? X.mat("#dc2626") : X.mat("#111827");
    [H.P, H.T, H.A1, H.A2, H.B1, H.B2, H.AC].forEach((h, i) => { h.visible = (i === 6 ? P.circ === "acc" : true) && (con || conT * 7 > i); });
  }
  function update(dt) {
    const p0 = on && con ? pos : 0;
    if (!(on && con)) { o = { v: 0, pp: 0, pc: Math.max(0, (P.dir === "over" ? -1 : 1) * +P.load * 1000) / A / 1e5, pr: 0, Qp: 0, Qrv: 0, Ql: 0, Qacc: 0, dpL: 0, dpTh: 0, Qth_: 0, Fc: 0, Fag: 0, ny: nu() }; pw = power(o); v = lerp(v, 0, clamp(dt * 8, 0, 1)); return; }
    o = solve(p0, x, Voil); pw = power(o);
    const tau = 0.05 + 0.15 * clamp(o.ny / 500, 0, 4), vt = p0 * o.v;
    v += (vt - v) * clamp(dt / tau, 0, 1);
    x = clamp(x + v * dt, 0, S); if ((x >= S && v > 0) || (x <= 0 && v < 0)) v = 0;
    if (P.circ === "acc") Voil = clamp(Voil + o.Qacc / 60 * dt, 0, V0A * 0.9);
  }
  function startStroke() { if (!(on && con)) return; t0 = runT; strokeT = null; }

  const I = {
    title: "Гидравлик, пневматик: гидравлик хөтлөгчийн стенд — насос, аюулгүйн хавхлага, хуваарилагч, цилиндрийн хүч ба хурд",
    goal: "ISO 1219 тэмдэглэгээгээр гидравлик хэлхээ (насос, аюулгүйн хавхлага, 4/3 хуваарилагч, дроссель, хоёр талт цилиндр) угсарч, ачаалал ба зарцуулалтаас <b>даралт, цилиндрийн хүч, хурд</b> хэрхэн хамаарахыг хэмжих; насосны <b>P–Q шинж, эзлэхүүний ашигт үйл</b>-ийг тодорхойлох; оролт/гаралтын дросселийн хурд тохируулга, аюулгүйн хавхлагаар алдагдах чадал (халалт)-ыг үнэлж, хүйтэнд тосны зуурамтгайн нөлөөг судлах.",
    kit: ["Гидравлик сургалтын стенд: шүдэт/аксиал-поршент насос, сав, шүүлтүүр, аюулгүйн хавхлага", "4/3 гар/цахилгаан хуваарилагч, дроссель-буцах хавхлага", "Хоёр талт цилиндр (Ø50/28), ачааллын цилиндр/жин, гидроаккумулятор", "Манометрүүд, зарцуулалт хэмжигч, термометр", "Хурдан холбогчтой хоолой"],
    theory: "<p><b>Насос:</b> Q = V<sub>g</sub>·n·η<sub>v</sub>/1000 (л/мин; V<sub>g</sub> — см³/эрг); гидравлик чадал P = p·Q/600 (кВт; бар, л/мин); хөтлөх чадал = P/(η<sub>v</sub>·η<sub>hm</sub>). Алдагдал (leak) ∝ p/μ → даралт ихсэх, тос шингэрэхэд η<sub>v</sub> буурна.</p>" +
      "<p><b>Цилиндр:</b> A = πD²/4, цагираг A<sub>r</sub> = π(D² − d²)/4; гаргахад F = p·A − p<sub>back</sub>·A<sub>r</sub>, v = Q/A; татахад F = p·A<sub>r</sub>, v = Q/A<sub>r</sub> (хурдан, сул); регенератив: v = Q/(A − A<sub>r</sub>), F = p·(A − A<sub>r</sub>). Үрэлт 3–5 %.</p>" +
      "<p><b>Даралтыг ачаалал тогтооно:</b> p = F/A (+ алдагдал) — аюулгүйн хавхлагын тохиргоо p<sub>RV</sub> хүртэл; илүүдэл урсгал хавхлагаар буцаж дулаан болно: P<sub>алд</sub> = Δp·Q/600.</p>" +
      "<p><b>Дроссель (нүх):</b> Q = C<sub>d</sub>·A<sub>o</sub>·√(2Δp/ρ) (C<sub>d</sub> 0.6–0.7). Оролтын (meter-in) ба гаралтын (meter-out) тохируулга: давхардан урсах ачаалалд гаралтын дроссель/эсрэг тэнцвэржүүлэх хавхлага хэрэгтэй; гаралтын дросселийн үед штокийн талд даралт өсгөгдөнө: p<sub>r</sub> = p·A/A<sub>r</sub>.</p>" +
      "<p><b>Шугамын алдагдал</b> (ламинар): Δp = 32·μ·L·v/d²; Re = v·d/ν (> 2300 турбулент: Блазиус). Тосны ν(T) — Уолтерийн тэгшитгэл: ISO VG 46: 40 °C-д 46 сСт, −10 °C-д ≈ 700–1000+, −30 °C-д ≈ 6000+; −30…−40 °C-д арктикийн VG 22/32 HV тос. Сорох талын p<sub>абс</sub> &lt; ~0.7 бар бол кавитаци.</p>" +
      "<p><b>Аккумулятор:</b> p<sub>0</sub>·V<sub>0</sub><sup>n</sup> = p<sub>1</sub>·V<sub>1</sub><sup>n</sup> (n 1–1.4). Дросселийн удирдлага нь энгийн боловч ачааллыг мэдрэх (load-sensing) системээс ашигт үйл муутай.</p>" +
      "<p><b>Дүгнэлт:</b> гидравликт насос урсгал үүсгэж, ачаалал даралтыг үүсгэнэ; дросселиор эсвэл аюулгүйн хавхлагаар өнгөрсөн литр бүр дулаан болно.</p>",
    safety: "Даралтын дор холбоос салгахгүй — эхлээд даралтыг суллах; нарийн шүршсэн тос арьс нэвтэлнэ (injection injury) — алдагдлыг гараар тэмтрэхгүй; хоолойн ташуурдалт; халуун тос; аккумуляторыг цэнэггүйжүүлэх.",
    steps: ["Схемийн дагуу элементүүдийг хоолойгоор холбож шалгана", "Аюулгүйн хавхлагыг тохируулна", "Насосны даралтыг шатлан өсгөж P–Q шинжийг авна", "Цилиндрийг ачаалалгүй/ачаалалтай гаргаж-татаж даралт, хугацааг хэмжинэ", "Дросселээр хурдыг тохируулж даралтын хуваарилалт, алдагдлыг бүртгэнэ", "Тосны температурыг өөрчилж нөлөөг харьцуулна"],
    params: [
      { k: "pump", n: "Насос", opts: [["gear", "Шүдэт, 8 см³/эрг"], ["pist", "Аксиал-поршент (хувьсах 0–18 см³)"]], v: "gear" },
      { k: "vg", n: "V_g (поршент насос)", u: "см³/эрг", min: 0, max: 18, step: 0.5, v: 12 },
      { k: "rpm", n: "Эргэлт n", u: "эрг/мин", min: 500, max: 1800, step: 10, v: 1450 },
      { k: "prv", n: "Аюулгүйн хавхлагын тохиргоо p_RV", u: "бар", min: 20, max: 250, step: 5, v: 100 },
      { k: "load", n: "Ачаалал F", u: "кН", min: 0, max: 40, step: 0.5, v: 10 },
      { k: "dir", n: "Ачааллын чиглэл", opts: [["res", "Эсэргүүцэх"], ["over", "Давхардан урсах (over-running)"]], v: "res" },
      { k: "thr", n: "Дросселийн нээлт", u: "%", min: 5, max: 100, step: 1, v: 100 },
      { k: "circ", n: "Хэлхээ", opts: Object.entries(CIRC), v: "basic" },
      { k: "pos", n: "Хуваарилагчийн байрлал", opts: [["ext", "Гаргах (P→A, B→T)"], ["neu", "Төв (саармаг)"], ["ret", "Татах (P→B, A→T)"]], v: "neu" },
      { k: "oil", n: "Тос", opts: Object.entries(VIS).map(([k, o]) => [k, o.n]), v: "46" },
      { k: "temp", n: "Тосны температур", u: "°C", min: -30, max: 80, step: 1, v: 40 },
      { k: "hose", n: "Хоолойн урт (шугам бүр)", u: "м", min: 1, max: 20, step: 0.5, v: 3 },
      { k: "cv", n: "График", opts: [["pq", "Насосны P–Q шинж"], ["sp", "Хурд — дросселийн нээлт"], ["pw", "Чадлын баланс"]], v: "pq" },
    ],
    actions: [{ k: "con", n: "Хэлхээ угсрах", icon: "check" }, { k: "pump", n: "Насос асаах", pri: true, icon: "play" }, { k: "shift", n: "Хуваарилагч шилжүүлэх", icon: "shuffle" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "stall", n: "Зогсолтын сорил", icon: "stop" }, { k: "pq", n: "Насосны шинж хэмжих", icon: "timer" }],
    chart: { x: "p, бар", y: "Q, л/мин", type: "line", series: [{ n: "Насосны шинж (тооцоо)", c: "#2563eb" }, { n: "Хэмжилт", c: "#f59e0b" }] },
    cols: ["Горим", "p насос, бар", "p бүлүүр", "p шток", "F, кН", "v, м/с", "Q, л/мин", "P ашигтай, кВт", "Алдагдал, кВт", "η, %"],
    view: { pos: [-1.0, 5.4, 14.8], target: [-0.9, 2.8, -0.6] },
    reset() {
      con = false; conT = 0; on = false; pos = 0; x = 0; v = 0; Voil = 0; pqRun = null; runT = 0; strokeT = null; ovKey = ""; R1 = rng(newSeed());
      X.setParam("pos", "neu"); X.act("pump", { n: "Насос асаах", on: false }); update(0); hoseMats(); X.plotClear(); setChart(); X.result(null); drawOv();
    },
    onParam(k, val) {
      if (k === "pos") { pos = posOf(); startStroke(); }
      if (k === "prv") X.step(1);
      if (k === "thr") X.step(4);
      if (k === "temp" || k === "oil") { X.step(5); const n0 = nu(); if (n0 > 800) X.note(`Тос хэт өтгөн (ν ≈ ${nf(n0, 0)} сСт): сорох талд кавитаци, удаан хөдөлгөөн — тосыг халаах эсвэл VG 32 HV`, true); }
      if (k === "circ" && val === "regen" && pos < 0) X.note("Регенератив холболт зөвхөн гаргахад үйлчилнэ");
      if (k === "pump" && val === "pist") X.note("Поршент насосны V_g-г гулсуураар тохируулна");
      if (k !== "cv") pqRun = k === "prv" || k === "pump" || k === "vg" || k === "rpm" || k === "temp" || k === "oil" ? null : pqRun;
      hoseMats(); setChart(); bars(); drawOv();
    },
    onAction(k) {
      if (k === "con") { if (con) { X.note("Хэлхээ угсрагдсан байна"); return; } conT = 0.001; X.note(`«${CIRC[P.circ]}» хэлхээг угсарч байна…`); }
      else if (k === "pump") {
        if (!con) { X.note("Эхлээд хэлхээг угсарна уу", true); return; }
        on = !on; X.act("pump", { n: on ? "Насос зогсоох" : "Насос асаах", on });
        if (on) { const ps = 1.013 - dpLine(Qth(), 0.6, 0.025); if (ps < 0.7) X.note(`Кавитаци: сорох талын p_абс ≈ ${nf(ps, 2)} бар < 0.7 — насос шуугиж байна`, true); }
      } else if (k === "shift") {
        if (!on) X.note("Насос зогссон байна — хуваарилагчийг шилжүүлсэн ч хөдөлгөөн гарахгүй");
        const nx = pos === 0 ? (x < S / 2 ? "ext" : "ret") : "neu"; X.setParam("pos", nx); pos = posOf(); startStroke(); hoseMats(); drawOv(); X.step(3);
      } else if (k === "stall") {
        if (!(on && con)) { X.note("Насосыг асааж хэлхээг угсарна уу", true); return; }
        X.setParam("pos", "ext"); pos = 1; startStroke(); hoseMats(); X.note("Цилиндр төгсгөлдөө тулахад бүх урсгал аюулгүйн хавхлагаар өнгөрнө");
      } else if (k === "pq") {
        if (!con) { X.note("Эхлээд хэлхээг угсарна уу", true); return; }
        pqRun = { t: 0, pts: [] }; if (P.cv !== "pq") X.setParam("cv", "pq"); setChart(); X.step(2);
      } else if (k === "rec") {
        if (!o) return; const n = () => 1 + R1.g() * 0.01, mode = { 1: "Гаргах", 0: "Төв", "-1": "Татах" }[pos] + (o.stall ? " (тулсан)" : "");
        X.row([mode, +(o.pp * n()).toFixed(1), +(o.pc * n()).toFixed(1), +(o.pr * n()).toFixed(1), +(o.Fc * n()).toFixed(2), +(Math.abs(v) * n()).toFixed(3), +((Qth() - o.Ql - o.Qrv) * n()).toFixed(2), +pw.use.toFixed(3), +pw.loss.toFixed(3), +pw.eta.toFixed(1)]);
        X.step(4);
      }
    },
    tick(dt) {
      runT += dt;
      if (conT > 0 && !con) { conT += dt; if (conT >= 1.2) { con = true; conT = 0; X.step(0); X.note("Хэлхээ угсрагдлаа — холбоосуудыг шалгав"); } hoseMats(); }
      if (pqRun && pqRun.t >= 0) {
        pqRun.t += dt; const pmax = +P.prv + 15, p = Math.min(pmax, pqRun.t / 5 * pmax);
        if (g5(dt)) { const q = Math.max(0, Qth() - leak(p) - qrv(p)) * (1 + R1.g() * 0.006); pqRun.pts.push([+p.toFixed(1), +q.toFixed(3)]); if (P.cv === "pq") X.plot(1, p, q); }
        if (p >= pmax) { const q0 = Qth(), qn = Math.max(0, q0 - leak(+P.prv * 0.9)); pqRun.t = -1; X.result(`<b>Насосны шинж:</b> Q<sub>онол</sub> = V<sub>g</sub>·n/1000 = ${nf(q0, 2)} л/мин; ${nf(+P.prv * 0.9, 0)} бар-д Q = ${nf(qn, 2)} л/мин → η<sub>v</sub> = ${nf(qn / q0 * 100, 1)} % (ν = ${nf(nu(), 0)} сСт). p<sub>RV</sub> = ${+P.prv} бар-аас дээш урсгал огцом буурч, хавхлагаар буцна.`); }
      }
      update(dt);
      const pm = pump(), spin = on ? +P.rpm / 60 * TAU * 0.05 : 0; fan.rotation.x += spin * dt * 6;
      if (on && con) { texR.offset.x -= dt * 2.2 * clamp((Qth() - o.Ql - o.Qrv) / 12, 0.1, 2); texB.offset.x -= dt * 2.2 * clamp(Math.abs(v) / 0.1, 0.1, 2.5); }
      // хөдөлгөөн дууссаныг бүртгэх
      if (on && con && pos !== 0 && strokeT == null && ((pos > 0 && x >= S - 1e-4) || (pos < 0 && x <= 1e-4))) { strokeT = runT - t0; if (strokeT > 0.05) X.note(`Ход дууслаа: t = ${nf(strokeT, 2)} с; одоо урсгал аюулгүйн хавхлагаар (${nf(o.Qrv, 1)} л/мин, ${nf(pw.rel, 2)} кВт дулаан)`); }
      const xv = x / S * XV; seg(rodM, CX, CY0 + CL, CZ, CX, CY0 + CL + 0.35 + xv, CZ); plat.position.y = CY0 + CL + 0.35 + xv;
      const nP = Math.min(8, Math.ceil(+P.load / 5)); plates.forEach((p, i) => (p.visible = i < nP));
      fArr.set(+P.load > 0 ? 0.25 + +P.load / 40 * 1.0 : 0); fArr.g.rotation.z = P.dir === "over" ? 0 : Math.PI; fArr.g.position.y = CY0 + CL + 0.35 + xv + (P.dir === "over" ? 1.6 : 2.6);
      lever.rotation.z = -pos * 0.45; thA.k.rotation.z = thB.k.rotation.z = +P.thr / 100 * 5;
      gP.set(o.pp); gC.set(o.pc); gR.set(o.pr);
      if (g10(dt)) { setS(thermo, `${nf(+P.temp, 0)} °C`); setL(lblV, on && con ? `p = ${nf(o.pp, 0)} бар · v = ${nf(Math.abs(v), 3)} м/с` : con ? "Насос зогссон" : "Хэлхээ угсраагүй"); drawOv(); if (P.cv === "pw") bars(); }
    },
    read() {
      if (!o) return [];
      const Qt = Qth(), Qn = Math.max(0, Qt - o.Ql - o.Qrv), ny = o.ny, ps = 1.013 - dpLine(on ? Qt : 0, 0.6, 0.025);
      const r = [["Насосны урсгал (онол / бодит)", `${nf(Qt, 2)} / ${nf(Qt - o.Ql, 2)}`, "л/мин"], ["η_v насос", nf((Qt - o.Ql) / Math.max(1e-6, Qt) * 100, 1), "%"], ["p насос", nf(o.pp, 1), "бар"], ["p бүлүүр / шток", `${nf(o.pc, 1)} / ${nf(o.pr, 1)}`, "бар"],
        ["Цилиндрийн хүч F", nf(o.Fc, 2), "кН"], ["Хурд v", nf(Math.abs(v), 3), "м/с"], ["Ход (300 мм)", nf(x * 1000, 0), "мм"], ["Ходын хугацаа (тооц.)", o.v > 1e-4 ? nf(S / o.v, 2) : "—", "с"], ["Аюулгүйн хавхлагаар", nf(o.Qrv, 2), "л/мин"],
        ["Чадал: оролт / ашигтай", `${nf(pw.Pin, 3)} / ${nf(pw.use, 3)}`, "кВт"], ["Алдагдал (дроссель / хавхлага)", `${nf(pw.thr, 3)} / ${nf(pw.rel, 3)}`, "кВт"], ["Ашигт үйл η", nf(pw.eta, 1), "%"], ["Тос халах хурд", nf(pw.heat, 2), "°C/мин"], ["ν (тос)", nf(ny, 0), "сСт"]];
      if (P.circ === "acc") r.push(["Аккумулятор: V_тос / p", `${nf(Voil, 2)} л / ${nf(Voil > 0.001 ? pAcc(Voil) : 0, 0)} бар`]);
      if (o.run) r.push(["⚠ Давхардан урсалт", "бүлүүрийн хөндийд вакуум — гаралтын дроссель хэрэгтэй"]);
      if (on && ps < 0.7) r.push(["⚠ Кавитаци", `сорох p_абс ≈ ${nf(ps, 2)} бар`]);
      if (+P.temp < 0 && ny > 400) r.push(["⚠ Хүйтэн асаалт", "өтгөн тос: шугамын их алдагдал"]);
      return r;
    },
    busy: () => on || conT > 0 || (pqRun && pqRun.t >= 0),
    snap: () => ({ con, on, pos, x, v, Voil, pq: pqRun ? pqRun.pts : null }),
    load(s) {
      if (!s) return; con = !!s.con; on = !!s.on && con; pos = clamp(Math.round(+s.pos || 0), -1, 1); x = clamp(+s.x || 0, 0, S); v = +s.v || 0; Voil = clamp(+s.Voil || 0, 0, V0A * 0.9);
      pqRun = Array.isArray(s.pq) ? { t: -1, pts: s.pq.map((p) => [+p[0] || 0, +p[1] || 0]) } : null;
      X.act("pump", { n: on ? "Насос зогсоох" : "Насос асаах", on }); ovKey = ""; update(0); hoseMats(); setChart(); drawOv();
    },
    dispose() { [texR, texB, TR.tex].forEach((t) => t.dispose()); [mR, mB, mI, TR.pm].forEach((m) => m.dispose()); },
  };
  shadow(pack); shadow(valve);
  return I;
};

/* ---------- :pneu — пневматик хөтлөгч ---------- */
MM.pneu = (X) => {
  const P = X.p, PA = 1.013, B = 0.3, CMAX = 1.2, ST = 0.2, FAD = 300, ETA_ISO = 0.55;
  const RODD = { 32: 12, 40: 16, 50: 20, 63: 20 };
  const SEQ = { abab: { n: "A+ B+ A− B− (давхцалгүй)", s: [["A", 1], ["B", 1], ["A", -1], ["B", -1]], jam: -1 }, abba: { n: "A+ B+ B− A− (дохионы давхцал, каскадгүй)", s: [["A", 1], ["B", 1], ["B", -1], ["A", -1]], jam: 2 }, casc: { n: "A+ B+ B− A− (2 бүлгийн каскад)", s: [["A", 1], ["B", 1], ["B", -1], ["A", -1]], jam: -1 } };
  const area = () => { const D = +P.bore / 1000, d = RODD[P.bore] / 1000; return { A: Math.PI * D * D / 4, Ar: Math.PI * (D * D - d * d) / 4 }; };
  // яндангийн дроссельтэй цилиндрийн тогтворжсон хурд (ISO 6358: C, b)
  function speed(dir, F, thr) {
    const { A, Ar } = area(), Ain = dir > 0 ? A : Ar, Aout = dir > 0 ? Ar : A, pin = (+P.ps + PA) * 0.97 * 1e5, Ff = 40 + 0.05 * F;
    const pout = (pin * Ain - PA * 1e5 * (Ain - Aout) - F - Ff) / Aout / 1e5;   // бар абс
    if (!(pout > PA * 1.002)) return { v: 0, pout: Math.max(PA, pout), stall: true };
    const C = CMAX * clamp(thr, 1, 100) / 100, r = PA / pout, Qn = r <= B ? C * pout : C * pout * Math.sqrt(Math.max(0, 1 - ((r - B) / (1 - B)) ** 2));
    return { v: Qn * PA / pout / 1000 / Aout, pout, stall: false, Qn };
  }
  const Fmax = () => (+P.ps * 1e5) * area().A * 0.9;
  const leakQ = () => 1.2 * (+P.leak) ** 2 * (+P.ps + PA) / 7;                          // л/с ANR
  const pIso = (Qlpm) => PA * 1e5 * Qlpm / 60000 * Math.log((+P.ps + PA + 1) / PA) / ETA_ISO / 1000;   // кВт
  function cons(tc) { const { A, Ar } = area(), perCyl = ST * (A + Ar) * (+P.ps + PA) / PA * 1000, n = 60 / Math.max(0.5, tc); return { perCyl, Nlpm: 2 * perCyl * n, n }; }

  /* ---- 3D: самбар, компрессор + ресивер, FRL, хуваарилагчид, 2 цилиндр ---- */
  const TR = trainer(X), PZ = TR.PZ;
  const comp = new T.Group(); X.add(comp, -6.3, 0, 0.3);
  const rec = X.cyl(0.55, 0.55, 2.1, "#dc2626", { m: 0.4, r: 0.4 }); rec.rotation.z = Math.PI / 2; rec.position.set(1.05, 0.75, 0); comp.add(rec);
  [-0.6, 0.6].forEach((x) => { const f = X.box(0.12, 0.25, 0.9, "#334155"); f.position.set(x, 0, 0); comp.add(f); });
  const head = X.box(0.6, 0.55, 0.5, "#475569", { m: 0.5 }); head.position.set(-0.2, 1.3, 0); comp.add(head);
  const cm = X.cyl(0.25, 0.25, 0.55, "#1e3a8a", { m: 0.4 }); cm.rotation.z = Math.PI / 2; cm.position.set(0.45, 1.5, 0); comp.add(cm);
  const fly = X.cyl(0.32, 0.32, 0.06, "#94a3b8", { m: 0.6 }); fly.rotation.x = Math.PI / 2; fly.position.set(-0.2, 1.6, 0.3); comp.add(fly);
  X.tag(comp, `Компрессор + ресивер (FAD ${FAD} л/мин, 50 л) — изотерм чадал P = p₁·Q·ln(p₂/p₁)`);
  const gS = gauge(X, { r: 0.3, max: 10, unit: "бар", step: 2 }); X.add(gS.g, -5.4, 2.05, 0.6); X.add(X.cyl(0.03, 0.03, 1.4, "#94a3b8", { m: 0.7 }), -5.4, 0.55, 0.5); X.tag(gS.g, "Сүлжээний даралт p");
  // FRL
  const frl = new T.Group(); X.add(frl, -3.4, 3.1, PZ + 0.25);
  frl.add(X.box(1.2, 0.3, 0.32, "#cbd5e1", { m: 0.6 }));
  [-0.4, 0, 0.4].forEach((x, i) => { if (i === 1) { const kn = X.cyl(0.11, 0.11, 0.2, "#111827"); kn.position.set(x, 0.3, 0); frl.add(kn); return; } const bowl = X.cyl(0.13, 0.09, 0.62, X.glass()); bowl.position.set(x, -0.62, 0); frl.add(bowl); const liq = X.cyl(0.1, 0.08, 0.14, i ? "#fde68a" : "#e0f2fe", { op: 0.8 }); liq.position.set(x, -0.6, 0); frl.add(liq); });
  const gF = gauge(X, { r: 0.18, max: 10, unit: "бар", step: 2 }); gF.g.position.set(0, 0.15, 0.25); frl.add(gF.g);
  X.tag(frl, "Агаар бэлтгэх блок (FRL): шүүлтүүр-конденсат ялгагч, даралт тохируулагч, тосологч");
  // хуваарилагчид
  const mkV = (x, y, c, nm) => { const g = new T.Group(); X.add(g, x, y, PZ + 0.22); g.add(X.rbox(0.9, 0.32, 0.3, 0.04, c, { m: 0.4 })); const sp = X.box(0.5, 0.06, 0.06, "#e5e7eb", { m: 0.8 }); sp.position.set(0, 0.13, 0.16); g.add(sp); X.tag(g, nm); return { g, sp }; };
  const vA = mkV(-0.9, 3.9, "#334155", "5/2 хуваарилагч (хоёр талт пилот) — A цилиндр"), vB = mkV(-0.9, 1.9, "#334155", "5/2 хуваарилагч (хоёр талт пилот) — B цилиндр");
  const start = new T.Group(); X.add(start, -2.3, 1.15, PZ + 0.22); start.add(X.box(0.4, 0.4, 0.3, "#16a34a", { m: 0.3 })); const btn = X.cyl(0.11, 0.11, 0.12, "#22c55e"); btn.rotation.x = Math.PI / 2; btn.position.set(0, 0.2, 0.2); start.add(btn);
  X.tag(start, "3/2 товчлуурт хавхлага — «Эхлүүлэх»", () => I.onAction("seq"));
  const casc = mkV(-2.3, 2.7, "#7c3aed", "Каскадын 5/2 (бүлэг I/II сэлгэгч)");
  // цилиндрүүд (хэвтээ)
  const mkCyl = (y, nm) => { const g = new T.Group(); X.add(g, 0.7, y, PZ + 0.45);
    const b = X.cyl(0.26, 0.26, 2.3, "#cbd5e1", { m: 0.8, r: 0.25 }); b.rotation.z = -Math.PI / 2; g.add(b);
    [0, 2.3].forEach((x) => { const e = X.box(0.12, 0.62, 0.62, "#475569", { m: 0.5 }); e.position.set(x, -0.31, 0); g.add(e); });
    const r = rod(X, 0.09, X.mat("#e5e7eb", { m: 0.95, r: 0.12 })); g.add(r);
    const tip = X.box(0.2, 0.36, 0.36, "#f59e0b", { m: 0.4 }); g.add(tip);
    [0.0, 2.15].forEach((x) => { const rl = X.box(0.18, 0.3, 0.22, "#0f172a"); rl.position.set(2.5 + x, -0.65, 0); g.add(rl); const wh = X.cyl(0.06, 0.06, 0.1, "#94a3b8"); wh.rotation.x = Math.PI / 2; wh.position.set(2.5 + x, -0.32, 0); g.add(wh); });
    X.tag(g, nm); return { g, r, tip }; };
  const cA = mkCyl(4.2, "Цилиндр A (хоёр талт), төгсгөлийн өнхрөх хөшүүрт a₀/a₁"), cB = mkCyl(2.2, "Цилиндр B (хоёр талт), төгсгөлийн өнхрөх хөшүүрт b₀/b₁");
  // хөх полиуретан хоолой
  const tb = X.mat("#2563eb", { r: 0.45 });
  const tubes = [[[-5.6, 1.4, 0.5], [-4.6, 2.2, 0.2], [-4.1, 3.1, PZ + 0.5]], [[-2.8, 3.1, PZ + 0.5], [-1.9, 3.4, PZ + 0.6], [-1.35, 3.9, PZ + 0.4]], [[-2.8, 3.1, PZ + 0.5], [-2.0, 2.4, PZ + 0.6], [-1.35, 1.9, PZ + 0.4]],
    [[-0.6, 4.05, PZ + 0.4], [0.2, 4.6, PZ + 0.7], [0.7, 4.1, PZ + 0.5]], [[-0.4, 4.05, PZ + 0.4], [1.8, 4.7, PZ + 0.8], [3.0, 4.1, PZ + 0.5]], [[-0.6, 2.05, PZ + 0.4], [0.2, 2.6, PZ + 0.7], [0.7, 2.1, PZ + 0.5]], [[-0.4, 2.05, PZ + 0.4], [1.8, 2.7, PZ + 0.8], [3.0, 2.1, PZ + 0.5]],
    [[-2.3, 1.55, PZ + 0.4], [-2.3, 2.2, PZ + 0.6], [-2.3, 2.7, PZ + 0.4]]];
  tubes.forEach((p) => { const t = X.add(X.tube(p, 0.035, tb)); t.castShadow = false; });
  const leakFx = X.add(X.sphere(0.12, own(X, "#e0f2fe", { op: 0.0 })), -4.6, 2.2, 0.2); leakFx.renderOrder = 4;
  X.label("Компрессор", [-5.6, 2.55, 0.3]); X.label("FRL", [-3.4, 3.7, PZ + 0.3]); X.label("A", [0.4, 4.75, PZ + 0.5]); X.label("B", [0.4, 2.75, PZ + 0.5]);
  const lblP = X.label("", [2.4, 5.45, PZ + 0.5], { cls: "big" });

  /* ---- төлөв ---- */
  let pos = { A: 0, B: 0 }, run = null, tr = [], tRun = 0, last = null, duty = 0, R1 = rng(newSeed()), jam = false;
  const g10 = gate(10), g20 = gate(20);
  function setChart() {
    if ((P.cv || "step") === "step") {
      X.chartCfg({ x: "t, с", y: "Шилжилт, мм", type: "line", series: [{ n: "Цилиндр A", c: "#2563eb" }, { n: "Цилиндр B", c: "#e11d48" }], lines: [], yr: [0, 210] });
      X.plotSet(0, tr.map((p) => [p[0], p[1]])); X.plotSet(1, tr.map((p) => [p[0], p[2]]));
    } else {
      const fm = Fmax(), a = [], h = [], v0 = speed(1, 0, +P.thr).v;
      X.chartCfg({ x: "Ачаалал F, Н", y: "Гаргах хурд v, м/с", type: "line", series: [{ n: "Пневматик (шахагдах)", c: "#2563eb" }, { n: "Гидравлик (хатуу)", c: "#16a34a" }, { n: "Одоогийн цэг", c: "#e11d48" }], lines: [{ x: +fm.toFixed(0), n: "F_max", c: "#e11d48" }], yr: null });
      for (let F = 0; F <= fm * 1.05; F += fm / 40) { a.push([F, speed(1, F, +P.thr).v]); h.push([F, F < fm ? v0 * (1 - 0.03 * F / fm) : 0]); }
      X.plotSet(0, a); X.plotSet(1, h); X.plotSet(2, [[+P.load, speed(1, +P.load, +P.thr).v]]);
    }
  }
  function startSeq() {
    if (run) { X.note("Дараалал явагдаж байна", true); return; }
    if (pos.A > 0.01 || pos.B > 0.01) { pos = { A: 0, B: 0 }; }
    run = { i: 0, t: 0, seq: SEQ[P.seq] || SEQ.abab, k: "seq", done: [] }; tr = []; tRun = 0; jam = false; X.plotSet(0, []); X.plotSet(1, []); X.step(4);
  }
  function single(cylK) { if (run) return; const d = pos[cylK] > 0.5 ? -1 : 1; run = { i: 0, t: 0, seq: { s: [[cylK, d]], jam: -1 }, k: "single", done: [] }; X.step(3); }
  function finish() {
    const tc = run.t, c = cons(tc), F = +P.load, sp = speed(1, F, +P.thr), q = leakQ(), Pl = pIso(q * 60), dutyP = clamp((c.Nlpm + q * 60) / FAD * 100, 0, 100);
    last = { tc, c, sp, Pl, duty: dutyP, kind: run.k };
    if (run.k === "seq") {
      X.step(4);
      X.result(`<b>Дараалал «${run.seq.n}» гүйцэтгэгдлээ:</b> мөчлөг ${nf(tc, 2)} с. Агаарын зарцуулалт (2 цилиндр): Q = s·(A + A<sub>r</sub>)·(p + p<sub>атм</sub>)/p<sub>атм</sub>·n = ${nf(c.Nlpm, 0)} Нл/мин (${nf(c.n, 1)} мөчлөг/мин); компрессорын ачаалал ${nf(dutyP, 0)} %. Ресивер (1 мин, Δp = 1 бар): V ≈ ${nf(c.Nlpm * PA, 0)} л.`);
    } else X.result(`<b>Ход:</b> F<sub>max</sub> = p·A·η = ${nf(Fmax(), 0)} Н; ачаалал ${F} Н-д v = ${nf(sp.v, 3)} м/с, t = ${sp.v > 0 ? nf(ST / sp.v, 2) : "∞"} с. Ачаалал ихсэх тусам гаралтын хөндийн даралт буурч хурд унадаг — агаар шахагддаг тул «зөөлөн» хөтлөгч.`);
    run = null;
  }

  const I = {
    title: "Пневматик хөтлөгч: компрессор, агаар бэлтгэх блок, 5/2 хуваарилагч, цилиндр — хүч, хурд, агаарын зарцуулалт, дарааллын удирдлага",
    goal: "Компрессор, ресивер, <b>агаар бэлтгэх блок (FRL)</b>, 3/2 ба 5/2 хуваарилагч, яндангийн дроссельтэй хоёр цилиндрээс пневматик хэлхээ угсарч <b>цилиндрийн хүч, хурд, ачааллаас хамаарах хурд</b>-ыг хэмжих; мөчлөгийн <b>агаарын зарцуулалт, компрессорын чадал, алдагдлын өртөг</b>-ийг тооцоолох; A+ B+ A− B− ба дохионы давхцалтай A+ B+ B− A− <b>дарааллыг</b> каскадаар шийдвэрлэх; Монголын өвлийн хүйтэнд конденсат хөлдөх эрсдэлийг үнэлэх.",
    kit: ["Компрессор (FAD 300 л/мин) + 50 л ресивер, даралтын реле", "Агаар бэлтгэх блок (FRL): шүүлтүүр, тохируулагч, тосологч", "3/2 ба 5/2 хуваарилагч (товчлуур, өнхрөх хөшүүрэг, пилот), каскадын хавхлага", "Нэг чиглэлийн урсгал тохируулагч (яндангийн дроссель), чимээ намсгагч", "Хоёр талт цилиндр Ø32–63 (2 ш), shuttle (OR) ба хоёр даралтын (AND) хавхлага, хугацааны хавхлага", "Манометр, урсгал хэмжигч, секундомер"],
    theory: "<p><b>Хүч:</b> F = p·A·η (η ≈ 0.9); 6 бар, Ø50 → ≈ 1.06 кН гаргахад. Цилиндрийн хурд нь яндангийн дросселиор гарах агаарын урсгалаар тогтоно (ISO 6358: Q<sub>n</sub> = C·p<sub>1</sub>·√(1 − ((p<sub>2</sub>/p<sub>1</sub> − b)/(1 − b))²), p<sub>2</sub>/p<sub>1</sub> ≤ b бол Q<sub>n</sub> = C·p<sub>1</sub>). Агаар шахагддаг тул <b>хурд ачааллаас хамаарна</b>; бага хурдад «наалдах-гулсах» (stick-slip) үүснэ; яндангийн агаарыг дросселдэх нь зөв.</p>" +
      "<p><b>Агаарын зарцуулалт</b> (чөлөөт агаар): Q = s·(A + A<sub>r</sub>)·(p + p<sub>атм</sub>)/p<sub>атм</sub>·n. Ресивер: V = Q·t·p<sub>атм</sub>/(p<sub>1</sub> − p<sub>2</sub>). Шугамын даралтын уналт.</p>" +
      "<p><b>Шахалтын чадал</b> (изотерм): P = p<sub>1</sub>·Q·ln(p<sub>2</sub>/p<sub>1</sub>); 7 бар-д ≈ 6–7 кВт / (м³/мин). Алдагдал: 6 бар-д 1 мм нүх ≈ 1.2 л/с ≈ 0.4 кВт.</p>" +
      "<p><b>Конденсат:</b> адиабат тэлэлтээр яндан хөрнө (T<sub>2</sub> = T<sub>1</sub>·(p<sub>2</sub>/p<sub>1</sub>)<sup>(k−1)/k</sup>); даралтын шүүдэр цэг — хасах хэмд конденсат, яндан хөлдөнө (Монголын өвөл → хуурайшуулагч, спирт шахагч).</p>" +
      "<p><b>Дараалал:</b> A+ B+ A− B− — дохио давхцахгүй; A+ B+ B− A−-д B+-ийн дохио (a₁) идэвхтэй байхад B−-ийн дохио (b₁) ирж хуваарилагч гацна → <b>каскад</b> (2 бүлэг) эсвэл нэг чиглэлд ажилладаг өнхрөх хөшүүргээр шийднэ.</p>" +
      "<p><b>Дүгнэлт:</b> агаар дамжуулахад хямд ч шахахад үнэтэй (эцсийн ашигт үйл ≈ 10 %) бөгөөд уян — хурдан, энгийн, цэвэр хөдөлгөөнд тохиромжтой, хувьсах ачаалалд нарийн байршуулахад муу.</p>",
    safety: "Цилиндр гэнэт хөдөлж болзошгүй — гараа хөдөлгөөний мужаас зайлуулах; хоолой салвал ташуурдана — даралтыг суллаж байж салгах; яндангийн чимээ (чимээ намсгагч, чихэвч); шахсан агаарыг хэзээ ч арьс руу чиглүүлэхгүй.",
    steps: ["Компрессор, FRL-ийг холбож сүлжээний даралтыг тохируулна", "Цилиндрийн хүчийг F = p·A·η-аар тооцоолж, ачааллыг сонгоно", "Яндангийн дросселиор хурдыг тохируулж, ачааллаас хамаарах хурдыг хэмжинэ", "Цилиндр бүрийн ходын хугацаа, агаарын зарцуулалтыг бүртгэнэ", "A+ B+ A− B− ба A+ B+ B− A− дарааллыг угсарч, давхцлыг каскадаар шийднэ", "Алдагдал, хүйтний нөлөө, компрессорын ачааллыг үнэлнэ"],
    params: [
      { k: "ps", n: "Сүлжээний даралт p", u: "бар", min: 2, max: 8, step: 0.1, v: 6 },
      { k: "bore", n: "Цилиндрийн диаметр", opts: [[32, "Ø32/12"], [40, "Ø40/16"], [50, "Ø50/20"], [63, "Ø63/20"]], v: 50 },
      { k: "load", n: "Ачаалал F", u: "Н", min: 0, max: 1500, step: 10, v: 300 },
      { k: "thr", n: "Яндангийн дроссель", u: "%", min: 5, max: 100, step: 1, v: 50 },
      { k: "leak", n: "Алдагдлын нүх", u: "мм", min: 0, max: 3, step: 0.1, v: 0 },
      { k: "tamb", n: "Орчны температур", u: "°C", min: -30, max: 30, step: 1, v: 15 },
      { k: "seq", n: "Дараалал", opts: Object.entries(SEQ).map(([k, o]) => [k, o.n]), v: "abab" },
      { k: "cv", n: "График", opts: [["step", "Шилжилт–алхмын диаграмм"], ["spd", "Хурд — ачаалал"]], v: "step" },
    ],
    actions: [{ k: "seq", n: "Дараалал эхлүүлэх", pri: true, icon: "play" }, { k: "A", n: "A цилиндр (ход)", icon: "shuffle" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t, с", y: "Шилжилт, мм", type: "line", series: [{ n: "Цилиндр A", c: "#2563eb" }, { n: "Цилиндр B", c: "#e11d48" }] },
    cols: ["Горим", "p, бар", "Ø, мм", "F, Н", "F max, Н", "v, м/с", "t ход, с", "Q, Нл/мин", "Алдагдал, кВт·ц/өдөр"],
    view: { pos: [-0.9, 5.4, 14.2], target: [-0.9, 2.8, -0.6] },
    reset() { pos = { A: 0, B: 0 }; run = null; tr = []; tRun = 0; last = null; jam = false; R1 = rng(newSeed()); X.plotClear(); setChart(); X.result(null); },
    onParam(k) {
      if (k === "ps") X.step(0);
      if (k === "load" || k === "bore") X.step(1);
      if (k === "thr") X.step(2);
      if (k === "leak" || k === "tamb") X.step(5);
      if (k === "tamb" && +P.tamb < 2) X.note("Хасах хэмд конденсат хөлдөнө: хуурайшуулагч (шүүдэр цэг −40 °C), спирт шахагч хэрэгтэй", true);
      if (k === "seq") X.step(4);
      if (k !== "cv" && P.cv === "step") return; setChart();
    },
    onAction(k) {
      if (k === "seq") startSeq();
      else if (k === "A") single("A");
      else if (k === "rec") {
        const F = +P.load, sp = speed(1, F, +P.thr), c = cons(last && last.kind === "seq" ? last.tc : (sp.v > 0 ? 2 * ST / sp.v + 1 : 10)), q = leakQ(), n = () => 1 + R1.g() * 0.01;
        X.row([last && last.kind === "seq" ? "Дараалал" : "Ход A+", +P.ps, +P.bore, F, Math.round(Fmax()), +(sp.v * n()).toFixed(3), sp.v > 0 ? +(ST / sp.v * n()).toFixed(2) : "∞", Math.round(c.Nlpm), +(pIso(q * 60) * 24).toFixed(2)]); X.step(3);
      }
    },
    tick(dt) {
      duty = lerp(duty, run ? 1 : 0.15, clamp(dt * 2, 0, 1)); fly.rotation.z += dt * (6 + duty * 30);
      if (run) {
        run.t += dt; tRun += dt; const [cy, d] = run.seq.s[run.i];
        if (run.i === run.seq.jam) { if (!jam) { jam = true; X.note("Гацлаа: B хуваарилагчид a₁ (B+) ба b₁ (B−) пилот дохио зэрэг ирж байна — каскад хэрэгтэй", true); X.result("<b>Дохионы давхцал.</b> A+ B+ B− A− дараалалд A цилиндр гарсан хэвээр байх тул a₁ дохио B+ пилотыг барьсаар байна; b₁ дохио ирэхэд B хуваарилагч шилжиж чадахгүй. Шийдэл: 2 бүлгийн каскад (бүлэг I: A+ B+, бүлэг II: B− A−) эсвэл нэг чиглэлд ажилладаг (idle-return) өнхрөх хөшүүрэг."); }
          run.jt = (run.jt || 0) + dt; if (run.jt > 2) run = null; }
        else {
          const F = cy === "A" ? +P.load : +P.load * 0.5, sp = speed(d, F, +P.thr); let vv = sp.v;
          if (sp.stall) { X.note(`${cy} цилиндр хөдлөхгүй: ачаалал F_max (${nf(Fmax(), 0)} Н)-аас их`, true); run = null; }
          else {
            if (vv < 0.03) vv *= Math.sin(tRun * 18) > 0.2 ? 2.2 : 0.05;                       // наалдах-гулсах
            pos[cy] = clamp(pos[cy] + d * vv * dt / ST, 0, 1);
            if ((d > 0 && pos[cy] >= 1) || (d < 0 && pos[cy] <= 0)) { run.i++; if (run.i >= run.seq.s.length) finish(); }
          }
        }
        if (g20(dt)) { tr.push([+tRun.toFixed(3), pos.A * 200, pos.B * 200]); if (P.cv === "step") { X.plot(0, tRun, pos.A * 200); X.plot(1, tRun, pos.B * 200); } }
      }
      [[cA, pos.A], [cB, pos.B]].forEach(([c, p]) => { const xe = 2.4 + p * ST * 10; seg(c.r, 2.3, 0, 0, xe, 0, 0); c.tip.position.set(xe, -0.18, 0); });
      vA.sp.position.x = pos.A > 0.5 || (run && run.seq.s[run.i]?.[0] === "A" && run.seq.s[run.i][1] > 0) ? 0.12 : -0.12; vB.sp.position.x = pos.B > 0.5 ? 0.12 : -0.12;
      casc.g.visible = P.seq === "casc"; leakFx.material.opacity = +P.leak > 0 ? 0.25 + 0.15 * Math.sin(tRun * 30 + dt) : 0; leakFx.scale.setScalar(0.5 + +P.leak * 0.5);
      gS.set(+P.ps + 1 - (run ? 0.3 * duty : 0)); gF.set(+P.ps);
      if (g10(dt)) setL(lblP, run ? `A: ${nf(pos.A * 200, 0)} мм · B: ${nf(pos.B * 200, 0)} мм` : `F_max = ${nf(Fmax(), 0)} Н`);
    },
    read() {
      const F = +P.load, sp = speed(1, F, +P.thr), q = leakQ(), Pl = pIso(q * 60), tc = last && last.kind === "seq" ? last.tc : sp.v > 0 ? 2 * ST / sp.v * 2 + 0.4 : 0, c = cons(tc || 10), dutyP = clamp((c.Nlpm + q * 60) / FAD * 100, 0, 100);
      const tEx = (+P.tamb + 273.15) * (PA / (+P.ps + PA)) ** 0.2857 - 273.15;
      const r = [["Хүч F_max = p·A·η", nf(Fmax(), 0), "Н"], ["Ачаалал / F_max", nf(F / Fmax() * 100, 0), "%"], ["Гаргах хурд v", sp.stall ? "зогсонги" : nf(sp.v, 3), sp.stall ? "" : "м/с"], ["Ходын хугацаа", sp.v > 0 ? nf(ST / sp.v, 2) : "—", "с"], ["Яндангийн хөндийн p", nf(sp.pout - PA, 2), "бар"],
        ["Агаарын зарцуулалт", nf(c.Nlpm, 0), "Нл/мин"], ["Компрессорын ачаалал", nf(dutyP, 0), "%"], ["Алдагдал", nf(q, 2), "л/с"], ["Алдагдлын өртөг", nf(Pl * 24, 2), "кВт·ц/өдөр"], ["Яндангийн онолын T", nf(tEx, 0), "°C"]];
      if (sp.v > 0 && sp.v < 0.03) r.push(["⚠ Наалдах-гулсах", "хурд < 0.03 м/с"]);
      if (+P.tamb < 2) r.push(["⚠ Хөлдөлт", "конденсат/яндан хөлдөнө — хуурайшуулагч"]);
      if (jam) r.push(["⚠ Дарааллын гацаа", "дохионы давхцал"]);
      return r;
    },
    busy: () => !!run,
    snap: () => ({ pos, tr: tr.slice(-300), last: last ? { tc: last.tc, kind: last.kind } : null, jam }),
    load(s) { if (!s) return; pos = { A: clamp(+s.pos?.A || 0, 0, 1), B: clamp(+s.pos?.B || 0, 0, 1) }; tr = Array.isArray(s.tr) ? s.tr.map((p) => [+p[0] || 0, +p[1] || 0, +p[2] || 0]) : []; last = s.last ? { tc: +s.last.tc || 0, kind: s.last.kind } : null; jam = !!s.jam; run = null; setChart(); },
    dispose() { TR.tex.dispose(); TR.pm.dispose(); },
  };
  shadow(comp);
  return I;
};

/* ======================= elem — Редуктор, холхивч, голын тооцоо ======================= */
// шүдэт дугуйн хэлбэр (шулуун шүд, тээгийн хялбаршуулсан профиль): z, m (дм), өргөн b (дм), Z тэнхлэгийн дагуу төвлөрсөн
function gearGeo(z, m, b) {
  const rp = m * z / 2, ra = rp + m, rf = Math.max(rp - 1.25 * m, m), s = new T.Shape(), tp = TAU / z;
  for (let k = 0; k < z; k++) {
    const a0 = k * tp - tp / 2, p = [[rf, a0], [rf, a0 + tp * 0.18], [ra, a0 + tp * 0.36], [ra, a0 + tp * 0.64], [rf, a0 + tp * 0.82], [rf, a0 + tp]];
    p.forEach(([r, a], j) => { const x = r * Math.cos(a), y = r * Math.sin(a); if (k === 0 && j === 0) s.moveTo(x, y); else s.lineTo(x, y); });
  }
  const hole = new T.Path(); hole.absarc(0, 0, Math.min(rf * 0.35, 0.25), 0, TAU, true); s.holes.push(hole);
  const g = new T.ExtrudeGeometry(s, { depth: b, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -b / 2); return g;
}
const BRG = {
  "6208": { n: "6208 (бөмбөлөгт, C = 32.5 кН)", C: 32.5, p: 3, d: 40, D: 80, kind: "ball" },
  "22216": { n: "22216 E (бөмбөлгөн өнхрүүшт, C = 270 кН)", C: 270, p: 10 / 3, d: 80, D: 140, kind: "sph" },
  "32216": { n: "32216 (конус өнхрүүшт, C = 240 кН)", C: 240, p: 10 / 3, d: 80, D: 140, kind: "tap" },
};
const OILG = { "150": { n: "ISO VG 150", v40: 150, v100: 14.7 }, "220": { n: "ISO VG 220", v40: 220, v100: 19 }, "320": { n: "ISO VG 320", v40: 320, v100: 24 } };

MM.elem = (X) => {
  const P = X.p, AL = 20 * D2R, E = 210000, MAT = { thr: { n: "Бүрэн хатууруулсан (42CrMo4 QT)", FP: 250, HP: 600 }, case: { n: "Гадаргуу хатууруулсан (цементжүүлсэн)", FP: 450, HP: 1350 } };
  const KEY = (d) => (d <= 44 ? [12, 8] : d <= 58 ? [16, 10] : d <= 75 ? [20, 12] : [22, 14]);
  // ---- загвар ----
  function calc(loadPct, brgK) {
    const z1 = +P.z1, z2 = +P.z2, z3 = +P.z3, z4 = +P.z4, m = +P.m, b1 = +P.b, b2 = 1.5 * +P.b, be = +P.beta * D2R, KA = +P.ka, mis = +P.mis, mt = MAT[P.mat] || MAT.case;
    const i1 = z2 / z1, i2 = z4 / z3, i = i1 * i2, Pn = +P.pw * 1000, nm = +P.n1, lp = (loadPct ?? +P.load) / 100;
    const slip = 0.005 + 0.012 * lp, nin = nm * (1 - slip), nmid = nin / i1, nout = nmid / i2, w = (n) => n * TAU / 60;
    const Tn = Pn / w(nm), T2 = lp * Tn * i * 0.96, P2 = T2 * w(nout);
    const ny = walther(OILG[P.oil] || OILG["220"], tOil);
    const P0 = 9 * (Pn / 1000) ** 0.7 * (nin / 1450) ** 1.4 * (ny / 220) ** 0.3 + 4;          // шаржих, битүүмжлэл (ачаалалгүй)
    const kH = (Kh) => 1 + 0.4 * (Kh - 1.05);
    // үе шат бүрийн хүч, хүчдэл
    const stage = (z, zw, b, T, n) => {
      const d = m * z / Math.cos(be), dw = m * zw / Math.cos(be), u = zw / z, Ft = 2000 * T / d, Fr = Ft * Math.tan(AL) / Math.cos(be), Fa = Ft * Math.tan(be), v = Math.PI * d * n / 60000;
      const Bq = 0.25 * (12 - 8) ** (2 / 3), Aq = 50 + 56 * (1 - Bq), Kv = ((Aq + Math.sqrt(200 * v)) / Aq) ** Bq;
      const fma = mis * b, dl = Math.max(0.5, Ft * KA / (b * 20)), Khb = Math.max(1.05, fma <= 2 * dl ? 1 + fma / (2 * dl) : Math.sqrt(2 * fma / dl));
      const zv = z / Math.cos(be) ** 3, Y = 0.484 - 2.87 / zv, Yb = 1 - +P.beta / 120;
      const sF = Ft * KA * Kv * Khb / (b * m * Y) * Yb, ZH = 2.49 * Math.sqrt(Math.cos(be)), Ze = be > 0 ? 0.8 : 0.9;
      const sH = 189.8 * ZH * Ze * Math.sqrt(Math.cos(be)) * Math.sqrt(Ft * KA * Kv * Khb * (u + 1) / (b * d * u));
      return { d, dw, u, Ft, Fr, Fa, Fn: Math.hypot(Ft, Fr), v, Kv, Khb, Y, sF, sH, SF: mt.FP / sF, SH: mt.HP / sH, a: m * (z + zw) / 2 / Math.cos(be) };
    };
    // ачааллаас хамаарах алдагдал (шүд 1.5 %, холхивч 0.5 %)
    const s2loss = 0.015 * kH(1.05), Pmid = P2 / (1 - s2loss) / (1 - 0.005), Tmid = Pmid / w(nmid);
    const st2 = stage(z3, z4, b2, Tmid, nmid);
    const s1loss = 0.015 * kH(st2.Khb > 1.05 ? 1.05 + (st2.Khb - 1.05) * 0.3 : 1.05), Pin = Pmid / (1 - s1loss) / (1 - 0.005) / (1 - 0.005), Tin = Pin / w(nin);
    const st1 = stage(z1, z2, b1, Tin, nin);
    const P1 = Pin + P0 + (P2 > 0 ? P2 * 0.015 * (kH(st2.Khb) - 1) : 0), T1 = P1 / w(nin), eta = P1 > 0 ? P2 / P1 : 0;
    // завсрын гол: хүч, момент, хотойлт, шпонк
    const br = BRG[brgK || P.brg] || BRG["6208"], dsh = br.d, Ls = b1 + b2 + 60, Rb = st2.Fn * 2 / 3 + st1.Fn / 3, Ra = st2.Fn / 3 + st1.Fn * 2 / 3;
    const Mb = Math.max(Ra, Rb) * Ls / 3, Tm = Tmid * 1000, tauA = 55;
    const dmin = Math.cbrt(16 / (Math.PI * tauA) * Math.sqrt((1.5 * Mb * KA) ** 2 + (1.0 * Tm * KA) ** 2));
    const Ix = Math.PI * dsh ** 4 / 64, aa = 2 * Ls / 3, bb = Ls / 3, defl = st2.Fn * aa * aa * bb * bb / (3 * E * Ix * Ls), slope = st2.Fn * bb * (Ls * Ls - bb * bb) / (6 * E * Ix * Ls);
    const [kb, kh] = KEY(dsh), kl = 1.2 * dsh, tauK = 2 * Tm / (dsh * kb * kl), sigK = 4 * Tm / (dsh * kh * kl);
    // холхивч (завсрын гол, ачаалал K_A-тай)
    const Fr = Math.max(Ra, Rb) * KA / 1000, Fa = (st2.Fa - st1.Fa) * KA / 1000, fa = Math.abs(Fa);
    let Pb; if (br.kind === "ball") Pb = fa / Math.max(Fr, 1e-6) > 0.3 ? 0.56 * Fr + 1.5 * fa : Fr; else if (br.kind === "sph") Pb = fa / Math.max(Fr, 1e-6) <= 0.22 ? Fr + 3.0 * fa : 0.67 * Fr + 4.5 * fa; else Pb = fa / Math.max(Fr, 1e-6) <= 0.43 ? Fr : 0.4 * Fr + 1.4 * fa;
    Pb = Math.max(Pb, 0.01 * br.C);
    const L10h = 1e6 / (60 * nmid) * (br.C / Pb) ** br.p, dm = (br.d + br.D) / 2, ny1 = nmid < 1000 ? 45000 * nmid ** -0.83 * dm ** -0.5 : 4500 * nmid ** -0.5 * dm ** -0.5, kap = ny / ny1;
    const aISO = clamp(kap < 1 ? kap ** 1.3 : kap ** 0.8, 0.1, 3), Lnm = aISO * L10h;
    // V-тууз (d = 125 мм, θ = π, φ = 38°)
    const ek = Math.exp(0.3 * Math.PI / Math.sin(19 * D2R)), Fe = 2 * (T1 / 0.985) / 0.125, Tt = Fe * ek / (ek - 1), Ts = Fe / (ek - 1), vb = Math.PI * 0.125 * nm / 60;
    const lossW = P1 - P2, kA = 2.4 * (Pn / 1000) ** 0.6 + 1.5, tSS = 20 + lossW / kA;
    const worst = st1.SH < st2.SH ? st1 : st2, worstF = st1.SF < st2.SF ? st1 : st2;
    return { i1, i2, i, nin, nmid, nout, nm, slip, Tn, T2, P2, T1, P1, eta, P0, lossW, tSS, st1, st2, worst, worstF, mt, br, dsh, dmin, defl, slope, dlim: 0.01 * m, kb, kh, kl, tauK, sigK, Fr, Fa, Pb, L10h, Lnm, aISO, kap, ny, ny1, Tmid, Ls, Fe, Tt, Ts, vb, ek, Khb: Math.max(st1.Khb, st2.Khb) };
  }
  let tOil = 20, C = calc();

  /* ---- 3D: хөдөлгүүр — V-тууз — редуктор — тоормосны динамометр ---- */
  const GY = 1.75, GX0 = -1.8, ZB = -0.55, steel = X.mat("#aab2bc", { m: 0.85, r: 0.3 }), steel2 = X.mat("#8b939d", { m: 0.85, r: 0.3 });
  X.add(X.rbox(11.5, 0.22, 3.6, 0.05, "#334155", { m: 0.4, r: 0.5 }), -0.8, 0, -0.6);
  let gearsG = null, sc = 1, gs = [], pos = [];
  const shafts = new T.Group(); X.add(shafts);
  const housing = new T.Group(); X.add(housing);
  const cover = new T.Group(); X.add(cover);
  const oil = new T.Group(); X.add(oil);
  function build() {
    kill(gearsG); kill(shafts); kill(housing); kill(cover); kill(oil);
    gearsG = new T.Group(); X.add(gearsG); [shafts, housing, cover, oil].forEach((g) => { g.clear(); X.add(g); });
    const m = +P.m / 100, z = [+P.z1, +P.z2, +P.z3, +P.z4], b1 = +P.b / 100, b2 = 1.5 * +P.b / 100, a1 = m * (z[0] + z[1]) / 2, a2 = m * (z[2] + z[3]) / 2;
    sc = Math.min(1, 3.3 / (a1 + a2 + m * (z[0] + z[3]) / 2 + 2 * m));
    const ms = m * sc, x0 = GX0, x1 = x0 + a1 * sc, x2 = x1 + a2 * sc;
    pos = [[x0, 0.22], [x1, 0.22], [x1, -0.22 - (b2 - b1) * sc / 2], [x2, -0.22 - (b2 - b1) * sc / 2]];
    const wd = [b1, b1, b2, b2].map((v) => Math.max(0.05, v * sc));
    gs = z.map((zz, k) => { const mesh = new T.Mesh(gearGeo(zz, ms, wd[k]), k % 2 ? steel : steel2); mesh.position.set(pos[k][0], GY, ZB + pos[k][1]); gearsG.add(mesh); return mesh; });
    X.tag(gs[0], "z₁ — 1-р шатны жижиг араа (оролтын гол)"); X.tag(gs[1], "z₂ — 1-р шатны том араа"); X.tag(gs[2], "z₃ — 2-р шатны жижиг араа (завсрын гол)"); X.tag(gs[3], "z₄ — 2-р шатны том араа (гаралтын гол)");
    const ra = (k) => ms * z[k] / 2 + ms, left = x0 - ra(0) - 0.25, right = x2 + ra(3) + 0.25, top = GY + Math.max(ra(1), ra(3)) + 0.2, bot = GY - Math.max(ra(1), ra(3)) - 0.25, W = right - left, Hh = top - bot;
    const base = X.box(W + 0.2, Math.max(0.3, bot - 0.22 + 0.2), 1.5, "#3f4a56", { m: 0.5, r: 0.5 }); base.position.set((left + right) / 2, 0.22, ZB); housing.add(base);
    const back = X.box(W, Hh, 0.08, "#4b5563", { m: 0.4, r: 0.5 }); back.position.set((left + right) / 2, bot, ZB - 0.66); housing.add(back);
    const glassM = X.glass(), cv = X.box(W, Hh, 1.3, glassM); cv.position.set((left + right) / 2, bot, ZB); cv.renderOrder = 2; cover.add(cv);
    const lip = X.box(W + 0.12, 0.06, 1.42, "#64748b", { m: 0.6 }); lip.position.set((left + right) / 2, top, ZB); cover.add(lip);
    X.tag(cv, "Тунгалаг таг — шүдний шүргэлт, тос цацалтыг ажиглана (дарж нээ)", () => I.onAction("cover"));
    const om = X.box(W - 0.06, Math.max(0.1, (GY - ra(3) * 0.6) - bot), 1.24, own(X, "#d4a017", { op: 0.55, r: 0.2 })); om.position.set((left + right) / 2, bot + 0.01, ZB); oil.add(om);
    X.tag(om, "Тос (ISO VG) — араа шаржиж цацна (ачаалалгүй алдагдал)");
    [x0, x1, x2].forEach((x, k) => {
      const len = k === 1 ? 1.4 : 2.6, s = X.cyl(0.06 + k * 0.025, 0.06 + k * 0.025, len, steel, { seg: 16 }); s.rotation.x = Math.PI / 2; s.position.set(x, GY, ZB + 0.7 - (k === 1 ? 0 : len - 1.4)); shafts.add(s);
      [0.66, -0.66].forEach((dz) => { const br = new T.Mesh(new T.TorusGeometry(0.13 + k * 0.03, 0.05, 8, 20), X.mat("#1f2937", { m: 0.6 })); br.position.set(x, GY, ZB + dz); shafts.add(br); });
    });
    shadow(housing); shadow(gearsG);
    belt.span(x0);
  }
  // хөдөлгүүр, V-туузан дамжуулга
  const MX = -5.0, BZ = -1.65;
  const motor = new T.Group(); X.add(motor, MX, 0.22, BZ + 0.9);
  const mb = X.cyl(0.55, 0.55, 1.5, "#1d4ed8", { m: 0.4, r: 0.45 }); mb.rotation.x = Math.PI / 2; mb.position.set(0, 1.53, 0); motor.add(mb);
  for (let k = 0; k < 10; k++) { const f = X.box(0.04, 0.18, 1.3, "#1e40af"); const a = k / 10 * TAU; f.position.set(Math.cos(a) * 0.6, 1.53 + Math.sin(a) * 0.6 - 0.09, 0); f.rotation.z = a - Math.PI / 2; motor.add(f); }
  const tb = X.box(0.4, 0.3, 0.45, "#1e3a8a"); tb.position.set(0, 2.05, 0.1); motor.add(tb);
  [-0.45, 0.45].forEach((x) => { const ft = X.box(0.25, 1.0, 1.2, "#1e3a8a"); ft.position.set(x, 0, 0); motor.add(ft); });
  X.tag(motor, "Асинхрон хөдөлгүүр (P, n₁) — тест: 4 кВт, 1450 эрг/мин");
  const pulM = X.mat("#475569", { m: 0.7, r: 0.35 }), pul1 = X.cyl(0.62, 0.62, 0.22, pulM, { seg: 32 }); pul1.rotation.x = Math.PI / 2; X.add(pul1, MX, GY, BZ - 0.11);
  const pul2 = X.cyl(0.62, 0.62, 0.22, pulM, { seg: 32 }); pul2.rotation.x = Math.PI / 2;
  const bTex = stripeTex(X, "#111827", "#374151"); bTex.repeat.set(12, 1); const beltM = own(X, "#ffffff", { r: 0.8, map: bTex });
  const bTop = new T.Mesh(new T.BoxGeometry(1, 0.1, 0.18), beltM), bBot = new T.Mesh(new T.BoxGeometry(1, 0.1, 0.18), beltM); X.add(bTop); X.add(bBot);
  const arcG = new T.TorusGeometry(0.64, 0.06, 6, 20, Math.PI), arcL = new T.Mesh(arcG, beltM), arcR = new T.Mesh(arcG, beltM); arcL.rotation.z = Math.PI / 2; arcR.rotation.z = -Math.PI / 2; X.add(arcL); X.add(arcR);
  const belt = { span(xp) { X.add(pul2, xp, GY, BZ - 0.11); const L = xp - MX; [bTop, bBot].forEach((b, k) => { b.scale.x = L; b.position.set((MX + xp) / 2, GY + (k ? -0.64 : 0.64), BZ - 0.11); }); arcL.position.set(MX, GY, BZ - 0.11); arcR.position.set(xp, GY, BZ - 0.11); } };
  X.tag(bTop, "V-туузан дамжуулга: T₁/T₂ = e^{μθ/sin(φ/2)}, гулсалт 1–2 %");
  // моментын мэдрэгчүүд, тахометр, динамометр, индикатор
  const tq1 = X.screen(1.0, 0.36, { px: 260, bg: "#0b1a12", init: "T₁ —" }), tq2 = X.screen(1.1, 0.36, { px: 260, bg: "#0b1a12", init: "T₂ —" });
  const ts1 = X.add(X.cyl(0.2, 0.2, 0.3, "#f59e0b", { m: 0.4 }), 0, GY, 0); ts1.rotation.x = Math.PI / 2; X.tag(ts1, "Моментын мэдрэгч (тензо) — оролт T₁");
  const ts2 = X.add(X.cyl(0.24, 0.24, 0.34, "#f59e0b", { m: 0.4 }), 0, GY, 0); ts2.rotation.x = Math.PI / 2; X.tag(ts2, "Моментын мэдрэгч — гаралт T₂");
  X.add(tq1.mesh, 0, 0, 0); X.add(tq2.mesh, 0, 0, 0);
  const dyno = new T.Group(); X.add(dyno, 0, 0.22, 0);
  const dd = X.cyl(0.7, 0.7, 0.55, "#7f1d1d", { m: 0.4, r: 0.45 }); dd.rotation.x = Math.PI / 2; dd.position.y = GY - 0.22; dyno.add(dd);
  const ped = X.box(0.9, GY - 0.22 - 0.3, 0.6, "#334155"); dyno.add(ped);
  const armD = X.box(1.4, 0.1, 0.1, "#94a3b8", { m: 0.7 }); armD.position.set(0.7, GY - 0.22, 0.32); dyno.add(armD);
  const cell = X.box(0.18, 0.35, 0.18, "#16a34a"); cell.position.set(1.35, GY - 0.22 - 0.45, 0.32); dyno.add(cell);
  X.tag(dyno, "Тоормосны динамометр (нунтаг/гүйдлийн): хүчний мэдрэгчтэй хөшүүрэг → T₂ = F·l");
  const tach = X.device({ w: 1.3, h: 0.8, d: 0.6, color: "#e5e7eb", screen: { w: 1.0, h: 0.32, y: 0.5, bg: "#0b1a12" } }); X.add(tach.g, 2.6, 0.22, 1.5, -0.3); X.tag(tach.g, "Тахометр / хэмжилтийн блок: n₁, n₂, тосны T");
  const ind = gauge(X, { r: 0.24, max: 0.05, unit: "мм", step: 0.01 }); const indS = X.cyl(0.03, 0.03, 1.4, "#94a3b8", { m: 0.8 }); X.add(indS); X.add(ind.g);
  X.tag(ind.g, "Индикатор (соронзон суурьтай): завсрын голын хотойлт");
  // хүчний сумнууд (задаргаа)
  const aT = arrow(X, "#dc2626"), aR = arrow(X, "#2563eb"), aA = arrow(X, "#16a34a"); [aT, aR, aA].forEach((a) => { X.add(a.g); a.set(0); });
  const lblFt = X.label("", [0, 0, 0]);
  const ov = X.overlay({ title: "Шүдний шүргэлтийн мөр (2-р шат)", w: 240, h: 150, hidden: true, onClose: () => { open = false; } });
  X.label("Редуктор", [GX0 + 1.2, 3.7, ZB]); X.label("Хөдөлгүүр", [MX, 2.9, BZ + 0.9]);
  const lblE = X.label("", [GX0 + 1.2, 4.2, ZB], { cls: "big" });

  /* ---- төлөв ---- */
  let run = false, open = false, ang = 0, angB = 0, R1 = rng(newSeed()), meas = null, recs = [], cTO = 0;
  const g8 = gate(8);
  function placeAux() {
    const xo = pos[3][0], xi = pos[0][0], xm = pos[1][0];
    ts1.position.set(xi, GY, BZ + 0.45); tq1.mesh.position.set(xi - 0.3, GY + 0.75, BZ + 0.5);
    ts2.position.set(xo, GY, ZB - 1.15); dyno.position.set(xo, 0.22, ZB - 2.0); tq2.mesh.position.set(xo + 1.0, GY + 0.9, ZB - 1.6);
    indS.position.set(xm + 0.75, 0.22, ZB + 1.0); ind.g.position.set(xm + 0.75, GY - 0.45, ZB + 1.2);
    const mz = ZB + pos[2][1], mx = (pos[2][0] + pos[3][0]) / 2 + (+P.z3 - +P.z4) * +P.m / 100 * sc / 4, my = GY;
    aT.g.position.set(mx, my, mz + 0.4); aR.g.position.set(mx, my, mz + 0.4); aR.g.rotation.z = Math.PI / 2; aA.g.position.set(mx, my, mz + 0.4); aA.g.rotation.x = Math.PI / 2;
    lblFt.el && (lblFt.pos = [mx, my + 1.1, mz + 0.4]);
  }
  function forces() {
    const k = open ? 1 : 0, s = C.st2, sc2 = 1.2 / Math.max(1, s.Ft);
    aT.set(k * s.Ft * sc2); aR.set(k * s.Fr * sc2); aA.set(k * s.Fa * sc2);
    setL(lblFt, open ? `F_t = ${nf(s.Ft, 0)} Н · F_r = ${nf(s.Fr, 0)} Н · F_a = ${nf(s.Fa, 0)} Н` : ""); lblFt.show(open);
    cover.position.y = open ? 2.6 : 0; cover.visible = true; cover.children.forEach((m) => { if (m.material === X.glass()) m.visible = !open; });
  }
  function drawPattern() {
    const c = ov.ctx, W = ov.W, H = ov.H, Kh = C.st2.Khb, f = clamp(1 / Kh, 0.15, 1), w = (W - 40) * f, shift = (W - 40 - w) * (+P.mis > 0 ? 1 : 0.5);
    c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, W, H); c.fillStyle = "#cbd5e1"; c.fillRect(20, 20, W - 40, H - 60);
    const g = c.createLinearGradient(0, 30, 0, H - 50); g.addColorStop(0, "rgba(30,64,175,0.15)"); g.addColorStop(0.5, "rgba(30,64,175,0.85)"); g.addColorStop(1, "rgba(30,64,175,0.15)");
    c.fillStyle = g; rr(c, 20 + shift, 32, w, H - 84, 10); c.fill();
    if (C.worst.SH < 1 || C.worstF.SF < 1) { c.fillStyle = "#7f1d1d"; for (let i = 0; i < 18; i++) { c.beginPath(); c.arc(20 + shift + w * (0.2 + 0.6 * ((i * 37) % 17) / 17), 40 + (H - 100) * ((i * 23) % 13) / 13, 2.5, 0, TAU); c.fill(); } }
    txt(c, `Шүргэлт ≈ ${nf(f * 100, 0)} % (K_Hβ = ${nf(Kh, 2)})${+P.mis > 0 ? " — шүдний төгсгөлд шилжсэн" : ""}`, 10, H - 14, { f: F(12, 700), c: "#0f172a" });
    txt(c, "өргөн b →", W - 12, 12, { f: F(11, 600), c: "#475569", a: "right" });
  }
  function etaCurve() { const pts = []; for (let l = 5; l <= 150; l += 5) pts.push([l, calc(l).eta * 100]); return pts; }
  function setChart() {
    const cv = P.cv || "eta";
    if (cv === "eta") { X.chartCfg({ x: "Ачаалал, % (нэрлэсэн)", y: "Ашигт үйл η, %", type: "line", series: [{ n: "Загвар", c: "#2563eb" }, { n: "Хэмжилт", c: "#f59e0b" }], lines: [], yr: [40, 100] }); X.plotSet(0, etaCurve()); X.plotSet(1, recs.map((r) => [r[0], r[6]])); }
    else if (cv === "life") {
      X.chartCfg({ x: "lg(ачаалал, %)", y: "L10h, ц (лог)", type: "line", logy: true, series: Object.values(BRG).map((b, k) => ({ n: b.n.split(" (")[0], c: ["#2563eb", "#e11d48", "#16a34a"][k] })), lines: [{ y: 20000, n: "20 000 ц", c: "#7c3aed" }, { y: 50000, n: "50 000 ц", c: "#0891b2" }], yr: null });
      Object.keys(BRG).forEach((k, j) => { const pts = []; for (let l = 20; l <= 150; l += 10) pts.push([Math.log10(l), calc(l, k).L10h]); X.plotSet(j, pts); });
    } else {
      X.chartCfg({ x: "Модуль m, мм", y: "Хүчдэл (2-р шат), МПа", type: "line", series: [{ n: "σ_F (гулзайлт)", c: "#e11d48" }, { n: "σ_H (контакт)", c: "#2563eb" }], lines: [{ y: C.mt.FP, n: "σ_FP", c: "#e11d48" }, { y: C.mt.HP, n: "σ_HP", c: "#2563eb" }, { x: +P.m, n: "m", c: "#64748b" }], yr: null });
      const keep = P.m, a = [], b = []; for (let m = 1.5; m <= 10.001; m += 0.5) { P.m = m; const c = calc(); a.push([m, c.st2.sF]); b.push([m, c.st2.sH]); } P.m = keep; X.plotSet(0, a); X.plotSet(1, b);
    }
  }
  function checks() {
    const c = C, ok = (v) => (v ? "✓" : "✗ сул"), s1 = c.st1, s2 = c.st2;
    X.result(`<b>Тооцооны шалгалт</b> (K<sub>A</sub> = ${+P.ka}, ${c.mt.n}): i = ${nf(c.i1, 2)}·${nf(c.i2, 2)} = <b>${nf(c.i, 2)}</b>, η = ${nf(c.eta * 100, 1)} %.<br>` +
      `Шүд, 1-р шат: σ<sub>F</sub> = ${nf(s1.sF, 0)} МПа (S<sub>F</sub> = ${nf(s1.SF, 2)} ${ok(s1.SF >= 1.4)}), σ<sub>H</sub> = ${nf(s1.sH, 0)} МПа (S<sub>H</sub> = ${nf(s1.SH, 2)} ${ok(s1.SH >= 1.1)}); 2-р шат: σ<sub>F</sub> = ${nf(s2.sF, 0)} (S<sub>F</sub> = ${nf(s2.SF, 2)} ${ok(s2.SF >= 1.4)}), σ<sub>H</sub> = ${nf(s2.sH, 0)} МПа (S<sub>H</sub> = ${nf(s2.SH, 2)} ${ok(s2.SH >= 1.1)}); K<sub>Hβ</sub> = ${nf(s2.Khb, 2)}.<br>` +
      `Завсрын гол (ASME): d<sub>min</sub> = ${nf(c.dmin, 1)} мм ≤ d = ${c.dsh} мм ${ok(c.dmin <= c.dsh)}; хотойлт ${nf(c.defl * 1000, 1)} мкм ≤ 0.01·m = ${nf(c.dlim * 1000, 0)} мкм ${ok(c.defl <= c.dlim)}; налалт ${nf(c.slope * 1000, 2)}·10⁻³ рад ${ok(c.slope < 0.001)}. Шпонк ${c.kb}×${c.kh}×${nf(c.kl, 0)}: τ = ${nf(c.tauK, 1)} МПа ${ok(c.tauK <= 60)}, σ<sub>ж</sub> = ${nf(c.sigK, 1)} МПа ${ok(c.sigK <= 100)}.<br>` +
      `Холхивч ${c.br.n.split(" (")[0]}: P = ${nf(c.Pb, 2)} кН, L<sub>10h</sub> = ${nf(c.L10h, 0)} ц, a<sub>ISO</sub> = ${nf(c.aISO, 2)} (κ = ${nf(c.kap, 2)}) → L<sub>nm</sub> = ${nf(c.Lnm, 0)} ц ${c.Lnm >= 20000 ? "✓ (≥ 20 000 ц)" : "✗ < 20 000 ц"}.`);
    X.step(3); X.step(4); X.step(5);
  }
  function recompute() { C = calc(); }

  const I = {
    title: "Машины эд анги: шүдэт редукторын дамжуулах тоо, ашигт үйл, шүдний бат бэх, голын тооцоо, холхивчийн нөөц",
    goal: "Хоёр шатлалт шүдэт редукторын стендэд оролт/гаралтын эргэлт, моментыг хэмжиж <b>дамжуулах тоо, ашигт үйл</b>-ийг ачааллаас хамааруулан тодорхойлох; шүдний <b>гулзайлтын ба контактын хүчдэл</b>, голын эквивалент хүчдэл ба хотойлт, шпонкийн зүсэлтийг шалгах; холхивчийн эквивалент ачааллаар <b>L<sub>10</sub> нөөц</b>-ийг тооцоолж, V-туузан дамжуулгын гулсалт, суулт–хүлцлийн сонголттой уялдуулан конвейерийн хөтлөгчийн редукторыг зохиох.",
    kit: ["Тунгалаг тагтай хоёр шатлалт цилиндр шүдэт редуктор (z1/z2, модуль 2–4)", "Хөдөлгүүр, V-туузан дамжуулга, тоормосны динамометр", "Моментын мэдрэгч (тензо) 2 ш, тахометр", "Индикатор (хотойлт, шүдний завсар), штангенциркуль, микрометр", "Холхивчийн каталог", "Тосны термометр"],
    theory: "<p><b>Дамжуулах тоо:</b> i = z<sub>2</sub>/z<sub>1</sub> = n<sub>1</sub>/n<sub>2</sub>; нийт i = i<sub>1</sub>·i<sub>2</sub>; T<sub>2</sub> = T<sub>1</sub>·i·η; шүдний хослол η ≈ 0.97–0.99 (шулуун/налуу), холхивч 0.99; шаржих алдагдал ∝ n ба тосны зуурамтгай → бага ачаалалд η муу.</p>" +
      "<p><b>Хүч:</b> F<sub>t</sub> = 2T/d (d = m·z/cos β); F<sub>r</sub> = F<sub>t</sub>·tan α/cos β; F<sub>a</sub> = F<sub>t</sub>·tan β.</p>" +
      "<p><b>Гулзайлт</b> (Льюис/AGMA хялбаршуулсан): σ<sub>F</sub> = F<sub>t</sub>·K<sub>A</sub>·K<sub>v</sub>·K<sub>Hβ</sub>/(b·m·Y) ≤ σ<sub>FP</sub>; <b>контакт</b> (Герц): σ<sub>H</sub> = Z<sub>E</sub>·Z<sub>H</sub>·√(F<sub>t</sub>·K·(u + 1)/(b·d<sub>1</sub>·u)) ≤ σ<sub>HP</sub> (гадаргуу хатууруулсан 1200–1500 МПа, бүрэн хатууруулсан 500–700). Тэнхлэг зөрөлт f<sub>ma</sub> нь шүргэлтийг шүдний төгсгөлд шилжүүлж K<sub>Hβ</sub>-г өсгөнө.</p>" +
      "<p><b>Гол</b> (ASME): d ≥ [(16/(π·τ<sub>зөвш</sub>))·√((K<sub>b</sub>·M)² + (K<sub>t</sub>·T)²)]<sup>1/3</sup>; хотойлт араан дээр ≤ 0.01·m, холхивч дээрх налалт &lt; 0.001 рад; критик эргэлт. <b>Шпонк:</b> τ = 2T/(d·b·l), няцлалт σ = 4T/(d·h·l).</p>" +
      "<p><b>Холхивч:</b> P = X·F<sub>r</sub> + Y·F<sub>a</sub>; L<sub>10</sub> = (C/P)<sup>p</sup>·10⁶ эрг (p = 3 бөмбөлөг, 10/3 өнхрүүш); L<sub>10h</sub> = 10⁶/(60·n)·(C/P)<sup>p</sup>; засварласан L<sub>nm</sub> = a<sub>1</sub>·a<sub>ISO</sub>·L<sub>10</sub> (бохирдол/тослолт, κ = ν/ν<sub>1</sub>); уурхайн конвейерт 20 000–50 000 ц.</p>" +
      "<p><b>V-тууз:</b> T<sub>1</sub>/T<sub>2</sub> = e<sup>μθ/sin(φ/2)</sup>, гулсалт 1–2 %, P = (T<sub>1</sub> − T<sub>2</sub>)·v. <b>Суулт:</b> H7/k6 (араа голд), H7/h6, холхивч k6/H7; барзгар. Ашиглалтын коэффициент K<sub>A</sub> 1.25–1.75 (конвейер), бутлуур 2.0.</p>" +
      "<p><b>Дүгнэлт:</b> редуктор хурдыг моментоор нэг хослолд ~98 %-аар солино, харин нөөцийг холхивчийн куб хууль тодорхойлно: 20 % хэт ачаалал холхивчийн нөөцийг бараг хоёр дахин бууруулна; тэнхлэг зөрөлт шүдэнд түүнээс ч хортой.</p>",
    safety: "Эргэх хэсэгт хамгаалалтын бүрхүүл; хэмжилт, тохируулгыг зогсоож түгжсэний дараа (LOTO); урт үс, ханцуйг хамгаалах; халуун тос, редукторын их жин.",
    steps: ["Шүдний тоо, модулийг тоолж хэмжин дамжуулах тоог тодорхойлно", "Стендийг ажиллуулж оролт, гаралтын момент, эргэлтийг ачааллын 4–5 шатанд хэмжинэ", "Ашигт үйлийг тооцож ачааллаас хамаарлыг байгуулна", "Шүдний гулзайлт, контактын хүчдэлийг зөвшөөрөгдөхтэй харьцуулна", "Голын диаметр, хотойлт, шпонкийг шалгана", "Холхивчийн L10h-ийг тооцож шаардлагатай нөөцтэй харьцуулна"],
    params: [
      { k: "pw", n: "Хөдөлгүүрийн чадал (стенд 4 / төсөл 160)", u: "кВт", min: 0.5, max: 250, step: 0.5, v: 4 },
      { k: "n1", n: "Оролтын эргэлт n₁", u: "эрг/мин", min: 500, max: 3000, step: 10, v: 1450 },
      { k: "z1", n: "z₁ (1-р шат)", min: 12, max: 30, step: 1, v: 17 }, { k: "z2", n: "z₂ (1-р шат)", min: 40, max: 110, step: 1, v: 68 },
      { k: "z3", n: "z₃ (2-р шат)", min: 12, max: 30, step: 1, v: 19 }, { k: "z4", n: "z₄ (2-р шат)", min: 40, max: 110, step: 1, v: 76 },
      { k: "m", n: "Модуль m", u: "мм", min: 1.5, max: 10, step: 0.5, v: 3 },
      { k: "b", n: "Шүдний өргөн b (2-р шат 1.5·b)", u: "мм", min: 10, max: 200, step: 1, v: 30 },
      { k: "beta", n: "Налуу өнцөг β", u: "°", min: 0, max: 25, step: 1, v: 0 },
      { k: "mat", n: "Арааны материал", opts: Object.entries(MAT).map(([k, o]) => [k, o.n]), v: "case" },
      { k: "load", n: "Ачааллын момент", u: "% нэрлэсэн", min: 0, max: 150, step: 5, v: 100 },
      { k: "brg", n: "Холхивч (завсрын гол)", opts: Object.entries(BRG).map(([k, o]) => [k, o.n]), v: "6208" },
      { k: "oil", n: "Тос", opts: Object.entries(OILG).map(([k, o]) => [k, o.n]), v: "220" },
      { k: "ka", n: "Ашиглалтын коэффициент K_A", min: 1, max: 2, step: 0.05, v: 1.5 },
      { k: "mis", n: "Тэнхлэг зөрөлт", u: "мм/м", min: 0, max: 1, step: 0.05, v: 0 },
      { k: "cv", n: "График", opts: [["eta", "η — ачаалал"], ["life", "L10h — ачаалал (лог)"], ["str", "Шүдний хүчдэл — модуль"]], v: "eta" },
    ],
    actions: [{ k: "run", n: "Стенд ажиллуулах", pri: true, icon: "play" }, { k: "step", n: "Ачааллыг шатлах (+25 %)", icon: "plus" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "cover", n: "Таг нээх (шүргэлт, хүч)", icon: "eye" }, { k: "chk", n: "Тооцоо шалгах", icon: "check" }, { k: "brg", n: "Холхивч сонгох", icon: "tag" }],
    chart: { x: "Ачаалал, % (нэрлэсэн)", y: "Ашигт үйл η, %", type: "line", series: [{ n: "Загвар", c: "#2563eb" }, { n: "Хэмжилт", c: "#f59e0b" }] },
    cols: ["Ачаалал, %", "n₁", "n₂, эрг/мин", "T₁", "T₂, Н·м", "i", "η, %", "Тосны T, °C"],
    view: { pos: [0.6, 5.6, 9.6], target: [-0.8, 1.8, -1.0] },
    reset() {
      run = false; open = false; tOil = 20; recs = []; meas = null; R1 = rng(newSeed()); recompute(); build(); placeAux(); forces(); ov.show(false);
      X.act("run", { n: "Стенд ажиллуулах", on: false }); X.act("cover", { n: "Таг нээх (шүргэлт, хүч)", on: false }); X.plotClear(); setChart(); X.result(null);
    },
    onParam(k) {
      recompute();
      if (["z1", "z2", "z3", "z4", "m", "b"].includes(k)) { build(); placeAux(); X.step(0); }
      if (k === "load") X.step(1);
      if (k === "mis" && +P.mis > 0.2) X.note(`Тэнхлэг зөрөлт: K_Hβ = ${nf(C.Khb, 2)} — шүргэлт шүдний төгсгөлд шилжлээ`, true);
      if (open) { forces(); drawPattern(); }
      setChart();
    },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { n: run ? "Стенд зогсоох" : "Стенд ажиллуулах", on: run }); if (run) X.step(1); }
      else if (k === "step") { const nl = +P.load >= 150 ? 25 : Math.min(150, Math.round((+P.load + 25) / 25) * 25); X.setParam("load", nl); I.onParam("load", nl); if (!run) X.note("Стенд зогссон байна — хэмжихийн тулд ажиллуулна уу"); }
      else if (k === "rec") {
        if (!run || !meas) { X.note("Стендийг ажиллуулж хэмжилт тогтворжих хүртэл хүлээнэ үү", true); return; }
        const r = [+P.load, Math.round(meas.n1), +meas.n2.toFixed(1), +meas.T1.toFixed(2), +meas.T2.toFixed(1), +(meas.n1 / meas.n2).toFixed(3), +(meas.T2 * meas.n2 / Math.max(1e-6, meas.T1 * meas.n1) * 100).toFixed(1), +tOil.toFixed(1)];
        X.row(r); recs.push(r); if (P.cv === "eta") X.plotSet(1, recs.map((q) => [q[0], q[6]])); X.step(2);
        if (recs.length >= 4) X.result(`<b>${recs.length} шатны хэмжилт:</b> i<sub>хэмж</sub> = n₁/n₂ = ${nf(r[5], 3)} (онол ${nf(C.i, 3)}); η бага ачаалалд ${nf(Math.min(...recs.map((q) => q[6])), 1)} % хүртэл унаж, нэрлэсэн ачаалалд ~${nf(calc(100).eta * 100, 1)} %-д тогтворжино — ачаалалгүй алдагдал (шаржих, битүүмжлэл ${nf(C.P0, 0)} Вт) бага ачаалалд давамгайлна.`);
      } else if (k === "cover") { open = !open; X.act("cover", { n: open ? "Таг хаах" : "Таг нээх (шүргэлт, хүч)", on: open }); forces(); ov.show(open); if (open) { drawPattern(); X.step(3); } }
      else if (k === "chk") checks();
      else if (k === "brg") {
        const ord = ["6208", "32216", "22216"], pick = ord.find((key) => { const c = calc(undefined, key); return c.Lnm >= 20000 && c.dmin <= c.dsh; }) || "22216";
        X.setParam("brg", pick); recompute(); setChart(); const c = C;
        X.note(`Сонгосон: ${BRG[pick].n.split(" (")[0]} — L_nm = ${nf(c.Lnm, 0)} ц`); X.step(5);
      }
    },
    tick(dt) {
      const k = run ? 1 : 0;
      tOil += (lerp(20, C.tSS, k) - tOil) * clamp(dt / 20, 0, 1); cTO += dt;
      if (Math.abs(tOil - (I._tc || 0)) > 0.5) { I._tc = tOil; C = calc(); }
      const om = k * (+P.n1 / 1450) * 7;                           // дүрслэлийн хурд
      ang += om * dt; const z = [+P.z1, +P.z2, +P.z3, +P.z4], phm = -ang / C.i1;
      if (gs.length === 4) { gs[0].rotation.z = ang; gs[1].rotation.z = phm + Math.PI + Math.PI / z[1]; gs[2].rotation.z = phm; gs[3].rotation.z = -phm / C.i2 + Math.PI + Math.PI / z[3]; }
      pul1.rotation.y = pul2.rotation.y = ang; bTex.offset.x -= om * dt * 0.12; dd.rotation.y = -phm / C.i2;
      ind.set(run ? C.defl : 0);
      if (run) {
        if (!meas || g8(dt)) { const nn = () => 1 + R1.g() * 0.003, nt = () => 1 + R1.g() * 0.01; meas = { n1: C.nin * nn(), n2: C.nout * nn(), T1: C.T1 * nt(), T2: C.T2 * nt() }; }
      } else meas = null;
      if (g8(dt) || !run) {
        setS(tq1, meas ? `T₁ ${nf(meas.T1, 1)} Н·м` : "T₁ —"); setS(tq2, meas ? `T₂ ${nf(meas.T2, 0)} Н·м` : "T₂ —");
        setS(tach.scr, meas ? [`n₁ ${nf(meas.n1, 0)}  n₂ ${nf(meas.n2, 1)}`, `тос ${nf(tOil, 1)} °C`] : [`тос ${nf(tOil, 1)} °C`]);
        setL(lblE, `i = ${nf(C.i, 2)} · η = ${nf(C.eta * 100, 1)} %`);
      }
      oil.children.forEach((m) => (m.position.y = (m._y0 ??= m.position.y) + (run ? Math.sin(cTO * 9) * 0.01 : 0)));
    },
    read() {
      const c = C, m = meas, v = (a, b) => (a >= b ? "OK" : "сул");
      return [["Дамжуулах тоо i", `${nf(c.i1, 2)} × ${nf(c.i2, 2)} = ${nf(c.i, 2)}`], ["n₁ / n₂", m ? `${nf(m.n1, 0)} / ${nf(m.n2, 1)}` : `${nf(c.nin, 0)} / ${nf(c.nout, 1)}`, "эрг/мин"], ["T₁ / T₂", m ? `${nf(m.T1, 1)} / ${nf(m.T2, 0)}` : `${nf(c.T1, 1)} / ${nf(c.T2, 0)}`, "Н·м"],
        ["P оролт / гаралт", `${nf(c.P1 / 1000, 2)} / ${nf(c.P2 / 1000, 2)}`, "кВт"], ["Алдагдал", nf(c.lossW, 0), "Вт"], ["η", nf(c.eta * 100, 1), "%"], ["F_t / F_r / F_a (2-р шат)", `${nf(c.st2.Ft, 0)} / ${nf(c.st2.Fr, 0)} / ${nf(c.st2.Fa, 0)}`, "Н"],
        ["σ_F / S_F (сул шат)", `${nf(c.worstF.sF, 0)} МПа / ${nf(c.worstF.SF, 2)} ${v(c.worstF.SF, 1.4)}`], ["σ_H / S_H (сул шат)", `${nf(c.worst.sH, 0)} МПа / ${nf(c.worst.SH, 2)} ${v(c.worst.SH, 1.1)}`], ["Гол d_min / d", `${nf(c.dmin, 1)} / ${c.dsh} мм ${c.dmin <= c.dsh ? "OK" : "сул"}`],
        ["Хотойлт", `${nf(c.defl * 1000, 1)} мкм (≤ ${nf(c.dlim * 1000, 0)})`], ["Шпонк τ / σ_ж", `${nf(c.tauK, 1)} / ${nf(c.sigK, 1)} МПа`], ["Холхивч P", nf(c.Pb, 2), "кН"], ["L10h / L_nm", `${nf(c.L10h, 0)} / ${nf(c.Lnm, 0)}`, "ц"],
        ["Шүргэлтийн мөр", `${nf(clamp(100 / c.Khb, 15, 100), 0)} % (K_Hβ ${nf(c.Khb, 2)})`], ["V-тууз T₁/T₂, гулсалт", `${nf(c.Tt, 0)} / ${nf(c.Ts, 0)} Н, ${nf(c.slip * 100, 1)} %`], ["Тосны T / ν", `${nf(tOil, 1)} °C / ${nf(c.ny, 0)} сСт`]];
    },
    busy: () => run,
    snap: () => ({ run, open, tOil, recs }),
    load(s) {
      if (!s) return; run = !!s.run; open = !!s.open; tOil = +s.tOil || 20; recs = Array.isArray(s.recs) ? s.recs.map((r) => r.map((v) => +v || 0)) : [];
      recompute(); build(); placeAux(); forces(); ov.show(open); if (open) drawPattern();
      X.act("run", { n: run ? "Стенд зогсоох" : "Стенд ажиллуулах", on: run }); X.act("cover", { n: open ? "Таг хаах" : "Таг нээх (шүргэлт, хүч)", on: open }); setChart();
    },
    dispose() { kill(gearsG); bTex.dispose(); beltM.dispose(); },
  };
  shadow(motor); shadow(dyno);
  return I;
};

/* ======================= vib — Чичиргээний оношилгоо, тэнцвэржүүлэлт ======================= */
// радикс-2 FFT (in-place, re/im Float64Array, n = 2^k)
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -TAU / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const a = i + k, b = a + len / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
  }
}
// Ханнингийн цонхтой нэг талт амплитудын спектр (оргил) — {amp: Float64Array(N/2), df}
function spectrum(x, fs) {
  const n = x.length, re = new Float64Array(n), im = new Float64Array(n); let sw = 0;
  for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos(TAU * i / (n - 1)); re[i] = x[i] * w; sw += w; }
  fft(re, im); const amp = new Float64Array(n / 2); for (let k = 0; k < n / 2; k++) amp[k] = 2 * Math.hypot(re[k], im[k]) / sw;
  return { amp, df: fs / n };
}
const cx = (a, ph) => [a * Math.cos(ph), a * Math.sin(ph)], cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], cdiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1] || 1e-12; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
const cabs = (a) => Math.hypot(a[0], a[1]), carg = (a) => ((Math.atan2(a[1], a[0]) * R2D) % 360 + 360) % 360;

MM.vib = (X) => {
  const P = X.p, RW = 75, MROT = 12, FN = 70, ZETA = 0.08, KU = 3.55e-7, ZG = 25, FRES = 3000;
  const BR = { n: 9, d: 7.94, D: 39.04, phi: 0 }, rD = BR.d / BR.D;
  const MULT = { BPFO: BR.n / 2 * (1 - rD), BPFI: BR.n / 2 * (1 + rD), BSF: BR.D / (2 * BR.d) * (1 - rD * rD), FTF: 0.5 * (1 - rD) };
  const FAULT = { healthy: "Гэмтэлгүй (суурь)", unb: "Тэнцвэргүй байдал", ang: "Өнцгийн тэнхлэг зөрөлт", par: "Параллель тэнхлэг зөрөлт", loose: "Сул бэхэлгээ (суурь)", or: "Гадна цагиргийн гэмтэл (BPFO)", ir: "Дотор цагиргийн гэмтэл (BPFI)", gear: "Арааны шүдний гэмтэл (GMF)", mys: "Нууц гэмтэл (оношлох даалгавар)" };
  const LOC = [["1H", "Холхивч 1 · H"], ["1V", "Холхивч 1 · V"], ["1A", "Холхивч 1 · A"], ["2H", "Холхивч 2 · H"], ["2V", "Холхивч 2 · V"], ["2A", "Холхивч 2 · A"]];
  let seed = newSeed(), hid = null;   // нууц гэмтэл, тэнцвэргүйн өнцөг
  function hidden() { const r = rng(seed); const keys = ["unb", "ang", "par", "loose", "or", "ir", "gear"]; return { mys: keys[Math.floor(r() * keys.length)], msev: 0.45 + r() * 0.45, uang: r() * TAU }; }
  hid = hidden();
  const fr = () => +P.rpm / 60;
  const fault = () => (P.fault === "mys" ? hid.mys : P.fault), sev = () => (P.fault === "mys" ? hid.msev : +P.sev / 100);
  let weights = [];      // {m, ang (°), kind}
  // ---- ротор: тэнцвэргүйн нийт вектор (г·мм) ----
  function Uvec() {
    let u = cx(120, 40 * D2R); if (fault() === "unb") { const a = cx(sev() * 2500, hid.uang); u = [u[0] + a[0], u[1] + a[1]]; }
    for (const w of weights) { const a = cx(w.m * RW, w.ang * D2R); u = [u[0] + a[0], u[1] + a[1]]; }
    return u;
  }
  // нөлөөллийн функц H(ω) (мм/с оргил / г·мм) — байрлал, чиглэлээр
  function Hc(loc) {
    const f = fr(), r = f / FN, mag = KU * f ** 3 / Math.sqrt((1 - r * r) ** 2 + (2 * ZETA * r) ** 2), lag = Math.atan2(2 * ZETA * r, 1 - r * r);
    const b = loc[0] === "1" ? 0.62 : 1.0, d = loc[1], k = d === "H" ? 1 : d === "V" ? 0.75 : 0.1, ph = -lag - (d === "V" ? Math.PI / 2 : 0) + (loc[0] === "1" ? 0.15 : 0);
    return cx(mag * b * k, ph);
  }
  function v1x(loc) { const U = Uvec(), u = cabs(U) / 1000, nl = cx(1 + 0.12 * u, 0.12 * u); return cmul(cmul(Hc(loc), U), nl); }   // бага зэргийн шугаман бус хариу → 2 дахь засвар
  // байрлал дахь хурдны давтамжийн бүрдэл [{f, a (мм/с оргил), ph}]
  function comps(loc) {
    const f = fr(), s = sev(), ft = fault(), b1 = loc[0] === "1", d = loc[1], R = rng((seed ^ (loc.charCodeAt(0) * 131 + loc.charCodeAt(1))) >>> 0), L = [];
    const add = (fq, a, ph) => { if (a > 1e-5 && fq > 0) L.push({ f: fq, a, ph: ph ?? R() * TAU }); };
    const v = v1x(loc); add(f, cabs(v), Math.atan2(v[1], v[0]));
    const radial = d !== "A", sp = f / 25;
    add(2 * f, radial ? 0.12 : 0.06); add(100, 0.07); add(3 * f, 0.04);
    if (ft === "ang") { const ax = d === "A" ? (b1 ? 5 : 3) : 0, ph0 = b1 ? 0 : Math.PI; add(f, s * (ax || 1.5) * sp, ph0 + 0.4); add(2 * f, s * (d === "A" ? 3 : 2) * sp, ph0 + 1.1); }
    if (ft === "par") { const ph0 = b1 ? 0 : Math.PI; add(2 * f, s * (radial ? (b1 ? 5 : 2.5) : 0.8) * sp, ph0 + 0.7); add(f, s * (radial ? 2 : 0.6) * sp, ph0); add(3 * f, s * (radial ? 1.0 : 0.3) * sp); }
    if (ft === "loose") { const kv = d === "V" ? 1 : d === "H" ? 0.55 : 0.25, kb = b1 ? 0.6 : 1; for (let k = 1; k <= 10; k++) add(k * f, s * 3 * kv * kb / k ** 0.7); [0.5, 1.5, 2.5, 3.5].forEach((h) => add(h * f, s * 0.8 * kv * kb)); }
    if (ft === "or" || ft === "ir") {           // цохилтын цуваа: резонансаар жигнэсэн гармоникууд (хурдны домэйн)
      const fd = (ft === "or" ? MULT.BPFO : MULT.BPFI) * f, kb = b1 ? 0.35 : 1, kd = d === "A" ? 0.4 : 1;
      for (let k = 1; k * fd < 6000; k++) { const fk = k * fd, rr2 = fk / FRES, res = 1 / Math.sqrt((1 - rr2 * rr2) ** 2 + (2 * 0.06 * rr2) ** 2), a = s * 0.35 * kb * kd * (0.25 + 0.75 * res / 8.3) * (60 / Math.max(60, fk)) ** 0.5;
        add(fk, a); if (ft === "ir") { add(fk - f, a * 0.45); add(fk + f, a * 0.45); } }
    }
    if (ft === "gear") { const g = ZG * f, kd = d === "A" ? 0.6 : 1; add(g, (0.4 + s * 1.2) * kd); add(2 * g, (0.15 + s * 0.5) * kd); for (let k = 1; k <= 3; k++) { add(g - k * f, s * 0.9 * kd / k); add(g + k * f, s * 0.9 * kd / k); } }
    else add(ZG * f, d === "A" ? 0.12 : 0.2);
    return L;
  }
  // ---- хэмжилт: хугацааны дохио → FFT (дундажлалттай) ----
  function acquire() {
    const fmax = +P.fmax, lines = +P.lines, N = Math.round(lines * 2.56), fs = fmax * 2.56, navg = +P.avg, loc = P.loc, C = comps(loc).filter((c) => c.f < fmax * 0.98), R = rng(newSeed());
    const acc = new Float64Array(N / 2), x = new Float64Array(N); let wave = null;
    for (let a = 0; a < navg; a++) {
      const t0 = a * N / fs * 1.37;
      for (let i = 0; i < N; i++) { const t = t0 + i / fs; let s = 0; for (const c of C) s += c.a * Math.cos(TAU * c.f * t + c.ph); x[i] = s + R.g() * 0.035; }
      if (!wave) wave = Array.from(x.subarray(0, Math.min(N, Math.round(fs * Math.min(0.2, 6 / fr()))))).map((v, i) => [i / fs * 1000, v]);
      const sp = spectrum(x, fs); for (let k = 0; k < N / 2; k++) acc[k] += sp.amp[k] * sp.amp[k];
    }
    const df = fs / N, amp = new Float64Array(lines + 1); for (let k = 0; k <= lines; k++) amp[k] = Math.sqrt(acc[k] / navg) / Math.SQRT2;   // RMS
    let s2 = 0; for (let k = Math.ceil(10 / df); k <= lines; k++) s2 += amp[k] * amp[k];
    const ovr = Math.sqrt(s2 / 1.5), pk = (f) => { if (f > fmax) return 0; const k = Math.round(f / df); let m = 0; for (let j = Math.max(0, k - 2); j <= Math.min(lines, k + 2); j++) m = Math.max(m, amp[j]); return m; };
    const f = fr(), brg = Math.max(pk(MULT.BPFO * f), pk(MULT.BPFI * f)), v1 = v1x(loc), ph = (carg(v1) + R.g() * 1.5 + 360) % 360;
    return { loc, fmax, lines, df, amp, ovr, a1: pk(f), a2: pk(2 * f), a3: pk(3 * f), brg, gm: pk(ZG * f), ph, wave, T: N / fs, navg, fault: fault() };
  }
  function envelope() {
    const fsE = 20480, N = 8192, f = fr(), ft = fault(), s = sev(), R = rng(newSeed()), loc = P.loc, kb = loc[0] === "1" ? 0.35 : 1, kd = loc[1] === "A" ? 0.4 : 1;
    const a = new Float64Array(N), fd = ft === "or" ? MULT.BPFO * f : ft === "ir" ? MULT.BPFI * f : 0, A0 = s * 2.5 * kb * kd, tau = 0.0015;
    for (let i = 0; i < N; i++) a[i] = R.g() * 0.05;
    if (fd > 0) { let t = R() / fd; while (t < N / fsE) { const mod = ft === "ir" ? 0.55 + 0.45 * Math.cos(TAU * f * t) : 1, A = A0 * mod * (0.85 + 0.3 * R()), i0 = Math.floor(t * fsE); for (let i = i0; i < Math.min(N, i0 + 200); i++) { const dt = i / fsE - t; a[i] += A * Math.exp(-dt / tau) * Math.sin(TAU * FRES * dt); } t += (1 + R.g() * 0.008) / fd; } }
    if (ft === "gear") for (let i = 0; i < N; i++) { const t = i / fsE; a[i] += s * 0.12 * (1 + Math.cos(TAU * f * t)) * Math.sin(TAU * FRES * 1.1 * t); }
    if (ft === "loose") for (let i = 0; i < N; i++) { const t = i / fsE; if (Math.sin(TAU * f * t) > 0.97) a[i] += s * 0.4 * R.g(); }
    let m2 = 0, m4 = 0, mx = 0; for (let i = 0; i < N; i++) { const v = a[i] * a[i]; m2 += v; m4 += v * v; mx = Math.max(mx, Math.abs(a[i])); } m2 /= N; m4 /= N;
    const D = 16, n2 = N / D, e = new Float64Array(n2); let mean = 0;
    for (let j = 0; j < n2; j++) { let s1 = 0; for (let i = 0; i < D; i++) s1 += Math.abs(a[j * D + i]); e[j] = s1 / D; mean += e[j]; } mean /= n2; for (let j = 0; j < n2; j++) e[j] -= mean;
    const sp = spectrum(e, fsE / D), pts = []; for (let k = 0; k * sp.df <= 500; k++) pts.push([k * sp.df, sp.amp[k]]);
    return { pts, df: sp.df, rms: Math.sqrt(m2), cf: mx / Math.sqrt(m2), kurt: m4 / (m2 * m2) };
  }
  // дүрмээр онош (шинжээчийн систем) → [түлхүүр, итгэл %]
  function autoDx(m, e) {
    if (!m) return null; const o = Math.max(0.05, m.ovr), r1 = m.a1 / o, r2 = m.a2 / Math.max(0.02, m.a1), ax = m.loc[1] === "A";
    const S = { healthy: o < 1.0 ? 0.8 : 0.1, unb: r1 > 0.8 && r2 < 0.3 && !ax ? 0.85 : r1 > 0.7 ? 0.4 : 0.05, ang: ax && r1 > 0.6 ? 0.7 : 0.05, par: r2 > 1.0 && !ax ? 0.75 : r2 > 0.6 ? 0.35 : 0.05, loose: m.a3 > 0.4 * m.a1 && m.a2 > 0.4 * m.a1 && r1 < 0.6 ? 0.65 : 0.05, gear: m.gm > 0.6 ? 0.7 : 0.05, or: 0.05, ir: 0.05 };
    if (e) { const f = fr(), pk = (fq) => { let mm = 0; for (const p of e.pts) if (Math.abs(p[0] - fq) < 1.6 * (e.df || 2.5)) mm = Math.max(mm, p[1]); return mm; }, base = e.pts.reduce((s, p) => s + p[1], 0) / e.pts.length + 1e-6;
      if (pk(MULT.BPFO * f) / base > 4) S.or = 0.9; if (pk(MULT.BPFI * f) / base > 4) S.ir = 0.9; if (e.kurt > 4.5 && S.or < 0.5 && S.ir < 0.5) { S.or = 0.4; S.ir = 0.4; } }
    else if (m.brg > 0.08) { S.or = 0.35; S.ir = 0.35; }
    const best = Object.entries(S).sort((a, b) => b[1] - a[1])[0], tot = Object.values(S).reduce((a, b) => a + b, 0);
    return [best[0], best[1] / tot * 100];
  }
  const zone = (v) => { const L = +P.grp === 1 ? [2.3, 4.5, 7.1] : [1.4, 2.8, 4.5]; return v < L[0] ? "A" : v < L[1] ? "B" : v < L[2] ? "C" : "D"; };

  /* ---- 3D: гэмтэл загварчлах стенд ---- */
  const SY = 1.55, BX1 = -1.7, BX2 = 1.5, DX = -0.1;
  X.add(X.rbox(8.6, 0.3, 2.6, 0.05, "#475569", { m: 0.6, r: 0.4 }), -0.9, 0, -0.3);
  [-4.8, 3.0].forEach((x) => [-1.4, 0.8].forEach((z) => X.add(X.cyl(0.18, 0.2, 0.12, "#111827"), x, 0, z)));
  const vfd = X.device({ w: 1.3, h: 2.0, d: 0.9, color: "#e5e7eb", screen: { w: 1.0, h: 0.4, y: 1.6, bg: "#0b1a12" }, knobs: [[0, 0.8]] }); X.add(vfd.g, -6.3, 0, -0.6, 0.3); X.tag(vfd.g, "Давтамж хувиргагч (VFD) — эргэлт 300–3600 эрг/мин");
  const motorG = new T.Group(); X.add(motorG, -3.7, 0.3, -0.3);
  const mb = X.cyl(0.62, 0.62, 1.5, "#1d4ed8", { m: 0.4, r: 0.45 }); mb.rotation.z = Math.PI / 2; mb.position.set(0, SY - 0.3, 0); motorG.add(mb);
  [-0.5, 0.5].forEach((x) => { const ft = X.box(0.3, SY - 0.3 - 0.4, 1.1, "#1e3a8a"); ft.position.set(x, 0, 0); motorG.add(ft); });
  const mtb = X.box(0.42, 0.3, 0.42, "#1e3a8a"); mtb.position.set(0, SY + 0.28, 0); motorG.add(mtb);
  X.tag(motorG, "Хөдөлгүүр (VFD-тэй) — тэнхлэг зөрөлтийг тохируулах боолттой суурь");
  const rot = new T.Group(); X.add(rot, 0, SY, -0.3);
  const shaft = X.cyl(0.1, 0.1, 5.3, "#c7ccd4", { m: 0.85, r: 0.25, seg: 18 }); shaft.rotation.z = Math.PI / 2; shaft.position.x = -2.55; rot.add(shaft);
  const tape = X.box(0.12, 0.205, 0.205, "#f8fafc", { r: 0.1 }); tape.position.x = 2.3; rot.add(tape);
  const disc = new T.Group(); disc.position.x = DX; rot.add(disc);
  const dm = X.cyl(0.78, 0.78, 0.22, "#9ca3af", { m: 0.85, r: 0.3, seg: 40 }); dm.rotation.z = Math.PI / 2; dm.position.x = -0.11; disc.add(dm);
  for (let k = 0; k < 16; k++) { const h = X.cyl(0.045, 0.045, 0.24, "#374151"); h.rotation.z = Math.PI / 2; const a = k / 16 * TAU; h.position.set(-0.12, Math.cos(a) * 0.62, Math.sin(a) * 0.62); disc.add(h); }
  const mkW = (c) => { const w = X.cyl(0.07, 0.07, 0.34, c, { m: 0.6 }); w.rotation.z = Math.PI / 2; w.visible = false; disc.add(w); return w; };
  const wT = mkW("#dc2626"), wC = mkW("#16a34a"), wC2 = mkW("#16a34a");
  X.tag(dm, "Тэнцвэрийн диск (Ø150 мм, 16 нүх, r = 75 мм) — туршилтын/засварын жинг боолтлоно");
  const cpl = new T.Group(); X.add(cpl, -2.65, SY, -0.3);
  [-0.17, 0.17].forEach((x) => { const h = X.cyl(0.28, 0.28, 0.3, "#f59e0b", { m: 0.5 }); h.rotation.z = Math.PI / 2; h.position.x = x - 0.15; cpl.add(h); });
  const spd = X.cyl(0.27, 0.27, 0.06, "#111827"); spd.rotation.z = Math.PI / 2; spd.position.x = -0.03; cpl.add(spd);
  X.tag(cpl, "Уян (шүдэн) холбоос — тэнхлэг зөрөлт: 2×, тэнхлэгийн чиглэлд 180° фаз");
  const pb = (x, n) => { const g = new T.Group(); X.add(g, x, 0.3, -0.3); g.add(X.box(0.6, 0.22, 1.3, "#334155", { m: 0.4 })); const hs = X.cyl(0.42, 0.42, 0.5, "#475569", { m: 0.5, r: 0.4 }); hs.rotation.z = Math.PI / 2; hs.position.set(-0.25, SY - 0.3, 0); g.add(hs); const ped = X.box(0.5, SY - 0.3 - 0.2, 0.7, "#475569", { m: 0.5 }); ped.position.y = 0.2; g.add(ped); X.tag(g, n); return g; };
  const pb1 = pb(BX1 + 0.25, "Холхивчийн суурь 1 (6206: n = 9, d = 7.94 мм, D = 39 мм)"), pb2 = pb(BX2 + 0.25, "Холхивчийн суурь 2 — гэмтэлтэй холхивч сольж тавьдаг");
  const gbx = X.add(X.rbox(0.95, 1.2, 1.1, 0.06, "#64748b", { m: 0.4 }), 3.0, 0.3, -0.3); X.tag(gbx, `Жижиг шүдэт дамжуулга (z = ${ZG}) → GMF = z·f_r`);
  // акселерометр, лазер тахо, анализатор
  const accel = new T.Group(); X.add(accel); const acb = X.cyl(0.11, 0.11, 0.3, "#c7ccd4", { m: 0.85, r: 0.25 }); accel.add(acb); const acm = X.cyl(0.14, 0.14, 0.06, "#111827"); accel.add(acm);
  X.tag(accel, "Пьезо акселерометр (100 мВ/g), соронзон суурьтай");
  const cab = X.add(rod(X, 0.02, X.mat("#111827")));
  const tacho = new T.Group(); X.add(tacho, 2.3, 0, 1.4); tacho.add(X.cyl(0.04, 0.04, 1.3, "#94a3b8", { m: 0.8 })); const tb = X.box(0.25, 0.22, 0.45, "#dc2626"); tb.position.y = 1.35; tacho.add(tb);
  const beam = rod(X, 0.008, own(X, "#ef4444", { e: "#ef4444", ei: 2, op: 0.7 })); X.add(beam); seg(beam, 2.3, SY + 0.0, 1.2, 2.3, SY, -0.2);
  X.tag(tacho, "Лазер тахометр — диск дээрх тусгал наалтаар фазын тэмдэг (0°)");
  const tab = X.device({ w: 2.4, h: 1.6, d: 0.14, color: "#1f2937", screen: { w: 2.2, h: 1.42, y: 0.8, px: 640, bg: "#0f172a" } }); X.add(tab.g, 4.3, 0.05, 1.7, -0.55); tab.g.rotation.x = -0.75;
  X.tag(tab.g, "Чичиргээний анализатор / таблет — FFT спектр, долгион");
  X.label("Тэнцвэрийн диск", [DX, SY + 1.05, -0.3]); X.label("Хөдөлгүүр", [-3.7, SY + 0.85, -0.3]);
  const lblA = X.label("", [0, 0, 0], { cls: "big" });

  /* ---- төлөв ---- */
  let run = false, ang = 0, meas = null, env = null, bal = { V0: null, V1: null, tr: null, alpha: null, C: null, Vr: null }, spin = 0, trial = false, dx = null, R1 = rng(newSeed()), shake = 0;
  const g6 = gate(6);
  function placeSensor() {
    const loc = P.loc, bx = (loc[0] === "1" ? BX1 : BX2), d = loc[1], z0 = -0.3;
    accel.rotation.set(0, 0, 0);
    if (d === "H") { accel.position.set(bx, SY, z0 + 0.42); accel.rotation.x = Math.PI / 2; }
    else if (d === "V") { accel.position.set(bx, SY + 0.42, z0); }
    else { accel.position.set(bx + (loc[0] === "1" ? -0.02 : 0.52), SY + 0.25, z0 + 0.25); accel.rotation.z = Math.PI / 2 * (loc[0] === "1" ? 1 : -1); }
    seg(cab, accel.position.x, accel.position.y, accel.position.z, 4.0, 0.5, 1.5);
    lblA.pos = [bx, SY + 1.25, z0 + 0.4];
  }
  function placeWeights() {
    const put = (w, m, a) => { w.visible = m > 0; if (!w.visible) return; const r = 0.62, th = a * D2R; w.position.set(0.0, Math.cos(th) * r, Math.sin(th) * r); w.scale.set(1, 0.6 + Math.min(1.6, m / 15), 1); };
    const t = weights.find((w) => w.kind === "t"), c = weights.filter((w) => w.kind === "c");
    put(wT, t ? t.m : 0, t ? t.ang : 0); put(wC, c[0] ? c[0].m : 0, c[0] ? c[0].ang : 0); put(wC2, c[1] ? c[1].m : 0, c[1] ? c[1].ang : 0);
    // тэнхлэг зөрөлтийн дүрслэл (томруулсан)
    const ft = fault(), s = sev(); motorG.position.z = -0.3 + (ft === "par" ? s * 0.12 : 0); motorG.rotation.y = ft === "ang" ? s * 0.05 : 0;
  }
  const mpts = (m) => m.pc || decim(m.amp, m.df, m.lines);
  function decim(amp, df, lines) { const pts = [], step = Math.max(1, Math.ceil(lines / 580)); for (let k = 0; k <= lines; k += step) { let m = 0, km = k; for (let j = k; j < Math.min(lines + 1, k + step); j++) if (amp[j] > m) { m = amp[j]; km = j; } pts.push([km * df, m]); } return pts; }
  function curs(lim) { const f = fr(), L = [{ x: f, n: "1×", c: "#16a34a" }, { x: 2 * f, n: "2×", c: "#16a34a" }, { x: MULT.BPFO * f, n: "BPFO", c: "#e11d48" }, { x: MULT.BPFI * f, n: "BPFI", c: "#7c3aed" }, { x: ZG * f, n: "GMF", c: "#0891b2" }]; return L.filter((l) => l.x < lim).map((l) => ({ x: +l.x.toFixed(2), n: l.n, c: l.c })); }
  function setChart() {
    const cv = P.cv || "spec";
    if (cv === "spec") { X.chartCfg({ x: "Давтамж, Гц", y: "Хурд, мм/с RMS", type: "line", series: [{ n: meas ? `${meas.loc} · Δf = ${nf(meas.df, 2)} Гц` : "Спектр", c: "#2563eb" }], lines: curs(+P.fmax), xr: [0, +P.fmax], yr: null }); X.plotSet(0, meas ? mpts(meas) : []); }
    else if (cv === "env") { X.chartCfg({ x: "Давтамж, Гц (огторгуйн спектр)", y: "Огторгуй, g", type: "line", series: [{ n: "Огторгуйн спектр", c: "#e11d48" }], lines: [...curs(500).filter((l) => l.n !== "GMF"), { x: +(2 * MULT.BSF * fr()).toFixed(2), n: "2×BSF", c: "#f59e0b" }, { x: +(MULT.FTF * fr()).toFixed(2), n: "FTF", c: "#64748b" }].filter((l) => l.x < 500), xr: [0, 500], yr: null }); X.plotSet(0, env ? env.pts : []); }
    else if (cv === "wave") { X.chartCfg({ x: "t, мс", y: "Хурд, мм/с", type: "line", series: [{ n: "Хугацааны долгион", c: "#2563eb" }], lines: [{ y: 0, c: "#94a3b8" }], xr: null, yr: null }); X.plotSet(0, meas && meas.wave ? meas.wave : []); }
    else {
      const L = (v) => (v ? [[0, 0], v] : []), b = bal, d = b.V0 && b.V1 ? [b.V1[0] - b.V0[0], b.V1[1] - b.V0[1]] : null, mx = Math.max(1, ...[b.V0, b.V1, b.Vr].filter(Boolean).map(cabs)) * 1.15;
      X.chartCfg({ x: "Re, мм/с", y: "Im, мм/с", type: "line", series: [{ n: "V₀ (анхны)", c: "#2563eb" }, { n: "V₁ (туршилтын жинтэй)", c: "#e11d48" }, { n: "V₁ − V₀", c: "#f59e0b" }, { n: "Үлдэгдэл", c: "#16a34a" }], lines: [{ x: 0, c: "#94a3b8" }, { y: 0, c: "#94a3b8" }], xr: [-mx, mx], yr: [-mx, mx] });
      X.plotSet(0, L(b.V0)); X.plotSet(1, L(b.V1)); X.plotSet(2, d && b.V0 ? [b.V0, b.V1] : []); X.plotSet(3, L(b.Vr));
    }
  }
  function drawTab() {
    tab.scr.set((c, W, H) => {
      c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, H);
      txt(c, `${(LOC.find((l) => l[0] === P.loc) || LOC[0])[1]} · ${+P.rpm} эрг/мин`, 14, 22, { f: F(20, 800), c: "#e2e8f0" });
      if (meas) { txt(c, `Нийт ${nf(meas.ovr, 2)} мм/с · бүс ${zone(meas.ovr)}`, W - 14, 22, { f: F(20, 800), c: zone(meas.ovr) > "B" ? "#f87171" : "#7dffb2", a: "right" });
        gplot(c, 6, 40, W - 12, H - 46, [{ pts: mpts(meas), c: "#38bdf8", w: 2 }], { fs: 14, bg: "#0b1220", grid: "#1e293b", fg: "#94a3b8", lc: "#cbd5e1", xr: [0, meas.fmax], xl: "Гц", yl: "мм/с", lines: curs(meas.fmax).map((l) => ({ ...l, n: l.n })) }); }
      else txt(c, run ? "«Спектр авах» товчийг дар" : "Ротор зогссон", W / 2, H / 2, { f: F(26, 700), c: "#94a3b8", a: "center" });
    });
  }
  function bal1x() { const v = v1x(P.loc), n = cx(1 + R1.g() * 0.01, R1.g() * 1.2 * D2R); return cmul(v, n).map((q) => q / Math.SQRT2); }   // RMS вектор
  const Uper = () => 6.3 / (fr() * TAU) * 1000 * MROT;   // г·мм (G6.3)

  const I = {
    title: "Машин тоног төхөөрөмжийн оношилгоо: чичиргээний спектрийн шинжилгээ — тэнцвэргүй байдал, тэнхлэг зөрөлт, холхивчийн гэмтэл, нэг хавтгайн тэнцвэржүүлэлт",
    goal: "Хөдөлгүүр–холбоос–гол–холхивч–диск бүхий стендэд акселерометрээр чичиргээг хэмжиж <b>нийт түвшин (мм/с RMS)</b>-г ISO 10816/20816-ийн бүстэй харьцуулах; <b>FFT спектр</b>-ээс 1×, 2×, холхивчийн гэмтлийн давтамж (BPFO, BPFI, BSF), шүдний мөргөлдөөний давтамжаар гэмтлийн төрлийг оношлох; туршилтын жингийн вектор аргаар <b>нэг хавтгайн тэнцвэржүүлэлт</b> хийх; тос, температурын шинжилгээтэй хослуулан төлөв байдлын үнэлгээ өгөх.",
    kit: ["Гэмтэл загварчлах стенд (хөдөлгүүр VFD, уян холбоос, гол, 2 холхивчийн суурь, тэнцвэрийн диск, шүдэт дамжуулга)", "Пьезо акселерометр (100 мВ/g) соронзон суурьтай", "Тахо (фазын тэмдэг), чичиргээний анализатор/FFT", "Туршилтын жин, жин", "Лазер тэнхлэг тохируулагч", "Дулааны камер", "Тосны дээжийн иж бүрдэл"],
    theory: "<p><b>Тэнцвэргүй байдал:</b> F = m·e·ω² → 1× радиал, далайц эргэлтийн квадратаар (хурдны далайц резонансаас доош ≈ ω³) өснө, фаз тогтвортой, H ба V хооронд 90°. <b>Тэнхлэг зөрөлт:</b> 2× өндөр (1×, 3× мөн), тэнхлэгийн чиглэлд хүчтэй, холбоосын хоёр талд 180° фаз. <b>Сул бэхэлгээ:</b> олон гармоник, ½× дэд гармоник.</p>" +
      "<p><b>Холхивчийн гэмтлийн давтамж</b> (n бөмбөлөг, d, D, φ, f<sub>r</sub>): BPFO = (n/2)·f<sub>r</sub>·(1 − (d/D)·cos φ); BPFI = (n/2)·f<sub>r</sub>·(1 + (d/D)·cos φ); BSF = (D/(2d))·f<sub>r</sub>·(1 − ((d/D)·cos φ)²); FTF = (f<sub>r</sub>/2)·(1 − (d/D)·cos φ). Огторгуйн (демодуляцлагдсан) спектрт тод харагдана; BPFI нь 1×-ийн хажуу зурвастай. Шүдний давтамж GMF = z·f<sub>r</sub>, гол эргэлтийн хажуу зурвастай (хазайлт, хугарсан шүд). Цахилгаан 2×сүлжээ (100 Гц).</p>" +
      "<p><b>ISO 10816-3</b> (2-р бүлэг, 15–300 кВт, хатуу суурь): A/B 1.4, B/C 2.8, C/D 4.5 мм/с RMS (1-р бүлэг: 2.3/4.5/7.1). <b>FFT:</b> f<sub>max</sub>, шугамын тоо N → Δf = f<sub>max</sub>/N; Ханнингийн цонх; дундажлалт. Шугам цөөн бол ойрын оргилууд нийлнэ.</p>" +
      "<p><b>Нэг хавтгайн тэнцвэржүүлэлт:</b> анхны вектор V<sub>0</sub>; m<sub>t</sub> жинг θ өнцөгт тавиад V<sub>1</sub> → нөлөөллийн коэффициент α = (V<sub>1</sub> − V<sub>0</sub>)/m<sub>t</sub>; засварын жин m<sub>c</sub> = −V<sub>0</sub>/α (хэмжээ m<sub>t</sub>·|V<sub>0</sub>|/|V<sub>1</sub> − V<sub>0</sub>|, өнцгийг векторын гурвалжнаас). Үлдэгдэл ISO 21940 G6.3: e<sub>зөвш</sub> = 6.3/ω мм·с⁻¹ → U<sub>зөвш</sub> = e<sub>зөвш</sub>·m<sub>ротор</sub>.</p>" +
      "<p><b>Чиг хандлага:</b> суурь түвшнээс +25 %-д сэрэмжлүүлэг, +100 %-д зогсоох (эсвэл бүсийн хязгаар). Тос: Fe ppm, зуурамтгай ±10 %, ISO 4406 цэвэршилт; дулааны зураг ΔT &gt; 15–40 °C.</p>" +
      "<p><b>Дүгнэлт:</b> эргэх гэмтэл бүр давтамжаараа «гарын үсэг» зурна — тэнцвэргүй 1×, тэнхлэг зөрөлт 2× ба тэнхлэгийн чиглэлд, холхивч бүхэл бус үржвэрт; нийт түвшин «хэр муу», спектр «юу» гэдгийг хэлнэ.</p>",
    safety: "Мэдрэгч суулгах, жин бэхлэхдээ машиныг зогсоож түгжих (LOTO); туршилтын жинг найдвартай бэхлэх (шидэгдэх аюул); эргэх голын хамгаалалт; өндөр эргэлтэд нүдний шил.",
    steps: ["Суурь горимд (гэмтэлгүй) чичиргээний түвшин, спектрийг бүртгэнэ", "Гэмтлийн хувилбарыг сонгож холхивчийн суурь бүрт H, V, A чиглэлд хэмжинэ", "Нийт түвшинг ISO бүсэд ангилна", "Спектр, огторгуйн (envelope) спектрээс онцлог давтамжийг таньж оношилно", "Тэнцвэргүй байдалд туршилтын жин тавьж засварын жин, өнцгийг тооцоолон тэнцвэржүүлнэ", "Засварын дараах түвшинг шалгаж тайлан бичнэ"],
    params: [
      { k: "fault", n: "Гэмтлийн хувилбар", opts: Object.entries(FAULT), v: "healthy" },
      { k: "rpm", n: "Эргэлт", u: "эрг/мин", min: 300, max: 3600, step: 10, v: 1500 },
      { k: "sev", n: "Гэмтлийн хэмжээ", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "loc", n: "Мэдрэгчийн байрлал", opts: LOC, v: "2H" },
      { k: "fmax", n: "f_max", u: "Гц", min: 200, max: 5000, step: 100, v: 1000 },
      { k: "lines", n: "Шугамын тоо", opts: [[400, "400"], [800, "800"], [1600, "1600"], [3200, "3200"]], v: 800 },
      { k: "avg", n: "Дундажлалт", min: 1, max: 16, step: 1, v: 4 },
      { k: "mt", n: "Туршилтын жин m_t", u: "г", min: 1, max: 50, step: 1, v: 10 },
      { k: "ta", n: "Туршилтын жингийн өнцөг", u: "°", min: 0, max: 359, step: 1, v: 0 },
      { k: "mc", n: "Засварын жин m_c", u: "г", min: 0, max: 100, step: 0.1, v: 0 },
      { k: "ca", n: "Засварын жингийн өнцөг", u: "°", min: 0, max: 359, step: 1, v: 0 },
      { k: "grp", n: "Машины бүлэг (ISO 10816-3)", opts: [[1, "1-р бүлэг (том, 300 кВт–50 МВт)"], [2, "2-р бүлэг (15–300 кВт)"]], v: 2 },
      { k: "guess", n: "Таны онош", opts: Object.entries(FAULT).filter(([k]) => k !== "mys"), v: "healthy" },
      { k: "cv", n: "График", opts: [["spec", "FFT спектр"], ["env", "Огторгуйн спектр"], ["wave", "Хугацааны долгион"], ["polar", "1× векторууд (тэнцвэржүүлэлт)"]], v: "spec" },
    ],
    actions: [{ k: "run", n: "Ротор эргүүлэх", pri: true, icon: "play" }, { k: "acq", n: "Спектр авах", icon: "timer" }, { k: "env", n: "Огторгуйн шинжилгээ", icon: "zap" }, { k: "trial", n: "Туршилтын жин тавих", icon: "plus" }, { k: "corr", n: "Засварын жин тооцоолох", icon: "check" }, { k: "addc", n: "Засварын жин тавих", icon: "plus" }, { k: "diag", n: "Онош өгөх", icon: "eye" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Давтамж, Гц", y: "Хурд, мм/с RMS", type: "line", series: [{ n: "Спектр", c: "#2563eb" }] },
    cols: ["Цэг", "Чиглэл", "Нийт, мм/с", "1×", "2×", "Холхивчийн давт.", "Фаз, °", "ISO бүс"],
    view: { pos: [-0.4, 5.0, 11.4], target: [-0.9, 1.4, -0.2] },
    reset() {
      run = false; meas = null; env = null; weights = []; bal = { V0: null, V1: null, tr: null, alpha: null, C: null, Vr: null }; trial = false; dx = null; seed = newSeed(); hid = hidden(); R1 = rng(newSeed());
      X.act("run", { n: "Ротор эргүүлэх", on: false }); placeSensor(); placeWeights(); X.plotClear(); setChart(); drawTab(); X.result(null);
    },
    onParam(k) {
      if (k === "loc") { placeSensor(); X.step(1); }
      if (k === "fault" || k === "sev") { meas = null; env = null; dx = null; placeWeights(); if (k === "fault" && P.fault === "mys") { seed = newSeed(); hid = hidden(); X.note("Нууц гэмтэл сонгогдлоо — спектрээс оношлоод «Онош өгөх»-ийг дарна уу"); } }
      if (k === "rpm") { meas = null; env = null; }
      if (k === "cv" || k === "fault" || k === "rpm" || k === "fmax" || k === "lines" || k === "sev" || k === "loc") setChart();
      if (k === "fault" || k === "rpm" || k === "loc") drawTab();
    },
    onAction(k) {
      const need = () => { if (!run) { X.note("Эхлээд роторыг эргүүлнэ үү", true); return false; } return true; };
      if (k === "run") { run = !run; X.act("run", { n: run ? "Ротор зогсоох" : "Ротор эргүүлэх", on: run }); drawTab(); }
      else if (k === "acq") {
        if (!need()) return; meas = acquire(); if (P.cv !== "spec" && P.cv !== "wave") X.setParam("cv", "spec"); setChart(); drawTab();
        X.step(P.fault === "healthy" ? 0 : 1); X.step(2);
        const z = zone(meas.ovr); if (z === "C" || z === "D") X.note(`Нийт ${nf(meas.ovr, 2)} мм/с — ISO бүс ${z}${z === "D" ? ": эвдрэл үүсгэх түвшин" : ": удаан хугацаанд ажиллахыг хязгаарлана"}`, true);
      } else if (k === "env") { if (!need()) return; env = envelope(); X.setParam("cv", "env"); setChart(); X.step(3); }
      else if (k === "trial") {
        if (!need()) return; if (weights.some((w) => w.kind === "t")) { X.note("Туршилтын жин аль хэдийн тавигдсан", true); return; }
        bal = { V0: bal1x(), V1: null, tr: { m: +P.mt, ang: +P.ta }, alpha: null, C: null, Vr: null };
        weights.push({ m: +P.mt, ang: +P.ta, kind: "t" }); placeWeights(); bal.V1 = bal1x(); X.setParam("cv", "polar"); setChart(); X.step(4);
        X.note(`V₀ = ${nf(cabs(bal.V0), 2)} мм/с ∠${nf(carg(bal.V0), 0)}°, туршилтын ${+P.mt} г ∠${+P.ta}° → V₁ = ${nf(cabs(bal.V1), 2)} мм/с ∠${nf(carg(bal.V1), 0)}°`);
      } else if (k === "corr") {
        if (!bal.V0 || !bal.V1) { X.note("Эхлээд туршилтын жин тавьж V₀, V₁-ийг хэмжинэ", true); return; }
        const T0 = cx(bal.tr.m, bal.tr.ang * D2R), d = [bal.V1[0] - bal.V0[0], bal.V1[1] - bal.V0[1]]; bal.alpha = cdiv(d, T0); bal.C = cdiv([-bal.V0[0], -bal.V0[1]], bal.alpha);
        const mc = cabs(bal.C), ca = carg(bal.C); X.setParam("mc", +mc.toFixed(1)); X.setParam("ca", Math.round(ca) % 360);
        X.result(`<b>Засварын жингийн тооцоо:</b> α = (V₁ − V₀)/m<sub>t</sub> = ${nf(cabs(bal.alpha), 4)} (мм/с)/г ∠${nf(carg(bal.alpha), 0)}°; m<sub>c</sub> = −V₀/α = <b>${nf(mc, 1)} г ∠${nf(ca, 0)}°</b> (туршилтын жинг авч, засварын жинг тавина). Хэмжээ: m<sub>t</sub>·|V₀|/|V₁ − V₀| = ${nf(bal.tr.m * cabs(bal.V0) / cabs(d), 1)} г.`);
        setChart(); X.step(4);
      } else if (k === "addc") {
        if (!need()) return; if (+P.mc <= 0) { X.note("Засварын жингийн хэмжээг оруулна уу (эсвэл тооцоолох)", true); return; }
        weights = weights.filter((w) => w.kind !== "t"); const nC = weights.filter((w) => w.kind === "c").length; if (nC >= 2) weights.splice(weights.findIndex((w) => w.kind === "c"), 1);
        weights.push({ m: +P.mc, ang: +P.ca, kind: "c" }); placeWeights(); bal.Vr = bal1x(); meas = null; setChart();
        const al = bal.alpha ? cabs(bal.alpha) : 0, Ur = al > 0 ? cabs(bal.Vr) / al * RW : NaN, Up = Uper(), ok = Ur <= Up;
        X.result(`<b>Засварын дараа:</b> 1× = ${nf(cabs(bal.Vr), 2)} мм/с ∠${nf(carg(bal.Vr), 0)}° (өмнө ${bal.V0 ? nf(cabs(bal.V0), 2) : "—"} мм/с). Үлдэгдэл тэнцвэргүй U ≈ ${nf(Ur, 0)} г·мм; G6.3-ын зөвшөөрөгдөх U<sub>зөвш</sub> = e·m = ${nf(Up, 0)} г·мм (m = ${MROT} кг) → ${ok ? "<b>хангасан</b>" : "<b>хангаагүй</b> — шугаман бус хариу үйлдлийн улмаас 2 дахь засварын (trim) гүйлт хий: V₀ := одоогийн утга"}.`);
        X.step(5); if (!ok) { bal.V0 = null; bal.V1 = null; }
      } else if (k === "diag") {
        if (!meas && !env) { X.note("Эхлээд спектр авна уу", true); return; }
        const truth = fault(), g = P.guess, okk = g === truth, a = autoDx(meas, env);
        dx = { g, truth, ok: okk }; X.step(3);
        X.result(`<b>Онош:</b> таны сонголт «${FAULT[g]}» — ${okk ? "<b>зөв</b> (100 оноо)" : `<b>буруу</b>; бодит гэмтэл: «${FAULT[truth]}»`}. Шинжээчийн дүрмийн систем: «${a ? FAULT[a[0]] : "—"}» (${a ? nf(a[1], 0) : "—"} %). ` +
          (truth === "or" || truth === "ir" ? "Холхивчийн гэмтэл энгийн спектрт сул — огторгуйн спектрт BPFO/BPFI ба гармоникууд тод." : truth === "unb" ? "1× радиал давамгайлж, H/V фазын зөрүү ≈ 90°." : truth === "ang" || truth === "par" ? "2× ба тэнхлэгийн чиглэлийн 1×/2×; холбоосын хоёр талд фаз 180°." : truth === "loose" ? "Олон гармоник ба ½× дэд гармоник, V чиглэлд хүчтэй." : truth === "gear" ? "GMF = z·f_r орчимд ±f_r хажуу зурвас." : ""));
      } else if (k === "rec") {
        if (!meas) { X.note("Эхлээд спектр авна уу", true); return; }
        X.row([`Холхивч ${meas.loc[0]}`, meas.loc[1], +meas.ovr.toFixed(2), +meas.a1.toFixed(2), +meas.a2.toFixed(2), +meas.brg.toFixed(3), Math.round(meas.ph), zone(meas.ovr)]); X.step(2);
      }
    },
    tick(dt) {
      spin = lerp(spin, run ? +P.rpm : 0, clamp(dt * 1.5, 0, 1)); ang += spin / 60 * TAU * 0.06 * dt * 5; rot.rotation.x = ang; cpl.rotation.x = ang;
      const lvl = meas ? meas.ovr : run ? 1 : 0; shake += dt * 47; const amp = Math.min(0.04, lvl * 0.004) * spin / Math.max(1, +P.rpm);
      pb1.position.y = 0.3 + Math.sin(shake) * amp * 0.6; pb2.position.y = 0.3 + Math.sin(shake + 1.3) * amp; rot.position.y = SY + Math.sin(shake + 0.6) * amp * 0.8;
      if (g6(dt)) { setS(vfd.scr, [`${nf(spin, 0)} эрг/мин`, `${nf(spin / 60 * 2, 1)} Гц`]); setL(lblA, meas ? `${nf(meas.ovr, 2)} мм/с · ${zone(meas.ovr)}` : run ? "Хэмжилт хүлээж байна" : ""); }
    },
    read() {
      const f = fr(), m = meas, e = env, a = autoDx(m, e), b = bal;
      const r = [["f_r (1×)", nf(f, 2), "Гц"], ["BPFO / BPFI", `${nf(MULT.BPFO * f, 1)} / ${nf(MULT.BPFI * f, 1)}`, "Гц"], ["BSF / FTF", `${nf(MULT.BSF * f, 1)} / ${nf(MULT.FTF * f, 2)}`, "Гц"], ["GMF", nf(ZG * f, 1), "Гц"],
        ["Δf / бичлэг T", m ? `${nf(m.df, 3)} Гц / ${nf(m.T, 2)} с` : `${nf(+P.fmax / +P.lines, 3)} Гц / ${nf(+P.lines / +P.fmax, 2)} с`]];
      if (m) r.push(["Нийт хурд (10 Гц–f_max)", nf(m.ovr, 2), "мм/с RMS"], ["ISO бүс", zone(m.ovr)], ["1× / 2× / 3×", `${nf(m.a1, 2)} / ${nf(m.a2, 2)} / ${nf(m.a3, 2)}`, "мм/с"], ["1× фаз", nf(m.ph, 0), "°"]);
      if (e) r.push(["Хурдатгал (өндөр зурвас)", nf(e.rms, 3), "g RMS"], ["Оргил хүчин зүйл / куртоз", `${nf(e.cf, 2)} / ${nf(e.kurt, 2)}`]);
      if (a) r.push(["Дүрмийн онош", P.fault === "mys" && !dx ? "нууц (та оношлоно)" : `${FAULT[a[0]]} (${nf(a[1], 0)} %)`]);
      if (b.alpha) r.push(["Нөлөөллийн коэф. α", `${nf(cabs(b.alpha), 4)} ∠${nf(carg(b.alpha), 0)}°`, "(мм/с)/г"], ["Засварын жин", `${nf(cabs(b.C), 1)} г ∠${nf(carg(b.C), 0)}°`]);
      if (b.Vr) r.push(["Үлдэгдэл 1× / U_зөвш (G6.3)", `${nf(cabs(b.Vr), 2)} мм/с / ${nf(Uper(), 0)} г·мм`]);
      return r;
    },
    busy: () => run,
    snap: () => ({ run, seed, weights, bal, dx, m: meas ? { loc: meas.loc, fmax: meas.fmax, lines: meas.lines, df: meas.df, ovr: meas.ovr, a1: meas.a1, a2: meas.a2, a3: meas.a3, brg: meas.brg, gm: meas.gm, ph: meas.ph, T: meas.T, pts: mpts(meas) } : null }),
    load(s) {
      if (!s) return; run = !!s.run; seed = (+s.seed >>> 0) || seed; hid = hidden(); weights = Array.isArray(s.weights) ? s.weights.map((w) => ({ m: +w.m || 0, ang: +w.ang || 0, kind: w.kind === "t" ? "t" : "c" })) : [];
      const vv = (v) => (Array.isArray(v) ? [+v[0] || 0, +v[1] || 0] : null); const sb = s.bal || {}; bal = { V0: vv(sb.V0), V1: vv(sb.V1), tr: sb.tr ? { m: +sb.tr.m || 0, ang: +sb.tr.ang || 0 } : null, alpha: vv(sb.alpha), C: vv(sb.C), Vr: vv(sb.Vr) }; dx = s.dx || null;
      if (s.m && Array.isArray(s.m.pts)) { const pc = s.m.pts.map((q) => [+q[0] || 0, +q[1] || 0]); meas = { loc: String(s.m.loc || "2H"), fmax: +s.m.fmax || 1000, lines: +s.m.lines || 800, df: +s.m.df || 1, ovr: +s.m.ovr || 0, a1: +s.m.a1 || 0, a2: +s.m.a2 || 0, a3: +s.m.a3 || 0, brg: +s.m.brg || 0, gm: +s.m.gm || 0, ph: +s.m.ph || 0, T: +s.m.T || 0, pc, wave: null }; } else meas = null;
      env = null; X.act("run", { n: run ? "Ротор зогсоох" : "Ротор эргүүлэх", on: run }); placeSensor(); placeWeights(); setChart(); drawTab();
    },
  };
  shadow(motorG); shadow(rot);
  return I;
};

/* ======================= drive — Цахилгаан механик хөтлөгчийн динамик ======================= */
MM.drive = (X) => {
  const P = X.p;
  const LOADS = { conv: "Туузан конвейер (тогтмол момент, их инерц)", fan: "Сэнс (квадрат)", pump: "Насос (статик даралттай)", hoist: "Өргүүр (тогтмол, таталцал)", crush: "Бутлуур (цохилтот ачаалал)" };
  const METH = { dol: "Шууд (DOL)", yd: "Од–гурвалжин", soft: "Зөөлөн асаагч", vfd: "Давтамж хувиргагч (VFD)" }, MK = Object.keys(METH), MC = { dol: "#e11d48", yd: "#f59e0b", soft: "#7c3aed", vfd: "#16a34a" };
  const SN = { 3: 0.04, 55: 0.016, 160: 0.01, 315: 0.008, 630: 0.007, 1000: 0.006 };
  // ---- хөдөлгүүрийн өгөгдөл (P_n, туйл) ----
  function motor() {
    const Pk = +P.pn, pol = +P.poles, ns = 6000 / pol, sn = SN[Pk] || 0.01, nn = ns * (1 - sn), Tn = Pk * 1000 / (nn * TAU / 60);
    const kT = Pk <= 3 ? 2.8 : 2.5, kS = Pk <= 3 ? 2.2 : 2.0, kI = Pk <= 3 ? 6.0 : 6.5, U = Pk >= 630 ? 6000 : 400, In = Pk * 1000 / (Math.sqrt(3) * U * (Pk <= 3 ? 0.78 : 0.86));
    const sk = sn * (kT + Math.sqrt(kT * kT - 1)), Tk = kT * Tn, Tkl1 = 2 * Tk / (1 / sk + sk), Tdb = Math.max(0, kS * Tn - Tkl1);
    const Jm = 0.004 * Pk ** 1.3 * (pol / 4) ** 1.5, I0 = 0.35;
    let a = 1e-4, b = 5; const irn = Math.sqrt(1 - I0 * I0); for (let i = 0; i < 60; i++) { const sr = (a + b) / 2, v = kI * sn * Math.sqrt(1 + sr * sr) / Math.sqrt(sn * sn + sr * sr); if (v > irn) a = sr; else b = sr; }
    const sr = (a + b) / 2, tauTh = (20 + 40 * Math.min(1, Pk / 1000)) * 60;
    return { Pk, pol, ns, sn, nn, Tn, Tk, kT, kS, kI, In, U, sk, Tdb, Jm, I0, sr, tE: 12, tauTh, dTn: 80 };
  }
  let M = motor();
  const Tkl = (s, ad = true) => { s = clamp(s, -1, 2); if (Math.abs(s) < 1e-9) return 0; return 2 * M.Tk / (s / M.sk + M.sk / s) + (ad ? M.Tdb * s * Math.abs(s) : 0); };
  const Ipu = (s) => (s = clamp(s, -1, 2), Math.sqrt(M.I0 * M.I0 + (M.kI * Math.abs(s) * Math.sqrt(1 + M.sr * M.sr) / Math.sqrt(s * s + M.sr * M.sr)) ** 2));
  const incl = () => (0.03 * Math.cos(+P.inc * D2R) + Math.sin(+P.inc * D2R)) / (0.03 + Math.sin(6 * D2R));
  // ачааллын момент (хөдөлгүүрийн гол дээр), n — эрг/мин
  function TL(n, t, jam) {
    const Tr = +P.tl / 100 * M.Tn, r = Math.max(0, n / M.nn), kb = +P.kb, lo = n < 0.04 * M.ns, ty = P.load;
    let T;
    if (ty === "conv") { const run = Tr * incl(); T = lo ? (run >= 0 ? run * lerp(kb, 1, n / (0.04 * M.ns)) : run + (kb - 1) * Tr * 0.25 * (1 - n / (0.04 * M.ns))) : run; }
    else if (ty === "fan") T = Tr * (0.04 + 0.96 * r * r) + (lo ? (kb - 1) * 0.1 * Tr : 0);
    else if (ty === "pump") T = Tr * (0.25 + 0.75 * r * r) + (lo ? (kb - 1) * 0.15 * Tr : 0);
    else if (ty === "hoist") T = Tr * (lo ? lerp(kb, 1, n / (0.04 * M.ns)) : 1);
    else T = Tr * (lo ? lerp(kb, 1, n / (0.04 * M.ns)) : 1 + 0.45 * Math.max(0, Math.sin(TAU * 1.3 * t)) ** 6);
    return T + (jam ? 2.6 * M.Tn : 0);
  }
  const Jsum = () => M.Jm * (1 + +P.fj);
  const usc = () => (P.sup === "weak" ? 0.022 : 0.006);
  // ---- нэг асаалтын симуляц (2 масс: хөдөлгүүр + ачаа/тууз), h = 1 мс ----
  function sim(meth) {
    const S = { nss: ssSpeed(), meth, t: 0, w1: 0, w2: 0, th: 0, f: 0, Y: meth === "yd", trip: "", heat: 0, pk: { I: 0, T: 0, dU: 0, Ts: 0 }, tStart: null, tr: [], done: false, stop: false, jam: false, Ts: 0, Tm: 0, I: 0, U: 1, n: 0, Treg: 0 };
    return S;
  }
  function params2m() {
    const conv = P.load === "conv", Jr = +P.fj * M.Jm, J1 = M.Jm + (conv ? 0.15 : 0.5) * Jr, J2 = Math.max(1e-6, Jr - (J1 - M.Jm)), fn = conv ? 0.6 : 8;
    const k = (TAU * fn) ** 2 / (1 / J1 + 1 / J2), c = 2 * (conv ? 0.15 : 0.3) * Math.sqrt(k * J1 * J2 / (J1 + J2));
    return { J1, J2, k, c };
  }
  function step(S, h, mp) {
    const ns = M.ns, wS = ns * TAU / 60, n1 = S.w1 * 60 / TAU, n2 = S.w2 * 60 / TAU, ramp = +P.ramp;
    let Tm = 0, Iline = 0, U = 1;
    if (!S.stop && !S.trip) {
      if (S.meth === "vfd") {
        const fRate = 50 / ramp, nsf = ns * S.f / 50, se = (nsf - n1) / ns;
        Tm = Tkl(se, false) * (S.f < 5 ? 0.9 + 0.1 * S.f / 5 : 1);
        if (Tm > 1.6 * M.Tn) Tm = 1.6 * M.Tn;
        const hold = Ipu(se) > 1.5 && S.f > 0.5;
        if (S.f < 50 && !hold) { const u = S.f / 50, sc = 0.35 + 0.65 * Math.sin(Math.PI * clamp(u, 0.02, 0.98)); S.f = Math.min(50, S.f + fRate * h * sc * 1.25); }
        S.motI = Ipu(se); Iline = Math.max(0.05, Math.abs(Tm * S.w1) / (M.Pk * 1000) * 1.05 + 0.04);
        U = 1 / (1 + usc() * Iline);
      } else {
        let kU = 1, kIl = 1;
        if (S.meth === "yd" && S.Y) { kU = 1 / Math.sqrt(3); kIl = 1 / 3; }
        if (S.meth === "soft") { const u0 = +P.u0 / 100; kU = Math.min(1, u0 + (1 - u0) * S.t / ramp); kIl = kU; }
        const s = (ns - n1) / ns, I1 = Ipu(s) * (S.meth === "yd" && S.Y ? kIl : kIl);
        U = 1 / (1 + usc() * I1); Iline = I1 * U; Tm = Tkl(s) * (kU * U) ** 2; S.motI = Iline / (S.meth === "yd" && S.Y ? 1 / Math.sqrt(3) : 1);
        // од → гурвалжин сэлгэх
        if (S.meth === "yd" && S.Y && (n1 >= 0.9 * ns * (1 - M.sk * 0.4) || S.t >= Math.max(6, ramp))) { if (n1 < 0.1 * ns) { S.trip = "Од холболтоор хөдөлж чадсангүй (T_Y < T_эхлэл) — хамгаалалт таслав"; } else S.Y = false; }
      }
    } else if (S.stop === "ramp" && S.meth === "vfd" && !S.trip) {
      S.f = Math.max(0, S.f - 50 / ramp * h); const se = (ns * S.f / 50 - n1) / ns; Tm = Tkl(se, false); if (Tm < -1.6 * M.Tn) Tm = -1.6 * M.Tn; Iline = Math.max(0.02, Tm * S.w1 / (M.Pk * 1000)); S.motI = Ipu(se);
    }
    const brk = S.stop === "brake" ? 1.5 * M.Tn * Math.sign(S.w2 || 0) : 0;
    const TLd = TL(n2, S.t, S.jam);
    S.Ts = mp.k * S.th + mp.c * (S.w1 - S.w2);
    let a1 = (Tm - S.Ts) / mp.J1, a2;
    // хөдлөхөөс өмнөх тайван үрэлт (ачааны тал)
    if (Math.abs(S.w2) < 1e-3 && Math.abs(S.Ts) <= Math.abs(TLd) && TLd >= 0) { a2 = 0; S.w2 = 0; if (Tm <= TLd && S.w1 <= 0.5) { S.w1 = 0; S.th = Math.max(0, Tm) / mp.k; a1 = 0; } }   // хөдлөх моментод хүрээгүй: хөтлөгч зогсонги, тууз урьдчилан сунасан
    else a2 = (S.Ts - TLd - brk) / mp.J2;
    S.w1 += a1 * h; S.w2 += a2 * h; S.th += (S.w1 - S.w2) * h;
    if (S.stop && S.w1 <= 0 && S.w2 <= 0 && TLd >= 0) { S.w1 = S.w2 = 0; S.th = Math.max(0, S.th); S.done = true; }
    S.t += h; S.Tm = Tm; S.I = Iline; S.U = U; S.n = S.w1 * 60 / TAU;
    if (!S.stop) { S.heat += (S.motI || 0) ** 2 * h; S.pk.I = Math.max(S.pk.I, Iline); S.pk.T = Math.max(S.pk.T, Math.abs(Tm)); S.pk.dU = Math.max(S.pk.dU, 1 - U); S.pk.Ts = Math.max(S.pk.Ts, Math.abs(S.Ts)); }
    if (!S.trip && !S.stop && S.heat / (M.kI * M.kI * M.tE) > 1) S.trip = "Дулааны хамгаалалт ажиллав (I²t хэтэрсэн)";
    if (!S.trip && !S.stop && S.jam && S.t - (S.tJam || 0) > M.tE * 0.6 && S.n < 0.3 * ns) S.trip = "Гацалт: хөдөлгүүр зогсонги — хэт гүйдлийн хамгаалалт";
    if (S.trip && !S.stop) S.stop = "coast";
    if (S.tStart == null && !S.stop && S.n > 0) { const nss = S.nss; if (S.n >= 0.95 * nss && Math.abs(S.w1 - S.w2) < 0.05 * S.w1) S.tStart = S.t; }
  }
  // тогтворжсон хурд (ачааллын шинж ∩ хөдөлгүүрийн шинж)
  function ssSpeed(U = 1) { let a = 0, b = M.ns * 1.08; for (let i = 0; i < 60; i++) { const n = (a + b) / 2, s = (M.ns - n) / M.ns; if (Tkl(s) * U * U - TL(n, 0.3, false) > 0) a = n; else b = n; } return (a + b) / 2; }
  function tCalc() { let sum = 0, N = 40, ok = true; const nss = ssSpeed(); for (let i = 0; i < N; i++) { const n = nss * 0.95 * (i + 0.5) / N, s = (M.ns - n) / M.ns, Ta = Tkl(s) - TL(n, 0.3, false); if (Ta <= 0) { ok = false; break; } sum += Jsum() * (nss * 0.95 / N * TAU / 60) / Ta; } return ok ? sum : Infinity; }
  function runFull(meth) { const S = sim(meth), mp = params2m(), tr = []; let nx = 0; while (S.t < 90 && !(S.tStart != null && S.t > S.tStart + 1.5) && !S.done) { step(S, 0.001, mp); if (S.t >= nx) { tr.push([+S.t.toFixed(3), S.n, S.Tm, S.I * M.In, S.Ts]); nx += 0.03; } if (S.trip && S.t > 3 && S.n < 1) break; } S.tr = tr; return S; }
  function stats(S) { const Trun = Math.max(1e-6, Math.abs(TL(ssSpeed(), 0.3, false))); return { t: S.tStart, Ipk: S.pk.I, Tpk: S.pk.T / M.Tn, dU: S.pk.dU * 100, heat: S.heat / (M.kI * M.kI * M.tE) * 100, belt: S.pk.Ts / Trun, trip: S.trip }; }
  function rowOf(meth, st) { return [METH[meth], st.t != null ? +st.t.toFixed(2) : (st.trip ? "тасарсан" : "> 90"), +st.Ipk.toFixed(2), +st.Tpk.toFixed(2), +st.dU.toFixed(1), +st.heat.toFixed(0) + " %", +st.belt.toFixed(2)]; }

  /* ---- 3D: удирдлагын шүүгээ, хөдөлгүүр, редуктор, нисдэг дугуй, тоормос, налуу конвейер ---- */
  const AY = 1.25;
  X.add(X.rbox(7.4, 0.25, 2.2, 0.05, "#3f4a56", { m: 0.5, r: 0.5 }), -2.4, 0, -0.4);
  const cab = new T.Group(); X.add(cab, -6.9, 0, -1.6, 0.35); cab.add(X.rbox(1.8, 4.2, 1.0, 0.05, "#cbd5e1", { m: 0.3, r: 0.5 }));
  const unit = (y, c, nm) => { const g = new T.Group(); g.position.set(0, y, 0.52); cab.add(g); g.add(X.box(1.3, 0.9, 0.12, c, { m: 0.3 })); const led = X.sphere(0.06, X.mat("#334155")); led.position.set(0.5, 0.75, 0.08); g.add(led); X.tag(g, nm); return { g, led }; };
  const uK = unit(3.0, "#e5e7eb", "Контактор (DOL / Од–гурвалжин: K1, K2, K3)"), uS = unit(1.85, "#1f2937", "Зөөлөн асаагч (тиристор, U₀ → U_n налуу)"), uV = unit(0.5, "#0f766e", "Давтамж хувиргагч (V/f, S-муруй налуу)");
  const vScr = X.screen(0.8, 0.34, { px: 220, bg: "#0b1a12", init: "0.0 Гц" }); vScr.mesh.position.set(-0.15, 0.95, 0.6); cab.add(vScr.mesh);
  const ledOn = X.mat("#22c55e", { e: "#22c55e", ei: 1.5 }), ledOff = X.mat("#334155");
  const motorG = new T.Group(); X.add(motorG, -3.7, 0.25, -0.4);
  const mb = X.cyl(0.55, 0.55, 1.4, "#1d4ed8", { m: 0.4, r: 0.45 }); mb.rotation.z = Math.PI / 2; mb.position.y = AY - 0.25; motorG.add(mb);
  for (let k = 0; k < 10; k++) { const f = X.box(1.25, 0.16, 0.04, "#1e40af"); const a = k / 10 * TAU; f.position.set(0, AY - 0.25 + Math.sin(a) * 0.48, Math.cos(a) * 0.48); f.rotation.x = Math.PI / 2 - a; motorG.add(f); }
  const tbx = X.box(0.42, 0.3, 0.42, "#1e3a8a"); tbx.position.set(0, AY + 0.3, 0); motorG.add(tbx);
  [-0.45, 0.45].forEach((x) => { const ft = X.box(0.25, AY - 0.65, 1.0, "#1e3a8a"); ft.position.set(x, 0, 0); motorG.add(ft); });
  X.tag(motorG, "Асинхрон хөдөлгүүр: Клоссын шинж T = 2T_k/(s/s_k + s_k/s)");
  const shaft = X.add(X.cyl(0.07, 0.07, 5.6, "#c7ccd4", { m: 0.85, r: 0.25 }), -2.95, AY, -0.4); shaft.rotation.z = -Math.PI / 2; shaft.position.set(-2.95, AY, -0.4);
  const gb = X.add(X.rbox(1.0, 1.4, 1.2, 0.06, "#475569", { m: 0.4 }), -1.95, 0.25, -0.4); X.tag(gb, "Редуктор (i, η = 0.95) — ачааллыг J_L/i² болгон шилжүүлнэ");
  const fly = new T.Group(); X.add(fly, -0.6, AY, -0.4); const fdisc = []; for (let k = 0; k < 5; k++) { const d = X.cyl(0.85, 0.85, 0.12, k % 2 ? "#6b7280" : "#9ca3af", { m: 0.8, r: 0.3, seg: 36 }); d.rotation.z = Math.PI / 2; d.position.x = k * 0.14 - 0.3; fly.add(d); fdisc.push(d); }
  const fmark = X.box(0.6, 0.08, 0.08, "#f59e0b"); fmark.position.set(-0.05, 0.8, 0); fly.add(fmark);
  X.tag(fly, "Солигддог нисдэг дугуй (инерц J_L)");
  const dyn = new T.Group(); X.add(dyn, 0.75, 0.25, -0.4); const dd = X.cyl(0.62, 0.62, 0.6, "#7f1d1d", { m: 0.4 }); dd.rotation.z = Math.PI / 2; dd.position.y = AY - 0.25; dyn.add(dd); const ped = X.box(0.8, AY - 0.6, 0.7, "#334155"); dyn.add(ped);
  X.tag(dyn, "Нунтаг/гүйдлийн тоормос — ачааллын шинжийг (тогтмол, квадрат, цохилтот) тохируулна");
  // осциллограф (самбар)
  const sc = board(X, 3.6, 2.0, { px: 720, y: 1.0, bg: "#0b1220" }); X.add(sc.g, -2.6, 0, -2.6, 0.05); X.tag(sc.g, "Осциллограф / чадлын анализатор: n(t), T(t), I(t)");
  // налуу туузан конвейер
  const conv = new T.Group(); X.add(conv, 4.6, 0.9, -0.2); const cf = new T.Group(); conv.add(cf);
  const CL = 4.2, bTex = stripeTex(X, "#1f2937", "#475569"); bTex.repeat.set(10, 1); const beltM = own(X, "#ffffff", { r: 0.85, map: bTex });
  const bTop = new T.Mesh(new T.BoxGeometry(CL, 0.05, 0.8), beltM); bTop.position.y = 0.32; cf.add(bTop); const bBot = new T.Mesh(new T.BoxGeometry(CL, 0.05, 0.8), beltM); bBot.position.y = -0.32; cf.add(bBot);
  const pulG = new T.CylinderGeometry(0.3, 0.3, 0.9, 24); pulG.rotateX(Math.PI / 2); const head = new T.Mesh(pulG, X.mat("#334155", { m: 0.6 })), tail = new T.Mesh(pulG, X.mat("#334155", { m: 0.6 })); head.position.x = CL / 2; tail.position.x = -CL / 2; cf.add(head, tail);
  for (let k = 0; k < 7; k++) { const id = X.cyl(0.08, 0.08, 0.85, "#9ca3af", { m: 0.7 }); id.rotation.x = Math.PI / 2; id.position.set(-CL / 2 + 0.5 + k * 0.53, 0.2, -0.42); cf.add(id); }
  [-CL / 2 + 0.3, CL / 2 - 0.3].forEach((x) => { const s = X.box(0.08, 0.08, 0.9, "#64748b"); s.position.set(x, -0.45, 0); cf.add(s); });
  const lumps = []; for (let k = 0; k < 9; k++) { const l = X.box(0.2, 0.12, 0.3, "#57534e", { r: 0.95, flat: true }); l.position.set(-CL / 2 + k * 0.47, 0.35, ((k * 37) % 5 - 2) * 0.08); cf.add(l); lumps.push(l); }
  const tu = new T.Group(); cf.add(tu); tu.position.set(-CL / 2 + 0.6, -0.45, 0); const tuw = X.box(0.4, 0.45, 0.4, "#dc2626", { m: 0.3 }); tuw.position.y = -0.9; tu.add(tuw); const tur = rod(X, 0.015, X.mat("#111827")); tu.add(tur);
  X.tag(tu, "Хүндийн хүчний татуургын ачаа — туузны таталтын долгион (сунах) асаалтад хэлбэлзэнэ");
  [-1.7, 1.6].forEach((x) => X.add(X.box(0.15, 0.9, 0.15, "#475569"), 4.6 + x, 0, -0.2));
  X.tag(bTop, "Налуу туузан конвейерийн загвар (2 масстай уян тууз)");
  X.label("Удирдлагын шүүгээ", [-6.9, 4.5, -1.6]); X.label("Конвейер", [4.6, 2.2, -0.2]);
  const lblD = X.label("", [-2.0, 3.0, -0.4], { cls: "big" });
  const ui = { el: null };

  /* ---- төлөв ---- */
  let S = null, mp = params2m(), runs = {}, ks = 1, ang1 = 0, ang2 = 0, duty = null, rows = [], tr = [], g6 = gate(6), g30 = gate(30), dcy = [[100, 60], [130, 30], [40, 90]];
  function setChart() {
    const cv = P.cv || "n";
    if (cv === "n" || cv === "T" || cv === "I") {
      const k = { n: 1, T: 2, I: 3 }[cv], yl = { n: "n, эрг/мин", T: "T_м, Н·м", I: "I_шугам, А" }[cv];
      X.chartCfg({ x: "t, с", y: yl, type: "line", series: MK.map((m) => ({ n: METH[m], c: MC[m] })), lines: cv === "n" ? [{ y: +M.ns.toFixed(0), n: "n_s", c: "#94a3b8" }] : cv === "T" ? [{ y: +M.Tn.toFixed(1), n: "T_n", c: "#94a3b8" }] : [{ y: +M.In.toFixed(1), n: "I_n", c: "#94a3b8" }], xr: null, yr: null });
      MK.forEach((m, j) => X.plotSet(j, runs[m] ? runs[m].tr.map((p) => [p[0], p[k]]) : []));
    } else if (cv === "tn") {
      X.chartCfg({ x: "n, эрг/мин", y: "T, Н·м", type: "line", series: [{ n: "Хөдөлгүүр (U_n)", c: "#2563eb" }, { n: "Ачаалал T_L(n)", c: "#e11d48" }, { n: "Замнал (сүүлийн асаалт)", c: "#16a34a" }, { n: "Од холболт (⅓)", c: "#f59e0b" }], lines: [{ y: 0, c: "#94a3b8" }], xr: [0, +(M.ns * 1.02).toFixed(0)], yr: null });
      const a = [], b = [], y = []; for (let n = 0; n <= M.ns * 1.0; n += M.ns / 80) { const s = (M.ns - n) / M.ns; a.push([n, Tkl(s)]); b.push([n, TL(n, 0.3, false)]); y.push([n, Tkl(s) / 3]); }
      const last = S ? S.tr : runs.dol ? runs.dol.tr : []; X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, last.map((p) => [p[1], p[2]])); X.plotSet(3, y);
    } else {
      X.chartCfg({ x: "t, мин", y: "Хөдөлгүүрийн халалт Δθ, K", type: "line", series: [{ n: "Δθ(t)", c: "#e11d48" }, { n: "Ачаалал T/T_n ×50", c: "#94a3b8" }], lines: [{ y: M.dTn, n: "Δθ_зөвш (B анги)", c: "#7c3aed" }], xr: null, yr: null });
      X.plotSet(0, duty ? duty.th : []); X.plotSet(1, duty ? duty.ld : []);
    }
  }
  function drawScope() {
    sc.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); const d = S ? S.tr : [];
      txt(c, `${S ? METH[S.meth] : "Осциллограф"}  ·  ${M.Pk} кВт, ${M.pol} туйл`, 16, 22, { f: F(20, 800), c: "#e2e8f0" });
      if (!d.length) { txt(c, "Асаалт хүлээж байна", W / 2, H / 2, { f: F(26, 700), c: "#64748b", a: "center" }); return; }
      const tm = Math.max(2, d[d.length - 1][0]);
      gplot(c, 6, 40, W - 12, H - 46, [{ pts: d.map((p) => [p[0], p[1] / M.ns * 100]), c: "#38bdf8", w: 2.5 }, { pts: d.map((p) => [p[0], p[3] / M.In * 10]), c: "#fbbf24", w: 2 }, { pts: d.map((p) => [p[0], p[2] / M.Tn * 20]), c: "#f472b6", w: 2 }],
        { fs: 13, bg: "#0b1220", grid: "#1e293b", fg: "#94a3b8", lc: "#cbd5e1", xr: [0, tm], yr: [-20, 120], xl: "t, с — n %(хөх), I/I_n×10 (шар), T/T_n×20 (ягаан)" });
    });
  }
  function start() {
    if (S && !S.stop) { X.note("Хөдөлгүүр ажиллаж байна", true); return; }
    S = sim(P.meth); mp = params2m(); tr = []; S.tr = tr;
    const te = P.meth === "vfd" ? +P.ramp : P.meth === "soft" ? Math.max(+P.ramp, fin(tCalc(), 10)) : fin(tCalc(), 15);
    ks = clamp(Math.max(te, 3) / 6, 0.5, 8); X.step(3); if (P.meth !== "dol") X.step(4);
    [uK, uS, uV].forEach((u) => (u.led.material = ledOff)); ({ dol: uK, yd: uK, soft: uS, vfd: uV })[P.meth].led.material = ledOn;
  }
  function finishStart() {
    const st = stats(S); runs[S.meth] = { tr: S.tr.slice(), st }; const r = rowOf(S.meth, st); X.row(r); rows.push(r); setChart();
    const tc = tCalc();
    X.result(`<b>${METH[S.meth]}:</b> ${st.trip ? `<b>${st.trip}</b>. ` : `асаалт t = ${nf(st.t, 2)} с (тооцоо t ≈ J<sub>Σ</sub>·ω<sub>n</sub>/T<sub>дунд</sub> = ${Number.isFinite(tc) ? nf(tc, 2) : "∞"} с, DOL-ийн хувьд); `}I<sub>оргил</sub> = ${nf(st.Ipk, 2)}·I<sub>n</sub>, T<sub>оргил</sub> = ${nf(st.Tpk, 2)}·T<sub>n</sub>, ΔU = ${nf(st.dU, 1)} %, дулааны багтаамжийн ${nf(st.heat, 0)} % зарцуулав, туузны таталтын оргил = ${nf(st.belt, 2)}×ажлын. ` +
      (S.meth === "yd" && st.trip ? "Ачаалалтай конвейерийн хөдлөх момент од холболтын ⅓ моментоос их." : S.meth === "vfd" ? "VFD тэг хурдад бүрэн моментыг ≈ 1–1.5·I<sub>n</sub> гүйдлээр өгч, налуу нь туузны долгионыг намжаана." : ""));
  }
  function stopNow() { if (!S || S.stop) return; S.stop = P.stop === "ramp" ? (S.meth === "vfd" ? "ramp" : "coast") : P.stop; if (P.stop === "ramp" && S.meth !== "vfd") X.note("Налуугаар зогсоох нь зөвхөн VFD-д — чөлөөт зогсолт хийв"); }
  function runDuty() {
    const segs = dcy.map(([tp, t]) => [clamp(+tp, 0, 300) / 100, Math.max(1, +t)]), tot = segs.reduce((s, q) => s + q[1], 0);
    const Teq = Math.sqrt(segs.reduce((s, [tp, t]) => s + tp * tp * t, 0) / tot), Tmax = Math.max(...segs.map((q) => q[0])), okK = Tmax * M.Tn <= 0.8 * M.Tk;
    let th = 0, tm = 0; const pts = [], ld = []; const dtc = 5;
    for (let cyc = 0; tm < 4 * M.tauTh; cyc++) for (const [tp, t] of segs) { const I2 = 0.12 + 0.88 * tp * tp, tss = M.dTn * I2; for (let u = 0; u < t; u += dtc) { th += (tss - th) * (1 - Math.exp(-dtc / M.tauTh)); tm += dtc; if (pts.length < 590 && (tm % 30) < dtc) { pts.push([+(tm / 60).toFixed(2), +th.toFixed(2)]); ld.push([+(tm / 60).toFixed(2), tp * 50]); } } }
    duty = { th: pts, ld, Teq, Tmax, okK, thMax: Math.max(...pts.map((p) => p[1])) }; X.setParam("cv", "th"); setChart(); X.step(5);
    X.result(`<b>Ажлын мөчлөг</b> (${segs.map(([a, b]) => `${nf(a * 100, 0)} %·${b} с`).join(" + ")}): T<sub>eq</sub> = √(ΣT<sub>i</sub>²·t<sub>i</sub>/Σt<sub>i</sub>) = <b>${nf(Teq, 3)}·T<sub>n</sub></b> ${Teq <= 1 ? "≤ T<sub>n</sub> — S1 горимд тохирно" : "> T<sub>n</sub> — хөдөлгүүр хэт халах, том чадал сонгох"}; T<sub>max</sub> = ${nf(Tmax, 2)}·T<sub>n</sub> ${okK ? "≤" : ">"} 0.8·T<sub>k</sub> = ${nf(0.8 * M.kT, 2)}·T<sub>n</sub>. Тогтворжсон халалт ≈ ${nf(duty.thMax, 0)} K (зөвшөөрөгдөх ${M.dTn} K).`);
  }
  function buildUI() {
    const el = X.ui(`<div class="lab-dc"><b>Ажлын мөчлөгийн засварлагч (3 хэсэг)</b><table style="width:100%;font-size:13px">${dcy.map((r, i) => `<tr><td>${i + 1}.</td><td>T <input data-dc="${i}:0" type="number" min="0" max="300" step="5" value="${r[0]}" style="width:64px"> % T<sub>n</sub></td><td>t <input data-dc="${i}:1" type="number" min="1" max="3600" step="5" value="${r[1]}" style="width:64px"> с</td></tr>`).join("")}</table></div>`);
    ui.el = el; el.querySelectorAll("input[data-dc]").forEach((inp) => inp.addEventListener("change", () => { const [i, j] = inp.dataset.dc.split(":").map(Number); dcy[i][j] = clamp(+inp.value || 0, j ? 1 : 0, j ? 3600 : 300); X.sync(); }));
  }

  const I = {
    title: "Цахилгаан механик систем: хөдөлгүүр–редуктор–ажлын машины хөтлөгчийн тохирол, асаалтын динамик, ажлын горим",
    goal: "Конвейер, сэнс/насос, өргүүрийн <b>ачааллын механик шинж</b>-ийг асинхрон хөдөлгүүрийн момент–эргэлтийн муруйтай давхцуулж ажлын цэг, редукторын дамжуулах тоог сонгох; шилжүүлсэн инерцийн моментоор <b>асаалтын хугацаа, гүйдэл, халалт</b>-ыг шууд, зөөлөн асаагч, давтамж хувиргагчийн үед тооцоолж хэмжих; ажлын мөчлөгийн <b>эквивалент момент</b>-оор хөдөлгүүрийн чадлыг шалгаж, уруудах конвейерийн рекупераци, олон хөдөлгүүрийн ачаалал хуваарилалтыг судлах.",
    kit: ["Хөтлөгчийн стенд: асинхрон хөдөлгүүр 3 кВт, давтамж хувиргагч, зөөлөн асаагч, контактор", "Редуктор, инерцийн нисдэг дугуй (солигддог диск)", "Нунтаган/гүйдлийн тоормос (ачааллын шинж тохируулдаг)", "Моментын мэдрэгч, энкодер", "Чадлын анализатор, осциллограф", "Дулааны мэдрэгч"],
    theory: "<p><b>Хөдөлгөөний тэгшитгэл:</b> J<sub>Σ</sub>·dω/dt = T<sub>m</sub>(ω) − T<sub>L</sub>(ω); J<sub>Σ</sub> = J<sub>m</sub> + J<sub>L</sub>/i² (+ m·(v/ω)² шугаман масс: тууз + ачаа). Энд тууз уян (2 масс): T<sub>тууз</sub> = k·Δθ + c·Δω.</p>" +
      "<p><b>Хөдөлгүүр (Клосс):</b> T = 2·T<sub>k</sub>/(s/s<sub>k</sub> + s<sub>k</sub>/s), s = (n<sub>s</sub> − n)/n<sub>s</sub>; T<sub>эхлэл</sub>/T<sub>n</sub> 1.5–2.5, T<sub>k</sub>/T<sub>n</sub> 2–3 (гүн ховилт роторын нэмэлтээр эхлэлийн момент нэмэгдэнэ).</p>" +
      "<p><b>Ачааллын төрөл:</b> тогтмол (конвейер, өргүүр, бутлуур), шугаман, сэнс/насос T ∝ n², тогтмол чадал (ороогч); конвейерийн хөдлөх момент 1.3–1.6·T<sub>ажил</sub> (−30 °C-д илүү).</p>" +
      "<p><b>Асаалт:</b> t<sub>s</sub> = ∫J<sub>Σ</sub>·dω/(T<sub>m</sub> − T<sub>L</sub>) ≈ J<sub>Σ</sub>·ω<sub>n</sub>/T<sub>acc,дунд</sub>; DOL гүйдэл 5–7·I<sub>n</sub> → хүчдэлийн уналт ΔU ≈ I<sub>эхлэл</sub>·Z<sub>шугам</sub> (сул уурхайн сүлжээ) → T ∝ U²; халалт ∝ ∫I²dt (асаалт/цаг хязгаар; зогсонги хугацаа t<sub>E</sub>). Од–гурвалжин: I, T → ⅓; зөөлөн асаагч: T ∝ (U/U<sub>n</sub>)², I ∝ U; VFD (V/f const): бага хурдад бүрэн момент ≈ 1–1.5·I<sub>n</sub>, удирдлагатай налуу (S-муруй) → туузны таталтын түр процесс бага; гидромуфт.</p>" +
      "<p><b>Ажлын горим:</b> T<sub>eq</sub> = √(ΣT<sub>i</sub>²·t<sub>i</sub>/Σt<sub>i</sub>) ≤ T<sub>n</sub> (S1), S3–S6-д бууруулна; хэт ачааллын шалгалт T<sub>max</sub> ≤ 0.8·T<sub>k</sub>. Редуктор: i = n<sub>m</sub>/n<sub>L</sub>; шилжүүлсэн момент T<sub>L</sub>/(i·η). Рекупераци (уруудах конвейер, буулгалт): P &lt; 0 → тоормосны резистор эсвэл идэвхтэй шулуутгагч. Хос хөтлөгч: гулсалтын тохируулга / дроп / мастер–дагагч моментын удирдлага.</p>" +
      "<p><b>Дүгнэлт:</b> олон уурхайн хөтлөгчийг ажил биш, асаалт тодорхойлно: ачаалалтай конвейерт хүчдэл бууруулах асаагчийн өгч чадахгүй хөдлөх момент хэрэгтэй — тиймээс VFD нь тэг хурдад гүйдлийн огцом өсөлтгүйгээр момент өгдөг.</p>",
    safety: "Эргэх хэсгийн хаалт; VFD-ийн DC шугам унтраасны дараа ч цэнэгтэй (5 мин хүлээх); асаалтын үеийн моментын цохилт; хэт халсан хөдөлгүүр; аваарын зогсоолт.",
    steps: ["Ажлын машины төрөл, шаардлагатай хурд, моментыг тодорхойлж редукторын дамжуулах тоог сонгоно", "Хөдөлгүүр ба ачааллын механик шинжийг давхцуулж ажлын цэгийг олно", "Инерцийг шилжүүлж асаалтын хугацааг тооцоолно", "Шууд асаалтаар хурд, момент, гүйдлийн осциллограмм бичнэ", "Зөөлөн асаагч, VFD-ээр давтаж харьцуулна", "Ажлын мөчлөгөөр эквивалент моментыг шалгана"],
    params: [
      { k: "load", n: "Ажлын машин", opts: Object.entries(LOADS), v: "conv" },
      { k: "pn", n: "Хөдөлгүүрийн чадал P_n", opts: [[3, "3 кВт (стенд)"], [55, "55 кВт"], [160, "160 кВт"], [315, "315 кВт"], [630, "630 кВт (6 кВ)"], [1000, "1000 кВт (6 кВ)"]], v: 3 },
      { k: "poles", n: "Туйлын тоо", opts: [[2, "2 (3000 эрг/мин)"], [4, "4 (1500 эрг/мин)"], [6, "6 (1000 эрг/мин)"]], v: 4 },
      { k: "gi", n: "Редукторын дамжуулах тоо i", min: 1, max: 60, step: 0.5, v: 20 },
      { k: "fj", n: "Шилжүүлсэн инерц J_L/(i²·J_m)", min: 0.5, max: 50, step: 0.5, v: 10 },
      { k: "tl", n: "Ачааллын момент (конвейер: 6°-д)", u: "% T_n", min: 20, max: 150, step: 5, v: 90 },
      { k: "kb", n: "Хөдлөх моментын коэффициент", min: 1, max: 2, step: 0.05, v: 1.4 },
      { k: "meth", n: "Асаах арга", opts: Object.entries(METH), v: "dol" },
      { k: "u0", n: "Зөөлөн асаагчийн U₀", u: "%", min: 30, max: 70, step: 1, v: 40 },
      { k: "ramp", n: "Налуугийн хугацаа (зөөлөн 2–30 / VFD 2–60)", u: "с", min: 2, max: 60, step: 1, v: 10 },
      { k: "sup", n: "Сүлжээний богино залгааны чадал", opts: [["strong", "Хүчтэй"], ["weak", "Сул (урт 6 кВ кабель)"]], v: "strong" },
      { k: "inc", n: "Конвейерийн налуу δ", u: "°", min: -12, max: 16, step: 1, v: 6 },
      { k: "stop", n: "Зогсоох арга", opts: [["coast", "Чөлөөт"], ["ramp", "Налуугаар (VFD)"], ["brake", "Тоормосоор"]], v: "coast" },
      { k: "cv", n: "График", opts: [["n", "n(t) — аргуудыг давхцуулсан"], ["T", "T(t)"], ["I", "I(t)"], ["tn", "Момент–эргэлтийн хавтгай"], ["th", "Халалт — ажлын мөчлөг"]], v: "n" },
    ],
    actions: [{ k: "start", n: "Асаах", pri: true, icon: "play" }, { k: "stop", n: "Зогсоох", icon: "stop" }, { k: "jam", n: "Гацалт / хэт ачаалал", icon: "zap" }, { k: "duty", n: "Ажлын мөчлөг ажиллуулах", icon: "timer" }, { k: "cmp", n: "Аргуудыг харьцуулах", icon: "shuffle" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t, с", y: "n, эрг/мин", type: "line", series: MK.map((m) => ({ n: METH[m], c: MC[m] })) },
    cols: ["Арга", "t асаалт, с", "I оргил/I_n", "T оргил/T_n", "ΔU, %", "Халалт (I²t)", "Туузны таталтын оргил"],
    view: { pos: [-0.4, 6.6, 16.2], target: [-0.5, 1.5, -0.8] },
    reset() {
      M = motor(); S = null; runs = {}; duty = null; rows = []; tr = []; ang1 = ang2 = 0; dcy = [[100, 60], [130, 30], [40, 90]];
      [uK, uS, uV].forEach((u) => (u.led.material = ledOff)); buildUI(); X.plotClear(); setChart(); drawScope(); X.result(null); I._vis();
    },
    _vis() { conv.rotation.z = +P.inc * D2R; conv.visible = true; const nd = clamp(Math.round(Math.log2(1 + +P.fj)), 1, 5); fdisc.forEach((d, k) => (d.visible = k < nd)); },
    onParam(k) {
      if (k === "pn" || k === "poles") { M = motor(); runs = {}; }
      if (k === "load" || k === "gi") X.step(0);
      if (k === "tl" || k === "kb" || k === "inc" || k === "load") X.step(1);
      if (k === "fj") X.step(2);
      if (k === "meth" && P.meth === "yd" && P.load === "conv" && Tkl(1) / 3 < TL(0, 0, false)) X.note("Анхаар: од холболтын эхлэлийн момент (⅓·T_эхлэл) конвейерийн хөдлөх моментоос бага", true);
      I._vis(); if (k !== "meth" && k !== "stop" && k !== "u0" && k !== "ramp") setChart();
    },
    onAction(k) {
      if (k === "start") start();
      else if (k === "stop") stopNow();
      else if (k === "jam") { if (!S || S.stop) { X.note("Эхлээд хөдөлгүүрийг асаана уу", true); return; } S.jam = !S.jam; S.tJam = S.t; X.note(S.jam ? "Гацалт: ачаалал +2.6·T_n" : "Гацалтыг арилгав", S.jam); }
      else if (k === "duty") runDuty();
      else if (k === "cmp") {
        X.clearRows(); rows = []; MK.forEach((m) => { const s = runFull(m), st = stats(s); runs[m] = { tr: s.tr, st }; const r = rowOf(m, st); X.row(r); rows.push(r); });
        if (!["n", "T", "I"].includes(P.cv)) X.setParam("cv", "n"); setChart(); X.step(4);
        const b = (m) => runs[m].st; X.result(`<b>Харьцуулалт:</b> DOL — I<sub>оргил</sub> ${nf(b("dol").Ipk, 1)}·I<sub>n</sub>, ΔU ${nf(b("dol").dU, 1)} %, туузны оргил ${nf(b("dol").belt, 2)}×; од–гурвалжин — ${b("yd").trip ? "<b>асаж чадсангүй</b>" : `t = ${nf(b("yd").t, 1)} с`}; зөөлөн — ${b("soft").trip ? "<b>тасарсан</b>" : `t = ${nf(b("soft").t, 1)} с`}, I ${nf(b("soft").Ipk, 1)}·I<sub>n</sub>; VFD — I ${nf(b("vfd").Ipk, 2)}·I<sub>n</sub> (шугам), туузны оргил ${nf(b("vfd").belt, 2)}×.`);
      } else if (k === "rec") {
        if (!S) { X.note("Эхлээд асаана уу", true); return; } const st = stats(S); const r = rowOf(S.meth, st); X.row(r); rows.push(r);
      }
    },
    tick(dt) {
      if (S && !S.done) {
        const H = dt * ks, n = Math.max(1, Math.ceil(H / 0.001)), h = H / n;
        for (let i = 0; i < n; i++) { step(S, h, mp); if (g30(h)) tr.push([+S.t.toFixed(3), S.n, S.Tm, S.I * M.In, S.Ts]); }
        if (tr.length > 1500) tr.splice(0, tr.length - 1500);
        if (!S.fin && (S.tStart != null && S.t > S.tStart + 1.0 || S.trip)) { S.fin = true; finishStart(); if (S.trip) X.note(S.trip, true); }
      }
      const w1 = S ? S.w1 : 0, w2 = S ? S.w2 : 0; ang1 += w1 / Math.max(10, M.ns * TAU / 60) * 12 * dt; ang2 += w2 / Math.max(10, M.ns * TAU / 60) * 12 * dt;
      shaft.rotation.x = ang1; fly.rotation.x = ang1 / Math.max(1, +P.gi) * 4; dd.rotation.x = fly.rotation.x;
      if (P.load === "conv") { bTex.offset.x -= (w2 / Math.max(1, M.ns * TAU / 60)) * dt * 1.6; head.rotation.z = -ang1 * 0.3; tail.rotation.z = -ang2 * 0.3; lumps.forEach((l, k) => { l.position.x = -CL / 2 + ((k * 0.47 + ang2 * 0.03) % CL); }); }
      const Trun = Math.abs(TL(M.nn, 0, false)) || 1, dev = S ? clamp((S.Ts - Trun) / Trun, -1.5, 3) : 0; tu.position.y = -0.45 - dev * 0.12; seg(tur, 0, 0, 0, 0, -0.68 - dev * 0.12 * 0 - 0.0, 0); tuw.position.y = -0.9 - dev * 0.12;
      if (g6(dt)) { drawScope(); setS(vScr, S && S.meth === "vfd" ? `${nf(S.f, 1)} Гц` : S ? `${nf(S.U * 100, 0)} % U` : "0.0 Гц"); setL(lblD, S ? `n = ${nf(S.n, 0)} эрг/мин · I = ${nf(S.I, 2)}·I_n` : `${M.Pk} кВт · ${M.pol} туйл`); }
    },
    read() {
      const nss = ssSpeed(), s = (M.ns - nss) / M.ns, Tss = TL(nss, 0.3, false), Pss = Tss * nss * TAU / 60 / 1000, tc = tCalc(), st = S ? stats(S) : null, Jl = +P.fj * M.Jm * (+P.gi) ** 2;
      const Q = S ? S.heat : 0, Nst = Q > 0 ? Math.floor(3600 * Math.max(0.05, 1 - (Tss / M.Tn) ** 2) * 0.5 / Q) : null;
      const r = [["n_s / n_n", `${nf(M.ns, 0)} / ${nf(M.nn, 0)}`, "эрг/мин"], ["T_n / T_k", `${nf(M.Tn, 1)} / ${nf(M.Tk, 1)}`, "Н·м"], ["I_n", `${nf(M.In, 1)} А (${M.U} В)`], ["Ажлын цэг: n, s", `${nf(nss, 0)} эрг/мин, ${nf(s * 100, 2)} %`],
        ["Ачааллын гол n_L", nf(nss / +P.gi, 1), "эрг/мин"], ["Момент T_L, чадал", `${nf(Tss, 1)} Н·м, ${nf(Pss, 2)} кВт`], ["J_m / J_L (ачааны гол)", `${nf(M.Jm, 3)} / ${nf(Jl, 1)}`, "кг·м²"], ["Асаалт: тооцоо / хэмжилт", `${Number.isFinite(tc) ? nf(tc, 2) : "∞"} / ${st && st.t != null ? nf(st.t, 2) : "—"}`, "с"]];
      if (S) r.push(["n / T_m / I", `${nf(S.n, 0)} / ${nf(S.Tm, 1)} / ${nf(S.I * M.In, 1)}`, "эрг/мин, Н·м, А"], ["I оргил / ΔU", `${nf(st.Ipk, 2)}·I_n / ${nf(st.dU, 1)} %`], ["Дулааны багтаамж", nf(st.heat, 0), "%"], ["Асаалт/цаг (зөвш.)", Nst != null ? String(Math.min(60, Nst)) : "—"]);
      if (S && S.trip) r.push(["⚠ Хамгаалалт", S.trip]);
      if (Pss < 0) r.push(["Рекупераци", nf(-Pss, 2), "кВт → резистор/AFE"]);
      if (duty) r.push(["T_eq / T_n", nf(duty.Teq, 3)], ["T_max ≤ 0.8·T_k", duty.okK ? "тийм" : "үгүй"]);
      r.push(["Хос хөтлөгч (s_n зөрүү 20 %)", `${nf(1.2 / 2.2 * 100, 1)} / ${nf(1 / 2.2 * 100, 1)} %`]);
      return r;
    },
    busy: () => !!(S && !S.done && !(S.fin && S.stop)),
    snap: () => ({ runs: Object.fromEntries(Object.entries(runs).map(([k, v]) => [k, { tr: v.tr.filter((_, i) => i % 2 === 0).slice(-250), st: v.st }])), dcy, duty: duty ? { Teq: duty.Teq, Tmax: duty.Tmax, okK: duty.okK, thMax: duty.thMax, th: duty.th, ld: duty.ld } : null }),
    load(s) {
      if (!s) return; M = motor();
      runs = {}; if (s.runs) for (const k of MK) if (s.runs[k] && Array.isArray(s.runs[k].tr)) runs[k] = { tr: s.runs[k].tr.map((p) => p.map((q) => +q || 0)), st: s.runs[k].st || {} };
      if (Array.isArray(s.dcy) && s.dcy.length === 3) dcy = s.dcy.map((r) => [+r[0] || 0, +r[1] || 1]);
      duty = s.duty && Array.isArray(s.duty.th) ? s.duty : null; buildUI(); setChart(); I._vis();
    },
    dispose() { bTex.dispose(); beltM.dispose(); },
  };
  shadow(motorG); shadow(cab); shadow(conv);
  return I;
};

/* ======================= maint — Найдвартай ажиллагаа, засвар үйлчилгээ ======================= */
// Ланцошийн Γ(x)
function gammaF(x) {
  const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gammaF(1 - x));
  x -= 1; let a = c[0]; const t = x + g + 0.5; for (let i = 1; i < 9; i++) a += c[i] / (x + i);
  return Math.sqrt(TAU) * t ** (x + 0.5) * Math.exp(-t) * a;
}
MM.maint = (X) => {
  const P = X.p;
  const COMP = { tyre: { n: "Автосамосвалын дугуй (β ≈ 2.5)", b: 2.5, e: 5000 }, seal: { n: "Насосны механик битүүмжлэл (β ≈ 1.2)", b: 1.2, e: 8000 }, idler: { n: "Конвейерийн булны холхивч (β ≈ 1.8)", b: 1.8, e: 25000 }, elec: { n: "Электрон блок (β ≈ 0.8)", b: 0.8, e: 30000 }, teeth: { n: "Экскаваторын шанаганы шүд (β ≈ 3.5)", b: 3.5, e: 600 }, unk: { n: "Үл мэдэгдэх эд анги", b: 0, e: 0 } };
  const JOB = [["iso", "Эрчим хүчийг тусгаарлагчаар салгах"], ["lock", "Цоож, шошго зүүх (LOTO)"], ["try", "Асаах оролдлого (try-out) — эрчим хүчгүйг шалгах"], ["dis", "Холбоос, хуучин холхивчийг татагчаар авах"], ["heat", "Шинэ холхивчийг индукцээр халаах"], ["fit", "Холхивчийг гол дээр суулгах (k6)"], ["tq", "Боолтыг моментын түлхүүрээр чангалах"], ["aln", "Лазераар тэнхлэг тохируулах"], ["test", "LOTO авч, туршилтаар ажиллуулах"]];
  let seed = newSeed(), data = [], fit = null, job = null;
  const truth = () => { const c = COMP[P.comp] || COMP.tyre; if (c.b) return c; const r = rng(seed ^ 0x9e37); return { b: 0.7 + r() * 3.3, e: Math.round(500 + r() * 19500) }; };
  // ---- өгөгдөл: нууц Вейбуллаас (seed), цензуртай, Жонсоны тохируулсан ранг, Бенардын медиан ранг ----
  function gen() {
    const r = rng(seed), tr = truth(), n = +P.n, nc = Math.round(n * +P.cens / 100), L = [];
    for (let i = 0; i < n; i++) { const t = tr.e * (-Math.log(1 - r() * 0.9999)) ** (1 / tr.b); L.push({ t, f: true }); }
    for (let i = 0; i < nc; i++) { const k = Math.floor(r() * n); L[k] = { t: L[k].t * (0.2 + 0.7 * r()), f: false }; }
    L.sort((a, b) => a.t - b.t);
    let prev = 0; L.forEach((d, i) => { const rr2 = n - i; if (d.f) { prev += (n + 1 - prev) / (1 + rr2); d.rank = prev; d.F = (prev - 0.3) / (n + 0.4); d.x = Math.log(d.t); d.y = Math.log(-Math.log(1 - d.F)); } });
    return L;
  }
  function doFit() {
    const pts = data.filter((d) => d.f).map((d) => [d.x, d.y]); if (pts.length < 3) return null;
    const lf = X.linfit(pts); if (!lf || !(lf.a > 0)) return null;
    const b = lf.a, e = Math.exp(-lf.b / lf.a), n = pts.length, mx = pts.reduce((s, p) => s + p[0], 0) / n, sxx = pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0), sse = pts.reduce((s, p) => s + (p[1] - (lf.a * p[0] + lf.b)) ** 2, 0), se = Math.sqrt(sse / Math.max(1, n - 2) / Math.max(1e-9, sxx));
    return { b, e, r2: lf.r2, se, nf: n };
  }
  const Rw = (t, b, e) => Math.exp(-((t / e) ** b));
  function kpi(f) {
    if (!f) return null; const b = f.b, e = f.e, mtbf = e * gammaF(1 + 1 / b), b10 = e * (-Math.log(0.9)) ** (1 / b), A = mtbf / (mtbf + +P.mttr);
    const T = +P.tpm, R = Rw(T, b, e), sys = P.lay === "par2" ? 1 - (1 - R) ** 2 : P.lay === "k23" ? 3 * R * R - 2 * R ** 3 : R ** 3;
    const Cp = +P.cp, Cf = Cp * +P.cfcp, crv = [], N = 240, Tmax = 3 * e; let best = null, intR = 0, tp = 0;
    const dt = Tmax / (N * 20); let k = 0;
    for (let t = dt; t <= Tmax + 1e-9; t += dt) { intR += (Rw(tp, b, e) + Rw(t, b, e)) / 2 * dt; tp = t; k++; if (k % 20 === 0 && t > 0.02 * e) { const c = (Cp * Rw(t, b, e) + Cf * (1 - Rw(t, b, e))) / intR; crv.push([t, c]); if (!best || c < best[1]) best = [t, c]; } }
    const rtf = Cf / mtbf, hasMin = b > 1.05 && best && best[0] < Tmax * 0.97 && best[1] < rtf * 0.995;
    let intT = 0; for (let i = 0; i < 400; i++) { const t0 = T * i / 400, t1 = T * (i + 1) / 400; intT += (Rw(t0, b, e) + Rw(t1, b, e)) / 2 * (t1 - t0); }
    const cT = (Cp * R + Cf * (1 - R)) / Math.max(1e-9, intT);
    const lam = +P.fleet * 20 / mtbf, mu = lam * +P.lead, sl = +P.sl / 100; let s = 0, cdf = Math.exp(-mu), pk = cdf; while (cdf < sl && s < 200) { s++; pk *= mu / s; cdf += pk; }
    const D = lam * 365, eoq = Math.sqrt(2 * D * 150 / Math.max(1, 0.25 * Cp));
    return { b, e, mtbf, b10, A, R, sys, crv, best, rtf, hasMin, cT, Cf, lam, mu, s, so: 1 - cdf, eoq, D, insp: +P.pf / 2 };
  }
  let K = null;
  const pattern = (b) => (b < 0.95 ? "эхний үеийн (β < 1)" : b <= 1.1 ? "санамсаргүй (β ≈ 1)" : "элэгдлийн (β > 1)");

  /* ---- 3D: засварын ажлын байр ---- */
  const BY = 0.25;
  X.add(X.rbox(4.6, 0.25, 1.6, 0.05, "#475569", { m: 0.5 }), -2.1, 0, -0.2);
  const mot = new T.Group(); X.add(mot, -3.3, BY, -0.2); const mb = X.cyl(0.5, 0.5, 1.3, "#1d4ed8", { m: 0.4 }); mb.rotation.z = Math.PI / 2; mb.position.y = 0.85; mot.add(mb); [-0.4, 0.4].forEach((x) => { const f = X.box(0.22, 0.45, 0.9, "#1e3a8a"); f.position.x = x; mot.add(f); });
  X.tag(mot, "Хөдөлгүүр 30 кВт — засварын объект");
  const pump = new T.Group(); X.add(pump, -1.2, BY, -0.2); const vol = X.cyl(0.6, 0.6, 0.5, "#b91c1c", { m: 0.4 }); vol.rotation.x = Math.PI / 2; vol.position.y = 0.95; pump.add(vol); const ped = X.box(0.6, 0.45, 0.8, "#7f1d1d"); pump.add(ped);
  const noz = X.cyl(0.18, 0.18, 0.6, "#991b1b"); noz.position.set(0, 1.4, 0); pump.add(noz); X.tag(pump, "Төвөөс зугтах насос — холхивчийн суурь (холхивч солих)");
  const shaft = X.add(X.cyl(0.06, 0.06, 1.3, "#c7ccd4", { m: 0.85 }), -2.6, BY + 0.85, -0.2); shaft.rotation.z = Math.PI / 2;
  const cplg = new T.Group(); X.add(cplg, -2.2, BY + 0.85, -0.2); [-0.1, 0.1].forEach((x) => { const h = X.cyl(0.22, 0.22, 0.18, "#f59e0b", { m: 0.5 }); h.rotation.z = Math.PI / 2; h.position.x = x - 0.09; cplg.add(h); });
  // лазер тэнхлэг тохируулагч
  const lz = new T.Group(); X.add(lz, -2.2, BY + 0.85, -0.2); [-0.45, 0.45].forEach((x) => { const hd = X.box(0.18, 0.3, 0.22, "#facc15", { m: 0.3 }); hd.position.set(x, 0.25, 0); lz.add(hd); });
  const beam = rod(X, 0.01, own(X, "#ef4444", { e: "#ef4444", ei: 2, op: 0.8 })); lz.add(beam); seg(beam, -0.36, 0.4, 0, 0.36, 0.4, 0); lz.visible = false;
  X.tag(lz, "Лазер тэнхлэг тохируулагч (зөрөлт ≤ 0.05 мм, 0.05 мм/100 мм)");
  // тусгаарлагч, LOTO
  const iso = new T.Group(); X.add(iso, -5.6, 0, -0.9); iso.add(X.cyl(0.05, 0.05, 2.0, "#64748b", { m: 0.6 })); const ib = X.box(0.7, 0.9, 0.35, "#e5e7eb", { m: 0.3 }); ib.position.y = 1.7; iso.add(ib);
  const hnd = new T.Group(); hnd.position.set(0.0, 2.15, 0.2); iso.add(hnd); const hb = X.box(0.12, 0.4, 0.08, "#dc2626"); hb.position.y = -0.2; hnd.add(hb);
  const hasp = X.box(0.2, 0.14, 0.04, "#dc2626", { m: 0.4 }); hasp.position.set(0.15, 1.95, 0.2); iso.add(hasp); const tag = X.text("ҮЛ АСААХ!\nLOTO", { w: 0.5, size: 48, color: "#ffffff", bg: "#dc2626" }); tag.position.set(0.15, 1.65, 0.23); iso.add(tag);
  X.tag(iso, "Тусгаарлагч таслуур — цоож (hasp), «ҮЛ АСААХ» шошго", () => I.onAction("start"));
  // индукцийн халаагч, холхивч
  const heater = new T.Group(); X.add(heater, 0.9, 0, 0.4); heater.add(X.rbox(1.0, 0.7, 0.8, 0.05, "#1e40af", { m: 0.3 })); const yoke = X.box(0.14, 0.7, 0.14, "#64748b", { m: 0.6 }); yoke.position.set(0, 0.7, 0); heater.add(yoke);
  const brgM = own(X, "#9ca3af", { m: 0.85, r: 0.3, e: "#000000" }); const brg = new T.Mesh(new T.TorusGeometry(0.22, 0.07, 10, 28), brgM); brg.position.set(0, 1.1, 0); heater.add(brg);
  const hscr = X.screen(0.6, 0.22, { px: 200, bg: "#0b1a12", init: "20 °C" }); hscr.mesh.position.set(0, 0.45, 0.41); heater.add(hscr.mesh);
  X.tag(heater, "Индукцийн халаагч: 80–110 °C (хэзээ ч > 125 °C биш)");
  const puller = new T.Group(); X.add(puller, -0.75, BY + 0.85, -0.2); const pc = X.cyl(0.05, 0.05, 0.5, "#111827"); pc.rotation.z = Math.PI / 2; puller.add(pc); for (let k = 0; k < 3; k++) { const j = X.box(0.4, 0.05, 0.05, "#334155"); const a = k / 3 * TAU; j.position.set(-0.15, Math.cos(a) * 0.2, Math.sin(a) * 0.2); puller.add(j); } puller.visible = false;
  X.tag(puller, "Холхивч татагч (3 хөлтэй)");
  const wrench = new T.Group(); X.add(wrench, 0.2, BY, 1.0); const wh = X.box(1.1, 0.06, 0.08, "#374151", { m: 0.7 }); wh.position.x = 0.55; wrench.add(wh); const wsc = X.cyl(0.07, 0.07, 0.12, "#9ca3af", { m: 0.8 }); wrench.add(wsc);
  X.tag(wrench, "Моментын түлхүүр");
  // төлөвлөгчийн ширээ, CMMS дэлгэц
  const desk = X.add(X.box(2.6, 1.3, 1.2, "#a16207", { r: 0.7 }), 3.4, 0, -1.4); X.tag(desk, "Төлөвлөгчийн ширээ");
  const mon = X.monitor({ w: 2.6, h: 1.6 }); X.add(mon.g, 3.4, 1.3, -1.6); X.tag(mon.g, "CMMS: эвдрэлийн бүртгэл, Вейбуллын график");
  // сэлбэгийн тавиур
  const shelf = new T.Group(); X.add(shelf, 5.7, 0, -1.4); [-0.8, 0.8].forEach((x) => { const p = X.box(0.08, 3.2, 0.08, "#475569"); p.position.x = x; shelf.add(p); }); [0.3, 1.3, 2.3].forEach((y) => { const s = X.box(1.7, 0.05, 0.8, "#94a3b8"); s.position.y = y; shelf.add(s); });
  const bins = []; for (let k = 0; k < 12; k++) { const b = X.box(0.3, 0.3, 0.5, k % 2 ? "#0ea5e9" : "#0284c7", { m: 0.2 }); b.position.set(-0.6 + (k % 4) * 0.4, 0.35 + Math.floor(k / 4) * 1.0, 0); shelf.add(b); bins.push(b); }
  const reo = X.text("ЗАХИАЛАХ", { w: 0.7, size: 48, color: "#ffffff", bg: "#dc2626" }); reo.position.set(0, 3.25, 0.05); shelf.add(reo);
  X.tag(shelf, "Сэлбэгийн агуулах: агуулахын карт, дахин захиалах түвшин");
  X.label("Засварын объект", [-2.2, 2.3, -0.2]); X.label("Сэлбэг", [5.7, 3.6, -1.4]); X.label("CMMS", [3.4, 3.2, -1.6]);
  const lblJ = X.label("", [-2.2, 2.9, -0.2], { cls: "big" });

  /* ---- график, дэлгэц ---- */
  function setChart() {
    const cv = P.cv || "weib";
    if (cv === "weib") {
      X.chartCfg({ x: "ln t (t — цаг)", y: "ln(−ln(1 − F))", type: "scatter", fit: true, series: [{ n: "Эвдрэл (медиан ранг)", c: "#2563eb" }], lines: fit ? [{ y: 0, n: "63.2 % (t = η)", c: "#e11d48" }, { x: +Math.log(fit.e).toFixed(3), n: "ln η", c: "#7c3aed" }] : [{ y: 0, n: "63.2 %", c: "#e11d48" }], xr: null, yr: null });
      X.plotSet(0, data.filter((d) => d.f).map((d) => [+d.x.toFixed(4), +d.y.toFixed(4)]));
    } else if (cv === "cost") {
      X.chartCfg({ x: "Урьдчилан солих хугацаа T, ц", y: "Зардлын хурд C(T), $/ц", type: "line", fit: false, series: [{ n: "C(T)", c: "#2563eb" }, { n: "Сонгосон T", c: "#e11d48" }], lines: K ? [{ y: +K.rtf.toPrecision(4), n: "Эвдрэл хүртэл (RTF)", c: "#64748b" }, ...(K.hasMin ? [{ x: +K.best[0].toFixed(0), n: "T*", c: "#16a34a" }] : [])] : [], xr: null, yr: K ? [0, +(K.rtf * 3).toPrecision(3)] : null });
      X.plotSet(0, K ? K.crv.map((p) => [+p[0].toFixed(1), +Math.min(p[1], K.rtf * 3).toPrecision(5)]) : []); X.plotSet(1, K ? [[+P.tpm, Math.min(K.cT, K.rtf * 3)]] : []);
    } else {
      const b = fit ? fit.b : truth().b, e = fit ? fit.e : truth().e, a = [], bt = [];
      X.chartCfg({ x: "t, ц", y: "Эвдрэлийн эрчим h(t), 1/ц", type: "line", fit: false, series: [{ n: `h(t), β = ${nf(b, 2)}`, c: "#2563eb" }, { n: "«Ванн» муруй (жишээ)", c: "#94a3b8" }], lines: [], xr: null, yr: null });
      const h = (t, bb, ee) => bb / ee * (t / ee) ** (bb - 1);
      for (let i = 1; i <= 120; i++) { const t = 2.5 * e * i / 120; a.push([+t.toFixed(1), h(t, b, e)]); bt.push([+t.toFixed(1), h(t, 0.5, e * 4) * 0.5 + 1 / (e * 2) + h(t, 4, e * 1.6) * 0.6]); }
      const hm = Math.max(...a.map((p) => p[1]).slice(5), ...bt.map((p) => p[1]).slice(5)) * 1.3; X.plotSet(0, a.map((p) => [p[0], Math.min(p[1], hm)])); X.plotSet(1, bt.map((p) => [p[0], Math.min(p[1], hm)]));
    }
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, `CMMS · ${(COMP[P.comp] || COMP.tyre).n}`, 24, 34, { f: F(30, 800), c: "#e2e8f0" });
    const pts = data.filter((d) => d.f).map((d) => [d.x, d.y]);
    if (!pts.length) { txt(c, "Эвдрэлийн өгөгдлийг ачаална уу", W / 2, H / 2, { f: F(36, 700), c: "#64748b", a: "center" }); mon.refresh(); return; }
    const xa = Math.min(...pts.map((p) => p[0])) - 0.3, xb = Math.max(...pts.map((p) => p[0])) + 0.3, ln = fit ? [[xa, fit.b * (xa - Math.log(fit.e))], [xb, fit.b * (xb - Math.log(fit.e))]] : [];
    gplot(c, 10, 60, W * 0.62, H - 70, [{ pts, c: "#38bdf8", line: false, dots: 6 }, { pts: ln, c: "#fbbf24", w: 3 }], { fs: 20, bg: "#0f172a", grid: "#1e293b", fg: "#94a3b8", lc: "#cbd5e1", xr: [xa, xb], xl: "ln t", yl: "ln(−ln(1−F))", lines: [{ y: 0, n: "63.2 %", c: "#f87171" }] });
    const x0 = W * 0.66; let y = 100; const L = (s, col) => { txt(c, s, x0, y, { f: F(26, 700), c: col || "#e2e8f0" }); y += 44; };
    if (fit) { L(`β = ${nf(fit.b, 2)}`, "#fbbf24"); L(`η = ${nf(fit.e, 0)} ц`); L(`R² = ${nf(fit.r2, 3)}`); }
    if (K) { L(`MTBF = ${nf(K.mtbf, 0)} ц`); L(`A = ${nf(K.A * 100, 2)} %`); L(K.hasMin ? `T* = ${nf(K.best[0], 0)} ц` : "PM: утгагүй", K.hasMin ? "#86efac" : "#fca5a5"); L(`Сэлбэг s = ${K.s}`); }
    mon.refresh();
  }
  function shelfVis() { const s = K ? K.s : 0; bins.forEach((b, k) => (b.visible = k < Math.min(12, s))); reo.visible = !!K && K.s > 0 && K.so > 1 - +P.sl / 100 + 1e-9; }
  function analyze() { fit = doFit(); K = kpi(fit); setChart(); drawMon(); shelfVis(); }
  function loadData() {
    seed = newSeed(); data = gen(); X.clearRows();
    data.forEach((d, i) => X.row([i + 1, +d.t.toFixed(0), d.f ? +d.F.toFixed(4) : "—", +Math.log(d.t).toFixed(4), d.f ? +d.y.toFixed(4) : "—", d.f ? "эвдрэл" : "цензур"]));
    fit = null; K = null; setChart(); drawMon(); X.step(0); X.note(`${data.length} бичлэг (${data.filter((d) => !d.f).length} цензур) ачааллаа`);
  }
  /* ---- засварын ажил (төлөвийн машин) ---- */
  function jobUI() {
    if (!job) { X.ui(""); return; }
    const order = job.order, el = X.ui(`<div class="lab-job"><b>Засварын ажил: холхивч солих</b> — дарааллыг зөв сонго (алдаа: ${job.err})<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${order.map((k) => { const d = job.done.includes(k) && k !== "aln"; return `<button type="button" class="lab-btn" data-job="${k}" ${d || job.end ? "disabled" : ""} style="flex:1 1 45%;font-size:12px;padding:6px">${(JOB.find((j) => j[0] === k) || [])[1]}${k === "heat" ? ` (${+P.heat} °C)` : k === "aln" ? ` (${nf(job.mis, 3)} мм)` : ""}</button>`; }).join("")}</div><small>${job.log.slice(-3).join("<br>")}</small></div>`);
    el.querySelectorAll("[data-job]").forEach((b) => b.addEventListener("click", () => { doJob(b.dataset.job); X.sync(); }));
  }
  function doJob(k) {
    if (!job || job.end) return; const need = JOB.map((j) => j[0]), next = need.find((q) => !job.done.includes(q));
    const nm = (JOB.find((j) => j[0] === k) || [])[1];
    if (k === "dis" && (!job.done.includes("lock") || !job.done.includes("try"))) { job.unsafe = true; job.err++; job.log.push("⚠ LOTO-гүйгээр задалсан — АЮУЛТАЙ (гэнэт асах эрсдэл)!"); X.note("Аюултай: эрчим хүчийг цоожилж шалгаагүй байхад задаллаа!", true); }
    else if (k !== next && !(k === "aln" && job.done.includes("tq"))) { job.err++; job.log.push(`Дараалал алдсан: «${nm}» (дараагийнх нь «${(JOB.find((j) => j[0] === next) || [])[1]}»)`); }
    if (k === "heat") { job.T = +P.heat; if (job.T > 125) { job.over = true; job.log.push(`⚠ ${job.T} °C > 125 °C — тос, сепаратор гэмтэнэ (эрт эвдрэл)`); } }
    if (k === "fit" && (job.T || 20) < 80) { job.err++; job.log.push(`Холхивч суусангүй: ${job.T || 20} °C хангалтгүй (80–110 °C)`); X.note("Холхивч гол дээр суусангүй — дахин халаа", true); jobUI(); return; }
    if (k === "aln") { job.mis = Math.max(0.01, job.mis * (0.18 + rng(seed + job.err + job.log.length)() * 0.17)); }
    if (!job.done.includes(k)) job.done.push(k);
    if (k !== "aln") job.log.push(`✓ ${nm}`); else job.log.push(`Тэнхлэг: зөрөлт ${nf(job.mis, 3)} мм`);
    if (k === "test") finishJob();
    jobUI(); jobVis();
  }
  function finishJob() {
    job.end = true; const skipTq = !job.done.includes("tq"), misOk = job.mis <= 0.05;
    let sc = 100 - job.err * 12 - (job.unsafe ? 50 : 0) - (job.over ? 25 : 0) - (misOk ? 0 : 15) - (skipTq ? 15 : 0); sc = clamp(sc, 0, 100); job.score = sc;
    X.step(5);
    X.result(`<b>Засварын ажлын үнэлгээ: ${sc}/100.</b> Дарааллын алдаа ${job.err}; ${job.unsafe ? "<b>LOTO зөрчил — аюултай (бодит ажилд ажлыг зогсооно)</b>; " : "LOTO зөв; "}халаалт ${job.T || "—"} °C ${job.over ? "(хэт халсан → эрт эвдрэл)" : ""}; тэнхлэгийн зөрөлт ${nf(job.mis, 3)} мм ${misOk ? "≤ 0.05 ✓" : "> 0.05 — 1×/2× чичиргээ өснө (mmach.vib-ээр шалга)"}; ${skipTq ? "боолтыг чангалаагүй — сул бэхэлгээ" : "момент ✓"}.`);
  }
  function jobVis() {
    const d = (k) => !!job && job.done.includes(k) && !job.end;
    hnd.rotation.z = job && job.done.includes("iso") && !job.end ? -1.2 : 0; hasp.visible = tag.visible = d("lock"); puller.visible = d("dis") && !d("fit");
    lz.visible = !!job && job.done.includes("aln") && !job.end; const T0 = job && job.T ? job.T : 20, hot = clamp((T0 - 40) / 120, 0, 1);
    brgM.emissive.copy(X.col("#ff3b1f")); brgM.emissiveIntensity = job && job.done.includes("heat") && !job.done.includes("fit") ? hot * 1.2 : 0; setS(hscr, `${job && job.done.includes("heat") && !job.done.includes("fit") ? T0 : 20} °C`);
    brg.position.set(...(job && job.done.includes("fit") ? [-2.0, 0.85 + BY - 0.0, -0.6] : [0, 1.1, 0])); if (job && job.done.includes("fit")) { heater.worldToLocal(brg.position.set(-0.45, BY + 0.85, -0.2)); }
    wrench.rotation.y = d("tq") ? 0.6 : 0;
    setL(lblJ, job ? (job.end ? `Үнэлгээ: ${job.score}/100` : `Алхам ${job.done.length}/${JOB.length} · алдаа ${job.err}`) : "");
  }

  const I = {
    title: "Засвар үйлчилгээ: эвдрэлийн өгөгдлийн Вейбуллын шинжилгээ, бэлэн байдал, урьдчилан сэргийлэх засварын оновчтой хугацаа, сэлбэгийн нөөц",
    goal: "Уурхайн тоног төхөөрөмжийн эвдрэл хоорондын хугацааны бүртгэлээс <b>Вейбуллын тархалтын β, η</b>-г график аргаар тодорхойлж эвдрэлийн шинжийг (эхний үеийн, санамсаргүй, элэгдлийн) ялгах; <b>MTBF, MTTR, бэлэн байдал</b>, цуваа/зэрэгцээ системийн найдвартай ажиллагааг тооцоолох; зардлын загвараар <b>урьдчилан сэргийлэх солилтын оновчтой хугацаа</b>, P–F интервалаар үзлэгийн давтамж, Пуассоны тархалтаар сэлбэгийн нөөцийг тогтоох; холхивч солих ажлыг LOTO-той зөв дарааллаар гүйцэтгэх.",
    kit: ["Засварын удирдлагын систем (CMMS)-ийн эвдрэлийн бүртгэл", "Вейбуллын магадлалын цаас; тооцоолуур/хүснэгт", "Засварын ажлын байр: насосны агрегат, холхивч татагч, индукцийн халаагч, моментын түлхүүр, индикатор/лазер тэнхлэг тохируулагч", "LOTO цоож, шошго", "Сэлбэгийн агуулахын карт"],
    theory: "<p><b>Вейбулл:</b> F(t) = 1 − exp(−(t/η)<sup>β</sup>); R(t) = exp(−(t/η)<sup>β</sup>); эрчим h(t) = (β/η)·(t/η)<sup>β − 1</sup>; β &lt; 1 эхний үеийн, ≈ 1 санамсаргүй (экспоненциал), &gt; 1 элэгдлийн (механикт 2–4).</p>" +
      "<p><b>Медиан ранг (Бенард):</b> F<sub>i</sub> = (i − 0.3)/(n + 0.4); ln(−ln(1 − F))-ийг ln t-ийн эсрэг байгуулахад налалт = β, огтлол = −β·ln η (F = 63.2 %-д t = η). Цензуртай (зогсоосон) бичлэгт Жонсоны тохируулсан ранг: Δ = (n + 1 − өмнөх ранг)/(1 + урвуу ранг).</p>" +
      "<p><b>Үзүүлэлт:</b> MTBF = η·Γ(1 + 1/β); B10 = η·(−ln 0.9)<sup>1/β</sup>. Бэлэн байдал A = MTBF/(MTBF + MTTR); механик бэлэн байдал = (төлөвлөсөн − зогсолт)/төлөвлөсөн; ашиглалт; OEE. Цуваа R<sub>s</sub> = ΠR<sub>i</sub>; зэрэгцээ R<sub>p</sub> = 1 − Π(1 − R<sub>i</sub>); k-аас-n (2-оос-3: 3R² − 2R³).</p>" +
      "<p><b>Насаар солих</b> (зөвхөн β &gt; 1): зардлын хурд C(T) = [C<sub>p</sub>·R(T) + C<sub>f</sub>·(1 − R(T))]/∫₀ᵀR(t)dt → хамгийн бага; C<sub>f</sub>/C<sub>p</sub> ≫ 1 үед ашигтай. P–F интервал: үзлэгийн давтамж ≤ PF/2 (төлөв байдлаар).</p>" +
      "<p><b>Сэлбэг:</b> нийлүүлэх хугацааны эрэлт λ·L ~ Пуассон; нөөц s-ийг P(X ≤ s) ≥ 95 % байхаар; EOQ = √(2·D·S/H). Зогсолтын Парето (80/20); RCM шийдвэрийн логик; засварын зардал ба зогсолтын зардал (автосамосвал цагт хэдэн зуу–мянган $).</p>" +
      "<p><b>Холхивч суулгах:</b> 80–110 °C хүртэл халаана (хэзээ ч &gt; 125 °C биш), гол k6, моментоор чангалж, тэнхлэгийг ≤ 0.05 мм шилжилт, 0.05 мм/100 мм өнцгөөр тохируулна.</p>" +
      "<p><b>Дүгнэлт:</b> урьдчилан солих нь зөвхөн элэгддэг (β &gt; 1), эвдрэл нь төлөвлөсөн солилтоос хамаагүй үнэтэй эд ангид ашигтай; санамсаргүй эвдрэлд хуанли биш төлөв байдлын хяналт, сэлбэг зөв стратеги.</p>",
    safety: "Засварын өмнө эрчим хүчний бүх эх үүсвэрийг салгаж цоожлон шошголох (LOTO), туршиж шалгах (try-out); өргөх хэрэгслийн даац; халсан холхивч — бээлий; даралттай шугамыг суллах; ажлын зөвшөөрөл.",
    steps: ["CMMS-ээс сонгосон эд ангийн эвдрэл хоорондын хугацааг эрэмбэлнэ", "Медиан рангаар F_i-г тооцож Вейбуллын график байгуулан β, η-г олно", "MTBF, MTTR, бэлэн байдлыг тооцоолно", "Зардлын харьцаагаар урьдчилан сэргийлэх солилтын оновчтой хугацааг олно", "Сэлбэгийн нөөцийн түвшинг тогтооно", "Ажлын байранд LOTO хийж холхивч солих, тэнхлэг тохируулах дарааллыг гүйцэтгэнэ"],
    params: [
      { k: "comp", n: "Эд анги", opts: Object.entries(COMP).map(([k, o]) => [k, o.n]), v: "tyre" },
      { k: "n", n: "Түүврийн хэмжээ n", min: 6, max: 40, step: 1, v: 15 },
      { k: "cens", n: "Цензуртай хувь", u: "%", min: 0, max: 40, step: 5, v: 0 },
      { k: "mttr", n: "MTTR", u: "ц", min: 0.5, max: 48, step: 0.5, v: 6 },
      { k: "cfcp", n: "C_f/C_p харьцаа", min: 1, max: 30, step: 0.5, v: 8 },
      { k: "cp", n: "Төлөвлөсөн солилтын зардал C_p (жишээ)", u: "$", min: 100, max: 20000, step: 100, v: 2000 },
      { k: "tpm", n: "PM хугацаа T (ба даалгаврын хугацаа)", u: "ц", min: 50, max: 40000, step: 50, v: 2000 },
      { k: "pf", n: "P–F интервал", u: "ц", min: 10, max: 5000, step: 10, v: 500 },
      { k: "lead", n: "Нийлүүлэх хугацаа", u: "өдөр", min: 1, max: 120, step: 1, v: 30 },
      { k: "fleet", n: "Паркийн нэгж (20 ц/өдөр)", min: 1, max: 60, step: 1, v: 20 },
      { k: "sl", n: "Үйлчилгээний түвшин", u: "%", min: 80, max: 99.9, step: 0.1, v: 95 },
      { k: "lay", n: "Системийн бүтэц", opts: [["ser3", "Цуваа 3"], ["par2", "Зэрэгцээ 2"], ["k23", "3-аас 2"]], v: "ser3" },
      { k: "heat", n: "Халаагчийн температур", u: "°C", min: 60, max: 160, step: 5, v: 110 },
      { k: "cv", n: "График", opts: [["weib", "Вейбуллын магадлалын график"], ["cost", "Зардлын хурд C(T)"], ["bath", "Эвдрэлийн эрчим h(t)"]], v: "weib" },
    ],
    actions: [{ k: "data", n: "Эвдрэлийн өгөгдөл ачаалах", pri: true, icon: "dl" }, { k: "fit", n: "Вейбулл байгуулах (авто)", icon: "check" }, { k: "kpi", n: "Үзүүлэлт тооцоолох", icon: "timer" }, { k: "opt", n: "PM хугацааг оновчлох", icon: "zap" }, { k: "spare", n: "Сэлбэг тооцоолох", icon: "tag" }, { k: "start", n: "Засварын ажил эхлүүлэх", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "ln t (t — цаг)", y: "ln(−ln(1 − F))", type: "scatter", fit: true, series: [{ n: "Эвдрэл (медиан ранг)", c: "#2563eb" }] },
    cols: ["i", "t_i, ц", "Медиан ранг F_i", "ln t", "ln(−ln(1 − F))", "Төлөв (эвдрэл/цензур)"],
    view: { pos: [0.6, 6.0, 14.2], target: [0.4, 1.4, -0.6] },
    reset() { seed = newSeed(); data = []; fit = null; K = null; job = null; X.plotClear(); setChart(); drawMon(); shelfVis(); jobUI(); jobVis(); X.result(null); },
    onParam(k) {
      if (k === "comp" || k === "n" || k === "cens") { data = []; fit = null; K = null; X.clearRows(); setChart(); drawMon(); shelfVis(); return; }
      if (k === "heat" && job) { jobUI(); return; }
      if (fit) { K = kpi(fit); shelfVis(); drawMon(); } setChart();
    },
    onAction(k) {
      if (k === "data") loadData();
      else if (k === "fit") {
        if (!data.length) loadData(); fit = doFit(); if (!fit) { X.note("Хангалттай эвдрэлийн цэг алга (≥ 3)", true); return; } K = kpi(fit); X.setParam("cv", "weib"); setChart(); drawMon(); shelfVis(); X.step(1);
        const t = truth(); X.result(`<b>Вейбулл (ранг регресс, Y-ээр X):</b> β = ${nf(fit.b, 2)} (90 % ≈ ±${nf(1.86 * fit.se, 2)}), η = ${nf(fit.e, 0)} ц, R² = ${nf(fit.r2, 3)} → <b>${pattern(fit.b)}</b> эвдрэл.${P.comp !== "unk" ? ` Нууц үнэн утга: β = ${t.b}, η = ${t.e} ц — бага n-д тархалт их.` : ""}`);
      } else if (k === "kpi") {
        if (!fit) { X.note("Эхлээд Вейбуллыг байгуулна уу", true); return; } K = kpi(fit); X.step(2);
        X.result(`<b>Үзүүлэлт:</b> MTBF = η·Γ(1 + 1/β) = ${nf(K.mtbf, 0)} ц; B10 = ${nf(K.b10, 0)} ц; A = ${nf(K.mtbf, 0)}/(${nf(K.mtbf, 0)} + ${+P.mttr}) = <b>${nf(K.A * 100, 2)} %</b>. T = ${+P.tpm} ц-д R = ${nf(K.R, 4)}; систем (${{ ser3: "цуваа 3", par2: "зэрэгцээ 2", k23: "3-аас 2" }[P.lay]}) R<sub>s</sub> = ${nf(K.sys, 4)}. Үзлэгийн интервал ≤ PF/2 = ${nf(K.insp, 0)} ц.`);
      } else if (k === "opt") {
        if (!fit) { X.note("Эхлээд Вейбуллыг байгуулна уу", true); return; } K = kpi(fit); X.setParam("cv", "cost"); setChart(); drawMon(); X.step(3);
        if (K.hasMin) { X.setParam("tpm", Math.round(K.best[0] / 50) * 50); K = kpi(fit); setChart(); }
        X.result(K.hasMin ? `<b>Оновчтой T* = ${nf(K.best[0], 0)} ц</b> (≈ ${nf(K.best[0] / fit.e, 2)}·η): C(T*) = ${nf(K.best[1], 3)} $/ц, эвдрэл хүртэл ажиллуулах (RTF) C<sub>f</sub>/MTBF = ${nf(K.rtf, 3)} $/ц → хэмнэлт ${nf((1 - K.best[1] / K.rtf) * 100, 1)} %.` : `<b>Хамгийн бага цэг алга</b> (β = ${nf(fit.b, 2)}${fit.b <= 1.05 ? " ≤ 1" : ", C_f/C_p бага"}): C(T) нь RTF-ийн түвшин рүү буурсаар — урьдчилан солих <b>утгагүй</b>; төлөв байдлын хяналт (P–F/2 = ${nf(K.insp, 0)} ц) ба сэлбэгээр шийднэ.`);
      } else if (k === "spare") {
        if (!fit) { X.note("Эхлээд Вейбуллыг байгуулна уу", true); return; } K = kpi(fit); shelfVis(); drawMon(); X.step(4);
        X.result(`<b>Сэлбэг:</b> λ = ${+P.fleet}·20/MTBF = ${nf(K.lam, 4)} ш/өдөр; нийлүүлэх ${+P.lead} өдөрт дундаж эрэлт μ = λ·L = ${nf(K.mu, 2)}; Пуассоноор P(X ≤ s) ≥ ${+P.sl} % → <b>s = ${K.s} ш</b> (дутагдах магадлал ${nf(K.so * 100, 2)} %). Жилийн эрэлт D = ${nf(K.D, 1)} ш, EOQ = √(2·D·S/H) = ${nf(K.eoq, 1)} ш (S = 150 $, H = 25 %·C<sub>p</sub>).`);
      } else if (k === "start") {
        const r = rng(newSeed()), ord = JOB.map((j) => j[0]); for (let i = ord.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; }
        job = { order: ord, done: [], err: 0, log: ["Ажлын зөвшөөрөл авав. Алхмуудыг зөв дарааллаар сонго."], mis: 0.3 + r() * 0.3, T: 0, end: false, unsafe: false, over: false, score: null }; jobUI(); jobVis();
      } else if (k === "rec") {
        if (!fit) { X.note("Эхлээд Вейбуллыг байгуулна уу", true); return; } K = kpi(fit);
        X.row(["Σ", `β=${nf(fit.b, 2)}`, `η=${nf(fit.e, 0)} ц`, `MTBF=${nf(K.mtbf, 0)}`, `A=${nf(K.A * 100, 2)} %`, K.hasMin ? `T*=${nf(K.best[0], 0)} ц` : "PM утгагүй"]);
      }
    },
    tick(dt) { if (job && job.done.includes("heat") && !job.done.includes("fit")) brg.rotation.z += dt * 0.5; },
    read() {
      const r = [["Эд анги", (COMP[P.comp] || COMP.tyre).n.split(" (")[0]], ["Бичлэг (эвдрэл/цензур)", data.length ? `${data.filter((d) => d.f).length} / ${data.filter((d) => !d.f).length}` : "—"]];
      if (fit) r.push(["β / η", `${nf(fit.b, 2)} / ${nf(fit.e, 0)} ц`], ["R²", nf(fit.r2, 3)], ["Эвдрэлийн шинж", pattern(fit.b)]);
      if (K) r.push(["MTBF / B10", `${nf(K.mtbf, 0)} / ${nf(K.b10, 0)}`, "ц"], ["Бэлэн байдал A", nf(K.A * 100, 2), "%"], ["R(T) / систем R_s", `${nf(K.R, 4)} / ${nf(K.sys, 4)}`], ["T* (оновчтой PM)", K.hasMin ? `${nf(K.best[0], 0)} ц, хэмнэлт ${nf((1 - K.best[1] / K.rtf) * 100, 1)} %` : "минимумгүй — PM утгагүй"],
        ["C(T) / RTF", `${nf(K.cT, 3)} / ${nf(K.rtf, 3)}`, "$/ц"], ["Үзлэгийн интервал PF/2", nf(K.insp, 0), "ц"], ["Сэлбэгийн нөөц s", `${K.s} ш (дутах ${nf(K.so * 100, 2)} %)`], ["EOQ", nf(K.eoq, 1), "ш"]);
      if (job) r.push(["Засварын ажил", job.end ? `${job.score}/100` : `${job.done.length}/${JOB.length} алхам`], ["Дарааллын алдаа", String(job.err)], ["Тэнхлэгийн зөрөлт", nf(job.mis, 3), "мм"]);
      return r;
    },
    busy: () => !!job && !job.end,
    snap: () => ({ seed, has: data.length > 0, fitted: !!fit, job }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; data = s.has ? gen() : []; fit = s.fitted && data.length ? doFit() : null; K = kpi(fit);
      job = s.job && Array.isArray(s.job.order) ? { order: s.job.order.filter((k) => JOB.some((j) => j[0] === k)), done: (s.job.done || []).filter((k) => JOB.some((j) => j[0] === k)), err: +s.job.err || 0, log: (s.job.log || []).map(String).slice(-6), mis: +s.job.mis || 0.3, T: +s.job.T || 0, end: !!s.job.end, unsafe: !!s.job.unsafe, over: !!s.job.over, score: s.job.score ?? null } : null;
      setChart(); drawMon(); shelfVis(); jobUI(); jobVis();
    },
    dispose() { brgM.dispose(); },
  };
  shadow(mot); shadow(pump); shadow(shelf);
  return I;
};

L.sim("mmach", (X, mode, sub) => (MM[mode] || MM.hoist)(X, sub));
})();
