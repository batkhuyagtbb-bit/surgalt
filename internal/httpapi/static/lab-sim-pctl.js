/* surgalt.mn — лабораторийн хөдөлгүүр «pctl»: дулааны процессын автоматжуулалт (ДЦС, дулааны сүлжээ, үйлдвэрийн процессын хэмжүүр, автоматика).
   temp  — температурын контур: цахилгаан камерын зуух / уурын дулаан солилцуур, хоёр байрлалт (гистерезис) vs P/PI/PID, термопарын инерц,
           тиристор блок (фазын / циклийн удирдлага), ачааллын үсрэлт, хэт тохируулга, тогтворжих хугацаа, IAE, хэт халалтын хамгаалалт
   press — уурын коллекторын даралтын контур: удирдах хавхлага, хувьсах хэрэглэгч, аюулгүйн хавхлага (тохирох даралт, blowdown), даралт
           бууруулагч (droop), интеграл ханалт (windup) ба anti-windup (нөхцөлт интегралчлал, back-calculation) харьцуулалт
   flow  — урсгалын контур: хавхлагын дотоод шинж (шугаман, тэнцүү хувь, хурдан нээгдэх), суурилуулсан шинж ба хавхлагын эрх, Kv сонголт,
           диафрагм + дифманометр (√ΔP), stiction (Choudhury загвар) оношлох, түлш/агаарын харьцааны удирдлага (cross-limiting)
   level — түвшний контур: нэг сав (өөрөө тэнцвэржих / интегралчлагч), харилцан нөлөөтэй хоёр сав, дундажлах удирдлага, уурын зуухны
           бөмбөрийн 1 ба 3 элементийн удирдлага, shrink–swell (урвуу хариу)
   plc   — IEC 61131-3: TON / TOF / TP, CTU / CTD, SFC (алхам/шилжилт) — шатаагчийн удирдлагын систем (BMS): purge (5 × эзэлхүүн) →
           асаагч (TFI) → үндсэн дөл (MFTI) → дөл хяналт (FFRT) → post-purge, түгжээ, failsafe, гэмтэл оруулах, «Шалгах»
   tune  — PID тохируулга: үсрэлтийн хариугаар FOPDT таних (тангенс, 28.3/63.2 %), реле туршилт (Ku, Pu), Зиглер–Николс, Коэн–Кун,
           лямбда/IMC, SIMC; IAE/ISE/хэт тохируулгын хүснэгт, Боде диаграмм, ашиг ба фазын нөөц
   sens  — мэдрэгч: термопар K/J (NIST ITS-90 полином, хүйтэн үзүүрийн нөхөлт), Pt100 (Каллендар–Ван Дюзен; 2/3/4 утас, өөрөө халах),
           4–20 мА хувиргагч (scaling, NAMUR NE43, гогцооны эсэргүүцэл), олон цэгийн калибровк (zero/span, гистерезис), гильзийн τ, HART
   dcs   — DCS: ISA-88 үечилсэн реакторын рецепт (дүүргэх → халаах → барих → хөргөх → юүлэх), split-range халаах/хөргөх, override
           (бага сонгогч), ISA-18.2 дохиоллын менежмент (тэргүүлэх зэрэг, үер, shelving, chattering), операторын faceplate
   Нийтлэг блок (нэг удаа бичиж бүх горимд): makePID — ISA стандарт хэлбэр (P/PI/PID, D нь PV-ээс N-шүүлтүүртэй, β жин), anti-windup,
   гар/авто bumpless шилжилт, гаралтын хязгаар; Delay/lag/Proc — FOPDT ба олон багтаамжтай процесс; Hist — трендийн түүх; Perf — IAE, ISE,
   хэт тохируулга, өсөлт ба тогтворжих хугацаа; face/trend — DCS faceplate ба трендийг канвас дээр зурах.
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (том төхөөрөмжийг масштабтай загвараар). Шуугиан — сийдтэй rng.
   Кадр бүрд геометр/материал үүсгэхгүй; канвасыг gate()-ээр хязгаарлагдсан давтамжтай дахин зурна. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const sgn = (v) => (v > 0 ? "+" : "") + v;
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending }); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null;
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); l.show(!!s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// сийдтэй санамсаргүй тоо (mulberry32) ба Гауссын шуугиан — хамтрагчид ижил дараалал авна
function rng(seed) { let s = (seed >>> 0) || 1; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.g = () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); }; r.seed = (v) => { s = (v >>> 0) || 1; }; return r; }
const mmss = (s) => { s = Math.max(0, Math.round(fin(s))); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

/* ======================= нийтлэг удирдлагын блок ======================= */
// ISA стандарт (ideal) хэлбэрийн PID (бүх хэмжигдэхүүн хуваарийн %-иар):
//   u = Kc·[(β·r − y) + (1/Ti)·∫e dt − Td·dy_f/dt] + ff,  e = r − y (урвуу үйлдэл «rev»: PV буурахад OP өснө; «dir» — шууд)
// D нь PV-ээс (SP-ийн үсрэлтэд «цохилт» өгөхгүй), y_f — Td/N хугацааны тогтмолтой шүүлтүүр (N = 10).
// aw: "none" — интеграл хязгааргүй өснө (windup), "clamp" — нөхцөлт интегралчлал, "bc" — буцах тооцоо (back-calculation, Tt = √(Ti·Td) | Ti/2).
// Гар (MAN) горимд интеграл хэсэг OP-г дагана (output tracking) → авто руу шилжихэд гаралт үсрэхгүй (bumpless); P горимд энэ нь bias.
function makePID(o = {}) {
  const C = Object.assign({ Kc: 1, Ti: 60, Td: 0, N: 10, beta: 1, form: "PI", act: "rev", lo: 0, hi: 100, aw: "bc", auto: true, man: 0 }, o);
  C.I = C.man; C.D = 0; C.yp = null; C.op = C.man; C.v = C.man; C.e = 0; C.sat = 0; C.P = 0;
  C.init = (op) => { C.I = op; C.D = 0; C.yp = null; C.op = C.man = C.v = op; C.sat = 0; };
  C.step = (r, y, dt, ff = 0) => {
    const s = C.act === "dir" ? -1 : 1, e = s * (r - y), hasI = C.form !== "P" && C.Ti > 0, hasD = C.form === "PID" && C.Td > 0;
    C.e = e; if (C.yp == null) C.yp = y;
    const P = C.Kc * s * (C.beta * r - y);
    if (hasD) { const den = C.Td + C.N * dt; C.D = (C.Td / den) * C.D - C.Kc * C.Td * C.N / den * s * (y - C.yp); } else C.D = 0;
    C.yp = y; C.P = P;
    if (!C.auto) { C.op = clamp(fin(C.man), C.lo, C.hi); C.v = C.op; C.I = C.op - P - C.D - ff; C.sat = 0; return C.op; }
    const v = fin(P + C.I + C.D + ff), u = clamp(v, C.lo, C.hi);
    if (hasI) {
      const ki = C.Kc * dt / C.Ti * e;
      if (C.aw === "none") C.I = clamp(C.I + ki, -2e4, 2e4);
      else if (C.aw === "clamp") { if (!((v > C.hi && ki > 0) || (v < C.lo && ki < 0))) C.I += ki; }
      else { const Tt = C.Td > 0 ? Math.sqrt(C.Ti * C.Td) : C.Ti * 0.5; C.I += ki + Math.min(1, dt / Math.max(Tt, 1e-6)) * (u - v); }
    }
    C.I = fin(C.I, 0); C.sat = v > C.hi + 1e-9 ? 1 : v < C.lo - 1e-9 ? -1 : 0; C.v = v; C.op = u; C.man = u; return u;
  };
  return C;
}
// цэвэр саатал (тогтмол алхамтай дугуй буфер): push(u) → θ секундын өмнөх утга
function Delay(th, h, v0 = 0) {
  let n = Math.max(1, Math.round(th / h)), buf = new Float64Array(n).fill(v0), i = 0;
  return { push(v) { const o = buf[i]; buf[i] = v; i = (i + 1) % n; return o; }, set(t2, v) { n = Math.max(1, Math.round(t2 / h)); buf = new Float64Array(n).fill(v); i = 0; }, fill(v) { buf.fill(v); }, get th() { return n * h; } };
}
// 1-р эрэмбийн инерц (яг дискретчлэл)
const lag = (y, u, Tc, dt) => Tc > 1e-9 ? y + (u - y) * (1 - Math.exp(-dt / Tc)) : u;
// олон багтаамжтай процесс: K·e^(−θs) / Π(Ti·s + 1) — хазайлтын хэлбэрээр (u, y — %)
function Proc(K, Ts, th, h) {
  const P = { K, Ts: Ts.slice(), x: Ts.map(() => 0), d: Delay(th, h), y: 0, h,
    step(u) { let v = P.d.push(u) * P.K; for (let i = 0; i < P.x.length; i++) { P.x[i] = lag(P.x[i], v, P.Ts[i], P.h); v = P.x[i]; } P.y = v; return v; },
    reset(u = 0) { P.x = P.Ts.map(() => u * P.K); P.d.fill(u); P.y = u * P.K; },
    // давтамжийн хариу G(jω) → [|G|, ∠G (рад)]
    fr(w) { let m = P.K, ph = -w * P.d.th; for (const t of P.Ts) { m /= Math.hypot(1, w * t); ph -= Math.atan(w * t); } return [m, ph]; } };
  return P;
}
// хувьсах симуляцийн хурд: дүрсийн dt × хурд-ыг тогтмол h алхмаар хуваана (кадрт 600 алхмаас ихгүй)
function stepper(h) { let acc = 0; return (dt, speed, fn) => { acc += dt * speed; let n = 0; while (acc >= h && n < 600) { fn(h); acc -= h; n++; } if (n >= 600) acc = 0; }; }
// трендийн түүх: push(t, v0, v1, …) · ser(i, t0) → [[t, v], …]
function Hist(cap = 1400) {
  const H = { t: [], s: [], push(t, ...v) { H.t.push(t); H.s.push(v); if (H.t.length > cap) { H.t.splice(0, H.t.length - cap); H.s.splice(0, H.s.length - cap); } },
    clear() { H.t = []; H.s = []; }, ser(i, t0 = -Infinity, k = 1, step = 1) { const o = []; for (let j = 0; j < H.t.length; j += step) if (H.t[j] >= t0) o.push([H.t[j] * k, H.s[j][i]]); return o; },
    last(i) { return H.s.length ? H.s[H.s.length - 1][i] : 0; } };
  return H;
}
// шилжилтийн процессын үнэлгээ: start(t, r, y0, kind) — "sp" (SP үсрэлт) эсвэл "ld" (ачаалал); add(t, r, y, dt)
//   IAE = ∫|e|dt, ISE = ∫e²dt, хэт тохируулга = (y_max − r)/(r − y0)·100 %, t_r (10→90 %), t_s — ±2 % (эсвэл tol) мужид орж үлдсэн мөч
function Perf() {
  const P = { on: false, kind: "sp", iae: 0, ise: 0, dev: 0, t0: 0, tl: 0, tn: 0,
    start(t, r, y0, kind = "sp", tol = 0) { Object.assign(P, { on: true, kind, t0: t, tl: t, tn: t, r, y0, tol, iae: 0, ise: 0, dev: 0, tr10: null, tr90: null, span: Math.abs(r - y0) || 1, s: Math.sign(r - y0) || 1 }); },
    add(t, r, y, dt) {
      if (!P.on) return; const e = r - y; P.iae += Math.abs(e) * dt; P.ise += e * e * dt; P.tn = t;
      if (P.kind === "sp") { const f = (y - P.y0) / ((P.r - P.y0) || 1); if (P.tr10 == null && f >= 0.1) P.tr10 = t; if (P.tr90 == null && f >= 0.9) P.tr90 = t; P.dev = Math.max(P.dev, (y - P.r) * P.s); }
      else P.dev = Math.max(P.dev, Math.abs(e));
      if (Math.abs(e) > P.band()) P.tl = t;
    },
    band: () => Math.max(P.kind === "sp" ? 0.02 * P.span : 0, P.tol || 0),
    get os() { return P.kind === "sp" ? Math.max(0, P.dev) / P.span * 100 : P.dev; },
    get ts() { return P.tl - P.t0; }, get settled() { return P.on && P.tn - P.tl > Math.max(5, 0.25 * (P.tl - P.t0)); },
    get tr() { return P.tr90 != null && P.tr10 != null ? P.tr90 - P.tr10 : null; } };
  return P;
}
// дохиоллын хязгаарыг (H/L) гистерезистэй шалгана
const almChk = (st, v, hi, db) => st ? v > hi - db : v > hi;

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px) => `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
const lg = (v) => Math.log10(Math.max(v, 1e-12));
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, logx, logy, xl, yl, lines, fs, dark}) — самбар / HMI дээрх график
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b, dk = !!o.dark;
  const fx = o.logx ? lg : (v) => v, fy = o.logy ? lg : (v) => v;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, A = fx(xa), B = fx(xb), Cc = fy(ya), D = fy(yb);
  const sx = (v) => X0 + (fx(v) - A) / (B - A) * pw, sy = (v) => Y0 + ph - (fy(v) - Cc) / (D - Cc) * ph;
  c.save(); c.fillStyle = o.bg || (dk ? "#0b1220" : "#ffffff"); c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = dk ? "#1e293b" : "#e2e8f0"; c.font = F(fs, 600);
  const xt = o.xt || (o.logx ? [0.0001, 0.001, 0.01, 0.1, 1, 10, 100, 1000].filter((v) => v >= xa - 1e-12 && v <= xb + 1e-9) : ticks(xa, xb, o.nx || 5));
  const yt = o.yt || (o.logy ? [0.001, 0.01, 0.1, 1, 10, 100, 1000].filter((v) => v >= ya && v <= yb) : ticks(ya, yb, o.ny || 4));
  const lc = dk ? "#94a3b8" : "#475569";
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = lc; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = lc; c.fillText(String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = dk ? "#475569" : "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  if (o.under) o.under(sx, sy, X0, Y0, pw, ph);
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let pen = false; for (const p of s.pts) { if (!Number.isFinite(p[1]) || !Number.isFinite(p[0])) { pen = false; continue; } const X1 = sx(p[0]), Y1 = clamp(sy(p[1]), Y0 - 50, Y0 + ph + 50); if (pen) c.lineTo(X1, Y1); else { c.moveTo(X1, Y1); pen = true; } } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { if (!Number.isFinite(p[1])) continue; c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 6 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.9, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top", halo: dk ? "#0b1220" : "#ffffff" });
  }
  if (o.over) o.over(sx, sy, X0, Y0, pw, ph);
  if (o.leg) o.leg.forEach(([n, cc], i) => { const yy = Y0 + fs * 0.9 + i * (fs + 5); c.fillStyle = cc; c.fillRect(X0 + 8, yy - 3, 18, 6); txt(c, n, X0 + 32, yy, { f: F(fs * 0.85, 700), c: dk ? "#e2e8f0" : "#0f172a", halo: o.bg || (dk ? "#0b1220" : "#ffffff"), hw: 5 }); });
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: dk ? "#cbd5e1" : "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: dk ? "#cbd5e1" : "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
function chip(c, s, x, y, bg, fg = "#ffffff", fs = 16) { c.font = F(fs, 800); const w = c.measureText(s).width + fs; rr(c, x, y - fs * 0.75, w, fs * 1.5, fs * 0.4); c.fillStyle = bg; c.fill(); txt(c, s, x + fs / 2, y, { f: F(fs, 800), c: fg }); return w; }
// DCS faceplate (ISA-101 маягийн саарал дэвсгэр, өнгө зөвхөн хэвийн бус төлөвт): tag, тайлбар, PV/SP шкал (+ дохиоллын хязгаар),
// PV/SP/OP тоо, OP хэвтээ шкал, горим (AUTO/MAN/CAS/LO), гаралт ханасан бол «SAT», муу PV бол «BAD»
function face(c, x, y, w, h, L) {
  rr(c, x, y, w, h, 10); c.fillStyle = "#dfe3e8"; c.fill(); c.strokeStyle = L.alm ? "#dc2626" : "#9aa3ae"; c.lineWidth = L.alm ? 4 : 2; c.stroke();
  const fs = clamp(w / 11, 13, 24), dec = L.dec ?? 1;
  txt(c, L.tag, x + w / 2, y + fs * 0.95, { f: F(fs * 1.1, 800), a: "center", c: "#111827" });
  txt(c, L.desc || "", x + w / 2, y + fs * 2.05, { f: F(fs * 0.68, 600), a: "center", c: "#4b5563" });
  const bx = x + w * 0.1, by = y + fs * 2.9, bw = w * 0.16, bh = h - fs * 8.2;
  c.fillStyle = "#f8fafc"; c.fillRect(bx, by, bw, bh); c.strokeStyle = "#6b7280"; c.lineWidth = 1.5; c.strokeRect(bx, by, bw, bh);
  const fy = (v) => by + bh - clamp((v - L.lo) / ((L.hi - L.lo) || 1), 0, 1) * bh;
  for (const [v, cc] of L.lims || []) { c.fillStyle = cc; c.fillRect(bx - 5, fy(v) - 2, bw + 10, 4); }
  const pv = fin(L.pv), py = fy(pv); c.fillStyle = L.bad ? "#d946ef" : "#475569"; c.fillRect(bx + 3, py, bw - 6, by + bh - py);
  if (L.sp != null) { const sy = fy(L.sp); c.fillStyle = "#1d4ed8"; c.beginPath(); c.moveTo(bx + bw + 2, sy); c.lineTo(bx + bw + 15, sy - 8); c.lineTo(bx + bw + 15, sy + 8); c.closePath(); c.fill(); }
  txt(c, nf(L.hi, 0), bx - 4, by + 4, { f: F(fs * 0.6, 600), a: "right", c: "#6b7280" }); txt(c, nf(L.lo, 0), bx - 4, by + bh - 4, { f: F(fs * 0.6, 600), a: "right", c: "#6b7280" });
  const tx0 = x + w * 0.36, tx1 = x + w - fs * 0.5; let yy = by + fs * 0.6;
  const rowv = (k, v, u, cc) => { txt(c, k, tx0, yy, { f: F(fs * 0.72, 700), c: "#4b5563" }); txt(c, v, tx1, yy + fs * 1.0, { f: FM(fs * 1.05), a: "right", c: cc || "#111827" }); txt(c, u, tx1, yy, { f: F(fs * 0.6, 600), a: "right", c: "#6b7280" }); yy += fs * 2.35; };
  rowv("PV", L.bad ? "BAD" : nf(pv, dec), L.unit || "", L.bad ? "#a21caf" : L.alm ? "#dc2626" : "#111827");
  if (L.sp != null) rowv("SP", nf(L.sp, dec), L.unit || "", "#1d4ed8");
  rowv("OP", nf(L.op, 1), "%", L.sat ? "#b45309" : "#111827");
  const oy = y + h - fs * 4.1, ox = x + fs * 0.6, ow = w - fs * 1.2;
  c.fillStyle = "#f8fafc"; c.fillRect(ox, oy, ow, fs * 0.9); c.strokeStyle = "#6b7280"; c.strokeRect(ox, oy, ow, fs * 0.9);
  c.fillStyle = L.sat ? "#d97706" : "#64748b"; c.fillRect(ox + 2, oy + 2, (ow - 4) * clamp(fin(L.op) / 100, 0, 1), fs * 0.9 - 4);
  const md = L.mode || "AUTO", mc = md === "MAN" ? "#b45309" : md === "CAS" ? "#0e7490" : md === "LO" || md === "IMAN" ? "#7c3aed" : "#334155";
  let cx = x + fs * 0.6; cx += chip(c, md, cx, y + h - fs * 1.6, mc, "#fff", fs * 0.75) + 6;
  if (L.sat) cx += chip(c, "SAT", cx, y + h - fs * 1.6, "#d97706", "#fff", fs * 0.75) + 6;
  if (L.flag) chip(c, L.flag, cx, y + h - fs * 1.6, L.flagC || "#dc2626", "#fff", fs * 0.75);
}
// DCS тренд: PV ба SP (дээд, инженерийн нэгж), OP (доод, %) — H.ser(i) индексүүдээр
function trend(c, x, y, w, h, H, o) {
  const t0 = (H.t.length ? H.t[H.t.length - 1] : 0) - o.win, k = o.k || 1, st = Math.max(1, Math.floor(H.t.length / 500));
  const xr = [Math.max(0, t0) * k, Math.max(o.win, H.t.length ? H.t[H.t.length - 1] : 0) * k], fs = o.fs || 15, h1 = h * (o.split ?? 0.66);
  const S1 = [], S2 = [];
  (o.top || []).forEach(([i, cc, dash, wd]) => S1.push({ pts: H.ser(i, t0, k, st), c: cc, dash, w: wd || 2.6 }));
  (o.bot || []).forEach(([i, cc, dash, wd]) => S2.push({ pts: H.ser(i, t0, k, st), c: cc, dash, w: wd || 2.2 }));
  const lg1 = (o.top || []).map(([, cc], i) => [(o.leg || [])[i], cc]).filter((q) => q[0]), lg2 = (o.bot || []).map(([, cc], i) => [(o.leg2 || [])[i], cc]).filter((q) => q[0]);
  gplot(c, x, y, w, h1, S1, { xr, yr: o.yr, fs, yl: o.yl, b: fs * 1.6, lines: o.lines, bg: "#f8fafc", leg: lg1.length ? lg1 : null });
  if (S2.length) gplot(c, x, y + h1, w, h - h1, S2, { xr, yr: o.yr2 || [0, 100], fs, yl: o.yl2 || "OP, %", xl: o.xl, bg: "#f8fafc", ny: 2, lines: o.lines2, leg: lg2.length ? lg2 : null });
}

/* ---------- 3D туслахууд ---------- */
// хөлтэй / ширээн дээрх самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0;
  const scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  if (o.legs !== false) [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// операторын DCS пульт: ширээ + дэлгэц(үүд) → {g, scr: [..]}; дэлгэц бүр [w, h, px]
function console3D(X, mons, o = {}) {
  const g = new T.Group(), gap = 0.25, tw = mons.reduce((a, m) => a + m[0] + gap, -gap), dh = 0.95;
  const desk = X.rbox(tw + 0.5, 0.1, 1.5, 0.03, "#3b4350", { r: 0.5 }); desk.position.set(0, dh, 0.25); g.add(desk);
  const body = X.box(tw + 0.3, dh, 1.2, "#cfd5dc", { r: 0.6 }); body.position.set(0, 0, 0.1); g.add(body);
  const kb = X.box(1.4, 0.04, 0.45, "#1f2937"); kb.position.set(0, dh + 0.1, 0.65); g.add(kb);
  const scr = []; let x = -tw / 2;
  for (const [w, h, px] of mons) {
    const s = X.screen(w, h, { px: px || 1024, bg: "#d9dde2" }), cx = x + w / 2;
    const bz = X.rbox(w + 0.16, h + 0.16, 0.1, 0.03, "#111827", { r: 0.4 }); bz.position.set(cx, dh + 0.42 - 0.08, -0.12); g.add(bz);
    s.mesh.position.set(cx, dh + 0.42 + h / 2, -0.06); g.add(s.mesh);
    const st = X.box(0.14, 0.42, 0.1, "#374151"); st.position.set(cx, dh + 0.05, -0.2); g.add(st);
    scr.push(s); x += w + gap;
  }
  if (o.tilt) g.rotation.x = 0;
  return { g, scr, topY: dh };
}
// гэрэлт дохио: {g, set(on, hex?)}
function lamp(X, hex = "#22c55e", r = 0.09, o = {}) {
  const m = own(X, hex, { r: 0.3, e: hex, ei: 0 }), g = new T.Group();
  const base = X.cyl(r * 1.25, r * 1.25, 0.06, "#1f2937", { seg: 16 }); base.rotation.x = Math.PI / 2; g.add(base);
  const lens = new T.Mesh(new T.SphereGeometry(r, 16, 10, 0, TAU, 0, Math.PI / 2), m); lens.rotation.x = Math.PI / 2; lens.position.z = 0.06; g.add(lens);
  let st = null, hc = hex;
  return { g, m, set(on, hx) { const c = hx || hex; if (st === on && hc === c) return; st = on; if (hc !== c) { hc = c; m.color.copy(X.col(c)); m.emissive.copy(X.col(c)); } m.emissiveIntensity = on ? (o.ei || 1.6) : 0.02; } };
}
// аналог манометр/хэмжүүр (нүүр +z): {g, set(0..1)}
function gauge(X, title, sc, o = {}) {
  const r = o.r || 0.32, g = new T.Group();
  const rim = X.cyl(r * 1.1, r * 1.1, 0.12, o.rim || "#1f2937", { m: 0.6, r: 0.3, seg: 28 }); rim.rotation.x = Math.PI / 2; rim.position.z = -0.12; g.add(rim);
  const [cv, c] = canvas(256, 256); c.fillStyle = "#fbfbf5"; c.beginPath(); c.arc(128, 128, 126, 0, TAU); c.fill();
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, n = 10;
  for (let i = 0; i <= n * 5; i++) { const a = a0 + (a1 - a0) * i / (n * 5), l = i % 5 ? 9 : 18; c.strokeStyle = "#111827"; c.lineWidth = i % 5 ? 1.4 : 3; c.beginPath(); c.moveTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); c.lineTo(128 + Math.cos(a) * (112 - l), 128 + Math.sin(a) * (112 - l)); c.stroke(); }
  if (o.red != null) { c.strokeStyle = "#dc2626"; c.lineWidth = 8; c.beginPath(); c.arc(128, 128, 104, a0 + (a1 - a0) * o.red, a1); c.stroke(); }
  c.font = F(22, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let i = 0; i <= n; i += 2) { const a = a0 + (a1 - a0) * i / n; c.fillText(String(+(sc[0] + (sc[1] - sc[0]) * i / n).toPrecision(3)), 128 + Math.cos(a) * 76, 128 + Math.sin(a) * 76); }
  c.font = F(24, 800); c.fillText(title, 128, 178);
  const face = new T.Mesh(new T.CircleGeometry(r, 32), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.005; g.add(face);
  const ng = new T.BoxGeometry(0.018, r * 0.85, 0.006); ng.translate(0, r * 0.38, 0);
  const nd = new T.Mesh(ng, X.mat("#b91c1c", { r: 0.4 })); nd.position.z = 0.014; g.add(nd);
  let la = 99;
  return { g, set(f) { const a = -(-Math.PI * 0.75 + Math.PI * 1.5 * clamp(fin(f), -0.02, 1.04)); if (Math.abs(a - la) > 1e-4) { la = a; nd.rotation.z = a; } } };
}
// хоолой: шулуун хэсгүүд + тохой (бөмбөлөг) → Group (X.g-д нэмнэ); цэгүүд [[x,y,z],…]
function pipe(X, pts, r = 0.07, hex = "#94a3b8", o = {}) {
  const g = new T.Group(), m = typeof hex === "string" ? X.mat(hex, { m: o.m ?? 0.6, r: o.r ?? 0.35 }) : hex;
  for (let i = 1; i < pts.length; i++) { const c = X.cyl(r, r, 1, m, { seg: 14 }); seg(c, ...pts[i - 1], ...pts[i]); g.add(c); if (i < pts.length - 1) { const e = X.sphere(r, m, { seg: 12 }); e.position.set(...pts[i]); g.add(e); } }
  X.g.add(g); return g;
}
// хоолойн дагуух урсгалын «бөөмс» (нэг InstancedMesh): {mesh, set(on, speed), tick(dt)}
function pulses(X, pts, n = 24, r = 0.06, hex = "#7dd3fc") {
  const V = pts.map((p) => new T.Vector3(...p)), Ls = [0]; for (let i = 1; i < V.length; i++) Ls.push(Ls[i - 1] + V[i].distanceTo(V[i - 1]));
  const tot = Ls[Ls.length - 1] || 1, im = new T.InstancedMesh(new T.SphereGeometry(r, 10, 8), basic(X, { c: hex, op: 0.95, add: true }), n);
  im.renderOrder = 5; const m4 = new T.Matrix4(), v = new T.Vector3(); let ph = 0, on = false, sp = 1;
  const at = (d) => { let i = 1; while (i < Ls.length - 1 && Ls[i] < d) i++; const u = (d - Ls[i - 1]) / Math.max(1e-6, Ls[i] - Ls[i - 1]); v.lerpVectors(V[i - 1], V[i], clamp(u, 0, 1)); return v; };
  const P = { mesh: im, set(o, s = 1) { on = o && s > 0.002; sp = s; },
    tick(dt) { if (!on) { if (P._v) { for (let i = 0; i < n; i++) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; P._v = false; } return; }
      P._v = true; ph = (ph + dt * sp * 0.25) % 1;
      for (let i = 0; i < n; i++) { const p = at(((i / n + ph) % 1) * tot); m4.makeScale(1, 1, 1); m4.setPosition(p.x, p.y, p.z); im.setMatrixAt(i, m4); }
      im.instanceMatrix.needsUpdate = true; } };
  for (let i = 0; i < n; i++) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); } X.g.add(im); return P;
}
// пневматик удирдах хавхлага (globe + мембрант гүйцэтгэгч + позиционер); хоолой x тэнхлэгийн дагуу, төв y = 0
//   → {g, set(0..1) — штокийн байрлал, stem}
function ctlValve(X, o = {}) {
  const g = new T.Group(), s = o.s || 1, bc = o.c || "#64748b";
  const body = X.sphere(0.3 * s, bc, { seg: 20 }); body.scale.set(1.15, 1, 1); g.add(body);
  [-1, 1].forEach((k) => { const f = X.cyl(0.24 * s, 0.24 * s, 0.07 * s, bc, { m: 0.4 }); f.rotation.z = -Math.PI / 2; f.position.x = k > 0 ? 0.36 * s : -0.43 * s; g.add(f); });
  const bon = X.cyl(0.14 * s, 0.17 * s, 0.32 * s, bc, { m: 0.4 }); bon.position.y = 0.2 * s; g.add(bon);
  [-1, 1].forEach((k) => { const y = X.box(0.05 * s, 0.6 * s, 0.07 * s, "#334155", { m: 0.5 }); y.position.set(k * 0.15 * s, 0.5 * s, 0); g.add(y); });
  const stem = new T.Group(); g.add(stem);
  const sm = X.cyl(0.025 * s, 0.025 * s, 0.55 * s, "#d1d5db", { m: 0.85, r: 0.25, seg: 10 }); sm.position.y = 0.5 * s; stem.add(sm);
  const ind = X.box(0.12 * s, 0.025 * s, 0.03 * s, "#f59e0b"); ind.position.set(0.06 * s, 0.8 * s, 0.05 * s); stem.add(ind);
  const scale = X.box(0.025 * s, 0.22 * s, 0.02 * s, "#f8fafc"); scale.position.set(0.19 * s, 0.72 * s, 0.05 * s); g.add(scale);
  const dia = X.lathe([[0.001, 0], [0.38 * s, 0], [0.4 * s, 0.05 * s], [0.34 * s, 0.2 * s], [0.12 * s, 0.27 * s], [0.001, 0.28 * s]], o.act || "#2563eb", { r: 0.4, m: 0.2 }); dia.position.y = 1.08 * s; g.add(dia);
  const ring = X.cyl(0.41 * s, 0.41 * s, 0.035 * s, "#1e3a8a"); ring.position.y = 1.08 * s; g.add(ring);
  const pos = X.box(0.22 * s, 0.26 * s, 0.14 * s, "#e5e7eb", { r: 0.5 }); pos.position.set(0.36 * s, 0.6 * s, 0.02 * s); g.add(pos);
  const sig = X.cyl(0.02 * s, 0.02 * s, 0.4 * s, "#0f766e", { seg: 8 }); sig.position.set(0.36 * s, 0.86 * s, 0.02 * s); g.add(sig);
  let lx = -1; const V = { g, stem, set(x) { x = clamp(fin(x), 0, 1); if (Math.abs(x - lx) < 1e-4) return; lx = x; stem.position.y = (x - 0.5) * 0.16 * s; } };
  V.set(0); return V;
}
// полевой хувиргагч (2 утастай 4–20 мА, HART): цилиндр толгой + LCD → {g, scr}
function xmtr(X, o = {}) {
  const g = new T.Group(), hc = o.c || "#2563eb", s = o.s || 1;
  const neck = X.cyl(0.06 * s, 0.06 * s, 0.32 * s, "#9ca3af", { m: 0.7, r: 0.3, seg: 12 }); g.add(neck);
  const head = X.cyl(0.21 * s, 0.21 * s, 0.34 * s, hc, { r: 0.4, m: 0.3 }); head.rotation.x = Math.PI / 2; head.position.set(0, 0.52 * s, -0.17 * s); g.add(head);
  const cap = X.cyl(0.18 * s, 0.18 * s, 0.03 * s, "#cbd5e1", { m: 0.6 }); cap.rotation.x = Math.PI / 2; cap.position.set(0, 0.52 * s, 0.17 * s); g.add(cap);
  const scr = X.screen(0.28 * s, 0.16 * s, { px: 200, bg: "#c7d3a0", fg: "#18220c" }); scr.mesh.position.set(0, 0.52 * s, 0.205 * s); g.add(scr.mesh);
  const gl = X.cyl(0.05 * s, 0.05 * s, 0.14 * s, "#374151", { seg: 10 }); gl.rotation.z = Math.PI / 2; gl.position.set(0.35 * s, 0.52 * s, 0); g.add(gl);
  return { g, scr };
}
// босоо цилиндр сав (тунгалаг хана + шингэн): {g, set(0..1)}
function tank3D(X, r, h, o = {}) {
  const g = new T.Group();
  const wall = X.cyl(r, r, h, own(X, o.wall || "#cbd5e1", { op: 0.22, r: 0.1, side: 1 }), { seg: 36, open: true }); wall.renderOrder = 2; g.add(wall);
  g.add(X.cyl(r * 1.02, r * 1.02, 0.06, "#64748b", { m: 0.5 }));
  const top = X.cyl(r * 1.03, r * 1.03, 0.05, "#64748b", { m: 0.5, seg: 36, open: true }); top.position.y = h - 0.05; g.add(top);
  const liq = X.cyl(r * 0.96, r * 0.96, 1, own(X, o.liq || "#3b82f6", { op: 0.7, r: 0.15 }), { seg: 36 }); liq.position.y = 0.06; liq.renderOrder = 1; g.add(liq);
  const sc = X.box(0.04, h * 0.9, 0.02, "#f8fafc"); sc.position.set(0, h * 0.05, r + 0.02); g.add(sc);
  let lv = -1; return { g, liq, h, r, set(f) { f = clamp(fin(f), 0, 1); if (Math.abs(f - lv) < 1e-4) return; lv = f; liq.scale.y = Math.max(0.001, f * (h - 0.1)); liq.visible = f > 0.002; } };
}
// аппаратын шүүгээ
function cabinet(X, w, h, d, hex = "#d4d9df") {
  const g = new T.Group(); g.add(X.rbox(w, h, d, 0.04, hex, { r: 0.55, m: 0.15 }));
  const hd = X.box(0.05, 0.28, 0.05, "#374151", { m: 0.5 }); hd.position.set(w / 2 - 0.12, h * 0.48, d / 2 + 0.02); g.add(hd);
  g.add(X.box(w, 0.12, d * 0.96, "#1f2937")); return g;
}
// уурын үүл / ялгаралт (InstancedMesh): {set(0..1), tick(dt)}
function puffs(X, at, n = 26, hex = "#f1f5f9") {
  const im = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), basic(X, { c: hex, op: 0.55 }), n); im.renderOrder = 6; X.g.add(im);
  const P = Array.from({ length: n }, (_, i) => ({ y: -1, x: 0, z: 0, s: 0, a: i / n })), m4 = new T.Matrix4(); let rate = 0;
  return { set(v) { rate = clamp(fin(v), 0, 1); }, tick(dt) {
    P.forEach((p, i) => { if (p.y < 0) { if (rate > 0.01 && Math.random() < rate * dt * 12) { p.y = 0; p.x = (Math.random() - 0.5) * 0.1; p.z = (Math.random() - 0.5) * 0.1; p.s = 0.06; } }
      else { p.y += dt * (2.2 + rate * 2); p.s += dt * 0.35; p.x += dt * 0.2; if (p.y > 2.6) p.y = -1; }
      if (p.y < 0) m4.makeScale(0, 0, 0); else { m4.makeScale(p.s, p.s, p.s); m4.setPosition(at[0] + p.x, at[1] + p.y, at[2] + p.z); } im.setMatrixAt(i, m4); });
    im.instanceMatrix.needsUpdate = true; } };
}

const ME = {};

/* ======================= temp — температурын автомат удирдлагын контур ======================= */
ME.temp = (X) => {
  const OB = {
    oven: { n: "Цахилгаан камерын зуух 6 кВт (3 × 2 кВт ороомог)", tag: "TIC-101", lo: 0, hi: 1200, sp: 600, dsp: 50, ta: 20, spd: 40, h: 0.5, lim: 1100, k: 1 / 60, tu: "мин", win: 3600, tc: { b: 3, s: 15, w: 60 }, drift: -25, tol: 3 },
    hx: { n: "Уураар халаах кожух-хоолойт дулаан солилцуур (ус 2 кг/с)", tag: "TIC-201", lo: 0, hi: 150, sp: 70, dsp: 10, ta: 10, spd: 4, h: 0.1, lim: 95, k: 1, tu: "с", win: 420, tc: { b: 1, s: 5, w: 20 }, drift: -3, tol: 0.5 },
  };
  const R = rng(7301), Hh = Hist(1600), PF = Perf(), gD = gate(5), gP = gate(2), gH = gate(4), gG = gate(6);
  const PID = makePID({ form: "PID", Kc: 3, Ti: 300, Td: 40, aw: "bc" });
  const ob = () => OB[X.p.obj] || OB.oven;
  let st = null, t = 0, sp = 600, spHi = false, auto = true, load = false, trip = false, onoff = 0, sim = stepper(0.5), dlA = Delay(8, 0.5), dirty = true, nzT = 0, nz = 0, hiCnt = 0, pfv = 0;
  // тиристор блок: OP (0..1) → чадлын хувь; "pa" — фазын (шугамчлаагүй), "pl" — фазын (шугамчилсан), "bf" — циклийн (burst, 50 үе/с)
  const alphaOf = (u) => Math.PI * (1 - clamp(u, 0, 1));
  function power(u) {
    u = clamp(fin(u), 0, 1); const a = X.p.act;
    if (a === "pa") { const al = alphaOf(u); return 1 - al / Math.PI + Math.sin(2 * al) / TAU; }
    if (a === "bf") return Math.round(u * 50) / 50;
    return u;
  }
  function init() {
    const o = ob(); t = 0; sp = o.sp; spHi = false; trip = false; load = false; onoff = 0; hiCnt = 0;
    st = { Te: o.ta, Tc: o.ta, Tw: o.ta, Ts: o.ta, Tm: o.ta, x: 0, pv: o.ta };
    sim = stepper(o.h); dlA = Delay(X.p.obj === "hx" ? 5 : 8, o.h, o.ta);
    PID.init(0); PID.auto = auto = true; applyTune(); Hh.clear(); PF.start(0, sp, o.ta, "sp"); X.act("am", { on: false, n: "Авто ⇄ Гар (AUTO)" }); X.act("load", { on: false });
  }
  function applyTune() { const c = X.p.ctl; PID.form = c === "onoff" ? "P" : c; PID.Kc = +X.p.Kc; PID.Ti = +X.p.Ti; PID.Td = +X.p.Td; PID.aw = "bc"; }
  const tcTau = () => ob().tc[X.p.tc] ?? 15;
  // нэг алхам (h секунд)
  function stepOnce(h) {
    const o = ob(), f = X.p.fault;
    // хэмжилт: термопарын инерц (τ) + саатал; эвдрэл — тасархай (upscale burnout), шилжилт
    const pvRaw = f === "open" ? o.hi * 1.08 : st.Tm + (f === "drift" ? o.drift : 0) + nz;
    const bad = f === "open";
    // удирдлага
    let u;
    if (bad) { PID.auto = false; PID.man = 0; u = 0; }
    else if (X.p.ctl === "onoff" && auto) { const hy = +X.p.hys; if (pvRaw < sp - hy) onoff = 1; else if (pvRaw > sp + hy) onoff = 0; u = onoff * 100; PID.init(u); }
    else { PID.auto = auto; u = PID.step((sp - o.lo) / (o.hi - o.lo) * 100, (pvRaw - o.lo) / (o.hi - o.lo) * 100, h); }
    st.u = u; st.bad = bad; st.pv = pvRaw;
    if (X.p.obj === "hx") {
      // хавхлага (I/P + позиционер τ = 2 с) → уурын дулаан Q = x·800 кВт; Tout = Tin + Q/(F·cp) — τ = 20 с, саатал 5 с
      const stuck = f === "scr"; if (!stuck) st.x = lag(st.x, u / 100, 2, h);
      const F = load ? 2.8 : 2.0, Q = trip ? 0 : st.x * 800 * (f === "el" ? 0.67 : 1), Tss = o.ta + Q / (F * 4.19);
      st.Tc = lag(st.Tc, Tss, 20 * 2.0 / F, h); st.Te = st.Tc; pfv = st.x;
      st.Ts = dlA.push(st.Tc); st.Tm = lag(st.Tm, st.Ts, tcTau(), h);
    } else {
      // зуух: ороомог (Ce = 300 Ж/К) ↔ камер (Cc = 6 кЖ/К, G = 5 Вт/К алдагдал) ↔ дээж (3 кЖ/К); Pmax = 6 кВт
      const Pm = 6000 * (f === "el" ? 2 / 3 : 1); pfv = f === "scr" ? 1 : power(u / 100);
      const P = trip ? 0 : Pm * pfv, qec = 20 * (st.Te - st.Tc), qw = load ? 12 * (st.Tc - st.Tw) : 0;
      st.Te += h * (P - qec) / 300; st.Tc += h * (qec - 5 * (st.Tc - o.ta) - qw) / 6000; if (load) st.Tw += h * qw / 3000;
      st.Ts = dlA.push(st.Tc); st.Tm = lag(st.Tm, st.Ts, tcTau(), h);
    }
    // хэт халалтын хамгаалалт (бие даасан мэдрэгчтэй STB): Tc > lim → контактор тасарна, гараар сэргээнэ
    if (!trip && st.Tc > o.lim) { trip = true; X.note(`Хэт халалтын хамгаалалт (STB) ажиллав: T = ${nf(st.Tc, 0)} °C > ${o.lim} °C — тэжээл тасарлаа`, true); X.row([X.p.ctl, "—", "—", "—", "—", "—", "—", `STB таслалт ${nf(t * o.k, 1)} ${o.tu}`]); }
    t += h; PF.add(t, sp, st.Tc, h);
  }
  /* ---- 3D ---- */
  const OX = -4.4, OZ = -0.5;
  const oven = new T.Group(); X.add(oven, OX, 0, OZ);
  oven.add(X.box(2.9, 0.5, 2.3, "#334155", { m: 0.3 }));
  const body = X.rbox(2.9, 2.5, 2.3, 0.06, "#cbd5e1", { r: 0.5, m: 0.2 }); body.position.y = 0.5; oven.add(body);
  const door = X.rbox(2.0, 1.8, 0.14, 0.04, "#94a3b8", { r: 0.45, m: 0.3 }); door.position.set(0, 0.85, 1.18); oven.add(door);
  const glowM = own(X, "#1f1f1f", { e: "#ff3b0a", ei: 0, r: 0.8 }), glow = new T.Mesh(new T.PlaneGeometry(1.0, 0.6), glowM); glow.position.set(0, 1.9, 1.26); oven.add(glow);
  const hd = X.box(0.25, 0.5, 0.12, "#111827"); hd.position.set(0.8, 1.6, 1.27); oven.add(hd);
  const tcH = X.cyl(0.13, 0.13, 0.22, "#e5e7eb", { m: 0.5 }); tcH.position.set(-0.7, 3.45, -0.3); oven.add(tcH);
  const tcS = X.cyl(0.03, 0.03, 0.5, "#a3a3a3", { m: 0.8 }); tcS.position.set(-0.7, 2.98, -0.3); oven.add(tcS);
  const tbox = X.box(0.5, 0.6, 0.3, "#475569"); tbox.position.set(1.46, 1.4, -0.4); oven.add(tbox);
  X.tag(body, "Камерын зуух: 3 × 2 кВт фехраль ороомог, шамот/шилэн хөвөн дулаалга (τ ≈ 20 мин)");
  X.tag(tcH, "K төрлийн термопар (ТХА), Ø6 мм хамгаалах бүрхүүл; холболтын толгой — хүйтэн үзүүр");
  X.tag(door, "Хаалга: дээж оруулахад камерын температур унана (ачааллын үсрэлт)");
  const hx = new T.Group(); X.add(hx, OX, 0, OZ);
  [-0.9, 0.9].forEach((x) => { const sd = X.box(0.25, 1.0, 1.0, "#475569"); sd.position.set(x, 0, 0); hx.add(sd); });
  const shell = X.cyl(0.58, 0.58, 3.2, "#9ca3af", { m: 0.6, r: 0.35, seg: 32 }); shell.rotation.z = -Math.PI / 2; shell.position.set(-1.6, 1.55, 0); hx.add(shell);
  [-1.6, 1.6].forEach((x) => { const hd2 = X.sphere(0.58, "#9ca3af", { m: 0.6, r: 0.35 }); hd2.scale.set(0.45, 1, 1); hd2.position.set(x, 1.55, 0); hx.add(hd2); });
  X.tag(shell, "Кожух-хоолойт дулаан солилцуур: хоолойд ус, бүрхүүлд уур (конденсацлана) — τ ≈ 20 с, тээвэрлэлтийн саатал ≈ 5 с");
  const cv = ctlValve(X, { s: 0.85 }); cv.g.position.set(-2.4, 3.1, 0); hx.add(cv.g); X.tag(cv.g, "Уурын удирдах хавхлага (FC — агаар тасрахад хаагдана), позиционер 4–20 мА");
  const txT = xmtr(X, { s: 0.9, c: "#dc2626" }); txT.g.position.set(2.75, 1.2, 0.3); hx.add(txT.g); X.tag(txT.g, "Гаралтын усны температурын хувиргагч (термопар/Pt100 → 4–20 мА), гильзэнд");
  const trap = X.box(0.3, 0.3, 0.3, "#334155", { m: 0.5 }); trap.position.set(1.2, 0.15, 0.6); hx.add(trap); X.tag(trap, "Конденсат зайлуулагч (уурын хавх)");
  const P_ST = [[OX - 4.0, 3.1, OZ], [OX - 2.4, 3.1, OZ], [OX - 1.9, 3.1, OZ], [OX - 1.9, 2.1, OZ]];
  const P_WI = [[OX - 2.0, 0.8, OZ + 1.6], [OX - 2.0, 0.8, OZ + 0.0], [OX - 1.9, 1.3, OZ]], P_WO = [[OX + 1.9, 1.55, OZ], [OX + 2.75, 1.55, OZ], [OX + 2.75, 1.55, OZ + 1.7]];
  const hxPipes = [pipe(X, P_ST, 0.08, "#d4d4d8"), pipe(X, [[OX - 2.0, 0.8, OZ + 1.6], [OX - 2.0, 0.8, OZ], [OX - 2.0, 1.2, OZ]], 0.08, "#3b82f6"), pipe(X, P_WO, 0.08, "#ef4444"), pipe(X, [[OX + 1.2, 0.95, OZ], [OX + 1.2, 0.3, OZ + 0.6]], 0.04, "#64748b")];
  const fSt = pulses(X, P_ST, 14, 0.07, "#f8fafc"), fWi = pulses(X, P_WI, 12, 0.06, "#60a5fa"), fWo = pulses(X, P_WO, 12, 0.06, "#fb7185");
  // тиристор блок
  const th = new T.Group(); X.add(th, -0.9, 0, -1.6);
  th.add(cabinet(X, 1.5, 2.3, 0.8, "#e2e8f0"));
  for (let i = 0; i < 9; i++) { const fn = X.box(0.04, 1.0, 0.5, "#9ca3af", { m: 0.7, r: 0.3 }); fn.position.set(0.8 + i * 0.07, 0.4, 0); th.add(fn); }
  const thS = X.screen(1.1, 0.66, { px: 360, bg: "#07130d" }); thS.mesh.position.set(0, 1.62, 0.41); th.add(thS.mesh);
  const lRun = lamp(X, "#22c55e", 0.07), lTrip = lamp(X, "#ef4444", 0.07); lRun.g.position.set(-0.4, 1.05, 0.41); lTrip.g.position.set(-0.1, 1.05, 0.41); th.add(lRun.g, lTrip.g);
  X.tag(th, "Тиристорын чадлын блок (3 фаз, 4–20 мА удирдлага): фазын (α) эсвэл циклийн (burst) удирдлага + хэт халалтын хамгаалалт (STB)");
  const cab1 = X.wire([-0.9 + 0.3, 2.3, -1.6], [OX + 1.46, 1.7, OZ - 0.4], "#1f2937", { sag: 0.5, r: 0.04 });
  const cab2 = X.wire([OX - 0.7, 3.55, OZ - 0.3], [-0.9 - 0.4, 2.3, -1.6], "#16a34a", { sag: 0.6, r: 0.025 });
  // DCS пульт
  const cs = console3D(X, [[4.6, 2.6, 1100]]); X.add(cs.g, 3.7, 0, 0.3, -0.28); const scr = cs.scr[0];
  X.tag(cs.g, "Операторын DCS станц: TIC faceplate, тренд, гүйцэтгэлийн үнэлгээ");
  const lbP = X.label("", [OX, 3.9, OZ]), lbT = X.label("", [-0.9, 2.6, -1.6]);
  /* ---- дэлгэц ---- */
  function drawThy() { thS.set((c, W, Hh2) => {
    const a = X.p.act, u = clamp(PID.op / 100, 0, 1);
    if (X.p.obj === "hx") { txt(c, "Уурын зуухны горимд", W / 2, Hh2 * 0.4, { f: F(20, 700), c: "#86efac", a: "center" }); txt(c, "тиристор ашиглагдахгүй", W / 2, Hh2 * 0.6, { f: F(20, 700), c: "#86efac", a: "center" }); return; }
    const y0 = Hh2 * 0.48, A = Hh2 * 0.3, x0 = 12, w = W - 24, f = X.p.fault === "scr" ? 1 : u;
    c.strokeStyle = "#1f3b2c"; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + w, y0); c.stroke();
    const N = a === "bf" ? 10 : 2, n = Math.round(f * 50) / 5, al = a === "pl" ? alphaOf(lin(f)) : alphaOf(f);
    c.beginPath(); c.strokeStyle = "#365e48"; for (let i = 0; i <= 400; i++) { const ph = i / 400 * N * TAU, x = x0 + w * i / 400, y = y0 - A * Math.sin(ph); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    c.beginPath(); c.strokeStyle = "#fb923c"; c.lineWidth = 2.5;
    for (let i = 0; i <= 400; i++) { const ph = i / 400 * N * TAU, x = x0 + w * i / 400, hp = ph % Math.PI, cyc = Math.floor(ph / TAU);
      const on = trip ? false : a === "bf" ? cyc < n : hp >= al;
      const y = on ? y0 - A * Math.sin(ph) : y0; i ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke();
    const p = trip ? 0 : X.p.fault === "scr" ? 1 : power(u), lam = Math.sqrt(p);
    txt(c, a === "bf" ? `Burst: ${Math.round(f * 50)}/50 үе` : `α = ${nf(al * 180 / Math.PI, 0)}°`, 10, 16, { f: FM(17), c: "#a7f3d0" });
    txt(c, `P = ${nf(p * 100, 0)} %  λ = ${nf(lam, 2)}`, W - 10, 16, { f: FM(17), c: "#fde68a", a: "right" });
    txt(c, trip ? "STB ТАСАРСАН" : a === "bf" ? "тэг дээр залгана — гармоникгүй, фликер" : "фазын — гармоник, cos φ бага", W / 2, Hh2 - 14, { f: F(15, 700), c: trip ? "#f87171" : "#94a3b8", a: "center" });
  }); }
  // шугамчилсан фазын удирдлага: P(α) = u байх α-г олно (Ньютон биш — хоёртын хайлт)
  function lin(u) { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2, al = alphaOf(m), p = 1 - al / Math.PI + Math.sin(2 * al) / TAU; if (p < u) a = m; else b = m; } return (a + b) / 2; }
  function drawHMI() { scr.set((c, W, Hh2) => {
    const o = ob();
    c.fillStyle = "#334155"; c.fillRect(0, 0, W, 40); txt(c, `${o.tag} · ${X.p.obj === "hx" ? "Дулаан солилцуурын гаралтын T" : "Зуухны камерын T"}`, 14, 20, { f: F(20, 800), c: "#f8fafc" });
    txt(c, `t = ${o.k < 1 ? nf(t / 60, 1) + " мин" : nf(t, 0) + " с"}  ×${o.spd}`, W - 14, 20, { f: FM(18), c: "#cbd5e1", a: "right" });
    const md = st.bad ? "IMAN" : auto ? (X.p.ctl === "onoff" ? "ON/OFF" : "AUTO") : "MAN";
    face(c, 12, 50, 220, Hh2 - 62, { tag: o.tag, desc: X.p.ctl === "onoff" ? `±${X.p.hys} °C гистерезис` : `${X.p.ctl}  Kc ${X.p.Kc}  Ti ${X.p.Ti}`, unit: "°C", lo: o.lo, hi: o.hi, pv: st.pv, sp, op: st.u, mode: md, dec: o.hi > 300 ? 0 : 1, sat: PID.sat !== 0 && X.p.ctl !== "onoff", bad: st.bad, alm: trip || st.bad, lims: [[o.lim, "#dc2626"]], flag: trip ? "STB" : null });
    trend(c, 244, 48, W - 256, Hh2 * 0.72, Hh, { win: o.win, k: o.k, leg: ["SP","Бодит T","PV (термопар)"], leg2: ["OP"], top: [[1, "#1d4ed8", [8, 5], 2.2], [2, "#94a3b8", [4, 4], 2], [0, "#111827"]], bot: [[3, "#475569"]], yl: "T, °C", xl: `t, ${o.tu}`, fs: 14, yr: X.p.obj === "hx" ? [0, 110] : [0, 1200], lines: [{ y: o.lim, n: "STB", c: "#dc2626" }] });
    const by = 48 + Hh2 * 0.72 + 8, bx = 250; rr(c, bx, by, W - 262, Hh2 - by - 10, 8); c.fillStyle = "#eef1f4"; c.fill();
    const L = [["Хэт тохируулга", PF.on ? (PF.kind === "sp" ? nf(PF.os, 1) + " %" : nf(PF.os, 1) + " °C") : "—"], ["t_s (±2 %)", PF.settled ? nf(PF.ts * o.k, 1) + " " + o.tu : "…"], ["IAE", nf(PF.iae * o.k, 0) + " °C·" + o.tu], ["Чадал / хавхлага", nf(pfv * 100, 0) + " %"], ["τ мэдрэгч", tcTau() + " с"], ["Бодит T", nf(st.Tc, 1) + " °C"]];
    L.forEach(([k, v], i) => { const xx = bx + 14 + (i % 3) * ((W - 290) / 3), yy = by + 24 + Math.floor(i / 3) * 42; txt(c, k, xx, yy, { f: F(14, 700), c: "#475569" }); txt(c, v, xx, yy + 20, { f: FM(18), c: "#0f172a" }); });
  }); }
  function glowSet() {
    const T0 = X.p.obj === "hx" ? 0 : st.Te, f = clamp((T0 - 420) / 800, 0, 1);
    glowM.emissiveIntensity = f * 2.2; glowM.emissive.setRGB(1, 0.15 + 0.6 * f * f, 0.02 + 0.3 * f * f * f);
  }
  function record() {
    const o = ob(); if (!PF.on) { X.note("Эхлээд SP эсвэл ачааллын үсрэлт хийнэ", true); return; }
    let note = PF.settled ? "тогтворжсон" : "тогтворжоогүй";
    if (X.p.ctl === "onoff") { const pv = Hh.ser(0, t - o.win * 0.4); let mx = -1e9, mn = 1e9; pv.forEach((p) => { mx = Math.max(mx, p[1]); mn = Math.min(mn, p[1]); }); note = `хэлбэлзэл ±${nf((mx - mn) / 2, 1)} °C`; }
    X.row([X.p.ctl === "onoff" ? `ON/OFF ±${X.p.hys}` : X.p.ctl, X.p.ctl === "onoff" ? "—" : +X.p.Kc, X.p.ctl === "onoff" || X.p.ctl === "P" ? "—" : +X.p.Ti, X.p.ctl === "PID" ? +X.p.Td : "—", PF.kind === "sp" ? nf(PF.os, 1) : nf(PF.os, 1) + " °C", PF.settled ? nf(PF.ts * o.k, 1) : "—", nf(PF.iae * o.k, 0), `${note}; τ_TC ${tcTau()} с; ${X.p.act}`]);
    X.step(5); if (X.rows.length >= 3) X.step(6);
    const rows = X.rows.filter((r) => r[4] !== "—" && r[5] !== "—" && !String(r[0]).startsWith("ON"));
    if (rows.length >= 2) { const best = rows.reduce((a, r) => (+r[6] < +a[6] ? r : a)); X.result(`Хамгийн бага IAE: <b>${best[0]}</b> (Kc = ${best[1]}, Ti = ${best[2]}, Td = ${best[3]}) → IAE = ${best[6]} °C·${o.tu}, хэт тохируулга ${best[4]} %. Хоёр байрлалт удирдлага тогтмол хэлбэлзэлтэй (далайц ≈ гистерезис + саатал·хурд); PI нь тогтмол алдааг арилгана, D нь хэт тохируулгыг багасгана.`); }
  }
  const I = {
    title: "Температурын автомат удирдлага: камерын зуух / уурын дулаан солилцуур — хоёр байрлалт ба PID, термопар, тиристор блок",
    goal: "Халаалтын объектын <b>хугацааны тогтмол, цэвэр саатал</b>-ыг ажиглаж <b>хоёр байрлалт (гистерезистэй)</b> удирдлага ба <b>P, PI, PID</b> зүйн хуулийг харьцуулах; <b>термопарын инерц</b>, <b>тиристор блокийн</b> фазын/циклийн удирдлагын онцлог, <b>ачааллын үсрэлт</b>-д үзүүлэх хариуг тодорхойлж хэт тохируулга, тогтворжих хугацаа, IAE-аар үнэлэх; гэмтэл (термопар тасрах, тиристор богино холбоо) үед хамгаалалтын үйлдлийг шалгах.",
    kit: ["Камерын цахилгаан зуух 6 кВт (эсвэл уурын дулаан солилцуур)", "K төрлийн термопар, 3 өөр хамгаалах бүрхүүл", "Тиристорын чадлын блок 3×380 В, 4–20 мА удирдлага", "Хэт халалтын бие даасан хамгаалалт (STB)", "DCS/PLC контроллер, операторын станц", "Осциллограф (ачааллын хүчдэл)"],
    theory: "<p><b>Объект:</b> W(s) ≈ K·e<sup>−θs</sup>/(T·s + 1). Зуух: T = C/G (C — дулаан багтаамж, G — алдагдлын коэффициент), K = P<sub>max</sub>/G. θ/T бага (&lt; 0.1) бол удирдахад хялбар, θ/T &gt; 0.5 бол хэцүү.</p>" +
      "<p><b>Хоёр байрлалт:</b> PV &lt; SP − h → 100 %, PV &gt; SP + h → 0. Тогтмол хэлбэлзэл: далайц ≈ h + θ·(dT/dt), үе ≈ 2θ + … Энгийн, хямд боловч нарийвчлал муу.</p>" +
      "<p><b>PID (ISA):</b> u = K<sub>c</sub>[e + (1/T<sub>i</sub>)∫e dt + T<sub>d</sub>·de/dt]. P — хурдан ч тогтмол алдаа e<sub>ss</sub> = e₀/(1 + K·K<sub>c</sub>); I — алдааг арилгана, хэтэрвэл хэлбэлзэл; D — урьдчилан тоормослоно (PV-ээс, шүүлтүүртэй). Хэт тохируулга σ = (y<sub>max</sub> − r)/(r − y₀)·100 %, t<sub>s</sub> — ±2 % мужид орох, IAE = ∫|e|dt.</p>" +
      "<p><b>Термопар:</b> τ = m·c/(α·A) — нүцгэн 1–3 с, бүрхүүлтэй 10–20 с, керамик гильзэнд 60 с хүртэл; τ нь контурын нийт сааталд нэмэгдэж, PV бодит T-ээс хоцорно (бодит хэт тохируулга харагдахаас их!).</p>" +
      "<p><b>Тиристор блок:</b> фазын удирдлага P/P<sub>max</sub> = 1 − α/π + sin2α/(2π) — шугаман бус, гармоник, λ = √(P/P<sub>max</sub>); циклийн (burst, zero-cross) — P = n/M, гармоникгүй ч сүлжээнд фликер. Шугамчлах хүснэгт PID-ийн ашгийг тогтмол болгоно.</p>",
    safety: "Зуухны гадна хана 60 °C-ээс халуун — хамгаалалтын бээлий; хаалгыг ороомгийн тэжээлийг тасалсны дараа нээх; хэт халалтын хамгаалалт (STB) нь контроллероос бие даасан мэдрэгчтэй байх ёстой (EN 60519-2, EN 746); тиристор блокийн радиатор 100 °C хүртэл халдаг; уурын шугамд түлэгдэх аюул.",
    steps: ["Объект, мэдрэгч, гүйцэтгэх блокийг сонгож мнемосхемтэй танилцана", "Хоёр байрлалт удирдлагаар SP-д хүргэж гистерезисээс хамаарах хэлбэлзлийг бүртгэнэ", "P удирдлагаар тогтмол алдааг (статик алдаа) ажиглана", "PI ба PID-ээр SP үсрэлт хийж хэт тохируулга, t_s, IAE-г харьцуулна", "Термопарын бүрхүүл (τ)-ийг солиж контурын тогтворжилтод нөлөөг үзнэ", "Ачааллын үсрэлт (дээж / усны зарцуулалт) өгч эвдрэлийг дарах чадварыг бүртгэнэ", "Гэмтэл оруулж (тасархай термопар, тиристор богино холбоо) хамгаалалтыг шалгаж дүгнэнэ"],
    params: [
      { k: "obj", n: "Объект", opts: [["oven", "Цахилгаан камерын зуух 6 кВт"], ["hx", "Уурын дулаан солилцуур (ус)"]], v: "oven" },
      { k: "ctl", n: "Удирдлагын хууль", opts: [["onoff", "Хоёр байрлалт (гистерезис)"], ["P", "P"], ["PI", "PI"], ["PID", "PID"]], v: "PID" },
      { k: "Kc", n: "Kc (ашиг, %/%)", min: 0.2, max: 20, step: 0.1, v: 3 },
      { k: "Ti", n: "Ti (интеграл)", u: "с", min: 5, max: 1200, step: 5, v: 300 },
      { k: "Td", n: "Td (дифференциал)", u: "с", min: 0, max: 200, step: 1, v: 40 },
      { k: "hys", n: "Гистерезис ±h", u: "°C", min: 0.5, max: 20, step: 0.5, v: 5 },
      { k: "tc", n: "Термопарын бүрхүүл", opts: [["b", "Нүцгэн холбоо (τ бага)"], ["s", "Ø6 мм бүрхүүлтэй"], ["w", "Керамик гильзэнд (τ их)"]], v: "s" },
      { k: "act", n: "Тиристор блок", opts: [["pl", "Фазын, шугамчилсан"], ["pa", "Фазын, шугамчлаагүй"], ["bf", "Циклийн (burst, тэгт залгах)"]], v: "pl" },
      { k: "fault", n: "Гэмтэл оруулах", opts: [["none", "Гэмтэлгүй"], ["open", "Термопар тасарсан (upscale)"], ["scr", "Тиристор богино холбоо / хавхлага гацсан"], ["el", "Нэг ороомог тасарсан (−1/3 P)"], ["drift", "Термопарын шилжилт (калибровк)"]], v: "none" },
    ],
    actions: [{ k: "sp", n: "SP үсрэлт (+Δ ⇄)", icon: "play", pri: true }, { k: "load", n: "Ачааллын үсрэлт", icon: "bolt" }, { k: "am", n: "Авто ⇄ Гар (AUTO)", icon: "shuffle" }, { k: "opup", n: "Гар: OP +10 %", icon: "plus" }, { k: "rec", n: "Үр дүн бүртгэх", icon: "rec" }, { k: "rst", n: "STB сэргээх / эхлүүлэх", icon: "check" }],
    chart: { x: "t, мин", y: "T, °C", type: "line", series: [{ n: "SP", c: "#1d4ed8" }, { n: "PV (термопар)", c: "#111827" }, { n: "Бодит T", c: "#94a3b8" }] },
    cols: ["Удирдлага", "Kc", "Ti, с", "Td, с", "Хэт тохир., %", "t_s", "IAE", "Тайлбар"],
    view: { pos: [0.4, 6.0, 12.8], target: [-0.4, 1.8, -0.3] },
    reset() { X.plotClear(); X.result(null); I.onParam("obj", X.p.obj, true); },
    onParam(k, v, quiet) {
      if (k === "obj") { const o = ob(), isHx = v === "hx"; oven.visible = !isHx; th.visible = !isHx; cab1.visible = !isHx; cab2.visible = !isHx; hx.visible = isHx; hxPipes.forEach((p) => (p.visible = isHx));
        X.setParam("Kc", isHx ? 2 : 3); X.setParam("Ti", isHx ? 30 : 300); X.setParam("Td", isHx ? 5 : 40); X.setParam("hys", isHx ? 1 : 5);
        X.chartCfg({ x: `t, ${o.tu}`, lines: [{ y: o.lim, n: "STB", c: "#dc2626" }] }); init(); if (!quiet) X.note(o.n); dirty = true; return; }
      if (k === "Kc" || k === "Ti" || k === "Td" || k === "ctl") { applyTune(); if (k === "ctl") { if (v === "onoff") X.step(1); if (v === "P") X.step(2); if (v === "PI" || v === "PID") X.step(3); } }
      if (k === "tc") X.step(4);
      if (k === "fault") { if (v !== "none") { X.step(6); X.note({ open: "Термопар тасарлаа: upscale burnout → PV хэт өндөр (BAD), контроллер IMAN, OP = 0 % (failsafe)", scr: "Тиристор богино холбоо: чадал 100 % — зөвхөн STB л хамгаална!", el: "Нэг ороомог тасарлаа: P_max 4 кВт — халах хурд буурч OP ханана", drift: "Термопарын шилжилт: бодит T заалтаас өндөр" }[v] || "", v !== "drift"); } else if (st.bad) { PID.init(0); } }
      dirty = true;
    },
    onAction(k, down) {
      if (down === false) return; const o = ob();
      if (k === "sp") { spHi = !spHi; const s0 = sp; sp = o.sp + (spHi ? o.dsp : 0); PF.start(t, sp, Math.abs(st.Tc - s0) < o.dsp * 0.5 ? s0 : st.Tc, "sp"); X.note(`SP: ${nf(s0, 0)} → ${nf(sp, 0)} °C`); X.step(3); }
      else if (k === "load") { load = !load; X.act("load", { on: load }); PF.start(t, sp, st.Tc, "ld", o.tol); X.step(5); X.note(X.p.obj === "hx" ? (load ? "Усны зарцуулалт 2.0 → 2.8 кг/с (+40 %)" : "Усны зарцуулалт 2.0 кг/с") : (load ? "Хүйтэн дээж (3 кЖ/К, 20 °C) камерт орлоо" : "Дээжийг гаргалаа")); if (X.p.obj !== "hx" && load) st.Tw = o.ta; }
      else if (k === "am") { auto = !auto; if (!auto) PID.man = PID.op; X.act("am", { on: !auto, n: auto ? "Авто ⇄ Гар (AUTO)" : "Авто ⇄ Гар (MAN)" }); X.note(auto ? "AUTO: интеграл OP-г дагаж байсан тул шилжилт цохилтгүй (bumpless)" : "MAN: OP-г оператор гараар өгнө"); }
      else if (k === "opup") { if (auto) { X.note("Гар горимд (MAN) шилжүүлсний дараа OP-г өөрчилнө", true); return; } PID.man = PID.man >= 99.9 ? 0 : Math.min(100, Math.round(PID.man / 10) * 10 + 10); X.note(`OP = ${PID.man} % (нээлттэй контурын үсрэлт)`); }
      else if (k === "rec") record();
      else if (k === "rst") { if (trip && st.Tc < o.lim - (X.p.obj === "hx" ? 5 : 30)) { trip = false; X.note("STB сэргээв"); } else if (trip) X.note("Температур хангалттай буураагүй — сэргээх боломжгүй", true); else { init(); X.note("Хүйтэн төлвөөс дахин эхлүүлэв"); X.step(0); } }
      dirty = true;
    },
    tick(dt) {
      const o = ob();
      if (gH(dt)) nz = R.g() * (o.hi > 300 ? 0.4 : 0.05);
      sim(dt, o.spd, stepOnce);
      if (gP(dt)) { Hh.push(t, st.pv, sp, st.Tc, st.u); const t0 = t - o.win; X.plotSet(0, Hh.ser(1, t0, o.k, 2)); X.plotSet(1, Hh.ser(0, t0, o.k, 2).map((p) => [p[0], Math.min(p[1], o.hi * 1.1)])); X.plotSet(2, Hh.ser(2, t0, o.k, 2)); }
      if (gD(dt)) { drawHMI(); drawThy(); dirty = false; }
      if (gG(dt)) { glowSet(); lRun.set(!trip && pfv > 0.01, "#22c55e"); lTrip.set(trip, "#ef4444"); cv.set(st.x); }
      const isHx = X.p.obj === "hx"; fSt.set(isHx && st.x > 0.01 && !trip, 2 + st.x * 4); fWi.set(isHx, load ? 4 : 3); fWo.set(isHx, load ? 4 : 3); fSt.tick(dt); fWi.tick(dt); fWo.tick(dt);
      setL(lbP, `${o.tag}: PV ${st.bad ? "BAD" : nf(st.pv, 1)} °C · SP ${nf(sp, 0)}`); setL(lbT, isHx ? "" : `OP ${nf(st.u, 0)} % → P ${nf(pfv * 100, 0)} %`);
    },
    read() {
      const o = ob();
      return [["SP / PV", `${nf(sp, 1)} / ${st.bad ? "BAD" : nf(st.pv, 1)}`, "°C"], ["Бодит T (камер/гаралт)", nf(st.Tc, 1), "°C"], ["Ороомгийн T", X.p.obj === "hx" ? "—" : nf(st.Te, 0), X.p.obj === "hx" ? "" : "°C"], ["OP", nf(st.u, 1), "%"], [X.p.obj === "hx" ? "Хавхлагын байрлал" : "Чадал P/Pmax", nf(pfv * 100, 1), "%"],
        ["Горим", st.bad ? "IMAN (BAD PV)" : auto ? "AUTO" : "MAN"], ["e = SP − PV", nf(sp - st.pv, 2), "°C"], ["Хэт тохируулга", PF.on ? nf(PF.os, 1) : "—", PF.kind === "sp" ? "%" : "°C"], ["t_s (±2 %)", PF.settled ? nf(PF.ts * o.k, 1) : "…", o.tu], ["IAE", nf(PF.iae * o.k, 1), "°C·" + o.tu],
        ["τ термопар", tcTau(), "с"], ["STB", trip ? "ТАСАРСАН" : "хэвийн"], ["Сим. цаг", o.k < 1 ? nf(t / 60, 1) : nf(t, 0), o.tu]];
    },
    busy: () => true,
    snap: () => ({ st, t, sp, spHi, auto, load, trip, onoff, pid: { I: PID.I, man: PID.man, op: PID.op } }),
    load(s) { if (!s || !s.st) return; st = Object.assign({}, st, s.st); t = +s.t || 0; sp = +s.sp || ob().sp; spHi = !!s.spHi; auto = s.auto !== false; load = !!s.load; trip = !!s.trip; onoff = +s.onoff || 0; if (s.pid) { PID.I = +s.pid.I || 0; PID.man = +s.pid.man || 0; PID.op = +s.pid.op || 0; } PID.auto = auto; dlA.fill(st.Tc); X.act("load", { on: load }); X.act("am", { on: !auto }); dirty = true; },
  };
  shadow(oven); shadow(th);
  return I;
};

/* ======================= press — уурын коллекторын даралтын контур ======================= */
ME.press = (X) => {
  const KV = { s: [16, "Kvs 40 (16 т/ц)"], m: [24, "Kvs 63 (24 т/ц)"], l: [40, "Kvs 100 (40 т/ц, хэт том)"] };
  const SPAN = 16, CAP = 9, SP2 = 4, PB2 = 0.8, PSVW = 30, MAWP = 16;
  const R = rng(9203), Hh = Hist(1500), PF = Perf(), gD = gate(6), gP = gate(4), gN = gate(8), sim = stepper(0.05);
  const PID = makePID({ form: "PI", Kc: 1.5, Ti: 8, aw: "bc" });
  let s = null, t = 0, auto = true, ldX = 1, big = 0, lpX = 1, test = null, lifts = 0, frozen = null, nz = 0, warned = false;
  const Wc = () => (KV[X.p.kvs] || KV.m)[0];
  function init() {
    t = 0; auto = true; ldX = 1; big = 0; lpX = 1; test = null; lifts = 0; frozen = null; warned = false;
    s = { p: +X.p.sp, p2: SP2 - 0.25, x: 0.45, y2: 0.3, l: 0, open: false, pv: +X.p.sp, Win: 0, Whp: 0, Wprv: 0, Wpsv: 0, Wlp: 0, u: 45, Imax: 0 };
    PID.init(45); PID.auto = true; applyTune(); Hh.clear(); PF.on = false;
    X.act("am", { on: false, n: "Авто ⇄ Гар (AUTO)" }); X.act("ld", { on: false }); X.act("lp", { on: false }); X.act("big", { on: false });
  }
  function applyTune() { PID.Kc = +X.p.Kc; PID.Ti = +X.p.Ti; PID.aw = X.p.aw; }
  function stepOnce(h) {
    const f = X.p.fault, Pb = f === "boil" ? 11.5 : 16, sp = +X.p.sp;
    // хэмжилт: даралтын хувиргагч (τ = 0.3 с); импульсийн хоолой хөлдсөн/бөглөрсөн бол PV хөдөлгөөнгүй
    const pvT = lag(s.pv, s.p, 0.3, h); if (f === "imp") { if (frozen == null) frozen = s.pv; s.pv = frozen; } else { frozen = null; s.pv = pvT; }
    PID.auto = auto; const u = PID.step(sp / SPAN * 100, (s.pv + nz) / SPAN * 100, h); s.u = u;
    s.Imax = Math.max(s.Imax, Math.abs(PID.I));
    if (f !== "stk") s.x = lag(s.x, u / 100, 1.5, h);
    // хавхлагаар орох уур: W = Wc·x·√(min(ΔP, ΔPкр)/ΔPкр), ΔPкр ≈ 0.45·P₁(абс) — критик (choked) урсгал
    const dP = Math.max(0, Pb - s.p), dPc = 0.45 * (Pb + 1);
    s.Win = Wc() * s.x * Math.sqrt(Math.min(dP, dPc) / dPc);
    const L = (+X.p.ld / 100) * ldX * (big ? 3 : 1);
    s.Whp = L * 10 * Math.sqrt(Math.max(0, s.p + 1) / 11);
    // даралт бууруулагч (өөрөө үйлчлэх, P-зохицуулагч): y₂ = (Pset₂ − p₂)/PB → тогтмол хазайлт (droop)
    s.y2 = lag(s.y2, clamp((SP2 - s.p2) / PB2, 0, 1), 1.0, h);
    s.Wprv = 6 * s.y2 * Math.sqrt(clamp(s.p - s.p2, 0, 20) / 6);
    s.Wlp = lpX * 3 * Math.sqrt(Math.max(0, s.p2 + 1) / 5);
    // аюулгүйн хавхлага: Pset-д «pop» нээгдэнэ, +10 %-д бүрэн, blowdown 7 % доор хаагдана
    const Ps = +X.p.psv;
    if (!s.open && s.p >= Ps && f !== "psv") { s.open = true; lifts++; X.note(`Аюулгүйн хавхлага онгойв: p = ${nf(s.p, 2)} бар ≥ ${nf(Ps, 1)} бар`, true); if (test) test.lifts++; }
    if (s.open && (s.p < 0.93 * Ps || f === "psv")) s.open = false;
    s.l = s.open ? clamp(0.6 + 0.4 * (s.p - 0.93 * Ps) / (0.17 * Ps), 0.3, 1) : 0;
    s.Wpsv = PSVW * s.l * Math.sqrt(Math.max(0, s.p + 1) / 13);
    // коллекторын массын тэнцэл: V·dρ/dp·dp/dt = ΣW (CAP ≈ 9 т/ц·с/бар ≈ 5 м³)
    s.p = clamp(s.p + h * (s.Win - s.Whp - s.Wprv - s.Wpsv) / CAP, -0.9, 20);
    s.p2 = clamp(s.p2 + h * (s.Wprv - s.Wlp) / 3, -0.9, 12);
    if (!warned && s.p > MAWP * 0.99) { warned = true; X.note(`АНХААР: p = ${nf(s.p, 1)} бар — коллекторын зөвшөөрөгдөх даралт (MAWP ${MAWP} бар)-д хүрлээ!`, true); }
    t += h; PF.add(t, sp, s.p, h);
    if (big) { big -= h; if (big <= 0) { big = 0; X.act("big", { on: false }); if (test) { test.ph = 2; test.t2 = t; } } }
    if (test) { test.pmin = Math.min(test.pmin, s.p); if (test.ph === 2) { test.pmax = Math.max(test.pmax, s.p); if (Math.abs(s.p - sp) > 0.2) test.tl = t; if (t - test.t2 > 90 || (t - test.tl > 15 && t - test.t2 > 20)) finishTest(); } }
  }
  function finishTest() {
    const sp = +X.p.sp, tt = test; test = null;
    const os = Math.max(0, tt.pmax - sp), trc = tt.tl - tt.t2;
    X.row([{ none: "Байхгүй", clamp: "Нөхцөлт интеграл", bc: "Back-calculation" }[X.p.aw], +X.p.Kc, +X.p.Ti, nf(tt.pmin, 2), nf(tt.pmax, 2), nf(os, 2), nf(trc, 1), tt.lifts, nf(s.Imax, 0)]);
    X.step(5); if (X.rows.length >= 2) X.step(6);
    const rows = X.rows; if (rows.length >= 2) {
      const a = rows.find((r) => r[0] === "Байхгүй"), b = rows.find((r) => r[0] !== "Байхгүй");
      if (a && b) X.result(`Ханалтын дараах хэт тохируулга: windup-тай <b>${a[5]} бар</b> (PSV ${a[7]} удаа), ${b[0]}-тай <b>${b[5]} бар</b> (PSV ${b[7]}). Хавхлага 100 %-д ханасан үед интеграл I = ${a[8]} % хүртэл «хуримтлагдаж», ачаалал буурсны дараа хавхлага удаан хаагдсан. Anti-windup нь интегралыг хязгаарт барьж хэт даралт, аюулгүйн хавхлагын ажиллагааг сэргийлнэ.`);
    }
    X.note(`Туршилт дууслаа: p_max = ${nf(tt.pmax, 2)} бар, сэргэх ${nf(trc, 1)} с`);
  }
  /* ---- 3D ---- */
  const HY = 2.5, HZ = -1.6, X0 = -5.6, X1 = 0.6;
  const hdr = X.cyl(0.42, 0.42, X1 - X0, "#9ca3af", { m: 0.6, r: 0.35, seg: 32 }); hdr.rotation.z = -Math.PI / 2; X.add(hdr, X0, HY, HZ);
  [X0, X1].forEach((x) => { const e = X.sphere(0.42, "#9ca3af", { m: 0.6, r: 0.35 }); e.scale.set(0.4, 1, 1); X.add(e, x, HY, HZ); });
  [-4.6, -2.0, 0.0].forEach((x) => { const sd = X.box(0.3, HY - 0.4, 0.6, "#475569"); X.add(sd, x, 0, HZ); });
  X.tag(hdr, "Уурын коллектор (ӨД, 10 бар): V ≈ 5 м³ — даралтын процесс хурдан (τ ≈ 5–10 с)");
  const cv = ctlValve(X, { s: 1.0 }); X.add(cv.g, -6.7, 1.2, HZ); X.tag(cv.g, "PCV-301 удирдах хавхлага (FC), позиционертой — зуухнаас коллекторт орох уур");
  pipe(X, [[-8, 1.2, HZ], [-6.7, 1.2, HZ], [-6.1, 1.2, HZ], [-6.1, HY, HZ], [X0, HY, HZ]], 0.12, "#a8a29e");
  const fIn = pulses(X, [[-8, 1.2, HZ], [-6.1, 1.2, HZ], [-6.1, HY, HZ], [X0 + 0.4, HY, HZ]], 16, 0.08, "#f8fafc");
  const pt = xmtr(X, { c: "#2563eb" }); X.add(pt.g, -4.4, HY + 0.42, HZ); X.tag(pt.g, "PT-301 даралтын хувиргагч 0–16 бар → 4–20 мА (импульсийн хоолойтой)");
  const gg = gauge(X, "бар", [0, 16], { red: 0.8, r: 0.32 }); X.add(gg.g, -3.4, HY + 0.95, HZ + 0.05); const gst = X.cyl(0.03, 0.03, 0.55, "#6b7280", { seg: 8 }); X.add(gst, -3.4, HY + 0.4, HZ);
  X.tag(gg.g, "Техникийн манометр (Бурдоны хоолой), улаан шугам — зөвшөөрөгдөх даралт");
  // аюулгүйн хавхлага (пүршин, бүрэн өргөгдөх)
  const psv = new T.Group(); X.add(psv, -1.0, HY + 0.4, HZ);
  psv.add(X.cyl(0.18, 0.2, 0.35, "#b91c1c", { m: 0.3 })); const bon = X.cyl(0.08, 0.14, 0.55, "#b91c1c", { m: 0.3 }); bon.position.y = 0.35; psv.add(bon);
  const cap = X.cyl(0.06, 0.06, 0.18, "#7f1d1d"); cap.position.y = 0.9; psv.add(cap); const lev = X.box(0.4, 0.03, 0.04, "#374151"); lev.position.set(0.15, 0.95, 0); psv.add(lev);
  const vent = X.cyl(0.09, 0.09, 1.4, "#78716c", { m: 0.4 }); vent.rotation.z = -0.35; vent.position.set(0.18, 0.2, 0); psv.add(vent);
  X.tag(psv, "PSV-301 аюулгүйн хавхлага (пүршин): тохирох даралтад «pop» нээгдэнэ, blowdown 7 %, хүчин чадал 30 т/ц ≥ хамгийн их орох урсгал");
  const puff = puffs(X, [-1.0 + 0.62, HY + 1.55, HZ]);
  // хэрэглэгчид
  const cons = [-3.0, -1.9].map((x, i) => { const pp = [[x, HY - 0.4, HZ], [x, 0.9, HZ], [x, 0.9, HZ + 1.6]]; pipe(X, pp, 0.07, "#a8a29e"); const b = X.rbox(0.9, 0.9, 0.9, 0.06, i ? "#64748b" : "#475569", { r: 0.5 }); X.add(b, x, 0, HZ + 2.3); X.tag(b, i ? "Хэрэглэгч 2: технологийн халаагч" : "Хэрэглэгч 1: дулаан солилцуур (ачаалал хувьсах)"); return pulses(X, pp, 10, 0.06, "#f8fafc"); });
  // даралт бууруулагч + НД коллектор
  const prv = ctlValve(X, { s: 0.7, act: "#16a34a" }); X.add(prv.g, 1.5, HY, HZ); X.tag(prv.g, "PCV-302 даралт бууруулагч (өөрөө үйлчлэх, P-зохицуулагч, PB 0.8 бар) 10 → 4 бар");
  pipe(X, [[X1, HY, HZ], [2.3, HY, HZ], [2.3, 1.7, HZ], [2.6, 1.7, HZ]], 0.08, "#a8a29e");
  const lp = X.cyl(0.3, 0.3, 2.0, "#a8a29e", { m: 0.6, r: 0.35, seg: 24 }); lp.rotation.z = -Math.PI / 2; X.add(lp, 2.6, 1.7, HZ); X.tag(lp, "НД коллектор (4 бар): дулаан хангамжийн хэрэглэгчид");
  const g2 = gauge(X, "бар", [0, 10], { red: 0.6, r: 0.26 }); X.add(g2.g, 3.6, 2.4, HZ + 0.05); const fLp = pulses(X, [[X1, HY, HZ], [2.3, HY, HZ], [2.3, 1.7, HZ], [4.6, 1.7, HZ]], 12, 0.05, "#f8fafc");
  const cs = console3D(X, [[4.2, 2.4, 1100]]); X.add(cs.g, 4.6, 0, 1.2, -0.5); const scr = cs.scr[0]; X.tag(cs.g, "DCS станц: PIC-301 faceplate, тренд, интеграл хэсгийн шкал");
  const lbP = X.label("", [-4.4, HY + 1.4, HZ]), lbV = X.label("", [-6.7, 2.6, HZ]), lbS = X.label("", [-1.0, HY + 2.0, HZ]);
  function drawHMI() { scr.set((c, W, H) => {
    const sp = +X.p.sp, Ps = +X.p.psv;
    c.fillStyle = "#334155"; c.fillRect(0, 0, W, 40); txt(c, "PIC-301 · Уурын коллекторын даралт", 14, 20, { f: F(20, 800), c: "#f8fafc" }); txt(c, `t = ${nf(t, 0)} с`, W - 14, 20, { f: FM(18), c: "#cbd5e1", a: "right" });
    face(c, 12, 50, 210, H - 62, { tag: "PIC-301", desc: `PI · ${X.p.aw === "none" ? "anti-windup ҮГҮЙ" : "anti-windup " + X.p.aw}`, unit: "бар", lo: 0, hi: SPAN, pv: s.pv, sp, op: s.u, mode: auto ? "AUTO" : "MAN", dec: 2, sat: PID.sat !== 0, alm: s.open || s.p > MAWP * 0.98, lims: [[Ps, "#dc2626"]], flag: s.open ? "PSV" : X.p.fault === "imp" ? "PV?" : null });
    trend(c, 232, 48, W - 244, H * 0.66, Hh, { win: 180, leg: ["SP","p коллектор","p₂ НД"], leg2: ["OP","I интеграл"], top: [[1, "#1d4ed8", [8, 5], 2.2], [0, "#111827"], [3, "#16a34a", null, 2]], bot: [[2, "#475569"], [4, "#d97706", [6, 4], 2]], yl: "p, бар", yl2: "OP, I %", yr2: [-50, 250], xl: "t, с", fs: 14, yr: [0, 16], lines: [{ y: Ps, n: "PSV", c: "#dc2626" }, { y: MAWP, n: "MAWP", c: "#7f1d1d" }], lines2: [{ y: 100, c: "#94a3b8" }] });
    const by = 48 + H * 0.66 + 6, bx = 238, bw = W - 250, bh = H - by - 10; rr(c, bx, by, bw, bh, 8); c.fillStyle = "#eef1f4"; c.fill();
    const L = [["W орох / ӨД хэрэгл.", `${nf(s.Win, 1)} / ${nf(s.Whp, 1)} т/ц`], ["PSV өргөлт", s.open ? `${nf(s.l * 100, 0)} % (${nf(s.Wpsv, 1)} т/ц)` : `хаалттай · ${lifts}×`], ["НД p₂ (PCV-302)", `${nf(s.p2, 2)} бар (droop ${nf(SP2 - s.p2, 2)})`], ["Интеграл I", `${nf(PID.I, 0)} %`], ["Хавхлага x", `${nf(s.x * 100, 0)} %`], ["Туршилт", test ? (test.ph === 1 ? `их ачаалал ${nf(big, 0)} с` : "сэргэлт…") : "—"]];
    L.forEach(([k, v], i) => { const xx = bx + 14 + (i % 3) * (bw / 3), yy = by + 22 + Math.floor(i / 3) * 44; txt(c, k, xx, yy, { f: F(14, 700), c: "#475569" }); txt(c, v, xx, yy + 20, { f: FM(17), c: k === "Интеграл I" && Math.abs(PID.I) > 100 ? "#dc2626" : "#0f172a" }); });
  }); }
  function bigTest() {
    if (!auto) { X.note("AUTO горимд туршина", true); return; }
    big = 40; test = { ph: 1, pmin: s.p, pmax: s.p, lifts: 0, t2: 0, tl: t }; s.Imax = Math.abs(PID.I); X.act("big", { on: true });
    X.note(`Ачаалал 3 дахин (40 с): хавхлага ханана, anti-windup = ${X.p.aw}`); X.step(4);
  }
  const I = {
    title: "Даралтын автомат удирдлага: уурын коллектор — удирдах ба аюулгүйн хавхлага, даралт бууруулагч, интеграл ханалт (windup)",
    goal: "Уурын коллекторын <b>даралтын контур</b>-ын хурдан динамикийг судлах; хэрэглэгчийн <b>ачааллын үсрэлт</b>-д PI зохицуулагчийн хариуг үнэлэх; удирдах хавхлага <b>ханах</b> үед <b>интеграл ханалт (windup)</b> үүсэж ачаалал буурсны дараа хэт даралт, <b>аюулгүйн хавхлага</b> онгойхыг ажиглаж, <b>anti-windup</b> (нөхцөлт интегралчлал, back-calculation)-тай харьцуулах; <b>даралт бууруулагч</b>-ийн P-зохицуулалтын тогтмол хазайлтыг (droop) тодорхойлох.",
    kit: ["Уурын коллектор (V ≈ 5 м³, 10 бар)", "PCV-301 удирдах хавхлага (Kvs 40/63/100) + позиционер", "PT-301 даралтын хувиргагч 0–16 бар, техникийн манометр", "PSV-301 пүршин аюулгүйн хавхлага (тохирох даралт 11–14 бар)", "PCV-302 даралт бууруулагч 10 → 4 бар", "DCS контроллер, операторын станц"],
    theory: "<p><b>Масс тэнцэл:</b> C·dp/dt = W<sub>орох</sub> − ΣW<sub>хэрэгл</sub>, C = V·∂ρ/∂p (≈ 9 т/ц·с/бар). Хэрэглэгчийн урсгал W ∝ √p (өөрөө тэнцвэржих), тиймээс K, τ = C/(∂W/∂p) ≈ 5–10 с — <b>хурдан процесс</b>, ихэвчлэн PI (D-гүй, шуугиантай).</p>" +
      "<p><b>Хавхлага:</b> W = Kv·f(x)·√(ΔP·ρ); ΔP ≥ 0.45·P₁ үед критик (choked) урсгал — цааш нэмэгдэхгүй. Хавхлага бүрэн нээгдсэн (100 %) үед контур «задарна».</p>" +
      "<p><b>Интеграл ханалт:</b> u = K<sub>c</sub>(e + (1/T<sub>i</sub>)∫e dt) — гаралт хязгаарт тулсан ч e ≠ 0 бол интеграл өссөөр (I ≫ 100 %). Ачаалал буурахад I-г «тайлах» хүртэл хавхлага нээлттэй → хэт даралт. <b>Anti-windup:</b> нөхцөлт интегралчлал (ханасан чиглэлд интегралчлахгүй) эсвэл back-calculation: dI/dt = K<sub>c</sub>e/T<sub>i</sub> + (u − v)/T<sub>t</sub>.</p>" +
      "<p><b>Аюулгүйн хавхлага</b> (ASME I / EN ISO 4126): тохирох даралт ≤ MAWP, бүрэн өргөлт +3…10 % хуримтлалд, хаагдах (blowdown) 4–10 % доор; хүчин чадал ≥ хамгийн их орох урсгал. <b>Даралт бууруулагч</b> — P-зохицуулагч: Δp₂ = PB·y (ачаалал өсөхөд p₂ буурна).</p>",
    safety: "Уурын шугам 180 °C — дулаалгатай; аюулгүйн хавхлагын яндан аюулгүй газар руу чиглэсэн байх; аюулгүйн хавхлагыг хэзээ ч хааж/түгжиж болохгүй; импульсийн хоолой хөлдөхөөс хамгаалах (халаалттай); ажиллаж буй коллекторт засвар хийхгүй.",
    steps: ["Мнемосхемтэй танилцаж PIC-301-ийг AUTO-д ажиллуулна", "Ачааллын үсрэлт (±20 %) өгч даралтын хариуг бүртгэнэ", "Kc, Ti-г өөрчилж хариуны хурд, хэлбэлзлийг харьцуулна", "Даралт бууруулагчийн НД хэрэглэгчийг өөрчилж droop-ийг тодорхойлно", "Anti-windup-гүйгээр «Их ачаалал 40 с» туршилт хийнэ (хавхлага ханана)", "Anti-windup (clamp, back-calc)-тай давтаж хэт даралт, PSV-ийн ажиллагааг харьцуулна", "Гэмтэл (импульсийн хоолой, хавхлага гацах, PSV гацах)-ийг оруулж дүгнэнэ"],
    params: [
      { k: "Kc", n: "Kc (%/%)", min: 0.1, max: 8, step: 0.1, v: 1.5 },
      { k: "Ti", n: "Ti", u: "с", min: 1, max: 60, step: 0.5, v: 8 },
      { k: "aw", n: "Anti-windup", opts: [["none", "Байхгүй (windup)"], ["clamp", "Нөхцөлт интегралчлал (clamp)"], ["bc", "Back-calculation"]], v: "none" },
      { k: "sp", n: "SP коллекторын даралт", u: "бар", min: 8, max: 12, step: 0.1, v: 10 },
      { k: "ld", n: "ӨД хэрэглэгчийн ачаалал", u: "%", min: 30, max: 150, step: 1, v: 100 },
      { k: "psv", n: "PSV тохирох даралт", u: "бар", min: 10.5, max: 14, step: 0.1, v: 12 },
      { k: "kvs", n: "Удирдах хавхлагын хэмжээ", opts: Object.entries(KV).map(([k, v]) => [k, v[1]]), v: "m" },
      { k: "fault", n: "Гэмтэл оруулах", opts: [["none", "Гэмтэлгүй"], ["imp", "PT импульсийн хоолой бөглөрсөн"], ["stk", "Удирдах хавхлага гацсан"], ["psv", "PSV гацсан (онгойхгүй)"], ["boil", "Зуухны даралт 11.5 бар хүртэл унасан"]], v: "none" },
    ],
    actions: [{ k: "big", n: "Их ачаалал 40 с (windup)", icon: "bolt", pri: true }, { k: "ld", n: "Ачааллын үсрэлт +20 % ⇄", icon: "play" }, { k: "lp", n: "НД хэрэглэгч +60 % ⇄", icon: "drop" }, { k: "am", n: "Авто ⇄ Гар (AUTO)", icon: "shuffle" }, { k: "opup", n: "Гар: OP +10 %", icon: "plus" }, { k: "rst", n: "Эхлүүлэх", icon: "check" }],
    chart: { x: "t, с", y: "p, бар", type: "line", series: [{ n: "SP", c: "#1d4ed8" }, { n: "p коллектор", c: "#111827" }, { n: "p₂ НД", c: "#16a34a" }] },
    cols: ["Anti-windup", "Kc", "Ti, с", "p_min, бар", "p_max, бар", "Хэт тохир., бар", "Сэргэх t, с", "PSV", "I_max, %"],
    view: { pos: [0.2, 7.6, 15.8], target: [-0.6, 1.9, -0.4] },
    reset() { X.plotClear(); X.result(null); init(); },
    onParam(k, v) {
      if (k === "Kc" || k === "Ti" || k === "aw") { applyTune(); X.step(2); if (k === "aw" && v !== "none") X.step(5); }
      if (k === "sp") PF.start(t, +v, s.p, "sp");
      if (k === "ld") PF.start(t, +X.p.sp, s.p, "ld", 0.1);
      if (k === "fault" && v !== "none") { X.step(6); X.note({ imp: "Импульсийн хоолой бөглөрлөө: PV хөдлөхгүй — контроллер «сохор»", stk: "Хавхлага гацлаа: OP өөрчлөгдөхөд урсгал өөрчлөгдөхгүй, интеграл ханана", psv: "PSV гацсан: хэт даралтаас хамгаалалтгүй!", boil: "Зуухны даралт унав: хавхлага ханаж SP-д хүрэхгүй" }[v], true); }
    },
    onAction(k, down) {
      if (down === false) return;
      if (k === "big") bigTest();
      else if (k === "ld") { ldX = ldX === 1 ? 1.2 : 1; X.act("ld", { on: ldX > 1 }); PF.start(t, +X.p.sp, s.p, "ld", 0.1); X.note(`ӨД ачаалал ${ldX > 1 ? "+20 %" : "хэвийн"}`); X.step(1); }
      else if (k === "lp") { lpX = lpX === 1 ? 1.6 : 1; X.act("lp", { on: lpX > 1 }); X.note(`НД хэрэглэгч ${lpX > 1 ? "+60 %" : "хэвийн"} — p₂-ийн тогтмол хазайлтыг ажигла`); X.step(3); }
      else if (k === "am") { auto = !auto; if (!auto) PID.man = PID.op; X.act("am", { on: !auto, n: auto ? "Авто ⇄ Гар (AUTO)" : "Авто ⇄ Гар (MAN)" }); }
      else if (k === "opup") { if (auto) { X.note("Эхлээд MAN горимд шилжүүлнэ", true); return; } PID.man = PID.man >= 99.9 ? 0 : Math.min(100, Math.round(PID.man / 10) * 10 + 10); }
      else if (k === "rst") { init(); X.step(0); }
    },
    tick(dt) {
      if (gN(dt)) nz = R.g() * 0.01;
      sim(dt, 1, stepOnce);
      if (gP(dt)) { Hh.push(t, s.pv, +X.p.sp, s.u, s.p2, clamp(PID.I, -60, 260)); const t0 = t - 180; X.plotSet(0, Hh.ser(1, t0)); X.plotSet(1, Hh.ser(0, t0)); X.plotSet(2, Hh.ser(3, t0)); }
      if (gD(dt)) { drawHMI(); cv.set(s.x); prv.set(s.y2); gg.set(s.p / 16); g2.set(s.p2 / 10); }
      puff.set(s.l); puff.tick(dt); fIn.set(s.Win > 0.2, 1 + s.Win / 6); fIn.tick(dt); cons.forEach((c) => { c.set(s.Whp > 0.2, 1 + s.Whp / 8); c.tick(dt); }); fLp.set(s.Wprv > 0.1, 1 + s.Wprv); fLp.tick(dt);
      setL(lbP, `PT-301: ${nf(s.pv, 2)} бар`); setL(lbV, `x = ${nf(s.x * 100, 0)} %`); setL(lbS, s.open ? `PSV НЭЭЛТТЭЙ ${nf(s.Wpsv, 1)} т/ц` : "");
    },
    read() {
      return [["SP / PV", `${nf(+X.p.sp, 2)} / ${nf(s.pv, 2)}`, "бар"], ["OP / хавхлага", `${nf(s.u, 1)} / ${nf(s.x * 100, 1)}`, "%"], ["Интеграл хэсэг I", nf(PID.I, 1), "%"], ["W орох", nf(s.Win, 2), "т/ц"], ["W ӨД хэрэглэгч", nf(s.Whp, 2), "т/ц"], ["W PSV", nf(s.Wpsv, 2), "т/ц"],
        ["p₂ (НД) / тохируулга", `${nf(s.p2, 2)} / ${SP2}`, "бар"], ["Даралт бууруулагч y₂", nf(s.y2 * 100, 0), "%"], ["PSV онгойсон", lifts, "удаа"], ["IAE", nf(PF.iae, 2), "бар·с"], ["Хэт тохируулга", PF.on ? nf(PF.os, 1) : "—", PF.kind === "sp" ? "%" : "бар"], ["Горим", auto ? "AUTO" : "MAN"]];
    },
    busy: () => true,
    snap: () => ({ s, t, auto, ldX, lpX, lifts, pid: { I: PID.I, man: PID.man } }),
    load(d) { if (!d || !d.s) return; s = Object.assign({}, s, d.s); t = +d.t || 0; auto = d.auto !== false; ldX = +d.ldX || 1; lpX = +d.lpX || 1; lifts = +d.lifts || 0; if (d.pid) { PID.I = +d.pid.I || 0; PID.man = +d.pid.man || 0; } X.act("am", { on: !auto }); X.act("ld", { on: ldX > 1 }); X.act("lp", { on: lpX > 1 }); },
  };
  return I;
};

/* ======================= flow — урсгалын контур, удирдах хавхлага ======================= */
ME.flow = (X) => {
  const RG = 50, QS = 60, DPS = 250, A0 = 9.52; // тэнцүү хувийн хүрээ R; хэмжүүрийн дээд хязгаар 60 м³/ц ↔ 250 мбар; CH₄-ийн онолын агаар 9.52 м³/м³
  const R = rng(5519), Hh = Hist(1500), gD = gate(6), gP = gate(5), gN = gate(20), sim = stepper(0.02);
  const FIC = makePID({ form: "PI", Kc: 0.5, Ti: 2, aw: "bc", man: 50 }), FF = makePID({ form: "PI", Kc: 0.6, Ti: 1.5, aw: "bc" }), FA = makePID({ form: "PI", Kc: 0.5, Ti: 4, aw: "bc" });
  const inh = (x, ch) => { x = clamp(x, 0, 1); if (ch === "eq") return x < 0.02 ? x / 0.02 * RG ** (0.02 - 1) : RG ** (x - 1); if (ch === "qo") return Math.sqrt(x); return x; };
  // суурилуулсан шинж: ΔP₀(Q) = 4 − 0.0004·Q² (насос) = Q²·(1/(f·Kvs)² + 1/Kl²);  Kl = Kvs·√(N/(1 − N))
  function hyd(x) {
    const kvs = +X.p.kvs, N = clamp(+X.p.auth, 0.05, 0.999), f = inh(x, X.p.char), Kl = kvs * Math.sqrt(N / (1 - N));
    if (f <= 1e-6) return { Q: 0, dPv: 4, dPl: 0, f };
    const S = 1 / (f * kvs) ** 2 + 1 / Kl ** 2, Q = Math.sqrt(4 / (S + 0.0004));
    return { Q, dPv: (Q / (f * kvs)) ** 2, dPl: (Q / Kl) ** 2, f };
  }
  let s = null, t = 0, auto = true, sp = 30, sw = null, ptsI = [], dem = 40, phase = [], diagR = null;
  function init() {
    t = 0; sw = null; ptsI = []; phase = []; diagR = null; auto = X.p.task !== "char"; sp = 30; dem = 40;
    s = { nz: 0, u: 50, us: 50, xs: 50, stuck: true, dir: 0, x: 0.5, Q: 0, Qf: 0, dp: 0, dpm: 0, pv: 0, mA: 4, F: 40, A: 40 * A0 * 1.15, uF: 40, uA: 40, lam: 1.15, spF: 40, spA: 40 };
    FIC.init(50); FIC.auto = auto; FF.init(40); FA.init(46); Hh.clear(); s.Q = s.Qf = hyd(0.5).Q;
    const ch = X.p.task === "char", lp = X.p.task === "loop", ra = X.p.task === "ratio";
    X.act("sweep", { disabled: !ch }); X.act("opp", { disabled: ra }); X.act("opm", { disabled: ra }); X.act("diag", { disabled: false, n: ch ? "Kv тооцох" : lp ? "Оношлох (OP–PV)" : "λ, O₂ үнэлэх" }); X.act("sp", { n: ra ? "Ачааллын үсрэлт 40 ⇄ 90 %" : "SP үсрэлт 30 ⇄ 40 м³/ц", disabled: ch }); X.act("am", { on: !auto, disabled: ra });
    if (ch) X.chartCfg({ x: "Хавхлагын байрлал x, %", y: "Q / Q₁₀₀", type: "both", xr: [0, 100], yr: [0, 1.05], series: [{ n: "Дотоод шинж f(x)", c: "#94a3b8" }, { n: "Суурилуулсан (онол)", c: "#2563eb" }, { n: "Хэмжсэн", c: "#e11d48" }] });
    else if (lp) X.chartCfg({ x: "t, с", y: "%", type: "line", xr: undefined, yr: [0, 100], series: [{ n: "SP", c: "#1d4ed8" }, { n: "PV урсгал", c: "#111827" }, { n: "OP", c: "#16a34a" }, { n: "Штокийн байрлал", c: "#d97706" }] });
    else X.chartCfg({ x: "t, с", y: "% / λ×50", type: "line", xr: undefined, yr: [0, 110], series: [{ n: "Ачаалал D", c: "#1d4ed8" }, { n: "Түлш F, %", c: "#dc2626" }, { n: "Агаар/(λ·A₀), %", c: "#0891b2" }, { n: "λ × 50", c: "#16a34a" }] });
    plotChar();
  }
  // Choudhury-ийн stiction загвар: S — үхэл+наалдах бүс, J — үсрэлт (slip-jump), % шток
  function stict(u) {
    const S = +X.p.stS, J = Math.min(+X.p.stJ, S), du = u - s.u, d = Math.sign(du); s.u = u;
    if (S <= 0.01) { s.stuck = false; return u; }
    if (s.stuck) { if (Math.abs(u - s.us) > S) { s.stuck = false; s.dir = Math.sign(u - s.us); s.xs = u - s.dir * (S - J) / 2; } return s.xs; }
    if (d !== 0 && d !== s.dir) { s.stuck = true; s.us = u - du; return s.xs; }
    s.xs = u - s.dir * (S - J) / 2; return s.xs;
  }
  const meas = (Q) => { const dp = DPS * (Q / QS) ** 2, mA = clamp(4 + 16 * dp / DPS, 3.8, 20.5); return { dp, mA }; };
  const flowOf = (mA) => { const fr = clamp((mA - 4) / 16, 0, 1.03); if (X.p.sqrt) { const q = QS * Math.sqrt(fr); return q < QS * 0.06 ? 0 : q; } return QS * fr; };
  function stepOnce(h) {
    const task = X.p.task;
    if (task === "ratio") {
      // давхар хязгаарлалт: түлшний SP ≤ хэмжсэн агаар/(λA₀); агаарын SP ≥ λA₀·max(D, F)
      const lam = +X.p.lam, aEq = s.A / (lam * A0);
      s.spF = X.p.cross ? Math.min(dem, aEq + 1) : dem; s.spA = X.p.cross ? Math.max(dem, s.F) : s.F;
      s.uF = FF.step(s.spF, s.F, h); s.uA = FA.step(s.spA, aEq, h);
      s.F = lag(s.F, s.uF, 0.6, h); const Aeq = lag(aEq, s.uA, 3.0, h); s.A = Aeq * lam * A0; // сэнс + хаалт удаан (τ = 3 с)
      s.lam = s.F > 0.5 ? s.A / (s.F * A0) : 2; t += h; return;
    }
    const pv = (s.pv / QS) * 100; FIC.auto = auto;
    const u = task === "char" ? FIC.man : FIC.step(sp / QS * 100, pv, h); FIC.op = u;
    const xs = stict(u); s.x = lag(s.x, clamp(xs / 100, 0, 1), 0.3, h);
    const H = hyd(s.x); s.Q = H.Q; s.dPv = H.dPv; s.dPl = H.dPl; s.Qf = lag(s.Qf, s.Q, 0.25, h);
    const m = meas(s.Qf); s.dp = m.dp; s.dpm = lag(s.dpm, m.dp, 0.2, h); s.mA = clamp(4 + 16 * (s.dpm + s.nz * DPS) / DPS, 3.8, 20.5); s.pv = flowOf(s.mA);
    t += h;
  }
  function plotChar() {
    if (X.p.task !== "char") return; const a = [], b = [];
    const q100 = hyd(1).Q; for (let i = 0; i <= 50; i++) { const x = i / 50; a.push([x * 100, inh(x, X.p.char)]); b.push([x * 100, hyd(x).Q / q100]); }
    X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, ptsI.map((p) => [p.x, p.q]));
  }
  /* ---- 3D ---- */
  const Y = 1.0, Z = -1.0, ZB = -2.6;
  const tk = tank3D(X, 0.75, 2.4, { liq: "#38bdf8" }); X.add(tk.g, -6.9, 0, -1.8); tk.set(0.7); X.tag(tk.g, "Хуримтлуур сав (ус)");
  const pump = new T.Group(); X.add(pump, -5.4, 0, Z);
  pump.add(X.box(1.4, 0.2, 0.7, "#334155")); const vol = X.cyl(0.38, 0.38, 0.3, "#2563eb", { m: 0.3 }); vol.rotation.x = Math.PI / 2; vol.position.set(0.35, Y, -0.15); pump.add(vol);
  const mot = X.cyl(0.28, 0.28, 0.8, "#1e3a8a", { m: 0.4 }); mot.rotation.z = Math.PI / 2; mot.position.set(0.15, Y - 0.15, 0); pump.add(mot);
  const fan = X.box(0.04, 0.4, 0.06, "#e5e7eb"); fan.position.set(-0.75, Y - 0.15, 0); pump.add(fan);
  X.tag(pump, "Төвөөс зугтах насос: H₀ ≈ 40 м (4 бар), Q_ном = 40 м³/ц");
  pipe(X, [[-6.9, 0.35, -1.8 + 0.75], [-6.9, 0.35, Z], [-5.05, 0.35, Z], [-5.05, Y, Z]], 0.09, "#64748b");
  pipe(X, [[-5.05, Y, Z], [1.6, Y, Z], [1.6, Y, ZB], [-6.9, Y, ZB], [-6.9, 2.4, ZB], [-6.9, 2.4, -1.8]], 0.09, "#64748b");
  const fW = pulses(X, [[-5.05, Y, Z], [1.6, Y, Z], [1.6, Y, ZB], [-6.9, Y, ZB], [-6.9, 2.4, ZB]], 22, 0.06, "#7dd3fc");
  const orf = new T.Group(); X.add(orf, -3.2, Y, Z);
  [-0.07, 0.07].forEach((dx) => { const fl = X.cyl(0.24, 0.24, 0.06, "#475569", { m: 0.5 }); fl.rotation.z = Math.PI / 2; fl.position.x = dx + 0.03; orf.add(fl); });
  const plate = X.box(0.02, 0.62, 0.08, "#e5e7eb", { m: 0.8 }); plate.position.y = -0.31; orf.add(plate);
  X.tag(orf, "Диафрагм (ISO 5167, β = 0.6, фланцын сонголт): ΔP = k·Q² — 60 м³/ц ↔ 250 мбар");
  const dpt = xmtr(X, { c: "#7c3aed" }); X.add(dpt.g, -3.2, Y + 0.45, Z + 0.55); X.tag(dpt.g, "FT-401 дифманометр 0–250 мбар → 4–20 мА (√ гаргалт сонголттой)");
  [-0.12, 0.12].forEach((dx) => pipe(X, [[-3.2 + dx, Y + 0.1, Z], [-3.2 + dx, Y + 0.3, Z + 0.3], [-3.2 + dx * 0.5, Y + 0.45, Z + 0.5]], 0.02, "#0f172a"));
  const vlv = ctlValve(X, { s: 1.0 }); X.add(vlv.g, -1.0, Y, Z); X.tag(vlv.g, "FV-401 удирдах хавхлага + позиционер: дотоод шинж, Kvs, stiction");
  const hxb = X.rbox(1.2, 1.0, 0.8, 0.05, "#94a3b8", { r: 0.5 }); X.add(hxb, 0.6, 0.5, Z); X.tag(hxb, "Хэрэглэгч (дулаан солилцуур) — шугамын эсэргүүцэл ΔP_l = (Q/K_l)²");
  // шатаагчийн харьцааны станц
  const BX = 4.4, BZ = -1.9;
  const fur = X.rbox(2.2, 2.6, 1.6, 0.05, own(X, "#7f1d1d", { op: 0.5, r: 0.6 })); X.add(fur, BX + 1.6, 0, BZ); X.tag(fur, "Зуухны фронт (галын хайрцаг)");
  const brn = X.cyl(0.42, 0.42, 0.9, "#9ca3af", { m: 0.5 }); brn.rotation.z = -Math.PI / 2; X.add(brn, BX - 0.4, 1.4, BZ); X.tag(brn, "Хийн шатаагч 5 МВт: F_max = 500 м³/ц, агаар A_max ≈ 6000 м³/ц");
  const flM = own(X, "#60a5fa", { e: "#60a5fa", ei: 1.4, op: 0.75 }), flame = new T.Mesh(new T.ConeGeometry(0.32, 1.1, 16, 1, true), flM); flame.rotation.z = -Math.PI / 2; X.add(flame, BX + 1.1, 1.4, BZ);
  const duct = X.box(0.6, 0.6, 2.4, "#94a3b8", { m: 0.5 }); X.add(duct, BX - 1.0, 1.1, BZ + 1.2); X.tag(duct, "Агаарын суваг: үлээгч сэнс + хаалт (τ ≈ 3 с), FT-412");
  const dmp = X.box(0.04, 0.5, 0.5, "#1f2937"); X.add(dmp, BX - 1.0, 1.15, BZ + 1.5);
  const fanH = X.cyl(0.55, 0.55, 0.4, "#475569", { m: 0.4 }); fanH.rotation.x = Math.PI / 2; X.add(fanH, BX - 1.0, 1.4, BZ + 2.4);
  const gl = pipe(X, [[BX - 3.0, 2.3, BZ], [BX - 0.9, 2.3, BZ], [BX - 0.9, 1.4, BZ]], 0.06, "#facc15"); const gv = ctlValve(X, { s: 0.6, act: "#ca8a04" }); X.add(gv.g, BX - 2.2, 2.3, BZ);
  X.tag(gv.g, "FV-411 хийн хавхлага (хурдан, τ ≈ 0.6 с), FT-411 хийн тоолуур");
  const fG = pulses(X, [[BX - 3.0, 2.3, BZ], [BX - 0.9, 2.3, BZ], [BX - 0.9, 1.4, BZ]], 10, 0.045, "#fde047");
  const cs = board(X, 5.6, 2.9, { px: 1100, y: 3.0, bg: "#d9dde2" }); X.add(cs.g, 0.0, 0, -3.25); const scr = cs.scr; X.tag(cs.g, "DCS станц: FIC faceplate, шинжийн график, OP–PV фазын диаграмм");
  const lbV = X.label("", [-1.0, Y + 1.6, Z]), lbF = X.label("", [-3.2, Y + 1.1, Z + 0.55]), lbB = X.label("", [BX + 0.6, 3.0, BZ]);
  /* ---- HMI ---- */
  function drawHMI() { scr.set((c, W, H) => {
    const task = X.p.task; c.fillStyle = "#334155"; c.fillRect(0, 0, W, 40);
    txt(c, task === "char" ? "Хавхлагын шинж ба Kv сонголт" : task === "loop" ? "FIC-401 · Урсгалын контур" : "FIC-411/412 · Түлш/агаарын харьцаа", 14, 20, { f: F(20, 800), c: "#f8fafc" }); txt(c, `t = ${nf(t, 0)} с`, W - 14, 20, { f: FM(18), c: "#cbd5e1", a: "right" });
    if (task === "char") {
      const q100 = hyd(1).Q, S = ["lin", "eq", "qo"].map((ch, i) => ({ pts: Array.from({ length: 41 }, (_, j) => [j * 2.5, inh(j / 40, ch)]), c: ["#94a3b8", "#cbd5e1", "#a8a29e"][i], w: 2, dash: [6, 5] }));
      S.push({ pts: Array.from({ length: 41 }, (_, j) => [j * 2.5, hyd(j / 40).Q / q100]), c: "#2563eb", w: 3.5 }, { pts: ptsI.map((p) => [p.x, p.q]), c: "#e11d48", dots: 6, line: false });
      gplot(c, 10, 48, W * 0.6, H - 56, S, { xr: [0, 100], yr: [0, 1.05], xl: "x, %", yl: "Q/Q₁₀₀", fs: 16, bg: "#f8fafc", lines: [{ x: s.x * 100, n: "x", c: "#16a34a" }] });
      const H1 = hyd(s.x), kvReq = 40 / Math.sqrt(Math.max(1e-3, (() => { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (hyd(m).Q < 40) lo = m; else hi = m; } return hyd((lo + hi) / 2).dPv; })()));
      const x40 = (() => { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (hyd(m).Q < 40) lo = m; else hi = m; } return hyd(1).Q >= 40 ? (lo + hi) / 2 : NaN; })();
      const gain = (hyd(Math.min(1, s.x + 0.02)).Q - hyd(Math.max(0, s.x - 0.02)).Q) / 4 * 100 / QS;
      const x0 = W * 0.63; let y = 74; const ln = (k, v, cc) => { txt(c, k, x0, y, { f: F(16, 700), c: "#475569" }); txt(c, v, W - 14, y + 22, { f: FM(19), a: "right", c: cc || "#0f172a" }); y += 52; };
      ln("Шинж / Kvs", `${{ lin: "шугаман", eq: "тэнцүү %", qo: "хурдан нээгдэх" }[X.p.char]} · ${X.p.kvs}`); ln("Хавхлагын эрх N", nf(+X.p.auth, 2), +X.p.auth < 0.25 ? "#dc2626" : null);
      ln("Q (одоо) / ΔP_v", `${nf(H1.Q, 1)} м³/ц · ${nf(H1.dPv, 2)} бар`); ln("Kv (одоо) = Q/√ΔP", nf(H1.Q / Math.sqrt(Math.max(1e-4, H1.dPv)), 1));
      ln("Q=40 м³/ц үеийн x", Number.isFinite(x40) ? nf(x40 * 100, 0) + " %" : "хүрэхгүй!", !Number.isFinite(x40) || x40 > 0.9 || x40 < 0.3 ? "#dc2626" : "#15803d");
      ln("Kv шаардлага / Kvs", `${nf(kvReq, 1)} / ${X.p.kvs}`); ln("Ашиг dQ/dx (суурил.)", `${nf(gain, 2)} %/%`); return;
    }
    if (task === "loop") {
      face(c, 10, 48, 200, H - 56, { tag: "FIC-401", desc: `PI Kc ${FIC.Kc} Ti ${FIC.Ti} с`, unit: "м³/ц", lo: 0, hi: QS, pv: s.pv, sp, op: FIC.op, mode: auto ? "AUTO" : "MAN", dec: 1, flag: +X.p.stS > 0.5 ? "STK?" : null, flagC: "#b45309" });
      trend(c, 218, 46, W * 0.56, H - 52, Hh, { win: 60, leg: ["SP","PV"], leg2: ["OP","шток x"], top: [[0, "#1d4ed8", [8, 5], 2], [1, "#111827"]], bot: [[2, "#16a34a"], [3, "#d97706", [5, 4], 2]], yl: "Q, м³/ц", yr: [0, 60], xl: "t, с", fs: 14, split: 0.55, yl2: "OP, x %" });
      const px = 218 + W * 0.56 + 8, pw = W - px - 8, ph = phase.slice(-150);
      gplot(c, px, 46, pw, H - 52, [{ pts: ph, c: "#7c3aed", w: 2 }], { fs: 14, xl: "OP, %", yl: "PV, м³/ц", bg: "#f8fafc" });
      if (diagR) txt(c, diagR.short, px + pw / 2, 64, { f: F(14, 800), c: diagR.st ? "#dc2626" : "#15803d", a: "center", halo: "#f8fafc" });
      return;
    }
    const lam = s.lam, o2 = clamp(20.9 * (lam - 1) / lam, 0, 21), co = co_(lam);
    face(c, 10, 48, 180, H - 56, { tag: "FIC-411", desc: "Түлш (хий)", unit: "%", lo: 0, hi: 100, pv: s.F, sp: s.spF, op: s.uF, mode: X.p.cross ? "CAS" : "AUTO", dec: 1 });
    face(c, 198, 48, 180, H - 56, { tag: "FIC-412", desc: `Агаар, λ = ${X.p.lam}`, unit: "%", lo: 0, hi: 100, pv: s.A / (+X.p.lam * A0), sp: s.spA, op: s.uA, mode: "CAS", dec: 1, alm: lam < 1.0, flag: lam < 1 ? "λ<1" : null });
    trend(c, 386, 46, W - 394, H * 0.62, Hh, { win: 40, leg: ["D ачаалал","Түлш","Агаар/λA₀"], leg2: ["λ"], top: [[0, "#1d4ed8", [8, 5], 2], [1, "#dc2626"], [2, "#0891b2"]], bot: [[3, "#16a34a"]], yl: "%", yr: [0, 105], xl: "t, с", fs: 14, yl2: "λ", yr2: [0.6, 1.8], lines2: [{ y: 1, c: "#dc2626" }] });
    const by = 46 + H * 0.62 + 6; rr(c, 392, by, W - 402, H - by - 8, 8); c.fillStyle = "#eef1f4"; c.fill();
    [["λ", nf(lam, 3)], ["O₂ (хуурай)", nf(o2, 1) + " %"], ["CO", nf(co, 0) + " ppm"], ["Минимум λ", nf(s.lmin ?? lam, 3)]].forEach(([k, v], i) => { const xx = 404 + i * (W - 420) / 4; txt(c, k, xx, by + 22, { f: F(14, 700), c: "#475569" }); txt(c, v, xx, by + 46, { f: FM(19), c: k === "CO" && co > 400 ? "#dc2626" : "#0f172a" }); });
  }); }
  const co_ = (lam) => lam >= 1.05 ? 20 + 30 * (lam - 1.05) : 20 + 9000 * (1.05 - lam) ** 1.3;
  /* ---- үйлдлүүд ---- */
  function diagnose() {
    const task = X.p.task;
    if (task === "char") {
      const H1 = hyd(s.x); X.row(["Kv", nf(s.x * 100, 0), nf(H1.f, 3), nf(H1.Q, 2), nf(H1.dPv, 3), nf(H1.Q / Math.sqrt(Math.max(1e-4, H1.dPv)), 2), `Kvs ${X.p.kvs}, N ${X.p.auth}`]);
      X.result(`Kv = Q·√(ρ/ρ₀/ΔP) = ${nf(H1.Q, 1)}·√(1/${nf(H1.dPv, 2)}) = <b>${nf(H1.Q / Math.sqrt(Math.max(1e-4, H1.dPv)), 1)}</b> м³/ц (x = ${nf(s.x * 100, 0)} %). Kvs-ийг Kv_max·1.25–1.3-аар сонгож, ажлын урсгалд x ≈ 60–80 % байх; хавхлагын эрх N ≥ 0.3 (бага бол тэнцүү хувийн шинжээр нөхнө).`); X.step(3); return;
    }
    if (task === "ratio") { X.row(["Харьцаа", X.p.cross ? "cross-limit" : "энгийн", nf(+X.p.lam, 2), nf(s.lmin ?? s.lam, 3), nf(co_(s.lmin ?? s.lam), 0), nf(clamp(20.9 * (s.lam - 1) / s.lam, 0, 21), 1), "ачааллын үсрэлтийн дараа"]); X.step(6); s.lmin = s.lam;
      const rows = X.rows.filter((r) => r[0] === "Харьцаа"), a = rows.find((r) => r[1] === "энгийн"), b = rows.find((r) => r[1] === "cross-limit");
      if (a && b) X.result(`Ачаалал өсөхөд энгийн харьцааны үед λ_min = <b>${a[3]}</b> (CO ${a[4]} ppm) — агаар удаан тул түр «агаар дутуу» шаталт; давхар хязгаарлалттай λ_min = <b>${b[3]}</b>: түлш агаарыг хүлээж, бууралтад агаар түлшийг хүлээнэ (NFPA 85 шаардлага).`); return; }
    const pts = Hh.ser(2, t - 40), pv = Hh.ser(1, t - 40); if (pts.length < 20) { X.note("40 с-ийн тренд хэрэгтэй", true); return; }
    const ext = (a) => a.reduce((m, p) => [Math.min(m[0], p[1]), Math.max(m[1], p[1])], [1e9, -1e9]), eo = ext(pts), ep = ext(pv), opPP = eo[1] - eo[0], pvPP = ep[1] - ep[0];
    let cr = 0, side = 0; for (const p of pv) { const s2 = p[1] > sp + 0.3 ? 1 : p[1] < sp - 0.3 ? -1 : 0; if (s2 && s2 !== side) { if (side) cr++; side = s2; } }
    const per = cr > 1 ? 2 * 40 / cr : NaN, st = pvPP > 1.2 && opPP > 0.8;
    diagR = { st, short: st ? `Stiction: S ≈ ${nf(opPP, 1)} %` : "Хэвийн (хэлбэлзэлгүй)" };
    X.row(["Оношлогоо", nf(+X.p.stS, 1), nf(+X.p.stJ, 1), nf(opPP, 2), nf(pvPP, 2), Number.isFinite(per) ? nf(per, 1) : "—", st ? "stiction-ий хэлбэлзэл" : "хэвийн"]);
    X.result(st ? `Тогтмол хэлбэлзэл: OP p-p = <b>${nf(opPP, 1)} %</b> (≈ S + …), PV p-p = ${nf(pvPP, 1)} м³/ц, үе ≈ ${nf(per, 1)} с. OP — хөрөө (интеграл налуу), PV — тэгш өнцөгт хэлбэр, OP–PV диаграмм «параллелограмм» — хавхлагын гацалтын шинж. Шийдэл: хавхлагын засвар (сальник, шток), түр — Kc/Ti-г багасгах эсвэл «knocker».` : "Контур хэлбэлзэлгүй. S-г 3–5 % болгож дахин оношил; гар горимд OP-г ±1 %-иар өөрчилж үхэл бүсийг хэмж.");
    X.step(5);
  }
  function sweepStep() { if (!sw) return; if (t < sw.next) return; const H1 = hyd(s.x), q100 = hyd(1).Q; ptsI.push({ x: Math.round(s.x * 100), q: H1.Q / q100 }); X.row(["Шинж", Math.round(s.x * 100), nf(H1.f, 3), nf(H1.Q, 2), nf(H1.dPv, 3), nf(H1.Q / Math.sqrt(Math.max(1e-4, H1.dPv)), 2), `${X.p.char}, N ${X.p.auth}`]);
    plotChar(); sw.x += 10; if (sw.x > 100) { sw = null; X.step(2); X.note("Шинж авч дууслаа — суурилуулсан шинжийг дотоод шинжтэй харьцуул"); return; } FIC.man = sw.x; sw.next = t + 1.2; }
  const I = {
    title: "Урсгалын автомат удирдлага: удирдах хавхлагын шинж, Kv сонголт, диафрагмын урсгал хэмжүүр, stiction, түлш/агаарын харьцаа",
    goal: "Удирдах хавхлагын <b>дотоод (шугаман, тэнцүү хувь, хурдан нээгдэх)</b> ба <b>суурилуулсан шинж</b>-ийг хавхлагын эрхээс хамааруулан хэмжиж <b>Kv</b>-г тооцоолон хавхлага сонгох; <b>диафрагм + дифманометр</b>-ийн √ΔP хамаарал, квадрат язгуур гаргалтын ач холбогдлыг тодорхойлох; <b>хавхлагын гацалт (stiction)</b>-аас үүсэх хэлбэлзлийг OP–PV диаграммаар оношлох; шатаагчийн <b>түлш/агаарын харьцааны</b> удирдлагыг энгийн ба давхар хязгаарлалттай (cross-limiting) харьцуулах.",
    kit: ["Насосны стенд, хуримтлуур сав", "Удирдах хавхлага DN50 (сольж болох трим: шугаман, тэнцүү %, хурдан нээгдэх), позиционер", "Диафрагм β = 0.6 + дифманометр 0–250 мбар (HART)", "Урсгалын контроллер (DCS)", "Хийн шатаагчийн харьцааны станц (FT-411, FT-412, сэнс, хаалт)", "Утааны хийн шинжүүр (O₂, CO)"],
    theory: "<p><b>Хавхлага:</b> Q = Kv·f(x)·√(ΔP/(ρ/ρ₀)) [м³/ц, бар]. Дотоод шинж: шугаман f = x; тэнцүү хувь f = R<sup>x−1</sup> (R = 50 — хүрээ); хурдан нээгдэх f ≈ √x. <b>Kv тооцоо:</b> Kv = Q·√(ρ/1000/ΔP); Kvs ≈ 1.25–1.3·Kv<sub>max</sub> (стандарт эгнээ 16, 25, 40, 63, 100).</p>" +
      "<p><b>Хавхлагын эрх</b> N = ΔP<sub>v,100</sub>/(ΔP<sub>v,100</sub> + ΔP<sub>шугам</sub>). Суурилуулсан шинж: Q/Q₁₀₀ = 1/√(N + (1 − N)… ) — N бага бол шугаман хавхлага «хурдан нээгдэх» мэт, тэнцүү хувьтай хавхлага шугаман болж ашиг тогтворжино.</p>" +
      "<p><b>Диафрагм (ISO 5167):</b> Q = C·ε·(πd²/4)·√(2ΔP/ρ)/√(1 − β⁴) → Q ∝ √ΔP. 4–20 мА нь ΔP-д пропорциональ тул √ гаргалт заавал (эсвэл DCS-д); 10:1-ээс доош нарийвчлал муудна — бага урсгалд таслах (low-flow cutoff).</p>" +
      "<p><b>Stiction</b> (Choudhury): S — үхэл ба наалдах бүс, J — үсрэх хэмжээ. PI контурт OP хөрөө, PV тэгш өнцөгт хэлбэлзэл, OP–PV — параллелограмм. <b>Харьцааны удирдлага:</b> SP<sub>агаар</sub> = λ·A₀·F<sub>түлш</sub>, A₀(CH₄) = 9.52 м³/м³; давхар хязгаарлалт (cross-limiting): өсөхөд агаар түрүүлж, буурахад түлш түрүүлнэ. O₂ ≈ 20.9·(λ − 1)/λ.</p>",
    safety: "Насосыг хаалттай хавхлагад удаан ажиллуулахгүй (хэт халалт); дифманометрийн импульсийн хоолойд вентилийн блокийг (3 вентиль) зөв дарааллаар — тэнцүүлэх вентиль эхэлж; хийн шугамд алдагдлын шалгалт, агаар дутуу шаталтаас CO, дэлбэрэлтийн аюул.",
    steps: ["Насосны стендийг асааж хавхлагын шинж, Kvs, эрхийг сонгоно", "«Шинж авах»: x-ийг 0→100 % хувьсгаж суурилуулсан шинжийг бүртгэнэ", "Шинж ба хавхлагын эрхийн нөлөөг харьцуулна (N = 1 ба 0.2)", "Kv-г тооцоолж хавхлагын хэмжээг сонгоно (Q = 40 м³/ц-д x ≈ 60–80 %)", "√ гаргалтыг унтрааж урсгалын заалтын алдааг тодорхойлно", "Урсгалын контурт stiction оруулж OP–PV диаграммаар оношилно", "Харьцааны удирдлагад ачааллын үсрэлт өгч энгийн ба cross-limiting-ийг харьцуулна"],
    params: [
      { k: "task", n: "Даалгавар", opts: [["char", "Хавхлагын шинж ба Kv"], ["loop", "Урсгалын контур, stiction"], ["ratio", "Түлш/агаарын харьцаа"]], v: "char" },
      { k: "char", n: "Хавхлагын дотоод шинж", opts: [["lin", "Шугаман"], ["eq", "Тэнцүү хувь (R = 50)"], ["qo", "Хурдан нээгдэх"]], v: "eq" },
      { k: "kvs", n: "Kvs", opts: [["16", "16"], ["25", "25"], ["40", "40"], ["63", "63"], ["100", "100"]], v: "40" },
      { k: "auth", n: "Хавхлагын эрх N", min: 0.1, max: 1, step: 0.05, v: 0.3 },
      { k: "sqrt", n: "√ΔP гаргалт (дифманометрт)", bool: true, v: true },
      { k: "stS", n: "Stiction S (үхэл+наалдах)", u: "%", min: 0, max: 8, step: 0.1, v: 0 },
      { k: "stJ", n: "Үсрэлт J (slip-jump)", u: "%", min: 0, max: 5, step: 0.1, v: 0 },
      { k: "lam", n: "Агаарын илүүдэл λ", min: 1.0, max: 1.5, step: 0.01, v: 1.15 },
      { k: "cross", n: "Давхар хязгаарлалт (cross-limiting)", bool: true, v: false },
    ],
    actions: [{ k: "sweep", n: "Шинж авах (x 0→100 %)", icon: "play", pri: true }, { k: "sp", n: "SP үсрэлт 30 ⇄ 40 м³/ц", icon: "bolt" }, { k: "am", n: "Авто ⇄ Гар", icon: "shuffle" }, { k: "opp", n: "Гар: OP +1 %", icon: "plus" }, { k: "opm", n: "Гар: OP −1 %", icon: "minus" }, { k: "diag", n: "Оношлох / тооцох", icon: "check" }],
    chart: { x: "Хавхлагын байрлал x, %", y: "Q / Q₁₀₀", type: "both", series: [{ n: "Дотоод шинж f(x)" }, { n: "Суурилуулсан (онол)" }, { n: "Хэмжсэн" }] },
    cols: ["Хэмжилт", "x / S, %", "f(x) / J", "Q, м³/ц / OP p-p", "ΔP_v, бар / PV p-p", "Kv / үе, с", "Тайлбар"],
    view: { pos: [0, 8.2, 15.6], target: [-0.2, 2.5, -1.0] },
    reset() { X.plotClear(); X.result(null); init(); },
    onParam(k, v) {
      if (k === "task") { X.clearRows(); init(); X.step(v === "char" ? 0 : v === "loop" ? 5 : 6); return; }
      if (k === "char" || k === "kvs" || k === "auth") { plotChar(); X.step(2); }
      if (k === "sqrt") { X.step(4); if (!v) X.note("√ гаргалтгүй: 4–20 мА ∝ ΔP ∝ Q² — урсгалын заалт бага урсгалд хэт бага, ашиг хувьсана", true); }
      if (k === "stS" || k === "stJ") { s.stuck = true; s.us = s.u; X.step(5); }
      if (k === "cross" || k === "lam") { s.lmin = s.lam; }
    },
    onAction(k, down) {
      if (down === false) return; const task = X.p.task;
      if (k === "sweep") { if (task !== "char") return; ptsI = []; FIC.man = 0; sw = { x: 0, next: t + 1.2 }; X.note("Хавхлагыг 10 %-ийн алхмаар нээж Q-г бүртгэнэ"); X.step(1); }
      else if (k === "sp") { if (task === "ratio") { dem = dem < 60 ? 90 : 40; s.lmin = s.lam; X.note(`Галлагааны ачаалал D = ${dem} %`); } else { sp = sp < 35 ? 40 : 30; } }
      else if (k === "am") { auto = !auto; if (!auto) FIC.man = FIC.op; X.act("am", { on: !auto }); X.note(auto ? "AUTO" : "MAN — OP ±1 %-иар stiction-ийн үхэл бүсийг хэмж"); }
      else if (k === "opp" || k === "opm") { if (task === "loop" && auto) { auto = false; X.act("am", { on: true }); } FIC.man = clamp(Math.round((FIC.man + (k === "opp" ? 1 : -1)) * 10) / 10, 0, 100); X.note(`OP = ${nf(FIC.man, 1)} %`); }
      else if (k === "diag") diagnose();
    },
    tick(dt) {
      if (gN(dt)) s.nz = R.g() * 0.0015;
      sim(dt, 1, stepOnce); sweepStep();
      if (X.p.task === "ratio") s.lmin = Math.min(s.lmin ?? s.lam, s.lam);
      if (gP(dt)) {
        if (X.p.task === "loop") { Hh.push(t, sp, s.pv, FIC.op, s.x * 100); phase.push([FIC.op, s.pv]); if (phase.length > 600) phase.splice(0, 100); const t0 = t - 60; X.plotSet(0, Hh.ser(0, t0).map((p) => [p[0], p[1] / QS * 100])); X.plotSet(1, Hh.ser(1, t0).map((p) => [p[0], p[1] / QS * 100])); X.plotSet(2, Hh.ser(2, t0)); X.plotSet(3, Hh.ser(3, t0)); }
        else if (X.p.task === "ratio") { Hh.push(t, dem, s.F, s.A / (+X.p.lam * A0), s.lam); const t0 = t - 40; X.plotSet(0, Hh.ser(0, t0)); X.plotSet(1, Hh.ser(1, t0)); X.plotSet(2, Hh.ser(2, t0)); X.plotSet(3, Hh.ser(3, t0).map((p) => [p[0], p[1] * 50])); }
      }
      if (gD(dt)) {
        drawHMI(); vlv.set(s.x); const ra = X.p.task === "ratio";
        gv.set(s.F / 100); dmp.rotation.y = (1 - clamp(s.A / (+X.p.lam * A0) / 100, 0, 1)) * 1.4;
        const lam = s.lam, on = ra && s.F > 1; flame.visible = on; flame.scale.set(0.5 + s.F / 100, 0.6 + s.F / 120, 0.5 + s.F / 100);
        flM.emissive.copy(X.col(lam < 1 ? "#f97316" : lam < 1.05 ? "#fbbf24" : "#60a5fa")); flM.color.copy(flM.emissive);
      }
      fW.set(X.p.task !== "ratio" && s.Q > 0.5, 0.5 + s.Q / 15); fW.tick(dt); fG.set(X.p.task === "ratio" && s.F > 1, 1 + s.F / 30); fG.tick(dt); fan.rotation.x += dt * 30; fanH.rotation.z += dt * (X.p.task === "ratio" ? 8 : 0);
      setL(lbV, X.p.task === "ratio" ? "" : `x = ${nf(s.x * 100, 1)} % · Q = ${nf(s.Q, 1)} м³/ц`); setL(lbF, X.p.task === "ratio" ? "" : `ΔP ${nf(s.dp, 0)} мбар · ${nf(s.mA, 2)} мА`); setL(lbB, X.p.task === "ratio" ? `λ = ${nf(s.lam, 2)} · O₂ ${nf(clamp(20.9 * (s.lam - 1) / s.lam, 0, 21), 1)} %` : "");
    },
    read() {
      if (X.p.task === "ratio") return [["Ачаалал D", dem, "%"], ["Түлш F (SP / PV)", `${nf(s.spF, 1)} / ${nf(s.F, 1)}`, "%"], ["Түлш", nf(s.F * 5, 0), "м³/ц"], ["Агаар", nf(s.A * 5, 0), "м³/ц"], ["λ", nf(s.lam, 3)], ["λ минимум", nf(s.lmin ?? s.lam, 3)], ["O₂ (хуурай)", nf(clamp(20.9 * (s.lam - 1) / s.lam, 0, 21), 2), "%"], ["CO", nf(co_(s.lam), 0), "ppm"], ["Горим", X.p.cross ? "давхар хязгаарлалт" : "энгийн харьцаа"]];
      const H1 = hyd(s.x);
      return [["SP / PV", `${nf(sp, 1)} / ${nf(s.pv, 2)}`, "м³/ц"], ["Бодит Q", nf(s.Q, 2), "м³/ц"], ["OP / шток x", `${nf(FIC.op, 1)} / ${nf(s.x * 100, 1)}`, "%"], ["ΔP_v / ΔP_шугам", `${nf(H1.dPv, 2)} / ${nf(H1.dPl, 2)}`, "бар"], ["Kv (одоо)", nf(s.Q / Math.sqrt(Math.max(1e-4, H1.dPv)), 2), "м³/ц"],
        ["Диафрагм ΔP", nf(s.dp, 1), "мбар"], ["FT-401 гаралт", nf(s.mA, 3), "мА"], ["Заалтын алдаа", nf(s.pv - s.Q, 2), "м³/ц"], ["Хавхлага наалдсан", +X.p.stS > 0.01 ? (s.stuck ? "тийм" : "хөдөлж байна") : "—"], ["Горим", auto && X.p.task === "loop" ? "AUTO" : "MAN"]];
    },
    busy: () => true,
    snap: () => ({ s, t, sp, auto, dem, ptsI }),
    load(d) { if (!d || !d.s) return; s = Object.assign({}, s, d.s); t = +d.t || 0; sp = +d.sp || 30; auto = !!d.auto; dem = +d.dem || 40; ptsI = Array.isArray(d.ptsI) ? d.ptsI.map((p) => ({ x: +p.x || 0, q: +p.q || 0 })) : []; plotChar(); },
  };
  return I;
};

/* ======================= level — түвшний контур, бөмбөрийн гурван элементийн удирдлага ======================= */
ME.level = (X) => {
  const A = 1.0, HM = 2.0, QM = 15 / 3600, WFM = 80, LTR = 250;
  const R = rng(6607), Hh = Hist(1500), PF = Perf(), gD = gate(6), gP = gate(3), gN = gate(6);
  const LIC = makePID({ form: "PI", Kc: 2, Ti: 200, aw: "bc", man: 50 }), FIC = makePID({ form: "PI", Kc: 0.4, Ti: 3, aw: "bc" });
  let s = null, t = 0, auto = true, dist = false, trip = false, sim = stepper(0.2), nz = 0, base = [];
  const task = () => X.p.task, isDrum = () => X.p.task === "drum";
  const spd = () => isDrum() ? 2 : 20;
  function init() {
    t = 0; dist = false; trip = false; auto = true; base = []; sim = stepper(isDrum() ? 0.1 : 0.5);
    s = { h1: 1.0, h2: 1.0, x: 0.5, xo: 0.5, Qin: 0, Qo: 0, Q12: 0, L: 0, Lw: 0, Ws: 50, Wsf: 50, Wf: 50, Wff: 50, pv: 50, u: 50, spF: 50 };
    if (task() === "two") { s.h1 = 1.35; s.h2 = 1.0; }
    LIC.init(isDrum() ? 50 : task() === "one_p" ? 53 : 50); LIC.auto = true; FIC.init(62.5); applyTune(); Hh.clear(); PF.on = false;
    X.act("am", { on: false }); X.act("ld", { on: false });
    X.chartCfg(isDrum() ? { y: "L, мм / W, т/ц", yr: [-300, 300], series: [{ n: "L бөмбөр, мм", c: "#111827" }, { n: "W уур − 50, т/ц", c: "#dc2626" }, { n: "W тэжээл − 50, т/ц", c: "#2563eb" }] }
      : { y: "%", yr: [0, 100], series: [{ n: "SP", c: "#1d4ed8" }, { n: "Түвшин h, %", c: "#111827" }, { n: "Q орох, %", c: "#16a34a" }, { n: "Q гарах, %", c: "#d97706" }] });
  }
  function applyTune() { LIC.form = X.p.form; LIC.Kc = +X.p.Kc; LIC.Ti = +X.p.Ti; LIC.act = task() === "avg" ? "dir" : "rev"; }
  // сав: A·dh/dt = Q_орох − Q_гарах; Q = k√h (өөрөө тэнцвэржих) эсвэл насос Q = const (интегралчлагч)
  function stepTank(h) {
    const f = X.p.fault, tk = task(), ld = +X.p.ld / 100, sp = +X.p.sp;
    const pvRaw = (tk === "two" ? s.h2 : s.h1) / HM * 100; s.pv = f === "lt" ? s.pv : clamp(pvRaw + nz, 0, 100);
    LIC.auto = auto; const u = LIC.step(sp, s.pv, h); s.u = u;
    if (tk === "avg") {
      // дундажлах: орох урсгал (дээд процесс) хэлбэлзэнэ; LIC гаргах хавхлагыг удирдана (шууд үйлдэл)
      const qd = 8 * (1 + 0.25 * Math.sin(TAU * t / 240) + (dist ? 0.35 : 0)) * ld; s.Qin = qd / 3600;
      if (f !== "stk") s.xo = lag(s.xo, u / 100, 2, h); s.Qo = s.xo * QM * 1.1 * Math.sqrt(Math.max(0, s.h1 + 0.5) / 1.5);
    } else {
      if (f !== "stk") s.x = lag(s.x, u / 100, 2, h); s.Qin = s.x * QM;
      const kq = 8 / 3600 * ld * (dist ? 1.3 : 1);
      if (tk === "one_p") s.Qo = s.h1 > 0.03 ? kq : 0;
      else if (tk === "one_v") s.Qo = kq * Math.sqrt(Math.max(0, s.h1) / 1.0);
      else { const d = s.h1 - s.h2; s.Q12 = 12 / 3600 * Math.sign(d) * Math.sqrt(Math.abs(d) / 0.35); s.Qo = kq * Math.sqrt(Math.max(0, s.h2) / 1.0); }
    }
    if (tk === "two") { s.h1 = clamp(s.h1 + h * (s.Qin - s.Q12) / A, 0, HM * 1.05); s.h2 = clamp(s.h2 + h * (s.Q12 - s.Qo) / A, 0, HM * 1.05); }
    else s.h1 = clamp(s.h1 + h * (s.Qin - s.Qo) / A, 0, HM * 1.05);
    if (s.h1 >= HM * 1.04 && !s.ovf) { s.ovf = true; X.note("Сав халилаа! (HH)", true); } if (s.h1 < HM) s.ovf = false;
    t += h; PF.add(t, sp, s.pv, h);
  }
  // бөмбөр: L = L_w (усны нөөц) + L_s (уурын бөмбөлгийн «swell»: K·(W_s − W_s,f)) − K_sh·(W_f − W_f,f) (хүйтэн тэжээл «shrink»)
  function stepDrum(h) {
    const f = X.p.fault, sp = +X.p.sp - 50, ks = +X.p.swell;
    const Wst = trip ? 0 : 50 * (+X.p.ld / 100) + (dist ? 15 : 0); s.Ws = lag(s.Ws, Wst, 2, h); s.Wsf = lag(s.Wsf, s.Ws, 25, h); s.Wff = lag(s.Wff, s.Wf, 20, h);
    s.Lw += h * (s.Wf - s.Ws) * 0.06; s.L = s.Lw + ks * (s.Ws - s.Wsf) - 0.4 * ks * (s.Wf - s.Wff);
    const Lm = clamp(s.L + nz * 4, -LTR, LTR); s.pv = f === "lt" ? s.pv : Lm;
    LIC.auto = auto; const lic = LIC.step((sp + LTR) / (2 * LTR) * 100, (s.pv + LTR) / (2 * LTR) * 100, h); s.u = lic;
    let x;
    if (X.p.scheme === "3el" && auto) { const wsm = f === "fst" ? 0 : s.Ws; s.spF = clamp(wsm + (lic - 50) * 0.8, 0, WFM); x = FIC.step(s.spF / WFM * 100, s.Wf / WFM * 100, h); }
    else { x = lic; FIC.init(x); s.spF = s.Wf; }
    if (f !== "stk") s.x = lag(s.x, x / 100, 1.5, h);
    s.Wf = lag(s.Wf, s.x * WFM, 2, h);
    if (!trip && Math.abs(s.L) > 230) { trip = true; X.note(s.L > 0 ? `HH түвшин (+${nf(s.L, 0)} мм): уур руу ус дамжих аюул — зуух зогслоо (MFT)` : `LL түвшин (${nf(s.L, 0)} мм): хоолой хэт халах аюул — зуух зогслоо (MFT)`, true); X.row(["Бөмбөр", X.p.scheme, +X.p.Kc, +X.p.Ti, nf(s.L, 0), "—", "—", "ТРИП (MFT)"]); }
    t += h; PF.add(t, sp, s.L, h);
  }
  /* ---- 3D ---- */
  const T1X = -6.2, T2X = -4.0, TZ = -1.4;
  const t1 = tank3D(X, 0.72, 2.6, { liq: "#38bdf8" }), t2 = tank3D(X, 0.72, 2.6, { liq: "#38bdf8" }); X.add(t1.g, T1X, 0, TZ); X.add(t2.g, T2X, 0, TZ);
  X.tag(t1.g, "Сав 1 (A = 1 м², H = 2 м) — түвшний хувиргагч LT-501"); X.tag(t2.g, "Сав 2 — харилцан нөлөөтэй (Q₁₂ ∝ √(h₁ − h₂))");
  const iv = ctlValve(X, { s: 0.75 }); X.add(iv.g, T1X - 0.2, 3.25, TZ); pipe(X, [[T1X - 1.6, 3.25, TZ], [T1X + 0.35, 3.25, TZ], [T1X + 0.35, 2.7, TZ]], 0.07, "#64748b");
  X.tag(iv.g, "LV-501 орох урсгалын хавхлага (Q_max = 15 м³/ц)");
  const cp = pipe(X, [[T1X + 0.72, 0.22, TZ], [T2X - 0.72, 0.22, TZ]], 0.07, "#64748b");
  const o1 = pipe(X, [[T1X + 0.4, 0.22, TZ + 0.55], [T1X + 0.4, 0.22, TZ + 1.6], [T1X + 2.4, 0.22, TZ + 1.6]], 0.07, "#64748b"), o2 = pipe(X, [[T2X + 0.72, 0.22, TZ], [T2X + 1.6, 0.22, TZ]], 0.07, "#64748b");
  const ov = ctlValve(X, { s: 0.55, act: "#0891b2" }); X.add(ov.g, T1X + 1.6, 0.22 + 0.0, TZ + 1.6); X.tag(ov.g, "Гаргах хавхлага (дундажлах горимд LIC удирдана) / насос");
  const pumpO = X.cyl(0.25, 0.25, 0.4, "#2563eb", { m: 0.3 }); pumpO.rotation.x = Math.PI / 2; X.add(pumpO, T1X + 2.6, 0.22, TZ + 1.4); X.tag(pumpO, "Эзэлхүүнт насос — тогтмол гарах урсгал (интегралчлагч процесс)");
  const lt1 = xmtr(X, { s: 0.8, c: "#7c3aed" }); X.add(lt1.g, T1X - 0.95, 0.3, TZ + 0.2);
  const fIn = pulses(X, [[T1X - 1.6, 3.25, TZ], [T1X + 0.35, 3.25, TZ], [T1X + 0.35, 2.6, TZ]], 10, 0.05, "#7dd3fc");
  // уурын зуухны бөмбөр (хөндлөн огтлолыг харуулахын тулд хагас тунгалаг)
  const DX = 0.7, DY = 3.0, DZ = -1.7, DL = 3.2, DR = 0.62;
  const drum = X.cyl(DR, DR, DL, own(X, "#94a3b8", { op: 0.32, r: 0.3, m: 0.5 }), { seg: 36 }); drum.rotation.z = -Math.PI / 2; X.add(drum, DX - DL / 2, DY, DZ);
  [-1, 1].forEach((k) => { const e = X.sphere(DR, "#94a3b8", { m: 0.6, r: 0.35 }); e.scale.set(0.35, 1, 1); X.add(e, DX + k * DL / 2, DY, DZ); });
  const wM = own(X, "#2563eb", { op: 0.75, r: 0.2 }), water = X.box(DL - 0.05, 1, DR * 1.7, wM); X.add(water, DX, DY - DR * 0.92, DZ);
  X.tag(drum, "Уурын зуухны бөмбөр (13 МПа): NWL ± 250 мм, ус + уурын бөмбөлөг (swell)");
  const bub = X.bubbles({ x: DX, z: DZ, r: 0.55, y0: DY - DR * 0.85, y1: () => DY - DR * 0.92 + water.scale.y, size: 0.05, n: 60, speed: 0.6 });
  [-1.0, 0.0, 1.0].forEach((dx) => { pipe(X, [[DX + dx, DY - DR, DZ], [DX + dx, 0.6, DZ]], 0.07, "#78716c"); });
  pipe(X, [[DX - 1.2, 0.6, DZ], [DX + 1.2, 0.6, DZ]], 0.16, "#57534e");
  const gg = X.cyl(0.05, 0.05, 1.0, own(X, "#e0f2fe", { op: 0.4 }), { seg: 12 }); X.add(gg, DX + DL / 2 + 0.35, DY - 0.5, DZ); const ggW = X.cyl(0.04, 0.04, 1, "#1d4ed8"); X.add(ggW, DX + DL / 2 + 0.35, DY - 0.5, DZ);
  X.tag(gg, "Усны түвшний шил (локал), DP түвшний хэмжүүр LT-601 (нягтын нөхөлттэй)");
  const stp = pipe(X, [[DX + 0.8, DY + DR, DZ], [DX + 0.8, DY + 1.1, DZ], [4.6, DY + 1.1, DZ]], 0.1, "#d4d4d8"); const fSt = pulses(X, [[DX + 0.8, DY + DR, DZ], [DX + 0.8, DY + 1.1, DZ], [4.6, DY + 1.1, DZ]], 14, 0.07, "#f8fafc");
  const fe = X.box(0.12, 0.5, 0.5, "#0f172a"); X.add(fe, 3.2, DY + 0.86, DZ); X.tag(fe, "FT-602 уурын зарцуулалт (3 элементийн 2-р элемент)");
  const fwv = ctlValve(X, { s: 0.7, act: "#16a34a" }); X.add(fwv.g, DX - 2.6, 1.9, DZ + 0.4); X.tag(fwv.g, "FV-603 тэжээлийн усны хавхлага; FT-603 — 3-р элемент");
  pipe(X, [[DX - 3.6, 1.9, DZ + 0.4], [DX - 1.9, 1.9, DZ + 0.4], [DX - 1.9, DY, DZ + 0.4], [DX - 1.6, DY, DZ]], 0.07, "#64748b");
  const fFw = pulses(X, [[DX - 3.6, 1.9, DZ + 0.4], [DX - 1.9, 1.9, DZ + 0.4], [DX - 1.9, DY, DZ + 0.4]], 10, 0.05, "#7dd3fc");
  const cs = console3D(X, [[3.8, 2.2, 1024]]); X.add(cs.g, 5.3, 0, 2.0, -0.62); const scr = cs.scr[0]; X.tag(cs.g, "DCS: LIC faceplate, 3 элементийн схем, тренд");
  const lb1 = X.label("", [T1X, 3.0, TZ]), lb2 = X.label("", [T2X, 3.0, TZ]), lbD = X.label("", [DX, DY + 1.0, DZ]);
  function drawHMI() { scr.set((c, W, H) => {
    const d = isDrum(); c.fillStyle = "#334155"; c.fillRect(0, 0, W, 40);
    txt(c, d ? `LIC-601 · Бөмбөрийн түвшин (${X.p.scheme === "3el" ? "3 элемент" : "1 элемент"})` : `LIC-501 · ${{ one_v: "Нэг сав (өөрөө тэнцвэржих)", one_p: "Нэг сав (интегралчлагч)", two: "Хоёр сав (харилцан)", avg: "Дундажлах удирдлага" }[task()]}`, 14, 20, { f: F(19, 800), c: "#f8fafc" });
    txt(c, `t = ${nf(t, 0)} с`, W - 14, 20, { f: FM(17), c: "#cbd5e1", a: "right" });
    if (d) {
      face(c, 10, 48, 190, H - 56, { tag: "LIC-601", desc: "NWL ± мм", unit: "мм", lo: -LTR, hi: LTR, pv: s.pv, sp: +X.p.sp - 50, op: s.u, mode: auto ? (X.p.scheme === "3el" ? "CAS" : "AUTO") : "MAN", dec: 0, alm: Math.abs(s.L) > 150 || trip, lims: [[200, "#dc2626"], [-200, "#dc2626"], [150, "#f59e0b"], [-150, "#f59e0b"]], flag: trip ? "MFT" : null });
      trend(c, 208, 46, W - 216, H * 0.64, Hh, { win: 240, leg: ["L бөмбөр"], leg2: ["W уур","W тэжээл"], top: [[0, "#111827"]], bot: [[1, "#dc2626"], [2, "#2563eb"]], yl: "L, мм", yr: [-260, 260], yl2: "W, т/ц", yr2: [30, 80], fs: 14, lines: [{ y: 200, n: "HH", c: "#dc2626" }, { y: -200, n: "LL", c: "#dc2626" }], split: 0.6 });
      const by = 46 + H * 0.64 + 6; rr(c, 214, by, W - 224, H - by - 8, 8); c.fillStyle = "#eef1f4"; c.fill();
      // 3 элементийн блок схем
      const bx = 228, yy = by + (H - by - 8) / 2; c.lineWidth = 2; c.strokeStyle = "#334155";
      const box = (x, label, on) => { rr(c, x, yy - 20, 120, 40, 6); c.fillStyle = on ? "#dbeafe" : "#f8fafc"; c.fill(); c.stroke(); txt(c, label, x + 60, yy, { f: F(15, 800), a: "center" }); };
      const three = X.p.scheme === "3el"; box(bx, "LT-601", true); box(bx + 170, "LIC (мастер)", true); box(bx + 340, "Σ + FT-602", three); box(bx + 510, "FIC-603", three); box(bx + 680, "FV-603", true);
      [[bx + 120, bx + 170], [bx + 290, bx + 340], [bx + 460, bx + 510], [bx + 630, bx + 680]].forEach(([a, b], i) => { c.strokeStyle = !three && (i === 1 || i === 2) ? "#cbd5e1" : "#334155"; c.beginPath(); c.moveTo(a, yy); c.lineTo(b - 6, yy); c.stroke(); });
      if (!three) { c.strokeStyle = "#334155"; c.beginPath(); c.moveTo(bx + 230, yy + 20); c.lineTo(bx + 230, yy + 34); c.lineTo(bx + 740, yy + 34); c.lineTo(bx + 740, yy + 20); c.stroke(); }
      return;
    }
    const tk = task();
    face(c, 10, 48, 190, H - 56, { tag: "LIC-501", desc: `${X.p.form} Kc ${X.p.Kc} Ti ${X.p.Ti}`, unit: "%", lo: 0, hi: 100, pv: s.pv, sp: +X.p.sp, op: s.u, mode: auto ? "AUTO" : "MAN", dec: 1, sat: LIC.sat !== 0, alm: s.pv > 95 || s.pv < 5, lims: [[90, "#f59e0b"], [10, "#f59e0b"]] });
    trend(c, 208, 46, W - 216, H * 0.66, Hh, { win: tk === "avg" ? 1500 : 900, leg: ["SP","h"], leg2: ["Q орох","Q гарах"], top: [[0, "#1d4ed8", [8, 5], 2], [1, "#111827"]], bot: [[2, "#16a34a"], [3, "#d97706"]], yl: "h, %", yr: [0, 100], yl2: "Q, %", yr2: [0, 120], xl: "t, с", fs: 14, split: 0.6 });
    const by = 46 + H * 0.66 + 6; rr(c, 214, by, W - 224, H - by - 8, 8); c.fillStyle = "#eef1f4"; c.fill();
    const att = avgStats();
    [["h₁ / h₂", `${nf(s.h1, 2)} / ${tk === "two" ? nf(s.h2, 2) : "—"} м`], ["Q орох / гарах", `${nf(s.Qin * 3600, 1)} / ${nf(s.Qo * 3600, 1)} м³/ц`], ["Макс. хазайлт", PF.on ? nf(PF.dev, 1) + " %" : "—"], [tk === "avg" ? "σ(Q_гар)/σ(Q_орох)" : "IAE", tk === "avg" ? (att ? nf(att.r, 2) : "…") : nf(PF.iae, 0) + " %·с"]]
      .forEach(([k, v], i) => { const xx = 228 + i * (W - 240) / 4; txt(c, k, xx, by + 24, { f: F(14, 700), c: "#475569" }); txt(c, v, xx, by + 50, { f: FM(18), c: "#0f172a" }); });
  }); }
  function avgStats() { const a = Hh.ser(2, t - 900), b = Hh.ser(3, t - 900); if (a.length < 40) return null; const sd = (v) => { const m = v.reduce((q, p) => q + p[1], 0) / v.length; return Math.sqrt(v.reduce((q, p) => q + (p[1] - m) ** 2, 0) / v.length); }; const lv = Hh.ser(1, t - 900); return { r: sd(b) / Math.max(1e-6, sd(a)), lmin: Math.min(...lv.map((p) => p[1])), lmax: Math.max(...lv.map((p) => p[1])) }; }
  function record() {
    const tk = task();
    if (tk === "avg") { const a = avgStats(); if (!a) { X.note("15 мин орчим (сим.) тренд хуримтлуулна", true); return; } X.row(["Дундажлах", X.p.form, +X.p.Kc, X.p.form === "P" ? "—" : +X.p.Ti, nf(a.lmax - a.lmin, 1), nf(a.r, 2), "—", a.r < 0.5 ? "урсгал зөөлөрсөн" : "урсгал дамжиж байна"]); X.step(5);
      const rows = X.rows.filter((r) => r[0] === "Дундажлах"); if (rows.length >= 2) { const b = rows.reduce((m, r) => (+r[5] < +m[5] ? r : m)); X.result(`Хамгийн сайн дундажлал: ${b[1]} Kc = ${b[2]} — σ(Q_гар)/σ(Q_орох) = <b>${b[5]}</b>, түвшний муж ${b[4]} %. Дундажлах удирдлага нь савны багтаамжийг «буфер» болгож доод процесст урсгалыг тогтвортой өгнө: түвшин хязгаарт (10–90 %) байхад л болно.`); } return; }
    if (!PF.on) { X.note("Эхлээд ачааллын үсрэлт өгнө", true); return; }
    X.row([tk === "drum" ? "Бөмбөр" : tk, tk === "drum" ? X.p.scheme : X.p.form, +X.p.Kc, X.p.form === "P" && tk !== "drum" ? "—" : +X.p.Ti, nf(PF.dev, tk === "drum" ? 0 : 1), nf(PF.iae, 0), PF.settled ? nf(PF.ts, 0) : "—", tk === "drum" ? `swell K = ${X.p.swell}` : ""]);
    X.step(tk === "drum" ? 6 : 3);
    const dr = X.rows.filter((r) => r[0] === "Бөмбөр" && r[7] !== "ТРИП (MFT)"), a = dr.find((r) => r[1] === "1el"), b = dr.find((r) => r[1] === "3el");
    if (a && b) X.result(`Уурын ачааллын үсрэлтэд: 1 элемент — макс. хазайлт <b>${a[4]} мм</b>, IAE ${a[5]}; 3 элемент — <b>${b[4]} мм</b>, IAE ${b[5]}. Swell-ийн үед түвшин эхлээд өсдөг тул 1 элементийн LIC тэжээлийг <i>багасгаж</i> алдааг гүнзгийрүүлнэ; 3 элемент нь уурын урсгалаар урьдчилан (feedforward) тэжээлийг нэмж, тэжээлийн урсгалын FIC нь хавхлагын шугаман бус, даралтын хэлбэлзлийг дарна.`);
  }
  const I = {
    title: "Түвшний автомат удирдлага: нэг ба хоёр сав, интегралчлагч процесс, дундажлах удирдлага, уурын зуухны бөмбөрийн 1/3 элементийн удирдлага",
    goal: "<b>Өөрөө тэнцвэржих</b> ба <b>интегралчлагч</b> түвшний процессын ялгааг (P удирдлагын тогтмол алдаа, интегралчлагчийн хэлбэлзэлд мэдрэг байдал) судлах; <b>харилцан нөлөөтэй хоёр сав</b>-ны 2-р эрэмбийн хариуг ажиглах; <b>дундажлах удирдлага</b>-аар савыг буфер болгон гарах урсгалыг тогтворжуулах; уурын зуухны <b>бөмбөрийн түвшин</b>-д <b>shrink–swell</b> урвуу хариу ба <b>1 ба 3 элементийн</b> схемийг харьцуулж үнэлэх.",
    kit: ["Хоёр тунгалаг сав (A = 1 м²), холбох хоолой, гаргах хавхлага/насос", "LV-501 удирдах хавхлага, LT-501 (гидростатик) түвшний хувиргагч", "Бөмбөрт уурын зуухны загвар: LT-601 (DP), FT-602 уур, FT-603 тэжээлийн ус, FV-603", "DCS: LIC, FIC, Σ блок"],
    theory: "<p><b>Сав:</b> A·dh/dt = Q<sub>орох</sub> − Q<sub>гарах</sub>. Гаргах хавхлагатай: Q = k√h → өөрөө тэнцвэржих, τ = 2A·h₀/Q₀. Насостой: Q = const → <b>интегралчлагч</b> W(s) = K/(A·s); P удирдлагад ачааллын тогтмол алдаа, PI-д хэлбэлзэл (Kc·Ti бага бол) — λ тохируулга: Ti = 2λ + θ, Kc = Ti/(K·(λ + θ)²).</p>" +
      "<p><b>Хоёр сав:</b> Q₁₂ = k√(h₁ − h₂) — харилцан нөлөө нь хугацааны тогтмолуудыг холдуулж хариуг удаашруулна.</p>" +
      "<p><b>Дундажлах удирдлага:</b> зорилго нь түвшинг SP-д барих биш, Q<sub>гарах</sub>-ыг зөөлрүүлэх: P удирдлага (Kc ≈ 1 — OP 0–100 % ↔ түвшин 0–100 %) эсвэл том λ-тай PI. Сулруулалтын харьцаа σ(Q<sub>гар</sub>)/σ(Q<sub>орох</sub>).</p>" +
      "<p><b>Бөмбөр:</b> уурын зарцуулалт огцом өсөхөд даралт буурч усан дахь бөмбөлөг томорно — <b>swell</b> (түвшин эхлээд <i>өснө</i>), хүйтэн тэжээлийн ус нэмэхэд — <b>shrink</b>. Урвуу хариу (баруун хагас хавтгайн тэг). <b>3 элемент:</b> SP<sub>тэжээл</sub> = W<sub>уур</sub> + LIC (корректор) → FIC — урьдчилсан нөхөлт + каскад. Хамгаалалт: HH / LL → MFT.</p>",
    safety: "Савыг халихаас (HH) хамгаалах бие даасан хөвүүрт унтраалга; уурын зуухны бөмбөрийн түвшин LL — хоолой хэт халах, HH — турбинд ус дамжих аюул: хоёр бие даасан түвшний хамгаалалт (2oo3), түвшний шилийг ээлж бүр шалгах; DP түвшний хэмжүүрийн жишиг баганыг дүүргэх.",
    steps: ["Нэг сав (өөрөө тэнцвэржих)-нд P ба PI удирдлагаар ачааллын үсрэлтийг харьцуулна", "Насостой (интегралчлагч) савд P-ийн тогтмол алдаа, PI-ийн хэлбэлзлийг ажиглана", "Хоёр савны харилцан нөлөөтэй систем дэх хоцрогдлыг үнэлнэ", "Kc, Ti-г тааруулж хамгийн бага IAE-г олно", "Бөмбөрийн горимд swell-ийн урвуу хариуг 1 элементийн удирдлагаар үзнэ", "Дундажлах удирдлагаар гарах урсгалын сулруулалтыг тооцоолно", "3 элементийн схемд шилжиж уурын ачааллын үсрэлтийг давтан, хэмжилтийг харьцуулна"],
    params: [
      { k: "task", n: "Процесс", opts: [["one_v", "Нэг сав, гаргах хавхлага (өөрөө тэнцвэржих)"], ["one_p", "Нэг сав, насос (интегралчлагч)"], ["two", "Хоёр сав (харилцан нөлөөтэй)"], ["avg", "Дундажлах удирдлага (буфер сав)"], ["drum", "Уурын зуухны бөмбөр"]], v: "one_v" },
      { k: "form", n: "Удирдлагын хууль", opts: [["PI", "PI"], ["P", "P (bias 50 %)"]], v: "PI" },
      { k: "Kc", n: "Kc (%/%)", min: 0.2, max: 15, step: 0.1, v: 2 },
      { k: "Ti", n: "Ti", u: "с", min: 5, max: 1500, step: 5, v: 200 },
      { k: "sp", n: "SP түвшин (бөмбөрт: 50 = NWL)", u: "%", min: 20, max: 80, step: 1, v: 50 },
      { k: "scheme", n: "Бөмбөрийн схем", opts: [["1el", "1 элемент (зөвхөн түвшин)"], ["3el", "3 элемент (түвшин + уур + тэжээл)"]], v: "1el" },
      { k: "swell", n: "Swell коэф. K_s", u: "мм/(т/ц)", min: 0, max: 12, step: 0.5, v: 6 },
      { k: "ld", n: "Ачаалал (гарах урсгал / уур)", u: "%", min: 50, max: 130, step: 1, v: 100 },
      { k: "fault", n: "Гэмтэл оруулах", opts: [["none", "Гэмтэлгүй"], ["lt", "Түвшний хувиргагч хөлдсөн"], ["stk", "Хавхлага гацсан"], ["fst", "FT-602 уурын хэмжүүр 0 заасан"]], v: "none" },
    ],
    actions: [{ k: "ld", n: "Ачааллын үсрэлт ⇄", icon: "bolt", pri: true }, { k: "am", n: "Авто ⇄ Гар", icon: "shuffle" }, { k: "opup", n: "Гар: OP +10 %", icon: "plus" }, { k: "lam", n: "λ-тохируулга санал болгох", icon: "check" }, { k: "rec", n: "Үр дүн бүртгэх", icon: "rec" }, { k: "rst", n: "Эхлүүлэх / MFT сэргээх", icon: "play" }],
    chart: { x: "t, с", y: "%", type: "line", series: [{ n: "SP" }, { n: "h" }, { n: "Q орох" }, { n: "Q гарах" }] },
    cols: ["Процесс", "Схем / хууль", "Kc", "Ti, с", "Макс. хазайлт", "IAE / σ-харьцаа", "t_s, с", "Тайлбар"],
    view: { pos: [-0.4, 7.4, 15.2], target: [-0.6, 1.9, -0.6] },
    reset() { X.plotClear(); X.result(null); I.onParam("task", X.p.task, true); },
    onParam(k, v, quiet) {
      if (k === "task") { const d = v === "drum"; if (d) { X.setParam("Kc", 1.5); X.setParam("Ti", 120); X.setParam("form", "PI"); } else if (v === "avg") { X.setParam("Kc", 1); X.setParam("form", "P"); } else if (v === "one_p") { X.setParam("Kc", 4); X.setParam("Ti", 400); X.setParam("form", "PI"); } else { X.setParam("Kc", 2); X.setParam("Ti", 200); X.setParam("form", "PI"); }
        X.setParam("sp", 50); t2.g.visible = cp.visible = o2.visible = v === "two"; o1.visible = v !== "two"; pumpO.visible = v === "one_p"; init(); if (!quiet) X.step({ one_v: 0, one_p: 1, two: 2, avg: 5, drum: 4 }[v] ?? 0); return; }
      if (k === "Kc" || k === "Ti" || k === "form") { applyTune(); X.step(3); }
      if (k === "scheme" && s) { if (v === "3el") { LIC.init(clamp(50 + (s.Wf - s.Ws) / 0.8, 0, 100)); FIC.init(s.x * 100); } else LIC.init(s.x * 100); } // bumpless шилжилт
      if (k === "scheme") { if (v === "3el") X.step(6); X.note(v === "3el" ? "3 элемент: SP_тэжээл = W_уур + корректор (LIC) → FIC-603" : "1 элемент: LIC → хавхлага шууд"); }
      if (k === "sp") PF.start(t, isDrum() ? +v - 50 : +v, isDrum() ? s.L : s.pv, "sp");
      if (k === "fault" && v !== "none") X.note({ lt: "Түвшний хувиргагч хөлдлөө — контур сохор", stk: "Хавхлага гацлаа", fst: "Уурын хэмжүүр 0 → 3 элементийн схемд SP_тэжээл огцом буурна! 1 элемент рүү шилжүүл" }[v], true);
    },
    onAction(k, down) {
      if (down === false) return;
      if (k === "ld") { dist = !dist; X.act("ld", { on: dist }); PF.start(t, isDrum() ? +X.p.sp - 50 : +X.p.sp, isDrum() ? s.L : s.pv, "ld", isDrum() ? 10 : 1); X.note(isDrum() ? (dist ? "Уурын зарцуулалт +15 т/ц (турбины ачаалал)" : "Уурын зарцуулалт хэвийн") : task() === "avg" ? (dist ? "Дээд процессоос урсгал +35 %" : "Орох урсгал хэвийн") : (dist ? "Гарах урсгал +30 %" : "Гарах урсгал хэвийн")); }
      else if (k === "am") { auto = !auto; if (!auto) LIC.man = LIC.op; X.act("am", { on: !auto }); }
      else if (k === "opup") { if (auto) { X.note("Эхлээд MAN горимд шилжүүлнэ", true); return; } LIC.man = LIC.man >= 99.9 ? 0 : Math.min(100, Math.round(LIC.man / 10) * 10 + 10); }
      else if (k === "lam") {
        const tk = task();
        if (tk === "one_p" || tk === "avg") { const Kp = QM / A / HM * 100 / 100, lam = tk === "avg" ? 600 : 150, Ti = 2 * lam, Kc = Ti / (Kp * lam * lam); X.setParam("form", "PI"); X.setParam("Kc", +clamp(Kc, 0.2, 15).toFixed(1)); X.setParam("Ti", Math.round(clamp(Ti, 5, 1500))); applyTune(); X.note(`Интегралчлагч: K = ${nf(Kp, 5)} 1/с, λ = ${lam} с → Kc = ${nf(Kc, 2)}, Ti = ${Ti} с`); }
        else if (tk === "drum") { X.setParam("Kc", 1.0); X.setParam("Ti", 150); applyTune(); X.note("Бөмбөр: LIC-ийг удаан (λ ≈ 2–3 мин) тохируулж swell-д хэт хариу өгөхгүй байлгана"); }
        else { const tau = 2 * A * 1.0 / (8 / 3600), lam = tk === "two" ? 300 : 150, K = 2 * QM / (8 / 3600) * 0.5; const Kc = tau / (K * lam); X.setParam("Kc", +clamp(Kc, 0.2, 15).toFixed(1)); X.setParam("Ti", Math.round(clamp(tau, 5, 1500))); applyTune(); X.note(`Өөрөө тэнцвэржих: τ ≈ ${nf(tau, 0)} с, K ≈ ${nf(K, 2)} → Kc = ${nf(Kc, 2)}, Ti = τ`); }
        X.step(3);
      }
      else if (k === "rec") record();
      else if (k === "rst") { init(); X.note("Эхлүүлэв"); }
    },
    tick(dt) {
      if (gN(dt)) nz = R.g() * (isDrum() ? 1 : 0.15);
      sim(dt, spd(), isDrum() ? stepDrum : stepTank);
      if (gP(dt)) {
        if (isDrum()) { Hh.push(t, s.L, s.Ws, s.Wf); const t0 = t - 240; X.plotSet(0, Hh.ser(0, t0)); X.plotSet(1, Hh.ser(1, t0).map((p) => [p[0], (p[1] - 50) * 5])); X.plotSet(2, Hh.ser(2, t0).map((p) => [p[0], (p[1] - 50) * 5])); }
        else { const qs = 100 / QM; Hh.push(t, +X.p.sp, s.pv, s.Qin * qs, s.Qo * qs); const t0 = t - 900; for (let i = 0; i < 4; i++) X.plotSet(i, Hh.ser(i, t0)); }
      }
      if (gD(dt)) {
        drawHMI(); t1.set(s.h1 / 2.55); t2.set(s.h2 / 2.55); iv.set(s.x); ov.set(task() === "avg" ? s.xo : 0.6); fwv.set(isDrum() ? s.x : 0.5);
        const lv = clamp((s.L + 300) / 600, 0.05, 0.98); water.scale.y = Math.max(0.01, lv * DR * 1.84); water.position.y = DY - DR * 0.92; ggW.scale.y = lv * 0.98; ggW.position.y = DY - 0.5;
      }
      fIn.set(s.Qin > 1e-5 && !isDrum(), 0.5 + s.Qin * 3600 / 6); fIn.tick(dt); bub.set(isDrum() && !trip ? 0.4 + clamp(s.Ws - s.Wsf, 0, 20) / 25 : 0);
      fSt.set(isDrum() && s.Ws > 1, 1 + s.Ws / 25); fSt.tick(dt); fFw.set(isDrum() && s.Wf > 1, 1 + s.Wf / 25); fFw.tick(dt);
      setL(lb1, isDrum() ? "" : `h₁ = ${nf(s.h1, 2)} м`); setL(lb2, task() === "two" ? `h₂ = ${nf(s.h2, 2)} м` : ""); setL(lbD, isDrum() ? `L = ${nf(s.L, 0)} мм · уур ${nf(s.Ws, 0)} т/ц · тэжээл ${nf(s.Wf, 0)} т/ц` : "");
    },
    read() {
      if (isDrum()) return [["Түвшин L (NWL-ээс)", nf(s.L, 0), "мм"], ["Усны нөөц L_w", nf(s.Lw, 0), "мм"], ["Swell бүрэлдэхүүн", nf(s.L - s.Lw, 0), "мм"], ["Уурын зарцуулалт", nf(s.Ws, 1), "т/ц"], ["Тэжээлийн ус", nf(s.Wf, 1), "т/ц"], ["SP тэжээл (FIC)", nf(s.spF, 1), "т/ц"], ["Хавхлага FV-603", nf(s.x * 100, 1), "%"], ["LIC гаралт", nf(s.u, 1), "%"], ["Макс. хазайлт", PF.on ? nf(PF.dev, 0) : "—", "мм"], ["IAE", nf(PF.iae, 0), "мм·с"], ["Схем", X.p.scheme === "3el" ? "3 элемент" : "1 элемент"], ["Хамгаалалт", trip ? "MFT (зогссон)" : "хэвийн"]];
      return [["SP / PV", `${X.p.sp} / ${nf(s.pv, 1)}`, "%"], ["h₁", nf(s.h1, 3), "м"], ["h₂", task() === "two" ? nf(s.h2, 3) : "—", task() === "two" ? "м" : ""], ["Q орох", nf(s.Qin * 3600, 2), "м³/ц"], ["Q гарах", nf(s.Qo * 3600, 2), "м³/ц"], ["Q₁₂", task() === "two" ? nf(s.Q12 * 3600, 2) : "—", task() === "two" ? "м³/ц" : ""], ["OP", nf(s.u, 1), "%"],
        ["e = SP − PV", nf(+X.p.sp - s.pv, 2), "%"], ["Макс. хазайлт", PF.on ? nf(PF.dev, 2) : "—", "%"], ["IAE", nf(PF.iae, 0), "%·с"], ["t_s", PF.settled ? nf(PF.ts, 0) : "…", "с"], ["Горим", auto ? "AUTO" : "MAN"]];
    },
    busy: () => true,
    snap: () => ({ s, t, auto, dist, trip }),
    load(d) { if (!d || !d.s) return; s = Object.assign({}, s, d.s); t = +d.t || 0; auto = d.auto !== false; dist = !!d.dist; trip = !!d.trip; X.act("ld", { on: dist }); X.act("am", { on: !auto }); },
  };
  return I;
};

/* ======================= plc — IEC 61131-3: таймер, тоолуур, SFC, шатаагчийн удирдлагын систем (BMS) ======================= */
ME.plc = (X) => {
  // IEC 61131-3 стандарт функцийн блокууд (скан бүрд run дуудна)
  const TON = (pt) => { const B = { Q: false, ET: 0, PT: pt, run(i, dt) { B.ET = i ? Math.min(B.PT, B.ET + dt) : 0; B.Q = i && B.ET >= B.PT; return B.Q; } }; return B; };
  const TOF = (pt) => { const B = { Q: false, ET: 0, PT: pt, run(i, dt) { if (i) { B.Q = true; B.ET = 0; } else if (B.Q) { B.ET = Math.min(B.PT, B.ET + dt); if (B.ET >= B.PT) B.Q = false; } return B.Q; } }; return B; };
  const TP = (pt) => { let p = false; const B = { Q: false, ET: 0, PT: pt, run(i, dt) { if (i && !p && !B.Q) { B.Q = true; B.ET = 0; } if (B.Q) { B.ET += dt; if (B.ET >= B.PT) { B.Q = false; B.ET = B.PT; } } else if (!i) B.ET = 0; p = i; return B.Q; } }; return B; };
  const CTU = (pv) => { let p = false; const B = { CV: 0, PV: pv, Q: false, run(cu, r) { if (r) B.CV = 0; else if (cu && !p) B.CV++; p = cu; B.Q = B.CV >= B.PV; return B.Q; } }; return B; };
  const CTD = (pv) => { let p = false; const B = { CV: pv, PV: pv, Q: false, run(cd, ld) { if (ld) B.CV = B.PV; else if (cd && !p) B.CV--; p = cd; B.Q = B.CV <= 0; return B.Q; } }; return B; };
  const STEPS = [["S0", "Бэлэн (idle)"], ["S1", "Урьдчилсан шалгалт, VPS"], ["S2", "Сэнс, хаалт бүрэн нээх"], ["S3", "Агаар үлээлт (purge)"], ["S4", "Хаалт бага галд"], ["S5", "Асаагч — TFI"], ["S6", "Үндсэн дөл — MFTI"], ["S7", "Ажиллагаа, дөл хяналт"], ["S8", "Дараах үлээлт"], ["L", "ТҮГЖЭЭ (lockout)"]];
  const TR = ["START ∧ хязгаарууд OK", "VPS OK ∧ дөлгүй (3 с)", "PS-агаар ∧ LS-их", "TON purge.Q", "LS-бага", "дөл ∧ ET ≥ 2 с", "TON MFTI.Q ∧ дөл", "STOP", "TOF.Q = 0"];
  const QA = 1.67, QP = 5 / 3600, QM = 500 / 3600, LEAK = 2.2 / 3600; // агаар м³/с (6000 м³/ц), асаагч, үндсэн, нэвчилт м³/с
  const Hh = Hist(1200), gD = gate(5), gP = gate(5), sim = stepper(0.05);
  let P = null, st = 0, stT = 0, t = 0, dem = false, stopReq = false, estop = false, why = "", spd = 1, tested = new Set(), lastLel = 0, flameLostT = -1, sparkOn = false, boom = 0;
  const T1 = { purge: TON(30), tfi: TON(10), mfti: TON(5), vps: TON(3), ign: TP(5), fan: TOF(15), st: CTU(99999), rt: CTD(1) };
  function init() {
    t = 0; st = 0; stT = 0; dem = false; stopReq = false; estop = false; why = ""; boom = 0; flameLostT = -1; lastLel = 0;
    P = { d: 0, Qa: 0, fan: false, pg: 300, pilotF: false, mainF: false, c: 0, io: {} };
    Object.assign(T1, { purge: TON(+X.p.purge), tfi: TON(+X.p.tfi), mfti: TON(+X.p.mfti), vps: TON(3), ign: TP(5), fan: TOF(+X.p.post), st: CTU(99999), rt: CTD(+X.p.retry + 1) });
    T1.rt.run(false, true); Hh.clear();
  }
  const req = () => 5 * +X.p.vol / QA; // шаардлагатай purge хугацаа (5 эзэлхүүн)
  function go(n, ev) {
    const from = STEPS[st][0]; st = n; stT = 0;
    X.row([nf(t, 1), `${from} → ${STEPS[n][0]}`, ev || TR[n - 1] || "", nf(P.c, 1), STEPS[n][1]]);
    if (n === 3) X.step(1); if (n === 5) X.step(2); if (n === 7) X.step(3); if (n === 9) X.step(4);
  }
  function lockout(msg, key) { if (st === 9) return; why = msg; go(9, "TRIP: " + msg); X.note("ТҮГЖЭЭ: " + msg, true); if (key && X.p.fault === key) { tested.add(key); X.step(5); } }
  // нэг скан (h = 50 мс): оролт уншина → SFC → гаралт → процесс
  function scan(h) {
    const f = X.p.fault, io = P.io;
    // ---- оролтууд (failsafe: NC контакт, тасрахад «аюултай» төлөв) ----
    io.PSA = P.Qa > 0.45; io.LSH = P.d > 0.97; io.LSL = P.d < 0.33; io.PSG = P.pg > 150; io.PSGH = P.pg < 450;
    const flame = P.pilotF || P.mainF; if (flame) flameLostT = -1; else if (flameLostT < 0) flameLostT = t;
    io.FL = f === "scanner" ? true : flame || (flameLostT >= 0 && t - flameLostT < +X.p.ffrt && st >= 5 && st <= 7);
    io.POC = !(io.SV1 || io.SV2);
    // ---- SFC ----
    stT += h; const any = st >= 1 && st <= 8;
    if (any && estop) lockout("Аваарын зогсоол (E-stop)");
    if (st >= 5 && st <= 7 && !io.PSG) lockout("Хийн даралт бага (PS-хий < 150 мбар)", "gaslow");
    if (st >= 4 && st <= 7 && !io.PSA) lockout("Агаарын урсгал алдагдсан (PS-агаар)", "airloss");
    switch (st) {
      case 0: if (dem && !estop) { if (!io.PSG) { if (stT > 2) { X.note("Хийн даралт бага — асаах боломжгүй", true); stT = -1e9; } } else go(1); } break;
      case 1: { const ok = T1.vps.run(true, h); if (f === "leak" && T1.vps.ET > 1.5) { T1.vps.run(false, h); lockout("VPS: хавхлагын нягтрал алдагдсан (даралт өссөн)", "leak"); break; } if (io.FL && stT > 0.5) { T1.vps.run(false, h); lockout("Худал дөл: асаахаас өмнө дөлийн дохио байна", "scanner"); break; } if (ok) { T1.vps.run(false, h); go(2); } break; }
      case 2: if (io.PSA && io.LSH) go(3); else if (stT > 30) lockout("Сэнс/хаалт 30 с-д батлагдсангүй", "airloss"); break;
      case 3: { const run = io.PSA && io.LSH; if (!run && T1.purge.ET > 0) { X.note("Агаарын урсгал алдагдлаа — purge таймер тэглэгдэж дахин эхэлнэ (NFPA 85)", true); X.row([nf(t, 1), "S3", "purge дахин эхэлсэн", nf(P.c, 1), "агаар алдагдсан"]); if (f === "airloss") { tested.add("airloss"); X.step(5); } }
        if (io.FL) { lockout("Purge-ийн үед дөлийн дохио", "scanner"); break; } if (T1.purge.run(run, h)) { T1.purge.run(false, h); go(4); } break; }
      case 4: if (io.LSL) go(5); break;
      case 5: { T1.tfi.run(true, h); if (io.FL && T1.tfi.ET >= 2) { T1.tfi.run(false, h); go(6); break; }
        if (T1.tfi.Q) { T1.tfi.run(false, h); T1.rt.run(true, false); T1.rt.run(false, false);
          if (T1.rt.Q) lockout(`Асаагч TFI = ${X.p.tfi} с-д асаагүй (оролдлого дууссан)`, "noign"); else { X.note(`Асаагч асаагүй — дахин purge (үлдсэн оролдлого ${T1.rt.CV - 1})`, true); go(3, "TFI дууссан, дөлгүй → давтан purge"); } } break; }
      case 6: { T1.mfti.run(true, h); if (!io.FL) { T1.mfti.run(false, h); lockout("Үндсэн дөл MFTI-д батлагдсангүй", "flameloss"); break; } if (T1.mfti.Q) { T1.mfti.run(false, h); T1.st.run(true, false); T1.st.run(false, false); T1.rt.run(false, true); go(7); } break; }
      case 7: if (!io.FL) { lockout(`Дөл тасарлаа (FFRT ${X.p.ffrt} с)`, "flameloss"); break; } if (stopReq || !dem) { stopReq = false; dem = false; go(8); } break;
      case 8: if (!T1.fan.Q && stT > 0.2) go(0); break;
    }
    // ---- гаралтууд ----
    const lo = st === 9;
    io.FAN = T1.fan.run((st >= 2 && st <= 7), h) || (st >= 2 && st <= 7); io.ALM = lo;
    io.DMP = st === 2 || st === 3 || st === 8 || lo ? 1 : st === 7 ? 0.6 : st >= 4 && st <= 6 ? 0.3 : 0;
    io.IGN = T1.ign.run(st === 5, h) && st === 5; io.PV = st === 5 || st === 6; io.SV1 = io.SV2 = st === 6 || st === 7;
    // ---- процесс ----
    P.d = P.d + clamp(io.DMP - P.d, -0.25 * h, 0.25 * h); P.fan = io.FAN;
    const qa = io.FAN ? QA * (0.15 + 0.85 * P.d) * (f === "airloss" ? 0.15 : 1) : 0; P.Qa = lag(P.Qa, qa, 2.5, h);
    P.pg = lag(P.pg, f === "gaslow" ? 80 : 300, 1.5, h);
    const gasOK = P.pg > 50;
    if (!io.PV) P.pilotF = false; else if (!P.pilotF && io.IGN && gasOK && f !== "noign" && P.c < 100) P.pilotF = true;
    if (!(io.SV1 && io.SV2) || !gasOK) P.mainF = false; else if (P.pilotF || P.mainF) P.mainF = true;
    if (f === "flameloss" && st === 7 && stT > 2) { P.mainF = false; P.pilotF = false; }
    // шатаагүй хийн хуримтлал (% LEL, CH₄: 5 % эзлэхүүн = 100 % LEL) ба агаараар шингэрүүлэх
    const V = +X.p.vol, unb = (io.PV && !P.pilotF ? QP : 0) + (io.SV1 && io.SV2 && !P.mainF ? QM : 0) + (f === "leak" && !(io.SV1 && io.SV2) ? LEAK : 0);
    P.c = Math.max(0, P.c + h * (unb / V * 100 / 0.05 - P.Qa / V * P.c));
    if ((io.IGN || flame) && P.c >= 100 && !boom) { boom = 3; X.note(`ДЭЛБЭРЭЛТ! Галын хайрцагт ${nf(P.c, 0)} % LEL хийн холимог асав — purge хангалтгүй эсвэл аюулгүйн хугацаа хэт урт`, true); X.row([nf(t, 1), STEPS[st][0], "ДЭЛБЭРЭЛТ", nf(P.c, 0), "LEL ≥ 100 %"]); P.c = 0; lockout("Галын хайрцагт дэлбэрэлт"); }
    if (boom > 0) boom = Math.max(0, boom - h);
    if (P.c > 25 && lastLel <= 25) X.note(`Анхаар: шатаагүй хий ${nf(P.c, 0)} % LEL`, true); lastLel = P.c;
    t += h;
  }
  /* ---- 3D ---- */
  const BY = 1.9, BX0 = -7.2, BX1 = -2.6;
  const boil = X.cyl(1.25, 1.25, BX1 - BX0, own(X, "#b45309", { op: 0.42, r: 0.5, m: 0.2 }), { seg: 36 }); boil.rotation.z = -Math.PI / 2; X.add(boil, BX0, BY, -1.2);
  X.tag(boil, "Галын хоолойт уурын зуух: галын хайрцаг + утааны зам, V ≈ 8–20 м³ (purge-д 5 эзэлхүүн солих)");
  [BX0 + 0.8, BX1 - 0.8].forEach((x) => { const sd = X.box(0.4, BY - 0.8, 1.6, "#374151"); X.add(sd, x, 0, -1.2); });
  const stack = X.cyl(0.3, 0.34, 3.0, "#57534e", { m: 0.4 }); X.add(stack, BX0 + 0.6, BY + 1.1, -1.2); const smoke = puffs(X, [BX0 + 0.6, BY + 4.2, -1.2], 22, "#cbd5e1");
  const brn = X.cyl(0.55, 0.62, 1.0, "#1d4ed8", { m: 0.3, r: 0.4 }); brn.rotation.z = -Math.PI / 2; X.add(brn, BX1, BY, -1.2); X.tag(brn, "Шатаагч 5 МВт: үлээгч сэнс, агаарын хаалт (servo), асаагч трансформатор, UV дөл мэдрэгч");
  const fanBox = X.rbox(0.9, 0.9, 0.9, 0.06, "#1e3a8a", { r: 0.4 }); X.add(fanBox, BX1 + 0.5, BY + 0.55, -1.2);
  const fanW = X.box(0.05, 0.7, 0.12, "#e5e7eb"); X.add(fanW, BX1 + 0.5, BY + 1.0, -0.73);
  const uv = X.cyl(0.08, 0.08, 0.3, "#111827"); uv.rotation.z = -Math.PI / 2; X.add(uv, BX1 + 1.0, BY + 0.25, -1.2); const uvL = lamp(X, "#a855f7", 0.06); uvL.g.position.set(BX1 + 1.32, BY + 0.25, -1.12); X.g.add(uvL.g);
  X.tag(uv, "UV дөл мэдрэгч (self-check), FFRT ≤ 1 с (EN 298)");
  const ign = X.box(0.32, 0.25, 0.25, "#4b5563"); X.add(ign, BX1 + 0.55, BY - 0.6, -0.75); const sparkM = basic(X, { c: "#93c5fd", op: 0.9, add: true }), spark = new T.Mesh(new T.SphereGeometry(0.12, 10, 8), sparkM); spark.position.set(BX1 - 0.35, BY + 0.2, -1.2); X.g.add(spark);
  X.tag(ign, "Асаагч трансформатор (оч) — TP импульс 5 с");
  const flM = own(X, "#fb923c", { e: "#fb923c", ei: 1.6, op: 0.85 }), flame = new T.Mesh(new T.ConeGeometry(0.5, 2.6, 18, 1, true), flM); flame.rotation.z = Math.PI / 2; flame.position.set(BX1 - 1.4, BY, -1.2); X.g.add(flame);
  const pil = new T.Mesh(new T.ConeGeometry(0.12, 0.6, 12, 1, true), own(X, "#60a5fa", { e: "#60a5fa", ei: 1.8, op: 0.85 })); pil.rotation.z = Math.PI / 2; pil.position.set(BX1 - 0.4, BY + 0.25, -1.2); X.g.add(pil);
  // хийн шугам (gas train): гар хаалт → даралтын реле → SV1 → VPS → SV2 → шатаагч
  const GY = 0.9, GZ = 0.2;
  pipe(X, [[2.2, GY, GZ], [BX1 + 0.2, GY, GZ], [BX1 + 0.2, BY - 0.45, GZ], [BX1 + 0.2, BY - 0.45, -1.2]], 0.07, "#facc15");
  const svs = [-0.4, -1.4].map((x, i) => { const g = new T.Group(); g.add(X.cyl(0.15, 0.15, 0.36, "#fde047", { m: 0.3 })); const coil = X.box(0.28, 0.28, 0.28, "#111827"); coil.position.y = 0.36; g.add(coil); const l = lamp(X, "#22c55e", 0.05); l.g.position.set(0, 0.5, 0.15); g.add(l.g); X.add(g, x, GY - 0.18, GZ); X.tag(g, `SV${i + 1} хийн соленоид хавхлага (NC, A анги, хаагдах ≤ 1 с), POC унтраалгатай`); return l; });
  const psg = X.box(0.22, 0.3, 0.2, "#dc2626"); X.add(psg, 0.6, GY + 0.1, GZ); X.tag(psg, "PS-хий: хийн даралтын бага/их реле (150 / 450 мбар)");
  const vps = X.box(0.3, 0.25, 0.2, "#0f766e"); X.add(vps, -0.9, GY + 0.12, GZ); X.tag(vps, "VPS — хавхлагын нягтрал шалгах төхөөрөмж (EN 1643)");
  const fG = pulses(X, [[2.2, GY, GZ], [BX1 + 0.2, GY, GZ], [BX1 + 0.2, BY - 0.45, GZ], [BX1 + 0.2, BY - 0.45, -1.2]], 14, 0.045, "#fde047");
  // PLC шүүгээ
  const cab = new T.Group(); X.add(cab, 1.4, 0, -2.2); cab.add(cabinet(X, 2.0, 2.6, 0.7, "#cbd5e1"));
  const rack = X.box(1.7, 0.7, 0.08, "#1f2937"); rack.position.set(0, 1.55, 0.36); cab.add(rack);
  const IOL = ["PSA", "LSH", "LSL", "PSG", "FL", "POC", "FAN", "IGN", "PV", "SV1", "SV2", "ALM"].map((k, i) => { const l = lamp(X, i < 6 ? "#22c55e" : "#f59e0b", 0.045); l.g.position.set(-0.7 + (i % 6) * 0.28, 1.95 - Math.floor(i / 6) * 0.25, 0.42); cab.add(l.g); return [k, l]; });
  const cpu = X.text("CPU  DI 16  DO 16  AI 8", { w: 1.5, size: 40, color: "#e5e7eb" }); cpu.position.set(0, 1.4, 0.41); cab.add(cpu);
  const hmi = X.screen(1.5, 0.75, { px: 420, bg: "#0f172a" }); hmi.mesh.position.set(0, 0.75, 0.36); cab.add(hmi.mesh);
  X.tag(cab, "Аюулгүйн PLC (SIL 2/3, IEC 61508/61511): DI/DO модулиуд, failsafe (энерги тасрахад хаагдана)");
  const cs = console3D(X, [[4.4, 2.6, 1100]]); X.add(cs.g, 5.0, 0, 1.2, -0.45); const scr = cs.scr[0]; X.tag(cs.g, "Инженерийн станц: SFC диаграмм, I/O, таймер/тоолуур");
  const lbS = X.label("", [BX1, BY + 1.7, -1.2]), lbL = X.label("", [-4.9, BY + 1.5, -1.2]);
  /* ---- дэлгэц ---- */
  function drawSFC() { scr.set((c, W, H) => {
    const io = P.io; c.fillStyle = "#1e293b"; c.fillRect(0, 0, W, 40); txt(c, "BMS · SFC (IEC 61131-3)", 14, 20, { f: F(20, 800), c: "#f8fafc" }); txt(c, `t = ${nf(t, 0)} с · ×${spd}`, W - 14, 20, { f: FM(17), c: "#cbd5e1", a: "right" });
    const x0 = 14, bw = 270, bh = 40, gap = (H - 60) / STEPS.length;
    STEPS.forEach(([id, n], i) => { const y = 48 + i * gap, on = st === i, isL = i === 9;
      rr(c, x0, y, bw, bh, 5); c.fillStyle = on ? (isL ? "#dc2626" : "#16a34a") : "#f1f5f9"; c.fill(); c.strokeStyle = "#334155"; c.lineWidth = i === 0 ? 4 : 1.5; c.stroke();
      txt(c, `${id}  ${n}`, x0 + 10, y + bh / 2, { f: F(16, 800), c: on ? "#fff" : "#0f172a" });
      if (i < 8) { c.strokeStyle = "#334155"; c.lineWidth = 2; c.beginPath(); c.moveTo(x0 + bw / 2, y + bh); c.lineTo(x0 + bw / 2, y + gap); c.stroke(); c.fillStyle = "#334155"; c.fillRect(x0 + bw / 2 - 12, y + bh + (gap - bh) / 2 - 2, 24, 4); txt(c, TR[i], x0 + bw / 2 + 18, y + bh + (gap - bh) / 2, { f: F(12, 600), c: "#475569" }); }
    });
    if (st === 9) txt(c, why, x0 + bw + 10, 48 + 9 * gap + bh / 2, { f: F(14, 800), c: "#dc2626" });
    // таймер, тоолуур
    const fx = 490; let y = 56;
    const fb = (name, B, extra) => { rr(c, fx, y, 280, 50, 6); c.fillStyle = B.Q ? "#dcfce7" : "#f8fafc"; c.fill(); c.strokeStyle = "#64748b"; c.lineWidth = 1.2; c.stroke(); txt(c, name, fx + 10, y + 15, { f: F(14, 800) });
      if (B.PT != null) { c.fillStyle = "#e2e8f0"; c.fillRect(fx + 10, y + 30, 200, 10); c.fillStyle = "#2563eb"; c.fillRect(fx + 10, y + 30, 200 * clamp(B.ET / Math.max(B.PT, 1e-6), 0, 1), 10); txt(c, `${nf(B.ET, 1)}/${nf(B.PT, 1)} с`, fx + 272, y + 35, { f: FM(13), a: "right" }); }
      else txt(c, extra, fx + 10, y + 36, { f: FM(14) }); txt(c, B.Q ? "Q=1" : "Q=0", fx + 272, y + 15, { f: FM(13), a: "right", c: B.Q ? "#15803d" : "#64748b" }); y += 58; };
    fb("TON  purge", T1.purge); fb("TON  TFI (асаагч)", T1.tfi); fb("TON  MFTI (үндсэн)", T1.mfti); fb("TP   оч (igniter)", T1.ign); fb("TOF  сэнс (post-purge)", T1.fan);
    fb("CTU  асаалтын тоо", T1.st, `CV = ${T1.st.CV}`); fb("CTD  үлдсэн оролдлого", T1.rt, `CV = ${T1.rt.CV} / PV ${T1.rt.PV}`);
    // I/O
    const ix = 790; y = 56; txt(c, "I/O", ix, y, { f: F(16, 800) }); y += 22;
    [["PSA", "PS агаар"], ["LSH", "Хаалт их"], ["LSL", "Хаалт бага"], ["PSG", "PS хий"], ["FL", "Дөл (UV)"], ["POC", "Хавхлага хаалттай"], ["FAN", "Сэнс"], ["IGN", "Оч"], ["PV", "Асаагчийн хавхлага"], ["SV1", "SV1"], ["SV2", "SV2"], ["ALM", "Дохиолол"]].forEach(([k, n], i) => {
      const on = !!io[k]; c.beginPath(); c.arc(ix + 10, y, 8, 0, TAU); c.fillStyle = on ? (k === "ALM" ? "#dc2626" : i < 6 ? "#22c55e" : "#f59e0b") : "#cbd5e1"; c.fill(); txt(c, `${i < 6 ? "I" : "Q"} ${n}`, ix + 26, y, { f: F(14, 600) }); y += 27; });
    y += 8; txt(c, "Шатаагүй хий", ix, y, { f: F(14, 800) }); y += 18; c.fillStyle = "#e2e8f0"; c.fillRect(ix, y, 280, 16); c.fillStyle = P.c > 25 ? "#dc2626" : "#f59e0b"; c.fillRect(ix, y, 280 * clamp(P.c / 100, 0, 1), 16); txt(c, `${nf(P.c, 1)} % LEL`, ix + 140, y + 8, { f: FM(13), a: "center" });
    y += 34; txt(c, `Purge: ${X.p.purge} с (шаардл. ≥ ${nf(req(), 0)} с)`, ix, y, { f: F(14, 700), c: +X.p.purge >= req() ? "#15803d" : "#dc2626" });
    y += 22; txt(c, `Агаар: ${nf(P.Qa * 3600, 0)} м³/ц · хий ${nf(P.pg, 0)} мбар`, ix, y, { f: F(14, 600) });
  }); }
  function drawHMIsmall() { hmi.set([`${STEPS[st][0]} ${STEPS[st][1].slice(0, 16)}`, st === 9 ? "LOCKOUT" : P.mainF ? "ДӨЛ: ҮНДСЭН" : P.pilotF ? "ДӨЛ: АСААГЧ" : "дөлгүй", `LEL ${nf(P.c, 0)} %`]); }
  function check() {
    const v = [], ok = (b, s) => v.push(`${b ? "✔" : "✘"} ${s}`);
    ok(+X.p.purge >= req(), `Purge ${X.p.purge} с ≥ 5·V/Q = 5·${X.p.vol}/${QA} = ${nf(req(), 0)} с (NFPA 85/86, EN 746-2)`);
    ok(+X.p.tfi <= 10, `Асаагчийн TFI ${X.p.tfi} с ≤ 10 с`); ok(+X.p.mfti <= 5, `Үндсэн дөлийн аюулгүйн хугацаа MFTI ${X.p.mfti} с ≤ 5 с (EN 676: 3 с)`);
    ok(+X.p.ffrt <= 1, `Дөл тасрах хариуны хугацаа FFRT ${X.p.ffrt} с ≤ 1 с (EN 298)`); ok(+X.p.retry <= 1, `Давтан оролдлого ${X.p.retry} ≤ 1 (дундаа purge)`); ok(+X.p.post >= 15, `Дараах үлээлт ${X.p.post} с ≥ 15 с`);
    const leakMain = QM * +X.p.mfti / +X.p.vol / 0.05 * 100, ff = QM * +X.p.ffrt / +X.p.vol / 0.05 * 100;
    const cov = ["flameloss", "gaslow", "airloss", "scanner", "leak", "noign"].map((k) => `${tested.has(k) ? "✔" : "○"} ${{ flameloss: "дөл тасрах", gaslow: "хийн даралт", airloss: "агаар алдагдах", scanner: "худал дөл", leak: "VPS нэвчилт", noign: "асаагч асахгүй" }[k]}`);
    const pass = v.every((s) => s.startsWith("✔"));
    X.result(`<b>Тохиргооны шалгалт:</b><br>${v.join("<br>")}<br>MFTI-д дөл асахгүй бол хуримтлагдах хий ≈ <b>${nf(leakMain, 0)} % LEL</b>; FFRT-ийн хугацаанд ≈ ${nf(ff, 0)} % LEL.<br><b>Гэмтлийн туршилт (${tested.size}/6):</b> ${cov.join(" · ")}<br>${pass && tested.size >= 4 ? "<b>BMS-ийг ашиглалтад оруулах шалгалт ДАВЛАА.</b>" : "Шаардлага хангаагүй зүйлсийг засаж, гэмтлүүдийг туршина."}`);
    X.step(6);
  }
  const I = {
    title: "PLC программчлал (IEC 61131-3): таймер, тоолуур, SFC — шатаагчийн удирдлагын систем (BMS): purge → асаагч → үндсэн дөл → дөл хяналт",
    goal: "IEC 61131-3-ийн <b>TON, TOF, TP</b> таймер, <b>CTU, CTD</b> тоолуур, <b>SFC</b> (алхам/шилжилт)-ийг ашиглан уурын зуухны <b>шатаагчийн удирдлагын систем (BMS)</b>-ийн дарааллыг судлах: агаар үлээлт (<b>5 × эзэлхүүн</b>), асаагч (TFI), үндсэн дөл (MFTI), дөл хяналт (FFRT), түгжээ, <b>failsafe</b>; аюулгүйн хугацаануудыг тохируулж «Шалгах»-аар стандарттай тулгах; <b>гэмтэл</b> (дөл тасрах, хийн даралт, агаар, худал дөл, хавхлагын нэвчилт) оруулж зөв түгжиж байгааг баталгаажуулах.",
    kit: ["Уурын зуух + 5 МВт хийн шатаагч (сэнс, servo хаалт)", "Хийн шугам: гар хаалт, PS-хий, SV1/SV2 (A анги), VPS", "UV дөл мэдрэгч, асаагч трансформатор", "Аюулгүйн PLC (SIL 2), DI/DO модуль, HMI", "Инженерийн станц (SFC, ST, LD редактор)"],
    theory: "<p><b>Таймерууд:</b> TON — IN = 1 болсноос PT-ийн дараа Q = 1; TOF — IN = 0 болсноос PT хүртэл Q = 1 хэвээр; TP — урдах фронтод PT урттай импульс. <b>Тоолуурууд:</b> CTU — CU фронт бүрд CV + 1, Q = (CV ≥ PV); CTD — CD фронт бүрд CV − 1, Q = (CV ≤ 0), LD — PV ачаална.</p>" +
      "<p><b>SFC:</b> алхам (step, үйлдэлтэй) ба шилжилт (transition, нөхцөлтэй) ээлжилнэ; нэг идэвхтэй алхам → нөхцөл биелэхэд дараагийнх. Аюулгүйн функц нь бүх алхамд давхар (түгжээ) ажиллана.</p>" +
      "<p><b>BMS (NFPA 85/86, EN 746-2, EN 676, EN 298):</b> purge хугацаа t ≥ 5·V/Q<sub>агаар</sub> (≥ 25 % агаарын урсгалтай, агаар алдагдвал таймер тэглэнэ); TFI — асаагчийн аюулгүйн хугацаа, MFTI — үндсэн дөлийн; FFRT ≤ 1 с; хоёр цуваа SV (double block), VPS; бүх гаралт <b>failsafe</b> — тэжээл/утас тасрахад хаагдана, түгжээг зөвхөн гараар сэргээнэ.</p>" +
      "<p><b>Шатаагүй хий:</b> dc/dt = Q<sub>хий</sub>/V − (Q<sub>агаар</sub>/V)·c; CH₄-ийн LEL = 5 % → 500 м³/ц хий 10 м³ хайрцагт 1 с-д ≈ 28 % LEL нэмэгдэнэ. Иймээс MFTI богино байх ёстой.</p>",
    safety: "BMS-ийн аюулгүйн функцийг хэзээ ч тойрч (bypass) болохгүй; дөл мэдрэгчийг өөр дөл «харах»-аас хамгаал; хийн алдагдлыг сэнсгүйгээр асаахыг хориглоно; түгжээг шалтгааныг арилгасны дараа л сэргээнэ; ажиллагааны туршилтыг хийгүйгээр (хуурай) эхлээд хийнэ.",
    steps: ["SFC-ийн алхам, шилжилт, таймер/тоолуурын блоктой танилцаж «Асаах»-аар дарааллыг эхлүүлнэ", "Purge-ийн TON таймер, шаардлагатай хугацааг (5·V/Q) тооцоолно", "Асаагч (TP оч, TFI) ба үндсэн дөлийн (MFTI) аюулгүйн хугацааг ажиглана", "Ажиллагааны горимд гарч CTU асаалтын тоог шалгана", "Гэмтэл оруулж (дөл тасрах, хийн даралт г.м) түгжээ ажиллахыг шалгана", "Түгжээг сэргээж (Reset) өөр гэмтлүүдийг туршина", "«Шалгах»-аар тохиргоо ба туршилтын бүрэн байдлыг стандарттай тулгана"],
    params: [
      { k: "purge", n: "Purge таймер PT", u: "с", min: 5, max: 120, step: 1, v: 30 },
      { k: "vol", n: "Галын хайрцаг + утааны замын V", u: "м³", min: 4, max: 24, step: 1, v: 12 },
      { k: "tfi", n: "Асаагчийн TFI", u: "с", min: 2, max: 20, step: 1, v: 10 },
      { k: "mfti", n: "Үндсэн дөлийн MFTI", u: "с", min: 2, max: 15, step: 1, v: 5 },
      { k: "ffrt", n: "Дөл тасрах хариу FFRT", u: "с", min: 0.2, max: 4, step: 0.1, v: 1 },
      { k: "retry", n: "Давтан оролдлого (CTD PV−1)", min: 0, max: 3, step: 1, v: 1 },
      { k: "post", n: "Дараах үлээлт (TOF PT)", u: "с", min: 0, max: 60, step: 1, v: 15 },
      { k: "fault", n: "Гэмтэл оруулах", opts: [["none", "Гэмтэлгүй"], ["flameloss", "Ажиллагааны үед дөл тасрах"], ["gaslow", "Хийн даралт бага"], ["airloss", "Агаарын урсгал алдагдах (сэнс)"], ["scanner", "Дөл мэдрэгч «худал дөл»"], ["leak", "SV хавхлага нэвчдэг (VPS)"], ["noign", "Асаагч асахгүй (оч алга)"]], v: "none" },
    ],
    actions: [{ k: "start", n: "Асаах (дулааны хүсэлт)", icon: "play", pri: true }, { k: "stop", n: "Зогсоох", icon: "minus" }, { k: "reset", n: "Түгжээ сэргээх (Reset)", icon: "check" }, { k: "estop", n: "Аваарын зогсоол ⇄", icon: "bolt" }, { k: "spd", n: "Хурд ×1 ⇄ ×5", icon: "timer" }, { k: "check", n: "Шалгах (стандарт)", icon: "check" }],
    chart: { x: "t, с", y: "Дижитал дохио", type: "line", yr: [-0.2, 7.2], series: [{ n: "Сэнс", c: "#2563eb" }, { n: "PS агаар", c: "#0891b2" }, { n: "Оч", c: "#a855f7" }, { n: "Асаагчийн хавхлага", c: "#f59e0b" }, { n: "SV1·SV2", c: "#dc2626" }, { n: "Дөл (UV)", c: "#16a34a" }, { n: "Түгжээ", c: "#111827" }] },
    cols: ["t, с", "Алхам", "Шилжилт / үйл явдал", "LEL, %", "Тайлбар"],
    view: { pos: [-0.6, 6.8, 14.6], target: [-0.8, 1.7, -0.5] },
    reset() { X.plotClear(); X.result(null); tested = new Set(); init(); },
    onParam(k, v) {
      if (k === "purge") T1.purge.PT = +v; if (k === "tfi") T1.tfi.PT = +v; if (k === "mfti") T1.mfti.PT = +v; if (k === "post") T1.fan.PT = +v; if (k === "retry") { T1.rt.PV = +v + 1; T1.rt.run(false, true); }
      if (k === "purge" || k === "vol") X.step(1);
      if (k === "fault" && v !== "none") { X.note({ flameloss: "Ажиллагааны (S7) үед 2 с-ийн дараа дөл тасарна", gaslow: "Хийн даралт 80 мбар болно", airloss: "Сэнсний агаарын урсгал 15 % хүртэл буурна", scanner: "UV мэдрэгч дөлгүй үед дохио өгнө (self-check алдаа)", leak: "SV хавхлага нэвчинэ — VPS илрүүлэх ёстой", noign: "Асаагч трансформатор оч гаргахгүй" }[v]); X.step(4); }
    },
    onAction(k, down) {
      if (down === false) return;
      if (k === "start") { if (st === 9) { X.note("Түгжээтэй — эхлээд Reset", true); return; } dem = true; stopReq = false; X.step(0); }
      else if (k === "stop") { dem = false; stopReq = true; if (st >= 1 && st <= 6) { go(8, "STOP (асаалтын үед)"); } }
      else if (k === "reset") { if (st !== 9) { X.note("Түгжээ алга"); return; } if (estop) { X.note("E-stop идэвхтэй", true); return; } why = ""; dem = false; T1.rt.run(false, true); go(T1.fan.Q ? 8 : 0, "RESET (гараар)"); X.step(5); }
      else if (k === "estop") { estop = !estop; X.act("estop", { on: estop }); if (estop) { X.note("E-stop: бүх түлшний хавхлага хаагдана", true); if (st >= 1 && st <= 8) lockout("Аваарын зогсоол (E-stop)"); } }
      else if (k === "spd") { spd = spd === 1 ? 5 : 1; X.act("spd", { on: spd > 1, n: `Хурд ×${spd} ⇄` }); }
      else if (k === "check") check();
    },
    tick(dt) {
      sim(dt, spd, scan);
      const io = P.io;
      if (gP(dt)) { Hh.push(t, io.FAN ? 1 : 0, io.PSA ? 1 : 0, io.IGN ? 1 : 0, io.PV ? 1 : 0, io.SV1 && io.SV2 ? 1 : 0, io.FL ? 1 : 0, st === 9 ? 1 : 0); const t0 = t - 120; for (let i = 0; i < 7; i++) X.plotSet(i, Hh.ser(i, t0).map((p) => [p[0], i + 0.75 * p[1]])); }
      if (gD(dt)) { drawSFC(); drawHMIsmall(); IOL.forEach(([kk, l]) => l.set(!!io[kk])); svs[0].set(!!io.SV1); svs[1].set(!!io.SV2); uvL.set(!!io.FL); }
      flame.visible = P.mainF; pil.visible = P.pilotF; spark.visible = !!io.IGN && Math.sin(t * 60) > 0; if (P.mainF) flame.scale.set(1, 0.9 + 0.1 * Math.sin(t * 23), 1);
      flM.emissiveIntensity = boom > 0 ? 4 : 1.6; if (boom > 0) { flame.visible = true; flame.scale.set(1.6, 1.8, 1.6); }
      fanW.rotation.z += dt * (P.fan ? 25 : 0); smoke.set(P.fan ? P.Qa / QA * (P.mainF ? 1 : 0.5) : 0); smoke.tick(dt); fG.set((io.PV || io.SV1) && !io.POC, io.SV1 ? 2.5 : 0.8); fG.tick(dt);
      setL(lbS, `${STEPS[st][0]} ${STEPS[st][1]}`); setL(lbL, P.c > 1 ? `Шатаагүй хий ${nf(P.c, 0)} % LEL` : "");
    },
    read() {
      return [["Идэвхтэй алхам", `${STEPS[st][0]} ${STEPS[st][1]}`], ["Алхамд байх хугацаа", nf(stT, 1), "с"], ["Purge ET / PT", `${nf(T1.purge.ET, 1)} / ${X.p.purge}`, "с"], ["Шаардлагатай purge", nf(req(), 0), "с"], ["Агаарын урсгал", nf(P.Qa * 3600, 0), "м³/ц"], ["Хаалтын байрлал", nf(P.d * 100, 0), "%"], ["Хийн даралт", nf(P.pg, 0), "мбар"],
        ["Дөл", P.mainF ? "үндсэн" : P.pilotF ? "асаагч" : "байхгүй"], ["Шатаагүй хий", nf(P.c, 1), "% LEL"], ["CTU асаалт", T1.st.CV], ["CTD үлдсэн оролдлого", T1.rt.CV], ["Түгжээний шалтгаан", why || "—"], ["Туршсан гэмтэл", `${tested.size} / 6`]];
    },
    busy: () => true,
    snap: () => ({ st, stT, t, dem, why, P, tested: [...tested], cnt: T1.st.CV }),
    load(d) { if (!d || !d.P) return; st = clamp(+d.st || 0, 0, 9); stT = +d.stT || 0; t = +d.t || 0; dem = !!d.dem; why = String(d.why || ""); P = Object.assign({}, P, d.P, { io: Object.assign({}, d.P.io || {}) }); tested = new Set(Array.isArray(d.tested) ? d.tested : []); T1.st.CV = +d.cnt || 0; },
  };
  return I;
};

/* ======================= tune — PID тохируулга: FOPDT таних, ZN, CC, λ/IMC, SIMC, Боде ======================= */
ME.tune = (X) => {
  const PR = {
    lag: { n: "Цахилгаан халаагч (олон багтаамж, θ/T бага)", K: 1.5, Ts: [60, 8, 3], th: 4, u0: 30 },
    hx: { n: "Уур–усны дулаан солилцуур (θ/T дунд)", K: 0.8, Ts: [30, 10], th: 8, u0: 40 },
    dead: { n: "Тээвэрлэлтийн хоолой (саатал давамгай)", K: 1.2, Ts: [20], th: 30, u0: 35 },
  };
  const H = 0.25, SPD = 20, R = rng(3313), Hh = Hist(1600), gD = gate(4), gP = gate(4), gN = gate(10);
  const PID = makePID({ form: "PI", Kc: 1, Ti: 60, Td: 0, aw: "bc" });
  const pr = () => PR[X.p.proc] || PR.lag;
  let G = null, t = 0, auto = true, sp = 45, dist = 0, mode = "run", ol = null, rel = null, id = null, ku = null, cmp = null, scr2m = "resp", test = null, nz = 0, sim = stepper(H);
  const sumT = () => pr().Ts.reduce((a, b) => a + b, 0) + pr().th;
  function init() {
    const p = pr(); G = Proc(p.K, p.Ts, p.th, H); G.reset(p.u0); t = 0; sp = p.K * p.u0; dist = 0; mode = "run"; ol = null; rel = null; id = null; ku = null; cmp = null; test = null; scr2m = "resp";
    auto = true; PID.init(p.u0); applyTune(); Hh.clear(); X.act("am", { on: false });
  }
  function applyTune() { PID.form = X.p.form; PID.Kc = +X.p.Kc; PID.Ti = +X.p.Ti; PID.Td = X.p.form === "PID" ? +X.p.Td : 0; }
  // тохируулгын дүрэм: m — арга, f — "PI"/"PID", (K, T, θ) эсвэл (Ku, Pu), λ
  function rule(m, f, M, U, lam) {
    const pid = f === "PID", K = M?.K, T = M?.T, th = Math.max(M?.th || 0, 0.5), r = th / (T || 1);
    if (m === "zn_c") { if (!U) return null; return pid ? { Kc: 0.6 * U.Ku, Ti: U.Pu / 2, Td: U.Pu / 8 } : { Kc: 0.45 * U.Ku, Ti: U.Pu / 1.2, Td: 0 }; }
    if (!M) return null;
    if (m === "zn_o") return pid ? { Kc: 1.2 * T / (K * th), Ti: 2 * th, Td: 0.5 * th } : { Kc: 0.9 * T / (K * th), Ti: 3.33 * th, Td: 0 };
    if (m === "cc") return pid ? { Kc: (T / (K * th)) * (4 / 3 + r / 4), Ti: th * (32 + 6 * r) / (13 + 8 * r), Td: 4 * th / (11 + 2 * r) } : { Kc: (T / (K * th)) * (0.9 + r / 12), Ti: th * (30 + 3 * r) / (9 + 20 * r), Td: 0 };
    if (m === "imc") return pid ? { Kc: (T + th / 2) / (K * (lam + th / 2)), Ti: T + th / 2, Td: T * th / (2 * T + th) } : { Kc: T / (K * (lam + th)), Ti: T, Td: 0 };
    if (m === "simc") return { Kc: T / (K * 2 * th), Ti: Math.min(T, 8 * th), Td: 0 }; // τc = θ («хурдан, хүчтэй» SIMC)
    return null;
  }
  const MN = { zn_o: "Зиглер–Николс (нээлттэй)", zn_c: "Зиглер–Николс (хаалттай, Ku)", cc: "Коэн–Кун", imc: "Лямбда / IMC", simc: "SIMC (Скогестад, τc = θ)" };
  const model = () => id ? (X.p.id === "tan" ? id.tan : id.two) : null;
  // давтамжийн шинж: L(jω) = C(jω)·G(jω); GM, PM, ω_c, ω₁₈₀
  function loopFR(tu) {
    const p = pr(), out = [], N = 10; let wc = null, pm = null, w180 = null, gm = null, prev = null;
    for (let i = 0; i <= 220; i++) {
      const w = 10 ** (-4 + i * 5 / 220), [gm0, gp] = G.fr(w), Td = tu.Td || 0;
      const re = 1, im = -1 / (w * tu.Ti) + (Td ? w * Td / (1 + (w * Td / N) ** 2) : 0), re2 = re + (Td ? (w * Td) ** 2 / N / (1 + (w * Td / N) ** 2) : 0);
      const cm = tu.Kc * Math.hypot(re2, im), cp = Math.atan2(im, re2), m = gm0 * cm, ph = (gp + cp) * 180 / Math.PI;
      out.push([w, 20 * Math.log10(Math.max(m, 1e-9)), ph]);
      if (prev) { if (wc == null && prev[1] >= 0 && 20 * Math.log10(m) < 0) { wc = w; pm = 180 + ph; } if (w180 == null && prev[2] > -180 && ph <= -180) { w180 = w; gm = -20 * Math.log10(m); } }
      prev = [w, 20 * Math.log10(Math.max(m, 1e-9)), ph];
    }
    return { pts: out, wc, pm, w180, gm };
  }
  function kuModel() { let lo = 1e-4, hi = 10; for (let i = 0; i < 60; i++) { const m = Math.sqrt(lo * hi); if (G.fr(m)[1] > -Math.PI) lo = m; else hi = m; } const w = Math.sqrt(lo * hi); return { Ku: 1 / G.fr(w)[0], Pu: TAU / w }; }
  // хаалттай контурыг хурдан (offline) симуляцлах: SP +10 % (t = 0), оролтын эвдрэл −10 % (t = Tt/2)
  function simCL(tu, form) {
    const p = pr(), g = Proc(p.K, p.Ts, p.th, 0.5), c = makePID({ form, Kc: tu.Kc, Ti: tu.Ti, Td: tu.Td || 0, aw: "bc" }), Tt = Math.max(300, 12 * sumT()), y0 = p.K * p.u0;
    g.reset(p.u0); c.init(p.u0); const r1 = y0 + 10, A = Perf(), B = Perf(), pts = []; A.start(0, r1, y0, "sp"); let tt = 0;
    while (tt < Tt) { const d = tt >= Tt / 2 ? -10 : 0; if (tt >= Tt / 2 && !B.on) { A.on = false; B.start(tt, r1, g.y, "ld", 0.2); } const u = c.step(r1, g.y, 0.5); const y = g.step(u + d); tt += 0.5; A.add(tt, r1, y, 0.5); B.add(tt, r1, y, 0.5); if ((tt * 2) % 4 === 0) pts.push([tt, y - y0]); }
    return { iae1: A.iae, ise1: A.ise, os: A.os, ts: A.ts, iae2: B.iae, dev2: B.dev, pts };
  }
  function stepOnce(h) {
    const p = pr(), pv = G.y + nz;
    let u;
    if (mode === "relay") { const e = sp - pv, eps = 0.3; if (e > eps) rel.s = 1; else if (e < -eps) rel.s = -1; u = rel.b + rel.s * rel.d;
      if (rel.s !== rel.ps) { rel.sw.push(t); rel.ps = rel.s; } if (rel.sw.length >= 3) { rel.mx = Math.max(rel.mx, pv); rel.mn = Math.min(rel.mn, pv); }
      if (rel.sw.length >= 11) finishRelay(); }
    else { PID.auto = auto; u = PID.step(sp, pv, h); }
    G.step(clamp(u, 0, 100) + dist); PID.opv = u; t += h;
    if (ol) { ol.pts.push([t - ol.t0, G.y]); if (t - ol.t0 >= ol.T) finishOL(); }
    if (test) { test.A.add(t, sp, G.y, h); if (test.ph === 1 && t - test.t0 >= test.T / 2) { test.ph = 2; dist = -10; test.B.start(t, sp, G.y, "ld", 0.2); } if (test.ph === 2) test.B.add(t, sp, G.y, h); if (t - test.t0 >= test.T) finishTest(); }
  }
  function finishOL() {
    const p = pr(), d = ol, pts = d.pts, y0 = d.y0, yI = pts.slice(-8).reduce((a, q) => a + q[1], 0) / 8, dy = yI - y0, K = dy / d.du;
    let best = { m: 0 }; for (let i = 6; i < pts.length - 6; i++) { const m = (pts[i + 6][1] - pts[i - 6][1]) / (pts[i + 6][0] - pts[i - 6][0]); if (m * Math.sign(dy) > best.m * Math.sign(dy) || !best.i) best = { m, i }; }
    const [ti, yi] = pts[best.i] || [0, y0], m = best.m || 1e-6, thT = Math.max(0, ti - (yi - y0) / m), TT = Math.max(0.5, dy / m);
    const at = (f) => { const yt = y0 + f * dy; for (const q of pts) if ((q[1] - yt) * Math.sign(dy) >= 0) return q[0]; return NaN; }, t28 = at(0.283), t63 = at(0.632);
    const T2 = 1.5 * (t63 - t28), th2 = Math.max(0, t63 - T2);
    id = { tan: { K, T: TT, th: thT }, two: { K, T: T2, th: th2 }, y0, yI, ti, yi, m, t28, t63, pts };
    X.row(["FOPDT: тангенс", `K = ${nf(K, 3)}`, `T = ${nf(TT, 1)}`, `θ = ${nf(thT, 1)}`, `θ/T = ${nf(thT / TT, 2)}`, "—", "—", "—", "—"]);
    X.row(["FOPDT: 28.3/63.2 %", `K = ${nf(K, 3)}`, `T = ${nf(T2, 1)}`, `θ = ${nf(th2, 1)}`, `θ/T = ${nf(th2 / T2, 2)}`, "—", "—", "—", "—"]);
    ol = null; mode = "run"; scr2m = "resp"; X.step(1); X.note(`Танилт: K = ${nf(K, 2)}, T = ${nf(TT, 0)}…${nf(T2, 0)} с, θ = ${nf(thT, 1)}…${nf(th2, 1)} с`);
  }
  function finishRelay() {
    const sw = rel.sw, per = [(sw[10] - sw[8]), (sw[8] - sw[6]), (sw[6] - sw[4])], Pu = per.reduce((a, b) => a + b, 0) / per.length, a = (rel.mx - rel.mn) / 2, Ku = 4 * rel.d / (Math.PI * Math.max(a, 1e-3)), km = kuModel();
    ku = { Ku, Pu }; mode = "run"; auto = true; PID.init(rel.b); rel = null;
    X.row(["Реле туршилт", `Ku = ${nf(Ku, 2)}`, `Pu = ${nf(Pu, 1)}`, `a = ${nf(a, 2)} %`, `модель: Ku ${nf(km.Ku, 2)}, Pu ${nf(km.Pu, 1)}`, "—", "—", "—", "—"]);
    X.step(2); X.note(`Реле (Åström–Hägglund): Ku = 4d/(πa) = ${nf(Ku, 2)}, Pu = ${nf(Pu, 1)} с`);
  }
  function finishTest() {
    const A = test.A, B = test.B, tu = { Kc: PID.Kc, Ti: PID.Ti, Td: PID.Td }, fr = loopFR(tu); dist = 0; sp = test.sp0; test = null;
    X.row([`Амьд тест: ${X.p.method === "man" ? "гараар" : MN[X.p.method]}`, nf(tu.Kc, 2), nf(tu.Ti, 1), nf(tu.Td, 1), nf(A.iae, 0), nf(B.iae, 0), nf(A.os, 1), nf(A.ts, 0), `${fr.gm != null ? nf(fr.gm, 1) : "∞"} / ${fr.pm != null ? nf(fr.pm, 0) : "—"}`]);
    X.step(4); X.note("Тест дууслаа: SP үсрэлт + ачааллын эвдрэл");
  }
  /* ---- 3D: сургалтын процессын стенд ---- */
  const bench = new T.Group(); X.add(bench, -3.2, 0, -1.0);
  bench.add(X.rbox(6.2, 0.9, 2.2, 0.05, "#cbd5e1", { r: 0.6 })); const top = X.box(6.4, 0.08, 2.4, "#475569"); top.position.y = 0.9; bench.add(top);
  const heat = X.rbox(1.4, 1.5, 1.0, 0.06, "#e5e7eb", { r: 0.5 }); heat.position.set(-2.0, 0.98, -0.3); bench.add(heat);
  const coilM = own(X, "#3f1d1d", { e: "#ff4d1a", ei: 0, r: 0.6 }); for (let i = 0; i < 4; i++) { const c = new T.Mesh(new T.TorusGeometry(0.22, 0.03, 6, 20), coilM); c.position.set(-2.0, 1.4 + i * 0.22, 0.21); bench.add(c); }
  const tubeL = X.cyl(0.07, 0.07, 3.2, "#b45309", { m: 0.6 }); tubeL.rotation.z = -Math.PI / 2; tubeL.position.set(-1.3, 1.7, -0.3); bench.add(tubeL);
  const tc = xmtr(X, { s: 0.75, c: "#dc2626" }); tc.g.position.set(1.9, 1.75, -0.3); bench.add(tc.g);
  const ssr = X.box(0.5, 0.35, 0.3, "#111827"); ssr.position.set(-0.3, 0.98, 0.6); bench.add(ssr); const ssrL = lamp(X, "#f59e0b", 0.05); ssrL.g.position.set(-0.3, 1.2, 0.76); bench.add(ssrL.g);
  const fl = pulses(X, [[-4.5, 1.7, -1.3], [-1.6, 1.7, -1.3]], 12, 0.085, "#fb923c");
  X.tag(heat, "Сургалтын процессын стенд: халаагч → дамжуулах хоолой (саатал) → мэдрэгч; процессын төрлийг сонгоно");
  X.tag(tc.g, "TT-701 температур хувиргагч 4–20 мА"); X.tag(ssr, "Тиристор реле (SSR), 0–100 % OP");
  const cs = console3D(X, [[3.0, 1.9, 900], [3.0, 1.9, 900]]); X.add(cs.g, 3.3, 0, 1.2, -0.42); const [s1, s2] = cs.scr;
  X.tag(cs.g, "Инженерийн станц: тренд/faceplate (зүүн), танилт/Боде/харьцуулалт (баруун)");
  const lbS = X.label("", [-3.2, 3.2, -1.0]);
  /* ---- дэлгэц ---- */
  function draw1() { s1.set((c, W, Hh2) => {
    const m = mode === "relay" ? "RELAY" : ol ? "MAN (үсрэлт)" : auto ? "AUTO" : "MAN";
    c.fillStyle = "#334155"; c.fillRect(0, 0, W, 36); txt(c, `TIC-701 · ${pr().n}`, 12, 18, { f: F(17, 800), c: "#f8fafc" });
    face(c, 8, 42, 170, Hh2 - 48, { tag: "TIC-701", desc: `${X.p.form} ${nf(PID.Kc, 2)}/${nf(PID.Ti, 0)}/${nf(PID.Td, 0)}`, unit: "%", lo: 0, hi: 100, pv: G.y, sp, op: clamp(PID.opv ?? PID.op, 0, 100), mode: m, dec: 1, sat: PID.sat !== 0 });
    trend(c, 184, 40, W - 190, Hh2 - 44, Hh, { win: Math.max(240, 14 * sumT()), leg: ["SP","PV"], leg2: ["OP"], top: [[0, "#1d4ed8", [8, 5], 2], [1, "#111827"]], bot: [[2, "#16a34a"]], yl: "PV, %", xl: "t, с", fs: 13, split: 0.64 });
  }); }
  function draw2() { s2.set((c, W, Hh2) => {
    c.fillStyle = "#334155"; c.fillRect(0, 0, W, 36);
    if (scr2m === "bode") {
      const tu = { Kc: PID.Kc, Ti: PID.Ti, Td: PID.Td }, fr = loopFR(tu); txt(c, `Боде: L(jω) = C·G · GM ${fr.gm != null ? nf(fr.gm, 1) + " дБ" : "∞"} · PM ${fr.pm != null ? nf(fr.pm, 0) + "°" : "—"}`, 12, 18, { f: F(17, 800), c: "#f8fafc" });
      const lines = fr.wc ? [{ x: fr.wc, n: "ω_c", c: "#16a34a" }] : []; if (fr.w180) lines.push({ x: fr.w180, n: "ω₁₈₀", c: "#dc2626" });
      gplot(c, 6, 40, W - 12, (Hh2 - 44) / 2, [{ pts: fr.pts.map((p) => [p[0], p[1]]), c: "#2563eb" }], { logx: true, xr: [1e-4, 10], yr: [-60, 60], yl: "|L|, дБ", fs: 13, lines: lines.concat([{ y: 0, c: "#94a3b8" }]), b: 18, bg: "#f8fafc" });
      gplot(c, 6, 40 + (Hh2 - 44) / 2, W - 12, (Hh2 - 44) / 2, [{ pts: fr.pts.map((p) => [p[0], Math.max(p[2], -720)]), c: "#7c3aed" }], { logx: true, xr: [1e-4, 10], yr: [-360, 0], yl: "∠L, °", xl: "ω, рад/с", fs: 13, lines: lines.concat([{ y: -180, n: "−180°", c: "#dc2626" }]), bg: "#f8fafc" });
      return;
    }
    if (scr2m === "cmp" && cmp) {
      txt(c, "Тохируулгын аргуудын харьцуулалт: SP +10 %, дараа нь ачаалал −10 %", 12, 18, { f: F(16, 800), c: "#f8fafc" });
      const col = ["#2563eb", "#dc2626", "#16a34a", "#d97706", "#7c3aed"];
      gplot(c, 6, 40, W - 12, Hh2 - 44, cmp.map((r, i) => ({ pts: r.sim.pts, c: col[i % 5], w: 2.4 })), { yl: "Δy, %", xl: "t, с", fs: 13, bg: "#f8fafc", yr: [-4, 16], lines: [{ y: 10, c: "#94a3b8" }],
        over: (sx, sy, X0, Y0) => cmp.forEach((r, i) => { c.fillStyle = col[i % 5]; c.fillRect(X0 + 10, Y0 + 10 + i * 22, 14, 10); txt(c, `${r.n}: IAE ${nf(r.sim.iae1, 0)}+${nf(r.sim.iae2, 0)}`, X0 + 30, Y0 + 15 + i * 22, { f: F(13, 700), halo: "#f8fafc" }); }) });
      return;
    }
    txt(c, "Үсрэлтийн хариугаар FOPDT таних", 12, 18, { f: F(17, 800), c: "#f8fafc" });
    const src = ol ? ol : id; if (!src) { txt(c, "«Нээлттэй үсрэлт» → MAN, OP +10 %", W / 2, Hh2 / 2, { f: F(18, 700), a: "center", c: "#475569" }); return; }
    const pts = src.pts, y0 = src.y0; const S = [{ pts, c: "#111827", w: 2.5 }];
    if (id && !ol) { const M = id; const tl = [[M.tan.th, y0], [M.tan.th + M.tan.T, M.yI]]; S.push({ pts: tl, c: "#dc2626", w: 2, dash: [6, 4] });
      const pr2 = []; for (let i = 0; i <= 80; i++) { const tt = i / 80 * pts[pts.length - 1][0]; pr2.push([tt, tt < M.two.th ? y0 : y0 + (M.yI - y0) * (1 - Math.exp(-(tt - M.two.th) / M.two.T))]); } S.push({ pts: pr2, c: "#2563eb", w: 2, dash: [3, 3] }); }
    gplot(c, 6, 40, W - 12, Hh2 - 44, S, { leg: id && !ol ? [["хэмжсэн", "#111827"], ["тангенс", "#dc2626"], ["FOPDT 28/63 %", "#2563eb"]] : null, xl: "t − t₀, с", yl: "PV, %", fs: 13, bg: "#f8fafc", lines: id && !ol ? [{ x: id.t28, n: "28.3 %", c: "#0891b2" }, { x: id.t63, n: "63.2 %", c: "#0891b2" }, { y: id.yI, c: "#94a3b8" }] : [] });
    if (id && !ol) txt(c, `тангенс: K ${nf(id.tan.K, 2)} T ${nf(id.tan.T, 0)} θ ${nf(id.tan.th, 1)}   ·   28/63 %: T ${nf(id.two.T, 0)} θ ${nf(id.two.th, 1)}`, W / 2, Hh2 - 64, { f: F(14, 800), a: "center", halo: "#f8fafc" });
  }); }
  function apply() {
    const m = X.p.method; if (m === "man") { X.note("«Гараар» горим: Kc, Ti, Td-г гулсуураар тохируул"); return; }
    const tu = rule(m, X.p.form, model(), ku, +X.p.lam); if (!tu) { X.note(m === "zn_c" ? "Эхлээд реле туршилтаар Ku, Pu-г тодорхойлно" : "Эхлээд нээлттэй үсрэлтээр FOPDT-г танина", true); return; }
    X.setParam("Kc", +clamp(tu.Kc, 0.05, 20).toFixed(2)); X.setParam("Ti", +clamp(tu.Ti, 1, 600).toFixed(1)); X.setParam("Td", +clamp(tu.Td || 0, 0, 120).toFixed(1)); applyTune();
    X.note(`${MN[m]}: Kc = ${nf(tu.Kc, 2)}, Ti = ${nf(tu.Ti, 1)} с, Td = ${nf(tu.Td || 0, 1)} с`); X.step(3);
  }
  function compare() {
    const M = model(); if (!M) { X.note("Эхлээд FOPDT-г танина (нээлттэй үсрэлт)", true); return; }
    cmp = []; for (const m of ["zn_o", "zn_c", "cc", "imc", "simc"]) { const f = m === "simc" ? "PI" : X.p.form, tu = rule(m, f, M, ku, +X.p.lam); if (!tu) continue; const sm = simCL(tu, f), fr = loopFR(tu); cmp.push({ n: MN[m].split(" (")[0] + (m === "zn_c" ? " (Ku)" : ""), tu, sim: sm, fr });
      X.row([MN[m] + ` · ${f}`, nf(tu.Kc, 2), nf(tu.Ti, 1), nf(tu.Td, 1), nf(sm.iae1, 0), nf(sm.iae2, 0), nf(sm.os, 1), nf(sm.ts, 0), `${fr.gm != null ? nf(fr.gm, 1) : "∞"} / ${fr.pm != null ? nf(fr.pm, 0) : "—"}`]); }
    scr2m = "cmp"; X.step(5); X.step(6);
    const b = cmp.reduce((a, r) => (r.sim.iae1 + r.sim.iae2 < a.sim.iae1 + a.sim.iae2 ? r : a)), z = cmp.find((r) => r.n.startsWith("Зиглер"));
    X.result(`Нийт IAE хамгийн бага: <b>${b.n}</b> (Kc ${nf(b.tu.Kc, 2)}, Ti ${nf(b.tu.Ti, 0)} с) — IAE ${nf(b.sim.iae1 + b.sim.iae2, 0)}, хэт тохируулга ${nf(b.sim.os, 0)} %, PM ${b.fr.pm != null ? nf(b.fr.pm, 0) : "—"}°. ` +
      (z ? `Зиглер–Николс түрэмгий (¼ бууралт: хэт тохируулга ${nf(z.sim.os, 0)} %, GM ${z.fr.gm != null ? nf(z.fr.gm, 1) : "∞"} дБ). ` : "") + `λ/IMC, SIMC нь λ-гаар хурд ↔ тогтворжилтын нөөцийг шууд тохируулна (зөвлөмж GM ≥ 6 дБ, PM 45–60°).`);
  }
  const I = {
    title: "PID тохируулга: үсрэлтийн хариугаар FOPDT таних, Зиглер–Николс, Коэн–Кун, лямбда/IMC, SIMC; IAE харьцуулалт, Боде, тогтворжилтын нөөц",
    goal: "Процессын <b>нээлттэй үсрэлтийн хариу</b>-гаар <b>FOPDT (K, T, θ)</b> загварыг тангенс ба 28.3/63.2 %-ийн аргаар таних; <b>реле туршилт</b>-аар хязгаарын ашиг Ku ба үе Pu-г олох; <b>Зиглер–Николс</b> (нээлттэй/хаалттай), <b>Коэн–Кун</b>, <b>лямбда/IMC</b>, <b>SIMC</b> дүрмээр тохируулгыг тооцоолж <b>IAE, ISE, хэт тохируулга</b>-аар харьцуулах; <b>Боде диаграмм</b> дээр ашиг ба фазын нөөцийг тодорхойлох.",
    kit: ["Процессын сургалтын стенд (халаагч, хоолой, мэдрэгч — 3 төрлийн динамик)", "Тиристор реле, TT-701 хувиргагч", "PID контроллер (ISA хэлбэр, D-шүүлтүүртэй)", "Инженерийн станц: тренд, Боде"],
    theory: "<p><b>FOPDT:</b> G(s) = K·e<sup>−θs</sup>/(Ts + 1). <b>Тангенс арга</b> (ZN): гулзайлтын цэгийн шүргэгч суурь шугамыг θ-д, тогтвортой утгыг θ + T-д огтолно. <b>Хоёр цэгийн</b> (Smith): T = 1.5(t<sub>63.2</sub> − t<sub>28.3</sub>), θ = t<sub>63.2</sub> − T. K = Δy/Δu.</p>" +
      "<p><b>Реле туршилт:</b> u = b ± d → тогтмол хэлбэлзэл a, үе Pu; Ku ≈ 4d/(πa) (тодорхойлох функц).</p>" +
      "<p><b>Дүрэм</b> (PI / PID): ZN нээлттэй K<sub>c</sub> = 0.9T/(Kθ), T<sub>i</sub> = 3.33θ / 1.2T/(Kθ), 2θ, 0.5θ; ZN хаалттай 0.45Ku, Pu/1.2 / 0.6Ku, Pu/2, Pu/8; Коэн–Кун K<sub>c</sub> = (T/Kθ)(0.9 + θ/12T) …; <b>λ/IMC</b> K<sub>c</sub> = T/(K(λ + θ)), T<sub>i</sub> = T; <b>SIMC</b> K<sub>c</sub> = T/(K(τ<sub>c</sub> + θ)), T<sub>i</sub> = min(T, 4(τ<sub>c</sub> + θ)), τ<sub>c</sub> = θ — «хурдан, хүчтэй».</p>" +
      "<p><b>Нөөц:</b> L(jω) = C(jω)G(jω); фазын нөөц PM = 180° + ∠L(ω<sub>c</sub>) (|L| = 1), ашгийн нөөц GM = −20lg|L(ω₁₈₀)|. Зөвлөмж: GM ≥ 6 дБ, PM ≥ 45°. ZN нь ¼ бууралттай (PM ≈ 20–30°) — ихэвчлэн хэт түрэмгий.</p>",
    safety: "Нээлттэй үсрэлт ба реле туршилтын үед процессын хязгаарыг (температур, даралт) урьдчилан тогтоож, үсрэлтийн хэмжээг (5–10 %) аюулгүй байлгах; Ku-г тогтворгүйн хязгаарт удаан барихгүй; үйлдвэрт тохируулгыг шилжилтийн дараа MAN → AUTO bumpless шилжүүлнэ.",
    steps: ["Процессыг сонгож MAN горимд «Нээлттэй үсрэлт» (OP +10 %) хийнэ", "Хариуны муруйгаас K, T, θ-г тангенс ба 28.3/63.2 %-ийн аргаар танина", "Реле туршилтаар Ku, Pu-г тодорхойлно (загварын утгатай тулгана)", "Арга сонгож тохируулгыг тооцоолж хэрэглэнэ", "SP үсрэлт + ачааллын эвдрэлээр амьд тест хийж IAE-г бүртгэнэ", "Бүх аргыг харьцуулах хүснэгт, графикийг гаргана", "Боде диаграммаас GM, PM-ийг уншиж λ-г тааруулна"],
    params: [
      { k: "proc", n: "Процесс", opts: Object.entries(PR).map(([k, v]) => [k, v.n]), v: "lag" },
      { k: "form", n: "Зохицуулагч", opts: [["PI", "PI"], ["PID", "PID (ISA, D-шүүлтүүр N = 10)"]], v: "PI" },
      { k: "id", n: "FOPDT таних арга", opts: [["tan", "Тангенс (ZN)"], ["two", "Хоёр цэг 28.3/63.2 %"]], v: "two" },
      { k: "method", n: "Тохируулгын арга", opts: [["zn_o", "Зиглер–Николс (нээлттэй)"], ["zn_c", "Зиглер–Николс (хаалттай, Ku)"], ["cc", "Коэн–Кун"], ["imc", "Лямбда / IMC"], ["simc", "SIMC (Скогестад)"], ["man", "Гараар"]], v: "imc" },
      { k: "lam", n: "λ — IMC-ийн хаалттай контурын τ", u: "с", min: 2, max: 200, step: 1, v: 30 },
      { k: "Kc", n: "Kc", min: 0.05, max: 20, step: 0.01, v: 1 },
      { k: "Ti", n: "Ti", u: "с", min: 1, max: 600, step: 0.5, v: 60 },
      { k: "Td", n: "Td", u: "с", min: 0, max: 120, step: 0.5, v: 0 },
    ],
    actions: [{ k: "ol", n: "Нээлттэй үсрэлт (OP +10 %)", icon: "play", pri: true }, { k: "relay", n: "Реле туршилт (Ku, Pu)", icon: "shuffle" }, { k: "apply", n: "Тохируулга тооцоолж хэрэглэх", icon: "check" }, { k: "test", n: "Амьд тест: SP + эвдрэл", icon: "bolt" }, { k: "cmp", n: "Бүх аргыг харьцуулах", icon: "rec" }, { k: "bode", n: "Боде, GM/PM", icon: "timer" }],
    chart: { x: "t, с", y: "%", type: "line", series: [{ n: "SP", c: "#1d4ed8" }, { n: "PV", c: "#111827" }, { n: "OP", c: "#16a34a" }] },
    cols: ["Арга / үйлдэл", "Kc", "Ti, с", "Td, с", "IAE (SP)", "IAE (ачаалал)", "Хэт тохир., %", "t_s, с", "GM, дБ / PM, °"],
    view: { pos: [0.2, 6.4, 13.4], target: [-0.3, 1.8, -0.5] },
    reset() { X.plotClear(); X.result(null); init(); },
    onParam(k, v) {
      if (k === "proc") { X.clearRows(); init(); X.result(null); return; }
      if (k === "Kc" || k === "Ti" || k === "Td" || k === "form") { applyTune(); if (k !== "form") X.setParam("method", "man"); }
      if (k === "method" || k === "lam" || k === "id") { if (X.p.method !== "man" && (model() || ku)) apply(); }
    },
    onAction(k, down) {
      if (down === false) return; const p = pr();
      if (k === "ol") { if (mode === "relay") return; auto = false; PID.auto = false; const u0 = clamp(PID.op, 0, 90); PID.man = u0 + 10; ol = { t0: t, y0: G.y, du: 10, T: 6 * sumT(), pts: [] }; X.act("am", { on: true }); X.note(`MAN: OP ${nf(u0, 0)} → ${nf(u0 + 10, 0)} % — хариуг ${nf(ol.T, 0)} с бүртгэнэ`); X.step(0); scr2m = "resp"; }
      else if (k === "relay") { if (ol) { X.note("Нээлттэй үсрэлт дуусахыг хүлээнэ", true); return; } sp = G.y; rel = { b: clamp(PID.op, 15, 85), d: 8, s: 1, ps: 1, sw: [], mx: -1e9, mn: 1e9 }; mode = "relay"; X.note("Реле: u = b ± 8 % (Åström–Hägglund)"); }
      else if (k === "apply") { apply(); auto = true; PID.auto = true; X.act("am", { on: false }); }
      else if (k === "test") { if (ol || mode === "relay") { X.note("Өмнөх туршилт дуусахыг хүлээнэ", true); return; } auto = true; X.act("am", { on: false }); const T0 = Math.max(240, 12 * sumT()); test = { t0: t, T: T0, ph: 1, sp0: sp, A: Perf(), B: Perf() }; sp = sp + 10; test.A.start(t, sp, G.y, "sp"); X.note(`Тест: SP +10 %, ${nf(T0 / 2, 0)} с-ийн дараа оролтод −10 % эвдрэл`); }
      else if (k === "cmp") compare();
      else if (k === "bode") { scr2m = "bode"; const fr = loopFR({ Kc: PID.Kc, Ti: PID.Ti, Td: PID.Td }); X.step(6); X.note(`GM = ${fr.gm != null ? nf(fr.gm, 1) + " дБ" : "∞"}, PM = ${fr.pm != null ? nf(fr.pm, 0) + "°" : "—"}, ω_c = ${fr.wc ? nf(fr.wc, 4) : "—"} рад/с`, fr.pm != null && fr.pm < 30); }
    },
    tick(dt) {
      if (gN(dt)) nz = R.g() * 0.05;
      sim(dt, SPD, stepOnce);
      if (gP(dt)) { Hh.push(t, sp, G.y, clamp(PID.opv ?? PID.op, 0, 100)); const t0 = t - Math.max(240, 14 * sumT()); X.plotSet(0, Hh.ser(0, t0)); X.plotSet(1, Hh.ser(1, t0)); X.plotSet(2, Hh.ser(2, t0)); }
      if (gD(dt)) { draw1(); draw2(); coilM.emissiveIntensity = clamp((PID.opv ?? PID.op) / 100, 0, 1) * 2; ssrL.set((PID.opv ?? PID.op) > 1); }
      fl.set(true, 0.3 + clamp(PID.opv ?? 0, 0, 100) / 60); fl.tick(dt);
      setL(lbS, mode === "relay" ? `РЕЛЕ: ${rel ? rel.sw.length : 0}/11 сэлгэлт` : ol ? `Үсрэлт: ${nf(t - ol.t0, 0)}/${nf(ol.T, 0)} с` : test ? `Тест ${nf(t - test.t0, 0)}/${nf(test.T, 0)} с` : `PV ${nf(G.y, 1)} %`);
    },
    read() {
      const M = model(), fr = loopFR({ Kc: PID.Kc, Ti: PID.Ti, Td: PID.Td }), km = kuModel();
      return [["SP / PV", `${nf(sp, 1)} / ${nf(G.y, 2)}`, "%"], ["OP", nf(PID.opv ?? PID.op, 1), "%"], ["Горим", mode === "relay" ? "РЕЛЕ" : ol ? "MAN үсрэлт" : auto ? "AUTO" : "MAN"],
        ["K (танилт)", M ? nf(M.K, 3) : "—"], ["T (танилт)", M ? nf(M.T, 1) : "—", "с"], ["θ (танилт)", M ? nf(M.th, 1) : "—", "с"], ["Ku / Pu (реле)", ku ? `${nf(ku.Ku, 2)} / ${nf(ku.Pu, 1)} с` : "—"], ["Ku / Pu (загвар)", `${nf(km.Ku, 2)} / ${nf(km.Pu, 1)} с`],
        ["Kc / Ti / Td", `${nf(PID.Kc, 2)} / ${nf(PID.Ti, 1)} / ${nf(PID.Td, 1)}`], ["Ашгийн нөөц GM", fr.gm != null ? nf(fr.gm, 1) : "∞", "дБ"], ["Фазын нөөц PM", fr.pm != null ? nf(fr.pm, 0) : "—", "°"], ["ω_c", fr.wc ? nf(fr.wc, 4) : "—", "рад/с"]];
    },
    busy: () => true,
    snap: () => ({ t, sp, auto, id: id ? { tan: id.tan, two: id.two, y0: id.y0, yI: id.yI, t28: id.t28, t63: id.t63, ti: id.ti, yi: id.yi, m: id.m, pts: id.pts.filter((_, i) => i % 4 === 0) } : null, ku }),
    load(d) { if (!d) return; t = +d.t || 0; sp = +d.sp || sp; auto = d.auto !== false; id = d.id && d.id.tan ? d.id : null; ku = d.ku && d.ku.Ku ? d.ku : null; },
  };
  shadow(bench);
  return I;
};

/* ======================= sens — термопар, Pt100, 4–20 мА, калибровк, HART, хариуны хугацаа ======================= */
// NIST ITS-90 термопарын EMF E(T), мВ (K: −270…1372 °C, J: −210…1200 °C)
const TCK_N = [0, 0.394501280250e-1, 0.236223735980e-4, -0.328589067840e-6, -0.499048287770e-8, -0.675090591730e-10, -0.574103274280e-12, -0.310888728940e-14, -0.104516093650e-16, -0.198892668780e-19, -0.163226974860e-22];
const TCK_P = [-0.176004136860e-1, 0.389212049750e-1, 0.185587700320e-4, -0.994575928740e-7, 0.318409457190e-9, -0.560728448890e-12, 0.560750590590e-15, -0.320207200030e-18, 0.971511471520e-22, -0.121047212750e-25];
const TCJ_L = [0, 0.503811878150e-1, 0.304758369300e-4, -0.856810657200e-7, 0.132281952950e-9, -0.170529583370e-12, 0.209480906970e-15, -0.125383953360e-18, 0.156317256970e-22];
const TCJ_H = [0.296456256810e3, -0.149761277860e1, 0.317871039240e-2, -0.318476867010e-5, 0.157208190040e-8, -0.306913690560e-12];
const poly = (c, x) => { let s = 0; for (let i = c.length - 1; i >= 0; i--) s = s * x + c[i]; return s; };
function emf(ty, T) {
  if (ty === "K") return T < 0 ? poly(TCK_N, T) : poly(TCK_P, T) + 0.1185976 * Math.exp(-0.0001183432 * (T - 126.9686) ** 2);
  return T <= 760 ? poly(TCJ_L, T) : poly(TCJ_H, T);
}
function emfInv(ty, E) { let T = E / (ty === "K" ? 0.041 : 0.054); for (let i = 0; i < 30; i++) { const f = emf(ty, T) - E, d = (emf(ty, T + 0.01) - emf(ty, T - 0.01)) / 0.02; const dT = f / (d || 0.04); T -= dT; if (Math.abs(dT) < 1e-5) break; } return T; }
// Pt100, IEC 60751 (Каллендар–Ван Дюзен)
const CVD = { A: 3.9083e-3, B: -5.775e-7, C: -4.183e-12 };
const ptR = (T) => 100 * (1 + CVD.A * T + CVD.B * T * T + (T < 0 ? CVD.C * (T - 100) * T ** 3 : 0));
function ptT(R) { if (R >= 100) return (-CVD.A + Math.sqrt(CVD.A ** 2 - 4 * CVD.B * (1 - R / 100))) / (2 * CVD.B); let T = (R / 100 - 1) / CVD.A; for (let i = 0; i < 20; i++) { const f = ptR(T) - R, d = (ptR(T + 0.01) - ptR(T - 0.01)) / 0.02; T -= f / d; } return T; }

ME.sens = (X) => {
  const R = rng(4471), gD = gate(5), gN = gate(4), PR0 = 10, US = 24, UMIN = 10.5;
  const WELL = { bare: [2, 0.3, "Нүцгэн Ø3 мм бүрхүүл"], s6: [8, 1, "Ø6 мм бүрхүүл"], wair: [40, 6, "Гильз + агаарын завсар"], wpaste: [18, 4, "Гильз + дулаан дамжуулах паст"] };
  // хувиргагчийн «as found» алдаа: тэг +0.6 %, хүрээ −1.2 %, шугаман бус 0.1 %, гистерезис 0.15 % (хүрээний %)
  const E0 = { z: 0.6, s: -1.2, nl: 0.1, hy: 0.15 };
  let s = null, t = 0, cal = null, resp = null, pts = [], hart = null, dir = 1, nz = 0;
  function init() { t = 0; cal = null; resp = null; pts = []; hart = null; dir = 1; s = { Tp: 20, y1: 20, y2: 20, pPrev: 0 }; cfgChart(); X.act("cal", { disabled: !(X.p.task === "cal" || X.p.task === "tx") }); X.act("resp", { disabled: X.p.task !== "resp" }); }
  function cfgChart() {
    const k = X.p.task;
    if (k === "tc") X.chartCfg({ x: "T, °C", y: "E, мВ", type: "both", xr: [-50, 1000], yr: undefined, lines: [], series: [{ n: "K (ITS-90)", c: "#16a34a" }, { n: "J (ITS-90)", c: "#111827" }, { n: "Хэмжсэн (CJC-гүй EMF)", c: "#e11d48" }] });
    else if (k === "rtd") X.chartCfg({ x: "T, °C", y: "R, Ом", type: "both", xr: [-50, 600], yr: undefined, lines: [], series: [{ n: "Pt100 CVD", c: "#2563eb" }, { n: "Хэмжсэн R (утастай)", c: "#e11d48" }] });
    else if (k === "tx") X.chartCfg({ x: "P, бар", y: "I, мА", type: "both", xr: [-1, 12], yr: [0, 24], lines: [{ y: 3.6, n: "NE43 ≤ 3.6", c: "#dc2626" }, { y: 21, n: "≥ 21", c: "#dc2626" }, { y: 20.5, c: "#f59e0b" }, { y: 3.8, c: "#f59e0b" }], series: [{ n: "Онол 4 + 16·P/10", c: "#94a3b8" }, { n: "Хэмжсэн", c: "#e11d48" }] });
    else if (k === "cal") X.chartCfg({ x: "Оролт, % хүрээ", y: "Алдаа, % хүрээ", type: "both", xr: [0, 100], yr: [-2.5, 2.5], lines: [{ y: 0.25, n: "+0.25 %", c: "#16a34a" }, { y: -0.25, n: "−0.25 %", c: "#16a34a" }], series: [{ n: "Өсөх ↑", c: "#2563eb" }, { n: "Буурах ↓", c: "#e11d48" }] });
    else X.chartCfg({ x: "t, с", y: "T, °C", type: "line", xr: undefined, yr: undefined, lines: [], series: [{ n: "Ванн", c: "#94a3b8" }, { n: "Мэдрэгчийн заалт", c: "#111827" }] });
    plotBase();
  }
  function plotBase() {
    const k = X.p.task;
    if (k === "tc") { const a = [], b = []; for (let T = -50; T <= 1000; T += 25) { a.push([T, emf("K", T)]); b.push([T, emf("J", T)]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, pts.map((p) => [p.T, p.E])); }
    else if (k === "rtd") { const a = []; for (let T = -50; T <= 600; T += 25) a.push([T, ptR(T)]); X.plotSet(0, a); X.plotSet(1, pts.map((p) => [p.T, p.R])); }
    else if (k === "tx") { X.plotSet(0, [[-1, 2.4], [0, 4], [10, 20], [12, 23.2]]); X.plotSet(1, pts.map((p) => [p.P, p.I])); }
    else if (k === "cal") { X.plotSet(0, pts.filter((p) => p.d > 0).map((p) => [p.x, p.e])); X.plotSet(1, pts.filter((p) => p.d < 0).map((p) => [p.x, p.e])); }
  }
  /* ---- хэмжилтийн загварууд ---- */
  function tcMeas() {
    const Th = +X.p.T, ty = X.p.tc, f = X.p.fault, Tcj = +X.p.tcj, Thead = Tcj + 25;
    const sens = f === "mis" ? "K" : ty, conf = f === "mis" ? "J" : ty;
    if (f === "open") return { E: NaN, Ti: Infinity, mA: 21.6, Th, err: NaN, st: "Upscale burnout (тасархай)" };
    // зэс өргөтгөл утас: хүйтэн үзүүр нь толгойн температурт (Thead) шилжинэ, харин багаж Tcj-г нөхнө
    const Tj = f === "cu" ? Thead : Tcj, E = emf(sens, Th) - emf(sens, Tj) + nz * 0.002, Ec = f === "nocjc" ? 0 : emf(conf, Tcj), Ti = emfInv(conf, E + Ec);
    return { E, Ti, Th, err: Ti - Th, mA: clamp(4 + 16 * Ti / 1000, 3.8, 20.5), st: "OK", Tj };
  }
  function rtdMeas() {
    const T = +X.p.T, w = X.p.wires, f = X.p.fault, Rt = ptR(T), I = 1e-3, self = I * I * Rt * 1000 / 2; // өөрөө халах ≈ I²R/δ, δ = 2 мВт/К
    if (f === "open") return { R: Infinity, Ti: Infinity, Th: T, err: NaN, mA: 21.6, st: "Мэдрэгч тасархай (> 21 мА)" };
    const Rm = Rt * (1 + CVD.A * self) + (w === "2" ? 10 : w === "3u" ? 1 : 0) + nz * 0.002, Ti = ptT(Rm);
    return { R: Rm, Rt, Ti, Th: T, err: Ti - T, mA: clamp(4 + 16 * (Ti + 50) / 650, 3.8, 20.5), st: "OK", self };
  }
  // 4–20 мА хувиргагч: as-found алдаа + засвар (zero/span), гистерезис, NAMUR NE43, гогцооны хүчдэлийн хязгаар
  function txMeas(P, d = dir) {
    const f = X.p.fault, x = P / PR0;
    if (f === "open") return { I: 3.5, P, st: "Мэдрэгчийн гэмтэл → NE43 ≤ 3.6 мА", x };
    const z = E0.z + +X.p.zero + (f === "drift" ? 0.8 : 0), sp = E0.s + +X.p.span, nl = E0.nl * 4 * x * (1 - x), hy = E0.hy / 2 * d;
    let I = 4 + 16 * ((1 + sp / 100) * x + (z + nl + hy) / 100) + nz * 0.001; I = clamp(I, 3.8, 20.5);
    const Rl = 250 + 2 * 15 + (f === "loop" ? 400 : 0), Imax = (US - UMIN) / Rl; let st = I <= 3.8 ? "Доод ханалт 3.8 мА" : I >= 20.5 ? "Дээд ханалт 20.5 мА" : "OK";
    if (I > Imax * 1000) { I = Imax * 1000; st = `Гогцооны хүчдэл хүрэлцэхгүй (R = ${Rl} Ом)`; }
    return { I, P, st, x, Ut: US - I / 1000 * Rl, Rl };
  }
  function measNow() { const k = X.p.task; return k === "tc" ? tcMeas() : k === "rtd" ? rtdMeas() : k === "resp" ? null : txMeas(+X.p.p); }
  /* ---- 3D: калибровкийн ширээ ---- */
  const desk = X.rbox(15, 0.12, 5.6, 0.03, "#94a3b8", { r: 0.7 }); X.add(desk, 0, 0, -0.4);
  const dbc = X.device({ w: 2.0, h: 1.3, d: 1.6, color: "#e5e7eb", screen: { w: 1.4, h: 0.5, y: 0.75, bg: "#0b1a12", px: 320 }, label: "Хуурай блок калибратор −50…650 °C" }); X.add(dbc.g, -5.6, 0.12, -1.2);
  const blk = X.cyl(0.42, 0.42, 0.12, own(X, "#78716c", { m: 0.8, r: 0.3, e: "#ff5a1f", ei: 0 }), { seg: 24 }); X.add(blk, -5.6, 1.42, -1.4); X.tag(dbc.g, "Хуурай блок калибратор (жишиг Pt100 1/10 DIN-тэй): температурыг тогтоож мэдрэгчийг шалгана");
  const tcP = X.cyl(0.03, 0.03, 1.6, "#a3a3a3", { m: 0.8 }); X.add(tcP, -5.75, 1.0, -1.4); const tcH = X.cyl(0.09, 0.09, 0.2, "#16a34a"); X.add(tcH, -5.75, 2.6, -1.4); X.tag(tcH, "Термопар (K — ногоон, J — хар өнгийн өргөтгөл утас, IEC 60584-3)");
  const rtP = X.cyl(0.03, 0.03, 1.6, "#d4d4d8", { m: 0.8 }); X.add(rtP, -5.45, 1.0, -1.4); const rtH = X.cyl(0.09, 0.09, 0.2, "#f8fafc"); X.add(rtH, -5.45, 2.6, -1.4); X.tag(rtH, "Pt100 (IEC 60751, A анги), 2/3/4 утас");
  const jb = X.box(1.0, 0.6, 0.5, "#475569"); X.add(jb, -2.8, 0.12, -1.6); X.tag(jb, "Холболтын хайрцаг: хүйтэн үзүүр (клемм) + CJC мэдрэгч (Tcj)");
  const tcW = X.wire([-5.75, 2.7, -1.4], [-3.0, 0.72, -1.6], "#16a34a", { sag: 0.6, r: 0.025 }); const rtW = [0, 1, 2, 3].map((i) => X.wire([-5.45, 2.7, -1.4], [-2.6 + i * 0.07, 0.72, -1.6], ["#dc2626", "#dc2626", "#f8fafc", "#f8fafc"][i], { sag: 0.5 + i * 0.05, r: 0.015 }));
  const card = X.device({ w: 1.6, h: 1.2, d: 1.0, color: "#1f2937", screen: { w: 1.3, h: 0.6, y: 0.75, bg: "#04110c", px: 320 }, label: "DCS AI карт / хувиргагч", labelColor: "#e5e7eb" }); X.add(card.g, -0.9, 0.12, -1.6);
  const pump = new T.Group(); X.add(pump, 1.4, 0.12, -1.2); pump.add(X.cyl(0.14, 0.14, 1.0, "#9ca3af", { m: 0.7 })); const hnd = X.box(0.7, 0.06, 0.08, "#111827"); hnd.position.y = 1.05; pump.add(hnd); X.tag(pump, "Гар насос (0–20 бар) + жишиг манометр 0.05 анги");
  const refG = gauge(X, "бар", [0, 12], { r: 0.34 }); X.add(refG.g, 2.3, 1.3, -1.2);
  const ptx = xmtr(X, { c: "#2563eb" }); X.add(ptx.g, 3.4, 0.12 + 0.6, -1.2); X.tag(ptx.g, "PT-801 даралтын хувиргагч 0–10 бар, 4–20 мА + HART");
  pipe(X, [[1.4, 0.5, -1.2], [2.3, 0.5, -1.2], [2.3, 0.95, -1.2]], 0.025, "#64748b"); pipe(X, [[2.3, 0.5, -1.2], [3.4, 0.5, -1.2], [3.4, 0.74, -1.2]], 0.025, "#64748b");
  const psu = X.device({ w: 1.1, h: 0.7, d: 0.8, color: "#334155", screen: { w: 0.8, h: 0.28, y: 0.45, bg: "#0b1a12", px: 200 }, label: "24 В" }); X.add(psu.g, 4.9, 0.12, -1.4); X.tag(psu.g, "Гогцооны тэжээл 24 В DC + 250 Ом HART эсэргүүцэл");
  const dmm = X.device({ w: 0.9, h: 1.3, d: 0.4, color: "#f59e0b", screen: { w: 0.7, h: 0.38, y: 0.95, bg: "#c7d3a0", fg: "#111", px: 220 } }); dmm.g.rotation.x = -0.5; X.add(dmm.g, 3.0, 0.12, 1.0); X.tag(dmm.g, "Мультиметр / процессын калибратор (мА, мВ, Ом)");
  const hc = X.device({ w: 0.8, h: 1.5, d: 0.3, color: "#1f2937", screen: { w: 0.66, h: 0.66, y: 1.05, bg: "#0f172a", fg: "#a7f3d0", px: 260 } }); hc.g.rotation.x = -0.6; X.add(hc.g, 4.6, 0.12, 1.1); X.tag(hc.g, "HART коммуникатор (FSK 1200/2200 Гц, 4–20 мА дээр)");
  X.wire([4.9, 0.6, -1.4], [3.55, 0.9, -1.2], "#dc2626", { sag: 0.4, r: 0.02 }); X.wire([4.6, 1.0, 1.1], [4.9, 0.4, -1.0], "#111827", { sag: 0.3, r: 0.015 });
  const hp = X.hotplate(); X.add(hp.g, 6.2, 0.12, -1.0); const bath = X.vessel("beaker", { r: 0.7, h: 1.4, color: "#93c5fd", level: 0.7 }); bath.g.position.set(6.2, 0.8, -1.0); X.g.add(bath.g); X.tag(hp.g, "Хутгагчтай усан ванн — шумбуулах (plunge) тест");
  const probe = new T.Group(); X.add(probe, 6.2, 2.8, -1.0); const prR = X.cyl(0.035, 0.035, 1.4, "#a3a3a3", { m: 0.8 }); prR.position.y = -1.4; probe.add(prR); const prW = X.cyl(0.09, 0.09, 0.9, "#64748b", { m: 0.6 }); prW.position.y = -1.3; probe.add(prW); probe.add(X.cyl(0.1, 0.1, 0.2, "#e5e7eb"));
  const bd = board(X, 5.0, 2.6, { px: 1100, y: 2.3, legs: false }); X.add(bd.g, -1.4, 0, -3.1); X.tag(bd.g, "Хэмжилтийн самбар: E(T), R(T), 4–20 мА, калибровкийн алдаа, хариу");
  const lbA = X.label("", [-5.6, 3.1, -1.4]), lbB = X.label("", [3.4, 1.7, -1.2]);
  /* ---- дэлгэцүүд ---- */
  function drawAll() {
    const k = X.p.task, m = measNow();
    dbc.scr.set(k === "resp" ? ["ВАНН", `${nf(+X.p.T, 1)} °C`] : [`SET ${nf(+X.p.T, 1)} °C`, `ЖИШИГ ${nf(+X.p.T + nz * 0.02, 2)}`]);
    if (k === "tc") card.scr.set([`TC-${X.p.fault === "mis" ? "J?" : X.p.tc}  ${Number.isFinite(m.Ti) ? nf(m.Ti, 1) + " °C" : "BURNOUT"}`, `E = ${nf(m.E, 3)} мВ`, `CJC ${X.p.fault === "nocjc" ? "OFF" : nf(+X.p.tcj, 1) + " °C"}`]);
    else if (k === "rtd") card.scr.set([`Pt100 ${X.p.wires === "4" ? "4" : X.p.wires === "2" ? "2" : "3"}-утас`, Number.isFinite(m.Ti) ? `${nf(m.Ti, 2)} °C` : "OPEN", `R = ${Number.isFinite(m.R) ? nf(m.R, 3) : "∞"} Ом`]);
    else if (k === "resp") card.scr.set(["Шумбуулах тест", `${nf(s.y2, 1)} °C`, resp ? `t = ${nf(resp.t, 1)} с` : "бэлэн"]);
    else card.scr.set([`PT-801 ${nf((m.I - 4) / 16 * PR0, 3)} бар`, `${nf(m.I, 3)} мА`, m.st.slice(0, 22)]);
    const mA = k === "resp" ? 4 + 16 * s.y2 / 200 : m.mA ?? m.I; dmm.scr.set([k === "tc" ? `${nf(m.E, 3)} mV` : k === "rtd" ? `${Number.isFinite(m.R) ? nf(m.R, 2) : "OL"} Ω` : `${nf(mA, 3)} mA`]);
    psu.scr.set([k === "tx" || k === "cal" ? `${nf(m.Ut ?? 24, 1)} V` : "24.0 V"]);
    hc.scr.set((c, W, H) => { txt(c, "HART", 10, 18, { f: F(18, 800), c: "#a7f3d0" }); const L = hart ? hart : ["Асуулга хийгээгүй", "«HART асуулга»"]; L.forEach((l, i) => txt(c, l, 10, 48 + i * 26, { f: FM(15), c: "#e2e8f0" })); });
    bd.scr.set((c, W, H) => drawBoard(c, W, H, m));
  }
  function drawBoard(c, W, H, m) {
    const k = X.p.task; c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
    const ttl = { tc: "Термопар: E = E(T_h) − E(T_cj) + E_CJC(T_cj) → T = E⁻¹(…)", rtd: "Pt100: R = R₀(1 + AT + BT² + C(T−100)T³) — утасны эсэргүүцлийн нөлөө", tx: "4–20 мА: I = 4 + 16·(P − LRV)/(URV − LRV), NAMUR NE43", cal: "Калибровк: алдаа = (I_хэмж − I_онол)/16 мА · 100 %", resp: "Хариуны хугацаа: шумбуулах тест (t₀.₅, t₀.₉, τ = t₆₃)" }[k];
    txt(c, ttl, 20, 28, { f: F(24, 800) });
    let S = [], o = { fs: 18 };
    if (k === "tc") { const a = [], b = []; for (let T = 0; T <= 1000; T += 20) { a.push([T, emf("K", T)]); b.push([T, emf("J", T)]); } S = [{ pts: a, c: "#16a34a" }, { pts: b, c: "#111827" }, { pts: pts.map((p) => [p.T, p.E]), c: "#e11d48", dots: 7, line: false }]; o = Object.assign(o, { xl: "T, °C", yl: "E, мВ", xr: [0, 1000] }); }
    else if (k === "rtd") { const a = []; for (let T = -50; T <= 600; T += 10) a.push([T, ptR(T)]); S = [{ pts: a, c: "#2563eb" }, { pts: pts.map((p) => [p.T, p.R]), c: "#e11d48", dots: 7, line: false }]; o = Object.assign(o, { xl: "T, °C", yl: "R, Ом" }); }
    else if (k === "tx") { S = [{ pts: [[-1, 2.4], [12, 23.2]], c: "#94a3b8", dash: [8, 6] }, { pts: pts.map((p) => [p.P, p.I]), c: "#e11d48", dots: 7, line: false }]; o = Object.assign(o, { xl: "P, бар", yl: "I, мА", xr: [-1, 12], yr: [0, 24], lines: [{ y: 3.6, n: "≤ 3.6 гэмтэл", c: "#dc2626" }, { y: 21, n: "≥ 21 гэмтэл", c: "#dc2626" }, { y: 20.5, c: "#f59e0b" }, { y: 3.8, c: "#f59e0b" }] }); }
    else if (k === "cal") { S = [{ pts: pts.filter((p) => p.d > 0).map((p) => [p.x, p.e]), c: "#2563eb", dots: 6 }, { pts: pts.filter((p) => p.d < 0).map((p) => [p.x, p.e]), c: "#e11d48", dots: 6 }]; o = Object.assign(o, { xl: "Оролт, %", yl: "Алдаа, %", xr: [0, 100], yr: [-2.5, 2.5], lines: [{ y: 0.25, n: "±0.25 %", c: "#16a34a" }, { y: -0.25, c: "#16a34a" }, { y: 0, c: "#94a3b8" }] }); }
    else { const r = resp; S = [{ pts: r ? r.pts : [], c: "#111827" }]; o = Object.assign(o, { xl: "t, с", yl: "T, °C", lines: r && r.t63 ? [{ x: r.t63, n: "τ (63.2 %)", c: "#2563eb" }, { x: r.t90 ?? 0, n: "t₀.₉", c: "#dc2626" }] : [] }); }
    o.leg = { tc: [["K", "#16a34a"], ["J", "#111827"], ["хэмжсэн E", "#e11d48"]], rtd: [["Pt100 CVD", "#2563eb"], ["хэмжсэн R", "#e11d48"]], tx: [["онол", "#94a3b8"], ["хэмжсэн", "#e11d48"]], cal: [["өсөх ↑", "#2563eb"], ["буурах ↓", "#e11d48"]], resp: [["мэдрэгч", "#111827"]] }[k];
    gplot(c, 14, 50, W * 0.62, H - 58, S, o);
    const x0 = W * 0.66; let y = 80; const ln = (a, v, cc) => { txt(c, a, x0, y, { f: F(18, 700), c: "#475569" }); txt(c, v, W - 18, y + 26, { f: FM(22), a: "right", c: cc || "#0f172a" }); y += 62; };
    if (k === "tc") { ln("T халуун үзүүр (жишиг)", `${nf(m.Th, 1)} °C`); ln("EMF (хэмжсэн)", `${nf(m.E, 3)} мВ`); ln("Хүйтэн үзүүр / CJC", `${nf(+X.p.tcj, 1)} °C · ${X.p.fault === "nocjc" ? "OFF" : "ON"}`); ln("Заалт", Number.isFinite(m.Ti) ? `${nf(m.Ti, 1)} °C` : "BURNOUT"); ln("Алдаа", Number.isFinite(m.err) ? `${sgn(+nf(m.err, 1))} °C` : "—", Math.abs(m.err) > 2.5 ? "#dc2626" : "#15803d"); ln("Хүлцэл (1-р анги)", `±${nf(Math.max(1.5, 0.004 * Math.abs(m.Th)), 1)} °C`); }
    else if (k === "rtd") { ln("T (жишиг)", `${nf(m.Th, 2)} °C`); ln("R(T) онол", `${nf(ptR(m.Th), 3)} Ом`); ln("R хэмжсэн", Number.isFinite(m.R) ? `${nf(m.R, 3)} Ом` : "∞"); ln("Холболт", { 2: "2 утас (2·5 Ом)", 3: "3 утас (тэнцүү)", "3u": "3 утас (5 / 4 Ом)", 4: "4 утас" }[X.p.wires]); ln("Алдаа", Number.isFinite(m.err) ? `${sgn(+nf(m.err, 2))} °C` : "—", Math.abs(m.err) > 0.15 + 0.002 * Math.abs(m.Th) ? "#dc2626" : "#15803d"); ln("A анги хүлцэл", `±${nf(0.15 + 0.002 * Math.abs(m.Th), 2)} °C`); }
    else if (k === "tx" || k === "cal") { ln("P (жишиг)", `${nf(+X.p.p, 3)} бар`); ln("I хэмжсэн / онол", `${nf(m.I, 3)} / ${nf(4 + 16 * +X.p.p / PR0, 3)} мА`); ln("Алдаа", `${nf((m.I - 4 - 16 * +X.p.p / PR0) / 16 * 100, 2)} %`); ln("Төлөв (NE43)", m.st, m.st === "OK" ? "#15803d" : "#dc2626"); ln("Гогцоо R / U_терм", `${m.Rl} Ом / ${nf(m.Ut, 1)} В`, m.Ut < UMIN + 0.05 ? "#dc2626" : null); ln("Засвар zero / span", `${X.p.zero} / ${X.p.span} %`); }
    else { const w = WELL[X.p.well]; ln("Угсралт", w[2]); ln("Орчин", X.p.fluid === "air" ? "Агаар (α бага)" : "Урсгалтай ус"); ln("τ (t₆₃)", resp?.t63 ? `${nf(resp.t63, 1)} с` : "—"); ln("t₀.₅ / t₀.₉", resp?.t90 ? `${nf(resp.t50, 1)} / ${nf(resp.t90, 1)} с` : "—"); ln("Мэдрэгч", `${nf(s.y2, 1)} °C`); }
  }
  /* ---- үйлдлүүд ---- */
  function record() {
    const k = X.p.task, m = measNow();
    if (k === "tc") { pts.push({ T: m.Th, E: m.E }); X.row(["TC-" + X.p.tc, nf(m.Th, 1), nf(m.E, 3) + " мВ", Number.isFinite(m.Ti) ? nf(m.Ti, 2) : "BURNOUT", Number.isFinite(m.err) ? nf(m.err, 2) : "—", `Tcj ${X.p.tcj} °C, ${X.p.fault}`]); X.step(m.err && Math.abs(m.err) > 2 ? 1 : 0); }
    else if (k === "rtd") { pts.push({ T: m.Th, R: m.R }); X.row(["Pt100 " + X.p.wires, nf(m.Th, 1), Number.isFinite(m.R) ? nf(m.R, 3) + " Ом" : "∞", Number.isFinite(m.Ti) ? nf(m.Ti, 2) : "OPEN", Number.isFinite(m.err) ? nf(m.err, 2) : "—", `өөрөө халах ${nf(m.self ?? 0, 3)} °C`]); X.step(2); }
    else if (k === "tx" || k === "cal") { pts.push({ P: m.P, I: m.I, x: m.P / PR0 * 100, e: (m.I - 4 - 16 * m.P / PR0) / 16 * 100, d: dir }); X.row(["PT-801", nf(m.P, 2) + " бар", nf(4 + 16 * m.P / PR0, 3) + " мА", nf(m.I, 3) + " мА", nf((m.I - 4 - 16 * m.P / PR0) / 16 * 100, 3) + " %", m.st]); X.step(3); }
    else { X.note("Хариуны тестийг «Шумбуулах тест»-ээр хийнэ"); return; }
    plotBase();
  }
  function startCal() { if (cal) return; pts = []; plotBase(); cal = { i: 0, seq: [0, 25, 50, 75, 100, 75, 50, 25, 0], tw: 0 }; X.note("Автомат калибровк: 0–25–50–75–100–75–50–25–0 % (↑↓), цэг бүрд 1.5 с тогтворжилт"); }
  function calTick(dt) {
    if (!cal) return; const x = cal.seq[cal.i], up = cal.i < 5 ? 1 : -1; dir = up; X.setParam("p", x / 100 * PR0); cal.tw += dt; if (cal.tw < 1.5) return; cal.tw = 0; record(); cal.i++;
    if (cal.i >= cal.seq.length) {
      const P = pts.filter((p) => p.d !== undefined), mx = Math.max(...P.map((p) => Math.abs(p.e))), hy = Math.max(...[0, 25, 50, 75, 100].map((v) => { const a = P.find((p) => p.x === v && p.d > 0), b = P.find((p) => p.x === v && p.d < 0); return a && b ? Math.abs(a.e - b.e) : 0; }));
      const z = (P.find((p) => p.x === 0)?.e) ?? 0, s100 = (P.find((p) => p.x === 100)?.e) ?? 0, ok = mx <= 0.25; cal = null;
      X.row(["Дүгнэлт", "—", "—", "—", nf(mx, 3) + " %", ok ? "ТЭНЦСЭН (as left)" : "ТЭНЦЭЭГҮЙ (as found)"]); X.step(4);
      X.result(`Хамгийн их алдаа <b>${nf(mx, 2)} %</b> (зөвшөөрөгдөх ±0.25 %), тэгийн алдаа ${nf(z, 2)} %, хүрээний алдаа ${nf(s100 - z, 2)} %, гистерезис ${nf(hy, 2)} %. ${ok ? "Хувиргагч нарийвчлалын ангид тэнцэв." : `Засвар: zero ≈ ${nf(-z, 2)} %, span ≈ ${nf(-(s100 - z), 2)} % — «Тэгийн засвар», «Хүрээний засвар»-аар тохируулж дахин калибровк хий.`}`);
    }
  }
  function startResp() { if (resp && resp.run) return; const w = WELL[X.p.well], k = X.p.fluid === "air" ? 6 : 1; resp = { run: true, t: 0, t1: w[0] * k, t2: w[1] * k, T0: 20, Tb: +X.p.T, pts: [] }; s.y1 = s.y2 = 20; X.note(`Мэдрэгчийг ${nf(+X.p.T, 0)} °C ваннд шумбууллаа`); }
  function respTick(dt) {
    if (!resp || !resp.run) { probe.position.y = lerp(probe.position.y, 2.8, Math.min(1, dt * 3)); return; }
    probe.position.y = lerp(probe.position.y, 1.6, Math.min(1, dt * 6)); const h = 0.05, n = Math.min(400, Math.round(5 * dt / h)); for (let i = 0; i < n; i++) { resp.t += h; s.y1 = lag(s.y1, resp.Tb, resp.t1, h); s.y2 = lag(s.y2, s.y1, resp.t2, h); }
    const T = resp, f = (s.y2 - T.T0) / (T.Tb - T.T0 || 1); T.pts.push([T.t, s.y2]); if (T.pts.length > 800) T.pts.shift();
    if (!T.t50 && f >= 0.5) T.t50 = T.t; if (!T.t63 && f >= 0.632) T.t63 = T.t; if (!T.t90 && f >= 0.9) T.t90 = T.t;
    if (f >= 0.99 || T.t > 600) { T.run = false; X.row([WELL[X.p.well][2], X.p.fluid === "air" ? "агаар" : "ус", nf(T.t50, 1) + " с", nf(T.t63, 1) + " с", nf(T.t90, 1) + " с", "t₀.₅ / τ / t₀.₉"]); X.step(5); }
    X.plotSet(0, [[0, T.Tb], [T.t, T.Tb]]); X.plotSet(1, T.pts.filter((_, i) => i % 2 === 0));
  }
  function hartRead() {
    const k = X.p.task, m = measNow(), tx = k === "tx" || k === "cal" || k === "resp";
    const pv = tx ? m?.I ? (m.I - 4) / 16 * PR0 : 0 : Number.isFinite(m?.Ti) ? m.Ti : NaN;
    hart = [`TAG: ${tx ? "PT-801" : k === "tc" ? "TT-802" : "TT-803"}`, `PV: ${Number.isFinite(pv) ? nf(pv, 3) : "NaN"} ${tx ? "bar" : "degC"}`, `LRV/URV: ${tx ? "0 / 10 bar" : k === "rtd" ? "-50 / 600" : "0 / 1000"}`, `AO: ${nf(m?.I ?? m?.mA ?? 4, 3)} mA`, `Damping: 0.5 s`, `Status: ${(m?.st ?? "OK") === "OK" ? "OK" : "PV OUT/FAIL"}`];
    X.row(["HART", hart[0], hart[1], hart[3], "—", hart[5]]); X.step(6); X.note("HART: дижитал PV ба аналог 4–20 мА-ийг харьцуулна (D/A засвар хэрэгтэй эсэх)");
  }
  const I = {
    title: "Дулааны процессын мэдрэгч, хэмжүүр: термопар K/J, Pt100 (2/3/4 утас), 4–20 мА хувиргагч, калибровк, HART, хариуны хугацаа",
    goal: "<b>Термопар</b>-ын EMF-ийг ITS-90 хүснэгт (полином)-аар тооцоолж <b>хүйтэн үзүүрийн нөхөлт</b>, өргөтгөл утас, төрлийн зөрүүгийн алдааг тодорхойлох; <b>Pt100</b>-ийн Каллендар–Ван Дюзены хамаарал ба <b>2/3/4 утасны</b> холболтын алдааг харьцуулах; <b>4–20 мА</b> хувиргагчийн scaling, <b>NAMUR NE43</b> гэмтлийн гүйдэл, гогцооны хүчдэлийн хязгаарыг шалгах; <b>олон цэгийн калибровк</b> (↑↓) хийж тэг/хүрээний алдаа, гистерезисийг засах; <b>HART</b>-аар төхөөрөмжийн мэдээллийг унших; гильзтэй мэдрэгчийн <b>хариуны хугацаа</b>-г хэмжих.",
    kit: ["Хуурай блок калибратор −50…650 °C, жишиг Pt100", "Термопар K, J; Pt100 A анги (2/3/4 утас)", "Даралтын хувиргагч 0–10 бар, 4–20 мА + HART; гар насос, жишиг манометр 0.05 анги", "Процессын калибратор / мультиметр (мВ, Ом, мА)", "Гогцооны тэжээл 24 В, 250 Ом", "HART коммуникатор", "Хутгагчтай усан ванн, гильз"],
    theory: "<p><b>Термопар</b> (Зеебек): E = E(T<sub>h</sub>) − E(T<sub>cj</sub>); NIST ITS-90: E = Σc<sub>i</sub>T<sup>i</sup> (K: + a₀e<sup>a₁(T−126.97)²</sup>). Багаж хүйтэн үзүүрийн T<sub>cj</sub>-г хэмжиж E(T<sub>cj</sub>)-г нэмнэ (CJC). K: ≈ 41 мкВ/°C, J: ≈ 52–55 мкВ/°C. Өргөтгөл утас нь термопартай ижил материал (IEC 60584-3) байх ёстой — зэс утас хүйтэн үзүүрийг толгой руу «зөөнө».</p>" +
      "<p><b>Pt100</b> (IEC 60751): R = R₀(1 + AT + BT² + C(T − 100)T³), A = 3.9083·10⁻³, B = −5.775·10⁻⁷, C = −4.183·10⁻¹² (T &lt; 0); α = 0.00385 Ом/Ом/°C. 2 утас: +2R<sub>L</sub> (5 Ом → +26 °C!), 3 утас: R<sub>L1</sub> − R<sub>L2</sub> нөхөгдөнө, 4 утас: нөлөөгүй. Хүлцэл A анги ±(0.15 + 0.002|T|).</p>" +
      "<p><b>4–20 мА:</b> I = 4 + 16·(x − LRV)/(URV − LRV). NAMUR NE43: хэмжих муж 3.8–20.5 мА, гэмтэл ≤ 3.6 эсвэл ≥ 21 мА. Гогцоо: U<sub>тэж</sub> − I·R<sub>L</sub> ≥ U<sub>min</sub> → R<sub>max</sub> = (24 − 10.5)/0.022 ≈ 614 Ом; HART-д ≥ 230 Ом.</p>" +
      "<p><b>Калибровк:</b> алдаа = (I − I<sub>онол</sub>)/16·100 % хүрээ; тэг ба хүрээний алдаа, гистерезис (↑↓ зөрүү), шугаман бус байдал. <b>Хариу:</b> y = T<sub>b</sub> − ΔT·e<sup>−t/τ</sup> (гильзтэй бол 2-р эрэмбэ); t₀.₅, t₀.₉ (IEC 60751).</p>",
    safety: "Хуурай блок 650 °C хүртэл — мэдрэгчийг хөргөсний дараа авах; даралтын системийг задлахын өмнө даралтыг бүрэн буулгах; Ex бүсэд зөвхөн оч үүсгэхгүй (intrinsically safe) калибратор, HART коммуникатор хэрэглэнэ.",
    steps: ["Термопарыг калибраторт хийж хэд хэдэн температурт E ба заалтыг бүртгэнэ", "CJC-г унтрааж, өргөтгөл утас/төрлийн гэмтэл оруулж алдааг тодорхойлно", "Pt100-ийг 2/3/4 утсаар холбож эсэргүүцэл ба алдааг харьцуулна", "4–20 мА хувиргагчийг 0–10 бар (мөн хүрээнээс гадуур) шалгаж NE43 төлвийг бүртгэнэ", "5 цэгийн ↑↓ калибровк хийж алдааг засаж «as left» болгоно", "Гильзтэй мэдрэгчийн хариуны хугацааг (τ, t₀.₉) хэмжинэ", "HART-аар төхөөрөмжийн мэдээллийг уншиж аналог гаралттай тулгана"],
    params: [
      { k: "task", n: "Даалгавар", opts: [["tc", "Термопар (K/J), CJC"], ["rtd", "Pt100 (2/3/4 утас)"], ["tx", "4–20 мА хувиргагч, NE43"], ["cal", "Олон цэгийн калибровк"], ["resp", "Хариуны хугацаа (гильз)"]], v: "tc" },
      { k: "T", n: "Калибратор / ванны температур", u: "°C", min: -50, max: 1000, step: 1, v: 200 },
      { k: "tc", n: "Термопарын төрөл", opts: [["K", "K (NiCr–NiAl)"], ["J", "J (Fe–CuNi)"]], v: "K" },
      { k: "tcj", n: "Хүйтэн үзүүрийн (клемм) T_cj", u: "°C", min: -30, max: 60, step: 1, v: 25 },
      { k: "wires", n: "Pt100 холболт", opts: [["2", "2 утас (R_L = 5 Ом)"], ["3", "3 утас (тэнцүү)"], ["3u", "3 утас (5 / 4 Ом)"], ["4", "4 утас"]], v: "3" },
      { k: "p", n: "Даралт (гар насос)", u: "бар", min: -1, max: 12, step: 0.05, v: 5 },
      { k: "zero", n: "Тэгийн засвар (zero trim)", u: "%", min: -2, max: 2, step: 0.05, v: 0 },
      { k: "span", n: "Хүрээний засвар (span trim)", u: "%", min: -3, max: 3, step: 0.05, v: 0 },
      { k: "well", n: "Мэдрэгчийн угсралт", opts: Object.entries(WELL).map(([k, v]) => [k, v[2]]), v: "wair" },
      { k: "fault", n: "Гэмтэл / алдаа", opts: [["none", "Гэмтэлгүй"], ["nocjc", "CJC унтарсан"], ["cu", "Зэс өргөтгөл утас (TC)"], ["mis", "Төрөл зөрсөн: K мэдрэгч, J тохиргоо"], ["open", "Мэдрэгч тасарсан"], ["drift", "Хувиргагчийн тэг шилжсэн"], ["loop", "Гогцооны эсэргүүцэл хэт их"]], v: "none" },
    ],
    actions: [{ k: "rec", n: "Цэг бүртгэх", icon: "rec", pri: true }, { k: "cal", n: "Автомат калибровк 5 цэг ↑↓", icon: "play" }, { k: "resp", n: "Шумбуулах тест", icon: "drop" }, { k: "fluid", n: "Орчин: ус ⇄ агаар", icon: "shuffle" }, { k: "hart", n: "HART асуулга", icon: "zap" }],
    chart: { x: "T, °C", y: "E, мВ", type: "both", series: [{ n: "K" }, { n: "J" }, { n: "Хэмжсэн" }] },
    cols: ["Мэдрэгч", "Оролт", "Гаралт (онол)", "Заалт / хэмжсэн", "Алдаа", "Тайлбар"],
    view: { pos: [0, 6.6, 13.6], target: [0, 2.0, -0.9] },
    reset() { X.p.fluid = "water"; X.plotClear(); X.result(null); init(); },
    onParam(k, v) {
      if (k === "task") { X.clearRows(); X.result(null); init(); if (v === "tx" || v === "cal") X.setParam("T", 20); return; }
      if (k === "p") { const pv = s.pPrev; if (!cal) dir = +v >= pv ? 1 : -1; s.pPrev = +v; }
      if (k === "tc" || k === "wires") plotBase();
      if (k === "fault" && v !== "none") X.note({ nocjc: "CJC унтарсан: заалт ≈ T_cj-ээр бага", cu: "Зэс өргөтгөл: хүйтэн үзүүр толгойн (T_cj + 25 °C) температурт шилжинэ", mis: "K мэдрэгчийг J гэж тохируулсан", open: "Мэдрэгч тасарсан: TC — upscale burnout, 4–20 мА — NE43 гэмтлийн гүйдэл", drift: "Хувиргагчийн тэг +0.8 % шилжсэн", loop: "Гогцооны R +400 Ом: их гүйдэлд хүчдэл хүрэлцэхгүй" }[v], true);
    },
    onAction(k, down) {
      if (down === false) return;
      if (k === "rec") record();
      else if (k === "cal") { if (X.p.task !== "cal" && X.p.task !== "tx") return; startCal(); }
      else if (k === "resp") { if (X.p.task !== "resp") return; if (+X.p.T < 40) X.setParam("T", 90); startResp(); }
      else if (k === "fluid") { X.p.fluid = X.p.fluid === "air" ? "water" : "air"; X.act("fluid", { on: X.p.fluid === "air" }); X.note(X.p.fluid === "air" ? "Орчин: тайван агаар — дулаан дамжилт α ≈ 10–20 Вт/м²К (τ ≈ 6 дахин урт)" : "Орчин: урсгалтай ус (α ≈ 2000 Вт/м²К)"); }
      else if (k === "hart") hartRead();
    },
    tick(dt) {
      if (gN(dt)) nz = R.g();
      calTick(dt); respTick(dt);
      if (gD(dt)) { drawAll(); const T0 = +X.p.T; blk.material.emissiveIntensity = clamp((T0 - 300) / 500, 0, 1) * 1.5; refG.set(+X.p.p / 12); hp.set(X.p.task === "resp" ? 0.6 : 0); }
      const k = X.p.task; tcW.visible = tcH.visible = tcP.visible = k === "tc"; rtW.forEach((w, i) => (w.visible = k === "rtd" && (i < 2 || X.p.wires !== "2") && (i < 3 || X.p.wires === "4"))); rtH.visible = rtP.visible = k === "rtd"; probe.visible = k === "resp";
      const m = measNow(); setL(lbA, k === "tc" ? `TC-${X.p.tc}: ${Number.isFinite(m.Ti) ? nf(m.Ti, 1) + " °C" : "BURNOUT"}` : k === "rtd" ? `Pt100: ${Number.isFinite(m.Ti) ? nf(m.Ti, 2) + " °C" : "OPEN"}` : ""); setL(lbB, k === "tx" || k === "cal" ? `${nf(m.I, 2)} мА · ${m.st === "OK" ? "OK" : m.st}` : "");
    },
    read() {
      const k = X.p.task, m = measNow();
      if (k === "tc") return [["T халуун үзүүр", nf(m.Th, 1), "°C"], ["EMF", nf(m.E, 4), "мВ"], ["E(T_cj) нөхөлт", X.p.fault === "nocjc" ? "0" : nf(emf(X.p.fault === "mis" ? "J" : X.p.tc, +X.p.tcj), 4), "мВ"], ["Заалт", Number.isFinite(m.Ti) ? nf(m.Ti, 2) : "BURNOUT", "°C"], ["Алдаа", Number.isFinite(m.err) ? nf(m.err, 2) : "—", "°C"], ["Seebeck (dE/dT)", nf((emf(X.p.tc, m.Th + 0.5) - emf(X.p.tc, m.Th - 0.5)) * 1000, 1), "мкВ/°C"], ["Гаралт", nf(m.mA, 3), "мА"]];
      if (k === "rtd") return [["T (жишиг)", nf(m.Th, 2), "°C"], ["R(T) онол", nf(ptR(m.Th), 4), "Ом"], ["R хэмжсэн", Number.isFinite(m.R) ? nf(m.R, 4) : "∞", "Ом"], ["Заалт", Number.isFinite(m.Ti) ? nf(m.Ti, 3) : "OPEN", "°C"], ["Алдаа", Number.isFinite(m.err) ? nf(m.err, 3) : "—", "°C"], ["A анги хүлцэл", "±" + nf(0.15 + 0.002 * Math.abs(m.Th), 2), "°C"], ["Өөрөө халах (1 мА)", nf(m.self ?? 0, 4), "°C"]];
      if (k === "resp") return [["Ванн", nf(+X.p.T, 1), "°C"], ["Мэдрэгч", nf(s.y2, 2), "°C"], ["Угсралт", WELL[X.p.well][2]], ["Орчин", X.p.fluid === "air" ? "агаар" : "урсгалтай ус"], ["t₀.₅", resp?.t50 ? nf(resp.t50, 1) : "—", "с"], ["τ = t₆₃", resp?.t63 ? nf(resp.t63, 1) : "—", "с"], ["t₀.₉", resp?.t90 ? nf(resp.t90, 1) : "—", "с"]];
      return [["P (жишиг)", nf(+X.p.p, 3), "бар"], ["I онол", nf(4 + 16 * +X.p.p / PR0, 3), "мА"], ["I хэмжсэн", nf(m.I, 3), "мА"], ["Алдаа", nf((m.I - 4 - 16 * +X.p.p / PR0) / 16 * 100, 3), "% хүрээ"], ["DCS заалт", nf((m.I - 4) / 16 * PR0, 3), "бар"], ["NE43 төлөв", m.st], ["Терминалын хүчдэл", nf(m.Ut, 2), "В"], ["Гогцооны R", m.Rl, "Ом"]];
    },
    busy: () => !!cal || !!(resp && resp.run),
    snap: () => ({ pts, t, hart, fluid: X.p.fluid }),
    load(d) { if (!d) return; pts = Array.isArray(d.pts) ? d.pts.slice(0, 200) : []; hart = Array.isArray(d.hart) ? d.hart.map(String) : null; X.p.fluid = d.fluid === "air" ? "air" : "water"; plotBase(); },
  };
  return I;
};

/* ======================= dcs — ISA-88 рецепт, split-range, override, ISA-18.2 дохиолол ======================= */
ME.dcs = (X) => {
  const TS = [[0, 100], [1, 120.2], [2, 133.5], [3, 143.6], [4, 151.8], [5, 158.8], [6, 165]];
  const tsat = (p) => { p = clamp(p, 0, 6); for (let i = 1; i < TS.length; i++) if (p <= TS[i][0]) return lerp(TS[i - 1][1], TS[i][1], (p - TS[i - 1][0]) / (TS[i][0] - TS[i - 1][0])); return 165; };
  const PH = [["IDLE", "Бэлэн"], ["CHARGE", "Дүүргэх"], ["HEAT", "Халаах (налуу)"], ["HOLD", "Барих (урвал)"], ["COOL", "Хөргөх"], ["DISCH", "Юүлэх"], ["DONE", "Дууссан"]];
  const PRI = { C: ["Ноцтой", "#b91c1c"], H: ["Өндөр", "#ea580c"], M: ["Дунд", "#ca8a04"], L: ["Бага", "#2563eb"] };
  const R = rng(8821), Hh = Hist(1600), gD = gate(4), gP = gate(3), gN = gate(6), sim = stepper(0.5);
  const TIC = makePID({ form: "PI", Kc: 6, Ti: 600, aw: "bc", man: 50 }), PIC = makePID({ form: "PI", Kc: 8, Ti: 30, aw: "bc", man: 100 }), TJC = makePID({ form: "PI", Kc: 3, Ti: 40, aw: "bc", man: 50 });
  let s = null, t = 0, ph = 0, phT = 0, state = "IDLE", spd = 30, sp = 20, alms = [], log = [], sel = "TIC", sisTrip = false, nz = 0;
  const DEF = () => [
    { tag: "TAHH-101", d: "T реактор хэт өндөр (SIS)", p: "C", on: () => s.Tm > +X.p.Th + 20, db: 0 },
    { tag: "TAH-101", d: "T реактор өндөр", p: "H", on: (a) => almChk(a.act, s.Tm, +X.p.Th + 8, +X.p.db), db: 1 },
    { tag: "TDAH-101", d: "Халалтын хурд > 3 °C/мин (runaway)", p: "H", on: () => s.dTdt > 3 && ph >= 2, db: 0 },
    { tag: "TAL-101", d: "Барих үед T бага", p: "L", on: (a) => ph === 3 && (a.act ? s.Tm < +X.p.Th - 5 + +X.p.db : s.Tm < +X.p.Th - 5), db: 1 },
    { tag: "PAH-102", d: "Хүрэмний даралт өндөр", p: "M", on: () => s.Pj > +X.p.Plim + 0.3, db: 0 },
    { tag: "LAH-101", d: "Реактор халих (V өндөр)", p: "H", on: () => s.V > 2.25, db: 0 },
    { tag: "LAL-101", d: "Хутгуур ажиллаж, түвшин бага", p: "M", on: () => s.agit && s.V < 0.3 && ph !== 5, db: 0 },
    { tag: "XA-103", d: "Хутгуурын мотор зогссон", p: "H", on: () => X.p.fault === "agit" && ph >= 2 && ph <= 4, db: 0 },
    { tag: "FAL-104", d: "Хөргөх усны урсгал бага", p: "H", on: () => X.p.fault === "cw" && s.xc > 0.2, db: 0 },
    { tag: "TAL-105", d: "T хэмжүүр хөдөлгөөнгүй (PV stale)", p: "M", on: () => X.p.fault === "tt" && ph >= 2 && Math.abs(s.Tr - s.Tm) > 5, db: 0 },
  ].map((a) => Object.assign(a, { act: false, st: "N", shT: 0, hist: [] }));
  function init() {
    t = 0; ph = 0; phT = 0; state = "IDLE"; sp = 20; sisTrip = false; sel = "TIC"; log = [];
    s = { V: 0, Tr: 20, Tm: 20, Tj: 20, Pj: 0, xs: 0, xc: 0, xf: 0, xo: 0, X: 0, Qr: 0, agit: false, dTdt: 0, Tp: 20, u: 50, ups: 100 };
    TIC.init(50); TIC.auto = true; PIC.init(100); alms = DEF(); Hh.clear(); X.act("hold", { on: false, n: "HOLD ⇄ RESTART" });
  }
  const UA = () => (X.p.fault === "agit" ? 0.3 : 1) * 2.5 * clamp(s.V / 2, 0.15, 1.1) * (s.agit || X.p.fault === "agit" ? 1 : 0.35); // кВт/К
  function goPh(n, ev) { ph = n; phT = 0; X.row([nf(t / 60, 1), PH[n][0], ev || `${PH[n][1]} эхэллээ`, nf(s.Tr, 1), state]); if (n >= 1 && n <= 5) X.step(n === 1 ? 1 : n === 2 ? 2 : n === 3 ? 3 : 4); }
  function stepOnce(h) {
    const f = X.p.fault, run = state === "RUNNING", Vb = +X.p.Vb;
    // ---- ISA-88 үе шатууд (phase logic) ----
    if (run) {
      phT += h;
      if (ph === 1) { s.xf = 1; sp = s.Tr; if (s.V >= Vb && f !== "feed") { s.xf = 0; goPh(2); sp = s.Tr; } }
      else if (ph === 2) { sp = Math.min(+X.p.Th, sp + +X.p.ramp / 60 * h); if (s.Tm >= +X.p.Th - 1) goPh(3); }
      else if (ph === 3) { sp = +X.p.Th; if (phT >= +X.p.hold * 60) goPh(4); }
      else if (ph === 4) { sp = Math.max(+X.p.Tc, sp - 2 / 60 * h); if (s.Tm <= +X.p.Tc + 1) goPh(5); }
      else if (ph === 5) { s.xo = 1; if (s.V <= 0.02) { s.xo = 0; state = "COMPLETE"; goPh(6, `Багц дууслаа: хувирал X = ${nf(s.X * 100, 1)} %`); X.step(6); summary(); } }
    }
    if (!run) { s.xf = state === "HELD" ? 0 : s.xf; if (state !== "RUNNING" && ph !== 5) s.xo = 0; }
    if (f === "feed" && ph >= 1 && ph <= 3) s.xf = 1; // тэжээлийн хавхлага гацаж нээлттэй
    s.agit = s.V > 0.3 && ph >= 1 && ph <= 5 && f !== "agit";
    // ---- удирдлага: TIC (split-range) ба PIC (override, бага сонгогч) ----
    const ctlOn = (run || state === "HELD") && ph >= 2 && ph <= 4 && !sisTrip;
    let xs = 0, xc = 0;
    if (ctlOn) {
      // каскад: TIC-101 (мастер, реактор) → SP хүрэм = 20 + 1.6·OP → TIC-102 (боол, хүрэм) → split-range; энгийн: TIC-101 → split-range
      TIC.auto = true; const um = TIC.step(sp / 2, s.Tm / 2, h); s.um = um; let u = um;
      if (X.p.casc) { s.tjsp = 20 + 1.6 * um; TJC.auto = true; u = TJC.step(s.tjsp / 2, s.Tj / 2, h); } else { s.tjsp = NaN; TJC.init(um); }
      s.u = u; // 0–200 °C → 0–100 %
      const sSteam = clamp((u - 50) * 2, 0, 100), sCool = clamp((50 - u) * 2, 0, 100);
      PIC.auto = true; const up = PIC.step(+X.p.Plim / 6 * 100, s.Pj / 6 * 100, h); s.ups = up;
      sel = up < sSteam ? "PIC" : "TIC"; xs = Math.min(sSteam, up) / 100; xc = sCool / 100;
      const CC = X.p.casc ? TJC : TIC; if (sel === "PIC") CC.I += (50 + up / 2 - CC.v) * Math.min(1, h / 60); // гадаад reset (external reset feedback) — ханахгүй
      if (X.p.casc && (sel === "PIC" || TJC.sat)) TIC.I += ((s.Tj - 20) / 1.6 - TIC.v) * Math.min(1, h / 120); // мастер нь боолын бодит PV-г дагана
    } else { TIC.init(50); PIC.init(100); TJC.init(50); s.u = s.um = 50; s.tjsp = NaN; if (sisTrip) xc = 1; }
    if (f === "stm") xs = Math.max(xs, 0.15);
    s.xs = lag(s.xs, xs, 3, h); s.xc = lag(s.xc, xc, 3, h);
    // ---- процесс ----
    s.V = clamp(s.V + h * (s.xf * 6 - s.xo * 8) / 3600, 0, 2.6);
    s.Pj = lag(s.Pj, s.xs * (f === "sup" ? 3 : 6), 4, h); const steam = s.xs > 0.01 && s.Pj > 0.02, ua = UA();
    const k = 1 / 1500 * Math.exp(0.08 * Math.min(s.Tr - 120, 60)), dX = s.V > 0.1 && s.Tr > 60 ? k * (1 - s.X) : 0; s.X = clamp(s.X + dX * h, 0, 1); s.Qr = 250000 * (s.V / 2) * dX; // кВт (ΔH·V = 250 МЖ / 2 м³ → ΔT_ад ≈ 30 К)
    const mcw = (f === "cw" ? 0.05 : 1) * s.xc * 2.78 * 4.19, Qc = mcw > 1e-3 ? mcw * (1 - Math.exp(-ua / mcw)) * (s.Tr - 20) : 0;
    s.Tj = steam ? tsat(s.Pj) : s.xc > 0.02 ? lerp(s.Tr, 20, clamp(mcw / (mcw + ua), 0, 1)) : lag(s.Tj, s.Tr, 60, h);
    const Qs = steam ? ua * (s.Tj - s.Tr) : 0, C = Math.max(0.2, s.V) * 4000 + 600; // кЖ/К (+ хана)
    const Tp = s.Tr; s.Tr += h * (Qs - Qc + s.Qr - 0.02 * (s.Tr - 20)) / C; s.dTdt = lag(s.dTdt, (s.Tr - Tp) / h * 60, 20, h);
    s.Tm = f === "tt" ? s.Tm : lag(s.Tm, s.Tr, 8, h) + nz * 0.05;
    // ---- SIS: TAHH → багцыг зогсоож хөргөнө ----
    if (!sisTrip && s.Tm > +X.p.Th + 20) { sisTrip = true; state = "ABORTED"; X.note(`SIS: TAHH-101 (${nf(s.Tm, 0)} °C) — уур хаагдаж, хөргөлт 100 %, багц ABORT`, true); X.row([nf(t / 60, 1), PH[ph][0], "SIS ТРИП (TAHH)", nf(s.Tr, 1), "ABORTED"]); }
    t += h; almScan(h);
  }
  // ---- ISA-18.2 дохиолол: идэвхжих → UNACK; ACK; RTN; shelve (хугацаатай) ----
  function almScan(h) {
    for (const a of alms) {
      if (a.st === "SH") { a.shT -= h; if (a.shT <= 0) { a.st = a.act ? "UA" : "N"; } }
      const on = !!a.on(a);
      if (on && !a.act) { a.act = true; a.hist.push(t); if (a.st !== "SH") { a.st = "UA"; log.push(t); if (X.rows.length < 180) X.row([nf(t / 60, 1), a.tag, `Дохиолол (${PRI[a.p][0]}): ${a.d}`, nf(s.Tr, 1), "ИДЭВХТЭЙ"]); } }
      else if (!on && a.act) { a.act = false; if (a.st === "A") a.st = "N"; else if (a.st === "UA") a.st = "RU"; }
      a.hist = a.hist.filter((q) => t - q < 60);
    }
    log = log.filter((q) => t - q < 600);
  }
  const rate10 = () => log.length, chatter = () => alms.filter((a) => a.hist.length >= 3).length, standing = () => alms.filter((a) => a.act).length;
  function summary() {
    const n = alms.reduce((q, a) => q + (a.hist.length ? 1 : 0), 0);
    X.result(`Багц: V = ${nf(+X.p.Vb, 2)} м³, T<sub>барих</sub> = ${X.p.Th} °C, ${X.p.hold} мин → хувирал <b>${nf(s.X * 100, 1)} %</b>. Дохиолол: 10 мин-д ${rate10()} (ISA-18.2: ≤ 1–2 хэвийн, ≥ 10 — <b>үер</b>), chattering ${chatter()}, байнгын ${standing()}. Override (PIC-102) ${sel === "PIC" ? "идэвхтэй — хүрэмний даралтыг хязгаарласан" : "хүрэмний даралтыг хамгаалсан"}. Split-range: OP < 50 % хөргөлт, > 50 % уур.`);
  }
  /* ---- 3D: хүрэмтэй реактор ---- */
  const RX = -4.2, RZ = -1.1, RY = 0.9, RH = 2.2, RR = 1.0;
  [0, 1, 2, 3].forEach((i) => { const a = i * Math.PI / 2 + 0.785, l = X.cyl(0.06, 0.06, RY + 0.3, "#475569"); X.add(l, RX + Math.cos(a) * 0.9, 0, RZ + Math.sin(a) * 0.9); });
  const shell = X.cyl(RR, RR, RH, own(X, "#cbd5e1", { op: 0.3, r: 0.2, m: 0.3 }), { seg: 40, open: true }); X.add(shell, RX, RY, RZ);
  const jacket = X.cyl(RR + 0.12, RR + 0.12, RH * 0.7, own(X, "#64748b", { op: 0.35, r: 0.4, m: 0.4, side: 1 }), { seg: 40, open: true }); X.add(jacket, RX, RY + 0.05, RZ);
  const head = X.sphere(RR, "#cbd5e1", { m: 0.4, r: 0.3 }); head.scale.set(1, 0.35, 1); X.add(head, RX, RY + RH, RZ);
  const bot = X.sphere(RR, own(X, "#cbd5e1", { op: 0.35 }), {}); bot.scale.set(1, 0.3, 1); X.add(bot, RX, RY, RZ);
  const liqM = own(X, "#fde68a", { op: 0.8, r: 0.2 }), liq = X.cyl(RR * 0.96, RR * 0.96, 1, liqM, { seg: 36 }); X.add(liq, RX, RY, RZ);
  const mot = X.cyl(0.25, 0.25, 0.6, "#1e3a8a", { m: 0.4 }); X.add(mot, RX, RY + RH + 0.3, RZ); const gb = X.box(0.5, 0.3, 0.5, "#334155"); X.add(gb, RX, RY + RH + 0.2, RZ);
  const shaft = new T.Group(); X.add(shaft, RX, RY + 0.25, RZ); const sh = X.cyl(0.04, 0.04, RH, "#94a3b8", { m: 0.8 }); shaft.add(sh); [0, 1, 2].forEach((i) => { const b = X.box(0.9, 0.06, 0.16, "#94a3b8", { m: 0.7 }); b.rotation.y = i * 2.094; b.position.y = 0.15; shaft.add(b); });
  X.tag(shell, "Хүрэмтэй (jacketed) үечилсэн реактор 2.5 м³, шилэн бүрээстэй (хүрэмний даралт ≤ 3 бар), хутгууртай");
  const fv = ctlValve(X, { s: 0.6 }); X.add(fv.g, RX + 0.5, RY + RH + 0.9, RZ + 0.3); X.tag(fv.g, "XV-101 түүхий эдийн тэжээлийн хавхлага (6 м³/ц), FQ-101 тоолуур");
  pipe(X, [[RX + 2.2, RY + RH + 0.9, RZ + 0.3], [RX + 0.3, RY + RH + 0.9, RZ + 0.3], [RX + 0.3, RY + RH + 0.2, RZ + 0.3]], 0.05, "#64748b");
  const sv = ctlValve(X, { s: 0.6, act: "#dc2626" }); X.add(sv.g, RX - 2.0, RY + RH * 0.65, RZ); X.tag(sv.g, "TV-101A уурын хавхлага (split-range 50–100 %), PIC-102-оор хязгаарлагдана (override)");
  pipe(X, [[RX - 3.4, RY + RH * 0.65, RZ], [RX - RR - 0.12, RY + RH * 0.65, RZ]], 0.06, "#d4d4d8");
  const cw = ctlValve(X, { s: 0.6, act: "#0891b2" }); X.add(cw.g, RX - 2.0, RY + 0.4, RZ + 0.5); X.tag(cw.g, "TV-101B хөргөх усны хавхлага (split-range 0–50 %, урвуу)");
  pipe(X, [[RX - 3.4, RY + 0.4, RZ + 0.5], [RX - 0.6, RY + 0.4, RZ + 0.5], [RX - 0.6, RY + 0.4, RZ + 0.95]], 0.05, "#0ea5e9");
  const ov = ctlValve(X, { s: 0.5, act: "#475569" }); X.add(ov.g, RX + 1.2, 0.45, RZ + 0.4); pipe(X, [[RX, RY - 0.3, RZ], [RX, 0.45, RZ], [RX + 2.4, 0.45, RZ + 0.4]], 0.05, "#64748b"); X.tag(ov.g, "XV-102 юүлэх хавхлага");
  const tt = xmtr(X, { s: 0.7, c: "#dc2626" }); tt.g.rotation.y = Math.PI / 2; X.add(tt.g, RX + RR + 0.15, RY + 0.6, RZ); X.tag(tt.g, "TT-101 реакторын температур (Pt100, гильзэнд)");
  const pt = xmtr(X, { s: 0.6, c: "#2563eb" }); X.add(pt.g, RX - RR - 0.3, RY + RH * 0.75, RZ + 0.4); X.tag(pt.g, "PT-102 хүрэмний уурын даралт");
  const fSt = pulses(X, [[RX - 3.4, RY + RH * 0.65, RZ], [RX - RR - 0.12, RY + RH * 0.65, RZ]], 10, 0.05, "#f8fafc"), fCw = pulses(X, [[RX - 3.4, RY + 0.4, RZ + 0.5], [RX - 0.6, RY + 0.4, RZ + 0.5]], 10, 0.05, "#7dd3fc"), fFd = pulses(X, [[RX + 2.2, RY + RH + 0.9, RZ + 0.3], [RX + 0.3, RY + RH + 0.9, RZ + 0.3], [RX + 0.3, RY + RH + 0.2, RZ + 0.3]], 10, 0.05, "#fde047");
  const bcn = lamp(X, "#ef4444", 0.14); bcn.g.position.set(RX + 1.6, 4.5, RZ - 0.6); X.g.add(bcn.g); const bp = X.cyl(0.04, 0.04, 4.4, "#475569"); X.add(bp, RX + 1.6, 0, RZ - 0.75);
  const cs = console3D(X, [[3.1, 1.95, 900], [3.1, 1.95, 900]]); X.add(cs.g, 3.0, 0, 1.0, -0.3); const [s1, s2] = cs.scr; X.tag(cs.g, "DCS операторын станц: процессын график + faceplate, дохиоллын жагсаалт + тренд");
  const lbR = X.label("", [RX, RY + RH + 1.3, RZ]);
  /* ---- дэлгэц ---- */
  function draw1() { s1.set((c, W, H) => {
    c.fillStyle = "#334155"; c.fillRect(0, 0, W, 34); txt(c, `R-101 · ${state} · ${PH[ph][0]} ${PH[ph][1]}`, 12, 17, { f: F(17, 800), c: "#f8fafc" }); txt(c, `${nf(t / 60, 0)} мин ×${spd}`, W - 12, 17, { f: FM(15), c: "#cbd5e1", a: "right" });
    face(c, 8, 40, 150, H - 46, { tag: "TIC-101", desc: X.p.casc ? "мастер" : "split-range", unit: "°C", lo: 0, hi: 200, pv: s.Tm, sp, op: s.um, mode: sisTrip ? "LO" : ph >= 2 && ph <= 4 ? "AUTO" : "MAN", dec: 1, alm: alms[0].act || alms[1].act, lims: [[+X.p.Th + 8, "#ea580c"], [+X.p.Th + 20, "#b91c1c"]] });
    face(c, 164, 40, 130, H - 46, { tag: "TIC-102", desc: X.p.casc ? "хүрэм (боол)" : "унтраасан", unit: "°C", lo: 0, hi: 200, pv: s.Tj, sp: X.p.casc && Number.isFinite(s.tjsp) ? s.tjsp : null, op: X.p.casc ? s.u : 0, mode: X.p.casc && ph >= 2 && ph <= 4 ? "CAS" : "MAN", dec: 0 });
    face(c, 300, 40, 130, H - 46, { tag: "PIC-102", desc: "override (LS)", unit: "бар", lo: 0, hi: 6, pv: s.Pj, sp: +X.p.Plim, op: s.ups, mode: sel === "PIC" ? "CAS" : "AUTO", dec: 2, flag: sel === "PIC" ? "LS◄" : null, flagC: "#0e7490", lims: [[+X.p.Plim + 0.3, "#ca8a04"]] });
    // рецептийн самбар
    const x0 = 436, w = W - x0 - 8; rr(c, x0, 40, w, H * 0.46, 8); c.fillStyle = "#eef1f4"; c.fill(); txt(c, "ISA-88 рецепт", x0 + 10, 56, { f: F(15, 800) });
    PH.slice(1, 6).forEach(([id, n], i) => { const y = 74 + i * 30, on = ph === i + 1, done = ph > i + 1; rr(c, x0 + 10, y, w - 20, 24, 5); c.fillStyle = on ? (state === "HELD" ? "#f59e0b" : "#16a34a") : done ? "#cbd5e1" : "#f8fafc"; c.fill(); txt(c, `${id} · ${n}`, x0 + 18, y + 12, { f: F(13, 700), c: on ? "#fff" : "#0f172a" });
      const v = [`${nf(s.V, 2)}/${X.p.Vb} м³`, `${nf(sp, 0)}→${X.p.Th} °C`, `${nf(ph === 3 ? phT / 60 : 0, 0)}/${X.p.hold} мин`, `→ ${X.p.Tc} °C`, `${nf(s.V, 2)} м³`][i]; txt(c, v, x0 + w - 18, y + 12, { f: FM(12), a: "right", c: on ? "#fff" : "#475569" }); });
    // split-range график
    const gy = 40 + H * 0.46 + 6; gplot(c, x0, gy, w, H - gy - 6, [{ pts: [[0, 100], [50, 0], [100, 0]], c: "#0891b2", w: 2.5 }, { pts: [[0, 0], [50, 0], [100, 100]], c: "#dc2626", w: 2.5 }, { pts: [[s.u, s.xc * 100], [s.u, s.xs * 100]], c: "#111827", dots: 5, line: false }], { xr: [0, 100], yr: [0, 100], xl: X.p.casc ? "TIC-102 OP, %" : "TIC-101 OP, %", yl: "Хавхлага, %", fs: 12, bg: "#f8fafc", lines: [{ x: s.u, c: "#16a34a" }] });
  }); }
  function draw2() { s2.set((c, W, H) => {
    const fl = rate10() >= 10; c.fillStyle = fl ? "#7f1d1d" : "#334155"; c.fillRect(0, 0, W, 34);
    txt(c, `Дохиолол: 10 мин-д ${rate10()} ${fl ? "· ҮЕР (flood)!" : ""} · chattering ${chatter()} · байнгын ${standing()}`, 12, 17, { f: F(15, 800), c: "#f8fafc" });
    const list = alms.filter((a) => a.st !== "N").sort((a, b) => "CHML".indexOf(a.p) - "CHML".indexOf(b.p)).slice(0, 7);
    list.forEach((a, i) => { const y = 42 + i * 30, [pn, pc] = PRI[a.p], blink = a.st === "UA" && Math.floor(t / spd * 2) % 2 === 0;
      rr(c, 8, y, W - 16, 26, 4); c.fillStyle = a.st === "SH" ? "#e5e7eb" : blink ? pc : "#f8fafc"; c.fill(); c.strokeStyle = pc; c.lineWidth = 2; c.stroke();
      txt(c, a.tag, 16, y + 13, { f: F(13, 800), c: blink ? "#fff" : pc }); txt(c, a.d, 120, y + 13, { f: F(12, 600), c: blink ? "#fff" : "#0f172a" });
      txt(c, { UA: "UNACK", A: "ACK", RU: "RTN-UNACK", SH: `SHELVED ${nf(a.shT / 60, 0)}м` }[a.st] + " · " + pn, W - 16, y + 13, { f: F(12, 800), a: "right", c: blink ? "#fff" : "#334155" }); });
    if (!list.length) txt(c, "Идэвхтэй дохиолол алга", W / 2, 60, { f: F(15, 700), a: "center", c: "#15803d" });
    const ty = 42 + Math.max(2, list.length) * 30 + 6; trend(c, 4, ty, W - 8, H - ty - 4, Hh, { win: 9000, k: 1 / 60, leg: ["SP","T реактор","T хүрэм"], leg2: ["V"], top: [[0, "#1d4ed8", [8, 5], 2], [1, "#111827"], [2, "#dc2626", [4, 3], 1.8]], bot: [[3, "#7c3aed"]], yl: "T, °C", yr: [0, 200], yl2: "V, м³", yr2: [0, 2.6], xl: "t, мин", fs: 12, split: 0.62, lines: [{ y: +X.p.Th + 8, c: "#ea580c" }] });
  }); }
  const I = {
    title: "Үйлдвэрлэлийн процессын автоматжуулалт (DCS): ISA-88 үечилсэн реакторын рецепт, каскад, split-range, override, ISA-18.2 дохиоллын менежмент",
    goal: "Хүрэмтэй үечилсэн реакторын <b>ISA-88 рецепт</b> (дүүргэх → халаах → барих → хөргөх → юүлэх)-ийг DCS-ээр гүйцэтгэж үе шат, төлөв (RUNNING/HELD/ABORTED)-ийг удирдах; реактор → хүрэмний <b>каскад</b>, температурын <b>split-range</b> (уур/хөргөх ус) ба хүрэмний даралтын <b>override</b> (бага сонгогч, гадаад reset)-ийн ажиллагааг судлах; <b>ISA-18.2</b>-ын дагуу дохиоллын тэргүүлэх зэрэг, үер (flood), chattering, shelving-ийг шинжлэх; гэмтэл (хөргөх ус тасрах, хутгуур зогсох, мэдрэгч гацах) үед операторын үйлдэл ба SIS-ийг шалгах.",
    kit: ["Хүрэмтэй реактор 2.5 м³ (шилэн бүрээс), хутгуур", "TV-101A уур, TV-101B хөргөх ус (split-range), XV-101/102", "TT-101 (Pt100), PT-102, FQ-101", "DCS: TIC-101 (мастер), TIC-102 (хүрэм, боол), PIC-102, LS блок, рецептийн менежер (ISA-88)", "SIS: TAHH-101 (бие даасан)"],
    theory: "<p><b>ISA-88:</b> процессын загвар (үе шат → үйлдэл → алхам), физик загвар (талбай → нэгж R-101 → хяналтын модуль), процедурын төлөвийн машин: IDLE → RUNNING → HELD/RESTART → COMPLETE, ABORT. Рецептийн параметр (V, T, налуу, хугацаа) нь кодоос тусдаа.</p>" +
      "<p><b>Каскад:</b> мастер TIC-101 (реактор, удаан) нь боол TIC-102 (хүрэм, хурдан)-ийн SP-г өгнө — уурын шугамын даралт г.м хүрэмний эвдрэлийг боол контур мастерт хүрэхээс өмнө дарна (боол ≥ 3–5 дахин хурдан байх). <b>Split-range:</b> нэг TIC гаралт хоёр хавхлагыг хуваана: 0–50 % → хөргөх ус 100→0 %, 50–100 % → уур 0→100 %. <b>Override:</b> u<sub>уур</sub> = min(u<sub>TIC</sub>, u<sub>PIC</sub>) — хүрэмний даралт P<sub>lim</sub>-ээс хэтрэхэд PIC «ялна»; сонгогдоогүй контроллерын интеграл ханахгүйн тулд гадаад reset (external reset feedback).</p>" +
      "<p><b>Реактор:</b> m·c<sub>p</sub>·dT/dt = UA(T<sub>j</sub> − T) + Q<sub>урвал</sub> − Q<sub>хөргөлт</sub>; T<sub>j</sub> = T<sub>ханасан</sub>(P<sub>j</sub>); Q<sub>урвал</sub> = ΔH·V·k(T)(1 − X), k ∝ e<sup>0.08(T−120)</sup>, ΔT<sub>ад</sub> ≈ 30 К — хөргөлт алдагдвал халах хурд өсөж «runaway».</p>" +
      "<p><b>ISA-18.2 / EEMUA 191:</b> оператор 10 мин-д ≤ 1–2 дохиолол (хэвийн), ≥ 10 — <b>дохиоллын үер</b>; тэргүүлэх зэрэг (ноцтой/өндөр/дунд/бага), deadband ба on-delay-гаар chattering арилгана, shelving — хугацаатай, бүртгэлтэй; байнгын (standing) дохиолол байх ёсгүй.</p>",
    safety: "Шилэн бүрээстэй реакторын хүрэмд 3 бараас их уурын даралт, огцом дулааны цохилт (ΔT > 120 °C) өгөхгүй; экзотерм урвалд хөргөлтийн найдвартай байдал, SIS (TAHH → уур хаах, хөргөлт 100 %) заавал; дохиоллыг shelve хийхдээ шалтгаан, хугацааг бүртгэх; ABORT-ийн дараа реакторыг аюулгүй төлөвт хүргэнэ.",
    steps: ["Рецептийн параметрийг (V, T, налуу, барих хугацаа) оруулж START дарна", "CHARGE: тэжээл, түвшин, хутгуурын түгжээг ажиглана", "HEAT: SP налуу, split-range-ийн уурын хэсэг, PIC-102 override, каскадыг (TIC-102) шалгана", "HOLD: экзотерм урвалын дулааныг хөргөх ус (split-range 0–50 %) зайлуулахыг үзнэ", "COOL, DISCHARGE-ийг гүйцээж багцын үр дүнг бүртгэнэ", "Гэмтэл (хөргөх ус, хутгуур, TT) оруулж дохиоллын үер, SIS-ийг ажиглана", "Deadband, shelving, ACK-аар дохиоллын ачааллыг ISA-18.2-т нийцүүлнэ"],
    params: [
      { k: "Vb", n: "Багцын эзэлхүүн", u: "м³", min: 0.8, max: 2.2, step: 0.05, v: 1.8 },
      { k: "Th", n: "Халаах / барих T", u: "°C", min: 80, max: 140, step: 1, v: 120 },
      { k: "ramp", n: "Халаах налуу", u: "°C/мин", min: 0.5, max: 4, step: 0.1, v: 1.5 },
      { k: "hold", n: "Барих хугацаа", u: "мин", min: 5, max: 60, step: 1, v: 20 },
      { k: "Tc", n: "Хөргөх (юүлэх) T", u: "°C", min: 30, max: 70, step: 1, v: 45 },
      { k: "Plim", n: "Хүрэмний даралтын хязгаар (PIC-102)", u: "бар", min: 1, max: 5, step: 0.1, v: 3 },
      { k: "casc", n: "Каскад: TIC-101 → TIC-102 (хүрэм)", bool: true, v: false },
      { k: "db", n: "Дохиоллын deadband (TAH/TAL)", u: "°C", min: 0, max: 3, step: 0.1, v: 0 },
      { k: "fault", n: "Гэмтэл оруулах", opts: [["none", "Гэмтэлгүй"], ["cw", "Хөргөх ус тасарсан"], ["agit", "Хутгуурын мотор зогссон"], ["tt", "TT-101 гацсан (PV хөдлөхгүй)"], ["stm", "Уурын хавхлага нэвчдэг (15 %)"], ["sup", "Уурын шугамын даралт 6 → 3 бар унасан"], ["feed", "Тэжээлийн хавхлага нээлттэй гацсан"]], v: "none" },
    ],
    actions: [{ k: "start", n: "Багц эхлүүлэх (START)", icon: "play", pri: true }, { k: "hold", n: "HOLD ⇄ RESTART", icon: "timer" }, { k: "abort", n: "ABORT", icon: "minus" }, { k: "ack", n: "Дохиолол хүлээн авах (ACK)", icon: "check" }, { k: "shelve", n: "Shelve (30 мин)", icon: "rec" }, { k: "spd", n: "Хурд ×30 ⇄ ×120", icon: "bolt" }],
    chart: { x: "t, мин", y: "T, °C", type: "line", series: [{ n: "SP", c: "#1d4ed8" }, { n: "T реактор", c: "#111827" }, { n: "T хүрэм", c: "#dc2626" }, { n: "V × 50", c: "#7c3aed" }] },
    cols: ["t, мин", "Үе шат / таг", "Үйл явдал", "T_r, °C", "Төлөв"],
    view: { pos: [-0.4, 6.8, 13.8], target: [-0.6, 2.0, -0.4] },
    reset() { X.plotClear(); X.result(null); init(); },
    onParam(k, v) {
      if (k === "db") X.step(6);
      if (k === "fault" && v !== "none") { X.step(5); X.note({ cw: "Хөргөх ус тасарлаа: барих үед экзотерм дулаан зайлуулагдахгүй!", agit: "Хутгуур зогслоо: UA 70 % буурна, халалт жигд бус", tt: "TT-101 гацлаа — DCS буруу PV-ээр удирдана", stm: "Уурын хавхлага нэвчиж байна (15 %)", sup: "Уурын шугамын даралт унав: каскадгүй үед мастер удаан мэдэрнэ, каскадын TIC-102 хурдан нөхнө", feed: "Тэжээлийн хавхлага хаагдахгүй — халих аюул" }[v], true); }
    },
    onAction(k, down) {
      if (down === false) return;
      if (k === "start") { if (state === "RUNNING") return; if (state !== "IDLE") init(); state = "RUNNING"; goPh(1, "START: багц эхэллээ"); X.step(0); }
      else if (k === "hold") { if (state === "RUNNING") { state = "HELD"; X.act("hold", { on: true }); X.row([nf(t / 60, 1), PH[ph][0], "HOLD", nf(s.Tr, 1), "HELD"]); } else if (state === "HELD") { state = "RUNNING"; X.act("hold", { on: false }); X.row([nf(t / 60, 1), PH[ph][0], "RESTART", nf(s.Tr, 1), "RUNNING"]); } }
      else if (k === "abort") { if (state === "RUNNING" || state === "HELD") { state = "ABORTED"; s.xf = 0; X.row([nf(t / 60, 1), PH[ph][0], "ABORT (оператор)", nf(s.Tr, 1), "ABORTED"]); X.note("ABORT: бүх хавхлага аюулгүй төлөвт"); } }
      else if (k === "ack") { let n = 0; alms.forEach((a) => { if (a.st === "UA") { a.st = "A"; n++; } else if (a.st === "RU") { a.st = "N"; n++; } }); X.note(`${n} дохиолол хүлээн авлаа`); }
      else if (k === "shelve") { const a = alms.filter((q) => q.st !== "N" && q.st !== "SH" && q.p !== "C").sort((p, q) => q.hist.length - p.hist.length)[0]; if (!a) { X.note("Shelve хийх (ноцтой бус) дохиолол алга"); return; } a.st = "SH"; a.shT = 1800; X.row([nf(t / 60, 1), a.tag, "SHELVED 30 мин (бүртгэлтэй)", nf(s.Tr, 1), "—"]); X.note(`${a.tag} 30 мин shelve хийлээ — ноцтой дохиоллыг shelve хийхгүй`); X.step(6); }
      else if (k === "spd") { spd = spd === 30 ? 120 : 30; X.act("spd", { on: spd > 30 }); }
    },
    tick(dt) {
      if (gN(dt)) nz = R.g();
      sim(dt, spd, stepOnce);
      if (gP(dt)) { Hh.push(t, sp, s.Tm, s.Tj, s.V); const t0 = t - 9000; X.plotSet(0, Hh.ser(0, t0, 1 / 60)); X.plotSet(1, Hh.ser(1, t0, 1 / 60)); X.plotSet(2, Hh.ser(2, t0, 1 / 60)); X.plotSet(3, Hh.ser(3, t0, 1 / 60).map((p) => [p[0], p[1] * 50])); }
      if (gD(dt)) { draw1(); draw2(); fv.set(s.xf); sv.set(s.xs); cw.set(s.xc); ov.set(s.xo); const f = clamp(s.V / 2.5, 0, 1); liq.scale.y = Math.max(0.001, f * RH); liq.visible = s.V > 0.01; liqM.color.copy(X.col(s.X > 0.5 ? "#f59e0b" : "#fde68a")); }
      shaft.rotation.y += dt * (s.agit ? 6 : 0); const hiA = alms.some((a) => a.st === "UA" && (a.p === "C" || a.p === "H")); bcn.set(hiA && Math.sin(t * 3) > 0);
      fSt.set(s.xs > 0.02, 1 + s.xs * 3); fSt.tick(dt); fCw.set(s.xc > 0.02 && X.p.fault !== "cw", 1 + s.xc * 3); fCw.tick(dt); fFd.set(s.xf > 0.5, 2); fFd.tick(dt);
      setL(lbR, `R-101: ${PH[ph][0]} · ${nf(s.Tr, 1)} °C · ${nf(s.V, 2)} м³`);
    },
    read() {
      return [["Төлөв / үе шат", `${state} / ${PH[ph][0]}`], ["T реактор (PV)", `${nf(s.Tr, 1)} (${nf(s.Tm, 1)})`, "°C"], ["SP", nf(sp, 1), "°C"], ["T хүрэм / P хүрэм", `${nf(s.Tj, 1)} °C / ${nf(s.Pj, 2)} бар`], ["TIC OP → уур / хөргөлт", `${nf(s.u, 0)} → ${nf(s.xs * 100, 0)} / ${nf(s.xc * 100, 0)}`, "%"],
        ["Override сонгогч", sel === "PIC" ? "PIC-102 (даралт)" : X.p.casc ? "TIC-102 (каскад)" : "TIC-101"], ["SP хүрэм (каскад)", Number.isFinite(s.tjsp) ? nf(s.tjsp, 1) : "—", "°C"], ["Урвалын дулаан", nf(s.Qr, 0), "кВт"], ["Хувирал X", nf(s.X * 100, 1), "%"], ["Эзэлхүүн", nf(s.V, 3), "м³"], ["dT/dt", nf(s.dTdt, 2), "°C/мин"], ["Дохиолол / 10 мин", rate10()], ["Байнгын / chattering", `${standing()} / ${chatter()}`], ["SIS", sisTrip ? "ТРИП" : "хэвийн"]];
    },
    busy: () => true,
    snap: () => ({ s, t, ph, phT, state, sp, sisTrip, al: alms.map((a) => [a.st, a.act, a.shT]) }),
    load(d) { if (!d || !d.s) return; s = Object.assign({}, s, d.s); t = +d.t || 0; ph = clamp(+d.ph || 0, 0, 6); phT = +d.phT || 0; state = String(d.state || "IDLE"); sp = +d.sp || 20; sisTrip = !!d.sisTrip; if (Array.isArray(d.al)) d.al.forEach((q, i) => { if (alms[i] && Array.isArray(q)) { alms[i].st = String(q[0] || "N"); alms[i].act = !!q[1]; alms[i].shT = +q[2] || 0; } }); },
  };
  return I;
};

L.sim("pctl", (X, mode, sub) => (ME[mode] || ME.temp)(X, sub));
})();
