/* surgalt.mn — лабораторийн хөдөлгүүр «mtech»: механик инженерийн технологи (CAD/CAM, CNC боловсруулалт, угсралт).
   cad  — параметрт CAD: хавтгай сонгож ноорог (шугам, шүргэгч нум, тойрог, тэгш өнцөгт) зурах, хэмжээс өгөх, extrude/revolve/нүх/fillet/массив;
          онцлогийн модыг дарааллаар нь дахин тооцож эзлэхүүн, гадаргуу, хүндийн төвийг тетраэдрийн нийлбэрээр; чертёжтэй тулгаж оноо өгнө
   cam  — CAM: халаас (зигзаг, контур-зэрэгцээ, трохоид), контур, өрөмдлөг (G81/G83); оролт, aₑ, aₚ; h = aₑ²/(8R), MRR, цикл хугацаа;
          хурдан шилжилт, эвхмэг, багаж баригчийн мөргөлдөөн; бэлдэцийн heightmap-аас багажийн профиль хасах; Fanuc G-код гаргах
   turn — CNC токарь: G-код задлагч (G00/G01/G02/G03, G71/G70, G96/G97/G50, G98/G99, T, M) ба интерполятор; r(z) массиваас материал хасах,
          Z тэг тогтоох, V = πDn/1000, Ra ≈ f²/(32r), F_c = k_c·a_p·f, чадал, мөргөлдөөн; штангенциркулиар хэмжих
   mill — босоо боловсруулах төв: ирмэг хайгчаар G54 X/Y, эталоноор Z, багажийн уртын мэдрэгчээр H (G43), радиусын D (G41/G42), G81;
          heightmap-аас хасах; f_z = F/(z·n), чадал; буруу нөхөлт → хэмжээний алдаа (микрометр), элэгдлийн засвараар дахин өнгөлөх
   asm  — араат насосны угсралт: дараалал, ISO 286 суулгац (завсар/чангалгаа), холхивч халаах ΔT = δ/(α·d), Ламегийн даралт,
          боолтыг T = K·d·F-ээр загалмайлж чангалах (уян харилцан нөлөө), щуп ба индикатор, торцын завсраас эзлэхүүний η_v
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (эд ангийг мм-ээр загварчилж масштабтай үзүүлнэ).
   Кадр бүрд геометр, материал үүсгэхгүй; канвасыг зөвхөн өөрчлөгдсөн үед (≤ 10 Гц) дахин зурна; санамсаргүй тоо — seed-тэй mulberry32. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, d = 0, a = -1e5, b = 1e5) => clamp(fin(+v, d), a, b);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LOW = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
// tbl(толгой, мөрүүд) — дүгнэлтийн хайрцагт багтах жижиг хүснэгт (утгууд нь тоо эсвэл escape хийсэн мөр)
const tbl = (head, rows) => `<table style="width:100%;border-collapse:collapse;font-size:12px;table-layout:fixed;word-break:break-word;margin:6px 0"><tr>${head.map((h) => `<th style="text-align:left;border-bottom:1px solid #a7f3d0;padding:2px 3px">${h}</th>`).join("")}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td style="padding:2px 3px;border-bottom:1px solid #d1fae5">${c}</td>`).join("")}</tr>`).join("")}</table>`;
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false }); };
const lineM = (X, hex, o = {}) => new T.LineBasicMaterial({ color: X.col(hex), transparent: true, opacity: o.op ?? 1, depthTest: o.dt !== false, vertexColors: !!o.vc, toneMapped: false });
// dynBuf(n, comp) — DynamicDraw-тай BufferGeometry (n цэг); кадрт зөвхөн массивыг нь шинэчилнэ
function dynBuf(n, vc) {
  const g = new T.BufferGeometry(), p = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(p, 3).setUsage(T.DynamicDrawUsage));
  if (vc) g.setAttribute("color", new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage));
  g.setDrawRange(0, 0); return g;
}
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// kill(obj) — объектыг үзэгдлээс авч геометр, өөрийн материалыг чөлөөлнө (дахин барихын өмнө)
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
function clearKids(g) { for (const c of g.children.slice()) kill(c); }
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
const FM = (px, w = 700) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, xl, yl, lines, fs, bg, fg}) — канвас дээрх жижиг график
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b, fg = o.fg || "#475569";
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, sx = (v) => X0 + (v - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (v - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph); c.lineWidth = 1; c.strokeStyle = o.grid || "#e2e8f0"; c.font = F(fs, 600);
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of ticks(ya, yb, o.ny || 4)) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = fg; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of ticks(xa, xb, o.nx || 5)) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = fg; c.fillText(String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph); c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); s.pts.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1])))); c.stroke(); }
    c.setLineDash([]); if (s.dots) for (const p of s.pts) { c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) { c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath(); if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); } c.stroke(); c.setLineDash([]); }
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: o.lc || "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: o.lc || "#334155", a: "center" });
  return { sx, sy };
}
// хөлтэй самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0, scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// 2D геометр: нэгж вектор, цэгээс хэрчим хүртэлх зай, олон өнцөгт дотор эсэх, талбай, огтлолцол, хагас хавтгайгаар тайрах
const nrm2 = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
function segD(a, b, x, y) { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, t = L2 ? clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L2, 0, 1) : 0; return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); }
function pinp(P, x, y) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function pdist(P, x, y) { let d = Infinity; for (let i = 0, j = P.length - 1; i < P.length; j = i++) d = Math.min(d, segD(P[j], P[i], x, y)); return d; }
function parea(P) { let s = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) s += (P[j][0] - P[i][0]) * (P[j][1] + P[i][1]); return s / 2; }
function segX(a, b, c, d) { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; }
function selfX(P) { const n = P.length; for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; if (segX(P[i], P[(i + 1) % n], P[j], P[(j + 1) % n])) return true; } return false; }
function clipU(P, c) { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ia = a[0] >= c - 1e-9, ib = b[0] >= c - 1e-9; if (ia) o.push(a); if (ia !== ib) { const t = (c - a[0]) / (b[0] - a[0]); o.push([c, a[1] + t * (b[1] - a[1])]); } } return o; }

const MT = {};

/* ======================= cad — Параметрт CAD ======================= */
// SolidWorks-ийн уламжлал (Y дээш): хавтгай бүрийн ноорогийн тэнхлэг u, v ба хэвийн w (extrude-ийн чиглэл)
const PLN = {
  top: { n: "Дээд хавтгай (XZ)", s: "Дээд", u: [1, 0, 0], v: [0, 0, -1], w: [0, 1, 0], c: "#22c55e" },
  front: { n: "Урд хавтгай (XY)", s: "Урд", u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1], c: "#3b82f6" },
  right: { n: "Баруун хавтгай (YZ)", s: "Баруун", u: [0, 0, -1], v: [0, 1, 0], w: [1, 0, 0], c: "#ef4444" },
};
function plMat(pl, off, m) { const P = PLN[pl] || PLN.top; (m || (m = new T.Matrix4())).set(P.u[0], P.v[0], P.w[0], P.w[0] * off, P.u[1], P.v[1], P.w[1], P.w[1] * off, P.u[2], P.v[2], P.w[2], P.w[2] * off, 0, 0, 0, 1); return m; }
const SK = (pl = "top", off = 0) => ({ pl, off, v: [], cl: false, c: [] });
// шүргэгч нум: P-ээс t шүргэгчтэй Q хүрэх тойргийн нум → {c, r, a0, sw, te} (шулуун бол null)
function tarc(P, Q, t) {
  const dx = Q[0] - P[0], dy = Q[1] - P[1], nx = -t[1], ny = t[0], k = dx * nx + dy * ny, L2 = dx * dx + dy * dy;
  if (L2 < 1e-9 || Math.abs(k) < 1e-6 * Math.sqrt(L2)) return null;
  const rho = L2 / (2 * k), cx = P[0] + nx * rho, cy = P[1] + ny * rho, r = Math.abs(rho), s = Math.sign(rho);
  const a0 = Math.atan2(P[1] - cy, P[0] - cx), a1 = Math.atan2(Q[1] - cy, Q[0] - cx); let sw = a1 - a0;
  if (s > 0) { while (sw <= 1e-9) sw += TAU; } else { while (sw >= -1e-9) sw -= TAU; }
  return { c: [cx, cy], r, a0, sw, te: [-(Q[1] - cy) / r * s, (Q[0] - cx) / r * s] };
}
// ноорогийн гинж → хэрчим/нумын жагсаалт (хаалттай бол сүүлийн цэгээс эхний цэг рүү шулуун)
function skSegs(sk) {
  const V = sk.v, n = V.length, S = []; if (n < 2) return S;
  let t = null; const m = sk.cl && n >= 3 ? n : n - 1;
  for (let i = 1; i <= m; i++) {
    const p = V[i - 1], q = V[i % n], a = [p[0], p[1]], b = [q[0], q[1]];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6) continue;
    const A = i < n && q[2] ? tarc(a, b, t || nrm2(b[1] - a[1], -(b[0] - a[0]))) : null;
    if (A) { S.push({ t: "A", a, b, c: A.c, r: A.r, a0: A.a0, sw: A.sw }); t = A.te; } else { S.push({ t: "L", a, b }); t = nrm2(b[0] - a[0], b[1] - a[1]); }
  }
  return S;
}
// хаалттай гогцооны шулуун–шулуун булан бүрийг r радиустай шүргэгч нумаар солино (fillet)
function filSegs(S, r) {
  const n = S.length; if (!(r > 0) || n < 3) return S;
  const O = S.map((s) => Object.assign({}, s, { a: s.a.slice(), b: s.b.slice() })), FA = [], len = (s) => Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
  for (let j = 0; j < n; j++) {
    const i = (j + n - 1) % n, A = S[i], B = S[j]; FA[j] = null; if (A.t !== "L" || B.t !== "L") continue;
    const C = B.a, u1 = nrm2(A.a[0] - C[0], A.a[1] - C[1]), u2 = nrm2(B.b[0] - C[0], B.b[1] - C[1]), ph = Math.acos(clamp(u1[0] * u2[0] + u1[1] * u2[1], -1, 1));
    if (ph < 0.02 || ph > Math.PI - 0.02) continue;
    let td = r / Math.tan(ph / 2), r2 = r; const lim = 0.49 * Math.min(len(A), len(B)); if (td > lim) { td = lim; r2 = td * Math.tan(ph / 2); }
    O[i].b = [C[0] + u1[0] * td, C[1] + u1[1] * td]; O[j].a = [C[0] + u2[0] * td, C[1] + u2[1] * td];
    const bi = nrm2(u1[0] + u2[0], u1[1] + u2[1]), dc = r2 / Math.sin(ph / 2), cc = [C[0] + bi[0] * dc, C[1] + bi[1] * dc];
    const a0 = Math.atan2(O[i].b[1] - cc[1], O[i].b[0] - cc[0]); let sw = Math.atan2(O[j].a[1] - cc[1], O[j].a[0] - cc[0]) - a0;
    while (sw > Math.PI) sw -= TAU; while (sw < -Math.PI) sw += TAU;
    FA[j] = { t: "A", a: O[i].b, b: O[j].a, c: cc, r: r2, a0, sw };
  }
  const R = []; for (let j = 0; j < n; j++) { if (FA[j]) R.push(FA[j]); R.push(O[j]); } return R;
}
function segPts(S, closed) {
  const o = [];
  for (const s of S) { if (s.t === "L") o.push(s.a); else { const k = Math.max(2, Math.ceil(Math.abs(s.sw) / (Math.PI / 18))); for (let j = 0; j < k; j++) { const a = s.a0 + s.sw * j / k; o.push([s.c[0] + s.r * Math.cos(a), s.c[1] + s.r * Math.sin(a)]); } } }
  if (!closed && S.length) o.push(S[S.length - 1].b); return o;
}
const circPts = (c, n = 72) => Array.from({ length: n }, (_, i) => [c[0] + c[2] * Math.cos(TAU * i / n), c[1] + c[2] * Math.sin(TAU * i / n)]);
function patPts(f, h) {
  const o = [];
  if (f.k === "circ") { for (let k = 1; k < f.n; k++) { const a = TAU * k / f.n, c = Math.cos(a), s = Math.sin(a); o.push([h.u * c - h.v * s, h.u * s + h.v * c]); } }
  else for (let i = 0; i < f.n; i++) for (let j = 0; j < (f.p2 > 0 ? 2 : 1); j++) if (i || j) o.push([h.u + i * f.p1, h.v + j * f.p2]);
  return o;
}
// онцлогийн мод → биетүүд (дарааллаар: нүх, массив нь зөвхөн өмнөх биетийг огтолно; fillet нь заасан биетийн профилийн буланд)
function evalTree(Fs, upto) {
  const W = [], B = [], HL = []; upto = Math.min(upto, Fs.length - 1);
  for (let i = 0; i <= upto; i++) { const f = Fs[i];
    if (f.t === "hole") HL.push({ pl: f.pl, u: f.u, v: f.v, r: f.d / 2, at: i, src: i });
    else if (f.t === "pat") { const h = Fs[f.h]; if (!h || h.t !== "hole" || f.h >= i) { W.push(`#${i + 1} массив: эх нүх олдсонгүй`); continue; } for (const [u, v] of patPts(f, h)) HL.push({ pl: h.pl, u, v, r: h.d / 2, at: i, src: i }); } }
  for (let i = 0; i <= upto; i++) { const f = Fs[i]; if (f.t !== "ext" && f.t !== "rev") continue;
    let fr = 0; for (let j = i + 1; j <= upto; j++) if (Fs[j].t === "fil" && Fs[j].b === i) fr = Math.max(fr, Fs[j].r);
    const hs = HL.filter((h) => h.at > i), b = f.t === "ext" ? mkExt(f, fr, hs, W, i) : mkRev(f, fr, hs, W, i); if (b) B.push(b); }
  const bad = new Set(HL.filter((h) => !h.used).map((h) => h.src)); bad.forEach((s) => W.push(`#${s + 1}: нүх ямар ч биетийг огтолсонгүй (хавтгай/байрлалыг шалга)`));
  for (const b of B) b.geo.computeBoundingBox();
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i].geo.boundingBox, c = B[j].geo.boundingBox, ox = Math.min(a.max.x, c.max.x) - Math.max(a.min.x, c.min.x), oy = Math.min(a.max.y, c.max.y) - Math.max(a.min.y, c.min.y), oz = Math.min(a.max.z, c.max.z) - Math.max(a.min.z, c.min.z);
    if (ox > 0.2 && oy > 0.2 && oz > 0.2) W.push(`#${B[i].i + 1} ба #${B[j].i + 1} биет давхцаж магадгүй — масс давхар тооцогдоно`); }
  return { B, W };
}
function mkExt(f, fr, hs, W, i) {
  const sk = f.sk; let outer, inner = [];
  if (sk.cl && sk.v.length >= 3) { outer = segPts(filSegs(skSegs(sk), fr), true); inner = sk.c.slice(); }
  else if (sk.c.length) { const cs = sk.c.slice().sort((a, b) => b[2] - a[2]); outer = circPts(cs[0]); inner = cs.slice(1); }
  else { W.push(`#${i + 1} extrude: ноорог хаагдаагүй`); return null; }
  if (outer.length < 3 || Math.abs(parea(outer)) < 1) { W.push(`#${i + 1}: профилийн талбай тэг`); return null; }
  if (selfX(outer)) { W.push(`#${i + 1}: ноорог өөрөө огтлолцсон`); return null; }
  const shape = new T.Shape(outer.map((p) => new T.Vector2(p[0], p[1]))), ok = [];
  const tryHole = (u, v, r, lbl, h) => {
    if (!pinp(outer, u, v) || pdist(outer, u, v) < r + 0.3) { if (!h) W.push(`${lbl} профилоос гарсан`); return; }
    for (const q of ok) if (Math.hypot(q[0] - u, q[1] - v) < q[2] + r + 0.3) { W.push(`${lbl}: өөр нүхтэй давхцсан`); return; }
    ok.push([u, v, r]); if (h) h.used = true; const p = new T.Path(); p.absarc(u, v, r, 0, TAU, true); shape.holes.push(p);
  };
  inner.forEach((c) => tryHole(c[0], c[1], c[2], `#${i + 1} ноорогийн тойрог`));
  hs.forEach((h) => { if (h.pl === sk.pl) tryHole(h.u, h.v, h.r, `#${h.src + 1} нүх`, h); });
  const geo = new T.ExtrudeGeometry(shape, { depth: Math.max(0.1, f.d), bevelEnabled: false, curveSegments: 32 });
  geo.applyMatrix4(plMat(sk.pl, sk.off)); return { geo, i, kind: "ext", pl: sk.pl, prof: outer };
}
function mkRev(f, fr, hs, W, i) {
  const sk = f.sk; if (!(sk.cl && sk.v.length >= 3)) { W.push(`#${i + 1} revolve: хаалттай ноорог хэрэгтэй`); return null; }
  let Pp = segPts(filSegs(skSegs(sk), fr), true);
  if (selfX(Pp)) { W.push(`#${i + 1}: ноорог өөрөө огтлолцсон`); return null; }
  if (Math.min(...Pp.map((p) => p[0])) < -0.01) { W.push(`#${i + 1}: профиль эргэлтийн тэнхлэгийг давсан — u < 0 хэсгийг таслав`); Pp = clipU(Pp, 0); }
  const Pm = PLN[sk.pl], ax = Pm.v; let rb = 0;
  for (const h of hs) { const H = PLN[h.pl]; if (Math.abs(ax[0] * H.w[0] + ax[1] * H.w[1] + ax[2] * H.w[2]) < 0.999) continue;
    const d = [0, 1, 2].map((k) => H.u[k] * h.u + H.v[k] * h.v - Pm.w[k] * sk.off), dp = d[0] * ax[0] + d[1] * ax[1] + d[2] * ax[2];
    if (Math.hypot(d[0] - dp * ax[0], d[1] - dp * ax[1], d[2] - dp * ax[2]) < 0.5) { rb = Math.max(rb, h.r); h.used = true; } }
  if (rb > 0) Pp = clipU(Pp, rb);
  if (Pp.length < 3 || Math.abs(parea(Pp)) < 1) { W.push(`#${i + 1}: эргэлтийн профиль хоосон`); return null; }
  if (parea(Pp) < 0) Pp.reverse();
  const geo = new T.LatheGeometry(Pp.concat([Pp[0]]).map((p) => new T.Vector2(Math.max(0, p[0]), p[1])), 72);
  geo.applyMatrix4(plMat(sk.pl, sk.off)); return { geo, i, kind: "rev", pl: sk.pl, prof: Pp, bore: rb };
}
// массын шинж: битүү гадаргуугийн гурвалжин бүрийг эхтэй нь тетраэдр болгон нийлбэрлэнэ: V = Σ a·(b×c)/6, C = Σ V_i(a+b+c)/4 / V
function mprops(B) {
  let V = 0, x = 0, y = 0, z = 0, A = 0; const bb = new T.Box3();
  for (const b of B) {
    const p = b.geo.attributes.position.array, ix = b.geo.index ? b.geo.index.array : null, n = ix ? ix.length : p.length / 3; let v0 = 0, x0 = 0, y0 = 0, z0 = 0, a0 = 0;
    for (let k = 0; k + 2 < n; k += 3) {
      const ia = (ix ? ix[k] : k) * 3, ib = (ix ? ix[k + 1] : k + 1) * 3, ic = (ix ? ix[k + 2] : k + 2) * 3;
      const ax = p[ia], ay = p[ia + 1], az = p[ia + 2], bx = p[ib], by = p[ib + 1], bz = p[ib + 2], cx = p[ic], cy = p[ic + 1], cz = p[ic + 2];
      const v = (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;
      v0 += v; x0 += v * (ax + bx + cx) / 4; y0 += v * (ay + by + cy) / 4; z0 += v * (az + bz + cz) / 4;
      const ux = bx - ax, uy = by - ay, uz = bz - az, wx = cx - ax, wy = cy - ay, wz = cz - az; a0 += Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) / 2;
    }
    const s = v0 < 0 ? -1 : 1; b.V = v0 * s; V += v0 * s; x += x0 * s; y += y0 * s; z += z0 * s; A += a0;
    b.geo.computeBoundingBox(); bb.union(b.geo.boundingBox);
  }
  return { V, A, c: V > 1e-9 ? [x / V, y / V, z / V] : [0, 0, 0], bb: B.length ? bb : null, size: B.length ? [bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z] : [0, 0, 0] };
}
const CADT = {
  plate: { n: "Тулгуур хавтан", mat: "steel", F: () => [
    { t: "ext", d: 12, sk: { pl: "top", off: 0, v: [[-60, -40, 0], [60, -40, 0], [60, 40, 0], [-60, 40, 0]], cl: true, c: [[0, 0, 15]] } },
    { t: "fil", r: 10, b: 0 }, { t: "hole", pl: "top", off: 12, u: -50, v: -30, d: 10 }, { t: "pat", k: "lin", n: 2, p1: 100, p2: 60, h: 2 }],
    dims: ["Хавтан 120 × 80, зузаан 12", "4 босоо ирмэг R10", "Төв нүх Ø30 (ноорогт)", "4 × Ø10 нэвт, алхам 100 × 60", "Ган C45, ρ = 7850 кг/м³"] },
  flange: { n: "Фланц", mat: "al", F: () => [
    { t: "ext", d: 15, sk: { pl: "top", off: 0, v: [], cl: false, c: [[0, 0, 60], [0, 0, 15]] } },
    { t: "hole", pl: "top", off: 15, u: 45, v: 0, d: 11 }, { t: "pat", k: "circ", n: 6, p1: 0, p2: 0, h: 1 },
    { t: "rev", sk: { pl: "front", off: 0, v: [[15, 15, 0], [30, 15, 0], [30, 40, 0], [15, 40, 0]], cl: true, c: [] } }],
    dims: ["Диск Ø120 × 15", "Бүл Ø60, диск дээгүүр 25 (нийт өндөр 40)", "Төв нүх Ø30 нэвт", "6 × Ø11, PCD Ø90 (тойрог массив)", "Хөнгөн цагаан 6061, ρ = 2700"] },
  bush: { n: "Шатлалт бут", mat: "brass", F: () => [
    { t: "rev", sk: { pl: "front", off: 0, v: [[0, 0, 0], [25, 0, 0], [25, 20, 0], [18, 20, 0], [18, 60, 0], [0, 60, 0]], cl: true, c: [] } },
    { t: "fil", r: 3, b: 0 }, { t: "hole", pl: "top", off: 60, u: 0, v: 0, d: 20 }],
    dims: ["Мөр Ø50 × 20, их бие Ø36 × 40", "Нийт урт 60", "Бүх ирмэг R3 (fillet)", "Тэнхлэгийн нүх Ø20 нэвт", "Гууль, ρ = 8470"] },
};
const CMAT = { steel: ["Ган C45", 7.85, "#9aa5b4", 0.75], al: ["Хөнгөн цагаан 6061", 2.70, "#d5dbe3", 0.55], brass: ["Гууль CuZn39Pb3", 8.47, "#d6ad45", 0.8], pom: ["Полиацетал (POM)", 1.41, "#efeadf", 0.0] };
const skOK = (s) => ({ pl: PLN[s?.pl] ? s.pl : "top", off: num(s?.off, 0, -200, 200), v: (Array.isArray(s?.v) ? s.v : []).slice(0, 60).map((p) => [num(p?.[0]), num(p?.[1]), p?.[2] ? 1 : 0]), cl: !!s?.cl, c: (Array.isArray(s?.c) ? s.c : []).slice(0, 24).map((c) => [num(c?.[0]), num(c?.[1]), num(c?.[2], 5, 0.5, 500)]) });
function featOK(f) {
  if (!f) return null;
  if (f.t === "ext") return { t: "ext", d: num(f.d, 10, 0.1, 500), sk: skOK(f.sk) };
  if (f.t === "rev") return { t: "rev", sk: skOK(f.sk) };
  if (f.t === "hole") return { t: "hole", pl: PLN[f.pl] ? f.pl : "top", off: num(f.off, 0, -200, 200), u: num(f.u), v: num(f.v), d: num(f.d, 10, 0.5, 200) };
  if (f.t === "fil") return { t: "fil", r: num(f.r, 1, 0.1, 100), b: num(f.b, 0, 0, 99) | 0 };
  if (f.t === "pat") return { t: "pat", k: f.k === "lin" ? "lin" : "circ", n: num(f.n, 2, 2, 24) | 0, p1: num(f.p1, 10, -500, 500), p2: num(f.p2, 0, -500, 500), h: num(f.h, 0, 0, 99) | 0 };
  return null;
}

MT.cad = (X) => {
  const P = X.p, K = 0.025, OX = 0.9, OY = 2.5, OZ = 0.1, SZ = 180, MAXL = 1600;
  let Fs = [], draft = SK("top", 0), sel = -1, es = -1, pend = null, RES = { B: [], W: [] }, PR = mprops([]), REF = null, score = null, lastEv = null, nChk = 0;
  const cur = () => (sel >= 0 && Fs[sel] && Fs[sel].sk ? Fs[sel].sk : draft);
  /* ---- 3D: тавцан, загвар, суурь хавтгайнууд, ноорогийн тор ---- */
  const ped = X.cyl(1.75, 1.9, 0.1, "#1e293b", { r: 0.55, seg: 48 }); X.add(ped, OX, 0, OZ); X.tag(ped, "CAD-ийн 3D харагдацын тавцан (загварыг масштабаар харуулна)");
  const mdl = new T.Group(); mdl.scale.setScalar(K); X.add(mdl, OX, OY, OZ);
  const axG = new T.BufferGeometry(); axG.setAttribute("position", new T.Float32BufferAttribute([0, 0, 0, 30, 0, 0, 0, 0, 0, 0, 30, 0, 0, 0, 0, 0, 0, 30], 3)); axG.setAttribute("color", new T.Float32BufferAttribute([1, 0.2, 0.2, 1, 0.2, 0.2, 0.2, 0.9, 0.3, 0.2, 0.9, 0.3, 0.3, 0.5, 1, 0.3, 0.5, 1], 3));
  const axes = new T.LineSegments(axG, lineM(X, "#ffffff", { vc: true, dt: false })); axes.renderOrder = 7; mdl.add(axes);
  const sqG = new T.BufferGeometry(); sqG.setAttribute("position", new T.Float32BufferAttribute([-SZ / 2, -SZ / 2, 0, SZ / 2, -SZ / 2, 0, SZ / 2, SZ / 2, 0, -SZ / 2, SZ / 2, 0], 3));
  const dpl = {};
  for (const k of Object.keys(PLN)) {
    const g = new T.Group(); g.matrixAutoUpdate = false; plMat(k, 0, g.matrix); mdl.add(g);
    const m = new T.Mesh(new T.PlaneGeometry(SZ, SZ), new T.MeshBasicMaterial({ color: X.col(PLN[k].c), transparent: true, opacity: 0.09, side: T.DoubleSide, depthWrite: false, toneMapped: false })); m.renderOrder = 1; g.add(m);
    const e = new T.LineLoop(sqG, lineM(X, PLN[k].c, { op: 0.75 })); g.add(e);
    const lb = new T.Object3D(); lb.position.set(-SZ / 2 + 10, SZ / 2 - 8, 0); g.add(lb); X.label(PLN[k].s, lb);
    dpl[k] = { g, m, nm: PLN[k].n + " — дарж ноорогийн хавтгай болгоно" };
  }
  const pickPlane = (k) => () => { if (cur().v.length || cur().c.length) return; X.setParam("plane", k); I.onParam("plane", k); X.note(PLN[k].n + " сонгогдлоо"); };
  const skg = new T.Group(); skg.matrixAutoUpdate = false; mdl.add(skg);
  const [gcv, gc] = canvas(512, 512); { const s = 512 / SZ; gc.fillStyle = "rgba(15,23,42,0.55)"; gc.fillRect(0, 0, 512, 512);
    for (let mm = -90; mm <= 90; mm += 5) { const p = 256 + mm * s; gc.strokeStyle = mm % 25 === 0 ? "rgba(148,163,184,0.75)" : "rgba(100,116,139,0.38)"; gc.lineWidth = mm % 25 === 0 ? 1.6 : 1; gc.beginPath(); gc.moveTo(p, 0); gc.lineTo(p, 512); gc.moveTo(0, p); gc.lineTo(512, p); gc.stroke(); }
    gc.strokeStyle = "#f87171"; gc.lineWidth = 2.4; gc.beginPath(); gc.moveTo(0, 256); gc.lineTo(512, 256); gc.stroke(); gc.strokeStyle = "#4ade80"; gc.beginPath(); gc.moveTo(256, 0); gc.lineTo(256, 512); gc.stroke();
    txt(gc, "u", 494, 240, { f: F(20, 800), c: "#fca5a5" }); txt(gc, "v", 266, 16, { f: F(20, 800), c: "#86efac" }); }
  const gtex = ctex(gcv), grid = new T.Mesh(new T.PlaneGeometry(SZ, SZ), new T.MeshBasicMaterial({ map: gtex, transparent: true, side: T.DoubleSide, depthWrite: false, toneMapped: false })); grid.renderOrder = 2; skg.add(grid);
  X.tag(grid, "Ноорогийн тор: дарж цэг тавина (5 мм-ийн торонд, ойрын оройд барина)", () => tapGrid());
  const mkLS = (n, hex, o = {}) => { const g = dynBuf(n), l = new (o.pts ? T.Points : T.LineSegments)(g, o.pts ? new T.PointsMaterial({ color: X.col(hex), size: o.size || 9, sizeAttenuation: false, depthTest: false, transparent: true, toneMapped: false }) : lineM(X, hex, { dt: false })); l.renderOrder = o.ro || 6; l.frustumCulled = false; skg.add(l); return l; };
  const skL = mkLS(MAXL, "#fbbf24"), vxP = mkLS(140, "#f8fafc", { pts: 1, size: 8, ro: 7 }), hiL = mkLS(160, "#fb7185", { ro: 8 }), hiP = mkLS(2, "#fb7185", { pts: 1, size: 15, ro: 9 }), cuL = mkLS(160, "#38bdf8", { ro: 8 });
  const bodG = new T.Group(); mdl.add(bodG); const ghG = new T.Group(); mdl.add(ghG);
  const bm = own(X, "#9aa5b4", { m: 0.75, r: 0.35, side: 1 }), edM = lineM(X, "#0f172a", { op: 0.9 }), ghM = own(X, "#22c55e", { op: 0.22, side: 1 });
  const mon = X.monitor({ w: 5.0, h: 3.1 }); X.add(mon.g, -5.25, 0, -1.0, 0.42); X.tag(mon.g, "CAD програм: онцлогийн мод (feature tree), массын шинж, анхааруулга");
  const brd = board(X, 3.7, 2.62, { px: 1024, y: 0.7 }); X.add(brd.g, 5.45, 0, -1.25, -0.42); X.tag(brd.g, "Чертёж (зааврын зураг): загварыг үүнтэй тулгана");
  const lblM = X.label("", [OX, 0.55, OZ + 1.9], { cls: "big" });

  /* ---- ноорог зурах ---- */
  function snapUV(u, v) { const sk = cur(); let best = null, bd = 4; for (const p of sk.v) { const d = Math.hypot(p[0] - u, p[1] - v); if (d < bd) { bd = d; best = [p[0], p[1]]; } } return best || [Math.round(u / 5) * 5, Math.round(v / 5) * 5]; }
  const _pl = new T.Plane(), _n = new T.Vector3(), _p = new T.Vector3(), _q = new T.Vector3();
  function tapGrid() {
    const ray = lastEv ? X.ray(lastEv) : null; if (!ray) { addPt(+P.su, +P.sv); return; }
    skg.updateMatrixWorld(true); _n.set(0, 0, 1).transformDirection(skg.matrixWorld); _p.setFromMatrixPosition(skg.matrixWorld); _pl.setFromNormalAndCoplanarPoint(_n, _p);
    if (!ray.intersectPlane(_pl, _q)) return; skg.worldToLocal(_q);
    const [u, v] = snapUV(clamp(_q.x, -90, 90), clamp(_q.y, -90, 90)); X.setParam("su", u); X.setParam("sv", v); addPt(u, v);
  }
  const onUp = (e) => { lastEv = { clientX: e.clientX, clientY: e.clientY }; }; window.addEventListener("pointerup", onUp, true);
  function addPt(u, v) {
    const sk = cur(), tool = P.tool, n = sk.v.length;
    if (sel >= 0 && !Fs[sel]?.sk) { sel = -1; }
    if (tool === "sel") { selNear(u, v); return; }
    if (tool === "line" || tool === "arc") {
      if (sk.cl) { X.note("Ноорог хаалттай — «Шинэ ноорог» эсвэл «Буцаах»-аар үргэлжлүүлнэ үү", true); return; }
      if (n >= 3 && Math.hypot(u - sk.v[0][0], v - sk.v[0][1]) < 0.6) { sk.cl = true; X.note("Ноорог хаагдлаа"); changed(); return; }
      if (n && Math.hypot(u - sk.v[n - 1][0], v - sk.v[n - 1][1]) < 0.6) return;
      if (n >= 60) { X.note("Нэг ноорогт 60 хүртэл цэг", true); return; }
      sk.v.push([u, v, tool === "arc" && n > 0 ? 1 : 0]); es = -1;
    } else if (tool === "circle") {
      if (!pend) { pend = [u, v]; X.note("Төв тавигдлаа — одоо тойргийн нэг цэгийг заана уу"); drawSketch(); return; }
      const r = Math.hypot(u - pend[0], v - pend[1]); if (r < 1) { X.note("Радиус хэт бага", true); return; }
      if (sk.c.length >= 24) { X.note("Нэг ноорогт 24 хүртэл тойрог", true); return; }
      sk.c.push([pend[0], pend[1], +r.toFixed(2)]); pend = null; es = -1;
    } else if (tool === "rect") {
      if (!pend) { pend = [u, v]; X.note("Эхний булан — одоо эсрэг буланг заана уу"); drawSketch(); return; }
      if (Math.abs(u - pend[0]) < 1 || Math.abs(v - pend[1]) < 1) { X.note("Тэгш өнцөгтийн тал хэт богино", true); return; }
      sk.v = [[pend[0], pend[1], 0], [u, pend[1], 0], [u, v, 0], [pend[0], v, 0]]; sk.cl = true; pend = null; es = -1;
    }
    X.step(1); changed();
  }
  function selNear(u, v) {
    const sk = cur(); let bi = -1, bd = 8;
    sk.v.forEach((p, i) => { const d = Math.hypot(p[0] - u, p[1] - v); if (d < bd) { bd = d; bi = i; } });
    sk.c.forEach((c, i) => { const d = Math.min(Math.hypot(c[0] - u, c[1] - v), Math.abs(Math.hypot(c[0] - u, c[1] - v) - c[2])); if (d < bd) { bd = d; bi = sk.v.length + i; } });
    es = bi; syncDim(); drawSketch(); drawMon(); if (bi < 0) X.note("Ойрхон орой/тойрог олдсонгүй");
  }
  function entVal() {
    const sk = cur(), nv = sk.v.length;
    if (es >= 0 && es < nv) { const p = sk.v[es], q = es > 0 ? sk.v[es - 1] : sk.cl ? sk.v[nv - 1] : null; return { k: "v", p, len: q ? Math.hypot(p[0] - q[0], p[1] - q[1]) : null }; }
    if (es >= nv && es < nv + sk.c.length) return { k: "c", c: sk.c[es - nv] };
    return null;
  }
  function syncDim() {
    const e = entVal(); if (!e) return;
    if (e.k === "v") { X.setParam("su", e.p[0]); X.setParam("sv", e.p[1]); if (e.len) X.setParam("dimv", +clamp(e.len, 1, 200).toFixed(1)); }
    else { X.setParam("su", e.c[0]); X.setParam("sv", e.c[1]); X.setParam("dimv", +clamp(e.c[2] * 2, 1, 200).toFixed(1)); }
  }
  function changed() { if (sel >= 0) regen(); else { drawSketch(); drawMon(); } }
  /* ---- сэргээн тооцох (regen) ---- */
  function regen() {
    clearKids(bodG); RES = evalTree(Fs, Fs.length - 1);
    for (const b of RES.B) { bodG.add(new T.Mesh(b.geo, bm)); bodG.add(new T.LineSegments(new T.EdgesGeometry(b.geo, 25), edM)); }
    shadow(bodG); PR = mprops(RES.B);
    RES.edgesU = RES.B.map((b) => { const eg = new T.EdgesGeometry(b.geo, 20), a = Float32Array.from(eg.attributes.position.array); eg.dispose(); return a; });
    const seq = []; for (let k = 0; k < Fs.length; k++) { if (k === Fs.length - 1) { seq.push([k + 1, PR.V / 1000]); break; } const r = evalTree(Fs, k); seq.push([k + 1, mprops(r.B).V / 1000]); r.B.forEach((b) => b.geo.dispose()); }
    X.plotSet(0, seq); score = null; drawSketch(); drawMon(); drawBoard();
  }
  function buildRef() {
    clearKids(ghG); if (REF) REF.B.forEach((b) => b.geo.dispose());
    const t = CADT[P.task] || CADT.plate, Fr = t.F(), R = evalTree(Fr, Fr.length - 1), pr = mprops(R.B), seq = [];
    for (let k = 0; k < Fr.length; k++) { const r = evalTree(Fr, k); seq.push([k + 1, mprops(r.B).V / 1000]); r.B.forEach((b) => b.geo.dispose()); }
    R.B.forEach((b) => ghG.add(new T.Mesh(b.geo.clone(), ghM)));
    const edges = R.B.map((b) => { const eg = new T.EdgesGeometry(b.geo, 20), a = Float32Array.from(eg.attributes.position.array); eg.dispose(); return a; });
    REF = { t, F: Fr, B: R.B, pr, seq, edges }; ghG.visible = !!P.ghost; X.plotSet(1, seq);
  }
  /* ---- харагдац: ноорог, монитор, чертёж ---- */
  function drawSketch() {
    const sk = cur(), on = sel < 0 || !!(Fs[sel] && Fs[sel].sk), empty = !sk.v.length && !sk.c.length;
    skg.visible = on; plMat(sk.pl, sk.off, skg.matrix); skg.matrixWorldNeedsUpdate = true;
    for (const k in dpl) { const act = on && k === sk.pl, m = dpl[k].m; m.visible = !act || Math.abs(sk.off) > 0.5; const pk = !act && (empty || !on); m.userData.tag = pk ? dpl[k].nm : undefined; m.userData.pick = pk ? pickPlane(k) : undefined; }
    if (!on) return;
    const put = (L, arr, list) => { const a = L.geometry.attributes.position.array, n = Math.min(list.length, a.length / 3); for (let i = 0; i < n; i++) { a[i * 3] = list[i][0]; a[i * 3 + 1] = list[i][1]; a[i * 3 + 2] = 0.3; } L.geometry.attributes.position.needsUpdate = true; L.geometry.setDrawRange(0, n - (L.isPoints ? 0 : n % 2)); };
    const segL = [], arcL = (c, r, a0, sw, o) => { const k = Math.max(4, Math.ceil(Math.abs(sw) / (Math.PI / 24))); for (let j = 0; j < k; j++) { const a = a0 + sw * j / k, b = a0 + sw * (j + 1) / k; o.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)], [c[0] + r * Math.cos(b), c[1] + r * Math.sin(b)]); } };
    const S = skSegs(sk); for (const s of S) { if (s.t === "L") segL.push(s.a, s.b); else arcL(s.c, s.r, s.a0, s.sw, segL); }
    for (const c of sk.c) arcL([c[0], c[1]], c[2], 0, TAU, segL);
    put(skL, 0, segL); put(vxP, 0, sk.v.map((p) => p).concat(sk.c.map((c) => [c[0], c[1]])));
    const hi = [], e = entVal(); let hp = [];
    if (e?.k === "v") { hp = [e.p]; const i = es; if (i > 0 || sk.cl) { const s = S.find((q) => Math.hypot(q.b[0] - e.p[0], q.b[1] - e.p[1]) < 1e-6); if (s) { if (s.t === "L") hi.push(s.a, s.b); else arcL(s.c, s.r, s.a0, s.sw, hi); } } }
    else if (e?.k === "c") { hp = [[e.c[0], e.c[1]]]; arcL([e.c[0], e.c[1]], e.c[2], 0, TAU, hi); }
    put(hiL, 0, hi); put(hiP, 0, hp);
    const cu = [], u = +P.su, v = +P.sv; cu.push([u - 5, v], [u + 5, v], [u, v - 5], [u, v + 5]);
    if (pend) { cu.push([pend[0] - 3, pend[1] - 3], [pend[0] + 3, pend[1] + 3], [pend[0] - 3, pend[1] + 3], [pend[0] + 3, pend[1] - 3]);
      if (P.tool === "circle") arcL(pend, Math.max(0.5, Math.hypot(u - pend[0], v - pend[1])), 0, TAU, cu);
      else if (P.tool === "rect") cu.push(pend, [u, pend[1]], [u, pend[1]], [u, v], [u, v], [pend[0], v], [pend[0], v], pend); }
    put(cuL, 0, cu);
  }
  const FNAME = (f) => f.t === "ext" ? `Extrude ${nf(f.d, 1)} мм · ${PLN[f.sk.pl].s}${f.sk.off ? (f.sk.off > 0 ? " +" : " ") + f.sk.off : ""}` : f.t === "rev" ? `Revolve 360° · ${PLN[f.sk.pl].s}` : f.t === "hole" ? `Нүх Ø${nf(f.d, 1)} · (${f.u}; ${f.v}) ${PLN[f.pl].s}` : f.t === "fil" ? `Fillet R${nf(f.r, 1)} → #${f.b + 1}` : `Массив ${f.k === "circ" ? "тойрог" : "шугаман"} ×${f.n}${f.k === "lin" ? ` (${f.p1}; ${f.p2})` : ""} → #${f.h + 1}`;
  const FICO = { ext: ["▣", "#60a5fa"], rev: ["◉", "#a78bfa"], hole: ["◎", "#fbbf24"], fil: ["◠", "#34d399"], pat: ["⁂", "#f472b6"] };
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, m = CMAT[P.mat] || CMAT.steel, sk = cur();
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); c.fillStyle = "#1e293b"; c.fillRect(0, 0, W, 46);
    txt(c, "SurgaltCAD — " + (CADT[P.task] || CADT.plate).n, 18, 23, { f: F(22, 800), c: "#e2e8f0" }); txt(c, m[0], W - 18, 23, { f: F(18, 700), c: "#93c5fd", a: "right" });
    c.fillStyle = "#111a2e"; c.fillRect(10, 56, 520, H - 66); txt(c, "Онцлогийн мод", 24, 78, { f: F(19, 800), c: "#94a3b8" });
    txt(c, "⌖ Эх, 3 суурь хавтгай", 24, 110, { f: F(18, 600), c: "#cbd5e1" });
    const rowH = 34, y0 = 142, maxR = Math.floor((H - y0 - 50) / rowH), st = Math.max(0, Fs.length + 1 - maxR);
    for (let i = st; i < Fs.length; i++) { const y = y0 + (i - st) * rowH, f = Fs[i], ic = FICO[f.t];
      if (i === sel) { c.fillStyle = "#1d4ed8"; rr(c, 16, y - 15, 506, 30, 6); c.fill(); }
      txt(c, `${i + 1}`, 28, y, { f: F(17, 700), c: "#64748b" }); txt(c, ic[0], 56, y, { f: F(20, 800), c: ic[1] }); txt(c, FNAME(f), 84, y, { f: F(18, 600), c: "#e2e8f0" }); }
    const yd = y0 + (Fs.length - st) * rowH; if (sel < 0) { c.fillStyle = "#334155"; rr(c, 16, yd - 15, 506, 30, 6); c.fill(); }
    txt(c, `✎ Ноорог (${PLN[draft.pl].s}${draft.off ? " " + draft.off : ""}): ${draft.v.length} орой, ${draft.c.length} тойрог${draft.cl ? ", хаалттай" : ""}`, 28, yd, { f: F(17, 700), c: "#fbbf24" });
    const x1 = 548; c.fillStyle = "#111a2e"; c.fillRect(x1, 56, W - x1 - 10, 300); txt(c, "Массын шинж (тетраэдрийн нийлбэр)", x1 + 14, 78, { f: F(19, 800), c: "#94a3b8" });
    const V = PR.V, rows = [["Эзлэхүүн V", nf(V / 1000, 2) + " см³"], ["Гадаргуу A", nf(PR.A / 100, 1) + " см²"], ["Масс m", nf(V * m[1] / 1000, 1) + " г"], ["Хүндийн төв x; y; z", PR.V ? PR.c.map((q) => nf(q, 2)).join("; ") + " мм" : "—"], ["Хайрцаг", PR.V ? PR.size.map((q) => nf(q, 1)).join(" × ") + " мм" : "—"], ["Биет / онцлог", `${RES.B.length} / ${Fs.length}`]];
    rows.forEach(([a, b], i) => { txt(c, a, x1 + 14, 112 + i * 38, { f: F(18, 600), c: "#94a3b8" }); txt(c, b, W - 24, 112 + i * 38, { f: FM(19, 700), c: "#7dffb2", a: "right" }); });
    c.fillStyle = "#111a2e"; c.fillRect(x1, 366, W - x1 - 10, H - 376);
    const e = entVal(), tl = { line: "Шугам", arc: "Шүргэгч нум", circle: "Тойрог", rect: "Тэгш өнцөгт", sel: "Сонгох / хэмжээс" }[P.tool] || "";
    txt(c, `Хэрэгсэл: ${tl} · ${PLN[sk.pl].s} хавтгай${sk.off ? `, офсет ${sk.off} мм` : ""}`, x1 + 14, 390, { f: F(17, 700), c: "#38bdf8" });
    txt(c, e ? (e.k === "v" ? `Сонгосон орой (${nf(e.p[0], 1)}; ${nf(e.p[1], 1)})${e.len ? ` · хэрчим ${nf(e.len, 2)} мм` : ""}` : `Сонгосон тойрог Ø${nf(e.c[2] * 2, 2)} (${nf(e.c[0], 1)}; ${nf(e.c[1], 1)})`) : `Курсор (${nf(+P.su, 1)}; ${nf(+P.sv, 1)}) мм`, x1 + 14, 420, { f: F(17, 600), c: "#e2e8f0" });
    const ws = RES.W.slice(-4); ws.forEach((w, i) => txt(c, "⚠ " + w.slice(0, 52), x1 + 14, 456 + i * 30, { f: F(16, 600), c: "#fca5a5" }));
    if (!ws.length) txt(c, "✓ Онцлогийн мод алдаагүй", x1 + 14, 456, { f: F(17, 700), c: "#86efac" });
    mon.refresh(); setL(lblM, PR.V ? `V = ${nf(V / 1000, 2)} см³ · m = ${nf(V * m[1] / 1000, 0)} г` : "Биет алга");
  }
  function drawBoard() {
    if (!REF) return;
    brd.scr.set((c, W, H) => {
      c.fillStyle = "#fdfcf7"; c.fillRect(0, 0, W, H); c.strokeStyle = "#0f172a"; c.lineWidth = 3; c.strokeRect(14, 14, W - 28, H - 28);
      const bb = REF.pr.bb, ub = PR.bb, mnx = Math.min(bb.min.x, ub ? ub.min.x : 1e9), mxx = Math.max(bb.max.x, ub ? ub.max.x : -1e9);
      const vw = 330, vh = 300, sx = mxx - mnx || 1, sTop = Math.min(vw / sx, vh / ((bb.max.z - bb.min.z) || 1)) * 0.82, sFr = Math.min(vw / sx, vh / ((bb.max.y - bb.min.y) || 1)) * 0.82, sc = Math.min(sTop, sFr);
      const views = [{ n: "Дээрээс харах", cx: 210, cy: 250, f: (x, y, z) => [x, -z] }, { n: "Урдаас харах", cx: 210 + 380, cy: 250, f: (x, y, z) => [x, y - (bb.min.y + bb.max.y) / 2] }];
      const cxm = (mnx + mxx) / 2, czm = -(bb.min.z + bb.max.z) / 2;
      for (const V of views) {
        txt(c, V.n, V.cx, 62, { f: F(20, 800), c: "#334155", a: "center" });
        c.setLineDash([12, 5, 3, 5]); c.strokeStyle = "#94a3b8"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(V.cx - vw / 2, V.cy); c.lineTo(V.cx + vw / 2, V.cy); c.moveTo(V.cx, V.cy - vh / 2); c.lineTo(V.cx, V.cy + vh / 2); c.stroke(); c.setLineDash([]);
        const draw = (arrs, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (const a of arrs) for (let i = 0; i + 5 < a.length; i += 6) { const p = V.f(a[i], a[i + 1], a[i + 2]), q = V.f(a[i + 3], a[i + 4], a[i + 5]), o = V === views[0] ? czm : 0; c.moveTo(V.cx + (p[0] - cxm) * sc, V.cy - (p[1] - o) * sc); c.lineTo(V.cx + (q[0] - cxm) * sc, V.cy - (q[1] - o) * sc); } c.stroke(); };
        const outline = (B, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; for (const b of B) { const g = b.geo.boundingBox; if (!g) continue;
          if (b.kind === "rev" && b.pl !== "top") { const yc = (bb.min.y + bb.max.y) / 2; for (const s of [1, -1]) { c.beginPath(); b.prof.forEach((p, i) => { const X0 = V.cx + (s * p[0] - cxm) * sc, Y0 = V.cy - (p[1] - yc) * sc; i ? c.lineTo(X0, Y0) : c.moveTo(X0, Y0); }); c.closePath(); c.stroke(); } }
          else { c.strokeRect(V.cx + (g.min.x - cxm) * sc, V.cy - (g.max.y - (bb.min.y + bb.max.y) / 2) * sc, (g.max.x - g.min.x) * sc, (g.max.y - g.min.y) * sc); } } };
        if (V === views[0]) { draw(REF.edges, "#0f172a", 2.2); if (RES.B.length) draw(RES.edgesU || [], "rgba(37,99,235,0.85)", 1.6); }
        else { outline(REF.B, "#0f172a", 2.2); if (RES.B.length) outline(RES.B, "rgba(37,99,235,0.85)", 1.6); }
      }
      const tb = 444; c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.strokeRect(24, tb, W - 48, H - tb - 24);
      REF.t.dims.forEach((d, i) => txt(c, "• " + d, 40, tb + 30 + i * 30, { f: F(19, 700), c: "#0f172a" }));
      txt(c, `${REF.t.n} · V = ${nf(REF.pr.V / 1000, 2)} см³ (жишиг)`, W - 40, tb + 30, { f: F(19, 800), c: "#0f172a", a: "right" });
      txt(c, "хар — чертёж, цэнхэр — таны загвар", W - 40, tb + 62, { f: F(17, 600), c: "#2563eb", a: "right" });
      if (score != null) txt(c, `Оноо: ${score} / 100`, W - 40, tb + 104, { f: F(30, 800), c: score >= 85 ? "#15803d" : score >= 60 ? "#b45309" : "#b91c1c", a: "right" });
    });
  }
  /* ---- онцлог нэмэх ---- */
  function validProfile(sk, rev) { return sk.cl && sk.v.length >= 3 || (!rev && sk.c.length > 0); }
  function addBody(kind) {
    if (sel >= 0) { sel = -1; es = -1; }
    const sk = draft;
    if (!validProfile(sk, kind === "rev")) { X.note(kind === "rev" ? "Revolve-д хаалттай ноорог (u ≥ 0 талд) хэрэгтэй" : "Extrude-д хаалттай ноорог эсвэл тойрог хэрэгтэй", true); return; }
    if (Fs.length >= 16) { X.note("Онцлогийн тоо 16 хүртэл", true); return; }
    Fs.push(kind === "ext" ? { t: "ext", d: +P.ext, sk } : { t: "rev", sk }); sel = -1; draft = SK(P.plane, +P.off); es = -1; pend = null;
    X.step(3); regen(); if (RES.W.length) X.note(RES.W[RES.W.length - 1], true);
  }
  const lastIdx = (pred) => { for (let i = Fs.length - 1; i >= 0; i--) if (pred(Fs[i])) return i; return -1; };
  function delFeat(i) {
    const dead = new Set([i]); Fs.forEach((f, j) => { if ((f.t === "fil" && f.b === i) || (f.t === "pat" && f.h === i)) dead.add(j); });
    const map = []; let k = 0; Fs.forEach((f, j) => { map[j] = dead.has(j) ? -1 : k++; });
    Fs = Fs.filter((f, j) => !dead.has(j)).map((f) => { if (f.t === "fil") f.b = map[f.b]; if (f.t === "pat") f.h = map[f.h]; return f; });
    return dead.size;
  }
  function loadSel() {
    const f = Fs[sel]; if (!f) return;
    if (f.sk) { X.setParam("plane", f.sk.pl); X.setParam("off", f.sk.off); if (f.t === "ext") X.setParam("ext", f.d); }
    if (f.t === "hole") { X.setParam("plane", f.pl); X.setParam("off", f.off); X.setParam("su", f.u); X.setParam("sv", f.v); X.setParam("hd", f.d); }
    if (f.t === "fil") X.setParam("fr", f.r);
    if (f.t === "pat") { X.setParam("pt", f.k); X.setParam("pn", f.n); X.setParam("pp1", f.p1); X.setParam("pp2", f.p2); }
  }
  function check() {
    if (!RES.B.length) { X.note("Биет алга — эхлээд extrude эсвэл revolve хийнэ үү", true); return; }
    const R = REF.pr, U = PR, eV = Math.abs(U.V / R.V - 1) * 100, eA = Math.abs(U.A / R.A - 1) * 100, dc = Math.hypot(U.c[0] - R.c[0], U.c[1] - R.c[1], U.c[2] - R.c[2]);
    const sorted = (s) => s.slice().sort((a, b) => b - a), su = sorted(U.size), sr = sorted(R.size), dd = su.map((v, i) => v - sr[i]);
    const lin = (e, ok, bad) => clamp(1 - (e - ok) / (bad - ok), 0, 1);
    const sV = 30 * lin(eV, 0.3, 8), sA = 15 * lin(eA, 0.5, 10), sC = 20 * lin(dc, 0.2, 5), sB = dd.reduce((s, d) => s + 10 * lin(Math.abs(d), 0.1, 3), 0), sM = P.mat === REF.t.mat ? 5 : 0;
    score = Math.round(sV + sA + sC + sB + sM); nChk++;
    const m = CMAT[P.mat] || CMAT.steel, rm = CMAT[REF.t.mat], tr = (n, a, b, s, mx) => [n, a, b, `${Math.round(s)}/${mx}`];
    X.result(`<b>Чертёжтэй тулгалт (${esc(REF.t.n)}): ${score}/100.</b>` + tbl(["", "Загвар", "Чертёж", "Оноо"], [
      tr(`V, см³ (Δ ${nf(eV, 2)} %)`, nf(U.V / 1000, 2), nf(R.V / 1000, 2), sV, 30), tr(`A, см² (Δ ${nf(eA, 2)} %)`, nf(U.A / 100, 1), nf(R.A / 100, 1), sA, 15),
      tr(`Хүндийн төв, мм (Δ ${nf(dc, 2)})`, U.c.map((q) => nf(q, 1)).join("; "), R.c.map((q) => nf(q, 1)).join("; "), sC, 20),
      tr("Хэмжээс, мм", su.map((q) => nf(q, 1)).join(" × "), sr.map((q) => nf(q, 1)).join(" × "), sB, 30), tr("Материал", esc(m[0]), esc(rm[0]), sM, 5)]) +
      (score >= 85 ? "Загвар чертёжид нийцэж байна. Онцлогийн параметрийг өөрчилж (жишээ нь extrude-ийн гүн) мод бүхэлдээ дахин тооцогдохыг ажиглаарай." : "Зөрүүтэй мөрүүдийг хар: эзлэхүүн зөрвөл профиль/гүн, хүндийн төв зөрвөл байрлал, гадаргуу зөрвөл нүх, fillet дутуу байж болно.") + (RES.W.length ? `<br>⚠ ${esc(RES.W[0])}` : ""));
    X.row([REF.t.n, +(U.V / 1000).toFixed(2), +(U.V * m[1] / 1000).toFixed(1), U.c.map((q) => nf(q, 1)).join("; "), su.map((q) => nf(q, 1)).join("×"), nf(eV, 2), score]);
    X.step(6); drawBoard();
  }

  const I = {
    title: "Параметрт CAD: ноорог → онцлог → массын шинж → чертёжтэй тулгах",
    goal: "Суурь хавтгай сонгож <b>ноорог</b> (шугам, шүргэгч нум, тойрог, тэгш өнцөгт) зурж, оройн координат ба хэрчмийн уртаар <b>хэмжээс</b> өгөх; extrude, revolve, нүх, fillet, массив онцлогоор эд анги загварчилж, <b>онцлогийн мод</b>-ны параметрийг өөрчлөхөд загвар дарааллаараа дахин тооцогдохыг ажиглах; эзлэхүүн, гадаргуу, масс, хүндийн төвийг <b>тетраэдрийн нийлбэрээр</b> тодорхойлж чертёжтэй тулгах.",
    kit: ["CAD ажлын байр: 3 суурь хавтгай, 5 мм-ийн ноорогийн тор, онцлогийн мод", "Чертёж: тулгуур хавтан, фланц, шатлалт бут", "Материалын сан: ган C45, хөнгөн цагаан 6061, гууль, POM"],
    theory: "<p><b>Параметрт загвар:</b> эд анги = онцлогийн дараалал (feature tree). Онцлог бүр өмнөх үр дүн дээр ажиллана: ноорог → <b>extrude</b> (профилийг хэвийн дагуу h-ээр түлхэх), <b>revolve</b> (профилийг хавтгайн v тэнхлэгийг тойруулах), <b>нүх</b> (дараах биш, <i>өмнөх</i> биетийг нэвт огтолно), <b>fillet</b> (профилийн шулуун–шулуун буланг R радиустай шүргэгч нумаар солих: шүргэлтийн зай t = R/tan(φ/2), φ — булангийн өнцөг), <b>массив</b> (тойрог: θ_k = 2πk/n; шугаман: алхам p₁, p₂). Параметр өөрчлөгдөхөд мод дээрээс доош дахин тооцогдоно.</p>" +
      "<p><b>Шүргэгч нум:</b> өмнөх хэрчмийн чиглэл t-тэй шүргэлцэн P-ээс Q руу: ρ = |PQ|²/(2·(PQ·n)), n — t-ийн зүүн хэвийн; төв C = P + ρ·n.</p>" +
      "<p><b>Массын шинж</b> (битүү гурвалжин тор): V = Σ a·(b×c)/6, хүндийн төв C = Σ V<sub>i</sub>(a+b+c)/4 / V (дивергенцийн теорем); гадаргуу A = Σ |(b−a)×(c−a)|/2; m = ρ·V. Revolve-ийн хувьд Паппус–Гульдины теоремтой тулгаж болно: V = 2π·r̄·A<sub>профиль</sub>.</p>" +
      "<p><b>Оноо:</b> V (30), гадаргуу (15), хүндийн төв (20), гурван хэмжээс (30), материал (5). ISO 128 — техникийн зургийн дүрслэл, ISO 129-1 — хэмжээс тавих; ISO 16792 — 3D загварын (MBD) өгөгдөл.</p>",
    safety: "Компьютерийн ажлын байр: дэлгэцийн дээд ирмэг нүдний түвшинд, 50–70 см зайд; 45–60 мин тутамд 5–10 мин завсарлага (20-20-20 дүрэм); гар, бугуйн байрлалыг тэгш барих. Загварын файлыг хувилбартайгаар хадгалах.",
    steps: ["Даалгавар, материалыг сонгож чертёжийг уншина", "Хавтгай сонгож ноорог зурна (шугам, нум, тойрог, тэгш өнцөгт)", "Сонгох хэрэгслээр орой/тойргийг сонгож хэмжээс өгнө", "Extrude эсвэл revolve-оор биет үүсгэнэ", "Нүх, fillet, массив нэмнэ", "Онцлог сонгож параметрийг өөрчлөн дахин тооцогдохыг ажиглана", "Чертёжтэй тулгаж оноо авна"],
    params: [
      { k: "task", n: "Даалгавар (чертёж)", opts: [["plate", "Тулгуур хавтан 120×80×12"], ["flange", "Фланц Ø120, бүлтэй"], ["bush", "Шатлалт бут Ø50/Ø36"]], v: "plate" },
      { k: "mat", n: "Материал", opts: Object.entries(CMAT).map(([k, m]) => [k, `${m[0]} (${m[1]} г/см³)`]), v: "steel" },
      { k: "plane", n: "Ноорогийн хавтгай", opts: Object.entries(PLN).map(([k, p]) => [k, p.n]), v: "top" },
      { k: "off", n: "Хавтгайн офсет", u: "мм", min: -60, max: 60, step: 1, v: 0 },
      { k: "tool", n: "Ноорогийн хэрэгсэл", opts: [["line", "Шугам (дарааллаар)"], ["arc", "Шүргэгч нум"], ["circle", "Тойрог (төв, цэг)"], ["rect", "Тэгш өнцөгт (2 булан)"], ["sel", "Сонгох / хэмжээс"]], v: "rect" },
      { k: "su", n: "Курсор / сонгосон u", u: "мм", min: -90, max: 90, step: 0.5, v: -60 },
      { k: "sv", n: "Курсор / сонгосон v", u: "мм", min: -90, max: 90, step: 0.5, v: -40 },
      { k: "dimv", n: "Хэмжээс (хэрчмийн урт / тойргийн Ø)", u: "мм", min: 1, max: 200, step: 0.5, v: 30 },
      { k: "ext", n: "Extrude-ийн гүн", u: "мм", min: 1, max: 80, step: 0.5, v: 12 },
      { k: "hd", n: "Нүхний диаметр", u: "мм", min: 2, max: 60, step: 0.5, v: 10 },
      { k: "fr", n: "Fillet-ийн радиус", u: "мм", min: 0.5, max: 30, step: 0.5, v: 10 },
      { k: "pt", n: "Массивын төрөл", opts: [["lin", "Шугаман (n × 2 мөр)"], ["circ", "Тойрог (эхийг тойруулан)"]], v: "lin" },
      { k: "pn", n: "Массивын тоо n", min: 2, max: 12, step: 1, v: 2 },
      { k: "pp1", n: "Алхам p₁ (u)", u: "мм", min: 5, max: 160, step: 1, v: 100 },
      { k: "pp2", n: "Алхам p₂ (v, 0 — нэг мөр)", u: "мм", min: 0, max: 120, step: 1, v: 60 },
      { k: "ghost", n: "Чертёжийн жишиг загварыг давхарлах", bool: true, v: false },
    ],
    actions: [{ k: "pt", n: "Курсорт цэг тавих", icon: "plus", pri: true }, { k: "close", n: "Ноорог хаах", icon: "check" }, { k: "dim", n: "Дараагийн элемент сонгох", icon: "shuffle" },
      { k: "ext", n: "Extrude", icon: "play" }, { k: "rev", n: "Revolve", icon: "reset" }, { k: "hole", n: "Нүх (курсорын цэгт)", icon: "drop" }, { k: "fil", n: "Fillet", icon: "check" }, { k: "pat", n: "Массив", icon: "shuffle" },
      { k: "sel", n: "Онцлогийн мод: дараагийнх", icon: "eye" }, { k: "del", n: "Буцаах / устгах", icon: "stop" }, { k: "new", n: "Шинэ ноорог", icon: "plus" }, { k: "chk", n: "Чертёжтэй тулгах", icon: "rec" }],
    chart: { x: "Онцлогийн дугаар", y: "V, см³", type: "both", series: [{ n: "Таны загвар", c: "#2563eb" }, { n: "Чертёж (жишиг)", c: "#16a34a" }] },
    cols: ["Даалгавар", "V, см³", "m, г", "Хүндийн төв, мм", "Хэмжээс, мм", "ΔV, %", "Оноо"],
    view: { pos: [3.2, 5.3, 10.2], target: [0.5, 2.3, 0] },
    reset() { Fs = []; draft = SK(P.plane, +P.off); sel = -1; es = -1; pend = null; score = null; nChk = 0; buildRef(); X.result(null); bm.color.copy(X.col((CMAT[P.mat] || CMAT.steel)[2])); bm.metalness = (CMAT[P.mat] || CMAT.steel)[3]; regen(); },
    onParam(k) {
      const sk = cur(), f = Fs[sel];
      if (k === "task") { Fs = []; draft = SK(P.plane, +P.off); sel = -1; es = -1; pend = null; buildRef(); X.result(null); regen(); X.step(0); return; }
      if (k === "mat") { const m = CMAT[P.mat] || CMAT.steel; bm.color.copy(X.col(m[2])); bm.metalness = m[3]; drawMon(); X.step(0); return; }
      if (k === "ghost") { ghG.visible = !!P.ghost; return; }
      if (k === "plane" || k === "off") { if (f && f.t === "hole") { f.pl = P.plane; f.off = +P.off; regen(); return; } sk.pl = PLN[P.plane] ? P.plane : "top"; sk.off = +P.off; pend = null; changed(); return; }
      if (k === "tool") { pend = null; if (P.tool !== "sel") es = -1; drawSketch(); drawMon(); return; }
      if (k === "su" || k === "sv") {
        const e = P.tool === "sel" ? entVal() : null, val = +P[k], ix = k === "su" ? 0 : 1;
        if (e?.k === "v") { e.p[ix] = val; X.step(2); changed(); return; }
        if (e?.k === "c") { e.c[ix] = val; X.step(2); changed(); return; }
        if (f && f.t === "hole") { f[k === "su" ? "u" : "v"] = val; X.step(5); regen(); return; }
        drawSketch(); drawMon(); return;
      }
      if (k === "dimv") { const e = P.tool === "sel" ? entVal() : null, d = +P.dimv;
        if (e?.k === "c") { e.c[2] = d / 2; X.step(2); changed(); }
        else if (e?.k === "v" && e.len > 1e-6) { const nv = sk.v.length, q = es > 0 ? sk.v[es - 1] : sk.v[nv - 1], s = d / e.len; e.p[0] = +(q[0] + (e.p[0] - q[0]) * s).toFixed(3); e.p[1] = +(q[1] + (e.p[1] - q[1]) * s).toFixed(3); X.step(2); changed(); }
        return; }
      if (k === "ext" && f?.t === "ext") { f.d = +P.ext; X.step(5); regen(); return; }
      if (k === "hd" && f?.t === "hole") { f.d = +P.hd; X.step(5); regen(); return; }
      if (k === "fr" && f?.t === "fil") { f.r = +P.fr; X.step(5); regen(); return; }
      if ((k === "pt" || k === "pn" || k === "pp1" || k === "pp2") && f?.t === "pat") { f.k = P.pt; f.n = +P.pn; f.p1 = +P.pp1; f.p2 = +P.pp2; X.step(5); regen(); return; }
    },
    onAction(k) {
      if (k === "pt") addPt(+P.su, +P.sv);
      else if (k === "close") { const sk = cur(); if (sk.v.length < 3) { X.note("Хаахад дор хаяж 3 орой хэрэгтэй", true); return; } if (sk.cl) { X.note("Ноорог аль хэдийн хаалттай"); return; } sk.cl = true; X.step(1); changed(); }
      else if (k === "dim") { const sk = cur(), n = sk.v.length + sk.c.length; if (!n) { X.note("Ноорогт элемент алга", true); return; } es = es + 1 >= n ? -1 : es + 1; if (P.tool !== "sel") X.setParam("tool", "sel"); syncDim(); drawSketch(); drawMon(); }
      else if (k === "ext" || k === "rev") addBody(k);
      else if (k === "hole") {
        if (!Fs.some((f) => f.sk)) { X.note("Нүх гаргах биет алга — эхлээд extrude/revolve", true); return; }
        Fs.push({ t: "hole", pl: P.plane, off: +P.off, u: +P.su, v: +P.sv, d: +P.hd }); sel = -1; es = -1; X.step(4); regen();
        if (RES.W.length && /нүх/.test(RES.W[RES.W.length - 1])) X.note(RES.W[RES.W.length - 1], true);
      } else if (k === "fil") {
        const b = sel >= 0 && Fs[sel]?.sk ? sel : lastIdx((f) => !!f.sk); if (b < 0) { X.note("Fillet хийх биет алга", true); return; }
        Fs.push({ t: "fil", r: +P.fr, b }); sel = -1; X.step(4); regen();
      } else if (k === "pat") {
        const h = sel >= 0 && Fs[sel]?.t === "hole" ? sel : lastIdx((f) => f.t === "hole"); if (h < 0) { X.note("Массивлах нүх алга — эхлээд «Нүх»", true); return; }
        Fs.push({ t: "pat", k: P.pt, n: +P.pn, p1: +P.pp1, p2: +P.pp2, h }); sel = -1; X.step(4); regen();
      } else if (k === "sel") {
        if (!Fs.length) { X.note("Онцлог алга"); return; } sel = sel + 1 >= Fs.length ? -1 : sel + 1; es = -1; pend = null;
        if (sel >= 0) { loadSel(); X.note(`#${sel + 1} ${FNAME(Fs[sel])} — параметрийг нь гулсуураар өөрчилнө`); } else X.note("Шинэ ноорог идэвхтэй");
        drawSketch(); drawMon();
      } else if (k === "del") {
        const sk = cur();
        if (sel < 0 && pend) { pend = null; drawSketch(); return; }
        if (sel < 0 && (sk.v.length || sk.c.length)) { if (sk.cl) sk.cl = false; else if (sk.c.length && (es >= sk.v.length || !sk.v.length)) sk.c.pop(); else sk.v.pop(); es = -1; changed(); return; }
        if (!Fs.length) { X.note("Устгах зүйл алга"); return; }
        const i = sel >= 0 ? sel : Fs.length - 1, nm = FNAME(Fs[i]), n = delFeat(i); sel = -1; es = -1; regen(); X.note(`#${i + 1} ${nm} устгагдлаа${n > 1 ? ` (хамааралтай ${n - 1} онцлогийн хамт)` : ""}`);
      } else if (k === "new") { sel = -1; es = -1; pend = null; if (draft.v.length || draft.c.length) draft = SK(P.plane, +P.off); else { draft.pl = P.plane; draft.off = +P.off; } drawSketch(); drawMon(); }
      else if (k === "chk") check();
    },
    tick() {},
    read() {
      const m = CMAT[P.mat] || CMAT.steel, sk = cur();
      return [["Онцлог / биет", `${Fs.length} / ${RES.B.length}`], ["Эзлэхүүн V", nf(PR.V / 1000, 2), "см³"], ["Масс m", nf(PR.V * m[1] / 1000, 1), "г"], ["Гадаргуу A", nf(PR.A / 100, 1), "см²"],
        ["Хүндийн төв", PR.V ? PR.c.map((q) => nf(q, 1)).join("; ") : "—", "мм"], ["Хэмжээс", PR.V ? PR.size.map((q) => nf(q, 1)).join(" × ") : "—", "мм"],
        ["Ноорог", `${PLN[sk.pl].s}: ${sk.v.length} орой, ${sk.c.length} тойрог${sk.cl ? " ✓" : ""}`], ["Чертёжийн V", REF ? nf(REF.pr.V / 1000, 2) : "—", "см³"], ["Оноо", score == null ? "—" : `${score}/100`]];
    },
    snap: () => ({ Fs, draft, sel, es, pend, score }),
    load(s) {
      if (!s) return; const fs = Array.isArray(s.Fs) ? s.Fs.slice(0, 16).map(featOK) : [];
      Fs = fs.every(Boolean) ? fs : []; Fs.forEach((f, i) => { if (f.t === "fil" && !(f.b < i && Fs[f.b]?.sk)) f.b = Math.max(0, lastIdx((q) => !!q.sk)); });
      draft = skOK(s.draft); sel = clamp(num(s.sel, -1) | 0, -1, Fs.length - 1); es = num(s.es, -1) | 0; pend = Array.isArray(s.pend) ? [num(s.pend[0]), num(s.pend[1])] : null;
      if (!REF) buildRef(); regen(); score = s.score == null ? null : num(s.score, 0, 0, 100); drawBoard();
    },
    dispose() { window.removeEventListener("pointerup", onUp, true); if (REF) REF.B.forEach((b) => b.geo.dispose()); sqG.dispose(); axG.dispose(); gtex.dispose(); [bm, edM, ghM, axes.material].forEach((m) => m.dispose()); },
  };
  shadow(mon.g); shadow(brd.g);
  return I;
};

/* ======================= cam — CAM замнал, симуляц ======================= */
// багажийн сан: D, шүдний тоо z, төрөл (flat | ball | bull | drill), булангийн радиус rc, ирний урт lc, Vc ба f_z [Al, ган] — каталогийн сургалтын утга
const CTOOL = {
  t1: { n: "T1 Төгсгөлийн фрез Ø10 Z3", D: 10, z: 3, ty: "flat", rc: 0, lc: 22, vc: [380, 120], fz: [0.05, 0.04], c: "#cbd5e1" },
  t2: { n: "T2 Төгсгөлийн фрез Ø6 Z3", D: 6, z: 3, ty: "flat", rc: 0, lc: 14, vc: [350, 110], fz: [0.035, 0.025], c: "#e2e8f0" },
  t3: { n: "T3 Бөмбөлөг фрез R3 Z2", D: 6, z: 2, ty: "ball", rc: 3, lc: 12, vc: [300, 100], fz: [0.04, 0.03], c: "#fbbf24" },
  t4: { n: "T4 Бөмбөлөг фрез R5 Z2", D: 10, z: 2, ty: "ball", rc: 5, lc: 20, vc: [320, 110], fz: [0.06, 0.04], c: "#f59e0b" },
  t5: { n: "T5 Радиустай фрез Ø12 r1 Z4", D: 12, z: 4, ty: "bull", rc: 1, lc: 26, vc: [400, 140], fz: [0.06, 0.045], c: "#a78bfa" },
  t6: { n: "T6 Өрөм Ø8 HSS 118°", D: 8, z: 2, ty: "drill", rc: 0, lc: 45, vc: [90, 25], fz: [0.08, 0.06], c: "#fde68a" },
};
const CKC = { al: ["Хөнгөн цагаан 6061", 800, 0, "#c3cad4"], steel: ["Ган C45", 2000, 1, "#8f99a6"] };
const STOCK = { W: 100, H: 80, T: 30 }, POCK = { w: 50, h: 36, r: 6, d: 8 }, BOSS = { w: 90, h: 70, r: 10, d: 12 }, HOLES = [[35, 25], [-35, 25], [-35, -25], [35, -25]], HDEP = 20, VRAP = 15000;
const OPN = { pocket: "Халаас 50×36 R6, гүн 8", contour: "Гадна контур 90×70 R10, гүн 12", drill: "4 × Ø8 нүх, гүн 20" }, STN = { zz: "Зигзаг", off: "Контур-зэрэгцээ", tro: "Трохоид" };
// багажийн доод профиль: төвөөс d зайд ирийн өндөр (үзүүрээс дээш)
function tprof(tl, d) {
  const R = tl.D / 2; if (d > R + 1e-9) return Infinity;
  if (tl.ty === "ball") return R - Math.sqrt(Math.max(0, R * R - d * d));
  if (tl.ty === "bull") { const f = R - tl.rc; return d <= f ? 0 : tl.rc - Math.sqrt(Math.max(0, tl.rc * tl.rc - (d - f) ** 2)); }
  if (tl.ty === "drill") return d * Math.tan(31 * D2R);
  return 0;
}
// онолын үлдэх ирмэгийн өндөр: h = R − √(R² − aₑ²/4) ≈ aₑ²/(8R)
function scallop(tl, ae) {
  if (tl.ty === "ball") { const R = tl.D / 2; return ae >= tl.D ? R : R - Math.sqrt(R * R - ae * ae / 4); }
  if (tl.ty === "bull") { const e = ae - (tl.D - 2 * tl.rc); return e <= 0 ? 0 : e >= 2 * tl.rc ? tl.rc : tl.rc - Math.sqrt(tl.rc * tl.rc - e * e / 4); }
  return 0;
}
function PB(z0) { const S = []; let c = [0, 0, z0];
  return { S, get c() { return c; },
    mv(k, x, y, z) { if (Math.hypot(x - c[0], y - c[1], z - c[2]) < 1e-6) return; S.push({ k, a: c, b: [x, y, z] }); c = [x, y, z]; },
    arc(k, x, y, z, cx, cy, ccw) { S.push({ k, a: c, b: [x, y, z], o: [cx, cy], ccw }); c = [x, y, z]; } }; }
const arcSw = (s) => { const a0 = Math.atan2(s.a[1] - s.o[1], s.a[0] - s.o[0]); let sw = Math.atan2(s.b[1] - s.o[1], s.b[0] - s.o[0]) - a0; if (s.ccw) { while (sw <= 1e-9) sw += TAU; } else { while (sw >= -1e-9) sw -= TAU; } return [a0, sw, Math.hypot(s.a[0] - s.o[0], s.a[1] - s.o[1])]; };
const segLen = (s) => { if (!s.o) return Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]); const [, sw, r] = arcSw(s); return Math.hypot(Math.abs(sw) * r, s.b[2] - s.a[2]); };
// дугуйрсан тэгш өнцөгт (төв 0, хагас хэмжээ a, b, радиус r): ccw — халаасны ханыг дагах (M03-д climb), cw — гадна контур (climb)
function rrect(pb, k, a, b, r, z, ccw) {
  r = clamp(r, 0, Math.min(a, b)); const ax = a - r, by = b - r, C = [[ax, by], [-ax, by], [-ax, -by], [ax, -by]];
  const pts = ccw ? [[a, by, 0], [ax, b, 1, 0], [-ax, b, 0], [-a, by, 1, 1], [-a, -by, 0], [-ax, -b, 1, 2], [ax, -b, 0], [a, -by, 1, 3], [a, 0, 0]]
    : [[a, -by, 0], [ax, -b, 1, 3], [-ax, -b, 0], [-a, -by, 1, 2], [-a, by, 0], [-ax, b, 1, 1], [ax, b, 0], [a, by, 1, 0], [a, 0, 0]];
  for (const p of pts) { if (p[2] && r > 1e-6) pb.arc(k, p[0], p[1], z, C[p[3]][0], C[p[3]][1], ccw); else pb.mv(k, p[0], p[1], z); }
}
const layers = (d, ap) => { const n = Math.max(1, Math.ceil(d / Math.max(0.1, ap) - 1e-9)); return Array.from({ length: n }, (_, i) => -d * (i + 1) / n); };
// оролт: (x, y) дээр хурдан ирж zp + 1-ээс z хүртэл — шууд шигтгэх, 3°-ын налуу (L уртад нааш цааш), спираль (hc = [cx, cy, rh])
function dive(pb, x, y, zp, z, o, L, hc) {
  const tn = Math.tan(3 * D2R);
  if (o.entry === "helix" && hc && hc[2] > 0.3) {
    const [cx, cy, rh] = hc; pb.mv(0, cx + rh, cy, o.zs); pb.mv(0, cx + rh, cy, zp + 1); let zc = zp + 1, ang = 0; const dzh = Math.PI * rh * tn;
    while (zc > z + 1e-6) { zc = Math.max(z, zc - dzh); ang += Math.PI; pb.arc(2, cx + rh * Math.cos(ang), cy + rh * Math.sin(ang), zc, cx, cy, true); }
    if (Math.round(ang / Math.PI) % 2) pb.arc(1, cx + rh, cy, z, cx, cy, true); pb.arc(1, cx - rh, cy, z, cx, cy, true); pb.arc(1, cx + rh, cy, z, cx, cy, true); pb.mv(1, x, y, z); return;
  }
  pb.mv(0, x, y, o.zs); pb.mv(0, x, y, zp + 1);
  if (o.entry === "ramp" && L > 1) { let zc = zp + 1, xc = x, s = 1; while (zc > z + 1e-6) { const dz = Math.min(zc - z, L * tn); xc += s * dz / tn; zc -= dz; pb.mv(2, xc, y, zc); s = -s; } pb.mv(1, x, y, z); }
  else pb.mv(2, x, y, z);
}
function genCam(o) {
  const tl = o.tl, R = tl.D / 2, W = [], pb = PB(o.zs), rows = []; let zl = [];
  if (o.op === "drill") {
    if (tl.ty !== "drill") return { err: "Өрөмдлөгт өрөм (T6) сонгоно уу" };
    for (const [x, y] of HOLES) { pb.mv(0, x, y, o.zs); pb.mv(0, x, y, 2);
      if (o.cyc === "g83") { let cut = 0; while (cut > -HDEP + 1e-6) { const nz = Math.max(-HDEP, cut - tl.D); pb.mv(1, x, y, nz); pb.mv(0, x, y, 2); if (nz > -HDEP + 1e-6) pb.mv(0, x, y, nz + 0.5); cut = nz; } }
      else { pb.mv(1, x, y, -HDEP); pb.mv(0, x, y, 2); }
      pb.mv(0, x, y, o.zs); }
    return { S: pb.S, W, rows, zf: -HDEP };
  }
  if (tl.ty === "drill") return { err: "Өрмөөр хажуу тийш зүсэхгүй — фрез сонгоно уу" };
  const ae = clamp(o.aeP / 100 * tl.D, 0.05, tl.D);
  if (o.op === "contour") {
    const m = (STOCK.W - BOSS.w) / 2, offs = []; for (let q = R + m - ae; q > R + 1e-6 && offs.length < 30; q -= ae) offs.push(q); offs.push(R);
    zl = layers(BOSS.d, o.ap); const xs = STOCK.W / 2 + R + 2;
    if (o.entry !== "plunge") W.push("Контурт бэлдэцийн гаднаас хэвтээ оролт хийв");
    for (const z of zl) for (const q of offs) { const a = BOSS.w / 2 + q, b = BOSS.h / 2 + q; pb.mv(0, xs, 0, o.zs); pb.mv(0, xs, 0, z); pb.mv(1, a, 0, z); rrect(pb, 1, a, b, BOSS.r + q, z, false); pb.mv(1, xs, 0, z); pb.mv(0, xs, 0, o.zs); }
    return { S: pb.S, W, rows, zf: -BOSS.d };
  }
  const a = POCK.w / 2 - R, b = POCK.h / 2 - R, r = Math.max(0, POCK.r - R);
  if (a <= 0.05 || b <= 0.05) return { err: "Багаж халаасанд багтахгүй" };
  if (R > POCK.r + 1e-6) W.push(`R${R} > булангийн R${POCK.r}: буланд материал үлдэнэ`);
  const hw = (y) => { const e = Math.abs(y) - (b - r); return e <= 0 ? a : a - (r - Math.sqrt(Math.max(0, r * r - e * e))); };
  const rh = Math.max(0.4, Math.min(0.4 * tl.D, b, a)); let zp = 0;
  zl = layers(POCK.d, o.ap);
  if (o.strat === "tro" && o.ap < POCK.d - 1e-6) W.push("Трохоид бүтэн гүнээр (aₚ ≈ 1–2·D), бага aₑ-ээр үр ашигтай");
  for (const z of zl) {
    rows.length = 0;
    if (o.strat === "zz") {
      const ys = []; for (let y = -b; y < b - 1e-6 && ys.length < 600; y += ae) ys.push(y); ys.push(b);
      dive(pb, -hw(ys[0]), ys[0], zp, z, o, Math.min(2 * hw(ys[0]), 20), [-hw(ys[0]) + rh, ys[0] + rh, Math.min(rh, b)]);
      let s = 1; ys.forEach((y, i) => { const h = hw(y); if (i) pb.mv(1, -s * h, y, z); pb.mv(1, s * h, y, z); s = -s; rows.push(y); });
    } else if (o.strat === "off") {
      const Lp = []; for (let k = 0; Lp.length < 300; k++) { const q = k * ae, aa = a - q, bb = b - q; if (aa <= 1e-3 || bb <= 1e-3) break; Lp.push([aa, bb, Math.max(0, r - q)]); }
      Lp.reverse(); const cs = Math.max(0, Lp[0][0] - Lp[0][1]);
      dive(pb, -cs, 0, zp, z, o, 2 * cs, [0, 0, Math.min(rh, b)]); pb.mv(1, cs, 0, z); rows.push(0);
      for (const [aa, bb, r0] of Lp) { pb.mv(1, aa, 0, z); rrect(pb, 1, aa, bb, r0, z, true); rows.push(bb, -bb); }
    } else {
      const rt = Math.max(0.3, Math.min(0.25 * tl.D, b)), pitch = 2 * rt + 0.8 * tl.D, ys = [];
      if (b <= rt) ys.push(0); else { for (let y = -b + rt; y < b - rt - 1e-6 && ys.length < 60; y += pitch) ys.push(y); ys.push(b - rt); }
      const st = Math.max(0.05 * tl.D, ae);
      for (const y of ys) { const h = Math.min(hw(Math.min(b, Math.abs(y) + rt)), a), x0 = -h + rt, x1 = h - rt; if (x1 < x0) continue;
        dive(pb, x0, y - rt, zp, z, o, Math.min(x1 - x0, 20), [x0, y, rt]);
        let xc = x0; for (; xc <= x1 + 1e-6; xc += st) { pb.mv(1, xc, y - rt, z); pb.arc(1, xc, y - rt, z, xc, y, true); }
        if (xc - st < x1 - 1e-6) { pb.mv(1, x1, y - rt, z); pb.arc(1, x1, y - rt, z, x1, y, true); }
        pb.mv(0, pb.c[0], pb.c[1], o.zs); }
      const yb = ys.reduce((q, y) => Math.abs(y) < Math.abs(q) ? y : q, ys[0]); pb.mv(0, 0, yb, o.zs); pb.mv(0, 0, yb, z + 1); pb.mv(2, 0, yb, z);
    }
    pb.mv(1, a, 0, z); rrect(pb, 1, a, b, r, z, true); rows.push(b, -b); pb.mv(0, pb.c[0], pb.c[1], o.zs); zp = z;
  }
  return { S: pb.S, W, rows: rows.slice(), zf: -POCK.d };
}
function bakePath(S, cap) {
  const P = [], Kd = []; let lk = -1;
  const push = (x, y, z, k) => { P.push(x, y, z); Kd.push(k); };
  for (const s of S) {
    if (lk !== s.k) push(s.a[0], s.a[1], s.a[2], s.k);
    if (s.o) { const [a0, sw, r] = arcSw(s), n = Math.max(2, Math.ceil(Math.abs(sw) * r / 0.8)); for (let j = 1; j <= n; j++) { const an = a0 + sw * j / n; push(s.o[0] + r * Math.cos(an), s.o[1] + r * Math.sin(an), s.a[2] + (s.b[2] - s.a[2]) * j / n, s.k); } }
    else push(s.b[0], s.b[1], s.b[2], s.k);
    lk = s.k; if (Kd.length > cap) return null;
  }
  return { pos: Float32Array.from(P), kind: Uint8Array.from(Kd), n: Kd.length };
}
// технологийн тооцоо: n = 1000·Vc/(πD), v_f = f_z·z·n, MRR = aₑ·aₚ·v_f, P = MRR·k_c/(60·10⁶), цикл хугацаа
function camTech(o, S) {
  const tl = o.tl, mi = CKC[o.mat][2], D = tl.D, n = Math.min(12000, 1000 * tl.vc[mi] / (Math.PI * D)), fz = tl.fz[mi], vf = tl.ty === "drill" ? 2 * fz * n : fz * tl.z * n;
  const ae = o.op === "drill" ? D : o.op === "pocket" && o.strat === "tro" ? Math.max(0.05 * D, o.aeP / 100 * D) : clamp(o.aeP / 100 * D, 0.05, D);
  const ap = o.op === "drill" ? HDEP : Math.min(o.ap, o.op === "contour" ? BOSS.d : POCK.d), mrr = o.op === "drill" ? Math.PI * D * D / 4 * vf : ae * ap * vf;
  const hex = o.op === "drill" ? fz : ae < D / 2 ? fz * 2 * Math.sqrt(ae * (D - ae)) / D : fz;
  let L0 = 0, L1 = 0, L2 = 0; for (const s of S || []) { const l = segLen(s); if (s.k === 0) L0 += l; else if (s.k === 2) L2 += l; else L1 += l; }
  const t = L1 / vf + L2 / (0.4 * vf) + L0 / VRAP + 5 / 60;
  return { n, fz, vf, ae, ap, mrr, P: mrr * CKC[o.mat][1] / 60e6, hex, L0, L1, L2, t, h: scallop(tl, ae) };
}
function camG(o, S, tech) {
  const L = [], tn = o.tool.slice(1), f = (v) => { const r = Math.round(v * 1000) / 1000; return (Math.abs(r) < 5e-4 ? 0 : r).toFixed(3).replace(/0+$/, "").replace(/\.$/, "."); };
  L.push("%", `O100${tn} (SURGALT CAM - ${OPN[o.op]})`, `(${CTOOL[o.tool].n}, ${CKC[o.mat][0]})`, "G21 G17 G90 G40 G49 G80", `T${tn} M06`, `S${Math.round(tech.n)} M03`);
  const first = S.find((s) => s.k === 0) || S[0]; let m = first ? "G00" : "", F0 = -1, p = first ? [first.b[0], first.b[1], o.zs] : [NaN, NaN, NaN];
  L.push(`G54 G00 X${f(first ? first.b[0] : 0)} Y${f(first ? first.b[1] : 0)}`, `G43 H${tn} Z${f(o.zs)} M08`);
  if (o.op === "drill") {
    const fd = Math.round(tech.vf); L.push(o.cyc === "g83" ? `G98 G83 X${f(HOLES[0][0])} Y${f(HOLES[0][1])} Z${f(-HDEP)} R2. Q${f(o.tl.D)} F${fd}` : `G98 G81 X${f(HOLES[0][0])} Y${f(HOLES[0][1])} Z${f(-HDEP)} R2. F${fd}`);
    HOLES.slice(1).forEach(([x, y]) => L.push(`X${f(x)} Y${f(y)}`)); L.push("G80");
  } else for (const s of S) {
    if (L.length > 40000) { L.push("(... ХЭТ УРТ — ТАСЛАВ)"); break; }
    const g = s.k === 0 ? "G00" : s.o ? (s.ccw ? "G03" : "G02") : "G01", w = [];
    if (g !== m || s.o) w.push(g); m = s.o ? "" : g;
    ["X", "Y", "Z"].forEach((ax, i) => { if (Math.abs(s.b[i] - p[i]) > 5e-4 || !Number.isFinite(p[i]) || (s.o && i < 2)) w.push(ax + f(s.b[i])); });
    if (s.o) w.push(`I${f(s.o[0] - s.a[0])}`, `J${f(s.o[1] - s.a[1])}`);
    if (s.k) { const Fv = Math.round(s.k === 2 ? 0.4 * tech.vf : tech.vf); if (Fv !== F0) { w.push("F" + Fv); F0 = Fv; } }
    if (w.length) L.push(w.join(" ")); p = s.b.slice();
  }
  L.push(`G00 Z${f(o.zs)}`, "M05 M09", "G91 G28 Z0.", "G90", "M30", "%");
  return L;
}

MT.cam = (X) => {
  const P = X.p, K = 0.04, WX = 0.4, WY = 2.2, WZ = 0.25, cs = LOW() ? 1 : 0.5, nx = Math.round(STOCK.W / cs) + 1, ny = Math.round(STOCK.H / cs) + 1, NG = nx * ny;
  const Hm = new Float32Array(NG), FP = [];
  let seed = newSeed(), R1 = rng(seed), plan = null, path = null, pi = 1, pos = [0, 0, 60], running = false, done = false, crash = null, tMach = 0, vRem = 0, tCut = 0, hist = [], meas = [], prof = null, dirty = false, nDirty = false, gl = null;
  const g10 = gate(12), g6 = gate(6), g4 = gate(4);
  const wk = new T.Group(); wk.rotation.x = -Math.PI / 2; wk.scale.setScalar(K); X.add(wk, WX, WY, WZ);
  const cb = (sx, sy, sz, c, o) => new T.Mesh(new T.BoxGeometry(sx, sy, sz), typeof c === "string" ? X.mat(c, o || {}) : c);
  // эвхмэг (vise), параллель, бэлдэц
  const bed = cb(150, 170, 12, "#334155", { m: 0.5, r: 0.45 }); bed.position.set(0, 0, -46); wk.add(bed);
  const jawM = X.mat("#475569", { m: 0.6, r: 0.35 }), jaws = [-1, 1].map((s) => { const j = cb(130, 16, 1, jawM); j.position.y = s * (STOCK.H / 2 + 8); wk.add(j); return j; });
  [-1, 1].forEach((s) => { const pr = cb(110, 6, 10, "#94a3b8", { m: 0.8, r: 0.3 }); pr.position.set(0, s * 30, -35); wk.add(pr); });
  const scw = new T.Mesh(new T.CylinderGeometry(4, 4, 60, 12), X.mat("#9ca3af", { m: 0.8, r: 0.3 })); scw.position.set(0, STOCK.H / 2 + 46, -30); wk.add(scw);
  X.tag(bed, "Машинистийн эвхмэг: эрүүний орой багажийн замаас доор байх ёстой"); jaws.forEach((j) => X.tag(j, "Эвхмэгийн эрүү"));
  // бэлдэцийн heightmap (тор + хажуу хана)
  const Bd = []; for (let i = 0; i < nx; i++) Bd.push(i); for (let j = 1; j < ny; j++) Bd.push(j * nx + nx - 1); for (let i = nx - 2; i >= 0; i--) Bd.push((ny - 1) * nx + i); for (let j = ny - 2; j >= 1; j--) Bd.push(j * nx);
  const NB = Bd.length, NV = NG + 2 * NB, hp = new Float32Array(NV * 3), hc = new Float32Array(NV * 3), idx = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 3; hp[k] = -STOCK.W / 2 + i * cs; hp[k + 1] = -STOCK.H / 2 + j * cs; }
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; idx.push(a, a + 1, a + nx + 1, a, a + nx + 1, a + nx); }
  for (let k = 0; k < NB; k++) { const t = NG + k, b = NG + NB + k, s = Bd[k] * 3; hp[t * 3] = hp[b * 3] = hp[s]; hp[t * 3 + 1] = hp[b * 3 + 1] = hp[s + 1]; hp[b * 3 + 2] = -STOCK.T; const t2 = NG + (k + 1) % NB, b2 = NG + NB + (k + 1) % NB; idx.push(b, b2, t2, b, t2, t); }
  const hg = new T.BufferGeometry(); hg.setAttribute("position", new T.BufferAttribute(hp, 3).setUsage(T.DynamicDrawUsage)); hg.setAttribute("color", new T.BufferAttribute(hc, 3).setUsage(T.DynamicDrawUsage)); hg.setIndex(NV > 65535 ? new T.Uint32BufferAttribute(idx, 1) : new T.Uint16BufferAttribute(idx, 1));
  const hm = own(X, "#ffffff", { vc: 1, m: 0.35, r: 0.42, side: 1 }), stk = new T.Mesh(hg, hm); stk.castShadow = stk.receiveShadow = true; wk.add(stk);
  X.tag(stk, "Бэлдэц 100×80×30 (heightmap): багажийн профилийг дээрээс нь хасна; өнгө — гүн");
  const cRaw = new T.Color(), cTop = new T.Color(), cDeep = X.col("#1d4ed8").clone(), cSide = new T.Color(), _c = new T.Color();
  function hmColors() { cRaw.copy(X.col(CKC[P.mat]?.[3] || "#c3cad4")); cTop.copy(X.col("#e0f2fe")); cSide.copy(cRaw).multiplyScalar(0.8); }
  hmColors(); hmUpd(); hg.computeVertexNormals();
  function hmUpd() {
    for (let id = 0; id < NG; id++) { const z = Hm[id], k = id * 3; hp[k + 2] = z; if (z > -1e-3) _c.copy(cRaw); else _c.copy(cTop).lerp(cDeep, clamp(-z / 22, 0, 1)); hc[k] = _c.r; hc[k + 1] = _c.g; hc[k + 2] = _c.b; }
    for (let k = 0; k < NB; k++) { const t = (NG + k) * 3, b = (NG + NB + k) * 3; hp[t + 2] = Hm[Bd[k]]; hc[t] = hc[b] = cSide.r; hc[t + 1] = hc[b + 1] = cSide.g; hc[t + 2] = hc[b + 2] = cSide.b; }
    hg.attributes.position.needsUpdate = true; hg.attributes.color.needsUpdate = true; nDirty = true;
  }
  // эд ангийн зорилтот ирмэгүүд (бэлдэц доторх эд анги — ногоон)
  const tgt = [];
  const loop = (a, b, r, z) => { const pb = PB(z); pb.mv(1, a, 0, z); const s0 = pb.S.length; rrect(pb, 1, a, b, r, z, true);
    for (const s of pb.S.slice(s0)) { if (s.o) { const [a0, sw, r0] = arcSw(s); for (let j = 0; j < 8; j++) { const p1 = a0 + sw * j / 8, p2 = a0 + sw * (j + 1) / 8; tgt.push(s.o[0] + r0 * Math.cos(p1), s.o[1] + r0 * Math.sin(p1), z, s.o[0] + r0 * Math.cos(p2), s.o[1] + r0 * Math.sin(p2), z); } } else tgt.push(...s.a, ...s.b); } };
  loop(BOSS.w / 2, BOSS.h / 2, BOSS.r, 0.05); loop(BOSS.w / 2, BOSS.h / 2, BOSS.r, -BOSS.d); loop(POCK.w / 2, POCK.h / 2, POCK.r, 0.05); loop(POCK.w / 2, POCK.h / 2, POCK.r, -POCK.d);
  for (const [x, y] of HOLES) for (const z of [0.05, -HDEP]) for (let j = 0; j < 16; j++) { const p1 = TAU * j / 16, p2 = TAU * (j + 1) / 16; tgt.push(x + 4 * Math.cos(p1), y + 4 * Math.sin(p1), z, x + 4 * Math.cos(p2), y + 4 * Math.sin(p2), z); }
  const tgG = new T.BufferGeometry(); tgG.setAttribute("position", new T.Float32BufferAttribute(tgt, 3)); const tgL = new T.LineSegments(tgG, lineM(X, "#22c55e", { op: 0.85, dt: false })); tgL.renderOrder = 5; wk.add(tgL);
  // багаж (баригчтай) — багаж солигдоход л дахин барина
  const tool = new T.Group(); wk.add(tool); const tlM = own(X, "#cbd5e1", { m: 0.85, r: 0.25 }), hdM = X.mat("#334155", { m: 0.6, r: 0.4 }); tlM.userData.keep = true;
  function buildTool() {
    clearKids(tool); const tl = CTOOL[P.tool] || CTOOL.t1, R = tl.D / 2, Lc = tl.lc + 12, tipH = tl.ty === "ball" ? R : tl.ty === "drill" ? R * 0.6 : 0; tlM.color.copy(X.col(tl.c));
    const sh = new T.CylinderGeometry(R, R, Lc - tipH, 20); sh.rotateX(Math.PI / 2); sh.translate(0, 0, (Lc + tipH) / 2); tool.add(new T.Mesh(sh, tlM));
    if (tl.ty === "ball") { const sp = new T.SphereGeometry(R, 20, 12); sp.translate(0, 0, R); tool.add(new T.Mesh(sp, tlM)); }
    if (tl.ty === "drill") { const cn = new T.ConeGeometry(R, R * 0.6, 20); cn.rotateX(-Math.PI / 2); cn.translate(0, 0, R * 0.3); tool.add(new T.Mesh(cn, tlM)); }
    const ho = new T.CylinderGeometry(16, 12, 40, 24); ho.rotateX(Math.PI / 2); ho.translate(0, 0, Lc + 20); tool.add(new T.Mesh(ho, hdM));
    const sp2 = new T.CylinderGeometry(32, 32, 40, 28); sp2.rotateX(Math.PI / 2); sp2.translate(0, 0, Lc + 60); tool.add(new T.Mesh(sp2, X.mat("#1e293b", { m: 0.5, r: 0.4 })));
    X.tag(tool.children[0], tl.n + ` — ирний урт ${tl.lc} мм`);
    FP.length = 0; const ri = Math.ceil(R / cs); for (let dj = -ri; dj <= ri; dj++) for (let di = -ri; di <= ri; di++) { const h = tprof(tl, Math.hypot(di * cs, dj * cs)); if (h < Infinity) FP.push(di, dj, h); }
  }
  // багажийн сан (тавиур) — дарж сонгоно
  const rack = new T.Group(); X.add(rack, 4.6, 0, 0.3, -0.35); rack.add(X.rbox(2.6, 0.5, 1.1, 0.06, "#1f2937", { r: 0.5 }));
  const rk = {}; Object.keys(CTOOL).forEach((k, i) => { const tl = CTOOL[k], g = new T.Group(); g.position.set(-1.05 + (i % 3) * 1.05, 0.5, i < 3 ? -0.25 : 0.28); rack.add(g);
    g.add(X.cyl(0.2, 0.15, 0.45, "#475569", { m: 0.6, r: 0.4 })); const c = X.cyl(tl.D * 0.012, tl.D * 0.012, 0.5, tl.c, { m: 0.85, r: 0.25 }); c.position.y = 0.45; g.add(c);
    X.tag(g, tl.n + " — дарж сонгоно", () => { X.setParam("tool", k); I.onParam("tool", k); }); rk[k] = g; });
  X.label("Багажийн сан", [4.6, 1.7, 0.3]);
  // замнал: бүтэн (бүдэг) ба гүйцэтгэсэн (drawRange) — нэг өгөгдлийн буферийг хуваалцана
  const pmA = lineM(X, "#ffffff", { vc: true, op: 0.35, dt: false }), pmB = lineM(X, "#ffffff", { vc: true, dt: false }); let pG = null, dG = null, pL = null, dL = null;
  const mon = X.monitor({ w: 5.0, h: 3.1 }); X.add(mon.g, -5.25, 0, -1.0, 0.42); X.tag(mon.g, "CAM програм: технологийн өгөгдөл, G-код, огтлолын профиль");
  const lbl = X.label("", [WX, 0.35, WZ + 2.5], { cls: "big" });
  const opt = () => ({ op: OPN[P.op] ? P.op : "pocket", strat: STN[P.strat] ? P.strat : "zz", tool: CTOOL[P.tool] ? P.tool : "t1", tl: CTOOL[P.tool] || CTOOL.t1, mat: CKC[P.mat] ? P.mat : "al", aeP: +P.ae, ap: +P.ap, entry: P.entry, cyc: P.cyc, zs: +P.zs });
  const jawTop = () => -(STOCK.T - +P.grip);
  function placeJaws() { const h = jawTop() + 40; jaws.forEach((j) => { j.scale.z = Math.max(1, h); j.position.z = -40 + h / 2; }); }
  function resetStock() { Hm.fill(0); hist = []; vRem = 0; tCut = 0; prof = null; hmUpd(); }
  function showPath() {
    if (pG) { wk.remove(pL, dL); pG.dispose(); dG.dispose(); pG = dG = null; }
    if (!path) return;
    const col = new Float32Array(path.n * 3), cr = X.col("#ef4444"), ce = X.col("#f59e0b"), ca = X.col("#22d3ee"), cbl = X.col("#6366f1");
    for (let i = 0; i < path.n; i++) { const k = path.kind[i], c = k === 0 ? cr : k === 2 ? ce : _c.copy(ca).lerp(cbl, clamp(-path.pos[i * 3 + 2] / 20, 0, 1)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    pG = new T.BufferGeometry(); pG.setAttribute("position", new T.BufferAttribute(path.pos, 3)); pG.setAttribute("color", new T.BufferAttribute(col, 3));
    dG = new T.BufferGeometry(); dG.setAttribute("position", pG.attributes.position); dG.setAttribute("color", pG.attributes.color); dG.setDrawRange(0, 0);
    pL = new T.Line(pG, pmA); dL = new T.Line(dG, pmB); pL.renderOrder = 4; dL.renderOrder = 6; pL.frustumCulled = dL.frustumCulled = false; wk.add(pL, dL);
  }
  function gen(quiet) {
    const o = opt(), r = genCam(o); running = false; crash = null; done = false; X.act("run", { on: false });
    if (r.err) { plan = null; path = null; showPath(); if (!quiet) X.note(r.err, true); drawMon(); return false; }
    const pth = bakePath(r.S, LOW() ? 60000 : 150000);
    if (!pth) { plan = null; path = null; showPath(); if (!quiet) X.note("Замнал хэт нягт — aₑ эсвэл aₚ-г ихэсгэнэ үү", true); drawMon(); return false; }
    plan = Object.assign(r, { o, tech: camTech(o, r.S) }); path = pth; pi = 1; pos = [path.pos[0], path.pos[1], path.pos[2]]; gl = null;
    showPath(); X.step(1); if (!quiet && r.W.length) X.note(r.W[0]); drawMon(); return true;
  }
  function crashAt(msg) { running = false; crash = msg; tlM.emissive.copy(X.col("#ef4444")); tlM.emissiveIntensity = 0.8; X.note(msg, true);
    X.result(`<b>Мөргөлдөөн!</b> ${esc(msg)}. Симуляц зогслоо — мөргөлдөөнийг машин дээр биш, CAM-д илрүүлнэ. Аюулгүй хавтгай Z, эвхмэгт хавчих гүн, багажийн ирний уртыг шалгаад замналыг дахин үүсгэнэ үү.`); }
  // нэг цэгт багажийн профилийг хасна (хурдан шилжилтэд зөвхөн мөргөлдөөн шалгана)
  function stampAt(x, y, z, k) {
    const tl = plan.o.tl, R = tl.D / 2;
    if (z < jawTop() - 1e-6 && Math.abs(y) + R > STOCK.H / 2 + 0.01 && Math.abs(x) - R < 65) { crashAt(`Багаж эвхмэгийн эрүүнд мөргөлдлөө (Z${nf(z, 1)}, эрүүний орой Z${nf(jawTop(), 0)})`); return; }
    if (tl.ty !== "drill" && Math.abs(x) - R < STOCK.W / 2 && Math.abs(y) - R < STOCK.H / 2 && -z > tl.lc - 0.5) { crashAt(`Ирний урт ${tl.lc} мм < гүн ${nf(-z, 1)} мм — баригч бэлдэцэд хүрнэ`); return; }
    const i0 = Math.round((x + STOCK.W / 2) / cs), j0 = Math.round((y + STOCK.H / 2) / cs); let rem = 0, hit = 0;
    for (let q = 0; q < FP.length; q += 3) { const i = i0 + FP[q], j = j0 + FP[q + 1]; if (i < 0 || j < 0 || i >= nx || j >= ny) continue; const id = j * nx + i, zz = z + FP[q + 2]; if (Hm[id] > zz + 1e-6) { if (k === 0) { hit = Math.max(hit, Hm[id] - zz); continue; } rem += (Hm[id] - zz) * (i === 0 || i === nx - 1 ? 0.5 : 1) * (j === 0 || j === ny - 1 ? 0.5 : 1); Hm[id] = zz; } }
    if (hit > 0.05) { crashAt(`Хурдан шилжилт (G00) материалд ${nf(hit, 1)} мм орлоо — аюулгүй хавтгай Z = ${P.zs} мм хангалтгүй`); return; }
    if (rem > 0) { vRem += rem * cs * cs; dirty = true; }
  }
  const spd = (k) => k === 0 ? VRAP / 60 : (k === 2 ? 0.4 : 1) * plan.tech.vf / 60;
  // симуляцыг машины tm секундээр урагшлуулна (замын цэг бүрийн хооронд ≤ cs алхмаар)
  function simRun(tm, maxS = 1e9) {
    let ns = 0;
    while (tm > 1e-9 && pi < path.n && !crash && ns < maxS) {
      const k = path.kind[pi], tx = path.pos[pi * 3], ty = path.pos[pi * 3 + 1], tz = path.pos[pi * 3 + 2], L0 = Math.hypot(tx - pos[0], ty - pos[1], tz - pos[2]), v = spd(k);
      const go = Math.min(L0, v * tm), steps = Math.max(1, Math.ceil(go / cs)), x0 = pos[0], y0 = pos[1], z0 = pos[2];
      for (let s = 1; s <= steps && !crash; s++) { const f = L0 > 1e-9 ? go * s / steps / L0 : 1; stampAt(x0 + (tx - x0) * f, y0 + (ty - y0) * f, z0 + (tz - z0) * f, k); ns++; }
      if (crash) break;
      const f = L0 > 1e-9 ? go / L0 : 1; pos[0] = x0 + (tx - x0) * f; pos[1] = y0 + (ty - y0) * f; pos[2] = z0 + (tz - z0) * f; tm -= go / v; tMach += go / v; if (k) tCut += go / v;
      if (go >= L0 - 1e-9) pi++;
    }
    if (pi >= path.n && !crash && !done) finish();
  }
  function finish() {
    done = true; running = false; X.step(2); hist.push({ op: plan.o.op, strat: plan.o.strat, tool: plan.o.tool, aeP: plan.o.aeP, ap: plan.o.ap, entry: plan.o.entry, cyc: plan.o.cyc, zs: plan.o.zs, mat: plan.o.mat });
    const t = plan.tech, mrrA = tCut > 0 ? vRem / (tCut / 60) / 1000 : 0;
    X.result(`<b>${esc(OPN[plan.o.op])} — дууслаа.</b> Цикл хугацаа ${nf(t.t, 2)} мин (зүсэлт ${nf(t.L1 / 1000, 2)} м, хурдан шилжилт ${nf(t.L0 / 1000, 2)} м). Нийт хасагдсан эзлэхүүн ${nf(vRem / 1000, 1)} см³ (heightmap ${cs} мм тор), бодит дундаж MRR ≈ ${nf(mrrA, 1)} см³/мин (нэрлэсэн aₑ·aₚ·v<sub>f</sub> = ${nf(t.mrr / 1000, 1)}). ` +
      (plan.o.op === "pocket" ? `Онолын үлдэх ирмэг h = ${nf(t.h * 1000, 1)} мкм — «Профиль хэмжих»-ээр шалгана.` : plan.o.op === "drill" ? `Мөчлөг: ${plan.o.cyc === "g83" ? "G83 (алхамт, зоргодос гаргана)" : "G81 (энгийн)"}.` : "Гадна контурыг climb чиглэлээр (M03 + цагийн зүүний дагуу) зүсэв."));
  }
  function measure() {
    if (!plan || plan.o.op !== "pocket" || plan.o.strat === "tro") { X.note("Профилийг зигзаг эсвэл контур-зэрэгцээ халаасны ёроолд хэмжинэ", true); return; }
    if (!done) { X.note("Эхлээд симуляцыг дуусгана уу", true); return; }
    const tl = plan.o.tl, ys = [...new Set(plan.rows.map((y) => +y.toFixed(4)))].sort((a, b) => a - b), pts = []; let hmax = 0;
    for (let y = ys[0]; y <= ys[ys.length - 1] + 1e-9; y += 0.02) { let h = Infinity; for (const yr of ys) { const d = Math.abs(y - yr); if (d <= tl.D / 2) h = Math.min(h, tprof(tl, d)); } if (h === Infinity) h = tl.D / 2; hmax = Math.max(hmax, h); pts.push([y, h * 1000]); }
    const hmv = Math.max(0, hmax * 1000 + R1.g() * 0.3), ht = plan.tech.h * 1000; prof = { pts, hm: hmv, ht };
    meas.push([+plan.tech.ae.toFixed(3), +hmv.toFixed(2)]); X.step(3);
    X.row(["Халаас", STN[plan.o.strat], tl.n.split(" ")[0], +plan.tech.ae.toFixed(2), +plan.o.ap, +ht.toFixed(2), +hmv.toFixed(2), +plan.tech.t.toFixed(2), +(plan.tech.mrr / 1000).toFixed(2)]);
    X.result(`<b>Профилометр (x = 0 огтлол):</b> үлдэх ирмэгийн хамгийн их өндөр h = ${nf(hmv, 1)} мкм; онол h = R − √(R² − aₑ²/4) = ${nf(ht, 1)} мкм${tl.ty === "ball" ? ` ≈ aₑ²/(8R) = ${nf(plan.tech.ae ** 2 / (4 * tl.D) * 1000, 1)} мкм` : ""}. ` + (tl.ty === "flat" ? "Хавтгай фрез aₑ ≤ D үед ёроолд ирмэг үлдээхгүй — h-г бөмбөлөг эсвэл радиустай фрезээр судална." : "aₑ-г 2 дахин багасгавал h ≈ 4 дахин буурна, харин зүсэх зам (цикл хугацаа) ≈ 2 дахин уртасна."));
    setChart(); drawMon();
  }
  function setChart() {
    const tl = CTOOL[P.tool] || CTOOL.t1;
    if (P.cv === "t") { const o = opt(); if (o.op !== "pocket" || tl.ty === "drill") { X.chartCfg({ x: "Стратеги (халаас)", y: "Цикл хугацаа, мин" }); X.bars([["халаас + фрез сонго", 0]]); return; }
      X.chartCfg({ x: "Стратеги (халаас)", y: "Цикл хугацаа, мин" }); X.bars(["zz", "off", "tro"].map((s, i) => { const r = genCam(Object.assign({}, o, { strat: s })); return [STN[s], r.err ? 0 : +camTech(o, r.S).t.toFixed(2), ["#2563eb", "#16a34a", "#e11d48"][i]]; })); X.step(4); return; }
    X.bars(null); X.chartCfg({ x: "aₑ, мм", y: "h, мкм", type: "both", series: [{ n: `Онол (${tl.n.split(" ")[0]})`, c: "#2563eb" }, { n: "Хэмжсэн", c: "#e11d48" }] });
    const th = []; for (let i = 1; i <= 24; i++) { const ae = tl.D * i / 24; th.push([+ae.toFixed(3), +(scallop(tl, ae) * 1000).toFixed(2)]); } X.plotSet(0, th); X.plotSet(1, meas.slice());
  }
  function showG() {
    if (!plan) { X.note("Эхлээд замнал үүсгэнэ үү", true); return; }
    gl = camG(plan.o, plan.S, plan.tech); X.step(5);
    const head = gl.slice(0, 60).concat(gl.length > 68 ? [`… (${gl.length - 68} мөр) …`] : [], gl.length > 60 ? gl.slice(Math.max(60, gl.length - 8)) : []);
    const box = X.ui(`<div style="font-weight:700;margin:4px 0">G-код (Fanuc), ${gl.length} мөр · ${esc(OPN[plan.o.op])}</div><pre style="max-height:220px;overflow:auto;background:#0f172a;color:#a7f3d0;padding:8px;border-radius:10px;font:12px/1.35 ui-monospace,Consolas,monospace;margin:0">${esc(head.join("\n"))}</pre><button type="button" class="lab-mini" data-nc style="margin-top:6px">NC файл татах</button>`);
    box.querySelector("[data-nc]")?.addEventListener("click", () => { if (!gl) return; const u = URL.createObjectURL(new Blob([gl.join("\n")], { type: "text/plain" })), a = document.createElement("a"); a.href = u; a.download = `surgalt_${plan ? plan.o.op : "cam"}.nc`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); });
    drawMon();
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, o = opt(), t = plan ? plan.tech : camTech(o, []);
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); c.fillStyle = "#1e293b"; c.fillRect(0, 0, W, 46);
    txt(c, `SurgaltCAM — ${OPN[o.op].split(" ")[0]}${o.op === "pocket" ? " · " + STN[o.strat] : ""} · ${o.tl.n.split(" ")[0]} Ø${o.tl.D}`, 18, 23, { f: F(21, 800), c: "#e2e8f0" }); txt(c, CKC[o.mat][0], W - 18, 23, { f: F(18, 700), c: "#93c5fd", a: "right" });
    const rows = [["n = 1000·Vc/(πD)", nf(t.n, 0) + " эрг/мин"], ["v_f = f_z·z·n", nf(t.vf, 0) + " мм/мин"], ["f_z / h_ex", `${nf(t.fz, 3)} / ${nf(t.hex, 3)} мм`], ["aₑ / aₚ", `${nf(t.ae, 2)} / ${nf(t.ap, 2)} мм`], ["MRR", nf(t.mrr / 1000, 1) + " см³/мин"], ["Чадал P", nf(t.P, 2) + " кВт"], ["h = aₑ²/(8R)", o.op === "pocket" ? nf(t.h * 1000, 1) + " мкм" : "—"], ["Цикл хугацаа", plan ? nf(t.t, 2) + " мин" : "—"], ["Зам: зүсэх / G00", plan ? `${nf(t.L1 / 1000, 2)} / ${nf(t.L0 / 1000, 2)} м` : "—"]];
    c.fillStyle = "#111a2e"; c.fillRect(10, 56, 500, 356); txt(c, "Технологийн өгөгдөл", 24, 78, { f: F(19, 800), c: "#94a3b8" });
    rows.forEach(([a, b], i) => { txt(c, a, 24, 112 + i * 34, { f: F(17, 600), c: "#94a3b8" }); txt(c, b, 496, 112 + i * 34, { f: FM(18, 700), c: "#7dffb2", a: "right" }); });
    c.fillStyle = "#111a2e"; c.fillRect(522, 56, W - 532, 356); txt(c, "G-код (эхний мөрүүд)", 536, 78, { f: F(19, 800), c: "#94a3b8" });
    const gs = plan ? (gl || camG(plan.o, plan.S.slice(0, 40), t)).slice(0, 13) : ["— замнал үүсгээгүй —"]; gs.forEach((s, i) => txt(c, s.slice(0, 40), 536, 108 + i * 23, { f: FM(16, 600), c: "#a7f3d0" }));
    c.fillStyle = "#111a2e"; c.fillRect(10, 422, 500, H - 432);
    if (prof) gplot(c, 10, 426, 500, H - 436, [{ pts: prof.pts, c: "#38bdf8", w: 2 }], { fs: 15, bg: "#0f172a", grid: "#1e293b", fg: "#94a3b8", lc: "#cbd5e1", xl: "y, мм (x = 0 огтлол)", yl: "h, мкм", lines: [{ y: prof.ht, c: "#f59e0b" }], b: 34, l: 52 });
    else txt(c, "Огтлолын профиль: халаасны дараа «Профиль хэмжих»", 24, 470, { f: F(16, 600), c: "#64748b" });
    c.fillStyle = "#111a2e"; c.fillRect(522, 422, W - 532, H - 432);
    const prg = path ? pi / path.n : 0; c.fillStyle = "#1e293b"; c.fillRect(536, 440, W - 560, 18); c.fillStyle = crash ? "#ef4444" : done ? "#22c55e" : "#38bdf8"; c.fillRect(536, 440, (W - 560) * prg, 18);
    txt(c, crash ? "✗ МӨРГӨЛДӨӨН" : done ? "✓ Дууссан" : running ? "▶ Симуляц явагдаж байна" : plan ? "Бэлэн" : "Замнал алга", 536, 480, { f: F(18, 800), c: crash ? "#fca5a5" : "#e2e8f0" });
    txt(c, `Машины хугацаа ${nf(tMach / 60, 2)} мин · хасагдсан ${nf(vRem / 1000, 1)} см³`, 536, 512, { f: F(16, 600), c: "#cbd5e1" });
    const ws = (crash ? [crash] : []).concat(plan ? plan.W : []).slice(0, 3); ws.forEach((w, i) => txt(c, "⚠ " + w.slice(0, 46), 536, 546 + i * 26, { f: F(16, 600), c: "#fca5a5" }));
    if (+P.grip < 8) txt(c, "⚠ Хавчилт < 8 мм: бэлдэц мултрах эрсдэлтэй", 536, 546 + ws.length * 26, { f: F(16, 600), c: "#fcd34d" });
    mon.refresh();
  }
  function replay(list) { resetStock(); for (const h of list) { ["op", "strat", "tool", "entry", "cyc", "mat"].forEach((k) => X.setParam(k, h[k])); X.setParam("ae", num(h.aeP, 40, 5, 100)); X.setParam("ap", num(h.ap, 2, 0.5, 20)); X.setParam("zs", num(h.zs, 5, -5, 30)); buildTool(); if (gen(true)) simRun(1e9, 3e6); } hist = list.slice(); }
  const I = {
    title: "CAM: боловсруулалтын замнал, стратеги, симуляц, G-код",
    goal: "Бэлдэц доторх эд ангид <b>халаас, гадна контур, өрөмдлөг</b>-ийн үйлдэл үүсгэж багаж, стратеги (зигзаг, контур-зэрэгцээ, трохоид), хажуугийн алхам aₑ, гүний алхам aₚ, оролтын аргыг сонгох; материал хасах симуляцаар <b>мөргөлдөөн</b>-ийг илрүүлж, үлдэх ирмэгийн өндрийг <b>h = aₑ²/(8R)</b>-тай, цикл хугацаа ба MRR-ийг стратегиудын хооронд харьцуулж <b>G-код</b> гаргах.",
    kit: ["CAM ажлын байр, симуляцын харагдац", "Бэлдэц 100×80×30 (Al 6061 / ган C45), машинистийн эвхмэг, параллель", "Багажийн сан: төгсгөлийн фрез Ø10/Ø6, бөмбөлөг фрез R3/R5, радиустай фрез Ø12 r1, өрөм Ø8", "Профилометр (ёроолын огтлол)"],
    theory: "<p><b>Зүсэлтийн горим:</b> n = 1000·V<sub>c</sub>/(π·D), v<sub>f</sub> = f<sub>z</sub>·z·n; материал хасах хурд MRR = a<sub>e</sub>·a<sub>p</sub>·v<sub>f</sub>; чадал P = MRR·k<sub>c</sub>/(60·10⁶) кВт (k<sub>c</sub>: Al ≈ 800, ган ≈ 2000 Н/мм² — сургалтын утга). a<sub>e</sub> &lt; D/2 үед чипийн хамгийн их зузаан h<sub>ex</sub> = f<sub>z</sub>·2√(a<sub>e</sub>(D − a<sub>e</sub>))/D болж нимгэрнэ.</p>" +
      "<p><b>Үлдэх ирмэг (scallop):</b> бөмбөлөг фрезээр a<sub>e</sub> алхамтай зэрэгцээ замд h = R − √(R² − a<sub>e</sub>²/4) ≈ <b>a<sub>e</sub>²/(8R)</b>; радиустай фрезд хавтгай хэсгээс (D − 2r) их алхамд л ирмэг үүснэ; хавтгай фрез a<sub>e</sub> ≤ D үед ёроолд ирмэг үлдээхгүй.</p>" +
      "<p><b>Стратеги:</b> зигзаг — богино зам, гэхдээ чиглэл ээлжлэн climb/conventional болно; контур-зэрэгцээ (offset) — ханыг дагасан тогтмол climb; трохоид — тойрог гогцоогоор оролцооны өнцгийг хязгаарлаж бүтэн гүнээр (a<sub>p</sub> ≈ 1–2D) бага a<sub>e</sub>-ээр ажиллана. Оролт: шууд шигтгэх (төвөөр зүсдэг фрезэд л), 3°-ын налуу, спираль (helix). Гадна контурт бэлдэцийн гаднаас хэвтээ орно.</p>" +
      "<p><b>Мөргөлдөөн:</b> G00 хурдан шилжилт аюулгүй хавтгайгаас доогуур материалд орох, багаж эвхмэгийн эрүү рүү доошлох, гүн нь ирний уртаас (l<sub>c</sub>) их болж баригч хүрэх. Цикл хугацаа t = Σl<sub>зүсэх</sub>/v<sub>f</sub> + Σl<sub>G00</sub>/v<sub>хурдан</sub> + багаж солих. G-код: ISO 6983 (Fanuc аялга), G81/G83 өрөмдлөгийн мөчлөг.</p>",
    safety: "Програмыг машинд ачаалахаас өмнө CAM симуляц ба машины график шалгалтыг заавал хийнэ; эхний ажиллуулалтыг хурдан шилжилтийн 25 %-ийн хурдаар, нэг блокоор (single block) явуулна; багажийн ирний уртыг баригчаас хэмжиж оруулна; хамгаалалтын хаалга хаалттай, нүдний шил зүүж, хөргөх шингэний цацралтаас хамгаална.",
    steps: ["Үйлдэл (халаас, контур, өрөмдлөг) ба багажийг сонгоно", "Стратеги, aₑ, aₚ, оролтыг тохируулж замнал үүсгэнэ", "Симуляц ажиллуулж материал хасалт, мөргөлдөөнийг шалгана", "Ёроолын профилийг хэмжиж h = aₑ²/(8R)-тай тулгана", "Стратегиудын цикл хугацааг харьцуулна", "G-код гаргаж шалгана"],
    params: [
      { k: "op", n: "Үйлдэл", opts: Object.entries(OPN), v: "pocket" },
      { k: "strat", n: "Стратеги (халаас)", opts: Object.entries(STN), v: "zz" },
      { k: "tool", n: "Багаж", opts: Object.entries(CTOOL).map(([k, t]) => [k, t.n]), v: "t1" },
      { k: "mat", n: "Бэлдэцийн материал", opts: Object.entries(CKC).map(([k, m]) => [k, m[0]]), v: "al" },
      { k: "ae", n: "Хажуугийн алхам aₑ (D-ийн %)", u: "%", min: 5, max: 100, step: 5, v: 40 },
      { k: "ap", n: "Гүний алхам aₚ", u: "мм", min: 0.5, max: 20, step: 0.5, v: 2 },
      { k: "entry", n: "Оролтын арга", opts: [["ramp", "Налуу 3°"], ["helix", "Спираль (helix)"], ["plunge", "Шууд шигтгэх"]], v: "ramp" },
      { k: "cyc", n: "Өрөмдлөгийн мөчлөг", opts: [["g81", "G81 — энгийн"], ["g83", "G83 — алхамт (peck)"]], v: "g81" },
      { k: "zs", n: "Аюулгүй хавтгай Z", u: "мм", min: -5, max: 30, step: 1, v: 5 },
      { k: "grip", n: "Эвхмэгт хавчих гүн", u: "мм", min: 4, max: 24, step: 1, v: 10 },
      { k: "spd", n: "Симуляцын хурд", u: "×", min: 1, max: 40, step: 1, v: 12 },
      { k: "cv", n: "График", opts: [["h", "Үлдэх ирмэг h(aₑ)"], ["t", "Цикл хугацаа — стратеги"]], v: "h" },
    ],
    actions: [{ k: "gen", n: "Замнал үүсгэх", icon: "check", pri: true }, { k: "run", n: "Симуляц / түр зогсоох", icon: "play" }, { k: "ff", n: "Дуусгах (хурдан)", icon: "zap" }, { k: "meas", n: "Профиль хэмжих", icon: "rec" }, { k: "gcode", n: "G-код гаргах", icon: "dl" }, { k: "stock", n: "Бэлдэц шинэчлэх", icon: "reset" }],
    chart: { x: "aₑ, мм", y: "h, мкм", type: "both", series: [{ n: "Онол", c: "#2563eb" }, { n: "Хэмжсэн", c: "#e11d48" }] },
    cols: ["Үйлдэл", "Стратеги", "Багаж", "aₑ, мм", "aₚ, мм", "h онол, мкм", "h хэмжсэн, мкм", "t, мин", "MRR, см³/мин"],
    view: { pos: [0.8, 7.8, 10.4], target: [0.4, 2.0, 0] },
    reset() { seed = newSeed(); R1 = rng(seed); meas = []; tMach = 0; hmColors(); resetStock(); placeJaws(); buildTool(); tlM.emissiveIntensity = 0; Object.entries(rk).forEach(([q, g]) => (g.position.y = q === P.tool ? 0.7 : 0.5)); gen(true); X.result(null); X.ui(""); setChart(); drawMon(); },
    onParam(k) {
      if (k === "cv") { setChart(); return; }
      if (k === "spd") return;
      if (k === "mat") { hmColors(); hmUpd(); }
      if (k === "grip") placeJaws();
      if (k === "op") { if (P.op === "drill" && P.tool !== "t6") X.setParam("tool", "t6"); else if (P.op !== "drill" && P.tool === "t6") X.setParam("tool", "t1"); X.step(0); }
      if (k === "tool" || k === "op") { buildTool(); Object.entries(rk).forEach(([q, g]) => (g.position.y = q === P.tool ? 0.7 : 0.5)); X.step(0); }
      if (running || (path && pi > 1 && !done && !crash)) X.note("Параметр өөрчлөгдсөн — замналыг дахин үүсгэв");
      tlM.emissiveIntensity = 0; gen(true); gl = null; X.ui(""); setChart(); drawMon();
    },
    onAction(k) {
      if (k === "gen") { tlM.emissiveIntensity = 0; gen(false); X.ui(""); }
      else if (k === "run") {
        if (!path) { X.note("Замнал алга — «Замнал үүсгэх»", true); return; }
        if (crash) { X.note("Мөргөлдөөн гарсан — замналыг засаж дахин үүсгэнэ үү", true); return; }
        if (done) { X.note("Энэ үйлдэл дууссан. Дараагийн үйлдлээ сонгох эсвэл «Бэлдэц шинэчлэх»"); return; }
        running = !running; X.act("run", { on: running });
      } else if (k === "ff") { if (!path || crash || done) { X.note(crash ? "Мөргөлдөөн гарсан" : done ? "Аль хэдийн дууссан" : "Замнал алга", true); return; } simRun(1e9, 3e6); hmUpd(); hg.computeVertexNormals(); nDirty = false; X.act("run", { on: false }); }
      else if (k === "meas") measure();
      else if (k === "gcode") showG();
      else if (k === "stock") { resetStock(); tlM.emissiveIntensity = 0; gen(true); X.result(null); X.note("Шинэ бэлдэц тавигдлаа"); }
      drawMon();
    },
    tick(dt) {
      if (running && path && !crash) { simRun(Math.min(dt, 0.05) * +P.spd, LOW() ? 1500 : 4000); if (!running) X.act("run", { on: false }); }
      if (dirty && g10(dt)) { dirty = false; hmUpd(); }
      if (nDirty && g6(dt)) { nDirty = false; hg.computeVertexNormals(); }
      tool.position.set(pos[0], pos[1], pos[2]); if (running) tool.rotation.z -= dt * 40;
      if (dG) dG.setDrawRange(0, path ? Math.min(path.n, pi + 1) : 0);
      if (g4(dt)) { if (running || crash) drawMon(); setL(lbl, crash ? "✗ мөргөлдөөн" : `X${nf(pos[0], 1)} Y${nf(pos[1], 1)} Z${nf(pos[2], 1)}${running ? " ▶" : ""}`); }
    },
    read() {
      const t = plan ? plan.tech : camTech(opt(), []);
      return [["n", nf(t.n, 0), "эрг/мин"], ["v_f", nf(t.vf, 0), "мм/мин"], ["aₑ / aₚ", `${nf(t.ae, 2)} / ${nf(t.ap, 2)}`, "мм"], ["MRR", nf(t.mrr / 1000, 1), "см³/мин"], ["Чадал P", nf(t.P, 2), "кВт"],
        ["h онол", P.op === "pocket" ? nf(t.h * 1000, 1) : "—", "мкм"], ["Цикл хугацаа", plan ? nf(t.t, 2) : "—", "мин"], ["Явц", path ? nf(pi / path.n * 100, 0) : "0", "%"], ["Хасагдсан V", nf(vRem / 1000, 1), "см³"], ["Төлөв", crash ? "мөргөлдөөн" : done ? "дууссан" : running ? "явагдаж байна" : "бэлэн"]];
    },
    busy: () => running,
    snap: () => ({ seed, hist: hist.slice(-12), pi, run: running, crash, done, meas: meas.slice(-30) }),
    load(s) {
      if (!s) return; seed = num(s.seed, seed) >>> 0; R1 = rng(seed); meas = Array.isArray(s.meas) ? s.meas.slice(-30).map((p) => [num(p?.[0]), num(p?.[1])]) : [];
      const keep = ["op", "strat", "tool", "entry", "cyc", "mat", "ae", "ap", "zs"].map((k) => [k, P[k]]);
      const hs = Array.isArray(s.hist) ? s.hist.slice(-12).filter((h) => h && OPN[h.op] && CTOOL[h.tool] && STN[h.strat] && CKC[h.mat]) : []; replay(hs);
      keep.forEach(([k, v]) => X.setParam(k, v)); buildTool(); gen(true);
      if (s.done && path) { pi = path.n; done = true; pos[0] = path.pos[path.n * 3 - 3]; pos[1] = path.pos[path.n * 3 - 2]; pos[2] = path.pos[path.n * 3 - 1]; } else { const to = clamp(num(s.pi, 1) | 0, 1, path ? path.n : 1); let g = 0; while (path && pi < to && !crash && !done && g++ < 1e5) simRun(0.2, 2e6); }
      if (typeof s.crash === "string") crash = s.crash.slice(0, 200); running = !!s.run && !crash && !done; X.act("run", { on: running }); hmUpd(); hg.computeVertexNormals(); setChart(); drawMon();
    },
    dispose() { if (pG) { pG.dispose(); dG.dispose(); } hg.dispose(); tgG.dispose(); [hm, tlM, pmA, pmB, tgL.material].forEach((m) => m.dispose()); },
  };
  shadow(rack); shadow(mon.g);
  return I;
};

/* ======================= turn — CNC токарь ======================= */
// багаж: rn — хамрын радиус, lean = κr − 90° (гол ирийн хазайлт), ke — туслах ирийн өнцөг κ'r, le — ирний урт, w — сувгийн өргөн;
// off — багажийн геометрийн офсет [ΔX диаметр, ΔZ] турретийн суурь цэгээс (ISO 1832 ялтас) — сургалтын утга
const TTOOL = {
  1: { n: "T01 CNMG 80° r0.8 (барзгар)", ty: "turn", rn: 0.8, lean: 5, ke: 5, le: 12, off: [-12.4, 8.6], c: "#fbbf24" },
  2: { n: "T02 VNMG 35° r0.4 (өнгөлгөө)", ty: "turn", rn: 0.4, lean: 3, ke: 52, le: 16, off: [-10.2, 14.1], c: "#e5e7eb" },
  3: { n: "T03 Суваг 3 мм", ty: "groove", rn: 0.2, lean: 0, ke: 90, le: 0, w: 3, off: [-16.0, 3.0], c: "#a78bfa" },
};
// материал: нэр, k_c1.1 (Н/мм²), m_c (Kienzle), өнгө, металлик — сургалтын утга
const TMAT = { c45: ["Ган C45", 1700, 0.25, "#9aa4b1", 0.75], al: ["Хөнгөн цагаан 6061", 700, 0.25, "#d4d9e0", 0.3] };
const LST = 101, RST = 25, DZC = 0.2, VR = 12000, NMAX = 4000, PMAX = 7.5, ETA = 0.8, HOME = [150, 40];
const TPRE = {
  step: ["Шаттай гол: G71/G70 + суваг", "O0001 (ШАТТАЙ ГОЛ)\nG21 G40 G99\nG50 S3000\nT0101 (CNMG R0.8)\nG96 S200 M03\nG00 X54. Z0. M08\nG01 X-1.6 F0.2 (НҮҮР ЗАСАХ)\nG00 Z2.\nX52.\nG71 U2. R0.5\nG71 P10 Q20 U0.4 W0.1 F0.25\nN10 G00 X24.\nG01 Z0. F0.1\nX30. Z-3.\nZ-25.\nG02 X40. Z-30. R5.\nG01 Z-50.\nX44.\nX48. Z-52.\nZ-70.\nN20 X52.\nG00 X80. Z30.\nT0202 (VNMG R0.4)\nG96 S250 M03\nG00 X52. Z2.\nG70 P10 Q20\nG00 X80. Z30.\nT0303 (СУВАГ 3 ММ)\nG97 S700 M03\nG00 Z-50.\nX44.\nG01 X34. F0.05\nG04 P500\nG00 X44.\nX80. Z30. M09\nM05\nM30"],
  man: ["Гар програм: G01/G02/G03", "O0002 (ГАР ПРОГРАМ)\nG21 G40 G99\nG50 S2500\nT0101\nG96 S180 M03\nG00 X54. Z0. M08\nG01 X-1.6 F0.2\nG00 Z2.\nX46.\nG01 Z-45. F0.25\nG00 U1. Z2.\nX42.\nG01 Z-28.\nG00 U1. Z2.\nX38.\nG01 Z-25.\nG02 X44. Z-28. R3.\nG01 X46.\nG00 U1. Z2.\nX34.\nG01 Z-10.\nG03 X38. Z-12. R2.\nG00 X80. Z30. M09\nM30"],
  flank: ["Алдаатай: буурах конус T01-ээр", "O0003 (БУУРАХ КОНУС)\nG21 G40 G99\nG50 S2500\nT0101\nG96 S180 M03\nG00 X52. Z2. M08\nX46.\nG01 Z-45. F0.25\nG00 U1. Z2.\nX42.\nG01 Z-45. F0.2\nG00 U1. Z2.\nX42.\nG01 Z-20.\nX36. Z-32. (14° БУУРНА)\nZ-45.\nX50.\nG00 X80. Z30.\nM30"],
  rapid: ["Алдаатай: G00 материалд", "O0004 (G00 АЛДАА)\nG21 G40 G99\nT0101\nG96 S180 M03\nG00 X40. Z-10. M08\nG01 X30. F0.2\nG00 X80. Z30.\nM30"],
};
// G-код задлагч (ISO 6983, Fanuc аялга): блок бүр {ln, N, w, g[], m[]}
function tParse(src) {
  const B = [], E = [], lines = String(src || "").replace(/\r/g, "").split("\n").slice(0, 400), OKG = [0, 1, 2, 3, 4, 18, 21, 28, 40, 50, 54, 70, 71, 96, 97, 98, 99], OKM = [0, 1, 3, 4, 5, 8, 9, 30];
  lines.forEach((raw, ln) => {
    if (E.length > 6) return;
    let s = raw.replace(/\([^)]*\)?/g, " ").replace(/;.*$/, "").toUpperCase().replace(/\s+/g, "");
    if (!s || s === "%") return; s = s.replace(/^O\d+/, ""); if (!s) return;
    const b = { ln, N: null, w: {}, g: [], m: [] }, re = /([A-Z])([-+]?(?:\d+\.?\d*|\.\d+))/y; let p = 0;
    while (p < s.length) {
      re.lastIndex = p; const mm = re.exec(s); if (!mm) { E.push(`${ln + 1}-р мөр: «${s.slice(p, p + 8)}» танигдсангүй`); return; } p = re.lastIndex;
      const L = mm[1], v = +mm[2];
      if (L === "G") { const g = Math.round(v); if (!OKG.includes(g)) { E.push(`${ln + 1}-р мөр: G${g} дэмжигдэхгүй` + (g === 41 || g === 42 ? " (хамрын радиусын нөхөлтгүй, G40)" : g === 20 ? " (зөвхөн G21, мм)" : "")); return; } b.g.push(g); }
      else if (L === "M") { const m = Math.round(v); if (!OKM.includes(m)) { E.push(`${ln + 1}-р мөр: M${m} дэмжигдэхгүй`); return; } b.m.push(m); }
      else if (L === "N") b.N = Math.round(v);
      else if ("XZUWRIKFSTPQ".includes(L)) { if (L in b.w) { E.push(`${ln + 1}-р мөр: ${L} үг давхардсан`); return; } b.w[L] = v; }
      else { E.push(`${ln + 1}-р мөр: ${L} хаяг дэмжигдэхгүй`); return; }
    }
    if (b.g.includes(50) && (b.w.X != null || b.w.Z != null)) { E.push(`${ln + 1}-р мөр: G50 X/Z (координат тогтоох) оронд G54 ашиглана`); return; }
    B.push(b);
  });
  return { B, E };
}
// G02/G03 нумын төв (z, r хавтгай, Z баруун, X дээш харагдацад G02 — цагийн зүүний дагуу)
function arcCtr(z0, r0, z1, r1, R, cw) {
  const dz = z1 - z0, dr = r1 - r0, L = Math.hypot(dz, dr); if (L < 1e-9 || Math.abs(R) < L / 2 - 1e-4) return null;
  const h = Math.sqrt(Math.max(0, R * R - L * L / 4)), s = (cw ? 1 : -1) * (R < 0 ? -1 : 1);
  return [(z0 + z1) / 2 + s * h * dr / L, (r0 + r1) / 2 - s * h * dz / L];
}
function mkMove(k, z0, r0, z1, r1, f, ln, c, cw) {
  const m = { k, z0, r0, z1, r1, f, ln, c: null, a0: 0, sw: 0, R: 0, L: Math.hypot(z1 - z0, r1 - r0) };
  if (c) { m.c = c; m.R = Math.hypot(z0 - c[0], r0 - c[1]); m.a0 = Math.atan2(r0 - c[1], z0 - c[0]); let sw = Math.atan2(r1 - c[1], z1 - c[0]) - m.a0;
    if (cw) { while (sw > 1e-9) sw -= TAU; if (Math.abs(sw) < 1e-9) sw = -TAU; } else { while (sw < -1e-9) sw += TAU; if (Math.abs(sw) < 1e-9) sw = TAU; } m.sw = sw; m.L = Math.abs(sw) * m.R; }
  return m;
}
// контурын блокууд (N_P … N_Q)-аас нүүдэл ба цэгүүд: G71 Type I-д Z буурах, X өсөх (монотон) байх ёстой
function tContour(B, i0, i1, z, x, mode, f) {
  const M = [], pts = [[z, x / 2]]; let err = null, fatal = false;
  for (let i = i0; i <= i1 && !err; i++) {
    const b = B[i]; for (const g of b.g) if (g <= 3) mode = g; if (b.w.F != null) f = b.w.F;
    if (b.w.X == null && b.w.Z == null && b.w.U == null && b.w.W == null) continue;
    const z1 = b.w.Z ?? z + (b.w.W || 0), x1 = b.w.X ?? x + (b.w.U || 0); let c = null;
    if (mode >= 2) { c = b.w.R != null ? arcCtr(z, x / 2, z1, x1 / 2, b.w.R, mode === 2) : b.w.I != null || b.w.K != null ? [z + (b.w.K || 0), x / 2 + (b.w.I || 0)] : null; if (!c) { err = `${b.ln + 1}-р мөр: нумын R хэт бага эсвэл төв алга`; break; } }
    const m = mkMove(mode ? 1 : 0, z, x / 2, z1, x1 / 2, f, b.ln, c, mode === 2);
    if (c && (m.R > 1000 || m.L > 600)) { err = `${b.ln + 1}-р мөр: нум хэт урт эсвэл R хэт том (R = ${nf(m.R, 0)} мм, L = ${nf(m.L, 0)} мм)`; fatal = true; break; }
    M.push(m);
    const n = c ? Math.min(3000, Math.max(2, Math.ceil(m.L / 0.2))) : 1; for (let j = 1; j <= n; j++) { if (c) { const a = m.a0 + m.sw * j / n; pts.push([c[0] + m.R * Math.cos(a), c[1] + m.R * Math.sin(a)]); } else pts.push([z1, x1 / 2]); }
    z = z1; x = x1;
  }
  if (!err && pts.length < 2) { err = "P…Q контурт X/Z (U/W) нүүдэл алга"; fatal = true; }
  for (let i = 2; i < pts.length && !err; i++) if (pts[i][0] > pts[i - 1][0] + 1e-6 || pts[i][1] < pts[i - 1][1] - 1e-6) err = "G71 Type I: контур монотон биш (Z буурахад X өсөх ёстой)";
  return { M, pts, err, fatal, z, x, f };
}
const kInt = (pts, z) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; if (z <= a[0] + 1e-9 && z >= b[0] - 1e-9) return Math.abs(a[0] - b[0]) < 1e-9 ? Math.max(a[1], b[1]) : a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]); } return null; };

MT.turn = (X) => {
  const P = X.p, K = 0.035, AX = -1.2, AY = 3.6, NC = Math.round(LST / DZC), SEG = LOW() ? 24 : 40, NP = NC + 2, NCH = LOW() ? 150 : 400;
  const R = new Float32Array(NC), PZ = [0, 0, 0, 0], st = {}, TL = {}; Object.keys(TTOOL).forEach((k) => (TL[k] = Object.assign({}, TTOOL[k])));
  let seed = newSeed(), R1 = rng(seed), RV = rng(seed ^ 0x5bd1e995), Z0m = null, src = "", B = [], E = [], pc = 0, Q = [], qi = 0, mv = null, ms = 0, running = false, done = false, alarm = null, hadAlarm = false;
  let mz = HOME[0], mr = HOME[1], mvLim = Infinity, fNow = 0, runSrc = "", tMach = 0, nMoves = 0, blockOpen = false, ffMode = false, curLn = -1, design = null, ez = 0, ex = 0, uiBox = null, dirtyTxt = false;
  let wv = 0, wt = 0, wrv = 0, lastRV = 0, fcNow = 0, pNow = 0, fcMax = 0, pMx = 0, volT = 0, volF = 0, raF = null, hist = [], lDirty = true, spinA = 0, nNow = 0;
  const g10 = gate(10), g4 = gate(4);
  // машин: хэвтэр, толгой, патрон (эргэлттэй бүлэг sp), бэлдэц (LatheGeometry), хойд тулгуур
  const bed = X.rbox(11.5, 0.7, 3.2, 0.1, "#475569", { m: 0.4, r: 0.5 }); X.add(bed, 0.6, 0, -0.4); X.tag(bed, "Налуу хэвтэр, чиглүүрүүд (X, Z тэнхлэг)");
  const hs = X.rbox(2.6, 5.4, 3.0, 0.12, "#1e3a8a", { m: 0.3, r: 0.5 }); X.add(hs, -4.9, 0, -0.4); X.tag(hs, "Толгойн хэсэг: гол тэнхлэгийн мотор (P_max 7.5 кВт, n_max 4000 эрг/мин)");
  const ax = new T.Group(); ax.rotation.z = -Math.PI / 2; ax.scale.setScalar(K); X.add(ax, AX, AY, 0);
  const sp = new T.Group(); ax.add(sp);
  const chM = X.mat("#64748b", { m: 0.7, r: 0.35 }), ch = new T.Mesh(new T.CylinderGeometry(65, 65, 60, 40), chM); ch.position.y = -40; sp.add(ch);
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3, j = new T.Mesh(new T.BoxGeometry(26, 20, 22), X.mat("#94a3b8", { m: 0.8, r: 0.3 })); j.position.set(Math.cos(a) * 38, -10, Math.sin(a) * 38); j.rotation.y = -a; sp.add(j); }
  X.tag(ch, "Гурван эрүүт патрон: бэлдэцийг Zm −20…0 хооронд хавчина; багаж ойртвол мөргөлдөнө");
  const grip = new T.Mesh(new T.CylinderGeometry(RST, RST, 20, 32), own(X, TMAT.c45[3], { m: 0.7, r: 0.35 })); grip.position.y = -10; sp.add(grip);
  const lp = []; for (let i = 0; i < NP; i++) lp.push(new T.Vector2(i === 0 || i === NP - 1 ? 0 : RST, i === 0 ? 0 : i === NP - 1 ? LST : (i - 0.5) * DZC));
  const wg = new T.LatheGeometry(lp, SEG); wg.attributes.position.setUsage(T.DynamicDrawUsage); wg.attributes.normal.setUsage(T.DynamicDrawUsage);
  const wM = own(X, TMAT.c45[3], { m: 0.75, r: 0.32, side: 1 }), work = new T.Mesh(wg, wM); work.castShadow = true; sp.add(work);
  X.tag(work, "Бэлдэц Ø50 × 101 (r(z) массив, 0.2 мм алхам): багажийн хамрын тойрог ба ирүүдээр хасна");
  const SN = new Float32Array(SEG + 1), CS = new Float32Array(SEG + 1); for (let j = 0; j <= SEG; j++) { SN[j] = Math.sin(TAU * j / SEG); CS[j] = Math.cos(TAU * j / SEG); }
  function lathe() {
    const pa = wg.attributes.position.array, na = wg.attributes.normal.array;
    for (let i = 0; i < NP; i++) {
      const r = i === 0 || i === NP - 1 ? 0 : R[i - 1], y = i === 0 ? 0 : i === NP - 1 ? LST : (i - 0.5) * DZC; let nr = 0, ny = i === 0 ? -1 : 1;
      if (i > 0 && i < NP - 1) { const ra = i === 1 ? R[0] : R[i - 2], rb = i === NP - 2 ? 0 : R[i], ya = i === 1 ? 0 : (i - 1.5) * DZC, yb = i === NP - 2 ? LST : (i + 0.5) * DZC, l = Math.hypot(yb - ya, rb - ra) || 1; nr = (yb - ya) / l; ny = -(rb - ra) / l; }
      for (let j = 0; j <= SEG; j++) { const k = (j * NP + i) * 3; pa[k] = r * SN[j]; pa[k + 1] = y; pa[k + 2] = r * CS[j]; na[k] = nr * SN[j]; na[k + 1] = ny; na[k + 2] = nr * CS[j]; }
    }
    wg.attributes.position.needsUpdate = true; wg.attributes.normal.needsUpdate = true;
  }
  // багажийн бүлэг (налуу хэвтрийн арын туррет): xg-ийн x — радиал (дээш, хойш 45°), y — Z тэнхлэг
  const xg = new T.Group(); xg.rotation.y = 3 * Math.PI / 4; ax.add(xg); const tg = new T.Group(); xg.add(tg);
  const tur = new T.Mesh(new T.BoxGeometry(46, 70, 80), X.mat("#334155", { m: 0.5, r: 0.4 })); tur.position.set(112, 10, 0); tg.add(tur);
  const tvis = {}; Object.entries(TTOOL).forEach(([k, t]) => {
    const g = new T.Group(); let ig;
    if (t.ty === "turn") { const sh = new T.Shape(), mx = Math.cos(t.lean * D2R) * t.le, my = Math.sin(t.lean * D2R) * t.le, ex2 = Math.sin(t.ke * D2R) * t.le, ey = Math.cos(t.ke * D2R) * t.le; sh.moveTo(0, 0); sh.lineTo(mx, my); sh.lineTo(mx + ex2, my + ey); sh.lineTo(ex2, ey); sh.closePath(); ig = new T.ExtrudeGeometry(sh, { depth: 5, bevelEnabled: false }); ig.translate(0, 0, -2.5); }
    else { ig = new T.BoxGeometry(26, t.w, 4); ig.translate(13, t.w / 2, 0); }
    g.add(new T.Mesh(ig, X.mat(t.c, { m: 0.6, r: 0.35 }))); const sk = new T.Mesh(new T.BoxGeometry(70, 20, 20), X.mat("#1f2937", { m: 0.5, r: 0.4 })); sk.position.set(t.ty === "turn" ? 50 : 55, t.ty === "turn" ? 10 : 1.5, -12); g.add(sk);
    g.visible = k === "1"; tg.add(g); tvis[k] = g; X.tag(g, t.n);
  });
  // зоргодос (Points), шинжилгээний түр вектор
  const cg = dynBuf(NCH), cp = cg.attributes.position.array, cv = new Float32Array(NCH * 3), cl = new Float32Array(NCH), cm = new T.PointsMaterial({ color: X.col("#cbd5e1"), size: 0.06, sizeAttenuation: true }); cg.setDrawRange(0, NCH);
  for (let i = 0; i < NCH; i++) cp[i * 3 + 1] = -50; const chips = new T.Points(cg, cm); chips.frustumCulled = false; X.add(chips, 0, 0, 0); const V3 = new T.Vector3();
  const mon = X.monitor({ w: 4.6, h: 2.9 }); X.add(mon.g, 6.2, 1.0, -2.6, -0.55); X.tag(mon.g, "CNC удирдлага: програм, координат, горимууд, ачаалал");
  const lbl = X.label("", [0.8, 0.6, 1.6], { cls: "big" }), lz = X.label("", [AX + LST * K, AY + 1.6, 0]);
  const tool = () => TL[st.t] || TL[1], lLz = () => setL(lz, Z0m == null ? "" : "Z0");
  const face = () => { for (let i = NC - 1; i >= 0; i--) if (R[i] > 1e-3) return (i + 1) * DZC; return 0; };
  function stInit() { Object.assign(st, { mode: 0, f: 0, s: 0, css: false, smax: NMAX, fpr: true, spin: 0, cool: false, end: false, g71: null }); if (!st.t) { st.t = 1; st.to = 1; } offs(); syncW(); }
  function offs() { const t = TL[st.t], a = st.to && TL[st.to] ? TL[st.to].off : [0, 0]; ex = t.off[0] - a[0]; ez = t.off[1] - a[1]; }
  function syncW() { st.z = mz - (Z0m ?? 0) - ez; st.x = (mr - ex / 2) * 2; }
  function showTool() { Object.entries(tvis).forEach(([k, g]) => (g.visible = +k === st.t)); }
  function rpm() { if (!st.spin) return 0; const n = st.css ? 1000 * st.s / (Math.PI * Math.max(2, 2 * Math.abs(mr))) : st.s; return clamp(n, 0, Math.min(st.smax, NMAX)); }
  function setAlarm(msg) { alarm = msg; hadAlarm = true; running = false; ffMode = false; X.act("run", { on: false }); X.note(msg, true);
    X.result(`<b>ALARM:</b> ${esc(msg)}. Програм зогслоо (${curLn + 1}-р мөр). Шалтгааныг засаад «Шинэ бэлдэц», дараа нь «Цикл эхлүүлэх».`); }
  // r(z) массиваас багажийн хэлбэрээр хасах: эргэх тойрог (rn), туслах ир (κ'r), сувгийн ир; G00 үед зөвхөн шалгана
  function cutAt(zt, rt, rapid, dzt, drt) {
    const t = tool(); let za, zb, cz = 0, cr = 0, dzt0 = 0, tk = 0, rk = 0;
    if (zt < 0.5 && rt < 80) { setAlarm(`Багаж патронд мөргөлдлөө (Zm ${nf(zt, 1)} мм)`); return 0; }
    if (t.ty === "groove") { za = zt; zb = zt + t.w; } else { cz = zt + t.rn; cr = rt + t.rn; dzt0 = t.rn * Math.sin(t.ke * D2R); tk = Math.tan(t.ke * D2R); rk = t.rn / Math.cos(t.ke * D2R); za = cz - t.rn; zb = cz + dzt0 + t.le * Math.cos(t.ke * D2R); }
    const i0 = Math.max(0, Math.ceil(za / DZC - 0.5)), i1 = Math.min(NC - 1, Math.floor(zb / DZC - 0.5)); let vol = 0, rv = 0, hit = 0, eHit = 0; lastRV = 0;
    for (let i = i0; i <= i1; i++) {
      const z = (i + 0.5) * DZC; let rb;
      if (t.ty === "groove") rb = rt; else { const d = z - cz; rb = d <= dzt0 ? cr - Math.sqrt(Math.max(0, t.rn * t.rn - d * d)) : cr - rk + d * tk; }
      if (R[i] > rb + 1e-4) { const nr = Math.max(0, rb); if (rapid) { hit = Math.max(hit, R[i] - nr); continue; } if (t.ty !== "groove" && z - cz > dzt0 + 1e-6) eHit = Math.max(eHit, R[i] - nr); const dv = Math.PI * (R[i] * R[i] - nr * nr) * DZC; vol += dv; rv += dv * (R[i] + nr) / 2; R[i] = nr; }
    }
    if (hit > 0.02) { setAlarm(`Хурдан шилжилт (G00) материалд ${nf(hit, 2)} мм орлоо`); return 0; }
    if (vol > 0 && t.ty === "turn" && dzt < -1e-3 && drt < -1e-3 && Math.atan2(-drt, -dzt) > (t.ke + 0.5) * D2R && eHit > 0.02) { setAlarm(`Ирний туслах ир (κ'r = ${t.ke}°) материалд шүргэлээ: контурын налуу ${nf(Math.atan2(-drt, -dzt) / D2R, 0)}° > ${t.ke}° — ${t.ke < 30 ? "нарийн ялтас (VNMG, T02) сонго" : "контурыг хуваа"}`); return 0; }
    if (vol > 0) lDirty = true; lastRV = rv; return vol;
  }
  function posAt(m, s) { const u = m.L > 1e-9 ? s / m.L : 1; if (m.c) { const a = m.a0 + m.sw * u, sg = m.sw < 0 ? -1 : 1; PZ[0] = m.c[0] + m.R * Math.cos(a); PZ[1] = m.c[1] + m.R * Math.sin(a); PZ[2] = -Math.sin(a) * sg; PZ[3] = Math.cos(a) * sg; }
    else { PZ[0] = m.z0 + (m.z1 - m.z0) * u; PZ[1] = m.r0 + (m.r1 - m.r0) * u; PZ[2] = m.L > 1e-9 ? (m.z1 - m.z0) / m.L : 0; PZ[3] = m.L > 1e-9 ? (m.r1 - m.r0) / m.L : 0; } }
  // блок гүйцэтгэх → нүүдлийн дараалал Q
  function pushMv(k, z1, x1, f, ln, c, cw) { const m = mkMove(k, st.z, st.x / 2, z1, x1 / 2, f, ln, c, cw); Q.push(m); st.z = z1; st.x = x1; return m; }
  function exec(b) {
    const w = b.w; Q.length = 0; qi = 0;
    for (const g of b.g) { if (g <= 3) st.mode = g; else if (g === 96) st.css = true; else if (g === 97) st.css = false; else if (g === 98) st.fpr = false; else if (g === 99) st.fpr = true; else if (g === 50 && w.S != null) st.smax = w.S; }
    if (w.T != null) { const tn = Math.floor(w.T / 100), on = Math.round(w.T % 100); if (!TL[tn]) { setAlarm(`T${String(w.T).padStart(4, "0")}: ийм багаж турретэд алга`); return; } st.t = tn; st.to = on; offs(); syncW(); showTool(); Q.push({ dw: 1.5 }); }
    if (w.F != null) st.f = w.F; if (w.S != null && !b.g.includes(50)) st.s = w.S;
    for (const m of b.m) { if (m === 3) st.spin = 1; else if (m === 4) st.spin = -1; else if (m === 5) st.spin = 0; else if (m === 8) st.cool = true; else if (m === 9) st.cool = false; else if (m === 30) st.end = true; else if (m === 0 || m === 1) st.stop = true; }
    if (b.g.includes(4)) { Q.push({ dw: w.P != null ? num(w.P / 1000, 0, 0, 60) : num(w.X, 0, 0, 60) }); return; }
    if (b.g.includes(28)) { pushMv(0, st.z, (HOME[1] - ex / 2) * 2, 0, b.ln); pushMv(0, HOME[0] - Z0m - ez, st.x, 0, b.ln); return; }
    if (b.g.includes(71)) {
      if (w.P == null) { st.g71 = { d: num(w.U, 2, 0.1, 10), e: num(w.R, 0.5, 0, 5) }; return; }
      const i0 = B.findIndex((q) => q.N === w.P), i1 = B.findIndex((q) => q.N === w.Q);
      if (i0 < 0 || i1 < i0) { setAlarm(`G71: N${w.P}…N${w.Q} блок олдсонгүй`); return; }
      const zs = st.z, xs = st.x, f = w.F ?? st.f, d = st.g71?.d ?? 2, e = st.g71?.e ?? 0.5, du = num(w.U, 0.4, 0, 5), dw = num(w.W, 0.1, 0, 5), C = tContour(B, i0, i1, zs, xs, st.mode, f);
      if (C.err) { setAlarm(C.err); return; }
      const S = C.pts.slice(1).map(([z, r]) => [z + dw, r + du / 2]); if (!S.length) { setAlarm("G71: P…Q контурт нүүдэл алга"); return; }
      design = C.pts.slice(1); const rmin = S[0][1];
      for (let rl = xs / 2 - d, g = 0; rl > rmin + 1e-6 && g < 200; rl -= d, g++) {
        let zE = S[S.length - 1][0]; for (let i = 1; i < S.length; i++) if (S[i][1] >= rl) { const a = S[i - 1], c = S[i]; zE = c[1] - a[1] > 1e-9 ? a[0] + (c[0] - a[0]) * (rl - a[1]) / (c[1] - a[1]) : c[0]; break; }
        pushMv(0, zs, rl * 2, f, b.ln); pushMv(1, zE, rl * 2, f, b.ln); pushMv(1, zE + e, (rl + e) * 2, f, b.ln); pushMv(0, zs, (rl + e) * 2, f, b.ln);
      }
      pushMv(0, zs, S[0][1] * 2, f, b.ln); S.forEach(([z, r]) => pushMv(1, z, r * 2, f, b.ln)); pushMv(0, st.z, xs, f, b.ln); pushMv(0, zs, xs, f, b.ln);
      pc = i1 + 1; return;
    }
    if (b.g.includes(70)) {
      const i0 = B.findIndex((q) => q.N === w.P), i1 = B.findIndex((q) => q.N === w.Q);
      if (i0 < 0 || i1 < i0) { setAlarm(`G70: N${w.P}…N${w.Q} блок олдсонгүй`); return; }
      const zs = st.z, xs = st.x, C = tContour(B, i0, i1, zs, xs, st.mode, st.f); if (C.err && (C.fatal || !C.M.length)) { setAlarm(C.err); return; }
      if (!C.err) design = C.pts.slice(1);
      C.M.forEach((m) => { Q.push(m); }); st.z = C.z; st.x = C.x; pushMv(0, zs, xs, st.f, b.ln); return;
    }
    const hasM = w.X != null || w.Z != null || w.U != null || w.W != null; if (!hasM) return;
    const z1 = w.Z ?? st.z + (w.W || 0), x1 = w.X ?? st.x + (w.U || 0); let c = null;
    if (st.mode >= 2) { c = w.R != null ? arcCtr(st.z, st.x / 2, z1, x1 / 2, w.R, st.mode === 2) : w.I != null || w.K != null ? [st.z + (w.K || 0), st.x / 2 + (w.I || 0)] : null; if (!c) { setAlarm(`${b.ln + 1}-р мөр: нумын R хэт бага эсвэл I/K алга`); return; } }
    pushMv(st.mode ? 1 : 0, z1, x1, st.f, b.ln, c, st.mode === 2);
  }
  function finish() { done = true; running = false; X.act("run", { on: false }); X.step(3); if (hadAlarm) X.step(5); pushH();
    X.result(`<b>Програм дууслаа (M30).</b> Цикл хугацаа ${nf(tMach / 60, 2)} мин; хасагдсан эзлэхүүн ${nf(volT / 1000, 1)} см³; F<sub>c,max</sub> = ${nf(fcMax, 0)} Н, P<sub>max</sub> = ${nf(pMx, 2)} кВт${raF != null ? `; өнгөлгөөний онолын Ra = f²/(32·r<sub>ε</sub>) = ${nf(raF, 2)} мкм` : ""}. Одоо штангенциркулиар хэмжинэ үү.`); setChart(); drawMon(); }
  // симуляцыг машины tm секундээр урагшлуулна; гэнэтийн алдаа гарвал ALARM болгож running/ffMode-г буулгана
  function stepSim(tm) { try { stepCore(tm); } catch (e) { setAlarm(`Програмын дотоод алдаа (${curLn + 1}-р мөр)`); } }
  function stepCore(tm) {
    let guard = 0;
    while (tm > 1e-9 && running && !alarm && guard++ < 400000) {
      if (!mv) {
        if (qi < Q.length) { mv = Q[qi++]; ms = 0; continue; }
        if (blockOpen && !ffMode && (P.sb || st.stop)) { blockOpen = false; st.stop = false; running = false; X.act("run", { on: false }); if (P.sb) X.step(2); break; }
        if (st.end || pc >= B.length) { finish(); break; }
        const b = B[pc++]; curLn = b.ln; exec(b); blockOpen = true; continue;
      }
      if (mv.dw != null) { const d = Math.min(tm, mv.dw - ms); ms += d; tm -= d; tMach += d; if (ms >= mv.dw - 1e-9) mv = null; continue; }
      const n = rpm(); nNow = n;
      if (mv.k && !st.spin) { setAlarm("Гол тэнхлэг эргэхгүй байхад зүсэх (G01) нүүдэл — M03 өгнө үү"); break; }
      fNow = mv.k ? mv.f : 0; const fr = mv.k ? (st.fpr ? mv.f * n : mv.f) : VR, v = fr / 60;
      if (v <= 1e-6) { setAlarm("Тэжээл F = 0"); break; }
      const go = Math.min(mv.L - ms, v * tm, 1.0), ns = Math.max(1, Math.ceil(go / 0.1)), dts = go / v / ns;
      for (let s = 1; s <= ns && !alarm; s++) {
        posAt(mv, ms + go * s / ns); mz = PZ[0] + Z0m + ez; mr = PZ[1] + ex / 2;
        if (mz > 240 || mr > 130) { setAlarm("OT: тэнхлэгийн зааглалт хэтэрлээ"); break; }
        const vo = cutAt(mz, mr, !mv.k, PZ[2], PZ[3]); volT += vo; volF += vo; wv += vo; wrv += lastRV; wt += dts;
        if (wt >= 0.25) sample(n);
      }
      if (alarm) break;
      ms += go; tm -= go / v; tMach += go / v; if (ms >= mv.L - 1e-9) { mv = null; nMoves++; if (nMoves >= mvLim) { running = false; break; } }
    }
  }
  function sample(n) {
    const D = wv > 0 ? Math.max(2, 2 * wrv / wv) : Math.max(2, 2 * Math.abs(mr)), vcm = Math.PI * D * n / 1000, mrr = wv / wt, frev = st.fpr ? fNow : n > 0 ? fNow / n : 0, m = TMAT[P.mat] || TMAT.c45;
    const A = vcm > 0 ? mrr / (vcm * 1000 / 60) : 0, kc = m[1] * Math.pow(Math.max(0.02, frev), -m[2]); fcNow = fin(kc * A); pNow = fin(fcNow * vcm / 60000);
    if (wv > 0 && st.t === 2) raF = frev * frev / (32 * TL[2].rn) * 1000;
    fcMax = Math.max(fcMax, fcNow); pMx = Math.max(pMx, pNow); if (P.cv !== "prof") X.plot(0, +tMach.toFixed(2), Math.round(fcNow));
    wv = 0; wt = 0; wrv = 0; if (pNow / ETA > PMAX) setAlarm(`Гол тэнхлэгийн хэт ачаалал: P/η = ${nf(pNow / ETA, 1)} кВт > ${PMAX} кВт — a_p эсвэл f-г багасга`);
  }
  function resetProg() { pc = 0; Q.length = 0; qi = 0; mv = null; ms = 0; done = false; alarm = null; running = false; blockOpen = false; curLn = -1; nMoves = 0; tMach = 0; volT = 0; fcMax = 0; pMx = 0; raF = null; design = null; stInit(); X.act("run", { on: false }); }
  function pushH() { if (nMoves > 0 && Z0m != null) { hist.push({ src: runSrc, z0: Z0m, nm: nMoves }); if (hist.length > 6) hist.shift(); } }
  function parse(fromUI) {
    if (fromUI && uiBox) { const ta = uiBox.querySelector("[data-g]"); if (ta) src = ta.value.slice(0, 8000); }
    if (!done) pushH(); const r = tParse(src); B = r.B; E = r.E; runSrc = src; dirtyTxt = false; resetProg();
    const eb = uiBox?.querySelector("[data-ge]"); if (eb) { eb.textContent = E.length ? E.join("\n") : `${B.length} блок ачаалагдлаа`; eb.style.color = E.length ? "#b91c1c" : "#15803d"; }
    if (E.length) { X.note(E[0], true); return false; } X.step(0); drawMon(); return true;
  }
  function buildUI() {
    uiBox = X.ui(`<label style="display:block;font-weight:700;margin:4px 0" for="mt-gcode">G-код засварлагч (ISO 6983 / Fanuc)</label><textarea id="mt-gcode" data-g rows="12" spellcheck="false" autocomplete="off" style="width:100%;box-sizing:border-box;font:13px/1.35 ui-monospace,Consolas,monospace;padding:8px;border-radius:10px;border:1px solid #cbd5e1;background:#0f172a;color:#e2e8f0;resize:vertical">${esc(src)}</textarea><div data-ge role="status" aria-live="polite" style="font-size:12px;white-space:pre-wrap;margin-top:4px"></div>`);
    const ta = uiBox.querySelector("[data-g]"); ta?.addEventListener("input", () => { dirtyTxt = true; });
  }
  function loadPreset() { src = (TPRE[P.prog] || TPRE.step)[1]; buildUI(); parse(false); }
  function newStock() { R.fill(RST); lDirty = true; resetProg(); hist = []; mz = HOME[0]; mr = HOME[1]; syncW(); }
  function touch() {
    const f = face(), zt = num(P.zt, 1, -2, 3); Z0m = f - zt; mz = f; mr = RST + 3; syncW(); X.step(1); lDirty = true;
    X.result(`<b>Z тэг тогтоолоо:</b> багажийг нүүрэнд хүргэж Z = ${nf(zt, 2)} гэж оруулав → G54 Z = ${nf(Z0m, 2)} мм (машины). Нүүрийг засах G01 X−1.6 нь ${nf(zt, 2)} мм хасна.`); drawMon();
  }
  function measure() {
    if (Z0m == null) { X.note("Эхлээд Z тэг тогтооно уу", true); return; }
    const zw = num(P.mz, -10, -100, 0), i = Math.floor((zw + Z0m) / DZC); if (i < 0 || i >= NC) { X.note("Хэмжих цэг бэлдэцээс гадуур байна", true); return; }
    const D = Math.round((2 * R[i] + R1.g() * 0.005) * 100) / 100, dn = design ? kInt(design, zw) : null, Dn = dn != null ? 2 * dn : null, fw = face() - Z0m, it = Dn == null ? null : Dn <= 3 ? 0.025 : Dn <= 6 ? 0.030 : Dn <= 10 ? 0.036 : Dn <= 18 ? 0.043 : Dn <= 30 ? 0.052 : Dn <= 50 ? 0.062 : Dn <= 80 ? 0.074 : 0.087; // ISO 286-1 IT9
    const dlt = Dn != null ? D - Dn : null, ok = dlt != null && Math.abs(dlt) <= it / 2 + 1e-9;
    X.row([(TPRE[P.prog] || TPRE.step)[0].split(":")[0], +zw.toFixed(1), Dn != null ? +Dn.toFixed(2) : "—", +D.toFixed(2), dlt != null ? +dlt.toFixed(3) : "—", +fw.toFixed(2), raF != null ? +raF.toFixed(2) : "—", +(tMach / 60).toFixed(2)]);
    X.result(`<b>Штангенциркуль (0.01 мм):</b> Z = ${nf(zw, 1)} дээр D = ${D.toFixed(2)} мм` + (Dn != null ? `; чертёж (G70 контур) Ø${Dn.toFixed(2)} js9 (±${(it / 2 * 1000).toFixed(0)} мкм) → Δ = ${(dlt * 1000).toFixed(0)} мкм — <b>${ok ? "тэнцэв" : "тэнцээгүй"}</b>` : "; энэ програмд G70/G71 контур алга") +
      `. Нүүрний байрлал Z = ${fw.toFixed(2)} мм${Math.abs(fw) > 0.05 ? " — Z тэг буруу эсвэл нүүр засаагүй" : ""}.` + (Dn != null && !ok && Math.abs(dlt) < 1.2 ? " Конус, нумын хэсэгт G40 (хамрын радиусын нөхөлтгүй) үед r<sub>ε</sub>-ээс хамаарсан хэлбэрийн алдаа гарна." : ""));
    X.step(4); setChart();
  }
  function setChart() {
    if (P.cv === "prof") { X.chartCfg({ x: "Z, мм (ажлын)", y: "D, мм", type: "line", series: [{ n: "Чертёж (контур)", c: "#2563eb" }, { n: "Бодит r(z)·2", c: "#e11d48" }] });
      if (design) X.plotSet(0, design.map(([z, r]) => [+z.toFixed(2), +(2 * r).toFixed(3)])); const a = []; if (Z0m != null) for (let i = 0; i < NC; i += 5) a.push([+((i + 0.5) * DZC - Z0m).toFixed(2), +(2 * R[i]).toFixed(3)]); X.plotSet(1, a); return; }
    X.chartCfg({ x: "t, с (машины)", y: "F_c, Н", type: "line", series: [{ n: "Зүсэх хүч F_c = k_c·A", c: "#e11d48" }] });
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, t = tool(), n = nNow, vc = Math.PI * 2 * Math.abs(mr) * n / 1000, lines = src.split("\n");
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); c.fillStyle = alarm ? "#7f1d1d" : "#1e293b"; c.fillRect(0, 0, W, 48);
    txt(c, `CNC токарь · ${P.sb ? "НЭГ БЛОК" : "АВТОМАТ"} · ${alarm ? "ALARM" : done ? "ДУУССАН" : running ? "АЖИЛЛАЖ БАЙНА" : "БЭЛЭН"}`, 18, 24, { f: F(21, 800), c: "#f8fafc" }); txt(c, (TMAT[P.mat] || TMAT.c45)[0], W - 18, 24, { f: F(18, 700), c: "#93c5fd", a: "right" });
    c.fillStyle = "#111a2e"; c.fillRect(10, 58, 500, H - 68); const l0 = clamp(curLn - 6, 0, Math.max(0, lines.length - 15));
    for (let i = 0; i < 15 && l0 + i < lines.length; i++) { const li = l0 + i, y = 80 + i * 35; if (li === curLn) { c.fillStyle = "#1d4ed8"; c.fillRect(14, y - 16, 492, 32); } txt(c, String(li + 1).padStart(3) + " " + lines[li].slice(0, 34), 20, y, { f: FM(17, 600), c: li === curLn ? "#fff" : "#a7f3d0" }); }
    c.fillStyle = "#111a2e"; c.fillRect(520, 58, W - 530, H - 68);
    const rows = [["X (диаметр)", Z0m == null ? "—" : nf(st.x, 3)], ["Z (G54)", Z0m == null ? "—" : nf(st.z, 3)], ["Машин Zm / Xm", `${nf(mz, 1)} / ${nf(2 * mr, 1)}`], ["Багаж", `T${String(st.t).padStart(2, "0")}${String(st.to ?? 0).padStart(2, "0")} r${t.rn}`],
      ["Горим", `G0${st.mode} ${st.css ? "G96" : "G97"} ${st.fpr ? "G99" : "G98"}`], ["S / n", `${nf(st.s, 0)} / ${nf(n, 0)} эрг/мин`], ["V_c = πDn/1000", nf(vc, 0) + " м/мин"], ["F", st.fpr ? nf(st.f, 3) + " мм/эрг" : nf(st.f, 0) + " мм/мин"], ["F_c / P", `${nf(fcNow, 0)} Н / ${nf(pNow, 2)} кВт`], ["G54 Z", Z0m == null ? "тогтоогоогүй" : nf(Z0m, 2)]];
    rows.forEach(([a, b], i) => { txt(c, a, 536, 84 + i * 40, { f: F(17, 600), c: "#94a3b8" }); txt(c, b, W - 26, 84 + i * 40, { f: FM(18, 700), c: i === 9 && Z0m == null ? "#fca5a5" : "#7dffb2", a: "right" }); });
    const pw = clamp(pNow / ETA / PMAX, 0, 1); c.fillStyle = "#1e293b"; c.fillRect(536, H - 64, W - 562, 16); c.fillStyle = pw > 0.85 ? "#ef4444" : pw > 0.6 ? "#f59e0b" : "#22c55e"; c.fillRect(536, H - 64, (W - 562) * pw, 16);
    if (alarm) txt(c, "⚠ " + alarm.slice(0, 44), 536, H - 30, { f: F(16, 700), c: "#fca5a5" }); else txt(c, "Гол тэнхлэгийн ачаалал", 536, H - 30, { f: F(16, 600), c: "#94a3b8" });
    mon.refresh();
  }
  function runTo(text, z0, nm) { src = String(text || "").slice(0, 8000); const r = tParse(src); B = r.B; E = r.E; runSrc = src; resetProg(); if (E.length) return; Z0m = num(z0, 100, -50, 200); syncW();
    running = true; ffMode = true; mvLim = num(nm, 0, 0, 1e9); let g = 0; while (running && !alarm && !done && nMoves < mvLim && g++ < 5000) stepSim(5); running = false; ffMode = false; mvLim = Infinity; X.act("run", { on: false }); }
  const I = {
    title: "CNC токарь: G-код, Z тэг, G71/G70 мөчлөг, зүсэх хүч, хэмжилт",
    goal: "CNC токарийн машин дээр <b>G-код</b> (G00/G01/G02/G03, G71/G70, G96/G97, G50, G99) уншиж, <b>Z тэг</b> тогтоон, нэг блокоор ба тасралтгүй ажиллуулах; зүсэлтийн хурд <b>V = πDn/1000</b>, хүч <b>F<sub>c</sub> = k<sub>c</sub>·a<sub>p</sub>·f</b>, чадал, гадаргуун барзгаржилт <b>Ra ≈ f²/(32r<sub>ε</sub>)</b>-г тооцож, бэлэн голыг штангенциркулиар хэмжиж чертёжтэй тулгах; мөргөлдөөний алдааг шинжлэх.",
    kit: ["CNC токарь (налуу хэвтэр, 3 эрүүт патрон, 8 байрлалт туррет)", "Бэлдэц Ø50 × 101 мм (ган C45 / Al 6061)", "Багаж: T01 CNMG 80° r0.8, T02 VNMG 35° r0.4, T03 сувгийн ир 3 мм", "Штангенциркуль 0.01 мм", "G-код засварлагч"],
    theory: "<p><b>Зүсэлтийн хурд:</b> V<sub>c</sub> = π·D·n/1000 (м/мин). G96 — тогтмол гадаргуун хурд: n = 1000·V<sub>c</sub>/(π·D), D багасахад n өснө, G50 S-ээр дээд хязгаарлана; G97 — тогтмол эргэлт. G99 — тэжээл мм/эрг, v<sub>f</sub> = f·n.</p>" +
      "<p><b>Зүсэх хүч, чадал (Kienzle):</b> k<sub>c</sub> = k<sub>c1.1</sub>·h<sup>−m<sub>c</sub></sup>, h ≈ f·sin κ<sub>r</sub>; F<sub>c</sub> = k<sub>c</sub>·a<sub>p</sub>·f = k<sub>c</sub>·A; P<sub>c</sub> = F<sub>c</sub>·V<sub>c</sub>/60000 кВт; моторын чадал P<sub>c</sub>/η ≤ 7.5 кВт (k<sub>c1.1</sub>: C45 ≈ 1700, Al ≈ 700 Н/мм², m<sub>c</sub> ≈ 0.25 — сургалтын утга). Энд A-г хасагдсан эзлэхүүнээс A = MRR/V<sub>c</sub> гэж олно.</p>" +
      "<p><b>Барзгаржилт:</b> онолын R<sub>z</sub> ≈ f²/(8r<sub>ε</sub>), Ra ≈ f²/(32r<sub>ε</sub>) (ISO 4287): тэжээлийг 2 дахин багасгавал Ra 4 дахин буурна. <b>Ялтас (ISO 1832):</b> CNMG 80° — бат бөх, туслах ирийн өнцөг κ'<sub>r</sub> ≈ 5°; VNMG 35° — κ'<sub>r</sub> ≈ 52° тул буурах конус, хонхор хэлбэрийг зүсэж чадна.</p>" +
      "<p><b>G71 (Type I)</b> — P…Q контурыг U(d) гүнээр давхраажуулан барзгар зүсч, U/W нэмэгдэл үлдээж, R(e)-ээр 45° ухарна; контур Z буурахад X өсөх (монотон) байх ёстой. <b>G70</b> — тэр контураар өнгөлнө. G40 үед програмчилсан цэг нь хамрын «төсөөллийн үзүүр» тул цилиндр, нүүр зөв, харин конус, нумд r<sub>ε</sub>-ээс хамаарсан хэлбэрийн алдаа гарна. Хүлцэл: ISO 286 (js9). G-код: ISO 6983.</p>",
    safety: "Патроны түлхүүрийг үргэлж авч байх; хамгаалалтын хаалгыг хаасан үед л ажиллуулна; эргэлдэж буй патрон, бэлдэц рүү бээлийтэй гар, урт үс, сул хувцас ойртуулахгүй; зоргодос халуун, хурц — дэгээгээр авна; шинэ програмыг нэг блокоор, хурдан шилжилтийг 25 %-иар эхлүүлнэ; хэмжилтийг тэнхлэг бүрэн зогссоны дараа.",
    steps: ["G-кодыг шалгаж ачаална", "Z тэгийг (G54) тогтооно", "Нэг блокоор (single block) туршина", "Програмыг бүрэн ажиллуулна", "Штангенциркулиар хэмжиж чертёжтэй тулгана", "Алдаатай програмын ALARM-ыг шинжилж засна"],
    params: [
      { k: "prog", n: "Програм (жишээ)", opts: Object.entries(TPRE).map(([k, v]) => [k, v[0]]), v: "step" },
      { k: "mat", n: "Бэлдэцийн материал", opts: Object.entries(TMAT).map(([k, m]) => [k, m[0]]), v: "c45" },
      { k: "zt", n: "Нүүрэнд хүргэхэд оруулах Z утга", u: "мм", min: -1, max: 3, step: 0.1, v: 1 },
      { k: "rn1", n: "T01 ялтасны хамрын радиус r_ε", opts: [["0.4", "0.4 мм"], ["0.8", "0.8 мм"], ["1.2", "1.2 мм"]], v: "0.8" },
      { k: "sb", n: "Нэг блокоор (single block)", bool: true, v: false },
      { k: "spd", n: "Симуляцын хурд", u: "×", min: 1, max: 30, step: 1, v: 8 },
      { k: "mz", n: "Штангенциркулийн байрлал Z", u: "мм", min: -70, max: 0, step: 0.5, v: -10 },
      { k: "cv", n: "График", opts: [["load", "Зүсэх хүч F_c(t)"], ["prof", "Профиль D(z): чертёж ба бодит"]], v: "load" },
    ],
    actions: [{ k: "parse", n: "Програм ачаалах", icon: "check" }, { k: "zero", n: "Z тэг тогтоох", icon: "tag" }, { k: "run", n: "Цикл эхлүүлэх / зогсоох", icon: "play", pri: true }, { k: "ff", n: "Дуусгах (хурдан)", icon: "zap" }, { k: "meas", n: "Штангенциркуль", icon: "search" }, { k: "stock", n: "Шинэ бэлдэц", icon: "reset" }],
    chart: { x: "t, с (машины)", y: "F_c, Н", type: "line", series: [{ n: "Зүсэх хүч F_c", c: "#e11d48" }] },
    cols: ["Програм", "Z, мм", "D чертёж, мм", "D хэмжсэн, мм", "Δ, мм", "Нүүр Z, мм", "Ra онол, мкм", "t, мин"],
    view: { pos: [1.0, 9.0, 12.6], target: [0.9, 2.9, -0.6] },
    reset() { seed = newSeed(); R1 = rng(seed); RV = rng(seed ^ 0x5bd1e995); Z0m = null; TL[1].rn = +P.rn1 || 0.8; st.t = 1; st.to = 1; showTool(); newStock(); loadPreset(); X.result(null); lLz(); setChart(); drawMon(); },
    onParam(k) {
      if (k === "prog") { loadPreset(); return; }
      if (k === "mat") { const m = TMAT[P.mat] || TMAT.c45; wM.color.copy(X.col(m[3])); wM.metalness = m[4]; grip.material.color.copy(X.col(m[3])); drawMon(); return; }
      if (k === "rn1") { if (running) { X.note("Ажиллаж байхад ялтас солихгүй", true); X.setParam("rn1", String(TL[1].rn)); return; } TL[1].rn = +P.rn1 || 0.8; X.note(`T01 ялтас r_ε = ${TL[1].rn} мм`); return; }
      if (k === "cv") { setChart(); return; }
      if (k === "sb") { drawMon(); return; }
    },
    onAction(k) {
      if (k === "parse") parse(true);
      else if (k === "zero") { if (running) { X.note("Ажиллаж байхад тэг тогтоохгүй", true); return; } touch(); }
      else if (k === "run") {
        if (running) { running = false; X.act("run", { on: false }); drawMon(); return; }
        if (dirtyTxt && !parse(true)) return; if (E.length) { X.note("Програмд алдаа байна", true); return; }
        if (Z0m == null) { X.note("Z тэг тогтоогоогүй — «Z тэг тогтоох»", true); return; }
        if (alarm) { X.note("ALARM: «Шинэ бэлдэц» дарж програмыг дахин эхлүүлнэ үү", true); return; }
        if (done) resetProg();
        running = true; X.act("run", { on: true });
      } else if (k === "ff") {
 if (dirtyTxt && !parse(true)) return;
        if (E.length || Z0m == null || alarm || done) { X.note(E.length ? "Програмд алдаа байна" : Z0m == null ? "Z тэг тогтоогоогүй" : alarm ? "ALARM байна" : "Програм дууссан", true); return; }
        running = true; ffMode = true; stepSim(1e6); ffMode = false; if (!done && !alarm) { running = false; X.act("run", { on: false }); }
      } else if (k === "meas") measure();
      else if (k === "stock") { newStock(); X.result(null); X.note("Шинэ бэлдэц хавчигдлаа; Z тэг хэвээр"); }
      drawMon();
    },
    tick(dt) {
      volF = 0; if (running && !alarm) stepSim(Math.min(dt, 0.05) * +P.spd);
      const n = running ? rpm() : 0; nNow = n; spinA += Math.min(n / 60 * TAU, 14) * dt; sp.rotation.y = -spinA % TAU;
      tg.position.set(mr, mz, 0);
      if (volF > 0 && running) { chips.parent.worldToLocal(xg.localToWorld(V3.set(mr, mz, 0))); const ne = Math.min(6, 1 + (volF / 4) | 0); for (let e = 0, i = 0; e < ne && i < NCH; i++) if (cl[i] <= 0) { cl[i] = 0.6 + RV() * 0.5; cp[i * 3] = V3.x; cp[i * 3 + 1] = V3.y; cp[i * 3 + 2] = V3.z; cv[i * 3] = (RV() - 0.3) * 2.4; cv[i * 3 + 1] = 1 + RV() * 2.5; cv[i * 3 + 2] = (RV() - 0.2) * 2.4; e++; } }
      for (let i = 0; i < NCH; i++) if (cl[i] > 0) { cl[i] -= dt; cv[i * 3 + 1] -= 14 * dt; cp[i * 3] += cv[i * 3] * dt; cp[i * 3 + 1] += cv[i * 3 + 1] * dt; cp[i * 3 + 2] += cv[i * 3 + 2] * dt; if (cp[i * 3 + 1] < 0.75) { cp[i * 3 + 1] = 0.75; cv[i * 3] = cv[i * 3 + 2] = cv[i * 3 + 1] = 0; } if (cl[i] <= 0) cp[i * 3 + 1] = -50; }
      cg.attributes.position.needsUpdate = true;
      if (lDirty && g10(dt)) { lDirty = false; lathe(); }
      if (g4(dt)) { drawMon(); setL(lbl, Z0m == null ? "G54 Z тогтоогоогүй" : `X${nf(st.x, 3)} Z${nf(st.z, 3)}${running ? " ▶" : ""}`); lLz(); if (P.cv === "prof" && running) setChart(); }
    },
    read() {
      const n = nNow, t = tool(), vc = Math.PI * 2 * Math.abs(mr) * n / 1000, fv = running ? fNow : st.f, frev = st.fpr ? fv : n > 0 ? fv / n : 0;
      return [["Багаж", `T${String(st.t).padStart(2, "0")}${String(st.to ?? 0).padStart(2, "0")}`, ""], ["X / Z", Z0m == null ? "—" : `${nf(st.x, 2)} / ${nf(st.z, 2)}`, "мм"], ["n", nf(n, 0), "эрг/мин"], ["V_c", nf(vc, 0), "м/мин"], ["f", nf(frev, 3), "мм/эрг"],
        ["F_c", nf(fcNow, 0), "Н"], ["P", nf(pNow, 2), "кВт"], ["Ra онол (f, r_ε)", nf(frev > 0 ? frev * frev / (32 * t.rn) * 1000 : 0, 2), "мкм"], ["Машины хугацаа", nf(tMach / 60, 2), "мин"], ["Төлөв", alarm ? "ALARM" : done ? "дууссан" : running ? "ажиллаж байна" : "бэлэн"]];
    },
    busy: () => running,
    snap: () => ({ seed, src: runSrc.slice(0, 8000), z0: Z0m, nm: nMoves, done, hist: hist.slice(-6), rn: TL[1].rn }),
    load(s) {
      if (!s) return; seed = num(s.seed, seed) >>> 0; R1 = rng(seed); RV = rng(seed ^ 0x5bd1e995); TL[1].rn = [0.4, 0.8, 1.2].includes(+s.rn) ? +s.rn : 0.8;
      R.fill(RST); mz = HOME[0]; mr = HOME[1]; st.t = 1; st.to = 1; Z0m = null; const hs0 = (Array.isArray(s.hist) ? s.hist.slice(-6) : []).filter((h) => h && typeof h.src === "string");
      for (const h of hs0) runTo(h.src, h.z0, h.nm);
      const hl = hs0.map((h) => ({ src: h.src.slice(0, 8000), z0: num(h.z0, 0, -50, 200), nm: num(h.nm, 0, 0, 1e5) }));
      if (s.z0 != null && typeof s.src === "string") runTo(s.src, s.z0, s.done ? 1e9 : num(s.nm, 0, 0, 1e5)); else { src = typeof s.src === "string" ? s.src.slice(0, 8000) : src; const r = tParse(src); B = r.B; E = r.E; runSrc = src; resetProg(); }
      hist = hl; buildUI(); showTool(); lLz(); lDirty = true; setChart(); drawMon();
    },
    dispose() { cg.dispose(); cm.dispose(); wg.dispose(); },
  };
  shadow(sp); shadow(tg);
  return I;
};

/* ======================= mill — босоо боловсруулах төв (VMC) ======================= */
// бэлдэц 80×60×30 (Al 6061), Г-хэлбэрийн босс (G41 контур) ба 2 нүх (G81); бэлдэцийн систем: зүүн-урд-дээд булан = (0, 0, 0)
const MW = 80, MH = 60, MT_ = 30, MOFF = [-412.35, -203.21, -318.4], ZG_HOME = 160, ZJAW = -14, ZTAB = -46, ZSET = 4, MRAP = 15000, KC_AL = 800;
const MBOSS = [[10, 0], [10, 50], [45, 50], [45, 40], [70, 40], [70, 10], [0, 10]];
// багажууд: L — бодит урт (гейж шугамаас), Ln — каталогийн нэрлэсэн урт, r — радиус, z — шүд (сургалтын утга)
const MTOOL = { 1: { n: "T01 төгсгөлийн фрез Ø10 Z3", L: 85.372, Ln: 85.0, z: 3, lc: 22, c: "#cbd5e1" }, 2: { n: "T02 өрөм Ø6.8 HSS", L: 112.618, Ln: 112.0, r: 3.4, z: 2, lc: 40, c: "#fde68a" }, ef: { n: "Ирмэг хайгч Ø10.000", L: 60, r: 5, c: "#ef4444" }, ref: { n: "Эталон 100.000", L: 100, r: 6, c: "#e5e7eb" } };
const lineX = (p, u, q, w) => { const cr = u[0] * w[1] - u[1] * w[0]; if (Math.abs(cr) < 1e-12) return [q[0], q[1]]; const t = ((q[0] - p[0]) * w[1] - (q[1] - p[1]) * w[0]) / cr; return [p[0] + t * u[0], p[1] + t * u[1]]; };
// нээлттэй полишугамыг зүүн тийш d-ээр офсетлох (G41): гүдгэр буланд нум (төв — орой), хотгор буланд шулуунуудын огтлолцол
function offPoly(Pl, d) {
  const n = Pl.length, N = [], S = [];
  for (let i = 0; i < n - 1; i++) { const dx = Pl[i + 1][0] - Pl[i][0], dy = Pl[i + 1][1] - Pl[i][1], l = Math.hypot(dx, dy) || 1; N.push([-dy / l, dx / l]); }
  let cur = [Pl[0][0] + d * N[0][0], Pl[0][1] + d * N[0][1]];
  for (let i = 1; i < n - 1; i++) {
    const v = Pl[i], din = [v[0] - Pl[i - 1][0], v[1] - Pl[i - 1][1]], dout = [Pl[i + 1][0] - v[0], Pl[i + 1][1] - v[1]], cr = din[0] * dout[1] - din[1] * dout[0];
    const pin = [v[0] + d * N[i - 1][0], v[1] + d * N[i - 1][1]], pout = [v[0] + d * N[i][0], v[1] + d * N[i][1]];
    if (Math.abs(d) > 1e-9 && ((cr < 0 && d > 0) || (cr > 0 && d < 0))) { S.push({ a: cur, b: pin, e: i - 1 }); S.push({ a: pin, b: pout, c: v, cw: cr < 0, e: i - 1 }); cur = pout; }
    else { const ip = lineX(pin, din, pout, dout); S.push({ a: cur, b: ip, e: i - 1 }); cur = ip; }
  }
  S.push({ a: cur, b: [Pl[n - 1][0] + d * N[n - 2][0], Pl[n - 1][1] + d * N[n - 2][1]], e: n - 2 });
  return S;
}
function millLines(o) {
  return ["O2000 (БОСС Г-ХЭЛБЭР + 2 НҮХ)", "G21 G17 G40 G49 G80 G90", "T01 M06 (ФРЕЗ Ø10 Z3)", "G54 G00 X-15. Y-15. S6000 M03", o.h === "none" ? "Z25. M08 (G43 АЛГА)" : "G43 Z25. H01 M08", "Z2.", "G01 Z-10. F600",
    o.d === "g40" ? "X10. Y0. F900 (G40)" : `${o.d === "g42" ? "G42" : "G41"} D01 X10. Y0. F900`, "Y50.", "X45.", "Y40.", "X70.", "Y10.", "X0.", o.d === "g40" ? "X-15. Y-15." : "G40 X-15. Y-15.", "G00 Z2.", "X85. Y55.", "G01 Z-10. F600", "X50. F900", "G00 Z25. M09", "G91 G28 Z0.",
    "G90 T02 M06 (ӨРӨМ Ø6.8)", "G54 G00 X25. Y30. S1800 M03", o.h === "none" ? "Z25. M08" : "G43 Z25. H02 M08", "G98 G81 Z-15. R2. F250", "X55. Y25.", "G80 M09", "G91 G28 Z0.", "M30"];
}

MT.mill = (X) => {
  const P = X.p, K = 0.035, WX = -0.6, WY = 2.4, WZ = 0.6, cs = LOW() ? 1 : 0.5, nx = Math.round(MW / cs) + 1, ny = Math.round(MH / cs) + 1, NG = nx * ny;
  const Hm = new Float32Array(NG), FP = [], pos = [0, 0, ZG_HOME - MTOOL[1].L];
  let seed = newSeed(), R1 = rng(seed), set = null, isSet = false, seq = [], si = 0, sp = 0, running = false, done = false, crash = null, tool = "1", ra = 4.98, nS = 0, fNow = 0, tMach = 0, vRem = 0, wv = 0, wt = 0, pNow = 0, kind = "", runs = [], meas = [], dims = null, hadMeas = false, dirty = false, nDirty = false, secOn = false, ln = -1, ra0 = 4.98;
  const g10 = gate(12), g6 = gate(6), g4 = gate(4), cRaw = new T.Color(), cTop = new T.Color(), cDeep = X.col("#1d4ed8").clone(), cSide = new T.Color(), _c = new T.Color();
  // машин: суурь, багана, ширээ, эвхмэг, TLS
  const base = X.rbox(7.4, 1.0, 5.0, 0.1, "#334155", { m: 0.4, r: 0.5 }); X.add(base, 0.6, 0, -0.6);
  const col = X.rbox(3.0, 8.4, 1.6, 0.1, "#1e3a8a", { m: 0.3, r: 0.5 }); X.add(col, 0.6, 0, -3.4); X.tag(col, "Багана: Z тэнхлэгийн толгой; гол тэнхлэг 12000 эрг/мин, 11 кВт (сургалтын утга)");
  const wk = new T.Group(); wk.rotation.x = -Math.PI / 2; wk.scale.setScalar(K); X.add(wk, WX, WY, WZ);
  const bx = (sx, sy, sz, c, x, y, z, o) => { const m = new T.Mesh(new T.BoxGeometry(sx, sy, sz), typeof c === "string" ? X.mat(c, o || { m: 0.6, r: 0.4 }) : c); m.position.set(x, y, z); wk.add(m); return m; };
  const tab = bx(200, 120, 20, "#64748b", 40, 30, ZTAB - 10, { m: 0.6, r: 0.35 }); X.tag(tab, "Ширээ (T-ховилтой)");
  bx(130, 110, 8, "#475569", 40, 30, -42); [-1, 1].forEach((s) => bx(110, 8, 8, "#94a3b8", 40, s > 0 ? 52 : 8, -34, { m: 0.8, r: 0.3 }));
  const jaws = [bx(130, 16, ZJAW + 38, "#475569", 40, -8, (ZJAW - 38) / 2), bx(130, 16, ZJAW + 38, "#475569", 40, 68, (ZJAW - 38) / 2)]; jaws.forEach((j) => X.tag(j, "Эвхмэгийн эрүү (орой Z −14): багаж доош орвол мөргөлдөнө"));
  const tls = new T.Mesh(new T.CylinderGeometry(14, 16, ZSET - ZTAB, 24), X.mat("#0f766e", { m: 0.4, r: 0.4 })); tls.rotation.x = Math.PI / 2; tls.position.set(-45, 30, (ZSET + ZTAB) / 2); wk.add(tls);
  X.tag(tls, "Багажийн уртын мэдрэгч (TLS): орой нь Z +4.000 (бэлдэцийн системд)");
  // бэлдэцийн heightmap (тор + хажуу хана)
  const Bd = []; for (let i = 0; i < nx; i++) Bd.push(i); for (let j = 1; j < ny; j++) Bd.push(j * nx + nx - 1); for (let i = nx - 2; i >= 0; i--) Bd.push((ny - 1) * nx + i); for (let j = ny - 2; j >= 1; j--) Bd.push(j * nx);
  const NB = Bd.length, NV = NG + 2 * NB, hp = new Float32Array(NV * 3), hc = new Float32Array(NV * 3), idx = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 3; hp[k] = i * cs; hp[k + 1] = j * cs; }
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; idx.push(a, a + 1, a + nx + 1, a, a + nx + 1, a + nx); }
  for (let k = 0; k < NB; k++) { const t = NG + k, b = NG + NB + k, s = Bd[k] * 3; hp[t * 3] = hp[b * 3] = hp[s]; hp[t * 3 + 1] = hp[b * 3 + 1] = hp[s + 1]; hp[b * 3 + 2] = -MT_; const t2 = NG + (k + 1) % NB, b2 = NG + NB + (k + 1) % NB; idx.push(b, b2, t2, b, t2, t); }
  const hg = new T.BufferGeometry(); hg.setAttribute("position", new T.BufferAttribute(hp, 3).setUsage(T.DynamicDrawUsage)); hg.setAttribute("color", new T.BufferAttribute(hc, 3).setUsage(T.DynamicDrawUsage)); hg.setIndex(new T.Uint16BufferAttribute(idx, 1));
  const hm = own(X, "#ffffff", { vc: 1, m: 0.35, r: 0.42, side: 1 }), stk = new T.Mesh(hg, hm); stk.castShadow = stk.receiveShadow = true; wk.add(stk);
  X.tag(stk, "Бэлдэц 80×60×30 Al 6061: эхлэл (0,0,0) — зүүн, урд, дээд булан");
  cRaw.copy(X.col("#cdd3db")); cTop.copy(X.col("#e0f2fe")); cSide.copy(cRaw).multiplyScalar(0.8);
  function hmUpd() {
    for (let id = 0; id < NG; id++) { const z = Hm[id], k = id * 3; hp[k + 2] = z; if (z > -1e-3) _c.copy(cRaw); else _c.copy(cTop).lerp(cDeep, clamp(-z / 16, 0, 1)); hc[k] = _c.r; hc[k + 1] = _c.g; hc[k + 2] = _c.b; }
    for (let k = 0; k < NB; k++) { const t = (NG + k) * 3, b = (NG + NB + k) * 3; hp[t + 2] = Hm[Bd[k]]; hc[t] = hc[b] = cSide.r; hc[t + 1] = hc[b + 1] = cSide.g; hc[t + 2] = hc[b + 2] = cSide.b; }
    hg.attributes.position.needsUpdate = true; hg.attributes.color.needsUpdate = true; nDirty = true;
  }
  hmUpd(); hg.computeVertexNormals();
  // огтлолын харагдац: y = 25 хавтгай (clipping) ба таг (z(x) профиль)
  const YS = 25, js = Math.round(YS / cs), capG = new T.BufferGeometry(), capP = new Float32Array(nx * 2 * 3), capI = [];
  for (let i = 0; i < nx - 1; i++) { const a = 2 * i; capI.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  capG.setAttribute("position", new T.BufferAttribute(capP, 3).setUsage(T.DynamicDrawUsage)); capG.setIndex(capI);
  const cap = new T.Mesh(capG, own(X, "#f87171", { side: 1, r: 0.7 })); cap.visible = false; wk.add(cap); X.tag(cap, "Огтлол y = 25 мм: боссын өндөр, нүхний гүн харагдана");
  const clip = new T.Plane(); hm.clippingPlanes = [];
  function capUpd() { for (let i = 0; i < nx; i++) { const k = i * 6; capP[k] = capP[k + 3] = i * cs; capP[k + 1] = capP[k + 4] = YS + 0.05; capP[k + 2] = -MT_; capP[k + 5] = Hm[js * nx + i]; } capG.attributes.position.needsUpdate = true; capG.computeVertexNormals(); capG.computeBoundingSphere(); }
  function setSec(on) { secOn = !!on; cap.visible = secOn; if (secOn) { wk.updateMatrixWorld(true); const p0 = wk.localToWorld(new T.Vector3(0, YS, 0)), p1 = wk.localToWorld(new T.Vector3(0, YS + 1, 0)); clip.setFromNormalAndCoplanarPoint(p1.sub(p0).normalize(), p0); hm.clippingPlanes = [clip]; capUpd(); X.step(6); } else hm.clippingPlanes = []; hm.needsUpdate = true; }
  // гол тэнхлэгийн толгой ба багажууд (spg-ийн эх — гейж шугам)
  const spg = new T.Group(); wk.add(spg); const rot = new T.Group(); spg.add(rot);
  const head = new T.Mesh(new T.BoxGeometry(64, 80, 70), X.mat("#2563eb", { m: 0.3, r: 0.5 })); head.position.set(0, 14, 65); spg.add(head); X.tag(head, "Гол тэнхлэгийн толгой (BT40)");
  const nose = new T.Mesh(new T.CylinderGeometry(26, 30, 30, 28), X.mat("#94a3b8", { m: 0.8, r: 0.3 })); nose.rotation.x = Math.PI / 2; nose.position.z = 15; spg.add(nose);
  const tvis = {}; const cylZ = (r1, r2, h, z0, c, seg) => { const g = new T.CylinderGeometry(r1, r2, h, seg || 20); g.rotateX(Math.PI / 2); g.translate(0, 0, z0 + h / 2); return new T.Mesh(g, typeof c === "string" ? X.mat(c, { m: 0.8, r: 0.3 }) : c); };
  const t1M = own(X, MTOOL[1].c, { m: 0.85, r: 0.25 }); t1M.userData.keep = true;
  Object.entries(MTOOL).forEach(([k, t]) => {
    const g = new T.Group(), L = t.L; g.add(cylZ(20, 25, 35, -35, "#334155"));
    if (k === "1") { g.add(cylZ(5, 5, L - 35 - t.lc, -L + t.lc, t1M)); const fl = cylZ(5, 5, t.lc, -L, t1M); g.add(fl); }
    else if (k === "2") { g.add(cylZ(t.r, t.r, L - 35 - 2, -L + 2, t.c)); const cn = new T.ConeGeometry(t.r, 2.04, 18); cn.rotateX(-Math.PI / 2); cn.translate(0, 0, -L + 1.02); g.add(new T.Mesh(cn, X.mat(t.c, { m: 0.7, r: 0.3 }))); }
    else if (k === "ef") { g.add(cylZ(5, 5, L - 35 - 12, -L + 12, "#94a3b8")); g.add(cylZ(5, 5, 12, -L, t.c)); }
    else g.add(cylZ(t.r, t.r, L - 35, -L, "#e5e7eb"));
    g.visible = k === "1"; rot.add(g); tvis[k] = g; X.tag(g, t.n + (t.Ln ? ` · бодит L = ${t.L.toFixed(3)}, нэрлэсэн ${t.Ln.toFixed(3)}` : ""));
  });
  const mon = X.monitor({ w: 4.6, h: 2.9 }); X.add(mon.g, -5.0, 0, -1.6, 0.5); X.tag(mon.g, "CNC удирдлага: програм, G54, H/D офсет, ачаалал");
  const lbl = X.label("", [WX + 3.4, 1.0, WZ + 1.8], { cls: "big" });
  const tl = () => MTOOL[tool] || MTOOL[1], tL = () => (tool === "1" ? tl().L : tl().L);
  function setFP() { FP.length = 0; const r = tool === "1" ? ra : tool === "2" ? MTOOL[2].r : 5, ri = Math.ceil(r / cs); for (let dj = -ri; dj <= ri; dj++) for (let di = -ri; di <= ri; di++) { const d = Math.hypot(di * cs, dj * cs); if (d <= r + 1e-9) FP.push(di, dj, tool === "2" ? d * Math.tan(31 * D2R) : 0); } }
  function showTool(k) { tool = k; Object.entries(tvis).forEach(([q, g]) => (g.visible = q === k)); setFP(); }
  function newSet() { return { ef: false, zr: false, tls: false, dX: 0, dY: 0, dZ: 0, H1: null, H2: null, gx: null, gy: null }; }
  function crashAt(msg) { crash = msg; running = false; X.act("run", { on: false }); t1M.emissive.copy(X.col("#ef4444")); t1M.emissiveIntensity = 0.8; X.note(msg, true);
    X.result(`<b>Мөргөлдөөн!</b> ${esc(msg)}. Машин яаралтай зогслоо (${ln + 1}-р мөр). Офсетуудыг шалгаад «Шинэ бэлдэц».`); drawMon(); }
  // нэг цэгт: мөргөлдөөн шалгах ба (зүсэлтэд) heightmap-аас хасах
  function stampAt(x, y, z, k, cut) {
    const r = tool === "1" ? ra : tool === "2" ? MTOOL[2].r : tool === "ef" ? 5 : 6;
    if (z < ZTAB + 0.5 && x > -80 && x < 160 && y > -30 && y < 90) { crashAt(`Багаж ширээнд мөргөлдлөө (Z ${nf(z, 1)})`); return 0; }
    if (z < ZJAW && x + r > -25 && x - r < 105 && ((y - r < 0 && y + r > -16) || (y + r > MH && y - r < MH + 16))) { crashAt(`Багаж эвхмэгийн эрүүнд мөргөлдлөө (Z ${nf(z, 1)})`); return 0; }
    if (z < ZSET && Math.hypot(x + 45, y - 30) < r + 14) { crashAt("Багаж уртын мэдрэгчид (TLS) мөргөлдлөө"); return 0; }
    const i0 = Math.round(x / cs), j0 = Math.round(y / cs); let rem = 0, hit = 0;
    if (!cut || i0 < -40 || j0 < -40 || i0 > nx + 40 || j0 > ny + 40) return 0;
    for (let q = 0; q < FP.length; q += 3) { const i = i0 + FP[q], j = j0 + FP[q + 1]; if (i < 0 || j < 0 || i >= nx || j >= ny) continue; const id = j * nx + i, zz = z + FP[q + 2]; if (Hm[id] > zz + 1e-6) { if (!cut || k === 0) { hit = Math.max(hit, Hm[id] - zz); continue; } rem += (Hm[id] - zz) * (i === 0 || i === nx - 1 ? 0.5 : 1) * (j === 0 || j === ny - 1 ? 0.5 : 1); Hm[id] = zz; } }
    if (hit > 0.05) { crashAt(k === 0 ? `Хурдан шилжилт (G00) бэлдэцэд ${nf(hit, 2)} мм орлоо` : `${tl().n} бэлдэцэд шүргэлээ`); return 0; }
    if (tool === "1" && rem > 0) { let dep = 0; for (let q = 0; q < FP.length; q += 3) { const i = i0 + FP[q], j = j0 + FP[q + 1]; if (i >= 0 && j >= 0 && i < nx && j < ny) dep = Math.max(dep, -z); } if (dep > MTOOL[1].lc) { crashAt("Багаж баригч бэлдэцэд хүрлээ (гүн > ирний урт 22 мм)"); return 0; } }
    if (rem > 0) dirty = true; return rem * cs * cs;
  }
  // дараалал: {k: 0 хурдан | 1 зүсэх, b:[x,y,z], c?:[cx,cy], cw, f, n, ln} · {tc} · {cb}
  const mvTo = (S, k, x, y, z, f, n, l, cut = true) => S.push({ k, b: [x, y, z], f, n, ln: l, cut });
  function progSeq() {
    const s = set, o = { h: P.hsrc, d: P.dsrc }, S = [], L1 = MTOOL[1].L, L2 = MTOOL[2].L, H1 = o.h === "meas" ? s.H1 : o.h === "nom" ? MTOOL[1].Ln : 0, H2 = o.h === "meas" ? s.H2 : o.h === "nom" ? MTOOL[2].Ln : 0;
    const zt1 = (zw) => zw + s.dZ + H1 - L1, zt2 = (zw) => zw + s.dZ + H2 - L2, X_ = (x) => x + s.dX, Y_ = (y) => y + s.dY, D1 = (o.d === "nom" ? 5 : s.D1) + num(P.wear, 0, -0.5, 0.5);
    const d = o.d === "g40" ? 0 : o.d === "g42" ? -D1 : D1, e = d - ra;
    S.push({ tc: "1", ln: 2 }); let zc = ZG_HOME - L1;
    mvTo(S, 0, X_(-15), Y_(-15), zc, 0, 6000, 3); mvTo(S, 0, X_(-15), Y_(-15), zt1(25), 0, 6000, 4); mvTo(S, 0, X_(-15), Y_(-15), zt1(2), 0, 6000, 5); mvTo(S, 1, X_(-15), Y_(-15), zt1(-10), 600, 6000, 6);
    const op = offPoly(MBOSS, d); mvTo(S, 1, X_(op[0].a[0]), Y_(op[0].a[1]), zt1(-10), 900, 6000, 7);
    for (const g of op) { if (g.c) S.push({ k: 1, b: [X_(g.b[0]), Y_(g.b[1]), zt1(-10)], c: [X_(g.c[0]), Y_(g.c[1])], cw: g.cw, f: 900, n: 6000, ln: 8 + g.e, cut: true }); else mvTo(S, 1, X_(g.b[0]), Y_(g.b[1]), zt1(-10), 900, 6000, 8 + g.e); }
    mvTo(S, 1, X_(-15), Y_(-15), zt1(-10), 900, 6000, 14);
    S.push({ cb: "dims", e, fl: zt1(-10), ln: 14 });
    mvTo(S, 0, X_(-15), Y_(-15), zt1(2), 0, 6000, 15); mvTo(S, 0, X_(85), Y_(55), zt1(2), 0, 6000, 16); mvTo(S, 1, X_(85), Y_(55), zt1(-10), 600, 6000, 17); mvTo(S, 1, X_(50), Y_(55), zt1(-10), 900, 6000, 18);
    mvTo(S, 0, X_(50), Y_(55), zt1(25), 0, 6000, 19); mvTo(S, 0, X_(50), Y_(55), ZG_HOME - L1, 0, 0, 20);
    S.push({ tc: "2", ln: 21 }); zc = ZG_HOME - L2; mvTo(S, 0, X_(25), Y_(30), zc, 0, 1800, 22); mvTo(S, 0, X_(25), Y_(30), zt2(25), 0, 1800, 23);
    [[25, 30, 24], [55, 25, 25]].forEach(([x, y, l]) => { mvTo(S, 0, X_(x), Y_(y), zt2(25), 0, 1800, l); mvTo(S, 0, X_(x), Y_(y), zt2(2), 0, 1800, l); mvTo(S, 1, X_(x), Y_(y), zt2(-15), 250, 1800, l); mvTo(S, 0, X_(x), Y_(y), zt2(25), 0, 1800, l); });
    mvTo(S, 0, X_(55), Y_(25), ZG_HOME - L2, 0, 0, 27); S.push({ cb: "end", ln: 28 });
    return S;
  }
  function setupSeq(k) {
    const S = [], ef = MTOOL.ef.L, rf = MTOOL.ref.L;
    if (k === "ef") { S.push({ tc: "ef", ln: -1 }); const z0 = ZG_HOME - ef; mvTo(S, 0, -20, 30, z0, 0, 600, -1, false); mvTo(S, 0, -20, 30, -5, 0, 600, -1, false); mvTo(S, 1, -5, 30, -5, 300, 600, -1, false); S.push({ cb: "ex" }); mvTo(S, 0, -20, 30, -5, 0, 600, -1, false); mvTo(S, 0, -20, 30, 20, 0, 600, -1, false);
      mvTo(S, 0, 40, -20, 20, 0, 600, -1, false); mvTo(S, 0, 40, -20, -5, 0, 600, -1, false); mvTo(S, 1, 40, -5, -5, 300, 600, -1, false); S.push({ cb: "ey" }); mvTo(S, 0, 40, -20, -5, 0, 600, -1, false); mvTo(S, 0, 40, -20, z0, 0, 0, -1, false); }
    else if (k === "zr") { S.push({ tc: "ref", ln: -1 }); mvTo(S, 0, 40, 30, ZG_HOME - rf, 0, 0, -1, false); mvTo(S, 0, 40, 30, 3, 0, 0, -1, false); mvTo(S, 1, 40, 30, 0, 120, 0, -1, false); S.push({ cb: "zr" }); mvTo(S, 0, 40, 30, ZG_HOME - rf, 0, 0, -1, false); }
    else { [["1", "h1"], ["2", "h2"]].forEach(([t, cb]) => { const L = MTOOL[t].L; S.push({ tc: t, ln: -1 }); mvTo(S, 0, -45, 30, ZG_HOME - L, 0, 0, -1, false); mvTo(S, 0, -45, 30, ZSET + 3, 0, 0, -1, false); mvTo(S, 1, -45, 30, ZSET, 150, 0, -1, false); S.push({ cb }); mvTo(S, 0, -45, 30, ZG_HOME - L, 0, 0, -1, false); }); S.push({ tc: "1", ln: -1 }); }
    return S;
  }
  function onCb(q) {
    const g = R1.g;
    if (q.cb === "ex") { const kx = -5 + g() * 0.002; set.gx = MOFF[0] + kx + (P.g54m === "forgot" ? 0 : 5); set.dX = set.gx - MOFF[0]; }
    else if (q.cb === "ey") { const ky = -5 + g() * 0.002; set.gy = MOFF[1] + ky + (P.g54m === "forgot" ? 0 : 5); set.dY = set.gy - MOFF[1]; set.ef = true; X.step(0);
      X.result(`<b>Ирмэг хайгч:</b> X ирмэгт гол тэнхлэгийн төв Xm = ${nf(MOFF[0] + set.dX - (P.g54m === "forgot" ? 0 : 5), 3)}, Y ирмэгт Ym = ${nf(MOFF[1] + set.dY - (P.g54m === "forgot" ? 0 : 5), 3)}. ` + (P.g54m === "forgot" ? "<b>Радиус (5.000) нэмээгүй</b> тул G54-ийн тэг 5 мм зөрнө." : "Радиус 5.000-г нэмж G54 X/Y-г оруулав.") + ` G54 X = ${nf(set.gx, 3)}, Y = ${nf(set.gy, 3)}.`); }
    else if (q.cb === "zr") { set.dZ = g() * 0.001; set.zr = true; X.step(1); X.result(`<b>Z тэг:</b> 100.000 мм эталоныг бэлдэцийн оройд хүргэв: гейж шугам Zm = ${nf(MOFF[2] + 100 + set.dZ, 3)} → G54 Z = ${nf(MOFF[2] + set.dZ, 3)}.`); }
    else if (q.cb === "h1") { set.H1 = +(MTOOL[1].L + g() * 0.001).toFixed(3); set.D1 = +(ra + g() * 0.0008).toFixed(3); }
    else if (q.cb === "h2") { set.H2 = +(MTOOL[2].L + g() * 0.001).toFixed(3); set.tls = true; X.step(2); X.result(`<b>TLS:</b> H01 = ${set.H1.toFixed(3)} (нэрлэсэн ${MTOOL[1].Ln.toFixed(3)}), H02 = ${set.H2.toFixed(3)} (нэрлэсэн ${MTOOL[2].Ln.toFixed(3)}); лазераар хэмжсэн радиус D01 = ${set.D1.toFixed(3)}.`); }
    else if (q.cb === "dims") {
      const lf = set.dX + 10 - q.e, rf = set.dX + 70 + q.e, bf = set.dY + 10 - q.e, tf = set.dY + 50 + q.e, fl = q.fl;
      dims = dims ? { lf: Math.max(dims.lf, lf), rf: Math.min(dims.rf, rf), bf: Math.max(dims.bf, bf), tf: Math.min(dims.tf, tf), fl: Math.min(dims.fl, fl), e: q.e } : { lf, rf, bf, tf, fl, e: q.e };
    } else if (q.cb === "end") { done = true; running = false; X.act("run", { on: false }); X.step(3); runs.push(runCfg()); if (runs.length > 8) runs.shift();
      X.result(`<b>M30 — програм дууслаа.</b> Цикл хугацаа ${nf(tMach / 60, 2)} мин, хасагдсан ${nf(vRem / 1000, 1)} см³. Микрометрээр хэмжинэ үү.`); }
  }
  const runCfg = () => ({ dX: set.dX, dY: set.dY, dZ: set.dZ, H1: set.H1, H2: set.H2, D1: set.D1, h: P.hsrc, d: P.dsrc, wear: +P.wear, ra });
  // tm секунд машины хугацаагаар урагшлуулна
  function stepSim(tm, maxS = 1e9) {
    let ns = 0;
    while (tm > 1e-9 && running && !crash && si < seq.length && ns < maxS) {
      const q = seq[si];
      if (q.tc) { if (sp === 0) { const Lo = tL(); showTool(q.tc); pos[2] += Lo - tL(); ln = q.ln; } const d = Math.min(tm, (q.ln >= 0 ? 2.5 : 0.6) - sp); sp += d; tm -= d; tMach += d; if (sp >= (q.ln >= 0 ? 2.5 : 0.6) - 1e-9) { si++; sp = 0; } continue; }
      if (q.cb) { onCb(q); si++; sp = 0; continue; }
      ln = q.ln; nS = q.n; fNow = q.f; kind = q.k ? "G01" : "G00";
      const v = (q.k ? q.f : MRAP) / 60, a0 = sp === 0 ? (q.a = [pos[0], pos[1], pos[2]]) : q.a;
      let L0; if (q.c) { if (q.sw == null) { q.R = Math.hypot(a0[0] - q.c[0], a0[1] - q.c[1]); q.t0 = Math.atan2(a0[1] - q.c[1], a0[0] - q.c[0]); let sw = Math.atan2(q.b[1] - q.c[1], q.b[0] - q.c[0]) - q.t0; if (q.cw) { while (sw > 1e-9) sw -= TAU; } else { while (sw < -1e-9) sw += TAU; } q.sw = sw; q.L = Math.abs(sw) * q.R; } L0 = q.L; }
      else { if (q.L == null) q.L = Math.hypot(q.b[0] - a0[0], q.b[1] - a0[1], q.b[2] - a0[2]); L0 = q.L; }
      const go = Math.min(L0 - sp, v * tm), st = Math.max(1, Math.ceil(go / cs)), dts = go / v / st;
      for (let s = 1; s <= st && !crash; s++) {
        const u = L0 > 1e-9 ? (sp + go * s / st) / L0 : 1;
        if (q.c) { const an = q.t0 + q.sw * u; pos[0] = q.c[0] + q.R * Math.cos(an); pos[1] = q.c[1] + q.R * Math.sin(an); pos[2] = a0[2] + (q.b[2] - a0[2]) * u; }
        else { pos[0] = a0[0] + (q.b[0] - a0[0]) * u; pos[1] = a0[1] + (q.b[1] - a0[1]) * u; pos[2] = a0[2] + (q.b[2] - a0[2]) * u; }
        const vr = stampAt(pos[0], pos[1], pos[2], q.k, q.cut); vRem += vr; wv += vr; wt += dts; ns++;
        if (wt >= 0.25) { pNow = KC_AL * (wv / wt) / 1e6; wv = 0; wt = 0; }
      }
      if (crash) break;
      sp += go; tm -= go / v; tMach += go / v; if (sp >= L0 - 1e-9) { si++; sp = 0; }
    }
    if (si >= seq.length && running) { running = false; X.act("run", { on: false }); kind = ""; }
  }
  function start(S, isProg) { seq = S; si = 0; sp = 0; crash = null; done = false; isSet = !isProg; tMach = isProg ? 0 : tMach; t1M.emissiveIntensity = 0; running = true; X.act("run", { on: isProg }); }
  function newStock() { Hm.fill(0); hmUpd(); hg.computeVertexNormals(); nDirty = false; dims = null; vRem = 0; done = false; crash = null; runs = []; seq = []; si = 0; running = false; t1M.emissiveIntensity = 0; if (secOn) capUpd(); X.act("run", { on: false }); }
  function measure() {
    if (!dims) { X.note("Контур боловсруулагдаагүй — програмыг ажиллуулна уу", true); return; }
    const g = () => R1.g() * 0.001, wX = dims.rf - dims.lf + g(), wY = dims.tf - dims.bf + g(), hh = -dims.fl + g(), mx = Math.round((dims.lf + g()) * 100) / 100;
    const okX = wX >= 59.926 - 1e-9 && wX <= 60.0005, okY = wY >= 39.938 - 1e-9 && wY <= 40.0005, okH = Math.abs(hh - 10) <= 0.05, okM = Math.abs(mx - 10) <= 0.1, ok = okX && okY && okH && okM;
    const e = dims.e; meas.push([+e.toFixed(4), +(wX - 60).toFixed(4)]); if (meas.length > 30) meas.shift();
    X.row([P.hsrc === "meas" ? "TLS" : P.hsrc === "nom" ? "нэрлэсэн" : "G43 алга", P.dsrc === "g40" ? "G40" : P.dsrc === "g42" ? "G42" : `D${P.dsrc === "meas" ? "=хэмж." : "=5.000"}${+P.wear ? (+P.wear > 0 ? "+" : "") + (+P.wear).toFixed(3) : ""}`, +e.toFixed(3), +wX.toFixed(3), +wY.toFixed(3), +hh.toFixed(3), +mx.toFixed(2), ok ? "тэнцэв" : "тэнцээгүй"]);
    const v = (b) => (b ? "✓" : "✗");
    X.result(`<b>Микрометр (0.001 мм):</b>` + tbl(["Хэмжээ", "Чертёж", "Хэмжсэн", ""], [["Өргөн X", "60 h9 (−0.074/0)", wX.toFixed(3), v(okX)], ["Өргөн Y", "40 h9 (−0.062/0)", wY.toFixed(3), v(okY)], ["Боссын өндөр", "10 ±0.05", hh.toFixed(3), v(okH)], ["Ирмэгээс зай X", "10 ±0.1", mx.toFixed(2), v(okM)]]) +
      `Ирмэгийн шилжилт e = D − r = ${nf(e, 3)} мм → өргөн ${e >= 0 ? "+" : ""}${nf(2 * e, 3)} мм.` + (!okX && Math.abs(e) < 0.3 ? ` Элэгдлийн засварыг ${nf(-(wX - 59.963) / 2, 3)} мм-ээр өөрчилж контурыг дахин өнгөлнө (хүлцлийн дунд 59.963).` : "") + (!okH ? " Өндрийн алдаа — H (G43) уртын офсетыг шалга." : "") + (!okM ? " Ирмэгээс зай буруу — G54 X (ирмэг хайгчийн радиус)." : ""));
    X.step(4); if (ok && hadMeas) X.step(5); hadMeas = true; setChart(); drawMon();
  }
  function setChart() {
    X.chartCfg({ x: "Ирмэгийн шилжилт e = D − r, мм", y: "Өргөний алдаа ΔX, мм", type: "both", series: [{ n: "Онол ΔX = 2e", c: "#2563eb" }, { n: "Микрометр", c: "#e11d48" }], lines: [{ y: 0, n: "60.000 (дээд хязгаар)", c: "#16a34a" }, { y: -0.074, n: "59.926 (доод)", c: "#16a34a" }] });
    X.plotSet(0, [[-0.1, -0.2], [0.1, 0.2]]); X.plotSet(1, meas.filter((p) => Math.abs(p[0]) <= 0.1));
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, lines = millLines({ h: P.hsrc, d: P.dsrc }), t = tool === "1" || tool === "2" ? MTOOL[tool] : null, fz = t && nS > 0 && fNow > 0 ? fNow / (t.z * nS) : 0;
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); c.fillStyle = crash ? "#7f1d1d" : "#1e293b"; c.fillRect(0, 0, W, 48);
    txt(c, `VMC · ${crash ? "МӨРГӨЛДӨӨН" : done ? "M30 ДУУССАН" : running ? "АЖИЛЛАЖ БАЙНА" : "БЭЛЭН"}`, 18, 24, { f: F(21, 800), c: "#f8fafc" }); txt(c, "Al 6061 · 80×60×30", W - 18, 24, { f: F(18, 700), c: "#93c5fd", a: "right" });
    c.fillStyle = "#111a2e"; c.fillRect(10, 58, 470, H - 68); const l0 = clamp(ln - 6, 0, lines.length - 14);
    for (let i = 0; i < 14 && l0 + i < lines.length; i++) { const li = l0 + i, y = 80 + i * 38; if (li === ln) { c.fillStyle = "#1d4ed8"; c.fillRect(14, y - 17, 462, 34); } txt(c, String(li + 1).padStart(2) + " " + lines[li].slice(0, 30), 20, y, { f: FM(17, 600), c: li === ln ? "#fff" : /G43|G41|G42|G40/.test(lines[li]) ? "#fcd34d" : "#a7f3d0" }); }
    c.fillStyle = "#111a2e"; c.fillRect(490, 58, W - 500, H - 68);
    const s = set, rows = [["G54 X", s.ef ? nf(s.gx, 3) : "—"], ["G54 Y", s.ef ? nf(s.gy, 3) : "—"], ["G54 Z", s.zr ? nf(MOFF[2] + s.dZ, 3) : "—"], ["H01 / H02", s.tls ? `${s.H1.toFixed(3)} / ${s.H2.toFixed(3)}` : "—"], ["D01 (+элэгдэл)", s.tls ? `${(P.dsrc === "nom" ? 5 : s.D1).toFixed(3)} ${(+P.wear >= 0 ? "+" : "") + (+P.wear).toFixed(3)}` : "—"],
      ["Абс X Y Z", `${nf(pos[0] - s.dX, 2)} ${nf(pos[1] - s.dY, 2)} ${nf(pos[2] - s.dZ, 2)}`], ["n / F", `${nf(nS, 0)} / ${nf(fNow, 0)}`], ["f_z = F/(z·n)", fz ? nf(fz, 3) + " мм" : "—"], ["P = k_c·MRR", nf(pNow, 2) + " кВт"]];
    rows.forEach(([a, b], i) => { txt(c, a, 506, 82 + i * 40, { f: F(17, 600), c: "#94a3b8" }); txt(c, b, W - 24, 82 + i * 40, { f: FM(18, 700), c: b === "—" ? "#fca5a5" : "#7dffb2", a: "right" }); });
    if (crash) txt(c, "⚠ " + crash.slice(0, 40), 506, H - 26, { f: F(16, 700), c: "#fca5a5" }); else txt(c, `Машины хугацаа ${nf(tMach / 60, 2)} мин`, 506, H - 26, { f: F(16, 600), c: "#cbd5e1" });
    mon.refresh();
  }
  function replay(list) { for (const r of list) { Object.assign(set, { dX: num(r.dX), dY: num(r.dY), dZ: num(r.dZ), H1: num(r.H1, MTOOL[1].L), H2: num(r.H2, MTOOL[2].L), D1: num(r.D1, 4.98) }); ra = num(r.ra, 4.98, 4.9, 5); ["hsrc", "dsrc"].forEach((k, i) => X.setParam(k, [r.h, r.d][i])); X.setParam("wear", num(r.wear, 0, -0.1, 0.1)); start(progSeq(), true); stepSim(1e7, 5e6); } }
  const I = {
    title: "Босоо боловсруулах төв: G54, H, D офсет, G41 контур, G81",
    goal: "Ирмэг хайгчаар <b>G54 X/Y</b>, 100.000 эталоноор <b>G54 Z</b>, уртын мэдрэгчээр (TLS) <b>H01/H02</b> тогтоож, <b>G43</b> уртын ба <b>G41 D01</b> радиусын нөхөлттэй програмаар Г-хэлбэрийн босс, <b>G81</b> нүх боловсруулах; f<sub>z</sub> = F/(z·n), чадлыг үнэлж, <b>микрометрээр</b> хэмжээг шалгаад буруу офсетын нөлөөг (хэмжээний алдаа) тайлбарлах, элэгдлийн засвараар дахин өнгөлж хүлцэлд оруулах.",
    kit: ["Босоо боловсруулах төв (VMC), машинистийн эвхмэг, параллель", "Бэлдэц 80×60×30 Al 6061", "Ирмэг хайгч Ø10.000, Z эталон 100.000 мм", "Багажийн уртын мэдрэгч (TLS)", "T01 төгсгөлийн фрез Ø10 Z3 (бодит Ø-г тохируулна), T02 өрөм Ø6.8", "Микрометр 0.001 мм, штангенциркуль"],
    theory: "<p><b>Ажлын координат G54:</b> ирмэг хайгч «үсрэх» мөчид гол тэнхлэгийн төв ирмэгээс R = 5.000 зайд байна: G54 X = X<sub>m</sub> + R (зүүн ирмэг). R-г мартвал бүх хэмжээ байрлалаараа 5 мм шилжинэ. Z: эталон (100.000) оройд хүрэхэд G54 Z = Z<sub>m</sub> − 100.000.</p>" +
      "<p><b>Уртын нөхөлт G43 H:</b> үзүүрийн байрлал z = Z<sub>prog</sub> + G54Z + H − L<sub>бодит</sub>. H = L үед алдаагүй; нэрлэсэн уртыг оруулбал гүн (L − H)-ээр алдагдана; G43 орхивол багаж L (≈ 85 мм)-ээр доош орж мөргөлдөнө.</p>" +
      "<p><b>Радиусын нөхөлт G41/G42 D:</b> G41 — багаж замын зүүн талд (M03-тай гадна контурт сөрөг бус тээрэмдлэг, climb). Төвийн зам = контурыг D-ээр офсетлосон: гүдгэр буланд нум, хотгор буланд шулуунуудын огтлолцол. Зүсэгдсэн ирмэг e = D − r<sub>бодит</sub>-ээр шилжих тул өргөн 2e-ээр өөрчлөгдөнө: D-г 0.02 багасгавал өргөн 0.04 багасна (элэгдлийн засвар). G40 — нөхөлтгүй (өргөн −2r), G42 — буруу тал (босс −2(D + r)).</p>" +
      "<p><b>Зүсэлт:</b> n = 1000V<sub>c</sub>/(πD), f<sub>z</sub> = F/(z·n) (S6000, F900, z = 3 → 0.05 мм), P = k<sub>c</sub>·MRR (k<sub>c</sub> ≈ 800 Н/мм², Al — сургалтын утга). G81 — өрөмдлөгийн мөчлөг (R түвшинд хурдан, Z хүртэл тэжээлээр, G98 — эхний түвшинд буцна). Хүлцэл: ISO 286 (h9), G-код: ISO 6983.</p>",
    safety: "Хаалгыг хааж ажиллуулна; шинэ офсеттой эхний ажиллуулалтыг нэг блокоор, хурдан шилжилтийг 25 %-иар, гараа «Feed hold» товчин дээр барина; G43 мөрийг заавал шалгана; ирмэг хайгчийг 600 эрг/минээс хурдан эргүүлэхгүй; багаж солихдоо гол тэнхлэгийг зогсооно; зоргодсыг агаараар биш сойзоор цэвэрлэнэ.",
    steps: ["Ирмэг хайгчаар G54 X/Y тогтооно", "100.000 эталоноор G54 Z тогтооно", "TLS-ээр H01, H02 (ба D01) хэмжинэ", "Програмыг ажиллуулна", "Микрометрээр хэмжиж чертёжтэй тулгана", "Элэгдлийн засвараар дахин өнгөлж хүлцэлд оруулна", "Огтлолын харагдацаар шалгана"],
    params: [
      { k: "g54m", n: "Ирмэг хайгчийн бичлэг", opts: [["ok", "R = 5.000-г нэмсэн (зөв)"], ["forgot", "Радиусыг мартсан"]], v: "ok" },
      { k: "hsrc", n: "Уртын офсет H (G43)", opts: [["meas", "TLS-ээр хэмжсэн"], ["nom", "Каталогийн нэрлэсэн урт"], ["none", "G43 мөр алга"]], v: "meas" },
      { k: "dsrc", n: "Радиусын нөхөлт (D01)", opts: [["nom", "G41, D01 = 5.000 (нэрлэсэн)"], ["meas", "G41, D01 = хэмжсэн радиус"], ["g40", "G40 — нөхөлтгүй"], ["g42", "G42 — буруу тал"]], v: "nom" },
      { k: "wear", n: "D элэгдлийн засвар", u: "мм", min: -0.1, max: 0.1, step: 0.005, v: 0 },
      { k: "rw", n: "Фрезийн бодит диаметр", u: "мм", min: 9.9, max: 10, step: 0.01, v: 9.96 },
      { k: "spd", n: "Симуляцын хурд", u: "×", min: 1, max: 20, step: 1, v: 5 },
      { k: "sec", n: "Огтлол (y = 25 мм)", bool: true, v: false },
    ],
    actions: [{ k: "ef", n: "Ирмэг хайх (G54 X/Y)", icon: "search" }, { k: "zr", n: "Z тэг (эталон 100.000)", icon: "tag" }, { k: "tls", n: "Багажийн урт хэмжих (TLS)", icon: "timer" }, { k: "run", n: "Цикл эхлүүлэх / зогсоох", icon: "play", pri: true }, { k: "ff", n: "Дуусгах (хурдан)", icon: "zap" }, { k: "meas", n: "Микрометрээр хэмжих", icon: "check" }, { k: "stock", n: "Шинэ бэлдэц", icon: "reset" }],
    chart: { x: "e = D − r, мм", y: "ΔX, мм", type: "both", series: [{ n: "Онол ΔX = 2e", c: "#2563eb" }, { n: "Микрометр", c: "#e11d48" }] },
    cols: ["H", "D нөхөлт", "e = D − r, мм", "Өргөн X, мм", "Өргөн Y, мм", "Өндөр, мм", "Зай X, мм", "Дүгнэлт"],
    view: { pos: [0.4, 11.2, 11.8], target: [0.0, 2.3, -0.3] },
    reset() { seed = newSeed(); R1 = rng(seed); set = newSet(); meas = []; hadMeas = false; ra = ra0 = num(P.rw, 9.96, 9.9, 10) / 2; tMach = 0; ln = -1; newStock(); showTool("1"); pos[0] = 40; pos[1] = 30; pos[2] = ZG_HOME - MTOOL[1].L; setSec(!!P.sec); X.result(null); setChart(); drawMon(); },
    onParam(k) {
      if (k === "sec") { setSec(!!P.sec); return; }
      if (k === "spd") return;
      if (k === "rw") { if (running) { X.note("Ажиллаж байхад багаж солихгүй", true); X.setParam("rw", +(ra * 2).toFixed(2)); return; } ra = num(P.rw, 9.96, 9.9, 10) / 2; if (set.tls) { set.tls = false; X.note("Шинэ фрез — TLS-ээр дахин хэмжинэ үү"); } if (tool === "1") setFP(); }
      if (running) X.note("Өөрчлөлт дараагийн ажиллуулалтад хэрэгжинэ");
      drawMon();
    },
    onAction(k) {
      if (running && k !== "run" && k !== "ff") { X.note("Машин ажиллаж байна — эхлээд зогсооно уу", true); return; }
      if (k === "ef" || k === "zr" || k === "tls") { if (crash) { X.note("Мөргөлдөөн — «Шинэ бэлдэц»", true); return; } start(setupSeq(k), false); }
      else if (k === "run") {
        if (running) { running = false; X.act("run", { on: false }); return; }
        if (seq.length && si < seq.length && !crash && !done) { running = true; X.act("run", { on: true }); return; }
        if (crash) { X.note("Мөргөлдөөн — «Шинэ бэлдэц» дарж офсетыг засна уу", true); return; }
        if (!set.ef || !set.zr) { X.note(!set.ef ? "G54 X/Y тогтоогоогүй — «Ирмэг хайх»" : "G54 Z тогтоогоогүй — «Z тэг»", true); return; }
        if (!set.tls) { X.note("H01/H02, D01 хоосон — «Багажийн урт хэмжих (TLS)»", true); return; }
        tMach = 0; vRem = 0; start(progSeq(), true);
      } else if (k === "ff") {
        if (!seq.length || si >= seq.length || crash) { X.note(crash ? "Мөргөлдөөн гарсан" : "Ажиллаж буй програм алга — «Цикл эхлүүлэх»", true); return; }
        running = true; stepSim(1e7, 5e6); running = false; X.act("run", { on: false }); hmUpd(); hg.computeVertexNormals(); nDirty = false; if (secOn) capUpd();
      } else if (k === "meas") measure();
      else if (k === "stock") { newStock(); pos[2] = Math.max(pos[2], 40); X.result(null); X.note("Шинэ бэлдэц хавчигдлаа (G54, H, D хэвээр)"); }
      drawMon();
    },
    tick(dt) {
      if (running && !crash) stepSim(Math.min(dt, 0.05) * +P.spd * (isSet ? 4 : 1), LOW() ? 1500 : 4000);
      if (dirty && g10(dt)) { dirty = false; hmUpd(); if (secOn) capUpd(); }
      if (nDirty && g6(dt)) { nDirty = false; hg.computeVertexNormals(); }
      spg.position.set(pos[0], pos[1], pos[2] + tL()); if (running && nS > 0) rot.rotation.z -= Math.min(nS / 60 * TAU, 30) * dt;
      if (g4(dt)) { drawMon(); setL(lbl, crash ? "✗ мөргөлдөөн" : set.ef ? `X${nf(pos[0] - set.dX, 3)} Y${nf(pos[1] - set.dY, 3)} Z${nf(pos[2] - set.dZ, 3)}${running ? " ▶" : ""}` : "G54 тогтоогоогүй"); }
    },
    read() {
      const t = tool === "1" || tool === "2" ? MTOOL[tool] : null, fz = t && nS > 0 && fNow > 0 ? fNow / (t.z * nS) : 0;
      return [["Багаж", tool === "ef" ? "ирмэг хайгч" : tool === "ref" ? "эталон" : "T0" + tool, ""], ["G54 X / Y", set.ef ? `${nf(set.gx, 3)} / ${nf(set.gy, 3)}` : "—", "мм"], ["H01", set.tls ? set.H1.toFixed(3) : "—", "мм"], ["D01 + элэгдэл", set.tls ? ((P.dsrc === "nom" ? 5 : set.D1) + +P.wear).toFixed(3) : "—", "мм"], ["n", nf(nS, 0), "эрг/мин"], ["F", nf(fNow, 0), "мм/мин"],
        ["f_z", fz ? nf(fz, 3) : "—", "мм/шүд"], ["P", nf(pNow, 2), "кВт"], ["Машины хугацаа", nf(tMach / 60, 2), "мин"], ["Төлөв", crash ? "мөргөлдөөн" : done ? "дууссан" : running ? "ажиллаж байна" : "бэлэн"]];
    },
    busy: () => running,
    snap: () => ({ seed, set, ra, runs: runs.slice(-6), meas: meas.slice(-30), done }),
    load(s) {
      if (!s) return; seed = num(s.seed, seed) >>> 0; R1 = rng(seed); newStock(); const keep = ["hsrc", "dsrc", "wear"].map((k) => [k, P[k]]);
      const st0 = s.set && typeof s.set === "object" ? s.set : {}; set = Object.assign(newSet(), { ef: !!st0.ef, zr: !!st0.zr, tls: !!st0.tls, dX: num(st0.dX), dY: num(st0.dY), dZ: num(st0.dZ), gx: st0.gx == null ? null : num(st0.gx), gy: st0.gy == null ? null : num(st0.gy), H1: st0.H1 == null ? null : num(st0.H1), H2: st0.H2 == null ? null : num(st0.H2), D1: num(st0.D1, 4.98) });
      const rs = Array.isArray(s.runs) ? s.runs.slice(-6).filter((r) => r && typeof r === "object") : []; const sv = Object.assign({}, set); replay(rs); set = sv; runs = rs;
      keep.forEach(([k, v]) => X.setParam(k, v)); ra = num(s.ra, num(P.rw, 9.96) / 2, 4.95, 5); showTool("1"); pos[0] = 40; pos[1] = 30; pos[2] = ZG_HOME - MTOOL[1].L; running = false; seq = []; si = 0; done = !!s.done;
      meas = Array.isArray(s.meas) ? s.meas.slice(-30).map((p) => [num(p?.[0]), num(p?.[1])]) : []; hmUpd(); hg.computeVertexNormals(); if (secOn) capUpd(); setChart(); drawMon();
    },
    dispose() { hg.dispose(); capG.dispose(); hm.dispose(); cap.material.dispose(); t1M.dispose(); },
  };
  shadow(spg); shadow(tab);
  return I;
};

/* ======================= asm — араат насосны угсралт ======================= */
// ISO 286-2 хазайлт (мкм): гол Ø20 (18–30, IT5), их биеийн нүх Ø47 (30–50, IT7); ISO 492 энгийн анги: d 0/−10, D 0/−11
const SHF = { g5: [-7, -16], h5: [0, -9], j5: [5, -4], k5: [11, 2], m5: [17, 8], n5: [24, 15], p5: [31, 22] };
const HOL = { G7: [34, 9], H7: [25, 0], J7: [14, -11], K7: [7, -18], M7: [0, -25], N7: [-8, -33], P7: [-17, -42] };
const AOPS = { brg: "Холхивчийг гол дээр суулгах (6204 × 4)", rc: "Ар таг + жийргэвч", g1: "Хөтлөгч араа-гол", g2: "Хөтлөгдөгч араа-гол", fc: "Урд таг", seal: "Тосны жийргэвч (манжет)", bolt: "Боолт M8 чангалах" };
const APRE = { brg: [], rc: ["brg"], g1: ["rc"], g2: ["rc"], fc: ["g1", "g2"], seal: ["fc"], bolt: ["fc"] };
// насос: m = 4, z = 14, b = 25; V = 2π·m²·z·b; M8 8.8: A_s = 36.6 мм², R_p0.2 = 640 МПа
const PM = 4, PZ_ = 14, GBW = 25, AS8 = 36.6, RP8 = 640, FT8 = 0.7 * RP8 * AS8 / 1000, ALPHA = 11.5e-6, MU_OIL = 0.028, DP = 15e6, NPMP = 1450;
const BOLTS = [[-35, 55], [35, 55], [35, 0], [35, -55], [-35, -55], [-35, 0]], BORD = { cross: [0, 3, 1, 4, 2, 5], seq: [0, 1, 2, 3, 4, 5] };
function rrShape(w, h, r) { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
const holeP = (x, y, r) => { const h = new T.Path(); h.absarc(x, y, r, 0, TAU, true); return h; };
function gearShape(m, z, rh) {
  const rp = m * z / 2, ra = rp + m, rf = rp - 1.25 * m, s = new T.Shape(), w = TAU / z;
  for (let i = 0; i < z; i++) { const a = i * w; [[rf, a - w * 0.5], [rf, a - w * 0.28], [rp, a - w * 0.2], [ra, a - w * 0.11], [ra, a + w * 0.11], [rp, a + w * 0.2], [rf, a + w * 0.28]].forEach(([r, t], j) => { const x = r * Math.cos(t), y = r * Math.sin(t); if (!i && !j) s.moveTo(x, y); else s.lineTo(x, y); }); }
  s.closePath(); s.holes.push(holeP(0, 0, rh)); return s;
}
const ringGeo = (ri, ro, h, seg = 32) => new T.LatheGeometry([new T.Vector2(ri, -h / 2), new T.Vector2(ro, -h / 2), new T.Vector2(ro, h / 2), new T.Vector2(ri, h / 2), new T.Vector2(ri, -h / 2)], seg).rotateX(Math.PI / 2);

MT.asm = (X) => {
  const P = X.p, K = 0.025, GX = -1.6, GY = 4.1, GZ = -0.6;
  let seed = newSeed(), R1 = rng(seed), U = null, done = {}, errs = 0, sel = "brg", res = {}, spin = 0, testT = 0, flash = 0;
  const pg = new T.Group(); pg.rotation.y = Math.PI / 2; pg.scale.setScalar(K); X.add(pg, GX, GY, GZ);
  const bench = X.rbox(12, 2.2, 3.8, 0.08, "#8b6b47", { r: 0.7 }); X.add(bench, 0.4, 0, 0); X.tag(bench, "Угсралтын ширээ");
  const ext = (sh, d) => { const g = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.8, bevelThickness: 0.8, bevelSegments: 1, curveSegments: 10 }); g.translate(0, 0, -d / 2); return g; };
  const mAl = X.mat("#a8b0bb", { m: 0.55, r: 0.45 }), mCv = X.mat("#8fa1b5", { m: 0.5, r: 0.45 }), mSt = X.mat("#d7dde4", { m: 0.85, r: 0.25 }), mRb = X.mat("#111827", { r: 0.8 }), mBr = X.mat("#c7ccd3", { m: 0.9, r: 0.2 });
  // эд ангиуд: home — задалсан байрлал, asm — угсарсан байрлал (pg-ийн систем, z — насосны тэнхлэг)
  const parts = [];
  const part = (name, op, mesh, home, asm, tag) => { const g = new T.Group(); g.add(mesh); pg.add(g); const p = { name, op, g, home, asm, t: 0, on: false }; g.position.set(...home); parts.push(p); X.tag(g, tag || name, () => pickOp(op)); return p; };
  const hShape = rrShape(90, 150, 12), f8 = new T.Path(); for (let i = 0; i <= 40; i++) { const a = (-61.03 + 302.06 * i / 40) * D2R; const x = 32.1 * Math.cos(a), y = 28 + 32.1 * Math.sin(a); if (!i) f8.moveTo(x, y); else f8.lineTo(x, y); }
  for (let i = 1; i <= 40; i++) { const a = (118.97 + 302.06 * i / 40) * D2R; f8.lineTo(32.1 * Math.cos(a), -28 + 32.1 * Math.sin(a)); } hShape.holes.push(f8); BOLTS.forEach(([x, y]) => hShape.holes.push(holeP(x, y, 4.5)));
  const housing = new T.Mesh(ext(hShape, GBW), mAl); pg.add(housing); X.tag(housing, "Их бие (Al хайлш цутгамал): араануудын камерын гүн 25.010 мм, тэнхлэг хоорондын зай a = 56 мм");
  const coverShape = (front) => { const s = rrShape(90, 150, 12); BOLTS.forEach(([x, y]) => s.holes.push(holeP(x, y, 4.5))); s.holes.push(holeP(0, 28, front ? 12 : 11)); if (front) s.holes.push(holeP(0, -28, 11)); return s; };
  const rc = part("Ар таг", "rc", new T.Mesh(ext(coverShape(false), 15), mCv), [0, 0, -95], [0, 0, -20.5], "Ар таг: холхивчийн нүх Ø47 (их биеийн хүлцэл), жийргэвчтэй");
  const gk = part("Жийргэвч", "rc", new T.Mesh(ext(rrShape(90, 150, 12), 0.6), X.mat("#d6b97a", { r: 0.9 })), [0, 0, -70], [0, 0, -12.8], "Цаасан жийргэвч: зузаан нь торцын завсарт нэмэгдэнэ");
  const gearG = (drive) => { const g = new T.Group(), gm = new T.Mesh(ext(gearShape(PM, PZ_, 10), GBW - 1.6), mSt); gm.rotation.z = drive ? Math.PI / PZ_ : 0; g.add(gm); const L = drive ? 120 : 62, sh = new T.Mesh(new T.CylinderGeometry(10, 10, L, 20), mBr); sh.rotation.x = Math.PI / 2; sh.position.z = drive ? 29 : 0; g.add(sh); if (drive) { const key = new T.Mesh(new T.BoxGeometry(6, 3, 20), mSt); key.position.set(0, 10, 75); g.add(key); } return g; };
  const g1 = part("Хөтлөгч араа-гол", "g1", gearG(true), [0, 40, 120], [0, 28, 0], "Хөтлөгч араа-гол: m = 4, z = 14, b = 25 мм, гол Ø20 (сонгосон хүлцэл)");
  const g2 = part("Хөтлөгдөгч араа-гол", "g2", gearG(false), [0, -40, 120], [0, -28, 0], "Хөтлөгдөгч араа-гол");
  const fc = part("Урд таг", "fc", new T.Mesh(ext(coverShape(true), 15), mCv), [0, 0, 215], [0, 0, 20.5], "Урд таг: манжетын суурь, холхивчийн нүх Ø47");
  const seal = part("Тосны жийргэвч", "seal", new T.Mesh(ringGeo(10, 17, 7), mRb), [0, 28, 265], [0, 28, 31.5], "Манжет 20×35×7 (NBR): уруулыг тослоод голын шүдгүй хэсгээр оруулна");
  const boltM = []; const bg = new T.Group(); BOLTS.forEach(([x, y]) => { const b = new T.Group(), m = own(X, "#334155", { m: 0.6, r: 0.4 }); boltM.push(m); const s = new T.Mesh(new T.CylinderGeometry(4, 4, 62, 12), m); s.rotation.x = Math.PI / 2; b.add(s); const hd = new T.Mesh(new T.CylinderGeometry(7.5, 7.5, 5.3, 6), m); hd.rotation.x = Math.PI / 2; hd.position.z = 33.6; b.add(hd); b.position.set(x, y, -3); bg.add(b); });
  const bolts = part("Боолт M8×60 (8.8) × 6", "bolt", bg, [0, 0, 300], [0, 0, 0], "Боолт M8 8.8: A_s = 36.6 мм², R_p0.2 = 640 МПа");
  // холхивчууд: эхлээд индукцийн халаагуур дээр, суулгасны дараа гол дагаж хөдөлнө
  const brgM = []; for (let k = 0; k < 4; k++) { const m = new T.Mesh(ringGeo(10, 23.5, 14), mBr); const g = new T.Group(); g.add(m); const inr = new T.Mesh(ringGeo(10, 13, 14.4), mSt); g.add(inr); pg.add(g); brgM.push(g); X.tag(g, "Холхивч 6204 (d20 × D47 × 14): дотор цагираг эргэнэ — голд чангалгаатай суулгана", () => pickOp("brg")); }
  const heater = X.rbox(1.8, 0.5, 1.6, 0.08, "#1f2937", { r: 0.5 }); X.add(heater, -4.6, 2.2, 1.6); X.tag(heater, "Индукцийн халаагуур (≤ 120 °C, соронзгүйжүүлэлттэй)", () => pickOp("brg"));
  const hcM = own(X, "#7f1d1d", { e: "#ef4444", ei: 0 }), hcoil = new T.Mesh(new T.CylinderGeometry(0.7, 0.7, 0.06, 28), hcM); X.add(hcoil, -4.6, 2.73, 1.6);
  const dial = X.cyl(0.35, 0.35, 0.18, "#e5e7eb", { r: 0.4 }); dial.rotation.x = Math.PI / 2; X.add(dial, 2.2, 2.4, 1.8); X.tag(dial, "Индикатор 0.01 мм: араан завсар (backlash), голын цохилт", () => I.onAction("dial"));
  const feel = X.rbox(0.9, 0.12, 0.35, 0.03, "#94a3b8", { m: 0.8, r: 0.3 }); X.add(feel, -2.6, 2.2, 1.9, 0.4); X.tag(feel, "Щуп 0.01–0.30 мм: торцын завсар", () => I.onAction("feel"));
  const wrench = X.rbox(2.2, 0.12, 0.22, 0.05, "#b91c1c", { m: 0.4, r: 0.4 }); X.add(wrench, 4.4, 2.2, 1.7, -0.3); X.tag(wrench, "Моментийн түлхүүр 5–60 Н·м", () => pickOp("bolt"));
  const lsel = X.label("", g1.g, { cls: "big" });
  const brgHome = (k) => [-88 + (k % 2 ? 26 : -26), -46, -120 + (k < 2 ? -26 : 26)];
  function pickOp(op) { if (!AOPS[op]) return; sel = op; X.setParam("part", op); highlight(); }
  const brgA = new T.Object3D(); brgA.position.set(-88, -28, -56); pg.add(brgA);   // холхивчийн шошгын зангуу (халаагуураас баруун тийш — дэлгэцийн захаас хол)
  function highlight() { const p = parts.find((q) => q.op === sel); setL(lsel, `▶ ${AOPS[sel].split(" (")[0]}`); lsel.obj = sel === "brg" ? (done.brg ? brgM[0] : brgA) : p ? p.g : g1.g; }
  // санамсаргүй бодит хэмжээ (seed): 4 холхивч × [гол, цагирагийн нүх, их биеийн нүх, гадна цагираг, анхны завсар C0], тэнхлэг хоорондын зайн хазайлт
  function draw() { U = { k: [0, 1, 2, 3].map(() => ({ s: R1(), b: R1(), h: R1(), o: R1(), c0: 15 * R1() })), da: 0.02 + 0.015 * R1.g(), rr: 3 + 2 * R1(), kk: Array.from({ length: 18 }, () => R1.g()) }; }
  const c0 = (u) => ((res.brg ? res.brg.cg : P.cg) === "C3" ? 13 : 5) + u.c0;
  const dIn = (cls, u) => { const [es, ei] = SHF[cls] || SHF.k5; return ei + u.s * (es - ei) + 10 * u.b; };   // гол − нүх (+ чангалгаа), мкм
  const dOut = (cls, u) => { const [ES, EI] = HOL[cls] || HOL.H7; return -11 * u.o - (EI + u.h * (ES - EI)); };
  function lame(dl) { const d = 20, Do = 26, E = 210000, nu = 0.3, br = (1 - nu) + ((Do * Do + d * d) / (Do * Do - d * d) + nu); return Math.max(0, dl) / 1000 * E / (d * br); }
  function doBrg() {
    const cls = P.sh, T0 = 20, Tt = num(P.ht, 20, 20, 200), dl = U.k.map((u) => dIn(cls, u)), dmax = Math.max(...dl), need = dmax > 0 ? T0 + (dmax + 3) / 1000 / (ALPHA * 20) : T0, expn = ALPHA * 20 * (Tt - T0) * 1000;
    res.brg = { cls, dl, need, Tt, cg: P.cg === "C3" ? "C3" : "CN", p: lame(dl.reduce((a, b) => a + b, 0) / 4) }; flash = 1.2;
    if (Tt > 125) { errs++; res.brg.fail = `Халаалт ${nf(Tt, 0)} °C > 125 °C: цагирагийн хатуулаг буурч, тосолгоо гэмтэнэ — холхивчийг солих шаардлагатай`; X.note(res.brg.fail, true); X.result(`<b>Алдаа:</b> ${esc(res.brg.fail)}.`); return false; }
    if (dmax > 0 && expn < dmax + 3) { errs++; res.brg.fail = `Тэлэлт ${nf(expn, 1)} мкм < чангалгаа ${nf(dmax, 1)} + 3 мкм — холхивч голын дундуур гацлаа (дутуу халаасан)`; X.note(res.brg.fail, true); X.result(`<b>Алдаа:</b> ${esc(res.brg.fail)}. Шаардлагатай температур ≈ ${nf(need, 0)} °C.` + (need > 125 ? " Энэ нь 125 °C-аас их тул халааж суулгах боломжгүй — голын хүлцлийг сулруулах (k5/j5) эсвэл тусгай багажаар (тосны даралтаар) суулгана." : "")); return false; }
    const F = 0.15 * res.brg.p * Math.PI * 20 * 14 / 1000;
    X.result(`<b>Холхивч суулгав (гол ${cls}):</b> чангалгаа δ = ${dl.map((v) => nf(v, 0)).join(", ")} мкм; ΔT = δ/(α·d) → шаардлагатай ≈ ${nf(need, 0)} °C, халаасан ${nf(Tt, 0)} °C. Ламегийн даралт p ≈ ${nf(res.brg.p, 1)} МПа; хүйтнээр шахвал F ≈ μ·p·π·d·B = ${nf(F, 1)} кН (зөвхөн дотор цагирагаар).` + (dmax <= 0 ? " <b>Анхаар:</b> завсартай суулт — дотор цагираг гол дээр эргэж (creep) элэгдэнэ." : "")); X.step(1); return true;
  }
  function outerChk() { const cls = P.hb, dl = U.k.map((u) => dOut(cls, u)); res.out = { cls, dl }; const mx = Math.max(...dl); if (mx > 15) X.note(`Гадна цагираг ${cls}-д ${nf(mx, 0)} мкм чангалгаатай — шахаж оруулах, завсар багасна`, true); return true; }
  function doBolts() {
    const T_ = num(P.bt, 15, 1, 80), Kn = +P.bk || 0.2, ord = BORD[P.bo] || BORD.cross, np = clamp(+P.bp | 0, 1, 3), fr = np === 3 ? [0.3, 0.7, 1] : np === 2 ? [0.5, 1] : [1], Fb = [0, 0, 0, 0, 0, 0];
    const th = BOLTS.map(([x, y]) => Math.atan2(y, x)), opp = (j) => (j + 3) % 6; let ki = 0;
    for (const f of fr) for (const j of ord) {
      const Ka = Kn * (1 + 0.08 * U.kk[ki++ % 18]), FT = f * T_ / (Ka * 0.008), dF = FT - Fb[j]; if (dF <= 0) continue; Fb[j] = FT;
      const tilt = Fb[opp(j)] > 0.3 * FT ? 1 : 2.2;
      for (let i = 0; i < 6; i++) if (i !== j && Fb[i] > 0) { let da = Math.abs(th[i] - th[j]); if (da > Math.PI) da = TAU - da; const be = 0.18 * ((1 + Math.cos(da)) / 2) ** 2; Fb[i] = Math.max(0, Fb[i] - dF * be * tilt); }
    }
    const kN = Fb.map((v) => v / 1000), mn = Math.min(...kN), mx = Math.max(...kN), mean = kN.reduce((a, b) => a + b, 0) / 6, yld = 0.9 * RP8 * AS8 / 1000;
    res.bolt = { kN, mn, mx, mean, T: T_, K: Kn, ord: P.bo, np, yield: mx > yld, leak: mn < 0.6 * FT8 };
    boltM.forEach((m, i) => m.color.copy(X.col(kN[i] > yld ? "#dc2626" : kN[i] < 0.6 * FT8 ? "#f59e0b" : "#16a34a")));
    X.chartCfg({ x: "Боолт (дугаар)", y: "Чангалалтын хүч F, кН", lines: [{ y: FT8, n: `Зорилт 0.7·R_p·A_s = ${nf(FT8, 1)} кН`, c: "#16a34a" }, { y: yld, n: `Урсалт ${nf(yld, 1)} кН`, c: "#dc2626" }] });
    X.bars(kN.map((v, i) => [`${i + 1}`, +v.toFixed(2), v > yld ? "#dc2626" : v < 0.6 * FT8 ? "#f59e0b" : "#16a34a"]));
    X.result(`<b>Боолт:</b> T = ${nf(T_, 1)} Н·м, K = ${Kn} → онолын F = T/(K·d) = ${nf(T_ / (Kn * 0.008) / 1000, 1)} кН (зорилт ${nf(FT8, 1)} кН ⇒ T = ${nf(Kn * 0.008 * FT8 * 1000, 1)} Н·м). ${P.bo === "cross" ? "Загалмай" : "Дараалсан"} дараалал, ${np} үе: F = ${nf(mn, 1)}…${nf(mx, 1)} кН, тархалт ${nf((mx - mn) / Math.max(1e-6, mean) * 100, 0)} %.` +
      (res.bolt.yield ? " <b>Боолт урсалтад орсон</b> (тосолгоотой үед хуурай моментыг хэрэглэсэн?)." : "") + (res.bolt.leak ? " <b>Сул боолт</b> — тагны жийргэвчээр алдагдана." : "")); X.step(3); return true;
  }
  const gasT = () => { const t = +P.gk || 0; if (!t) return 0.004; const f = res.bolt ? clamp(res.bolt.mean / FT8, 0, 1.3) : 0; return t * (1 - 0.22 * Math.min(1, f)); };
  const endGap = () => 0.025 + gasT();
  function etaV(s) { const h = s / 2 / 1000, Vg = 2 * Math.PI * PM * PM * PZ_ * GBW / 1e9, Qth = Vg * NPMP / 60, Qs = 2 * 6 * DP * h ** 3 / (12 * MU_OIL), Qt = 2 * 6.25 * DP * (0.04e-3) ** 3 / (12 * MU_OIL), Qb = res.bolt?.leak ? 0.08 * Qth : 0, Qsl = done.seal ? 0 : 0.02 * Qth;
    return { Qth: Qth * 60000, Ql: (Qs + Qt + Qb + Qsl) * 60000, eta: clamp(1 - (Qs + Qt + Qb + Qsl) / Qth, 0, 1) }; }
  function install(op) {
    if (done[op]) { X.note(`«${AOPS[op]}» аль хэдийн хийгдсэн`); return; }
    const miss = APRE[op].filter((q) => !done[q]); if (miss.length) { errs++; X.note(`Дараалал буруу: эхлээд «${AOPS[miss[0]]}»`, true); X.result(`<b>Дараалал буруу.</b> «${esc(AOPS[op])}»-ээс өмнө «${esc(AOPS[miss[0]])}» хийгдэх ёстой. Алдаа: ${errs}.`); return; }
    if (op === "brg" && !doBrg()) return;
    if ((op === "rc" || op === "fc") && !outerChk()) return;
    if (op === "bolt") doBolts();
    if (op === "seal") X.result("<b>Манжет:</b> уруулыг тослоод, голын шпонкийн ховилыг хамгаалах гуузаар дамжуулж, оправкаар тэгш шахав.");
    done[op] = true; parts.forEach((p) => { if (p.op === op) { p.on = true; p.t = 0; } }); if (op === "rc" || op === "fc") X.step(2);
    const nxt = Object.keys(AOPS).find((q) => !done[q] && APRE[q].every((r) => done[r])); if (nxt) pickOp(nxt);
  }
  function feeler() { if (!done.fc) { X.note("Урд тагийг суулгасны дараа щупаар хэмжинэ", true); return; } const s = endGap() + R1.g() * 0.001, leaf = Math.floor(s * 100 + 1e-9) / 100; res.gap = s; X.step(4);
    X.result(`<b>Щуп:</b> ${leaf.toFixed(2)} мм-ийн хуудас орж, ${(leaf + 0.01).toFixed(2)} ороогүй → торцын нийт завсар ≈ ${nf(s, 3)} мм (камерын гүн − b = 0.025 + жийргэвч ${nf(gasT(), 3)}). Зөвлөмж 0.03–0.08 мм.` + (s < 0.02 ? " <b>Хэт бага</b> — дулааны тэлэлтээр араа таганд үрэгдэж гацна." : s > 0.12 ? " <b>Хэт их</b> — дотоод алдагдал ихсэж η_v буурна." : "")); }
  function dialI() { if (!done.g1 || !done.g2) { X.note("Хоёр араа суусны дараа индикатороор хэмжинэ", true); return; }
    const jn = 0.07 + 2 * U.da * Math.sin(20 * D2R) + R1.g() * 0.003, cr = res.brg ? U.k.map((u, i) => c0(u) - 0.6 * Math.max(0, res.brg.dl[i]) - 0.5 * Math.max(0, res.out ? res.out.dl[i] : 0)) : [10], tir = Math.max(0, Math.max(...cr)) * 0.5 + U.rr + (res.out && res.out.cls === "G7" ? 12 : 0) + (res.brg && Math.min(...res.brg.dl) < 0 ? 9 : 0);
    res.dial = { jn, tir, cr }; X.step(4);
    X.result(`<b>Индикатор:</b> араан завсар j<sub>n</sub> ≈ ${nf(jn, 3)} мм (m = 4-т 0.06–0.20 — сургалтын утга), голын цохилт TIR ≈ ${nf(tir, 0)} мкм. Үлдэгдэл радиал завсар C<sub>r</sub> = C₀ − 0.6δ<sub>дотор</sub> − 0.5δ<sub>гадна</sub> = ${cr.map((v) => nf(v, 0)).join(", ")} мкм` + (Math.min(...cr) < 0 ? " — <b>сөрөг</b>: холхивч урьдчилсан ачаалалтай, халж гацна." : ".")); }
  function test() {
    const miss = Object.keys(AOPS).filter((q) => !done[q]); if (miss.length) { X.note(`Угсралт дуусаагүй: «${AOPS[miss[0]]}»`, true); return; }
    const s = res.gap ?? endGap(), ev = etaV(s), cr = U.k.map((u, i) => c0(u) - 0.6 * Math.max(0, res.brg.dl[i]) - 0.5 * Math.max(0, res.out ? res.out.dl[i] : 0)), dmn = Math.min(...res.brg.dl), dom = Math.min(...res.out.dl), dox = Math.max(...res.out.dl);
    const iss = []; if (Math.min(...cr) < 0) iss.push(`холхивч урьдчилсан ачаалалтай (C_r < 0) — халж гацна${res.brg.cg === "C3" ? "" : "; чангалгаатай суулгацад C3 бүлгийн холхивч"}`); if (dmn < 0) iss.push("дотор цагираг завсартай — creep"); if (res.out.cls === "G7") iss.push("гадна цагираг хэт сул (G7) — их биед эргэж элэгдэнэ"); if (dox > 15) iss.push("гадна цагираг хэт чанга — тэнхлэгийн дагуу хөвөхгүй");
    if (res.bolt.yield) iss.push("боолт урсалтад орсон"); if (res.bolt.leak) iss.push("сул боолт — гадагш алдагдал"); if (s < 0.02) iss.push("торцын завсар хэт бага — гацах эрсдэл"); if (ev.eta < 0.9) iss.push(`η_v = ${nf(ev.eta * 100, 1)} % < 90 %`);
    const score = clamp(100 - 8 * errs - 12 * iss.length, 0, 100); testT = 4; X.step(5);
    X.row([P.sh, P.hb, `${nf(Math.min(...res.brg.dl), 0)}…${nf(Math.max(...res.brg.dl), 0)}`, `${nf(dom, 0)}…${nf(dox, 0)}`, nf(Math.min(...cr), 0), +res.brg.Tt.toFixed(0), `${nf(res.bolt.mn, 1)}/${nf(res.bolt.mx, 1)}`, +s.toFixed(3), +(ev.eta * 100).toFixed(1), score]);
    X.result(`<b>Насосны туршилт (${NPMP} эрг/мин, ${DP / 1e5} бар, ISO VG 32):</b> онолын урсгал Q<sub>th</sub> = 2π·m²·z·b·n = ${nf(ev.Qth, 1)} л/мин, алдагдал ${nf(ev.Ql, 2)} л/мин (торцын завсар h³-тэй пропорциональ) → <b>η<sub>v</sub> = ${nf(ev.eta * 100, 1)} %</b>. ` +
      (iss.length ? `Асуудал: ${esc(iss.join("; "))}.` : "Бүх шалгуур хангагдсан.") + ` Дарааллын алдаа: ${errs}. <b>Оноо: ${score}/100.</b>`);
  }
  const I = {
    title: "Угсралт: араат насос — суулгац, халаалт, боолтын чангалалт, хяналт",
    goal: "Задалсан араат насосыг (их бие, хоёр араа-гол, 4 холхивч 6204, таг, жийргэвч, манжет, M8 боолт) <b>зөв дарааллаар</b> угсарч; <b>ISO 286</b> суулгацаар чангалгаа/завсрыг тооцон, холхивчийг <b>ΔT = δ/(α·d)</b>-ээр халааж суулгах, Ламегийн даралтыг үнэлэх; боолтыг <b>T = K·d·F</b>-ээр загалмайлж чангалах; щуп, индикатороор хэмжиж эзлэхүүний ашигт үйлийг <b>η_v</b> тооцох.",
    kit: ["Араат насосны иж бүрдэл (m = 4, z = 14, b = 25)", "Холхивч 6204 × 4, цаасан жийргэвч, манжет 20×35×7", "Индукцийн халаагуур", "Моментийн түлхүүр", "Щуп 0.01–0.30 мм", "Индикатор 0.01 мм, соронзон суурь"],
    theory: "<p><b>Суулгац (ISO 286-2):</b> Ø20 гол IT5 (g5…p5), Ø47 их биеийн нүх IT7 (G7…P7); холхивч ISO 492 энгийн анги: d 0/−10, D 0/−11 мкм. Дотор цагираг эргэх ачаалалтай тул голд <b>чангалгаатай</b> (j5/k5, хүнд ачаалалд m5), гадна цагираг их биед <b>завсартай/шилжилтийн</b> (H7/J7). Хэт чангалгаа нь холхивчийн радиал завсрыг C<sub>r</sub> ≈ C₀ − 0.6δ<sub>дотор</sub> − 0.5δ<sub>гадна</sub> болгож багасгана (C₀ — ISO 5753: CN 5–20, C3 13–28 мкм; чангалгаатай суулгацад C3; коэффициент нь гадаргуу тэгшрэлт ба цагирагийн тэлэлтийг тооцсон сургалтын утга); сөрөг бол холхивч халж гацна.</p>" +
      "<p><b>Халааж суулгах:</b> шаардлагатай тэлэлт δ + (3…5) мкм ⇒ ΔT = (δ + 3 мкм)/(α·d), α = 11.5·10⁻⁶ 1/K; холхивчийг 120–125 °C-аас дээш халаахгүй. <b>Ламегийн даралт</b> (бүтэн гол, цагирагийн гадна Ø ≈ 26): p = δ·E / (d·[(1 − ν) + (D₀² + d²)/(D₀² − d²) + ν]); хүйтнээр шахах хүч F ≈ μ·p·π·d·B.</p>" +
      "<p><b>Боолт (ISO 898-1, VDI 2230):</b> M8 8.8: A<sub>s</sub> = 36.6 мм², R<sub>p0.2</sub> = 640 МПа; зорилт F = 0.7·R<sub>p</sub>·A<sub>s</sub> ≈ 16.4 кН; момент T = K·d·F (K: хуурай ≈ 0.20, тос ≈ 0.15, MoS₂ ≈ 0.12). Боолт бүрийг чангалахад ойрын боолтуудын хүч уян харилцан нөлөөгөөр буурна (ΔF<sub>i</sub> ∝ ΔF<sub>j</sub>); загалмай дараалал ба 30 % → 70 % → 100 % үе шат тархалтыг багасгана.</p>" +
      "<p><b>Эзлэхүүний ашигт үйл:</b> V = 2π·m²·z·b ≈ 35.2 см³/эрг; торцын завсраар алдагдал Q ≈ Φ·Δp·h³/(12μ) (Φ ≈ 6 — сургалтын утга), h — нэг талын завсар; η<sub>v</sub> = 1 − Q<sub>алд</sub>/Q<sub>th</sub>. Завсрыг 2 дахин ихэсгэвэл алдагдал 8 дахин өснө.</p>",
    safety: "Халаасан холхивчийг халуунд тэсвэртэй бээлийтэй барина; холхивчийг гадна цагирагаар цохиж/шахаж голд суулгахгүй (замын гэмтэл); индукцийн халаагуурын дараа соронзгүйжүүлнэ; боолтыг моментийн түлхүүрээр, дарааллын дагуу; насосыг туршихын өмнө шингэнээр дүүргэж, эргэлтийн чиглэлийг шалгана.",
    steps: ["Голын ба их биеийн хүлцлийг сонгоно", "Холхивчийг халааж гол дээр суулгана", "Тагнууд, араануудыг дарааллаар угсарна", "Боолтыг загалмайлж моментоор чангална", "Щуп, индикатороор хэмжинэ", "Насосыг туршиж η_v үнэлнэ"],
    params: [
      { k: "part", n: "Ажилбар (эд анги)", opts: Object.entries(AOPS), v: "brg" },
      { k: "sh", n: "Голын хүлцэл (Ø20)", opts: Object.keys(SHF).map((k) => [k, `${k}: ${SHF[k][0] > 0 ? "+" : ""}${SHF[k][0]}/${SHF[k][1] > 0 ? "+" : ""}${SHF[k][1]} мкм`]), v: "h5" },
      { k: "hb", n: "Их биеийн нүхний хүлцэл (Ø47)", opts: Object.keys(HOL).map((k) => [k, `${k}: ${HOL[k][0] > 0 ? "+" : ""}${HOL[k][0]}/${HOL[k][1] > 0 ? "+" : ""}${HOL[k][1]} мкм`]), v: "H7" },
      { k: "cg", n: "Холхивчийн радиал завсрын бүлэг (ISO 5753)", opts: [["CN", "CN — энгийн (5–20 мкм)"], ["C3", "C3 — их (13–28 мкм)"]], v: "CN" },
      { k: "ht", n: "Холхивчийн халаалтын температур", u: "°C", min: 20, max: 160, step: 5, v: 20 },
      { k: "gk", n: "Тагны жийргэвч", opts: [["0", "Шингэн жийргэвч (≈0)"], ["0.05", "Цаасан 0.05 мм"], ["0.1", "Цаасан 0.10 мм"], ["0.2", "Цаасан 0.20 мм"]], v: "0.1" },
      { k: "bk", n: "Боолтын тосолгоо (K)", opts: [["0.2", "Хуурай (K ≈ 0.20)"], ["0.15", "Тостой (K ≈ 0.15)"], ["0.12", "MoS₂ зуурмаг (K ≈ 0.12)"]], v: "0.2" },
      { k: "bt", n: "Чангалах момент T", u: "Н·м", min: 5, max: 40, step: 0.5, v: 15 },
      { k: "bo", n: "Чангалах дараалал", opts: [["cross", "Загалмай 1-4-2-5-3-6"], ["seq", "Дараалан 1-2-3-4-5-6"]], v: "seq" },
      { k: "bp", n: "Үе шат", opts: [["1", "1 үе (100 %)"], ["2", "2 үе (50 → 100 %)"], ["3", "3 үе (30 → 70 → 100 %)"]], v: "1" },
      { k: "ex", n: "Задалсан харагдац", u: "", min: 0, max: 1, step: 0.05, v: 0 },
    ],
    actions: [{ k: "inst", n: "Сонгосон ажилбарыг хийх", icon: "check", pri: true }, { k: "feel", n: "Щупаар хэмжих", icon: "search" }, { k: "dial", n: "Индикатороор хэмжих", icon: "timer" }, { k: "test", n: "Насосыг турших", icon: "play" }, { k: "dis", n: "Задлах (шинэ иж бүрдэл)", icon: "reset" }],
    chart: { x: "Боолт (дугаар)", y: "Чангалалтын хүч F, кН", type: "line", series: [{ n: "F", c: "#16a34a" }] },
    cols: ["Гол", "Их бие", "δ дотор, мкм", "δ гадна, мкм", "C_r min, мкм", "T халаалт, °C", "F min/max, кН", "Торцын завсар, мм", "η_v, %", "Оноо"],
    view: { pos: [0.4, 8.6, 14.2], target: [0.4, 3.1, 0] },
    reset() { seed = newSeed(); R1 = rng(seed); draw(); done = {}; errs = 0; res = {}; testT = 0; parts.forEach((p) => { p.on = false; p.t = 0; }); boltM.forEach((m) => m.color.copy(X.col("#334155"))); X.bars(null); X.chartCfg({ x: "Боолт (дугаар)", y: "Чангалалтын хүч F, кН", lines: [{ y: FT8, n: "Зорилт", c: "#16a34a" }] }); X.bars(BOLTS.map((_, i) => [`${i + 1}`, 0])); pickOp("brg"); X.result(null); },
    onParam(k) { if (k === "part") { sel = AOPS[P.part] ? P.part : "brg"; highlight(); } else if (k === "ht") { flash = 0.8; } },
    onAction(k) {
      if (k === "inst") install(AOPS[P.part] ? P.part : sel);
      else if (k === "feel") feeler(); else if (k === "dial") dialI(); else if (k === "test") test();
      else if (k === "dis") { I.reset(); X.note("Шинэ иж бүрдэл — бүх эд анги задгай"); }
    },
    tick(dt) {
      const ex = num(P.ex, 0, 0, 1);
      for (const p of parts) { const g = p.g, h = p.home, a = p.asm; if (!p.on) { g.position.set(h[0], h[1], h[2]); continue; } if (p.t < 1) p.t = Math.min(1, p.t + dt / 0.7); const e = ease(p.t);
        g.position.set(lerp(h[0], lerp(a[0], h[0], ex), e), lerp(h[1], lerp(a[1], h[1], ex), e), lerp(h[2], lerp(a[2], h[2], ex), e)); }
      gk.g.visible = P.gk !== "0";
      for (let k = 0; k < 4; k++) { const b = brgM[k]; if (done.brg) { const gp = k < 2 ? g1.g.position : g2.g.position; b.position.set(gp.x, gp.y, gp.z + (k % 2 ? 20 : -20)); } else { const h = brgHome(k); b.position.set(h[0], h[1], h[2]); } }
      if (testT > 0) { testT -= dt; spin += dt * 9; g1.g.children[0].rotation.z = spin; g2.g.children[0].rotation.z = -spin; }
      flash = Math.max(0, flash - dt); hcM.emissiveIntensity = flash > 0 ? clamp((+P.ht - 20) / 100, 0.1, 1.6) : 0;
    },
    read() {
      const dl = U ? U.k.map((u) => dIn(P.sh, u)) : [0], dO = U ? U.k.map((u) => dOut(P.hb, u)) : [0], need = Math.max(...dl) > 0 ? 20 + (Math.max(...dl) + 3) / 1000 / (ALPHA * 20) : 20, Fth = num(P.bt, 15) / ((+P.bk || 0.2) * 0.008);
      return [["Ажилбар", AOPS[sel] ? AOPS[sel].split(" (")[0] : "—", ""], ["Гүйцэтгэсэн", `${Object.keys(done).length}/7`, ""], ["δ дотор (сонголт)", `${nf(Math.min(...dl), 0)}…${nf(Math.max(...dl), 0)}`, "мкм"], ["δ гадна (сонголт)", `${nf(Math.min(...dO), 0)}…${nf(Math.max(...dO), 0)}`, "мкм"], ["Шаардлагатай T", nf(need, 0), "°C"],
        ["F = T/(K·d)", nf(Fth / 1000, 1), "кН"], ["Торцын завсар", nf(endGap(), 3), "мм"], ["η_v (тооцоо)", nf(etaV(endGap()).eta * 100, 1), "%"], ["Дарааллын алдаа", String(errs), ""]];
    },
    snap: () => ({ seed, done: Object.keys(done), errs, res: { brgT: res.brg?.Tt, brgC: res.brg?.cls, cg: res.brg?.cg, outC: res.out?.cls, bolt: res.bolt ? { T: res.bolt.T, K: res.bolt.K, ord: res.bolt.ord, np: res.bolt.np } : null } }),
    load(s) {
      if (!s) return; seed = num(s.seed, seed) >>> 0; R1 = rng(seed); draw(); done = {}; res = {}; errs = num(s.errs, 0, 0, 99) | 0; parts.forEach((p) => { p.on = false; p.t = 1; });
      const list = Array.isArray(s.done) ? s.done.filter((q) => AOPS[q]) : [], r = s.res || {}, keep = ["sh", "cg", "hb", "ht", "bt", "bk", "bo", "bp"].map((k) => [k, P[k]]);
      if (r.brgC && SHF[r.brgC]) X.setParam("sh", r.brgC); if (r.cg) X.setParam("cg", r.cg === "C3" ? "C3" : "CN"); if (r.brgT != null) X.setParam("ht", num(r.brgT, 20, 20, 200)); if (r.outC && HOL[r.outC]) X.setParam("hb", r.outC);
      if (r.bolt) { X.setParam("bt", num(r.bolt.T, 15, 1, 80)); X.setParam("bk", String(r.bolt.K)); X.setParam("bo", r.bolt.ord === "cross" ? "cross" : "seq"); X.setParam("bp", String(clamp(num(r.bolt.np, 1) | 0, 1, 3))); }
      for (const op of Object.keys(AOPS)) if (list.includes(op)) { const e0 = errs; install(op); errs = e0; }
      parts.forEach((p) => { if (p.on) p.t = 1; }); keep.forEach(([k, v]) => X.setParam(k, v)); highlight();
    },
    dispose() { boltM.forEach((m) => m.dispose()); hcM.dispose(); },
  };
  shadow(pg);
  return I;
};

L.sim("mtech", (X, mode, sub) => (MT[mode] || MT.cad)(X, sub));
})();
