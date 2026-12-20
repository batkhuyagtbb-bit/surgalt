/* surgalt.mn — лабораторийн хөдөлгүүр «psup»: цахилгаан хангамж (их сургуулийн «Цахилгаан хангамж» хөтөлбөр, инженерийн түвшин).
   lf   — 10 кВ-ын түгээх сүлжээний ачааллын урсгал (backward–forward sweep, нээлттэй цагираг, NOP, конденсатор, DG)
   sub  — 110/10 кВ дэд станцын шуурхай сэлгэлт (хоёр шин систем, блоклол, сэлгэлтийн бланк, РПН)
   xsel — трансформатор сонголт (ачааллын график, n−1, IEC 60076-7 халуун цэг, хуучрал, ХЯ+БЗ алдагдал, TOC)
   load — цахилгаан ачааллын тооцоо (шаардлагын/нэгэн зэрэг ажиллах коэф., Kи·Kм арга, график, Tmax)
   sc   — богино залгаа IEC 60909 (c-коэф., K_T, 3ф/2ф/1ф, симметр бүрдүүлэгч, κ, i_p, I_th, тэсвэр)
   prot — гал хамгаалагч/автомат таслуурын сонгомол чанар (log-log, I²t) ба 110 кВ шугамын дистанц хамгаалалт (21, R–X)
   pq   — эрчим хүчний чанар (sag/swell/тасалдал — ITIC, гармоник THD, фликер Pst, тэгш бус, давтамж, EN 50160 7 хоног)
   loss — шугам/трансформаторын алдагдал (τ, k_ф), тоолуурын тэнцэл, хүчдэл өсгөх, эдийн засгийн огтлол, нөхөлт
   plan — түгээх сүлжээний төлөвлөлт (ачааллын төв, MST фидер, λ·r → SAIFI/SAIDI/ENS, NPV)
   melec.supply (уурхайн хангамж), melec.relay (IDMT), melec.pfc (cos φ нөхөлт, резонанс)-ыг давхардуулахгүй, нөхнө.
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (том объектыг масштабтай загвараар). Шуугиан — сийдтэй rng.
   Кадр бүрд геометр, материал үүсгэхгүй; канвасыг зөвхөн өөрчлөгдсөн үед, хязгаарлагдсан давтамжтай дахин зурна. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, SQ3 = Math.sqrt(3), W50 = TAU * 50;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const lg = (v) => Math.log10(Math.max(v, 1e-12));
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
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 10 }, o || {}));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// сийдтэй санамсаргүй тоо (mulberry32) ба Гауссын шуугиан — хамтрагчид ижил дараалал авна
function rng(seed) { let s = (seed >>> 0) || 1; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.g = () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); }; r.seed = (v) => { s = (v >>> 0) || 1; }; return r; }
// комплекс тоо [re, im]
const C = (a, b = 0) => [a, b], cadd = (a, b) => [a[0] + b[0], a[1] + b[1]], csub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], cconj = (a) => [a[0], -a[1]], csc = (a, k) => [a[0] * k, a[1] * k];
const cdiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1] || 1e-30; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
const cabs = (a) => Math.hypot(a[0], a[1]), carg = (a) => Math.atan2(a[1], a[0]), cpol = (m, a) => [m * Math.cos(a), m * Math.sin(a)];
// хүснэгтийн шугаман ба log–log интерполяц: tab = [[x, y], …] (x өсөх)
function itab(tab, x) { if (x <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [a, b] = [tab[i - 1], tab[i]]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); } return tab[tab.length - 1][1]; }
function ltab(tab, x) { if (x <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [a, b] = [tab[i - 1], tab[i]]; return 10 ** lerp(lg(a[1]), lg(b[1]), (lg(x) - lg(a[0])) / (lg(b[0]) - lg(a[0]))); } return tab[tab.length - 1][1]; }
const pvf = (r, n) => r > 0 ? (1 - (1 + r) ** -n) / r : n; // өнөөгийн үнэ цэнийн коэффициент (аннуитет)
const sum = (a) => a.reduce((s, v) => s + v, 0);

/* ---------- цахилгаан сүлжээний нийтлэг тооцоо ---------- */
// Радиал сүлжээний backward–forward sweep. n — зангилаа (0 = тэжээлийн шин), br = [{a, b, z:[R, X] Ом, on}], S = [[P кВт, Q квар]] (генерац сөрөг),
// U0 — тэжээлийн шугамын хүчдэл, кВ, o.ysh[i] — шунтын дамжуулал (См, + багтаамж). Буцаана: {V (фазын, кВ, комплекс), Ib (А, эцэг→хүү), U (шугамын, кВ),
// Pl/Ql (алдагдал кВт/квар), Ps/Qs (тэжээл), it, mesh (цагираг хаалттай), live[], par[], pbr[], order[]}
function sweep(n, br, S, U0, o = {}) {
  const adj = Array.from({ length: n }, () => []); br.forEach((b, k) => { if (b.on !== false) { adj[b.a].push([b.b, k]); adj[b.b].push([b.a, k]); } });
  const par = Array(n).fill(-1), pbr = Array(n).fill(-1), live = Array(n).fill(false), order = [0]; live[0] = true;
  for (let i = 0; i < order.length; i++) for (const [m, k] of adj[order[i]]) if (!live[m]) { live[m] = true; par[m] = order[i]; pbr[m] = k; order.push(m); }
  const nE = br.filter((b) => b.on !== false && live[b.a] && live[b.b]).length, mesh = nE > order.length - 1;
  if (mesh) return meshLF(n, br, S, U0, o, live, order);
  const V0 = U0 / SQ3, V = Array.from({ length: n }, (_, i) => live[i] ? C(V0) : C(0)), Ib = br.map(() => C(0)); let it = 0, dmax = 1;
  for (it = 1; it <= 60 && dmax > 1e-7; it++) {
    const Isub = V.map((v, i) => { if (!live[i] || i === 0) return C(0); let I = S[i] ? cconj(cdiv(C(S[i][0] / 3, S[i][1] / 3), v)) : C(0); if (o.ysh?.[i]) I = cadd(I, cmul(C(0, o.ysh[i] * 1000), v)); return I; });
    for (let j = order.length - 1; j > 0; j--) { const i = order[j]; Ib[pbr[i]] = Isub[i]; Isub[par[i]] = cadd(Isub[par[i]], Isub[i]); }
    dmax = 0; for (let j = 1; j < order.length; j++) { const i = order[j], nv = csub(V[par[i]], csc(cmul(br[pbr[i]].z, Ib[pbr[i]]), 1e-3)); dmax = Math.max(dmax, cabs(csub(nv, V[i]))); V[i] = nv; }
    if (o.hist) o.hist.push(dmax * 1e3);
    if (it > 2 && (!Number.isFinite(dmax) || dmax > 1e3)) { it = 99; break; }
  }
  br.forEach((b, k) => { if (pbr[b.a] === k) Ib[k] = csc(Ib[k], -1); }); // гүйдлийг a → b чиглэлд
  return lfOut(n, br, S, U0, V, Ib, live, it, false, par, pbr, order);
}
// Хаалттай цагираг: зангилааны дамжуулалын матрицаар (Y·V = I) давталт — комплекс Гауссын арга
function meshLF(n, br, S, U0, o, live, order) {
  const idx = order.slice(1), m = idx.length, pos = Array(n).fill(-1); idx.forEach((i, k) => (pos[i] = k));
  const Y = Array.from({ length: m }, () => Array.from({ length: m }, () => C(0))), y0 = Array.from({ length: m }, () => C(0));
  br.forEach((b) => { if (b.on === false || !live[b.a] || !live[b.b]) return; const y = cdiv(C(1), b.z), pa = pos[b.a], pb = pos[b.b];
    if (pa >= 0) Y[pa][pa] = cadd(Y[pa][pa], y); if (pb >= 0) Y[pb][pb] = cadd(Y[pb][pb], y);
    if (pa >= 0 && pb >= 0) { Y[pa][pb] = csub(Y[pa][pb], y); Y[pb][pa] = csub(Y[pb][pa], y); } else if (pa >= 0) y0[pa] = cadd(y0[pa], y); else if (pb >= 0) y0[pb] = cadd(y0[pb], y); });
  const V0 = U0 / SQ3, V = Array.from({ length: n }, (_, i) => live[i] ? C(V0) : C(0)); let it = 0, dmax = 1;
  for (it = 1; it <= 60 && dmax > 1e-7; it++) {
    const A = Y.map((r) => r.map((c) => c.slice())), bv = idx.map((i, k) => { let I = S[i] ? cconj(cdiv(C(S[i][0] / 3, S[i][1] / 3), V[i])) : C(0); if (o.ysh?.[i]) I = cadd(I, cmul(C(0, o.ysh[i] * 1000), V[i]));
      return cadd(csc(I, -1e-3), csc(y0[k], V0)); }); // кВ·См = кА → А: 1e-3
    for (let c = 0; c < m; c++) { let p = c; for (let r = c + 1; r < m; r++) if (cabs(A[r][c]) > cabs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; [bv[c], bv[p]] = [bv[p], bv[c]];
      for (let r = c + 1; r < m; r++) { const f = cdiv(A[r][c], A[c][c]); for (let k = c; k < m; k++) A[r][k] = csub(A[r][k], cmul(f, A[c][k])); bv[r] = csub(bv[r], cmul(f, bv[c])); } }
    const x = Array(m); for (let r = m - 1; r >= 0; r--) { let s = bv[r]; for (let k = r + 1; k < m; k++) s = csub(s, cmul(A[r][k], x[k])); x[r] = cdiv(s, A[r][r]); }
    dmax = 0; idx.forEach((i, k) => { dmax = Math.max(dmax, cabs(csub(x[k], V[i]))); V[i] = x[k]; }); if (o.hist) o.hist.push(dmax * 1e3);
    if (!Number.isFinite(dmax)) { it = 99; break; }
  }
  const Ib = br.map((b) => b.on === false || !live[b.a] || !live[b.b] ? C(0) : csc(cdiv(csub(V[b.a], V[b.b]), b.z), 1e3));
  return lfOut(n, br, S, U0, V, Ib, live, it, true, [], [], order);
}
function lfOut(n, br, S, U0, V, Ib, live, it, mesh, par, pbr, order) {
  let Pl = 0, Ql = 0; br.forEach((b, k) => { const I2 = cabs(Ib[k]) ** 2; Pl += 3 * I2 * b.z[0] / 1e3; Ql += 3 * I2 * b.z[1] / 1e3; });
  // a → b чиглэлийн чадал (кВт, квар) ба тэжээлийн шинээс гарах нийт чадал
  const Sab = br.map((b, k) => { const s = csc(cmul(V[b.a], cconj(Ib[k])), 3); return [fin(s[0]), fin(s[1])]; });
  let Ps = 0, Qs = 0; br.forEach((b, k) => { if (b.on === false) return; if (b.a === 0) { Ps += Sab[k][0]; Qs += Sab[k][1]; } else if (b.b === 0) { Ps -= Sab[k][0]; Qs -= Sab[k][1]; } });
  const U = V.map((v) => fin(cabs(v) * SQ3)), ok = it < 61 && V.every((v) => Number.isFinite(v[0]));
  return { V, Ib, Sab, U, Pl: fin(Pl), Ql: fin(Ql), Ps: fin(Ps), Qs: fin(Qs), it, ok, mesh, live, par, pbr, order };
}
// Хоногийн ачааллын график (цагаар, P/Pmax), Монголын өвлийн ердийн хэлбэр
const PROF = {
  res: [0.42, 0.36, 0.33, 0.32, 0.33, 0.38, 0.52, 0.70, 0.72, 0.62, 0.58, 0.60, 0.66, 0.62, 0.58, 0.60, 0.68, 0.82, 0.95, 1.00, 0.97, 0.88, 0.72, 0.55],
  com: [0.25, 0.24, 0.23, 0.23, 0.24, 0.28, 0.40, 0.62, 0.85, 0.95, 0.98, 1.00, 0.96, 0.98, 0.97, 0.95, 0.90, 0.82, 0.65, 0.50, 0.42, 0.36, 0.30, 0.27],
  ind: [0.45, 0.42, 0.42, 0.42, 0.44, 0.50, 0.70, 0.92, 0.98, 1.00, 0.98, 0.90, 0.80, 0.95, 1.00, 0.98, 0.95, 0.90, 0.85, 0.80, 0.75, 0.65, 0.55, 0.48],
  ger: [0.85, 0.90, 0.92, 0.92, 0.88, 0.80, 0.75, 0.70, 0.55, 0.45, 0.42, 0.42, 0.44, 0.42, 0.42, 0.45, 0.55, 0.75, 0.92, 1.00, 0.98, 0.95, 0.92, 0.88],
};
const profAt = (p, h) => { const a = ((h % 24) + 24) % 24, i = Math.floor(a), f = a - i; return lerp(p[i], p[(i + 1) % 24], f); };
// графикийн үзүүлэлт: дундаж, ачаалал дүүргэлт k_з = Pср/Pmax, хэлбэрийн коэф. k_ф = √(P²ср)/Pср, Tmax, τ
function profStats(p, season = 0.78) {
  const mx = Math.max(...p), av = sum(p) / p.length, rms = Math.sqrt(sum(p.map((v) => v * v)) / p.length), kz = av / mx, kf = rms / av;
  const Tmax = 8760 * kz * season, tau = (0.124 + Tmax / 1e4) ** 2 * 8760, tauKf = 8760 * season * (rms / mx) ** 2;
  return { mx, av, rms, kz, kf, Tmax, tau, tauKf };
}
// 10/0.4 кВ-ын тосон трансформаторын стандарт мөр (ТМГ/ДС төрөл): S кВА, P0, Pk кВт, uk %, үнэ сая ₮
const TR10 = [[250, 0.55, 3.7, 4.5, 32], [400, 0.80, 5.5, 4.5, 42], [630, 1.05, 7.6, 5.5, 55], [1000, 1.55, 10.8, 5.5, 76], [1250, 1.8, 13.5, 6, 90], [1600, 2.1, 16.0, 6, 107], [2000, 2.6, 19.5, 6, 128], [2500, 3.1, 23.5, 6, 152]].map(([S, P0, Pk, uk, cost]) => ({ S, P0, Pk, uk, cost }));
const trOf = (S) => TR10.find((t) => t.S === +S) || TR10[3];

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px) => `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, logx, logy, xl, yl, lines, fs, dark, under, over}) — самбар / HMI дээрх график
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
  const dec = (lo, hi) => [0.001, 0.01, 0.1, 1, 10, 100, 1000, 1e4, 1e5, 1e6].filter((v) => v >= lo * 0.999 && v <= hi * 1.001);
  const xt = o.xt || (o.logx ? dec(xa, xb) : ticks(xa, xb, o.nx || 5)), yt = o.yt || (o.logy ? dec(ya, yb) : ticks(ya, yb, o.ny || 4));
  const lc = dk ? "#94a3b8" : "#475569", lab = (v) => Math.abs(v) >= 1e4 ? (v / 1e3) + "k" : String(v);
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = lc; c.fillText(lab(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = lc; c.fillText(lab(v), xx, Y0 + ph + 4); }
  c.strokeStyle = dk ? "#475569" : "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  if (o.under) o.under(sx, sy, X0, Y0, pw, ph);
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.fill && s.pts.length > 1) { c.globalAlpha = 0.18; c.beginPath(); c.moveTo(sx(s.pts[0][0]), sy(o.yr ? o.yr[0] : ya)); for (const p of s.pts) c.lineTo(sx(p[0]), sy(p[1])); c.lineTo(sx(s.pts[s.pts.length - 1][0]), sy(o.yr ? o.yr[0] : ya)); c.fill(); c.globalAlpha = 1; }
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let pen = false; for (const p of s.pts) { if (!Number.isFinite(p[1]) || !Number.isFinite(p[0])) { pen = false; continue; } if (pen) c.lineTo(sx(p[0]), sy(p[1])); else { c.moveTo(sx(p[0]), sy(p[1])); pen = true; } } c.stroke(); }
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
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: dk ? "#cbd5e1" : "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: dk ? "#cbd5e1" : "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
function chip(c, s, x, y, bg, fg = "#ffffff", fs = 16) { c.font = F(fs, 800); const w = c.measureText(s).width + fs; rr(c, x, y - fs * 0.75, w, fs * 1.5, fs * 0.4); c.fillStyle = bg; c.fill(); txt(c, s, x + fs / 2, y, { f: F(fs, 800), c: fg }); return w; }
// баруун талын «түлхүүр — утга» жагсаалт
function kv(c, x0, x1, y0, rows, fs = 21, lh = 34) { let y = y0; for (const [a, v, col] of rows) { txt(c, a, x0, y, { f: F(fs, 600), c: "#475569" }); txt(c, v, x1, y, { f: FM(fs + 1), a: "right", c: col || "#0f172a" }); y += lh; } return y; }
const vcol = (u) => u < 0.9 || u > 1.1 ? "#dc2626" : u < 0.95 || u > 1.05 ? "#f59e0b" : "#16a34a"; // хүчдэлийн өнгө (о.н.)
const ldcol = (k) => k > 1 ? "#dc2626" : k > 0.8 ? "#f59e0b" : "#16a34a"; // ачааллын өнгө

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
function lamp(X, hex = "#22c55e", r = 0.09, o = {}) {
  const m = own(X, hex, { r: 0.3, e: hex, ei: 0 }), g = new T.Group();
  const base = X.cyl(r * 1.25, r * 1.25, 0.06, "#1f2937", { seg: 16 }); base.rotation.x = Math.PI / 2; g.add(base);
  const lens = new T.Mesh(new T.SphereGeometry(r, 16, 10, 0, TAU, 0, Math.PI / 2), m); lens.rotation.x = Math.PI / 2; lens.position.z = 0.06; g.add(lens);
  let st = null, hc = hex;
  return { g, m, set(on, hx) { const c = hx || hex; if (st === on && hc === c) return; st = on; if (hc !== c) { hc = c; m.color.copy(X.col(c)); m.emissive.copy(X.col(c)); } m.emissiveIntensity = on ? (o.ei || 1.6) : 0.02; } };
}
// самбарын аналог хэмжүүр: {g, set(0..1)}
function meter(X, title, o = {}) {
  const w = o.w || 0.9, h = o.h || 0.75, g = new T.Group();
  const fr = X.box(w, h, 0.18, o.frame || "#1f2937", { r: 0.5 }); fr.position.set(0, -h / 2, -0.095); g.add(fr);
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
  const needle = new T.Mesh(ng, X.mat("#b91c1c", { r: 0.4 })); pv.add(needle);
  let lastA = 99;
  return { g, set(f) { const a = 0.3 * Math.PI * (1 - 2 * clamp(fin(f), -0.02, 1.05)); if (Math.abs(a - lastA) > 1e-4) { lastA = a; needle.rotation.z = a; } } };
}
// аппаратын шүүгээ
function cabinet(X, w, h, d, hex = "#d4d9df", o = {}) {
  const g = new T.Group(); g.add(X.rbox(w, h, d, 0.04, hex, { r: 0.55, m: 0.15 }));
  const nd = o.doors || 1, dw = w / nd;
  for (let i = 0; i < nd; i++) {
    const s = X.box(0.012, h * 0.94, 0.01, "#6b7280"); s.position.set(-w / 2 + dw * i + 0.02, h * 0.03, d / 2 + 0.004); if (i) g.add(s);
    const hd = X.box(0.05, 0.28, 0.05, "#374151", { m: 0.5 }); hd.position.set(-w / 2 + dw * (i + 1) - 0.12, h * 0.48, d / 2 + 0.02); g.add(hd);
  }
  if (o.plinth !== false) { const p = X.box(w, 0.12, d * 0.96, "#1f2937"); g.add(p); }
  return g;
}
// фарфор изолятор (ребертэй): өндөр h
function bushing(X, h, r = 0.08, hex = "#8a5a3c") {
  const pts = [[0.001, 0]], n = Math.max(3, Math.round(h / (r * 1.3)));
  for (let i = 0; i < n; i++) { const y0 = h * i / n, y1 = h * (i + 0.5) / n; pts.push([r, y0], [r * 1.9, y0 + (y1 - y0) * 0.45], [r * 1.9, y0 + (y1 - y0) * 0.7], [r, y1]); }
  pts.push([r * 0.7, h], [0.001, h]);
  const g = new T.Group(); g.add(X.lathe(pts, hex, { r: 0.25, seg: 14 }));
  const cap = X.cyl(r * 0.55, r * 0.55, r * 1.6, "#c8ccd2", { m: 0.85, r: 0.25, seg: 10 }); cap.position.y = h; g.add(cap);
  return g;
}
// тостой хүчний трансформатор: {g, tank, tankM, hv[], lv[], radiators, H, W, D, topY}
function xfmr(X, o = {}) {
  const g = new T.Group(), W = o.w || 2.4, H = o.h || 2.2, D = o.d || 1.3, hex = o.c || "#5b6b78";
  const tankM = own(X, hex, { r: 0.55, m: 0.25 });
  const tank = X.rbox(W, H, D, 0.05, tankM); tank.position.y = 0.25; g.add(tank);
  const lid = X.box(W + 0.14, 0.07, D + 0.14, hex, { r: 0.5, m: 0.3 }); lid.position.y = H + 0.25; g.add(lid);
  g.add(X.box(W * 0.9, 0.25, D * 0.7, "#2b3440", { m: 0.4 }));
  const radiators = new T.Group(), fg = new T.BoxGeometry(0.04, H * 0.78, D * 0.5), fm = X.mat(hex, { r: 0.5, m: 0.25 });
  [-1, 1].forEach((s) => { for (let i = 0; i < 7; i++) { const f = new T.Mesh(fg, fm); f.position.set(s * (W / 2 + 0.12 + i * 0.075), 0.25 + H * 0.5, 0); radiators.add(f); } });
  g.add(radiators);
  if (o.cons !== false) { const cons = X.cyl(0.22, 0.22, W * 0.6, hex, { m: 0.3, r: 0.45, seg: 20 }); cons.rotation.z = Math.PI / 2; cons.position.set(W * 0.3, H + 0.25 + 0.5, -D * 0.32); g.add(cons);
    [-0.2, 0.2].forEach((x) => { const s = X.box(0.07, 0.38, 0.07, hex); s.position.set(x * W, H + 0.3, -D * 0.32); g.add(s); }); }
  const hv = [], lv = [];
  [-1, 0, 1].forEach((i) => { const b = bushing(X, o.hvH || 1.0, 0.07); b.position.set(i * W * 0.28, H + 0.29, -D * 0.05); g.add(b); hv.push(b); });
  [-1.5, -0.5, 0.5, 1.5].forEach((i) => { const b = bushing(X, 0.42, 0.06, "#7a4d33"); b.position.set(i * W * 0.17, H + 0.29, D * 0.34); g.add(b); lv.push(b); });
  if (o.plate) { const np = X.text(o.plate, { w: Math.min(W * 0.8, 1.2), size: 44, color: "#0f172a", bg: "#e5e7eb" }); np.position.set(0, 0.25 + H * 0.72, D / 2 + 0.012); g.add(np); }
  return { g, tank, tankM, hv, lv, radiators, W, H, D, topY: H + 0.29 };
}
// гүйдлийн «импульс» (зам дагуу хөдлөх бөмбөлгүүд): {mesh, set(on, speed), tick(dt)}
function pulses(X, pts, n = 24, r = 0.07, hex = "#fde047") {
  const V = pts.map((p) => new T.Vector3(...p)), Ls = [0]; for (let i = 1; i < V.length; i++) Ls.push(Ls[i - 1] + V[i].distanceTo(V[i - 1]));
  const tot = Ls[Ls.length - 1] || 1, im = new T.InstancedMesh(new T.SphereGeometry(r, 8, 6), basic(X, { c: hex, op: 0.95, add: true }), n);
  im.renderOrder = 5; const m4 = new T.Matrix4(), v = new T.Vector3(); let ph = 0, on = false, sp = 1;
  const at = (d) => { let i = 1; while (i < Ls.length - 1 && Ls[i] < d) i++; const u = (d - Ls[i - 1]) / Math.max(1e-6, Ls[i] - Ls[i - 1]); v.lerpVectors(V[i - 1], V[i], clamp(u, 0, 1)); return v; };
  const P = { mesh: im, set(o, s = 1) { on = o; sp = s; },
    tick(dt) { if (!on) { if (P._v) { for (let i = 0; i < n; i++) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; P._v = false; } return; }
      P._v = true; ph = ((ph + dt * sp / tot * 2) % 1 + 1) % 1;
      for (let i = 0; i < n; i++) { const p = at(((i / n + ph) % 1) * tot); m4.makeScale(1, 1, 1); m4.setPosition(p.x, p.y, p.z); im.setMatrixAt(i, m4); }
      im.instanceMatrix.needsUpdate = true; } };
  for (let i = 0; i < n; i++) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); } return P;
}
// хайрцаг хэлбэрийн дэд станц (КТП 10/0.4 кВ): {g, lp (гэрэл), body}
function kiosk(X, o = {}) {
  const g = new T.Group(), w = o.w || 0.9, h = o.h || 0.75, d = o.d || 0.6;
  const body = X.rbox(w, h, d, 0.03, o.c || "#d6d3c4", { r: 0.7 }); g.add(body);
  const roof = X.box(w + 0.12, 0.06, d + 0.12, o.roof || "#6b7280"); roof.position.y = h; g.add(roof);
  [-1, 1].forEach((s) => { const dr = X.box(w * 0.4, h * 0.78, 0.02, "#9ca3af", { m: 0.3 }); dr.position.set(s * w * 0.23, h * 0.08, d / 2 + 0.005); g.add(dr); });
  const sign = X.box(0.12, 0.1, 0.01, "#facc15"); sign.position.set(0, h * 0.62, d / 2 + 0.02); g.add(sign);
  const lp = lamp(X, "#22c55e", 0.05); lp.g.position.set(0, h + 0.12, 0); lp.g.rotation.x = -Math.PI / 2; g.add(lp.g);
  return { g, lp, body, h };
}
// бетон тулгуур (0.4/10 кВ) — хөндлөвч, 3 изолятор: {g, tops: [[x,y,z]] локал}
function pole(X, h = 2.2, o = {}) {
  const g = new T.Group(), p = X.cyl(0.05, 0.07, h, o.c || "#a8a29e", { seg: 10, r: 0.8 }); g.add(p);
  const arm = X.box(0.9, 0.06, 0.06, "#57534e", { m: 0.3 }); arm.position.y = h - 0.16; g.add(arm);
  const tops = [-0.36, 0, 0.36].map((x, i) => { const ins = X.cyl(0.03, 0.035, 0.12, "#e2e8f0", { seg: 8 }); ins.position.set(x, h - 0.13 + (i === 1 ? 0.1 : 0), 0); g.add(ins); return [x, h + (i === 1 ? 0.1 : 0) + 0.0, 0]; });
  return { g, tops, h };
}
// олон давхар байшин (цонхны гэрэл — emissive): {g, m (цонхны материал)}
let WINTEX = null;
function building(X, w, h, d, hex = "#cbd5e1") {
  if (!WINTEX) { const [cv, c] = canvas(128, 128); c.fillStyle = "#1e293b"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#fde68a"; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x * 7 + y * 3) % 5) c.fillRect(8 + x * 30, 8 + y * 30, 18, 20); WINTEX = cv; }
  const g = new T.Group(), body = X.box(w, h, d, hex, { r: 0.8 }); g.add(body);
  const tex = ctex(WINTEX); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(Math.max(1, Math.round(w * 2)), Math.max(1, Math.round(h * 2.2)));
  const m = new T.MeshStandardMaterial({ map: tex, emissive: X.col("#fde68a"), emissiveMap: tex, emissiveIntensity: 0.4, roughness: 0.6 });
  const f = new T.Mesh(new T.PlaneGeometry(w * 0.92, h * 0.88), m); f.position.set(0, h / 2, d / 2 + 0.005); g.add(f);
  const f2 = new T.Mesh(new T.PlaneGeometry(d * 0.9, h * 0.88), m); f2.position.set(w / 2 + 0.005, h / 2, 0); f2.rotation.y = Math.PI / 2; g.add(f2);
  return { g, m };
}
// шугамын хүчдэл/ачааллын өнгөтэй цэг (дугуй тэмдэг), материалыг дахин ашиглана
function dot(X, r = 0.12, hex = "#16a34a") { const m = own(X, hex, { e: hex, ei: 0.6, r: 0.4 }); const s = X.sphere(r, m, { seg: 14 }); return { s, m, set(h) { if (s._h !== h) { s._h = h; m.color.copy(X.col(h)); m.emissive.copy(X.col(h)); } } }; }
const fmtH = (h) => `${String(Math.floor(((h % 24) + 24) % 24)).padStart(2, "0")}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;

const ME = {};

/* ======================= lf — 10 кВ-ын түгээх сүлжээний ачааллын урсгал ======================= */
ME.lf = (X) => {
  // кабель/утасны үзүүлэлт: r, x Ом/км, I_зөвш А (газарт, 20 °C хөрс)
  const CAB = { a240: { n: "АПвПу 3×240", r: 0.125, x: 0.10, Ia: 390 }, a120: { n: "АПвПу 3×120", r: 0.253, x: 0.11, Ia: 265 }, a95: { n: "АПвПу 3×95", r: 0.320, x: 0.11, Ia: 235 }, ac70: { n: "АС-70 (агаар)", r: 0.428, x: 0.38, Ia: 265 } };
  // зангилаа: [x, z, P кВт (100 %), ангилал, нэр]
  const ND = [[-6.6, 0.1, 0, "", "ДС 110/10"], [-4.5, -1.7, 800, "res", "ТП-1"], [-2.2, -2.1, 650, "res", "ТП-2"], [0.3, -2.1, 900, "com", "ТП-3"], [2.7, -1.9, 700, "res", "ТП-4"], [5.1, -1.3, 600, "com", "ТП-5"],
    [-4.5, 1.7, 750, "res", "ТП-6"], [-2.2, 2.2, 1000, "ind", "ТП-7"], [0.3, 2.2, 600, "res", "ТП-8"], [2.7, 2.0, 800, "com", "ТП-9"], [5.1, 1.3, 500, "res", "ТП-10"], [-0.9, -0.3, 400, "ger", "ТП-11"]];
  const PF = { res: 0.93, com: 0.9, ind: 0.85, ger: 0.97 };
  // салбар: [a, b, км, кабель]
  const BR = [[0, 1, 1.6, "a240"], [1, 2, 1.2, "a240"], [2, 3, 1.1, "a240"], [3, 4, 1.3, "a120"], [4, 5, 1.2, "a120"], [2, 11, 0.9, "ac70"], [0, 6, 1.5, "a240"], [6, 7, 1.2, "a240"], [7, 8, 1.0, "a120"], [8, 9, 1.3, "a120"], [9, 10, 1.1, "a95"], [5, 10, 1.4, "a120"]]
    .map(([a, b, km, t]) => ({ a, b, km, t, z: [CAB[t].r * km, CAB[t].x * km], Ia: CAB[t].Ia }));
  const RING = [0, 1, 2, 3, 4, 11, 10, 9, 8, 7, 6]; // цагирагийн салбарууд (0-ээс эхлэн тойрно)
  const NOPS = [[11, "ТП-5 – ТП-10 (хэвийн)"], [4, "ТП-4 – ТП-5"], [3, "ТП-3 – ТП-4"], [10, "ТП-9 – ТП-10"], [9, "ТП-8 – ТП-9"], [-1, "Цагираг хаалттай (NOP байхгүй)"]];
  const R = rng(1201);
  let res = null, prev = null, flt = -1, view = "prof", hist = [], day = null, dirty = true, gT = gate(5), ph = 0;
  const nop = () => +X.p.nop;
  function build(o = {}) {
    const k = (o.load ?? +X.p.load) / 100, h = o.hour ?? +X.p.hour, loc = +X.p.loc, n = ND.length;
    const S = ND.map((d, i) => { if (!i) return null; const p = d[2] * k * (d[3] ? profAt(PROF[d[3]], h) : 1), q = p * Math.tan(Math.acos(PF[d[3]] || 0.92)); return [p, q]; });
    const pg = o.pg ?? +X.p.pg; if (pg > 0) S[loc] = [S[loc][0] - pg * (h >= 7 && h <= 19 && o.pv !== false ? Math.max(0, Math.sin(Math.PI * (h - 7) / 12)) : 1), S[loc][1]];
    const ysh = Array(n).fill(0); ysh[loc] = (o.qc ?? +X.p.qc) / (1000 * 100); // B = Qc / (1000·Uн²), Uн = 10 кВ
    const no = o.nop ?? nop(), fb = o.flt ?? flt;
    const br = BR.map((b, i) => Object.assign({}, b, { on: i !== no && i !== fb }));
    if (fb >= 0 && no !== fb) { const head = [0, 1, 2, 3, 4, 5].includes(fb) ? 0 : 6; br[head].on = false; if (no >= 0) br[no].on = false; } // гэмтэл: фидерийн таслуур тасарна
    return { S, br, ysh, U0: 10 * (o.us ?? +X.p.us) / 100 };
  }
  function solve(o) { const b = build(o), r = sweep(ND.length, b.br, b.S, b.U0, { ysh: b.ysh, hist: o?.hist }); r.br = b.br; r.S = b.S; return r; }
  const ld = (r, k) => cabs(r.Ib[k]) / BR[k].Ia;
  function stats(r) {
    const live = r.U.map((u, i) => r.live[i] && i > 0 ? u : NaN), uu = live.filter(Number.isFinite);
    const umin = uu.length ? Math.min(...uu) : NaN, imin = live.indexOf(umin), umax = uu.length ? Math.max(...uu) : NaN;
    let kmax = 0, kb = -1; BR.forEach((b, k) => { const v = ld(r, k); if (v > kmax) { kmax = v; kb = k; } });
    const off = r.live.slice(1).filter((v) => !v).length, Pd = sum(r.S.map((s, i) => s && r.live[i] ? Math.max(0, s[0]) : 0));
    return { umin, imin, umax, kmax, kb, off, Pd, dP: r.Ps > 0 ? r.Pl / r.Ps * 100 : 0, cos: r.Ps / Math.hypot(r.Ps, r.Qs) };
  }
  function run(rec) {
    prev = res; hist = []; res = solve({ hist }); dirty = true;
    const s = stats(res);
    if (rec) {
      X.row([NOPS.find((o) => o[0] === nop())?.[1] || "—", fmtH(+X.p.hour), nf(res.Ps, 0), nf(res.Pl, 1), nf(s.dP, 2), nf(s.umin / 10 * 100, 2) + " (" + ND[s.imin]?.[4] + ")", nf(s.kmax * 100, 0), res.it]);
      X.step(1); if (+X.p.qc > 0 || +X.p.pg > 0) X.step(4); if (nop() !== 11) X.step(3);
      if (!res.ok) X.note("Давталт нийлсэнгүй — ачаалал хэт их (хүчдэлийн уналт)", true);
      else if (s.umin < 9.5) X.note(`U_min = ${nf(s.umin, 2)} кВ (${ND[s.imin][4]}) < 0.95·Uн — хүчдэлийн хазайлт хэтэрсэн`, true);
      if (s.kmax > 1) X.note(`${ND[BR[s.kb].a][4]}–${ND[BR[s.kb].b][4]} кабель ${nf(s.kmax * 100, 0)} % хэт ачаалалтай!`, true);
    }
    plot(); return s;
  }
  function plot() {
    if (!res) return;
    if (view === "prof") {
      const pts = [], pp = [], d = [0]; let x = 0, node = 0, seq = [0];
      RING.forEach((k) => { const b = BR[k], nx = b.a === node ? b.b : b.a; x += b.km; d.push(x); seq.push(nx); node = nx; });
      seq.forEach((i, j) => { pts.push([d[j], res.live[i] ? res.U[i] / 10 * 100 : NaN]); if (prev) pp.push([d[j], prev.live[i] ? prev.U[i] / 10 * 100 : NaN]); });
      X.plotSet(0, pts.filter((p) => Number.isFinite(p[1]))); X.plotSet(1, pp.filter((p) => Number.isFinite(p[1])));
    } else if (view === "it") { X.plotSet(0, hist.map((v, i) => [i + 1, Math.max(1e-4, v)])); X.plotSet(1, []); }
    else if (day) { X.plotSet(0, day.map((d) => [d.h, d.umin])); X.plotSet(1, day.map((d) => [d.h, d.dp])); }
  }
  function setView(v) {
    view = v;
    if (v === "prof") X.chartCfg({ x: "Цагираг дагуух зай, км (ДС → фидер А → NOP → фидер Б → ДС)", y: "U, % Uн", type: "both", logy: false, series: [{ n: "Одоо", c: "#2563eb" }, { n: "Өмнөх", c: "#94a3b8" }], lines: [{ y: 95, n: "95 %", c: "#f59e0b" }, { y: 105, n: "105 %", c: "#f59e0b" }, { y: 90, n: "90 %", c: "#dc2626" }], yr: undefined, xr: undefined });
    else if (v === "it") X.chartCfg({ x: "BFS давталт", y: "max |ΔV|, В", type: "both", logy: true, series: [{ n: "max |ΔV|", c: "#7c3aed" }], lines: [{ y: 1e-4, n: "ε = 10⁻⁴ В", c: "#16a34a" }], yr: undefined, xr: undefined });
    else X.chartCfg({ x: "Цаг", y: "U_min, %  ·  ΔP, %", type: "line", logy: false, series: [{ n: "U_min, %", c: "#2563eb" }, { n: "ΔP, % (×10)", c: "#e11d48" }], lines: [{ y: 95, n: "95 %", c: "#f59e0b" }], xr: [0, 23], yr: undefined });
    plot();
  }
  function optimize() {
    const out = NOPS.filter((o) => o[0] >= 0).map(([k, n]) => { const r = solve({ nop: k }), s = stats(r); return { k, n, Pl: r.Pl, umin: s.umin, kmax: s.kmax, ok: s.umin >= 9.5 && s.kmax <= 1 && r.ok }; });
    out.forEach((o) => X.row([o.n, fmtH(+X.p.hour), "—", nf(o.Pl, 1), "—", nf(o.umin / 10 * 100, 2), nf(o.kmax * 100, 0), o.ok ? "✓" : "✗"]));
    const ok = out.filter((o) => o.ok), best = (ok.length ? ok : out).reduce((a, o) => (o.Pl < a.Pl ? o : a));
    X.setParam("nop", String(best.k)); run(false); X.step(3);
    X.result(`<b>NOP-ийн оновчлол</b> (${out.length} радиал хувилбар, ${fmtH(+X.p.hour)}): хамгийн бага алдагдал — <b>${best.n}</b>, ΔP = ${nf(best.Pl, 1)} кВт, U<sub>min</sub> = ${nf(best.umin / 10 * 100, 2)} %, ачаалал ≤ ${nf(best.kmax * 100, 0)} %.` +
      ` Хамгийн муу хувилбартай харьцуулахад ${nf(Math.max(...out.map((o) => o.Pl)) - best.Pl, 1)} кВт хэмнэнэ. Нээлттэй цэгийг ихэвчлэн хүчдэл хамгийн бага, хоёр талын урсгал тэнцүү болох цэгт (хаалттай цагирагийн чадлын хуваагдлын цэг) байрлуулна.` + (ok.length ? "" : " <b>Анхаар:</b> аль ч хувилбар хязгаарыг хангахгүй — РПН/конденсатор шаардлагатай."));
  }
  function runDay() {
    day = []; let Wl = 0, W = 0;
    for (let h = 0; h < 24; h++) { const r = solve({ hour: h }), s = stats(r); day.push({ h, umin: s.umin / 10 * 100, dp: s.dP * 10 }); Wl += r.Pl; W += r.Ps; }
    setView("day"); X.step(5);
    X.row(["24 цаг", "0–23", nf(W, 0) + " кВт·ц", nf(Wl, 0) + " кВт·ц", nf(Wl / W * 100, 2), nf(Math.min(...day.map((d) => d.umin)), 2), "—", "24×"]);
    X.result(`<b>Хоногийн тооцоо:</b> нийлүүлсэн W = ${nf(W / 1e3, 2)} МВт·ц, техникийн алдагдал ΔW = ${nf(Wl, 0)} кВт·ц (${nf(Wl / W * 100, 2)} %). U<sub>min</sub> оройн 19–20 цагт хамгийн бага; ${+X.p.pg > 0 ? "нарны DG өдөр хүчдэлийг өргөж, алдагдлыг бууруулна." : "DG/конденсатор нэмж оройн оргилыг дэмжиж болно."}`);
  }

  /* ---- 3D: хотын хорооллын макет ---- */
  const plate = X.box(15.6, 0.08, 6.6, "#3f4a3c", { r: 0.95 }); X.add(plate, 0, 0, 0.1);
  X.tag(plate, "Хотын хорооллын макет (1 нэгж ≈ 1 км): 10 кВ-ын кабелийн хоёр фидер, нээлттэй цагираг");
  for (let i = -3; i <= 3; i++) { const r1 = X.box(15.4, 0.02, 0.12, "#9ca3af"); X.add(r1, 0, 0.08, i * 1.0 + 0.1); }
  for (let i = -7; i <= 7; i += 2) { const r2 = X.box(0.12, 0.02, 6.4, "#9ca3af"); X.add(r2, i, 0.08, 0.1); }
  // ДС 110/10
  const SS = new T.Group(); X.add(SS, -6.9, 0.08, 0.1); const xf = xfmr(X, { w: 0.9, h: 0.75, d: 0.55, hvH: 0.4, cons: false }); xf.g.scale.setScalar(0.8); xf.g.position.set(0, 0, -0.5); SS.add(xf.g);
  const kru = cabinet(X, 1.0, 0.6, 0.5, "#cbd5e1", { doors: 3 }); kru.position.set(0, 0, 0.55); SS.add(kru);
  X.tag(SS, "Дэд станц 110/10.5 кВ, 2×25 МВА, РПН ±9×1.78 % — 10 кВ-ын шинээс А ба Б фидер");
  const nodes = ND.map((d, i) => { if (!i) return null; const k = kiosk(X, { w: 0.55, h: 0.42, d: 0.38 }); X.add(k.g, d[0], 0.08, d[1] - 0.35); X.tag(k.body, `${d[4]} — 10/0.4 кВ КТП, ${d[2]} кВт (${{ res: "орон сууц", com: "үйлчилгээ", ind: "үйлдвэр", ger: "гэр хороолол" }[d[3]]})`);
    const dt = dot(X, 0.11); dt.s.position.set(d[0], 0.2, d[1]); X.g.add(dt.s); return Object.assign(k, { dt }); });
  const brM = BR.map((b, k) => { const m = own(X, "#22c55e", { e: "#22c55e", ei: 0.35, r: 0.5 }), r = rod(X, b.t === "ac70" ? 0.035 : 0.055, m); const A = ND[b.a], B = ND[b.b];
    const ax = b.a ? A[0] : -6.4, az = b.a ? A[1] : (b.b >= 6 && b.b <= 10 ? 0.4 : -0.2); seg(r, ax, 0.16, az, B[0], 0.16, B[1]); X.g.add(r);
    X.tag(r, `${ND[b.a][4]} → ${ND[b.b][4]}: ${CAB[b.t].n}, ${b.km} км, z = ${nf(b.z[0], 3)} + j${nf(b.z[1], 3)} Ом, I_зөвш = ${b.Ia} А`);
    const P = pulses(X, [[ax, 0.24, az], [B[0], 0.24, B[1]]], 7, 0.05, "#fde047"); X.g.add(P.mesh); return { r, m, P, mid: [(ax + B[0]) / 2, (az + B[1]) / 2] }; });
  const nopG = new T.Group(); X.g.add(nopG); const nopB = X.box(0.32, 0.36, 0.26, "#e5e7eb"); nopG.add(nopB); const nopL = lamp(X, "#22c55e", 0.06); nopL.g.position.set(0, 0.4, 0); nopL.g.rotation.x = -Math.PI / 2; nopG.add(nopL.g);
  X.tag(nopB, "Хэвийн нээлттэй цэг (NOP): RMU-ийн ачааллын салгуур — ногоон: нээлттэй");
  const fltM = X.sphere(0.2, basic(X, { c: "#ff6b2c", op: 0.85, add: true })); X.g.add(fltM); fltM.visible = false;
  // конденсатор ба DG (нарны цахилгаан станц)
  const capG = new T.Group(); X.g.add(capG); [-0.15, 0, 0.15].forEach((x) => { const c = X.cyl(0.06, 0.06, 0.34, "#e5e7eb", { seg: 12 }); c.position.x = x; capG.add(c); }); X.tag(capG, "Конденсаторын батерей 10 кВ (зангилаанд залгасан)");
  const dgG = new T.Group(); X.g.add(dgG); for (let i = 0; i < 4; i++) { const pv = X.box(0.32, 0.02, 0.22, own(X, "#1e3a8a", { r: 0.2, m: 0.4 })); pv.position.set(-0.36 + i * 0.24, 0.22, 0); pv.rotation.x = -0.5; dgG.add(pv); const lg2 = X.box(0.02, 0.2, 0.02, "#94a3b8"); lg2.position.set(-0.36 + i * 0.24, 0, 0); dgG.add(lg2); }
  X.tag(dgG, "Нарны цахилгаан станц (DG, инвертер cos φ = 1) — 10 кВ-д залгасан");
  const bd = board(X, 10.2, 2.7, { px: 1500, y: 1.25, frame: "#1f2937", bg: "#0b1220" }); X.add(bd.g, 0.6, 0, -3.25);
  X.tag(bd.g, "SCADA мнемосхем: зангилааны хүчдэл, салбарын гүйдэл/ачаалал, алдагдал, NOP");
  const lbls = ND.map((d, i) => i ? X.label("", [d[0], 0.95, d[1] - 0.35]) : null), lblS = X.label("", [-4.9, 1.8, 1.7]);

  function draw3d() {
    if (!res) return;
    const s = stats(res);
    ND.forEach((d, i) => { if (!i) return; const u = res.live[i] ? res.U[i] / 10 : 0, n = nodes[i]; n.dt.set(res.live[i] ? vcol(u) : "#475569"); n.lp.set(true, res.live[i] ? "#22c55e" : "#ef4444"); setL(lbls[i], res.live[i] ? `${d[4]}: ${nf(u * 100, 1)} %` : `${d[4]}: тасарсан`); });
    BR.forEach((b, k) => { const on = res.br[k].on, kk = ld(res, k), hex = on ? ldcol(kk) : "#64748b", M = brM[k].m; M.color.copy(X.col(hex)); M.emissive.copy(X.col(hex)); M.opacity = on ? 1 : 0.35; M.transparent = !on; M.depthWrite = on;
      const sp = on ? (res.Sab[k][0] >= 0 ? 1 : -1) * (0.3 + 2.2 * Math.min(1.2, kk)) : 0; brM[k].P.set(on && kk > 0.01, sp); });
    const no = nop(); nopG.visible = no >= 0; if (no >= 0) nopG.position.set(brM[no].mid[0], 0.1, brM[no].mid[1]);
    fltM.visible = flt >= 0; if (flt >= 0) fltM.position.set(brM[flt].mid[0], 0.25, brM[flt].mid[1]);
    const loc = +X.p.loc, L0 = ND[loc]; capG.visible = +X.p.qc > 0; capG.position.set(L0[0] + 0.55, 0.08, L0[1] + 0.25); dgG.visible = +X.p.pg > 0; dgG.position.set(L0[0] - 0.1, 0.08, L0[1] + 0.6);
    setL(lblS, `ДС: P = ${nf(res.Ps / 1e3, 2)} МВт, Q = ${nf(res.Qs / 1e3, 2)} Мвар`);
    drawBoard(s);
  }
  function drawBoard(s) { bd.scr.set((c, W, H) => paint(c, W, H, s)); }
  function paint(c, W, H, s) {
    txt(c, `10 кВ-ын түгээх сүлжээ — ачааллын урсгал (${res.mesh ? "хаалттай цагираг, зангилааны арга" : "радиал, backward–forward sweep"}) · ${fmtH(+X.p.hour)}`, 24, 30, { f: F(26, 800), c: "#e2e8f0" });
    const mx = (x) => 40 + (x + 7.2) / 13.2 * (W * 0.66 - 60), mz = (z) => 70 + (z + 2.6) / 5.2 * (H - 110);
    BR.forEach((b, k) => { const A = ND[b.a], B = ND[b.b], on = res.br[k].on, kk = ld(res, k); c.strokeStyle = on ? ldcol(kk) : "#475569"; c.lineWidth = on ? 7 : 3; c.setLineDash(on ? [] : [10, 8]);
      c.beginPath(); c.moveTo(mx(A[0]), mz(A[1])); c.lineTo(mx(B[0]), mz(B[1])); c.stroke(); c.setLineDash([]);
      const x = (mx(A[0]) + mx(B[0])) / 2, y = (mz(A[1]) + mz(B[1])) / 2;
      if (on) txt(c, `${nf(cabs(res.Ib[k]), 0)} А · ${nf(kk * 100, 0)}%`, x, y - 16, { f: F(19, 700), c: "#cbd5e1", a: "center", halo: "#0b1220" });
      if (k === nop()) { c.fillStyle = "#0b1220"; c.strokeStyle = "#22c55e"; c.lineWidth = 3; c.fillRect(x - 11, y - 11, 22, 22); c.strokeRect(x - 11, y - 11, 22, 22); txt(c, "NOP", x, y + 24, { f: F(16, 800), c: "#22c55e", a: "center" }); }
      if (k === flt) { txt(c, "⚡ гэмтэл", x, y + 24, { f: F(18, 800), c: "#fb923c", a: "center" }); } });
    ND.forEach((d, i) => { const x = mx(d[0]), y = mz(d[1]); if (!i) { c.fillStyle = "#38bdf8"; c.fillRect(x - 12, y - 60, 24, 120); txt(c, "ДС", x, y + 76, { f: F(20, 800), c: "#38bdf8", a: "center" }); return; }
      const u = res.U[i] / 10; c.fillStyle = res.live[i] ? vcol(u) : "#475569"; c.beginPath(); c.arc(x, y, 13, 0, TAU); c.fill();
      txt(c, d[4], x, y + (d[1] < 0 ? -28 : 30), { f: F(17, 800), c: "#e2e8f0", a: "center", halo: "#0b1220" });
      txt(c, res.live[i] ? `${nf(res.U[i], 2)} кВ` : "—", x, y + (d[1] < 0 ? 30 : -28), { f: FM(16), c: res.live[i] ? vcol(u) : "#64748b", a: "center", halo: "#0b1220" }); });
    const x0 = W * 0.68, x1 = W - 24; c.fillStyle = "#111a2e"; c.fillRect(x0 - 14, 52, W - x0, H - 60);
    kv(c, x0, x1, 82, [["U тэжээл", `${nf(10 * +X.p.us / 100, 2)} кВ`], ["P / Q тэжээл", `${nf(res.Ps, 0)} кВт / ${nf(res.Qs, 0)} квар`], ["cos φ (толгой)", nf(s.cos, 3)], ["ΔP алдагдал", `${nf(res.Pl, 1)} кВт (${nf(s.dP, 2)} %)`, s.dP > 5 ? "#f87171" : "#e2e8f0"], ["ΔQ", `${nf(res.Ql, 1)} квар`],
      ["U_min", `${nf(s.umin, 2)} кВ · ${ND[s.imin]?.[4] || "—"}`, s.umin < 9.5 ? "#f87171" : "#4ade80"], ["U_max", `${nf(s.umax, 2)} кВ`, s.umax > 10.5 ? "#fbbf24" : "#e2e8f0"], ["Ачаалал max", `${nf(s.kmax * 100, 0)} %`, s.kmax > 1 ? "#f87171" : "#e2e8f0"],
      ["Давталт", `${res.it}${res.ok ? "" : " (нийлсэнгүй)"}`], ["Тасарсан ТП", String(s.off), s.off ? "#f87171" : "#e2e8f0"], ["Q_c / DG", `${X.p.qc} квар / ${X.p.pg} кВт @ ${ND[+X.p.loc][4]}`]].map((r) => [r[0], r[1], r[2] || "#e2e8f0"]), 21, 36);
  }

  const I = {
    title: "Цахилгаан хангамж: 10 кВ-ын түгээх сүлжээний ачааллын урсгал — хүчдэлийн профайл, салбарын ачаалал, алдагдал, нээлттэй цагираг, конденсатор ба DG",
    goal: "Хотын хорооллын 10 кВ-ын хоёр кабелийн фидерээс бүрдсэн <b>нээлттэй цагираг</b> (11 КТП)-ийн <b>ачааллын урсгал</b>-ыг backward–forward sweep аргаар тооцож зангилааны <b>хүчдэлийн профайл</b>, салбарын гүйдэл ба ачааллын коэффициент, <b>чадлын алдагдал</b>-ыг тодорхойлох; <b>хэвийн нээлттэй цэг (NOP)</b>-ийг шилжүүлж алдагдал, хүчдэлийг оновчлох; кабелийн гэмтлийн үед тусгаарлаж нөөцөөс тэжээх; <b>конденсаторын батерей</b> ба <b>түгээгдсэн генерац (DG)</b> нэмэх нөлөөг үнэлэх.",
    kit: ["Сүлжээний макет 1:1 км (2 фидер, 11 КТП, RMU)", "SCADA мнемосхем (бодит хугацааны хэмжилт)", "Ачааллын урсгалын программ (BFS / зангилааны арга)", "Конденсаторын батерей 10 кВ, 0–2.4 Мвар", "Нарны цахилгаан станц 0–4 МВт"],
    theory: "<p><b>Backward–forward sweep</b> (радиал сүлжээ): 1) зангилааны гүйдэл I<sub>i</sub> = (S<sub>i</sub>/3V<sub>i</sub>)* (тогтмол чадлын ачаалал), конденсатор I = jB·V; 2) <i>буцах алхам</i> — төгсгөлөөс эх рүү салбарын гүйдлийг нэмнэ I<sub>ij</sub> = I<sub>j</sub> + Σ I<sub>хүү</sub>; 3) <i>урагшлах алхам</i> — V<sub>j</sub> = V<sub>i</sub> − Z<sub>ij</sub>·I<sub>ij</sub>; max|ΔV| &lt; ε хүртэл давтана (3–6 давталт).</p>" +
      "<p><b>Хүчдэлийн уналт</b> ΔU ≈ (P·R + Q·X)/U; <b>алдагдал</b> ΔP = 3I²R = (P² + Q²)·R/U². Хэвийн хазайлт ±5 % (ихдээ ±10 %, MNS/ГОСТ 32144). Кабелийн ачаалал K = I/I<sub>зөвш</sub> ≤ 1.</p>" +
      "<p><b>Нээлттэй цагираг</b>: хоёр фидерийг RMU-ээр холбож нэг цэгийг (NOP) нээлттэй ажиллуулна — найдвартай, сонгомол хамгаалалт энгийн. Хаалттай цагираг алдагдлыг бага зэрэг бууруулдаг ч богино залгааны гүйдэл, хамгаалалт хүндэрнэ. Оновчтой NOP ≈ хаалттай цагирагийн <i>чадлын хуваагдлын цэг</i>.</p>" +
      "<p><b>Конденсатор</b> Q<sub>c</sub> = U²·ωC: Q урсгалыг багасгаж ΔU-г ≈ Q<sub>c</sub>·X/U-ээр нэмэгдүүлж, алдагдлыг бууруулна; хэт нөхвөл (сөрөг Q) хүчдэл өсөж алдагдал буцаж өснө. <b>DG</b>: эсрэг урсгал (reverse flow), өдөр хүчдэл өсөх эрсдэл.</p>",
    safety: "Сүлжээний сэлгэлтийг (NOP шилжүүлэх) зөвхөн шуурхай бланкаар, диспетчерийн зөвшөөрлөөр; кабелийн гэмтэлтэй хэсгийг хоёр талаас нь салгаж, газардуулсны дараа л засварт өгнө. Цагирагийг хаахаас өмнө фазын дараалал, хүчдэлийн зөрүүг шалгана.",
    steps: ["Сүлжээний бүтэц, кабелийн параметрийг (r, x, I_зөвш) судална", "Хэвийн горимд (NOP: ТП-5–ТП-10) ачааллын урсгалыг тооцож профайлыг бүртгэнэ", "BFS-ийн давталтын нийлэлтийг ажиглана", "NOP-ийг шилжүүлж/оновчилж алдагдал, U_min-ийг харьцуулна", "Конденсатор ба DG-ийн нөлөөг судална", "Хоногийн (24 ц) горимд алдагдлын энерги, U_min-ийг тооцно", "Кабелийн гэмтлийг тусгаарлаж нөөцөөс тэжээнэ"],
    params: [
      { k: "nop", n: "Нээлттэй цэг (NOP)", opts: NOPS.map(([k, n]) => [String(k), n]), v: "11" },
      { k: "hour", n: "Цаг (ачааллын график)", u: "ц", min: 0, max: 23, step: 1, v: 19 },
      { k: "load", n: "Ачааллын түвшин", u: "%", min: 20, max: 140, step: 1, v: 100 },
      { k: "us", n: "ДС-ийн 10 кВ шины хүчдэл (РПН)", u: "% Uн", min: 95, max: 110, step: 0.5, v: 104 },
      { k: "loc", n: "Конденсатор / DG-ийн зангилаа", opts: [5, 4, 10, 9, 11, 3].map((i) => [String(i), ND[i][4]]), v: "5" },
      { k: "qc", n: "Конденсаторын чадал Q_c", u: "квар", min: 0, max: 2400, step: 100, v: 0 },
      { k: "pg", n: "DG (нарны) чадал", u: "кВт", min: 0, max: 4000, step: 100, v: 0 },
    ],
    actions: [{ k: "run", n: "Ачааллын урсгал тооцох", icon: "play", pri: true }, { k: "it", n: "BFS давталтыг харах", icon: "search" }, { k: "opt", n: "NOP оновчлох", icon: "shuffle" }, { k: "day", n: "24 цагийн тооцоо", icon: "timer" }, { k: "flt", n: "Кабелийн гэмтэл", icon: "zap" }],
    chart: { x: "Цагираг дагуух зай, км", y: "U, % Uн", type: "both", series: [{ n: "Одоо", c: "#2563eb" }, { n: "Өмнөх", c: "#94a3b8" }] },
    cols: ["NOP", "Цаг", "P_тэж, кВт", "ΔP, кВт", "ΔP, %", "U_min, %", "K_max, %", "Давталт"],
    view: { pos: [0.4, 9.6, 11.8], target: [0.2, 0.6, -0.4] },
    reset() { res = null; prev = null; flt = -1; day = null; X.plotClear(); X.result(null); setView("prof"); run(false); },
    onParam(k) { if (k === "nop" && flt >= 0 && nop() === flt) { X.note("Гэмтэлтэй хэсэг тусгаарлагдаж, NOP хаагдлаа — бүх ТП нөөцөөс тэжээгдэв"); X.step(6); } if (view !== "prof" && k !== "hour") setView("prof"); run(false); if (k === "qc" || k === "pg") X.step(4); },
    onAction(k, down) {
      if (down === false) return;
      if (k === "run") { setView("prof"); const s = run(true); X.result(`P<sub>тэж</sub> = ${nf(res.Ps, 0)} кВт, ΔP = ${nf(res.Pl, 1)} кВт (${nf(s.dP, 2)} %), U<sub>min</sub> = ${nf(s.umin, 3)} кВ (${ND[s.imin]?.[4]}), K<sub>max</sub> = ${nf(s.kmax * 100, 0)} %, ${res.it} давталт.`); }
      else if (k === "it") { run(false); setView("it"); X.step(2); X.note(`${res.it} давталтаар нийлэв (ε = 10⁻⁷ кВ)`); }
      else if (k === "opt") { setView("prof"); optimize(); }
      else if (k === "day") runDay();
      else if (k === "flt") { if (flt >= 0) { flt = -1; X.note("Кабель засварлагдаж хэвийн схем сэргэв"); X.setParam("nop", "11"); run(false); return; }
        const cand = [1, 2, 3, 7, 8, 9].filter((b) => b !== nop()); flt = cand[Math.floor(R() * cand.length)]; run(true);
        X.note(`Кабелийн гэмтэл: ${ND[BR[flt].a][4]} – ${ND[BR[flt].b][4]}. Фидерийн таслуур тасарлаа. Гэмтэлтэй хэсгийг NOP болгон сонгож тэжээлийг сэргээ!`, true); }
    },
    tick(dt) { if (gT(dt) && dirty) { dirty = false; draw3d(); } brM.forEach((b) => b.P.tick(dt)); fltM.visible = flt >= 0 && Math.sin((ph += dt * 9)) > -0.3; },
    read() {
      if (!res) return [];
      const s = stats(res);
      return [["P / Q тэжээл", `${nf(res.Ps, 0)} кВт / ${nf(res.Qs, 0)} квар`], ["ΔP / ΔQ", `${nf(res.Pl, 1)} кВт / ${nf(res.Ql, 1)} квар`], ["ΔP", nf(s.dP, 2), "%"], ["U_min", `${nf(s.umin, 3)} кВ (${ND[s.imin]?.[4] || "—"})`], ["U_max", nf(s.umax, 3), "кВ"],
        ["Хамгийн их ачаалал", `${nf(s.kmax * 100, 0)} % (${s.kb >= 0 ? ND[BR[s.kb].a][4] + "–" + ND[BR[s.kb].b][4] : "—"})`], ["cos φ (ДС)", nf(s.cos, 3)], ["Давталт", String(res.it)], ["Горим", res.mesh ? "хаалттай цагираг" : "радиал"],
        ["Тасарсан ТП", String(s.off)], ["Гэмтэл", flt >= 0 ? `${ND[BR[flt].a][4]}–${ND[BR[flt].b][4]}` : "—"], ["Ачаалал (цаг)", nf(s.Pd, 0), "кВт"]];
    },
    snap: () => ({ flt, view, day }),
    load(s) { if (!s) return; flt = Number.isInteger(s.flt) ? s.flt : -1; day = Array.isArray(s.day) ? s.day : null; run(false); setView(s.view === "day" && day ? "day" : s.view === "it" ? "it" : "prof"); },
  };
  shadow(SS);
  return I;
};

/* ======================= sub — 110/10 кВ дэд станцын шуурхай сэлгэлт, блоклол, РПН ======================= */
ME.sub = (X) => {
  const Y = 1.62, BAY = { W1: -5.6, T1: -2.4, T2: 2.4, W2: 5.6 }, DV = [], DM = {}, PATH = {};
  const dev = (id, t, a, b, x, z, ax, n) => { const d = { id, t, a, b, x, z, ax, n }; DV.push(d); DM[id] = d; return d; };
  const path = (n, pts) => (PATH[n] = PATH[n] || []).push(pts);
  // 110 кВ-ын шугамын ба трансформаторын нүд (bay)
  const bay = (id, k, tr) => { const x = BAY[id], qs = tr ? `QST${k}-` : `QS${k}-`;
    dev(qs + 1, "ds", "B1", `${id}b`, x, -2.5, "x", `${id}: I шины салгуур`); dev(qs + 2, "ds", "B2", `${id}b`, x, -1.8, "x", `${id}: II шины салгуур`);
    dev(tr ? `QT${k}` : `Q${k}`, "cb", `${id}b`, tr ? `${id}h` : `${id}q`, x + 0.3, -0.8, "z", `${id}: 110 кВ-ын элегаз таслуур`);
    path(`${id}b`, [[x + 0.3, Y, -2.5], [x + 0.3, Y, -1.8], [x + 0.3, Y, -1.1]]); path("B1", [[x - 0.3, 2.6, -2.5], [x - 0.3, Y, -2.5]]); path("B2", [[x - 0.3, 2.6, -1.8], [x - 0.3, Y, -1.8]]);
    if (!tr) { dev(`QSL${k}`, "ds", `${id}q`, id, x + 0.3, 0.2, "z", `${id}: шугамын салгуур`); dev(`QE-L${k}`, "es", id, null, x + 0.3, 0.5, "z", `${id}: шугамын газардуулах хутга`);
      path(`${id}q`, [[x + 0.3, Y, -0.5], [x + 0.3, Y, -0.1]]); path(id, [[x + 0.3, Y, 0.5], [x + 0.3, 3.0, 1.4], [x + 0.3, 3.0, 3.4]]); }
    else { dev(`QE-T${k}`, "es", `${id}h`, null, x + 0.3, 0.5, "z", `${id}: 110 кВ талын газардуулах хутга`); dev(`Q10${k}`, "cb", `${id}l`, `S${k}`, x + 0.3, 2.85, "k", `${id}: 10 кВ-ын оролтын таслуур (КРУ)`);
      path(`${id}h`, [[x + 0.3, Y, -0.5], [x + 0.3, Y, 0.5], [x + 0.3, 1.75, 1.05]]); path(`${id}l`, [[x + 0.3, 1.3, 1.45], [x + 0.3, 0.1, 2.1], [x + 0.3, 0.1, 2.4]]); } };
  bay("W1", 1); bay("T1", 1, true); bay("T2", 2, true); bay("W2", 2);
  dev("QSB1", "ds", "B1", "Cb1", 0, -2.5, "x", "Шин холбох салгуур (I)"); dev("QB", "cb", "Cb1", "Cb2", 0.3, -0.8, "z", "Шин холбох таслуур (ШСВ)"); dev("QSB2", "ds", "B2", "Cb2", -0.6, -1.8, "x", "Шин холбох салгуур (II)");
  path("Cb1", [[0.3, Y, -2.5], [0.3, Y, -1.1]]); path("Cb2", [[0.3, Y, -0.5], [0.3, 1.9, -0.3], [-0.3, 1.9, -0.3], [-0.3, Y, -1.8]]);
  path("B1", [[-6.4, 2.6, -2.5], [6.4, 2.6, -2.5]]); path("B2", [[-6.4, 2.6, -1.8], [6.4, 2.6, -1.8]]); path("B1", [[-0.3, 2.6, -2.5], [-0.3, Y, -2.5]]); path("B2", [[-0.9, 2.6, -1.8], [-0.9, Y, -1.8]]);
  dev("QSV", "cb", "S1", "S2", 0, 2.85, "k", "10 кВ-ын секц холбох таслуур (СВ)");
  path("S1", [[-4.6, 1.42, 2.85], [-0.4, 1.42, 2.85]]); path("S2", [[0.4, 1.42, 2.85], [4.6, 1.42, 2.85]]);
  DV.push({ id: "REM1", t: "rem", n: "Диспетчер: W1-ийн эсрэг тал (ДС «Баянзүрх»)" }, { id: "REM2", t: "rem", n: "Диспетчер: W2-ийн эсрэг тал (ДС «Сансар»)" }); DM.REM1 = DV[DV.length - 2]; DM.REM2 = DV[DV.length - 1];
  const TF = [["T1h", "T1l"], ["T2h", "T2l"]], LOADN = ["T1h", "T2h", "S1", "S2"];
  // анхны схем: W1, T1 → I шин; W2, T2 → II шин; ШСВ залгаатай; 10 кВ-ын СВ салгаатай
  const INIT = { "QS1-1": 1, "QS1-2": 0, Q1: 1, QSL1: 1, "QE-L1": 0, "QS2-1": 0, "QS2-2": 1, Q2: 1, QSL2: 1, "QE-L2": 0, QSB1: 1, QB: 1, QSB2: 1, "QST1-1": 1, "QST1-2": 0, QT1: 1, "QE-T1": 0, Q101: 1, "QST2-1": 0, "QST2-2": 1, QT2: 1, "QE-T2": 0, Q102: 1, QSV: 0, REM1: 1, REM2: 1 };
  const TASK = {
    none: { n: "Чөлөөт сэлгэлт (бланкгүй)", s: [] },
    w1out: { n: "W1 шугамыг засварт гаргах", s: [["QB", 1, "ШСВ (QB) залгаатайг шалгах — I шин W2-оос тэжээгдэнэ", true], ["Q1", 0, "W1-ийн таслуур Q1-ийг таслах"], ["QSL1", 0, "Шугамын салгуур QSL1-ийг салгах"], ["QS1-1", 0, "I шины салгуур QS1-1-ийг салгах"], ["REM1", 0, "Диспетчер: эсрэг талд W1-ийг салгасныг баталгаажуулах"], ["V:W1", 0, "W1-ийн оролтод хүчдэлгүйг заагчаар шалгах"], ["QE-L1", 1, "Шугамын газардуулах хутга QE-L1-ийг залгах"]] },
    w1in: { n: "W1 шугамыг ажилд оруулах", s: [["QE-L1", 0, "Газардуулах хутга QE-L1-ийг салгах"], ["QS1-1", 1, "I шины салгуур QS1-1-ийг залгах"], ["QSL1", 1, "Шугамын салгуур QSL1-ийг залгах"], ["REM1", 1, "Диспетчер: эсрэг талаас шугамд хүчдэл өгөх"], ["Q1", 1, "Таслуур Q1-ийг залгах (синхрон шалгаж)"]] },
    t1out: { n: "T1-ийг засварт гаргах (ачааллыг T2-т шилжүүлэх)", s: [["QSV", 1, "РПН-ийн байрлал тэнцүүг шалгаад 10 кВ СВ (QSV)-г залгах"], ["Q101", 0, "T1-ийн 10 кВ-ын оролт Q101-ийг таслах"], ["QT1", 0, "T1-ийн 110 кВ-ын таслуур QT1-ийг таслах"], ["QST1-1", 0, "T1-ийн I шины салгуурыг салгах"], ["V:T1h", 0, "T1-ийн 110 кВ талд хүчдэлгүйг шалгах"], ["QE-T1", 1, "T1-ийн газардуулах хутгыг залгах"]] },
    bus: { n: "W2-ийг II шинээс I шинд шилжүүлэх", s: [["QB", 1, "ШСВ (QB) залгаатайг шалгах (шинүүд тэнцэтгэгдсэн)", true], ["QS2-1", 1, "W2: I шины салгуур QS2-1-ийг залгах"], ["QS2-2", 0, "W2: II шины салгуур QS2-2-ийг салгах"]] },
  };
  const R = rng(2207);
  let st = {}, tap = [0, 0], tT = 0, bl = { i: 0, dev: 0 }, faults = 0, nOp = 0, vchk = {}, arcT = 0, arcAt = null, dirty = true, gT = gate(5), avrT = [0, 0], sT = 0, lastBad = "";
  const tk = () => TASK[X.p.task] || TASK.none;
  /* ---- топологи ---- */
  function graph(s, withT = true) {
    const adj = {}, add = (a, b) => { (adj[a] = adj[a] || []).push(b); (adj[b] = adj[b] || []).push(a); };
    DV.forEach((d) => { if ((d.t === "ds" || d.t === "cb") && s[d.id]) add(d.a, d.b); });
    if (s.REM1) add("R1", "W1"); if (s.REM2) add("R2", "W2"); if (withT) TF.forEach(([h, l]) => add(h, l)); return adj;
  }
  function comps(s, withT = true) { const adj = graph(s, withT), C = {}; let k = 0; const all = new Set(Object.keys(PATH).concat(["R1", "R2", "T1h", "T1l", "T2h", "T2l"]));
    for (const n of all) { if (C[n] != null) continue; const q = [n]; C[n] = ++k; while (q.length) { const v = q.pop(); for (const m of adj[v] || []) if (C[m] == null) { C[m] = k; q.push(m); } } } return C; }
  function ener(s) { const C = comps(s), E = new Set(); for (const n in C) if ((s.REM1 && C[n] === C.R1) || (s.REM2 && C[n] === C.R2)) E.add(n); return E; }
  const earthed = (s) => new Set(DV.filter((d) => d.t === "es" && s[d.id]).map((d) => d.a));
  // үйлдлийг шалгах: null — зөв, эсвэл {msg, zone}
  function check(id) {
    const d = DM[id], s1 = Object.assign({}, st, { [id]: st[id] ? 0 : 1 }), E0 = ener(st), E1 = ener(s1), G1 = earthed(s1), closing = !st[id];
    const short = [...G1].some((n) => E1.has(n)) && ![...earthed(st)].some((n) => E0.has(n));
    if (d.t === "es") return closing && E0.has(d.a) ? { msg: `Хүчдэлтэй хэсгийг (${d.a}) газардуулах — гурван фазын богино залгаа!`, zone: [d.a] } : null;
    if (d.t === "rem") return closing && short ? { msg: "Газардуулсан шугамд эсрэг талаас хүчдэл өгөх — богино залгаа!", zone: [id === "REM1" ? "W1" : "W2"] } : null;
    if (short) return { msg: d.t === "cb" ? `Газардуулсан хэсэгт ${id} таслуурыг залгав — богино залгаа, хамгаалалт ажиллана` : `Газардуулсан хэсэгт ${id} салгуураар хүчдэл өгөх — нум, богино залгаа!`, zone: [d.a, d.b], cb: d.t === "cb" };
    if (d.t !== "ds") return null;
    const C0 = comps(st), C1 = comps(s1), lost = LOADN.filter((n) => E0.has(n) && !E1.has(n)), got = LOADN.filter((n) => !E0.has(n) && E1.has(n));
    if (closing) { if (C0[d.a] === C0[d.b]) return null; if (E0.has(d.a) && E0.has(d.b)) return { msg: `${id}: хоёр өөр тэжээлийг салгуураар зэрэгцүүлэх — нум!`, zone: [d.a, d.b] };
      if (got.length) return { msg: `${id}: ачаалалтай (${got.join(", ")}) хэсгийг салгуураар залгах — нум!`, zone: [d.a, d.b] }; return null; }
    if (C1[d.a] === C1[d.b] || (!E0.has(d.a) && !E0.has(d.b))) return null;
    if (lost.length || (E1.has(d.a) && E1.has(d.b))) return { msg: `${id}: салгуурыг ачааллын гүйдэлтэй салгав — цахилгаан нум!`, zone: [d.a, d.b] };
    return null;
  }
  function trip(zone) { // гэмтлийн бүсэд холбогдсон бүх таслуурыг хамгаалалт таслана
    const C = comps(st, false), zc = new Set(zone.map((n) => C[n])), out = [];
    DV.forEach((d) => { if (d.t === "cb" && st[d.id] && (zc.has(C[d.a]) || zc.has(C[d.b]))) { st[d.id] = 0; out.push(d.id); } });
    if (zc.has(C.W1)) { st.REM1 = 0; out.push("W1 эсрэг тал"); } if (zc.has(C.W2)) { st.REM2 = 0; out.push("W2 эсрэг тал"); } return out;
  }
  function op(id) {
    const d = DM[id]; if (!d) return;
    const bad = check(id), want = st[id] ? 0 : 1, U = u10(), stp = tk().s[bl.i];
    if (bad && X.p.ilk) { X.note("Блоклол: " + bad.msg.replace(/ — .*$/, "") + " — үйлдлийг хориглов", true); X.row([++nOp, id, want ? "залгах" : "салгах", "—", "БЛОКЛОЛ", `${nf(U[0], 2)} / ${nf(U[1], 2)}`]); lastBad = id; return; }
    st[id] = want; let res = "✓";
    if (bad) { faults++; let tr; if (bad.cb) { st[id] = 0; tr = [id]; } else tr = trip(bad.zone); arcT = 1.2; arcAt = d; res = "НУМ / БЗ"; X.note(bad.msg + (tr.length ? ` Хамгаалалт таслав: ${tr.join(", ")}` : ""), true); X.step(4); }
    let inBl = "—";
    if (stp && stp[0] === id && stp[1] === want) { bl.i++; inBl = "✓ " + bl.i; X.step(2); if (d.t === "es" && want) X.step(3); adv(); }
    else if (tk().s.length && bl.i < tk().s.length) { bl.dev++; inBl = "зөрсөн"; if (!bad) X.note(`Бланкаас гадуур үйлдэл. Дараагийн алхам: ${tk().s[bl.i][2]}`, true); }
    const U2 = u10(); X.row([++nOp, id, d.t === "rem" ? (want ? "хүчдэл өгөх" : "салгах") : want ? "залгах" : "салгах", inBl, res, `${nf(U2[0], 2)} / ${nf(U2[1], 2)}`]);
    dirty = true; setState();
  }
  function adv() { const s = tk().s; while (s[bl.i] && s[bl.i][3] && +!!st[s[bl.i][0]] === s[bl.i][1]) bl.i++; } // «шалгах» алхам аль хэдийн хангагдсан бол
  function vcheck() {
    const d = DM[X.p.dev] || DV[0], n = d.t === "es" ? d.a : d.t === "rem" ? (d.id === "REM1" ? "W1" : "W2") : d.b || d.a, E = ener(st), live = E.has(n);
    vchk[n] = !live; X.note(`Хүчдэл заагч (${n}): ${live ? "ХҮЧДЭЛТЭЙ — газардуулахыг хориглоно!" : "хүчдэлгүй"}`, live);
    const s = tk().s[bl.i]; if (s && s[0] === "V:" + n && !live) { bl.i++; adv(); X.step(3); }
    X.row([++nOp, n, "хүчдэл шалгах", s && s[0] === "V:" + n ? "✓ " + bl.i : "—", live ? "хүчдэлтэй" : "хүчдэлгүй", "—"]); dirty = true;
  }
  /* ---- 10 кВ-ын хүчдэл, ачаалал, РПН ---- */
  function flow() {
    const E = ener(st), P = +X.p.load, Ssec = [P * 0.55 / 0.9, P * 0.45 / 0.9], u110 = +X.p.u110, Tl = [0, 0], live = [E.has("S1"), E.has("S2")];
    const feeds = [0, 1].map((i) => !!(st[`QT${i + 1}`] && E.has(TF[i][0]) && st[`Q10${i + 1}`])), par = st.QSV && feeds[0] && feeds[1];
    if (st.QSV) { const tot = (live[0] ? Ssec[0] : 0) + (live[1] ? Ssec[1] : 0), n = feeds.filter(Boolean).length; [0, 1].forEach((i) => (Tl[i] = feeds[i] ? tot / n : 0)); }
    else [0, 1].forEach((i) => (Tl[i] = feeds[i] && live[i] ? Ssec[i] : 0));
    const U0 = (i) => u110 * 11 / (115 * (1 - tap[i] * 0.0178)), dU = (i) => Tl[i] / 25 * (0.5 * 0.9 + 10.5 * 0.436) / 100;
    let U = [0, 1].map((i) => feeds[i] ? U0(i) * (1 - dU(i)) : 0);
    if (par) { const m = (U[0] + U[1]) / 2; U = [m, m]; } else if (st.QSV) { const f = feeds[0] ? U[0] : U[1]; U = [f, f]; }
    const Ic = par ? Math.abs(tap[0] - tap[1]) * 1.78 / (2 * 10.5) * 100 : 0;
    return { U: [live[0] ? U[0] : 0, live[1] ? U[1] : 0], Tl, beta: Tl.map((s) => s / 25), par, Ic, served: (live[0] ? Ssec[0] : 0) + (live[1] ? Ssec[1] : 0), Ssec, feeds };
  }
  const u10 = () => flow().U;
  function rpn(dir, which = [0, 1]) { let ch = false; which.forEach((i) => { const n = clamp(tap[i] + dir, -9, 9); if (n !== tap[i]) { tap[i] = n; ch = true; } }); if (ch) { dirty = true; X.step(5); } return ch; }

  /* ---- 3D: ил хуваарилах байгууламж ба КРУ ---- */
  const ground = X.box(15.4, 0.05, 6.8, "#9ca3af", { r: 0.95 }); X.add(ground, 0, 0, 0.1); X.tag(ground, "110/10 кВ-ын дэд станц: ил хуваарилах байгууламж (ОРУ-110), хоёр трансформатор 2×25 МВА, битүү КРУ-10");
  [-6.6, 0, 6.6].forEach((x) => { [-2.5, -1.8].forEach((z) => { const p = X.cyl(0.07, 0.09, 3.0, "#a8a29e", { seg: 8 }); X.add(p, x, 0, z); }); const bm = X.box(0.12, 0.12, 1.2, "#78716c"); X.add(bm, x, 2.95, -2.15); });
  const nodeM = {}, rods = [];
  for (const n in PATH) { const m = own(X, "#94a3b8", { r: 0.4, m: 0.5, e: "#000000", ei: 0 }); nodeM[n] = m; PATH[n].forEach((pts) => { for (let i = 1; i < pts.length; i++) { const r = rod(X, n[0] === "S" ? 0.04 : 0.025, m); seg(r, ...pts[i - 1], ...pts[i]); X.g.add(r); rods.push(r); } }); }
  const V3 = {};
  DV.forEach((d) => {
    if (d.t === "rem") return;
    const g = new T.Group(); X.add(g, d.x, 0, d.z); let set;
    if (d.t === "ds") { const dx = d.ax === "x" ? 0.3 : 0, dz = d.ax === "z" ? 0.3 : 0;
      [-1, 1].forEach((s) => { const c = X.box(0.1, 1.0, 0.1, "#78716c"); c.position.set(s * dx, 0, s * dz); g.add(c); const b = bushing(X, 0.5, 0.045); b.position.set(s * dx, 1.0, s * dz); g.add(b); });
      const pv = new T.Group(); pv.position.set(-dx, Y, -dz); g.add(pv); const bl2 = X.box(d.ax === "x" ? 0.6 : 0.04, 0.03, d.ax === "z" ? 0.6 : 0.04, "#d1d5db", { m: 0.8, r: 0.3 }); bl2.position.set(dx, 0, dz); pv.add(bl2);
      const fl = lamp(X, "#ef4444", 0.05); fl.g.position.set(0, 0.6, 0.06); g.add(fl.g);
      set = (on) => { if (d.ax === "x") pv.rotation.z = on ? 0 : 1.2; else pv.rotation.x = on ? 0 : -1.2; fl.set(true, on ? "#ef4444" : "#22c55e"); }; }
    else if (d.t === "es") { const base = X.box(0.12, 0.9, 0.12, "#57534e"); base.position.set(-0.25, 0, 0); g.add(base);
      const pv = new T.Group(); pv.position.set(-0.25, 0.9, 0); g.add(pv); const bl2 = X.box(0.05, 0.7, 0.05, "#facc15", { r: 0.5 }); pv.add(bl2);
      if (d.id.startsWith("QE-T")) { const ps = bushing(X, 0.6, 0.045); ps.position.set(0, 1.0, 0); g.add(ps); const pc = X.box(0.1, 1.0, 0.1, "#78716c"); g.add(pc); }
      set = (on) => { pv.rotation.z = on ? -0.32 : 1.4; }; }
    else if (d.ax === "k") { g.add(cabinet(X, 0.7, 1.3, 0.8, "#e2e8f0")); const lp = lamp(X, "#ef4444", 0.06); lp.g.position.set(-0.15, 1.05, 0.41); g.add(lp.g); const lp2 = lamp(X, "#22c55e", 0.06); lp2.g.position.set(0.1, 1.05, 0.41); g.add(lp2.g);
      const t = X.text(d.id, { w: 0.5, size: 48, color: "#0f172a", bg: "#f8fafc" }); t.position.set(0, 0.8, 0.41); g.add(t); set = (on) => { lp.set(!!on); lp2.set(!on); }; }
    else { const fr = X.box(0.5, 0.25, 0.5, "#64748b"); g.add(fr); const col = X.cyl(0.08, 0.1, 1.1, "#9ca3af", { m: 0.4 }); col.position.y = 0.25; g.add(col); const cab = X.box(0.4, 0.4, 0.3, "#cbd5e1"); cab.position.set(0, 0.35, 0.3); g.add(cab);
      const it = X.cyl(0.09, 0.09, 0.6, "#d6d3d1", { seg: 14 }); it.rotation.x = Math.PI / 2; it.position.y = Y; g.add(it); const lp = lamp(X, "#ef4444", 0.06); lp.g.position.set(0, 0.45, 0.46); g.add(lp.g); set = (on) => lp.set(true, on ? "#ef4444" : "#22c55e"); }
    X.tag(g, `${d.id} — ${d.n}. Дарж сэлгэнэ`, () => { X.setParam("dev", d.id); op(d.id); X.sync(); }); V3[d.id] = { g, set };
  });
  const TR3 = [0, 1].map((i) => { const t = xfmr(X, { w: 2.0, h: 1.9, d: 1.2, plate: `T${i + 1} ТДН-25000/110`, hvH: 0.7 }); t.g.scale.setScalar(0.5); X.add(t.g, (i ? BAY.T2 : BAY.T1) + 0.3, 0, 1.25); X.tag(t.tank, `T${i + 1}: ТДН-25000/110/10.5, u_k = 10.5 %, РПН ±9×1.78 % (ӨХ тал)`); return t; });
  [-4.0, -3.2, 3.6, 4.4].forEach((x, i) => { const g = cabinet(X, 0.7, 1.3, 0.8, "#e2e8f0"); X.add(g, x, 0, 2.85); X.tag(g, `Гарах фидер Ф-${i + 1} (10 кВ, вакуум таслуур)`); });
  const arc = X.sphere(0.35, basic(X, { c: "#bfe3ff", op: 0.9, add: true })); X.g.add(arc); arc.visible = false;
  const bd = board(X, 12.4, 2.5, { px: 1600, y: 3.35, legs: false, frame: "#1f2937", bg: "#0b1220" }); X.add(bd.g, 0, 0, -3.3); X.tag(bd.g, "Мнемо самбар: шинийн хэсгийн хүчдэл, аппаратын төлөв (улаан — залгаатай, ногоон — салгаатай), бланк");
  const lblU = X.label("", [0, 1.9, 3.4]);
  // хоёр шугам — гарах чиглэлд
  ["W1", "W2"].forEach((w) => { const x = BAY[w] + 0.3, p = X.cyl(0.06, 0.08, 3.1, "#a8a29e", { seg: 8 }); X.add(p, x, 0, 1.4); X.label(w === "W1" ? "W1 → ДС «Баянзүрх»" : "W2 → ДС «Сансар»", [x, 3.5, 2.4]); });
  X.label("I шин 110 кВ", [-6.8, 3.0, -2.5]); X.label("II шин 110 кВ", [6.8, 3.0, -1.8]); X.label("КРУ-10 кВ: I секц | СВ | II секц", [0, 1.95, 3.0]);

  function setState() {
    const E = ener(st), G = earthed(st), C = comps(st);
    for (const n in nodeM) { const m = nodeM[n], live = E.has(n), gr = [...G].some((g) => C[g] === C[n]) && !live, hex = live ? (n[0] === "S" || n.endsWith("l") ? "#f97316" : "#38bdf8") : gr ? "#facc15" : "#94a3b8";
      if (m._h !== hex) { m._h = hex; m.color.copy(X.col(hex)); m.emissive.copy(X.col(live ? hex : "#000000")); m.emissiveIntensity = live ? 0.45 : 0; } }
    DV.forEach((d) => V3[d.id]?.set(st[d.id]));
    dirty = true;
  }
  function draw() { bd.scr.set((c, W, H) => paint(c, W, H)); }
  function paint(c, W, H) {
    const E = ener(st), G = earthed(st), C = comps(st), fl = flow(), sx = (x) => 60 + (x + 6.6) / 13.2 * (W * 0.62 - 80), sz = (z) => 60 + (z + 2.7) / 5.8 * (H - 90);
    txt(c, "Мнемосхем 110/10 кВ · " + tk().n, 24, 28, { f: F(26, 800), c: "#e2e8f0" });
    for (const n in PATH) { const live = E.has(n), gr = [...G].some((g) => C[g] === C[n]) && !live; c.strokeStyle = live ? (n[0] === "S" || n.endsWith("l") ? "#f97316" : "#38bdf8") : gr ? "#facc15" : "#475569"; c.lineWidth = n[0] === "B" || n[0] === "S" ? 7 : 4;
      PATH[n].forEach((pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sz(p[2])) : c.moveTo(sx(p[0]), sz(p[2])))); c.stroke(); }); }
    TF.forEach(([h], i) => { const x = sx((i ? BAY.T2 : BAY.T1) + 0.3), y = sz(1.25); c.strokeStyle = E.has(h) ? "#38bdf8" : "#64748b"; c.lineWidth = 3; c.beginPath(); c.arc(x, y - 12, 15, 0, TAU); c.stroke(); c.strokeStyle = E.has(TF[i][1]) ? "#f97316" : "#64748b"; c.beginPath(); c.arc(x, y + 10, 15, 0, TAU); c.stroke();
      txt(c, `T${i + 1} ${nf(fl.beta[i] * 100, 0)}% · n=${tap[i] > 0 ? "+" : ""}${tap[i]}`, x + 22, y, { f: F(17, 700), c: fl.beta[i] > 1 ? "#f87171" : "#cbd5e1" }); });
    DV.forEach((d) => { if (d.t === "rem") return; const x = sx(d.x), y = sz(d.z), on = !!st[d.id], sel = X.p.dev === d.id;
      if (d.t === "cb") { c.fillStyle = on ? "#dc2626" : "#0b1220"; c.strokeStyle = on ? "#dc2626" : "#22c55e"; c.lineWidth = 3; c.fillRect(x - 10, y - 10, 20, 20); c.strokeRect(x - 10, y - 10, 20, 20); }
      else if (d.t === "ds") { c.strokeStyle = on ? "#dc2626" : "#22c55e"; c.lineWidth = 4; c.beginPath(); if (on) { c.moveTo(x - 12, y); c.lineTo(x + 12, y); } else { c.moveTo(x - 12, y); c.lineTo(x + 8, y - 14); } c.stroke(); c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(x - 12, y, 3, 0, TAU); c.fill(); }
      else { c.strokeStyle = on ? "#facc15" : "#64748b"; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (on ? 0 : 12), y + 14); c.moveTo(x - 8, y + 16); c.lineTo(x + 8, y + 16); c.stroke(); }
      if (sel) { c.strokeStyle = "#f8fafc"; c.lineWidth = 2; c.setLineDash([5, 4]); c.strokeRect(x - 18, y - 18, 36, 36); c.setLineDash([]); }
      txt(c, d.id, x + 14, y - 14, { f: F(14, 700), c: "#94a3b8" }); });
    ["W1", "W2"].forEach((w, i) => txt(c, `${w}: эсрэг тал ${st["REM" + (i + 1)] ? "залгаатай" : "салгасан"}`, sx(BAY[w] - 1.0), sz(3.1), { f: F(16, 700), c: st["REM" + (i + 1)] ? "#38bdf8" : "#64748b" }));
    const x0 = W * 0.64; c.fillStyle = "#111a2e"; c.fillRect(x0 - 10, 50, W - x0, H - 56);
    const s = tk().s; let y = 80;
    txt(c, s.length ? `Сэлгэлтийн бланк: ${Math.min(bl.i, s.length)}/${s.length}` : "Бланк сонгоогүй (чөлөөт горим)", x0, y, { f: F(22, 800), c: "#fde68a" }); y += 34;
    s.forEach((r, i) => { const done = i < bl.i, cur = i === bl.i; txt(c, `${done ? "✓" : cur ? "▶" : "·"} ${i + 1}. ${r[2]}`.slice(0, 64), x0, y, { f: F(17, cur ? 800 : 600), c: done ? "#4ade80" : cur ? "#f8fafc" : "#94a3b8" }); y += 27; });
    y = Math.max(y + 8, H - 120);
    txt(c, `U₁₀: I секц ${nf(fl.U[0], 2)} кВ · II секц ${nf(fl.U[1], 2)} кВ  ·  АРН ${X.p.avr ? "авто" : "гар"}`, x0, y, { f: FM(18), c: "#e2e8f0" });
    txt(c, `Тэжээгдсэн ачаалал ${nf(fl.served * 0.9, 1)}/${nf(+X.p.load, 1)} МВт · Алдаа ${faults} · Зөрсөн ${bl.dev}`, x0, y + 30, { f: FM(18), c: faults ? "#f87171" : "#e2e8f0" });
    txt(c, X.p.ilk ? "Блоклол: ИДЭВХТЭЙ" : "Блоклол: УНТРААСАН (сургалт)", x0, y + 60, { f: F(18, 800), c: X.p.ilk ? "#4ade80" : "#f87171" });
  }

  const I = {
    title: "Цахилгаан хангамж: 110/10 кВ дэд станцын нэг шугамын схем — шуурхай сэлгэлтийн дараалал, блоклол, РПН, сэлгэлтийн бланк",
    goal: "Хоёр шин системтэй (шин холбох таслууртай) 110 кВ-ын ил хуваарилах байгууламж ба 10 кВ-ын секцтэй КРУ-тэй <b>дэд станцын нэг шугамын схем</b>-ийг судлах; <b>шуурхай сэлгэлтийн бланк</b>-ийн дагуу шугам/трансформаторыг засварт гаргах, ажилд оруулах, шин шилжүүлэх; <b>блоклол</b>-ын логик (салгуурыг ачаалалтай сэлгэх, хүчдэлтэй хэсгийг газардуулахыг хориглох)-ийг ойлгож, буруу үйлдлийн үр дагаврыг (нум, хамгаалалт ажиллах) ажиглах; <b>РПН</b> ба АРН-ээр 10 кВ-ын хүчдэлийг тохируулах.",
    kit: ["ОРУ-110: 2 шугам (W1, W2), I ба II шин, ШСВ", "Трансформатор ТДН-25000/110 ×2, РПН ±9×1.78 %", "КРУ-10: 2 секц, СВ, 4 гарах фидер", "Хүчдэл заагч 110 кВ, газардуулах хутга", "Сэлгэлтийн бланк, мнемо самбар"],
    theory: "<p><b>Таслуур</b> (Q) нь ачааллын ба богино залгааны гүйдлийг таслана; <b>салгуур</b> (QS) нь нумыг унтраах чадваргүй — зөвхөн гүйдэлгүй хэлхээнд ил харагдах завсар үүсгэнэ. Иймээс: <i>салгахад</i> — эхлээд таслуур, дараа нь салгуур (шугамын тал, дараа нь шины тал); <i>залгахад</i> — эхлээд салгуурууд (шины тал, шугамын тал), эцэст нь таслуур. Салгуурыг зөвхөн <b>тэнцэтгэсэн</b> (зэрэгцээ хаалттай зам — жишээ нь ШСВ залгаатай үед шин шилжүүлэх) нөхцөлд ачаалалтай сэлгэж болно.</p>" +
      "<p><b>Газардуулах хутга</b> (QE)-ыг бүх талаас салгаж, <b>хүчдэлгүйг заагчаар шалгасны дараа</b> л залгана; шугамын эсрэг талыг диспетчерээр баталгаажуулна. <b>Блоклол</b> (механик, цахилгаан соронзон, логик) нь эдгээр алдааг хориглоно.</p>" +
      "<p><b>РПН</b>: ӨХ ороомгийн салааг ачаалал дор сэлгэнэ, алхам 1.78 %, ±9; U₁₀ ≈ U₁₁₀·11/(115·(1 − n·0.0178))·(1 − ΔU<sub>T</sub>), ΔU<sub>T</sub> ≈ β(u<sub>r</sub>cos φ + u<sub>x</sub>sin φ). АРН: 10.5 кВ ± 1 % мэдрэмжгүй бүс, хугацааны саатал. Зэрэгцээ ажиллахад салааны зөрүү Δn тойрог гүйдэл I<sub>ц</sub> ≈ Δn·1.78 %/(2u<sub>k</sub>) үүсгэнэ.</p>",
    safety: "Бодит сэлгэлтийг зөвхөн бланкаар, хоёр хүн (гүйцэтгэгч + хянагч) хийж, үйлдэл бүрийг чангаар давтана. Салгуурыг ачаалалтай салгах нь хүнийг цахилгаан нумд гэмтээх, тоног төхөөрөмжийг эвдэх аюултай. Газардуулахын өмнө хүчдэл заагчийн ажиллагааг шалгана. Блоклолыг дур мэдэн хаахыг хориглоно — энд зөвхөн сургалтын зорилгоор.",
    steps: ["Нэг шугамын схем, аппаратын нэр, анхны төлвийг судлах", "Сэлгэлтийн бланкийг сонгож дарааллыг унших", "Таслуур, салгуурын үйлдлийг бланкийн дагуу гүйцэтгэх", "Хүчдэлгүйг шалгаж газардуулах хутга залгах", "Блоклолыг унтрааж буруу үйлдлийн үр дагаврыг ажиглах", "РПН / АРН-ээр 10 кВ-ын хүчдэлийг тохируулах", "Бланкийг шалгаж дүгнэлт гаргах"],
    params: [
      { k: "task", n: "Даалгавар (бланк)", opts: Object.entries(TASK).map(([k, v]) => [k, v.n]), v: "w1out" },
      { k: "dev", n: "Аппарат (сонгох)", opts: DV.map((d) => [d.id, `${d.id} — ${d.n}`]), v: "Q1" },
      { k: "load", n: "Дэд станцын ачаалал", u: "МВт", min: 5, max: 45, step: 1, v: 30 },
      { k: "u110", n: "110 кВ-ын хүчдэл", u: "кВ", min: 104, max: 126, step: 0.5, v: 115 },
      { k: "avr", n: "АРН (автомат РПН)", bool: true, v: true },
      { k: "ilk", n: "Блоклол идэвхтэй", bool: true, v: true },
    ],
    actions: [{ k: "op", n: "Сонгосон аппаратыг сэлгэх", icon: "zap", pri: true }, { k: "vchk", n: "Хүчдэл шалгах", icon: "search" }, { k: "hint", n: "Бланкийн дараагийн алхам", icon: "play" }, { k: "up", n: "РПН ↑", icon: "plus" }, { k: "dn", n: "РПН ↓", icon: "minus" }, { k: "check", n: "Бланк шалгах", icon: "check" }],
    chart: { x: "t, с", y: "U₁₀, кВ", type: "line", series: [{ n: "I секц", c: "#f97316" }, { n: "II секц", c: "#2563eb" }], lines: [{ y: 10.5, n: "10.5 кВ", c: "#16a34a" }] },
    cols: ["#", "Аппарат", "Үйлдэл", "Бланк", "Үр дүн", "U₁₀ I/II, кВ"],
    view: { pos: [0, 8.2, 11.6], target: [0, 2.0, -0.6] },
    reset() { st = Object.assign({}, INIT); tap = [0, 0]; bl = { i: 0, dev: 0 }; faults = 0; nOp = 0; vchk = {}; arcT = 0; tT = 0; sT = 0; X.plotClear(); X.result(null); adv(); setState(); },
    onParam(k, v) {
      if (k === "task") { bl = { i: 0, dev: 0 }; adv(); X.step(1); X.note("Бланк: " + tk().n + (tk().s.length ? ` — 1-р алхам: ${tk().s[bl.i]?.[2] || ""}` : "")); }
      if (k === "dev") X.step(0);
      if (k === "ilk" && !v) X.note("Блоклолыг унтраав — буруу үйлдэл нум, богино залгаа үүсгэнэ!", true);
      dirty = true;
    },
    onAction(k, down) {
      if (down === false) return;
      if (k === "op") op(X.p.dev);
      else if (k === "vchk") vcheck();
      else if (k === "hint") { const s = tk().s[bl.i]; if (!s) { X.note(tk().s.length ? "Бланк дууссан" : "Эхлээд даалгавар (бланк) сонгоно"); return; }
        if (s[0].startsWith("V:")) { const n = s[0].slice(2), d = DV.find((v) => v.t === "es" && v.a === n); if (d) X.setParam("dev", d.id); vcheck(); } else { X.setParam("dev", s[0]); op(s[0]); } }
      else if (k === "up" || k === "dn") { if (!rpn(k === "up" ? 1 : -1)) X.note("РПН хязгаарт хүрсэн (±9)", true); }
      else if (k === "check") { const s = tk().s, ok = bl.i >= s.length; X.step(6);
        X.result(`<b>${tk().n}</b>: ${s.length ? `${Math.min(bl.i, s.length)}/${s.length} алхам` : "бланкгүй"} ${ok && s.length ? "— <b>бүрэн гүйцэтгэв</b>" : ""}; буруу (нум/БЗ) үйлдэл: <b>${faults}</b>, бланкаас зөрсөн: ${bl.dev}, нийт үйлдэл: ${nOp}.<br>` +
          (faults ? "Алдаатай сэлгэлт: салгуур нумыг унтрааж чадахгүй тул таслуураар гүйдлийг тасалсны дараа л салгуурыг ажиллуулна; хүчдэлтэй хэсгийг газардуулах нь гурван фазын БЗ." : ok && s.length ? "Дараалал зөв: таслуур → салгуур (шугам → шин) → эсрэг тал → хүчдэлгүйг шалгах → газардуулах; оруулахдаа эсрэг дарааллаар." : "Бланкийн дараагийн алхмыг гүйцэтгэнэ."));
        X.row([++nOp, "Бланк", "шалгах", `${Math.min(bl.i, s.length)}/${s.length}`, faults ? `${faults} алдаа` : "алдаагүй", "—"]); }
      dirty = true;
    },
    tick(dt) {
      tT += dt; const fl = flow();
      if (X.p.avr) [0, 1].forEach((i) => { const u = fl.U[i] || 0, live = fl.feeds[i]; if (!live || !u) { avrT[i] = 0; return; } const e = u - 10.5;
        if (fl.par && i === 1) { if (tap[1] !== tap[0]) { avrT[1] += dt; if (avrT[1] > 2) { tap[1] += Math.sign(tap[0] - tap[1]); avrT[1] = 0; dirty = true; } } return; }
        if (Math.abs(e) > 0.105) { avrT[i] += dt; if (avrT[i] > 3) { avrT[i] = 0; rpn(e > 0 ? -1 : 1, fl.par ? [0, 1] : [i]); } } else avrT[i] = 0; });
      if ((sT += dt) > 0.5) { sT = 0; X.plot(0, +tT.toFixed(1), +fl.U[0].toFixed(3)); X.plot(1, +tT.toFixed(1), +fl.U[1].toFixed(3)); }
      if (arcT > 0) { arcT -= dt; arc.visible = arcT > 0 && Math.sin(tT * 47) > -0.4; if (arcAt) arc.position.set(arcAt.x ?? 0, (arcAt.ax === "k" ? 1.0 : Y) + 0.05, arcAt.z ?? 0); arc.scale.setScalar(0.6 + R() * 0.8); } else arc.visible = false;
      if (gT(dt) && dirty) { dirty = false; draw(); setL(lblU, `U₁₀: ${nf(fl.U[0], 2)} | ${nf(fl.U[1], 2)} кВ`); }
    },
    read() {
      const fl = flow(), s = tk().s, d = DM[X.p.dev];
      return [["Даалгавар", tk().n], ["Дараагийн алхам", s[bl.i] ? `${bl.i + 1}. ${s[bl.i][2]}` : s.length ? "дууссан ✓" : "—"], ["Сонгосон", d ? `${d.id}: ${st[d.id] ? "залгаатай" : "салгаатай"}` : "—"],
        ["U₁₁₀", nf(+X.p.u110, 1), "кВ"], ["U₁₀ I / II", `${nf(fl.U[0], 2)} / ${nf(fl.U[1], 2)} кВ`], ["РПН T1 / T2", `${tap[0]} / ${tap[1]}`], ["Ачаалал T1 / T2", `${nf(fl.beta[0] * 100, 0)} / ${nf(fl.beta[1] * 100, 0)} %`],
        ["Тойрог гүйдэл", fl.par ? nf(fl.Ic, 1) : "—", fl.par ? "% Iн" : ""], ["Тэжээгдсэн", `${nf(fl.served * 0.9, 1)} / ${nf(+X.p.load, 1)} МВт`], ["Алдаа (нум/БЗ)", String(faults)], ["Бланкаас зөрсөн", String(bl.dev)], ["Блоклол", X.p.ilk ? "идэвхтэй" : "унтраасан"]];
    },
    busy: () => arcT > 0,
    snap: () => ({ st, tap, bl, faults, nOp }),
    load(s) { if (!s || !s.st) return; st = Object.assign({}, INIT, s.st); tap = Array.isArray(s.tap) ? s.tap.map((v) => clamp(+v || 0, -9, 9)) : [0, 0]; bl = s.bl || { i: 0, dev: 0 }; faults = +s.faults || 0; nOp = +s.nOp || 0; setState(); },
  };
  shadow(X.g);
  return I;
};

/* ======================= xsel — трансформаторын сонголт, IEC 60076-7 дулааны загвар ======================= */
ME.xsel = (X) => {
  // IEC 60076-7 (2018), түгээх трансформатор ONAN: x, y, k11, k21, k22, τo, τw, Δθor, H·gr
  const TH = { x: 0.8, y: 1.6, k11: 1.0, k21: 1.0, k22: 2.0, to: 180, tw: 4, dor: 55, hgr: 23 };
  const LIM = { cyc: { K: 1.5, h: 120, o: 105 }, em: { K: 1.8, h: 140, o: 115 } };
  const CE = 200, RATE = 0.1, YRS = 25; // цахилгааны үнэ ₮/кВт·ц, хөнгөлөлтийн хүү, ашиглалтын хугацаа
  const PRN = { res: "Орон сууц", com: "Үйлчилгээ, оффис", ind: "Үйлдвэр (2 ээлж)", ger: "Гэр хороолол (цахилгаан халаагуур)", mix: "Холимог (орон сууц 60 % + үйлчилгээ 40 %)" };
  const prof = () => X.p.prof === "mix" ? PROF.res.map((v, i) => 0.6 * v + 0.4 * PROF.com[i]) : PROF[X.p.prof] || PROF.res;
  let sim = null, simT = -1, emg = false, cur = null, opt = null, dirty = true, gT = gate(5), econ = false;
  const Pdes = () => +X.p.pmax * (1 + +X.p.grow / 100) ** 10; // 10 жилийн дараах тооцооны ачаалал
  // хоногийн дулааны загвар (1 мин алхам, 3 хоног давтаж мөчлөгийн тогтворжилт): K(t) = P(t)/(n'·Sн·cos φ)
  function thermal(S, nAct, o = {}) {
    const t = trOf(S), Rr = t.Pk / t.P0, p = prof(), mx = Math.max(...p), cos = +X.p.cos, Pm = o.P ?? Pdes(), ta0 = o.ta ?? +X.p.ta;
    let th = ta0 + 20, d1 = 0, d2 = 0; const out = []; let hmax = -99, omax = -99, kmax = 0, V = 0, K2 = 0;
    for (let m = 0; m < 3 * 1440; m++) {
      const h = (m % 1440) / 60, K = Pm * profAt(p, h) / mx / (nAct * S * cos), ta = ta0 + 4 * Math.sin((h - 9) / 24 * TAU), Ky = K ** TH.y;
      th += ((((1 + K * K * Rr) / (1 + Rr)) ** TH.x * TH.dor - (th - ta)) / (TH.k11 * TH.to));
      d1 += (TH.k21 * TH.hgr * Ky - d1) / (TH.k22 * TH.tw); d2 += ((TH.k21 - 1) * TH.hgr * Ky - d2) / (TH.to / TH.k22);
      const hs = th + d1 - d2;
      if (m >= 2 * 1440) { if (m % 10 === 0) out.push({ h, K, th, hs, ta }); hmax = Math.max(hmax, hs); omax = Math.max(omax, th); kmax = Math.max(kmax, K); V += 2 ** ((hs - 98) / 6) / 1440; K2 += K * K / 1440; }
    }
    return { t, out, hmax, omax, kmax, V, K2, Rr };
  }
  // хувилбарын үнэлгээ: β, n−1, хуучрал, алдагдал, TOC
  function evalOpt(S, n) {
    const t = trOf(S), cos = +X.p.cos, Pm = Pdes(), beta = Pm / (n * S * cos), nrm = thermal(S, n), em = n > 1 ? thermal(S, n - 1) : null;
    const okN = nrm.kmax <= LIM.cyc.K && nrm.hmax <= LIM.cyc.h && nrm.omax <= LIM.cyc.o;
    const needN1 = X.p.cat !== "3", okE = !needN1 || (em ? em.kmax <= LIM.em.K && em.hmax <= LIM.em.h && em.omax <= LIM.em.o : false);
    const W0 = n * t.P0 * 8760, Wk = n * t.Pk * nrm.K2 * 8760 * 0.8, cost = n * t.cost + (W0 + Wk) * CE * pvf(RATE, YRS) / 1e6;
    return { S, n, t, beta, nrm, em, okN, okE, needN1, W0, Wk, toc: cost, ok: okN && okE };
  }
  function evaluate(rec) {
    cur = evalOpt(+X.p.S, +X.p.n); dirty = true;
    if (rec) { const c = cur; X.row([`${c.n}×${c.S}`, nf(c.beta, 2), nf(c.nrm.hmax, 1), nf(c.nrm.V, 2), c.em ? nf(c.em.hmax, 1) : "—", nf((c.W0 + c.Wk) / 1e3, 1), nf(c.toc, 0), c.ok ? "✓" : c.okN ? "n−1 ✗" : "✗"]); X.step(2); }
    return cur;
  }
  function chart(o) {
    if (econ) return;
    const d = o || cur?.nrm; if (!d) return;
    X.plotSet(0, d.out.map((p) => [p.h, +p.hs.toFixed(2)])); X.plotSet(1, d.out.map((p) => [p.h, +p.th.toFixed(2)])); X.plotSet(2, d.out.map((p) => [p.h, +p.ta.toFixed(2)]));
  }
  function setChart(e) {
    econ = e;
    if (e) { X.chartCfg({ x: "S ачаалал, кВА", y: "ΔP нийт, кВт", type: "line", series: [{ n: "1 тр. ажилд", c: "#e11d48" }, { n: "2 тр. ажилд", c: "#2563eb" }], lines: [], xr: undefined, yr: undefined });
      const t = trOf(+X.p.S), a = [], b = []; for (let i = 0; i <= 40; i++) { const S = i / 40 * 2 * t.S; a.push([S, t.P0 + t.Pk * (S / t.S) ** 2]); b.push([S, 2 * t.P0 + t.Pk * (S / t.S) ** 2 / 2]); } X.plotSet(0, a); X.plotSet(1, b);
      const Scr = t.S * Math.sqrt(2 * t.P0 / t.Pk); X.chartCfg({ lines: [{ x: Scr, n: `S_кр = ${nf(Scr, 0)} кВА`, c: "#16a34a" }] }); return Scr; }
    X.chartCfg({ x: "Цаг", y: "θ, °C", type: "line", xr: [0, 24], series: [{ n: "θh халуун цэг", c: "#e11d48" }, { n: "θo тосны дээд", c: "#f59e0b" }, { n: "θa орчин", c: "#0891b2" }], lines: [{ y: 98, n: "98 °C (V = 1)", c: "#16a34a" }, { y: 120, n: "120 °C", c: "#f59e0b" }, { y: 140, n: "140 °C", c: "#dc2626" }] });
    chart(); return 0;
  }

  /* ---- 3D: хоёр трансформатортой КТП, OTI/WTI, самбар ---- */
  const pad = X.box(9.2, 0.18, 3.4, "#a8a29e", { r: 0.9 }); X.add(pad, -3.1, 0, 0.2); X.tag(pad, "2КТП-10/0.4 кВ-ын бетон суурь, тосны тосгуур");
  const TT = [-5.2, -1.0].map((x, i) => { const g = new T.Group(); X.add(g, x, 0.18, 0.2); const tr = xfmr(X, { w: 2.4, h: 2.1, d: 1.3, plate: "ТМГ", hvH: 0.8 }); g.add(tr.g);
    const oti = meter(X, "θo °C", { scale: [0, 150], red: 0.7, w: 0.62, h: 0.52 }), wti = meter(X, "θh °C", { scale: [0, 150], red: 0.8, w: 0.62, h: 0.52 });
    oti.g.position.set(-0.45, 1.7, 0.72); wti.g.position.set(0.3, 1.7, 0.72); g.add(oti.g, wti.g); const lp = lamp(X, "#22c55e", 0.08); lp.g.position.set(0.95, 2.0, 0.7); g.add(lp.g);
    X.tag(tr.tank, `T${i + 1}: тостой хүчний трансформатор 10/0.4 кВ (ONAN), дулааны дүрслэл — тосны температурын өнгө`);
    X.tag(oti.g, "OTI — тосны дээд давхаргын термометр (θo)"); X.tag(wti.g, "WTI — ороомгийн халуун цэгийн заагч (θh, дулааны дүрс)");
    const hot = X.sphere(0.16, basic(X, { c: "#ff4d00", op: 0.0, add: true })); hot.position.set(0, 1.4, 0.69); g.add(hot);
    return { g, tr, oti, wti, lp, hot }; });
  const therm = new T.Group(); X.add(therm, 1.0, 0, 1.6); therm.add(X.cyl(0.04, 0.05, 1.6, "#cbd5e1", { seg: 8 })); const tbox = X.box(0.3, 0.4, 0.2, "#f8fafc"); tbox.position.y = 1.4; therm.add(tbox); X.tag(therm, "Орчны агаарын температур θa (цаг агаарын станц)");
  const bd = board(X, 5.6, 3.1, { px: 1200, y: 0.9 }); X.add(bd.g, 4.3, 0, -1.3, -0.3); X.tag(bd.g, "Тооцооны самбар: ачааллын график K(t), θh/θo, хуучрал, n−1, TOC");
  const lblC = X.label("", [-3.1, 3.9, 0.2]), lblA = X.label("", [1.0, 2.1, 1.6]);
  function paint(c, W, H) {
    const d = (simT >= 0 ? sim : cur?.nrm), cc = cur; if (!d || !cc) return;
    txt(c, `${cc.n} × ${cc.S} кВА · ${PRN[X.p.prof] || ""}`, 22, 30, { f: F(26, 800) });
    const n = Math.max(1, simT >= 0 ? Math.floor(simT / 24 * d.out.length) : d.out.length), pts = d.out.slice(0, n);
    gplot(c, 14, 52, W * 0.6, H * 0.46, [{ pts: pts.map((p) => [p.h, p.K]), c: "#7c3aed", fill: true }], { fs: 18, xr: [0, 24], yr: [0, Math.max(1.6, d.kmax * 1.15)], yl: "K = S/Sн", lines: [{ y: 1, n: "Sн", c: "#16a34a" }, { y: LIM.cyc.K, n: "1.5", c: "#f59e0b" }] });
    gplot(c, 14, 52 + H * 0.46, W * 0.6, H * 0.5, [{ pts: pts.map((p) => [p.h, p.hs]), c: "#e11d48" }, { pts: pts.map((p) => [p.h, p.th]), c: "#f59e0b" }, { pts: pts.map((p) => [p.h, p.ta]), c: "#0891b2", w: 2 }],
      { fs: 18, xr: [0, 24], yr: [Math.min(-40, ...d.out.map((p) => p.ta)) , 160], yl: "θ, °C", xl: "цаг", lines: [{ y: 98, n: "98", c: "#16a34a" }, { y: emg ? 140 : 120, n: emg ? "140 (ослын)" : "120", c: "#dc2626" }] });
    const x0 = W * 0.64, x1 = W - 20;
    kv(c, x0, x1, 80, [["P_тооц (10 жил)", `${nf(Pdes(), 0)} кВт`], ["β = P/(n·Sн·cos φ)", nf(cc.beta, 2), cc.beta > (X.p.cat === "3" ? 0.95 : 0.75) ? "#dc2626" : null], ["θh max / θo max", `${nf(d.hmax, 1)} / ${nf(d.omax, 1)} °C`, d.hmax > (emg ? 140 : 120) ? "#dc2626" : null],
      ["Хуучрал V (хоногт)", `${nf(d.V, 2)} өдөр`, d.V > 1 ? "#dc2626" : "#16a34a"], ["R = Pk/P0", nf(d.Rr, 1)], ["n−1 θh max", cc.em ? `${nf(cc.em.hmax, 1)} °C` : cc.needN1 ? "нөөцгүй ✗" : "шаардлагагүй", cc.okE ? null : "#dc2626"],
      ["ΔW ХЯ / БЗ", `${nf(cc.W0 / 1e3, 1)} / ${nf(cc.Wk / 1e3, 1)} МВт·ц`], ["TOC (25 ж)", `${nf(cc.toc, 0)} сая ₮`], ["Дүгнэлт", cc.ok ? "тохирно ✓" : "тохирохгүй ✗", cc.ok ? "#16a34a" : "#dc2626"]], 20, 34);
    if (simT >= 0) txt(c, `⏱ ${fmtH(simT)}${emg ? " · ОСЛЫН ГОРИМ (n−1)" : ""}`, x0, H - 30, { f: F(24, 800), c: emg ? "#dc2626" : "#2563eb" });
  }
  function draw3d() {
    const n = +X.p.n, S = +X.p.S, sc = 0.55 * (S / 1000) ** (1 / 3);
    TT.forEach((T2, i) => { T2.g.visible = i < n; T2.g.scale.setScalar(sc / 0.55); T2.g.position.y = 0.18; });
    TT[0].g.position.x = n > 1 ? -5.2 : -3.1;
    const d = simT >= 0 ? sim : cur?.nrm, k = d ? clamp(Math.floor((simT >= 0 ? simT : 19.5) / 24 * d.out.length), 0, d.out.length - 1) : 0, p = d?.out[k];
    if (p) TT.forEach((T2, i) => { const off = emg && i === 1, hs = off ? +X.p.ta : p.hs, th = off ? +X.p.ta : p.th;
      T2.oti.set(th / 150); T2.wti.set(hs / 150); T2.lp.set(true, off ? "#ef4444" : hs > (emg ? 140 : 120) ? "#f59e0b" : "#22c55e");
      const f = clamp((th - 20) / 90, 0, 1); T2.tr.tankM.color.copy(X.col(off ? "#5b6b78" : f > 0.75 ? "#b45309" : f > 0.45 ? "#8b6a3e" : "#5b6b78")); T2.hot.material.opacity = off ? 0 : clamp((hs - 80) / 70, 0, 0.9); });
    setL(lblC, p ? `${fmtH(p.h)} · K = ${nf(p.K, 2)} · θh = ${nf(p.hs, 1)} °C` : ""); setL(lblA, `θa = ${X.p.ta} °C`);
    bd.scr.set((c, W, H) => paint(c, W, H));
  }
  function optimize() {
    const all = []; TR10.forEach((t) => [1, 2].forEach((n) => all.push(evalOpt(t.S, n))));
    const ok = all.filter((o) => o.ok); if (!ok.length) { X.note("Хязгаарыг хангах хувилбар алга — 3 трансформатор эсвэл илүү том чадал шаардлагатай", true); return; }
    const best = ok.reduce((a, o) => (o.toc < a.toc ? o : a));
    ok.sort((a, b) => a.toc - b.toc).slice(0, 4).forEach((o) => X.row([`${o.n}×${o.S}`, nf(o.beta, 2), nf(o.nrm.hmax, 1), nf(o.nrm.V, 2), o.em ? nf(o.em.hmax, 1) : "—", nf((o.W0 + o.Wk) / 1e3, 1), nf(o.toc, 0), o === best ? "★ оновчтой" : "✓"]));
    X.setParam("n", String(best.n)); X.setParam("S", String(best.S)); evaluate(false); chart(); X.step(5);
    X.result(`<b>Оновчтой хувилбар: ${best.n} × ${best.S} кВА</b> (TOC = ${nf(best.toc, 0)} сая ₮ / ${YRS} жил, β = ${nf(best.beta, 2)}). Хэвийн горимд θh<sub>max</sub> = ${nf(best.nrm.hmax, 1)} °C, хуучрал ${nf(best.nrm.V, 2)} өдөр/хоног` +
      (best.em ? `; n−1 үед θh<sub>max</sub> = ${nf(best.em.hmax, 1)} °C ≤ 140 °C, K<sub>max</sub> = ${nf(best.em.kmax, 2)} ≤ 1.8 — <b>системтэй (ослын) хэт ачаалал</b> зөвшөөрөгдөнө.` : ".") +
      ` ${ok.length}/${all.length} хувилбар хязгаарыг хангав. Хүйтэн уур амьсгалд (θa = ${X.p.ta} °C) трансформатор нэрлэсэн чадлаасаа их ачааллыг хуучралгүй даана.`);
  }
  const I = {
    title: "Цахилгаан хангамж: ачааллын графикаар трансформаторын тоо, чадлыг сонгох — IEC 60076-7 халуун цэгийн дулааны загвар, хуучрал, n−1, эдийн засгийн горим, TOC",
    goal: "Хэрэглэгчийн <b>хоногийн ачааллын график</b> ба найдвартай байдлын ангиллаар 10/0.4 кВ-ын дэд станцын <b>трансформаторын тоо, нэрлэсэн чадлыг</b> (250…2500 кВА стандарт мөр) сонгох; <b>IEC 60076-7</b>-ийн дифференциал тэгшитгэлээр тосны ба ороомгийн <b>халуун цэгийн температур</b>, тусгаарлагын <b>хуучралын харьцангуй хурд</b>-ыг тооцож системтэй ба <b>ослын (n−1) хэт ачаалал</b>-ыг шалгах; ХЯ ба БЗ-ны алдагдлаар <b>эдийн засгийн горим</b> (ажиллах трансформаторын тоо) ба <b>нийт өртөг (TOC)</b>-өөр хувилбаруудыг харьцуулах.",
    kit: ["2КТП-10/0.4 кВ, ТМГ төрлийн трансформатор 250…2500 кВА", "OTI, WTI (тос, ороомгийн термометр)", "Ачааллын бүртгэгч (хоногийн график)", "IEC 60076-7 дулааны загварын программ", "Паспорт: P0, Pk, uk, үнэ"],
    theory: "<p><b>Ачааллын коэффициент</b> β = P<sub>тооц</sub>/(n·Sн·cos φ): I–II ангилалд (2 тр.) β ≈ 0.65–0.75, III ангилалд β ≈ 0.9–0.95. n−1 үед үлдсэн трансформатор ослын хэт ачаалал (K ≤ 1.8, θh ≤ 140 °C) даах ёстой.</p>" +
      "<p><b>IEC 60076-7 дулааны загвар</b> (ONAN түгээх): dθ<sub>o</sub>/dt = [((1 + K²R)/(1 + R))<sup>x</sup>·Δθ<sub>or</sub> − (θ<sub>o</sub> − θ<sub>a</sub>)]/(k<sub>11</sub>τ<sub>o</sub>); Δθ<sub>h</sub> = Δθ<sub>h1</sub> − Δθ<sub>h2</sub>, dΔθ<sub>h1</sub>/dt = [k<sub>21</sub>·H·g<sub>r</sub>·K<sup>y</sup> − Δθ<sub>h1</sub>]/(k<sub>22</sub>τ<sub>w</sub>); θ<sub>h</sub> = θ<sub>o</sub> + Δθ<sub>h</sub>. x = 0.8, y = 1.6, τ<sub>o</sub> = 180 мин, τ<sub>w</sub> = 4 мин, Δθ<sub>or</sub> = 55 K, H·g<sub>r</sub> = 23 K (θ<sub>a</sub> = 20 °C, K = 1 үед θ<sub>h</sub> = 98 °C).</p>" +
      "<p><b>Хуучрал</b> (дулаанаар сайжруулаагүй цаас): V = 2<sup>(θ<sub>h</sub> − 98)/6</sup> — 6 K тутамд хоёр дахин; хоногийн алдагдсан амьдрал L = ∫V dt. Хязгаар: мөчлөгт θ<sub>h</sub> ≤ 120 °C, θ<sub>o</sub> ≤ 105 °C, K ≤ 1.5; урт хугацааны ослын θ<sub>h</sub> ≤ 140 °C, θ<sub>o</sub> ≤ 115 °C, K ≤ 1.8.</p>" +
      "<p><b>Эдийн засгийн горим</b>: ΔP(S) = n·P<sub>0</sub> + P<sub>k</sub>(S/Sн)²/n; n → n+1 шилжих чадал S<sub>кр</sub> = Sн·√(n(n+1)·P<sub>0</sub>/P<sub>k</sub>). <b>TOC</b> = C<sub>тр</sub> + (P<sub>0</sub>·8760 + P<sub>k</sub>·K²<sub>ср</sub>·T)·c·PVF(r, N).</p>",
    safety: "Хэт ачаалалтай горимд тосны түвшин, даралт, температурыг байнга хянана; θh > 140 °C үед тосонд хийн бөмбөлөг үүсч тусгаарлага цохигдох эрсдэлтэй. Трансформаторын өрөөнд орохын өмнө хүчдэлгүй болгож газардуулна.",
    steps: ["Ачааллын график, тооцооны ачаалал (10 жилийн өсөлттэй)-ыг тодорхойлно", "Найдвартай байдлын ангилал, трансформаторын тоог сонгоно", "Нэрлэсэн чадлыг сонгож β, θh, хуучралыг үнэлж бүртгэнэ", "24 цагийн дулааны симуляц хийж OTI/WTI-г ажиглана", "n−1 ослын хэт ачааллыг шалгана", "Хувилбаруудыг TOC-оор харьцуулж оновчтойг сонгоно", "Эдийн засгийн горимын шилжих чадлыг тодорхойлно"],
    params: [
      { k: "prof", n: "Ачааллын график", opts: Object.entries(PRN), v: "mix" },
      { k: "pmax", n: "Одоогийн Pmax", u: "кВт", min: 150, max: 4000, step: 50, v: 1100 },
      { k: "grow", n: "Ачааллын өсөлт", u: "%/жил", min: 0, max: 6, step: 0.5, v: 2 },
      { k: "cos", n: "cos φ", min: 0.8, max: 0.98, step: 0.01, v: 0.92 },
      { k: "cat", n: "Найдвартай байдлын ангилал", opts: [["1", "I (эмнэлэг, n−1 заавал)"], ["2", "II (орон сууц, n−1)"], ["3", "III (жижиг хэрэглэгч)"]], v: "2" },
      { k: "n", n: "Трансформаторын тоо", opts: [["1", "1"], ["2", "2"]], v: "2" },
      { k: "S", n: "Нэрлэсэн чадал Sн", opts: TR10.map((t) => [String(t.S), `${t.S} кВА (P0 ${t.P0}, Pk ${t.Pk} кВт)`]), v: "1000" },
      { k: "ta", n: "Орчны температур θa", u: "°C", min: -35, max: 40, step: 1, v: -10 },
    ],
    actions: [{ k: "sim", n: "24 цагийн дулааны симуляц", icon: "play", pri: true }, { k: "n1", n: "n−1: нэг трансформатор тасрах", icon: "zap" }, { k: "rec", n: "Хувилбар бүртгэх", icon: "rec" }, { k: "opt", n: "Оновчтой сонголт (TOC)", icon: "check" }, { k: "econ", n: "Эдийн засгийн горим", icon: "board" }],
    chart: { x: "Цаг", y: "θ, °C", type: "line", series: [{ n: "θh", c: "#e11d48" }, { n: "θo", c: "#f59e0b" }, { n: "θa", c: "#0891b2" }] },
    cols: ["n×Sн, кВА", "β", "θh max, °C", "V, өдөр/хоног", "n−1 θh, °C", "ΔW, МВт·ц/жил", "TOC, сая ₮", "Дүгнэлт"],
    view: { pos: [0, 6.8, 13.4], target: [0, 1.6, -0.3] },
    reset() { sim = null; simT = -1; emg = false; opt = null; X.plotClear(); X.result(null); evaluate(false); setChart(false); X.step(0); },
    onParam(k) { if (simT >= 0) { simT = -1; emg = false; } evaluate(false); if (econ && k !== "S") setChart(false); else if (econ) setChart(true); else chart(); if (k === "n" || k === "cat") X.step(1); },
    onAction(k, down) {
      if (down === false) return;
      if (k === "sim" || k === "n1") {
        if (k === "n1" && +X.p.n < 2) { X.note(X.p.cat === "3" ? "Нэг трансформатортой: тасрахад хэрэглэгч бүрэн тасарна (III ангилалд 24 цаг хүртэл зөвшөөрнө)" : "I–II ангилалд нэг трансформатор хангалтгүй — n = 2 болго", true); return; }
        emg = k === "n1"; evaluate(false); sim = emg ? cur.em : cur.nrm; simT = 0; if (econ) setChart(false); X.plotClear(); X.step(emg ? 4 : 3); X.note(emg ? "T2 тасарлаа: T1 бүх ачааллыг авна (урт хугацааны ослын хэт ачаалал)" : "Хоногийн дулааны симуляц эхэллээ");
      } else if (k === "rec") evaluate(true);
      else if (k === "opt") { if (econ) setChart(false); optimize(); }
      else if (k === "econ") { const Scr = setChart(!econ); if (econ) { X.step(6); const t = trOf(+X.p.S); X.result(`<b>Эдийн засгийн горим</b> (2 × ${t.S} кВА): S &lt; S<sub>кр</sub> = Sн·√(2P<sub>0</sub>/P<sub>k</sub>) = <b>${nf(Scr, 0)} кВА</b> үед нэг трансформатор, түүнээс их үед хоёуланг нь ажиллуулбал алдагдал бага. Шөнийн бага ачаалалд нэгийг нь салгаж ХЯ-ын алдагдал ${nf(t.P0, 2)} кВт хэмнэнэ (найдвартай байдлын шаардлага зөвшөөрвөл).`); } }
      dirty = true;
    },
    tick(dt) {
      if (simT >= 0) { const a = Math.floor(simT / 24 * sim.out.length); simT += dt * 2; const b = Math.min(sim.out.length, Math.floor(simT / 24 * sim.out.length));
        for (let i = a; i < b; i += 2) { const p = sim.out[i]; X.plot(0, +p.h.toFixed(2), +p.hs.toFixed(1)); X.plot(1, +p.h.toFixed(2), +p.th.toFixed(1)); X.plot(2, +p.h.toFixed(2), +p.ta.toFixed(1)); }
        dirty = true;
        if (simT >= 24) { simT = -1; const s = sim, lim = emg ? LIM.em : LIM.cyc, ok = s.hmax <= lim.h && s.omax <= lim.o && s.kmax <= lim.K;
          X.row([`${emg ? +X.p.n - 1 : X.p.n}×${X.p.S}${emg ? " (n−1)" : ""}`, nf(s.kmax, 2), nf(s.hmax, 1), nf(s.V, 2), "—", "—", "—", ok ? "✓" : "✗ хэтэрсэн"]);
          X.note(`${emg ? "Ослын" : "Хэвийн"} горим: θh max = ${nf(s.hmax, 1)} °C, θo max = ${nf(s.omax, 1)} °C, K max = ${nf(s.kmax, 2)}, хуучрал ${nf(s.V, 2)} өдөр/хоног`, !ok);
          X.result(`<b>${emg ? "n−1 ослын" : "Хэвийн мөчлөгт"} горим</b>: θ<sub>h</sub> max = ${nf(s.hmax, 1)} °C (хязгаар ${lim.h}), θ<sub>o</sub> max = ${nf(s.omax, 1)} °C (${lim.o}), K max = ${nf(s.kmax, 2)} (${lim.K}). Хуучрал L = ${nf(s.V, 2)} хоног/хоног → ${s.V > 1 ? `амьдрал ${nf(1 / s.V * 100, 0)} % болж богиносно` : "нэрлэсэн амьдралаас удаан хуучирна"}.`); } }
      if (gT(dt) && dirty) { dirty = false; draw3d(); }
    },
    read() {
      const c = cur; if (!c) return [];
      return [["P_тооц (10 жил)", nf(Pdes(), 0), "кВт"], ["Sн × n", `${c.S} кВА × ${c.n}`], ["β (ачааллын коэф.)", nf(c.beta, 2)], ["K max (хэвийн)", nf(c.nrm.kmax, 2)], ["θh max / θo max", `${nf(c.nrm.hmax, 1)} / ${nf(c.nrm.omax, 1)} °C`], ["Хуучрал V", nf(c.nrm.V, 3), "өдөр/хоног"],
        ["n−1: K / θh", c.em ? `${nf(c.em.kmax, 2)} / ${nf(c.em.hmax, 1)} °C` : "—"], ["P0 / Pk", `${c.t.P0} / ${c.t.Pk} кВт`], ["ΔW ХЯ + БЗ", nf((c.W0 + c.Wk) / 1e3, 1), "МВт·ц/жил"], ["TOC", nf(c.toc, 0), "сая ₮"], ["S_кр (1↔2)", nf(c.t.S * Math.sqrt(2 * c.t.P0 / c.t.Pk), 0), "кВА"], ["Дүгнэлт", c.ok ? "тохирно" : c.okN ? "n−1 хангахгүй" : "хэт ачаалал"]];
    },
    busy: () => simT >= 0,
    snap: () => ({ econ }),
    load(s) { if (!s) return; evaluate(false); setChart(!!s.econ); dirty = true; },
  };
  shadow(X.g);
  return I;
};

/* ======================= load — цахилгаан ачааллын тооцоо ======================= */
ME.load = (X) => {
  // СП 256.1325800 (хүснэгт 7.1): орон сууцны хувийн ачаалал p_уд(n), кВт/айл — цахилгаан ба хийн зуухтай
  const PUD = { el: [[1, 10], [5, 10], [6, 5.1], [9, 3.8], [12, 3.2], [15, 2.8], [18, 2.6], [24, 2.2], [40, 1.95], [60, 1.7], [100, 1.5], [200, 1.36], [400, 1.27], [600, 1.23], [1000, 1.19]],
    gas: [[1, 4.5], [5, 4.5], [6, 2.8], [9, 2.3], [12, 2.0], [15, 1.8], [18, 1.65], [24, 1.4], [40, 1.2], [60, 1.05], [100, 0.85], [200, 0.77], [400, 0.71], [600, 0.69], [1000, 0.67]] };
  // цехийн хөдөлгүүр: [нэр, Pн кВт, тоо, Kи (ашиглалт), K_c (шаардлага), cos φ]
  const MOT = [["Токарийн машин", 11, 6, 0.14, 0.2, 0.5], ["Фрезийн машин", 7.5, 4, 0.14, 0.2, 0.5], ["Компрессор", 45, 2, 0.75, 0.8, 0.8], ["Агааржуулалтын сэнс", 15, 4, 0.65, 0.7, 0.8], ["Насос", 30, 2, 0.7, 0.75, 0.85],
    ["Гагнуурын төхөөрөмж", 20, 3, 0.3, 0.35, 0.45], ["Кран-балк (ПВ 40 %)", 16, 2, 0.1, 0.2, 0.5], ["Халаах зуух", 60, 1, 0.8, 0.8, 0.95]];
  const KNZ = { res: { com: 0.6, ind: 0.5, ev: 0.9 }, com: { res: 0.4, ind: 0.8, ev: 0.5 }, ind: { res: 0.4, com: 0.7, ev: 0.5 }, ev: { res: 0.9, com: 0.5, ind: 0.5 } }; // нэгэн зэрэг ажиллах коэф. (хамгийн их бүлэгт хамааруулан)
  const EVP = [0.30, 0.25, 0.2, 0.15, 0.12, 0.12, 0.15, 0.25, 0.3, 0.3, 0.32, 0.35, 0.38, 0.35, 0.33, 0.35, 0.45, 0.7, 0.9, 1.0, 0.95, 0.8, 0.6, 0.4];
  const GN = { res: "Орон сууц", com: "Үйлчилгээ", ind: "Цех (хөдөлгүүр)", ev: "EV цэнэглэгч" }, GC = { res: "#2563eb", com: "#16a34a", ind: "#f59e0b", ev: "#7c3aed" };
  const R = rng(4404);
  let calc = null, meas = null, view = "day", clock = 19, dirty = true, gT = gate(5), run = false;
  function groups() {
    const n = +X.p.apts, pud = ltab(PUD[X.p.stove] || PUD.el, Math.max(1, n)), Pkv = pud * n, nl = Math.ceil(n / 40), Pl = nl * 7 * itab([[1, 1], [2, 0.9], [4, 0.8], [6, 0.7], [10, 0.6], [20, 0.5]], nl);
    const res = { k: "res", P: Pkv + 0.9 * Pl, Q: Pkv * (X.p.stove === "el" ? 0.2 : 0.29) + 0.9 * Pl * 1.17, Pi: n * (X.p.stove === "el" ? 8.5 + 3 : 4 + 3), note: `p_уд(${n}) = ${nf(pud, 2)} кВт/айл, лифт ${nl}×7 кВт` };
    const A = +X.p.area, com = { k: "com", P: 0.12 * A, Q: 0.12 * A * 0.484, Pi: 0.2 * A, note: `${A} м² × 0.12 кВт/м²` };
    const sc = +X.p.shop, ms = MOT.map((m) => ({ n: m[0], Pn: m[1], c: m[2] * sc, Ku: m[3], Kc: m[4], tg: Math.tan(Math.acos(m[5])) })).filter((m) => m.c > 0);
    const Pinst = sum(ms.map((m) => m.Pn * m.c)), P2 = sum(ms.map((m) => m.Pn * m.Pn * m.c)), ne = P2 > 0 ? Pinst * Pinst / P2 : 0, Pav = sum(ms.map((m) => m.Ku * m.Pn * m.c)), Qav = sum(ms.map((m) => m.Ku * m.Pn * m.c * m.tg));
    const Ku = Pinst ? Pav / Pinst : 0, Km = ne >= 1 && Ku > 0 ? 1 + 1.5 * Math.sqrt((1 - Ku) / (ne * Ku)) : 1;
    const Pkd = sum(ms.map((m) => m.Kc * m.Pn * m.c)), Qkd = sum(ms.map((m) => m.Kc * m.Pn * m.c * m.tg));
    const km = X.p.method === "kd" ? { P: Pkd, Q: Qkd } : { P: Km * Pav, Q: (ne <= 10 ? 1.1 : 1) * Qav };
    const ind = { k: "ind", P: km.P, Q: km.Q, Pi: Pinst, ne, Ku, Km, Pav, Pkd, Pkm: Km * Pav, note: X.p.method === "kd" ? `ΣK_c·Pн = ${nf(Pkd, 0)} кВт` : `n_э = ${nf(ne, 1)}, K_и = ${nf(Ku, 2)}, K_м = ${nf(Km, 2)}` };
    const ne2 = +X.p.ev, kev = ne2 ? clamp(0.25 + 0.75 / Math.sqrt(ne2), 0.25, 1) : 0, ev = { k: "ev", P: ne2 * 22 * kev, Q: ne2 * 22 * kev * 0.1, Pi: ne2 * 22, note: `${ne2}×22 кВт, K_нэг = ${nf(kev, 2)}` };
    return [res, com, ind, ev];
  }
  function compute() {
    const G = groups(), mx = G.reduce((a, g) => (g.P > a.P ? g : a)), sea = X.p.season === "s" ? 0.7 : 1;
    let P = 0, Q = 0; G.forEach((g) => { g.ko = g === mx ? 1 : KNZ[mx.k][g.k]; P += g.P * g.ko; Q += g.Q * g.ko; });
    const S = Math.hypot(P, Q), U = +X.p.U, I = S / (SQ3 * U);
    const PR = { res: PROF.res, com: PROF.com, ind: PROF.ind, ev: EVP }, day = [];
    for (let h = 0; h < 24; h += 0.5) { const v = {}; let s = 0; G.forEach((g) => { v[g.k] = g.P * profAt(PR[g.k], h) * (g.k === "res" ? sea : 1); s += v[g.k]; }); v.tot = s; v.h = h; day.push(v); }
    const Pg = Math.max(...day.map((d) => d.tot)), Pav = sum(day.map((d) => d.tot)) / day.length, kz = Pav / Pg, kf = Math.sqrt(sum(day.map((d) => d.tot * d.tot)) / day.length) / Pav;
    const Tmax = 8760 * kz * (X.p.season === "s" ? 0.95 : 0.78), Pi = sum(G.map((g) => g.Pi));
    calc = { G, mx, P, Q, S, I, day, Pg, Pav, kz, kf, Tmax, W: Pg * Tmax, Pi, Kc: P / Pi, cos: P / S }; dirty = true; return calc;
  }
  function plot() {
    if (!calc) return;
    if (view === "day") { X.plotSet(0, calc.day.map((d) => [d.h, +d.tot.toFixed(1)])); ["res", "com", "ind", "ev"].forEach((k, i) => X.plotSet(i + 1, calc.day.map((d) => [d.h, +d[k].toFixed(1)]))); X.plotSet(5, meas ? meas.pts : []); }
    else { // жилийн ачааллын үргэлжлэх муруй (эрэмбэлсэн)
      const vals = []; for (let d = 0; d < 365; d++) { const s = 0.78 + 0.22 * Math.cos((d - 15) / 365 * TAU); calc.day.forEach((v) => vals.push(v.tot * s * (0.95 + 0.1 * ((d * 7 + v.h * 3) % 11) / 11))); }
      vals.sort((a, b) => b - a); const pts = []; for (let i = 0; i < vals.length; i += 240) pts.push([i / 2, +vals[i].toFixed(1)]); pts.push([8760, +vals[vals.length - 1].toFixed(1)]);
      const W = sum(vals) / 2, T = W / vals[0]; X.plotSet(0, pts); X.plotSet(1, [[0, vals[0]], [T, vals[0]]]); for (let i = 2; i < 6; i++) X.plotSet(i, []); calc.Ty = T; calc.Wy = W; }
  }
  function setView(v) {
    view = v;
    if (v === "day") X.chartCfg({ x: "Цаг", y: "P, кВт", type: "line", xr: [0, 24], series: [{ n: "Нийт", c: "#0f172a" }, { n: "Орон сууц", c: GC.res }, { n: "Үйлчилгээ", c: GC.com }, { n: "Цех", c: GC.ind }, { n: "EV", c: GC.ev }, { n: "Хэмжсэн", c: "#e11d48" }], lines: calc ? [{ y: calc.P, n: "P_тооц", c: "#e11d48" }] : [] });
    else X.chartCfg({ x: "Жилийн цаг, ц", y: "P, кВт", type: "line", xr: [0, 8760], series: [{ n: "Үргэлжлэх муруй", c: "#2563eb" }, { n: "Tmax тэгш өнцөгт", c: "#e11d48" }, { n: "" }, { n: "" }, { n: "" }, { n: "" }], lines: [] });
    plot();
  }
  function record() {
    const c = compute(); setView("day");
    c.G.forEach((g) => { if (g.P > 0) X.row([GN[g.k], nf(g.Pi, 0), nf(g.P, 1), nf(g.Q, 1), nf(g.ko, 2), nf(g.P * g.ko, 1), g.note]); });
    X.row(["НИЙТ", nf(c.Pi, 0), nf(c.P, 1), nf(c.Q, 1), "—", `S = ${nf(c.S, 0)} кВА`, `I = ${nf(c.I, 1)} А (${X.p.U} кВ), cos φ = ${nf(c.cos, 3)}`]);
    X.step(1); X.step(2); X.step(3);
    X.result(`<b>Тооцооны ачаалал</b> (хамгийн их бүлэг — ${GN[c.mx.k]}): P<sub>р</sub> = ${nf(c.P, 0)} кВт, Q<sub>р</sub> = ${nf(c.Q, 0)} квар, S<sub>р</sub> = ${nf(c.S, 0)} кВА, I<sub>р</sub> = ${nf(c.I, 1)} А. Суурилагдсан ${nf(c.Pi, 0)} кВт-тай харьцуулахад нэгдсэн шаардлагын коэф. ${nf(c.Kc, 2)}.` +
      ` График: P<sub>max</sub> = ${nf(c.Pg, 0)} кВт (тооцооноос ${nf((c.Pg / c.P - 1) * 100, 1)} %), k<sub>з</sub> = ${nf(c.kz, 2)}, k<sub>ф</sub> = ${nf(c.kf, 3)}, T<sub>max</sub> ≈ ${nf(c.Tmax, 0)} ц. Трансформатор (II ангилал, β = 0.7): 2 × ${TR10.find((t) => 2 * t.S * 0.7 >= c.S)?.S || ">2500"} кВА.`);
  }
  function measure() {
    const c = compute(), f = 0.8 + 0.08 * R(); meas = { pts: [], f }; let mx = 0;
    c.day.forEach((d) => { const v = d.tot * f * (1 + 0.06 * R.g()); meas.pts.push([d.h, +v.toFixed(1)]); mx = Math.max(mx, v); }); meas.Pmax = mx;
    const av = sum(meas.pts.map((p) => p[1])) / meas.pts.length; setView("day"); X.step(4);
    X.row(["Хэмжилт (AMI)", "—", nf(mx, 1), "—", "—", `k_з = ${nf(av / mx, 2)}`, `тооцоо/хэмжилт = ${nf(c.P / mx, 2)}`]);
    X.note(`Ухаалаг тоолуурын 30 минутын өгөгдөл: P_max = ${nf(mx, 0)} кВт — тооцооны ${nf(mx / c.P * 100, 0)} %`);
  }
  function compare() {
    const g = groups()[2]; if (!g.Pi) { X.note("Цехийн хэмжээ 0 — хөдөлгүүргүй", true); return; }
    X.row(["Цех: K_c арга", nf(g.Pi, 0), nf(g.Pkd, 1), "—", "—", "—", "ΣK_c·Pн"]); X.row(["Цех: K_и·K_м арга", nf(g.Pi, 0), nf(g.Pkm, 1), "—", "—", "—", `n_э = ${nf(g.ne, 1)}, K_и = ${nf(g.Ku, 2)}, K_м = ${nf(g.Km, 2)}, P_ср = ${nf(g.Pav, 1)}`]);
    X.step(5); X.result(`<b>Аргын харьцуулалт (цех):</b> шаардлагын коэф. аргаар ${nf(g.Pkd, 0)} кВт, ашиглалтын ба максимумын коэф. (эрэмбэлсэн диаграм) аргаар ${nf(g.Pkm, 0)} кВт. Хөдөлгүүрийн тоо бага, чадал нь их ялгаатай (n<sub>э</sub> = ${nf(g.ne, 1)}) үед K<sub>м</sub> өсөж, K<sub>c</sub> арга дутуу үнэлэх эрсдэлтэй; олон жижиг хөдөлгүүртэй үед хоёр арга ойртоно.`);
  }

  /* ---- 3D: хорооллын блок ---- */
  const gr = X.box(15.6, 0.06, 6.8, "#64748b", { r: 0.95 }); X.add(gr, 0, 0, 0.1);
  const BLD = [[-6.2, -1.6], [-4.4, -1.6], [-2.6, -1.6], [-6.2, 1.0], [-4.4, 1.0], [-2.6, 1.0]].map(([x, z]) => { const b = building(X, 1.3, 2.6, 1.0, "#cbd5e1"); X.add(b.g, x, 0.06, z); X.tag(b.g, "Орон сууцны байшин (≈ 100 айл), цонхны гэрэл — хоногийн график"); return b; });
  const shop = building(X, 2.6, 1.3, 1.6, "#a7f3d0"); X.add(shop.g, 0.6, 0.06, -1.6); X.tag(shop.g, "Худалдаа, үйлчилгээний төв (0.12 кВт/м²)");
  const ws = new T.Group(); X.add(ws, 0.6, 0.06, 1.4); ws.add(X.box(2.8, 1.2, 1.8, "#d6d3d1")); const rf = X.box(3.0, 0.08, 2.0, "#78716c"); rf.position.y = 1.2; ws.add(rf);
  const fans = [-0.8, 0.8].map((x) => { const f = new T.Group(); f.position.set(x, 1.34, 0); ws.add(f); f.add(X.cyl(0.25, 0.25, 0.08, "#94a3b8", { open: true })); for (let i = 0; i < 4; i++) { const bl = X.box(0.4, 0.02, 0.08, "#475569"); bl.rotation.y = i * Math.PI / 2; bl.position.y = 0.04; f.add(bl); } return f; });
  const motor = []; for (let i = 0; i < 4; i++) { const m = X.cyl(0.15, 0.15, 0.4, "#2f6f9f", { seg: 14 }); m.rotation.z = Math.PI / 2; m.position.set(-1.0 + i * 0.65, 0.2, 0.95); ws.add(m); motor.push(m); }
  X.tag(ws, "Механикийн цех: токарь, фрез, компрессор, сэнс, насос, гагнуур, кран — K_и·K_м арга");
  const EVs = []; for (let i = 0; i < 10; i++) { const g = new T.Group(); X.add(g, 2.9 + (i % 5) * 0.55, 0.06, i < 5 ? 2.5 : 3.1); g.add(X.box(0.22, 0.7, 0.16, "#e2e8f0")); const l = lamp(X, "#22c55e", 0.04); l.g.position.set(0, 0.55, 0.09); g.add(l.g); EVs.push({ g, l }); }
  X.tag(EVs[0].g, "Цахилгаан машины цэнэглэгч 22 кВт (AC, 3 фаз)");
  const ktp = kiosk(X, { w: 1.4, h: 1.2, d: 1.0 }); X.add(ktp.g, 3.3, 0.06, -1.2); X.tag(ktp.body, "2КТП-10/0.4 кВ, тоолуурын шүүгээ, өгөгдөл цуглуулагч (AMI)");
  [[-6.2, -1.1], [-4.4, -1.1], [-2.6, -1.1], [-6.2, 1.5], [-4.4, 1.5], [-2.6, 1.5], [0.6, -0.8], [0.6, 0.5], [3.5, 2.3]].forEach(([x, z]) => { const r = rod(X, 0.03, "#111827"); seg(r, 3.3, 0.1, -0.7, x, 0.1, z); X.g.add(r); });
  const pls = [[-4.4, -1.1], [0.6, 0.5], [3.5, 2.3]].map(([x, z]) => { const P = pulses(X, [[3.3, 0.16, -0.7], [x, 0.16, z]], 8, 0.05); X.g.add(P.mesh); return P; });
  const bd = board(X, 6.4, 2.9, { px: 1200, y: 1.0 }); X.add(bd.g, 3.5, 0, -2.9, -0.2); X.tag(bd.g, "Тооцооны самбар: бүлгийн ачаалал, нэгэн зэрэг ажиллах коэф., график");
  const lblK = X.label("", [3.3, 1.9, -1.2]);
  function paint(c, W, H) {
    const k = calc; if (!k) return;
    txt(c, `Ачааллын тооцоо · ${fmtH(clock)} · ${X.p.season === "s" ? "зун" : "өвөл"}`, 22, 28, { f: F(26, 800) });
    const S = ["res", "com", "ind", "ev"].map((g) => ({ pts: k.day.map((d) => [d.h, d[g]]), c: GC[g], w: 2.5 })); S.unshift({ pts: k.day.map((d) => [d.h, d.tot]), c: "#0f172a", w: 4, fill: true });
    gplot(c, 10, 46, W * 0.56, H - 52, S, { fs: 18, xr: [0, 24], yr: [0, Math.max(10, k.Pg * 1.15)], xl: "цаг", yl: "P, кВт", lines: [{ y: k.P, n: "P_тооц", c: "#e11d48" }, { x: clock, c: "#64748b" }] });
    const x0 = W * 0.6, x1 = W - 18; let y = 76;
    k.G.forEach((g) => { txt(c, `${GN[g.k]}`, x0, y, { f: F(19, 700), c: GC[g.k] }); txt(c, `${nf(g.P, 0)} × ${nf(g.ko, 2)} = ${nf(g.P * g.ko, 0)} кВт`, x1, y, { f: FM(19), a: "right" }); y += 32; });
    kv(c, x0, x1, y + 8, [["P_р / Q_р", `${nf(k.P, 0)} / ${nf(k.Q, 0)}`], ["S_р", `${nf(k.S, 0)} кВА`], ["I_р", `${nf(k.I, 1)} А`], ["k_з / k_ф", `${nf(k.kz, 2)} / ${nf(k.kf, 3)}`], ["T_max", `${nf(k.Tmax, 0)} ц`], ["P_max график", `${nf(k.Pg, 0)} кВт`]], 19, 31);
  }
  function draw3d() {
    const k = calc; if (!k) return; const nb = clamp(Math.ceil(+X.p.apts / 100), 1, 6), h = clock, sea = X.p.season === "s" ? 0.7 : 1;
    BLD.forEach((b, i) => { b.g.visible = i < nb; b.m.emissiveIntensity = 0.1 + 1.3 * profAt(PROF.res, h) * sea; });
    shop.g.visible = +X.p.area > 0; shop.m.emissiveIntensity = 0.1 + 1.2 * profAt(PROF.com, h); ws.visible = +X.p.shop > 0;
    const ne = Math.min(10, Math.round(+X.p.ev / 4)); EVs.forEach((e, i) => { e.g.visible = i < ne; e.l.set(true, profAt(EVP, h) > (i + 1) / 11 ? "#3b82f6" : "#22c55e"); });
    pls[0].set(true, 0.5 + 2 * profAt(PROF.res, h)); pls[1].set(+X.p.shop > 0, 0.5 + 2 * profAt(PROF.ind, h)); pls[2].set(+X.p.ev > 0, 0.5 + 2 * profAt(EVP, h));
    const cur = k.day[clamp(Math.round(h * 2), 0, 47)]; setL(lblK, `КТП: ${nf(cur.tot, 0)} кВт (${fmtH(h)})`); ktp.lp.set(true, cur.tot > k.P ? "#ef4444" : "#22c55e");
    bd.scr.set((c, W, H) => paint(c, W, H));
  }
  const I = {
    title: "Цахилгаан хангамж: орон сууц, үйлчилгээ, үйлдвэрийн хэрэглэгчийн цахилгаан ачааллын тооцоо — шаардлагын ба нэгэн зэрэг ажиллах коэффициент, Kи·Kм арга, хоногийн график, Tmax",
    goal: "Хорооллын хэрэглэгчдийг <b>ангилал</b>-аар (орон сууц, үйлчилгээ, цех, EV цэнэглэгч) бүлэглэж <b>хувийн ачаалал</b>, <b>шаардлагын коэффициент</b> (K<sub>c</sub>), <b>ашиглалтын ба максимумын коэффициент</b> (K<sub>и</sub>·K<sub>м</sub>, n<sub>э</sub>) аргаар бүлгийн тооцооны ачааллыг, <b>нэгэн зэрэг ажиллах коэффициент</b>-оор нийт P<sub>р</sub>, Q<sub>р</sub>, S<sub>р</sub>, I<sub>р</sub>-ыг тодорхойлох; <b>хоногийн ачааллын график</b> байгуулж ачаалал дүүргэлтийн ба хэлбэрийн коэффициент, <b>T<sub>max</sub></b>-ийг олох; ухаалаг тоолуурын хэмжилттэй харьцуулах.",
    kit: ["Хэрэглэгчдийн жагсаалт (суурилагдсан чадал)", "СП 256 / БНбД-ийн хувийн ачааллын хүснэгт", "Ухаалаг тоолуур (AMI, 30 мин)", "Хоногийн ачааллын бүртгэгч", "Тооцооны хүснэгт"],
    theory: "<p><b>Орон сууц</b>: P<sub>кв</sub> = p<sub>уд</sub>(n)·n — айлын тоо өсөхөд нэгэн зэрэг асах магадлал буурч p<sub>уд</sub> багасна (цахилгаан зуухтай 10 → 1.2 кВт/айл). <b>Шаардлагын коэф.</b>: P<sub>р</sub> = K<sub>c</sub>·P<sub>сууриа</sub>, Q<sub>р</sub> = P<sub>р</sub>·tg φ.</p>" +
      "<p><b>K<sub>и</sub>·K<sub>м</sub> арга</b> (эрэмбэлсэн диаграм): P<sub>ср</sub> = ΣK<sub>и</sub>·P<sub>н</sub>; эффектив тоо n<sub>э</sub> = (ΣP<sub>н</sub>)²/ΣP<sub>н</sub>²; K<sub>и.гр</sub> = P<sub>ср</sub>/ΣP<sub>н</sub>; K<sub>м</sub> ≈ 1 + 1.5·√((1 − K<sub>и</sub>)/(n<sub>э</sub>K<sub>и</sub>)); P<sub>р</sub> = K<sub>м</sub>·P<sub>ср</sub>, Q<sub>р</sub> = 1.1·Q<sub>ср</sub> (n<sub>э</sub> ≤ 10).</p>" +
      "<p><b>Нэгэн зэрэг ажиллах коэф.</b>: P = P<sub>max.гр</sub> + ΣK<sub>нз,i</sub>·P<sub>i</sub> — бүлгүүдийн оргил ачаалал өөр цагт тохионо. S<sub>р</sub> = √(P² + Q²), I<sub>р</sub> = S<sub>р</sub>/(√3·U).</p>" +
      "<p><b>Графикийн үзүүлэлт</b>: ачаалал дүүргэлт k<sub>з</sub> = P<sub>ср</sub>/P<sub>max</sub>, хэлбэрийн k<sub>ф</sub> = P<sub>ск</sub>/P<sub>ср</sub>; T<sub>max</sub> = W<sub>жил</sub>/P<sub>max</sub> (орон сууц 3000–4500 ц, үйлдвэр 4000–6500 ц).</p>",
    safety: "Тоолуурын шүүгээнд хэмжилт хийхдээ гүйдлийн трансформаторын хоёрдогчийг задлахгүй (хэт хүчдэл), диэлектрик бээлий, хамгаалалтын нүдний шил хэрэглэнэ.",
    steps: ["Хэрэглэгчдийг ангилж суурилагдсан чадлыг бүртгэнэ", "Орон сууцны ачааллыг хувийн ачааллаар тооцно", "Цехийн ачааллыг K_c эсвэл K_и·K_м аргаар тооцно", "Нэгэн зэрэг ажиллах коэф.-оор нийт P, Q, S, I-г олно", "Ухаалаг тоолуурын хэмжилттэй харьцуулна", "Хоёр аргыг харьцуулна", "Жилийн үргэлжлэх муруйгаас Tmax-ийг олно"],
    params: [
      { k: "apts", n: "Айлын тоо", min: 10, max: 600, step: 10, v: 300 },
      { k: "stove", n: "Гал зуух", opts: [["el", "Цахилгаан (8.5 кВт)"], ["gas", "Хий"]], v: "el" },
      { k: "area", n: "Үйлчилгээний талбай", u: "м²", min: 0, max: 8000, step: 100, v: 2500 },
      { k: "shop", n: "Цехийн хэмжээ (хөдөлгүүрийн иж бүрдэл)", min: 0, max: 3, step: 1, v: 1 },
      { k: "ev", n: "EV цэнэглэгч (22 кВт)", min: 0, max: 40, step: 1, v: 8 },
      { k: "method", n: "Цехийн арга", opts: [["kd", "Шаардлагын коэф. K_c"], ["kukm", "K_и·K_м (эрэмбэлсэн диаграм)"]], v: "kukm" },
      { k: "season", n: "Улирал", opts: [["w", "Өвөл"], ["s", "Зун"]], v: "w" },
      { k: "U", n: "Хүчдэл (гүйдлийн тооцоо)", opts: [["0.4", "0.4 кВ"], ["10", "10 кВ"]], v: "0.4" },
    ],
    actions: [{ k: "calc", n: "Тооцоо хийх", icon: "check", pri: true }, { k: "day", n: "Хоногийн график (цаг гүйлгэх)", icon: "play" }, { k: "meas", n: "Ухаалаг тоолуурын хэмжилт", icon: "rec" }, { k: "cmp", n: "K_c ↔ K_и·K_м харьцуулах", icon: "shuffle" }, { k: "year", n: "Жилийн муруй → Tmax", icon: "board" }],
    chart: { x: "Цаг", y: "P, кВт", type: "line", series: [{ n: "Нийт" }, { n: "Орон сууц" }, { n: "Үйлчилгээ" }, { n: "Цех" }, { n: "EV" }, { n: "Хэмжсэн" }] },
    cols: ["Бүлэг", "P_сууриа, кВт", "P_р, кВт", "Q_р, квар", "K_нз", "K·P, кВт", "Тайлбар"],
    view: { pos: [-0.2, 7.4, 13.2], target: [-0.2, 1.1, -0.4] },
    reset() { meas = null; run = false; clock = 19; X.plotClear(); X.result(null); compute(); setView("day"); X.step(0); },
    onParam(k) { compute(); if (k !== "season") meas = null; if (view === "day") setView("day"); else plot(); },
    onAction(k, down) {
      if (down === false) return;
      if (k === "calc") record();
      else if (k === "day") { run = !run; X.act("day", { on: run }); if (view !== "day") setView("day"); }
      else if (k === "meas") measure();
      else if (k === "cmp") compare();
      else if (k === "year") { compute(); setView("year"); X.step(6); X.row(["Жилийн муруй", "—", nf(calc.Pg, 0), "—", "—", `W = ${nf(calc.Wy / 1e3, 0)} МВт·ц`, `T_max = ${nf(calc.Ty, 0)} ц`]);
        X.result(`<b>Жилийн ачааллын үргэлжлэх муруй</b>: W<sub>жил</sub> = ${nf(calc.Wy / 1e3, 0)} МВт·ц, P<sub>max</sub> = ${nf(calc.Pg, 0)} кВт → T<sub>max</sub> = W/P<sub>max</sub> = <b>${nf(calc.Ty, 0)} ц</b> (тэгш өнцөгтийн талбай = муруйн доорх талбай). Алдагдлын хугацаа τ = (0.124 + T<sub>max</sub>/10⁴)²·8760 = ${nf((0.124 + calc.Ty / 1e4) ** 2 * 8760, 0)} ц.`); }
      dirty = true;
    },
    tick(dt) {
      if (run) { clock = (clock + dt * 1.5) % 24; dirty = true; }
      fans.forEach((f) => (f.rotation.y += dt * 12 * (+X.p.shop > 0 ? profAt(PROF.ind, clock) : 0)));
      pls.forEach((p) => p.tick(dt));
      if (gT(dt) && dirty) { dirty = false; draw3d(); }
    },
    read() {
      const k = calc; if (!k) return [];
      const g = k.G;
      return [["Орон сууц P", nf(g[0].P, 1), "кВт"], ["Үйлчилгээ P", nf(g[1].P, 1), "кВт"], ["Цех P", nf(g[2].P, 1), "кВт"], ["EV P", nf(g[3].P, 1), "кВт"], ["Цех n_э / K_и / K_м", g[2].Pi ? `${nf(g[2].ne, 1)} / ${nf(g[2].Ku, 2)} / ${nf(g[2].Km, 2)}` : "—"],
        ["P_р / Q_р", `${nf(k.P, 0)} кВт / ${nf(k.Q, 0)} квар`], ["S_р", nf(k.S, 0), "кВА"], ["I_р", nf(k.I, 1), "А"], ["cos φ", nf(k.cos, 3)], ["k_з / k_ф", `${nf(k.kz, 2)} / ${nf(k.kf, 3)}`], ["T_max", nf(k.Tmax, 0), "ц"], ["Хэмжсэн P_max", meas ? nf(meas.Pmax, 0) : "—", meas ? "кВт" : ""]];
    },
    busy: () => run,
    snap: () => ({ meas, view, clock }),
    load(s) { if (!s) return; meas = s.meas && Array.isArray(s.meas.pts) ? s.meas : null; clock = +s.clock || 19; compute(); setView(s.view === "year" ? "year" : "day"); },
  };
  shadow(X.g);
  return I;
};

/* ======================= sc — богино залгааны тооцоо IEC 60909 ======================= */
ME.sc = (X) => {
  const T1 = { S: 25, U1: 115, U2: 10.5, uk: 10.5, Pk: 120 }, T2 = { S: 1.0, U1: 10, U2: 0.4, uk: 5.5, Pk: 10.8 };
  const LOC = { K1: { n: "K1 — 10 кВ-ын шин (ДС)", U: 10, lv: false }, K2: { n: "K2 — 10 кВ кабелийн төгсгөл (ТП-ийн оролт)", U: 10, lv: false }, K3: { n: "K3 — 0.4 кВ-ын шин (ТП)", U: 0.4, lv: true }, K4: { n: "K4 — 0.4 кВ кабелийн төгсгөл (самбар)", U: 0.4, lv: true } };
  const EQ = { K1: { cb: "VD4 вакуум таслуур 10 кВ", Icn: 20, Icm: 50, cab: null }, K2: { cb: "RMU ачааллын салгуур + гал хамгаалагч", Icn: 20, Icm: 50, cab: { n: "АПвПу 3×240 (10 кВ)", S: 240, k: 94 } }, K3: { cb: "ACB 1600 А (0.4 кВ)", Icn: 50, Icm: 105, cab: null }, K4: { cb: "MCCB 250 А (0.4 кВ)", Icn: 36, Icm: 75, cab: { n: "АВБбШв 4×185 (0.4 кВ)", S: 185, k: 76 } } };
  const a = C(-0.5, SQ3 / 2), a2 = C(-0.5, -SQ3 / 2);
  let par = false, res = null, wave = null, wT = -1, fx = 0, dirty = true, gT = gate(5);
  // IEC 60909 импеданс (Ом, гэмтлийн цэгийн хүчдэлийн түвшинд), mx — c_max (true) / c_min
  function imp(loc, mx) {
    const L = LOC[loc], U = L.U, cQ = 1.1, Skq = +X.p.skq, th = mx ? 20 : 80, kt = 1 + 0.004 * (th - 20);
    const k2 = L.lv ? (T2.U2 / T2.U1) ** 2 : 1; // 10 кВ → 0.4 кВ (T2-ийн нэрлэсэн харьцаа t_r)
    const ZQ = cQ * 110 ** 2 / Skq, XQ = 0.995 * ZQ, zQt = csc(C(0.1 * XQ, XQ), (T1.U2 / T1.U1) ** 2 * k2); // 115/10.5 ба 10/0.4 харьцаагаар шилжүүлнэ
    const zt = (t) => { const Ur = t.U2, Z = t.uk / 100 * Ur ** 2 / t.S, Rr = t.Pk / 1e3 * Ur ** 2 / t.S ** 2, Xx = Math.sqrt(Math.max(0, Z * Z - Rr * Rr)), KT = 0.95 * 1.1 / (1 + 0.6 * Xx / (Ur ** 2 / t.S)); return csc(C(Rr, Xx), KT); };
    let zT1 = csc(zt(T1), k2); if (par) zT1 = csc(zT1, 0.5);
    const zC10 = csc(C(0.125 * kt * +X.p.L10, 0.10 * +X.p.L10), k2), zT2 = zt(T2), zC04 = C(0.164 * kt * +X.p.L04 / 1000, 0.06 * +X.p.L04 / 1000);
    const parts = [["Систем Q", zQt], [par ? "T1 ∥ T1′" : "T1 (K_T)", zT1]];
    if (loc !== "K1") parts.push(["Кабель 10 кВ", zC10]); if (L.lv) parts.push(["T2 (K_T)", zT2]); if (loc === "K4") parts.push(["Кабель 0.4 кВ", zC04]);
    const Z1 = parts.reduce((s, p) => cadd(s, p[1]), C(0)); let Z0 = null;
    if (L.lv) { Z0 = csc(C(zT2[0], zT2[1] * 0.95), 1); if (loc === "K4") Z0 = cadd(Z0, csc(zC04, 4)); }
    return { Z1, Z0, parts, U, c: L.lv ? (mx ? 1.05 : 0.95) : (mx ? 1.1 : 1.0) };
  }
  function calc(mx = true) {
    const loc = X.p.loc, z = imp(loc, mx), U = z.U, c = z.c, E = c * U / SQ3, R = z.Z1[0], Xx = z.Z1[1], RX = R / Xx;
    const Ik3 = E / cabs(z.Z1), Ik2 = c * U / cabs(csc(z.Z1, 2)), kap = 1.02 + 0.98 * Math.exp(-3 * RX), tk = +X.p.tk;
    const lnk = Math.log(Math.max(1e-6, kap - 1)), m = lnk < 0 ? (Math.exp(4 * 50 * tk * lnk) - 1) / (2 * 50 * tk * lnk) : 0;
    let Ik1 = 0, Z0 = z.Z0, neuT = "";
    if (LOC[loc].lv) Ik1 = 3 * E / cabs(cadd(csc(z.Z1, 2), Z0));
    else { const Ic = 2.2 * (20 + +X.p.L10); // 10 кВ сүлжээний нийт кабель ≈ 20 км + энэ фидер (2.2 А/км)
      if (X.p.neu === "iso") { Ik1 = Ic / 1e3; neuT = `тусгаарлагдсан: I_C = ${nf(Ic, 0)} А`; Z0 = C(0, -3 * E * 1e3 / Ic); }
      else if (X.p.neu === "coil") { const Ir = Math.hypot(0.05, 0.03) * Ic; Ik1 = Ir / 1e3; neuT = `Петерсений ороомог: үлдэгдэл ≈ ${nf(Ir, 1)} А`; Z0 = C(3 * E * 1e3 / Ir * 0.5, 3 * E * 1e3 / Ir * 0.86); }
      else { Z0 = C(3 * 14.4, 1.5); Ik1 = 3 * E / cabs(cadd(csc(z.Z1, 2), Z0)); neuT = "резистор R_N = 14.4 Ом (≈ 400 А)"; } }
    const type = X.p.type, Ik = type === "3" ? Ik3 : type === "2" ? Ik2 : Ik1;
    // симметр бүрдүүлэгч ба фазын гүйдэл
    let I1 = C(0), I2 = C(0), I0 = C(0); const e = C(E);
    if (type === "3") I1 = cdiv(e, z.Z1); else if (type === "2") { I1 = cdiv(e, csc(z.Z1, 2)); I2 = csc(I1, -1); } else { I1 = I2 = I0 = cdiv(e, cadd(csc(z.Z1, 2), Z0)); }
    const Ia = cadd(cadd(I0, I1), I2), Ib = cadd(cadd(I0, cmul(a2, I1)), cmul(a, I2)), Ic2 = cadd(cadd(I0, cmul(a, I1)), cmul(a2, I2));
    const V1 = csub(e, cmul(z.Z1, I1)), V2 = csc(cmul(z.Z1, I2), -1), V0 = csc(cmul(Z0 || C(0), I0), -1);
    const Va = cadd(cadd(V0, V1), V2), Vb = cadd(cadd(V0, cmul(a2, V1)), cmul(a, V2)), Vc = cadd(cadd(V0, cmul(a, V1)), cmul(a2, V2));
    const ip = kap * Math.SQRT2 * Ik3, Ith = Ik3 * Math.sqrt(m + 1);
    return { z, E, c, RX, Ik3, Ik2, Ik1, Ik, kap, ip, Ith, m, tk, I1, I2, I0, I: [Ia, Ib, Ic2], V: [Va, Vb, Vc], neuT, mx, Z0, U, type };
  }
  function checks(r) {
    const q = EQ[X.p.loc], Imax = Math.max(r.Ik3, r.Ik1), cb = Imax <= q.Icn && r.ip <= q.Icm, cab = q.cab ? { Smin: r.Ith * 1e3 * Math.sqrt(r.tk) / q.cab.k } : null;
    return { q, cb, cab, cabOk: !cab || cab.Smin <= q.cab.S };
  }
  function record(mx) {
    res = calc(mx); dirty = true; const r = res, ch = checks(r), L = LOC[X.p.loc];
    X.row([X.p.loc + (mx ? " max" : " min"), nf(r.c, 2), `${nf(r.z.Z1[0] * (L.lv ? 1e3 : 1), 3)} + j${nf(r.z.Z1[1] * (L.lv ? 1e3 : 1), 3)} ${L.lv ? "мОм" : "Ом"}`, nf(r.Ik3, 3), nf(r.Ik2, 3), nf(r.Ik1, 3), nf(r.kap, 3), nf(r.ip, 2), nf(r.Ith, 2)]);
    X.step(mx ? 1 : 4); if (X.p.type === "1") X.step(3);
    X.result(`<b>${L.n}</b>, c<sub>${mx ? "max" : "min"}</sub> = ${r.c}: Z<sub>k</sub> = ${nf(r.z.Z1[0] * (L.lv ? 1e3 : 1), 3)} + j${nf(r.z.Z1[1] * (L.lv ? 1e3 : 1), 3)} ${L.lv ? "мОм" : "Ом"}, R/X = ${nf(r.RX, 3)} → κ = ${nf(r.kap, 3)}.<br>` +
      `I"<sub>k3</sub> = <b>${nf(r.Ik3, 3)} кА</b>, I"<sub>k2</sub> = ${nf(r.Ik2, 3)} кА (= √3/2·I"<sub>k3</sub>), I"<sub>k1</sub> = ${L.lv ? `<b>${nf(r.Ik1, 3)} кА</b>` : `${nf(r.Ik1 * 1e3, 1)} А (${r.neuT})`}; i<sub>p</sub> = κ√2·I"<sub>k</sub> = ${nf(r.ip, 2)} кА; I<sub>th</sub> (T<sub>k</sub> = ${r.tk} с, m = ${nf(r.m, 3)}) = ${nf(r.Ith, 2)} кА.` +
      (L.lv && !mx ? `<br>TN-ийн автомат салгалт: I"<sub>k1,min</sub> = ${nf(r.Ik1 * 1e3, 0)} А ${r.Ik1 * 1e3 >= 2500 ? "≥" : "<"} 2500 А (MCCB 250 А-ийн соронзон салгагч 10·Iн) — ${r.Ik1 * 1e3 >= 2500 ? "хангана" : "<b>хангахгүй — кабелийн огтлол/урт өөрчлөх</b>"}.` : ""));
  }
  function verify() {
    if (!res || !res.mx) record(true); const r = res, ch = checks(r);
    X.row([`${X.p.loc} шалгалт`, "—", ch.q.cb, `${nf(Math.max(r.Ik3, r.Ik1), 2)} ≤ ${ch.q.Icn}`, `${nf(r.ip, 1)} ≤ ${ch.q.Icm}`, ch.cb ? "✓" : "✗", "—", ch.cab ? `S_min ${nf(ch.cab.Smin, 0)} мм²` : "—", ch.cabOk ? "✓" : "✗"]);
    X.step(5); X.note(ch.cb && ch.cabOk ? "Таслах чадвар ба дулааны тэсвэр хангагдана" : "Тоног төхөөрөмж богино залгааны гүйдлийг тэсвэрлэхгүй!", !(ch.cb && ch.cabOk));
    X.result(`<b>Шалгалт (${LOC[X.p.loc].n}):</b> ${ch.q.cb}: таслах чадвар I<sub>cn</sub> = ${ch.q.Icn} кА ${Math.max(r.Ik3, r.Ik1) <= ch.q.Icn ? "≥" : "<"} I"<sub>k</sub> = ${nf(Math.max(r.Ik3, r.Ik1), 2)} кА; залгах (динамик) чадвар I<sub>cm</sub> = ${ch.q.Icm} кА ${r.ip <= ch.q.Icm ? "≥" : "<"} i<sub>p</sub> = ${nf(r.ip, 2)} кА → ${ch.cb ? "<b>тохирно</b>" : "<b>тохирохгүй</b>"}.` +
      (ch.cab ? ` Кабель ${ch.q.cab.n}: S<sub>min</sub> = I<sub>th</sub>·√T<sub>k</sub>/k = ${nf(r.Ith * 1e3, 0)}·√${r.tk}/${ch.q.cab.k} = <b>${nf(ch.cab.Smin, 0)} мм²</b> ${ch.cabOk ? "≤" : ">"} ${ch.q.cab.S} мм² → ${ch.cabOk ? "дулааны тэсвэртэй" : "<b>хэт халж гэмтэнэ</b> (T<sub>k</sub>-г багасгах эсвэл огтлол өсгөх)"}.` : "") + (par ? " <i>T1 ∥ T1′ зэрэгцээ ажиллагаа нь I\"<sub>k</sub>-г ≈ 2 дахин өсгөнө — секцийг тусад нь ажиллуулах нь БЗ хязгаарлах арга.</i>" : ""));
  }
  function fault() {
    const r = calc(true); res = r; const ph = Math.atan2(r.z.Z1[1], r.z.Z1[0]), al = +X.p.alpha * Math.PI / 180, tau = r.z.Z1[1] / r.z.Z1[0] / W50, pts = [], env = []; let pk = 0;
    for (let t = 0; t <= 0.1; t += 0.0005) { const i = Math.SQRT2 * r.Ik * (Math.sin(W50 * t + al - ph) - Math.sin(al - ph) * Math.exp(-t / tau)); pts.push([+(t * 1e3).toFixed(2), +i.toFixed(4)]); env.push([+(t * 1e3).toFixed(2), +(-Math.SQRT2 * r.Ik * Math.sin(al - ph) * Math.exp(-t / tau)).toFixed(4)]); pk = Math.max(pk, Math.abs(i)); }
    wave = { pts, env, pk, ip: r.kap * Math.SQRT2 * r.Ik }; wT = 0; fx = 1.0;
    X.chartCfg({ lines: [{ y: wave.ip, n: "i_p (κ)", c: "#dc2626" }, { y: -wave.ip, c: "#dc2626" }] });
    X.row([`${X.p.loc} осц.`, `α = ${X.p.alpha}°`, "—", nf(r.Ik, 3), "—", "—", nf(r.kap, 3), `${nf(pk, 2)} (хэмж.)`, "—"]); X.step(2);
    X.note(`Осциллограф: оргил ${nf(pk, 2)} кА, IEC i_p = ${nf(wave.ip, 2)} кА (${nf(pk / wave.ip * 100, 0)} %) — α ≈ ${nf(ph * 180 / Math.PI - 90, 0)}° үед хамгийн их`);
  }

  /* ---- 3D ---- */
  const bed = X.box(15.6, 0.06, 4.6, "#cbd5e1", { r: 0.9 }); X.add(bed, 0, 0, 0.6);
  const tw = new T.Group(); X.add(tw, -7.1, 0, -0.4); [-0.3, 0.3].forEach((x) => { const l = rod(X, 0.04, "#6b7280"); seg(l, x, 0, -0.3, x * 0.3, 3.2, 0); tw.add(l); const l2 = rod(X, 0.04, "#6b7280"); seg(l2, x, 0, 0.3, x * 0.3, 3.2, 0); tw.add(l2); }); const arm = X.box(1.4, 0.06, 0.08, "#6b7280"); arm.position.y = 2.7; tw.add(arm); X.tag(tw, "110 кВ-ын систем (Q): S\"kQ — дээд түвшний сүлжээний богино залгааны чадал");
  const t1 = xfmr(X, { w: 2.0, h: 1.8, d: 1.1, plate: "T1 25 МВА", hvH: 0.8 }); t1.g.scale.setScalar(0.7); X.add(t1.g, -5.4, 0, 0.0); X.tag(t1.tank, "T1: ТДН-25000/110/10.5, u_k = 10.5 %, YNd11, K_T = 0.95·c_max/(1 + 0.6·x_T)");
  const t1b = xfmr(X, { w: 2.0, h: 1.8, d: 1.1, plate: "T1′", hvH: 0.8, c: "#6b7785" }); t1b.g.scale.setScalar(0.55); X.add(t1b.g, -5.4, 0, -2.4); t1b.g.visible = false;
  const kru = cabinet(X, 1.6, 1.8, 0.9, "#e2e8f0", { doors: 2 }); X.add(kru, -2.8, 0, 0.0); X.tag(kru, "КРУ-10 кВ: вакуум таслуур VD4 (I_cn = 20 кА, I_cm = 50 кА) — K1");
  const ktp = kiosk(X, { w: 1.6, h: 1.4, d: 1.1 }); X.add(ktp.g, 1.4, 0, 0.0); X.tag(ktp.body, "ТП 10/0.4 кВ, T2 1000 кВА Dyn11 (u_k = 5.5 %), ACB 1600 А — K2 (оролт), K3 (0.4 кВ шин)");
  const db = cabinet(X, 1.0, 1.6, 0.5, "#cbd5e1"); X.add(db, 5.8, 0, 0.0); X.tag(db, "Хуваарилах самбар 0.4 кВ, MCCB 250 А (I_cu = 36 кА) — K4");
  const c10 = rod(X, 0.05, "#111827"); seg(c10, -2.0, 0.07, 0.6, 0.6, 0.07, 0.6); X.g.add(c10); X.tag(c10, "Кабель АПвПу 3×240 (10 кВ), r = 0.125, x = 0.10 Ом/км");
  const c04 = rod(X, 0.045, "#1f2937"); seg(c04, 2.2, 0.07, 0.6, 5.3, 0.07, 0.6); X.g.add(c04); X.tag(c04, "Кабель АВБбШв 4×185 (0.4 кВ), R0 ≈ 4R1 (тэг дараалал — N утсаар буцах)");
  const KP = { K1: [-2.8, 1.95, 0.0], K2: [0.6, 0.4, 0.6], K3: [1.4, 1.6, 0.0], K4: [5.8, 1.75, 0.0] };
  const bolt = X.sphere(0.22, basic(X, { c: "#fde047", op: 0.9, add: true })); X.g.add(bolt); const ring = X.cyl(0.32, 0.32, 0.03, basic(X, { c: "#f97316", op: 0.8, add: true }), { open: true, seg: 24 }); X.g.add(ring);
  const rec = X.device({ w: 2.2, h: 1.3, d: 0.9, color: "#1f2937", screen: { w: 2.0, h: 0.95, y: 0.7, bg: "#04110c", px: 640 }, label: "" }); X.add(rec.g, 3.9, 0, 2.3, -0.2); X.tag(rec.g, "Гэмтлийн бүртгэгч / осциллограф: i(t) — DC бүрдүүлэгч, оргил i_p");
  const bd = board(X, 7.6, 2.7, { px: 1400, y: 1.0 }); X.add(bd.g, -2.4, 0, -3.0); X.tag(bd.g, "Тооцооны самбар: орлуулах схем, симметр бүрдүүлэгчийн холболт, фазорын диаграм");
  const lblK = X.label("", [0, 2.4, 0]);
  function paintScope(c, W, H) {
    if (!wave) { txt(c, "«Залгаа үүсгэх» дарна", W / 2, H / 2, { f: F(28, 700), c: "#4ade80", a: "center" }); return; }
    const n = wT < 0 ? wave.pts.length : Math.max(2, Math.floor(wT * wave.pts.length));
    gplot(c, 4, 4, W - 8, H - 8, [{ pts: wave.env.slice(0, n), c: "#38bdf8", w: 2, dash: [6, 4] }, { pts: wave.pts.slice(0, n), c: "#4ade80", w: 3 }], { fs: 16, dark: true, bg: "#04110c", xr: [0, 100], yr: [-wave.ip * 1.15, wave.ip * 1.15], xl: "t, мс", yl: "i, кА", lines: [{ y: wave.ip, n: "i_p", c: "#f87171" }, { y: -wave.ip, c: "#f87171" }] });
  }
  function paint(c, W, H) {
    const r = res || calc(true), L = LOC[X.p.loc], u = L.lv ? 1e3 : 1, un = L.lv ? "мОм" : "Ом";
    txt(c, `${L.n} · ${{ 3: "3ф", 2: "2ф", 1: "1ф–газар" }[X.p.type]} · c = ${r.c}`, 20, 28, { f: F(25, 800) });
    // орлуулах схем (цуваа импеданс)
    let x = 24; const y0 = 86; txt(c, "E", x, y0, { f: F(22, 800), c: "#2563eb" }); x += 26;
    r.z.parts.forEach(([n, z]) => { c.strokeStyle = "#334155"; c.lineWidth = 3; c.strokeRect(x, y0 - 18, 150, 36); txt(c, n, x + 75, y0 - 30, { f: F(15, 700), a: "center", c: "#475569" }); txt(c, `${nf(z[0] * u, 2)}+j${nf(z[1] * u, 2)}`, x + 75, y0, { f: FM(15), a: "center" }); c.beginPath(); c.moveTo(x + 150, y0); c.lineTo(x + 168, y0); c.stroke(); x += 168; });
    txt(c, `→ Z₁ = ${nf(r.z.Z1[0] * u, 3)} + j${nf(r.z.Z1[1] * u, 3)} ${un}`, 24, y0 + 44, { f: FM(19), c: "#0f172a" });
    // дарааллын сүлжээний холболт
    const sx = 30, sy = 170; txt(c, "Дарааллын сүлжээ:", sx, sy, { f: F(19, 800) });
    const box = (bx, by, s, on) => { c.strokeStyle = on ? "#2563eb" : "#cbd5e1"; c.lineWidth = 3; c.strokeRect(bx, by, 70, 34); txt(c, s, bx + 35, by + 17, { f: F(18, 800), a: "center", c: on ? "#1d4ed8" : "#94a3b8" }); };
    const ty = r.type; box(sx, sy + 24, "Z₁", true); box(sx + (ty === "2" ? 0 : 110), sy + (ty === "2" ? 72 : 24), "Z₂", ty !== "3"); box(sx + 220, sy + 24, "Z₀", ty === "1");
    txt(c, ty === "3" ? "3ф: зөвхөн эерэг дараалал" : ty === "2" ? "2ф: Z₁ ∥ Z₂ эсрэг холбогдоно (I₂ = −I₁)" : "1ф: Z₁ + Z₂ + Z₀ цуваа (I₁ = I₂ = I₀)", sx + 310, sy + 41, { f: F(17, 700), c: "#475569" });
    // фазорын диаграм (гүйдэл)
    const cx = W * 0.2, cy = H * 0.72, Rr = H * 0.2, mI = Math.max(...r.I.map(cabs), 1e-9), col = ["#d97706", "#16a34a", "#dc2626"];
    c.strokeStyle = "#e2e8f0"; c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, Rr, 0, TAU); c.stroke(); txt(c, "Iₐ, I_b, I_c", cx, cy - Rr - 16, { f: F(17, 800), a: "center" });
    r.I.forEach((I, i) => { const l = cabs(I) / mI * Rr, an = carg(I); c.strokeStyle = col[i]; c.lineWidth = 5; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + l * Math.cos(an), cy - l * Math.sin(an)); c.stroke(); txt(c, ["a", "b", "c"][i] + " " + nf(cabs(I) * (L.lv || ty !== "1" ? 1 : 1e3), 2), cx + (l + 14) * Math.cos(an), cy - (l + 14) * Math.sin(an), { f: F(16, 800), c: col[i], a: "center", halo: "#fff" }); });
    const cx2 = W * 0.45, mV = Math.max(...r.V.map(cabs), 1e-9); c.strokeStyle = "#e2e8f0"; c.beginPath(); c.arc(cx2, cy, Rr, 0, TAU); c.stroke(); txt(c, "Uₐ, U_b, U_c (гэмтлийн цэгт)", cx2, cy - Rr - 16, { f: F(17, 800), a: "center" });
    r.V.forEach((V, i) => { const l = cabs(V) / mV * Rr, an = carg(V); c.strokeStyle = col[i]; c.lineWidth = 5; c.beginPath(); c.moveTo(cx2, cy); c.lineTo(cx2 + l * Math.cos(an), cy - l * Math.sin(an)); c.stroke(); txt(c, nf(cabs(V) / (r.E) , 2), cx2 + (l + 14) * Math.cos(an), cy - (l + 14) * Math.sin(an), { f: F(15, 800), c: col[i], a: "center", halo: "#fff" }); });
    const ch = checks(r), x0 = W * 0.66, x1 = W - 18;
    kv(c, x0, x1, 170, [["I\"k3", `${nf(r.Ik3, 3)} кА`], ["I\"k2", `${nf(r.Ik2, 3)} кА`], ["I\"k1", L.lv ? `${nf(r.Ik1, 3)} кА` : `${nf(r.Ik1 * 1e3, 1)} А`], ["R/X → κ", `${nf(r.RX, 3)} → ${nf(r.kap, 3)}`], ["i_p", `${nf(r.ip, 2)} кА`], ["I_th (T_k)", `${nf(r.Ith, 2)} кА (${r.tk} с)`],
      ["Таслуур", ch.cb ? "тохирно ✓" : "тохирохгүй ✗", ch.cb ? "#16a34a" : "#dc2626"], ["Кабель S_min", ch.cab ? `${nf(ch.cab.Smin, 0)} / ${ch.q.cab.S} мм²` : "—", ch.cabOk ? null : "#dc2626"]], 19, 33);
  }
  function draw() {
    const k = KP[X.p.loc]; bolt.position.set(...k); ring.position.set(k[0], k[1] - 0.12, k[2]); t1b.g.visible = par;
    const r = res || calc(true); setL(lblK, `${X.p.loc}: I"k${X.p.type} = ${r.type === "1" && !LOC[X.p.loc].lv ? nf(r.Ik1 * 1e3, 1) + " А" : nf(r.Ik, 2) + " кА"}`); lblK.pos = [k[0], k[1] + 0.7, k[2]];
    bd.scr.set((c, W, H) => paint(c, W, H)); rec.scr.set((c, W, H) => paintScope(c, W, H));
  }
  const I = {
    title: "Цахилгаан хангамж: богино залгааны гүйдлийн тооцоо IEC 60909 — гурван, хоёр, нэг фазын богино залгаа, симметр бүрдүүлэгч, цохилтын гүйдэл, тоног төхөөрөмжийн динамик ба дулааны тэсвэр",
    goal: "110/10/0.4 кВ-ын тэжээлийн схемийн <b>K1–K4</b> цэгүүдэд <b>IEC 60909</b>-ийн дагуу (хүчдэлийн коэф. c, трансформаторын засварын коэф. K<sub>T</sub>, систем + трансформатор + кабелийн импеданс) <b>3ф, 2ф, 1ф-газар</b>-ын анхны богино залгааны гүйдэл I\"<sub>k</sub>-г c<sub>max</sub>/c<sub>min</sub>-ээр тооцох; <b>симметр бүрдүүлэгч</b>-ийн сүлжээг холбож фазын гүйдэл, хүчдэлийн фазорыг байгуулах; нейтралын горимын нөлөөг харах; <b>цохилтын гүйдэл</b> i<sub>p</sub> = κ√2·I\"<sub>k</sub> ба <b>I<sub>th</sub></b>-ийг олж таслуурын таслах/залгах чадвар, кабелийн <b>дулааны тэсвэр</b>-ийг шалгах.",
    kit: ["Тэжээлийн схем: 110 кВ систем, T1 25 МВА, КРУ-10, кабель, ТП 1000 кВА, 0.4 кВ кабель", "Гэмтлийн бүртгэгч (осциллограф)", "IEC 60909 тооцооны хүснэгт", "Тоног төхөөрөмжийн паспорт (I_cn, I_cm, k)"],
    theory: "<p><b>Эквивалент хүчдэлийн эх үүсвэр</b> c·Uн/√3 гэмтлийн цэгт: c<sub>max</sub> = 1.10 (> 1 кВ), 1.05 (0.4 кВ); c<sub>min</sub> = 1.00 / 0.95. Систем: Z<sub>Q</sub> = c·U<sub>nQ</sub>²/S\"<sub>kQ</sub> (R/X = 0.1), трансформатор: Z<sub>T</sub> = u<sub>k</sub>·U<sub>r</sub>²/S<sub>r</sub>, R<sub>T</sub> = P<sub>k</sub>·U<sub>r</sub>²/S<sub>r</sub>², <b>K<sub>T</sub> = 0.95·c<sub>max</sub>/(1 + 0.6x<sub>T</sub>)</b>; кабель R(θ) = [1 + 0.004(θ − 20)]R<sub>20</sub> (min-д 80 °C).</p>" +
      "<p>I\"<sub>k3</sub> = c·Uн/(√3|Z₁|); I\"<sub>k2</sub> = c·Uн/|Z₁ + Z₂| = (√3/2)·I\"<sub>k3</sub>; I\"<sub>k1</sub> = √3·c·Uн/|Z₁ + Z₂ + Z₀|. <b>Симметр бүрдүүлэгч</b>: I<sub>a</sub> = I₀ + I₁ + I₂, I<sub>b</sub> = I₀ + a²I₁ + aI₂, a = e<sup>j120°</sup>. Dyn11 трансформатор тэг дарааллыг НХ талд дамжуулна; 10 кВ-ын тусгаарлагдсан нейтралтай сүлжээнд 1ф гэмтлийн гүйдэл = багтаамжийн I<sub>C</sub> = 3ωC₀U<sub>ф</sub>.</p>" +
      "<p><b>Цохилтын гүйдэл</b> i<sub>p</sub> = κ√2·I\"<sub>k</sub>, κ = 1.02 + 0.98·e<sup>−3R/X</sup>. i(t) = √2I\"<sub>k</sub>[sin(ωt + α − φ<sub>k</sub>) − sin(α − φ<sub>k</sub>)e<sup>−t/τ</sup>], τ = X/(ωR). <b>Дулааны эквивалент</b> I<sub>th</sub> = I\"<sub>k</sub>√(m + n); кабель: S<sub>min</sub> = I<sub>th</sub>√T<sub>k</sub>/k (Al XLPE k = 94, Al PVC k = 76). Таслуур: I<sub>cn</sub> ≥ I<sub>b</sub>, I<sub>cm</sub> ≥ i<sub>p</sub>.</p>",
    safety: "Богино залгааны туршилтыг зөвхөн тусгай туршилтын станцад (KEMA г.м) хийнэ; ашиглалтын сүлжээнд зориуд БЗ үүсгэхийг хориглоно. Нум гарах үед (arc flash) хамгаалалтын хувцас, нүүрний хамгаалалт шаардлагатай — арк флэшийн энерги I\"<sub>k</sub> ба салгах хугацаанаас хамаарна.",
    steps: ["Схемийн элементүүдийн параметрийг бүртгэж импедансыг гэмтлийн цэгийн хүчдэлд шилжүүлнэ", "c_max-ээр K1–K4 цэгт I\"k3, I\"k2-г тооцно", "Залгааны осциллограмаас оргил гүйдлийг хэмжиж i_p-тэй харьцуулна", "Нэг фазын газардлагын гүйдлийг (симметр бүрдүүлэгч, нейтралын горим) тооцно", "c_min-ээр хамгийн бага гүйдлийг (хамгаалалтын мэдрэмж) тооцно", "Таслуурын таслах/залгах чадвар, кабелийн дулааны тэсвэрийг шалгана", "T1 зэрэгцээ ажиллахад БЗ-ны гүйдэл хэрхэн өсөхийг үнэлнэ"],
    params: [
      { k: "loc", n: "Гэмтлийн цэг", opts: Object.entries(LOC).map(([k, v]) => [k, v.n]), v: "K3" },
      { k: "type", n: "Гэмтлийн төрөл", opts: [["3", "Гурван фазын (3ф)"], ["2", "Хоёр фазын (2ф)"], ["1", "Нэг фаз – газар (1ф)"]], v: "3" },
      { k: "skq", n: "Системийн S\"kQ (110 кВ)", u: "МВА", min: 300, max: 5000, step: 50, v: 2000 },
      { k: "L10", n: "10 кВ кабелийн урт", u: "км", min: 0.1, max: 10, step: 0.1, v: 2.5 },
      { k: "L04", n: "0.4 кВ кабелийн урт", u: "м", min: 5, max: 400, step: 5, v: 120 },
      { k: "neu", n: "10 кВ-ын нейтралын горим", opts: [["iso", "Тусгаарлагдсан"], ["coil", "Нум унтраах ороомог"], ["res", "Резистороор газардсан"]], v: "iso" },
      { k: "tk", n: "Гэмтэл арилах хугацаа T_k", u: "с", min: 0.05, max: 3, step: 0.05, v: 0.5 },
      { k: "alpha", n: "Залгааны агшин дахь хүчдэлийн өнцөг α", u: "°", min: 0, max: 180, step: 5, v: 0 },
    ],
    actions: [{ k: "max", n: "IEC 60909: c_max тооцоо", icon: "check", pri: true }, { k: "min", n: "IEC 60909: c_min тооцоо", icon: "check" }, { k: "fault", n: "Залгаа үүсгэх (осциллограф)", icon: "zap" }, { k: "ver", n: "Тоног төхөөрөмж шалгах", icon: "search" }, { k: "par", n: "T1′ зэрэгцээ залгах", icon: "shuffle" }],
    chart: { x: "t, мс", y: "i, кА", type: "line", series: [{ n: "i(t)", c: "#16a34a" }, { n: "DC бүрдүүлэгч", c: "#0891b2" }] },
    cols: ["Цэг", "c", "Z_k", "I\"k3, кА", "I\"k2, кА", "I\"k1, кА", "κ", "i_p, кА", "I_th, кА"],
    view: { pos: [-0.2, 6.4, 12.6], target: [-0.6, 1.4, -0.6] },
    reset() { par = false; wave = null; wT = -1; res = calc(true); X.act("par", { on: false }); X.plotClear(); X.result(null); dirty = true; },
    onParam(k) { res = calc(res ? res.mx : true); if (k === "neu" && X.p.type === "1") X.step(3); dirty = true; },
    onAction(k, down) {
      if (down === false) return;
      if (k === "max") record(true); else if (k === "min") record(false); else if (k === "fault") fault(); else if (k === "ver") verify();
      else if (k === "par") { par = !par; X.act("par", { on: par }); res = calc(true); X.step(6); X.note(par ? `T1′ зэрэгцээ: K1-ийн I"k3 = ${nf(calc(true).Ik3, 2)} кА болж өслөө` : "T1′ салгав"); }
      dirty = true;
    },
    tick(dt) {
      if (wT >= 0) { wT += dt * 0.8; const n = Math.min(wave.pts.length, Math.floor(wT * wave.pts.length)); X.plotSet(0, wave.pts.slice(0, n)); X.plotSet(1, wave.env.slice(0, n)); dirty = true; if (wT >= 1) wT = -1; }
      if (fx > 0) { fx = Math.max(0, fx - dt); bolt.visible = fx > 0 && Math.sin(fx * 60) > -0.3; bolt.scale.setScalar(0.6 + fx * 1.5); } else { bolt.visible = true; bolt.scale.setScalar(0.5); }
      ring.rotation.y += dt * 2;
      if (gT(dt) && dirty) { dirty = false; draw(); }
    },
    read() {
      const r = res || calc(true), L = LOC[X.p.loc], ch = checks(r);
      return [["Цэг", L.n], ["c", `${r.c} (${r.mx ? "max" : "min"})`], ["Z₁", `${nf(r.z.Z1[0] * (L.lv ? 1e3 : 1), 3)} + j${nf(r.z.Z1[1] * (L.lv ? 1e3 : 1), 3)} ${L.lv ? "мОм" : "Ом"}`], ["I\"k3", nf(r.Ik3, 3), "кА"], ["I\"k2", nf(r.Ik2, 3), "кА"],
        ["I\"k1", L.lv ? nf(r.Ik1, 3) : nf(r.Ik1 * 1e3, 1), L.lv ? "кА" : "А"], ["κ", nf(r.kap, 3)], ["i_p", nf(r.ip, 2), "кА"], ["I_th", nf(r.Ith, 2), "кА"], ["I₁ / I₂ / I₀", `${nf(cabs(r.I1), 2)} / ${nf(cabs(r.I2), 2)} / ${nf(cabs(r.I0), 2)}`], ["Таслуур", ch.cb ? "тохирно" : "тохирохгүй"], ["Осц. оргил", wave ? nf(wave.pk, 2) : "—", wave ? "кА" : ""]];
    },
    busy: () => wT >= 0,
    snap: () => ({ par }),
    load(s) { if (!s) return; par = !!s.par; X.act("par", { on: par }); res = calc(true); dirty = true; },
  };
  shadow(X.g);
  return I;
};

/* ======================= prot — гал хамгаалагч / автомат таслуурын сонгомол чанар, дистанц хамгаалалт (21) ======================= */
ME.prot = (X) => {
  // гал хамгаалагчийн хайлах хугацаа (IEC 60269 муруйн ердийн хэлбэр), M = I/Iн
  const GG = [[1.6, 3600], [2, 150], [3, 15], [4, 3.5], [5, 1.5], [6, 0.7], [8, 0.2], [10, 0.06], [12, 0.03], [15, 0.01], [20, 0.004], [40, 0.001]];
  const AM = [[4.2, 3600], [4.5, 60], [6, 5], [8, 0.8], [10, 0.25], [13, 0.06], [19, 0.01], [25, 0.004], [50, 0.001]];
  const MCBC = [[1.13, 1e5], [1.45, 1800], [2, 60], [3, 12], [4, 5], [5, 3], [7, 1.5], [9.9, 0.9], [10, 0.012], [100, 0.008]];
  const DEV = {
    gG250: { n: "gG 250 А (NH2)", k: "fuse", In: 250, tab: GG }, gG160: { n: "gG 160 А (NH00)", k: "fuse", In: 160, tab: GG }, mccb: { n: "MCCB 400 А LSI (Ir 1.0, tr 5 с, Isd 8·Ir/0.2 с, Ii 15·In)", k: "lsi", In: 400 },
    gG100: { n: "gG 100 А", k: "fuse", In: 100, tab: GG }, gG63: { n: "gG 63 А", k: "fuse", In: 63, tab: GG }, C63: { n: "MCB C63 (6 кА, анги 3)", k: "mcb", In: 63 }, aM100: { n: "aM 100 А (хөдөлгүүрийн)", k: "fuse", In: 100, tab: AM, aM: true },
  };
  const tOf = (d, I) => { const M = I / d.In;
    if (d.k === "fuse") { if (M <= d.tab[0][0]) return Infinity; return ltab(d.tab, M) * (M < 8 ? 1.1 : 1); }
    if (d.k === "mcb") { if (M <= 1.13) return Infinity; return ltab(MCBC, M); }
    if (M <= 1.05) return Infinity; if (M >= 15) return 0.02; if (M >= 8) return 0.2; return 5 * 36 / (M * M); };
  const i2tStart = (d, I) => d.k === "fuse" ? Math.max(I * I * Math.min(tOf(d, I), 1e4), 2.0 * d.In * d.In) : I * I * tOf(d, I);
  const i2tTot = (d, I) => d.k === "fuse" ? Math.max(I * I * Math.min(tOf(d, I), 1e4) * 1.05, 6.5 * d.In * d.In * (d.aM ? 1.1 : 1)) : d.k === "mcb" ? (I / d.In >= 10 ? Math.min(I * I * 0.008, 2.5e4 * (I / 6000) ** 0.7) : I * I * tOf(d, I) * 1.05) : I * I * (tOf(d, I) + 0.015);
  const sel = (u, d, I) => { const td = tOf(d, I), tu = tOf(u, I); if (!Number.isFinite(td)) return true; return tu > td * 1.2 && i2tStart(u, I) > i2tTot(d, I); };
  function selLimit() { const u = DEV[X.p.up], d = DEV[X.p.dn]; for (let e = lg(d.In * 1.2); e <= lg(1e5); e += 0.005) { const I = 10 ** e; if (!sel(u, d, I)) return I; } return Infinity; }
  // ---- 110 кВ шугам, дистанц хамгаалалт ----
  const ZL1 = C(0.162 * 60, 0.413 * 60), ZL2 = C(0.198 * 80, 0.420 * 80), phL = carg(ZL1);
  const zones = () => { const z1 = csc(ZL1, 0.85), z2 = cadd(ZL1, csc(ZL2, 0.5)), z3 = csc(cadd(ZL1, ZL2), 1.2); return [{ z: z1, t: 0, R: 0.6 * +X.p.Rset }, { z: z2, t: 0.4, R: 0.8 * +X.p.Rset }, { z: z3, t: 1.2, R: +X.p.Rset }]; };
  // квадрилатераль: доод шугам −0.1·X, баруун хил φ_L өнцгөөр R_set, дээд шугам −3° налуу, зүүн хил −0.25·R_set
  const quad = (zn) => { const Xr = zn.z[1], cot = 1 / Math.tan(phL), xb = -0.1 * Xr; return [[-0.25 * zn.R + xb * cot, xb], [zn.R + xb * cot, xb], [zn.R + Xr * cot, Xr - (zn.R + Xr * cot - zn.z[0]) * Math.tan(3 * Math.PI / 180)], [-0.25 * zn.R + Xr * cot, Xr]]; };
  function inZone(Z, zn) {
    if (char === "mho") { const c = csc(zn.z, 0.5); return cabs(csub(Z, c)) <= cabs(zn.z) / 2; }
    const P = quad(zn); let ins = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > Z[1]) !== (yj > Z[1]) && Z[0] < (xj - xi) * (Z[1] - yi) / (yj - yi) + xi) ins = !ins; } return ins;
  }
  function apparent(Lp) { // гэмтлийн цэгийн импеданс + R_f·(1 + I_r/I_l) (эсрэг талын тэжээл, ачааллын өнцөг)
    const f = Lp / 100, Zf = f <= 1 ? csc(ZL1, f) : cadd(ZL1, csc(ZL2, f - 1)), kr = 0.6, th = -0.45 * +X.p.P / 100, inf = cadd(C(1), cpol(kr, th));
    return cadd(Zf, csc(inf, +X.p.Rf));
  }
  const zoneOf = (Z) => { const zs = zones(); for (let i = 0; i < 3; i++) if (inZone(Z, zs[i])) return i; return -1; };
  const zload = () => { const P = Math.max(1, +X.p.P), S = P / 0.9, m = 110 * 110 / S; return cpol(m, Math.acos(0.9)); };
  const R = rng(6060);
  let char = "mho", lastF = null, blowT = -1, blown = { up: false, dn: false }, dirty = true, gT = gate(5), sweep = null;
  const part = () => X.p.part;
  function setChart() {
    if (part() === "lv") { X.chartCfg({ x: "Төхөөрөмж", y: "I²t, кА²·с", type: "line", logy: false, series: [{ n: "" }], lines: [], xr: undefined, yr: undefined }); bars(); }
    else { X.bars(null); X.chartCfg({ x: "R, Ом (анхдагч)", y: "X, Ом", type: "line", logy: false, series: [{ n: "Z1", c: "#dc2626" }, { n: "Z2", c: "#f59e0b" }, { n: "Z3", c: "#2563eb" }, { n: "Шугам", c: "#0f172a" }, { n: "Гэмтэл", c: "#e11d48" }, { n: "Ачаалал", c: "#16a34a" }], lines: [], xr: [-40, 110], yr: [-15, 90] }); rx(); }
  }
  function bars() { const u = DEV[X.p.up], d = DEV[X.p.dn], I = +X.p.If * 1e3; X.bars([[`${X.p.dn}: нийт`, +(i2tTot(d, I) / 1e6).toFixed(3), "#e11d48"], [`${X.p.up}: эхлэх`, +(i2tStart(u, I) / 1e6).toFixed(3), "#2563eb"]]); }
  function rx() {
    const zs = zones(), outl = (zn) => { const p = []; if (char === "mho") { const c = csc(zn.z, 0.5), r = cabs(zn.z) / 2; for (let a = 0; a <= 64; a++) { const t = a / 64 * TAU; p.push([+(c[0] + r * Math.cos(t)).toFixed(2), +(c[1] + r * Math.sin(t)).toFixed(2)]); } return p; }
      const q = quad(zn); return q.concat([q[0]]).map((v) => v.map((w) => +w.toFixed(2))); };
    zs.forEach((zn, i) => X.plotSet(i, outl(zn))); X.plotSet(3, [[0, 0], ZL1, cadd(ZL1, ZL2)].map((q) => q.map((v) => +v.toFixed(2))));
    const F = apparent(+X.p.Lf); X.plotSet(4, sweep ? sweep.map((s) => s.Z) : [F.map((v) => +v.toFixed(2))]); const zl = zload(); X.plotSet(5, cabs(zl) < 200 ? [[0, 0], zl.map((v) => +v.toFixed(2))] : []);
  }
  function test() {
    if (part() === "lv") {
      const u = DEV[X.p.up], d = DEV[X.p.dn], I = +X.p.If * 1e3, td = tOf(d, I), tu = tOf(u, I), ok = sel(u, d, I);
      blown = { up: !ok || !Number.isFinite(td), dn: Number.isFinite(td) }; blowT = 0; lastF = { I, td, tu, ok };
      X.row(["LV", `${nf(I / 1e3, 2)} кА`, `${X.p.dn}: ${Number.isFinite(td) ? nf(td, 3) + " с" : "ажиллахгүй"}`, `${X.p.up}: ${Number.isFinite(tu) ? nf(tu, 3) + " с" : "—"}`, `${nf(i2tTot(d, I) / 1e3, 1)} / ${nf(i2tStart(u, I) / 1e3, 1)} кА²с`, ok ? "сонгомол ✓" : "СОНГОМОЛ БУС ✗"]);
      X.note(ok ? `Зөвхөн ${d.n} ажиллав — сонгомол` : `${u.n} мөн ажиллав — бүх хэрэглэгч тасарлаа!`, !ok); X.step(ok ? 1 : 2); bars();
    } else {
      const Z = apparent(+X.p.Lf), z = zoneOf(Z), t = z >= 0 ? zones()[z].t : null; lastF = { Z, z, t };
      X.row(["21", `${X.p.Lf} % · R_f ${X.p.Rf} Ом`, `Z = ${nf(Z[0], 1)} + j${nf(Z[1], 1)} Ом`, z >= 0 ? `Бүс ${z + 1}` : "бүсээс гадна", t != null ? `${t} с` : "—", z === 0 && +X.p.Lf > 85 ? "хэт хүрэлт ✗" : z > 0 && +X.p.Lf <= 85 ? "дутуу хүрэлт ✗" : "✓"]);
      X.note(z >= 0 ? `Дистанц хамгаалалт: бүс ${z + 1}, t = ${t} с` : "Хамгаалалт ажиллахгүй (бүсээс гадна)!", z < 0); X.step(4); if (+X.p.Rf > 0) X.step(5); blowT = 0; rx();
    }
    dirty = true;
  }
  function analyze() {
    if (part() === "lv") { const Is = selLimit(), u = DEV[X.p.up], d = DEV[X.p.dn]; X.step(3);
      X.result(`<b>Сонгомол чанар:</b> ${u.n} → ${d.n}: ${Number.isFinite(Is) ? `хязгаар I<sub>s</sub> ≈ <b>${nf(Is / 1e3, 2)} кА</b> — түүнээс их гүйдэлд <b>хэсэгчилсэн</b> сонгомол` : "<b>бүрэн сонгомол</b> (≤ 100 кА)"}. Шалгуур: дээд төхөөрөмжийн хайлж эхлэх I²t &gt; доод төхөөрөмжийн нийт (let-through) I²t, хугацаанд 1.2 дахин нөөцтэй. Гал хамгаалагч–гал хамгаалагчид Iн харьцаа ≥ 1.6 ба ижил ангилалд бүрэн сонгомол; MCCB-ийн S бүсийн саатал 0.2 с нь хурдан гал хамгаалагчтай хангалттай.`);
      X.row(["LV", "шинжилгээ", d.n, u.n, Number.isFinite(Is) ? `I_s = ${nf(Is / 1e3, 2)} кА` : "бүрэн", Number.isFinite(Is) && Is < +X.p.If * 1e3 ? "хэсэгчилсэн" : "✓"]); }
    else { const zs = zones(); X.step(3); zs.forEach((zn, i) => X.row(["21", `Бүс ${i + 1}`, `Z = ${nf(zn.z[0], 1)} + j${nf(zn.z[1], 1)} Ом`, `|Z| = ${nf(cabs(zn.z), 1)} Ом (${nf(cabs(zn.z) * 0.545, 2)} Ом хоёрдогч)`, `${zn.t} с`, `R_set = ${nf(zn.R, 1)} Ом`]));
      X.result(`<b>Бүсийн тохиргоо</b> (АС-185, 60 км, Z<sub>L1</sub> = ${nf(ZL1[0], 1)} + j${nf(ZL1[1], 1)} Ом, φ<sub>L</sub> = ${nf(phL * 180 / Math.PI, 1)}°): бүс 1 = 0.85·Z<sub>L1</sub> (агшин), бүс 2 = Z<sub>L1</sub> + 0.5·Z<sub>L2</sub> (0.4 с), бүс 3 = 1.2·(Z<sub>L1</sub> + Z<sub>L2</sub>) (1.2 с). Хоёрдогч руу шилжүүлэх k = (600/1)/(110000/100) = 0.545.`); }
    dirty = true;
  }
  function doSweep() {
    if (part() === "lv") { const u = DEV[X.p.up], d = DEV[X.p.dn]; [0.5, 1, 2, 4, 8, 15, 25].forEach((k) => { const I = k * 1e3, td = tOf(d, I), tu = tOf(u, I); X.row(["LV", `${k} кА`, `${nf(td, 3)} с`, `${nf(tu, 3)} с`, `${nf(i2tTot(d, I) / 1e3, 1)} / ${nf(i2tStart(u, I) / 1e3, 1)}`, sel(u, d, I) ? "✓" : "✗"]); }); X.step(2); dirty = true; return; }
    sweep = []; for (let L = 0; L <= 200; L += 5) { const Z = apparent(L), z = zoneOf(Z); sweep.push({ L, Z: Z.map((v) => +v.toFixed(2)), t: z >= 0 ? zones()[z].t : 3 }); }
    rx(); X.step(6); X.result(`<b>Хугацааны шат</b> t(L): ${[0, 1, 2].map((i) => { const s = sweep.filter((q) => q.t === zones()[i].t); return s.length ? `бүс ${i + 1}: ${s[0].L}–${s[s.length - 1].L} %` : `бүс ${i + 1}: —`; }).join(", ")}. Гэмтлийн эсэргүүцэл R<sub>f</sub> = ${X.p.Rf} Ом ба эсрэг талын тэжээл (I<sub>r</sub>/I<sub>l</sub> = 0.6) нь харагдах импедансыг ${+X.p.P > 0 ? "доош (экспорт — хэт хүрэлт)" : "баруун тийш"} шилжүүлнэ — Mho нь R<sub>f</sub>-д мэдрэмж муу, квадрилатераль илүү.`);
    dirty = true;
  }
  function loadChk() {
    if (part() === "lv") { const d = DEV[X.p.dn]; X.result(`<b>${d.n}</b>: ${d.aM ? "aM гал хамгаалагч нь зөвхөн богино залгаанаас (≥ 4·Iн) хамгаална — хэт ачааллыг дулааны реле хамгаална; хөдөлгүүрийн асаалтын гүйдлийг (6–8·Iн, 5–10 с) тэсвэрлэнэ." : d.k === "mcb" ? "MCB C муруй: дулааны 1.13–1.45·Iн, соронзон 5–10·Iн; гүйдэл хязгаарлах анги 3." : "gG — ерөнхий зориулалт: хэт ачаалал ба богино залгаа (I_f = 1.6·Iн-д 1 ц дотор)."}`); X.step(0); return; }
    const zl = zload(), z = zoneOf(zl); X.row(["21", `P = ${X.p.P} МВт`, `Z_ачаалал = ${nf(cabs(zl), 1)} Ом ∠${nf(carg(zl) * 180 / Math.PI, 0)}°`, z >= 0 ? `бүс ${z + 1}-д ОРСОН` : "бүсээс гадна", "—", z >= 0 ? "нэвтрэлт ✗" : "✓"]);
    X.note(z >= 0 ? "Ачааллын нэвтрэлт: хэвийн ачаалалд хамгаалалт буруу ажиллана! R_set-ийг багасга эсвэл load blinder" : "Ачааллын импеданс бүсээс гадна — зөв", z >= 0); X.step(5); dirty = true;
  }

  /* ---- 3D ---- */
  const lvb = new T.Group(); X.add(lvb, -5.4, 0, -0.6); lvb.add(cabinet(X, 2.6, 2.6, 0.7, "#d1d5db")); const pnl = X.box(2.3, 2.2, 0.04, "#f8fafc"); pnl.position.set(0, 0.25, 0.37); lvb.add(pnl); X.tag(lvb, "0.4 кВ хуваарилах самбар: оролтын NH гал хамгаалагч / MCCB ба гарах шугамын хамгаалалт");
  const fuseU = [-0.5, 0, 0.5].map((x) => { const g = new T.Group(); g.position.set(x, 1.8, 0.42); lvb.add(g); const b = X.box(0.26, 0.5, 0.18, "#f5f5f4", { r: 0.5 }); g.add(b); [-1, 1].forEach((s) => { const k = X.box(0.08, 0.1, 0.12, "#d4d4d8", { m: 0.9 }); k.position.y = s > 0 ? 0.5 : -0.1; g.add(k); }); const ind = X.sphere(0.04, own(X, "#dc2626", { e: "#dc2626", ei: 0 })); ind.position.set(0, 0.42, 0.1); g.add(ind); return { g, b, ind }; });
  const fuseD = [-0.5, 0, 0.5].map((x) => { const g = new T.Group(); g.position.set(x, 0.75, 0.42); lvb.add(g); const b = X.box(0.2, 0.36, 0.14, "#f5f5f4", { r: 0.5 }); g.add(b); const ind = X.sphere(0.035, own(X, "#dc2626", { e: "#dc2626", ei: 0 })); ind.position.set(0, 0.3, 0.08); g.add(ind);
    const mcb = X.box(0.16, 0.34, 0.12, "#ffffff"); mcb.position.set(0, 0.03, 0.02); g.add(mcb); const lev = X.box(0.04, 0.1, 0.05, "#1f2937"); lev.position.set(0, 0.2, 0.1); g.add(lev); return { g, b, ind, mcb, lev }; });
  const mccbB = X.box(1.4, 0.6, 0.2, "#374151"); mccbB.position.set(0, 1.9, 0.45); lvb.add(mccbB); const mccbL = X.box(0.1, 0.2, 0.08, "#f8fafc"); mccbL.position.set(0, 2.0, 0.57); lvb.add(mccbL);
  X.label("Дээд (оролт)", [-5.4, 2.9, -0.2]); X.label("Доод (гарах)", [-5.4, 0.45, 0.0]);
  // 110 кВ шугам ба релейн шүүгээ
  const towers = [2.6, 5.2, 7.6].map((x) => { const g = new T.Group(); X.add(g, x, 0, -1.6); [-0.35, 0.35].forEach((s) => { const l = rod(X, 0.035, "#6b7280"); seg(l, s, 0, -0.3, s * 0.25, 3.6, 0); g.add(l); const l2 = rod(X, 0.035, "#6b7280"); seg(l2, s, 0, 0.3, s * 0.25, 3.6, 0); g.add(l2); });
    [3.0, 3.6].forEach((y, i) => { const a = X.box(i ? 0.9 : 1.6, 0.06, 0.08, "#6b7280"); a.position.y = y; g.add(a); }); return g; });
  X.tag(towers[0], "110 кВ-ын агаарын шугам W1 (АС-185, 60 км) → дараагийн шугам W2 (АС-150, 80 км)");
  [[-0.75, 2.9], [0.75, 2.9], [0, 3.5]].forEach(([dz, y]) => X.wire([1.4, y, -1.6 + dz * 0.4], [8.0, y, -1.6 + dz * 0.4], "#9ca3af", { sag: 0.25, r: 0.015 }));
  const relay = new T.Group(); X.add(relay, 0.6, 0, -0.6); relay.add(cabinet(X, 1.2, 2.4, 0.8, "#e5e7eb")); const rs = X.screen(0.9, 0.7, { px: 360, bg: "#0f172a" }); rs.mesh.position.set(0, 1.75, 0.41); relay.add(rs.mesh);
  const rlp = [lamp(X, "#ef4444", 0.05), lamp(X, "#f59e0b", 0.05), lamp(X, "#22c55e", 0.05)]; rlp.forEach((l, i) => { l.g.position.set(-0.3 + i * 0.3, 1.2, 0.41); relay.add(l.g); });
  X.tag(relay, "Дистанц хамгаалалтын тоон реле (21): CT 600/1, VT 110/0.1 кВ — R–X дэлгэц, бүсийн гэрэл");
  const omi = X.device({ w: 1.4, h: 0.7, d: 0.9, color: "#334155", screen: { w: 1.0, h: 0.35, y: 0.45, bg: "#04110c", px: 300 } }); X.add(omi.g, 0.8, 0, 1.6, -0.2); X.tag(omi.g, "Хамгаалалт туршилтын төхөөрөмж (гүйдэл/хүчдэл тарилга)");
  const fm = X.sphere(0.18, basic(X, { c: "#fde047", op: 0.9, add: true })); X.g.add(fm);
  const bd = board(X, 5.4, 3.0, { px: 1100, y: 0.9 }); X.add(bd.g, -1.6, 0, -2.9); X.tag(bd.g, "Самбар: log-log хугацаа–гүйдлийн муруй (TCC) эсвэл R–X хавтгай");
  const lblF = X.label("", [5, 4.2, -1.6]);
  function paintTCC(c, W, H) {
    const u = DEV[X.p.up], d = DEV[X.p.dn], If = +X.p.If * 1e3, Is = selLimit(), cur = (dv) => { const p = []; for (let e = lg(dv.In * 1.1); e <= 5; e += 0.02) { const I = 10 ** e, t = tOf(dv, I); if (Number.isFinite(t) && t <= 1e4) p.push([I, Math.max(t, 0.001)]); } return p; };
    txt(c, `TCC: ${u.n} ↔ ${d.n}`, 18, 28, { f: F(24, 800) });
    gplot(c, 8, 44, W - 16, H - 50, [{ pts: cur(u), c: "#2563eb", w: 4 }, { pts: cur(d), c: "#e11d48", w: 4 }], { fs: 18, logx: true, logy: true, xr: [10, 1e5], yr: [0.001, 1e4], xl: "I, А", yl: "t, с",
      lines: [{ x: If, n: `I_k = ${nf(If / 1e3, 1)} кА`, c: "#0f172a" }].concat(Number.isFinite(Is) ? [{ x: Is, n: `I_s = ${nf(Is / 1e3, 2)} кА`, c: "#f59e0b" }] : []),
      over: (sx, sy) => { if (lastF && lastF.I) { [[lastF.td, "#e11d48"], [lastF.tu, "#2563eb"]].forEach(([t, cc]) => { if (Number.isFinite(t)) { c.fillStyle = cc; c.beginPath(); c.arc(sx(lastF.I), sy(Math.max(t, 0.001)), 9, 0, TAU); c.fill(); } }); }
        txt(c, "дээд", sx(u.In * 3), sy(tOf(u, u.In * 3)) - 14, { f: F(18, 800), c: "#2563eb", halo: "#fff" }); txt(c, "доод", sx(d.In * 2.2), sy(tOf(d, d.In * 2.2)) + 18, { f: F(18, 800), c: "#e11d48", halo: "#fff" }); } });
  }
  function paintRX(c, W, H) {
    const zs = zones(), Fz = apparent(+X.p.Lf), z = zoneOf(Fz), zl = zload(), col = ["#dc2626", "#f59e0b", "#2563eb"];
    txt(c, `R–X: ${char === "mho" ? "Mho" : "Квадрилатераль"} · гэмтэл ${X.p.Lf} %, R_f = ${X.p.Rf} Ом`, 18, 28, { f: F2(24) });
    gplot(c, 8, 44, W - 16, H - 50, [], { fs: 18, xr: [-40, 110], yr: [-15, 90], xl: "R, Ом", yl: "X, Ом", over: (sx, sy) => {
      zs.forEach((zn, i) => { c.strokeStyle = col[i]; c.lineWidth = 3; c.beginPath(); if (char === "mho") { const cc = csc(zn.z, 0.5), r = cabs(zn.z) / 2; c.ellipse(sx(cc[0]), sy(cc[1]), Math.abs(sx(r) - sx(0)), Math.abs(sy(r) - sy(0)), 0, 0, TAU); }
        else { const P = quad(zn); P.forEach((p, k) => (k ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1])))); c.closePath(); }
        c.stroke(); txt(c, `Z${i + 1} ${zn.t}с`, sx(zn.z[0]) + 8, sy(zn.z[1]) - 10, { f: F(16, 800), c: col[i], halo: "#fff" }); });
      c.strokeStyle = "#0f172a"; c.lineWidth = 4; c.beginPath(); c.moveTo(sx(0), sy(0)); c.lineTo(sx(ZL1[0]), sy(ZL1[1])); c.lineTo(sx(ZL1[0] + ZL2[0]), sy(ZL1[1] + ZL2[1])); c.stroke();
      if (sweep) { c.fillStyle = "#e11d48"; sweep.forEach((s) => { c.beginPath(); c.arc(sx(s.Z[0]), sy(s.Z[1]), 3.5, 0, TAU); c.fill(); }); }
      c.fillStyle = z >= 0 ? col[z] : "#64748b"; c.beginPath(); c.arc(sx(Fz[0]), sy(Fz[1]), 10, 0, TAU); c.fill(); txt(c, "Z_гэм", sx(Fz[0]) + 12, sy(Fz[1]) + 4, { f: F(16, 800), halo: "#fff" });
      if (cabs(zl) < 400) { const zz = cabs(zl) > 105 ? csc(zl, 105 / cabs(zl)) : zl; c.fillStyle = "#16a34a"; c.fillRect(sx(zz[0]) - 7, sy(zz[1]) - 7, 14, 14); txt(c, cabs(zl) > 105 ? `ачаалал → ${nf(cabs(zl), 0)} Ом` : "ачаалал", sx(zz[0]) - 10, sy(zz[1]) + 18, { f: F(15, 700), c: "#15803d", a: "right", halo: "#fff" }); } } });
  }
  const F2 = (px) => F(px, 800);
  function draw() {
    const lv = part() === "lv", d = DEV[X.p.dn], u = DEV[X.p.up];
    fuseU.forEach((f) => (f.g.visible = u.k === "fuse")); mccbB.visible = mccbL.visible = u.k === "lsi"; fuseD.forEach((f) => { f.b.visible = f.ind.visible = d.k === "fuse"; f.mcb.visible = f.lev.visible = d.k === "mcb"; });
    const Lp = +X.p.Lf / 100, fx = Lp <= 1 ? lerp(1.4, 5.2, Lp) : lerp(5.2, 8.0, Lp - 1); fm.position.set(fx, 3.3, -1.6); fm.visible = !lv;
    const zz = lastF && lastF.z != null ? lastF.z : -1; rlp.forEach((l, i) => l.set(!lv && zz === i, ["#ef4444", "#f59e0b", "#22c55e"][i]));
    setL(lblF, lv ? "" : `Гэмтэл: ${X.p.Lf} % (${Lp <= 1 ? nf(Lp * 60, 0) + " км W1" : nf((Lp - 1) * 80, 0) + " км W2"})`); lblF.pos = [fx, 4.0, -1.6];
    bd.scr.set((c, W, H) => (lv ? paintTCC(c, W, H) : paintRX(c, W, H)));
    rs.set(lv ? ["21: идэвхгүй"] : [zz >= 0 ? `TRIP Z${zz + 1}` : "PICKUP —", lastF?.Z ? `${nf(cabs(lastF.Z), 1)} Ом` : `R_f ${X.p.Rf} Ом`, char === "mho" ? "Mho" : "Quad"]);
    omi.scr.set([lv ? `I = ${nf(+X.p.If, 1)} кА` : `L = ${X.p.Lf} %`]);
  }
  const I = {
    title: "Цахилгаан хамгаалалт: гал хамгаалагч ба автомат таслуурын сонгомол ажиллагаа (log-log, I²t), 110 кВ шугамын дистанц хамгаалалт (21) — R–X хавтгай, бүс, хугацааны шат",
    goal: "<b>0.4 кВ</b>: gG/aM гал хамгаалагч, MCB, MCCB (LSI)-ийн <b>хугацаа–гүйдлийн муруй</b>-г log-log хавтгайд байгуулж <b>сонгомол хязгаар</b> I<sub>s</sub>-ийг хугацаа ба <b>I²t</b> (хайлж эхлэх ↔ нийт let-through)-ээр тодорхойлох. <b>110 кВ</b>: шугамын <b>дистанц хамгаалалт</b>-ын Mho/квадрилатераль <b>бүс 1–3</b>-ийг тохируулж, гэмтлийн цэгийн харагдах импеданс, <b>гэмтлийн эсэргүүцэл</b> ба эсрэг талын тэжээлийн нөлөө, <b>ачааллын нэвтрэлт</b>, хугацааны шатыг шинжлэх. (IDMT 51/50-ийн уялдаа — «melec.relay» туршилтад.)",
    kit: ["0.4 кВ самбар: NH gG 160/250 А, MCCB 400 А LSI", "Гарах шугам: gG 63/100 А, aM 100 А, MCB C63", "Дистанц хамгаалалтын тоон реле (21), CT 600/1, VT 110/0.1 кВ", "Хамгаалалтын туршилтын төхөөрөмж", "TCC (log-log) ба R–X диаграм"],
    theory: "<p><b>Гал хамгаалагч</b> (IEC 60269): gG — бүрэн мужийн (I<sub>nf</sub> = 1.25·Iн, I<sub>f</sub> = 1.6·Iн), aM — зөвхөн БЗ (≥ 4·Iн). Их гүйдэлд <b>гүйдэл хязгаарлана</b>: I²t<sub>хайлах</sub> ба I²t<sub>нийт</sub> ≈ тогтмол. <b>Сонгомол</b>: I²t<sub>хайлах</sub>(дээд) &gt; I²t<sub>нийт</sub>(доод); практикт Iн харьцаа ≥ 1.6. <b>MCB</b>: дулааны (1.13/1.45·Iн), соронзон B 3–5, C 5–10, D 10–20·Iн. <b>MCCB LSI</b>: L (I²t = const), S (I<sub>sd</sub>, t<sub>sd</sub>), I (агшин).</p>" +
      "<p><b>Дистанц хамгаалалт</b>: Z = U/I-г хэмжинэ (газардлагад k₀ нөхөлттэй). Бүс 1 = 0.8–0.85·Z<sub>L</sub> (t = 0), бүс 2 = Z<sub>L</sub> + 0.5·Z<sub>дараах</sub> (0.3–0.5 с), бүс 3 = 1.2·(Z<sub>L</sub> + Z<sub>дараах</sub>) (≈ 1.2 с). <b>Mho</b> — гарал үүслийг дайрсан тойрог (диаметр = тохиргоо, φ<sub>L</sub> өнцөгт); <b>квадрилатераль</b> — R ба X хүрээг тусад нь тохируулна.</p>" +
      "<p>Харагдах импеданс Z<sub>харагд</sub> = m·Z<sub>L</sub> + R<sub>f</sub>·(1 + I<sub>r</sub>/I<sub>l</sub>): эсрэг талын тэжээл R<sub>f</sub>-ийг өсгөж, ачааллын урсгалын өнцгөөр эргүүлнэ → <b>хэт/дутуу хүрэлт</b>. <b>Ачааллын импеданс</b> Z<sub>ач</sub> = U²/S∠φ бүсэд орвол хуурамч таслалт (load encroachment).</p>",
    safety: "Хамгаалалтын туршилтыг шугамыг таслуураар тусгаарлаж, гүйдлийн хэлхээг туршилтын блокоор богиносгосны дараа хийнэ; CT-ийн хоёрдогчийг хэзээ ч задгай орхихгүй. NH гал хамгаалагчийг зөвхөн тусгай бариулаар, ачаалалгүй үед солино.",
    steps: ["Төхөөрөмжийн шинж (gG, aM, MCB, MCCB) ба зориулалтыг судална", "Гэмтлийн гүйдлээр туршиж аль төхөөрөмж ажиллахыг тогтооно", "Гүйдлийг өөрчилж сонгомол/сонгомол бус мужийг бүртгэнэ", "Сонгомол хязгаар / бүсийн тохиргоог тооцно", "Шугамын янз бүрийн цэгт гэмтэл өгч бүсийг шалгана", "Гэмтлийн эсэргүүцэл ба ачааллын нэвтрэлтийн нөлөөг үнэлнэ", "Хугацааны шат t(L)-ийг байгуулна"],
    params: [
      { k: "part", n: "Хэсэг", opts: [["lv", "0.4 кВ сонгомол чанар (TCC)"], ["dist", "110 кВ дистанц хамгаалалт (21)"]], v: "lv" },
      { k: "up", n: "Дээд төхөөрөмж (LV)", opts: ["gG250", "gG160", "mccb"].map((k) => [k, DEV[k].n]), v: "gG250" },
      { k: "dn", n: "Доод төхөөрөмж (LV)", opts: ["gG100", "gG63", "C63", "aM100"].map((k) => [k, DEV[k].n]), v: "gG100" },
      { k: "If", n: "Гэмтлийн гүйдэл (LV)", u: "кА", min: 0.2, max: 30, step: 0.1, v: 4 },
      { k: "Lf", n: "Гэмтлийн байршил (21)", u: "% W1", min: 0, max: 200, step: 1, v: 70 },
      { k: "Rf", n: "Гэмтлийн эсэргүүцэл R_f (21)", u: "Ом", min: 0, max: 40, step: 0.5, v: 0 },
      { k: "P", n: "Ачааллын урсгал (экспорт, cos φ 0.9, 21)", u: "МВт", min: 0, max: 260, step: 5, v: 60 },
      { k: "Rset", n: "Квад. бүс 3-ын R хүрээ (21)", u: "Ом", min: 10, max: 90, step: 1, v: 45 },
    ],
    actions: [{ k: "test", n: "Гэмтэл өгөх (туршилт)", icon: "zap", pri: true }, { k: "an", n: "Сонгомол хязгаар / бүсийн тохиргоо", icon: "check" }, { k: "sw", n: "Гүйдэл / байршлаар гүйлгэх", icon: "play" }, { k: "ld", n: "Ачаалал / төхөөрөмжийн шинж", icon: "search" }, { k: "char", n: "Шинж: Mho ↔ Квадрилатераль", icon: "shuffle" }],
    chart: { x: "Төхөөрөмж", y: "I²t, кА²·с", type: "line", series: [{ n: "" }] },
    cols: ["Хэсэг", "Гэмтэл", "Доод / Z", "Дээд / бүс", "I²t / t", "Дүгнэлт"],
    view: { pos: [0, 7.0, 12.8], target: [0.2, 1.7, -0.8] },
    reset() { char = "mho"; X.act("char", { on: false }); lastF = null; blowT = -1; blown = { up: false, dn: false }; sweep = null; X.plotClear(); X.result(null); setChart(); dirty = true; },
    onParam(k) { if (k === "part") { lastF = null; sweep = null; setChart(); } else if (part() === "lv") { bars(); if (k !== "If") lastF = null; } else { if (k !== "Lf" && k !== "Rf") sweep = null; rx(); } blown = { up: false, dn: false }; dirty = true; },
    onAction(k, down) { if (down === false) return; if (k === "char") { char = char === "mho" ? "quad" : "mho"; X.act("char", { on: char === "quad" }); sweep = null; if (part() === "dist") rx(); X.note(char === "mho" ? "Mho шинж" : "Квадрилатераль шинж (R ба X хүрээ тусдаа)"); dirty = true; return; } if (k === "test") test(); else if (k === "an") analyze(); else if (k === "sw") doSweep(); else if (k === "ld") loadChk(); },
    tick(dt) {
      if (blowT >= 0) { blowT += dt; const on = blowT < 2.5;
        fuseD.forEach((f) => { const b = blown.dn && blowT > 0.2; f.ind.material.emissiveIntensity = b ? 2 : 0; f.ind.position.z = b ? 0.14 : 0.08; f.lev.position.y = b ? 0.1 : 0.2; });
        fuseU.forEach((f) => { const b = blown.up && blowT > 0.6; f.ind.material.emissiveIntensity = b ? 2 : 0; }); if (blown.up && blowT > 0.6) mccbL.position.y = 1.9;
        fm.scale.setScalar(on ? 1 + 0.6 * Math.abs(Math.sin(blowT * 30)) : 1); if (!on) { blowT = -1; mccbL.position.y = 2.0; fuseD.forEach((f) => { f.ind.material.emissiveIntensity = 0; f.lev.position.y = 0.2; }); fuseU.forEach((f) => (f.ind.material.emissiveIntensity = 0)); } }
      if (gT(dt) && dirty) { dirty = false; draw(); }
    },
    read() {
      if (part() === "lv") { const u = DEV[X.p.up], d = DEV[X.p.dn], I = +X.p.If * 1e3, Is = selLimit();
        return [["Дээд", u.n], ["Доод", d.n], ["I_k", nf(I / 1e3, 2), "кА"], ["t доод", nf(tOf(d, I), 4), "с"], ["t дээд", nf(tOf(u, I), 4), "с"], ["I²t доод (нийт)", nf(i2tTot(d, I) / 1e3, 1), "кА²·с"], ["I²t дээд (эхлэх)", nf(i2tStart(u, I) / 1e3, 1), "кА²·с"], ["Сонгомол (I_k)", sel(u, d, I) ? "тийм" : "үгүй"], ["Хязгаар I_s", Number.isFinite(Is) ? nf(Is / 1e3, 2) : "> 100", "кА"], ["Iн харьцаа", nf(u.In / d.In, 2)]]; }
      const Z = apparent(+X.p.Lf), z = zoneOf(Z), zs = zones(), zl = zload();
      return [["Z_L1 (60 км)", `${nf(ZL1[0], 1)} + j${nf(ZL1[1], 1)} Ом`], ["φ_L", nf(phL * 180 / Math.PI, 1), "°"], ["Бүс 1/2/3 |Z|", zs.map((q) => nf(cabs(q.z), 1)).join(" / ") + " Ом"], ["Z харагдах", `${nf(Z[0], 1)} + j${nf(Z[1], 1)} Ом`], ["Бүс", z >= 0 ? `${z + 1} (t = ${zs[z].t} с)` : "гадна"],
        ["Z хоёрдогч", nf(cabs(Z) * 0.545, 2), "Ом"], ["Z ачаалал", `${nf(cabs(zl), 1)} Ом ∠${nf(carg(zl) * 180 / Math.PI, 0)}°`], ["Нэвтрэлт", zoneOf(zl) >= 0 ? "ТИЙМ ✗" : "үгүй"]];
    },
    busy: () => blowT >= 0,
    snap: () => ({ lastF, sweep, char }),
    load(s) { if (!s) return; char = s.char === "quad" ? "quad" : "mho"; X.act("char", { on: char === "quad" }); lastF = s.lastF || null; sweep = Array.isArray(s.sweep) ? s.sweep : null; setChart(); dirty = true; },
  };
  shadow(X.g);
  return I;
};

/* ======================= pq — эрчим хүчний чанар (PQ анализатор, EN 50160) ======================= */
ME.pq = (X) => {
  const HO = [5, 7, 11, 13, 17, 19, 23, 25];
  const SPEC = { "6p": [0.33, 0.11, 0.07, 0.045, 0.035, 0.025, 0.02, 0.018], "12p": [0.03, 0.02, 0.07, 0.045, 0.006, 0.005, 0.02, 0.018], afe: [0.02, 0.015, 0.01, 0.008, 0.006, 0.005, 0.004, 0.004] };
  const ENL = { 5: 6, 7: 5, 11: 3.5, 13: 3, 17: 2, 19: 1.5, 23: 1.5, 25: 1.5 }; // EN 50160 гармоникийн хязгаар, % U1
  const SCN = { norm: "Хэвийн горим", sag: "Хөдөлгүүрийн асаалт (3ф уналт)", fault: "Алслагдсан 2ф гэмтэл (sag)", intr: "АПВ — богино тасалдал", swell: "Нейтраль тасрах (swell)", flick: "Нуман зуух 0.5 МВА (фликер)", unbal: "Нэг фазын их ачаалал (тэгш бус)", freq: "Арлын горим — давтамжийн хазайлт" };
  const R = rng(7707);
  let tS = 0, ev = null, events = [], trend = [[], [], []], week = null, dirty = true, gT = gate(6), gS = gate(10), tT = 0, fNow = 50, pstNow = 0.2;
  // тогтвортой үзүүлэлт
  function steady() {
    const Ssc = +X.p.ssc * 1e3, Snl = +X.p.pnl, sp = SPEC[X.p.conv] || SPEC["6p"], k = Snl / Ssc;
    const Ih = sp.map((v) => v * 100), Uh = HO.map((h, i) => Math.hypot(sp[i] * k * h * 100, h === 5 ? 1.2 : h === 7 ? 0.8 : h === 11 ? 0.4 : 0.2));
    const THDu = Math.sqrt(sum(Uh.map((u) => u * u))), THDi = Math.sqrt(sum(Ih.map((u) => u * u)));
    const pst = X.p.scn === "flick" ? 60 * 500 / Ssc : 0.15 + 2 * k, u2 = (X.p.scn === "unbal" ? 1 : 0.25) * +X.p.s1 / Ssc * 100 + 0.2;
    return { THDu, THDi, Uh, Ih, pst, u2, k, Ssc };
  }
  // үйл явдлын үеийн фазын RMS (о.н.) — t (с) үйл явдал эхэлснээс
  function envRms(t) {
    const base = [1, 1, 1], s = X.p.scn, U = +X.p.sagU / 100, T = +X.p.sagT / 1000;
    if (!ev || t < 0) return base;
    if (ev.k === "sag") { const r = t < T ? U + (1 - U) * Math.min(1, t / T) ** 2 : 1; return [r, r, r]; }
    if (ev.k === "fault") return t < T ? [1, U, U + 0.1] : base;
    if (ev.k === "intr") return t < T ? [0.02, 0.02, 0.02] : base;
    if (ev.k === "swell") return t < T ? [1.38, 0.62, 1.05] : base;
    return base;
  }
  const evActive = () => ev && ["sag", "fault", "intr", "swell"].includes(ev.k) && ev.t < +X.p.sagT / 1000 + 0.6;
  function itic(Upct, tms) { // ITIC/CBEMA муж: "ok" | "dmg" (хэт хүчдэл — эвдрэл) | "trip" (тасралт)
    if (Upct > 100) { const lim = tms < 1 ? 200 : tms < 3 ? 140 : tms < 500 ? 120 : 110; return Upct > lim ? "dmg" : "ok"; }
    const lim = tms <= 20 ? 0 : tms <= 500 ? 70 : tms <= 10000 ? 80 : 90; return Upct < lim ? "trip" : "ok";
  }
  function trigger() {
    const s = X.p.scn;
    if (["sag", "fault", "intr", "swell"].includes(s)) { ev = { k: s, t: 0, min: 1, max: 1 }; X.note("Үйл явдал: " + SCN[s]); X.step(1); }
    else if (s === "norm") X.note("Хэвийн горимд үйл явдал үүсгэх сонголт алга — хувилбар сонго");
    else { X.note(SCN[s] + " — тогтвортой гажуудал хэмжигдэж байна"); X.step(s === "flick" ? 3 : s === "unbal" ? 4 : 2); }
    dirty = true;
  }
  function closeEvent() {
    const U = ev.k === "swell" ? ev.max : ev.min, T = +X.p.sagT, cls = itic(U * 100, T), typ = ev.k === "swell" ? "Өсөлт (swell)" : U < 0.1 ? "Тасалдал" : "Уналт (sag/dip)";
    events.push({ U: U * 100, T, cls, typ }); if (events.length > 30) events.shift();
    X.row([typ, nf(U * 100, 1), nf(T, 0), cls === "ok" ? "тэсвэрлэнэ" : cls === "trip" ? "тоноглол тасарна" : "эвдрэл", SCN[ev.k]]);
    X.note(`${typ}: U = ${nf(U * 100, 1)} %, ${T} мс → ITIC: ${cls === "ok" ? "хэвийн муж" : cls === "trip" ? "доод муж — тоноглол унтарна" : "хориотой муж — эвдрэл"}`, cls !== "ok"); ev = null; dirty = true;
  }
  function weekly() {
    const st = steady(), n = 1008, Uv = [], Th = [], Pl = [], U2 = [], Fv = []; const p = PROF.res, s = X.p.scn;
    for (let i = 0; i < n; i++) { const h = (i / 6) % 24, ld = profAt(p, h), d = Math.floor(i / 144);
      Uv.push(230 * (1 + 0.012 - 0.045 * ld * (1 + 3 * st.k) + 0.008 * R.g() - (s === "sag" && d < 5 && (h > 7 && h < 9) ? 0.03 : 0)));
      Th.push(st.THDu * (0.55 + 0.45 * ld) * (1 + 0.08 * R.g())); U2.push(st.u2 * (0.5 + 0.5 * ld) * (1 + 0.1 * R.g()));
      Fv.push(50 + (s === "freq" ? 0.28 : 0.03) * R.g()); }
    for (let i = 0; i < 84; i++) { const h = (i * 2) % 24, on = s !== "flick" || (h >= 8 && h < 20); Pl.push((on ? st.pst : 0.15) * (0.85 + 0.15 * R())); }
    const q = (a, f) => { const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(f * b.length))]; };
    const uLo = q(Uv, 0.05), uHi = q(Uv, 0.95), uMin = Math.min(...Uv), uMax = Math.max(...Uv);
    week = [
      ["Хүчдэлийн түвшин (10 мин)", `95 %: ${nf(uLo, 1)}…${nf(uHi, 1)} В; бүгд ${nf(uMin, 1)}…${nf(uMax, 1)}`, "230 В ±10 % (95 %), +10/−15 % (100 %)", uLo >= 207 && uHi <= 253 && uMin >= 195.5 && uMax <= 253],
      ["THDu (10 мин)", `95 %: ${nf(q(Th, 0.95), 2)} %`, "≤ 8 % (95 %)", q(Th, 0.95) <= 8],
      ["Фликер Plt (2 ц)", `95 %: ${nf(q(Pl, 0.95), 2)}`, "≤ 1 (95 %)", q(Pl, 0.95) <= 1],
      ["Тэгш бус u₂ (10 мин)", `95 %: ${nf(q(U2, 0.95), 2)} %`, "≤ 2 % (95 %)", q(U2, 0.95) <= 2],
      ["Давтамж (10 с)", `99.5 %: ${nf(q(Fv, 0.005), 2)}…${nf(q(Fv, 0.995), 2)} Гц`, "50 Гц ±1 % (99.5 %), +4/−6 % (100 %)", q(Fv, 0.005) >= 49.5 && q(Fv, 0.995) <= 50.5],
    ];
    week.forEach((w) => X.row(["EN 50160", w[0], w[1], w[2], w[3] ? "хангана ✓" : "ХАНГАХГҮЙ ✗"]));
    week.hist = Th; X.step(5); const bad = week.filter((w) => !w[3]).length;
    X.result(`<b>EN 50160 долоо хоногийн үнэлгээ</b> (1008 × 10 минутын дундаж, 84 × 2 цагийн Plt): ${bad ? `<b>${bad} үзүүлэлт хангахгүй</b> — ${week.filter((w) => !w[3]).map((w) => w[0]).join(", ")}` : "<b>бүх үзүүлэлт хангана</b>"}. 95 %-ийн дүрэм: долоо хоногийн 10-минутын утгуудын 95 % хязгаарт багтах ёстой; богино хугацааны уналт, тасалдлыг тусад нь тоолж ITIC/EN 50160 ангиллаар тайлагнана.`);
    dirty = true;
  }

  /* ---- 3D ---- */
  const swb = new T.Group(); X.add(swb, -3.0, 0, -1.6); swb.add(cabinet(X, 3.0, 2.6, 0.8, "#cbd5e1", { doors: 2 }));
  const busC = ["#b45309", "#16a34a", "#dc2626"]; const bars = busC.map((c, i) => { const b = X.box(2.6, 0.08, 0.06, "#b87333", { m: 0.85, r: 0.3 }); b.position.set(0, 1.9 - i * 0.28, 0.46); swb.add(b); const t = X.box(0.1, 0.1, 0.07, c); t.position.set(-1.35, 1.9 - i * 0.28, 0.47); swb.add(t); return b; });
  [0, 1, 2].forEach((i) => { const m = new T.Mesh(new T.TorusGeometry(0.11, 0.035, 8, 20), X.mat("#facc15", { r: 0.5 })); m.rotation.y = Math.PI / 2; m.position.set(0.6, 1.94 - i * 0.28, 0.46); swb.add(m); });
  X.tag(swb, "0.4 кВ-ын хуваарилах самбар (PCC): L1, L2, L3 шин, уян гүйдлийн мэдрэгч (Rogowski/clamp), хүчдэлийн утас");
  const an = X.device({ w: 1.9, h: 1.3, d: 0.5, color: "#f59e0b", screen: { w: 1.6, h: 0.9, y: 0.75, bg: "#04110c", px: 560 } }); X.add(an.g, 0.4, 0.9, -0.2, -0.15); const st0 = X.box(1.2, 0.9, 0.6, "#475569"); X.add(st0, 0.4, 0, -0.2);
  X.tag(an.g, "PQ анализатор (IEC 61000-4-30 анги A): 3ф долгион, хагас үеийн RMS, гармоник, фликер, үйл явдлын бүртгэл");
  [0, 1, 2].forEach((i) => X.wire([-2.4, 1.94 - i * 0.28, -1.12], [0.0, 1.5, 0.05], busC[i], { sag: 0.4, r: 0.015 }));
  // ачаалал: VFD + хөдөлгүүр, нуман зуух, гагнуур, гэрлийн чийдэн
  const vfd = cabinet(X, 0.9, 1.8, 0.6, "#334155"); X.add(vfd, 3.0, 0, -1.6); X.tag(vfd, "Давтамж хувиргагч (VFD) — 6/12 импульсийн шулуутгагч эсвэл AFE");
  const mot = new T.Group(); X.add(mot, 3.0, 0, -0.4); const mb = X.cyl(0.32, 0.32, 0.9, "#2f6f9f", { seg: 20 }); mb.rotation.z = Math.PI / 2; mb.position.set(0, 0.4, 0); mot.add(mb); const sh = X.box(0.5, 0.05, 0.05, "#d1d5db", { m: 0.8 }); sh.position.set(0.6, 0.4, 0); mot.add(sh);
  const fur = new T.Group(); X.add(fur, 5.6, 0, -1.2); fur.add(X.cyl(0.8, 0.9, 1.0, "#57534e", { seg: 24 })); const lid = X.cyl(0.85, 0.85, 0.1, "#44403c", { seg: 24 }); lid.position.y = 1.0; fur.add(lid);
  const arcs = [-0.3, 0, 0.3].map((x) => { const e = X.cyl(0.07, 0.07, 1.2, "#9ca3af", { seg: 10 }); e.position.set(x, 1.0, 0); fur.add(e); const a = X.sphere(0.12, basic(X, { c: "#fff3b0", op: 0.9, add: true })); a.position.set(x, 0.95, 0); fur.add(a); return a; });
  X.tag(fur, "Нуман зуух 0.5 МВА — хүчдэлийн хэлбэлзэл (фликер) үүсгэгч");
  const wld = X.box(0.6, 0.7, 0.5, "#dc2626"); X.add(wld, 5.4, 0, 1.0); const spk = X.sphere(0.09, basic(X, { c: "#bfe3ff", op: 0.9, add: true })); X.add(spk, 5.4, 0.85, 1.35); spk.visible = false; X.tag(wld, "Нэг фазын гагнуурын трансформатор — тэгш бус ачаалал");
  const bulbM = own(X, "#fff7cc", { e: "#ffe08a", ei: 1.2 }); const bulb = X.sphere(0.16, bulbM); X.add(bulb, -0.8, 2.9, 0.8); const cord = rod(X, 0.01, "#111827"); seg(cord, -0.8, 4.0, 0.8, -0.8, 3.05, 0.8); X.g.add(cord);
  X.tag(bulb, "Улайсах чийдэн 60 Вт — гэрлийн урсгал ∝ U^3.4: хүчдэлийн хэлбэлзлийг нүдээр мэдрэх (фликерийн жишиг)");
  const bd = board(X, 6.4, 2.9, { px: 1300, y: 1.05 }); X.add(bd.g, -0.6, 0, -3.1); X.tag(bd.g, "Анализаторын программ: гармоникийн спектр (EN 50160 хязгаар), ITIC/CBEMA муруй, үзүүлэлтүүд");
  const lblA = X.label("", [0.4, 2.6, -0.2]);
  function wave(c, W, H) {
    const st = steady(), r = envRms(ev ? ev.t : -1), ph = [0, -TAU / 3, TAU / 3], col = ["#fbbf24", "#4ade80", "#f87171"], t0 = tT;
    c.strokeStyle = "#134e4a"; c.lineWidth = 1; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(0, H * i / 4 * 0.62); c.lineTo(W, H * i / 4 * 0.62); c.stroke(); }
    const hy = H * 0.31, ub = 1.5; ph.forEach((p, k) => { c.strokeStyle = col[k]; c.lineWidth = 2.5; c.beginPath();
      for (let x = 0; x <= W; x += 3) { const t = t0 + x / W * 0.04, w = W50 * t + p; let v = Math.sin(w); HO.forEach((h, i) => (v += st.Uh[i] / 100 * Math.sin(h * w + 0.3 * i))); v *= r[k] * (1 + (X.p.scn === "flick" ? 0.03 * Math.sin(TAU * 8.8 * t) * Math.min(1, st.pst) : 0));
        const y = hy - v / ub * hy * 0.9; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); });
    c.fillStyle = "#04110c"; c.fillRect(0, H * 0.62, W, H * 0.38);
    trend.forEach((tr, k) => { c.strokeStyle = col[k]; c.lineWidth = 2; c.beginPath(); tr.forEach((v, i) => { const x = i / 120 * W, y = H * 0.98 - (v - 0) / 150 * H * 0.34; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); });
    txt(c, `RMS: ${nf((trend[0].at(-1) || 100), 0)} / ${nf((trend[1].at(-1) || 100), 0)} / ${nf((trend[2].at(-1) || 100), 0)} %   f = ${nf(fNow, 3)} Гц`, 8, H * 0.66, { f: FM(15), c: "#a7f3d0" });
  }
  function paint(c, W, H) {
    const st = steady();
    txt(c, `PQ анализ · ${SCN[X.p.scn]} · S_k = ${X.p.ssc} МВА`, 18, 28, { f: F(24, 800) });
    const bw = (W * 0.46) / HO.length, y0 = H * 0.52, sc = (H * 0.38) / 8; txt(c, "Хүчдэлийн гармоник U_h, % (саарал — EN 50160 хязгаар)", 18, 62, { f: F(17, 700), c: "#475569" });
    HO.forEach((h, i) => { const x = 24 + i * bw, u = st.Uh[i], lim = ENL[h]; c.fillStyle = "#e2e8f0"; c.fillRect(x, y0 - lim * sc, bw * 0.7, lim * sc); c.fillStyle = u > lim ? "#dc2626" : "#2563eb"; c.fillRect(x + bw * 0.12, y0 - Math.min(u, 8) * sc, bw * 0.46, Math.min(u, 8) * sc);
      txt(c, String(h), x + bw * 0.35, y0 + 14, { f: F(16, 700), a: "center" }); txt(c, nf(u, 1), x + bw * 0.35, y0 - Math.min(u, 8) * sc - 12, { f: F(14, 700), a: "center", c: "#334155" }); });
    kv(c, 24, W * 0.48, y0 + 50, [["THDu / THDi", `${nf(st.THDu, 2)} % / ${nf(st.THDi, 1)} %`, st.THDu > 8 ? "#dc2626" : null], ["Pst (одоо)", nf(pstNow, 2), pstNow > 1 ? "#dc2626" : null], ["u₂ (урвуу дараалал)", `${nf(st.u2, 2)} %`, st.u2 > 2 ? "#dc2626" : null], ["Давтамж", `${nf(fNow, 3)} Гц`, Math.abs(fNow - 50) > 0.5 ? "#dc2626" : null]], 18, 30);
    gplot(c, W * 0.5, 44, W * 0.49, H - 50, [{ pts: [[0.1, 500], [1, 200], [3, 140], [3, 120], [500, 120], [500, 110], [1e5, 110]], c: "#dc2626", w: 3 }, { pts: [[0.1, 0], [20, 0], [20, 70], [500, 70], [500, 80], [1e4, 80], [1e4, 90], [1e5, 90]], c: "#2563eb", w: 3 }],
      { fs: 16, logx: true, xr: [0.1, 1e5], yr: [0, 220], xl: "үргэлжлэх хугацаа, мс", yl: "U, % (ITIC/CBEMA)", over: (sx, sy) => { events.forEach((e) => { c.fillStyle = e.cls === "ok" ? "#16a34a" : e.cls === "trip" ? "#f59e0b" : "#dc2626"; c.beginPath(); c.arc(sx(Math.max(0.1, e.T)), sy(e.U), 8, 0, TAU); c.fill(); });
        txt(c, "хориотой (эвдрэл)", sx(2), sy(190), { f: F(15, 700), c: "#dc2626" }); txt(c, "хэвийн муж", sx(60), sy(100), { f: F(15, 700), c: "#16a34a" }); txt(c, "тасралт", sx(60), sy(30), { f: F(15, 700), c: "#b45309" }); } });
  }
  const I = {
    title: "Цахилгаан эрчим хүчний чанар: PQ анализатор — хүчдэлийн уналт, өсөлт, тасалдал (ITIC/CBEMA), гармоник ба THD, фликер Pst, тэгш бус байдал, давтамж, EN 50160-ийн долоо хоногийн үнэлгээ",
    goal: "Хэрэглэгчийн холболтын цэг (PCC)-т <b>PQ анализатор</b> (IEC 61000-4-30) суурилуулж <b>хүчдэлийн уналт/өсөлт/тасалдал</b>-ыг бүртгэн <b>ITIC/CBEMA</b> муруйгаар тоноглолын тэсвэрийг үнэлэх; хувиргагчийн ачааллын <b>гармоникийн спектр, THD</b>-г сүлжээний богино залгааны чадлаас хамааруулах; нуман зуухны <b>фликер (Pst)</b>, нэг фазын ачааллын <b>тэгш бус байдал</b> (урвуу дараалал u₂), <b>давтамжийн хазайлт</b>-ыг хэмжих; <b>EN 50160</b>-ийн долоо хоногийн <b>95 %-ийн дүрэм</b>-ээр дүгнэлт гаргах. (cos φ нөхөлт, резонанс — «melec.pfc»-д.)",
    kit: ["PQ анализатор анги A (3 хүчдэл + 4 уян гүйдлийн мэдрэгч)", "0.4 кВ-ын хуваарилах самбар (PCC)", "Давтамж хувиргагч 6/12 импульс, AFE", "Нуман зуух, гагнуурын трансформатор", "EN 50160 / IEC 61000-2-2 стандарт"],
    theory: "<p><b>Уналт (dip/sag)</b> — U<sub>rms</sub> 90 %-иас доош 10 мс–1 мин; <b>тасалдал</b> &lt; 5 %; <b>өсөлт (swell)</b> &gt; 110 %. Хагас үеийн RMS U<sub>rms(1/2)</sub>-аар тодорхойлно. <b>ITIC</b>: 0 % – 20 мс, 70 % – 0.5 с, 80 % – 10 с хүртэл тоноглол ажиллах ёстой; 120 % (&lt; 0.5 с), 110 % (урт)-аас дээш — эвдрэлийн муж.</p>" +
      "<p><b>Гармоник</b>: 6 импульсийн шулуутгагч h = 6k ± 1 (I<sub>h</sub> ≈ I₁/h), 12 импульс — 11, 13…; U<sub>h</sub> ≈ (I<sub>h</sub>/I₁)·(S<sub>ач</sub>/S<sub>k</sub>)·h; THD = √(Σ U<sub>h</sub>²)/U₁. EN 50160: THDu ≤ 8 %, U₅ ≤ 6 %, U₇ ≤ 5 %.</p>" +
      "<p><b>Фликер</b>: P<sub>st</sub> (10 мин), P<sub>lt</sub> = ∛(Σ P<sub>st</sub>³/12); нуман зуухад P<sub>st</sub> ≈ K<sub>st</sub>·S<sub>зуух</sub>/S<sub>k</sub> (K<sub>st</sub> ≈ 50–80); P<sub>lt</sub> ≤ 1. <b>Тэгш бус</b>: u₂ = U₂/U₁·100 ≈ S<sub>1ф</sub>/S<sub>k</sub>·100 ≤ 2 %. <b>Давтамж</b>: 50 Гц ±1 % (жилийн 99.5 %).</p>" +
      "<p><b>EN 50160 үнэлгээ</b>: 1 долоо хоног, 10 минутын дундаж утгуудын 95 % хязгаарт багтвал хангана.</p>",
    safety: "Анализаторыг хүчдэлтэй самбарт холбохдоо CAT IV 600 В ангийн утас, уян гүйдлийн мэдрэгч хэрэглэж, тусгаарлагч бээлий, нүүрний хамгаалалт өмсөнө; хүчдэлийн утсыг гал хамгаалагчтай залгуураар холбоно.",
    steps: ["Анализаторыг PCC-д холбож хэвийн горимын долгион, RMS-ийг ажиглана", "Уналт/тасалдал/өсөлт үүсгэж ITIC муруй дээр үнэлнэ", "Хувиргагчийн гармоник ба THD-г S_k-ээс хамааруулж судална", "Нуман зуухны фликер Pst-ийг хэмжинэ", "Тэгш бус ачааллын u₂-ийг тодорхойлно", "EN 50160-ийн долоо хоногийн үнэлгээ хийнэ"],
    params: [
      { k: "scn", n: "Хувилбар (үйл явдал/эх үүсвэр)", opts: Object.entries(SCN), v: "sag" },
      { k: "ssc", n: "PCC-ийн богино залгааны чадал S_k", u: "МВА", min: 3, max: 100, step: 1, v: 20 },
      { k: "conv", n: "Хувиргагчийн төрөл", opts: [["6p", "6 импульс (DC ороомогтой)"], ["12p", "12 импульс"], ["afe", "AFE (идэвхтэй шулуутгагч)"]], v: "6p" },
      { k: "pnl", n: "Хувиргагчийн ачаалал", u: "кВА", min: 0, max: 800, step: 10, v: 300 },
      { k: "s1", n: "Нэг фазын ачаалал (гагнуур)", u: "кВА", min: 0, max: 400, step: 10, v: 150 },
      { k: "sagU", n: "Уналтын үлдэгдэл хүчдэл", u: "%", min: 0, max: 95, step: 1, v: 65 },
      { k: "sagT", n: "Үргэлжлэх хугацаа", u: "мс", min: 10, max: 3000, step: 10, v: 300 },
    ],
    actions: [{ k: "ev", n: "Үйл явдал үүсгэх", icon: "zap", pri: true }, { k: "week", n: "EN 50160 долоо хоног", icon: "timer" }, { k: "snap", n: "Спектр бүртгэх", icon: "rec" }, { k: "clr", n: "Үйл явдлыг цэвэрлэх", icon: "reset" }],
    chart: { x: "t, с", y: "U_rms(½), %", type: "line", series: [{ n: "L1", c: "#d97706" }, { n: "L2", c: "#16a34a" }, { n: "L3", c: "#dc2626" }], lines: [{ y: 90, n: "90 % (dip босго)", c: "#f59e0b" }, { y: 110, n: "110 %", c: "#dc2626" }] },
    cols: ["Төрөл / үзүүлэлт", "U, % / утга", "t, мс / хязгаар", "ITIC / дүгнэлт", "Тайлбар"],
    view: { pos: [0.4, 6.4, 12.2], target: [0.4, 1.6, -0.8] },
    reset() { ev = null; events = []; trend = [[], [], []]; week = null; tS = 0; X.plotClear(); X.result(null); X.step(0); dirty = true; },
    onParam(k) { if (k === "pnl" || k === "conv" || k === "ssc") X.step(2); dirty = true; },
    onAction(k, down) {
      if (down === false) return;
      if (k === "ev") trigger(); else if (k === "week") weekly();
      else if (k === "snap") { const st = steady(); X.row(["Спектр", `THDu ${nf(st.THDu, 2)} %`, `THDi ${nf(st.THDi, 1)} %`, HO.filter((h, i) => st.Uh[i] > ENL[h]).length ? "хязгаар хэтэрсэн ✗" : "✓", `${X.p.conv}, ${X.p.pnl} кВА / ${X.p.ssc} МВА, U5 = ${nf(st.Uh[0], 2)} %, U7 = ${nf(st.Uh[1], 2)} %`]); X.step(2); }
      else if (k === "clr") { events = []; X.clearRows(); dirty = true; }
    },
    tick(dt) {
      tT += dt; const st = steady();
      fNow = X.p.scn === "freq" ? 50 - 0.55 + 0.25 * Math.sin(tT * 0.7) + 0.03 * Math.sin(tT * 5) : 50 + 0.02 * Math.sin(tT * 0.3);
      pstNow = st.pst * (0.9 + 0.1 * Math.sin(tT * 0.5));
      if (ev) { ev.t += dt * 0.25; const r = envRms(ev.t); ev.min = Math.min(ev.min, ...r); ev.max = Math.max(ev.max, ...r); if (!evActive()) closeEvent(); dirty = true; }
      if (gS(dt)) { const r = envRms(ev ? ev.t : -1), fl = X.p.scn === "flick" ? 0.025 * Math.min(1.5, st.pst) * Math.sin(tT * 50) : 0, ub = X.p.scn === "unbal" ? st.u2 / 100 : 0;
        [0, 1, 2].forEach((k) => { const v = 100 * r[k] * (1 + fl + ub * [1, -0.5, -0.5][k]); trend[k].push(v); if (trend[k].length > 120) trend[k].shift(); }); tS += 0.1;
        X.plot(0, +tS.toFixed(1), +trend[0].at(-1).toFixed(2)); X.plot(1, +tS.toFixed(1), +trend[1].at(-1).toFixed(2)); X.plot(2, +tS.toFixed(1), +trend[2].at(-1).toFixed(2));
        an.scr.set((c, W, H) => wave(c, W, H)); setL(lblA, ev ? `● ҮЙЛ ЯВДАЛ: ${nf(Math.min(...r) * 100, 0)} %` : `THDu ${nf(st.THDu, 1)} % · Pst ${nf(pstNow, 2)}`); }
      // чийдэн, нуман зуух, хөдөлгүүр
      const rm = envRms(ev ? ev.t : -1)[0], fl2 = X.p.scn === "flick" ? 1 + 0.05 * Math.min(1.5, st.pst) * Math.sin(tT * 55) * Math.sin(tT * 3.1) : 1; bulbM.emissiveIntensity = 1.4 * Math.pow(Math.max(0, rm * fl2), 3.4);
      arcs.forEach((a, i) => { a.visible = X.p.scn === "flick"; a.scale.setScalar(0.6 + 0.6 * Math.abs(Math.sin(tT * (13 + i * 5)))); });
      mb.rotation.x += dt * (X.p.scn === "sag" && ev ? 3 : 14) * (+X.p.pnl > 0 ? 1 : 0);
      spk.visible = X.p.scn === "unbal" && +X.p.s1 > 0 && Math.sin(tT * 23) > 0.4;
      if (gT(dt) && dirty) { dirty = false; bd.scr.set((c, W, H) => paint(c, W, H)); }
    },
    read() {
      const st = steady(), r = envRms(ev ? ev.t : -1);
      return [["Хувилбар", SCN[X.p.scn]], ["U_rms L1/L2/L3", `${nf(r[0] * 230, 1)} / ${nf(r[1] * 230, 1)} / ${nf(r[2] * 230, 1)} В`], ["THDu", nf(st.THDu, 2), "%"], ["THDi (хувиргагч)", nf(st.THDi, 1), "%"], ["U₅ / U₇", `${nf(st.Uh[0], 2)} / ${nf(st.Uh[1], 2)} %`], ["Pst", nf(pstNow, 2)],
        ["u₂", nf(st.u2, 2), "%"], ["Давтамж", nf(fNow, 3), "Гц"], ["S_ач / S_k", nf(st.k * 100, 2), "%"], ["Бүртгэсэн үйл явдал", String(events.length)], ["ITIC зөрчил", String(events.filter((e) => e.cls !== "ok").length)], ["EN 50160", week ? (week.every((w) => w[3]) ? "хангана" : "хангахгүй") : "—"]];
    },
    busy: () => !!ev,
    snap: () => ({ events, week: week ? week.map((w) => w.slice()) : null }),
    load(s) { if (!s) return; events = Array.isArray(s.events) ? s.events : []; week = Array.isArray(s.week) ? s.week : null; dirty = true; },
  };
  shadow(X.g);
  return I;
};

/* ======================= loss — цахилгаан алдагдал, тоолуурын тэнцэл, оновчтой огтлол ======================= */
ME.loss = (X) => {
  const SIP = { 35: 0.868, 50: 0.641, 70: 0.443, 95: 0.320, 120: 0.253, 150: 0.206, 185: 0.164, 240: 0.125 }; // СИП-2 Al, Ом/км (20 °C)
  const TP = { S: 400, P0: 0.8, Pk: 5.5 }, TPs = { S: 160, P0: 0.41, Pk: 2.65 }, L10 = 5, r10 = 0.428, CE = 200, KN = 1.15; // KN — тэгш бус ачааллын (N утасны) нэмэгдэл
  const PRN = { ger: "Гэр хороолол (шөнийн халаагуур)", res: "Орон сууц", com: "Үйлчилгээ", ind: "Үйлдвэр" };
  const R = rng(8808);
  let res = null, bal = null, segN = -1, found = -1, view = "bars", dirty = true, gT = gate(5), sweepT = -1;
  const thSeg = () => 1 + Math.floor(rng(8808 + Math.round(+X.p.theft * 10))() * 4); // хулгайн холболттой сегмент (1–4)
  // ΔW-ийн тооцоо: S (мм²), опц — {volt}
  function calc(o = {}) {
    const S = o.S ?? +X.p.S04, L = (o.L ?? +X.p.L04) / 1000, hv = (o.volt ?? X.p.volt) === "10", p = PROF[X.p.prof] || PROF.ger, ps = profStats(p);
    const Pm = +X.p.pmax, cos = +X.p.cos, Q0 = Pm * Math.tan(Math.acos(cos)), Qn = Q0 - +X.p.qc, Sm = Math.hypot(Pm, Qn), U = 0.38;
    const Lv = hv ? L / 4 : L, r = SIP[S] * Lv, x = 0.08 * Lv, I = Sm / (SQ3 * U), dPl = KN * 3 * I * I * r / 3 / 1e3; // жигд тархсан ачаалал — 1/3
    const ntp = hv ? 2 : 1, tp = hv ? TPs : TP, beta = Sm / (ntp * tp.S), dPt = ntp * (tp.P0 + tp.Pk * beta * beta) - ntp * tp.P0, dP0 = ntp * tp.P0;
    const I10 = Sm / (SQ3 * 10), dP10 = 3 * I10 * I10 * r10 * L10 / 1e3 + (hv ? 3 * I10 * I10 * 0.603 * L / 2 / 1e3 : 0);
    const tau = ps.tau, Wl = dPl * tau, Wt = dP0 * 8760 + dPt * tau, W10 = dP10 * tau, Wkf = dPl / (ps.mx * ps.mx) * (ps.av * ps.av) * ps.kf * ps.kf * 8760 * 0.78; // k_ф арга
    const W = Pm * ps.Tmax, dU = (Pm * r / 2 + Qn * x / 2) / (U * U) / 1e3 * 100, Wtech = Wl + Wt + W10;
    const jec = ps.Tmax < 3000 ? 1.3 : ps.Tmax < 5000 ? 1.1 : 1.0, Sec = I / jec;
    return { S, L, hv, ps, Pm, Q0, Qn, Sm, I, r, dPl, dPt, dP0, dP10, Wl, Wt, W10, Wkf, W, Wtech, dU, beta, jec, Sec, tau, ntp };
  }
  const cost = (S, L) => (8 + 0.12 * S) * L / 1000; // сая ₮ (СИП, тулгуур, угсралт)
  function toc(S) { const c = calc({ S }); const ann = 1 / pvf(0.1, 25); return { S, cap: cost(S, +X.p.L04) * ann, los: c.Wl * CE / 1e6, tot: cost(S, +X.p.L04) * ann + c.Wl * CE / 1e6, c }; }
  function setView(v) {
    view = v;
    if (v === "toc") { X.bars(null); X.chartCfg({ x: "Огтлол S, мм²", y: "Жилийн зардал, сая ₮", type: "both", series: [{ n: "Нийт", c: "#0f172a" }, { n: "Хөрөнгө (аннуитет)", c: "#2563eb" }, { n: "Алдагдал", c: "#e11d48" }], lines: [], xr: [30, 250] });
      const pts = Object.keys(SIP).map((s) => toc(+s)); X.plotSet(0, pts.map((p) => [p.S, +p.tot.toFixed(3)])); X.plotSet(1, pts.map((p) => [p.S, +p.cap.toFixed(3)])); X.plotSet(2, pts.map((p) => [p.S, +p.los.toFixed(3)])); }
    else { X.chartCfg({ x: "Алдагдлын бүрдүүлэгч", y: "ΔW, МВт·ц/жил", type: "line", series: [{ n: "" }], lines: [], xr: undefined }); bars(); }
  }
  function bars() { if (view !== "bars" || !res) return; const b = [["0.4 кВ шугам", res.Wl / 1e3, "#e11d48"], ["Тр. ХЯ", res.dP0 * 8760 / 1e3, "#f59e0b"], ["Тр. БЗ", (res.Wt - res.dP0 * 8760) / 1e3, "#d97706"], ["10 кВ шугам", res.W10 / 1e3, "#2563eb"]]; if (bal) b.push(["Арилжааны", Math.max(0, bal.comm) / 1e3, "#7c3aed"]); X.bars(b.map((q) => [q[0], +q[1].toFixed(2), q[2]])); }
  function compute(rec) {
    res = calc(); dirty = true; bars();
    if (rec) { const c = res;
      X.row(["0.4 кВ шугам (τ арга)", `${c.hv ? "4 × " : ""}${nf(c.L * 1000 / (c.hv ? 4 : 1), 0)} м, СИП ${c.S}`, nf(c.dPl, 2), nf(c.Wl / 1e3, 2), nf(c.Wl / c.W * 100, 2), `τ = ${nf(c.tau, 0)} ц`]);
      X.row(["0.4 кВ шугам (k_ф арга)", "—", "—", nf(c.Wkf / 1e3, 2), nf(c.Wkf / c.W * 100, 2), `k_ф = ${nf(c.ps.kf, 3)}, k_з = ${nf(c.ps.kz, 2)}`]);
      X.row([`Трансформатор ${c.ntp}×${c.hv ? TPs.S : TP.S} кВА`, `β = ${nf(c.beta, 2)}`, nf(c.dP0 + c.dPt, 2), nf(c.Wt / 1e3, 2), nf(c.Wt / c.W * 100, 2), `ХЯ ${nf(c.dP0 * 8760 / 1e3, 2)} + БЗ ${nf((c.Wt - c.dP0 * 8760) / 1e3, 2)}`]);
      X.row(["10 кВ шугам АС-70", `${L10} км${c.hv ? " + салбар" : ""}`, nf(c.dP10, 3), nf(c.W10 / 1e3, 3), nf(c.W10 / c.W * 100, 3), "—"]);
      X.row(["НИЙТ техникийн", `W = ${nf(c.W / 1e3, 0)} МВт·ц`, "—", nf(c.Wtech / 1e3, 2), nf(c.Wtech / c.W * 100, 2), `ΔU = ${nf(c.dU, 1)} %`]);
      X.step(1); X.step(2); if (+X.p.qc > 0) X.step(5); if (c.hv) X.step(6);
      X.result(`<b>Техникийн алдагдал</b>: ${nf(c.Wtech / 1e3, 2)} МВт·ц/жил (${nf(c.Wtech / c.W * 100, 2)} %) — үүнээс 0.4 кВ шугам ${nf(c.Wl / c.Wtech * 100, 0)} %, трансформатор ${nf(c.Wt / c.Wtech * 100, 0)} %. τ = (0.124 + T<sub>max</sub>/10⁴)²·8760 = ${nf(c.tau, 0)} ц (T<sub>max</sub> = ${nf(c.ps.Tmax, 0)} ц); k<sub>ф</sub> аргаар ${nf(c.Wkf / 1e3, 2)} МВт·ц (зөрүү ${nf((c.Wkf / c.Wl - 1) * 100, 0)} %). Шугамын төгсгөлийн ΔU = ${nf(c.dU, 1)} %${c.dU > 10 ? " — <b>10 %-иас их</b>" : ""}.`); }
  }
  function balance() {
    const c = calc(), th = +X.p.theft / 100, m = 30 / 365, Wtrue = c.W * m, Win = (Wtrue + c.Wtech * m) * (1 + 0.003 * R.g()), Wbill = Wtrue * (1 - th) * (1 + 0.004 * R.g());
    const tot = Win - Wbill, comm = tot - c.Wtech * m; bal = { Win, Wbill, tot, comm: comm / m, totP: tot / Win * 100 };
    X.row(["Тоолуурын тэнцэл (30 хоног)", `W_орсон = ${nf(Win / 1e3, 2)} МВт·ц`, `W_тооцоо = ${nf(Wbill / 1e3, 2)}`, nf(tot / 1e3, 2), nf(tot / Win * 100, 2), `техникийн ${nf(c.Wtech * m / 1e3, 2)}, арилжааны ${nf(comm / 1e3, 2)} МВт·ц`]);
    X.step(3); bars(); dirty = true;
    X.result(`<b>Тоолуурын тэнцэл</b>: нийт алдагдал ΔW = W<sub>орсон</sub> − W<sub>тооцоо</sub> = ${nf(tot / 1e3, 2)} МВт·ц (${nf(tot / Win * 100, 1)} %). Тооцоолсон техникийн алдагдал ${nf(c.Wtech * m / 1e3, 2)} МВт·ц → <b>арилжааны (техникийн бус) алдагдал ≈ ${nf(comm / 1e3, 2)} МВт·ц (${nf(comm / Win * 100, 1)} %)</b>: тоолуургүй холболт, тоолуурын алдаа, тооцооны алдаа. ${comm / Win > 0.02 ? "Сегментийн тэнцлээр хулгайн цэгийг хайх шаардлагатай." : "Хэвийн хэмжээнд."}`);
  }
  // тулгуур s дээр хавчаараар хэмжсэн гүйдэл ↔ доош талын ухаалаг тоолууруудын нийлбэр (ачаалал жигд тархсан)
  function hunt() {
    segN = segN >= 4 ? 1 : segN + 1; sweepT = 0; const ts = thSeg(), th = +X.p.theft / 100, c = calc(), Il = c.I * (1 - th), Iill = c.I * th;
    const Ib = Il * (5 - segN) / 4, Im = (Ib + (segN <= ts ? Iill : 0)) * (1 + 0.004 * R.g()), d = (Im - Ib) / Im * 100;
    X.row([`Тулгуур ${segN}: хавчаарт амперметр`, `I_хэмж = ${nf(Im, 1)} А`, `ΣI_тоолуур = ${nf(Ib, 1)} А`, "—", nf(d, 1), d > 2 ? "зөрүүтэй ✗" : "тэнцүү ✓"]); X.step(3);
    if (th > 0 && ((d <= 2 && segN === ts + 1) || (d > 2 && segN === 4 && ts === 4))) { found = ts; X.note(`Тоолуургүй холболт ${ts}–${ts + 1}-р тулгуурын хооронд илэрлээ!`, true); X.step(4); }
    else if (segN === 4 && th === 0) X.note("Бүх сегментийн тэнцэл хэвийн — тоолуургүй холболт алга");
    dirty = true;
  }
  function optimal() {
    setView("toc"); const pts = Object.keys(SIP).map((s) => toc(+s)), best = pts.reduce((a, p) => (p.tot < a.tot ? p : a)), c = calc(), Sj = Object.keys(SIP).map(Number).find((s) => s >= c.Sec) || 240;
    X.row(["Оновчтой огтлол", `I_max = ${nf(c.I, 1)} А`, `j_эд = ${c.jec} А/мм²`, `S_j = ${nf(c.Sec, 0)} → ${Sj} мм²`, "—", `TOC мин: ${best.S} мм² (${nf(best.tot, 2)} сая ₮/жил)`]);
    X.step(5); X.result(`<b>Утасны оновчтой огтлол:</b> эдийн засгийн гүйдлийн нягтын аргаар S = I<sub>max</sub>/j<sub>эд</sub> = ${nf(c.I, 1)}/${c.jec} = ${nf(c.Sec, 0)} мм² → стандарт <b>${Sj} мм²</b> (T<sub>max</sub> = ${nf(c.ps.Tmax, 0)} ц). Жилийн нийт зардлын (хөрөнгө·аннуитет + алдагдал·${CE} ₮/кВт·ц) хамгийн бага нь <b>${best.S} мм²</b>. Сонгосон ${X.p.S04} мм²-д алдагдал ${nf(toc(+X.p.S04).los, 2)} сая ₮/жил.`);
  }

  /* ---- 3D: тулгуурын шугам, гэрүүд, КТП ---- */
  const gr = X.box(15.6, 0.05, 6.6, "#a3b18a", { r: 0.95 }); X.add(gr, 0, 0, 0.1);
  const ktp = kiosk(X, { w: 1.3, h: 1.2, d: 0.9 }); X.add(ktp.g, -6.2, 0, -0.6); X.tag(ktp.body, "КТП 10/0.4 кВ 400 кВА: техникийн тооцооны (тэнцлийн) тоолуур, ХЯ + β²·БЗ алдагдал");
  const P10 = [-7.6, -6.9].map((x) => { const p = pole(X, 2.6); X.add(p.g, x, 0, -2.2); return p; });
  const PX = [-5.2, -3.3, -1.4, 0.5, 2.4, 4.3, 6.2], poles = PX.map((x) => { const p = pole(X, 2.2); X.add(p.g, x, 0, -0.6); X.tag(p.g, "0.4 кВ-ын тулгуур, СИП-2 өөрөө даах тусгаарлагдсан утас"); return p; });
  const lineM = own(X, "#1f2937", { e: "#ef4444", ei: 0, r: 0.6 }), spans = [];
  for (let i = 0; i < PX.length; i++) { const x0 = i ? PX[i - 1] : -6.2, y0 = i ? 2.12 : 1.1; const t = rod(X, 0.035, lineM); seg(t, x0, y0, -0.6, PX[i], 2.12, -0.6); X.g.add(t); spans.push(t); }
  const pls = pulses(X, [[-6.2, 1.2, -0.6]].concat(PX.map((x) => [x, 2.2, -0.6])), 22, 0.045); X.g.add(pls.mesh);
  const gers = [], gx = [-4.3, -2.4, -0.5, 1.4, 3.3, 5.2]; gx.forEach((x, i) => [0.9, 2.0].forEach((z, j) => { const g = new T.Group(); X.add(g, x + (j ? 0.35 : -0.25), 0, z); g.add(X.cyl(0.42, 0.42, 0.42, "#f8fafc", { seg: 20 })); const rf = X.cyl(0.08, 0.46, 0.3, "#e2e8f0", { seg: 20 }); rf.position.y = 0.42; g.add(rf);
    const mt = X.box(0.14, 0.18, 0.06, "#64748b"); mt.position.set(0, 0.3, 0.43); g.add(mt); gers.push(g); X.tag(g, "Хэрэглэгч (гэр) — ухаалаг тоолууртай, шөнийн цахилгаан халаагуур"); }));
  const hook = rod(X, 0.012, "#b91c1c"); X.g.add(hook); const hookGer = new T.Group(); X.g.add(hookGer); hookGer.add(X.cyl(0.36, 0.36, 0.36, "#fde68a", { seg: 18 })); const hr = X.cyl(0.06, 0.4, 0.26, "#fcd34d", { seg: 18 }); hr.position.y = 0.36; hookGer.add(hr);
  X.tag(hookGer, "Тоолуургүй (хууль бус) холболт — арилжааны алдагдал"); const hookM = X.sphere(0.2, basic(X, { c: "#f43f5e", op: 0.0, add: true })); X.g.add(hookM);
  const clampG = new T.Group(); X.g.add(clampG); clampG.add(X.box(0.16, 0.36, 0.08, "#facc15")); const jaw = new T.Mesh(new T.TorusGeometry(0.1, 0.025, 6, 16), X.mat("#1f2937")); jaw.position.y = 0.26; clampG.add(jaw); X.tag(clampG, "Хавчаарт амперметр — сегментийн гүйдлийн тэнцэл");
  const bd = board(X, 6.2, 2.7, { px: 1200, y: 1.0 }); X.add(bd.g, 2.4, 0, -3.0); X.tag(bd.g, "Алдагдлын тайлан: элементүүдийн ΔP, ΔW, хоногийн гүйдэл, тэнцэл");
  const lblE = X.label("", [4.3, 2.9, -0.6]);
  function paint(c, W, H) {
    const k = res; if (!k) return;
    txt(c, `Алдагдлын тооцоо · ${PRN[X.p.prof]} · СИП-2 ${k.S} мм², ${X.p.L04} м${k.hv ? " (10 кВ гүнзгий оруулга)" : ""}`, 18, 28, { f: F(23, 800) });
    const p = PROF[X.p.prof] || PROF.ger; gplot(c, 8, 44, W * 0.5, H * 0.56, [{ pts: p.map((v, h) => [h, v * k.I]), c: "#2563eb", fill: true }, { pts: p.map((v, h) => [h, 3 * KN * (v * k.I) ** 2 * k.r / 3 / 1e3 * 20]), c: "#e11d48", w: 2 }], { fs: 16, xr: [0, 23], xl: "цаг", yl: "I, А · ΔP×20, кВт" });
    const items = [["0.4 кВ шугам", k.Wl, "#e11d48"], ["Тр. ХЯ", k.dP0 * 8760, "#f59e0b"], ["Тр. БЗ", k.Wt - k.dP0 * 8760, "#d97706"], ["10 кВ", k.W10, "#2563eb"]].concat(bal ? [["Арилжааны", Math.max(0, bal.comm), "#7c3aed"]] : []), mx = Math.max(...items.map((q) => q[1]), 1);
    items.forEach((q, i) => { const y = H * 0.66 + i * 30, w = (W * 0.24) * q[1] / mx; txt(c, q[0], 18, y, { f: F(17, 700) }); c.fillStyle = q[2]; c.fillRect(150, y - 10, w, 20); txt(c, `${nf(q[1] / 1e3, 2)} МВт·ц`, 158 + w, y, { f: FM(16) }); });
    kv(c, W * 0.56, W - 18, 76, [["P_max / I_max", `${nf(k.Pm, 0)} кВт / ${nf(k.I, 0)} А`], ["Q (нөхөлтийн дараа)", `${nf(k.Qn, 0)} квар`], ["T_max / τ", `${nf(k.ps.Tmax, 0)} / ${nf(k.tau, 0)} ц`], ["k_з / k_ф", `${nf(k.ps.kz, 2)} / ${nf(k.ps.kf, 3)}`], ["ΔP_max шугам", `${nf(k.dPl, 2)} кВт`], ["ΔU төгсгөлд", `${nf(k.dU, 1)} %`, k.dU > 10 ? "#dc2626" : null],
      ["W жилд", `${nf(k.W / 1e3, 0)} МВт·ц`], ["Техникийн ΔW", `${nf(k.Wtech / 1e3, 2)} (${nf(k.Wtech / k.W * 100, 1)} %)`], ["Тэнцлийн ΔW", bal ? `${nf(bal.totP, 1)} %` : "—", bal && bal.totP > 12 ? "#dc2626" : null], ["S_эд (j_эд)", `${nf(k.Sec, 0)} мм² (${k.jec})`]], 18, 31);
  }
  function draw3d() {
    const k = res; if (!k) return; const ld = clamp(k.I / (SIP[k.S] ? 60 + 2.2 * k.S : 200), 0, 1.6); lineM.emissiveIntensity = 0.15 + 1.2 * Math.max(0, ld - 0.4);
    pls.set(true, 0.6 + 2 * Math.min(1.4, ld)); const ts = thSeg(), th = +X.p.theft > 0; hook.visible = hookGer.visible = th;
    if (th) { const x = (PX[ts] + PX[ts + 1]) / 2; seg(hook, x, 2.05, -0.6, x + 0.2, 0.5, 1.4); hookGer.position.set(x + 0.2, 0, 1.45); hookM.position.set(x, 2.1, -0.6); hookM.material.opacity = found === ts ? 0.7 : 0; }
    else hookM.material.opacity = 0;
    clampG.visible = segN > 0; if (segN > 0) clampG.position.set(PX[segN] + 0.35, 1.5, -0.45);
    setL(lblE, `Төгсгөл: ΔU = ${nf(k.dU, 1)} %`); bd.scr.set((c, W, H) => paint(c, W, H));
  }
  const I = {
    title: "Цахилгаан алдагдал ба үр ашиг: 0.4/10 кВ шугам, трансформаторын алдагдал (τ, k_ф), техникийн ба арилжааны алдагдал (тоолуурын тэнцэл), хүчдэлийн түвшин өсгөх, утасны оновчтой огтлол, нөхөлт",
    goal: "Гэр хорооллын 0.4 кВ-ын агаарын шугам (СИП-2) ба КТП-ийн <b>жилийн цахилгаан энергийн алдагдал</b>-ыг <b>хамгийн их алдагдлын хугацаа τ</b> ба <b>хэлбэрийн коэффициент k<sub>ф</sub></b>-ийн аргаар тооцож харьцуулах; трансформаторын <b>ХЯ + β²·БЗ</b> алдагдлыг тодорхойлох; <b>тоолуурын тэнцэл</b>-ээр нийт ба <b>арилжааны</b> алдагдлыг ялгаж, сегментийн тэнцлээр тоолуургүй холболтыг илрүүлэх; <b>эдийн засгийн гүйдлийн нягт</b> ба жилийн зардлын аргаар утасны оновчтой огтлол сонгох; <b>10 кВ-ыг гүнзгий оруулах</b>, <b>реактив чадлын нөхөлт</b>-ийн үр нөлөөг үнэлэх.",
    kit: ["КТП 10/0.4 кВ 400 кВА, техникийн тооцооны тоолуур", "0.4 кВ СИП-2 шугам, 7 тулгуур, 12 хэрэглэгч (ухаалаг тоолуур)", "Хавчаарт амперметр", "Конденсаторын батерей 0.4 кВ", "Алдагдлын тооцооны программ"],
    theory: "<p><b>Шугамын алдагдал</b>: ΔP = 3I²R (жигд тархсан ачаалалд ΔP = I²R, өөрөөр хэлбэл 1/3), тэгш бус фазын ачааллын нэмэгдэл K<sub>нс</sub> ≈ 1.1–1.2. <b>Энерги</b>: ΔW = ΔP<sub>max</sub>·τ, τ = (0.124 + T<sub>max</sub>/10⁴)²·8760; эсвэл ΔW = ΔP<sub>ср</sub>·k<sub>ф</sub>²·T, k<sub>ф</sub> = √(P²<sub>ср</sub>)/P<sub>ср</sub>.</p>" +
      "<p><b>Трансформатор</b>: ΔW<sub>T</sub> = P<sub>0</sub>·8760 + P<sub>k</sub>·β²·τ. <b>Техникийн</b> алдагдал = шугам + трансформатор; <b>тэнцлийн</b> (нийт) = W<sub>орсон</sub> − W<sub>тооцоо</sub>; <b>арилжааны</b> = нийт − техникийн (хулгай, тоолуурын алдаа, тооцоо).</p>" +
      "<p><b>Хүчдэл өсгөх</b>: ижил чадалд I ∝ 1/U → ΔP ∝ 1/U²; 10 кВ-ыг ачааллын төв рүү оруулж 0.4 кВ-ын шугамыг богиносгоно (ХЯ нэмэгдэнэ). <b>Нөхөлт</b>: ΔP ∝ (P² + (Q − Q<sub>c</sub>)²)/U². <b>Эдийн засгийн гүйдлийн нягт</b> (ПУЭ): Al утас T<sub>max</sub> &lt; 3000 ц — 1.3, 3000–5000 — 1.1, &gt; 5000 — 1.0 А/мм²; S<sub>эд</sub> = I<sub>max</sub>/j<sub>эд</sub>. Жилийн зардал Z = E·K + ΔW·c → min.</p>",
    safety: "0.4 кВ-ын агаарын шугамд хэмжилт хийхдээ шатаар авирч, хамгаалалтын бүс, диэлектрик бээлий хэрэглэнэ; хууль бус холболтыг зөвхөн хүчдэлгүй болгосны дараа, цагдаа/хяналтын байгууллагын төлөөлөлтэй салгана.",
    steps: ["Ачааллын график, T_max, τ, k_ф-ийг тодорхойлно", "Шугам, трансформатор, 10 кВ-ын алдагдлыг тооцно", "Сарын тоолуурын тэнцлээр техникийн ба арилжааны алдагдлыг ялгана", "Сегментийн тэнцлээр тоолуургүй холболтыг илрүүлнэ", "Нөхөлт ба оновчтой огтлолын үр нөлөөг тооцно", "Хүчдэлийн түвшин өсгөх (10 кВ гүнзгий оруулах) хувилбарыг харьцуулна"],
    params: [
      { k: "prof", n: "Ачааллын график", opts: Object.entries(PRN), v: "ger" },
      { k: "pmax", n: "P_max (0.4 кВ)", u: "кВт", min: 30, max: 350, step: 5, v: 80 },
      { k: "cos", n: "cos φ", min: 0.75, max: 0.99, step: 0.01, v: 0.9 },
      { k: "S04", n: "СИП-2 огтлол", opts: Object.keys(SIP).map((s) => [s, `4×${s} мм² (r = ${SIP[s]} Ом/км)`]), v: "70" },
      { k: "L04", n: "0.4 кВ шугамын урт", u: "м", min: 100, max: 1500, step: 50, v: 600 },
      { k: "theft", n: "Тоолуургүй хэрэглээ", u: "%", min: 0, max: 20, step: 0.5, v: 6 },
      { k: "qc", n: "Нөхөлт Q_c (0.4 кВ)", u: "квар", min: 0, max: 150, step: 5, v: 0 },
      { k: "volt", n: "Түгээх хүчдэлийн схем", opts: [["0.4", "Уламжлалт: 0.4 кВ урт шугам"], ["10", "10 кВ гүнзгий оруулга + 2×160 кВА"]], v: "0.4" },
    ],
    actions: [{ k: "calc", n: "Алдагдал тооцох", icon: "check", pri: true }, { k: "bal", n: "Тоолуурын тэнцэл (сар)", icon: "rec" }, { k: "hunt", n: "Сегментийн тэнцэл (хавчаар)", icon: "search" }, { k: "opt", n: "Оновчтой огтлол", icon: "board" }, { k: "cmp", n: "0.4 ↔ 10 кВ харьцуулах", icon: "shuffle" }],
    chart: { x: "Алдагдлын бүрдүүлэгч", y: "ΔW, МВт·ц/жил", type: "line", series: [{ n: "" }] },
    cols: ["Элемент / хэмжилт", "Параметр", "ΔP_max, кВт", "ΔW, МВт·ц", "ΔW, %", "Тайлбар"],
    view: { pos: [-0.4, 6.4, 12.4], target: [-0.4, 1.4, -0.4] },
    reset() { bal = null; segN = -1; found = -1; sweepT = -1; X.plotClear(); X.result(null); compute(false); setView("bars"); X.step(0); },
    onParam(k) { if (k === "theft") { found = -1; bal = null; } compute(false); if (view === "toc") setView("toc"); },
    onAction(k, down) {
      if (down === false) return;
      if (k === "calc") { setView("bars"); compute(true); } else if (k === "bal") { setView("bars"); balance(); } else if (k === "hunt") hunt(); else if (k === "opt") optimal();
      else if (k === "cmp") { const a = calc({ volt: "0.4" }), b = calc({ volt: "10" }); [[a, "0.4 кВ урт шугам"], [b, "10 кВ + 2×160 кВА"]].forEach(([c, n]) => X.row([n, `ΔU = ${nf(c.dU, 1)} %`, nf(c.dPl + c.dPt + c.dP0 + c.dP10, 2), nf(c.Wtech / 1e3, 2), nf(c.Wtech / c.W * 100, 2), `шугам ${nf(c.Wl / 1e3, 2)}, тр. ${nf(c.Wt / 1e3, 2)}`])); X.step(5);
        X.result(`<b>Хүчдэлийн түвшин өсгөх:</b> 10 кВ-ыг гүнзгий оруулснаар 0.4 кВ-ын шугамын алдагдал ${nf(a.Wl / 1e3, 2)} → ${nf(b.Wl / 1e3, 2)} МВт·ц, ΔU ${nf(a.dU, 1)} → ${nf(b.dU, 1)} %; харин хоёр трансформаторын ХЯ ${nf(a.dP0 * 8760 / 1e3, 2)} → ${nf(b.dP0 * 8760 / 1e3, 2)} МВт·ц болж өснө. Нийт техникийн алдагдал ${nf(a.Wtech / a.W * 100, 1)} % → <b>${nf(b.Wtech / b.W * 100, 1)} %</b>.`); }
      dirty = true;
    },
    tick(dt) { pls.tick(dt); if (sweepT >= 0) { sweepT += dt; jaw.rotation.y += dt * 3; if (sweepT > 2) sweepT = -1; } if (gT(dt) && dirty) { dirty = false; draw3d(); } },
    read() {
      const k = res; if (!k) return [];
      return [["I_max (0.4 кВ)", nf(k.I, 1), "А"], ["T_max / τ", `${nf(k.ps.Tmax, 0)} / ${nf(k.tau, 0)} ц`], ["k_ф", nf(k.ps.kf, 3)], ["ΔP_max шугам", nf(k.dPl, 2), "кВт"], ["ΔW шугам (τ / k_ф)", `${nf(k.Wl / 1e3, 2)} / ${nf(k.Wkf / 1e3, 2)} МВт·ц`], ["ΔW трансформатор", nf(k.Wt / 1e3, 2), "МВт·ц"],
        ["Техникийн алдагдал", nf(k.Wtech / k.W * 100, 2), "%"], ["Тэнцлийн алдагдал", bal ? nf(bal.totP, 2) : "—", bal ? "%" : ""], ["Арилжааны", bal ? nf(bal.comm / k.W * 100, 2) : "—", bal ? "%" : ""], ["ΔU төгсгөл", nf(k.dU, 1), "%"], ["S_эд", nf(k.Sec, 0), "мм²"], ["Хулгай илэрсэн", found > 0 ? `сегмент ${found}` : "—"]];
    },
    busy: () => sweepT >= 0,
    snap: () => ({ bal, seg: segN, found, view }),
    load(s) { if (!s) return; bal = s.bal || null; segN = Number.isInteger(s.seg) ? s.seg : -1; found = Number.isInteger(s.found) ? s.found : -1; compute(false); setView(s.view === "toc" ? "toc" : "bars"); },
  };
  shadow(X.g);
  return I;
};

/* ======================= plan — түгээх сүлжээний төлөвлөлт (байршил, фидер, найдвартай байдал, NPV) ======================= */
ME.plan = (X) => {
  const KM = 0.25; // 1 нэгж = 250 м
  // хорооллын ачааллын цэг: [x, z, P кВт, нэр]
  const LD = [[-5, -1.6, 1300, "Худалдааны төв"], [-3, -1.6, 700, "Орон сууц А"], [-1, -1.6, 950, "Сургууль, цэцэрлэг"], [1, -1.6, 550, "Орон сууц Б"], [3, -1.6, 900, "Оффис"], [5, -1.6, 650, "Орон сууц В"],
    [-5, 1.6, 600, "Орон сууц Г"], [-3, 1.6, 1200, "Эмнэлэг"], [-1, 1.6, 500, "Орон сууц Д"], [1, 1.6, 800, "Орон сууц Е"], [3, 1.6, 1050, "Үйлдвэр"], [5, 1.6, 550, "Орон сууц Ж"], [-3, 0, 400, "Спорт заал"], [3, 0, 700, "Зах"]];
  const VAR = { A: "A: 1 ДС, 2 радиал фидер (нөөцгүй)", B: "B: 1 ДС, 2 фидер + нөөц холболт (NOP, RMU)", C: "C: 2 ДС (баруун, зүүн), 4 фидер + нөөц" };
  const COL = ["#2563eb", "#16a34a", "#9333ea", "#ea580c"], CAP = { sub: 6500, km: 450, rmu: 60 }, LAM = 0.06, LAMe = 0.015, REP = 8, CE = 200; // сая ₮, 1/(км·жил), ц, ₮/кВт·ц
  const prof = PROF.res.map((v, i) => 0.6 * v + 0.4 * PROF.com[i]), ps = profStats(prof);
  const md = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  const R = rng(9909);
  let net = null, cmp = null, flt = null, dirty = true, gT = gate(5), simH = 0;
  // фидер чиглүүлэх: ачааллыг ДС-д хуваарилж өнцгөөр 2 бүлэг (тэнцүү чадал), бүлэг бүрт Манхэттэн MST (Прим)
  function route(v) {
    const subs = v === "C" ? [[-4, 0], [4, 0]] : [[+X.p.sx, +X.p.sz]], feeders = [];
    subs.forEach((s, si) => {
      const mine = LD.map((d, i) => i).filter((i) => subs.length === 1 || md(LD[i], s) <= md(LD[i], subs[1 - si]));
      mine.sort((a, b) => Math.atan2(LD[a][1] - s[1], LD[a][0] - s[0]) - Math.atan2(LD[b][1] - s[1], LD[b][0] - s[0]));
      // өнцгийн дарааллыг тэнцүү чадлаар хоёр хуваах (тасралтын цэгийг хамгийн их зайтай хоёр хөрш хооронд)
      const tot = sum(mine.map((i) => LD[i][2])); let best = null;
      for (let st = 0; st < mine.length; st++) { const rot = mine.slice(st).concat(mine.slice(0, st)); let acc = 0, k = 0; while (k < rot.length && acc + LD[rot[k]][2] <= tot / 2) acc += LD[rot[k++]][2]; const d = Math.abs(tot / 2 - acc); if (!best || d < best.d) best = { d, g: [rot.slice(0, Math.max(1, k)), rot.slice(Math.max(1, k))] }; }
      best.g.filter((g) => g.length).forEach((g) => {
        const nodes = [s].concat(g.map((i) => [LD[i][0], LD[i][1]])), inT = [true].concat(g.map(() => false)), par = Array(nodes.length).fill(-1), dist = nodes.map((p) => md(p, s));
        for (let it = 1; it < nodes.length; it++) { let b = -1; for (let j = 0; j < nodes.length; j++) if (!inT[j] && (b < 0 || dist[j] < dist[b])) b = j; inT[b] = true; for (let j = 0; j < nodes.length; j++) if (!inT[j] && md(nodes[j], nodes[b]) < dist[j]) { dist[j] = md(nodes[j], nodes[b]); par[j] = b; } if (par[b] < 0) par[b] = 0; }
        feeders.push({ sub: si, nodes, ids: [-1].concat(g), par, c: COL[feeders.length % 4] });
      });
    });
    const ties = [];
    if (v !== "A") { const pairs = v === "B" ? [[0, 1]] : [[0, 1], [2, 3], [1, 2]].filter(([a, b]) => feeders[a] && feeders[b]);
      pairs.forEach(([a, b]) => { let best = null; feeders[a].nodes.forEach((p, i) => i && feeders[b].nodes.forEach((q, j) => { if (j && (!best || md(p, q) < best.d)) best = { d: md(p, q), p, q, a, b }; })); if (best) ties.push(best); }); }
    return { v, subs, feeders, ties };
  }
  // тооцоо: урт, хөрөнгө, ачааллын урсгал (BFS), найдвартай байдал, NPV
  function evaluate(v) {
    const N = route(v), tsw = +X.p.auto, g = +X.p.grow / 100, r = +X.p.rate / 100, voll = +X.p.voll; let Lc = 0, Pl = 0, umin = 99, kmax = 0, rel = { s1: 0, s2: 0, ens: 0, n: 0 };
    N.feeders.forEach((f) => {
      const br = [], S = [null]; let Lf = 0;
      f.nodes.forEach((p, j) => { if (!j) return; const km = Math.max(0.05, md(p, f.nodes[f.par[j]]) * KM); Lf += km; br.push({ a: f.par[j], b: j, z: [0.125 * km, 0.10 * km] }); const P = LD[f.ids[j]][2]; S.push([P, P * 0.4]); });
      const lf = sweep(f.nodes.length, br, S, 10.5); f.Pl = lf.Pl; f.umin = Math.min(...lf.U.slice(1)); f.L = Lf; f.P = sum(S.slice(1).map((s) => s[0]));
      f.I = Math.max(...lf.Ib.map(cabs)); Lc += Lf; Pl += lf.Pl; umin = Math.min(umin, f.umin); kmax = Math.max(kmax, f.I / 390);
      const lam = LAM * Lf + LAMe * (f.nodes.length - 1), U = lam * (v === "A" ? REP : tsw); f.lam = lam; f.U = U;
      f.ids.slice(1).forEach((i) => { const n = Math.round(LD[i][2] / 1.8); rel.n += n; rel.s1 += n * lam; rel.s2 += n * U; rel.ens += LD[i][2] * ps.kz * U; });
    });
    N.ties.forEach((t) => (Lc += t.d * KM));
    const nRmu = v === "A" ? 0 : LD.length, capex = N.subs.length * CAP.sub + Lc * CAP.km + nRmu * CAP.rmu;
    const Wl = Pl * ps.tau, pvL = sum(Array.from({ length: 25 }, (_, t) => (1 + g) ** (2 * t) / (1 + r) ** (t + 1))), pvE = sum(Array.from({ length: 25 }, (_, t) => (1 + g) ** t / (1 + r) ** (t + 1))), pvO = pvf(r, 25);
    const costL = Wl * CE / 1e6 * pvL, costE = rel.ens * voll / 1e6 * pvE, om = 0.015 * capex * pvO, pv = capex + costL + costE + om;
    return { N, v, Lc, Pl, umin, kmax, capex, Wl, costL, costE, om, pv, saifi: rel.s1 / rel.n, saidi: rel.s2 / rel.n, ens: rel.ens, n: rel.n };
  }
  function run(rec) {
    net = evaluate(X.p.v); dirty = true; const e = net;
    if (!cmp) X.bars([["Хөрөнгө", Math.round(e.capex), "#2563eb"], ["Алдагдал (PV)", Math.round(e.costL), "#e11d48"], ["Тасалдал ENS (PV)", Math.round(e.costE), "#f59e0b"], ["Ашиглалт O&M (PV)", Math.round(e.om), "#94a3b8"]]);
    if (rec) { X.row([e.v, nf(e.Lc, 2), nf(e.capex, 0), nf(e.Pl, 0), nf(e.umin / 10.5 * 100, 1), nf(e.saifi, 3), nf(e.saidi, 2), nf(e.ens / 1e3, 1), nf(e.pv, 0)]); X.step(2); if (X.p.v !== "A") X.step(3); }
    return e;
  }
  function compare() {
    cmp = ["A", "B", "C"].map((v) => evaluate(v)); cmp.forEach((e) => X.row([e.v, nf(e.Lc, 2), nf(e.capex, 0), nf(e.Pl, 0), nf(e.umin / 10.5 * 100, 1), nf(e.saifi, 3), nf(e.saidi, 2), nf(e.ens / 1e3, 1), nf(e.pv, 0)]));
    const best = cmp.reduce((a, e) => (e.pv < a.pv ? e : a)), A = cmp[0];
    X.bars(cmp.flatMap((e) => [[`${e.v}: хөрөнгө`, Math.round(e.capex), "#2563eb"], [`${e.v}: алдагдал`, Math.round(e.costL), "#e11d48"], [`${e.v}: ENS`, Math.round(e.costE), "#f59e0b"]]));
    X.step(5); dirty = true;
    X.result(`<b>NPV харьцуулалт</b> (25 жил, ${X.p.rate} %, өсөлт ${X.p.grow} %/жил, VOLL ${X.p.voll} ₮/кВт·ц): ${cmp.map((e) => `${e.v} — ${nf(e.pv, 0)} сая ₮ (SAIDI ${nf(e.saidi, 2)} ц)`).join("; ")}. <b>Оновчтой: ${best.v}</b>` +
      (best.v !== "A" ? ` — нөөц холболтын нэмэлт хөрөнгө ${nf(best.capex - A.capex, 0)} сая ₮ нь тасалдлын хохирлыг ${nf(A.costE - best.costE, 0)} сая ₮-өөр бууруулж нөхөгдөнө (NPV хэмнэлт ${nf(A.pv - best.pv, 0)} сая ₮).` : " — нөөц холболтын нэмэлт зардал тасалдлын хохирлын бууралтаар нөхөгдөхгүй (VOLL бага)."));
  }
  function center() { const P = sum(LD.map((d) => d[2])), x = sum(LD.map((d) => d[0] * d[2])) / P, z = sum(LD.map((d) => d[1] * d[2])) / P; X.setParam("sx", +x.toFixed(1)); X.setParam("sz", +z.toFixed(1)); run(false); X.step(1);
    X.note(`Ачааллын төв: x₀ = ΣP·x/ΣP = ${nf(x * KM, 2)} км, z₀ = ${nf(z * KM, 2)} км — ДС-ийг энд (эсвэл хамгийн ойрын боломжит талбайд) байрлуулна`); }
  function fault() {
    if (!net) run(false); const f = net.N.feeders[Math.floor(R() * net.N.feeders.length)], j = 1 + Math.floor(R() * (f.nodes.length - 1));
    flt = { f: net.N.feeders.indexOf(f), j, t: 0, rest: X.p.v === "A" ? REP : +X.p.auto }; simH = 0; X.step(4);
    X.note(`Кабелийн гэмтэл: фидер ${flt.f + 1}, ${LD[f.ids[j]][3]}-ийн өмнөх хэсэг — фидерийн таслуур тасарлаа. ${X.p.v === "A" ? "Нөөцгүй: засвар дуустал (≈ 8 ц) тасарна" : "RMU-ээр тусгаарлаж NOP-оор сэргээнэ"}`, true); dirty = true;
  }

  /* ---- 3D: хорооллын газрын зураг ---- */
  const base = X.box(15.6, 0.06, 6.6, "#d9e3d0", { r: 0.95 }); X.add(base, 0, 0, 0); X.tag(base, "Хорооллын газрын зураг (1 нэгж = 250 м): гудамжаар кабелийн шуудуу");
  [-6, -4, -2, 0, 2, 4, 6].forEach((x) => { const s = X.box(0.18, 0.02, 6.4, "#9ca3af"); X.add(s, x, 0.06, 0); }); [-2.4, -0.8, 0.8, 2.4].forEach((z) => { const s = X.box(15.4, 0.02, 0.18, "#9ca3af"); X.add(s, 0, 0.06, z); });
  const blds = LD.map((d) => { const h = 0.25 + d[2] / 1500, b = building(X, 0.9, h, 0.7, "#e2e8f0"); X.add(b.g, d[0], 0.06, d[1]); X.tag(b.g, `${d[3]}: ${d[2]} кВт (≈ ${Math.round(d[2] / 1.8)} хэрэглэгч)`); const k = dot(X, 0.1, "#16a34a"); k.s.position.set(d[0] + 0.55, 0.2, d[1] + 0.45); X.g.add(k.s); return Object.assign(b, { k }); });
  const subG = [0, 1].map((i) => { const g = new T.Group(); X.g.add(g); const t = xfmr(X, { w: 1.4, h: 1.2, d: 0.8, hvH: 0.5, cons: false }); t.g.scale.setScalar(0.45); g.add(t.g); const fb = X.box(1.1, 0.3, 0.9, own(X, "#f59e0b", { op: 0.35 })); g.add(fb); X.tag(t.tank, "Дэд станц 35/10 кВ, 2×10 МВА"); return g; });
  const mats = COL.map((c) => own(X, c, { e: c, ei: 0.4, r: 0.5 })).concat([own(X, "#f97316", { e: "#f97316", ei: 0.3, op: 0.7 })]), pool = Array.from({ length: 64 }, () => { const r = rod(X, 0.05, mats[0]); r.visible = false; X.g.add(r); return r; });
  const sparkM = X.sphere(0.22, basic(X, { c: "#fde047", op: 0.9, add: true })); X.g.add(sparkM); sparkM.visible = false;
  const bd = board(X, 6.0, 2.4, { px: 1200, y: 1.6, legs: true }); X.add(bd.g, 0, 0, -3.3); X.tag(bd.g, "Төлөвлөлтийн самбар: хувилбарын үзүүлэлт, найдвартай байдал, NPV");
  const lblS = X.label("", [0, 1.4, 0]);
  function layout() {
    const N = net.N; let k = 0; const put = (a, b, m) => { if (k >= pool.length) return; const r = pool[k++]; r.material = m; r.visible = true; seg(r, a[0], 0.14, a[1], b[0], 0.14, b[1]); };
    N.feeders.forEach((f, fi) => f.nodes.forEach((p, j) => { if (!j) return; const q = f.nodes[f.par[j]], m = mats[fi % 4]; put(q, [p[0], q[1]], m); put([p[0], q[1]], p, m); }));
    N.ties.forEach((t) => { put(t.p, [t.q[0], t.p[1]], mats[4]); put([t.q[0], t.p[1]], t.q, mats[4]); });
    for (; k < pool.length; k++) pool[k].visible = false;
    subG.forEach((g, i) => { g.visible = i < N.subs.length; if (i < N.subs.length) g.position.set(N.subs[i][0], 0.06, N.subs[i][1]); });
    setL(lblS, N.subs.length > 1 ? "2 ДС 35/10 кВ" : `ДС: (${nf(N.subs[0][0] * KM, 2)}; ${nf(N.subs[0][1] * KM, 2)}) км`); lblS.pos = [N.subs[0][0], 1.3, N.subs[0][1]];
  }
  function paint(c, W, H) {
    const e = net; if (!e) return;
    txt(c, VAR[e.v], 18, 28, { f: F(24, 800) });
    kv(c, 18, W * 0.47, 70, [["Кабелийн урт", `${nf(e.Lc, 2)} км`], ["Хөрөнгө оруулалт", `${nf(e.capex, 0)} сая ₮`], ["ΔP оргил / ΔW", `${nf(e.Pl, 0)} кВт / ${nf(e.Wl / 1e3, 0)} МВт·ц`], ["U_min", `${nf(e.umin, 2)} кВ`, e.umin < 9.98 ? "#dc2626" : null], ["Ачаалал max", `${nf(e.kmax * 100, 0)} %`, e.kmax > 1 ? "#dc2626" : null]], 20, 33);
    kv(c, W * 0.52, W - 18, 70, [["SAIFI", `${nf(e.saifi, 3)} удаа/жил`], ["SAIDI", `${nf(e.saidi, 2)} ц/жил`], ["ENS", `${nf(e.ens / 1e3, 1)} МВт·ц/жил`], ["Хэрэглэгч", String(e.n)], ["NPV (зардал)", `${nf(e.pv, 0)} сая ₮`]], 20, 33);
    if (cmp) { const mx = Math.max(...cmp.map((q) => q.pv)); cmp.forEach((q, i) => { const y = H - 100 + i * 30, w = (W - 260) * q.pv / mx; txt(c, q.v, 18, y, { f: F(19, 800) }); let x = 50; [[q.capex, "#2563eb"], [q.costL, "#e11d48"], [q.costE, "#f59e0b"], [q.om, "#94a3b8"]].forEach(([v, cc]) => { c.fillStyle = cc; const ww = w * v / q.pv; c.fillRect(x, y - 10, ww, 20); x += ww; }); txt(c, `${nf(q.pv, 0)}`, x + 8, y, { f: FM(17) }); }); }
    if (flt) txt(c, `⚡ Гэмтэл · ${nf(simH, 1)} ц · ${simH >= flt.rest ? "сэргээгдсэн" : "тасарсан"}`, W - 20, 28, { f: F(20, 800), a: "right", c: simH >= flt.rest ? "#16a34a" : "#dc2626" });
  }
  function draw3d() {
    if (!net) return; layout();
    const off = new Set(); if (flt && simH < flt.rest) net.N.feeders[flt.f]?.ids.slice(1).forEach((i) => off.add(i));
    blds.forEach((b, i) => { b.m.emissiveIntensity = off.has(i) ? 0 : 0.6; b.k.set(off.has(i) ? "#dc2626" : "#16a34a"); });
    if (flt) { const f = net.N.feeders[flt.f], p = f?.nodes[flt.j], q = f?.nodes[f.par[flt.j]]; if (p && q) sparkM.position.set((p[0] + q[0]) / 2, 0.3, (p[1] + q[1]) / 2); }
    bd.scr.set((c, W, H) => paint(c, W, H));
  }
  const I = {
    title: "Цахилгаан түгээх сүлжээний төлөвлөлт: ачааллын төв, дэд станцын байршил, фидерийн чиглэл, кабелийн урт/өртөг, найдвартай байдал (SAIFI, SAIDI, ENS), хувилбаруудын NPV",
    goal: "Хотын шинэ хорооллын 14 ачааллын цэгт 10 кВ-ын түгээх сүлжээ төлөвлөх: <b>ачааллын төв</b>-өөр 35/10 кВ дэд станцын байршлыг сонгох; фидерүүдийг гудамжаар (<b>Манхэттэн зайн MST</b>) чиглүүлж кабелийн урт, хөрөнгө оруулалт, <b>ачааллын урсгал</b> (алдагдал, U<sub>min</sub>)-ыг тооцох; кабелийн гэмтлийн давтамж λ ба сэргээх хугацаа r-ээр <b>SAIFI, SAIDI, ENS</b>-ийг олж <b>нөөц холболт</b> (NOP, RMU, FLISR)-ын үр нөлөөг үнэлэх; 2–3 хувилбарыг <b>NPV</b>-ээр харьцуулж оновчтойг сонгох.",
    kit: ["Хорооллын газрын зураг, ачааллын жагсаалт", "35/10 кВ дэд станцын стандарт шийдэл 2×10 МВА", "Кабель АПвПу 3×240 10 кВ, RMU", "Найдвартай байдлын статистик (λ, r)", "NPV тооцооны хүснэгт"],
    theory: "<p><b>Ачааллын төв</b>: x₀ = ΣP<sub>i</sub>x<sub>i</sub>/ΣP<sub>i</sub>, z₀ = ΣP<sub>i</sub>z<sub>i</sub>/ΣP<sub>i</sub> — кабелийн момент ΣP·L хамгийн бага. Фидер: хамгийн бага модлог граф (MST, Прим), гудамжаар — |Δx| + |Δz|.</p>" +
      "<p><b>Найдвартай байдал</b> (IEEE 1366): фидерийн гэмтлийн давтамж Λ = λ·L + λ<sub>тоног</sub>·n; радиал (нөөцгүй) үед бүх хэрэглэгч засвар дуустал U = Λ·r тасарна; нээлттэй цагирагт гэмтэлтэй хэсгийг RMU-ээр тусгаарлаж NOP-оор сэргээнэ — U = Λ·t<sub>сэлгэх</sub> (гар 1–2 ц, FLISR хэдэн минут). SAIFI = ΣN<sub>i</sub>Λ<sub>i</sub>/N, SAIDI = ΣN<sub>i</sub>U<sub>i</sub>/N, ENS = ΣP<sub>ср,i</sub>U<sub>i</sub>.</p>" +
      "<p><b>NPV (нийт зардлын өнөөгийн үнэ)</b> = K + Σ<sub>t</sub>[ΔW<sub>t</sub>·c + ENS<sub>t</sub>·VOLL + O&M]/(1 + r)<sup>t</sup>; алдагдал ∝ (1 + g)<sup>2t</sup>, ENS ∝ (1 + g)<sup>t</sup>. Хамгийн бага NPV-тэй хувилбар оновчтой.</p>",
    safety: "Кабелийн шуудуу ухахаас өмнө газар доорх бусад шугам сүлжээг (дулаан, ус, холбоо) зураглалаар тодорхойлж зөвшөөрөл авна; хамгаалалтын зай ба газардуулгын шаардлагыг төсөлд тусгана.",
    steps: ["Ачааллын цэг, чадлыг судалж ачааллын төвийг олно", "ДС-ийн байршлыг сонгоно", "Фидерүүдийг чиглүүлж урт, хөрөнгө, алдагдал, U_min-ийг тооцно", "Нөөц холболт (NOP, RMU)-той хувилбарыг тооцно", "Кабелийн гэмтлийн үеийн тасалдал, сэргээлтийг ажиглана", "Гурван хувилбарыг NPV-ээр харьцуулна"],
    params: [
      { k: "v", n: "Хувилбар", opts: Object.entries(VAR), v: "B" },
      { k: "sx", n: "ДС-ийн байршил x", u: "×250 м", min: -6, max: 6, step: 0.1, v: -6 },
      { k: "sz", n: "ДС-ийн байршил z", u: "×250 м", min: -2.6, max: 2.6, step: 0.1, v: 0 },
      { k: "auto", n: "Сэргээх (сэлгэх) хугацаа", opts: [["1.5", "Гар сэлгэлт 1.5 ц"], ["0.5", "Алсын удирдлага 0.5 ц"], ["0.05", "FLISR (автомат) 3 мин"]], v: "1.5" },
      { k: "voll", n: "Тасалдлын хохирол VOLL", u: "₮/кВт·ц", min: 1000, max: 30000, step: 500, v: 8000 },
      { k: "grow", n: "Ачааллын өсөлт", u: "%/жил", min: 0, max: 6, step: 0.5, v: 3 },
      { k: "rate", n: "Хөнгөлөлтийн хүү", u: "%", min: 4, max: 16, step: 0.5, v: 10 },
    ],
    actions: [{ k: "ctr", n: "Ачааллын төв олох", icon: "search", pri: true }, { k: "run", n: "Фидер чиглүүлж тооцох", icon: "play" }, { k: "flt", n: "Кабелийн гэмтэл (сэргээлт)", icon: "zap" }, { k: "cmp", n: "3 хувилбарыг NPV-ээр харьцуулах", icon: "board" }],
    chart: { x: "Хувилбар · бүрдүүлэгч", y: "Өнөөгийн үнэ, сая ₮", type: "line", series: [{ n: "" }] },
    cols: ["Хувилбар", "Кабель, км", "Хөрөнгө, сая ₮", "ΔP, кВт", "U_min, %", "SAIFI", "SAIDI, ц", "ENS, МВт·ц", "NPV, сая ₮"],
    view: { pos: [0, 9.4, 10.6], target: [0, 0.6, -0.6] },
    reset() { cmp = null; flt = null; simH = 0; X.plotClear(); X.result(null); run(false); X.step(0); },
    onParam() { cmp = null; run(false); },
    onAction(k, down) { if (down === false) return; if (k === "ctr") center(); else if (k === "run") { const e = run(true); X.result(`<b>${VAR[e.v]}</b>: кабель ${nf(e.Lc, 2)} км, хөрөнгө ${nf(e.capex, 0)} сая ₮, ΔP<sub>оргил</sub> = ${nf(e.Pl, 0)} кВт, U<sub>min</sub> = ${nf(e.umin, 2)} кВ, ачаалал ≤ ${nf(e.kmax * 100, 0)} %; SAIFI = ${nf(e.saifi, 3)}, SAIDI = ${nf(e.saidi, 2)} ц/жил, ENS = ${nf(e.ens / 1e3, 1)} МВт·ц/жил; NPV = ${nf(e.pv, 0)} сая ₮.` + (e.kmax > 1 ? " <b>Кабель хэт ачаалалтай — фидерийн тоог нэмэх эсвэл 2 ДС-тэй хувилбар.</b>" : "")); } else if (k === "flt") fault(); else if (k === "cmp") compare(); dirty = true; },
    tick(dt) {
      if (flt) { const was = simH < flt.rest; simH += dt * 2; sparkM.visible = simH < flt.rest && Math.sin(simH * 20) > -0.3; if (was && simH >= flt.rest) { X.note(`Хэрэглэгчид ${nf(flt.rest, 2)} ц-ийн дараа сэргээгдлээ`); X.row([X.p.v, "гэмтэл", "—", "—", "—", "—", nf(flt.rest, 2) + " ц", "—", "—"]); } dirty = true; if (simH > Math.max(flt.rest, 1) + 2) { flt = null; sparkM.visible = false; } }
      if (gT(dt) && dirty) { dirty = false; draw3d(); }
    },
    read() {
      const e = net; if (!e) return [];
      return [["Хувилбар", VAR[e.v]], ["ДС-ийн тоо / фидер", `${e.N.subs.length} / ${e.N.feeders.length}`], ["Кабелийн урт", nf(e.Lc, 2), "км"], ["Хөрөнгө", nf(e.capex, 0), "сая ₮"], ["ΔP оргил", nf(e.Pl, 0), "кВт"], ["ΔW жилд", nf(e.Wl / 1e3, 0), "МВт·ц"], ["U_min", nf(e.umin, 2), "кВ"],
        ["Ачаалал max", nf(e.kmax * 100, 0), "%"], ["SAIFI", nf(e.saifi, 3), "1/жил"], ["SAIDI", nf(e.saidi, 2), "ц/жил"], ["ENS", nf(e.ens / 1e3, 1), "МВт·ц/жил"], ["NPV", nf(e.pv, 0), "сая ₮"]];
    },
    busy: () => !!flt,
    snap: () => ({ cmp: !!cmp }),
    load(s) { run(false); if (s && s.cmp) compare(); },
  };
  shadow(X.g);
  return I;
};

L.sim("psup", (X, mode, sub) => (ME[mode] || ME.lf)(X, sub));
})();
