/* surgalt.mn — лабораторийн хөдөлгүүр «mine»: ил уурхайн ашиглалт, тээвэр, автоматжуулалт (их сургуулийн уул уурхайн хөтөлбөр).
   blast    — мөрийн өрөмдлөг-тэсэлгээний төсөл (B, S, J, T, Q_e, q), Kuz-Ram бутлагдал (Розин–Раммлер), PPV (USBM), шидэгдэл, ₮/м³
   load     — экскаватор–автосамосвалын иж бүрдэл: шанаганы ачаалал, мөчлөг, match factor, агент симуляци (логнормаль мөчлөг), $/т
   haul     — автосамосвалын зүтгэх хүч (rimpull), налуу + өнхрөх эсэргүүцэл, хурдны профайл (динамик интеграл), түлш, TKPH, зогсох зай
   conv     — туузан конвейер (ISO 5048 / DIN 22101): бүтээмж, F_U, чадал, Эйлерийн нөхцөл, унжилт, туузны анги, эхлэл/зогсолтын динамик
   dispatch — тээврийн диспетчер (FMS): тогтмол / MTWT / MSWT / зорилтот урсгал (LP), Дейкстра, холимог, үйл явдал, KPI
   des      — гинжин хэлхээний дискрет үйл явдлын симуляци (хоёртын овоолготой үйл явдлын жагсаалт), овоолго, OEE, итгэх интервал;
              sub = "ug" — далд уурхай: LHD → хүдэр буулгуур → далд бутлуур → бункер → скип өргөлт
   ahs      — жолоочгүй автосамосвал: унадаг дугуйн кинематик загвар, pure pursuit / Stanley, LiDAR, зогсох зай, уулзварын зөвшөөрөл, GNSS тасалдал
   green    — тээврийн нүүрстөрөгчгүйжүүлэлт: дизель / троллей / батарейт / IPCC — энерги (haul-ын уртын динамик загвар), CO₂, TCO
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; уурхайн талбайг диорама дээр масштабтай (шаардлагатай үед босоо масштабыг томсгож) харуулна.
   Кадр бүрд геометр, материал үүсгэхгүй; хэмжилтийн шуугиан — үрт (seed) санамсаргүй тоогоор давтагдахуйц. */
(() => {
"use strict";
const SG = window.SGLab; if (!SG) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, GR = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const smo = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const nfs = (v, d) => { const t = nf(Math.abs(v), d); return (v < 0 && +t !== 0 ? "−" : "") + t; };
const thou = (v) => Number.isFinite(v) ? Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const lg = (v) => Math.log10(Math.max(v, 1e-12));
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
// логнормаль: дундаж m, хэлбэлзлийн коэффициент cv
const lnr = (r, m, cv) => { if (!(cv > 0)) return m; const s2 = Math.log(1 + cv * cv); return m * Math.exp(-s2 / 2 + Math.sqrt(s2) * gss(r)); };
const expo = (r, m) => -m * Math.log(1 - r() * 0.999999);
const tq = (n) => { const t = [12.71, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.160, 2.145, 2.131, 2.120, 2.110, 2.101, 2.093, 2.086, 2.080, 2.074, 2.069, 2.064, 2.060, 2.056, 2.052, 2.048, 2.045]; return n < 1 ? NaN : n <= t.length ? t[n - 1] : 1.96 + 2.4 / n; };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending, vertexColors: !!o.vc }); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null, _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _p = T ? new T.Vector3() : null, _e = T ? new T.Euler() : null, _c = T ? new T.Color() : null;
// seg(mesh, a, b) — суурь нь y=0, өндөр нь 1 мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.y = len; m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const ramp = (t) => t < 0.5 ? mix("#16a34a", "#eab308", t * 2) : mix("#eab308", "#dc2626", (t - 0.5) * 2);
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// kill(obj) — үзэгдлээс авч геометр (keep-ээс бусад), өөрийн материалыг чөлөөлнө
function kill(g) { if (!g) return; g.traverse((m) => { if (!m.geometry?.userData?.keep) m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
// хоёртын овоолго (үйл явдлын жагсаалт): push(t, e) · pop() → {t, e}
function heap() {
  const H = [];
  return { get size() { return H.length; }, clear() { H.length = 0; }, peek: () => H[0],
    push(t, e) { const n = { t, e }; H.push(n); let i = H.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (H[p].t <= t) break; H[i] = H[p]; i = p; } H[i] = n; },
    pop() { const top = H[0], last = H.pop(); if (H.length) { let i = 0; const n = H.length; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; const tm = () => (m === i ? last.t : H[m].t); if (l < n && H[l].t < tm()) m = l; if (r < n && H[r].t < tm()) m = r; if (m === i) break; H[i] = H[m]; i = m; } H[i] = last; } return top; } };
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, logx, logy, xt, yt, xl, yl, lines, fs, bg, fg, grid}) → {sx, sy, X0, Y0, pw, ph}
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b;
  const fx = o.logx ? lg : (v) => v, fy = o.logy ? lg : (v) => v, fg = o.fg || "#475569";
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, A = fx(xa), B = fx(xb), C = fy(ya), D = fy(yb);
  const sx = (v) => X0 + (fx(v) - A) / (B - A) * pw, sy = (v) => Y0 + ph - (fy(v) - C) / (D - C) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = o.grid || "#e2e8f0"; c.font = F(fs, 600);
  const xt = o.xt || (o.logx ? [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 1e4].filter((v) => v >= xa - 1e-9 && v <= xb + 1e-9) : ticks(xa, xb, o.nx || 5));
  const yt = o.yt || (o.logy ? [0.01, 0.1, 1, 10, 100, 1000].filter((v) => v >= ya && v <= yb) : ticks(ya, yb, o.ny || 4));
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = fg; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = fg; c.fillText(String(v), xx, Y0 + ph + 4); }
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

/* ======================= 3D: нэгж геометр, тоног төхөөрөмжийн загвар ======================= */
// kit() — инстанс бүрийн дахин ашиглах нэгж геометрүүд (хайрцаг төвтэй, цилиндр суурь y=0, z-тэнхлэгт цилиндр төвтэй)
function kit() {
  const box = new T.BoxGeometry(1, 1, 1), cyl = new T.CylinderGeometry(1, 1, 1, 18, 1), cylZ = new T.CylinderGeometry(1, 1, 1, 20, 1), cylX = new T.CylinderGeometry(1, 1, 1, 16, 1);
  cyl.translate(0, 0.5, 0); cylZ.rotateX(Math.PI / 2); cylX.rotateZ(Math.PI / 2);
  const sph = new T.SphereGeometry(1, 14, 10), hemi = new T.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI / 2), cone = new T.ConeGeometry(1, 1, 28, 1), rock = new T.DodecahedronGeometry(1, 0), tor = new T.TorusGeometry(1, 0.12, 6, 20);
  cone.translate(0, 0.5, 0); tor.rotateX(Math.PI / 2);
  const all = { box, cyl, cylZ, cylX, sph, hemi, cone, rock, tor }; for (const k in all) all[k].userData.keep = true;
  return Object.assign(all, { dispose() { for (const k in all) all[k].dispose(); } });
}
// Bx — нэгж хайрцгаар (төв x,y,z) меш · Cy — босоо цилиндр (суурь y)
const Bx = (K, m, w, h, d, x, y, z, p) => { const o = new T.Mesh(K.box, m); o.scale.set(w, h, d); o.position.set(x, y, z); if (p) p.add(o); return o; };
const Cy = (K, m, r, h, x, y, z, p) => { const o = new T.Mesh(K.cyl, m); o.scale.set(r, h, r); o.position.set(x, y, z); if (p) p.add(o); return o; };
const Wz = (K, m, r, w, x, y, z, p) => { const o = new T.Mesh(K.cylZ, m); o.scale.set(r, r, w); o.position.set(x, y, z); if (p) p.add(o); return o; };

// Уурхайн автосамосвал (метрээр; урд тал +x; газар y=0). o: {c — биеийн өнгө, panto — пантограф, bev — батарей}
function truckM(X, K, o = {}) {
  const g = new T.Group(), mB = X.mat(o.c || "#f2b705", { r: 0.45, m: 0.2 }), mD = X.mat("#2b2f36", { r: 0.7 }), mT = X.mat("#17181a", { r: 0.92 }), mH = X.mat("#9aa3ad", { m: 0.7, r: 0.35 });
  Bx(K, mD, 11.6, 1.0, 3.0, -0.4, 1.7, 0, g);
  Bx(K, mB, 2.8, 2.2, 3.4, 4.9, 2.3, 0, g); Bx(K, mD, 0.3, 2.0, 3.0, 6.35, 2.2, 0, g); Bx(K, mH, 0.1, 1.5, 2.6, 6.52, 2.3, 0, g);
  Bx(K, mB, 3.2, 0.3, 7.6, 4.9, 3.55, 0, g);
  Bx(K, X.mat("#eceff1", { r: 0.4 }), 2.3, 2.2, 2.4, 4.7, 4.8, -2.3, g); Bx(K, X.mat("#23364a", { r: 0.15, m: 0.3 }), 0.08, 1.0, 2.0, 5.88, 5.2, -2.3, g);
  Bx(K, mH, 0.15, 2.6, 0.7, 6.3, 2.1, 2.9, g); // трап
  const wheels = [];
  for (const [x, zs] of [[4.4, [-3.0, 3.0]], [-2.6, [-3.55, -2.25, 2.25, 3.55]]]) for (const z of zs) {
    const w = new T.Group(); w.position.set(x, 1.8, z); g.add(w);
    Wz(K, mT, 1.8, 1.2, 0, 0, 0, w); Wz(K, mH, 0.85, 1.25, 0, 0, 0, w); Bx(K, mD, 1.5, 0.3, 1.27, 0, 0, 0, w); wheels.push(w);
  }
  const bed = new T.Group(); bed.position.set(-6.1, 2.3, 0); g.add(bed);
  const mBed = X.mat(o.bedC || mix(o.c || "#f2b705", "#7c5d10", 0.25), { r: 0.55, m: 0.25 });
  Bx(K, mBed, 10.6, 0.4, 7.0, 5.3, 0.2, 0, bed); Bx(K, mBed, 10.6, 3.0, 0.3, 5.3, 1.6, 3.45, bed); Bx(K, mBed, 10.6, 3.0, 0.3, 5.3, 1.6, -3.45, bed);
  Bx(K, mBed, 0.4, 4.0, 7.0, 10.4, 2.0, 0, bed); Bx(K, mBed, 3.0, 0.3, 7.4, 11.8, 4.0, 0, bed); Bx(K, mBed, 0.6, 0.8, 7.0, 0.1, 0.6, 0, bed);
  const load = new T.Mesh(K.hemi, X.mat("#8b7d6b", { r: 0.95, flat: true })); load.position.set(5.2, 0.4, 0); load.scale.set(4.9, 0.001, 3.1); load.visible = false; bed.add(load);
  let panto = null;
  if (o.panto) { panto = new T.Group(); panto.position.set(5.6, 4.5, 0); g.add(panto); const pm = X.mat("#cbd5e1", { m: 0.7, r: 0.3 });
    [-1.2, 1.2].forEach((z) => { const a = Bx(K, pm, 3.2, 0.14, 0.14, 1.6, 0, z, panto); a.userData.arm = 1; });
    Bx(K, X.mat("#1f2937"), 0.3, 0.2, 3.4, 3.2, 0.1, 0, panto); }
  if (o.bev) { const bm = X.mat("#0e7490", { r: 0.4, m: 0.3 }); [-1, 1].forEach((s) => Bx(K, bm, 3.4, 1.4, 1.0, 0.8, 2.9, s * 2.3, g)); Bx(K, X.mat("#22d3ee", { e: "#22d3ee", ei: 0.8 }), 0.06, 0.25, 1.0, 2.5, 3.3, 2.3, g); }
  return { g, bed, load, wheels, panto, R: 1.8,
    setLoad(f, hex) { load.visible = f > 0.02; load.scale.y = Math.max(0.001, 2.6 * clamp(f, 0, 1.25)); if (hex && load.material.userData.hex !== hex) { load.material = X.mat(hex, { r: 0.95, flat: true }); load.material.userData.hex = hex; } },
    tip(a) { bed.rotation.z = a; },
    roll(dist) { for (const w of wheels) w.rotation.z = -dist / 1.8; },
    pan(up) { if (!panto) return; panto.rotation.z = up * 0.62; } };
}
// Гидравлик экскаватор (PC8000 төрлийн, метрээр; суурь +x тийш). pose(swing, boom, stick, bucket)
function shovelM(X, K, o = {}) {
  const g = new T.Group(), mY = X.mat(o.c || "#e8a317", { r: 0.45, m: 0.2 }), mD = X.mat("#2b2f36", { r: 0.75 }), mS = X.mat("#5b6470", { m: 0.6, r: 0.4 });
  [-3.0, 3.0].forEach((z) => { Bx(K, mD, 9.6, 2.2, 1.9, 0, 1.1, z, g); for (let i = 0; i < 9; i++) Bx(K, mS, 0.25, 2.3, 2.0, -4.2 + i * 1.05, 1.1, z, g); });
  Bx(K, mD, 5.2, 1.6, 4.4, 0, 1.9, 0, g); Cy(K, mS, 2.4, 0.6, 0, 2.6, 0, g);
  const up = new T.Group(); up.position.y = 3.2; g.add(up);
  Bx(K, mY, 8.6, 3.8, 6.6, -1.2, 1.9, 0, up); Bx(K, mD, 2.2, 3.2, 6.8, -5.6, 1.6, 0, up);
  Bx(K, X.mat("#eceff1", { r: 0.4 }), 2.6, 2.4, 2.4, 2.4, 5.0, -2.2, up); Bx(K, X.mat("#23364a", { r: 0.15, m: 0.3 }), 0.08, 1.2, 2.0, 3.72, 5.3, -2.2, up);
  Bx(K, mS, 0.6, 1.4, 0.6, -3.2, 4.4, 1.8, up); Bx(K, mS, 0.6, 1.4, 0.6, -3.2, 4.4, 0.8, up);
  const boom = new T.Group(); boom.position.set(2.6, 2.4, 0.4); up.add(boom);
  Bx(K, mY, 8.6, 1.7, 1.9, 4.3, 0, 0, boom);
  const cylB = Bx(K, mS, 4.6, 0.5, 0.5, 2.0, -1.4, 0.0, boom); cylB.rotation.z = 0.35;
  const stick = new T.Group(); stick.position.set(8.4, 0, 0); boom.add(stick);
  Bx(K, mY, 1.4, 6.0, 1.6, 0, -2.8, 0, stick);
  const bucket = new T.Group(); bucket.position.set(0, -5.6, 0); stick.add(bucket);
  const mBk = X.mat("#3f3f46", { m: 0.5, r: 0.45 });
  Bx(K, mBk, 3.4, 0.35, 4.6, 1.5, -2.6, 0, bucket); Bx(K, mBk, 0.35, 2.8, 4.6, -0.1, -1.3, 0, bucket); Bx(K, mBk, 3.4, 2.8, 0.3, 1.5, -1.3, 2.2, bucket); Bx(K, mBk, 3.4, 2.8, 0.3, 1.5, -1.3, -2.2, bucket);
  for (let i = 0; i < 6; i++) Bx(K, mS, 0.6, 0.25, 0.35, 3.4, -2.6, -2.0 + i * 0.8, bucket);
  const fill = new T.Mesh(K.hemi, X.mat("#8b7d6b", { r: 0.95, flat: true })); fill.position.set(1.5, -2.4, 0); fill.scale.set(1.6, 0.001, 2.1); fill.visible = false; bucket.add(fill);
  const S = { g, up, boom, stick, bucket, fill,
    pose(sw, bA, sA, kA) { up.rotation.y = sw; boom.rotation.z = bA; stick.rotation.z = sA; bucket.rotation.z = kA; },
    // pass(ph) — нэг шанаганы мөчлөг: 0–0.36 ухах, 0.36–0.58 эргэх, 0.58–0.72 буулгах, 0.72–1 буцах; sw — эргэлтийн өнцөг
    pass(ph, sw, hex) {
      ph = ((ph % 1) + 1) % 1; let s = 0, b = 0.15, st = 0.25, k = 0, full = 0;
      if (ph < 0.36) { const t = ph / 0.36; b = lerp(-0.22, 0.25, smo(t)); st = lerp(0.55, -0.35, smo(t)); k = lerp(-0.2, 0.75, smo(t)); full = smo(t); }
      else if (ph < 0.58) { const t = (ph - 0.36) / 0.22; s = sw * smo(t); b = 0.28; st = -0.3; k = 0.75; full = 1; }
      else if (ph < 0.72) { const t = (ph - 0.58) / 0.14; s = sw; b = 0.28; st = lerp(-0.3, 0.05, t); k = lerp(0.75, -1.1, smo(Math.min(1, t * 1.6))); full = 1 - smo(t * 1.4); }
      else { const t = (ph - 0.72) / 0.28; s = sw * (1 - smo(t)); b = lerp(0.28, -0.22, smo(t)); st = lerp(0.05, 0.55, smo(t)); k = lerp(-1.1, -0.2, smo(t)); }
      S.pose(s, b, st, k); fill.visible = full > 0.03; fill.scale.y = Math.max(0.001, 1.3 * full);
      if (hex && fill.material.userData.hex !== hex) { fill.material = X.mat(hex, { r: 0.95, flat: true }); fill.material.userData.hex = hex; }
      return { dumping: ph >= 0.58 && ph < 0.72, digging: ph < 0.36 };
    } };
  S.pose(0, 0.1, 0.3, 0); return S;
}
// Өрмийн машин (СБШ-250 / DM45 төрлийн, метрээр): {g, mast, rod, setMast(0..1)}
function drillM(X, K) {
  const g = new T.Group(), mY = X.mat("#d9a21b", { r: 0.45, m: 0.2 }), mD = X.mat("#2b2f36", { r: 0.75 }), mS = X.mat("#5b6470", { m: 0.6, r: 0.4 });
  [-1.7, 1.7].forEach((z) => Bx(K, mD, 7.2, 1.3, 1.0, 0, 0.65, z, g));
  Bx(K, mY, 7.6, 2.4, 3.6, -0.3, 2.5, 0, g); Bx(K, mD, 2.2, 1.6, 3.4, -3.2, 3.9, 0, g);
  Bx(K, X.mat("#eceff1", { r: 0.4 }), 2.0, 2.2, 1.8, 1.6, 4.8, -1.0, g); Bx(K, X.mat("#23364a", { r: 0.2, m: 0.3 }), 0.06, 1.0, 1.5, 2.62, 5.1, -1.0, g);
  const mast = new T.Group(); mast.position.set(3.6, 3.6, 0.9); g.add(mast);
  Bx(K, mY, 0.9, 16, 0.9, 0, 8, 0, mast); Bx(K, mS, 1.2, 0.5, 1.2, 0, 16, 0, mast); Bx(K, mS, 1.3, 0.8, 1.3, 0, 11, 0, mast);
  const rod = Cy(K, mS, 0.16, 14, 0.75, -3.6, 0, mast);
  return { g, mast, rod, setMast(f) { mast.rotation.z = (1 - f) * 1.35; } };
}
// Анхдагч бутлуурын байгууламж (бункер, тулгуур хана): {g, lamp}
function crusherM(X, K, o = {}) {
  const g = new T.Group(), mC = X.mat("#b8b2a7", { r: 0.85 }), mS = X.mat(o.c || "#2f6db5", { m: 0.3, r: 0.45 });
  Bx(K, mC, 10, 6, 9, 0, 3, 0, g); Bx(K, mC, 3, 1.2, 9, -6.5, 6.6, 0, g);
  const hop = new T.Mesh(new T.CylinderGeometry(4.2, 1.6, 4.5, 4, 1, true), X.mat("#6b7280", { m: 0.5, r: 0.5, side: 2 })); hop.rotation.y = Math.PI / 4; hop.position.set(-1.2, 8.2, 0); g.add(hop);
  Bx(K, mS, 6, 7, 6, 3.6, 9.5, 0, g); Bx(K, X.mat("#1f2937"), 6.6, 0.5, 6.6, 3.6, 13.2, 0, g);
  const lamp = new T.Mesh(K.sph, own(X, "#16a34a", { e: "#16a34a", ei: 1.4 })); lamp.scale.setScalar(0.7); lamp.position.set(3.6, 14.2, 0); g.add(lamp);
  return { g, lamp, hop };
}
// Статусын гэрэл (өөрийн материалтай): set("#hex")
function beacon(X, K, r = 0.18) {
  const m = new T.Mesh(K.sph, new T.MeshStandardMaterial({ color: X.col("#16a34a"), emissive: X.col("#16a34a"), emissiveIntensity: 1.4, roughness: 0.4 }));
  m.scale.setScalar(r); let cur = "";
  m.userData.set = (hex) => { if (hex === cur) return; cur = hex; m.material.color.copy(X.col(hex)); m.material.emissive.copy(X.col(hex)); };
  return m;
}
// Энгийн байшин (метрээр)
function houseM(X, K, o = {}) {
  const g = new T.Group(); Bx(K, X.mat(o.c || "#e7dcc8", { r: 0.7 }), 10, 6, 8, 0, 3, 0, g);
  const roof = new T.Mesh(new T.CylinderGeometry(0.01, 6.6, 3.2, 4, 1), X.mat(o.roof || "#9a3412", { r: 0.7 })); roof.rotation.y = Math.PI / 4; roof.scale.set(1.08, 1, 0.86); roof.position.y = 7.6; g.add(roof);
  for (let i = 0; i < 3; i++) Bx(K, X.mat("#1e3a5f", { r: 0.2, m: 0.3 }), 1.4, 1.4, 0.1, -3 + i * 3, 3.6, 4.02, g);
  return g;
}
// Салхин турбин (метрээр, өндөр ≈ 100 м — масштабаар) : {g, rotor}
function turbineM(X, K) {
  const g = new T.Group(), mW = X.mat("#f1f5f9", { r: 0.35 });
  const tw = new T.Mesh(new T.CylinderGeometry(1.6, 2.8, 90, 14), mW); tw.position.y = 45; g.add(tw);
  Bx(K, mW, 9, 4, 4, 1.5, 92, 0, g);
  const rotor = new T.Group(); rotor.position.set(6.4, 92, 0); g.add(rotor); Bx(K, mW, 1.2, 3, 3, 0, 0, 0, rotor);
  for (let i = 0; i < 3; i++) { const b = new T.Group(); b.rotation.x = i * TAU / 3; rotor.add(b); Bx(K, mW, 0.5, 52, 2.6, 0.3, 26, 0, b); }
  return { g, rotor };
}
// Хүн (метрээр, 1.8 м), хөнгөн тэрэг (пикап, туг)
function personM(X, K, c = "#f97316") { const g = new T.Group(); Bx(K, X.mat("#1e3a8a"), 0.4, 0.85, 0.3, 0, 0.43, 0, g); Bx(K, X.mat(c, { r: 0.5 }), 0.5, 0.65, 0.35, 0, 1.18, 0, g); const h = new T.Mesh(K.sph, X.mat("#f1c27d")); h.scale.setScalar(0.14); h.position.y = 1.62; g.add(h); const hat = new T.Mesh(K.hemi, X.mat("#facc15")); hat.scale.set(0.17, 0.12, 0.17); hat.position.y = 1.68; g.add(hat); return g; }
function pickupM(X, K, c = "#f8fafc") {
  const g = new T.Group(), mB = X.mat(c, { r: 0.35, m: 0.3 }), mT = X.mat("#17181a", { r: 0.9 });
  Bx(K, mB, 5.4, 0.9, 1.9, 0, 1.0, 0, g); Bx(K, mB, 2.4, 0.9, 1.8, 0.4, 1.9, 0, g); Bx(K, X.mat("#23364a", { r: 0.15, m: 0.4 }), 2.42, 0.55, 1.82, 0.4, 1.95, 0, g);
  [[1.8, 0.95], [-1.8, 0.95], [1.8, -0.95], [-1.8, -0.95]].forEach(([x, z]) => Wz(K, mT, 0.42, 0.3, x, 0.42, z, g));
  const whip = Cy(K, X.mat("#e5e7eb"), 0.03, 4, -2.3, 1.4, 0.8, g); whip.rotation.z = 0.05;
  Bx(K, X.mat("#dc2626", { e: "#dc2626", ei: 0.6 }), 0.5, 0.35, 0.03, -2.05, 5.2, 0.8, g);
  return g;
}

/* ---------- самбар (X.screen хөлтэй), диорамын суурь хавтан ---------- */
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0;
  const scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
function basePlate(X, w, d, h = 0.22, c = "#4a3a2a") { const m = X.box(w + 0.2, h, d + 0.2, X.mat(c, { r: 0.85 })); X.add(m, 0, 0, 0); X.tag(m, `Диорамын суурь хавтан (${nf(w, 1)} × ${nf(d, 1)} дм)`); return h; }
// өндрийн талбар бүхий газрын гадаргуу (PlaneGeometry → вертексийн өнгө): {mesh, set(hf(x,z), cf(x,z,y) → hex)}
function terrainM(X, w, d, nx, nz) {
  const geo = new T.PlaneGeometry(w, d, nx, nz); geo.rotateX(-Math.PI / 2);
  const ca = new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3); geo.setAttribute("color", ca);
  const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })); mesh.receiveShadow = true;
  return { mesh, set(hf, cf) { const P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), y = hf(x, z); P.setY(i, y); _c.copy(X.col(cf(x, z, y))); ca.setXYZ(i, _c.r, _c.g, _c.b); } P.needsUpdate = true; ca.needsUpdate = true; geo.computeVertexNormals(); } };
}
// зам (тууз): pts [[x,y,z],…] дагуу өргөн w, өнгө — вертексийн (cols[i] — i-р цэгийн өнгө)
function ribbonGeo(X, pts, w, cols, lift = 0.01) {
  const n = pts.length, P = new Float32Array(n * 6), C = new Float32Array(n * 6), I = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1, nx = -dz / L * w / 2, nz = dx / L * w / 2;
    P.set([pts[i][0] + nx, pts[i][1] + lift, pts[i][2] + nz, pts[i][0] - nx, pts[i][1] + lift, pts[i][2] - nz], i * 6);
    _c.copy(X.col(cols ? cols[i] : "#6b6258")); C.set([_c.r, _c.g, _c.b, _c.r, _c.g, _c.b], i * 6);
    if (i < n - 1) { const k = i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setAttribute("color", new T.BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// polyline-ийн дагуух байрлал: path(pts) → {len, at(s) → [x,y,z, heading]}
function path3(pts) {
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  const len = cum[cum.length - 1], out = [0, 0, 0, 0];
  return { pts, cum, len, at(s) { s = clamp(s, 0, len); let lo = 0, hi = cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
    const a = pts[lo], b = pts[hi], t = (s - cum[lo]) / ((cum[hi] - cum[lo]) || 1); out[0] = lerp(a[0], b[0], t); out[1] = lerp(a[1], b[1], t); out[2] = lerp(a[2], b[2], t); out[3] = Math.atan2(-(b[2] - a[2]), b[0] - a[0]); return out; } };
}
// тоосны үүл (InstancedMesh): puff(x,y,z, r) · upd(dt)
function dustM(X, K, n = 80, hex = "#b9a58c", op = 0.38) {
  const im = new T.InstancedMesh(K.sph, new T.MeshStandardMaterial({ color: X.col(hex), transparent: true, opacity: op, roughness: 1, depthWrite: false }), n); im.renderOrder = 5; im.frustumCulled = false;
  const P = Array.from({ length: n }, () => ({ x: 0, y: 0, z: 0, r: 0, a: -1, v: 0, dx: 0 })); let k = 0;
  for (let i = 0; i < n; i++) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
  return { mesh: im, puff(x, y, z, r = 0.4, v = 0.5, dx = 0.15) { const p = P[k]; k = (k + 1) % n; Object.assign(p, { x, y, z, r, a: 0, v: v * (0.7 + 0.6 * ((k * 0.618) % 1)), dx }); },
    clear() { P.forEach((p) => (p.a = -1)); for (let i = 0; i < n; i++) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); } im.instanceMatrix.needsUpdate = true; },
    upd(dt, life = 3.2) { let any = false; P.forEach((p, i) => { if (p.a < 0) return; any = true; p.a += dt; if (p.a > life) { p.a = -1; _m4.makeScale(0, 0, 0); } else { const t = p.a / life, s = p.r * (0.4 + 1.6 * Math.sqrt(t)) * (1 - t * t); p.y += p.v * dt; p.x += p.dx * dt; _m4.makeScale(s, s * 0.8, s); _m4.setPosition(p.x, p.y, p.z); } im.setMatrixAt(i, _m4); }); if (any) im.instanceMatrix.needsUpdate = true; return any; } };
}

const MI = {};

/* ======================= blast — Мөрийн өрөмдлөг-тэсэлгээний төсөл ======================= */
MI.blast = (X) => {
  const K = kit();
  const ROCK = {
    sand: { n: "Нүүрсний хучаас — элсэн чулуу (A 6)", A: 6, ucs: 40, rho: 2.3, c: "#a88a5c", kb: 33 },
    lime: { n: "Шохойн чулуу (A 8)", A: 8, ucs: 80, rho: 2.6, c: "#a9a08c", kb: 30 },
    porph: { n: "Порфирын хүдэр (A 10)", A: 10, ucs: 140, rho: 2.7, c: "#7d6e60", kb: 28 },
    gran: { n: "Боржин (A 12)", A: 12, ucs: 200, rho: 2.7, c: "#8c8580", kb: 25 },
  };
  const EXP = {
    anfo: { n: "ANFO (ρ 0.82 г/см³, RWS 100)", rho: 820, rws: 100, pr: 3500, c: "#f3dfae" },
    emul: { n: "Эмульс (ρ 1.20, RWS 85)", rho: 1200, rws: 85, pr: 5200, c: "#f4a6c0" },
    hanfo: { n: "Хүнд ANFO 70/30 (ρ 1.10, RWS 95)", rho: 1100, rws: 95, pr: 4300, c: "#f7c58f" },
  };
  const LIM = { res: [12.7, "Орон сууц (≤ 12.7 мм/с)"], sens: [5, "Түүхэн / мэдрэмтгий (≤ 5 мм/с)"], ind: [50, "Үйлдвэрийн барилга (≤ 50 мм/с)"] };
  const ACC = 95000, SEC = 28000, LHC = 7600, SLOW = 140; // ₮/цооног хэрэгсэл, ₮/м³ хоёрдогч бутлалт, ₮/м³ ачилт-тээвэр-бутлалт; мс/сек (дүрслэлийн удаашрал)
  let dz = null, phase = 0, drillI = 0, drillT = 0, chargeF = 0, charging = false, fire = null, shot = 0, saved = [], meas = [], lastPPV = null, analysed = false, cv = "rr";
  const YB = basePlate(X, 15.2, 6.8, 0.22, "#5a4632");
  const dyn = new T.Group(); X.add(dyn);
  // тогтмол: байшин, сейсмограф, өрмийн машин, бутлагдал (InstancedMesh)
  const house = houseM(X, K); house.scale.setScalar(0.085); X.add(house, -6.4, 0, -2.6, 0.25); X.tag(house, "Хамгаалах байгууламж (орон сууц) — бодит зай D (масштабгүй)");
  const sg = new T.Group(); X.add(sg, -5.2, 0, -1.9, 0.5);
  [0, 1, 2].forEach((i) => { const l = new T.Mesh(K.cyl, X.mat("#475569", { m: 0.5 })); const a = i * TAU / 3; seg(l, Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32, 0, 0.7, 0); l.scale.x = l.scale.z = 0.025; sg.add(l); });
  Bx(K, X.mat("#1f2937", { r: 0.5 }), 0.9, 0.55, 0.45, 0, 0.98, 0, sg);
  const seis = X.screen(0.8, 0.4, { px: 320, bg: "#04140d" }); seis.mesh.position.set(0, 1.0, 0.232); sg.add(seis.mesh);
  X.tag(sg, "Сейсмограф (3 тэнхлэгт геофон, PPV мм/с) — байгууламжийн дэргэд");
  const rig = drillM(X, K); X.add(rig.g); X.tag(rig.g, "Өрмийн машин (СБШ-250 / DM45, Ø115–250 мм)");
  const NF = 720, fragM = new T.InstancedMesh(K.rock, new T.MeshStandardMaterial({ roughness: 0.92, flatShading: true }), NF); fragM.instanceColor = new T.InstancedBufferAttribute(new Float32Array(NF * 3), 3); fragM.castShadow = true; fragM.frustumCulled = false; X.add(fragM); X.tag(fragM, "Тэсэлсэн чулуулгийн бутлагдал (хэмжээ нь Розин–Раммлерийн тархалтаас)");
  const FR = { p0: new Float32Array(NF * 3), p1: new Float32Array(NF * 3), s: new Float32Array(NF), t0: new Float32Array(NF), ax: new Float32Array(NF), big: new Uint8Array(NF) };
  const dust = dustM(X, K, 110, "#bba78f", 0.34); X.add(dust.mesh);
  const flashM = new T.InstancedMesh(K.sph, basic(X, { c: "#ffb347", op: 0.9, add: true }), 72); flashM.frustumCulled = false; flashM.renderOrder = 6; X.add(flashM);
  for (let i = 0; i < 72; i++) { _m4.makeScale(0, 0, 0); flashM.setMatrixAt(i, _m4); }
  const lblP = X.label("", [0, 3, 0], { cls: "big" }), lblS = X.label("", [-5.2, 1.6, -1.9]), lblZ = X.label("", [0, 0, 0]), lblR = X.label("", [0, 0, 0]);
  let G = null; // геометрийн байрлал (build)

  /* ---- тооцоо ---- */
  function calc(p = X.p) {
    const rk = ROCK[p.rock] || ROCK.porph, ex = EXP[p.ex] || EXP.anfo, dmm = +p.d, d = dmm / 1000, H = +p.H;
    const B = +p.Kb * d, S = +p.SB * B, J = +p.JB * B, Tm = +p.TB * B, L = H + J, Lc = Math.max(0.3, L - Tm);
    const Ah = Math.PI * d * d / 4, Qh = Ah * ex.rho * Lc, nR = +p.rows, nH = +p.nh, N = nR * nH, V1 = B * S * H, Vt = V1 * N, q = Qh / V1;
    const X50 = rk.A * q ** -0.8 * Qh ** (1 / 6) * (115 / ex.rws) ** (19 / 20), Wd = 0.05 + 0.012 * L;
    let n = (2.2 - 14 * B / dmm) * Math.sqrt((1 + S / B) / 2) * Math.max(0.05, 1 - Wd / B) * 0.1 ** 0.1 * Math.min(1, Lc / H);
    if (p.pat === "stag") n *= 1.1; n = clamp(n, 0.45, 2.6);
    const Pp = (x) => 1 - Math.exp(-0.693 * (x / X50) ** n), collar = Math.max(0, +p.TB - 0.9) * 14 * (rk.A / 10);
    const over = clamp(100 * (1 - Pp(+p.ovl)) + collar, 0, 100), fines = 100 * Pp(1), X80 = X50 * (Math.log(5) / 0.693) ** (1 / n);
    // саатлын схем: эгнээ r (0 — чөлөөт гадаргуу талын), цооног i; нэг саатал дахь цооногийн тоо npd
    const tH = +p.tH, tR = +p.tR, npd = Math.max(1, +p.npd | 0), tm = [];
    for (let r = 0; r < nR; r++) for (let i = 0; i < nH; i++) tm.push(r * tR + Math.floor(i / npd) * tH);
    const srt = tm.slice().sort((a, b) => a - b); let mc = 1; for (let i = 0, j = 0; i < srt.length; i++) { while (srt[i] - srt[j] >= 8) j++; mc = Math.max(mc, i - j + 1); }
    const W = Qh * mc, Dm = +p.dist, SD = Dm / Math.sqrt(W), PPV = 1140 * SD ** -1.6, lim = (LIM[p.lim] || LIM.res)[0];
    const Lmax = 260 * (dmm / 25.4) ** (2 / 3), mlin = Ah * ex.rho, kfr = 13.5 + 1.15 * rk.A, Lfr = Math.min(Lmax, kfr * kfr / GR * (Math.sqrt(mlin) / Math.max(0.3, Tm)) ** 2.6);
    const zoneP = Math.max(300, Math.min(1000, Math.ceil(Math.max(2 * Lfr, 300) / 50) * 50)), zoneE = Math.max(150, Math.ceil(Lfr * 1.2 / 50) * 50);
    const cD = L * +p.cDr / V1, cE = Qh * +p.cEx / V1, cA = ACC / V1, cB = cD + cE + cA, cS = over / 100 * SEC, cL = LHC * (0.72 + 0.28 * Math.sqrt(X80 / 70)), tot = cB + cS + cL;
    return { rk, ex, dmm, d, H, B, S, J, Tm, L, Lc, Qh, nR, nH, N, V1, Vt, q, X50, n, over, fines, X80, tm, mc, W, SD, PPV, lim, Lmax, Lfr, zoneP, zoneE, cD, cE, cA, cB, cS, cL, tot, Pp, HB: H / B, sdr: L * N / Vt, Qt: Qh * N, tEnd: Math.max(...tm), mass: Vt * rk.rho };
  }

  /* ---- 3D: мөр, эгнээний хавтан, цооног, холбогч ---- */
  const slabMo = own(X, "#8f8478", { r: 0.92, flat: true }), slabMt = own(X, "#8f8478", { r: 0.92, op: 0.3 });
  const holeIM = { hole: null, chg: null, stm: null, bst: null, col: null }, conIM = { m: null };
  function build() {
    kill(dyn.children[0]); const g = new T.Group(); dyn.add(g); const c = dz, p = X.p;
    const zc = 0.7, zb = -3.35, yb = YB, Wb = 15.2;
    const k = Math.min(11 / (c.nH * c.S), 3.7 / ((c.nR + 0.35) * c.B), 3.3 / c.H), Hd = c.H * k, top = yb + Hd;
    const wp = c.nH * c.S * k, x0 = 0.6 - wp / 2, x1 = 0.6 + wp / 2, zr = zc - c.nR * c.B * k;
    G = { k, Hd, top, zc, zr, x0, x1, yb, holes: [] };
    const rc = c.rk.c; slabMo.color.copy(X.col(rc)); slabMt.color.copy(X.col(rc));
    const mR = X.mat(mix(rc, "#3b2f24", 0.35), { r: 0.95, flat: true }), mF = X.mat(mix(rc, "#4a3a2a", 0.5), { r: 1 });
    // доод мөрийн талбай (урд), хоёр хажуу ба арын блок
    Bx(K, mF, Wb, 0.04, 6.8 - (zc - zb) + 0.05, 0, yb + 0.02, (zc + 3.4) / 2 + 0.02, g);
    const blk = (w, d, x, z) => { if (w > 0.01 && d > 0.01) Bx(K, mR, w, Hd, d, x, yb + Hd / 2, z, g); };
    blk(x0 + Wb / 2, zc - zb, (-Wb / 2 + x0) / 2, (zc + zb) / 2); blk(Wb / 2 - x1, zc - zb, (x1 + Wb / 2) / 2, (zc + zb) / 2); blk(x1 - x0, zr - zb, (x0 + x1) / 2, (zr + zb) / 2);
    // эгнээ бүрийн тэсрэх хавтан
    G.slabs = []; for (let r = 0; r < c.nR; r++) { const z1 = zc - r * c.B * k, z0 = zc - (r + 1) * c.B * k, s = Bx(K, X.p.cut ? slabMt : slabMo, x1 - x0, Hd, z1 - z0, (x0 + x1) / 2, yb + Hd / 2, (z0 + z1) / 2, g); X.tag(s, `Тэсрэх эгнээ ${r + 1} (эсэргүүцлийн шугам B = ${nf(c.B, 2)} м)`); G.slabs.push(s); }
    // цооногууд
    for (let r = 0; r < c.nR; r++) for (let i = 0; i < c.nH; i++) { const off = p.pat === "stag" ? (r % 2 ? 0.75 : 0.25) : 0.5; const x = x0 + (i + off) * c.S * k; G.holes.push({ x: Math.min(x, x1 - 0.05), z: zc - (r + 1) * c.B * k, r, i, t: c.tm[r * c.nH + i] }); }
    const N = c.N, rH = Math.max(0.035, c.d * k * 3.2), mk = (geo, m, n2 = N) => { const im = new T.InstancedMesh(geo, m, n2); im.frustumCulled = false; g.add(im); for (let j = 0; j < n2; j++) { _m4.makeScale(0, 0, 0); im.setMatrixAt(j, _m4); } return im; };
    holeIM.hole = mk(K.cyl, X.mat("#1b1712", { r: 1 })); holeIM.chg = mk(K.cyl, X.mat(c.ex.c, { r: 0.6, e: c.ex.c, ei: 0.12 })); holeIM.stm = mk(K.cyl, X.mat("#8d8a84", { r: 1, flat: true }));
    holeIM.bst = mk(K.cyl, X.mat("#dc2626", { r: 0.4, e: "#7f1d1d", ei: 0.4 })); holeIM.col = mk(K.tor, basic(X, { c: "#ffffff" }));
    holeIM.col.instanceColor = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3);
    X.tag(holeIM.chg, `Цэнэгийн багана (${c.ex.n.split(" (")[0]}), Q_e = ${nf(c.Qh, 0)} кг/цооног`); X.tag(holeIM.stm, `Бөглөөс (хайрга), T = ${nf(c.Tm, 2)} м`); X.tag(holeIM.bst, "Завсрын тэслүүр (бустер) + детонатор"); X.tag(holeIM.col, "Цооногийн ам — өнгө нь саатлын хугацааг заана");
    // холбогч (цахилгаан бус саатлын шугам)
    const nc = c.N + c.nR; conIM.m = mk(K.box, basic(X, { c: "#ffffff" }), nc); conIM.m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(nc * 3), 3); X.tag(conIM.m, "Гадаргуугийн саатлын холбогч (эгнээн доторх t_H, эгнээ хоорондын t_R)");
    let ci = 0; const tE = c.tEnd || 1;
    G.holes.forEach((h, j) => {
      _c.copy(X.col(ramp(h.t / tE))); holeIM.col.setColorAt(j, _c);
      if (h.i > 0) { const a = G.holes[j - 1]; const len = Math.hypot(h.x - a.x, h.z - a.z); _m4.compose(_p.set((a.x + h.x) / 2, top + 0.012, (a.z + h.z) / 2), _q.setFromAxisAngle(UP, -Math.atan2(h.z - a.z, h.x - a.x)), _s.set(len, 0.012, 0.022)); conIM.m.setMatrixAt(ci, _m4); conIM.m.setColorAt(ci++, _c); }
    });
    for (let r = 0; r < c.nR; r++) { const a = G.holes[r * c.nH], b = r ? G.holes[(r - 1) * c.nH] : { x: a.x, z: zc + 0.2 }; _c.copy(X.col("#f8fafc")); _m4.compose(_p.set(a.x - 0.06, top + 0.014, (a.z + b.z) / 2), _q.identity(), _s.set(0.026, 0.014, Math.abs(b.z - a.z))); conIM.m.setMatrixAt(ci, _m4); conIM.m.setColorAt(ci++, _c); }
    conIM.m.instanceColor.needsUpdate = true; holeIM.col.instanceColor.needsUpdate = true;
    // овоолго (muckpile) — өндрийн тор
    const mg = new T.PlaneGeometry(x1 - x0 + 1.2, 1, 30, 26); mg.rotateX(-Math.PI / 2);
    G.muck = new T.Mesh(mg, X.mat(mix(rc, "#6b5a48", 0.2), { r: 1, flat: true })); G.muck.visible = false; g.add(G.muck); X.tag(G.muck, "Тэсэлгээний овоолго (muckpile)");
    const thr = c.H * (0.55 + 2.3 * Math.max(0, c.q - 0.22)) * k, zs0 = zr - 0.1, zs1 = Math.min(3.3, zc + 0.15 + thr); G.thr = thr / k;
    const P = mg.attributes.position; for (let j = 0; j < P.count; j++) { const u = P.getZ(j) + 0.5, x = P.getX(j), z = lerp(zs0, zs1, u), ex2 = clamp(1 - Math.max(0, Math.abs(x) - (x1 - x0) / 2) / 0.6, 0, 1);
      const hz = z < zc ? lerp(0.55, 0.8, (z - zs0) / (zc - zs0)) * Hd : 0.8 * Hd * Math.max(0, 1 - (z - zc) / (zs1 - zc)) ** 1.25; P.setXYZ(j, x + (x0 + x1) / 2, yb + 0.01 + hz * ex2 * (0.92 + 0.08 * Math.sin(x * 9 + z * 7)), z); }
    mg.computeVertexNormals(); G.zs0 = zs0; G.zs1 = zs1;
    // аюулгүйн бүсийн цагираг
    const ring = new T.Mesh(new T.RingGeometry(5.9, 6.0, 72), basic(X, { c: "#dc2626", op: 0.7, side: true })); ring.rotation.x = -Math.PI / 2; ring.position.set(0.6, top + 0.03, (zc + zr) / 2); g.add(ring); G.ring = ring; X.tag(ring, "Тэсэлгээний аюулгүйн бүс (масштабгүй дүрслэл)");
    house.position.y = top; sg.position.y = top; lblS.pos = [-5.2, top + 1.6, -1.9];
    shadow(g); placeFrags(); layHoles(); posRig(-1); rig.g.scale.setScalar(k); rig.g.visible = phase < 3;
    lblP.obj = null; lblP.pos = [0.6, top + 2.9, zr]; lblZ.pos = [0.6 + 5.95 * 0.71, top + 0.35, (zc + zr) / 2 + 5.95 * 0.71];
    fragM.visible = false; G.muck.visible = false; ring.visible = phase >= 2;
  }
  // цооногийн инстансуудыг үе шатанд нь тааруулна (өрөмдсөн, цэнэглэсэн)
  function layHoles() {
    const c = dz, k = G.k, rH = Math.max(0.035, c.d * k * 3.2), yb = G.yb, yJ = yb - c.J * k, fired = phase >= 3;
    G.holes.forEach((h, j) => {
      const on = !fired && j < drillI, yT = G.top, mark = !fired;
      const set = (im, y, len, r) => { if (!on || len <= 0) _m4.makeScale(0, 0, 0); else { _m4.makeScale(r, len, r); _m4.setPosition(h.x, y, h.z); } im.setMatrixAt(j, _m4); };
      set(holeIM.hole, Math.max(yb, yJ), yT - Math.max(yb, yJ) - 0.004, rH * 0.92);
      const cf = phase >= 2 ? 1 : chargeF, lc = c.Lc * k * clamp(cf * 1.6, 0, 1), st = c.Tm * k * clamp((cf - 0.62) / 0.38, 0, 1);
      set(holeIM.chg, Math.max(yb + 0.002, yJ), cf > 0 ? lc - Math.max(0, yb + 0.002 - yJ) : 0, rH);
      set(holeIM.bst, Math.max(yb + 0.02, yJ + 0.15 * c.Lc * k), cf > 0.15 ? 0.09 : 0, rH * 1.15);
      set(holeIM.stm, yT - st, st, rH * 1.02);
      if (!mark) _m4.makeScale(0, 0, 0); else { const rr2 = rH * (on ? 1.9 : 1.3); _m4.makeScale(rr2, rr2 * 0.6, rr2); _m4.setPosition(h.x, yT + 0.01, h.z); } holeIM.col.setMatrixAt(j, _m4);
    });
    for (const k2 in holeIM) holeIM[k2].instanceMatrix.needsUpdate = true;
    conIM.m.visible = phase >= 2 && !fired;
  }
  function posRig(j) {
    const h = G.holes[clamp(j, 0, G.holes.length - 1)], k = G.k;
    if (j < 0) { rig.g.position.set(G.x1 + 0.9, G.top, G.zr - 0.5); rig.g.rotation.y = Math.PI / 2; rig.setMast(1); return; }
    rig.g.position.set(h.x - 3.6 * k, G.top, h.z - 0.9 * k); rig.g.rotation.y = 0;
  }
  // бутлагдлын хэсгүүд: эх байрлал (хавтан дотор), зорилтот (овоолго), хэмжээ — RR тархалтаас
  function placeFrags() {
    const c = dz, k = G.k, rr0 = rng(9001 + shot * 131), nH = G.holes.length; let nb = 0;
    for (let i = 0; i < NF; i++) {
      const h = G.holes[i % nH], u = rr0(), xs = c.X50 * (-Math.log(1 - u * 0.995) / 0.693) ** (1 / c.n), big = xs > +X.p.ovl;
      FR.big[i] = big ? 1 : 0; if (big) nb++;
      FR.s[i] = clamp(xs / 100 * k * 0.95, 0.02, 0.3);
      FR.p0[i * 3] = h.x + (rr0() - 0.5) * c.S * k; FR.p0[i * 3 + 1] = G.yb + rr0() * G.Hd; FR.p0[i * 3 + 2] = h.z + rr0() * c.B * k;
      const front = 1 - h.r / Math.max(1, c.nR), zt = lerp(G.zs0 + 0.1, G.zs1 - 0.05, clamp(rr0() ** 0.85 * (0.45 + 0.7 * front), 0, 1)), xt = clamp(h.x + (rr0() - 0.5) * 0.6, G.x0 - 0.4, G.x1 + 0.4);
      const Hd = G.Hd, hz = zt < G.zc ? lerp(0.55, 0.8, (zt - G.zs0) / (G.zc - G.zs0)) * Hd : 0.8 * Hd * Math.max(0, 1 - (zt - G.zc) / (G.zs1 - G.zc)) ** 1.25;
      FR.p1[i * 3] = xt; FR.p1[i * 3 + 1] = G.yb + hz * (0.7 + 0.32 * rr0()) + FR.s[i] * 0.4; FR.p1[i * 3 + 2] = zt;
      FR.t0[i] = h.t / SLOW + rr0() * 0.08; FR.ax[i] = rr0() * TAU;
      _c.copy(X.col(mix(c.rk.c, "#4b3f33", rr0() * 0.4))); fragM.setColorAt(i, _c);
    }
    FR.nb = nb; fragM.instanceColor.needsUpdate = true; tintBig(analysed);
  }
  function tintBig(on) { const c = dz, rr0 = rng(77); for (let i = 0; i < NF; i++) { _c.copy(X.col(FR.big[i] && on ? "#ea580c" : mix(c.rk.c, "#4b3f33", rr0() * 0.4))); fragM.setColorAt(i, _c); } fragM.instanceColor.needsUpdate = true; }
  function fragPose(tt) {
    for (let i = 0; i < NF; i++) {
      const a = clamp((tt - FR.t0[i]) / 1.15, 0, 1), s = tt < FR.t0[i] ? 0 : FR.s[i], i3 = i * 3;
      const x = lerp(FR.p0[i3], FR.p1[i3], smo(a)), z = lerp(FR.p0[i3 + 2], FR.p1[i3 + 2], a), y = lerp(FR.p0[i3 + 1], FR.p1[i3 + 1], a) + Math.sin(Math.PI * a) * (0.6 + 1.4 * s) * G.Hd * 0.35;
      _e.set(FR.ax[i] + a * 6, FR.ax[i] * 0.7 + a * 4, 0); _q.setFromEuler(_e); _m4.compose(_p.set(x, y, z), _q, _s.set(s, s * 0.8, s)); fragM.setMatrixAt(i, _m4);
    }
    fragM.instanceMatrix.needsUpdate = true;
  }

  /* ---- сейсмограмм, графикууд ---- */
  function drawSeis(pk) {
    seis.set((c, W, H) => { c.strokeStyle = "#134e2f"; c.lineWidth = 1; for (let x = 0; x < W; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } c.beginPath(); c.moveTo(0, H / 2); c.lineTo(W, H / 2); c.stroke();
      if (pk == null) { txt(c, "PPV — хэмжилт хүлээж байна", W / 2, H / 2, { f: F(15, 700), c: "#7dffb2", a: "center" }); return; }
      const d = dz, f = 14 + 10 * (1 - d.rk.A / 12), tw = d.tEnd + 260, A = []; let mx = 1e-9;
      for (let i = 0; i < 300; i++) { const t = i / 300 * tw; let v = 0; for (const t0 of d.tm) { const dt = t - t0 - 20; if (dt > 0) v += Math.exp(-dt / 55) * Math.sin(TAU * f * dt / 1000) * (0.85 + 0.3 * Math.sin(t0)); } A.push(v); mx = Math.max(mx, Math.abs(v)); }
      c.strokeStyle = "#7dffb2"; c.lineWidth = 2; c.beginPath(); A.forEach((v, i) => { const x = i / 299 * W, y = H / 2 - v / mx * H * 0.38; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
      txt(c, `PPV = ${nf(pk, 2)} мм/с`, 8, 16, { f: F(18, 800), c: pk > d.lim ? "#fca5a5" : "#7dffb2" }); txt(c, `${nf(tw, 0)} мс`, W - 6, H - 12, { f: F(12, 700), c: "#4ade80", a: "right" }); });
  }
  const RRS = ["Одоогийн төсөл", "Хадгалсан 1", "Хадгалсан 2", "Хадгалсан 3"];
  function rrPts(X50, n) { const out = []; for (let i = 0; i <= 48; i++) { const lx = -0.5 + i * 3.1 / 48, x = 10 ** lx; out.push([+lx.toFixed(3), +(100 * (1 - Math.exp(-0.693 * (x / X50) ** n))).toFixed(2)]); } return out; }
  function setChart() {
    const c = dz, ov = +X.p.ovl; X.bars(null);
    if (cv === "rr") {
      X.chartCfg({ x: "lg x (x — ширхгийн хэмжээ, см)", y: "Нэвтрэлт P(x), %", type: "line", xr: [-0.5, 2.6], yr: [0, 100], logy: false, series: RRS.map((n, i) => ({ n: i && !saved[i - 1] ? "" : i ? `${n}: q ${nf(saved[i - 1].q, 2)}` : n, c: ["#2563eb", "#f59e0b", "#16a34a", "#7c3aed"][i] })), lines: [{ x: lg(ov), n: `том ${ov} см`, c: "#dc2626" }, { x: 0, n: "нарийн 1 см", c: "#64748b" }, { y: 50, n: "X₅₀", c: "#94a3b8" }] });
      X.plotSet(0, rrPts(c.X50, c.n)); saved.forEach((s, i) => X.plotSet(i + 1, rrPts(s.X50, s.n)));
    } else if (cv === "ppv") {
      X.chartCfg({ x: "Масштабласан зай SD = D/√W, м/кг½", y: "PPV, мм/с (лог)", type: "both", xr: [0, 160], yr: [0.1, 300], logy: true, series: [{ n: "USBM: 1140·SD^−1.6", c: "#2563eb" }, { n: "Хэмжилт", c: "#e11d48" }, { n: "Одоогийн төсөл", c: "#16a34a" }], lines: [{ y: c.lim, n: `хязгаар ${c.lim} мм/с`, c: "#dc2626" }] });
      const law = []; for (let sd = 3; sd <= 160; sd *= 1.35) law.push([+sd.toFixed(2), +(1140 * sd ** -1.6).toFixed(3)]);
      X.plotSet(0, law); X.plotSet(1, meas.map((m) => [m.sd, m.v])); X.plotSet(2, [[+c.SD.toFixed(2), +c.PPV.toFixed(3)]]);
    } else {
      X.chartCfg({ x: "Хувийн зарцуулалт q, кг/м³ (K_b-ийг 20–40 хооронд өөрчлөв)", y: "Өртөг, мянган ₮/м³", type: "line", xr: null, yr: null, logy: false, series: [{ n: "Өрөмдлөг-тэсэлгээ", c: "#f59e0b" }, { n: "Хоёрдогч бутлалт + ачилт-бутлалт", c: "#7c3aed" }, { n: "Нийт", c: "#2563eb" }, { n: "Одоогийн", c: "#e11d48" }], lines: [] });
      const A = [], Bq = [], Cq = []; for (let kb = 20; kb <= 40.001; kb += 1) { const r = calc(Object.assign({}, X.p, { Kb: kb })); A.push([+r.q.toFixed(3), +(r.cB / 1000).toFixed(3)]); Bq.push([+r.q.toFixed(3), +((r.cS + r.cL) / 1000).toFixed(3)]); Cq.push([+r.q.toFixed(3), +(r.tot / 1000).toFixed(3)]); }
      [A, Bq, Cq].forEach((s, i) => X.plotSet(i, s.reverse())); X.plotSet(3, [[+c.q.toFixed(3), +(c.tot / 1000).toFixed(3)]]);
    }
  }

  /* ---- үйлдлүүд ---- */
  function autoDesign() {
    const rk = ROCK[X.p.rock], ex = EXP[X.p.ex], kb = rk.kb + (X.p.ex === "emul" ? 4 : X.p.ex === "hanfo" ? 2 : 0);
    X.setParam("Kb", clamp(kb, 20, 40)); X.setParam("SB", X.p.pat === "stag" ? 1.15 : 1.25); X.setParam("JB", 0.3); X.setParam("TB", rk.A >= 10 ? 0.75 : 0.85);
    X.setParam("tH", clamp(Math.round(5 * +X.p.SB * kb * +X.p.d / 1000), 9, 100)); X.setParam("tR", clamp(Math.round(14 * kb * +X.p.d / 1000), 9, 100)); X.setParam("npd", 1);
    X.note(`Дүрмээр: K_b = ${clamp(kb, 20, 40)} (${rk.n.split(" (")[0]}, ${ex.n.split(" (")[0]}), S/B = ${X.p.SB}, J = 0.3B, T = ${X.p.TB}B, саатал ≈ 5 мс/м · 14 мс/м`);
    refresh(true); X.step(1);
  }
  function refresh(geo) { dz = calc(); if (geo) { if (phase >= 3) { fire = null; dust.clear(); } phase = Math.min(phase, 2); if (phase >= 1 && drillI < dz.N) phase = 0; drillI = Math.min(drillI, dz.N); if (phase === 0) { chargeF = 0; charging = false; } build(); } setChart(); conclude(false); }
  function rowNow() { const c = dz; X.row([+c.B.toFixed(2), +c.S.toFixed(2), +c.Qh.toFixed(1), +c.q.toFixed(3), +c.X50.toFixed(1), +c.n.toFixed(2), +c.over.toFixed(1), +(lastPPV ?? c.PPV).toFixed(2), Math.round(c.tot)]); }
  function conclude(show = true) {
    const c = dz; if (!show && !analysed) { X.result(null); return; }
    let t = `B = ${nf(c.B, 2)} м, S = ${nf(c.S, 2)} м, H/B = ${nf(c.HB, 1)} (${c.HB >= 3 ? "хатуулаг сайн" : c.HB >= 2 ? "хангалттай" : "<b>муу — B-г багасга</b>"}); q = <b>${nf(c.q, 2)} кг/м³</b>, X<sub>50</sub> = <b>${nf(c.X50, 1)} см</b>, n = ${nf(c.n, 2)}, том бутлагдал (&gt; ${X.p.ovl} см) <b>${nf(c.over, 1)} %</b>, нарийн (&lt; 1 см) ${nf(c.fines, 1)} %. `;
    t += c.PPV > c.lim ? `<b>PPV = ${nf(c.PPV, 1)} мм/с &gt; ${c.lim}</b> — нэг саатлын цэнэгийг (W = ${nf(c.W, 0)} кг) бууруулах (саатлыг салгах, цооног бүрт өөр саатал). ` : `PPV = ${nf(c.PPV, 2)} мм/с ≤ ${c.lim} мм/с (W = ${nf(c.W, 0)} кг/саатал). `;
    if (+X.p.TB < 0.7) t += `Бөглөөс бага (T = ${X.p.TB}B) — шидэгдэл ${nf(c.Lfr, 0)} м хүртэл, агаарын цохилт! `; else if (+X.p.TB > 1.0) t += `Бөглөөс их — оройн бүсээс том бутлагдал нэмэгдэнэ. `;
    t += `Нийт өртөг ${thou(c.tot)} ₮/м³ (тэсэлгээ ${thou(c.cB)} + хоёрдогч ${thou(c.cS)} + ачилт-бутлалт ${thou(c.cL)}).`;
    X.result(t);
  }
  function startFire() {
    if (fire && !fire.done) return;
    if (phase < 2) { drillI = dz.N; phase = 2; chargeF = 1; charging = false; layHoles(); G.ring.visible = true; X.note("Цооногуудыг өрөмдөж цэнэглэсэн төлөвт шилжүүлэв (автомат)"); }
    shot++; placeFrags(); phase = 3; fire = { t: 0, done: false, end: dz.tEnd / SLOW + 1.6 }; rig.g.visible = false; conIM.m.visible = false; layHoles();
    G.slabs.forEach((s) => (s.visible = true)); fragM.visible = true; fragPose(0); G.muck.visible = true; G.muck.scale.y = 0.001; G.muck.position.y = G.yb * (1 - 0.001);
    const r = rng(500 + shot); lastPPV = dz.PPV * (1 + 0.1 * gss(r)); X.step(3); X.note(`Тэсэлгээ: ${dz.N} цооног, ${nf(dz.tEnd, 0)} мс-ийн дараалал, W_max = ${nf(dz.W, 0)} кг/саатал`);
  }
  function measurePPV() {
    const c = dz, r = rng(9100 + shot * 17 + meas.length); const v = c.PPV * (1 + 0.1 * gss(r)), sdN = c.SD * (1 + 0.04 * gss(r));
    lastPPV = v; meas.push({ sd: +sdN.toFixed(2), v: +v.toFixed(3) }); if (meas.length > 40) meas.shift(); drawSeis(v); X.step(5);
    if (cv !== "ppv") { cv = "ppv"; X.setParam("cv", "ppv"); } setChart();
    X.note(`PPV = ${nf(v, 2)} мм/с (D = ${c.SD * Math.sqrt(c.W) | 0} м, W = ${nf(c.W, 0)} кг) — ${v > c.lim ? "ХЯЗГААР ХЭТЭРСЭН" : "хязгаарт багтсан"}`, v > c.lim);
  }

  const I = {
    title: "Ил уурхайн технологи: мөрийн өрөмдлөг-тэсэлгээний параметр, бутлагдлын таамаг (Kuz-Ram), доргио",
    goal: "Цооногийн диаметр, мөрийн өндөр, чулуулгийн шинжээр <b>эсэргүүцлийн шугам, цооног хоорондын зай, хэт өрөмдлөг, бөглөөс, цэнэгийн хэмжээ, хувийн зарцуулалт</b>-ыг тооцоолж тэсэлгээний сүлжээ, саатлын схем зохиох; Kuz-Ram загвараар <b>бутлагдлын ширхгийн бүрэлдэхүүн</b>, том бутлагдлын хувийг таамаглах; <b>газрын доргио (PPV)</b>, шидэгдлийн аюулгүйн зайг шалгаж 1 м³-ийн өртгийг оновчлох.",
    kit: ["Өрмийн машин (СБШ-250 / DM45, Ø115–250 мм)", "ANFO / эмульсийн тэсрэх бодис, завсрын тэслүүр (бустер), цахилгаан бус/электрон детонатор", "Бөглөөсийн хайрга", "Сейсмограф (PPV)", "Дрон/зураг шинжилгээний программ (бутлагдал)", "Тэсэлгээний паспорт"],
    theory: "<p><b>Сүлжээний параметр:</b> эсэргүүцлийн шугам B = K<sub>b</sub>·d (K<sub>b</sub> 25–35 ANFO; 30–40 эмульс; хатуу чулуулагт бага), цооног хоорондын зай S = (1.15–1.4)·B (шатрын байрлалд), хэт өрөмдлөг J = 0.3·B, бөглөөс T = (0.7–1.0)·B, цооногийн урт L = H + J. Мөрийн хатуулаг H/B: 3–4 сайн, &lt; 2 муу.</p>" +
      "<p><b>Цэнэг:</b> Q<sub>e</sub> = (πd²/4)·ρ<sub>e</sub>·(L − T) (ρ<sub>e</sub>: ANFO 0.80–0.85, эмульс 1.15–1.25 г/см³); хувийн зарцуулалт q = Q<sub>e</sub>/(B·S·H) (0.3–1.0 кг/м³); хувийн өрөмдлөг = L/(B·S·H), м/м³.</p>" +
      "<p><b>Kuz-Ram (Cunningham):</b> X<sub>50</sub> = A·q<sup>−0.8</sup>·Q<sub>e</sub><sup>1/6</sup>·(115/RWS)<sup>19/20</sup> см (A — чулуулгийн коэффициент 4–13; RWS: ANFO 100, эмульс ≈ 80–95). Жигд байдлын индекс n = (2.2 − 14B/d)·√((1 + S/B)/2)·(1 − W/B)·(|BCL − CCL|/L<sub>c</sub> + 0.1)<sup>0.1</sup>·L<sub>c</sub>/H (d — мм, W — өрөмдлөгийн хазайлт, м; нэг төрлийн цэнэгт BCL = CCL); шатрын байрлалд n × 1.1. Розин–Раммлер: P(x) = 1 − exp(−0.693·(x/X<sub>50</sub>)<sup>n</sup>).</p>" +
      "<p><b>Газрын доргио:</b> PPV = K·(D/√W)<sup>−β</sup> мм/с (USBM: K ≈ 1140, β ≈ 1.6; W — нэг саатлаар (8 мс цонхонд) тэсрэх хамгийн их цэнэг, кг; D — зай, м). Хязгаар: орон сууц 5–12.7 мм/с (давтамжаас хамаарна), үйлдвэрийн барилга 25–50 мм/с. Бүх цооногийг нэг саатлаар тэсэлбэл W олон дахин өснө.</p>" +
      "<p><b>Шидэгдэл:</b> Лундборгийн дээд хязгаар L<sub>max</sub> ≈ 260·d<sup>2/3</sup> м (d — инч); бөглөөсөөс хамаарах тооцоо (Richards–Moore, кратер): L = k²/g·(√m/T)<sup>2.6</sup> (m — цэнэгийн шугаман масс, кг/м). Хүний аюулгүйн радиус ≥ 300–500 м.</p>" +
      "<p><b>Саатал:</b> эгнээн доторх 3–8 мс/м (S-ийн), эгнээ хоорондын 10–30 мс/м (B-ийн). <b>Өртөг:</b> (өрөмдлөг ₮/м × L + ТБ ₮/кг × Q<sub>e</sub> + хэрэгсэл)/(B·S·H); том бутлагдал → хоёрдогч бутлалт, экскаваторын бүтээмж буурна — нийт өртгийн минимум нь тэсэлгээний өртгийн минимумтай давхцахгүй. Үнэ — жишээ.</p>",
    safety: "Тэсэлгээний аюулгүйн бүс (хүн ≥ 300–500 м, тоног төхөөрөмж ≥ 150–200 м), дохио, харуул; цэнэглэх үед гал, гар утас, аянгын аюул; дутуу тэсэрсэн цооногийг зөвхөн тэсэлгээчин устгана; тоос, хорт хий (NOx) сарнитал хүлээх.",
    steps: ["Чулуулгийн бат бэх, ан цавшил, мөрийн өндөр, цооногийн диаметрийг оруулна", "B, S, J, T-г тооцож сүлжээг зохионо", "Цэнэгийн хэмжээ, хувийн зарцуулалтыг тооцоолно", "Саатлын схемийг сонгож тэсэлнэ", "Бутлагдлын муруй, том бутлагдлын хувийг үнэлнэ", "PPV, шидэгдэл, өртгийг шалгаж параметрийг сайжруулна"],
    params: [
      { k: "rock", n: "Чулуулаг (A — чулуулгийн коэфф.)", opts: Object.entries(ROCK).map(([k, v]) => [k, v.n]), v: "porph" },
      { k: "d", n: "Цооногийн диаметр d", opts: [["115", "115 мм"], ["165", "165 мм"], ["215", "215 мм"], ["250", "250 мм"]], v: "165" },
      { k: "H", n: "Мөрийн өндөр H", u: "м", min: 8, max: 18, step: 0.5, v: 15 },
      { k: "Kb", n: "Эсэргүүцлийн шугамын коэфф. K_b", u: "", min: 20, max: 40, step: 1, v: 28 },
      { k: "SB", n: "S/B", u: "", min: 1, max: 1.5, step: 0.05, v: 1.25 },
      { k: "TB", n: "Бөглөөс T/B", u: "", min: 0.5, max: 1.3, step: 0.05, v: 0.8 },
      { k: "JB", n: "Хэт өрөмдлөг J/B", u: "", min: 0, max: 0.5, step: 0.05, v: 0.3 },
      { k: "ex", n: "Тэсрэх бодис", opts: Object.entries(EXP).map(([k, v]) => [k, v.n]), v: "anfo" },
      { k: "pat", n: "Сүлжээ", opts: [["sq", "Дөрвөлжин"], ["stag", "Шатрын (staggered)"]], v: "sq" },
      { k: "rows", n: "Эгнээний тоо", u: "", min: 2, max: 6, step: 1, v: 4 },
      { k: "nh", n: "Эгнээн дэх цооног", u: "", min: 4, max: 12, step: 1, v: 8 },
      { k: "tH", n: "Саатал эгнээн дотор t_H", u: "мс", min: 9, max: 100, step: 1, v: 25 },
      { k: "tR", n: "Саатал эгнээ хооронд t_R", u: "мс", min: 9, max: 100, step: 1, v: 65 },
      { k: "npd", n: "Нэг саатал дахь цооног", u: "", min: 1, max: 8, step: 1, v: 1 },
      { k: "dist", n: "Байгууламж хүртэлх зай D", u: "м", min: 100, max: 3000, step: 50, v: 800 },
      { k: "lim", n: "Байгууламжийн PPV хязгаар", opts: Object.entries(LIM).map(([k, v]) => [k, v[1]]), v: "res" },
      { k: "ovl", n: "Том бутлагдлын хязгаар", u: "см", min: 60, max: 150, step: 5, v: 100 },
      { k: "cDr", n: "Өрөмдлөгийн үнэ (жишээ)", u: "₮/м", min: 20000, max: 120000, step: 5000, v: 60000 },
      { k: "cEx", n: "Тэсрэх бодисын үнэ (жишээ)", u: "₮/кг", min: 2000, max: 9000, step: 100, v: 3500 },
      { k: "cut", n: "Зүсэлт: цэнэгийн баганыг харуулах", bool: true, v: true },
      { k: "cv", n: "График", opts: [["rr", "Бутлагдлын муруй (Розин–Раммлер)"], ["ppv", "PPV – масштабласан зай"], ["cost", "Өртөг – хувийн зарцуулалт"]], v: "rr" },
    ],
    actions: [{ k: "design", n: "Дүрмээр зохиох", icon: "check" }, { k: "drill", n: "Өрөмдөх", icon: "play" }, { k: "charge", n: "Цэнэглэх", icon: "drop" }, { k: "fire", n: "Тэслэх", pri: true, icon: "fire" }, { k: "frag", n: "Бутлагдлын шинжилгээ", icon: "eye" }, { k: "ppv", n: "PPV хэмжих", icon: "zap" }, { k: "rec", n: "Бүртгэх / хадгалах", icon: "rec" }],
    chart: { x: "lg x (x — ширхгийн хэмжээ, см)", y: "Нэвтрэлт P(x), %", type: "line", series: [{ n: "Одоогийн төсөл" }] },
    cols: ["B, м", "S, м", "Q_e, кг", "q, кг/м³", "X50, см", "n", "Том бутлагдал, %", "PPV, мм/с", "₮/м³"],
    view: { pos: [0.6, 11.5, 14.5], target: [0.2, 1.0, -0.2] },
    reset() {
      phase = 0; drillI = 0; drillT = 0; chargeF = 0; charging = false; fire = null; shot = 0; saved = []; meas = []; lastPPV = null; analysed = false; cv = X.p.cv || "rr";
      dust.clear(); dz = calc(); build(); drawSeis(null); setChart(); X.result(null); X.clearRows();
    },
    onParam(k, v) {
      if (k === "cv") { cv = v; setChart(); return; }
      if (k === "cut") { G.slabs.forEach((s) => (s.material = v ? slabMt : slabMo)); return; }
      if (k === "ex") X.setParam("cEx", EXP[v].pr);
      if (k === "lim" || k === "dist" || k === "cDr" || k === "cEx" || k === "ovl") { dz = calc(); if (k === "ovl") placeFrags(); setChart(); conclude(false); return; }
      analysed = false; refresh(true);
    },
    onAction(k) {
      if (k === "design") autoDesign();
      else if (k === "drill") { if (fire && !fire.done) return; if (phase >= 3) refresh(true); drillI = 0; drillT = 0; phase = 1; chargeF = 0; charging = false; rig.g.visible = true; layHoles(); X.step(1); }
      else if (k === "charge") { if (phase >= 3) { X.note("Шинэ сүлжээ өрөмдөнө үү", true); return; } if (drillI < dz.N) { drillI = dz.N; phase = 1; X.note("Өрөмдлөгийг дуусгав"); } charging = true; chargeF = 0; G.ring.visible = true; posRig(-1); X.step(2); }
      else if (k === "fire") startFire();
      else if (k === "frag") { if (phase < 3) { X.note("Эхлээд тэслэнэ үү (бутлагдлыг овоолгоос шинжилнэ)", true); return; } analysed = true; tintBig(true); cv = "rr"; X.setParam("cv", "rr"); setChart(); rowNow(); conclude(true); X.step(4); X.note(`Шинжилгээ: том бутлагдал ${nf(dz.over, 1)} % (${FR.nb} / ${NF} дүрсэлсэн ширхэг), X₅₀ = ${nf(dz.X50, 1)} см`); }
      else if (k === "ppv") measurePPV();
      else if (k === "rec") { rowNow(); saved.unshift({ X50: dz.X50, n: dz.n, q: dz.q }); saved = saved.slice(0, 3); setChart(); conclude(true); X.step(5); }
    },
    tick(dt) {
      if (phase === 1 && drillI < dz.N) { drillT += dt; rig.setMast(1); posRig(drillI); rig.rod.rotation.y += dt * 30; if (drillT > 0.14) { drillT = 0; const h = G.holes[drillI]; dust.puff(h.x, G.top + 0.05, h.z, 0.12, 0.25, 0.05); drillI++; layHoles(); if (drillI >= dz.N) { posRig(-1); X.note(`${dz.N} цооног өрөмдөв: нийт ${nf(dz.L * dz.N, 0)} м`); } } }
      if (charging) { chargeF = Math.min(1, chargeF + dt / 2.2); layHoles(); if (chargeF >= 1) { charging = false; phase = 2; layHoles(); X.note(`Цэнэглэв: ${nf(dz.Qt / 1000, 2)} т тэсрэх бодис, бөглөөс T = ${nf(dz.Tm, 2)} м`); } }
      if (fire && !fire.done) {
        const t0 = fire.t; fire.t += dt; const ms = fire.t * SLOW;
        G.holes.forEach((h, j) => { const a = (fire.t - h.t / SLOW); if (a >= 0 && t0 - h.t / SLOW < 0) { dust.puff(h.x, G.top + 0.1, h.z, 0.35 + G.k * 1.2, 0.9, 0.12); dust.puff(h.x, G.top + 0.3, h.z + 0.2, 0.3, 0.6, 0.2); }
          const s = a >= 0 && a < 0.16 ? (0.1 + 0.25 * Math.sin(a / 0.16 * Math.PI)) : 0; _m4.makeScale(s, s * 1.6, s); _m4.setPosition(h.x, G.top + 0.1, h.z); flashM.setMatrixAt(j, _m4); });
        flashM.instanceMatrix.needsUpdate = true;
        G.slabs.forEach((s, r) => { const tr = r * +X.p.tR / SLOW; s.visible = fire.t < tr + 0.06; if (s.visible && fire.t > tr) s.scale.y = G.Hd * 1.07; });
        fragPose(fire.t); const m = clamp(fire.t / fire.end, 0, 1); G.muck.scale.y = Math.max(0.001, smo(m * 1.3)); G.muck.position.y = G.yb * (1 - G.muck.scale.y);
        setL(lblR, `t = ${nf(Math.min(ms, dz.tEnd), 0)} мс`);
        if (fire.t >= fire.end) { fire.done = true; for (let j = 0; j < 72; j++) { _m4.makeScale(0, 0, 0); flashM.setMatrixAt(j, _m4); } flashM.instanceMatrix.needsUpdate = true; G.ring.visible = false; X.note(`Тэсэлгээ дууслаа: ${thou(dz.mass)} т чулуулаг, шидэлтийн урт ≈ ${nf(G.thr, 0)} м`); }
      }
      dust.upd(dt, 3.6);
      lblR.show(!!fire && !fire.done); if (fire && !fire.done) lblR.pos = [G.x1, G.top + 1.6, G.zc];
      const c = dz;
      setL(lblP, phase >= 3 ? `X₅₀ = ${nf(c.X50, 1)} см · том ${nf(c.over, 1)} %` : `${c.nR} × ${c.nH} цооног · B ${nf(c.B, 1)} × S ${nf(c.S, 1)} м · q ${nf(c.q, 2)} кг/м³`);
      setL(lblS, `D = ${c.SD * Math.sqrt(c.W) | 0} м · PPV ${nf(lastPPV ?? c.PPV, 1)} мм/с`); setL(lblZ, `Аюулгүйн бүс: хүн ≥ ${c.zoneP} м, техник ≥ ${c.zoneE} м`); lblZ.show(phase >= 2 && !(fire && fire.done));
    },
    read() {
      const c = dz; if (!c) return [];
      return [["B / S / J / T", `${nf(c.B, 2)} / ${nf(c.S, 2)} / ${nf(c.J, 2)} / ${nf(c.Tm, 2)}`, "м"], ["L / цэнэгийн урт", `${nf(c.L, 2)} / ${nf(c.Lc, 2)}`, "м"], ["Цэнэг / цооног", nf(c.Qh, 1), "кг"], ["Нийт ТБ", nf(c.Qt / 1000, 2), "т"],
        ["Эзлэхүүн (цул)", thou(c.Vt), "м³"], ["Хувийн зарцуулалт q", nf(c.q, 3), "кг/м³"], ["Хувийн өрөмдлөг", nf(c.sdr, 3), "м/м³"], ["H/B", nf(c.HB, 2)], ["X₅₀ / X₈₀", `${nf(c.X50, 1)} / ${nf(c.X80, 1)}`, "см"], ["n (жигд байдал)", nf(c.n, 2)],
        ["Том бутлагдал", nf(c.over, 1), "%"], ["Нарийн (< 1 см)", nf(c.fines, 2), "%"], ["W / саатал", `${nf(c.W, 0)} (${c.mc} цооног)`, "кг"], ["PPV байгууламжид", `${nf(lastPPV ?? c.PPV, 2)} / ${c.lim}`, "мм/с"],
        ["Шидэгдэл (R–M / Лундборг)", `${nf(c.Lfr, 0)} / ${nf(c.Lmax, 0)}`, "м"], ["₮/м³: өрөм / ТБ / хоёрдогч", `${thou(c.cD)} / ${thou(c.cE + c.cA)} / ${thou(c.cS)}`], ["Нийт өртөг", thou(c.tot), "₮/м³"]];
    },
    busy: () => !!(fire && !fire.done) || charging || (phase === 1 && drillI < (dz?.N || 0)),
    snap: () => ({ phase, drillI, shot, saved, meas, lastPPV, analysed }),
    load(s) {
      if (!s) return; saved = s.saved || []; meas = s.meas || []; lastPPV = s.lastPPV ?? null; analysed = !!s.analysed; shot = +s.shot || 0;
      dz = calc(); phase = 0; drillI = 0; build(); drillI = +s.drillI || 0; phase = Math.min(2, +s.phase || 0); chargeF = phase >= 2 ? 1 : 0; layHoles(); G.ring.visible = phase >= 2;
      if (+s.phase >= 3) { startFire(); fire.t = fire.end; fire.done = true; fragPose(1e3); G.muck.scale.y = 1; G.muck.position.y = 0; G.slabs.forEach((sl) => (sl.visible = false)); }
      if (lastPPV != null) drawSeis(lastPPV); setChart(); conclude(analysed);
    },
    dispose() { K.dispose(); },
  };
  return I;
};

/* ======================= load — Экскаватор–автосамосвалын иж бүрдэл ======================= */
const MAT = {
  coal: { n: "Нүүрс (1.4 т/м³, k_s 1.30)", rho: 1.4, ks: 1.30, dig: 0.95, c: "#2b2b2b" },
  soil: { n: "Хөрс (1.9 т/м³, k_s 1.25)", rho: 1.9, ks: 1.25, dig: 0.95, c: "#9a7b55" },
  ore: { n: "Хүдэр (2.7 т/м³, k_s 1.45)", rho: 2.7, ks: 1.45, dig: 1.05, c: "#7b6a5d" },
  rock: { n: "Тэсэлсэн чулуу (2.5 т/м³, k_s 1.40)", rho: 2.5, ks: 1.40, dig: 1.10, c: "#8e8a83" },
};
const SHV = { 10: { n: "10 м³ (ЭКГ-10 / PC3000 төрөл)", tc: 27, c: 380, fuel: 150 }, 15: { n: "15 м³ (PC4000 төрөл)", tc: 28, c: 520, fuel: 200 }, 22: { n: "22 м³ (PC5500 төрөл)", tc: 30, c: 700, fuel: 280 }, 42: { n: "42 м³ (PC8000 төрөл)", tc: 34, c: 1300, fuel: 450 } };
const TRK = { 91: { n: "91 т (Cat 777 төрөл)", c: 210, fuel: 90 }, 130: { n: "130 т (БелАЗ-75131)", c: 270, fuel: 120 }, 220: { n: "220 т (Cat 793 төрөл)", c: 390, fuel: 180 }, 290: { n: "290 т (Komatsu 930E)", c: 480, fuel: 230 } };
// экскаватор–самосвалын тооцоо (детерминистик)
function stCalc(p) {
  const m = MAT[p.mat] || MAT.ore, sv = SHV[p.bk] || SHV[22], Vb = +p.bk, pay = +p.pay, E = 0.83;
  const bl = Vb * +p.kf * m.rho / m.ks; let n = Math.max(1, Math.round(pay / bl)); if (n * bl < 0.9 * pay) n++;
  const load = Math.min(n * bl, 1.1 * pay), tc = sv.tc * m.dig * (0.62 + 0.38 * +p.sw / 90), tce = tc / E, tl = n * tce;
  const tsp = +p.tsp, tdu = +p.tdu, th = +p.dh / +p.vL * 3600, tr = +p.dh / +p.vE * 3600, T = tsp + tl + th + tdu + tr;
  const Nreq = T / (tl + tsp), N = +p.N, As = +p.As / 100, At = +p.At / 100, dbl = !!p.dbl;
  const MF = N * (tl + tsp) / T, Ps = 3600 * Vb * +p.kf / (tc * m.ks) * E * As, capS = 3600 / (dbl ? tl : tl + tsp) * load * As;
  const capT = N * At * load * 3600 / T, prod = Math.min(capS, capT), cost = (+p.cS + N * +p.cT) / Math.max(prod, 1e-6);
  const fuel = (sv.fuel + N * (TRK[p.pay] || TRK[220]).fuel) / Math.max(prod, 1e-6);
  return { m, sv, Vb, pay, bl, n, ratio: pay / bl, load, tc, tce, tl, tsp, tdu, th, tr, T, Nreq, N, As, At, MF, Ps, capS, capT, prod, cost, fuel, dbl, cv: +p.cv / 100 };
}
// агент симуляц: нэг экскаватор, N самосвал, логнормаль мөчлөг, эвдрэл (A-аас MTBF), дараалал
function stSim(c, seed, o = {}) {
  const r = rng(seed), H = heap(), cv = c.cv, MTTRs = 0.35 * 3600, MTTRt = 0.75 * 3600;
  const mtbf = (A, mttr) => A >= 0.999 ? 1e12 : A / (1 - A) * mttr;
  const S = { t: 0, q: [], cur: null, nxt: null, down: false, fail: expo(r, mtbf(c.As, MTTRs)), st: { busy: 0, spot: 0, idle: 0, down: 0 }, lastT: 0, ton: 0, loads: 0, wait: 0, waits: 0, qA: 0, hist: [[0, 0]], passLog: [] };
  const TR = Array.from({ length: c.N }, (_, i) => ({ i, st: "ret", t0: 0, t1: 0, fail: expo(r, mtbf(c.At, MTTRt)), ld: 0, qt: 0, passes: null, pn: 0, busyT: { load: 0, haul: 0, q: 0, dump: 0, ret: 0, down: 0, spot: 0 } }));
  const acc = (t) => { const dt = t - S.lastT; if (dt > 0) { const k = S.down ? "down" : S.cur ? (S.cur.st === "spot" ? "spot" : "busy") : "idle"; S.st[k] += dt; S.qA += S.q.length * dt; S.lastT = t; } };
  const go = (tr, st, dur, ev) => { tr.busyT[tr.st] = (tr.busyT[tr.st] || 0) + Math.max(0, S.t - tr.t0); tr.st = st; tr.t0 = S.t; tr.t1 = S.t + dur; if (ev) H.push(tr.t1, { k: ev, tr }); };
  TR.forEach((tr) => { const d = c.tr * (0.15 + 0.85 * r()) + (tr.i * (c.tl + c.tsp)) * 0.6; go(tr, "ret", d, "arr"); });
  function startNext() {
    if (S.down || S.cur) return;
    let tr = null; if (S.nxt) { tr = S.nxt; S.nxt = null; } else if (S.q.length) { tr = S.q.shift(); S.wait += S.t - tr.qt; S.waits++; go(tr, "spot", lnr(r, c.tsp, cv * 0.6), "spotEnd"); }
    if (!tr) return; S.cur = tr; if (tr.st !== "spot") beginLoad(tr);
  }
  function beginLoad(tr) {
    const P = []; let tt = S.t; for (let k = 0; k < c.n; k++) { const d = lnr(r, c.tce, cv * 0.5); P.push([tt, tt + d]); tt += d; S.passLog.push(d); }
    if (S.passLog.length > 400) S.passLog.splice(0, 200);
    tr.passes = P; go(tr, "load", tt - S.t, "loadEnd");
    if (c.dbl && S.q.length && !S.nxt) { const n2 = S.q.shift(); S.wait += S.t - n2.qt; S.waits++; S.nxt = n2; go(n2, "spot", lnr(r, c.tsp, cv * 0.6), "spot2"); }
  }
  function ev(e) {
    const tr = e.tr;
    if (e.k === "arr") { tr.qt = S.t; go(tr, "q", 0, null); S.q.push(tr); startNext(); }
    else if (e.k === "spotEnd") beginLoad(tr);
    else if (e.k === "spot2") { tr.busyT.spot += S.t - tr.t0; tr.t0 = S.t; if (S.cur === tr) beginLoad(tr); else tr.st = "wait2"; }
    else if (e.k === "loadEnd") {
      tr.ld = c.load * (1 + 0.04 * gss(r)); S.cur = null; go(tr, "haul", lnr(r, c.th, cv), "haulEnd");
      if (S.t >= S.fail) { S.down = true; const d = lnr(r, MTTRs, 0.5); S.fail = S.t + d + expo(r, mtbf(c.As, MTTRs)); H.push(S.t + d, { k: "repS" }); }
      if (!S.down && S.nxt) { const n2 = S.nxt; if (n2.st === "wait2") { S.nxt = null; S.cur = n2; beginLoad(n2); } else { S.cur = n2; S.nxt = null; } }
      else startNext();
    }
    else if (e.k === "haulEnd") go(tr, "dump", lnr(r, c.tdu, cv * 0.5), "dumpEnd");
    else if (e.k === "dumpEnd") {
      S.ton += tr.ld; S.loads++; tr.ld = 0; if (o.hist) S.hist.push([S.t / 3600, S.ton]);
      if (S.t >= tr.fail) { const d = lnr(r, MTTRt, 0.5); tr.fail = S.t + d + expo(r, mtbf(c.At, MTTRt)); go(tr, "down", d, "repT"); } else go(tr, "ret", lnr(r, c.tr, cv), "arr");
    }
    else if (e.k === "repT") go(tr, "ret", lnr(r, c.tr, cv), "arr");
    else if (e.k === "repS") { S.down = false; startNext(); }
  }
  // хоёр талын ачилт: spot2 дуусаагүй байхад loadEnd болбол cur нь spot төлөвтэй үлдэж, spot2 үед ачилт эхэлнэ
  return { S, TR, H,
    run(tEnd) { while (H.size && H.peek().t <= tEnd) { const e = H.pop(); acc(e.t); S.t = e.t; ev(e.e); } acc(tEnd); S.t = tEnd; },
    res() { const h = Math.max(1e-6, S.t / 3600), tot = Math.max(1e-6, S.t); return { tph: S.ton / h, ton: S.ton, idle: 100 * S.st.idle / tot, down: 100 * S.st.down / tot, wait: S.waits ? S.wait / S.waits / 60 : 0, qL: S.qA / tot, util: 100 * (S.st.busy + S.st.spot) / tot, loads: S.loads }; } };
}
MI.load = (X) => {
  const K = kit(), YB = basePlate(X, 15.2, 6.8, 0.22, "#5a4632"), HP = 0.9, TOP = YB + HP;
  let c = null, sim = null, run = false, spd = 120, tSim = 0, study = null, sweep = null, cv = "prod", seed = 1, done = false, lastRes = null;
  /* ---- талбай: ёроол, нурууны хана, овоолго, тавцан, налуу зам ---- */
  const terr = terrainM(X, 15.2, 6.8, 76, 34); X.add(terr.mesh, 0, YB + 0.004, 0); X.tag(terr.mesh, "Уурхайн ёроолын мөр (ажлын талбай)");
  terr.set((x, z) => { let h = 0; if (x < -6.5) h = Math.min(1.3, (-6.5 - x) * 2.2) * (z < 2.1 ? 1 : Math.max(0, 1 - (z - 2.1) * 2)); if (x < -5.6 && x > -7 && z < 2.0) h = Math.max(h, 0.42 * Math.max(0, 1 - Math.abs(x + 6.5) / 0.9) * (0.85 + 0.15 * Math.sin(z * 7 + x * 5))); return h; },
    (x, z, y) => y > 1.0 ? "#7b6d5e" : y > 0.12 ? "#8c7b67" : "#9a8a72");
  const plat = Bx(K, X.mat("#8a7a66", { r: 0.95, flat: true }), 7.6, HP, 2.35, 3.8, YB + HP / 2, -2.225); X.add(plat); X.tag(plat, "Дээд мөр (бутлуурын талбай)");
  const rampG = new T.BufferGeometry(); { const zA = 1.35, zB = -1.05, xa = 6.3, xb = 7.45, P = [xa, YB, zA, xb, YB, zA, xa, TOP, zB, xb, TOP, zB, xa, YB, zB, xb, YB, zB];
    rampG.setAttribute("position", new T.BufferAttribute(new Float32Array(P), 3)); rampG.setIndex([0, 1, 2, 2, 1, 3, 0, 2, 4, 1, 5, 3, 4, 2, 3, 4, 3, 5]); rampG.computeVertexNormals(); }
  const ramp = new T.Mesh(rampG, X.mat("#857561", { r: 0.95, side: 2 })); X.add(ramp); X.tag(ramp, "Налуу зам (рамп) — 2 эгнээтэй");
  // замын гогцоо (L → бутлуур → буцах → дараалал → эргэлт → L)
  const arc = (cx, cz, r, a0, a1, y, n = 10) => { const o = []; for (let i = 1; i <= n; i++) { const f = lerp(a0, a1, i / n); o.push([cx - r * Math.sin(f), y, cz + r * Math.cos(f)]); } return o; };
  const Y = YB + 0.01, Yt = TOP + 0.01, LP = [-4.75, Y, 1.15];
  const pts = [LP, [-3.0, Y, 1.25], [0.5, Y, 1.55], [3.5, Y, 1.7], [5.5, Y, 1.55], [6.35, Y, 1.25], [6.6, Y, 0.9], [6.65, Yt, -1.05], [6.4, Yt, -1.5], [5.4, Yt, -1.62], [2.4, Yt, -1.65], [1.9, Yt, -1.65]];
  pts.push(...arc(1.9, -2.2, 0.55, 0, Math.PI, Yt, 12)); const iD = pts.length; pts.push([2.05, Yt, -2.75]);
  pts.push([5.0, Yt, -2.85], [6.7, Yt, -2.75], [7.12, Yt, -2.3], [7.15, Yt, -1.05], [7.15, Y, 0.9], [7.0, Y, 2.3], [6.2, Y, 2.95], [0, Y, 2.95]); const iQ = pts.length; pts.push([-4.4, Y, 2.95], [-5.0, Y, 2.95]);
  pts.push(...arc(-5.0, 2.05, 0.9, 0, Math.PI, Y, 14)); pts.push([-4.75, Y, 1.15]);
  const PA = path3(pts), sD = PA.cum[iD], sQ = PA.cum[iQ], GAP = 1.05;
  const road = new T.Mesh(ribbonGeo(X, pts, 0.42, pts.map((p) => (p[1] > YB + 0.5 ? "#6f655a" : "#5f574e")), 0.012), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); X.add(road); X.tag(road, "Тээврийн зам (ачаатай → бутлуур, хоосон → дараалал)");
  const ghosts = new T.InstancedMesh(K.box, basic(X, { c: "#38bdf8", op: 0.28 }), 8); X.add(ghosts); X.tag(ghosts, "Дарааллын байрлал (ghost queue)");
  for (let k = 0; k < 8; k++) { const a = PA.at(sQ - k * GAP); _m4.compose(_p.set(a[0], a[1] + 0.02, a[2]), _q.setFromAxisAngle(UP, a[3]), _s.set(0.9, 0.01, 0.42)); ghosts.setMatrixAt(k, _m4); }
  const cr = crusherM(X, K); cr.g.scale.setScalar(0.085); X.add(cr.g, 0.75, TOP, -2.72, Math.PI); X.tag(cr.g, "Анхдагч бутлуур / буулгах бункер");
  const berm = Bx(K, X.mat("#7a6b58", { r: 1 }), 7.2, 0.12, 0.12, 3.9, TOP + 0.06, -1.06); X.add(berm); X.tag(berm, "Мөрийн ирмэгийн хамгаалалтын далан");
  // экскаватор, самосвалууд
  const shv = shovelM(X, K); X.add(shv.g, -5.55, YB, 0.25); shv.g.rotation.y = Math.PI; X.tag(shv.g, "Гидравлик экскаватор (шанага → самосвал)");
  const trucks = Array.from({ length: 15 }, (_, i) => { const t = truckM(X, K, { c: i % 3 === 2 ? "#e8a317" : "#f2b705" }); X.add(t.g); t.g.visible = false; X.tag(t.g, `Автосамосвал №${i + 1}`); return t; });
  const lblS = X.label("", [-5.55, 1.9, 0.25], { cls: "big" }), lblQ = X.label("", [-2.5, 0.9, 2.95]), lblC = X.label("", [0.75, TOP + 1.4, -2.72]);
  const sw = X.device({ w: 1.5, h: 0.8, d: 0.4, color: "#1f2937", screen: { w: 1.3, h: 0.5, y: 0.45, bg: "#04140d", fg: "#7dffb2", px: 320 }, label: "" }); X.add(sw.g, -2.4, YB, -0.6, 0.35); X.tag(sw.g, "Секундомер (хронометраж)");
  const swLeg = X.cyl(0.04, 0.04, 0.4, "#475569"); swLeg.position.set(0, -0.4, 0); sw.g.position.y = YB + 0.4; sw.g.add(swLeg);

  const scale = () => { const sv = 0.072 * (+X.p.bk / 22) ** (1 / 3), st = 0.06 * (+X.p.pay / 220) ** (1 / 3); shv.g.scale.setScalar(sv); trucks.forEach((t) => t.g.scale.setScalar(st)); };
  const place = (t, s, back) => { const a = PA.at(s); t.g.position.set(a[0], a[1], a[2]); t.g.rotation.y = a[3]; const b = PA.at(s + 0.15); t.g.rotation.z = Math.atan2(b[1] - a[1], 0.15) * 0.8; t.roll(s / t.g.scale.x * (back ? -1 : 1)); };
  function newSim() { c = stCalc(X.p); seed++; sim = stSim(c, 7000 + seed, { hist: true }); tSim = 0; done = false; trucks.forEach((t, i) => { t.g.visible = i < c.N; t.setLoad(0, c.m.c); t.tip(0); }); scale(); }
  function liveChart() { if (cv !== "live") return; const h = sim.S.hist; X.plotSet(0, h.map(([a, b]) => [+a.toFixed(3), +(b / 1000).toFixed(2)])); X.plotSet(1, [[0, 0], [12, +(c.prod * 12 / 1000).toFixed(2)]]); }
  function setChart() {
    X.bars(null);
    if (cv === "live") { X.chartCfg({ x: "Ээлжийн хугацаа, ц", y: "Хуримтлагдсан, мянган т", type: "line", xr: [0, 12], yr: null, series: [{ n: "Симуляц (бодит дараалалтай)", c: "#2563eb" }, { n: "Томьёо (детерминистик)", c: "#94a3b8" }], lines: [] }); liveChart(); return; }
    const S2 = sweep || null, prod = cv === "prod";
    X.chartCfg({ x: "Самосвалын тоо N", y: prod ? "Бүтээмж, т/ц" : "Өртөг, $/т", type: "both", xr: [0, 16], yr: null, series: [{ n: "Томьёо", c: "#94a3b8" }, { n: "Симуляц (5 давталт)", c: "#2563eb" }, { n: "Одоогийн N", c: "#e11d48" }], lines: prod ? [{ y: +c.capS.toFixed(0), n: `экскаваторын чадал ${nf(c.capS, 0)} т/ц`, c: "#16a34a" }] : [] });
    const det = []; for (let n = 1; n <= 15; n++) { const d = stCalc(Object.assign({}, X.p, { N: n })); det.push([n, +(prod ? d.prod : d.cost).toFixed(prod ? 0 : 3)]); }
    X.plotSet(0, det); X.plotSet(1, S2 ? S2.map((s) => [s.n, +(prod ? s.tph : s.cost).toFixed(prod ? 0 : 3)]) : []);
    const cur = lastRes ? (prod ? lastRes.tph : (+X.p.cS + c.N * +X.p.cT) / Math.max(1, lastRes.tph)) : (prod ? c.prod : c.cost); X.plotSet(2, [[c.N, +cur.toFixed(prod ? 0 : 3)]]);
  }
  function optimise() {
    const out = []; for (let n = 1; n <= 15; n++) { const d = stCalc(Object.assign({}, X.p, { N: n })); let tp = 0, id = 0, w = 0; for (let k = 0; k < 5; k++) { const s = stSim(d, 101 + k * 977); s.run(12 * 3600); const r2 = s.res(); tp += r2.tph / 5; id += r2.idle / 5; w += r2.wait / 5; } out.push({ n, tph: tp, cost: (+X.p.cS + n * +X.p.cT) / Math.max(1, tp), idle: id, wait: w, MF: d.MF, det: d.prod, dcost: d.cost }); }
    sweep = out; const bD = out.reduce((a, b) => (b.dcost < a.dcost ? b : a)), bS = out.reduce((a, b) => (b.cost < a.cost ? b : a));
    X.result(`Оновчлол (12 ц ээлж, 5 давталт, ижил санамсаргүй урсгал): томьёогоор хамгийн бага өртөг <b>N = ${bD.n}</b> (${nf(bD.dcost, 2)} $/т, MF = ${nf(bD.MF, 2)}); симуляцаар <b>N = ${bS.n}</b> (${nf(bS.cost, 2)} $/т, ${nf(bS.tph, 0)} т/ц, экскаватор сул ${nf(bS.idle, 0)} %, самосвалын хүлээлт ${nf(bS.wait, 1)} мин). ` +
      `Мөчлөг санамсаргүй (CV ${X.p.cv} %), экскаватор ба самосвалын эвдрэл давхцах тул N = ${bS.n} үед бүтээмж томьёоноос ${nf(100 * (1 - bS.tph / Math.max(1, out[bS.n - 1].det)), 0)} %-иар бага. ` +
      (bS.n < Math.ceil(c.Nreq) ? `Симуляцын оновчтой N нь томьёоны N_req = ${nf(c.Nreq, 1)}-ийг дээш бөөрөнхийлсөн утгаас бага — бөөгнөрлийн үед нэмэлт самосвал зөвхөн дараалал уртасгана.` : bS.n > Math.ceil(c.Nreq) ? `Симуляцын оновчтой N нь N_req = ${nf(c.Nreq, 1)}-ээс их — экскаваторын зогсолтын дараа самосвалын нөөц бүтээмжийг нөхөж байна (самосвал хямд, экскаватор үнэтэй үед).` : `Симуляц ба томьёоны оновчтой N давхцав (N_req = ${nf(c.Nreq, 1)}).`));
    if (cv === "live") { cv = "prod"; X.setParam("cv", "prod"); } setChart(); X.step(5);
  }
  function record() { const r2 = lastRes || (sim && sim.S.t > 600 ? sim.res() : null); const tph = r2 ? r2.tph : c.prod; X.row([c.N, +c.MF.toFixed(2), Math.round(tph), r2 ? +r2.idle.toFixed(1) : +(100 * Math.max(0, 1 - c.capT / c.capS)).toFixed(1), r2 ? +r2.wait.toFixed(2) : +(Math.max(0, c.capT / c.capS - 1) * (c.tl + c.tsp) / 60).toFixed(2), +((+X.p.cS + c.N * +X.p.cT) / Math.max(1, tph)).toFixed(3)]); X.step(4); }
  function flags() { const f = []; if (c.n < 3) f.push(`n = ${c.n} < 3 — шанага хэт том: асгаралт, самосвалд цохилт`); if (c.n > 7) f.push(`n = ${c.n} > 7 — ачилт хэт удаан, самосвал жижиг`); return f; }

  const I = {
    title: "Ил уурхайн ачилт-тээвэр: экскаваторын бүтээмж, автосамосвалын мөчлөг, иж бүрдлийн тохирол (match factor)",
    goal: "Экскаваторын шанаганы багтаамж, дүүргэлт, сийрэгжилт, мөчлөгийн хугацаанаас <b>ээлжийн бүтээмж</b>-ийг, тээврийн зай, хурдаас автосамосвалын <b>мөчлөгийн хугацаа</b>-г тооцоолж шаардлагатай самосвалын тоог тодорхойлох; <b>тохирлын коэффициент (MF)</b>-ээр экскаватор сул зогсох / самосвал дараалал үүсгэхийг үнэлж, 1 тонны өртөг хамгийн бага байх паркийг сонгох.",
    kit: ["Экскаваторын загвар (ЭКГ-10, PC2000/PC8000 төрлийн)", "Автосамосвал (БелАЗ-75131 130 т, Cat 785 140 т, Komatsu 930E 290 т)", "Секундомер (хронометраж)", "Жингийн систем (payload meter)", "Ээлжийн тайлангийн маягт"],
    theory: "<p><b>Шанаганы ачаалал:</b> m<sub>b</sub> = V<sub>b</sub>·k<sub>fill</sub>·ρ<sub>bank</sub>/k<sub>swell</sub> (k<sub>fill</sub> 0.8–1.05, k<sub>swell</sub> 1.2–1.5). Шанаганы тоо n = payload/m<sub>b</sub> (3–6 оновчтой). Ачих хугацаа t<sub>l</sub> = n·t<sub>c</sub> (t<sub>c</sub> 25–40 с: ухах + эргэх + буулгах + буцах; эргэлтийн өнцгөөр өснө).</p>" +
      "<p><b>Экскаваторын бүтээмж:</b> P<sub>s</sub> = 3600·V<sub>b</sub>·k<sub>fill</sub>/(t<sub>c</sub>·k<sub>swell</sub>) цул м³/ц × ажлын үр ашиг (50 минутын цаг 0.83) × бэлэн байдал × ашиглалт.</p>" +
      "<p><b>Самосвалын мөчлөг:</b> T = t<sub>spot</sub> + t<sub>l</sub> + t<sub>haul</sub> + t<sub>dump</sub> + t<sub>return</sub> + t<sub>wait</sub>; t<sub>haul</sub> = Σ d<sub>i</sub>/v<sub>i</sub>. Нэг экскаваторт шаардагдах самосвал N = T/(t<sub>l</sub> + t<sub>spot</sub>).</p>" +
      "<p><b>Тохирлын коэффициент:</b> MF = N<sub>trucks</sub>·(t<sub>l</sub> + t<sub>spot</sub>)/(N<sub>shovels</sub>·T): = 1 тэнцвэртэй, &lt; 1 экскаватор хүлээнэ, &gt; 1 самосвал дараалал үүсгэнэ. Паркийн бүтээмж = min(экскаваторын чадал, N·payload·60/T); өртөг $/т = (C<sub>shovel</sub> + N·C<sub>truck</sub>)/бүтээмж.</p>" +
      "<p><b>Бөөгнөрөл:</b> мөчлөгийн хугацаа санамсаргүй (логнормаль, CV) тул самосвалууд бөөгнөрч бүтээмж 5–20 % буурна — симуляц томьёоны хажууд үүнийг харуулна. Шанага–тэвшний тохирол: өндөр, хүрэх зай; n &lt; 3 — асгаралт, цохилт; n &gt; 7 — ачилт удаан.</p>",
    safety: "Экскаваторын эргэлтийн радиуст хүн, машин орохгүй; самосвал ачаалах үед жолооч кабиндаа; шанагыг кабин дээгүүр өнгөрүүлэхгүй; ухрах дохио, хараагүй бүс; мөрийн ирмэгийн хамгаалалтын далан.",
    steps: ["Экскаватор, самосвалын загвар, чулуулгийн шинжийг сонгоно", "Экскаваторын мөчлөгийг хронометражлаж бүтээмжийг тооцоолно", "Тээврийн зай, хурдаар самосвалын мөчлөгийг тооцно", "Самосвалын тоог өөрчилж MF, дараалал, сул зогсолтыг ажиглана", "Ээлжийн бүтээмж, 1 т-ын өртгийг бүртгэнэ", "Оновчтой паркийг сонгож үндэслэнэ"],
    params: [
      { k: "bk", n: "Шанаганы багтаамж V_b", opts: Object.entries(SHV).map(([k, v]) => [k, v.n]), v: "22" },
      { k: "pay", n: "Самосвалын даац", opts: Object.entries(TRK).map(([k, v]) => [k, v.n]), v: "220" },
      { k: "mat", n: "Материал", opts: Object.entries(MAT).map(([k, v]) => [k, v.n]), v: "ore" },
      { k: "kf", n: "Дүүргэлтийн коэфф. k_fill", u: "", min: 0.7, max: 1.1, step: 0.01, v: 0.9 },
      { k: "sw", n: "Эргэлтийн өнцөг", u: "°", min: 60, max: 180, step: 5, v: 90 },
      { k: "dh", n: "Тээврийн зай (нэг тийш)", u: "км", min: 0.5, max: 8, step: 0.1, v: 2.5 },
      { k: "vL", n: "Ачаатай дундаж хурд", u: "км/ц", min: 15, max: 40, step: 1, v: 22 },
      { k: "vE", n: "Хоосон дундаж хурд", u: "км/ц", min: 15, max: 40, step: 1, v: 35 },
      { k: "N", n: "Самосвалын тоо N", u: "", min: 1, max: 15, step: 1, v: 5 },
      { k: "tsp", n: "Байрлах хугацаа t_spot", u: "с", min: 20, max: 90, step: 5, v: 45 },
      { k: "tdu", n: "Буулгах хугацаа t_dump", u: "с", min: 30, max: 120, step: 5, v: 60 },
      { k: "As", n: "Экскаваторын бэлэн байдал", u: "%", min: 70, max: 95, step: 1, v: 85 },
      { k: "At", n: "Самосвалын бэлэн байдал", u: "%", min: 70, max: 95, step: 1, v: 82 },
      { k: "cv", n: "Мөчлөгийн хэлбэлзэл CV", u: "%", min: 0, max: 40, step: 1, v: 15 },
      { k: "cS", n: "Экскаваторын өртөг", u: "$/ц", min: 200, max: 2000, step: 10, v: 700 },
      { k: "cT", n: "Самосвалын өртөг", u: "$/ц", min: 100, max: 800, step: 10, v: 390 },
      { k: "dbl", n: "Хоёр талын ачилт (double-side)", bool: true, v: false },
      { k: "spd", n: "Хурдасгал", opts: [["30", "×30"], ["120", "×120"], ["600", "×600 (12 ц ≈ 72 с)"], ["2400", "×2400"]], v: "120" },
      { k: "cv2", n: "График", opts: [["prod", "Бүтээмж – N"], ["cost", "Өртөг – N"], ["live", "Ээлжийн хуримтлал (шууд)"]], v: "prod" },
    ],
    actions: [{ k: "run", n: "Ээлж ажиллуулах", pri: true, icon: "play" }, { k: "study", n: "Хронометраж (5 мөчлөг)", icon: "timer" }, { k: "add", n: "Самосвал нэмэх", icon: "plus" }, { k: "rem", n: "Самосвал хасах", icon: "minus" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "opt", n: "Оновчлох", icon: "check" }],
    chart: { x: "Самосвалын тоо N", y: "Бүтээмж, т/ц", type: "both", series: [{ n: "Томьёо" }, { n: "Симуляц" }, { n: "Одоогийн N" }] },
    cols: ["N", "MF", "Бүтээмж, т/ц", "Экскаваторын сул зогсолт, %", "Самосвалын хүлээлт, мин", "$/т"],
    view: { pos: [0.3, 11.5, 14.5], target: [0.3, 0.4, -0.2] },
    reset() { run = false; study = null; sweep = null; lastRes = null; seed = 1; spd = +X.p.spd || 120; cv = X.p.cv2 || "prod"; newSim(); X.act("run", { n: "Ээлж ажиллуулах", icon: "play" }); setChart(); X.result(null); X.clearRows(); sw.scr.set(["00:00.0", "хронометраж"]); },
    onParam(k, v) {
      if (k === "spd") { spd = +v; return; } if (k === "cv2") { cv = v; setChart(); return; }
      sweep = k === "N" ? sweep : null; lastRes = null; run = false; X.act("run", { n: "Ээлж ажиллуулах", icon: "play" }); newSim(); setChart();
      const f = flags(); if (f.length && (k === "bk" || k === "pay" || k === "mat" || k === "kf")) X.note(f.join("; "), true);
    },
    onAction(k) {
      if (k === "run") { if (done) newSim(); run = !run; X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", icon: run ? "pause" : "play" }); if (run && cv !== "live") { cv = "live"; X.setParam("cv2", "live"); setChart(); } X.step(3); }
      else if (k === "study") { study = { n0: sim.S.passLog.length, sp0: spd, t0: tSim, laps: [] }; spd = 10; run = true; X.act("run", { n: "Түр зогсоох", icon: "pause" }); X.step(1); X.note("Хронометраж: дараагийн 5 шанаганы мөчлөгийг хэмжиж байна (×10)"); }
      else if (k === "add" || k === "rem") { const n = clamp(+X.p.N + (k === "add" ? 1 : -1), 1, 15); X.setParam("N", n); I.onParam("N", n); }
      else if (k === "rec") record();
      else if (k === "opt") optimise();
    },
    tick(dt) {
      if (run && sim && !done) {
        const t1 = Math.min(12 * 3600, tSim + dt * spd); sim.run(t1); tSim = t1; if (tSim >= 12 * 3600) { done = true; run = false; lastRes = sim.res(); X.act("run", { n: "Шинэ ээлж", icon: "reset" }); record(); setChart(); X.note(`Ээлж дууслаа: ${thou(lastRes.ton)} т (${nf(lastRes.tph, 0)} т/ц), экскаватор сул ${nf(lastRes.idle, 0)} %`); }
        if (cv === "live" && (I._g = (I._g || 0) + dt) > 0.5) { I._g = 0; liveChart(); }
      }
      if (study) { const Lc = sim.S.cur; if (Lc && Lc.st === "load" && Lc.passes) for (const p of Lc.passes) if (p[1] <= sim.S.t && p[0] >= study.t0 && !p.seen && study.laps.length < 5) { p.seen = 1; study.laps.push(p[1] - p[0]); }
        const el = (tSim - study.t0) % 3600, mm = Math.floor(el / 60), ss = el - mm * 60; sw.scr.set([`${String(mm).padStart(2, "0")}:${ss.toFixed(1).padStart(4, "0")}`, study.laps.map((v) => v.toFixed(1)).join(" ") || "…"]);
        if (study.laps.length >= 5) { const m = study.laps.reduce((a, b) => a + b, 0) / 5; spd = study.sp0; X.note(`Хронометраж: t_c = ${nf(m * 0.83, 1)} с (цэвэр), 50 мин/ц-тэй ${nf(m, 1)} с; томьёо ${nf(c.tc, 1)} с`); X.result(`Хронометраж (5 мөчлөг): ${study.laps.map((v) => nf(v, 1)).join(", ")} с → дундаж ${nf(m, 1)} с (E = 0.83 оруулсан). P<sub>s</sub> = 3600·V<sub>b</sub>·k<sub>fill</sub>/(t<sub>c</sub>·k<sub>s</sub>) = <b>${nf(c.Ps, 0)} цул м³/ц</b> (${nf(c.Ps * c.m.rho, 0)} т/ц).`); study = null; } }
      if (!sim) return;
      const S = sim.S, t = S.t; let nq = 0;
      // экскаватор: ачиж буй самосвалын шанагууд
      const L = S.cur && S.cur.st === "load" ? S.cur : null;
      if (L && L.passes) { let ph = 0, k = 0; for (; k < L.passes.length; k++) { const [a, b] = L.passes[k]; if (t < b) { ph = clamp((t - a) / (b - a), 0, 0.999); break; } } const tv = trucks[L.i]; tv.setLoad((k + (ph > 0.65 ? 1 : 0)) / c.n, c.m.c);
        const bx = tv.g.position.x - shv.g.position.x, bz = tv.g.position.z - shv.g.position.z, ang = Math.atan2(-bz, bx); let a = ang - shv.g.rotation.y; a = ((a + Math.PI) % TAU + TAU) % TAU - Math.PI; shv.pass(ph, a, c.m.c); }
      else shv.pass(0.36 + 0.02 * Math.sin(t * 0.2), 0, c.m.c);
      const qs = S.q.slice(); trucks.forEach((tv, i) => {
        if (i >= c.N) return; const tr = sim.TR[i], f = tr.t1 > tr.t0 ? clamp((t - tr.t0) / (tr.t1 - tr.t0), 0, 1) : 1;
        tv.g.visible = tr.st !== "down"; let s = 0, tip = 0;
        if (tr.st === "q" || tr.st === "wait2") { const k = qs.indexOf(tr); s = sQ - Math.max(0, k) * GAP; nq++; }
        else if (tr.st === "spot") s = lerp(sQ, PA.len, smo(f));
        else if (tr.st === "load") s = 0;
        else if (tr.st === "haul") s = lerp(0, sD, f);
        else if (tr.st === "dump") { s = sD; tip = Math.sin(Math.PI * f) * 0.85; if (f > 0.4) tv.setLoad(Math.max(0, (1 - f) / 0.6), c.m.c); }
        else if (tr.st === "ret") { s = Math.min(lerp(sD, sQ, f), sQ - qs.length * GAP); tv.setLoad(0); }
        if (tr.st === "haul") tv.setLoad(1, c.m.c);
        place(tv, ((s % PA.len) + PA.len) % PA.len); tv.tip(tip);
      });
      cr.lamp.material.emissiveIntensity = sim.TR.some((tr) => tr.st === "dump") ? 2.2 : 0.8;
      const hh = Math.floor(t / 3600), mn = Math.floor((t % 3600) / 60);
      setL(lblS, S.down ? "Экскаватор ЭВДЭРСЭН" : L ? `Ачилт: ${Math.min(c.n, (L.passes || []).filter((p) => p[1] <= t).length + 1)}/${c.n} шанага · ${String(hh).padStart(2, "0")}:${String(mn).padStart(2, "0")}` : `Хүлээж байна · ${String(hh).padStart(2, "0")}:${String(mn).padStart(2, "0")}`);
      setL(lblQ, `Дараалал: ${S.q.length} самосвал`); lblQ.show(S.q.length > 0); setL(lblC, `${thou(S.ton)} т · ${S.loads} рейс`);
    },
    read() {
      if (!c) return []; const r2 = sim && sim.S.t > 300 ? sim.res() : null;
      return [["Шанага (т) / тоо n", `${nf(c.bl, 1)} т / ${c.n} (${nf(c.ratio, 2)})`], ["Экскаваторын мөчлөг t_c", nf(c.tc, 1), "с"], ["Ачих хугацаа t_l", nf(c.tl, 0), "с"], ["Самосвалын мөчлөг T", nf(c.T / 60, 1), "мин"],
        ["Шаардлагатай N_req", nf(c.Nreq, 2)], ["MF (тохирол)", nf(c.MF, 2)], ["Экскаваторын чадал", nf(c.capS, 0), "т/ц"], ["Бүтээмж томьёо / сим", `${nf(c.prod, 0)} / ${r2 ? nf(r2.tph, 0) : "—"}`, "т/ц"],
        ["Ээлжийн (12 ц) бүтээмж", thou(r2 ? r2.tph * 12 : c.prod * 12), "т"], ["Экскаваторын ашиглалт", r2 ? nf(r2.util, 0) : nf(100 * Math.min(1, c.capT / c.capS), 0), "%"], ["Дундаж дараалал / хүлээлт", r2 ? `${nf(r2.qL, 2)} / ${nf(r2.wait, 1)} мин` : "—"],
        ["Өртөг", nf(r2 ? (+X.p.cS + c.N * +X.p.cT) / Math.max(1, r2.tph) : c.cost, 3), "$/т"], ["Түлш", nf(c.fuel, 3), "л/т"], ["Хугацаа", sim ? `${nf(sim.S.t / 3600, 2)} / 12 ц` : "—"]];
    },
    busy: () => run,
    snap: () => ({ sweep, lastRes, seed }),
    load(s) { if (!s) return; seed = (+s.seed || 1) - 1; newSim(); sweep = s.sweep || null; lastRes = s.lastRes || null; setChart(); },
    dispose() { K.dispose(); },
  };
  return I;
};

/* ======================= haul — Автосамосвалын зүтгэх хүч, замын эсэргүүцэл ======================= */
// Самосвалын анги: pay — даац, me — хоосон масс (т); P — хөдөлгүүр, Pr — удаашруулагчийн тасралтгүй чадал (кВт);
// wl — ачаатай үед хөтлөгч тэнхлэгт ногдох жин; tk — урд дугуйн TKPH үнэлгээ (38 °C); Ch — эзэмшил+ашиглалт (түлшгүй), $/ц
const HT = {
  91: { n: "91 т (Cat 777 төрөл, 780 кВт)", pay: 91, me: 72, P: 780, Pr: 1250, wl: 0.64, tk: 450, ty: "27.00R49", ac: 0, Ch: 150 },
  136: { n: "136 т (Cat 785 төрөл, 1082 кВт)", pay: 136, me: 102, P: 1082, Pr: 1800, wl: 0.64, tk: 650, ty: "33.00R51", ac: 0, Ch: 200 },
  220: { n: "220 т (Cat 793 төрөл, 1716 кВт)", pay: 220, me: 165, P: 1716, Pr: 2900, wl: 0.65, tk: 1050, ty: "40.00R57", ac: 0, Ch: 290 },
  290: { n: "290 т (Komatsu 930E төрөл, 2014 кВт, AC хөтлөгч)", pay: 290, me: 214, P: 2014, Pr: 4100, wl: 0.66, tk: 1400, ty: "53/80R63", ac: 1, Ch: 360 },
};
const SURF = { dry: { n: "Хуурай (μ 0.6)", mu: 0.6 }, wet: { n: "Нойтон (μ 0.4)", mu: 0.4 }, ice: { n: "Мөстэй (μ 0.2)", mu: 0.2 } };
const BSFC = 0.21, RHO_F = 0.84, ETA_D = 0.83, KROT = 1.08, ABRK = 0.9, TSP = 45, TLD = 150, TDU = 60, FUEL$ = 1.1, OPER$ = 60, TREACT = 1.5;
const GEARS = [0, 11, 16, 22, 30, 40, 52, 70];
// haulRun(segs, {m, wd, mu, P, Pr}) — уртын динамикийн интеграл (Δt = 0.5 с): зүтгэх хүч = min(μ·W_d·g, P·η/v), хурдны хязгаар,
// уруудахад удаашруулагчийн тасралтгүй чадал, дараагийн хэсэг/төгсгөлд урьдчилан удаашрах. → {t, fuel, Ep, En, prof, tl, seg[], ok}
function haulRun(segs, o) {
  const m = o.m, out = { t: 0, fuel: 0, Ep: 0, En: 0, prof: [[0, 0]], tl: [[0, 0, 0]], seg: [], ok: true, dist: 0, slipSeg: -1 };
  const cap = (S) => { const F = m * GR * (S.G + S.RR) / 100; return Math.min(S.lim / 3.6, F < 0 ? o.Pr * 1000 / -F : Infinity); };
  let v = 0, s0 = 0, tS = 0;
  for (let i = 0; i < segs.length && out.ok; i++) {
    const S = segs[i], Fres = m * GR * (S.G + S.RR) / 100, Ftr = o.mu * o.wd * GR, P = (S.P || o.P) * 1000, vc0 = cap(S), vn = i + 1 < segs.length ? cap(segs[i + 1]) : 0;
    const st = { n: S.n, d: S.d, G: S.G, RR: S.RR, t: 0, f: 0, Ew: 0, Eb: 0, vmax: 0, slip: false, vss: Fres > 0 ? Math.min(S.lim / 3.6, P * ETA_D / Fres) : vc0, trac: Ftr >= Fres };
    let s = 0, guard = 0;
    while (s < S.d - 1e-6 && guard++ < 60000) {
      const rem = S.d - s, vc = Math.min(vc0, Math.sqrt(vn * vn + 2 * ABRK * rem));
      let v1, dt = 0.5;
      if (v < vc - 1e-4) {
        const Fav = Math.min(Ftr, P * ETA_D / Math.max(v, 0.5));
        if (Fav <= Fres && v < 0.3) { st.slip = true; out.ok = false; out.slipSeg = i; break; }
        v1 = Math.min(vc, Math.max(0, v + (Fav - Fres) / (m * KROT) * dt));
      } else v1 = Math.max(vc, v - ABRK * dt);
      let ds = (v + v1) / 2 * dt;
      if (ds <= 1e-7) { st.slip = true; out.ok = false; out.slipSeg = i; break; }
      if (ds > rem) { const k = rem / ds; dt *= k; v1 = v + (v1 - v) * k; ds = rem; }
      const Fw = Fres + m * KROT * (v1 - v) / dt, Pw = Fw * (v + v1) / 2, LF = Pw > 0 ? clamp(Pw / (P * ETA_D), 0.12, 1) : 0.12;
      const f = P / 1000 * LF * BSFC / RHO_F * dt / 3600;
      st.f += f; st.t += dt; st.vmax = Math.max(st.vmax, v1); if (Pw > 0) st.Ew += Pw * dt; else st.Eb += -Pw * dt;
      v = v1; s += ds; out.t += dt;
      if (out.t - tS >= 2) { tS = out.t; out.prof.push([+((s0 + s) / 1000).toFixed(4), +(v * 3.6).toFixed(2)]); out.tl.push([out.t, s0 + s, v]); }
    }
    out.fuel += st.f; out.Ep += st.Ew; out.En += st.Eb; out.seg.push(st); s0 += S.d;
  }
  out.dist = s0; out.prof.push([+(s0 / 1000).toFixed(4), 0]); out.tl.push([out.t, s0, 0]);
  return out;
}
// tlAt(tl, t) → [s, v] — хугацааны хүснэгтээс байрлал
function tlAt(tl, t) { let lo = 0, hi = tl.length - 1; if (t <= tl[0][0]) return [tl[0][1], 0]; if (t >= tl[hi][0]) return [tl[hi][1], 0]; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tl[m][0] <= t) lo = m; else hi = m; } const a = tl[lo], b = tl[hi], f = (t - a[0]) / ((b[0] - a[0]) || 1); return [lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; }
// замын профайл: ёроол (ачих талбай) → налуу → мөрийн хэвтээ зам → бутлуурын ойролт
function haulRoute(p) {
  const G = +p.G, RR = +p.RR, lim = +p.lim, full = p.route !== "simple", S = [];
  if (full) S.push({ n: "1 Ачих талбай", d: 300, G: 0, RR: RR + 2, lim: Math.min(lim, 30), pi: 0 });
  S.push({ n: (full ? "2" : "1") + " Налуу зам", d: +p.Lr, G, RR, lim, pi: 1 });
  S.push({ n: (full ? "3" : "2") + " Мөрийн зам", d: Math.max(50, +p.Lf), G: 0, RR, lim, pi: 2 });
  if (full) S.push({ n: "4 Бутлуурын ойролт", d: 150, G: 2, RR: RR + 1, lim: Math.min(lim, 25), pi: 3 });
  return S;
}
const derate = (T) => 1 - 0.0015 * Math.max(0, -20 - T) - 0.004 * Math.max(0, T - 30);
const TYRE = { std: { n: "Стандарт хольц (×1.0)", k: 1 }, heat: { n: "Дулаанд тэсвэртэй (×1.2)", k: 1.2 }, cut: { n: "Зүсэлтэд тэсвэртэй (×0.85)", k: 0.85 } };
const tyreLife = (G) => clamp(1 - 0.05 * Math.max(0, G - 6), 0.55, 1); // налуугийн дугуйн насжилтын коэфф. (жишээ)
function haulCalc(p, over = {}) {
  p = Object.assign({}, p, over);
  const tk = HT[p.tk] || HT[220], sf = SURF[p.surf] || SURF.dry, pay = tk.pay * +p.pl / 100, mL = (tk.me + pay) * 1000, mE = tk.me * 1000, P = tk.P * derate(+p.amb);
  const segs = haulRoute(p), back = segs.slice().reverse().map((s) => Object.assign({}, s, { G: -s.G }));
  const L = haulRun(segs, { m: mL, wd: mL * tk.wl, mu: sf.mu, P, Pr: tk.Pr }), E = haulRun(back, { m: mE, wd: mE * 0.5, mu: sf.mu, P, Pr: tk.Pr });
  const tFix = TSP + TLD + TDU, Tc = L.ok && E.ok ? L.t + E.t + tFix : Infinity, idleF = tk.P * 0.2 * BSFC / RHO_F * tFix / 3600;
  const fuel = L.fuel + E.fuel + idleF, trips = 3600 / Tc, tph = trips * pay, dist = 2 * L.dist / 1000, Vm = dist / (Tc / 3600);
  const GVW = tk.me + pay, Qm = (0.18 * GVW + 0.25 * tk.me) / 2, TKPH = Qm * Vm, Kamb = 1 + 0.005 * (38 - +p.amb), rate = tk.tk * (TYRE[p.ty] || TYRE.std).k * Kamb;
  const G = +p.G, RR = +p.RR, th = Math.atan(G / 100), net = (G - RR) / 100;
  const vretE = net > 0 ? tk.Pr * 1000 / (mE * GR * net) : Infinity, vretL = net > 0 ? tk.Pr * 1000 / (mL * GR * net) : Infinity;
  const vDn = Math.min(+p.lim / 3.6, vretE), den = sf.mu * Math.cos(th) - Math.sin(th), dStop = den > 0 ? vDn * TREACT + vDn * vDn / (2 * GR * den) : Infinity;
  const Freq = mL * GR * (G + RR) / 100, Ftr = sf.mu * mL * tk.wl * GR, vUp = Math.min(+p.lim / 3.6, P * 1000 * ETA_D / Freq);
  const LF = fuel / (tk.P * BSFC / RHO_F * Tc / 3600), tyreH = 6 * (tk.tk * 48) / (5000 * tyreLife(G)) * (TKPH > rate ? 1 + 1.5 * (TKPH / rate - 1) : 1);
  const costH = tk.Ch + OPER$ + tyreH, cost = (costH * Tc / 3600 + fuel * FUEL$) / pay, oneKm = L.dist / 1000;
  return { tk, sf, pay, mL, mE, P, segs, back, L, E, tFix, Tc, fuel, trips, tph, dist, Vm, GVW, Qm, TKPH, rate, Kamb, vretE, vretL, vDn, dStop, den, Freq, Ftr, vUp, LF, cost, cptk: cost / oneKm, costH, oneKm, lpt: fuel / pay, ok: L.ok && E.ok, th };
}

MI.haul = (X) => {
  const K = kit(), YB = basePlate(X, 15.2, 6.8, 0.22, "#5a4632");
  let c = null, Hv = 1.4, drive = false, tC = 0, spd = 30, cv = "rim", trips = 0, meas = null, sweepG = null, sweepR = null, brake = null, mr = rng(4242);
  const terr = terrainM(X, 15.2, 6.8, 80, 36); X.add(terr.mesh, 0, YB + 0.002, 0); X.tag(terr.mesh, "Уурхайн хана, налуу зам, дээд мөр");
  const roadM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), road = new T.Mesh(new T.BufferGeometry(), roadM); X.add(road); X.tag(road, "Тээврийн зам — өнгө нь нийт эсэргүүцлээр (TR = G + RR): ногоон бага → улаан их");
  const shv = shovelM(X, K); shv.g.scale.setScalar(0.05); X.add(shv.g, -6.75, YB, 0.75, 0.35); X.tag(shv.g, "Экскаватор (ачилтын цэг)");
  const tr = truckM(X, K); tr.g.scale.setScalar(0.05); X.add(tr.g); X.tag(tr.g, "Автосамосвал — ачаатай өгсөж, хоосон уруудна");
  const anc = new T.Object3D(); anc.position.set(0, 10, 0); tr.g.add(anc);
  const cr = crusherM(X, K); cr.g.scale.setScalar(0.07); X.add(cr.g, 4.25, YB, -2.55, Math.PI * 0.5); X.tag(cr.g, "Анхдагч бутлуур (дээд мөр)");
  const wt = truckM(X, K, { c: "#0e7490" }); wt.g.scale.setScalar(0.045); wt.bed.visible = false; X.add(wt.g); const tank = Wz(K, X.mat("#cbd5e1", { m: 0.5, r: 0.35 }), 2.1, 9.5, 0, 0, 0); tank.rotation.y = Math.PI / 2; tank.position.set(-0.8, 4.4, 0); wt.g.add(tank); X.tag(wt.g, "Ус цацагч машин — тоос дарж, RR-ийг тогтвортой барина");
  const gr = new T.Group(); { const mY = X.mat("#e8b008", { r: 0.5 }), mD = X.mat("#2b2f36", { r: 0.8 }); Bx(K, mY, 9, 1.2, 2.2, 0, 2.0, 0, gr); Bx(K, mY, 2.6, 2.4, 2.4, -3.4, 2.6, 0, gr); Bx(K, X.mat("#23364a", { r: 0.2 }), 2.0, 1.2, 2.5, -3.4, 3.6, 0, gr); Bx(K, X.mat("#71717a", { m: 0.6 }), 0.4, 0.9, 4.2, 0.6, 0.8, 0, gr);
    [[3.6, 1.3], [-2.4, 1.3], [-4.0, 1.3]].forEach(([x, z]) => { Wz(K, mD, 0.9, 0.7, x, 0.9, z, gr); Wz(K, mD, 0.9, 0.7, x, 0.9, -z, gr); }); }
  gr.scale.setScalar(0.05); X.add(gr); X.tag(gr, "Грейдер — замын хучилтыг засварлана (RR бууруулна)");
  const runM = Bx(K, X.mat("#a08a6a", { r: 1, flat: true }), 1.5, 0.18, 0.42, 0, 0, 0); X.add(runM); X.tag(runM, "Аваарын зогсоох налуу (runaway ramp) — тоормос алдагдвал элсэн далан руу");
  const berm = Bx(K, X.mat("#7a6b58", { r: 1 }), 3.2, 0.1, 0.1, 0, 0, 0); X.add(berm); X.tag(berm, "Хамгаалалтын далан (дугуйн өндрийн ½)");
  const brd = board(X, 3.1, 1.75, { y: 0.35, px: 1024 }); X.add(brd.g, -2.6, YB, -2.75); X.tag(brd.g, "Зүтгэх хүч – хурдны муруй (самосвалын техникийн тодорхойлолт)");
  const stopMk = Bx(K, basic(X, { c: "#dc2626", op: 0.75 }), 0.04, 0.3, 0.5, 0, 0, 0); X.add(stopMk); stopMk.visible = false;
  const lblT = X.label("", anc, { cls: "big" }), lblC = X.label("", [4.25, 2.6, -2.55]), lblSeg = [0, 1, 2, 3].map(() => X.label("", [0, 0, 0]));
  let PA = null, por = [];
  const rampY = (x) => Hv * clamp((x + 4.2) / 6.8, 0, 1);
  const hf = (x, z) => { const pw = Hv * smo((x - 1.4) / 1.2), ry = rampY(x); let h; if (z < 1.3) h = Math.max(pw, ry * (1 - smo((1.3 - z) / 0.7))); else if (z <= 2.1) h = Math.max(pw, ry); else h = Math.max(pw, lerp(ry, Hv, smo((z - 2.1) / 0.9))); if (x < -6.9) h = Math.max(h, 0.6 * Hv * smo((-6.9 - x) / 0.5)); return h; };
  function build() {
    const rise = +X.p.Lr * +X.p.G / 100; Hv = clamp(rise / 70, 0.45, 2.4);
    terr.set(hf, (x, z, y) => y > Hv - 0.04 ? "#8c7b67" : y < 0.03 ? "#9a8a72" : mix("#7b6d5e", "#6d604f", (y / Hv) * 0.6));
    const Y = YB + 0.012, P = []; por = [0];
    for (let x = -6.8; x <= -4.2 + 1e-6; x += 0.65) P.push([x, Y, 1.7]); por.push(P.length - 1);
    for (let i = 1; i <= 16; i++) { const x = -4.2 + 6.8 * i / 16; P.push([x, Y + rampY(x), 1.7]); } por.push(P.length - 1);
    const yR = Y + Hv; P.push([3.8, yR, 1.7], [5.0, yR, 1.7]); for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2; P.push([5.0 + Math.sin(a), yR, 0.7 + Math.cos(a)]); } P.push([6.0, yR, -1.0]); por.push(P.length - 1);
    P.push([5.75, yR + 0.02, -1.75], [5.2, yR + 0.04, -2.2], [4.85, yR + 0.05, -2.3]); por.push(P.length - 1);
    PA = path3(P);
    const TRc = c.segs.map((s) => ramp(clamp((s.G + s.RR) / 16, 0, 1))), colOf = (i) => { const pi = por.findIndex((q, k) => k > 0 && i <= q) - 1; const sg = c.segs.find((s) => s.pi === Math.max(0, pi)); return sg ? TRc[c.segs.indexOf(sg)] : "#6b6258"; };
    road.geometry.dispose(); road.geometry = ribbonGeo(X, P, 0.5, P.map((_, i) => mix(colOf(Math.max(1, i)), "#5f574e", 0.45)), 0.006);
    cr.g.position.y = YB + Hv; X.add(cr.g, 4.25, YB + Hv, -2.55, Math.PI * 0.5); lblC.el && (lblC.pos = [4.25, YB + Hv + 1.3, -2.55]);
    runM.position.set(-5.2, YB + 0.12, 2.55); runM.rotation.set(0, 0, 0.12); berm.position.set(4.3, YB + Hv + 0.05, 2.0);
    wt.g.position.set(5.3, YB + Hv, -0.3); wt.g.rotation.y = Math.PI / 2;
    c.segs.forEach((s, k) => { const L = lblSeg[k], a = PA.at((PA.cum[por[s.pi]] + PA.cum[por[s.pi + 1]]) / 2); L.pos = [a[0], a[1] + 0.35, a[2] + 0.25]; setL(L, `${s.n.slice(2)}: TR ${nf(s.G + s.RR, 1)} %`); L.show(true); });
    for (let k = c.segs.length; k < 4; k++) lblSeg[k].show(false);
  }
  // бодит зай (м) → 3D байрлал
  function at3(sReal, loaded) {
    const S = c.segs; let a = 0, k = 0; for (; k < S.length - 1 && sReal > a + S[k].d; k++) a += S[k].d;
    const sg = S[k], f = clamp((sReal - a) / sg.d, 0, 1), c0 = PA.cum[por[sg.pi]], c1 = PA.cum[por[sg.pi + 1]], q = PA.at(lerp(c0, c1, f));
    const off = loaded ? -0.12 : 0.12, h = q[3]; return [q[0] + Math.sin(h) * off, q[1], q[2] + Math.cos(h) * off, h, sg];
  }
  function place(sReal, loaded) { const q = at3(sReal, loaded), b = at3(Math.min(c.L.dist, sReal + 25), loaded); tr.g.position.set(q[0], q[1], q[2]); tr.g.rotation.y = q[3] + (loaded ? 0 : Math.PI); tr.g.rotation.z = Math.atan2(b[1] - q[1], Math.hypot(b[0] - q[0], b[2] - q[2]) || 1) * (loaded ? 1 : -1); tr.roll(sReal / 6); return q[4]; }
  function drawRim(vOp) {
    brd.scr.set((ctx, W, H) => {
      ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H);
      const pL = [], pR = [], vmx = 65; for (let v = 1; v <= vmx; v += 1) { const vs = v / 3.6; pL.push([v, Math.min(c.Ftr, c.P * 1000 * ETA_D / vs) / 1000]); pR.push([v, Math.min(1200, c.tk.Pr * 1000 / vs / 1000)]); }
      const FrE = c.mE * GR * (+X.p.G - +X.p.RR) / 100 / 1000, ym = Math.max(c.Freq / 1000 * 1.6, 200);
      txt(ctx, `${c.tk.n} — зүтгэх хүч / удаашруулагч`, 24, 34, { f: F(30, 800) });
      gplot(ctx, 0, 54, W, H - 54, [{ pts: pL, c: "#2563eb", w: 5 }, { pts: pR, c: "#7c3aed", w: 4, dash: [14, 8] }], { xr: [0, vmx], yr: [0, ym], fs: 24, xl: "Хурд, км/ц", yl: "Хүч, кН", lines: [{ y: c.Freq / 1000, n: `TR ${nf(+X.p.G + +X.p.RR, 1)} % ачаатай: ${nf(c.Freq / 1000, 0)} кН`, c: "#dc2626" }, ...(FrE > 0 ? [{ y: FrE, n: `уруудах хоосон: ${nf(FrE, 0)} кН`, c: "#16a34a" }] : []), { y: c.Ftr / 1000, n: `μ·W_d·g = ${nf(c.Ftr / 1000, 0)} кН`, c: "#0891b2" }],
        over: (sx, sy) => { if (vOp) { ctx.fillStyle = "#f59e0b"; ctx.beginPath(); ctx.arc(sx(vOp[0]), sy(vOp[1]), 13, 0, TAU); ctx.fill(); } if (c.Ftr > c.Freq) { ctx.fillStyle = "#dc2626"; ctx.beginPath(); ctx.arc(sx(c.vUp * 3.6), sy(c.Freq / 1000), 9, 0, TAU); ctx.fill(); } } });
    });
  }
  function setChart() {
    X.bars(null); const p = X.p;
    if (cv === "rim") {
      const vmx = 65, pL = [], pE = [], pR = []; for (let v = 1; v <= vmx; v += 1) { const vs = v / 3.6; pL.push([v, +(Math.min(c.Ftr, c.P * 1000 * ETA_D / vs) / 1000).toFixed(1)]); pE.push([v, +(Math.min(c.sf.mu * c.mE * 0.5 * GR, c.P * 1000 * ETA_D / vs) / 1000).toFixed(1)]); pR.push([v, +(Math.min(1500, c.tk.Pr * 1000 / vs / 1000)).toFixed(1)]); }
      const FrE = c.mE * GR * (+p.G - +p.RR) / 100 / 1000;
      X.chartCfg({ x: "Хурд, км/ц", y: "Хүч, кН", type: "line", xr: [0, vmx], yr: [0, Math.max(200, Math.round(c.Freq / 1000 * 1.7))], series: [{ n: "Зүтгэх хүч (ачаатай)", c: "#2563eb" }, { n: "Зүтгэх хүч (хоосон)", c: "#0891b2" }, { n: "Удаашруулагч (тасралтгүй)", c: "#7c3aed" }],
        lines: [{ y: +(c.Freq / 1000).toFixed(0), n: `Шаардлагатай: TR ${nf(+p.G + +p.RR, 1)} % ачаатай`, c: "#dc2626" }, ...(FrE > 0 ? [{ y: +FrE.toFixed(0), n: "Уруудах хоосон (G − RR)", c: "#16a34a" }] : []), ...(c.Ftr > c.Freq ? [{ x: +(c.vUp * 3.6).toFixed(1), n: `v = ${nf(c.vUp * 3.6, 1)} км/ц`, c: "#f59e0b" }] : [])] });
      X.plotSet(0, pL); X.plotSet(1, pE); X.plotSet(2, pR);
    } else if (cv === "prof") {
      X.chartCfg({ x: "Замын дагуух зай, км", y: "Хурд, км/ц", type: "line", xr: null, yr: [0, Math.max(20, +p.lim + 5)], series: [{ n: "Ачаатай (→ бутлуур)", c: "#dc2626" }, { n: "Хоосон (← ёроол)", c: "#2563eb" }], lines: [{ y: +p.lim, n: "хурдны хязгаар", c: "#94a3b8" }] });
      X.plotSet(0, c.L.prof); X.plotSet(1, c.E.prof.map(([s, v]) => [+(c.E.dist / 1000 - s).toFixed(4), v]));
    } else {
      X.chartCfg({ x: "Налуу G (өргөлт H тогтмол) эсвэл RR, %", y: "Өртөг, $/т", type: "both", xr: [0, 15], yr: null, series: [{ n: "Налуу өөрчлөх (H = const)", c: "#7c3aed" }, { n: "RR өөрчлөх", c: "#dc2626" }, { n: "Одоогийн", c: "#16a34a" }], lines: [] });
      X.plotSet(0, sweepG || []); X.plotSet(1, sweepR || []); X.plotSet(2, [[+p.G, +c.cost.toFixed(3)]]);
    }
  }
  function sweep(kind) {
    const p = X.p, H = +p.Lr * +p.G / 100, out = [];
    if (kind === "G") for (let G = 4; G <= 14; G += 0.5) { const d = haulCalc(p, { G, Lr: Math.min(3000, H / (G / 100)) }); if (d.ok) out.push([G, +d.cost.toFixed(3)]); }
    else for (let R = 1.5; R <= 10.01; R += 0.5) { const d = haulCalc(p, { RR: R }); if (d.ok) out.push([R, +d.cost.toFixed(3)]); }
    if (kind === "G") sweepG = out; else sweepR = out;
    cv = "cost"; X.setParam("cv", "cost"); setChart(); X.step(5);
    if (!out.length) { X.result("Энэ нөхцөлд (гадаргуу, даац) аль ч утгад самосвал өгсөж чадахгүй — зүтгэх хүч (μ·W_d·g) хүрэлцэхгүй."); return; }
    const best = out.reduce((a, b) => (b[1] < a[1] ? b : a)), lo = out[0], hi = out[out.length - 1];
    if (kind === "G") X.result(`Өргөлт H = ${nf(H, 0)} м тогтмол үед налууг 4–14 % өөрчлөв (налуу замын урт = H/G): хамгийн бага өртөг <b>G ≈ ${nf(best[0], 1)} %</b> (${nf(best[1], 3)} $/т). Налуу бага бол зам урт, их бол хурд буурч, дугуйн насжилт (×${nf(tyreLife(14), 2)} 14 %-д) муудна — оновчтой мужийг практикт 8–10 % гэж үздэг.`);
    else { const dR = (hi[1] - lo[1]) / (hi[0] - lo[0]), d2 = haulCalc(p, { G: +p.G + 1 }), dG = d2.ok ? d2.cost - c.cost : NaN; X.result(`RR-ийг 1.5 → 10 % өсгөхөд өртөг ${nf(lo[1], 3)} → <b>${nf(hi[1], 3)} $/т</b> (≈ ${nf(dR, 3)} $/т нэг хувь тутамд). Харьцуулахад налууг +1 % өсгөх нь ${nf(dG, 3)} $/т — <b>RR-ийн 1 % нь налуугийн 1 %-тай бараг тэнцүү зардал</b>: зам засвар (грейдер, ус цацалт) нь бүтээмж, дугуйн насжилтыг худалдан авах хамгийн хямд арга.`); }
  }
  function record() {
    const m = meas || null;
    c.L.seg.forEach((s, i) => { const k = m ? m.L[i] : 1; X.row([s.n + " ↑ачаатай", s.d, s.G, s.RR, +(s.G + s.RR).toFixed(1), +(s.d / s.t * 3.6 * k).toFixed(1), +(s.t / k).toFixed(0), +s.f.toFixed(2)]); });
    c.E.seg.forEach((s, i) => { const k = m ? m.E[i] : 1; X.row([s.n + " ↓хоосон", s.d, s.G, s.RR, +(s.G + s.RR).toFixed(1), +(s.d / s.t * 3.6 * k).toFixed(1), +(s.t / k).toFixed(0), +s.f.toFixed(2)]); });
    X.step(3); X.step(4);
  }
  function refresh(geo) { c = haulCalc(X.p); if (geo) build(); setChart(); drawRim(); tr.setLoad(0, "#7b6a5d"); if (!c.ok) X.note(c.L.ok ? "Хоосон самосвал уруудах/өгсөх үед гулсаж байна" : `Ачаатай самосвал «${c.segs[c.L.slipSeg]?.n.slice(2) || "налуу"}» хэсэгт өгсөж чадахгүй: μ·W_d·g = ${nf(c.Ftr / 1000, 0)} кН < ${nf(c.Freq / 1000, 0)} кН (гулсалт)`, true); }
  const g8 = gate(5);
  const I = {
    title: "Уурхайн тээвэр: автосамосвалын зүтгэх хүч (rimpull), замын эсэргүүцэл, мөчлөгийн хугацаа, түлш, дугуйн TKPH",
    goal: "Замын хэсэг бүрийн <b>налуу ба өнхрөх эсэргүүцэл</b>-ээр нийт эсэргүүцлийг тодорхойлж, зүтгэх хүч–хурдны болон удаашруулагчийн муруйгаас <b>тогтсон хурд</b>, хэсэг тус бүрийн хугацаа, <b>мөчлөгийн хугацаа</b>-г тооцоолох; түлшний зарцуулалт, <b>дугуйн TKPH</b> ачааллыг үнэлж, замын хэвгий, хучилтын чанар бүтээмж, зардалд хэрхэн нөлөөлөхийг харьцуулах; уруудах аюулгүй хурд, зогсох замыг шалгах.",
    kit: ["Автосамосвалын техникийн тодорхойлолт (rimpull, retarder муруй)", "Замын профайлын хэмжилт (GNSS)", "Өнхрөх эсэргүүцэл хэмжих чирэгч динамометр", "Хурд хэмжигч", "Түлшний тоолуур", "Дугуйн даралт, температур хэмжигч (TPMS)"],
    theory: "<p><b>Нийт эсэргүүцэл:</b> TR % = G % + RR % (1 % ≡ 10 кг/т ≡ 98.1 Н/т). Өнхрөх эсэргүүцэл RR: бетон/асфальт 1.5 %, сайн засвартай хайрган зам 2–3 %, зөөлөн/хонхортой 5–8 %, шавар 10–16 %.</p>" +
      "<p><b>Шаардлагатай зүтгэх хүч:</b> F = GVW·g·TR/100. <b>Боломжит:</b> F(v) = min(μ·W<sub>drive</sub>·g, P·η/v) (η ≈ 0.82–0.85; μ хуурай 0.6, нойтон 0.4, мөс 0.2). Тогтсон хурд нь боломжит = шаардлагатай цэг; хурдатгал a = (F<sub>av</sub> − F<sub>req</sub>)/(m·k<sub>rot</sub>).</p>" +
      "<p><b>Уруудах:</b> үйлчлэх налуу = G − RR → удаашруулагчийн муруйгаас аюулгүй дээд хурд (тасралтгүй тоормосны чадал P<sub>ret</sub> = m·g·v·(G − RR)). Хэсгийн хугацаа t = d/v̄ (+ хурдатгал/удаашралын засвар) — энд хурдны профайлыг динамикаар интегралчилна.</p>" +
      "<p><b>Түлш</b> (л/ц) = P<sub>engine</sub>·LF·BSFC/ρ<sub>f</sub> (BSFC 0.20–0.22 кг/кВт·ц, ρ 0.84 кг/л; LF ачаатай өгсөхөд 0.9–1.0, уруудахад 0.1–0.2, сул ажиллахад 0.2–0.3).</p>" +
      "<p><b>TKPH</b> = Q<sub>m</sub>·V<sub>m</sub>; Q<sub>m</sub> = (Q<sub>ачаатай</sub> + Q<sub>хоосон</sub>)/2 нэг дугуйд (т), V<sub>m</sub> = мөчлөгийн зай/мөчлөгийн хугацаа (км/ц) ≤ дугуйн үнэлгээ (×орчны температурын коэфф.).</p>" +
      "<p><b>Зогсох зай:</b> d = v·t<sub>r</sub> + v²/(2g·(μ·cos θ − sin θ)) (уруу). Налуу замын оновчтой хэвгий 8–10 %.</p>",
    safety: "Уруудах замд удаашруулагчийн зөвшөөрөгдөх хурдыг хэтрүүлэхгүй (тоормос халах, алдагдах); аваарын зогсоох налуу (runaway ramp), хамгаалалтын далан; мөстэй, нойтон замд хурд бууруулах; дугуй хэт халах — тэсрэх аюул.",
    steps: ["Замын профайлыг хэсгүүдэд хувааж урт, налуу, хучилтын төрлийг оруулна", "Хэсэг бүрийн нийт эсэргүүцлийг тооцоолно", "Rimpull муруйгаас ачаатай өгсөх, хоосон уруудах хурдыг олно", "Мөчлөгийн хугацаа, бүтээмжийг тооцоолно", "Түлш, TKPH-г шалгана", "Замын хэвгий, RR-ийг өөрчилж нөлөөг харьцуулна"],
    params: [
      { k: "tk", n: "Автосамосвал", opts: Object.entries(HT).map(([k, v]) => [k, v.n]), v: "220" },
      { k: "route", n: "Маршрут", opts: [["crush", "Уурхайн ёроолоос бутлуур хүртэл (4 хэсэг)"], ["simple", "Хялбаршуулсан: налуу + хэвтээ (2 хэсэг)"]], v: "crush" },
      { k: "G", n: "Налуу замын хэвгий G", u: "%", min: 4, max: 14, step: 0.5, v: 8 },
      { k: "Lr", n: "Налуу замын урт", u: "м", min: 300, max: 3000, step: 50, v: 1250 },
      { k: "Lf", n: "Хэвтээ зам", u: "м", min: 0, max: 5000, step: 50, v: 1500 },
      { k: "RR", n: "Өнхрөх эсэргүүцэл RR", u: "%", min: 1.5, max: 10, step: 0.5, v: 3 },
      { k: "surf", n: "Замын гадаргуу", opts: Object.entries(SURF).map(([k, v]) => [k, v.n]), v: "dry" },
      { k: "pl", n: "Ачаалал (нэрлэсэн даацаас)", u: "%", min: 80, max: 120, step: 1, v: 100 },
      { k: "lim", n: "Хурдны хязгаар", u: "км/ц", min: 20, max: 60, step: 1, v: 40 },
      { k: "amb", n: "Орчны температур", u: "°C", min: -40, max: 35, step: 1, v: 10 },
      { k: "ty", n: "Дугуйн TKPH үнэлгээ", opts: Object.entries(TYRE).map(([k, v]) => [k, v.n]), v: "std" },
      { k: "spd", n: "Хурдасгал", opts: [["10", "×10"], ["30", "×30"], ["60", "×60"]], v: "30" },
      { k: "cv", n: "График", opts: [["rim", "Зүтгэх хүч – хурд"], ["prof", "Хурдны профайл"], ["cost", "Өртөг – налуу / RR"]], v: "rim" },
    ],
    actions: [{ k: "drive", n: "Мөчлөг жолоодох", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "swG", n: "Налуугаар судлах", icon: "chart" }, { k: "swR", n: "RR-ээр судлах", icon: "chart" }, { k: "brake", n: "Тоормосны туршилт (уруу)", icon: "stop" }],
    chart: { x: "Хурд, км/ц", y: "Хүч, кН", type: "line", series: [{ n: "Зүтгэх хүч (ачаатай)" }, { n: "Зүтгэх хүч (хоосон)" }, { n: "Удаашруулагч" }] },
    cols: ["Хэсэг", "Урт, м", "Налуу, %", "RR, %", "TR, %", "Хурд, км/ц", "Хугацаа, с", "Түлш, л"],
    view: { pos: [0.3, 10.5, 15.5], target: [0, 0.6, 0] },
    reset() { drive = false; tC = 0; trips = 0; meas = null; sweepG = sweepR = null; brake = null; stopMk.visible = false; spd = +X.p.spd || 30; cv = X.p.cv || "rim"; mr = rng(4242); refresh(true); place(0, true); X.act("drive", { n: "Мөчлөг жолоодох", icon: "play" }); X.result(null); X.clearRows(); },
    onParam(k, v) {
      if (k === "spd") { spd = +v; return; } if (k === "cv") { cv = v; setChart(); return; }
      sweepG = sweepR = null;
      meas = null; brake = null; stopMk.visible = false; refresh(k === "G" || k === "Lr" || k === "Lf" || k === "RR" || k === "route" || k === "tk"); if (!drive) place(0, true);
      if (k === "pl" && +v > 110) X.note("Ачаалал > 110 % — «10/10/20» дүрэм: 20 %-иас их хэтрүүлбэл ачихыг хориглоно; TKPH, тоормосны ачаалал огцом өснө", true);
      if (k === "G" || k === "RR") X.step(1);
    },
    onAction(k) {
      if (k === "drive") { if (!c.ok) { X.note("Ачаатай самосвал өгсөж чадахгүй — гадаргуу/налуу/даацыг өөрчил", true); return; } drive = !drive; brake = null; stopMk.visible = false; X.act("drive", { n: drive ? "Түр зогсоох" : "Үргэлжлүүлэх", icon: drive ? "pause" : "play" }); if (drive && cv === "rim") { cv = "prof"; X.setParam("cv", "prof"); setChart(); } X.step(2); }
      else if (k === "rec") record();
      else if (k === "swG") sweep("G");
      else if (k === "swR") sweep("R");
      else if (k === "brake") {
        drive = false; X.act("drive", { n: "Мөчлөг жолоодох", icon: "play" });
        const sg = c.segs.find((s) => s.pi === 1), a0 = c.segs.slice(0, c.segs.indexOf(sg)).reduce((a, s) => a + s.d, 0), v0 = c.vDn;
        const aB = GR * c.den, sTrig = a0 + sg.d * 0.75, dist = c.dStop;
        brake = { t: 0, v: v0, s: sTrig + 60, sTrig, a: aB, react: TREACT, done: false, x: 0, s0: sTrig + 60 };
        tr.setLoad(0); X.note(`Тоормосны туршилт: хоосон самосвал ${nf(v0 * 3.6, 1)} км/ц хурдтай ${nf(+X.p.G, 1)} %-ийн уруу замаар; t_r = ${TREACT} с`);
      }
    },
    tick(dt) {
      if (drive && c.ok) {
        tC += dt * spd; const Tc = c.Tc; if (tC >= Tc) { tC -= Tc; trips++; meas = { L: c.L.seg.map(() => 1 + 0.025 * gss(mr)), E: c.E.seg.map(() => 1 + 0.025 * gss(mr)) }; X.step(3); }
        const t1 = TSP, t2 = t1 + TLD, t3 = t2 + c.L.t, t4 = t3 + TDU; let v = 0, sg = null, lo = true;
        if (tC < t1) { place(0, true); tr.setLoad(0); shv.pass(0.36 + 0.02 * Math.sin(tC), 0, "#7b6a5d"); }
        else if (tC < t2) { place(0, true); const ph = (tC - t1) / TLD * 4; shv.pass(ph % 1, -0.9, "#7b6a5d"); tr.setLoad(Math.min(1, Math.floor(ph + 0.35) / 4) * +X.p.pl / 100, "#7b6a5d"); }
        else if (tC < t3) { const q = tlAt(c.L.tl, tC - t2); v = q[1]; sg = place(q[0], true); tr.setLoad(+X.p.pl / 100, "#7b6a5d"); tr.tip(0); }
        else if (tC < t4) { place(c.L.dist, true); const f = (tC - t3) / TDU; tr.tip(Math.sin(Math.PI * f) * 0.85); if (f > 0.4) tr.setLoad(Math.max(0, 1 - (f - 0.4) / 0.4)); }
        else { lo = false; const q = tlAt(c.E.tl, tC - t4); v = q[1]; sg = place(c.E.dist - q[0], false); tr.setLoad(0); tr.tip(0); }
        cr.lamp.material.emissiveIntensity = tC >= t3 && tC < t4 ? 2.4 : 0.8;
        const kmh = v * 3.6, gear = c.tk.ac ? "AC" : "араа " + Math.max(1, GEARS.findIndex((g) => kmh < g)), TRs = sg ? (lo ? sg.G + sg.RR : -sg.G + sg.RR) : 0;
        setL(lblT, sg ? `${lo ? "↑ ачаатай" : "↓ хоосон"} · ${nf(kmh, 1)} км/ц · ${gear} · TR ${nfs(TRs, 1)} %` : tC < t2 ? `Ачилт · ${nf((tC - t1) / TLD * 100, 0)} %` : "Буулгалт");
        setL(lblC, `Рейс: ${trips} · ${thou(trips * c.pay)} т`);
        if (g8(dt) && sg) { const m = lo ? c.mL : c.mE, F = m * GR * TRs / 100; drawRim(F > 0 ? [kmh, F / 1000] : null); }
      } else if (brake && !brake.done) {
        const b = brake; b.t += dt; const sgR = c.segs.find((s) => s.pi === 1), tb = b.t - 1.2, a = tb < b.react ? 0 : b.a; // a < 0 бол налуу тоормосоос давж хурдсана
        b.v = Math.max(0, b.v - a * dt); b.s -= b.v * dt; if (tb >= 0 && !b.mk) { b.mk = 1; b.x = b.s; stopMk.visible = true; const q = at3(b.s, false); stopMk.position.set(q[0], q[1], q[2]); stopMk.rotation.y = q[3]; }
        const lowEnd = c.segs.slice(0, c.segs.indexOf(sgR)).reduce((x, s) => x + s.d, 0);
        if (b.v <= 0.01 || b.s <= lowEnd) { b.done = true; const dd = b.x - b.s, ok = b.v <= 0.01; X.row([`Тоормос ${(SURF[X.p.surf] || SURF.dry).n.split(" ")[0]}`, +dd.toFixed(1), +X.p.G, +X.p.RR, +(X.p.G - X.p.RR).toFixed(1), +(c.vDn * 3.6).toFixed(1), +(b.t - 1.2).toFixed(1), 0]);
          X.result(ok ? `Тоормосны туршилт: ${nf(c.vDn * 3.6, 1)} км/ц-аас <b>${nf(dd, 1)} м</b>-т зогсов (томьёо d = v·t<sub>r</sub> + v²/(2g(μcosθ − sinθ)) = ${nf(c.dStop, 1)} м). Хариу үйлдлийн ${TREACT} с-д ${nf(c.vDn * TREACT, 1)} м явсан.` : `<b>Зогсож чадсангүй!</b> μ·cos θ − sin θ = ${nf(c.den, 3)} ≤ 0 — тоормос налууг даахгүй, самосвал гулсав. Аваарын зогсоох налуу, элсэн далан ашиглах ёстой; мөстэй үед налуу замыг хаана.`); }
        place(clamp(b.s, 0, c.L.dist), false); setL(lblT, `↓ тоормос · ${nf(b.v * 3.6, 1)} км/ц${tb >= 0 && tb < b.react ? " · хариу үйлдэл" : ""}`);
      } else if (!drive) shv.pass(0.36 + 0.02 * Math.sin(Date.now() * 0.0002), 0, "#7b6a5d");
      // грейдер мөрийн зам дээр аажим
      if (PA) { const s0 = PA.cum[por[2]], s1 = PA.cum[por[1]], u = (Math.sin(performance.now() * 0.00005) + 1) / 2, q = PA.at(lerp(s1 + 0.3, s0 - 0.3, u)); gr.position.set(q[0] + Math.sin(q[3]) * 0.12, q[1], q[2] + Math.cos(q[3]) * 0.12); gr.rotation.y = q[3]; }
    },
    read() {
      if (!c) return []; const sp = c.L.seg.map((s, i) => `${nf(s.d / s.t * 3.6, 1)}/${nf(c.E.seg[c.E.seg.length - 1 - i]?.d / c.E.seg[c.E.seg.length - 1 - i]?.t * 3.6, 1)}`).join(" · ");
      return [["Хурд хэсгээр (ачаатай/хоосон)", c.ok ? sp : "өгсөж чадахгүй", "км/ц"], ["Ачаатай налуугаар тогтсон хурд", nf(c.vUp * 3.6, 1), "км/ц"], ["Мөчлөгийн хугацаа", c.ok ? nf(c.Tc / 60, 1) : "∞", "мин"], ["Рейс / цаг", nf(c.trips, 2)], ["Бүтээмж", nf(c.tph, 0), "т/ц"],
        ["Түлш: мөчлөгт / тоннд", `${nf(c.fuel, 1)} л / ${nf(c.lpt, 3)}`, "л/т"], ["Хөдөлгүүрийн дундаж ачаалал LF", nf(c.LF, 2)], ["TKPH (урд дугуй) / үнэлгээ", `${nf(c.TKPH, 0)} / ${nf(c.rate, 0)}`, c.TKPH > c.rate ? "⚠ хэт" : "OK"],
        ["Удаашруулагчийн хурдны хязгаар (хоосон/ачаатай)", `${Number.isFinite(c.vretE) ? nf(c.vretE * 3.6, 0) : "∞"} / ${Number.isFinite(c.vretL) ? nf(c.vretL * 3.6, 0) : "∞"}`, "км/ц"], ["Зогсох зай (уруу, хоосон)", Number.isFinite(c.dStop) ? nf(c.dStop, 1) : "зогсохгүй", "м"],
        ["Өртөг", `${nf(c.cost, 3)} $/т · ${nf(c.cptk, 3)}`, "$/т·км"]];
    },
    busy: () => drive || !!(brake && !brake.done),
    snap: () => ({ sweepG, sweepR, trips }),
    load(s) { if (!s) return; sweepG = s.sweepG || null; sweepR = s.sweepR || null; trips = +s.trips || 0; refresh(true); },
    dispose() { road.geometry.dispose(); roadM.dispose(); K.dispose(); },
  };
  return I;
};

/* ======================= conv — Туузан конвейер (ISO 5048 / DIN 22101) ======================= */
const MATC = { coal: { n: "Нүүрс (0.85 т/м³)", rho: 0.85, a: 150, inc: 20, c: "#2b2b2b" }, cu: { n: "Зэсийн хүдэр (1.7 т/м³)", rho: 1.7, a: 250, inc: 16, c: "#7b6a5d" }, soil: { n: "Хөрс (1.6 т/м³)", rho: 1.6, a: 200, inc: 18, c: "#9a7b55" } };
const LAG = { bare: { n: "Бүрээсгүй (μ 0.25, нойтон)", mu: 0.25 }, rub: { n: "Резин бүрээс (μ 0.35)", mu: 0.35 }, cer: { n: "Керамик бүрээс (μ 0.40)", mu: 0.4 } };
const CTAB = [[50, 2.25], [80, 1.92], [200, 1.45], [500, 1.2], [1000, 1.09], [2000, 1.05], [5000, 1.03]];
const Cfac = (L) => { if (L <= CTAB[0][0]) return CTAB[0][1]; for (let i = 1; i < CTAB.length; i++) if (L <= CTAB[i][0]) { const [a, ca] = CTAB[i - 1], [b, cb] = CTAB[i], f = Math.log(L / a) / Math.log(b / a); return lerp(ca, cb, f); } return 1.03; };
const EPc = [400, 500, 630, 800, 1000, 1250, 1600], STc = [1000, 1250, 1600, 2000, 2500, 3150, 3500, 4000, 4500, 5000, 5400], MOT = [55, 75, 110, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300];
const ELEC$ = 0.08, LO = 1.2, HREL = 0.01;
function convCalc(p, over = {}) {
  p = Object.assign({}, p, over);
  const m = MATC[p.mat] || MATC.cu, Bmm = +p.B, B = Bmm / 1000, v = +p.v, L = +p.L, H = clamp(+p.H, -0.6 * L, 0.6 * L), dl = Math.asin(H / L), cd = Math.cos(dl);
  const b = 0.9 * B - 0.05, A = 0.17 * b * b, ks = clamp(1 - 1.64 * dl * dl, 0.6, 1), Qdes = 3600 * A * v * ks * m.rho, Qf = +p.Q * +(p.ld ?? 100) / 100;
  const fill = Qf / Qdes, Qb = Math.min(Qf, Qdes * 1.03), qG = Qb / (3.6 * v), qRO = 8 + 16 * B, qRU = 4 + 6 * B, C = Cfac(L), f = +p.f * (1 + 0.012 * Math.max(0, 5 - +p.amb));
  const mu = (LAG[p.lag] || LAG.rub).mu, al = +p.wrap * D2R, eua = Math.exp(mu * al), eta = 0.92, tst = +p.tst || 20;
  let qB = B * 20, cls = null, S = 10, kreq = 0, r = null;
  for (let it = 0; it < 4; it++) {
    const FH = f * L * GR * (qRO + qRU + (2 * qB + qG) * cd), FN = (C - 1) * FH, FSt = qG * GR * H, FS = 3000 + 2500 * B, FU = FH + FN + FSt + FS;
    const T2drv = Math.abs(FU) / (eua - 1), T2 = +p.Ftu * 1000 / 2, FRet = C * f * L * GR * (qRU + qB * cd), T3 = T2 + FRet - qB * GR * H, T1 = T2 + Math.abs(FU);
    const Tsag = GR * (qB + qG) * LO / (8 * HREL), meq = L * (0.9 * qRO + 0.9 * qRU + 2 * qB + qG) + 4000 * B, aSt = v / tst, Tmax = T1 + meq * aSt, kA = Tmax / Math.max(T1, 1);
    const kF = Tmax * 10 / Bmm, kS = Tmax * 6.7 / Bmm; cls = EPc.find((x) => x >= kF); if (cls) { S = 10; kreq = kF; qB = B * (6 + 0.009 * cls); } else { cls = STc.find((x) => x >= kS) || 5400; S = 6.7; kreq = kS; qB = B * (10 + 0.011 * cls); }
    const sag = T3 > 0 ? GR * (qB + qG) * LO / (8 * T3) * 100 : Infinity, slip = Math.abs(FU) > T2 * (eua - 1), T2req = Math.max(T2drv * 1.1, Tsag - (FRet - qB * GR * H));
    const Pm = FU * v, P = (FU >= 0 ? Pm / eta : Pm * eta) / 1000, Pinst = MOT.find((x) => x >= Math.abs(P) * 1.15) || Math.ceil(Math.abs(P) * 1.15 / 100) * 100, U = Pinst > 400 ? 6000 : 690, Icur = Math.abs(P) * 1000 / (1.732 * U * 0.86 * 0.95);
    const SF = cls * Bmm / Math.max(Tmax, 1), eSp = Qb > 1 ? Math.abs(P) / (Qb * L / 1000) : NaN, Fslip = T2 * (eua - 1), Fmot = 1.6 * Pinst * 1000 / v;
    r = { m, Bmm, B, v, L, H, dl, A, ks, Qdes, Qf, Qb, fill, qG, qB, qRO, qRU, C, f, mu, al, eua, FH, FN, FSt, FS, FU, T2drv, T2, FRet, T3, T1, Tsag, meq, aSt, Tmax, kA, cls, S, kreq, ptype: S === 10 ? "EP" : "ST", sag, slip, T2req, Ftureq: 2 * T2req, P, Pinst, U, Icur, SF, eSp, Fslip, Fmot, tst, lump: Bmm >= 3 * m.a, steep: Math.abs(dl) * R2D > m.inc };
  }
  // самосвалын хувилбар (haul-ын уртын загвар, 220 т): ижил тонн, ижил өргөлт
  const tk = HT[220], G = H / L * 100, mL = (tk.me + tk.pay) * 1000, mE = tk.me * 1000, sg = [{ n: "Тээвэр", d: Math.max(L, 200), G: clamp(G, -12, 12), RR: 3, lim: 40 }];
  const up = haulRun(sg, { m: mL, wd: mL * tk.wl, mu: 0.6, P: tk.P, Pr: tk.Pr }), dn = haulRun([Object.assign({}, sg[0], { G: -sg[0].G })], { m: mE, wd: mE * 0.5, mu: 0.6, P: tk.P, Pr: tk.Pr });
  const Tc = up.t + dn.t + TSP + TLD + TDU, fuel = up.fuel + dn.fuel + tk.P * 0.2 * BSFC / RHO_F * (TSP + TLD + TDU) / 3600, Ntr = Qb / (tk.pay * 3600 / Tc);
  const eTr = fuel * 35.8 / 3.6 / (tk.pay * L / 1000), cTr = (Math.ceil(Math.max(Ntr, 0)) * (tk.Ch + OPER$) + Ntr * fuel * FUEL$ * 3600 / Tc) / Math.max(Qb, 1) / (L / 1000);
  const cCv = (Math.abs(r.P) * ELEC$ * (r.P < 0 ? -0.6 : 1) + L * 0.06) / Math.max(Qb, 1) / (L / 1000);
  return Object.assign(r, { Ntr, eTr, cTr, cCv, TcTr: Tc, fuelTr: fuel });
}

MI.conv = (X) => {
  const K = kit(), YB = basePlate(X, 15.2, 6.8, 0.22, "#4b5563");
  let c = null, run = false, feed = true, vb = 0, vp = 0, Fd = 0, slipNow = false, heat = 0, estop = false, tStop = 0, cv = "pq", meas = [], spill = 0, coastT = null, beltPos = 0, trT = 0;
  const NC = 64, cells = new Float32Array(NC), mr = rng(9191);
  const floor = Bx(K, X.mat("#6b7280", { r: 0.95 }), 15, 0.04, 6.6, 0, YB + 0.02, 0); X.g.add(floor);
  const cg = new T.Group(); X.add(cg, -6.2, YB + 0.95, 0.4);
  const [bcv, bctx] = canvas(64, 256); bctx.fillStyle = "#1f2226"; bctx.fillRect(0, 0, 64, 256); for (let i = 0; i < 26; i++) { bctx.fillStyle = i % 2 ? "#2a2e33" : "#181a1d"; bctx.fillRect(0, i * 10 + (i % 3), 64, 3); } bctx.fillStyle = "#3f444b"; bctx.fillRect(0, 120, 64, 8);
  const btex = ctex(bcv); btex.wrapS = btex.wrapT = T.RepeatWrapping;
  const beltMat = new T.MeshStandardMaterial({ map: btex, roughness: 0.85, side: T.DoubleSide }), retMat = new T.MeshStandardMaterial({ color: X.col("#1c1f23"), roughness: 0.9 });
  const belt = new T.Mesh(new T.BufferGeometry(), beltMat), retB = new T.Mesh(new T.BufferGeometry(), retMat); cg.add(belt, retB);
  X.tag(belt, "Тээвэрлэх тууз (3 булт тулгуур, тэвшний өнцөг 35°)"); X.tag(retB, "Буцах тууз");
  const mSt = X.mat("#64748b", { m: 0.6, r: 0.4 }), mRl = X.mat("#cbd5e1", { m: 0.7, r: 0.3 }), mFr = X.mat("#334155", { m: 0.4, r: 0.5 });
  const idl = new T.Group(), legs = new T.Group(); cg.add(idl); X.add(legs); const rolls = [];
  const ore = new T.InstancedMesh(K.hemi, X.mat("#7b6a5d", { r: 0.95, flat: true }), NC); ore.frustumCulled = false; cg.add(ore); X.tag(ore, "Материалын урсгал (туузан дээрх хөндлөн огтлолын дүүргэлт)");
  const headP = new T.Group(), tailP = new T.Group(); cg.add(headP, tailP);
  const hpM = own(X, "#475569", { m: 0.6, r: 0.4, e: "#ef4444", ei: 0 }), hp = Wz(K, hpM, 0.2, 1.1, 0, 0, 0, headP), tp = Wz(K, X.mat("#475569", { m: 0.6, r: 0.4 }), 0.16, 1.1, 0, 0, 0, tailP);
  Bx(K, X.mat("#ef4444", { r: 0.5 }), 0.05, 0.38, 0.05, 0.19, 0, 0.56, headP); Bx(K, X.mat("#ef4444", { r: 0.5 }), 0.05, 0.3, 0.05, 0.15, 0, 0.56, tailP);
  X.tag(hp, "Хөтлөгч хүрд (бүрээстэй) — Эйлерийн нөхцөл T₁/T₂ ≤ e^(μα)"); X.tag(tp, "Сүүлийн хүрд");
  const drv = new T.Group(); headP.add(drv); Bx(K, X.mat("#1d4ed8", { r: 0.4, m: 0.3 }), 0.5, 0.4, 0.4, 0.05, -0.05, -0.95, drv); const mot = new T.Mesh(K.cylX, X.mat("#2563eb", { r: 0.35, m: 0.4 })); mot.scale.set(0.6, 0.2, 0.2); mot.position.set(-0.5, -0.05, -0.95); drv.add(mot);
  Bx(K, mSt, 0.12, 0.12, 0.45, 0, 0, -0.65, drv); X.tag(drv, "Давтамж хувиргагчтай хөдөлгүүр + редуктор, момент мэдрэгч");
  const tu = new T.Group(); X.add(tu); [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]].forEach(([x, z]) => Cy(K, mSt, 0.035, 1.6, x, 0, z, tu)); Bx(K, mSt, 0.6, 0.06, 0.6, 0, 1.6, 0, tu);
  const cw = Bx(K, X.mat("#78716c", { r: 0.8 }), 0.42, 0.42, 0.42, 0, 0.9, 0, tu); const tuP = Wz(K, mRl, 0.1, 0.9, 0, 1.45, 0, tu); X.tag(tu, "Хүндийн чангалах цамхаг (gravity take-up) — ачааны жин F_tu = 2·T"); X.tag(cw, "Чангалах ачаа (counterweight)");
  const hop = new T.Group(); cg.add(hop); { const hm = X.mat("#a16207", { m: 0.3, r: 0.5, side: 2 }); const fn = new T.Mesh(new T.CylinderGeometry(0.55, 0.22, 0.6, 4, 1, true), hm); fn.rotation.y = Math.PI / 4; fn.position.set(0.6, 1.0, 0); hop.add(fn); Bx(K, hm, 0.5, 0.5, 0.42, 0.6, 0.48, 0, hop); [-0.3, 0.3].forEach((z) => Bx(K, X.mat("#57534e", { r: 0.6 }), 1.0, 0.18, 0.04, 1.1, 0.12, z, hop)); }
  X.tag(hop, "Ачих цацуур (feed chute) + хажуугийн хашлага");
  const fall = new T.InstancedMesh(K.rock, X.mat("#7b6a5d", { r: 0.95, flat: true }), 14); fall.frustumCulled = false; cg.add(fall);
  const spl = new T.InstancedMesh(K.rock, X.mat("#7b6a5d", { r: 0.95, flat: true }), 16); spl.frustumCulled = false; X.add(spl); const SP = Array.from({ length: 16 }, () => ({ a: -1, x: 0, y: 0, z: 0, vy: 0, vz: 0 }));
  const scl = new T.Group(); cg.add(scl); Bx(K, X.mat("#0f766e", { r: 0.4, m: 0.4 }), 0.6, 0.06, 1.0, 0, -0.12, 0, scl); const sclS = X.screen(0.5, 0.22, { px: 220, bg: "#04140d" }); sclS.mesh.position.set(0, -0.32, 0.52); scl.add(sclS.mesh); X.tag(scl, "Туузан жин (belt scale) — т/ц");
  const cord = new T.Mesh(K.cylX, X.mat("#facc15", { r: 0.5 })); cg.add(cord); X.tag(cord, "Татлагат аваарын унтраалга (pull-cord)"); const sws = []; for (let i = 0; i < 4; i++) { const s = Bx(K, X.mat("#dc2626", { r: 0.5 }), 0.1, 0.12, 0.08, 0, 0, 0); cg.add(s); sws.push(s); }
  // самосвалын харьцуулалт (арын эгнээ)
  const lane = Bx(K, X.mat("#8a7a66", { r: 0.95 }), 13.6, 0.03, 0.7, 0, YB + 0.03, -2.75); X.g.add(lane); X.tag(lane, "Ижил тоннажийг самосвалаар тээх хувилбар (масштабгүй)");
  const trs = Array.from({ length: 10 }, (_, i) => { const t = truckM(X, K); t.g.scale.setScalar(0.03); X.add(t.g, 0, YB + 0.05, -2.75); t.g.visible = false; return t; });
  const lblP = X.label("", [5.6, 2.6, -0.6], { cls: "big" }), lblT = X.label("", [0, 0.9, -2.75]), lblF = X.label("", [-5.6, 2.2, 0.4]), lblS = X.label("", [0, 0, 0]);
  let Lv = 11.6, dv = 0; const g4 = gate(4);
  function build() {
    const dReal = c.dl; dv = clamp(Math.atan(Math.tan(dReal)), -0.12, 0.2); Lv = 11.6 / Math.cos(dv); cg.rotation.z = dv;
    const Bs = 0.45 + 0.35 * c.B, wc = Bs / 3, th = 35 * D2R, wy = wc * Math.sin(th), wx = wc * Math.cos(th), Lr = Lv;
    const xs = [-wc / 2 - wx, -wc / 2, wc / 2, wc / 2 + wx], ys = [wy, 0, 0, wy], P = [], U = [], I = [];
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { P.push(j * Lr, 0.14 + ys[i], xs[i]); U.push(i / 3, j * Lr / 0.6); }
    for (let i = 0; i < 3; i++) I.push(i, i + 4, i + 1, i + 1, i + 4, i + 5);
    belt.geometry.dispose(); const gB = new T.BufferGeometry(); gB.setAttribute("position", new T.Float32BufferAttribute(P, 3)); gB.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); gB.setIndex(I); gB.computeVertexNormals(); belt.geometry = gB;
    retB.geometry.dispose(); retB.geometry = new T.BoxGeometry(Lr, 0.015, Bs * 0.95); retB.position.set(Lr / 2, -0.3, 0);
    while (idl.children.length) idl.remove(idl.children[0]); while (legs.children.length) legs.remove(legs.children[0]); rolls.length = 0;
    for (let x = 0.5; x < Lr - 0.3; x += 0.75) {
      Bx(K, mFr, 0.06, 0.06, Bs + 0.35, x, 0.0, 0, idl); [-1, 1].forEach((s) => Bx(K, mFr, 0.06, 0.2 + wy, 0.06, x, 0.07, s * (Bs / 2 + 0.12), idl));
      const r0 = new T.Mesh(K.cylZ, mRl); r0.scale.set(0.055, 0.055, wc * 0.95); r0.position.set(x, 0.08, 0); idl.add(r0); rolls.push(r0);
      [-1, 1].forEach((s) => { const r = new T.Mesh(K.cylZ, mRl); r.scale.set(0.055, 0.055, wc * 0.95); r.position.set(x, 0.08 + wy / 2, s * (wc / 2 + wx / 2)); r.rotation.x = -s * th; idl.add(r); rolls.push(r); });
      if (Math.round(x / 0.75) % 3 === 0) { const rr2 = new T.Mesh(K.cylZ, mRl); rr2.scale.set(0.05, 0.05, Bs); rr2.position.set(x, -0.36, 0); idl.add(rr2); rolls.push(rr2); }
      if (Math.round(x / 0.75) % 2 === 0) { const xw = -6.2 + x * Math.cos(dv), yt = 0.95 + x * Math.sin(dv) - 0.04; [-1, 1].forEach((s) => Cy(K, mSt, 0.03, yt, xw, YB, 0.4 + s * (Bs / 2 + 0.12), legs)); }
    }
    X.tag(legs, "Конвейерийн тулгуур хүрээ"); X.tag(idl, "Булт тулгуурууд: дээд 3 булт (35°), доод буцах булт — f, C коэффициент");
    headP.position.set(Lr, 0.0, 0); tailP.position.set(0, 0.0, 0); hp.scale.set(0.22, 0.22, Bs + 0.2); tp.scale.set(0.17, 0.17, Bs + 0.2);
    const hx = -6.2 + Lr * Math.cos(dv), hy = YB + 0.95 + Lr * Math.sin(dv); tu.position.set(hx - 1.1, YB, 0.4); tu.scale.set(1, clamp((hy - 0.6 - YB) / 1.6, 0.5, 2), 1); lblP.pos = [hx, hy + 1.2, -0.6];
    scl.position.set(Lr * 0.62, 0, 0); cord.scale.set(Lr - 0.4, 0.012, 0.012); cord.position.set(Lr / 2, 0.42, Bs / 2 + 0.25); sws.forEach((s, i) => s.position.set(0.6 + i * (Lr - 1.2) / 3, 0.42, Bs / 2 + 0.25));
    ore.material = X.mat(c.m.c, { r: 0.95, flat: true }); fall.material = ore.material; spl.material = ore.material; lblF.pos = [-6.2 + 0.6, YB + 0.95 + 1.6, 0.4];
    const bw = wc * 1.25; for (let i = 0; i < NC; i++) { _m4.makeScale(0, 0, 0); ore.setMatrixAt(i, _m4); } ore.userData.bw = bw; ore.instanceMatrix.needsUpdate = true;
    const n = clamp(Math.ceil(c.Ntr), 0, 10); trs.forEach((t, i) => { t.g.visible = i < n; t.g.position.x = -6.4 + (i / Math.max(1, n)) * 12.8; });
  }
  function drawOre() {
    const bw = ore.userData.bw || 0.3, dx = Lv / NC, k = Math.min(1.25, c.fill);
    for (let i = 0; i < NC; i++) { const f = cells[i]; if (f < 0.01) _m4.makeScale(0, 0, 0); else { _m4.makeScale(dx * 0.9, 0.16 * Math.sqrt(f) * Math.sqrt(c.B / 1.2) * 0.9 + 0.01, bw * Math.min(1.05, 0.6 + 0.45 * f)); _m4.setPosition((i + 0.5) * dx, 0.16, 0); } ore.setMatrixAt(i, _m4); }
    ore.instanceMatrix.needsUpdate = true; return k;
  }
  function plotPQ() {
    const pts = []; const Qm = Math.max(+X.p.Q * 1.25, c.Qdes * 1.1); for (let i = 0; i <= 24; i++) { const Q = Qm * i / 24, d = convCalc(X.p, { ld: 100, Q }); pts.push([Math.round(Q), +d.P.toFixed(1)]); }
    return pts;
  }
  function setChart() {
    X.bars(null);
    if (cv === "pq") { X.chartCfg({ x: "Бүтээмж, т/ц", y: "Чадал, кВт", type: "both", xr: null, yr: null, series: [{ n: "Тооцоо (ISO 5048)", c: "#2563eb" }, { n: "Хэмжилт (стенд)", c: "#e11d48" }], lines: [{ x: Math.round(c.Qdes), n: "Q_des (100 % дүүргэлт)", c: "#94a3b8" }, { y: c.Pinst, n: `суурилуулсан ${c.Pinst} кВт`, c: "#16a34a" }] }); X.plotSet(0, plotPQ()); X.plotSet(1, meas.slice()); }
    else { const L = c.L, kN = (v) => +(v / 1000).toFixed(1); X.chartCfg({ x: "Тойргийн байрлал (сүүл → толгой → сүүл), м", y: "Таталт T, кН", type: "line", xr: [0, 2 * L], yr: null, series: [{ n: "Тээвэрлэх тал", c: "#dc2626" }, { n: "Буцах тал", c: "#2563eb" }, { n: "Хөтлөгч хүрд дээрх уналт", c: "#f59e0b" }], lines: [{ y: kN(c.Tsag), n: `T_min (унжилт ${HREL * 100} %)`, c: "#7c3aed" }, { y: kN(c.Tmax), n: `T_max эхлэлд (k_A ${nf(c.kA, 2)})`, c: "#64748b" }] });
      const car = [], ret = []; for (let i = 0; i <= 10; i++) { const f = i / 10; car.push([Math.round(f * L), kN(c.T3 + (c.T1 - c.T3) * f)]); ret.push([Math.round(L + f * L), kN(c.T2 + (c.T3 - c.T2) * f)]); } X.plotSet(0, car); X.plotSet(1, ret); X.plotSet(2, [[L, kN(c.T1)], [L, kN(c.T2)]]); }
  }
  function refresh(geo) { c = convCalc(X.p); if (geo) build(); setChart(); }
  function measure() {
    if (vb < 0.5) { X.note("Конвейер ажиллаагүй байна — эхлүүлээд хэмж", true); return; }
    const ld = cells.reduce((a, b) => a + b, 0) / NC, Qn = c.Qdes * Math.min(ld, 1.03), d = convCalc(X.p, { ld: 100, Q: Qn }), Pm = d.P * (1 + 0.025 * gss(mr)) + 2 * gss(mr);
    meas.push([Math.round(Qn * (1 + 0.01 * gss(mr))), +Pm.toFixed(1)]); if (cv !== "pq") { cv = "pq"; X.setParam("cv", "pq"); } setChart(); X.step(2);
    X.note(`Хэмжилт: Q = ${nf(Qn, 0)} т/ц, P = ${nf(Pm, 0)} кВт (тооцоо ${nf(d.P, 0)} кВт)`);
    if (meas.length >= 3) { const fit = X.linfit(meas); if (fit) X.result(`Хэмжилтийн шугам P = ${nf(fit.a, 3)}·Q + ${nf(fit.b, 0)} кВт (R² = ${nf(fit.r2, 3)}): огтлол (ачаагүй үеийн чадал — тууз, булт эргүүлэх F_H) нь тууз хоосон үед ч зарцуулагдана; налалт нь материалыг өргөх (q_G·g·H) ба үрэлтийн хувь. Тооцоо: хоосон ${nf(convCalc(X.p, { ld: 0 }).P, 0)} кВт.`); }
  }
  function record() { X.row([c.Bmm, c.v, Math.round(c.Qb), +(c.FU / 1000).toFixed(1), +c.P.toFixed(0), +(c.T1 / 1000).toFixed(1), +(c.T2 / 1000).toFixed(1), +c.SF.toFixed(2), +c.eSp.toFixed(3)]); X.step(4); }
  function compare() {
    X.step(5); const tk = HT[220];
    X.result(`<b>Конвейер</b>: ${nf(c.Qb, 0)} т/ц, L = ${c.L} м, H = ${c.H} м → ${nf(c.P, 0)} кВт, <b>${nf(c.eSp, 3)} кВт·ц/(т·км)</b>, ≈ ${nf(c.cCv, 3)} $/т·км. ` +
      `<b>Самосвал ${tk.pay} т</b> (haul-ын загвар, RR 3 %): мөчлөг ${nf(c.TcTr / 60, 1)} мин, ${nf(c.Ntr, 1)} → ${Math.ceil(c.Ntr)} самосвал, түлш ${nf(c.fuelTr, 1)} л/рейс → <b>${nf(c.eTr, 2)} кВт·ц/(т·км)</b> (дизелийн эквивалент), ≈ ${nf(c.cTr, 3)} $/т·км. ` +
      `Хүдрийг өргөх энерги аль ч тээвэрт ижил (m·g·H) — конвейер 200 тонн өөрийн машиныг өргөж, хоосон буцдаггүй тул ${nf(c.eTr / Math.max(c.eSp, 1e-3), 1)} дахин хэмнэлттэй; сул тал нь уян хатан бус (шилжүүлэх, бүхэллэг ≤ B/3).`);
  }
  const I = {
    title: "Уурхайн тээвэр, логистик: туузан конвейерийн бүтээмж, татах хүч, хөдөлгүүрийн чадал, туузны бат бэх",
    goal: "Туузны өргөн, хурд, тэвшний өнцгөөс <b>эзлэхүүний ба массын бүтээмж</b>-ийг, уртын дагуух эсэргүүцэл, өргөлтийн өндрөөс <b>тойргийн татах хүч, хөдөлгүүрийн чадал</b>-ыг (ISO 5048 / DIN 22101) тооцоолох; Эйлерийн нөхцөлөөр <b>туузны таталт</b>, чангалах төхөөрөмжийн хүчийг тодорхойлж туузны төрлийг сонгох; автосамосвал ба конвейерийн (IPCC) 1 т·км-ийн зардал, эрчим хүчийг харьцуулах.",
    kit: ["Туузан конвейерийн стенд (хөтлөгч хүрд, чангалах тэрэг, 3 булт тулгуур 35°, ачих цацуур, хусуур)", "Давтамж хувиргагчтай хөдөлгүүр, момент мэдрэгч", "Туузан жин", "Хурдны мэдрэгч, хазайлтын унтраалга, татлагат аваарын зогсоолт"],
    theory: "<p><b>Бүтээмж:</b> Q<sub>v</sub> = 3600·A·v·k (м³/ц), Q<sub>m</sub> = Q<sub>v</sub>·ρ. Хөндлөн огтлол A нь туузны өргөн B, тэвшний өнцөг λ, овоолгын өнцөг β-аас: b = 0.9B − 0.05; 35° тэвш, 20° овоолго — A ≈ 0.17·b² (B 1.0 м ≈ 0.12 м²; 1.2 м ≈ 0.18; 1.6 м ≈ 0.33; 2.0 м ≈ 0.53); k — налуугийн коэфф. (14°-д 0.9). Бүхэллэг: B ≥ 3·a<sub>max</sub> (ангилаагүй).</p>" +
      "<p><b>Шугаман ачаалал:</b> q<sub>G</sub> = Q<sub>m</sub>/(3.6·v) кг/м; тууз q<sub>B</sub>; булт q<sub>RO</sub>, q<sub>RU</sub>. <b>Тойргийн хүч:</b> F<sub>U</sub> = C·f·L·g·[q<sub>RO</sub> + q<sub>RU</sub> + (2q<sub>B</sub> + q<sub>G</sub>)·cos δ] + q<sub>G</sub>·g·H + F<sub>special</sub>; f 0.017–0.030 (0.02 стандарт; хүйтэнд өснө); C(L): 80 м 1.92, 200 м 1.45, 500 м 1.20, 1000 м 1.09, 2000 м 1.05. <b>Чадал</b> P = F<sub>U</sub>·v/η (η 0.9–0.95).</p>" +
      "<p><b>Эйлер:</b> T<sub>1</sub>/T<sub>2</sub> ≤ e<sup>μα</sup> (μ 0.25 бүрээсгүй нойтон … 0.35 бүрээстэй; α 180–210° эсвэл хос хөтлөгч) → T<sub>2,min</sub> = F<sub>U</sub>/(e<sup>μα</sup> − 1). Унжилтын нөхцөл T<sub>min</sub> = g·(q<sub>B</sub> + q<sub>G</sub>)·l<sub>o</sub>/(8·h<sub>rel</sub>), h<sub>rel</sub> 1 %; T<sub>max</sub> ≈ T<sub>1</sub> + эхлэлийн коэфф. (1.3–1.6).</p>" +
      "<p><b>Туузны анги:</b> k<sub>N</sub> ≥ T<sub>max</sub>·S/B (S ≈ 8–10 даавуун EP, 6.7 ган утаст ST). Хамгийн их налуу: хүдэр 15–18°, нүүрс 20°. Хувийн энерги ≈ 0.1–0.25 кВт·ц/(т·км) (самосвал ≈ 0.6–0.9 дизелийн эквивалент).</p>",
    safety: "Хүрд, булны хавчих цэгт хамгаалалтын тор; татлагат аваарын унтраалга, хазайлт, гулсалтын хамгаалалт; засварын үед LOTO; туузан дээгүүр гишгэхгүй, зөвхөн гүүрээр гарах; галын аюул (гулсалт, булны гацаа).",
    steps: ["Материал, бүхэллэг, шаардлагатай бүтээмжээр туузны өргөн, хурдыг сонгоно", "Шугаман ачааллуудыг тооцоолно", "F_U, чадлыг тооцож стендийн хэмжилттэй тулгана", "T1, T2, чангалах хүчийг тодорхойлж гулсалтыг шалгана", "Туузны бат бэхийн ангиллыг сонгоно", "Автосамосвалын хувилбартай зардал, эрчим хүчийг харьцуулна"],
    params: [
      { k: "mat", n: "Материал", opts: Object.entries(MATC).map(([k, v]) => [k, v.n]), v: "cu" },
      { k: "Q", n: "Шаардлагатай бүтээмж Q", u: "т/ц", min: 200, max: 8000, step: 50, v: 2500 },
      { k: "B", n: "Туузны өргөн B", opts: [800, 1000, 1200, 1400, 1600, 2000].map((b) => [String(b), b + " мм"]), v: "1200" },
      { k: "v", n: "Туузны хурд v", u: "м/с", min: 1, max: 6.5, step: 0.1, v: 3.5 },
      { k: "L", n: "Урт L", u: "м", min: 50, max: 5000, step: 50, v: 1200 },
      { k: "H", n: "Өргөлт H", u: "м", min: -100, max: 300, step: 5, v: 80 },
      { k: "f", n: "Эсэргүүцлийн коэфф. f", u: "", min: 0.015, max: 0.04, step: 0.001, v: 0.022 },
      { k: "wrap", n: "Ороох өнцөг α", u: "°", min: 180, max: 420, step: 10, v: 210 },
      { k: "lag", n: "Хүрдний бүрээс", opts: Object.entries(LAG).map(([k, v]) => [k, v.n]), v: "rub" },
      { k: "Ftu", n: "Чангалах хүч F_tu", u: "кН", min: 20, max: 800, step: 5, v: 220 },
      { k: "amb", n: "Орчны температур", u: "°C", min: -40, max: 30, step: 1, v: 10 },
      { k: "ld", n: "Ачаалал (төслийнхөөс)", u: "%", min: 0, max: 120, step: 5, v: 100 },
      { k: "tst", n: "Зөөлөн эхлэлийн хугацаа", u: "с", min: 5, max: 60, step: 1, v: 20 },
      { k: "cv", n: "График", opts: [["pq", "Чадал – бүтээмж"], ["ten", "Таталтын диаграм"]], v: "pq" },
    ],
    actions: [{ k: "start", n: "Эхлүүлэх (зөөлөн)", pri: true, icon: "play" }, { k: "feed", n: "Материал өгөх / зогсоох", icon: "drop" }, { k: "meas", n: "Чадал хэмжих", icon: "gauge" }, { k: "slip", n: "Хэт ачаалал / гулсалтын туршилт", icon: "bolt" }, { k: "estop", n: "Аваарын зогсоолт", icon: "stop" }, { k: "cmp", n: "Самосвалтай харьцуулах", icon: "chart" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Бүтээмж, т/ц", y: "Чадал, кВт", type: "both", series: [{ n: "Тооцоо" }, { n: "Хэмжилт" }] },
    cols: ["B, мм", "v, м/с", "Q, т/ц", "F_U, кН", "P, кВт", "T1, кН", "T2, кН", "Нөөцийн коэф.", "кВт·ц/т·км"],
    view: { pos: [0.3, 7.5, 16.5], target: [0, 1.1, -0.2] },
    reset() { run = false; feed = true; vb = vp = 0; slipNow = false; heat = 0; estop = false; meas = []; spill = 0; coastT = null; cells.fill(0); cv = X.p.cv || "pq"; refresh(true); drawOre(); X.act("start", { n: "Эхлүүлэх (зөөлөн)", icon: "play" }); X.result(null); X.clearRows(); },
    onParam(k, v) {
      if (k === "cv") { cv = v; setChart(); return; }
      refresh(k === "B" || k === "H" || k === "L" || k === "mat" || k === "Q" || k === "v"); if (k === "mat" || k === "B") X.step(0);
      const w = []; if (!c.lump) w.push(`B = ${c.Bmm} мм < 3·a_max = ${3 * c.m.a} мм — том бүхэл туузыг гэмтээнэ`); if (c.steep) w.push(`налуу ${nf(Math.abs(c.dl) * R2D, 1)}° > ${c.m.inc}° — материал гулсаж буцна`); if (c.fill > 1) w.push(`дүүргэлт ${nf(c.fill * 100, 0)} % > 100 % — асгаралт`);
      if (w.length && (k === "B" || k === "Q" || k === "H" || k === "L" || k === "v" || k === "ld" || k === "mat")) X.note(w.join("; "), true);
    },
    onAction(k) {
      if (k === "start") { if (run) { run = false; X.act("start", { n: "Эхлүүлэх (зөөлөн)", icon: "play" }); X.note("Хэвийн зогсолт (удаашруулж)"); } else { run = true; estop = false; coastT = null; X.act("start", { n: "Зогсоох", icon: "pause" }); X.step(1); } }
      else if (k === "feed") { feed = !feed; X.note(feed ? "Материал өгч байна" : "Материал өгөхийг зогсоов — тууз хоосорно"); }
      else if (k === "meas") measure();
      else if (k === "slip") { X.setParam("ld", 120); refresh(false); for (let i = 0; i < NC; i++) cells[i] = Math.min(1.25, c.fill); vb = vp = 0; run = true; estop = false; feed = true; X.act("start", { n: "Зогсоох", icon: "pause" }); X.note(`Бүрэн ачаатай (120 %) туузыг зогсонги байдлаас эхлүүлэв: F_эхлэл = F_U + m·a = ${nf((c.FU + c.meq * c.aSt) / 1000, 0)} кН, гулсалтын хязгаар T₂(e^(μα) − 1) = ${nf(c.Fslip / 1000, 0)} кН`); X.step(3); }
      else if (k === "estop") { if (vb < 0.05) return; estop = true; run = false; tStop = 0; coastT = null; X.act("start", { n: "Эхлүүлэх (зөөлөн)", icon: "play" }); X.note("АВААРЫН ЗОГСООЛТ — татлагат унтраалга: хөтлөгч тасарч, тууз эргэлдэн зогсоно", true); }
      else if (k === "cmp") compare();
      else if (k === "rec") record();
    },
    tick(dt) {
      if (!c) return; const ldNow = cells.reduce((a, b) => a + b, 0) / NC, Qn = c.Qdes * Math.min(ldNow, 1.03), qGn = Qn / (3.6 * c.v), dF = c.C * c.f * c.L * GR * Math.cos(c.dl) + GR * c.H;
      const FUn = c.FU - dF * (c.qG - qGn), meq = c.meq - c.L * (c.qG - qGn); slipNow = false;
      // 1D бөөгнөрсөн масс: m·dv/dt = F_d − F_U − F_тоормос
      if (run) { vp = Math.min(c.v, vp + c.v / c.tst * dt); Fd = Math.min(FUn + meq * (vp - vb) / 0.4, c.Fmot); if (Fd > c.Fslip && FUn >= 0) Fd = c.Fslip; vb = clamp(vb + (Fd - FUn) / meq * dt, 0, c.v * 1.02); if (vp - vb > 0.08) slipNow = true; }
      else if (estop) { Fd = 0; const brk = FUn < 0 ? 1.6 * Math.abs(FUn) : 0; if (vb > 0) { vb = Math.max(0, vb + Math.min(-0.01, (-FUn - brk) / meq) * dt); tStop += dt; if (vb === 0 && coastT == null) { coastT = tStop; X.result(`Аваарын зогсоолт: ${nf(c.v, 1)} м/с-аас <b>${nf(coastT, 1)} с</b>-т зогсов (онол t = m·v/F_U = ${nf(meq * c.v / Math.max(Math.abs(FUn), 1), 1)} с; ${FUn < 0 ? "уруудах конвейерт тоормос заавал — тоормосгүй бол хурдсана" : "эргэлдэх масс их бол урт"}). Ачих цацуурыг давхар зогсоох ёстой (асгаралт).`); } } }
      else { vp = Math.max(0, vp - c.v / c.tst * dt); Fd = vb > 0 ? Math.max(FUn + meq * (vp - vb) / 0.4, -c.Fmot) : 0; if (vb > 0) vb = Math.max(0, vb + Math.min(-0.005, (Fd - FUn) / meq) * dt); }
      heat = clamp(heat + (slipNow ? dt * 0.4 : -dt * 0.1), 0, 1);
      // материал: цацуураас (0-р нүд) ачаалал, туузны хөдөлгөөнөөр шилжинэ
      const vis = vb / c.v * 1.2; beltPos += vis * dt; const cellL = Lv / NC; while (beltPos >= cellL) { beltPos -= cellL; for (let i = NC - 1; i > 0; i--) cells[i] = cells[i - 1]; cells[0] = feed && vb > 0.2 ? Math.min(1.25, c.fill * c.v / Math.max(vb, 0.3)) : 0; if (cells[NC - 1] > 1.0 && Math.random() < 0.6) spill += 1; }
      const k = drawOre(); btex.offset.y = (btex.offset.y - vis / 0.6 * dt) % 1;
      const om = vis / 0.055; for (const r of rolls) r.rotation.z -= om * dt; hp.rotation.z -= Math.max(vp, vb) / c.v * 1.2 / 0.2 * dt; tp.rotation.z -= vis / 0.16 * dt; mot.rotation.x += (vp / c.v) * 30 * dt;
      cw.position.y = 0.9 - 0.25 * clamp((Fd - FUn) / Math.max(1, c.Fslip), -1, 1) - 0.1 * (vb / c.v);
      hpM.emissiveIntensity = heat * 1.6;
      // унах материал (цацуур) ба асгаралт
      for (let i = 0; i < 14; i++) { const on = feed && vb > 0.2, ph = (performance.now() * 0.0015 + i / 14) % 1; if (!on) _m4.makeScale(0, 0, 0); else { const s = 0.04 + 0.02 * ((i * 7) % 3); _m4.makeScale(s, s, s); _m4.setPosition(0.6 + 0.05 * Math.sin(i), 0.95 - ph * 0.75, 0.08 * Math.cos(i * 2)); } fall.setMatrixAt(i, _m4); } fall.instanceMatrix.needsUpdate = true;
      if (c.fill > 1.0 && vb > 0.3 && Math.random() < dt * 6 * (c.fill - 1) * 10) { const p = SP.find((q) => q.a < 0); if (p) { const x = Math.random() * Lv; Object.assign(p, { a: 0, x: -6.2 + x * Math.cos(dv), y: YB + 0.95 + x * Math.sin(dv) + 0.25, z: 0.4 + (Math.random() < 0.5 ? -1 : 1) * 0.4, vy: 0.5, vz: (Math.random() - 0.5) * 0.8 }); } }
      SP.forEach((p, i) => { if (p.a < 0) { _m4.makeScale(0, 0, 0); } else { p.a += dt; p.vy -= 9.8 * 0.3 * dt; p.y = Math.max(YB + 0.06, p.y + p.vy * dt); p.z += p.vz * dt; if (p.a > 2.5) p.a = -1; _m4.makeScale(0.05, 0.05, 0.05); _m4.setPosition(p.x, p.y, p.z); } spl.setMatrixAt(i, _m4); }); spl.instanceMatrix.needsUpdate = true;
      if (g4(dt)) sclS.set([`${nf(Qn * vb / c.v, 0)} т/ц`]);
      // самосвалын харьцуулалт: урагш буцна
      trT += dt; const n = clamp(Math.ceil(c.Ntr), 0, 10); trs.forEach((t, i) => { if (!t.g.visible) return; const ph = ((trT * 0.06 + i / Math.max(1, n)) % 1), fwd = ph < 0.5, u = fwd ? ph * 2 : 2 - ph * 2; t.g.position.x = -6.6 + u * 13.2; t.g.position.z = -2.75 + (fwd ? -0.14 : 0.14); t.g.rotation.y = fwd ? 0 : Math.PI; t.setLoad(fwd ? 1 : 0, c.m.c); t.roll(u * 200); });
      setL(lblP, `${nf(vb, 2)} м/с · P ${nf(vb > 0.01 ? Fd * vb / 920 : 0, 0)} кВт${slipNow ? " · ГУЛСАЛТ!" : ""}`); setL(lblT, `Ижил ${nf(c.Qb, 0)} т/ц-г тээх самосвал (220 т): ${nf(c.Ntr, 1)}`); setL(lblF, feed ? `Ачилт ${nf(c.Qf, 0)} т/ц (дүүргэлт ${nf(c.fill * 100, 0)} %)` : "Ачилт зогссон");
    },
    read() {
      if (!c) return [];
      return [["Хөндлөн огтлолын дүүргэлт", nf(c.fill * 100, 0), c.fill > 1 ? "% ⚠ асгарна" : "%"], ["Q_des / Q", `${nf(c.Qdes, 0)} / ${nf(c.Qb, 0)}`, "т/ц"], ["q_G / q_B", `${nf(c.qG, 1)} / ${nf(c.qB, 1)}`, "кг/м"],
        ["F_U: үндсэн F_H / нэмэлт / өргөлт / тусгай", `${nf(c.FH / 1000, 1)} / ${nf(c.FN / 1000, 1)} / ${nfs(c.FSt / 1000, 1)} / ${nf(c.FS / 1000, 1)}`, "кН"], ["F_U (C = " + nf(c.C, 2) + ", f = " + nf(c.f, 3) + ")", nfs(c.FU / 1000, 1), "кН"],
        ["Чадал P / суурилуулсан", `${nfs(c.P, 0)} / ${c.Pinst}`, c.P < 0 ? "кВт (сэргээлт)" : "кВт"], ["Хөдөлгүүрийн гүйдэл", `${nf(c.Icur, 0)} А @ ${c.U} В`], ["T1 / T2 (e^μα = " + nf(c.eua, 2) + ")", `${nf(c.T1 / 1000, 1)} / ${nf(c.T2 / 1000, 1)} (${nf(c.T1 / Math.max(c.T2, 1), 2)})`, "кН"],
        ["Гулсалтын нөөц", c.slip ? "ГУЛСАНА" : nf(c.Fslip / Math.max(Math.abs(c.FU), 1), 2), c.slip ? `F_tu ≥ ${nf(c.Ftureq / 1000, 0)} кН` : "×"], ["Унжилт (сүүлд)", Number.isFinite(c.sag) ? nf(c.sag, 2) : "∞", "%"],
        ["Тууз / нөөцийн коэф.", `${c.ptype}${c.cls} · S ${nf(c.SF, 1)}`, `(≥ ${c.S})`], ["Хувийн энерги", nf(c.eSp, 3), "кВт·ц/т·км"], ["Өртөг: конвейер / самосвал", `${nf(c.cCv, 3)} / ${nf(c.cTr, 3)}`, "$/т·км"], ["Туузны хурд", nf(vb, 2), "м/с"]];
    },
    busy: () => run || vb > 0.01,
    snap: () => ({ meas, run, feed }),
    load(s) { if (!s) return; meas = s.meas || []; feed = s.feed !== false; refresh(true); if (s.run && !run) { run = true; X.act("start", { n: "Зогсоох", icon: "pause" }); } },
    dispose() { belt.geometry.dispose(); retB.geometry.dispose(); beltMat.dispose(); retMat.dispose(); hpM.dispose(); btex.dispose(); K.dispose(); },
  };
  return I;
};

/* ======================= dispatch — Тээврийн диспетчерийн систем (FMS) ======================= */
// Замын сүлжээ (13 зангилаа): [код, нэр, x, z (диорама, дм), өндөр (м, мөрөөс)], ирмэг — урт нь max(диорамын зай·150 м, |Δz|/0.09)
const DN = [["S1", "Э1 (хүдэр, баян)", -1.6, 0.5, -240], ["S2", "Э2 (хүдэр, ядуу)", 1.5, -1.0, -200], ["S3", "Э3 (хөрс)", -4.3, -1.0, -80], ["S4", "Э4 (хүдэр, дунд)", 0.1, 1.5, -220],
  ["J1", "Ёроолын уулзвар", -0.3, -0.1, -240], ["J2", "Налуугийн ёроол", 2.5, 0.8, -230], ["J3", "Налуугийн дунд", 4.1, 1.9, -120], ["J4", "Налуугийн орой", 5.5, 2.7, 0], ["CR", "Бутлуур", 6.7, 0.7, 0],
  ["RIM", "Мөрийн зам", 0.2, 3.05, 0], ["J5", "Баруун орой", -5.6, 2.8, 0], ["J6", "Баруун налуу", -4.6, 1.4, -60], ["WD", "Хөрсний овоолго", -7.0, 1.6, 10]];
const DE = [["S1", "J1"], ["S2", "J1"], ["S4", "J1"], ["J1", "J2"], ["S2", "J2"], ["J2", "J3"], ["J3", "J4"], ["J4", "CR"], ["J4", "RIM"], ["RIM", "J5"], ["J5", "WD"], ["S3", "J6"], ["J6", "J5"], ["J6", "J1"]];
const DIX = Object.fromEntries(DN.map((n, i) => [n[0], i])), DEAD = new Set(["J2-J3", "J3-J2", "J3-J4", "J4-J3"]);
const DEDGE = DE.map(([a, b]) => { const A = DN[DIX[a]], B = DN[DIX[b]], dz = B[4] - A[4], L = Math.max(Math.hypot(B[2] - A[2], B[3] - A[3]) * 150, Math.abs(dz) / 0.09); return { a: DIX[a], b: DIX[b], L, dz, key: a + "-" + b }; });
const DADJ = DN.map(() => []); DEDGE.forEach((e, k) => { DADJ[e.a].push([e.b, k, 1]); DADJ[e.b].push([e.a, k, -1]); });
const SHG = { S1: 0.78, S2: 0.36, S3: 0, S4: 0.55 }, DPOL = { fixed: "Тогтмол хуваарилалт", mtwt: "MTWT (самосвалын хүлээлт min)", mswt: "MSWT (экскаваторын сул зогсолт min)", lp: "Зорилтот урсгал (LP)" };
const DST = { toS: ["Хоосон явж буй", "#2563eb"], qS: ["Экскаваторт дараалалд", "#dc2626"], load: ["Ачиж буй", "#16a34a"], toD: ["Ачаатай явж буй", "#f59e0b"], qD: ["Бутлуурт дараалалд", "#b91c1c"], dump: ["Буулгаж буй", "#7c3aed"] };
const FUELH = { toS: 95, qS: 35, load: 40, toD: 165, qD: 35, dump: 40 };
// захын хурд: 220 т самосвалын зүтгэх хүчээр (RR 2.5 %), бороонд ×0.7
function dsEdgeT(e, dir, loaded, rain) {
  const G = dir * e.dz / e.L * 100, m = loaded ? 385e3 : 165e3, TR = G + 2.5; let v = TR > 0 ? Math.min(40, 1716e3 * 0.83 / (m * GR * TR / 100) * 3.6) : loaded ? 30 : 38;
  if (G < -3) v = Math.min(v, loaded ? 25 : 32); return e.L / (v * rain / 3.6);
}
function dsPath(from, to, loaded, rain) {
  const n = DN.length, d = new Array(n).fill(Infinity), pv = new Array(n).fill(-1), dn = new Array(n).fill(false); d[from] = 0;
  for (let it = 0; it < n; it++) { let u = -1; for (let i = 0; i < n; i++) if (!dn[i] && (u < 0 || d[i] < d[u])) u = i; if (u < 0 || d[u] === Infinity) break; dn[u] = true; if (u === to) break;
    for (const [w, k, dir] of DADJ[u]) { const nd = d[u] + dsEdgeT(DEDGE[k], dir, loaded, rain); if (nd < d[w]) { d[w] = nd; pv[w] = u; } } }
  const P = []; for (let u = to; u >= 0; u = pv[u]) P.unshift(u); return { P, T: d[to] };
}
function dsCfg(p) { const nS = +p.nS, sh = ["S1", "S2", "S3", "S4"].slice(0, nS === 2 ? 0 : nS); return { N: +p.N, sh: nS === 2 ? ["S1", "S3"] : sh, R: +p.R, gT: +p.gT, tol: +p.tol, SR: +p.SR, ev: p.ev, comms: !!p.comms, shift: +p.shift * 3600, pol: p.pol, pay: 220, tl: 4 * 32, tsp: 40, cv: 0.15 }; }
function dsSim(cfg, seed) {
  const r = rng(seed), H = heap(), S = { t: 0, ore: 0, waste: 0, gs: 0, hist: [[0, 0]], hrO: new Float64Array(24), hrG: new Float64Array(24), fuel: 0, rain: 1, evOn: false, evDone: false, lpT: 0, crQ: [], crBusy: null, crDown: false, crBusyT: 0, crIdleT: 0, log: [], x: null };
  const SH = cfg.sh.map((k) => ({ k, n: DIX[k], kind: k === "S3" ? "waste" : "ore", g: SHG[k], up: true, busy: null, bEnd: 0, q: [], st: "idle", ts: 0, T: { idle: 0, busy: 0, down: 0 }, last: 0, x: 0 }));
  const J2 = SH.findIndex((s) => s.k === "S2"), svc = cfg.tsp + cfg.tl, dump = (j) => (SH[j].kind === "ore" ? DIX.CR : DIX.WD);
  const cyc = (j) => dsPath(SH[j].n, dump(j), true, 1).T + dsPath(dump(j), SH[j].n, false, 1).T + svc + (SH[j].kind === "ore" ? Math.max(50, cfg.pay / cfg.R * 3600) : 60);
  const TR = Array.from({ length: cfg.N }, (_, i) => ({ i, st: "toS", ts: 0, T: { toS: 0, qS: 0, load: 0, toD: 0, qD: 0, dump: 0 }, path: null, cum: null, t0: 0, t1: 0, dest: 0, home: 0, ore: false, g: 0, force: null, qt: 0, node: DIX.J1, ld: 0 }));
  const setSt = (o, st) => { const dt = S.t - o.ts; o.T[o.st] = (o.T[o.st] || 0) + dt; if (o.i != null) S.fuel += (FUELH[o.st] || 40) * dt / 3600; o.st = st; o.ts = S.t; };
  const shSt = (s) => { const st = !s.up ? "down" : s.busy ? "busy" : "idle"; if (st !== s.st) { s.T[s.st] += S.t - s.ts; s.st = st; s.ts = S.t; if (st === "idle") s.free = S.t; } };
  // LP (дээд түвшин): давтамжит пропорциональ хуваарилалт — хүчин чадал, бутлуур, холимог, хөрс/хүдэр, самосвал-цаг
  function lp() {
    const x = SH.map((s) => (s.up ? cfg.pay * 3600 / svc : 0)), ore = SH.map((s) => s.kind === "ore"), gmin = cfg.gT - cfg.tol, gmax = cfg.gT + cfg.tol, Rcr = S.crDown ? 0 : cfg.R, Tc = SH.map((_, j) => cyc(j)), Nup = cfg.N;
    for (let it = 0; it < 8; it++) {
      let O = 0, Gs = 0; SH.forEach((s, j) => { if (ore[j]) { O += x[j]; Gs += x[j] * s.g; } });
      if (O > 0) { const g = Gs / O;
        if (g > gmax) { let a = 0, b = 0; SH.forEach((s, j) => { if (!ore[j]) return; if (s.g > gmax) b += x[j] * (s.g - gmax); else a += x[j] * (gmax - s.g); }); const k = b > 0 ? clamp(a / b, 0, 1) : 1; SH.forEach((s, j) => { if (ore[j] && s.g > gmax) x[j] *= k; }); }
        else if (g < gmin) { let a = 0, b = 0; SH.forEach((s, j) => { if (!ore[j]) return; if (s.g < gmin) b += x[j] * (gmin - s.g); else a += x[j] * (s.g - gmin); }); const k = b > 0 ? clamp(a / b, 0, 1) : 1; SH.forEach((s, j) => { if (ore[j] && s.g < gmin) x[j] *= k; }); } }
      O = 0; SH.forEach((s, j) => { if (ore[j]) O += x[j]; }); if (O > Rcr) SH.forEach((s, j) => { if (ore[j]) x[j] *= O > 0 ? Rcr / O : 0; });
      O = 0; SH.forEach((s, j) => { if (ore[j]) O += x[j]; }); let Wc = 0; SH.forEach((s, j) => { if (!ore[j]) Wc += s.up ? cfg.pay * 3600 / svc : 0; });
      if (O > 0) { const Wn = cfg.SR * O; if (Wn > Wc) { SH.forEach((s, j) => { if (ore[j]) x[j] *= Wc / Wn; }); O *= Wc / Wn; } SH.forEach((s, j) => { if (!ore[j]) x[j] = Wc > 0 ? (s.up ? cfg.SR * O * (cfg.pay * 3600 / svc) / Wc : 0) : 0; }); }
      const need = SH.reduce((a, s, j) => a + x[j] * Tc[j] / (cfg.pay * 3600), 0); if (need > Nup) for (let j = 0; j < x.length; j++) x[j] *= Nup / need;
    }
    SH.forEach((s, j) => { s.x = x[j]; s.last = Math.max(s.last, S.t - 600); }); S.x = x.slice(); S.lpT = S.t;
  }
  function go(tr, from, to, loaded, st) { const { P } = dsPath(from, to, loaded, S.rain), cum = [0]; for (let k = 1; k < P.length; k++) { const e = DADJ[P[k - 1]].find((q) => q[0] === P[k]); cum.push(cum[k - 1] + dsEdgeT(DEDGE[e[1]], e[2], loaded, S.rain) * lnr(r, 1, cfg.cv)); } tr.path = P; tr.cum = cum; tr.t0 = S.t; tr.t1 = S.t + cum[cum.length - 1]; setSt(tr, st); H.push(tr.t1 + (cfg.comms && st === "toD" ? 30 : 0), { k: st === "toS" ? "arrS" : "arrD", tr }); }
  function readyAt(j, tArr) {
    const s = SH[j]; let R = Math.max(S.t, s.busy ? s.bEnd : S.t); R += s.q.length * svc;
    const en = TR.filter((o) => o.st === "toS" && o.dest === j && o.t1 < tArr && !(cfg.comms && inDead(o))).map((o) => o.t1).sort((a, b) => a - b);
    for (const a of en) R = Math.max(R, a) + svc; return R;
  }
  function inDead(o) { if (!o.path) return false; const f = S.t - o.t0; for (let k = 1; k < o.cum.length; k++) if (f <= o.cum[k]) return DEAD.has(DN[o.path[k - 1]][0] + "-" + DN[o.path[k]][0]); return false; }
  function decide(tr, node) {
    let j = -1; const pol = cfg.pol;
    if (tr.force != null && SH[tr.force]) { j = tr.force; tr.force = null; S.log.push(`${hh(S.t)} гар: №${tr.i + 1} → ${SH[j].k}`); }
    else if (pol === "fixed") j = tr.home;
    else {
      let best = Infinity; SH.forEach((s, k) => {
        if (!s.up || (pol === "lp" && !(s.x > 1))) return; const a = S.t + dsPath(node, s.n, false, S.rain).T, R = readyAt(k, a);
        let sc; if (pol === "mtwt") { let w = Math.max(0, R - a); if (s.kind === "ore") { const svcCr = Math.max(50, cfg.pay / cfg.R * 3600), nO = TR.filter((o) => o.ore && o.st === "toD").length, crR = S.t + (S.crQ.length + (S.crBusy ? 1 : 0) + nO) * svcCr + (S.crDown ? 1800 : 0), arr = Math.max(a, R) + svc + dsPath(s.n, DIX.CR, true, S.rain).T; w += Math.max(0, crR - arr); } sc = w + 0.01 * (a - S.t); } else if (pol === "mswt") sc = (R > S.t + 1 ? R : (s.free ?? 0)) + 0.05 * (a - S.t); else sc = Math.max(s.last + cfg.pay / s.x * 3600, a, R) + 0.25 * (a - S.t);
        if (sc < best) { best = sc; j = k; } });
      if (j < 0) j = tr.home; if (pol === "lp" && SH[j].x > 1) SH[j].last = Math.max(SH[j].last + cfg.pay / SH[j].x * 3600, S.t - 300);
    }
    tr.dest = j; go(tr, node, SH[j].n, false, "toS");
  }
  function serve(j) { const s = SH[j]; if (!s.up || s.busy || !s.q.length) return; const tr = s.q.shift(); s.busy = tr; const d = cfg.tsp + lnr(r, cfg.tl, cfg.cv * 0.5); s.bEnd = S.t + d; setSt(tr, "load"); shSt(s); H.push(s.bEnd, { k: "ldEnd", tr, j }); }
  function serveCr() { if (S.crDown || S.crBusy || !S.crQ.length) return; const tr = S.crQ.shift(); S.crBusy = tr; setSt(tr, "dump"); H.push(S.t + Math.max(50, cfg.pay / cfg.R * 3600) * lnr(r, 1, 0.08), { k: "duEnd", tr }); }
  const hh = (t) => `${String(Math.floor(t / 3600)).padStart(2, "0")}:${String(Math.floor((t % 3600) / 60)).padStart(2, "0")}`;
  function trigger() {
    if (S.evOn || S.evDone || cfg.ev === "none") return false; S.evOn = true;
    if (cfg.ev === "sh2") { const s = SH[J2]; if (s) { s.up = false; if (s.busy) { setSt(s.busy, "qS"); s.q.unshift(s.busy); s.busy = null; } shSt(s); S.log.push(`${hh(S.t)} Э2 эвдэрлээ (1.5 ц)`); H.push(S.t + 5400, { k: "evEnd" }); if (cfg.pol !== "fixed") { const q = s.q.splice(0); q.forEach((tr) => decide(tr, s.n)); } } }
    else if (cfg.ev === "cr") { S.crDown = true; S.log.push(`${hh(S.t)} Бутлуур зогслоо (30 мин)`); H.push(S.t + 1800, { k: "evEnd" }); }
    else if (cfg.ev === "rain") { S.rain = 0.7; S.log.push(`${hh(S.t)} Бороо — хурд −30 %`); }
    if (cfg.pol === "lp") lp(); return true;
  }
  // эхлэл: LP-ээр төлөвлөсөн тогтмол хуваарилалт
  lp(); const need = SH.map((s, j) => s.x * cyc(j) / (cfg.pay * 3600)), tot = need.reduce((a, b) => a + b, 0) || 1, alloc = need.map((n) => Math.floor(n / tot * cfg.N)); let rem = cfg.N - alloc.reduce((a, b) => a + b, 0);
  need.map((n, j) => [n / tot * cfg.N - alloc[j], j]).sort((a, b) => b[0] - a[0]).forEach(([, j]) => { if (rem > 0) { alloc[j]++; rem--; } });
  let ti = 0; alloc.forEach((n, j) => { for (let k = 0; k < n; k++) TR[ti++].home = j; });
  TR.forEach((tr, i) => { tr.ts = 0; S.t = i * 25; decide(tr, DIX.J1); }); S.t = 0; TR.forEach((tr) => (tr.ts = 0));
  H.push(600, { k: "lp" }); H.push(360, { k: "smp" }); const evAt = { sh2: 7200, cr: 10800, rain: 7200 }[cfg.ev]; if (evAt) H.push(evAt, { k: "ev" });
  function ev(e) {
    const tr = e.tr;
    if (e.k === "arrS") { const s = SH[tr.dest]; tr.node = s.n; if (!s.up && cfg.pol !== "fixed") { decide(tr, s.n); return; } setSt(tr, "qS"); tr.qt = S.t; s.q.push(tr); serve(tr.dest); }
    else if (e.k === "ldEnd") { const s = SH[e.j]; if (s.busy !== tr) return; s.busy = null; shSt(s); tr.ore = s.kind === "ore"; tr.gc = s.g; tr.g = s.g * (1 + 0.06 * gss(r)); go(tr, s.n, dump(e.j), true, "toD"); serve(e.j); }
    else if (e.k === "arrD") { tr.node = tr.ore ? DIX.CR : DIX.WD; if (tr.ore) { setSt(tr, "qD"); S.crQ.push(tr); serveCr(); } else { setSt(tr, "dump"); H.push(S.t + 60 * lnr(r, 1, 0.1), { k: "duEnd", tr }); } }
    else if (e.k === "duEnd") { if (S.crBusy === tr) S.crBusy = null; if (tr.ore) { S.ore += cfg.pay; S.gs += cfg.pay * tr.g; const h = Math.min(23, Math.floor(S.t / 3600)); S.hrO[h] += cfg.pay; S.hrG[h] += cfg.pay * tr.g; } else S.waste += cfg.pay; tr.ore = false; decide(tr, tr.node); serveCr(); }
    else if (e.k === "lp") { if (cfg.pol === "lp") lp(); H.push(S.t + 600, { k: "lp" }); }
    else if (e.k === "smp") { S.hist.push([+(S.t / 3600).toFixed(2), +((S.ore + S.waste) / 1000).toFixed(2)]); H.push(S.t + 360, { k: "smp" }); }
    else if (e.k === "ev") trigger();
    else if (e.k === "evEnd") { S.evOn = false; S.evDone = true; if (cfg.ev === "sh2" && SH[J2]) { SH[J2].up = true; shSt(SH[J2]); serve(J2); S.log.push(`${hh(S.t)} Э2 засварлагдлаа`); } if (cfg.ev === "cr") { S.crDown = false; serveCr(); S.log.push(`${hh(S.t)} Бутлуур ажиллав`); } if (cfg.pol === "lp") lp(); }
    if (S.log.length > 8) S.log.shift();
  }
  return { S, SH, TR, cfg, trigger, hh,
    run(tEnd) { while (H.size && H.peek().t <= tEnd) { const e = H.pop(); S.t = e.t; ev(e.e); } S.t = tEnd; },
    override(i, j) { const tr = TR[i]; if (!tr || !SH[j]) return false; tr.force = j; if (tr.st === "qS") { const s = SH[tr.dest]; const k = s.q.indexOf(tr); if (k >= 0) { s.q.splice(k, 1); decide(tr, s.n); } } return true; },
    res() {
      const t = Math.max(1, S.t); TR.forEach((o) => setSt(o, o.st)); SH.forEach((s) => { s.T[s.st] += S.t - s.ts; s.ts = S.t; });
      const TT = { toS: 0, qS: 0, load: 0, toD: 0, qD: 0, dump: 0 }; TR.forEach((o) => { for (const k in TT) TT[k] += o.T[k] || 0; }); const tot = Object.values(TT).reduce((a, b) => a + b, 0) || 1;
      let hIn = 0, hN = 0; for (let h = 0; h < Math.min(24, Math.floor(t / 3600)); h++) if (S.hrO[h] > 0) { hN++; const g = S.hrG[h] / S.hrO[h]; if (Math.abs(g - cfg.gT) <= cfg.tol) hIn++; }
      const shU = SH.map((s) => { const up = s.T.idle + s.T.busy; return { k: s.k, util: up > 0 ? 100 * s.T.busy / up : 0, idle: up > 0 ? 100 * s.T.idle / up : 0, down: 100 * s.T.down / t }; });
      return { crU: 100 * (S.ore / cfg.pay) * Math.max(50, cfg.pay / cfg.R * 3600) / t, ton: S.ore + S.waste, ore: S.ore, waste: S.waste, g: S.ore ? S.gs / S.ore : 0, comp: hN ? 100 * hIn / hN : 0, q: 100 * (TT.qS + TT.qD) / tot, idle: shU.reduce((a, b) => a + b.idle, 0) / shU.length, lpt: S.fuel / Math.max(1, S.ore + S.waste), SRa: S.ore ? S.waste / S.ore : 0, TT, tot, shU, tph: (S.ore + S.waste) / (t / 3600) };
    } };
}

MI.dispatch = (X) => {
  const K = kit(), YB = basePlate(X, 15.2, 6.8, 0.22, "#5a4632"), HR = 1.7;
  let sim = null, run = false, spd = 240, cv = "cum", saved = {}, lastRes = null, sel = 0, seed = 11;
  const rnf = (x, z) => Math.sqrt(((x + 0.8) / 5.6) ** 2 + ((z - 0.1) / 2.9) ** 2);
  const hf = (x, z) => { const u = rnf(x, z), h0 = HR * smo((u - 0.25) / 0.78), t = h0 / 0.34, f = Math.floor(t); return Math.min(HR, 0.34 * (f + smo((t - f - 0.45) / 0.55))); };
  const terr = terrainM(X, 15.2, 6.8, 96, 44); X.add(terr.mesh, 0, YB + 0.002, 0); terr.set(hf, (x, z, y) => (y >= HR - 0.02 ? "#8c7b67" : mix("#6f6253", "#9a8a72", y / HR))); X.tag(terr.mesh, "Ил уурхайн мөрүүд (шаталсан хана)");
  const nodeY = (i) => YB + hf(DN[i][2], DN[i][3]) + 0.02;
  // зам: ирмэг бүрийг газрын гадаргуугаар дагуулсан тууз
  const roads = new T.Group(); X.add(roads); const roadMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  DEDGE.forEach((e) => { const A = DN[e.a], B = DN[e.b], P = []; for (let k = 0; k <= 14; k++) { const x = lerp(A[2], B[2], k / 14), z = lerp(A[3], B[3], k / 14); P.push([x, YB + hf(x, z) + 0.01, z]); } const m = new T.Mesh(ribbonGeo(X, P, 0.22, P.map(() => (DEAD.has(e.key) ? "#57534e" : "#5f574e")), 0.008), roadMat); roads.add(m); });
  X.tag(roads, "Тээврийн замын сүлжээ (13 зангилаа) — хамгийн богино хугацааны замыг Дейкстрагаар");
  const shv = ["S1", "S2", "S3", "S4"].map((k, j) => { const s = shovelM(X, K, { c: k === "S3" ? "#a3a3a3" : "#e8a317" }); s.g.scale.setScalar(0.04); const i = DIX[k]; X.add(s.g, DN[i][2] - 0.25, nodeY(i) - 0.02, DN[i][3] - 0.25, 0.6 + j); X.tag(s.g, `${DN[i][1]} — Cu ${SHG[k]} %`);
    const b = beacon(X, K, 0.08); b.position.set(DN[i][2] - 0.25, nodeY(i) + 0.75, DN[i][3] - 0.25); X.g.add(b); const pile = new T.Mesh(K.cone, X.mat(k === "S3" ? "#a8a29e" : mix("#7b6a5d", "#b45309", SHG[k]), { r: 0.95, flat: true })); pile.scale.set(0.38, 0.22, 0.3); X.add(pile, DN[i][2] - 0.6, nodeY(i) - 0.02, DN[i][3] - 0.55); return { s, b, pile }; });
  const cr = crusherM(X, K); cr.g.scale.setScalar(0.06); X.add(cr.g, DN[DIX.CR][2] + 0.4, nodeY(DIX.CR) - 0.02, DN[DIX.CR][3] - 0.2, Math.PI); X.tag(cr.g, "Анхдагч бутлуур (хүдэр)");
  const wd = new T.Mesh(K.cone, X.mat("#a8a29e", { r: 1, flat: true })); wd.scale.set(0.9, 0.45, 0.7); X.add(wd, DN[DIX.WD][2] - 0.3, nodeY(DIX.WD) - 0.02, DN[DIX.WD][3] + 0.2); X.tag(wd, "Хөрсний овоолго");
  const ant = Cy(K, X.mat("#e5e7eb", { m: 0.5 }), 0.03, 1.4, 6.9, YB + HR, -2.9); X.g.add(ant); X.tag(ant, "LTE/mesh сүлжээний цамхаг");
  const dead = new T.Mesh(K.sph, basic(X, { c: "#ef4444", op: 0.12 })); dead.scale.set(1.6, 0.6, 1.2); X.add(dead, 4.1, nodeY(DIX.J3), 1.9); dead.visible = false; X.tag(dead, "Холбооны тасалдлын бүс (налуу зам)");
  const desk = board(X, 2.4, 1.3, { y: 0.25, px: 768, bg: "#0b1220" }); X.add(desk.g, 5.4, YB + HR, -2.6, -0.25); X.tag(desk.g, "Диспетчерийн төвийн KPI самбар");
  // самосвал (энгийн дүрс): их бие статусын өнгөтэй
  const mT = X.mat("#1f2937", { r: 0.6 }), trs = Array.from({ length: 30 }, (_, i) => { const g = new T.Group(), body = Bx(K, X.mat("#2563eb", { r: 0.5 }), 0.3, 0.1, 0.17, 0, 0.09, 0, g); Bx(K, X.mat("#e5e7eb", { r: 0.4 }), 0.07, 0.08, 0.15, 0.14, 0.17, 0, g); Bx(K, mT, 0.26, 0.05, 0.19, 0, 0.03, 0, g); const ld = Bx(K, X.mat("#7b6a5d", { r: 1, flat: true }), 0.18, 0.06, 0.13, -0.04, 0.16, 0, g); g.visible = false; X.add(g); X.tag(g, `Самосвал №${i + 1} (дарж сонгоно)`, () => { sel = i; X.note(`Сонгосон: самосвал №${i + 1}`); }); return { g, body, ld }; });
  const lineG = new T.BufferGeometry(), linePos = new Float32Array(30 * 6); lineG.setAttribute("position", new T.BufferAttribute(linePos, 3)); const lines = new T.LineSegments(lineG, new T.LineBasicMaterial({ color: X.col("#38bdf8"), transparent: true, opacity: 0.55 })); lines.frustumCulled = false; X.add(lines);
  const selRing = new T.Mesh(K.tor, basic(X, { c: "#facc15" })); selRing.scale.set(0.24, 0.24, 0.24); X.add(selRing);
  const lblS = ["S1", "S2", "S3", "S4"].map((k) => X.label("", [DN[DIX[k]][2], nodeY(DIX[k]) + 1.0, DN[DIX[k]][3]])), lblC = X.label("", [DN[DIX.CR][2], nodeY(DIX.CR) + 1.3, DN[DIX.CR][3]]), lblW = X.label("", [DN[DIX.WD][2], nodeY(DIX.WD) + 0.9, DN[DIX.WD][3]]);
  const ov = X.overlay({ title: "FMS — газрын зураг, KPI", w: 300, h: 210 });
  const g3 = gate(3);
  function newSim() { sim = dsSim(dsCfg(X.p), seed); lastRes = null; trs.forEach((t, i) => (t.g.visible = i < sim.cfg.N)); shv.forEach((o, j) => { o.s.g.visible = o.b.visible = o.pile.visible = !!sim.SH.find((s) => s.k === ["S1", "S2", "S3", "S4"][j]); }); dead.visible = sim.cfg.comms; }
  function setChart() {
    if (cv === "cum") { X.bars(null); X.chartCfg({ x: "Хугацаа, ц", y: "Хуримтлагдсан, мянган т", type: "line", xr: [0, +X.p.shift], yr: null, series: Object.keys(DPOL).map((k, i) => ({ n: DPOL[k], c: ["#94a3b8", "#2563eb", "#f59e0b", "#16a34a"][i] })), lines: [] }); Object.keys(DPOL).forEach((k, i) => X.plotSet(i, saved[k]?.hist || (sim && sim.cfg.pol === k ? sim.S.hist : []))); }
    else { const r2 = lastRes || (sim && sim.S.t > 600 ? sim.res() : null); X.chartCfg({ x: "", y: "Хувь, %", type: "line", series: [{ n: "" }], lines: [] }); if (!r2) { X.bars([["—", 0]]); return; } const tt = r2.TT, tot = r2.tot;
      X.bars([["Ачилт", 100 * tt.load / tot, "#16a34a"], ["Тээвэр", 100 * tt.toD / tot, "#f59e0b"], ["Дараалал", 100 * (tt.qS + tt.qD) / tot, "#dc2626"], ["Буулгалт", 100 * tt.dump / tot, "#7c3aed"], ["Буцалт", 100 * tt.toS / tot, "#2563eb"], ...r2.shU.map((u) => [u.k + " ашигл.", u.util, "#0891b2"])]); }
  }
  function report(r2, pol) { X.row([DPOL[pol].split(" (")[0], Math.round(r2.ton), +r2.q.toFixed(1), +r2.idle.toFixed(1), +r2.g.toFixed(3), +r2.comp.toFixed(0), +r2.lpt.toFixed(3)]); }
  function finish() { lastRes = sim.res(); saved[sim.cfg.pol] = { hist: sim.S.hist.slice(), res: lastRes }; report(lastRes, sim.cfg.pol); setChart(); X.step(1); if (sim.cfg.ev !== "none") X.step(4); }
  function compareAll() {
    const out = []; for (const k of Object.keys(DPOL)) { const s = dsSim(Object.assign(dsCfg(X.p), { pol: k }), seed); s.run(s.cfg.shift); const r2 = s.res(); saved[k] = { hist: s.S.hist.slice(), res: r2 }; out.push([k, r2]); report(r2, k); }
    cv = "cum"; X.setParam("cv", "cum"); setChart(); X.step(2); X.step(5); const b = out.reduce((a, q) => (q[1].ton > a[1].ton ? q : a)), f = out.find((q) => q[0] === "fixed")[1], lpR = out.find((q) => q[0] === "lp")[1], mt = out.find((q) => q[0] === "mtwt")[1];
    X.result(`Ижил санамсаргүй урсгал, ${X.p.N} самосвал, ${X.p.shift} ц: хамгийн их тонн — <b>${DPOL[b[0]]}</b> (${thou(b[1].ton)} т, тогтмолоос ${nfs(100 * (b[1].ton / Math.max(1, f.ton) - 1), 1)} %). Тогтмол: хөрс/хүдэр ${nf(f.SRa, 2)}, холимог ${nf(f.g, 3)} % Cu. ` +
      `MTWT: холимог ${nf(mt.g, 3)} % Cu (нийцэл ${nf(mt.comp, 0)} %), хөрс/хүдэр ${nf(mt.SRa, 2)} (зорилт ${X.p.SR}); LP: ${nf(lpR.g, 3)} % Cu (нийцэл ${nf(lpR.comp, 0)} %), хөрс/хүдэр ${nf(lpR.SRa, 2)}. ` +
      `Бутлуурын ашиглалт ${nf(b[1].crU, 0)} %${b[1].crU > 88 ? " — систем бутлуураар хязгаарлагдаж байгаа тул аль ч дүрэм тонныг төдийлөн нэмэхгүй, харин дарааллыг хаана үүсгэхийг л өөрчилнө" : ""}. Диспетчер самосвал нэмдэггүй — хүлээлтийг арилгадаг (тогтмол ${nf(f.q, 1)} %, MTWT ${nf(mt.q, 1)} %, LP ${nf(lpR.q, 1)} %); тонныг дээд зэргээр нэмэгдүүлэх дүрэм холимгийг эвдэж болох тул үйлдвэрлэлийн зорилтыг <b>хязгаарлалт</b> болгож тавих ёстой.`);
  }
  function drawOv(r2) {
    const c = ov.ctx, W = ov.W, H = ov.H; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    const sx = (x) => 10 + (x + 7.6) / 15.2 * (W - 20), sz = (z) => 10 + (z + 3.4) / 6.8 * 120;
    c.strokeStyle = "#475569"; c.lineWidth = 3; DEDGE.forEach((e) => { c.strokeStyle = DEAD.has(e.key) && sim.cfg.comms ? "#7f1d1d" : "#475569"; c.beginPath(); c.moveTo(sx(DN[e.a][2]), sz(DN[e.a][3])); c.lineTo(sx(DN[e.b][2]), sz(DN[e.b][3])); c.stroke(); });
    sim.SH.forEach((s) => { c.fillStyle = !s.up ? "#6b7280" : s.kind === "ore" ? "#f97316" : "#a8a29e"; c.fillRect(sx(DN[s.n][2]) - 5, sz(DN[s.n][3]) - 5, 10, 10); c.fillStyle = "#e2e8f0"; c.font = "700 9px system-ui"; c.fillText(s.k, sx(DN[s.n][2]) + 6, sz(DN[s.n][3]) - 4); });
    c.fillStyle = sim.S.crDown ? "#dc2626" : "#22c55e"; c.fillRect(sx(DN[DIX.CR][2]) - 6, sz(DN[DIX.CR][3]) - 6, 12, 12);
    trs.forEach((t, i) => { if (!t.g.visible) return; c.fillStyle = t.hex || "#2563eb"; c.beginPath(); c.arc(sx(t.g.position.x), sz(t.g.position.z), i === sel ? 4.5 : 3, 0, TAU); c.fill(); });
    c.fillStyle = "#e2e8f0"; c.font = "700 11px system-ui"; const S2 = sim.S, tph = S2.t > 0 ? (S2.ore + S2.waste) / (S2.t / 3600) : 0;
    [`${DPOL[sim.cfg.pol].split(" (")[0]} · ${sim.hh(S2.t)}`, `Хүдэр ${thou(S2.ore)} т · хөрс ${thou(S2.waste)} т · ${nf(tph, 0)} т/ц`, `Холимог ${nf(S2.ore ? S2.gs / S2.ore : 0, 3)} % Cu (зорилт ${X.p.gT} ± ${X.p.tol})`, r2 ? `Дараалал ${nf(r2.q, 1)} % · сул ${nf(r2.idle, 1)} % · ${nf(r2.lpt, 2)} л/т` : "", S2.log[S2.log.length - 1] || ""].forEach((s, k) => c.fillText(s, 10, 146 + k * 13));
  }
  const I = {
    title: "Уурхайн автоматжуулалт: тээврийн диспетчерийн систем — автосамосвалын бодит хугацааны хуваарилалт, GPS хяналт, KPI",
    goal: "Хэд хэдэн экскаватор, бутлуур, овоолготой уурхайд автосамосвалуудыг <b>тогтмол хуваарилалт</b> ба <b>динамик диспетчерийн дүрмүүд</b> (самосвалын хүлээлтийг багасгах, экскаваторын сул зогсолтыг багасгах, зорилтот урсгалд тулгуурласан)-ээр оноож ээлжийн бүтээмж, дараалал, ашиглалтын коэффициентийг харьцуулах; бутлуурт өгөх <b>хүдрийн агуулгын холимог</b>-ийг зорилтот хязгаарт барих; эвдрэл, зогсолтод дахин хуваарилах шийдвэр гаргах.",
    kit: ["Диспетчерийн төв (FMS сервер, газрын зураг бүхий дэлгэц)", "Самосвал, экскаватор дээрх GNSS терминал, ачааны жингийн мэдрэгч", "Утасгүй сүлжээ (LTE/mesh)", "Бутлуурын түвшин мэдрэгч", "KPI самбар"],
    theory: "<p><b>Тогтмол хуваарилалт:</b> N<sub>i</sub> = T<sub>cycle,i</sub>/(t<sub>load,i</sub> + t<sub>spot</sub>) — ээлжийн эхэнд самосвалыг экскаваторт бэхэлнэ.</p>" +
      "<p><b>Динамик дүрэм</b> (буулгасан бүрт шийдвэр): (a) <b>MTWT</b> — хүлээлт хамгийн бага экскаватор: W<sub>j</sub> = max(0, ready<sub>j</sub> − arrival); (b) <b>MSWT</b> — экскаваторын сул зогсолт хамгийн бага; (c) <b>зорилтот урсгал</b> (LP дээд шат): Σ x<sub>ij</sub>·payload-ийг хамгийн их болгох, хязгаарлалт — экскаваторын чадал, бутлуурын тэжээл, холимог g<sub>min</sub> ≤ Σ(g<sub>i</sub>·x<sub>i</sub>)/Σx<sub>i</sub> ≤ g<sub>max</sub>, хөрс хуулалтын зорилт; доод шат самосвалыг зорилтоосоо хамгийн их хоцорсон чиглэлд ононо.</p>" +
      "<p><b>Хамгийн богино зам</b> (Дейкстра) — хэсэг бүрийн хугацаа налуу, ачаалал, цаг агаараас. <b>KPI:</b> тонн/ээлж, т·км, дарааллын хувь, экскаваторын сул зогсолт %, ашиглалт = ажилласан/бэлэн, бэлэн байдал = (төлөвлөсөн − зогсолт)/төлөвлөсөн, OEE; холимгийн нийцэл %, л/т.</p>" +
      "<p><b>Дараалал:</b> хаалттай (хязгаарлагдмал эх үүсвэртэй) дараалал; бөөгнөрөл. GPS хоцрогдол, байрлалын алдаа → ирэлтийг буруу илрүүлэх; холбооны тасалдлын бүс.</p>",
    safety: "Диспетчерийн заавар нь аюулгүй ажиллагааны дүрмийг орлохгүй; хурдны хязгаар, зайн дүрэм, уулзварын давуу эрх; эвдрэлтэй техникийг замаас гаргах; ядаргааны хяналт.",
    steps: ["Уурхайн замын сүлжээ, ачих/буулгах цэг, зорилтуудыг судална", "Тогтмол хуваарилалтаар нэг ээлж ажиллуулж суурь үзүүлэлтийг бүртгэнэ", "Динамик дүрмүүдийг ээлжлэн сонгож харьцуулна", "Агуулгын холимгийн зорилтыг тавьж хангалтыг шалгана", "Экскаватор/бутлуурын зогсолт оруулж дахин хуваарилалтыг ажиглана", "KPI-ийн тайлан гаргаж дүгнэнэ"],
    params: [
      { k: "pol", n: "Диспетчерийн дүрэм", opts: Object.entries(DPOL), v: "fixed" },
      { k: "N", n: "Самосвалын тоо", u: "", min: 6, max: 30, step: 1, v: 14 },
      { k: "nS", n: "Экскаватор", opts: [["2", "2 (хүдэр + хөрс)"], ["3", "3 (2 хүдэр + 1 хөрс)"], ["4", "4 (3 хүдэр + 1 хөрс)"]], v: "3" },
      { k: "R", n: "Бутлуурын хүчин чадал", u: "т/ц", min: 1500, max: 6000, step: 100, v: 3500 },
      { k: "gT", n: "Холимгийн зорилт Cu", u: "%", min: 0.45, max: 0.65, step: 0.01, v: 0.55 },
      { k: "tol", n: "Зөвшөөрөх хазайлт ±", u: "% Cu", min: 0.02, max: 0.1, step: 0.01, v: 0.05 },
      { k: "SR", n: "Хөрс хуулалтын зорилт", u: "т/т", min: 0.5, max: 3, step: 0.1, v: 1.5 },
      { k: "ev", n: "Үйл явдал", opts: [["none", "Байхгүй"], ["sh2", "Э2 эвдрэл (2 ц-т, 1.5 ц)"], ["cr", "Бутлуурын зогсолт (3 ц-т, 30 мин)"], ["rain", "Бороо (2 ц-өөс, хурд −30 %)"]], v: "none" },
      { k: "comms", n: "Холбооны тасалдлын бүс (налуу)", bool: true, v: false },
      { k: "shift", n: "Ээлжийн урт", u: "ц", min: 8, max: 12, step: 1, v: 12 },
      { k: "ovr", n: "Гар хуваарилалт → экскаватор", opts: [["0", "Э1"], ["1", "Э2"], ["2", "Э3"], ["3", "Э4"]], v: "0" },
      { k: "spd", n: "Хурдасгал", opts: [["60", "×60"], ["240", "×240"], ["900", "×900"]], v: "240" },
      { k: "cv", n: "График", opts: [["cum", "Хуримтлагдсан тонн (дүрмээр)"], ["bars", "Самосвалын цаг, ашиглалт"]], v: "cum" },
    ],
    actions: [{ k: "run", n: "Ээлж ажиллуулах", pri: true, icon: "play" }, { k: "pol", n: "Дүрэм солих", icon: "swap" }, { k: "ev", n: "Үйл явдал оруулах", icon: "bolt" }, { k: "ovr", n: "Гар хуваарилалт (сонгосон)", icon: "hand" }, { k: "rep", n: "Тайлан (4 дүрэм)", icon: "chart" }],
    chart: { x: "Хугацаа, ц", y: "Хуримтлагдсан, мянган т", type: "line", series: Object.values(DPOL).map((n) => ({ n })) },
    cols: ["Дүрэм", "Тонн/ээлж", "Хүлээлт, %", "Экскаваторын сул зогсолт, %", "Холимог, % Cu", "Нийцэл, %", "л/т"],
    view: { pos: [0.2, 12.5, 13], target: [0, 0.6, 0.2] },
    reset() { run = false; saved = {}; seed = 11; spd = +X.p.spd || 240; cv = X.p.cv || "cum"; sel = 0; newSim(); X.act("run", { n: "Ээлж ажиллуулах", icon: "play" }); setChart(); X.result(null); X.clearRows(); ov.show(true); },
    onParam(k, v) {
      if (k === "spd") { spd = +v; return; } if (k === "cv") { cv = v; setChart(); return; } if (k === "ovr") return;
      if (k !== "pol") saved = {}; run = false; X.act("run", { n: "Ээлж ажиллуулах", icon: "play" }); newSim(); setChart(); if (k === "gT" || k === "tol") X.step(3);
    },
    onAction(k) {
      if (k === "run") { if (sim.S.t >= sim.cfg.shift) newSim(); run = !run; X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", icon: run ? "pause" : "play" }); if (run && cv !== "cum") { cv = "cum"; X.setParam("cv", "cum"); setChart(); } }
      else if (k === "pol") { const ks = Object.keys(DPOL), nx = ks[(ks.indexOf(X.p.pol) + 1) % ks.length]; X.setParam("pol", nx); I.onParam("pol", nx); X.note(`Дүрэм: ${DPOL[nx]}`); }
      else if (k === "ev") { if (X.p.ev === "none") { X.note("Эхлээд «Үйл явдал» параметрээс төрлийг сонго", true); return; } if (sim.trigger()) X.note("Үйл явдал одоо эхэллээ — дахин хуваарилалтыг ажигла"); else X.note("Энэ ээлжинд үйл явдал аль хэдийн болсон", true); X.step(4); }
      else if (k === "ovr") { const j = +X.p.ovr; if (!sim.SH[j]) { X.note("Тийм экскаватор энэ тохиргоонд алга", true); return; } sim.override(sel, j); X.note(`Самосвал №${sel + 1} → ${sim.SH[j].k} (дараагийн шийдвэрт)`); }
      else if (k === "rep") compareAll();
    },
    tick(dt) {
      if (!sim) return; const S = sim.S;
      if (run) { const t1 = Math.min(sim.cfg.shift, S.t + dt * spd); sim.run(t1); if (t1 >= sim.cfg.shift) { run = false; X.act("run", { n: "Шинэ ээлж", icon: "reset" }); finish(); X.note(`Ээлж дууслаа: ${thou(lastRes.ton)} т`); } else if (cv === "cum" && (I._g = (I._g || 0) + dt) > 0.5) { I._g = 0; X.plotSet(Object.keys(DPOL).indexOf(sim.cfg.pol), S.hist); } }
      const t = S.t; let li = 0; const qn = {};
      sim.TR.forEach((tr, i) => {
        const v = trs[i]; let x, z, y, h = 0;
        if (tr.st === "toS" || tr.st === "toD") { const f = t - tr.t0, C = tr.cum; let k = 1; while (k < C.length - 1 && f > C[k]) k++; const a = DN[tr.path[k - 1]], b = DN[tr.path[k]] || a, u = clamp((f - C[k - 1]) / ((C[k] - C[k - 1]) || 1), 0, 1); x = lerp(a[2], b[2], u); z = lerp(a[3], b[3], u); h = Math.atan2(-(b[3] - a[3]), b[2] - a[2]); const off = tr.st === "toD" ? 0.06 : -0.06; x += Math.sin(h) * off; z += Math.cos(h) * off; }
        else { const node = tr.st === "qS" || tr.st === "load" ? sim.SH[tr.dest].n : tr.node, key = node + tr.st; const n = (qn[key] = (qn[key] || 0) + 1) - 1, a = DN[node]; x = a[2] + (tr.st === "load" ? 0.15 : 0.35 + n * 0.32); z = a[3] + (tr.st === "dump" ? 0.25 : 0.12); h = 0.3; }
        y = YB + hf(x, z) + 0.01; v.g.position.set(x, y, z); v.g.rotation.y = h; const st = DST[tr.st]; if (st && v.hex !== st[1]) { v.hex = st[1]; v.body.material = X.mat(st[1], { r: 0.5 }); } v.ld.visible = tr.st === "toD" || tr.st === "qD" || (tr.st === "dump" && t - tr.ts < 20); const lc = tr.ore ? mix("#7b6a5d", "#b45309", tr.gc || 0) : "#a8a29e"; if (v.lc !== lc) { v.lc = lc; v.ld.material = X.mat(lc, { r: 1, flat: true }); }
        if (tr.st === "toS" || tr.st === "toD") { const dn = tr.st === "toS" ? DN[sim.SH[tr.dest].n] : DN[tr.ore ? DIX.CR : DIX.WD]; linePos.set([x, y + 0.15, z, dn[2], YB + hf(dn[2], dn[3]) + 0.15, dn[3]], li * 6); li++; }
        if (i === sel) selRing.position.set(x, y + 0.05, z);
      });
      for (let k = li; k < 30; k++) linePos.fill(0, k * 6, k * 6 + 6); lineG.attributes.position.needsUpdate = true; lineG.setDrawRange(0, li * 2);
      sim.SH.forEach((s) => { const j = ["S1", "S2", "S3", "S4"].indexOf(s.k), o = shv[j]; o.b.userData.set(!s.up ? "#6b7280" : s.busy ? "#16a34a" : "#f59e0b"); if (s.busy) { const tr = s.busy, f = (t - tr.ts) / Math.max(1, s.bEnd - tr.ts); o.s.pass((f * 4) % 1, 1.2, s.kind === "ore" ? "#7b6a5d" : "#a8a29e"); } else o.s.pass(0.36, 0, "#7b6a5d");
        setL(lblS[j], `${s.k}: ${!s.up ? "ЭВДЭРСЭН" : s.busy ? "ачиж буй" : "сул"} · дараалал ${s.q.length}${sim.cfg.pol === "lp" ? ` · ${nf(s.x, 0)} т/ц` : ""}`); });
      ["S1", "S2", "S3", "S4"].forEach((k, j) => lblS[j].show(!!sim.SH.find((s) => s.k === k)));
      cr.lamp.userData.hex !== (S.crDown ? 1 : 0) && (cr.lamp.material.emissive.copy(X.col(S.crDown ? "#dc2626" : "#16a34a")), cr.lamp.material.color.copy(X.col(S.crDown ? "#dc2626" : "#16a34a")), (cr.lamp.userData.hex = S.crDown ? 1 : 0));
      setL(lblC, `Бутлуур: ${S.crDown ? "ЗОГССОН" : "ажиллаж буй"} · дараалал ${S.crQ.length} · ${thou(S.ore)} т · ${nf(S.ore ? S.gs / S.ore : 0, 3)} % Cu`); setL(lblW, `Хөрс: ${thou(S.waste)} т`);
      if (g3(dt)) { const r2 = S.t > 900 ? sim.res() : null; drawOv(r2); desk.scr.set([`${sim.hh(S.t)} ${DPOL[sim.cfg.pol].split(" (")[0]}`, `${thou(S.ore + S.waste)} т · ${nf(S.t > 0 ? (S.ore + S.waste) / (S.t / 3600) : 0, 0)} т/ц`, `Cu ${nf(S.ore ? S.gs / S.ore : 0, 3)} % · SR ${nf(S.ore ? S.waste / S.ore : 0, 2)}`, r2 ? `Дараалал ${nf(r2.q, 0)} % · сул ${nf(r2.idle, 0)} %` : ""]); }
    },
    read() {
      if (!sim) return []; const S = sim.S, cnt = {}; sim.TR.forEach((o) => (cnt[o.st] = (cnt[o.st] || 0) + 1)); const r2 = S.t > 900 ? sim.res() : null, f = saved.fixed?.res;
      return [["Паркийн төлөв", Object.entries(DST).map(([k, v]) => `${v[0].split(" ")[0]} ${cnt[k] || 0}`).join(" · ")], ["Дараалал (экскаватор / бутлуур)", sim.SH.map((s) => `${s.k}:${s.q.length}`).join(" ") + ` / ${S.crQ.length}`],
        ["Хүдэр / хөрс", `${thou(S.ore)} / ${thou(S.waste)}`, "т"], ["Холимог (бутлуурын тэжээл)", `${nf(S.ore ? S.gs / S.ore : 0, 3)} (зорилт ${X.p.gT} ± ${X.p.tol})`, "% Cu"], ["Хөрс хуулалт (бодит / зорилт)", `${nf(S.ore ? S.waste / S.ore : 0, 2)} / ${X.p.SR}`, "т/т"],
        ["Экскаваторын ашиглалт", r2 ? r2.shU.map((u) => `${u.k} ${nf(u.util, 0)}`).join(" · ") : "—", "%"], ["Дарааллын хувь / сул зогсолт", r2 ? `${nf(r2.q, 1)} / ${nf(r2.idle, 1)}` : "—", "%"], ["Бүтээмж / түлш", r2 ? `${nf(r2.tph, 0)} т/ц · ${nf(r2.lpt, 3)} л/т` : "—"],
        ["Тогтмолоос ялгаа (тонн)", f && lastRes && sim.cfg.pol !== "fixed" ? nfs(100 * (lastRes.ton / f.ton - 1), 1) : "—", "%"], ["LP зорилт (т/ц)", sim.cfg.pol === "lp" && S.x ? sim.SH.map((s) => `${s.k} ${nf(s.x, 0)}`).join(" · ") : "—"], ["Ээлжийн хугацаа", `${sim.hh(S.t)} / ${X.p.shift}:00`], ["Сонгосон самосвал", `№${sel + 1} — ${DST[sim.TR[sel]?.st]?.[0] || "—"}`]];
    },
    busy: () => run,
    snap: () => ({ saved: Object.fromEntries(Object.entries(saved).map(([k, v]) => [k, { hist: v.hist, res: { ton: v.res.ton, q: v.res.q, idle: v.res.idle, g: v.res.g, comp: v.res.comp, lpt: v.res.lpt, SRa: v.res.SRa, TT: v.res.TT, tot: v.res.tot, shU: v.res.shU } }])), seed }),
    load(s) { if (!s) return; seed = +s.seed || 11; newSim(); saved = s.saved || {}; setChart(); },
    dispose() { lineG.dispose(); lines.material.dispose(); roads.children.forEach((m) => m.geometry.dispose()); roadMat.dispose(); ov.el.remove(); K.dispose(); },
  };
  return I;
};

/* ======================= des — Гинжин хэлхээний дискрет үйл явдлын симуляци (sub "ug" — далд уурхай) ======================= */
// Ерөнхий хөдөлгүүр: ачигч (экскаватор / хүдэр буулгах цэг) → тээвэрлэгч (самосвал / LHD) → буулгах буфер (бункер / хүдэр буулгуур)
// → боловсруулагч (бутлуур) → буфер 2 (овоолго / бункер) → хэрэглэгч (тээрэм / скип өргөлт). Тасралтгүй урсгалыг Δt алхмаар.
function desCfg(p, ug) {
  const reps = +p.reps, days = +p.days, warm = +p.warm * 3600, cv = +p.cv / 100;
  if (!ug) return { ug: false, nH: +p.nT, pay: 220, nL: +p.nS, tL: 150, tSp: 40, tTo: 540, tFr: 840, tDu: 60, lMTBF: +p.sMTBF * 3600, lMTTR: +p.sMTTR * 3600, hMTBF: 40 * 3600, hMTTR: 4 * 3600, cb: 440,
    Rp: +p.cap, pMTBF: +p.cMTBF * 3600, pMTTR: +p.cMTTR * 3600, c2: +p.stk * 1000, D: +p.mill, sMTBF: 200 * 3600, sMTTR: 8 * 3600, cv, blast: !!p.blast, sh: p.shp === "3x8" ? 8 : 12, chg: 0.5, reent: 0, days, warm, reps, Qf: 0.97, dt: 120, hang: 0 };
  const hc = +p.depth / +p.hv + +p.hv / 0.8 + 40, D = +p.hpay * 3600 / hc, d = +p.tram;
  return { ug: true, nH: +p.lhd, pay: +p.bkt, nL: +p.dp, tL: 60, tSp: 15, tTo: d / (12 / 3.6), tFr: d / (10 / 3.6), tDu: 30, lMTBF: 0, lMTTR: 0, hMTBF: 60 * 3600, hMTTR: 3 * 3600, cb: +p.op,
    Rp: +p.cap, pMTBF: +p.cMTBF * 3600, pMTTR: +p.cMTTR * 3600, c2: +p.bin, D, hc, sMTBF: 80 * 3600, sMTTR: 3600, cv, blast: false, sh: 12, chg: 0.5, reent: +p.reent / 60, days, warm, reps, Qf: 0.98, dt: 60, hang: +p.hang / 1000, hangT: 2 * 3600 };
}
function desSim(c, seed, o = {}) {
  const r = rng(seed), H = heap(), Tend = c.days * 86400, W = c.warm, WK = 7 * 86400, mtbf = (m) => (m > 0 ? expo(r, m) : 1e15);
  const S = { t: 0, B1: 0, resv: 0, B2: c.c2 * 0.5, pUp: true, sUp: true, blk: [], prod: 0, sink: 0, arrN: 0, waitS: 0, waitN: 0, blkA: 0, smin: Infinity, smax: 0, sA: 0, P: { busy: 0, block: 0, starve: 0, down: 0 }, K: { busy: 0, starve: 0, down: 0 }, lvl: [], daily: [], dayAcc: 0, last: null, tP: 0 };
  const L = Array.from({ length: c.nL }, (_, j) => ({ j, up: true, busy: null, q: [], st: "idle", ts: 0, T: { busy: 0, idle: 0, down: 0 }, owner: c.ug ? j % c.nH : -1, retry: false }));
  const HL = Array.from({ length: c.nH }, (_, i) => ({ i, st: "toL", ts: 0, t0: 0, t1: 0, T: { toL: 0, q: 0, load: 0, toD: 0, blk: 0, dump: 0, down: 0, idle: 0 }, fail: mtbf(c.hMTBF), dp: -1, waitDp: false }));
  const acc = (o2, st) => { const dt = Math.max(0, S.t - Math.max(o2.ts, W)); if (S.t > W) o2.T[o2.st] = (o2.T[o2.st] || 0) + dt; o2.st = st; o2.ts = S.t; };
  const lst = (l) => acc(l, !l.up ? "down" : l.busy ? "busy" : "idle");
  // хуваарьт зогсолт: ээлж солих (+ далд уурхайд тэсэлгээний дараах агааржуулалт), ил уурхайд 7 хоногт 2 удаа тэсэлгээ (1 ц)
  const outEnd = (t) => { const ts = t % (c.sh * 3600), wo = (c.chg + c.reent) * 3600; if (ts < wo) return t - ts + wo; if (c.blast) { const tw = t % WK; for (const b of [1 * 86400 + 13 * 3600, 4 * 86400 + 13 * 3600]) if (tw >= b && tw < b + 3600) return t - tw + b + 3600; } return 0; };
  function go(h, st, dur, k) { acc(h, st); h.t0 = S.t; h.t1 = S.t + dur; if (k) H.push(h.t1, { k, h }); }
  function pickL(h) { if (c.ug) return -1; let b = -1, bs = Infinity; L.forEach((l, j) => { const s = (l.up ? 0 : 1e3) + l.q.length + (l.busy ? 1 : 0); if (s < bs) { bs = s; b = j; } }); return b; }
  function serve(j) {
    const l = L[j]; if (!l.up || l.busy || !l.q.length) return; const oe = outEnd(S.t); if (oe) { if (!l.retry) { l.retry = true; H.push(oe, { k: "retry", j }); } return; }
    const h = l.q.shift(); l.busy = h; lst(l); go(h, "load", c.tSp + lnr(r, c.tL, c.cv * 0.5), "ldEnd"); h.lj = j;
  }
  function ugLoad(h) {
    const oe = outEnd(S.t); if (oe) { go(h, "idle", oe - S.t, "arr"); return; }
    const dps = L.filter((l) => l.owner === h.i && l.up); if (!dps.length) { acc(h, "idle"); h.waitDp = true; return; }
    const l = dps[Math.floor(r() * dps.length)]; h.dp = l.j; go(h, "load", c.tSp + lnr(r, c.tL, c.cv * 0.5), "ldEnd");
  }
  function tryDump() { while (S.blk.length && S.B1 + S.resv + c.pay <= c.cb + 1e-6) { const h = S.blk.shift(); if (S.t > W) { S.waitS += S.t - h.ts; S.waitN++; } S.resv += c.pay; go(h, "dump", c.tDu, "duEnd"); } }
  function flow(dt) {
    const can = S.pUp ? Math.min(c.Rp * dt / 3600, S.B1) : 0, take0 = S.sUp ? c.D * dt / 3600 : 0, space = c.c2 - S.B2, cr = Math.min(can, Math.max(0, space) + take0);
    S.B1 -= cr; S.B2 += cr; const take = Math.min(take0, S.B2); S.B2 -= take;
    if (S.t > W) { S.prod += cr; S.sink += take; S.dayAcc += take; const full = c.Rp * dt / 3600;
      if (!S.pUp) S.P.down += dt; else { S.P.busy += dt * cr / full; const lim = Math.min(full, S.B1 + cr); S.P.starve += dt * (1 - lim / full); S.P.block += dt * Math.max(0, lim - cr) / full; }
      if (!S.sUp) S.K.down += dt; else { S.K.busy += dt * (take0 > 0 ? take / take0 : 0); S.K.starve += dt * (take0 > 0 ? 1 - take / take0 : 0); }
      S.smin = Math.min(S.smin, S.B2); S.smax = Math.max(S.smax, S.B2); S.sA += S.B2 * dt; S.blkA += S.blk.length * dt; }
    tryDump();
  }
  L.forEach((l, j) => { if (c.lMTBF > 0) H.push(mtbf(c.lMTBF), { k: "lF", j }); });
  if (c.pMTBF > 0) H.push(mtbf(c.pMTBF), { k: "pF" }); if (c.sMTBF > 0) H.push(mtbf(c.sMTBF), { k: "sF" });
  HL.forEach((h, i) => go(h, "toL", c.tTo * (0.2 + 0.8 * r()) + i * 20, "arr"));
  H.push(c.dt, { k: "flow" }); H.push(3600, { k: "smp" });
  function ev(e) {
    const h = e.h;
    if (e.k === "flow") { flow(c.dt); H.push(S.t + c.dt, { k: "flow" }); }
    else if (e.k === "smp") { S.lvl.push([+(S.t / 3600).toFixed(1), +(c.ug ? S.B2 : S.B2 / 1000).toFixed(2)]); if (S.lvl.length > 800) S.lvl.splice(0, 400); if (S.t % 86400 < 1 && S.t > W) { S.daily.push(S.dayAcc); S.dayAcc = 0; } H.push(S.t + 3600, { k: "smp" }); }
    else if (e.k === "arr") { if (c.ug) ugLoad(h); else { const j = pickL(h); acc(h, "q"); L[j].q.push(h); serve(j); } }
    else if (e.k === "retry") { L[e.j].retry = false; serve(e.j); }
    else if (e.k === "ldEnd") {
      if (c.ug) { const l = L[h.dp]; if (r() < c.pay * c.hang) { l.up = false; lst(l); H.push(S.t + lnr(r, c.hangT, 0.6), { k: "dpR", j: l.j }); } }
      else { const l = L[h.lj]; l.busy = null; lst(l); serve(h.lj); }
      go(h, "toD", lnr(r, c.tFr, c.cv), "arrD");
    }
    else if (e.k === "arrD") { acc(h, "blk"); S.blk.push(h); tryDump(); }
    else if (e.k === "duEnd") { S.resv -= c.pay; S.B1 += c.pay; if (S.t > W) S.arrN++; if (S.t >= h.fail) { const d = lnr(r, c.hMTTR, 0.5); h.fail = S.t + d + mtbf(c.hMTBF); go(h, "down", d, "hR"); } else go(h, "toL", lnr(r, c.tTo, c.cv), "arr"); tryDump(); }
    else if (e.k === "hR") go(h, "toL", lnr(r, c.tTo, c.cv), "arr");
    else if (e.k === "dpR") { const l = L[e.j]; l.up = true; lst(l); const w = HL.find((q) => q.waitDp && q.i === l.owner); if (w) { w.waitDp = false; ugLoad(w); } }
    else if (e.k === "lF") { const l = L[e.j]; l.up = false; lst(l); H.push(S.t + lnr(r, c.lMTTR, 0.5), { k: "lR", j: e.j }); }
    else if (e.k === "lR") { const l = L[e.j]; l.up = true; lst(l); H.push(S.t + mtbf(c.lMTBF), { k: "lF", j: e.j }); serve(e.j); }
    else if (e.k === "pF") { S.pUp = false; H.push(S.t + lnr(r, c.pMTTR, 0.5), { k: "pR" }); }
    else if (e.k === "pR") { S.pUp = true; H.push(S.t + mtbf(c.pMTBF), { k: "pF" }); }
    else if (e.k === "sF") { S.sUp = false; H.push(S.t + lnr(r, c.sMTTR, 0.5), { k: "sR" }); }
    else if (e.k === "sR") { S.sUp = true; H.push(S.t + mtbf(c.sMTBF), { k: "sF" }); }
  }
  return { S, L, HL, c,
    run(t1) { t1 = Math.min(t1, Tend); while (H.size && H.peek().t <= t1) { const e = H.pop(); S.t = e.t; ev(e.e); } S.t = t1; },
    done: () => S.t >= Tend,
    res() {
      const span = Math.max(1, S.t - W), d = span / 86400; HL.forEach((h) => acc(h, h.st)); L.forEach((l) => lst(l));
      const lT = L.reduce((a, l) => ({ busy: a.busy + l.T.busy, idle: a.idle + l.T.idle, down: a.down + l.T.down }), { busy: 0, idle: 0, down: 0 }), lS = lT.busy + lT.idle + lT.down || 1;
      const hT = HL.reduce((a, h) => { for (const k in h.T) a[k] = (a[k] || 0) + h.T[k]; return a; }, {}), hS = Object.values(hT).reduce((a, b) => a + b, 0) || 1;
      const U = { L: { busy: 100 * lT.busy / lS, idle: 100 * lT.idle / lS, down: 100 * lT.down / lS, block: 0 }, H: { busy: 100 * ((hT.load || 0) + (hT.toD || 0) + (hT.toL || 0) + (hT.dump || 0)) / hS, idle: 100 * ((hT.q || 0) + (hT.idle || 0)) / hS, block: 100 * (hT.blk || 0) / hS, down: 100 * (hT.down || 0) / hS },
        P: { busy: 100 * S.P.busy / span, idle: 100 * S.P.starve / span, block: 100 * S.P.block / span, down: 100 * S.P.down / span }, K: { busy: 100 * S.K.busy / span, idle: 100 * S.K.starve / span, block: 0, down: 100 * S.K.down / span } };
      if (c.ug) U.L = { busy: 100 * lT.idle / lS, idle: 0, block: 0, down: 100 * lT.down / lS };
      const act = { ...(c.ug ? {} : { L: U.L.busy + U.L.down }), H: U.H.busy + U.H.down, P: U.P.busy + U.P.down, K: U.K.busy + U.K.down }, bott = Object.entries(act).sort((a, b) => b[1] - a[1])[0][0];
      const A = 1 - S.P.down / span, upT = span - S.P.down, Pf = upT > 0 ? S.prod / (c.Rp * upT / 3600) : 0, lam = S.arrN / (span / 3600), mu = c.Rp / c.pay, rho = lam / mu;
      return { tpd: S.sink / d, prod: S.prod / d, U, bott, starveH: S.K.starve / 3600 / d, OEE: { A, P: Pf, Q: c.Qf, v: A * Pf * c.Qf }, smin: Number.isFinite(S.smin) ? S.smin : 0, smax: S.smax, smean: S.sA / span, lam, mu, rho, Lq: rho < 1 ? rho * rho / (1 - rho) : Infinity, Wq: rho < 1 ? rho / (mu * (1 - rho)) * 60 : Infinity, LqSim: S.blkA / span, WqSim: S.waitN ? S.waitS / S.waitN / 60 : 0 };
    } };
}
const DES_RN = (ug) => (ug ? { L: "Хүдэр буулгах цэг", H: "LHD", P: "Далд бутлуур", K: "Скип өргөлт", Pg: "Далд бутлуурын" } : { L: "Экскаватор", H: "Самосвал", P: "Бутлуур", K: "Тээрэм", Pg: "Бутлуурын" });

MI.des = (X, sub) => {
  const ug = sub === "ug", K = kit(), YB = basePlate(X, 15.2, 6.8, 0.22, ug ? "#3f3a34" : "#5a4632"), RN = DES_RN(ug);
  let sim = null, run = false, spd = ug ? 1800 : 3600, cv = "ci", reps = null, scen = [], lastR = null, seed = 1, cur = null;
  const mH = X.mat("#f2b705", { r: 0.5 }), mT = X.mat("#1f2937", { r: 0.7 }), mLd = X.mat("#7b6a5d", { r: 1, flat: true });
  const haulers = Array.from({ length: 20 }, (_, i) => { const g = new T.Group(); if (ug) { Bx(K, mH, 0.42, 0.11, 0.2, 0, 0.1, 0, g); Bx(K, mT, 0.1, 0.12, 0.17, -0.12, 0.2, 0, g); Bx(K, X.mat("#52525b", { m: 0.5 }), 0.1, 0.09, 0.24, 0.24, 0.08, 0, g); } else { Bx(K, mH, 0.3, 0.1, 0.17, 0, 0.09, 0, g); Bx(K, X.mat("#e5e7eb", { r: 0.4 }), 0.07, 0.08, 0.15, 0.14, 0.17, 0, g); Bx(K, mT, 0.26, 0.05, 0.19, 0, 0.03, 0, g); }
    const ld = Bx(K, mLd, ug ? 0.09 : 0.18, 0.06, ug ? 0.16 : 0.13, ug ? 0.24 : -0.04, ug ? 0.15 : 0.16, 0, g); X.add(g); g.visible = false; X.tag(g, `${RN.H} №${i + 1}`); return { g, ld }; });
  const bL = [], lbl = {}; let crLamp, millRot = null, pile = null, skips = null, opFill = null, binFill = null, beltOre = null, PE = null, PL = null, cave = null;
  const lamp = (x, y, z, n) => { const b = beacon(X, K, 0.1); b.position.set(x, y, z); X.g.add(b); X.tag(b, n + " — төлөв (ногоон ажиллаж буй, шар хүлээж буй, улаан эвдэрсэн)"); return b; };
  if (!ug) {
    // ил уурхай: өрөм → тэсэлгээ → экскаватор + самосвал → бутлуур → конвейер → овоолго → тээрэм
    const bench = Bx(K, X.mat("#8c7b67", { r: 0.95 }), 3.4, 0.5, 6.2, -6.0, YB + 0.25, 0); X.g.add(bench); X.tag(bench, "Ажлын мөр");
    const dr = drillM(X, K); dr.g.scale.setScalar(0.045); X.add(dr.g, -6.9, YB + 0.5, -1.8, 0.4); X.tag(dr.g, "Өрмийн машин (мөр бэлтгэл)");
    const rub = new T.InstancedMesh(K.rock, X.mat("#7d6e60", { r: 0.95, flat: true }), 60); for (let i = 0; i < 60; i++) { const q = rng(i + 5); _m4.compose(_p.set(-5.3 + (q() - 0.5) * 0.9, YB + 0.5 + q() * 0.2, (q() - 0.5) * 5.4), _q.setFromEuler(_e.set(q() * 3, q() * 3, 0)), _s.setScalar(0.08 + q() * 0.12)); rub.setMatrixAt(i, _m4); } X.add(rub); X.tag(rub, "Тэсэлсэн чулуулгийн нуруу");
    [-1.4, 0, 1.4].forEach((z, j) => { const s = shovelM(X, K); s.g.scale.setScalar(0.04); X.add(s.g, -4.55, YB, z, Math.PI * 0.05); X.tag(s.g, `Экскаватор Э${j + 1}`); bL.push({ s, b: lamp(-4.55, 1.1, z, `Экскаватор Э${j + 1}`) }); });
    const roadP = (pts) => { const m = new T.Mesh(ribbonGeo(X, pts, 0.28, null, 0.01), X.mat("#5f574e", { r: 0.95 })); X.add(m); return path3(pts); };
    const Y = YB + 0.01; PL = roadP([[-4.1, Y, -1.0], [-3.2, Y, -1.4], [-1.6, Y, -1.5], [-0.6, Y, -1.1]]); PE = roadP([[-0.6, Y, 0.9], [-1.6, Y, 1.6], [-3.2, Y, 1.6], [-4.1, Y, 1.0]]);
    const cr = crusherM(X, K); cr.g.scale.setScalar(0.06); X.add(cr.g, -0.1, YB, -0.1, Math.PI); X.tag(cr.g, "Гирацын бутлуур + буулгах бункер (dump pocket)"); crLamp = cr.lamp;
    const cv1 = Bx(K, X.mat("#334155", { m: 0.4 }), 3.4, 0.12, 0.32, 1.9, YB + 0.9, -0.1); cv1.rotation.z = 0.32; X.g.add(cv1); X.tag(cv1, "Туузан конвейер (бутлуур → овоолго)");
    beltOre = new T.InstancedMesh(K.rock, mLd, 10); beltOre.frustumCulled = false; X.add(beltOre);
    pile = new T.Mesh(K.cone, X.mat("#7b6a5d", { r: 1, flat: true })); X.add(pile, 4.3, YB, -0.1); X.tag(pile, "Хүдрийн овоолго (завсрын буфер)");
    const tun = Bx(K, X.mat("#475569", { m: 0.4 }), 2.0, 0.1, 0.3, 5.7, YB + 0.25, -0.1); X.g.add(tun); X.tag(tun, "Татах тэжээгч + конвейер (овоолго → тээрэм)");
    const mill = new T.Group(); Bx(K, X.mat("#cbd5e1", { r: 0.6 }), 1.6, 1.6, 2.2, 0, 0.8, 0, mill); const drum = Wz(K, X.mat("#64748b", { m: 0.6, r: 0.35 }), 0.45, 1.3, 0.95, 0.65, 0, mill); X.add(mill, 6.6, YB, -0.1); X.tag(mill, "Баяжуулах үйлдвэр (SAG тээрэм)"); millRot = drum;
    bL.push({ b: lamp(-0.1, 1.3, -0.1, "Бутлуур") }, { b: lamp(6.6, 2.0, -0.1, "Тээрэм") });
    lbl.L = X.label("", [-4.55, 1.6, 0]); lbl.H = X.label("", [-2.3, 0.9, 1.9]); lbl.P = X.label("", [-0.1, 1.8, -0.1]); lbl.S = X.label("", [4.3, 2.2, -0.1]); lbl.K = X.label("", [6.6, 2.5, -0.1]);
  } else {
    // далд уурхай (огтлол): үйлдвэрлэлийн түвшин → хүдэр буулгуур → бутлуур → бункер → босоо ам → копёр
    const wall = Bx(K, X.mat("#4b4238", { r: 0.95, flat: true }), 15, 5.2, 0.5, 0, YB + 2.6, -1.4); X.g.add(wall); X.tag(wall, "Чулуулгийн массив (огтлол)");
    const top = Bx(K, X.mat("#8c7b67", { r: 0.95 }), 15, 0.15, 3.2, 0, YB + 5.27, -0.2); X.g.add(top); X.tag(top, "Газрын гадарга");
    const drift = Bx(K, X.mat("#2e2a25", { r: 1 }), 6.6, 0.42, 0.7, -3.8, YB + 3.2, -0.85); X.g.add(drift); X.tag(drift, "Үйлдвэрлэлийн түвшний штрек (LHD-ийн зам)");
    const fl = Bx(K, X.mat("#6b5d4f", { r: 1 }), 6.6, 0.05, 1.1, -3.8, YB + 3.0, -0.5); X.g.add(fl);
    cave = new T.InstancedMesh(K.rock, X.mat("#6f6253", { r: 0.95, flat: true }), 90); for (let i = 0; i < 90; i++) { const q = rng(i + 77); _m4.compose(_p.set(-6.8 + q() * 6.0, YB + 3.6 + q() * 1.4, -1.0 + q() * 0.4), _q.setFromEuler(_e.set(q() * 3, q() * 3, 0)), _s.setScalar(0.1 + q() * 0.16)); cave.setMatrixAt(i, _m4); } X.add(cave); X.tag(cave, "Блок нуралтын нурсан хүдэр (cave)");
    const op = Cy(K, X.mat("#57534e", { r: 0.8, op: 0.55 }), 0.22, 1.6, -0.6, YB + 1.5, -0.7); X.g.add(op); X.tag(op, "Хүдэр буулгуур (ore pass)"); opFill = Cy(K, mLd, 0.18, 1.6, -0.6, YB + 1.5, -0.7); X.g.add(opFill);
    const cr = Bx(K, X.mat("#2f6db5", { m: 0.3, r: 0.45 }), 0.9, 0.7, 0.8, 0.4, YB + 1.1, -0.7); X.g.add(cr); X.tag(cr, "Далд бутлуур (эрүүт / гирацын)");
    crLamp = beacon(X, K, 0.08); crLamp.position.set(0.4, YB + 1.6, -0.3); X.g.add(crLamp);
    const bin = Cy(K, X.mat("#94a3b8", { m: 0.4, op: 0.5 }), 0.4, 1.0, 1.9, YB + 0.25, -0.7); X.g.add(bin); X.tag(bin, "Тэгшитгэх бункер (surge bin)"); binFill = Cy(K, mLd, 0.36, 1.0, 1.9, YB + 0.25, -0.7); X.g.add(binFill);
    const shaft = Bx(K, X.mat("#1c1917", { r: 1 }), 0.9, 5.1, 0.6, 4.2, YB + 2.65, -0.9); X.g.add(shaft); X.tag(shaft, "Босоо ам (скип өргөлт)");
    const hf2 = new T.Group(); [-0.35, 0.35].forEach((x) => { const l = new T.Mesh(K.cyl, X.mat("#b91c1c", { m: 0.5 })); seg(l, x, 0, 0, x * 0.4, 1.6, 0); l.scale.x = l.scale.z = 0.05; hf2.add(l); }); const shv2 = Wz(K, X.mat("#e5e7eb", { m: 0.6 }), 0.22, 0.06, 0, 1.6, 0, hf2); X.add(hf2, 4.2, YB + 5.35, -0.6); X.tag(hf2, "Копёр (headframe), шкив"); millRot = shv2;
    skips = [0, 1].map((k) => { const s = Bx(K, X.mat(k ? "#f59e0b" : "#eab308", { m: 0.4 }), 0.28, 0.45, 0.3, 4.0 + k * 0.4, YB + 1, -0.6); X.g.add(s); X.tag(s, "Скип"); return s; });
    bL.push({ b: lamp(-3.8, 3.85 + YB, -0.4, "LHD парк") }, { b: crLamp }, { b: lamp(4.2, YB + 7.3, -0.6, "Өргөх машин") });
    lbl.L = X.label("", [-3.8, YB + 4.4, -0.4]); lbl.H = X.label("", [-2.0, YB + 3.9, -0.4]); lbl.P = X.label("", [0.4, YB + 2.1, -0.4]); lbl.S = X.label("", [1.9, YB + 1.5, -0.4]); lbl.K = X.label("", [4.2, YB + 6.6, -0.4]); lbl.O = X.label("", [-0.6, YB + 2.6, -0.4]);
  }
  const brd = board(X, 2.6, 1.3, { y: 0.3, px: 768 }); X.add(brd.g, ug ? 6.3 : 2.4, YB, ug ? 1.6 : -2.7, ug ? -0.6 : 0); X.tag(brd.g, "Хувилбаруудын самбар (дундаж ± CI)");
  const g4 = gate(4);
  function newSim() { cur = desCfg(X.p, ug); sim = desSim(cur, 1000 + seed); haulers.forEach((h, i) => (h.g.visible = i < cur.nH)); if (!ug) bL.slice(0, 3).forEach((o, j) => { o.s.g.visible = o.b.visible = j < cur.nL; }); }
  function setChart() {
    if (cv === "ci") { X.bars(null); X.chartCfg({ x: "Хувилбар №", y: ug ? "Өргөсөн, т/хон" : "Нэвтрүүлэлт (тээрэм), т/хон", type: "both", xr: [0, Math.max(4, scen.length + 1)], yr: null, series: [{ n: "Дундаж", c: "#2563eb" }, { n: "Доод хязгаар (95 %)", c: "#94a3b8" }, { n: "Дээд хязгаар (95 %)", c: "#94a3b8" }, { n: "Одоогийн давталтууд", c: "#e11d48" }], lines: [] });
      X.plotSet(0, scen.map((s, i) => [i + 1, Math.round(s.m)])); X.plotSet(1, scen.map((s, i) => [i + 1, Math.round(s.m - s.h)])); X.plotSet(2, scen.map((s, i) => [i + 1, Math.round(s.m + s.h)])); X.plotSet(3, reps ? reps.v.map((v) => [scen.length + 1, Math.round(v)]) : []); }
    else if (cv === "stk") { X.bars(null); X.chartCfg({ x: "Хугацаа, ц", y: ug ? "Бункерийн түвшин, т" : "Овоолго, мянган т", type: "line", xr: null, yr: [0, ug ? cur.c2 || 1 : Math.max(1, cur.c2 / 1000)], series: [{ n: ug ? "Тэгшитгэх бункер" : "Овоолго", c: "#7c3aed" }], lines: [] }); X.plotSet(0, sim.S.lvl); }
    else { const r2 = lastR || (sim.S.t > cur.warm + 3600 ? sim.res() : null); X.chartCfg({ x: "", y: "Хугацааны хувь, %", type: "line", series: [{ n: "" }], lines: [] }); if (!r2) { X.bars([["—", 0]]); return; }
      const B = []; for (const k of ["L", "H", "P", "K"]) { const u = r2.U[k], n = RN[k].split(" ")[0]; B.push([n + " ажил", u.busy, "#16a34a"], [n + " хүлээлт", u.idle, "#f59e0b"], [n + " хаагдсан", u.block, "#7c3aed"], [n + " зогсолт", u.down, "#dc2626"]); } X.bars(B); }
  }
  function drawBoard() {
    brd.scr.set((ctx, W, H) => { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H); txt(ctx, ug ? "Өргөлт, т/хон (дундаж ± 95 % CI)" : "Нэвтрүүлэлт, т/хон (дундаж ± 95 % CI)", 18, 26, { f: F(24, 800) });
      if (!scen.length) { txt(ctx, "«N давталт» ажиллуулж, «Хувилбар хадгалах»", 18, 80, { f: F(22, 600), c: "#64748b" }); return; }
      const mx = Math.max(...scen.map((s) => s.m + s.h)) * 1.08, bw = (W - 40) / Math.max(scen.length, 4);
      scen.forEach((s, i) => { const x = 20 + i * bw + bw / 2, y = (v) => H - 40 - (v / mx) * (H - 90); ctx.fillStyle = "#93c5fd"; ctx.fillRect(x - bw * 0.3, y(s.m), bw * 0.6, H - 40 - y(s.m)); ctx.strokeStyle = "#1e3a8a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y(s.m - s.h)); ctx.lineTo(x, y(s.m + s.h)); ctx.stroke(); txt(ctx, thou(s.m), x, y(s.m + s.h) - 14, { f: F(18, 800), a: "center" }); txt(ctx, `${i + 1}. ${s.b}`, x, H - 18, { f: F(16, 700), a: "center", c: "#334155" }); }); });
  }
  function startReps() { reps = { k: 0, n: cur.reps, v: [], R: [] }; X.note(`${cur.reps} давталт (${cur.days} хоног, warm-up ${X.p.warm} ц) ажиллаж байна…`); X.step(1); }
  function finishReps() {
    const v = reps.v, n = v.length, m = v.reduce((a, b) => a + b, 0) / n, s = n > 1 ? Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)) : 0, tq0 = tq(n - 1), h = n > 1 ? tq0 * s / Math.sqrt(n) : NaN;
    const avg = (f) => reps.R.reduce((a, q) => a + f(q), 0) / n, bc = {}; reps.R.forEach((q) => (bc[q.bott] = (bc[q.bott] || 0) + 1)); const bott = Object.entries(bc).sort((a, b) => b[1] - a[1])[0][0], nReq = s > 0 ? Math.ceil((tq0 * s / (0.02 * m)) ** 2) : 1;
    lastR = { m, s, h, n, bott, crU: avg((q) => q.U.P.busy), starve: avg((q) => q.starveH), oee: avg((q) => q.OEE.v), Lq: avg((q) => q.LqSim), rho: avg((q) => q.rho), lam: avg((q) => q.lam), nReq, U: reps.R[0].U, R0: reps.R[0] }; reps.done = true;
    X.result(`${n} давталт: <b>${thou(m)} ± ${Number.isFinite(h) ? thou(h) : "—"} т/хон</b> (95 % CI, s = ${thou(s)}). Саад: <b>${RN[bott]}</b> (${bc[bott]}/${n} давталтад). ${RN.Pg} ашиглалт ${nf(lastR.crU, 0)} %, ${ug ? "өргөлтийн" : "тээрмийн"} сул зогсолт ${nf(lastR.starve, 2)} ц/хон, OEE ${nf(lastR.oee * 100, 0)} %. ` +
      `Хагас өргөн ±2 % байх давталтын тоо n ≈ (t·s/h)² = <b>${nReq}</b>${nReq > n ? " — одоогийн давталт хангалтгүй, хувилбаруудын ялгааг дүгнэхэд болгоомжтой" : ""}. ` + (ug ? "Гүн уурхайд босоо ам тогтмол хоолой: бүх дээд хэсгийг буфержуулж өргөлтийг тасралтгүй эргүүлэх нь гол." : "Гинж саадынхаа хурдаар явна; санамсаргүй байдал системийн дунджийг хэсгүүдийн дунджаас бага болгоно — завсрын овоолго энэ алдагдлыг нэмэлт тоног төхөөрөмжөөс хямдаар нөхнө."));
    setChart(); X.step(2);
  }
  function saveScen() { if (!lastR) { X.note("Эхлээд «N давталт» ажиллуул", true); return; } const lab = ug ? `LHD${X.p.lhd} OP${X.p.op} B${X.p.bin}` : `T${X.p.nT} S${X.p.stk}k C${X.p.cap}`; scen.push({ m: lastR.m, h: Number.isFinite(lastR.h) ? lastR.h : 0, b: lab, bott: RN[lastR.bott] });
    X.row([lab, Math.round(lastR.m), Number.isFinite(lastR.h) ? Math.round(lastR.h) : "—", RN[lastR.bott], +lastR.crU.toFixed(1), +lastR.starve.toFixed(2), +(lastR.oee * 100).toFixed(1)]); if (scen.length > 8) scen.shift(); reps = null; cv = "ci"; X.setParam("cv", "ci"); setChart(); drawBoard(); X.step(3); if (scen.length >= 2) { X.step(4); X.step(5); } }
  const pos = (P, f) => P.at(clamp(f, 0, 1) * P.len);
  const I = {
    title: ug ? "Олон улсын уул уурхайн симуляци: далд уурхайн хүдэр зөөвөрлөлтийн систем — LHD → хүдэр буулгуур → далд бутлуур → скип өргөлт/конвейер" : "Уул уурхайн процессын загварчлал: дискрет үйл явдлын симуляци — гинжин хэлхээний саад, завсрын агуулах, OEE",
    goal: ug ? "Хүдэр буулгах цэг (hang-up, хоёрдогч бутлалт) → <b>LHD</b> (нэг штрект нэг машин) → <b>хүдэр буулгуур</b> (хязгаарлагдмал багтаамж) → далд бутлуур → <b>тэгшитгэх бункер</b> → <b>скип өргөлт</b> (гүн, хурд, даацаас мөчлөг) гэсэн далд уурхайн тээврийн гинжийг дискрет үйл явдлын загвараар ажиллуулж <b>өдрийн өргөлт ± итгэх интервал</b>, LHD ба өргөлтийн ашиглалт, буулгуур дүүрсэн/хоосон хугацааг тодорхойлох; бункерийн багтаамжийн нөлөөг судалж, Оюу Толгойн блок нуралтын материал зөөвөрлөлттэй харьцуулах."
      : "Өрөмдлөг → тэсэлгээ → ачилт → тээвэр → анхдагч бутлуур → овоолго → тээрмийн тэжээл гэсэн <b>гинжин хэлхээг</b> санамсаргүй мөчлөгийн хугацаа, эвдрэл-засвартай дискрет үйл явдлын загвараар ажиллуулж <b>нэвтрүүлэх чадвар, саад болж буй хэсэг</b>-ийг тодорхойлох; <b>завсрын овоолгын багтаамж</b>, нөөц тоног төхөөрөмжийн нөлөөг туршиж, давталтын тоогоор итгэх интервал гаргах; OEE (бэлэн байдал × бүтээмж × чанар)-г тооцоолох.",
    kit: ug ? ["Симуляцийн программ (Arena/AnyLogic/HAULSIM төрлийн) ажлын станц", "LHD-ийн хронометраж (мөчлөг, явах зай), hang-up бүртгэл", "Скип өргөлтийн техник үзүүлэлт (гүн, хурд, даац)", "Далд уурхайн түвшний төлөвлөгөө, агааржуулалтын хуваарь"] : ["Симуляцийн программ (Arena/AnyLogic/HAULSIM төрлийн) ажлын станц", "Хронометражийн өгөгдөл (мөчлөгийн тархалт)", "Эвдрэлийн бүртгэл (MTBF, MTTR)", "Үйлдвэрлэлийн төлөвлөгөө", "Уурхайн технологийн схемийн макет"],
    theory: "<p><b>Загварын элементүүд:</b> объект (самосвал/LHD), нөөц (экскаватор, бутлуур), дараалал; үйл явдлын жагсаалт (хоёртын овоолго) — дараагийн үйл явдлын хугацаа руу үсрэх. Оролтын тархалт: мөчлөг — логнормаль/Эрланг/гурвалжин; эвдрэл: TBF ~ экспоненциал(MTBF) эсвэл Вейбулл, TTR ~ логнормаль(MTTR). Бэлэн байдал A = MTBF/(MTBF + MTTR).</p>" +
      "<p><b>Цуваа систем:</b> буфергүй үед нэвтрүүлэлт ≤ min(хүчин чадал) × Π A<sub>i</sub>…; B багтаамжтай буфер холбоог салгана: дутагдал/хаагдлын магадлал B/(rate·MTTR)-ээр буурна. <b>Дарааллын шалгалт:</b> M/M/1: ρ = λ/μ, L<sub>q</sub> = ρ²/(1 − ρ), W<sub>q</sub> = ρ/(μ·(1 − ρ)); M/M/c — Эрланг-C; самосвалд хязгаарлагдмал эх үүсвэрийн (machine-repair) загвар.</p>" +
      "<p><b>OEE</b> = A × бүтээмж (бодит/онолын хурд) × чанар (стандартад нийцсэн хувь). <b>Гаралтын шинжилгээ:</b> warm-up хасах, n давталт, CI = x̄ ± t<sub>(n−1, 0.975)</sub>·s/√n; хагас өргөн h-д шаардлагатай n ≈ (t·s/h)². <b>Саад</b> — ашиглалт хамгийн өндөр, өмнөх нь хаагдаж дараагийнх нь дутагддаг нөөц. Хязгаарлалтын онол: зөвхөн саадыг сайжруул.</p>" +
      (ug ? "<p><b>Далд уурхай:</b> скипийн мөчлөг t = H/v + v/a + t<sub>ачих</sub> + t<sub>буулгах</sub>, өргөлт = Q<sub>скип</sub>·3600/t; LHD мөчлөг = 2·зай/хурд + ачих + буулгах; hang-up давтамж 1000 т тутамд; ээлж солилт + тэсэлгээний дараах агааржуулалт (30–60 мин) — төлөвлөсөн зогсолт.</p>" : ""),
    safety: "Виртуал загварчлал; бодит системд өөрчлөлт оруулахын өмнө загвараар турших нь аюулгүй, хямд гэдгийг тэмдэглэх.",
    steps: ["Технологийн схемийн хэсэг бүрийн хүчин чадал, мөчлөг, эвдрэлийн параметрийг оруулна", "Суурь хувилбарыг 10 давталтаар ажиллуулж нэвтрүүлэх чадвар, ашиглалтыг бүртгэнэ", "Саад болж буй хэсгийг тодорхойлно", ug ? "Бункерийн багтаамж, LHD-ийн тоо, буулгуурын багтаамжийг ээлжлэн өөрчилнө" : "Овоолгын багтаамж, самосвалын тоо, бутлуурын бэлэн байдлыг ээлжлэн өөрчилнө", "Хувилбаруудыг итгэх интервалаар харьцуулна", "Хамгийн үр ашигтай сайжруулалтыг үндэслэнэ"],
    params: (ug ? [
      { k: "lhd", n: "LHD-ийн тоо", u: "", min: 2, max: 8, step: 1, v: 5 }, { k: "bkt", n: "LHD-ийн даац", u: "т", min: 14, max: 21, step: 1, v: 17 }, { k: "tram", n: "Явах зай (нэг тийш)", u: "м", min: 80, max: 300, step: 10, v: 150 },
      { k: "dp", n: "Хүдэр буулгах цэг", u: "", min: 6, max: 30, step: 1, v: 12 }, { k: "hang", n: "Hang-up давтамж", u: "/1000 т", min: 0, max: 5, step: 0.1, v: 1 }, { k: "op", n: "Хүдэр буулгуурын багтаамж", u: "т", min: 200, max: 2000, step: 50, v: 800 },
      { k: "cap", n: "Далд бутлуурын чадал", u: "т/ц", min: 300, max: 2500, step: 50, v: 1400 }, { k: "cMTBF", n: "Бутлуурын MTBF", u: "ц", min: 5, max: 100, step: 1, v: 30 }, { k: "cMTTR", n: "Бутлуурын MTTR", u: "ц", min: 0.2, max: 6, step: 0.1, v: 1.5 },
      { k: "bin", n: "Тэгшитгэх бункер", u: "т", min: 0, max: 5000, step: 100, v: 1500 }, { k: "hpay", n: "Скипийн даац", u: "т", min: 30, max: 60, step: 1, v: 40 }, { k: "hv", n: "Өргөх хурд", u: "м/с", min: 12, max: 18, step: 0.5, v: 16 }, { k: "depth", n: "Босоо амны гүн", u: "м", min: 800, max: 1300, step: 10, v: 1000 },
      { k: "reent", n: "Тэсэлгээний дараах агааржуулалт", u: "мин", min: 30, max: 60, step: 5, v: 45 }]
      : [{ k: "nT", n: "Самосвалын тоо", u: "", min: 4, max: 20, step: 1, v: 9 }, { k: "nS", n: "Экскаваторын тоо", u: "", min: 1, max: 3, step: 1, v: 2 }, { k: "cap", n: "Бутлуурын хүчин чадал", u: "т/ц", min: 1000, max: 6000, step: 100, v: 3000 },
      { k: "cMTBF", n: "Бутлуурын MTBF", u: "ц", min: 5, max: 100, step: 1, v: 30 }, { k: "cMTTR", n: "Бутлуурын MTTR", u: "ц", min: 0.2, max: 6, step: 0.1, v: 1.5 }, { k: "sMTBF", n: "Экскаваторын MTBF", u: "ц", min: 10, max: 200, step: 5, v: 50 }, { k: "sMTTR", n: "Экскаваторын MTTR", u: "ц", min: 0.5, max: 8, step: 0.5, v: 2 },
      { k: "stk", n: "Овоолгын багтаамж", u: "мян. т", min: 0, max: 200, step: 5, v: 40 }, { k: "mill", n: "Тээрмийн хэрэгцээ", u: "т/ц", min: 1000, max: 5000, step: 100, v: 2500 }, { k: "blast", n: "Тэсэлгээний зогсолт (7 хоногт 2×1 ц)", bool: true, v: true },
      { k: "shp", n: "Ээлжийн хуваарь", opts: [["2x12", "2×12 ц"], ["3x8", "3×8 ц"]], v: "2x12" }]).concat([
      { k: "cv", n: "Мөчлөгийн хэлбэлзэл CV", u: "%", min: 0, max: 50, step: 1, v: 20 }, { k: "reps", n: "Давталт", u: "", min: 1, max: 30, step: 1, v: 10 }, { k: "days", n: "Загварчлах хугацаа", u: "хон", min: 1, max: 30, step: 1, v: 7 }, { k: "warm", n: "Warm-up", u: "ц", min: 0, max: 48, step: 1, v: 12 },
      { k: "spd", n: "Хурдасгал", opts: [["600", "×600"], ["3600", "×3600 (1 ц/с)"], ["14400", "×14400"]], v: ug ? "600" : "3600" }, { k: "cvw", n: "График", opts: [["ci", "Хувилбар ± CI"], ["stk", ug ? "Бункерийн түвшин" : "Овоолгын түвшин"], ["util", "Нөөцийн ашиглалт"]], v: "ci" }]),
    actions: [{ k: "run", n: "Ажиллуулах (хөдөлгөөнт)", pri: true, icon: "play" }, { k: "reps", n: "N давталт (хурдан)", icon: "repeat" }, { k: "save", n: "Хувилбар хадгалах (what-if)", icon: "save" }, { k: "reset", n: "Шинэчлэх", icon: "reset" }],
    chart: { x: "Хувилбар №", y: "т/хон", type: "both", series: [{ n: "Дундаж" }, { n: "Доод" }, { n: "Дээд" }, { n: "Давталт" }] },
    cols: ["Хувилбар", ug ? "Өргөлт, т/хон" : "Нэвтрүүлэлт, т/хон", "±CI", "Саад", (ug ? "Далд бутлуурын" : "Бутлуурын") + " ашиглалт, %", ug ? "Өргөлтийн зогсолт, ц/хон" : "Тээрмийн зогсолт, ц/хон", "OEE, %"],
    view: ug ? { pos: [0.3, 4.4, 17], target: [0.3, 2.8, -0.6] } : { pos: [0.3, 7.5, 13.5], target: [0, 0.8, 0] },
    reset() { run = false; reps = null; lastR = null; scen = []; seed = 1; spd = +X.p.spd || 3600; cv = X.p.cvw || "ci"; newSim(); setChart(); drawBoard(); X.result(null); X.clearRows(); X.act("run", { n: "Ажиллуулах (хөдөлгөөнт)", icon: "play" }); },
    onParam(k, v) { if (k === "spd") { spd = +v; return; } if (k === "cvw") { cv = v; setChart(); return; } run = false; reps = null; lastR = null; X.act("run", { n: "Ажиллуулах (хөдөлгөөнт)", icon: "play" }); newSim(); setChart(); X.step(0); },
    onAction(k) {
      if (k === "run") { if (sim.done()) { seed++; newSim(); } run = !run; X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", icon: run ? "pause" : "play" }); if (run && cv === "ci") { cv = "stk"; X.setParam("cvw", "stk"); setChart(); } }
      else if (k === "reps") startReps();
      else if (k === "save") saveScen();
      else if (k === "reset") { seed++; run = false; reps = null; lastR = null; newSim(); setChart(); X.act("run", { n: "Ажиллуулах (хөдөлгөөнт)", icon: "play" }); X.note("Шинэ санамсаргүй урсгал (seed)"); }
    },
    tick(dt) {
      if (reps && !reps.done) { const t0 = performance.now(); while (reps.k < reps.n && performance.now() - t0 < 25) { const s = desSim(cur, 5000 + reps.k * 7919); s.run(cur.days * 86400); const q = s.res(); reps.v.push(q.tpd); reps.R.push(q); reps.k++; } if (cv === "ci") X.plotSet(3, reps.v.map((v) => [scen.length + 1, Math.round(v)])); if (reps.k >= reps.n) finishReps(); }
      if (run) { sim.run(sim.S.t + dt * spd); if (sim.done()) { run = false; lastR = null; const q = sim.res(); X.act("run", { n: "Дахин ажиллуулах", icon: "reset" }); X.note(`Нэг давталт: ${thou(q.tpd)} т/хон — ганц давталт санамсаргүй! «N давталт»-аар CI гарга`); } if ((I._g = (I._g || 0) + dt) > 0.5) { I._g = 0; if (cv === "stk") X.plotSet(0, sim.S.lvl); } }
      const S = sim.S, t = S.t, c = cur;
      sim.HL.forEach((h, i) => { const v = haulers[i]; if (i >= c.nH) return; v.g.visible = h.st !== "down"; const f = h.t1 > h.t0 ? clamp((t - h.t0) / (h.t1 - h.t0), 0, 1) : 1;
        if (!ug) { let q; if (h.st === "toD") q = pos(PL, f); else if (h.st === "toL") q = pos(PE, f); else if (h.st === "blk" || h.st === "dump") { q = PL.at(PL.len - (h.st === "dump" ? 0 : 0.35 * (1 + S.blk.indexOf(h)))); } else { const j = h.lj ?? (i % c.nL), z = [-1.4, 0, 1.4][j] || 0; q = [-4.05 + (h.st === "q" ? 0.38 * (1 + (sim.L[j]?.q.indexOf(h) ?? 0)) : 0), YB + 0.01, z + 0.35, Math.PI]; }
          v.g.position.set(q[0], q[1], q[2]); v.g.rotation.y = q[3] + (h.st === "toL" ? 0 : 0); }
        else { const xd = -6.6 + ((h.dp >= 0 ? h.dp : i) % c.nL) / Math.max(1, c.nL - 1) * 5.0, xo = -0.85; let x = xd; if (h.st === "toD") x = lerp(xd, xo, f); else if (h.st === "toL") x = lerp(xo, xd, f); else if (h.st === "blk" || h.st === "dump") x = xo - 0.5 * (h.st === "dump" ? 0 : 1 + S.blk.indexOf(h));
          v.g.position.set(x, YB + 3.03, -0.75 + (i % 2) * 0.18); v.g.rotation.y = h.st === "toL" ? 0 : Math.PI; }
        v.ld.visible = h.st === "toD" || h.st === "blk" || (h.st === "load" && f > 0.5); });
      const L0 = sim.L; if (!ug) bL.slice(0, 3).forEach((o, j) => { const l = L0[j]; if (!l) return; o.b.userData.set(!l.up ? "#dc2626" : l.busy ? "#16a34a" : "#f59e0b"); if (l.busy) { const h = l.busy, f = (t - h.t0) / Math.max(1, h.t1 - h.t0); o.s.pass((f * 5) % 1, 1.4, "#7b6a5d"); } else o.s.pass(0.36, 0, "#7b6a5d"); });
      else bL[0].b.userData.set(L0.some((l) => !l.up) ? "#f59e0b" : "#16a34a");
      if (ug) crLamp.userData.set(S.pUp ? "#16a34a" : "#dc2626"); else { crLamp.material.color.copy(X.col(S.pUp ? "#16a34a" : "#dc2626")); crLamp.material.emissive.copy(X.col(S.pUp ? "#16a34a" : "#dc2626")); }
      const sinkB = bL[bL.length - 1].b; sinkB.userData.set(!S.sUp ? "#dc2626" : S.B2 > 1 ? "#16a34a" : "#f59e0b");
      if (millRot) millRot.rotation.z -= (S.sUp && S.B2 > 1 ? 1 : 0) * dt * (ug ? 4 : 1.5);
      if (pile) { const fr = c.c2 > 0 ? S.B2 / c.c2 : 0, rr0 = 0.3 + 1.3 * Math.cbrt(fr); pile.scale.set(rr0, Math.max(0.02, rr0 * 0.6), rr0); }
      if (beltOre) { for (let k = 0; k < 10; k++) { const on = S.pUp && S.B1 > 1, u = ((t / 30 + k / 10) % 1); if (!on) _m4.makeScale(0, 0, 0); else { _m4.makeScale(0.07, 0.05, 0.07); _m4.setPosition(0.3 + u * 3.2 * Math.cos(0.32), YB + 0.97 + u * 3.2 * Math.sin(0.32), -0.1); } beltOre.setMatrixAt(k, _m4); } beltOre.instanceMatrix.needsUpdate = true; }
      if (opFill) { const f = clamp(S.B1 / c.cb, 0, 1); opFill.scale.y = Math.max(0.01, 1.6 * f); const fb = c.c2 > 0 ? clamp(S.B2 / c.c2, 0, 1) : 0; binFill.scale.y = Math.max(0.01, 1.0 * fb);
        const ph = S.sUp && S.B2 > 1 ? (t % c.hc) / c.hc : 0.5, yA = YB + 0.6 + (YB + 5.0 - (YB + 0.6)) * (ph < 0.5 ? smo(ph * 2) : 1 - smo((ph - 0.5) * 2)); skips[0].position.y = yA; skips[1].position.y = YB + 0.6 + YB + 5.0 - yA; }
      if (g4(dt)) { const r2 = t > c.warm + 3600 ? sim.res() : null, dd = Math.floor(t / 86400), hh2 = Math.floor((t % 86400) / 3600);
        setL(lbl.L, `${RN.L}: ${L0.filter((l) => l.up).length}/${c.nL} бэлэн${r2 ? ` · ${nf(r2.U.L.busy, 0)} %` : ""}`); setL(lbl.H, `${RN.H}: ${c.nH} · дараалал ${S.blk.length}${r2 ? ` · ажил ${nf(r2.U.H.busy, 0)} %` : ""}`);
        setL(lbl.P, `${RN.P}: ${S.pUp ? "ажиллаж буй" : "ЭВДЭРСЭН"} · бункер ${nf(S.B1, 0)}/${c.cb} т`); setL(lbl.S, `${ug ? "Бункер" : "Овоолго"}: ${ug ? nf(S.B2, 0) + " т" : nf(S.B2 / 1000, 1) + " мян. т"}`); setL(lbl.K, `${RN.K}: ${!S.sUp ? "ЭВДЭРСЭН" : S.B2 > 1 ? "ажиллаж буй" : "ДУТАГДАЛ"} · ${thou(S.sink)} т · өдөр ${dd} ${String(hh2).padStart(2, "0")}:00`);
        if (lbl.O) setL(lbl.O, `Буулгуур ${nf(100 * S.B1 / c.cb, 0)} %`); }
    },
    read() {
      if (!sim) return []; const r2 = sim.S.t > cur.warm + 3600 ? sim.res() : null, U = r2 ? r2.U : null;
      return [["Нэвтрүүлэлт (энэ давталт)", r2 ? thou(r2.tpd) : "—", "т/хон"], ["Олон давталт: дундаж ± CI", lastR ? `${thou(lastR.m)} ± ${Number.isFinite(lastR.h) ? thou(lastR.h) : "—"}` : reps && !reps.done ? `${reps.k}/${reps.n} …` : "—", "т/хон"],
        ["Ашиглалт: " + ["L", "H", "P", "K"].map((k) => RN[k].split(" ")[0]).join(" / "), U ? ["L", "H", "P", "K"].map((k) => nf(U[k].busy, 0)).join(" / ") : "—", "%"], ["Зогсолт (эвдрэл): " + RN.P + " / " + RN.K, U ? `${nf(U.P.down, 1)} / ${nf(U.K.down, 1)}` : "—", "%"],
        ["Дараалал (буулгах цэгт)", r2 ? nf(r2.LqSim, 2) : "—", RN.H], [(ug ? "Өргөлтийн" : "Тээрмийн") + " дутагдал", r2 ? nf(r2.starveH, 2) : "—", "ц/хон"], [(ug ? "Бункер" : "Овоолго") + " min / дундаж / max", r2 ? (ug ? `${nf(r2.smin, 0)} / ${nf(r2.smean, 0)} / ${nf(r2.smax, 0)} т` : `${nf(r2.smin / 1000, 1)} / ${nf(r2.smean / 1000, 1)} / ${nf(r2.smax / 1000, 1)} мян. т`) : "—"],
        ["Саад", r2 ? RN[(lastR || r2).bott] : "—"], ["OEE = A × P × Q (" + RN.P + ")", r2 ? `${nf(r2.OEE.A, 3)} × ${nf(r2.OEE.P, 3)} × ${r2.OEE.Q} = ${nf(r2.OEE.v * 100, 1)} %` : "—"],
        ["M/M/1 шалгалт: ρ, L_q (онол / сим)", r2 ? `ρ ${nf(r2.rho, 2)} · ${Number.isFinite(r2.Lq) ? nf(r2.Lq, 2) : "∞"} / ${nf(r2.LqSim, 2)}` : "—"], ...(ug ? [["Скипийн мөчлөг / өргөх чадал", `${nf(cur.hc, 0)} с / ${nf(cur.D, 0)} т/ц`]] : []),
        ["Загварын хугацаа", `${nf(sim.S.t / 86400, 2)} / ${cur.days} хон`]];
    },
    busy: () => run || !!(reps && !reps.done),
    snap: () => ({ scen, lastR: lastR ? { m: lastR.m, s: lastR.s, h: lastR.h, n: lastR.n, bott: lastR.bott, crU: lastR.crU, starve: lastR.starve, oee: lastR.oee, nReq: lastR.nReq } : null, seed }),
    load(s) { if (!s) return; seed = +s.seed || 1; newSim(); scen = s.scen || []; lastR = s.lastR || null; setChart(); drawBoard(); },
    dispose() { K.dispose(); },
  };
  return I;
};

/* ======================= ahs — Жолоочгүй автосамосвал (AHS) ======================= */
// Физик метрээр (x, z хавтгай, ψ — +x-ээс +z рүү), диорама 1 дм = 25 м. Унадаг дугуйн кинематик загвар 50 Гц.
const AS = 0.04, WB = 6.5, DMAX = 35 * D2R;
const AMU = { dry: { n: "Хуурай (μ 0.55)", mu: 0.55 }, wet: { n: "Нойтон (μ 0.35)", mu: 0.35 }, ice: { n: "Мөстэй (μ 0.17)", mu: 0.17 } };
const AVIS = { clr: { n: "Цэлмэг", k: 1 }, dust: { n: "Тоос", k: 0.45 }, snow: { n: "Цасан шуурга", k: 0.35 } };
const AOBS = { none: { n: "Байхгүй" }, lv: { n: "Зогссон хөнгөн тэрэг", sz: 1.9 }, rock: { n: "Унасан чулуу 0.5 м", sz: 0.5 }, ped: { n: "Зам хөндлөн гарах хүн", sz: 1.0 } };
const RES02 = 2 * Math.tan(0.2 * D2R); // LiDAR-ын босоо нягтрал (2 туяа)
function aStop(v, mu, G, tr, loaded) { const th = Math.atan(G / 100), a = Math.min(GR * (mu * Math.cos(th) + Math.sin(th)), (loaded ? 0.28 : 0.4) * GR); return a > 0 ? v * tr + v * v / (2 * a) : Infinity; }
function rrPath(cx, cz, hx, hz, r, rev) {
  const P = [];
  const c = [[cx + hx - r, cz + hz - r, 0], [cx - hx + r, cz + hz - r, Math.PI / 2], [cx - hx + r, cz - hz + r, Math.PI], [cx + hx - r, cz - hz + r, 1.5 * Math.PI]];
  for (let k = 0; k < 4; k++) { const [ox, oz, a0] = c[k], n = Math.ceil(r / AS * Math.PI / 2 / 1.5); for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI / 2; P.push([(ox + r * Math.cos(a)) / AS, (oz + r * Math.sin(a)) / AS]); }
    const [nx, nz, b0] = c[(k + 1) % 4], ex = (ox + r * Math.cos(a0 + Math.PI / 2)), ez = (oz + r * Math.sin(a0 + Math.PI / 2)), fx = nx + r * Math.cos(b0), fz = nz + r * Math.sin(b0), m = Math.max(1, Math.ceil(Math.hypot(fx - ex, fz - ez) / AS / 1.5)); for (let i = 0; i < m; i++) P.push([(ex + (fx - ex) * i / m) / AS, (ez + (fz - ez) * i / m) / AS]); }
  if (rev) P.reverse();
  const n = P.length, cum = new Float64Array(n + 1), hd = new Float64Array(n); for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; cum[i + 1] = cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]); hd[i] = Math.atan2(b[1] - a[1], b[0] - a[0]); }
  const L = cum[n];
  return { P, cum, hd, n, L, at(s) { s = ((s % L) + L) % L; let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; } const a = P[lo], b = P[(lo + 1) % n], f = (s - cum[lo]) / ((cum[lo + 1] - cum[lo]) || 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, hd[lo], lo]; },
    near(x, z, i0) { let bi = i0, bd = Infinity; for (let k = -40; k <= 40; k++) { const i = ((i0 + k) % n + n) % n, d = (P[i][0] - x) ** 2 + (P[i][1] - z) ** 2; if (d < bd) { bd = d; bi = i; } } const a = P[bi], b = P[(bi + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], ll = dx * dx + dz * dz || 1, f = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / ll, 0, 1), px = a[0] + dx * f, pz = a[1] + dz * f, h = hd[bi]; return { i: bi, s: cum[bi] + f * Math.sqrt(ll), e: (x - px) * -Math.sin(h) + (z - pz) * Math.cos(h), h }; },
    hAt(s) { s = ((s % L) + L) % L; let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; } return hd[lo]; },
    kap(s) { const a = this.hAt(s), b = this.hAt(s + 6); let d = b - a; d = ((d + Math.PI) % TAU + TAU) % TAU - Math.PI; return Math.abs(d) / 6; } };
}

MI.ahs = (X) => {
  const K = kit(), YB = basePlate(X, 15.2, 6.8, 0.22, "#6b5b49"), Y = YB + 0.004, mr = rng(321);
  const ground = Bx(K, X.mat("#a08a6e", { r: 1 }), 15.2, 0.01, 6.8, 0, Y, 0); X.g.add(ground);
  const PA = rrPath(-2.2, 0, 4.6, 2.3, 1.5, false), PB = rrPath(3.8, 0, 2.9, 1.6, 1.1, true), PS = [PA, PB];
  const ribbon = (Pp, w, c) => { const pts = Pp.P.map((q) => [q[0] * AS, Y + 0.008, q[1] * AS]); pts.push(pts[0]); return new T.Mesh(ribbonGeo(X, pts, w, null, 0.004), X.mat(c, { r: 0.95 })); };
  const rA = ribbon(PA, 0.5, "#5f574e"), rB = ribbon(PB, 0.5, "#5f574e"); X.g.add(rA, rB); X.tag(rA, "Тээврийн зам A (жолоочгүй самосвал №1, №3)"); X.tag(rB, "Тээврийн зам B (№2, №4)");
  // уулзварууд: хоёр замын огтлолцол (тоон хайлт)
  const Z = []; for (let i = 0; i < PA.n; i++) { const a = PA.P[i], b = PA.P[(i + 1) % PA.n]; for (let j = 0; j < PB.n; j++) { const c = PB.P[j], d = PB.P[(j + 1) % PB.n], den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]); if (Math.abs(den) < 1e-9) continue; const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den, u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den;
    if (t >= 0 && t < 1 && u >= 0 && u < 1) { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; if (!Z.some((q) => Math.hypot(q.x - x, q.z - z) < 20)) Z.push({ x, z, sA: PA.cum[i] + t * Math.hypot(b[0] - a[0], b[1] - a[1]), sB: PB.cum[j] + u * Math.hypot(d[0] - c[0], d[1] - c[1]), owner: -1, q: [] }); } } }
  const ZR = 25, zM = Z.map((z, k) => { const m = own(X, "#16a34a", { op: 0.35 }), d = Cy(K, m, ZR * AS, 0.012, z.x * AS, Y + 0.01, z.z * AS); X.g.add(d); X.tag(d, `Уулзвар Z${k + 1} — зөвшөөрлийн бүс (нэг удаад нэг самосвал)`); return m; });
  const mast = Cy(K, X.mat("#e5e7eb", { m: 0.5 }), 0.03, 1.6, -7.0, Y, -2.9); X.g.add(mast); const dish = new T.Mesh(K.hemi, X.mat("#f8fafc", { r: 0.3 })); dish.scale.set(0.16, 0.08, 0.16); dish.position.set(-7.0, Y + 1.62, -2.9); X.g.add(dish); X.tag(mast, "RTK GNSS суурь станц (засварын дохио)");
  // самосвалууд
  const TK = [0, 1, 2, 3].map((i) => { const t = truckM(X, K, { c: ["#f2b705", "#e8a317", "#f59e0b", "#eab308"][i] }); t.g.scale.setScalar(AS); X.add(t.g); X.tag(t.g, `Жолоочгүй самосвал №${i + 1} (RTK GNSS + IMU, LiDAR, радар, drive-by-wire)`);
    const lid = Cy(K, X.mat("#111827", { m: 0.4 }), 0.6, 0.7, 4.9, 6.0, -1.2, t.g); X.tag(lid, "LiDAR (эргэлдэх толгой)");
    const bm = own(X, "#16a34a", { op: 0.22 }), bub = new T.Mesh(K.box, bm); bub.renderOrder = 4; X.g.add(bub); X.tag(bub, "Аюулгүйн бөмбөлөг (урт ∝ v: зогсох зай + зай)");
    const rg = new T.BufferGeometry(), rp = new Float32Array(24 * 2 * 3), ri = []; for (let k = 0; k < 23; k++) { const a = k * 2; ri.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } rg.setAttribute("position", new T.BufferAttribute(rp, 3)); rg.setIndex(ri);
    const rm = new T.Mesh(rg, basic(X, { c: ["#38bdf8", "#a78bfa", "#22d3ee", "#c084fc"][i], op: 0.35, side: true })); rm.frustumCulled = false; X.g.add(rm); X.tag(rm, "Нөөцөлсөн замын хэсэг (permission)");
    const anc = new T.Object3D(); anc.position.set(0, 12, 0); t.g.add(anc); return { t, lid, bub, bm, rg, rp, rm, anc }; });
  const lidG = new T.BufferGeometry(), lidP = new Float32Array(31 * 6); lidG.setAttribute("position", new T.BufferAttribute(lidP, 3)); const lidL = new T.LineSegments(lidG, new T.LineBasicMaterial({ color: X.col("#22d3ee"), transparent: true, opacity: 0.6 })); lidL.frustumCulled = false; X.g.add(lidL); X.tag(lidL, "LiDAR-ын туяа (мэдрэх зай × харагдац)");
  const ring = new T.Mesh(K.tor, basic(X, { c: "#f43f5e", op: 0.7 })); X.g.add(ring); ring.visible = false; X.tag(ring, "Байршлын тодорхойгүй байдал (GNSS тасалдал)");
  const ob = { lv: pickupM(X, K), rock: new T.Mesh(K.rock, X.mat("#57534e", { r: 0.9, flat: true })), ped: personM(X, K) };
  ob.lv.scale.setScalar(AS * 1.2); ob.rock.scale.setScalar(0.06); ob.ped.scale.setScalar(AS * 2.2); for (const k in ob) { ob[k].visible = false; X.g.add(ob[k]); X.tag(ob[k], "Саад: " + AOBS[k].n); }
  const flash = new T.Mesh(K.sph, basic(X, { c: "#ef4444", op: 0.5, add: true })); flash.visible = false; X.g.add(flash);
  const lblE = X.label("", TK[0].anc, { cls: "big" }), lblO = X.label("", [0, 0, 0]), lblZ = Z.map((z) => X.label("", [z.x * AS, Y + 0.6, z.z * AS]));
  const ov = X.overlay({ title: "Төв удирдлага — зөвшөөрлийн зураг", w: 280, h: 160 });
  // төлөв
  let V = [], on = false, t = 0, spd = 1, obs = null, estop = false, gnss = 0, xte = [], stats = { near: 0, col: 0 }, lap = { t0: 0, last: null, s0: 0 }, cv = "stop", recd = null, gDist = 0, gErr = [0, 0], acc = 0;
  const P = () => X.p, mu = () => (AMU[P().surf] || AMU.dry).mu, visK = () => (AVIS[P().vis] || AVIS.clr).k, Rnom = () => +P().rng * visK(), loaded = () => P().pay !== "empty";
  function initV() {
    const n = +P().nT; V = [];
    for (let i = 0; i < n; i++) { const p = PS[i % 2], s0 = i < 2 ? 40 : p.L * 0.5, a = p.at(s0); V.push({ i, p, x: a[0], z: a[1], psi: a[2], v: 0, d: 0, dc: 0, ac: 0, ie: 0, idx: a[3], s: s0, e: 0, he: 0, perm: "", stop: false, wait: -1, trig: null, brk: false, hold: 0 }); }
    TK.forEach((o, i) => { o.t.g.visible = o.bub.visible = o.rm.visible = i < n; }); Z.forEach((z) => { z.owner = -1; z.q = []; });
  }
  function aMax(vv) { const th = Math.atan(+P().gr / 100); return Math.min(GR * (mu() * Math.cos(th) + Math.sin(th)), (loaded() ? 0.28 : 0.4) * GR); }
  function dStop(vv, trr) { return aStop(vv, mu(), +P().gr, trr ?? +P().lat, loaded()); }
  const detR = (sz) => Math.min(Rnom(), sz / RES02);
  function vSafe(R, trr) { let lo = 0, hi = 30; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (dStop(m, trr) + 5 <= R) lo = m; else hi = m; } return lo; }
  function spawn() { const k = P().obs; if (k === "none") { X.note("Саадын төрлийг сонго", true); return; } const v0 = V[0]; obs = { k, s: v0.s + 7 + +P().od, sz: AOBS[k].sz, seen: false, tSeen: 0, hit: false, done: false, lat: k === "ped" ? -14 : 0, dmin: Infinity }; for (const q in ob) ob[q].visible = q === k; lblO.show(true); X.note(`${AOBS[k].n} — ${P().od} м өмнө (мэдрэх зай ${nf(detR(obs.sz), 0)} м, зогсох зай ${nf(dStop(v0.v), 0)} м)`); X.step(3); }
  function stepV(o, h, idx) {
    const pr = P(), vmax = +pr.vmax / 3.6, p = o.p; let ex = o.x, ez = o.z, ep = o.psi;
    if (idx === 0 && gnss > 0) { ex += gErr[0]; ez += gErr[1]; }
    const nr = p.near(ex, ez, o.idx); o.idx = nr.i; o.s = nr.s; o.e = nr.e; let he = nr.h - ep; he = ((he + Math.PI) % TAU + TAU) % TAU - Math.PI; o.he = he;
    let dcmd;
    if (pr.ctl === "stan") { const fx = ex + WB * Math.cos(ep), fz = ez + WB * Math.sin(ep), nf2 = p.near(fx, fz, o.idx); let h2 = nf2.h - ep; h2 = ((h2 + Math.PI) % TAU + TAU) % TAU - Math.PI; dcmd = h2 - Math.atan(2.5 * +pr.k * nf2.e / (1 + o.v)); }
    else { const ld = +pr.k * o.v + 4, tg = p.at(o.s + ld), dx = tg[0] - ex, dz = tg[1] - ez, lx = dx * Math.cos(ep) + dz * Math.sin(ep), ly = -dx * Math.sin(ep) + dz * Math.cos(ep), al = Math.atan2(ly, lx); dcmd = Math.atan(2 * WB * Math.sin(al) / ld); }
    o.dc = clamp(dcmd, -DMAX, DMAX); const dd = clamp((o.dc - o.d) / 0.3, -25 * D2R, 25 * D2R); o.d = clamp(o.d + dd * h, -DMAX, DMAX);
    // хурдны төлөвлөлт: муруйлт, бөмбөлөг, уулзвар, саад, GNSS
    let vt = vmax; const alat = Math.min(0.2 * GR, 0.7 * mu() * GR); for (let q = 10; q <= 60; q += 10) { const kk = p.kap(o.s + q); if (kk > 1e-4) vt = Math.min(vt, Math.sqrt(2 * 0.6 * GR * 0.25 * q + alat / kk)); } vt = Math.min(vt, Math.sqrt(alat / Math.max(p.kap(o.s), 1e-4)));
    const aSv = 0.12 * GR; let lead = Infinity; V.forEach((q) => { if (q !== o && q.p === p) { const g = ((q.s - o.s) % p.L + p.L) % p.L - 15; if (g < lead) lead = g; } }); o.bub = dStop(o.v) + 15; if (lead < o.bub + 20) vt = Math.min(vt, Math.sqrt(Math.max(0, 2 * aSv * (lead - 12)))); o.lead = lead;
    o.perm = ""; for (let k = 0; k < Z.length; k++) { const zz = Z[k], sz = p === PA ? zz.sA : zz.sB, dEnt = ((sz - ZR - o.s - 7) % p.L + p.L) % p.L, past = ((o.s - 7 - (sz + ZR)) % p.L + p.L) % p.L;
      const inside = dEnt > p.L - 2 * ZR - 14; if (zz.owner === o.i && !inside && past < p.L / 2 && past > 0 && dEnt > 2 * ZR) { zz.owner = -1; }
      if (dEnt < dStop(o.v) + 40 && !inside) { if (zz.owner === -1 && (zz.q.length === 0 || zz.q[0] === o.i)) { zz.owner = o.i; zz.q = zz.q.filter((q) => q !== o.i); } else if (zz.owner !== o.i && !zz.q.includes(o.i)) zz.q.push(o.i);
        if (zz.owner !== o.i) { vt = Math.min(vt, Math.sqrt(Math.max(0, 2 * aSv * (dEnt - 4)))); o.perm = `хүлээж Z${k + 1}`; } else o.perm = `зөвшөөрсөн Z${k + 1}`; }
      else if (zz.owner === o.i) o.perm = `Z${k + 1} дотор`; }
    if (idx === 0 && gnss > 0 && 0.015 * gDist + 0.1 > 1.5) { vt = 0; o.perm = "GNSS: тодорхойгүй > зам — зогсолт"; }
    // саад: LiDAR илрүүлэлт → хоцрогдол → яаралтай тоормос
    let aBr = null; if (idx === 0 && obs && !obs.done) { const df = ((obs.s - o.s - 7) % p.L + p.L) % p.L, inLane = Math.abs(obs.lat) < 3; obs.dist = df; obs.dmin = Math.min(obs.dmin, df);
      if (!obs.seen && inLane && df <= detR(obs.sz)) { obs.seen = true; obs.tSeen = t; obs.dSeen = df; obs.vSeen = o.v; }
      if (obs.seen && t - obs.tSeen >= +P().lat) aBr = aMax(o.v);
      if (df < 0.5 || df > p.L - 30) { if (o.v > 0.3 && !obs.hit && inLane) { obs.hit = true; obs.vHit = o.v; stats.col++; flash.visible = true; flash.position.set(o.x * AS, Y + 0.2, o.z * AS); flash.scale.setScalar(0.4); conclude(); } } }
    if (estop) aBr = aMax(o.v);
    if (!on && !estop) vt = 0;
    const gs = GR * Math.sin(Math.atan(+pr.gr / 100)); let a; if (aBr != null) a = -aBr; else { const ev = vt - o.v; o.ie = clamp(o.ie + ev * h, -3, 3); a = clamp(0.8 * ev + 0.15 * o.ie + gs, -aSv * (ev < -3 ? 2 : 1) + gs, 0.6 + gs); } // PI + налуугийн урьдчилсан нөхөлт
    o.ac += (a - o.ac) * Math.min(1, h / (aBr != null ? 0.15 : 0.5)); const aEff = aBr != null ? -aBr : o.ac - gs; o.v = Math.max(0, o.v + aEff * h);
    // хөндлөн гулсалт: v²κ > μg
    let yaw = o.v * Math.tan(o.d) / WB; const lat = o.v * Math.abs(yaw); if (lat > mu() * GR) { yaw *= mu() * GR / lat; o.slip = true; } else o.slip = false;
    o.psi += yaw * h; o.x += o.v * Math.cos(o.psi) * h; o.z += o.v * Math.sin(o.psi) * h;
    if (idx === 0 && gnss > 0) { gDist += o.v * h; const m = 0.015 * gDist; gErr[0] = m * Math.cos(o.psi + 1.2 + 0.3 * Math.sin(t * 0.3)); gErr[1] = m * Math.sin(o.psi + 1.2 + 0.3 * Math.sin(t * 0.3)); }
  }
  function conclude() {
    if (!obs || obs.done) return; const o = V[0], dS = obs.dSeen;
    if (obs.hit) X.result(`<b>МӨРГӨЛДӨВ</b> (${nf(obs.vHit * 3.6, 1)} км/ц): «${AOBS[obs.k].n}»-ийг ${obs.seen ? nf(dS, 0) + " м-т илрүүлсэн" : "илрүүлээгүй"}, харин ${nf(obs.vSeen ? obs.vSeen * 3.6 : o.v * 3.6, 0)} км/ц-аас зогсох зай d = v·t<sub>r</sub> + v²/(2g(μcosθ ± sinθ)) = ${nf(dStop(obs.vSeen || o.v), 0)} м. Мэдрэх зай (харагдац, саадын хэмжээ) ${nf(detR(obs.sz), 0)} м → аюулгүй хурд ≤ <b>${nf(vSafe(detR(obs.sz)) * 3.6, 0)} км/ц</b>.`);
    else X.result(`Зогсов: саадаас <b>${nf(obs.dmin, 1)} м</b> зайтай (${obs.dmin < 5 ? "ойрын осол (near-miss)" : "аюулгүй"}). Илрүүлсэн зай ${nf(dS, 0)} м @ ${nf(obs.vSeen * 3.6, 0)} км/ц, хоцрогдол ${P().lat} с, зогсох зай ${nf(dStop(obs.vSeen), 0)} м.`);
    if (!obs.hit && obs.dmin < 5) stats.near++; obs.done = true; on = false; X.act("go", { n: "Үргэлжлүүлэх", icon: "play" }); recd = { v: obs.vSeen ?? o.v, d: dStop(obs.vSeen ?? o.v), R: detR(obs.sz), res: obs.hit ? "Мөргөлдсөн" : obs.dmin < 5 ? "Ойрын осол" : "Зогссон" }; record(); X.step(3);
  }
  function rms() { if (!xte.length) return 0; return Math.sqrt(xte.reduce((a, b) => a + b[1] * b[1], 0) / xte.length); }
  function record() { const r2 = recd || { v: +P().vmax / 3.6, d: dStop(+P().vmax / 3.6), R: Rnom(), res: dStop(+P().vmax / 3.6) + 5 <= Rnom() ? "Аюулгүй (тооцоо)" : "Аюултай (тооцоо)" }; X.row([+(r2.v * 3.6).toFixed(1), mu(), +P().gr, +r2.d.toFixed(1), +r2.R.toFixed(0), r2.res, +rms().toFixed(2)]); recd = null; }
  function setChart() {
    if (cv === "stop") { const ser = [], lines = [{ y: +Rnom().toFixed(0), n: `мэдрэх зай ${nf(Rnom(), 0)} м (${(AVIS[P().vis] || AVIS.clr).n})`, c: "#0891b2" }];
      X.chartCfg({ x: "Хурд, км/ц", y: "Зогсох зай, м", type: "line", xr: [0, 60], yr: [0, Math.max(60, Rnom() * 1.3)], series: Object.values(AMU).map((m, i) => ({ n: m.n.split(" ")[0] + ` (${P().gr} %)`, c: ["#16a34a", "#2563eb", "#7c3aed"][i] })), lines });
      Object.values(AMU).forEach((m, i) => { const pts = []; for (let v = 0; v <= 60; v += 2) { const d = aStop(v / 3.6, m.mu, +P().gr, +P().lat, loaded()); pts.push([v, Number.isFinite(d) ? +Math.min(d, 999).toFixed(1) : 999]); } X.plotSet(i, pts); });
      const vs = vSafe(Rnom()) * 3.6; X.chartCfg({ lines: lines.concat([{ x: +vs.toFixed(1), n: `v_max аюулгүй ${nf(vs, 0)} км/ц`, c: "#dc2626" }]) }); }
    else { X.chartCfg({ x: "Хугацаа, с", y: "Хөндлөн хазайлт, м", type: "line", xr: null, yr: [-3, 3], series: [{ n: "№1 хазайлт e", c: "#e11d48" }, { n: "Жолооны өнцөг δ/10, °", c: "#94a3b8" }], lines: [{ y: 1.5, n: "эгнээний нөөц", c: "#f59e0b" }, { y: -1.5, c: "#f59e0b" }] }); X.plotSet(0, xte); X.plotSet(1, xte.map((q) => [q[0], q[2]])); }
  }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H, sx = (x) => 8 + (x * AS + 7.4) / 14.8 * (W - 16), sz = (z) => 8 + (z * AS + 3.2) / 6.4 * (H - 36);
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); c.lineWidth = 3;
    PS.forEach((p, k) => { c.strokeStyle = k ? "#6d28d9" : "#0369a1"; c.beginPath(); p.P.forEach((q, i) => (i ? c.lineTo(sx(q[0]), sz(q[1])) : c.moveTo(sx(q[0]), sz(q[1])))); c.closePath(); c.stroke(); });
    Z.forEach((z, k) => { c.fillStyle = z.owner < 0 ? "#16a34a" : z.q.length ? "#dc2626" : "#f59e0b"; c.beginPath(); c.arc(sx(z.x), sz(z.z), 7, 0, TAU); c.fill(); c.fillStyle = "#fff"; c.font = "700 9px system-ui"; c.fillText(`Z${k + 1}${z.owner >= 0 ? " №" + (z.owner + 1) : ""}`, sx(z.x) + 8, sz(z.z) - 6); });
    V.forEach((o) => { c.fillStyle = o.i === 0 ? "#facc15" : "#e2e8f0"; c.beginPath(); c.arc(sx(o.x), sz(o.z), 4, 0, TAU); c.fill(); });
    if (obs && !obs.done) { const a = PA.at(obs.s); c.fillStyle = "#ef4444"; c.fillRect(sx(a[0]) - 3, sz(a[1]) - 3, 6, 6); }
    c.fillStyle = estop ? "#dc2626" : "#334155"; c.fillRect(8, H - 24, 90, 18); c.fillStyle = "#fff"; c.font = "800 11px system-ui"; c.fillText(estop ? "E-STOP ИДЭВХТЭЙ" : "E-stop бэлэн", 12, H - 11); c.fillText(gnss > 0 ? `GNSS тасарсан ${nf(gnss, 0)} с` : "RTK fix", 110, H - 11);
  }
  const g6 = gate(6), g4 = gate(4);
  const I = {
    title: "Уурхайн автомат удирдлага: жолоочгүй автосамосвал — зам дагах удирдлага, саад илрүүлэх, аюулгүйн бүс, зогсох зай",
    goal: "Жолоочгүй автосамосвалын <b>зам дагах удирдлага</b> (pure pursuit / Stanley)-ын параметрийг тохируулж хөндлөн хазайлтыг багасгах; LiDAR/радарын мэдрэх зай, хурд, замын үрэлтээс <b>зогсох зай, аюулгүйн бүс</b>-ийг тооцоолж саад (хөнгөн тэрэг, чулуу, хүн) илрэхэд мөргөлдөхгүй зогсох нөхцөлийг шалгах; уулзварын зөвшөөрлийн удирдлага, GNSS тасалдлын нөлөө, жолоочтой горимтой бүтээмжийн харьцуулалтыг судлах.",
    kit: ["Автомат удирдлагатай самосвалын загвар (RTK GNSS + IMU, LiDAR, радар, drive-by-wire)", "Төв удирдлагын систем (замын зураг, зөвшөөрлийн бүс)", "Хөнгөн тэрэгний ойртолт мэдрэгч (V2X таг)", "Аваарын алсын зогсоолтын товч", "Туршилтын талбай"],
    theory: "<p><b>Унадаг дугуйн кинематик загвар:</b> ẋ = v·cos ψ, ẏ = v·sin ψ, ψ̇ = v·tan δ/L. <b>Pure pursuit:</b> δ = atan(2L·sin α/l<sub>d</sub>), урагш харах зай l<sub>d</sub> = k·v + l<sub>0</sub> (богино → хэлбэлзэл, урт → булан тайрах). <b>Stanley:</b> δ = ψ<sub>e</sub> + atan(k·e/(k<sub>s</sub> + v)). Хурдыг PI удирдлага + налуугийн урьдчилсан нөхөлтөөр.</p>" +
      "<p><b>Зогсох зай:</b> d = v·t<sub>r</sub> + v²/(2g·(μ·cos θ ± sin θ)) (t<sub>r</sub> системийн хоцрогдол 0.3–0.8 с; μ хуурай 0.55, нойтон 0.35, мөс 0.15–0.2; уруудахад «−»). Шаардлагатай мэдрэх зай R<sub>det</sub> ≥ d + нөөц; тоос/цасанд LiDAR-ын зай ×0.3–0.6 буурна; жижиг саадыг (чулуу) ойроос л илрүүлнэ.</p>" +
      "<p><b>Аюулгүйн бөмбөлөг</b> урт ∝ v; <b>зөвшөөрөлд суурилсан эгнээ:</b> самосвал өөрт нөөцөлсөн замын хэсгийг эзэмшинэ; уулзварыг FIFO/давуу эрхээр олгоно → гацаанаас сэргийлнэ. <b>GNSS тасалдал:</b> IMU/одометрийн алдаа ≈ замын 1–2 % → тодорхойгүй байдал эгнээний нөөцөөс хэтэрвэл зогсоно.</p>" +
      "<p><b>Бүтээмж:</b> ээлж солилт, завсарлагагүй (+ ~500–700 ц/жил), тогтвортой хурд; ашиглалт +15–20 %, дугуйн насжилт +, түлш −5–10 % (AHS ашигладаг уурхайн тайлангаар).</p>",
    safety: "Автомат бүсэд зөвшөөрөлгүй хүн, машин орохгүй; бүх хөнгөн тэрэг ойртолтын таг, аваарын зогсоолттой байх; системийн саатал, мэдрэгчийн бохирдлыг ээлж бүр шалгах; гар удирдлагад шилжүүлэх журам.",
    steps: ["Замын тэнхлэг, хурдны хязгаарыг тодорхойлно", "Зам дагах удирдлагын урагш харах зай/өсгөлтийг тохируулж хөндлөн хазайлтыг хэмжинэ", "Хурд, үрэлт, налуугаар зогсох зайг тооцоолж мэдрэх зайтай тулгана", "Саад гаргаж зогсолтыг туршина", "Уулзварт хоёр самосвалын зөвшөөрлийг ажиглана", "GNSS тасалдал, тоосжилтын нөхцөлд аюулгүй хурдыг тогтооно"],
    params: [
      { k: "ctl", n: "Зам дагах удирдлага", opts: [["pp", "Pure pursuit"], ["stan", "Stanley"]], v: "pp" },
      { k: "k", n: "Урагш харах өсгөлт k", u: "с", min: 0.2, max: 3, step: 0.05, v: 1 },
      { k: "vmax", n: "Хамгийн их хурд", u: "км/ц", min: 10, max: 60, step: 1, v: 40 },
      { k: "surf", n: "Гадаргуу", opts: Object.entries(AMU).map(([k, v]) => [k, v.n]), v: "dry" },
      { k: "gr", n: "Налуу (туршилтын хэсэг, + өгсүүр)", u: "%", min: -10, max: 10, step: 0.5, v: 0 },
      { k: "rng", n: "Мэдрэгчийн зай", u: "м", min: 30, max: 250, step: 5, v: 120 },
      { k: "vis", n: "Харагдац", opts: Object.entries(AVIS).map(([k, v]) => [k, v.n]), v: "clr" },
      { k: "lat", n: "Системийн хоцрогдол t_r", u: "с", min: 0.1, max: 1.5, step: 0.05, v: 0.5 },
      { k: "obs", n: "Саад", opts: Object.entries(AOBS).map(([k, v]) => [k, v.n]), v: "lv" },
      { k: "od", n: "Саадын зай (гаргах үед)", u: "м", min: 20, max: 250, step: 5, v: 90 },
      { k: "gt", n: "GNSS тасалдлын хугацаа", u: "с", min: 0, max: 60, step: 1, v: 20 },
      { k: "nT", n: "Самосвалын тоо", u: "", min: 1, max: 4, step: 1, v: 2 },
      { k: "pay", n: "Ачаа", opts: [["loaded", "Ачаатай"], ["empty", "Хоосон"]], v: "loaded" },
      { k: "spd", n: "Хурдасгал", opts: [["1", "×1"], ["2", "×2"], ["4", "×4"]], v: "1" },
      { k: "cv", n: "График", opts: [["stop", "Зогсох зай – хурд"], ["xte", "Хөндлөн хазайлт – хугацаа"]], v: "stop" },
    ],
    actions: [{ k: "go", n: "Автомат горим эхлүүлэх", pri: true, icon: "play" }, { k: "obs", n: "Саад гаргах", icon: "alert" }, { k: "gnss", n: "GNSS тасалдал", icon: "wifi" }, { k: "es", n: "Аваарын зогсоолт (алсаас)", icon: "stop" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "man", n: "Жолоочтойтой харьцуулах", icon: "chart" }],
    chart: { x: "Хурд, км/ц", y: "Зогсох зай, м", type: "line", series: [{ n: "Хуурай" }, { n: "Нойтон" }, { n: "Мөс" }] },
    cols: ["Хурд, км/ц", "μ", "Налуу, %", "Зогсох зай, м", "Мэдрэх зай, м", "Үр дүн", "Хазайлт RMS, м"],
    view: { pos: [0, 9.5, 11.5], target: [0, 0.2, 0.3] },
    reset() { on = false; estop = false; gnss = 0; gDist = 0; obs = null; xte = []; t = 0; stats = { near: 0, col: 0 }; lap = { t0: 0, last: null, s0: 0 }; spd = +P().spd || 1; cv = P().cv || "stop"; for (const k in ob) ob[k].visible = false; flash.visible = false; lblO.show(false); initV(); setChart(); X.result(null); X.clearRows(); X.act("go", { n: "Автомат горим эхлүүлэх", icon: "play" }); ov.show(true); },
    onParam(k, v) { if (k === "spd") { spd = +v; return; } if (k === "cv") { cv = v; setChart(); return; } if (k === "nT") { initV(); } if (k === "k" || k === "ctl") { xte = []; X.step(1); } setChart(); if (["vmax", "surf", "gr", "rng", "vis", "lat"].includes(k)) { X.step(2); const vs = vSafe(Rnom()) * 3.6; if (+P().vmax > vs) X.note(`v_max ${P().vmax} км/ц > аюулгүй ${nf(vs, 0)} км/ц — мэдрэх зайдаа зогсож чадахгүй!`, true); } },
    onAction(k) {
      if (k === "go") { on = !on; if (on) estop = false; X.act("go", { n: on ? "Түр зогсоох" : "Үргэлжлүүлэх", icon: on ? "pause" : "play" }); X.step(0); }
      else if (k === "obs") { if (!on) { on = true; X.act("go", { n: "Түр зогсоох", icon: "pause" }); } flash.visible = false; spawn(); }
      else if (k === "gnss") { const d = +P().gt || 20; gnss = d; gDist = 0; X.note(`GNSS тасарлаа ${d} с — IMU/одометрээр (алдаа ≈ замын 1.5 %)`); X.step(5); }
      else if (k === "es") { estop = !estop; if (estop) { on = false; X.act("go", { n: "Автомат горим эхлүүлэх", icon: "play" }); } X.note(estop ? "АЛСЫН АВААРЫН ЗОГСООЛТ — бүх самосвал зогсоно" : "E-stop цуцлав", estop); }
      else if (k === "rec") record();
      else if (k === "man") {
        const o = V[0], lapT = lap.last || PA.L / Math.max(3, (+P().vmax / 3.6) * 0.85), tl = 180, pay = loaded() ? 220 : 220, tphA = pay * 3600 / (lapT + tl), hA = 6500 * 0.92, hM = 5900 * 0.78;
        const vM = Math.min(+P().vmax / 3.6, vSafe(Rnom(), 1.2)), dM = dStop(vM, 1.2), lapM = lapT * 1.08;
        let wl = 0, wh = 30; for (let q = 0; q < 40; q++) { const m = (wl + wh) / 2; if (aStop(m, AMU.ice.mu, +P().gr, +P().lat, loaded()) + 5 <= +P().rng * AVIS.dust.k) wl = m; else wh = m; }
        X.result(`AHS: тойрог ${nf(lapT, 0)} с (${nf(PA.L, 0)} м), ${nf(tphA, 0)} т/ц, жилд ≈ ${nf(hA, 0)} ажлын ц → <b>${nf(tphA * hA / 1e6, 2)} сая т</b>. Жолоочтой: хариу үйлдэл 1.2 с (зогсох зай ${nf(dM, 0)} м, аюулгүй хурд ${nf(vM * 3.6, 0)} км/ц), хурдны хэлбэлзэл +8 %, ээлж солилт/завсарлага → ${nf(hM, 0)} ц → <b>${nf(pay * 3600 / (lapM + tl) * hM / 1e6, 2)} сая т</b>. ` +
          `Ялгаа ${nfs(100 * (tphA * hA / (pay * 3600 / (lapM + tl) * hM) - 1), 0)} % — хурдаас биш <b>тогтвортой байдал, ажлын цагаас</b> гардаг; тоос + мөстэй замд (мэдрэх зай ${nf(+P().rng * AVIS.dust.k, 0)} м, μ ${AMU.ice.mu}) ${wl * 3.6 < +P().vmax ? `AHS-ийн аюулгүй хурд ${nf(wl * 3.6, 0)} км/ц хүртэл буурна` : `тохируулсан ${P().vmax} км/ц хурд аюулгүй хэвээр (хязгаар ${nf(wl * 3.6, 0)} км/ц)`}.`); X.step(5);
      }
    },
    tick(dt) {
      const h = 0.02, n = Math.min(12, Math.round(dt * spd / h)); for (let k = 0; k < n; k++) { t += h; V.forEach((o, i) => stepV(o, h, i)); if (gnss > 0) { gnss -= h; if (gnss <= 0) { gnss = 0; gDist = 0; gErr = [0, 0]; X.note("GNSS (RTK fix) сэргэв"); } } }
      // хойд ба урд самосвалын мөргөлдөөн (бөмбөлөг ажиллаагүй үед)
      const o0 = V[0]; if (!o0) return;
      if (on && g6(dt)) { xte.push([+t.toFixed(1), +o0.e.toFixed(3), +(o0.d * R2D / 10).toFixed(2)]); if (xte.length > 400) xte.shift(); if (cv === "xte") { X.plotSet(0, xte); X.plotSet(1, xte.map((q) => [q[0], q[2]])); } if (o0.s < lap.s0 - PA.L / 2) { if (lap.t0) lap.last = t - lap.t0; lap.t0 = t; } lap.s0 = o0.s; }
      if (obs && !obs.done && obs.seen && o0.v < 0.05) conclude();
      if (obs && obs.k === "ped" && !obs.done && on) obs.lat = Math.min(14, obs.lat + 1.4 * dt * spd);
      V.forEach((o, i) => { const v = TK[i]; v.t.g.position.set(o.x * AS, Y, o.z * AS); v.t.g.rotation.y = -o.psi; v.t.roll((v.t._d = (v.t._d || 0) + o.v * dt * spd)); v.lid.rotation.y += dt * 12; v.t.setLoad(loaded() ? 1 : 0, "#7b6a5d");
        const L = Math.max(0.6, o.bub || 20) * AS, cx = o.x + Math.cos(o.psi) * (7 + (o.bub || 20) / 2), cz = o.z + Math.sin(o.psi) * (7 + (o.bub || 20) / 2); v.bub.position.set(cx * AS, Y + 0.12, cz * AS); v.bub.scale.set(L, 0.2, 8 * AS); v.bub.rotation.y = -o.psi;
        v.bm.color.copy(X.col(o.lead < o.bub ? "#dc2626" : o.perm.startsWith("хүлээж") ? "#f59e0b" : "#16a34a"));
        const res = Math.max(20, (o.perm.startsWith("зөвшөөрсөн") ? o.bub + 60 : o.bub)); for (let q = 0; q < 24; q++) { const a = o.p.at(o.s + 7 + q / 23 * res), nx = -Math.sin(a[2]) * 4, nz = Math.cos(a[2]) * 4; v.rp.set([(a[0] + nx) * AS, Y + 0.02, (a[1] + nz) * AS, (a[0] - nx) * AS, Y + 0.02, (a[1] - nz) * AS], q * 6); } v.rg.attributes.position.needsUpdate = true; });
      Z.forEach((z, k) => { zM[k].color.copy(X.col(z.owner < 0 ? "#16a34a" : z.q.length ? "#dc2626" : "#f59e0b")); setL(lblZ[k], `Z${k + 1}: ${z.owner < 0 ? "чөлөөтэй" : "№" + (z.owner + 1)}${z.q.length ? " · хүлээж: " + z.q.map((q) => "№" + (q + 1)).join(",") : ""}`); });
      // LiDAR туяа (№1): саадад тусвал богиносно
      const Rv = Rnom(), hd0 = o0.psi; let hitD = Infinity, hitA = 0; if (obs && !obs.done) { const a = PA.at(obs.s), nx = -Math.sin(a[2]), nz = Math.cos(a[2]), ox = a[0] + nx * obs.lat, oz = a[1] + nz * obs.lat; hitD = Math.hypot(ox - o0.x, oz - o0.z) - 7; hitA = Math.atan2(oz - o0.z, ox - o0.x) - hd0;
        const q = ob[obs.k]; q.position.set(ox * AS, Y, oz * AS); q.rotation.y = -a[2] + (obs.k === "ped" ? Math.PI / 2 : 0); lblO.pos = [ox * AS, Y + 0.6, oz * AS]; setL(lblO, `${AOBS[obs.k].n}: ${nf(obs.dist, 0)} м${obs.seen ? " · ИЛРҮҮЛСЭН" : ""}`); }
      const fx = o0.x + Math.cos(hd0) * 7, fz = o0.z + Math.sin(hd0) * 7; for (let r = 0; r < 31; r++) { const a = (r / 30 - 0.5) * 70 * D2R; let d = Rv; if (Math.abs(((a - hitA + Math.PI) % TAU + TAU) % TAU - Math.PI) < 0.05 && hitD < detR(obs?.sz || 2) && hitD > 0) d = hitD; lidP.set([fx * AS, Y + 0.25, fz * AS, (fx + Math.cos(hd0 + a) * d) * AS, Y + 0.05, (fz + Math.sin(hd0 + a) * d) * AS], r * 6); } lidG.attributes.position.needsUpdate = true;
      ring.visible = gnss > 0; if (gnss > 0) { const sg = (0.015 * gDist + 0.1) * AS * 3 + 0.3; ring.position.set(o0.x * AS, Y + 0.05, o0.z * AS); ring.scale.set(sg, 0.4, sg); }
      if (flash.visible) { flash.scale.multiplyScalar(1 + dt * 1.5); if (flash.scale.x > 1.2) flash.visible = false; }
      const ttc = obs && !obs.done && o0.v > 0.1 ? obs.dist / o0.v : Infinity; setL(lblE, `№1 · ${nf(o0.v * 3.6, 1)} км/ц · δ ${nfs(o0.d * R2D, 1)}° · e ${nfs(o0.e, 2)} м${o0.slip ? " · ГУЛСАЛТ" : ""}${Number.isFinite(ttc) ? ` · TTC ${nf(ttc, 1)} с` : ""}`);
      if (g4(dt)) drawOv();
    },
    read() {
      const o = V[0]; if (!o) return []; const d = dStop(o.v), R = obs ? detR(obs.sz) : Rnom(), ttc = obs && !obs.done && o.v > 0.1 ? obs.dist / o.v : Infinity;
      return [["Хурд / жолооны өнцөг", `${nf(o.v * 3.6, 1)} км/ц / ${nfs(o.d * R2D, 1)}°`], ["Хөндлөн / чиглэлийн алдаа", `${nfs(o.e, 2)} м / ${nfs(o.he * R2D, 1)}°`], ["Хазайлт RMS", nf(rms(), 3), "м"],
        ["Зогсох зай / мэдрэх зай", `${Number.isFinite(d) ? nf(d, 1) : "∞"} / ${nf(R, 0)}`, d + 5 <= R ? "м (нөөц " + nf(R - d, 0) + " м)" : "м ⚠ ХҮРЭЛЦЭХГҮЙ"], ["Аюулгүй дээд хурд", nf(vSafe(Rnom()) * 3.6, 0), "км/ц"], ["Мөргөлдөх хугацаа TTC", Number.isFinite(ttc) ? nf(ttc, 1) : "—", "с"],
        ["Зөвшөөрөл (№1)", o.perm || "чөлөөтэй зам"], ["Байршлын тодорхойгүй байдал", gnss > 0 ? nf(0.015 * gDist + 0.1, 2) + " м (GNSS тасарсан)" : "0.02 м (RTK)"],
        ["Тойргийн хугацаа / бүтээмж", lap.last ? `${nf(lap.last, 0)} с / ${nf(220 * 3600 / (lap.last + 180), 0)} т/ц` : "—"], ["Ойрын осол / мөргөлдөөн", `${stats.near} / ${stats.col}`]];
    },
    busy: () => on,
    snap: () => ({ stats, rows: null }),
    load(s) { if (!s) return; stats = s.stats || stats; },
    dispose() { lidG.dispose(); lidL.material.dispose(); TK.forEach((o) => { o.rg.dispose(); o.bm.dispose(); }); zM.forEach((m) => m.dispose()); ov.el.remove(); K.dispose(); },
  };
  return I;
};

/* ======================= green — Тээврийн нүүрстөрөгчгүйжүүлэлт: дизель / троллей / BEV / BEV+троллей / IPCC ======================= */
const GOPT = {
  dsl: { n: "Дизель (суурь хувилбар)", s: "Дизель", c: "#78716c" },
  tro: { n: "Троллей туслалттай (дизель-цахилгаан)", s: "Троллей", c: "#2563eb" },
  bev: { n: "Батарейт цахилгаан (BEV, суурин цэнэглэлт)", s: "BEV", c: "#0d9488" },
  bet: { n: "BEV + троллей (динамик цэнэглэлт)", s: "BEV+Тр", c: "#7c3aed" },
  ipcc: { n: "IPCC — уурхай доторх бутлуур + конвейер", s: "IPCC", c: "#ea580c" },
};
const GK = Object.keys(GOPT);
// Жишээ (illustrative) коэффициентууд — эх сурвалжаар шалгаж тохируулна
const G_LHV = 35.8, G_EDT = 0.36, G_CO2D = 2.68, G_CO2U = 0.5, G_ETR = 0.83, G_EBW = 0.86, G_EGB = 0.893, G_ERG = 0.65, G_ECV = 0.85, G_FCV = 0.12, G_CR = 1.5;
const SOC_HI = 0.9, SOC_LO = 0.2, G_EFR = 0.03, G_BAT$ = 500, G_BLIFE = 5000, G_IDLE = 0.016, G_KWHL = G_LHV / 3.6, G_CVA = 16 * D2R;
const GCAP = { 220: { tr: 5.0, mnt: 110 }, 290: { tr: 6.5, mnt: 140 } };
const crf = (i, n) => (i > 0 ? (i * (1 + i) ** n) / ((1 + i) ** n - 1) : 1 / n);
// ачаатай чиглэлийн замын хэсгүүд (haulRun-ийн формат)
function greenRoute(p, ipcc) {
  if (ipcc) return [{ n: "Ачих талбай", d: 300, G: 0, RR: 3, lim: 25 }, { n: "Ёроолын зам → IPCC", d: 700, G: 0, RR: 2.5, lim: 40 }, { n: "Бутлуурын ойролт", d: 150, G: 0, RR: 3, lim: 20 }];
  return [{ n: "Ачих талбай", d: 300, G: 0, RR: 3, lim: 25 }, { n: "Налуу зам", d: +p.H / (+p.G / 100), G: +p.G, RR: 2, lim: 40, ramp: 1 },
    { n: "Мөрийн зам", d: Math.max(50, +p.Lf * 1000), G: 0, RR: 2, lim: 50 }, { n: "Бутлуурын ойролт", d: 150, G: 0, RR: 3, lim: 25 }];
}
// greenCalc(p, key) — нэг хувилбарын мөчлөгийн энерги, түлш/цахилгаан, CO₂, парк, CAPEX, TCO; SOC/чадлын мөр (буулгах цэгээс эхэлнэ)
function greenCalc(p, key, over = {}) {
  p = Object.assign({}, p, over); key = key || p.opt;
  const tk = HT[p.pay] || HT[220], gc = GCAP[tk.pay] || GCAP[220], T0 = +p.amb, A = +p.A * 1e6, ir = +p.dr / 100, H = +p.H, J = 1 / 3.6e6;
  const ipcc = key === "ipcc", bat = key === "bev" || key === "bet", tro = key === "tro" || key === "bet";
  const kWh = +p.bat, mB = bat ? Math.max(0, kWh / 0.11 - 0.045 * tk.me * 1000) : 0; // батарейн систем 0.11 кВт·ц/кг, хасагдах хөдөлгүүр/сав ≈ 4.5 % хоосон жин
  const pay = tk.pay - mB / 1000, mE = tk.me * 1000 + mB, mL = mE + pay * 1000;
  const kc = 1 - 0.009 * Math.max(0, -T0), etaD = G_EDT / (1 + 0.002 * Math.max(0, -T0)), Ph = bat ? 0.6 * Math.max(0, 10 - T0) : 0;
  const P = bat ? tk.P : tk.P * derate(T0), Ptr = tk.P * 2.1;
  const base = greenRoute(p, ipcc), segs = base.map((s) => (tro && s.ramp ? Object.assign({}, s, { P: Ptr, lim: 28, tr: 1 }) : s)), back = base.slice().reverse().map((s) => Object.assign({}, s, { G: -s.G }));
  const L = haulRun(segs, { m: mL, wd: mL * tk.wl, mu: 0.6, P, Pr: tk.Pr }), E = haulRun(back, { m: mE, wd: mE * 0.5, mu: 0.6, P, Pr: tk.Pr }), ok = L.ok && E.ok, tFix = TSP + TLD + TDU;
  let Wd = 0, Wt = 0, Wb = 0, Bk = 0, tIdle = tFix, Eup = 0, Edn = 0;
  L.seg.forEach((s, k) => { Eup += s.Ew * J; }); E.seg.forEach((s) => { Edn += s.Ew * J; });
  const all = L.seg.map((s, k) => [s, segs[k]]).concat(E.seg.map((s, k) => [s, back[k]]));
  for (const [s, S] of all) { const w = s.Ew * J, b = s.Eb * J; Bk += b; if (S.tr) { Wt += w; tIdle += s.t; } else if (bat) Wb += w; else { Wd += w; if (w < b) tIdle += s.t; } }
  const fD = bat ? 0 : (Wd * 3.6) / (etaD * G_LHV) + (G_IDLE * tk.P * tIdle) / 3600;
  // мөрийн загвар: буулгасны дараа (SOC_HI) → хоосон буух → ачих → ачаатай өгсөх
  const tr = { pw: [], tl: [], soc: [] }, cap = kWh * kc, Pdc = bat && tro ? Math.min(G_CR * kWh, 0.5 * Ptr) : 0;
  let x = 0, soc = SOC_HI, smin = SOC_HI, Edyn = 0, lostR = 0, rgB = 0;
  const run = (st, S) => {
    const n = Math.max(1, Math.ceil(st.d / 60)), dt = st.t / n, dx = st.d / n / 1000, pw = st.t > 0 ? (st.Ew - st.Eb) / st.t / 1000 : 0, w = (st.Ew * J) / n, b = (st.Eb * J) / n, pl = S.tr && st.t > 0 ? st.Ew / st.t / 1000 / G_ETR : 0;
    for (let k = 0; k < n; k++) {
      x += dx; let pLine = pl;
      if (bat) {
        let dE = (-Ph * dt) / 3600;
        if (S.tr) { const ch = Math.max(0, Math.min((Pdc * dt / 3600) * 0.95, (0.95 - soc) * cap - dE)); dE += ch; Edyn += ch; pLine += ch / 0.95 / (dt / 3600) / G_EGB * 0.95; }
        else { dE += -w / G_EBW + G_ERG * b; rgB += G_ERG * b; }
        soc += dE / cap; if (soc > 0.95) { lostR += (soc - 0.95) * cap; soc = 0.95; } smin = Math.min(smin, soc);
      }
      tr.pw.push([+x.toFixed(3), Math.round(pw)]); tr.tl.push([+x.toFixed(3), Math.round(pLine)]); if (bat) tr.soc.push([+x.toFixed(3), +(soc * 100).toFixed(1)]);
    }
  };
  if (bat) tr.soc.push([0, SOC_HI * 100]); tr.pw.push([0, 0]); tr.tl.push([0, 0]);
  E.seg.forEach((s, k) => run(s, back[k]));
  if (bat) { soc -= (Ph * (TSP + TLD)) / 3600 / cap; tr.soc.push([+x.toFixed(3), +(soc * 100).toFixed(1)]); } tr.pw.push([+x.toFixed(3), 0]); tr.tl.push([+x.toFixed(3), 0]);
  L.seg.forEach((s, k) => run(s, segs[k]));
  const Ech = bat ? Math.max(0, (SOC_HI - soc) * cap) : 0, Pch = Math.min(+p.chg * 1000, G_CR * kWh), tCh = Ech > 0.5 ? (Ech / (Pch * 0.95)) * 3600 : 0, feas = !bat || smin >= SOC_LO - 1e-6;
  const tChV = Ech > 0.5 ? Math.max(0, tCh - TDU) + 60 : 0, Tc = ok ? L.t + E.t + tFix + tChV : Infinity;
  const eG = Wt / G_ETR + (bat ? (Edyn + Ech) / G_EGB : 0), Lc = ipcc ? H / Math.sin(G_CVA) / 1000 + +p.Lf : 0, eCv = ipcc ? (0.002725 * H) / G_ECV + G_FCV * Lc : 0;
  const fpt = fD / pay, ept = eG / pay + eCv, ren = +p.ren / 100, EFe = +p.EF * (1 - ren) + G_EFR * ren;
  const co2 = fpt * (G_CO2D + G_CO2U) + ept * EFe, co2t = fpt * G_CO2D, fin = fpt * G_KWHL + ept;
  const av = key === "dsl" || ipcc ? 0.85 : key === "tro" ? 0.86 : 0.88, Hop = 8760 * av * 0.8, tph1 = (pay * 3600) / Tc, N = Math.ceil(A / (tph1 * Hop)), Th = A / tph1, trips = A / pay;
  const chH = (trips * (tCh + 60)) / 3600, nC = bat && Ech > 0.5 ? Math.ceil(chH / (Hop * 0.75)) : 0, cU = nC ? chH / (nC * Hop) : 0, efcD = bat ? ((Ech + Edyn) / kWh) * (trips / N / 365) : 0;
  const truck = gc.tr * (bat ? 1.08 : 1) + (tro ? 0.35 : 0) + (bat ? (kWh * G_BAT$) / 1e6 : 0), Lr = ipcc ? 0 : H / (+p.G / 100) / 1000;
  const infra = (tro ? 3.0 * Lr + 6 : 0) + (nC ? nC * (0.35 * +p.chg + 0.4) + 4 : 0) + (ipcc ? 45 + 6 * Lc : 0), capex = N * truck + infra;
  const kCap = ((N * truck * crf(ir, 10) + infra * crf(ir, 20)) * 1e6) / A, kEn = fpt * +p.dP + ept * +p.eP;
  const kMnt = (Th * gc.mnt * (bat ? 0.7 : tro ? 0.9 : 1)) / A + (ipcc ? 0.02 * Lc + 0.05 : 0), kBat = bat ? ((Ech + Edyn) * trips * G_BAT$) / G_BLIFE / A : 0;
  const kLab = (Th * OPER$) / A + (ipcc ? 2e6 / A : 0), kC = (+p.cP * co2) / 1000, tco = kCap + kEn + kMnt + kBat + kLab + kC;
  return { key, tk, pay, mB, mE, mL, kc, Ph, P, Ptr, segs, back, L, E, ok, tFix, Wd, Wt, Wb, Bk, Eup, Edn, rg: bat ? rgB : 0, lostR, fD, tr, cap, Pdc, Edyn, Ech, Pch, tCh, tChV, smin, socEnd: soc, feas, Tc, eG, Lc, eCv,
    fpt, ept, EFe, co2, co2t, fin, Hop, tph1, N, Th, trips, nC, cU, efcD, truck, infra, capex, kCap, kEn, kMnt, kBat, kLab, kC, tco, tco0: tco - kC, kt: co2 * +p.A, bat, tro, ipcc };
}
// дизельтэй тэнцэх сүлжээний EF ба нүүрстөрөгчийн үнэ
function greenBE(c, d) {
  const ef = c.ept > 1e-6 ? (d.co2 - c.fpt * (G_CO2D + G_CO2U)) / c.ept : NaN, dC = d.co2 - c.co2;
  return { ef, cp: dC > 1e-6 ? ((c.tco0 - d.tco0) * 1000) / dC : NaN, dC };
}

MI.green = (X) => {
  const K = kit(), YB = basePlate(X, 15.2, 7.2, 0.22, "#5a4632");
  const Hv = 1.5, XA = -3.6, XB = 2.6, ZU = 1.4, ZD = 0.85, TS = 0.04;
  let c = null, cs = {}, cD = null, cv = "co2", spd = 30, run = false, tC = 0, trips = 0, pu = 0, swept = false, cmpd = false, socL = SOC_HI;
  const rY = (x) => Hv * clamp((x - XA) / (XB - XA), 0, 1);
  const bench = (h) => { const q = (Math.floor((h / Hv) * 5 + 1e-6) / 5) * Hv; return lerp(h, q + (h - q) * 0.25, 0.7); };
  const hf = (x, z) => {
    const pw = Hv * smo((x - 2.0) / 1.4); let h;
    if (z < 0.55) h = Math.max(bench(pw), rY(x) * (1 - smo((0.55 - z) / 0.8)));
    else if (z <= 1.7) h = Math.max(pw, rY(x));
    else h = Math.max(pw, lerp(rY(x), Hv, smo((z - 1.7) / 0.7)));
    if (x < -6.9) h = Math.max(h, 0.6 * Hv * smo((-6.9 - x) / 0.5));
    if (z < -3.05 && x < 2) h = Math.max(h, 0.5 * Hv * smo((-3.05 - z) / 0.45));
    return h;
  };
  // газрын гадарга
  const terr = terrainM(X, 15.2, 7.2, 96, 46); terr.set(hf, (x, z, y) => mix("#7a6650", "#ae9a76", y / Hv)); X.add(terr.mesh, 0, YB + 0.002, 0); X.tag(terr.mesh, `Ил уурхай: ёроол → налуу зам → дээд мөр (гүн H — параметрээр)`);
  // зам: ачаатай (өгсөх эгнээ — троллей) ба хоосон (буух эгнээ)
  const LPp = [[-6.0, 0, 1.2], [-4.4, 0, ZU], [XA, 0, ZU], [XB, Hv, ZU], [3.3, Hv, ZU], [4.0, Hv, 1.9], [4.5, Hv, 2.0], [5.0, Hv, 2.0]], LBK = [2, 3, 6, 7];
  const EPp = [[5.0, Hv, 2.0], [4.6, Hv, 2.75], [4.0, Hv, 2.6], [3.3, Hv, ZD], [XB, Hv, ZD], [XA, 0, ZD], [-4.6, 0, 0.8], [-5.6, 0, 0.95], [-6.0, 0, 1.2]], EBK = [1, 4, 5, 8];
  const IPp = [[-6.0, 0, 1.2], [-6.3, 0, 0.4], [-5.9, 0, -1.0], [-5.6, 0, -1.6]], IBK = [1, 2, 3], IEp = IPp.slice().reverse(), IEBK = [1, 2, 3];
  const PL = path3(LPp), PE = path3(EPp), PI = path3(IPp), PIE = path3(IEp);
  const roadM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), roadGeos = [];
  const dense = (pth) => { const out = [], n = Math.max(2, Math.ceil(pth.len / 0.08)); for (let i = 0; i <= n; i++) { const q = pth.at((pth.len * i) / n); out.push([q[0], q[1] + YB, q[2]]); } return out; };
  [[PL, "#5d554c"], [PE, "#6b6258"], [PI, "#6b6258"]].forEach(([pth, col]) => { const pts = dense(pth), g = ribbonGeo(X, pts, 0.42, pts.map(() => col), 0.02); roadGeos.push(g); const m = new T.Mesh(g, roadM); m.receiveShadow = true; X.g.add(m); X.tag(m, "Тээврийн зам (өгсөх эгнээ — троллейн шугамтай, буух эгнээ — хоосон)"); });
  // экскаватор, бутлуурууд, түлшний агуулах
  const shv = shovelM(X, K); shv.g.scale.setScalar(0.045); X.add(shv.g, -6.85, YB, 0.6, 0.35); X.tag(shv.g, "Экскаватор (ачилтын цэг, уурхайн ёроол)");
  const cr = crusherM(X, K); cr.g.scale.setScalar(0.055); X.add(cr.g, 5.65, YB + Hv, 2.0, Math.PI); X.tag(cr.g, "Анхдагч бутлуур (дээд мөр) — самосвалын хувилбарууд энд буулгана");
  const ipc = crusherM(X, K, { c: "#c2410c" }); ipc.g.scale.setScalar(0.045); X.add(ipc.g, -4.95, YB, -2.3, 0); X.tag(ipc.g, "Уурхай доторх хагас зөөврийн бутлуур (IPCC)");
  const mTank = X.mat("#e2e8f0", { m: 0.4, r: 0.35 });
  [-0.95, -1.3].forEach((z) => { const tnk = new T.Mesh(K.cylX, mTank); tnk.scale.set(0.7, 0.12, 0.12); tnk.position.set(-6.35, YB + 0.14, z); X.g.add(tnk); X.tag(tnk, "Дизель түлшний агуулах (2.68 кг CO₂/л шаталт + ≈ 0.5 кг/л олборлолт-тээвэр)"); });
  // троллейн шугам (өгсөх эгнээ): тулгуур, консол, 2 утас (DC ±)
  const mPole = X.mat("#94a3b8", { m: 0.6, r: 0.35 }), PH = 0.27;
  for (let x = XA - 0.15; x <= XB + 0.35; x += 0.62) { const y = YB + rY(x); Cy(K, mPole, 0.022, PH + 0.08, x, y, ZU + 0.34, X.g); const arm = Bx(K, mPole, 0.03, 0.03, 0.46, x, y + PH + 0.05, ZU + 0.12, X.g); X.tag(arm, "Троллейн шугамын тулгуур, консол (1800–2600 В DC)"); }
  const wireM = new T.LineBasicMaterial({ color: X.col("#1f2937") }), wireG = new T.BufferGeometry();
  { const v = []; for (const dz of [-0.07, 0.07]) { const x0 = XA - 0.3, x1 = XB + 0.5; v.push(x0, YB + rY(x0) + PH, ZU + dz, XA, YB + PH, ZU + dz, XA, YB + PH, ZU + dz, XB, YB + Hv + PH, ZU + dz, XB, YB + Hv + PH, ZU + dz, x1, YB + Hv + PH, ZU + dz); }
    wireG.setAttribute("position", new T.Float32BufferAttribute(v, 3)); }
  const wires = new T.LineSegments(wireG, wireM); X.g.add(wires); X.tag(wires, "Троллейн утас (контакт шугам) — пантограф өргөгдсөн самосвал цахилгаанаар өгсөнө");
  // дэд станц, салхин турбин, нарны цахилгаан станц
  const sub = new T.Group(); sub.position.set(5.3, YB + Hv, -0.5); X.g.add(sub);
  { const mT = X.mat("#64748b", { m: 0.5, r: 0.4 }), mI = X.mat("#cbd5e1", { r: 0.3 }); Bx(K, X.mat("#9ca3af", { r: 0.9 }), 1.1, 0.03, 0.8, 0, 0.015, 0, sub);
    [-0.25, 0.25].forEach((x) => { Bx(K, mT, 0.3, 0.26, 0.22, x, 0.16, -0.12, sub); for (let i = 0; i < 3; i++) Cy(K, mI, 0.018, 0.14, x - 0.08 + i * 0.08, 0.29, -0.12, sub); });
    Bx(K, X.mat("#e5e7eb", { r: 0.5 }), 0.36, 0.2, 0.22, 0, 0.13, 0.22, sub);
    for (const [w, d, x, z] of [[1.1, 0.012, 0, 0.4], [1.1, 0.012, 0, -0.4], [0.012, 0.8, 0.55, 0], [0.012, 0.8, -0.55, 0]]) Bx(K, X.mat("#a3a3a3", { m: 0.6 }), w, 0.12, d, x, 0.08, z, sub); }
  X.tag(sub, "Дэд станц (110/35 кВ → шулуутгагч 2.6 кВ DC троллей, цэнэглэгчийн тэжээл)");
  const turb = []; [[6.8, 0.3], [7.05, 1.8], [6.05, 3.05]].forEach(([x, z]) => { const t = turbineM(X, K); t.g.scale.setScalar(0.013); X.add(t.g, x, YB + Hv, z, -Math.PI / 2); X.tag(t.g, "Салхин турбин (Говийн салхи — сэргээгдэх эрчим хүчний PPA)"); turb.push(t); });
  const pvN = 40, pv = new T.InstancedMesh(K.box, X.mat("#1e3a5f", { m: 0.5, r: 0.25 }), pvN);
  for (let i = 0; i < pvN; i++) { const col = i % 8, row = Math.floor(i / 8); _p.set(4.95 + col * 0.32, YB + Hv + 0.1, -3.2 + row * 0.34); _e.set(-0.6, 0, 0); _q.setFromEuler(_e); _s.set(0.3, 0.015, 0.22); _m4.compose(_p, _q, _s); pv.setMatrixAt(i, _m4); }
  pv.instanceMatrix.needsUpdate = true; X.g.add(pv); X.tag(pv, "Нарны цахилгаан станц (PV) — сэргээгдэх хувь ↑ → сүлжээний EF ↓");
  // цахилгаан дамжуулах шугам: PV/турбин → дэд станц → троллей, цэнэглэгч
  const plM = new T.LineBasicMaterial({ color: X.col("#475569") }), plG = new T.BufferGeometry();
  { const pts = [[6.4, -1.8], [5.3, -0.5], [6.8, 0.3], [5.3, -0.5], [7.05, 1.8], [5.3, -0.5], [5.3, -0.5], [3.4, 1.9], [3.4, 1.9], [XB + 0.35, ZU + 0.34], [5.3, -0.5], [5.05, 3.1]], v = [];
    pts.forEach(([x, z]) => v.push(x, YB + Hv + 0.32, z)); plG.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    [[3.4, 1.9], [4.4, 0.7], [6.0, -1.2]].forEach(([x, z]) => Cy(K, mPole, 0.02, 0.34, x, YB + Hv, z, X.g)); }
  const pline = new T.LineSegments(plG, plM); X.g.add(pline);
  // цэнэглэх станц (BEV)
  const chg = new T.Group(); chg.position.set(5.05, YB + Hv, 3.1); X.g.add(chg);
  Bx(K, X.mat("#e2e8f0", { r: 0.4 }), 0.24, 0.34, 0.2, 0, 0.17, 0, chg); Bx(K, X.mat("#0f766e", { r: 0.4 }), 0.25, 0.06, 0.21, 0, 0.3, 0, chg);
  Cy(K, mPole, 0.02, 0.5, -0.18, 0, 0, chg); Bx(K, mPole, 0.5, 0.025, 0.025, -0.4, 0.5, -0.05, chg); Cy(K, X.mat("#111827"), 0.008, 0.2, -0.62, 0.3, -0.05, chg);
  const chB = beacon(X, K, 0.04); chB.position.set(0, 0.38, 0); chg.add(chB); X.tag(chg, "Хурдан цэнэглэгч (MW) — аюулгүйн зай, батарейн галын журам");
  // конвейер (IPCC): налуу хэсэг хананы дагуу + мөр дээрх хэсэг, нөөцийн овоо
  const [bcv, bctx] = canvas(256, 32); bctx.fillStyle = "#1f2937"; bctx.fillRect(0, 0, 256, 32); const br = rng(77);
  for (let i = 0; i < 60; i++) { bctx.fillStyle = mix("#6b5e50", "#9a8a78", br()); bctx.beginPath(); bctx.arc(br() * 256, 6 + br() * 20, 2 + br() * 4, 0, TAU); bctx.fill(); }
  const beltT = ctex(bcv); beltT.wrapS = T.RepeatWrapping; const beltM = new T.MeshStandardMaterial({ map: beltT, roughness: 0.9 }), cvGeos = [];
  const mTr = X.mat("#57534e", { m: 0.5, r: 0.5 }), legG = new T.Group(); X.g.add(legG);
  const conv = (x0, y0, x1, y1, z) => {
    const L = Math.hypot(x1 - x0, y1 - y0), g = new T.Group(); g.position.set(x0, y0, z); g.rotation.z = Math.atan2(y1 - y0, x1 - x0); X.g.add(g);
    Bx(K, mTr, L, 0.07, 0.22, L / 2, -0.06, 0, g); Bx(K, mTr, L, 0.03, 0.015, L / 2, 0.02, 0.1, g); Bx(K, mTr, L, 0.03, 0.015, L / 2, 0.02, -0.1, g);
    const pg = new T.PlaneGeometry(L, 0.17); pg.rotateX(-Math.PI / 2); const uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * L / 0.5); cvGeos.push(pg);
    const belt = new T.Mesh(pg, beltM); belt.position.set(L / 2, 0.012, 0); g.add(belt); X.tag(belt, "Туузан конвейер (IPCC) — өргөлтийн энерги m·g·H/η + үрэлт ≈ 0.1–0.25 кВт·ц/(т·км)");
    for (let s = 0.3; s < L; s += 0.6) { const f = s / L, x = lerp(x0, x1, f), y = lerp(y0, y1, f) - 0.1, yb = YB + hf(x, z); if (y - yb > 0.02) Cy(K, mTr, 0.022, y - yb, x, yb, z, legG); }
    return g;
  };
  conv(-4.45, YB + 0.38, 3.25, YB + Hv + 0.3, -2.35); conv(3.25, YB + Hv + 0.3, 4.05, YB + Hv + 0.3, -2.35);
  const pile = new T.Mesh(K.cone, X.mat("#8b7d6b", { r: 1, flat: true })); pile.scale.set(0.42, 0.34, 0.42); pile.position.set(4.35, YB + Hv, -2.35); X.g.add(pile); X.tag(pile, "Бутлагдсан хүдрийн нөөцийн овоо");
  // самосвалууд (дизель / троллей / BEV / BEV+троллей): идэвхтэй нь хөдөлнө, бусад нь зогсоол дээр
  const TR = { dsl: truckM(X, K), tro: truckM(X, K, { panto: true, c: "#f59e0b" }), bev: truckM(X, K, { bev: true, c: "#e2e8f0" }), bet: truckM(X, K, { bev: true, panto: true, c: "#c4b5fd" }) };
  const PARK = { dsl: [-6.4, 0, -0.35, 0.2], tro: [3.0, Hv, 3.15, 0], bev: [4.6, Hv, 2.75, 2.1], bet: [6.0, Hv, 1.1, Math.PI / 2] };
  const TRN = { dsl: "Дизель-цахилгаан хөтлөгчтэй самосвал", tro: "Троллей туслалттай самосвал (пантограф)", bev: "Батарейт самосвал (BEV)", bet: "BEV + троллей самосвал (динамик цэнэглэлт)" };
  for (const k in TR) { TR[k].g.scale.setScalar(TS); X.g.add(TR[k].g); X.tag(TR[k].g, TRN[k]); }
  const anc = new T.Object3D(); X.g.add(anc);
  // Sankey маягийн энергийн урсгалын сум, CO₂ тоолуур
  const hub = [-0.6, YB + 3.0, 0.9], ARW = [
    { k: "dsl", n: "Дизель", c: "#a16207", from: [-6.35, YB + 0.5, -1.1], to: hub },
    { k: "grid", n: "Сүлжээ (нүүрс)", c: "#475569", from: [5.3, YB + Hv + 0.55, -0.5], to: hub },
    { k: "ren", n: "Сэргээгдэх", c: "#16a34a", from: [6.4, YB + Hv + 0.9, -1.2], to: hub },
    { k: "work", n: "Ашигтай ажил (дугуйд)", c: "#2563eb", from: hub, to: [0.6, YB + Hv * 0.75 + 0.45, ZU] },
    { k: "loss", n: "Алдагдал", c: "#dc2626", from: hub, to: [-0.9, YB + 4.1, -0.6] },
  ].map((a) => { const m = X.mat(a.c, { e: a.c, ei: 0.35, r: 0.5 }), sh = new T.Mesh(K.cyl, m), hd = new T.Mesh(K.cone, m); X.g.add(sh); X.g.add(hd); X.tag(sh, "Энергийн урсгал (Sankey): өргөн ∝ кВт·ц/т"); return Object.assign(a, { sh, hd, lb: X.label("", [0, 0, 0]) }); });
  const hubS = new T.Mesh(K.sph, X.mat("#0f172a", { r: 0.4 })); hubS.scale.setScalar(0.09); hubS.position.set(hub[0], hub[1], hub[2]); X.g.add(hubS);
  const lblHub = X.label("", [hub[0], hub[1] + 0.28, hub[2]]);
  const _a = new T.Vector3(), _b = new T.Vector3(), _v = new T.Vector3();
  function arrow(a, val) {
    const r = val > 0.005 ? 0.018 + 0.03 * Math.sqrt(val) : 0; a.sh.visible = a.hd.visible = r > 0; if (!r) { a.lb.set(""); return; }
    _a.set(a.from[0], a.from[1], a.from[2]); _b.set(a.to[0], a.to[1], a.to[2]); _v.subVectors(_b, _a); const len = _v.length(), hl = Math.min(0.18 + r, len * 0.4); _v.divideScalar(len);
    seg(a.sh, _a.x, _a.y, _a.z, _b.x - _v.x * hl, _b.y - _v.y * hl, _b.z - _v.z * hl); a.sh.scale.x = a.sh.scale.z = r;
    a.hd.position.set(_b.x - _v.x * hl, _b.y - _v.y * hl, _b.z - _v.z * hl); a.hd.quaternion.setFromUnitVectors(UP, _v); a.hd.scale.set(r * 2, hl, r * 2);
    a.lb.pos = [(_a.x + _b.x) / 2, (_a.y + _b.y) / 2 + 0.2, (_a.z + _b.z) / 2]; a.lb.set(`${a.n}: ${nf(val, 2)} кВт·ц/т`);
  }
  const CO2P = { dsl: [-6.35, YB + 1.0, -1.1], tro: [-0.5, YB + 1.35, ZU + 0.4], bev: [5.05, YB + Hv + 0.75, 3.1], bet: [3.0, YB + Hv + 0.75, 3.15], ipcc: [-3.2, YB + 0.95, -2.2] };
  const lblCO = {}; GK.forEach((k) => { lblCO[k] = X.label("", CO2P[k]); });
  const lblT = X.label("", anc, { cls: "big" });
  // самбар: CO₂ ба TCO хувилбараар (бүлэглэсэн багана)
  const brd = board(X, 3.6, 1.9, { y: 0.22, px: 1024 }); X.add(brd.g, -1.4, YB + hf(-1.4, -3.42), -3.42); X.tag(brd.g, "Хувилбаруудын харьцуулалт: CO₂ (кг/т) ба TCO ($/т)");
  function drawBoard() {
    brd.scr.set((g, W, H) => {
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H); txt(g, "Хувилбаруудын харьцуулалт (жишээ утга)", 24, 30, { f: F(26, 800) });
      txt(g, `EF ${nf(+X.p.EF, 2)} кг/кВт·ц · сэргээгдэх ${X.p.ren} % · CO₂ үнэ ${X.p.cP} $/т · H ${X.p.H} м · ${X.p.A} сая т/жил`, 24, 62, { f: F(17, 600), c: "#475569" });
      const pan = [["CO₂, кг/т", "co2", 0], ["TCO, $/т", "tco", 1]];
      pan.forEach(([tt, f, j]) => {
        const x0 = 70 + j * (W / 2), y0 = 110, w = W / 2 - 100, h = H - 180, mx = Math.max(...GK.map((k) => cs[k][f])) * 1.15 || 1, bw = w / GK.length;
        txt(g, tt, x0, y0 - 14, { f: F(19, 800) }); g.strokeStyle = "#cbd5e1"; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0, y0 + h); g.lineTo(x0 + w, y0 + h); g.stroke();
        GK.forEach((k, i) => { const v = cs[k][f], bh = (v / mx) * h, x = x0 + i * bw + bw * 0.15; g.fillStyle = GOPT[k].c; g.globalAlpha = k === X.p.opt ? 1 : 0.55; g.fillRect(x, y0 + h - bh, bw * 0.7, bh); g.globalAlpha = 1;
          txt(g, nf(v, 2), x + bw * 0.35, y0 + h - bh - 12, { f: F(16, 700), a: "center" }); txt(g, GOPT[k].s + (cs[k].feas ? "" : " ⚠"), x + bw * 0.35, y0 + h + 18, { f: F(15, k === X.p.opt ? 800 : 600), a: "center" }); });
        if (f === "co2") { const yd = y0 + h - (cs.dsl.co2 / mx) * h; g.setLineDash([8, 6]); g.strokeStyle = "#78716c"; g.beginPath(); g.moveTo(x0, yd); g.lineTo(x0 + w, yd); g.stroke(); g.setLineDash([]); }
      });
    });
  }
  // замын хэсэг → дүрсийн зам (s бодит, м → дүрсийн урт)
  let segI = 0;
  const vis = (pth, bk, sg, s) => { let a = 0; for (let i = 0; i < sg.length; i++) { const d = sg[i].d; if (s <= a + d || i === sg.length - 1) { segI = i; const f = clamp((s - a) / d, 0, 1); return lerp(i ? pth.cum[bk[i - 1]] : 0, pth.cum[bk[i]], f); } a += d; } return 0; };
  function put(trk, pth, s) {
    const q = pth.at(s), x = q[0], y = q[1], z = q[2], h = q[3], q2 = pth.at(Math.min(pth.len, s + 0.06)), pit = s + 0.06 <= pth.len ? Math.atan2(q2[1] - y, Math.hypot(q2[0] - x, q2[2] - z)) : 0;
    trk.g.position.set(x, y + YB, z); trk.g.rotation.set(0, h, pit); anc.position.set(x, y + YB + 0.5, z);
  }
  const parkAll = () => { for (const k in TR) { const P0 = PARK[k]; TR[k].g.position.set(P0[0], P0[1] + YB, P0[2]); TR[k].g.rotation.set(0, P0[3], 0); TR[k].setLoad(0); TR[k].tip(0); TR[k].pan(0); } };
  const actK = () => (X.p.opt === "ipcc" ? "dsl" : X.p.opt);
  const socAt = (xk) => { const S = c.tr.soc; if (!S.length) return SOC_HI; let lo = 0, hi = S.length - 1; if (xk <= S[0][0]) return S[0][1] / 100; if (xk >= S[hi][0]) return S[hi][1] / 100; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m][0] <= xk) lo = m; else hi = m; } const f = (xk - S[lo][0]) / ((S[hi][0] - S[lo][0]) || 1); return lerp(S[lo][1], S[hi][1], f) / 100; };
  function refresh() {
    for (const k of GK) cs[k] = greenCalc(X.p, k); c = cs[X.p.opt] || cs.dsl; cD = cs.dsl;
    const ren = +X.p.ren / 100, eF = c.ept * (1 - ren), eR = c.ept * ren, wk = c.ipcc ? (c.Eup + c.Edn) / c.pay + 0.002725 * +X.p.H : (c.Eup + c.Edn - c.rg) / c.pay;
    const vals = { dsl: c.fpt * G_KWHL, grid: eF, ren: eR, work: Math.max(0, wk), loss: Math.max(0, c.fin - wk) };
    ARW.forEach((a) => arrow(a, vals[a.k])); setL(lblHub, `${GOPT[c.key].s}: ${nf(c.fin, 2)} кВт·ц/т эцсийн эрчим`);
    GK.forEach((k) => setL(lblCO[k], `${k === X.p.opt ? "▶ " : ""}${GOPT[k].s}: ${nf(cs[k].co2, 2)} кг CO₂/т${cs[k].feas ? "" : " ⚠"}`));
    wireM.color.copy(X.col(c.tro ? "#b45309" : "#1f2937")); drawBoard(); setChart();
    if (!run) { parkAll(); tC = 0; idle(); }
    if (!c.feas) X.note(`Батарей хүрэлцэхгүй: мөчлөгийн хамгийн бага SOC ${nf(c.smin * 100, 0)} % < ${SOC_LO * 100} % — багтаамжийг нэмэх, троллей ашиглах эсвэл замыг богиносгох`, true);
  }
  function idle() { const k = actK(), t = TR[k]; if (X.p.opt === "ipcc") put(t, PI, 0); else put(t, PL, 0); t.setLoad(0); t.tip(0); t.pan(0); setL(lblT, `${GOPT[X.p.opt].s} · мөчлөг ${nf(c.Tc / 60, 1)} мин · парк ${c.N}`); }
  function setChart() {
    if (!c) return; const ren = +X.p.ren / 100;
    if (cv === "co2" || cv === "cost") {
      X.chartCfg({ x: "Хувилбар", y: cv === "co2" ? "CO₂, кг/т (дээд урсгал орсон)" : "TCO, $/т", type: "line", xr: null, yr: null, lines: cv === "co2" ? [{ y: +cD.co2.toFixed(3), n: "Дизелийн түвшин", c: "#78716c" }] : [{ y: +cD.tco.toFixed(3), n: "Дизелийн TCO", c: "#78716c" }], series: [] });
      X.plotClear(); X.bars(GK.map((k) => [GOPT[k].s, +(cv === "co2" ? cs[k].co2 : cs[k].tco).toFixed(3), GOPT[k].c]));
    } else if (cv === "pw") {
      X.chartCfg({ x: "Мөчлөгийн зай (буулгасны дараа), км", y: "Чадал, кВт", type: "line", xr: null, yr: null, lines: [{ y: 0, n: "", c: "#94a3b8" }], series: [{ n: `Дугуйн чадал — ${GOPT[c.key].s} (+ зүтгэх / − тоормос)`, c: "#2563eb" }, { n: "Троллейн шугамаас авах чадал", c: "#f59e0b" }] });
      X.plotClear(); X.plotSet(0, c.tr.pw); X.plotSet(1, c.tr.tl);
    } else if (cv === "soc") {
      X.chartCfg({ x: "Мөчлөгийн зай (цэнэглэсний дараа), км", y: "Батарейн SOC, %", type: "line", xr: null, yr: [0, 100], lines: [{ y: SOC_LO * 100, n: "SOC доод хязгаар", c: "#dc2626" }, { y: SOC_HI * 100, n: "Цэнэглэлтийн дээд", c: "#16a34a" }], series: [{ n: "BEV (суурин цэнэглэлт)", c: GOPT.bev.c }, { n: "BEV + троллей", c: GOPT.bet.c }] });
      X.plotClear(); X.plotSet(0, cs.bev.tr.soc); X.plotSet(1, cs.bet.tr.soc);
    } else if (cv === "be") {
      X.chartCfg({ x: "Сүлжээний EF, кг CO₂/кВт·ц", y: "CO₂, кг/т", type: "line", xr: [0, 1.2], yr: null, lines: [{ x: +X.p.EF, n: "Одоогийн EF", c: "#0f172a" }], series: GK.map((k) => ({ n: GOPT[k].s, c: GOPT[k].c })) });
      X.plotClear(); GK.forEach((k, i) => { const q = cs[k], pts = []; for (let e = 0; e <= 1.2001; e += 0.1) pts.push([+e.toFixed(2), +(q.fpt * (G_CO2D + G_CO2U) + q.ept * (e * (1 - ren) + G_EFR * ren)).toFixed(3)]); X.plotSet(i, pts); });
    } else {
      X.chartCfg({ x: "Нүүрстөрөгчийн үнэ, $/т CO₂", y: "TCO, $/т", type: "line", xr: [0, 150], yr: null, lines: [{ x: +X.p.cP, n: "Одоогийн үнэ", c: "#0f172a" }], series: GK.map((k) => ({ n: GOPT[k].s, c: GOPT[k].c })) });
      X.plotClear(); GK.forEach((k, i) => { const q = cs[k], pts = []; for (let p = 0; p <= 150; p += 10) pts.push([p, +(q.tco0 + (p * q.co2) / 1000).toFixed(3)]); X.plotSet(i, pts); });
    }
  }
  const beTxt = (k) => { const b = greenBE(cs[k], cD); return `${GOPT[k].s}: EF* ${Number.isFinite(b.ef) ? nf(b.ef, 2) : "—"} кг/кВт·ц, CO₂ үнэ* ${Number.isFinite(b.cp) ? (b.cp <= 0 ? "≤ 0 (аль хэдийн хямд)" : nf(b.cp, 0) + " $/т") : "— (ялгарал буурахгүй)"}`; };
  function record(k = X.p.opt) { const q = cs[k]; X.row([GOPT[k].s + (q.feas ? "" : " ⚠"), +q.fin.toFixed(2), +q.fpt.toFixed(3), +q.co2.toFixed(2), q.nC ? `${q.N} (+${q.nC} цэнэглэгч)` : q.N, +q.capex.toFixed(0), +q.tco.toFixed(3)]); }
  const g8 = gate(8);
  const I = {
    title: "Уул уурхайн инновац: тээврийн нүүрстөрөгчгүйжүүлэлт — дизель, троллей, батарейт самосвал, конвейерийн эрчим хүч, CO₂, өртгийн харьцуулалт",
    goal: "Нэг мөчлөгийн <b>эрчим хүчний хэрэгцээг</b> замын профайлаар тооцоолж дизель, <b>троллей туслалттай</b>, <b>батарейт цахилгаан</b> самосвал, IPCC (бутлуур + конвейер) хувилбарын түлш/цахилгааны зарцуулалт, <b>CO₂ ялгарал</b>, 1 тонны нийт өртөг (TCO)-ийг харьцуулах; сүлжээний цахилгааны ялгарлын коэффициент, сэргээгдэх эрчим хүчний хувь, нүүрстөрөгчийн үнэ, хүйтний нөлөөнд мэдрэмжийн шинжилгээ хийх.",
    kit: ["Тээврийн энергийн загварчлалын программ", "Самосвалын техник үзүүлэлт (дизель-цахилгаан хөтлөгч)", "Троллейн шугамын параметр (1800–2600 В DC)", "Батарей (кВт·ц, C-rate), цэнэглэх станц", "Цахилгааны тариф, түлшний үнэ", "Ялгарлын коэффициентийн лавлах"],
    theory: "<p><b>Дугуйн энерги</b> хэсэг бүрт: E = m·g·(RR + G)·d (G тэмдэгтэй). Ачаатай өгсөхөд давамгайлна: E<sub>өргөлт</sub> = m·g·H. Энд mine.haul-ын уртын динамикийн загвар (зүтгэх хүч = min(μ·W<sub>d</sub>·g, P·η/v), удаашруулагч, Δt = 0.5 с) ашиглагдана.</p>" +
      "<p><b>Дизель:</b> түлш = E<sub>дугуй</sub>/(η<sub>dt</sub>·LHV), η<sub>dt</sub> ≈ 0.35–0.38 (хөдөлгүүр 0.42 × хөтлөгч 0.85–0.88), LHV = 35.8 МЖ/л; сул ажиллагаа ≈ 0.016 л/ц·кВт. CO₂ = 2.68 кг/л (шаталт) + ≈ 0.5 кг/л (олборлолт, боловсруулалт, тээвэр).</p>" +
      "<p><b>Сүлжээнээс цахилгаан:</b> E<sub>сүлжээ</sub> = E<sub>дугуй</sub>/η<sub>e</sub>; троллей η<sub>e</sub> ≈ 0.80–0.85; батарейн бүрэн эргэлт 0.85–0.90 → сүлжээнээс дугуй хүртэл ≈ 0.72–0.78. Уруудахад <b>нөхөн сэргээлт</b> боломжит энергийн η<sub>regen</sub> ≈ 0.6–0.7-г буцаана (батарей эсвэл хүлээн авах чадвартай шугам).</p>" +
      "<p><b>Ялгарал</b> = E<sub>сүлжээ</sub>·EF<sub>сүлжээ</sub>; Монголын төвийн эрчим хүчний системд EF ≈ 0.8–1.1 кг CO₂/кВт·ц (нүүрсний ДЦС давамгай — эх сурвалжаар шалгах), сэргээгдэх 0–0.05. EF<sub>эфф</sub> = EF·(1 − r) + 0.03·r, r — сэргээгдэх хувь (нар/салхины PPA).</p>" +
      "<p><b>Троллей:</b> налуу зам дээрх хурд 11–13 → 22–28 км/ц → ижил тоннд цөөн самосвал; шугамын CAPEX ≈ км тутамд. <b>BEV:</b> батарейн жин даацыг бууруулна; мөчлөгийн энерги ба багцын кВт·ц → цэнэглэх хугацаа t = E/P<sub>цэнэглэгч</sub> (C-rate хязгаартай); −30 °C-д ашиглах багтаамж −20–30 %, халаалтын ачаалал нэмэгдэнэ. <b>IPCC:</b> конвейер ≈ 0.1–0.25 кВт·ц/(т·км) эквивалент.</p>" +
      "<p><b>TCO/т</b> = (жилийн капитал + эрчим хүч + засвар + ажиллах хүч + нүүрстөрөгчийн үнэ·CO₂)/тонн; капиталыг жилд шилжүүлэх коэффициент <b>CRF = i(1 + i)ⁿ/((1 + i)ⁿ − 1)</b> (самосвал n = 10, дэд бүтэц n = 20 жил). Бүх өртөг, коэффициент — <i>жишээ (illustrative)</i>.</p>",
    safety: "Троллейн шугам өндөр хүчдэлтэй — өргөгдсөн тэвштэй шугам доогуур явахгүй, пантографын бүсийн дүрэм; батарейн гал (дулааны алдагдал) унтраах тусгай журам; цэнэглэх станцын аюулгүйн зай.",
    steps: ["Тээврийн замын профайл, жилийн тээвэрлэх хэмжээг оруулна", "Дизелийн суурь хувилбарын түлш, CO₂, өртгийг тооцоолно", "Троллейг өгсүүр хэсэгт тавьж хурд, паркийн өөрчлөлтийг үнэлнэ", "Батарейт хувилбарын багтаамж, цэнэглэлтийн горимыг тохируулна", "Хувилбаруудын CO₂/т, $/т-ыг харьцуулна", "Сүлжээний EF, нүүрстөрөгчийн үнэ, температурын мэдрэмжийг шинжилнэ"],
    params: [
      { k: "opt", n: "Хувилбар", opts: GK.map((k) => [k, GOPT[k].n]), v: "dsl" },
      { k: "H", n: "Уурхайн гүн H", u: "м", min: 100, max: 800, step: 10, v: 350 },
      { k: "G", n: "Налуу замын хэвгий", u: "%", min: 6, max: 12, step: 0.5, v: 10 },
      { k: "Lf", n: "Хэвтээ зай (мөр дээр)", u: "км", min: 0, max: 8, step: 0.1, v: 2 },
      { k: "A", n: "Жилийн тээвэрлэлт", u: "сая т", min: 5, max: 150, step: 1, v: 40 },
      { k: "pay", n: "Самосвалын даац", opts: [["220", "220 т"], ["290", "290 т"]], v: "220" },
      { k: "EF", n: "Сүлжээний ялгарлын коэфф. EF", u: "кг CO₂/кВт·ц", min: 0, max: 1.2, step: 0.01, v: 1.0 },
      { k: "ren", n: "Сэргээгдэх эрчим хүчний хувь", u: "%", min: 0, max: 100, step: 1, v: 0 },
      { k: "dP", n: "Дизелийн үнэ", u: "$/л", min: 0.6, max: 2, step: 0.05, v: 1.1 },
      { k: "eP", n: "Цахилгааны үнэ", u: "$/кВт·ц", min: 0.04, max: 0.2, step: 0.005, v: 0.08 },
      { k: "cP", n: "Нүүрстөрөгчийн үнэ", u: "$/т CO₂", min: 0, max: 150, step: 5, v: 0 },
      { k: "amb", n: "Орчны температур", u: "°C", min: -40, max: 30, step: 1, v: -15 },
      { k: "bat", n: "Батарейн багтаамж", u: "кВт·ц", min: 500, max: 2500, step: 50, v: 1400 },
      { k: "chg", n: "Цэнэглэгчийн чадал", u: "МВт", min: 0.5, max: 6, step: 0.1, v: 3 },
      { k: "dr", n: "Хөнгөлөлтийн хүү i", u: "%", min: 5, max: 15, step: 0.5, v: 8 },
      { k: "spd", n: "Хурдасгал", opts: [["10", "×10"], ["30", "×30"], ["90", "×90"]], v: "30" },
      { k: "cv", n: "График", opts: [["co2", "CO₂ кг/т хувилбараар"], ["cost", "TCO $/т хувилбараар"], ["pw", "Чадал — мөчлөгийн зай"], ["soc", "Батарейн SOC — зай"], ["be", "Тэнцэх цэг: CO₂/т — сүлжээний EF"], ["cp", "TCO — нүүрстөрөгчийн үнэ"]], v: "co2" },
    ],
    actions: [{ k: "sim", n: "Мөчлөг загварчлах", pri: true, icon: "play" }, { k: "fleet", n: "Парк тооцоолох", icon: "calc" }, { k: "cmp", n: "Хувилбаруудыг харьцуулах", icon: "chart" }, { k: "sens", n: "Мэдрэмжийн шинжилгээ (EF / CO₂ үнэ)", icon: "chart" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Хувилбар", y: "CO₂, кг/т", type: "line", series: [] },
    cols: ["Хувилбар", "Эрчим хүч, кВт·ц/т", "Түлш, л/т", "CO₂, кг/т", "Парк", "CAPEX, сая $", "TCO, $/т"],
    view: { pos: [0.3, 10.5, 13.5], target: [0, 0.9, -0.4] },
    reset() { run = false; tC = 0; trips = 0; swept = cmpd = false; spd = +X.p.spd || 30; cv = X.p.cv || "co2"; X.act("sim", { n: "Мөчлөг загварчлах", icon: "play" }); X.result(null); X.clearRows(); refresh(); },
    onParam(k, v) {
      if (k === "spd") { spd = +v; return; } if (k === "cv") { cv = v; setChart(); return; }
      const wasRun = run; if (k === "opt") { run = false; X.act("sim", { n: "Мөчлөг загварчлах", icon: "play" }); }
      refresh(); if (wasRun && k !== "opt") tC = Math.min(tC, c.Tc - 1);
      if (["H", "G", "Lf", "A", "pay"].includes(k)) X.step(0);
      if (k === "opt") { X.step(v === "dsl" ? 1 : v === "tro" || v === "bet" ? 2 : v === "bev" ? 3 : 4); if (v === "bev" || v === "bet") { cv = "soc"; X.setParam("cv", "soc"); setChart(); } }
      if (k === "bat" || k === "chg") X.step(3);
      if (["EF", "ren", "cP", "amb"].includes(k)) X.step(5);
      if (k === "amb" && +v <= -30) X.note(`−30 °C-аас хүйтэнд батарейн ашиглах багтаамж ${nf(0.9 * -v, 0)} %-иар буурч, халаалтад ${nf(0.6 * (10 - v), 0)} кВт зарцуулна`);
    },
    onAction(k) {
      if (k === "sim") {
        if (!c.ok) { X.note("Самосвал налуу замаар өгсөж чадахгүй — параметрийг өөрчил", true); return; }
        run = !run; X.act("sim", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", icon: run ? "pause" : "play" });
        if (run) { parkAll(); if (cv === "co2" || cv === "cost") { cv = c.bat ? "soc" : "pw"; X.setParam("cv", cv); setChart(); } X.step(c.key === "dsl" ? 1 : c.tro ? 2 : c.bat ? 3 : 1); }
      } else if (k === "fleet") {
        const q = c, d = cD;
        X.result(`<b>${GOPT[q.key].n}</b>: мөчлөг ${nf(q.Tc / 60, 1)} мин${q.tChV ? ` (цэнэглэлт +${nf(q.tChV / 60, 1)} мин)` : ""}, нэг самосвал ${nf(q.tph1, 0)} т/ц, жилд ${thou(q.Hop)} ажлын цаг → <b>${q.N} самосвал</b> (дизель: ${d.N})${q.nC ? `, <b>${q.nC} цэнэглэгч</b> (ачаалал ${nf(q.cU * 100, 0)} %)` : ""}. ` +
          `Даац ${nf(q.pay, 1)} т${q.mB > 0 ? ` (батарей −${nf(q.mB / 1000, 1)} т)` : ""}. CAPEX ${nf(q.capex, 0)} сая $ (самосвал ${nf(q.truck, 2)} × ${q.N}${q.infra ? ` + дэд бүтэц ${nf(q.infra, 1)}` : ""}).` +
          (q.tro ? ` Троллейгоор налуу замын хурд ${nf((q.segs.find((s) => s.tr).d / q.L.seg.find((s, i) => q.segs[i].tr).t) * 3.6, 1)} км/ц (дизель ${nf((d.segs[1].d / d.L.seg[1].t) * 3.6, 1)} км/ц).` : ""));
        record(); X.step(c.tro ? 2 : c.bat ? 3 : 1);
      } else if (k === "cmp") {
        cmpd = true; GK.forEach((kk) => record(kk)); cv = "co2"; X.setParam("cv", "co2"); setChart(); X.step(4);
        const lo = GK.reduce((a, b) => (cs[b].co2 < cs[a].co2 ? b : a)), lc = GK.reduce((a, b) => (cs[b].tco < cs[a].tco ? b : a));
        X.result(`EF = ${nf(+X.p.EF, 2)} кг/кВт·ц, сэргээгдэх ${X.p.ren} %: хамгийн бага CO₂ — <b>${GOPT[lo].s}</b> (${nf(cs[lo].co2, 2)} кг/т; дизель ${nf(cD.co2, 2)}), хамгийн бага TCO — <b>${GOPT[lc].s}</b> (${nf(cs[lc].tco, 3)} $/т; дизель ${nf(cD.tco, 3)}). ` +
          `Нүүрсний сүлжээнд цахилгаан хувилбар яндангийн утааг (${nf(cD.co2t, 2)} кг/т) сүлжээ рүү шилжүүлэх тул CO₂-ыг бараг бууруулахгүй; Говийн салхи, нарны хувь өсөхөд ихэнх тээврийн CO₂ арилна. Гүн уурхайд боломжит энерги (m·g·H) давамгайлах тул троллей, нөхөн сэргээлт ашигтай.`);
      } else if (k === "sens") {
        swept = true; cv = "be"; X.setParam("cv", "be"); setChart(); X.step(5);
        const ren = +X.p.ren / 100, nr = ["tro", "bet", "bev", "ipcc"].map((kk) => { const b = greenBE(cs[kk], cD), need = Number.isFinite(b.ef) && +X.p.EF > b.ef ? clamp((+X.p.EF - b.ef) / (+X.p.EF - G_EFR), 0, 1) : 0; return `${beTxt(kk)}${need > ren ? ` · тэнцэхэд сэргээгдэх ≥ ${nf(need * 100, 0)} %` : ""}`; });
        const cold = greenCalc(X.p, "bev", { amb: -30 }), warm = greenCalc(X.p, "bev", { amb: 10 });
        X.result(`<b>Тэнцэх цэг</b> (CO₂/т дизельтэй тэнцэх сүлжээний EF*, TCO тэнцэх нүүрстөрөгчийн үнэ*):<br>${nr.join("<br>")}<br>` +
          `Хүйтний нөлөө (BEV): +10 °C → −30 °C үед ашиглах багтаамж ${nf(warm.cap, 0)} → ${nf(cold.cap, 0)} кВт·ц, CO₂ ${nf(warm.co2, 2)} → ${nf(cold.co2, 2)} кг/т, TCO ${nf(warm.tco, 3)} → ${nf(cold.tco, 3)} $/т${cold.feas ? "" : " (−30 °C-д батарей хүрэлцэхгүй ⚠)"}. «TCO — нүүрстөрөгчийн үнэ» графикаар үнийн мэдрэмжийг харна.`);
      } else if (k === "rec") { record(); }
    },
    tick(dt) {
      const ren = +X.p.ren / 100; for (const t of turb) t.rotor.rotation.x += dt * (0.5 + 2.5 * ren);
      if (X.p.opt === "ipcc") beltT.offset.x = (beltT.offset.x - dt * 0.5) % 1;
      if (!run || !c || !c.ok) { shv.pass(0.36 + 0.02 * Math.sin(performance.now() * 0.0002), 0, "#7b6a5d"); chB.userData.set("#64748b"); return; }
      tC += dt * spd; if (tC >= c.Tc) { tC -= c.Tc; trips++; }
      const ip = c.ipcc, t = TR[actK()], pL = ip ? PI : PL, pE = ip ? PIE : PE, bL = ip ? IBK : LBK, bE = ip ? IEBK : EBK;
      const t1 = TSP, t2 = t1 + TLD, t3 = t2 + c.L.t, t4 = t3 + TDU, tA = c.E.seg[0].t; let v = 0, ph = "", lo = false, onTr = false, xk = 0, chg8 = false;
      if (tC < t2) { put(t, pL, 0); t.tip(0); if (tC < t1) { t.setLoad(0); ph = "Ачих байрлалд ирж байна"; shv.pass(0.36, 0, "#7b6a5d"); } else { const f = (tC - t1) / TLD * 4; shv.pass(f % 1, -0.9, "#7b6a5d"); t.setLoad(Math.min(1, Math.floor(f + 0.35) / 4), "#7b6a5d"); ph = `Ачилт ${nf((tC - t1) / TLD * 100, 0)} %`; } xk = c.E.dist / 1000; }
      else if (tC < t3) { const q = tlAt(c.L.tl, tC - t2); v = q[1]; put(t, pL, vis(pL, bL, c.segs, q[0])); t.setLoad(1, "#7b6a5d"); lo = true; onTr = !!c.segs[segI].tr; ph = `↑ ачаатай · ${c.segs[segI].n}`; xk = (c.E.dist + q[0]) / 1000; }
      else if (tC < t4) { put(t, pL, pL.len); const f = (tC - t3) / TDU; t.tip(Math.sin(Math.PI * f) * 0.85); t.setLoad(f > 0.4 ? Math.max(0, 1 - (f - 0.4) / 0.4) : 1); ph = "Буулгалт"; xk = (c.E.dist + c.L.dist) / 1000; cr.lamp.material.emissiveIntensity = 2.4; }
      else {
        cr.lamp.material.emissiveIntensity = 0.8; let te = tC - t4; t.tip(0); t.setLoad(0);
        if (c.tChV > 0 && te >= tA && te < tA + c.tChV) { put(t, pE, pE.cum[bE[0]]); chg8 = true; const f = (te - tA) / c.tChV; socL = lerp(c.socEnd, SOC_HI, f); ph = `Цэнэглэлт ${nf(c.Pch / 1000, 1)} МВт · ${nf(f * 100, 0)} %`; }
        else { if (c.tChV > 0 && te >= tA + c.tChV) te -= c.tChV; const q = tlAt(c.E.tl, te); v = q[1]; put(t, pE, vis(pE, bE, c.back, q[0])); ph = `↓ хоосон · ${c.back[segI].n}`; xk = q[0] / 1000; }
      }
      if (c.bat && !chg8) socL = socAt(xk);
      chB.userData.set(chg8 ? "#22c55e" : "#64748b"); pu += ((onTr ? 1 : 0) - pu) * Math.min(1, dt * 4); t.pan(pu);
      if (g8(dt)) setL(lblT, `${GOPT[c.key].s} · ${ph} · ${nf(v * 3.6, 1)} км/ц${onTr ? " · ⚡ троллей" : ""}${c.bat ? ` · SOC ${nf(socL * 100, 0)} %` : ""} · рейс ${trips}`);
      wireM.color.copy(X.col(onTr ? "#f59e0b" : c.tro ? "#b45309" : "#1f2937"));
    },
    read() {
      if (!c) return []; const q = c, b = greenBE(q.key === "dsl" ? cs.tro : q, cD), bk = q.key === "dsl" ? " (троллейн)" : "";
      return [["Мөчлөгийн дугуйн энерги: өгсөх / буух / нөхөн сэргээлт", `${nf(q.Eup, 0)} / ${nf(q.Edn, 0)} / ${nf(q.rg, 0)}`, "кВт·ц"], ["Түлш / цахилгаан тоннд", `${nf(q.fpt, 3)} л · ${nf(q.ept, 2)} кВт·ц`, "/т"], ["Эцсийн эрчим хүч", nf(q.fin, 2), "кВт·ц/т"],
        ["CO₂: яндан / нийт", `${nf(q.co2t, 2)} / ${nf(q.co2, 2)}`, "кг/т"], ["Жилийн CO₂", nf(q.kt, 0), "мян. т"], ["Мөчлөгийн хугацаа", nf(q.Tc / 60, 1), "мин"], ["Парк (самосвал / цэнэглэгч)", `${q.N} / ${q.nC}`],
        ["Өртөг: капитал · эрчим · засвар · батарей · ажилтан · CO₂", `${nf(q.kCap, 2)} · ${nf(q.kEn, 2)} · ${nf(q.kMnt, 2)} · ${nf(q.kBat, 2)} · ${nf(q.kLab, 2)} · ${nf(q.kC, 2)}`, "$/т"], ["TCO", nf(q.tco, 3), "$/т"],
        ["Тэнцэх EF*" + bk, Number.isFinite(b.ef) ? nf(b.ef, 2) : "—", "кг/кВт·ц"], ["Тэнцэх нүүрстөрөгчийн үнэ*" + bk, Number.isFinite(b.cp) ? (b.cp <= 0 ? "≤ 0" : nf(b.cp, 0)) : "—", "$/т CO₂"],
        ["Батарей: цикл/өдөр · хамгийн бага SOC", q.bat ? `${nf(q.efcD, 1)} · ${nf(q.smin * 100, 0)} %${q.feas ? "" : " ⚠"}` : "—"], ["Цэнэглэгчийн ачаалал", q.nC ? nf(q.cU * 100, 0) : "—", "%"]];
    },
    busy: () => run,
    snap: () => ({ trips, swept, cmpd }),
    load(s) { if (!s) return; trips = +s.trips || 0; swept = !!s.swept; cmpd = !!s.cmpd; refresh(); },
    dispose() { roadGeos.forEach((g) => g.dispose()); roadM.dispose(); terr.mesh.geometry.dispose(); terr.mesh.material.dispose(); wireG.dispose(); wireM.dispose(); plG.dispose(); plM.dispose(); cvGeos.forEach((g) => g.dispose()); beltT.dispose(); beltM.dispose(); chB.material.dispose(); pv.dispose?.(); cr.lamp.material.dispose(); ipc.lamp.material.dispose(); K.dispose(); },
  };
  return I;
};

/* ======================= бүртгэл ======================= */
SG.sim("mine", (X, mode, sub) => (MI[mode] || MI.blast)(X, sub));
})();
