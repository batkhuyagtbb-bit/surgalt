/* surgalt.mn — лабораторийн хөдөлгүүр «geod» ба «msv»: геодези ба уурхайн маркшейдер (их сургуулийн бакалавр/магистрын түвшин).
   geod.level — геометр нивелирдлэг: битүү/холбосон явц, гурван утасны тооллого, хаалтын алдаа, засвар тараах, хоёр суурийн аргаар i өнцөг
   geod.ts    — электрон тахеометр: КЗ/КБ гараа, 2c, ppm засвар, призмийн тогтмол, битүү/холбосон полигон, Боудичийн тэгшитгэл, талбай
   geod.gnss  — GNSS: 4 системийн тойрог замын загвар, тэнгэрийн зураглал, DOP, псевдо зайн ХБК шийд, статик суурь шугам, UTM 48N, геоид
                (sub "rtk": суурь–явуул, бүхэл тоон тодорхойгүйн шийд, засварын нас, цэг тэмдэглэх, шонгийн хазайлт, суурийн координатын алдаа)
   geod.adj   — сүлжээний параметрийн тэгшитгэл: нивелирийн / чиглэл–зайн / GNSS суурь шугамын сүлжээ, σ̂0, χ², алдааны эллипс, r_i, w_i, MDB
   geod.topo  — тахеометрийн зураглал: пикет, Делонейн TIN, хугарлын шугам, горизонталь, RMSE_H, профиль
   msv.ugsurv — далд уурхай: хоёр шовгорын холбох гурвалжин (Вейсбах), гиротеодолит, туузаар гүн хэмжих, дүүжин полигон, сүлбээний алдаа
   msv.subs   — гадаргын суулт: Кнотэ–Будрикийн нөлөөллийн функц, налалт, муруйлт, хэвтээ хэв гажилт, гэмтлийн анги, хамгаалалтын цул
   msv.defo   — ил уурхайн хажуугийн мониторинг: робот тахеометр, агаарын засвар, хурд, TARP, Фукузоногийн урвуу хурд
   msv.design — ил уурхайн мөр, тавцан, зам: IRA, OSA, Ритчигийн шалгуур, SR, тэмдэглэгээ, төсөл–гүйцэтгэлийн харьцуулалт
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; хээрийн талбайг масштабтай диорамаар (багаж ≈ 1:10, зай шахагдсан) үзүүлнэ.
   Хэмжилтийн шуугиан — үрээр (seed) тодорхойлогдсон; кадр бүрд геометр, материал үүсгэхгүй. */
(() => {
"use strict";
const SG = window.SGLab; if (!SG) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, RHO = 206264.806, CL = 299792458;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const nfs = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const t = nf(Math.abs(v), d); return (v < 0 && +t !== 0 ? "−" : v > 0 && +t !== 0 ? "+" : "") + t; };
const sgn = (v, d) => { const t = nf(Math.abs(v), d); return (v < 0 && +t !== 0 ? "−" : "") + t; };
const n360 = (a) => ((a % 360) + 360) % 360;
const n180 = (a) => { a = n360(a); return a > 180 ? a - 360 : a; };
// градусыг ° ′ ″ бичиглэлд (sd — секундийн аравтын орон)
function dms(deg, sd = 0) {
  if (deg == null || !Number.isFinite(deg)) return "—";
  const s0 = deg < 0 ? "−" : ""; let a = Math.abs(deg), d = Math.floor(a), m = Math.floor((a - d) * 60), s = ((a - d) * 60 - m) * 60;
  if (+s.toFixed(sd) >= 60) { s = 0; m++; } if (m >= 60) { m = 0; d++; }
  return `${s0}${d}°${String(m).padStart(2, "0")}′${s.toFixed(sd).padStart(sd ? 3 + sd : 2, "0")}″`;
}
const sec = (v, d = 1) => `${sgn(v, d)}″`;
// үртэй санамсаргүй тоо (mulberry32) ба нормаль тархалт
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
const seed0 = () => 1 + Math.floor(Math.random() * 2147483000);
// алдааны функц (Абрамовиц–Стеган 7.1.26, |ε| < 1.5e-7)
function erf(x) { const s = x < 0 ? -1 : 1; x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return s * y; }
// χ² хуваарийн квантиль (Вилсон–Хилферти)
const chi2q = (r, z) => r <= 0 ? 0 : r * (1 - 2 / (9 * r) + z * Math.sqrt(2 / (9 * r))) ** 3;
// n×n матрицын урвуу (Гаусс–Жордан, flat Float64Array) → шинэ массив эсвэл null
function minv(A, n) {
  const M = Float64Array.from(A), I = new Float64Array(n * n); for (let i = 0; i < n; i++) I[i * n + i] = 1;
  for (let k = 0; k < n; k++) {
    let p = k, mx = Math.abs(M[k * n + k]); for (let i = k + 1; i < n; i++) { const v = Math.abs(M[i * n + k]); if (v > mx) { mx = v; p = i; } }
    if (!(mx > 1e-14)) return null;
    if (p !== k) for (let j = 0; j < n; j++) { let t = M[k * n + j]; M[k * n + j] = M[p * n + j]; M[p * n + j] = t; t = I[k * n + j]; I[k * n + j] = I[p * n + j]; I[p * n + j] = t; }
    const d = M[k * n + k]; for (let j = 0; j < n; j++) { M[k * n + j] /= d; I[k * n + j] /= d; }
    for (let i = 0; i < n; i++) { if (i === k) continue; const f = M[i * n + k]; if (!f) continue; for (let j = 0; j < n; j++) { M[i * n + j] -= f * M[k * n + j]; I[i * n + j] -= f * I[k * n + j]; } }
  }
  return I;
}
// Хамгийн бага квадрат: A (m мөр, n багана — массивуудын массив), p (жин), l → {x, N⁻¹ (Q), v, vtpv}
function lsq(A, p, l, n) {
  const m = A.length, N = new Float64Array(n * n), u = new Float64Array(n);
  for (let r = 0; r < m; r++) { const a = A[r], w = p[r]; for (let i = 0; i < n; i++) { if (!a[i]) continue; u[i] += a[i] * w * l[r]; for (let j = 0; j < n; j++) N[i * n + j] += a[i] * w * a[j]; } }
  const Q = minv(N, n); if (!Q) return null;
  const x = new Float64Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < n; j++) s += Q[i * n + j] * u[j]; x[i] = s; }
  const v = new Float64Array(m); let vtpv = 0; for (let r = 0; r < m; r++) { let s = -l[r]; for (let i = 0; i < n; i++) s += A[r][i] * x[i]; v[r] = s; vtpv += s * s * p[r]; }
  return { x, Q, v, vtpv };
}
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat, vertexColors: !!o.vc });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending }); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null, _v2 = T ? new T.Vector3() : null;
// seg(mesh, a, b) — y∈[0,1] геометртэй (bar/rod) мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const bar = (X, w, d, c, o) => { const g = new T.BoxGeometry(w, 1, d); g.translate(0, 0.5, 0); return new T.Mesh(g, typeof c === "string" ? X.mat(c, o || {}) : c); };
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 12 }, o || {}));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
function kill(g) { if (!g) return; g.traverse((m) => { if (!m.geometry?.userData?.keep) m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px, w = 700) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, xt, yt, xl, yl, lines, fs, under, over}) → {sx, sy, X0, Y0, pw, ph}
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t;
  const sx = (v) => X0 + (v - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (v - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = o.grid || "#e2e8f0"; c.font = F(fs, 600);
  const xt = o.xt || ticks(xa, xb, o.nx || 5), yt = o.yt || ticks(ya, yb, o.ny || 4);
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = o.tc || "#475569"; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = o.tc || "#475569"; c.fillText(String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  if (o.under) o.under(sx, sy, X0, Y0, pw, ph);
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
  if (o.over) o.over(sx, sy, X0, Y0, pw, ph);
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: o.lc || "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: o.lc || "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}

/* ---------- 3D туслах: самбар, тэмдэглэл ---------- */
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0;
  const scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
function plate(X, str, o = {}) {
  const g = new T.Group(), t = X.text(str, { w: o.w || 1.6, size: o.size || 54, color: o.color || "#0f172a", bg: o.bg || "#fef3c7" });
  const h = t.geometry.parameters.height, w = t.geometry.parameters.width;
  const bk = X.box(w + 0.08, h + 0.08, 0.04, o.frame || "#475569"); bk.position.set(0, 0.25, -0.03); g.add(bk);
  t.position.set(0, 0.25 + (h + 0.08) / 2, 0.0); g.add(t);
  const st = X.box(0.06, 0.25, 0.06, "#64748b"); st.position.set(0, 0, -0.03); g.add(st);
  const ft = X.box(0.5, 0.03, 0.3, "#475569"); ft.position.set(0, 0, -0.03); g.add(ft);
  return g;
}

/* ---------- 3D туслах: хээрийн диорама ба геодезийн багаж (≈ 1:10) ---------- */
// hfield(X, W, D, NX, NZ, {y0, base, skirt}) → {mesh, set(fn(x,z) → y, colFn(x,z,y,slope,c)), h(x,z)} — өндрийн талбар, ирмэгийн зүсэлттэй
function hfield(X, W, D, NX, NZ, o = {}) {
  const g = new T.Group(), Y0 = o.y0 ?? 0.02;
  const geo = new T.PlaneGeometry(W, D, NX, NZ); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, n = pos.count, cA = new T.BufferAttribute(new Float32Array(n * 3), 3); geo.setAttribute("color", cA);
  const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0 })); mesh.receiveShadow = true; mesh.castShadow = true; g.add(mesh);
  const sides = [];
  if (o.skirt !== false) {
    const mk = (N, along) => { const sg = new T.BufferGeometry(), P = new Float32Array((N + 1) * 6), I = []; for (let i = 0; i < N; i++) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } sg.setAttribute("position", new T.BufferAttribute(P, 3)); sg.setIndex(I); const m = new T.Mesh(sg, X.mat(o.side || "#6b4f35", { r: 0.95, side: 2 })); g.add(m); return { m, N, along }; };
    sides.push(Object.assign(mk(NX, "x"), { c: D / 2 }), Object.assign(mk(NX, "x"), { c: -D / 2 }), Object.assign(mk(NZ, "z"), { c: W / 2 }), Object.assign(mk(NZ, "z"), { c: -W / 2 }));
  }
  let hf = () => 0; const c = new T.Color();
  const H = { g, mesh, geo, W, D, h: (x, z) => hf(x, z),
    set(fn, cf) {
      hf = fn;
      for (let i = 0; i < n; i++) {
        const x = pos.getX(i), z = pos.getZ(i), y = fn(x, z); pos.setY(i, y);
        const sl = Math.hypot(fn(x + 0.05, z) - fn(x - 0.05, z), fn(x, z + 0.05) - fn(x, z - 0.05)) / 0.1;
        if (cf) cf(x, z, y, sl, c); else c.copy(X.col("#7f9a52"));
        cA.setXYZ(i, c.r, c.g, c.b);
      }
      pos.needsUpdate = true; cA.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
      for (const s of sides) { const P = s.m.geometry.attributes.position.array, L = s.along === "x" ? W : D;
        for (let i = 0; i <= s.N; i++) { const u = -L / 2 + L * i / s.N, k = i * 6, x = s.along === "x" ? u : s.c, z = s.along === "x" ? s.c : u; P[k] = x; P[k + 1] = Y0; P[k + 2] = z; P[k + 3] = x; P[k + 4] = fn(x, z); P[k + 5] = z; }
        s.m.geometry.attributes.position.needsUpdate = true; s.m.geometry.computeVertexNormals(); s.m.geometry.computeBoundingSphere(); }
    } };
  return H;
}
// lines(X, max, color, {op}) → {obj, set([[x,y,z,x,y,z],…] эсвэл Float32Array), n} — урьдчилан хуваарилсан LineSegments
function lines(X, max, hex = "#ffffff", o = {}) {
  const geo = new T.BufferGeometry(), P = new Float32Array(max * 6); geo.setAttribute("position", new T.BufferAttribute(P, 3));
  let C = null; if (o.vc) { C = new Float32Array(max * 6); geo.setAttribute("color", new T.BufferAttribute(C, 3)); }
  geo.setDrawRange(0, 0);
  const m = new T.LineBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, toneMapped: false, vertexColors: !!o.vc, depthTest: o.depth !== false });
  const obj = new T.LineSegments(geo, m); obj.frustumCulled = false; obj.renderOrder = o.ro ?? 2;
  return { obj, P, C, max, n: 0, set(k) { this.n = Math.min(k, max); geo.setDrawRange(0, this.n * 2); geo.attributes.position.needsUpdate = true; if (C) geo.attributes.color.needsUpdate = true; } };
}
// гурван хөлт штатив: толгойн хавтан y = h, хөл r радиуст
function tripod(X, h = 1.35, o = {}) {
  const g = new T.Group(), r = o.r ?? 0.48, lc = o.leg || "#c8a24a";
  const head = X.cyl(0.17, 0.19, 0.06, "#3f4651", { m: 0.5, r: 0.35, seg: 20 }); head.position.y = h - 0.06; g.add(head);
  for (let i = 0; i < 3; i++) {
    const a = i * TAU / 3 + (o.a0 || 0.3), fx = Math.cos(a) * r, fz = Math.sin(a) * r, hx = Math.cos(a) * 0.13, hz = Math.sin(a) * 0.13;
    g.add(seg(rod(X, 0.022, lc, { r: 0.55 }), hx, h - 0.06, hz, lerp(hx, fx, 0.55), lerp(h - 0.06, 0.05, 0.55), lerp(hz, fz, 0.55)));
    g.add(seg(rod(X, 0.015, "#9aa3ad", { m: 0.75, r: 0.3 }), lerp(hx, fx, 0.5), lerp(h - 0.06, 0.05, 0.5), lerp(hz, fz, 0.5), fx, 0.04, fz));
    const sh = X.cyl(0.008, 0.02, 0.06, "#6b7280", { m: 0.7 }); sh.position.set(fx, 0, fz); g.add(sh);
  }
  return { g, top: h };
}
// хүн (≈ 1:10, 1.75 дм): хувцасны өнгө, малгай → {g, arm (баруун гар — юм бариулах), legL, legR}
function figure(X, vest = "#f97316", o = {}) {
  const g = new T.Group(), skin = X.mat("#d6a77a", { r: 0.7 }), pants = X.mat(o.pants || "#334155", { r: 0.8 }), shirt = X.mat(vest, { r: 0.6 });
  const legL = new T.Group(), legR = new T.Group(); legL.position.set(0, 0.86, -0.08); legR.position.set(0, 0.86, 0.08); g.add(legL, legR);
  for (const lg of [legL, legR]) { const l = X.cyl(0.055, 0.05, 0.84, pants, { seg: 10 }); l.position.y = -0.84; lg.add(l); const sh = X.box(0.19, 0.06, 0.1, "#1f2937"); sh.position.set(0.04, -0.86, 0); lg.add(sh); }
  const torso = X.rbox(0.22, 0.58, 0.36, 0.08, shirt); torso.position.y = 0.84; g.add(torso);
  const st = X.box(0.225, 0.04, 0.365, "#e5e7eb", { r: 0.3, e: "#cbd5e1", ei: 0.25 }); st.position.y = 1.15; g.add(st);
  const head = X.sphere(0.1, skin, { seg: 14 }); head.position.y = 1.56; g.add(head);
  const hat = new T.Mesh(new T.SphereGeometry(0.115, 14, 8, 0, TAU, 0, Math.PI / 2), X.mat(o.hat || "#facc15", { r: 0.4 })); hat.position.y = 1.6; g.add(hat);
  const brim = X.cyl(0.14, 0.14, 0.015, o.hat || "#facc15", { seg: 16 }); brim.position.set(0.02, 1.59, 0); g.add(brim);
  const armL = new T.Group(); armL.position.set(0, 1.36, -0.21); g.add(armL); const al = X.cyl(0.04, 0.035, 0.55, shirt, { seg: 8 }); al.position.y = -0.55; armL.add(al);
  const arm = new T.Group(); arm.position.set(0, 1.36, 0.21); g.add(arm); const ar = X.cyl(0.04, 0.035, 0.55, shirt, { seg: 8 }); ar.position.y = -0.55; arm.add(ar);
  const hand = new T.Object3D(); hand.position.y = -0.58; arm.add(hand);
  arm.rotation.z = o.reach ?? 0.9;
  return { g, arm, armL, hand, legL, legR };
}
// E хээтэй 3 м-ийн рейкийн канвас (1 px = 1 мм, 0 нь доор)
let STAFF = null;
function staffCanvas() {
  if (STAFF) return STAFF;
  const [cv, c] = canvas(80, 3000); c.fillStyle = "#fbfbf3"; c.fillRect(0, 0, 80, 3000);
  for (let dm = 0; dm < 30; dm++) {
    const red = Math.floor(dm / 10) % 2 === 1, col = red ? "#c81e1e" : "#111111", y0 = 3000 - dm * 100;
    c.fillStyle = col;
    for (const half of [0, 50]) {
      const yb = y0 - half, x0 = half ? 40 : 4;
      c.fillRect(x0, yb - 50, 10, 50);
      for (const k of [0, 20, 40]) c.fillRect(x0, yb - k - 10, 34, 10);
    }
    c.font = "800 26px Manrope, system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillStyle = "#fbfbf3"; c.fillRect(54, y0 - 98, 24, 30); c.fillStyle = col; c.fillText(String(dm % 10), 66, y0 - 82);
    if (dm % 10 === 0) { c.fillStyle = "#c81e1e"; for (let k = 0; k <= Math.floor(dm / 10); k++) c.beginPath(), c.arc(66, y0 - 58 + k * 9, 3.2, 0, TAU), c.fill(); }
  }
  STAFF = cv; return cv;
}
// рейк: урт len дм (3 м = 3 дм загварт), нүүр +x тийш
function staff(X, len = 3) {
  const g = new T.Group(), tex = ctex(staffCanvas());
  const body = X.box(0.08, len, 0.04, "#e5e7eb", { r: 0.4 }); g.add(body);
  const face = new T.Mesh(new T.PlaneGeometry(0.075, len), new T.MeshStandardMaterial({ map: tex, roughness: 0.5 })); face.rotation.y = Math.PI / 2; face.position.set(0.041, len / 2, 0); g.add(face);
  const face2 = face.clone(); face2.rotation.y = -Math.PI / 2; face2.position.x = -0.041; g.add(face2);
  const plt = X.cyl(0.09, 0.11, 0.04, "#4b5563", { m: 0.6, seg: 14 }); plt.position.y = -0.04; g.add(plt);
  const bub = X.cyl(0.025, 0.025, 0.02, "#86efac", { e: "#22c55e", ei: 0.3 }); bub.rotation.z = Math.PI / 2; bub.position.set(0, 1.4, 0.035); g.add(bub);
  return g;
}
// нивелир: {g, rot (эргэлт y), tel}
function levelInstr(X, o = {}) {
  const g = new T.Group(), tr = tripod(X, 1.3); g.add(tr.g);
  const base = X.cyl(0.11, 0.13, 0.08, "#1f2937", { m: 0.4, r: 0.4, seg: 20 }); base.position.y = 1.3; g.add(base);
  const rot = new T.Group(); rot.position.y = 1.38; g.add(rot);
  const body = X.rbox(0.36, 0.13, 0.16, 0.04, o.digital ? "#e8eaed" : "#3f6f4b", { r: 0.45 }); body.position.set(0, 0.0, 0); rot.add(body);
  const tel = X.cyl(0.055, 0.06, 0.46, o.digital ? "#d9dde2" : "#2f5a3b", { r: 0.4, seg: 18 }); tel.rotation.z = -Math.PI / 2; tel.position.set(-0.23, 0.17, 0); rot.add(tel);
  const lens = X.cyl(0.05, 0.05, 0.012, "#7dd3fc", { m: 0.2, r: 0.05, e: "#0ea5e9", ei: 0.15, seg: 16 }); lens.rotation.z = -Math.PI / 2; lens.position.set(0.235, 0.17, 0); rot.add(lens);
  const ep = X.cyl(0.03, 0.035, 0.07, "#111827", { seg: 12 }); ep.rotation.z = Math.PI / 2; ep.position.set(-0.23, 0.17, 0); rot.add(ep);
  const bub = X.cyl(0.035, 0.035, 0.02, "#a7f3d0", { e: "#10b981", ei: 0.3 }); bub.position.set(0.06, 0.13, 0.06); rot.add(bub);
  if (o.digital) { const sc = X.box(0.012, 0.09, 0.12, "#0b1a12"); sc.position.set(-0.19, 0.05, 0); rot.add(sc); }
  return { g, rot, tel, hi: 1.55 };
}
// электрон тахеометр: {g, alid (y эргэлт), tel (x эргэлт — зенит), scr, beam(mesh), hi}
function totalStation(X, o = {}) {
  const g = new T.Group(), h = o.h ?? 1.3; if (o.tripod !== false) g.add(tripod(X, h).g);
  const tri = X.cyl(0.12, 0.13, 0.07, "#facc15", { r: 0.4, seg: 3 }); tri.position.y = h; tri.rotation.y = 0.5; g.add(tri);
  const alid = new T.Group(); alid.position.y = h + 0.07; g.add(alid);
  alid.add(X.cyl(0.13, 0.13, 0.08, "#e9ecef", { r: 0.4, seg: 24 }));
  const bodyC = o.robot ? "#f1f5f9" : "#e9ecef", acc = o.robot ? "#0369a1" : "#1d4ed8";
  for (const s of [-1, 1]) { const st = X.rbox(0.07, 0.3, 0.2, 0.025, bodyC, { r: 0.45 }); st.position.set(0, 0.08, s * 0.12); alid.add(st); }
  const kp = X.rbox(0.18, 0.12, 0.2, 0.02, bodyC, { r: 0.45 }); kp.position.set(-0.11, 0.08, 0); alid.add(kp);
  const scr = X.screen(0.11, 0.075, { px: 160, bg: "#cfe6d2", fg: "#0b1a12", init: "" }); scr.mesh.position.set(-0.201, 0.16, 0); scr.mesh.rotation.y = -Math.PI / 2; alid.add(scr.mesh);
  const hd = X.box(0.05, 0.04, 0.28, acc, { r: 0.4 }); hd.position.set(0, 0.38, 0); alid.add(hd);
  const tel = new T.Group(); tel.position.set(0, 0.28, 0); alid.add(tel);
  const tb = X.cyl(0.055, 0.055, 0.28, "#2d3748", { r: 0.35, seg: 18 }); tb.rotation.z = -Math.PI / 2; tb.position.x = -0.12; tel.add(tb);
  const ob = X.cyl(0.06, 0.06, 0.02, acc, { seg: 18 }); ob.rotation.z = -Math.PI / 2; ob.position.x = 0.16; tel.add(ob);
  const lens = X.cyl(0.045, 0.045, 0.01, "#93c5fd", { e: "#38bdf8", ei: 0.25, seg: 16 }); lens.rotation.z = -Math.PI / 2; lens.position.x = 0.17; tel.add(lens);
  const ax = X.cyl(0.03, 0.03, 0.28, "#94a3b8", { m: 0.6 }); ax.rotation.x = Math.PI / 2; ax.position.z = -0.14; tel.add(ax);
  const beam = seg(new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 1, 6).translate(0, 0.5, 0), basic(X, { c: "#ff2d2d", op: 0.75, add: true })), 0, 0, 0, 1, 0, 0); beam.visible = false; beam.renderOrder = 5;
  return { g, alid, tel, scr, beam, hi: h + 0.35 };
}
// ойлгуур (призм) вехтэй: өндөр hp (дм), призмийн төв = hp
function prismPole(X, hp = 1.5, o = {}) {
  const g = new T.Group();
  const p1 = X.cyl(0.018, 0.018, hp - 0.05, "#e11d48", { r: 0.4, seg: 10 }); g.add(p1);
  for (let k = 0.3; k < hp - 0.2; k += 0.6) { const w = X.cyl(0.0185, 0.0185, 0.3, "#f8fafc", { r: 0.4, seg: 10 }); w.position.y = k; g.add(w); }
  const tip = X.cyl(0.002, 0.018, 0.05, "#9ca3af", { m: 0.8, seg: 8 }); g.add(tip); p1.position.y = 0.05;
  const hold = X.cyl(0.09, 0.09, 0.05, o.c || "#f59e0b", { r: 0.4, seg: 20 }); hold.rotation.z = Math.PI / 2; hold.position.y = hp; g.add(hold);
  const pr = X.cyl(0.07, 0.07, 0.052, "#c0d6e4", { m: 0.9, r: 0.08, e: "#7dd3fc", ei: 0.25, seg: 20 }); pr.rotation.z = Math.PI / 2; pr.position.y = hp; g.add(pr);
  const tgt = X.box(0.01, 0.12, 0.14, "#fde047", { r: 0.4 }); tgt.position.y = hp + 0.13; g.add(tgt);
  const bub = X.cyl(0.03, 0.03, 0.03, "#a7f3d0", { e: "#10b981", ei: 0.3, seg: 12 }); bub.position.set(0.02, 1.25, 0.03); g.add(bub);
  return { g, h: hp };
}
// GNSS антенн (тавган) — суурь y=0
function gnssAnt(X, o = {}) {
  const g = new T.Group();
  const gp = X.cyl(0.19, 0.2, 0.035, "#e5e7eb", { r: 0.4, seg: 28 }); g.add(gp);
  const dome = new T.Mesh(new T.SphereGeometry(0.15, 22, 10, 0, TAU, 0, Math.PI / 2), X.mat(o.c || "#f8fafc", { r: 0.35 })); dome.scale.y = 0.55; dome.position.y = 0.035; g.add(dome);
  const ring = X.cyl(0.2, 0.2, 0.012, o.ring || "#0f766e", { seg: 28 }); ring.position.y = 0.03; g.add(ring);
  return g;
}
// вех (шон) — дугуй түвшин, хоёр хөлтэй тулгууртай байж болно
function pole(X, hp = 2, c = "#facc15") {
  const g = new T.Group(); const p = X.cyl(0.018, 0.018, hp, c, { r: 0.4, seg: 10 }); g.add(p);
  for (let k = 0.25; k < hp - 0.1; k += 0.5) { const w = X.cyl(0.019, 0.019, 0.25, "#111827", { r: 0.4, seg: 10 }); w.position.y = k; g.add(w); }
  const bub = X.cyl(0.032, 0.032, 0.03, "#a7f3d0", { e: "#10b981", ei: 0.3, seg: 12 }); bub.position.set(0.035, 1.3, 0); g.add(bub);
  return g;
}
// цэгийн тэмдэг (бетон шон, гадас): y=0
function mark(X, o = {}) {
  const g = new T.Group(), k = o.k || "peg";
  if (k === "pillar") { g.add(X.cyl(0.09, 0.12, o.h ?? 0.25, "#cbd5e1", { r: 0.8, seg: 14 })); const cap = X.cyl(0.03, 0.03, 0.03, "#b45309", { m: 0.7 }); cap.position.y = o.h ?? 0.25; g.add(cap); }
  else if (k === "bm") { g.add(X.box(0.24, 0.08, 0.24, "#9ca3af", { r: 0.85 })); const d = X.sphere(0.045, "#b45309", { seg: 10 }); d.position.y = 0.09; g.add(d); }
  else { g.add(X.cyl(0.03, 0.025, 0.06, "#a16207", { seg: 8 })); const f = X.box(0.005, 0.06, 0.08, o.c || "#ef4444"); f.position.set(0, 0.12, 0.04); g.add(f); const s = X.cyl(0.004, 0.004, 0.18, "#e5e7eb"); g.add(s); }
  return g;
}
// хэвтээ бичвэр (газар дээр)
function flatText(X, s, w, o = {}) { const t = X.text(s, Object.assign({ w, size: 52 }, o)); t.rotation.x = -Math.PI / 2; return t; }
// огторгуйн цацраг (лазер, сигнал): basic материал, seg-ээр байрлуулна
const beamMesh = (X, r, c, op = 0.8) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, 1, 6, 1, true).translate(0, 0.5, 0), basic(X, { c, op, add: true, side: true })); m.renderOrder = 5; return m; };
// эллипсийн хүрээ (нэгж тойрог; scale-ээр a, b)
const ringGeo = (n = 48) => { const P = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU; P.push(new T.Vector3(Math.cos(a), 0, Math.sin(a))); } return new T.BufferGeometry().setFromPoints(P); };

const GD = {}, MS = {};

/* ======================= geod.level — геометр нивелирдлэг ======================= */
GD.level = (X) => {
  const RT = {
    loop: { n: "6 суурьт битүү явц (Rp1 → Rp1, ≈1.2 км 100 м харалтаар)", closed: true },
    ab: { n: "A–B реперийн хоорондох явц (холбосон)", closed: false },
    slope: { n: "Налуу газар (битүү явц, их өндөржилт)", closed: true, steep: true },
  };
  const NS = 6, H0 = 1352.418, KV = 1.0, YB = 0.25; // суурь, Rp1-ийн өндөр (м), босоо масштаб (1 дм = 1 м), суурийн түвшин
  let seed = seed0(), R = rng(seed), rt = null, Hmin = 0;

  /* ---- 3D: газрын зурвас, репер, багаж, рейк ---- */
  const hf = hfield(X, 15.2, 6.4, 120, 50, { side: "#6b5236" }); X.add(hf.g, 0, 0, 0);
  X.tag(hf.mesh, "Хээрийн талбай (диорама: багаж ≈ 1:10, хэвтээ зай шахагдсан)");
  const base = X.box(15.4, 0.06, 6.6, "#3f3326", { r: 0.9 }); X.add(base, 0, -0.04, 0);
  const lv = levelInstr(X); X.add(lv.g, 0, 0, 0); X.tag(lv.g, "Нивелир (компенсатортой), штатив дээр");
  const stB = staff(X, 3), stF = staff(X, 3); X.add(stB, 0, 0, 0); X.add(stF, 0, 0, 0);
  X.tag(stB, "Рейк №1 (3 м, E хээтэй, рейкийн тавцан дээр)"); X.tag(stF, "Рейк №2 (3 м, E хээтэй)");
  const fB = figure(X, "#f97316"), fF = figure(X, "#22c55e"), fI = figure(X, "#3b82f6", { reach: 0.3 });
  X.add(fB.g); X.add(fF.g); X.add(fI.g);
  const bm1 = mark(X, { k: "pillar", h: 0.32 }), bm2 = mark(X, { k: "pillar", h: 0.32 }); X.add(bm1); X.add(bm2);
  X.tag(bm1, "Репер Rp1 (H мэдэгдэх)"); X.tag(bm2, "Репер Rp2 / B");
  const pegs = []; for (let i = 0; i < NS + 1; i++) { const m = mark(X, { k: "peg", c: "#f59e0b" }); X.add(m); pegs.push(m); }
  const beam = beamMesh(X, 0.006, "#fde047", 0.7); X.add(beam); beam.visible = false;
  const path = lines(X, 64, "#fef3c7", { op: 0.8 }); X.add(path.obj);
  const lbl = X.label("", [0, 3.5, 0], { cls: "big" }), lblB = X.label("", stB), lblF = X.label("", stF);
  const ov = X.overlay({ title: "Дурангийн харагдац (тор)", round: true, w: 230, h: 230 });
  const bd = board(X, 4.2, 2.3, { px: 900, y: 0.9 }); X.add(bd.g, 5.4, 0, -3.15, -0.25); X.tag(bd.g, "Хэмжилтийн дэвтэр: хаалтын алдаа ба засвар");

  /* ---- маршрут (нуугдмал үнэн өндрүүд) ---- */
  function build() {
    R = rng(seed); const kind = X.p.route || "loop", info = RT[kind] || RT.loop, P = [];
    if (info.closed) {
      for (let k = 0; k <= NS; k++) { const a = Math.PI + (k % NS) * TAU / NS; P.push({ x: 5.4 * Math.cos(a), z: 2.15 * Math.sin(a) }); }
      const dh = []; let s = 0;
      for (let k = 0; k < NS - 1; k++) { const d = info.steep ? (k < 2 ? 1 : k === 2 ? 0.5 : -1) * (1.6 + 0.6 * R()) : (R() - 0.5) * 1.8; dh.push(d); s += d; }
      dh.push(-s); // битүү: Σh = 0
      if (Math.abs(dh[NS - 1]) > (info.steep ? 2.4 : 1.15)) { const f = (info.steep ? 2.4 : 1.15) / Math.abs(dh[NS - 1]); for (let k = 0; k < NS; k++) dh[k] *= f; }
      P[0].H = H0; for (let k = 1; k <= NS; k++) P[k].H = P[k - 1].H + dh[k - 1]; P[NS].H = H0;
    } else {
      for (let k = 0; k <= NS; k++) { const u = k / NS; P.push({ x: -6.3 + 12.6 * u, z: 1.7 * Math.sin(u * TAU * 0.9 + 0.4) }); }
      P[0].H = H0; for (let k = 1; k <= NS; k++) P[k].H = P[k - 1].H + (R() - 0.35) * 1.5;
    }
    const I = []; // багажийн байрлал (тэнцүү/тэнцүү бус харалт) ба газрын өндөр
    for (let k = 0; k < NS; k++) { const a = P[k], b = P[k + 1]; I.push({ hb: (a.H + b.H) / 2 + (R() - 0.5) * 0.3, side: (R() - 0.5) * 0.5 }); }
    const gross = R() < 0.6 ? { k: Math.floor(R() * NS), w: R() < 0.5 ? "b" : "f", s: R() < 0.5 ? -1 : 1 } : null;
    const tilt = [1.5 + 1.5 * R(), 1.5 + 1.5 * R()];
    Hmin = Math.min(...P.map((p) => p.H), ...I.map((q) => q.hb)) - 0.12;
    rt = { kind, info, P, I, gross, tilt, HB: P[NS].H };
    // газрын гадаргуу: цэгүүдийн IDW интерполяц + зөөлөн долгион
    const ctr = P.slice(0, info.closed ? NS : NS + 1).map((p) => [p.x, p.z, p.H]);
    for (let k = 0; k < NS; k++) { const q = instPos(k); ctr.push([q.x, q.z, I[k].hb]); }
    const Hf = (x, z) => { let sw = 0, sh = 0; for (const [px, pz, h] of ctr) { const d2 = (x - px) ** 2 + (z - pz) ** 2 + 0.05, w = 1 / (d2 * d2); sw += w; sh += w * h; } return sh / sw; };
    rt.Hf = Hf;
    const cg = X.col("#7c9a4e"), cg2 = X.col("#a3b86a"), cs = X.col("#a08463"), cp = X.col("#c9b48a");
    hf.set((x, z) => YB + (Hf(x, z) - Hmin) * KV + 0.02 * Math.sin(x * 3.1 + z * 2.3) * Math.sin(z * 1.7 - x),
      (x, z, y, sl, c) => { c.copy(cg).lerp(cg2, 0.5 + 0.5 * Math.sin(x * 1.7 + z * 2.9) * Math.cos(z * 1.1 - x * 0.6)); c.lerp(cs, clamp((sl - 0.6) / 1.2, 0, 0.8));
        let dmin = 9; for (let k = 0; k < NS; k++) { const a = P[k], b = P[k + 1], vx = b.x - a.x, vz = b.z - a.z, t = clamp(((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz), 0, 1); dmin = Math.min(dmin, Math.hypot(x - a.x - vx * t, z - a.z - vz * t)); }
        if (dmin < 0.16) c.lerp(cp, 0.75 * (1 - dmin / 0.16)); });
    const y = (p) => hf.h(p.x, p.z);
    bm1.position.set(P[0].x, y(P[0]) - 0.05, P[0].z); bm2.visible = !info.closed; bm2.position.set(P[NS].x, y(P[NS]) - 0.05, P[NS].z);
    pegs.forEach((m, k) => { const p = P[Math.min(k, NS)]; m.position.set(p.x, y(p), p.z); m.visible = k > 0 && k < NS; });
    let c = 0; for (let k = 0; k < NS; k++) { const a = P[k], b = P[k + 1]; for (let j = 0; j < 8; j++) { const u0 = j / 8, u1 = (j + 1) / 8, x0 = lerp(a.x, b.x, u0), z0 = lerp(a.z, b.z, u0), x1 = lerp(a.x, b.x, u1), z1 = lerp(a.z, b.z, u1); path.P.set([x0, hf.h(x0, z0) + 0.03, z0, x1, hf.h(x1, z1) + 0.03, z1], c * 6); c++; } }
    path.set(c);
  }
  // багажийн байрлал k-р суурьт (тэнцүү бус харалтад арын рейк рүү ойр биш, урд руу ойр)
  const fr = () => X.p.uneq ? 0.78 : 0.5;
  function instPos(k) { const a = rt.P[k], b = rt.P[k + 1], f = fr(), nx = -(b.z - a.z), nz = b.x - a.x, l = Math.hypot(nx, nz) || 1, s = rt.I[k].side; return { x: lerp(a.x, b.x, f) + nx / l * s, z: lerp(a.z, b.z, f) + nz / l * s }; }
  const yAt = (p) => hf.h(p.x, p.z);

  /* ---- хэмжилтийн загвар ---- */
  const sig = (D, m) => { let s = X.p.inst === "dig" ? 0.1 + 0.002 * D : 0.3 + 0.01 * D; if (X.p.heat) s *= m < 500 ? 3 : 1.5; return s; };
  // тооллого (мм): HI — харааны тэнхлэгийн өндөр (м), Hs — рейкийн цэг, D — зай (м), ti — рейкийн хазайлт (°) эсвэл 0, gross — ±100 мм
  function reading(HI, Hs, D, ti, gross) {
    const iA = +X.p.ia || 0, m0 = (HI - Hs) * 1000, col = D * Math.tan(iA / RHO) * 1000, cr = 0.0675 * D * D / 1000;
    let m = m0 + col + cr; if (ti) m += m * (1 / Math.cos(ti * D2R) - 1);
    const s = sig(D, m); m += gss(R) * s;
    const half = D * 5 + gss(R) * (X.p.inst === "dig" ? 0 : 0.4 + 0.01 * D);
    const u = m + half + gss(R) * s * 0.7, l = m - half + gss(R) * s * 0.7;
    const mm = gross ? m + gross * 100 : m, dig = X.p.inst === "dig", rd = (v) => dig ? Math.round(v * 10) / 10 : Math.round(v);
    return { u: rd(u), m: rd(mm), l: rd(l), D: dig ? +(D + gss(R) * 0.01 * D / 10).toFixed(2) : +((rd(u) - rd(l)) / 10).toFixed(1), off: m < 0 || m > 3000, cr, col, s };
  }
  const wireOk = (r) => X.p.inst === "dig" || Math.abs((r.u + r.l) / 2 - r.m) <= 3;

  /* ---- төлөв ---- */
  let k = -1, ph = "none", moved = true, recs = [], cur = null, adj = null, peg = null, aimT = 0, aimFrom = 0, aimTo = 0, show = null, flash = 0;
  const dist = () => { const D = +X.p.sight || 50; return X.p.uneq ? [D * 1.55, D * 0.45] : [D, D]; };
  const kk = () => Math.max(0, k), SB = () => peg ? stB : (kk() % 2 ? stF : stB), SF = () => peg ? stF : (kk() % 2 ? stB : stF), role = (w) => w === "b" ? SB() : SF();
  function place() {
    if (!rt) return;
    const P = rt.P, put = (st, p) => st.position.set(p.x, yAt(p), p.z);
    if (peg) { put(stB, peg.A); put(stF, peg.B); const q = peg.at; lv.g.position.set(q.x, yAt(q), q.z); }
    else {
      const b = kk(), back = ph === "done" && moved ? Math.min(NS, b + 2) : b;
      put(SB(), P[back]); put(SF(), P[Math.min(NS, b + 1)]);
      if (k >= 0) { const q = instPos(k); lv.g.position.set(q.x, yAt(q), q.z); } else { const q = { x: P[0].x + 0.9, z: P[0].z + 0.6 }; lv.g.position.set(q.x, yAt(q), q.z); }
    }
    for (const [st, f] of [[stB, fB], [stF, fF]]) {
      const dx = lv.g.position.x - st.position.x, dz = lv.g.position.z - st.position.z; st.rotation.y = Math.atan2(-dz, dx);
      const l = Math.hypot(dx, dz) || 1, px = st.position.x - dz / l * 0.32, pz = st.position.z + dx / l * 0.32;
      f.g.position.set(px, hf.h(px, pz), pz); f.g.rotation.y = Math.atan2(-dz, dx) + Math.PI / 2;
    }
    stB.rotation.z = X.p.tilt ? rt.tilt[0] * D2R : 0; stF.rotation.z = X.p.tilt ? -rt.tilt[1] * D2R : 0;
    const q = lv.g.position; fI.g.position.set(q.x - 0.45, hf.h(q.x - 0.45, q.z + 0.1), q.z + 0.1); fI.g.rotation.y = 0.4;
  }
  function aim(st) { const dx = st.position.x - lv.g.position.x, dz = st.position.z - lv.g.position.z; aimFrom = lv.rot.rotation.y; let to = Math.atan2(-dz, dx); while (to - aimFrom > Math.PI) to -= TAU; while (to - aimFrom < -Math.PI) to += TAU; aimTo = to; aimT = 0; }
  function setup() {
    if (peg) { peg = null; place(); }
    if (k >= NS - 1 && ph === "done") { X.note("Бүх суурь хэмжигдсэн — «Явцыг битүүлж тэгшитгэх»", true); return; }
    if (k >= 0 && ph !== "done") { X.note("Энэ суурийн арын ба урдын тооллогыг дуусгана уу", true); return; }
    if (k >= 0 && !moved) { X.note("Эхлээд арын рейкийг дараагийн холбох цэг рүү шилжүүлнэ («Рейк шилжүүлэх»)", true); return; }
    k++; ph = "set"; moved = false; cur = { k, Db: dist()[0], Df: dist()[1], ti: !!X.p.tilt };
    place(); const sb = SB(); lv.rot.rotation.y = Math.atan2(-(sb.position.z - lv.g.position.z), sb.position.x - lv.g.position.x) + 0.8; aim(sb); X.step(0);
    X.note(`Суурь ${k + 1}: нивелирийг тэгшилж, компенсаторыг шалгав (харалт ${nf(cur.Db, 0)} / ${nf(cur.Df, 0)} м)`);
  }
  const HIk = () => rt.I[k].hb + 1.45;
  function readStaff(w) {
    if (peg) { X.note("i өнцгийн шалгалт явагдаж байна — «Нивелир тавих»-аар явц руу буцна", true); return; }
    if (k < 0 || ph === "none") { X.note("Эхлээд нивелирийг суурьт тавина", true); return; }
    if (w === "f" && !cur.b) { X.note("Эхлээд арын рейкийг уншина", true); return; }
    if (ph === "done") { X.note("Энэ суурь дууссан — рейкийг шилжүүлж дараагийн суурьт шилжинэ", true); return; }
    const P = rt.P, Hs = w === "b" ? P[k].H : P[k + 1].H, D = w === "b" ? cur.Db : cur.Df;
    const g = rt.gross && rt.gross.k === k && rt.gross.w === w && !cur["g" + w] ? rt.gross.s : 0; if (g) cur["g" + w] = 1;
    const r = reading(HIk(), Hs, D, cur.ti ? rt.tilt[(w === "b" ? k : k + 1) % 2] : 0, g);
    if (r.off) { X.note("Рейкийн тооллого хүрээнээс гарлаа (0–3000 мм) — харалтыг богиносгож эсвэл багажийг шилжүүлнэ", true); }
    cur[w] = r; show = { w, r, D }; aim(role(w)); flash = 1.2;
    if (!wireOk(r)) X.note(`Утасны шалгалт: (u + l)/2 = ${nf((r.u + r.l) / 2, 1)} ≠ m = ${r.m} — дахин уншина уу!`, true);
    if (w === "b") { ph = "back"; X.step(1); }
    else {
      ph = "done"; X.step(2);
      const a = cur.b, b = cur.f, h = a.m - b.m, rec = { k, a, b, Db: a.D, Df: b.D, h, L: a.D + b.D, wb: wireOk(a), wf: wireOk(b) };
      recs.push(rec); X.row([`${k + 1} (${tpN(k)}→${tpN(k + 1)})`, a.m, b.m, +(rec.L).toFixed(1), +h.toFixed(1), "—", "—"]);
      plotRaw(); drawBoard();
      if (k === NS - 1) X.note(rt.info.closed ? "Явц Rp1 дээр битүүрлээ — хаалтын алдааг тооцно" : "Явц B репер дээр холбогдлоо — хаалтын алдааг тооцно");
    }
    X.sync();
  }
  const tpN = (i) => i === 0 ? (rt.info.closed ? "Rp1" : "A") : i === NS ? (rt.info.closed ? "Rp1" : "B") : "ХЦ" + i;
  function moveStaff() {
    if (peg) { X.note("i шалгалтын үед рейк пикет дээр байна", true); return; }
    if (ph !== "done") { X.note("Урдын тооллогыг уншсаны дараа арын рейкийг урагш шилжүүлнэ", true); return; }
    if (k >= NS - 1) { X.note("Сүүлийн суурь — рейк шилжүүлэх шаардлагагүй", true); return; }
    moved = true; place(); X.step(3);
    X.note(`Арын рейкийг ${tpN(k + 2)} рүү зөөлөө — урдын рейк одоо арын болно (рейкийн тавцанг хөдөлгөхгүй!)`);
  }
  function sums() { let sa = 0, sb = 0, sh = 0, L = 0; for (const r of recs) { sa += r.a.m; sb += r.b.m; sh += r.h; L += r.L; } return { sa, sb, sh, L }; }
  function adjust() {
    if (recs.length < NS) { X.note(`Явц дуусаагүй: ${recs.length}/${NS} суурь`, true); return; }
    const s = sums(), Lkm = s.L / 1000, f = rt.info.closed ? s.sh : s.sh - (rt.HB - H0) * 1000;
    const fIV = 20 * Math.sqrt(Lkm), fT = 50 * Math.sqrt(Lkm), fN = 10 * Math.sqrt(NS);
    let H = H0, cum = 0; const out = [];
    X.clearRows();
    recs.forEach((r, i) => { const v = -f * r.L / s.L; H += (r.h + v) / 1000; cum += r.L; out.push({ v, H, cum }); X.row([`${i + 1} (${tpN(i)}→${tpN(i + 1)})`, r.a.m, r.b.m, +r.L.toFixed(1), +r.h.toFixed(1), +v.toFixed(1), H.toFixed(4)]); });
    const bad = recs.filter((r) => !r.wb || !r.wf).length, ok4 = Math.abs(f) <= fIV, okT = Math.abs(f) <= fT;
    adj = { f, fIV, fT, fN, ok4, okT, out, L: s.L, bad, err: out.map((o, i) => (o.H - rt.P[i + 1].H) * 1000) };
    plotRaw(); drawBoard(); X.step(4);
    const emax = Math.max(...adj.err.map(Math.abs));
    X.result(`Σa − Σb = ${nf(s.sa - s.sb, 1)} мм = Σh ✓ (хуудасны шалгалт). L = ${nf(Lkm, 3)} км, хаалтын алдаа <b>f<sub>h</sub> = ${sgn(f, 1)} мм</b>; зөвшөөрөгдөх: IV анги ±20√L = <b>±${nf(fIV, 1)} мм</b> ${ok4 ? "✓" : "✗"}, техникийн ±50√L = ±${nf(fT, 1)} мм ${okT ? "✓" : "✗"}` + (rt.info.steep ? `, налуу газарт ±10√n = ±${nf(fN, 1)} мм ${Math.abs(f) <= fN ? "✓" : "✗"}` : "") + `. ` +
      (ok4 || (okT && !bad) ? `Засварыг зайтай пропорциональ тараав (v<sub>i</sub> = −f·L<sub>i</sub>/ΣL). Тэгшитгэсэн өндрийн бодит алдаа ≤ ${nf(emax, 1)} мм.` : `<b>Зөвшөөрөгдөхөөс их</b> — ${bad ? `${bad} суурьт утасны шалгалт зөрсөн (бүдүүн алдаа — аравтын оронг буруу уншсан)` : "хэмжилтийг давтах шаардлагатай"}.`) +
      (Math.abs(+X.p.ia) > 10 && X.p.uneq ? ` ⚠️ i = ${X.p.ia}″ ба тэнцүү бус харалт: ${nf(Math.abs(+X.p.ia) / RHO * (dist()[0] - dist()[1]) * 1000 * NS, 1)} мм-ийн систем алдаа хуримтлагдав.` : ""));
    X.sync();
  }
  function plotRaw() {
    let H = H0, cum = 0; const raw = [[0, H0]], adjP = [[0, H0]], tru = [[0, H0]];
    recs.forEach((r, i) => { cum += r.L; H += r.h / 1000; raw.push([+(cum / 1000).toFixed(4), +H.toFixed(4)]); if (adj) { adjP.push([+(adj.out[i].cum / 1000).toFixed(4), +adj.out[i].H.toFixed(4)]); tru.push([+(cum / 1000).toFixed(4), +rt.P[i + 1].H.toFixed(4)]); } });
    X.plotSet(0, raw); X.plotSet(1, adj ? adjP : []); X.plotSet(2, adj ? tru : []);
  }
  // хоёр суурийн арга
  function twoPeg() {
    const A = { x: -2.6, z: 2.55 }, B = { x: 2.6, z: 2.55 }, Dab = 60;
    if (!peg || peg.st === 2) {
      peg = { A, B, at: { x: 0, z: 2.0 }, st: 1 }; place(); aim(stB);
      const HA = rt.Hf(A.x, A.z), HB2 = rt.Hf(B.x, B.z), HI = rt.Hf(0, 2.0) + 1.45;
      const a1 = reading(HI, HA, Dab / 2, 0, 0), b1 = reading(HI, HB2, Dab / 2, 0, 0);
      peg.a1 = a1; peg.b1 = b1; peg.h1 = a1.m - b1.m; peg.HA = HA; peg.HB = HB2;
      X.row(["2 суурь: дунд", a1.m, b1.m, Dab, +peg.h1.toFixed(1), "—", "—"]); show = { w: "b", r: a1, D: Dab / 2 }; flash = 1.2;
      X.note(`1-р байрлал: пикетүүдийн голд (30 + 30 м) — Δh = ${sgn(peg.h1, 1)} мм (i-ийн нөлөө арилна). Дахин дарж A-д ойр тавина.`);
    } else {
      peg.at = { x: -2.25, z: 2.2 }; peg.st = 2; place(); aim(stF);
      const HI = rt.Hf(-2.25, 2.2) + 1.45, DA = 3, DB = Dab + DA;
      const a2 = reading(HI, peg.HA, DA, 0, 0), b2 = reading(HI, peg.HB, DB, 0, 0);
      peg.h2 = a2.m - b2.m; peg.i = RHO * (peg.h2 - peg.h1) / 1000 / (DA - DB);
      X.row(["2 суурь: A-д ойр", a2.m, b2.m, DB, +peg.h2.toFixed(1), "—", `i = ${nf(peg.i, 1)}″`]); show = { w: "f", r: b2, D: DB }; flash = 1.2; X.step(5);
      const ok = Math.abs(peg.i) <= 10, ok2 = Math.abs(peg.i) <= 20;
      X.result(`Хоёр суурийн арга: Δh = ${sgn(peg.h1, 1)} мм (дундаас), Δh′ = ${sgn(peg.h2, 1)} мм (A-аас 3 м) → <b>i = ρ″·(Δh′ − Δh)/(D<sub>A</sub>′ − D<sub>B</sub>′) = ${sgn(peg.i, 1)}″</b> (тохируулсан ${X.p.ia}″). ` +
        (ok ? "Хүлцэл 10″-д багтаж байна ✓" : ok2 ? "10″-ээс их, 20″-д багтана — техникийн нивелирдлэгт л зөвшөөрнө" : "<b>20″-ээс их — багажийг засварт (торын хэвтээ утсыг тохируулах)</b>") +
        ` 100 м харалтад нэг тооллогын алдаа D·tan i = ${nf(100 * Math.abs(peg.i) / RHO * 1000, 1)} мм; тэнцүү харалтад хасагдана.`);
    }
    X.sync();
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#fffdf5"; c.fillRect(0, 0, W, H);
      txt(c, "Нивелирийн дэвтэр", 20, 28, { f: F(30, 800) }); txt(c, RT[rt.kind].n, W - 20, 28, { f: F(18, 600), c: "#64748b", a: "right" });
      const hd = ["Суурь", "a, мм", "b, мм", "L, м", "h, мм", "v, мм", "H, м"], xs = [20, 170, 290, 410, 520, 650, 760];
      hd.forEach((h, i) => txt(c, h, xs[i], 70, { f: F(20, 800), c: "#334155" })); c.fillStyle = "#cbd5e1"; c.fillRect(16, 84, W - 32, 2);
      recs.forEach((r, i) => { const y = 106 + i * 30, o = adj?.out[i];
        [`${i + 1}`, String(r.a.m), String(r.b.m), nf(r.L, 1), sgn(r.h, 1), o ? sgn(o.v, 1) : "—", o ? o.H.toFixed(4) : "—"].forEach((s, j) => txt(c, s, xs[j], y, { f: FM(20, 700), c: (!r.wb || !r.wf) && (j === 1 || j === 2) ? "#dc2626" : "#0f172a" })); });
      const s = sums(), y0 = 106 + NS * 30 + 10; c.fillStyle = "#cbd5e1"; c.fillRect(16, y0 - 14, W - 32, 2);
      txt(c, `Σa − Σb = ${nf(s.sa - s.sb, 1)}   Σh = ${nf(s.sh, 1)} мм`, 20, y0 + 10, { f: FM(20, 700), c: "#1d4ed8" });
      if (adj) { txt(c, `f = ${sgn(adj.f, 1)} мм   f_доп(IV) = ±${nf(adj.fIV, 1)} мм`, 20, y0 + 42, { f: FM(21, 800), c: adj.ok4 ? "#15803d" : "#dc2626" }); }
      if (peg?.i != null) txt(c, `i = ${sgn(peg.i, 1)}″`, W - 20, y0 + 42, { f: FM(22, 800), c: Math.abs(peg.i) <= 10 ? "#15803d" : "#dc2626", a: "right" });
    });
  }
  // дурангийн харагдац: рейкийн дүрс, гурван утас
  function drawReticle() {
    const c = ov.ctx, W = ov.W, H = ov.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    c.save(); c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 4, 0, TAU); c.clip();
    const sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#cfe3f1"); sky.addColorStop(1, "#e8efe0"); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    if (show) {
      const r = show.r, dig = X.p.inst === "dig", span = Math.max(80, show.D * 6.5), k2 = H / (2 * span), sw = Math.min(70, 26 + 900 / show.D);
      const shim = X.p.heat ? (r.m < 500 ? 3 : 1.2) : 0, t = performance.now() / 1000;
      const cv = staffCanvas();
      for (let yy = 0; yy < H; yy += 2) { const mm = r.m + (H / 2 - yy) / k2; if (mm < 0 || mm > 3000) continue; const off = shim ? Math.sin(yy * 0.21 + t * 13) * shim : 0;
        if (dig) { const v = Math.sin(mm * 0.9) + Math.sin(mm * 0.37 + 1) > 0.3; c.fillStyle = v ? "#111" : "#f8fafc"; c.fillRect(W / 2 - sw / 2 + off, yy, sw, 2); }
        else c.drawImage(cv, 0, 3000 - mm, 80, Math.max(1, 2 / k2), W / 2 - sw / 2 + off, yy, sw, 2); }
      c.strokeStyle = "#111827"; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(0, H / 2); c.lineTo(W, H / 2); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.stroke();
      if (!dig) { const du = (r.u - r.m) * k2, dl = (r.m - r.l) * k2; c.beginPath(); c.moveTo(W / 2 - 30, H / 2 - du); c.lineTo(W / 2 + 30, H / 2 - du); c.moveTo(W / 2 - 30, H / 2 + dl); c.lineTo(W / 2 + 30, H / 2 + dl); c.stroke(); }
      c.restore();
      c.fillStyle = "rgba(11,16,32,.8)"; rr(c, 34, H - 74, W - 68, 42, 8); c.fill();
      txt(c, dig ? `R ${(r.m / 1000).toFixed(5)} м · D ${nf(r.D, 2)} м` : `u ${r.u} · m ${r.m} · l ${r.l}`, W / 2, H - 62, { f: FM(13, 800), c: "#7dffb2", a: "center" });
      txt(c, dig ? "DNA03 — бар кодын рейк" : `D = 100·(u − l) = ${nf(r.D, 1)} м ${wireOk(r) ? "✓" : "✗"}`, W / 2, H - 43, { f: F(11.5, 700), c: wireOk(r) ? "#cbd5e1" : "#fca5a5", a: "center" });
    } else { c.restore(); txt(c, "Рейкийг уншина уу", W / 2, H / 2, { f: F(15, 700), c: "#94a3b8", a: "center" }); }
    c.strokeStyle = "#334155"; c.lineWidth = 6; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 4, 0, TAU); c.stroke();
  }

  const I = {
    title: "Геометр нивелирдлэг: битүү явц, хаалтын алдаа, тэгшитгэл, нивелирийн шалгалт (i өнцөг)",
    goal: "Нивелир, рейкээр реперээс эхэлсэн битүү явцыг хийж арын/урдын тооллогоос <b>өндөржилт, цэгүүдийн өндөр</b>-ийг тооцоолох; <b>хаалтын алдаа</b>-г зөвшөөрөгдөх хэмжээтэй (IV анги ±20√L мм, техникийн ±50√L мм) харьцуулан засвар тарааж, хоёр суурийн аргаар нивелирийн гол нөхцөл (i өнцөг)-ийг шалгах.",
    kit: ["Оптик/дижитал нивелир (компенсатортой), штатив", "3 м шаталсан рейк 2 ш, рейкийн тавцан (башмак)", "Репер", "Хэмжилтийн дэвтэр", "50 м туузан метр"],
    theory: "<p><b>Өндөржилт</b> h = a − b (арын тооллого − урдын тооллого); дараагийн цэгийн өндөр H<sub>i+1</sub> = H<sub>i</sub> + h. Багажийн горизонтын арга: HI = H + a, H<sub>урд</sub> = HI − b. Хуудасны шалгалт: Σa − Σb = Σh = H<sub>төгс</sub> − H<sub>эх</sub>.</p>" +
      "<p><b>Хаалтын алдаа:</b> битүү явцад f<sub>h</sub> = Σh, холбосон явцад f<sub>h</sub> = Σh − (H<sub>B</sub> − H<sub>A</sub>). Зөвшөөрөгдөх: IV анги ±20 мм·√L[км], техникийн ±50·√L, бартаатай (налуу) газарт ±10·√n (n — суурийн тоо). Засвар суурь бүрт <b>v<sub>i</sub> = −f<sub>h</sub>·L<sub>i</sub>/ΣL</b>.</p>" +
      "<p><b>Зай хэмжих утас:</b> D = 100·(дээд − доод); шалгалт (дээд + доод)/2 ≈ дунд (±3 мм) — аравтын оронг буруу унших бүдүүн алдааг илрүүлнэ.</p>" +
      "<p><b>Нивелирийн гол нөхцөл</b> — харааны тэнхлэг хэвтээ байх. i өнцгийн нөлөө нэг тооллогод D·tan i, өндөржилтэд i·(D<sub>a</sub> − D<sub>b</sub>) → <b>арын ба урдын зай тэнцүү бол хасагдана</b>. Хоёр суурийн арга: i″ = ρ″·(Δh′ − Δh)/(D<sub>A</sub>′ − D<sub>B</sub>′), ρ″ = 206265″; хүлцэл 10″ (20″).</p>" +
      "<p><b>Дэлхийн муруйлт ба рефракц:</b> c = 0.0675·D²[км] м (100 м-т 0.68 мм) — тэнцүү харалтад мөн хасагдана. Рейк θ өнцгөөр хазайвал тооллого L/cos θ болж ≈ +L·(1 − cos θ)-оор өснө (дугуй түвшнээр босоо барина).</p>",
    safety: "Замын дагуу ажиллахдаа тусгал хантааз, тэмдэг; рейкийг цахилгааны шугамын доор босгохгүй; нарны шууд тусгалд багажийг шүхрээр халхлах; штативын хөлийг сайн бэхлэх.",
    steps: ["Нивелирийг арын ба урдын рейкийн дунд тавьж тэгшилнэ", "Арын рейкийн дунд утас ба зай хэмжих утсуудыг уншина", "Урдын рейкийг уншиж өндөржилтийг тооцоолно", "Рейкийг шилжүүлж явцыг репер хүртэл битүүлнэ", "Хаалтын алдааг тооцож зөвшөөрөгдөх хэмжээтэй харьцуулан засвар тараана", "Хоёр суурийн аргаар i өнцгийг шалгана"],
    params: [
      { k: "route", n: "Явц", opts: Object.entries(RT).map(([k, v]) => [k, v.n]), v: "loop" },
      { k: "inst", n: "Багаж", opts: [["opt", "Оптик Ni-025 (σ 0.3 мм + 0.01 мм/м)"], ["dig", "Дижитал DNA03 (σ 0.1 мм)"]], v: "opt" },
      { k: "ia", n: "Харааны тэнхлэгийн алдаа i", u: "″", min: 0, max: 40, step: 1, v: 10 },
      { k: "sight", n: "Харалтын урт", u: "м", min: 20, max: 100, step: 5, v: 50 },
      { k: "uneq", n: "Тэнцүү бус харалт (арын 1.55·D, урдын 0.45·D)", bool: true, v: false },
      { k: "heat", n: "Агаарын чичирхийлэл (халуун өдөр)", bool: true, v: false },
      { k: "tilt", n: "Рейк хазайсан (дугуй түвшин зөрсөн)", bool: true, v: false },
    ],
    actions: [{ k: "set", n: "Нивелир тавих (дараагийн суурь)", pri: true, icon: "plus" }, { k: "rb", n: "Арын тооллого", icon: "eye" }, { k: "rf", n: "Урдын тооллого", icon: "eye" }, { k: "mv", n: "Рейк шилжүүлэх", icon: "shuffle" }, { k: "adj", n: "Битүүлж тэгшитгэх", icon: "check" }, { k: "peg", n: "Хоёр суурийн шалгалт (i)", icon: "zap" }, { k: "rec", n: "Бүртгэх (Σ мөр)", icon: "rec" }],
    chart: { x: "Явцын зай, км", y: "Өндөр H, м", type: "both", series: [{ n: "H (тэгшитгээгүй)", c: "#2563eb" }, { n: "H (тэгшитгэсэн)", c: "#16a34a" }, { n: "Бодит (нуугдмал)", c: "#94a3b8" }] },
    cols: ["Суурь", "Арын a, мм", "Урдын b, мм", "Зай, м", "h, мм", "Засвар, мм", "H, м"],
    view: { pos: [0.4, 9.6, 15.2], target: [0, 1.0, 0.2] },
    reset() {
      k = -1; ph = "none"; moved = true; recs = []; cur = null; adj = null; peg = null; show = null; flash = 0;
      build(); place(); lv.rot.rotation.y = 0.6; X.plotClear(); X.clearRows(); X.result(null); drawBoard(); drawReticle();
    },
    onParam(key) {
      if (key === "route") { seed = seed0(); I.reset(); }
      else if (key === "inst") { if (recs.length) X.note("Багаж солигдлоо — дараагийн тооллогоос хүчинтэй"); drawReticle(); }
      else if (key === "uneq" && k >= 0) { place(); }
      else if (key === "tilt") place();
    },
    onAction(key) {
      if (key === "set") setup(); else if (key === "rb") readStaff("b"); else if (key === "rf") readStaff("f"); else if (key === "mv") moveStaff();
      else if (key === "adj") adjust(); else if (key === "peg") twoPeg();
      else if (key === "rec") { const s = sums(); X.row(["Σ", s.sa, s.sb, +s.L.toFixed(1), +s.sh.toFixed(1), adj ? +(-adj.f).toFixed(1) : "—", adj ? adj.out[adj.out.length - 1].H.toFixed(4) : "—"]); }
      drawReticle();
    },
    tick(dt, t) {
      if (aimT < 1) { aimT = Math.min(1, aimT + dt * 2.2); lv.rot.rotation.y = lerp(aimFrom, aimTo, ease(aimT)); }
      if (flash > 0) {
        flash -= dt; const st = role(show?.w || "b"), o = lv.g.position;
        const yS = st.position.y + clamp(show ? show.r.m / 1000 : 1.4, 0, 3);
        seg(beam, o.x, o.y + lv.hi, o.z, st.position.x, yS, st.position.z); beam.visible = aimT >= 1 && flash > 0;
      } else beam.visible = false;
      if (X.p.heat && show && Math.floor(t * 8) !== Math.floor((t - dt) * 8)) drawReticle();
      const s = 0.04 * Math.sin(t * 2.2); fB.arm.rotation.z = 0.75 + s; fF.arm.rotation.z = 0.75 - s;
      setL(lbl, peg ? (peg.st === 1 ? "i шалгалт: дунд байрлал" : "i шалгалт: A-д ойр") : k < 0 ? `${RT[rt.kind].n.split(" (")[0]} · Rp1 = ${H0.toFixed(3)} м` : `Суурь ${k + 1}/${NS} · ${ph === "set" ? "тэгшилсэн" : ph === "back" ? "арын уншсан" : "дууссан"}`);
      const lb = (st) => peg ? (st === stB ? "A" : "B") : st === SB() ? (cur?.b ? `арын a = ${cur.b.m}` : "арын") : (cur?.f ? `урдын b = ${cur.f.m}` : "урдын"); setL(lblB, lb(stB)); setL(lblF, lb(stF));
    },
    read() {
      const s = sums(), r = show?.r;
      return [["Тооллого u / m / l", r ? `${r.u} / ${r.m} / ${r.l}` : "—", r ? "мм" : ""], ["Зай D", r ? nf(r.D, 1) : "—", r ? "м" : ""], ["Өндөржилт h", cur?.f && ph === "done" ? sgn(cur.b.m - cur.f.m, 1) : "—", "мм"],
        ["Σa − Σb", recs.length ? sgn(s.sa - s.sb, 1) : "—", "мм"], ["Хаалт f / f_доп", adj ? `${sgn(adj.f, 1)} / ±${nf(adj.fIV, 1)}` : "—", "мм"], ["H төгсгөл (тэгш.)", adj ? adj.out[adj.out.length - 1].H.toFixed(4) : "—", "м"], ["i өнцөг (шалгалт)", peg?.i != null ? sgn(peg.i, 1) : "—", "″"]];
    },
    busy: () => aimT < 1 || flash > 0,
    snap: () => ({ seed, k, ph, moved, recs, adj: !!adj, peg: peg ? { st: peg.st, h1: peg.h1, h2: peg.h2, i: peg.i } : null }),
    load(s) {
      if (!s) return; seed = +s.seed || seed; build(); X.clearRows();
      recs = Array.isArray(s.recs) ? s.recs.map((r) => ({ k: +r.k || 0, a: r.a, b: r.b, Db: +r.Db || 0, Df: +r.Df || 0, h: +r.h || 0, L: +r.L || 0, wb: !!r.wb, wf: !!r.wf })) : [];
      k = Number.isFinite(+s.k) ? +s.k : -1; ph = s.ph || "none"; moved = !!s.moved; cur = recs.length && ph === "done" ? { k, b: recs[recs.length - 1].a, f: recs[recs.length - 1].b } : { k };
      adj = null; recs.forEach((r, i) => X.row([`${i + 1} (${tpN(i)}→${tpN(i + 1)})`, r.a.m, r.b.m, +r.L.toFixed(1), +r.h.toFixed(1), "—", "—"]));
      if (s.adj && recs.length === NS) adjust(); place(); plotRaw(); drawBoard(); drawReticle();
    },
  };
  shadow(lv.g); [stB, stF, fB.g, fF.g, fI.g].forEach(shadow);
  return I;
};

/* ======================= geod.ts — тахеометрийн полигонометр ======================= */
// жижиг кампусын диорама (ногоон талбай, зам, байшин, мод) — олон горимд ашиглана
function campus(X, W = 15.2, D = 6.4, o = {}) {
  const g = new T.Group();
  const gr = X.box(W, 0.12, D, o.grass || "#86a95a", { r: 0.95 }); g.add(gr); X.tag(gr, o.tag || "Кампусын талбай (диорама)");
  const ed = X.box(W + 0.2, 0.08, D + 0.2, "#5b4a36", { r: 0.9 }); ed.position.y = -0.02; g.add(ed);
  const road = X.box(W, 0.02, 0.7, "#6b7280", { r: 0.85 }); road.position.set(0, 0.12, D / 2 - 0.55); g.add(road);
  for (let x = -W / 2 + 0.6; x < W / 2; x += 1.3) { const l = X.box(0.5, 0.005, 0.05, "#f8fafc"); l.position.set(x, 0.14, D / 2 - 0.55); g.add(l); }
  const path = X.box(0.4, 0.015, D - 1, "#d6cfc2", { r: 0.9 }); path.position.set(o.px ?? 1.2, 0.12, -0.5); g.add(path);
  const bl = [[-5.6, -2.3, 2.6, 1.6, 1.4, "#e2d6c2"], [4.8, -2.4, 3.6, 1.2, 1.9, "#cbd5e1"]].concat(o.blocks || []);
  for (const [x, z, w, d, h, c] of bl) { const b = X.box(w, h, d, c, { r: 0.7 }); b.position.set(x, 0.12, z); g.add(b); const rf = X.box(w + 0.06, 0.06, d + 0.06, "#64748b"); rf.position.set(x, 0.12 + h, z); g.add(rf);
    for (let i = 0; i < Math.floor(w / 0.45); i++) for (let j = 0; j < Math.floor(h / 0.45); j++) { const wn = X.box(0.22, 0.22, 0.01, "#93c5fd", { r: 0.2, m: 0.3 }); wn.position.set(x - w / 2 + 0.3 + i * 0.45, 0.32 + j * 0.45, z + d / 2 + 0.005); g.add(wn); } }
  const trees = o.trees || [[-2.4, -2.6], [-1.6, -2.8], [6.9, 0.6], [-6.9, 0.8], [2.6, -2.7], [-7.0, -1.2]];
  const tg = new T.ConeGeometry(0.32, 0.9, 9), tk = new T.CylinderGeometry(0.05, 0.06, 0.35, 6); tk.translate(0, 0.175, 0); tg.translate(0, 0.75, 0);
  const tm = X.mat("#3f7d3a", { r: 0.8 }), km = X.mat("#6b4f35", { r: 0.9 });
  for (const [x, z] of trees) { const t1 = new T.Mesh(tk, km), t2 = new T.Mesh(tg, tm); t1.position.set(x, 0.12, z); t2.position.set(x, 0.12, z); g.add(t1, t2); }
  return g;
}

GD.ts = (X) => {
  const TR = {
    p5: { n: "5 оройт битүү полигон (тал 110–170 м)", n0: 5, kind: "closed", r: [95, 125] },
    p4: { n: "4 оройт битүү полигон (богино тал 40–70 м)", n0: 4, kind: "closed", r: [32, 44] },
    link: { n: "Холбосон явц (хоёр мэдэгдэх цэгийн хооронд)", n0: 5, kind: "link", r: [0, 0] },
  };
  const Y0 = 0.13, PC_TRUE = -30, C2 = 12, IDX = 8; // талбайн гадаргуу, призмийн бодит тогтмол (мм), 2c (″), индексийн алдаа (″)
  let seed = seed0(), R = rng(seed), net = null;

  /* ---- 3D ---- */
  X.add(shadow(campus(X)), 0, 0, 0);
  const ts = totalStation(X); X.add(ts.g); X.add(ts.beam); X.tag(ts.g, "Электрон тахеометр (2″, 2 мм + 2 ppm), оптик төвлөрүүлэгчтэй трегер");
  const ppB = prismPole(X, 1.5), ppF = prismPole(X, 1.5); X.add(ppB.g); X.add(ppF.g);
  X.tag(ppB.g, "Арын цэгийн призм (вехтэй, дугуй түвшинтэй)"); X.tag(ppF.g, "Урдын цэгийн призм");
  const fB = figure(X, "#f97316"), fF = figure(X, "#22c55e"), fS = figure(X, "#3b82f6", { reach: 0.5 }); X.add(fB.g); X.add(fF.g); X.add(fS.g);
  const met = X.device({ w: 0.42, h: 0.28, d: 0.16, color: "#fef3c7", screen: { w: 0.34, h: 0.14, y: 0.17, bg: "#0b1a12", px: 200 } });
  const metPole = X.cyl(0.015, 0.015, 0.8, "#64748b"); X.add(metPole); X.add(met.g); X.tag(met.g, "Термометр, барометр (цаг уурын хэмжүүр)");
  const marks = [], mlab = []; for (let i = 0; i < 9; i++) { const m = mark(X, { k: "pillar", h: 0.14 }); X.add(m); m.visible = false; marks.push(m); mlab.push(X.label("", m)); }
  const legs = lines(X, 40, "#fde047", { op: 0.9 }), adjL = lines(X, 40, "#22c55e"); X.add(legs.obj); X.add(adjL.obj);
  const ck = mark(X, { k: "pillar", h: 0.2 }); X.add(ck); X.tag(ck, "Шалгах цэг (мэдэгдэх координаттай)"); const ckL = X.label("Шалгах", ck);
  const ov = X.overlay({ title: "Тахеометрийн дэлгэц", w: 270, h: 150 });
  const lbl = X.label("", [0, 2.6, 0], { cls: "big" });

  /* ---- сүлжээ (нуугдмал үнэн координат) ---- */
  function build() {
    R = rng(seed); const t = TR[X.p.trav] || TR.p5, P = [];
    if (t.kind === "closed") {
      for (let i = 0; i < t.n0; i++) { const az = (i / t.n0) * 360 + (R() - 0.5) * 22 + 200, r = lerp(t.r[0], t.r[1], R()); P.push({ X: 5000 + r * Math.cos(az * D2R) * 0.85, Y: 3000 + r * Math.sin(az * D2R) * 1.45, H: 1310 + (R() - 0.5) * 6 }); }
    } else {
      let x = 5000, y = 3000; P.push({ X: x, Y: y, H: 1312 });
      for (let i = 1; i < t.n0; i++) { const az = 80 + (R() - 0.5) * 50, d = 190 + 90 * R(); x += d * Math.cos(az * D2R); y += d * Math.sin(az * D2R); P.push({ X: x, Y: y, H: 1312 + (R() - 0.5) * 10 }); }
    }
    P.forEach((p, i) => (p.n = t.kind === "link" ? (i === 0 ? "A" : i === P.length - 1 ? "B" : "П" + i) : "П" + (i + 1)));
    let RA = null, QB = null;
    if (t.kind === "link") { const a = P[0], b = P[P.length - 1]; RA = { X: a.X - 210, Y: a.Y - 95, H: 1315, n: "Ж1" }; QB = { X: b.X + 160, Y: b.Y + 130, H: 1308, n: "Ж2" }; }
    // дүрсийн масштаб
    const all = P.concat(RA ? [RA, QB] : []), xs = all.map((p) => p.Y), zs = all.map((p) => p.X), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    const k = Math.min(12.4 / (Math.max(...xs) - Math.min(...xs) || 1), 4.6 / (Math.max(...zs) - Math.min(...zs) || 1));
    const map = (p) => ({ x: (p.Y - cx) * k, z: -(p.X - cz) * k - 0.25 });
    const CK = { X: P[1].X + (P[2].X - P[1].X) * 0.3 + 25, Y: P[1].Y + (P[2].Y - P[1].Y) * 0.3 - 30, H: 1311, n: "Ш" };
    net = { t, P, RA, QB, map, k, CK, ec: P.map(() => [gss(R) * 0.7, gss(R) * 0.7]) };
    marks.forEach((m, i) => { const p = i < P.length ? P[i] : i === P.length ? RA : i === P.length + 1 ? QB : null; m.visible = !!p; mlab[i].show(!!p); if (p) { const q = map(p); m.position.set(q.x, Y0, q.z); mlab[i].set(p.n); } });
    const q = map(CK); ck.position.set(q.x, Y0, q.z);
  }
  // станц i-ийн арын/урдын цэг
  const nSt = () => net.P.length;
  const backOf = (i) => net.t.kind === "closed" ? net.P[(i - 1 + nSt()) % nSt()] : i === 0 ? net.RA : net.P[i - 1];
  const foreOf = (i) => net.t.kind === "closed" ? net.P[(i + 1) % nSt()] : i === nSt() - 1 ? net.QB : net.P[i + 1];
  const az = (a, b) => n360(Math.atan2(b.Y - a.Y, b.X - a.X) * R2D);
  const hd = (a, b) => Math.hypot(b.X - a.X, b.Y - a.Y);
  const ppmAtm = () => 281.8 - 0.29065 * (+X.p.p) / (1 + 0.00366 * (+X.p.t));

  /* ---- хэмжилтийн загвар ---- */
  let i = -1, st = null, obs = [], adj = null, chk = null, last = null, anim = null;
  const sigA = () => (+X.p.cls || 2) * Math.SQRT2;
  // центрийн алдаатай бодит байрлал (мм → м)
  function ctr(p, idx) { const sc = (+X.p.ce || 0) / 1000, e = idx >= 0 && idx < net.ec.length ? net.ec[idx] : [0, 0]; return { X: p.X + e[0] * sc, Y: p.Y + e[1] * sc, H: p.H }; }
  function observe(tgt, tIdx, face) {
    const S = ctr(net.P[i], i), Tt = ctr(tgt, tIdx), A = az(S, Tt), HD = hd(S, Tt), hi = 1.55, ht = 1.5, dh = Tt.H + ht - S.H - hi;
    const Z = 90 - Math.atan2(dh, HD) * R2D, SDt = Math.hypot(HD, dh);
    const c = C2 / 2 / 3600, ix = IDX / 3600, s = sigA() / 3600;
    let Hz = A - st.o + (face === "L" ? c : 180 - c) + gss(R) * s;
    let V = (face === "L" ? Z : 360 - Z) + ix + gss(R) * s * 1.2;
    const ppm = ppmAtm(), raw = SDt / (1 + ppm * 1e-6) - PC_TRUE / 1000 + gss(R) * (0.002 + 2e-6 * SDt);
    const SD = raw * (X.p.ppmOn ? 1 + ppm * 1e-6 : 1) + (+X.p.pc) / 1000;
    return { Hz: n360(Hz), V: n360(V), SD, A, Z, SDt, HDt: HD };
  }
  function turnTo(tgt, face) { const S = net.map(net.P[i]), q = net.map(tgt), dx = q.x - S.x, dz = q.z - S.z; let to = Math.atan2(-dz, dx) + (face === "R" ? Math.PI : 0); const fr = ts.alid.rotation.y; while (to - fr > Math.PI) to -= TAU; while (to - fr < -Math.PI) to += TAU; anim = { t: 0, a0: fr, a1: to, e0: ts.tel.rotation.z, e1: face === "R" ? Math.PI : 0, tgt }; }
  function placeAll() {
    if (i < 0) { const q = net.map(net.P[0]); ts.g.position.set(q.x + 0.8, Y0, q.z + 0.6); }
    else { const q = net.map(net.P[i]); ts.g.position.set(q.x, Y0, q.z); }
    const bi = Math.max(0, i), b = net.map(backOf(bi)), f = net.map(foreOf(bi));
    ppB.g.position.set(b.x, Y0, b.z); ppF.g.position.set(f.x, Y0, f.z);
    const s = ts.g.position;
    for (const [pp, fg] of [[ppB, fB], [ppF, fF]]) { const dx = s.x - pp.g.position.x, dz = s.z - pp.g.position.z, l = Math.hypot(dx, dz) || 1; pp.g.rotation.y = Math.atan2(-dz, dx); fg.g.position.set(pp.g.position.x - dz / l * 0.3, Y0, pp.g.position.z + dx / l * 0.3); fg.g.rotation.y = Math.atan2(-dz, dx) + Math.PI / 2; }
    fS.g.position.set(s.x - 0.5, Y0, s.z + 0.35); fS.g.rotation.y = 0.5;
    met.g.position.set(s.x + 0.55, Y0 + 0.8, s.z + 0.45); metPole.position.set(s.x + 0.55, Y0, s.z + 0.45);
    met.scr.set([`t ${(+X.p.t).toFixed(0)} °C`, `p ${(+X.p.p).toFixed(0)} гПа`]);
    let c = 0; const P = net.P, m = net.map;
    const segs = net.t.kind === "closed" ? P.map((p, j) => [p, P[(j + 1) % P.length]]) : [[net.RA, P[0]]].concat(P.slice(0, -1).map((p, j) => [p, P[j + 1]]), [[P[P.length - 1], net.QB]]);
    for (const [a, b] of segs) { const A = m(a), B = m(b); legs.P.set([A.x, Y0 + 0.02, A.z, B.x, Y0 + 0.02, B.z], c * 6); c++; } legs.set(c);
    legs.obj.material.color.copy(X.col("#fde68a")); legs.obj.material.opacity = 0.55;
  }
  function setup() {
    if (st && !st.done) { X.note("Энэ цэгийн хэмжилтийг бүртгэж дуусгана уу («Бүртгэх»)", true); return; }
    if (i >= nSt() - 1) { X.note("Бүх оройд хэмжлээ — «Тооцоолж тэгшитгэх»", true); return; }
    i++; st = { o: (R() * 360), done: false }; placeAll(); turnTo(backOf(i), "L"); X.step(0);
    X.note(`${net.P[i].n} дээр төвлөрүүлж тэгшлэв (оптик төвлөрүүлэгч, центрийн алдаа ~${X.p.ce} мм); багажийн өндөр i = 1.550 м`);
    if (i === 0 && X.p.ppmOn) X.step(1);
  }
  function need() { if (!st || st.done) { X.note("Эхлээд багажийг дараагийн цэгт тавина", true); return false; } return true; }
  function bs() {
    if (!need()) return; const b = backOf(i), bi = net.P.indexOf(b);
    st.o = n360(az(ctr(net.P[i], i), ctr(b, bi)) + gss(R) * 0.01); st.bL = observe(b, bi, "L"); turnTo(b, "L"); last = { ...st.bL, face: "L", tgt: b.n }; X.step(2);
    X.note(`Арын цэг ${b.n}-д онилж тойргийг 0°00′00″ болгов`);
  }
  function fl() {
    if (!need()) return; if (!st.bL) { X.note("Эхлээд арын цэгт онилно", true); return; }
    const f = foreOf(i), fi = net.P.indexOf(f); st.fL = observe(f, fi, "L"); turnTo(f, "L"); last = { ...st.fL, face: "L", tgt: f.n }; X.step(2);
  }
  function fr() {
    if (!need()) return; if (!st.fL) { X.note("Эхлээд КЗ-аар хэмжинэ", true); return; }
    if (X.p.single) { X.note("«Зөвхөн КЗ» сонгогдсон — КБ хэмжихгүй", true); return; }
    const f = foreOf(i), fi = net.P.indexOf(f), b = backOf(i), bi = net.P.indexOf(b);
    st.fR = observe(f, fi, "R"); st.bR = observe(b, bi, "R"); turnTo(f, "R"); last = { ...st.fR, face: "R", tgt: f.n }; X.step(3);
  }
  function record() {
    if (!need()) return; if (!st.fL) { X.note("Хэмжилт хийгээгүй байна", true); return; }
    const two = !!st.fR && !X.p.single;
    const mean = (L, Rr) => { const d = n180(Rr.Hz - 180 - L.Hz); return n360(L.Hz + d / 2); };
    const HB = two ? mean(st.bL, st.bR) : st.bL.Hz, HF = two ? mean(st.fL, st.fR) : st.fL.Hz;
    const beta = n360(HB - HF);
    const c2 = two ? n180(st.fL.Hz - (st.fR.Hz - 180)) * 3600 : null;
    const Zm = two ? (st.fL.V - st.fR.V + 360) / 2 : st.fL.V, ixm = two ? ((st.fL.V + st.fR.V - 360) / 2) * 3600 : null;
    const SD = two ? (st.fL.SD + st.fR.SD) / 2 : st.fL.SD, HDm = SD * Math.sin(Zm * D2R);
    const o = { i, n: net.P[i].n, beta, HD: HDm, SD, Z: Zm, c2, ix: ixm, two };
    obs[i] = o; st.done = true;
    X.row([o.n, dms(beta, 1), "—", "—", HDm.toFixed(3), "—", "—", "—", "—"]);
    X.note(`${o.n}: β = ${dms(beta, 1)}${two ? `, 2c = ${sec(c2)}, MO = ${sec(ixm)}` : " (зөвхөн КЗ — 2c, индексийн алдаа хасагдаагүй)"}, D = ${HDm.toFixed(3)} м`);
    if (obs.filter(Boolean).length === nSt()) X.step(4);
    X.sync();
  }
  function compute() {
    const n = nSt(); if (obs.filter(Boolean).length < n) { X.note(`Хэмжилт дутуу: ${obs.filter(Boolean).length}/${n} цэг`, true); return; }
    const P = net.P, closed = net.t.kind === "closed", B = obs.map((o) => o.beta), sumB = B.reduce((a, b) => a + b, 0);
    let a0, aEnd, theo;
    if (closed) { theo = (n - 2) * 180; a0 = az(P[0], P[1]); }
    else { a0 = az(net.RA, P[0]); aEnd = az(P[n - 1], net.QB); theo = a0 - aEnd + n * 180; while (theo - sumB > 180) theo -= 360; while (sumB - theo > 180) theo += 360; }
    const fB = (sumB - theo) * 3600, cls = +X.p.cls || 2, fAllow = 2 * cls * Math.sqrt(n), f4 = 20 * Math.sqrt(n), fT = 60 * Math.sqrt(n);
    const Bc = B.map((b) => b - fB / n / 3600);
    // дирекцийн өнцгүүд (баруун өнцгөөр): α_i+1 = α_i + 180° − β
    const al = [], D = [], dX = [], dY = [];
    if (closed) { al[0] = a0; for (let j = 1; j < n; j++) al[j] = n360(al[j - 1] + 180 - Bc[j]); }
    else { let a = a0; for (let j = 0; j < n - 1; j++) { a = n360(a + 180 - Bc[j]); al[j] = a; } }
    const nl = closed ? n : n - 1;
    for (let j = 0; j < nl; j++) { D[j] = obs[j].HD; dX[j] = D[j] * Math.cos(al[j] * D2R); dY[j] = D[j] * Math.sin(al[j] * D2R); }
    const sX = dX.reduce((a, b) => a + b, 0), sY = dY.reduce((a, b) => a + b, 0), sD = D.reduce((a, b) => a + b, 0);
    const fx = closed ? sX : sX - (P[n - 1].X - P[0].X), fy = closed ? sY : sY - (P[n - 1].Y - P[0].Y), fs = Math.hypot(fx, fy), Tinv = sD / (fs || 1e-9);
    const XY = [{ X: P[0].X, Y: P[0].Y }], raw = [{ X: P[0].X, Y: P[0].Y }], vx = [], vy = [];
    for (let j = 0; j < nl; j++) { vx[j] = -fx * D[j] / sD; vy[j] = -fy * D[j] / sD; raw.push({ X: raw[j].X + dX[j], Y: raw[j].Y + dY[j] }); XY.push({ X: XY[j].X + dX[j] + vx[j], Y: XY[j].Y + dY[j] + vy[j] }); }
    let A2 = 0; if (closed) for (let j = 0; j < n; j++) A2 += XY[j].X * (XY[(j + 1) % n].Y - XY[(j - 1 + n) % n].Y);
    const err = XY.slice(0, n).map((p, j) => Math.hypot(p.X - P[j].X, p.Y - P[j].Y) * 1000);
    adj = { fB, fAllow, f4, fT, Bc, al, D, dX, dY, vx, vy, fx, fy, fs, Tinv, XY, raw, area: Math.abs(A2) / 2, err, sD, closed, n, nl };
    X.clearRows();
    for (let j = 0; j < n; j++) X.row([P[j].n, dms(B[j], 1), dms(Bc[j], 1), j < nl ? dms(al[j], 1) : "—", j < nl ? D[j].toFixed(3) : "—", j < nl ? (dX[j] + vx[j]).toFixed(3) : "—", j < nl ? (dY[j] + vy[j]).toFixed(3) : "—", XY[j].X.toFixed(3), XY[j].Y.toFixed(3)]);
    // график ба 3D дүрс
    const ex = 100, pr = raw.map((p) => [+p.Y.toFixed(3), +p.X.toFixed(3)]), pa = XY.map((p) => [+p.Y.toFixed(3), +p.X.toFixed(3)]);
    const end = raw[raw.length - 1], tgt = closed ? P[0] : P[n - 1];
    X.plotSet(0, pr); X.plotSet(1, pa); X.plotSet(2, [[+tgt.Y.toFixed(3), +tgt.X.toFixed(3)], [+(tgt.Y + (end.Y - tgt.Y) * ex).toFixed(3), +(tgt.X + (end.X - tgt.X) * ex).toFixed(3)]]);
    let c = 0; for (let j = 0; j < XY.length - 1; j++) { const a = net.map(raw[j]), b = net.map(raw[j + 1]); adjL.P.set([a.x, Y0 + 0.05, a.z, b.x, Y0 + 0.05, b.z], c * 6); c++; } adjL.set(c);
    X.step(5);
    const ok = Math.abs(fB) <= f4, relOK = Tinv >= 2000;
    X.result(`Өнцгийн хаалт <b>f<sub>β</sub> = Σβ − ${closed ? "(n − 2)·180°" : "(α<sub>эх</sub> − α<sub>төгс</sub> + n·180°)"} = ${sec(fB)}</b>; зөвшөөрөгдөх ±2m<sub>β</sub>√n = ±${nf(fAllow, 1)}″, 4-р анги ±20″√n = ±${nf(f4, 0)}″ ${ok ? "✓" : "✗"}, техникийн ±1′√n = ±${nf(fT, 0)}″. ` +
      `Координатын хаалт f<sub>x</sub> = ${sgn(fx * 1000, 0)} мм, f<sub>y</sub> = ${sgn(fy * 1000, 0)} мм, <b>f<sub>s</sub> = ${nf(fs * 1000, 0)} мм</b>, харьцангуй <b>1/T = 1/${Math.round(Tinv)}</b> (ΣD = ${nf(sD, 1)} м) — ${Tinv >= 10000 ? "1-р зэрэг (≤ 1/10000)" : Tinv >= 5000 ? "2-р зэрэг (≤ 1/5000)" : relOK ? "техникийн (≤ 1/2000)" : "<b>шаардлага хангахгүй</b>"}. ` +
      (closed ? `Талбай S = ${nf(adj.area, 1)} м² (${nf(adj.area / 1e4, 4)} га). ` : "") +
      `Тэгшитгэсэн цэгүүдийн бодит алдаа ≤ ${nf(Math.max(...err), 0)} мм.` +
      (!X.p.ppmOn && Math.abs(ppmAtm()) > 15 ? ` ⚠️ ppm засвар оруулаагүй: агаарын засвар ${sgn(ppmAtm(), 1)} ppm → зай бүр ${nf(Math.abs(ppmAtm()) * sD / nl / 1000, 1)} мм богино.` : "") +
      (+X.p.pc !== PC_TRUE ? ` ⚠️ Призмийн тогтмол буруу (${X.p.pc} ≠ ${PC_TRUE} мм): зай бүрт ${sgn(+X.p.pc - PC_TRUE, 1)} мм.` : "") +
      (X.p.single ? " ⚠️ Зөвхөн КЗ: 2c = 12″-ийн систем алдаа өнцөг бүрт үлдсэн." : ""));
    X.sync();
  }
  function stake() {
    if (!adj) { X.note("Эхлээд полигоныг тэгшитгэнэ", true); return; }
    const S = adj.XY[1], Sb = adj.XY[0], tS = ctr(net.P[1], 1), tB = ctr(net.P[0], 0), Ct = net.CK;
    const angTrue = n360(az(tS, Ct) - az(tS, tB)) + gss(R) * sigA() / 3600, d = hd(tS, Ct) + gss(R) * 0.003;
    const a = n360(az(Sb, S) + 180 + angTrue), Xc = S.X + d * Math.cos(a * D2R), Yc = S.Y + d * Math.sin(a * D2R);
    chk = { dX: (Xc - Ct.X) * 1000, dY: (Yc - Ct.Y) * 1000 }; chk.d = Math.hypot(chk.dX, chk.dY);
    X.note(`Шалгах цэг Ш: ΔX = ${sgn(chk.dX, 0)} мм, ΔY = ${sgn(chk.dY, 0)} мм (${nf(chk.d, 0)} мм) — ${chk.d < 30 ? "зөвшөөрөгдөх хэмжээнд ✓" : "их — хэмжилт, тогтмолуудыг шалгана"}`, chk.d >= 30);
    X.row(["Ш (шалгалт)", "—", "—", "—", +d.toFixed(3), (chk.dX / 1000).toFixed(3), (chk.dY / 1000).toFixed(3), Xc.toFixed(3), Yc.toFixed(3)]);
  }
  function drawScreen() {
    const c = ov.ctx, W = ov.W, H = ov.H; c.fillStyle = "#1f2937"; c.fillRect(0, 0, W, H);
    rr(c, 8, 8, W - 16, H - 16, 8); c.fillStyle = "#cfe6d2"; c.fill();
    const L = last, row = (k, v, y) => { txt(c, k, 20, y, { f: FM(15, 700), c: "#0b1a12" }); txt(c, v, W - 20, y, { f: FM(17, 800), c: "#0b1a12", a: "right" }); };
    txt(c, L ? `${L.tgt} · ${L.face === "L" ? "КЗ (I)" : "КБ (II)"}` : "Хэмжилт хүлээж байна", 20, 24, { f: F(13, 800), c: "#14532d" });
    txt(c, `ppm ${X.p.ppmOn ? sgn(ppmAtm(), 1) : "0.0"} · PC ${X.p.pc}`, W - 20, 24, { f: FM(11, 700), c: "#14532d", a: "right" });
    row("Hz", L ? dms(L.Hz, 0) : "—", 54); row("V", L ? dms(L.V, 0) : "—", 80); row("SD", L ? L.SD.toFixed(3) + " м" : "—", 106);
    row("HD", L ? (L.SD * Math.abs(Math.sin(L.V * D2R))).toFixed(3) + " м" : "—", 130);
    ts.scr.set((cc, w, h) => { cc.fillStyle = "#cfe6d2"; cc.fillRect(0, 0, w, h); txt(cc, L ? dms(L.Hz, 0) : "Hz", w / 2, h * 0.35, { f: FM(20, 800), c: "#0b1a12", a: "center" }); txt(cc, L ? L.SD.toFixed(3) : "SD", w / 2, h * 0.72, { f: FM(20, 800), c: "#0b1a12", a: "center" }); });
  }

  const I = {
    title: "Электрон тахеометр: өнцөг, зайн хэмжилт, битүү полигоны тэгшитгэл (Боудичийн арга)",
    goal: "Электрон тахеометрээр хэвтээ өнцгийг <b>бүтэн гараагаар (КЗ/КБ)</b>, налуу зайг ойлгуурт хэмжиж агаарын (ppm) засвар оруулан хэвтээ тэнхлэгт шилжүүлэх; битүү полигоны <b>өнцгийн ба шугаман хаалтын алдаа</b>-г зөвшөөрөгдөх хэмжээтэй харьцуулж, Боудичийн аргаар тэгшитгэн цэгүүдийн <b>координат, талбай</b>-г тооцоолох.",
    kit: ["Электрон тахеометр (2″, 2 мм + 2 ppm), штатив, оптик төвлөрүүлэгчтэй трегер", "Ойлгуур призм (тогтмол −30/0 мм) вехтэй, мини призм", "Термометр, барометр", "Ган туузан метр (багажийн өндөр)", "Цэгийн тэмдэг"],
    theory: "<p><b>Бүтэн гараа (КЗ/КБ):</b> хоёр байрлалын дундаж нь коллимацийн (2c = L − R ± 180°) ба индексийн алдааг (зенит өнцөгт L + R = 360°) хасна: Z = (L − R + 360°)/2, MO = (L + R − 360°)/2.</p>" +
      "<p><b>Зай:</b> D = D′ + ppm·D′·10⁻⁶ + призмийн тогтмол; ppm ≈ 281.8 − 0.29065·p[гПа]/(1 + 0.00366·t[°C]) (1 °C ≈ 1 ppm, 3.6 гПа ≈ 1 ppm). Хэвтээ зай HD = SD·sin Z; өндөржилт Δh = SD·cos Z + i − v (+ (1 − k)·HD²/2R).</p>" +
      "<p><b>Полигон:</b> f<sub>β</sub> = Σβ − (n − 2)·180° (дотоод өнцөг); зөвшөөрөгдөх ±2·m<sub>β</sub>·√n (техникийн 1′·√n, 4-р анги 20″·√n). Дирекцийн өнцөг α<sub>i+1</sub> = α<sub>i</sub> + 180° − β (баруун өнцөг); ΔX = D·cos α, ΔY = D·sin α; f<sub>x</sub> = ΣΔX, f<sub>y</sub> = ΣΔY, f<sub>s</sub> = √(f<sub>x</sub>² + f<sub>y</sub>²), харьцангуй алдаа 1/T = f<sub>s</sub>/ΣD (техникийн ≤ 1/2000, 2-р зэрэг 1/5000, 1-р зэрэг 1/10000).</p>" +
      "<p><b>Боудичийн (луужингийн) арга:</b> v<sub>x,i</sub> = −f<sub>x</sub>·D<sub>i</sub>/ΣD, v<sub>y,i</sub> = −f<sub>y</sub>·D<sub>i</sub>/ΣD. Талбай (Гауссын томьёо) 2S = Σ X<sub>i</sub>·(Y<sub>i+1</sub> − Y<sub>i−1</sub>). Центрийн алдааны чиглэлд үзүүлэх нөлөө ≈ e/D·ρ″ — богино талд давамгайлна.</p>",
    safety: "Дуранг нар руу шууд чиглүүлэхгүй (шүүлтүүргүйгээр); лазер заагчийн цацраг (анги 2/3R) нүд рүү чиглүүлэхгүй; штативын хөлд бүдрэхээс сэргийлэх; замд ажиллахдаа тэмдэг тавих.",
    steps: ["Багажийг цэг дээр төвлөрүүлж тэгшлээд өндрийг хэмжинэ", "t, p оруулж ppm засварыг тохируулна", "Арын цэгийг онилж тооллогыг тэглээд урдын цэгт КЗ-аар өнцөг, зайг хэмжинэ", "Дуранг эргүүлж КБ-аар давтан дундажлана", "Бүх оройд давтаж өнцгийн хаалтыг шалгана", "Координатын өсөлтийг тооцож шугаман хаалтыг үнэлэн Боудичаар тэгшитгэнэ"],
    params: [
      { k: "trav", n: "Полигон", opts: Object.entries(TR).map(([k, v]) => [k, v.n]), v: "p5" },
      { k: "cls", n: "Багажийн нарийвчлал", opts: [["1", "1″"], ["2", "2″"], ["5", "5″"]], v: "2" },
      { k: "ce", n: "Центрийн алдаа", u: "мм", min: 0, max: 5, step: 0.5, v: 1 },
      { k: "t", n: "Агаарын температур t", u: "°C", min: -30, max: 35, step: 1, v: 15 },
      { k: "p", n: "Агаарын даралт p", u: "гПа", min: 800, max: 1020, step: 5, v: 860 },
      { k: "ppmOn", n: "ppm засвар оруулсан", bool: true, v: false },
      { k: "pc", n: "Призмийн тогтмол (тохиргоо)", opts: [["0", "0 мм"], ["-30", "−30 мм (бодит)"], ["-34.4", "−34.4 мм"]], v: "-30" },
      { k: "single", n: "Зөвхөн нэг байрлал (КЗ)", bool: true, v: false },
    ],
    actions: [{ k: "set", n: "Дараагийн цэгт тавих", pri: true, icon: "plus" }, { k: "bs", n: "Арын цэгт онилох (0°)", icon: "eye" }, { k: "fl", n: "КЗ хэмжих", icon: "play" }, { k: "fr", n: "КБ хэмжих", icon: "reset" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "adj", n: "Тооцоолж тэгшитгэх", icon: "check" }, { k: "chk", n: "Шалгах цэг (stake check)", icon: "zap" }],
    chart: { x: "Y, м", y: "X, м", type: "both", series: [{ n: "Тэгшитгээгүй", c: "#e11d48" }, { n: "Тэгшитгэсэн", c: "#16a34a" }, { n: "Хаалтын вектор ×100", c: "#f59e0b" }] },
    cols: ["Цэг", "β, ° ′ ″", "Засварласан β", "α", "D, м", "ΔX", "ΔY", "X", "Y"],
    view: { pos: [0.6, 9.4, 14.2], target: [0, 0.9, 0] },
    reset() { i = -1; st = null; obs = []; adj = null; chk = null; last = null; anim = null; build(); placeAll(); adjL.set(0); X.plotClear(); X.clearRows(); X.result(null); drawScreen(); ts.beam.visible = false; },
    onParam(k) {
      if (k === "trav") { seed = seed0(); I.reset(); }
      else if (k === "t" || k === "p") { placeAll(); drawScreen(); }
      else if (k === "ppmOn") { if (X.p.ppmOn) X.step(1); drawScreen(); }
      else drawScreen();
    },
    onAction(k) {
      if (k === "set") setup(); else if (k === "bs") bs(); else if (k === "fl") fl(); else if (k === "fr") fr(); else if (k === "rec") record(); else if (k === "adj") compute(); else if (k === "chk") stake();
      drawScreen();
    },
    tick(dt, t) {
      if (anim) {
        anim.t = Math.min(1, anim.t + dt * 1.6); const e = ease(anim.t);
        ts.alid.rotation.y = lerp(anim.a0, anim.a1, e); ts.tel.rotation.z = lerp(anim.e0, anim.e1, e);
        const o = ts.g.position, q = net.map(anim.tgt), y0 = o.y + ts.hi - 0.08;
        seg(ts.beam, o.x, y0, o.z, q.x, Y0 + 1.5, q.z); ts.beam.visible = anim.t > 0.95;
        if (anim.t >= 1 && (anim.hold = (anim.hold || 0) + dt) > 1.4) { anim = null; ts.beam.visible = false; }
      }
      fB.arm.rotation.z = 0.8 + 0.03 * Math.sin(t * 2); fF.arm.rotation.z = 0.8 - 0.03 * Math.sin(t * 2.3);
      setL(lbl, i < 0 ? `${(TR[X.p.trav] || TR.p5).n.split(" (")[0]} · ${nSt()} цэг` : `Станц ${net.P[i].n} · арын ${backOf(i).n} → урдын ${foreOf(i).n}`);
    },
    read() {
      const L = last, a = adj;
      return [["Hz / V", L ? `${dms(L.Hz, 0)} / ${dms(L.V, 0)}` : "—"], ["SD", L ? L.SD.toFixed(3) : "—", "м"], ["2c / MO (сүүлийн цэг)", obs[i]?.two ? `${sec(obs[i].c2)} / ${sec(obs[i].ix)}` : "—"], ["ppm (агаар)", sgn(ppmAtm(), 1), X.p.ppmOn ? "оруулсан" : "оруулаагүй"],
        ["f_β / зөвш.", a ? `${sec(a.fB)} / ±${nf(a.f4, 0)}″` : "—"], ["f_s", a ? nf(a.fs * 1000, 0) : "—", "мм"], ["1/T", a ? `1/${Math.round(a.Tinv)}` : "—"], ["Талбай", a && a.closed ? `${nf(a.area, 1)} м² (${nf(a.area / 1e4, 3)} га)` : "—"], ["Шалгах цэг Δ", chk ? nf(chk.d, 0) : "—", "мм"]];
    },
    busy: () => !!anim,
    snap: () => ({ seed, obs, i, done: st ? st.done : true, adj: !!adj }),
    load(s) {
      if (!s) return; seed = +s.seed || seed; build(); X.clearRows(); obs = Array.isArray(s.obs) ? s.obs.map((o) => o && ({ ...o, beta: +o.beta, HD: +o.HD })) : [];
      i = Number.isFinite(+s.i) ? +s.i : -1; st = i >= 0 ? { o: 0, done: !!s.done } : null; adj = null;
      obs.forEach((o) => o && X.row([o.n, dms(o.beta, 1), "—", "—", +o.HD.toFixed(3), "—", "—", "—", "—"]));
      placeAll(); if (s.adj) compute(); drawScreen();
    },
  };
  [ppB.g, ppF.g, fB.g, fF.g, fS.g, ts.g].forEach(shadow);
  return I;
};

/* ======================= geod.gnss — GNSS (DOP, SPP, статик, RTK) ======================= */
const WA = 6378137, WF = 1 / 298.257223563, WE2 = WF * (2 - WF), MU = 3.986004418e14, OMGE = 7.2921151467e-5;
// геодезийн → ECEF
function geo2ecef(lat, lon, h) { const s = Math.sin(lat * D2R), c = Math.cos(lat * D2R), N = WA / Math.sqrt(1 - WE2 * s * s); return [(N + h) * c * Math.cos(lon * D2R), (N + h) * c * Math.sin(lon * D2R), (N * (1 - WE2) + h) * s]; }
// UTM (Крюгерийн цуваа, WGS84): → {E, N, k, gam (°)}
function utm(lat, lon, zone = 48) {
  const n = WF / (2 - WF), A = WA / (1 + n) * (1 + n * n / 4 + n ** 4 / 64), al = [n / 2 - 2 * n * n / 3 + 5 * n ** 3 / 16, 13 * n * n / 48 - 3 * n ** 3 / 5, 61 * n ** 3 / 240];
  const l0 = (zone * 6 - 183) * D2R, ph = lat * D2R, dl = lon * D2R - l0, k0 = 0.9996, c2 = 2 * Math.sqrt(n) / (1 + n);
  const t = Math.sinh(Math.atanh(Math.sin(ph)) - c2 * Math.atanh(c2 * Math.sin(ph))), xi = Math.atan(t / Math.cos(dl)), eta = Math.atanh(Math.sin(dl) / Math.sqrt(1 + t * t));
  let E = eta, N = xi, sg = 1, ta = 0;
  for (let j = 1; j <= 3; j++) { const a = al[j - 1]; E += a * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta); N += a * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta); sg += 2 * j * a * Math.cos(2 * j * xi) * Math.cosh(2 * j * eta); ta += 2 * j * a * Math.sin(2 * j * xi) * Math.sinh(2 * j * eta); }
  const k = k0 * A / WA * Math.sqrt((1 + ((1 - n) / (1 + n) * Math.tan(ph)) ** 2) * (sg * sg + ta * ta) / (t * t + Math.cos(dl) ** 2));
  const gam = Math.atan((ta * Math.sqrt(1 + t * t) + sg * t * Math.tan(dl)) / (sg * Math.sqrt(1 + t * t) - ta * t * Math.tan(dl))) * R2D;
  return { E: 500000 + k0 * A * E, N: k0 * A * N, k, gam };
}
// 4 системийн хиймэл дагуул (дугуй тойрог зам): {sys, prn, a, inc, raan, u0, n, kind}
const GSYS = { G: { n: "GPS", c: "#2563eb" }, R: { n: "ГЛОНАСС", c: "#059669" }, C: { n: "BeiDou", c: "#f59e0b" }, E: { n: "Galileo", c: "#7c3aed" } };
let SATS = null;
function sats() {
  if (SATS) return SATS; const L = [];
  const mk = (sys, planes, per, a, inc, ph0, raan0 = 0) => { let prn = 1; for (let p = 0; p < planes; p++) for (let s = 0; s < per; s++) L.push({ sys, prn: prn++, a, inc: inc * D2R, raan: (raan0 + p * 360 / planes) * D2R, u0: (s * 360 / per + p * ph0) * D2R, n: Math.sqrt(MU / a ** 3), kind: "meo" }); };
  mk("G", 6, 5, 26560e3, 55, 15, 12); mk("R", 3, 8, 25510e3, 64.8, 15, 40); mk("E", 3, 8, 29600e3, 56, 15, 75); mk("C", 3, 8, 27906e3, 55, 15, 100);
  let prn = 25; for (const lon of [80, 110.5, 140]) L.push({ sys: "C", prn: prn++, kind: "geo", lon: lon * D2R, a: 42164e3 });
  for (const u of [0, 120, 240]) L.push({ sys: "C", prn: prn++, kind: "igso", a: 42164e3, inc: 55 * D2R, raan: 118 * D2R, u0: u * D2R, n: OMGE });
  SATS = L; return L;
}
function satEcef(s, t) {
  if (s.kind === "geo") return [s.a * Math.cos(s.lon), s.a * Math.sin(s.lon), 0];
  const u = s.u0 + s.n * t, cu = Math.cos(u), su = Math.sin(u), cO = Math.cos(s.raan), sO = Math.sin(s.raan), ci = Math.cos(s.inc), si = Math.sin(s.inc);
  const x = s.a * (cu * cO - su * ci * sO), y = s.a * (cu * sO + su * ci * cO), z = s.a * su * si, th = OMGE * t;
  return [x * Math.cos(th) + y * Math.sin(th), -x * Math.sin(th) + y * Math.cos(th), z];
}

GD.gnss = (X, sub) => {
  const RTK = sub === "rtk", LAT = 47.9, LON = 106.9, HELL = 1310.4, NGEO = -40.2;
  const R0 = geo2ecef(LAT, LON, HELL), sl = Math.sin(LAT * D2R), cl = Math.cos(LAT * D2R), so = Math.sin(LON * D2R), co = Math.cos(LON * D2R);
  const enu = (p) => { const dx = p[0] - R0[0], dy = p[1] - R0[1], dz = p[2] - R0[2]; return [-so * dx + co * dy, -sl * co * dx - sl * so * dy + cl * dz, cl * co * dx + cl * so * dy + sl * dz]; };
  const SITES = {
    open: { n: "Задгай тал", m: () => 2 },
    canyon: { n: "Барилгын дунд (хотын хавцал)", m: (az) => { const a = n360(az); return (a > 35 && a < 145) || (a > 215 && a < 325) ? 52 : 8; }, mp: 1 },
    pit: { n: "Ил уурхайн ёроол", m: (az) => 30 + 7 * Math.sin((az + 40) * D2R) - (n360(az - 200) < 30 ? 12 : 0), mp: 1 },
    forest: { n: "Ойн зах", m: (az) => { const a = n360(az); return a > 110 && a < 290 ? 34 : 6; }, mp: 0.6, att: 1 },
  };
  const siteKey = () => RTK ? ({ open: "open", wall: "pit", trees: "forest" }[X.p.obs] || "open") : X.p.site, site = () => SITES[siteKey()] || SITES.open;
  const sysOn = () => ({ gps: "G", gr: "GR", all: "GRCE" }[X.p.cons] || "GRCE");
  const maskAt = (az) => Math.max(RTK ? 10 : (+X.p.mask || 0), site().m(az));
  const dual = () => X.p.freq === "l12";
  let seed = seed0(), R = rng(seed), tS = 0, rate = 0, run = false;
  const SAT = sats(), NS = SAT.length;
  const bias = SAT.map(() => ({ oc: 0, mpA: 0, mpP: 0, mpW: 0, ph: 0 }));
  function reseed() { R = rng(seed); for (const b of bias) { b.oc = gss(R) * 1.1; b.mpA = 2 + 8 * R(); b.mpP = R() * TAU; b.mpW = TAU / (300 + 900 * R()); b.ph = R() * TAU; b.iw = TAU / (900 + 1800 * R()); } }

  /* ---- 3D ---- */
  const DR = 5.4, AY = 1.55; // тэнгэрийн бөмбөрцгийн радиус, антенны өндөр
  const grd = X.add(X.box(15.4, 0.1, 6.8, RTK ? "#9ab067" : "#b9a77f", { r: 0.95 }), 0, 0, 0); X.tag(grd, "Хэмжилтийн талбай");
  const obst = new T.Group(); X.add(obst);
  const rov = new T.Group(); X.add(rov, 0, 0.1, 0.6);
  let ant;
  if (!RTK) { rov.add(tripod(X, 1.35).g); const tb = X.cyl(0.1, 0.11, 0.06, "#facc15", { seg: 3 }); tb.position.y = 1.35; rov.add(tb); ant = gnssAnt(X); ant.position.y = 1.42; rov.add(ant);
    const rx = X.rbox(0.36, 0.14, 0.26, 0.03, "#fbbf24", { r: 0.45 }); rx.position.set(0.0, 0.55, 0.0); rov.add(rx); rov.add(seg(rod(X, 0.008, "#111827"), 0, 0.62, 0, 0, 1.4, 0)); X.tag(rov, "Явуул хүлээн авагч: хоёр давтамжийн GNSS антенн, штатив, трегер (антенны өндрийг хэмжинэ)"); }
  else { const pl = pole(X, 2.0, "#facc15"); rov.add(pl); ant = gnssAnt(X); ant.position.y = 2.0; rov.add(ant); const ctl = X.rbox(0.18, 0.26, 0.05, 0.02, "#1f2937"); ctl.position.set(0.0, 1.25, 0.1); rov.add(ctl); X.tag(rov, "RTK явуул: шон (2.0 м), антенн, контроллер"); }
  const man = figure(X, "#f97316"); X.add(man.g);
  const ptm = mark(X, { k: "bm" }); X.add(ptm, 0, 0.1, 0.6); X.tag(ptm, "Хэмжих цэг (тэмдэг)");
  const base = new T.Group(); X.add(base, 6.4, 0.1, -1.0);
  base.add(X.cyl(0.18, 0.22, 1.1, "#cbd5e1", { r: 0.85, seg: 16 })); const bant = gnssAnt(X, { ring: "#b91c1c" }); bant.position.y = 1.1; base.add(bant);
  const mast = X.cyl(0.02, 0.025, 1.9, "#475569", { m: 0.6 }); mast.position.set(0.5, 0, 0.2); base.add(mast); const whip = X.cyl(0.008, 0.012, 0.6, "#111827"); whip.position.set(0.5, 1.9, 0.2); base.add(whip);
  const bx = X.rbox(0.4, 0.25, 0.3, 0.03, "#334155"); bx.position.set(0.5, 0.0, 0.2); base.add(bx);
  X.tag(base, RTK ? "Суурь станц: мэдэгдэх цэг дээр, UHF радио / NTRIP-ээр засвар дамжуулна" : "Суурь хүлээн авагч (байнгын станц, баганан тулгуур дээр)");
  const radio = new T.Mesh(new T.TorusGeometry(0.3, 0.012, 6, 32), basic(X, { c: "#38bdf8", op: 0.7, add: true })); radio.rotation.x = Math.PI / 2; base.add(radio); radio.position.set(0.5, 2.3, 0.2); radio.visible = RTK;
  // тэнгэрийн бөмбөрцөг (торон шугамууд)
  const sky = new T.Group(); X.add(sky, 0, 0.1 + AY, 0.6); if (RTK) { sky.scale.setScalar(0.34); sky.position.set(0, 2.25, 0.6); }
  { const L = []; for (const el of [0, 15, 30, 45, 60, 75]) { const r = DR * Math.cos(el * D2R), y = DR * Math.sin(el * D2R); for (let k = 0; k < 72; k++) { const a = k / 72 * TAU, b = (k + 1) / 72 * TAU; L.push(r * Math.cos(a), y, r * Math.sin(a), r * Math.cos(b), y, r * Math.sin(b)); } }
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; for (let j = 0; j < 18; j++) { const e0 = j / 18 * Math.PI / 2, e1 = (j + 1) / 18 * Math.PI / 2; L.push(DR * Math.cos(e0) * Math.cos(a), DR * Math.sin(e0), DR * Math.cos(e0) * Math.sin(a), DR * Math.cos(e1) * Math.cos(a), DR * Math.sin(e1), DR * Math.cos(e1) * Math.sin(a)); } }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(L, 3)); const ln = new T.LineSegments(g, new T.LineBasicMaterial({ color: X.col("#7dd3fc"), transparent: true, opacity: 0.28, toneMapped: false })); sky.add(ln);
    for (const [s, a] of [["Х", 0], ["З", 90], ["Ө", 180], ["Б", 270]]) { const t = X.text(s, { w: 0.34, size: 60, color: "#0f172a", bg: "#e0f2fe" }); t.position.set(DR * 1.04 * Math.sin(a * D2R), 0.25, -DR * 1.04 * Math.cos(a * D2R)); sky.add(t); } }
  let maskMesh = null;
  const satIM = new T.InstancedMesh(new T.SphereGeometry(0.13, 10, 8), new T.MeshBasicMaterial({ toneMapped: false }), NS); satIM.frustumCulled = false; sky.add(satIM);
  const cTmp = new T.Color(); SAT.forEach((s, i) => satIM.setColorAt(i, cTmp.copy(X.col(GSYS[s.sys].c))));
  const sig = lines(X, NS, "#ffffff", { vc: true, op: 0.75 }); sky.add(sig.obj);
  const bd = board(X, 4.4, 2.5, { px: 900, y: 0.9 }); X.add(bd.g, 3.4, 0.1, -3.0, -0.15); X.tag(bd.g, RTK ? "Цэг тэмдэглэгээний хяналт: алдаа, бэхлэх хугацаа" : "PDOP — 24 цагийн өөрчлөлт, статик шийд (мм)");
  const ov = X.overlay({ title: "Контроллер: тэнгэрийн зураглал", round: false, w: 250, h: 286 });
  const lbl = X.label("", ant, { cls: "big" });
  // RTK: төслийн цэгүүд (гадас)
  const stakes = []; if (RTK) for (let k = 0; k < 6; k++) { const m = new T.Group(); m.add(X.cyl(0.03, 0.03, 0.08, "#a16207", { seg: 8 })); const lt = X.box(0.025, 0.55, 0.012, "#f8fafc"); m.add(lt); const fl = X.box(0.012, 0.1, 0.16, "#2563eb", { e: "#1d4ed8", ei: 0.2 }); fl.position.set(0, 0.45, 0.08); m.add(fl); X.add(m); stakes.push(m); X.label("T" + (k + 1), fl); }
  const ctlPt = mark(X, { k: "pillar", h: 0.15 }); X.add(ctlPt, -2.6, 0.1, 1.9); ctlPt.visible = RTK; X.tag(ctlPt, "Хяналтын (мэдэгдэх) цэг");

  function buildObst() {
    kill(obst.children[0]); const g = new T.Group(); obst.add(g); const s = siteKey();
    if (s === "canyon") { for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { const h = 3.4 + (k % 2) * 0.9, b = X.box(1.8, h, 1.9, k % 2 ? "#cbd5e1" : "#e2d6c2", { r: 0.7 }); b.position.set(sx * 2.3, 0.1, -2.1 + k * 2.1); g.add(b); for (let j = 0; j < 6; j++) { const w = X.box(0.01, 0.24, 1.4, "#93c5fd", { r: 0.2 }); w.position.set(sx * 2.3 - sx * 0.905, 0.5 + j * 0.5, -2.1 + k * 2.1); if (0.5 + j * 0.5 < h) g.add(w); } } }
    else if (s === "pit" && RTK) { for (let k = 0; k < 3; k++) { const b = X.box(15.2, 0.5, 0.5, "#a0826d", { r: 0.95, flat: true }); b.position.set(0, 0.1 + k * 0.5, -2.75 - k * 0.3); g.add(b); } }
    else if (s === "pit") { const P = [[2.0, 0.1], [2.0, 0.1]]; let r = 2.0, y = 0.1; for (let k = 0; k < 5; k++) { r += 0.35; y += 0.7; P.push([r, y]); r += 0.3; P.push([r, y]); } P.push([7.6, y]); const lt = X.lathe(P.map(([a, b]) => [a, b]), X.mat("#a0826d", { r: 0.95, side: 2, flat: true }), { seg: 40 }); g.add(lt); }
    else if (s === "forest") { const tg = new T.ConeGeometry(0.45, 2.2, 8), tk = new T.CylinderGeometry(0.07, 0.09, 0.6, 6); tg.translate(0, 1.6, 0); tk.translate(0, 0.3, 0); const tm = X.mat("#2f6b35", { r: 0.85 }), km = X.mat("#5b4330");
      const r2 = rng(7); for (let k = 0; k < 26; k++) { const a = (130 + 140 * r2()) * D2R, d = 1.8 + 2.6 * r2(), x = d * Math.sin(a), z = 0.6 - d * Math.cos(a); if (Math.abs(z) > 3.2 || Math.abs(x) > 7.4) continue; const s2 = 0.8 + 0.6 * r2(), t1 = new T.Mesh(tk, km), t2 = new T.Mesh(tg, tm); t1.position.set(x, 0.1, z); t2.position.set(x, 0.1, z); t2.scale.setScalar(s2); g.add(t1, t2); } }
    shadow(g);
    // маскын зурвас (тэнгэрийн бөмбөрцөгт)
    if (maskMesh) { sky.remove(maskMesh); maskMesh.geometry.dispose(); }
    const P = [], I = [], N = 72; for (let k = 0; k <= N; k++) { const az = k / N * 360, e = maskAt(az) * D2R, x = Math.sin(az * D2R), z = -Math.cos(az * D2R); P.push(DR * x, -0.02, DR * z, DR * Math.cos(e) * x, DR * Math.sin(e), DR * Math.cos(e) * z); if (k < N) I.push(2 * k, 2 * k + 2, 2 * k + 1, 2 * k + 1, 2 * k + 2, 2 * k + 3); }
    const mg = new T.BufferGeometry(); mg.setAttribute("position", new T.Float32BufferAttribute(P, 3)); mg.setIndex(I);
    maskMesh = new T.Mesh(mg, maskMat); maskMesh.renderOrder = 1; sky.add(maskMesh);
  }
  const maskMat = basic(X, { c: "#ef4444", op: 0.18, side: true });

  /* ---- геометр, DOP, псевдо зай ---- */
  let vis = [], dop = null, spp = null, fixes = [], stat = null, sess = null, tr = null, dop24 = null;
  function geom(t, full) {
    const L = [], on = sysOn();
    for (let i = 0; i < NS; i++) { const s = SAT[i], e = enu(satEcef(s, t)), r = Math.hypot(e[0], e[1], e[2]), el = Math.asin(e[2] / r) * R2D, az = n360(Math.atan2(e[0], e[1]) * R2D);
      if (!full && el < -2) continue; const sys = on.includes(s.sys), m = maskAt(az), ok = sys && el > m; L.push({ i, s, e, r, el, az, ok, sys, near: el < m + 15 && m > 10 }); }
    return L;
  }
  function dops(L) {
    const U = L.filter((v) => v.ok); if (U.length < 4) return { n: U.length, P: Infinity, H: Infinity, V: Infinity, G: Infinity, T: Infinity };
    const sysL = [...new Set(U.map((v) => v.s.sys))], nu = 3 + sysL.length; // систем бүрт цагийн засвар
    const N = new Float64Array(nu * nu); for (const v of U) { const row = [-v.e[0] / v.r, -v.e[1] / v.r, -v.e[2] / v.r]; for (let k = 0; k < sysL.length; k++) row.push(v.s.sys === sysL[k] ? 1 : 0); for (let a = 0; a < nu; a++) for (let b = 0; b < nu; b++) N[a * nu + b] += row[a] * row[b]; }
    const Q = minv(N, nu); if (!Q) return { n: U.length, P: Infinity, H: Infinity, V: Infinity, G: Infinity };
    const q = (i) => Q[i * nu + i]; let tr2 = 0; for (let i = 0; i < nu; i++) tr2 += q(i);
    return { n: U.length, P: Math.sqrt(q(0) + q(1) + q(2)), H: Math.sqrt(q(0) + q(1)), V: Math.sqrt(q(2)), G: Math.sqrt(tr2), T: Math.sqrt(q(3)), sysL };
  }
  const tod = () => X.p.tod === "noon" ? 1 : 0.25;
  // псевдо зайн алдаа (м): орбит+цаг, ионосферийн үлдэгдэл (L1), тропосфер, олон замт, шуугиан
  function prErr(v, t) {
    const b = bias[v.i], E = Math.max(v.el, 3) * D2R, F = 1 + 16 * (0.53 - E / Math.PI) ** 3;
    let e = b.oc + 0.25 / Math.sin(E) * Math.sin(b.ph + t / 1800);
    if (!dual()) e += 0.5 * 7 * tod() * F * (0.7 + 0.3 * Math.sin(b.iw * t + b.ph));
    if (v.near && site().mp) e += site().mp * b.mpA * (0.6 + 0.4 * Math.sin(b.mpW * t + b.mpP));
    e += gss(R) * (dual() ? 0.9 : 0.35);
    return e;
  }
  // псевдо зайн дан шийд (Гаусс–Ньютон, систем бүрт цагийн засвар) → [E, N, U] (м)
  function solve(L, t) {
    const U = L.filter((v) => v.ok); if (U.length < 4) return null;
    const sysL = [...new Set(U.map((v) => v.s.sys))], nu = 3 + sysL.length, P = U.map((v) => v.r + 30 + prErr(v, t));
    const x = new Float64Array(nu);
    for (let it = 0; it < 4; it++) {
      const A = [], l = [], w = [];
      for (let j = 0; j < U.length; j++) { const v = U[j], dx = v.e[0] - x[0], dy = v.e[1] - x[1], dz = v.e[2] - x[2], r = Math.hypot(dx, dy, dz), k = sysL.indexOf(v.s.sys);
        const row = [-dx / r, -dy / r, -dz / r]; for (let q = 0; q < sysL.length; q++) row.push(q === k ? 1 : 0); A.push(row); l.push(P[j] - (r + x[3 + k])); w.push(Math.sin(Math.max(v.el, 5) * D2R) ** 2); }
      const S = lsq(A, w, l, nu); if (!S) return null; for (let q = 0; q < nu; q++) x[q] += S.x[q];
    }
    return [x[0], x[1], x[2]];
  }
  function compute24() {
    const pts = []; for (let h = 0; h <= 24; h += 0.25) { const d = dops(geom(h * 3600 + t0())); pts.push([h, Math.min(12, d.P), d.n]); } dop24 = pts;
  }
  const t0 = () => (X.p.tod === "noon" ? 4 : 16) * 3600;
  // UTM ба өндөр
  function trans(dE = 0, dN = 0, dU = 0) {
    const M = WA * (1 - WE2) / (1 - WE2 * sl * sl) ** 1.5, Nn = WA / Math.sqrt(1 - WE2 * sl * sl);
    const lat = LAT + dN / M * R2D, lon = LON + dE / (Nn * cl) * R2D, h = HELL + dU, u = utm(lat, lon, 48);
    return { lat, lon, h, ...u, Hort: h - NGEO, gamA: (lon - 105) * Math.sin(lat * D2R) };
  }

  /* ---- статик сесс ба суурь шугам ---- */
  const BASE_AZ = 236 * D2R;
  function baseVec() { const B = (+X.p.bl || 8) * 1000; return [B * Math.sin(BASE_AZ), B * Math.cos(BASE_AZ), -38.6 - B * 0.0012]; }
  function process() {
    if (!sess || sess.t < 60) { X.note("Эхлээд статик сесс бичнэ (≥ 1 мин)", true); return; }
    const Tm = sess.t / 60, Bkm = +X.p.bl || 8, d = dop, Pd = Math.min(12, d.P || 12);
    const Treq = (dual() ? 20 + 2 * Bkm : (Bkm > 15 ? 999 : 40 + 4 * Bkm)) * (site().mp ? 1.6 : 1) * (Pd > 4 ? Pd / 4 : 1) * (X.p.tod === "noon" && !dual() ? 1.5 : 1);
    const pF = clamp(1 / (1 + Math.exp(-(Tm - Treq) / (0.25 * Treq))), 0, 0.98) * (d.n >= 5 ? 1 : 0.2);
    const fixed = R() < pF, Bv = baseVec(), Bl = Math.hypot(...Bv);
    // σ_H (мм): тогтсон — 3 мм + 0.5 ppm (L1+L2) эсвэл 5 мм + 1 ppm (L1); хөвөгч — дм
    const sH = fixed ? (dual() ? 3 + 0.5e-3 * Bl : 5 + 1e-3 * Bl) * Math.sqrt(Math.max(1, Pd / 2)) * (20 / Math.max(5, Tm)) ** 0.25 : (dual() ? 60 : 150) * Math.sqrt(20 / Math.max(2, Tm)) * (1 + Bkm / 30);
    const sV = sH * (1.6 + 0.4 * R());
    const ahe = +X.p.ahe || 0;
    const err = [gss(R) * sH / Math.SQRT2, gss(R) * sH / Math.SQRT2, gss(R) * sV - ahe];
    const sol = Bv.map((v, k) => v + err[k] / 1000), ratio = fixed ? 3.2 + 12 * R() * (Tm / Treq) : 1 + 1.6 * R(), rms = fixed ? 4 + 6 * R() : 40 + 60 * R();
    stat = { fixed, sH, sV, err, sol, ratio, rms, Bl, Tm, Treq, pF, ahe };
    tr = trans(err[0] / 1000, err[1] / 1000, err[2] / 1000);
    X.plotSet(1, [[+(err[0] / 1000).toFixed(4), +(err[1] / 1000).toFixed(4)]]);
    X.row([`S${(X.rows.length + 1)}`, String(d.n), nf(d.P, 1), fixed ? "Тогтсон (fixed)" : "Хөвөгч (float)", nf(Bl, 3), nf(sH, 1), nf(sV, 1), tr.E.toFixed(3), tr.N.toFixed(3), tr.Hort.toFixed(3)]);
    X.step(4); drawBoard(); X.sync();
    X.result(`Суурь шугам ${nf(Bl / 1000, 3)} км, сесс ${nf(Tm, 0)} мин (шаардлага ≈ ${Treq > 900 ? "L1-ээр 15 км-ээс урт суурьт тогтсон шийд бараг гарахгүй" : nf(Treq, 0) + " мин"}): <b>${fixed ? "тогтсон (fixed)" : "хөвөгч (float)"}</b> шийд, ratio = ${nf(ratio, 1)}${fixed ? " (> 3 ✓)" : " (< 3)"}, RMS = ${nf(rms, 0)} мм. ` +
      `σ<sub>H</sub> = ${nf(sH, 1)} мм, σ<sub>V</sub> = ${nf(sV, 1)} мм (босоо нь ${nf(sV / sH, 1)}× муу). ` + (fixed ? "Давхар ялгавар хүлээн авагч ба дагуулын цагийн алдааг хасч, бүхэл тоон тодорхойгүйг тогтоосноор мм-ийн нарийвчлал гарав." : "Сессийг уртасгах, PDOP сайн цагийг сонгох, L1+L2 ашиглах хэрэгтэй.") +
      (ahe ? ` ⚠️ Антенны өндрийг ${ahe} мм буруу хэмжсэн — босоо байрлалд системээр орсон, ямар ч статистикт харагдахгүй!` : ""));
  }
  function transform() {
    const e = stat ? stat.err.map((v) => v / 1000) : spp ? [spp.mE, spp.mN, spp.mU] : null;
    if (!e) { X.note("Эхлээд байрлал тогтооно (дан шийд эсвэл статик)", true); return; }
    tr = trans(e[0], e[1], e[2]); X.step(5);
    X.note(`UTM 48N: E = ${tr.E.toFixed(3)}, N = ${tr.N.toFixed(3)}; k = ${tr.k.toFixed(7)}, γ = ${dms(tr.gam, 1)}; H = h − N = ${tr.h.toFixed(3)} − (${NGEO}) = ${tr.Hort.toFixed(3)} м`);
    drawBoard();
  }

  /* ---- RTK ---- */
  const OBS = { open: { n: "Задгай", f: 1, ff: 0 }, wall: { n: "Ил уурхайн өндөр хана", f: 2.4, ff: 0.05, ll: 1 }, trees: { n: "Модны дор", f: 3, ff: 0.3 } };
  const DES = [[-2.2, -1.2], [-0.6, 0.4], [0.9, -1.5], [2.4, 0.5], [3.9, -1.0], [5.2, 0.9]];
  let rs = null, rP = { x: 0, z: 0.6 }, walk = null, si = 0, pts = [], ttf = [];
  const SCL = 8; // 1 дм = 8 м (RTK талбай)
  function rtkReset() { rs = { st: "none", t: 0, ttf: 0, age: 0, false: false, ttfT: 0 }; rP = { x: 0, z: 0.6 }; si = 0; pts = []; walk = null; }
  const rtkSig = () => { const B = +X.p.bl || 2; switch (rs.st) { case "fix": return [8 + B, 15 + B]; case "float": return [250, 400]; case "dgnss": return [500, 800]; case "auto": return [3500, 5500]; default: return [NaN, NaN]; } };
  const solName = (s) => ({ none: "—", auto: "Автоном", dgnss: "DGNSS", float: "Хөвөгч (float)", fix: "Тогтсон (fixed)" }[s] || s);
  function rtkInit() {
    const o = OBS[X.p.obs] || OBS.open, B = +X.p.bl || 2;
    rs = { st: "auto", t: 0, ttf: (5 + 1.6 * B) * o.f * (0.7 + 0.8 * R()), age: 0, false: R() < o.ff, lostAt: o.ll ? 15 + 25 * R() : Infinity, fe: [gss(R) * 0.12, gss(R) * 0.12, gss(R) * 0.2] };
    X.step(1); X.note("Хүлээн авагчийг асааж, суурийн засварыг хүлээн авч байна…");
  }
  function rtkErr() { // одоогийн шийдийн нийт алдаа (м), [E, N, U]
    const [sh, sv] = rtkSig(), tilt = (+X.p.tilt || 0) * D2R, hp = 2.0, ph = (+X.p.ph || 2.0) - hp, be = +X.p.be || 0;
    const e = [gss(R) * sh / 1000 / 1.6, gss(R) * sh / 1000 / 1.6, gss(R) * sv / 1000 / 1.6];
    e[0] += hp * Math.sin(tilt) * 0.8; e[1] += hp * Math.sin(tilt) * 0.6; e[2] += -hp * (1 - Math.cos(tilt)) - ph;
    e[0] += be * 0.6; e[1] += be * 0.8; e[2] += be * 0.5;
    if (rs.st === "fix" && rs.false) { e[0] += rs.fe[0]; e[1] += rs.fe[1]; e[2] += rs.fe[2]; }
    return e;
  }
  function rtkMeasure() {
    if (!rs || rs.st === "none") { X.note("Эхлээд хүлээн авагчийг эхлүүлнэ (initialise)", true); return; }
    const n = 5, E = [0, 0, 0]; for (let k = 0; k < n; k++) { const e = rtkErr(); for (let j = 0; j < 3; j++) E[j] += e[j] / n; }
    const task = X.p.task, [sh, sv] = rtkSig(), u = trans(E[0], E[1], E[2]);
    if (task === "ctl") { rP = { x: -2.6, z: 1.9 }; rov.position.set(rP.x, 0.1, rP.z); }
    const lab = task === "ctl" ? "Хяналтын цэг" : `Топо ${pts.length + 1}`;
    pts.push({ E, st: rs.st, task });
    X.row([lab, String(dop?.n || 0), nf(dop?.P, 1), solName(rs.st), nf(+X.p.bl, 3), nf(sh, 0), nf(sv, 0), u.E.toFixed(3), u.N.toFixed(3), u.Hort.toFixed(3)]);
    if (task === "ctl") { const d = Math.hypot(E[0], E[1]) * 100, dh = E[2] * 100; X.result(`Хяналтын цэг дээрх шалгалт: ΔN = ${sgn(E[1] * 100, 1)} см, ΔE = ${sgn(E[0] * 100, 1)} см, ΔH = ${sgn(dh, 1)} см (хэвтээ ${nf(d, 1)} см). ` + (d > 3 || Math.abs(dh) > 5 ? "<b>Зөрүү их</b> — суурийн координат, шонгийн өндөр, хазайлтыг шалгана! RTK нь суурьтай харьцангуй — суурийн алдаа бүх хэмжилтийг чимээгүй шилжүүлнэ." : "Хүлцэлд багтав ✓ — хэмжилтийг үргэлжлүүлж болно.")); X.step(5); }
    X.note(`Хэмжсэн (${n} эпох дундаж, ${solName(rs.st)}): σH ≈ ${nf(sh, 0)} мм`); X.step(3); X.sync();
  }
  function rtkStake() {
    if (!rs || rs.st === "none") { X.note("Эхлээд хүлээн авагчийг эхлүүлнэ", true); return; }
    if (walk) return; if (si >= DES.length) si = 0;
    const d = DES[si], e = rtkErr(); // хүлээн авагч «0» гэж үзсэн байрлал нь бодитоор −e-ээр шилжинэ
    walk = { t: 0, from: { ...rP }, to: { x: d[0] - e[0] / SCL, z: d[1] + e[1] / SCL }, e, k: si, st: rs.st }; si++;
  }
  function rtkReinit() {
    if (!rs || rs.st !== "fix") { X.note("Тогтсон шийдтэй үед дахин эхлүүлж шалгана", true); return; }
    const was = rs.false, e1 = rtkErr(); rs.st = "float"; rs.t = 0; rs.ttf = (4 + 1.2 * (+X.p.bl || 2)) * (OBS[X.p.obs]?.f || 1); rs.false = R() < (OBS[X.p.obs]?.ff || 0) * 0.3; rs.fe = [gss(R) * 0.12, gss(R) * 0.12, gss(R) * 0.2];
    const disc = was ? Math.hypot(e1[0] - 0, e1[1] - 0) * 100 + 4 : Math.abs(gss(R)) * 1.2;
    X.note(`Дахин эхлүүлэх шалгалт: өмнөх ба шинэ шийдийн зөрүү ${nf(disc, 1)} см ${disc > 5 ? "> 5 см — <b>буруу бэхэлгээ (false fix)</b> илэрлээ!" : "≤ 5 см ✓"}`, disc > 5);
    X.step(4);
  }

  /* ---- зурах ---- */
  function drawSky() {
    const c = ov.ctx, W = ov.W, H = ov.H; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    const cx = W / 2, cy = 120, Rr = 104, pr = (el) => Rr * (90 - el) / 90;
    c.fillStyle = "rgba(239,68,68,.22)"; c.beginPath(); for (let k = 0; k <= 72; k++) { const az = k * 5, r = pr(maskAt(az)); const x = cx + r * Math.sin(az * D2R), y = cy - r * Math.cos(az * D2R); k ? c.lineTo(x, y) : c.moveTo(x, y); } for (let k = 72; k >= 0; k--) { const az = k * 5; c.lineTo(cx + Rr * Math.sin(az * D2R), cy - Rr * Math.cos(az * D2R)); } c.fill();
    c.strokeStyle = "rgba(148,163,184,.45)"; c.lineWidth = 1; for (const el of [0, 30, 60]) { c.beginPath(); c.arc(cx, cy, pr(el), 0, TAU); c.stroke(); }
    for (let a = 0; a < 360; a += 30) { c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Rr * Math.sin(a * D2R), cy - Rr * Math.cos(a * D2R)); c.stroke(); }
    txt(c, "Х", cx, cy - Rr - 8, { f: F(11, 800), c: "#e2e8f0", a: "center" });
    for (const v of vis) { if (v.el < 0 || !v.sys) continue; const r = pr(v.el), x = cx + r * Math.sin(v.az * D2R), y = cy - r * Math.cos(v.az * D2R);
      c.fillStyle = v.ok ? GSYS[v.s.sys].c : "#475569"; c.beginPath(); c.arc(x, y, 6.5, 0, TAU); c.fill(); if (!v.ok) { c.strokeStyle = "#ef4444"; c.lineWidth = 1.5; c.stroke(); }
      txt(c, v.s.sys + v.s.prn, x, y, { f: F(7.5, 800), c: "#fff", a: "center" }); }
    const d = dop || {}, by = 236; c.fillStyle = "#111827"; c.fillRect(0, by - 6, W, H - by + 6);
    const cnt = (s) => vis.filter((v) => v.ok && v.s.sys === s).length;
    txt(c, Object.keys(GSYS).map((s) => `${s}${cnt(s)}`).join(" "), 10, by + 6, { f: FM(12, 800), c: "#7dffb2" });
    txt(c, `PDOP ${nf(d.P, 1)} H ${nf(d.H, 1)} V ${nf(d.V, 1)}`, 10, by + 24, { f: FM(12, 800), c: d.P < 3 ? "#7dffb2" : d.P < 6 ? "#fde047" : "#fca5a5" });
    txt(c, RTK ? `${solName(rs?.st || "none")} · age ${nf(rs?.age ?? 0, 1)} с` : `${(X.p.freq === "l12" ? "L1+L2" : "L1")} · ${String(Math.floor((tS + t0()) / 3600) % 24).padStart(2, "0")}:${String(Math.floor((tS + t0()) / 60) % 60).padStart(2, "0")} UTC`, 10, by + 42, { f: FM(11.5, 700), c: "#cbd5e1" });
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
      if (!RTK) {
        txt(c, "PDOP — 24 ц (сонгосон маск, систем)", 16, 24, { f: F(22, 800) });
        const p = dop24 || [], now = ((tS / 3600) % 24);
        gplot(c, 0, 40, W * 0.6, H - 40, [{ pts: p.map((q) => [q[0], q[1]]), c: "#2563eb", w: 2.5 }, { pts: p.map((q) => [q[0], q[2] / 4]), c: "#94a3b8", w: 1.5, dash: [5, 4] }], { xr: [0, 24], yr: [0, 12], xt: [0, 6, 12, 18, 24], yt: [0, 2, 4, 6, 8, 10, 12], fs: 15, xl: "цаг (эхлэлээс)", yl: "PDOP (· · SV/4)", lines: [{ y: 6, n: "PDOP 6", c: "#e11d48" }, { x: now, c: "#16a34a" }] });
        const x0 = W * 0.62; txt(c, "Статик шийд, мм", x0 + 10, 24, { f: F(20, 800) });
        gplot(c, x0, 40, W - x0, H - 40, stat ? [{ pts: [[stat.err[0], stat.err[1]]], c: stat.fixed ? "#16a34a" : "#f59e0b", dots: 8, line: false }] : [], { xr: [-30, 30], yr: [-30, 30], xt: [-30, -15, 0, 15, 30], yt: [-30, -15, 0, 15, 30], fs: 14, xl: "ΔE, мм", yl: "ΔN, мм",
          under: (sx, sy) => { if (stat) { c.strokeStyle = "rgba(22,163,74,.5)"; c.lineWidth = 2; c.beginPath(); c.ellipse(sx(0), sy(0), Math.abs(sx(stat.sH) - sx(0)), Math.abs(sy(stat.sH) - sy(0)), 0, 0, TAU); c.stroke(); } c.strokeStyle = "#0f172a"; c.beginPath(); c.moveTo(sx(-3), sy(0)); c.lineTo(sx(3), sy(0)); c.moveTo(sx(0), sy(-3)); c.lineTo(sx(0), sy(3)); c.stroke(); } });
        if (stat) txt(c, `${stat.fixed ? "FIXED" : "FLOAT"} · ratio ${nf(stat.ratio, 1)}`, x0 + 60, 56, { f: FM(15, 800), c: stat.fixed ? "#15803d" : "#b45309" });
      } else {
        txt(c, "Тэмдэглэгээний алдаа, см", 16, 24, { f: F(22, 800) });
        const S = [{ pts: pts.filter((p) => p.stake && p.st === "fix").map((p) => [p.dE, p.dN]), c: "#16a34a", dots: 6, line: false }, { pts: pts.filter((p) => p.stake && p.st !== "fix").map((p) => [clamp(p.dE, -60, 60), clamp(p.dN, -60, 60)]), c: "#f59e0b", dots: 6, line: false }];
        gplot(c, 0, 40, W * 0.5, H - 40, S, { xr: [-20, 20], yr: [-20, 20], xt: [-20, -10, 0, 10, 20], yt: [-20, -10, 0, 10, 20], fs: 14, xl: "ΔE, см", yl: "ΔN, см", under: (sx, sy) => { c.strokeStyle = "#16a34a"; c.setLineDash([5, 4]); c.beginPath(); c.arc(sx(0), sy(0), sx(2) - sx(0), 0, TAU); c.stroke(); c.setLineDash([]); } });
        txt(c, "Бэхлэх хугацаа (TTF), с", W * 0.52 + 10, 24, { f: F(20, 800) });
        gplot(c, W * 0.5, 40, W * 0.5, H - 40, [{ pts: ttf.map((q) => [q[0], q[1]]), c: "#2563eb", dots: 6, line: false }], { xr: [0, 30], yr: [0, 120], xt: [0, 10, 20, 30], yt: [0, 30, 60, 90, 120], fs: 14, xl: "Суурь шугам, км", yl: "TTF, с" });
      }
    });
  }

  const P_SPP = [
    { k: "site", n: "Хэмжих орчин", opts: Object.entries(SITES).map(([k, v]) => [k, v.n]), v: "open" },
    { k: "mask", n: "Өндрийн өнцгийн маск", u: "°", min: 0, max: 30, step: 1, v: 10 },
    { k: "cons", n: "Систем", opts: [["gps", "GPS"], ["gr", "GPS+GLONASS"], ["all", "GPS+GLO+BeiDou+Galileo"]], v: "gr" },
    { k: "freq", n: "Давтамж", opts: [["l1", "L1"], ["l12", "L1+L2 (ионосферийн чөлөөт)"]], v: "l12" },
    { k: "sess", n: "Сессийн урт", u: "мин", min: 1, max: 120, step: 1, v: 20 },
    { k: "bl", n: "Суурь шугам", u: "км", min: 0.1, max: 100, step: 0.1, v: 8 },
    { k: "tod", n: "Өдрийн цаг (ионосфер)", opts: [["night", "Шөнө"], ["noon", "Үд"]], v: "noon" },
    { k: "ahe", n: "Антенны өндрийн алдаа", u: "мм", min: 0, max: 50, step: 1, v: 0 },
  ];
  const P_RTK = [
    { k: "bl", n: "Суурь шугам", u: "км", min: 0.1, max: 30, step: 0.1, v: 2 },
    { k: "lat", n: "Радио холбоо: засварын саатал", u: "с", min: 0, max: 5, step: 0.1, v: 1 },
    { k: "obs", n: "Саад", opts: Object.entries(OBS).map(([k, v]) => [k, v.n]), v: "open" },
    { k: "ph", n: "Шонгийн өндөр (оруулсан)", u: "м", min: 1.8, max: 2.5, step: 0.01, v: 2.0 },
    { k: "tilt", n: "Шонгийн хазайлт", u: "°", min: 0, max: 5, step: 0.1, v: 0 },
    { k: "be", n: "Суурийн координатын алдаа", u: "м", min: 0, max: 1, step: 0.01, v: 0 },
    { k: "task", n: "Даалгавар", opts: [["topo", "Топо цэг авах"], ["stake", "Төслийн цэг тэмдэглэх (өрмийн цооног, барилгын тэнхлэг)"], ["ctl", "Хяналтын цэгээр шалгах"]], v: "stake" },
    { k: "cons", n: "Систем", opts: [["gps", "GPS"], ["gr", "GPS+GLONASS"], ["all", "GPS+GLO+BeiDou+Galileo"]], v: "all" },
  ];
  const I = RTK ? {
    title: "RTK GNSS: суурь–явуул хүлээн авагч, бүхэл тоон тодорхойгүйн шийд, цэг тэмдэглэх (stake-out)",
    goal: "Мэдэгдэх цэг дээрх <b>суурь станц</b>-аас дамжуулсан засвараар (UHF радио / NTRIP, CORS) явуул хүлээн авагчийн <b>бүхэл тоон тодорхойгүйг</b> шийдэж автоном → DGNSS → float → <b>fixed</b> шийдэд хүрэх; топо цэг авах, төслийн цэгийг ΔN/ΔE заавраар <b>&lt; 2 см</b>-т тэмдэглэх, хяналтын цэгээр болон дахин эхлүүлэх аргаар шалгах; суурийн координат, шонгийн өндөр/хазайлтын нуугдмал алдааг илрүүлэх.",
    kit: ["Хоёр давтамжийн GNSS хүлээн авагч 2 ш (суурь, явуул)", "UHF радио модем / NTRIP (CORS) холболт", "Шон (2.0 м), дугуй түвшин, контроллер", "Штатив, трегер (суурь)", "Тэмдэглэгээний гадас, будаг", "Мэдэгдэх (хяналтын) цэгүүдийн каталог"],
    theory: "<p><b>RTK</b> — суурь станц өөрийн мэдэгдэх байрлал ба фазын хэмжилтээ дамжуулж, явуул хүлээн авагч давхар ялгавраар дагуул/хүлээн авагчийн цаг, орбитын алдааг хасч, фазын <b>бүхэл тоон тодорхойгүй N</b>-ийг шийднэ. Шийдийн төлөв: автоном (3–5 м) → DGNSS (≈0.5 м) → хөвөгч/float (0.2–0.5 м) → <b>тогтсон/fixed</b> (H 8 мм + 1 ppm, V 15 мм + 1 ppm).</p>" +
      "<p>Бэхлэх хугацаа (TTF) 5–60 с, суурь шугам ба саадаар өснө; засварын нас (age) ≤ 5 с. Модны дор олон замт тусгалаар <b>буруу бэхэлгээ (false fix)</b> гарах магадлалтай — дахин эхлүүлж зөрүү &gt; 5 см бол илэрнэ. Өндөр хананы дэргэд дохио тасарна (loss of lock).</p>" +
      "<p><b>Шонгийн алдаа:</b> хазайлт θ-ийн нөлөө h·sin θ (2 м шон, 1° → 3.5 см); буруу оруулсан шонгийн өндөр босоо байрлалд шууд орно. <b>Суурийн координатын алдаа</b> бүх хэмжилтийг ижил вектороор шилжүүлнэ — RTK нь <b>суурьтай харьцангуй</b> нарийвчлалтай тул хяналтын цэгээр заавал шалгана.</p>",
    safety: "Аянгатай үед антенн, вехтэй гадаа ажиллахгүй; өндөр хүчдэлийн шугам, дамжуулах антенны ойр хэмжилт гажина; замд ажиллахдаа тусгал хувцас; уурхайн хананы доор нуралтын бүсэд орохгүй.",
    steps: ["Суурийг мэдэгдэх цэг дээр тавьж, координат, антенны өндрийг оруулна", "Явуул хүлээн авагчийг эхлүүлж тогтсон (fixed) шийдийг хүлээнэ", "Засварын нас, PDOP, σH/σV-г шалгана", "Цэгийг 3–10 с дундажлан хэмжинэ / төслийн цэгийг ΔN, ΔE заавраар тэмдэглэнэ", "Дахин эхлүүлж буруу бэхэлгээг шалгана", "Хяналтын цэг дээр хэмжиж суурь ба шонгийн алдааг илрүүлнэ"],
    params: P_RTK,
    actions: [{ k: "init", n: "Эхлүүлэх (initialise)", pri: true, icon: "play" }, { k: "meas", n: "Цэг хэмжих (5 с)", icon: "rec" }, { k: "stake", n: "Тэмдэглэх (stake)", icon: "plus" }, { k: "reinit", n: "Дахин эхлүүлж шалгах", icon: "reset" }, { k: "rec", n: "Бүртгэх", icon: "check" }],
    chart: { x: "ΔE, см", y: "ΔN, см", type: "scatter", series: [{ n: "Тогтсон (fixed)", c: "#16a34a" }, { n: "Хөвөгч (float)", c: "#f59e0b" }], xr: [-30, 30], yr: [-30, 30] },
  } : {
    title: "GNSS хэмжилт: хиймэл дагуулын геометр (DOP), псевдо зайгаар байрлал тогтоох, статик суурь шугам, координатын хувиргалт",
    goal: "Хүлээн авагчийн тэнгэрийн зураглал (sky plot)-аас харагдах дагуулын тоо, <b>PDOP/HDOP/VDOP</b>-ийг үнэлж, псевдо зайн хэмжилтээс хамгийн бага квадратын аргаар <b>байрлал ба цагийн засвар</b>-ыг бодох; ионосфер, тропосфер, олон замт тусгалын алдааг таних; статик харьцангуй хэмжилтээр суурь шугамыг мм нарийвчлалтай тодорхойлж <b>WGS84 → UTM 48N (MONREF97)</b>, эллипсоидын өндөр → ортометр өндөрт шилжүүлэх.",
    kit: ["Хоёр давтамжийн GNSS хүлээн авагч 2 ш (суурь, явуул)", "Антенн, штатив/трегер, антенны өндөр хэмжигч", "Контроллер", "Боловсруулалтын программ", "Улсын GNSS-ийн байнгын станцын өгөгдөл", "Геоидын загвар (EGM2008)"],
    theory: "<p><b>Псевдо зай:</b> P = ρ + c·(dt<sub>r</sub> − dt<sup>s</sup>) + I + T + M + ε. Шугаман хэлбэр Δρ = A·Δx, мөр [−e<sub>x</sub>, −e<sub>y</sub>, −e<sub>z</sub>, 1]; шийд x = (AᵀA)⁻¹AᵀΔρ (≥ 4 дагуул, давтана; олон системд систем бүрт цагийн засвар).</p>" +
      "<p><b>DOP:</b> Q = (AᵀA)⁻¹ → GDOP = √tr Q, PDOP = √(q<sub>EE</sub> + q<sub>NN</sub> + q<sub>UU</sub>), HDOP = √(q<sub>EE</sub> + q<sub>NN</sub>), VDOP = √q<sub>UU</sub>; σ<sub>байр</sub> = DOP·σ<sub>UERE</sub> (кодоор ≈ 3–5 м). Ионосферийн чөлөөт хослол P<sub>IF</sub> = (f₁²P₁ − f₂²P₂)/(f₁² − f₂²); тропосфер (Саастамойнен) ≈ 2.3 м/sin E.</p>" +
      "<p><b>Харьцангуй статик:</b> давхар ялгавар цагийн алдааг хасна; суурь шугамын нарийвчлал ≈ 3–5 мм + 0.5–1 ppm; сессийн урт ≈ 20 мин + 2 мин/км.</p>" +
      "<p><b>Хувиргалт:</b> X = (N + h)·cos φ·cos λ, Y = (N + h)·cos φ·sin λ, Z = (N(1 − e²) + h)·sin φ, N = a/√(1 − e²sin²φ). UTM (k₀ = 0.9996, 48-р бүс, тэнхлэгийн меридиан 105°E): k ≈ k₀·(1 + (E − 500000)²/(2R²)), меридианы нийлэлт γ ≈ (λ − λ₀)·sin φ. Ортометр өндөр <b>H = h − N<sub>геоид</sub></b> (Монголд N ≈ −25…−50 м; энд жишээ болгон N = −40.2 м авав — EGM2008-аар шалгана).</p>",
    safety: "Аянгатай үед антенн, вехтэй гадаа ажиллахгүй; өндөр хүчдэлийн шугам, дамжуулах антенны ойр хэмжилт гажина; замд ажиллахдаа тусгал хувцас.",
    steps: ["Антенныг цэг дээр төвлөрүүлж өндрийг хэмжинэ", "Тэнгэрийн зураглалаас дагуулын тоо, DOP-ыг ажиглаж өнцгийн маск тохируулна", "Дан байрлал тогтоолтын тархалтыг (5 мин) бүртгэнэ", "Суурь–явуул хүлээн авагчаар статик сесс бичнэ", "Суурь шугамыг боловсруулж тогтсон (fixed) шийд гарсан эсэхийг шалгана", "Координатыг UTM 48N руу хувиргаж өндрийг геоидоор засна"],
    params: P_SPP,
    actions: [{ k: "track", n: "Дагуул хөтлөх (эхлэх/зогсоох)", pri: true, icon: "play" }, { k: "log", n: "Дан шийдийн тархалт (5 мин)", icon: "rec" }, { k: "sess", n: "Статик сесс эхлүүлэх/зогсоох", icon: "timer" }, { k: "proc", n: "Суурь шугам боловсруулах", icon: "check" }, { k: "trans", n: "Хувиргах (UTM, H)", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "plus" }],
    chart: { x: "E, м (жинхэнэ байрлалаас)", y: "N, м", type: "scatter", series: [{ n: "Дан шийд (SPP)", c: "#2563eb" }, { n: "Статик шийд", c: "#16a34a" }] },
  };
  let logging = 0;
  Object.assign(I, {
    cols: ["Сесс", "SV", "PDOP", "Шийд", "Суурь шугам, м", "σ хэвтээ, мм", "σ босоо, мм", "E", "N", "H"],
    view: RTK ? { pos: [0.3, 6.4, 10.6], target: [0, 1.0, -0.2] } : { pos: [0.3, 8.2, 15.5], target: [0, 2.6, 0] },
    reset() {
      reseed(); tS = 0; run = true; rate = RTK ? 20 : 60; vis = []; dop = null; spp = null; fixes = []; stat = null; sess = null; tr = null; logging = 0;
      buildObst(); compute24(); X.plotClear(); X.clearRows(); X.result(null);
      if (RTK) { rtkReset(); ttf = []; stakes.forEach((m, k) => m.position.set(DES[k][0], 0.1, DES[k][1])); rov.position.set(rP.x, 0.1, rP.z); }
      upd(true); drawBoard(); X.act("track", { on: run, n: run ? "Дагуул хөтлөх (зогсоох)" : "Дагуул хөтлөх (эхлэх)" });
    },
    onParam(k) {
      if (["site", "mask", "cons", "tod", "obs"].includes(k)) { buildObst(); compute24(); upd(true); drawBoard(); if (k === "mask") X.step(1); }
      if (k === "freq" && !RTK) { compute24(); drawBoard(); }
      if (RTK && k === "obs" && rs && rs.st !== "none") X.note("Саад өөрчлөгдлөө — шийд дахин тооцогдоно");
    },
    onAction(k) {
      if (!RTK) {
        if (k === "track") { run = !run; X.act("track", { on: run, n: run ? "Дагуул хөтлөх (зогсоох)" : "Дагуул хөтлөх (эхлэх)" }); X.step(0); }
        else if (k === "log") { if (logging) return; fixes = []; logging = 300; run = true; rate = 60; X.act("track", { on: true }); X.note("5 минутын турш 5 с тутамд дан шийд бүртгэж байна…"); }
        else if (k === "sess") { if (sess && sess.on) { sess.on = false; X.note(`Статик сесс зогслоо: ${nf(sess.t / 60, 1)} мин`); } else { sess = { on: true, t: 0 }; run = true; rate = 240; X.step(3); X.note(`Статик сесс эхэллээ (суурь шугам ${X.p.bl} км, хурдасгасан ×240)`); } }
        else if (k === "proc") process();
        else if (k === "trans") transform();
        else if (k === "rec") { const d = dop || {}, u = tr || trans(); X.row(["Одоо", String(d.n || 0), nf(d.P, 1), stat ? (stat.fixed ? "fixed" : "float") : "SPP", stat ? nf(stat.Bl, 3) : "—", stat ? nf(stat.sH, 1) : spp ? nf(spp.sH * 1000, 0) : "—", stat ? nf(stat.sV, 1) : spp ? nf(spp.sV * 1000, 0) : "—", u.E.toFixed(3), u.N.toFixed(3), u.Hort.toFixed(3)]); }
      } else {
        if (k === "init") rtkInit(); else if (k === "meas") rtkMeasure(); else if (k === "stake") rtkStake(); else if (k === "reinit") rtkReinit();
        else if (k === "rec") { const [sh, sv] = rtkSig(), u = trans(); X.row(["Төлөв", String(dop?.n || 0), nf(dop?.P, 1), solName(rs?.st || "none"), nf(+X.p.bl, 3), nf(sh, 0), nf(sv, 0), u.E.toFixed(3), u.N.toFixed(3), u.Hort.toFixed(3)]); }
      }
      drawSky();
    },
    tick(dt, t) {
      if (run) {
        const dts = dt * rate; tS += dts;
        if (logging > 0) { const n0 = Math.floor((300 - logging) / 5); logging -= dts; const n1 = Math.floor((300 - Math.max(0, logging)) / 5);
          for (let q = n0; q < n1; q++) { const L = geom(tS - (n1 - q) * 5); const x = solve(L, tS); if (x) { fixes.push(x); X.plot(0, +x[0].toFixed(2), +x[1].toFixed(2)); } }
          if (logging <= 0) { logging = 0; finishLog(); } }
        if (sess?.on) { sess.t += dts; if (sess.t >= (+X.p.sess || 20) * 60) { sess.t = (+X.p.sess || 20) * 60; sess.on = false; rate = 60; X.note(`Статик сесс дууслаа (${X.p.sess} мин) — «Суурь шугам боловсруулах»`); } }
      }
      if (RTK) rtkTick(dt);
      if (gTick(dt)) upd(false);
      man.arm.rotation.z = RTK ? 0.55 : 0.2;
      radio.scale.setScalar(1 + ((t * 1.4) % 1) * 1.6); radio.material.opacity = 0.7 * (1 - ((t * 1.4) % 1)) * (RTK && rs && rs.st !== "none" && (+X.p.lat || 0) <= 5 ? 1 : 0);
    },
    read() {
      const d = dop || {}, cnt = (s) => vis.filter((v) => v.ok && v.s.sys === s).length, u = tr || trans();
      if (RTK) { const [sh, sv] = rtkSig(), last = pts[pts.length - 1];
        return [["Шийд", solName(rs?.st || "none")], ["SV (G/R/C/E)", `${cnt("G")}/${cnt("R")}/${cnt("C")}/${cnt("E")}`], ["PDOP", nf(d.P, 1)], ["Засварын нас", nf(rs?.age ?? 0, 1), "с"], ["σH / σV", Number.isFinite(sh) ? `${nf(sh, 0)} / ${nf(sv, 0)}` : "—", "мм"],
          ["ΔN / ΔE / ΔH (төсөлд)", walk || last?.stake ? `${sgn((walk ? walk.e[1] : last.dN / 100) * 100, 1)} / ${sgn((walk ? walk.e[0] : last.dE / 100) * 100, 1)} / ${sgn((walk ? walk.e[2] : last.dH / 100) * 100, 1)}` : "—", "см"], ["TTF", rs && rs.st !== "none" ? nf(rs.ttf, 0) : "—", "с"]]; }
      return [["SV (G/R/C/E)", `${cnt("G")}/${cnt("R")}/${cnt("C")}/${cnt("E")}`], ["PDOP / HDOP / VDOP", `${nf(d.P, 1)} / ${nf(d.H, 1)} / ${nf(d.V, 1)}`], ["Дан шийд σE/σN/σU", spp ? `${nf(spp.sE, 1)}/${nf(spp.sN, 1)}/${nf(spp.sU, 1)}` : "—", "м"],
        ["Статик сесс", sess ? `${nf(sess.t / 60, 1)} / ${X.p.sess}` : "—", "мин"], ["Шийд, ratio", stat ? `${stat.fixed ? "fixed" : "float"}, ${nf(stat.ratio, 1)}` : "—"], ["Суурь ΔE/ΔN/ΔU", stat ? stat.sol.map((v) => nf(v, 3)).join(" / ") : "—", "м"],
        ["UTM E / N", `${u.E.toFixed(2)} / ${u.N.toFixed(2)}`, "м"], ["k / γ", `${u.k.toFixed(6)} / ${dms(u.gam, 0)}`], ["N геоид / H", `${NGEO} / ${u.Hort.toFixed(3)}`, "м"]];
    },
    busy: () => run && (logging > 0 || !!sess?.on) || !!walk,
    snap: () => ({ seed, tS, stat, pts: RTK ? pts : undefined, ttf: RTK ? ttf : undefined }),
    load(s) { if (!s) return; seed = +s.seed || seed; reseed(); tS = +s.tS || 0; if (s.stat) { stat = s.stat; tr = trans(stat.err[0] / 1000, stat.err[1] / 1000, stat.err[2] / 1000); } if (RTK && Array.isArray(s.pts)) { pts = s.pts; ttf = Array.isArray(s.ttf) ? s.ttf : []; } upd(true); drawBoard(); },
  });
  function finishLog() {
    if (fixes.length < 3) { X.note("Хангалттай шийд алга (≥ 4 дагуул хэрэгтэй)", true); return; }
    const m = [0, 1, 2].map((k) => fixes.reduce((a, f) => a + f[k], 0) / fixes.length), sd = [0, 1, 2].map((k) => Math.sqrt(fixes.reduce((a, f) => a + (f[k] - m[k]) ** 2, 0) / (fixes.length - 1)));
    spp = { mE: m[0], mN: m[1], mU: m[2], sE: sd[0], sN: sd[1], sU: sd[2], sH: Math.hypot(sd[0], sd[1]), sV: sd[2] };
    const u = trans(m[0], m[1], m[2]), d = dop || {};
    X.row([`SPP ${X.rows.length + 1}`, String(d.n), nf(d.P, 1), "Дан (SPP, код)", "—", nf(spp.sH * 1000, 0), nf(spp.sV * 1000, 0), u.E.toFixed(2), u.N.toFixed(2), u.Hort.toFixed(2)]);
    X.step(2); rate = 60;
    X.result(`5 мин дан шийд (${fixes.length} эпох): дундаж ΔE = ${sgn(m[0], 2)} м, ΔN = ${sgn(m[1], 2)} м, ΔU = ${sgn(m[2], 2)} м; тархалт σ<sub>E</sub> = ${nf(sd[0], 2)}, σ<sub>N</sub> = ${nf(sd[1], 2)}, σ<sub>U</sub> = ${nf(sd[2], 2)} м. PDOP = ${nf(d.P, 1)}, ${d.n} дагуул → σ<sub>U</sub>/σ<sub>H</sub> = ${nf(sd[2] / Math.hypot(sd[0], sd[1]), 1)}. ` +
      (X.p.site !== "open" ? "Саадтай орчинд дагуулууд тэнгэрийн нэг хэсэгт бөөгнөрч DOP муудаж, хананаас ойсон олон замт тусгал хэдэн метрийн алдаа нэмнэ. " : "") + (!dual() ? "L1-д ионосферийн үлдэгдэл алдаа (үд дунд их) байна — L1+L2-ийн ионосферийн чөлөөт хослол үүнийг хасна." : ""));
  }
  const gTick = gate(6), m4 = new T.Matrix4(), SC = { G: X.col(GSYS.G.c), R: X.col(GSYS.R.c), C: X.col(GSYS.C.c), E: X.col(GSYS.E.c), x: X.col("#ef4444") };
  function upd(force) {
    vis = geom(tS + t0(), true); dop = dops(vis);
    let c = 0; const A = [0, 0, 0];
    vis.forEach((v) => { const i = v.i, d = [v.e[0] / v.r, v.e[1] / v.r, v.e[2] / v.r], el = v.el;
      if (el < 0 || !v.sys) { m4.makeScale(0, 0, 0); satIM.setMatrixAt(i, m4); return; }
      const x = d[0] * DR, y = d[2] * DR, z = -d[1] * DR; m4.makeTranslation(x, y, z); satIM.setMatrixAt(i, m4);
      const cc = v.ok ? SC[v.s.sys] : SC.x, k = c * 6; sig.P.set([A[0], A[1], A[2], x, y, z], k); sig.C.set([cc.r, cc.g, cc.b, cc.r, cc.g, cc.b], k); c++; });
    satIM.instanceMatrix.needsUpdate = true; sig.set(c); drawSky(); if (force) drawBoard();
  }
  function rtkTick(dt) {
    if (!rs || rs.st === "none") { setL(lbl, "RTK: эхлүүлээгүй"); return; }
    const lat = +X.p.lat || 0; rs.age = lat + 0.2 * Math.abs(Math.sin(rs.t * 2.1)); rs.t += dt;
    if (lat > 5) rs.st = "auto";
    else if (rs.st === "auto" && rs.t > 1.5) rs.st = "dgnss";
    else if (rs.st === "dgnss" && rs.t > 3) rs.st = "float";
    else if (rs.st === "float" && rs.t > rs.ttf) { rs.st = "fix"; ttf.push([+X.p.bl, +rs.ttf.toFixed(1)]); X.step(2); X.note(`Тогтсон шийд: ${nf(rs.ttf, 0)} с-д бүхэл тоон тодорхойгүйг шийдэв`); drawBoard(); }
    else if (rs.st === "fix" && rs.t > rs.lostAt) { rs.st = "float"; rs.ttf = rs.t + 6 + 10 * R(); rs.lostAt = rs.t + 20 + 25 * R(); X.note("Хананы дэргэд дохио тасарлаа (loss of lock) — float руу буцав", true); }
    if (walk) {
      walk.t = Math.min(1, walk.t + dt * 0.6); const u = ease(walk.t); rP = { x: lerp(walk.from.x, walk.to.x, u), z: lerp(walk.from.z, walk.to.z, u) }; rov.position.set(rP.x, 0.1, rP.z);
      man.legL.rotation.z = Math.sin(walk.t * 30) * 0.35 * (walk.t < 1 ? 1 : 0); man.legR.rotation.z = -man.legL.rotation.z;
      if (walk.t >= 1) { const e = walk.e, st = walk.st; pts.push({ stake: true, st, dE: e[0] * 100, dN: e[1] * 100, dH: e[2] * 100, E: e });
        X.plot(st === "fix" ? 0 : 1, +clamp(e[0] * 100, -29, 29).toFixed(1), +clamp(e[1] * 100, -29, 29).toFixed(1));
        stakes[walk.k].position.set(walk.to.x, 0.1, walk.to.z); X.row([`Гадас ${walk.k + 1}`, String(dop?.n || 0), nf(dop?.P, 1), solName(st), nf(+X.p.bl, 3), nf(Math.hypot(e[0], e[1]) * 1000, 0), nf(Math.abs(e[2]) * 1000, 0), sgn(e[0], 3), sgn(e[1], 3), sgn(e[2], 3)]);
        X.note(`Гадас ${walk.k + 1}: контроллер «ΔN = 0.00, ΔE = 0.00» гэж заав; бодит алдаа ${nf(Math.hypot(e[0], e[1]) * 100, 1)} см (${solName(st)})`, Math.hypot(e[0], e[1]) > 0.05);
        walk = null; X.step(3); drawBoard(); X.sync(); }
    }
    setL(lbl, `${solName(rs.st)} · age ${nf(rs.age, 1)} с`); sky.position.set(rP.x, 2.25, rP.z);
    man.g.position.set(rP.x - 0.3, 0.1, rP.z + 0.25); man.g.rotation.y = 0.3;
  }
  if (!RTK) { man.g.position.set(-0.7, 0.1, 1.2); man.g.rotation.y = 0.9; }
  shadow(rov); shadow(base); shadow(man.g);
  return I;
};

/* ======================= geod.adj — сүлжээний хамгийн бага квадратын тэгшитгэл ======================= */
GD.adj = (X) => {
  const NET = {
    lev: { n: "Нивелирийн сүлжээ (2 репер, 4 цэг, 9 шугам)" },
    tri: { n: "Трилатерац-триангуляц (2 мэдэгдэх, 3 шинэ цэг)" },
    gnss: { n: "GNSS суурь шугамын сүлжээ (2 мэдэгдэх, 3 шинэ)" },
  };
  const D0 = 4.13, WCR = 3.29; // Баардагийн δ₀ (α₀ = 0.1 %, β₀ = 80 %), w-ийн критик утга
  let seed = seed0(), R = rng(seed), net = null, res = null, off = new Set(), flag = -1, hist = [];

  /* ---- 3D: рельефийн загвартай ширээ, багана, шугам, эллипс, зөөврийн компьютер ---- */
  const tbl = X.add(X.box(12.2, 0.12, 6.0, "#7c5a3c", { r: 0.7 }), -0.8, 0, 0); X.tag(tbl, "Рельефийн загвар бүхий ширээ (сүлжээний схем)");
  const hf = hfield(X, 11.8, 5.6, 80, 40, { side: "#8a6a48", y0: 0.12 }); X.add(hf.g, -0.8, 0, 0);
  const cg = X.col("#9cb071"), cg2 = X.col("#c9b98a"), cb = X.col("#7c6a52");
  const relief = (x, z) => 0.2 + 0.75 * Math.exp(-((x + 2.5) ** 2 + (z + 0.8) ** 2) / 4) + 0.5 * Math.exp(-((x - 2.8) ** 2 + (z - 1.2) ** 2) / 3) + 0.08 * Math.sin(x * 1.3) * Math.cos(z * 1.7);
  hf.set((x, z) => relief(x, z), (x, z, y, sl, c) => { c.copy(cg).lerp(cg2, clamp((y - 0.25) / 0.7, 0, 1)); c.lerp(cb, clamp(sl * 0.8, 0, 0.6)); const f = (y * 20) % 1; if (f < 0.07) c.multiplyScalar(0.82); });
  const lap = X.monitor({ w: 2.7, h: 1.7 }); X.add(lap.g, 6.2, 0, -2.0, -0.55); X.tag(lap.g, "Тэгшитгэлийн программ: нормал матриц N = AᵀPA, x̂, σ̂₀");
  const grp = new T.Group(); X.add(grp, -0.8, 0, 0);
  const lbl = X.label("", [-0.8, 2.6, -2.6], { cls: "big" });
  let pil = [], obsM = [], ell = [], plab = [];
  const ROD = new T.CylinderGeometry(1, 1, 1, 8, 1); ROD.translate(0, 0.5, 0); ROD.userData.keep = true;
  const RING = ringGeo(64); RING.userData.keep = true; const DISC = new T.CircleGeometry(1, 40); DISC.rotateX(-Math.PI / 2); DISC.userData.keep = true;

  /* ---- сүлжээ үүсгэх ---- */
  function gen() {
    R = rng(seed); const kind = X.p.net || "tri", sd = +X.p.sd || 3, sr = +X.p.sr || 3, P = [], O = [];
    if (kind === "lev") {
      P.push({ n: "A", fix: true, X: 0, Y: 0, H: 1350.000 }, { n: "B", fix: true, X: 300, Y: 3200, H: 1356.420 });
      const nm = [["1", 900, 900], ["2", 700, 2100], ["3", -700, 1100], ["4", -500, 2300]]; for (const [n, x, y] of nm) P.push({ n, X: x, Y: y, H: 1350 + 6.4 * (y / 3200) + (R() - 0.5) * 3 });
      const L = [[0, 2], [2, 3], [3, 1], [0, 4], [4, 5], [5, 1], [2, 4], [3, 5], [2, 5]]; if (X.p.extra) L.push([4, 3]);
      for (const [a, b] of L) { const Lk = Math.hypot(P[b].X - P[a].X, P[b].Y - P[a].Y) / 1000 * 1.3; O.push({ t: "h", a, b, L: Lk, s: sd * Math.sqrt(Lk) }); }
    } else {
      P.push({ n: "K1", fix: true, X: 1000, Y: 1000 }, { n: "K2", fix: true, X: 1000, Y: 1900 }, { n: "N1", X: 1550, Y: 1250 }, { n: "N2", X: 1420, Y: 1720 }, { n: "N3", X: 640, Y: 1480 });
      P.forEach((p) => { if (!p.fix) { p.X += (R() - 0.5) * 40; p.Y += (R() - 0.5) * 40; } });
      if (kind === "tri") {
        const DS = { 0: [1, 2, 3, 4], 1: [0, 3, 4], 2: [0, 3], 3: [2, 1, 4] };
        for (const [st, tg] of Object.entries(DS)) for (const b of tg) O.push({ t: "r", a: +st, b, s: sr });
        for (const [a, b] of [[0, 2], [0, 4], [2, 3], [3, 1], [3, 4], [1, 4]].concat(X.p.extra ? [[2, 4]] : [])) { const D = Math.hypot(P[b].X - P[a].X, P[b].Y - P[a].Y); O.push({ t: "d", a, b, s: sd + 2e-3 * D }); }
      } else {
        for (const [a, b] of [[0, 2], [0, 4], [1, 3], [1, 4], [2, 3], [3, 4]].concat(X.p.extra ? [[2, 4]] : [])) { const D = Math.hypot(P[b].X - P[a].X, P[b].Y - P[a].Y), s = sd + 0.5e-3 * D; O.push({ t: "gx", a, b, s }, { t: "gy", a, b, s }); }
      }
    }
    // хэмжилт = үнэн + N(0, σ) (+ бүдүүн алдаа)
    for (const o of O) { o.true = obsVal(o, P, null); o.e = gss(R) * o.s; }
    const bl = X.p.bl || "none", nb = bl === "two" ? 2 : bl === "none" ? 0 : 1, idx = [];
    while (idx.length < nb) { const k = Math.floor(R() * O.length); if (!idx.includes(k)) idx.push(k); }
    for (const k of idx) { const o = O[k], mm = bl === "small" ? 3 * o.s : 30; o.bl = o.t === "r" ? mm / (dist(P, o.a, o.b) * 1000) * RHO : mm; o.e += o.bl * (R() < 0.5 ? -1 : 1); }
    O.forEach((o, k) => { o.k = k; o.obs = o.t === "r" ? n360(o.true + o.e / 3600) : o.t === "h" ? o.true + o.e / 1000 : o.true + o.e / 1000; });
    // орон нутгийн чиглэлийн тэгийн эргэлт (станц бүрт)
    const zs = {}; for (const o of O) if (o.t === "r") { if (zs[o.a] == null) zs[o.a] = R() * 360; o.obs = n360(o.obs - zs[o.a]); }
    net = { kind, P, O, zs, idx };
    off = new Set(); flag = -1; hist = []; res = null;
    build3d();
  }
  const dist = (P, a, b) => Math.hypot(P[b].X - P[a].X, P[b].Y - P[a].Y);
  function obsVal(o, P, x) { // x — ойролцоо утгууд (м), null бол үнэн
    const g = (i) => x ? x[i] : P[i];
    if (o.t === "h") return g(o.b).H - g(o.a).H;
    const A = g(o.a), B = g(o.b), dX = B.X - A.X, dY = B.Y - A.Y;
    if (o.t === "d") return Math.hypot(dX, dY); if (o.t === "gx") return dX; if (o.t === "gy") return dY;
    return n360(Math.atan2(dY, dX) * R2D);
  }
  /* ---- параметрийн арга ---- */
  function adjust(silent) {
    const { P, O, kind } = net, scale = +X.p.s0 || 1, act = O.filter((o) => !off.has(o.k));
    const newIdx = []; P.forEach((p, i) => { if (!p.fix) newIdx.push(i); });
    const dimP = kind === "lev" ? 1 : 2, stR = kind === "tri" ? [...new Set(act.filter((o) => o.t === "r").map((o) => o.a))] : [];
    const u = newIdx.length * dimP + stR.length;
    // ойролцоо координат (бодит + 5–10 см) — давтна
    const x0 = P.map((p) => ({ X: p.X + (p.fix ? 0 : (((p.n.charCodeAt(1) || 1) * 37) % 11 - 5) * 0.02), Y: p.Y + (p.fix ? 0 : (((p.n.charCodeAt(1) || 1) * 53) % 13 - 6) * 0.02), H: (p.H ?? 0) + (p.fix ? 0 : 0.05) }));
    const z0 = {}; for (const s of stR) { const o = act.find((q) => q.t === "r" && q.a === s); z0[s] = n360(obsVal(o, P, x0) - o.obs); }
    let S = null, A = [], l = [], p = [];
    for (let it = 0; it < 4; it++) {
      A = []; l = []; p = [];
      for (const o of act) {
        const row = new Float64Array(u), col = (i) => newIdx.indexOf(i);
        if (o.t === "h") { if (col(o.b) >= 0) row[col(o.b)] = 1; if (col(o.a) >= 0) row[col(o.a)] = -1; l.push((o.obs - obsVal(o, P, x0)) * 1000); }
        else {
          const a = x0[o.a], b = x0[o.b], dX = b.X - a.X, dY = b.Y - a.Y, D2 = dX * dX + dY * dY, D = Math.sqrt(D2), ca = col(o.a), cb2 = col(o.b);
          let ax, ay; // ∂/∂(X_b, Y_b), мм-ээр
          if (o.t === "d") { ax = dX / D; ay = dY / D; l.push((o.obs - D) * 1000); }
          else if (o.t === "gx") { ax = 1; ay = 0; l.push((o.obs - dX) * 1000); }
          else if (o.t === "gy") { ax = 0; ay = 1; l.push((o.obs - dY) * 1000); }
          else { ax = -dY / D2 * RHO / 1000; ay = dX / D2 * RHO / 1000; const calc = n360(Math.atan2(dY, dX) * R2D - z0[o.a]); l.push(n180(o.obs - calc) * 3600); row[newIdx.length * 2 + stR.indexOf(o.a)] = -1; }
          if (cb2 >= 0) { row[cb2 * 2] += ax; row[cb2 * 2 + 1] += ay; } if (ca >= 0) { row[ca * 2] -= ax; row[ca * 2 + 1] -= ay; }
        }
        A.push(row); p.push(1 / (o.s * scale) ** 2);
      }
      S = lsq(A, p, l, u); if (!S) break;
      newIdx.forEach((i, j) => { if (dimP === 1) x0[i].H += S.x[j] / 1000; else { x0[i].X += S.x[j * 2] / 1000; x0[i].Y += S.x[j * 2 + 1] / 1000; } });
      stR.forEach((s, j) => (z0[s] = n360(z0[s] + S.x[newIdx.length * 2 + j] / 3600)));
      let mx = 0; for (let q = 0; q < u; q++) mx = Math.max(mx, Math.abs(S.x[q])); if (mx < 1e-4) break;
    }
    if (!S) { if (!silent) X.note("Нормал матриц сөрөг — датум тодорхойгүй (хэт олон хэмжилт хассан?)", true); res = null; return; }
    // үлдэгдэл v = A·x̂ − l (сүүлийн давталтын шугаман загвараар), Q_vv = P⁻¹ − A·N⁻¹·Aᵀ
    const n = act.length, r = n - u, v = S.v, Q = S.Q, vtpv = S.vtpv, s0 = r > 0 ? Math.sqrt(vtpv / r) : NaN;
    const rows = act.map((o, j) => {
      let qa = 0; const a = A[j]; for (let i = 0; i < u; i++) { if (!a[i]) continue; for (let k = 0; k < u; k++) qa += a[i] * Q[i * u + k] * a[k]; }
      const qvv = Math.max(0, 1 / p[j] - qa), ri = clamp(qvv * p[j], 0, 1), w = qvv > 1e-12 ? v[j] / Math.sqrt(qvv) : 0;
      return { o, v: v[j], ri, w, mdb: ri > 1e-6 ? D0 * o.s / Math.sqrt(ri) : Infinity, unc: ri < 0.2 };
    });
    const chi = vtpv, lo = chi2q(r, -1.96), hi = chi2q(r, 1.96), pass = r > 0 && chi >= lo && chi <= hi;
    const pts = newIdx.map((i, j) => {
      const p0 = P[i], e = x0[i];
      if (dimP === 1) { const q = Q[j * u + j]; return { n: p0.n, H: e.H, sH: Math.sqrt(q), sHe: s0 * Math.sqrt(q), err: (e.H - p0.H) * 1000 }; }
      const qxx = Q[(2 * j) * u + 2 * j], qyy = Q[(2 * j + 1) * u + 2 * j + 1], qxy = Q[(2 * j) * u + 2 * j + 1];
      const d = Math.sqrt((qxx - qyy) ** 2 + 4 * qxy * qxy), l1 = (qxx + qyy + d) / 2, l2 = Math.max(0, (qxx + qyy - d) / 2), th = 0.5 * Math.atan2(2 * qxy, qxx - qyy);
      return { n: p0.n, X: e.X, Y: e.Y, sX: Math.sqrt(qxx), sY: Math.sqrt(qyy), a: Math.sqrt(l1), b: Math.sqrt(l2), th: n360(th * R2D) % 180, err: Math.hypot(e.X - p0.X, e.Y - p0.Y) * 1000, i };
    });
    let mw = 0, mk = -1; rows.forEach((q) => { if (Math.abs(q.w) > Math.abs(mw)) { mw = q.w; mk = q.o.k; } });
    res = { n, u, r, s0, chi, lo, hi, pass, rows, pts, mw, mk, Q };
    if (!silent) { X.step(2); X.step(1); }
    render();
  }
  const oName = (o) => { const P = net.P; return o.t === "h" ? `h ${P[o.a].n}–${P[o.b].n}` : o.t === "d" ? `D ${P[o.a].n}–${P[o.b].n}` : o.t === "r" ? `r ${P[o.a].n}→${P[o.b].n}` : `${o.t === "gx" ? "ΔX" : "ΔY"} ${P[o.a].n}–${P[o.b].n}`; };
  const oVal = (o) => o.t === "r" ? dms(o.obs, 1) : o.t === "h" ? sgn(o.obs, 4) + " м" : (o.t === "d" ? o.obs.toFixed(4) : sgn(o.obs, 4)) + " м";
  const unit = (o) => o.t === "r" ? "″" : "мм";
  function render() {
    X.clearRows();
    const byK = new Map((res?.rows || []).map((q) => [q.o.k, q]));
    net.O.forEach((o) => { const q = byK.get(o.k), st = off.has(o.k) ? "хассан" : !q ? "—" : Math.abs(q.w) > WCR ? "бүдүүн алдаа?" : q.unc ? "хяналтгүй (r < 0.2)" : "хэвийн";
      X.row([String(o.k + 1), oName(o), oVal(o), q ? `${sgn(q.v, 1)} ${unit(o)}` : "—", q ? q.ri.toFixed(2) : "—", q ? sgn(q.w, 2) : "—", st]); });
    X.bars(net.O.map((o) => { const q = byK.get(o.k); return [String(o.k + 1), q ? +q.w.toFixed(2) : 0, off.has(o.k) ? "#cbd5e1" : !q ? "#cbd5e1" : Math.abs(q.w) > WCR ? "#dc2626" : o.k === flag ? "#f59e0b" : q.unc ? "#a855f7" : "#2563eb"]; }));
    upd3d(); drawLap();
    if (!res) { X.result(null); return; }
    const r = res, worst = net.O[r.mk];
    X.result(`n = ${r.n}, u = ${r.u}, илүүдэл <b>r = n − u = ${r.r}</b>. Нэгж жингийн дундаж квадрат алдаа <b>σ̂₀ = √(vᵀPv/r) = ${nf(r.s0, 3)}</b>; χ² = vᵀPv/σ₀² = ${nf(r.chi, 2)} ∈ [${nf(r.lo, 2)}; ${nf(r.hi, 2)}] (95 %) → ${r.pass ? "<b>загвар батлагдав ✓</b>" : "<b>глобал тест унав ✗</b> — бүдүүн алдаа эсвэл a priori σ буруу"}. ` +
      `max |w| = ${nf(Math.abs(r.mw), 2)} (№${r.mk + 1}, ${oName(worst)}) ${Math.abs(r.mw) > WCR ? "> 3.29 — <b>сэжигтэй хэмжилт</b>, хасаж дахин тэгшитгэнэ" : "≤ 3.29 ✓"}. ` +
      (net.kind !== "lev" ? `Алдааны эллипс (1σ): ${r.pts.map((q) => `${q.n} a = ${nf(q.a * r.s0, 1)}, b = ${nf(q.b * r.s0, 1)} мм, θ = ${nf(q.th, 0)}°`).join("; ")}. ` : `σ<sub>H</sub>: ${r.pts.map((q) => `${q.n} ${nf(q.sHe, 1)} мм`).join(", ")}. `) +
      (r.rows.some((q) => q.unc) ? `⚠️ ${r.rows.filter((q) => q.unc).length} хэмжилт r<sub>i</sub> &lt; 0.2 — өөрийн бүдүүн алдааг илрүүлж чадахгүй (координатад шингэнэ).` : "") +
      (net.idx.length ? ` <i>(Нуугдмал бүдүүн алдаа: №${net.idx.map((k) => k + 1).join(", ")})</i>` : ""));
    if (r.pass && Math.abs(r.mw) <= WCR) X.step(3);
  }
  // 3D
  function mapP(p) { const P = net.P, xs = P.map((q) => q.Y), zs = P.map((q) => q.X), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2, k = Math.min(10 / (Math.max(...xs) - Math.min(...xs)), 4.4 / (Math.max(...zs) - Math.min(...zs))); return { x: (p.Y - cx) * k, z: -(p.X - cz) * k, k }; }
  function build3d() {
    for (const o of [...pil, ...obsM, ...ell]) kill(o); plab.forEach((l) => l.show(false)); pil = []; obsM = []; ell = [];
    net.P.forEach((p, i) => { const q = mapP(p), y = relief(q.x, q.z); const g = new T.Group(); g.add(X.cyl(0.11, 0.14, 0.5, p.fix ? "#dc2626" : "#e5e7eb", { r: 0.6, seg: 14 })); const c = X.cyl(0.05, 0.05, 0.05, "#b45309", { m: 0.7 }); c.position.y = 0.5; g.add(c);
      grp.add(g); g.position.set(q.x, y, q.z); X.tag(g, `${p.n}: ${p.fix ? "мэдэгдэх (тогтмол) цэг" : "шинэ цэг"}`); pil.push(g); if (!plab[i]) plab[i] = X.label("", [0, 0, 0]); plab[i].set(p.n); plab[i].show(true); g.userData.top = y + 0.55; });
    for (let i = net.P.length; i < plab.length; i++) plab[i].show(false);
    const pairs = {};
    net.O.forEach((o) => { const key = Math.min(o.a, o.b) + "-" + Math.max(o.a, o.b), n = pairs[key] = (pairs[key] || 0) + 1;
      const m = new T.Mesh(ROD, own(X, "#2563eb", { r: 0.4, e: "#1e3a8a", ei: 0.15 })); m.userData.k = o.k; m.userData.off = (n - 1) * 0.07 * (n % 2 ? 1 : -1); grp.add(m); obsM.push(m); X.tag(m, `№${o.k + 1} ${oName(o)}`); });
    if (net.kind !== "lev") net.P.forEach((p) => { if (p.fix) return; const g = new T.Group(); const ring = new T.Line(RING, new T.LineBasicMaterial({ color: X.col("#f59e0b"), toneMapped: false })); const disc = new T.Mesh(DISC, basic(X, { c: "#f59e0b", op: 0.25, side: true })); g.add(ring, disc); grp.add(g); ell.push(g); g.userData.p = p; });
    else net.P.forEach((p) => { if (p.fix) return; const g = new T.Group(); const s = new T.Mesh(new T.SphereGeometry(1, 16, 10), basic(X, { c: "#f59e0b", op: 0.35 })); g.add(s); grp.add(g); ell.push(g); g.userData.p = p; });
    upd3d();
  }
  function upd3d() {
    const byK = new Map((res?.rows || []).map((q) => [q.o.k, q]));
    const wmax = Math.max(...net.O.map((o) => 1 / o.s ** 2));
    obsM.forEach((m) => { const o = net.O[m.userData.k], A = pil[o.a].position, B = pil[o.b].position, dx = B.x - A.x, dz = B.z - A.z, l = Math.hypot(dx, dz) || 1, oz = m.userData.off;
      const ya = pil[o.a].userData.top + 0.05, yb = pil[o.b].userData.top + 0.05;
      seg(m, A.x - dz / l * oz, ya, A.z + dx / l * oz, B.x - dz / l * oz, yb, B.z + dx / l * oz);
      const rr2 = 0.012 + 0.04 * Math.sqrt((1 / o.s ** 2) / wmax); m.scale.x = m.scale.z = rr2;
      const q = byK.get(o.k), c = off.has(o.k) ? "#dc2626" : q && Math.abs(q.w) > WCR ? "#f97316" : o.k === flag ? "#facc15" : q?.unc ? "#a855f7" : o.t === "r" ? "#0ea5e9" : o.t === "d" ? "#2563eb" : o.t === "h" ? "#16a34a" : "#7c3aed";
      m.material.color.copy(X.col(c)); m.material.emissive.copy(X.col(c)); m.material.opacity = off.has(o.k) ? 0.35 : 1; m.material.transparent = off.has(o.k); });
    ell.forEach((g) => { const p = g.userData.p, i = net.P.indexOf(p), q = res?.pts.find((t) => t.n === p.n), P0 = pil[i].position; g.visible = !!q;
      if (!q) return; const k = mapP(p).k, ex = 1e4 / 1000 * k; // ×10⁴: 1 мм → 10 м
      if (net.kind === "lev") { g.position.set(P0.x, pil[i].userData.top + 0.25, P0.z); g.scale.setScalar(Math.max(0.03, q.sHe * 0.06)); return; }
      g.position.set(P0.x, pil[i].userData.top + 0.12, P0.z); g.rotation.y = Math.PI - q.th * D2R; g.scale.set(Math.max(0.02, q.b * res.s0 * ex), 1, Math.max(0.02, q.a * res.s0 * ex));
    });
    pil.forEach((g, i) => { const pp = plab[i]; if (pp) { pp.pos = [g.position.x - 0.8, g.userData.top + 0.35, g.position.z]; } });
  }
  function drawLap() {
    const c = lap.ctx, W = lap.W, H = lap.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, "LSQ: параметрийн арга  l + v = A·x", 24, 34, { f: FM(28, 800), c: "#7dd3fc" });
    if (!res) { txt(c, "«Тэгшитгэх» товчийг дарна уу", 24, 90, { f: F(28, 700), c: "#94a3b8" }); lap.refresh(); return; }
    const Q = res.Q, u = res.u, cell = Math.min(34, 380 / u), x0 = 30, y0 = 70; txt(c, "Q = N⁻¹ (|q|, лог)", x0, y0 - 12, { f: F(18, 700), c: "#cbd5e1" });
    let mx = 1e-12; for (let i = 0; i < u * u; i++) mx = Math.max(mx, Math.abs(Q[i]));
    for (let i = 0; i < u; i++) for (let j = 0; j < u; j++) { const v = Math.abs(Q[i * u + j]) / mx, t = clamp(1 + Math.log10(v + 1e-9) / 4, 0, 1); c.fillStyle = `rgba(56,189,248,${t.toFixed(3)})`; c.fillRect(x0 + j * cell, y0 + i * cell, cell - 2, cell - 2); }
    const x1 = x0 + u * cell + 40; let y = 80;
    const L = [`n = ${res.n}   u = ${res.u}   r = ${res.r}`, `σ̂0 = ${nf(res.s0, 3)}`, `χ² = ${nf(res.chi, 2)}  [${nf(res.lo, 1)}; ${nf(res.hi, 1)}]  ${res.pass ? "OK" : "FAIL"}`, `max|w| = ${nf(Math.abs(res.mw), 2)}  (№${res.mk + 1})`];
    L.forEach((s, i) => txt(c, s, x1, y + i * 40, { f: FM(24, 800), c: i === 2 ? (res.pass ? "#7dffb2" : "#fca5a5") : i === 3 && Math.abs(res.mw) > WCR ? "#fca5a5" : "#e2e8f0" }));
    y += 4 * 40 + 20; for (const q of res.pts) { txt(c, net.kind === "lev" ? `${q.n}: H = ${q.H.toFixed(4)} ± ${nf(q.sHe, 1)} мм` : `${q.n}: X ${q.X.toFixed(3)} Y ${q.Y.toFixed(3)}  a ${nf(q.a * res.s0, 1)} b ${nf(q.b * res.s0, 1)} мм`, x1, y, { f: FM(20, 700), c: "#fde68a" }); y += 32; }
    lap.refresh();
  }

  const I = {
    title: "Геодезийн хэмжилт боловсруулалт: сүлжээний хамгийн бага квадратын тэгшитгэл, нарийвчлалын үнэлгээ, бүдүүн алдаа илрүүлэх",
    goal: "Нивелирийн сүлжээ ба хэвтээ (өнцөг–зайн) сүлжээний хэмжилтэд <b>параметрийн аргаар тэгшитгэл</b> хийж (ажиглалтын тэгшитгэл, жин, нормал тэгшитгэл) тодорхойгүй цэгүүдийн өндөр/координат, <b>нэгж жингийн дундаж квадрат алдаа</b>, цэгийн <b>алдааны эллипс</b>-ийг тооцоолох; стандартчилсан үлдэгдлээр (Баардагийн шалгуур) бүдүүн алдаатай хэмжилтийг илрүүлж хасах, сүлжээний төлөвлөлтийг (илүүдэл хэмжилт) үнэлэх.",
    kit: ["Сүлжээний схем (макет дээрх реперүүд, цэгүүд)", "Хэмжилтийн дэвтэр (өндөржилт, чиглэл, зай)", "Тэгшитгэлийн программ хангамж", "Матрицын тооцоолуур"],
    theory: "<p><b>Функциональ загвар:</b> l + v = A·x; жин P = diag(σ₀²/σ<sub>i</sub>²) (нивелирт p = 1/L[км]; зай σ = a + b·D; чиглэл σ″). Чиглэлийн ажиглалтад станц бүрийн <b>тэгийн эргэлт z</b> нэмэлт үл мэдэгдэгч болно.</p>" +
      "<p><b>Нормал тэгшитгэл:</b> N = AᵀPA, x̂ = N⁻¹AᵀPl; v = A·x̂ − l; σ̂₀² = vᵀPv/(n − u), r = n − u — илүүдэл. Глобал тест: vᵀPv/σ₀² ∈ χ²(r).</p>" +
      "<p><b>Нарийвчлал:</b> Q<sub>xx</sub> = N⁻¹, σ<sub>xi</sub> = σ̂₀·√q<sub>ii</sub>. Алдааны эллипс: λ<sub>1,2</sub> = ½·[q<sub>xx</sub> + q<sub>yy</sub> ± √((q<sub>xx</sub> − q<sub>yy</sub>)² + 4q<sub>xy</sub>²)], a = σ̂₀·√λ₁, b = σ̂₀·√λ₂, tan 2θ = 2q<sub>xy</sub>/(q<sub>xx</sub> − q<sub>yy</sub>); 95 % эллипс ×2.45.</p>" +
      "<p><b>Найдвартай байдал:</b> Q<sub>vv</sub> = P⁻¹ − A·N⁻¹·Aᵀ; илүүдлийн тоо r<sub>i</sub> = (Q<sub>vv</sub>·P)<sub>ii</sub> (0…1, Σr<sub>i</sub> = r); стандартчилсан үлдэгдэл w<sub>i</sub> = v<sub>i</sub>/(σ₀·√q<sub>vv,ii</sub>); |w| &gt; 3.29 (α = 0.1 %) → бүдүүн алдаа (data snooping: хамгийн их |w|-г хасч давтана). Илрүүлэх хамгийн бага бүдүүн алдаа ∇l<sub>i</sub> = δ₀·σ<sub>i</sub>/√r<sub>i</sub> (δ₀ = 4.13). Датум: тогтмол цэгүүд эсвэл чөлөөт сүлжээ.</p>",
    safety: "Тооцооллын ажил — аюулгүй ажиллагааны тусгай шаардлагагүй; өгөгдлийн нөөц хуулбар, тооцооны бие даасан шалгалт (хоёр гараар) хийх.",
    steps: ["Сүлжээний төрлийг сонгож хэмжилтийн жагсаалтыг харна", "Ажиглалтын тэгшитгэл, жинг бүрдүүлнэ", "Тэгшитгэлийг ажиллуулж σ̂0, үлдэгдлүүдийг шалгана", "Стандартчилсан үлдэгдлээр сэжигтэй хэмжилтийг олж хасаад дахин тэгшитгэнэ", "Цэг бүрийн алдааны эллипсийг үнэлнэ", "Нэмэлт хэмжилт оруулж/хасаж сүлжээний найдвартай байдал хэрхэн өөрчлөгдөхийг судална"],
    params: [
      { k: "net", n: "Сүлжээ", opts: Object.entries(NET).map(([k, v]) => [k, v.n]), v: "tri" },
      { k: "sr", n: "Чиглэлийн σ", u: "″", min: 1, max: 10, step: 0.5, v: 3 },
      { k: "sd", n: "Зайн σ (+ppm) / нивелирт мм/√км", u: "мм", min: 1, max: 10, step: 0.5, v: 3 },
      { k: "bl", n: "Бүдүүн алдаа оруулах", opts: [["none", "Үгүй"], ["one", "Нэг хэмжилтэд +30 мм"], ["two", "Хоёр хэмжилтэд"], ["small", "Жижиг (3σ)"]], v: "one" },
      { k: "rm", n: "Хасах/сэргээх хэмжилт k", opts: [["0", "—"]].concat(Array.from({ length: 20 }, (_, i) => [String(i + 1), "№" + (i + 1)])), v: "0" },
      { k: "s0", n: "A priori σ₀-ийн масштаб", min: 0.5, max: 3, step: 0.1, v: 1 },
      { k: "extra", n: "Нэмэлт хэмжилт оруулах", bool: true, v: false },
    ],
    actions: [{ k: "adj", n: "Тэгшитгэх", pri: true, icon: "check" }, { k: "tog", n: "Хэмжилт k асаах/унтраах", icon: "minus" }, { k: "snoop", n: "Data snooping (max |w|)", icon: "search" }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Хэмжилтийн дугаар", y: "Стандартчилсан үлдэгдэл w", lines: [{ y: WCR, n: "+3.29", c: "#dc2626" }, { y: -WCR, n: "−3.29", c: "#dc2626" }] },
    cols: ["№", "Хэмжилт", "l", "v, мм", "r", "w", "Төлөв"],
    view: { pos: [0.8, 8.0, 12.4], target: [0.5, 0.7, -0.2] },
    reset() { gen(); render(); X.step(0); },
    onParam(k) {
      if (["net", "extra", "bl", "sd", "sr"].includes(k)) { gen(); render(); if (k === "extra" && res == null) X.step(5); }
      else if (k === "s0" && res) adjust(true);
    },
    onAction(k) {
      if (k === "adj") adjust();
      else if (k === "tog") { const q = +X.p.rm || 0; if (!q || q > net.O.length) { X.note("«Хасах/сэргээх хэмжилт k»-аас дугаар сонгоно", true); return; } if (off.has(q - 1)) off.delete(q - 1); else off.add(q - 1); hist.push(`${off.has(q - 1) ? "−" : "+"}№${q}`); adjust(); X.step(5); }
      else if (k === "snoop") { if (!res) adjust(true); if (!res) return; if (Math.abs(res.mw) <= WCR) { flag = res.mk; render(); X.note(`max |w| = ${nf(Math.abs(res.mw), 2)} ≤ 3.29 — бүдүүн алдаа илрэхгүй ✓`); return; } off.add(res.mk); hist.push(`snoop −№${res.mk + 1}`); flag = res.mk; X.note(`№${res.mk + 1} (${oName(net.O[res.mk])}) |w| = ${nf(Math.abs(res.mw), 2)} — хасаад дахин тэгшитгэв`); adjust(); X.step(3); X.step(4); }
      else if (k === "new") { seed = seed0(); gen(); render(); X.note("Шинэ санамсаргүй хэмжилтийн олонлог"); }
      else if (k === "rec") { if (!res) { X.note("Эхлээд тэгшитгэнэ", true); return; } X.row(["Σ", `${NET[net.kind].n.split(" (")[0]}${hist.length ? " · " + hist.join(" ") : ""}`, `n=${res.n} u=${res.u}`, `σ̂0=${nf(res.s0, 3)}`, `r=${res.r}`, `max|w|=${nf(Math.abs(res.mw), 2)}`, res.pass ? "χ² OK" : "χ² ✗"]); }
    },
    tick(dt, t) { ell.forEach((g, i) => { if (g.children[1]) g.children[1].material.opacity = 0.18 + 0.08 * Math.sin(t * 2 + i); }); setL(lbl, res ? `σ̂₀ = ${nf(res.s0, 3)} · r = ${res.r} · ${res.pass ? "χ² ✓" : "χ² ✗"}` : NET[net.kind].n); },
    read() {
      const r = res; if (!r) return [["n / u / r", `${net.O.length - off.size} / — / —`], ["σ̂₀", "—"]];
      const mdb = Math.max(...r.rows.filter((q) => Number.isFinite(q.mdb) && q.o.t !== "r").map((q) => q.mdb), 0);
      return [["n / u / r", `${r.n} / ${r.u} / ${r.r}`], ["σ̂₀", nf(r.s0, 3)], ["χ² тест", `${nf(r.chi, 1)} ${r.pass ? "✓" : "✗"}`], ["max |w| (№)", `${nf(Math.abs(r.mw), 2)} (${r.mk + 1})`],
        ...r.pts.slice(0, 3).map((q) => net.kind === "lev" ? [`H ${q.n}`, `${q.H.toFixed(4)} ± ${nf(q.sHe, 1)} мм`] : [`${q.n} a/b/θ`, `${nf(q.a * r.s0, 1)}/${nf(q.b * r.s0, 1)} мм/${nf(q.th, 0)}°`]), ["MDB (max, мм)", nf(mdb, 1)]];
    },
    snap: () => ({ seed, off: [...off], adj: !!res, flag }),
    load(s) { if (!s) return; seed = +s.seed || seed; gen(); off = new Set((s.off || []).map(Number)); flag = +s.flag; if (s.adj) adjust(true); else render(); },
  };
  return I;
};

/* ======================= geod.topo — тахеометрийн зураглал, TIN, горизонталь ======================= */
// Делонейн гурвалжинжуулалт (Боуер–Ватсон): pts [[x,y],…] → [[i,j,k],…]
function delaunay(pts) {
  const n = pts.length; if (n < 3) return [];
  let mnx = Infinity, mny = Infinity, mxx = -Infinity, mxy = -Infinity; for (const [x, y] of pts) { mnx = Math.min(mnx, x); mny = Math.min(mny, y); mxx = Math.max(mxx, x); mxy = Math.max(mxy, y); }
  const d = Math.max(mxx - mnx, mxy - mny) * 20, cx = (mnx + mxx) / 2, cy = (mny + mxy) / 2;
  const P = pts.concat([[cx - d, cy - d], [cx + d, cy - d], [cx, cy + d]]);
  const cc = (a, b, c) => { const [ax, ay] = P[a], [bx, by] = P[b], [qx, qy] = P[c], D = 2 * (ax * (by - qy) + bx * (qy - ay) + qx * (ay - by)) || 1e-12;
    const ux = ((ax * ax + ay * ay) * (by - qy) + (bx * bx + by * by) * (qy - ay) + (qx * qx + qy * qy) * (ay - by)) / D, uy = ((ax * ax + ay * ay) * (qx - bx) + (bx * bx + by * by) * (ax - qx) + (qx * qx + qy * qy) * (bx - ax)) / D;
    return { a, b, c, x: ux, y: uy, r2: (ax - ux) ** 2 + (ay - uy) ** 2 }; };
  let tri = [cc(n, n + 1, n + 2)];
  for (let i = 0; i < n; i++) {
    const [px, py] = P[i], bad = [], keep = [];
    for (const t of tri) ((px - t.x) ** 2 + (py - t.y) ** 2 < t.r2 ? bad : keep).push(t);
    const E = new Map(); for (const t of bad) for (const [u, v] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) { const k = u < v ? u + "," + v : v + "," + u; E.set(k, E.has(k) ? null : [u, v]); }
    for (const e of E.values()) if (e) keep.push(cc(e[0], e[1], i));
    tri = keep;
  }
  return tri.filter((t) => t.a < n && t.b < n && t.c < n).map((t) => [t.a, t.b, t.c]);
}

GD.topo = (X) => {
  const AW = 200, AH = 120, KH = 13.6 / AW, KV = 2 * KH, Y0 = 0.15; // талбай (м), хэвтээ масштаб (дм/м), босоо ×2
  const TER = {
    hills: { n: "Толгод-хөндий", H0: 1280 },
    gully: { n: "Гуу жалгатай налуу", H0: 1300 },
    bench: { n: "Ил уурхайн мөр", H0: 1250 },
    urban: { n: "Хотын хороолол", H0: 1340 },
  };
  const g2 = (x, y, x0, y0, s, h) => h * Math.exp(-((x - x0) ** 2 + (y - y0) ** 2) / (2 * s * s));
  // нуугдмал үнэн гадаргуу H(x, y) ба хугарлын шугамууд
  function Htrue(x, y) {
    const t = X.p.ter;
    if (t === "gully") { const xc = 100 + 18 * Math.sin(y / 30), d = Math.abs(x - xc), base = 1300 + 0.11 * y + 0.03 * x; return base - (d < 14 ? 7 * (1 - d / 14) : 0) + g2(x, y, 40, 90, 25, 2.5); }
    if (t === "bench") { const r = y + 0.15 * x, bh = 6, bw = 22; const k = Math.floor(r / bw), f = r - k * bw; return 1250 + k * bh + (f > bw - 6 ? bh * (f - (bw - 6)) / 6 : 0) + 0.15 * Math.sin(x / 9); }
    if (t === "urban") { let h = 1340 + 0.02 * x + 0.015 * y; if (Math.abs(y - 60) < 6) h -= 0.15; for (const [bx, by] of [[45, 25], [45, 95], [150, 25], [150, 95]]) if (Math.abs(x - bx) < 18 && Math.abs(y - by) < 12) h += 0.45; return h + g2(x, y, 100, 25, 20, 0.6); }
    return 1280 + g2(x, y, 55, 75, 28, 11) + g2(x, y, 145, 45, 24, 8) - g2(x, y, 100, 105, 30, 4) + 0.02 * x + 0.6 * Math.sin(x / 17) * Math.cos(y / 23);
  }
  function brk() { // хугарлын шугамууд [[x,y],…]
    const t = X.p.ter, L = [];
    if (t === "gully") { for (const o of [-14, 0, 14]) { const l = []; for (let y = 0; y <= AH; y += 4) l.push([100 + 18 * Math.sin(y / 30) + o, y]); L.push(l); } }
    else if (t === "bench") { for (let k = -2; k < 8; k++) for (const f of [16, 22]) { const l = []; for (let x = 0; x <= AW; x += 5) { const y = k * 22 + f - 0.15 * x; if (y >= 0 && y <= AH) l.push([x, y]); } if (l.length > 1) L.push(l); } }
    else if (t === "urban") { for (const yy of [54, 66]) L.push([[0, yy], [AW, yy]]); for (const [bx, by] of [[45, 25], [45, 95], [150, 25], [150, 95]]) L.push([[bx - 18, by - 12], [bx + 18, by - 12], [bx + 18, by + 12], [bx - 18, by + 12], [bx - 18, by - 12]]); }
    return L;
  }
  function charPts() { // онцлог цэгүүд
    const t = X.p.ter, L = [];
    if (t === "hills") L.push([55, 75], [145, 45], [100, 105], [100, 60], [30, 75], [80, 75], [55, 45], [55, 105], [120, 45], [170, 45], [145, 20], [145, 75], [100, 85], [75, 100], [125, 100], [10, 10], [190, 110], [10, 110], [190, 10]);
    if (t === "gully") for (let y = 0; y <= AH; y += 20) L.push([100 + 18 * Math.sin(y / 30), y], [86 + 18 * Math.sin(y / 30), y], [114 + 18 * Math.sin(y / 30), y]);
    if (t === "bench") for (let k = 0; k < 6; k++) for (let x = 10; x < AW; x += 40) for (const f of [16, 22]) { const y = k * 22 + f - 0.15 * x; if (y > 0 && y < AH) L.push([x, y]); }
    if (t === "urban") for (const [bx, by] of [[45, 25], [45, 95], [150, 25], [150, 95]]) L.push([bx - 18, by - 12], [bx + 18, by - 12], [bx + 18, by + 12], [bx - 18, by + 12]);
    return L.filter(([x, y]) => x >= 0 && x <= AW && y >= 0 && y <= AH);
  }
  let seed = seed0(), R = rng(seed), H0 = 1280;
  const ST = { x: 12, y: 8 }, BS = { x: 190, y: 14 }, HI = 1.55;
  const toS = (x, y, h) => ({ x: (x - AW / 2) * KH, z: -(y - AH / 2) * KH, y: Y0 + (h - H0) * KV });

  /* ---- 3D ---- */
  const hf = hfield(X, AW * KH, AH * KH, 136, 72, { side: "#7a5c3e" }); X.add(hf.g, 0, 0, 0); X.tag(hf.mesh, "Байр зүйн загвар (нуугдмал үнэн гадаргуу, босоо ×2)");
  const ts = totalStation(X); X.add(ts.g); X.add(ts.beam); X.tag(ts.g, "Электрон тахеометр зураглалын үндэслэлийн цэг S1 дээр");
  const pp = prismPole(X, 1.5), fig = figure(X, "#f97316"); X.add(pp.g); X.add(fig.g); X.tag(pp.g, "Ойлгуур вех (вехчин пикет дээр)");
  const bsM = mark(X, { k: "pillar", h: 0.2 }); X.add(bsM); X.label("S2 (арын)", bsM); const stM = mark(X, { k: "pillar", h: 0.1 }); X.add(stM);
  const MAXP = 700, flagG = new T.ConeGeometry(0.035, 0.16, 6); flagG.translate(0, 0.08, 0);
  const flags = new T.InstancedMesh(flagG, new T.MeshStandardMaterial({ roughness: 0.6 }), MAXP); flags.count = 0; flags.frustumCulled = false; X.add(flags); X.tag(flags, "Пикетийн туг (кодын өнгөөр)");
  const tinL = lines(X, 3 * MAXP + 30, "#1d4ed8", { op: 0.55 }), conL = lines(X, 24000, "#92400e"), idxL = lines(X, 8000, "#451a03"), idxL2 = lines(X, 8000, "#451a03"), brL = lines(X, 400, "#dc2626");
  [tinL, conL, idxL, idxL2, brL].forEach((l) => X.add(l.obj));
  const bd = board(X, 3.3, 2.1, { px: 820, y: 0.9 }); X.add(bd.g, 5.6, 0, -3.25, -0.3); X.tag(bd.g, "Профиль A–B: үнэн ба TIN-ээр загварчилсан");
  const ov = X.overlay({ title: "Зураглалын хуудас", w: 300, h: 214 });
  const lbl = X.label("", pp.g, { cls: "big" });
  const CODE = { rel: ["Рельеф", "#16a34a"], top: ["Орой/хонхор", "#7c3aed"], brk: ["Хугарал", "#dc2626"], obj: ["Объект", "#2563eb"] };
  const cTmp = new T.Color(), M4 = new T.Matrix4(); let beamT = 0;

  /* ---- төлөв ---- */
  let Q = [], qi = 0, picks = [], tin = null, cont = null, chk = null, rod = { x: ST.x + 15, y: ST.y + 10 }, mv = null, auto = false, hist = { 0: [], 1: [] };
  function terrain() {
    H0 = (TER[X.p.ter] || TER.hills).H0 - (X.p.ter === "gully" ? 8 : X.p.ter === "bench" ? 2 : 0);
    const cL = X.col("#6f8f45"), cH = X.col("#c2a878"), cR = X.col("#9d8670"), cU = X.col("#9ca3af");
    let mn = Infinity, mx = -Infinity; for (let x = 0; x <= AW; x += 10) for (let y = 0; y <= AH; y += 10) { const h = Htrue(x, y); mn = Math.min(mn, h); mx = Math.max(mx, h); }
    H0 = mn - 0.5;
    hf.set((sx, sz) => Y0 + (Htrue(sx / KH + AW / 2, -sz / KH + AH / 2) - H0) * KV,
      (sx, sz, y, sl, c) => { const x = sx / KH + AW / 2, yy = -sz / KH + AH / 2, h = Htrue(x, yy); c.copy(cL).lerp(cH, clamp((h - mn) / (mx - mn + 1e-6), 0, 1)); c.lerp(cR, clamp((sl - 0.5) / 1.2, 0, 0.8));
        if (X.p.ter === "urban") { if (Math.abs(yy - 60) < 6) c.copy(cU).multiplyScalar(0.8); for (const [bx, by] of [[45, 25], [45, 95], [150, 25], [150, 95]]) if (Math.abs(x - bx) < 18 && Math.abs(yy - by) < 12) c.copy(cU); } });
    const s = toS(ST.x, ST.y, Htrue(ST.x, ST.y)); ts.g.position.set(s.x, s.y, s.z); stM.position.set(s.x, s.y, s.z);
    const b = toS(BS.x, BS.y, Htrue(BS.x, BS.y)); bsM.position.set(b.x, b.y, b.z);
    let c = 0; if (X.p.brk) for (const l of brk()) for (let i = 0; i < l.length - 1; i++) { if (c >= brL.max) break; const a = toS(l[i][0], l[i][1], Htrue(...l[i])), b2 = toS(l[i + 1][0], l[i + 1][1], Htrue(...l[i + 1])); brL.P.set([a.x, a.y + 0.03, a.z, b2.x, b2.y + 0.03, b2.z], c * 6); c++; }
    brL.set(c);
  }
  function queue() {
    R = rng(seed + 17); const sp = +X.p.sp || 20, pat = X.p.pat || "grid", L = [];
    if (pat === "grid") { for (let y = sp / 2; y < AH; y += sp) for (let x = sp / 2; x < AW; x += sp) L.push({ x, y, c: "rel" }); }
    else if (pat === "rand") { const n = Math.round(AW * AH / (sp * sp)); for (let i = 0; i < n; i++) L.push({ x: R() * AW, y: R() * AH, c: "rel" }); }
    else { for (const [x, y] of charPts()) L.push({ x, y, c: "top" }); const s2 = sp * 1.6; for (let y = s2 / 2; y < AH; y += s2) for (let x = s2 / 2; x < AW; x += s2) L.push({ x: x + (R() - 0.5) * 6, y: y + (R() - 0.5) * 6, c: X.p.ter === "urban" ? "obj" : "rel" }); }
    if (X.p.brk) for (const l of brk()) { let acc = 0; for (let i = 0; i < l.length - 1; i++) { const [x0, y0] = l[i], [x1, y1] = l[i + 1], d = Math.hypot(x1 - x0, y1 - y0), st = Math.max(4, sp / 2); for (let s = acc; s < d; s += st) L.push({ x: lerp(x0, x1, s / d), y: lerp(y0, y1, s / d), c: "brk" }); acc = 0; } }
    // корнерууд
    for (const [x, y] of [[0, 0], [AW, 0], [0, AH], [AW, AH]]) L.push({ x, y, c: "rel" });
    Q = L.filter((p) => p.x >= 0 && p.x <= AW && p.y >= 0 && p.y <= AH).slice(0, MAXP); qi = 0;
  }
  const azm = (a, b) => n360(Math.atan2(b.x - a.x, b.y - a.y) * R2D);
  function measure(p) {
    const Ht = Htrue(p.x, p.y), Hs = Htrue(ST.x, ST.y), ht = +X.p.ht || 1.5, dx = p.x - ST.x, dy = p.y - ST.y, HD = Math.hypot(dx, dy), dh = Ht + ht - Hs - HI;
    const Z = 90 - Math.atan2(dh, HD) * R2D, SD = Math.hypot(HD, dh), beta = n360(azm(ST, p) - azm(ST, BS));
    const sA = 5 / 3600, Zm = Z + gss(R) * sA, SDm = SD + gss(R) * 0.005, bm = beta + gss(R) * sA;
    const a = n360(azm(ST, BS) + bm) * D2R, HDm = SDm * Math.sin(Zm * D2R), rodE = gss(R) * 0.01; // вехийн босоо биш байдал ~1 см
    const H = Hs + SDm * Math.cos(Zm * D2R) + HI - ht + gss(R) * 0.012;
    return { x: ST.x + HDm * Math.sin(a) + rodE, y: ST.y + HDm * Math.cos(a) + rodE, H, c: p.c, beta: bm, SD: SDm, Z: Zm };
  }
  function addPick(m) {
    picks.push(m); const i = picks.length - 1, s = toS(m.x, m.y, Htrue(m.x, m.y));
    M4.makeTranslation(s.x, s.y, s.z); flags.setMatrixAt(i, M4); flags.setColorAt(i, cTmp.copy(X.col(CODE[m.c][1]))); flags.count = picks.length; flags.instanceMatrix.needsUpdate = true; if (flags.instanceColor) flags.instanceColor.needsUpdate = true;
    if (picks.length <= 400) X.row([String(picks.length), CODE[m.c][0], dms(m.beta, 0), m.SD.toFixed(3), dms(m.Z, 0), (5000 + m.y).toFixed(3), (3000 + m.x).toFixed(3), m.H.toFixed(3)]);
  }
  function next(fast) {
    if (qi >= Q.length) { X.note("Хэв маягийн бүх пикетийг хэмжлээ — TIN байгуулна", true); auto = false; return false; }
    const p = Q[qi++]; if (fast) { rod = { x: p.x, y: p.y }; addPick(measure(p)); placeRod(); return true; }
    mv = { t: 0, a: { ...rod }, b: p }; return true;
  }
  function placeRod() {
    const s = toS(rod.x, rod.y, Htrue(rod.x, rod.y)); pp.g.position.set(s.x, s.y, s.z);
    const o = ts.g.position, dx = s.x - o.x, dz = s.z - o.z; ts.alid.rotation.y = Math.atan2(-dz, dx); pp.g.rotation.y = Math.atan2(dz, -dx);
    const l = Math.hypot(dx, dz) || 1; fig.g.position.set(s.x + dz / l * 0.25, s.y, s.z - dx / l * 0.25); fig.g.rotation.y = Math.atan2(dz, -dx);
  }
  function build() {
    if (picks.length < 4) { X.note("TIN-д ≥ 4 пикет хэрэгтэй", true); return; }
    const T0 = delaunay(picks.map((p) => [p.x, p.y]));
    tin = { T: T0, area: AW * AH }; let c = 0; const seen = new Set();
    for (const [a, b, d] of T0) for (const [u, v] of [[a, b], [b, d], [d, a]]) { const k = u < v ? u * 1e4 + v : v * 1e4 + u; if (seen.has(k) || c >= tinL.max) continue; seen.add(k);
      const A = picks[u], B = picks[v], sa = toS(A.x, A.y, A.H), sb = toS(B.x, B.y, B.H); tinL.P.set([sa.x, sa.y + 0.025, sa.z, sb.x, sb.y + 0.025, sb.z], c * 6); c++; }
    tinL.set(c); X.step(3); cont = null; conL.set(0); idxL.set(0); idxL2.set(0); drawMap(); drawProf();
    X.note(`TIN: ${T0.length} гурвалжин, ${picks.length} пикет`);
  }
  const ci = () => +X.p.ci || 1;
  function contours() {
    if (!tin) build(); if (!tin) return;
    const iv = ci(), segs = []; let c = 0, ci2 = 0;
    for (const [a, b, d] of tin.T) {
      const P3 = [picks[a], picks[b], picks[d]], hs = P3.map((p) => p.H), lo = Math.ceil(Math.min(...hs) / iv), hi = Math.floor(Math.max(...hs) / iv);
      for (let k = lo; k <= hi; k++) { const h = k * iv, cut = [];
        for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) { const h1 = hs[i], h2 = hs[j]; if ((h1 - h) * (h2 - h) < 0 || (h1 === h && h2 !== h)) { const t = (h - h1) / (h2 - h1); cut.push([lerp(P3[i].x, P3[j].x, t), lerp(P3[i].y, P3[j].y, t)]); } }
        if (cut.length === 2) { const isI = Math.abs(k % 5) === 0; segs.push([cut[0], cut[1], h, isI]);
          const sa = toS(cut[0][0], cut[0][1], h), sb = toS(cut[1][0], cut[1][1], h);
          if (isI && ci2 < idxL.max) { idxL.P.set([sa.x, sa.y + 0.04, sa.z, sb.x, sb.y + 0.04, sb.z], ci2 * 6); idxL2.P.set([sa.x, sa.y + 0.055, sa.z + 0.012, sb.x, sb.y + 0.055, sb.z + 0.012], ci2 * 6); ci2++; }
          else if (!isI && c < conL.max) { conL.P.set([sa.x, sa.y + 0.035, sa.z, sb.x, sb.y + 0.035, sb.z], c * 6); c++; } } }
    }
    conL.set(c); idxL.set(ci2); idxL2.set(ci2); cont = segs; X.step(3); drawMap();
  }
  function tinH(x, y) {
    for (const [a, b, d] of tin.T) { const A = picks[a], B = picks[b], C = picks[d], det = (B.y - C.y) * (A.x - C.x) + (C.x - B.x) * (A.y - C.y); if (!det) continue;
      const l1 = ((B.y - C.y) * (x - C.x) + (C.x - B.x) * (y - C.y)) / det, l2 = ((C.y - A.y) * (x - C.x) + (A.x - C.x) * (y - C.y)) / det, l3 = 1 - l1 - l2;
      if (l1 >= -1e-9 && l2 >= -1e-9 && l3 >= -1e-9) return l1 * A.H + l2 * B.H + l3 * C.H; }
    return null;
  }
  function slopeAt(x, y) { const e = 1, gx = (Htrue(x + e, y) - Htrue(x - e, y)) / (2 * e), gy = (Htrue(x, y + e) - Htrue(x, y - e)) / (2 * e); return Math.atan(Math.hypot(gx, gy)) * R2D; }
  function check() {
    if (!tin) { X.note("Эхлээд TIN байгуулна", true); return; }
    const r2 = rng(seed + 99); let s = 0, n = 0, mx = 0, mxp = null, sl = 0;
    for (let i = 0; i < 60; i++) { const x = 8 + r2() * (AW - 16), y = 8 + r2() * (AH - 16), h = tinH(x, y); if (h == null) continue; const e = h - Htrue(x, y) + gss(r2) * 0.01; s += e * e; n++; sl += slopeAt(x, y); if (Math.abs(e) > Math.abs(mx)) { mx = e; mxp = [x, y]; } }
    if (!n) return; const rmse = Math.sqrt(s / n), msl = sl / n, tol = ci() * (msl < 2 ? 1 / 4 : 1 / 3);
    chk = { rmse, n, mx, mxp, tol, msl };
    const ser = X.p.brk ? 1 : 0; hist[ser].push([picks.length, +rmse.toFixed(3)]); hist[ser].sort((a, b) => a[0] - b[0]); X.plotSet(ser, hist[ser]);
    X.chartCfg({ lines: [{ y: +(ci() / 4).toFixed(3), n: "Зөвш. h/4", c: "#dc2626" }, { y: +(ci() / 3).toFixed(3), n: "h/3", c: "#f59e0b" }] });
    X.step(5); drawMap(); drawProf();
    const rec = { 500: [0.25, 0.5], 1000: [0.5, 1], 2000: [1, 2], 5000: [2, 5] }[X.p.sc] || [0.5, 1], dens = picks.length / (AW * AH / 1e4);
    X.result(`${n} шалгах цэгээр өндрийн <b>RMSE<sub>H</sub> = ${nf(rmse, 3)} м</b>, хүлцэл ${msl < 2 ? "h/4" : "h/3"} = ${nf(tol, 3)} м (дундаж налуу ${nf(msl, 1)}°) → ${rmse <= tol ? "<b>шаардлага хангав ✓</b>" : "<b>хангахгүй ✗</b>"}. Хамгийн их алдаа ${sgn(mx, 2)} м (x ${nf(mxp[0], 0)}, y ${nf(mxp[1], 0)}). ` +
      `${picks.length} пикет (${nf(dens, 0)}/га), TIN ${tin.T.length} гурвалжин. 1:${X.p.sc}-д огтлолын өндөр ${rec[0]}–${rec[1]} м ${ci() >= rec[0] && ci() <= rec[1] ? "✓" : "— сонгосон " + ci() + " м тохирохгүй"}. ` +
      (!X.p.brk && (X.p.ter === "gully" || X.p.ter === "bench") ? "⚠️ Хугарлын шугамгүй үед гурвалжин гуу/мөрийн ирмэгийг огтолж горизонталь гөлгөрч, тэнд алдаа их — «Хугарлын шугам» асаана." : ""));
  }
  function drawMap() {
    const c = ov.ctx, W = ov.W, H = ov.H, k = Math.min((W - 20) / AW, (H - 44) / AH), ox = 10, oy = 8, mx = (x) => ox + x * k, my = (y) => oy + (AH - y) * k;
    c.fillStyle = "#fffdf5"; c.fillRect(0, 0, W, H); c.strokeStyle = "#94a3b8"; c.strokeRect(ox, oy, AW * k, AH * k);
    if (cont) for (const [a, b, h, isI] of cont) { c.strokeStyle = isI ? "#5b2a06" : "#b45309"; c.lineWidth = isI ? 1.6 : 0.7; c.beginPath(); c.moveTo(mx(a[0]), my(a[1])); c.lineTo(mx(b[0]), my(b[1])); c.stroke(); }
    else if (tin) { c.strokeStyle = "rgba(29,78,216,.35)"; c.lineWidth = 0.6; for (const [a, b, d] of tin.T) { c.beginPath(); c.moveTo(mx(picks[a].x), my(picks[a].y)); c.lineTo(mx(picks[b].x), my(picks[b].y)); c.lineTo(mx(picks[d].x), my(picks[d].y)); c.closePath(); c.stroke(); } }
    for (const p of picks) { c.fillStyle = CODE[p.c][1]; c.fillRect(mx(p.x) - 1.2, my(p.y) - 1.2, 2.4, 2.4); }
    if (chk?.mxp) { c.strokeStyle = "#dc2626"; c.lineWidth = 2; c.beginPath(); c.arc(mx(chk.mxp[0]), my(chk.mxp[1]), 6, 0, TAU); c.stroke(); }
    c.strokeStyle = "#0f172a"; c.lineWidth = 1.2; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(mx(10), my(AH / 2)); c.lineTo(mx(AW - 10), my(AH / 2)); c.stroke(); c.setLineDash([]);
    txt(c, "A", mx(10) - 2, my(AH / 2) - 8, { f: F(11, 800) }); txt(c, "B", mx(AW - 10) - 2, my(AH / 2) - 8, { f: F(11, 800) });
    const sc = +X.p.sc || 1000, cm = sc / 100, bar = 50; // 1 см хуудсанд = sc/100 м
    c.fillStyle = "#0f172a"; c.fillRect(ox, H - 22, bar * k, 4); c.fillStyle = "#fff"; c.fillRect(ox + bar * k / 2, H - 22, bar * k / 2, 4); c.strokeRect(ox, H - 22, bar * k, 4);
    txt(c, `0      ${bar} м   ·  1:${sc} (1 см = ${cm} м) · h = ${ci()} м · хуудас ${nf(AW / sc * 100, 0)}×${nf(AH / sc * 100, 0)} см`, ox, H - 9, { f: F(9.5, 700), c: "#334155" });
  }
  function drawProf() {
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); txt(c, "Профиль A–B: үнэн (саарал) ба TIN (цэнхэр)", 14, 24, { f: F(22, 800) });
      const tp = [], mp = []; for (let x = 10; x <= AW - 10; x += 2) { tp.push([x, Htrue(x, AH / 2)]); if (tin) { const h = tinH(x, AH / 2); if (h != null) mp.push([x, h]); } }
      gplot(c, 0, 40, W, H - 40, [{ pts: tp, c: "#94a3b8", w: 4 }, { pts: mp, c: "#2563eb", w: 2.5 }], { xr: [0, AW], xl: "зай, м", yl: "H, м", fs: 16 });
    });
  }
  const PAT = { grid: "Тор (grid)", manual: "Онцлог цэг (гараар)", rand: "Санамсаргүй" };
  const I = {
    title: "Байр зүйн тахеометрийн зураглал: пикет цэг, TIN гадарга, горизонталь татах, нарийвчлалын үнэлгээ",
    goal: "Зураглалын үндэслэлийн цэгээс тахеометрээр (туйлын арга) байр зүйн <b>пикет цэгүүд</b>-ийг кодтойгоор авч, координат–өндрийг тооцоолон <b>TIN (гурвалжны сүлжээ)</b> байгуулж, сонгосон масштаб, огтлолын өндрөөр <b>горизонталь</b> татах; пикетийн нягт, огцом хугарлын шугам (breakline)-ын нөлөөг шалгах цэгүүдийн дундаж квадрат алдаагаар үнэлэх.",
    kit: ["Электрон тахеометр, ойлгуур вехтэй", "Зураглалын үндэслэлийн 2 цэг", "Контроллер (код: зам, барилга, гуу, шон)", "CAD/зураглалын программ", "Шалгах хэмжилтийн GNSS"],
    theory: "<p><b>Туйлын арга:</b> X<sub>P</sub> = X<sub>S</sub> + HD·cos(α₀ + β), Y<sub>P</sub> = Y<sub>S</sub> + HD·sin(α₀ + β), H<sub>P</sub> = H<sub>S</sub> + SD·cos Z + i − v (i — багажийн, v — ойлгуурын өндөр).</p>" +
      "<p><b>TIN</b> — Делонейн гурвалжинжуулалт (тойрсон тойрогт өөр цэг орохгүй). Горизонтальийг ирмэг дээр шугаман интерполяцаар: t = (H<sub>c</sub> − H₁)/(H₂ − H₁). <b>Хугарлын шугам</b> (гуу, мөрийн ирмэг, замын хашлага)-аар гурвалжны ирмэг гарахаас сэргийлнэ.</p>" +
      "<p><b>Огтлолын өндөр:</b> 1:500 → 0.25–0.5 м, 1:1000 → 0.5–1 м, 1:2000 → 1–2 м, 1:5000 → 2–5 м. Пикетийн алхам ≈ 15 м (1:500), 20–30 м (1:1000), 40–50 м (1:2000) + налуугийн бүх хугарал.</p>" +
      "<p><b>Нарийвчлал:</b> хэвтээ 0.5 мм зургийн масштабаар (тод контур 0.2–0.3 мм); рельеф RMSE<sub>H</sub> ≤ h/4 (налуу &lt; 2°), h/3 (6° хүртэл). Налуу i = h/d; TIN призмийн эзлэхүүн V = A·(h₁ + h₂ + h₃)/3.</p>",
    safety: "Замын зорчих хэсэгт вехтэй зогсохдоо хөдөлгөөн ажиглагч гаргах; эгц хажуу, гуу жалганы ирмэгт болгоомжлох; цахилгааны шугамын доор вехийг өргөхгүй.",
    steps: ["Станцад багажийг тавьж арын цэгт чиглүүлэн шалгана", "Масштаб, огтлолын өндрийг сонгоно", "Вехийг рельефийн онцлог цэг (оройн шугам, хонхор, налуугийн хугарал), нөхцөл байдлын объектод тавьж хэмжинэ", "TIN байгуулж горизонталь татна", "Хугарлын шугам нэмж гуу, далангийн дүрслэлийг засна", "Шалгах цэгүүдээр өндрийн RMSE-г үнэлнэ"],
    params: [
      { k: "ter", n: "Газрын төрөл", opts: Object.entries(TER).map(([k, v]) => [k, v.n]), v: "gully" },
      { k: "sc", n: "Масштаб", opts: [["500", "1:500"], ["1000", "1:1000"], ["2000", "1:2000"], ["5000", "1:5000"]], v: "1000" },
      { k: "ci", n: "Огтлолын өндөр h", opts: [["0.25", "0.25 м"], ["0.5", "0.5 м"], ["1", "1 м"], ["2", "2 м"], ["5", "5 м"]], v: "1" },
      { k: "pat", n: "Пикетийн хэв маяг", opts: Object.entries(PAT), v: "grid" },
      { k: "sp", n: "Пикетийн алхам", u: "м", min: 5, max: 60, step: 1, v: 20 },
      { k: "brk", n: "Хугарлын шугам (breakline)", bool: true, v: false },
      { k: "ht", n: "Ойлгуурын өндөр v", u: "м", min: 1.3, max: 2.5, step: 0.05, v: 1.5 },
    ],
    actions: [{ k: "one", n: "Пикет хэмжих", pri: true, icon: "plus" }, { k: "auto", n: "Автомат зураглал (хэв маяг)", icon: "play" }, { k: "tin", n: "TIN байгуулах", icon: "board" }, { k: "con", n: "Горизонталь татах", icon: "zap" }, { k: "chk", n: "Шалгах цэг (RMSE)", icon: "check" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Пикетийн тоо", y: "Өндрийн RMSE, м", type: "both", series: [{ n: "Хугарлын шугамгүй", c: "#e11d48" }, { n: "Хугарлын шугамтай", c: "#16a34a" }], lines: [{ y: 0.25, n: "Зөвш. h/4", c: "#dc2626" }] },
    cols: ["№", "Код", "β", "SD, м", "Z", "X", "Y", "H"],
    view: { pos: [0.2, 9.2, 12.4], target: [0, 0.8, 0.1] },
    reset() {
      picks = []; tin = null; cont = null; chk = null; mv = null; auto = false; flags.count = 0; [tinL, conL, idxL, idxL2].forEach((l) => l.set(0));
      terrain(); queue(); rod = { x: ST.x + 15, y: ST.y + 10 }; placeRod(); X.clearRows(); X.result(null); drawMap(); drawProf(); X.step(0); X.act("auto", { on: false });
      X.chartCfg({ lines: [{ y: +(ci() / 4).toFixed(3), n: "Зөвш. h/4", c: "#dc2626" }, { y: +(ci() / 3).toFixed(3), n: "h/3", c: "#f59e0b" }] });
    },
    onParam(k) {
      if (k === "ter") { hist = { 0: [], 1: [] }; X.plotClear(); I.reset(); }
      else if (k === "brk") { terrain(); queue(); picks = []; flags.count = 0; tin = null; cont = null; [tinL, conL, idxL, idxL2].forEach((l) => l.set(0)); X.clearRows(); drawMap(); drawProf(); if (X.p.brk) X.step(4); X.note("Хэмжилтийг шинэчилж эхлүүлнэ (шинэ хэв маяг)"); }
      else if (k === "pat" || k === "sp") { queue(); picks = []; flags.count = 0; tin = null; cont = null; [tinL, conL, idxL, idxL2].forEach((l) => l.set(0)); X.clearRows(); drawMap(); }
      else if (k === "ci" || k === "sc") { X.step(1); if (cont) contours(); drawMap(); X.chartCfg({ lines: [{ y: +(ci() / 4).toFixed(3), n: "Зөвш. h/4", c: "#dc2626" }, { y: +(ci() / 3).toFixed(3), n: "h/3", c: "#f59e0b" }] }); }
    },
    onAction(k) {
      if (k === "one") { if (!mv) next(false); X.step(2); }
      else if (k === "auto") { auto = !auto; X.act("auto", { on: auto }); X.step(2); }
      else if (k === "tin") build(); else if (k === "con") contours(); else if (k === "chk") check();
      else if (k === "rec") { if (!chk) { X.note("Эхлээд шалгах цэгээр RMSE-г тооцно", true); return; } X.row(["Σ", X.p.brk ? "хугарал+" : "хугаралгүй", `${picks.length} пикет`, `h=${ci()} м`, `RMSE ${nf(chk.rmse, 3)}`, `tol ${nf(chk.tol, 3)}`, `1:${X.p.sc}`, chk.rmse <= chk.tol ? "✓" : "✗"]); }
    },
    tick(dt, t) {
      if (auto && !mv) { for (let i = 0; i < 3 && auto; i++) if (!next(true)) break; if (qi >= Q.length) { auto = false; X.act("auto", { on: false }); X.note(`${picks.length} пикет хэмжлээ — TIN байгуулна`); drawMap(); } }
      if (mv) { mv.t = Math.min(1, mv.t + dt * 1.8); const u = ease(mv.t); rod = { x: lerp(mv.a.x, mv.b.x, u), y: lerp(mv.a.y, mv.b.y, u) }; placeRod();
        fig.legL.rotation.z = Math.sin(mv.t * 25) * 0.35; fig.legR.rotation.z = -fig.legL.rotation.z;
        if (mv.t >= 1) { addPick(measure(mv.b)); mv = null; drawMap(); const o = ts.g.position, s = pp.g.position; seg(ts.beam, o.x, o.y + ts.hi - 0.08, o.z, s.x, s.y + 1.5, s.z); ts.beam.visible = true; beamT = 0.5; } }
      if (beamT > 0 && (beamT -= dt) <= 0) ts.beam.visible = false;
      setL(lbl, `${picks.length} пикет · налуу ${nf(slopeAt(rod.x, rod.y), 1)}°`);
    },
    read() {
      return [["Пикет", String(picks.length)], ["Нягт", nf(picks.length / (AW * AH / 1e4), 0), "/га"], ["TIN гурвалжин", tin ? String(tin.T.length) : "—"], ["Огтлолын өндөр", String(ci()), "м"],
        ["RMSE_H / хүлцэл", chk ? `${nf(chk.rmse, 3)} / ${nf(chk.tol, 3)}` : "—", "м"], ["Хамгийн их алдаа", chk ? `${sgn(chk.mx, 2)} м (${nf(chk.mxp[0], 0)}; ${nf(chk.mxp[1], 0)})` : "—"], ["Хуудасны хэмжээ", `${nf(AW / X.p.sc * 100, 1)}×${nf(AH / X.p.sc * 100, 1)}`, "см"], ["Налуу (вехэнд)", nf(slopeAt(rod.x, rod.y), 1), "°"]];
    },
    busy: () => !!mv || auto,
    snap: () => ({ seed, picks: picks.map((p) => [+p.x.toFixed(2), +p.y.toFixed(2), +p.H.toFixed(3), p.c]), qi, hist }),
    load(s) {
      if (!s) return; seed = +s.seed || seed; terrain(); queue(); picks = []; flags.count = 0; X.clearRows();
      (s.picks || []).forEach(([x, y, H, c]) => addPick({ x: +x, y: +y, H: +H, c: CODE[c] ? c : "rel", beta: 0, SD: 0, Z: 90 })); qi = +s.qi || picks.length;
      if (s.hist) { hist = s.hist; X.plotSet(0, hist[0] || []); X.plotSet(1, hist[1] || []); } drawMap();
    },
  };
  shadow(ts.g); shadow(fig.g); shadow(pp.g);
  return I;
};

/* ======================= msv.ugsurv — далд уурхайн чиг баримжаа, дүүжин полигон, сүлбээ ======================= */
MS.ugsurv = (X) => {
  const ALPHA = 1.15e-5, ES = 2.0e11, GST = 78500, TA = 3.9e-6, PT = 98.1, T0 = 20; // ган тууз: α, E (Па), γ (Н/м³), огтлол A (м²), ачаа P (Н, 10 кг), t₀
  const PHI = 47.92, DLAM = 1.87, GAMM = DLAM * Math.sin(PHI * D2R); // φ, Δλ (°) → меридианы нийлэлт γ = Δλ·sin φ
  const N0 = 5000, E0 = 8000, TOLQ = 0.4, TOLH = 0.2, MGY = 15, MDL = 6, MGAM = 2.5, MDIR = 3, MLEN = 0.0005, DSH = 180, DTRUE = 0.6847;
  const AIR = { calm: ["тайван (< 1 м/с)", 0.3], mid: ["дунд (2–4 м/с)", 1.2], strong: ["хүчтэй (> 6 м/с)", 3.0] };
  const METH = { w2: "Хоёр шовгор (нэг босоо ам)", sh2: "Хоёр босоо амаар", gyro: "Гиротеодолит (+1 шовгор)" };
  const XS1 = -5.6, XS2 = 5.6, YT = 5.2, YF = 0.35, YP = 0.62, YR = 1.0; // босоо амны x, гадарга, далд түвшний шал, полигоны цэг, дээвэр
  let seed = seed0(), R = rng(seed), Z = null, rt = null;

  /* ---- 3D: зүсэлттэй уурхай ---- */
  const floor = X.box(15.6, YF, 6.6, "#4a3f35", { r: 0.95 }); X.add(floor, 0, 0, 0); X.tag(floor, "Далд түвшний ул чулуулаг (зүсэлт)");
  { let y = YF; for (const [c, h] of [["#6b5a48", 1.1], ["#8a7358", 1.3], ["#5f5446", 1.0], ["#9a8462", YT - YF - 3.4]]) { X.add(X.box(15.6, h, 0.25, c, { r: 0.95 }), 0, y, -3.2); X.add(X.box(0.25, h, 6.4, c, { r: 0.95 }), -7.85, y, 0); y += h; } }
  const shp = new T.Shape(); shp.moveTo(-7.8, -3.3); shp.lineTo(7.8, -3.3); shp.lineTo(7.8, 3.3); shp.lineTo(-7.8, 3.3); shp.closePath();
  for (const x of [XS1, XS2]) { const h = new T.Path(); h.absarc(x, 0, 0.5, 0, TAU, true); shp.holes.push(h); }
  const sgeo = new T.ExtrudeGeometry(shp, { depth: 0.28, bevelEnabled: false, curveSegments: 28 }); sgeo.rotateX(-Math.PI / 2);
  const surf = new T.Mesh(sgeo, [X.mat("#7c8f4e", { r: 0.92 }), X.mat("#6b5236", { r: 0.95 })]); X.add(surf, 0, YT, 0); X.tag(surf, "Гадарга (босоо ам, копёр)");
  const SH = YT - YF + 0.28, shG = new T.CylinderGeometry(0.5, 0.5, SH, 30, 1, true, Math.PI / 2, Math.PI); shG.translate(0, SH / 2, 0);
  [XS1, XS2].forEach((x, i) => { const m = new T.Mesh(shG, X.mat("#a8a29e", { r: 0.85, side: 2 })); X.add(m, x, YF, 0); X.tag(m, `Босоо ам №${i + 1} (бетон хашлага, урд тал зүсэгдсэн)`); for (let y = YF + 0.6; y < YT; y += 0.9) { const rg = new T.Mesh(new T.TorusGeometry(0.5, 0.018, 6, 30, Math.PI), X.mat("#78716c", { m: 0.4 })); rg.rotation.x = Math.PI / 2; rg.rotation.z = Math.PI; X.add(rg, x, y, 0); } });
  // копёр (шовгор буулгах тавцантай)
  const hfr = new T.Group(); X.add(hfr, XS1, YT + 0.28, 0); X.tag(hfr, "Копёр, шкив; шовгор буулгах лебёдка");
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) hfr.add(seg(rod(X, 0.035, "#b91c1c", { m: 0.5, r: 0.4 }), sx * 0.55, 0, sz * 0.5, sx * 0.28, 2.1, sz * 0.28));
  for (const sz of [-1, 1]) { hfr.add(seg(rod(X, 0.032, "#b91c1c", { m: 0.5 }), -0.28, 2.1, sz * 0.28, -1.55, 0, sz * 0.5)); for (const y of [0.7, 1.4]) hfr.add(seg(rod(X, 0.018, "#991b1b", { m: 0.5 }), -0.48 + y * 0.1, y, sz * 0.45, 0.48 - y * 0.1, y, sz * 0.45)); }
  { const pl = X.box(0.75, 0.06, 0.75, "#7f1d1d", { m: 0.4 }); pl.position.y = 2.1; hfr.add(pl); for (const z of [-0.14, 0.14]) { const sv = new T.Mesh(new T.TorusGeometry(0.24, 0.03, 8, 28), X.mat("#374151", { m: 0.6, r: 0.35 })); sv.position.set(0, 2.42, z); hfr.add(sv); } }
  const winch = X.rbox(0.5, 0.3, 0.4, 0.05, "#1d4ed8", { r: 0.5 }); X.add(winch, XS1 + 1.15, YT + 0.28, 1.2); X.tag(winch, "Шовгорын лебёдка (Ø0.8–1 мм утас)");
  const beamTop = X.box(1.05, 0.05, 0.1, "#334155", { m: 0.5 }); X.add(beamTop, XS1, YT + 0.36, 0);
  // шовгорууд, ачаа, тосон сав
  const wA = rod(X, 0.007, "#e5e7eb", { m: 0.8, r: 0.3 }), wB = rod(X, 0.007, "#e5e7eb", { m: 0.8, r: 0.3 }); X.add(wA); X.add(wB);
  const bobA = X.cyl(0.035, 0.035, 0.1, "#475569", { m: 0.7 }), bobB = X.cyl(0.035, 0.035, 0.1, "#475569", { m: 0.7 }); X.add(bobA); X.add(bobB);
  const bucks = [0, 1].map(() => { const g = new T.Group(); g.add(X.cyl(0.08, 0.075, 0.16, "#1e3a8a", { r: 0.4, open: true, side: 2 })); const oil = X.cyl(0.076, 0.076, 0.004, "#a16207", { r: 0.15 }); oil.position.y = 0.12; g.add(oil); X.add(g); X.tag(g, "Тосон саармагжуулагч сав (хэлбэлзэл унтраана)"); return g; });
  X.tag(wA, "Шовгор A"); X.tag(wB, "Шовгор B");
  const scl = [0, 1].map(() => { const s = X.box(0.2, 0.012, 0.03, "#fef3c7"); X.add(s); return s; });
  // теодолит C (шовгортой бараг нэг шугамд) ба гиротеодолит
  const ts = totalStation(X); ts.g.scale.setScalar(0.5); X.add(ts.g); X.tag(ts.g, "Уурхайн теодолит/тахеометр C (холбох гурвалжны орой)");
  const gyT = totalStation(X); gyT.g.scale.setScalar(0.5); X.add(gyT.g, XS1 + 1.35, YF, 0.95); X.tag(gyT.g, "Гиротеодолит (Gyromat, 15–20″)");
  const gyU = X.cyl(0.075, 0.075, 0.26, "#f59e0b", { r: 0.4, m: 0.2 }); gyU.position.y = 0.42; gyT.alid.add(gyU);
  const gyC = X.cyl(0.04, 0.075, 0.07, "#1f2937"); gyC.position.y = 0.68; gyT.alid.add(gyC);
  const beam = beamMesh(X, 0.01, "#ff3b3b", 0.8); beam.visible = false; X.add(beam);
  // малталт (InstancedMesh: шал + нуман хашлага), дээврийн цэг (шовгор)
  const MAXL = 42, M4 = new T.Matrix4(), Q4 = new T.Quaternion(), V3 = new T.Vector3(), S3 = new T.Vector3();
  const flG = new T.BoxGeometry(1, 0.035, 0.52), arG = new T.CylinderGeometry(0.34, 0.34, 1, 18, 1, true, 0, Math.PI); arG.rotateZ(Math.PI / 2);
  const drF = new T.InstancedMesh(flG, own(X, "#5b5046", { r: 0.95 }), MAXL), drA = new T.InstancedMesh(arG, own(X, "#cbd5e1", { r: 0.7, op: 0.22, side: 1 }), MAXL);
  [drF, drA].forEach((m) => { m.count = 0; m.frustumCulled = false; X.add(m); }); X.tag(drF, "Далд малталт (хэвтээ гарц)");
  const bobG = new T.ConeGeometry(0.035, 0.08, 8); bobG.rotateX(Math.PI);
  const stB = new T.InstancedMesh(bobG, own(X, "#facc15", { e: "#f59e0b", ei: 0.5, m: 0.3 }), MAXL); stB.count = 0; stB.frustumCulled = false; X.add(stB); X.tag(stB, "Дээврийн цэг (спад) ба шовгор");
  const thr = lines(X, MAXL, "#e2e8f0", { op: 0.8 }); X.add(thr.obj);
  const tr1 = lines(X, MAXL, "#22d3ee"), tr2 = lines(X, MAXL, "#f472b6"), gap = lines(X, 2, "#ff2d2d"); [tr1, tr2, gap].forEach((l) => X.add(l.obj));
  const faces = [0, 1].map((i) => { const f = X.box(0.08, 0.5, 0.5, i ? "#9d174d" : "#0e7490", { r: 0.6 }); X.add(f); X.tag(f, `Мөргөц ${i ? "II (2-р амнаас)" : "I (1-р амнаас)"}`); return f; });
  const lblQ = X.label("", [0, 1.3, 0], { cls: "big" }), lblS1 = X.label("Босоо ам №1", [XS1, YT + 2.9, 0]); X.label("Босоо ам №2", [XS2, YT + 0.9, 0]);
  // мэдээллийн самбар (зүсэлтийн хананд)
  const frame = X.rbox(4.6, 2.7, 0.06, 0.04, "#334155", { r: 0.5 }); X.add(frame, 0.9, 1.55, -3.06);
  const scr = X.screen(4.4, 2.5, { px: 1024, bg: "#ffffff" }); X.add(scr.mesh, 0.9, 2.9, -3.02); X.tag(scr.mesh, "Холбох гурвалжин, шовгорын хэлбэлзэл, гиро ажиглалт");
  shadow(hfr); shadow(ts.g); shadow(gyT.g);

  /* ---- төлөв ---- */
  let low = 0, lowT = -1, osc = { on: false, t: 0, A0: 5, ph: [0.3, 2.1], prev: [0, 0], d: [0, 0] }, tp = [], eq = [null, null], hist = [];
  let tri = null, gyDone = false, gyT0 = -1, trav = { on: false, j: 0, acc: 0 }, holed = false, tapeR = null, cp = [null, null], hst = [];
  function resample() {
    R = rng(seed); const g = () => gss(R), arr = () => Array.from({ length: MAXL }, g);
    Z = { tri: [g(), g()], conn: [g(), g()], e: [g(), g(), g(), g()], snap: [g(), g(), g(), g()], b: [arr(), arr()], gy: [arr(), arr()], ds: [arr(), arr()], dh: [arr(), arr()], dep: [g(), g()], gyo: g(), gyo2: g(), dl: [g(), g()], tape: g(), u: R(), rd: arr() };
  }
  function route() {
    const n = X.p.n | 0, s = +X.p.s, P = [{ N: N0, E: E0 }], th = [];
    for (let j = 0; j < n; j++) { const t = 90 + 14 * Math.sin(TAU * (j + 0.5) / n) + 4 * Math.sin(3 * TAU * (j + 0.5) / n + 0.7); th.push(t); const p = P[j]; P.push({ N: p.N + s * Math.cos(t * D2R), E: p.E + s * Math.sin(t * D2R) }); }
    const n1 = Math.ceil(n / 2), K = 10 / (P[n].E - E0);
    rt = { n, s, P, th, n1, n2: n - n1, K, map: (N, E) => ({ x: -5 + (E - E0) * K, z: -(N - N0) * K }) };
  }
  const airE = () => (AIR[X.p.air] || AIR.calm)[1] * Math.sqrt(X.p.dep / 450); // шовгорын системат хазайлт e, мм
  const mRead = () => tp.length >= 2 ? 0.35 / Math.sqrt(tp.length - 1) : 2.5; // тэнцвэрийн байрлалын уншилтын алдаа, мм
  const eEff = () => Math.hypot(airE(), mRead());
  const Tp = () => TAU * Math.sqrt(X.p.dep / 9.81); // шовгорын хэлбэлзлийн үе, с
  function tri0() { // Вейсбахын холбох гурвалжны үнэн геометр: C — багаж, A — ойрын, B — холын шовгор
    const a = +X.p.a, c = +X.p.c, gm = X.p.gam * D2R, be = Math.asin(clamp(a * Math.sin(gm) / c, -1, 1)), al = Math.PI - gm - be;
    return { a, c, gm, be, al, b: c * Math.sin(al) / Math.sin(gm) };
  }
  function mTri() { const t = tri0(); return Math.hypot(t.a / t.c * Math.cos(t.gm) / Math.cos(t.be) * MGAM, RHO * Math.tan(t.be) * Math.hypot(MLEN / t.a, MLEN / t.c), MDIR); }
  function budget() { // чиг баримжааны алдааны бүрдэл, ″
    const m = X.p.meth, mt = mTri();
    if (m === "gyro") return { tri: 0, wire: 0, a0: Math.hypot(MGY, MDL) };
    if (m === "sh2") { const w = RHO * Math.SQRT2 * eEff() * 1e-3 / DSH; return { tri: MDIR, wire: w, a0: Math.hypot(w, X.p.mb * Math.SQRT2, MDIR) }; }
    const w = RHO * Math.SQRT2 * eEff() * 1e-3 / X.p.c; return { tri: Math.SQRT2 * mt, wire: w, a0: Math.hypot(Math.SQRT2 * mt, w) };
  }
  function wirePos(k) { if (k < 2 && eq[k] != null) return eq[k]; return Z.e[k] * airE() + Z.snap[k] * mRead(); } // ашигласан тэнцвэрийн байрлал (мм; 0 = жинхэнэ босоо)
  function gyroCalc() {
    const A = rt.th[0] + GAMM, Db = DTRUE + MDL * Z.dl[0] / 3600, Da = DTRUE + (2 + MDL * Z.dl[1]) / 3600, Dm = (Db + Da) / 2;
    const Nr = A - DTRUE + MGY * Z.gyo / 3600, amp = 1.6 + 0.5 * Z.u, q = 0.97, u = [Nr + amp, Nr - amp * q, Nr + amp * q * q], Ns = (u[0] + 2 * u[1] + u[2]) / 4;
    const Am = Ns + Dm, al = Am - GAMM; return { u, Ns, Db, Da, Dm, A: Am, al, err: (al - rt.th[0]) * 3600, amp };
  }
  function dA0(side) { // бодит чиг баримжааны алдаа δα₀, ″
    const m = X.p.meth;
    if (m === "gyro") return side ? Math.hypot(MGY, MDL) * Z.gyo2 : gyroCalc().err;
    const dw = RHO * (wirePos(2 * side + 1) - wirePos(2 * side)) * 1e-3 / (m === "sh2" ? DSH : +X.p.c);
    return m === "sh2" ? dw + X.p.mb * Math.SQRT2 * Z.conn[side] + MDIR * Z.tri[side] : dw + Math.SQRT2 * mTri() * Z.tri[side];
  }
  const kk = () => +X.p.gk || 0, blk = (l, k) => k > 0 ? Math.floor(l / k) * k : 0;
  function pred(nn, k, ma0, mb) { // дүүжин полигоны цэг бүрийн хөндлөн алдаа M_q (м)
    const s = rt.s, mg = Math.hypot(MGY, MDL), out = [0];
    for (let m = 1; m <= nn; m++) {
      let v = 0, c0 = 0; const cr = {};
      for (let l = 0; l < m; l++) { const b = blk(l, k); if (b === 0) c0 += s; else cr[b] = (cr[b] || 0) + s; }
      v += (c0 * ma0) ** 2; for (const q in cr) v += (cr[q] * mg) ** 2;
      for (let i = 1; i < m; i++) { let ci = 0; for (let l = i; l < m; l++) if (blk(l, k) < i) ci += s; v += (ci * mb) ** 2; }
      out.push(Math.sqrt(v) / RHO);
    }
    return out;
  }
  function side(si) { // si=0: 1-р амнаас, si=1: 2-р амнаас (буцаж) → цэгүүдийн тооцоолсон ба үнэн координат
    const n = rt.n, nn = si ? rt.n2 : rt.n1, s = rt.s, k = kk(), a0 = dA0(si), mb = +X.p.mb, mg = Math.hypot(MGY, MDL);
    const ms = 0.002 + 2e-6 * s, mdep = 0.004 + X.p.dep * 2e-5, mh = 0.0015 + s * 5 / RHO;
    const st = si ? rt.P[n] : rt.P[0], out = [{ N: st.N, E: st.E, tN: st.N, tE: st.E, h: mdep * Z.dep[si], al: null, be: null, gy: false }];
    let N = st.N, E = st.E, h = out[0].h;
    for (let l = 0; l < nn; l++) {
      const b = blk(l, k), ti = si ? n - 1 - l : l, th = rt.th[ti] + (si ? 180 : 0);
      let e = b === 0 ? a0 : mg * Z.gy[si][b]; for (let i = b + 1; i <= l; i++) e += mb * Z.b[si][i];
      const al = n360(th + e / 3600), sm = s + ms * Z.ds[si][l]; N += sm * Math.cos(al * D2R); E += sm * Math.sin(al * D2R); h += mh * Z.dh[si][l];
      const tp2 = rt.P[si ? n - 1 - l : l + 1], prevTh = l ? rt.th[si ? n - l : l - 1] + (si ? 180 : 0) : null;
      out.push({ N, E, tN: tp2.N, tE: tp2.E, h, al, s: sm, gy: b === l && b > 0, be: prevTh == null ? null : n360(180 + (th - prevTh) + mb * Z.b[si][l] / 3600) });
    }
    return out;
  }
  function tape() { const H = +X.p.dep, t = 12.5, dLt = ALPHA * H * (t - T0), dLp = PT * H / (ES * TA), dLw = GST * H * H / (2 * ES), L = H - dLt - dLp - dLw + 0.002 * Z.tape; return { L, dLt, dLp, dLw, H: L + dLt + dLp + dLw, t, err: (L + dLt + dLp + dLw - H) }; }
  const oriented = () => X.p.meth === "gyro" ? gyDone : !!tri;
  function preds() { const b = budget(), k = kk(); return { b, P0: pred(rt.n1, 0, b.a0, +X.p.mb), PG: pred(rt.n1, k || 10, b.a0, +X.p.mb), PC: pred(rt.n1, k, b.a0, +X.p.mb), P2: pred(rt.n2, k, b.a0, +X.p.mb) }; }
  function holeM() { const p = preds(), M = Math.hypot(p.PC[rt.n1], p.P2[rt.n2]), mh = Math.hypot(0.004 + X.p.dep * 2e-5, (0.0015 + rt.s * 5 / RHO) * Math.sqrt(rt.n1)) * Math.SQRT2; return { M, Mh: mh, p }; }
  function miss() { // сүлбээний бодит зөрүү Q цэг дээр: хөндлөн, дагуу, өндөр (м)
    const a = cp[0][rt.n1], b = cp[1][rt.n2], dN = a.N - b.N, dE = a.E - b.E, th = rt.th[rt.n1 - 1] * D2R;
    return { q: -dN * Math.sin(th) + dE * Math.cos(th), l: dN * Math.cos(th) + dE * Math.sin(th), h: a.h - b.h, dN, dE };
  }

  /* ---- 3D байрлал ---- */
  let ex = 100;
  function exag() { const { M } = holeM(); ex = clamp(0.5 / (rt.K * Math.max(2 * M, 0.05)), 20, 4000); }
  const wx = () => { const cs = 0.11 * X.p.c; return [XS1 - cs / 2, XS1 + cs / 2]; };
  function place() {
    const [xa, xb] = wx(), as = 0.11 * X.p.a, xc = xa - as, zc = Math.max(0.05, as * Math.tan(Math.min(X.p.gam * 4, 20) * D2R));
    ts.g.position.set(xc, YF, zc); ts.alid.rotation.y = Math.atan2(zc, xa - xc);
    bucks[0].position.set(xa, YF, 0); bucks[1].position.set(xb, YF, 0); scl[0].position.set(xa, YF + 0.17, 0.05); scl[1].position.set(xb, YF + 0.17, 0.05);
    wires();
  }
  function wires() {
    const [xa, xb] = wx(), yb = lerp(YT + 0.3, YF + 0.06, ease(low)), f = 0.02;
    const da = low >= 1 ? osc.d[0] * f : 0, db = low >= 1 ? osc.d[1] * f : 0;
    seg(wA, xa, YT + 0.36, 0, xa + da, yb + 0.1, 0); seg(wB, xb, YT + 0.36, 0, xb + db, yb + 0.1, 0); bobA.position.set(xa + da, yb, 0); bobB.position.set(xb + db, yb, 0);
  }
  function buildRoute() {
    const n = rt.n; drF.count = drA.count = n; stB.count = n + 1;
    for (let l = 0; l < n; l++) {
      const a = rt.map(rt.P[l].N, rt.P[l].E), b = rt.map(rt.P[l + 1].N, rt.P[l + 1].E), dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz);
      Q4.setFromAxisAngle(UP, -Math.atan2(dz, dx)); V3.set((a.x + b.x) / 2, YF + 0.02, (a.z + b.z) / 2); S3.set(L + 0.02, 1, 1); M4.compose(V3, Q4, S3); drF.setMatrixAt(l, M4);
      V3.y = YF + 0.04; M4.compose(V3, Q4, S3); drA.setMatrixAt(l, M4);
    }
    for (let j = 0; j <= n; j++) { const p = rt.map(rt.P[j].N, rt.P[j].E); Q4.identity(); V3.set(p.x, YP + 0.08, p.z); S3.set(1, 1, 1); M4.compose(V3, Q4, S3); stB.setMatrixAt(j, M4); const k = j * 6; thr.P.set([p.x, YR - 0.02, p.z, p.x, YP + 0.12, p.z], k); }
    thr.set(n + 1); [drF, drA, stB].forEach((m) => (m.instanceMatrix.needsUpdate = true));
    const q = rt.map(rt.P[rt.n1].N, rt.P[rt.n1].E); lblQ.el.style.display = ""; lblQ.pos = [q.x, 1.35, q.z];
  }
  function drawTrav() {
    exag(); const sc = rt.K * ex;
    for (const [si, L] of [[0, tr1], [1, tr2]]) {
      const c = cp[si], m = si ? Math.min(trav.j, rt.n2) : Math.min(trav.j, rt.n1); faces[si].visible = !!c; if (!c) { L.set(0); continue; }
      for (let l = 0; l < m; l++) { const a = c[l], b = c[l + 1], pa = rt.map(a.tN, a.tE), pb = rt.map(b.tN, b.tE), k = l * 6;
        L.P.set([pa.x + (a.E - a.tE) * sc, YP, pa.z - (a.N - a.tN) * sc, pb.x + (b.E - b.tE) * sc, YP, pb.z - (b.N - b.tN) * sc], k); }
      L.set(m);
      const e = c[m], pe = rt.map(e.tN, e.tE), dx = rt.map(c[Math.max(0, m - 1)].tN, c[Math.max(0, m - 1)].tE);
      faces[si].position.set(pe.x + (e.E - e.tE) * sc + (si ? 0.05 : -0.05), YF, pe.z - (e.N - e.tN) * sc); faces[si].rotation.y = -Math.atan2(pe.z - dx.z, pe.x - dx.x) || 0;
    }
    if (holed) { const a = cp[0][rt.n1], b = cp[1][rt.n2], p = rt.map(a.tN, a.tE); gap.P.set([p.x + (a.E - a.tE) * sc, YP + 0.03, p.z - (a.N - a.tN) * sc, p.x + (b.E - b.tE) * sc, YP + 0.03, p.z - (b.N - b.tN) * sc], 0); gap.set(1); } else gap.set(0);
  }
  function plotAll() {
    const p = preds(), s = rt.s; X.plotClear();
    X.plotSet(0, p.P0.map((v, i) => [i * s, 2000 * v])); X.plotSet(1, p.PG.map((v, i) => [i * s, 2000 * v])); X.plotSet(2, p.PC.map((v, i) => [i * s, -2000 * v]));
    if (cp[0]) { const th = (i) => rt.th[Math.min(i, rt.n - 1)] * D2R; X.plotSet(3, cp[0].slice(0, Math.min(trav.j, rt.n1) + 1).map((c, i) => [i * s, 1000 * (-(c.N - c.tN) * Math.sin(th(i)) + (c.E - c.tE) * Math.cos(th(i)))])); }
  }
  function drawBoard() {
    scr.set((c, W, H) => {
      c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
      txt(c, "Холбох гурвалжин (Вейсбах), γ томруулсан", 18, 26, { f: F(22, 800) });
      const t = tri0(), gd = Math.min(t.gm * 7, 0.45), sc = (W * 0.46 - 70) / (t.a + t.c), cx = 40, cy = 175;
      const A = [cx + t.a * sc, cy], Bp = [cx + t.b * sc * Math.cos(gd), cy - t.b * sc * Math.sin(gd)];
      c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(cx, cy); c.lineTo(...A); c.moveTo(cx, cy); c.lineTo(...Bp); c.stroke(); c.setLineDash([]);
      c.strokeStyle = "#0f172a"; c.lineWidth = 3; c.beginPath(); c.moveTo(...A); c.lineTo(...Bp); c.stroke();
      for (const [p, n, col] of [[[cx, cy], "C", "#1d4ed8"], [A, "A", "#b91c1c"], [Bp, "B", "#b91c1c"]]) { c.fillStyle = col; c.beginPath(); c.arc(p[0], p[1], 7, 0, TAU); c.fill(); txt(c, n, p[0] - 6, p[1] + 24, { f: F(20, 800), c: col }); }
      c.strokeStyle = "#16a34a"; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, 60, -gd, 0); c.stroke(); txt(c, "γ", cx + 66, cy - 12, { f: F(20, 800), c: "#16a34a" });
      txt(c, `a = ${nf(t.a, 3)} м`, (cx + A[0]) / 2 - 30, cy + 22, { f: F(17, 700), c: "#334155" }); txt(c, `c = ${nf(t.c, 3)} м`, (A[0] + Bp[0]) / 2 + 8, (A[1] + Bp[1]) / 2 - 8, { f: F(17, 700), c: "#334155" });
      const ly = 230; [[`γ = ${dms(X.p.gam, 1)}   a/c = ${nf(t.a / t.c, 2)}`, "#0f172a"], [tri ? `β = ${dms(tri.be * R2D, 1)}   α = ${dms(tri.al * R2D, 1)}` : "β, α — гурвалжин хэмжээгүй", "#0f172a"],
        [tri ? `c хэмж − c бод = ${nfs(tri.dc * 1000, 1)} мм ${Math.abs(tri.dc) <= 0.002 ? "✓" : "✗ (> 2 мм)"}` : "", tri && Math.abs(tri.dc) > 0.002 ? "#dc2626" : "#16a34a"],
        [`m_β ≈ ${nf(mTri(), 1)}″  ·  шовгор m = ρ·√2·e/c = ${nf(budget().wire, 0)}″`, "#7c3aed"]].forEach(([s, col], i) => txt(c, s, 22, ly + i * 28, { f: F(18, 700), c: col }));
      // шовгорын шкал: хэлбэлзэл
      const tr = hist.length ? hist : [[0, 0, 0]];
      gplot(c, 0, 345, W * 0.5, H - 345, [{ pts: tr.map((h) => [h[0], h[1]]), c: "#b91c1c", w: 2.5 }, { pts: tr.map((h) => [h[0], h[2]]), c: "#1d4ed8", w: 2.5 }, { pts: tp.map((p) => [p.t, p.a]), c: "#b91c1c", line: false, dots: 5 }, { pts: tp.map((p) => [p.t, p.b]), c: "#1d4ed8", line: false, dots: 5 }],
        { xl: "t, с", yl: "шкал, мм", fs: 15, lines: eq[0] != null ? [{ y: 50 + eq[0], c: "#b91c1c" }, { y: 50 + eq[1], c: "#1d4ed8" }] : [] });
      // гиро
      const x0 = W * 0.53; txt(c, "Гиротеодолит: эргэлтийн цэг u₁, u₂, u₃", x0, 26, { f: F(22, 800) });
      if (!gyDone && gyT0 < 0) txt(c, "Гиро ажиглалт хийгээгүй", x0 + 10, 120, { f: F(20, 600), c: "#64748b" });
      else { const g = gyroCalc(), Tg = 8, ts0 = gyT0 >= 0 ? Math.min(gyT0, 3) / 3 : 1, pts = [];
        for (let i = 0; i <= 160 * ts0; i++) { const tt = i / 160 * 2.5 * Tg; pts.push([tt, (g.Ns - g.Ns) * 60 + g.amp * 60 * Math.cos(TAU * tt / Tg) * 0.97 ** (2 * tt / Tg)]); }
        gplot(c, x0 - 10, 40, W - x0, 300, [{ pts, c: "#f59e0b", w: 3 }, { pts: ts0 >= 1 ? g.u.map((u, i) => [i * Tg / 2, (u - g.Ns) * 60]) : [], c: "#7c2d12", line: false, dots: 6 }], { xl: "t, с", yl: "N − N₀, ′", fs: 15, lines: [{ y: 0, n: "N = ¼(u₁ + 2u₂ + u₃)", c: "#16a34a" }] });
        if (gyDone) [`N = ${dms(g.Ns, 1)}   Δ = ${dms(g.Dm, 1)} (өмнө/дараа)`, `A = N + Δ = ${dms(g.A, 1)}`, `γ = Δλ·sin φ = ${dms(GAMM, 1)}`, `α = A − γ = ${dms(g.al, 1)}`].forEach((s, i) => txt(c, s, x0, 372 + i * 30, { f: F(18, 700), c: i === 3 ? "#1d4ed8" : "#0f172a" }));
      }
      if (tapeR) txt(c, `Гүн: L = ${nf(tapeR.L, 3)} + ΔLt ${nfs(tapeR.dLt * 1000, 1)} + ΔLp ${nfs(tapeR.dLp * 1000, 1)} + ΔLw ${nfs(tapeR.dLw * 1000, 1)} мм = ${nf(tapeR.H, 3)} м`, x0, H - 30, { f: F(17, 700), c: "#0f766e" });
    });
  }

  /* ---- үйлдэл ---- */
  function lower() { if (low >= 1 || lowT >= 0) return; lowT = 0; X.note("Шовгоруудыг лебёдкаар буулгаж байна (клеть, скипийн хөдөлгөөн зогссон)"); }
  function measTri() {
    if (low < 1) { X.note("Эхлээд шовгоруудыг буулгана", true); return; }
    const t = tri0(), rr2 = rng(seed + 77), gm = t.gm + MGAM / RHO * gss(rr2) / Math.SQRT2, a = t.a + MLEN * gss(rr2), b = t.b + MLEN * gss(rr2), c = t.c + MLEN * gss(rr2);
    const be = Math.asin(clamp(a * Math.sin(gm) / c, -1, 1)), cc = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(gm));
    tri = { gm, a, b, c, be, al: Math.PI - gm - be, dc: c - cc + (wirePos(1) - wirePos(0)) * 1e-4 }; X.step(2);
    const [xa, xb] = wx(); seg(beam, ts.g.position.x, YF + 0.75, ts.g.position.z, xb, YF + 0.75, 0); beam.visible = true; beamT = 1.2;
    X.result(`Холбох гурвалжин: sin β = (a/c)·sin γ → β = ${dms(be * R2D, 1)}, α = 180° − γ − β = ${dms(tri.al * R2D, 1)}; хяналт c<sub>хэм</sub> − c<sub>бод</sub> = ${nfs(tri.dc * 1000, 1)} мм. ` +
      `Дамжуулсан дирекцийн өнцөг α₀ = ${dms(n360(rt.th[0] + dA0(0) / 3600), 0)} ± ${nf(budget().a0, 0)}″ (шовгорын хазайлтын хувь ${nf(budget().wire, 0)}″).`);
    drawBoard(); plotAll();
  }
  function gyroObs() { if (gyT0 >= 0) return; gyT0 = 0; X.note("Гиро: гадаргын суурь шугам дээр Δ → далд талд N → дахин гадаргад Δ"); }
  function stepTrav() {
    if (trav.j >= Math.max(rt.n1, rt.n2)) { trav.on = false; X.act("trav", { on: false }); return; }
    const j = trav.j++;
    for (const si of [0, 1]) { const nn = si ? rt.n2 : rt.n1; if (j >= nn) continue; const c = cp[si][j + 1], P = preds(), M = (si ? P.P2 : P.PC)[j + 1];
      X.row([`${si ? "II" : "I"} ${j}–${j + 1}`, c.be == null ? "—" : dms(c.be, 0), dms(c.al, 0) + (c.gy ? " г" : ""), nf(c.s, 3), nf(c.N, 3), nf(c.E, 3), nf(M * 1000, 0)]); }
    drawTrav(); plotAll();
    if (trav.j >= Math.max(rt.n1, rt.n2)) { trav.on = false; X.act("trav", { on: false }); X.step(4); X.note("Хоёр талын полигон сүлбээний цэгт хүрлээ — «Сүлбээ» дарна"); }
  }
  function hole() {
    if (trav.j < Math.max(rt.n1, rt.n2)) { X.note("Эхлээд дүүжин полигоныг сүлбээ хүртэл хэмжинэ", true); return; }
    holed = true; lblQ.show(true); const m = miss(), H = holeM(), okq = Math.abs(m.q) <= TOLQ, okh = Math.abs(m.h) <= TOLH; drawTrav(); X.step(5);
    lblQ.set(`Сүлбээ: Δq ${nfs(m.q * 1000, 0)} мм · Δl ${nfs(m.l * 1000, 0)} · Δh ${nfs(m.h * 1000, 0)} (×${nf(ex, 0)})`);
    X.result(`Сүлбээний бодит зөрүү: хөндлөн <b>${nfs(m.q * 1000, 0)} мм</b>, дагуу ${nfs(m.l * 1000, 0)} мм, өндөр ${nfs(m.h * 1000, 0)} мм. Хүлээгдэх 2M<sub>q</sub> = ${nf(2 * H.M * 1000, 0)} мм, 2M<sub>h</sub> = ${nf(2 * H.Mh * 1000, 0)} мм; хүлцэл ±${TOLQ} / ±${TOLH} м → ` +
      `${okq && okh ? "<b>хүлцэлд багтсан ✓</b>" : "<b>хүлцэл хэтэрсэн ✗</b>"}. ${Math.abs(m.q) > 2 * H.M ? "Бодит зөрүү 2M-ээс их — системат алдаа (шовгорын хазайлт)-г шалга." : "Бодит зөрүү урьдчилсан тооцооны хүрээнд."} 1′ чиг баримжааны алдаа 1 км-т ≈ 29 см.`);
  }
  function fullCalc() { cp = oriented() && low >= 1 ? [side(0), side(1)] : [null, null]; }
  function resetTrav() { trav = { on: false, j: 0, acc: 0 }; holed = false; X.act("trav", { on: false }); lblQ.set(""); lblQ.show(false); fullCalc(); drawTrav(); }
  let beamT = 0; const drawG = gate(4);

  const I = {
    title: "Далд уурхайн маркшейдерийн хэмжилт: босоо амаар чиг баримжаа дамжуулах (хоёр шовгор, гиротеодолит), дүүжин полигон, сүлбээний алдаа",
    goal: "Гадаргын координат, дирекцийн өнцгийг босоо амаар далд малталтад дамжуулах: <b>хоёр шовгорын холбох гурвалжин (Вейсбах)</b>-ны бодлого болон <b>гиротеодолитын азимут</b>-ыг харьцуулах; дээврийн цэгүүдтэй дүүжин полигоноор малталтыг даган координат дамжуулж, хоёр талаас нэвтрэх малталтын <b>сүлбээний хүлээгдэх алдааг</b> урьдчилан тооцож бодит уулзалтын зөрүүтэй харьцуулах; босоо амны гүнийг туузаар хэмжих.",
    kit: ["Шовгор утас Ø0.8–1 мм 2 ш, ачаа 30–50 кг, тосон саармагжуулагч сав", "Лебёдка, төвлөрүүлэх хавтан", "Теодолит/тахеометр (уурхайн, дээд төвлөрүүлэгчтэй)", "Гиротеодолит (Gyromat, 15–20″)", "Шовгор, дээврийн цэг (спад)", "Гүний ган тууз 500–1000 м, ачаа, термометр", "Уурхайн гэрэл"],
    theory: "<p><b>Холбох гурвалжин (Вейсбах):</b> багаж C шовгоруудын AB шугамын бараг үргэлжлэлд, γ өнцөг маш бага. sin β<sub>B</sub> = (a/c)·sin γ (a = CA, c = AB — шовгорын хоорондох зай), α<sub>A</sub> = 180° − γ − β. Доод түвшинд AB-ийн дирекцийн өнцөг дээд түвшнийхтэй тэнцүү. Хяналт: c<sub>хэмжсэн</sub> − c<sub>бодсон</sub> (c² = a² + b² − 2ab·cos γ) ≤ ±2 мм. Алдааны дамжилт m<sub>β</sub> ≈ (a/c)·(cos γ / cos β)·m<sub>γ</sub> — γ &gt; 2–3°, a/c &gt; 1.5 үед нарийвчлал муудна.</p>" +
      "<p><b>Шовгорын хазайлт:</b> агаарын урсгалаар шовгор e хэмжээгээр хазайхад m″ ≈ ρ″·e/c (e = 1 мм, c = 4 м → 52″). Хэлбэлзлийг шкал дээр баруун/зүүн эргэлтийн цэгээр ажиглаж тэнцвэрийн байрлалыг дунджаар олно; хэлбэлзлийн үе T = 2π·√(L/g), тосон сав унтраана. Системат хазайлтыг (агаар) дундажлалаар арилгаж чадахгүй.</p>" +
      "<p><b>Гиротеодолит:</b> A = N<sub>гиро</sub> + Δ, Δ — багажийн тогтмол (гадаргын мэдэгдэх азимуттай суурь шугам дээр өмнө, дараа нь); эргэлтийн цэгийн (Шулерын) дундаж N = ¼(u₁ + 2u₂ + u₃). Дирекцийн өнцөг α = A − γ, меридианы нийлэлт γ = Δλ·sin φ.</p>" +
      "<p><b>Туузаар гүн хэмжих:</b> H = L + ΔL<sub>t</sub> + ΔL<sub>p</sub> + ΔL<sub>w</sub>; ΔL<sub>t</sub> = α·L·(t − t₀), α = 1.15·10⁻⁵; ачааны суналт ΔL<sub>p</sub> = P·L/(E·A); өөрийн жингийн суналт ΔL<sub>w</sub> = γ<sub>ган</sub>·L²/(2E).</p>" +
      "<p><b>Дүүжин полигоны сүлбээний хөндлөн алдаа:</b> M<sub>q</sub>² = (m<sub>β</sub>²/ρ²)·ΣR<sub>i</sub>² + m<sub>α0</sub>²·L²/ρ² (+ зайн гишүүн), R<sub>i</sub> — i-р цэгээс сүлбээний цэг хүртэлх зай; n тэнцүү s талтай бол ≈ (m<sub>β</sub>/ρ)·s·√(n(n + 1)(2n + 1)/6). Хүлээгдэх алдаа 2M (95 %) ≤ хүлцэл (ж: хэвтээ ±0.3–0.5 м, өндөр ±0.2 м). Гиро тал k тал тутам чиг баримжааг шинэчилж алдааны L<sup>1.5</sup> өсөлтийг таслана.</p>",
    safety: "Босоо амны амсарт бүс зүүх, хашлага; шовгор буулгах үед клеть, скипийн хөдөлгөөнийг зогсоох, дохиочин томилох; далд малталтад агааржуулалт, хийн шалгалт, дээврийн үзлэг; лазер цацраг.",
    steps: ["Гадарга дээр шовгоруудыг холбох гурвалжнаар мэдэгдэх цэгтэй холбоно", "Шовгорын хэлбэлзлийг шаталбараар ажиглаж тэнцвэрийн байрлалыг тогтооно", "Далд түвшинд холбох гурвалжны өнцөг, талыг хэмжиж эхний талын дирекцийн өнцгийг бодно", "Гиротеодолитоор хяналтын азимут тодорхойлно", "Дүүжин полигоныг сүлбээний цэг хүртэл хэмжинэ", "Хүлээгдэх алдааг тооцож бодит зөрүүтэй харьцуулна"],
    params: [
      { k: "meth", n: "Чиг баримжаа дамжуулах арга", opts: Object.entries(METH), v: "w2" },
      { k: "c", n: "Шовгорын хоорондох зай c", u: "м", min: 2, max: 6, step: 0.1, v: 3.5 },
      { k: "a", n: "Багаж–шовгорын зай a", u: "м", min: 3, max: 10, step: 0.1, v: 5 },
      { k: "gam", n: "Холбох өнцөг γ", u: "°", min: 0.2, max: 3, step: 0.05, v: 0.8 },
      { k: "dep", n: "Босоо амны гүн", u: "м", min: 100, max: 1300, step: 10, v: 450 },
      { k: "air", n: "Босоо амны агаарын урсгал", opts: Object.entries(AIR).map(([k, v]) => [k, v[0]]), v: "calm" },
      { k: "n", n: "Полигоны талын тоо n", min: 5, max: 40, step: 1, v: 16 },
      { k: "s", n: "Талын урт s", u: "м", min: 20, max: 120, step: 5, v: 60 },
      { k: "mb", n: "Өнцөг хэмжилтийн алдаа m_β", u: "″", min: 5, max: 30, step: 1, v: 15 },
      { k: "gk", n: "Гиро хяналтын тал", opts: [["0", "байхгүй"], ["10", "10 тал тутам"], ["5", "5 тал тутам"]], v: "0" },
    ],
    actions: [{ k: "low", n: "Шовгор буулгах", pri: true, icon: "drop" }, { k: "osc", n: "Хэлбэлзэл ажиглах (дарж байх)", hold: true, icon: "eye" }, { k: "tri", n: "Гурвалжин хэмжих", icon: "zap" }, { k: "gyro", n: "Гиро ажиглалт", icon: "refresh" }, { k: "trav", n: "Полигон (авто алхам)", icon: "play" }, { k: "hole", n: "Сүлбээ (нээх)", icon: "check" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Полигоны урт, м", y: "Хөндлөн алдаа, мм", type: "line", series: [{ n: "+2M (гирогүй)", c: "#e11d48" }, { n: "+2M (гиротой)", c: "#16a34a" }, { n: "−2M (одоогийн)", c: "#f59e0b" }, { n: "Бодит хөндлөн алдаа", c: "#2563eb" }], lines: [{ y: 400, n: "хүлцэл +0.4 м", c: "#dc2626" }, { y: -400, n: "−0.4 м", c: "#dc2626" }] },
    cols: ["Тал", "β", "α", "s, м", "X", "Y", "M_q, мм"],
    view: { pos: [0.6, 8.2, 18.8], target: [0, 3.1, 0] },
    reset() {
      resample(); route(); low = 0; lowT = -1; tp = []; eq = [null, null]; hist = []; tri = null; gyDone = false; gyT0 = -1; tapeR = null; osc.t = 0; osc.d = [0, 0]; osc.prev = [0, 0];
      X.clearRows(); X.result(null); buildRoute(); place(); resetTrav(); plotAll(); drawBoard();
    },
    onParam(k) {
      if (k === "n" || k === "s") { route(); buildRoute(); resetTrav(); X.clearRows(); }
      else if (k === "c" || k === "a" || k === "gam") { tri = null; place(); resetTrav(); }
      else if (k === "dep" || k === "air") { tp = []; eq = [null, null]; hist = []; tapeR = low >= 1 ? tape() : null; place(); resetTrav(); }
      else resetTrav();
      plotAll(); drawBoard();
    },
    onAction(k, down) {
      if (k === "low") lower();
      else if (k === "osc") { if (down && low < 1) { X.note("Эхлээд шовгоруудыг буулгана", true); return; } osc.on = !!down; if (down) { if (osc.A0 < 2) osc.A0 = 4; } else if (tp.length >= 2) { eq = [0, 1].map((w) => { const r = tp.slice(-3).map((p) => (w ? p.b : p.a) - 50); return r.length >= 3 ? (r[0] + 2 * r[1] + r[2]) / 4 : (r[0] + r[1]) / 2; }); X.step(1); resetTrav(); drawBoard(); X.note(`Тэнцвэр: A ${nfs(eq[0], 2)} мм, B ${nfs(eq[1], 2)} мм (${tp.length} эргэлт)`); } }
      else if (k === "tri") { measTri(); fullCalc(); drawTrav(); }
      else if (k === "gyro") gyroObs();
      else if (k === "trav") { if (!oriented() || low < 1) { X.note(X.p.meth === "gyro" ? "Эхлээд шовгор буулгаж, гироор азимут тодорхойлно" : "Эхлээд шовгор буулгаж, холбох гурвалжныг хэмжинэ", true); return; } if (!cp[0]) fullCalc(); if (trav.j >= Math.max(rt.n1, rt.n2)) { resetTrav(); X.clearRows(); } trav.on = !trav.on; X.act("trav", { on: trav.on }); }
      else if (k === "hole") hole();
      else if (k === "rec") { if (!holed) { X.note("Эхлээд сүлбээг нээнэ", true); return; } const m = miss(), H = holeM(); X.row(["Σ " + METH[X.p.meth].split(" ")[0], `γ ${nf(X.p.gam, 2)}°`, `a/c ${nf(X.p.a / X.p.c, 2)}`, `n=${rt.n}×${rt.s}`, `Δq ${nfs(m.q, 3)}`, `Δh ${nfs(m.h, 3)}`, `2M ${nf(2 * H.M * 1000, 0)}`]); }
    },
    tick(dt) {
      if (lowT >= 0) { lowT += dt; low = Math.min(1, lowT / 2.5); wires(); if (low >= 1) { lowT = -1; tapeR = tape(); X.step(0); fullCalc(); drawBoard(); X.note("Шовгор тосон саванд орлоо; гүнийг туузаар хэмжлээ"); } }
      if (low >= 1) {
        const tsim = dt * 25, T = Tp(); osc.t += tsim; osc.A0 = Math.max(0.6 + 0.4 * airE(), osc.A0 * Math.exp(-tsim / (3 * T)));
        for (const w of [0, 1]) { const d = Z.e[w] * airE() + osc.A0 * (w ? 0.85 : 1) * Math.sin(TAU * osc.t / T + osc.ph[w]), v = d - osc.d[w];
          if (osc.on && osc.prev[w] * v < 0) { const rd = 50 + osc.d[w] + 0.15 * Z.rd[(tp.length * 2 + w) % MAXL]; if (w === 0) tp.push({ t: +osc.t.toFixed(1), a: rd, b: 50 + osc.d[1] }); else if (tp.length) tp[tp.length - 1].b = rd; }
          osc.prev[w] = v; osc.d[w] = d; }
        if (osc.on) { hist.push([osc.t, 50 + osc.d[0], 50 + osc.d[1]]); if (hist.length > 400) hist.shift(); }
        wires();
      }
      if (gyT0 >= 0 && !gyDone) { gyT0 += dt; gyT.alid.rotation.y = 0.35 * Math.cos(gyT0 * 2.4) * Math.exp(-gyT0 * 0.2); gyU.rotation.y += dt * 40; if (gyT0 > 4) { gyDone = true; X.step(3); fullCalc(); resetTrav(); const g = gyroCalc(); X.note(`Гиро: α = ${dms(g.al, 0)}${tri ? `, шовгорын аргаас ${sec((g.al - n360(rt.th[0] + dA0(0) / 3600)) * 3600, 0)}` : ""}`); drawBoard(); } }
      if (trav.on) { trav.acc += dt; if (trav.acc > 0.32) { trav.acc = 0; stepTrav(); } }
      if (beamT > 0 && (beamT -= dt) <= 0) beam.visible = false;
      if (osc.on && drawG(dt)) drawBoard();
    },
    read() {
      const b = budget(), H = holeM(), m = holed ? miss() : null, cur = cp[0] ? cp[0][Math.min(trav.j, rt.n1)] : null, g = gyDone ? gyroCalc() : null;
      const lt = tp[tp.length - 1];
      return [["Арга", METH[X.p.meth]], ["Шовгорын шкал A / B", lt ? `${nf(lt.a, 1)} / ${nf(lt.b, 1)}` : low >= 1 ? `${nf(50 + osc.d[0], 1)} / ${nf(50 + osc.d[1], 1)}` : "—", "мм"],
        ["Тэнцвэр A / B (эргэлт)", eq[0] != null ? `${nfs(eq[0], 2)} / ${nfs(eq[1], 2)} (${tp.length})` : "—", "мм"],
        ["Гурвалжин γ / β / α", tri ? `${dms(tri.gm * R2D, 0)} / ${dms(tri.be * R2D, 0)} / ${dms(tri.al * R2D, 0)}` : "—"], ["Хаалт c хэм − бод", tri ? nfs(tri.dc * 1000, 1) : "—", "мм"],
        ["α₀ дамжуулсан ± m", oriented() && low >= 1 ? `${dms(n360(rt.th[0] + dA0(0) / 3600), 0)} ± ${nf(b.a0, 0)}″` : "—"],
        ["Гиро α / зөрүү", g ? `${dms(g.al, 0)} / ${tri ? sec((g.al - n360(rt.th[0] + dA0(0) / 3600)) * 3600, 0) : "—"}` : "—"],
        ["Гүн (засвартай)", tapeR ? `${nf(tapeR.H, 3)} (L ${nf(tapeR.L, 3)})` : "—", "м"],
        ["Одоогийн цэг X / Y", cur ? `${nf(cur.N, 3)} / ${nf(cur.E, 3)}` : "—", "м"],
        ["Хүлээгдэх 2M хөндлөн / өндөр", `${nf(2 * H.M * 1000, 0)} / ${nf(2 * H.Mh * 1000, 0)}`, "мм"],
        ["Бодит зөрүү q / l / h", m ? `${nfs(m.q * 1000, 0)} / ${nfs(m.l * 1000, 0)} / ${nfs(m.h * 1000, 0)}` : "—", "мм"], ["Хүлцэл (хэвтээ / өндөр)", `±${TOLQ} / ±${TOLH}`, "м"]];
    },
    busy: () => lowT >= 0 || osc.on || trav.on || (gyT0 >= 0 && !gyDone),
    snap: () => ({ seed, low: low >= 1 ? 1 : 0, tp, eq, tri: !!tri, gy: gyDone, j: trav.j, holed }),
    load(s) {
      if (!s) return; seed = +s.seed || seed; I.reset(); low = s.low ? 1 : 0; if (low) tapeR = tape(); tp = Array.isArray(s.tp) ? s.tp : []; eq = Array.isArray(s.eq) ? s.eq : [null, null];
      wires(); if (s.gy) { gyDone = true; gyT0 = 4; } if (s.tri && low) measTri(); fullCalc();
      if (cp[0]) { X.clearRows(); const J = Math.min(+s.j || 0, Math.max(rt.n1, rt.n2)); while (trav.j < J) stepTrav(); if (s.holed) hole(); }
      drawTrav(); plotAll(); drawBoard();
    },
  };
  return I;
};

/* ======================= msv.subs — гадаргын суулт: Кнотэ–Будрикийн нөлөөллийн функц ======================= */
MS.subs = (X) => {
  const ROOF = { cave: ["бүрэн нуралт (a 0.8)", 0.8], hydro: ["гидро чигжээс (0.2)", 0.2], dry: ["хуурай чигжээс (0.45)", 0.45], rp: ["камер-баганан (0.1)", 0.1] };
  const CRV = { S: ["Суулт S, мм (доош)", "S"], T: ["Налалт T, мм/м", "T"], K: ["Муруйлт K, 1/км", "K"], E: ["Хэвтээ хэв гажилт ε, мм/м", "E"] };
  const DMG = [[0.5, "үл мэдэгдэх", "#16a34a"], [1.5, "бага (I)", "#65a30d"], [3, "дунд (II)", "#f59e0b"], [6, "ноцтой (III)", "#ea580c"], [Infinity, "маш ноцтой (IV)", "#dc2626"]];
  const YL = 500, RATE = 12, CT = 0.045, BW = 20, SQP = Math.sqrt(Math.PI); // ажиглалтын шугам (м), лавын хурд (м/хон), c (1/хон), барилгын урт (м)
  const XW = 13, ZB = -3.2, ZF = 3.2, YTOP = 3.3, Y0W = -150, KZ = 6.4 / 1200, zOf = (y) => ZF - (y - Y0W) * KZ, yOf = (z) => (ZF - z) / KZ + Y0W, ZL = zOf(YL);
  let seed = seed0(), R = rng(seed), aT = 0.8, tbT = 2;

  /* ---- загвар ---- */
  function mdl(a, tb) {
    const H = +X.p.H, W = +X.p.W, dp = X.p.dip * D2R, Wh = W * Math.cos(dp), sh = Math.tan(0.6 * dp);
    const HL = Math.max(20, H - Wh / 2 * Math.tan(dp)), HR = H + Wh / 2 * Math.tan(dp);
    return { a, tb, H, Wh, dp, Smax: a * X.p.m * Math.cos(dp), xL: HL * sh, xR: Wh + HR * sh, rL: HL / tb, rR: HR / tb, r: H / tb, B: H / tb / Math.sqrt(TAU) };
  }
  function fx(M, x) { // f, f′, f″ (хөндлөн огтлолын нөлөөллийн функц)
    const uL = x - M.xL, uR = x - M.xR, eL = Math.exp(-Math.PI * uL * uL / (M.rL * M.rL)), eR = Math.exp(-Math.PI * uR * uR / (M.rR * M.rR));
    return [0.5 * (erf(SQP * uL / M.rL) - erf(SQP * uR / M.rR)), eL / M.rL - eR / M.rR, -2 * Math.PI * (eL * uL / M.rL ** 3 - eR * uR / M.rR ** 3)];
  }
  const gy = (M, y, yf) => yf <= 0 ? 0 : 0.5 * (erf(SQP * y / M.r) - erf(SQP * (y - yf) / M.r)); // лавын урагшлах чиглэлийн хүчин зүйл
  function at(M, x, g) { const [f, f1, f2] = fx(M, x), S = M.Smax * g; return { S: S * f * 1000, T: S * f1 * 1000, K: S * f2 * 1000, E: M.B * S * f2 * 1000, U: M.B * S * f1 * 1000 }; }
  const aIn = () => (ROOF[X.p.roof] || ROOF.cave)[1];
  const Mi = () => mdl(aIn(), +X.p.tb), Mt = () => mdl(aT, tbT);
  function span() { const M = Mi(); return clamp(1.7 * Math.max(M.rL, M.rR) + 60, 150, 1100); }
  let xa = 0, xb = 1, KX = 1, SPc = 20, pegs = [];
  function frame() { const M = Mi(), sp = span(); xa = Math.min(-sp, X.p.obj - 60); xb = Math.max(M.Wh + sp, X.p.obj + 60); KX = XW / (xb - xa); SPc = Math.max(20, Math.ceil((xb - xa) / 60 / 5) * 5); pegs = []; for (let x = Math.ceil(xa / SPc) * SPc + SPc; x < xb - SPc / 2; x += SPc) pegs.push(x); }
  const sx = (x) => -XW / 2 + (x - xa) * KX, wx = (s) => xa + (s + XW / 2) / KX;
  function stats(M, g = 1) { // хамгийн их утгууд (шугамын дагуу)
    let S = 0, T = 0, Kp = 0, Kn = 0, Ep = 0, En = 0; for (let x = xa; x <= xb; x += (xb - xa) / 400) { const v = at(M, x, g); S = Math.max(S, v.S); T = Math.max(T, Math.abs(v.T)); Kp = Math.max(Kp, v.K); Kn = Math.min(Kn, v.K); Ep = Math.max(Ep, v.E); En = Math.min(En, v.E); }
    let lo = M.xL - 4 * M.rL, hi = M.xL; for (let i = 0; i < 50; i++) { const md = (lo + hi) / 2; if (at(M, md, g).S > 10) hi = md; else lo = md; } // 10 мм-ийн хязгаар
    const d10 = Math.max(1, -hi), gam = Math.atan(M.rL * M.tb / d10) * R2D;
    return { S, T, Kp, Kn, Ep, En, x10: hi, gam, pill: BW + 2 * M.H / Math.tan(gam * D2R) };
  }
  const cls = (e) => DMG.find((d) => Math.abs(e) < d[0]);

  /* ---- 3D ---- */
  const hf = hfield(X, XW, ZL - ZB, 100, 36, { side: "#7a5c3e", y0: 0 }); X.add(hf.g, 0, 0, (ZL + ZB) / 2); X.tag(hf.mesh, "Гадаргын хэв гажих загвар (суулт ×, хэвтээ хэв гажилтын өнгө)");
  const sm = hfield(X, XW, ZF - ZL, 100, 28, { side: "#5b4a3a", y0: 0 }); X.add(sm.g, 0, 0, (ZF + ZL) / 2); X.tag(sm.mesh, "Нүүрсний давхарга: лав, нурсан хөндий (goaf)");
  const NXs = 100, NR = 21, secG = new T.BufferGeometry(), secP = new Float32Array((NXs + 1) * NR * 3), secC = new Float32Array((NXs + 1) * NR * 3), secI = [];
  for (let r = 0; r < NR - 1; r++) for (let i = 0; i < NXs; i++) { const a = r * (NXs + 1) + i, b = a + NXs + 1; secI.push(a, b, a + 1, a + 1, b, b + 1); }
  secG.setAttribute("position", new T.BufferAttribute(secP, 3)); secG.setAttribute("color", new T.BufferAttribute(secC, 3)); secG.setIndex(secI);
  const sec = new T.Mesh(secG, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: T.DoubleSide })); X.add(sec, 0, 0, ZL + 0.004); X.tag(sec, "Ажиглалтын шугамын дагуух зүсэлт: давхаргууд нугарч суух нь");
  const LAYC = ["#a08a6a", "#8c7a5c", "#b49c72", "#7d6b54", "#9a8466", "#6f604c"].map((h) => X.col(h)), cCoal = X.col("#16181c"), cGoaf = X.col("#6b6259"), cFloor = X.col("#5b4a3a");
  // ажиглалтын реперүүд, барилга, зам, хагарал
  const pegG = new T.CylinderGeometry(0.018, 0.018, 0.14, 8); pegG.translate(0, 0.07, 0);
  const pegM = new T.InstancedMesh(pegG, own(X, "#f97316", { r: 0.5, e: "#7c2d12", ei: 0.3 }), 80); pegM.count = 0; pegM.frustumCulled = false; X.add(pegM); X.tag(pegM, "Ажиглалтын шугамын реперүүд");
  const crG = new T.BoxGeometry(0.025, 0.03, 0.55), crM = new T.InstancedMesh(crG, own(X, "#1c1917", { r: 0.9 }), 60); crM.count = 0; crM.frustumCulled = false; X.add(crM); X.tag(crM, "Суналтын хагарал (ε > 3 мм/м)");
  const house = new T.Group(); { const w = X.box(0.42, 0.26, 0.3, "#f1f5f9", { r: 0.7 }); house.add(w); const rf = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.46, 3), X.mat("#b91c1c", { r: 0.6 })); rf.rotation.z = Math.PI / 2; rf.rotation.x = Math.PI / 6; rf.scale.set(1, 1, 0.75); rf.position.y = 0.33; house.add(rf);
    for (const x of [-0.12, 0.12]) { const wn = X.box(0.08, 0.07, 0.005, "#7dd3fc", { e: "#0ea5e9", ei: 0.2 }); wn.position.set(x, 0.11, 0.152); house.add(wn); } }
  const cracks = [[-0.05, 0.03, 0.2], [0.15, 0.05, -0.5]].map(([x, y, r]) => { const c = X.box(0.012, 0.16, 0.004, "#111827"); c.position.set(x, y, 0.153); c.rotation.z = r; house.add(c); return c; });
  X.add(house); house.visible = false; X.tag(house, "Гадаргын объект (барилга, 20 м)");
  const RN = 100, rdG = new T.BufferGeometry(), rdP = new Float32Array((RN + 1) * 2 * 3), rdI = []; for (let i = 0; i < RN; i++) { const a = i * 2; rdI.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  rdG.setAttribute("position", new T.BufferAttribute(rdP, 3)); rdG.setIndex(rdI); const road = new T.Mesh(rdG, own(X, "#3f3f46", { r: 0.85, side: 1 })); road.frustumCulled = false; X.add(road); X.tag(road, "Авто зам (налалт, хагарал)");
  // лавын иж бүрдэл: хамгаалалтын секц, конвейер, комбайн
  const NSH = 26, shB = new T.InstancedMesh(new T.BoxGeometry(1, 1, 0.22).translate(0, 0.5, 0), own(X, "#facc15", { r: 0.45, m: 0.3 }), NSH), shC = new T.InstancedMesh(new T.BoxGeometry(1, 0.04, 0.34), own(X, "#ca8a04", { r: 0.45, m: 0.3 }), NSH);
  [shB, shC].forEach((m) => { m.frustumCulled = false; X.add(m); }); X.tag(shB, "Урт мөргөцгийн гидравлик хамгаалалтын секцүүд");
  const afc = X.box(1, 0.05, 0.08, "#475569", { m: 0.5 }); X.add(afc); const shr = new T.Group(); shr.add(X.box(0.3, 0.09, 0.1, "#1d4ed8", { m: 0.3 })); for (const s of [-1, 1]) { const d = X.cyl(0.07, 0.07, 0.08, "#94a3b8", { m: 0.7 }); d.rotation.x = Math.PI / 2; d.position.set(s * 0.18, 0.08, 0.06); shr.add(d); } X.add(shr); X.tag(shr, "Тууш комбайн (шнек)");
  const rubG = new T.DodecahedronGeometry(0.05, 0), rub = new T.InstancedMesh(rubG, own(X, "#78716c", { r: 0.95, flat: true }), 260); rub.count = 0; rub.frustumCulled = false; X.add(rub); X.tag(rub, "Нурсан хөндий (goaf) — дээврийн чулуулаг");
  const lv = levelInstr(X); lv.g.scale.setScalar(0.42); X.add(lv.g); X.tag(lv.g, "Нарийвчлалтай нивелир (инвар рейк)");
  const stf = staff(X, 3); stf.scale.setScalar(0.42); X.add(stf); const fig = figure(X, "#22c55e"); fig.g.scale.setScalar(0.42); X.add(fig.g);
  const lblF = X.label("Лав", [0, 1, 0]), lblL = X.label("Ажиглалтын шугам", [0, 4, ZL]), lblH = X.label("", house, { cls: "big" });
  const bd = board(X, 3.0, 1.8, { px: 820, y: 0.5 }); X.add(bd.g, 4.7, YTOP, -2.95, -0.2); X.tag(bd.g, "Хэв гажилтын үзүүлэлт: S, T, K, ε ба гэмтлийн анги");
  const M4 = new T.Matrix4(), Q4 = new T.Quaternion(), V3 = new T.Vector3(), S3 = new T.Vector3(), cT = new T.Color();

  /* ---- төлөв ---- */
  let t = 0, yEff = 0, hold = false, eps = [], fit = null, bld = false, dirty = true, staffI = 0, rubY = [];
  const Kv = () => 2.4 / (+X.p.H + 0.5 * Mi().Wh * Math.tan(X.p.dip * D2R) + 80), EV = () => Math.min(40 * Kv(), 0.3);
  function depthAt(x) { const M = Mi(); return M.H + (clamp(x, -M.Wh, 2 * M.Wh) - M.Wh / 2) * Math.tan(M.dp); }
  const yRoof = (x) => Math.max(0.12 + X.p.m * EV(), YTOP - depthAt(x) * Kv());
  function surfY(x, y) { const M = Mt(); return YTOP - at(M, x, gy(M, y, yEff)).S / 1000 * EV(); }
  function update() {
    const M = Mt(), ev = EV(), m = +X.p.m, gL = gy(M, YL, yEff), cA = X.col("#7f9a52"), cR = X.col("#dc2626"), cB = X.col("#2563eb");
    hf.set((lx, lz) => surfY(wx(lx), yOf(lz + (ZL + ZB) / 2)), (lx, lz, y, sl, c) => { const e = at(M, wx(lx), gy(M, yOf(lz + (ZL + ZB) / 2), yEff)).E; c.copy(cA); if (e > 0.2) c.lerp(cR, clamp(e / 4, 0, 1)); else if (e < -0.2) c.lerp(cB, clamp(-e / 4, 0, 1)); });
    // зүсэлт
    for (let i = 0; i <= NXs; i++) {
      const s = -XW / 2 + XW * i / NXs, x = wx(s), yr = yRoof(x), dS = at(M, x, gL).S / 1000 * ev, inP = x > 0 && x < M.Wh && yEff > YL - 5;
      const [fn] = fx(Object.assign({}, M, { rL: M.r * 0.08, rR: M.r * 0.08, xL: 0, xR: M.Wh }), x), dR = inP || fn > 0.01 ? Math.min(m * ev * 0.95, aT * m * ev * fn * clamp((yEff - YL + 60) / 120, 0, 1)) : 0;
      for (let r = 0; r < NR; r++) {
        let y, col; if (r <= 16) { const u = r / 16; y = YTOP - (YTOP - yr) * u - (dS + (dR - dS) * u * u); col = LAYC[Math.min(5, Math.floor(u * 6))]; }
        else if (r === 17) { y = yr - m * ev; col = dR > 0.002 ? cGoaf : cCoal; } else { y = lerp(yr - m * ev, 0.03, (r - 17) / 3); col = cFloor; }
        const k = (r * (NXs + 1) + i) * 3; secP[k] = s; secP[k + 1] = y; secP[k + 2] = 0; cT.copy(col); if (r === 16) cT.copy(dR > 0.002 ? cGoaf : cCoal); secC[k] = cT.r; secC[k + 1] = cT.g; secC[k + 2] = cT.b;
      }
    }
    secG.attributes.position.needsUpdate = secG.attributes.color.needsUpdate = true; secG.computeVertexNormals(); secG.computeBoundingSphere();
    // давхарга (урд хэсэг)
    const adv = +X.p.adv, cC = X.col("#1c1f24"), cG = X.col("#6b6259"), cRd = X.col("#3f3f46");
    sm.set((lx, lz) => { const x = wx(lx), y = yOf(lz + (ZF + ZL) / 2), inP = x > 0 && x < M.Wh && y > 0 && y < adv; return yRoof(x) - (inP ? m * ev * aT * 0.9 : 0); },
      (lx, lz, y, sl, c) => { const x = wx(lx), yy = yOf(lz + (ZF + ZL) / 2); c.copy(x > 0 && x < M.Wh && yy > 0 && yy < adv ? cG : (Math.abs(x) < 8 / KX * 0.06 || Math.abs(x - M.Wh) < 8 / KX * 0.06) && yy > -40 ? cRd : cC); });
    // лавын иж бүрдэл
    const zf = zOf(adv), vis = adv < YL + 10 && zf > ZL; shB.visible = shC.visible = afc.visible = shr.visible = vis;
    if (vis) { const w = M.Wh * KX / NSH; for (let i = 0; i < NSH; i++) { const x = sx((i + 0.5) / NSH * M.Wh), y0 = yRoof(wx(x)) - m * ev, h = m * ev;
        Q4.identity(); V3.set(x, y0, zf + 0.12); S3.set(w * 0.86, h * 0.92, 1); M4.compose(V3, Q4, S3); shB.setMatrixAt(i, M4); V3.set(x, y0 + h * 0.95, zf + 0.06); S3.set(w * 0.95, 1, 1); M4.compose(V3, Q4, S3); shC.setMatrixAt(i, M4); }
      shB.instanceMatrix.needsUpdate = shC.instanceMatrix.needsUpdate = true; afc.position.set(sx(M.Wh / 2), yRoof(M.Wh / 2) - m * ev, zf - 0.06); afc.scale.set(M.Wh * KX, 1, 1); }
    lblF.pos = [sx(M.Wh / 2), yRoof(M.Wh / 2) + 0.3, vis ? zf : ZL + 0.3]; lblF.set(vis ? `Лав: ${nf(adv, 0)} м` : `Лав ${nf(adv, 0)} м (шугамын цаана)`);
    let nr = 0; for (const [rx, ry] of rubY) { if (ry >= adv || nr >= 260) continue; const x = rx * M.Wh, z = zOf(ry); if (z < ZL + 0.05) continue; Q4.setFromAxisAngle(UP, rx * 40); V3.set(sx(x), yRoof(x) - m * ev * aT * 0.9 + 0.02, z); S3.set(1, 0.7, 1).multiplyScalar(0.6 + (rx * 97 % 1)); M4.compose(V3, Q4, S3); rub.setMatrixAt(nr++, M4); }
    rub.count = nr; rub.instanceMatrix.needsUpdate = true;
    // реперүүд, хагарал, зам, барилга
    pegM.count = Math.min(80, pegs.length); let nc = 0;
    pegs.slice(0, 80).forEach((x, i) => { Q4.identity(); V3.set(sx(x), surfY(x, YL) - 0.02, ZL - 0.06); S3.set(1, 1, 1); M4.compose(V3, Q4, S3); pegM.setMatrixAt(i, M4); });
    for (let s = -XW / 2 + 0.06; s < XW / 2 && nc < 60; s += 0.2) { const x = wx(s), e = at(M, x, gL).E; if (e > 3) { for (const dz of [-0.4, -1.1]) { if (nc >= 60) break; Q4.setFromAxisAngle(UP, Math.sin(s * 9) * 0.25); V3.set(s, surfY(x, yOf(ZL + dz)) + 0.004, ZL + dz); S3.set(1, 1, 1); M4.compose(V3, Q4, S3); crM.setMatrixAt(nc++, M4); } } }
    crM.count = nc; pegM.instanceMatrix.needsUpdate = crM.instanceMatrix.needsUpdate = true;
    const zr = ZL - 1.45; for (let i = 0; i <= RN; i++) { const s = -XW / 2 + XW * i / RN, y = surfY(wx(s), yOf(zr)) + 0.012; rdP.set([s, y, zr - 0.13, s, y, zr + 0.13], i * 6); } rdG.attributes.position.needsUpdate = true; rdG.computeVertexNormals(); rdG.computeBoundingSphere();
    house.visible = bld; if (bld) { const x = +X.p.obj, v = at(M, x, gL), y = surfY(x, YL + 60); house.position.set(sx(x), y - 0.02, ZL - 0.5); house.rotation.z = -Math.atan(v.T / 1000 * EV() / KX * 1.0); house.scale.set(clamp(BW * KX / 0.42, 0.4, 1.6), 1, 1); cracks.forEach((c, i) => (c.visible = Math.abs(v.E) > (i ? 3 : 1.5))); lblH.show(true); lblH.set(`ε ${nfs(v.E, 2)} мм/м · T ${nfs(v.T, 1)} мм/м · ${cls(v.E)[1]}`); } else lblH.show(false);
    lblL.pos = [XW / 2 - 0.9, surfY(xb, YL) + 0.45, ZL];
    dirty = false;
  }
  function placeLevel() { const x0 = pegs[0] ?? xa, s0 = sx(x0) - 0.35; lv.g.position.set(s0, surfY(wx(s0), YL), ZL - 0.25); const px = pegs[staffI] ?? x0; stf.position.set(sx(px), surfY(px, YL), ZL - 0.06); fig.g.position.set(sx(px) - 0.08, surfY(px, YL), ZL - 0.16); fig.g.rotation.y = Math.PI / 2; lv.rot.rotation.y = Math.atan2(-(stf.position.z - lv.g.position.z), stf.position.x - lv.g.position.x); }

  /* ---- хэмжилт, тохируулга, график ---- */
  function survey() {
    const M = Mt(), g = gy(M, YL, yEff), sn = +X.p.sn, sd = 1 + sn / 2, pts = pegs.map((x) => { const v = at(M, x, g); return { x, S: v.S + gss(R) * sn, U: v.U, Ut: v.U }; });
    for (let i = 0; i < pts.length - 1; i++) pts[i].dL = (pts[i + 1].U - pts[i].U) + gss(R) * sd; // зай хэмжилт → суналт
    const ep = { t, adv: +X.p.adv, yE: yEff, pts }; deriv(ep); eps.push(ep); if (eps.length > 8) eps.shift();
    X.clearRows(); ep.d.forEach((d, i) => X.row([`Rp${i + 1}`, nf(d.x, 0), nf(d.S, 1), d.T == null ? "—" : nf(d.T, 2), d.K == null ? "—" : nf(d.K, 3), d.E == null ? "—" : nf(d.E, 2)]));
    staffI = (staffI + 7) % Math.max(1, pegs.length); placeLevel(); X.step(1); X.step(2); plot(); drawBoard();
    X.note(`Эпох ${eps.length}: t = ${nf(t, 0)} хон, лав ${nf(+X.p.adv, 0)} м — ${pts.length} репер нивелирдлээ`);
  }
  function deriv(ep) { // давтан хэмжилтээс T, K, ε (ялгаврын арга — шуугиан өсдөг)
    const P = ep.pts, n = P.length, d = P.map((p) => ({ x: p.x, S: p.S }));
    for (let i = 0; i < n - 1; i++) { const h = P[i + 1].x - P[i].x; d[i].T = (P[i + 1].S - P[i].S) / h; d[i].E = P[i].dL / h; d[i].xm = (P[i].x + P[i + 1].x) / 2; }
    for (let i = 1; i < n - 1; i++) { const h = P[i + 1].x - P[i].x; d[i].K = (P[i + 1].S - 2 * P[i].S + P[i - 1].S) / (h * h); }
    ep.d = d;
  }
  function doFit() {
    const ep = eps[eps.length - 1]; if (!ep) { X.note("Эхлээд шугамыг нивелирдэнэ (эпох)", true); return; }
    const mc = X.p.m * Math.cos(X.p.dip * D2R); let best = null;
    for (let tb = 1.0; tb <= 3.6001; tb += 0.01) { const M = mdl(1, tb), g = gy(M, YL, ep.yE); let sp = 0, pp = 0; const ph = ep.pts.map((p) => fx(M, p.x)[0] * mc * g * 1000);
      ep.pts.forEach((p, i) => { sp += p.S * ph[i]; pp += ph[i] * ph[i]; }); if (pp < 1e-9) continue; const a = clamp(sp / pp, 0.02, 1.2); let ss = 0; ep.pts.forEach((p, i) => (ss += (p.S - a * ph[i]) ** 2));
      if (!best || ss < best.ss) best = { a, tb, ss }; }
    if (!best) { X.note("Суулт хэт бага — лав ажиглалтын шугамыг давсны дараа хэмжинэ", true); return; }
    fit = { a: best.a, tb: best.tb, rms: Math.sqrt(best.ss / ep.pts.length), g: gy(mdl(1, best.tb), YL, ep.yE) }; X.step(3); plot(); drawBoard();
    X.result(`Кнотэгийн загварыг тохирууллаа: a = ${nf(fit.a, 3)} (оролт ${nf(aIn(), 2)}), tan β = ${nf(fit.tb, 2)} (оролт ${nf(+X.p.tb, 2)}), RMS = ${nf(fit.rms, 1)} мм${fit.g < 0.9 ? `; анхаар: тэвш бүрэн хөгжөөгүй (g = ${nf(fit.g, 2)}) — лав шугамаас ≥ 1.5r давсны дараа дахин хэмжинэ` : ""}.`);
  }
  const Mbest = () => fit ? mdl(fit.a, fit.tb) : Mi();
  function plot() {
    const k = X.p.crv, M = Mi(), g = gy(M, YL, yEff), sg = k === "S" ? -1 : 1, mp = [], fp = [], ep = eps[eps.length - 1];
    for (let x = xa; x <= xb; x += (xb - xa) / 160) { mp.push([x, sg * at(M, x, g)[k]]); if (fit) fp.push([x, sg * at(mdl(fit.a, fit.tb), x, g)[k]]); }
    const meas = ep ? ep.d.filter((d) => d[k] != null).map((d) => [k === "S" || k === "K" ? d.x : d.xm, sg * d[k]]) : [];
    X.plotSet(0, meas); X.plotSet(1, mp); X.plotSet(2, fp);
  }
  function chartCfg() {
    const k = X.p.crv, L = k === "E" ? [[0.5, "#65a30d"], [1.5, "#f59e0b"], [3, "#ea580c"], [6, "#dc2626"]].flatMap(([v, c]) => [{ y: v, n: `+${v}`, c }, { y: -v, n: `−${v}`, c }]) : k === "T" ? [{ y: 5, n: "5 мм/м", c: "#f59e0b" }, { y: -5, c: "#f59e0b" }, { y: 10, n: "10 мм/м", c: "#dc2626" }, { y: -10, c: "#dc2626" }] : [];
    X.chartCfg({ y: CRV[k][0], lines: L });
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); const M = Mbest(), st = stats(M), ob = at(M, +X.p.obj, 1), cl = cls(ob.E);
      txt(c, `Хэв гажилт (${fit ? "тохируулсан" : "оролтын"} загвар, эцсийн тэвш)`, 16, 26, { f: F(22, 800) });
      const pS = [], pE = []; for (let x = xa; x <= xb; x += (xb - xa) / 200) { const v = at(M, x, 1); pS.push([x, -v.S]); pE.push([x, v.E]); }
      gplot(c, 0, 42, W * 0.5, H - 42, [{ pts: pS, c: "#2563eb", w: 3 }], { xl: "x, м", yl: "S, мм", fs: 15, lines: [{ x: 0, c: "#64748b" }, { x: M.Wh, c: "#64748b" }, ...(bld ? [{ x: +X.p.obj, n: "объект", c: "#7c3aed" }] : [])] });
      gplot(c, W * 0.5, 42, W * 0.5, H - 160, [{ pts: pE, c: "#dc2626", w: 3 }], { xl: "x, м", yl: "ε, мм/м", fs: 15, lines: [{ y: 3, c: "#ea580c" }, { y: -3, c: "#ea580c" }, { y: 0, c: "#94a3b8" }] });
      txt(c, `Объект: ε = ${nfs(ob.E, 2)} мм/м, T = ${nfs(ob.T, 1)} мм/м`, W * 0.52, H - 92, { f: F(18, 700) });
      txt(c, `Гэмтлийн анги: ${cl[1]}`, W * 0.52, H - 62, { f: F(20, 800), c: cl[2] }); txt(c, `Хамгаалалтын цул ≥ ${nf(st.pill, 0)} м (γ = ${nf(st.gam, 0)}°)`, W * 0.52, H - 30, { f: F(17, 700), c: "#0f766e" });
    });
  }

  const I = {
    title: "Далд олборлолтын нөлөө: гадаргын суултын тэвш (Кнотегийн арга), налалт, муруйлт, хэвтээ хэв гажилт",
    goal: "Давхаргын зузаан, гүн, лавын өргөнөөс хамаарах <b>гадаргын суултын тэвш</b>-ийг нөлөөллийн функцийн (Кнотэ–Будрик) аргаар тооцоолж, ажиглалтын шугамын давтан нивелирдлэг, зай хэмжилтийн үр дүнтэй харьцуулан <b>хамгийн их суулт, шилжилтийн өнцөг, налалт, муруйлт, хэвтээ суналт/шахалт</b>-ыг тодорхойлох; барилга, зам, шугамын гэмтлийн ангиллыг тогтоож хамгаалалтын цул (бүлээс) үлдээх эсэхийг шийдэх.",
    kit: ["Ажиглалтын шугамын реперүүд (20–25 м алхамтай)", "Нарийвчлалтай нивелир + инвар рейк", "Тахеометр/ган тууз, GNSS", "Олборлолтын төлөвлөгөө, геологийн зүсэлт", "Тооцооны программ", "Барилгын хагарал хэмжигч"],
    theory: "<p><b>Хамгийн их суулт:</b> S<sub>max</sub> = a·m·cos α (a — суултын коэффициент: бүрэн нуралт 0.7–0.9, чигжээстэй 0.1–0.3; m — олборлосон зузаан; α — давхаргын уналт). <b>Гол нөлөөллийн радиус</b> r = H / tan β (tan β ≈ 1.5–2.5).</p>" +
      "<p><b>Нөлөөллийн функц (Кнотэ–Будрик):</b> хагас хавтгай S(x) = (S<sub>max</sub>/2)·[1 + erf(√π·x/r)]; W өргөнтэй лав S(x) = (S<sub>max</sub>/2)·[erf(√π·x/r) − erf(√π·(x − W)/r)]. Налалт T = dS/dx, T<sub>max</sub> = S<sub>max</sub>/r; муруйлт K = d²S/dx², K<sub>max</sub> = ±1.52·S<sub>max</sub>/r².</p>" +
      "<p><b>Хэвтээ шилжилт</b> U = −B·T (S-ийг доош сөрөг гэж авбал; гадарга тэвшний төв рүү шилжинэ), B ≈ 0.4·r (r/√(2π)); <b>хэвтээ хэв гажилт</b> ε = dU/dx, ε<sub>max</sub> ≈ ±0.6·S<sub>max</sub>/r — суналт тэвшний захад, шахалт төвд.</p>" +
      "<p><b>Критик өргөн</b> W<sub>c</sub> ≈ 2r (≈ 1.2–1.4·H): W/H &lt; 1.2 бол дэд критик, S &lt; S<sub>max</sub>. Нөлөөллийн хилийн өнцөг (10 мм-ийн хил) γ ≈ 55–65° хэвтээгээс. Уналттай давхаргад тэвш уналтын зүг шилжинэ (θ = 90° − 0.6·α). Хугацаа: S(t) = S<sub>эцсийн</sub>·(1 − e<sup>−c·t</sup>).</p>" +
      "<p><b>Гэмтлийн анги</b> (ε, мм/м): &lt; 0.5 үл мэдэгдэх, 0.5–1.5 бага, 1.5–3 дунд, 3–6 ноцтой, &gt; 6 маш ноцтой; налалтын хязгаар 5–10 мм/м. <b>Хамгаалалтын цул</b> = объектын өргөн + 2·H·cot γ.</p>",
    safety: "Суултын бүсэд хагарал, цөмрөлт үүсэх аюултай — хашиж тэмдэглэх; далд ажилд дээврийн удирдлага; ажиглалтын үед хөдөлгөөнт тоног төхөөрөмжөөс зайтай байх.",
    steps: ["Давхаргын гүн, зузаан, лавын хэмжээ, дээвэр удирдах аргыг оруулна", "Олборлолт урагшлах тутам ажиглалтын шугамын реперүүдийг давтан нивелирдэж суултыг бүртгэнэ", "Суултын муруйгаас налалт, муруйлт, хэвтээ хэв гажилтыг тооцоолно", "Кнотегийн загварыг (a, tan β) хэмжилтэд тохируулна", "Гадаргын объектын байрлал дахь хэв гажилтаар гэмтлийн ангиллыг тогтооно", "Хамгаалалтын цул, чигжээсийн хувилбарыг харьцуулна"],
    params: [
      { k: "H", n: "Гүн H", u: "м", min: 50, max: 800, step: 10, v: 300 },
      { k: "m", n: "Олборлосон зузаан m", u: "м", min: 1, max: 6, step: 0.1, v: 2.8 },
      { k: "W", n: "Лавын өргөн W", u: "м", min: 50, max: 600, step: 10, v: 250 },
      { k: "adv", n: "Лавын урагшлалт", u: "м", min: 0, max: 1500, step: 10, v: 0 },
      { k: "roof", n: "Дээвэр удирдах арга", opts: Object.entries(ROOF).map(([k, v]) => [k, v[0]]), v: "cave" },
      { k: "tb", n: "tan β", min: 1.2, max: 3, step: 0.05, v: 2 },
      { k: "dip", n: "Давхаргын уналт α", u: "°", min: 0, max: 30, step: 1, v: 0 },
      { k: "obj", n: "Объектын байрлал (лавын захаас)", u: "м", min: -300, max: 300, step: 5, v: 0 },
      { k: "sn", n: "Хэмжилтийн шуугиан", u: "мм", min: 1, max: 10, step: 0.5, v: 2 },
      { k: "crv", n: "Графикийн муруй", opts: Object.entries(CRV).map(([k, v]) => [k, v[0]]), v: "S" },
    ],
    actions: [{ k: "adv", n: "Лав урагшлуулах (дарж байх)", hold: true, icon: "play" }, { k: "surv", n: "Шугам нивелирдэх (эпох)", pri: true, icon: "eye" }, { k: "fit", n: "Загвар тохируулах", icon: "zap" }, { k: "bld", n: "Барилга байрлуулах", icon: "plus" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Шугамын дагуух зай, м", y: "Суулт S, мм (доош)", type: "line", series: [{ n: "Хэмжилт (сүүлийн эпох)", c: "#0f172a" }, { n: "Кнотэ (оролт)", c: "#2563eb" }, { n: "Тохируулсан", c: "#16a34a" }] },
    cols: ["Репер", "x, м", "S, мм", "T, мм/м", "K, 1/км", "ε, мм/м"],
    view: { pos: [0.4, 9.6, 14.6], target: [0, 1.7, 0] },
    reset() {
      R = rng(seed); aT = aIn() * (1 + 0.15 * (2 * R() - 1)); tbT = +X.p.tb * (1 + 0.15 * (2 * R() - 1)); const rr = rng(seed + 5); rubY = Array.from({ length: 900 }, () => [rr(), rr() * YL]).sort((p, q) => p[1] - q[1]);
      t = 0; yEff = +X.p.adv; eps = []; fit = null; bld = false; staffI = 0; X.clearRows(); X.result(null); frame(); update(); placeLevel(); chartCfg(); X.plotClear(); plot(); drawBoard();
    },
    onParam(k) {
      if (k === "crv") { chartCfg(); plot(); return; }
      if (k === "roof" || k === "tb") { const rr = rng(seed); aT = aIn() * (1 + 0.15 * (2 * rr() - 1)); tbT = +X.p.tb * (1 + 0.15 * (2 * rr() - 1)); fit = null; }
      if (k === "sn") return;
      if (k === "adv") { dirty = true; return; }
      if (k === "obj") { frame(); if (!bld) X.note("«Барилга байрлуулах» дарж объектыг тавина"); }
      else { frame(); eps = []; fit = null; X.clearRows(); X.step(0); }
      update(); placeLevel(); plot(); drawBoard();
    },
    onAction(k, down) {
      if (k === "adv") hold = !!down;
      else if (k === "surv") survey();
      else if (k === "fit") doFit();
      else if (k === "bld") { bld = true; dirty = true; update(); drawBoard(); X.step(4); const M = Mbest(), v = at(M, +X.p.obj, 1), c = cls(v.E), st = stats(M);
        X.result(`Объект (x = ${X.p.obj} м): эцсийн тэвшинд ε = ${nfs(v.E, 2)} мм/м, T = ${nfs(v.T, 1)} мм/м, K = ${nfs(v.K, 3)} 1/км → гэмтлийн анги <b>${c[1]}</b>${Math.abs(v.T) > 5 ? ", налалт 5 мм/м-ээс их" : ""}. Хамгаалалтын цулын өргөн ≥ ${nf(st.pill, 0)} м${M.a > 0.3 ? `; чигжээс (a ≈ 0.2) хэрэглэвэл хэв гажилт ≈ ${nf(0.2 / M.a * 100, 0)} % болж буурна` : ""}.`); }
      else if (k === "rec") { const ep = eps[eps.length - 1]; if (!ep) { X.note("Эхлээд эпох хэмжинэ", true); return; } const mx = (key) => ep.d.reduce((a, d) => d[key] != null && Math.abs(d[key]) > Math.abs(a) ? d[key] : a, 0);
        X.row([`Эпох ${eps.length}`, `t ${nf(ep.t, 0)} хон`, nf(mx("S"), 0), nf(mx("T"), 2), nf(mx("K"), 3), nf(mx("E"), 2)]); X.step(5); }
    },
    tick(dt) {
      const dtd = dt * (hold ? 6 : 3), adv = +X.p.adv;
      if (hold && adv < 1500) { X.setParam("adv", Math.min(1500, Math.round((adv + RATE * dtd) * 10) / 10)); dirty = true; }
      if (Math.abs(+X.p.adv - yEff) > 0.05 || hold) { yEff += (+X.p.adv - yEff) * (1 - Math.exp(-CT * dtd)); t += dtd; dirty = true; }
      if (dirty && ug(dt)) { update(); placeLevel(); plot(); }
      const zf = zOf(+X.p.adv); if (shr.visible) { const M = Mi(), u = 0.5 + 0.45 * Math.sin(t * 0.8), x = sx(u * M.Wh); shr.position.set(x, yRoof(wx(x)) - X.p.m * EV() + 0.05, zf - 0.13); }
    },
    read() {
      const Mp = Mi(), M = Mbest(), sp = stats(Mp), sb = fit ? stats(M) : sp, ep = eps[eps.length - 1], so = ep ? Math.max(...ep.pts.map((p) => p.S)) : null, WH = Mp.Wh / Mp.H, ob = at(M, +X.p.obj, 1), c = cls(ob.E);
      return [["t / лав / хоцрол", `${nf(t, 0)} хон / ${nf(+X.p.adv, 0)} м / ${nf(+X.p.adv - yEff, 0)} м`], ["S_max прогноз / ажигласан", `${nf(sp.S, 0)} / ${so == null ? "—" : nf(so, 0)}`, "мм"],
        ["W/H", `${nf(WH, 2)} (${WH < 1.2 ? "дэд критик" : WH < 1.4 ? "критик" : "супер критик"})`], ["r = H/tan β", nf(M.r, 0), "м"], ["Хилийн өнцөг γ (10 мм)", nf(sb.gam, 1), "°"],
        ["T_max", nf(sb.T, 2), "мм/м"], ["K_max (+ / −)", `${nf(sb.Kp, 3)} / ${sgn(sb.Kn, 3)}`, "1/км"], ["ε_max (+ / −)", `${nf(sb.Ep, 2)} / ${sgn(sb.En, 2)}`, "мм/м"],
        ["Объектод T / ε", `${nfs(ob.T, 2)} / ${nfs(ob.E, 2)}`, "мм/м"], ["Гэмтлийн анги", c[1]], ["Хамгаалалтын цул", nf(sb.pill, 0), "м"], ["Тохируулга a / tan β", fit ? `${nf(fit.a, 3)} / ${nf(fit.tb, 2)} (RMS ${nf(fit.rms, 1)} мм)` : "—"]];
    },
    busy: () => hold || Math.abs(+X.p.adv - yEff) > 0.5,
    snap: () => ({ seed, t, yEff, bld, eps: eps.map((e) => ({ t: e.t, adv: e.adv, yE: e.yE, pts: e.pts.map((p) => [p.x, +p.S.toFixed(2), +(p.dL ?? 0).toFixed(2)]) })), fit }),
    load(s) {
      if (!s) return; seed = +s.seed || seed; I.reset(); t = +s.t || 0; yEff = +s.yEff || 0; bld = !!s.bld; fit = s.fit || null;
      eps = (s.eps || []).map((e) => { const ep = { t: e.t, adv: e.adv, yE: e.yE, pts: e.pts.map(([x, S, dL]) => ({ x, S, dL })) }; deriv(ep); return ep; });
      dirty = true; update(); placeLevel(); plot(); drawBoard();
    },
  };
  const ug = gate(6);
  shadow(lv.g); shadow(house);
  return I;
};

/* ======================= msv.defo — ил уурхайн хажуугийн мониторинг: призм, хурд, TARP, Фукузоно ======================= */
MS.defo = (X) => {
  const SCN = { stable: "Тогтвортой (зөвхөн шуугиан)", regr: "Регрессив (борооны дараа саарна)", prog: "Прогрессив нуралт", blast: "Тэсэлгээний алхамт шилжилт" };
  const ATM = { none: "Засваргүй", met: "Станцын цаг уурын засвар", ref: "Жишиг призмээр засах" };
  const LVL = [["Хэвийн", "#16a34a"], ["Анхаарал", "#ca8a04"], ["Түгшүүр (ажил хязгаарлах)", "#ea580c"], ["НҮҮЛГЭХ", "#dc2626"]];
  const TMAX = 30, PL = 33 * D2R, AZ = 280 * D2R, MV = [Math.cos(PL) * Math.sin(AZ), Math.cos(PL) * Math.cos(AZ), -Math.sin(PL)]; // хөдөлгөөний чиглэл (E, N, H)
  const PROF = [[-0.5, 0], [-0.5, 0.15], [-0.22, 0.9], [0.33, 0.9], [0.61, 1.65], [1.16, 1.65], [1.44, 2.4], [1.99, 2.4], [2.27, 3.15], [2.82, 3.15], [3.1, 3.9], [7.9, 3.9], [7.9, 0]];
  const BLK = [[0.33, 0.9], [0.61, 1.65], [1.16, 1.65], [1.44, 2.4], [1.99, 2.4], [2.27, 3.15], [2.82, 3.15], [3.1, 3.9], [4.95, 3.9]];
  const LOWP = [[-0.5, 0], [-0.5, 0.15], [-0.22, 0.9], [0.33, 0.9], [4.95, 3.9], [7.9, 3.9], [7.9, 0]];
  const LVC = LVL.map((l) => X.col(l[1])), ZB0 = -1.2, ZB1 = 1.4, DIR = new T.Vector3(-4.62, -3.0, 0).normalize(), STN = new T.Vector3(-6.75, 3.01, 0.3);
  let seed = seed0(), R = rng(seed);

  /* ---- 3D ---- */
  const ext = (pts, z0, z1, c, o) => { const s = new T.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }); g.translate(0, 0, z0); return new T.Mesh(g, typeof c === "string" ? X.mat(c, o || { r: 0.95, flat: true }) : c); };
  X.add(X.box(15.8, 0.15, 6.9, "#7c6a55", { r: 0.95 }), 0, 0, 0);
  const wallL = ext(PROF, -3.4, ZB0, "#8b6f55"), wallR = ext(PROF, ZB1, 3.4, "#8b6f55"), wallM = ext(LOWP, ZB0, ZB1, "#7a604a"); [wallL, wallR, wallM].forEach((m) => X.add(m)); X.tag(wallL, "Ил уурхайн хажуу (мөр, тавцан)"); X.tag(wallM, "Гулсалтын хавтгай (тогтвортой суурь)");
  const blkMat = own(X, "#a0785a", { r: 0.9, flat: true, e: "#000000", ei: 0 }), blkG = new T.Group(); X.add(blkG);
  const blk = ext(BLK, ZB0 + 0.01, ZB1 - 0.01, blkMat); blkG.add(blk); X.tag(blk, "Тогтворгүй блок (гулсалтын хавтгай дээр)");
  const rim = X.box(2.3, 2.2, 6.9, "#8b6f55", { r: 0.95 }); X.add(rim, -6.75, 0, 0); X.tag(rim, "Эсрэг талын ирмэг (багажийн байр)");
  // хамгаалалтын байр, тулгуур, робот тахеометр
  const shel = new T.Group(); X.add(shel, -6.85, 2.2, 0.3);
  [[0.05, 1.05, 1.2, -0.5, 0], [0.9, 1.05, 0.05, -0.05, -0.6], [0.9, 1.05, 0.05, -0.05, 0.6]].forEach(([w, h, d, x, z]) => { const m = X.box(w, h, d, "#e2e8f0", { r: 0.6 }); m.position.set(x, 0, z); shel.add(m); });
  { const rf = X.box(1.1, 0.06, 1.35, "#475569", { r: 0.5 }); rf.position.set(-0.05, 1.05, 0); shel.add(rf); const pil = X.cyl(0.13, 0.15, 0.55, "#cbd5e1", { r: 0.8 }); pil.position.set(0.1, 0, 0); shel.add(pil); }
  const ts = totalStation(X, { robot: true, tripod: false, h: 0.55 }); ts.g.scale.setScalar(0.75); ts.g.position.set(0.1, 0.1375, 0); shel.add(ts.g); X.tag(ts.g, "Робот тахеометр (0.5″, 0.6 мм + 1 ppm) тулгуур дээр");
  const met = new T.Group(); met.add(X.cyl(0.012, 0.012, 0.6, "#94a3b8", { m: 0.6 })); const mh = X.box(0.08, 0.1, 0.08, "#f8fafc"); mh.position.y = 0.6; met.add(mh); X.add(met, -7.5, 3.3, 0.9); X.tag(met, "Цаг уурын мэдрэгч (T, P)");
  const scr = X.screen(0.9, 0.5, { px: 300, bg: "#052e16" }); scr.mesh.position.set(-0.05, 0.55, 0.63); shel.add(scr.mesh); X.tag(scr.mesh, "Мониторингийн дэлгэц (TARP)");
  const beam = beamMesh(X, 0.01, "#ff2d2d", 0.75); beam.visible = false; X.add(beam);
  // призмүүд
  const prism = (c) => { const g = new T.Group(); g.add(X.cyl(0.012, 0.012, 0.22, "#9ca3af", { m: 0.6 })); const h = X.cyl(0.05, 0.05, 0.035, c, { r: 0.4 }); h.rotation.z = Math.PI / 2; h.position.y = 0.24; g.add(h); const gl = X.cyl(0.036, 0.036, 0.037, "#c0d6e4", { m: 0.9, r: 0.08, e: "#7dd3fc", ei: 0.35 }); gl.rotation.z = Math.PI / 2; gl.position.set(-0.002, 0.24, 0); g.add(gl); return g; };
  const PR = []; [[1.02, 1.65], [1.85, 2.4], [2.68, 3.15]].forEach(([x, y], r) => [-2.5, -0.7, 0.6, 2.5].forEach((z, c) => { const b = c === 1 || c === 2; PR.push({ id: `P${r * 4 + c + 1}`, x, y, z, b, f: b ? [0.7, 0.85, 1][r] : 0.02 + 0.01 * r }); }));
  PR.push({ id: "R1", x: 7.2, y: 3.9, z: -2.8, b: false, f: 0, ref: true }, { id: "R2", x: 6.9, y: 3.9, z: 2.9, b: false, f: 0, ref: true });
  const NP = PR.length, arrG = new T.ConeGeometry(0.035, 0.09, 10);
  PR.forEach((p) => { p.g = prism(p.ref ? "#16a34a" : p.b ? "#f59e0b" : "#e11d48"); p.g.position.set(p.x, p.y, p.z); (p.b ? blkG : X.g).add(p.g); X.tag(p.g, `Призм ${p.id}${p.ref ? " (жишиг, тогтвортой)" : p.b ? " (тогтворгүй блок дээр)" : ""}`);
    if (p.b) { p.sh = seg(rod(X, 0.012, "#dc2626", { e: "#dc2626", ei: 0.4 }), 0, 0, 0, 0.01, 0, 0); p.cn = new T.Mesh(arrG, X.mat("#dc2626", { e: "#dc2626", ei: 0.4 })); blkG.add(p.sh, p.cn); }
    if (["P6", "P9", "P10", "R1"].includes(p.id)) p.lbl = X.label(p.id, p.g); });
  // радар, автосамосвал
  const radar = new T.Group(); X.add(radar, -4.3, 0.15, -2.4); radar.add(X.box(0.9, 0.22, 0.45, "#e5e7eb", { r: 0.5 })); for (const x of [-0.25, 0.25]) for (const z of [-0.25, 0.25]) { const w = X.cyl(0.08, 0.08, 0.05, "#111827"); w.rotation.x = Math.PI / 2; w.position.set(x, 0.0, z); radar.add(w); }
  const mast = X.cyl(0.025, 0.025, 0.55, "#64748b", { m: 0.6 }); mast.position.y = 0.22; radar.add(mast); const dish = new T.Group(); dish.position.y = 0.8; radar.add(dish); const dp = X.box(0.06, 0.3, 0.5, "#f8fafc", { r: 0.4 }); dp.position.y = -0.15; dish.add(dp); X.tag(radar, "Налуугийн радар (SSR) чиргүүл дээр");
  const truck = (c) => { const g = new T.Group(); const ch = X.box(0.72, 0.12, 0.4, "#374151", { m: 0.4 }); ch.position.y = 0.1; g.add(ch); const bd2 = X.box(0.48, 0.18, 0.42, c, { r: 0.5 }); bd2.position.set(-0.1, 0.22, 0); bd2.rotation.z = -0.05; g.add(bd2); const cab = X.box(0.18, 0.16, 0.2, c, { r: 0.5 }); cab.position.set(0.26, 0.22, 0.09); g.add(cab);
    for (const x of [-0.24, -0.08, 0.26]) for (const z of [-0.2, 0.2]) { const w = X.cyl(0.085, 0.085, 0.07, "#111827", { r: 0.9 }); w.rotation.x = Math.PI / 2; w.position.set(x, 0.085, z); g.add(w); } return g; };
  const trucks = [truck("#facc15"), truck("#fbbf24")]; trucks.forEach((tk, i) => { X.add(tk, -2 - i * 1.5, 0.15, -1.2 + i * 2.2); X.tag(tk, "Автосамосвал (улын ажил)"); });
  const ov = X.overlay({ title: "Хурд (TARP) ба урвуу хурд 1/v", w: 330, h: 330 });
  const lblB = X.label("", blkG, { cls: "big" });
  shadow(shel); shadow(radar); trucks.forEach(shadow);

  /* ---- загвар ---- */
  let tf = 20, NC = 0, Tc = null, D = null, V = null, t = 0, run = false, rains = [], evac = null, fitR = null, failed = false, failT = 0, slide = 0, nextK = 0, sweep = 0, swT = 0, crit = 9, outcome = null;
  const ton = 6, von = 1.2;
  const dtc = () => +X.p.dtc / 1440, maxC = () => Math.ceil(TMAX / dtc()) + 2;
  function alloc() { NC = maxC(); Tc = new Float32Array(NC); D = Array.from({ length: NP }, () => new Float32Array(NC * 3)); V = Array.from({ length: NP }, () => new Float32Array(NC)); nextK = 0; }
  function dTrue(tt) { // тогтворгүй блокийн бодит шилжилт (мм), хөдөлгөөний чиглэлд
    const sc = X.p.sc; let d = 0;
    for (const tr of rains) if (tt > tr) d += 18 * 2.5 * (1 - Math.exp(-(tt - tr) / 2.5));
    if (sc === "stable") return d * 0.3 + 0.12 * tt;
    if (sc === "regr") { d += 0.4 * tt; if (tt > 5) d += 22 * 3 * (1 - Math.exp(-(tt - 5) / 3)); return d; }
    if (sc === "blast") { d += 0.3 * tt; for (const tb of [4, 11, 18]) if (tt > tb) d += 12 + 5 * 1.2 * (1 - Math.exp(-(tt - tb) / 1.2)); return d; }
    const al = +X.p.al, p = 1 / (al - 1), T1 = tf - ton; d += von * Math.min(tt, ton); // прогрессив: Войтын хууль
    if (tt > ton) { const tt2 = Math.min(tt, tf - 1e-3); d += Math.abs(p - 1) < 1e-6 ? von * T1 * Math.log(T1 / (tf - tt2)) : von * T1 ** p * (T1 ** (1 - p) - (tf - tt2) ** (1 - p)) / (1 - p); }
    return d;
  }
  const vTrue = (tt) => (dTrue(tt + 0.01) - dTrue(tt - 0.01)) / 0.02;
  const ins = () => X.p.ins === "1" ? { a: 1.0, b: 1.5, s: 1.0 } : { a: 0.6, b: 1.0, s: 0.5 };
  function los(p) { const dx = p.x - STN.x, dy = p.y - STN.y, dz = p.z - STN.z, L = Math.hypot(dx, dy, dz); const u = [dx / L, -dz / L, dy / L], hz = Math.hypot(u[0], u[1]) || 1, h = [u[1] / hz, -u[0] / hz, 0]; return { u, h, v: [h[1] * u[2] - h[2] * u[1], h[2] * u[0] - h[0] * u[2], h[0] * u[1] - h[1] * u[0]], k: L / 9 }; }
  PR.forEach((p) => (p.los = los(p)));
  function cycle(k) { // k-р циклийн хэмжилт: призм бүрийн ΔE, ΔN, ΔH (мм, тэг хэмжилтээс)
    const tt = k * dtc(), rr = rng((seed * 31 + k * 7919) >>> 0), I = ins(), atm = X.p.atm, Dm = +X.p.D, ph = TAU * (tt - 0.375);
    const ppm0 = 8 * Math.sin(ph) + 1.0 * gss(rr), rv0 = 5 * Math.sin(TAU * (tt - 0.4)) + 1.0 * gss(rr), rh0 = 1.5 * Math.sin(TAU * (tt - 0.3)) + 0.4 * gss(rr);
    const kf = atm === "ref" ? [0.05, 0.08] : atm === "met" ? [0.15, 0.85] : [1, 1], dt0 = dTrue(Math.min(tt, failed ? failT : tt));
    Tc[k] = tt;
    for (let i = 0; i < NP; i++) {
      const p = PR[i], L = p.los, Di = Dm * (p.ref ? 1.25 : 1) * (0.9 + 0.1 * L.k);
      if (failed && p.b && tt >= failT) { D[i][k * 3] = D[i][k * 3 + 1] = D[i][k * 3 + 2] = NaN; V[i][k] = NaN; continue; }
      const eD = (I.a + I.b * Di / 1000) * gss(rr) + kf[0] * ppm0 * Di / 1000 * (atm === "ref" ? 1 : 1) + (atm === "ref" ? 0.3 * gss(rr) * Di / 1000 : 0);
      const eH = Di * 1000 * (I.s * gss(rr) + kf[0] * rh0 * (atm === "met" ? 1 : 1)) / RHO, eV = Di * 1000 * (I.s * gss(rr) + kf[1] * rv0) / RHO;
      const dd = p.b ? dt0 * p.f : dt0 * p.f * 0.05 + (p.ref ? 0 : 0.03 * tt);
      for (let c = 0; c < 3; c++) D[i][k * 3 + c] = dd * MV[c] + eD * L.u[c] + eH * L.h[c] + eV * L.v[c];
      if (k === 0) continue;
      V[i][k] = vel(i, k);
    }
    if (k === 0) for (let i = 0; i < NP; i++) for (let c = 0; c < 3; c++) D[i][c] = 0;
  }
  const ds = (i, k) => D[i][k * 3] * MV[0] + D[i][k * 3 + 1] * MV[1] + D[i][k * 3 + 2] * MV[2]; // хажуугийн уналтын дагуух бүрдэл
  function vel(i, k) { // гөлгөршүүлсэн хурд (мм/хон): цонхон дахь шугаман регресс
    const w = X.p.win / 24, t1 = Tc[k]; let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (let j = k; j >= 0 && Tc[j] >= t1 - w - 1e-6; j--) { const y = ds(i, j); if (!Number.isFinite(y)) continue; const x = Tc[j] - t1; n++; sx += x; sy += y; sxx += x * x; sxy += x * y; }
    const d = n * sxx - sx * sx; return n >= 3 && d > 0 ? (n * sxy - sx * sy) / d : NaN;
  }
  function advance(tEnd) { const dc = dtc(); while (nextK < NC && nextK * dc <= tEnd + 1e-9) { if (!failed && X.p.sc === "prog" && nextK * dc >= tf) fail(); cycle(nextK++); } }
  function fail() { failed = true; failT = tf; slide = 0.001; const ok = evac != null && evac < tf; outcome = ok ? { ok: true, lead: tf - evac } : { ok: false };
    X.note(ok ? `Нуралт! t = ${nf(tf, 2)} хон — хүн, техникийг ${nf((tf - evac) * 24, 1)} цагийн өмнө гаргасан ✓` : "НУРАЛТ! Хүн, техник аюулын бүсэд үлдсэн ✗", !ok);
    X.result(ok ? `<b>Нуралт t<sub>f</sub> = ${nf(tf, 2)} хон.</b> Нүүлгэлт ${nf((tf - evac) * 24, 1)} цагийн өмнө — ${tf - evac > 4 ? "хэт эрт (үйлдвэрлэлийн алдагдал)" : "оновчтой"} ✓.` : `<b>Нуралт t<sub>f</sub> = ${nf(tf, 2)} хон — нүүлгэлт хийгээгүй/оройтсон ✗.</b> 1/v–t графикаар урьдчилан таамаглах ёстой байсан.`); }
  const lastK = () => Math.max(0, nextK - 1);
  function critI() { // шийдвэрлэх призм: хамгийн их хуримтлагдсан шилжилттэй (жишиг призмээс бусад)
    if (failed) return 9; let b = 9, bv = -Infinity; const k = lastK(); for (let i = 0; i < NP; i++) { if (PR[i].ref) continue; const v = ds(i, k); if (Number.isFinite(v) && v > bv) { bv = v; b = i; } } return b; }
  function level(v, a) { if (!Number.isFinite(v)) return 0; if (v >= X.p.tB || (v >= X.p.tA && a > 0.5)) return 3; if (v >= X.p.tA) return 2; if (v >= 2) return 1; return 0; }
  function stat(i) { // призмийн одоогийн байдал
    const k = lastK(), E = D[i][k * 3], N = D[i][k * 3 + 1], H = D[i][k * 3 + 2], v = V[i][k], w = X.p.win / 24, kb = Math.max(0, k - Math.round(w / dtc())), v0 = V[i][kb], a = (v - v0) / Math.max(w, 1e-3);
    const dE = E - D[i][kb * 3], dN = N - D[i][kb * 3 + 1], dH = H - D[i][kb * 3 + 2], hz = Math.hypot(dE, dN);
    return { E, N, H, d: Math.hypot(E, N, H), s: ds(i, k), v, a, az: n360(Math.atan2(dE, dN) * R2D), pl: Math.atan2(-dH, hz) * R2D, lv: level(v, a) };
  }
  function sigma() { const I = ins(), Dm = +X.p.D; return { D: I.a + I.b * Dm / 1000, X: Dm * 1000 * I.s / RHO, atm: X.p.atm === "none" ? Dm / 1000 * 10 : X.p.atm === "met" ? Dm / 1000 * 2 : Dm / 1000 * 0.5 }; }
  function fitInv() {
    const i = critI(), k = lastK(), fw = +X.p.fw, pts = [];
    for (let j = k; j > 0 && Tc[j] >= Tc[k] - fw; j--) { const v = V[i][j]; if (Number.isFinite(v) && v > 0.3) pts.push([Tc[j], 1 / v]); }
    if (pts.length < 6) { X.note("Тохируулах цонхонд хангалттай хурдны өгөгдөл алга (v > 0.3 мм/хон)", true); return; }
    const L = X.linfit(pts); if (!L || !(L.a < 0)) { fitR = { i, pts, L, tf: null }; X.note("1/v буурахгүй байна — хурдсалт алга (регрессив / тогтвортой)"); X.step(5); drawOv(); return; }
    const n = pts.length, mx = pts.reduce((s, p) => s + p[0], 0) / n, sxx = pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0), se = Math.sqrt(pts.reduce((s, p) => s + (p[1] - (L.a * p[0] + L.b)) ** 2, 0) / Math.max(1, n - 2));
    const t0 = -L.b / L.a, st = se / Math.abs(L.a) * Math.sqrt(1 / n + (t0 - mx) ** 2 / sxx);
    fitR = { i, pts, L, tf: t0, sd: st }; X.step(5); drawOv();
    X.result(`Фукузоногийн урвуу хурд (α = 2 гэж үзэв): 1/v = ${nf(L.b, 3)} ${L.a < 0 ? "−" : "+"} ${nf(Math.abs(L.a), 4)}·t (R² = ${nf(L.r2, 3)}), ${PR[i].id} → таамагласан нуралт <b>t<sub>f</sub> = ${nf(t0, 2)} ± ${nf(2 * st, 2)} хон</b>, үлдсэн хугацаа ${nf((t0 - t) * 24, 1)} цаг.${Math.abs(X.p.al - 2) > 0.15 ? ` α = ${X.p.al} ≠ 2 үед 1/v–t муруй тул шугаман экстраполяц хазайлттай.` : ""}`);
  }

  /* ---- харуулах ---- */
  function plot() {
    const k = lastK(), step = Math.max(1, Math.ceil(nextK / 500)), ids = [9, 5, 8, NP - 2];
    ids.forEach((i, si) => { const pts = []; for (let j = 0; j < nextK; j += step) { const v = ds(i, j); if (Number.isFinite(v)) pts.push([+Tc[j].toFixed(3), +v.toFixed(2)]); } X.plotSet(si, pts); });
    return k;
  }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H, i = critI(), k = lastK(), vp = [], ip = [], step = Math.max(1, Math.ceil(nextK / 400));
    for (let j = 1; j < nextK; j += step) { const v = V[i][j]; if (Number.isFinite(v)) { vp.push([Tc[j], v]); if (v > 0.3) ip.push([Tc[j], 1 / v]); } }
    c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); const tx = Math.max(5, t + 0.5), vmax = Math.max(X.p.tB * 1.3, ...vp.map((p) => p[1]).slice(-200), 5);
    txt(c, `${PR[i].id}: хурд, мм/хон`, 8, 12, { f: F(13, 800) });
    gplot(c, 0, 20, W, H / 2 - 20, [{ pts: vp, c: "#1d4ed8", w: 2 }], { xr: [0, tx], yr: [Math.min(0, ...vp.map((p) => p[1]).slice(-200)), vmax], fs: 11, xl: "t, хон",
      under: (sx, sy, X0, Y0, pw) => { [[0, 2, "#dcfce7"], [2, X.p.tA, "#fef9c3"], [X.p.tA, X.p.tB, "#ffedd5"], [X.p.tB, vmax * 2, "#fee2e2"]].forEach(([a, b, col]) => { c.fillStyle = col; const y1 = sy(Math.min(b, vmax)), y0 = sy(Math.max(a, 0)); c.fillRect(X0, y1, pw, y0 - y1); }); } });
    txt(c, "1/v, хон/мм — Фукузоно", 8, H / 2 + 6, { f: F(13, 800) });
    const S = [{ pts: ip.slice(-400), c: "#7c3aed", w: 0, line: false, dots: 1.6 }], ln = [];
    if (fitR && fitR.L) { const t1 = fitR.tf && fitR.tf > fitR.pts[fitR.pts.length - 1][0] ? fitR.tf : tx, a = fitR.L.a, b = fitR.L.b, t0 = fitR.pts[fitR.pts.length - 1][0]; S.push({ pts: [[t0, a * t0 + b], [t1, a * t1 + b]], c: "#dc2626", w: 2.5, dash: [6, 4] }); if (fitR.tf) ln.push({ x: fitR.tf, n: `t_f ≈ ${nf(fitR.tf, 1)}`, c: "#dc2626" }); }
    if (failed) ln.push({ x: failT, n: "нуралт", c: "#0f172a" }); if (evac != null) ln.push({ x: evac, n: "нүүлгэлт", c: "#16a34a" });
    const ymax = Math.max(0.2, ...ip.slice(-300).map((p) => p[1])); gplot(c, 0, H / 2 + 14, W, H / 2 - 14, S, { xr: [0, Math.max(tx, (fitR?.tf || 0) + 0.5)], yr: [0, Math.min(ymax, 3)], fs: 11, xl: "t, хон", lines: ln });
  }
  function drawScr() { const i = critI(), s = stat(i), L = LVL[failed ? 3 : s.lv]; scr.set((c, W, H) => { c.fillStyle = L[1]; c.fillRect(0, 0, W, H); txt(c, failed ? "НУРАЛТ" : L[0], W / 2, H * 0.3, { f: F(30, 800), c: "#fff", a: "center" }); txt(c, `${PR[i].id}: v = ${nf(s.v, 1)} мм/хон`, W / 2, H * 0.62, { f: FM(22), c: "#fff", a: "center" }); txt(c, `t = ${nf(t, 2)} хон${evac != null ? " · НҮҮЛГЭСЭН" : ""}`, W / 2, H * 0.85, { f: FM(18), c: "#f8fafc", a: "center" }); }); }
  const _q = new T.Quaternion(), _a = new T.Vector3();
  function pose() {
    const s9 = stat(9), d = Number.isFinite(s9.s) ? Math.max(0, s9.s) : 0, ex = 0.0025, off = failed ? 0.0025 * dTrue(failT) + 1.6 * ease(slide) : d * ex;
    blkG.position.set(DIR.x * off, DIR.y * off, 0); blkG.rotation.z = failed ? 0.25 * ease(slide) : 0;
    const lv = failed ? 3 : stat(critI()).lv; blkMat.emissive.copy(LVC[lv]); blkMat.emissiveIntensity = lv >= 2 ? 0.25 + 0.15 * Math.sin(t * 20) : lv === 1 ? 0.12 : 0;
    PR.forEach((p, i) => { if (!p.b) return; const st = stat(i), L = clamp((Number.isFinite(st.s) ? st.s : 0) * 0.004, 0.02, 1.1), x0 = p.x, y0 = p.y + 0.3; _a.copy(DIR); seg(p.sh, x0, y0, p.z, x0 + _a.x * L, y0 + _a.y * L, p.z); p.cn.position.set(x0 + _a.x * (L + 0.04), y0 + _a.y * (L + 0.04), p.z); _q.setFromUnitVectors(UP, _a); p.cn.quaternion.copy(_q); p.sh.visible = p.cn.visible = !failed; });
    setL(lblB, failed ? "Блок нурсан" : `${PR[9].id}: ${nf(s9.s, 0)} мм · ${nf(s9.v, 1)} мм/хон`);
  }

  const I = {
    title: "Ил уурхайн хажуугийн тогтворжилтын мониторинг: призмийн автомат хэмжилт, хурдны шинжилгээ, урвуу хурдны аргаар нуралтын хугацааг таамаглах",
    goal: "Робот тахеометрээр хажуугийн призмүүдийг тогтмол давтамжаар хэмжиж <b>шилжилт–хугацааны муруй</b>, шилжилтийн вектор, <b>хурд, хурдатгал</b>-ыг тооцоолох; хэмжилтийн нарийвчлал, агаарын нөлөөг үнэлж бодит хөдөлгөөнийг шуугианаас ялгах; дохиоллын түвшин (TARP) тогтоож, хурдсаж буй хөдөлгөөнд <b>урвуу хурдны арга (Фукузоно)</b>-аар нуралтын хугацааг таамаглан хүн, техникийг гаргах шийдвэр гаргах.",
    kit: ["Робот тахеометр (0.5″, 0.6 мм + 1 ppm) хамгаалалтын байранд, тулгуур дээр", "Мониторингийн призм 20–40 ш, жишиг (тогтвортой) призм", "Цаг уурын мэдрэгч", "Налуугийн радар (SSR)", "GNSS мэдрэгч", "Хагарал хэмжигч, экстензометр", "Мониторингийн программ, дохиолол"],
    theory: "<p><b>3D шилжилт</b> d = √(ΔE² + ΔN² + ΔH²); хажуугийн уналтын чиглэлд проекцлон бүрдлийг олно. Векторын уналт (plunge) ба хажуугийн налууг харьцуулна: хавтгай гулсалт ≈ бүтцийн хавтгайтай параллель, хөмрөлт — оройд илүү хэвтээ/гадагш.</p>" +
      "<p><b>Нарийвчлал:</b> σ<sub>D</sub> = a + b·D (ppm нь T, P-ийн градиентаас: 1 ppm/°C); хөндлөн σ = D·σ<sub>өнцөг</sub>/ρ″ (1000 м × 0.5″ = 2.4 мм); рефракц 5–10″ хүрч өдрийн мөчлөгөөр 25–50 мм алдаа өгнө → жишиг призм, шөнийн/дундажласан өгөгдөл хэрэглэнэ.</p>" +
      "<p><b>Хурд</b> v = Δd/Δt (цонхоор гөлгөршүүлсэн), хурдатгал. Мөлхөлтийн үе: анхдагч (саардаг), хоёрдогч (тогтвортой), гуравдагч (хурдсах).</p>" +
      "<p><b>Фукузоно:</b> 1/v = [A·(α − 1)]<sup>1/(α − 1)</sup>·(t<sub>f</sub> − t)<sup>1/(α − 1)</sup>; α = 2 үед 1/v нь t-ээс шугаман, 1/v = 0 огтлолцол нь t<sub>f</sub>. Регрессив ба прогрессив хандлага (Заводни, Бродбент); өдөөгч: бороо, тэсэлгээ, улын олборлолт.</p>" +
      "<p><b>TARP (жишээ):</b> &lt; 2 мм/хон хэвийн; 2–10 анхаарал; 10–50 түгшүүр (ажил хязгаарлах); &gt; 50 мм/хон эсвэл тогтвортой хурдсалт — нүүлгэх (уурхай тус бүр өөрөө тогтооно).</p>",
    safety: "Түгшүүрийн түвшинд доод мөрийн ажлыг зогсоож хүн, техникийг гаргах; хагаралтай ирмэгт ойртохгүй; призм суурилуулахдаа унахаас хамгаалах бүс; тэсэлгээний дараа үзлэг хийх.",
    steps: ["Жишиг призмээр станцын тогтвортой байдал, агаарын засварыг шалгана", "Призм бүрийн эхний (тэг) хэмжилтийг авна", "Давтан хэмжилтийн циклийг ажиллуулж шилжилт–хугацааны муруйг ажиглана", "Хурд, шилжилтийн векторын чиглэлийг тооцоолно", "Дохиоллын босгыг тогтооно", "Хурдсах үед 1/v–t графикаар нуралтын хугацааг таамаглаж шийдвэр гаргана"],
    params: [
      { k: "sc", n: "Хувилбар", opts: Object.entries(SCN), v: "prog" },
      { k: "D", n: "Хажуу хүртэлх зай", u: "м", min: 300, max: 2000, step: 50, v: 900 },
      { k: "dtc", n: "Циклийн давтамж", u: "мин", min: 10, max: 360, step: 10, v: 60 },
      { k: "ins", n: "Багаж", opts: [["0.5", "0.5″ (0.6 мм + 1 ppm)"], ["1", "1″ (1 мм + 1.5 ppm)"]], v: "0.5" },
      { k: "atm", n: "Агаарын засвар", opts: Object.entries(ATM), v: "ref" },
      { k: "win", n: "Гөлгөршүүлэх цонх", u: "цаг", min: 1, max: 48, step: 1, v: 12 },
      { k: "tA", n: "Түгшүүрийн босго", u: "мм/хон", min: 2, max: 100, step: 1, v: 10 },
      { k: "tB", n: "Нүүлгэх босго", u: "мм/хон", min: 2, max: 100, step: 1, v: 50 },
      { k: "rain", n: "Бороо (үйл явдал)", bool: true, v: false },
      { k: "al", n: "Войтын илтгэгч α", min: 1.5, max: 2.5, step: 0.05, v: 2 },
      { k: "fw", n: "1/v тохируулах цонх", u: "хон", min: 0.5, max: 10, step: 0.5, v: 3 },
      { k: "spd", n: "Хугацааны хурд", opts: [["0.25", "×0.25 хон/с"], ["1", "×1 хон/с"], ["3", "×3 хон/с"]], v: "1" },
    ],
    actions: [{ k: "run", n: "Ажиллуулах / зогсоох", pri: true, icon: "play" }, { k: "cyc", n: "Хэмжилтийн цикл", icon: "eye" }, { k: "fit", n: "Урвуу хурд тохируулах", icon: "zap" }, { k: "evac", n: "Нүүлгэх (шийдвэр)", icon: "check" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Хугацаа, хоног", y: "Шилжилт, мм", type: "line", series: [{ n: "P10 (блок, орой)", c: "#dc2626" }, { n: "P6 (блок)", c: "#f59e0b" }, { n: "P9 (тогтвортой)", c: "#2563eb" }, { n: "R1 (жишиг)", c: "#16a34a" }] },
    cols: ["Хугацаа", "Призм", "ΔE", "ΔN", "ΔH, мм", "d, мм", "v, мм/хон", "Түвшин"],
    view: { pos: [-2.2, 9.6, 17.5], target: [0.2, 1.9, 0] },
    reset() {
      R = rng(seed); tf = 16 + 6 * R(); alloc(); t = 0; run = false; rains = []; evac = null; fitR = null; failed = false; slide = 0; outcome = null; X.act("run", { on: false }); X.act("evac", { on: false });
      trucks.forEach((tk, i) => { tk.position.set(-2 - i * 1.5, 0.15, -1.2 + i * 2.2); tk.visible = true; }); advance(0); X.clearRows(); X.result(null); X.plotClear(); plot(); pose(); drawOv(); drawScr();
    },
    onParam(k) {
      if (k === "dtc" || k === "sc" || k === "al") { I.reset(); X.step(0); return; }
      if (k === "rain" && X.p.rain) { rains.push(t); X.setParam("rain", false); X.note(`Бороо: t = ${nf(t, 2)} хон — шилжилт түр хурдсана`); }
      if (k === "atm" || k === "D" || k === "ins") X.step(0);
      if (k === "win" && nextK * X.p.win / 24 / dtc() < 3e6) for (let i = 0; i < NP; i++) for (let j = 1; j < nextK; j++) V[i][j] = vel(i, j);
      drawOv(); drawScr();
    },
    onAction(k) {
      if (k === "run") { if (t >= TMAX) { X.note("30 хоногийн ажиглалт дууссан — «Эхнээс»", true); return; } run = !run; X.act("run", { on: run }); if (run) { X.step(1); X.step(2); } }
      else if (k === "cyc") { if (t === 0) X.step(1); if (!run) { t = Math.min(TMAX, t + dtc()); advance(t); } const i0 = critI(); const rows = [i0, i0 === 9 ? 5 : 9, 8]; for (const i of rows) { const s = stat(i); X.row([`${nf(t, 2)} хон`, PR[i].id, nf(s.E, 1), nf(s.N, 1), nf(s.H, 1), nf(s.d, 1), nf(s.v, 2), LVL[s.lv][0]]); } X.step(3); plot(); drawOv(); }
      else if (k === "fit") fitInv();
      else if (k === "evac") { if (evac == null) { evac = t; X.act("evac", { on: true }); X.step(4); X.note(`Нүүлгэх шийдвэр: t = ${nf(t, 2)} хон — улын ажил зогсов`); } else { X.note(`Ажлыг сэргээв (зогсолт ${nf((t - evac) * 24, 1)} цаг)`); evac = null; X.act("evac", { on: false }); } drawScr(); drawOv(); }
      else if (k === "rec") { const i = critI(), s = stat(i); X.row([`${nf(t, 2)} хон`, PR[i].id, nf(s.E, 1), nf(s.N, 1), nf(s.H, 1), nf(s.d, 1), nf(s.v, 2), `${LVL[failed ? 3 : s.lv][0]}${fitR?.tf ? ` · t_f ${nf(fitR.tf, 1)}` : ""}`]); }
    },
    tick(dt) {
      if (run && t < TMAX) { t = Math.min(TMAX, t + dt * +X.p.spd); advance(t); if (t >= TMAX) { run = false; X.act("run", { on: false }); X.note("30 хоногийн ажиглалт дууслаа"); if (!failed && evac != null) X.result(`Нуралт болоогүй — нүүлгэлт <b>хуурамч түгшүүр</b> байв (зогсолт ${nf((t - evac) * 24, 0)} цаг үйлдвэрлэл алдав).`); } }
      if (failed && slide < 1) slide = Math.min(1, slide + dt * 0.5);
      if (gt(dt)) { plot(); drawOv(); drawScr(); }
      pose();
      if (run) { swT += dt; if (swT > 0.12) { swT = 0; sweep = (sweep + 1) % NP; } }
      beam.visible = run; if (run) { const p = PR[sweep]; p.g.getWorldPosition(_a); seg(beam, STN.x, STN.y, STN.z, _a.x, _a.y + 0.24, _a.z); ts.alid.rotation.y = Math.atan2(-(_a.z - STN.z), _a.x - STN.x) + 0; }
      dish.rotation.y = Math.sin(t * 6) * 0.6;
      trucks.forEach((tk, i) => { if (evac != null || failed) { const tx = -4.6 - i * 0.9, tz = 2.2 - i * 0.9; tk.position.x += (tx - tk.position.x) * Math.min(1, dt * 1.5); tk.position.z += (tz - tk.position.z) * Math.min(1, dt * 1.5); tk.rotation.y = Math.PI; } else { const u = Math.sin(t * 2.2 + i * 2); tk.position.x = -2.2 - i * 1.4 + u * 0.8; tk.rotation.y = u > 0 ? 0 : Math.PI; } });
    },
    read() {
      const i = critI(), s = stat(i), sg = sigma(), lv = failed ? 3 : s.lv;
      return [["t", nf(t, 2), "хон"], ["Шийдвэрлэх призм", PR[i].id], ["d (3D) / уналтын дагуу", `${nf(s.d, 1)} / ${nf(s.s, 1)}`, "мм"], ["v / хурдатгал", `${nf(s.v, 2)} / ${nfs(s.a, 2)}`, "мм/хон, мм/хон²"],
        ["Вектор азимут / уналт", `${nf(s.az, 0)}° / ${nf(s.pl, 0)}°`], ["σ_D / σ_хөндлөн / агаар", `${nf(sg.D, 1)} / ${nf(sg.X, 1)} / ${nf(sg.atm, 1)}`, "мм"], ["Дохиоллын түвшин", LVL[lv][0]],
        ["Таамагласан t_f", fitR?.tf ? `${nf(fitR.tf, 2)} ± ${nf(2 * fitR.sd, 2)}` : "—", "хон"], ["Үлдсэн хугацаа", fitR?.tf && !failed ? nf((fitR.tf - t) * 24, 1) : "—", "цаг"],
        ["Үр дүн", failed ? (outcome?.ok ? `аюулгүй (${nf(outcome.lead * 24, 0)} ц өмнө)` : "осол ✗") : evac != null ? `нүүлгэсэн t = ${nf(evac, 2)}` : "—"]];
    },
    busy: () => run || (failed && slide < 1),
    snap: () => ({ seed, t, rains, evac, fit: !!fitR }),
    load(s) { if (!s) return; seed = +s.seed || seed; I.reset(); rains = Array.isArray(s.rains) ? s.rains.map(Number) : []; t = +s.t || 0; evac = s.evac == null ? null : +s.evac; advance(t); if (failed) slide = 1; if (s.fit) fitInv(); X.act("evac", { on: evac != null }); plot(); pose(); drawOv(); drawScr(); },
  };
  const gt = gate(4);
  return I;
};

/* ======================= msv.design — ил уурхайн мөр, тавцан, зам: IRA, OSA, төсөл–гүйцэтгэл ======================= */
MS.design = (X) => {
  const TRK = { 91: { n: "91 т (CAT 777)", w: 6.1, d: 2.7, L: 10.5, h: 5.0 }, 136: { n: "136 т (CAT 785)", w: 6.9, d: 3.0, L: 11.5, h: 5.8 }, 220: { n: "220 т (CAT 793)", w: 7.6, d: 3.6, L: 13.0, h: 6.5 }, 290: { n: "290 т (CAT 797)", w: 9.8, d: 4.0, L: 15.1, h: 7.6 } };
  const ORE = { vein: { n: "Эгц судал", a: 180, b: 40, p: 2.5, rho: 2.7 }, porph: { n: "Порфирын шток", a: 95, b: 85, p: 2, rho: 2.6 }, coal: { n: "Хэвтээ нүүрсний давхарга", a: 330, b: 170, p: 4, rho: 1.35 } };
  const BQ = { good: ["сайн", 0.3, 0.3], med: ["дунд", 0.8, 0.8], poor: ["муу", 1.5, 1.6] }; // σ (м), ар тийш эвдрэл (back-break) дундаж (м)
  const NS = 96, MAXB = 60, TOL = 1.0, YT = 3.9, N0 = 5300000, E0 = 600000;
  let seed = seed0(), G = null, AB = null, cmp = null, stk = null, rocks = null;

  /* ---- 3D ---- */
  const pitMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true, side: T.DoubleSide });
  const pit = new T.Mesh(new T.BufferGeometry(), pitMat); X.add(pit); X.tag(pit, "Ил уурхайн хүрээ: мөр, тавцан, спираль зам (төсөл)");
  const grd = new T.Mesh(new T.BufferGeometry(), X.mat("#8f8a5a", { r: 0.95 })); X.add(grd); X.tag(grd, "Газрын гадарга");
  const sides = [0, 1, 2, 3].map(() => { const m = X.box(1, 1, 1, "#7a5c3e", { r: 0.95 }); X.add(m); return m; });
  const oreM = new T.Mesh(new T.BufferGeometry(), own(X, "#f97316", { r: 0.5, op: 0.5, e: "#c2410c", ei: 0.25 })); X.add(oreM); X.tag(oreM, "Хүдрийн бие (ёроолоос доош үргэлжилсэн)");
  const dsL = lines(X, 2 * MAXB * NS + 8, "#2563eb"), abL = lines(X, 2 * MAXB * NS + 8, "#dc2626"); X.add(dsL.obj); X.add(abL.obj);
  const secM = new T.Mesh(new T.PlaneGeometry(1, 1), basic(X, { c: "#38bdf8", op: 0.16, side: true })); X.add(secM); X.tag(secM, "Огтлолын хавтгай (азимутаар эргүүлнэ)");
  const secE = lines(X, 4, "#0284c7"); X.add(secE.obj);
  const truck = (s) => { const g = new T.Group(); const L = s.L, W = s.w, H = s.h; const ch = X.box(L, H * 0.25, W * 0.8, "#374151"); ch.position.y = s.d * 0.35; g.add(ch); const bd2 = X.box(L * 0.68, H * 0.42, W, "#facc15", { r: 0.5 }); bd2.position.set(-L * 0.14, s.d * 0.55, 0); g.add(bd2); const cab = X.box(L * 0.2, H * 0.35, W * 0.4, "#facc15", { r: 0.5 }); cab.position.set(L * 0.36, s.d * 0.55, W * 0.25); g.add(cab);
    for (const x of [-0.3, 0.32]) for (const z of [-0.42, 0.42]) { const w = X.cyl(s.d / 2, s.d / 2, W * 0.16, "#111827"); w.rotation.x = Math.PI / 2; w.position.set(x * L, s.d / 2, z * W - W * 0.08); g.add(w); } return g; };
  let trucks = [];
  const fig = figure(X, "#f97316"); fig.g.scale.setScalar(0.2); X.add(fig.g); X.tag(fig.g, "Маркшейдер RTK ровертой (масштабгүй томруулсан)");
  const rov = new T.Group(); rov.add(pole(X, 2, "#facc15")); const ant = gnssAnt(X); ant.position.y = 2; rov.add(ant); rov.scale.setScalar(0.2); X.add(rov);
  const pegG = new T.ConeGeometry(0.025, 0.08, 6); pegG.translate(0, 0.04, 0); const pegs = new T.InstancedMesh(pegG, own(X, "#ec4899", { e: "#be185d", ei: 0.4 }), 12); pegs.count = 0; X.add(pegs); X.tag(pegs, "Тэмдэглэсэн ирмэгийн шон");
  const rockM = [0, 1, 2, 3].map(() => { const r = X.sphere(0.035, "#57534e", { seg: 8 }); r.visible = false; X.add(r); return r; });
  const bd = board(X, 2.6, 1.5, { px: 820, y: 0.3 }); X.add(bd.g); X.tag(bd.g, "Хазайлтын гистограмм ба OSA–тавцангийн өргөн");
  const lblS = X.label("", [0, 0, 0]), lblR = X.label("", rov, { cls: "big" });
  const M4 = new T.Matrix4(), Q4 = new T.Quaternion(), V3 = new T.Vector3(), S3 = new T.Vector3();

  /* ---- геометр ---- */
  const r0 = (th, o) => (Math.abs(Math.cos(th) / o.a) ** o.p + Math.abs(Math.sin(th) / o.b) ** o.p) ** (-1 / o.p);
  function design() {
    const o = ORE[X.p.ore] || ORE.porph, hb = +X.p.hb * (X.p.dbl ? 2 : 1), fa = X.p.fa * D2R, b = +X.p.bw, dep = +X.p.dep, wr = +X.p.rw, gr = X.p.rg / 100, tk = TRK[X.p.trk] || TRK[220];
    const n = clamp(Math.round(dep / hb), 1, MAXB), H = n * hb, hr = hb / Math.tan(fa), zb = -H;
    const Pm = TAU * (Math.sqrt(o.a * o.b) + n * (hr + b) / 2), drop = Pm * gr, laps = H / drop, th0 = 0.3;
    const zr = (th, m) => zb + ((((th - th0) % TAU) + TAU) % TAU + TAU * m) / TAU * drop; // зам m-р эргэлтэд th азимутаар өнгөрөх өндөр
    const rf = (th, z) => { let s = 0; for (let m = 0; m < 40; m++) { const z0 = zr(th, m); if (z0 >= z) break; s += clamp((z - z0) / hb, 0, 1); } return s; };
    const ths = Array.from({ length: NS }, (_, j) => j / NS * TAU), R0 = ths.map((t) => r0(t, o));
    const O = []; for (let k = 0; k <= n; k++) O.push(ths.map((t) => k * (hr + b) + wr * rf(t, zb + k * hb))); // мөр бүрийн улын офсет
    const toe = (k, j) => R0[j] + O[k][j], crest = (k, j) => R0[j] + O[k][j] + hr;
    const nr = Math.floor(laps + 1e-9), ira = Math.atan(hb / (hr + b)) * R2D, osa = Math.atan(H / (n * (hr + b) + nr * wr)) * R2D, ritchie = 0.2 * hb + 4.5;
    const area = (f) => { let A = 0; for (let j = 0; j < NS; j++) { const a = f(j), c = f((j + 1) % NS); A += 0.5 * a * c * Math.sin(TAU / NS); } return A; };
    let Vp = 0; for (let k = 0; k < n; k++) Vp += hb / 6 * (area((j) => toe(k, j)) + 4 * area((j) => toe(k, j) + hr / 2) + area((j) => crest(k, j)));
    const Ab = area((j) => R0[j]), Vo = X.p.ore === "coal" ? Ab * Math.min(25, H) : X.p.ore === "vein" ? 30 * 2 * o.a * H : Math.PI * 70 * 70 * H, To = Vo * o.rho, Vw = Math.max(0, Vp - Vo);
    const hs = tk.d / 2, wreq = 3.5 * tk.w + 2.65 * hs + 1.5, Lr = H / gr, perim = TAU * Math.sqrt(((o.a + O[n][0] + hr) ** 2 + (o.b + O[n][NS / 4] + hr) ** 2) / 2);
    const dV1 = H * H * (1 / Math.tan(osa * D2R) - 1 / Math.tan((osa + 1) * D2R)) / 2;
    let Rx = 0, Rz = 0; for (let j = 0; j < NS; j++) { const r = crest(n - 1, j); Rx = Math.max(Rx, Math.abs(r * Math.cos(ths[j]))); Rz = Math.max(Rz, Math.abs(r * Math.sin(ths[j]))); }
    const K = Math.min(12.4 / (2 * Rx), 5.4 / (2 * Rz), 3.6 / H);
    G = { o, hb, fa, b, H, n, hr, zb, wr, gr, tk, drop, laps, nr, ira, osa, ritchie, Vp, Vo, To, Vw, SR: Vw / To, wreq, hs, Lr, perim, dV1, dVt: dV1 * perim, R0, O, ths, toe, crest, rf, zr, K, Rx, Rz, th0 };
  }
  const sp = (r, th, z) => [r * Math.cos(th) * G.K, YT + z * G.K, -r * Math.sin(th) * G.K]; // (м) → (дм)
  function oreIn(r, th, z) { const x = r * Math.cos(th), y = r * Math.sin(th), t = X.p.ore; if (t === "vein") return Math.abs(y - (z + G.H) * 0.25) < 15 + 0 && Math.abs(x) < G.o.a; if (t === "coal") return z < G.zb + 25; return Math.hypot(x, y) < 70; }
  function build() {
    const n = G.n, P = [], C = [], I = [], c = new T.Color(), cF = X.col("#8b7355"), cB = X.col("#b8a27f"), cR = X.col("#57534e"), cO = X.col("#ea7a2a"), cFl = X.col("#9a8466");
    const push = (r, th, z, col) => { P.push(...sp(r, th, z)); C.push(col.r, col.g, col.b); return P.length / 3 - 1; };
    const tint = (r, th, z, base) => { c.copy(base); if (oreIn(r, th, z)) c.lerp(cO, 0.75); return c; };
    const ctr = push(0, 0, G.zb, tint(0, 0, G.zb, cFl)); const ring = [];
    for (let k = 0; k < n; k++) { const zt = G.zb + k * G.hb, zc = zt + G.hb, tr = [], cr = [], tb = [];
      for (let j = 0; j < NS; j++) { const th = G.ths[j], ramp = k > 0 && G.rf(th, zt) % 1 > 0.02 && G.rf(th, zt) % 1 < 0.98; tb.push(push(G.toe(k, j), th, zt, tint(G.toe(k, j), th, zt, k === 0 ? cFl : ramp ? cR : cB))); }
      for (let j = 0; j < NS; j++) { const th = G.ths[j]; tr.push(push(G.toe(k, j), th, zt, tint(G.toe(k, j), th, zt, cF))); }
      for (let j = 0; j < NS; j++) { const th = G.ths[j]; cr.push(push(G.crest(k, j), th, zc, tint(G.crest(k, j), th, zc, cF))); }
      ring.push({ tb, tr, cr }); }
    for (let j = 0; j < NS; j++) I.push(ctr, ring[0].tb[j], ring[0].tb[(j + 1) % NS]);
    for (let k = 0; k < n; k++) { const R = ring[k]; for (let j = 0; j < NS; j++) { const j1 = (j + 1) % NS; I.push(R.tr[j], R.cr[j], R.tr[j1], R.tr[j1], R.cr[j], R.cr[j1]); }
      if (k + 1 < n) { const Nx = ring[k + 1].tb, cb = []; for (let j = 0; j < NS; j++) cb.push(push(G.crest(k, j), G.ths[j], G.zb + (k + 1) * G.hb, tint(G.crest(k, j), G.ths[j], G.zb + (k + 1) * G.hb, G.rf(G.ths[j], G.zb + (k + 1) * G.hb) % 1 > 0.02 && G.rf(G.ths[j], G.zb + (k + 1) * G.hb) % 1 < 0.98 ? cR : cB)));
        for (let j = 0; j < NS; j++) { const j1 = (j + 1) % NS; I.push(cb[j], Nx[j], cb[j1], cb[j1], Nx[j], Nx[j1]); } } }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("color", new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    pit.geometry.dispose(); pit.geometry = g;
    // газар (нүхтэй), хажуу
    const hx = G.Rx * G.K + 0.9, hz = G.Rz * G.K + 0.7, sh = new T.Shape(); sh.moveTo(-hx, -hz); sh.lineTo(hx, -hz); sh.lineTo(hx, hz); sh.lineTo(-hx, hz); sh.closePath();
    const hole = new T.Path(); for (let j = 0; j <= NS; j++) { const jj = j % NS, p = sp(G.crest(n - 1, jj), G.ths[jj], 0); j ? hole.lineTo(p[0], -p[2]) : hole.moveTo(p[0], -p[2]); } sh.holes.push(hole);
    const gg = new T.ShapeGeometry(sh, 4); gg.rotateX(-Math.PI / 2); grd.geometry.dispose(); grd.geometry = gg; grd.position.y = YT;
    [[0, hz, 2 * hx, 0.1], [0, -hz, 2 * hx, 0.1], [hx, 0, 0.1, 2 * hz], [-hx, 0, 0.1, 2 * hz]].forEach(([x, z, w, d], i) => { sides[i].position.set(x, 0, z); sides[i].scale.set(w, YT, d); });
    // хүдрийн бие (ёроолоос доош)
    const yb = YT + G.zb * G.K, og = X.p.ore === "vein" ? new T.BoxGeometry(2 * G.o.a * G.K, 0.6, 30 * G.K) : X.p.ore === "coal" ? new T.BoxGeometry(2 * G.o.a * G.K * 0.98, Math.min(25, G.H) * G.K, 2 * G.o.b * G.K * 0.98) : new T.CylinderGeometry(70 * G.K, 80 * G.K, 0.6, 32);
    og.translate(0, X.p.ore === "coal" ? -Math.min(25, G.H) * G.K / 2 : -0.3, 0); oreM.geometry.dispose(); oreM.geometry = og; oreM.position.set(0, yb - 0.005, 0);
    // төслийн ирмэг/улын шугам
    let q = 0; for (let k = 0; k < n; k++) for (const f of [G.toe, G.crest]) { const z = G.zb + k * G.hb + (f === G.crest ? G.hb : 0); for (let j = 0; j < NS; j++) { const a = sp(f(k, j), G.ths[j], z), b2 = sp(f(k, (j + 1) % NS), G.ths[(j + 1) % NS], z); dsL.P.set([...a, ...b2].map((v, i) => i % 3 === 1 ? v + 0.004 : v), q * 6); q++; } }
    dsL.set(q); bd.g.position.set(hx - 1.4, YT, -hz + 0.25); bd.g.rotation.y = -0.15;
    // автосамосвал (масштабаар) — зам дагуу
    trucks.forEach((t) => kill(t)); trucks = [0, 1, 2].map((i) => { const t = truck(G.tk); t.scale.setScalar(G.K); X.add(t); X.tag(t, `Автосамосвал ${G.tk.n} (масштабаар)`); return t; });
    section();
  }
  function rampPos(u) { // u ∈ [0,1] → зам дээрх цэг
    const L = G.laps * TAU, ph = u * L, th = G.th0 + ph, z = G.zb + ph / TAU * G.drop, k = clamp(Math.floor((z - G.zb) / G.hb), 0, G.n - 1), j = Math.round(((th % TAU) + TAU) % TAU / TAU * NS) % NS;
    const r = G.R0[j] + G.O[k][j] + G.hr + (G.wr * 0.5) * 0.6; return { p: sp(r, th, z), th };
  }
  function asBuilt() { // гүйцэтгэл: төсөл + корреляцтай шуугиан + ар тийш эвдрэл
    const q = BQ[X.p.bq] || BQ.med, cc = [], uu = [];
    for (let k = 0; k < G.n; k++) { const rr = rng(seed * 13 + k * 101 + 7), h = [1, 2, 3, 5].map((m) => [m, rr() * TAU, gss(rr)]), nrm = Math.sqrt(h.reduce((s, x) => s + x[2] * x[2], 0) / 2) || 1, h2 = [1, 2, 4].map((m) => [m, rr() * TAU, gss(rr)]), n2 = Math.sqrt(h2.reduce((s, x) => s + x[2] * x[2], 0) / 2) || 1;
      const c = [], u = []; for (let j = 0; j < NS; j++) { const th = G.ths[j]; let a = 0, b = 0; for (const [m, p, A] of h) a += A * Math.sin(m * th + p); for (const [m, p, A] of h2) b += A * Math.sin(m * th + p);
        c.push(q[2] + q[1] * (0.9 * a / nrm + 0.45 * gss(rr))); u.push(0.3 * q[2] + q[1] * (0.9 * b / n2 + 0.45 * gss(rr))); }
      cc.push(c); uu.push(u); }
    AB = { c: cc, u: uu };
    let q2 = 0; for (let k = 0; k < G.n; k++) for (const crest of [false, true]) { const z = G.zb + k * G.hb + (crest ? G.hb : 0); for (let j = 0; j < NS; j++) { const j1 = (j + 1) % NS, r = (jj) => crest ? G.crest(k, jj) + AB.c[k][jj] : G.toe(k, jj) - AB.u[k][jj];
        const a = sp(r(j), G.ths[j], z), b = sp(r(j1), G.ths[j1], z); abL.P.set([a[0], a[1] + 0.008, a[2], b[0], b[1] + 0.008, b[2]], q2 * 6); q2++; } }
    abL.set(q2);
  }
  const secJ = () => Math.round(n360(+X.p.sec) / 360 * NS) % NS;
  function profile(ab) { // огтлолын профиль [[хэвтээ зай, өндөр], …]
    const j = secJ(), out = [[0, G.zb]];
    for (let k = 0; k < G.n; k++) { const zt = G.zb + k * G.hb; out.push([G.toe(k, j) - (ab ? AB.u[k][j] : 0), zt], [G.crest(k, j) + (ab ? AB.c[k][j] : 0), zt + G.hb]); }
    out.push([out[out.length - 1][0] + 60, 0]); return out;
  }
  const beff = (k, j) => G.toe(k + 1, j) - G.crest(k, j) - AB.c[k][j] - AB.u[k + 1][j]; // бодит тавцангийн өргөн
  function section() {
    const th = n360(+X.p.sec) * D2R, Rm = G.crest(G.n - 1, secJ()) + 40, h = -G.zb * G.K + 0.5;
    secM.scale.set(Rm * G.K, h, 1); secM.rotation.y = th; secM.position.set(Math.cos(th) * Rm * G.K / 2, YT - h / 2 + 0.25, -Math.sin(th) * Rm * G.K / 2);
    const a = sp(0, th, G.zb), b = sp(Rm, th, 0); secE.P.set([a[0], a[1], a[2], b[0], b[1], b[2], b[0], b[1], b[2], b[0], YT + 0.3, b[2]], 0); secE.set(2);
    lblS.pos = [b[0], YT + 0.45, b[2]]; lblS.set(`Огтлол ${nf(+X.p.sec, 0)}° · IRA ${nf(G.ira, 1)}° · OSA ${nf(G.osa, 1)}°`);
    X.plotSet(0, profile(false)); X.plotSet(1, AB ? profile(true) : []); const pr = profile(false); X.plotSet(2, [pr[1], pr[pr.length - 2]]);
  }
  function compare() {
    if (!AB) { X.note("Эхлээд гүйцэтгэлийн зураглалыг ачаална", true); return; }
    const devs = [], j0 = secJ(); let ok = 0, tot = 0, bOk = 0, bTot = 0, ov = 0, un = 0, mx = 0, sum = 0;
    for (let k = 0; k < G.n; k++) for (let j = 0; j < NS; j++) {
      const c = AB.c[k][j], u = AB.u[k][j], ds = (G.crest(k, j) + G.toe(k, j)) / 2 * TAU / NS; devs.push(c, -u); tot++; if (Math.abs(c) <= TOL && Math.abs(u) <= TOL) ok++; mx = Math.max(mx, Math.abs(c), Math.abs(u)); sum += Math.abs(c) + Math.abs(u);
      ov += 0.5 * G.hb * (Math.max(c, 0) + Math.max(-u, 0)) * ds; un += 0.5 * G.hb * (Math.max(-c, 0) + Math.max(u, 0)) * ds;
      if (k + 1 < G.n) { bTot++; if (beff(k, j) >= G.ritchie) bOk++; } }
    cmp = { devs, pc: ok / tot * 100, pb: bTot ? bOk / bTot * 100 : 100, ov, un, mx, mean: sum / (2 * tot) };
    X.clearRows(); for (let k = G.n - 1; k >= 0; k--) { const th = G.ths[j0], rc = G.crest(k, j0), ra = rc + AB.c[k][j0], be = k + 1 < G.n ? beff(k, j0) : null;
      X.row([`${G.n - k}`, `${nf(N0 + rc * Math.sin(th), 1)}, ${nf(E0 + rc * Math.cos(th), 1)}`, `${nf(N0 + ra * Math.sin(th), 1)}, ${nf(E0 + ra * Math.cos(th), 1)}`, nfs(AB.c[k][j0], 2), be == null ? "—" : nf(be, 1), Math.abs(AB.c[k][j0]) <= TOL && Math.abs(AB.u[k][j0]) <= TOL && (be == null || be >= G.ritchie) ? "✓" : "✗"]); }
    X.step(4); X.step(5); drawBoard(); rockfall();
    X.result(`Төсөл–гүйцэтгэл: дундаж |хазайлт| ${nf(cmp.mean, 2)} м, хамгийн их ${nf(cmp.mx, 2)} м; ±${TOL} м хүлцэлд <b>${nf(cmp.pc, 0)} %</b>; Ритчигийн шалгуурыг (b ≥ ${nf(G.ritchie, 1)} м) хангасан тавцан <b>${nf(cmp.pb, 0)} %</b>. Илүү ухалт ${nf(cmp.ov / 1000, 0)} мян. м³, дутуу ухалт ${nf(cmp.un / 1000, 0)} мян. м³.${cmp.pb < 70 ? " Нарийн тавцан чулуу барихгүй — өрөмдлөг/тэсэлгээний хяналтыг сайжруул (pre-split)." : ""}`);
  }
  function rockfall() { // огтлолын дагуу 4 чулуу оройгоос унана
    const j = secJ(), rr = rng(seed + 991), pr = profile(true); rocks = rockM.map((m, i) => { let stop = 0; for (let k = G.n - 2; k >= 0; k--) { const be = beff(k, j), pc = clamp((be - 0.5 * G.ritchie) / (0.5 * G.ritchie), 0, 1); if (rr() < pc) { stop = k + 1; break; } } return { m, stop, s: -i * 0.6 }; });
    rocks.forEach((r) => (r.m.visible = true));
  }
  function rockPos(rk) { // s — орой (k = n) → ёроол чиглэлд мөрөөр
    const j = secJ(), th = G.ths[j], kf = G.n - rk.s, k = clamp(Math.floor(kf), rk.stop, G.n), f = kf - Math.floor(kf);
    if (kf <= rk.stop) { const r = rk.stop === 0 ? G.toe(0, j) - 10 : G.crest(rk.stop - 1, j) + AB.c[rk.stop - 1][j] + 0.25 * G.ritchie; return sp(r + (rk.m === rockM[1] ? 2 : 0), th, G.zb + rk.stop * G.hb); }
    const kk = Math.min(G.n - 1, Math.floor(kf) - (f === 0 ? 1 : 0)), zt = G.zb + kk * G.hb, rc = G.crest(kk, j) + AB.c[kk][j], rt = G.toe(kk, j) - AB.u[kk][j], u = kf - kk;
    return sp(lerp(rt, rc, clamp(u, 0, 1)), th, zt + G.hb * clamp(u, 0, 1));
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); txt(c, "Хазайлтын гистограмм (ирмэг, ул)", 14, 22, { f: F(20, 800) });
      const bins = Array(16).fill(0); if (cmp) for (const d of cmp.devs) bins[clamp(Math.floor((d + 4) / 0.5), 0, 15)]++;
      const mxb = Math.max(1, ...bins); gplot(c, 0, 36, W * 0.5, H - 36, [], { xr: [-4, 4], yr: [0, mxb * 1.1], fs: 14, xl: "хазайлт, м", yl: "тоо", lines: [{ x: -TOL, c: "#16a34a" }, { x: TOL, c: "#16a34a" }],
        under: (sx, sy) => bins.forEach((v, i) => { c.fillStyle = Math.abs(-4 + i * 0.5 + 0.25) <= TOL ? "#60a5fa" : "#f87171"; c.fillRect(sx(-4 + i * 0.5) + 1, sy(v), sx(-3.5) - sx(-4) - 2, sy(0) - sy(v)); }) });
      txt(c, "OSA ба тавцангийн өргөн b", W * 0.52, 22, { f: F(20, 800) }); const pts = [];
      for (let b = 4; b <= 15; b += 0.25) pts.push([b, Math.atan(G.H / (G.n * (G.hr + b) + G.nr * G.wr)) * R2D]);
      gplot(c, W * 0.5, 36, W * 0.5, H - 36, [{ pts, c: "#7c3aed", w: 3 }, { pts: [[G.b, G.osa]], c: "#dc2626", line: false, dots: 7 }], { fs: 14, xl: "b, м", yl: "OSA, °", lines: [{ x: G.ritchie, n: "Ритчи", c: "#ea580c" }] });
    });
  }
  function stake() { // дээд мөрийн ирмэгийн цэгүүдийг тэмдэглэх
    const j0 = secJ(), k = G.n - 1, rr = rng(seed + 31), pts = [-2, -1, 0, 1, 2, 3].map((d) => { const j = (j0 + d * 3 + NS) % NS, r = G.crest(k, j), th = G.ths[j]; return { j, r, th, N: N0 + r * Math.sin(th), E: E0 + r * Math.cos(th), dN: 0.012 * gss(rr), dE: 0.012 * gss(rr) }; });
    stk = { pts, i: 0, t: 0 }; pegs.count = 0; X.step(3);
  }
  function placeRover(p) { const q = sp(p.r + 6, p.th, 0); rov.position.set(q[0], q[1], q[2]); fig.g.position.set(q[0] + 0.05, q[1], q[2] + 0.05); }

  const I = {
    title: "Уурхайн зураг төсөл: ил уурхайн мөр, тавцан, замын геометр — төсөл ба гүйцэтгэлийн маркшейдерийн хяналт",
    goal: "Мөрийн өндөр, налуугийн өнцөг, хамгаалалтын тавцангийн өргөнөөр <b>завсрын ба ерөнхий налуугийн өнцөг</b>-ийг тооцоолж, тээврийн замын өргөн, хэвгийг сонгон уурхайн хажуугийн хөндлөн огтлолыг зохиох; төслийн ирмэг/улын шугамыг газарт тэмдэглэх координат гаргах; гүйцэтгэлийн зураглал (GNSS/скан)-тай харьцуулж <b>төслөөс хазайлт, илүү/дутуу ухалт, эзлэхүүн, хөрс хуулалтын коэффициент</b>-ийг тодорхойлох.",
    kit: ["Уурхайн төлөвлөлтийн программ (CAD) бүхий ажлын станц", "Уурхайн макет (мөрүүд, зам)", "RTK GNSS / тахеометр", "Тэмдэглэгээний шон, будаг", "Гүйцэтгэлийн зураглалын өгөгдөл (дрон/скан)"],
    theory: "<p><b>Завсрын налуу (IRA):</b> tan IRA = H<sub>b</sub>/(H<sub>b</sub>/tan α<sub>b</sub> + b) (H<sub>b</sub> мөрийн өндөр, α<sub>b</sub> мөрийн налуу, b тавцан). <b>Хамгаалалтын тавцан</b> (Ритчигийн өөрчилсөн шалгуур): b ≥ 0.2·H<sub>b</sub> + 4.5 м.</p>" +
      "<p><b>Ерөнхий налуу (OSA):</b> tan OSA = H<sub>tot</sub>/[n·(H<sub>b</sub>/tan α<sub>b</sub> + b) + n<sub>r</sub>·w<sub>r</sub>] (n<sub>r</sub> — огтлолыг огтлох замын тоо).</p>" +
      "<p><b>Тээврийн зам:</b> өргөн w<sub>r</sub> ≈ 3.5 × автосамосвалын өргөн (хоёр урсгал) + хамгаалалтын далан (өндөр ≥ дугуйн диаметрийн ½) + шуудуу; хэвгий 8–10 %; замын урт = H/хэвгий; эргэлтийн радиус. Ажлын тавцангийн хамгийн бага өргөн = ухалтын өргөн + зам + далан.</p>" +
      "<p><b>Эзлэхүүн:</b> призмоидын томьёо V = (h/6)·(A₁ + 4A<sub>m</sub> + A₂) эсвэл төгсгөлийн талбайн арга; мөр бүрийг таслагдсан конус (frustum) гэж үзнэ. Хөрс хуулалтын коэффициент SR = V<sub>хөрс</sub>/T<sub>хүдэр</sub> (м³/т). 300 м гүнд OSA-г 1°-аар эгцлэхэд ханын 1 м тутамд ≈ H²·Δ(cot θ)/2 м³ хэмнэнэ.</p>" +
      "<p><b>Нийцэл:</b> ул/ирмэгийн хазайлтын хүлцэл ±0.5–1 м; төсөлд нийцсэн хувь = хүлцэлд багтсан мөрүүд; илүү/дутуу ухалтын талбай; бодит тавцангийн өргөн ба хамгийн бага шаардлага (хувь ≥ минимум).</p>",
    safety: "Мөрийн ирмэгээс 2–3 м-ээс дотогш зогсохгүй; тээврийн замд хамгаалалтын далан (дугуйн диаметрийн ½-ээс багагүй); тэмдэглэгээ хийхдээ хүнд машины хараагүй бүсэд орохгүй.",
    steps: ["Мөрийн өндөр, налуу, тавцангийн өргөнийг сонгож IRA-г тооцоолно", "Замын өргөн, хэвгийг тогтоон уурхайн хажуугийн огтлолыг зохионо", "Ерөнхий налуугийн өнцөг, хөрсний эзлэхүүн, SR-ийг бүртгэнэ", "Төслийн ирмэг/улын цэгүүдийн координатыг гаргаж тэмдэглэнэ", "Гүйцэтгэлийн зураглалыг давхцуулж хазайлтыг хэмжинэ", "Илүү/дутуу ухалт, тавцангийн бодит өргөнийг үнэлж дүгнэнэ"],
    params: [
      { k: "hb", n: "Мөрийн өндөр H_b", opts: [["10", "10 м"], ["12", "12 м"], ["15", "15 м"], ["20", "20 м"]], v: "15" },
      { k: "fa", n: "Мөрийн налуу α_b", u: "°", min: 55, max: 85, step: 1, v: 70 },
      { k: "bw", n: "Тавцангийн өргөн b", u: "м", min: 4, max: 15, step: 0.5, v: 8 },
      { k: "dbl", n: "Давхар мөр (double benching)", bool: true, v: false },
      { k: "dep", n: "Уурхайн гүн", u: "м", min: 60, max: 600, step: 10, v: 300 },
      { k: "rw", n: "Замын өргөн w_r", u: "м", min: 20, max: 40, step: 1, v: 30 },
      { k: "rg", n: "Замын хэвгий", u: "%", min: 6, max: 12, step: 0.5, v: 8 },
      { k: "trk", n: "Автосамосвал", opts: Object.entries(TRK).map(([k, v]) => [k, v.n]), v: "136" },
      { k: "ore", n: "Хүдрийн бие", opts: Object.entries(ORE).map(([k, v]) => [k, v.n]), v: "porph" },
      { k: "bq", n: "Тэсэлгээний чанар (гүйцэтгэлийн тархалт)", opts: Object.entries(BQ).map(([k, v]) => [k, v[0]]), v: "med" },
      { k: "sec", n: "Огтлолын азимут", u: "°", min: 0, max: 355, step: 5, v: 90 },
    ],
    actions: [{ k: "gen", n: "Төсөл үүсгэх", pri: true, icon: "board" }, { k: "stk", n: "Ирмэг тэмдэглэх (ровер)", icon: "play" }, { k: "asb", n: "Гүйцэтгэлийн зураглал ачаалах", icon: "eye" }, { k: "cmp", n: "Харьцуулах", icon: "check" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Хэвтээ зай, м", y: "Өндөр, м", type: "line", series: [{ n: "Төсөл", c: "#2563eb" }, { n: "Гүйцэтгэл", c: "#dc2626" }, { n: "OSA шугам", c: "#7c3aed" }] },
    cols: ["Мөр", "Төслийн ирмэг X,Y", "Гүйцэтгэл", "Хазайлт, м", "Тавцан, м", "Нийцэл"],
    view: { pos: [0.5, 9.4, 11.2], target: [0, 2.2, 0] },
    reset() { AB = null; cmp = null; stk = null; rocks = null; rockM.forEach((r) => (r.visible = false)); pegs.count = 0; abL.set(0); X.clearRows(); X.result(null); X.plotClear(); design(); build(); placeRover({ r: G.crest(G.n - 1, secJ()), th: G.ths[secJ()] }); drawBoard(); lblR.show(false); },
    onParam(k) {
      if (k === "sec") { section(); if (stk && !stk.i) placeRover({ r: G.crest(G.n - 1, secJ()), th: G.ths[secJ()] }); return; }
      const keep = !!AB; AB = null; cmp = null; rocks = null; rockM.forEach((r) => (r.visible = false)); design(); build(); if (keep || k === "bq") asBuilt(); else abL.set(0); section(); drawBoard(); X.step(k === "rw" || k === "rg" || k === "trk" ? 1 : 0);
    },
    onAction(k) {
      if (k === "gen") { design(); build(); X.step(0); X.step(1); X.step(2); const ok = +X.p.rw >= G.wreq;
        X.result(`IRA = ${nf(G.ira, 1)}°, OSA = ${nf(G.osa, 1)}° (n = ${G.n} мөр × ${G.hb} м, замын огтлол n<sub>r</sub> = ${G.nr}); Ритчи b ≥ ${nf(G.ritchie, 1)} м → ${G.b >= G.ritchie ? "хангана ✓" : "<b>хангахгүй ✗</b>"}. Зам: шаардлагатай ≈ ${nf(G.wreq, 1)} м (${G.tk.n}, далан ≥ ${nf(G.hs, 1)} м) → ${ok ? "✓" : "<b>нарийн ✗</b>"}, урт ${nf(G.Lr, 0)} м. ` +
          `V<sub>нийт</sub> = ${nf(G.Vp / 1e6, 1)} сая м³, хүдэр ${nf(G.To / 1e6, 1)} сая т, SR = ${nf(G.SR, 2)} м³/т. OSA-г 1° эгцлэхэд ≈ ${nf(G.dVt / 1e6, 2)} сая м³ хөрс хэмнэнэ.`); }
      else if (k === "stk") stake();
      else if (k === "asb") { asBuilt(); section(); X.note(`Гүйцэтгэлийн зураглал (тэсэлгээ «${BQ[X.p.bq][0]}», σ ≈ ${BQ[X.p.bq][1]} м) ачааллаа`); }
      else if (k === "cmp") compare();
      else if (k === "rec") X.row(["Σ", `IRA ${nf(G.ira, 1)}° / OSA ${nf(G.osa, 1)}°`, `SR ${nf(G.SR, 2)} м³/т`, cmp ? `±1 м: ${nf(cmp.pc, 0)} %` : "—", `b ${G.b} (Ритчи ${nf(G.ritchie, 1)})`, cmp ? `${nf(cmp.pb, 0)} %` : "—"]);
    },
    tick(dt, tt) {
      trucks.forEach((t, i) => { const u = ((tt * 0.012 + i / 3) % 1), a = rampPos(u), b = rampPos(Math.min(1, u + 0.003)); t.position.set(a.p[0], a.p[1], a.p[2]); t.rotation.y = Math.atan2(-(b.p[2] - a.p[2]), b.p[0] - a.p[0]); });
      if (stk && stk.i < stk.pts.length) { stk.t += dt; const p = stk.pts[stk.i], q = stk.i ? stk.pts[stk.i - 1] : p, f = clamp(stk.t / 0.9, 0, 1); placeRover({ r: lerp(q.r, p.r, f), th: lerp(q.th, p.th, f) }); fig.legL.rotation.z = Math.sin(stk.t * 22) * 0.35; fig.legR.rotation.z = -fig.legL.rotation.z;
        lblR.show(true); setL(lblR, `ΔN ${nfs((1 - f) * (p.N - q.N) + p.dN, 3)} · ΔE ${nfs((1 - f) * (p.E - q.E) + p.dE, 3)} м`);
        if (f >= 1) { const s = sp(p.r, p.th, 0); Q4.identity(); V3.set(s[0], s[1], s[2]); S3.set(1, 1, 1); M4.compose(V3, Q4, S3); pegs.setMatrixAt(stk.i, M4); pegs.count = stk.i + 1; pegs.instanceMatrix.needsUpdate = true;
          X.row(["Дээд мөр (ирмэг)", `${nf(p.N, 2)}, ${nf(p.E, 2)}`, `${nf(p.N + p.dN, 3)}, ${nf(p.E + p.dE, 3)}`, nf(Math.hypot(p.dN, p.dE), 3), "—", Math.hypot(p.dN, p.dE) <= 0.05 ? "✓" : "✗"]); stk.i++; stk.t = 0; if (stk.i >= stk.pts.length) { X.note("6 ирмэгийн цэг тэмдэглэлээ (RTK ±1–2 см)"); lblR.show(false); } } }
      if (rocks) for (const r of rocks) { if (r.s < G.n - r.stop) r.s = Math.min(G.n - r.stop, r.s + dt * 2.2); if (r.s < 0) { r.m.visible = false; continue; } r.m.visible = true; const p = rockPos(r); r.m.position.set(p[0], p[1] + 0.03, p[2]); }
    },
    read() {
      const ok = +X.p.rw >= G.wreq, p = stk && stk.i ? stk.pts[stk.i - 1] : null;
      return [["IRA / OSA", `${nf(G.ira, 1)}° / ${nf(G.osa, 1)}°`], ["Ритчи b ≥", `${nf(G.ritchie, 1)} м → ${G.b >= G.ritchie ? "✓" : "✗"}`], ["Мөр × өндөр / замын огтлол", `${G.n} × ${G.hb} м / n_r = ${G.nr}`],
        ["Замын өргөн (шаардлага)", `${X.p.rw} (${nf(G.wreq, 1)}) ${ok ? "✓" : "✗"}`, "м"], ["Замын урт", nf(G.Lr, 0), "м"], ["Хөрс / хүдэр", `${nf(G.Vw / 1e6, 1)} сая м³ / ${nf(G.To / 1e6, 1)} сая т`], ["SR", nf(G.SR, 2), "м³/т"],
        ["Тэмдэглэгээ ΔN / ΔE", p ? `${nfs(p.dN * 100, 1)} / ${nfs(p.dE * 100, 1)}` : "—", "см"], ["Хазайлт дундаж / max", cmp ? `${nf(cmp.mean, 2)} / ${nf(cmp.mx, 2)}` : "—", "м"],
        ["Хүлцэлд (±1 м) / Ритчи хангасан", cmp ? `${nf(cmp.pc, 0)} % / ${nf(cmp.pb, 0)} %` : "—"], ["Илүү / дутуу ухалт", cmp ? `${nf(cmp.ov / 1000, 0)} / ${nf(cmp.un / 1000, 0)}` : "—", "мян. м³"]];
    },
    busy: () => !!(stk && stk.i < stk.pts.length),
    snap: () => ({ seed, ab: !!AB, cmp: !!cmp, stk: stk ? stk.i : -1 }),
    load(s) { if (!s) return; seed = +s.seed || seed; I.reset(); if (s.ab) { asBuilt(); section(); } if (s.cmp && AB) compare(); if (s.stk >= 0) { stake(); stk.i = Math.min(+s.stk, stk.pts.length); } },
  };
  shadow(fig.g);
  return I;
};

SG.sim("geod", (X, mode, sub) => (GD[mode] || GD.level)(X, sub));
SG.sim("msv", (X, mode, sub) => (MS[mode] || MS[Object.keys(MS)[0]] || GD.level)(X, sub));
})();
