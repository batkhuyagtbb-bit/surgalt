/* surgalt.mn — лабораторийн хөдөлгүүр «aero»: нисэх техникийн механик (их сургуулийн нисэх онгоцны инженер, B1 техникчийн түвшин).
   struct  — далавчны хайрцаг (2 лонжерон, нервюр, стрингер, бүрээс) статик сорилын стенд дээр: Шренк/зууван өргөлт − инерцийн хөнгөлөлт
             → Q(y), M(y), T(y); σ = M/(h·A), Карманы эффектив өргөн, бүрээсийн тогтворгүйдэл, q = T/(2A), MS; CS-23/25 V–n (Праттын гүст), MZFW
   turbine — хоёр голтой турбофаны зүсэлт: ARP755 станцаар Брайтоны цикл (политроп η), хоёр урсгалын түлхэлт, TSFC, η_th, η_p, T–s, carpet;
             FADEC/гар асаалтын дараалал (starter, IGN, түлш, light-off), халуун/гацсан/асаагүй асаалт, помпаж, EGT-ийн хязгаар
   gear    — үндсэн буух төхөөрөмж: хураах/гаргах дараалал (хаалга, түгжээ, хажуугийн тулаасны overcentre), аваарын (free-fall) гаргалт,
             цилиндрийн хүч F(θ) = M(θ)/r(θ); олео: политроп хий p·Vⁿ + нүхний сааруулалт k·ṡ², хоёр масстай уналтын сорил (CS-25.723), η
   compo   — нүүрстөрөгч ламинат: CLT (Q, Q̄, ABD), E_x, E_y, G_xy, ν_xy, Цай–Вугийн FPF, тэгш хэм/тэнцвэр, E(θ); автоклав (Lee–Loos–Springer
             кинетик, DiBenedetto T_g, экзотерм, зуурамтгай чанар, хоосон зай) → матрицын бат бэхийн бууралт; 2024-T3, 7075-T6-тай харьцуулалт
   amm     — AMM ажлын карт: үндсэн дугуй солих (газрын түгжээ, чок, домкрат, самар, 2 шатлалт момент T·L/(L + E), шплинт ба түгжих утас
             NASM33540, азотын даралт, ачаалалтай +4 %), багажны хяналт (FOD), хос шалгалт (RII), CRS; тросны таталт–температур
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; том бүтээцийг масштабтай загвараар үзүүлнэ. Санамсаргүй тоо — зөвхөн
   seed-тэй mulberry32. Канвасыг өгөгдөл өөрчлөгдөхөд ≤ 10 Гц-ээр л зурна; кадр бүрд геометр, материал, массив үүсгэхгүй.
   Норматив тоонууд (хайлшийн бат бэх, V–n, момент, даралт, кинетик) — сургалтын утга; бодит ажилд тухайн төрлийн AMM/SRM/CMM-ийг мөрдөнө. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE; if (!T) return;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, GW = 9.81, RHO0 = 1.225;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const sg = (v, d) => (v > 0 ? "+" : "") + nf(v, d);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat, vertexColors: !!o.vc });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.at) m.alphaTest = o.at; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false }); };
const UP = new T.Vector3(0, 1, 0), _d = new T.Vector3(), _p = new T.Vector3(), _s = new T.Vector3(), _q = new T.Quaternion(), _e = new T.Euler(), _m4 = new T.Matrix4();
// seg(mesh, a, b) — y∈[0,1] геометртэй мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
// segM(matrix, a, b, r) — InstancedMesh-ийн y∈[0,1] нэгж биетийг a → b хооронд (r — хөндлөн масштаб)
function segM(out, ax, ay, az, bx, by, bz, r = 1) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; _q.setFromUnitVectors(UP, _d.divideScalar(len)); return out.compose(_p.set(ax, ay, az), _q, _s.set(r, len, r)); }
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
// mergeG([[geo, Matrix4?], …]) — хэд хэдэн геометрийг нэг BufferGeometry болгоно (position, normal, uv) → нэг draw call
function mergeG(list) {
  let n = 0; const parts = list.map(([g0, m]) => { const g = g0.index ? g0.toNonIndexed() : g0; if (g !== g0) g0.dispose(); if (m) g.applyMatrix4(m); if (!g.attributes.normal) g.computeVertexNormals(); n += g.attributes.position.count; return g; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
  for (const g of parts) { const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += c; g.dispose(); }
  const out = new T.BufferGeometry(); out.setAttribute("position", new T.BufferAttribute(pos, 3)); out.setAttribute("normal", new T.BufferAttribute(nor, 3)); out.setAttribute("uv", new T.BufferAttribute(uv, 2)); return out;
}
const boxG = (w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => [new T.BoxGeometry(w, h, d), M4(x, y, z, rx, ry, rz)];
const cylG = (r, h, seg = 20, ax = "y", r2) => { const g = new T.CylinderGeometry(r, r2 ?? r, h, seg); if (ax === "x") g.rotateZ(Math.PI / 2); else if (ax === "z") g.rotateX(Math.PI / 2); return g; };
// sweepG(n, x0, x1, sec) — x тэнхлэгийн дагуу хувьсах гүдгэр огтлолтой призм (sec(x) → [[y, z], …]); хавтгай сүүдэрлэлттэй
function sweepG(n, x0, x1, sec) {
  const S0 = sec(x0), k = S0.length, pos = [], idx = [];
  for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), S = i ? sec(x) : S0; for (const [y, z] of S) pos.push(x, y, z); }
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * k + j, b = i * k + (j + 1) % k, c = a + k, d = b + k; idx.push(a, b, c, b, d, c); }
  for (let j = 1; j < k - 1; j++) { idx.push(0, j + 1, j); const o = n * k; idx.push(o, o + j, o + j + 1); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const ng = g.toNonIndexed(); g.dispose(); ng.computeVertexNormals(); return ng;
}
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => ((Date.now() ^ (performance.now() * 1e3)) >>> 0) % 2147483647 || 1;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
// өнгөт шкал (цэнхэр → цэнхэр ногоон → ногоон → шар → улаан), шугаман өнгөөр массивт бичнэ
const CM = [[0.16, 0.32, 0.86], [0.08, 0.68, 0.92], [0.22, 0.78, 0.34], [0.98, 0.82, 0.14], [0.88, 0.16, 0.12]];
function cmap(t, arr, i) { t = clamp(fin(t), 0, 1) * 4; const k = Math.min(3, Math.floor(t)), f = t - k, a = CM[k], b = CM[k + 1]; for (let j = 0; j < 3; j++) arr[i + j] = Math.pow(lerp(a[j], b[j], f), 2.2); }
const cmapS = (t) => { t = clamp(fin(t), 0, 1) * 4; const k = Math.min(3, Math.floor(t)), f = t - k, a = CM[k], b = CM[k + 1]; return `rgb(${[0, 1, 2].map((j) => Math.round(lerp(a[j], b[j], f) * 255)).join(",")})`; };
/* chartCfg нь өмнөх тохиргоотой нийлдэг тул xr, yr, fit, lines-ийг заавал дахин тавина */
const chart = (X, o) => X.chartCfg(Object.assign({ type: "line", xr: undefined, yr: undefined, fit: false, lines: [], logy: false }, o));

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dots, line, dash, fill}], {xr, yr, xl, yl, lines, fs, bg, fg, grid}) — канвас дээрх жижиг график
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b, fg = o.fg || "#475569";
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, sx = (v) => X0 + (v - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (v - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = o.grid || "#e2e8f0"; c.font = F(fs, 600);
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of o.yt || ticks(ya, yb, o.ny || 4)) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = fg; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of o.xt || ticks(xa, xb, o.nx || 5)) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = fg; c.fillText(String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.fill && s.pts.length > 2) { c.globalAlpha = s.fill; c.beginPath(); s.pts.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1])))); c.closePath(); c.fill(); c.globalAlpha = 1; }
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let st = false; for (const p of s.pts) { if (!Number.isFinite(p[1])) { st = false; continue; } if (st) c.lineTo(sx(p[0]), sy(p[1])); else { c.moveTo(sx(p[0]), sy(p[1])); st = true; } } c.stroke(); }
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
// заагч багаж: 270° шкал, нүүр +z тийш → {g, set(v)}
function gauge(X, o = {}) {
  const r = o.r || 0.3, max = o.max || 250, min = o.min || 0, g = new T.Group();
  const body = X.cyl(r, r, 0.12, o.body || "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const [cv, c] = canvas(256, 256);
  c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const span = max - min, tk = ticks(min, max, 5), st = o.step || (tk[1] - tk[0]) || span / 5, A = (v) => (-135 + 270 * (v - min) / span) * D2R;
  for (const [a, b, col] of o.zones || []) { c.strokeStyle = col; c.lineWidth = 10; c.beginPath(); c.arc(0, 0, 108, A(a) - Math.PI / 2, A(b) - Math.PI / 2); c.stroke(); }
  for (let v = min; v <= max + 1e-9; v += st / 5) { const a = A(v), maj = Math.abs((v - min) / st - Math.round((v - min) / st)) < 1e-6, l = maj ? 20 : 10; c.strokeStyle = "#111827"; c.lineWidth = maj ? 3 : 1.4; c.beginPath(); c.moveTo(Math.sin(a) * 116, -Math.cos(a) * 116); c.lineTo(Math.sin(a) * (116 - l), -Math.cos(a) * (116 - l)); c.stroke(); }
  c.font = F(22, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = min; v <= max + 1e-9; v += st) { const a = A(v); c.fillText(String(+v.toFixed(2)), Math.sin(a) * 78, -Math.cos(a) * 78); }
  c.font = F(20, 800); c.fillStyle = "#334155"; c.fillText(o.unit || "бар", 0, 50); if (o.sub) { c.font = F(16, 700); c.fillText(o.sub, 0, 74); }
  const face = new T.Mesh(new T.CircleGeometry(r * 0.95, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.063; g.add(face);
  const ng = new T.BoxGeometry(0.018, r * 0.82, 0.006); ng.translate(0, r * 0.82 / 2 - r * 0.12, 0);
  const needle = new T.Mesh(ng, X.mat("#dc2626", { r: 0.4 })); needle.position.z = 0.07; g.add(needle);
  const hub = X.cyl(0.03, 0.03, 0.02, "#111827"); hub.rotation.x = Math.PI / 2; hub.position.z = 0.068; g.add(hub);
  let cur = min;
  return { g, get v() { return cur; }, set(v) { cur = clamp(fin(v, min), min - 0.02 * span, max + 0.04 * span); needle.rotation.z = -A(cur); } };
}
// бөөмсийн цэгийн текстур (зөөлөн дугуй)
function dotTex() { const [cv, c] = canvas(64, 64), gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); return ctex(cv); }
// puffs(X, n, {c, size, op, colors, add}) → {pts, P (Float32Array), C?, n, upd()} — нэг Points (бөөмс); байрлалыг кадр бүрд P-д шууд бичнэ
function puffs(X, n, o = {}) {
  const geo = new T.BufferGeometry(), P = new Float32Array(n * 3).fill(-999); geo.setAttribute("position", new T.BufferAttribute(P, 3)); geo.setDrawRange(0, n);
  const C = o.colors ? new Float32Array(n * 3).fill(1) : null; if (C) geo.setAttribute("color", new T.BufferAttribute(C, 3));
  const m = new T.PointsMaterial({ color: X.col(o.c || "#e5e7eb"), size: o.size || 0.12, map: dotTex(), transparent: true, opacity: o.op ?? 0.7, depthWrite: false, sizeAttenuation: true, toneMapped: false, vertexColors: !!C });
  if (o.add) m.blending = T.AdditiveBlending;
  const pts = new T.Points(geo, m); pts.frustumCulled = false; pts.renderOrder = 5;
  return { pts, P, C, n, mat: m, upd() { geo.attributes.position.needsUpdate = true; if (C) geo.attributes.color.needsUpdate = true; } };
}
// далавчны гулзайлт: материалд onBeforeCompile-оор босоо шилжилт w(x) = s²(c₂ + c₃s + c₄s²) нэмнэ (s = x/span; uniform-ыг хуваалцана)
const BEND_V = "float bS = clamp(position.x / uSpan, 0.0, 1.0);\ntransformed.y += bS * bS * (uBC.x + bS * (uBC.y + bS * uBC.z));";
function bend(m, U) {
  m.onBeforeCompile = (sh) => { sh.uniforms.uSpan = U.uSpan; sh.uniforms.uBC = U.uBC; sh.vertexShader = "uniform float uSpan;\nuniform vec3 uBC;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n" + BEND_V); };
  m.customProgramCacheKey = () => "aeroBend"; return m;
}
const MD = {};

/* ======================= struct — Далавчны хайрцаг, V–n диаграмм ======================= */
// онгоцны өгөгдөл (сургалтын утга): масс кг, хэмжээ м, хурд км/ц; tanks — [эхлэл, төгсгөл (y/(b/2)), багтаамжийн хувь] (дүүргэх дарааллаар)
const AFR = {
  ga: { n: "CS-23, 4 суудалтай нэг хөдөлгүүрт", W0: 975, Wf: 136, b: 11.0, cr: 1.70, ct: 1.25, tc0: 0.12, tc1: 0.12, fs: 0.15, rs: 0.60, CLmax: 1.55, CLmin: -0.80, a: 4.9, Cm0: -0.04, mw: 62, tanks: [[0.10, 0.45, 1]], eng: null, ndes: 4.4, tmin: 0.81e-3, twmin: 1.0e-3, pitch: 0.13, sw: 0, ribs: 11, nstrV: 5, ex: 4 },
  tr: { n: "CS-25, нарийн биетэй хоёр хөдөлгүүрт (A320 анги)", W0: 61000, Wf: 12500, b: 34.1, cr: 5.8, ct: 1.4, tc0: 0.15, tc1: 0.11, fs: 0.15, rs: 0.62, CLmax: 1.45, CLmin: -0.90, a: 5.5, Cm0: -0.06, mw: 4300, tanks: [[0.40, 0.72, 0.12], [0.02, 0.40, 0.88]], eng: { eta: 0.34, m: 4500, dx: 2.6 }, ndes: 2.5, tmin: 2.0e-3, twmin: 3.0e-3, pitch: 0.13, sw: 25, ribs: 15, nstrV: 7, ex: 1.5 },
};
const CAT = { n: { af: "ga", nmax: 3.8, k: 0.4, vc: 33, vd: 1.40, nm: "CS-23 нормал" }, u: { af: "ga", nmax: 4.4, k: 0.4, vc: 33, vd: 1.50, nm: "CS-23 утилити" }, a: { af: "ga", nmax: 6.0, k: 0.5, vc: 36, vd: 1.55, nm: "CS-23 акробат" }, t: { af: "tr", nmax: 2.5, k: 0.4, vc: 0, vd: 1.09, nm: "CS-25 тээврийн" } };
const ALU = { up: { n: "7075-T6", E: 71.0e9, Fty: 483e6, Ftu: 538e6, Fcy: 476e6 }, lo: { n: "2024-T3", E: 72.4e9, Fty: 324e6, Ftu: 441e6, Fcy: 269e6, Fsu: 269e6 } };
const NS = 40;
function wGeo(A) {
  const N1 = NS + 1, s = A.b / 2, S = A.b * (A.cr + A.ct) / 2, y = new Float64Array(N1), c = new Float64Array(N1), h = new Float64Array(N1), wb = new Float64Array(N1), Ae = new Float64Array(N1);
  for (let i = 0; i <= NS; i++) { const e = i / NS, ch = lerp(A.cr, A.ct, e), tc = lerp(A.tc0, A.tc1, e); y[i] = s * e; c[i] = ch; h[i] = 0.85 * tc * ch; wb[i] = (A.rs - A.fs) * ch; Ae[i] = h[i] * wb[i]; }
  return { s, S, y, c, h, wb, Ae, dy: s / NS, xsc: (A.fs + A.rs) / 2, cbar: (A.cr + A.ct) / 2 };
}
// ачаалал: n — ачааллын коэффициент, f — түлшний хувь (0–1), V — EAS км/ц, dist — "ell" | "sch", Wkg — нийт масс (заавал биш)
function wLoads(A, G, n, f, V, dist, Wkg) {
  const N1 = NS + 1, W = (Wkg ?? (A.W0 + f * A.Wf)) * GW, Lt = n * W, q = 0.5 * RHO0 * (V / 3.6) ** 2, { s, c, Ae, dy, xsc } = G;
  let cint = 0; for (let i = 0; i <= NS; i++) cint += (i === 0 || i === NS ? 0.5 : 1) * c[i] * dy;
  const ws = new Float64Array(N1), wf = new Float64Array(N1), l = new Float64Array(N1), p = new Float64Array(N1), tq = new Float64Array(N1), Q = new Float64Array(N1), M = new Float64Array(N1), Tt = new Float64Array(N1);
  for (let i = 0; i <= NS; i++) ws[i] = A.mw * c[i] / cint;
  let ms = f * A.Wf / 2; const fill = [];
  for (const [a, b, sh] of A.tanks) { const cap = sh * A.Wf / 2, m = Math.min(ms, cap); ms -= m; fill.push(cap > 0 ? m / cap : 0); let vol = 0;
    for (let i = 0; i <= NS; i++) { const e = i / NS; if (e >= a - 1e-9 && e <= b + 1e-9) vol += Ae[i] * dy; }
    if (vol > 0) for (let i = 0; i <= NS; i++) { const e = i / NS; if (e >= a - 1e-9 && e <= b + 1e-9) wf[i] += m * Ae[i] / vol; } }
  for (let i = 0; i <= NS; i++) { const e = i / NS, le = 4 * Lt / (Math.PI * A.b) * Math.sqrt(Math.max(0, 1 - e * e)), lc = Lt * c[i] / G.S;
    l[i] = dist === "ell" ? le : 0.5 * (le + lc); p[i] = l[i] - n * GW * (ws[i] + wf[i]);
    tq[i] = l[i] * (xsc - 0.25) * c[i] + q * c[i] * c[i] * A.Cm0 + n * GW * ws[i] * (0.42 - xsc) * c[i]; }
  for (let i = NS - 1; i >= 0; i--) { Q[i] = Q[i + 1] + 0.5 * (p[i] + p[i + 1]) * dy; Tt[i] = Tt[i + 1] + 0.5 * (tq[i] + tq[i + 1]) * dy; }
  if (A.eng) { const ye = A.eng.eta * s; for (let i = 0; i <= NS; i++) if (G.y[i] < ye) { Q[i] -= n * GW * A.eng.m; Tt[i] -= n * GW * A.eng.m * A.eng.dx; } }
  for (let i = NS - 1; i >= 0; i--) M[i] = M[i + 1] + 0.5 * (Q[i] + Q[i + 1]) * dy;
  return { W, n, f, q, l, ws, wf, p, Q, M, T: Tt, fill };
}
// панель: хоёр бүслүүрт хайрцаг, шахагдах талд Карманы эффектив өргөн (давталт)
function wPanel(A, G, i, Ap, M) {
  const wb = G.wb[i], h = G.h[i], nstr = Math.max(2, Math.round(wb / A.pitch) - 1), nb = nstr + 1, bb = wb / nb;
  const Acap = 0.15 * Ap, Astr = 0.30 * Ap, ts = Math.max(A.tmin, 0.55 * Ap / wb), cu = M >= 0, Ec = cu ? ALU.up.E : ALU.lo.E, scr = 3.62 * Ec * (ts / bb) ** 2;
  let Ac = Acap + Astr + ts * wb, sc = 0; const At = Ac;
  for (let k = 0; k < 6; k++) { sc = Math.abs(M) / (h * Ac); const be = sc > scr ? Math.min(bb, 1.9 * ts * Math.sqrt(Ec / Math.max(sc, 1))) : bb; Ac = Acap + Astr + nb * be * ts; }
  sc = Math.abs(M) / (h * Ac);
  return { sc, st: Math.abs(M) / (h * At), Ac, At, scr, ts, nstr, bb, cu };
}
// хэмжээсжүүлэлт: n_des, түлш 100 %, V_C, Шренк — шахагдах панель 1.5·σ = 0.9·F_cy/1.05 болтол (бүрэн ачаалагдсан бүтэц)
function wSize(A, G) {
  const Ld = wLoads(A, G, A.ndes, 1, A === AFR.tr ? 648 : 230, "sch"), Ap = new Float64Array(NS + 1), tw = new Float64Array(NS + 1), tgt = 0.9 * ALU.up.Fcy / 1.575;
  for (let i = 0; i <= NS; i++) { const amin = 2.0 * A.tmin * G.wb[i]; let a = Math.max(amin, 1.5 * Math.abs(Ld.M[i]) / (G.h[i] * 330e6));
    for (let k = 0; k < 14; k++) { const r = wPanel(A, G, i, a, Ld.M[i]); a = Math.max(amin, a * (r.sc / tgt) ** 0.85); }
    Ap[i] = a; const qd = Math.abs(Ld.Q[i]) / (2 * G.h[i]) + Math.abs(Ld.T[i]) / (2 * G.Ae[i]); tw[i] = Math.max(A.twmin, 1.5 * qd / 190e6); }
  return { Ap, tw };
}
function wStress(A, G, SZ, Ld) {
  const out = [];
  for (let i = 0; i <= NS; i++) {
    const r = wPanel(A, G, i, SZ.Ap[i], Ld.M[i]), h = G.h[i], su = r.cu ? -r.sc : r.st, sl = r.cu ? r.st : -r.sc;
    const I = r.Ac * r.At * h * h / (r.Ac + r.At), qQ = Ld.Q[i] / (2 * h), qT = Ld.T[i] / (2 * G.Ae[i]);
    const mc = r.cu ? ALU.up : ALU.lo, mt = r.cu ? ALU.lo : ALU.up, sc = r.sc, st = r.st, tau = Math.max(Math.abs(qQ + qT), Math.abs(qQ - qT)) / SZ.tw[i];
    const MSc = sc > 1 ? 0.9 * mc.Fcy / (1.5 * sc) - 1 : 9, MSt = st > 1 ? Math.min(mt.Ftu / (1.5 * st), mt.Fty / st) - 1 : 9, MSs = tau > 1 ? ALU.lo.Fsu / (1.5 * tau) - 1 : 9;
    out.push({ su, sl, sc, st, scr: r.scr, ts: r.ts, nstr: r.nstr, bb: r.bb, Ac: r.Ac, At: r.At, EI: 0.5 * (ALU.up.E + ALU.lo.E) * I, qQ, qT, tauF: (qQ + qT) / SZ.tw[i], tauR: (qQ - qT) / SZ.tw[i], tauS: qT / r.ts, tw: SZ.tw[i], MSc, MSt, MSs, cu: r.cu });
  }
  return out;
}
function wDefl(G, Ld, ST) { const w = new Float64Array(NS + 1); let th = 0; for (let i = 1; i <= NS; i++) { const k0 = Ld.M[i - 1] / ST[i - 1].EI, k1 = Ld.M[i] / ST[i].EI, th1 = th + 0.5 * (k0 + k1) * G.dy; w[i] = w[i - 1] + 0.5 * (th + th1) * G.dy; th = th1; } return w; }
// w(s) ≈ s²(c₂ + c₃s + c₄s²) — хамгийн бага квадрат (3×3, Крамер)
function fitW(w) {
  const S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0];
  for (let i = 0; i <= NS; i++) { const s = i / NS, ph = [s * s, s ** 3, s ** 4]; for (let r = 0; r < 3; r++) { b[r] += ph[r] * w[i]; for (let q = 0; q < 3; q++) S[r][q] += ph[r] * ph[q]; } }
  const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = det(S); if (Math.abs(D) < 1e-30) return [0, 0, 0];
  return [0, 1, 2].map((k) => det(S.map((row, r) => row.map((v, q) => (q === k ? b[r] : v)))) / D);
}
// V–n хүрээ (EAS, далайн түвшин)
function vnEnv(A, C, Wkg) {
  const S = A.b * (A.cr + A.ct) / 2, WS = Wkg * GW / S, cb = (A.cr + A.ct) / 2, ms = (v) => v / 3.6;
  const nmax = C.nmax, nmin = C.af === "tr" ? -1.0 : -C.k * C.nmax;
  const VS = 3.6 * Math.sqrt(2 * WS / (RHO0 * A.CLmax)), VSn = 3.6 * Math.sqrt(2 * WS / (RHO0 * -A.CLmin)), VA = VS * Math.sqrt(nmax), VG = VSn * Math.sqrt(-nmin);
  const VC = C.vc ? C.vc * Math.sqrt(WS * 0.020885) * 1.852 : 648, VD = C.vd * VC;
  const mu = 2 * WS / (RHO0 * cb * A.a * GW), Kg = 0.88 * mu / (5.3 + mu), dn = (U, V) => Kg * RHO0 * U * ms(V) * A.a / (2 * WS);
  const dC = dn(15.24, VC), dD = dn(7.62, VD), gust = (V) => V <= VC ? dC * V / VC : lerp(dC, dD, clamp((V - VC) / (VD - VC), 0, 1));
  const stP = (V) => RHO0 * ms(V) ** 2 * A.CLmax / (2 * WS), stN = (V) => -RHO0 * ms(V) ** 2 * -A.CLmin / (2 * WS);
  const up = (V) => Math.min(nmax, stP(V)), lo = (V) => Math.max(V <= VC ? nmin : nmin * (VD - V) / (VD - VC), stN(V));
  const hiC = (V) => Math.max(up(V), Math.min(stP(V), 1 + gust(V))), loC = (V) => Math.min(lo(V), Math.max(stN(V), 1 - gust(V)));
  return { S, WS, nmax, nmin, VS, VSn, VA, VG, VC, VD, mu, Kg, dC, dD, gust, stP, stN, up, lo, hiC, loC };
}
MD.struct = (X) => {
  const P = X.p, SPAN = 11, X0 = -5.8, Y0 = 2.5, Z0 = 0.5, NX = 40, NZ = 4, NA = 14, EA = [0.3, 0.55, 0.8];
  let C = CAT[P.cat] || CAT.n, A = AFR[C.af], G = wGeo(A), SZ = wSize(A, G), LD = null, ST = null, LD1 = null, VN = null, KS = SPAN / (A.b / 2);
  let seed = newSeed(), RN = rng(seed), nNow = 1, ramp = null, wTip = 0, coef = [0, 0, 0], lastMeas = null, nRead = 0, vnRes = null, lmaxN = 1, msMin = 9, vnP = null;
  const gt = gate(8), ptS = { pts: [[0, 0]], c: "#16a34a", dots: 9, line: false };
  const U = { uSpan: { value: SPAN }, uBC: { value: new T.Vector3() } };
  const depthM = bend(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), U);
  const spM = bend(own(X, "#9aa5b1", { m: 0.75, r: 0.35, side: true }), U), strM = bend(own(X, "#c3cad3", { m: 0.7, r: 0.35, side: true }), U);
  const [rcv, rc] = canvas(256, 128); rc.fillStyle = "#c9d1da"; rc.fillRect(0, 0, 256, 128); rc.fillStyle = "#9aa4af"; rc.fillRect(0, 0, 256, 10); rc.fillRect(0, 118, 256, 10);
  rc.globalCompositeOperation = "destination-out"; [[60, 64, 30], [128, 64, 34], [196, 64, 30]].forEach(([x, y, r]) => { rc.beginPath(); rc.arc(x, y, r, 0, TAU); rc.fill(); }); rc.globalCompositeOperation = "source-over";
  rc.strokeStyle = "#8b96a2"; rc.lineWidth = 4; [[60, 64, 32], [128, 64, 36], [196, 64, 32]].forEach(([x, y, r]) => { rc.beginPath(); rc.arc(x, y, r, 0, TAU); rc.stroke(); });
  const ribTex = ctex(rcv), ribM = bend(own(X, "#ffffff", { m: 0.6, r: 0.4, side: true, map: ribTex, at: 0.5 }), U);
  const loM = bend(own(X, "#ffffff", { m: 0.3, r: 0.5, side: true, vc: true }), U), upM = bend(own(X, "#ffffff", { m: 0.3, r: 0.5, side: true, vc: true }), U);
  const fairM = bend(own(X, "#dbe4ee", { m: 0.2, r: 0.3, side: true, op: 0.16 }), U), fuelM = bend(own(X, "#38bdf8", { r: 0.2, op: 0.45, side: true }), U);
  const cutPlane = new T.Plane(new T.Vector3(1, 0, 0), 0); upM.clippingPlanes = [cutPlane];
  [spM, strM, ribM, loM, upM, fairM, fuelM].forEach((m) => (m.userData.keep = true));
  const wing = new T.Group(); X.add(wing, X0, Y0, Z0);
  let wg = null, skinLo = null, skinUp = null, fuelG = null;
  const zAt = (x, xi) => -Math.tan(A.sw * D2R) * x + (0.25 - xi) * lerp(A.cr, A.ct, x / SPAN) * KS, hAt = (x) => 0.85 * lerp(A.tc0, A.tc1, x / SPAN) * lerp(A.cr, A.ct, x / SPAN) * KS;
  const wS = (x) => { const s = clamp(x / SPAN, 0, 1), v = U.uBC.value; return s * s * (v.x + s * (v.y + s * v.z)); };
  function skinGeo(sgn) {
    const pos = new Float32Array((NX + 1) * (NZ + 1) * 3), col = new Float32Array(pos.length), idx = [];
    for (let i = 0; i <= NX; i++) for (let j = 0; j <= NZ; j++) { const x = SPAN * i / NX, xi = lerp(A.fs, A.rs, j / NZ), k = (i * (NZ + 1) + j) * 3; pos[k] = x; pos[k + 1] = sgn * hAt(x) / 2; pos[k + 2] = zAt(x, xi); }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const a = i * (NZ + 1) + j, b = a + 1, c = a + NZ + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("color", new T.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function fairGeo() { // NACA 00xx гадаргуу (тунгалаг), хайрцгийн эргэн тойронд
    const NI = 20, NJ = 30, pos = [], idx = [], yt = (x) => 5 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
    for (let i = 0; i <= NI; i++) { const x = SPAN * i / NI, c = lerp(A.cr, A.ct, x / SPAN) * KS, tc = lerp(A.tc0, A.tc1, x / SPAN);
      for (let j = 0; j < NJ; j++) { const u = j / NJ * 2, side = u < 1 ? 1 : -1, xi = 0.5 * (1 - Math.cos(Math.PI * (u < 1 ? u : 2 - u))); pos.push(x, side * tc * c * yt(xi), zAt(x, xi)); } }
    for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) { const a = i * NJ + j, b = i * NJ + (j + 1) % NJ, c = a + NJ, d = b + NJ; idx.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function fuelGeo(fill) {
    const parts = [];
    A.tanks.forEach(([a, b], k) => { const fl = fill[k] || 0; if (fl < 0.02) return;
      parts.push([sweepG(8, a * SPAN + 0.05, b * SPAN - 0.05, (x) => { const h = hAt(x), y0 = -h / 2 + 0.04, y1 = y0 + Math.max(0.01, (h - 0.08) * fl), zf = zAt(x, A.fs) - 0.03, zr = zAt(x, A.rs) + 0.03; return [[y0, zf], [y1, zf], [y1, zr], [y0, zr]]; })]); });
    return parts.length ? mergeG(parts) : null;
  }
  const mkM = (geo, m) => { const o = new T.Mesh(geo, m); o.customDepthMaterial = depthM; return o; };
  function build() {
    kill(wg); wg = new T.Group(); wing.add(wg); KS = SPAN / (A.b / 2);
    const sp = [], sr = [], rb = [];
    for (const xi of [A.fs, A.rs]) {
      sp.push([sweepG(16, 0, SPAN, (x) => { const z = zAt(x, xi), h = hAt(x) / 2 - 0.03, t = 0.016; return [[-h, z - t], [h, z - t], [h, z + t], [-h, z + t]]; })]);
      for (const sgn of [1, -1]) sp.push([sweepG(16, 0, SPAN, (x) => { const z = zAt(x, xi), h = hAt(x) / 2, fw = 0.05 * lerp(A.cr, A.ct, x / SPAN) * KS + 0.02, y0 = sgn > 0 ? h - 0.035 : -h, y1 = sgn > 0 ? h : -h + 0.035; return [[y0, z - fw], [y1, z - fw], [y1, z + fw], [y0, z + fw]]; })]);
    }
    for (let k = 1; k <= A.nstrV; k++) { const xi = lerp(A.fs, A.rs, k / (A.nstrV + 1)); for (const sgn of [1, -1]) sr.push([sweepG(12, 0, SPAN * 0.97, (x) => { const z = zAt(x, xi), h = hAt(x) / 2, y0 = sgn > 0 ? h - 0.06 : -h + 0.012, y1 = y0 + 0.048; return [[y0, z - 0.013], [y1, z - 0.013], [y1, z + 0.013], [y0, z + 0.013]]; })]); }
    for (let i = 0; i < A.ribs; i++) { const x = clamp(SPAN * i / (A.ribs - 1), 0.02, SPAN - 0.02), zf = zAt(x, A.fs), zr = zAt(x, A.rs), h = hAt(x) - 0.07; const g = new T.PlaneGeometry(zf - zr, h); g.rotateY(Math.PI / 2); rb.push([g, M4(x, 0, (zf + zr) / 2)]); }
    const spars = mkM(mergeG(sp), spM), strs = mkM(mergeG(sr), strM), ribs = mkM(mergeG(rb), ribM);
    skinLo = mkM(skinGeo(-1), loM); skinUp = mkM(skinGeo(1), upM); const fair = new T.Mesh(fairGeo(), fairM); fair.renderOrder = 2;
    wg.add(spars, strs, ribs, skinLo, skinUp, fair);
    X.tag(spars, "Урд ба ар лонжерон: хана (зүсэлт Q, мушгилт q = T/2A) + бүслүүр (гулзайлт M)"); X.tag(strs, "Стрингер (Z хэлбэр): бүрээсийг тогтворжуулж, тэнхлэгийн хүчийг авна");
    X.tag(ribs, "Нервюр: хэлбэрийг хадгалж, стрингерийн уртыг богиносгоно (хөнгөлөх нүхтэй)"); X.tag(skinLo, "Доод бүрээс 2024-T3 — суналтад (ядаргаанд тэсвэртэй)"); X.tag(skinUp, "Дээд бүрээс 7075-T6 — шахалтад (ил зүсэлт: огтлолоос үзүүр хүртэл)");
    fuelG = null;
  }
  function refuel() { if (fuelG) { fuelG.geometry.dispose(); wg.remove(fuelG); fuelG = null; } const L0 = LD || wLoads(A, G, 1, +P.fuel / 100, +P.V, P.dist); const g = fuelGeo(L0.fill); if (g) { fuelG = new T.Mesh(g, fuelM); fuelG.renderOrder = 1; wg.add(fuelG); X.tag(fuelG, "Далавчны түлшний сав (хайрцаг дотор) — инерцийн хөнгөлөлт өгнө"); } }
  // язгуурын тулгуур, дээд хүрээ, ачаалах цилиндрүүд
  const rig = new T.Group(); X.add(rig);
  rig.add(new T.Mesh(mergeG([boxG(0.6, 5.4, 4.6, X0 - 0.42, 2.7, Z0 - 0.4), boxG(1.6, 0.25, 5, X0 - 0.4, 0.12, Z0 - 0.4), boxG(0.18, 1.3, 0.9, X0 - 0.05, Y0, Z0 + 0.2), boxG(0.18, 1.3, 0.9, X0 - 0.05, Y0, Z0 - 1.4)]), X.mat("#475569", { m: 0.55, r: 0.45 })));
  rig.add(new T.Mesh(mergeG([boxG(13.4, 0.36, 0.4, 0.4, 6.7, Z0 - 0.6), boxG(0.32, 6.7, 0.32, 6.9, 3.35, Z0 - 0.6), boxG(0.9, 0.12, 1.2, 6.9, 0.06, Z0 - 0.6)]), X.mat("#f59e0b", { m: 0.35, r: 0.5 })));
  X.tag(rig, "Статик сорилын стенд: язгуурын реакцын хана (бэхэлгээ), дээд хүрээ, гидравлик цилиндрүүд");
  const actB = [], actR = [], pads = [], rodM = X.mat("#cbd5e1", { m: 0.85, r: 0.25 });
  EA.forEach((e) => { const b = X.cyl(0.13, 0.13, 1.3, "#1e40af", { m: 0.4, r: 0.4 }); X.add(b, X0 + e * SPAN, 5.3, Z0 - 0.6); actB.push(b); const r = new T.Mesh(cylG(0.045, 1, 10).translate(0, 0.5, 0), rodM); X.add(r); actR.push(r); const pd = X.box(0.5, 0.06, 0.7, "#334155", { r: 0.6 }); X.add(pd); pads.push(pd); X.tag(b, "Ачаалах гидравлик цилиндр (хүчний мэдрэгчтэй, хүчний хязгаар)"); });
  // ачааллын сумнууд (InstancedMesh): өргөх хүч ↑ (цэнхэр), инерц ↓ (улбар шар)
  const shG = cylG(0.028, 1, 8).translate(0, 0.5, 0), hdG = new T.ConeGeometry(0.075, 0.2, 12).translate(0, -0.1, 0);
  const aM = { lS: new T.InstancedMesh(shG, X.mat("#2563eb", { r: 0.4 }), NA), lH: new T.InstancedMesh(hdG, X.mat("#2563eb", { r: 0.4 }), NA), iS: new T.InstancedMesh(shG.clone(), X.mat("#f97316", { r: 0.4 }), NA), iH: new T.InstancedMesh(hdG.clone(), X.mat("#f97316", { r: 0.4 }), NA) };
  Object.values(aM).forEach((m) => { m.frustumCulled = false; wing.add(m); });
  X.tag(aM.lS, "Өргөх хүчний тархалт l(y) (Шренк эсвэл зууван)"); X.tag(aM.iS, "Инерцийн хөнгөлөлт n·g·(m_бүтэц + m_түлш)");
  // тензодатчик (огтлолд): дээд бүслүүр, доод бүслүүр, ханын розетка
  const gM = [own(X, "#facc15", { e: "#a16207", ei: 0.3 }), own(X, "#facc15", { e: "#a16207", ei: 0.3 }), own(X, "#facc15", { e: "#a16207", ei: 0.3 })];
  const gg = [X.box(0.4, 0.02, 0.24, gM[0]), X.box(0.4, 0.02, 0.24, gM[1]), X.box(0.34, 0.34, 0.02, gM[2])];
  gg.forEach((m, k) => { m.geometry.translate(0, -0.01, 0); wing.add(m); X.tag(m, ["Тензодатчик T1 — дээд бүслүүр (дарж унших)", "Тензодатчик T2 — доод бүслүүр (дарж унших)", "Розетка R3 — урд лонжероны хана, 0/45/90° (дарж унших)"][k], () => readGauges(k)); });
  const ringG = new T.BufferGeometry(), ringP = new Float32Array(15); ringG.setAttribute("position", new T.BufferAttribute(ringP, 3));
  const ring = new T.Line(ringG, new T.LineBasicMaterial({ color: X.col("#f43f5e"), depthTest: false, transparent: true })); ring.renderOrder = 9; ring.frustumCulled = false; wing.add(ring);
  const bd = board(X, 6.6, 3.2, { px: 1024, y: 3.15 }); X.add(bd.g, 0.9, 0, -3.25);
  X.label("Язгуурын бэхэлгээ", [X0 - 0.4, 5.6, Z0]); X.label("V–n диаграмм ба огтлол", [0.9, 6.6, -3.25]);
  const lbl = X.label("", [X0 + SPAN * 0.55, Y0 + 1.6, Z0 + 0.6], { cls: "big" });

  /* ---- тооцоо ---- */
  function recompute(keep) {
    C = CAT[P.cat] || CAT.n; const nA = AFR[C.af]; if (nA !== A) { A = nA; G = wGeo(A); SZ = wSize(A, G); build(); }
    const f = +P.fuel / 100; LD = wLoads(A, G, +P.n, f, +P.V, P.dist); ST = wStress(A, G, SZ, LD); LD1 = wLoads(A, G, 1, f, +P.V, P.dist);
    VN = vnEnv(A, C, A.W0 + f * A.Wf);
    const S1 = wStress(A, G, SZ, LD1), w1 = wDefl(G, LD1, S1); coef = fitW(w1); wTip = w1[NS];
    lmaxN = Math.max(1, ...LD1.l) * Math.max(C.nmax, 1); msMin = Math.min(...ST.map((q) => Math.min(q.MSc, q.MSt, q.MSs)));
    const V = VN, env = [], gu = [], gl = []; for (let v = 0; v <= V.VD + 0.1; v += V.VD / 80) { env.push([v, V.up(v)]); gu.push([v, 1 + V.gust(v)]); gl.push([v, 1 - V.gust(v)]); }
    env.push([V.VD, 0]); for (let v = V.VD; v >= 0; v -= V.VD / 80) env.push([v, V.lo(v)]);
    vnP = [{ pts: env, c: "#1d4ed8", w: 3, fill: 0.1 }, { pts: gu, c: "#16a34a", w: 2, dash: [10, 6] }, { pts: gl, c: "#16a34a", w: 2, dash: [10, 6] }, ptS];
    if (!keep) nNow = +P.n; refuel(); place(nNow); draw(); setChart();
  }
  const ex = () => (P.ex ? A.ex : 1) * KS; // м → дм (KS — дм/м масштаб), томруулалт
  const iSt = () => clamp(Math.round(+P.eta * NS), 0, NS);
  // хэлбэр, өнгө, сум — одоогийн ачаалал nn (статик сорилын явцад)
  const colLo = () => skinLo.geometry.attributes.color, colUp = () => skinUp.geometry.attributes.color;
  function paint(nn) {
    if (!ST) return; const k = LD.n ? nn / LD.n : 0, cl = colLo(), cu = colUp();
    for (let i = 0; i <= NX; i++) { const s = ST[Math.round(i * NS / NX)], al = Math.abs(s.sl * k) / (s.sl * k >= 0 ? ALU.lo.Fty : 0.9 * ALU.lo.Fcy), au = Math.abs(s.su * k) / (s.su * k >= 0 ? ALU.up.Fty : 0.9 * ALU.up.Fcy);
      for (let j = 0; j <= NZ; j++) { const q = (i * (NZ + 1) + j) * 3; cmap(al, cl.array, q); cmap(au, cu.array, q); } }
    cl.needsUpdate = true; cu.needsUpdate = true;
  }
  function place(nn) {
    const k = ex() * nn; U.uBC.value.set(coef[0] * k, coef[1] * k, coef[2] * k);
    const sc = 1.8 / lmaxN;
    for (let a = 0; a < NA; a++) { const x = SPAN * (a + 0.5) / NA, i = Math.round(x / SPAN * NS), z = zAt(x, (A.fs + A.rs) / 2), w = wS(x), h = hAt(x) / 2;
      const ll = LD1.l[i] * nn * sc, li = (LD1.ws[i] + LD1.wf[i]) * GW * nn * sc, sl = Math.sign(ll) || 1, si = Math.sign(li) || 1, Ll = Math.abs(ll), Li = Math.abs(li);
      const y0 = sl > 0 ? h + w + 0.02 : -h + w - 0.02, y1 = sl > 0 ? -h + w - 0.02 : h + w + 0.02;
      aM.lS.setMatrixAt(a, _m4.compose(_p.set(x, y0, z), _q.setFromEuler(_e.set(0, 0, sl > 0 ? 0 : Math.PI)), _s.set(1, Math.max(0.001, Ll - 0.2), 1)));
      aM.lH.setMatrixAt(a, _m4.compose(_p.set(x, y0 + sl * Math.max(0.2, Ll), z), _q.setFromEuler(_e.set(0, 0, sl > 0 ? 0 : Math.PI)), _s.set(Ll > 0.05 ? 1 : 0.001, 1, 1)));
      aM.iS.setMatrixAt(a, _m4.compose(_p.set(x, y1, z + 0.12), _q.setFromEuler(_e.set(0, 0, si > 0 ? Math.PI : 0)), _s.set(1, Math.max(0.001, Li - 0.2), 1)));
      aM.iH.setMatrixAt(a, _m4.compose(_p.set(x, y1 - si * Math.max(0.2, Li), z + 0.12), _q.setFromEuler(_e.set(0, 0, si > 0 ? Math.PI : 0)), _s.set(Li > 0.05 ? 1 : 0.001, 1, 1))); }
    Object.values(aM).forEach((m) => (m.instanceMatrix.needsUpdate = true));
    EA.forEach((e, k) => { const x = e * SPAN, z = zAt(x, (A.fs + A.rs) / 2), yt = Y0 + hAt(x) / 2 + wS(x); pads[k].position.set(X0 + x, yt, Z0 + z); seg(actR[k], X0 + x, 5.3, Z0 - 0.6, X0 + x, yt + 0.06, Z0 + z); actB[k].position.x = X0 + x; });
    const xc = +P.eta * SPAN, zf = zAt(xc, A.fs), zr = zAt(xc, A.rs), h = hAt(xc) / 2, w = wS(xc);
    for (let q = 0; q < 5; q++) { const up = q === 1 || q === 2, rr2 = q === 2 || q === 3; ringP[q * 3] = xc; ringP[q * 3 + 1] = (up ? h : -h) + w; ringP[q * 3 + 2] = rr2 ? zr : zf; } ringG.attributes.position.needsUpdate = true;
    cutPlane.constant = -(X0 + xc);
    gg[0].position.set(xc, h + w + 0.012, zf); gg[1].position.set(xc, -h + w - 0.002, zf); gg[2].position.set(xc, w, zf + 0.03);
    paint(nn);
  }
  /* ---- самбар: V–n ба огтлол ---- */
  function draw() {
    const s = ST[iSt()], V = VN, Vp = +P.V, np = +P.n;
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
      txt(c, `V–n диаграмм — ${C.nm}, W = ${nf((A.W0 + +P.fuel / 100 * A.Wf) / 1000, 2)} т`, 18, 24, { f: F(20, 800) });
      const Vx = V.VD * 1.08;
      const ny0 = Math.min(V.nmin, 1 - V.dC) - 0.4, ny1 = Math.max(V.nmax, 1 + V.dC, np) + 0.5;
      const ok = vnIn(Vp, np);
      ptS.pts[0][0] = Vp; ptS.pts[0][1] = np; ptS.c = ok.in ? "#16a34a" : "#dc2626";
      const g = gplot(c, 6, 40, W * 0.6, H - 44, vnP,
        { xr: [0, Vx], yr: [ny0, ny1], xl: "V_EAS, км/ц", yl: "n", fs: 16, lines: [{ y: V.nmax, n: `n_max ${V.nmax}`, c: "#1d4ed8" }, { y: V.nmin, n: `n_min ${nf(V.nmin, 2)}`, c: "#1d4ed8" }, { x: V.VA, n: "V_A", c: "#7c3aed" }, { x: V.VC, n: "V_C", c: "#7c3aed" }, { x: V.VD, n: "V_D", c: "#7c3aed" }, { x: V.VS, n: "V_S1", c: "#64748b" }] });
      // огтлол
      const x0 = W * 0.64, y0 = 60, bw = W * 0.33, bh = Math.min(150, bw * (G.h[iSt()] / G.wb[iSt()]) * 2.4 + 40);
      txt(c, `Огтлол y/(b/2) = ${nf(+P.eta, 2)} (n = ${nf(nNow, 2)})`, x0, 34, { f: F(19, 800) });
      c.lineWidth = 6; c.strokeStyle = "#64748b"; c.strokeRect(x0 + 10, y0 + 20, bw - 20, bh);
      const ku = nNow / (LD.n || 1), nb = Math.min(10, s.nstr + 2);
      for (let k = 0; k < nb; k++) { const xx = x0 + 10 + (bw - 20) * k / (nb - 1); const au = Math.abs(s.su * ku) / (s.su * ku >= 0 ? ALU.up.Fty : 0.9 * ALU.up.Fcy), al = Math.abs(s.sl * ku) / (s.sl * ku >= 0 ? ALU.lo.Fty : 0.9 * ALU.lo.Fcy);
        c.fillStyle = cmapS(au); c.beginPath(); c.arc(xx, y0 + 20, k === 0 || k === nb - 1 ? 12 : 8, 0, TAU); c.fill(); c.fillStyle = cmapS(al); c.beginPath(); c.arc(xx, y0 + 20 + bh, k === 0 || k === nb - 1 ? 12 : 8, 0, TAU); c.fill(); }
      txt(c, "урд", x0 + 4, y0 + 20 + bh / 2, { f: F(16, 700), c: "#475569", a: "left", halo: "#fff" }); txt(c, "ар", x0 + bw - 4, y0 + 20 + bh / 2, { f: F(16, 700), c: "#475569", a: "right", halo: "#fff" });
      const L = [[`σ дээд (${ALU.up.n}) = ${sg(s.su * ku / 1e6, 0)} МПа`, s.su * ku < 0 && s.sc * ku > s.scr ? "#b45309" : "#0f172a"], [`σ доод (${ALU.lo.n}) = ${sg(s.sl * ku / 1e6, 0)} МПа`, "#0f172a"],
        [`σ_cr бүрээс = ${nf(s.scr / 1e6, 0)} МПа (t = ${nf(s.ts * 1e3, 2)} мм, b = ${nf(s.bb * 1e3, 0)} мм)`, "#334155"], [`q_T = T/(2A) = ${nf(s.qT * ku / 1e3, 1)} Н/мм`, "#334155"],
        [`τ хана: урд ${nf(s.tauF * ku / 1e6, 0)}, ар ${nf(s.tauR * ku / 1e6, 0)} МПа`, "#334155"], [`MS (эцсийн): ${nf(Math.min(s.MSc, s.MSt, s.MSs), 2)}`, Math.min(s.MSc, s.MSt, s.MSs) < 0 ? "#dc2626" : "#15803d"]];
      L.forEach(([t, col], k) => txt(c, t, x0, y0 + bh + 62 + k * 30, { f: F(18, 700), c: col }));
      // өнгөт шкал
      const gy = H - 34; for (let k = 0; k < 60; k++) { c.fillStyle = cmapS(k / 59); c.fillRect(x0 + k * (bw / 60), gy, bw / 60 + 1, 14); }
      txt(c, "0", x0, gy + 26, { f: F(15, 700), c: "#475569" }); txt(c, "σ / F_зөвш = 1", x0 + bw, gy + 26, { f: F(15, 700), c: "#475569", a: "right" });
      if (vnRes) txt(c, vnRes, g.X0 + 10, g.Y0 + 16, { f: F(17, 800), c: ok.in ? "#15803d" : "#dc2626", halo: "#fff" });
    });
  }
  function vnIn(Vp, np) {
    const V = VN; if (Vp > V.VD + 1e-6) return { in: false, man: false, why: `V > V_D = ${nf(V.VD, 0)} км/ц` };
    const man = np <= V.up(Vp) + 1e-6 && np >= V.lo(Vp) - 1e-6, gst = np <= V.hiC(Vp) + 1e-6 && np >= V.loC(Vp) - 1e-6;
    const why = np > 0 && np > V.stP(Vp) ? `C_L > C_Lmax — онгоц уналтад орно (энэ хурдад n ≤ ${nf(V.stP(Vp), 2)})` : np < 0 && np < V.stN(Vp) ? "сөрөг уналт (C_L < C_Lmin)" : np > V.nmax ? `n > n_max = ${V.nmax}` : np < V.lo(Vp) ? `n < ${nf(V.lo(Vp), 2)}` : "";
    return { in: man || gst, man, gst, why };
  }
  /* ---- график ---- */
  function setChart() {
    if (!LD) return; const cv = P.cv || "M", xs = Array.from(G.y, (y) => y / G.s), k = 1e-3;
    if (cv === "s") {
      chart(X, { x: "y/(b/2)", y: "σ, МПа (хязгаарын ачаалал n)", series: [{ n: "σ дээд (7075-T6)", c: "#dc2626" }, { n: "σ доод (2024-T3)", c: "#2563eb" }, { n: "σ_cr бүрээс (−)", c: "#f59e0b" }], lines: [{ y: -0.9 * ALU.up.Fcy / 1.5e6, n: "−0.9F_cy/1.5", c: "#dc2626" }, { y: ALU.lo.Ftu / 1.5e6, n: "F_tu/1.5", c: "#2563eb" }], xr: [0, 1] });
      X.plotSet(0, xs.map((x, i) => [x, ST[i].su / 1e6])); X.plotSet(1, xs.map((x, i) => [x, ST[i].sl / 1e6])); X.plotSet(2, xs.map((x, i) => [x, -ST[i].scr / 1e6])); return;
    }
    if (cv === "p") {
      chart(X, { x: "y/(b/2)", y: "Ачаалал, кН/м", series: [{ n: "Өргөх хүч l(y)", c: "#2563eb" }, { n: "Инерц n·g·m(y)", c: "#f97316" }, { n: "Цэвэр p(y)", c: "#0f172a" }], xr: [0, 1] });
      X.plotSet(0, xs.map((x, i) => [x, LD.l[i] * k])); X.plotSet(1, xs.map((x, i) => [x, LD.n * GW * (LD.ws[i] + LD.wf[i]) * k])); X.plotSet(2, xs.map((x, i) => [x, LD.p[i] * k])); return;
    }
    const D = { Q: ["Хөндлөн хүч Q, кН", LD.Q, LD1.Q], M: ["Гулзайлтын момент M, кН·м", LD.M, LD1.M], T: ["Мушгих момент T, кН·м", LD.T, LD1.T] }[cv] || ["M", LD.M, LD1.M];
    chart(X, { x: "y/(b/2)", y: D[0], series: [{ n: `n = ${nf(LD.n, 2)}`, c: "#2563eb" }, { n: "n = 1", c: "#94a3b8" }, { n: "Тензодатчикаар", c: "#e11d48" }], type: "both", xr: [0, 1], lines: [{ x: +P.eta, c: "#f43f5e" }] });
    X.plotSet(0, xs.map((x, i) => [x, D[1][i] * k])); X.plotSet(1, xs.map((x, i) => [x, D[2][i] * k])); X.plotSet(2, cv === "M" && lastMeas ? lastMeas.pts : []);
  }
  /* ---- тензодатчик ---- */
  function readGauges(only) {
    if (!ST) return; const i = iSt(), s = ST[i], ku = nNow / (LD.n || 1), E1 = ALU.up.E, E2 = ALU.lo.E, Gs = ALU.lo.E / 2.66;
    const eu = s.su * ku / E1 * 1e6 * (1 + 0.012 * RN.g()) + 4 * RN.g(), el = s.sl * ku / E2 * 1e6 * (1 + 0.012 * RN.g()) + 4 * RN.g(), e45 = s.tauF * ku / Gs / 2 * 1e6 * (1 + 0.02 * RN.g()) + 4 * RN.g();
    const Mm = 0.5 * (Math.abs(el) * E2 * 1e-6 * s.At + Math.abs(eu) * E1 * 1e-6 * s.Ac) * G.h[i] * Math.sign(LD.M[i] || 1) / 1e3;
    nRead++; X.step(3);
    if (!lastMeas || lastMeas.n !== nf(nNow, 2)) lastMeas = { n: nf(nNow, 2), pts: [] }; lastMeas.pts.push([+P.eta, Mm]); if (lastMeas.pts.length > 30) lastMeas.pts.shift();
    X.row([+nNow.toFixed(2), +(+P.eta).toFixed(2), +(LD.M[i] * ku / 1e3).toFixed(1), Math.round(eu), Math.round(el), `${nf(eu * E1 * 1e-12, 0)} / ${nf(s.su * ku / 1e6, 0)}`, `${nf(el * E2 * 1e-12, 0)} / ${nf(s.sl * ku / 1e6, 0)}`, Math.round(e45)]);
    if (only != null) X.note(["T1 дээд бүслүүр", "T2 доод бүслүүр", "R3 ханын розетка"][only] + `: ${[Math.round(eu), Math.round(el), Math.round(e45)][only]} µε`);
    X.result(`<b>Тензодатчик (y/(b/2) = ${nf(+P.eta, 2)}, n = ${nf(nNow, 2)}):</b> ε<sub>дээд</sub> = ${Math.round(eu)} µε → σ = E·ε = ${nf(eu * E1 * 1e-12, 0)} МПа (тооцоо ${nf(s.su * ku / 1e6, 0)}); ε<sub>доод</sub> = ${Math.round(el)} µε → ${nf(el * E2 * 1e-12, 0)} МПа (тооцоо ${nf(s.sl * ku / 1e6, 0)}); розетка ε<sub>45</sub> = ${Math.round(e45)} µε → τ = 2G·ε<sub>45</sub> = ${nf(2 * Gs * e45 * 1e-12, 0)} МПа. ` +
      `Хэмжсэн хүчдэлээс M ≈ ½(σ<sub>доод</sub>A<sub>доод</sub> + |σ<sub>дээд</sub>|A<sub>дээд,эфф</sub>)·h = ${nf(Mm, 1)} кН·м (тооцоо ${nf(LD.M[i] * ku / 1e3, 1)}).${Math.abs(nNow - 1) < 0.01 && Math.abs(+P.n - 1) > 0.05 ? " <i>Анхаар: стенд одоогоор n = 1 — «Статик ачаалал өгөх»-ийг эхлээд ажиллуул.</i>" : ""}`);
    if (P.cv === "M") setChart(); draw(); X.sync();
  }
  function msCheck() {
    let w = { v: 9, i: 0, m: "" };
    ST.forEach((s, i) => { [[s.MSc, s.cu ? "дээд панель шахалт (7075-T6)" : "доод панель шахалт (2024-T3)"], [s.MSt, s.cu ? "доод панель суналт (2024-T3)" : "дээд панель суналт"], [s.MSs, "лонжероны ханын зүсэлт"]].forEach(([v, m]) => { if (v < w.v) w = { v, i, m }; }); });
    const s0 = ST[0], ib = ST.findIndex((s) => s.cu && s.sc > s.scr), ncr = s0.sc > 1 ? LD.n * s0.scr / s0.sc : Infinity;
    X.step(4);
    X.result(`<b>Аюулгүйн нөөц (n = ${nf(LD.n, 2)}, эцсийн = 1.5 × хязгаарын):</b> хамгийн бага MS = <b style="color:${w.v < 0 ? "#dc2626" : "#15803d"}">${nf(w.v, 2)}</b> — ${w.m}, y/(b/2) = ${nf(w.i / NS, 2)}. ` +
      `Язгуурт σ<sub>дээд</sub> = ${nf(s0.su / 1e6, 0)}, σ<sub>доод</sub> = ${nf(s0.sl / 1e6, 0)} МПа; бүрээсийн σ<sub>cr</sub> = 3.62E(t/b)² = ${nf(s0.scr / 1e6, 0)} МПа → дээд бүрээс n ≈ ${nf(ncr, 2)}-д долгиорно${ncr < 1 ? " (1g-д ч гэсэн — нимгэн бүрээс, Карманы эффектив өргөнөөр ажиллана)" : ncr < LD.n ? " (хязгаарын ачааллаас өмнө — эффектив өргөн буурч стрингер илүү ачаалагдана)" : " (хязгаарын ачааллаас дээш — шаардлага хангана)"}${ib >= 0 ? "" : ""}. ` +
      `Үзүүрийн хотойлт ≈ ${nf(wTip * LD.n, 2)} м (${nf(wTip * LD.n / G.s * 100, 1)} % хагас дэлгэцээр). ${w.v < 0 ? `<b>Бүтэц энэ ачааллыг даахгүй</b> — ${C.af === "ga" ? "онгоцны бүтэц утилити (n = 4.4)-д зориулагдсан; акробатын ангилалд бат бэхжүүлэх шаардлагатай." : "n_max = 2.5-аас дээш ачаалалд бүтцийг батлахгүй."}` : "Бүх огтлолд MS ≥ 0 — хязгаарын ачааллыг тэснэ."}`);
    if (w.v < 0) X.note(`MS = ${nf(w.v, 2)} < 0 — эвдрэл (${w.m})`, true);
  }
  function zfw() {
    const W = A.W0 + A.Wf, a = wLoads(A, G, VN.nmax, 0, +P.V, P.dist, W), b = wLoads(A, G, VN.nmax, 1, +P.V, P.dist, W), dM = (1 - b.M[0] / a.M[0]) * 100;
    X.step(5);
    X.result(`<b>Түлшний нөлөө (ижил нийт масс ${nf(W / 1000, 2)} т, n = ${VN.nmax}):</b> түлш 0 % (ачаа их) — язгуурын M = ${nf(a.M[0] / 1e3, 0)} кН·м; түлш 100 % (далавчинд ${nf(A.Wf / 1000, 2)} т) — M = ${nf(b.M[0] / 1e3, 0)} кН·м → <b>${nf(dM, 1)} %</b>-иар бага. ` +
      `${A.tanks.length > 1 ? "Гадна савыг сүүлд нь зарцуулдаг (бага моментын гар биш, том гарт байрлах масс илүү хөнгөлнө). " : ""}Иймээс түлшгүй үед ачаа их байх нь далавчинд хамгийн хүнд тохиолдол бөгөөд <b>хамгийн их түлшгүй масс (MZFW)</b>-аар хязгаарлагдана.`);
    chart(X, { x: "y/(b/2)", y: "M, кН·м (ижил нийт масс)", series: [{ n: "Түлш 0 % (MZFW тохиолдол)", c: "#dc2626" }, { n: "Түлш 100 %", c: "#16a34a" }], xr: [0, 1] });
    X.plotSet(0, Array.from(G.y, (y, i) => [y / G.s, a.M[i] / 1e3])); X.plotSet(1, Array.from(G.y, (y, i) => [y / G.s, b.M[i] / 1e3]));
  }

  const I = {
    title: "Далавчны хайрцаг бүтэц: ачааллын тархалт, хүчдэл, V–n хүрээ (CS-23/CS-25)",
    goal: "Ангиллын шаардлагаар (CS-23 нормал/утилити/акробат, CS-25) <b>V–n диаграмм</b> байгуулж ачааллын цэгийг шалгах; өргөх хүчний тархалт ба инерцийн хөнгөлөлтөөс далавчны дагуух <b>Q(y), M(y), T(y)</b>-г тооцоолох; лонжерон, стрингер, бүрээсний хүчдэл σ = M/(h·A), Бредтийн q = T/(2A), бүрээсийн тогтворгүйдлийг тодорхойлж <b>аюулгүйн нөөц MS</b>-ийг гаргах; статик сорилын стенд дээр тензодатчикаар баталгаажуулах.",
    kit: ["Далавчны хайрцгийн сорилын хэсэг (2 лонжерон, нервюр, Z стрингер, 7075-T6/2024-T3 бүрээс)", "Язгуурын реакцын хана, дээд хүрээ, 3 гидравлик цилиндр (хүчний мэдрэгчтэй, whiffletree)", "Тензодатчик 350 Ом (бүслүүр), 0/45/90° розетка (хана), Уитстоны гүүр, өсгөгч", "Хотойлт хэмжигч (LVDT)", "V–n тооцооны самбар, MMPDS хайлшийн утга (сургалтын)"],
    theory: "<p><b>V–n диаграмм</b> (CS-23.333–341, CS-25.333–341): уналтын шугам n = ρ₀V²C<sub>L</sub>/(2W/S) (EAS); n<sub>max</sub> — нормал 3.8, утилити 4.4, акробат 6.0, тээврийн 2.5; n<sub>min</sub> = −0.4·n<sub>max</sub> (акробат −0.5·n<sub>max</sub>), CS-25: −1.0. V<sub>A</sub> = V<sub>S1</sub>·√n<sub>max</sub>; V<sub>C</sub> ≥ 33·√(W/S) кт (W/S — фунт/фут², акробат 36); V<sub>D</sub> ≥ 1.40/1.50/1.55·V<sub>C</sub>. Тээврийн V<sub>D</sub>/V<sub>C</sub>-ийг 1.09 гэж авав (V<sub>MO</sub> 350 → V<sub>D</sub> 381 кт жишээ). V<sub>D</sub>-д сөрөг хил 0.</p>" +
      "<p><b>Гүст</b> (Праттын томьёо): Δn = K<sub>g</sub>·ρ₀·U<sub>de</sub>·V·a/(2W/S), K<sub>g</sub> = 0.88μ/(5.3 + μ), μ = 2(W/S)/(ρ·c̄·a·g); U<sub>de</sub> = 15.24 м/с (V<sub>C</sub>), 7.62 м/с (V<sub>D</sub>). Нийлмэл хүрээ = маневр ∪ гүст (уналтын шугамаар хязгаарлагдана).</p>" +
      "<p><b>Тархалт:</b> зууван l(y) = (4L/πb)·√(1 − (2y/b)²); Шренк l = ½[l<sub>зууван</sub> + L·c(y)/S]. Инерцийн хөнгөлөлт n·g·[m<sub>бүтэц</sub>(y) + m<sub>түлш</sub>(y)] + хөдөлгүүрийн цэгэн масс. <b>Q(y) = ∫<sub>y</sub><sup>b/2</sup>(l − n·g·m)dη, M(y) = ∫<sub>y</sub><sup>b/2</sup>Q dη</b>; T(y) — өргөх хүч 0.25c дээр, зүсэлтийн төв ≈ хайрцгийн төв, C<sub>m0</sub>·q·c², хөдөлгүүрийн урагшаа гар.</p>" +
      "<p><b>Огтлол</b> (хоёр бүслүүрт идеалчлал): <b>σ = M/(h·A<sub>панел</sub>)</b>. Шахагдах бүрээс σ<sub>cr</sub> = 3.62·E·(t/b)² (k = 4)-ээс хэтэрвэл <b>Карманы эффектив өргөн</b> b<sub>e</sub> = 1.9·t·√(E/σ) л ажиллана. Бредт: <b>q = T/(2A)</b>, τ = q/t; лонжероны хана q = Q/(2h) ± T/(2A). Хотойлт w'' = M/(EI).</p>" +
      "<p><b>Аюулгүйн нөөц:</b> эцсийн = 1.5 × хязгаарын (CS-25.303), хязгаарын ачаалалд урсалтгүй; <b>MS = F/(1.5·σ) − 1 ≥ 0</b>. MMPDS (сургалтын утга): 7075-T6 F<sub>tu</sub> 538, F<sub>ty</sub> 483, F<sub>cy</sub> 476 МПа; 2024-T3 F<sub>tu</sub> 441, F<sub>ty</sub> 324, F<sub>cy</sub> 269, F<sub>su</sub> 269 МПа; панелийн зөвшөөрөгдөх шахалт 0.9·F<sub>cy</sub>.</p>" +
      "<p><b>MZFW:</b> ижил нийт масстай үед далавчин дахь түлш язгуурын моментыг бууруулдаг тул түлшгүй (ачаа их) тохиолдол далавчинд хамгийн хүнд — хамгийн их түлшгүй масс тогтоогдоно. Бүтцийг тухайн онгоцны n<sub>des</sub>-д хэмжээсжүүлсэн (сургалтын загвар, нэгэн төрлийн хүчдэлтэй).</p>",
    safety: "Статик сорилын үед ачаалагдсан бүтээцийн доор, цилиндрийн хүрээнд орохыг хориглоно (хашаа, анхааруулах гэрэл); ачааллыг 20 %-ийн шатаар өгч тензодатчик, хотойлтыг шат бүрт шалгана; 67 %-аас дээш ачаалалд зөвхөн хяналтын өрөөнөөс; гидравлик цилиндрт хүчний хязгаарлагч, яаралтай зогсоох (E-stop); эвдрэх ачааллын сорилд хэлтэрхийн хамгаалалт. Онгоцон дээрх засварт далавчийг AMM-ийн дагуу (түлшний хэмжээ, домкратын цэг) ачаална.",
    steps: ["Ангилал, массыг сонгож V–n диаграммын V_S1, V_A, V_C, V_D, n_max, n_min-ийг тодорхойлно", "V–n цэгийг (V, n) сонгож маневр ба гүстийн хүрээнд байгаа эсэхийг шалгана", "Өргөх хүчний тархалт ба инерцийн хөнгөлөлтөөс Q(y), M(y), T(y)-г байгуулна", "Стендээр статик ачаалал өгч тензодатчикийн заалтыг уншиж тооцоотой харьцуулна", "Огтлол бүрийн σ, q = T/(2A), бүрээсийн тогтворгүйдэл, MS-ийг шалгана", "Ижил масстай үед түлш 0 ба 100 %-ийг харьцуулж MZFW-ийг тайлбарлана"],
    params: [
      { k: "cat", n: "Ангилал (норм)", opts: [["n", "CS-23 нормал (+3.8/−1.52)"], ["u", "CS-23 утилити (+4.4/−1.76)"], ["a", "CS-23 акробат (+6.0/−3.0)"], ["t", "CS-25 тээврийн (+2.5/−1.0)"]], v: "u" },
      { k: "n", n: "Ачааллын коэффициент n", min: -3, max: 7, step: 0.1, v: 3.8 },
      { k: "V", n: "Хурд V_EAS", u: "км/ц", min: 60, max: 760, step: 5, v: 220 },
      { k: "fuel", n: "Далавчны түлш", u: "%", min: 0, max: 100, step: 5, v: 50 },
      { k: "dist", n: "Өргөх хүчний тархалт", opts: [["sch", "Шренкийн ойролцоо"], ["ell", "Зууван (идеал)"]], v: "sch" },
      { k: "eta", n: "Огтлол y/(b/2)", min: 0, max: 0.95, step: 0.025, v: 0 },
      { k: "ex", n: "Хотойлтыг томруулж харуулах", bool: true, v: true },
      { k: "cv", n: "График", opts: [["M", "Гулзайлтын момент M(y)"], ["Q", "Хөндлөн хүч Q(y)"], ["T", "Мушгих момент T(y)"], ["s", "Бүрээсийн хүчдэл σ(y)"], ["p", "Ачааллын тархалт"]], v: "M" },
    ],
    actions: [{ k: "load", n: "Статик ачаалал өгөх", pri: true, icon: "play" }, { k: "gauge", n: "Тензодатчик унших", icon: "rec" }, { k: "vn", n: "V–n цэг шалгах", icon: "check" }, { k: "ms", n: "Аюулгүйн нөөц (MS)", icon: "info" }, { k: "zfw", n: "Түлшний нөлөө (MZFW)", icon: "drop" }],
    chart: { x: "y/(b/2)", y: "M, кН·м", type: "both", series: [{ n: "n", c: "#2563eb" }, { n: "n = 1", c: "#94a3b8" }, { n: "Тензодатчикаар", c: "#e11d48" }] },
    cols: ["n", "y/(b/2)", "M, кН·м", "ε дээд, µε", "ε доод, µε", "σ дээд хэмж./тооц., МПа", "σ доод хэмж./тооц., МПа", "ε45 хана, µε"],
    view: { pos: [0.6, 7.6, 16.2], target: [0.3, 3.4, -0.6] },
    reset() { seed = newSeed(); RN = rng(seed); ramp = null; lastMeas = null; nRead = 0; vnRes = null; nNow = 1; X.result(null); X.plotClear(); recompute(true); place(1); draw(); },
    onParam(k) {
      if (k === "cv") { setChart(); return; }
      if (k === "eta") { place(nNow); draw(); setChart(); X.step(2); return; }
      if (k === "ex") { place(nNow); return; }
      vnRes = null; recompute(true); ramp = { t: 0, n0: clamp(nNow, -4, 8), n1: +P.n, dur: 1.4 }; place(nNow); draw();
      if (k === "cat") { X.step(0); X.note(`${C.nm}: n = ${VN.nmax}/${nf(VN.nmin, 2)}, V_C = ${nf(VN.VC, 0)}, V_D = ${nf(VN.VD, 0)} км/ц`); }
      if (k === "n" || k === "V") X.step(1); if (k === "dist" || k === "fuel") X.step(2);
    },
    onAction(k) {
      if (k === "load") { const v = vnIn(+P.V, +P.n); if (!v.in) X.note(`Анхаар: (V, n) цэг V–n хүрээнээс гадуур — ${v.why || "хүрээнээс гадна"}`, true); ramp = { t: 0, n0: 1, n1: +P.n, dur: 5, st: 5 }; X.step(3); X.note("Стендийг n = 1-ээс 20 %-ийн 5 шатаар ачаална"); }
      else if (k === "gauge") readGauges();
      else if (k === "vn") { const v = vnIn(+P.V, +P.n), V = VN; X.step(0); X.step(1);
        vnRes = v.in ? (v.man ? "✓ маневрын хүрээнд" : "✓ гүстийн хүрээнд") : "✗ хүрээнээс гадуур";
        X.result(`<b>V–n (${C.nm}, W/S = ${nf(V.WS, 0)} Н/м²):</b> V<sub>S1</sub> = ${nf(V.VS, 0)}, V<sub>A</sub> = ${nf(V.VA, 0)}, V<sub>C</sub> = ${nf(V.VC, 0)}, V<sub>D</sub> = ${nf(V.VD, 0)} км/ц; n<sub>max</sub> = ${V.nmax}, n<sub>min</sub> = ${nf(V.nmin, 2)}; μ = ${nf(V.mu, 1)}, K<sub>g</sub> = ${nf(V.Kg, 3)}, гүст Δn(V<sub>C</sub>) = ±${nf(V.dC, 2)}, Δn(V<sub>D</sub>) = ±${nf(V.dD, 2)}. ` +
          `Цэг (V = ${+P.V} км/ц, n = ${nf(+P.n, 1)}): <b>${v.in ? (v.man ? "маневрын хүрээнд" : "маневрынхаас гадна боловч гүстийн хүрээнд — нийлмэл хүрээнд") : "хүрээнээс ГАДУУР"}</b>${v.why ? " — " + v.why : ""}.${V.dC + 1 > V.nmax ? " Гүстийн ачаалал n_max-аас их → энэ онгоцонд гүст тооцооны тохиолдол болно." : ""}`); draw(); }
      else if (k === "ms") msCheck();
      else if (k === "zfw") zfw();
    },
    tick(dt) {
      if (!ramp) return;
      ramp.t += dt; const ns = ramp.st || 1, Tst = ramp.dur / ns, kk = Math.min(ns - 1, Math.floor(ramp.t / Tst)), u = clamp((kk + ease(clamp((ramp.t - kk * Tst) / (0.7 * Tst), 0, 1))) / ns, 0, 1); nNow = lerp(ramp.n0, ramp.n1, u); place(nNow);
      setL(lbl, `n = ${nf(nNow, 2)}`);
      if (ramp.t >= ramp.dur) { ramp = null; nNow = +P.n; place(nNow); draw(); const s = ST[0]; X.note(`Ачаалал n = ${nf(nNow, 2)}: язгуурын M = ${nf(LD.M[0] / 1e3, 0)} кН·м, σ дээд ${nf(s.su / 1e6, 0)} МПа`); X.step(2); }
      else if (gt(dt)) draw();
    },
    read() {
      if (!LD) return []; const s = ST[iSt()], i = iSt(), ku = nNow / (LD.n || 1);
      return [["Онгоц", A === AFR.tr ? "CS-25 (A320 анги)" : "CS-23 (4 суудал)"], ["W / W/S", `${nf(LD.W / 1e3, 1)} кН / ${nf(VN.WS, 0)} Н/м²`], ["n_max / n_min", `${VN.nmax} / ${nf(VN.nmin, 2)}`], ["V_S1 / V_A / V_C / V_D", `${nf(VN.VS, 0)} / ${nf(VN.VA, 0)} / ${nf(VN.VC, 0)} / ${nf(VN.VD, 0)}`, "км/ц"],
        ["Стендийн ачаалал n", nf(nNow, 2)], ["Огтлол y", `${nf(G.y[i], 2)} м (${nf(+P.eta, 2)})`], ["Q / M / T", `${nf(LD.Q[i] * ku / 1e3, 1)} / ${nf(LD.M[i] * ku / 1e3, 1)} / ${nf(LD.T[i] * ku / 1e3, 1)}`, "кН, кН·м"],
        ["σ дээд / доод", `${nf(s.su * ku / 1e6, 0)} / ${nf(s.sl * ku / 1e6, 0)}`, "МПа"], ["σ_cr бүрээс", nf(s.scr / 1e6, 0), "МПа"], ["q = T/(2A)", nf(s.qT * ku / 1e3, 1), "Н/мм"], ["τ урд хана", nf(s.tauF * ku / 1e6, 0), "МПа"],
        ["MS (хамгийн бага)", nf(msMin, 2)], ["Үзүүрийн хотойлт", nf(wTip * nNow, 3), "м"], ["Язгуурын M", nf(LD.M[0] * ku / 1e3, 1), "кН·м"]];
    },
    busy: () => !!ramp,
    snap: () => ({ seed, nNow, ramp: ramp ? { t: ramp.t, n0: ramp.n0, n1: ramp.n1, dur: ramp.dur, st: ramp.st || 1 } : null, vnRes, meas: lastMeas, nRead }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; RN = rng(seed); recompute(true); nNow = clamp(fin(+s.nNow, 1), -4, 8); vnRes = typeof s.vnRes === "string" ? s.vnRes.slice(0, 40) : null; nRead = clamp(+s.nRead || 0, 0, 1e6) | 0;
      ramp = s.ramp && typeof s.ramp === "object" ? { t: clamp(fin(+s.ramp.t), 0, 10), n0: clamp(fin(+s.ramp.n0, 1), -4, 8), n1: clamp(fin(+s.ramp.n1, 1), -4, 8), dur: clamp(fin(+s.ramp.dur, 3.5), 0.5, 10), st: clamp(Math.round(fin(+s.ramp.st, 1)), 1, 5) } : null;
      lastMeas = s.meas && Array.isArray(s.meas.pts) ? { n: String(s.meas.n).slice(0, 8), pts: s.meas.pts.slice(-30).filter(Array.isArray).map((p) => [clamp(fin(+p[0]), 0, 1), fin(+p[1])]) } : null;
      place(nNow); draw(); setChart();
    },
    dispose() { kill(wg); depthM.dispose(); [spM, strM, ribM, loM, upM, fairM, fuelM].forEach((m) => m.dispose()); ribTex.dispose(); Object.values(aM).forEach((m) => m.geometry.dispose()); gM.forEach((m) => m.dispose()); ringG.dispose(); ring.material.dispose(); },
  };
  build(); shadow(rig);
  return I;
};

/* ======================= turbine — Турбофаны цикл, асаалт ======================= */
const CPC = 1004.5, GC = 1.4, CPH = 1150, GH = 1.333, LHV = 43.0e6, RG = 287.05;
function isa(hkm) { const h = hkm * 1000; let T0, p; if (h <= 11000) { T0 = 288.15 - 0.0065 * h; p = 101325 * (T0 / 288.15) ** 5.2559; } else { T0 = 216.65; p = 22632 * Math.exp(-(h - 11000) / 6341.6); } return { T: T0, p, a: Math.sqrt(GC * RG * T0) }; }
// станцаар (SAE ARP755): 0 орчин, 2 сэнсний урд, 13 сэнсний гадна урсгал, 21 цөмийн оролт, 25 HPC-ийн оролт, 3 HPC-ийн гаралт, 4 турбины өмнө,
// 45 HPT-ийн гаралт, 5 LPT-ийн гаралт, 9/19 хошууны гаралт (p₉ = p₀ бүрэн тэлэлт)
function cycle(o) {
  const A = isa(o.h), M0 = o.M, T0 = A.T, p0 = A.p, v0 = M0 * A.a, rr0 = 1 + 0.2 * M0 * M0;
  const Tt0 = T0 * rr0, pt0 = p0 * rr0 ** 3.5, pt2 = pt0 * (M0 > 0.01 ? 0.995 : 0.99), Tt2 = Tt0;
  const ec = 0.905, et = 0.91, kc = (GC - 1) / (GC * ec), kt = (GH - 1) * et / GH, pif = o.FPR, pib = o.PIB, pihc = Math.max(1.5, o.OPR / (pif * pib));
  const Tt13 = Tt2 * pif ** kc, pt13 = pt2 * pif, Tt25 = Tt13 * pib ** kc, pt25 = pt13 * pib, Tt3 = Tt25 * pihc ** kc, pt3 = pt25 * pihc;
  const Tt4 = Math.max(o.T4, Tt3 + 50), pt4 = pt3 * 0.955, f = Math.max(1e-4, (CPH * Tt4 - CPC * Tt3) / (0.995 * LHV - CPH * Tt4)), em = 0.99;
  const Tt45 = Tt4 - CPC * (Tt3 - Tt25) / (em * CPH * (1 + f)), pt45 = pt4 * (Tt45 / Tt4) ** (1 / kt);
  const Tt5 = Tt45 - CPC * ((Tt25 - Tt13) + (1 + o.BPR) * (Tt13 - Tt2)) / (em * CPH * (1 + f)), ok = Tt5 > 0.5 * Tt2;
  const pt5 = ok ? pt45 * (Tt5 / Tt45) ** (1 / kt) : p0 * 0.5;
  const nz = (cp, Tt, pt, g) => { const pr = Math.max(1, pt / p0), T9 = Tt * pr ** (-(g - 1) / g); return [Math.sqrt(Math.max(0, 2 * cp * (Tt - T9))) * 0.985, T9]; };
  const [v9, T9] = ok ? nz(CPH, Tt5, pt5 * 0.99, GH) : [0, Tt5], [v19, T19] = nz(CPC, Tt13, pt13 * 0.985, GC);
  const d2 = pt2 / 101325, th2 = Tt2 / 288.15, m0 = o.mc * d2 / Math.sqrt(th2), mc = m0 / (1 + o.BPR), mb = m0 - mc;
  const Fc = mc * ((1 + f) * v9 - v0), Fb = mb * (v19 - v0), Fn = Fc + Fb, mf = f * mc, dKE = 0.5 * (mc * (1 + f) * v9 * v9 + mb * v19 * v19 - m0 * v0 * v0);
  const EGT = Tt45 - 0.25 * (Tt45 - Tt5);
  return { T0, p0, v0, Tt2, pt2, Tt13, pt13, Tt25, pt25, Tt3, pt3, Tt4, pt4, Tt45, pt45, Tt5, pt5, T9, T19, f, v9, v19, m0, mc, mb, Fc, Fb, F: Fn, mf, TSFC: Fn > 1 ? mf / Fn * 1e6 : NaN, eth: dKE > 0 ? dKE / (mf * LHV) : 0, ep: dKE > 0 ? Fn * v0 / dKE : 0, pihc, EGT, ok: ok && pt5 > p0 * 1.02 };
}
// хэсэгчилсэн чадал φ (0 — газрын сул ажиллагаа, 1 — хөөрөлт): сургалтын ажлын шугам
const partOp = (D, phi) => ({ BPR: D.BPR, FPR: 1 + (D.FPR - 1) * (0.10 + 0.90 * phi ** 1.4), PIB: 1 + (D.PIB - 1) * (0.2 + 0.8 * phi), OPR: 1 + (D.OPR - 1) * (0.14 + 0.86 * phi ** 1.25), T4: 860 + (D.T4 - 860) * phi ** 0.85, mc: D.mc * (0.22 + 0.78 * phi ** 0.9), h: D.h, M: D.M });
const N2I = 58.5, n1of = (phi) => 19.5 + 80.5 * Math.pow(clamp(phi, 0, 1.05), 1.1), n2of = (phi) => N2I + 41.5 * Math.pow(clamp(phi, 0, 1.05), 0.75), phiOf = (n2) => Math.pow(clamp((n2 - N2I) / 41.5, 0, 1.06), 1 / 0.75);
const FSH = "float hh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\nfloat nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hh(i), hh(i + vec2(1.0, 0.0)), f.x), mix(hh(i + vec2(0.0, 1.0)), hh(i + vec2(1.0, 1.0)), f.x), f.y); }\n";
MD.turbine = (X) => {
  const P = X.p, XE = -1.4, YE = 3.25, low = isLow(), NC = low ? 520 : 1100, NB = low ? 420 : 900;
  let D = null, CY = null, PT = null, seed = newSeed(), RN = rng(seed);
  // хөдөлгүүрийн төлөв
  const S = { st: "off", N1: 0, N2: 0, EGT: 15, FF: 0, sv: false, fuel: false, ign: false, lit: false, t: 0, tf: 0, lt: 3, pool: 0, peak: 0, stall: 0, crank: 0, flt: "none", over: 0, msg: "", tStart: 0, tIdle: 0, abortWhy: "", stab: 0, hungT: 0, lastN2: 0, rec: 0, ok: false, tFuelN2: 0 };
  const HB = new Float32Array(400 * 4); let hN = 0; // трендийн буфер [t, N1, N2, EGT] × 400 (tick-д массив үүсгэхгүй)
  const gd = gate(8), gp = gate(2), gc = gate(4);
  // ---- 3D: хөдөлгүүрийн бүлэг (тэнхлэг +x) ----
  const eng = new T.Group(); X.add(eng, XE, YE, 0);
  const lath = (pts, seg, ph0, phl) => { const g = new T.LatheGeometry(pts.map(([x, r]) => new T.Vector2(r, x)), seg, ph0, phl); g.rotateZ(-Math.PI / 2); return g; };
  const CUT = [0, Math.PI * 1.5];
  // гондол (зүсэлттэй), цөмийн бүрээс, гадна урсгалын суваг
  const nac = new T.Mesh(lath([[-5.55, 2.2], [-5.75, 2.34], [-5.6, 2.5], [-4.6, 2.56], [-1.5, 2.5], [0.5, 2.22], [0.8, 2.02], [0.6, 1.96], [-1.5, 2.06], [-3.9, 2.12], [-5.0, 2.14], [-5.55, 2.2]], 56, ...CUT), own(X, "#e5e7eb", { m: 0.55, r: 0.35, side: true }));
  const cowl = new T.Mesh(lath([[-4.15, 1.12], [-4.05, 1.3], [-3.2, 1.42], [-1.0, 1.45], [1.2, 1.38], [2.8, 1.18], [3.6, 1.04], [3.55, 1.0], [2.7, 1.12], [1.2, 1.18], [-1.0, 1.08], [-3.0, 1.06], [-4.15, 1.12]], 48, ...CUT), own(X, "#94a3b8", { m: 0.6, r: 0.35, side: true }));
  eng.add(nac, cowl); X.tag(nac, "Гондол (зүсэлт): оролт, сэнсний бүрээс, тойрох урсгалын хошуу"); X.tag(cowl, "Цөмийн бүрээс — тойрох (13→19) ба цөмийн урсгалыг тусгаарлана");
  // цөмийн хийн замын хана — T-өнгө (vertex color)
  const CP = [[-4.1, 0.62, 1.1], [-3.4, 0.68, 1.04], [-3.0, 0.7, 1.02], [-1.8, 0.76, 0.96], [-0.7, 0.8, 0.92], [-0.55, 0.7, 1.08], [0.45, 0.72, 1.08], [0.62, 0.8, 0.96], [1.2, 0.8, 1.05], [2.1, 0.8, 1.22], [2.75, 0.78, 1.34], [3.5, 0.52, 1.0]];
  const gpG = lath(CP.map(([x, , rt]) => [x, rt + 0.01]), 40, ...CUT), gpCol = new Float32Array(gpG.attributes.position.count * 3); gpG.setAttribute("color", new T.BufferAttribute(gpCol, 3));
  const gpM = own(X, "#ffffff", { m: 0.2, r: 0.55, side: true, vc: true }), gpath = new T.Mesh(gpG, gpM); eng.add(gpath); X.tag(gpath, "Цөмийн хийн зам: өнгө = тоормозлосон температур T_t (цэнхэр ≈ 290 K → улаан ≈ 1800 K)");
  const hubM = X.mat("#64748b", { m: 0.7, r: 0.3 }), hub = new T.Mesh(lath([[-4.6, 0.0], [-4.6, 0.55], [-4.1, 0.62], [-3.0, 0.7], [-0.7, 0.8], [0.62, 0.8], [2.75, 0.78], [3.5, 0.52], [4.3, 0.05]], 36), hubM); eng.add(hub);
  // шатаах камер: цагираг дөл (shader) + форсунк
  const flM = new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uI: { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: "varying vec2 vUv;\nvoid main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform float uT, uI; varying vec2 vUv;\n" + FSH + "void main(){ float n = nn(vec2(vUv.x * 60.0, vUv.y * 6.0 - uT * 9.0)) * 0.6 + nn(vec2(vUv.x * 140.0 + uT, vUv.y * 14.0 - uT * 15.0)) * 0.4; float core = smoothstep(0.0, 0.35, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y)); vec3 c = mix(vec3(1.0, 0.35, 0.05), vec3(1.0, 0.85, 0.45), n); c = mix(c, vec3(0.45, 0.6, 1.0), smoothstep(0.75, 1.0, n) * 0.5); gl_FragColor = vec4(c * uI * (0.6 + 0.8 * n) * core, 1.0); }" });
  const flame = new T.Mesh(lath([[-0.45, 0.78], [-0.2, 0.86], [0.15, 0.9], [0.5, 0.86]], 48, ...CUT), flM); flame.renderOrder = 6; eng.add(flame);
  const combM = X.mat("#a8a29e", { m: 0.7, r: 0.35 }), comb = new T.Mesh(lath([[-0.6, 1.1], [0.55, 1.1], [0.55, 1.14], [-0.6, 1.14]], 40, ...CUT), combM); eng.add(comb); X.tag(comb, "Цагираг шатаах камер: 20 форсунк, 2 оч асаагч (IGN A/B)");
  // роторууд: LP (сэнс, бустер, LPT, гол), HP (HPC, HPT, гол)
  const lp = new T.Group(), hp = new T.Group(); eng.add(lp, hp);
  const fbG = new T.BoxGeometry(0.58, 1.5, 0.045, 1, 8, 1); { const p = fbG.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 1.5 + 0.5, a = lerp(0.35, 1.1, y), x = p.getX(i) * lerp(1, 0.78, y), z = p.getZ(i); p.setXYZ(i, x * Math.cos(a) - z * Math.sin(a), p.getY(i), x * Math.sin(a) + z * Math.cos(a)); } fbG.computeVertexNormals(); }
  const bladeMat = (X2, c) => X.mat(c, { m: 0.8, r: 0.3 });
  function ring(im, k0, n, x, r0, r1, chord, beta, ph = 0) { for (let i = 0; i < n; i++) { const a = ph + i * TAU / n; _q.setFromEuler(_e.set(a, 0, 0)); const qb = new T.Quaternion().setFromEuler(new T.Euler(0, beta, 0)); _q.multiply(qb); im.setMatrixAt(k0 + i, _m4.compose(_p.set(x, (r0 + r1) / 2 * Math.cos(a), (r0 + r1) / 2 * Math.sin(a)), _q, _s.set(chord, r1 - r0, 0.025))); } return k0 + n; }
  const fan = new T.InstancedMesh(fbG, X.mat("#cbd5e1", { m: 0.85, r: 0.28 }), 24); for (let i = 0; i < 24; i++) { const a = i * TAU / 24; _q.setFromEuler(_e.set(a, 0, 0)); fan.setMatrixAt(i, _m4.compose(_p.set(-4.85, 1.33 * Math.cos(a), 1.33 * Math.sin(a)), _q, _s.set(1, 1, 1))); } lp.add(fan);
  const spin = new T.Mesh(lath([[-5.65, 0.0], [-5.3, 0.33], [-4.9, 0.55], [-4.6, 0.58]], 28), X.mat("#1f2937", { m: 0.6, r: 0.35 })); lp.add(spin);
  const ubG = new T.BoxGeometry(1, 1, 1);
  const lpB = new T.InstancedMesh(ubG, bladeMat(X, "#d1d5db"), 3 * 36 + 4 * 46); let k = 0;
  [[-3.95, 0.64, 1.08], [-3.7, 0.66, 1.06], [-3.45, 0.68, 1.04]].forEach(([x, r0, r1]) => (k = ring(lpB, k, 36, x, r0, r1, 0.16, 0.7)));
  [[1.45, 0.82, 1.1], [1.85, 0.82, 1.17], [2.25, 0.81, 1.25], [2.62, 0.8, 1.32]].forEach(([x, r0, r1]) => (k = ring(lpB, k, 46, x, r0, r1, 0.2, -0.8)));
  lp.add(lpB); const lps = new T.Mesh(cylG(0.16, 7.2, 14, "x"), X.mat("#9ca3af", { m: 0.85, r: 0.25 })); lps.position.x = -1.0; lp.add(lps);
  const hpB = new T.InstancedMesh(ubG, bladeMat(X, "#e5e7eb"), 9 * 30 + 2 * 44); k = 0;
  for (let s = 0; s < 9; s++) { const x = lerp(-2.85, -0.85, s / 8), r0 = lerp(0.71, 0.8, s / 8), r1 = lerp(1.0, 0.92, s / 8); k = ring(hpB, k, 30, x, r0, r1, 0.13, 0.75); }
  [[0.72, 0.8, 0.97], [1.02, 0.8, 1.02]].forEach(([x, r0, r1]) => (k = ring(hpB, k, 44, x, r0, r1, 0.14, -0.9)));
  hp.add(hpB); const hps = new T.Mesh(cylG(0.3, 4.0, 18, "x"), X.mat("#78716c", { m: 0.8, r: 0.3 })); hps.position.x = -1.0; hp.add(hps);
  const stv = new T.InstancedMesh(ubG, X.mat("#94a3b8", { m: 0.7, r: 0.35 }), 44 + 3 * 40 + 8 * 32 + 2 * 40); k = 0;
  k = ring(stv, k, 44, -4.0, 1.46, 2.1, 0.32, -0.25);
  [[-3.82, 0.65, 1.07], [-3.57, 0.67, 1.05], [-3.3, 0.69, 1.03]].forEach(([x, r0, r1]) => (k = ring(stv, k, 40, x, r0, r1, 0.12, -0.5, 0.05)));
  for (let s = 0; s < 8; s++) { const x = lerp(-2.72, -0.97, s / 7), r0 = lerp(0.72, 0.8, s / 7), r1 = lerp(1.0, 0.93, s / 7); k = ring(stv, k, 32, x, r0, r1, 0.1, -0.55, 0.05); }
  [[0.6, 0.8, 0.96], [1.25, 0.8, 1.06]].forEach(([x, r0, r1]) => (k = ring(stv, k, 40, x, r0, r1, 0.12, 0.6, 0.04)));
  eng.add(stv); [fan, lpB, hpB, stv].forEach((m) => (m.instanceMatrix.needsUpdate = true));
  X.tag(fan, "Сэнс (24 өргөн хөвчит ир, Ti) — нийт түлхэлтийн ≈ 80 %-ийг тойрох урсгалаар"); X.tag(lpB, "LP ротор: 3 шат бустер (LPC) + 4 шат LPT — N1"); X.tag(hpB, "HP ротор: 9 шат HPC + 2 шат HPT — N2"); X.tag(stv, "Чиглүүлэгч аппарат: OGV, IGV/VSV, турбины хошуу (NGV)");
  // зогсоол (тээврийн тавиур)
  const stand = new T.Mesh(mergeG([boxG(9.6, 0.2, 0.22, -0.6, 0.12, 1.5), boxG(9.6, 0.2, 0.22, -0.6, 0.12, -1.5), boxG(0.22, 0.2, 3.2, -4.8, 0.12, 0), boxG(0.22, 0.2, 3.2, 3.6, 0.12, 0), boxG(0.18, 0.62, 0.18, -3.6, 0.42, 0.75), boxG(0.18, 0.62, 0.18, -3.6, 0.42, -0.75), boxG(0.45, 0.1, 1.9, -3.6, 0.72, 0),
    boxG(0.18, 1.7, 0.18, 1.6, 0.95, 0.6), boxG(0.18, 1.7, 0.18, 1.6, 0.95, -0.6), boxG(0.45, 0.1, 1.4, 1.6, 1.82, 0), boxG(0.16, 0.16, 3.0, -3.6, 0.2, 0), boxG(0.16, 0.16, 2.6, 1.6, 0.2, 0)]), X.mat("#f59e0b", { m: 0.3, r: 0.5 }));
  X.add(stand, XE, 0, 0); X.tag(stand, "Хөдөлгүүрийн тээврийн/туршилтын тавиур (сорилын стендийн загвар)");
  // бөөмс: цөм (T-өнгө), тойрох урсгал
  const pc = puffs(X, NC, { size: 0.13, op: 0.75, colors: true, add: true }), pb = puffs(X, NB, { c: "#bfdbfe", size: 0.1, op: 0.45 }); eng.add(pc.pts, pb.pts);
  const cS = new Float32Array(NC), cA = new Float32Array(NC), cR = new Float32Array(NC), bS = new Float32Array(NB), bA = new Float32Array(NB), bR = new Float32Array(NB);
  { const r = rng(77); for (let i = 0; i < NC; i++) { cS[i] = r(); cA[i] = r() * TAU; cR[i] = 0.15 + 0.7 * r(); } for (let i = 0; i < NB; i++) { bS[i] = r(); bA[i] = r() * TAU; bR[i] = 0.1 + 0.8 * r(); } }
  const CPX = [-5.4, ...CP.map((q) => q[0]), 5.6], CPH0 = [0.58, ...CP.map((q) => q[1]), 0.3], CPT = [1.6, ...CP.map((q) => q[2]), 0.85];
  const BPX = [-5.6, -4.1, -3.0, -1.0, 0.8, 4.2], BPI = [0.6, 1.3, 1.42, 1.45, 1.4, 1.2], BPO = [2.15, 2.12, 2.08, 2.04, 2.0, 1.75];
  const STX = [-5.6, -4.9, -4.1, -3.05, -0.7, -0.5, 0.6, 1.25, 2.75, 3.6, 5.6], STT = new Float32Array(STX.length);
  const tOf = (x) => { if (x <= STX[0]) return STT[0]; for (let i = 1; i < STX.length; i++) if (x <= STX[i]) return lerp(STT[i - 1], STT[i], (x - STX[i - 1]) / (STX[i] - STX[i - 1])); return STT[STX.length - 1]; };
  const pathAt = (XS, A0, B0, u, out) => { const xx = lerp(XS[0], XS[XS.length - 1], u); let i = 1; while (i < XS.length - 1 && xx > XS[i]) i++; const f = clamp((xx - XS[i - 1]) / (XS[i] - XS[i - 1]), 0, 1); out[0] = xx; out[1] = lerp(A0[i - 1], A0[i], f); out[2] = lerp(B0[i - 1], B0[i], f); return out; };
  const _pa = [0, 0, 0];
  // ECAM (E/WD) дэлгэц ба асаалтын самбар
  const ec = board(X, 3.6, 2.7, { px: 900, y: 2.3, bg: "#05080f", frame: "#111827" }); X.add(ec.g, 6.0, 0, -1.0, -0.42); X.tag(ec.g, "Хөдөлгүүрийн заалт (E/WD): N1, EGT, N2, FF, асаалтын мэдээ");
  const ped = new T.Group(); X.add(ped, 5.3, 0, 2.2, -0.3); ped.add(X.rbox(1.4, 1.2, 0.9, 0.06, "#334155", { r: 0.5 }));
  const mst = X.box(0.18, 0.12, 0.42, own(X, "#e5e7eb", { m: 0.4, r: 0.4 })); mst.position.set(-0.3, 1.2, 0.05); ped.add(mst);
  const knob = X.cyl(0.21, 0.21, 0.1, "#111827"); knob.position.set(0.35, 1.2, 0.05); ped.add(knob); const knI = X.box(0.04, 0.03, 0.2, "#f8fafc"); knI.position.set(0.35, 1.31, 0.1); ped.add(knI);
  X.tag(mst, "ENG MASTER (түлшний HP хавхлага + IGN) — дарж асаах/унтраах", () => act(S.fuel ? "abort" : (P.mode === "man" ? "fuel" : "start"))); X.tag(knob, "ENG MODE: NORM / IGN-START — дарж асаалт эхлүүлэх", () => act("start"));
  X.label("Сэнс", [XE - 4.85, YE + 2.75, 0]); X.label("HPC", [XE - 1.9, YE + 1.9, 0.6]); X.label("Шатаах камер", [XE + 0, YE + 1.8, 0.8]); X.label("HPT / LPT", [XE + 1.9, YE + 2.0, 0.6]); X.label("Хошуу", [XE + 4.2, YE + 1.3, 0]);
  const lbl = X.label("", [XE - 1, YE + 3.4, 0], { cls: "big" });

  /* ---- тооцоо ---- */
  function design() { return { BPR: +P.BPR, FPR: +P.FPR, PIB: 1.9, OPR: +P.OPR, T4: +P.T4, mc: 405, h: +P.h, M: +P.M }; }
  const NP = 21, PF = new Float64Array(NP), PFF = new Float64Array(NP), PE = new Float64Array(NP), PV9 = new Float64Array(NP), PV19 = new Float64Array(NP), PTS = new Float64Array(NP * 6), PTSFC = new Float64Array(NP);
  function recompute() {
    D = design(); CY = cycle(D);
    for (let i = 0; i < NP; i++) { const c = cycle(partOp(D, i / (NP - 1))); PF[i] = Math.max(0, c.F); PFF[i] = c.mf * 3600; PE[i] = c.EGT - 273.15; PV9[i] = c.v9; PV19[i] = c.v19; PTSFC[i] = c.TSFC;
      [c.Tt2, c.Tt25, c.Tt3, c.Tt4, c.Tt45, c.Tt5].forEach((v, j) => (PTS[i * 6 + j] = v)); }
  }
  const pint = (A, phi) => { const u = clamp(phi, 0, 1) * (NP - 1), i = Math.min(NP - 2, Math.floor(u)); return lerp(A[i], A[i + 1], u - i); };
  const pts6 = (phi, j) => { const u = clamp(phi, 0, 1) * (NP - 1), i = Math.min(NP - 2, Math.floor(u)); return lerp(PTS[i * 6 + j], PTS[(i + 1) * 6 + j], u - i); };
  const Tamb = () => isa(+P.h).T - 273.15;
  const fault = () => S.flt;
  /* ---- асаалт, ажиллагааны динамик (сургалтын загвар, 0.05 с алхам) ---- */
  function step(h) {
    const ta = Tamb(), flt = fault(), idleFF = PFF[0], egtI = PE[0] - ta; S.t += h;
    if (S.crank > 0) { S.crank -= h; if (S.crank <= 0) { S.sv = false; S.msg = "Хуурай эргүүлэлт дууслаа"; } }
    if (S.sv && !S.fuel && S.pool > 0) S.pool = Math.max(0, S.pool - h * 0.05);
    // FADEC автомат асаалт: N2 ≥ 22 % → түлш + IGN
    if (S.st === "start" && P.mode !== "man" && !S.fuel && S.N2 >= 22) { S.fuel = true; S.ign = true; S.tf = S.t; S.tFuelN2 = S.N2; }
    if (S.fuel && !S.lit) { if (S.N2 < 16 || !S.ign || flt === "noign") S.pool += h * 0.08; else if (S.t - S.tf > S.lt) { S.lit = true; S.msg = "Light-off (EGT өсөв)"; } }
    if (S.sv && S.N2 >= 50) { S.sv = false; S.msg = "Стартер салав (N2 50 %)"; }
    const ffss = idleFF * Math.pow(Math.max(S.N2, 1) / N2I, 2.4);
    let ffc = 0;
    if (S.fuel) { if (S.N2 < N2I - 0.6 && S.st !== "run") ffc = (ffss * 1.32 + 70) * (flt === "hot" ? 1.65 : 1); else { const phT = S.stall > 0 ? 0 : clamp(+P.TLA / 100, 0, 1); ffc = pint(PFF, Math.min(phT, phiOf(S.N2) + 0.25)) * (S.N2 < n2of(phT) - 0.5 ? 1.18 : 1); } }
    S.FF += (ffc - S.FF) * Math.min(1, h / 0.6);
    const st = S.sv ? (flt === "hung" ? 2.2 : 2.7) * Math.max(0, 1 - S.N2 / 52) : 0, drag = 0.0011 * S.N2 * S.N2 + 0.018 * S.N2;
    let eb = clamp((S.N2 - 12) / 26, 0.15, 1); if (flt === "hung" && S.N2 > 34 && S.st !== "run") eb = Math.min(eb, 0.62);
    let dN;
    if (S.lit && (S.st === "run" || S.N2 >= N2I - 0.6) && S.fuel) {
      if (S.st !== "run") { S.st = "run"; S.tIdle = S.t; S.msg = "AVAIL — газрын сул ажиллагаа"; S.ok = true; finishStart(); }
      const tgt = S.stall > 0 ? N2I : n2of(clamp(+P.TLA / 100, 0, 1)); dN = clamp((tgt - S.N2) / 1.8, -6, 9);
    } else dN = st + (S.lit ? eb * (drag + 2.2 * (S.FF / Math.max(30, ffss) - 1)) : 0) - drag;
    S.N2 = Math.max(0, S.N2 + dN * h);
    // помпаж: хурдасгалтын үед N2 ≈ 76 %
    if (flt === "stall" && S.st === "run" && S.stall <= 0 && !S.stallDone && dN > 2 && S.N2 > 74 && S.N2 < 82) { S.stall = 0.01; S.stallDone = true; S.msg = "ENG STALL — компрессорын помпаж!"; X.note("Помпаж! Түлшний хөшүүргийг сул ажиллагаанд (TLA → 0) татна уу", true); }
    if (S.stall > 0) { S.stall += h; if (+P.TLA <= 15) { S.recov = (S.recov || 0) + h; if (S.recov > 2) { S.stall = 0; S.recov = 0; S.msg = "Помпаж арилав — сул ажиллагаа"; X.step(5); } } }
    const phi = phiOf(S.N2), n1t = S.N2 > N2I - 1 ? n1of(phi) : S.N2 * 19.5 / N2I * (S.N2 / N2I);
    S.N1 += (n1t - S.N1) * Math.min(1, h / (S.N1 > n1t ? 2.2 : 1.6));
    const w = Math.pow(Math.max(S.N2, 5) / N2I, 2.2);
    let egts;
    if (S.lit && S.fuel) egts = S.st === "run" ? pint(PE, phi) + (S.FF / Math.max(1, pint(PFF, phi)) - 1) * 120 : ta + egtI * (S.FF / idleFF) / Math.pow(w, 0.85) * (flt === "hung" && S.N2 > 34 ? 1.12 : 1);
    else egts = ta + (S.EGT - ta) * 0.985;
    if (S.stall > 0) egts += 160 + 30 * Math.sin(S.t * 19);
    if (S.lit && S.pool > 0) { egts += S.pool * 900; S.pool = Math.max(0, S.pool - h * 0.25); }
    S.EGT += (egts - S.EGT) * Math.min(1, h / (S.lit ? 2.0 : 6));
    if (!S.fuel) { S.lit = false; if (S.N2 < 0.5 && !S.sv) S.st = "off"; }
    if (S.st !== "off" && S.st !== "run") S.peak = Math.max(S.peak, S.EGT);
    if (S.st === "run" && S.EGT > 950) { S.over += h; if (S.over > 5 && !S.overHit) { S.overHit = true; X.note("EGT 950 °C-ээс 5 с-ээс удаан хэтэрлээ — хөдөлгүүрийн хэт халалт: унтрааж, AMM-ийн дагуу үзлэг хийнэ", true); } }
    // FADEC хамгаалалт (автомат горим)
    if (P.mode !== "man" && S.st === "start") {
      const acc = (S.N2 - S.lastN2) / h; S.lastN2 = S.N2;
      if (S.fuel && !S.lit && S.t - S.tf > 15) abort("IGN FAULT — 15 с-д асаагүй: FADEC таслав, 30 с хуурай эргүүлэлт", true);
      else if (S.lit && S.EGT > 700 && S.EGT - S.prevE > 0) abort("START FAULT — EGT 725 °C-д ойртов (халуун асаалт): FADEC таслав", true);
      else if (S.lit && S.N2 < 50 && acc < 0.3) { S.hungT += h; if (S.hungT > 10) abort("HUNG START — N2 өсөхгүй: FADEC таслав", true); } else S.hungT = 0;
    } else S.lastN2 = S.N2;
    S.prevE = S.EGT;
    if (S.st !== "off" && S.EGT > 725 && S.st !== "run" && !S.hotHit) { S.hotHit = true; X.note("EGT асаалтын хязгаар 725 °C-ээс хэтэрлээ — халуун асаалт, бороскопын үзлэг шаардлагатай", true); }
  }
  function abort(why, auto) {
    if (S.st === "off") return; S.fuel = false; S.ign = false; S.lit = false; S.abortWhy = why;
    if (S.st !== "run" && S.N2 < 50) { S.sv = true; S.crank = auto ? 30 : 0; } S.st = S.N2 > 1 ? "abort" : "off"; S.msg = why; X.note(why, !/унтраав/.test(why)); X.step(4);
  }
  function finishStart() {
    const ok = S.peak < 725 && !S.hotHit, dt = S.t - S.tStart;
    X.step(3);
    X.result(`<b>Асаалт амжилттай — газрын сул ажиллагаа (N2 = ${nf(N2I, 1)} %).</b> Хугацаа ${nf(dt, 0)} с (MASTER ON-оос AVAIL хүртэл), түлш нээсэн N2 = ${nf(S.tFuelN2, 1)} %, асаалтын EGT оргил <b>${nf(S.peak, 0)} °C</b> ${ok ? "≤ 725 °C ✓" : "> 725 °C ✗ — хязгаар хэтэрсэн (тайланд бичиж бороскопоор шалгана)"}; ` +
      `сул ажиллагааны EGT ≈ ${nf(PE[0], 0)} °C, FF ≈ ${nf(PFF[0], 0)} кг/ц, түлхэлт ≈ ${nf(PF[0] / 1000, 1)} кН. ${P.mode === "man" ? (S.tFuelN2 < 18 ? "Гар горим: түлшийг N2 < 18 %-д нээсэн нь шатаах камерт түлш хуримтлагдах эрсдэлтэй (≥ 20–22 % зөвлөмж)." : "Гар горим: түлшийг зөв N2-д нээв.") : "FADEC автомат дарааллаар хийгдэв."}`);
  }
  function act(k) {
    if (k === "start") {
      if (S.st === "run") { X.note("Хөдөлгүүр ажиллаж байна"); return; }
      if (S.st === "start") { X.note("Асаалт явагдаж байна"); return; }
      S.st = "start"; S.sv = true; S.crank = 0; S.tStart = S.t; S.peak = Tamb(); S.lt = 2 + 3 * RN(); S.hotHit = false; S.overHit = false; S.over = 0; S.hungT = 0; S.stallDone = false; hN = 0; S.ok = false;
      if (P.mode === "man") { S.msg = "START VALVE OPEN — стартер N2-г эргүүлж байна"; X.note("Гар горим: N2 ≥ 20–22 %-д «Түлш + IGN»-ийг дарна"); } else S.msg = "MODE IGN/START, MASTER ON — FADEC автомат асаалт";
      X.step(2); X.plotClear(); setChart();
    } else if (k === "fuel") {
      if (P.mode !== "man") { X.note("Автомат горимд FADEC түлшийг N2 22 %-д өөрөө нээнэ"); return; }
      if (S.st === "off" || S.st === "abort") { X.note("Эхлээд стартерыг нээ (START)", true); return; }
      if (S.fuel) return; S.fuel = true; S.ign = true; S.tf = S.t; S.tFuelN2 = S.N2; S.msg = `MASTER ON — түлш + IGN (N2 = ${nf(S.N2, 1)} %)`;
      if (S.N2 < 16) X.note("N2 < 16 % — шатаах камерт агаар хангалтгүй, асахгүй; түлш хуримтлагдаж байна!", true);
    } else if (k === "abort") {
      if (S.st === "run") { S.fuel = false; S.ign = false; S.lit = false; S.st = "abort"; S.msg = "MASTER OFF — хөдөлгүүрийг унтраав"; X.note("Хөдөлгүүрийг унтраав (спул эргэлт зогсоно)"); X.step(4); return; }
      if (!S.fuel && S.sv) { S.sv = false; S.crank = 0; S.msg = "Стартерын хавхлага хаагдав"; return; }
      abort("MASTER OFF — асаалтыг гараар таслав; хуурай эргүүлж түлшийг цэвэрлэ", false);
    } else if (k === "crank") {
      if (S.st === "run") { X.note("Ажиллаж буй хөдөлгүүрийг хуурай эргүүлэхгүй", true); return; }
      if (S.fuel) { X.note("Эхлээд түлшийг хаа (MASTER OFF)", true); return; }
      S.sv = true; S.crank = 30; S.st = "abort"; S.msg = "DRY CRANK — 30 с хуурай эргүүлэлт (түлш, IGN хаалттай)"; S.pool = 0; X.step(4);
    } else if (k === "rec") {
      X.row([+P.BPR, +P.FPR, +P.OPR, +P.T4, +P.h, +P.M, +(CY.F / 1000).toFixed(1), +fin(CY.TSFC).toFixed(2), Math.round(CY.EGT - 273.15), +(CY.eth * 100).toFixed(1), +(CY.ep * 100).toFixed(1), Math.round(CY.F / CY.m0)]); X.step(1);
      if (!CY.ok) X.note("LPT-ийн ажил хүрэлцэхгүй (p_t5 ≈ p0) — энэ BPR-д FPR хэт өндөр, цөмийн урсгал түлхэлт өгөхгүй", true);
    }
  }
  /* ---- дүрслэл ---- */
  function colorize() {
    const on = S.N2 > 1, phi = S.st === "run" ? phiOf(S.N2) : 0, ta = Tamb() + 273.15, lit = S.lit ? 1 : 0, sub = S.st === "run" ? 1 : clamp(S.N2 / N2I, 0, 1);
    const tt = (j) => on ? lerp(ta, pts6(phi, j), j >= 3 ? lit * sub + (1 - lit) * 0 : clamp(sub * 1.1, 0, 1)) : ta;
    const egK = S.EGT + 273.15, t45 = S.lit ? Math.max(tt(4), egK) : Math.max(ta, egK);
    STT[0] = ta; STT[1] = tt(0); STT[2] = lerp(tt(0), tt(1), 0.4); STT[3] = tt(1); STT[4] = tt(2); STT[5] = tt(2); STT[6] = S.lit ? Math.max(tt(3), t45 + 250) : tt(2); STT[7] = t45; STT[8] = Math.min(t45, S.lit ? tt(5) : t45); STT[9] = STT[8] * 0.93; STT[10] = lerp(STT[9], ta, 0.6);
    const p = gpG.attributes.position; for (let i = 0; i < p.count; i++) cmap((tOf(p.getX(i)) - 260) / 1550, gpCol, i * 3); gpG.attributes.color.needsUpdate = true;
  }
  function drawEcam() {
    ec.scr.set((c, W, H) => {
      c.fillStyle = "#05080f"; c.fillRect(0, 0, W, H);
      const dial = (cx, cy, r, v, max, red, lab, unit, amber) => {
        c.lineWidth = 6; c.strokeStyle = "#e5e7eb"; c.beginPath(); c.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * red / max); c.stroke();
        c.strokeStyle = "#ef4444"; c.beginPath(); c.arc(cx, cy, r, Math.PI * 0.75 + Math.PI * 1.5 * red / max, Math.PI * 2.25); c.stroke();
        if (amber) { const a = Math.PI * 0.75 + Math.PI * 1.5 * amber / max; c.strokeStyle = "#f59e0b"; c.lineWidth = 10; c.beginPath(); c.arc(cx, cy, r, a - 0.02, a + 0.02); c.stroke(); }
        const a = Math.PI * 0.75 + Math.PI * 1.5 * clamp(v / max, 0, 1.05); c.strokeStyle = v > red ? "#ef4444" : "#22c55e"; c.lineWidth = 5; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92); c.stroke();
        rr(c, cx - 8, cy + 10, r * 1.1, 46, 6); c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.stroke();
        txt(c, nf(v, unit === "%" ? 1 : 0), cx + r * 1.1 - 14, cy + 34, { f: F(32, 800), c: v > red ? "#ef4444" : "#22c55e", a: "right" });
        txt(c, lab, cx, cy - r - 22, { f: F(22, 800), c: "#38bdf8", a: "center" }); txt(c, unit, cx, cy + r * 0.62 + 26, { f: F(17, 700), c: "#38bdf8", a: "center" });
      };
      dial(W * 0.22, H * 0.3, 92, S.N1, 110, 104, "N1", "%"); dial(W * 0.22, H * 0.72, 92, S.EGT, 1100, 950, "EGT", "°C", S.st === "start" || S.st === "abort" ? 725 : 0);
      const x0 = W * 0.47;
      txt(c, "N2", x0, 54, { f: F(22, 800), c: "#38bdf8" }); txt(c, `${nf(S.N2, 1)} %`, x0 + 90, 54, { f: F(34, 800), c: "#22c55e" });
      txt(c, "FF", x0, 104, { f: F(22, 800), c: "#38bdf8" }); txt(c, `${nf(S.FF, 0)} кг/ц`, x0 + 90, 104, { f: F(30, 800), c: "#22c55e" });
      txt(c, "TLA", x0, 152, { f: F(22, 800), c: "#38bdf8" }); txt(c, `${+P.TLA} %   F ≈ ${nf(curF() / 1000, 1)} кН`, x0 + 90, 152, { f: F(24, 800), c: "#e5e7eb" });
      const L2 = [[S.sv ? "START VALVE: OPEN" : "START VALVE: CLSD", S.sv ? "#22c55e" : "#64748b"], [S.ign ? "IGN A + B" : "IGN: OFF", S.ign ? "#22c55e" : "#64748b"], [S.fuel ? "HP FUEL: OPEN" : "HP FUEL: SHUT", S.fuel ? "#22c55e" : "#64748b"],
        [S.st === "run" ? "AVAIL" : S.st === "start" ? (P.mode === "man" ? "MAN START" : "AUTO START") : S.st === "abort" ? "ABORT / СПУЛ БУУРЧ БАЙНА" : "ENG OFF", S.st === "run" ? "#22c55e" : S.st === "abort" ? "#f59e0b" : "#e5e7eb"]];
      L2.forEach(([t, col], i) => txt(c, t, x0, 210 + i * 40, { f: F(23, 800), c: col }));
      if (S.stall > 0) txt(c, "ENG 1 STALL", x0, 380, { f: F(30, 800), c: "#f59e0b" });
      if (S.EGT > 950 && S.st === "run") txt(c, "EGT OVERLIMIT", x0, 420, { f: F(28, 800), c: "#ef4444" });
      const m = S.msg || ""; c.font = F(19, 700); const words = m.split(" "); let line = "", yy = H - 92;
      for (const w2 of words) { const tl = line ? line + " " + w2 : w2; if (c.measureText(tl).width > W * 0.5) { txt(c, line, x0, yy, { f: F(19, 700), c: "#fde68a" }); line = w2; yy += 26; } else line = tl; }
      if (line) txt(c, line, x0, yy, { f: F(19, 700), c: "#fde68a" });
    });
  }
  const curF = () => S.st === "run" ? pint(PF, phiOf(S.N2)) * (S.stall > 0 ? 0.55 : 1) : 0;
  /* ---- график ---- */
  function setChart() {
    const cv = P.cv || "trend";
    if (cv === "ts") {
      const c = CY, sOf = (Tk, p) => 1100 * Math.log(Tk / 288.15) - RG * Math.log(p / 101325);
      chart(X, { x: "s − s_ref, Ж/(кг·К)", y: "T, K", type: "both", series: [{ n: "Цөм 0→2→25→3→4→45→5→9", c: "#dc2626" }, { n: "Тойрох 2→13→19", c: "#2563eb" }] });
      X.plotSet(0, [[sOf(c.T0, c.p0), c.T0], [sOf(c.Tt2, c.pt2), c.Tt2], [sOf(c.Tt25, c.pt25), c.Tt25], [sOf(c.Tt3, c.pt3), c.Tt3], [sOf(c.Tt4, c.pt4), c.Tt4], [sOf(c.Tt45, c.pt45), c.Tt45], [sOf(c.Tt5, c.pt5), c.Tt5], [sOf(c.T9, c.p0), c.T9]]);
      X.plotSet(1, [[sOf(c.Tt2, c.pt2), c.Tt2], [sOf(c.Tt13, c.pt13), c.Tt13], [sOf(c.T19, c.p0), c.T19]]); return;
    }
    if (cv === "carpet") {
      const BS = [4, 6, 8, 10, 12], cols = ["#7c3aed", "#2563eb", "#0891b2", "#16a34a", "#f59e0b"];
      chart(X, { x: "Хувийн түлхэлт F/ṁ₀, Н·с/кг", y: "TSFC, г/(кН·с)", type: "both", series: BS.map((b, i) => ({ n: `BPR ${b}`, c: cols[i] })).concat([{ n: "Сонгосон", c: "#e11d48" }]) });
      BS.forEach((b, i) => { const pts = []; for (let fp = 1.3; fp <= 1.91; fp += 0.05) { const c = cycle(Object.assign({}, D, { BPR: b, FPR: fp })); if (c.ok && c.F > 0) pts.push([c.F / c.m0, c.TSFC]); } X.plotSet(i, pts); });
      X.plotSet(BS.length, CY.ok ? [[CY.F / CY.m0, CY.TSFC]] : []); return;
    }
    if (cv === "alt") {
      chart(X, { x: "Өндөр h, км", y: "Түлхэлт F, кН (хөөрөлтийн горим)", series: [{ n: `M = ${nf(+P.M, 2)}`, c: "#2563eb" }, { n: "M = 0", c: "#94a3b8" }, { n: "Сонгосон", c: "#e11d48" }], type: "both" });
      const a = [], b = []; for (let hh = 0; hh <= 12.01; hh += 1) { a.push([hh, cycle(Object.assign({}, D, { h: hh })).F / 1000]); b.push([hh, cycle(Object.assign({}, D, { h: hh, M: 0 })).F / 1000]); }
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, [[+P.h, CY.F / 1000]]); return;
    }
    chart(X, { x: "t, с", y: "N1, N2 (%), EGT ÷ 10 (°C)", series: [{ n: "N1", c: "#2563eb" }, { n: "N2", c: "#16a34a" }, { n: "EGT ÷ 10", c: "#dc2626" }], lines: [{ y: 72.5, n: "EGT 725 °C", c: "#f59e0b" }, { y: 95, n: "EGT 950 °C", c: "#dc2626" }] });
    const h0 = [], h1 = [], h2 = []; for (let i = 0; i < hN; i++) { const o = i * 4; h0.push([HB[o], HB[o + 1]]); h1.push([HB[o], HB[o + 2]]); h2.push([HB[o], HB[o + 3] / 10]); } X.plotSet(0, h0); X.plotSet(1, h1); X.plotSet(2, h2);
  }
  // бөөмсийн хөдөлгөөн
  function flow(dt) {
    const on = S.N2 > 2, phi = S.st === "run" ? phiOf(S.N2) : 0, sp = S.N2 / 100, vC = on ? (1.2 + pint(PV9, phi) / 140) * sp * 0.12 : 0, vB = on ? (1.2 + pint(PV19, phi) / 90) * sp * 0.12 : 0, inv = S.stall > 0 ? -0.6 : 1;
    pc.pts.visible = on; pb.pts.visible = on; if (!on) return;
    for (let i = 0; i < NC; i++) { let s = cS[i] + vC * dt * (S.stall > 0 && cS[i] < 0.45 ? inv : 1); if (s > 1) s -= 1; if (s < 0) s += 1; cS[i] = s; cA[i] += dt * 0.6 * sp;
      pathAt(CPX, CPH0, CPT, s, _pa); const r = lerp(_pa[1], _pa[2], cR[i]), x = _pa[0], q = i * 3; pc.P[q] = x; pc.P[q + 1] = r * Math.cos(cA[i]); pc.P[q + 2] = r * Math.sin(cA[i]);
      if (x > 3.5) { const sp2 = (x - 3.5) / 2.1; pc.P[q + 1] *= 1 + sp2 * 0.4; pc.P[q + 2] *= 1 + sp2 * 0.4; }
      const Tk = tOf(x), tt = (Tk - 260) / 1550; cmap(tt, pc.C, q); const fade = x > 4.6 ? clamp((5.6 - x), 0, 1) : 1; pc.C[q] *= fade; pc.C[q + 1] *= fade; pc.C[q + 2] *= fade;
      if (S.stall > 0 && x < -4.5) { pc.C[q] = 1; pc.C[q + 1] = 0.35; pc.C[q + 2] = 0.05; } }
    for (let i = 0; i < NB; i++) { let s = bS[i] + vB * dt; if (s > 1) s -= 1; bS[i] = s; pathAt(BPX, BPI, BPO, s, _pa); const r = lerp(_pa[1], _pa[2], bR[i]), q = i * 3; pb.P[q] = _pa[0]; pb.P[q + 1] = r * Math.cos(bA[i]); pb.P[q + 2] = r * Math.sin(bA[i]); }
    pc.upd(); pb.upd();
  }
  let acc = 0;
  const I = {
    title: "Турбофан хөдөлгүүр: станцаар Брайтоны цикл, түлхэлт, TSFC, асаалтын дараалал",
    goal: "Хоёр голтой, тусдаа хошуутай турбофаны <b>станц 0–9</b>-ийн температур, даралтыг политроп ашигт үйлээр тооцож <b>түлхэлт F = ṁ(v<sub>j</sub> − v₀)</b>, <b>TSFC</b>, дулааны ба түлхэх ашигт үйлийг тодорхойлох; тойрох харьцаа (BPR), сэнсний шахалт (FPR), нийт шахалт (OPR), турбины өмнөх температур (T4), өндөр ба Махын нөлөөг судлах; <b>асаалтын дараалал</b>ыг (стартер, IGN, түлш, light-off, AVAIL) гүйцэтгэж халуун, гацсан, асаагүй асаалт ба помпажид зөв хариу үйлдэл хийх.",
    kit: ["Турбофаны зүсэлттэй загвар (сэнс, 3 шат LPC, 9 шат HPC, цагираг шатаах камер, 2 шат HPT, 4 шат LPT)", "Тээврийн/туршилтын тавиур", "E/WD дэлгэц (N1, EGT, N2, FF), ENG MASTER, ENG MODE", "Агаарын стартер (APU bleed), IGN A/B", "Циклийн тооцооны хүснэгт (ARP755 станцын дугаар)"],
    theory: "<p><b>Станцууд</b> (SAE ARP755): 0 — орчин, 2 — сэнсний урд, 13 — сэнсний гадна урсгал, 25 — HPC-ийн оролт, 3 — HPC-ийн гаралт, 4 — турбины өмнө (TIT), 45 — HPT/LPT хооронд, 5 — LPT-ийн гаралт, 9/19 — хошуу.</p>" +
      "<p><b>Шахалт</b> (политроп η<sub>c</sub> = 0.905): T<sub>t,гар</sub>/T<sub>t,ор</sub> = π<sup>(γ−1)/(γ·η<sub>c</sub>)</sup>; оролт T<sub>t0</sub> = T₀(1 + 0.2M²), p<sub>t0</sub> = p₀(1 + 0.2M²)<sup>3.5</sup>. <b>Шаталт</b>: f = (c<sub>ph</sub>T₄ − c<sub>pc</sub>T₃)/(η<sub>b</sub>·LHV − c<sub>ph</sub>T₄), LHV = 43 МЖ/кг, Δp = 4.5 %.</p>" +
      "<p><b>Голын тэнцвэр</b>: HPT → HPC: c<sub>ph</sub>(1 + f)(T₄ − T₄₅) = c<sub>pc</sub>(T₃ − T₂₅)/η<sub>m</sub>; LPT → сэнс + бустер: c<sub>ph</sub>(1 + f)(T₄₅ − T₅) = c<sub>pc</sub>[(1 + BPR)(T₁₃ − T₂) + (T₂₅ − T₁₃)]/η<sub>m</sub>; турбин π<sub>t</sub> = τ<sub>t</sub><sup>γ/((γ−1)η<sub>t</sub>)</sup>, η<sub>t</sub> = 0.91.</p>" +
      "<p><b>Түлхэлт</b> (бүрэн тэлэлт p₉ = p₀): v = √(2c<sub>p</sub>T<sub>t</sub>[1 − (p₀/p<sub>t</sub>)<sup>(γ−1)/γ</sup>]); <b>F = ṁ<sub>c</sub>[(1 + f)v₉ − v₀] + ṁ<sub>b</sub>(v₁₉ − v₀)</b>; ṁ₀ = 405·δ₂/√θ₂ кг/с (засварласан урсгал). <b>TSFC = ṁ<sub>f</sub>/F</b> (г/(кН·с); × 0.036 = кг/(даН·ц)). η<sub>th</sub> = ΔKE/(ṁ<sub>f</sub>LHV), η<sub>p</sub> = F·v₀/ΔKE.</p>" +
      "<p><b>EGT</b>-ийг LPT-ийн 2-р шатны өмнө (T₄₉.₅ ≈ T₄₅ − 0.25(T₄₅ − T₅)) хэмжинэ: хөөрөлтийн хязгаар 950 °C, асаалтын хязгаар 725 °C (CFM56-5B ангийн сургалтын утга).</p>" +
      "<p><b>Асаалт</b>: ENG MODE IGN/START → MASTER ON → стартерын хавхлага нээгдэж N2 эргэнэ → N2 ≈ 16 %-д IGN, ≈ 22 %-д HP түлш → 10–15 с-д light-off → N2 50 %-д стартер салж → ≈ 58 %-д AVAIL. Халуун асаалт (EGT → 725 °C), гацсан асаалт (N2 өсөхгүй, EGT өснө), асаагүй (15 с-д EGT өсөхгүй) үед түлш хааж, 30–60 с хуурай эргүүлнэ. Помпаж — хурдасгалтын үед компрессорын тасалдал: TLA-г сул ажиллагаанд татна.</p>",
    safety: "Ажиллаж буй хөдөлгүүрийн оролтын аюултай бүс (сул ажиллагаанд ≈ 4–5 м радиус) ба яндангийн бүс (≈ 50–100 м)-д хүн, эд зүйл байхгүйг шалгана (FOD); дуу чимээнээс сонсгол хамгаалах хэрэгсэл; асаалтын үед галын аюулгүйн ажилтан, гал унтраагуур бэлэн; стартерын ажиллах мөчлөгийн хязгаар (≈ 2 мин асаалт + 30 с завсарлага, 3 удаа)-ыг мөрдөнө; халуун асаалтын дараа AMM-ийн дагуу бороскопын үзлэг.",
    steps: ["BPR, FPR, OPR, T4, өндөр, Махыг сонгож станцын T, p-г тооцно", "Циклийг бүртгэж F, TSFC, η_th, η_p-г харьцуулна (carpet plot)", "Асаалтыг эхлүүлж (стартер → IGN → түлш) N2, EGT-ийг ажиглана", "Light-off-оос AVAIL хүртэл асаалтын EGT-ийн оргилыг 725 °C-тэй тулгана", "Гэмтэлтэй асаалтыг (халуун, гацсан, асаагүй) таслаж хуурай эргүүлнэ", "Түлшний хөшүүргээр (TLA) хурдасгаж помпажид зөв хариу үйлдэл хийнэ"],
    params: [
      { k: "BPR", n: "Тойрох харьцаа BPR", min: 3, max: 12, step: 0.1, v: 5.7 },
      { k: "FPR", n: "Сэнсний шахалт FPR", min: 1.3, max: 1.9, step: 0.01, v: 1.6 },
      { k: "OPR", n: "Нийт шахалт OPR", min: 15, max: 50, step: 1, v: 32 },
      { k: "T4", n: "Турбины өмнөх T4", u: "K", min: 1300, max: 1900, step: 10, v: 1640 },
      { k: "h", n: "Өндөр (ISA)", u: "км", min: 0, max: 12, step: 0.5, v: 0 },
      { k: "M", n: "Мах M₀", min: 0, max: 0.9, step: 0.01, v: 0 },
      { k: "TLA", n: "Түлшний хөшүүрэг TLA", u: "%", min: 0, max: 100, step: 5, v: 0 },
      { k: "mode", n: "Асаалтын горим", opts: [["auto", "Автомат (FADEC хамгаалалттай)"], ["man", "Гараар (MAN START)"]], v: "auto" },
      { k: "fault", n: "Гэмтэл (дадлага)", opts: [["none", "Гэмтэлгүй"], ["hot", "Халуун асаалт (түлш их)"], ["hung", "Гацсан асаалт (стартер сул)"], ["noign", "Асаагүй (IGN гэмтэл)"], ["stall", "Помпаж (хурдасгалтад)"], ["rnd", "Санамсаргүй (seed)"]], v: "none" },
      { k: "cv", n: "График", opts: [["trend", "Асаалтын тренд N1, N2, EGT"], ["ts", "T–s диаграмм (цикл)"], ["carpet", "Carpet: TSFC – F/ṁ (BPR, FPR)"], ["alt", "Түлхэлт – өндөр"]], v: "trend" },
    ],
    actions: [{ k: "start", n: "Асаах (MODE IGN/START)", pri: true, icon: "play" }, { k: "fuel", n: "Түлш + IGN (MASTER ON)", icon: "fire" }, { k: "abort", n: "Таслах / унтраах (MASTER OFF)", icon: "stop" }, { k: "crank", n: "Хуурай эргүүлэх (DRY CRANK)", icon: "reset" }, { k: "rec", n: "Циклийг бүртгэх", icon: "rec" }],
    chart: { x: "t, с", y: "N1, N2 (%), EGT ÷ 10 (°C)", series: [{ n: "N1", c: "#2563eb" }, { n: "N2", c: "#16a34a" }, { n: "EGT ÷ 10", c: "#dc2626" }] },
    cols: ["BPR", "FPR", "OPR", "T4, K", "h, км", "M", "F, кН", "TSFC, г/(кН·с)", "EGT, °C", "η_th, %", "η_p, %", "F/ṁ, Н·с/кг"],
    view: { pos: [0.4, 7.6, 19.0], target: [-0.2, 2.9, 0] },
    reset() {
      seed = newSeed(); RN = rng(seed); hN = 0; Object.assign(S, { st: "off", N1: 0, N2: 0, EGT: Tamb(), prevE: Tamb(), recov: 0, FF: 0, sv: false, fuel: false, ign: false, lit: false, t: 0, pool: 0, peak: 0, stall: 0, crank: 0, over: 0, msg: "ENG OFF — ENG MODE IGN/START сонгож асаана", hotHit: false, stallDone: false, ok: false });
      S.flt = P.fault === "rnd" ? ["none", "hot", "hung", "noign", "stall"][Math.floor(RN() * 5)] : P.fault;
      recompute(); X.result(null); X.plotClear(); setChart(); colorize(); drawEcam();
    },
    onParam(k) {
      if (k === "cv") { setChart(); return; }
      if (k === "fault") { S.flt = P.fault === "rnd" ? ["none", "hot", "hung", "noign", "stall"][Math.floor(RN() * 5)] : P.fault; if (P.fault === "rnd") X.note("Санамсаргүй гэмтэл сонгогдов — шинж тэмдгээр нь танина уу"); return; }
      if (k === "mode" || k === "TLA") { if (k === "TLA" && S.st === "run") X.step(5); drawEcam(); return; }
      recompute(); setChart(); colorize(); drawEcam(); X.step(0);
      if (!CY.ok) X.note(`BPR ${+P.BPR}, FPR ${+P.FPR}: LPT-ийн ажил сэнсийг эргүүлэхэд хүрэлцэхгүй — FPR-ийг бууруул`, true);
    },
    onAction(k) { act(k); drawEcam(); },
    tick(dt) {
      acc += dt; while (acc >= 0.025) { step(0.05); acc -= 0.025; }  // ×2 хурдасгасан цаг
      if (S.st !== "off" && gp(dt) && hN < 400) { const o = hN++ * 4; HB[o] = Math.round(S.t * 10) / 10; HB[o + 1] = S.N1; HB[o + 2] = S.N2; HB[o + 3] = S.EGT; if ((P.cv || "trend") === "trend") { X.plot(0, HB[o], S.N1); X.plot(1, HB[o], S.N2); X.plot(2, HB[o], S.EGT / 10); } }
      const w1 = S.N1 / 100 * 7.5, w2 = S.N2 / 100 * 9; lp.rotation.x += w1 * dt; hp.rotation.x -= w2 * dt;
      flM.uniforms.uT.value += dt; flM.uniforms.uI.value += ((S.lit ? clamp(0.35 + S.FF / 3000, 0.35, 1.6) * (S.stall > 0 ? 1.4 + 0.5 * Math.sin(S.t * 23) : 1) : 0) - flM.uniforms.uI.value) * Math.min(1, dt * 4);
      flow(dt);
      if (gc(dt)) colorize(); if (gd(dt)) { drawEcam(); setL(lbl, S.st === "off" ? "ENG OFF" : `N1 ${nf(S.N1, 1)} % · EGT ${nf(S.EGT, 0)} °C`); }
    },
    read() {
      const c = CY; if (!c) return [];
      return [["Төлөв", { off: "Унтарсан", start: "Асааж байна", run: S.stall > 0 ? "ПОМПАЖ" : "Ажиллаж байна", abort: "Тасалсан / эргэлт буурч байна" }[S.st] || S.st], ["N1 / N2", `${nf(S.N1, 1)} / ${nf(S.N2, 1)}`, "%"], ["EGT (оргил асаалтад)", `${nf(S.EGT, 0)} (${nf(S.peak, 0)})`, "°C"], ["FF", nf(S.FF, 0), "кг/ц"], ["Одоогийн түлхэлт", nf(curF() / 1000, 1), "кН"],
        ["Тооцоо: F / F_цөм / F_тойрох", `${nf(c.F / 1000, 1)} / ${nf(c.Fc / 1000, 1)} / ${nf(c.Fb / 1000, 1)}`, "кН"], ["TSFC", `${nf(c.TSFC, 2)} г/(кН·с) = ${nf(c.TSFC * 0.036, 3)}`, "кг/(даН·ц)"], ["T2 / T25 / T3", `${nf(c.Tt2, 0)} / ${nf(c.Tt25, 0)} / ${nf(c.Tt3, 0)}`, "K"], ["T4 / T45 / T5", `${nf(c.Tt4, 0)} / ${nf(c.Tt45, 0)} / ${nf(c.Tt5, 0)}`, "K"],
        ["π_HPC / p_t3", `${nf(c.pihc, 1)} / ${nf(c.pt3 / 1e5, 1)} бар`], ["f (түлш/агаар)", nf(c.f, 4)], ["v9 / v19 / v0", `${nf(c.v9, 0)} / ${nf(c.v19, 0)} / ${nf(c.v0, 0)}`, "м/с"], ["ṁ₀ / ṁ_цөм", `${nf(c.m0, 0)} / ${nf(c.mc, 0)}`, "кг/с"], ["η_th / η_p / η₀", `${nf(c.eth * 100, 1)} / ${nf(c.ep * 100, 1)} / ${nf(c.eth * c.ep * 100, 1)}`, "%"], ["EGT (тооцоо, хөөрөлт)", nf(c.EGT - 273.15, 0), "°C"]];
    },
    busy: () => S.st !== "off",
    snap: () => ({ seed, st: S.st, N1: S.N1, N2: S.N2, EGT: S.EGT, FF: S.FF, sv: S.sv, fuel: S.fuel, ign: S.ign, lit: S.lit, t: S.t, tf: S.tf, lt: S.lt, peak: S.peak, stall: S.stall, crank: S.crank, flt: S.flt, msg: S.msg, tStart: S.tStart, hist: Array.from({ length: Math.min(hN, 200) }, (_, i) => { const o = (hN - Math.min(hN, 200) + i) * 4; return [+HB[o].toFixed(1), +HB[o + 1].toFixed(2), +HB[o + 2].toFixed(2), +HB[o + 3].toFixed(1)]; }) }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; RN = rng(seed); recompute();
      S.st = ["off", "start", "run", "abort"].includes(s.st) ? s.st : "off"; const LIM = { N1: [0, 120], N2: [0, 120], EGT: [-80, 1600], FF: [0, 20000], t: [0, 1e5], tf: [0, 1e5], lt: [1, 6], peak: [-80, 1600], stall: [0, 60], crank: [0, 30], tStart: [0, 1e5] };
      for (const q in LIM) S[q] = clamp(fin(+s[q], S[q] || 0), LIM[q][0], LIM[q][1]); ["sv", "fuel", "ign", "lit"].forEach((q) => (S[q] = !!s[q]));
      S.flt = ["none", "hot", "hung", "noign", "stall"].includes(s.flt) ? s.flt : "none"; S.msg = String(s.msg || "").slice(0, 120); hN = 0; if (Array.isArray(s.hist)) for (const q of s.hist.slice(-200)) if (Array.isArray(q)) { const o = hN++ * 4; for (let j = 0; j < 4; j++) HB[o + j] = fin(+q[j]); }
      setChart(); colorize(); drawEcam();
    },
    dispose() { flM.dispose(); gpM.dispose(); nac.material.dispose(); cowl.material.dispose(); fbG.dispose(); ubG.dispose(); pc.mat.map?.dispose(); pc.mat.dispose(); pb.mat.map?.dispose(); pb.mat.dispose(); mst.material.dispose(); },
  };
  shadow(stand); shadow(ped);
  return I;
};

/* ======================= gear — Буух төхөөрөмж, олео амортизатор ======================= */
// хураах механизм (бодит м; u — хажуу (гадагш +), v — босоо): O — тэнхлэг (0,0), A — цилиндрийн бэхэлгээ, Cl — тулгуурын чих,
// S — хажуугийн тулаасны дээд нугас, Bl — тулгуур дээрх доод нугас, l1/l2 — тулаасны холбоосууд (гарсан үед бараг шулуун → overcentre)
const GK = { A: [-0.62, 0.42], Cl: [0.26, -0.38], S: [-1.55, -0.12], Bl: [0, -1.15], l1: 0.99, l2: 0.885, m: 1150, rcg: 1.55, Dp: 0.11, dr: 0.05, Q: 30 / 60000, TH: 88 * D2R, I: 3300, c: 28000, Mf: 600 };
const AANN = Math.PI / 4 * (GK.Dp ** 2 - GK.dr ** 2), AFULL = Math.PI / 4 * GK.Dp ** 2;
// тулгуур дотогш (−u) эргэнэ: rotG = цагийн зүүний дагуух эргүүлэлт (Three-д rotation.z = −θ)
const rotG = (x, y, th, out) => { const c = Math.cos(th), s = Math.sin(th); out[0] = x * c + y * s; out[1] = -x * s + y * c; return out; };
const _c2 = [0, 0], _b2 = [0, 0];
function gkin(th, o = {}) {
  rotG(GK.Cl[0], GK.Cl[1], th, _c2); const L = Math.hypot(GK.A[0] - _c2[0], GK.A[1] - _c2[1]), ux = (GK.A[0] - _c2[0]) / L, uy = (GK.A[1] - _c2[1]) / L;
  o.L = L; o.arm = -(_c2[0] * uy - _c2[1] * ux); o.Mg = GK.m * GW * GK.rcg * Math.sin(th); o.F = (o.Mg + GK.Mf) / Math.max(0.02, o.arm); o.p = o.F / AANN / 1e5 + 5; return o;
}
// олео: уналтын сорил (хоёр масс: дээд m_u, доод m_l = 700 кг; дугуй — шугаман бус пүрш), 20 мкс тогтмол алхам
function oleoDrop(o) {
  const Ap = Math.PI / 4 * 0.2 ** 2, Ao = Math.PI / 4 * (o.dor / 1000) ** 2, rho = 860, Cd = 0.7, S = 0.47, L0 = 0.56, p0 = o.p0 * 1e5, pa = 101325, n = 1.35, ml = 700, kt = 2.6e7, mu = o.mu * 1000;
  let yu = 0, yl = 0, vu = -o.v, vl = -o.v, t = 0, s = 0, ds = 0, Fmax = 0, Fsmax = 0, smax = 0, E = 0, bott = false, k = 0;
  const dt = 2e-5, tr = [];
  for (; t < 1.0; k++) {
    const ao = o.mpin ? Math.max(Ao * 0.25, Ao * (1 - 0.75 * Math.min(1, Math.max(0, s) / S) ** 1.2)) : Ao, kd = rho * Ap ** 3 / (2 * Cd * Cd * ao * ao), sc = Math.max(0, Math.min(s, S * 0.999));
    const Fg = p0 * Ap * (L0 / (L0 - sc)) ** n - pa * Ap, Fo = kd * ds * Math.abs(ds), Ff = 0.02 * Fg * Math.sign(ds);
    const Fs = Math.max(0, Fg + Fo + Ff) + (s > S ? 4e9 * (s - S) : 0) + (s < 0 ? 4e8 * s : 0); if (s > S + 0.002) bott = true;
    const dtr = Math.max(0, -yl), Ft = dtr > 0 ? kt * dtr ** 1.15 + 3e3 * Math.max(0, -vl) : 0, Lf = o.lift ? mu * GW : 0;
    vu += (-mu * GW + Lf + Fs) / mu * dt; vl += (-ml * GW - Fs + Ft) / ml * dt; yu += vu * dt; yl += vl * dt; t += dt;
    const s1 = yl - yu; ds = (s1 - s) / dt; s = s1;
    if (Ft > Fmax) Fmax = Ft; if (Fs > Fsmax) Fsmax = Fs; if (s > smax) smax = s; if (ds > 0) E += Fs * ds * dt;
    if (k % 50 === 0) tr.push([t, Ft, s, Fs, yu, yl]);
    if (t > 0.08 && Math.abs(vu) < 0.02 && Math.abs(ds) < 0.02 && smax > 0.02 && k % 50 === 0 && tr.length > 60) break;
  }
  return { tr, Fmax, Fsmax, smax, E, eta: Fsmax > 0 && smax > 0 ? E / (Fsmax * smax) : 0, N: Fmax / (mu * GW), bott, sst: L0 * (1 - p0 * Ap / (mu * GW + pa * Ap)), KE: 0.5 * mu * o.v * o.v };
}
MD.gear = (X) => {
  const P = X.p, SC = 2, GX = -1.6, GY = 6.3, DX = 4.5, PLT = 0.16, R0 = 1.18, AXL = -4.85, DY = GY - 1.35;
  let seed = newSeed();
  const K = { th: 0, door: 0, side: -1, up: false, dn: true, q: [], ph: null, pt: 0, stall: 0, free: false, w: 0, stalled: false, lastP: 0 };
  const g1 = {}, g2 = {};
  let D = null, dropRes = null, sweep = null, nDrop = 0;
  const gd = gate(8), W = (u) => GX + u * SC, H = (v) => GY + v * SC;
  /* ---- 3D: далавчны доод хэсэг, дугуйн хонхор (масштаб 1:5) ---- */
  const strc = new T.Mesh(mergeG([boxG(7.4, 0.22, 3.4, -4.3, GY + 1.95, 0), boxG(0.3, GY + 2.06, 0.3, -7.7, (GY + 2.06) / 2, 1.8), boxG(0.3, GY + 2.06, 0.3, -7.7, (GY + 2.06) / 2, -1.8), boxG(0.3, GY + 2.06, 0.3, -0.9, (GY + 2.06) / 2, 1.8), boxG(0.3, GY + 2.06, 0.3, -0.9, (GY + 2.06) / 2, -1.8),
    boxG(0.24, 1.0, 0.3, GX, GY + 0.35, 0.75), boxG(0.24, 1.0, 0.3, GX, GY + 0.35, -0.75), boxG(0.2, 1.2, 0.2, W(GK.A[0]), 7.7, 0), boxG(0.25, 2.25, 0.25, W(GK.S[0]), 7.1, 0), boxG(0.12, 0.12, 3.0, -8.0, DY + 0.06, 0)]), X.mat("#64748b", { m: 0.55, r: 0.45 }));
  X.add(strc); X.tag(strc, "Далавчны арын лонжерон ба дугуйн хонхорын загвар (масштаб 1:5): тулгуурын тэнхлэгийн фитинг, цилиндр ба тулаасны бэхэлгээ");
  const wellM = own(X, "#cbd5e1", { r: 0.6, op: 0.3, side: true }), well = new T.Mesh(mergeG([boxG(7.0, 3.2, 0.05, -4.5, DY + 1.6, 1.55), boxG(7.0, 3.2, 0.05, -4.5, DY + 1.6, -1.55)]), wellM); X.add(well);
  const steel = X.mat("#94a3b8", { m: 0.8, r: 0.3 }), chrome = X.mat("#e2e8f0", { m: 0.95, r: 0.12 }), grey = X.mat("#475569", { m: 0.6, r: 0.4 }), rub = X.mat("#111827", { r: 0.85 }), rim = X.mat("#cbd5e1", { m: 0.7, r: 0.3 });
  const tireG = new T.TorusGeometry(0.88, 0.3, 12, 30), hubG = cylG(0.6, 0.36, 22, "x");
  const wheelsOn = (grp) => [-0.84, 0.84].forEach((x) => { const t = new T.Mesh(tireG, rub); t.rotation.y = Math.PI / 2; t.position.x = x; grp.add(t); const hb = new T.Mesh(hubG, rim); hb.position.x = x; grp.add(hb); });
  // тулгуур: тэнхлэг O-г тойрон z тэнхлэгээр эргэнэ
  const strut = new T.Group(); X.add(strut, GX, GY, 0);
  strut.add(new T.Mesh(mergeG([[cylG(0.22, 3.1, 22), M4(0, -1.55, 0)], [cylG(0.12, 2.4, 14, "z"), null], boxG(0.3, 0.22, 0.3, GK.Cl[0] * SC, GK.Cl[1] * SC, 0), boxG(0.2, 0.16, 0.25, -0.25, GK.Bl[1] * SC, 0), boxG(0.28, 0.3, 0.2, -0.28, -3.8, 0)]), steel));
  const pis = new T.Mesh(cylG(0.16, 2.0, 18).translate(0, -1.0, 0), chrome); pis.position.y = -2.9; strut.add(pis);
  const axle = new T.Group(); axle.position.y = AXL; strut.add(axle); axle.add(new T.Mesh(cylG(0.11, 1.9, 12, "x"), steel)); wheelsOn(axle);
  strut.add(new T.Mesh(mergeG([boxG(0.1, 0.62, 0.12, 0, -3.25, 0.3, 0.55, 0, 0), boxG(0.1, 0.62, 0.12, 0, -3.75, 0.3, -0.55, 0, 0)]), grey));
  X.tag(strut, "Үндсэн тулгуур: олео цилиндр, гулсах бүлүүр (хром), эргэлтийн холбоос (torque link), тэнхлэг, хос дугуй; тэнхлэгийн фитинг дээр эргэнэ");
  // хажуугийн тулаас (2 холбоос + өвдөг), хураах цилиндр, хаалга, дээд түгжээ
  const bar1 = new T.Mesh(new T.BoxGeometry(0.16, 1, 0.22).translate(0, 0.5, 0), grey), bar2 = new T.Mesh(new T.BoxGeometry(0.14, 1, 0.2).translate(0, 0.5, 0), grey), knee = X.sphere(0.14, "#f59e0b", { seg: 12 });
  const cylB = new T.Mesh(cylG(0.13, 1, 14).translate(0, 0.5, 0), X.mat("#1d4ed8", { m: 0.4, r: 0.4 })), cylR = new T.Mesh(cylG(0.06, 1, 10).translate(0, 0.5, 0), chrome);
  X.add(bar1); X.add(bar2); X.add(knee); X.add(cylB); X.add(cylR);
  X.tag(bar1, "Хажуугийн тулаасны дээд холбоос: гарсан үед хоёр холбоос шулуун шугамаас ≈ 3° давж (overcentre) lock-stay пүршээр түгжигдэнэ");
  X.tag(bar2, "Хажуугийн тулаасны доод холбоос (тулгуурт бэхлэгдсэн)"); X.tag(knee, "Тулаасны өвдөг — доод түгжээ (downlock): тайлахад өвдөг дээш хугарна");
  X.tag(cylB, "Хураах цилиндр (207 бар): хураахад шток татагдана — annulus талын талбай A = π(D² − d²)/4");
  const doorG = new T.Group(); X.add(doorG, -8.0, DY + 0.03, 0); const doorM = own(X, "#e2e8f0", { m: 0.4, r: 0.45, side: true }); const door = new T.Mesh(new T.BoxGeometry(4.3, 0.06, 2.9).translate(2.15, 0, 0), doorM); doorG.add(door);
  X.tag(door, "Дугуйн хонхорын хаалга (дотор талдаа нугастай, гидравлик цилиндртэй): шилжилтийн өмнө нээгдэж, дараа нь хаагдана");
  const hookM = own(X, "#64748b", { m: 0.6, r: 0.4 }), hook = X.box(0.3, 0.4, 0.3, hookM); X.add(hook, -5.45, 6.55, 0); X.tag(hook, "Дээд түгжээ (uplock): хураасан тулгуурын галзуурыг барина; аваарын бариулаар механикаар суллана");
  const cHook = [X.col("#64748b"), X.col("#16a34a")];
  const ind = X.screen(1.6, 0.8, { px: 400, bg: "#0b1220" }); X.add(ind.mesh, -5.6, GY + 2.55, 1.75); X.tag(ind.mesh, "LDG GEAR заагч: ногоон ▼ — гарч түгжигдсэн; улаан UNLK — шилжилтэд/түгжээгүй");
  const pg = gauge(X, { r: 0.5, min: 0, max: 250, unit: "бар", sub: "ХУРААХ ЦИЛ.", zones: [[0, 150, "#16a34a"], [150, 207, "#f59e0b"], [207, 250, "#dc2626"]] }); X.add(pg.g, -3.4, GY + 2.6, 1.75); X.tag(pg.g.children[0], "Хураах цилиндрийн шаардлагатай даралт (тооцоо) — системийн даралтаас их бол гацна");
  /* ---- уналтын сорилын цамхаг ---- */
  const tw = new T.Mesh(mergeG([boxG(0.3, 9.4, 0.3, DX - 1.9, 4.7, -0.9), boxG(0.3, 9.4, 0.3, DX + 1.9, 4.7, -0.9), boxG(4.1, 0.4, 0.4, DX, 9.4, -0.9), boxG(4.6, 0.12, 2.4, DX, 0.06, -0.2), boxG(0.1, 9.0, 0.1, DX - 1.65, 4.6, -0.7), boxG(0.1, 9.0, 0.1, DX + 1.65, 4.6, -0.7)]), X.mat("#f59e0b", { m: 0.35, r: 0.5 }));
  X.add(tw); X.tag(tw, "Уналтын сорилын цамхаг (CS-25.723): чиглүүлэгч багана, тэрэг, хүчний платформ");
  const plate = X.box(2.6, PLT - 0.06, 2.0, "#334155", { m: 0.5, r: 0.4 }); X.add(plate, DX, 0.06, 0.1); X.tag(plate, "Хүчний платформ (тензо мэдрэгчтэй) — газрын босоо урвал F_z(t)");
  const car = new T.Group(); X.add(car, DX, 5, 0.1);
  car.add(new T.Mesh(mergeG([boxG(3.6, 0.7, 1.4, 0, 0.35, -0.3), boxG(0.5, 0.5, 0.5, 0, -0.25, 0), [cylG(0.24, 2.2, 20), M4(0, -1.35, 0)], boxG(1.1, 0.9, 1.1, -1.1, 1.15, -0.3), boxG(1.1, 0.9, 1.1, 1.1, 1.15, -0.3)]), X.mat("#1e3a8a", { m: 0.4, r: 0.4 })));
  X.tag(car, "Тэрэг + ачаа (нэг тулгуурт ногдох масс), олео-пневматик амортизаторын цилиндр");
  const low = new T.Group(); X.add(low, DX, PLT + R0, 0.1);
  low.add(new T.Mesh(cylG(0.17, 2.0, 18).translate(0, 1.0, 0), chrome)); low.add(new T.Mesh(cylG(0.11, 1.9, 12, "x"), steel)); wheelsOn(low);
  X.tag(low.children[0], "Олеогийн бүлүүр ба хэмжих нүх (orifice) — тос нүхээр шахагдаж энерги шингээнэ");
  const fsc = X.screen(1.7, 0.7, { px: 380, bg: "#0b1a12", init: "F = 0 кН" }); X.add(fsc.mesh, DX + 2.7, 1.4, 0.4); X.tag(fsc.mesh, "Хүчний платформын заалт (оргил F_z, N)");
  X.label("Хураах механизм (1:5)", [-4.3, GY + 3.4, 0]); X.label("Уналтын сорил", [DX, 10.1, -0.9]);
  const lbl = X.label("s = 0 мм", [DX + 2.7, 2.4, 0.4], { cls: "big" });
  /* ---- байрлуулах ---- */
  const _k = [0, 0];
  function drawInd(c, w, h) {
    const dn = K.dn && K.th === 0, upL = K.up && K.th > GK.TH - 0.02;
    c.textAlign = "center"; c.textBaseline = "middle"; c.font = F(44, 800); c.fillStyle = dn ? "#22c55e" : upL ? "#e2e8f0" : "#ef4444";
    c.fillText(dn ? "▼ DOWN LOCKED" : upL ? "UP LOCKED" : "UNLK", w / 2, h * 0.34);
    c.font = F(26, 700); c.fillStyle = "#cbd5e1"; c.fillText(K.stalled ? "ГАЦСАН: даралт бага" : (K.door > 0.02 ? "хаалга нээлттэй" : "хаалга хаалттай") + (K.ph ? " · шилжилт" : ""), w / 2, h * 0.75);
  }
  function placeGear() {
    const th = K.th; strut.rotation.z = -th;
    rotG(GK.Bl[0], GK.Bl[1], th, _b2); const sx = GK.S[0], sy = GK.S[1], bx = _b2[0], by = _b2[1], d = Math.hypot(bx - sx, by - sy), a = (GK.l1 ** 2 - GK.l2 ** 2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, GK.l1 ** 2 - a * a));
    const ux = (bx - sx) / d, uy = (by - sy) / d; _k[0] = sx + a * ux - K.side * h * uy; _k[1] = sy + a * uy + K.side * h * ux;
    seg(bar1, W(sx), H(sy), 0, W(_k[0]), H(_k[1]), 0); seg(bar2, W(_k[0]), H(_k[1]), 0, W(bx), H(by), 0); knee.position.set(W(_k[0]), H(_k[1]), 0);
    rotG(GK.Cl[0], GK.Cl[1], th, _c2); const Ax = W(GK.A[0]), Ay = H(GK.A[1]), Cx = W(_c2[0]), Cy = H(_c2[1]), dl = Math.hypot(Cx - Ax, Cy - Ay) || 1, Lb = 1.24;
    seg(cylB, Ax, Ay, 0, Ax + (Cx - Ax) / dl * Lb, Ay + (Cy - Ay) / dl * Lb, 0); seg(cylR, Ax, Ay, 0, Cx, Cy, 0);
    doorG.rotation.z = -K.door * 1.45; hookM.color.copy(cHook[K.up ? 1 : 0]);
    const key = `${K.dn && K.th === 0 ? "D" : K.up && K.th > GK.TH - 0.02 ? "U" : "N"}${K.door > 0.02 ? 1 : 0}${K.stalled ? 1 : 0}${K.ph ? 1 : 0}`;
    if (ind._k !== key) { ind._k = key; ind.set(drawInd); }
  }
  function placeDrop(yu, yl) { // yu, yl — дээд/доод массын шилжилт (м, контактын үеэс; бодит → загвар ×SC)
    const yA = PLT + R0 + yl * SC; low.position.y = yA; car.position.y = yA + 2.0 - 1.0 + (yu - yl) * SC + 2.45;
  }
  /* ---- дараалал ---- */
  const PH = {
    dO: { k: "door", n: "Хаалга нээгдэж байна", to: 1, d: 2 }, dC: { k: "door", n: "Хаалга хаагдаж байна", to: 0, d: 2 },
    un: { k: "unlk", n: "Доод түгжээ тайлагдаж байна (lock-stay)", d: 0.8 }, lk: { k: "lock", n: "Доод түгжээ түгжигдэж байна (overcentre)", d: 0.6 },
    rt: { k: "ret", n: "Тулгуур хураагдаж байна" }, ex: { k: "ext", n: "Тулгуур гарч байна" }, ul: { k: "upl", n: "Дээд түгжээ барьж байна", d: 0.5 }, ur: { k: "uprel", n: "Дээд түгжээ суллагдаж байна", d: 0.5 },
    fo: { k: "door", n: "Хаалга өөрийн жингээр нээгдэж байна", to: 1, d: 1.2 }, ff: { k: "ff", n: "Аваарын гаргалт: жин + агаарын урсгал" },
  };
  function seq(list) { K.q = list.slice(); K.ph = null; K.stalled = false; K.stall = 0; next(); }
  function next() { K.ph = K.q.shift() || null; K.pt = 0; }
  function gstep(h) {
    const ph = K.ph; if (!ph) return; K.pt += h;
    if (ph.k === "door") { K.door = ph.to ? Math.min(1, K.door + h / ph.d) : Math.max(0, K.door - h / ph.d); if (K.door === ph.to) next(); }
    else if (ph.k === "unlk") { K.dn = false; K.side = lerp(-1, 1, ease(K.pt / ph.d)); if (K.pt >= ph.d) next(); }
    else if (ph.k === "lock") { K.side = lerp(1, -1, ease(K.pt / ph.d)); if (K.pt >= ph.d) { K.side = -1; K.dn = true; next(); } }
    else if (ph.k === "upl") { if (K.pt >= ph.d) { K.up = true; next(); } }
    else if (ph.k === "uprel") { K.up = false; if (K.pt >= ph.d) next(); }
    else if (ph.k === "ret") {
      const g = gkin(K.th, g1), dL = (gkin(Math.min(GK.TH, K.th + 0.01), g2).L - g.L) / 0.01, ps = clamp(+P.psys || 207, 10, 350); K.lastP = g.p;
      if (g.p >= ps) {
        K.stall += h;
        if (K.stall > 3 && !K.stalled) {
          K.stalled = true; K.q = []; K.ph = null; X.note(`Хураалт ГАЦЛАА: θ = ${nf(K.th * R2D, 0)}°-д p = ${nf(g.p, 0)} бар шаардлагатай > ${ps} бар`, true);
          X.result(`<b>Хураалт гацлаа.</b> θ = ${nf(K.th * R2D, 0)}°: тулгуурын жингийн момент M = m·g·r·sinθ = ${nf(g.Mg / 1000, 1)} кН·м, цилиндрийн мөрний гар r = ${nf(g.arm * 1000, 0)} мм → F = ${nf(g.F / 1000, 1)} кН; annulus талбай ${nf(AANN * 1e4, 1)} см² → p = ${nf(g.p, 0)} бар > ${ps} бар. Гидросистемийн даралтыг (насос, PTU, хуримтлуур) шалгана; тулгуурыг буцааж гаргах эсвэл аваарын гаргалт хийнэ.`);
        }
        return;
      }
      K.stall = 0; const w = (GK.Q * Math.sqrt(Math.max(0, 1 - g.p / ps)) / AANN) / Math.max(0.05, Math.abs(dL));
      K.th = Math.min(GK.TH, K.th + w * h); K.w = w; if (K.th >= GK.TH) next();
    } else if (ph.k === "ext") {
      const dL = (gkin(K.th, g1).L - gkin(Math.max(0, K.th - 0.01), g2).L) / 0.01, w = 1.15 * (GK.Q / AFULL) / Math.max(0.05, Math.abs(dL)); K.lastP = 12;
      K.th = Math.max(0, K.th - w * h); K.w = -w; if (K.th <= 0) { K.th = 0; next(); }
    } else if (ph.k === "ff") {
      // сургалтын утга: түгжих пүршний момент 1.2 кН·м (θ < 12°), агаарын урсгалын нэмэлт 0.45 кН·м, цилиндрийн дросселийн сааруулалт c
      const Mg = GK.m * GW * GK.rcg * Math.sin(K.th), Msp = K.th < 12 * D2R ? 1200 : 0, acc = (-(Mg + Msp + 450) - GK.c * K.w) / GK.I; K.lastP = 0;
      K.w += acc * h; K.th = Math.max(0, K.th + K.w * h);
      if (K.th <= 0.004) { K.th = 0; K.w = 0; next(); } else if (K.pt > 40) { K.q = []; K.ph = null; X.note("Аваарын гаргалт түгжигдсэнгүй", true); }
    }
    if (!K.ph && !K.q.length) done();
  }
  function done() {
    if (K.stalled) return;
    if (K.dn && K.th === 0) {
      X.step(K.free ? 2 : 1);
      X.result(`<b>${K.free ? "Аваарын (гравитацын) гаргалт" : "Гаргах дараалал"} дууслаа — DOWN & LOCKED.</b> ${K.free ? "Тулгуур өөрийн жин (M = m·g·r·sinθ), агаарын урсгал ба lock-stay пүршээр унаж, хажуугийн тулаас overcentre-ээр түгжигдэв. Хаалга <b>нээлттэй</b> үлдэнэ (гидравлик тэжээлгүй) — чирэлт нэмэгдэнэ. Цилиндрийн дроссель уналтын хурдыг хязгаарлана." : "Дараалал: хаалга нээх → дээд түгжээ суллах → гаргах (дроссельтэй, жин тусална) → доод түгжээ (overcentre) → хаалга хаах. Заагч: ногоон ▼."}`);
    } else if (K.up) {
      X.step(0); let pm = 0, fm = 0, im = 0; for (let i = 0; i <= 88; i += 2) { gkin(i * D2R, g1); if (g1.p > pm) { pm = g1.p; im = i; } fm = Math.max(fm, g1.F); }
      X.result(`<b>Хураах дараалал дууслаа — UP & LOCKED.</b> Хаалга нээх → доод түгжээ тайлах → хураах → дээд түгжээ → хаалга хаах. Цилиндрийн хамгийн их хүч ≈ ${nf(fm / 1000, 1)} кН, шаардлагатай даралтын оргил ${nf(pm, 0)} бар (θ ≈ ${im}°) — системийн ${+P.psys} бартай харьцуулахад нөөц ${nf(+P.psys / pm, 1)}×. Маневрын ачаалал (n > 1) ба агаарын урсгал энэ нөөцийг багасгана.`);
    }
  }
  function cmd(k) {
    if (K.ph) { X.note("Дараалал явагдаж байна — дуусахыг хүлээнэ үү"); return; }
    if (k === "up") {
      if (!P.jack) { X.note("Онгоц дугуйн дээрээ (WOW = газар) — хураах логик хоригдсон. Gear swing-ийг зөвхөн домкрат дээр хийнэ", true); return; }
      if (P.lock) { X.note("Газрын түгжээний зүү (ground lock pin) суусан — хураалт механикаар хоригдсон. Сорилын өмнө зүүг авна", true); return; }
      if (K.up) { X.note("Тулгуур аль хэдийн хураагдсан"); return; }
      K.free = false; seq(K.dn ? [PH.dO, PH.un, PH.rt, PH.ul, PH.dC] : [PH.dO, PH.rt, PH.ul, PH.dC]);
    } else if (k === "down") {
      if (K.dn && K.th === 0) { X.note("Тулгуур аль хэдийн гарч түгжигдсэн"); return; }
      K.free = false; seq(K.up ? [PH.dO, PH.ur, PH.ex, PH.lk, PH.dC] : [PH.dO, PH.ex, PH.lk, PH.dC]);
    } else if (k === "grav") {
      if (K.dn && K.th === 0) { X.note("Тулгуур гарсан байна — аваарын гаргалтыг шалгахын тулд эхлээд хураана"); return; }
      K.free = true; K.w = 0; X.note("Аваарын бариул: дээд түгжээ ба хаалганы түгжээг механикаар суллав (гидравлик тэжээлгүй)"); seq(K.up ? [PH.ur, PH.fo, PH.ff, PH.lk] : [PH.fo, PH.ff, PH.lk]);
    }
  }
  /* ---- уналтын сорил ---- */
  const opt = () => ({ p0: clamp(+P.p0 || 26, 5, 60), dor: clamp(+P.dor || 32, 8, 80), mpin: !!P.mpin, v: clamp(+P.v || 3.05, 0.5, 5), mu: clamp(+P.mu || 31, 5, 80), lift: !!P.lift });
  function drop() {
    if (D) { X.note("Уналт явагдаж байна"); return; }
    const r = oleoDrop(opt()), h0 = (+P.v) ** 2 / (2 * GW); dropRes = r; nDrop++;
    D = { t: 0, ff: Math.sqrt(2 * h0 / GW), h0, r, dt: r.tr.length > 1 ? r.tr[1][0] - r.tr[0][0] : 1e-3 }; D.dur = D.ff + r.tr[r.tr.length - 1][0];
    X.step(4); X.row([+P.p0, +P.dor, P.mpin ? "тийм" : "үгүй", +P.v, +P.mu, Math.round(r.Fmax / 1000), Math.round(r.smax * 1000), +r.N.toFixed(2), +r.eta.toFixed(2), r.bott ? "ЦООЛСОН (bottoming)" : r.smax < 0.25 ? "явалт бага" : "—"]);
    if (P.cv === "kin" || P.cv === "opt") X.setParam("cv", "fs"); setChart();
  }
  function dropText() {
    const r = dropRes; if (!r) return; const ok = !r.bott && r.eta > 0.75, h0 = (+P.v) ** 2 / (2 * GW);
    X.step(5);
    X.result(`<b>Уналтын сорил (v = ${+P.v} м/с, h = ${nf(h0 * 1000, 0)} мм, m = ${+P.mu} т${P.lift ? ", өргөлт L = W" : ""}):</b> F<sub>z,max</sub> = <b>${nf(r.Fmax / 1000, 0)} кН</b>, N = F/(m·g) = <b>${nf(r.N, 2)}</b>; явалт s<sub>max</sub> = ${nf(r.smax * 1000, 0)} / 470 мм; ` +
      `амортизаторын шингээсэн энерги ${nf(r.E / 1000, 0)} кЖ (½mv² = ${nf(r.KE / 1000, 0)} кЖ, үлдсэнийг дугуй авна); <b>η = E/(F<sub>max</sub>·s<sub>max</sub>) = ${nf(r.eta, 2)}</b> ${r.eta > 0.85 ? "(маш сайн — хэмжих зүүтэй түвшин)" : r.eta > 0.75 ? "(сайн)" : "(муу)"}. ` +
      `${r.bott ? "<b>Амортизатор ЦООЛСОН (bottoming)</b> — явалт дуусч металл-металл цохилт: хийн даралтыг нэмэх эсвэл нүхийг багасгана. " : ""}${r.smax < 0.25 && !r.bott ? "Явалтын багахан хэсгийг ашиглав — нүх хэт жижиг (тосны сааруулалт хэт их), эхний оргил өндөр. " : ""}Статик суулт (изотерм, 1g) ≈ ${nf(Math.max(0, r.sst) * 1000, 0)} мм. ${ok ? "Шаардлага хангана." : "Тохируулга шаардлагатай."}`);
    if (r.bott) X.note("Амортизатор цоолсон — бүтцийн ачаалал огцом өслөө", true);
  }
  function doSweep() {
    const o = opt(), pts = []; for (let d = 16; d <= 56; d += 4) { const r = oleoDrop(Object.assign({}, o, { dor: d })); pts.push([d, r.eta, r.N, r.bott, r.smax]); }
    sweep = pts; let best = null; for (const q of pts) if (!q[3] && (!best || q[1] > best[1])) best = q;
    X.setParam("cv", "opt"); setChart(); X.step(5);
    X.result(`<b>Нүхний оновчлол (p₀ = ${+P.p0} бар, v = ${+P.v} м/с, ${P.mpin ? "хэмжих зүүтэй" : "энгийн нүх"}):</b> ${best ? `хамгийн их η = <b>${nf(best[1], 2)}</b> нь d = <b>${best[0]} мм</b>-д (N = ${nf(best[2], 2)}, s = ${nf(best[4] * 1000, 0)} мм).` : "цоолохгүй хувилбар олдсонгүй — хийн даралтыг нэмнэ."} Жижиг нүх → тосны эсэргүүцэл k·ṡ² эхэнд хурц оргил үүсгэнэ; том нүх → хийн пүрш дангаараа ажиллаж явалт дуусна. Хэмжих зүү нүхийг явалтын дагуу багасгаж F(s)-ийг «тэгш өнцөгт» рүү ойртуулна.`);
  }
  /* ---- график ---- */
  function setChart() {
    const cv = P.cv || "fs";
    if (cv === "kin") {
      chart(X, { x: "Хураалтын өнцөг θ, °", y: "F, кН · p, бар · r, см", series: [{ n: "Цилиндрийн хүч F", c: "#2563eb" }, { n: "Шаардлагатай даралт p", c: "#dc2626" }, { n: "Мөрний гар r, см", c: "#16a34a" }], lines: [{ y: +P.psys, n: `p_сист = ${+P.psys} бар`, c: "#7c3aed" }], xr: [0, 90] });
      const a = [], b = [], c = []; for (let d = 0; d <= 88; d += 2) { const g = gkin(d * D2R); a.push([d, g.F / 1000]); b.push([d, g.p]); c.push([d, g.arm * 100]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c); return;
    }
    if (cv === "opt") {
      chart(X, { x: "Нүхний диаметр d, мм", y: "η × 100 ба N × 10", type: "both", series: [{ n: "η × 100", c: "#16a34a" }, { n: "N × 10", c: "#dc2626" }, { n: "Цоолсон (bottoming)", c: "#111827" }], xr: [16, 56] });
      if (sweep) { X.plotSet(0, sweep.map((q) => [q[0], q[1] * 100])); X.plotSet(1, sweep.map((q) => [q[0], q[2] * 10])); X.plotSet(2, sweep.filter((q) => q[3]).map((q) => [q[0], q[1] * 100])); } return;
    }
    const r = dropRes;
    if (cv === "ft") { chart(X, { x: "t, с (контактаас)", y: "F, кН", series: [{ n: "Газрын урвал F_z", c: "#dc2626" }, { n: "Амортизаторын хүч", c: "#2563eb" }] }); if (r) { X.plotSet(0, r.tr.map((q) => [q[0], q[1] / 1000])); X.plotSet(1, r.tr.map((q) => [q[0], q[3] / 1000])); } return; }
    chart(X, { x: "Явалт s, мм", y: "Амортизаторын хүч F, кН", series: [{ n: "Динамик (уналт)", c: "#dc2626" }, { n: "Хийн пүрш, изотерм (статик)", c: "#2563eb" }, { n: "Хийн пүрш, политроп n = 1.35", c: "#7c3aed" }], xr: [0, 480] });
    const Ap = Math.PI / 4 * 0.04, st = [], pl = []; for (let s = 0; s <= 0.4651; s += 0.015) { st.push([s * 1000, (+P.p0 * 1e5 * Ap * 0.56 / (0.56 - s) - 101325 * Ap) / 1000]); pl.push([s * 1000, (+P.p0 * 1e5 * Ap * (0.56 / (0.56 - s)) ** 1.35 - 101325 * Ap) / 1000]); }
    X.plotSet(0, r ? r.tr.filter((q) => q[2] >= -0.002).map((q) => [q[2] * 1000, q[3] / 1000]) : []); X.plotSet(1, st); X.plotSet(2, pl);
  }
  const I = {
    title: "Буух төхөөрөмж: хураах/гаргах механизм ба олео-пневматик амортизаторын уналтын сорил",
    goal: "Үндсэн тулгуурын <b>хураах, гаргах дараалал</b>ыг (хаалга, доод/дээд түгжээ, хажуугийн тулаасны overcentre) гүйцэтгэж цилиндрийн хүч ба шаардлагатай даралтыг <b>F(θ) = M(θ)/r(θ)</b>-ээр тооцох, <b>аваарын (гравитацын) гаргалт</b> хийх; олео амортизаторын <b>уналтын сорил</b>оор (CS-25.723, 3.05 м/с) хийн даралт ба нүхний диаметрээс ачааллын коэффициент N, явалт, шингээлтийн үр ашиг η-г тодорхойлж оновчлох.",
    kit: ["Үндсэн тулгуурын 1:5 загвар: олео, тэнхлэг, хос дугуй, хажуугийн тулаас (lock-stay), хураах цилиндр, хаалга, дээд түгжээ", "Гидравлик тэжээл (207 бар, 30 л/мин), дроссель", "Газрын түгжээний зүү (REMOVE BEFORE FLIGHT), онгоцны домкрат", "Уналтын цамхаг: тэрэг + ачаа, хүчний платформ, явалтын LVDT", "Азотын цэнэглэх төхөөрөмж, MIL-PRF-5606 гидравлик тос"],
    theory: "<p><b>Механизм:</b> тулгуурын жингийн момент M<sub>g</sub> = m·g·r<sub>cg</sub>·sin θ; цилиндрийн хүч <b>F = (M<sub>g</sub> + M<sub>үрэлт</sub>)/r(θ)</b>, r(θ) — тэнхлэгээс цилиндрийн тэнхлэг хүртэлх перпендикуляр зай; шаардлагатай даралт p = F/A<sub>annulus</sub> + p<sub>буцах</sub>; дроссельтэй урсгал Q ∝ √(1 − p/p<sub>сист</sub>) → хурд v = Q/A. Хажуугийн тулаас: хоёр холбоос; гарсан үед өвдөг шулуун шугамаас ≈ 3° давсан (<b>overcentre</b>) байрлалд lock-stay пүршээр түгжигдэж, ачааллаар задрахгүй.</p>" +
      "<p><b>Дараалал</b>: хураах — хаалга нээх → доод түгжээ тайлах → хураах → дээд түгжээ → хаалга хаах; гаргах — хаалга нээх → дээд түгжээ суллах → гаргах → доод түгжээ → хаалга хаах. Аваарын (free-fall): бариулаар түгжээнүүдийг механикаар суллаж жин, агаарын урсгал ба пүршээр унагаана (хаалга нээлттэй үлдэнэ). Онгоц дугуйн дээрээ (WOW) үед хураалтыг логикоор хориглоно.</p>" +
      "<p><b>Олео:</b> хий (азот) — политроп <b>p·Vⁿ = const</b>: F<sub>хий</sub> = p₀A[L₀/(L₀ − s)]ⁿ − p<sub>атм</sub>A, n ≈ 1.0 (статик), 1.3–1.4 (цохилт); тос — нүхний урсгал <b>F<sub>тос</sub> = ρA<sub>h</sub>³ṡ|ṡ|/(2C<sub>d</sub>²A<sub>o</sub>²)</b> (C<sub>d</sub> ≈ 0.7); хэмжих зүү A<sub>o</sub>(s)-ийг багасгана. Дугуй — шугаман бус пүрш F = k·δ<sup>1.15</sup>.</p>" +
      "<p><b>Уналтын сорил</b> (CS-25.723/.473): хязгаарын босоо хурд 3.05 м/с (10 фут/с), нөөцийн энергийн сорил 3.66 м/с (12 фут/с); өргөлт L = W (бууруулсан масс W<sub>e</sub> = W·[h + (1 − L/W)d]/(h + d)). Үр дүн: N = F<sub>max</sub>/(m·g), <b>η = ∫F ds/(F<sub>max</sub>·s<sub>max</sub>)</b> (энгийн нүх ≈ 0.65–0.8, зүүтэй ≈ 0.85–0.9). Хоёр масстай загварыг 20 мкс тогтмол алхмаар интегралчилна; масс, талбай, пүршний тоо — сургалтын утга.</p>",
    safety: "Тулгуурын хураалтын сорилыг (gear swing) онгоцыг домкратаар өргөж, хөдөлгөөнт хэсгийн бүсийг хашиж, хаалганы хүрээнд хүн байхгүйг шалгасны дараа хийнэ; газрын түгжээний зүүг зөвхөн сорилын үед авч, дараа нь заавал суулгана; гидравлик даралттай үед хаалга гэнэт хаагдах аюултай — хаалганы хамгаалалтын түгжээ (door safety pin) ашиглана; олеог зөвхөн азотоор (хүчилтөрөгч хориотой — тостой холилдож дэлбэрнэ), даралт бууруулагчтай цэнэглэж, хамгаалалтын нүдний шил зүүнэ; уналтын цамхагт тэргийг механик түгжээтэй өргөнө.",
    steps: ["Газрын түгжээний зүүг авч хураах дарааллыг ажиллуулж UP & LOCKED болгоно", "Гаргах дарааллаар DOWN & LOCKED болгож заагчийг шалгана", "Аваарын (гравитацын) гаргалт хийж түгжигдэхийг шалгана", "Цилиндрийн хүч F(θ) ба шаардлагатай даралтыг системийн даралттай харьцуулна (даралтыг бууруулж гацалтыг ажиглана)", "Амортизаторыг цэнэглэж (p₀), нүх сонгож 3.05 м/с-ээр уналтын сорил хийнэ", "F–s муруй, N, η-г шинжилж нүхний диаметрийг оновчилно"],
    params: [
      { k: "psys", n: "Гидросистемийн даралт", u: "бар", min: 30, max: 207, step: 1, v: 207 },
      { k: "jack", n: "Онгоцыг домкратаар өргөсөн (WOW = агаар)", bool: true, v: true },
      { k: "lock", n: "Газрын түгжээний зүү суусан", bool: true, v: false },
      { k: "p0", n: "Азотын цэнэглэлт p₀ (сунасан үед)", u: "бар", min: 10, max: 45, step: 0.5, v: 26 },
      { k: "dor", n: "Нүхний диаметр d", u: "мм", min: 16, max: 56, step: 1, v: 32 },
      { k: "mpin", n: "Хэмжих зүү (metering pin)", bool: true, v: false },
      { k: "v", n: "Буух босоо хурд", u: "м/с", min: 1.0, max: 3.66, step: 0.01, v: 3.05 },
      { k: "mu", n: "Нэг тулгуурт ногдох масс", u: "т", min: 20, max: 40, step: 0.5, v: 31 },
      { k: "lift", n: "Өргөлт L = W (CS-25.723)", bool: true, v: true },
      { k: "cv", n: "График", opts: [["fs", "F–s: амортизаторын шинж"], ["ft", "F(t): газрын урвал"], ["kin", "Хураах цилиндр: F(θ), p(θ)"], ["opt", "Нүхний оновчлол η(d), N(d)"]], v: "fs" },
    ],
    actions: [{ k: "up", n: "Хураах (GEAR UP)", pri: true, icon: "play" }, { k: "down", n: "Гаргах (GEAR DOWN)", icon: "drop" }, { k: "grav", n: "Аваарын гаргалт", icon: "zap" }, { k: "drop", n: "Уналтын сорил", icon: "bolt" }, { k: "sweep", n: "Нүхний оновчлол", icon: "shuffle" }],
    chart: { x: "Явалт s, мм", y: "F, кН", series: [{ n: "Динамик", c: "#dc2626" }, { n: "Изотерм", c: "#2563eb" }, { n: "Политроп", c: "#7c3aed" }] },
    cols: ["p₀, бар", "d, мм", "Зүү", "v, м/с", "m, т", "F_max, кН", "s_max, мм", "N", "η", "Тэмдэглэл"],
    view: { pos: [0.2, 7.2, 18.5], target: [-0.2, 4.4, 0] },
    reset() {
      seed = newSeed(); Object.assign(K, { th: 0, door: 0, side: -1, up: false, dn: true, q: [], ph: null, pt: 0, stall: 0, free: false, w: 0, stalled: false, lastP: 0 });
      D = null; dropRes = null; sweep = null; nDrop = 0; ind._k = ""; placeGear(); placeDrop(0, 0); fsc.set("F = 0 кН"); setL(lbl, "s = 0 мм"); pg.set(0); X.result(null); X.plotClear(); setChart();
    },
    onParam(k) {
      if (k === "cv") { if (P.cv === "kin") X.step(3); setChart(); return; }
      if (k === "psys") { if (P.cv === "kin") setChart(); if (+P.psys < 60) X.note(`p_сист = ${+P.psys} бар — хураалт гацаж магадгүй (оргил шаардлага ≈ 55 бар)`); return; }
      if (k === "lock") { X.note(P.lock ? "Газрын түгжээний зүү суулгав — хураалт хоригдсон (аюулгүй)" : "Зүүг авав — хураах сорил хийж болно (бүсийг хашсан эсэхийг шалга)"); return; }
      if (k === "jack") { X.note(P.jack ? "Онгоц домкрат дээр — WOW «агаар», gear swing хийж болно" : "Онгоц дугуйн дээрээ — WOW «газар», хураалт хоригдоно"); return; }
      sweep = null; if (P.cv === "opt") X.plotClear(); else setChart();
    },
    onAction(k) {
      if (k === "up" || k === "down" || k === "grav") cmd(k);
      else if (k === "drop") drop();
      else if (k === "sweep") doSweep();
    },
    tick(dt) {
      const h = Math.min(0.05, dt) / 2; gstep(h); gstep(h);
      placeGear(); pg.set(K.ph && (K.ph.k === "ret" || K.ph.k === "ext") ? K.lastP : 0);
      if (D) {
        D.t += dt * 0.18; const r = D.r, tr = r.tr;
        if (D.t < D.ff) { const yy = D.h0 - 0.5 * GW * D.t * D.t; placeDrop(yy, yy); }
        else { const q = tr[clamp(Math.floor((D.t - D.ff) / D.dt), 0, tr.length - 1)]; placeDrop(q[4], q[5]); if (gd(dt)) { fsc.set(`F = ${nf(q[1] / 1000, 0)} кН`); setL(lbl, `s = ${nf(Math.max(0, q[2]) * 1000, 0)} мм`); } }
        if (D.t >= D.dur) { const q = tr[tr.length - 1]; D = null; placeDrop(q[4], q[5]); fsc.set(`Fmax ${nf(r.Fmax / 1000, 0)} кН · N ${nf(r.N, 2)}`); setL(lbl, `s max = ${nf(r.smax * 1000, 0)} мм`); dropText(); }
      }
    },
    read() {
      const g = gkin(K.th), Ap = Math.PI / 4 * 0.04, sst = 0.56 * (1 - +P.p0 * 1e5 * Ap / (+P.mu * 1000 * GW + 101325 * Ap)), r = dropRes;
      const out = [["Тулгуурын төлөв", K.ph ? K.ph.n : K.stalled ? "ГАЦСАН" : K.dn && K.th === 0 ? "Гарсан, түгжигдсэн" : K.up ? "Хураасан, түгжигдсэн" : "Түгжээгүй"], ["Өнцөг θ", nf(K.th * R2D, 1), "°"], ["Цилиндрийн урт L", nf(g.L * 1000, 0), "мм"], ["Мөрний гар r", nf(g.arm * 1000, 0), "мм"],
        ["F / шаардлагатай p", `${nf(g.F / 1000, 1)} кН / ${nf(g.p, 0)} бар`], ["Хаалга", `${nf(K.door * 100, 0)} % нээлттэй`], ["Статик суулт (изотерм)", nf(Math.max(0, sst) * 1000, 0), "мм"], ["Чөлөөт уналтын өндөр", nf((+P.v) ** 2 / (2 * GW) * 1000, 0), "мм"]];
      if (r) out.push(["F_max / N", `${nf(r.Fmax / 1000, 0)} кН / ${nf(r.N, 2)}`], ["s_max / η", `${nf(r.smax * 1000, 0)} мм / ${nf(r.eta, 2)}`]);
      return out;
    },
    busy: () => !!K.ph || !!D,
    snap: () => ({ seed, th: K.th, door: K.door, side: K.side, up: K.up, dn: K.dn, free: K.free, stalled: K.stalled, q: K.ph ? [K.ph].concat(K.q).map((p) => Object.keys(PH).find((k) => PH[k] === p) || "") : [], drop: !!dropRes, nDrop }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed;
      K.th = clamp(fin(+s.th), 0, GK.TH); K.door = clamp(fin(+s.door), 0, 1); K.side = clamp(fin(+s.side, -1), -1, 1); K.up = !!s.up; K.dn = !!s.dn; K.free = !!s.free; K.stalled = !!s.stalled; K.w = 0; K.stall = 0;
      if (K.dn) K.th = 0; if (K.up) K.th = GK.TH;
      K.q = (Array.isArray(s.q) ? s.q.slice(0, 6) : []).filter((k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(PH, k)).map((k) => PH[k]); K.ph = null; if (K.q.length) next();
      dropRes = s.drop ? oleoDrop(opt()) : null; nDrop = clamp(+s.nDrop || 0, 0, 1e6) | 0; D = null; ind._k = ""; placeGear(); setChart();
    },
    dispose() {},
  };
  return I;
};

/* ======================= compo — ламинатын зохиомж, CLT, Цай–Ву, автоклав ======================= */
// давхаргын шинж (МПа, мм, г/см³): T300/5208 — Tsai & Hahn; AS4/3501-6 — Daniel & Ishai; IM7/8552 — Camanho нар (2007); E-glass/LY556 — Soden нар (1998)
const CMAT = {
  t300: { n: "T300/5208", E1: 181e3, E2: 10.3e3, G12: 7.17e3, v12: 0.28, Xt: 1500, Xc: 1500, Yt: 40, Yc: 246, S: 68, t: 0.125, rho: 1.60 },
  as4: { n: "AS4/3501-6", E1: 142e3, E2: 10.3e3, G12: 7.2e3, v12: 0.27, Xt: 2280, Xc: 1440, Yt: 57, Yc: 228, S: 71, t: 0.134, rho: 1.58 },
  im7: { n: "IM7/8552", E1: 171.4e3, E2: 9.08e3, G12: 5.29e3, v12: 0.32, Xt: 2326, Xc: 1200, Yt: 62.3, Yc: 199.8, S: 92.3, t: 0.131, rho: 1.57 },
  egl: { n: "E-glass/LY556", E1: 53.48e3, E2: 17.7e3, G12: 5.83e3, v12: 0.278, Xt: 1140, Xc: 570, Yt: 35, Yc: 114, S: 72, t: 0.2, rho: 2.0 },
};
const ALLOY = [{ n: "2024-T3", rho: 2.78, E: 73.1e3, G: 28e3, sy: 345, su: 483 }, { n: "7075-T6", rho: 2.81, E: 71.7e3, G: 26.9e3, sy: 503, su: 572 }];
const LPRE = { qi: [0, 45, -45, 90, 90, -45, 45, 0], cp: [0, 90, 0, 90, 90, 0, 90, 0], ud: [0, 0, 0, 0, 0, 0, 0, 0], pm: [45, -45, 45, -45, -45, 45, -45, 45],
  skin: [45, 0, -45, 0, 90, 0, 45, 0, -45, 0, 0, -45, 0, 45, 0, 90, 0, -45, 0, 45], uns: [0, 0, 0, 0, 90, 90, 90, 90], off: [30, 30, 30, 30, 30, 30, 30, 30] };
const ANG = [0, 45, -45, 90], NPLY = 24;
function Qm(m) { const v21 = m.v12 * m.E2 / m.E1, d = 1 - m.v12 * v21; return [m.E1 / d, m.v12 * m.E2 / d, m.E2 / d, m.G12]; }
function Qbar(Q, th) { // → 3×3 Q̄(θ)
  const [Q11, Q12, Q22, Q66] = Q, c = Math.cos(th * D2R), s = Math.sin(th * D2R), c2 = c * c, s2 = s * s, c4 = c2 * c2, s4 = s2 * s2, cs = c * s;
  const a = Q11 * c4 + 2 * (Q12 + 2 * Q66) * s2 * c2 + Q22 * s4, b = (Q11 + Q22 - 4 * Q66) * s2 * c2 + Q12 * (s4 + c4), e = (Q11 - Q12 - 2 * Q66) * c2 * cs + (Q12 - Q22 + 2 * Q66) * s2 * cs;
  const d = Q11 * s4 + 2 * (Q12 + 2 * Q66) * s2 * c2 + Q22 * c4, f = (Q11 - Q12 - 2 * Q66) * cs * s2 + (Q12 - Q22 + 2 * Q66) * cs * c2, g = (Q11 + Q22 - 2 * Q12 - 2 * Q66) * s2 * c2 + Q66 * (s4 + c4);
  return [[a, b, e], [b, d, f], [e, f, g]];
}
function invN(M) { // Гаусс–Жорданы урвуу (n×n), бөхөлсөн бол null
  const n = M.length, A = M.map((r, i) => r.concat(Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; const d = A[c][c]; if (!(Math.abs(d) > 1e-14)) return null;
    for (let j = 0; j < 2 * n; j++) A[c][j] /= d;
    for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c]; if (f) for (let j = 0; j < 2 * n; j++) A[r][j] -= f * A[c][j]; }
  }
  return A.map((r) => r.slice(n));
}
const FMODE = ["шилэн утасны суналт", "шилэн утасны шахалт", "матрицын хөндлөн суналт", "матрицын хөндлөн шахалт", "давхарга доторх зүсэлт"];
// CLT: ABD, эквивалент модуль, давхарга бүрийн Цай–Вугийн нөөцийн коэффициент R (N-ийг R дахин өсгөхөд эвдэрнэ); deg[k] = 1 — матриц нь эвдэрсэн (E2, G12 × 0.01)
function clt(m, lay, N, deg) {
  const Q = Qm(m), Qd = Qm(Object.assign({}, m, { E2: m.E2 * 0.01, G12: m.G12 * 0.01 })), n = lay.length, h = n * m.t, Z = () => [[0, 0, 0], [0, 0, 0], [0, 0, 0]], A = Z(), B = Z(), D = Z(), qb = [];
  lay.forEach((th, k) => { const z0 = -h / 2 + k * m.t, z1 = z0 + m.t, q = Qbar(deg && deg[k] ? Qd : Q, th); qb.push(q);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { A[i][j] += q[i][j] * (z1 - z0); B[i][j] += q[i][j] * (z1 * z1 - z0 * z0) / 2; D[i][j] += q[i][j] * (z1 ** 3 - z0 ** 3) / 3; } });
  const a = invN([0, 1, 2].map((i) => A[i].concat(B[i])).concat([0, 1, 2].map((i) => B[i].concat(D[i])))); if (!a) return null;
  const e = [0, 1, 2, 3, 4, 5].map((i) => a[i][0] * N[0] + a[i][1] * N[1] + a[i][2] * N[2]);
  const F1 = 1 / m.Xt - 1 / m.Xc, F2 = 1 / m.Yt - 1 / m.Yc, F11 = 1 / (m.Xt * m.Xc), F22 = 1 / (m.Yt * m.Yc), F66 = 1 / (m.S * m.S), F12 = -0.5 * Math.sqrt(F11 * F22);
  let Rmin = Infinity, crit = -1;
  const plies = lay.map((th, k) => {
    const z = -h / 2 + (k + 0.5) * m.t, ex = e[0] + z * e[3], ey = e[1] + z * e[4], gx = e[2] + z * e[5], q = qb[k];
    const sx = q[0][0] * ex + q[0][1] * ey + q[0][2] * gx, sy = q[1][0] * ex + q[1][1] * ey + q[1][2] * gx, tx = q[2][0] * ex + q[2][1] * ey + q[2][2] * gx;
    const c = Math.cos(th * D2R), s = Math.sin(th * D2R), s1 = c * c * sx + s * s * sy + 2 * c * s * tx, s2 = s * s * sx + c * c * sy - 2 * c * s * tx, t12 = -c * s * sx + c * s * sy + (c * c - s * s) * tx;
    let R, mode;
    if (deg && deg[k]) { R = s1 > 1e-12 ? m.Xt / s1 : s1 < -1e-12 ? m.Xc / -s1 : Infinity; mode = s1 >= 0 ? 0 : 1; }
    else {
      const aa = F11 * s1 * s1 + F22 * s2 * s2 + F66 * t12 * t12 + 2 * F12 * s1 * s2, bb = F1 * s1 + F2 * s2; R = aa > 1e-18 ? (-bb + Math.sqrt(bb * bb + 4 * aa)) / (2 * aa) : bb > 1e-18 ? 1 / bb : Infinity;
      const r = [s1 > 0 ? s1 / m.Xt : 0, s1 < 0 ? -s1 / m.Xc : 0, s2 > 0 ? s2 / m.Yt : 0, s2 < 0 ? -s2 / m.Yc : 0, Math.abs(t12) / m.S]; mode = r.indexOf(Math.max(...r));
    }
    if (R < Rmin) { Rmin = R; crit = k; } return { th, s1, s2, t12, R, mode };
  });
  const A11 = A[0][0] || 1, Bm = Math.max(...B.flat().map(Math.abs));
  return { Ex: 1 / (h * a[0][0]), Ey: 1 / (h * a[1][1]), Gxy: 1 / (h * a[2][2]), vxy: -a[0][1] / a[0][0], h, A, B, D, e, Rmin, crit, plies, sym: Bm <= 1e-6 * A11 * h, bal: Math.abs(A[0][2]) <= 1e-6 * A11 && Math.abs(A[1][2]) <= 1e-6 * A11 };
}
// давхаргын хасалт (ply discount): FPF → матриц эвдэрсэн давхаргыг сулруулж → утас эвдрэх хүртэл (LPF)
function prog(m, lay, N) {
  const deg = lay.map(() => 0), ev = []; let lam = 0;
  for (let it = 0; it < lay.length + 2; it++) {
    const r = clt(m, lay, N, deg); if (!r || !(r.Rmin < 1e6)) break;
    lam = Math.max(lam, r.Rmin); const p = r.plies[r.crit], fib = p.mode < 2;
    ev.push({ lam, k: r.crit, mode: p.mode, fib }); if (fib) break; deg[r.crit] = 1;
  }
  return ev;
}
// автоклавын хатаалт: Lee–Loos–Springer (3501-6) кинетик, DiBenedetto T_g(α), диффузийн хязгаар, зузаан хэсгийн экзотерм
function cureRun(o, rn) {
  const segs = []; let t0 = 0, T0 = 20;
  const ramp = (T1, rate) => { const d = Math.abs(T1 - T0) / rate; segs.push([t0, t0 + d, T0, T1]); t0 += d; T0 = T1; }, hold = (d) => { segs.push([t0, t0 + d, T0, T0]); t0 += d; };
  if (o.dw && o.Td > 130) { ramp(120, o.rate); hold(60); } ramp(o.Td, o.rate); hold(o.hold); ramp(60, 3);
  const RG8 = 8.314, tEnd = t0, tau = (o.h / 1000) ** 2 / (Math.PI ** 2 * 3.45e-7) / 60 + 0.05, dTad = 474e3 * 0.35 / 1100, dt = 0.1, tr = [];
  let a = 0, Tc = 20, t = 0, si = 0, Tmax = 20, tGel = null, muMin = Infinity, tMu = 0;
  for (let k = 0; t <= tEnd + 1e-9 && k < 20000; k++) {
    while (si < segs.length - 1 && t > segs[si][1]) si++;
    const sg0 = segs[si], Ta = lerp(sg0[2], sg0[3], clamp((t - sg0[0]) / Math.max(1e-9, sg0[1] - sg0[0]), 0, 1)), TK = Tc + 273.15;
    const K1 = 2.101e9 * Math.exp(-8.07e4 / (RG8 * TK)), K2 = -2.014e9 * Math.exp(-7.78e4 / (RG8 * TK)), K3 = 1.96e5 * Math.exp(-5.66e4 / (RG8 * TK));
    const Tg = 210 * 0.45 * a / (1 - 0.55 * a), fd = 1 / (1 + Math.exp((Tg - Tc) / 10)), mu = 7.93e-14 * Math.exp(9.08e4 / (RG8 * TK) + 14.1 * a), p = o.p * Math.min(1, t / 15);
    const r = Math.max(0, a <= 0.3 ? (K1 + K2 * a) * (1 - a) * (0.47 - a) : K3 * (1 - a)) * fd;
    if (k % 10 === 0) tr.push([t, Ta, Tc, a, Math.log10(mu), Tg, p]);
    if (a < 0.5 && mu < muMin) { muMin = mu; tMu = t; } if (tGel == null && a >= 0.5) tGel = t;
    a = Math.min(0.999, a + r * dt); Tc = (Tc + dt * (Ta / tau + dTad * r)) / (1 + dt / tau); Tmax = Math.max(Tmax, Tc); t += dt;
  }
  const Tg = 210 * 0.45 * a / (1 - 0.55 * a), vd = clamp(0.3 + 2.5 * Math.exp(-o.p / 2) + (o.vac ? 0 : 1.2) + 0.08 * rn.g(), 0.1, 8), over = Tmax - o.Td;
  const ka = clamp((a - 0.6) / 0.35, 0.3, 1), kv = 1 - 0.07 * vd, ko = Tmax > 230 ? 0.6 : over > 30 ? 0.85 : 1;
  return { o, tr, tEnd, a, Tg, Tmax, over, tGel, muMin, tMu, vd, kd: clamp(ka * kv * ko, 0.2, 1), ka, kv, ko };
}
MD.compo = (X) => {
  const P = X.p, SX = -4.3, SZ = 0.5, TOP = 0.12, AX = 4.1, AY = 1.85, AZ = -0.4, AR = 1.55, AL = 5.4;
  let seed = newSeed(), RN = rng(seed), lay = LPRE.qi.slice(), R0 = null, RU = null, EV = [], C = null, CU = null, LD = null, failed = new Uint8Array(NPLY), doorA = 1;
  const mat = () => CMAT[P.mat] || CMAT.t300, mEff = () => { const m = mat(); return C ? Object.assign({}, m, { Yt: m.Yt * C.kd, Yc: m.Yc * C.kd, S: m.S * C.kd }) : m; };
  const _N = [0, 0, 0], Nv = () => { _N[0] = clamp(+P.Nx || 0, -3000, 3000); _N[1] = clamp(+P.Ny || 0, -3000, 3000); _N[2] = clamp(+P.Nxy || 0, -3000, 3000); return _N; };
  const gd = gate(5), _rgb = [0, 0, 0]; let uiBox = null;
  /* ---- давхаргын текстур (θ тус бүрд нэг удаа) ---- */
  const texC = new Map();
  function plyTex(th) {
    if (texC.has(th)) return texC.get(th);
    const [cv, c] = canvas(360, 260), fam = th === 0 ? 0 : th === 90 ? 3 : th > 0 ? 1 : 2, BG = ["#1f2937", "#064e3b", "#7c2d12", "#312e81"], FG = ["#cbd5e1", "#6ee7b7", "#fdba74", "#c7d2fe"];
    c.fillStyle = BG[fam]; c.fillRect(0, 0, 360, 260); c.strokeStyle = FG[fam]; c.globalAlpha = 0.6; c.lineWidth = 2.5;
    const dx = Math.cos(th * D2R), dy = -Math.sin(th * D2R);
    for (let k = -30; k <= 30; k++) { const ox = 180 - dy * k * 12, oy = 130 + dx * k * 12; c.beginPath(); c.moveTo(ox - dx * 400, oy - dy * 400); c.lineTo(ox + dx * 400, oy + dy * 400); c.stroke(); }
    c.globalAlpha = 1; txt(c, `${th > 0 ? "+" : th < 0 ? "−" : ""}${Math.abs(th)}°`, 14, 30, { f: F(30, 800), c: "#ffffff", halo: BG[fam], hw: 6 });
    const t = ctex(cv); texC.set(th, t); return t;
  }
  /* ---- давхарлах ширээ: багаж хавтан, давхаргууд, ачааллын сумнууд ---- */
  const tool = X.box(4.6, TOP, 3.4, "#cbd5e1", { m: 0.85, r: 0.25 }); X.add(tool, SX, 0, SZ); X.tag(tool, "Давхарлах багаж (хөнгөн цагаан хавтан, салгагч бодистой) — эхний давхарга доор");
  const stk = new T.Group(); X.add(stk, SX, TOP, SZ); stk.matrixAutoUpdate = false;
  const plyG = new T.BoxGeometry(3.6, 1, 2.6).translate(0, 0.5, 0), plies = [];
  for (let i = 0; i < NPLY; i++) {
    const me = new T.Mesh(plyG, own(X, "#ffffff", { r: 0.5, m: 0.12 })); me.visible = false; me.userData.k = i; stk.add(me); plies.push(me);
    X.tag(me, "Препрегийн давхарга — дарж өнцгийг солино (0° → +45° → −45° → 90°)", (o) => cyclePly(o.userData.k));
  }
  const arG = mergeG([[cylG(0.05, 0.72, 8), M4(0, 0.36, 0)], [new T.ConeGeometry(0.12, 0.28, 10), M4(0, 0.86, 0)]]);
  const arrows = new T.InstancedMesh(arG, own(X, "#ffffff", { r: 0.4 }), 16); arrows.frustumCulled = false; X.add(arrows);
  const cAr = [X.col("#dc2626"), X.col("#2563eb"), X.col("#16a34a")]; for (let i = 0; i < 16; i++) arrows.setColorAt(i, cAr[i < 6 ? 0 : i < 12 ? 1 : 2]);
  X.tag(arrows, "Ачаалал: N_x (улаан), N_y (цэнхэр), N_xy (ногоон) — Н/мм (нэгж өргөнд ногдох хүч)");
  const bd = board(X, 5.6, 2.9, { y: 1.15, px: 1024 }); X.add(bd.g, SX, 0, -2.7); X.tag(bd.scr.mesh, "Ламинатын самбар: давхаргын дараалал, ABD, зохиомжийн дүрэм, FPF/LPF, хатаалт");
  /* ---- автоклав ---- */
  const shellG = new T.CylinderGeometry(AR, AR, AL, 40, 1, true, Math.PI / 2, Math.PI * 1.5); shellG.rotateZ(Math.PI / 2);
  const shell = new T.Mesh(shellG, own(X, "#cbd5e1", { m: 0.7, r: 0.35, side: true })); X.add(shell, AX, AY, AZ);
  const rearG = new T.SphereGeometry(AR, 28, 10, 0, TAU, 0, Math.PI / 2); rearG.rotateZ(-Math.PI / 2); rearG.scale(0.35, 1, 1);
  const rear = new T.Mesh(rearG, X.mat("#94a3b8", { m: 0.7, r: 0.35 })); X.add(rear, AX + AL / 2, AY, AZ);
  X.add(new T.Mesh(mergeG([boxG(0.5, AY - AR + 0.25, 2.6, AX - 1.8, (AY - AR + 0.25) / 2, AZ), boxG(0.5, AY - AR + 0.25, 2.6, AX + 1.8, (AY - AR + 0.25) / 2, AZ), boxG(4.8, 0.06, 0.1, AX, AY - 1.15, AZ + 0.6), boxG(4.8, 0.06, 0.1, AX, AY - 1.15, AZ - 0.6),
    [new T.TorusGeometry(AR + 0.04, 0.07, 6, 44), M4(AX - AL / 2 + 0.1, AY, AZ, 0, Math.PI / 2, 0)], [new T.TorusGeometry(AR + 0.04, 0.05, 6, 44), M4(AX + 0.6, AY, AZ, 0, Math.PI / 2, 0)], boxG(0.3, 0.5, 0.3, 1.9, AY + AR - 0.05, AZ + 0.55)]), X.mat("#475569", { m: 0.6, r: 0.4 })));
  X.tag(shell, "Автоклав (даралтат сав): 7 бар хүртэл N₂/агаар, 200 °C хүртэл халаалт, сэнсээр эргэлдүүлнэ — нүүрийг зүсэж харуулав");
  const heatM = own(X, "#7c2d12", { e: "#f97316", ei: 0, r: 0.5 }); X.add(new T.Mesh(mergeG([[cylG(0.06, 4.6, 8, "x"), M4(AX, AY + 0.9, AZ - 1.1)], [cylG(0.06, 4.6, 8, "x"), M4(AX, AY + 0.3, AZ - 1.4)], [cylG(0.06, 4.6, 8, "x"), M4(AX, AY - 0.3, AZ - 1.42)]]), heatM));
  const cart = X.box(3.0, 0.1, 1.5, "#64748b", { m: 0.6, r: 0.4 }); X.add(cart, AX - 0.2, AY - 1.1, AZ);
  const part = X.box(2.2, 0.06, 1.1, "#111827", { r: 0.35, m: 0.2 }); X.add(part, AX - 0.2, AY - 1.0, AZ); X.tag(part, "Вакуум уутанд савласан ламинат (уут, breather, peel ply, салгагч хальс)");
  const bagM = own(X, "#fde68a", { op: 0.35, r: 0.3 }), bag = X.box(2.5, 0.12, 1.35, bagM); X.add(bag, AX - 0.2, AY - 1.0, AZ);
  const hose = X.tube([[AX + 0.9, AY - 0.9, AZ + 0.2], [AX + 1.7, AY - 0.7, AZ - 0.3], [AX + 2.2, AY - 0.2, AZ - 1.2]], 0.05, "#1f2937"); X.g.add(hose); X.tag(hose, "Вакуум хоолой — уутыг −0.9 бар вакуумд барина");
  const doorG = new T.Group(); X.add(doorG, AX - AL / 2, AY, AZ - AR);
  const dishG = new T.SphereGeometry(AR, 28, 10, 0, TAU, 0, Math.PI / 2); dishG.rotateZ(Math.PI / 2); dishG.scale(0.35, 1, 1); dishG.translate(0, 0, AR);
  const dish = new T.Mesh(dishG, own(X, "#94a3b8", { m: 0.45, r: 0.5, side: true })); doorG.add(dish);
  doorG.add(new T.Mesh(mergeG([[new T.TorusGeometry(AR + 0.02, 0.09, 6, 44), M4(0, 0, AR, 0, Math.PI / 2, 0)], [new T.TorusGeometry(0.42, 0.05, 6, 24), M4(-AR * 0.35 - 0.12, 0, AR, 0, Math.PI / 2, 0)],
    [cylG(0.05, 0.2, 8, "x"), M4(-AR * 0.35 - 0.04, 0, AR)], boxG(0.06, 0.84, 0.06, -AR * 0.35 - 0.12, 0, AR), boxG(0.06, 0.06, 0.84, -AR * 0.35 - 0.12, 0, AR)]), X.mat("#475569", { m: 0.6, r: 0.4 })));
  X.tag(dish, "Түргэн түгжигддэг хаалга (бөгжин түгжээ) — даралттай үед нээгдэхгүй интерлок");
  const pg = gauge(X, { r: 0.42, min: 0, max: 10, unit: "бар", sub: "АВТОКЛАВ", zones: [[8, 10, "#dc2626"]] }); X.add(pg.g, 1.9, AY + AR + 0.67, AZ + 0.72);
  const scr = X.screen(3.2, 1.6, { px: 640, bg: "#0b1220" }); X.add(scr.mesh, AX + 0.3, AY + AR + 1.2, AZ - 0.2); X.tag(scr.mesh, "Автоклавын удирдлага: агаарын ба эд ангийн (термопар) температур, даралт, хатаалтын зэрэг α");
  X.label("Давхарлах ширээ", [SX, 0.4, SZ + 1.9]); X.label("Автоклав", [AX, AY + AR + 2.3, AZ]);
  /* ---- 3D шинэчлэх ---- */
  const _p3 = new T.Vector3(), _s3 = new T.Vector3(), _z = new T.Matrix4().makeScale(0, 0, 0);
  const TP = 0.05, gapF = () => (P.expl ? Math.min(0.14, 2.6 / lay.length) : 0), stackH = () => lay.length * (TP + gapF()) - gapF();
  function setStk(ex, ey, gxy) { const a = 22; stk.matrix.set(1 + ex * a, 0, -gxy * a / 2, SX, 0, 1, 0, TOP, -gxy * a / 2, 0, 1 + ey * a, SZ, 0, 0, 0, 1); stk.matrixWorldNeedsUpdate = true; }
  function layPlies() {
    const gap = gapF();
    for (let i = 0; i < NPLY; i++) { const me = plies[i]; if (i >= lay.length) { me.visible = false; continue; } me.visible = true; me.position.y = i * (TP + gap); me.scale.y = TP; if (me.material.map !== plyTex(lay[i])) { me.material.map = plyTex(lay[i]); me.material.needsUpdate = true; } }
    colorPlies(0);
  }
  function colorPlies(lam) {
    for (let i = 0; i < lay.length; i++) {
      const m = plies[i].material;
      if (failed[i]) { m.color.setRGB(1, 0.18, 0.15); m.emissive.setRGB(0.5, 0, 0); continue; }
      m.emissive.setRGB(0, 0, 0);
      if (lam > 0 && R0 && R0.plies[i] && R0.plies[i].R < 1e9) { cmap(lam / R0.plies[i].R, _rgb, 0); m.color.setRGB(0.35 + 0.65 * _rgb[0], 0.35 + 0.65 * _rgb[1], 0.35 + 0.65 * _rgb[2]); } else m.color.setRGB(1, 1, 1);
    }
  }
  function arrow(i, ax, ay, az, bx, by, bz) { segM(_m4, ax, ay, az, bx, by, bz, 1); arrows.setMatrixAt(i, _m4); }
  function placeArrows(lam, lamE) {
    const N = Nv(), Nm = Math.max(1, Math.abs(N[0]), Math.abs(N[1]), Math.abs(N[2])), H = stackH(), y = TOP + H / 2 + 0.03, f = LD ? 0.25 + 0.75 * lam / Math.max(1e-9, lamE) : 0.6;
    const e = R0 ? R0.e : null, k = LD && e ? lam : 0, xe = 1.8 * (1 + (e ? e[0] * k * 22 : 0)) + 0.1, ze = 1.3 * (1 + (e ? e[1] * k * 22 : 0)) + 0.1;
    for (let j = 0; j < 3; j++) {
      const L0 = 1.1 * Math.abs(N[0]) / Nm * f, z = SZ + (j - 1) * 0.8, tx = N[0] >= 0 ? 0 : L0;
      if (L0 < 0.02) { arrows.setMatrixAt(j, _z); arrows.setMatrixAt(3 + j, _z); } else { arrow(j, SX + xe + tx, y, z, SX + xe + L0 - tx, y, z); arrow(3 + j, SX - xe - tx, y, z, SX - xe - L0 + tx, y, z); }
      const L1 = 1.1 * Math.abs(N[1]) / Nm * f, x = SX + (j - 1) * 1.2, ty = N[1] >= 0 ? 0 : L1;
      if (L1 < 0.02) { arrows.setMatrixAt(6 + j, _z); arrows.setMatrixAt(9 + j, _z); } else { arrow(6 + j, x, y, SZ - ze - ty, x, y, SZ - ze - L1 + ty); arrow(9 + j, x, y, SZ + ze + ty, x, y, SZ + ze + L1 - ty); }
    }
    const L2 = 1.4 * Math.abs(N[2]) / Nm * f, sg2 = N[2] >= 0 ? 1 : -1;
    if (L2 < 0.02) for (let j = 12; j < 16; j++) arrows.setMatrixAt(j, _z);
    else { arrow(12, SX + xe, y, SZ + sg2 * L2 / 2, SX + xe, y, SZ - sg2 * L2 / 2); arrow(13, SX - xe, y, SZ - sg2 * L2 / 2, SX - xe, y, SZ + sg2 * L2 / 2); arrow(14, SX - sg2 * L2 / 2, y, SZ - ze, SX + sg2 * L2 / 2, y, SZ - ze); arrow(15, SX + sg2 * L2 / 2, y, SZ + ze, SX - sg2 * L2 / 2, y, SZ + ze); }
    arrows.instanceMatrix.needsUpdate = true;
  }
  /* ---- зохиомжийн дүрэм (CMH-17 / MIL-HDBK-17-3F) ---- */
  const fam = (th) => (th === 0 ? 0 : th === 90 ? 2 : 1);
  function rules() {
    const n = lay.length, cnt = [0, 0, 0]; lay.forEach((t) => cnt[fam(t)]++); let run = 1, mx = 1; for (let i = 1; i < n; i++) { run = lay[i] === lay[i - 1] ? run + 1 : 1; mx = Math.max(mx, run); }
    return [[R0 && R0.sym, "Тэгш хэм (B = 0)"], [R0 && R0.bal, "Тэнцвэр (A16 = A26 = 0)"], [cnt.every((c) => c >= 0.1 * n), "0°, ±45°, 90° бүр ≥ 10 %"], [mx <= 4, "Ижил давхарга дараалан ≤ 4"], [Math.abs(lay[0]) === 45 && Math.abs(lay[n - 1]) === 45, "Гадна давхарга ±45° (цохилт)"]];
  }
  const SUB = "₀₁₂₃₄₅₆₇₈₉", sub = (k) => String(k).split("").map((d) => SUB[+d]).join("");
  function notation() {
    const n = lay.length, half = n % 2 === 0 && lay.every((t, i) => t === lay[n - 1 - i]) ? lay.slice(n / 2).reverse() : null, L0 = half || lay, out = [];
    for (let i = 0; i < L0.length;) { let j = i; while (j < L0.length && L0[j] === L0[i]) j++; out.push(`${L0[i] > 0 && L0[i] !== 90 ? "+" : L0[i] < 0 ? "−" : ""}${Math.abs(L0[i])}${j - i > 1 ? sub(j - i) : ""}`); i = j; }
    return `[${out.join("/")}]${half ? "s" : "T"}`;
  }
  /* ---- тооцоо ---- */
  function recompute() {
    const m = mEff(), N = Nv();
    R0 = clt(m, lay, N, null); RU = clt(m, lay, [1, 0, 0], null); EV = N.some((v) => v) ? prog(m, lay, N) : [];
    if (!LD) { failed.fill(0); setStk(0, 0, 0); layPlies(); placeArrows(1, 1); }
    drawBoard(); setChart();
  }
  function changed(msg) {
    if (LD) { LD = null; failed.fill(0); }
    if (C) { C = null; X.note(msg || "Давхаргын дараалал өөрчлөгдөв — шинэ (хатаагаагүй) ламинат: паспортын бат бэхийг ашиглана"); }
    recompute();
  }
  function edit(k) {
    if (CU) { X.note("Хатаалт явагдаж байна — дуусахыг хүлээнэ үү"); return; }
    if (k === "pop") { if (lay.length <= 1) { X.note("Хамгийн багадаа 1 давхарга"); return; } lay.pop(); }
    else if (k === "sym") { if (lay.length * 2 > NPLY) { X.note(`Тэгш хэмтэй болгоход ${lay.length * 2} давхарга болно — дээд тал нь ${NPLY}`, true); return; } lay = lay.concat(lay.slice().reverse()); }
    else { if (lay.length >= NPLY) { X.note(`Дээд тал нь ${NPLY} давхарга`, true); return; } lay.push(ANG[+k.slice(1)] ?? 0); }
    if (P.pre !== "cust") X.setParam("pre", "cust"); X.step(0); changed(); uiTxt();
  }
  function cyclePly(k) { if (CU || k >= lay.length) return; lay[k] = ANG[(ANG.indexOf(lay[k]) + 1) % 4] ?? 0; if (P.pre !== "cust") X.setParam("pre", "cust"); X.step(0); changed(); uiTxt(); }
  function uiTxt() { const el = uiBox && uiBox.querySelector("[data-lay]"); if (el) el.textContent = `(доороос дээш, ${lay.length}/${NPLY}): ${notation()}`; else ui(); }
  function ui() {
    uiBox = X.ui(`<div style="font:600 13px/1.4 Manrope,system-ui,sans-serif;color:#334155"><b>Давхарга нэмэх</b> <span data-lay style="font-family:ui-monospace,Consolas,monospace">${esc(`(доороос дээш, ${lay.length}/${NPLY}): ${notation()}`)}</span></div>` +
      `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${["0°", "+45°", "−45°", "90°"].map((n, i) => `<button type="button" class="lab-btn" data-act="a${i}"><span>+ ${n}</span></button>`).join("")}` +
      `<button type="button" class="lab-btn" data-act="pop"><span>Сүүлчийнхийг хасах</span></button><button type="button" class="lab-btn" data-act="sym"><span>Тэгш хэмтэй болгох (…)s</span></button></div>`);
  }
  /* ---- самбар ---- */
  function drawBoard() {
    const m = mat(), r = R0, n = lay.length, rl = rules();
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
      txt(c, `${m.n}  ${notation()}`, 24, 30, { f: F(28, 800) }); txt(c, `n = ${n}, h = ${nf(n * m.t, 2)} мм, ρ = ${m.rho} г/см³`, 24, 64, { f: F(20, 600), c: "#475569" });
      const top = 84, hb = Math.min(30, (H - top - 8) / n);
      for (let i = 0; i < n; i++) {
        const y = top + (n - 1 - i) * hb, th = lay[i], f = fam(th); c.fillStyle = failed[i] ? "#ef4444" : ["#334155", th > 0 ? "#047857" : "#c2410c", "#4338ca"][f]; c.fillRect(24, y + 1, 200, hb - 2);
        if (hb >= 18) txt(c, `${i + 1}  ${th > 0 && th !== 90 ? "+" : th < 0 ? "−" : ""}${Math.abs(th)}°${failed[i] ? " ✗" : ""}`, 34, y + hb / 2, { f: F(clamp(hb - 2, 16, 18), 800), c: "#ffffff" });
        if (r && r.plies[i] && LD) { const fi = Math.min(1.5, LD.lam / r.plies[i].R); c.fillStyle = cmapS(fi); c.fillRect(232, y + 3, 90 * Math.min(1, fi), hb - 6); }
      }
      let y = 104; const L = (s, o = {}) => { txt(c, s, 340, y, Object.assign({ f: F(20, 600), c: "#0f172a" }, o)); y += o.dy || 28; };
      if (!r) { L("ABD матриц бөхөлсөн — давхаргын дарааллыг шалга", { c: "#dc2626" }); return; }
      L(`E_x = ${nf(r.Ex / 1e3, 1)} ГПа · E_y = ${nf(r.Ey / 1e3, 1)} ГПа`, { f: F(21, 800) }); L(`G_xy = ${nf(r.Gxy / 1e3, 1)} ГПа · ν_xy = ${nf(r.vxy, 3)}`, { f: F(21, 800) });
      L(`E_x/ρ = ${nf(r.Ex / 1e3 / m.rho, 1)}  (7075-T6: ${nf(ALLOY[1].E / 1e3 / ALLOY[1].rho, 1)}) ГПа·см³/г`, { c: "#475569" });
      for (let i = 0; i < rl.length; i += 2) { const a = rl[i], b = rl[i + 1]; txt(c, `${a[0] ? "✓" : "✗"} ${a[1]}`, 340, y, { f: F(18, 700), c: a[0] ? "#15803d" : "#dc2626" }); if (b) txt(c, `${b[0] ? "✓" : "✗"} ${b[1]}`, 680, y, { f: F(18, 700), c: b[0] ? "#15803d" : "#dc2626" }); y += 26; }
      y += 6;
      const N = Nv(), e1 = EV[0], eL = EV[EV.length - 1];
      if (!e1) L("Ачаалал N = 0 — N_x, N_y, N_xy-г оруулна уу", { c: "#64748b" });
      else {
        L(`FPF (Цай–Ву) λ = ${nf(e1.lam, 2)}: N = (${nf(e1.lam * N[0], 0)}; ${nf(e1.lam * N[1], 0)}; ${nf(e1.lam * N[2], 0)}) Н/мм`, { f: F(19, 800), dy: 26 });
        L(`  #${e1.k + 1} (${lay[e1.k]}°) — ${FMODE[e1.mode]}`, { f: F(18, 600), c: "#475569", dy: 26 }); L(`LPF λ = ${nf(eL.lam, 2)} — ${eL.fib ? FMODE[eL.mode] : "бүх давхаргын матриц"}`, { f: F(18, 700), c: "#475569", dy: 30 });
      }
      if (C) { const cc = C.kd > 0.9 ? "#15803d" : "#b45309"; L(`Хатаалт: α = ${nf(C.a, 3)}, T_g = ${nf(C.Tg, 0)} °C`, { c: cc, f: F(19, 700), dy: 26 }); L(`хоосон зай ${nf(C.vd, 2)} %, матрицын коэф. ${nf(C.kd, 2)}`, { c: cc, f: F(19, 700) }); }
      else L("Хатаагаагүй — паспортын бат бэх", { c: "#64748b", f: F(19, 700) });
    });
  }
  /* ---- автоклавын дэлгэц ---- */
  function drawCtl(c, W, H) {
    const Cc = CU ? CU.C : C, i = Cc ? (CU ? CU.i : Cc.tr.length - 1) : -1;
    txt(c, `АВТОКЛАВ · ${CU ? (doorA > 0.02 ? "хаалга хаагдаж байна" : "ХАТААЛТ") : Cc ? "дууссан" : "бэлэн"}`, 16, 24, { f: F(24, 800), c: "#e2e8f0" });
    if (!Cc) { txt(c, `Программ: 20 → ${+P.Td} °C, ${+P.rate} °C/мин, ${+P.hold} мин${P.dw ? ", завсрын 120 °C × 60 мин" : ""}`, 16, 64, { f: F(19, 600), c: "#93c5fd" }); txt(c, `p = ${+P.pa} бар, ${P.vac ? "вакуумтай" : "вакуумгүй"}, зузаан ${+P.hp} мм`, 16, 96, { f: F(19, 600), c: "#93c5fd" }); return; }
    const q = Cc.tr[i]; txt(c, `t ${Math.round(q[0])}/${Math.round(Cc.tEnd)} мин  T агаар ${Math.round(q[1])}  T эд анги ${Math.round(q[2])} °C  p ${q[6].toFixed(1)} бар  α ${q[3].toFixed(2)}`, 16, 60, { f: F(19, 700), c: "#fde68a" });
    const x0 = 56, y0 = 84, pw = W - x0 - 16, ph = H - y0 - 30, Tm = Math.max(220, Cc.Tmax + 10), sx = (t) => x0 + t / Cc.tEnd * pw, sy = (v) => y0 + ph - v / Tm * ph;
    c.strokeStyle = "#334155"; c.lineWidth = 1; c.strokeRect(x0, y0, pw, ph); for (let v = 50; v < Tm; v += 50) { c.beginPath(); c.moveTo(x0, sy(v)); c.lineTo(x0 + pw, sy(v)); c.stroke(); txt(c, String(v), x0 - 6, sy(v), { f: F(16, 600), c: "#94a3b8", a: "right" }); }
    const line = (j, col, k) => { c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); for (let n = 0; n <= i; n++) { const r = Cc.tr[n], X1 = sx(r[0]), Y1 = sy(j === 3 ? r[3] * k : r[j]); n ? c.lineTo(X1, Y1) : c.moveTo(X1, Y1); } c.stroke(); };
    line(1, "#f59e0b", 1); line(2, "#ef4444", 1); line(3, "#22c55e", 200);
    txt(c, "T агаар", x0 + 8, y0 + 14, { f: F(16, 700), c: "#f59e0b" }); txt(c, "T эд анги", x0 + 100, y0 + 14, { f: F(16, 700), c: "#ef4444" }); txt(c, "α × 200", x0 + 214, y0 + 14, { f: F(16, 700), c: "#22c55e" });
  }
  /* ---- график ---- */
  function exPhi() { // E_x(φ), G_xy(φ): ламинатыг φ-ээр эргүүлсэн A-аас
    const m = mEff(), Q = Qm(m), h = lay.length * m.t, a = [], g = [];
    for (let ph = 0; ph <= 180; ph += 5) { const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (const th of lay) { const q = Qbar(Q, th - ph); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) A[i][j] += q[i][j] * m.t; } const ai = invN(A); if (!ai) continue; a.push([ph, 1 / (h * ai[0][0]) / 1e3]); g.push([ph, 1 / (h * ai[2][2]) / 1e3]); }
    return [a, g];
  }
  function setChart() {
    const cv = P.cv || "ex", m = mat();
    if (cv === "ply") {
      chart(X, { x: "Давхарга (доороос)", y: "Цай–Вугийн индекс 1/R (λ = 1)", series: [{ n: "1/R", c: "#2563eb" }], lines: [{ y: 1, n: "эвдрэл", c: "#dc2626" }] });
      X.bars(R0 ? R0.plies.map((p, i) => [`${i + 1}:${p.th}`, +Math.min(5, p.R > 0 ? 1 / p.R : 0).toFixed(3), failed[i] ? "#dc2626" : ["#334155", p.th > 0 ? "#047857" : "#c2410c", "#4338ca"][fam(p.th)]]) : []); return;
    }
    if (cv === "sp" || cv === "se") {
      const sF = RU && RU.Rmin < 1e9 ? RU.Rmin / RU.h : 0, st = cv === "sp";
      chart(X, { x: st ? "Хувийн бат бэх σ/ρ (ламинат — FPF, хайлш — σ_0.2)" : "Хувийн хөшүүн E/ρ", y: st ? "МПа·см³/г" : "ГПа·см³/г", series: [{ n: "", c: "#2563eb" }] });
      X.bars([[`${m.n} ${notation()}`.slice(0, 18), +((st ? sF : (RU ? RU.Ex / 1e3 : 0)) / m.rho).toFixed(1), "#111827"]].concat(ALLOY.map((a, i) => [a.n, +((st ? a.sy : a.E / 1e3) / a.rho).toFixed(1), i ? "#0ea5e9" : "#94a3b8"]))); return;
    }
    X.bars(null);
    if (cv === "cure") {
      chart(X, { x: "t, мин", y: "T, °C · α × 100", series: [{ n: "T агаар", c: "#f59e0b" }, { n: "T эд анги", c: "#dc2626" }, { n: "α × 100", c: "#16a34a" }, { n: "T_g", c: "#7c3aed" }], lines: [{ y: 50, n: "гель α = 0.5", c: "#64748b" }] });
      if (C && !CU) { X.plotSet(0, C.tr.map((q) => [q[0], q[1]])); X.plotSet(1, C.tr.map((q) => [q[0], q[2]])); X.plotSet(2, C.tr.map((q) => [q[0], q[3] * 100])); X.plotSet(3, C.tr.map((q) => [q[0], q[5]])); }
      return;
    }
    chart(X, { x: "Ачааллын чиглэл φ, °", y: "ГПа", series: [{ n: "E_x(φ)", c: "#2563eb" }, { n: "G_xy(φ)", c: "#16a34a" }], lines: [{ y: ALLOY[1].E / 1e3, n: "7075-T6: E", c: "#64748b" }, { y: ALLOY[1].G / 1e3, n: "G", c: "#94a3b8" }], xr: [0, 180] });
    const [a, g] = exPhi(); X.plotSet(0, a); X.plotSet(1, g);
  }
  /* ---- үйлдэл ---- */
  const cureOpt = () => ({ rate: clamp(+P.rate || 2.5, 0.5, 6), Td: clamp(+P.Td || 177, 100, 220), hold: clamp(+P.hold || 120, 10, 400), p: clamp(+P.pa || 0, 0, 12), vac: !!P.vac, h: clamp(+P.hp || 4, 1, 50), dw: !!P.dw });
  function startCure() {
    if (CU) { X.note("Хатаалт явагдаж байна"); return; } if (LD) { LD = null; failed.fill(0); }
    const Cn = cureRun(cureOpt(), rng(seed)); CU = { C: Cn, t: 0, i: 0, sp: Cn.tEnd / 14, last: -1 }; X.setParam("cv", "cure"); setChart(); scr.set(drawCtl); X.step(2);
    X.note(`Хатаалт: ${Math.round(Cn.tEnd)} мин-ийн мөчлөгийг 14 с-д хурдасгаж үзүүлнэ`);
  }
  function endCure() {
    C = CU.C; CU = null; recompute(); setChart(); X.step(3);
    const o = C.o, warn = [];
    if (C.a < 0.9) warn.push(`хатаалт дутуу (α = ${nf(C.a, 2)} < 0.9) — температур/хугацааг нэмнэ`);
    if (C.over > 15) warn.push(`экзотермийн хэтрэлт +${nf(C.over, 0)} °C (зузаан ${o.h} мм) — завсрын зогсолт эсвэл удаан халаалт хэрэглэнэ`);
    if (C.vd > 1) warn.push(`хоосон зай ${nf(C.vd, 1)} % > 1 % (ILSS ≈ −${nf(7 * C.vd, 0)} %) — даралт/вакуумыг шалга`);
    X.result(`<b>Автоклавын хатаалт дууслаа (${Math.round(C.tEnd)} мин):</b> α = <b>${nf(C.a, 3)}</b>, T<sub>g</sub> (хуурай) = ${nf(C.Tg, 0)} °C → чийгтэй ≈ ${nf(C.Tg - 35, 0)} °C, ашиглалтын дээд температур MOT ≤ T<sub>g,wet</sub> − 28 °C ≈ ${nf(C.Tg - 63, 0)} °C; ` +
      `эд ангийн T<sub>max</sub> = ${nf(C.Tmax, 0)} °C (${sg(C.over, 0)} °C), гель ${C.tGel == null ? "үүсээгүй" : `t = ${Math.round(C.tGel)} мин`}, μ<sub>min</sub> ≈ ${nf(C.muMin, 2)} Па·с (t = ${Math.round(C.tMu)} мин — даралт энэ үед бүрэн байх ёстой); хоосон зай <b>${nf(C.vd, 2)} %</b>. ` +
      `Матрицын бат бэхийн (Y<sub>t</sub>, Y<sub>c</sub>, S) коэффициент = ${nf(C.ka, 2)}·${nf(C.kv, 2)}·${nf(C.ko, 2)} = <b>${nf(C.kd, 2)}</b>.${warn.length ? ` <b>Анхаар:</b> ${warn.join("; ")}.` : " Хатаалт шаардлага хангана."}`);
    if (warn.length) X.note(warn[0], true);
  }
  function startLoad() {
    if (CU) { X.note("Хатаалт явагдаж байна"); return; } if (!R0) { X.note("ABD матриц бөхөлсөн", true); return; }
    if (!EV.length) { X.note("Ачаалал тэг байна — N_x, N_y эсвэл N_xy-г оруулна уу", true); return; }
    failed.fill(0); LD = { t: 0, dur: 4.5, lam: 0, lamE: EV[EV.length - 1].lam * 1.04, next: 0 }; if (!["ply", "ex"].includes(P.cv)) X.setParam("cv", "ply"); setChart();
  }
  function endLoad() {
    const N = Nv(), e1 = EV[0], eL = EV[EV.length - 1], m = mEff(), h = lay.length * m.t, ex1 = R0.e[0] * e1.lam;
    X.step(4);
    X.result(`<b>Ачааллын туршилт ${notation()} ${m.n}:</b> <b>FPF</b> λ = ${nf(e1.lam, 2)} — давхарга #${e1.k + 1} (${lay[e1.k]}°), ${FMODE[e1.mode]}; дундаж σ<sub>x</sub> = ${nf(e1.lam * N[0] / h, 0)} МПа, ε<sub>x</sub> = ${nf(ex1 * 1e6, 0)} µε. ` +
      `<b>LPF</b> λ = ${nf(eL.lam, 2)} (${eL.fib ? FMODE[eL.mode] : "бүх давхаргын матриц эвдэрсэн"}), LPF/FPF = ${nf(eL.lam / e1.lam, 2)} — ${EV.length - 1} давхаргын матриц эвдрэлийн дараа ачаалал даасаар байв. ` +
      `Зохиомжид FPF-ийг ашиглалтын хязгаар, CAI/BVID-ээр ε<sub>зөвшөөрөх</sub> ≈ 3000–4000 µε-ээр хязгаарлана${Math.abs(ex1) * 1e6 > 4000 ? " — энэ ламинатын FPF-ийн суналт түүнээс их" : ""}.${C ? "" : " (Паспортын бат бэх — хатаалт хийгээгүй.)"}`);
    pushRow();
  }
  function pushRow() {
    const m = mEff(), r = R0; if (!r) return; const e1 = EV[0], eL = EV[EV.length - 1], h = lay.length * m.t, N = Nv();
    X.row([m.n, notation(), lay.length, +h.toFixed(2), +(r.Ex / 1e3).toFixed(1), +(r.Ey / 1e3).toFixed(1), +(r.Gxy / 1e3).toFixed(1), +r.vxy.toFixed(3), e1 ? Math.round(e1.lam * N[0]) : "—", e1 ? Math.round(e1.lam * N[0] / h) : "—", eL ? +eL.lam.toFixed(2) : "—", C ? +C.a.toFixed(3) : "—", C ? +C.vd.toFixed(2) : "—"]);
  }
  const I = {
    title: "Нисэх онгоцны материал: нүүрстөрөгч ламинатын зохиомж (CLT, Цай–Ву) ба автоклавын хатаалт",
    goal: "Давхаргын дарааллыг зохиож <b>сонгодог ламинатын онол</b>оор (CLT) ABD матриц, эквивалент модуль E<sub>x</sub>, E<sub>y</sub>, G<sub>xy</sub>, ν<sub>xy</sub>-г тооцох; тэгш хэм, тэнцвэр ба CMH-17-ийн зохиомжийн дүрмийг шалгах; <b>Цай–Вугийн шалгуур</b>аар анхны (FPF) ба давхаргын хасалтаар сүүлчийн (LPF) эвдрэлийг тодорхойлох; <b>автоклавын хатаалтын горим</b>ын (халаалтын хурд, температур, хугацаа, даралт, вакуум) хатаалтын зэрэг, T<sub>g</sub>, экзотерм, хоосон зай ба матрицын бат бэхэд үзүүлэх нөлөөг судлах; хувийн бат бэх ба хөшүүнийг 2024-T3, 7075-T6 хайлштай харьцуулах.",
    kit: ["Нэг чиглэлт препрег (T300/5208, AS4/3501-6, IM7/8552, E-glass/LY556), давхарлах багаж хавтан", "Вакуум уут, breather, peel ply, салгагч хальс, вакуум насос (−0.9 бар)", "Автоклав (7 бар хүртэл, 200 °C хүртэл), термопар, хянагч", "Туршилтын ачаалал N_x, N_y, N_xy (Н/мм)", "Харьцуулах хайлш: 2024-T3, 7075-T6"],
    theory: "<p><b>CLT:</b> давхаргын хөшүүн Q (E<sub>1</sub>, E<sub>2</sub>, G<sub>12</sub>, ν<sub>12</sub>) → эргүүлсэн <b>Q̄(θ)</b>; <b>A = Σ Q̄<sub>k</sub>(z<sub>k</sub> − z<sub>k−1</sub>)</b>, B = ½ Σ Q̄<sub>k</sub>(z<sub>k</sub>² − z<sub>k−1</sub>²), D = ⅓ Σ Q̄<sub>k</sub>(z<sub>k</sub>³ − z<sub>k−1</sub>³); {N; M} = [A B; B D]{ε⁰; κ}. Эквивалент модуль E<sub>x</sub> = 1/(h·a<sub>11</sub>), G<sub>xy</sub> = 1/(h·a<sub>66</sub>) (a = [ABD]⁻¹). <b>Тэгш хэмтэй</b> → B = 0 (хатаалтын дараа муруйхгүй), <b>тэнцвэртэй</b> (+θ, −θ тэнцүү) → A<sub>16</sub> = A<sub>26</sub> = 0. CMH-17-ийн дүрэм: 0/±45/90 бүр ≥ 10 %, ижил давхарга дараалан ≤ 4, гадна давхарга ±45°.</p>" +
      "<p><b>Цай–Ву:</b> F<sub>1</sub>σ<sub>1</sub> + F<sub>2</sub>σ<sub>2</sub> + F<sub>11</sub>σ<sub>1</sub>² + F<sub>22</sub>σ<sub>2</sub>² + F<sub>66</sub>τ<sub>12</sub>² + 2F<sub>12</sub>σ<sub>1</sub>σ<sub>2</sub> = 1, F<sub>1</sub> = 1/X<sub>t</sub> − 1/X<sub>c</sub>, F<sub>11</sub> = 1/(X<sub>t</sub>X<sub>c</sub>), F<sub>66</sub> = 1/S², F<sub>12</sub> = −½√(F<sub>11</sub>F<sub>22</sub>); ачааллыг λ дахин өсгөхөд эвдрэх λ-г квадрат тэгшитгэлээс олно. <b>FPF</b> — анхны давхарга; дараа нь матриц нь эвдэрсэн давхаргын E<sub>2</sub>, G<sub>12</sub>-ийг 0.01 болгож (ply discount) утас эвдрэх хүртэл → <b>LPF</b>.</p>" +
      "<p><b>Хатаалт:</b> Lee–Loos–Springer кинетик (3501-6): dα/dt = (K<sub>1</sub> + K<sub>2</sub>α)(1 − α)(0.47 − α) (α ≤ 0.3), K<sub>3</sub>(1 − α) (α > 0.3), K<sub>i</sub> = A<sub>i</sub>e<sup>−ΔE<sub>i</sub>/RT</sup>; DiBenedetto T<sub>g</sub>(α), T<sub>g</sub> → T үед диффузиар удаашрана; зуурамтгай чанар μ = μ<sub>∞</sub>e<sup>U/RT + κα</sup>, гель α ≈ 0.5. Зузаан хэсэгт дулааны хугацааны тогтмол τ ≈ h²/(π²a) тул урвалын дулаан (ΔH ≈ 474 Ж/г) хуримтлагдаж <b>экзотерм</b> үүснэ. Хоосон зай даралт, вакуумаас хамаарна (сургалтын эмпирик загвар); 1 % хоосон зай ILSS-ийг ≈ 7 % бууруулна. Бусад материалд мөн 3501-6-ийн кинетикийг ашиглав (сургалтын хялбарчлал).</p>",
    safety: "Препрегийг −18 °C-д хадгалж, гэсгээхдээ битүү уутанд нь (чийг конденсацлахгүй) өрөөний температурт хүргэнэ, out-life-ийг бүртгэнэ; эпокси арьс мэдрэгшүүлдэг тул нитрил бээлий, ханцуй өмсөнө; нүүрстөрөгчийн тоосонд (зүсэх, өнгөлөх) соруулагч ба P3 амны хаалт — тоос цахилгаан дамжуулж богино холболт үүсгэнэ; автоклав бол даралтат сав — хаалганы интерлок, хамгаалалтын хавхлагыг шалгаж, 150 °C-аас дээш азотын орчинд (галын эрсдэл) ажиллуулна; вакуум уутын алдагдлыг (< 5 мбар / 5 мин) хатаалтын өмнө шалгана; халуун хэрэгслийг хамгаалалтын бээлийтэй барина.",
    steps: ["Давхаргын дараалал зохиож, тэгш хэм, тэнцвэр, CMH-17-ийн дүрмийг шалгана", "ABD, E_x, E_y, G_xy-г олж, E_x(φ)-ийг 7075-T6-тай харьцуулна", "Автоклавын горимыг сонгож хатаалтыг ажиллуулна", "Хатаалтын зэрэг α, T_g, экзотерм, хоосон зайг үнэлнэ", "Ачааллын туршилтаар FPF (Цай–Ву) ба LPF-ийг тодорхойлно", "Хувийн бат бэх, хөшүүнийг 2024-T3, 7075-T6-тай харьцуулж хүснэгтэд бичнэ"],
    params: [
      { k: "mat", n: "Препрег", opts: Object.keys(CMAT).map((k) => [k, CMAT[k].n]), v: "t300" },
      { k: "pre", n: "Давхаргын дараалал", opts: [["qi", "[0/±45/90]s — квази-изотроп"], ["cp", "[0/90]2s — хөндлөн"], ["ud", "[0]8 — нэг чиглэлт"], ["pm", "[±45]2s — зүсэлтийн"], ["skin", "Далавчны бүрээс 50/40/10 (20)"], ["uns", "[0₄/90₄]T — тэгш хэмгүй"], ["off", "[30]8 — тэнцвэргүй"], ["cust", "Өөрийн зохиосон"]], v: "qi" },
      { k: "expl", n: "Давхаргуудыг задалж харуулах", bool: true, v: true },
      { k: "Nx", n: "N_x", u: "Н/мм", min: -2000, max: 2000, step: 10, v: 200 },
      { k: "Ny", n: "N_y", u: "Н/мм", min: -2000, max: 2000, step: 10, v: 0 },
      { k: "Nxy", n: "N_xy", u: "Н/мм", min: -1000, max: 1000, step: 10, v: 0 },
      { k: "rate", n: "Халаалтын хурд", u: "°C/мин", min: 0.5, max: 5, step: 0.1, v: 2.5 },
      { k: "Td", n: "Хатаалтын температур", u: "°C", min: 120, max: 200, step: 1, v: 177 },
      { k: "hold", n: "Барих хугацаа", u: "мин", min: 30, max: 240, step: 5, v: 120 },
      { k: "pa", n: "Автоклавын даралт", u: "бар", min: 0, max: 8, step: 0.1, v: 7 },
      { k: "vac", n: "Вакуум уут (−0.9 бар)", bool: true, v: true },
      { k: "hp", n: "Эд ангийн зузаан (экзотерм)", u: "мм", min: 2, max: 40, step: 1, v: 4 },
      { k: "dw", n: "Завсрын зогсолт 120 °C × 60 мин", bool: true, v: false },
      { k: "cv", n: "График", opts: [["ex", "E_x(φ), G_xy(φ) — чиглэлийн хөшүүн"], ["ply", "Давхаргын Цай–Ву индекс"], ["cure", "Хатаалтын мөчлөг T, α, T_g"], ["sp", "Хувийн бат бэх σ/ρ"], ["se", "Хувийн хөшүүн E/ρ"]], v: "ex" },
    ],
    actions: [{ k: "load", n: "Ачааллын туршилт (FPF → LPF)", pri: true, icon: "bolt" }, { k: "cure", n: "Автоклавын хатаалт", icon: "fire" }, { k: "rec", n: "Хүснэгтэд бичих", icon: "rec" }],
    chart: { x: "φ, °", y: "ГПа", series: [{ n: "E_x(φ)", c: "#2563eb" }, { n: "G_xy(φ)", c: "#16a34a" }] },
    cols: ["Препрег", "Давхаргын дараалал", "n", "h, мм", "E_x, ГПа", "E_y, ГПа", "G_xy, ГПа", "ν_xy", "FPF N_x, Н/мм", "FPF σ_x, МПа", "LPF λ", "α", "Хоосон зай, %"],
    view: { pos: [0.3, 7.0, 15.0], target: [-0.3, 1.9, -0.6] },
    reset() { seed = newSeed(); RN = rng(seed); uiBox = null; lay = (LPRE[P.pre] || LPRE.qi).slice(); C = null; CU = null; LD = null; failed.fill(0); doorA = 1; X.result(null); X.plotClear(); recompute(); ui(); scr.set(drawCtl); pg.set(0); heatM.emissiveIntensity = 0; },
    onParam(k) {
      if (k === "cv") { setChart(); if (P.cv === "ex") X.step(1); if (P.cv === "sp" || P.cv === "se") X.step(5); return; }
      if (k === "expl") { layPlies(); if (!LD) placeArrows(1, 1); return; }
      if (["rate", "Td", "hold", "pa", "vac", "hp", "dw"].includes(k)) { if (!CU) scr.set(drawCtl); return; }
      if (k === "pre") { if (P.pre === "cust") return; if (CU) { X.note("Хатаалт явагдаж байна"); return; } lay = (LPRE[P.pre] || LPRE.qi).slice(); X.step(0); changed(); uiTxt(); return; }
      if (k === "mat") { if (CU) return; changed("Препрег солигдов — хатаалтын үр дүнг цэвэрлэв"); return; }
      if (LD) { LD = null; failed.fill(0); } recompute();
    },
    onAction(k) {
      if (/^a[0-3]$/.test(k) || k === "pop" || k === "sym") edit(k);
      else if (k === "load") startLoad();
      else if (k === "cure") startCure();
      else if (k === "rec") { pushRow(); X.step(5); }
    },
    tick(dt) {
      const want = CU ? 0 : 1; if (doorA !== want) { doorA = want ? Math.min(1, doorA + dt * 0.9) : Math.max(0, doorA - dt * 0.9); doorG.rotation.y = -doorA * 1.65; }
      if (CU && doorA <= 0.001) {
        const Cc = CU.C, n = Cc.tr.length; CU.t += dt * CU.sp; CU.i = Math.min(n - 1, Math.floor(CU.t));
        const q = Cc.tr[CU.i]; heatM.emissiveIntensity = clamp((q[1] - 20) / 160, 0, 1) * 1.8; pg.set(q[6]);
        if (gd(dt)) { scr.set(drawCtl); if ((P.cv || "ex") === "cure") for (let j = CU.last + 1; j <= CU.i; j++) { const r = Cc.tr[j]; X.plot(0, r[0], r[1]); X.plot(1, r[0], r[2]); X.plot(2, r[0], r[3] * 100); X.plot(3, r[0], r[5]); } CU.last = CU.i; }
        if (CU.i >= n - 1) { endCure(); scr.set(drawCtl); heatM.emissiveIntensity = 0; pg.set(0); }
      }
      if (LD) {
        LD.t += dt; LD.lam = LD.lamE * Math.min(1, LD.t / LD.dur);
        while (LD.next < EV.length && LD.lam >= EV[LD.next].lam) { const ev = EV[LD.next++]; failed[ev.k] = 1; X.note(`${LD.next === 1 ? "FPF" : ev.fib ? "LPF" : "Эвдрэл"}: давхарга #${ev.k + 1} (${lay[ev.k]}°) — ${FMODE[ev.mode]} (λ = ${nf(ev.lam, 2)})`, ev.fib); drawBoard(); }
        const e = R0.e; setStk(e[0] * LD.lam, e[1] * LD.lam, e[2] * LD.lam); colorPlies(LD.lam); placeArrows(LD.lam, LD.lamE);
        if (LD.t >= LD.dur) { LD.t = LD.dur; endLoad(); LD.done = true; drawBoard(); LD = null; setStk(0, 0, 0); placeArrows(1, 1); setChart(); }
      }
    },
    read() {
      const m = mEff(), r = R0, out = [["Препрег", m.n], ["Дараалал", `${notation()} (${lay.length} давхарга)`], ["Зузаан h", nf(lay.length * m.t, 2), "мм"]];
      if (r) out.push(["E_x / E_y", `${nf(r.Ex / 1e3, 1)} / ${nf(r.Ey / 1e3, 1)}`, "ГПа"], ["G_xy / ν_xy", `${nf(r.Gxy / 1e3, 1)} ГПа / ${nf(r.vxy, 3)}`], ["A11 / A66", `${nf(r.A[0][0] / 1e3, 1)} / ${nf(r.A[2][2] / 1e3, 1)}`, "кН/мм"], ["max |B|", nf(Math.max(...r.B.flat().map(Math.abs)), 1), "Н"], ["Тэгш хэм / тэнцвэр", `${r.sym ? "тийм" : "үгүй"} / ${r.bal ? "тийм" : "үгүй"}`]);
      if (EV.length) out.push(["FPF / LPF λ", `${nf(EV[0].lam, 2)} / ${nf(EV[EV.length - 1].lam, 2)}`]);
      if (LD) out.push(["Ачааллын коэф. λ", nf(LD.lam, 2)]);
      const Cc = CU ? CU.C : C; if (Cc) { const q = Cc.tr[CU ? CU.i : Cc.tr.length - 1]; out.push(["Автоклав T / p", `${nf(q[1], 0)} °C / ${nf(q[6], 1)} бар`], ["Эд анги T / α", `${nf(q[2], 0)} °C / ${nf(q[3], 3)}`]); }
      return out;
    },
    busy: () => !!CU || !!LD,
    snap: () => ({ seed, lay: lay.slice(), cure: C ? C.o : CU ? CU.C.o : null }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; RN = rng(seed);
      if (Array.isArray(s.lay)) { const L1 = s.lay.slice(0, NPLY).map((v) => +v).filter((v) => ANG.includes(v) || v === 30); if (L1.length) lay = L1; }
      CU = null; LD = null; failed.fill(0); doorA = 1; doorG.rotation.y = -1.65;
      const o = s.cure && typeof s.cure === "object" ? s.cure : null;
      C = o ? cureRun({ rate: clamp(+o.rate || 2.5, 0.5, 6), Td: clamp(+o.Td || 177, 100, 220), hold: clamp(+o.hold || 120, 10, 400), p: clamp(+o.p || 0, 0, 12), vac: !!o.vac, h: clamp(+o.h || 4, 1, 50), dw: !!o.dw }, rng(seed)) : null;
      recompute(); ui(); scr.set(drawCtl);
    },
    dispose() { for (const t of texC.values()) t.dispose(); texC.clear(); plyG.dispose(); X.ui(""); },
  };
  doorG.rotation.y = -1.65; setStk(0, 0, 0);
  return I;
};

/* ======================= amm — AMM ажлын карт: үндсэн дугуй солих, тросны таталт ======================= */
// [түлхүүр, бүтэн нэр, богино нэр (самбарт), өнгө]
const TOOLS = [["none", "— багажгүй —", "", ""], ["ir", "Хэт улаан туяаны термометр", "IR термометр", "#facc15"], ["vcore", "Хавхлагын гол авагч (даралт бууруулах)", "Хавхлагын гол", "#b45309"],
  ["jack", "Тэнхлэгийн домкрат", "", "#f59e0b"], ["hex", "Зургаан талт түлхүүр (hubcap)", "Hex түлхүүр", "#111827"], ["pliers", "Шплинт/утасны хавчуур", "Хавчуур", "#dc2626"],
  ["socket", "Тэнхлэгийн самрын толгой + бариул", "Самрын толгой", "#94a3b8"], ["dolly", "Дугуйн тэрэг", "", "#1d4ed8"], ["grease", "Тосны шприц (MIL-PRF-81322)", "Тосны шприц", "#16a34a"],
  ["tw", "Момент түлхүүр + шугаман өргөтгөл", "Момент түлхүүр", "#2563eb"], ["cpnew", "Шинэ шплинт (MS24665)", "Шплинт шинэ", "#22c55e"], ["cpold", "Хуучин (авсан) шплинт", "Шплинт хуучин", "#78716c"],
  ["w20", "Түгжих утас 0.020 in (0.51 мм)", "Утас .020", "#e2e8f0"], ["w32", "Түгжих утас 0.032 in (0.81 мм)", "Утас .032", "#94a3b8"], ["w41", "Түгжих утас 0.041 in (1.04 мм)", "Утас .041", "#475569"],
  ["n2", "Азотын тэрэг + даралт хэмжигч", "", "#334155"], ["air", "Цехийн шахсан агаар", "Цехийн агаар", "#0ea5e9"], ["tens", "Тросны тензиометр (T5 маяг)", "Тензиометр", "#f97316"]];
const TN = Object.fromEntries(TOOLS.map((t) => [t[0], t[1]]));
// ажлын картын алхмууд: k, нэр, багаж, alt — гүйцэтгэгдэх ч согог үлдээх буруу сонголт [мессеж, ноцтой эсэх]
const WST = [
  { k: "prep", n: "Бэлтгэл: газрын түгжээний зүү, бусад дугуйнд чок, паркингийн тоормос суллах" },
  { k: "temp", n: "Тоормосны температур (≤ 150 °C) ба дугуйн гадаргууг шалгах", tool: "ir" },
  { k: "defl", n: "Гэмтэлтэй дугуйн даралтыг бүрэн бууруулах", tool: "vcore" },
  { k: "jack", n: "Тэнхлэгийн домкратаар өргөх: дугуй газраас 10–40 мм", tool: "jack" },
  { k: "cap", n: "Hubcap-ыг авах", tool: "hex" },
  { k: "lock", n: "Шплинт ба түгжих боолтыг авах", tool: "pliers" },
  { k: "nut", n: "Тэнхлэгийн самрыг авах, утсыг хамгаалах", tool: "socket" },
  { k: "rem", n: "Дугуйг тэнхлэгээс салгах (тэрэгтэй)", tool: "dolly" },
  { k: "axle", n: "Тэнхлэг, холхивчийг шалгаж цэвэрлэх, тослох", tool: "grease" },
  { k: "inst", n: "Шинэ дугуйг суулгах (тоормосны роторын шүдэнд тааруулах)", tool: "dolly" },
  { k: "seat", n: "Самар: 1-р шат — дугуйг эргүүлэнгээ 400 Н·м, дараа нь 0 хүртэл сулруулах", tool: "tw" },
  { k: "fin", n: "Самар: 2-р шат — 150–170 Н·м, түгжих нүхэнд зөвхөн чангалж тааруулах", tool: "tw" },
  { k: "pin", n: "Түгжих боолт + ШИНЭ шплинт", tool: "cpnew", alt: { cpold: ["Хуучин шплинтийг дахин ашиглав — нэг удаагийн эд анги (MS24665)", true] } },
  { k: "capI", n: "Hubcap суулгаж боолтыг түгжих утсаар бэхлэх (NASM33540)", tool: "w32", alt: { w20: ["Түгжих утасны диаметр буруу (0.020 in) — AMM: 0.032 in", false], w41: ["Түгжих утасны диаметр буруу (0.041 in) — AMM: 0.032 in", false] } },
  { k: "infl", n: "Азотоор хийлэх — ачаалалгүй (домкрат дээр) даралт", tool: "n2", alt: { air: ["Агаараар хийлэв — зөвхөн азот (O₂ ≤ 5 %): халуун тоормосны дэргэд гал/дэлбэрэлтийн аюул", true] } },
  { k: "lower", n: "Домкратыг буулгаж авах, ачаалалтай даралтыг шалгах (+4 %)", tool: "jack" },
  { k: "fod", n: "Багажийн хяналт (FOD): самбарын бүх үүр дүүрэн" },
  { k: "rii", n: "Давхар шалгалт (RII) — бие даасан байцаагч" },
  { k: "crs", n: "CRS — гэрчилгээ олгож техник бүртгэлд тэмдэглэх" },
];
const WI = Object.fromEntries(WST.map((w, i) => [w.k, i]));
const PU = 14.3, TREQ = (t) => 450 + 4.0 * (t - 21), TTOL = 25; // ачаалалгүй даралт, бар; тросны таталт, Н (сургалтын утга)
MD.amm = (X) => {
  const P = X.p, GX = -1.0, RT = 2.2, WZ = 0.95, BX = 5.9, BZ = -3.0;
  let seed = newSeed(), sc = null, yA = RT;
  const A = { i: 0, err: [], Tb: 100, hot: false, defl: false, Pt: PU * 1.04, fodFound: false, anim: null, rii: false, crs: false, tset: [0, 0] };
  const B = { meas: [], ok: false, clip: false, show: 0 };
  function scen() { const r = rng(seed); return { L: (40 + Math.floor(r() * 21)) / 100, E: (6 + Math.floor(r() * 10)) / 100, Tb: 90 + Math.round(r() * 170), dmg: r() < 0.4, bear: r() < 0.5, fodT: ["pliers", "hex", "socket", "tw"][Math.floor(r() * 4)], fodL: Math.floor(r() * 3), T0: (r() < 0.5 ? -1 : 1) * (0.12 + 0.18 * r()), rd: r.g() }; }
  /* ---- 3D: тулгуур, тэнхлэг, тоормос, дугуйнууд ---- */
  const steel = X.mat("#94a3b8", { m: 0.8, r: 0.3 }), dark = X.mat("#334155", { m: 0.5, r: 0.45 }), rub = X.mat("#111827", { r: 0.85 }), rimM = X.mat("#cbd5e1", { m: 0.75, r: 0.28 });
  X.add(new T.Mesh(mergeG([[cylG(0.4, 4.0, 22), M4(GX, 6.6, 0)], [cylG(0.3, 2.6, 20), M4(GX, 3.6, 0)], boxG(0.1, 1.0, 0.12, GX + 0.38, 4.3, 0, 0, 0, 0.5), boxG(0.1, 1.0, 0.12, GX + 0.38, 3.45, 0, 0, 0, -0.5)]), steel));
  const axG = new T.Group(); X.add(axG, GX, RT, 0);
  axG.add(new T.Mesh(mergeG([[cylG(0.24, 3.5, 18, "z"), null], [cylG(0.2, 0.3, 14), M4(0, -0.34, 0)], [cylG(0.32, 0.45, 16, "z"), null]]), steel));
  const brake = new T.Mesh(mergeG([[cylG(0.8, 0.55, 28, "z"), M4(0, 0, WZ - 0.2)], [cylG(0.88, 0.14, 28, "z"), M4(0, 0, WZ - 0.52)], [cylG(0.8, 0.55, 28, "z"), M4(0, 0, -WZ + 0.2)]]), dark); axG.add(brake);
  X.tag(brake, "Карбон тоормосны багц (ротор/статор), бүлүүрийн их бие — ротор нь дугуйн шүдэнд (key) орно");
  const nutG = new T.Group(); nutG.position.z = WZ + 0.68; axG.add(nutG);
  const nut = new T.Mesh(cylG(0.33, 0.22, 6, "z"), X.mat("#64748b", { m: 0.8, r: 0.3 })); nutG.add(nut); X.tag(nut, "Тэнхлэгийн самар — 2 шатлалтай моментоор чангална");
  const bolt = new T.Mesh(mergeG([[cylG(0.045, 0.78, 8, "x"), M4(0, 0, 0.04)], [new T.TorusGeometry(0.06, 0.016, 6, 12), M4(0.41, 0, 0.04)]]), X.mat("#e2e8f0", { m: 0.8, r: 0.3 })); nutG.add(bolt); X.tag(bolt, "Түгжих боолт ба шплинт (MS24665) — шплинт зөвхөн нэг удаа");
  const capG = new T.Group(); capG.position.z = WZ + 0.76; axG.add(capG);
  const capM = new T.Mesh(new T.SphereGeometry(0.48, 22, 8, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.45), X.mat("#e5e7eb", { m: 0.7, r: 0.3 })); capG.add(capM);
  const capB = new T.Mesh(mergeG([[cylG(0.05, 0.12, 8, "z"), M4(-0.32, 0.15, 0.06)], [cylG(0.05, 0.12, 8, "z"), M4(0.32, 0.15, 0.06)]]), X.mat("#475569", { m: 0.7, r: 0.3 })); capG.add(capB);
  X.tag(capM, "Hubcap — 2 боолттой, боолтуудыг түгжих утсаар хос эрчилж бэхэлнэ");
  let wireMs = [], wireK = "";   // wireK — одоо барьсан утасны түлхүүр (on|tw|lwDir): load давтагдахад геометрийг дахин барихгүй
  const wireMat = X.mat("#d1d5db", { m: 0.9, r: 0.25 });
  function buildWire(on) {
    for (const m of wireMs) { m.geometry.dispose(); capG.remove(m); } wireMs = []; wireK = on ? `${+P.tw}|${P.lwDir}` : ""; if (!on) return;
    const n = Math.round(clamp(+P.tw || 8, 2, 16) * 2.4), sgn = P.lwDir === "loose" ? -1 : 1;
    for (const ph of [0, Math.PI]) {
      const pts = []; pts.push(new T.Vector3(-0.32, 0.15 + 0.05 * sgn, 0.13));
      for (let j = 0; j <= 60; j++) { const t = j / 60, a = TAU * n * t + ph; pts.push(new T.Vector3(lerp(-0.27, 0.27, t), lerp(0.15 + 0.06 * sgn, 0.15 - 0.06 * sgn, t) + 0.025 * Math.cos(a), 0.14 + 0.025 * Math.sin(a))); }
      pts.push(new T.Vector3(0.32, 0.15 - 0.05 * sgn, 0.13), new T.Vector3(0.4, 0.03, 0.13));
      const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 160, 0.016, 5, false), wireMat); capG.add(m); wireMs.push(m);
    }
    X.tag(wireMs[0], `Түгжих утас: ${P.lwDir === "loose" ? "СУЛРУУЛАХ" : "чангалах"} чиглэлд, ${+P.tw} эрчлээс/инч`);
  }
  const tireG = new T.LatheGeometry([[0.98, -0.64], [1.43, -0.67], [1.92, -0.655], [2.12, -0.546], [2.185, -0.35], [2.2, 0], [2.185, 0.35], [2.12, 0.546], [1.92, 0.655], [1.43, 0.67], [0.98, 0.64]].map(([r, y]) => new T.Vector2(r, y)), 40).rotateX(Math.PI / 2);
  const rimG = mergeG([[cylG(1.0, 1.28, 32, "z"), null], [cylG(0.47, 0.1, 24, "z"), M4(0, 0, 0.6)]]);
  function wheel(name, newT) { const g = new T.Group(); const t = new T.Mesh(tireG, newT ? X.mat("#1f2937", { r: 0.8 }) : rub); g.add(t, new T.Mesh(rimG, rimM)); X.tag(t, name); X.add(g); return g; }
  const wIn = wheel("Дотор дугуй (солихгүй) — чоктой", false); wIn.rotation.y = Math.PI; axG.add(wIn); wIn.position.set(0, 0, -WZ);
  const wOld = wheel("Солих дугуй (46×17R20, элэгдсэн)", false), wNew = wheel("Шинэ дугуй (засварын цехээс, хийлсэн)", true);
  /* ---- домкрат, чок, газрын зүү ---- */
  const jackG = new T.Group(); X.add(jackG, GX, 0, 0);
  jackG.add(new T.Mesh(mergeG([boxG(1.2, 0.25, 1.0, 0, 0.125, 0), [cylG(0.3, 1.5, 16), M4(0, 1.0, 0)], boxG(0.12, 0.12, 1.4, 0.4, 0.5, 0.6, 0.5, 0, 0)]), X.mat("#f59e0b", { m: 0.4, r: 0.45 })));
  const ram = new T.Mesh(cylG(0.17, 1, 14).translate(0, 0.5, 0), X.mat("#e2e8f0", { m: 0.95, r: 0.15 })); ram.position.y = 1.75; jackG.add(ram);
  X.tag(jackG.children[0], "Тэнхлэгийн домкрат (axle jack) — тэнхлэгийн өргөх цэгт; ачааны багтаамж > тулгуурын ачаалал", () => selTool("jack"));
  const chocks = new T.Mesh(mergeG([boxG(0.6, 0.45, 1.2, GX - 2.45, 0.22, -WZ, 0, 0, 0.5), boxG(0.6, 0.45, 1.2, GX + 2.45, 0.22, -WZ, 0, 0, -0.5)]), X.mat("#facc15", { r: 0.6 })); X.add(chocks); X.tag(chocks, "Чок (үзүүлэн) — бодитоор өргөөгүй бусад тулгуурын дугуйнд тавина");
  const flag = new T.Mesh(mergeG([boxG(0.12, 0.12, 0.5, GX + 0.42, 5.2, 0.2), boxG(0.04, 1.0, 0.5, GX + 0.47, 4.65, 0.45)]), X.mat("#dc2626", { r: 0.6 })); X.add(flag); X.tag(flag, "Газрын түгжээний зүү — REMOVE BEFORE FLIGHT");
  /* ---- багажийн самбар (shadow board) ---- */
  const bd = X.screen(3.8, 3.6, { px: 768, bg: "#f8fafc" }); X.add(bd.mesh, BX, 2.8, BZ); X.tag(bd.mesh, "Багажийн самбар (shadow board): үүр бүр тэмдэглэгдсэн — ажлын төгсгөлд бүгд буцсан байх ёстой");
  const frame = X.box(4.0, 3.8, 0.12, "#334155"); X.add(frame, BX, 0.9, BZ - 0.08);
  const BT = TOOLS.filter((t) => t[2]).map((t) => t[0]), slot = (j) => [BX - 1.425 + (j % 4) * 0.95, 4.6 - 0.247 - Math.floor(j / 4) * 0.838 - 0.36, BZ + 0.1];
  const SH = {
    ir: [boxG(0.3, 0.42, 0.14), boxG(0.2, 0.14, 0.3, 0, 0.16, 0.1)], vcore: [[cylG(0.05, 0.5, 8, "x"), null], boxG(0.12, 0.3, 0.08, -0.28, 0, 0)], hex: [boxG(0.09, 0.45, 0.09), boxG(0.26, 0.09, 0.09, 0.09, 0.2, 0)],
    pliers: [boxG(0.05, 0.5, 0.04, -0.04, 0, 0, 0, 0, 0.15), boxG(0.05, 0.5, 0.04, 0.04, 0, 0, 0, 0, -0.15)], socket: [[cylG(0.1, 0.2, 12, "z"), null], boxG(0.6, 0.05, 0.05, 0, -0.14, 0)],
    grease: [[cylG(0.08, 0.5, 12, "x"), null], boxG(0.05, 0.3, 0.05, 0.2, -0.12, 0)], tw: [boxG(0.8, 0.05, 0.05), [cylG(0.07, 0.1, 10, "z"), M4(0.4, 0, 0)]], cpnew: [boxG(0.42, 0.28, 0.06)], cpold: [boxG(0.42, 0.28, 0.06)],
    w20: [[cylG(0.2, 0.12, 16, "z"), null]], w32: [[cylG(0.2, 0.12, 16, "z"), null]], w41: [[cylG(0.2, 0.12, 16, "z"), null]], air: [[new T.TorusGeometry(0.22, 0.06, 8, 20), null]], tens: [boxG(0.5, 0.18, 0.1), [cylG(0.08, 0.06, 12, "z"), M4(0, 0, 0.07)]],
  };
  const TM = {};
  BT.forEach((k, j) => { const t = TOOLS.find((q) => q[0] === k), m = new T.Mesh(mergeG(SH[k]), X.mat(t[3], { m: 0.5, r: 0.4 })), s = slot(j); X.add(m, s[0], s[1], s[2]); m.userData.home = s; TM[k] = m; X.tag(m, t[1], () => pickTool(k)); });
  const dolly = new T.Mesh(mergeG([boxG(1.0, 0.25, 1.6, 0, 0.125, 0), boxG(0.08, 1.2, 0.08, -0.45, 0.8, 0.7, 0, 0, 0.3)]), X.mat("#1d4ed8", { m: 0.4, r: 0.45 })); X.add(dolly, 2.7, 0, -1.6); TM.dolly = dolly; X.tag(dolly, TN.dolly, () => selTool("dolly"));
  const n2 = new T.Mesh(mergeG([boxG(0.9, 0.2, 0.9, 0, 0.1, 0), [cylG(0.26, 1.7, 16), M4(0, 1.05, 0)], [cylG(0.1, 0.2, 10), M4(0, 2.0, 0)]]), X.mat("#475569", { m: 0.5, r: 0.4 })); X.add(n2, 7.4, 0, 0.9); TM.n2 = n2; X.tag(n2, TN.n2, () => selTool("n2"));
  TM.jack = jackG;
  const mkM = own(X, "#facc15", { op: 0.35, e: "#facc15", ei: 0.6 }), mk = X.box(1.0, 0.9, 0.3, mkM); X.add(mk, 0, -5, 0); mk.renderOrder = 4;
  const mkL = X.label("", mk, { cls: "big" }); mkL.show(false);
  /* ---- тросны таталт (ATA 27): 2 дугуй, трос, чангалагч, тензиометр ---- */
  const CY = 5.3, CZ = -2.9;
  X.add(new T.Mesh(mergeG([[cylG(0.3, 0.12, 20, "z"), M4(-7.2, CY, CZ)], [cylG(0.3, 0.12, 20, "z"), M4(-2.9, CY, CZ)], boxG(0.12, 0.6, 0.3, -7.2, CY + 0.3, CZ - 0.1), boxG(0.12, 0.6, 0.3, -2.9, CY + 0.3, CZ - 0.1), boxG(5.0, 0.15, 0.3, -5.05, CY + 0.66, CZ - 0.1)]), dark));
  const cab = new T.Mesh(mergeG([[cylG(0.022, 1.55, 6, "x"), M4(-6.15, CY - 0.3, CZ)], [cylG(0.022, 1.55, 6, "x"), M4(-3.95, CY - 0.3, CZ)]]), X.mat("#cbd5e1", { m: 0.9, r: 0.25 })); X.add(cab); X.tag(cab, "Удирдлагын трос 1/8 in (7×19, ган) — дугуй дээгүүр");
  const tbk = new T.Mesh(mergeG([[cylG(0.09, 0.7, 6, "x"), null], boxG(0.04, 0.2, 0.02, 0, 0, 0.09)]), X.mat("#b45309", { m: 0.7, r: 0.3 })); X.add(tbk, -5.05, CY - 0.3, CZ); X.tag(tbk, "Тросны чангалагч (turnbuckle): баруун/зүүн эрэгтэй — эргүүлж таталтыг тохируулна");
  const clip = X.box(0.5, 0.05, 0.05, "#16a34a"); X.add(clip, -5.3, CY - 0.2, CZ + 0.08); X.tag(clip, "Түгжих хавчаар (clip-locking, MIL-DTL-22561)");
  const tensM = new T.Mesh(mergeG([boxG(0.7, 0.3, 0.16, 0, 0, 0), [cylG(0.1, 0.06, 12, "z"), M4(0, 0, 0.1)]]), X.mat("#f97316", { m: 0.3, r: 0.5 })); X.add(tensM, -6.3, CY - 0.18, CZ + 0.05); X.tag(tensM, "Тензиометр — тросыг 3 цэгээр гулзайлгаж таталтыг заана");
  X.label("Тросны таталт (ATA 27)", [-5.05, CY + 1.1, CZ]); X.label("Багажийн самбар", [BX, 4.9, BZ]);
  /* ---- байрлуулах ---- */
  function wheelAt(g, x, y, z) { g.position.set(x, y, z); }
  function place() {
    const i = A.i, an = A.anim; axG.position.y = yA; ram.scale.y = Math.max(0.05, yA - 0.49 - 1.75);
    nut.visible = i <= WI.nut || i > WI.seat; bolt.visible = i <= WI.lock || i > WI.pin;
    capG.visible = i <= WI.cap || i > WI.capI; chocks.visible = flag.visible = i > WI.prep; for (let j = 0; j < wireMs.length; j++) wireMs[j].visible = i > WI.capI;
    if (an && an.k === "rem") { const u = an.t / an.d; if (u < 0.5) wheelAt(wOld, GX, yA, lerp(WZ, WZ + 1.9, ease(u * 2))); else wheelAt(wOld, lerp(GX, 3.4, ease(u * 2 - 1)), lerp(yA, RT, ease(u * 2 - 1)), lerp(WZ + 1.9, 1.5, ease(u * 2 - 1))); }
    else if (i <= WI.rem) wheelAt(wOld, GX, yA, WZ); else wheelAt(wOld, 3.4, RT, 1.5);
    if (an && an.k === "inst") { const u = an.t / an.d; if (u < 0.5) wheelAt(wNew, lerp(-5.2, GX, ease(u * 2)), lerp(RT, yA, ease(u * 2)), lerp(1.3, WZ + 1.9, ease(u * 2))); else wheelAt(wNew, GX, yA, lerp(WZ + 1.9, WZ, ease(u * 2 - 1))); }
    else if (i > WI.inst) wheelAt(wNew, GX, yA, WZ); else wheelAt(wNew, -5.2, RT, 1.3);
    tbk.rotation.x = (+P.tb || 0) * TAU; clip.visible = B.clip; tensM.visible = B.show > 0;
  }
  const FODL = [[GX + 0.5, 0.32, 0.55], [GX - 1.4, 0.05, 2.5], [GX + 0.45, 2.75, 0.4]];
  function fodPlace() {
    for (const k of BT) { const m = TM[k], h = m.userData.home; m.position.set(h[0], h[1], h[2]); m.rotation.set(0, 0, 0); }
    if (sc && A.i > WI.capI && !A.fodFound) { const m = TM[sc.fodT], q = FODL[sc.fodL]; m.position.set(q[0], q[1], q[2]); m.rotation.set(0.3, 0.5, Math.PI / 2); }
    drawBoard(); markTool();
  }
  function drawBoard() {
    const miss = sc && A.i > WI.capI && !A.fodFound ? sc.fodT : null;
    bd.set((c, W, H) => {
      c.fillStyle = "#f1f5f9"; c.fillRect(0, 0, W, H); txt(c, "БАГАЖИЙН САМБАР — ЦЕХ №2", W / 2, 26, { f: F(24, 800), a: "center", c: "#0f172a" });
      BT.forEach((k, j) => { const cx = (j % 4) * W / 4, cy = 50 + Math.floor(j / 4) * (H - 50) / 4, cw = W / 4, ch = (H - 50) / 4, ms = k === miss;
        c.strokeStyle = ms ? "#dc2626" : "#94a3b8"; c.lineWidth = ms ? 6 : 2; c.setLineDash(ms ? [] : [10, 6]); rr(c, cx + 10, cy + 8, cw - 20, ch - 16, 12); c.stroke(); c.setLineDash([]);
        if (ms) { c.fillStyle = "rgba(220,38,38,0.12)"; c.fill(); }
        txt(c, TOOLS.find((t) => t[0] === k)[2], cx + cw / 2, cy + ch - 26, { f: F(18, 800), a: "center", c: ms ? "#dc2626" : "#334155" }); });
    });
  }
  function markTool() {
    const k = P.tool, m = TM[k];
    if (!m || k === "none") { mk.position.set(0, -5, 0); mkL.show(false); return; }
    m.getWorldPosition(_p); const big = k === "jack" || k === "n2" || k === "dolly"; mk.scale.set(big ? 1.6 : 1, big ? 2.4 : 1, big ? 2.4 : 1); mk.position.set(_p.x, _p.y - (big ? 0.2 : 0.45), _p.z); mkL.set(`✋ ${TN[k]}`); mkL.show(true);
  }
  function selTool(k) { if (!TN[k]) return; if (P.tool !== k) X.setParam("tool", k); markTool(); }
  function pickTool(k) {
    if (sc && k === sc.fodT && A.i > WI.capI && !A.fodFound) { A.fodFound = true; X.note(`Олдлоо: «${TN[k]}» ажлын бүсэд үлдсэн байв — самбарт буцаав (FOD)`); log("FOD", `«${TN[k]}» олдож самбарт буцав`, "✓"); fodPlace(); card(); return; }
    selTool(k);
  }
  /* ---- алдаа, бүртгэл ---- */
  const score = () => clamp(100 - A.err.reduce((s, e) => s + (e.c ? 20 : 5) + (e.f ? 5 : 0), 0), 0, 100);
  function err(m, c) { A.err.push({ m: String(m).slice(0, 200), c: !!c, f: false }); if (A.err.length > 40) A.err.shift(); X.note(m, true); log(WST[A.i] ? WST[A.i].n : "—", m, c ? "НОЦТОЙ" : "алдаа"); }
  function log(st, m, r) { X.row([P.card === "cable" ? "Трос" : "Дугуй", String(st).slice(0, 60), String(m).slice(0, 140), r, score()]); }
  const Tact = () => clamp(+P.tset || 0, 0, 1000) * (sc.L + sc.E) / sc.L;
  function adv(msg) {
    log(WST[A.i].n, msg, "✓"); A.i++;
    if (A.i === WI.jack) X.step(0); if (A.i === WI.axle) X.step(1); if (A.i === WI.pin) X.step(2); if (A.i === WI.lower) X.step(3);
    if (A.i === WI.capI + 1) fodPlace(); place(); card(); setChart();
  }
  function doStep() {
    if (P.card === "cable") { cableDo(); return; }
    if (A.anim) { X.note("Үйлдэл явагдаж байна"); return; }
    const s = WST[A.i]; if (!s) { X.note("Ажлын карт хаагдсан — CRS олгогдсон"); return; }
    const t = P.tool, alt = s.alt && s.alt[t];
    if (s.tool && t !== s.tool && !alt) { err(`«${s.n}»: буруу багаж «${TN[t] || t}» — шаардлагатай «${TN[s.tool]}»`, false); card(); return; }
    if (alt) err(alt[0], alt[1]);
    switch (s.k) {
      case "prep": adv("Газрын түгжээний зүү (3 тулгуур), бусад дугуйнд чок, паркингийн тоормос OFF, тоормосны даралт 0"); return;
      case "temp":
        if (A.Tb > 150) { if (!A.hot) { A.hot = true; X.note(`Тоормос ${A.Tb} °C > 150 °C — хөргөнө. Халуун дугуйд тэнхлэгийн шугамаар бус, урд/хойноос ойртоно`, true); log(s.n, `IR: ${A.Tb} °C — хөргөх шаардлагатай`, "хүлээх"); } else { A.Tb = Math.max(45, A.Tb - 90); X.note(`45 мин хөргөв → ${A.Tb} °C`); log(s.n, `45 мин хүлээв → ${A.Tb} °C`, "хүлээв"); } card(); if (A.Tb > 150) return; }
        adv(`IR: тоормос ${A.Tb} °C ≤ 150 °C. Дугуй: ${sc.dmg ? "хажуудаа 8 мм гүн зүсэлт — ГЭМТЭЛТЭЙ" : "гэмтэлгүй, хээ элэгдлийн хязгаарт хүрсэн"}`); return;
      case "defl": A.defl = true; A.Pt = 0; adv("Хавхлагын голыг авч даралтыг 0 болгов (нүүрээ хавхлагын шулуунаас зайлуулж)"); return;
      case "jack": { const h = +P.jh || 0; if (h < 10) { err(`Дугуй газраас ${h} мм — дор хаяж 10 мм өргөнө`, false); card(); return; } if (h > 40) { err(`Өргөлт ${h} мм > 40 мм — домкрат тогтворгүй, буулгана`, false); card(); return; } adv(`Дугуй газраас ${h} мм өргөгдөв (домкратын түгжих самрыг тавив)`); return; }
      case "cap": adv("Hubcap-ын 2 боолтыг суллаж авав (түгжих утсыг тайрч)"); return;
      case "lock": adv("Шплинтийг гаргаж (хаяна), түгжих боолтыг авав"); return;
      case "nut": adv("Тэнхлэгийн самрыг авч, утсыг хамгаалах малгай тавив"); return;
      case "rem": A.anim = { k: "rem", t: 0, d: 2.6 }; return;
      case "axle": adv(sc.bear ? "Холхивчийн тос бохирдсон — цэвэрлэж шалгаад шинэ тос (MIL-PRF-81322) түрхэв, тэнхлэгийн втулкийг шалгав" : "Тэнхлэг, холхивч хэвийн — шалгаж тос түрхэв, O-ring шинэчлэв"); return;
      case "inst": A.anim = { k: "inst", t: 0, d: 2.6 }; return;
      case "seat": { const T1 = Tact(); A.tset[0] = +P.tset; if (Math.abs(T1 - 400) > 20) { err(`1-р шат: тохиргоо ${+P.tset} Н·м → самарт ${nf(T1, 0)} Н·м (шаардлага 400 ± 20). T_ind = T·L/(L + E) = 400·${sc.L}/${nf(sc.L + sc.E, 2)} = ${nf(400 * sc.L / (sc.L + sc.E), 0)} Н·м`, false); card(); return; }
        adv(`Тохиргоо ${+P.tset} Н·м (өргөтгөлтэй) → самарт ${nf(T1, 0)} Н·м, дугуйг эргүүлэнгээ холхивчийг суулгаад самрыг 0 хүртэл сулруулав`); return; }
      case "fin": { const T2 = Tact(); A.tset[1] = +P.tset;
        if (T2 > 170) { err(`2-р шат: самарт ${nf(T2, 0)} Н·м > 170 — хэт чангалав. Самрыг бүрэн сулруулж 1-р шатнаас давтана (нүхэнд тааруулахын тулд хэзээ ч сулруулахгүй)`, false); A.i = WI.seat; place(); card(); return; }
        if (T2 < 150) { err(`2-р шат: самарт ${nf(T2, 0)} Н·м < 150 — сул`, false); card(); return; }
        adv(`Тохиргоо ${+P.tset} Н·м → самарт ${nf(T2, 0)} Н·м (150–170), түгжих нүх таарав`); return; }
      case "pin": adv(alt ? "Түгжих боолт + хуучин шплинт суулгав" : "Түгжих боолт + шинэ шплинт, үзүүрийг зөв нугалав"); return;
      case "capI": {
        const tw = +P.tw || 0, lo = P.lwDir === "loose"; buildWire(true);
        if (lo) err("Түгжих утсыг СУЛРУУЛАХ чиглэлд татав — боолт суларч болно (NASM33540: утас боолтыг чангалах чиглэлд татна)", true);
        if (tw < 7 || tw > 10) err(`Эрчлээс ${tw}/инч — 0.032 in утсанд 7–10 (сургалтын утга, NASM33540-ийн хүснэгтээр)`, false);
        adv(`Hubcap суулгаж, 2 боолтыг 0.032 in утсаар хос эрчлэв (${tw}/инч, ${lo ? "сулруулах" : "чангалах"} чиглэл), гахайн сүүл 3–6 эрчлээс`); return; }
      case "infl": { const p = +P.pinf || 0; if (p < PU) { err(`Даралт ${p} бар < ${PU} бар (ачаалалгүй) — нэмж хийлнэ`, false); card(); return; } if (p > PU * 1.05) { err(`Даралт ${p} бар > ${nf(PU * 1.05, 1)} бар (+5 %) — бууруулна`, false); card(); return; }
        A.Pt = p; adv(`${alt ? "Агаараар" : "Азотоор"} ${p} бар хүртэл хийлэв (ачаалалгүй ${PU} бар, 0/+5 %); 12 цагийн дараа дахин шалгана (дугуйн сунал)`); return; }
      case "lower": if ((+P.jh || 0) > 0) { X.note("Домкратыг 0 мм хүртэл буулгана (параметр)"); return; } adv(`Домкратыг авав. Ачаалалтай даралт ≈ ${nf(A.Pt * 1.04, 1)} бар (ачаалалгүй × 1.04)`); return;
      case "fod": if (!A.fodFound) { err(`Самбарт «${TN[sc.fodT]}» дутуу байна — олох хүртэл онгоцыг ашиглалтад гаргахгүй (3D-д эсвэл «Хайх» товчоор)`, false); card(); return; } adv("Самбарын бүх үүр дүүрэн — багаж, материал тоологдов"); return;
      case "rii": { const open = A.err.filter((e) => e.c && !e.f); if (open.length) { X.note(`RII татгалзав: ${open.length} ноцтой зөрчил — «Засвар» хийнэ`, true); log(s.n, `RII татгалзав: ${open.map((e) => e.m).join("; ").slice(0, 120)}`, "татгалзав"); card(); return; }
        A.rii = true; adv("Бие даасан байцаагч: момент, шплинт, түгжих утас, даралт, багажийн хяналтыг баталгаажуулав"); return; }
      case "crs": A.crs = true; adv(`CRS олгов. Оноо ${score()}/100`); X.step(4);
        X.result(`<b>AMM ажлын карт хаагдав — CRS олгогдсон.</b> Оноо <b>${score()}/100</b>, алдаа ${A.err.length} (ноцтой ${A.err.filter((e) => e.c).length}, дахин засвар ${A.err.filter((e) => e.f).length}). Момент түлхүүр L = ${sc.L} м, өргөтгөл E = ${sc.E} м → 400 Н·м-д тохиргоо ${nf(400 * sc.L / (sc.L + sc.E), 0)}, 160 Н·м-д ${nf(160 * sc.L / (sc.L + sc.E), 0)} Н·м. Хүний хүчин зүйл (Dirty Dozen): дадал, анхаарал сарних, яаруу байдал — алхам бүрийг картаар тэмдэглэж, RII-г хэзээ ч алгасахгүй.`); return;
    }
  }
  function onAnimEnd(k) { if (k === "rem") adv("Дугуйг тэрэгтэй гаргаж тавив (тэнхлэгийн утас хамгаалалттай)"); else adv("Шинэ дугуйг роторын шүдэнд тааруулж түлхэв (бүлүүрийг дарахгүй, утсыг гэмтээлгүй)"); }
  function skip() {
    if (P.card === "cable" || WST[A.i]?.k !== "defl") { X.note("Одоогийн алхмыг алгасах боломжгүй"); return; }
    if (sc.dmg) err("Гэмтэлтэй дугуйг даралттай нь авахаар алгасав — дугуй/обуд дэлбэрэх аюул (AMM WARNING)", true);
    adv(sc.dmg ? "Алгасав (ноцтой)" : "Дугуй гэмтэлгүй — даралтыг хэвээр үлдээв");
  }
  function fix() { const open = A.err.filter((e) => e.c && !e.f); if (!open.length) { X.note("Засах ноцтой зөрчил алга"); return; } open.forEach((e) => (e.f = true)); X.note(`${open.length} зөрчлийг дахин засварлав (ажлын картад тэмдэглэв)`); log("RII", `Дахин засвар: ${open.length}`, "засав"); card(); }
  function find() { if (!(sc && A.i > WI.capI && !A.fodFound)) { X.note("Самбарт дутуу багаж алга"); return; } pickTool(sc.fodT); }
  /* ---- тросны таталт ---- */
  const Tcab = () => TREQ(21) * (1 + sc.T0) + 4.0 * ((+P.temp || 0) - 21) + 144 * (+P.tb || 0);
  function cableDo() {
    if (B.clip) { X.note("Трос тохируулагдаж түгжигдсэн"); return; }
    if (P.tool !== "tens") { err(`Тросны таталт: буруу багаж «${TN[P.tool] || P.tool}» — тензиометр хэрэгтэй`, false); return; }
    const T1 = Tcab(), R = T1 / 4.45 + 0.4 * sc.rd, tq = TREQ(+P.temp || 0), ok = Math.abs(T1 - tq) <= TTOL; B.show = 3;
    B.meas.push([+P.temp || 0, +T1.toFixed(0)]); if (B.meas.length > 20) B.meas.shift(); B.ok = ok;
    log("Тросны таталт", `t = ${+P.temp} °C, заалт ${nf(R, 1)} хуваарь → ${nf(T1, 0)} Н; шаардлага ${nf(tq, 0)} ± ${TTOL} Н`, ok ? "✓" : T1 < tq ? "чангалах" : "сулруулах");
    X.note(ok ? `Таталт ${nf(T1, 0)} Н — хүлцэлд (${nf(tq, 0)} ± ${TTOL}). Чангалагчийг түгжинэ` : `Таталт ${nf(T1, 0)} Н — ${T1 < tq ? "сул: чангалагчийг (+) эргүүл" : "хэт чанга: (−) эргүүл"}`, !ok);
    setChart(); card();
  }
  function clipDo() {
    if (P.card !== "cable") { X.note("Тросны картыг сонгоно уу"); return; } if (B.clip) return;
    if (!B.ok) { err("Таталт хүлцэлд ороогүй байхад түгжихийг оролдов — эхлээд хэмжиж тохируулна", false); card(); return; }
    if (Math.abs(+P.tb || 0) > 3) { err("Чангалагчийн утас хэт ил (> 3 утас) — тросны урт/терминалыг шалгана", true); card(); return; }
    B.clip = true; place(); X.step(5); log("Тросны таталт", "Түгжих хавчаар суулгав, утас ил ≤ 3, давхар шалгав", "✓"); card();
    X.result(`<b>Тросны таталт тохируулагдав.</b> Орчны ${+P.temp} °C-д шаардлага ${nf(TREQ(+P.temp || 0), 0)} ± ${TTOL} Н (rigging chart: ган трос, хөнгөн цагаан их бие — хүйтэнд их бие илүү агшиж трос суларна, ≈ 4 Н/°C). Хэмжилт ${B.meas.length} удаа. Тензиометрийг тросны терминал, дугуйгаас ≥ 15 см зайд, тохирох riser-тай хэрэглэнэ.`);
  }
  /* ---- карт (DOM) ---- */
  function info(s) {
    switch (s.k) {
      case "temp": return `Хязгаар 150 °C (сургалтын). Одоо: ${A.hot ? `${A.Tb} °C` : "хэмжээгүй"}.`;
      case "defl": return sc && A.i > WI.temp ? (sc.dmg ? "<b style=\"color:#b91c1c\">Дугуй гэмтэлтэй</b> — авахаас өмнө даралтыг заавал бууруулна." : "Дугуй гэмтэлгүй — бууруулах шаардлагагүй (алгасаж болно).") : "";
      case "jack": return `Одоогийн өргөлт: ${+P.jh || 0} мм («Домкрат» параметр).`;
      case "seat": case "fin": return `Момент түлхүүр: L = <b>${sc.L} м</b>, шугаман өргөтгөл E = <b>${sc.E} м</b> → тохиргоо <b>T_ind = T·L/(L + E)</b>. Одоогийн тохиргоо ${+P.tset} Н·м → самарт ${nf(Tact(), 0)} Н·м.`;
      case "capI": return "MS20995C32 (0.032 in, зэвэрдэггүй), хос эрчлээс 7–10/инч (сургалтын), утас боолтыг чангалах чиглэлд татагдана.";
      case "infl": return `Ачаалалгүй ${PU} бар (0/+5 %), зөвхөн азот. Тохиргоо: ${+P.pinf || 0} бар.`;
      case "fod": return sc && !A.fodFound ? "<b style=\"color:#b91c1c\">Самбарт нэг үүр хоосон!</b> 3D-д ажлын бүсээс хайж дарна уу, эсвэл «Хайх»." : "Бүх үүр дүүрэн.";
      case "rii": { const n = A.err.filter((e) => e.c && !e.f).length; return n ? `<b style="color:#b91c1c">${n} ноцтой зөрчил засагдаагүй</b> — RII гарын үсэг зурахгүй.` : "Ноцтой зөрчилгүй."; }
      default: return "";
    }
  }
  const btn = (k, n) => `<button type="button" class="lab-btn" data-act="${k}"><span>${n}</span></button>`;
  function card() {
    const sty = "font:600 12.5px/1.45 Manrope,system-ui,sans-serif;color:#334155";
    if (P.card === "cable") {
      const tq = TREQ(+P.temp || 0), last = B.meas[B.meas.length - 1];
      X.ui(`<div style="${sty}"><b>AMM 27-xx (сургалтын): удирдлагын тросны таталт</b><br>Трос 1/8 in 7×19. Орчны ${+P.temp || 0} °C-д шаардлага <b>${nf(tq, 0)} ± ${TTOL} Н</b> (rigging chart). Тензиометр: 1 хуваарь = 4.45 Н (riser №2). Чангалагч: ${sg(+P.tb || 0, 3)} эргэлт (⅛ эргэлт ≈ 18 Н).` +
        `<br>${last ? `Сүүлийн хэмжилт: ${last[1]} Н ${B.ok ? "✓ хүлцэлд" : "✗ хүлцлээс гадуур"}` : "Хэмжээгүй — тензиометрийг сонгож «Гүйцэтгэх»."}${B.clip ? "<br><b style=\"color:#15803d\">✓ Түгжигдсэн</b>" : ""}</div>` +
        `<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">${btn("clip", "Чангалагчийг түгжих (clip)")}</div>`);
      return;
    }
    const s = WST[A.i], list = WST.map((w, i) => `<li style="list-style:none;${i === A.i ? "font-weight:800;color:#0f172a" : i < A.i ? "color:#15803d" : "color:#94a3b8"}">${i < A.i ? "✓" : i === A.i ? "▶" : "·"} ${i + 1}. ${esc(w.n)}</li>`).join("");
    const errs = A.err.slice(-4).map((e) => `<li style="list-style:none;color:${e.f ? "#64748b" : e.c ? "#b91c1c" : "#b45309"}">${e.c ? "⚠" : "•"} ${esc(e.m)}${e.f ? " (засагдсан)" : ""}</li>`).join("");
    const ex = s ? (s.k === "defl" ? btn("skip", "Алгасах (шаардлагагүй)") : s.k === "fod" && !A.fodFound ? btn("find", "Гар чийдэнгээр хайх") : s.k === "rii" ? btn("fix", "Засвар хийх") : "") : "";
    X.ui(`<div style="${sty}"><b>AMM 32-41-11 (сургалтын): үндсэн тулгуурын дугуй — авах/суулгах</b> · LH MLG #2 · оноо <b>${score()}/100</b>` +
      (s ? `<div style="margin:6px 0;padding:6px 8px;border-radius:10px;background:#eff6ff;border:1px solid #bfdbfe"><b>▶ ${A.i + 1}. ${esc(s.n)}</b><br>Багаж: ${s.tool ? esc(TN[s.tool]) : "—"}${info(s) ? `<br>${info(s)}` : ""}</div>` : `<div style="margin:6px 0;color:#15803d"><b>✓ Карт хаагдсан — CRS олгогдсон</b></div>`) +
      (ex ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">${ex}</div>` : "") +
      `<ul style="margin:0;padding:0;max-height:180px;overflow:auto">${list}</ul>${errs ? `<ul style="margin:6px 0 0;padding:0">${errs}</ul>` : ""}</div>`);
  }
  /* ---- график ---- */
  function setChart() {
    if (P.card === "cable") {
      chart(X, { x: "Орчны температур, °C", y: "Тросны таталт, Н", type: "both", series: [{ n: "Rigging chart", c: "#2563eb" }, { n: "+5 %", c: "#94a3b8" }, { n: "−5 %", c: "#94a3b8" }, { n: "Хэмжилт", c: "#dc2626" }], xr: [-30, 45] });
      const a = [], b = [], c = []; for (let t = -30; t <= 45; t += 15) { a.push([t, TREQ(t)]); b.push([t, TREQ(t) + TTOL]); c.push([t, TREQ(t) - TTOL]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c); X.plotSet(3, B.meas.slice()); return;
    }
    if (!sc) return;
    chart(X, { x: "Шугаман өргөтгөл E, м", y: "Түлхүүрийн тохиргоо T_ind, Н·м", type: "line", series: [{ n: "T = 400 Н·м (1-р шат)", c: "#2563eb" }, { n: "T = 160 Н·м (2-р шат)", c: "#16a34a" }, { n: `Энэ түлхүүр (E = ${sc.E} м)`, c: "#dc2626" }], xr: [0, 0.3] });
    const a = [], b = []; for (let e = 0; e <= 0.3001; e += 0.02) { a.push([e, 400 * sc.L / (sc.L + e)]); b.push([e, 160 * sc.L / (sc.L + e)]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, [[sc.E, 400 * sc.L / (sc.L + sc.E)], [sc.E, 160 * sc.L / (sc.L + sc.E)]]);
  }
  const I = {
    title: "Нисэх техникийн засвар: AMM ажлын картаар үндсэн дугуй солих ба тросны таталт",
    goal: "AMM ажлын картын дагуу үндсэн тулгуурын дугуйг <b>солих</b>: аюулгүй байдлын бэлтгэл, тоормосны температур, гэмтэлтэй дугуйн даралт, домкрат, самрыг <b>2 шатлалтай моментоор</b> өргөтгөлтэй түлхүүрээр чангалах (<b>T_ind = T·L/(L + E)</b>), шинэ шплинт, <b>түгжих утас (NASM33540)</b>, азотын даралт (ачаалалгүй/ачаалалтай), багажийн хяналт (FOD), бие даасан шалгалт (RII), CRS; мөн удирдлагын тросны таталтыг орчны температурын графикаар тохируулах.",
    kit: ["Тэнхлэгийн домкрат, чок, газрын түгжээний зүү", "IR термометр, хавхлагын гол авагч", "Hex түлхүүр, шплинтийн хавчуур, самрын толгой, дугуйн тэрэг, тосны шприц", "Момент түлхүүр + шугаман өргөтгөл (L, E — картад)", "Шплинт MS24665, түгжих утас 0.020/0.032/0.041 in", "Азотын тэрэг (шахсан агаар — буруу сонголт)", "Тросны тензиометр, rigging chart"],
    theory: "<p><b>Ажлын карт</b> (AMM task, ATA 32-41): алхам бүрийг дарааллаар гүйцэтгэж тэмдэглэнэ; аюулгүй ажиллагааны WARNING/CAUTION-ийг алгасахгүй. Чухал бэхэлгээ (самар, шплинт, түгжих утас) нь <b>RII</b> — өөр хүн бие даан шалгана; CRS-ийг зөвхөн бүх зөрчил арилсны дараа олгоно (EASA Part-145.A.50).</p>" +
      "<p><b>Өргөтгөлтэй момент түлхүүр:</b> шугаман өргөтгөл E нь гарыг уртасгаж самарт очих момент T = T<sub>ind</sub>·(L + E)/L болно → тохиргоо <b>T<sub>ind</sub> = T·L/(L + E)</b> (өргөтгөл 90°-аар бол T<sub>ind</sub> = T). Тэнхлэгийн самар: 1-р шатанд дугуйг эргүүлэнгээ их моментоор холхивчийг суулгаж сулруулна, 2-р шатанд эцсийн моментод хүргээд түгжих нүхийг <b>зөвхөн чангалж</b> тааруулна.</p>" +
      "<p><b>Түгжих утас</b> (NASM33540): утас бэхэлгээг чангалах чиглэлд татагдана, хос эрчлээсийн тоо диаметрээс хамаарна, гахайн сүүл 3–6 эрчлээс. <b>Шплинт</b> — нэг удаагийн. <b>Дугуйн даралт:</b> зөвхөн азот (O₂ ≤ 5 %, CS-25.733), ачаалалтай даралт ≈ ачаалалгүй × 1.04. <b>Тросны таталт</b>: ган трос, хөнгөн цагаан их бие (α<sub>Al</sub> > α<sub>ган</sub>) — температур буурахад таталт буурна, иймээс rigging chart-аар тохируулна. Тоонууд (момент, даралт, таталт, эрчлээс) — сургалтын утга; бодит ажилд тухайн онгоцны AMM-ийг мөрдөнө.</p>",
    safety: "Халуун тоормос/дугуйд тэнхлэгийн шугамаас (обуд дэлбэрэх чиглэл) бус урд эсвэл хойноос ойртоно; гэмтэлтэй дугуйн даралтыг авахаас өмнө бүрэн бууруулж, хавхлагын голыг авахдаа нүүрээ хажуу тийш нь байлгана; домкратын багтаамжийг шалгаж, өргөсний дараа түгжих самрыг тавина, домкрат дээрх онгоцны доор шаардлагагүй орохгүй; газрын түгжээний зүү, чокыг ажлын эхэнд тавина; азотын тэрэгт даралт бууруулагч, хамгаалалтын тортой хийлэх төхөөрөмж ашиглана; багаж бүрийг тоолж FOD-оос сэргийлнэ.",
    steps: ["Бэлтгэл: зүү, чок, тоормосны температур, гэмтэлтэй дугуйн даралт", "Домкратаар өргөж hubcap, шплинт, самрыг авч дугуйг салгана", "Тэнхлэгийг шалгаж шинэ дугуй суулгаад 2 шатлалтай момент өгнө (T·L/(L + E))", "Шплинт, түгжих утас, азотын даралт", "Багажийн хяналт (FOD), RII, CRS", "Тросны таталтыг rigging chart-аар тохируулж түгжинэ"],
    params: [
      { k: "card", n: "Ажлын карт", opts: [["wheel", "Үндсэн тулгуурын дугуй солих"], ["cable", "Удирдлагын тросны таталт"]], v: "wheel" },
      { k: "tool", n: "Гарт байгаа багаж", opts: TOOLS.map((t) => [t[0], t[1]]), v: "none" },
      { k: "jh", n: "Домкрат: дугуй газраас", u: "мм", min: 0, max: 60, step: 1, v: 0 },
      { k: "tset", n: "Момент түлхүүрийн тохиргоо", u: "Н·м", min: 50, max: 500, step: 1, v: 200 },
      { k: "lwDir", n: "Түгжих утасны чиглэл", opts: [["tight", "Боолтыг чангалах чиглэлд"], ["loose", "Боолтыг сулруулах чиглэлд"]], v: "tight" },
      { k: "tw", n: "Утасны эрчлээс", u: "/инч", min: 2, max: 16, step: 1, v: 5 },
      { k: "pinf", n: "Хийлэх даралт", u: "бар", min: 0, max: 18, step: 0.1, v: 0 },
      { k: "temp", n: "Орчны температур (трос)", u: "°C", min: -30, max: 45, step: 1, v: 21 },
      { k: "tb", n: "Тросны чангалагч", u: "эргэлт", min: -4, max: 4, step: 0.125, v: 0 },
    ],
    actions: [{ k: "do", n: "Гүйцэтгэх (одоогийн алхам)", pri: true, icon: "check" }],
    chart: { x: "E, м", y: "T_ind, Н·м", series: [{ n: "400", c: "#2563eb" }, { n: "160", c: "#16a34a" }, { n: "Энэ", c: "#dc2626" }] },
    cols: ["Карт", "Алхам", "Үйлдэл / хэмжилт", "Үр дүн", "Оноо"],
    view: { pos: [0.2, 6.4, 17.0], target: [-0.2, 2.8, -0.6] },
    reset() {
      seed = newSeed(); sc = scen(); Object.assign(A, { i: 0, err: [], Tb: sc.Tb, hot: false, defl: false, Pt: PU * 1.04, fodFound: false, anim: null, rii: false, crs: false, tset: [0, 0] }); Object.assign(B, { meas: [], ok: false, clip: false, show: 0 });
      yA = RT + clamp(+P.jh || 0, 0, 60) * 0.012; buildWire(false); X.result(null); X.plotClear(); fodPlace(); place(); card(); setChart();
    },
    onParam(k) {
      if (k === "card") { card(); setChart(); return; }
      if (k === "tool") { markTool(); return; }
      if (k === "jh") { const h = +P.jh || 0; if (h > 0 && A.i <= WI.prep) { err("Газрын түгжээний зүү, чок тавиагүй байхад өргөв — тулгуур эвхрэх/онгоц гулсах аюул", true); } if (h === 0 && A.i > WI.rem && A.i <= WI.inst) { X.note("Дугуйгүй тэнхлэгийг газарт буулгахгүй — домкратыг 10 мм-ээс доош буулгахгүй", true); X.setParam("jh", 10); } card(); return; }
      if (k === "tb" || k === "temp") { if (B.clip && k === "tb") { X.note("Чангалагч түгжигдсэн — эргүүлэхгүй", true); } B.ok = false; place(); if (P.card === "cable") card(); return; }
      if (k === "lwDir" || k === "tw") { if (A.i > WI.capI) buildWire(true); return; }
      card();
    },
    onAction(k) { if (k === "do") doStep(); else if (k === "skip") skip(); else if (k === "fix") fix(); else if (k === "find") find(); else if (k === "clip") clipDo(); },
    tick(dt) {
      const tgt = RT + clamp(+P.jh || 0, 0, 60) * 0.012; yA += (tgt - yA) * Math.min(1, dt * 4);
      if (A.anim) { A.anim.t += dt; if (A.anim.t >= A.anim.d) { const k = A.anim.k; A.anim = null; onAnimEnd(k); } }
      if (B.show > 0) B.show = Math.max(0, B.show - dt);
      place();
    },
    read() {
      const out = [["Карт", P.card === "cable" ? "Тросны таталт" : `Дугуй: алхам ${Math.min(A.i + 1, WST.length)}/${WST.length}`], ["Оноо", score(), "/100"], ["Гарт", TN[P.tool] || "—"]];
      if (P.card === "cable") { out.push(["Шаардлага", `${nf(TREQ(+P.temp || 0), 0)} ± ${TTOL}`, "Н"], ["Хэмжсэн (сүүлд)", B.meas.length ? B.meas[B.meas.length - 1][1] : "—", "Н"], ["Чангалагч", sg(+P.tb || 0, 3), "эргэлт"]); }
      else out.push(["Тоормосны температур", A.hot || A.i > WI.temp ? A.Tb : "—", "°C"], ["Самарт очих момент", nf(Tact(), 0), "Н·м"], ["Дугуйн даралт", A.i > WI.infl ? nf(A.i > WI.lower ? A.Pt * 1.04 : A.Pt, 1) : A.defl ? "0" : "—", "бар"], ["Домкрат", +P.jh || 0, "мм"]);
      return out;
    },
    busy: () => !!A.anim,
    snap: () => ({ seed, i: A.i, err: A.err.slice(-30), Tb: A.Tb, hot: A.hot, defl: A.defl, Pt: A.Pt, fodFound: A.fodFound, rii: A.rii, crs: A.crs, meas: B.meas.slice(-20), ok: B.ok, clip: B.clip }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; sc = scen();
      A.i = clamp((+s.i || 0) | 0, 0, WST.length); A.err = Array.isArray(s.err) ? s.err.slice(-30).filter((e) => e && typeof e === "object").map((e) => ({ m: String(e.m ?? "").slice(0, 200), c: !!e.c, f: !!e.f })) : [];
      A.Tb = clamp(+s.Tb || sc.Tb, 20, 400) | 0; A.hot = !!s.hot; A.defl = !!s.defl; A.Pt = clamp(+s.Pt || 0, 0, 20); A.fodFound = !!s.fodFound; A.rii = !!s.rii; A.crs = !!s.crs; A.anim = null;
      B.meas = Array.isArray(s.meas) ? s.meas.slice(-20).filter(Array.isArray).map((q) => [clamp(+q[0] || 0, -60, 60), clamp(+q[1] || 0, -5000, 5000)]) : []; B.ok = !!s.ok; B.clip = !!s.clip; B.show = 0;
      { const wOn = A.i > WI.capI; if ((wOn ? `${+P.tw}|${P.lwDir}` : "") !== wireK) buildWire(wOn); } fodPlace(); place(); card(); setChart();
    },
    dispose() { buildWire(false); tireG.dispose(); rimG.dispose(); X.ui(""); },
  };
  return I;
};

L.sim("aero", (X, mode, sub) => (MD[mode] || MD.struct)(X, sub));
})();
