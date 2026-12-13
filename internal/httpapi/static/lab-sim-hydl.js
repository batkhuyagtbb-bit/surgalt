/* surgalt.mn — лабораторийн хөдөлгүүр «hydl»: инженерийн гидрологи, үерийн загварчлал, газар доорх ус (их сургуулийн усны барилга / гидрологийн хөтөлбөр).
   flood — Үерийн тархалт: 2D гүехэн усны тэгшитгэл, төгсгөлөг эзлэхүүний арга (Русановын урсгал + Оддюсийн гидростатик сэргээлт,
           нойтон/хуурай нүд), Маннингийн үрэлт (хагас далд), 100×60 нүд (Δx = 20 м); гол хальж үерлэх, усан сангийн далан эвдрэх,
           хамгаалалтын далан цоорох хувилбар; гүн, аюул DV = h·v, хамгийн их гүн, хүрэх хугацааны зураглал, хэмжүүрийн гүн–хугацаа
   rain  — Бороо–урсац: IDF муруй → ээлжлэх блокийн хиетограф, SCS-CN алдагдал (AMC I/II/III), SCS-ийн гурвалжин нэгж гидрограф
           (lag = SCS-ийн томьёо), эргүүлэх нийлбэр, рационал арга, газар ашиглалт ба хотжилтын нөлөө, хоолойн/голын түвшин
   gauge — Түвшин–зарцуулалтын муруй: хэмжилтийн огтлол, усны түвшний рейк, тросон зам ба хөлөөр (штангаар) урсгал хэмжих,
           0.6d эсвэл 0.2d/0.8d, дунд хэсгийн арга (ISO 748), Q = a(h − h0)^b-ийн тааруулга, экстраполяцийн алдаа (үерийн татам)
   shed  — Сав газар (DEM): процедурын DEM 110×64 (30 м), хотгор дүүргэх (priority-flood), D8 урсгалын чиглэл ба хуримтлал,
           босго → голын сүлжээ, Страхлерийн эрэмбэ, гарц сонгож сав газар тодорхойлох; талбай, хамгийн урт урсгалын зам,
           дундаж налуу, голын сүлжээний нягт, Кирпичийн t_c, гипсометрийн муруй
   gw    — Худгийн шавхалт: даралттай уст давхарга, Тейсийн шийдэл (W(u) — цуваа), Купер–Жейкобын шулуун, сэргэлт (Тейсийн
           сэргэлтийн арга), хоёр худгийн харилцан нөлөө (суперпозиц), депрессийн юүлүүрийн 3D гадарга
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Канвасыг зөвхөн өөрчлөгдсөн үед дахин зурна; кадр бүрд геометр/материал үүсгэхгүй. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const nf = (v, d = 1) => (Number.isFinite(v) ? (+v).toFixed(d).replace("-", "−") : "—");
const sp = (v, d = 0) => { if (!Number.isFinite(v)) return "—"; const s = Math.abs(v).toFixed(d), [i, f] = s.split("."); return (v < 0 ? "−" : "") + i.replace(/\B(?=(\d{3})+$)/g, " ") + (f ? "." + f : ""); };
const sci = (v, d = 2) => { if (!Number.isFinite(v) || v === 0) return "0"; const e = Math.floor(Math.log10(Math.abs(v))), m = v / 10 ** e; return `${m.toFixed(d)}·10${String(e).replace("-", "⁻").replace(/\d/g, (c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[c])}`; };
const hhmm = (s) => { if (!Number.isFinite(s) || s < 0) return "—"; const m = Math.floor(s / 60 + 1e-6); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.generateMipmaps = false; t.minFilter = T.LinearFilter; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat, vertexColors: !!o.vc });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = !!o.dw; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.po) { m.polygonOffset = true; m.polygonOffsetFactor = o.po; m.polygonOffsetUnits = o.po; } return m;
};
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(14); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function line(c, x1, y1, x2, y2, w, colr, dash) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineWidth = w; c.strokeStyle = colr; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); }
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const s2l = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const lin = (hex) => hex2rgb(hex).map(s2l); // оройн өнгө (шугаман)
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gauss = (R) => { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
// Өнгөний шатлал → 256 өнгө (шугаман r,g,b) ба CSS; stops: [[t, "#hex"], …]
function lut(stops) {
  const a = new Float32Array(768), css = [];
  for (let i = 0; i < 256; i++) { const t = i / 255; let k = 0; while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
    const [t0, c0] = stops[k], [t1, c1] = stops[k + 1], f = clamp((t - t0) / ((t1 - t0) || 1), 0, 1), A = hex2rgb(c0), B = hex2rgb(c1), rgb = [0, 1, 2].map((j) => A[j] + (B[j] - A[j]) * f);
    for (let j = 0; j < 3; j++) a[i * 3 + j] = s2l(rgb[j]); css.push(`rgb(${rgb.map(Math.round).join(",")})`); }
  return { a, css, put(arr, k, t) { const i = clamp(Math.round(t * 255), 0, 255) * 3; arr[k * 3] = a[i]; arr[k * 3 + 1] = a[i + 1]; arr[k * 3 + 2] = a[i + 2]; } };
}
// Утгын шатлалт өнгөт шкал (overlay канваст)
function colorbar(c, L_, x, y, w, h, ticks) {
  for (let i = 0; i < w; i++) { c.fillStyle = L_.css[clamp(Math.round(i / (w - 1) * 255), 0, 255)]; c.fillRect(x + i, y, 1.2, h); }
  c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  for (const [t, s] of ticks) { const xx = x + t * (w - 1); line(c, xx, y + h, xx, y + h + 4, 1, "#cbd5e1"); txt(c, s, clamp(xx, x + 8, x + w - 8), y + h + 12, { f: F(10.5, 700), a: "center", c: "#e2e8f0" }); }
}
// Утгын тор (value noise) — [0,1], x∈[0,gx], y∈[0,gy]
function vnoise(R, gx, gy) {
  const W = gx + 2, a = new Float32Array(W * (gy + 2)); for (let k = 0; k < a.length; k++) a[k] = R();
  return (x, y) => { x = clamp(x, 0, gx); y = clamp(y, 0, gy); const i = Math.min(gx, x | 0), j = Math.min(gy, y | 0), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return lerp(lerp(a[j * W + i], a[j * W + i + 1], sx), lerp(a[(j + 1) * W + i], a[(j + 1) * W + i + 1], sx), sy); };
}
// Торон гадарга (оройн өнгөтэй): nx×ny орой, x0/z0 — эхний орой, dx/dz — алхам
function gridMesh(nx, ny, x0, z0, dx, dz, m) {
  const n = nx * ny, pos = new Float32Array(n * 3), colr = new Float32Array(n * 3), idx = new (n > 65000 ? Uint32Array : Uint16Array)((nx - 1) * (ny - 1) * 6);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; pos[k * 3] = x0 + i * dx; pos[k * 3 + 2] = z0 + j * dz; colr[k * 3] = colr[k * 3 + 1] = colr[k * 3 + 2] = 0.6; }
  let q = 0; for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d; }
  const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("color", new T.BufferAttribute(colr, 3)); geo.setIndex(new T.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  const mesh = new T.Mesh(geo, m);
  return { mesh, geo, pos, col: colr, n, nx, ny, done(nrm = true) { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; if (nrm) geo.computeVertexNormals(); geo.computeBoundingSphere(); } };
}
// Торон гадаргын захын хана (y0 хүртэл) — гадаргын оройн байрлалаас шинэчлэгдэнэ
function skirtMesh(G, y0, m) {
  const { nx, ny } = G, seg = [];
  for (let i = 0; i < nx - 1; i++) { seg.push([i, i + 1]); seg.push([(ny - 1) * nx + i + 1, (ny - 1) * nx + i]); }
  for (let j = 0; j < ny - 1; j++) { seg.push([(j + 1) * nx, j * nx]); seg.push([j * nx + nx - 1, (j + 1) * nx + nx - 1]); }
  const pos = new Float32Array(seg.length * 18), geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3));
  const mesh = new T.Mesh(geo, m);
  const upd = () => { const P = G.pos; let q = 0;
    for (const [a, b] of seg) { const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], bx = P[b * 3], by = P[b * 3 + 1], bz = P[b * 3 + 2];
      pos.set([ax, ay, az, ax, y0, az, bx, y0, bz, ax, ay, az, bx, y0, bz, bx, by, bz], q); q += 18; }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); };
  upd(); return { mesh, upd };
}
// Плинт (загварын суурь тавцан)
const plinth = (X, w, d, h, x = 0, z = 0, c = "#3f3f46") => X.add(X.rbox(w, h, d, 0.04, c, { r: 0.7 }), x, 0, z);
// Мод (их бие + титэм) — InstancedMesh 2 ширхэгээр; pts: [[x, y, z, s], …]
function trees(X, pts) {
  const n = pts.length; if (!n) return;
  const tr = new T.InstancedMesh(new T.CylinderGeometry(0.018, 0.024, 0.14, 6).translate(0, 0.07, 0), own(X, "#6b4423", { r: 0.9 }), n);
  const cr = new T.InstancedMesh(new T.ConeGeometry(0.075, 0.24, 7).translate(0, 0.24, 0), own(X, "#2f6b33", { r: 0.9, flat: true }), n);
  const m4 = new T.Matrix4();
  pts.forEach(([x, y, z, s], i) => { m4.makeScale(s, s, s); m4.setPosition(x, y, z); tr.setMatrixAt(i, m4); cr.setMatrixAt(i, m4); });
  X.g.add(tr); X.g.add(cr);
}

/* ---- DEM гидрологи: priority-flood дүүргэлт, D8, хуримтлал, Страхлер ---- */
const D8X = [1, 1, 0, -1, -1, -1, 0, 1], D8Y = [0, 1, 1, 1, 0, -1, -1, -1];
function pfill(Z, nx, ny, eps) { // Barnes et al. (2014) priority-flood + ε — хотгор бүрийг хамгийн бага өндөрт дүүргэнэ
  const n = nx * ny, done = new Uint8Array(n), hk = new Float64Array(n), hi = new Int32Array(n); let hn = 0;
  const push = (k, z) => { let i = hn++; while (i > 0) { const p = (i - 1) >> 1; if (hk[p] <= z) break; hk[i] = hk[p]; hi[i] = hi[p]; i = p; } hk[i] = z; hi[i] = k; };
  const pop = () => { const r = hi[0], z = hk[--hn], k = hi[hn]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= hn) break; if (c + 1 < hn && hk[c + 1] < hk[c]) c++; if (hk[c] >= z) break; hk[i] = hk[c]; hi[i] = hi[c]; i = c; } hk[i] = z; hi[i] = k; return r; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (i === 0 || j === 0 || i === nx - 1 || j === ny - 1) { const k = j * nx + i; done[k] = 1; push(k, Z[k]); }
  let filled = 0;
  while (hn) { const k = pop(), i = k % nx, j = (k / nx) | 0;
    for (let d = 0; d < 8; d++) { const a = i + D8X[d], b = j + D8Y[d]; if (a < 0 || b < 0 || a >= nx || b >= ny) continue; const q = b * nx + a; if (done[q]) continue; done[q] = 1;
      if (Z[q] <= Z[k] + eps) { Z[q] = Z[k] + eps; filled++; } push(q, Z[q]); } }
  return filled;
}
// D8: эс бүрийн урсах хөрш (хамгийн их налуу), −1 — гарцгүй (хотгор эсвэл газрын зургийн хил)
function d8(Z, nx, ny, cell) {
  const n = nx * ny, DIR = new Int32Array(n).fill(-1), SLP = new Float32Array(n);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i; let best = 0, bq = -1;
    for (let d = 0; d < 8; d++) { const a = i + D8X[d], b = j + D8Y[d]; if (a < 0 || b < 0 || a >= nx || b >= ny) continue; const q = b * nx + a, s = (Z[k] - Z[q]) / (cell * (d & 1 ? Math.SQRT2 : 1)); if (s > best) { best = s; bq = q; } }
    DIR[k] = bq; SLP[k] = best;
  }
  return { DIR, SLP };
}
// Хуримтлал (эсийн тоо) ба Страхлерийн эрэмбэ (голын эсүүдэд): өндрөөр буурах дарааллаар
function accum(Z, DIR, n, thr) {
  const ord = Array.from({ length: n }, (_, k) => k).sort((a, b) => Z[b] - Z[a]);
  const ACC = new Float32Array(n).fill(1), STR = new Uint8Array(n), mx = new Uint8Array(n), cn = new Uint8Array(n);
  for (const k of ord) { const d = DIR[k]; if (d >= 0) ACC[d] += ACC[k]; }
  if (thr) for (const k of ord) { if (ACC[k] < thr) continue; const o = mx[k] === 0 ? 1 : cn[k] >= 2 ? mx[k] + 1 : mx[k]; STR[k] = o; const d = DIR[k]; if (d >= 0) { if (o > mx[d]) { mx[d] = o; cn[d] = 1; } else if (o === mx[d]) cn[d]++; } }
  return { ACC, STR, ord };
}
// Гарцын сав газрын маск (урсгалын эсрэг BFS) ба гарц хүртэлх зай
function basin(DIR, n, out, nx, cell) {
  const up = new Int32Array(n).fill(-1), nxt = new Int32Array(n).fill(-1);
  for (let k = 0; k < n; k++) { const d = DIR[k]; if (d >= 0) { nxt[k] = up[d]; up[d] = k; } }
  const M = new Uint8Array(n), DST = new Float32Array(n), Q = [out]; M[out] = 1;
  for (let h = 0; h < Q.length; h++) { const k = Q[h]; for (let c = up[k]; c >= 0; c = nxt[c]) { M[c] = 1; const diag = (c % nx !== k % nx) && (((c / nx) | 0) !== ((k / nx) | 0)); DST[c] = DST[k] + cell * (diag ? Math.SQRT2 : 1); Q.push(c); } }
  return { M, DST, cells: Q };
}
// Процедурын DEM (м): гарц руу ерөнхий налуу + захын нуруу + fbm
const OCX = [5, 10, 20, 40], OCY = [4, 7, 13, 26];
function demGen(nx, ny, cell, seed, o) {
  const R = rng(seed), oct = [vnoise(R, 5, 4), vnoise(R, 10, 7), vnoise(R, 20, 13), vnoise(R, 40, 26)], nW = vnoise(R, 6, 6), Z = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const u0 = i / (nx - 1), v0 = j / (ny - 1), wb = o.wob ? (nW(u0 * 6, v0 * 6) - 0.5) * o.wob : 0, u = u0 + wb, v = v0 + wb * 0.8, dx = (i - o.oi) * cell, dy = (j - o.oj) * cell, dist = Math.hypot(dx, dy);
    let f = 0, a = 1, s = 0; for (let q = 0; q < 4; q++) { f += a * oct[q](u0 * OCX[q], v0 * OCY[q]); s += a; a *= o.pers ?? 0.5; } f /= s;
    const e0 = o.e0 ?? 0, edge = Math.max(sstep(e0 + 0.16, e0, u), sstep(1 - e0 - 0.16, 1 - e0, u), sstep(e0 + 0.2, e0, v) * (o.back ?? 1), sstep(0.88, 1, v) * Math.min(1, Math.abs(i - o.oi) / (nx * 0.18))) - (o.out ?? 0) * Math.max(sstep(e0, 0, u), sstep(1 - e0, 1, u), sstep(e0, 0, v));
    Z[j * nx + i] = o.z0 + o.grad * dist + o.amp * (f - 0.5) * 2 * Math.min(1, 0.35 + dist / (o.dn || 2500)) + o.ridge * edge;
  }
  return Z;
}

const MODES = {};

/* ======================= flood — үерийн тархалт (2D гүехэн усны тэгшитгэл) ======================= */
MODES.flood = (X) => {
  const NX = 100, NY = 60, N = NX * NY, DX = 20, CS = 0.12, VS = 0.05, BASE = 0.12, Y0 = BASE + 0.28, G = 9.81, S0 = 0.0015;
  const XO = -(NX - 1) * CS / 2, ZO = -(NY - 1) * CS / 2;
  const ex = (i) => XO + i * CS, ez = (j) => ZO + j * CS, ey = (z) => Y0 + z * VS;
  const R = rng(1907), nz1 = vnoise(R, 14, 9), nz2 = vnoise(R, 40, 24);
  const jc = (i) => 21 + 4.5 * Math.sin(i * 0.075 + 0.4) + 1.6 * Math.sin(i * 0.21 + 1.3); // голын тэнхлэг (нүдээр)
  const Bk = (i) => 3 + S0 * (NX - 1 - i) * DX;                                              // эргийн түвшин, м
  const DAMI = 17, LEVI = 24, BRI = 60, DAMC = Bk(DAMI + 1) + 14, QB = 150, TP = 4500;
  const ZN = new Float64Array(N), Z = new Float64Array(N), NM = new Float64Array(N);
  const CL = new Uint8Array(N), LEV = new Uint8Array(N), DAM = new Uint8Array(N), BRK = new Uint8Array(N), TOWN = new Uint8Array(N), DS = new Float32Array(N);
  // CL: 0 татам, 1 гольдрил, 2 уулын энгэр, 3 хот, 4 гудамж
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, d = (j - jc(i)) * DX, ad = Math.abs(d), b = Bk(i); DS[k] = d;
    let z;
    if (ad < 35) { z = b - 3.2 * (1 - (d / 35) ** 2); CL[k] = 1; }
    else { z = b + 0.0035 * (ad - 35) + (d < 0 ? 21 * sstep(230, 420, -d) : 13 * sstep(540, 720, d)) + 0.5 * (nz1(i / 7, j / 6.5) - 0.5); CL[k] = (d < -260 || d > 570) ? 2 : 0; }
    z += 0.18 * (nz2(i / 2.5, j / 2.5) - 0.5) * (ad < 35 ? 0.3 : 1);
    if (i >= 50 && i <= 88 && d > 110 && d < 430) { TOWN[k] = 1; CL[k] = (Math.abs(d - 270) < 11 || i === 69) ? 4 : 3; }
    ZN[k] = z;
    if (i >= LEVI && d >= 36 && d <= 64) LEV[k] = 1;
    if ((i === LEVI || i === LEVI + 1) && d > 64) LEV[k] = 2;
    if (i === DAMI || i === DAMI + 1) DAM[k] = 1;
    if (i >= BRI && i <= BRI + 2 && LEV[k] === 1) BRK[k] = 1;
  }
  const KT = Math.round(jc(70) + 13) * NX + 70, KR = Math.round(jc(70)) * NX + 70;
  const INF = []; { let sw = 0; for (let j = 0; j < NY; j++) { const k = j * NX; if (CL[k] === 1) { const w = Math.pow(Math.max(0.05, Bk(0) - ZN[k]), 5 / 3); INF.push([k, w]); sw += w; } } INF.forEach((p) => (p[1] /= sw)); }
  const NTOWN = TOWN.reduce((a, b) => a + b, 0);

  const H = new Float64Array(N), HU = new Float64Array(N), HV = new Float64Array(N), dH = new Float64Array(N), dHU = new Float64Array(N), dHV = new Float64Array(N);
  const UU = new Float64Array(N), VV = new Float64Array(N), MXH = new Float32Array(N), MXD = new Float32Array(N), ARR = new Float32Array(N), WET0 = new Uint8Array(N);
  const st = { t: 0, run: false, debt: 0, ff: -1, dt: 0, vin: 0, vout: 0, vol0: 0, next: 0, arr: -1, brk: -1, broke: false, terr: true, done: false, rec: 0, gate: gate(8), view: "", leg: "", amx: 900, sim: false, hpk: 0, hpkR: 0 };
  const scn = () => X.p.sc, tEnd = () => (scn() === "dam" ? 4500 : 16200);
  const Qin = (t) => { if (scn() === "dam") return 120; const r = Math.max(0, t) / TP; return QB + (+X.p.qp - QB) * Math.pow(r * Math.exp(1 - r), 4); };

  function bed() {
    const Hl = +X.p.lev, nfp = +X.p.n;
    for (let k = 0; k < N; k++) {
      const i = k % NX; let z = ZN[k];
      if (Hl > 0 && LEV[k]) z = Math.max(z, (LEV[k] === 2 ? Bk(LEVI) : Bk(i)) + Hl);
      if (scn() === "dam" && DAM[k]) z = Math.max(z, DAMC);
      Z[k] = z;
      NM[k] = LEV[k] && Hl > 0 ? 0.03 : CL[k] === 1 ? 0.032 : CL[k] === 3 ? 0.08 : CL[k] === 4 ? 0.025 : CL[k] === 2 ? Math.max(nfp, 0.05) : nfp;
    }
  }
  function init() {
    bed(); H.fill(0); HU.fill(0); HV.fill(0); MXH.fill(0); MXD.fill(0); ARR.fill(-1);
    for (let i = 0; i < NX; i++) { // суурь урсац: гольдрилд ~1.9 м гүн, хурдыг тасралтгүйн тэгшитгэлээр
      const ws = Bk(i) - 3.2 + 1.9; let A = 0;
      for (let j = 0; j < NY; j++) { const k = j * NX + i; if (CL[k] === 1) { H[k] = Math.max(0, ws - Z[k]); A += H[k] * DX; } }
      const u = A > 0 ? Math.min(2, QB / A) : 0; for (let j = 0; j < NY; j++) { const k = j * NX + i; HU[k] = H[k] * u; }
    }
    if (scn() === "dam") { const ws = DAMC - 1; for (let k = 0; k < N; k++) if (k % NX < DAMI) H[k] = Math.max(H[k], ws - Z[k]); }
    let v = 0; for (let k = 0; k < N; k++) { v += H[k]; WET0[k] = H[k] > 0.05 ? 1 : 0; MXH[k] = H[k]; } st.vol0 = v * DX * DX;
    Object.assign(st, { t: 0, debt: 0, dt: 0, vin: 0, vout: 0, next: 0, arr: -1, brk: -1, broke: false, terr: true, done: false, sim: false, hpk: 0, hpkR: 0 });
    CH[0] = [[0, +H[KT].toFixed(3)]]; CH[1] = [[0, +H[KR].toFixed(3)]]; X.plotClear(); X.plotSet(0, CH[0]); X.plotSet(1, CH[1]);
  }
  const CH = [[], []]; // хэмжүүрийн гүн–хугацааны түүх (өөрсдөө хадгалж plotSet-ээр зурна — хамтрагчийн хурдан гүйлгэлтэд давхардахгүй)

  /* ---- Русановын урсгал + гидростатик сэргээлт (Audusse et al., 2004) ---- */
  function face(a, b, unL, utL, unR, utR, dir) {
    const hL = H[a], hR = H[b]; if (hL <= 0 && hR <= 0) return;
    const zL = Z[a], zR = Z[b], zs = zL > zR ? zL : zR;
    let hl = hL + zL - zs; if (hl < 0) hl = 0; let hr = hR + zR - zs; if (hr < 0) hr = 0;
    const al = Math.abs(unL) + Math.sqrt(G * hl), ar = Math.abs(unR) + Math.sqrt(G * hr), s = al > ar ? al : ar;
    const ql = hl * unL, qr = hr * unR;
    const f0 = 0.5 * (ql + qr) - 0.5 * s * (hr - hl);
    const f1 = 0.5 * (ql * unL + 0.5 * G * hl * hl + qr * unR + 0.5 * G * hr * hr) - 0.5 * s * (qr - ql);
    const f2 = 0.5 * (ql * utL + qr * utR) - 0.5 * s * (hr * utR - hl * utL);
    const pL = f1 + 0.5 * G * (hL * hL - hl * hl), pR = f1 + 0.5 * G * (hR * hR - hr * hr);
    dH[a] -= f0; dH[b] += f0;
    if (dir === 0) { dHU[a] -= pL; dHU[b] += pR; dHV[a] -= f2; dHV[b] += f2; }
    else { dHV[a] -= pL; dHV[b] += pR; dHU[a] -= f2; dHU[b] += f2; }
  }
  function step() {
    let amax = 0.5;
    for (let k = 0; k < N; k++) {
      const h = H[k]; let u = 0, v = 0;
      if (h > 1e-3) { u = HU[k] / h; v = HV[k] / h; const s2 = u * u + v * v; if (s2 > 225) { const f = 15 / Math.sqrt(s2); u *= f; v *= f; HU[k] = h * u; HV[k] = h * v; } } else { HU[k] = 0; HV[k] = 0; }
      UU[k] = u; VV[k] = v; const a = Math.abs(u) + Math.abs(v) + 2 * Math.sqrt(G * h); if (a > amax) amax = a;
    }
    const dt = Math.min(6, 0.45 * DX / amax), r = dt / DX;
    dH.fill(0); dHU.fill(0); dHV.fill(0);
    for (let j = 0; j < NY; j++) {
      const o = j * NX;
      for (let i = 0; i < NX - 1; i++) { const a = o + i; face(a, a + 1, UU[a], VV[a], UU[a + 1], VV[a + 1], 0); }
      dHU[o] += 0.5 * G * H[o] * H[o]; // баруун хил — хана
      const e = o + NX - 1, h = H[e]; if (h > 0) { const q = Math.max(0, HU[e]); dH[e] -= q; dHU[e] -= q * UU[e] + 0.5 * G * h * h; dHV[e] -= q * VV[e]; st.vout += q * DX * dt; } // зүүн хил — чөлөөт гаралт
    }
    for (let j = 0; j < NY - 1; j++) { const o = j * NX; for (let i = 0; i < NX; i++) { const a = o + i, b = a + NX; face(a, b, VV[a], UU[a], VV[b], UU[b], 1); } }
    for (let i = 0; i < NX; i++) { const a = i, b = (NY - 1) * NX + i; dHV[a] += 0.5 * G * H[a] * H[a]; dHV[b] -= 0.5 * G * H[b] * H[b]; }
    // орох урсац (гольдрилын нүднүүдэд масс + импульс)
    const Q = Qin(st.t); st.vin += Q * dt;
    for (const [k, w] of INF) { const q = Q * w / DX; dH[k] += q; dHU[k] += q * Math.min(3, q / Math.max(H[k], 0.4)); }
    const t1 = st.t + dt;
    for (let k = 0; k < N; k++) {
      let h = H[k] + r * dH[k];
      if (h <= 1e-6) { H[k] = 0; HU[k] = 0; HV[k] = 0; continue; }
      let hu = HU[k] + r * dHU[k], hv = HV[k] + r * dHV[k];
      const hh = h > 0.05 ? h : 0.05, s = Math.sqrt(hu * hu + hv * hv) / h, f = 1 / (1 + dt * G * NM[k] * NM[k] * s / (hh * Math.cbrt(hh)));
      hu *= f; hv *= f; H[k] = h; HU[k] = hu; HV[k] = hv;
      if (h > MXH[k]) MXH[k] = h;
      const dv = Math.sqrt(hu * hu + hv * hv); if (dv > MXD[k]) MXD[k] = dv;
      if (ARR[k] < 0 && h > 0.1 && !WET0[k]) { ARR[k] = t1; if (TOWN[k] && st.arr < 0) st.arr = t1; }
    }
    return dt;
  }
  function breachUpd() {
    if (scn() === "dam") { if (!st.broke) { st.broke = true; for (let k = 0; k < N; k++) if (DAM[k] && Math.abs(DS[k]) < 140) Z[k] = ZN[k]; st.terr = true; st.brk = st.t; } return; }
    if (scn() !== "breach" || +X.p.lev <= 0) return;
    const Hl = +X.p.lev, crest = Bk(BRI + 1) + Hl;
    if (st.brk < 0) { let ws = 0; for (let j = 0; j < NY; j++) { const k = j * NX + BRI + 1; if (CL[k] === 1 && H[k] > 0) ws = Math.max(ws, Z[k] + H[k]); }
      if (ws >= crest - Math.max(0.3, 0.35 * Hl)) { st.brk = st.t; X.note("Далан шүүрэлтээс цоорч эхэллээ (ачаалал > 65 %)"); } else return; }
    const f = clamp((st.t - st.brk) / 900, 0, 1);
    if (!st.broke || f < 1) { for (let k = 0; k < N; k++) if (BRK[k]) Z[k] = Math.max(ZN[k], lerp(Bk(k % NX) + Hl, ZN[k], f)); st.terr = true; if (f >= 1) st.broke = true; }
  }
  function simulate(budget) {
    const t0 = performance.now(); let n = 0;
    while (st.debt > 0 && st.t < tEnd() && n < 600) {
      breachUpd(); const dt = step(); st.t += dt; st.debt -= dt; st.dt = dt; n++; st.sim = true;
      if (st.t >= st.next) { st.next += 120; const th = +(st.t / 3600).toFixed(3); CH[0].push([th, +H[KT].toFixed(3)]); CH[1].push([th, +H[KR].toFixed(3)]); st.chd = true; }
      if (H[KT] > st.hpk) st.hpk = H[KT]; if (H[KR] > st.hpkR) st.hpkR = H[KR];
      if ((n & 3) === 0 && performance.now() - t0 > budget) break;
    }
    if (st.chd) { st.chd = false; X.plotSet(0, CH[0]); X.plotSet(1, CH[1]); }
    if (st.t >= tEnd() && !st.done) finish();
  }
  function stats() {
    let area = 0, vmax = 0, dvmax = 0, vol = 0, flooded = 0;
    for (let k = 0; k < N; k++) { vol += H[k]; const h = H[k]; if (h > 0.05) { const v = Math.hypot(HU[k], HV[k]) / h; if (v > vmax) vmax = v; } if (WET0[k] || CL[k] === 1) continue; if (MXH[k] > 0.05) area++; if (MXD[k] > dvmax) dvmax = MXD[k]; }
    for (const hs of HOUSE) if (MXH[hs.k] > 0.3) flooded++;
    vol *= DX * DX; const err = (vol - st.vol0 - st.vin + st.vout) / Math.max(1, st.vin + st.vol0) * 100;
    return { area: area * DX * DX / 1e4, vmax, dvmax, flooded, err };
  }
  const SCN = { over: "Гол хальж үерлэх", dam: "Далан эвдрэх", breach: "Далан цоорох" };
  function finish() {
    st.done = true; st.run = false; X.act("run", { n: "Тооцоо эхлүүлэх", icon: "play", on: false });
    const s = stats(), hz = dvClass(s.dvmax);
    X.result(`<b>${SCN[scn()]}</b>${scn() !== "dam" ? `, Q<sub>оргил</sub> = ${sp(+X.p.qp)} м³/с` : ""}, хамгаалалтын далан ${+X.p.lev > 0 ? nf(+X.p.lev, 2) + " м" : "байхгүй"}: ` +
      (st.arr >= 0 ? `ус хотод <b>${hhmm(st.arr)}</b>-д хүрч, хэмжүүр дээрх гүн хамгийн ихдээ <b>${nf(st.hpk, 2)} м</b>, ${s.flooded}/${HOUSE.length} байшин (h > 0.3 м) үерт автлаа. ` : `ус хотод <b>хүрсэнгүй</b> — далан хотыг хамгаалж чадлаа. `) +
      `Үерт автсан талбай ${nf(s.area, 1)} га, хамгийн их DV = ${nf(s.dvmax, 2)} м²/с (${hz.n}). Эзлэхүүний балансын алдаа ${nf(s.err, 3)} % — схем масс хадгалж байна.`);
    X.step(3);
  }
  const DVC = [[0.3, "бага (H1)"], [0.6, "дунд (H2–H3) — хүүхэд, өндөр настан, машинд аюултай"], [1.0, "их (H4) — бүх хүн, машинд аюултай"], [1e9, "онц их (H5–H6) — барилга эвдэрнэ"]];
  const dvClass = (v) => { const i = DVC.findIndex((c) => v <= c[0]); return { i, n: DVC[i][1].split(" — ")[0] }; };

  /* ---- 3D ---- */
  plinth(X, NX * CS + 0.3, NY * CS + 0.26, BASE, 0, 0, "#3f3f46");
  const TG = gridMesh(NX, NY, XO, ZO, CS, CS, own(X, "#ffffff", { vc: true, r: 0.95 }));
  for (let k = 0; k < N; k++) TG.pos[k * 3 + 1] = ey(ZN[k]);
  X.g.add(TG.mesh); X.tag(TG.mesh, "Голын хөндийн рельеф (Δx = 20 м, босоо масштаб 8×)");
  const SK = skirtMesh(TG, BASE, own(X, "#7c6a52", { r: 0.95, side: true })); X.g.add(SK.mesh);
  const WG = gridMesh(NX, NY, XO, ZO, CS, CS, own(X, "#ffffff", { vc: true, r: 0.18, m: 0.05, op: 0.86, dw: true }));
  WG.mesh.renderOrder = 2; X.g.add(WG.mesh); X.tag(WG.mesh, "Усны гадарга (гүехэн усны тэгшитгэлийн шийд)");
  const C = { bed: lin("#8d7b5e"), g1: lin("#86ad5e"), g2: lin("#6f9a4c"), hill: lin("#6b8a45"), hill2: lin("#8c8a5c"), town: lin("#bdb7a8"), road: lin("#5b6170"), lev: lin("#a99366"), dam: lin("#cfd5dc"), ero: lin("#9a7b52") };
  function paintTerrain() {
    const P = TG.pos, A = TG.col;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i; P[k * 3 + 1] = ey(Z[k]);
      const zx = Z[j * NX + Math.max(0, i - 1)] - Z[j * NX + Math.min(NX - 1, i + 1)], zy = Z[Math.max(0, j - 1) * NX + i] - Z[Math.min(NY - 1, j + 1) * NX + i];
      const sh = clamp(1 + (zx * 0.8 + zy * 0.5) * 0.18, 0.72, 1.25), nn = nz2(i / 1.3, j / 1.3);
      let c; const Hl = +X.p.lev;
      if (scn() === "dam" && DAM[k] && Z[k] > ZN[k] + 0.5) c = C.dam;
      else if (scn() === "dam" && DAM[k] && Math.abs(DS[k]) < 140 && st.broke) c = C.ero;
      else if (LEV[k] && Hl > 0) c = BRK[k] && st.brk >= 0 ? C.ero : C.lev;
      else if (CL[k] === 1) c = C.bed; else if (CL[k] === 4) c = C.road; else if (CL[k] === 3) c = C.town;
      else if (CL[k] === 2) { const t = clamp((Z[k] - 12) / 14, 0, 1); c = [lerp(C.hill[0], C.hill2[0], t), lerp(C.hill[1], C.hill2[1], t), lerp(C.hill[2], C.hill2[2], t)]; }
      else c = nn > 0.5 ? C.g1 : C.g2;
      A[k * 3] = c[0] * sh; A[k * 3 + 1] = c[1] * sh; A[k * 3 + 2] = c[2] * sh;
    }
    TG.done(); SK.upd(); st.terr = false;
  }
  // байшингууд (InstancedMesh), мод
  const HOUSE = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; if (CL[k] === 3 && i % 2 === 0 && j % 2 === 0 && R() < 0.85) HOUSE.push({ k, i, j, w: 0.075 + R() * 0.03, d: 0.08 + R() * 0.03, h: 0.15 + R() * 0.1, c: ["#e7e5e4", "#d6d3d1", "#fde68a", "#cbd5e1", "#fecaca"][(i + j) % 5] }); }
  const HM = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), own(X, "#ffffff", { r: 0.7 }), HOUSE.length);
  const ROOF = new T.InstancedMesh(new T.ConeGeometry(0.72, 0.5, 4).rotateY(Math.PI / 4).translate(0, 0.25, 0), own(X, "#ffffff", { r: 0.8, flat: true }), HOUSE.length);
  const RFC = X.col("#6b4f45"), FLC = X.col("#ef2b2b");
  { const m4 = new T.Matrix4(), cc = new T.Color(); HOUSE.forEach((hs, n) => {
      const x = ex(hs.i) + (R() - 0.5) * 0.03, z = ez(hs.j) + (R() - 0.5) * 0.03, y = ey(ZN[hs.k]) - 0.015; hs.c0 = X.col(hs.c);
      m4.makeScale(hs.w, hs.h, hs.d); m4.setPosition(x, y, z); HM.setMatrixAt(n, m4); HM.setColorAt(n, cc.copy(hs.c0));
      m4.makeScale(hs.w, hs.w * 0.9, hs.d); m4.setPosition(x, y + hs.h, z); ROOF.setMatrixAt(n, m4); ROOF.setColorAt(n, RFC); hs.fl = false; });
    X.g.add(HM); X.g.add(ROOF); X.tag(HM, "Суурин газрын байшин (0.3 м-ээс гүн усанд автсан бол дээвэр нь улаан)"); X.tag(ROOF, "Байшингийн дээвэр (улаан — үерт автсан)"); }
  { const pts = []; for (let n = 0; n < 900 && pts.length < 80; n++) { const i = 2 + Math.floor(R() * (NX - 4)), j = 1 + Math.floor(R() * (NY - 2)), k = j * NX + i; if (CL[k] === 2 && !DAM[k] && Math.abs(i - LEVI) > 1) pts.push([ex(i), ey(ZN[k]) - 0.01, ez(j), 0.7 + R() * 0.5]); } trees(X, pts); }
  // хэмжүүрийн шон (хот, гол)
  const gaugePost = (k, c) => { const i = k % NX, j = (k / NX) | 0, y = ey(ZN[k]); const p = X.add(X.cyl(0.012, 0.012, 0.42, "#f8fafc", { r: 0.4 }), ex(i) + 0.05, y - 0.02, ez(j)); const b = X.add(X.box(0.05, 0.12, 0.012, c), ex(i) + 0.05, y + 0.26, ez(j) + 0.012); return [p, b]; };
  { const [p] = gaugePost(KT, "#dc2626"); X.tag(p, "Хотын хэмжүүр — гүн ба хугацааг бүртгэнэ"); const rk = KR - 2 * NX; const [p2] = gaugePost(rk + 3 * NX, "#2563eb"); X.tag(p2, "Голын хэмжүүр"); }
  // шошго
  const lbRiv = X.label("Гол", [ex(6), ey(Bk(6)) + 0.35, ez(jc(6))]);
  const lbTown = X.label("Хот", [ex(78), ey(ZN[Math.round(jc(78) + 16) * NX + 78]) + 0.55, ez(jc(78) + 16)]);
  const lbLev = X.label("Хамгаалалтын далан", [ex(36), ey(Bk(36)) + 0.5, ez(jc(36) + 2.5)]);
  const lbDam = X.label("Усан сангийн далан", [ex(DAMI), ey(DAMC) + 0.3, ez(jc(DAMI) - 9)]);
  const lbG = X.label("", [ex(70), ey(ZN[KT]) + 0.62, ez((KT / NX) | 0)], { cls: "big" });
  // аюулын тайлбар (overlay)
  const ov = X.overlay({ title: "Зураглал", w: 300, h: 58 });
  const LDEP = lut([[0, "#4fa3e3"], [0.2, "#2b80d2"], [0.5, "#1b5fb4"], [1, "#0b2f7a"]]), LVEL = lut([[0, "#dbeafe"], [0.3, "#22d3ee"], [0.6, "#facc15"], [1, "#dc2626"]]);
  const LARR = lut([[0, "#b91c1c"], [0.35, "#f97316"], [0.7, "#facc15"], [1, "#bbf7d0"]]), HZC = ["#fde68a", "#fb923c", "#dc2626", "#7e22ce"].map(lin), HZCSS = ["#fde68a", "#fb923c", "#dc2626", "#7e22ce"];
  function legend() {
    const v = X.p.view, key = v + "|" + scn() + "|" + st.amx; if (st.leg === key) return; st.leg = key;
    const c = ov.ctx; c.clearRect(0, 0, 300, 58); c.fillStyle = "#0b1020"; c.fillRect(0, 0, 300, 58);
    const tA = st.amx / 3600;
    if (v === "haz") { ov.title("Аюулын зэрэг DV = h·v, м²/с"); const lab = ["≤ 0.3 H1", "≤ 0.6 H2–3", "≤ 1.0 H4", "> 1.0 H5–6"]; HZCSS.forEach((cc, i) => { c.fillStyle = cc; c.fillRect(12 + i * 70, 8, 62, 14); txt(c, lab[i], 43 + i * 70, 34, { f: F(11, 700), a: "center", c: "#e2e8f0" }); }); }
    else if (v === "vel") { ov.title("Урсгалын хурд |v|, м/с"); colorbar(c, LVEL, 12, 8, 276, 14, [[0, "0"], [0.25, "1"], [0.5, "2"], [0.75, "3"], [1, "≥ 4"]]); }
    else if (v === "arr") { ov.title("Үер хүрэх хугацаа, ц:мм"); colorbar(c, LARR, 12, 8, 276, 14, [0, 0.25, 0.5, 0.75, 1].map((t) => [t, hhmm(t * tA * 3600)])); }
    else { ov.title(v === "hmax" ? "Хамгийн их гүн (үерийн хүрээ), м" : "Усны гүн h, м"); colorbar(c, LDEP, 12, 8, 276, 14, [[0, "0"], [0.2, "1"], [0.4, "2"], [0.6, "3"], [0.8, "4"], [1, "≥ 5"]]); }
  }
  function paint() {
    if (st.terr) paintTerrain();
    let am = 0; for (let k = 0; k < N; k++) if (ARR[k] > am) am = ARR[k]; st.amx = Math.max(900, Math.ceil(am / 900) * 900);
    const v = X.p.view, P = WG.pos, A = WG.col, env = v === "hmax" || v === "arr", tA = st.amx;
    for (let k = 0; k < N; k++) {
      const h = env ? (WET0[k] ? H[k] : MXH[k]) : H[k], wet = h > 0.02;
      P[k * 3 + 1] = wet ? ey(Z[k] + h) + 0.006 : ey(Z[k]) - 0.04;
      if (v === "depth" || v === "hmax") LDEP.put(A, k, h / 5);
      else if (v === "vel") LVEL.put(A, k, (H[k] > 0.02 ? Math.hypot(HU[k], HV[k]) / H[k] : 0) / 4);
      else if (v === "arr") { if (WET0[k]) LDEP.put(A, k, h / 5); else LARR.put(A, k, ARR[k] >= 0 ? ARR[k] / tA : 1); }
      else { const dv = Math.hypot(HU[k], HV[k]), c = HZC[dv <= 0.3 ? 0 : dv <= 0.6 ? 1 : dv <= 1.0 ? 2 : 3]; if (WET0[k] && dv <= 0.3) LDEP.put(A, k, h / 5); else { A[k * 3] = c[0]; A[k * 3 + 1] = c[1]; A[k * 3 + 2] = c[2]; } }
    }
    WG.done();
    let ch = false; HOUSE.forEach((hs, n) => { const f = MXH[hs.k] > 0.3; if (f !== hs.fl) { hs.fl = f; ROOF.setColorAt(n, f ? FLC : RFC); ch = true; } });
    if (ch) ROOF.instanceColor.needsUpdate = true;
    legend();
    setL(lbG, `h = ${nf(H[KT], 2)} м`);
    lbLev.show(+X.p.lev > 0); lbDam.show(scn() === "dam");
  }
  const runBtn = () => X.act("run", { n: st.run ? "Түр зогсоох" : st.sim && !st.done ? "Үргэлжлүүлэх" : "Тооцоо эхлүүлэх", icon: st.run ? "pause" : "play", on: st.run });
  const SPD = () => +X.p.spd;

  return {
    title: "Үерийн тархалт — 2D гүехэн усны загвар",
    goal: "Голын хөндийн 2 × 1.2 км хэсэгт (20 м-ийн 6 000 нүд) <b>гүехэн усны тэгшитгэлийг</b> төгсгөлөг эзлэхүүний аргаар шийдэж, гол хальж үерлэх, усан сангийн далан эвдрэх, хамгаалалтын далан цоорох үед ус хэрхэн тархахыг загварчлах; хотод хүрэх хугацаа, гүн, аюулын зэрэг (h·v), үерийн хүрээг тодорхойлж, хамгаалалтын даланы өндрийг үнэлэх.",
    kit: ["Голын хөндийн DEM (Δx = 20 м, 100 × 60 нүд)", "Гидродинамик загвар: Русановын урсгал + гидростатик сэргээлт", "Орох урсацын гидрограф (гамма хэлбэр)", "Хамгаалалтын шороон далан (өндөр 0–4 м)", "Усан сан ба газар далан (H ≈ 14 м)", "Хотын ба голын хэмжүүр (гүн–хугацаа)", "Маннингийн барзгаршлын илтгэлцүүр"],
    theory: "<b>Гүехэн усны (Сен-Венаны 2D) тэгшитгэл</b>, консерватив хэлбэр:<br>∂h/∂t + ∂(hu)/∂x + ∂(hv)/∂y = 0<br>∂(hu)/∂t + ∂(hu² + ½gh²)/∂x + ∂(huv)/∂y = −gh·∂z<sub>b</sub>/∂x − g n² u|V| / h<sup>1/3</sup> (y-д мөн адил).<br>" +
      "<b>Төгсгөлөг эзлэхүүн:</b> U<sub>i</sub><sup>n+1</sup> = U<sub>i</sub><sup>n</sup> − Δt/Δx·(F<sub>i+½</sub> − F<sub>i−½</sub>); Русановын урсгал F = ½(F<sub>L</sub> + F<sub>R</sub>) − ½a(U<sub>R</sub> − U<sub>L</sub>), a = max(|u| + √(gh)). " +
      "<b>Гидростатик сэргээлт</b> (Audusse, 2004): z* = max(z<sub>L</sub>, z<sub>R</sub>), h<sub>L</sub>* = max(0, h<sub>L</sub> + z<sub>L</sub> − z*) — тайван нуурын төлөвийг яг хадгалж (well-balanced), хуурай нүдэнд h ≥ 0-ийг баталгаажуулна. " +
      "<b>CFL:</b> Δt = 0.45·Δx / max(|u| + |v| + 2√(gh)). Үрэлтийг хагас далд аргаар: (hu)<sup>n+1</sup> = (hu)* / (1 + Δt·g n²|V| / h<sup>4/3</sup>).<br>" +
      "<b>Далан эвдрэх:</b> Риттерийн шийдлээр үерийн давалгааны урд хэсэг 2√(gh<sub>0</sub>) хурдтай (h<sub>0</sub> = 13 м бол ≈ 22 м/с) тархана; бодит хөндийд үрэлт, тэлэлтээс болж удааширна.<br>" +
      "<b>Аюулын зэрэг</b> (Australian Rainfall & Runoff 2019, H1–H6): DV = h·v ≤ 0.3 м²/с — H1, ерөнхийдөө аюулгүй; ≤ 0.6 (h ≤ 1.2 м) — H2–H3, машин, хүүхэд, өндөр настанд аюултай; ≤ 1.0 (h ≤ 2 м) — H4, бүх хүн, машинд аюултай; ≤ 4.0 — H5, барилга бүтцийн эвдрэлд өртөнө; > 4.0 — H6, бүх төрлийн барилга нурж болзошгүй.",
    safety: "Бодит үерийн үед <b>0.5 м-ээс гүн эсвэл 1 м/с-ээс хурдан</b> усаар явган, машинаар гарахыг хориглоно (h·v ≥ 0.6 м²/с үед насанд хүрэгч хүн тэнцвэрээ алдана). Хамгаалалтын даланг шүүрэлт, цооролт, налууны гулсалтаар үерийн үеэр байнга эргүүлдэн шалгаж, эвдрэлийн шинж илэрмэгц хүн амыг нүүлгэнэ. Загварын үр дүнг үерийн эрсдэлийн зурагт ашиглахын өмнө хэмжсэн түвшингээр шалгаж тохируулна.",
    steps: ["Хувилбар, хамгаалалтын даланы өндөр, оргил зарцуулалт, татмын барзгаршлыг сонгоно.", "«Тооцоо эхлүүлэх» — гүехэн усны тэгшитгэлийг шийдэж, ус хөндийгөөр тархахыг ажиглана.", "Зураглалыг «аюул DV», «хурд», «хамгийн их гүн», «хүрэх хугацаа» болгон сольж харна.", "Тооцоо дуусахад (эсвэл явцад) үр дүнг хүснэгтэд бичнэ.", "Даланы өндрийг өөрчилж (0, 1.5, 3 м г.м) дахин тооцож, хотын хамгаалалтыг харьцуулна.", "Далан эвдрэх, далан цоорох хувилбарыг туршиж хүрэх хугацаа, аюулын зэргийг харьцуулна."],
    params: [
      { k: "sc", n: "Хувилбар", opts: [["over", "Гол хальж үерлэх (үерийн гидрограф)"], ["dam", "Усан сангийн далан эвдрэх (H = 14 м)"], ["breach", "Хамгаалалтын далан цоорох"]], v: "over" },
      { k: "lev", n: "Хамгаалалтын даланы өндөр", u: "м", min: 0, max: 4, step: 0.25, v: 1 },
      { k: "qp", n: "Оргил зарцуулалт (гидрограф)", u: "м³/с", min: 600, max: 2000, step: 50, v: 1300 },
      { k: "n", n: "Татмын гадарга", opts: [["0.035", "Бэлчээр, хадлан (n = 0.035)"], ["0.05", "Тариалан, бут (n = 0.050)"], ["0.1", "Шугуй, ой (n = 0.10)"]], v: "0.035" },
      { k: "view", n: "Зураглал", opts: [["depth", "Усны гүн h"], ["haz", "Аюулын зэрэг h·v"], ["vel", "Урсгалын хурд"], ["hmax", "Хамгийн их гүн (үерийн хүрээ)"], ["arr", "Үер хүрэх хугацаа"]], v: "depth" },
      { k: "spd", n: "Загварын хурд", opts: [["300", "×300 (1 с = 5 мин)"], ["600", "×600 (1 с = 10 мин)"], ["1500", "×1500 (боломжит дээд)"]], v: "600" },
    ],
    actions: [{ k: "restart", n: "Анхны төлөв", icon: "reset" }, { k: "run", n: "Тооцоо эхлүүлэх", icon: "play", pri: true }, { k: "rec", n: "Үр дүн бичих", icon: "rec" }],
    chart: { x: "t, цаг", y: "Усны гүн, м", type: "line", series: [{ n: "Хотын хэмжүүр", c: "#dc2626" }, { n: "Голын хэмжүүр", c: "#2563eb" }] },
    cols: ["Хувилбар", "Далан, м", "Q оргил, м³/с", "Хотод хүрэх", "h max хот, м", "Талбай, га", "Байшин", "DV max, м²/с"],
    view: { pos: [0, 11.6, 10.2], target: [0, 0.3, 0.7] },
    reset() { st.run = false; st.ff = -1; init(); paint(); runBtn(); },
    onParam(k) {
      if (k === "view") { X.step(2); paint(); return; }
      if (k === "spd") return;
      const was = st.sim; st.run = false; st.ff = -1; init(); paint(); runBtn();
      if (was) X.note("Параметр өөрчлөгдсөн тул тооцоог эхнээс нь эхлүүлэхэд бэлэн боллоо");
      X.step(k === "lev" && st.rec ? 4 : k === "sc" && st.rec ? 5 : 0);
    },
    onAction(k) {
      if (k === "run") { if (st.done) init(); st.run = !st.run; runBtn(); X.step(1);
        if (st.run && scn() === "breach" && +X.p.lev <= 0) X.note("Хамгаалалтын далангийн өндөр 0 м — цоорох далан байхгүй тул гол хальж үерлэх хувилбартай адил болно. Даланы өндрийг 1–3 м болгоно уу."); }
      else if (k === "restart") { st.run = false; st.ff = -1; init(); paint(); runBtn(); }
      else if (k === "rec") {
        if (!st.sim) { X.note("Эхлээд «Тооцоо эхлүүлэх»-ийг дарж загварыг ажиллуулна уу", true); return; }
        const s = stats();
        X.row([SCN[scn()] + (st.done ? "" : ` (${hhmm(st.t)})`), +X.p.lev > 0 ? nf(+X.p.lev, 2) : "—", scn() === "dam" ? "далан" : sp(+X.p.qp), st.arr >= 0 ? hhmm(st.arr) : "хүрээгүй", nf(st.hpk, 2), nf(s.area, 1), `${s.flooded}/${HOUSE.length}`, nf(s.dvmax, 2)]);
        st.rec++; X.step(3); if (st.rec >= 2) X.step(4);
      }
    },
    tick(dt) {
      if (st.ff > st.t) { st.debt = st.ff - st.t; simulate(30); if (st.t >= st.ff - 1e-6) st.ff = -1; }
      else if (st.run) { st.debt = Math.min(st.debt + dt * SPD(), 120); simulate(14); }
      if (st.gate(dt)) paint();
    },
    read() {
      const s = stats();
      return [["Загварын хугацаа", hhmm(st.t), "ц:мм"], ["Орох зарцуулалт Q", sp(Qin(st.t)), "м³/с"], ["Гүн — хотын хэмжүүр", nf(H[KT], 2), "м"], ["Гүн — голын хэмжүүр", nf(H[KR], 2), "м"],
        ["Ус хотод хүрсэн", st.arr >= 0 ? hhmm(st.arr) : "—", "ц:мм"], ["Үерт автсан талбай", nf(s.area, 1), "га"], ["Үерт автсан байшин", `${s.flooded} / ${HOUSE.length}`],
        ["Хамгийн их хурд", nf(s.vmax, 2), "м/с"], ["Хамгийн их DV = h·v", `${nf(s.dvmax, 2)} (${dvClass(s.dvmax).n})`, "м²/с"], ["Тооцооны алхам Δt", nf(st.dt, 2), "с"], ["Эзлэхүүний балансын алдаа", nf(s.err, 4), "%"]];
    },
    busy: () => st.run || st.ff > st.t,
    snap: () => ({ t: +st.t.toFixed(1), run: st.run, rec: st.rec }),
    load(s) { if (!s) return; st.rec = s.rec || 0; const t = clamp(+s.t || 0, 0, tEnd()); if (t < st.t - 1) init(); st.ff = t > st.t + 1 ? t : -1; st.run = !!s.run; runBtn(); },
  };
};

/* ======================= rain — бороо–урсацын загвар (SCS-CN, нэгж гидрограф) ======================= */
MODES.rain = (X) => {
  const NX = 64, NY = 40, N = NX * NY, CELL = 70, CS = 0.148, VS = 0.0032, BASE = 0.12, XO = -7.3, ZO = -3.0, OI = 40, OJ = NY - 1, DT = 10 / 60;
  const ZR = demGen(NX, NY, CELL, 23, { oi: OI, oj: OJ, z0: 1340, grad: 0.03, amp: 120, ridge: 150, pers: 0.55, e0: 0.1, out: 0.5, wob: 0.22 });
  const Z = Float64Array.from(ZR); pfill(Z, NX, NY, 0.01);
  const { DIR, SLP } = d8(Z, NX, NY, CELL), { ACC } = accum(Z, DIR, N, 0);
  let OUT = OJ * NX + OI; for (let i = 0; i < NX; i++) { const k = OJ * NX + i; if (ACC[k] > ACC[OUT]) OUT = k; }
  const BS = basin(DIR, N, OUT, NX, CELL), M = BS.M, NC = BS.cells.length, AREA = NC * CELL * CELL / 1e6;
  let LP = 0, SRC = OUT; for (const k of BS.cells) if (BS.DST[k] > LP) { LP = BS.DST[k]; SRC = k; }
  const DH = Z[SRC] - Z[OUT], SCH = DH / LP; let YS = 0; for (const k of BS.cells) YS += SLP[k]; YS = YS / NC * 100; // дундаж налуу, %
  let ZMIN = 1e9, ZMAX = -1e9; for (let k = 0; k < N; k++) { ZMIN = Math.min(ZMIN, ZR[k]); ZMAX = Math.max(ZMAX, ZR[k]); }
  const ey = (z) => BASE + 0.12 + (z - ZMIN) * VS, ex = (i) => XO + i * CS, ez = (j) => ZO + j * CS;
  // газар ашиглалт: 0 ой, 1 бэлчээр (тал хээр), 2 тариалан, 3 хотжсон
  const R = rng(77), nA = vnoise(R, 9, 6), nB = vnoise(R, 7, 5), LU0 = new Uint8Array(N), LU = new Uint8Array(N);
  { const zs = BS.cells.map((k) => Z[k]).sort((a, b) => a - b), q70 = zs[Math.floor(NC * 0.62)], q25 = zs[Math.floor(NC * 0.22)];
    for (let k = 0; k < N; k++) { const i = k % NX, j = (k / NX) | 0, a = nA(i / 7, j / 6.6), b = nB(i / 9, j / 8);
      LU0[k] = Z[k] > q70 && a > 0.38 && (j < 26) ? 0 : Z[k] < q25 && b > 0.42 && ACC[k] < 40 ? 2 : 1; } }
  const UORD = BS.cells.filter((k) => ACC[k] < 60).map((k) => [k, BS.DST[k] + 900 * nB((k % NX) / 4, ((k / NX) | 0) / 4)]).sort((a, b) => a[1] - b[1]).map((p) => p[0]);
  const CNT = [[30, 55, 70, 77], [49, 69, 79, 84], [67, 78, 85, 89], [77, 85, 90, 92]], CR = [0.15, 0.25, 0.35, 0.75], IMP = 0.65, SOIL = { A: 0, B: 1, C: 2, D: 3 };
  const LUN = ["ой", "тал хээр, бэлчээр", "тариалан", "хотжсон (65 % хатуу хучилттай)"];
  const iIDF = (T, d) => 520 * Math.pow(T, 0.22) / Math.pow(d + 12, 0.78); // мм/ц, d — минут
  const QB = 0.12; // суурь урсац, м³/с
  function landUse(urb) { LU.set(LU0); const nu = Math.round(urb / 100 * NC); for (let n = 0; n < nu && n < UORD.length; n++) LU[UORD[n]] = 3; const fr = [0, 0, 0, 0]; for (const k of BS.cells) fr[LU[k]]++; return fr.map((v) => v / NC); }
  // Нэг хувилбарын бүрэн тооцоо (цэвэр функц)
  function calc(P) {
    const T = +P.T, D = +P.dur, sg = SOIL[P.soil], fr = landUse(+P.urb);
    let CN2 = 0, C = 0; fr.forEach((f, u) => { CN2 += f * CNT[u][sg]; C += f * Math.min(0.95, CR[u] + (sg - 1) * 0.05); });
    const CN = P.amc === "1" ? 4.2 * CN2 / (10 - 0.058 * CN2) : P.amc === "3" ? 23 * CN2 / (10 + 0.13 * CN2) : CN2;
    const lam = +(P.lam || 0.2), S0 = 25400 / CN - 254, S = lam === 0.2 ? S0 : 25.4 * 1.33 * Math.pow(S0 / 25.4, 1.15), Ia = lam * S, nb = Math.round(D / DT);
    const cum = (k) => iIDF(T, k * 10) * k * 10 / 60, inc = []; for (let k = 1; k <= nb; k++) inc.push(cum(k) - cum(k - 1));
    const pos = [], c0 = Math.floor((nb - 1) / 2); for (let s = 0; pos.length < nb; s++) { for (const p of s ? [c0 + s, c0 - s] : [c0]) if (p >= 0 && p < nb && pos.length < nb) pos.push(p); }
    const Pb = new Array(nb).fill(0); inc.forEach((v, n) => (Pb[pos[n]] = v));
    const Pe = []; let Pc = 0, Qc = 0; for (const p of Pb) { Pc += p; const q = Pc > Ia ? (Pc - Ia) ** 2 / (Pc - Ia + S) : 0; Pe.push(q - Qc); Qc = q; }
    const imp = fr[3] * IMP * 100, fac = 1 - imp * (-6.8e-3 + 3.4e-4 * CN2 - 4.3e-7 * CN2 * CN2 - 2.2e-8 * CN2 ** 3);
    const tL0 = Math.pow(LP * 3.2808, 0.8) * Math.pow(1000 / CN2 - 9, 0.7) / (1900 * Math.sqrt(YS)), tL = tL0 * clamp(fac, 0.35, 1);
    const Tp = DT / 2 + tL, qp = 0.208 * AREA / Tp, Tb = 2.67 * Tp, nU = Math.ceil(Tb / DT) + 1, U = [];
    for (let j = 1; j <= nU; j++) { const t = j * DT; U.push(t <= Tp ? qp * t / Tp : t <= Tb ? qp * (Tb - t) / (Tb - Tp) : 0); }
    const nT = nb + nU + 6, Q = new Array(nT).fill(QB);
    for (let n = 0; n < nT; n++) for (let m = 0; m <= n && m < nb; m++) { const u = U[n - m]; if (u) Q[n] += Pe[m] * u; }
    let Qp = 0, tp = 0; Q.forEach((q, n) => { if (q > Qp) { Qp = q; tp = (n + 1) * DT; } });
    const tc = 0.0195 * Math.pow(LP, 0.77) * Math.pow(SCH, -0.385), Cf = T >= 100 ? 1.25 : T >= 50 ? 1.2 : T >= 25 ? 1.1 : 1, Ce = Math.min(1, C * Cf), ir = iIDF(T, Math.max(10, tc)), Qr = 0.278 * Ce * ir * AREA;
    return { T, D, fr, CN2, CN, S, Ia, Pb, Pe, Ptot: Pc, Qmm: Qc, tL, tL0, fac, imp, Tp, qp, Tb, Q, Qp, tp, tc, C: Ce, ir, Qr, nb, imax: Math.max(...Pb) / DT };
  }
  // гарцын суваг: трапец b = 4 м, m = 1.5, n = 0.035, i = 0.01 → h(Q)
  const stageOf = (Q) => { let a = 0, b = 6; for (let n = 0; n < 40; n++) { const h = (a + b) / 2, A = h * (4 + 1.5 * h), P_ = 4 + 2 * h * Math.sqrt(3.25), q = A * Math.pow(A / P_, 2 / 3) * 0.1 / 0.035; if (q > Q) b = h; else a = h; } return (a + b) / 2; };

  const st = { t: 0, run: false, res: null, cmpQ: null, rec: 0, gate: gate(5), mark: -1, scr: -1, done: false };
  /* ---- 3D: газрын загвар ---- */
  plinth(X, NX * CS + 0.25, NY * CS + 0.25, BASE, XO + (NX - 1) * CS / 2, ZO + (NY - 1) * CS / 2, "#3f3f46");
  const TG = gridMesh(NX, NY, XO, ZO, CS, CS, own(X, "#ffffff", { vc: true, r: 0.95 }));
  for (let k = 0; k < N; k++) TG.pos[k * 3 + 1] = ey(ZR[k]);
  TG.done(); X.g.add(TG.mesh); X.tag(TG.mesh, `Сав газрын загвар: F = ${nf(AREA, 1)} км², голын урт L = ${nf(LP / 1000, 2)} км (босоо масштаб 1.5×)`);
  const SK = skirtMesh(TG, BASE, own(X, "#7c6a52", { r: 0.95, side: true })); X.g.add(SK.mesh);
  { // ус хагалбарын шугам (сав газрын хил)
    const seg = [], y = (k) => ey(ZR[k]) + 0.02;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; if (!M[k]) continue;
      const add = (a, b, c, d, k2) => { const yy = Math.max(y(k), k2 >= 0 ? y(k2) : 0); seg.push(a, yy, b, c, yy, d); };
      const x0 = ex(i) - CS / 2, x1 = ex(i) + CS / 2, z0 = ez(j) - CS / 2, z1 = ez(j) + CS / 2;
      if (i === 0 || !M[k - 1]) add(x0, z0, x0, z1, i ? k - 1 : -1); if (i === NX - 1 || !M[k + 1]) add(x1, z0, x1, z1, i < NX - 1 ? k + 1 : -1);
      if (j === 0 || !M[k - NX]) add(x0, z0, x1, z0, j ? k - NX : -1); if (j === NY - 1 || !M[k + NX]) add(x0, z1, x1, z1, j < NY - 1 ? k + NX : -1); }
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(Float32Array.from(seg), 3));
    const ln = new T.LineSegments(geo, new T.LineBasicMaterial({ color: X.col("#7f1d1d") })); X.g.add(ln);
  }
  // хотжсон хэсгийн байшин
  const HMX = UORD.length, HM = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), own(X, "#e5e7eb", { r: 0.7 }), HMX);
  const m4 = new T.Matrix4();
  function houses(urb) { const nu = Math.round(urb / 100 * NC); for (let n = 0; n < HMX; n++) { const k = UORD[n], s = n < nu ? 1 : 0; m4.makeScale(0.07 * s + 1e-4, 0.06 * s + 1e-4, 0.08 * s + 1e-4); m4.setPosition(ex(k % NX) + ((n * 37) % 5 - 2) * 0.012, ey(ZR[k]) - 0.01, ez((k / NX) | 0)); HM.setMatrixAt(n, m4); } HM.instanceMatrix.needsUpdate = true; }
  X.g.add(HM); X.tag(HM, "Хотжсон хэсэг (барилга, хатуу хучилт)");
  const LC = [lin("#3f6d35"), lin("#a5ad6a"), lin("#c9b27a"), lin("#9ca3af")], WAT = lin("#1d6fd1"), BED = lin("#7c8f6a");
  function paintT(wet, qn) {
    const A = TG.col, wt = clamp(wet / 40, 0, 1);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, zx = ZR[j * NX + Math.max(0, i - 1)] - ZR[j * NX + Math.min(NX - 1, i + 1)], zy = ZR[Math.max(0, j - 1) * NX + i] - ZR[Math.min(NY - 1, j + 1) * NX + i];
      let sh = clamp(1 + (zx * 0.8 + zy * 0.5) * 0.012, 0.7, 1.3) * (1 - 0.22 * wt) * (M[k] ? 1 : 0.72);
      let c = LC[LU[k]];
      if (ACC[k] >= 25) { const f = clamp(0.35 + 0.65 * qn * Math.min(1, Math.log10(ACC[k]) / Math.log10(ACC[OUT])), 0, 1) * (M[k] ? 1 : 0.6); c = [lerp(BED[0], WAT[0], f), lerp(BED[1], WAT[1], f), lerp(BED[2], WAT[2], f)]; sh = Math.max(sh, 0.9); }
      A[k * 3] = c[0] * sh; A[k * 3 + 1] = c[1] * sh; A[k * 3 + 2] = c[2] * sh;
    }
    TG.done(false);
  }
  // гарц: харуулын байр, рейк
  const ox = ex(OUT % NX), oz = ez(OJ) + 0.08, oy = ey(ZR[OUT]);
  X.add(X.box(0.28, 0.22, 0.22, "#f1f5f9"), ox + 0.32, oy - 0.02, oz - 0.15); X.add(X.box(0.32, 0.03, 0.26, "#1e3a8a"), ox + 0.32, oy + 0.2, oz - 0.15);
  X.tag(X.add(X.cyl(0.012, 0.012, 0.36, "#facc15"), ox - 0.12, oy - 0.03, oz - 0.06), "Гарцын ус хэмжих харуул — түвшин, зарцуулалт");
  // бороо (InstancedMesh, байрлал кадр бүр шинэчлэгдэнэ)
  const NR = 520, RM = new T.InstancedMesh(new T.BoxGeometry(0.014, 0.22, 0.014), own(X, "#cfe6fb", { r: 0.3, op: 0.75, e: "#9cc9ee", ei: 0.35 }), NR), drops = [];
  const Rr = rng(5), hAt = (x, z) => { const i = clamp(Math.round((x - XO) / CS), 0, NX - 1), j = clamp(Math.round((z - ZO) / CS), 0, NY - 1); return ey(ZR[j * NX + i]); };
  for (let n = 0; n < NR; n++) { const x = XO + Rr() * (NX - 1) * CS, z = ZO + Rr() * (NY - 1) * CS; drops.push({ x, z, y: 0, y0: hAt(x, z), v: 8 + Rr() * 3 }); drops[n].y = drops[n].y0 + Rr() * 3.4; }
  RM.renderOrder = 3; X.g.add(RM);
  // хур тунадас хэмжигч (сүлдэх шанагат)
  { const g0 = new T.Group(); X.add(g0, 3.35, 0, -2.45);
    g0.add(X.cyl(0.24, 0.26, 0.06, "#64748b")); const p = X.cyl(0.035, 0.035, 1.05, "#cbd5e1", { m: 0.6 }); p.position.y = 0.06; g0.add(p);
    const b = X.cyl(0.22, 0.22, 0.6, "#e5e7eb", { r: 0.35, m: 0.3 }); b.position.y = 1.1; g0.add(b); const f = X.cyl(0.25, 0.22, 0.08, "#94a3b8", { m: 0.5, open: true }); f.position.y = 1.7; g0.add(f);
    X.tag(b, "Сүлдэх шанагат хур тунадас хэмжигч (0.2 мм/шанага)"); }
  // түвшний хоолой (тайвшруулах худгийн загвар, 1 м = 0.5 дм)
  const SG = new T.Group(); X.add(SG, 4.6, 0, 2.3);
  SG.add(X.rbox(0.7, 0.1, 0.7, 0.03, "#334155")); const tube = X.cyl(0.16, 0.16, 2.1, X.glass(), { open: true }); tube.position.y = 0.1; SG.add(tube);
  const wcol = X.cyl(0.14, 0.14, 1, own(X, "#2b7bd6", { r: 0.2, op: 0.8 })); wcol.position.y = 0.1; SG.add(wcol);
  { const [cv, c] = canvas(64, 512); c.fillStyle = "#fefce8"; c.fillRect(0, 0, 64, 512); for (let m = 0; m <= 40; m++) { const y = 512 - m * 512 / 40; line(c, m % 5 ? 40 : 18, y, 64, y, m % 5 ? 2 : 4, "#111827"); if (m % 10 === 0 && m) txt(c, String(m / 10), 4, y + 12, { f: F(18, 800) }); }
    const sc = new T.Mesh(new T.PlaneGeometry(0.16, 2.0), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); sc.position.set(-0.24, 1.1, 0.02); SG.add(sc);
    const bk = X.box(0.2, 2.06, 0.03, "#1f2937"); bk.position.set(-0.24, 0.07, -0.01); SG.add(bk); }
  X.tag(tube, "Гарцын түвшин h (м) — 1 м = 0.5 дм");
  // өгөгдөл бүртгэгч: хиетограф
  const DEV = X.device({ w: 3.4, h: 2.3, d: 0.5, color: "#e2e8f0", screen: { w: 3.15, h: 1.8, y: 1.25, px: 640, bg: "#0b1020" }, label: "Бүртгэгч" }); X.add(DEV.g, 6.0, 0, -2.25);
  X.tag(DEV.g, "Өгөгдөл бүртгэгч: хиетограф (P ба цэвэр бороо Pe)");
  const lbOut = X.label("Гарц", [ox, oy + 0.45, oz]), lbQ = X.label("", [4.6, 0.02, 3.2], { cls: "big" });
  const lbGa = X.label("Ус хагалбар", [ex(10), ey(ZR[6 * NX + 10]) + 0.35, ez(6)]);
  function screen() {
    const r = st.res; DEV.scr.set((c, W, H) => {
    txt(c, `Хиетограф: T = ${r.T} жил, D = ${r.D} ц, ΣP = ${nf(r.Ptot, 1)} мм, ΣPe = ${nf(r.Qmm, 1)} мм`, 14, 22, { f: F(19, 800), c: "#e2e8f0" });
    const L_ = 56, B = H - 40, Hh = B - 50, pm = Math.max(5, ...r.Pb) * 1.1, bw = (W - L_ - 16) / r.nb;
    c.strokeStyle = "#334155"; c.lineWidth = 1; for (let m = 0; m <= 4; m++) { const y = B - m * Hh / 4; line(c, L_, y, W - 12, y, 1, "#1e293b"); txt(c, nf(pm * m / 4 / DT, 0), L_ - 6, y, { f: F(14, 600), a: "right", c: "#94a3b8" }); }
    r.Pb.forEach((p, n) => { const x = L_ + n * bw, h1 = p / pm * Hh, h2 = r.Pe[n] / pm * Hh; c.fillStyle = "#7dd3fc"; c.fillRect(x + 1, B - h1, bw - 2, h1); c.fillStyle = "#1d4ed8"; c.fillRect(x + 1, B - h2, bw - 2, h2); });
    const xt = L_ + st.t / DT * bw; if (st.t <= r.D) line(c, xt, B, xt, B - Hh - 6, 3, "#facc15");
    txt(c, "i, мм/ц", 8, 44, { f: F(14, 700), c: "#94a3b8" }); txt(c, "t →", W - 16, B + 22, { f: F(15, 700), a: "right", c: "#94a3b8" });
    c.fillStyle = "#7dd3fc"; c.fillRect(L_, B + 14, 14, 12); txt(c, "P", L_ + 20, B + 20, { f: F(15, 700), c: "#e2e8f0" }); c.fillStyle = "#1d4ed8"; c.fillRect(L_ + 56, B + 14, 14, 12); txt(c, "Pe (урсац)", L_ + 76, B + 20, { f: F(15, 700), c: "#e2e8f0" }); });
  }
  const tEnd = () => (st.res ? st.res.Q.length * DT : 6);
  const Qat = (t) => { const Q = st.res.Q, f = t / DT - 1; if (f <= 0) return lerp(QB, Q[0], clamp(t / DT, 0, 1)); const n = Math.min(Q.length - 2, Math.floor(f)); return lerp(Q[n], Q[n + 1], clamp(f - n, 0, 1)); };
  const iAt = (t) => { const r = st.res, n = Math.floor(t / DT); return t < r.D && n < r.nb ? r.Pb[n] / DT : 0; };
  const Pcum = (t) => { const r = st.res; let s = 0; for (let n = 0; n < r.nb; n++) s += r.Pb[n] * clamp(t / DT - n, 0, 1); return s; };
  function recompute() {
    const r = st.res = calc(X.p); houses(+X.p.urb);
    X.plotSet(0, [[0, QB]].concat(r.Q.map((q, n) => [+((n + 1) * DT).toFixed(3), +q.toFixed(3)])));
    if (st.cmpQ) X.plotSet(1, st.cmpQ); X.chartCfg({ lines: [{ y: +r.Qr.toFixed(2), n: `Рационал Q_p = ${nf(r.Qr, 1)}`, c: "#f59e0b" }, { x: +st.t.toFixed(2), n: "", c: "#94a3b8" }] });
    st.mark = st.t; screen(); paintT(Pcum(st.t), 0);
  }
  const runBtn = () => X.act("run", { n: st.run ? "Түр зогсоох" : st.t > 0 && st.t < tEnd() ? "Үргэлжлүүлэх" : "Бороо оруулах", icon: st.run ? "pause" : "play", on: st.run });
  const fmtRow = (r, P) => [String(r.T), String(r.D), `${P.soil} / ${["I", "II", "III"][+P.amc - 1]}`, String(+P.urb), nf(r.CN, 1), nf(r.Ptot, 1), nf(r.Qmm, 1), nf(r.Qp, 2), nf(r.tp, 2), nf(r.Qr, 2)];

  return {
    title: "Бороо–урсацын загвар: SCS-CN ба нэгж гидрограф",
    goal: `Уулын жижиг сав газарт (F = ${nf(AREA, 1)} км², L = ${nf(LP / 1000, 2)} км) өгөгдсөн давтагдах хугацааны <b>тооцооны бороо</b>-ны хиетографыг IDF муруйгаар байгуулж, <b>SCS-CN</b> аргаар цэвэр бороо (урсац)-г тооцож, <b>SCS-ийн гурвалжин нэгж гидрограф</b>-аар эргүүлэх нийлбэр хийж үерийн гидрографыг гаргах; рационал аргын оргилтой харьцуулж, хотжилт оргил зарцуулалтад хэрхэн нөлөөлөхийг үнэлэх.`,
    kit: ["Сав газрын DEM (70 м) ба газар ашиглалтын зураг", "Сүлдэх шанагат хур тунадас хэмжигч", "IDF муруй i = 520·T^0.22/(t + 12)^0.78", "Хөрсний гидрологийн бүлэг A–D, AMC I–III", "SCS-ийн гурвалжин нэгж гидрограф", "Гарцын ус хэмжих харуул (түвшин–зарцуулалт)", "Өгөгдөл бүртгэгч"],
    theory: "<b>Тооцооны бороо:</b> IDF муруйгаас t үргэлжлэх хугацааны хур P(t) = i(T, t)·t; 10 минутын өсөлтүүдийг <b>ээлжлэх блокийн аргаар</b> (хамгийн их нь голд) байрлуулна.<br>" +
      "<b>SCS-CN:</b> S = 25400/CN − 254 (мм), I<sub>a</sub> = 0.2S, <b>Q = (P − 0.2S)² / (P + 0.8S)</b> (P > I<sub>a</sub>). CN — газар ашиглалт × хөрсний бүлгээр талбайн жигнэсэн дундаж (TR-55); AMC I: CN<sub>I</sub> = 4.2CN/(10 − 0.058CN), AMC III: CN<sub>III</sub> = 23CN/(10 + 0.13CN). Hawkins (2002)-ийн засвар: I<sub>a</sub> = 0.05S, S<sub>0.05</sub> = 1.33·S<sub>0.2</sub><sup>1.15</sup> (инч), Q = (P − I<sub>a</sub>)²/(P − I<sub>a</sub> + S).<br>" +
      "<b>Хоцрогдол</b> (SCS): t<sub>L</sub> = L<sup>0.8</sup>(S′ + 1)<sup>0.7</sup> / (1900·Y<sup>0.5</sup>) ц (L — фут, S′ = 1000/CN − 10 инч, Y — дундаж налуу %), хотжилтын засвар k = 1 − IMP·(−6.8·10⁻³ + 3.4·10⁻⁴CN − 4.3·10⁻⁷CN² − 2.2·10⁻⁸CN³).<br>" +
      "<b>Гурвалжин НГ:</b> T<sub>p</sub> = Δt/2 + t<sub>L</sub>, q<sub>p</sub> = 0.208·A/T<sub>p</sub> (м³/с·мм, A — км²), T<sub>b</sub> = 2.67T<sub>p</sub>; <b>эргүүлэх нийлбэр</b> Q<sub>n</sub> = Σ Pe<sub>m</sub>·U<sub>n−m+1</sub> + Q<sub>суурь</sub>.<br>" +
      "<b>Рационал арга:</b> Q<sub>p</sub> = 0.278·C·i(t<sub>c</sub>)·A, Кирпич: t<sub>c</sub> = 0.0195·L<sup>0.77</sup>·S<sup>−0.385</sup> (мин, L — м). Ихэвчлэн ≤ 1–2.5 км² сав газарт хэрэглэнэ; томд оргилыг хэт өндөр үнэлдэг.",
    safety: "Хээрийн хэмжилтийг аадар бороо, аянгатай үед зогсооно; жалга, гольдрол дотор үерийн давалгаа гэнэт ирж болзошгүй тул ажиглалтыг өндөрлөг эргээс хийнэ. Хур тунадас хэмжигчийг мод, барилгаас өндрийнх нь 2–4 дахин зайд суурилуулна. Загварын үр дүнг гүүр, хоолойн тооцоонд ашиглахаас өмнө ойролцоох харуулын ажиглалтаар шалгана.",
    steps: ["Давтагдах хугацаа T, үргэлжлэх хугацаа D-г сонгож хиетографыг (бүртгэгчийн дэлгэц) харна.", "Хөрсний бүлэг ба урьдчилсан чийгшил (AMC)-ийг сонгож CN, S, I<sub>a</sub>-г тэмдэглэнэ.", "«Бороо оруулах» — бороо орж, гарцын түвшин өсөхийг ажиглана.", "Үр дүнг (CN, Q, Q<sub>p</sub>, t<sub>p</sub>, рационал Q<sub>p</sub>) хүснэгтэд бичнэ — гидрограф харьцуулах муруй болж үлдэнэ.", "Хотжилтын хувийг нэмж дахин тооцоолж, оргил ба оргилын хугацааны өөрчлөлтийг харьцуулна.", "«Хотжилтын нөлөө» — 0–80 % хувилбаруудыг автоматаар тооцож дүгнэнэ."],
    params: [
      { k: "T", n: "Давтагдах хугацаа T", opts: [["2", "2 жил (50 %)"], ["5", "5 жил (20 %)"], ["10", "10 жил (10 %)"], ["25", "25 жил (4 %)"], ["50", "50 жил (2 %)"], ["100", "100 жил (1 %)"]], v: "10" },
      { k: "dur", n: "Борооны үргэлжлэх хугацаа D", opts: [["1", "1 цаг"], ["2", "2 цаг"], ["3", "3 цаг"], ["6", "6 цаг"]], v: "3" },
      { k: "soil", n: "Хөрсний гидрологийн бүлэг", opts: [["A", "A — элс, хайрга (шүүрэлт их)"], ["B", "B — элсэнцэр, хөнгөн шавранцар"], ["C", "C — шавранцар"], ["D", "D — шавар, хөлдүү хөрс"]], v: "C" },
      { k: "lam", n: "Анхны алдагдал Ia/S", opts: [["0.2", "0.20 — TR-55 (сонгодог)"], ["0.05", "0.05 — Hawkins (2002)"]], v: "0.2" },
      { k: "amc", n: "Урьдчилсан чийгшил (AMC)", opts: [["1", "I — хуурай"], ["2", "II — дундаж"], ["3", "III — нойтон (өмнөх бороо, цасны ус)"]], v: "2" },
      { k: "urb", n: "Хотжилт (сав газрын талбайн)", u: "%", min: 0, max: 80, step: 5, v: 10 },
    ],
    actions: [{ k: "cmp", n: "Хотжилтын нөлөө", icon: "bolt" }, { k: "rec", n: "Үр дүн бичих", icon: "rec" }, { k: "run", n: "Бороо оруулах", icon: "play", pri: true }],
    chart: { x: "t, цаг", y: "Q, м³/с", type: "line", series: [{ n: "Q(t) — одоогийн хувилбар", c: "#2563eb" }, { n: "Бичсэн хувилбар", c: "#94a3b8" }] },
    cols: ["T, жил", "D, ц", "Хөрс / AMC", "Хотжилт, %", "CN", "P, мм", "Q, мм", "Q_p SCS, м³/с", "t_p, ц", "Q_p рац., м³/с"],
    view: { pos: [-0.2, 10.4, 13.4], target: [-0.3, 0.3, 0.1] },
    reset() { st.t = 0; st.run = false; st.done = false; recompute(); runBtn(); },
    onParam(k) { if (st.t >= tEnd()) st.t = 0; recompute(); X.step(k === "T" || k === "dur" ? 0 : k === "urb" ? 4 : 1); },
    onAction(k) {
      if (k === "run") { if (st.t >= tEnd() - 1e-6) { st.t = 0; st.done = false; } st.run = !st.run; runBtn(); X.step(2); }
      else if (k === "rec") { const r = st.res; X.row(fmtRow(r, X.p)); st.cmpQ = [[0, QB]].concat(r.Q.map((q, n) => [+((n + 1) * DT).toFixed(3), +q.toFixed(3)])); X.plotSet(1, st.cmpQ); st.rec++; X.step(3); }
      else if (k === "cmp") {
        const res = [0, 20, 40, 60, 80].map((u) => { const P = Object.assign({}, X.p, { urb: u }); const r = calc(P); X.row(fmtRow(r, P)); return r; });
        recompute(); const a = res[0], b = res[4];
        X.result(`Хотжилт 0 → 80 % болоход CN ${nf(a.CN, 1)} → ${nf(b.CN, 1)}, урсацын үе Q ${nf(a.Qmm, 1)} → ${nf(b.Qmm, 1)} мм (${nf(b.Qmm / Math.max(a.Qmm, 0.01), 1)} дахин), хоцрогдол t<sub>L</sub> ${nf(a.tL * 60, 0)} → ${nf(b.tL * 60, 0)} мин болж богиносч, <b>оргил зарцуулалт ${nf(a.Qp, 1)} → ${nf(b.Qp, 1)} м³/с (${nf(b.Qp / Math.max(a.Qp, 0.01), 1)} дахин)</b> өсөж, ${nf((a.tp - b.tp) * 60, 0)} минутаар эрт ирнэ. Рационал арга ${nf(a.Qr, 1)} → ${nf(b.Qr, 1)} м³/с. Хатуу хучилт шингээлтийг бууруулж, ус зайлуулах шугам урсгалыг хурдасгадаг тул хотжилтыг борооны усны сав, нэвчүүлэх хучилт зэрэг арга хэмжээгээр (LID) тэнцвэржүүлэх шаардлагатай.`);
        X.step(5);
      }
    },
    tick(dt) {
      const r = st.res; if (!r) return;
      if (st.run) { st.t += dt * tEnd() / 22; if (st.t >= tEnd()) { st.t = tEnd(); st.run = false; st.done = true; runBtn(); X.step(3);
        X.result(`T = ${r.T} жилийн ${r.D} цагийн бороо: P = ${nf(r.Ptot, 1)} мм, CN = ${nf(r.CN, 1)}, урсацын үе Q = ${nf(r.Qmm, 1)} мм (C = ${nf(r.Qmm / r.Ptot, 2)}). SCS гидрографын оргил <b>Q<sub>p</sub> = ${nf(r.Qp, 2)} м³/с</b>, ${nf(r.tp, 2)} цагт; рационал арга ${nf(r.Qr, 2)} м³/с (t<sub>c</sub> = ${nf(r.tc, 0)} мин, C = ${nf(r.C, 2)}). Гарцын түвшин хамгийн ихдээ ${nf(stageOf(r.Qp), 2)} м.`); } }
      // бороо
      const inten = iAt(st.t), act = st.run || st.t > 0 ? Math.round(NR * clamp(inten / 45, 0, 1)) : 0;
      for (let n = 0; n < NR; n++) { const d = drops[n];
        if (n < act) { d.y -= d.v * dt; if (d.y < d.y0) d.y = d.y0 + 3.2 + Rr() * 0.4; m4.makeTranslation(d.x, d.y + 0.08, d.z); }
        else { d.y = d.y0 + 3.2 + Rr() * 0.4; m4.makeScale(0, 0, 0); }
        RM.setMatrixAt(n, m4); }
      RM.instanceMatrix.needsUpdate = true;
      const Q = Qat(st.t), h = stageOf(Q); wcol.scale.y = Math.max(0.001, h * 0.5); setL(lbQ, `h = ${nf(h, 2)} м · Q = ${nf(Q, 2)} м³/с`);
      if (st.gate(dt) && Math.abs(st.mark - st.t) > 1e-4) { st.mark = st.t; X.chartCfg({ lines: [{ y: +r.Qr.toFixed(2), n: `Рационал Q_p = ${nf(r.Qr, 1)}`, c: "#f59e0b" }, { x: +st.t.toFixed(2), n: "", c: "#94a3b8" }] }); screen(); paintT(Pcum(st.t), clamp((Q - QB) / Math.max(1, r.Qp), 0, 1)); }
    },
    read() {
      const r = st.res; if (!r) return [];
      return [["Хур тунадас P / i max",`${nf(r.Ptot, 1)} / ${nf(r.imax, 1)}`, "мм / мм/ц"], ["CN (AMC засвартай)", `${nf(r.CN, 1)} (II: ${nf(r.CN2, 1)})`], ["S / Ia", `${nf(r.S, 1)} / ${nf(r.Ia, 1)}`, "мм"],
        ["Урсацын үе Q, C = Q/P", `${nf(r.Qmm, 1)} мм, ${nf(r.Qmm / r.Ptot, 2)}`], ["Хоцрогдол tL (хотжилтын k)", `${nf(r.tL * 60, 0)} мин (k = ${nf(r.fac, 2)})`], ["Tp / qp / Tb", `${nf(r.Tp, 2)} ц / ${nf(r.qp, 2)} / ${nf(r.Tb, 2)} ц`],
        ["Оргил Q_p (SCS)", `${nf(r.Qp, 2)} @ ${nf(r.tp, 2)} ц`, "м³/с"], ["Рационал Q_p (tc Кирпич)", `${nf(r.Qr, 2)} (tc = ${nf(r.tc, 0)} мин)`, "м³/с"],
        ["Одоо: t / i", `${nf(st.t, 2)} ц / ${nf(iAt(st.t), 1)} мм/ц`], ["Гарц: Q / h", `${nf(Qat(st.t), 2)} м³/с / ${nf(stageOf(Qat(st.t)), 2)} м`]];
    },
    busy: () => st.run,
    snap: () => ({ t: +st.t.toFixed(3), run: st.run, rec: st.rec }),
    load(s) { if (!s) return; st.t = clamp(+s.t || 0, 0, tEnd()); st.run = !!s.run; st.rec = s.rec || 0; runBtn(); },
  };
};

/* ======================= gauge — түвшин–зарцуулалтын муруй (ISO 748 дунд хэсгийн арга) ======================= */
MODES.gauge = (X) => {
  const HS = 0.15, VSg = 0.6, YG = 0.35, ZB = -2.8, ZF = 1.4, ZC = 1.22, SL = 0.0011, MA = 0.245, MB = 0.012, PM = 6;
  const PTS = [[-40, 4.4], [-39, 3.3], [-30, 3.05], [-20, 2.9], [-14, 2.78], [-13, 2.3], [-11.5, 1.6], [-9, 1.0], [-6, 0.62], [-3, 0.42], [-1, 0.32], [1.5, 0.3], [4, 0.4], [7, 0.6], [10, 0.95], [12, 1.45], [13.5, 2.1], [15, 2.68], [20, 2.82], [30, 3.0], [39, 3.25], [40, 4.4]];
  const hb = (x) => { if (x <= PTS[0][0]) return PTS[0][1]; for (let n = 1; n < PTS.length; n++) if (x <= PTS[n][0]) { const [a, b] = PTS[n - 1], [c, d] = PTS[n]; return b + (d - b) * (x - a) / (c - a); } return PTS[PTS.length - 1][1]; };
  const inCh = (x) => x >= -14 && x <= 15, nOf = (x) => (inCh(x) ? 0.032 : 0.07), Sh = (h) => SL * (0.3 + 0.7 * sstep(0.3, 2.0, h)), dx = (x) => x * HS, dy = (h) => YG + h * VSg, H0 = 0.3;
  const edges = (h) => { let xL = 0, xR = 0; for (let x = 1.5; x > -40; x -= 0.02) if (hb(x) >= h) { xL = x; break; } for (let x = 1.5; x < 40; x += 0.02) if (hb(x) >= h) { xR = x; break; } return [xL, xR]; };
  function Vbar(x, h, e) { const d = h - hb(x); if (d <= 0) return 0; const ed = Math.min(x - e[0], e[1] - x); return Math.pow(d, 2 / 3) * Math.sqrt(Sh(h)) / nOf(x) * Math.min(1, Math.pow(Math.max(ed, 0) / 2.5, 0.22)) * (inCh(x) ? 1 - 0.12 * sstep(2.75, 3.6, h) : 1); }
  const vPoint = (V, eta) => V * (1 + 1 / PM) * Math.pow(Math.max(1 - eta, 0.02), 1 / PM); // eta — гадаргаас доош харьцангуй гүн
  function Qtrue(h) { if (h <= H0) return 0; const e = edges(h); let q = 0, A = 0; for (let x = e[0]; x < e[1]; x += 0.05) { const d = h - hb(x + 0.025); if (d > 0) { q += Vbar(x + 0.025, h, e) * d * 0.05; A += d * 0.05; } } return q; }
  const st = { pts: [], fit: null, meas: null, last: null, rec: 0, gate: gate(10), cx: dx(-33), my: dy(4.6), prop: 0, flow: 0, cnt: 0 };

  /* ---- 3D: голын хэсгийн загвар ---- */
  plinth(X, 12.5, ZF - ZB + 0.3, 0.12, 0, (ZB + ZF) / 2, "#3f3f46");
  const shp = new T.Shape(); shp.moveTo(dx(-40), 0.12); PTS.forEach(([x, h]) => shp.lineTo(dx(x), dy(h))); shp.lineTo(dx(40), 0.12); shp.lineTo(dx(-40), 0.12);
  const bgeo = new T.ExtrudeGeometry(shp, { depth: ZF - ZB, bevelEnabled: false, curveSegments: 1 }); bgeo.translate(0, 0, ZB);
  { const P = bgeo.attributes.position, cA = new Float32Array(P.count * 3), g1 = lin("#9b8a6b"), g2 = lin("#7a9a52"), g3 = lin("#6b5a44");
    for (let n = 0; n < P.count; n++) { const x = P.getX(n) / HS, y = P.getY(n), h = (y - YG) / VSg; const c = y < 0.14 ? g3 : (x > -14.2 && x < 15.2 && h < 2.65) ? g1 : g2; cA.set(c, n * 3); }
    bgeo.setAttribute("color", new T.BufferAttribute(cA, 3)); }
  const [scv, scx] = canvas(1024, 256), stex = ctex(scv); // урд огтлолын зураг (хөрсний давхарга)
  { const W = 1024, Hh = 256, ymax = dy(4.4), px = (x) => (dx(x) + 6) / 12 * W, py = (y) => Hh - (y - 0.12) / (ymax - 0.12) * Hh;
    scx.fillStyle = "#8a6f4d"; scx.fillRect(0, 0, W, Hh); const R2 = rng(3);
    for (let n = 0; n < 900; n++) { scx.fillStyle = ["#a08463", "#6f5639", "#b49a74", "#5c4630"][n % 4]; scx.beginPath(); scx.arc(R2() * W, R2() * Hh, 1 + R2() * 2.6, 0, TAU); scx.fill(); }
    scx.beginPath(); PTS.forEach(([x, h], n) => (n ? scx.lineTo(px(x), py(dy(h))) : scx.moveTo(px(x), py(dy(h))))); scx.strokeStyle = "#3f2d1c"; scx.lineWidth = 5; scx.stroke();
    for (let m = 0; m <= 4; m++) { const y = py(dy(m)); line(scx, 0, y, 18, y, 2, "#f8fafc"); txt(scx, `${m} м`, 22, y, { f: F(16, 800), c: "#f8fafc", halo: "#3f2d1c" }); }
    line(scx, 0, py(dy(0)), W, py(dy(0)), 1.5, "rgba(255,255,255,.55)", [8, 6]); txt(scx, "рейкийн тэг (0 м)", W - 10, py(dy(0)) - 10, { f: F(15, 700), a: "right", c: "#f8fafc", halo: "#3f2d1c" });
    stex.repeat.set(1 / 12, 1 / (ymax - 0.12)); stex.offset.set(0.5, -0.12 / (ymax - 0.12)); }
  const BLK = new T.Mesh(bgeo, [new T.MeshStandardMaterial({ map: stex, roughness: 0.95 }), own(X, "#ffffff", { vc: true, r: 0.95 })]); X.g.add(BLK);
  X.tag(BLK, "Хэмжилтийн огтлол: гольдрол 29 м, хоёр талын татам 25 м (босоо масштаб 4×)");
  // ус: огтлолын эзлэхүүн (түвшин өөрчлөгдөхөд дахин байгуулна)
  const wMat = own(X, "#2f80d1", { r: 0.12, m: 0.1, op: 0.5, side: true }); let WM = null;
  const [fcv, fcx] = canvas(256, 256), ftex = new T.CanvasTexture(fcv); ftex.wrapS = ftex.wrapT = T.RepeatWrapping;
  { const R3 = rng(9); fcx.clearRect(0, 0, 256, 256); for (let n = 0; n < 70; n++) { const x = R3() * 256, y = R3() * 256, l = 14 + R3() * 30; fcx.strokeStyle = `rgba(255,255,255,${0.25 + R3() * 0.35})`; fcx.lineWidth = 1.4; fcx.beginPath(); fcx.moveTo(x, y); fcx.lineTo(x, y + l); fcx.stroke(); } }
  const FL = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: ftex, transparent: true, depthWrite: false, toneMapped: false })); FL.rotation.x = -Math.PI / 2; FL.renderOrder = 3; X.g.add(FL);
  function water() {
    const h = +X.p.h, e = edges(h);
    if (WM) { X.g.remove(WM); WM.geometry.dispose(); }
    const s = new T.Shape(); s.moveTo(dx(e[0]), dy(h)); for (let x = e[0] + 0.25; x < e[1]; x += 0.25) s.lineTo(dx(x), dy(hb(x)) + 0.004); s.lineTo(dx(e[1]), dy(h)); s.lineTo(dx(e[0]), dy(h));
    const g = new T.ExtrudeGeometry(s, { depth: ZF - ZB - 0.02, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, ZB + 0.01);
    WM = new T.Mesh(g, wMat); WM.renderOrder = 2; X.g.add(WM); X.tag(WM, "Голын урсгал");
    FL.scale.set(dx(e[1] - e[0]), ZF - ZB - 0.02, 1); FL.position.set(dx((e[0] + e[1]) / 2), dy(h) + 0.004, (ZB + ZF) / 2);
    st.e = e; st.B = e[1] - e[0]; let A = 0; for (let x = e[0]; x < e[1]; x += 0.05) A += Math.max(0, h - hb(x + 0.025)) * 0.05; st.A = A; st.Qt = Qtrue(h); st.V = st.Qt / Math.max(A, 1e-6);
  }
  // усны түвшний рейк (гадас дээр)
  { const xs = dx(-3), zs = -1.7, yb = dy(hb(-3)) - 0.05; X.add(X.cyl(0.04, 0.04, dy(4.6) - yb, "#475569", { m: 0.6 }), xs - 0.06, yb, zs - 0.06);
    const [cv, c] = canvas(64, 1024); c.fillStyle = "#fefce8"; c.fillRect(0, 0, 64, 1024);
    for (let m = 0; m <= 46; m++) { const y = 1024 - m * 1024 / 46; if (m % 10 < 5) { c.fillStyle = m % 10 === 0 ? "#dc2626" : "#111827"; } else c.fillStyle = "#111827"; c.fillRect(m % 2 ? 24 : 0, y - 22.2, 40, 11.1); if (m % 10 === 0) txt(c, String(m / 10), 30, y - 30, { f: F(24, 900), a: "center", c: "#dc2626" }); }
    const sm = new T.Mesh(new T.PlaneGeometry(0.11, dy(4.6) - dy(0)), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); sm.position.set(xs, (dy(4.6) + dy(0)) / 2, zs); X.g.add(sm);
    X.tag(sm, "Усны түвшний рейк (0–4.6 м, 2 см-ийн хуваарь)"); }
  // тросон зам: А хэлбэрийн 2 тулгуур, трос, тэрэг, жинтэй урсгал хэмжигч
  const TOPY = dy(4.4) + 1.25;
  [-1, 1].forEach((sgn) => { const x = dx(37.5) * sgn, yb = dy(hb(37.5 * sgn)) - 0.02;
    [-0.35, 0.35].forEach((dz) => { const lg = X.cyl(0.035, 0.035, Math.hypot(TOPY - yb, dz), "#64748b", { m: 0.7 }); lg.position.set(x, yb, ZC + dz); lg.rotation.x = Math.atan2(dz, TOPY - yb) * -1; X.g.add(lg); });
    X.add(X.box(0.12, 0.1, 0.16, "#334155", { m: 0.6 }), x, TOPY - 0.05, ZC); });
  const cable = X.cyl(0.008, 0.008, dx(37.5) * 2, "#1f2937", { m: 0.8 }); cable.rotation.z = Math.PI / 2; cable.position.set(dx(37.5), TOPY + 0.03, ZC); X.g.add(cable);
  const CAR = new T.Group(); X.add(CAR, st.cx, TOPY, ZC);
  CAR.add(X.box(0.2, 0.12, 0.1, "#f59e0b", { m: 0.3 })); [-0.06, 0.06].forEach((x) => { const w = X.cyl(0.035, 0.035, 0.03, "#111827"); w.rotation.x = Math.PI / 2; w.position.set(x, 0.03, 0); CAR.add(w); });
  CAR.children[0].position.y = -0.1;
  const susp = X.cyl(0.005, 0.005, 1, "#111827"); X.g.add(susp);
  const MG = new T.Group(); X.g.add(MG); // хэмжигч + жин
  { const wt = X.cyl(0.045, 0.045, 0.26, "#374151", { m: 0.7, r: 0.3 }); wt.rotation.x = Math.PI / 2; wt.position.set(0, -0.06, -0.13); MG.add(wt);
    const nose = new T.Mesh(new T.ConeGeometry(0.045, 0.1, 16), own(X, "#374151", { m: 0.7, r: 0.3 })); nose.rotation.x = -Math.PI / 2; nose.position.set(0, -0.06, -0.18); MG.add(nose);
    const fn = X.box(0.006, 0.09, 0.08, "#374151"); fn.position.set(0, -0.06, 0.07); MG.add(fn); const hg = X.box(0.012, 0.07, 0.012, "#374151"); hg.position.set(0, -0.025, 0.02); MG.add(hg); }
  const ROT = X.cyl(0.02, 0.02, 0.09, "#e5e7eb", { m: 0.8, r: 0.25 }); ROT.rotation.x = Math.PI / 2; ROT.position.set(0, 0.05, -0.02); MG.add(ROT);
  const PROP = new T.Group(); PROP.position.set(0, 0.05, -0.075); MG.add(PROP);
  [0, 1].forEach((q) => { const b = X.box(0.075, 0.016, 0.004, "#cbd5e1", { m: 0.7 }); b.position.y = -0.008; b.rotation.z = q * Math.PI / 2; PROP.add(b); });
  X.tag(MG, "Сэнстэй урсгал хэмжигч + чиглүүлэгч жин (v = 0.245·n + 0.012 м/с)");
  const ROD = X.cyl(0.011, 0.011, 1, "#9ca3af", { m: 0.7 }); X.g.add(ROD); X.tag(ROD, "Штанг (хөлөөр гарч хэмжих үед)");
  const ov = X.overlay({ title: "Хээрийн дэвтэр — дунд хэсгийн арга", w: 300, h: 180 });
  const lbV = X.label("", [0, 0, 0], { cls: "big" }), lbS = X.label("", [dx(-3), dy(4.7), -1.7]), lbT = X.label("Тросон зам", [dx(-30), TOPY + 0.35, ZC]);
  function book() {
    const c = ov.ctx, W = 300, H = 180, m = st.meas || st.last; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const cols = [6, 30, 76, 120, 188, 244]; ["№", "b, м", "d, м", `N (${m ? m.texp : 60} с)`, "v, м/с", "q, м³/с"].forEach((s, n) => txt(c, s, cols[n], 12, { f: F(11, 800), c: "#94a3b8" }));
    line(c, 6, 22, W - 6, 22, 1, "#334155");
    if (!m) { txt(c, "«Хэмжилт хийх»-ийг дарахад", W / 2, 90, { f: F(13, 700), a: "center", c: "#cbd5e1" }); txt(c, "босоо бүрийн хэмжилт энд бичигдэнэ", W / 2, 110, { f: F(13, 700), a: "center", c: "#cbd5e1" }); return; }
    const rows = m.v.slice(Math.max(0, m.v.length - 7));
    rows.forEach((r, n) => { const y = 34 + n * 17, f = { f: F(11.5, 700), c: "#e2e8f0" }; txt(c, String(r.i + 1), cols[0], y, f); txt(c, nf(r.b, 1), cols[1], y, f); txt(c, nf(r.d, 2), cols[2], y, f); txt(c, r.N.join(" / "), cols[3], y, f); txt(c, nf(r.v, 3), cols[4], y, f); txt(c, r.q != null ? nf(r.q, 3) : "…", cols[5], y, f); });
    line(c, 6, H - 30, W - 6, H - 30, 1, "#334155");
    txt(c, m.Q != null ? `h = ${nf(m.h, 2)} м   A = ${nf(m.A, 2)} м²   Q = ${nf(m.Q, 2)} м³/с` : `h = ${nf(m.h, 2)} м   босоо ${m.v.length}/${m.nv}…`, 8, H - 15, { f: F(12.5, 800), c: "#7dffb2" });
  }
  // ---- хэмжилт ----
  function plan(h) { const e = edges(h), nv = +X.p.nv, b = []; for (let i = 1; i <= nv; i++) b.push(e[0] + i * (e[1] - e[0]) / (nv + 1)); return { e, b }; }
  function measureAt(h, R, settings) { // нэг босоо: гүн, цэгүүд, эргэлт
    const { e, b } = plan(h), meth = settings.meth, texp = settings.texp, out = [];
    b.forEach((x, i) => { const d = Math.max(0, h - hb(x) + gauss(R) * 0.01), V = Vbar(x, h, e), etas = meth === "2" ? [0.2, 0.8] : [0.6], N = [], vs = [];
      for (const eta of etas) { const vt = vPoint(V, eta) * (1 + gauss(R) * 0.35 / Math.sqrt(texp)), n = vt > 0.03 ? Math.max(0, Math.round((vt - MB) / MA * texp)) : 0; N.push(n); vs.push(n > 0 ? MA * n / texp + MB : 0); }
      out.push({ i, b: x, d, N, v: vs.reduce((a, c) => a + c, 0) / vs.length, etas }); });
    return { e, out };
  }
  function midSection(m) {
    const v = m.v, n = v.length; let Q = 0, A = 0, qmax = 0;
    v.forEach((r, i) => { const bl = i ? v[i - 1].b : m.e[0], br = i < n - 1 ? v[i + 1].b : m.e[1], w = (br - bl) / 2; r.q = r.v * r.d * w; Q += r.q; A += r.d * w; qmax = Math.max(qmax, r.q); });
    Object.assign(m, { Q, A, B: m.e[1] - m.e[0], V: Q / Math.max(A, 1e-6), qmax: qmax / Math.max(Q, 1e-9) * 100 });
  }
  const seedOf = (h) => Math.round(h * 1000) * 131 + (+X.p.nv) * 7 + (X.p.meth === "2" ? 3 : 1) + (+X.p.texp) * 11 + st.pts.filter((p) => Math.abs(p.h - h) < 1e-6).length * 977;
  function wadeOK(h) { const e = edges(h); let dm = 0, dv = 0; for (let x = e[0]; x < e[1]; x += 0.25) { const d = h - hb(x); dm = Math.max(dm, d); dv = Math.max(dv, d * Vbar(x, h, e)); } return { ok: dm <= 1.2 && dv <= 1.0, dm, dv }; }
  function startMeas(instant) {
    const h = +X.p.h;
    if (h <= 0.4) { X.note("Түвшин хэт бага — урсгал хэмжих гүн хүрэлцэхгүй (d < 0.1 м)", true); return null; }
    if (X.p.eq === "wade") { const w = wadeOK(h); if (!w.ok) { X.note(`Хөлөөр гарах аюултай: d_max = ${nf(w.dm, 2)} м, (d·v)_max = ${nf(w.dv, 2)} м²/с (> 1.2 м эсвэл > 1.0 м²/с) — тросон замаар хэмжинэ үү`, true); return null; } }
    const R = rng(seedOf(h)), mm = measureAt(h, R, { meth: X.p.meth, texp: +X.p.texp });
    const m = { h, e: mm.e, all: mm.out, v: [], nv: mm.out.length, texp: +X.p.texp, meth: X.p.meth, eq: X.p.eq, Q: null, ph: 0, pt: 0, tt: 0, i: 0 };
    if (instant) { m.v = m.all.slice(); midSection(m); }
    return m;
  }
  function finishMeas(m) {
    midSection(m); const err = (m.Q / Math.max(Qtrue(m.h), 1e-9) - 1) * 100; st.pts.push({ h: m.h, Q: m.Q });
    X.plotSet(3, st.pts.map((p) => [+p.Q.toFixed(3), +p.h.toFixed(3)]));
    X.row([nf(m.h, 2), nf(m.B, 1), nf(m.A, 2), nf(m.V, 3), nf(m.Q, 3), String(m.nv), (m.meth === "2" ? "0.2/0.8d" : "0.6d") + (m.eq === "wade" ? ", штанг" : ", трос"), nf(m.qmax, 1)]);
    st.last = m; st.meas = null; X.step(st.pts.length >= 3 ? 3 : 2); X.act("meas", { disabled: false });
    if (st.fit) fitCurve(true);
    return err;
  }
  function fitCurve(silent) {
    const P = st.pts; const hs = P.map((p) => p.h);
    if (P.length < 3 || Math.max(...hs) - Math.min(...hs) < 0.3) { if (!silent) X.note("Муруй тааруулахад дор хаяж 3 өөр түвшинд (0.3 м-ээс их зөрүүтэй) хэмжилт хэрэгтэй", true); return; }
    const hmin = Math.min(...hs), hmax = Math.max(...hs); let best = null;
    for (let h0 = Math.max(0, hmin - 1.2); h0 <= hmin - 0.04; h0 += 0.005) { const f = X.linfit(P.map((p) => [Math.log(p.h - h0), Math.log(Math.max(p.Q, 1e-4))])); if (f && (!best || f.r2 > best.r2)) best = { h0, b: f.a, a: Math.exp(f.b), r2: f.r2 }; }
    if (!best) return; st.fit = best; const Qf = (h) => best.a * Math.pow(Math.max(h - best.h0, 0), best.b);
    const s1 = [], s2 = [], s3 = []; for (let h = best.h0 + 0.02; h <= hmax + 1e-6; h += 0.06) s1.push([+Qf(h).toFixed(3), +h.toFixed(3)]);
    for (let h = hmax; h <= 4.3; h += 0.08) s2.push([+Qf(h).toFixed(3), +h.toFixed(3)]);
    for (let h = 0.32; h <= 4.3; h += 0.14) s3.push([+Qtrue(h).toFixed(3), +h.toFixed(3)]);
    X.plotSet(1, s1); X.plotSet(2, s2); X.plotSet(0, s3);
    const hx = 3.8, qx = Qf(hx), qt = Qtrue(hx);
    X.result(`Түвшин–зарцуулалтын муруй: <b>Q = ${nf(best.a, 3)}·(h − ${nf(best.h0, 2)})<sup>${nf(best.b, 3)}</sup></b>, R² = ${best.r2.toFixed(4)} (${P.length} хэмжилт, h = ${nf(hmin, 2)}–${nf(hmax, 2)} м). ` +
      `Хэмжсэн мужаас гадуур экстраполяц хийвэл h = ${hx} м-т Q ≈ ${nf(qx, 1)} м³/с, харин бодит урсгал (татмаар халих) ≈ ${nf(qt, 1)} м³/с — <b>алдаа ${nf((qx / qt - 1) * 100, 0)} %</b>. ` +
      (hmax < 2.65 ? "Хэмжилт гольдролын ирмэг (≈ 2.65 м)-ээс доогуур тул татмын урсгалыг муруй тусгаагүй: их үерийн түвшинд хэмжилт хийж, эсвэл гидравлик тооцоо (Маннинг, хэсэгчилсэн огтлол)-оор экстраполяц хийх ёстой." : "Хэмжилтүүд татмын түвшнийг хамарсан тул экстраполяцийн алдаа багасна; гольдрол ба татмыг тусад нь (2 хэсэгтэй муруй) тааруулбал илүү нарийвчлалтай."));
    X.step(4); if (hmax >= 2.7) X.step(5);
  }
  function place(dt) {
    const m = st.meas, wade = (m ? m.eq : X.p.eq) === "wade", h = m ? m.h : +X.p.h;
    let tx = wade ? dx(-25) : dx(-33), ty = wade ? dy(hb(-25)) + 0.3 : dy(4.6), hold = false;
    if (m) { const r = m.all[m.i]; if (r) { tx = dx(r.b); const ybed = dy(hb(r.b)) + 0.155, ys = dy(h);
      ty = m.ph === 0 ? Math.max(ys, dy(hb(r.b))) + 0.3 : m.ph === 1 ? ybed : Math.max(ybed, dy(h - r.d * r.etas[m.pt]));
      hold = m.ph === 0 && st.my < ty - 0.03; } }
    const sp_ = wade ? 99 : 6; if (!hold) st.cx += clamp(tx - st.cx, -sp_ * dt, sp_ * dt); st.my += clamp(ty - st.my, -5 * dt, 5 * dt);
    CAR.position.x = wade ? dx(-33) : st.cx; MG.position.set(st.cx, st.my - 0.05, ZC);
    const top = wade ? st.my + 0.6 : TOPY - 0.04; susp.visible = !wade; ROD.visible = wade;
    if (!wade) { susp.position.set(st.cx, st.my + 0.03, ZC); susp.scale.y = Math.max(0.01, top - st.my - 0.03); }
    else { const yb = dy(hb((st.cx) / HS)); ROD.position.set(st.cx, yb - 0.02, ZC + 0.03); ROD.scale.y = Math.max(0.05, Math.max(dy(h), st.my) + 0.5 - yb); }
    const inW = st.my < dy(h), v = inW && st.e ? vPoint(Vbar(st.cx / HS, h, st.e), clamp((dy(h) - st.my) / Math.max(0.05, (dy(h) - dy(hb(st.cx / HS)))), 0, 1)) : 0;
    st.prop += dt * TAU * (v - MB > 0 ? (v - MB) / MA : 0) * 0.5; PROP.rotation.z = st.prop;
    lbV.pos = [st.cx, st.my + 0.32, ZC];
  }

  return {
    title: "Түвшин–зарцуулалтын муруй: урсгал хэмжих, Q = a(h − h₀)ᵇ",
    goal: "Гидрометрийн харуулын хэмжилтийн огтлолд <b>сэнстэй урсгал хэмжигчээр</b> (тросон зам эсвэл штангаар) босоо бүрт гүн, хурдыг хэмжиж, <b>дунд хэсгийн аргаар</b> (ISO 748) зарцуулалтыг тодорхойлох; хэд хэдэн түвшинд хэмжиж <b>Q = a(h − h₀)<sup>b</sup></b> муруйг тааруулж, хэмжсэн мужаас гадуур экстраполяц хийхэд гарах алдааг үнэлэх.",
    kit: ["Усны түвшний рейк (0–4.6 м)", "Тросон зам (А тулгуур, трос, тэрэг, эргүүлэг)", "Сэнстэй урсгал хэмжигч v = 0.245·n + 0.012 м/с", "Чиглүүлэгч жин (25 кг)", "Хэмжих штанг (хөлөөр гарах үед)", "Секундомер / импульс тоологч", "Хээрийн дэвтэр"],
    theory: "<b>Дунд хэсгийн арга</b> (ISO 748): босоо i-д хэсгийн өргөн w<sub>i</sub> = (b<sub>i+1</sub> − b<sub>i−1</sub>)/2, q<sub>i</sub> = v̄<sub>i</sub>·d<sub>i</sub>·w<sub>i</sub>, Q = Σq<sub>i</sub>. Босоо тоо ≥ 20 байж, нэг хэсэгт Q-ийн 10 %-иас (боломжтой бол 5 %) ихгүй урсгал оногдоно.<br>" +
      "<b>Босоо дундаж хурд:</b> хурдны логарифм/зэрэгт хуваарилалтад v(y) ∝ y<sup>1/6</sup> бол дундаж нь гадаргаас <b>0.6d</b> гүнд; эсвэл v̄ = (v<sub>0.2</sub> + v<sub>0.8</sub>)/2 (гүн ≥ 0.75 м үед нарийвчлал сайн).<br>" +
      "<b>Хэмжигч:</b> n = N/t эргэлт/с → v = a·n + b (шалгалт тохируулгаар). Пульсацийн алдаа ≈ 0.35/√t: t = 60 с үед ±4.5 %.<br>" +
      "<b>Түвшин–зарцуулалтын муруй:</b> Q = a(h − h₀)<sup>b</sup>; h₀ — урсац тэг болох түвшин (хяналтын хэсгийн ёроол). ln Q = ln a + b·ln(h − h₀) шугаман регрессээр, h₀-ийг R² хамгийн их байхаар сонгоно. Гольдролын хяналтад b ≈ 1.5–2.5. Бага урсацад урсгалыг доод талын хурдацтай гүехэн хэсэг (рифл) хянадаг тул энергийн налуу бага, их урсацад гольдролын хяналт давамгайлж муруйн хэлбэр өөрчлөгдөнө.<br>" +
      "<b>Экстраполяц:</b> гольдролын ирмэгээс дээш ус татмаар халихад огтлолын хэлбэр, барзгаршил огцом өөрчлөгдөж муруй хугарна — хэмжсэн мужаас 20–30 %-иас хэтрүүлэн экстраполяц хийхгүй (WMO-No. 1044).",
    safety: "Хөлөөр гарч хэмжихийг зөвхөн <b>d ≤ 1.2 м ба d·v ≤ 1.0 м²/с</b> үед, аврах бүс, олстой, хоёр хүнтэй хийнэ. Тросон замын тоног төхөөрөмж, тоормосыг ажлын өмнө шалгаж, тросны доор зогсохгүй. Үерийн үед хог, мөс урсаж байвал хэмжилтийг зогсооно; цахилгаан шугамын ойролцоо тросон зам ашиглахыг хориглоно.",
    steps: ["Усны түвшинг (рейкээр) сонгож, хэмжих арга (0.6d эсвэл 0.2/0.8d), босоо тоо, хэмжилтийн хугацааг тохируулна.", "«Хэмжилт хийх» — тэрэг босоо бүрт очиж гүн хэмжиж, урсгал хэмжигчийг доошлуулж эргэлт тоолно.", "Хээрийн дэвтрээс q<sub>i</sub>-г шалгаж, Q, A, V-г хүснэгтэд бичнэ.", "Өөр 3–5 түвшинд хэмжилт давтана (эсвэл «5 түвшинд хэмжих»).", "«Муруй тааруулах» — Q = a(h − h₀)<sup>b</sup>-ийн a, b, h₀, R²-ыг олно.", "Гольдролын ирмэгээс (2.65 м) дээш түвшинд хэмжиж, экстраполяцийн алдааг харьцуулна."],
    params: [
      { k: "h", n: "Усны түвшин (рейкээр)", u: "м", min: 0.45, max: 4.2, step: 0.05, v: 1.2 },
      { k: "meth", n: "Хурд хэмжих цэг", opts: [["1", "1 цэг — 0.6d"], ["2", "2 цэг — 0.2d ба 0.8d"]], v: "2" },
      { k: "nv", n: "Босоо тоо", opts: [["8", "8"], ["12", "12"], ["16", "16"], ["20", "20 (ISO 748)"], ["25", "25"]], v: "20" },
      { k: "texp", n: "Цэг бүрийн хэмжилтийн хугацаа", opts: [["30", "30 с"], ["60", "60 с"], ["100", "100 с"]], v: "60" },
      { k: "eq", n: "Хэмжих хэрэгсэл", opts: [["cable", "Тросон зам (жинтэй)"], ["wade", "Штанг — хөлөөр гарч"]], v: "cable" },
    ],
    actions: [{ k: "clear", n: "Цэвэрлэх", icon: "reset" }, { k: "auto", n: "5 түвшинд хэмжих", icon: "bolt" }, { k: "fit", n: "Муруй тааруулах", icon: "check" }, { k: "meas", n: "Хэмжилт хийх", icon: "play", pri: true }],
    chart: { x: "Q, м³/с", y: "h, м", type: "scatter", yr: [0, 4.4], series: [{ n: "Бодит", c: "#cbd5e1" }, { n: "Муруй", c: "#2563eb" }, { n: "Экстраполяц", c: "#f59e0b" }, { n: "Хэмжилт", c: "#dc2626" }] },
    cols: ["h, м", "B, м", "A, м²", "V, м/с", "Q, м³/с", "Босоо", "Арга", "q_max, %"],
    view: { pos: [-0.6, 7.0, 16.2], target: [-0.9, 2.3, -0.5] },
    reset() { st.meas = null; water(); book(); place(0); X.act("meas", { disabled: false }); },
    onParam(k) {
      if (k === "h") { if (st.meas) { st.meas = null; X.note("Түвшин өөрчлөгдсөн тул хэмжилт тасарлаа"); X.act("meas", { disabled: false }); } water(); X.step(0); }
      book();
    },
    onAction(k) {
      if (k === "meas") { if (st.meas) return; const m = startMeas(false); if (!m) return; st.meas = m; X.act("meas", { disabled: true }); X.step(1); book(); }
      else if (k === "auto") {
        if (st.meas) { X.note("Одоогийн хэмжилт дуусахыг хүлээнэ үү"); return; }
        const save = X.p.h; let n = 0;
        for (const h of [0.6, 1.0, 1.5, 2.0, 2.5]) { X.p.h = h; water(); const m = startMeas(true); if (m) { finishMeas(m); n++; } }
        X.p.h = save; water(); book(); X.step(3); if (n) X.note(`${n} түвшинд хэмжилт хийгдлээ`);
      }
      else if (k === "fit") fitCurve(false);
      else if (k === "clear") { st.pts = []; st.fit = null; st.last = null; st.meas = null; X.clearRows(); X.plotClear(); X.result(null); X.act("meas", { disabled: false }); book(); }
    },
    tick(dt) {
      const m = st.meas;
      if (m) { const r = m.all[m.i], tgtX = dx(r.b);
        if (m.ph === 0) { if (Math.abs(st.cx - tgtX) < 0.01) { m.ph = 1; m.tt = 0; } }
        else if (m.ph === 1) { m.tt += dt; if (m.tt > 0.15 && Math.abs(st.my - (dy(hb(r.b)) + 0.155)) < 0.02) { m.ph = 2; m.pt = 0; m.tt = 0; } }
        else { m.tt += dt; if (m.tt > 0.3) { m.pt++; m.tt = 0; if (m.pt >= r.etas.length) { m.v.push(r); m.i++; m.ph = 0; book(); if (m.i >= m.all.length) { const err = finishMeas(m); X.note(`Q = ${nf(m.Q, 2)} м³/с (бодит урсгалаас ${nf(err, 1)} %)`); book(); } } } } }
      place(dt);
      st.flow += dt * clamp(st.V || 0, 0, 3) * 0.12; ftex.offset.y = -st.flow;
      if (st.gate(dt)) { const mm = st.meas, r = mm && mm.all[mm.i];
        setL(lbV, mm && r ? (mm.ph === 2 ? `${r.etas[mm.pt]}d · N = ${r.N[mm.pt]} / ${mm.texp} с` : `босоо ${mm.i + 1}: b = ${nf(r.b, 1)} м, d = ${nf(r.d, 2)} м`) : ""); lbV.show(!!mm);
        setL(lbS, `Рейк: ${nf(+X.p.h, 2)} м`); }
    },
    read() {
      const m = st.meas, l = st.last, f = st.fit;
      return [["Түвшин h (рейк)", nf(+X.p.h, 2), "м"], ["Усны өргөн B / талбай A", `${nf(st.B, 1)} м / ${nf(st.A, 2)} м²`], ["Явц", m ? `босоо ${Math.min(m.i + 1, m.nv)}/${m.nv}` : l ? "дууссан" : "—"],
        ["Сүүлийн хэмжилт Q", l ? `${nf(l.Q, 3)} (h = ${nf(l.h, 2)} м)` : "—", "м³/с"], ["Дундаж хурд V = Q/A", l ? nf(l.V, 3) : "—", "м/с"], ["Хамгийн их хэсгийн урсгал q_max", l ? nf(l.qmax, 1) : "—", "%"],
        ["Хэмжилтийн цэг (муруй)", String(st.pts.length)], ["Муруй: a / h₀ / b", f ? `${nf(f.a, 3)} / ${nf(f.h0, 2)} / ${nf(f.b, 3)}` : "—"], ["R²", f ? f.r2.toFixed(4) : "—"]];
    },
    busy: () => !!st.meas,
    snap: () => ({ pts: st.pts.map((p) => [+p.h.toFixed(3), +p.Q.toFixed(4)]), fit: !!st.fit }),
    load(s) { if (!s?.pts) return; st.pts = s.pts.map(([h, Q]) => ({ h, Q })); if (s.fit && st.pts.length >= 3) fitCurve(true); X.plotSet(3, st.pts.map((p) => [p.Q, p.h])); },
  };
};

/* ======================= shed — сав газар тодорхойлох (DEM, D8) ======================= */
// Гарц нэр дэвшигчид: үндсэн гарц (хил дээрх хамгийн их хуримтлал) + цутгалуудын нийлэх цэгийн доод эсүүд
function outlets(DIR, ACC, nx, ny) {
  const n = nx * ny, cand = []; let main = -1;
  for (let k = 0; k < n; k++) { const i = k % nx, j = (k / nx) | 0; if ((i === 0 || j === 0 || i === nx - 1 || j === ny - 1) && (main < 0 || ACC[k] > ACC[main])) main = k; }
  const up = new Uint8Array(n); for (let k = 0; k < n; k++) if (DIR[k] >= 0 && ACC[k] >= 120) up[DIR[k]]++;
  for (let k = 0; k < n; k++) if (up[k] >= 2 && DIR[k] >= 0 && ACC[k] >= 400) cand.push(DIR[k]);
  cand.sort((a, b) => ACC[b] - ACC[a]);
  const pick = [main], far = (k, d) => pick.every((q) => Math.hypot(q % nx - k % nx, ((q / nx) | 0) - ((k / nx) | 0)) >= d);
  for (const d of [14, 10, 7, 4]) for (const k of cand) { if (pick.length >= 6) break; const i = k % nx, j = (k / nx) | 0; if (i < 3 || j < 3 || i > nx - 4 || j > ny - 4) continue; if (ACC[k] < ACC[main] * 0.92 && far(k, d)) pick.push(k); }
  while (pick.length < 6) pick.push(main);
  return pick;
}
MODES.shed = (X) => {
  const NX = 110, NY = 64, N = NX * NY, CELL = 30, CS = 0.11, VSd = 0.0072, BASE = 0.12, XO = -(NX - 1) * CS / 2, ZO = -(NY - 1) * CS / 2 + 0.05;
  const DEMS = { hangai: ["Хангайн уулс (огцом)", { seed: 101, z0: 1650, grad: 0.06, amp: 170, ridge: 120, pers: 0.6, e0: 0.04, out: 0.3, oi: 62, oj: NY - 1, dn: 1800 }],
    hentii: ["Хэнтийн уулын бэл", { seed: 202, z0: 1450, grad: 0.045, amp: 120, ridge: 90, pers: 0.55, e0: 0.06, out: 0.3, oi: 40, oj: NY - 1 }],
    tal: ["Толгодтой тал хээр", { seed: 303, z0: 1300, grad: 0.025, amp: 48, ridge: 36, pers: 0.5, e0: 0.05, out: 0.2, oi: 70, oj: NY - 1 }] };
  const ex = (i) => XO + i * CS, ez = (j) => ZO + j * CS;
  const st = { dem: "", Z0: null, ZF: null, zmin: 0, DIR: null, SLP: null, ACC: null, STR: null, cand: [], pits: 0, filled: 0, B: null, S: null, del: false, rec: 0, drops: false, gate: gate(6), dirty: true };
  let ey = (z) => BASE + 0.1 + (z - st.zmin) * VSd;
  const SLH = new Float32Array(N); // Хорны аргаар налуу (°)
  const DEMC = {}; // DEM бүрийн бэлтгэсэн өгөгдөл (дахин сонгоход шууд)
  function build() {
    const key = X.p.dem; st.dem = key;
    if (!DEMC[key]) { const [, o] = DEMS[key], Z0 = demGen(NX, NY, CELL, o.seed, o), ZF = Float64Array.from(Z0), filled = pfill(ZF, NX, NY, 1e-3), sl = new Float32Array(N);
      let mn = 1e9, mx = -1e9; for (let k = 0; k < N; k++) { mn = Math.min(mn, Z0[k]); mx = Math.max(mx, Z0[k]); }
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const z = (a, b) => Z0[clamp(j + b, 0, NY - 1) * NX + clamp(i + a, 0, NX - 1)];
        const gx = ((z(1, -1) + 2 * z(1, 0) + z(1, 1)) - (z(-1, -1) + 2 * z(-1, 0) + z(-1, 1))) / (8 * CELL), gy = ((z(-1, 1) + 2 * z(0, 1) + z(1, 1)) - (z(-1, -1) + 2 * z(0, -1) + z(1, -1))) / (8 * CELL);
        sl[j * NX + i] = Math.atan(Math.hypot(gx, gy)) * 180 / Math.PI; }
      const f = d8(ZF, NX, NY, CELL), a = accum(ZF, f.DIR, N, 0);
      DEMC[key] = { Z0, ZF, filled, sl, zmin: mn, zrng: Math.max(20, mx - mn), cand: outlets(f.DIR, a.ACC, NX, NY) }; }
    const C = DEMC[key]; st.Z0 = C.Z0; st.ZF = C.ZF; st.filled = C.filled; st.zmin = C.zmin; st.zrng = C.zrng; st.cand = C.cand; SLH.set(C.sl);
    for (let k = 0; k < N; k++) TG.pos[k * 3 + 1] = ey(st.Z0[k]); TG.done(); SK.upd();
    pins();
  }
  function hydro() {
    const Z = X.p.fill ? st.ZF : st.Z0, thr = Math.max(2, Math.round(+X.p.thr * 1e6 / (CELL * CELL)));
    const f = d8(Z, NX, NY, CELL); st.DIR = f.DIR; st.SLP = f.SLP; const a = accum(Z, f.DIR, N, thr); st.ACC = a.ACC; st.STR = a.STR; st.thr = thr;
    let p = 0; for (let k = 0; k < N; k++) { const i = k % NX, j = (k / NX) | 0; if (f.DIR[k] < 0 && i > 0 && j > 0 && i < NX - 1 && j < NY - 1) p++; } st.pits = p;
    st.amax = 0; for (let k = 0; k < N; k++) st.amax = Math.max(st.amax, st.ACC[k]);
  }
  function delineate() {
    const out = st.cand["ABCDEF".indexOf(X.p.out)] ?? st.cand[0], B = basin(st.DIR, N, out, NX, CELL), Z = st.Z0; st.B = B; st.outK = out;
    let L = 0, src = out, zmx = -1e9, zmn = 1e9, zs = 0, sl = 0, ls = 0, per = 0; const ordc = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (const k of B.cells) { if (B.DST[k] > L) { L = B.DST[k]; src = k; } zmx = Math.max(zmx, Z[k]); zmn = Math.min(zmn, Z[k]); zs += Z[k]; sl += Math.tan(SLH[k] * Math.PI / 180);
      const i = k % NX, j = (k / NX) | 0;
      if (st.STR[k]) { const d = st.DIR[k]; if (d >= 0 && B.M[d]) ls += (d % NX !== i && ((d / NX) | 0) !== j) ? CELL * Math.SQRT2 : CELL; else ls += CELL / 2;
        const o = st.STR[k]; let head = true; for (let q = 0; q < 8; q++) { const a = i + D8X[q], b = j + D8Y[q]; if (a < 0 || b < 0 || a >= NX || b >= NY) continue; const c = b * NX + a; if (st.DIR[c] === k && st.STR[c] === o) { head = false; break; } } if (head && o < 9) ordc[o]++; }
      if (i === 0 || !B.M[k - 1]) per++; if (i === NX - 1 || !B.M[k + 1]) per++; if (j === 0 || !B.M[k - NX]) per++; if (j === NY - 1 || !B.M[k + NX]) per++; }
    const n = B.cells.length, A = n * CELL * CELL / 1e6, dH = Z[src] - Z[out], S = Math.max(dH, 0.5) / Math.max(L, CELL), omax = ordc.reduce((m, c, o) => (c ? o : m), 0);
    const rb = []; for (let o = 1; o < omax; o++) if (ordc[o + 1]) rb.push(ordc[o] / ordc[o + 1]);
    const zsort = B.cells.map((k) => Z[k]).sort((a, b) => a - b), hyp = [];
    for (let q = 0; q <= 20; q++) { const zt = zmn + q / 20 * (zmx - zmn); let lo = 0, hi = n; while (lo < hi) { const m = (lo + hi) >> 1; if (zsort[m] < zt) lo = m + 1; else hi = m; } hyp.push([+((n - lo) / n).toFixed(4), +(q / 20).toFixed(3)]); }
    hyp[0][0] = 1;
    st.S = { A, L, src, dH, S, mean: sl / n * 100, Dd: ls / 1000 / Math.max(A, 1e-6), omax, ordc, Rb: rb.length ? rb.reduce((a, b) => a + b, 0) / rb.length : NaN, tc: 0.0195 * Math.pow(Math.max(L, CELL), 0.77) * Math.pow(S, -0.385),
      HI: (zs / n - zmn) / Math.max(zmx - zmn, 1e-6), zmx, zmn, Kc: 0.28 * per * CELL / 1000 / Math.sqrt(Math.max(A, 1e-6)), hyp, n };
    // ус хагалбарын хил, хамгийн урт зам
    const seg = [], y = (k) => ey(Z[k]) + 0.025;
    for (const k of B.cells) { const i = k % NX, j = (k / NX) | 0, x0 = ex(i) - CS / 2, x1 = ex(i) + CS / 2, z0 = ez(j) - CS / 2, z1 = ez(j) + CS / 2, yy = y(k);
      if (i === 0 || !B.M[k - 1]) seg.push(x0, yy, z0, x0, yy, z1); if (i === NX - 1 || !B.M[k + 1]) seg.push(x1, yy, z0, x1, yy, z1);
      if (j === 0 || !B.M[k - NX]) seg.push(x0, yy, z0, x1, yy, z0); if (j === NY - 1 || !B.M[k + NX]) seg.push(x0, yy, z1, x1, yy, z1); }
    BND.geometry.dispose(); BND.geometry = new T.BufferGeometry(); BND.geometry.setAttribute("position", new T.BufferAttribute(Float32Array.from(seg), 3)); BND.visible = true;
    const pp = []; for (let k = src, g = 0; k >= 0 && g < N; k = st.DIR[k], g++) { pp.push(ex(k % NX), ey(Z[k]) + 0.04, ez((k / NX) | 0)); if (k === out) break; }
    LFP.geometry.dispose(); LFP.geometry = new T.BufferGeometry(); LFP.geometry.setAttribute("position", new T.BufferAttribute(Float32Array.from(pp), 3)); LFP.visible = true;
    lbSrc.pos = [ex(src % NX), ey(Z[src]) + 0.35, ez((src / NX) | 0)]; lbSrc.show(true);
    X.plotSet(0, st.S.hyp);
  }
  /* ---- 3D ---- */
  plinth(X, NX * CS + 0.25, NY * CS + 0.25, BASE, 0, ZO + (NY - 1) * CS / 2, "#3f3f46");
  const TG = gridMesh(NX, NY, XO, ZO, CS, CS, own(X, "#ffffff", { vc: true, r: 0.92 }));
  X.g.add(TG.mesh); X.tag(TG.mesh, "DEM (30 м, 110 × 64 эс), босоо масштаб 2×");
  const SK = skirtMesh(TG, BASE, own(X, "#6b5b45", { r: 0.95, side: true })); X.g.add(SK.mesh);
  const BND = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: X.col("#dc2626") })); BND.visible = false; BND.renderOrder = 4; X.g.add(BND);
  const LFP = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: X.col("#facc15") })); LFP.visible = false; LFP.renderOrder = 4; X.g.add(LFP);
  const PINS = "ABCDEF".split("").map((c) => { const g0 = new T.Group(); const s = X.sphere(0.09, "#f8fafc", { seg: 14 }); s.position.y = 0.44; g0.add(s); const p = X.cyl(0.012, 0.012, 0.4, "#334155"); g0.add(p); X.g.add(g0);
    X.tag(s, `Гарц ${c} — дарж сонгоно`, () => { X.setParam("out", c); onOut(); }); return { g: g0, s, c }; });
  const pinMat = [own(X, "#fbbf24", { r: 0.4, e: "#92400e", ei: 0.25 }), own(X, "#ef4444", { r: 0.4, e: "#7f1d1d", ei: 0.4 })];
  function pins() { PINS.forEach((P, n) => { const k = st.cand[n]; P.g.position.set(ex(k % NX), ey(st.Z0[k]) - 0.01, ez((k / NX) | 0)); P.s.material = pinMat[P.c === X.p.out ? 1 : 0]; P.g.visible = n === 0 || st.cand[n] !== st.cand[0]; }); }
  const lbOut = X.label("", [0, 0, 0], { cls: "hot" }), lbSrc = X.label("Хамгийн алс цэг", [0, 0, 0]); lbSrc.show(false);
  const LEL = lut([[0, "#2f6b3a"], [0.3, "#86a95b"], [0.55, "#d8c784"], [0.8, "#a8774f"], [1, "#f1efe9"]]), LACC = lut([[0, "#7f8c66"], [0.35, "#8fa596"], [0.62, "#3b82c4"], [1, "#0b2f7a"]]), LSL = lut([[0, "#1a9850"], [0.35, "#d9ef8b"], [0.65, "#fdae61"], [1, "#a50026"]]);
  const ORDCSS = ["#22d3ee", "#2563eb", "#7c3aed", "#db2777", "#dc2626", "#f59e0b", "#111827", "#111827"], ORDC = ORDCSS.map(lin), STRC = lin("#1d4ed8"), DIRC = ["#ef4444", "#f97316", "#facc15", "#84cc16", "#22c55e", "#06b6d4", "#3b82f6", "#a855f7"].map(lin);
  function paint() {
    const v = X.p.view, A = TG.col, Z = st.Z0, B = st.del ? st.B : null, la = Math.log10(Math.max(2, st.amax));
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, zx = Z[j * NX + Math.max(0, i - 1)] - Z[j * NX + Math.min(NX - 1, i + 1)], zy = Z[Math.max(0, j - 1) * NX + i] - Z[Math.min(NY - 1, j + 1) * NX + i];
      const sh = clamp(1 + (zx * 0.7 + zy * 0.45) * 0.022, 0.62, 1.3), str = st.STR[k] > 0;
      if (v === "elev") LEL.put(A, k, (Z[k] - st.zmin) / st.zrng); else if (v === "slope") LSL.put(A, k, SLH[k] / 30); else if (v === "acc") LACC.put(A, k, Math.log10(st.ACC[k]) / la);
      else if (v === "dir") { const d = st.DIR[k]; if (d < 0) { A[k * 3] = A[k * 3 + 1] = A[k * 3 + 2] = 0.02; } else { let q = 0; const di = d % NX - i, dj = ((d / NX) | 0) - j; for (; q < 8; q++) if (D8X[q] === di && D8Y[q] === dj) break; const c = DIRC[q]; A[k * 3] = c[0]; A[k * 3 + 1] = c[1]; A[k * 3 + 2] = c[2]; } }
      else { A[k * 3] = 0.2; A[k * 3 + 1] = 0.23; A[k * 3 + 2] = 0.17; }
      if (str && v !== "dir") { const c = v === "order" ? ORDC[Math.min(7, st.STR[k] - 1)] : STRC; A[k * 3] = c[0]; A[k * 3 + 1] = c[1]; A[k * 3 + 2] = c[2]; }
      const f = sh * (B && !B.M[k] ? 0.5 : 1); A[k * 3] *= f; A[k * 3 + 1] *= f; A[k * 3 + 2] *= f;
    }
    // D8-ийн диагональ алхамд голын эсүүд зөвхөн булангаараа шүргэлцэж, оройн өнгөөр тасархай харагдана —
    // завсрын (ортогональ) нэг эсийг мөн голын өнгөөр будаж шугамыг тасралтгүй болгоно
    if (v !== "dir") for (let k = 0; k < N; k++) { if (!st.STR[k]) continue; const d = st.DIR[k]; if (d < 0) continue; const i = k % NX, j = (k / NX) | 0, di = d % NX;
      if (di === i || ((d / NX) | 0) === j) continue; const q = j * NX + di; if (st.STR[q]) continue;
      const c = v === "order" ? ORDC[Math.min(7, st.STR[k] - 1)] : STRC, f = 0.95 * (B && !B.M[q] ? 0.5 : 1); A[q * 3] = c[0] * f; A[q * 3 + 1] = c[1] * f; A[q * 3 + 2] = c[2] * f; }
    TG.done(false); legend();
  }
  const ov = X.overlay({ title: "", w: 300, h: 58 }), DIRA = ["→", "↘", "↓", "↙", "←", "↖", "↑", "↗"], DIRCSS = ["#ef4444", "#f97316", "#facc15", "#84cc16", "#22c55e", "#06b6d4", "#3b82f6", "#a855f7"];
  function legend() {
    const v = X.p.view, la = Math.log10(Math.max(2, st.amax)), omax = st.STR.reduce((m, o) => (o > m ? o : m), 0), key = [v, st.dem, st.amax, omax, Math.round(st.zmin)].join("|"); if (st.leg === key) return; st.leg = key;
    const c = ov.ctx; c.fillStyle = "#0b1020"; c.fillRect(0, 0, 300, 58);
    if (v === "acc") { ov.title("Урсгалын хуримтлал, эсийн тоо (log)"); colorbar(c, LACC, 12, 8, 276, 14, [[0, "1"], [1 / la, "10"], [2 / la, "100"], [3 / la, "1000"], [1, sp(st.amax)]].filter(([t], n, a) => t <= 1 && (n === a.length - 1 || t < 0.93))); }
    else if (v === "elev") { ov.title("Өндөршил, м"); colorbar(c, LEL, 12, 8, 276, 14, [0, 0.25, 0.5, 0.75, 1].map((t) => [t, sp(st.zmin + t * st.zrng)])); }
    else if (v === "slope") { ov.title("Налуу (Хорны арга), °"); colorbar(c, LSL, 12, 8, 276, 14, [[0, "0"], [1 / 3, "10"], [2 / 3, "20"], [1, "≥ 30"]]); }
    else if (v === "dir") { ov.title("D8 урсгалын чиглэл (хар — гарцгүй хотгор)"); DIRCSS.forEach((cc, n) => { c.fillStyle = cc; c.fillRect(10 + n * 35.5, 6, 31, 18); txt(c, DIRA[n], 25.5 + n * 35.5, 38, { f: F(16, 800), a: "center", c: "#e2e8f0" }); }); }
    else { ov.title("Страхлерийн эрэмбэ"); for (let o = 1; o <= Math.max(1, omax); o++) { const x = 12 + (o - 1) * 46; c.fillStyle = ORDCSS[Math.min(7, o - 1)]; c.fillRect(x, 8, 40, 14); txt(c, String(o), x + 20, 36, { f: F(12, 800), a: "center", c: "#e2e8f0" }); } }
  }
  // борооны дуслууд D8-аар урсана
  const ND = 260, DM = new T.InstancedMesh(new T.SphereGeometry(0.03, 8, 6), own(X, "#38bdf8", { r: 0.2, e: "#0ea5e9", ei: 0.5 }), ND), DR = rng(17), DP = [];
  for (let n = 0; n < ND; n++) DP.push({ k: 0, t: 0, life: 0 }); X.g.add(DM); DM.visible = false; X.tag(DM, "Борооны дусал D8 чиглэлээр урсаж байна");
  const spawn = (p) => { let k; for (let g = 0; g < 40; g++) { k = Math.floor(DR() * N); if (!st.del || st.B.M[k]) break; } p.k = k; p.t = DR(); p.life = 0; };
  DP.forEach(spawn);
  const m4 = new T.Matrix4();
  function onOut() { if (st.del) { delineate(); paint(); report(false); } pins(); X.step(2); }
  function refresh(keepDel) { hydro(); if (st.del && keepDel) delineate(); paint(); pins(); if (st.del) report(false); }
  const DEMN = (k) => DEMS[k][0].split(" (")[0];
  function report(row) {
    const s = st.S; if (!s) return;
    if (row) { X.row([DEMN(X.p.dem), X.p.out + (X.p.fill ? "" : " (дүүргэлтгүй)"), nf(s.A, 2), nf(s.L / 1000, 2), nf(s.S * 100, 2), nf(s.mean, 1), nf(s.Dd, 2), String(s.omax), nf(s.tc, 1), nf(s.HI, 3)]); st.rec++; }
    if (s.n < 12) { X.result(`Гарц ${X.p.out}: сав газар бараг тодорхойлогдсонгүй — ердөө ${s.n} эс (${nf(s.A, 3)} км²) гарц руу урсаж байна. ${X.p.fill ? "Гарц голын шугам дээр биш байна — өөр гарц сонгоно уу." : `Хотгор дүүргээгүй тул ${st.pits} эс гарцгүй: дээд хэсгийн урсгал хотгорт «баригдаж» гарцад хүрэхгүй байна. «Хотгор дүүргэх»-ийг асааж харьцуулна уу.`}`); return; }
    X.result(`Гарц ${X.p.out}: сав газрын талбай <b>F = ${nf(s.A, 2)} км²</b>, хамгийн урт урсгалын зам <b>L = ${nf(s.L / 1000, 2)} км</b> (уналт ${nf(s.dH, 0)} м, S = ${nf(s.S * 100, 2)} %), дундаж налуу ${nf(s.mean, 1)} %, голын сүлжээний нягт D = ${nf(s.Dd, 2)} км/км² (босго ${nf(+X.p.thr, 2)} км²), Страхлерийн дээд эрэмбэ ${s.omax}` +
      (Number.isFinite(s.Rb) ? `, салаалалтын коэффициент R<sub>b</sub> = ${nf(s.Rb, 2)}` : "") + `, нягтралын коэффициент K<sub>c</sub> = ${nf(s.Kc, 2)}. Кирпичийн томьёогоор <b>t<sub>c</sub> = ${nf(s.tc, 1)} мин</b>. Гипсометрийн интеграл HI = ${nf(s.HI, 3)} — ` +
      (s.HI > 0.6 ? "залуу (элэгдэл бага, огцом) рельеф." : s.HI > 0.35 ? "тэнцвэрт (бие гүйцсэн) үе шат." : "хөгшин, их элэгдсэн рельеф.") + (X.p.fill ? "" : ` <b>Анхаар:</b> хотгор дүүргээгүй тул ${st.pits} эс гарцгүй — урсгал тасарч, талбай дутуу гарна.`));
  }

  return {
    title: "Сав газар тодорхойлох: DEM, D8 урсгалын чиглэл ба хуримтлал",
    goal: "Газрын гадаргын тоон загвар (DEM, 30 м)-аас <b>хотгор дүүргэж</b>, <b>D8</b> аргаар урсгалын чиглэл, <b>урсгалын хуримтлал</b>-ыг тооцож, босгоор голын сүлжээ ялгах; гарц сонгож <b>сав газрыг тодорхойлон</b> талбай, хамгийн урт урсгалын зам, дундаж налуу, голын сүлжээний нягт, Страхлерийн эрэмбэ, Кирпичийн t<sub>c</sub>, гипсометрийн муруйг гаргах.",
    kit: ["DEM 110 × 64 эс (Δ = 30 м, SRTM 1″-тэй адил)", "Хотгор дүүргэх алгоритм (priority-flood + ε)", "D8 урсгалын чиглэл, хуримтлалын растер", "Голын сүлжээний босго (км²)", "Гарцын 6 цэг (дарж сонгоно)", "ГМС-ийн шинжилгээний хэрэгсэл"],
    theory: "<b>Хотгор дүүргэлт</b> (Barnes, 2014): хилийн эсүүдээс эхлэн өндрийн дарааллаар (priority queue) тэлж, хөршөөсөө нам эсийг z + ε болгоно — DEM-ийн хуурамч хотгорыг арилгаж урсгалыг тасралтгүй болгоно.<br>" +
      "<b>D8:</b> эс бүр 8 хөршөөс хамгийн их налуутай руу урсана: S = (z<sub>0</sub> − z<sub>i</sub>)/d, d = Δ эсвэл Δ√2. <b>Хуримтлал</b> — эс бүрт урсаж ирэх эсийн тоо (өндрөөс буурах дарааллаар нэмнэ); A ≥ босго бол гол.<br>" +
      "<b>Страхлер:</b> эх — 1; ижил эрэмбийн хоёр гол нийлбэл эрэмбэ +1. R<sub>b</sub> = N<sub>ω</sub>/N<sub>ω+1</sub> (ихэвчлэн 3–5). <b>Голын сүлжээний нягт</b> D = ΣL<sub>гол</sub>/F. Нягтралын коэффициент K<sub>c</sub> = 0.28·P/√F.<br>" +
      "<b>Кирпич:</b> t<sub>c</sub> = 0.0195·L<sup>0.77</sup>·S<sup>−0.385</sup> (мин; L — м, S = ΔH/L). <b>Гипсометрийн муруй</b>: h/H-ээс дээших талбайн хувь a/A; HI = (z̄ − z<sub>min</sub>)/(z<sub>max</sub> − z<sub>min</sub>) (Strahler, 1952).",
    safety: "Компьютерийн ажил: DEM-ийн нарийвчлал (30 м) жижиг гуу жалга, хүний гараар хийсэн суваг, гүүр, хоолойг тусгахгүй тул үр дүнг хээрийн ажиглалт, байрзүйн зургаар заавал шалгана. Нэг эсийн алдаатай гарц (голоос 1 эс зөрсөн) сав газрын талбайг хэд дахин бууруулж болно — гарцыг хуримтлалын хамгийн их эс дээр «тааруулж» (snap) сонгоно.",
    steps: ["DEM-ийн төрлийг сонгож, «Өндөршил» ба «Налуу» зураглалыг харна.", "«Урсгалын хуримтлал» болон «D8 чиглэл» зураглалыг харж, босгоор голын сүлжээг тохируулна.", "Гарцыг (A–F) сонгох эсвэл 3D загварт улаан/цагаан тэмдэг дээр дарна.", "«Сав газар тодорхойлох» — хил, хамгийн урт урсгалын зам, үзүүлэлтүүд, гипсометрийн муруйг гаргана.", "«Хотгор дүүргэх»-ийг унтрааж, урсгал тасрах үзэгдлийг харьцуулна.", "«Борооны дусал» — урсгалын замыг ажиглаж, өөр гарц, DEM-д давтан харьцуулна."],
    params: [
      { k: "dem", n: "DEM (рельефийн төрөл)", opts: Object.entries(DEMS).map(([k, v]) => [k, v[0]]), v: "hangai" },
      { k: "view", n: "Зураглал", opts: [["acc", "Урсгалын хуримтлал (log)"], ["elev", "Өндөршил"], ["slope", "Налуу"], ["dir", "D8 урсгалын чиглэл"], ["order", "Страхлерийн эрэмбэ"]], v: "acc" },
      { k: "thr", n: "Голын сүлжээний босго", u: "км²", min: 0.05, max: 1, step: 0.05, v: 0.2 },
      { k: "out", n: "Гарц", opts: [["A", "A — үндсэн гарц"], ["B", "B"], ["C", "C"], ["D", "D"], ["E", "E"], ["F", "F"]], v: "A" },
      { k: "fill", n: "Хотгор дүүргэх (fill sinks)", bool: true, v: true },
    ],
    actions: [{ k: "drops", n: "Борооны дусал", icon: "drop" }, { k: "delin", n: "Сав газар тодорхойлох", icon: "check", pri: true }],
    chart: { x: "a/A (харьцангуй талбай)", y: "h/H (харьцангуй өндөр)", type: "line", xr: [0, 1], yr: [0, 1], series: [{ n: "Гипсометрийн муруй", c: "#7c3aed" }] },
    cols: ["DEM", "Гарц", "F, км²", "L, км", "S, %", "I, %", "D, км/км²", "Эрэмбэ", "t_c, мин", "HI"],
    view: { pos: [0, 11.6, 12.6], target: [0, 0.4, 0.5] },
    reset() { build(); refresh(false); },
    onParam(k) {
      if (k === "dem") { build(); refresh(true); X.step(0); }
      else if (k === "out") onOut();
      else if (k === "view") { paint(); X.step(k === "view" && (X.p.view === "acc" || X.p.view === "dir") ? 1 : 0); }
      else { refresh(true); X.step(k === "fill" ? 4 : 1); }
    },
    onAction(k) {
      if (k === "delin") { st.del = true; delineate(); paint(); pins(); report(true); X.step(3); if (!X.p.fill) X.step(4); }
      else if (k === "drops") { st.drops = !st.drops; DM.visible = st.drops; if (st.drops) DP.forEach(spawn); X.act("drops", { on: st.drops }); X.step(5); }
    },
    tick(dt) {
      if (st.drops) {
        for (let n = 0; n < ND; n++) { const p = DP[n], d = st.DIR[p.k]; p.life += dt;
          if (d < 0) { if (p.life > 2.5) spawn(p); }
          else { p.t += dt * (2.2 + 30 * Math.sqrt(st.SLP[p.k])); if (p.t >= 1) { p.t -= 1; p.k = d; if (st.DIR[d] < 0 && (d % NX === 0 || d % NX === NX - 1 || ((d / NX) | 0) === 0 || ((d / NX) | 0) === NY - 1)) spawn(p); else if (st.del && d === st.outK) spawn(p); } }
          const k = p.k, q = st.DIR[k] >= 0 ? st.DIR[k] : k, t = st.DIR[k] >= 0 ? p.t : 0, x = lerp(ex(k % NX), ex(q % NX), t), z = lerp(ez((k / NX) | 0), ez((q / NX) | 0), t), y = lerp(ey(st.Z0[k]), ey(st.Z0[q]), t) + 0.035;
          m4.makeTranslation(x, y, z); DM.setMatrixAt(n, m4); }
        DM.instanceMatrix.needsUpdate = true;
      }
      if (st.gate(dt)) { const k = st.cand["ABCDEF".indexOf(X.p.out)]; lbOut.pos = [ex(k % NX), ey(st.Z0[k]) + 0.62, ez((k / NX) | 0)]; setL(lbOut, `Гарц ${X.p.out}`); }
    },
    read() {
      const s = st.S, d = st.del && s;
      return [
        ["Дүүргэсэн эс (хотгор)", X.p.fill ? sp(st.filled) : `0 (гарцгүй ${st.pits} эс)`], ["Голын босго", `${nf(+X.p.thr, 2)} км² = ${st.thr} эс`], ["Хамгийн их хуримтлал", `${sp(st.amax)} эс = ${nf(st.amax * CELL * CELL / 1e6, 2)} км²`],
        ["Сав газрын талбай F", d ? nf(s.A, 3) : "—", "км²"], ["Хамгийн урт урсгалын зам L", d ? nf(s.L / 1000, 2) : "—", "км"], ["Уналт ΔH / S", d ? `${nf(s.dH, 0)} м / ${nf(s.S * 100, 2)} %` : "—"],
        ["Дундаж налуу", d ? nf(s.mean, 1) : "—", "%"], ["Голын сүлжээний нягт D", d ? nf(s.Dd, 2) : "—", "км/км²"], ["Страхлер: N₁…", d ? s.ordc.slice(1, s.omax + 1).join(" / ") : "—"],
        ["Кирпич t_c", d ? nf(s.tc, 1) : "—", "мин"], ["Гипсометрийн интеграл HI", d ? nf(s.HI, 3) : "—"]];
    },
    busy: () => false,
    snap: () => ({ del: st.del, drops: st.drops, rec: st.rec }),
    load(s) { if (!s) return; st.rec = s.rec || 0; if (s.del && !st.del) { st.del = true; delineate(); paint(); report(false); } st.drops = !!s.drops; DM.visible = st.drops; X.act("drops", { on: st.drops }); },
  };
};

/* ======================= gw — худгийн шавхалтын туршилт (Тейс, Купер–Жейкоб) ======================= */
// Худгийн функц W(u) = E1(u): u ≤ 1 — цуваа, u > 1 — Абрамовиц–Стиган 5.1.56
function wellW(u) {
  if (!(u > 0)) return 0; if (u > 50) return 0;
  if (u <= 1) { let s = -0.5772156649 - Math.log(u), term = 1; for (let n = 1; n < 60; n++) { term *= -u / n; const a = -term / n; s += a; if (Math.abs(a) < 1e-13) break; } return s; }
  return (u * u + 2.334733 * u + 0.250621) / (u * u + 3.330657 * u + 1.681534) * Math.exp(-u) / u;
}
MODES.gw = (X) => {
  const YT = 3.6, YB = 0.12, HSc = 0.05, DEP = 30, VSc = (YT - YB) / DEP, SWL = 3, ATOP = 12, ABOT = 26, PUMP = 11, RW = 0.15, CWL = 1e-6, D2 = 100, PZB = 21, PZT = 17;
  const yd = (d) => YT - d * VSc, xr = (r) => r * HSc;
  const AQ = { g: ["Хайрга-элс (голын хөндийн)", 1200, 3e-4], s: ["Дунд ширхэгт элс", 400, 1.5e-4], f: ["Нарийн элс, шавранцар элс", 150, 8e-5] };
  const OBS = { P1: 15, P2: 40, P3: 90 }, SCHED = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 75, 90, 120, 150, 180, 240, 300, 360, 480, 600, 720, 900, 1080, 1440, 1800, 2160, 2880, 3600, 4320];
  const st = { ph: 0, tau: -1, data: null, rec: 0, gate: gate(8), cjQ: false, rtQ: false, cj: null, rt: null, warn: false };
  const prm = () => { const [, T, S] = AQ[X.p.aq]; return { T, S, Q: +X.p.q * 86.4, tp: +X.p.tp * 1440, two: !!X.p.two }; };
  // шавхалт (м): r — W1 хүртэлх зай, м; t — мин (эхнээс); p — параметр; r2 — W2 хүртэлх зай (W2 нь −x тэнхлэг дээр,
  // пьезометрүүд +x тэнхлэг дээр тул анхдагч r2 = r + D2)
  function sdd(r, t, p, r2 = r + D2) {
    const k = p.Q / (4 * Math.PI * p.T), f = (rr) => { const td = t / 1440; let s = wellW(rr * rr * p.S / (4 * p.T * td)); if (t > p.tp) s -= wellW(rr * rr * p.S / (4 * p.T * (t - p.tp) / 1440)); return s; };
    if (!(t > 0)) return 0; let s = k * f(Math.max(r, RW)); if (p.two) s += k * f(Math.max(r2, RW)); return s;
  }
  const swell = (t, p) => sdd(RW, t, p, D2) + (t > 0 && t <= p.tp ? CWL * p.Q * p.Q : 0);
  // Шавхалтын дүрслэлийн босоо томруулга (депрессийн юүлүүр бодит масштабаар (1 м = 0.12 дм) бараг хавтгай харагдана):
  // шавхалтын төгсгөлд r = 5…120 м-ийн (огтлолд харагдах) шавхалтын зөрүү ≈ 5 м болохоор «гоё» шатлалаас сонгоно; худгийн
  // ойролцоо давхаргын оройгоор хязгаарлагдана. Тоон заалт, график, шинжилгээ бодит утгаараа
  const exagOf = (p) => { const s = sdd(5, p.tp, p, D2 - 5) - sdd(120, p.tp, p, D2 + 120); let e = 1; for (const v of [1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30]) if (v * s <= 5.5) e = v; return e; };

  /* ---- 3D: тайрсан блок (x>0, z>0 дөрөвний нэг хасагдсан) ---- */
  plinth(X, 12.4, 6.4, YB, 0, 0, "#3f3f46");
  const LAY = [[0, SWL - 1, "Хөрс, элсэнцэр (агааржилтын бүс)", "#b39b70"], [SWL - 1, ATOP, "Шавар — ус үл нэвтрүүлэх давхарга", "#8a7462"], [ATOP, ABOT, "Даралттай уст давхарга", "#d2bd8e"], [ABOT, DEP, "Боржин — суурь чулуулаг", "#6b7280"]];
  const texs = [];
  LAY.forEach(([d0, d1, name, c], li) => {
    const [cv, cx] = canvas(256, 256), R = rng(40 + li); cx.fillStyle = c; cx.fillRect(0, 0, 256, 256);
    for (let n = 0; n < (li === 2 ? 900 : li === 3 ? 160 : 380); n++) { const [r, g, b] = hex2rgb(c), f = 0.75 + R() * 0.45; cx.fillStyle = `rgb(${clamp(r * f, 0, 255) | 0},${clamp(g * f, 0, 255) | 0},${clamp(b * f, 0, 255) | 0})`; const s = li === 2 ? 2 + R() * 4 : li === 3 ? 6 + R() * 14 : 1 + R() * 2.5; if (li === 1) cx.fillRect(R() * 256, R() * 256, s * 5, 1.2); else { cx.beginPath(); cx.arc(R() * 256, R() * 256, s, 0, TAU); cx.fill(); } }
    if (li === 3) { cx.strokeStyle = "rgba(30,30,30,.35)"; cx.lineWidth = 2; for (let n = 0; n < 6; n++) { cx.beginPath(); cx.moveTo(R() * 256, 0); cx.lineTo(R() * 256, 256); cx.stroke(); } }
    const tx = ctex(cv); tx.wrapS = tx.wrapT = T.RepeatWrapping; texs.push(tx);
    const m = own(X, "#ffffff", { r: 0.95, map: tx }), h = (d1 - d0) * VSc, y = yd(d1);
    const a = X.add(new T.Mesh(new T.BoxGeometry(6, h, 6).translate(0, h / 2, 0), m), -3, y, 0), b = X.add(new T.Mesh(new T.BoxGeometry(6, h, 3).translate(0, h / 2, 0), m), 3, y, -1.5);
    X.tag(a, name); X.tag(b, name);
  });
  const grass = own(X, "#7da350", { r: 0.95 });
  X.add(new T.Mesh(new T.BoxGeometry(6, 0.03, 6).translate(0, 0.015, 0), grass), -3, YT, 0); X.add(new T.Mesh(new T.BoxGeometry(6, 0.03, 3).translate(0, 0.015, 0), grass), 3, YT, -1.5);
  // худаг W1 (огтлолтой яндан), фильтр, насос
  const steel = own(X, "#9aa3ad", { m: 0.7, r: 0.35, side: true }), scr = own(X, "#5b6470", { m: 0.6, r: 0.5, side: true });
  const qcyl = (r, h, m) => new T.Mesh(new T.CylinderGeometry(r, r, h, 24, 1, true, Math.PI / 2, Math.PI * 1.5).translate(0, h / 2, 0), m);
  X.add(qcyl(0.09, YT + 0.3 - yd(ATOP), steel), 0, yd(ATOP), 0); X.add(qcyl(0.09, yd(ATOP) - yd(ABOT), scr), 0, yd(ABOT), 0);
  for (let n = 0; n < 12; n++) X.add(new T.Mesh(new T.TorusGeometry(0.091, 0.006, 6, 18, Math.PI * 1.5).rotateX(Math.PI / 2).rotateY(Math.PI / 2), steel), 0, yd(ATOP) + 0.05 - n * (yd(ATOP) - yd(ABOT)) / 12, 0);
  const WW = X.add(new T.Mesh(new T.CylinderGeometry(0.085, 0.085, 1, 20, 1, false, Math.PI / 2, Math.PI * 1.5).translate(0, 0.5, 0), own(X, "#3b82f6", { r: 0.2, op: 0.75, side: true })), 0, yd(ABOT + 0.5), 0);
  const pumpY = yd(PUMP) - 0.12; X.add(X.cyl(0.04, 0.04, 0.24, "#1d4ed8", { m: 0.5 }), 0, pumpY, 0); X.add(X.cyl(0.015, 0.015, YT + 0.32 - pumpY - 0.24, "#cbd5e1", { m: 0.7 }), 0, pumpY + 0.24, 0);
  const WH = X.add(X.cyl(0.12, 0.12, 0.12, "#475569", { m: 0.6 }), 0, YT + 0.3, 0); X.tag(WH, "Худаг W1: Ø300 мм, фильтр 12–26 м, гүний насос 11 м-т");
  { const p1 = X.cyl(0.03, 0.03, 1.7, "#64748b", { m: 0.6 }); p1.rotation.z = Math.PI / 2; X.add(p1, -0.05, YT + 0.36, 0); }
  const FM = X.device({ w: 0.7, h: 0.5, d: 0.4, color: "#e2e8f0", screen: { w: 0.56, h: 0.22, y: 0.33, px: 200, bg: "#04130c" } }); X.add(FM.g, -1.95, YT + 0.03, 0); X.tag(FM.g, "Цахилгаан соронзон урсгал хэмжигч (Q)");
  { const p2 = X.cyl(0.03, 0.03, 1.4, "#64748b", { m: 0.6 }); p2.rotation.z = Math.PI / 2; X.add(p2, -2.3, YT + 0.36, 0); X.add(X.cyl(0.035, 0.035, 0.36, "#64748b", { m: 0.6 }), -3.7, YT + 0.03, 0);
    X.tag(X.add(X.box(0.3, 0.04, 0.3, "#475569"), -3.7, YT + 0.03, 0.0), "Ус зайлуулах шугам — нөлөөллийн радиусаас гадна"); }
  // пьезометрүүд (огтлолын нүүрэн дээр, z = 0)
  const PZ = Object.entries(OBS).map(([k, r]) => { const x = xr(r);
    const c = X.add(X.cyl(0.028, 0.028, YT + 0.2 - yd(PZB), own(X, "#e2e8f0", { r: 0.2, op: 0.45, side: true })), x, yd(PZB), 0.0);
    X.add(X.cyl(0.03, 0.03, yd(PZT) - yd(PZB), "#475569", { m: 0.5 }), x, yd(PZB), 0.0);
    const w = X.add(X.cyl(0.02, 0.02, 1, own(X, "#2563eb", { r: 0.2, op: 0.85 })), x, yd(PZB), 0.0);
    X.add(X.cyl(0.04, 0.04, 0.05, "#334155"), x, YT + 0.2, 0); X.tag(c, `Пьезометр ${k}: r = ${r} м, фильтр ${PZT}–${PZB} м`); return { k, r, x, w }; });
  // хоёр дахь худаг W2
  const W2 = new T.Group(); X.add(W2, -xr(D2), YT, 0); W2.add(X.cyl(0.1, 0.1, 0.42, "#475569", { m: 0.6 })); { const b = X.box(0.5, 0.3, 0.4, "#f59e0b"); b.position.set(-0.4, 0, 0); W2.add(b); }
  X.tag(W2.children[0], `Хөрш худаг W2 (r = ${D2} м) — мөн адил Q-ээр шавхана`);
  // депрессийн юүлүүр (огтлолын дөрөвний нэг дэх пьезометрийн гадарга)
  const GX = 32, GZ = 16, RR = new Float32Array(GX * GZ); // эллипс дөрөвний нэг: x ≤ 6, z ≤ 3 (дм)
  const CG = gridMesh(GX, GZ, 0, 0, 1, 1, own(X, "#ffffff", { vc: true, r: 0.25, op: 0.72, side: true, dw: false }));
  const RR2 = new Float32Array(GX * GZ);
  for (let b = 0; b < GZ; b++) for (let a = 0; a < GX; a++) { const k = b * GX + a, rho = 0.004 + 0.996 * Math.pow(a / (GX - 1), 1.6), th = Math.PI / 2 * b / (GZ - 1), x = 5.98 * rho * Math.cos(th), z = 2.98 * rho * Math.sin(th); CG.pos[k * 3] = x; CG.pos[k * 3 + 2] = z; RR[k] = Math.hypot(x, z) / HSc; RR2[k] = Math.hypot(x / HSc + D2, z / HSc); }
  CG.mesh.renderOrder = 3; X.g.add(CG.mesh); X.tag(CG.mesh, "Пьезометрийн гадарга (депрессийн юүлүүр)");
  const LS = lut([[0, "#bae6fd"], [0.3, "#38bdf8"], [0.65, "#2563eb"], [1, "#1e1b4b"]]);
  const LOG = X.device({ w: 1.0, h: 0.62, d: 0.4, color: "#1f2937", screen: { w: 0.86, h: 0.44, y: 0.35, px: 360, bg: "#04130c" } }); X.add(LOG.g, 1.9, YT + 0.03, -1.2); X.tag(LOG.g, "Даралтын мэдрэгчийн бүртгэгч (1 мм)");
  const lbW = X.label("W1", [-0.3, YT + 0.8, 0]), lbP = PZ.map((p) => X.label(p.k, [p.x, yd(PZB) - 0.12, 0.05])), lbS = X.label("Пьезометрийн гадарга", [5.2, yd(SWL) + 0.14, 2.6]);
  const lbAq = X.label("Даралттай уст давхарга", [-4.4, yd((ATOP + ABOT) / 2), 3.05]);
  function scene(t) {
    const p = prm(), E = st.E || 1, key = [t, X.p.aq, X.p.q, X.p.tp, p.two].join("|"); if (st.skey === key) return; st.skey = key;
    const dmax = ATOP - SWL - 0.25, sw = swell(t, p); // дүрслэл: s·E (давхаргын оройгоос доош орохгүй)
    WW.scale.y = Math.max(0.01, yd(SWL + Math.min(sw * E, PUMP - SWL - 0.2)) - yd(ABOT + 0.5)); W2.visible = p.two;
    PZ.forEach((z) => { const s = sdd(z.r, t, p); z.w.scale.y = Math.max(0.01, yd(SWL + Math.min(s * E, dmax)) - yd(PZB)); z.s = s; });
    let smax = 0.01; for (let b = 0; b < GZ; b++) for (let a = 0; a < GX; a++) { const k = b * GX + a, s = sdd(RR[k], t, p, RR2[k]); CG.pos[k * 3 + 1] = yd(SWL + Math.min(s * E, dmax)); smax = Math.max(smax, s); }
    for (let k = 0; k < GX * GZ; k++) LS.put(CG.col, k, 0.12 + 0.88 * (yd(SWL) - CG.pos[k * 3 + 1]) / VSc / E / Math.max(0.5, smax)); CG.done(true);
    st.sw = sw; st.warn = st.sw > PUMP - SWL - 0.5;
    const fk = nf(+X.p.q, 1); if (st.fk !== fk) { st.fk = fk; FM.scr.set([`Q ${fk} л/с`]); }
    LOG.scr.set([t > 0 ? `t ${hm(t)}${t > p.tp ? " (сэргэлт)" : ""}` : "t —", ...PZ.map((z) => `${z.k} s=${nf(z.s || 0, 3)} м`)]);
    setL(lbS, E > 1 ? `Пьезометрийн гадарга (шавхалт ×${E})` : "Пьезометрийн гадарга");
  }
  const hm = (t) => (t < 60 ? `${nf(t, 1)} мин` : `${Math.floor(t / 60)} ц ${String(Math.round(t % 60)).padStart(2, "0")} мин`);
  // ---- хэмжилтийн өгөгдөл ----
  function makeData() {
    const p = prm(), R = rng(Math.round(p.T * 7 + p.Q * 13 + p.tp + (p.two ? 5 : 0))), d = { p, P: {}, Rc: {} };
    for (const k of Object.keys(OBS)) { d.P[k] = SCHED.filter((t) => t <= p.tp).map((t) => [t, Math.max(0, sdd(OBS[k], t, p) + gauss(R) * 0.004)]); d.Rc[k] = SCHED.filter((t) => t <= p.tp).map((tr) => { const t = p.tp + tr; return [t, tr, sdd(OBS[k], t, p) + gauss(R) * 0.004]; }); }
    return d;
  }
  const tNow = () => { const p = prm(); if (st.ph === 0) return 0; if (st.ph === 1) return Math.pow(10, st.tau); return p.tp + Math.pow(10, st.tau); };
  function chart() {
    const d = st.data, k = X.p.obs, rec = X.p.plot === "rec"; if (!d) return;
    X.chartCfg({ x: rec ? "lg(t/t′)" : "lg t, мин", y: rec ? "s′ (үлдэгдэл шавхалт), м" : "s, м" });
    if (!rec) { const t = tNow(), pts = d.P[k].filter(([tt]) => tt <= t + 1e-9).map(([tt, s]) => [+Math.log10(tt).toFixed(4), +s.toFixed(4)]); X.plotSet(0, pts);
      const rp = st.ph === 2 ? d.Rc[k].filter(([tt]) => tt <= t + 1e-9).map(([tt, , s]) => [+Math.log10(tt).toFixed(4), +s.toFixed(4)]) : []; X.plotSet(2, rp);
      X.plotSet(1, st.cj && st.cj.k === k ? st.cj.line : []); }
    else { const t = tNow(), pts = st.ph === 2 ? d.Rc[k].filter(([tt]) => tt <= t + 1e-9).map(([tt, tr, s]) => [+Math.log10(tt / tr).toFixed(4), +s.toFixed(4)]) : []; X.plotSet(0, []); X.plotSet(2, pts); X.plotSet(1, st.rt && st.rt.k === k ? st.rt.line : []); }
  }
  const dense = (f, x0, x1) => [x0, x1].map((x) => [+x.toFixed(4), +(f.a * x + f.b).toFixed(4)]); // тааруулсан шулуун (2 цэг)
  function cooperJacob() {
    const d = st.data, k = X.p.obs, r = OBS[k], p = d.p, pts = d.P[k].filter(([t, s]) => s > 0.005);
    if (pts.length < 6) { X.note("Шинжилгээнд хангалттай хэмжилт алга", true); return; }
    let sel = pts.slice(Math.floor(pts.length / 2)), T = 0, S = 0, f = null;
    for (let it = 0; it < 4; it++) { f = X.linfit(sel.map(([t, s]) => [Math.log10(t), s])); if (!f || f.a <= 0) break; T = 2.3 * p.Q / (4 * Math.PI * f.a); const t0 = Math.pow(10, -f.b / f.a) / 1440; S = 2.25 * T * t0 / (r * r);
      const ns = pts.filter(([t]) => r * r * S / (4 * T * t / 1440) < 0.05); sel = ns.length >= 4 ? ns : pts.slice(-4); }
    if (!f || f.a <= 0) { X.note("Шулуун хэсэг тодорхойгүй — илүү урт шавхалт хэрэгтэй", true); return; }
    const t0m = Math.pow(10, -f.b / f.a), x0 = Math.log10(Math.max(t0m, 0.1)), x1 = Math.log10(p.tp);
    st.cj = { k, T, S, ds: f.a, t0: t0m, n: sel.length, r2: f.r2, line: dense(f, x0, x1) };
    const eT = (T / p.T - 1) * 100, eS = (S / AQ[X.p.aq][2] - 1) * 100;
    X.row(["Купер–Жейкоб", `${k} (r = ${r} м)`, nf(f.a, 3), nf(t0m, 2), sp(T, 0), sci(S, 2), sp(p.T, 0), nf(eT, 1)]);
    X.result(`<b>Купер–Жейкоб</b> (${k}, r = ${r} м, u < 0.05 нөхцөлтэй ${sel.length} цэг): нэг логарифм циклд Δs = ${nf(f.a, 3)} м, t₀ = ${nf(t0m, 2)} мин → <b>T = 2.3Q/(4πΔs) = ${sp(T, 0)} м²/хон</b>, <b>S = 2.25Tt₀/r² = ${sci(S, 2)}</b>. Жинхэнэ утга T = ${sp(p.T, 0)} м²/хон, S = ${sci(AQ[X.p.aq][2], 1)} (алдаа ${nf(eT, 1)} % ба ${nf(eS, 0)} %).` +
      (p.two ? " <b>Хөрш худаг W2</b> зэрэг шавхаж байгаа тул сүүлийн хэсгийн налуу ихсэж, T-г дутуу үнэлж байна — харилцан нөлөөг суперпозицоор (эсвэл W2-ыг зогсоож) засна." : ` Гидравлик дамжуулалт k = T/b = ${nf(T / (ABOT - ATOP), 1)} м/хон.`));
    X.step(3); chart();
  }
  function recoveryT() {
    const d = st.data, k = X.p.obs, p = d.p, pts = d.Rc[k].map(([t, tr, s]) => [Math.log10(t / tr), s]).filter(([x, s]) => s > 0.003);
    const sel = pts.filter(([x]) => x < 0.6); const use = sel.length >= 4 ? sel : pts.slice(-5);
    const f = X.linfit(use); if (!f || f.a <= 0) { X.note("Сэргэлтийн шулуун тодорхойгүй", true); return; }
    const T = 2.3 * p.Q / (4 * Math.PI * f.a), eT = (T / p.T - 1) * 100;
    st.rt = { k, T, line: dense(f, 0, Math.max(...pts.map((q) => q[0]))) };
    X.row(["Тейсийн сэргэлт", `${k} (r = ${OBS[k]} м)`, nf(f.a, 3), "—", sp(T, 0), "—", sp(p.T, 0), nf(eT, 1)]);
    X.result(`<b>Тейсийн сэргэлтийн арга</b> (${k}): s′ ба lg(t/t′)-ийн шулууны налуу Δs′ = ${nf(f.a, 3)} м → <b>T = ${sp(T, 0)} м²/хон</b> (жинхэнэ ${sp(p.T, 0)}, алдаа ${nf(eT, 1)} %). Сэргэлтийн өгөгдөл насосны хэлбэлзэл, худгийн алдагдлаас хамааралгүй тул шавхалтын шинжилгээг баталгаажуулахад ашиглана; шулуун t/t′ → 1 үед s′ → 0 руу чиглэх ёстой (${nf(f.b, 3)} м).`);
    X.step(4); chart();
  }
  function restart() { st.ph = 0; st.tau = -1; st.E = exagOf(prm()); st.skey = ""; st.data = makeData(); st.cj = null; st.rt = null; X.plotClear(); chart(); scene(0); runBtn(); }
  const runBtn = () => X.act("run", { n: st.ph === 0 ? "Насос асаах" : st.run ? "Түр зогсоох" : st.ph === 3 ? "Туршилт дууссан" : "Үргэлжлүүлэх", icon: st.run ? "pause" : "play", on: !!st.run, disabled: st.ph === 3 });

  return {
    title: "Худгийн шавхалтын туршилт: Тейс ба Купер–Жейкоб",
    goal: "Даралттай уст давхаргад тогтмол Q-ээр шавхаж, ажиглалтын пьезометрүүдэд шавхалт s(t)-ийг бүртгэх; <b>Тейсийн</b> шийдлийн дагуу депрессийн юүлүүр хэрхэн тэлэхийг харж, <b>Купер–Жейкобын шулуун</b> ба <b>сэргэлтийн арга</b>-аар гидравлик дамжуулах чадвар T, ус өгөмж S-ийг тодорхойлох; хөрш худгийн харилцан нөлөөг үнэлэх.",
    kit: ["Шавхах худаг W1 (Ø300 мм, фильтр 12–26 м)", "Гүний насос, хаалт, урсгал хэмжигч", "Ажиглалтын пьезометр P1–P3 (r = 15, 40, 90 м)", "Даралтын мэдрэгч + бүртгэгч (1 мм)", "Түвшин хэмжих хонхот хэмжигч", "Секундомер, хэмжилтийн хуваарь (лог алхам)", "Хөрш худаг W2 (харилцан нөлөө)"],
    theory: "<b>Тейс</b> (1935): s = Q/(4πT)·W(u), u = r²S/(4Tt); <b>W(u) = −0.5772 − ln u + u − u²/(2·2!) + u³/(3·3!) − …</b> (u ≤ 1 үед цуваа; их u-д рационал ойролцоолол).<br>" +
      "<b>Купер–Жейкоб</b> (u < 0.05): s ≈ 2.3Q/(4πT)·lg(2.25Tt/(r²S)) — s ба lg t шулуун: <b>T = 2.3Q/(4πΔs)</b> (Δs — нэг циклийн өөрчлөлт), s = 0 болох t₀-оос <b>S = 2.25Tt₀/r²</b>.<br>" +
      "<b>Сэргэлт:</b> насос зогссоны дараа s′ = Q/(4πT)[W(u) − W(u′)] ≈ 2.3Q/(4πT)·lg(t/t′) → s′ ба lg(t/t′) шулууны налуугаар T.<br>" +
      "<b>Суперпозиц:</b> хэд хэдэн худаг ажиллах үед шавхалт нэмэгдэнэ: s = Σ Q<sub>i</sub>/(4πT)·W(u<sub>i</sub>). Худгийн доторх түвшин: s<sub>w</sub> = s(r<sub>w</sub>) + CQ² (турбулент алдагдал).<br>" +
      "Нөхцөл: хязгааргүй, нэгэн төрлийн, изотроп, тогтмол зузаантай давхарга; худаг давхаргыг бүрэн нэвтэлсэн; ус агшин зуур ялгарна.",
    safety: "Насос, генераторын цахилгааныг газардуулж, худгийн амыг таглаж хүүхэд, мал унахаас сэргийлнэ. Шавхсан усыг нөлөөллийн радиусаас гадна (≥ 200 м) зайлуулж, худгийн орчмын хөрсийг угаахгүй. Хэмжилтийн эхний минутуудад түвшин хурдан өөрчлөгдөх тул хуваарийг (1, 2, 3, 5, 10… мин) чанд баримтална. Динамик түвшин насосны түвшинд ойртвол урсгалыг багасгана.",
    steps: ["Уст давхарга, шавхах зарцуулалт Q, шавхалтын хугацааг сонгоно.", "«Насос асаах» — пьезометрүүдийн шавхалтыг лог алхмаар бүртгэж, юүлүүр тэлэхийг ажиглана.", "Насос зогссоны дараа сэргэлтийг бүртгэнэ.", "«Купер–Жейкоб» — сүүлийн шулуун хэсгээр T, S-ийг тодорхойлно.", "«Сэргэлтээр T» — s′ ба lg(t/t′) графикаар T-г шалгана.", "Хөрш худаг W2-ыг асааж, харилцан нөлөө шинжилгээний үр дүнг хэрхэн гажуудуулахыг харьцуулна."],
    params: [
      { k: "aq", n: "Уст давхарга (T, S — тодорхойлох)", opts: Object.entries(AQ).map(([k, v]) => [k, v[0]]), v: "s" },
      { k: "q", n: "Шавхах зарцуулалт Q", u: "л/с", min: 4, max: 30, step: 1, v: 12 },
      { k: "tp", n: "Шавхалтын хугацаа (сэргэлт мөн адил)", opts: [["1", "1 хоног"], ["2", "2 хоног"], ["3", "3 хоног"]], v: "2" },
      { k: "obs", n: "Шинжлэх пьезометр", opts: Object.entries(OBS).map(([k, r]) => [k, `${k} — r = ${r} м`]), v: "P2" },
      { k: "plot", n: "График", opts: [["s", "s — lg t (шавхалт)"], ["rec", "s′ — lg(t/t′) (сэргэлт)"]], v: "s" },
      { k: "two", n: `Хөрш худаг W2 (${D2} м) ажиллана`, bool: true, v: false },
    ],
    actions: [{ k: "restart", n: "Шинээр эхлэх", icon: "reset" }, { k: "cj", n: "Купер–Жейкоб", icon: "check" }, { k: "rt", n: "Сэргэлтээр T", icon: "check" }, { k: "run", n: "Насос асаах", icon: "play", pri: true }],
    chart: { x: "lg t, мин", y: "s, м", type: "both", series: [{ n: "Шавхалт s", c: "#2563eb" }, { n: "Шулуун тааруулга", c: "#111827" }, { n: "Сэргэлт s′", c: "#dc2626" }] },
    cols: ["Арга", "Пьезометр", "Δs, м/цикл", "t₀, мин", "T, м²/хон", "S", "T жинхэнэ", "Алдаа T, %"],
    view: { pos: [5.4, 8.4, 13.8], target: [0.4, 1.7, 0.1] },
    reset() { st.run = false; st.cjQ = st.rtQ = false; restart(); },
    onParam(k) {
      if (k === "obs" || k === "plot") { chart(); X.step(k === "plot" ? 4 : 3); return; }
      const was = st.ph > 0; st.run = false; restart(); if (was) X.note("Нөхцөл өөрчлөгдсөн тул туршилтыг шинээр эхлүүлнэ");
      if (k === "two") X.step(5); else X.step(0);
    },
    onAction(k) {
      if (k === "run") { if (st.ph === 3) return; if (st.ph === 0) { st.ph = 1; st.tau = 0; } st.run = !st.run; runBtn(); X.step(1); }
      else if (k === "restart") { st.run = false; st.cjQ = st.rtQ = false; restart(); }
      else if (k === "cj") { if (st.ph >= 2) cooperJacob(); else { st.cjQ = true; X.note("Купер–Жейкобын шинжилгээ шавхалт дуусмагц автоматаар хийгдэнэ"); } }
      else if (k === "rt") { if (st.ph === 3) recoveryT(); else { st.rtQ = true; X.note("Сэргэлтийн шинжилгээ сэргэлт дуусмагц автоматаар хийгдэнэ"); } }
    },
    tick(dt) {
      const p = prm();
      if (st.run) { const top = Math.log10(p.tp); st.tau += dt * (top + 0.2) / 7.5;
        if (st.ph === 1 && st.tau >= top) { st.ph = 2; st.tau = 0; X.step(2); if (st.cjQ) { st.cjQ = false; cooperJacob(); } }
        else if (st.ph === 2 && st.tau >= top) { st.tau = top; st.ph = 3; st.run = false; runBtn(); if (st.rtQ) { st.rtQ = false; recoveryT(); } } }
      if (st.gate(dt)) { scene(tNow()); chart(); setL(lbW, st.warn ? `W1: s = ${nf(st.sw, 1)} м — насосны түвшинд ойртлоо!` : `W1: s = ${nf(st.sw || 0, 2)} м`); }
    },
    read() {
      const p = prm(), t = tNow(), k = X.p.obs, r = OBS[k], u = t > 0 ? r * r * p.S / (4 * p.T * Math.min(t, p.tp) / 1440) : NaN;
      return [["Үе шат", ["бэлэн", "шавхалт", "сэргэлт", "дууссан"][st.ph]], ["Хугацаа t", t > 0 ? hm(t) : "—"], ["Шавхах зарцуулалт Q", `${nf(+X.p.q, 1)} л/с = ${sp(p.Q, 0)} м³/хон`],
        ["W1 динамик түвшин", t > 0 ? `${nf(SWL + st.sw, 2)} м (s_w = ${nf(st.sw, 2)})` : `${SWL} м (статик)`], ...PZ.map((z) => [`${z.k} шавхалт (r = ${z.r} м)`, nf(z.s || 0, 3), "м"]),
        [`u (${k})`, Number.isFinite(u) ? sci(u, 2) : "—"], ["Купер–Жейкоб T / S", st.cj ? `${sp(st.cj.T, 0)} / ${sci(st.cj.S, 2)}` : "—", "м²/хон"], ["Сэргэлтээр T", st.rt ? sp(st.rt.T, 0) : "—", "м²/хон"]];
    },
    busy: () => !!st.run,
    snap: () => ({ ph: st.ph, tau: +st.tau.toFixed(4), run: !!st.run, rec: st.rec }),
    load(s) { if (!s) return; st.data = st.data || makeData(); st.ph = clamp(s.ph | 0, 0, 3); st.tau = +s.tau || 0; st.run = !!s.run; st.rec = s.rec || 0; runBtn(); chart(); scene(tNow()); },
  };
};

L.sim("hydl", (X, mode, sub) => (MODES[mode] || MODES.flood)(X, sub));
})();
