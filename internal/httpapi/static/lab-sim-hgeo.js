/* surgalt.mn — лабораторийн хөдөлгүүр «hgeo»: гидрогеологи (их сургуулийн гидрогеологи, усны нөөцийн инженерийн хөтөлбөр).
   ion   — Усны химийн шинжилгээ: EDTA (Ca, нийт хатуулаг), HCl (HCO₃⁻), Мор (Cl⁻) титрлэлт, турбидиметр (SO₄²⁻), дөлийн фотометр
           (Na⁺, K⁺) → мг-экв/л, ионы балансын алдаа, TDS, хатуулаг, SAR, Пайпер, Стифф, Курловын томьёо, MNS 0900:2018
   phys  — Усны физик шинж: кондуктометрийн үүрний тогтмол (KCl 0.01 М), EC₂₅-ийн температурын засвар, TDS = k·EC (хуурай үлдэгдэл),
           пикнометрийн нягт, нефелометрийн булингар (шингэлэлт), Оствальдын вискозиметр → μ(T), K_T/K₂₀
   wmap  — Гидроизогипсийн зураг: ажиглалтын цооногийн түвшин (цахилгаан түвшин хэмжигч), IDW интерполяц, гурван цооногийн арга,
           Дарсийн хурд, зурвасын зарцуулалт, бөөмийн мөрдөлт (RK4), гол тэжээгдэх/алдагдах хэсэг, амны өндрийн алдаа (QC)
   slug  — Слаг-тест: Батлер–Спрингер–Гелхарын нэгдсэн загвар (хэт ба дутуу унтралт), Хворслев, Бауэр–Райс (Ван Руйгийн A, B, C),
           шүүрийн дүүргэгчийн хос шулуун, бүртгэгчийн давтамжийн алиасинг, бөглөрсөн скин
   model — 2D төгсгөлөг ялгаврын урсгалын загвар (MODFLOW зарчим): блок-төвт тор, SOR, гол/дрен/тогтмол түвшин, худаг, тэжээмж,
           тогтворжсон ба тогтворжоогүй горим, калибровк (RMSE, K–R-ийн нэгэн утгагүй байдал), усны баланс, барих бүс
   wtf   — Түвшний горимын мониторинг: даралтын мэдрэгч + баро-бүртгэгч, мэдрэгчийн шилжилт, гидрограф, WTF тэжээмж (мастер
           уналтын муруй), OLS ба Манн–Кендалл/Сений хандлага, нөөцийн өөрчлөлт, сэрэмжлүүлэх түвшин
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; талбайн туршилтыг масштабтай ширээний загвараар үзүүлнэ.
   Хэмжилтийн шуугиан — дээж/туршилт бүрийн үрээр (seeded) детерминист. Канвасыг зөвхөн өөрчлөгдсөн үед дахин зурна;
   кадр бүрд геометр, материал үүсгэхгүй. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, GG = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)).replace(/^-/, "−"); };
const sp = (v, d = 0) => { if (!Number.isFinite(v)) return "—"; const s = Math.abs(v).toFixed(d), [i, f] = s.split("."); return (v < 0 ? "−" : "") + i.replace(/\B(?=(\d{3})+$)/g, " ") + (f ? "." + f : ""); };
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sci = (v, d = 2) => { if (!Number.isFinite(v)) return "—"; if (v === 0) return "0"; const e = Math.floor(Math.log10(Math.abs(v))), m = v / 10 ** e; return `${m.toFixed(d)}·10${e < 0 ? "⁻" : ""}${String(Math.abs(e)).replace(/\d/g, (c) => SUP[c])}`; };
const lg = (v) => Math.log10(Math.max(v, 1e-12));
const sum = (a) => a.reduce((s, v) => s + v, 0);
// детерминист санамсаргүй тоо (mulberry32) ба Гауссын шуугиан
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gaussR = (R) => { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
const hashS = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat, vertexColors: !!o.vc });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = !!o.dw; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map;
  if (o.po) { m.polygonOffset = true; m.polygonOffsetFactor = o.po; m.polygonOffsetUnits = o.po; }
  return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false, vertexColors: !!o.vc }); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null, _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _s3 = T ? new T.Vector3() : null, _p3 = T ? new T.Vector3() : null;
// seg(mesh, a, b) — y∈[0,1] геометртэй (bar/rod) мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const bar = (X, w, d, c, o) => { const g = new T.BoxGeometry(w, 1, d); g.translate(0, 0.5, 0); return new T.Mesh(g, typeof c === "string" ? X.mat(c, o || {}) : c); };
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 12 }, o || {}));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const setS = (scr, lines) => { const key = [].concat(lines).join("|"); if (scr._s !== key) { scr._s = key; scr.set(lines); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// kill(obj) — объектыг үзэгдлээс авч геометр, өөрийн материалыг чөлөөлнө (параметр өөрчлөгдөхөд дахин барихын өмнө)
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
// Өнгөний шатлал → 256 өнгө (X.col-оор шугаман) ба CSS
function lut(X, stops) {
  const a = new Float32Array(768), css = [];
  for (let i = 0; i < 256; i++) { const t = i / 255; let k = 0; while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
    const [t0, c0] = stops[k], [t1, c1] = stops[k + 1], hx = mix(c0, c1, (t - t0) / ((t1 - t0) || 1)), cc = X.col(hx);
    a[i * 3] = cc.r; a[i * 3 + 1] = cc.g; a[i * 3 + 2] = cc.b; css.push(hx); }
  return { a, css, put(arr, k, t, f = 1) { const i = clamp(Math.round(t * 255), 0, 255) * 3; arr[k * 3] = a[i] * f; arr[k * 3 + 1] = a[i + 1] * f; arr[k * 3 + 2] = a[i + 2] * f; }, hex: (t) => css[clamp(Math.round(t * 255), 0, 255)] };
}
// Торон гадарга (оройн өнгөтэй): nx×ny орой, x0/z0 — эхний орой, dx/dz — алхам; uv — [0,1]
function gridMesh(nx, ny, x0, z0, dx, dz, m) {
  const n = nx * ny, pos = new Float32Array(n * 3), colr = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = new (n > 65000 ? Uint32Array : Uint16Array)((nx - 1) * (ny - 1) * 6);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; pos[k * 3] = x0 + i * dx; pos[k * 3 + 2] = z0 + j * dz; colr[k * 3] = colr[k * 3 + 1] = colr[k * 3 + 2] = 0.7; uv[k * 2] = i / (nx - 1); uv[k * 2 + 1] = 1 - j / (ny - 1); }
  let q = 0; for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d; }
  const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("color", new T.BufferAttribute(colr, 3)); geo.setAttribute("uv", new T.BufferAttribute(uv, 2)); geo.setIndex(new T.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  const mesh = new T.Mesh(geo, m);
  return { mesh, geo, pos, col: colr, n, nx, ny, done(nrm = true) { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; if (nrm) geo.computeVertexNormals(); geo.computeBoundingSphere(); } };
}
// Олон шугам (LineSegments) — урьдчилан нөөцөлсөн буфер, setDrawRange-ээр
function lineBuf(X, nmax, hex, o = {}) {
  const pos = new Float32Array(nmax * 3), geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3));
  let colr = null; if (o.vc) { colr = new Float32Array(nmax * 3); geo.setAttribute("color", new T.BufferAttribute(colr, 3)); }
  geo.setDrawRange(0, 0);
  const m = new T.LineBasicMaterial({ color: X.col(o.vc ? "#ffffff" : hex), vertexColors: !!o.vc, transparent: o.op != null, opacity: o.op ?? 1, depthWrite: o.op == null, toneMapped: false });
  const ln = new (o.strip ? T.Line : T.LineSegments)(geo, m); ln.frustumCulled = false; ln.renderOrder = o.ro ?? 4;
  let n = 0;
  return { ln, pos, col: colr, get n() { return n; }, clear() { n = 0; geo.setDrawRange(0, 0); },
    push(x, y, z, c) { if (n >= nmax) return; pos[n * 3] = x; pos[n * 3 + 1] = y; pos[n * 3 + 2] = z; if (colr && c) { colr[n * 3] = c.r; colr[n * 3 + 1] = c.g; colr[n * 3 + 2] = c.b; } n++; },
    done() { geo.setDrawRange(0, n); geo.attributes.position.needsUpdate = true; if (colr) geo.attributes.color.needsUpdate = true; geo.computeBoundingSphere(); } };
}
// Marching squares: f[j*nx+i] (nx×ny), түвшин lv → [[x0,y0,x1,y1],…] торын координатаар (i, j)
function isoSeg(f, nx, ny, lv, out, mask) {
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const k = j * nx + i, a = f[k], b = f[k + 1], c = f[k + nx + 1], d = f[k + nx];
    if (mask && (mask[k] || mask[k + 1] || mask[k + nx] || mask[k + nx + 1])) continue;
    if (!Number.isFinite(a + b + c + d)) continue;
    const idx = (a > lv ? 1 : 0) | (b > lv ? 2 : 0) | (c > lv ? 4 : 0) | (d > lv ? 8 : 0); if (idx === 0 || idx === 15) continue;
    const e = (p, q, x0, y0, x1, y1) => { const t = (lv - p) / ((q - p) || 1e-9); return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]; };
    const B = () => e(a, b, i, j, i + 1, j), R_ = () => e(b, c, i + 1, j, i + 1, j + 1), Tp = () => e(d, c, i, j + 1, i + 1, j + 1), Lf = () => e(a, d, i, j, i, j + 1);
    const S = (p, q) => out.push([p[0], p[1], q[0], q[1]]);
    switch (idx) {
      case 1: case 14: S(Lf(), B()); break; case 2: case 13: S(B(), R_()); break; case 3: case 12: S(Lf(), R_()); break;
      case 4: case 11: S(R_(), Tp()); break; case 6: case 9: S(B(), Tp()); break; case 7: case 8: S(Lf(), Tp()); break;
      case 5: S(Lf(), Tp()); S(B(), R_()); break; case 10: S(Lf(), B()); S(R_(), Tp()); break;
    }
  }
  return out;
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, logx, logy, xt, yt, xl, yl, lines, fs, under, over}) → {sx, sy, X0, Y0, pw, ph}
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
  const xt = o.xt || (o.logx ? [0.1, 1, 10, 100, 1000, 1e4, 1e5].filter((v) => v >= xa - 1e-9 && v <= xb + 1e-9) : ticks(xa, xb, o.nx || 5));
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
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let pen = false; for (const p of s.pts) { if (!Number.isFinite(p[1])) { pen = false; continue; } const X_ = sx(p[0]), Y_ = sy(p[1]); if (pen) c.lineTo(X_, Y_); else { c.moveTo(X_, Y_); pen = true; } } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { if (!Number.isFinite(p[1])) continue; c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 6 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.9, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top", halo: "#ffffff" });
  }
  if (o.over) o.over(sx, sy, X0, Y0, pw, ph);
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
// Хөрс, чулуулгийн зүсэлтийн канвас бүтэц: layers [{t: зузаан (харьцангуй), c: "#hex", k: "sand"|"clay"|"gravel"|"rock"|"soil"}]
function strataCanvas(layers, W = 512, H = 512, seed = 7) {
  const [cv, c] = canvas(W, H), R = rng(seed), tot = sum(layers.map((l) => l.t)); let y = 0;
  for (const L_ of layers) {
    const h = L_.t / tot * H; c.fillStyle = L_.c; c.fillRect(0, y, W, h + 1);
    const n = Math.round(W * h / (L_.k === "gravel" ? 60 : L_.k === "clay" ? 260 : 26));
    for (let i = 0; i < n; i++) {
      const x = R() * W, yy = y + R() * h;
      if (L_.k === "gravel") { const r = 3 + R() * 9; c.fillStyle = mix(L_.c, R() < 0.5 ? "#ffffff" : "#1f2937", 0.18 + R() * 0.25); c.beginPath(); c.ellipse(x, yy, r, r * (0.6 + R() * 0.3), R() * 3, 0, TAU); c.fill(); }
      else if (L_.k === "clay") { c.strokeStyle = mix(L_.c, "#000000", 0.12); c.lineWidth = 1; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + 20 + R() * 40, yy + (R() - 0.5) * 2); c.stroke(); }
      else if (L_.k === "rock") { c.strokeStyle = mix(L_.c, "#000000", 0.3); c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + (R() - 0.5) * 40, yy + (R() - 0.5) * 30); c.stroke(); }
      else { c.fillStyle = mix(L_.c, R() < 0.5 ? "#ffffff" : "#000000", 0.15 + R() * 0.15); c.fillRect(x, yy, 1.5 + R() * 2, 1.5 + R() * 2); }
    }
    if (L_.k === "soil") { c.strokeStyle = "rgba(30,60,20,.5)"; for (let i = 0; i < W / 4; i++) { const x = R() * W; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - 0.5) * 6, y + h * (0.3 + R() * 0.6)); c.stroke(); } }
    c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, y + h); for (let x = 0; x <= W; x += 16) c.lineTo(x, y + h + Math.sin(x * 0.03 + y) * 2); c.stroke();
    y += h;
  }
  return cv;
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
// зөөврийн компьютер: {g, scr (X.screen), lid}
function laptop(X, w = 1.6, o = {}) {
  const g = new T.Group(), d = w * 0.68;
  g.add(X.rbox(w, 0.07, d, 0.03, o.c || "#3f4652", { m: 0.5, r: 0.4 }));
  const kb = X.box(w * 0.86, 0.01, d * 0.5, "#1f2430"); kb.position.set(0, 0.07, -d * 0.08); g.add(kb);
  const tp = X.box(w * 0.28, 0.008, d * 0.2, "#2b313c"); tp.position.set(0, 0.07, d * 0.3); g.add(tp);
  const lid = new T.Group(); lid.position.set(0, 0.07, -d / 2); lid.rotation.x = -0.28; g.add(lid);
  lid.add(X.rbox(w, d * 0.95, 0.045, 0.03, o.c || "#3f4652", { m: 0.5, r: 0.4 }));
  const scr = X.screen(w * 0.92, d * 0.82, { px: o.px || 640, bg: o.bg || "#0b1220", fg: o.fg || "#7dffb2" }); scr.mesh.position.set(0, d * 0.475, 0.026); lid.add(scr.mesh);
  return { g, scr, lid };
}
// хүний (гидрогеологич/техникч) энгийн дүрс, өндөр ≈ h; {g, armR, armL, head}
function person(X, o = {}) {
  const h = o.h || 1.8, s = h / 1.8, g = new T.Group(), vest = o.vest || "#f97316", pants = o.pants || "#1e3a5f", skin = "#d6a77a";
  [-0.09, 0.09].forEach((x) => { const lg_ = X.cyl(0.06 * s, 0.055 * s, 0.82 * s, pants, { r: 0.8, seg: 10 }); lg_.position.set(x * s, 0, 0); g.add(lg_); const b = X.rbox(0.13 * s, 0.08 * s, 0.24 * s, 0.03 * s, "#3b2a1a", { r: 0.7 }); b.position.set(x * s, 0, 0.04 * s); g.add(b); });
  const tor = X.rbox(0.36 * s, 0.6 * s, 0.22 * s, 0.07 * s, vest, { r: 0.7 }); tor.position.y = 0.8 * s; g.add(tor);
  const strip = X.box(0.37 * s, 0.04 * s, 0.23 * s, "#e5e7eb", { r: 0.3, m: 0.3 }); strip.position.y = 1.0 * s; g.add(strip);
  const head = X.sphere(0.11 * s, skin, { seg: 16 }); head.position.y = 1.56 * s; g.add(head);
  const hat = X.cyl(0.12 * s, 0.125 * s, 0.07 * s, o.hat || "#facc15", { r: 0.5 }); hat.position.y = 1.62 * s; g.add(hat);
  const brim = X.cyl(0.155 * s, 0.155 * s, 0.015 * s, o.hat || "#facc15", { r: 0.5 }); brim.position.y = 1.62 * s; g.add(brim);
  const mk = (sx) => { const a = new T.Group(); a.position.set(sx * 0.22 * s, 1.34 * s, 0); g.add(a); const u = X.cyl(0.045 * s, 0.04 * s, 0.55 * s, vest, { r: 0.7, seg: 10 }); u.rotation.x = Math.PI; a.add(u); const hd = X.sphere(0.045 * s, skin, { seg: 10 }); hd.position.y = -0.58 * s; a.add(hd); return a; };
  return { g, armR: mk(1), armL: mk(-1), head };
}
// түвшин хэмжигчийн ороомог (тууз) — {g, drum}
function reel(X, o = {}) {
  const g = new T.Group(), r = o.r || 0.16;
  const fr = X.box(0.04, r * 2.6, 0.04, "#334155", { m: 0.5 }); fr.position.set(0, 0, -r * 0.7); g.add(fr);
  const drumG = new T.Group(); drumG.position.y = r * 1.4; g.add(drumG);
  [-1, 1].forEach((s_) => { const d = X.cyl(r, r, 0.02, "#facc15", { r: 0.5 }); d.rotation.x = Math.PI / 2; d.position.z = s_ * 0.07; drumG.add(d); });
  const core = X.cyl(r * 0.75, r * 0.75, 0.13, "#f8fafc", { r: 0.6 }); core.rotation.x = Math.PI / 2; core.position.z = -0.065; drumG.add(core);
  const box = X.rbox(0.12, 0.1, 0.1, 0.02, "#111827"); box.position.set(0, r * 1.4 - 0.05, 0.11); g.add(box);
  const led = X.sphere(0.018, "#7f1d1d", { seg: 8 }); led.position.set(0.03, r * 1.4, 0.165); g.add(led);
  return { g, drum: drumG, led };
}
// хүч / урсгалын сум (+x чиглэлд), {g}
function arrowX(X, len, c = "#2563eb", r = 0.04) {
  const g = new T.Group(), m = X.mat(c, { r: 0.4 });
  const sh = new T.Mesh(new T.CylinderGeometry(r, r, len * 0.72, 10), m); sh.rotation.z = -Math.PI / 2; sh.position.x = len * 0.36; g.add(sh);
  const hd = new T.Mesh(new T.ConeGeometry(r * 2.4, len * 0.28, 14), m); hd.rotation.z = -Math.PI / 2; hd.position.x = len * 0.86; g.add(hd);
  return g;
}
// гурван хөлт тавиур/штатив: {g, topY}
function tripod(X, h = 1.2, c = "#64748b") {
  const g = new T.Group();
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.3; g.add(seg(rod(X, 0.025, c, { m: 0.6, r: 0.35 }), Math.cos(a) * h * 0.38, 0, Math.sin(a) * h * 0.38, 0, h, 0)); }
  const hd = X.cyl(0.07, 0.07, 0.06, "#334155", { m: 0.5 }); hd.position.y = h - 0.03; g.add(hd);
  return { g, topY: h + 0.03 };
}

const GE = {};

/* ======================= ion — Усны ионы найрлага, Пайперын диаграмм ======================= */
const EQW = { Ca: 20.04, Mg: 12.15, Na: 22.99, K: 39.10, HCO3: 61.02, SO4: 48.03, Cl: 35.45, NO3: 62.0, F: 19.0 };
const IONS = [ // түлхүүр, нэр, цэнэгийн тэмдэг, өнгө
  ["Ca", "Ca²⁺", 1, "#2563eb"], ["Mg", "Mg²⁺", 1, "#0891b2"], ["Na", "Na⁺", 1, "#f59e0b"], ["K", "K⁺", 1, "#a855f7"],
  ["HCO3", "HCO₃⁻", -1, "#16a34a"], ["SO4", "SO₄²⁻", -1, "#dc2626"], ["Cl", "Cl⁻", -1, "#64748b"], ["NO3", "NO₃⁻", -1, "#db2777"], ["F", "F⁻", -1, "#84cc16"]];
const INM = Object.fromEntries(IONS.map((r) => [r[0], r[1]]));
// MNS 0900:2018 «Ундны ус» — гол үзүүлэлтүүд (Na — 200 мг/л, жишээ болгон)
const MNSL = { Ca: "—", Mg: "—", Na: "≤ 200", K: "—", HCO3: "—", SO4: "≤ 500", Cl: "≤ 350", NO3: "≤ 50", F: "0.7–1.5" };
const WSAMP = {
  tuul: { n: "Туулын аллювийн ус (Ca–HCO₃, ≈180 мг/л)", s: "Туул", Ca: 40, Mg: 8, K: 2, HCO3: 150, SO4: 18, Cl: 6, NO3: 4, F: 0.3, pH: 7.4, T: 6, seed: 11, c: "#dbeafe" },
  gobi: { n: "Говийн гүний уст давхарга (Na–Cl–SO₄, 1–3 г/л)", s: "Говь", Ca: 90, Mg: 45, K: 12, HCO3: 260, SO4: 620, Cl: 520, NO3: 8, F: 1.2, pH: 7.8, T: 9, seed: 23, c: "#fef3c7" },
  fluor: { n: "Фтор ихтэй говийн худаг", s: "F-худаг", Ca: 12, Mg: 6, K: 4, HCO3: 420, SO4: 160, Cl: 120, NO3: 3, F: 3.8, pH: 8.4, T: 8, seed: 37, c: "#ecfccb" },
  mine: { n: "Уурхайн нөлөөлөлтэй ус (SO₄ өндөр)", s: "Уурхай", Ca: 260, Mg: 95, K: 8, HCO3: 90, SO4: 1150, Cl: 60, NO3: 22, F: 0.6, pH: 6.6, T: 7, seed: 41, c: "#fde68a" },
  spring: { n: "Халуун рашаан (Na–HCO₃–SO₄, pH 9)", s: "Рашаан", Ca: 4, Mg: 0.5, K: 5, HCO3: 180, SO4: 140, Cl: 35, NO3: 1, F: 6, pH: 9.1, T: 48, seed: 53, c: "#e0f2fe" },
  unk: { n: "Үл мэдэгдэх дээж (№ 7)", s: "№ 7", Ca: 110, Mg: 38, K: 5, HCO3: 310, SO4: 210, Cl: 85, NO3: 65, F: 0.4, pH: 7.6, T: 10, seed: 67, c: "#f1f5f9" },
};
// Na-г ионы балансаар тэнцүүлж, EC₂₅, TDS-ийг тооцоолно (жинхэнэ найрлага)
for (const S of Object.values(WSAMP)) {
  const an = ["HCO3", "SO4", "Cl", "NO3", "F"].reduce((a, k) => a + S[k] / EQW[k], 0), ca = ["Ca", "Mg", "K"].reduce((a, k) => a + S[k] / EQW[k], 0);
  S.Na = +((an - ca) * EQW.Na).toFixed(1);
  S.TDS = ["Ca", "Mg", "Na", "K", "HCO3", "SO4", "Cl", "NO3", "F"].reduce((a, k) => a + S[k], 0) - 0.5 * S.HCO3;
  const fC = S.Cl / EQW.Cl / an, fS = S.SO4 / EQW.SO4 / an, fH = 1 - fC - fS;
  S.k = 0.55 * fC + 0.75 * fS + 0.66 * fH; S.EC = S.TDS / S.k;
}
const TITR = {
  ca: { n: "Ca²⁺ — EDTA 0.01 М, мурексид (pH 12–13)", ti: "EDTA 0.01 М", M: 0.01, c0: "#ec7fb0", c1: "#7c3aed", cn: ["ягаан", "нил ягаан"], kind: "t" },
  th: { n: "Нийт хатуулаг — EDTA 0.01 М, эриохром хар Т (pH 10)", ti: "EDTA 0.01 М", M: 0.01, c0: "#a3204f", c1: "#2f5bd6", cn: ["дарсны улаан", "цэнхэр"], kind: "t" },
  alk: { n: "HCO₃⁻ (шүлтлэг) — HCl 0.02 М, метил улбар шар (pH 4.5)", ti: "HCl 0.02 М", M: 0.02, c0: "#facc15", c1: "#f97316", cn: ["шар", "улбар ягаан"], kind: "t" },
  cl: { n: "Cl⁻ — AgNO₃ 0.01 М, K₂CrO₄ (Морын арга)", ti: "AgNO₃ 0.01 М", M: 0.01, c0: "#fde68a", c1: "#b45309", cn: ["шар (AgCl булингар)", "улаавтар хүрэн Ag₂CrO₄"], kind: "t" },
  so4: { n: "SO₄²⁻ — BaCl₂ турбидиметр (+ NO₃⁻ УЯ 220 нм, F⁻ ИСЭ)", kind: "i" },
  na: { n: "Na⁺, K⁺ — дөлийн фотометр (589 / 766 нм)", kind: "i" },
};
const TKEYS = Object.keys(TITR);
// Пайперын диаграмм: pts [{a:{Ca,Mg,NaK}, b:{HCO3,SO4,Cl}, c, n}] (%-экв) — канвас (x, y, w) хүрээнд
function piper(c, x, y, w, pts, o = {}) {
  const g = w * 0.07, s = (w - g) / 2, h = s * Math.sqrt(3) / 2, y0 = y + h * 2 + g * 0.866 + (o.fs || Math.max(9, w / 40)) * 1.2, fs = o.fs || Math.max(9, w / 40);
  const x0 = x, x1 = x + s + g, B = [x + s + g / 2, y0 - g * 0.866], vL = [-s / 2, -h], vR = [s / 2, -h];
  const tri = (xa) => { c.beginPath(); c.moveTo(xa, y0); c.lineTo(xa + s, y0); c.lineTo(xa + s / 2, y0 - h); c.closePath(); };
  const dia = () => { c.beginPath(); c.moveTo(B[0], B[1]); c.lineTo(B[0] + vR[0], B[1] + vR[1]); c.lineTo(B[0] + vL[0] + vR[0], B[1] + vL[1] + vR[1]); c.lineTo(B[0] + vL[0], B[1] + vL[1]); c.closePath(); };
  c.save(); c.lineWidth = 1;
  // тор
  c.strokeStyle = "#e2e8f0";
  for (let k = 1; k < 5; k++) { const f = k / 5;
    for (const xa of [x0, x1]) { c.beginPath(); c.moveTo(xa + s * f, y0); c.lineTo(xa + s / 2 + s * f / 2, y0 - h * (1 - f)); c.moveTo(xa + s * f, y0); c.lineTo(xa + s * f / 2, y0 - h * f); c.moveTo(xa + s * f / 2, y0 - h * f); c.lineTo(xa + s - s * f / 2, y0 - h * f); c.stroke(); }
    c.beginPath(); c.moveTo(B[0] + vL[0] * f, B[1] + vL[1] * f); c.lineTo(B[0] + vL[0] * f + vR[0], B[1] + vL[1] * f + vR[1]); c.moveTo(B[0] + vR[0] * f, B[1] + vR[1] * f); c.lineTo(B[0] + vR[0] * f + vL[0], B[1] + vR[1] * f + vL[1]); c.stroke(); }
  // фациуудын хэсэг (дөрвөлжинд)
  if (o.facies !== false) {
    const P = (a, b) => [B[0] + (1 - a) * vL[0] + b * vR[0], B[1] + (1 - a) * vL[1] + b * vR[1]];
    const q = (pp, colr) => { c.fillStyle = colr; c.beginPath(); pp.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fill(); };
    q([P(0, 0), P(0.5, 0), P(0.5, 0.5), P(0, 0.5)], "rgba(22,163,74,.10)"); q([P(1, 1), P(0.5, 1), P(0.5, 0.5), P(1, 0.5)], "rgba(220,38,38,.10)");
    q([P(0, 1), P(0.5, 1), P(0.5, 0.5), P(0, 0.5)], "rgba(217,119,6,.10)"); q([P(1, 0), P(0.5, 0), P(0.5, 0.5), P(1, 0.5)], "rgba(37,99,235,.10)");
    const lb = (a, b, s_, colr) => { const p = P(a, b); txt(c, s_, p[0], p[1], { f: F(fs * 0.85, 800), c: colr, a: "center" }); };
    lb(0.2, 0.2, "Ca–HCO₃", "#15803d"); lb(0.8, 0.8, "Na–Cl", "#b91c1c"); lb(0.2, 0.8, "Ca–SO₄/Cl", "#b45309"); lb(0.8, 0.2, "Na–HCO₃", "#1d4ed8");
  }
  c.strokeStyle = "#334155"; c.lineWidth = 1.6; tri(x0); c.stroke(); tri(x1); c.stroke(); dia(); c.stroke();
  const f2 = F(fs, 800);
  txt(c, "Ca²⁺", x0, y0 + fs * 0.9, { f: f2, a: "left" }); txt(c, "Na⁺+K⁺", x0 + s, y0 + fs * 0.9, { f: f2, a: "right" }); txt(c, "Mg²⁺", x0 + s / 2 - fs * 0.4, y0 - h - fs * 0.7, { f: f2, a: "right" });
  txt(c, "HCO₃⁻", x1, y0 + fs * 0.9, { f: f2, a: "left" }); txt(c, "Cl⁻", x1 + s, y0 + fs * 0.9, { f: f2, a: "right" }); txt(c, "SO₄²⁻", x1 + s / 2 + fs * 0.4, y0 - h - fs * 0.7, { f: f2, a: "left" });
  txt(c, "SO₄+Cl", B[0] + vL[0] * 0.5 - fs * 0.3, B[1] + vL[1] * 0.5 - fs * 0.2, { f: F(fs * 0.85, 700), a: "right", c: "#475569" });
  txt(c, "Ca+Mg", B[0] + vR[0] * 0.5 + fs * 0.3, B[1] + vR[1] * 0.5 - fs * 0.2, { f: F(fs * 0.85, 700), a: "left", c: "#475569" });
  for (const p of pts) {
    const ca = [x0 + (p.a.NaK + p.a.Mg / 2) / 100 * s, y0 - p.a.Mg / 100 * h], an = [x1 + (p.b.Cl + p.b.SO4 / 2) / 100 * s, y0 - p.b.SO4 / 100 * h];
    const a = p.a.NaK / 100, b = (p.b.Cl + p.b.SO4) / 100, dp = [B[0] + (1 - a) * vL[0] + b * vR[0], B[1] + (1 - a) * vL[1] + b * vR[1]];
    c.strokeStyle = p.c; c.globalAlpha = 0.45; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(...ca); c.lineTo(...dp); c.lineTo(...an); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    for (const q_ of [ca, an, dp]) { c.fillStyle = p.c; c.beginPath(); c.arc(q_[0], q_[1], q_ === dp ? fs * 0.55 : fs * 0.4, 0, TAU); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 1.5; c.stroke(); }
    if (p.n) txt(c, p.n, dp[0] + fs * 0.7, dp[1], { f: F(fs * 0.9, 800), c: p.c, halo: "#fff", hw: 3 });
  }
  c.restore();
  return { bottom: y0 + fs * 1.6 };
}
// Стиффийн олон өнцөгт: m — мг-экв/л {NaK, Ca, Mg, Cl, HCO3, SO4}
function stiff(c, x, y, w, h, m, colr, o = {}) {
  const fs = o.fs || 11, mx = Math.max(1, ...Object.values(m)) * 1.1, cx = x + w / 2, rows = [["Na⁺+K⁺", "NaK", "Cl⁻", "Cl"], ["Ca²⁺", "Ca", "HCO₃⁻", "HCO3"], ["Mg²⁺", "Mg", "SO₄²⁻", "SO4"]];
  const ys = rows.map((_, i) => y + fs * 1.2 + i * (h - fs * 2.6) / 2), sx = (v) => v / mx * (w / 2 - fs * 3.6);
  c.save(); c.strokeStyle = "#94a3b8"; c.lineWidth = 1; c.beginPath(); c.moveTo(cx, y); c.lineTo(cx, y + h - fs * 1.2); c.stroke();
  rows.forEach((r, i) => { c.strokeStyle = "#e2e8f0"; c.beginPath(); c.moveTo(x + fs * 3.4, ys[i]); c.lineTo(x + w - fs * 3.4, ys[i]); c.stroke(); txt(c, r[0], x + fs * 3.2, ys[i], { f: F(fs, 800), a: "right" }); txt(c, r[2], x + w - fs * 3.2, ys[i], { f: F(fs, 800) }); });
  c.fillStyle = colr; c.globalAlpha = 0.35; c.beginPath();
  rows.forEach((r, i) => (i ? c.lineTo(cx - sx(m[r[1]]), ys[i]) : c.moveTo(cx - sx(m[r[1]]), ys[i])));
  for (let i = 2; i >= 0; i--) c.lineTo(cx + sx(m[rows[i][3]]), ys[i]); c.closePath(); c.fill(); c.globalAlpha = 1; c.strokeStyle = colr; c.lineWidth = 2; c.stroke();
  const t = ticks(0, mx, 2); t.forEach((v) => { txt(c, String(v), cx - sx(v), y + h - fs * 0.5, { f: F(fs * 0.85, 600), a: "center", c: "#64748b" }); if (v) txt(c, String(v), cx + sx(v), y + h - fs * 0.5, { f: F(fs * 0.85, 600), a: "center", c: "#64748b" }); });
  c.restore();
}
function ionCalc(m) { // m — мг/л (байгаа ионууд)
  const meq = {}; for (const [k] of IONS) meq[k] = m[k] != null ? m[k] / EQW[k] : 0;
  const cat = meq.Ca + meq.Mg + meq.Na + meq.K, an = meq.HCO3 + meq.SO4 + meq.Cl + meq.NO3 + meq.F;
  const E = (cat - an) / (cat + an) * 100, pct = {};
  for (const [k, , s] of IONS) pct[k] = meq[k] / (s > 0 ? cat : an) * 100;
  const TDS = IONS.reduce((a, [k]) => a + (m[k] || 0), 0) - 0.5 * (m.HCO3 || 0);
  const TH = meq.Ca + meq.Mg, SAR = meq.Na / Math.sqrt(Math.max(1e-6, TH / 2));
  const pa = { Ca: pct.Ca, Mg: pct.Mg, NaK: pct.Na + pct.K }, pb = { HCO3: pct.HCO3, SO4: pct.SO4, Cl: pct.Cl + pct.NO3 + pct.F };
  const cN = pa.Ca + pa.Mg > 50 ? "Ca" : "Na", aN = pb.HCO3 > 50 ? "HCO₃" : pb.Cl > pb.SO4 ? "Cl" : "SO₄";
  let fac = pa.Ca + pa.Mg > 50 && pb.HCO3 > 50 ? "Ca–Mg–HCO₃ (цэнгэг, сэлбэгддэг)" : pa.NaK > 50 && pb.HCO3 < 50 ? "Na–Cl/SO₄ (удаан эргэлттэй, ууршилт)" : pa.NaK > 50 ? "Na–HCO₃ (ион солилцоо)" : "Ca–SO₄/Cl (гипс, уурхайн ус)";
  if (Math.max(pa.Ca, pa.Mg, pa.NaK) < 50 && Math.max(pb.HCO3, pb.SO4, pb.Cl) < 50) fac = "холимог төрөл";
  const ordC = [["Ca", pct.Ca], ["Mg", pct.Mg], ["Na", pct.Na + pct.K]].sort((a, b) => b[1] - a[1]), ordA = [["HCO₃", pct.HCO3], ["SO₄", pct.SO4], ["Cl", pct.Cl], ["NO₃", pct.NO3]].sort((a, b) => b[1] - a[1]);
  const name = ordA.filter((r) => r[1] >= 25).map((r) => r[0]).join("–") + " · " + ordC.filter((r) => r[1] >= 25).map((r) => r[0]).join("–");
  return { meq, cat, an, E, pct, TDS, TH, SAR, pa, pb, fac, name, ordC, ordA, cN, aN };
}
const kurlov = (r, pH, Tw) => `M${(r.TDS / 1000).toFixed(2)} ` + r.ordA.filter((x) => x[1] >= 10).map((x) => x[0] + Math.round(x[1])).join(" ") + " / " + r.ordC.filter((x) => x[1] >= 10).map((x) => (x[0] === "Na" ? "Na+K" : x[0]) + Math.round(x[1])).join(" ") + ` pH${nf(pH, 1)} T${Math.round(Tw)}°`;

GE.ion = (X) => {
  const S = () => WSAMP[X.p.sample] || WSAMP.tuul;
  const BX = -5.0, BZ = 0.55, FPX = -2.1, FPZ = -0.9, TBX = 0.35, TBZ = 0.35, PMX = 2.55, PMZ = 0.4;
  /* ---- 3D: титрлэлтийн штатив ---- */
  const st0 = X.stand(5.4); X.add(st0.g, BX + 1.05, 0, BZ + 0.55 - 0.9);
  const tile = X.box(1.3, 0.04, 1.3, "#f8fafc", { r: 0.3 }); X.add(tile, BX, 0.22, BZ); X.tag(tile, "Цагаан хавтан — төгсгөлийн цэгийн өнгийг ялгахад");
  const flask = X.vessel("flask", { r: 0.62, h: 1.45, color: "#fde68a", op: 0.55, level: 0.3 }); X.add(flask.g, BX, 0.26, BZ); X.tag(flask.g, "Конус колба 250 мл — дээж + индикатор");
  const bur = X.vessel("burette", { r: 0.075, h: 3.9, color: "#e8f4ff", op: 0.42, level: 1, marks: 50, every: 10, markLabels: (i) => 50 - i });
  X.add(bur.g, BX, 1.95, BZ); X.tag(bur.g, "Бюретка 50 мл (0.1 мл хуваарь)");
  st0.clamp(4.6, 0.9, -Math.PI / 2); st0.clamp(2.6, 0.9, -Math.PI / 2);
  const dropM = own(X, "#e8f4ff", { op: 0.8, r: 0.1 }), dropS = []; for (let i = 0; i < 6; i++) { const d = new T.Mesh(new T.SphereGeometry(0.03, 10, 8), dropM); d.scale.y = 1.4; d.visible = false; X.add(d, BX, 1.9, BZ); dropS.push({ m: d, v: 0, on: false }); }
  const stream = X.add(X.cyl(0.012, 0.012, 1, own(X, "#e8f4ff", { op: 0.55 })), BX, 1.65, BZ); stream.visible = false;
  // урвалжийн лонхнууд
  [["EDTA\n0.01 М", "#0e7490", -6.95, -1.25], ["HCl\n0.02 М", "#7c5a2b", -6.1, -1.55], ["AgNO₃\n0.01 М", "#1f2937", -6.95, -0.35], ["K₂CrO₄", "#a16207", -6.25, -0.6]].forEach(([l, cc, x, z]) => { const b = X.bottle({ label: l, color: cc, h: 1.0, r: 0.3 }); X.add(b, x, 0, z); X.tag(b, l.replace("\n", " ") + (l.startsWith("AgNO") ? " — арьс будна, гэрлээс хамгаална" : l.startsWith("K₂Cr") ? " — хортой (Cr⁶⁺) индикатор" : "")); });
  const ind = X.bottle({ label: "Индик.", color: "#9d174d", h: 0.65, r: 0.2 }); X.add(ind, -5.6, 0, -1.55); X.tag(ind, "Индикаторууд: мурексид, эриохром хар Т, метил улбар шар");
  /* ---- 3D: дөлийн фотометр ---- */
  const fp = X.device({ w: 2.1, h: 1.7, d: 1.6, color: "#e9edf3", label: "Дөлийн фотометр", labelY: 0.25, screen: { w: 1.1, h: 0.42, y: 1.32, x: -0.35, bg: "#081a10" }, knobs: [[0.75, 1.3], [0.75, 0.85]] });
  X.add(fp.g, FPX, 0, FPZ, 0.12); X.tag(fp.g, "Дөлийн фотометр: Na 589 нм, K 766 нм (пропан–агаар)");
  const chim = X.cyl(0.2, 0.24, 0.6, "#9ca3af", { m: 0.7, r: 0.3 }); chim.position.set(-0.4, 1.7, -0.2); fp.g.add(chim);
  const win = X.rbox(0.5, 0.42, 0.04, 0.03, "#111827"); win.position.set(0.3, 0.62, 0.81); fp.g.add(win);
  const flM = new T.MeshBasicMaterial({ color: X.col("#3b82f6"), transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  const flame = new T.Mesh(new T.ConeGeometry(0.11, 0.34, 16, 1, true), flM); flame.position.set(0.3, 0.6, 0.84); fp.g.add(flame);
  const asp = X.tube([[-0.9, 0.5, 0.82], [-1.25, 0.45, 1.05], [-1.3, 0.1, 1.15], [-1.3, 0.08, 1.15]], 0.015, "#f1f5f9"); fp.g.add(asp);
  const fpB = X.vessel("beaker", { r: 0.2, h: 0.4, color: "#e0f2fe", op: 0.35, level: 0.6 }); fpB.g.position.set(-1.3, 0, 1.15); fp.g.add(fpB.g);
  /* ---- 3D: турбидиметр / спектрофотометр ---- */
  const tb = X.device({ w: 1.9, h: 0.8, d: 1.5, color: "#f1f5f9", label: "Турбидиметр", labelY: 0.2, screen: { w: 1.0, h: 0.3, y: 0.55, bg: "#06131f", fg: "#67e8f9" } });
  X.add(tb.g, TBX, 0, TBZ, -0.05); X.tag(tb.g, "Турбидиметр/спектрофотометр 420 нм — BaSO₄ суспенз (BaCl₂)");
  const slot = X.cyl(0.11, 0.11, 0.06, "#111827"); slot.position.set(0.55, 0.8, -0.25); tb.g.add(slot);
  const cuvM = own(X, "#f8fafc", { op: 0.25, r: 0.1 }), cuv = X.box(0.14, 0.5, 0.14, X.glass());
  cuv.position.set(0.55, 0.62, -0.25); tb.g.add(cuv); const cuvL = X.box(0.12, 0.38, 0.12, cuvM); cuvL.position.set(0.55, 0.64, -0.25); tb.g.add(cuvL);
  /* ---- 3D: pH/EC метр ---- */
  const pm = X.device({ w: 1.7, h: 0.95, d: 1.3, color: "#eef2f7", label: "pH / EC", labelY: 0.2, screen: { w: 1.2, h: 0.42, y: 0.62, bg: "#0d1f18" } });
  X.add(pm.g, PMX, 0, PMZ, -0.2); X.tag(pm.g, "pH-метр ба кондуктометр (температурын засвартай, 25 °C)");
  const pmB = X.vessel("beaker", { r: 0.32, h: 0.75, color: "#dbeafe", op: 0.35, level: 0.55 }); X.add(pmB.g, PMX + 1.35, 0, PMZ + 0.5);
  const parm = X.add(seg(rod(X, 0.02, "#c7ccd4", { m: 0.8 }), 0, 0, 0, 0, 1.6, 0), PMX + 1.95, 0, PMZ + 0.2);
  X.add(X.cyl(0.18, 0.2, 0.05, "#334155"), PMX + 1.95, 0, PMZ + 0.2); void parm;
  [[-0.08, "#e2e8f0"], [0.1, "#111827"]].forEach(([dx, cc]) => { const pr = X.cyl(0.035, 0.035, 1.05, cc, { r: 0.3 }); X.add(pr, PMX + 1.35 + dx, 0.2, PMZ + 0.5); });
  X.add(X.box(0.65, 0.05, 0.05, "#64748b", { m: 0.6 }), PMX + 1.65, 1.3, PMZ + 0.35);
  X.wire([PMX + 1.27, 1.25, PMZ + 0.5], [PMX + 0.6, 0.6, PMZ + 0.2], "#1f2937", { sag: 0.5 });
  /* ---- 3D: дээжийн лонхнууд, жин ---- */
  const SK = Object.keys(WSAMP), bottles = SK.map((k, i) => { const b = X.bottle({ label: `${i + 1}. ${WSAMP[k].s}`, color: "#e5e7eb", amber: false, h: 1.1, r: 0.27, cap: "#1d4ed8" }); X.add(b, 4.45 + (i % 3) * 0.8, 0, -1.35 + Math.floor(i / 3) * 0.85); X.tag(b, `Дээж ${i + 1}: ${WSAMP[k].n}`, () => { X.setParam("sample", k); I.onParam("sample", k); }); return b; });
  const bLiq = SK.map((k, i) => { const m = X.cyl(0.24, 0.24, 0.8, own(X, WSAMP[k].c, { op: 0.6 })); X.add(m, 4.45 + (i % 3) * 0.8, 0.04, -1.35 + Math.floor(i / 3) * 0.85); return m; }); void bLiq;
  const ring = X.add(new T.Mesh(new T.TorusGeometry(0.36, 0.03, 8, 32), basic(X, { c: "#f59e0b" })), 0, 0.03, 0); ring.rotation.x = Math.PI / 2;
  const bal = X.device({ w: 1.3, h: 0.36, d: 1.4, color: "#e9edf3", screen: { w: 0.8, h: 0.18, y: 0.2, bg: "#0b1a12" } }); X.add(bal.g, 5.3, 0, 1.7, -0.3); X.tag(bal.g, "Аналитик жин 0.1 мг — хуурай үлдэгдэл (105 °C)");
  X.add(X.cyl(0.42, 0.42, 0.03, "#d0d6dd", { m: 0.8, r: 0.25 }), 5.25, 0.4, 1.6);
  /* ---- самбар: Пайпер + Стифф ---- */
  const bd = board(X, 5.6, 3.1, { px: 1100, y: 1.0 }); X.add(bd.g, 0.6, 0, -2.85); X.tag(bd.g, "Ханын график: Пайперын диаграмм ба Стиффийн олон өнцөгт");
  const ov = X.overlay({ title: "Пайпер ба Стифф", w: 300, h: 340 });
  const lblB = X.label("", [BX + 0.7, 2.9, BZ + 0.2], { cls: "big" });
  X.label("Титрлэлт", [BX, 6.05, BZ]); X.label("Дөлийн фотометр", [FPX, 2.6, FPZ]); X.label("Турбидиметр", [TBX, 1.2, TBZ]); X.label("pH / EC", [PMX, 1.3, PMZ]); X.label("Дээж 1–6", [5.25, 1.55, -0.95]);

  /* ---- төлөв ---- */
  let an = "ca", V = 0, Vtot = 0, Veq = 0, hold = false, phase = "idle", acc = 0, dropT = 0, refills = 0, meas = {}, res = null, plotted = [], burLvl = 1, flash = 0, colNow = "#fde68a", curInst = "", R = rng(1), lastRead = null;
  const Vs = () => +X.p.vol || 50;
  const dropV = () => X.p.drop === "half" ? 0.5 : 0.05;
  const trueMmol = (k, s = S()) => k === "ca" ? s.Ca / 40.08 : k === "th" ? s.Ca / 40.08 + s.Mg / 24.305 : k === "alk" ? s.HCO3 / 61.02 : s.Cl / 35.45;
  const seedFor = (k) => (S().seed * 1000 + TKEYS.indexOf(k) * 37 + (meas["_n" + k] || 0) * 7919) | 0;
  function newTitr() {
    const t = TITR[an]; if (t.kind !== "t") { phase = "inst"; return; }
    R = rng(seedFor(an)); const blank = an === "cl" ? 0.15 : 0;
    Veq = trueMmol(an) * Vs() / (1000 * t.M) * (1 + 0.015 * gaussR(R)) + blank;
    V = 0; phase = "ready"; colNow = t.c0; flask.setColor(t.c0, 0.55); flask.setLevel(clamp(Vs() / 250 + 0.12, 0.15, 0.6));
  }
  function burSet() { burLvl = 1 - ((Vtot % 50) / 50); bur.setLevel(burLvl); }
  function computeTitr() {
    const t = TITR[an], Vr = V, n = (meas["_n" + an] || 0) + 1; meas["_n" + an] = n;
    let msg = "";
    if (an === "ca") { meas.Ca = Vr * t.M * 40.08 * 1000 / Vs(); msg = `Ca²⁺ = V·M·40.08·1000/V<sub>s</sub> = ${nf(Vr, 2)}·${t.M}·40.08·1000/${Vs()} = <b>${nf(meas.Ca, 1)} мг/л</b>`; }
    else if (an === "th") { meas.TH = Vr * t.M * 1000 / Vs(); msg = `Нийт хатуулаг = ${nf(Vr, 2)}·${t.M}·1000/${Vs()} = <b>${nf(meas.TH, 3)} ммоль/л = ${nf(meas.TH * 2, 2)} мг-экв/л</b>`;
      if (meas.Ca != null) { meas.Mg = Math.max(0, (meas.TH - meas.Ca / 40.08) * 24.305); msg += `; Mg²⁺ = (ТH − Ca/40.08)·24.305 = <b>${nf(meas.Mg, 1)} мг/л</b>`; } else msg += " — Mg-г олохын тулд Ca²⁺-г титрлэнэ"; }
    else if (an === "alk") { meas.HCO3 = Vr * t.M * 61.02 * 1000 / Vs(); msg = `HCO₃⁻ = ${nf(Vr, 2)}·${t.M}·61.02·1000/${Vs()} = <b>${nf(meas.HCO3, 1)} мг/л</b> (pH 4.5 хүртэл)`; }
    else if (an === "cl") { meas.Cl = Math.max(0, Vr - 0.15) * t.M * 35.45 * 1000 / Vs(); msg = `Cl⁻ = (V − V<sub>хоосон</sub> 0.15)·${t.M}·35.45·1000/${Vs()} = <b>${nf(meas.Cl, 1)} мг/л</b>`; }
    if (an === "ca" && meas.TH != null) meas.Mg = Math.max(0, (meas.TH - meas.Ca / 40.08) * 24.305);
    const ov_ = Vr - Veq; lastRead = { an, V: Vr, ov: ov_ };
    X.row([`${an === "ca" ? "Ca²⁺" : an === "th" ? "ТH (Ca+Mg)" : an === "alk" ? "HCO₃⁻" : "Cl⁻"} (титр, ${nf(Vr, 2)} мл)`, an === "th" ? nf(meas.TH * 100.09, 1) + " (CaCO₃)" : +nf(an === "ca" ? meas.Ca : an === "alk" ? meas.HCO3 : meas.Cl, 2), an === "th" ? +nf(meas.TH * 2, 3) : +nf((an === "ca" ? meas.Ca / EQW.Ca : an === "alk" ? meas.HCO3 / EQW.HCO3 : meas.Cl / EQW.Cl), 3), "—", an === "th" ? "≤ 7 мг-экв/л" : MNSL[an === "ca" ? "Ca" : an === "alk" ? "HCO3" : "Cl"]]);
    X.result(msg + (ov_ > 0.3 ? ` <br>⚠️ Төгсгөлийн цэгийг ${nf(ov_, 2)} мл давуулсан — ${dropV() > 0.1 ? "0.5 мл-ээр биш дуслаар" : "илүү удаан"} титрлэнэ.` : ""));
    if (an === "ca" || an === "th") X.step(1); else X.step(2);
    phase = "done"; X.sync();
  }
  function readInst() {
    const s = S(), Rr = rng(s.seed * 7 + 3 + (meas._ni || 0) * 101); meas._ni = (meas._ni || 0) + 1;
    const nz = (v, p) => v * (1 + p * gaussR(Rr));
    if (an === "so4") {
      const dil = s.SO4 > 40 ? [5, 10, 25, 50].find((d) => s.SO4 / d <= 40) || 50 : 1, A = 0.0095 * nz(s.SO4 / dil, 0.025);
      meas.SO4 = A / 0.0095 * dil; meas.NO3 = nz(s.NO3, 0.03); meas.F = nz(s.F, 0.03); curInst = "so4";
      setS(tb.scr, [`A₄₂₀ = ${A.toFixed(3)}`, `×${dil} → ${nf(meas.SO4, 0)} мг/л`]); cuvM.color.copy(X.col(mix("#f8fafc", "#e5e7eb", A * 2))); cuvM.opacity = clamp(0.3 + A * 1.8, 0.3, 0.95);
      X.row(["SO₄²⁻ (турбидиметр)", +nf(meas.SO4, 1), +nf(meas.SO4 / EQW.SO4, 3), "—", MNSL.SO4]); X.row(["NO₃⁻ (УЯ 220 нм)", +nf(meas.NO3, 1), +nf(meas.NO3 / EQW.NO3, 3), "—", MNSL.NO3]); X.row(["F⁻ (ИСЭ)", +nf(meas.F, 2), +nf(meas.F / EQW.F, 3), "—", MNSL.F]);
      X.result(`Турбидиметр: BaSO₄ суспензийн шингээлт A₄₂₀ = ${A.toFixed(3)}${dil > 1 ? ` (шингэлэлт ×${dil}, калибровк 0–40 мг/л)` : ""} → SO₄²⁻ = <b>${nf(meas.SO4, 1)} мг/л</b>; NO₃⁻ = ${nf(meas.NO3, 1)} мг/л, F⁻ = ${nf(meas.F, 2)} мг/л.`); X.step(3);
    } else if (an === "na") {
      const bad = X.p.err === "na" ? 0.62 : 1; meas.Na = nz(s.Na, 0.02) * bad; meas.K = nz(s.K, 0.025); curInst = "na";
      setS(fp.scr, [`Na ${nf(meas.Na, 1)} мг/л`, `K  ${nf(meas.K, 2)} мг/л`]); flashT = 2.6;
      X.row(["Na⁺ (дөлийн фотометр)", +nf(meas.Na, 1), +nf(meas.Na / EQW.Na, 3), "—", MNSL.Na]); X.row(["K⁺ (дөлийн фотометр)", +nf(meas.K, 2), +nf(meas.K / EQW.K, 3), "—", "—"]);
      X.result(`Дөлийн фотометр: Na⁺ = <b>${nf(meas.Na, 1)} мг/л</b> (589 нм шар), K⁺ = <b>${nf(meas.K, 2)} мг/л</b> (766 нм нил ягаан)${bad < 1 ? "" : ""}.`); X.step(3);
    } else {
      meas.pH = s.pH + 0.03 * gaussR(Rr); meas.EC = nz(s.EC, 0.015); meas.T = s.T + 0.2 * gaussR(Rr); curInst = "ph";
      setS(pm.scr, [`pH ${meas.pH.toFixed(2)}  ${nf(meas.T, 1)}°C`, `EC₂₅ ${sp(meas.EC)} мкСм/см`]);
      X.result(`pH = <b>${meas.pH.toFixed(2)}</b>, EC₂₅ = <b>${sp(meas.EC)} мкСм/см</b>, дээжийн температур ${nf(meas.T, 1)} °C (хээрийн хэмжилт).`); X.step(0);
    }
    X.sync();
  }
  let flashT = 0;
  function calcRes() { const s = S(), m = {}; for (const [k] of IONS) if (meas[k] != null) m[k] = meas[k]; const r = ionCalc(m); r.m = m; r.pH = meas.pH ?? s.pH; r.T = meas.T ?? s.T; r.EC = meas.EC; r.kur = kurlov(r, r.pH, r.T); r.ex = []; return r; }
  const have = () => ["Ca", "Mg", "Na", "K", "HCO3", "SO4", "Cl"].filter((k) => meas[k] == null);
  function balance() {
    const miss = have(); if (miss.length) { X.note("Дутуу ион: " + miss.map((k) => INM[k]).join(", "), true); return; }
    res = calcRes(); const m = res.m, ex = [];
    if (res.TDS > 1000) ex.push(`эрдэсжилт ${sp(res.TDS)} > 1000 мг/л`); if (res.TH > 7) ex.push(`хатуулаг ${nf(res.TH, 2)} > 7 мг-экв/л`);
    if (m.Cl > 350) ex.push(`Cl⁻ ${nf(m.Cl, 0)} > 350`); if (m.SO4 > 500) ex.push(`SO₄²⁻ ${nf(m.SO4, 0)} > 500`); if (m.NO3 > 50) ex.push(`NO₃⁻ ${nf(m.NO3, 0)} > 50`);
    if (m.F > 1.5) ex.push(`F⁻ ${nf(m.F, 2)} > 1.5 (флюороз)`); if (m.F != null && m.F < 0.7) ex.push(`F⁻ ${nf(m.F, 2)} < 0.7 (дутагдал, шүд цоорох)`);
    if (res.pH < 6.5 || res.pH > 8.5) ex.push(`pH ${nf(res.pH, 2)} ∉ 6.5–8.5`); if (m.Na > 200) ex.push(`Na⁺ ${nf(m.Na, 0)} > 200`);
    res.ex = ex;
    X.clearRows();
    for (const [k, nm, sg] of IONS) if (m[k] != null) X.row([nm, +nf(m[k], 2), +nf(res.meq[k], 3), +nf(res.pct[k], 1), MNSL[k]]);
    X.row(["Σ катион / Σ анион", "—", `${nf(res.cat, 3)} / ${nf(res.an, 3)}`, `E = ${nf(res.E, 2)} %`, "|E| ≤ 5 %"]);
    X.row(["TDS (Σион − 0.5·HCO₃)", +nf(res.TDS, 0), "—", res.EC ? `k = ${nf(res.TDS / res.EC, 2)}` : "—", "≤ 1000"]);
    X.row(["Нийт хатуулаг", +nf(res.TH * 50.04, 0) + " (CaCO₃)", +nf(res.TH, 2), "—", "≤ 7 мг-экв/л"]);
    const lim = res.TDS < 100 ? 10 : 5, okE = Math.abs(res.E) <= lim;
    let hint = "";
    if (!okE) hint = res.E < 0 ? ` Анион илүү гарсан — катионыг (ялангуяа Na⁺, K⁺ — дөлийн фотометрийн шингэлэлт, калибровк) дахин тодорхойлно.` : ` Катион илүү — HCO₃⁻ (CO₃²⁻ орхигдсон эсэх, pH > 8.3), SO₄²⁻-ийн шингэлэлтийг шалгана.`;
    X.result(`Ионы баланс: Σкат = ${nf(res.cat, 3)}, Σан = ${nf(res.an, 3)} мг-экв/л → <b>E = ${nf(res.E, 2)} %</b> ${okE ? "✓ (|E| ≤ " + lim + " %)" : "✗ хүлээн авахгүй (|E| > " + lim + " %)"}.${hint} ` +
      `TDS ≈ <b>${sp(res.TDS)} мг/л</b>${res.EC ? ` (EC₂₅·k: k = TDS/EC = ${nf(res.TDS / res.EC, 2)}, хэвийн 0.55–0.75)` : ""}; хатуулаг <b>${nf(res.TH, 2)} мг-экв/л</b> (${res.TH < 1.5 ? "маш зөөлөн" : res.TH < 3 ? "зөөлөн" : res.TH < 6 ? "дунд" : res.TH < 9 ? "хатуу" : "маш хатуу"}); SAR = ${nf(res.SAR, 2)}. ` +
      `Төрөл (≥ 25 %-экв): <b>${res.name}</b>; Пайперын фаци: <b>${res.fac}</b>. Курлов: <b>${res.kur}</b>. ` + (ex.length ? `MNS 0900:2018 хэтрэлт: <b>${ex.join("; ")}</b>.` : "MNS 0900:2018-ийн гол үзүүлэлтүүдийг хангана."));
    X.bars(IONS.filter(([k]) => m[k] != null).map(([k, nm, , cc]) => [nm, +res.meq[k].toFixed(3), cc]).concat([["Σкат", +res.cat.toFixed(3), "#1e3a8a"], ["Σан", +res.an.toFixed(3), "#14532d"]]));
    X.step(4); X.sync();
  }
  function plot() {
    if (!res) { balance(); if (!res) return; }
    const s = S(), cc = ["#2563eb", "#dc2626", "#16a34a", "#d97706", "#7c3aed", "#0891b2"][SK.indexOf(X.p.sample) % 6];
    plotted = plotted.filter((p) => p.k !== X.p.sample); plotted.push({ k: X.p.sample, a: res.pa, b: res.pb, c: cc, n: s.s, st: { NaK: res.meq.Na + res.meq.K, Ca: res.meq.Ca, Mg: res.meq.Mg, Cl: res.meq.Cl + res.meq.NO3 + res.meq.F, HCO3: res.meq.HCO3, SO4: res.meq.SO4 }, E: res.E, kur: res.kur });
    drawBoard(); drawOv(); ov.show(true); X.step(5); X.sync();
  }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H; c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
    const b = piper(c, 8, 4, W - 16, plotted, { fs: 9.5 });
    const p = plotted[plotted.length - 1];
    if (p) { stiff(c, 6, b.bottom + 2, W - 12, H - b.bottom - 6, p.st, p.c, { fs: 9.5 }); }
    else txt(c, "«Диаграмм» товчоор зурна", W / 2, H - 40, { f: F(12, 700), a: "center", c: "#94a3b8" });
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      txt(c, "Пайперын диаграмм (%-экв)", 20, 28, { f: F(28, 800) });
      piper(c, 30, 50, 590, plotted, { fs: 19 });
      txt(c, "Стиффийн олон өнцөгт (мг-экв/л)", 690, 28, { f: F(26, 800) });
      const p = plotted[plotted.length - 1];
      if (p) { stiff(c, 680, 60, 400, 250, p.st, p.c, { fs: 18 }); txt(c, "Курлов:", 690, 350, { f: F(22, 800) }); txt(c, p.kur.length > 34 ? p.kur.slice(0, 34) + "…" : p.kur, 690, 384, { f: F(19, 700), c: p.c }); txt(c, `E = ${nf(p.E, 2)} %`, 690, 420, { f: F(24, 800), c: Math.abs(p.E) <= 5 ? "#15803d" : "#dc2626" }); }
      else txt(c, "Ионы баланс → «Диаграмм»", 880, 200, { f: F(22, 700), c: "#94a3b8", a: "center" });
      const lst = plotted.map((q) => q.n).join(", "); if (lst) txt(c, "Дээж: " + lst, 690, H - 30, { f: F(20, 700), c: "#334155" });
    });
  }
  function placeRing() { const i = SK.indexOf(X.p.sample); ring.position.set(4.45 + (i % 3) * 0.8, 0.03, -1.35 + Math.floor(i / 3) * 0.85); }
  function freshSample() { meas = {}; res = null; V = 0; Vtot = 0; refills = 0; phase = "idle"; lastRead = null; burSet(); newTitr(); X.bars([]); X.result(null); X.clearRows(); placeRing(); pmB.setColor(S().c, 0.4); fpB.setColor(S().c, 0.4);
    setS(fp.scr, ["Na — мг/л", "K  — мг/л"]); setS(tb.scr, ["A₄₂₀ = —", "SO₄ —"]); setS(pm.scr, ["pH —", "EC — мкСм/см"]); cuvM.color.copy(X.col("#f8fafc")); cuvM.opacity = 0.25; }

  const I = {
    title: "Газрын доорх усны химийн шинжилгээ: гол ионууд, ионы баланс, Пайпер, Стифф, Курловын томьёо",
    goal: "Усны дээжийн <b>Ca²⁺, Mg²⁺, Na⁺+K⁺, HCO₃⁻, SO₄²⁻, Cl⁻</b>-ийг титрлэлт, дөлийн фотометр, турбидиметрээр тодорхойлж мг-экв/л-д шилжүүлэн <b>ионы балансын алдаа</b>-г шалгах; эрдэсжилт, хатуулгийг тооцож <b>Пайпер, Стиффийн диаграмм, Курловын томьёо</b>-гоор усны химийн төрлийг нэрлэн MNS 0900:2018 стандарттай харьцуулах.",
    kit: ["Бюретка, EDTA 0.01 М (Ca, Mg), HCl 0.02 М (шүлтлэг), AgNO₃ 0.01 М (хлорид, K₂CrO₄ индикатор)", "Турбидиметр/спектрофотометр (SO₄, BaCl₂)", "Дөлийн фотометр (Na, K)", "pH, EC метр", "Жин, хатаах шүүгээ (хуурай үлдэгдэл 105 °C)"],
    theory: "<p><b>мг-экв/л = мг/л ÷ эквивалент жин</b>: Ca 20.04, Mg 12.15, Na 22.99, K 39.10, HCO₃ 61.02, SO₄ 48.03, Cl 35.45, NO₃ 62.0. Ус цахилгаан саармаг тул Σкатион = Σанион байх ёстой: <b>ионы балансын алдаа E = (Σкат − Σан)/(Σкат + Σан)·100 %</b>, |E| ≤ 5 % (TDS &lt; 100 мг/л бол ≤ 10 %) бол шинжилгээг хүлээн авна.</p>" +
      "<p><b>Титрлэлт:</b> c = V·M·1000/V<sub>s</sub> (ммоль/л). Ca²⁺ ба Ca+Mg — EDTA (комплексон), Mg = ТH − Ca (ялгавраар); шүлтлэг (HCO₃⁻) — HCl-ээр pH 4.5 хүртэл; Cl⁻ — Морын арга (AgNO₃, K₂CrO₄ индикатор, хоосон туршилтын засвар). <b>Нийт хатуулаг</b> (мг-экв/л) = Ca/20.04 + Mg/12.15 (= 0.02 × мг/л CaCO₃).</p>" +
      "<p><b>Эрдэсжилт:</b> TDS ≈ Σион − 0.5·HCO₃ (ууршихад HCO₃ → CO₃ + CO₂); TDS/EC₂₅ ≈ 0.55–0.75 (Cl-т ус бага, SO₄-т ус их). <b>SAR = Na/√((Ca + Mg)/2)</b> (мг-экв/л).</p>" +
      "<p><b>Пайперын диаграмм:</b> катион, анионы %-экв-ийг хоёр гурвалжинд тавьж дөрвөлжинд проекцлоно — Ca–HCO₃ (сэлбэгдэл, цэнгэг), Na–Cl (удаан эргэлт, ууршилт), Ca–SO₄ (гипс, сульфидын исэлдэлт), Na–HCO₃ (ион солилцоо), холимог. <b>Стифф:</b> Na+K|Cl, Ca|HCO₃, Mg|SO₄ (мг-экв/л) — олон өнцөгтийн хэлбэр нь төрлийг, хэмжээ нь эрдэсжилтийг харуулна. <b>Курловын томьёо:</b> M<sub>TDS, г/л</sub>·(анион ≥ 10 %-экв, буурах)/(катион ≥ 10 %)·pH·T.</p>" +
      "<p><b>MNS 0900:2018:</b> TDS ≤ 1000 мг/л, хатуулаг ≤ 7 мг-экв/л, Cl ≤ 350, SO₄ ≤ 500, NO₃ ≤ 50, F 0.7–1.5 мг/л, pH 6.5–8.5.</p>",
    safety: "AgNO₃ арьс будна, K₂CrO₄ хортой — бээлий, нүдний шил; хүчил, шүлттэй ажиллах дүрэм; дөлийн фотометрийн хий, дөл; хаягдал уусмалыг тусгай саванд.",
    steps: ["pH, EC, температурыг хэмжинэ", "EDTA-аар Ca, нийт хатуулгийг титрлэж Mg-г ялгавраар олно", "HCl-ээр HCO₃, AgNO₃-аар Cl-ийг титрлэнэ", "SO₄-ийг турбидиметрээр, Na+K-г дөлийн фотометрээр тодорхойлно", "мг-экв/л-д шилжүүлж ионы балансыг шалгана", "Пайпер, Стифф, Курловоор төрлийг тогтоож стандарттай харьцуулна"],
    params: [
      { k: "sample", n: "Усны дээж", opts: Object.entries(WSAMP).map(([k, v]) => [k, v.n]), v: "tuul" },
      { k: "vol", n: "Дээжийн эзэлхүүн V_s", opts: [["25", "25 мл"], ["50", "50 мл"], ["100", "100 мл"]], v: "50" },
      { k: "an", n: "Шинжилгээ", opts: TKEYS.map((k) => [k, TITR[k].n]), v: "ca" },
      { k: "drop", n: "Титрант нэмэх алхам", opts: [["drop", "1 дусал (0.05 мл)"], ["half", "0.5 мл"]], v: "drop" },
      { k: "err", n: "Лабораторийн алдаа", opts: [["none", "Алдаагүй"], ["na", "Na-г дутуу тодорхойлсон"]], v: "none" },
    ],
    actions: [{ k: "titr", n: "Титрлэх (дарж байх)", hold: true, pri: true, icon: "drop" }, { k: "read", n: "Багаж уншуулах", icon: "play" }, { k: "next", n: "Дараагийн ион", icon: "play" }, { k: "bal", n: "Ионы баланс", icon: "play" }, { k: "plot", n: "Диаграмм", icon: "play" }],
    chart: { x: "Ион", y: "мг-экв/л", type: "line", series: [{ n: "мг-экв/л" }] },
    cols: ["Ион", "мг/л", "мг-экв/л", "%-экв", "MNS хязгаар"],
    view: { pos: [0.2, 7.4, 14.6], target: [0.0, 1.7, -0.5] },
    reset() { an = X.p.an; plotted = []; freshSample(); drawBoard(); drawOv(); ov.show(false); },
    onParam(k, v) {
      if (k === "sample") { X.p.sample = v; freshSample(); X.note(S().n); }
      if (k === "an") { an = v; if (hold) hold = false; newTitr(); }
      if (k === "vol") { newTitr(); }
    },
    onAction(k, down) {
      if (k === "titr") {
        if (TITR[an].kind !== "t") { if (down) X.note("Энэ үзүүлэлтийг багажаар хэмжинэ — «Багаж уншуулах»", true); return; }
        if (down) { if (phase === "done") newTitr(); hold = true; phase = "run"; }
        else { hold = false; stream.visible = false; if (phase === "run" && V >= Veq) computeTitr(); else if (phase === "run") X.note(`V = ${nf(V, 2)} мл — төгсгөлийн цэг хараахан болоогүй (${TITR[an].cn[0]})`); }
      } else if (k === "read") readInst();
      else if (k === "next") { const i = (TKEYS.indexOf(an) + 1) % TKEYS.length; X.setParam("an", TKEYS[i]); I.onParam("an", TKEYS[i]); X.note(TITR[TKEYS[i]].n); }
      else if (k === "bal") balance();
      else if (k === "plot") plot();
    },
    tick(dt, t) {
      const ti = TITR[an];
      if (hold && ti.kind === "t") {
        const near = V > Veq - 1.0;
        if (!near) { const dv = Math.min(2.5 * dt, Veq - 1.0 - V + 1e-6); V += dv; Vtot += dv; stream.visible = true; seg(stream, BX, 1.98, BZ, BX, 0.26 + flask.h * flask.level + 0.1, BZ); }
        else { stream.visible = false; dropT += dt; const per = dropV() > 0.1 ? 0.32 : 0.16; if (dropT >= per) { dropT = 0; V += dropV(); Vtot += dropV(); const d = dropS.find((q) => !q.on); if (d) { d.on = true; d.v = 0; d.m.visible = true; d.m.position.set(BX, 1.92, BZ); } } }
        if (Vtot >= 50 * (refills + 1)) { refills++; X.note("Бюреткийг дахин дүүргэв (50 мл) — нийт эзэлхүүнийг нэмж тооцно"); }
        burSet();
      }
      for (const d of dropS) if (d.on) { d.v += 9.8 * dt; d.m.position.y -= d.v * dt; if (d.m.position.y < 0.26 + flask.h * 0.25) { d.on = false; d.m.visible = false; flash = 0.6; } }
      if (ti.kind === "t") {
        const f = V >= Veq ? 1 : clamp((V - (Veq - 0.5)) / 0.5, 0, 1) * (flash > 0 ? 0.7 : 0.15);
        flash = Math.max(0, flash - dt);
        const want = mix(ti.c0, ti.c1, V >= Veq ? 1 : f); if (want !== colNow) { colNow = want; flask.setColor(want, an === "cl" ? 0.8 : 0.6); }
      }
      // дөлийн өнгө
      flashT = Math.max(0, flashT - dt);
      const fcol = flashT > 0 ? (Math.sin(t * 2.2) > 0 ? "#ffcc33" : "#c084fc") : "#3b82f6";
      flM.color.copy(X.col(fcol)); flame.scale.set(1, 0.9 + 0.12 * Math.sin(t * 19) + (flashT > 0 ? 0.3 : 0), 1);
      setL(lblB, ti.kind === "t" ? `V = ${nf(V, 2)} мл${phase === "done" ? " ✓" : ""}` : ti.n.split(" — ")[0]);
    },
    read() {
      const s = meas, r = res || {};
      const out = [["Бюретка V", nf(V, 2), "мл"], ["Шинжилгээ", TITR[an].n.split(" — ")[0]]];
      for (const k of ["Ca", "Mg", "Na", "K", "HCO3", "SO4", "Cl"]) if (s[k] != null) out.push([INM[k], `${nf(s[k], 1)} · ${nf(s[k] / EQW[k], 2)}`, "мг/л · мг-экв/л"]);
      if (s.pH != null) out.push(["pH / EC₂₅", `${s.pH.toFixed(2)} / ${sp(s.EC)}`, "мкСм/см"]);
      if (res) out.push(["Σкат / Σан", `${nf(r.cat, 2)} / ${nf(r.an, 2)}`, "мг-экв/л"], ["E", nf(r.E, 2), "%"], ["TDS (тооц.) / EC·0.65", `${sp(r.TDS)} / ${r.EC ? sp(r.EC * 0.65) : "—"}`, "мг/л"], ["Хатуулаг", nf(r.TH, 2), "мг-экв/л"], ["Төрөл", r.name], ["Курлов", r.kur], ["SAR", nf(r.SAR, 2)], ["Хэтрэлт", r.ex.length ? String(r.ex.length) : "байхгүй"]);
      return out;
    },
    busy: () => hold,
    snap: () => ({ meas, plotted, an, V, Vtot, phase }),
    load(s) { if (!s) return; meas = s.meas || {}; plotted = Array.isArray(s.plotted) ? s.plotted : []; V = +s.V || 0; Vtot = +s.Vtot || 0; an = TITR[s.an] ? s.an : an; phase = s.phase || "idle"; burSet(); res = have().length ? null : calcRes(); drawBoard(); drawOv(); },
  };
  bd.scr.set(""); placeRing();
  return I;
};

/* ======================= phys — Усны физик шинж: EC, нягт, булингар, зуурамтгай ======================= */
// Цэвэр усны нягт (Tanaka 2001), кг/м³; зуурамтгай (Vogel), Па·с; KCl 0.01 М-ийн EC(T), мкСм/см (0–35 °C таблицын квадрат тааруулга)
const rhoW = (t) => 999.97495 * (1 - (t - 3.983035) ** 2 * (t + 301.797) / (522528.9 * (t + 69.34881)));
const muW = (t) => 2.414e-5 * 10 ** (247.8 / (t + 273.15 - 140));
const ecKCl = (t) => 776 + 23.68 * t + 0.072 * t * t;
const PSAMP = {
  dist: { n: "Нэрмэл ус", EC: 2.1, k: 0.5, a: 0.0210, ntu: 0.1, S: 0.001, c: "#eef6ff" },
  tuul: { n: "Туулын ус", EC: 268, k: 0.65, a: 0.0195, ntu: 1.8, S: 0.175, c: "#e0f2fe" },
  deep: { n: "Гүний цэнгэг ус", EC: 560, k: 0.66, a: 0.0200, ntu: 0.4, S: 0.37, c: "#e6f6ff" },
  brack: { n: "Шорвог ус 3 г/л", EC: 4840, k: 0.62, a: 0.0204, ntu: 2.5, S: 3.0, c: "#f1f7e8" },
  saline: { n: "Давсархаг ус 15 г/л", EC: 22700, k: 0.66, a: 0.0210, ntu: 3.2, S: 15.0, c: "#f5f2e6" },
  flood: { n: "Булингартай үерийн ус", EC: 320, k: 0.68, a: 0.0196, ntu: 180, S: 0.218, c: "#c9a77a" },
};
const ntuRead = (n) => n <= 40 ? n : 40 + (n - 40) * Math.exp(-(n - 40) / 120);

GE.phys = (X) => {
  const P = () => PSAMP[X.p.sample] || PSAMP.tuul;
  const CX = -6.15, CZ = -0.3, JX = -4.2, JZ = 0.55, MX = -4.55, MZ = -1.55, VX = -1.55, VZ = -0.6, BX = 1.25, BZ = 0.2, NX = 3.45, NZ = 0.35, HX = 5.75, HZ = 0.4;
  /* ---- 3D: циркуляцын термостат + хүрэмтэй аяга ---- */
  const circ = X.device({ w: 1.7, h: 1.9, d: 1.6, color: "#e9edf3", label: "Термостат", labelY: 0.35, screen: { w: 1.1, h: 0.42, y: 1.5, bg: "#1a0d08", fg: "#fca5a5" }, knobs: [[-0.45, 0.9], [0.45, 0.9]] });
  X.add(circ.g, CX, 0, CZ, 0.25); X.tag(circ.g, "Циркуляцын термостат (2–40 °C, ±0.1 °C)");
  const jack = X.lathe([[0.001, 0], [0.62, 0], [0.66, 0.05], [0.66, 1.35], [0.7, 1.4], [0.6, 1.4], [0.56, 1.35], [0.56, 0.12], [0.001, 0.12]], X.glass()); X.add(jack, JX, 0, JZ); jack.renderOrder = 2;
  X.tag(jack, "Хүрэмтэй (давхар ханатай) аяга — термостатын ус эргэлдэнэ");
  const jw = X.cyl(0.6, 0.6, 1.22, own(X, "#93c5fd", { op: 0.28 }), { open: true }); X.add(jw, JX, 0.08, JZ);
  const ecB = X.vessel("beaker", { r: 0.46, h: 1.15, color: "#e0f2fe", op: 0.45, level: 0.62 }); X.add(ecB.g, JX, 0.12, JZ);
  X.add(X.tube([[CX + 0.7, 0.55, CZ + 0.5], [CX + 1.2, 0.2, CZ + 0.9], [JX - 0.8, 0.15, JZ], [JX - 0.66, 0.22, JZ]], 0.05, "#1f2937"));
  X.add(X.tube([[CX + 0.75, 1.1, CZ + 0.45], [CX + 1.4, 1.5, CZ + 0.95], [JX - 0.85, 1.25, JZ], [JX - 0.66, 1.25, JZ]], 0.05, "#1f2937"));
  // кондуктометр ба дүрэх үүр
  const ecm = X.device({ w: 1.9, h: 1.05, d: 1.4, color: "#eef2f7", label: "Кондуктометр", labelY: 0.22, screen: { w: 1.4, h: 0.5, y: 0.7, bg: "#0d1f18" } });
  X.add(ecm.g, MX, 0, MZ, 0.15); X.tag(ecm.g, "Кондуктометр: G (мкСм) × K_үүр (см⁻¹) = EC; температурын мэдрэгчтэй");
  const cellG = new T.Group(); X.add(cellG, JX + 0.08, 0.38, JZ); X.tag(cellG, "Дүрэх үүр: 2 платин хавтан (K ≈ 1 см⁻¹) + Pt1000 мэдрэгч");
  cellG.add(X.cyl(0.11, 0.11, 1.7, "#111827", { r: 0.4 })); const cw = X.cyl(0.13, 0.13, 0.42, own(X, "#e5e7eb", { op: 0.5 }), { open: true }); cellG.add(cw);
  [-0.045, 0.045].forEach((x) => { const pl = X.box(0.012, 0.26, 0.1, "#9ca3af", { m: 0.9, r: 0.2 }); pl.position.set(x, 0.06, 0); cellG.add(pl); });
  X.wire([JX + 0.08, 2.08, JZ], [MX + 0.7, 0.7, MZ + 0.5], "#111827", { sag: 0.9 });
  const kcl = X.bottle({ label: "KCl 0.01 М\n1413 мкСм/см", color: "#0e7490", h: 1.1, r: 0.33 }); X.add(kcl, -5.6, 0, 1.75); X.tag(kcl, "Жишиг уусмал KCl 0.01 М: 1413 мкСм/см (25 °C)");
  /* ---- 3D: Оствальдын вискозиметр шилэн баннд ---- */
  const vb = X.cyl(0.95, 0.95, 3.1, X.glass(), { open: true, seg: 40 }); X.add(vb, VX, 0, VZ); vb.renderOrder = 2;
  X.add(X.cyl(1.02, 1.02, 0.14, "#334155", { m: 0.4 }), VX, 0, VZ); X.add(new T.Mesh(new T.TorusGeometry(0.96, 0.03, 8, 40), X.mat("#475569", { m: 0.5 })), VX, 3.1, VZ).rotation.x = Math.PI / 2;
  const vbw = X.cyl(0.92, 0.92, 2.75, own(X, "#7dd3fc", { op: 0.22 }), { seg: 40 }); X.add(vbw, VX, 0.14, VZ);
  X.tag(vb, "Вискозиметрийн шилэн банн (термостатын устай)");
  const visc = new T.Group(); X.add(visc, VX, 0.35, VZ + 0.05); X.tag(visc, "Оствальдын капилляр вискозиметр: хоёр тэмдгийн хооронд урсах хугацаа t");
  const gT = own(X, "#e0f2fe", { op: 0.42, r: 0.08, side: 1 });
  visc.add(X.tube([[0.28, 3.4, 0], [0.28, 2.3, 0], [0.28, 1.25, 0], [0.24, 0.55, 0], [0.05, 0.22, 0], [-0.22, 0.3, 0], [-0.3, 0.6, 0], [-0.3, 3.4, 0]], 0.05, gT));
  const bulbU = X.sphere(0.16, gT); bulbU.scale.y = 1.5; bulbU.position.set(0.28, 2.0, 0); visc.add(bulbU);
  const bulbL = X.sphere(0.26, gT); bulbL.position.set(-0.3, 0.62, 0); visc.add(bulbL);
  [1.68, 2.32].forEach((y) => { const mk = new T.Mesh(new T.TorusGeometry(0.06, 0.008, 6, 20), basic(X, { c: "#111827" })); mk.rotation.x = Math.PI / 2; mk.position.set(0.28, y, 0); visc.add(mk); });
  const capL = X.box(0.04, 0.6, 0.04, own(X, "#2563eb", { op: 0.8 })); capL.position.set(0.28, 1.68, 0); visc.add(capL);
  const menM = X.cyl(0.05, 0.05, 0.03, own(X, "#1d4ed8", { op: 0.9 })); visc.add(menM);
  const liqL = X.sphere(0.235, own(X, "#3b82f6", { op: 0.6 })); liqL.position.set(-0.3, 0.6, 0); visc.add(liqL);
  visc.add(X.tube([[0.24, 0.55, 0], [0.05, 0.22, 0], [-0.22, 0.3, 0], [-0.3, 0.6, 0]], 0.03, own(X, "#2563eb", { op: 0.7 })));
  const vlbl = X.text("t₂₀ = 120 с", { w: 0.7, size: 40, bg: "#fef3c7" }); vlbl.position.set(0, 3.55, 0.1); visc.add(vlbl);
  const sw = X.device({ w: 0.9, h: 0.5, d: 0.25, color: "#1f2937", screen: { w: 0.72, h: 0.28, y: 0.3, bg: "#0b1a12" } }); X.add(sw.g, VX + 1.1, 0, VZ + 1.15, -0.4); X.tag(sw.g, "Секундомер (0.01 с)");
  /* ---- 3D: аналитик жин + пикнометр ---- */
  const bal = X.device({ w: 1.6, h: 0.5, d: 1.9, color: "#e9edf3", screen: { w: 1.0, h: 0.22, y: 0.28, bg: "#0b1a12" } }); X.add(bal.g, BX, 0, BZ); X.tag(bal.g, "Аналитик жин 0.1 мг (салхины хамгаалалттай)");
  const shield = X.box(1.4, 1.5, 1.3, own(X, "#e2e8f0", { op: 0.16 })); X.add(shield, BX, 0.5, BZ - 0.25); shield.renderOrder = 2;
  X.add(X.cyl(0.36, 0.36, 0.03, "#d0d6dd", { m: 0.8, r: 0.25 }), BX, 0.52, BZ - 0.25);
  const pyc = new T.Group(); X.add(pyc, BX, 0.55, BZ - 0.25); X.tag(pyc, "Пикнометр 50 мл (капилляр бөглөөтэй, 20 °C-т тохируулсан)");
  pyc.add(X.lathe([[0.001, 0], [0.26, 0], [0.3, 0.12], [0.3, 0.42], [0.18, 0.62], [0.07, 0.72], [0.07, 0.86], [0.001, 0.86]], X.glass()));
  const pycL = X.lathe([[0.001, 0.02], [0.25, 0.02], [0.28, 0.12], [0.28, 0.42], [0.16, 0.6], [0.05, 0.7], [0.001, 0.7]], own(X, "#bfdbfe", { op: 0.55 })); pyc.add(pycL);
  const stop = X.cyl(0.06, 0.08, 0.3, X.glass()); stop.position.y = 0.8; pyc.add(stop);
  const pycHome = [BX - 1.15, 0, BZ + 0.75]; pyc.position.set(...pycHome);
  /* ---- 3D: нефелометр ---- */
  const neph = X.device({ w: 1.6, h: 0.9, d: 1.5, color: "#f1f5f9", label: "Нефелометр", labelY: 0.22, screen: { w: 1.1, h: 0.34, y: 0.62, bg: "#06131f", fg: "#67e8f9" } });
  X.add(neph.g, NX, 0, NZ, -0.1); X.tag(neph.g, "Нефелометр (90° сарнилт, 860 нм), формазины жишиг 0–100 NTU");
  const vialM = own(X, "#e0f2fe", { op: 0.5 }), vial = X.cyl(0.11, 0.11, 0.5, vialM); vial.position.set(0.45, 0.9, -0.3); neph.g.add(vial);
  const vcap = X.cyl(0.12, 0.12, 0.1, "#111827"); vcap.position.set(0.45, 1.4, -0.3); neph.g.add(vcap);
  [["0.1", "#f8fafc"], ["20", "#f1f5f9"], ["100", "#e5e7eb"]].forEach(([l, cc], i) => { const v = X.cyl(0.1, 0.1, 0.45, own(X, cc, { op: 0.75 })); X.add(v, NX + 1.15, 0, NZ - 0.5 + i * 0.32); X.add(X.text(l, { w: 0.22, size: 40 }), NX + 1.15, 0.6, NZ - 0.5 + i * 0.32).rotation.y = 0.4; });
  /* ---- 3D: хуурай үлдэгдэл: халаагуур + шаазан аяга ---- */
  const hp = X.hotplate({ color: "#f8fafc" }); X.add(hp.g, HX, 0, HZ); X.tag(hp.g, "Халаагуур/усан банн — дээжийг ууршуулна, дараа нь шүүгээнд 105 (180) °C");
  const dish = X.lathe([[0.001, 0], [0.3, 0], [0.5, 0.08], [0.64, 0.24], [0.68, 0.32], [0.63, 0.33], [0.55, 0.24], [0.42, 0.12], [0.25, 0.06], [0.001, 0.06]], "#f8fafc"); X.add(dish, HX, 0.68, HZ); X.tag(dish, "Шаазан аяга (тогтмол жин хүртэл хатаасан)");
  const dLiqM = own(X, "#bae6fd", { op: 0.6 }), dLiq = new T.Mesh(new T.CylinderGeometry(0.5, 0.3, 0.14, 28), dLiqM); dLiq.position.set(HX, 0.82, HZ); X.add(dLiq, HX, 0.82, HZ);
  const salt = new T.Mesh(new T.CircleGeometry(0.34, 28), own(X, "#f5f5f4", { r: 0.95 })); salt.rotation.x = -Math.PI / 2; X.add(salt, HX, 0.755, HZ); salt.visible = false;
  const steam = []; for (let i = 0; i < 8; i++) { const sm = new T.Mesh(new T.SphereGeometry(0.12, 10, 8), own(X, "#ffffff", { op: 0.0 })); X.add(sm, HX, 1, HZ); steam.push(sm); }
  /* ---- самбар ---- */
  const bd = board(X, 5.2, 2.9, { px: 1100, y: 1.05 }); X.add(bd.g, 1.4, 0, -2.85); X.tag(bd.g, "Самбар: μ(T) ба K_T/K₂₀ — шүүрэлтийн коэффициентийн температурын засвар");
  const lblE = X.label("", [JX, 2.5, JZ], { cls: "big" });
  X.label("Кондуктометр", [MX, 1.4, MZ]); X.label("Вискозиметр", [VX, 3.45, VZ]); X.label("Пикнометр", [BX, 2.2, BZ]); X.label("Нефелометр", [NX, 1.65, NZ]); X.label("Хуурай үлдэгдэл", [HX, 1.6, HZ]);

  /* ---- төлөв ---- */
  let Ts = 20, Kcal = null, cal = null, ecPts = [], last = null, grav = null, rhoM = {}, muM = {}, ntu = null, vrun = null, evap = null, pmove = null, nM = 0, aMeas = null;
  const R = () => rng((hashS(X.p.sample) + nM * 7919 + Math.round(Ts * 10)) | 0);
  const Ktrue = () => 1.0 * (1 + (+X.p.drift || 0) / 100);
  const Kmeter = () => Kcal ?? 1.0;
  const ecTrue = (t, s = P()) => s.EC * (1 + s.a * (t - 25));
  const aSet = () => X.p.tcomp === "off" ? 0 : X.p.tcomp === "meas" ? (aMeas ?? 0.02) : 0.02;
  const rhoT = (t, s = P()) => rhoW(t) + 0.74 * s.S;
  const muT = (t, s = P()) => muW(t) * (1 + 0.0023 * s.S);
  const Kr = (t) => muW(20) * rhoW(t) / (muW(t) * rhoW(20));
  function fitAlpha() {
    const pts = ecPts.filter((p) => p.ok); const tset = new Set(pts.map((p) => Math.round(p.T)));
    if (tset.size < 2) return null; const f = X.linfit(pts.map((p) => [p.T, p.ECt])); if (!f) return null;
    const ec25 = f.a * 25 + f.b; return { a: f.a / ec25, ec25, r2: f.r2 };
  }
  function calibrate() {
    const rr_ = R(), Gs = ecKCl(Ts) / Ktrue() * (1 + 0.002 * gaussR(rr_)); Kcal = ecKCl(Ts) / Gs; cal = { T: Ts, G: Gs, K: Kcal };
    ecB.setColor("#a5f3fc", 0.45);
    X.result(`Калибровк: KCl 0.01 М, ${nf(Ts, 1)} °C-т EC<sub>std</sub> = ${sp(ecKCl(Ts))} мкСм/см (таблиц), хэмжсэн G<sub>std</sub> = ${sp(Gs, 1)} мкСм → <b>K<sub>үүр</sub> = EC<sub>std</sub>/G<sub>std</sub> = ${Kcal.toFixed(4)} см⁻¹</b> (нэрлэсэн 1.000; зөрүү ${nf((Kcal - 1) * 100, 1)} %).` + (Math.abs(Ts - 25) > 3 ? " Жишгийн EC-г 25 °C-ийн 1413-аар биш, тухайн температурын таблицаар авсан." : ""));
    X.step(0); X.sync();
  }
  function measureEC() {
    if (Math.abs(Ts - X.p.T) > 0.6) X.note(`Дээж ${nf(Ts, 1)} °C — термостатын ${X.p.T} °C-т хараахан тогтворжоогүй`, true);
    nM++; const s = P(), rr_ = R(), G = ecTrue(Ts) / Ktrue() * (1 + 0.004 * gaussR(rr_)), ECt = G * Kmeter(), a = aSet(), EC25 = ECt / (1 + a * (Ts - 25));
    last = { T: Ts, G, ECt, EC25, a, ok: Kcal != null };
    ecPts.push(last); if (ecPts.length > 40) ecPts.shift();
    ecB.setColor(s.c, 0.5);
    X.plot(0, +Ts.toFixed(2), +ECt.toPrecision(5)); X.plot(1, +Ts.toFixed(2), +EC25.toPrecision(5));
    const f = fitAlpha(); if (f) { aMeas = f.a; X.step(1); }
    const err = (EC25 / s.EC - 1) * 100;
    X.result(`G = ${sp(G, 1)} мкСм, K<sub>үүр</sub> = ${Kmeter().toFixed(4)} → EC<sub>${nf(Ts, 0)}</sub> = <b>${sp(ECt, 1)} мкСм/см</b>; ` + (a ? `EC₂₅ = EC<sub>t</sub>/(1 + ${a.toFixed(4)}·(${nf(Ts, 1)} − 25)) = <b>${sp(EC25, 1)} мкСм/см</b>` : `<b>температурын засваргүй</b> (EC₂₅ гэж бичвэл ${nf(err, 0)} % алдаа)`) +
      (Kcal == null ? " ⚠️ Үүрийг калибровк хийгээгүй — нэрлэсэн K = 1.000 ашиглав." : "") + (f ? ` Хэмжсэн α = ${(f.a * 100).toFixed(2)} %/°C (R² = ${f.r2.toFixed(3)}).` : " α-г олохын тулд өөр температурт дахин хэмжинэ."));
    X.sync();
  }
  function weighPyc() {
    if (pmove) return; nM++; const rr_ = R(), m1 = 31.2468 + 0.0001 * gaussR(rr_), Vp = 50.012, m2 = m1 + rhoT(Ts) / 1000 * Vp + 0.0001 * gaussR(rr_);
    pmove = { t: 0, m1, m2, Vp, rho: (m2 - m1) / Vp * 1000, T: Ts };
  }
  function evaporate() {
    if (evap) return; nM++; const s = P(), rr_ = R(), V = s.S > 5 ? 25 : 100, m1 = 48.2316 + 0.0001 * gaussR(rr_), res_ = s.EC * s.k * V / 1e6 * (1 + 0.01 * gaussR(rr_)), m2 = m1 + res_ + 0.0001 * gaussR(rr_);
    evap = { t: 0, V, m1, m2 }; salt.visible = false; dLiq.visible = true; X.note(`${V} мл дээжийг ууршуулж байна…`);
  }
  function runVisc() {
    if (vrun) return; nM++; const rr_ = R(), t0 = 120.0, tt = t0 * (muT(Ts) / rhoT(Ts)) / (muW(20) / rhoW(20)) + 0.2 * gaussR(rr_);
    vrun = { t: 0, tf: tt, T: Ts };
  }
  function readNTU() {
    nM++; const s = P(), rr_ = R(), d = +X.p.dil || 1, raw = ntuRead(s.ntu / d) * (1 + 0.02 * gaussR(rr_)), val = raw * d;
    ntu = { raw, val, d, T: s.ntu }; vialM.color.copy(X.col(mix("#e0f2fe", "#b08860", clamp(s.ntu / d / 80, 0, 1)))); vialM.opacity = clamp(0.45 + s.ntu / d / 120, 0.45, 0.95);
    setS(neph.scr, [`${nf(raw, raw < 10 ? 2 : 1)} NTU`, d > 1 ? `×${d} = ${nf(val, 0)}` : "шингэлээгүй"]);
    X.result(`Нефелометр: ${nf(raw, 2)} NTU${d > 1 ? ` × шингэлэлт ${d} = <b>${nf(val, 1)} NTU</b>` : ` → <b>${nf(val, 1)} NTU</b>`}. ` + (s.ntu / d > 40 ? "⚠️ 40 NTU-ээс дээш сарнилт шугаман бус (олон дахин сарнилт, гэрлийн сулрал) — дээжийг 1:5 шингэлж дахин хэмжинэ." : "") + (val > 5 ? " MNS 0900: ≤ 5 NTU (1.5 мг/л) — <b>хэтэрсэн</b>, бүлэгнүүлэх/шүүх шаардлагатай." : " MNS 0900: ≤ 5 NTU (1.5 мг/л) хангана."));
    X.step(4); X.sync();
  }
  function record() {
    const T0 = Math.round(Ts), r_ = rhoM[T0], m_ = muM[T0], e = last && Math.abs(last.T - Ts) < 0.6 ? last : null;
    X.row([+Ts.toFixed(1), e ? +e.ECt.toFixed(1) : "—", e ? +e.EC25.toFixed(1) : "—", r_ ? +r_.toFixed(2) : "—", m_ ? +(m_ * 1000).toFixed(3) : "—", m_ ? +(muW(20) * (r_ || rhoT(Ts)) / (m_ * rhoW(20))).toFixed(3) : "—"]);
    drawBoard();
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      txt(c, "Зуурамтгай μ(T) ба K_T/K₂₀", 24, 30, { f: F(30, 800) });
      const cur = []; for (let t = 0; t <= 40; t += 1) cur.push([t, muW(t) * 1000]);
      const pts = Object.entries(muM).map(([t, m]) => [+t, m * 1000]);
      gplot(c, 6, 56, 530, H - 62, [{ pts: cur, c: "#2563eb", w: 3 }, { pts, c: "#e11d48", dots: 8, line: false }], { xr: [0, 40], yr: [0.6, 1.9], xl: "T, °C", yl: "μ, мПа·с", fs: 22, lines: [{ x: 20, n: "20 °C", c: "#64748b" }] });
      const kc = []; for (let t = 0; t <= 40; t += 1) kc.push([t, Kr(t)]);
      const kp = Object.entries(muM).map(([t, m]) => [+t, muW(20) * (rhoM[t] || rhoW(+t)) / (m * rhoW(20))]);
      gplot(c, 556, 56, 530, H - 62, [{ pts: kc, c: "#16a34a", w: 3 }, { pts: kp, c: "#e11d48", dots: 8, line: false }], { xr: [0, 40], yr: [0.5, 1.5], xl: "T, °C", yl: "K_T / K₂₀", fs: 22,
        over: (sx, sy) => { [[5, 0.66], [10, 0.77]].forEach(([t]) => { const v = Kr(t); c.fillStyle = "#0f172a"; c.beginPath(); c.arc(sx(t), sy(v), 5, 0, TAU); c.fill(); txt(c, `${t} °C: ${v.toFixed(2)}`, sx(t) + 10, sy(v) + 16, { f: F(20, 700), halo: "#fff" }); }); } });
      if (grav) txt(c, `k = TDS/EC₂₅ = ${nf(grav.k, 2)}`, 600, 34, { f: F(24, 800), c: "#7c3aed" });
    });
  }
  const I = {
    title: "Усны физик шинж чанар: цахилгаан дамжуулах чанар ба эрдэсжилт, нягт, булингар, зуурамтгай чанарын температурын хамаарал",
    goal: "Кондуктометрийн <b>үүрний тогтмолыг</b> KCl жишиг уусмалаар тохируулж, дээжийн EC-г 25 °C-д шилжүүлэн <b>TDS = k·EC</b> хамаарлыг хуурай үлдэгдлээр шалгах; пикнометрээр нягтыг температур, эрдэсжилтээс хамааруулан хэмжих; нефелометрээр булингарыг (NTU) тодорхойлох; усны зуурамтгай чанарын температурын хамаарлаас <b>шүүрэлтийн коэффициент хүйтэн усанд хэрхэн буурах</b>-ыг тооцоолох.",
    kit: ["Кондуктометр (үүр K ≈ 1 см⁻¹, температурын мэдрэгч), 0.01 М KCl (1413 мкСм/см)", "Пикнометр 50 мл, аналитик жин, термостат банн", "Нефелометр, формазины жишиг 0–100 NTU", "Оствальдын капилляр вискозиметр, секундомер", "Шаазан аяга, хатаах шүүгээ 105/180 °C"],
    theory: "<p><b>Цахилгаан дамжуулах чанар:</b> EC = G·K<sub>үүр</sub>; үүрний тогтмол K<sub>үүр</sub> = EC<sub>std</sub>/G<sub>std</sub> (KCl 0.01 М: 25 °C-т 1413, 20 °C-т 1278, 10 °C-т 1020, 5 °C-т 896 мкСм/см). Ионы хөдөлгөөнт чанар температуртай өсдөг тул <b>EC₂₅ = EC<sub>t</sub>/(1 + α·(t − 25))</b>, α ≈ 0.0191–0.021 /°C (байгалийн усанд ≈ 0.02). 5 °C-т засваргүй уншилт ≈ 40 % бага гарна.</p>" +
      "<p><b>Эрдэсжилт:</b> TDS (мг/л) = k·EC₂₅ (мкСм/см), k 0.55 (хлоридын ус)–0.75 (сульфатын ус); хуурай үлдэгдэл = (m₂ − m₁)/V.</p>" +
      "<p><b>Нягт:</b> ρ = (m<sub>пик+ус</sub> − m<sub>пик</sub>)/V<sub>пик</sub>; цэвэр ус ρ<sub>w</sub>(T): 999.97 (4 °C), 999.70 (10), 998.21 (20), 997.05 (25) кг/м³; эрдэсжилт г/л тутамд ≈ 0.7–0.75 кг/м³ нэмнэ.</p>" +
      "<p><b>Зуурамтгай:</b> μ(T) = 2.414·10⁻⁵·10<sup>247.8/(T − 140)</sup> Па·с (T, K): 1.519 (5 °C), 1.307 (10), 1.002 (20) мПа·с. Оствальд: μ₁/μ₂ = ρ₁·t₁/(ρ₂·t₂).</p>" +
      "<p><b>Шүүрэлтийн коэффициент</b> K = k·ρ·g/μ (k — нэвчимтгий чанар, м²) → <b>K<sub>T</sub>/K₂₀ = μ₂₀·ρ<sub>T</sub>/(μ<sub>T</sub>·ρ₂₀)</b>: 5 °C-т 0.66, 10 °C-т 0.77. <b>Булингар:</b> 90°-ын сарнисан гэрэл ∝ NTU (~40 NTU хүртэл шугаман, дээш нь шингэлнэ). MNS 0900: булингар ≤ 5 NTU (1.5 мг/л).</p>",
    safety: "Шилэн пикнометр, вискозиметр хэврэг; халуун аяга, шүүгээнд хавчуур ашиглах; формазин хортой — бэлэн жишиг уусмал хэрэглэх.",
    steps: ["Кондуктометрийг KCl жишгээр тохируулж үүрний тогтмолыг олно", "Дээжийн EC-г 3 температурт хэмжиж α, EC₂₅-г тодорхойлно", "Хуурай үлдэгдлийг жигнэж k = TDS/EC-г тооцоолно", "Пикнометрээр нягтыг хэмжинэ", "Нефелометрээр булингарыг тодорхойлно", "Вискозиметрээр урсах хугацааг 5–25 °C-т хэмжиж K-ийн температурын засварыг тооцоолно"],
    params: [
      { k: "sample", n: "Дээж", opts: Object.entries(PSAMP).map(([k, v]) => [k, v.n]), v: "tuul" },
      { k: "T", n: "Баннын температур", u: "°C", min: 2, max: 40, step: 1, v: 20 },
      { k: "drift", n: "Үүрний тогтмолын шилжилт", u: "%", min: -10, max: 10, step: 0.5, v: 4 },
      { k: "tcomp", n: "Температурын засвар", opts: [["off", "Унтраалттай"], ["2", "2 %/°C"], ["meas", "Хэмжсэн α"]], v: "2" },
      { k: "dil", n: "Булингарын шингэлэлт", opts: [["1", "1:1"], ["5", "1:5"]], v: "1" },
    ],
    actions: [{ k: "cal", n: "Калибровк (KCl)", icon: "play" }, { k: "ec", n: "EC хэмжих", pri: true, icon: "play" }, { k: "pyc", n: "Пикнометр жигнэх", icon: "play" }, { k: "evap", n: "Ууршуулж үлдэгдэл жигнэх", icon: "fire" }, { k: "visc", n: "Вискозиметр (секундомер)", icon: "play" }, { k: "ntu", n: "NTU уншуулах", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "play" }],
    chart: { x: "T, °C", y: "EC, мкСм/см", type: "both", series: [{ n: "EC_t (засваргүй)", c: "#e11d48" }, { n: "EC₂₅ (засвартай)", c: "#2563eb" }], xr: [0, 40] },
    cols: ["T, °C", "EC, мкСм/см", "EC₂₅", "ρ, кг/м³", "μ, мПа·с", "K_T/K₂₀"],
    view: { pos: [0.0, 7.6, 14.6], target: [0.0, 1.5, -0.4] },
    reset() {
      Ts = X.p.T; Kcal = null; cal = null; ecPts = []; last = null; grav = null; rhoM = {}; muM = {}; ntu = null; vrun = null; evap = null; pmove = null; aMeas = null; nM = 0;
      X.plotClear(); X.result(null); salt.visible = false; dLiq.visible = true; dLiqM.color.copy(X.col(P().c)); ecB.setColor(P().c, 0.5); pyc.position.set(...pycHome);
      setS(ecm.scr, ["— мкСм/см", "K = 1.000"]); setS(neph.scr, ["— NTU", ""]); setS(bal.scr, "0.0000 г"); setS(sw.scr, "00:00.00"); drawBoard();
    },
    onParam(k) {
      if (k === "sample") { ecPts = []; last = null; grav = null; rhoM = {}; muM = {}; ntu = null; aMeas = null; X.plotClear(); X.clearRows(); X.result(null); dLiqM.color.copy(X.col(P().c)); ecB.setColor(P().c, 0.5); drawBoard(); X.note(P().n); }
      if (k === "drift") { Kcal = null; X.note("Үүрний тогтмол өөрчлөгдлөө — дахин калибровк хийнэ", true); }
      if (k === "tcomp" && last) { const a = aSet(); last.EC25 = last.ECt / (1 + a * (last.T - 25)); }
    },
    onAction(k) {
      if (k === "cal") calibrate(); else if (k === "ec") measureEC(); else if (k === "pyc") weighPyc(); else if (k === "evap") evaporate();
      else if (k === "visc") runVisc(); else if (k === "ntu") readNTU(); else if (k === "rec") record();
    },
    tick(dt, t) {
      Ts += (X.p.T - Ts) * (1 - Math.exp(-dt / 6)); // дулааны тэнцвэржилт (≈30 с → хурдасгасан)
      setS(circ.scr, [`SET ${(+X.p.T).toFixed(1)}`, `${Ts.toFixed(1)} °C`]);
      jw.material.color.copy(X.col(mix("#60a5fa", "#fca5a5", clamp((Ts - 2) / 38, 0, 1)))); vbw.material.color.copy(jw.material.color);
      const G = ecTrue(Ts) / Ktrue(), ECt = G * Kmeter(), a = aSet();
      setS(ecm.scr, [`${sp(ECt, ECt < 100 ? 1 : 0)} мкСм/см`, a ? `EC₂₅ ${sp(ECt / (1 + a * (Ts - 25)), 0)}  ${Ts.toFixed(1)}°C` : `засваргүй ${Ts.toFixed(1)}°C`]);
      setL(lblE, `T = ${Ts.toFixed(1)} °C`);
      // пикнометр: тавиур → жин → бөглөх → жин
      if (pmove) {
        pmove.t += dt; const u = pmove.t, pan = [BX, 0.55, BZ - 0.25];
        const mv = (a_, b_, f, h) => pyc.position.set(lerp(a_[0], b_[0], f), lerp(a_[1], b_[1], f) + Math.sin(f * Math.PI) * h, lerp(a_[2], b_[2], f));
        if (u < 0.8) { pycL.visible = false; mv(pycHome, pan, ease(u / 0.8), 0.9); setS(bal.scr, "0.0000 г"); }
        else if (u < 1.6) { pyc.position.set(...pan); setS(bal.scr, pmove.m1.toFixed(4) + " г"); }
        else if (u < 2.4) { mv(pan, pycHome, ease((u - 1.6) / 0.8), 0.9); setS(bal.scr, "0.0000 г"); }
        else if (u < 3.0) { pycL.visible = true; }
        else if (u < 3.8) mv(pycHome, pan, ease((u - 3.0) / 0.8), 0.9);
        else { pyc.position.set(...pan); setS(bal.scr, pmove.m2.toFixed(4) + " г");
          if (u > 4.4) { const p_ = pmove; pmove = null; rhoM[Math.round(p_.T)] = p_.rho; X.step(3);
            X.result(`Пикнометр: m₁ = ${p_.m1.toFixed(4)} г, m₂ = ${p_.m2.toFixed(4)} г, V = ${p_.Vp.toFixed(3)} мл → <b>ρ = ${p_.rho.toFixed(2)} кг/м³</b> (${nf(p_.T, 1)} °C; цэвэр ус ${rhoW(p_.T).toFixed(2)} → эрдэсжилтийн нэмэгдэл ${nf(p_.rho - rhoW(p_.T), 2)} кг/м³ ≈ ${nf((p_.rho - rhoW(p_.T)) / 0.74, 2)} г/л).`); drawBoard(); X.sync(); } }
      }
      // ууршуулалт
      if (evap) {
        evap.t += dt; const u = evap.t; hp.set(u < 4 ? 1 : Math.max(0, 1 - (u - 4))); const f = clamp(u / 4, 0, 1);
        dLiq.scale.set(1 - f * 0.4, Math.max(0.02, 1 - f), 1 - f * 0.4); dLiq.position.y = 0.76 + 0.07 * (1 - f); if (f >= 1) { dLiq.visible = false; salt.visible = true; }
        steam.forEach((sm, i) => { const ph_ = (t * 0.6 + i / 8) % 1; sm.position.set(HX + Math.sin(i * 2.3) * 0.2, 0.95 + ph_ * 1.4, HZ + Math.cos(i * 1.7) * 0.2); sm.scale.setScalar(0.6 + ph_ * 1.4); sm.material.opacity = u < 4 ? 0.25 * (1 - ph_) : 0; });
        if (u > 5.2) { const e = evap; evap = null; const tds = (e.m2 - e.m1) / e.V * 1e6, ec25 = last ? last.EC25 : null;
          grav = { tds, k: ec25 ? tds / ec25 : null }; X.step(2);
          X.result(`Хуурай үлдэгдэл (105 °C): m₁ = ${e.m1.toFixed(4)} г, m₂ = ${e.m2.toFixed(4)} г, V = ${e.V} мл → <b>TDS = ${sp(tds, 1)} мг/л</b>` + (ec25 ? `; k = TDS/EC₂₅ = <b>${nf(grav.k, 3)}</b> ${grav.k < 0.5 || grav.k > 0.8 ? "⚠️ 0.55–0.75 мужаас гадуур — EC-ийн температурын засвар, калибровкоо шалгана" : "(0.55–0.75 мужид)"}` : " — k-г олохын тулд EC₂₅ хэмжинэ") + ".");
          drawBoard(); X.sync(); }
      }
      // вискозиметр
      if (vrun) {
        vrun.t += dt; const sim = vrun.t * 12, f = clamp(sim / vrun.tf, 0, 1);
        menM.position.set(0.28, lerp(2.32, 1.68, f), 0); capL.scale.y = 1; capL.position.y = 1.68; capL.scale.set(1, clamp(1 - f * 0.9, 0.1, 1), 1);
        setS(sw.scr, `${String(Math.floor(Math.min(sim, vrun.tf) / 60)).padStart(2, "0")}:${(Math.min(sim, vrun.tf) % 60).toFixed(2).padStart(5, "0")}`);
        if (f >= 1 && vrun.t * 12 > vrun.tf + 6) { const v = vrun; vrun = null; const rho_ = rhoM[Math.round(v.T)] ?? rhoT(v.T), mu = muW(20) * rho_ * v.tf / (rhoW(20) * 120.0);
          muM[Math.round(v.T)] = mu; const kr = muW(20) * rho_ / (mu * rhoW(20)); X.step(5);
          X.result(`Оствальд: t = <b>${v.tf.toFixed(2)} с</b> (20 °C-т ус 120.00 с) → μ = μ₂₀·ρ·t/(ρ₂₀·t₂₀) = <b>${(mu * 1000).toFixed(3)} мПа·с</b> (${nf(v.T, 1)} °C); <b>K<sub>T</sub>/K₂₀ = ${kr.toFixed(3)}</b> — ${kr < 1 ? `хүйтэн усанд уст давхарга ${nf((1 - kr) * 100, 0)} % бага ус нэвтрүүлнэ` : "дулаан усанд K өснө"}.` + (rhoM[Math.round(v.T)] == null ? " (ρ-г таблицаас авав — пикнометрээр хэмжвэл илүү нарийн)" : ""));
          drawBoard(); X.sync(); }
      } else menM.position.set(0.28, 2.32, 0);
    },
    read() {
      const G = ecTrue(Ts) / Ktrue(), ECt = G * Kmeter(), a = aSet(), r_ = rhoM[Math.round(Ts)], m_ = muM[Math.round(Ts)];
      return [["Дээжийн T", Ts.toFixed(1), "°C"], ["G (дамжуулалт)", sp(G, 1), "мкСм"], ["K_үүр", Kmeter().toFixed(4), "см⁻¹"], ["EC_t", sp(ECt, 1), "мкСм/см"], ["EC₂₅", a ? sp(ECt / (1 + a * (Ts - 25)), 1) : "—", "мкСм/см"], ["α", aMeas ? (aMeas * 100).toFixed(2) : a ? (a * 100).toFixed(1) : "0", "%/°C"],
        ["TDS (жинг./k·EC)", grav ? `${sp(grav.tds, 0)} / ${last ? sp(0.65 * last.EC25, 0) : "—"}` : "—", "мг/л"], ["k = TDS/EC", grav?.k ? grav.k.toFixed(3) : "—"], ["ρ", r_ ? r_.toFixed(2) : "—", "кг/м³"], ["Булингар", ntu ? nf(ntu.val, 1) : "—", "NTU"],
        ["Урсах хугацаа", vrun ? (vrun.t * 12).toFixed(1) : "—", "с"], ["μ", m_ ? (m_ * 1000).toFixed(3) : "—", "мПа·с"], ["K_T/K₂₀", m_ ? (muW(20) * (r_ || rhoT(Ts)) / (m_ * rhoW(20))).toFixed(3) : Kr(Ts).toFixed(3)]];
    },
    busy: () => !!(pmove || evap || vrun),
    snap: () => ({ Kcal, ecPts, rhoM, muM, grav, ntu, aMeas }),
    load(s) { if (!s) return; Kcal = s.Kcal ?? null; ecPts = Array.isArray(s.ecPts) ? s.ecPts : []; last = ecPts[ecPts.length - 1] || null; rhoM = s.rhoM || {}; muM = s.muM || {}; grav = s.grav || null; ntu = s.ntu || null; aMeas = s.aMeas ?? null; drawBoard(); },
  };
  bd.scr.set("");
  return I;
};

/* ======================= wmap — Усны түвшний зураг, урсгалын тор ======================= */
// Утгын тор (value noise) — [0,1]
function vnoise(R, gx, gy) {
  const W = gx + 2, a = new Float32Array(W * (gy + 2)); for (let k = 0; k < a.length; k++) a[k] = R();
  return (x, y) => { x = clamp(x, 0, gx); y = clamp(y, 0, gy); const i = Math.min(gx, x | 0), j = Math.min(gy, y | 0), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return lerp(lerp(a[j * W + i], a[j * W + i + 1], sx), lerp(a[(j + 1) * W + i], a[(j + 1) * W + i + 1], sx), sy); };
}
const MAPW = 1000, MAPH = 700;
const WSITE = {
  gain: { n: "Голын хөндий (гол тэжээгддэг)", river: true, s: 1, g: 0.004, iv: 0.002, H0: 1312, dz: 1.3, sl: 0.011, well: [520, 500], Q0: 0, seed: 101 },
  lose: { n: "Гол алддаг (УБ-ын Туулын хөндий, өвөл)", river: true, s: -1, g: 0.0025, iv: 0.002, H0: 1312, dz: 1.6, sl: 0.012, well: [430, 520], Q0: 0, seed: 202 },
  pump: { n: "Шавхалтын хонхортой талбай", river: true, s: 1, g: 0.004, iv: 0.002, H0: 1312, dz: 1.3, sl: 0.011, well: [520, 470], Q0: 3000, seed: 303 },
  mine: { n: "Уурхайн ус шавхалт", river: false, i: 0.004, az: 110, H0: 1186, dz: 9, sl: 0.006, well: [640, 330], Q0: 4000, R: 1400, seed: 404 },
};
const SRC = [["a", "Малын хашаа (хойд хэсэг)", [180, 610]], ["b", "Шатахуун түгээх станц (баруун)", [120, 250]], ["c", "Хог хаягдлын цэг (зүүн өмнөд)", [860, 110]]];

GE.wmap = (X) => {
  const site = () => WSITE[X.p.site] || WSITE.gain;
  const sc = 0.009, MX0 = -6.55, MZ0 = 3.05, Y0 = 0.05;
  let Eb = 1290, VS = 0.12;
  const SX = (x) => MX0 + x * sc, SZ = (y) => MZ0 - y * sc, SY = (e) => Y0 + (e - Eb) * VS;
  /* ---- талбайн аналитик загвар ---- */
  let topo = null;
  const yr = (x) => 330 + 40 * Math.sin(x / 250);
  const hr = (x) => site().H0 - site().iv * x;
  function base(x, y) {
    const s = site();
    if (s.river) return hr(x) + s.s * s.g * Math.sqrt((y - yr(x)) ** 2 + 4);
    const a = s.az * D2R; return s.H0 - s.i * ((x - 500) * Math.sin(a) + (y - 350) * Math.cos(a));
  }
  const Tr = () => (+X.p.K || 40) * (+X.p.b || 25);
  function sPump(x, y) {
    const Q = +X.p.Q || 0; if (Q <= 0) return 0; const s = site(), [xw, yw] = s.well, r = Math.max(0.15, Math.hypot(x - xw, y - yw)), A = Q / (TAU * Tr());
    if (s.river) { const yi = 2 * yr(xw) - yw, ri = Math.hypot(x - xw, y - yi); const sameSide = Math.sign(y - yr(x)) === Math.sign(yw - yr(xw)); return sameSide ? A * Math.log(ri / r) : 0; }
    return r < s.R ? A * Math.log(s.R / r) : 0;
  }
  const head = (x, y) => base(x, y) - sPump(x, y);
  const ground = (x, y) => { const s = site(); const tn = topo ? (topo(x / 100, y / 70) - 0.5) * 1.0 : 0;
    if (s.river) { const d = Math.abs(y - yr(x)); return hr(x) + s.dz + s.sl * Math.pow(d, 1.05) + tn * (d > 40 ? 1 : d / 40); }
    return base(x, y) + s.dz + s.sl * (x * 0.6 + (700 - y) * 0.4) * 0.6 + tn * 2; };
  const grad = (x, y) => { const e = 1; return [(head(x + e, y) - head(x - e, y)) / (2 * e), (head(x, y + e) - head(x, y - e)) / (2 * e)]; };
  /* ---- 3D: блок, гадарга, усны түвшин ---- */
  const NXG = 41, NYG = 29, DXG = MAPW / (NXG - 1), DYG = MAPH / (NYG - 1);
  const [mcv, mc] = canvas(1024, 717), mtex = ctex(mcv);
  const gm = own(X, "#ffffff", { op: 0.82, map: mtex, side: 1, r: 0.9, dw: true });
  const GND = gridMesh(NXG, NYG, SX(0), SZ(MAPH), DXG * sc, DYG * sc, gm);
  X.add(GND.mesh); X.tag(GND.mesh, "Газрын гадарга (зураг: гидроизогипс, цооног) — хагас тунгалаг");
  for (let k = 0; k < GND.n; k++) GND.col[k * 3] = GND.col[k * 3 + 1] = GND.col[k * 3 + 2] = 1;
  const wtm = own(X, "#38bdf8", { op: 0.55, side: 1, r: 0.25, vc: true });
  const WT = gridMesh(NXG, NYG, SX(0), SZ(MAPH), DXG * sc, DYG * sc, wtm); WT.mesh.renderOrder = 1;
  X.add(WT.mesh); X.tag(WT.mesh, "Усны чөлөөт гадарга (жинхэнэ, далд талбар) — өнгө: h");
  const WL = lut(X, [[0, "#1e40af"], [0.5, "#38bdf8"], [1, "#a5f3fc"]]);
  const stcv = strataCanvas([{ t: 1, c: "#7c6a4f", k: "soil" }, { t: 3, c: "#cbb38a", k: "sand" }, { t: 5, c: "#a8a29e", k: "gravel" }, { t: 2, c: "#6b7280", k: "clay" }], 512, 256, 31);
  const skM = own(X, "#ffffff", { map: ctex(stcv), op: 0.62, side: 1, r: 0.95 });
  let skirt = null;
  function buildSkirt() {
    if (skirt) { skirt.geometry.dispose(); X.g.remove(skirt); }
    const ring = []; for (let i = 0; i < NXG; i++) ring.push([i * DXG, 0]); for (let j = 1; j < NYG; j++) ring.push([MAPW, j * DYG]); for (let i = NXG - 2; i >= 0; i--) ring.push([i * DXG, MAPH]); for (let j = NYG - 2; j >= 0; j--) ring.push([0, j * DYG]);
    const n = ring.length, pos = new Float32Array(n * 2 * 3), uv = new Float32Array(n * 4), idx = []; let L_ = 0;
    ring.forEach(([x, y], k) => { const top = SY(ground(x, y)); pos.set([SX(x), top, SZ(y), SX(x), Y0, SZ(y)], k * 6); if (k) L_ += Math.hypot(x - ring[k - 1][0], y - ring[k - 1][1]); uv.set([L_ / 700, 1, L_ / 700, 0], k * 4); if (k) { const a = (k - 1) * 2, b = k * 2; idx.push(a, a + 1, b, b, a + 1, b + 1); } });
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("uv", new T.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    skM.map.wrapS = T.RepeatWrapping; skM.map.needsUpdate = true;
    skirt = new T.Mesh(geo, skM); skirt.renderOrder = 0; X.g.add(skirt); X.tag(skirt, "Уст давхаргын зүсэлт: хөрс, элс, хайрга, шавар (суурь)");
  }
  const base3 = X.add(X.box(MAPW * sc + 0.1, 0.05, MAPH * sc + 0.1, "#475569", { r: 0.6 }), SX(MAPW / 2), 0, SZ(MAPH / 2));
  void base3;
  // гол (туузан хавтгай)
  const RIVN = 60, rvPos = new Float32Array(RIVN * 2 * 3), rvGeo = new T.BufferGeometry(); rvGeo.setAttribute("position", new T.BufferAttribute(rvPos, 3));
  const ri = []; for (let i = 0; i < RIVN - 1; i++) { const a = i * 2; ri.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } rvGeo.setIndex(ri);
  const river = new T.Mesh(rvGeo, own(X, "#2563eb", { op: 0.85, r: 0.15, side: 1, e: "#1d4ed8", ei: 0.25, dw: true })); river.renderOrder = 3; X.add(river);
  X.tag(river, "Гол (гидравлик холбоотой — тогтмол түвшний хил)");
  // цооногууд
  const casM = X.mat("#e5e7eb", { m: 0.4, r: 0.4 }), casSel = X.mat("#f59e0b", { m: 0.3, r: 0.4 }), capM = X.mat("#1f2937");
  const WELLS = [];
  for (let i = 0; i < 14; i++) { const g = new T.Group(), cs = rod(X, 0.035, casM); g.add(cs); const cp = X.cyl(0.045, 0.045, 0.03, capM); g.add(cp); X.add(g); g.visible = false;
    const lb = X.label("W" + (i + 1), [0, -50, 0]); WELLS.push({ g, cs, cp, lb, i }); X.tag(cs, "Ажиглалтын цооног W" + (i + 1), () => { selW = i; dip(i); }); }
  const pwG = new T.Group(); X.add(pwG); const pwC = rod(X, 0.06, "#dc2626", { m: 0.4 }); pwG.add(pwC); const pump = X.rbox(0.22, 0.16, 0.16, 0.03, "#1d4ed8"); pwG.add(pump); X.tag(pwC, "Шавхах худаг (Q)");
  const pwL = X.label("Q", [0, -50, 0]);
  // гидрогеологич ба ороомог
  const man = person(X, { h: 0.62 }); X.add(man.g); man.armR.rotation.x = -0.9;
  const rl = reel(X, { r: 0.07 }); man.g.add(rl.g); rl.g.position.set(0.16, 0.22, 0.12); rl.g.scale.setScalar(0.8);
  const tape = rod(X, 0.006, "#facc15"); X.add(tape); tape.visible = false;
  const probe = X.cyl(0.014, 0.014, 0.06, "#9ca3af", { m: 0.8 }); X.add(probe); probe.visible = false;
  X.tag(man.g, "Гидрогеологич — цахилгаан түвшин хэмжигч (дуут дохиотой тууз 100 м)");
  // бохирдлын эх үүсвэр, бөөм
  const srcM = X.add(X.cyl(0.08, 0.1, 0.12, "#7c2d12", { r: 0.8 })); X.tag(srcM, "Бохирдлын эх үүсвэр");
  const trc = X.sphere(0.05, own(X, "#e11d48", { e: "#e11d48", ei: 0.7 }), { seg: 12 }); X.add(trc); trc.visible = false;
  const path3 = lineBuf(X, 1200, "#e11d48", { strip: true }); X.g.add(path3.ln);
  const NP = 140, pim = new T.InstancedMesh(new T.SphereGeometry(0.025, 6, 5), own(X, "#f8fafc", { e: "#ffffff", ei: 0.6 }), NP); pim.renderOrder = 5; X.g.add(pim); pim.visible = false;
  const PP = Array.from({ length: NP }, () => ({ x: 0, y: 0, age: 0 }));
  // самбар: гидроизогипсийн зураг
  const bd = board(X, 3.9, 2.73, { px: 1024, y: 1.0 }); X.add(bd.g, 5.55, 0, -1.25, -0.42); X.tag(bd.g, "Самбар: гидроизогипсийн зураг (интерполяц), гурван цооногийн байгуулалт");
  const lblD = X.label("", [0, 0, 0], { cls: "big" });
  const nArrow = X.add(arrowX(X, 0.5, "#0f172a", 0.025), SX(MAPW) + 0.25, 0.1, SZ(MAPH) + 0.6); nArrow.rotation.y = Math.PI / 2; X.add(X.text("Х", { w: 0.25, size: 50 }), SX(MAPW) + 0.25, 0.25, SZ(MAPH) + 0.05).rotation.x = -0.6;

  /* ---- төлөв ---- */
  let cand = [], dips = {}, selW = 0, heads = null, grid = null, tri = null, triK = -1, trace = null, dipA = null, recorded = new Set(), trAnim = null;
  const nW = () => +X.p.wells || 9;
  function genWells() {
    const s = site(), R = rng(s.seed), pts = [];
    for (let tries = 0; pts.length < 14 && tries < 4000; tries++) {
      const x = 70 + R() * 860, y = 70 + R() * 560, md = tries < 2500 ? 150 : 95;
      if (s.river && Math.abs(y - yr(x)) < 45) continue; if (Math.hypot(x - s.well[0], y - s.well[1]) < 70) continue;
      if (pts.every((p) => Math.hypot(p[0] - x, p[1] - y) > md)) pts.push([x, y]);
    }
    cand = pts.map(([x, y], i) => ({ i, x, y, zc: 0, zcRec: 0, stick: 0.45 + R() * 0.3 }));
  }
  function collars() { const s = site(); cand.forEach((w) => { w.zc = ground(w.x, w.y) + w.stick; w.zcRec = w.zc + (X.p.qc && w.i === 2 ? 1.5 : 0); }); void s; }
  function buildField() {
    const s = site(); topo = vnoise(rng(s.seed + 7), 10, 10);
    let gmin = Infinity, hmin = Infinity; for (let j = 0; j < NYG; j++) for (let i = 0; i < NXG; i++) { const x = i * DXG, y = j * DYG; gmin = Math.min(gmin, ground(x, y)); hmin = Math.min(hmin, head(x, y)); }
    Eb = Math.min(gmin, hmin) - (s.river ? 14 : 22); VS = s.river ? 0.12 : 0.075;
    for (let j = 0; j < NYG; j++) for (let i = 0; i < NXG; i++) { const k = j * NXG + i, x = i * DXG, y = MAPH - j * DYG; GND.pos[k * 3 + 1] = SY(ground(x, y)); }
    GND.done(); buildSkirt(); updWT(); collars(); placeWells();
    if (s.river) { for (let i = 0; i < RIVN; i++) { const x = i / (RIVN - 1) * MAPW, y = yr(x), dx = 1, dy = (yr(x + 1) - yr(x - 1)) / 2, L_ = Math.hypot(dx, dy), nx = -dy / L_ * 14, ny = dx / L_ * 14, e = SY(hr(x)) + 0.012;
      rvPos.set([SX(x + nx), e, SZ(y + ny), SX(x - nx), e, SZ(y - ny)], i * 6); } rvGeo.attributes.position.needsUpdate = true; rvGeo.computeVertexNormals(); rvGeo.computeBoundingSphere(); river.visible = true; }
    else river.visible = false;
    const src = srcXY(); srcM.position.set(SX(src[0]), SY(ground(src[0], src[1])), SZ(src[1]));
  }
  function updWT() {
    let lo = Infinity, hi = -Infinity; const hv = new Float32Array(GND.n);
    for (let j = 0; j < NYG; j++) for (let i = 0; i < NXG; i++) { const k = j * NXG + i, x = i * DXG, y = MAPH - j * DYG, h = head(x, y); hv[k] = h; lo = Math.min(lo, h); hi = Math.max(hi, h); WT.pos[k * 3 + 1] = SY(Math.min(h, ground(x, y) - 0.05)); }
    for (let k = 0; k < GND.n; k++) WL.put(WT.col, k, (hv[k] - lo) / ((hi - lo) || 1));
    WT.done(); const s = site(), Q = +X.p.Q || 0, [xw, yw] = s.well;
    pwG.visible = Q > 0; if (Q > 0) { const gz = SY(ground(xw, yw)); seg(pwC, SX(xw), SY(head(xw, yw)) - 0.3, SZ(yw), SX(xw), gz + 0.1, SZ(yw)); pump.position.set(SX(xw), gz + 0.1, SZ(yw)); pwL.set(`Q = ${sp(Q)} м³/хон`); pwL.pos = [SX(xw), gz + 0.45, SZ(yw)]; }
    pwL.show(Q > 0);
  }
  function placeWells() {
    WELLS.forEach((W, i) => { const w = cand[i], on = !!w && i < nW(); W.g.visible = on; W.lb.show(on); if (!on) return;
      const top = SY(w.zc - 0.0) + 0.06, bot = SY(Eb + 2); seg(W.cs, SX(w.x), bot, SZ(w.y), SX(w.x), top, SZ(w.y)); W.cp.position.set(SX(w.x), top, SZ(w.y)); W.lb.pos = [SX(w.x), top + 0.12, SZ(w.y)]; W.cs.material = i === selW ? casSel : casM;
      W.lb.set(dips[i] ? `W${i + 1}: ${nf(dips[i].h, 2)}` : "W" + (i + 1)); });
  }
  const srcXY = () => (SRC.find((s) => s[0] === X.p.src) || SRC[0])[2];
  function dip(i) {
    if (dipA) return; if (i == null) { i = cand.findIndex((w, k) => k < nW() && !dips[k]); if (i < 0) { X.note("Бүх цооногийг хэмжсэн — «Түвшин тооцох»"); return; } }
    selW = i; placeWells(); const w = cand[i], R = rng(site().seed * 31 + i * 7 + Math.round((+X.p.Q || 0) / 10)), h = head(w.x, w.y), d1 = w.zc - h + 0.01 * gaussR(R), d2 = w.zc - h + 0.01 * gaussR(R);
    dipA = { i, t: 0, d1: +d1.toFixed(3), d2: +d2.toFixed(3), from: man.g.position.clone(), beep: false };
  }
  function computeHeads() {
    const ks = Object.keys(dips).map(Number); if (ks.length < 3) { X.note("≥ 3 цооногт түвшин хэмжинэ", true); return; }
    heads = ks.map((k) => ({ k, x: cand[k].x, y: cand[k].y, h: dips[k].h }));
    X.step(1); X.result(`Түвшний үнэмлэхүй өндөр h = z<sub>ам</sub> − гүн: ${heads.map((q) => `W${q.k + 1} ${nf(q.h, 2)}`).join(", ")} м. Хамгийн өндөр W${heads.reduce((a, b) => (b.h > a.h ? b : a)).k + 1}, хамгийн нам W${heads.reduce((a, b) => (b.h < a.h ? b : a)).k + 1}.`);
    plotProfile(); drawMap(); X.sync();
  }
  function contour() {
    if (!heads || heads.length < 4) { X.note("≥ 4 цооногийн h тооцоолсны дараа интерполяц хийнэ", true); return; }
    grid = new Float32Array(NXG * NYG);
    for (let j = 0; j < NYG; j++) for (let i = 0; i < NXG; i++) { const x = i * DXG, y = j * DYG; let sw = 0, sv = 0, ex = null;
      for (const q of heads) { const d2 = (q.x - x) ** 2 + (q.y - y) ** 2; if (d2 < 1) { ex = q.h; break; } const w = 1 / d2; sw += w; sv += w * q.h; }
      grid[j * NXG + i] = ex ?? sv / sw; }
    X.step(2); pim.visible = true; seedParticles(); drawMap(); plotProfile();
    const bull = X.p.qc && dips[2] ? " ⚠️ W3-ын эргэн тойронд «бухын нүд» хэлбэрийн хаалттай изогипс — амны өндрийг дахин нивелирдэж шалгана (өгөгдлийн QC)." : "";
    X.result(`IDW (p = 2) интерполяцаар ${heads.length} цооногоос гидроизогипс татлаа, алхам ${X.p.ci} м.${bull} Урсгалын шугам изогипсод перпендикуляр, өндрөөс нам руу.`); X.sync();
  }
  function threePoint() {
    if (!heads || heads.length < 3) { X.note("Эхлээд түвшинг тооцоолно", true); return; }
    const H = heads, tris = [];
    for (let a = 0; a < H.length; a++) for (let b = a + 1; b < H.length; b++) for (let c = b + 1; c < H.length; c++) {
      const A = H[a], B = H[b], C = H[c], ar = Math.abs((B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y)) / 2, per = Math.hypot(B.x - A.x, B.y - A.y) + Math.hypot(C.x - B.x, C.y - B.y) + Math.hypot(A.x - C.x, A.y - C.y);
      tris.push({ p: [A, B, C], q: ar / (per * per), ar }); }
    tris.sort((u, v) => v.q * Math.sqrt(v.ar) - u.q * Math.sqrt(u.ar)); triK = (triK + 1) % Math.min(6, tris.length);
    const [A, B, C] = tris[triK].p, det = (B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y);
    const ga = ((B.h - A.h) * (C.y - A.y) - (C.h - A.h) * (B.y - A.y)) / det, gb = ((C.h - A.h) * (B.x - A.x) - (B.h - A.h) * (C.x - A.x)) / det;
    const i_ = Math.hypot(ga, gb), az = ((Math.atan2(-ga, -gb) * R2D) + 360) % 360, K = +X.p.K, ne = +X.p.ne, b = +X.p.b;
    // урсгалд перпендикуляр зүсэлтийн өргөн (зургийн хүрээнд)
    const ux = -gb / i_, uy = ga / i_; let W = 0; for (let t = -1500; t <= 1500; t += 5) { const x = 500 + ux * t, y = 350 + uy * t; if (x >= 0 && x <= MAPW && y >= 0 && y <= MAPH) W += 5; }
    const srt = [A, B, C].slice().sort((u, v) => v.h - u.h), f = (srt[1].h - srt[2].h) / ((srt[0].h - srt[2].h) || 1e-9), P = [lerp(srt[2].x, srt[0].x, f), lerp(srt[2].y, srt[0].y, f)];
    tri = { A, B, C, i: i_, az, q: K * i_, v: K * i_ / ne, Q: K * b * i_ * W, W, mid: srt[1], P, cx: (A.x + B.x + C.x) / 3, cy: (A.y + B.y + C.y) / 3, gt: grad((A.x + B.x + C.x) / 3, (A.y + B.y + C.y) / 3) };
    const gT = Math.hypot(...tri.gt), azT = ((Math.atan2(-tri.gt[0], -tri.gt[1]) * R2D) + 360) % 360;
    X.step(3); X.step(4);
    X.result(`Гурван цооног W${A.k + 1}–W${B.k + 1}–W${C.k + 1}: дунд түвшин ${nf(srt[1].h, 2)} м-ийг хамгийн өндөр–нам цооногийн шугам дээр олж (f = ${nf(f, 2)}) изопьез татав → <b>i = ${(i_ * 1000).toFixed(2)}‰</b>, урсгалын чиглэл <b>${az.toFixed(0)}°</b> (жинхэнэ талбарт ${(gT * 1000).toFixed(2)}‰, ${azT.toFixed(0)}°). ` +
      `Дарси: q = K·i = <b>${nf(tri.q, 3)} м/хон</b>; бодит хурд v = K·i/n<sub>e</sub> = <b>${nf(tri.v, 3)} м/хон</b> (${nf(tri.v * 365, 0)} м/жил); зүсэлтээр Q = K·b·i·W = ${K}·${b}·${(i_).toFixed(5)}·${nf(W, 0)} = <b>${sp(tri.Q, 0)} м³/хон</b>.`);
    drawMap(); X.sync();
  }
  function tracer() {
    const s = site(), [x0, y0] = srcXY(), K = +X.p.K, ne = +X.p.ne, Q = +X.p.Q || 0, P = [[x0, y0]];
    let x = x0, y = y0, t = 0, end = "хил", tt = null;
    const vel = (xx, yy) => { const g = grad(xx, yy); return [-K * g[0] / ne, -K * g[1] / ne]; };
    for (let n = 0; n < 4000; n++) {
      const v1 = vel(x, y), sp_ = Math.hypot(...v1); if (sp_ < 1e-6) { end = "зогсонги цэг"; break; }
      const dt = 4 / sp_, k2 = vel(x + v1[0] * dt / 2, y + v1[1] * dt / 2), k3 = vel(x + k2[0] * dt / 2, y + k2[1] * dt / 2), k4 = vel(x + k3[0] * dt, y + k3[1] * dt);
      x += dt / 6 * (v1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); y += dt / 6 * (v1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); t += dt; if (n % 3 === 0) P.push([x, y]);
      if (Q > 0 && Math.hypot(x - s.well[0], y - s.well[1]) < 12) { end = "шавхах худаг"; break; }
      if (s.river && Math.abs(y - yr(x)) < 6) { end = "гол"; break; }
      if (x < 0 || x > MAPW || y < 0 || y > MAPH) { end = "зургийн хил"; break; }
      if (t > 365 * 100) { end = "100 жил"; break; }
    }
    P.push([x, y]); tt = t; trace = { P, t: tt, end, L: P.reduce((a, p, i) => a + (i ? Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0) };
    path3.clear(); for (const p of P) path3.push(SX(p[0]), SY(Math.min(head(p[0], p[1]), ground(p[0], p[1]))) + 0.03, SZ(p[1])); path3.done();
    trAnim = { u: 0 }; trc.visible = true; X.step(5);
    X.result(`Бөөмийн мөрдөлт (RK4, v = −K∇h/n<sub>e</sub>): «${(SRC.find((q) => q[0] === X.p.src) || SRC[0])[1]}» → <b>${end}</b>, зам ${sp(trace.L)} м, хүрэх хугацаа <b>${tt < 730 ? nf(tt, 0) + " хоног" : nf(tt / 365, 1) + " жил"}</b>. Газрын доорх ус хоногт см–м хурдтай тул бохирдол олон жил үргэлжилнэ.`);
    drawMap(); X.sync();
  }
  function riverFlag() {
    const s = site(); if (!s.river) return "гол байхгүй";
    const xs = [100, 300, 500, 700, 900].concat(+X.p.Q > 0 ? [s.well[0]] : []); let g = 0, l = 0;
    for (const x of xs) { const y = yr(x), a = head(x, y + 15), b = head(x, y - 15), h0 = hr(x); if (a > h0 && b > h0) g++; else if (a < h0 && b < h0) l++; }
    return g === xs.length ? "гол тэжээгддэг (gaining)" : l === xs.length ? "гол алддаг (losing)" : `холимог: ${g} тэжээгддэг / ${l} алддаг хэсэг`;
  }
  function plotProfile() {
    const s = site(), pts = [], P = [];
    for (let t = 0; t <= (s.river ? MAPH : MAPW); t += 10) { const x = s.river ? 500 : t, y = s.river ? t : 330; pts.push([t, +ground(x, y).toFixed(3)]); P.push([t, +head(x, y).toFixed(3)]); }
    X.plotSet(0, pts); X.plotSet(1, P);
    if (grid) { const G = []; for (let t = 0; t <= (s.river ? MAPH : MAPW); t += 10) { const x = s.river ? 500 : t, y = s.river ? t : 330, i = x / DXG, j = y / DYG, i0 = Math.min(NXG - 2, i | 0), j0 = Math.min(NYG - 2, j | 0), fx = i - i0, fy = j - j0;
      G.push([t, +lerp(lerp(grid[j0 * NXG + i0], grid[j0 * NXG + i0 + 1], fx), lerp(grid[(j0 + 1) * NXG + i0], grid[(j0 + 1) * NXG + i0 + 1], fx), fy).toFixed(3)]); } X.plotSet(2, G); } else X.plotSet(2, []);
    X.chartCfg({ x: s.river ? "зай (урд → хойд, x = 500 м-ийн зүсэлт), м" : "зай (баруун → зүүн, y = 330 м), м", lines: s.river ? [{ y: +hr(500).toFixed(2), n: "голын түвшин", c: "#1d4ed8" }] : [] });
  }
  function drawMap() {
    const c = mc, W = 1024, H = 717, kx = W / MAPW, ky = H / MAPH, px = (x) => x * kx, py = (y) => H - y * ky, s = site();
    // суурь: газрын гадаргын өнгө
    const img = c.createImageData(W / 8, Math.ceil(H / 8));
    let gmin = Infinity, gmax = -Infinity; for (let j = 0; j < 30; j++) for (let i = 0; i < 40; i++) { const g = ground(i * 25, j * 24); gmin = Math.min(gmin, g); gmax = Math.max(gmax, g); }
    for (let j = 0; j < img.height; j++) for (let i = 0; i < img.width; i++) { const x = (i + 0.5) * 8 / kx, y = MAPH - (j + 0.5) * 8 / ky, t = (ground(x, y) - gmin) / ((gmax - gmin) || 1), cc = hex2rgb(mix("#d9e8c4", "#c9b48a", t)), o = (j * img.width + i) * 4; img.data[o] = cc[0]; img.data[o + 1] = cc[1]; img.data[o + 2] = cc[2]; img.data[o + 3] = 255; }
    const [tcv, tc] = canvas(img.width, img.height); tc.putImageData(img, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(tcv, 0, 0, W, H);
    c.strokeStyle = "rgba(0,0,0,.08)"; c.lineWidth = 1; for (let x = 0; x <= MAPW; x += 100) { c.beginPath(); c.moveTo(px(x), 0); c.lineTo(px(x), H); c.stroke(); } for (let y = 0; y <= MAPH; y += 100) { c.beginPath(); c.moveTo(0, py(y)); c.lineTo(W, py(y)); c.stroke(); }
    if (s.river) { c.strokeStyle = "#2563eb"; c.lineWidth = 12; c.lineCap = "round"; c.beginPath(); for (let x = 0; x <= MAPW; x += 10) (x ? c.lineTo(px(x), py(yr(x))) : c.moveTo(px(x), py(yr(x)))); c.stroke(); txt(c, "гол →", px(80), py(yr(80)) - 20, { f: F(20, 800), c: "#1d4ed8", halo: "#fff" }); }
    // гидроизогипс
    if (grid) {
      const ci = +X.p.ci || 0.5; let lo = Infinity, hi = -Infinity; for (const v of grid) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
      for (let lv = Math.ceil(lo / ci) * ci; lv <= hi && lv - lo < 400 * ci; lv += ci) {
        const S = isoSeg(grid, NXG, NYG, lv, []); const major = Math.abs(lv / (ci * 4) - Math.round(lv / (ci * 4))) < 1e-6;
        c.strokeStyle = major ? "#1e3a8a" : "#3b82f6"; c.lineWidth = major ? 3 : 1.8; c.beginPath();
        for (const [a, b, d, e] of S) { c.moveTo(px(a * DXG), py(b * DYG)); c.lineTo(px(d * DXG), py(e * DYG)); } c.stroke();
        if (S.length) { const m = S[Math.floor(S.length / 2)]; txt(c, lv.toFixed(ci < 0.5 ? 2 : 1), px(m[0] * DXG), py(m[1] * DYG), { f: F(15, 800), c: "#1e3a8a", halo: "#fff", a: "center" }); }
      }
    }
    // шавхах худаг
    if (+X.p.Q > 0) { c.fillStyle = "#dc2626"; c.beginPath(); c.arc(px(s.well[0]), py(s.well[1]), 11, 0, TAU); c.fill(); txt(c, "Q", px(s.well[0]) + 14, py(s.well[1]), { f: F(18, 800), c: "#dc2626", halo: "#fff" }); }
    // гурван цэг
    if (tri) { c.fillStyle = "rgba(234,179,8,.22)"; c.strokeStyle = "#a16207"; c.lineWidth = 3; c.beginPath(); [tri.A, tri.B, tri.C].forEach((p, i) => (i ? c.lineTo(px(p.x), py(p.y)) : c.moveTo(px(p.x), py(p.y)))); c.closePath(); c.fill(); c.stroke();
      c.setLineDash([8, 6]); c.strokeStyle = "#7c3aed"; c.beginPath(); c.moveTo(px(tri.mid.x), py(tri.mid.y)); c.lineTo(px(tri.P[0]), py(tri.P[1])); c.stroke(); c.setLineDash([]);
      const a = tri.az * D2R, L_ = 120, x0 = tri.cx, y0 = tri.cy, x1 = x0 + Math.sin(a) * L_, y1 = y0 + Math.cos(a) * L_;
      c.strokeStyle = "#dc2626"; c.lineWidth = 5; c.beginPath(); c.moveTo(px(x0), py(y0)); c.lineTo(px(x1), py(y1)); c.stroke();
      const hA = Math.atan2(py(y1) - py(y0), px(x1) - px(x0)); c.fillStyle = "#dc2626"; c.beginPath(); c.moveTo(px(x1), py(y1)); c.lineTo(px(x1) - 22 * Math.cos(hA - 0.4), py(y1) - 22 * Math.sin(hA - 0.4)); c.lineTo(px(x1) - 22 * Math.cos(hA + 0.4), py(y1) - 22 * Math.sin(hA + 0.4)); c.fill();
      txt(c, `i = ${(tri.i * 1000).toFixed(2)}‰, ${tri.az.toFixed(0)}°`, px(x1) + 10, py(y1) - 16, { f: F(19, 800), c: "#b91c1c", halo: "#fff" }); }
    // зам
    if (trace) { c.strokeStyle = "#e11d48"; c.lineWidth = 4; c.setLineDash([10, 6]); c.beginPath(); trace.P.forEach((p, i) => (i ? c.lineTo(px(p[0]), py(p[1])) : c.moveTo(px(p[0]), py(p[1])))); c.stroke(); c.setLineDash([]); }
    const src = srcXY(); c.fillStyle = "#7c2d12"; c.fillRect(px(src[0]) - 9, py(src[1]) - 9, 18, 18); txt(c, "☣", px(src[0]) + 12, py(src[1]) - 12, { f: F(22, 800), c: "#7c2d12", halo: "#fff" });
    // цооногууд
    cand.forEach((w, i) => { if (i >= nW()) return; const d = dips[i]; c.fillStyle = d ? "#0f172a" : "#ffffff"; c.strokeStyle = "#0f172a"; c.lineWidth = 3; c.beginPath(); c.arc(px(w.x), py(w.y), 9, 0, TAU); c.fill(); c.stroke();
      txt(c, `W${i + 1}${d ? " " + d.h.toFixed(2) : ""}`, px(w.x) + 13, py(w.y) + 2, { f: F(17, 800), c: i === selW ? "#b45309" : "#0f172a", halo: "#fff", hw: 5 }); });
    // масштаб, хойд
    c.fillStyle = "#0f172a"; c.fillRect(W - 250, H - 34, px(200), 8); txt(c, "200 м", W - 250 + px(100), H - 48, { f: F(17, 800), a: "center", halo: "#fff" });
    txt(c, "Х ↑", W - 40, 30, { f: F(22, 800), a: "center", halo: "#fff" });
    mtex.needsUpdate = true;
    bd.scr.set((cc, BW, BH) => { cc.drawImage(mcv, 0, 0, BW, BH * 0.9); txt(cc, `Гидроизогипс (алхам ${X.p.ci} м) · ${site().n}`, 14, BH * 0.95, { f: F(24, 800) }); });
  }
  function seedParticles() { const R = rng(7); PP.forEach((p) => { p.x = R() * MAPW; p.y = R() * MAPH; p.age = R() * 6; }); }
  function newSite() {
    dips = {}; heads = null; grid = null; tri = null; triK = -1; trace = null; dipA = null; recorded = new Set(); selW = 0; pim.visible = false; trc.visible = false; path3.clear(); tape.visible = probe.visible = false;
    genWells(); buildField(); const w = cand[0]; man.g.position.set(SX(w.x) + 0.12, SY(ground(w.x, w.y)), SZ(w.y) + 0.1); placeWells(); drawMap(); plotProfile();
  }
  const I = {
    title: "Гидрогеологийн судалгаа: ажиглалтын цооногийн түвшний хэмжилт, гидроизогипсийн зураг, урсгалын чиглэл, градиент, зарцуулалт",
    goal: "Ажиглалтын цооногуудад түвшин хэмжигчээр <b>усны гүн</b>-ийг хэмжиж амны өндрөөс <b>түвшний үнэмлэхүй өндөр</b>-ийг тооцоолон гидроизогипсийн зураг зохиох; гурван цооногийн аргаар <b>урсгалын чиглэл, гидравлик градиент</b>-ийг тодорхойлж Дарсийн хуулиар шүүрэлтийн хурд, бодит хурд, зурвасын зарцуулалт, бохирдол худаг/голд хүрэх хугацааг тооцоолох; гол тэжээгдэх/алдах хэсгийг таних.",
    kit: ["Цахилгаан түвшин хэмжигч (дуут дохиотой тууз 100 м)", "Ажиглалтын цооног 8–12 ш (амны өндөр нивелирдсэн)", "GPS", "Байр зүйн зураг", "Голын усны түвшний рейк", "Масштабын шугам, транспортир"],
    theory: "<p><b>Түвшний үнэмлэхүй өндөр</b> h = z<sub>ам</sub> − усны гүн (амны өндрийг нивелирээр, ±1 см). Газрын доорх ус газрын гадаргын налуугаар биш, <b>h-ийн градиентаар</b> урсдаг.</p>" +
      "<p><b>Гурван цооногийн арга:</b> хамгийн өндөр ба хамгийн нам түвшинтэй цооногийн хоорондох шугам дээр дунд түвшинтэй цэгийг шугаман интерполяцаар олж изопьез татна; түүнд перпендикуляр чиглэл — урсгал, <b>i = Δh/Δl</b>. Шулуун хавтгай h = a·x + b·y + c → i = √(a² + b²).</p>" +
      "<p><b>Дарсийн хууль:</b> шүүрэлтийн хурд q = K·i; бодит (дундаж) хурд v = K·i/n<sub>e</sub>; хүрэх хугацаа t = L/v. Зүсэлтээр урсах зарцуулалт <b>Q = K·b·i·W = T·i·W</b>. Даралтгүй урсгал (Дюпюи): q′ = K·(h₁² − h₂²)/(2L).</p>" +
      "<p><b>Урсгалын тор</b> (изотроп): урсгалын шугам ⟂ изопьез, муруй квадратууд; нэгж зузаанд Q = K·H·n<sub>f</sub>/n<sub>d</sub>. K-ийн заагт хугарал: tan θ₁/tan θ₂ = K₁/K₂.</p>" +
      "<p><b>Гол–газрын доорх усны харилцаа:</b> изогипс голыг дайрахдаа <b>урсгалын эсрэг (V нь дээш)</b> нугарвал гол тэжээгддэг (gaining), <b>урсгалын дагуу</b> нугарвал гол алддаг (losing). Худгийн шавхалт голын ойролцоо хэсгийг алддаг болгож болно (Тиемийн шийдэл + толин худаг). Изогипсийг Кригинг/IDW интерполяцаар татна.</p>",
    safety: "Цооногийн амны таг, цоожийг буцааж хаах; түвшин хэмжигчийг цооног хооронд угааж халдваргүйжүүлэх; голын эрэг, мөсөн дээр болгоомжтой ажиллах.",
    steps: ["Цооног бүрт туузыг буулгаж дохио өгөх гүнийг 2 удаа хэмжинэ", "Түвшний үнэмлэхүй өндрийг тооцоолно", "Интерполяцаар гидроизогипс татна", "Гурван цооногоор урсгалын чиглэл, градиентийг бодно", "K, n_e-г ашиглан хурд, зарцуулалт, хүрэх хугацааг тооцоолно", "Гол–газрын доорх усны харилцаа, бохирдлын замыг тодорхойлно"],
    params: [
      { k: "site", n: "Талбай", opts: Object.entries(WSITE).map(([k, v]) => [k, v.n]), v: "gain" },
      { k: "wells", n: "Цооногийн тоо", min: 6, max: 14, step: 1, v: 9 },
      { k: "K", n: "Шүүрэлтийн коэффициент K", u: "м/хон", min: 0.5, max: 200, step: 0.5, v: 40 },
      { k: "ne", n: "Идэвхтэй сүвшил n_e", min: 0.05, max: 0.35, step: 0.01, v: 0.2 },
      { k: "b", n: "Уст давхаргын зузаан b", u: "м", min: 5, max: 60, step: 1, v: 25 },
      { k: "ci", n: "Изогипсийн алхам", opts: [["0.25", "0.25 м"], ["0.5", "0.5 м"], ["1", "1 м"]], v: "0.5" },
      { k: "Q", n: "Шавхах худгийн Q", u: "м³/хон", min: 0, max: 5000, step: 50, v: 0 },
      { k: "src", n: "Бохирдлын эх үүсвэр", opts: SRC.map((s) => [s[0], s[1]]), v: "a" },
      { k: "qc", n: "W3-ын амны өндөр алдаатай (QC)", bool: true, v: false },
    ],
    actions: [{ k: "dip", n: "Цооногт түвшин хэмжих", pri: true, icon: "play" }, { k: "heads", n: "Түвшин тооцох", icon: "play" }, { k: "cont", n: "Гидроизогипс татах", icon: "play" }, { k: "tri", n: "Гурван цооногийн арга", icon: "play" }, { k: "tracer", n: "Бөөм тавих (мөрдөлт)", icon: "drop" }, { k: "rec", n: "Бүртгэх", icon: "play" }],
    chart: { x: "зай, м", y: "түвшин h, м", type: "line", series: [{ n: "газрын гадарга", c: "#a16207" }, { n: "h (жинхэнэ)", c: "#2563eb" }, { n: "h (интерполяц)", c: "#7c3aed" }] },
    cols: ["Цооног", "Амны өндөр, м", "Усны гүн, м", "h, м", "X", "Y"],
    view: { pos: [0.4, 9.6, 13.6], target: [-0.4, 0.6, -0.4] },
    reset() { newSite(); X.result(null); },
    onParam(k, v) {
      if (k === "site") { X.setParam("Q", site().Q0); X.clearRows(); newSite(); X.note(site().n); return; }
      if (k === "wells") { placeWells(); drawMap(); }
      if (k === "Q" || k === "K" || k === "b") { updWT(); collars(); plotProfile(); if (Object.keys(dips).length) X.note("Талбар өөрчлөгдлөө — цооногуудыг дахин хэмжинэ", true); dips = {}; heads = null; grid = null; tri = null; trace = null; placeWells(); drawMap(); }
      if (k === "qc") { collars(); placeWells(); }
      if (k === "ci") drawMap();
      if (k === "src") { trace = null; const s = srcXY(); srcM.position.set(SX(s[0]), SY(ground(s[0], s[1])), SZ(s[1])); drawMap(); }
    },
    onAction(k) {
      if (k === "dip") dip(); else if (k === "heads") computeHeads(); else if (k === "cont") contour(); else if (k === "tri") threePoint(); else if (k === "tracer") tracer();
      else if (k === "rec") { let n = 0; for (const [i, d] of Object.entries(dips)) { if (recorded.has(+i)) continue; recorded.add(+i); const w = cand[i]; X.row([`W${+i + 1}`, w.zcRec.toFixed(3), ((d.d1 + d.d2) / 2).toFixed(3), d.h.toFixed(3), w.x.toFixed(0), w.y.toFixed(0)]); n++; } if (!n) X.note("Шинэ хэмжилт алга"); }
    },
    tick(dt, t) {
      if (dipA) {
        const A = dipA, w = cand[A.i], gx = SX(w.x) + 0.12, gz = SZ(w.y) + 0.1, gy = SY(ground(w.x, w.y)); A.t += dt;
        const u = A.t, topY = SY(w.zc) + 0.06, wl = SY(head(w.x, w.y));
        if (u < 0.9) { const f = ease(u / 0.9); man.g.position.set(lerp(A.from.x, gx, f), lerp(A.from.y, gy, f) + Math.abs(Math.sin(u * 14)) * 0.02, lerp(A.from.z, gz, f)); man.g.rotation.y = Math.atan2(gx - A.from.x, gz - A.from.z) || 0; tape.visible = probe.visible = false; }
        else if (u < 2.6) { man.g.position.set(gx, gy, gz); man.g.rotation.y = -2.3; const f = clamp((u - 0.9) / 1.3, 0, 1), py_ = lerp(topY, wl, f); tape.visible = probe.visible = true;
          seg(tape, SX(w.x), topY + 0.05, SZ(w.y), SX(w.x), py_, SZ(w.y)); probe.position.set(SX(w.x), py_ - 0.03, SZ(w.y)); rl.drum.rotation.z -= dt * 9;
          if (f >= 1 && !A.beep) { A.beep = true; rl.led.material = X.mat("#ef4444", { e: "#ef4444", ei: 1.5 }); X.note(`Дуут дохио! W${A.i + 1}: гүн ${A.d1.toFixed(3)} м (давтан ${A.d2.toFixed(3)} м)`); } }
        else { tape.visible = probe.visible = false; rl.led.material = X.mat("#7f1d1d"); const d = (A.d1 + A.d2) / 2; dips[A.i] = { d1: A.d1, d2: A.d2, h: cand[A.i].zcRec - d }; dipA = null; X.step(0); placeWells(); drawMap(); X.sync(); }
        setL(lblD, `W${A.i + 1}: ${u < 2.2 ? "буулгаж байна…" : "гүн " + A.d1.toFixed(3) + " м"}`); lblD.show(true);
        if (A === dipA) { const p_ = man.g.position; lblD.pos = [p_.x, p_.y + 0.9, p_.z]; }
      } else lblD.show(false);
      // урсгалын бөөмс (жинхэнэ градиентаар), визуал хурдасгалт
      if (pim.visible) { const K = +X.p.K, ne = +X.p.ne;
        for (let i = 0; i < NP; i++) { const p = PP[i], g = grad(p.x, p.y), sp_ = Math.hypot(g[0], g[1]) || 1e-9, vv = Math.min(60, 2500 * K * sp_ / ne / 40) * dt; p.x -= g[0] / sp_ * vv; p.y -= g[1] / sp_ * vv; p.age += dt;
          if (p.age > 7 || p.x < 0 || p.x > MAPW || p.y < 0 || p.y > MAPH || (site().river && Math.abs(p.y - yr(p.x)) < 8) || (+X.p.Q > 0 && Math.hypot(p.x - site().well[0], p.y - site().well[1]) < 15)) { p.x = Math.random() * MAPW; p.y = Math.random() * MAPH; p.age = 0; }
          _m4.makeTranslation(SX(p.x), SY(head(p.x, p.y)) + 0.02, SZ(p.y)); pim.setMatrixAt(i, _m4); }
        pim.instanceMatrix.needsUpdate = true; }
      if (trAnim && trace) { trAnim.u = Math.min(1, trAnim.u + dt / 5); const P = trace.P, k = Math.min(P.length - 1, Math.floor(trAnim.u * (P.length - 1))), p = P[k]; trc.position.set(SX(p[0]), SY(Math.min(head(p[0], p[1]), ground(p[0], p[1]))) + 0.05, SZ(p[1])); }
      pump.rotation.y = +X.p.Q > 0 ? t * 3 : 0;
    },
    read() {
      const l = dips[selW], w = cand[selW];
      return [["Цооног", "W" + (selW + 1)], ["Уншилт (гүн)", l ? `${l.d1.toFixed(3)} / ${l.d2.toFixed(3)}` : dipA ? "…" : "—", "м"], ["h", l ? l.h.toFixed(3) : "—", "м"], ["Амны өндөр", w ? w.zcRec.toFixed(3) : "—", "м"],
        ["i (3 цэг)", tri ? (tri.i * 1000).toFixed(2) : "—", "‰"], ["Азимут", tri ? tri.az.toFixed(0) : "—", "°"], ["q = K·i", tri ? nf(tri.q, 3) : "—", "м/хон"], ["v = K·i/n_e", tri ? nf(tri.v, 3) : "—", "м/хон"], ["Q зүсэлт", tri ? sp(tri.Q) : "—", "м³/хон"],
        ["Хүрэх хугацаа", trace ? (trace.t < 730 ? nf(trace.t, 0) + " хоног" : nf(trace.t / 365, 1) + " жил") : "—"], ["Гол", riverFlag()]];
    },
    busy: () => !!dipA,
    snap: () => ({ dips }),
    load(s) { if (!s) return; dips = {}; for (const [k, d] of Object.entries(s.dips || {})) if (cand[k]) dips[k] = { d1: +d.d1, d2: +d.d2, h: +d.h }; placeWells(); drawMap(); },
  };
  return I;
};

/* ======================= slug — Слаг-тест (Хворслев, Бауэр–Райс) ======================= */
const SFORM = {
  clay: { n: "Шавранцар", K: 1.2e-7, c: "#8f7a5f", k: "clay" },
  fsand: { n: "Нарийн элс", K: 2.0e-5, c: "#d9c391", k: "sand" },
  csand: { n: "Дунд-бүдүүн элс", K: 1.5e-4, c: "#c4a46c", k: "sand" },
  gravel: { n: "Хайрга (хэлбэлзэлт хариу)", K: 4.0e-3, c: "#a8a29e", k: "gravel" },
  rock: { n: "Ан цавт чулуулаг", K: 6.0e-6, c: "#6b7280", k: "rock", frac: 0.25 },
};
// Бауэр–Райсын A, B, C (Ван Руй 1988-ийн олон гишүүнт ойролцоолол), x = L_e/r_w
const brA = (x) => 1.4720 + 3.537e-2 * x - 8.148e-5 * x * x + 1.028e-7 * x ** 3 - 6.484e-11 * x ** 4 + 1.573e-14 * x ** 5;
const brB = (x) => 0.2372 + 5.151e-3 * x - 2.682e-6 * x * x - 3.491e-10 * x ** 3 + 4.738e-13 * x ** 4;
function lnReRw(Le, rw, Lw, D) { const x = clamp(Le / rw, 1, 2000), A = brA(x), B = brB(x), l2 = Math.min(6, Math.log(Math.max(1.0001, (D - Lw) / rw))); return 1 / (1.1 / Math.log(Lw / rw) + (A + B * l2) / x); }
// Батлер–Спрингер–Гелхар: хэмжээсгүй w(τ), C_D — унтралтын параметр, τ = t·√(g/L)
function slugW(CD, tau) {
  if (CD < 1.999) { const w = Math.sqrt(1 - CD * CD / 4); return Math.exp(-CD * tau / 2) * (Math.cos(w * tau) + CD / (2 * w) * Math.sin(w * tau)); }
  if (CD <= 2.001) return (1 + tau) * Math.exp(-tau);
  const sq = Math.sqrt(CD * CD - 4), r2 = (-CD - sq) / 2, r1 = 1 / r2; return (r1 * Math.exp(r2 * tau) - r2 * Math.exp(r1 * tau)) / (r1 - r2);
}

GE.slug = (X) => {
  const Fm = () => SFORM[X.p.form] || SFORM.fsand;
  const WX = -1.3, YG = 5.0, ZS = 0.42, WTD = 2.5, LC = 2.0, D = 20, BX0 = -4.7, BX1 = 2.3, BZ = -1.9;
  const yd = (d) => YG - d * ZS; // гүн (м) → y
  /* ---- геометр ---- */
  const geo = () => {
    const rc = (+X.p.rc || 25) / 1000, pack = !!X.p.pack, rw = pack ? Math.max((+X.p.rw || 75) / 1000, rc + 0.01) : rc + 0.008, Le = +X.p.Le || 3, across = X.p.pos === "wt";
    const top = across ? WTD - 0.8 : WTD + LC, bot = top + Le, LeS = across ? bot - WTD : Le, Lw = bot - WTD, rce = across && pack ? Math.sqrt(rc * rc + 0.3 * (rw * rw - rc * rc)) : rc;
    const lnR = lnReRw(LeS, rw, Lw, D), Lwc = Math.max(0.5, (top > WTD ? top - WTD : 0) + LeS / 2 + 1.0);
    return { rc, rw, Le, LeS, top, bot, Lw, rce, lnR, Lwc, across, pack };
  };
  /* ---- 3D: зүсэлттэй блок ---- */
  const scrM = own(X, "#ffffff", { r: 0.95 });
  let stTex = null;
  function strataTex() {
    const f = Fm(), H = 512, W = 1024, tot = (YG - 0.05) / ZS, [cv, c] = canvas(W, H);
    const lay = [{ t: 0.4, c: "#5b4a33", k: "soil" }, { t: 1.6, c: "#b9a37a", k: "sand" }, { t: tot - 2.0 - 1.5, c: f.c, k: f.k }, { t: 1.5, c: "#5f5a52", k: "clay" }];
    c.drawImage(strataCanvas(lay, W, H, 17), 0, 0);
    const yw = WTD / tot * H; c.fillStyle = "rgba(56,130,246,.17)"; c.fillRect(0, yw, W, H - yw);
    c.strokeStyle = "#1d4ed8"; c.lineWidth = 3; c.setLineDash([16, 10]); c.beginPath(); c.moveTo(0, yw); c.lineTo(W, yw); c.stroke(); c.setLineDash([]);
    txt(c, "▽ статик түвшин", 30, yw - 16, { f: F(26, 800), c: "#1d4ed8", halo: "#fff" }); txt(c, f.n, W - 30, H * 0.6, { f: F(30, 800), a: "right", c: "#1f2937", halo: "#fff" });
    stTex?.dispose(); stTex = ctex(cv); scrM.map = stTex; scrM.needsUpdate = true;
  }
  const face = new T.Group(); X.add(face);
  function facePlane(x0, x1, y0, y1) { const g = new T.PlaneGeometry(x1 - x0, y1 - y0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const px = (i % 2) ? x1 : x0, py = i < 2 ? y1 : y0; uv.setXY(i, (px - BX0) / (BX1 - BX0), (py - 0.05) / (YG - 0.05)); } const m = new T.Mesh(g, scrM); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); face.add(m); return m; }
  let shell = null, waterCol = null, wcM = own(X, "#3b82f6", { op: 0.72, r: 0.1, side: 1, dw: true });
  const casM = own(X, "#e5e7eb", { op: 0.55, side: 1, r: 0.4 }), [slcv, slc] = canvas(64, 256); slc.fillStyle = "#d1d5db"; slc.fillRect(0, 0, 64, 256); slc.fillStyle = "#374151"; for (let y = 0; y < 256; y += 8) slc.fillRect(0, y, 64, 3);
  const scrnM = own(X, "#ffffff", { op: 0.75, side: 1, map: ctex(slcv), r: 0.4 }); scrnM.map.wrapT = T.RepeatWrapping; const packM = own(X, "#d6c7a1", { op: 0.55, side: 1, r: 0.9 }), sealM = own(X, "#3f3f46", { op: 0.8, side: 1 });
  [scrM, wcM, casM, scrnM, packM, sealM].forEach((m) => (m.userData.keep = true));
  const half = (r, y0, y1, m) => { const g = new T.CylinderGeometry(r, r, Math.max(0.001, y1 - y0), 28, 1, true, Math.PI / 2, Math.PI); const ms = new T.Mesh(g, m); ms.position.set(WX, (y0 + y1) / 2, 0); return ms; };
  const rS = (r) => 0.07 + r * 2.0; // радиусын масштаб (дүрслэлд томруулсан)
  function buildWell() {
    kill(face); face.clear(); X.add(face); if (shell) kill(shell);
    const G = geo(), rcs = rS(G.rc), rws = rS(G.rw) + 0.03, ybot = yd(G.bot + 0.5), yg = YG;
    facePlane(BX0, WX - rws, 0.05, YG); facePlane(WX + rws, BX1, 0.05, YG); facePlane(WX - rws, WX + rws, 0.05, ybot);
    shell = new T.Group(); X.add(shell);
    shell.add(half(rws, ybot, yg, own(X, "#4b5563", { side: 1, r: 0.9 })));
    shell.add(half(rcs, yd(G.top), yg + 0.25, casM)); shell.add(half(rcs, yd(G.bot), yd(G.top), scrnM)); shell.add(half(rcs, yd(G.bot + 0.5), yd(G.bot), casM));
    scrnM.map.repeat.set(1, (G.bot - G.top) * 2);
    if (G.pack) { shell.add(half(rws - 0.01, yd(G.bot + 0.3), yd(G.top - 0.5), packM)); shell.add(half(rws - 0.01, yd(G.top - 0.5), yd(Math.max(0.3, G.top - 1.6)), sealM)); }
    const coll = half(rcs + 0.05, yg, yg + 0.32, X.mat("#475569", { m: 0.5, r: 0.4, side: 2 })); shell.add(coll);
    waterCol = new T.Mesh(new T.CylinderGeometry(rcs * 0.92, rcs * 0.92, 1, 28, 1, false, Math.PI / 2, Math.PI), wcM); waterCol.renderOrder = 2; shell.add(waterCol);
    const scl = X.text(`L_e = ${nf(G.Le, 1)} м, r_c = ${X.p.rc} мм, r_w = ${nf(G.rw * 1000, 0)} мм`, { w: 2.2, size: 40, bg: "#fef3c7" }); scl.position.set(WX + 1.6, yd((G.top + G.bot) / 2), 0.02); shell.add(scl);
    const br = X.box(0.04, Math.abs(yd(G.top) - yd(G.bot)), 0.02, "#b45309"); br.position.set(WX + rws + 0.12, yd(G.bot), 0.02); shell.add(br);
    X.tag(shell, `Ажиглалтын цооног: яндан r_c = ${X.p.rc} мм, шүүр L_e = ${G.Le} м${G.pack ? ", шүүрийн дүүргэгч (элс-хайрга)" : ", дүүргэгчгүй"}; бентонит битүүмжлэл`);
    tdY = yd(G.bot) + 0.12; td.position.set(WX + rcs * 0.35, tdY, -0.05); setLevel(0);
  }
  // гадарга, хажуу
  const topB = X.box(BX1 - BX0, 0.1, -BZ, "#6b8f4e", { r: 0.95 }); X.add(topB, (BX0 + BX1) / 2, YG - 0.02, BZ / 2);
  const sideM = own(X, "#7a6a52", { r: 0.95 }); const sideR = X.box(0.04, YG, -BZ, sideM); X.add(sideR, BX1, 0.05, BZ / 2); const sideL = X.box(0.04, YG, -BZ, sideM); X.add(sideL, BX0, 0.05, BZ / 2);
  // мэдрэгч, кабель
  let tdY = 1; const td = X.cyl(0.035, 0.035, 0.22, "#94a3b8", { m: 0.8, r: 0.25 }); X.add(td); X.tag(td, "Даралтын мэдрэгч-бүртгэгч (0–10 м, ±1 мм)");
  const cab = rod(X, 0.008, "#111827"); X.add(cab);
  // гурван хөлт, саваа
  const tp = tripod(X, 2.4, "#94a3b8"); X.add(tp.g, WX, YG, 0); const pul = X.cyl(0.08, 0.08, 0.04, "#475569", { m: 0.6 }); pul.rotation.x = Math.PI / 2; pul.position.set(WX, YG + 2.38, 0); X.add(pul, WX, YG + 2.38, 0);
  X.tag(tp.g, "Гурван хөлт тавиур, дамар — саваа хурдан дүрж/татна");
  const slugM = X.mat("#f1f5f9", { r: 0.35 }); let slugR = null; const cord = rod(X, 0.006, "#f59e0b"); X.add(cord);
  // логгер ба зөөврийн компьютер
  const tbl = X.box(1.9, 0.06, 1.2, "#8b6b45", { r: 0.7 }); X.add(tbl, 4.4, 1.1, 0.6); [[-0.85, -0.5], [0.85, -0.5], [-0.85, 0.5], [0.85, 0.5]].forEach(([x, z]) => X.add(X.cyl(0.03, 0.03, 1.1, "#475569"), 4.4 + x, 0, 0.6 + z));
  const lg_ = X.rbox(0.5, 0.18, 0.35, 0.04, "#1e3a8a"); X.add(lg_, 3.85, 1.16, 0.85); X.tag(lg_, "Бүртгэгч (0.2/1/10 Гц)");
  const lap = laptop(X, 1.15, { px: 512 }); X.add(lap.g, 4.6, 1.16, 0.5, -0.25); X.tag(lap.g, "Зөөврийн компьютер — шууд график lg(H/H₀)–t");
  X.wire([WX + 0.12, YG + 0.15, 0.1], [3.85, 1.25, 0.85], "#111827", { sag: 0.35 });
  // формацийн бөөмс (ус шүүрт орох/гарах)
  const NPP = 36, pim = new T.InstancedMesh(new T.SphereGeometry(0.02, 6, 5), own(X, "#1d4ed8", { e: "#60a5fa", ei: 0.5 }), NPP); X.g.add(pim); pim.renderOrder = 4;
  const PPa = Array.from({ length: NPP }, (_, i) => ({ r: (i * 0.37) % 1, y: ((i * 0.61) % 1), s: i % 2 ? 1 : -1 }));
  const lblH = X.label("", [WX + 0.9, YG + 0.9, 0.3], { cls: "big" });
  X.label("Цооногийн зүсэлт", [BX0 + 0.9, YG + 0.35, 0]); X.label("Бүртгэгч + компьютер", [4.4, 2.2, 0.6]);

  /* ---- төлөв ---- */
  let disp = 0, slugIn = false, test = null, tests = [], win = 0, fit = null, nTest = 0, lastLap = 0;
  const WINS = [[0.30, 0.15, "Батлерийн зөвлөмж: H/H₀ 0.30–0.15"], [0.5, 0.05, "Хоёр дахь шулуун: 0.50–0.05"], [1.0, 0.5, "Эхний хэсэг: 1.0–0.5"], [1.0, 0.02, "Бүх муруй: 1.0–0.02"]];
  const g0 = geo();
  function setLevel(dh) { disp = dh; const G = geo(), y0 = yd(G.bot + 0.45), y1 = yd(WTD - dh); if (waterCol) { waterCol.scale.y = Math.max(0.01, y1 - y0); waterCol.position.set(WX, (y0 + y1) / 2, 0); } seg(cab, WX + 0.12, YG + 0.15, 0.08, WX + rS(G.rc) * 0.35, tdY + 0.11, -0.05); }
  function slugGeo() { if (slugR) { X.g.remove(slugR); slugR.geometry.dispose(); } const G = geo(), r = Math.max(0.03, rS(G.rc) * 0.62), Ls = (+X.p.V / 1000) / (Math.PI * (G.rc * 0.8) ** 2); slugR = new T.Mesh(new T.CylinderGeometry(r, r, 1, 20), slugM); slugR.userData.L = clamp(Ls, 0.4, 4); X.add(slugR); X.tag(slugR, `Битүү PVC саваа: V = ${X.p.V} л`); placeSlug(slugIn ? 1 : 0); }
  function placeSlug(f) { const L = slugR.userData.L * ZS, yTop = lerp(YG + 2.0, yd(WTD + 0.3) + L, f); slugR.scale.y = L; slugR.position.set(WX, yTop - L / 2, 0); seg(cord, WX, YG + 2.36, 0, WX, yTop, 0); }
  function model(G, rising) {
    const f = Fm(), Kt = f.K * (X.p.skin === "clog" ? 0.25 : 1), sg = Math.sqrt(GG / G.Lwc), CD = G.rce * G.rce * G.lnR / (2 * G.LeS * Kt) * sg;
    const fr = f.frac ?? (G.across && G.pack ? (rising ? 0.18 : 0.32) : 0), T0 = CD / sg;
    return { Kt, CD, sg, fr, T1: T0 / 9, H: (t) => (1 - fr) * slugW(CD, t * sg) + fr * Math.exp(-t / Math.max(1e-3, T0 / 9)) };
  }
  function startTest(rising) {
    if (test) { X.note("Туршилт явагдаж байна", true); return; }
    const G = geo(), M = model(G, rising), R = rng(hashS(X.p.form + X.p.rc + X.p.Le + X.p.rw + X.p.V + X.p.logger + X.p.pos + X.p.skin) + nTest * 977 + (rising ? 5 : 0));
    const H0e = (+X.p.V / 1000) / (Math.PI * G.rc * G.rc), H0 = H0e * (1 + 0.03 * gaussR(R)) * (rising ? -1 : 1);
    let Tend = 0.5; for (let t = 0.5; t < 1e6; t *= 1.08) { let mx = 0; for (let k = 0; k < 6; k++) mx = Math.max(mx, Math.abs(M.H(t * (1 + k * 0.04)))); if (mx < 0.015) { Tend = t; break; } Tend = t; }
    const fs = +X.p.logger, ph = R() / fs, samples = [];
    for (let t = ph, k = 0; t <= Tend * 1.15 && samples.length < 900; k++) { samples.push([t, H0 * M.H(t) + 0.001 * gaussR(R)]); t = samples.length < 400 ? t + 1 / fs : Math.max(t + 1 / fs, t * 1.025); }
    test = { rising, H0, H0e, M, samples, k: 0, t: 0, Tend, sf: Math.max(Tend / 9, 0.5), n: ++nTest, G };
    win = 0; fit = null; X.plotClear(); X.chartCfg({ logy: M.CD >= 2, y: M.CD >= 2 ? "H/H₀ (лог)" : "H/H₀", yr: M.CD >= 2 ? [0.01, 1] : [-1, 1] });
    X.step(1); X.step(rising ? 3 : 2);
  }
  function doFit() {
    const T_ = test || tests[tests.length - 1]; if (!T_ || !T_.done) { X.note("Туршилт дуусаагүй байна", true); return; }
    const G = T_.G, pts = T_.samples.filter((p) => p[0] > 0).map((p) => [p[0], p[1] / T_.H0m]), osc = T_.M.CD < 2 && !T_.M.fr && pts.some((p) => p[1] < -0.05);
    let r;
    if (osc) {
      const pk = []; for (let i = 1; i < pts.length - 1; i++) { const a = Math.abs(pts[i][1]); if (a > Math.abs(pts[i - 1][1]) && a >= Math.abs(pts[i + 1][1]) && a > 0.02) pk.push([pts[i][0], Math.log(a)]); }
      const f = pk.length >= 2 ? X.linfit(pk) : null;
      if (!f || f.a >= 0) { r = { osc, err: "Хэлбэлзлийн оргилыг ялгаж чадсангүй — бүртгэгчийн давтамж бага (алиасинг)" }; }
      else { const CD = -2 * f.a / Math.sqrt(GG / G.Lwc), K = G.rce * G.rce * G.lnR * Math.sqrt(GG / G.Lwc) / (2 * G.LeS * CD); r = { osc, CD, Kbr: K, Kh: null, slope: f.a, T0: null, n: pk.length }; }
    } else {
      const [hi, lo] = WINS[win], sel = pts.filter((p) => p[1] <= hi && p[1] >= lo && p[1] > 0);
      if (sel.length < 3) { r = { err: `Цонхонд (${hi}–${lo}) цэг хангалтгүй (${sel.length}) — бүртгэгчийн давтамжийг нэмнэ` }; }
      else { const f = X.linfit(sel.map((p) => [p[0], Math.log(p[1])])), t37 = (Math.log(0.37) - f.b) / f.a;
        const Kbr = G.rce * G.rce * G.lnR / (2 * G.LeS) * (-f.a), Kh = G.rce * G.rce * Math.log(G.LeS / G.rw) / (2 * G.LeS * t37);
        r = { osc, slope: f.a, b: f.b, T0: t37, Kbr, Kh, r2: f.r2, n: sel.length }; X.plotSet(1, [[0, Math.exp(f.b)], [Math.min(T_.Tend, -4.6 / f.a), Math.exp(f.b + f.a * Math.min(T_.Tend, -4.6 / f.a))]].map((p) => [+p[0].toPrecision(5), +p[1].toPrecision(5)])); }
    }
    fit = r; T_.fit = r;
    if (r.err) { X.result("⚠️ " + r.err); return; }
    X.step(4); X.step(5);
    const ratio = r.Kh ? r.Kh / r.Kbr : null, kt = Fm().K;
    X.result((r.osc ? `Хэлбэлзэлт (дутуу унтралт) хариу: оргилуудын ln|H/H₀| – t налуу ${r.slope.toFixed(4)} с⁻¹ → C<sub>D</sub> = ${r.CD.toFixed(3)} → <b>K = ${sci(r.Kbr)} м/с</b> (${nf(r.Kbr * 86400, 1)} м/хон, Батлер–Спрингер–Гелхар). Хворслевын арга хэрэглэгдэхгүй.` :
      `Цонх «${WINS[win][2]}» (${r.n} цэг, R² = ${r.r2.toFixed(4)}): налуу ${r.slope.toExponential(3)} с⁻¹, T₀ = <b>${nf(r.T0, r.T0 < 10 ? 2 : 0)} с</b>. Хворслев: K = r<sub>c</sub>²·ln(L<sub>e</sub>/R)/(2L<sub>e</sub>T₀) = <b>${sci(r.Kh)} м/с</b>; Бауэр–Райс: ln(R<sub>e</sub>/r<sub>w</sub>) = ${G.lnR.toFixed(3)} → <b>K = ${sci(r.Kbr)} м/с</b> (${nf(r.Kbr * 86400, 3)} м/хон); харьцаа K<sub>H</sub>/K<sub>BR</sub> = ${ratio.toFixed(2)}.`) +
      (G.LeS / G.rw < 8 ? " ⚠️ L<sub>e</sub>/R < 8 — Хворслевын нөхцөл хангагдахгүй." : "") + (X.p.skin === "clog" ? " Бөглөрсөн скин — слаг-тест зөвхөн цооногийн ойр бүсийг «хардаг» тул K дутуу гарна." : "") + (win === 2 && T_.M.fr ? " ⚠️ Эхний огцом хэсэг нь шүүрийн дүүргэгч/ан цавын шавхагдал — хоёр дахь шулууныг сонгоно." : "") +
      ` (Загварын жинхэнэ K = ${sci(kt)} м/с.)`);
    X.sync();
  }
  function record() {
    const T_ = tests[tests.length - 1]; if (!T_ || !T_.fit || T_.fit.err) { X.note("Эхлээд «Тооцоолох»", true); return; }
    const r = T_.fit; X.row([`${T_.n}. ${T_.rising ? "өгсөх (rising)" : "буух (falling)"}`, Math.abs(T_.H0m).toFixed(3), r.T0 ? r.T0.toPrecision(4) : "—", r.Kh ? sci(r.Kh) : "—", sci(r.Kbr), r.osc ? `хэлбэлзэлт, C_D=${r.CD.toFixed(2)}` : `${WINS[win][2].split(":")[0]}, ${X.p.logger} Гц`]);
  }
  function drawLap() {
    lap.scr.set((c, W, H) => {
      const T_ = test || tests[tests.length - 1]; txt(c, "H/H₀ – t", 12, 18, { f: F(18, 800), c: "#7dffb2" });
      if (!T_) { txt(c, "Саваа дүрэхэд бичлэг эхэлнэ", W / 2, H / 2, { f: F(18, 700), c: "#94a3b8", a: "center" }); return; }
      const shown = T_.samples.slice(0, T_.done ? T_.samples.length : T_.k), osc = T_.M.CD < 2;
      gplot(c, 4, 26, W - 8, H - 30, [{ pts: shown.map((p) => [p[0], osc ? p[1] / T_.H0 : Math.max(1e-3, p[1] / T_.H0)]), c: "#22d3ee", w: 2, dots: 2 }], { xr: [0, T_.Tend], yr: osc ? [-1, 1] : [0.01, 1], logy: !osc, fs: 12, bg: "#0f172a" });
    });
  }
  const I = {
    title: "Гидравлик туршилт: слаг-тест (түвшин сэргээх экспресс туршилт) — Хворслев, Бауэр–Райсын арга",
    goal: "Ажиглалтын цооногт саваа (slug) дүрж/татаж түвшнийг агшин зуур өөрчлөн <b>түвшин сэргэх явц</b>-ыг даралтын мэдрэгчээр бичиж, хагас логарифм шулуунаас <b>Хворслев</b> ба <b>Бауэр–Райс</b>-ын аргаар шүүрэлтийн коэффициент K-г тодорхойлох; шүүрийн дүүргэгчийн нөлөө (хос шулуун), өндөр нэвчилттэй давхаргын хэлбэлзэлт хариуг таньж, шавхалтын туршилтын үр дүнтэй харьцуулах.",
    kit: ["Ажиглалтын цооног (яндан Ø50–100 мм, шүүрийн урт 1–6 м)", "Битүү PVC саваа (slug) утастай", "Даралтын мэдрэгч-бүртгэгч (1–10 Гц)", "Түвшин хэмжигч", "Зөөврийн компьютер", "Цооногийн бүтцийн паспорт"],
    theory: "<p>Хэвийн болгосон түвшин <b>H/H₀ – t</b> хагас лог масштабд шулуун (хэт унтралттай хариу). Анхны шилжилт <b>H₀ = V<sub>slug</sub>/(π·r<sub>c</sub>²)</b> (±10 % шалгана).</p>" +
      "<p><b>Хворслев:</b> K = r<sub>c</sub>²·ln(L<sub>e</sub>/R)/(2·L<sub>e</sub>·T₀), T₀ — H/H₀ = 0.37 болох хугацаа (L<sub>e</sub>/R &gt; 8 үед).</p>" +
      "<p><b>Бауэр–Райс:</b> K = r<sub>c</sub>²·ln(R<sub>e</sub>/r<sub>w</sub>)/(2·L<sub>e</sub>)·(1/t)·ln(H₀/H<sub>t</sub>); бүрэн бус нэвтэрсэн цооногт ln(R<sub>e</sub>/r<sub>w</sub>) = [1.1/ln(L<sub>w</sub>/r<sub>w</sub>) + (A + B·ln((D − L<sub>w</sub>)/r<sub>w</sub>))/(L<sub>e</sub>/r<sub>w</sub>)]⁻¹ (A, B — L<sub>e</sub>/r<sub>w</sub>-ийн муруйгаас). Шүүр усны түвшнийг огтолж байвал яндангийн үр ашигт радиус <b>r<sub>ce</sub> = √(r<sub>c</sub>² + n·(r<sub>w</sub>² − r<sub>c</sub>²))</b>.</p>" +
      "<p><b>Хос шулуун:</b> эхний огцом хэсэг — шүүрийн дүүргэгчийн шавхагдал; хоёр дахь хэсгийг ашиглана (Батлер: H/H₀ 0.15–0.30). <b>Өндөр K</b> (хайрга): усны баганын инерциэс хэлбэлзэлт (дутуу унтралт) хариу — K-г унтралтаас (Батлер, Спрингер–Гелхар) олно: C<sub>D</sub> = r<sub>c</sub>²·ln(R<sub>e</sub>/r<sub>w</sub>)/(2L<sub>e</sub>K)·√(g/L).</p>" +
      "<p>Ердийн K (м/с): тоосонцор 10⁻⁸–10⁻⁶, нарийн элс 10⁻⁵, бүдүүн элс 10⁻⁴–10⁻³, хайрга 10⁻³–10⁻². Слаг-тест шүүрийн орчмын ~1 м-ийг минутад «хардаг», шавхалтын туршилт (Тейс, Купер–Жейкоб) хэдэн зуун метрийг хоногоор дундажилна — зөрүү хэвийн.</p>",
    safety: "Цооногт гадны зүйл унагахгүй, саваа, утсыг бохирдуулахгүй (халдваргүйжүүлэх); цооногийн амыг тагласан байх; цахилгаан хэрэгслийг чийгнээс хамгаалах.",
    steps: ["Статик түвшин, цооногийн бүтцийн хэмжээсийг бүртгэнэ", "Даралтын мэдрэгчийг усны түвшнээс доош суулгаж бичлэг эхлүүлнэ", "Савааг хурдан дүрж (falling head) түвшин сэргэхийг хүлээнэ", "Савааг татаж (rising head) давтана", "lg(H/H0)–t графикт шулуун хэсгийг сонгоно", "Хворслев, Бауэр–Райсаар K-г тооцож харьцуулна"],
    params: [
      { k: "form", n: "Уст давхарга", opts: Object.entries(SFORM).map(([k, v]) => [k, v.n]), v: "fsand" },
      { k: "rc", n: "Яндангийн радиус r_c", u: "мм", min: 25, max: 75, step: 1, v: 25 },
      { k: "Le", n: "Шүүрийн урт L_e", u: "м", min: 0.5, max: 6, step: 0.1, v: 3 },
      { k: "rw", n: "Цооногийн радиус r_w", u: "мм", min: 40, max: 150, step: 1, v: 75 },
      { k: "V", n: "Савааны эзэлхүүн", u: "л", min: 0.5, max: 5, step: 0.1, v: 1.5 },
      { k: "pos", n: "Шүүрийн байрлал", opts: [["sub", "Бүрэн усанд"], ["wt", "Усны түвшнийг огтолсон"]], v: "sub" },
      { k: "pack", n: "Шүүрийн дүүргэгч (элс-хайрга)", bool: true, v: true },
      { k: "logger", n: "Бүртгэгчийн давтамж", opts: [["0.2", "0.2 Гц"], ["1", "1 Гц"], ["10", "10 Гц"]], v: "1" },
      { k: "skin", n: "Цооногийн скин", opts: [["none", "Байхгүй"], ["clog", "Бөглөрсөн"]], v: "none" },
    ],
    actions: [{ k: "ins", n: "Саваа дүрэх (falling)", pri: true, icon: "play" }, { k: "rem", n: "Саваа татах (rising)", icon: "play" }, { k: "pick", n: "Шулуун сонгох (цонх)", icon: "play" }, { k: "fit", n: "Тооцоолох", icon: "play" }, { k: "rep", n: "Давтах", icon: "reset" }, { k: "rec", n: "Бүртгэх", icon: "play" }],
    chart: { x: "t, с", y: "H/H₀ (лог)", type: "both", logy: true, yr: [0.01, 1], series: [{ n: "бүртгэгч", c: "#2563eb" }, { n: "тааруулсан шулуун", c: "#e11d48" }] },
    cols: ["Туршилт", "H0, м", "T0, с", "K Хворслев, м/с", "K Бауэр–Райс, м/с", "Тайлбар"],
    view: { pos: [0.6, 5.6, 12.4], target: [0.2, 3.0, -0.4] },
    reset() { test = null; tests = []; fit = null; slugIn = false; win = 0; strataTex(); buildWell(); slugGeo(); setLevel(0); X.plotClear(); X.result(null); drawLap(); X.step(0); },
    onParam(k) {
      if (test) { X.note("Туршилт дуусахыг хүлээнэ үү", true); }
      if (k === "form") strataTex();
      if (["rc", "Le", "rw", "pos", "pack"].includes(k)) buildWell();
      if (k === "rc" || k === "V") slugGeo();
      if (k === "rw" && +X.p.rw / 1000 < +X.p.rc / 1000 + 0.01) X.note("r_w нь r_c-ээс том байх ёстой (дүүргэгчийн зай)", true);
    },
    onAction(k) {
      if (k === "ins") { if (slugIn) { X.note("Саваа аль хэдийн цооногт байна — «татах»", true); return; } startTest(false); if (test) slugIn = true; }
      else if (k === "rem") { if (!slugIn) { X.note("Эхлээд савааг дүрнэ", true); return; } if (test) { X.note("Түвшин сэргэхийг хүлээнэ үү", true); return; } startTest(true); if (test) slugIn = false; }
      else if (k === "pick") { win = (win + 1) % WINS.length; X.note(WINS[win][2]); if ((test && test.done) || tests.length) doFit(); }
      else if (k === "fit") doFit();
      else if (k === "rep") { if (test) return; if (slugIn) { slugIn = false; placeSlug(0); } fit = null; X.plotClear(); X.result(null); X.note("Статик түвшин сэргэсэн — дахин туршина"); }
      else if (k === "rec") record();
    },
    tick(dt, t) {
      if (test && !test.done) {
        test.t += dt * test.sf; const T_ = test;
        while (T_.k < T_.samples.length && T_.samples[T_.k][0] <= T_.t) { const p = T_.samples[T_.k++]; if (T_.M.CD >= 2 ? p[1] / T_.H0 > 0.005 : true) X.plot(0, +p[0].toPrecision(5), +(p[1] / T_.H0).toPrecision(4)); }
        setLevel(T_.H0 * T_.M.H(Math.max(0, T_.t)));
        if (T_.t >= T_.Tend * 1.15) { T_.done = true; T_.H0m = T_.samples.reduce((a, p) => Math.abs(p[1]) > Math.abs(a) ? p[1] : a, 0); tests.push(T_); test = null; setLevel(0); drawLap(); X.note(`Туршилт ${T_.n} дууслаа: ${T_.Tend < 120 ? nf(T_.Tend, 1) + " с" : nf(T_.Tend / 60, 1) + " мин"} (бодит хугацаа)`); doFit(); }
        if (t - lastLap > 0.25) { lastLap = t; drawLap(); }
      }
      const f = slugIn ? 1 : 0; const cur = slugR.userData.f ?? 0, nf_ = cur + (f - cur) * Math.min(1, dt * 6); slugR.userData.f = nf_; placeSlug(nf_);
      // формацийн бөөмс: шүүрийн орчимд радиаль урсгал
      const G = g0 && geo(), rw = rS(G.rw) + 0.05, yt = yd(Math.max(G.top, WTD)), yb = yd(G.bot), vel = test ? -Math.sign(disp) : 0;
      for (let i = 0; i < NPP; i++) { const p = PPa[i]; p.r = (p.r + vel * dt * 0.5 + 1) % 1; const rr_ = rw + p.r * 1.1, x = WX + p.s * rr_, y = lerp(yb, yt, p.y);
        _m4.makeTranslation(x, y, 0.02); if (!test) _m4.makeScale(0, 0, 0); pim.setMatrixAt(i, _m4); }
      pim.instanceMatrix.needsUpdate = true;
      setL(lblH, test ? `ΔH = ${(disp * 100).toFixed(1)} см · t = ${nf(test.t, test.t < 100 ? 1 : 0)} с` : `ΔH = 0 (статик)`);
    },
    read() {
      const T_ = test || tests[tests.length - 1], r = (T_ && T_.fit) || fit, G = geo();
      return [["Түвшний шилжилт ΔH", (disp * 100).toFixed(1), "см"], ["H₀ хэмжсэн / хүлээгдэх", T_ ? `${Math.abs(T_.H0m ?? T_.H0).toFixed(3)} / ${T_.H0e.toFixed(3)}` : `— / ${((+X.p.V / 1000) / (Math.PI * G.rc * G.rc)).toFixed(3)}`, "м"],
        ["T₀", r && r.T0 ? nf(r.T0, r.T0 < 10 ? 2 : 0) : "—", "с"], ["Налуу", r && r.slope ? r.slope.toExponential(3) : "—", "с⁻¹"], ["K Хворслев", r && r.Kh ? `${sci(r.Kh)} (${nf(r.Kh * 86400, 2)} м/хон)` : "—", "м/с"], ["K Бауэр–Райс", r && r.Kbr ? `${sci(r.Kbr)} (${nf(r.Kbr * 86400, 2)} м/хон)` : "—", "м/с"],
        ["K_H/K_BR", r && r.Kh ? (r.Kh / r.Kbr).toFixed(2) : "—"], ["Хариуны төрөл", T_ ? (T_.M.CD < 2 ? `хэлбэлзэлт (C_D = ${T_.M.CD.toFixed(2)})` : T_.M.fr ? "хос шулуун" : "хэт унтралт") : "—"], ["ln(R_e/r_w)", G.lnR.toFixed(3)],
        ["Давтагдал (rising/falling)", (() => { const a = tests.filter((q) => q.fit && !q.fit.err), fa = a.filter((q) => !q.rising).pop(), ri = a.filter((q) => q.rising).pop(); return fa && ri ? (ri.fit.Kbr / fa.fit.Kbr).toFixed(2) : "—"; })()]];
    },
    busy: () => !!test,
    snap: () => ({ slugIn, win }),
    load(s) { if (!s) return; slugIn = !!s.slugIn; win = +s.win || 0; },
    dispose() { stTex?.dispose(); },
  };
  return I;
};

/* ======================= model — 2D төгсгөлөг ялгаврын урсгалын загвар (MODFLOW зарчим) ======================= */
// Хувилбарууд: талбайн хэмжээ L×W (м), анхдагч параметр, далд «жинхэнэ» K (бүс 1, 2) ба тэжээмж (калибровкийн ажиглалт үүсгэнэ)
const MSCN = {
  valley: { n: "Голын хөндийн ус хангамжийн эх үүсвэр (Туул маягийн)", sh: "Голын хөндий", L: 6000, W: 4000, K1: 80, K2: 5, R: 15, Sy: 0.15, nw: 3, Q: 5000, Kt: [200, 0.8], Rt: 25, seed: 11 },
  gobi: { n: "Говийн битүү сав газрын гүний уст давхарга", sh: "Говийн сав", L: 30000, W: 20000, K1: 10, K2: 1, R: 3, Sy: 0.08, nw: 4, Q: 5000, Kt: [6, 0.6], Rt: 2.5, seed: 23 },
  mine: { n: "Ил уурхайн ус шавхалт", sh: "Уурхай", L: 6000, W: 4000, K1: 30, K2: 0.5, R: 10, Sy: 0.05, nw: 4, Q: 2500, Kt: [45, 0.25], Rt: 6, seed: 37 },
};
const CRIV = { low: [0.5, "бага (K_b·W/M = 0.5 м/хон)"], med: [5, "дунд (5 м/хон)"], high: [50, "их (50 м/хон)"] };
const vrV = (u) => 0.46 + 0.07 * Math.sin(TAU * u * 1.1 + 0.6); // голын голдиролын v(u)
function mCand(key) {
  if (key === "valley") return [[0.32, 0.05], [0.45, -0.06], [0.58, 0.05], [0.7, -0.05], [0.22, -0.06], [0.82, 0.06], [0.5, -0.32], [0.4, 0.36]].map(([u, d]) => [u, vrV(u) + d]);
  if (key === "gobi") return [[0.36, 0.52], [0.46, 0.62], [0.5, 0.42], [0.6, 0.56], [0.3, 0.38], [0.42, 0.72], [0.56, 0.3], [0.66, 0.46]];
  const out = []; for (let a = 0; a < 8; a++) { const t = a / 8 * TAU + 0.3; out.push([0.55 + 780 * Math.cos(t) / 6000, 0.52 + 780 * Math.sin(t) / 4000]); } return out;
}
// Тор: act 0 — идэвхгүй, 1 — идэвхтэй, 2 — тогтмол түвшин (Дирихле); j = 0 — урд (өмнөд) мөр
function mGrid(key, nx, ny) {
  const S = MSCN[key], n = nx * ny, dx = S.L / nx;
  const G = { key, nx, ny, n, dx, w: 1.7, A: dx * dx, L: S.L, W: S.W, act: new Int8Array(n), zone: new Uint8Array(n), het: new Float32Array(n), zb: new Float32Array(n), zt: new Float32Array(n), chH: new Float32Array(n),
    rivAt: new Int32Array(n).fill(-1), drnAt: new Int32Array(n).fill(-1), pitAt: new Int32Array(n).fill(-1), mask: new Uint8Array(n), riv: [], drn: [], pit: [], obs: [] };
  const hn = vnoise(rng(S.seed), 6, 4), tn = vnoise(rng(S.seed + 5), 9, 6);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, u = (i + 0.5) / nx, v = (j + 0.5) / ny, t = tn(u * 9, v * 6) - 0.5;
    G.het[k] = Math.exp(1.2 * (hn(u * 6, v * 4) - 0.5));
    if (key === "valley") {
      const st = 1312 - 12 * u, d = Math.abs(v - vrV(u)) * S.W, z1 = d < 1080;
      G.act[k] = 1; G.zone[k] = z1 ? 1 : 2;
      G.zt[k] = st + 2.2 + 0.006 * d + 4 * t * Math.min(1, d / 400);
      G.zb[k] = st - 32 + (z1 ? 0 : 0.012 * (d - 1080));
      if ((i === 0 || i === nx - 1) && z1) { G.act[k] = 2; G.chH[k] = st + 0.0004 * d; }
    } else if (key === "gobi") {
      const r2 = ((u - 0.5) / 0.47) ** 2 + ((v - 0.5) / 0.44) ** 2, dp = Math.hypot(u - 0.74, (v - 0.42) * 0.67);
      G.zt[k] = 1130 + 25 * r2 + 80 * dp + 6 * t + (r2 > 1 ? 90 * (r2 - 1) : 0);
      if (r2 < 1) { G.act[k] = 1; G.zone[k] = ((u - 0.47) / 0.32) ** 2 + ((v - 0.5) / 0.27) ** 2 < 1 ? 1 : 2; G.zb[k] = G.zt[k] - 160 - 70 * (1 - r2); }
      else { G.act[k] = 0; G.zone[k] = 2; G.zb[k] = G.zt[k]; G.mask[k] = 1; }
    } else {
      const z1 = Math.abs(v - (0.2 + 0.55 * u)) < 0.09;
      G.act[k] = 1; G.zone[k] = z1 ? 1 : 2; G.zt[k] = 1290 - 14 * u + 10 * v + 8 * t; G.zb[k] = G.zt[k] - 180;
      if (i === 0) { G.act[k] = 2; G.chH[k] = 1262; } else if (i === nx - 1) { G.act[k] = 2; G.chH[k] = 1248; }
    }
  }
  if (key === "valley") { let jp = -1;
    for (let i = 0; i < nx; i++) { const u = (i + 0.5) / nx, jr = clamp(Math.round(vrV(u) * ny - 0.5), 0, ny - 1), a = jp < 0 ? jr : jp;
      for (let j = Math.min(a, jr); j <= Math.max(a, jr); j++) { const k = j * nx + i; if (G.act[k] !== 1 || G.rivAt[k] >= 0) continue; const st = 1312 - 12 * u; G.rivAt[k] = G.riv.length; G.riv.push({ k, i, j, st, bot: st - 1.5, len: dx * (j === jr ? 1 : 0.6) }); }
      jp = jr; } }
  for (let k = 0; k < n; k++) { if (G.act[k] !== 1) continue; const i = k % nx, j = (k / nx) | 0, u = (i + 0.5) / nx, v = (j + 0.5) / ny;
    if (key === "gobi" && ((u - 0.74) / 0.08) ** 2 + ((v - 0.42) / 0.075) ** 2 < 1) { G.drnAt[k] = G.drn.length; G.drn.push({ k, el: G.zt[k] - 1.0, C: G.A * 1e-3 }); }
    if (key === "mine") { const dm = Math.hypot((u - 0.55) * S.L, (v - 0.52) * S.W); if (dm < 540) { G.pitAt[k] = G.pit.length; G.pit.push({ k, el: G.zt[k] - 100 + 45 * (dm / 540) ** 2, C: G.A * 0.01 }); } } }
  const R = rng(S.seed + 9);
  for (let tries = 0; G.obs.length < 10 && tries < 4000; tries++) { const u = 0.06 + R() * 0.88, v = 0.08 + R() * 0.84, i = Math.floor(u * nx), j = Math.floor(v * ny), k = j * nx + i;
    if (G.act[k] !== 1 || G.rivAt[k] >= 0 || G.drnAt[k] >= 0 || G.pitAt[k] >= 0) continue; if (G.obs.some((o) => Math.hypot(o.u - u, (o.v - v) * 0.67) < 0.13)) continue; G.obs.push({ u, v, k, i, j, h: 0 }); }
  return G;
}
function mP(G, o) {
  const n = G.n, Kc = new Float64Array(n), wq = new Float64Array(n);
  for (let k = 0; k < n; k++) Kc[k] = (G.zone[k] === 1 ? o.K1 : o.K2) * (o.het ? G.het[k] : 1);
  for (const k of o.wells || []) wq[k] += o.Q;
  return { Kc, wq, R: (o.R || 0) / 1000 / 365, stg: o.stg || 0, cr: o.cr ?? 5, pit: !!o.pit, Sy: o.Sy || 0.15, dt: 0, hOld: null, T: new Float64Array(n), o };
}
function mInit(G) { const h = new Float64Array(G.n); for (let k = 0; k < G.n; k++) h[k] = G.act[k] === 2 ? G.chH[k] : G.act[k] ? (G.key === "valley" ? G.zt[k] - 2.5 : G.key === "gobi" ? 1140 : 1255) : G.zb[k]; return h; }
// Блок-төвт ялгавар, SOR: h = [ΣC·h_nb + R·ΔxΔy − Q + (S·ΔxΔy/Δt)·h_old + гол/дрен]/[ΣC + …]; T = K·(h − z_bot) (даралтгүй)
function mSolve(G, P, h, o = {}) {
  const { nx, n, act, zb } = G, Kc = P.Kc, T = P.T, w = o.w ?? G.w, tol = o.tol ?? 1e-4, maxIt = o.maxIt ?? 4000, sA = P.dt > 0 ? P.Sy * G.A / P.dt : 0, rA = P.R * G.A, ho = P.hOld;
  let dmax = 0;
  for (let it = 0; it < maxIt; it++) {
    for (let k = 0; k < n; k++) if (act[k]) T[k] = Kc[k] * Math.max(h[k] - zb[k], 1.0);
    dmax = 0;
    for (let k = 0; k < n; k++) {
      if (act[k] !== 1) continue;
      const i = k % nx, tk = T[k]; let num = rA - P.wq[k], den = 0, m, c;
      if (i > 0 && act[m = k - 1]) { c = 2 * tk * T[m] / (tk + T[m]); num += c * h[m]; den += c; }
      if (i < nx - 1 && act[m = k + 1]) { c = 2 * tk * T[m] / (tk + T[m]); num += c * h[m]; den += c; }
      if (k >= nx && act[m = k - nx]) { c = 2 * tk * T[m] / (tk + T[m]); num += c * h[m]; den += c; }
      if (k + nx < n && act[m = k + nx]) { c = 2 * tk * T[m] / (tk + T[m]); num += c * h[m]; den += c; }
      const r = G.rivAt[k]; if (r >= 0) { const R_ = G.riv[r], st = R_.st + P.stg, cr = P.cr * R_.len; if (h[k] > R_.bot) { num += cr * st; den += cr; } else num += cr * (st - R_.bot); }
      const d = G.drnAt[k]; if (d >= 0) { const D_ = G.drn[d]; if (h[k] > D_.el) { num += D_.C * D_.el; den += D_.C; } }
      if (P.pit) { const p = G.pitAt[k]; if (p >= 0) { const Pt = G.pit[p]; if (h[k] > Pt.el) { num += Pt.C * Pt.el; den += Pt.C; } } }
      if (sA) { num += sA * ho[k]; den += sA; }
      if (den <= 0) continue;
      const hn = h[k] + w * (num / den - h[k]), dd = Math.abs(hn - h[k]); if (dd > dmax) dmax = dd; h[k] = hn;
    }
    if (dmax < tol) return { it: it + 1, conv: true, dmax };
    if (!Number.isFinite(dmax)) break;
  }
  return { it: maxIt, conv: false, dmax };
}
// Усны баланс (м³/хон)
function mBudget(G, P, h) {
  const { nx, n, act, zb } = G, b = { rch: 0, rivIn: 0, rivOut: 0, chIn: 0, chOut: 0, drn: 0, pit: 0, wel: 0, stoIn: 0, stoOut: 0 }, Kc = P.Kc, Tk = (k) => Kc[k] * Math.max(h[k] - zb[k], 1.0), rA = P.R * G.A;
  for (let k = 0; k < n; k++) {
    if (act[k] === 1) {
      b.rch += rA; b.wel += P.wq[k];
      const r = G.rivAt[k]; if (r >= 0) { const R_ = G.riv[r], st = R_.st + P.stg, cr = P.cr * R_.len, q = cr * (st - Math.max(h[k], R_.bot)); if (q > 0) b.rivIn += q; else b.rivOut -= q; }
      const d = G.drnAt[k]; if (d >= 0 && h[k] > G.drn[d].el) b.drn += G.drn[d].C * (h[k] - G.drn[d].el);
      if (P.pit) { const p = G.pitAt[k]; if (p >= 0 && h[k] > G.pit[p].el) b.pit += G.pit[p].C * (h[k] - G.pit[p].el); }
      if (P.dt > 0) { const s = P.Sy * G.A * (P.hOld[k] - h[k]) / P.dt; if (s > 0) b.stoIn += s; else b.stoOut -= s; }
    } else if (act[k] === 2) {
      const i = k % nx, t0 = Tk(k);
      for (const m of [i > 0 ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, k - nx, k + nx]) { if (m < 0 || m >= n || act[m] !== 1) continue; const tm = Tk(m), q = 2 * t0 * tm / (t0 + tm) * (h[k] - h[m]); if (q > 0) b.chIn += q; else b.chOut -= q; }
    }
  }
  b.in = b.rch + b.rivIn + b.chIn + b.stoIn; b.out = b.wel + b.rivOut + b.chOut + b.drn + b.pit + b.stoOut; b.err = 200 * (b.in - b.out) / ((b.in + b.out) || 1);
  return b;
}
// Шавхсан усны эх үүсвэр (суурь B ↔ шавхалттай P): голоос, бусад ялгарлыг барьсан (тэжээмжээс), нөөцөөс
function capFr(B, P) { const Qt = P.wel + P.pit; if (!(Qt > 0) || !B) return null;
  return { Qt, riv: ((P.rivIn - P.rivOut) - (B.rivIn - B.rivOut)) / Qt * 100, oth: ((P.chIn - P.chOut - P.drn) - (B.chIn - B.chOut - B.drn)) / Qt * 100, sto: (P.stoIn - P.stoOut) / Qt * 100 }; }
// Нүүрний бодит хурд (Поллок): v = −K·∇h/n_e (м/хон)
function mFaces(G, P, h, ne) {
  const { nx, ny, dx, act } = G, Kc = P.Kc, qx = new Float64Array((nx + 1) * ny), qy = new Float64Array(nx * (ny + 1)), Kh = (a, b) => 2 * Kc[a] * Kc[b] / (Kc[a] + Kc[b]);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1; if (act[a] && act[b]) qx[j * (nx + 1) + i + 1] = Kh(a, b) * (h[a] - h[b]) / dx / ne; }
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx; i++) { const a = j * nx + i, b = a + nx; if (act[a] && act[b]) qy[(j + 1) * nx + i] = Kh(a, b) * (h[a] - h[b]) / dx / ne; }
  return { qx, qy };
}
function mVel(G, F, x, y, out) { const nx = G.nx, i = clamp(Math.floor(x), 0, nx - 1), j = clamp(Math.floor(y), 0, G.ny - 1), fx = x - i, fy = y - j;
  out[0] = lerp(F.qx[j * (nx + 1) + i], F.qx[j * (nx + 1) + i + 1], fx) / G.dx; out[1] = lerp(F.qy[j * nx + i], F.qy[(j + 1) * nx + i], fy) / G.dx; return out; }
const _vv = [0, 0];
// Бөөмийн мөрдөлт (RK2), dir = −1 — буцаан (худгаас эх үүсвэр рүү), +1 — урагш; координат нүдний нэгжээр
function mTrack(G, F, P, h, x, y, dir, tmax, k0, o = {}) {
  const pts = o.pts ? [x, y, 0] : null, stp = o.stp || 0.2; let t = 0, end = "хугацааны хязгаар";
  for (let n = 0; n < (o.max || 900); n++) {
    mVel(G, F, x, y, _vv); const sp_ = Math.hypot(_vv[0], _vv[1]); if (sp_ < 1e-7) { end = "зогсонги цэг (хуваагч)"; break; }
    const dt = Math.min(stp / sp_, tmax - t), xm = x + dir * _vv[0] * dt / 2, ym = y + dir * _vv[1] * dt / 2; mVel(G, F, xm, ym, _vv);
    x += dir * _vv[0] * dt; y += dir * _vv[1] * dt; t += dt;
    if (x < 0 || y < 0 || x >= G.nx || y >= G.ny) { end = "загварын хил"; break; }
    const k = (y | 0) * G.nx + (x | 0); if (pts) pts.push(x, y, t);
    if (!G.act[k]) { end = "урсгалгүй хил"; break; }
    if (G.act[k] === 2) { end = "тогтмол түвшний хил"; break; }
    if (k !== k0) { if (G.rivAt[k] >= 0) { end = "гол"; break; } if (dir > 0 && P.wq[k] > 0) { end = "худаг"; break; } if (G.drnAt[k] >= 0 || (P.pit && G.pitAt[k] >= 0)) { end = "ялгарлын бүс (дрен)"; break; } }
    if (t >= tmax) break;
  }
  return { pts, t, end, x, y };
}
const hBil = (G, f, a, b) => { const i = clamp(Math.floor(a), 0, G.nx - 2), j = clamp(Math.floor(b), 0, G.ny - 2), fx = clamp(a - i, 0, 1), fy = clamp(b - j, 0, 1), nx = G.nx;
  return lerp(lerp(f[j * nx + i], f[j * nx + i + 1], fx), lerp(f[(j + 1) * nx + i], f[(j + 1) * nx + i + 1], fx), fy); };

GE.model = (X) => {
  const scn = () => MSCN[X.p.scn] || MSCN.valley;
  const BW = 9.0, BD = 6.0, MX = -1.75, MZ = -0.15, YB = 0.32, HT = 1.75;
  let EB = 0, VS = 0.03;
  const PX = (u) => MX - BW / 2 + u * BW, PZ = (v) => MZ + BD / 2 - v * BD, PY = (e) => YB + (e - EB) * VS;
  /* ---- тогтмол 3D ---- */
  const plinth = X.add(X.rbox(BW + 0.36, YB, BD + 0.36, 0.05, "#334155", { r: 0.6 }), MX, 0, MZ); X.tag(plinth, "Ширээн дээрх уст давхаргын загвар (масштаб: хэвтээ 1 : L/0.9 м, босоо томруулсан)");
  const HL = lut(X, [[0, "#1e3a8a"], [0.28, "#2563eb"], [0.5, "#0891b2"], [0.72, "#16a34a"], [0.88, "#ca8a04"], [1, "#ea580c"]]);
  const cDry = X.col("#a3a3a3"), cSand = X.col("#d8c08e"), cRock = X.col("#8b8178"), cSat = X.col("#7c97ab"), cBed = X.col("#57534e");
  const wtM = own(X, "#ffffff", { vc: true, side: 1, r: 0.35 }), gdM = own(X, "#ffffff", { vc: true, side: 1, r: 0.95, op: 0.16 }), skM = own(X, "#ffffff", { vc: true, side: 1, r: 0.9 });
  [wtM, gdM, skM].forEach((m) => (m.userData.keep = true));
  const cont = lineBuf(X, 30000, "#0b1020", { op: 0.9, ro: 5 }); X.g.add(cont.ln);
  const gridL = lineBuf(X, 10400, "#f8fafc", { op: 0.22, ro: 5 }); X.g.add(gridL.ln);
  let WT = null, GD = null, SK = null, skRing = null, rivM = null, pitG = null, playa = null;
  // шавхах худгууд (6), ажиглалтын цооногууд (10)
  const resP = X.mat("#e11d48", { r: 0.5 }), resN = X.mat("#2563eb", { r: 0.5 });
  const WG = [];
  for (let w = 0; w < 6; w++) {
    const g = new T.Group(), cs = rod(X, 0.03, "#cbd5e1", { m: 0.6, r: 0.35 }); g.add(cs); const hd = new T.Group(); g.add(hd);
    const body = X.rbox(0.17, 0.11, 0.17, 0.02, "#1d4ed8", { m: 0.3 }); hd.add(body); const mot = X.cyl(0.055, 0.055, 0.15, "#f97316", { m: 0.3, r: 0.4 }); mot.position.y = 0.1; hd.add(mot);
    const fan = X.box(0.17, 0.012, 0.035, "#0f172a"); fan.position.y = 0.26; hd.add(fan);
    const pipe = X.cyl(0.02, 0.02, 0.24, "#64748b", { m: 0.6 }); pipe.rotation.z = Math.PI / 2; pipe.position.set(0.12, 0.05, 0); hd.add(pipe);
    X.add(g); g.visible = false; const lb = X.label("", [0, -50, 0]);
    const pk = () => { sel = w; placeWells(); X.note(`Курсор: худаг №${w + 1}`); };
    X.tag(cs, `Шавхах худаг №${w + 1} — дарж курсор болгоно`, pk); X.tag(body, `Шумбах насос №${w + 1}`, pk);
    WG.push({ g, cs, hd, fan, lb });
  }
  const OG = [];
  for (let o = 0; o < 10; o++) {
    const g = new T.Group(), cs = rod(X, 0.013, "#f8fafc", { r: 0.4 }); g.add(cs); const cap = X.cyl(0.024, 0.024, 0.035, "#0f172a"); g.add(cap);
    const sm = X.sphere(0.034, own(X, "#2563eb", { e: "#1d4ed8", ei: 0.3 }), { seg: 12 }); g.add(sm); const om = X.box(0.05, 0.05, 0.05, "#f97316"); g.add(om); const rb = bar(X, 0.05, 0.05, resP); g.add(rb);
    X.add(g); g.visible = false; X.tag(cs, `Ажиглалтын цооног P${o + 1}: цэнхэр — h_sim, улбар шар — h_obs, баганa — үлдэгдэл`, () => { selO = o; X.note(obsTxt(o)); });
    OG.push({ g, cs, cap, sm, om, rb });
  }
  // бөөм, хүрэх хугацааны тэмдэг
  const pathL = lineBuf(X, 18000, "#fdf4ff", { op: 0.95, ro: 6 }); X.g.add(pathL.ln);
  const NPM = 72, dots = new T.InstancedMesh(new T.SphereGeometry(0.032, 8, 6), own(X, "#ffffff", { e: "#e0f2fe", ei: 0.9 }), NPM); dots.count = 0; dots.renderOrder = 7; X.g.add(dots);
  const TOT = [[50, "#facc15", "50 хоног"], [365, "#f97316", "1 жил"], [3650, "#dc2626", "10 жил"]].map(([d, c, n]) => { const m = new T.InstancedMesh(new T.SphereGeometry(0.028, 8, 6), own(X, c, { e: c, ei: 0.6 }), NPM); m.count = 0; X.g.add(m); return { d, c, n, m }; });
  // ажлын станц, самбар
  const tbl = X.box(2.1, 0.06, 1.25, "#8b6b45", { r: 0.7 }); X.add(tbl, 5.6, 1.0, 1.75); [[-0.95, -0.55], [0.95, -0.55], [-0.95, 0.55], [0.95, 0.55]].forEach(([x, z]) => X.add(X.cyl(0.03, 0.03, 1.0, "#475569"), 5.6 + x, 0, 1.75 + z));
  const lap = laptop(X, 1.35, { px: 640 }); X.add(lap.g, 5.55, 1.06, 1.7, -0.35); X.tag(lap.g, "Загварчлалын ажлын станц: усны баланс, нийлэлт (SOR)");
  const bd = board(X, 3.7, 2.47, { px: 1024, y: 1.05 }); X.add(bd.g, 5.35, 0, -1.65, -0.5); X.tag(bd.g, "Самбар: төлөвлөгөөт зураг — түвшин, изогипс, барих бүс, бөөмийн зам");
  const lblIt = X.label("", [MX, YB + HT + 0.7, MZ - BD / 2], { cls: "big" });

  /* ---- төлөв ---- */
  let G = null, hT = null, hB = null, hP = null, hD = null, aF = null, aT = null, anim = null, play = null, crng = [0, 1];
  let budB = null, budP = null, solB = null, solP = null, Pcur = null, noSS = false, tr = null, cap = null, paths = [], capA = null, calN = 0, stale = false, recN = 0, sel = 0, selO = 0, wpos = [0, 1, 2, 3, 4, 5], cand = [];
  const nW = () => clamp(Math.round(+X.p.nw || 0), 0, 6);
  const cellOf = (c) => { const [u, v] = c; return clamp(Math.floor(v * G.ny), 0, G.ny - 1) * G.nx + clamp(Math.floor(u * G.nx), 0, G.nx - 1); };
  const wellCells = () => { const out = []; for (let w = 0; w < nW(); w++) out.push(cellOf(cand[wpos[w]])); return out; };
  const dZt = (k) => G.pitAt[k] >= 0 ? G.pit[G.pitAt[k]].el + 3 : G.zt[k];
  const vIdx = (k) => (G.ny - 1 - ((k / G.nx) | 0)) * G.nx + (k % G.nx);
  const params = (o = {}) => mP(G, { K1: +X.p.K1, K2: +X.p.K2, R: +X.p.R, stg: +X.p.stg, cr: (CRIV[X.p.cr] || CRIV.med)[0], het: false, wells: o.wells ? wellCells() : [], Q: +X.p.Q, pit: !!o.pit && G.pit.length > 0, Sy: +X.p.Sy, ...(o.ov || {}) });
  function rmseOf(h) { if (!G.obs.length) return { rmse: NaN, nr: NaN, me: NaN }; let s = 0, me = 0, lo = Infinity, hi = -Infinity; for (const o of G.obs) { const r = h[o.k] - o.h; s += r * r; me += r; lo = Math.min(lo, o.h); hi = Math.max(hi, o.h); }
    const rmse = Math.sqrt(s / G.obs.length); return { rmse, nr: rmse / ((hi - lo) || 1) * 100, me: me / G.obs.length }; }
  const obsTxt = (o) => { const ob = G.obs[o]; if (!ob) return ""; const hs = hB ? hB[ob.k] : NaN; return `P${o + 1}: h_obs = ${nf(ob.h, 2)} м, h_sim = ${nf(hs, 2)} м, үлдэгдэл ${nf(hs - ob.h, 2)} м`; };
  /* ---- 3D барих ---- */
  function buildScene() {
    for (const m of [WT?.mesh, GD?.mesh, SK, rivM, pitG, playa]) if (m) kill(m);
    rivM = pitG = playa = null;
    const { nx, ny, n } = G; let lo = Infinity, hi = -Infinity; for (let k = 0; k < n; k++) { lo = Math.min(lo, G.zb[k]); hi = Math.max(hi, G.zt[k]); }
    EB = lo - 4; VS = HT / (hi - EB);
    const dxs = BW / nx, dzs = BD / ny;
    WT = gridMesh(nx, ny, PX(0.5 / nx), PZ(1 - 0.5 / ny), dxs, dzs, wtM); WT.mesh.renderOrder = 1; X.g.add(WT.mesh); X.tag(WT.mesh, "Усны түвшний гадарга h(x, y): өнгө — түвшин, шугам — изогипс, саарал — хуурай нүд");
    GD = gridMesh(nx, ny, PX(0.5 / nx), PZ(1 - 0.5 / ny), dxs, dzs, gdM); GD.mesh.renderOrder = 3; X.g.add(GD.mesh); X.tag(GD.mesh, "Газрын гадарга (хагас тунгалаг)");
    const Rj = rng(3);
    for (let k = 0; k < n; k++) { const vi = vIdx(k); GD.pos[vi * 3 + 1] = PY(dZt(k)) + 0.004; const c = G.act[k] ? cSand : cRock, f = 0.9 + Rj() * 0.15; GD.col[vi * 3] = c.r * f; GD.col[vi * 3 + 1] = c.g * f; GD.col[vi * 3 + 2] = c.b * f; }
    GD.done();
    // хажуугийн зүсэлт: суурь чулуулаг / ханасан бүс / ханаагүй бүс
    const ring = [[0, 0, 0, 0]]; for (let i = 0; i < nx; i++) ring.push([i, 0, (i + 0.5) / nx, 0]); ring.push([nx - 1, 0, 1, 0]);
    for (let j = 0; j < ny; j++) ring.push([nx - 1, j, 1, (j + 0.5) / ny]); ring.push([nx - 1, ny - 1, 1, 1]);
    for (let i = nx - 1; i >= 0; i--) ring.push([i, ny - 1, (i + 0.5) / nx, 1]); ring.push([0, ny - 1, 0, 1]);
    for (let j = ny - 1; j >= 0; j--) ring.push([0, j, 0, (j + 0.5) / ny]); ring.push([0, 0, 0, 0]);
    const N = ring.length, pos = new Float32Array(N * 18), col = new Float32Array(N * 18), idx = [];
    ring.forEach(([, , u, v], r) => { const x = PX(u), z = PZ(v), f = 0.86 + Rj() * 0.2;
      for (let q = 0; q < 6; q++) { const o = (r * 6 + q) * 3, c = q < 2 ? cBed : q < 4 ? cSat : cSand; pos[o] = x; pos[o + 2] = z; col[o] = c.r * f; col[o + 1] = c.g * f; col[o + 2] = c.b * f; }
      if (r) for (const b of [0, 2, 4]) { const a = (r - 1) * 6 + b, c = r * 6 + b; idx.push(a, a + 1, c, c, a + 1, c + 1); } });
    const sg = new T.BufferGeometry(); sg.setAttribute("position", new T.BufferAttribute(pos, 3)); sg.setAttribute("color", new T.BufferAttribute(col, 3)); sg.setIndex(idx);
    SK = new T.Mesh(sg, skM); skRing = ring; X.g.add(SK); X.tag(SK, "Загварын хана: суурь чулуулаг (бор саарал), ханасан бүс (цэнхэр саарал), ханаагүй бүс (элс)");
    buildRiver();
    if (G.pit.length) {
      pitG = new T.Group(); const cx = PX(0.55), cz = PZ(0.52), rx = 540 / G.L * BW, sz = (540 / G.W * BD) / rx, m = own(X, "#8a7f72", { side: 1, r: 0.95, flat: true });
      const zc = G.zt[cellOf([0.55, 0.52])];
      for (let s = 0; s < 4; s++) { const e0 = zc - s * 24, e1 = e0 - 24, r0 = rx * (1 - s * 0.2), r1 = rx * (1 - (s + 1) * 0.2) + 0.03;
        const ms = new T.Mesh(new T.CylinderGeometry(r0, r1, Math.max(0.02, PY(e0) - PY(e1)), 40, 1, true), m); ms.position.set(cx, (PY(e0) + PY(e1)) / 2, cz); ms.scale.z = sz; pitG.add(ms); }
      const pond = X.cyl(rx * 0.2, rx * 0.2, 0.012, own(X, "#0e7490", { r: 0.1, e: "#155e75", ei: 0.3 })); pond.position.set(cx, PY(zc - 96), cz); pond.scale.z = sz; pitG.add(pond);
      X.g.add(pitG); X.tag(pitG, "Ил уурхай: ёроолын дрен (h_d = уурхайн ёроол), шатлал");
    }
    if (G.drn.length) {
      const k = G.drn[0].k, u = 0.74, v = 0.42; playa = X.cyl(1, 1, 0.012, own(X, "#f1f5f9", { r: 0.3, e: "#e2e8f0", ei: 0.25 }), { seg: 40 }); playa.scale.set(0.08 * BW, 1, 0.075 * BD); playa.position.set(PX(u), PY(G.drn.reduce((a, d) => Math.min(a, d.el), 1e9)) + 0.03, PZ(v)); X.g.add(playa); void k;
      X.tag(playa, "Хужир мараа / булгийн ялгарлын бүс (дрен: Q = C·(h − h_d), h > h_d үед)");
    }
  }
  function buildRiver() {
    if (rivM) { kill(rivM); rivM = null; } if (!G.riv.length) return;
    const nR = G.riv.length, pos = new Float32Array(nR * 12), idx = [], hw = 0.5 * BW / G.nx, hd = 0.5 * BD / G.ny, so = +X.p.stg || 0;
    G.riv.forEach((r, q) => { const x = PX((r.i + 0.5) / G.nx), z = PZ((r.j + 0.5) / G.ny), y = PY(r.st + so) + 0.012; pos.set([x - hw, y, z - hd, x + hw, y, z - hd, x - hw, y, z + hd, x + hw, y, z + hd], q * 12); const a = q * 4; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); });
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    rivM = new T.Mesh(g, own(X, "#1d4ed8", { op: 0.88, e: "#1e40af", ei: 0.35, r: 0.15, side: 1, dw: true })); rivM.renderOrder = 4; X.g.add(rivM);
    X.tag(rivM, `Гол (RIV): Q_riv = C_riv·(h_riv − h); ёроолын дамжуулалт ${(CRIV[X.p.cr] || CRIV.med)[1]}`);
  }
  function updSurface(hf) {
    const { nx, n } = G, lo = crng[0], hi = crng[1];
    for (let k = 0; k < n; k++) { const vi = vIdx(k), zb = G.zb[k], zt = dZt(k);
      if (!G.act[k]) { WT.pos[vi * 3 + 1] = PY(zt) - 0.01; WT.col[vi * 3] = cRock.r * 0.8; WT.col[vi * 3 + 1] = cRock.g * 0.8; WT.col[vi * 3 + 2] = cRock.b * 0.8; continue; }
      const h = hf[k]; WT.pos[vi * 3 + 1] = PY(clamp(h, zb, zt + 0.5));
      if (G.act[k] === 1 && h < zb + 0.5) { WT.col[vi * 3] = cDry.r; WT.col[vi * 3 + 1] = cDry.g; WT.col[vi * 3 + 2] = cDry.b; } else HL.put(WT.col, vi, (h - lo) / ((hi - lo) || 1));
    }
    WT.done();
    const P = SK.geometry.attributes.position.array;
    for (let r = 0; r < skRing.length; r++) { const k = skRing[r][1] * nx + skRing[r][0], zb = G.zb[k], zt = dZt(k), h = G.act[k] ? clamp(hf[k], zb, zt) : zb, o = r * 18;
      P[o + 1] = YB; P[o + 4] = PY(zb); P[o + 7] = PY(zb); P[o + 10] = PY(h); P[o + 13] = PY(h); P[o + 16] = PY(zt); }
    SK.geometry.attributes.position.needsUpdate = true; SK.geometry.computeVertexNormals(); SK.geometry.computeBoundingSphere();
  }
  function updLines(hf) {
    cont.clear(); gridL.clear(); const { nx, ny } = G, lo = crng[0], hi = crng[1], tk = ticks(lo, hi, 14), st = tk.length > 1 ? tk[1] - tk[0] : 1;
    const yAt = (a, b) => { const k = clamp(Math.round(b), 0, ny - 1) * nx + clamp(Math.round(a), 0, nx - 1); return PY(clamp(hBil(G, hf, a, b), G.zb[k], dZt(k) + 0.5)) + 0.03; };
    for (let lv = Math.ceil(lo / st) * st; lv <= hi; lv += st) for (const [a, b, c, d] of isoSeg(hf, nx, ny, lv, [], G.mask)) { cont.push(PX((a + 0.5) / nx), yAt(a, b), PZ((b + 0.5) / ny)); cont.push(PX((c + 0.5) / nx), yAt(c, d), PZ((d + 0.5) / ny)); }
    cont.done();
    const sk = nx > 40 ? 2 : 1, P = WT.pos;
    for (let jj = 0; jj < ny; jj += sk) for (let i = 0; i < nx - 1; i++) { const a = (jj * nx + i) * 3, b = a + 3; gridL.push(P[a], P[a + 1] + 0.006, P[a + 2]); gridL.push(P[b], P[b + 1] + 0.006, P[b + 2]); }
    for (let i = 0; i < nx; i += sk) for (let jj = 0; jj < ny - 1; jj++) { const a = (jj * nx + i) * 3, b = a + nx * 3; gridL.push(P[a], P[a + 1] + 0.006, P[a + 2]); gridL.push(P[b], P[b + 1] + 0.006, P[b + 2]); }
    gridL.done();
  }
  function placeWells() {
    const wc = wellCells();
    WG.forEach((W, w) => { const on = w < nW(); W.g.visible = on; W.lb.show(on && +X.p.Q > 0); if (!on) return;
      const [u, v] = cand[wpos[w]], k = wc[w], x = PX(u), z = PZ(v), top = PY(dZt(k)) + 0.1;
      seg(W.cs, x, PY(G.zb[k]) + 0.02, z, x, top, z); W.hd.position.set(x, top, z); W.cs.material = w === sel ? X.mat("#f59e0b", { m: 0.3, r: 0.4 }) : X.mat("#cbd5e1", { m: 0.6, r: 0.35 });
      W.lb.pos = [x, top + 0.5, z]; setL(W.lb, `№${w + 1}${w === sel ? " ◂" : ""} Q = ${sp(+X.p.Q)}`); });
  }
  function placeObs() {
    OG.forEach((O, o) => { const ob = G.obs[o]; O.g.visible = !!ob; if (!ob) return; const x = PX(ob.u), z = PZ(ob.v), top = PY(G.zt[ob.k]) + 0.12;
      seg(O.cs, x, PY(G.zb[ob.k]) + 0.02, z, x, top, z); O.cap.position.set(x, top, z); O.om.position.set(x, PY(ob.h) - 0.025, z);
      const hs = hB ? hB[ob.k] : ob.h, r = hs - ob.h; O.sm.position.set(x, PY(hs), z);
      O.rb.position.set(x + 0.05, top + 0.04, z); O.rb.scale.y = clamp(Math.abs(r) * 0.25, 0.01, 0.9); O.rb.material = r >= 0 ? resP : resN; });
  }
  /* ---- тооцоо ---- */
  function newGrid() {
    const nx = +X.p.grid === 60 ? 60 : 30; G = mGrid(X.p.scn in MSCN ? X.p.scn : "valley", nx, nx * 2 / 3); cand = mCand(G.key);
    const S = scn(), Pt = mP(G, { K1: S.Kt[0], K2: S.Kt[1], R: S.Rt, cr: 5, het: true }); hT = mInit(G); mSolve(G, Pt, hT, { maxIt: 9000, tol: 5e-5 });
    const Rn = rng(S.seed * 7 + nx); for (const o of G.obs) o.h = hT[o.k] + 0.05 * gaussR(Rn);
    hB = hP = null; hD = mInit(G); aF = new Float64Array(G.n); aT = new Float64Array(G.n); anim = play = null; tr = null; cap = null; capA = null; paths = []; budB = budP = null; calN = 0;
    pathL.clear(); dots.count = 0; TOT.forEach((q) => (q.m.count = 0));
    buildScene(); sel = Math.min(sel, Math.max(0, nW() - 1));
  }
  function feasible(P) { if (G.riv.length) return true; for (let k = 0; k < G.n; k++) if (G.act[k] === 2) return true;
    let src = 0, q = 0; for (let k = 0; k < G.n; k++) if (G.act[k] === 1) { src += P.R * G.A; q += P.wq[k]; } return q < 0.995 * src; }
  function transient(Pp, Ty) {
    const NS = 24, f = 1.28, dt0 = Ty * 365 * (f - 1) / (f ** NS - 1), h = Float64Array.from(hB), snaps = [], times = [], bud = [], fr = []; let t = 0, dt = dt0, it = 0, conv = true;
    Pp.hOld = new Float64Array(G.n);
    for (let s = 0; s < NS; s++) { Pp.hOld.set(h); Pp.dt = dt; const r = mSolve(G, Pp, h, { maxIt: 2500, w: 1.6 }); it += r.it; conv = conv && r.conv; t += dt; const b = mBudget(G, Pp, h); snaps.push(Float32Array.from(h)); times.push(t); bud.push(b); fr.push(capFr(budB, b)); dt *= f; }
    return { snaps, times, bud, fr, it, conv, Ty, P: Pp };
  }
  function stats() {
    let smax = 0, km = -1, dry = 0;
    for (let k = 0; k < G.n; k++) { if (G.act[k] !== 1) continue; const s = hB[k] - hP[k]; if (s > smax) { smax = s; km = k; } if (hP[k] < G.zb[k] + 0.5) dry++; }
    return { smax, km, dry };
  }
  let ST = null, RM = null;
  function run(quiet) {
    if (anim || play) { anim = play = null; }
    const t0 = performance.now(), Pb = params({});
    if (!hB || !quiet) hB = mInit(G);
    solB = mSolve(G, Pb, hB, { maxIt: 8000 }); budB = mBudget(G, Pb, hB); RM = rmseOf(hB);
    const Pp = params({ wells: true, pit: true }); hP = Float64Array.from(hB); noSS = false; tr = null; cap = null; capA = null; paths = []; pathL.clear(); dots.count = 0; TOT.forEach((q) => (q.m.count = 0));
    const md = X.p.md;
    if (md === "ss" && !feasible(Pp)) noSS = true;
    if (md === "ss" && !noSS) { solP = mSolve(G, Pp, hP, { maxIt: 8000 }); budP = mBudget(G, Pp, hP); cap = capFr(budB, budP); }
    else { tr = transient(Pp, md === "t5" ? 5 : 25); hP = Float64Array.from(tr.snaps[tr.snaps.length - 1]); budP = tr.bud[tr.bud.length - 1]; cap = tr.fr[tr.fr.length - 1]; solP = { it: tr.it, conv: tr.conv, dmax: 0 }; Pp.dt = 0; }
    Pcur = Pp; ST = stats(); stale = false;
    let lo = Infinity, hi = -Infinity; for (let k = 0; k < G.n; k++) if (G.act[k]) { for (const h of [hB[k], hP[k]]) { const v = clamp(h, G.zb[k], G.zt[k] + 1); lo = Math.min(lo, v); hi = Math.max(hi, v); } } crng = [lo, hi];
    const ms = performance.now() - t0;
    aF.set(hD); aT.set(hP); anim = { t: 0, dur: 1.1 };
    if (tr && !quiet) { play = { t: 0, s: 0 }; anim = null; }
    placeObs(); placeWells(); drawCh(); drawBoard(); drawLap(); X.step(0); X.step(1); if (!noSS || tr) X.step(2);
    if (!quiet) {
      const S = scn(), f = cap;
      X.result(`${S.n}, тор ${G.nx}×${G.ny} (Δx = ${sp(G.dx)} м). Суурь (шавхалтгүй) тогтворжсон горим: SOR ω = ${G.w}, <b>${solB.it}</b> итерац, max|Δh| ${solB.conv ? "&lt; 1·10⁻⁴ м" : "= " + sci(solB.dmax) + " (нийлээгүй)"}. ` +
        (noSS ? `⚠️ <b>Тогтворжсон горим байхгүй</b>: ΣQ = ${sp(budP ? budP.wel : 0)} м³/хон ≥ R·A = ${sp(budB.rch)} м³/хон, түвшинг барих хил (гол, тогтмол түвшин) алга — ус зөвхөн <b>нөөцөөс</b> гарна. 25 жилийн тогтворжоогүй горимоор бодлоо. ` :
          tr ? `Тогтворжоогүй горим (${tr.Ty} жил, 24 алхам, S<sub>y</sub> = ${X.p.Sy}): ${tr.it} итерац. ` : `Шавхалттай тогтворжсон горим: <b>${solP.it}</b> итерац. `) +
        `Хамгийн их уналт <b>${nf(ST.smax, 2)} м</b>; RMSE = <b>${nf(RM.rmse, 3)} м</b> (NRMSE ${nf(RM.nr, 1)} %). ` +
        (f ? `Шавхсан ${sp(f.Qt)} м³/хон-ийн эх үүсвэр: голоос <b>${nf(f.riv, 0)} %</b>, бусад ялгарлыг барьснаас (тэжээмж) <b>${nf(f.oth, 0)} %</b>, нөөцөөс <b>${nf(f.sto, 0)} %</b>.` : "") +
        (ST.dry ? ` ⚠️ Хуурай нүд: ${ST.dry}.` : "") + ` Тооцоо ${nf(ms, 0)} мс.`);
    }
    X.sync();
  }
  function calStep() {
    if (!hB || stale) run(true);
    const base = RM.rmse, K1 = +X.p.K1, K2 = +X.p.K2, R = +X.p.R, cands = [[1.3, 1], [1 / 1.3, 1], [1, 1.4], [1, 1 / 1.4], [1.3, 1.4], [1 / 1.3, 1 / 1.4]];
    let best = { r: base, a: 1, b: 1, k1: K1, k2: K2 };
    for (const [a, b] of cands) { const k1 = clamp(Math.round(K1 * a), 1, 300), k2 = clamp(Math.round(K2 * b * 10) / 10, 0.1, 50); if (k1 === K1 && k2 === K2) continue;
      const h = Float64Array.from(hB); mSolve(G, params({ ov: { K1: k1, K2: k2 } }), h, { maxIt: 3000, tol: 5e-4 }); const r = rmseOf(h).rmse; if (r < best.r - 1e-4) best = { r, a, b, k1, k2 }; }
    const h2 = Float64Array.from(hB); mSolve(G, params({ ov: { K1: K1 * 2, K2: K2 * 2, R: R * 2 } }), h2, { maxIt: 3000, tol: 5e-4 }); const r2 = rmseOf(h2).rmse;
    calN++; X.step(3);
    if (best.a === 1 && best.b === 1) { X.result(`Калибровк ${calN}: K₁ = ${K1}, K₂ = ${K2} м/хон орчимд RMSE = <b>${nf(base, 3)} м</b> — K-ийн ±30–40 % өөрчлөлт сайжруулахгүй (локал минимум). <b>Нэгэн утгагүй байдал:</b> K×2 ба R×2 үед RMSE = <b>${nf(r2, 3)} м</b> — зөвхөн түвшнээр K ба тэжээмжийг салгаж чадахгүй; голын урсацын алдагдал, шавхалтын туршилт, хүрэх хугацаа (изотоп) зэрэг нэмэлт мэдээлэл хэрэгтэй.`); X.sync(); return; }
    X.setParam("K1", best.k1); X.setParam("K2", best.k2); run(true);
    X.result(`Калибровк ${calN} (автомат санал): K₁ ${K1} → <b>${best.k1}</b>, K₂ ${K2} → <b>${best.k2}</b> м/хон; RMSE ${nf(base, 3)} → <b>${nf(RM.rmse, 3)} м</b> (NRMSE ${nf(RM.nr, 1)} %, дундаж алдаа ${nf(RM.me, 3)} м). ` +
      `Зорилт: NRMSE &lt; 5–10 % ба ажиглалтын шуугиан (±0.05 м)-тай дүйцэх RMSE. Анхаар: K×2 ба R×2 үед RMSE = ${nf(r2, 3)} м — K–R-ийн солилцоо.`);
    X.sync();
  }
  function trk() {
    if (!hP || stale) run(true);
    const wc = wellCells(); if (!wc.length || !(+X.p.Q > 0)) { X.note("Худаг (Q > 0) байхгүй — барих бүс тодорхойлох боломжгүй", true); return; }
    const ne = +X.p.Sy, F = mFaces(G, Pcur, hP, ne), wset = new Set(wc);
    paths = []; pathL.clear(); TOT.forEach((q) => (q.m.count = 0)); const ends = {};
    const yOf = (x, y) => { const k = clamp(y | 0, 0, G.ny - 1) * G.nx + clamp(x | 0, 0, G.nx - 1); return PY(clamp(hBil(G, hP, x - 0.5, y - 0.5), G.zb[k], dZt(k) + 0.3)) + 0.035; };
    wc.forEach((k, w) => { const x0 = (k % G.nx) + 0.5, y0 = ((k / G.nx) | 0) + 0.5;
      for (let p = 0; p < 12; p++) { const a = p / 12 * TAU + w * 0.2, r = mTrack(G, F, Pcur, hP, x0 + 0.32 * Math.cos(a), y0 + 0.32 * Math.sin(a), -1, 50 * 365, k, { pts: true, stp: 0.2, max: 1200 });
        ends[r.end] = (ends[r.end] || 0) + 1;
        const m = r.pts.length / 3, stepN = Math.max(1, Math.ceil(m / 110)), S = [];
        for (let q = 0; q < m; q += stepN) S.push(q); if (S[S.length - 1] !== m - 1) S.push(m - 1);
        const sc = new Float32Array(S.length * 3), tt = new Float32Array(S.length);
        S.forEach((q, z) => { const x = r.pts[q * 3], y = r.pts[q * 3 + 1]; sc[z * 3] = PX(x / G.nx); sc[z * 3 + 1] = yOf(x, y); sc[z * 3 + 2] = PZ(y / G.ny); tt[z] = r.pts[q * 3 + 2]; });
        for (let z = 1; z < S.length; z++) { pathL.push(sc[z * 3 - 3], sc[z * 3 - 2], sc[z * 3 - 1]); pathL.push(sc[z * 3], sc[z * 3 + 1], sc[z * 3 + 2]); }
        for (const q of TOT) { const z = tt.findIndex((v) => v >= q.d); if (z > 0 && q.m.count < NPM) { _m4.makeTranslation(sc[z * 3], sc[z * 3 + 1], sc[z * 3 + 2]); q.m.setMatrixAt(q.m.count++, _m4); } }
        paths.push({ sc, n: S.length, ph: (p / 12 + w * 0.17) % 1, pl: r.pts.map((v, i) => i % 3 === 2 ? v : v / (i % 3 ? G.ny : G.nx)).filter((_, i) => i % (3 * stepN) < 3), w }); } });
    pathL.done(); TOT.forEach((q) => (q.m.instanceMatrix.needsUpdate = true)); dots.count = Math.min(NPM, paths.length);
    // урагш мөрдөлт: нүд бүрээс → барих бүс (≤ 10 жил, ≤ 100 жил)
    const capt = new Uint8Array(G.n); let a10 = 0, aAll = 0;
    for (let k = 0; k < G.n; k++) { if (G.act[k] !== 1) continue; if (wset.has(k)) { capt[k] = 1; a10++; aAll++; continue; }
      const r = mTrack(G, F, Pcur, hP, (k % G.nx) + 0.5, ((k / G.nx) | 0) + 0.5, 1, 36500, k, { stp: 0.45, max: 500 });
      if (r.end === "худаг") { aAll++; if (r.t <= 3650) { a10++; capt[k] = 1; } else capt[k] = 2; } }
    capA = { a10: a10 * G.A / 1e6, aAll: aAll * G.A / 1e6, capt, ends };
    X.step(5); drawBoard();
    const top = Object.entries(ends).sort((a, b) => b[1] - a[1]).map(([e, c]) => `${e} — ${c}`).join(", ");
    X.result(`Буцаан мөрдөлт (v = −K·∇h/n<sub>e</sub>, n<sub>e</sub> ≈ S<sub>y</sub> = ${X.p.Sy}, Поллокийн шугаман интерполяц, RK2): ${paths.length} бөөм, төгсгөл: ${top}. ` +
      `Хүрэх хугацааны бүс: шар — 50 хоног, улбар шар — 1 жил, улаан — 10 жил. Урагш мөрдөлтөөр <b>барих бүс</b>: ≤ 10 жил <b>${nf(capA.a10, 2)} км²</b>, ≤ 100 жил ${nf(capA.aAll, 2)} км². ` +
      `Ундны усны эх үүсвэрийн хамгаалалтын бүсийг (I — хатуу, II — 50 хоногийн бактерийн, III — химийн) эдгээр изохроноор тогтооно. (Худаг агуулсан нүдийг «хүчтэй шингээгч» гэж үзэв.)`);
    X.sync();
  }
  function budgetAct() {
    if (!budP || stale) run(true); const b = budP, f = cap;
    X.step(4); X.p.cv = "bud"; X.setParam("cv", "bud"); drawCh(); drawLap();
    X.result(`<b>Усны баланс</b> (м³/хон): орох — тэжээмж ${sp(b.rch)}, голоос ${sp(b.rivIn)}, тогтмол түвшний хилээр ${sp(b.chIn)}, нөөцөөс ${sp(b.stoIn)} = <b>${sp(b.in)}</b>; гарах — худаг ${sp(b.wel)}, уурхайн дрен ${sp(b.pit)}, гол руу ${sp(b.rivOut)}, хил ${sp(b.chOut)}, булаг/дрен ${sp(b.drn)}, нөөцөд ${sp(b.stoOut)} = <b>${sp(b.out)}</b>. ` +
      `Зөрүү <b>${nf(b.err, 3)} %</b> ${Math.abs(b.err) < 1 ? "(&lt; 1 % — хүлээн авна)" : "⚠️ (&gt; 1 % — нийлэлтийг шалгана)"}. ` +
      (f ? `Голын урсацын хорогдлын хувь ΔQ<sub>riv</sub>/Q<sub>well</sub> = <b>${nf(f.riv, 1)} %</b>; барьсан бусад ялгарал ${nf(f.oth, 1)} %, нөөцөөс ${nf(f.sto, 1)} %. Шавхсан м³ бүр хаа нэгтээгээс ирдэг — голын урсац, байгалийн ялгарал эсвэл нөөц.` : "Шавхалт байхгүй — суурь балансаар тэжээмж = ялгарал."));
    X.sync();
  }
  function record() {
    if (!budP) { X.note("Эхлээд «Бодох»", true); return; } const f = cap, S = scn(); recN++;
    X.row([`${recN}. ${S.sh}, ${nW()}×${sp(+X.p.Q)}${tr ? `, ${tr.Ty} жил` : ", тогтв."}`, sp(f ? f.Qt : 0), nf(ST.smax, 2), f ? nf(f.riv, 1) : "—", f ? nf(f.oth, 1) : "—", f ? nf(f.sto, 1) : "—", nf(RM.rmse, 3)]);
    X.step(5);
  }
  /* ---- график, дэлгэц ---- */
  function drawCh() {
    const cv = X.p.cv || "cal";
    if (cv === "bud" && budP) { const b = budP; X.chartCfg({ type: "line", x: "усны балансын бүрэлдэхүүн (+ орох, − гарах)", y: "Q, м³/хон", xr: null, yr: null, lines: [], series: [] });
      X.bars([["R", b.rch, "#16a34a"], ["гол+", b.rivIn, "#2563eb"], ["хил+", b.chIn, "#0891b2"], ["нөөц+", b.stoIn, "#a16207"], ["худаг", -b.wel, "#dc2626"], ["дрен", -(b.pit + b.drn), "#7c2d12"], ["гол−", -b.rivOut, "#1e3a8a"], ["хил−", -b.chOut, "#155e75"], ["нөөц−", -b.stoOut, "#ca8a04"]]); return; }
    if (cv === "src") { X.chartCfg({ type: "line", x: "хугацаа t, жил", y: "шавхсан усны эх үүсвэр, %", xr: null, yr: [0, 100], lines: [], series: [{ n: "нөөцөөс", c: "#a16207" }, { n: "голоос", c: "#2563eb" }, { n: "бусад ялгарал барьсан", c: "#16a34a" }] });
      if (tr) { const tt = tr.times.map((t) => +(t / 365).toPrecision(4)); X.plotSet(0, tt.map((t, i) => [t, +(tr.fr[i]?.sto ?? 0).toFixed(1)])); X.plotSet(1, tt.map((t, i) => [t, +(tr.fr[i]?.riv ?? 0).toFixed(1)])); X.plotSet(2, tt.map((t, i) => [t, +(tr.fr[i]?.oth ?? 0).toFixed(1)])); }
      return; }
    if (cv === "prof") { const k0 = nW() ? wellCells()[Math.min(sel, nW() - 1)] : (G.ny >> 1) * G.nx + (G.nx >> 1), i = k0 % G.nx;
      X.chartCfg({ type: "line", x: `зүсэлт урдаас хойш (багана i = ${i + 1}), км`, y: "өндөр, м", xr: null, yr: null, lines: [], series: [{ n: "газрын гадарга", c: "#a16207" }, { n: "уст давхаргын ул", c: "#57534e" }, { n: "h суурь", c: "#16a34a" }, { n: "h шавхалттай", c: "#2563eb" }] });
      const s0 = [], s1 = [], s2 = [], s3 = []; for (let j = 0; j < G.ny; j++) { const k = j * G.nx + i; if (!G.act[k]) continue; const y = +((j + 0.5) * G.dx / 1000).toFixed(3); s0.push([y, +dZt(k).toFixed(2)]); s1.push([y, +G.zb[k].toFixed(2)]); if (hB) s2.push([y, +hB[k].toFixed(3)]); if (hP) s3.push([y, +Math.max(hP[k], G.zb[k]).toFixed(3)]); }
      X.plotSet(0, s0); X.plotSet(1, s1); X.plotSet(2, s2); X.plotSet(3, s3); return; }
    let lo = Infinity, hi = -Infinity; for (const o of G.obs) { lo = Math.min(lo, o.h, hB ? hB[o.k] : o.h); hi = Math.max(hi, o.h, hB ? hB[o.k] : o.h); } const pd = (hi - lo) * 0.08 || 1; lo -= pd; hi += pd;
    X.chartCfg({ type: "scatter", x: "h_obs (ажиглалт), м", y: "h_sim (загвар), м", xr: [lo, hi], yr: [lo, hi], lines: [], series: [{ n: "ажиглалтын цооног", c: "#2563eb" }, { n: "1:1", c: "#94a3b8" }] });
    if (hB) X.plotSet(0, G.obs.map((o) => [+o.h.toFixed(3), +hB[o.k].toFixed(3)]));
    const L1 = []; for (let q = 0; q <= 60; q++) { const v = lo + (hi - lo) * q / 60; L1.push([+v.toFixed(3), +v.toFixed(3)]); } X.plotSet(1, L1);
  }
  function drawBoard() {
    if (!G) return; const S = scn(), hf = hP || hB || hD, lo = crng[0], hi = crng[1];
    bd.scr.set((c, W, H) => {
      const mh = H * 0.88, cw = W / G.nx, ch = mh / G.ny;
      for (let k = 0; k < G.n; k++) { const i = k % G.nx, j = (k / G.nx) | 0, x = i * cw, y = mh - (j + 1) * ch;
        c.fillStyle = !G.act[k] ? "#78716c" : G.act[k] === 2 ? "#0e7490" : (hf[k] < G.zb[k] + 0.5 ? "#a3a3a3" : HL.hex((hf[k] - lo) / ((hi - lo) || 1))); c.fillRect(x, y, cw + 0.6, ch + 0.6);
        if (capA && capA.capt[k]) { c.fillStyle = capA.capt[k] === 1 ? "rgba(220,38,38,.38)" : "rgba(249,115,22,.22)"; c.fillRect(x, y, cw + 0.6, ch + 0.6); }
        if (G.rivAt[k] >= 0) { c.fillStyle = "#1d4ed8"; c.fillRect(x + cw * 0.15, y + ch * 0.15, cw * 0.7, ch * 0.7); }
        if (G.drnAt[k] >= 0 || G.pitAt[k] >= 0) { c.strokeStyle = "#3f3f46"; c.lineWidth = 2; c.strokeRect(x + 2, y + 2, cw - 4, ch - 4); } }
      if (G.nx <= 30) { c.strokeStyle = "rgba(15,23,42,.12)"; c.lineWidth = 1; for (let i = 0; i <= G.nx; i++) { c.beginPath(); c.moveTo(i * cw, 0); c.lineTo(i * cw, mh); c.stroke(); } for (let j = 0; j <= G.ny; j++) { c.beginPath(); c.moveTo(0, j * ch); c.lineTo(W, j * ch); c.stroke(); } }
      const tk = ticks(lo, hi, 14), st = tk.length > 1 ? tk[1] - tk[0] : 1; c.strokeStyle = "#0f172a"; c.lineWidth = 1.6;
      for (let lv = Math.ceil(lo / st) * st; lv <= hi; lv += st) { const Sg = isoSeg(hf, G.nx, G.ny, lv, [], G.mask); c.beginPath(); for (const [a, b, d, e] of Sg) { c.moveTo((a + 0.5) * cw, mh - (b + 0.5) * ch); c.lineTo((d + 0.5) * cw, mh - (e + 0.5) * ch); } c.stroke();
        if (Sg.length) { const m = Sg[Sg.length >> 1]; txt(c, lv.toFixed(st < 1 ? 1 : 0), (m[0] + 0.5) * cw, mh - (m[1] + 0.5) * ch, { f: F(14, 800), a: "center", halo: "#fff" }); } }
      c.strokeStyle = "#f8fafc"; c.lineWidth = 2; for (const p of paths) { c.beginPath(); for (let q = 0; q < p.pl.length; q += 3) { const x = p.pl[q] * W, y = mh - p.pl[q + 1] * mh; q ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      G.obs.forEach((o, i) => { const r = hB ? hB[o.k] - o.h : 0; c.fillStyle = r >= 0 ? "#e11d48" : "#2563eb"; c.beginPath(); c.arc(o.u * W, mh - o.v * mh, 5 + Math.min(14, Math.abs(r) * 6), 0, TAU); c.fill(); txt(c, "P" + (i + 1), o.u * W + 9, mh - o.v * mh - 10, { f: F(14, 800), halo: "#fff" }); });
      for (let w = 0; w < nW(); w++) { const [u, v] = cand[wpos[w]]; c.fillStyle = "#dc2626"; c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.arc(u * W, mh - v * mh, 9, 0, TAU); c.fill(); c.stroke(); txt(c, "№" + (w + 1), u * W + 12, mh - v * mh + 12, { f: F(16, 800), c: "#7f1d1d", halo: "#fff" }); }
      txt(c, `${S.sh} · ${G.nx}×${G.ny} · ${(G.L / 1000).toFixed(0)}×${(G.W / 1000).toFixed(0)} км · изогипс ${st} м${capA ? ` · барих бүс ≤10 жил ${nf(capA.a10, 2)} км²` : ""}`, 12, H * 0.94, { f: F(22, 800) });
    });
  }
  function drawLap() {
    lap.scr.set((c, W, H) => {
      txt(c, "MODFLOW · SOR · усны баланс", 10, 16, { f: F(16, 800), c: "#7dffb2" });
      if (!budP) { txt(c, "«Бодох» дарна уу", W / 2, H / 2, { f: F(18), c: "#94a3b8", a: "center" }); return; }
      const b = budP, it = [["R", b.rch, "#22c55e"], ["гол+", b.rivIn, "#3b82f6"], ["хил+", b.chIn, "#06b6d4"], ["нөөц+", b.stoIn, "#eab308"], ["худаг", -b.wel, "#ef4444"], ["дрен", -(b.pit + b.drn), "#b45309"], ["гол−", -b.rivOut, "#6366f1"], ["хил−", -b.chOut, "#0e7490"], ["нөөц−", -b.stoOut, "#ca8a04"]];
      const mx = Math.max(...it.map((q) => Math.abs(q[1])), 1), y0 = H * 0.5, bw = (W - 30) / it.length;
      c.strokeStyle = "#475569"; c.beginPath(); c.moveTo(10, y0); c.lineTo(W - 10, y0); c.stroke();
      it.forEach(([n, v, cc], i) => { const hh = v / mx * H * 0.3; c.fillStyle = cc; c.fillRect(16 + i * bw, Math.min(y0, y0 - hh), bw * 0.7, Math.abs(hh)); txt(c, n, 16 + i * bw + bw * 0.35, H * 0.86, { f: F(11, 700), c: "#cbd5e1", a: "center" }); });
      txt(c, `Σорох ${sp(b.in)} · Σгарах ${sp(b.out)} м³/хон · зөрүү ${nf(b.err, 2)} %`, 10, H * 0.95, { f: F(13, 700), c: Math.abs(b.err) < 1 ? "#7dffb2" : "#fca5a5" });
      txt(c, `итерац ${solB?.it ?? "—"} / ${solP?.it ?? "—"} · RMSE ${nf(RM?.rmse, 3)} м`, 10, 36, { f: F(13, 700), c: "#e2e8f0" });
    });
  }
  function moveWell() {
    if (!nW()) { X.note("Худгийн тоо 0 — эхлээд худаг нэмнэ", true); return; }
    sel = Math.min(sel, nW() - 1); const used = new Set(wpos.slice(0, nW())); let c = wpos[sel];
    for (let q = 0; q < cand.length; q++) { c = (c + 1) % cand.length; if (!used.has(c)) break; }
    wpos[sel] = c; placeWells(); stale = true; X.note(`Худаг №${sel + 1} шинэ нүдэнд (${sp(cand[c][0] * G.L)} м; ${sp(cand[c][1] * G.W)} м) — «Бодох»`); X.step(1); drawBoard();
  }
  const I = {
    title: "Газрын доорх усны загварчлал: 2D төгсгөлөг ялгаврын загвар (MODFLOW зарчим) — хил нөхцөл, худаг, усны баланс, барих бүс",
    goal: "Уст давхаргыг тороор хувааж <b>шүүрэлтийн коэффициент, тэжээмж, гол, тогтмол түвшний хил, худаг</b>-ийг оноон тогтворжсон ба тогтворжоогүй урсгалын <b>түвшний тархалт</b>-ыг тооцоолох; ажиглалтын цооногийн түвшинд K-г тохируулж (калибровк) RMSE-г бууруулах; <b>усны баланс</b>, голоос татагдах усны хувь, худгийн <b>барих бүс</b>-ийг бөөмийн мөрдөлтөөр тодорхойлж, ус хангамжийн эх үүсвэр/уурхайн ус шавхалтын хувилбарыг үнэлэх.",
    kit: ["Загварчлалын программ (MODFLOW/Visual MODFLOW төрлийн) ажлын станц", "Гидрогеологийн зураг, зүсэлт", "Цооногийн түвшин, шавхалтын туршилтын өгөгдөл", "Голын урсац, хур тунадас", "Элсэн савны физик загвар (харьцуулалтад)"],
    theory: "<p><b>2D урсгалын тэгшитгэл</b> (даралттай/даралтгүй): ∂/∂x(T·∂h/∂x) + ∂/∂y(T·∂h/∂y) + R − Q/(Δx·Δy) = S·∂h/∂t; даралттайд T = K·b, даралтгүйд <b>T = K·(h − z<sub>bot</sub>)</b>.</p>" +
      "<p><b>Блок-төвт төгсгөлөг ялгавар:</b> h<sub>ij</sub> = [ΣC<sub>nb</sub>·h<sub>nb</sub> + R·ΔxΔy − Q + (S·ΔxΔy/Δt)·h<sub>old</sub>] / [ΣC<sub>nb</sub> + S·ΔxΔy/Δt], C = T-ийн гармоник дундаж × өргөн/урт. Тэгшитгэлийн системийг <b>SOR</b>-оор (ω ≈ 1.6–1.85) max|Δh| &lt; 1·10⁻⁴ м болтол бодно.</p>" +
      "<p><b>Хил нөхцөл:</b> тогтмол түвшин (Дирихле), урсгалгүй хил, тэжээмж, <b>гол</b>: Q<sub>riv</sub> = C<sub>riv</sub>·(h<sub>riv</sub> − h) (h &lt; голын ёроол үед C<sub>riv</sub>·(h<sub>riv</sub> − z<sub>rb</sub>) — хязгаарлагдана), <b>дрен</b>: Q = C·(h − h<sub>d</sub>) (h &gt; h<sub>d</sub>), худаг. <b>Баланс:</b> Σорох − Σгарах ≈ 0 (&lt; 1 %).</p>" +
      "<p><b>Калибровк:</b> RMSE = √(Σ(h<sub>sim</sub> − h<sub>obs</sub>)²/n); хэвийн болгосон NRMSE = RMSE/Δh<sub>obs</sub> &lt; 5–10 %. Түвшин нь зөвхөн <b>R/K</b> харьцааг тодорхойлдог тул K×2 ба R×2 бараг ижил RMSE өгнө — <b>нэгэн утгагүй байдал</b>; урсац, шавхалтын туршилтаар хязгаарлана.</p>" +
      "<p><b>Барих бүс:</b> буцаан бөөмийн мөрдөлт, v = −K·∇h/n<sub>e</sub>; хүрэх хугацааны бүс 50 хоног / 1 жил / 10 жил. <b>Голын урсацын хорогдлын хувь</b> = ΔQ<sub>riv</sub>/Q<sub>well</sub>. Шавхсан ус = голын урсацыг барьсан + байгалийн ялгаралыг таслан авсан + нөөцийн хорогдол (Тейс, 1940).</p>" +
      "<p>Монгол: тэжээмж 5–30 мм/жил (говьд &lt; 5), голын аллювийн K 50–300 м/хон. Шавхсан м³ бүр хаа нэгтээгээс ирдэг, калибровк хийсэн загвар автоматаар зөв загвар биш.</p>",
    safety: "Тооцооллын ажил; загварын таамаглал тодорхойгүй байдалтайг тайланд заавал тусгах, шийдвэр гаргахдаа хэмжилтээр баталгаажуулах.",
    steps: ["Загварын талбай, торыг сонгож давхаргын K, зузааныг онооно", "Гол, тогтмол түвшин, урсгалгүй хилийг тавина", "Тэжээмж, худгийн ундаргыг оруулж тогтворжсон горимыг бодно", "Ажиглалтын цооногийн түвшинтэй харьцуулж K-г тохируулна", "Усны балансыг шалгаж голоос татагдах хувийг тодорхойлно", "Бөөмийн мөрдөлтөөр барих бүсийг гаргаж хувилбаруудыг харьцуулна"],
    params: [
      { k: "scn", n: "Хувилбар", opts: Object.entries(MSCN).map(([k, v]) => [k, v.n]), v: "valley" },
      { k: "K1", n: "K бүс 1 (аллюви/элс)", u: "м/хон", min: 1, max: 300, step: 1, v: 80 },
      { k: "K2", n: "K бүс 2 (захын/чулуулаг)", u: "м/хон", min: 0.1, max: 50, step: 0.1, v: 5 },
      { k: "R", n: "Тэжээмж R", u: "мм/жил", min: 0, max: 100, step: 1, v: 15 },
      { k: "stg", n: "Голын түвшний өөрчлөлт Δh_riv", u: "м", min: -2, max: 2, step: 0.1, v: 0 },
      { k: "cr", n: "Голын ёроолын дамжуулалт", opts: Object.entries(CRIV).map(([k, v]) => [k, v[1]]), v: "med" },
      { k: "nw", n: "Шавхах худгийн тоо", min: 0, max: 6, step: 1, v: 3 },
      { k: "Q", n: "Худаг бүрийн ундарга Q", u: "м³/хон", min: 0, max: 20000, step: 100, v: 5000 },
      { k: "Sy", n: "Гравитацийн ус өгөлт S_y (≈ n_e)", min: 0.05, max: 0.3, step: 0.01, v: 0.15 },
      { k: "md", n: "Горим", opts: [["ss", "Тогтворжсон"], ["t5", "Тогтворжоогүй — 5 жил"], ["t25", "Тогтворжоогүй — 25 жил"]], v: "ss" },
      { k: "grid", n: "Тор", opts: [["30", "30×20"], ["60", "60×40"]], v: "30" },
      { k: "cv", n: "График", opts: [["cal", "Калибровк: h_sim – h_obs"], ["prof", "Түвшний зүсэлт"], ["bud", "Усны баланс (багана)"], ["src", "Эх үүсвэр – хугацаа"]], v: "cal" },
    ],
    actions: [{ k: "run", n: "Бодох (SOR)", pri: true, icon: "play" }, { k: "well", n: "Худаг байрлуулах (нүд солих)", icon: "play" }, { k: "cal", n: "Калибровкийн алхам", icon: "play" }, { k: "trk", n: "Бөөмийн мөрдөлт", icon: "drop" }, { k: "bud", n: "Усны баланс", icon: "play" }, { k: "play", n: "Тогтворжоогүй горим тоглуулах", icon: "play" }, { k: "rec", n: "Хувилбар бүртгэх", icon: "play" }],
    chart: { x: "h_obs (ажиглалт), м", y: "h_sim (загвар), м", type: "scatter", series: [{ n: "ажиглалтын цооног", c: "#2563eb" }, { n: "1:1", c: "#94a3b8" }] },
    cols: ["Хувилбар", "Q нийт, м³/хон", "Хамгийн их уналт, м", "Голоос, %", "Тэжээмжээс, %", "Нөөцөөс, %", "RMSE, м"],
    view: { pos: [0.2, 10.2, 14.2], target: [0.2, 0.7, -0.4] },
    reset() { newGrid(); placeWells(); placeObs(); run(true); X.result(null); },
    onParam(k) {
      if (k === "scn") { const S = scn(); for (const q of ["K1", "K2", "R", "Sy", "nw", "Q"]) X.setParam(q, S[q]); X.setParam("stg", 0); X.setParam("md", "ss"); wpos = [0, 1, 2, 3, 4, 5]; sel = 0; X.clearRows(); recN = 0; newGrid(); placeWells(); placeObs(); run(true); X.note(S.n); return; }
      if (k === "grid") { newGrid(); placeWells(); placeObs(); run(true); X.note(`Тор ${G.nx}×${G.ny}, Δx = ${sp(G.dx)} м`); return; }
      if (k === "cv") { drawCh(); return; }
      if (k === "nw") { sel = Math.min(sel, Math.max(0, nW() - 1)); placeWells(); drawBoard(); }
      if (k === "Q") placeWells();
      if (k === "stg" || k === "cr") buildRiver();
      stale = true;
    },
    onAction(k) {
      if (k === "run") run(false);
      else if (k === "well") moveWell();
      else if (k === "cal") calStep();
      else if (k === "trk") trk();
      else if (k === "bud") budgetAct();
      else if (k === "play") { if (X.p.md === "ss") { X.setParam("md", "t25"); } run(true); if (tr) { play = { t: 0, s: 0 }; anim = null; X.setParam("cv", "src"); drawCh(); X.result(`Тогтворжоогүй горим ${tr.Ty} жил: эхэндээ шавхсан ус бараг бүхэлдээ <b>нөөцөөс</b> гарч, хугацааны явцад уналтын хонхор тэлж голын урсац ба байгалийн ялгаралыг «барьж» эхэлнэ (Барлоу–Лийк). Эцэст: нөөцөөс ${nf(cap?.sto, 0)} %, голоос ${nf(cap?.riv, 0)} %, бусад ${nf(cap?.oth, 0)} %.`); } }
      else if (k === "rec") record();
    },
    tick(dt, t) {
      if (!G) return;
      if (anim) { anim.t += dt; const f = ease(anim.t / anim.dur); for (let k = 0; k < G.n; k++) hD[k] = aF[k] + (aT[k] - aF[k]) * f; updSurface(hD); if (anim.t >= anim.dur) { anim = null; updLines(hD); } }
      if (play && tr) { play.t += dt; const u = play.t / 0.28, s = Math.min(tr.snaps.length - 1, Math.floor(u)), a = s === 0 ? hB : tr.snaps[s - 1], b = tr.snaps[s], f = clamp(u - s, 0, 1);
        for (let k = 0; k < G.n; k++) hD[k] = a[k] + (b[k] - a[k]) * f; updSurface(hD); if (s !== play.s) { play.s = s; updLines(hD); }
        setL(lblIt, `t = ${nf(tr.times[s] / 365, 2)} жил · нөөцөөс ${nf(tr.fr[s]?.sto, 0)} %`); if (u >= tr.snaps.length) { play = null; updLines(hD); } }
      else setL(lblIt, budP ? `${solB?.it ?? 0} / ${solP?.it ?? 0} итерац · RMSE ${nf(RM?.rmse, 2)} м${stale ? " · ⟳ «Бодох»" : ""}` : "");
      const q = +X.p.Q > 0; for (let w = 0; w < nW(); w++) WG[w].fan.rotation.y = q ? t * 9 + w : 0;
      if (dots.count) { for (let i = 0; i < dots.count; i++) { const p = paths[i]; if (!p) continue; p.ph = (p.ph + dt * 0.12) % 1; const z = Math.floor((1 - p.ph) * (p.n - 1)); _m4.makeTranslation(p.sc[z * 3], p.sc[z * 3 + 1] + 0.01, p.sc[z * 3 + 2]); dots.setMatrixAt(i, _m4); } dots.instanceMatrix.needsUpdate = true; }
    },
    read() {
      if (!G) return [];
      const k = nW() ? wellCells()[Math.min(sel, nW() - 1)] : -1, f = cap;
      return [["Итерац (суурь / шавхалт)", `${solB?.it ?? "—"} / ${solP?.it ?? "—"}`], ["Нийлэлт", solP ? (solB.conv && solP.conv ? "max|Δh| < 1·10⁻⁴ м" : "⚠️ нийлээгүй") : "—"],
        ["h курсор (худаг №" + (sel + 1) + ")", k >= 0 && hP ? nf(hP[k], 2) : "—", "м"], ["Уналт курсорт", k >= 0 && hP ? nf(hB[k] - hP[k], 2) : "—", "м"], ["Хамгийн их уналт", ST ? nf(ST.smax, 2) : "—", "м"],
        ["RMSE / NRMSE", RM ? `${nf(RM.rmse, 3)} м / ${nf(RM.nr, 1)} %` : "—"], ["Σорох / Σгарах", budP ? `${sp(budP.in)} / ${sp(budP.out)}` : "—", "м³/хон"], ["Балансын зөрүү", budP ? nf(budP.err, 3) : "—", "%"],
        ["Голын урсацын хорогдол", f ? nf(f.riv, 1) : "—", "%"], ["Нөөцөөс", f ? nf(f.sto, 1) : "—", "%"], ["Барих бүс ≤10 жил / ≤100 жил", capA ? `${nf(capA.a10, 2)} / ${nf(capA.aAll, 2)}` : "—", "км²"],
        ["Хуурай нүд", ST ? (ST.dry ? `⚠️ ${ST.dry}` : "байхгүй") : "—"], ["Горим", noSS ? "тогтворжсон байхгүй → нөөцөөс" : tr ? `тогтворжоогүй ${tr.Ty} жил` : "тогтворжсон"]];
    },
    busy: () => !!(anim || play),
    snap: () => ({ wpos: wpos.slice(), sel }),
    load(s) { if (!s || !Array.isArray(s.wpos)) return; const nwp = s.wpos.map((v) => clamp(+v | 0, 0, 7)); if (nwp.join() === wpos.join() && (+s.sel | 0) === sel) return; wpos = nwp; sel = clamp(+s.sel | 0, 0, 5); placeWells(); run(true); },
    dispose() { for (const m of [wtM, gdM, skM]) { m.userData.keep = false; m.dispose(); } },
  };
  return I;
};

/* ======================= wtf — Түвшний горимын мониторинг, WTF тэжээмж, хандлага ======================= */
// H0 — ашиглалтаас өмнөх статик түвшин (м а.д.т.), dw — газраас усны гүн, Pm — сарын хур тунадасны норм (мм), rc/thr — бороо → тэжээмж,
// snow — хайлсан цасны тэжээмжийн хувь, a — уналтын коэффициент (1/хон), Syt — далд жинхэнэ S_y, BE — барометрийн үр ашиг,
// dec — Q0 үеийн суурь түвшний бууралт (м/жил), A — талбай (км²), Q0 — ус ашиглалт (сая м³/жил), av — боломжит уналт (м), eco — экологийн ялгарлын хувь
const WTS = {
  tuul: { n: "УБ-ын Туулын эх үүсвэр (аллювийн, даралтгүй)", H0: 1306.5, dw: 4.0, Pm: [2, 2, 4, 9, 18, 47, 74, 62, 27, 8, 4, 3], rc: 0.55, thr: 3, snow: 0.45, a: 0.011, Syt: 0.17, BE: 0.04, dec: 0.07, A: 60, Q0: 55, av: 10, eco: 0.35, riv: 1, zl: 13, dep: 18, scr: [11, 17], Pb: 868, conf: 0,
    lay: [{ t: 0.6, c: "#5b4a33", k: "soil" }, { t: 3.4, c: "#c9b07e", k: "sand" }, { t: 12.5, c: "#a8a29e", k: "gravel" }, { t: 1.5, c: "#6b7280", k: "rock" }], ln: ["Хөрс", "Элс", "Хайрга-элс (уст давхарга)", "Үндсэн чулуулаг"] },
  gobi: { n: "Говийн уурхайн ус хангамжийн цооногийн талбай (гүний, даралттай)", H0: 1052, dw: 36, Pm: [1, 1, 2, 4, 8, 17, 30, 27, 10, 3, 1, 1], rc: 0.015, thr: 9, snow: 0.02, a: 0.0025, Syt: 0.06, BE: 0.42, dec: 0.6, A: 250, Q0: 25, av: 60, eco: 0.1, zl: 85, dep: 100, scr: [62, 96], Pb: 893, conf: 58,
    lay: [{ t: 2, c: "#c8b27d", k: "soil" }, { t: 56, c: "#8f7a5f", k: "clay" }, { t: 40, c: "#d9c391", k: "sand" }, { t: 2, c: "#6b7280", k: "rock" }], ln: ["Хайрга", "Шавар (усан хашилт)", "Элсэн чулуу (даралттай уст давхарга)", ""] },
  sum: { n: "Сумын төвийн худаг (ашиглалт бага)", H0: 1521, dw: 6.5, Pm: [2, 2, 3, 7, 15, 40, 63, 55, 22, 6, 3, 2], rc: 0.2, thr: 5, snow: 0.3, a: 0.008, Syt: 0.12, BE: 0.12, dec: 0.012, A: 15, Q0: 0.15, av: 12, eco: 0.3, zl: 15, dep: 20, scr: [13, 19], Pb: 846, conf: 0,
    lay: [{ t: 0.5, c: "#5b4a33", k: "soil" }, { t: 5.5, c: "#c9b07e", k: "sand" }, { t: 12.5, c: "#a8a29e", k: "gravel" }, { t: 1.5, c: "#6b7280", k: "rock" }], ln: ["Хөрс", "Элс", "Хайрга (уст давхарга)", "Чулуулаг"] },
};
const MDAY = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], MST = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
const MOF = (() => { const a = new Uint8Array(365); let d = 0; MDAY.forEach((n, m) => { for (let i = 0; i < n; i++) a[d++] = m; }); return a; })();
const Phi = (z) => { const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x), y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return 0.5 * (1 + Math.sign(z) * y); };
const median = (a) => { const s = a.slice().sort((p, q) => p - q), n = s.length; return n ? (n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; };
const HPA = 0.0102; // м H₂O / гПа (1 гПа ≈ 1.02 см)
// Синтетик өдрийн цуваа: хур тунадас → тэжээмж (босго, цас хайлалт), экспоненциал уналт, ашиглалтын бууралт, баро, шилжилт
function wGen(s, o) {
  const yrs = o.yrs, N = yrs * 365, R = rng(o.seed), Y0 = 2026 - yrs;
  const D = { N, yrs, Y0, P: new Float32Array(N), rT: new Float32Array(N), hT: new Float64Array(N), hW: new Float64Array(N), raw: new Float64Array(N), dP: new Float32Array(N), man: [], Q: [], yf: [] };
  for (let y = 0; y < yrs; y++) { D.yf.push(o.seq === "alt" ? (y % 2 ? 0.62 : 1.38) : o.seq === "dry" ? (y >= Math.floor(yrs * 0.4) && y < Math.floor(yrs * 0.4) + 3 ? 0.45 : 1.0) : o.seq === "wet" ? 0.7 + 0.6 * y / Math.max(1, yrs - 1) : 0.65 + 0.7 * R()); D.Q.push(s.Q0 * Math.min(3, Math.max(0.2, (1 + o.trend / 100) ** y))); }
  let snow = 0, eta = 0, hb = s.H0, bx = 0;
  for (let d = -730; d < N; d++) {
    const doy = ((d % 365) + 365) % 365, m = MOF[doy], y = Math.max(0, Math.floor(d / 365)), yf = d < 0 ? 1 : D.yf[y];
    const wp = clamp(s.Pm[m] / 55, 0.06, 0.55), p = R() < wp ? s.Pm[m] / MDAY[m] * yf / wp * -Math.log(1 - R() * 0.999) : 0;
    let r = 0; if (m <= 2 || m >= 10) snow += p; else r += s.rc * Math.max(0, p - s.thr);
    if ((m === 3 || m === 4) && snow > 0) { const ml = Math.min(snow, snow * 0.07 + 0.3); snow -= ml; r += s.snow * ml; }
    eta += r / 1000 / s.Syt - s.a * eta;
    bx = 0.8 * bx + 2.6 * gaussR(R);
    if (d < 0) continue;
    hb -= s.dec * (D.Q[y] / s.Q0) / 365 * (1 + 0.35 * Math.sin(TAU * (doy - 110) / 365));
    const dp = 7 * Math.cos(TAU * (doy - 15) / 365) + bx, ht = hb + eta, hw = ht - s.BE * dp * HPA;
    D.P[d] = p; D.rT[d] = r; D.hT[d] = ht; D.hW[d] = hw; D.dP[d] = dp;
    D.raw[d] = hw + dp * HPA + o.drift / 100 * d / 365 + 0.002 * gaussR(R);
    if (d % 91 === 45) D.man.push([d, hw + 0.004 * gaussR(R)]);
  }
  return D;
}
function smooth(a, w) { const N = a.length, o = new Float64Array(N), h = w >> 1; let s = 0, n = 0, lo = 0, hi = -1;
  for (let d = 0; d < N; d++) { const L_ = Math.max(0, d - h), H_ = Math.min(N - 1, d + h); while (hi < H_) { s += a[++hi]; n++; } while (lo < L_) { s -= a[lo++]; n--; } o[d] = s / n; } return o; }

GE.wtf = (X) => {
  const site = () => WTS[X.p.site] || WTS.tuul;
  const BX0 = -6.9, BX1 = -0.9, BZ = -2.3, YG = 3.0, WX = -3.9;
  let ZS = 0.15, Gz = 1310;
  const PY = (e) => YG - (Gz - e) * ZS;
  /* ---- 3D: зүсэлттэй блок, цооног ---- */
  const scrM = own(X, "#ffffff", { r: 0.95 }); let stTex = null;
  const face = new T.Group(); X.add(face);
  function facePlane(x0, x1, y0, y1) { const g = new T.PlaneGeometry(x1 - x0, y1 - y0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const px = (i % 2) ? x1 : x0, py = i < 2 ? y1 : y0; uv.setXY(i, (px - BX0) / (BX1 - BX0), (py - 0.05) / (YG - 0.05)); } const m = new T.Mesh(g, scrM); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); face.add(m); return m; }
  const casM = own(X, "#e5e7eb", { op: 0.5, side: 1, r: 0.4 }), [slcv, slc] = canvas(64, 256); slc.fillStyle = "#d1d5db"; slc.fillRect(0, 0, 64, 256); slc.fillStyle = "#374151"; for (let y = 0; y < 256; y += 8) slc.fillRect(0, y, 64, 3);
  const scrnM = own(X, "#ffffff", { op: 0.78, side: 1, map: ctex(slcv), r: 0.4 }); scrnM.map.wrapT = T.RepeatWrapping;
  const wcM = own(X, "#3b82f6", { op: 0.72, r: 0.1, side: 1, dw: true }), satM = own(X, "#38bdf8", { op: 0.16, side: 1 }), holeM = own(X, "#3f3f46", { side: 1, r: 0.9 });
  [scrM, casM, scrnM, wcM, satM, holeM].forEach((m) => (m.userData.keep = true));
  const rbH = 0.17, rcH = 0.11;
  const half = (r, y0, y1, m) => { const ms = new T.Mesh(new T.CylinderGeometry(r, r, Math.max(0.001, y1 - y0), 28, 1, true, Math.PI / 2, Math.PI), m); ms.position.set(WX, (y0 + y1) / 2, 0); return ms; };
  let shell = null;
  const wcol = new T.Mesh(new T.CylinderGeometry(rcH * 0.9, rcH * 0.9, 1, 28, 1, false, Math.PI / 2, Math.PI), wcM); wcol.renderOrder = 2; X.g.add(wcol); X.tag(wcol, "Цооног дахь усны багана");
  const satG = new T.PlaneGeometry(BX1 - BX0, 1); satG.translate(0, 0.5, 0); const satOv = new T.Mesh(satG, satM); satOv.position.set((BX0 + BX1) / 2, 0.05, 0.012); satOv.renderOrder = 3; X.g.add(satOv);
  const wtLine = X.box(BX1 - BX0, 0.014, 0.02, X.mat("#1d4ed8", { e: "#1d4ed8", ei: 0.4 })); X.add(wtLine, (BX0 + BX1) / 2, 1, 0.02); X.tag(wtLine, "Усны түвшин / пьезометрийн гадарга");
  const logger = X.cyl(0.045, 0.045, 0.26, "#94a3b8", { m: 0.8, r: 0.25 }); X.add(logger); X.tag(logger, "Даралтын мэдрэгч-бүртгэгч (diver): P_нийт = ρg·h_w + P_баро, 1 удаа/цаг");
  const cable = rod(X, 0.008, "#111827"); X.add(cable);
  const baroL = X.cyl(0.04, 0.04, 0.16, "#f59e0b", { m: 0.5, r: 0.3 }); X.add(baroL); X.tag(baroL, "Баро-бүртгэгч: агаарын даралт P_баро (усан дээр, амны доор)");
  function buildBore() {
    const s = site(); ZS = (YG - 0.25) / s.dep; Gz = s.H0 + s.dw;
    kill(face); face.clear(); X.add(face); if (shell) kill(shell);
    const yb = PY(Gz - s.dep + 0.5); facePlane(BX0, WX - rbH, 0.05, YG); facePlane(WX + rbH, BX1, 0.05, YG); facePlane(WX - rbH, WX + rbH, 0.05, yb);
    shell = new T.Group(); X.add(shell);
    shell.add(half(rbH, yb, YG, holeM)); shell.add(half(rcH, PY(Gz - s.scr[0]), YG + 0.05, casM)); shell.add(half(rcH, PY(Gz - s.scr[1]), PY(Gz - s.scr[0]), scrnM)); shell.add(half(rcH, yb, PY(Gz - s.scr[1]), casM));
    scrnM.map.repeat.set(1, (s.scr[1] - s.scr[0]) * ZS * 6);
    X.tag(shell, `Мониторингийн цооног: яндан Ø${s.conf ? 127 : 159} мм, шүүр ${s.scr[0]}–${s.scr[1]} м${s.conf ? ", шавран хашилтын доор (даралттай)" : ""}`);
    const lY = PY(Gz - s.zl); logger.position.set(WX + 0.02, lY - 0.13, -0.05); seg(cable, WX + 0.02, lY + 0.13, -0.05, WX + 0.02, YG + 0.7, -0.05);
    baroL.position.set(WX - 0.05, YG + 0.42, -0.06);
    // давхаргын шошго
    let z = 0; s.lay.forEach((L_, i) => { const mid = z + L_.t / 2; z += L_.t; if (!s.ln[i] || L_.t < 1.2) return; const lb = X.text(s.ln[i], { w: Math.min(2.4, 0.055 * s.ln[i].length + 0.15), size: 34, bg: "#ffffffcc" }); lb.position.set(BX0 + 0.2 + Math.min(2.4, 0.055 * s.ln[i].length + 0.15) / 2, PY(Gz - mid), 0.03); shell.add(lb); });
    if (s.conf) { const ct = X.text("▽ пьезометрийн түвшин (даралттай)", { w: 1.8, size: 32, color: "#1d4ed8" }); ct.position.set(BX1 - 1.2, 0, 0.04); ct.userData.piez = true; shell.add(ct); piezT = ct; } else piezT = null;
    stTex?.dispose(); const cv = strataCanvas(s.lay, 1024, 512, 29); stTex = ctex(cv); scrM.map = stTex; scrM.needsUpdate = true;
    const g0 = s.lay[0].c; grSum.color.copy(X.col(s.conf ? "#c8b27d" : "#6b8f4e")); grWin.color.copy(X.col(s.conf ? "#ddd3bb" : "#e8edf2")); void g0;
  }
  let piezT = null;
  const grSum = own(X, "#6b8f4e", { r: 0.95 }), grWin = own(X, "#e8edf2", { r: 0.85 }); grSum.userData.keep = grWin.userData.keep = true;
  const topB = X.box(BX1 - BX0, 0.1, -BZ, grSum); X.add(topB, (BX0 + BX1) / 2, YG - 0.1, BZ / 2); X.tag(topB, "Газрын гадарга (улирлаар: цас / ногоо)");
  const sideM = own(X, "#7a6a52", { r: 0.95 }); X.add(X.box(0.04, YG, -BZ, sideM), BX1, 0.05, BZ / 2); X.add(X.box(0.04, YG, -BZ, sideM), BX0, 0.05, BZ / 2);
  // амны хамгаалалт, цоожтой таг
  const mon = X.cyl(0.2, 0.2, 0.72, "#475569", { m: 0.6, r: 0.35 }); X.add(mon, WX, YG, -0.22); X.tag(mon, "Амны төмөр хамгаалалт (цоожтой) — эвдрэл, бохирдлоос хамгаална");
  const pad = X.box(0.5, 0.06, 0.5, "#9ca3af", { r: 0.9 }); X.add(pad, WX, YG, -0.22);
  const lidG = new T.Group(); lidG.position.set(WX, YG + 0.72, -0.44); X.g.add(lidG); const lid = X.cyl(0.215, 0.215, 0.05, "#334155", { m: 0.6, r: 0.35 }); lid.position.set(0, 0, 0.22); lidG.add(lid);
  const lock = X.box(0.07, 0.08, 0.035, "#facc15", { m: 0.7, r: 0.3 }); lock.position.set(0, -0.08, 0.44); lidG.add(lock); const shk = new T.Mesh(new T.TorusGeometry(0.025, 0.007, 6, 14, Math.PI), X.mat("#cbd5e1", { m: 0.9, r: 0.2 })); shk.position.set(0, -0.04, 0.44); lidG.add(shk);
  X.tag(lid, "Цоожтой таг");
  // хур тунадас хэмжигч, цаг уурын шон
  const rgG = new T.Group(); X.add(rgG, -1.55, YG, -1.85); rgG.add(X.cyl(0.03, 0.03, 0.5, "#64748b", { m: 0.5 })); const gauge = X.cyl(0.09, 0.09, 0.34, "#e5e7eb", { m: 0.3, r: 0.3 }); gauge.position.y = 0.5; rgG.add(gauge);
  const fun = X.cyl(0.11, 0.06, 0.06, "#cbd5e1", { m: 0.4, open: true }); fun.position.y = 0.84; rgG.add(fun); X.tag(rgG, "Хур тунадас хэмжигч (Третьяков), өдрийн нийлбэр, мм");
  const mast = new T.Group(); X.add(mast, -6.35, YG, -1.85); mast.add(X.cyl(0.03, 0.035, 3.4, "#94a3b8", { m: 0.6, r: 0.3 }));
  const cups = new T.Group(); cups.position.y = 3.45; mast.add(cups); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, arm = X.box(0.32, 0.012, 0.012, "#334155"); arm.position.set(Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16); arm.rotation.y = -a; cups.add(arm); const cp = X.sphere(0.045, "#f8fafc", { seg: 10 }); cp.position.set(Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32); cups.add(cp); }
  const vane = X.box(0.4, 0.1, 0.012, "#dc2626"); vane.position.set(0.12, 3.2, 0); mast.add(vane);
  const sol = X.box(0.5, 0.02, 0.36, "#1e3a8a", { m: 0.4, r: 0.25 }); sol.position.set(0, 2.4, 0.15); sol.rotation.x = 0.7; mast.add(sol); const lgB = X.rbox(0.22, 0.28, 0.12, 0.02, "#e5e7eb"); lgB.position.set(0, 1.5, 0.06); mast.add(lgB);
  X.tag(mast, "Цаг уурын жижиг станц: салхи, агаарын даралт, температур");
  const NDR = 24, drops = new T.InstancedMesh(new T.SphereGeometry(0.016, 6, 5), own(X, "#60a5fa", { e: "#93c5fd", ei: 0.4 }), NDR); drops.count = 0; X.g.add(drops);
  const DR = Array.from({ length: NDR }, (_, i) => ({ x: BX0 + 0.3 + ((i * 0.618) % 1) * (BX1 - BX0 - 0.6), z: -0.2 - ((i * 0.37) % 1) * 1.9, y: YG + ((i * 0.41) % 1) * 2 }));
  // техникч, гар түвшин хэмжигч, зөөврийн компьютер
  const man = person(X, { h: 0.7 }); X.add(man.g, WX + 0.6, YG, -0.75, -2.1); man.armR.rotation.x = -0.8; X.tag(man.g, "Техникч — гар түвшин хэмжигч (дуут дохиотой тууз)");
  const rl = reel(X, { r: 0.07 }); man.g.add(rl.g); rl.g.position.set(0.16, 0.25, 0.12); rl.g.scale.setScalar(0.8);
  const tape = rod(X, 0.006, "#facc15"); X.add(tape); tape.visible = false;
  const ft = X.box(0.9, 0.04, 0.55, "#8b6b45", { r: 0.7 }); X.add(ft, -2.35, YG + 0.42, -1.05); [[-0.4, -0.23], [0.4, -0.23], [-0.4, 0.23], [0.4, 0.23]].forEach(([x, z]) => X.add(X.cyl(0.018, 0.018, 0.42, "#475569"), -2.35 + x, YG, -1.05 + z));
  const lap = laptop(X, 0.8, { px: 512 }); X.add(lap.g, -2.35, YG + 0.46, -1.08, 0.25); X.tag(lap.g, "Зөөврийн компьютер — бүртгэгчийн өгөгдөл татах, засах");
  X.wire([WX + 0.05, YG + 0.72, -0.1], [-2.6, YG + 0.5, -1.0], "#111827", { sag: 0.25, r: 0.012 });
  const bd = board(X, 5.4, 3.0, { px: 1024, y: 0.9 }); X.add(bd.g, 3.6, 0, -1.55, -0.32); X.tag(bd.g, "Олон жилийн гидрограф: түвшин, хур тунадас, хандлага, уналтын экстраполяц, сэрэмжлүүлэх түвшин");
  const lblL = X.label("", [WX + 1.2, YG + 1.6, 0], { cls: "big" });

  /* ---- төлөв ---- */
  let D = null, dl = false, drE = null, cor = null, BEe = null, mrc = null, yrsR = null, trd = null, trig = false, recd = new Set(), dlA = null, pb = 0, lastM = -1, wGate = gate(6);
  const gen = () => { const s = site(); D = wGen(s, { yrs: clamp(+X.p.yrs | 0, 3, 25), trend: +X.p.tr || 0, drift: +X.p.drift || 0, seq: X.p.seq || "rand", seed: hashS(X.p.site + "|" + X.p.yrs + "|" + X.p.seq) }); };
  const ser = () => (X.p.baro && cor) ? cor : D.raw;
  const dateS = (d) => { const y = Math.floor(d / 365), m = MOF[clamp(Math.floor(d - y * 365), 0, 364)]; return `${D.Y0 + y}-${String(m + 1).padStart(2, "0")}`; };
  function computeCor() {
    const N = D.N, c = new Float64Array(N); for (let d = 0; d < N; d++) c[d] = D.raw[d] - D.dP[d] * HPA;
    const f = X.linfit(D.man.map(([d, h]) => [d / 365, c[d] - h])), a = f ? f.a : 0, b = f ? f.b : 0; for (let d = 0; d < N; d++) c[d] -= a * d / 365 + b;
    let sxy = 0, sxx = 0; for (let d = 1; d < N; d++) { const x = (D.dP[d] - D.dP[d - 1]) * HPA, y = c[d] - c[d - 1]; sxy += x * y; sxx += x * x; }
    BEe = clamp(-sxy / (sxx || 1), 0, 1); for (let d = 0; d < N; d++) c[d] += BEe * D.dP[d] * HPA;
    cor = c; cor.drift = a;
  }
  function pick() {
    const s = ser(), sm = smooth(s, 7), N = D.N, rs = clamp(Math.round(+X.p.rs || 9), 7, 11) - 1, rl = clamp(Math.round(+X.p.rl || 150), 30, 180), yr = []; let sxy = 0, sxx = 0, nTot = 0;
    for (let y = 0; y < D.yrs; y++) { const a = y * 365 + MST[rs], b = Math.min(N - 2, a + rl), H = [], DH = [];
      for (let d = Math.max(3, a); d < b; d++) { if (D.P[d] > 1 || D.P[d - 1] > 1 || D.P[d - 2] > 1) continue; H.push(sm[d]); DH.push((sm[d + 1] - sm[d - 1]) / 2); }
      const n = H.length, mh = n ? sum(H) / n : NaN, md = n ? sum(DH) / n : NaN; for (let q = 0; q < n; q++) { sxy += (H[q] - mh) * (DH[q] - md); sxx += (H[q] - mh) ** 2; } nTot += n; yr.push({ n, mh, md, a, b }); }
    const c1 = sxx > 0 ? sxy / sxx : 0, al = Math.max(0, -c1); yr.forEach((q) => (q.c0 = q.md - c1 * q.mh));
    const rows = [];
    for (let y = 1; y < D.yrs; y++) {
      const o = y * 365; let t0 = o + 20; for (let d = o + 20; d <= o + 130; d++) if (sm[d] < sm[t0]) t0 = d; let tp = t0; for (let d = t0; d <= Math.min(N - 1, o + 300); d++) if (sm[d] > sm[tp]) tp = d;
      const A = yr[y - 1], h0 = sm[t0], ext = (t) => (al > 1e-5 && A.n > 5) ? (-A.c0 / c1) + (h0 + A.c0 / c1) * Math.exp(-al * (t - t0)) : h0 + (Number.isFinite(A.md) ? A.md : 0) * (t - t0);
      const hx = ext(tp), ok = al > 1e-5 && A.n > 5, end = Math.min(N - 1, o + 300); let dh = 0;
      for (let d = t0; d + 7 <= end; d += 7) { const pr = ok ? 7 * (A.c0 + c1 * sm[d]) : 7 * (Number.isFinite(A.md) ? A.md : 0), rise = sm[d + 7] - sm[d] - pr; if (rise > 0) dh += rise; } let P = 0, Rt = 0; for (let d = o; d < o + 365 && d < N; d++) { P += D.P[d]; Rt += D.rT[d]; }
      rows.push({ y, yr: D.Y0 + y, t0, tp, hmin: sm[t0], hpk: sm[tp], hx, dh, P, Rt, Q: D.Q[y], ext });
    }
    mrc = { al, c1, n: nTot, rs, rl, sm }; yrsR = rows; calcR();
  }
  function calcR() { if (!yrsR) return; const Sy = +X.p.Sy || 0.15; for (const r of yrsR) { r.R = Sy * r.dh * 1000; r.RP = r.P > 0 ? r.R / r.P * 100 : NaN; } }
  function trend() {
    const s = ser(), mon = [], clim = new Float64Array(12), cn = new Float64Array(12);
    for (let y = 0; y < D.yrs; y++) for (let m = 0; m < 12; m++) { const a = y * 365 + MST[m]; let t = 0; for (let d = a; d < a + MDAY[m]; d++) t += s[d]; const h = t / MDAY[m]; mon.push([y + (MST[m] + MDAY[m] / 2) / 365, h, m]); clim[m] += h; cn[m]++; }
    for (let m = 0; m < 12; m++) clim[m] /= cn[m]; const gm = sum(Array.from(clim)) / 12, pts = mon.map(([t, h, m]) => [t, h - clim[m] + gm]);
    const f = X.linfit(pts), n = pts.length, res = pts.map(([t, h]) => h - (f.a * t + f.b)); let sse = 0, r1n = 0, r1d = 0, mt = 0; pts.forEach(([t]) => (mt += t / n));
    let sxx = 0; for (let i = 0; i < n; i++) { sse += res[i] ** 2; sxx += (pts[i][0] - mt) ** 2; r1d += res[i] ** 2; if (i) r1n += res[i] * res[i - 1]; }
    const r1 = clamp(r1n / (r1d || 1), -0.9, 0.95), neff = Math.max(3, n * (1 - r1) / (1 + r1)), se = Math.sqrt(sse / (n - 2) / (sxx || 1)) * Math.sqrt((n - 2) / Math.max(1, neff - 2)), tst = f.a / (se || 1e-12), pO = 2 * (1 - Phi(Math.abs(tst)));
    const ann = []; for (let y = 0; y < D.yrs; y++) { let t = 0; for (let d = y * 365; d < (y + 1) * 365; d++) t += s[d]; ann.push(t / 365); }
    const na = ann.length; let S = 0; const sl = []; for (let i = 0; i < na; i++) for (let j = i + 1; j < na; j++) { S += Math.sign(ann[j] - ann[i]); sl.push((ann[j] - ann[i]) / (j - i)); }
    const V = na * (na - 1) * (2 * na + 5) / 18, Z = S > 0 ? (S - 1) / Math.sqrt(V) : S < 0 ? (S + 1) / Math.sqrt(V) : 0, pM = 2 * (1 - Phi(Math.abs(Z))), sen = median(sl), b0 = median(ann.map((h, i) => h - sen * (i + 0.5)));
    let hnow = 0; for (let d = D.N - 365; d < D.N; d++) hnow += s[d]; hnow /= 365;
    trd = { ols: f.a, se, p: pO, r1, neff, S, Z, pM, sen, b0, n, na, hnow };
  }
  const trigLv = () => { const s = site(); return { warn: s.H0 - 0.5 * s.av, crit: s.H0 - 0.75 * s.av }; };
  const meanR = () => { const v = (yrsR || []).filter((r) => Number.isFinite(r.R)); return v.length ? sum(v.map((r) => r.R)) / v.length : NaN; };
  const meanRt = () => { const v = yrsR || []; return v.length ? sum(v.map((r) => r.Rt)) / v.length : NaN; };
  const sYield = () => { const s = site(), R = meanR(); return Number.isFinite(R) ? R / 1000 * (+X.p.A || s.A) * (1 - s.eco) : NaN; };
  const dS = () => trd ? (+X.p.Sy || 0.15) * (+X.p.A || 60) * trd.sen * D.yrs : NaN;
  const yrsTo = (lv) => { if (!trd || !(trd.sen < 0)) return Infinity; return Math.max(0, (trd.hnow - lv) / -trd.sen); };
  /* ---- график ---- */
  function drawCh() {
    const N = D.N, st = Math.max(1, Math.ceil(N / 560)), raw = [], cr = [], useC = X.p.baro && cor;
    if (dl) for (let d = 0; d < N; d += st) { let a = 0, b = 0, n = 0; for (let q = d; q < Math.min(N, d + st); q++) { a += D.raw[q]; if (useC) b += cor[q]; n++; } const t = +(D.Y0 + (d + n / 2) / 365).toFixed(3); raw.push([t, +(a / n).toFixed(3)]); if (useC) cr.push([t, +(b / n).toFixed(3)]); }
    const T_ = trigLv();
    X.chartCfg({ type: "line", x: "хугацаа, он", y: "усны түвшин, м (а.д.т.)", xr: null, yr: null, logy: false, lines: trig ? [{ y: +T_.warn.toFixed(2), n: "сэрэмжлүүлэх 50 %", c: "#f59e0b" }, { y: +T_.crit.toFixed(2), n: "аюултай 75 %", c: "#dc2626" }] : [],
      series: [{ n: "бүртгэгч (засваргүй)", c: "#94a3b8" }, { n: "засварласан", c: "#2563eb" }, { n: "хандлага (Сен)", c: "#dc2626" }, { n: "уналтын экстраполяц", c: "#7c3aed" }] });
    X.plotSet(0, raw); X.plotSet(1, cr);
    X.plotSet(2, trd ? [[D.Y0, +(trd.b0).toFixed(3)], [D.Y0 + D.yrs, +(trd.b0 + trd.sen * D.yrs).toFixed(3)]] : []);
    const last = yrsR && yrsR[yrsR.length - 1]; const ex = []; if (last) for (let q = 0; q <= 16; q++) { const d = last.t0 + (last.tp - last.t0) * q / 16; ex.push([+(D.Y0 + d / 365).toFixed(4), +last.ext(d).toFixed(3)]); } X.plotSet(3, ex);
  }
  function drawWall(upto) {
    const s = site(), N = D.N, up = Math.min(N, upto ?? N), useC = X.p.baro && cor, T_ = trigLv();
    bd.scr.set((c, W, H) => {
      txt(c, `Мониторингийн цооног · ${s.n}`, 16, 22, { f: F(22, 800) });
      if (!dl && upto == null) { txt(c, "«Бүртгэгч татах» — өгөгдлийг татаж гидрограф байгуулна", W / 2, H / 2, { f: F(24, 700), c: "#64748b", a: "center" }); return; }
      const st = Math.max(1, Math.ceil(N / 900)), R_ = [], C_ = [], tx = (d) => D.Y0 + d / 365;
      for (let d = 0; d < up; d += st) { R_.push([tx(d), D.raw[d]]); if (useC) C_.push([tx(d), cor[d]]); }
      const M_ = D.man.filter(([d]) => d < up).map(([d, h]) => [tx(d), h]), EX = [], PK = [];
      if (yrsR) for (const r of yrsR) { if (r.tp >= up) break; for (let q = 0; q <= 10; q++) { const d = r.t0 + (r.tp - r.t0) * q / 10; EX.push([tx(d), r.ext(d)]); } EX.push([tx(r.tp), NaN]); PK.push([tx(r.t0), r.hmin], [tx(r.tp), r.hpk]); }
      let lo = Infinity, hi = -Infinity; for (let d = 0; d < N; d += st) { const v = D.raw[d]; lo = Math.min(lo, v, useC ? cor[d] : v); hi = Math.max(hi, v, useC ? cor[d] : v); } if (trig) lo = Math.min(lo, T_.warn - 0.3);
      const pd = (hi - lo) * 0.06 || 0.2, xr = [D.Y0, D.Y0 + D.yrs];
      const S_ = [{ pts: R_, c: "#94a3b8", w: 1.5 }, { pts: C_, c: "#2563eb", w: 2.2 }, { pts: EX, c: "#7c3aed", w: 2, dash: [6, 5] }, { pts: PK, c: "#16a34a", w: 0, line: false, dots: 4 }, { pts: M_, c: "#f97316", line: false, dots: 5 }];
      if (trd) S_.push({ pts: [[D.Y0, trd.b0], [D.Y0 + D.yrs, trd.b0 + trd.sen * D.yrs]], c: "#dc2626", w: 2.5, dash: [10, 6] });
      gplot(c, 8, 36, W - 16, H * 0.6, S_, { xr, yr: [lo - pd, hi + pd], fs: 15, yl: "h, м а.д.т.", nx: Math.min(D.yrs, 10), xf: (v) => String(Math.round(v)), lines: trig ? [{ y: T_.warn, n: "сэрэмжлүүлэх 50 %", c: "#d97706" }, { y: T_.crit, n: "аюултай 75 %", c: "#dc2626" }] : [] });
      // сарын хур тунадас
      const mp = []; for (let y = 0; y < D.yrs; y++) for (let m = 0; m < 12; m++) { const a = y * 365 + MST[m]; if (a >= up) break; let t = 0; for (let d = a; d < a + MDAY[m]; d++) t += D.P[d]; mp.push([tx(a + MDAY[m] / 2), t]); }
      const pm = Math.max(20, ...mp.map((q) => q[1]));
      gplot(c, 8, 36 + H * 0.6, W - 16, H * 0.36 - 40, [{ pts: [], c: "#0ea5e9" }], { xr, yr: [0, pm * 1.1], fs: 14, yl: "P, мм/сар", xl: "он", nx: Math.min(D.yrs, 10), xf: (v) => String(Math.round(v)),
        under: (sx, sy) => { c.fillStyle = "#0ea5e9"; const bw = Math.max(1.5, (sx(D.Y0 + 1) - sx(D.Y0)) / 12 * 0.75); for (const [t, v] of mp) c.fillRect(sx(t) - bw / 2, sy(v), bw, sy(0) - sy(v)); } });
      if (upto != null && upto < N) { txt(c, dateS(up - 1), W - 20, 22, { f: F(20, 800), a: "right", c: "#1d4ed8" }); }
    });
  }
  function drawLap() {
    lap.scr.set((c, W, H) => { txt(c, "Logger → CSV", 8, 14, { f: F(14, 800), c: "#7dffb2" });
      if (!dl) { txt(c, dlA ? "Татаж байна…" : "Холбоогүй", W / 2, H / 2, { f: F(16), c: "#94a3b8", a: "center" }); return; }
      const lines = [`${D.N} өдөр · ${D.man.length} гар хэмжилт`, `шилжилт ≈ ${nf(drE * 100, 2)} см/жил`, cor ? `BE = ${nf(BEe, 2)} (баро засвартай)` : "баро засваргүй", yrsR ? `R̄ = ${nf(meanR(), 0)} мм/жил` : "", trd ? `Сен ${nf(trd.sen * 100, 1)} см/жил` : ""];
      lines.forEach((l, i) => txt(c, l, 8, 40 + i * 22, { f: F(15, 700), c: "#e2e8f0" })); });
  }
  function setLevel(d) { const s = site(), h = D.hW[clamp(d | 0, 0, D.N - 1)], y = PY(h), yb = PY(Gz - s.dep + 0.5);
    wcol.scale.y = Math.max(0.01, y - yb); wcol.position.set(WX, (y + yb) / 2, 0); wtLine.position.y = y - 0.007;
    satOv.scale.y = Math.max(0.01, (s.conf ? PY(Gz - s.conf) : y) - 0.05); if (piezT) piezT.position.y = y + 0.09;
    const m = MOF[clamp(Math.floor(d - Math.floor(d / 365) * 365), 0, 364)]; if (m !== lastM) { lastM = m; topB.material = (m <= 2 || m >= 10) ? grWin : grSum; } }
  /* ---- үйлдлүүд ---- */
  function newData(keepNote) { gen(); dl = false; cor = null; BEe = null; drE = null; mrc = null; yrsR = null; trd = null; trig = false; recd = new Set(); dlA = null; pb = D.N - 1; tape.visible = false; lidG.rotation.x = 0;
    X.plotClear(); drawCh(); drawWall(); drawLap(); setLevel(pb); if (!keepNote) X.result(null); }
  function download() {
    if (dlA) return; dlA = { t: 0 }; pb = 0; X.note("Бүртгэгчийг цооногоос татаж, өгөгдлийг хуулж байна…"); drawLap();
  }
  function finishDl() {
    dl = true; const f = X.linfit(D.man.map(([d, h]) => [d / 365, D.raw[d] - h])); drE = f ? f.a : 0;
    const off = D.man.map(([d, h]) => (D.raw[d] - h) * 100), last = off[off.length - 1];
    X.step(0); drawCh(); drawWall(); drawLap();
    X.result(`Бүртгэгчээс ${D.N} өдрийн (${D.Y0}–${D.Y0 + D.yrs - 1}) цуваа татлаа. ${D.man.length} гар хэмжилттэй тулгахад зөрүү ${nf(Math.min(...off), 1)}…${nf(Math.max(...off), 1)} см (сүүлийнх ${nf(last, 1)} см), ` +
      `зөрүүний хандлага <b>${nf(drE * 100, 2)} см/жил</b>${Math.abs(drE * 100) > 0.5 ? " — ⚠️ мэдрэгчийн <b>шилжилт</b> илэрлээ, гар хэмжилтээр засна" : ""}. Засваргүй муруйд ±${nf(7 * HPA * 100 * (1 - site().BE), 0)}…10 см-ийн «шуугиан» байна — энэ бол агаарын даралтын хэлбэлзэл, ус биш. Баро засвар хийнэ.`);
    X.sync();
  }
  function baro() {
    if (!dl) { X.note("Эхлээд «Бүртгэгч татах»", true); return; }
    X.setParam("baro", true); computeCor(); recompute(); X.step(1); drawCh(); drawWall(); drawLap();
    const s = site(); let rr = 0, rc = 0; for (let d = 0; d < D.N; d++) { rr += (D.raw[d] - D.hT[d]) ** 2; rc += (cor[d] - D.hT[d]) ** 2; }
    X.result(`Баро засвар: h<sub>w</sub> = (P<sub>нийт</sub> − P<sub>баро</sub>)/(ρ·g) (1 гПа ≈ 1.02 см H₂O); гар хэмжилтээр шилжилт ${nf(cor.drift * 100, 2)} см/жил-ийг хасав. ` +
      `Δh–ΔP<sub>баро</sub> регрессээр <b>BE = ${nf(BEe, 2)}</b> ${BEe > 0.2 ? "— даралттай уст давхаргын шинж (шаварлаг хашилт)" : "— даралтгүй (BE ≈ 0)"} → барометрийн хариуг арилгав. ` +
      `Жинхэнэ түвшнээс хазайлтын СКА: засваргүй ${nf(Math.sqrt(rr / D.N) * 100, 1)} см → засвартай <b>${nf(Math.sqrt(rc / D.N) * 100, 2)} см</b>. (Загварын BE = ${s.BE}.)`);
    X.sync();
  }
  function recompute() { if (yrsR) pick(); if (trd) trend(); }
  function doPick(quiet) {
    if (!dl) { X.note("Эхлээд «Бүртгэгч татах»", true); return false; }
    pick(); X.step(2); drawCh(); drawWall(); drawLap();
    if (!quiet) X.result(`Мастер уналтын муруй (MRC): ${mrc.rs + 1}-р сараас ${mrc.rl} хоногийн цонхонд бороогүй ${mrc.n} өдрийн dh/dt – h регресс (жил бүрийн тогтмолтой) → <b>α = ${sci(mrc.al, 2)} хон⁻¹</b> (хагас задрал ${mrc.al > 1e-5 ? nf(Math.LN2 / mrc.al, 0) + " хоног" : "—"}). ` +
      `Жил бүрийн өвлийн доод цэг (2–5-р сар) ба оргил (5–10-р сар)-ыг сонгож, өмнөх жилийн уналтыг оргилын хугацаа хүртэл экстраполяцлав (ягаан тасархай). ${X.p.baro ? "" : "⚠️ Баро засваргүй цуваа — оргил/доод цэг даралтын шуугианд хуурамч гарна."}${mrc.rs + 1 >= 11 ? " ⚠️ Цонх хаврын өсөлттэй давхцаж байна — α буруу." : ""}`);
    X.sync(); return true;
  }
  function recharge() {
    if (!yrsR && !doPick(true)) return; calcR(); X.step(3); drawCh(); drawLap();
    const R = meanR(), Rt = meanRt(), Sy = +X.p.Sy, P = sum(yrsR.map((r) => r.P)) / yrsR.length;
    X.result(`<b>WTF арга:</b> R = S<sub>y</sub>·Δh/Δt, Δh = Σ(өсөлт − мастер уналтын муруйгаар таамагласан бууралт) долоо хоногийн алхмаар (Хили–Кук, Хеппнер–Ниммо); оргил − экстраполяц = ${nf(sum(yrsR.map((r) => Math.max(0, r.hpk - r.hx))) / yrsR.length, 3)} м/жил нь доод хязгаар. S<sub>y</sub> = ${Sy}: жилийн дундаж тэжээмж <b>${nf(R, 0)} мм/жил</b> (хур тунадасны ${nf(R / P * 100, 0)} %, P̄ = ${nf(P, 0)} мм). ` +
      `Жилүүдийн хэлбэлзэл: ${nf(Math.min(...yrsR.map((r) => r.R)), 0)}–${nf(Math.max(...yrsR.map((r) => r.R)), 0)} мм. S<sub>y</sub>-ийн тодорхойгүй байдал (±50 %) тэжээмжид шууд шилждэг. ` +
      (site().riv ? "⚠️ Туулын эх үүсвэрийн гол тэжээл нь голоос шүүрэх (индуцид) ус — WTF зөвхөн талбайн тэжээмжийг үнэлнэ; ашиглалтын нөөцийг голын урсацтай хамт загварчилж үнэлнэ. " : "") + (site().conf ? "⚠️ Даралттай уст давхаргад WTF хэрэглэгдэхгүй (түвшний өсөлт нь тэжээмж биш даралтын өөрчлөлт) — говийн чулуулгийн ус нь «эртний» нөөц. " : "") + `(Синтетик загварын жинхэнэ тэжээмж ≈ ${nf(Rt, 0)} мм/жил.)`);
    X.sync();
  }
  function trendAct() {
    if (!dl) { X.note("Эхлээд «Бүртгэгч татах»", true); return; } trend(); X.step(4); drawCh(); drawWall(); drawLap();
    const t = trd, sig = t.pM < 0.05;
    X.result(`<b>Хандлага:</b> улирлыг хассан сарын дундажийн OLS налуу <b>${nf(t.ols * 100, 2)} см/жил</b> (r₁ = ${nf(t.r1, 2)} → n<sub>eff</sub> = ${nf(t.neff, 0)}, p = ${t.p < 1e-4 ? "&lt; 10⁻⁴" : nf(t.p, 4)}); ` +
      `жилийн дундажийн Манн–Кендалл S = ${t.S}, Z = ${nf(t.Z, 2)}, p = ${t.pM < 1e-4 ? "&lt; 10⁻⁴" : nf(t.pM, 4)} → ${sig ? (t.sen < 0 ? "<b>буурах хандлага статистикийн хувьд ач холбогдолтой</b>" : "<b>өсөх хандлага ач холбогдолтой</b>") : "ач холбогдолтой хандлага илрээгүй"}; Сений налуу <b>${nf(t.sen * 100, 2)} см/жил</b>. ` +
      `Нөөцийн өөрчлөлт ΔS = S<sub>y</sub>·A·Δh̄ = ${X.p.Sy}·${X.p.A} км²·${nf(t.sen * D.yrs, 2)} м = <b>${nf(dS(), 2)} сая м³</b> (${D.yrs} жилд). Гидрограф бол уст давхаргын «дансны хуулга»: улирлын өсөлт — орлого (тэжээмж), олон жилийн налуу — хадгаламжаас авсан зарлага.`);
    X.sync();
  }
  function trigAct() {
    if (!trd) { trendAct(); if (!trd) return; } trig = true; X.step(5); drawCh(); drawWall();
    const s = site(), T_ = trigLv(), yW = yrsTo(T_.warn), yC = yrsTo(T_.crit), SY = sYield(), Qn = D.Q[D.Q.length - 1];
    X.result(`Боломжит уналт ${s.av} м (статик ${s.H0} м-ээс насос/шүүрийн дээд хүртэл): <b>сэрэмжлүүлэх</b> (50 %) ${nf(T_.warn, 2)} м, <b>аюултай</b> (75 %) ${nf(T_.crit, 2)} м. Одоогийн түвшин ${nf(trd.hnow, 2)} м; Сений хандлагаар сэрэмжлүүлэх түвшинд <b>${Number.isFinite(yW) ? nf(yW, 1) + " жилд" : "хүрэхгүй"}</b>, аюултайд ${Number.isFinite(yC) ? nf(yC, 1) + " жилд" : "хүрэхгүй"} хүрнэ. ` +
      `Тогтвортой ашиглах хэмжээ ≈ R̄·A·(1 − экологийн хувь ${s.eco}) = <b>${Number.isFinite(SY) ? nf(SY, 2) + " сая м³/жил" : "— (эхлээд тэжээмж)"}</b>; одоогийн ашиглалт ${nf(Qn, 2)} сая м³/жил${Number.isFinite(SY) && Qn > SY ? " — ⚠️ <b>тэжээмжээс их</b>" + (s.riv ? " (зөрүүг голоос шүүрэх индуцид тэжээмж нөхдөг — голын урсацыг хорогдуулна)" : ": нөөцийн хорогдол") : ""}. ` +
      `Ашиглалтын нөөцийг (A, B, C ангилал) 25–27 жилийн хугацаанд таамагласан уналт зөвшөөрөгдөхөөс бага байхаар баталгаажуулна.`);
    X.sync();
  }
  function record() {
    if (!yrsR || !Number.isFinite(yrsR[0]?.R)) { X.note("Эхлээд «Тэжээмж тооцох»", true); return; } let n = 0;
    for (const r of yrsR) { if (recd.has(r.yr)) continue; recd.add(r.yr); X.row([String(r.yr), r.hmin.toFixed(2), r.hpk.toFixed(2), r.dh.toFixed(3), nf(r.R, 0), nf(r.P, 0), nf(r.RP, 0), nf(r.Q, 2)]); n++; }
    if (!n) X.note("Бүх жилийг бүртгэсэн");
  }
  const I = {
    title: "Усны нөөц, мониторинг: түвшний горимын гидрограф, тэжээмжийн үнэлгээ (WTF арга), хандлага, нөөцийн өөрчлөлт",
    goal: "Мониторингийн цооногийн автомат бүртгэгчийн өгөгдлийг <b>агаарын даралтаар засаж</b> олон жилийн түвшний гидрограф байгуулах; улирлын өсөлтөөс <b>усны түвшний хэлбэлзлийн аргаар тэжээмж</b>-ийг, уналтын муруйгаас хорогдлын коэффициентийг тодорхойлох; ашиглалтын нөлөөгөөр түвшин буурах <b>хандлага</b>-ыг шугаман регресс/Манн–Кендаллаар үнэлж нөөцийн өөрчлөлт, тогтвортой ашиглах хэмжээг гарган сэрэмжлүүлэх түвшин тогтоох.",
    kit: ["Даралтын мэдрэгч-бүртгэгч (diver) ба баро-бүртгэгч", "Гар түвшин хэмжигч (шалгах хэмжилт)", "Хур тунадас хэмжигч, цаг уурын мэдээ", "Ус ашиглалтын тоолуурын бүртгэл", "Боловсруулалтын программ"],
    theory: "<p><b>Усны багана:</b> h<sub>w</sub> = (P<sub>нийт</sub> − P<sub>баро</sub>)/(ρ·g) (1 гПа ≈ 1.02 см H₂O); түвшин = кабелийн суурь − (кабелийн урт − h<sub>w</sub>). Даралттай уст давхаргад <b>барометрийн үр ашиг</b> BE = −Δh/ΔP<sub>баро</sub> (0.2–0.8), даралтгүйд ≈ 0.</p>" +
      "<p><b>WTF арга:</b> R = S<sub>y</sub>·Δh/Δt, Δh = оргил − өмнөх уналтын муруйг (мастер уналтын муруй) оргилын хугацаа хүртэл экстраполяцласан түвшин; олон өсөлттэй үед Δh = Σ(Δh<sub>ажигласан</sub> − Δh<sub>MRC</sub>)⁺ (өсөлт бүрийг нэмнэ). <b>Уналт:</b> h(t) = h₀·e<sup>−α·t</sup> (суурь түвшнээс дээш), dh/dt = −α·(h − h<sub>∞</sub>).</p>" +
      "<p><b>Нөөцийн өөрчлөлт</b> ΔS = S<sub>y</sub>·A·Δh̄. <b>Хандлага:</b> OLS налуу (м/жил) ба ач холбогдол (автокорреляцаар n<sub>eff</sub> = n(1 − r₁)/(1 + r₁)), эсвэл бат бөх <b>Манн–Кендалл</b> S = ΣΣ sgn(x<sub>j</sub> − x<sub>i</sub>), Var(S) = n(n − 1)(2n + 5)/18 ба <b>Сений налуу</b> = median((x<sub>j</sub> − x<sub>i</sub>)/(j − i)).</p>" +
      "<p><b>Усны баланс:</b> R + Q<sub>in</sub> = Q<sub>out</sub> + Q<sub>pump</sub> + ΔS. Тогтвортой ашиглалт &lt; олон жилийн тэжээмж − экологийн ялгарал. Монголд түвшин өвлийн сүүлээр хамгийн доод (голын мөс, тэжээмжгүй), хаврын цас хайлалт ба 7–8-р сарын бороогоор өснө.</p>" +
      "<p><b>Сэрэмжлүүлэх түвшин:</b> жишээ нь боломжит уналтын 50 % — сэрэмжлүүлэх, 75 % — аюултай. Ашиглалтын нөөцийн ангилал (A, B, C) нь 25–27 жилийн хугацаанд таамагласан уналт зөвшөөрөгдөхөөс бага байх нотлогдсон олборлолтод тулгуурлана. Баро засваргүй бол цаг агаар газрын доорх усны өөрчлөлт мэт харагдана.</p>",
    safety: "Цооногийн амны хамгаалалт, цоож; бүртгэгчийг татахдаа кабелийг гэмтээхгүй; өвлийн улиралд хөлдөлтөөс хамгаалах; өгөгдлийг газар дээр нь хуулж нөөцлөх.",
    steps: ["Бүртгэгчийн өгөгдлийг татаж гар хэмжилттэй тулган шалгана", "Агаарын даралтын засвар хийнэ", "Олон жилийн гидрографыг хур тунадас, шавхалттай хамт байгуулна", "Жил бүрийн өсөлтөөр тэжээмжийг WTF аргаар тооцоолно", "Хандлагыг үнэлж нөөцийн өөрчлөлтийг тооцоолно", "Сэрэмжлүүлэх түвшин, тогтвортой ашиглах хэмжээг санал болгоно"],
    params: [
      { k: "site", n: "Талбай", opts: Object.entries(WTS).map(([k, v]) => [k, v.n]), v: "tuul" },
      { k: "yrs", n: "Бүртгэлийн урт", u: "жил", min: 3, max: 25, step: 1, v: 10 },
      { k: "Sy", n: "Гравитацийн ус өгөлт S_y", min: 0.02, max: 0.3, step: 0.01, v: 0.15 },
      { k: "tr", n: "Ус ашиглалтын өсөлт", u: "%/жил", min: -5, max: 15, step: 0.5, v: 5 },
      { k: "baro", n: "Агаарын даралтын засвар", bool: true, v: false },
      { k: "drift", n: "Мэдрэгчийн шилжилт", u: "см/жил", min: 0, max: 5, step: 0.1, v: 0 },
      { k: "rs", n: "Уналтын цонхны эхлэл (сар)", min: 7, max: 11, step: 1, v: 9 },
      { k: "rl", n: "Уналтын цонхны урт", u: "хоног", min: 30, max: 180, step: 5, v: 150 },
      { k: "A", n: "Талбай A", u: "км²", min: 5, max: 500, step: 5, v: 60 },
      { k: "seq", n: "Чийглэг/гандуу жилүүд", opts: [["rand", "Санамсаргүй"], ["alt", "Ээлжлэн (чийглэг–гандуу)"], ["dry", "3 жилийн ган (дунд үе)"], ["wet", "Чийгшил нэмэгдэх"]], v: "rand" },
    ],
    actions: [{ k: "dl", n: "Бүртгэгч татах", pri: true, icon: "play" }, { k: "baro", n: "Баро засвар хийх", icon: "play" }, { k: "pick", n: "Оргил/уналт сонгох", icon: "play" }, { k: "rch", n: "Тэжээмж тооцох", icon: "play" }, { k: "trend", n: "Хандлагын тест", icon: "play" }, { k: "trig", n: "Сэрэмжлүүлэх түвшин", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "play" }],
    chart: { x: "хугацаа, он", y: "усны түвшин, м (а.д.т.)", type: "line", series: [{ n: "бүртгэгч (засваргүй)", c: "#94a3b8" }, { n: "засварласан", c: "#2563eb" }, { n: "хандлага (Сен)", c: "#dc2626" }, { n: "уналтын экстраполяц", c: "#7c3aed" }] },
    cols: ["Он", "Доод түвшин, м", "Оргил, м", "Δh, м", "Тэжээмж, мм", "Хур тунадас, мм", "R/P, %", "Шавхалт, сая м³"],
    view: { pos: [-0.9, 5.8, 14.6], target: [-0.9, 1.9, -0.8] },
    reset() { buildBore(); newData(); },
    onParam(k) {
      if (k === "site") { X.setParam("A", site().A); X.setParam("baro", false); X.clearRows(); buildBore(); newData(); X.note(site().n); return; }
      if (["yrs", "tr", "drift", "seq"].includes(k)) { const was = dl; X.setParam("baro", false); X.clearRows(); newData(); if (was) X.note("Өгөгдөл шинэчлэгдлээ — дахин «Бүртгэгч татах»", true); return; }
      if (!dl) return;
      if (k === "baro") { if (X.p.baro && !cor) computeCor(); recompute(); }
      if (k === "rs" || k === "rl") { if (yrsR) pick(); }
      if (k === "Sy") calcR();
      drawCh(); drawWall(); drawLap();
    },
    onAction(k) {
      if (dlA) { X.note("Өгөгдөл татаж байна…", true); return; }
      if (k === "dl") download(); else if (k === "baro") baro(); else if (k === "pick") doPick(false); else if (k === "rch") recharge(); else if (k === "trend") trendAct(); else if (k === "trig") trigAct(); else if (k === "rec") record();
    },
    tick(dt, t) {
      if (!D) return;
      cups.rotation.y = t * (3 + Math.sin(t * 0.3) * 1.5); vane.rotation.y = Math.sin(t * 0.2) * 0.4;
      let rain = false;
      if (dlA) { const A = dlA; A.t += dt; const u = A.t;
        lidG.rotation.x = -1.9 * ease(clamp(u / 0.7, 0, 1)) * (u < 8.6 ? 1 : 1 - ease((u - 8.6) / 0.6));
        if (u > 0.7 && u < 1.9) { const f = clamp((u - 0.7) / 0.9, 0, 1), y1 = lerp(YG + 0.7, PY(D.hW[0]), f); tape.visible = true; seg(tape, WX - 0.06, YG + 0.72, -0.08, WX - 0.06, y1, -0.08); rl.drum.rotation.z -= dt * 8; } else tape.visible = false;
        if (u >= 1.9 && u < 8.4) { pb = Math.min(D.N - 1, ((u - 1.9) / 6.3) * D.N); rain = D.P[pb | 0] > 3; if (wGate(dt)) drawWall(pb | 0); setL(lblL, `${dateS(pb)} · h = ${nf(D.hW[pb | 0], 2)} м · P = ${nf(D.P[pb | 0], 1)} мм`); }
        if (u >= 9.2) { dlA = null; pb = D.N - 1; lidG.rotation.x = 0; finishDl(); }
        setLevel(pb);
      } else setL(lblL, dl ? `${dateS(D.N - 1)} · h = ${nf((X.p.baro && cor ? cor : D.raw)[D.N - 1], 2)} м` : "Мониторингийн цооног");
      if (rain) { drops.count = NDR; for (let i = 0; i < NDR; i++) { const q = DR[i]; q.y -= dt * 4; if (q.y < YG) q.y += 2.2; _m4.makeTranslation(q.x, q.y, q.z); drops.setMatrixAt(i, _m4); } drops.instanceMatrix.needsUpdate = true; } else drops.count = 0;
    },
    read() {
      if (!D) return [];
      const s = ser(), last = yrsR && yrsR[yrsR.length - 1], T_ = trigLv(), yW = yrsTo(T_.warn);
      return [["Түвшин (" + (X.p.baro && cor ? "засварласан" : "засваргүй") + ")", dl ? nf(s[D.N - 1], 3) : "—", "м"], ["Бүртгэгч − гар (сүүлийн)", dl ? nf((D.raw[D.man[D.man.length - 1][0]] - D.man[D.man.length - 1][1]) * 100, 1) : "—", "см"],
        ["BE", BEe != null ? nf(BEe, 2) : "—"], ["Δh / R (сүүлийн жил)", last ? `${nf(last.dh, 3)} м / ${nf(last.R, 0)} мм` : "—"], ["Дундаж тэжээмж", yrsR ? nf(meanR(), 0) : "—", "мм/жил"],
        ["Уналтын α", mrc ? sci(mrc.al, 2) : "—", "хон⁻¹"], ["Хандлага (Сен, p)", trd ? `${nf(trd.sen, 3)} (p = ${trd.pM < 1e-4 ? "<10⁻⁴" : nf(trd.pM, 3)})` : "—", "м/жил"], ["ΔS", trd ? nf(dS(), 2) : "—", "сая м³"],
        ["Сэрэмжлүүлэх түвшин хүртэл", trd ? (Number.isFinite(yW) ? nf(yW, 1) : "∞") : "—", "жил"], ["Тогтвортой ашиглалт", yrsR ? nf(sYield(), 2) : "—", "сая м³/жил"]];
    },
    busy: () => !!dlA,
    snap: () => ({ dl, pk: !!yrsR, td: !!trd, tg: trig }),
    load(s) { if (!s || dlA) return; if (s.dl && !dl) { pb = D.N - 1; setLevel(pb); dl = true; const f = X.linfit(D.man.map(([d, h]) => [d / 365, D.raw[d] - h])); drE = f ? f.a : 0; }
      if (dl && X.p.baro && !cor) computeCor(); if (s.pk && !yrsR && dl) pick(); if (s.td && !trd && dl) trend(); trig = !!s.tg && !!trd; if (dl) { drawCh(); drawWall(); drawLap(); } },
    dispose() { stTex?.dispose(); },
  };
  return I;
};

L.sim("hgeo", (X, mode, sub) => (GE[mode] || GE.ion)(X, sub));
})();
