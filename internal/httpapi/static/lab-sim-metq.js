/* surgalt.mn — лабораторийн хөдөлгүүр «metq»: металлын шинжилгээ, механик шинж чанар (их сургуулийн металлурги, материал судлалын түвшин).
   lattice — BCC/FCC/HCP нэгж эс ба 5×5×5 талст: CN, APF, ρ = nA/(V_c·N_A), Миллер(–Браве)-ийн хавтгай (hkl), d_hkl, хавтгайн нягт,
             гулсалтын 12 систем, Шмидийн фактор m = cosφ·cosλ, τ_c → σ_y, ирмэгийн дислокацийн гулсалт (Пайерлс–Набарро), Бейний α ↔ γ
   hard    — Роквелл (HRC, HRA, HRB; ISO 6508-1) ба Викерс (HV10, HV1, HV0.5; ISO 6507-1): урьдчилсан/үндсэн ачаа, HR = N − h/S,
             HV = 0.1891·F/d², ул мөрийн зай ба ирмэгийн шаардлага, цементацилсан давхаргын бичил хатуулгийн профиль → CHD (550 HV1, ISO 2639),
             ISO 18265 хөрвүүлэлт
   flow    — универсал машинд цилиндр шахах (тосолгоо, торхжилт, Эбрахими–Нажафизадегийн m-фактор, Авитцурын засвар) ба суналтын дээж
             (экстензометр, лазер микрометр, Бриджмэний засвар): жинхэнэ σ–ε, Холломон σ = K·εⁿ (lg–lg тохируулга), Консидерийн ε_u = n,
             хүйтэн суулгалтын хүч (M10 боолтын толгой, Авитцур), багцын хэлбэлзэлтэй K, n
   phase   — оч-ялгаралтын спектрометр (OES, ASTM E415/E1086): өнгөлөх, Ar цэвэрлэгээ (VUV шугам), оч, R = I_x/I_Fe → калибровк (BEC,
             өөрөө шингээлт), 2 цэгийн стандартчилал, программын муж, давталт, EN маркийн хүснэгттэй тулгах; Fe–Fe₃C, Pb–Sn, Cu–Ni диаграмм,
             хөшүүргийн дүрэм, тигелийн хөргөлтийн муруй (энтальпийн арга, термопарын инерц; тавцан ба хугарал)
   fail    — фрактографи (гол — ядаргаа, боолт — устөрөгчийн хэврэгшил, хавтан — зүсэлт/шеврон, тээглүүр — аяга–конус): өндрийн зурагтай
             шейдер (макро) ба SEM шейдер (зурвас, хонхорхой, голын хээ, ширхэг хоорондын), эх үүсвэр заах; CT дээж (ASTM E647/E399):
             a–N, секант da/dN–ΔK, Пэрисийн C, m, ΔK_th, Уолкерийн R, K_Q/K_IC, элементийн a_c, үлдэх цикл (интеграл), K_ISCC
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (жижиг дээжийг масштабтай). Кадр бүрд геометр, материал үүсгэхгүй; канвасыг
   өөрчлөгдсөн үед ≤ 10 Гц; санамсаргүй тоо — seed-тэй mulberry32 (snap()-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
// хамтрагчийн snap-аас ирсэн объект: жишээнд (d) тоо байсан талбарыг finite тоо, boolean-ыг !! болгоно
const numK = (t, d) => { for (const k in d) if (typeof d[k] === "number") t[k] = fin(+t[k], d[k]); else if (typeof d[k] === "boolean") t[k] = !!t[k]; return t; };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const sci = (v, d = 2) => { if (!Number.isFinite(v) || v <= 0) return "—"; const e = Math.floor(Math.log10(v)); return `${(v / 10 ** e).toFixed(d)}·10${String(e).replace("-", "⁻").replace(/\d/g, (c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[c])}`; };
const lg = (v) => Math.log10(Math.max(v, 1e-30));
const LOW = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const basic = (X, hex, o = {}) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, side: T.DoubleSide, depthWrite: o.op == null, toneMapped: false });
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh && !m.material.isShaderMaterial) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const setS = (scr, lines) => { const key = [].concat(lines).join("|"); if (scr._s !== key) { scr._s = key; scr.set(lines); } };
const drawKey = (scr, k) => (scr._k === k ? false : ((scr._k = k), true));
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
// (x, y) хүснэгтээр шугаман интерполяц (x өсөх дараалалтай)
function tab(tb, x) { if (x <= tb[0][0]) return tb[0][1]; for (let i = 1; i < tb.length; i++) if (x <= tb[i][0]) { const a = tb[i - 1], b = tb[i]; return lerp(a[1], b[1], (x - a[0]) / ((b[0] - a[0]) || 1)); } return tb[tb.length - 1][1]; }
function erfc(x) { const z = Math.abs(x), t = 1 / (1 + 0.5 * z), r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return x >= 0 ? r : 2 - r; }
// вектор (массив) — зөвхөн параметр өөрчлөгдөхөд ашиглана
const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vlen = (a) => Math.hypot(a[0], a[1], a[2]);
const vsc = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vnorm = (a) => vsc(a, 1 / (vlen(a) || 1));
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; };
const _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _v = T ? new T.Vector3() : null, _s = T ? new T.Vector3() : null, _c = T ? new T.Color() : null, UP = T ? new T.Vector3(0, 1, 0) : null;

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, logx, logy, xl, yl, lines, fs, bg}) — канвас дээрх жижиг график
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b;
  const fy = o.logy ? lg : (v) => v, fx = o.logx ? lg : (v) => v, fg = o.fg || "#475569";
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, A = fx(xa), B = fx(xb), C = fy(ya), D = fy(yb);
  const sx = (v) => X0 + (fx(v) - A) / (B - A) * pw, sy = (v) => Y0 + ph - (fy(v) - C) / (D - C) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = o.grid || "#e2e8f0"; c.font = F(fs, 600);
  const dec = (a, bb) => [1e-9, 1e-8, 1e-7, 1e-6, 1e-5, 1e-4, 0.001, 0.01, 0.1, 1, 10, 100, 1000, 1e4, 1e5, 1e6, 1e7].filter((v) => v >= a * 0.999 && v <= bb * 1.001);
  const xt = o.xt || (o.logx ? dec(xa, xb) : ticks(xa, xb, o.nx || 5)), yt = o.yt || (o.logy ? dec(ya, yb) : ticks(ya, yb, o.ny || 4));
  const lab = (v, lgd) => (lgd && (Math.abs(v) >= 1e4 || (Math.abs(v) < 0.01 && v !== 0)) ? "10" + String(Math.round(Math.log10(Math.abs(v)))).replace("-", "⁻").replace(/\d/g, (q) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[q]) : String(v));
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = fg; c.fillText(lab(v, o.logy), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = fg; c.fillText(lab(v, o.logx), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let on = false; for (const p of s.pts) { if (!Number.isFinite(p[1]) || !Number.isFinite(p[0])) { on = false; continue; } const X1 = sx(p[0]), Y1 = sy(p[1]); if (on) c.lineTo(X1, Y1); else c.moveTo(X1, Y1); on = true; } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { if (!Number.isFinite(p[1])) continue; c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 6 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.95, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top", halo: o.bg || "#ffffff" });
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
// y∈[0,1] геометртэй мешийг a → b хооронд байрлуулна (босоо цилиндр)
function seg(m, a, b) { _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = _v.length() || 1e-6; m.position.set(a[0], a[1], a[2]); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _v.divideScalar(len)); return m; }
const rodGeo = (r, seg0 = 10) => { const g = new T.CylinderGeometry(r, r, 1, seg0, 1); g.translate(0, 0.5, 0); return g; };
// сум (+y чиглэлтэй, суурь эх цэг дээр): {g, set(урт)}
function arrow(X, c = "#dc2626", r = 0.05) {
  const g = new T.Group(), m = typeof c === "string" ? X.mat(c, { r: 0.4 }) : c;
  const sh = new T.Mesh(rodGeo(r), m); g.add(sh);
  const hd = new T.Mesh(new T.ConeGeometry(r * 2.4, r * 6, 14), m); g.add(hd);
  return { g, set(len) { const l = Math.max(0.02, len); sh.scale.y = Math.max(0.001, l - r * 6); hd.position.y = Math.max(0, l - r * 3); g.visible = len > 0.01; } };
}
// гүдгэр олон талст (оройнууд V, ирмэгүүд E) ба хавтгай n·r = c-ийн огтлол → тойруулан эрэмбэлсэн цэгүүд
function cutPoly(V, E, n, c) {
  const pts = [], add = (p) => { for (const q of pts) if (Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) + Math.abs(q[2] - p[2]) < 1e-7) return; pts.push(p); };
  const tol = 1e-9 * (vlen(n) || 1);
  for (const [i, j] of E) {
    const a = V[i], b = V[j], sa = vdot(n, a) - c, sb = vdot(n, b) - c;
    if (Math.abs(sa) < tol) add(a.slice()); if (Math.abs(sb) < tol) add(b.slice());
    if (sa * sb < 0 && Math.abs(sa) >= tol && Math.abs(sb) >= tol) { const t = sa / (sa - sb); add([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); }
  }
  if (pts.length < 3) return [];
  const cen = vsc(pts.reduce((s, p) => vadd(s, p), [0, 0, 0]), 1 / pts.length), nn = vnorm(n);
  const u = vnorm(Math.abs(nn[0]) < 0.9 ? vcross(nn, [1, 0, 0]) : vcross(nn, [0, 1, 0])), w = vcross(nn, u);
  const ang = (p) => { const d = vsub(p, cen); return Math.atan2(vdot(d, w), vdot(d, u)); };
  return pts.map((p) => [ang(p), p]).sort((a, b) => a[0] - b[0]).map((q) => q[1]);
}
const polyArea = (pts) => { let s = [0, 0, 0]; for (let i = 1; i + 1 < pts.length; i++) s = vadd(s, vcross(vsub(pts[i], pts[0]), vsub(pts[i + 1], pts[0]))); return vlen(s) / 2; };
// олон өнцөгтийн меш (сэнсэн гурвалжин, урьдчилан нөөцөлсөн буфер): set([[полигон], …])
function polyMesh(mat, nPoly = 1, cap = 8) {
  const geo = new T.BufferGeometry(), pos = new Float32Array(nPoly * (cap - 2) * 9), at = new T.BufferAttribute(pos, 3);
  at.setUsage(T.DynamicDrawUsage); geo.setAttribute("position", at); geo.setDrawRange(0, 0);
  const mesh = new T.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 4;
  return { mesh, set(list) {
    let k = 0;
    for (const pts of list.slice(0, nPoly)) for (let i = 1; i + 1 < pts.length && i <= cap - 2; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) { pos[k++] = p[0]; pos[k++] = p[1]; pos[k++] = p[2]; }
    at.needsUpdate = true; geo.setDrawRange(0, k / 3); } };
}
// хэрчмүүдийн шугам (урьдчилан нөөцөлсөн): set([[a, b], …])
function segLines(X, hex, cap) {
  const geo = new T.BufferGeometry(), pos = new Float32Array(cap * 6), at = new T.BufferAttribute(pos, 3);
  at.setUsage(T.DynamicDrawUsage); geo.setAttribute("position", at); geo.setDrawRange(0, 0);
  const line = new T.LineSegments(geo, new T.LineBasicMaterial({ color: X.col(hex), transparent: true, opacity: 0.9 })); line.frustumCulled = false;
  return { line, pos, at, set(list) { let k = 0; for (const [a, b] of list.slice(0, cap)) { pos[k++] = a[0]; pos[k++] = a[1]; pos[k++] = a[2]; pos[k++] = b[0]; pos[k++] = b[1]; pos[k++] = b[2]; } at.needsUpdate = true; geo.setDrawRange(0, k / 3); } };
}
// Миллерийн индекс: сөрөг тоог дээрээ зураастай (1̄)
const mi = (a) => a.map((n) => (n < 0 ? `${-n}̄` : String(n))).join("");

/* ---------- шейдер (GLSL ES 1.0): шуугиан, бөөмс ---------- */
const NZ = "float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}" +
  "float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hh(i),hh(i+vec2(1.0,0.0)),f.x),mix(hh(i+vec2(0.0,1.0)),hh(i+vec2(1.0,1.0)),f.x),f.y);}" +
  "float fbm(vec2 p){float s=0.0,a=0.5;for(int i=0;i<4;i++){s+=a*vn(p);p*=2.03;a*=0.5;}return s;}" +
  "vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}" +
  "vec3 vor(vec2 p){vec2 i=floor(p),f=fract(p);float d1=8.0,d2=8.0;vec2 id=vec2(0.0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 o=h2(i+g);vec2 r=g+o-f;float d=dot(r,r);if(d<d1){d2=d1;d1=d;id=i+g;}else if(d<d2){d2=d;}}return vec3(sqrt(d1),sqrt(d2),hh(id));}";
const PV = "attribute float aSz;attribute vec4 aCol;uniform float uPx;varying vec4 vC;void main(){vC=aCol;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=aSz*uPx/max(0.2,-mv.z);gl_Position=projectionMatrix*mv;}";
const PF = "varying vec4 vC;void main(){vec2 d=gl_PointCoord-0.5;float r=dot(d,d)*4.0;if(r>1.0)discard;gl_FragColor=vec4(vC.rgb,vC.a*(1.0-r));}";
// pfx(X, n, {add, col(u, kind, out4), grow, parent}) — нэг Points-оор оч, утаа (кадр бүрд шинэ массив үүсгэхгүй)
function pfx(X, n, o = {}) {
  const geo = new T.BufferGeometry(), P = new Float32Array(n * 3), C = new Float32Array(n * 4), Z = new Float32Array(n);
  const aP = new T.BufferAttribute(P, 3), aC = new T.BufferAttribute(C, 4), aZ = new T.BufferAttribute(Z, 1);
  [aP, aC, aZ].forEach((a) => a.setUsage(T.DynamicDrawUsage));
  geo.setAttribute("position", aP); geo.setAttribute("aCol", aC); geo.setAttribute("aSz", aZ);
  const mat = new T.ShaderMaterial({ uniforms: { uPx: { value: 500 } }, vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false, blending: o.add === false ? T.NormalBlending : T.AdditiveBlending });
  const pts = new T.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = o.ro ?? 6; (o.parent || X.g).add(pts);
  const V = new Float32Array(n * 3), age = new Float32Array(n), life = new Float32Array(n), s0 = new Float32Array(n), K = new Uint8Array(n), out = [0, 0, 0, 0];
  const col = o.col || ((u, k, q) => { q[0] = 1; q[1] = 0.9 - u * 0.6; q[2] = 0.45 - u * 0.45; q[3] = 1 - u; });
  let head = 0, live = 0, pxT = 0;
  return { pts, n,
    emit(x, y, z, vx, vy, vz, lf, sz, k = 0) { const i = head, j = i * 3; head = (head + 1) % n; P[j] = x; P[j + 1] = y; P[j + 2] = z; V[j] = vx; V[j + 1] = vy; V[j + 2] = vz; age[i] = 0; life[i] = lf; s0[i] = sz; K[i] = k; },
    step(dt, g = 0, drag = 0) {
      if ((pxT -= dt) <= 0) { pxT = 0.5; const s = X.size(); mat.uniforms.uPx.value = s.h * Math.min(devicePixelRatio || 1, 2) / (2 * Math.tan((X.fov || 40) * D2R / 2)); }
      live = 0; const dm = Math.max(0, 1 - drag * dt);
      for (let i = 0; i < n; i++) {
        if (life[i] <= 0) { Z[i] = 0; continue; }
        age[i] += dt; if (age[i] >= life[i]) { life[i] = 0; Z[i] = 0; continue; }
        live++; const j = i * 3; V[j + 1] -= g * dt; V[j] *= dm; V[j + 1] *= dm; V[j + 2] *= dm;
        P[j] += V[j] * dt; P[j + 1] += V[j + 1] * dt; P[j + 2] += V[j + 2] * dt;
        const u = age[i] / life[i]; col(u, K[i], out); C[i * 4] = out[0]; C[i * 4 + 1] = out[1]; C[i * 4 + 2] = out[2]; C[i * 4 + 3] = out[3];
        Z[i] = s0[i] * (o.grow ? 1 + u * o.grow : 1 - u * 0.4);
      }
      aP.needsUpdate = aC.needsUpdate = aZ.needsUpdate = true;
    },
    clear() { life.fill(0); Z.fill(0); aZ.needsUpdate = true; },
    get live() { return live; } };
}

const M = {};

/* ======================= lattice — талст тор, Миллерийн индекс, гулсалтын систем, Шмид, дислокаци ======================= */
M.lattice = (X) => {
  const P = X.p, NA = 6.02214076e23, S3 = Math.sqrt(3), AA = 0.2904, AG = 0.3647;   // α ба γ төмрийн торын параметр 912 °C-д, нм
  // tc — гулсалтын критик тангенциал хүчдэл (нэг талст, 20 °C, МПа; HCP-д [суурь, призм, пирамид ⟨c+a⟩]) — сургалтын утга
  const MET = {
    fea: { n: "α-Fe — феррит (20 °C)", s: "α-Fe", st: "bcc", a: 0.28665, A: 55.845, rho: 7.874, tc: [30], G: 82, nu: 0.29, col: "#9ca3af" },
    mo: { n: "Mo — молибден", s: "Mo", st: "bcc", a: 0.3147, A: 95.95, rho: 10.28, tc: [70], G: 126, nu: 0.31, col: "#a8a29e" },
    cu: { n: "Cu — зэс", s: "Cu", st: "fcc", a: 0.36149, A: 63.546, rho: 8.96, tc: [0.64], G: 48, nu: 0.34, col: "#d0895a" },
    al: { n: "Al — хөнгөн цагаан", s: "Al", st: "fcc", a: 0.40495, A: 26.982, rho: 2.699, tc: [0.79], G: 26, nu: 0.35, col: "#cbd5e1" },
    ni: { n: "Ni — никель", s: "Ni", st: "fcc", a: 0.3524, A: 58.693, rho: 8.908, tc: [5.7], G: 76, nu: 0.31, col: "#c9c3a0" },
    feg: { n: "γ-Fe — аустенит (912 °C)", s: "γ-Fe", st: "fcc", a: AG, A: 55.845, rho: 7.65, tc: [8], G: 50, nu: 0.3, col: "#f59e6b" },
    mg: { n: "Mg — магни", s: "Mg", st: "hcp", a: 0.32094, c: 0.52107, A: 24.305, rho: 1.738, tc: [0.6, 39, 40], G: 17, nu: 0.29, col: "#e5e7eb" },
    ti: { n: "α-Ti — титан (CP)", s: "α-Ti", st: "hcp", a: 0.29508, c: 0.46855, A: 47.867, rho: 4.506, tc: [70, 50, 200], G: 44, nu: 0.32, col: "#a3a3a3" },
    zn: { n: "Zn — цайр", s: "Zn", st: "hcp", a: 0.26649, c: 0.49468, A: 65.38, rho: 7.134, tc: [0.3, 12, 20], G: 43, nu: 0.25, col: "#b6c2cf" },
  };
  const ST = {
    bcc: { n: "BCC — биеэрээ төвлөрсөн куб", cn: 8, b: [[0, 0, 0], [0.5, 0.5, 0.5]], cen: [[0.5, 0.5, 0.5]], rh: (m) => m.a * S3 / 4 },
    fcc: { n: "FCC — талсаараа төвлөрсөн куб", cn: 12, b: [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]], cen: [[0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]], rh: (m) => m.a * Math.SQRT2 / 4 },
    hcp: { n: "HCP — нягт савлагдсан зургаан өнцөгт", cn: 12, b: [[0, 0, 0], [1 / 3, 2 / 3, 0.5]], cen: [], rh: (m) => m.a / 2 } };
  // гулсалтын 12 систем: [хавтгай, чиглэл]; HCP — Миллер–Бравегийн 4 индекс
  const SL = {
    fcc: [[[1, 1, 1], [0, 1, -1]], [[1, 1, 1], [1, 0, -1]], [[1, 1, 1], [1, -1, 0]], [[-1, 1, 1], [0, 1, -1]], [[-1, 1, 1], [1, 0, 1]], [[-1, 1, 1], [1, 1, 0]],
      [[1, -1, 1], [0, 1, 1]], [[1, -1, 1], [1, 0, -1]], [[1, -1, 1], [1, 1, 0]], [[1, 1, -1], [0, 1, 1]], [[1, 1, -1], [1, 0, 1]], [[1, 1, -1], [1, -1, 0]]],
    bcc: [[[0, 1, 1], [1, 1, -1]], [[0, 1, 1], [1, -1, 1]], [[0, 1, -1], [1, 1, 1]], [[0, 1, -1], [-1, 1, 1]], [[1, 0, 1], [1, 1, -1]], [[1, 0, 1], [-1, 1, 1]],
      [[1, 0, -1], [1, 1, 1]], [[1, 0, -1], [1, -1, 1]], [[1, 1, 0], [1, -1, 1]], [[1, 1, 0], [-1, 1, 1]], [[1, -1, 0], [1, 1, 1]], [[1, -1, 0], [1, 1, -1]]],
    hcp: [[[0, 0, 0, 1], [2, -1, -1, 0]], [[0, 0, 0, 1], [-1, 2, -1, 0]], [[0, 0, 0, 1], [-1, -1, 2, 0]], [[1, 0, -1, 0], [-1, 2, -1, 0]], [[0, 1, -1, 0], [2, -1, -1, 0]], [[-1, 1, 0, 0], [1, 1, -2, 0]],
      [[1, 1, -2, 2], [-1, -1, 2, 3]], [[-1, 2, -1, 2], [1, -2, 1, 3]], [[-2, 1, 1, 2], [2, -1, -1, 3]], [[-1, -1, 2, 2], [1, 1, -2, 3]], [[1, -2, 1, 2], [-1, 2, -1, 3]], [[2, -1, -1, 2], [-2, 1, 1, 3]]] };
  const FAM = { fcc: ["{111}⟨11̄0⟩"], bcc: ["{110}⟨111⟩"], hcp: ["суурь (0001)⟨112̄0⟩", "призм {101̄0}⟨112̄0⟩", "пирамид {112̄2}⟨112̄3⟩"] };
  const FCOL = ["#f59e0b", "#2563eb", "#16a34a"];
  const AX = { free: null, "001": [0, 0], "011": [45, 90], "111": [54.74, 45], "123": [36.7, 63.43], "012": [26.57, 90] };

  /* ---- кристаллографийн тооцоо ---- */
  let m = MET.cu, A = null, B = null, Vc = 0, Vat = 0, sys = [], up = null;
  const sch = { m: [], sy: [], pri: 0, min: Infinity };
  const planeG = (p) => vadd(vadd(vsc(B[0], p[0]), vsc(B[1], p[1])), vsc(B[2], p[2]));
  const dirV = (d) => vadd(vadd(vsc(A[0], d[0]), vsc(A[1], d[1])), vsc(A[2], d[2]));
  const to3p = (p) => (p.length === 4 ? [p[0], p[1], p[3]] : p), to3d = (d) => (d.length === 4 ? [d[0] - d[2], d[1] - d[2], d[3]] : d);
  // давхаргын шинж: d_hkl, атомын давхарга хоорондын бодит зай, хавтгайн нягт (атом/нм²)
  function layer(p) {
    const G = planeG(p), d = 1 / (vlen(G) || 1), g = gcd(gcd(p[0], p[1]), p[2]) || 1, r = p.map((x) => x / g), dr = 1 / (vlen(planeG(r)) || 1);
    const fr = ST[m.st].b.map((b) => { const v = r[0] * b[0] + r[1] * b[1] + r[2] * b[2]; return ((v % 1) + 1) % 1; }), on = fr.filter((v) => v < 1e-6 || v > 1 - 1e-6).length / fr.length;
    const ds = [...new Set(fr.map((v) => +(v > 1 - 1e-6 ? 0 : v).toFixed(6)))].sort((a, b) => a - b); let gap = 1; for (let i = 0; i < ds.length; i++) gap = Math.min(gap, (i + 1 < ds.length ? ds[i + 1] : 1 + ds[0]) - ds[i]);
    return { d, dr, dl: dr * gap, PD: on * dr / Vat, n: ds.length };
  }
  // чиглэлийн давтамж (Бюргерсийн вектор): хамгийн богино торын шилжүүлэлт
  function period(d) {
    const g = gcd(gcd(d[0], d[1]), d[2]) || 1, r = d.map((x) => x / g); let t = 1;
    for (const tt of [0.5, 1 / 3]) for (const c of ST[m.st].cen) if (r.every((x, i) => { const q = tt * x - c[i]; return Math.abs(q - Math.round(q)) < 1e-9; })) t = Math.min(t, tt);
    return t * vlen(dirV(r));
  }
  function setup() {
    m = MET[P.met] || MET.cu;
    A = m.st === "hcp" ? [[m.a, 0, 0], [-m.a / 2, m.a * S3 / 2, 0], [0, 0, m.c]] : [[m.a, 0, 0], [0, m.a, 0], [0, 0, m.a]];
    Vc = vdot(A[0], vcross(A[1], A[2])); B = [vsc(vcross(A[1], A[2]), 1 / Vc), vsc(vcross(A[2], A[0]), 1 / Vc), vsc(vcross(A[0], A[1]), 1 / Vc)];
    const nb = ST[m.st].b.length; Vat = Vc / nb;
    m.rh = ST[m.st].rh(m); m.apf = nb * 4 / 3 * Math.PI * m.rh ** 3 / Vc; m.rc = nb * m.A / (Vc * 1e-21 * NA);
    sys = SL[m.st].map(([pl, dr], i) => { const p3 = to3p(pl), d3 = to3d(dr), ly = layer(p3);
      return { pl, dr, p3, d3, n: vnorm(planeG(p3)), d: vnorm(dirV(d3)), fam: m.st === "hcp" ? (i < 3 ? 0 : i < 6 ? 1 : 2) : 0, b: period(d3), dl: ly.dl, PD: ly.PD }; });
    m.pdMax = Math.max(...sys.map((s) => s.PD)); if (c0c) c0c.copy(X.col(m.col));
  }
  const axis = () => { const th = (+P.th) * D2R, ph = (+P.ph) * D2R; return [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)]; };
  function schmid() {
    const t = axis(); sch.m = sys.map((s) => Math.abs(vdot(t, s.n)) * Math.abs(vdot(t, s.d)));
    sch.sy = sys.map((s, i) => (sch.m[i] > 1e-4 ? m.tc[s.fam] / sch.m[i] : Infinity)); let k = 0; sch.sy.forEach((v, i) => { if (v < sch.sy[k]) k = i; }); sch.pri = k; sch.min = sch.sy[k];
  }
  const isPri = (i) => Number.isFinite(sch.min) && sch.sy[i] <= sch.min * 1.005;
  const sel = () => sys[clamp((+P.sys || 1) - 1, 0, sys.length - 1)];
  const userP = () => { const h = Math.round(+P.h), k = Math.round(+P.k), l = Math.round(+P.l); return [h, k, l]; };
  const userLabel = () => { const [h, k, l] = userP(); return m.st === "hcp" ? `(${mi([h, k, -(h + k), l])})` : `(${mi([h, k, l])})`; };
  const sysLabel = (s) => `(${mi(s.pl)})[${mi(s.dr)}]`;
  // тэнхлэгийн ойролцоо [uvw] (куб)
  function axUVW() { const t = axis(); let best = null; for (let u = 0; u <= 6; u++) for (let v = 0; v <= 6; v++) for (let w = 0; w <= 6; w++) { if (!u && !v && !w) continue; if (gcd(gcd(u, v), w) !== 1) continue; const c = (t[0] * u + t[1] * v + t[2] * w) / Math.hypot(u, v, w), e = Math.acos(clamp(c, -1, 1)) * R2D, sc = e + 0.25 * (u + v + w); if (!best || sc < best.sc) best = { u, v, w, e, sc }; } return best; }

  /* ---- 3D: нэгж эс, 5×5×5 талст, дислокацийн загвар, Шмидийн самбар ---- */
  const UX = -5.3, UY = 2.05, UZ = 0.4, CX = -1.4, CY = 2.25, CZ = 0.2, SXc = 4.9, SYc = 1.75, SZc = 1.55, NX = 17, NY = 10, SP = 0.18;
  const W = (c) => [c[0], c[2], -c[1]];   // талстын (x, y, z) → дэлхийн (x, z, −y)
  const base1 = X.cyl(0.8, 0.9, 0.12, "#334155", { m: 0.4, r: 0.4 }); X.add(base1, UX, 0, UZ); const rod1 = X.cyl(0.05, 0.05, 0.75, "#94a3b8", { m: 0.7 }); X.add(rod1, UX, 0.12, UZ);
  X.tag(base1, "Нэгж эсийн загвар (бөмбөлөг ба ирмэг) — эргэдэг тавиур");
  const plinth = X.rbox(3.6, 0.14, 3.2, 0.05, "#1f2937", { r: 0.5 }); X.add(plinth, CX, 0, CZ); X.tag(plinth, "5×5×5 эсийн талст — сонгосон (hkl) хавтгайн бүл, суналтын тэнхлэг");
  const ucG = new T.Group(); X.add(ucG, UX, UY, UZ); const crG = new T.Group(); X.add(crG, CX, CY, CZ);
  const atM = own(X, "#ffffff", { r: 0.32, m: 0.35 }), atM2 = own(X, "#ffffff", { r: 0.4, m: 0.3 }), atM3 = own(X, "#ffffff", { r: 0.45, m: 0.2 });
  const ucA = new T.InstancedMesh(new T.SphereGeometry(1, 18, 12), atM, 17), crA = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), atM2, 666), slA = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), atM3, NX * NY);
  [ucA, crA, slA].forEach((im) => { _m4.makeScale(0, 0, 0); for (let i = 0; i < im.count; i++) { im.setMatrixAt(i, _m4); im.setColorAt(i, _c.setRGB(1, 1, 1)); } im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.castShadow = true; });
  ucG.add(ucA); crG.add(crA);
  const ucE = segLines(X, "#1e293b", 18), crE = segLines(X, "#475569", 12); ucG.add(ucE.line); crG.add(crE.line);
  const plM = basic(X, "#3b82f6", { op: 0.42 }), slM = basic(X, "#f97316", { op: 0.4 }), crPM = basic(X, "#3b82f6", { op: 0.22 });
  const ucPl = polyMesh(plM, 1, 8), ucSl = polyMesh(slM, 1, 8), crPl = polyMesh(crPM, 16, 6); ucG.add(ucPl.mesh, ucSl.mesh); crG.add(crPl.mesh);
  const bArr = arrow(X, "#ea580c", 0.04); ucG.add(bArr.g);
  const axM = X.mat("#dc2626", { r: 0.4 }), axG = new T.Group(); crG.add(axG);
  const axS = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 4.6, 10), axM); axG.add(axS);
  [-1, 1].forEach((s) => { const cn = new T.Mesh(new T.ConeGeometry(0.11, 0.32, 14), axM); cn.position.y = s * 2.45; if (s < 0) cn.rotation.z = Math.PI; axG.add(cn); });
  const ucAx = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 3.6, 8), X.mat("#ef4444", { r: 0.5, op: 0.7 })); ucG.add(ucAx);
  X.tag(axG, "Суналтын тэнхлэг σ (талстын координатаар θ, φ)");
  // дислокацийн загвар: ирмэгийн дислокаци (⊥) гулсалтын хавтгайгаар
  const slG = new T.Group(); X.add(slG, SXc, SYc, SZc); slG.add(slA);
  const slB = X.rbox(3.5, 2.3, 0.12, 0.04, "#0f172a", { r: 0.6 }); slB.position.set(0, -1.15, -0.16); slG.add(slB);
  const slP = X.box(3.6, 0.02, 0.05, "#f97316"); slP.position.set(0, -0.01, 0.0); slG.add(slP);
  const slF = X.box(0.5, 0.12, 0.5, "#334155", { m: 0.4 }); X.add(slF, SXc, 0, SZc - 0.15); const slR = X.cyl(0.05, 0.05, SYc - 1.27, "#94a3b8", { m: 0.7 }); X.add(slR, SXc, 0.12, SZc - 0.25);
  const core = new T.Group(); slG.add(core); const ckM = X.mat("#f97316", { r: 0.4 });
  const ck1 = new T.Mesh(new T.BoxGeometry(0.05, 0.3, 0.05), ckM); ck1.position.y = 0.17; const ck2 = new T.Mesh(new T.BoxGeometry(0.3, 0.05, 0.05), ckM); ck2.position.y = 0.02; core.add(ck1, ck2); core.position.z = 0.12;
  const shT = arrow(X, "#dc2626", 0.035), shB = arrow(X, "#dc2626", 0.035); shT.g.rotation.z = -Math.PI / 2; shT.g.position.set(-0.6, 1.05, 0); shB.g.rotation.z = Math.PI / 2; shB.g.position.set(0.6, -1.05, 0); slG.add(shT.g, shB.g);
  X.tag(slB, "Ирмэгийн дислокацийн загвар: гулсалтын хавтгайн (улбар шар) дээд хэсэгт нэмэлт хагас хавтгай; хөх — шахалт, улаан — суналт");
  const bd = board(X, 5.4, 2.7, { px: 1100, y: 0.9 }); X.add(bd.g, 3.0, 0, -2.6); X.tag(bd.g, "Шмидийн шинжилгээний самбар: 12 систем, m, τ_c, σ_y ба стереографийн гурвалжин");
  X.label("Нэгж эс", [UX, 3.55, UZ]); X.label("5×5×5 талст", [CX, 4.55, CZ]); X.label("Дислокаци ⊥", [SXc, SYc + 1.3, SZc]);
  const lbl = X.label("", [CX, 5.05, CZ], { cls: "big" }), slLbl = X.label("", [SXc, SYc - 1.45, SZc + 0.3]);

  /* ---- төлөв ---- */
  let S = null, u0 = { s: 1, o: [0, 0, 0] }, c0 = { s: 1, o: [0, 0, 0] }, crPos = [], crN = 0, slX = new Float32Array(NX * NY), slY = new Float32Array(NX * NY), dirty = true;
  const fresh = () => ({ okRho: 0, okCP: 0, okSys: 0, okGlide: 0, okBain: 0, sch: 0, bain: null, dx: -9, run: 0, steps: 0, vel: 0 });
  const gT = gate(10);
  const L0 = () => SP * (NX - 1) / 2 + 3 * SP;   // дислокацийн эхлэл/төгсгөлийн зай
  const bainP = () => { const u = S.bain ? ease(S.bain.u) : 0; return { at: lerp(AG / Math.SQRT2, AA, u), ct: lerp(AG, AA, u), u }; };
  function cellGeo() {   // нэгж эсийн оройнууд, ирмэгүүд, атомууд (талстын декартын, нм)
    if (S.bain) { const { at, ct } = bainP(), V = []; for (let k = 0; k < 8; k++) V.push([(k & 1) * at, ((k >> 1) & 1) * at, ((k >> 2) & 1) * ct]);
      return { V, E: [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], at: V.concat([[at / 2, at / 2, ct / 2]]), cen: [at / 2, at / 2, ct / 2], s: 2.2 / 0.31 }; }
    if (m.st === "hcp") { const a = m.a, c = m.c, V = [], at = [];
      for (let z = 0; z < 2; z++) for (let i = 0; i < 6; i++) V.push([a * Math.cos(i * Math.PI / 3), a * Math.sin(i * Math.PI / 3), z * c]);
      const E = []; for (let i = 0; i < 6; i++) { E.push([i, (i + 1) % 6], [6 + i, 6 + (i + 1) % 6], [i, 6 + i]); }
      V.forEach((v) => at.push(v)); at.push([0, 0, 0], [0, 0, c]); for (let i = 0; i < 3; i++) { const ph = (90 + 120 * i) * D2R; at.push([a / S3 * Math.cos(ph), a / S3 * Math.sin(ph), c / 2]); }
      return { V, E, at, cen: [0, 0, c / 2], s: 1.2 / a }; }
    const a = m.a, V = [], at = []; for (let k = 0; k < 8; k++) V.push([(k & 1) * a, ((k >> 1) & 1) * a, ((k >> 2) & 1) * a]);
    for (let i = 0; i <= 1; i++) for (let j = 0; j <= 1; j++) for (let k = 0; k <= 1; k++) for (const b of ST[m.st].b) { const f = [i + b[0], j + b[1], k + b[2]]; if (f.every((x) => x <= 1 + 1e-9)) at.push(dirV(f)); }
    return { V, E: [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], at, cen: [a / 2, a / 2, a / 2], s: 2.2 / a };
  }
  // хавтгайн бүлээс эсийг хамгийн их талбайгаар огтлох n-г сонгоно
  function bestCut(V, E, G) { let mn = Infinity, mx = -Infinity; V.forEach((v) => { const s = vdot(G, v); mn = Math.min(mn, s); mx = Math.max(mx, s); });
    let best = null; for (let n = Math.ceil(mn - 1e-9); n <= Math.floor(mx + 1e-9); n++) { const pts = cutPoly(V, E, G, n), ar = pts.length >= 3 ? polyArea(pts) : 0; if (ar > 1e-9 && (!best || ar >= best.ar - 1e-9)) best = { n, pts, ar }; } return best; }
  const loc = (p, g0) => W(vsc(vsub(p, g0.o), g0.s));
  function buildCell() {
    const cg = cellGeo(), us = cg.s; u0 = { s: us, o: cg.cen };
    ucE.set(cg.E.map(([i, j]) => [loc(cg.V[i], u0), loc(cg.V[j], u0)]));
    const pct = clamp(+P.r || 35, 20, 100) / 100, rh = (S.bain ? AA * S3 / 4 : m.rh) * us * pct;
    // хэрэглэгчийн хавтгай
    let G = null, cut = null; const hp = userP();
    if (!S.bain && (hp[0] || hp[1] || hp[2])) { G = planeG(hp); cut = bestCut(cg.V, cg.E, G); }
    ucPl.set(cut ? [cut.pts.map((p) => loc(p, u0))] : []);
    const base = X.col(m.col), hi = X.col("#2563eb");
    ucA.count = cg.at.length;
    cg.at.forEach((p, i) => { const q = loc(p, u0); _m4.makeScale(rh, rh, rh); _m4.setPosition(q[0], q[1], q[2]); ucA.setMatrixAt(i, _m4); ucA.setColorAt(i, cut && Math.abs(vdot(G, p) - cut.n) < 1e-6 ? hi : (S.bain ? X.col("#f59e6b").lerp(X.col("#9ca3af"), bainP().u) : base)); });
    ucA.instanceMatrix.needsUpdate = true; if (ucA.instanceColor) ucA.instanceColor.needsUpdate = true;
    // сонгосон гулсалтын систем
    const s = sel(); let sc = null; if (!S.bain) sc = bestCut(cg.V, cg.E, planeG(s.p3));
    ucSl.set(sc ? [sc.pts.map((p) => loc(p, u0))] : []); bArr.g.visible = !!sc;
    if (sc) { const cen = vsc(sc.pts.reduce((a, p) => vadd(a, p), [0, 0, 0]), 1 / sc.pts.length), len = s.b * us, dW = W(s.d), st0 = loc(vsub(cen, vsc(s.d, s.b / 2)), u0);
      bArr.g.position.set(st0[0], st0[1], st0[2]); bArr.g.quaternion.setFromUnitVectors(UP, _v.set(dW[0], dW[1], dW[2]).normalize()); bArr.set(len); }
    const t = W(axis()); ucAx.quaternion.setFromUnitVectors(UP, _v.set(t[0], t[1], t[2]).normalize()); ucAx.visible = !S.bain;
  }
  function buildCrystal() {
    let L, bas, sc;
    if (S.bain) { const { at, ct } = bainP(); L = [[at, 0, 0], [0, at, 0], [0, 0, ct]]; bas = [[0, 0, 0], [0.5, 0.5, 0.5]]; sc = 0.5 / 0.29; }
    else { L = A; bas = ST[m.st].b; sc = m.st === "hcp" ? 0.42 / m.a : 0.5 / m.a; }
    const N = 5, fr = (f) => vadd(vadd(vsc(L[0], f[0]), vsc(L[1], f[1])), vsc(L[2], f[2])), cen = fr([N / 2, N / 2, N / 2]); c0 = { s: sc, o: cen };
    const V = []; for (let k = 0; k < 8; k++) V.push(fr([(k & 1) * N, ((k >> 1) & 1) * N, ((k >> 2) & 1) * N]));
    const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    crE.set(E.map(([i, j]) => [loc(V[i], c0), loc(V[j], c0)]));
    crPos = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) for (let k = 0; k <= N; k++) for (const b of bas) { const f = [i + b[0], j + b[1], k + b[2]]; if (f.every((x) => x <= N + 1e-9)) crPos.push({ f, p: fr(f) }); }
    crN = Math.min(666, crPos.length); crA.count = crN;
    // (hkl) бүлийн хавтгайнууд: h·u + k·v + l·w = n (бүхэл n), төвд ойрын ≤ 16
    const hp = userP(), plist = []; let onF = null;
    if (!S.bain && (hp[0] || hp[1] || hp[2])) {
      const fv = (f) => hp[0] * f[0] + hp[1] * f[1] + hp[2] * f[2];
      let mn = Infinity, mx = -Infinity; for (let k = 0; k < 8; k++) { const s = fv([(k & 1) * N, ((k >> 1) & 1) * N, ((k >> 2) & 1) * N]); mn = Math.min(mn, s); mx = Math.max(mx, s); }
      const mid = (mn + mx) / 2, ns = []; for (let n = Math.ceil(mn); n <= Math.floor(mx); n++) ns.push(n); ns.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid)); const use = new Set(ns.slice(0, 5));
      const G = planeG(hp); use.forEach((n) => { const pts = cutPoly(V, E, G, n); if (pts.length >= 3) plist.push(pts.map((p) => loc(p, c0))); }); onF = (f) => { const s = fv(f); return Math.abs(s - Math.round(s)) < 1e-6 && use.has(Math.round(s)); };
    }
    crPl.set(plist);
    const pct = Math.min(clamp(+P.r || 35, 20, 100), 60) / 100, rh = (S.bain ? AA * S3 / 4 : m.rh) * sc * pct, base = S.bain ? X.col("#f59e6b").lerp(X.col("#9ca3af"), bainP().u) : X.col(m.col), hi = X.col("#2563eb"), dim = X.col(m.col).multiplyScalar(0.55);
    for (let i = 0; i < crN; i++) { const q = loc(crPos[i].p, c0); _m4.makeScale(rh, rh, rh); _m4.setPosition(q[0], q[1], q[2]); crA.setMatrixAt(i, _m4); crA.setColorAt(i, onF ? (onF(crPos[i].f) ? hi : dim) : base); }
    crA.instanceMatrix.needsUpdate = true; if (crA.instanceColor) crA.instanceColor.needsUpdate = true;
    const t = W(axis()); axG.quaternion.setFromUnitVectors(UP, _v.set(t[0], t[1], t[2]).normalize()); axG.visible = !S.bain;
  }
  // дислокацийн загвар: Пайерлс–Набарройн шилжилтийн профайл u(x) = ±b/2·[½ + atan((x_d − x)/ζ)/π] (тасралтгүй, хэвийн болгосон)
  const SH = new Float32Array(NX * NY * 2);
  function slabInit() { for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; slX[k] = (i - (NX - 1) / 2) * SP; slY[k] = (j - (NY - 1) / 2) * SP; } }
  const cA = X.col("#2563eb"), cB = X.col("#dc2626"), c0c = X.col("#cccccc"), cBA = X.col("#f59e6b"), cBB = X.col("#9ca3af");
  // Бейний хувирал: кадр бүрд зөвхөн байрлал, өнгийг шинэчилнэ (шинэ объект үүсгэхгүй)
  const UCB = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1], [0.5, 0.5, 0.5]], E12 = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  function boxEdges(sl, ax, ay, az, sc) { let k = 0; for (const [i, j] of E12) for (const q of [UCB[i], UCB[j]]) { const x = (q[0] - 0.5) * ax * sc, y = (q[1] - 0.5) * ay * sc, z = (q[2] - 0.5) * az * sc; sl.pos[k++] = x; sl.pos[k++] = z; sl.pos[k++] = -y; } sl.at.needsUpdate = true; sl.line.geometry.setDrawRange(0, 24); }
  function bainUpd() {
    const u = ease(S.bain.u), at = lerp(AG / Math.SQRT2, AA, u), ct = lerp(AG, AA, u), pct = clamp(+P.r || 35, 20, 100) / 100; _c.copy(cBA).lerp(cBB, u);
    let sc = c0.s, rh = AA * S3 / 4 * sc * Math.min(pct, 0.6); const cx = 2.5 * at, cz = 2.5 * ct;
    for (let i = 0; i < crN; i++) { const f = crPos[i].f; _m4.makeScale(rh, rh, rh); _m4.setPosition((f[0] * at - cx) * sc, (f[2] * ct - cz) * sc, -(f[1] * at - cx) * sc); crA.setMatrixAt(i, _m4); crA.setColorAt(i, _c); }
    crA.instanceMatrix.needsUpdate = true; if (crA.instanceColor) crA.instanceColor.needsUpdate = true; boxEdges(crE, 5 * at, 5 * at, 5 * ct, sc);
    sc = u0.s; rh = AA * S3 / 4 * sc * pct;
    for (let i = 0; i < 9; i++) { const f = UCB[i]; _m4.makeScale(rh, rh, rh); _m4.setPosition((f[0] - 0.5) * at * sc, (f[2] - 0.5) * ct * sc, -(f[1] - 0.5) * at * sc); ucA.setMatrixAt(i, _m4); ucA.setColorAt(i, _c); }
    ucA.count = 9; ucA.instanceMatrix.needsUpdate = true; if (ucA.instanceColor) ucA.instanceColor.needsUpdate = true; boxEdges(ucE, at, at, ct, sc);
  }
  function slabUpd() {
    const s = sel(), zeta = SP * clamp(s.dl / (s.b * (1 - m.nu)) * 0.9, 0.35, 1.8), Lx = L0(), xd = S.dx;
    for (let k = 0; k < NX * NY; k++) {
      const x = slX[k], y = slY[k], sg = y > 0 ? 1 : -1, ze = zeta + 0.3 * Math.abs(y);
      const S0 = 0.5 + Math.atan((-Lx - x) / ze) / Math.PI, S1 = 0.5 + Math.atan((Lx - x) / ze) / Math.PI, Sx = S.run ? (0.5 + Math.atan((xd - x) / ze) / Math.PI - S0) / ((S1 - S0) || 1) : 0;
      const ux = sg * SP / 2 * (clamp(Sx, 0, 1) + S.steps), str = S.run ? -sg * (ze / (ze * ze + (xd - x) ** 2)) / Math.PI / ((S1 - S0) || 1) * SP / 2 : 0;
      _m4.makeScale(0.075, 0.075, 0.075); _m4.setPosition(x + ux, y, 0); slA.setMatrixAt(k, _m4);
      const e = clamp(str * 6, -1, 1); _c.copy(c0c).lerp(e < 0 ? cA : cB, Math.abs(e)); slA.setColorAt(k, _c);
    }
    slA.instanceMatrix.needsUpdate = true; if (slA.instanceColor) slA.instanceColor.needsUpdate = true;
    core.visible = S.run && Math.abs(xd) < SP * (NX - 1) / 2 + 0.05; core.position.x = clamp(xd, -2, 2);
  }
  function rebuild() { setup(); schmid(); buildCell(); buildCrystal(); slabUpd(); bars(); dirty = true; }
  function bars() {
    if (!sys.length) return;
    X.bars(sys.map((s, i) => [String(i + 1), +sch.m[i].toFixed(3), isPri(i) ? "#dc2626" : FCOL[s.fam]]));
  }
  // стереографийн гурвалжин [001]–[011]–[111]: m_max-ийн контур (бүтэц бүрд нэг удаа)
  const triCache = {};
  function triMap(st) {
    if (triCache[st]) return triCache[st];
    const [cv, c] = canvas(380, 380), img = c.createImageData(380, 380), SC = 860, list = SL[st].map(([p, d]) => [vnorm(p), vnorm(d)]);
    for (let py = 0; py < 380; py++) for (let px = 0; px < 380; px++) {
      const X0 = px / SC, Y0 = (379 - py) / SC, r2 = X0 * X0 + Y0 * Y0, z = (1 - r2) / (1 + r2), x = 2 * X0 / (1 + r2), y = 2 * Y0 / (1 + r2), o = (py * 380 + px) * 4;
      if (!(x <= y + 1e-9 && y <= z + 1e-9 && x >= -1e-9)) { img.data[o + 3] = 0; continue; }
      let mm = 0; for (const [n, d] of list) mm = Math.max(mm, Math.abs(x * n[0] + y * n[1] + z * n[2]) * Math.abs(x * d[0] + y * d[1] + z * d[2]));
      const u = clamp((mm - 0.27) / 0.23, 0, 1); img.data[o] = 255 * lerp(0.86, 0.94, u); img.data[o + 1] = 255 * lerp(0.92, 0.45, u); img.data[o + 2] = 255 * lerp(0.98, 0.2, u); img.data[o + 3] = 255;
    }
    c.putImageData(img, 0, 0); return (triCache[st] = cv);
  }
  function drawBoard() {
    const key = [P.met, S.bain ? "b" : "", sch.m.map((v) => v.toFixed(3)).join(","), P.sys, (+P.th).toFixed(1), (+P.ph).toFixed(1)].join("|"); if (!drawKey(bd.scr, key)) return;
    bd.scr.set((c, Wd, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, Wd, H);
      const t = axis(), au = m.st !== "hcp" ? axUVW() : null;
      txt(c, `Шмидийн шинжилгээ — ${m.s}, ${ST[m.st].n.split(" — ")[0]}; σ тэнхлэг θ = ${nf(+P.th, 1)}°, φ = ${nf(+P.ph, 1)}°${au ? ` ≈ [${au.u}${au.v}${au.w}]` : ""}`, 18, 26, { f: F(24, 800) });
      const cols = [18, 66, 230, 410, 492, 584], y0 = 62;
      ["№", "Хавтгай", "Чиглэл", "m", "τ_c, МПа", "σ_y, МПа"].forEach((h, i) => txt(c, h, cols[i], y0, { f: F(19, 800), c: "#334155" }));
      sys.forEach((s, i) => { const y = y0 + 32 + i * 34;
        if (isPri(i)) { c.fillStyle = "#fee2e2"; c.fillRect(10, y - 16, 690, 32); }
        if (i === (+P.sys || 1) - 1) { c.strokeStyle = "#2563eb"; c.lineWidth = 3; c.strokeRect(10, y - 16, 690, 32); }
        c.fillStyle = FCOL[s.fam]; c.fillRect(cols[0], y - 9, 8, 18);
        txt(c, String(i + 1), cols[0] + 16, y, { f: F(19, 700) }); txt(c, `(${mi(s.pl)})`, cols[1], y, { f: F(19, 700) }); txt(c, `[${mi(s.dr)}]`, cols[2], y, { f: F(19, 700) });
        txt(c, nf(sch.m[i], 3), cols[3], y, { f: F(19, 800), c: isPri(i) ? "#b91c1c" : "#0f172a" }); txt(c, nf(m.tc[s.fam], m.tc[s.fam] < 10 ? 2 : 0), cols[4], y, { f: F(19, 600) });
        txt(c, Number.isFinite(sch.sy[i]) ? nf(sch.sy[i], sch.sy[i] < 10 ? 2 : 0) : "∞", cols[5], y, { f: F(19, 700) }); });
      const ox = 730, oy = 500;
      if (m.st !== "hcp") {
        c.drawImage(triMap(m.st), ox, oy - 379); const SC = 860, pj = (v) => { const z = v[2]; return [ox + v[0] / (1 + z) * SC, oy - v[1] / (1 + z) * SC]; };
        c.strokeStyle = "#0f172a"; c.lineWidth = 2.5; c.beginPath(); const P0 = pj([0, 0, 1]); c.moveTo(P0[0], P0[1]);
        for (let k = 0; k <= 24; k++) { const q = pj(vnorm(vadd(vsc([0, 1, 1], 1 - k / 24), vsc([1, 1, 1], k / 24)))); c.lineTo(q[0], q[1]); } c.closePath(); c.stroke();
        [[[0, 0, 1], "[001]", 0, 22], [vnorm([0, 1, 1]), "[011]", -10, -12], [vnorm([1, 1, 1]), "[111]", 12, -6]].forEach(([v, s, dx, dy]) => { const q = pj(v); txt(c, s, q[0] + dx, q[1] + dy, { f: F(19, 800), a: "center" }); });
        const a = [Math.abs(t[0]), Math.abs(t[1]), Math.abs(t[2])].sort((p, q) => p - q), q = pj(a);
        c.fillStyle = "#dc2626"; c.beginPath(); c.arc(q[0], q[1], 9, 0, TAU); c.fill(); txt(c, "σ", q[0] + 12, q[1] - 12, { f: F(22, 800), c: "#dc2626", halo: "#ffffff" });
        txt(c, "m_max: 0.27 (цайвар) → 0.5 (улбар шар)", ox, oy + 30, { f: F(17, 700), c: "#475569" });
      } else {
        // HCP: гэр бүл тус бүрийн σ_y(θ) (одоогийн φ-д)
        const ph = (+P.ph) * D2R, ser = [0, 1, 2].map((f) => ({ pts: [], c: FCOL[f], w: 3 }));
        for (let th = 1; th <= 89; th += 2) { const tt = [Math.sin(th * D2R) * Math.cos(ph), Math.sin(th * D2R) * Math.sin(ph), Math.cos(th * D2R)];
          const mm = [0, 0, 0]; sys.forEach((s) => { mm[s.fam] = Math.max(mm[s.fam], Math.abs(vdot(tt, s.n)) * Math.abs(vdot(tt, s.d))); });
          mm.forEach((v, f) => ser[f].pts.push([th, v > 0.02 ? m.tc[f] / v : NaN])); }
        gplot(c, ox - 20, 50, 370, 470, ser, { fs: 16, logy: true, xr: [0, 90], yr: [0.1, 3000], xl: "θ (c тэнхлэгээс), °", yl: "σ_y = τ_c/m, МПа", lines: [{ x: +P.th, n: "σ", c: "#dc2626" }], l: 60 });
        FAM.hcp.forEach((s, f) => txt(c, s, ox + 40, 66 + f * 24, { f: F(16, 800), c: FCOL[f], halo: "#ffffff" }));
      }
    });
  }
  function status() {
    if (S.bain) return `Бейний деформаци: c/a = ${nf(bainP().ct / bainP().at, 3)} (√2 = 1.414 → 1)`;
    if (S.run) return `Дислокаци гулсаж байна: τ = ${nf(10 ** +P.sg * sch.m[(+P.sys || 1) - 1], 2)} МПа ≥ τ_c`;
    return `${m.s}: ${ST[m.st].n.split(" — ")[0]} · ${userLabel()} · σ_y = ${nf(sch.min, sch.min < 10 ? 2 : 0)} МПа`;
  }
  function score() {
    const pts = [["ρ тооцоо", S.okRho ? 20 : 0], ["нягт савлагдсан хавтгай", S.okCP ? 20 : 0], ["анхдагч систем", S.okSys ? 30 : 0], ["дислокаци гулсуулсан", S.okGlide ? 20 : 0], ["α ↔ γ", S.okBain ? 10 : 0]];
    return { pts, sum: pts.reduce((a, p) => a + p[1], 0) };
  }
  const scoreHTML = () => { const s = score(); return `<br>Оноо: ${s.pts.map((p) => `${p[0]} ${p[1]}`).join(" · ")} → <b>${s.sum}/100</b>`; };
  /* ---- үйлдлүүд ---- */
  function recAct() {
    const hp = userP(); if (!hp[0] && !hp[1] && !hp[2]) return X.note("Миллерийн индекс (000) байж болохгүй — h, k, l-ийн аль нэгийг өөрчил", true);
    const ly = layer(hp), err = (m.rc - m.rho) / m.rho * 100, cp = Math.abs(ly.PD - m.pdMax) / m.pdMax < 0.01;
    X.row([m.s, m.st.toUpperCase(), nf(m.a, 4) + (m.c ? `/${nf(m.c, 4)}` : ""), ST[m.st].cn, +m.apf.toFixed(3), +m.rc.toFixed(3), m.rho, userLabel(), +(ly.d * 10).toFixed(4), +ly.PD.toFixed(2), cp ? "нягт" : "—"]);
    if (Math.abs(err) < 1.5) { S.okRho = 1; X.step(0); }
    if (cp) { S.okCP = 1; X.step(1); X.note(`${userLabel()} — хамгийн нягт савлагдсан хавтгай (${nf(ly.PD, 2)} атом/нм²)`); } else X.note(`${userLabel()}: d = ${nf(ly.d * 10, 4)} Å, нягт ${nf(ly.PD, 2)} атом/нм² (дээд ${nf(m.pdMax, 2)})`);
    X.result(`<b>${m.n}</b>: ${ST[m.st].n}, CN = ${ST[m.st].cn}, APF = ${nf(m.apf, 3)}; V_c = ${nf(Vc, 5)} нм³, n = ${ST[m.st].b.length}. ` +
      `ρ = nA/(V_c·N_A) = <b>${nf(m.rc, 3)} г/см³</b> (лавлах ${m.rho}, зөрүү ${nf(err, 2)} %). ${userLabel()}: d = ${nf(ly.d, 4)} нм, атомын давхаргын бодит зай ${nf(ly.dl, 4)} нм, хавтгайн нягт ${nf(ly.PD, 2)} атом/нм²${cp ? " — <b>нягт савлагдсан</b>" : ""}.` + scoreHTML());
  }
  function schAct() {
    if (S.bain) return X.note("Бейний хувирал дуусахыг хүлээ", true);
    schmid(); bars(); S.sch = 1; X.step(2);
    const k = sch.pri, s = sys[k], my = (+P.sys || 1) - 1, ok = isPri(my), ties = sys.map((_, i) => i).filter(isPri);
    if (ok) { S.okSys = 1; X.step(3); }
    X.row([m.s, "Шмид", `θ ${nf(+P.th, 1)}°, φ ${nf(+P.ph, 1)}°`, "", "", "", "", `№${k + 1} ${sysLabel(s)}`, +sch.m[k].toFixed(3), +sch.min.toPrecision(3), ok ? "зөв" : `№${my + 1} — буруу`]);
    X.result(`<b>Анхдагч систем №${ties.map((i) => i + 1).join(", №")}</b>: ${sysLabel(s)} (${FAM[m.st][s.fam]}), m = ${nf(sch.m[k], 3)}, ` +
      `σ_y = τ_c/m = ${nf(m.tc[s.fam], 2)}/${nf(sch.m[k], 3)} = <b>${nf(sch.min, sch.min < 10 ? 2 : 1)} МПа</b>. ` +
      (ties.length > 1 ? `${ties.length} систем ижил m-тэй — олон системийн гулсалт (тэгш хэмтэй тэнхлэг), хатуурал хурдан. ` : "Нэг системийн гулсалт (I үе — «хялбар гулсалт»). ") +
      `Таны сонголт №${my + 1}: ${ok ? "<b>зөв</b>" : `буруу (m = ${nf(sch.m[my], 3)}, σ_y = ${Number.isFinite(sch.sy[my]) ? nf(sch.sy[my], 2) : "∞"} МПа)`}.` + scoreHTML());
    X.note(ok ? "Анхдагч гулсалтын системийг зөв олов" : `Анхдагч нь №${k + 1} ${sysLabel(s)}`, !ok);
  }
  function glideAct() {
    if (S.bain) return X.note("Бейний хувирал дуусахыг хүлээ", true);
    if (S.run) return X.note("Дислокаци гулсаж байна", true);
    const i = (+P.sys || 1) - 1, s = sys[i], tau = 10 ** +P.sg * sch.m[i], tc = m.tc[s.fam];
    if (!(tau >= tc)) { X.note(`τ = σ·m = ${nf(10 ** +P.sg, 2)}·${nf(sch.m[i], 3)} = ${nf(tau, 3)} МПа < τ_c = ${nf(tc, 2)} МПа — дислокаци хөдлөхгүй`, true); S.vel = 0; return; }
    S.run = 1; S.dx = -L0(); S.vel = clamp(0.6 + 0.5 * (tau / tc - 1), 0.6, 3.2);
    X.note(`τ = ${nf(tau, 3)} МПа ≥ τ_c — дислокаци ${sysLabel(s)} системээр гулсана, b = ${nf(s.b, 4)} нм`);
  }
  function bainAct() {
    if (S.bain) return X.note("Хувирал явагдаж байна", true);
    if (P.met !== "fea" && P.met !== "feg") return X.note("Бейний α ↔ γ хувирал зөвхөн төмөрт (α-Fe эсвэл γ-Fe-г сонго)", true);
    S.run = 0; S.bain = { u: P.met === "feg" ? 0 : 1, dir: P.met === "feg" ? 1 : -1 }; buildCell(); buildCrystal(); slabUpd();
    X.note(P.met === "feg" ? "γ → α: ТТК торонд BCT эс (a_t = a_γ/√2, c = a_γ) сонгож c/a-г √2 → 1 болгоно" : "α → γ: BCC эсийг c тэнхлэгээр сунгаж a-г агшаана (c/a → √2)");
  }
  function bainEnd() {
    const to = S.bain.dir > 0 ? "fea" : "feg", vA = AA ** 3 / 2, vG = AG ** 3 / 4, dv = S.bain.dir > 0 ? (vA - vG) / vG * 100 : (vG - vA) / vA * 100;
    S.bain = null; S.okBain = 1; X.step(5); X.setParam("met", to); rebuild();
    X.result(`<b>Бейний харгалзаа (912 °C):</b> (001)γ ∥ (001)α, [100]γ ∥ [110]α. γ: a = ${AG} нм → BCT a_t = a_γ/√2 = ${nf(AG / Math.SQRT2, 4)} нм, c = ${AG} нм (c/a = 1.414); α: a = ${AA} нм (c/a = 1). ` +
      `Нэг атомын эзлэхүүн γ ${nf(vG * 1e3, 3)}·10⁻³ нм³, α ${nf(vA * 1e3, 3)}·10⁻³ нм³ → ${to === "fea" ? "γ → α" : "α → γ"}: <b>ΔV/V = ${dv > 0 ? "+" : ""}${nf(dv, 2)} %</b> (γ нь нягт: APF 0.74 vs 0.68). ` +
      `Энэ эзлэхүүний өөрчлөлт хатаалтын хүчдэл, дилатометрийн муруйн хугарлын шалтгаан. Хурдан хөргөлтөд нүүрстөрөгчтэй BCT — мартенсит.` + scoreHTML());
  }
  const I = {
    title: "Талст тор: BCC, FCC, HCP, Миллерийн хавтгай, гулсалтын систем, Шмидийн хууль, дислокаци",
    goal: "Металлын торын параметрээс <b>нягт ρ = nA/(V_c·N_A)</b>-ийг тооцож лавлах утгатай тулга; Миллерийн индексээр <b>хамгийн нягт савлагдсан хавтгайг</b> ол; " +
      "суналтын тэнхлэгийг эргүүлж 12 гулсалтын системийн Шмидийн факторыг харьцуулан <b>анхдагч системийг</b> тодорхойл; σ ≥ σ_y үед ирмэгийн дислокацийг гулсуул; төмрийн α ↔ γ хувирлыг Бейний загвараар үз.",
    kit: ["Нэгж эсийн загвар (бөмбөлөг ба ирмэг, хатуу бөмбөлгийн радиус тохируулгатай)", "5×5×5 эсийн талст (InstancedMesh), (hkl) хавтгайн бүл", "Суналтын тэнхлэгийн заагч, стереографийн гурвалжин", "Ирмэгийн дислокацийн 2D загвар", "Лавлах: торын параметр (XRD), τ_c (нэг талст)"],
    theory: "<p><b>Тор:</b> BCC — CN 8, r = a√3/4, APF = π√3/8 = 0.68; FCC — CN 12, r = a√2/4, APF = π/(3√2) = 0.74; HCP — CN 12, r = a/2, хамгийн тохиромжтой c/a = 1.633. " +
      "Нягт ρ = n·A/(V_c·N_A), V_c = a³ (куб), (√3/2)·a²·c (HCP). <b>Миллерийн индекс:</b> хавтгай h·u + k·v + l·w = n (u, v, w — бутархай координат); d_hkl = 1/|h·b₁ + k·b₂ + l·b₃| (b_i — урвуу торын вектор), " +
      "куб: d = a/√(h² + k² + l²), HCP: 1/d² = 4(h² + hk + k²)/(3a²) + l²/c²; Миллер–Браве (hkil), i = −(h + k). Хавтгайн нягт PD = f·d_хураангуй/V_атом (f — хавтгай дээрх суурийн атомын хувь).</p>" +
      "<p><b>Шмидийн хууль:</b> τ_R = σ·cosφ·cosλ = σ·m (φ — тэнхлэг ба хавтгайн нормалийн өнцөг, λ — тэнхлэг ба гулсалтын чиглэлийн өнцөг, m ≤ 0.5). τ_R ≥ τ_c үед тухайн систем идэвхжинэ: σ_y = min(τ_c,i/m_i). " +
      "FCC {111}⟨11̄0⟩ ба BCC {110}⟨111⟩ — тус бүр 12 систем; HCP: суурь 3, призм 3, пирамид ⟨c+a⟩ 6 (τ_c өөр, 20 °C-ийн нэг талстын утга — сургалтын). Бюргерсийн вектор: FCC a/2⟨110⟩, BCC a/2⟨111⟩, HCP a/3⟨112̄0⟩.</p>" +
      "<p><b>Дислокаци:</b> Пайерлс–Набарро τ_P ≈ 2G/(1 − ν)·exp(−2πw/b), w = d/(1 − ν) — давхаргын зай d их, b бага (нягт хавтгай, нягт чиглэл) үед τ_P бага. " +
      "Загварт гулсалтын хавтгайн хоёр талын шилжилт u = ±(b/2)·[½ + (1/π)·atan((x_d − x)/ζ)]; бүтэн гарахад дээд хэсэг b-ээр шилжиж гадаргуу дээр гулсалтын шат үүснэ. " +
      "<b>Бейн:</b> γ (FCC)-д BCT эс a_t = a_γ/√2, c = a_γ; c/a-г √2 → 1 болгоход α (BCC) гарна, ΔV/V ≈ +1 % (γ → α).</p>",
    safety: "Компьютерийн загвар — бодит аюулгүүй. Бодит талстын лабораторид: нэг талстыг (Cu, Al) зөөлөн, цэвэр бээлийтэй барина — хөнгөн цохилт, гулзайлт гулсалтын шугам үүсгэж туршилтыг гэмтээнэ. " +
      "Лауэгийн рентген чиглүүлэлтэд цацрагийн хамгаалалт (хаалт, дозиметр) заавал; электрополировкийн хүчил (H₃PO₄, HClO₄-тэй)-тай татах шүүгээнд, нүүрний хаалттай ажиллана.",
    steps: ["Металл сонгож «Тор ба хавтгай бүртгэх» — ρ-г лавлахтай тулга (±1.5 %)", "(hkl)-г өөрчилж хамгийн нягт савлагдсан хавтгайг ол", "Тэнхлэгийг (θ, φ) тохируулж «Шмидийн шинжилгээ»", "Анхдагч системийн дугаарыг «Гулсалтын систем №»-д тавиад шалгуул", "σ ≥ σ_y болгож «Дислокаци гүйлгэх»", "Төмөр сонгож «α ↔ γ (Бейн)»"],
    params: [
      { k: "met", n: "Металл", opts: Object.keys(MET).map((k) => [k, MET[k].n]), v: "cu" },
      { k: "r", n: "Атомын радиус (хатуу бөмбөлөг = 100)", u: "%", min: 20, max: 100, step: 5, v: 35 },
      { k: "h", n: "Миллер h", min: -3, max: 3, step: 1, v: 1 },
      { k: "k", n: "Миллер k", min: -3, max: 3, step: 1, v: 1 },
      { k: "l", n: "Миллер l (HCP: i = −(h + k))", min: -3, max: 3, step: 1, v: 1 },
      { k: "ax", n: "Суналтын тэнхлэг", opts: [["free", "Чөлөөт (θ, φ)"], ["001", "[001]"], ["011", "[011]"], ["111", "[111]"], ["123", "[123]"], ["012", "[012]"]], v: "123" },
      { k: "th", n: "Тэнхлэг θ ([001] / c-ээс)", u: "°", min: 0, max: 90, step: 0.5, v: 36.7 },
      { k: "ph", n: "Тэнхлэг φ ([100] / a₁-ээс)", u: "°", min: 0, max: 90, step: 0.5, v: 63.43 },
      { k: "sys", n: "Гулсалтын систем №", min: 1, max: 12, step: 1, v: 1 },
      { k: "sg", n: "Суналтын хүчдэл σ", u: "МПа", min: -1, max: 3, step: 0.01, v: 0.3, fmt: (v) => (10 ** v).toPrecision(3) },
    ],
    actions: [{ k: "rec", n: "Тор ба хавтгай бүртгэх", pri: true, icon: "rec" }, { k: "sch", n: "Шмидийн шинжилгээ", icon: "eye" }, { k: "glide", n: "Дислокаци гүйлгэх", icon: "play" }, { k: "bain", n: "α ↔ γ (Бейн)", icon: "shuffle" }],
    chart: { x: "Гулсалтын систем №", y: "Шмидийн фактор m", yr: [0, 0.5], lines: [{ y: 0.5, n: "m_max = 0.5", c: "#94a3b8" }] },
    cols: ["Металл", "Тор", "a/c, нм", "CN", "APF", "ρ тооцоо", "ρ лавлах", "(hkl) / систем", "d, Å / m", "PD / σ_y", "Тэмдэглэл"],
    view: { pos: [-0.3, 6.4, 15.6], target: [-0.1, 1.9, -0.3] },
    reset() { S = fresh(); slabInit(); rebuild(); X.result(null); drawBoard(); setL(lbl, status()); setL(slLbl, ""); },
    onParam(k) {
      if (k === "met") { S.bain = null; S.run = 0; S.steps = 0; rebuild(); }
      else if (k === "ax") { const a = AX[P.ax]; if (a) { X.setParam("th", a[0]); X.setParam("ph", a[1]); } schmid(); bars(); buildCell(); buildCrystal(); }
      else if (k === "th" || k === "ph") { if (P.ax !== "free") X.setParam("ax", "free"); schmid(); bars(); buildCell(); buildCrystal(); }
      else if (k === "r" || k === "h" || k === "k" || k === "l") { buildCell(); buildCrystal(); }
      else if (k === "sys") { buildCell(); slabUpd(); }
      dirty = true;
    },
    onAction(k) { if (k === "rec") recAct(); else if (k === "sch") schAct(); else if (k === "glide") glideAct(); else if (k === "bain") bainAct(); dirty = true; },
    tick(dt) {
      dt = Math.min(dt, 0.05);
      if (S.bain) { S.bain.u = clamp(S.bain.u + S.bain.dir * dt / 3.2, 0, 1); bainUpd(); if ((S.bain.dir > 0 && S.bain.u >= 1) || (S.bain.dir < 0 && S.bain.u <= 0)) bainEnd(); dirty = true; }
      if (S.run) { S.dx += S.vel * dt; if (S.dx >= L0()) { S.run = 0; S.steps++; S.okGlide = 1; X.step(4); X.note(`Дислокаци талстаас гарлаа — гадаргуу дээр b = ${nf(sel().b, 4)} нм-ийн гулсалтын шат (нийт ${S.steps})`); if (S.steps >= 4) S.steps = 0; } slabUpd(); dirty = true; }
      ucG.rotation.y += dt * 0.15;
      if (gT(dt) && dirty) { dirty = false; drawBoard(); setL(lbl, status());
        const s = sel(), tau = 10 ** +P.sg * sch.m[(+P.sys || 1) - 1];
        setL(slLbl, `№${(+P.sys || 1)} ${sysLabel(s)} · τ = ${nf(tau, tau < 10 ? 3 : 1)} / τ_c = ${nf(m.tc[s.fam], 2)} МПа`); }
    },
    read() {
      const s = sel(), tau = 10 ** +P.sg * sch.m[(+P.sys || 1) - 1], ly = (() => { const hp = userP(); return hp[0] || hp[1] || hp[2] ? layer(hp) : null; })(), w = s.dl / (1 - m.nu), tp = 2 / (1 - m.nu) * Math.exp(-TAU * w / s.b);
      return [["Тор", ST[m.st].n.split(" — ")[0]], ["a" + (m.c ? " / c" : ""), nf(m.a, 4) + (m.c ? ` / ${nf(m.c, 4)} (c/a ${nf(m.c / m.a, 3)})` : ""), "нм"], ["CN / APF", `${ST[m.st].cn} / ${nf(m.apf, 3)}`],
        ["ρ тооцоо / лавлах", `${nf(m.rc, 3)} / ${m.rho}`, "г/см³"], [`${userLabel()} d_hkl`, ly ? nf(ly.d, 4) : "—", "нм"], ["Хавтгайн нягт", ly ? `${nf(ly.PD, 2)} (дээд ${nf(m.pdMax, 2)})` : "—", "атом/нм²"],
        ["Анхдагч систем", `№${sch.pri + 1} ${sysLabel(sys[sch.pri])}`], ["m_max / σ_y", `${nf(sch.m[sch.pri], 3)} / ${nf(sch.min, sch.min < 10 ? 2 : 1)}`, "МПа"],
        ["τ = σ·m (сонгосон)", `${nf(tau, tau < 10 ? 3 : 1)} / τ_c ${nf(m.tc[s.fam], 2)}`, "МПа"], ["b (Бюргерс)", nf(s.b, 4), "нм"], ["τ_P/G (Пайерлс)", sci(tp, 1)]];
    },
    busy: () => !!S.run || !!S.bain,
    snap: () => ({ s: Object.assign({}, S, { bain: S.bain ? { u: S.bain.u, dir: S.bain.dir } : null }) }),
    load(o) { if (!o || !o.s) return; S = numK(Object.assign(fresh(), o.s), fresh()); if (S.bain && !(S.bain.dir === 1 || S.bain.dir === -1)) S.bain = null; S.dx = fin(+S.dx, -9); S.steps = clamp(Math.round(fin(+S.steps, 0)), 0, 4); rebuild(); },
    dispose() {},
  };
  shadow(base1); shadow(plinth); return I;
};

/* ======================= hard — Роквелл, Викерс, цементацилсан давхаргын профиль ======================= */
M.hard = (X) => {
  const P = X.p;
  const METH = {
    hrc: { n: "HRC — алмаазан конус 120°, 1471 Н", s: "HRC", rw: 1, N: 100, Sd: 0.002, F0: 98.07, F: 1471, tool: 0, lo: 20, hi: 70, k: 10 },
    hra: { n: "HRA — алмаазан конус 120°, 588.4 Н", s: "HRA", rw: 1, N: 100, Sd: 0.002, F0: 98.07, F: 588.4, tool: 0, lo: 20, hi: 95, k: 10 },
    hrb: { n: "HRBW — хайлшин бөмбөлөг 1.5875 мм, 980.7 Н", s: "HRBW", rw: 1, N: 130, Sd: 0.002, F0: 98.07, F: 980.7, tool: 1, lo: 10, hi: 100, k: 15 },
    hv10: { n: "HV10 — Викерс, 98.07 Н", s: "HV10", rw: 0, F: 98.07, tool: 2 },
    hv1: { n: "HV1 — бичил Викерс, 9.807 Н", s: "HV1", rw: 0, F: 9.807, tool: 2 },
    hv05: { n: "HV0.5 — бичил Викерс, 4.903 Н", s: "HV0.5", rw: 0, F: 4.903, tool: 2 },
  };
  const SMP = {
    refc: { n: "Эталон блок 62.3 HRC (ISO 6508-3)", s: "Эталон HRC", kind: "blk", hrc: 62.3, w: 40, t: 6, col: "#334155", sd: 0.003 },
    refb: { n: "Эталон блок 84.6 HRBW", s: "Эталон HRB", kind: "blk", hrb: 84.6, w: 40, t: 6, col: "#94a3b8", sd: 0.005 },
    c45: { n: "C45 нормальчилсан, Ø30 мм", s: "C45 +N", kind: "rnd", hv: 205, w: 30, t: 20, col: "#9ca3af", sd: 0.02 },
    qt: { n: "42CrMo4 сайжруулсан, Ø30 мм", s: "42CrMo4 +QT", kind: "rnd", hv: 315, w: 30, t: 20, col: "#8b95a3", sd: 0.015 },
    sheet: { n: "DC01 хуудас, 0.8 мм", s: "DC01 0.8", kind: "blk", hv: 105, w: 40, t: 0.8, col: "#cbd5e1", sd: 0.02 },
    case: { n: "16MnCr5 цементацилж хатаасан — хөндлөн огтлол", s: "16MnCr5 Eht", kind: "case", w: 30, t: 15, col: "#a1a1aa", sd: 0.012 },
  };
  // ISO 18265 (А.1 хүснэгт, хайлш багатай ган) / ASTM E140-ийн ойролцоо — сургалтын утга
  const HRC_T = [[100, -30], [150, -10], [200, 11], [240, 20.3], [260, 24], [280, 27.1], [300, 29.8], [320, 32.2], [340, 34.4], [360, 36.6], [380, 38.8], [400, 40.8], [420, 42.7], [440, 44.5], [460, 46.1], [480, 47.7], [500, 49.1], [520, 50.5], [540, 51.7], [560, 53], [580, 54.1], [600, 55.2], [620, 56.3], [640, 57.3], [660, 58.3], [680, 59.2], [700, 60.1], [720, 61], [740, 61.8], [760, 62.5], [780, 63.3], [800, 64], [850, 65.5], [900, 67], [940, 68]];
  const HRB_T = [[60, 25], [80, 41], [90, 48], [100, 56.2], [110, 62.3], [120, 66.7], [130, 71.2], [140, 75], [150, 78.7], [160, 81.7], [170, 85], [180, 87.1], [190, 89.5], [200, 91.5], [210, 93.5], [220, 95], [230, 96.7], [240, 98.1], [250, 99.5], [260, 101], [300, 105], [800, 125]];
  const inv = (tb) => tb.map(([a, b]) => [b, a]);
  const HRC_I = inv(HRC_T), HRB_I = inv(HRB_T);
  const hv2hrc = (hv) => tab(HRC_T, hv), hv2hrb = (hv) => tab(HRB_T, hv), hv2hra = (hv) => 50.4 + 0.513 * hv2hrc(hv);
  const hrOf = (mk, hv) => (mk === "hrc" ? hv2hrc(hv) : mk === "hra" ? hv2hra(hv) : hv2hrb(hv));
  const CHD_LO = 0.8, CHD_HI = 1.2, HRC_MIN = 58;   // зураг дээрх шаардлага: CHD₅₅₀ = 0.8…1.2 мм, гадаргуу ≥ 58 HRC
  // цементацын загвар: C(x) = C_c + (C_p − C_c)·erfc(x / 2√(Dt)), D — Тиббеттс (C = 0.6 %); хатаалт + 180 °C чөлөөлөлт — сургалтын утга
  let CS = null;
  function caseInit(r) { const Tc = 900 + Math.round(r() * 40), tc = 4 + Math.round(r() * 10) / 2, Cp = 0.78 + Math.round(r() * 14) / 100, core = 360 + Math.round(r() * 40);
    const D = 0.47 * Math.exp(-1.6 * 0.6) * Math.exp(-(37000 - 6600 * 0.6) / (1.987 * (Tc + 273.15))) * 1e-4, Lm = 2 * Math.sqrt(D * tc * 3600) * 1000;
    CS = { Tc, tc, Cp, core, Cc: 0.17, Lm }; let a = 0, b = 4; for (let i = 0; i < 50; i++) { const c = (a + b) / 2; if (hvCase(c) > 550) a = c; else b = c; } CS.chd = (a + b) / 2; }
  const cOf = (x) => CS.Cc + (CS.Cp - CS.Cc) * erfc(Math.max(0, x) / CS.Lm);
  function hvCase(x) { const C = cOf(x); let h = C < 0.6 ? 190 + 1050 * C : 820 + (C - 0.6) * 100; if (C > 0.8) h -= (C - 0.8) * 600; return Math.max(CS.core, h - 45); }
  const smp = () => SMP[P.smp] || SMP.refc, meth = () => METH[P.meth] || METH.hrc;
  function hvAt(s, x) { if (s.kind === "case") return hvCase(x); if (s.hrc) return tab(HRC_I, s.hrc); if (s.hrb) return tab(HRB_I, s.hrb); return s.hv; }
  const dV = (F, hv) => Math.sqrt(0.1891 * F / Math.max(hv, 1));   // мм
  function dEst(mk, hv) { const mm = METH[mk]; if (!mm.rw) return dV(mm.F, hv); const h = (mm.N - clamp(hrOf(mk, hv), -40, 140)) * mm.Sd + 0.012 + 1.2e-5 * mm.F; return mm.tool === 1 ? 2 * Math.sqrt(Math.max(1e-6, h * (1.5875 - h))) : 2 * S3 * h; }
  const S3 = Math.sqrt(3);

  /* ---- 3D: хатуулаг хэмжигч, дэлгэцүүд, эталон блок ---- */
  const TX = -3.2, TZ = 0, AZ = TZ + 0.35, TIPS = [3.46, 3.515, 3.48, 3.6], REST = 0.62;
  const wht = "#e8ebef";
  X.add(X.rbox(2.2, 0.9, 2.6, 0.1, wht, { r: 0.45 }), TX, 0, TZ - 0.1);
  X.add(X.rbox(1.1, 3.3, 0.9, 0.08, wht, { r: 0.45 }), TX, 0.9, TZ - 0.95);
  const head = X.rbox(1.5, 1.2, 1.9, 0.1, wht, { r: 0.45 }); X.add(head, TX, 4.0, TZ - 0.35);
  X.tag(head, "Универсал хатуулаг хэмжигч: Роквелл (HRC, HRA, HRBW) ба Викерс (HV10 … HV0.5), хүчний мэдрэгчтэй хаалттай хүрдэн");
  const tur = new T.Group(); X.add(tur, TX, 3.88, TZ + 0.05); tur.add(X.cyl(0.46, 0.46, 0.12, "#475569", { m: 0.6, r: 0.3 }));
  const tools = [0, 1, 2, 3].map((i) => { const g = new T.Group(), a = i * Math.PI / 2; g.position.set(Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3); tur.add(g);
    const hold = X.cyl(0.07, 0.07, 0.3, i === 3 ? "#1f2937" : "#94a3b8", { m: 0.8, r: 0.25 }); hold.position.y = -0.3; g.add(hold); return g; });
  const cone = new T.Mesh(new T.ConeGeometry(0.05, 0.12, 20), X.mat("#f8fafc", { m: 0.1, r: 0.05 })); cone.rotation.x = Math.PI; cone.position.y = -0.36; tools[0].add(cone);
  const ball = new T.Mesh(new T.SphereGeometry(0.035, 16, 12), X.mat("#475569", { m: 0.9, r: 0.2 })); ball.position.y = -0.33; tools[1].add(ball);
  const pyr = new T.Mesh(new T.ConeGeometry(0.06, 0.1, 4), X.mat("#f8fafc", { m: 0.1, r: 0.05 })); pyr.rotation.x = Math.PI; pyr.position.y = -0.35; tools[2].add(pyr);
  const lens = X.cyl(0.05, 0.05, 0.03, "#60a5fa", { m: 0.2, r: 0.05 }); lens.position.y = -0.33; tools[3].add(lens);
  X.tag(tur, "Револьвер: алмаазан конус, хайлшин бөмбөлөг, Викерсийн пирамид (136°), объектив ×10/×40");
  const anv = new T.Group(); X.add(anv, TX, 0, AZ);
  const scrw = X.cyl(0.12, 0.12, 2.1, "#64748b", { m: 0.8, r: 0.3 }); scrw.position.y = 0.3; anv.add(scrw);
  const plate = X.cyl(0.34, 0.34, 0.12, "#475569", { m: 0.7, r: 0.3 }); plate.position.y = 2.4; anv.add(plate);
  const spm = new T.Group(); spm.position.y = 2.52; anv.add(spm); X.tag(anv, "Өргөх шураг ба ширээ (дээжийг индентор руу тулгана)");
  const wheel = new T.Mesh(new T.TorusGeometry(0.42, 0.045, 10, 36), X.mat("#1f2937", { m: 0.4 })); X.add(wheel, TX, 0.55, TZ + 1.25);
  // Роквеллийн заагч (100 хуваарь, хар C ба улаан B шкал)
  const [dcv, dc] = canvas(256, 256); dc.fillStyle = "#fbfbf7"; dc.fillRect(0, 0, 256, 256); dc.translate(128, 128);
  for (let i = 0; i < 100; i++) { const a = i / 100 * TAU, maj = i % 10 === 0, l = maj ? 20 : i % 5 === 0 ? 14 : 8; dc.strokeStyle = "#111827"; dc.lineWidth = maj ? 3 : 1.3; dc.beginPath(); dc.moveTo(Math.sin(a) * 118, -Math.cos(a) * 118); dc.lineTo(Math.sin(a) * (118 - l), -Math.cos(a) * (118 - l)); dc.stroke(); }
  dc.textAlign = "center"; dc.textBaseline = "middle";
  for (let i = 0; i < 100; i += 10) { const a = i / 100 * TAU; dc.font = F(17, 800); dc.fillStyle = "#111827"; dc.fillText(String(i), Math.sin(a) * 84, -Math.cos(a) * 84); const b = (i + 30) / 100 * TAU; dc.fillStyle = "#dc2626"; dc.font = F(16, 700); dc.fillText(String(i), Math.sin(b) * 60, -Math.cos(b) * 60); }
  dc.fillStyle = "#334155"; dc.font = F(17, 800); dc.fillText("C · 0.002 мм", 0, 30);
  const dial = new T.Group(); X.add(dial, TX - 0.42, 4.62, TZ + 0.62);
  const dface = new T.Mesh(new T.CircleGeometry(0.27, 40), new T.MeshBasicMaterial({ map: ctex(dcv), toneMapped: false })); dial.add(dface);
  const dbez = new T.Mesh(new T.TorusGeometry(0.28, 0.02, 8, 36), X.mat("#cbd5e1", { m: 0.8, r: 0.25 })); dial.add(dbez);
  const ng = new T.BoxGeometry(0.014, 0.22, 0.005); ng.translate(0, 0.09, 0); const needle = new T.Mesh(ng, X.mat("#dc2626", { r: 0.4 })); needle.position.z = 0.01; dial.add(needle);
  X.tag(dial, "Гүний заагч: 1 хуваарь = 0.002 мм (C шкал — хар, B шкал — улаан, 30 хуваариар шилжсэн)");
  const lcd = X.screen(0.62, 0.36, { px: 300, bg: "#0b1220", fg: "#7dffb2" }); X.add(lcd.mesh, TX + 0.38, 4.62, TZ + 0.62);
  const mon = board(X, 4.0, 2.5, { px: 1024, y: 0.9 }); X.add(mon.g, 1.5, 0, -2.4); X.tag(mon.g, "Хэмжилтийн дэлгэц: Викерсийн ул мөрийн дүрс (филяр шугамтай) эсвэл Роквеллийн гүн–хугацааны бичлэг");
  const map = board(X, 3.1, 2.4, { px: 900, y: 0.8 }); X.add(map.g, 5.5, 0, -1.0); map.g.rotation.y = -0.45; X.tag(map.g, "Дээжийн гадаргуу: ул мөрийн байрлал, 3d ба 2.5d зай (ISO 6507-1 / 6508-1)");
  [["refc", 1.4, "#334155"], ["refb", 2.3, "#94a3b8"]].forEach(([k, x, c]) => { const b = X.box(0.8, 0.12, 0.8, c, { m: 0.6, r: 0.3 }); X.add(b, x, 0, 1.8); X.tag(b, `${SMP[k].n} — гэрчилгээтэй, өдөр бүрийн шалгалтад`); });
  const tray = X.box(1.6, 0.06, 1.0, "#52525b", { m: 0.4 }); X.add(tray, 3.6, 0, 1.8); X.tag(tray, "Дээжийн тавиур: C45, 42CrMo4, DC01 хуудас, цементацилсан огтлол");
  [[3.2, "#9ca3af"], [3.75, "#8b95a3"], [4.25, "#111827"]].forEach(([x, c]) => { const q = X.cyl(0.22, 0.22, 0.18, c, { m: 0.5, r: 0.35 }); X.add(q, x, 0.06, 1.8); });
  X.label("Хатуулаг хэмжигч", [TX, 5.55, TZ]); X.label("Эталон блок", [1.85, 0.6, 1.8]);
  const lbl = X.label("", [TX, 6.05, TZ], { cls: "big" });
  // дээжийн нүүрний текстур
  const [fcv, fc] = canvas(256, 256), ftex = ctex(fcv); let spMesh = null, spFace = null;
  function buildSpec() {
    while (spm.children.length) { const o = spm.children.pop(); o.traverse((q) => { if (q.geometry) q.geometry.dispose(); if (q.material && q.material !== faceM && !q.material.userData?.shared) q.material.dispose(); }); }
    const s = smp(), sz = s.w / 50, th = Math.max(0.03, Math.min(0.3, s.t / 50));
    if (s.kind === "case") { const bk = X.cyl(0.42, 0.42, 0.3, "#111827", { r: 0.7 }); spm.add(bk); spMesh = bk; }
    else if (s.kind === "rnd") { spMesh = X.cyl(sz / 2, sz / 2, 0.3, s.col, { m: 0.75, r: 0.3 }); spm.add(spMesh); }
    else { spMesh = X.box(sz, th, sz, s.col, { m: 0.7, r: 0.3 }); spm.add(spMesh); }
    const top = s.kind === "blk" ? th : 0.3; spFace = new T.Mesh(s.kind === "blk" ? new T.PlaneGeometry(sz, sz) : new T.CircleGeometry(s.kind === "case" ? 0.42 : sz / 2, 40), faceM);
    spFace.rotation.x = -Math.PI / 2; spFace.position.y = top + 0.002; spm.add(spFace); spm.userData.top = top; X.tag(spm, s.n);
  }
  const faceM = new T.MeshStandardMaterial({ map: ftex, roughness: 0.25, metalness: 0.6 });

  /* ---- төлөв ---- */
  let S = null, seed = 1, R = rng(1), lift = 0, turA = 0, dirty = true;
  const gT = gate(10);
  const fresh = () => ({ ph: "idle", t: 0, cur: null, ind: [], cyc: [], dv: 1, okRef: 0, okHV: 0, okCHD: 0, okDec: 0, chd: null, last: null });
  const toolOf = () => (S.ph === "read" ? 3 : meth().tool);
  function paintFace() {
    const s = smp(), W = 256; fc.fillStyle = s.kind === "case" ? "#111827" : s.col; fc.fillRect(0, 0, W, W);
    const R0 = s.kind === "case" ? W * (15 / 20) / 2 : W / 2, k = s.kind === "case" ? (W * 15 / 20) / s.w : W / s.w, ox = W / 2 - (s.kind === "case" ? R0 : W / 2), oy = W / 2;
    if (s.kind === "case") { const g = fc.createRadialGradient(W / 2, W / 2, R0 * 0.75, W / 2, W / 2, R0); g.addColorStop(0, "#b8bcc4"); g.addColorStop(0.92, "#8f949c"); g.addColorStop(1, "#5d6168"); fc.fillStyle = g; fc.beginPath(); fc.arc(W / 2, W / 2, R0, 0, TAU); fc.fill(); }
    else { const g = fc.createLinearGradient(0, 0, W, W); g.addColorStop(0, "rgba(255,255,255,0.25)"); g.addColorStop(1, "rgba(0,0,0,0.15)"); fc.fillStyle = g; fc.fillRect(0, 0, W, W); }
    for (const q of S.ind) { fc.fillStyle = q.ok ? "#111827" : "#b91c1c"; const r = Math.max(2, q.d * k * 0.5 * (s.kind === "case" ? 4 : 2)); fc.fillRect(ox + q.x * k - r, oy - q.y * k - r, 2 * r, 2 * r); }
    fc.strokeStyle = "#f59e0b"; fc.lineWidth = 2; const cx = ox + (+P.x) * k, cy = oy - (+P.y) * k; fc.beginPath(); fc.moveTo(cx - 8, cy); fc.lineTo(cx + 8, cy); fc.moveTo(cx, cy - 8); fc.lineTo(cx, cy + 8); fc.stroke();
    ftex.needsUpdate = true;
  }
  // байрлалын шалгалт: ирмэгээс ≥ 2.5d, бусад ул мөрөөс ≥ 3d, зузаан (Роквелл ≥ 10h / 15h, Викерс ≥ 1.5d)
  function check(x, y, d, hv) {
    const s = smp(), mm = meth(), why = [];
    const edge = s.kind === "blk" ? Math.min(x, s.w - x, s.w / 2 - Math.abs(y)) : s.w / 2 - Math.hypot(x - s.w / 2, y);
    if (edge < 2.5 * d) why.push(`ирмэг ${nf(edge, 2)} < 2.5d`);
    for (const q of S.ind) { const dd = Math.hypot(q.x - x, q.y - y); if (dd < 3 * Math.max(q.d, d)) { why.push(`зай ${nf(dd, 3)} мм < 3d`); break; } }
    const h = mm.rw ? (mm.N - clamp(hrOf(P.meth, hv), -40, 140)) * mm.Sd : 0;
    if (mm.rw && s.t < mm.k * h) why.push(`зузаан ${s.t} < ${mm.k}h`); if (!mm.rw && s.t < 1.5 * d) why.push("зузаан < 1.5d");
    return why;
  }
  function f0Act() {
    if (S.ph !== "idle" && S.ph !== "done") return X.note(S.ph === "read" ? "Эхлээд диагоналиудаа хэмж (d₁, d₂)" : "Хэмжилтийн мөчлөг явагдаж байна", true);
    const s = smp(), mk = P.meth, mm = meth(), x = +P.x, y = +P.y;
    if (s.kind === "case" && (x < 0 || x > s.w)) return X.note("Байрлал дээжээс гадуур", true);
    const hv0 = hvAt(s, x), hv = hv0 * (1 + s.sd * R.g()), d = dEst(mk, hv), why = check(x, y, d, hv);
    S.cur = { mk, x, y, hv, d, why, F: mm.F, d1t: 0, d2t: 0, d1: 0, d2: 0 };
    if (!mm.rw) { const dt = dV(mm.F, hv), de = 0.008 * R.g(); S.cur.d1t = dt * (1 + de); S.cur.d2t = dt * (1 - de); S.cur.d = dt; }
    S.ph = "approach"; S.t = 0; S.cyc = []; S.ct = 0; S.cycPh = ""; S.dv = 1; X.step(0);
    X.note(why.length ? `Анхааруул: ${why.join("; ")} — ул мөр хүчингүй болно` : mm.rw ? "Дээжийг тулгаж F₀ = 98.07 Н өгнө" : "Дээжийг тулгаж гадаргууг фокуслана", !!why.length);
  }
  function f1Act() {
    if (S.ph !== "pre") return X.note(S.ph === "idle" || S.ph === "done" ? "Эхлээд «Урьдчилсан ачаа F₀ / тулгах»" : "Одоогийн үе шат дуусахыг хүлээ", true);
    const mm = meth(); if (mm.rw) { const hr = hrOf(S.cur.mk, S.cur.hv), kc = S.cur.hv > 500 ? 0.01 : 0.025, ht = (mm.N - hr) * mm.Sd, th = smp().t < mm.k * ht ? 0.85 : 1;
      S.cur.hp = ht / (1 + kc * Math.log(3)) * th; S.cur.kc = kc; S.cur.he = 0.012 + 1.2e-5 * mm.F; S.cur.hr0 = hr; }
    S.ph = "load"; S.t = 0; X.note(`Үндсэн ачаа: F = ${nf(mm.F, mm.F < 10 ? 3 : 1)} Н; барих хугацаа ${+P.dw} с ${mm.rw ? "(ISO 6508-1: 2–6 с)" : "(ISO 6507-1: 10–15 с)"}`); X.step(1);
  }
  const hNow = () => { const c = S.cur; if (!c || !c.hp) return 0; const td = S.ph === "dwell" ? S.t : S.ph === "load" ? 0 : c.tdw || 0, hp = c.hp * (1 + c.kc * Math.log(1 + td / 2));
    if (S.ph === "load") return ease(S.t / 1.5) * (hp + c.he); if (S.ph === "dwell") return hp + c.he; if (S.ph === "unload") return hp + c.he * (1 - ease(S.t / 0.8)); return c.fin ?? 0; };
  function relAct() {
    if (S.ph !== "dwell") return X.note(S.ph === "load" ? "Ачаа өгөгдөж байна — хүлээ" : "Үндсэн ачаа өгөөгүй байна", true);
    if (S.t < 1) return X.note("Барих хугацаа хэт богино — дор хаяж 1 с", true);
    const c = S.cur; c.tdw = S.t; S.ph = "unload"; S.t = 0;
    const lim = meth().rw ? [2, 6] : [10, 15]; if (c.tdw < lim[0] - 0.3 || c.tdw > lim[1] + 0.3) c.why.push(`барих ${nf(c.tdw, 1)} с ∉ ${lim[0]}–${lim[1]} с`);
  }
  function finishUnload() {
    const c = S.cur, s = smp(), mm = METH[c.mk];
    if (mm.rw) {
      const hp = c.hp * (1 + c.kc * Math.log(1 + c.tdw / 2)); c.fin = hp; const hr = mm.N - hp / mm.Sd + 0.15 * R.g(); c.res = hr;
      if (hr < mm.lo || hr > mm.hi) c.why.push(`${mm.s} ${nf(hr, 1)} ∉ ${mm.lo}–${mm.hi}`);
      const ok = !c.why.length; S.ind.push({ x: c.x, y: c.y, d: c.d, ok }); S.last = c;
      const hvq = c.mk === "hrb" ? tab(HRB_I, hr) : c.mk === "hrc" ? tab(HRC_I, hr) : tab(HRC_I, (hr - 50.4) / 0.513);
      X.row([mm.s, s.s, +c.x.toFixed(2), +c.y.toFixed(2), Math.round(hp * 1000), `${nf(hr, 1)} ${mm.s}`, `≈ ${Math.round(hvq)} HV`, ok ? "✓" : `✗ ${c.why.join("; ")}`]);
      if (s.hrc && c.mk === "hrc" && ok) { const e = hr - s.hrc; if (Math.abs(e) <= 1.5) { S.okRef = 1; X.step(2); } X.note(`Эталон: ${nf(hr, 1)} HRC, гэрчилгээ ${s.hrc} → алдаа ${e >= 0 ? "+" : ""}${nf(e, 1)} HRC (зөвшөөрөх ±1.5, ISO 6508-2)`, Math.abs(e) > 1.5); }
      else X.note(`${nf(hr, 1)} ${mm.s} (h = ${nf(hp * 1000, 1)} мкм; HR = ${mm.N} − h/${mm.Sd})${ok ? "" : " — хүчингүй: " + c.why.join("; ")}`, !ok);
      S.ph = "retract"; S.t = 0; S.next = "done"; paintFace(); X.step(3);
    } else { S.ph = "read"; S.t = 0; S.dv = 1; X.note("Объектив эргэж ирлээ — шугамыг диагоналийн нөгөө үзүүрт тааруулаад «d₁ тэмдэглэх»"); }
    dirty = true;
  }
  function dAct(k) {
    if (S.ph !== "read") return X.note("Викерсийн ул мөр хэмжихэд бэлэн биш", true);
    const c = S.cur, L = +P.L / 1000;
    if (k === 1) { c.d1 = L; S.dv = 2; X.note(`d₁ = ${nf(L * 1000, 1)} мкм — дүрсийг 90° эргүүлэв, d₂-г хэмж`); dirty = true; return; }
    if (!c.d1) return X.note("Эхлээд d₁-г тэмдэглэ", true);
    c.d2 = L; const d = (c.d1 + c.d2) / 2, hv = 0.1891 * c.F / (d * d), asym = Math.abs(c.d1 - c.d2) / d * 100, s = smp(), mm = METH[c.mk];
    if (asym > 5) c.why.push(`|d₁ − d₂| ${nf(asym, 1)} % > 5 %`);
    const ok = !c.why.length, hvT = 0.1891 * c.F / ((c.d1t + c.d2t) / 2) ** 2, eM = (hv - hvT) / hvT * 100; c.res = hv;
    S.ind.push({ x: c.x, y: c.y, d: c.d, ok }); S.last = c;
    X.row([mm.s, s.s, +c.x.toFixed(2), +c.y.toFixed(2), Math.round(d * 10000) / 10, `${Math.round(hv)} ${mm.s}`, hv >= 240 ? `≈ ${nf(hv2hrc(hv), 1)} HRC` : `≈ ${nf(hv2hrb(hv), 0)} HRB`, ok ? "✓" : `✗ ${c.why.join("; ")}`]);
    if (Math.abs(eM) <= 2 && ok) { S.okHV = 1; X.step(3); }
    if (s.kind === "case" && ok && c.mk !== "hv10") { S.pts = (S.pts || []).concat([[c.x, Math.round(hv)]]).sort((a, b) => a[0] - b[0]); X.step(4); }
    X.note(`${Math.round(hv)} ${mm.s}: d = (${nf(c.d1 * 1000, 1)} + ${nf(c.d2 * 1000, 1)})/2 мкм; хэмжилтийн алдаа ${eM >= 0 ? "+" : ""}${nf(eM, 1)} %${ok ? "" : " — хүчингүй: " + c.why.join("; ")}`, !ok || Math.abs(eM) > 2);
    S.ph = "retract"; S.t = 0; S.next = "done"; paintFace(); setChart(); dirty = true;
  }
  function nextAct() {
    if (S.ph !== "idle" && S.ph !== "done") return X.note("Хэмжилт дуусаагүй байна", true);
    const s = smp(), st = +P.st || 0.1, rows = [-0.25, 0, 0.25];
    if (s.kind === "case") { S.zz = ((S.zz || 0) + 1) % 3; X.setParam("x", +clamp(+P.x + st, 0, s.w).toFixed(2)); X.setParam("y", rows[S.zz]); }
    else X.setParam("x", +clamp(+P.x + Math.max(st, 3 * (S.last?.d || 0.3) + 0.2), 0, s.w).toFixed(2));
    paintFace(); dirty = true;
  }
  function chdAct() {
    const s = smp(); if (s.kind !== "case") return X.note("CHD-г зөвхөн цементацилсан огтлол дээр тодорхойлно", true);
    const p = (S.pts || []).slice().sort((a, b) => a[0] - b[0]); if (p.length < 4) return X.note("Дор хаяж 4 хүчинтэй HV1/HV0.5 цэг хэрэгтэй (гадаргуугаас 550 HV-ээс доош хүртэл)", true);
    let chd = null; for (let i = 1; i < p.length; i++) if (p[i - 1][1] >= 550 && p[i][1] < 550) { chd = lerp(p[i - 1][0], p[i][0], (p[i - 1][1] - 550) / (p[i - 1][1] - p[i][1])); break; }
    if (chd == null) return X.note(p[p.length - 1][1] >= 550 ? "Бүх цэг 550 HV-ээс дээш — гүн рүү үргэлжлүүл" : "550 HV-ээс дээш цэг алга — гадаргуу руу ойртуул", true);
    const surf = p[0][0] <= 0.2 ? hv2hrc(p[0][1]) : null, okU = chd >= CHD_LO && chd <= CHD_HI && (surf == null || surf >= HRC_MIN), okT = CS.chd >= CHD_LO && CS.chd <= CHD_HI && hv2hrc(hvCase(0.1)) >= HRC_MIN;
    const err = chd - CS.chd; S.chd = chd; S.okCHD = Math.abs(err) <= 0.05 ? 2 : Math.abs(err) <= 0.1 ? 1 : 0; S.okDec = okU === okT ? 1 : 0; X.step(5); setChart();
    const sc = (S.okRef ? 20 : 0) + (S.okHV ? 20 : 0) + S.okCHD * 20 + (S.okDec ? 20 : 0);
    X.result(`<b>CHD₅₅₀ = ${nf(chd, 2)} мм</b> (${p.length} цэг, 550 HV хоорондох шугаман интерполяц, ISO 2639). Гадаргуу ${surf == null ? "— (x ≤ 0.2 мм цэг алга)" : `${nf(surf, 1)} HRC (ISO 18265)`}. ` +
      `Шаардлага ${CHD_LO}…${CHD_HI} мм, ≥ ${HRC_MIN} HRC → <b>${okU ? "ТЭНЦСЭН" : "ТЭНЦЭЭГҮЙ"}</b>.<br>Бодит загвар: CHD ${nf(CS.chd, 2)} мм (зөрүү ${err >= 0 ? "+" : ""}${nf(err, 2)} мм); ` +
      `цементаци ${CS.Tc} °C, ${CS.tc} ц, C_p ${nf(CS.Cp, 2)} %, 2√(Dt) = ${nf(CS.Lm, 2)} мм, голын хатуулаг ${CS.core} HV.<br>Оноо: эталон ${S.okRef ? 20 : 0} · HV хэмжилт ${S.okHV ? 20 : 0} · CHD ${S.okCHD * 20} · шийдвэр ${S.okDec ? 20 : 0} → <b>${sc}/100</b>`);
  }
  /* ---- дүрслэл ---- */
  const BG = {}; let bgKey = "";
  function micro(c, W, H) {   // ул мөрийн орчны бүтэц (нитал 2 %) — дээж ба байрлалаар seed-тэй, нэг удаа зурж хадгална
    const s = smp(), key = `${P.smp}|${Math.round(S.cur.x * 20)}|${Math.round(S.cur.y * 20)}`;
    if (bgKey !== key) { bgKey = key; const [cv, q] = BG.cv ? [BG.cv, BG.q] : canvas(W, H); BG.cv = cv; BG.q = q; const r = rng((S.cur.x * 997 + S.cur.y * 131 + seed) >>> 0);
      const hard = clamp((S.cur.hv - 150) / 650, 0, 1); q.fillStyle = `rgb(${Math.round(lerp(214, 176, hard))},${Math.round(lerp(208, 172, hard))},${Math.round(lerp(196, 168, hard))})`; q.fillRect(0, 0, W, H);
      if (hard > 0.3) { q.lineCap = "round"; for (let i = 0; i < 900; i++) { const x = r() * W, y = r() * H, a = r() * Math.PI, l = 6 + r() * 26; q.strokeStyle = `rgba(60,60,70,${0.08 + 0.18 * hard * r()})`; q.lineWidth = 1 + r() * 2; q.beginPath(); q.moveTo(x, y); q.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); q.stroke(); } }
      else { for (let i = 0; i < 160; i++) { const x = r() * W, y = r() * H, rr = 18 + r() * 40; q.strokeStyle = "rgba(70,60,50,0.35)"; q.lineWidth = 1.5; q.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * TAU + r() * 0.3, px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; if (k) q.lineTo(px, py); else q.moveTo(px, py); } q.stroke(); if (r() < 0.4) { q.fillStyle = "rgba(60,50,45,0.35)"; q.beginPath(); q.arc(x, y, rr * 0.5, 0, TAU); q.fill(); } } }
      if (s.kind === "case" && S.cur.x < 3) { const k = W / (S.view || 0.25); const ex = W / 2 - S.cur.x * k; if (ex > 0) { q.fillStyle = "#1f2937"; q.fillRect(0, 0, ex, H); } } }
    c.drawImage(BG.cv, 0, 0);
  }
  function drawMon() {
    const mm = meth(), c0 = S.cur, key = mm.rw || !c0 || (S.ph !== "read" && S.ph !== "retract" && S.ph !== "done") ? `rw|${S.ph}|${S.cyc.length}|${c0 ? nf(c0.res ?? 0, 1) : ""}|${P.meth}` : `v|${S.dv}|${P.L}|${c0.d1}|${S.ph}`;
    if (!drawKey(mon.scr, key)) return;
    mon.scr.set((c, W, H) => {
      if (!mm.rw && c0 && (S.ph === "read" || (S.last === c0 && c0.d2))) {
        const dt = S.dv === 1 ? c0.d1t : c0.d2t, fov = Math.max(2.4 * c0.d, 0.07); S.view = fov; const k = W / fov, cx = W / 2, cy = H / 2 - 20, r = dt * k / 2, r2 = (S.dv === 1 ? c0.d2t : c0.d1t) * k / 2;
        micro(c, W, H);
        const fcs = ["#3f3f46", "#52525b", "#27272a", "#71717a"]; [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dy], i) => { const [ax, ay] = [[cx - r, cy], [cx, cy - r2], [cx + r, cy], [cx, cy + r2]][i], [bx, by] = [[cx, cy - r2], [cx + r, cy], [cx, cy + r2], [cx - r, cy]][i];
          c.fillStyle = fcs[i]; c.beginPath(); c.moveTo(cx, cy); c.lineTo(ax, ay); c.lineTo(bx, by); c.closePath(); c.fill(); void dx; void dy; });
        c.strokeStyle = "#0a0a0a"; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - r, cy); c.lineTo(cx, cy - r2); c.lineTo(cx + r, cy); c.lineTo(cx, cy + r2); c.closePath(); c.stroke();
        const L = +P.L / 1000 * k, xl = cx - r, xr = xl + L, good = Math.abs(+P.L / 1000 - dt) / dt <= 0.005;
        c.strokeStyle = good ? "#22c55e" : "#f59e0b"; c.lineWidth = 3; [xl, xr].forEach((x) => { c.beginPath(); c.moveTo(x, 20); c.lineTo(x, H - 70); c.stroke(); });
        c.fillStyle = "rgba(15,23,42,0.82)"; c.fillRect(0, H - 62, W, 62);
        txt(c, `${mm.s} · ${S.dv === 1 ? "d₁ (хэвтээ)" : "d₂ (90° эргүүлсэн)"} · шугамын зай ${nf(+P.L, 1)} мкм${good ? " — тааруулсан" : ""}`, 18, H - 42, { f: F(24, 800), c: good ? "#86efac" : "#fde68a" });
        txt(c, `d₁ = ${c0.d1 ? nf(c0.d1 * 1000, 1) : "—"} мкм   d₂ = ${c0.d2 ? nf(c0.d2 * 1000, 1) : "—"} мкм   ${c0.d2 ? `HV = ${Math.round(c0.res)}` : ""}`, 18, H - 14, { f: F(22, 700), c: "#e2e8f0" });
        const sb = fov > 0.3 ? 0.1 : fov > 0.12 ? 0.05 : 0.02; c.fillStyle = "#0f172a"; c.fillRect(W - 40 - sb * k, 26, sb * k, 8); txt(c, `${sb * 1000} мкм`, W - 40 - sb * k / 2, 50, { f: F(20, 800), a: "center", halo: "#ffffff" });
        return;
      }
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
      txt(c, mm.rw ? `Роквелл ${mm.s}: F₀ = 98.07 Н, F = ${nf(mm.F, 1)} Н, HR = ${mm.N} − h/${mm.Sd}` : `Викерс ${mm.s}: F = ${nf(mm.F, 3)} Н — «Урьдчилсан ачаа/тулгах» → «Үндсэн ачаа» → «Ачаа авах»`, 18, 28, { f: F(24, 800) });
      const pts = S.cyc.map((q) => [q[0], q[1]]);
      const G = gplot(c, 8, 50, W * 0.66, H - 60, [{ pts, c: "#2563eb", w: 4 }], { fs: 18, xr: [0, Math.max(8, pts.length ? pts[pts.length - 1][0] + 1 : 8)], yr: [0, Math.max(150, ...pts.map((q) => q[1] + 20))], xl: "t, с", yl: "h, мкм (F₀-оос)" });
      void G;
      const r0 = S.last && METH[S.last.mk]?.rw ? S.last : null;
      txt(c, r0 ? nf(r0.res, 1) : "—", W * 0.84, H * 0.42, { f: F(96, 800), a: "center", c: "#0f172a" }); txt(c, r0 ? METH[r0.mk].s : mm.s, W * 0.84, H * 0.42 + 70, { f: F(30, 800), a: "center", c: "#475569" });
      txt(c, ({ idle: "бэлэн", approach: "тулгаж байна", pre: "F₀ — тэглэв", load: "F өгч байна", dwell: `барьж байна ${nf(S.t, 1)} с`, unload: "F₁ авч байна", read: "хэмжих", retract: "буулгаж байна", done: "дууссан" })[S.ph] || "", W * 0.84, H * 0.42 + 120, { f: F(24, 700), a: "center", c: "#2563eb" });
    });
  }
  function drawMap() {
    const s = smp(), key = `${P.smp}|${S.ind.length}|${P.x}|${P.y}|${P.meth}`; if (!drawKey(map.scr, key)) return;
    map.scr.set((c, W, H) => {
      c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); txt(c, `${s.s}: ${S.ind.length} ул мөр · одоогийн (${nf(+P.x, 2)}; ${nf(+P.y, 2)}) мм`, 16, 24, { f: F(20, 800) });
      const win = s.kind === "case" ? 2.0 : 8, k = (H - 70) / win, x0 = 20, y0 = 50, cxm = s.kind === "case" ? Math.max(win / 2 - 0.2, +P.x) : +P.x, cym = s.kind === "case" ? 0 : +P.y;
      c.save(); c.beginPath(); c.rect(x0, y0, W - 40, H - 70); c.clip(); c.fillStyle = s.kind === "case" ? "#9ca3af" : "#cbd5e1"; c.fillRect(x0, y0, W - 40, H - 70);
      const PX = (x) => x0 + (W - 40) / 2 + (x - cxm) * k, PY = (y) => y0 + (H - 70) / 2 - (y - cym) * k;
      if (s.kind === "case") { c.fillStyle = "#1f2937"; c.fillRect(x0, y0, PX(0) - x0, H - 70); c.fillStyle = "rgba(15,23,42,0.18)"; c.fillRect(PX(0), y0, CS.Lm * k * 0.9, H - 70); }
      const dn = dEst(P.meth, hvAt(s, +P.x));
      for (const q of S.ind) { c.strokeStyle = "rgba(220,38,38,0.35)"; c.setLineDash([5, 4]); c.beginPath(); c.arc(PX(q.x), PY(q.y), 3 * q.d * k, 0, TAU); c.stroke(); c.setLineDash([]);
        c.fillStyle = q.ok ? "#0f172a" : "#dc2626"; const rr = Math.max(3, q.d * k / 2); c.beginPath(); c.moveTo(PX(q.x) - rr, PY(q.y)); c.lineTo(PX(q.x), PY(q.y) - rr); c.lineTo(PX(q.x) + rr, PY(q.y)); c.lineTo(PX(q.x), PY(q.y) + rr); c.closePath(); c.fill(); }
      c.strokeStyle = "#f59e0b"; c.lineWidth = 3; c.beginPath(); c.arc(PX(+P.x), PY(+P.y), Math.max(5, dn * k / 2), 0, TAU); c.stroke(); c.beginPath(); c.arc(PX(+P.x), PY(+P.y), 3 * dn * k, 0, TAU); c.setLineDash([6, 5]); c.stroke(); c.setLineDash([]);
      c.restore(); const sb = s.kind === "case" ? 0.5 : 2; c.fillStyle = "#0f172a"; c.fillRect(x0 + 10, H - 14, sb * k, 6); txt(c, `${sb} мм`, x0 + 16 + sb * k, H - 11, { f: F(17, 800) });
      if (s.kind === "case") txt(c, "← гадаргуу (x = 0)", x0 + 6, y0 + 16, { f: F(17, 800), c: "#f8fafc" });
      txt(c, "тасархай тойрог — 3d", W - 20, H - 11, { f: F(17, 700), a: "right", c: "#b91c1c" });
    });
  }
  function setChart() {
    X.plotClear();
    if (P.ch === "cyc") { X.chartCfg({ x: "t, с", y: "h, мкм (F₀-оос)", type: "line", series: [{ n: "Гүн h(t)", c: "#2563eb" }], lines: [], xr: undefined, yr: undefined }); X.plotSet(0, S.cyc.map((q) => [q[0], q[1]])); return; }
    const p = (S.pts || []).slice().sort((a, b) => a[0] - b[0]);
    X.chartCfg({ x: "Гадаргуугаас зай x, мм", y: "HV1", type: "both", series: [{ n: "Хэмжсэн HV", c: "#2563eb" }, { n: "CHD", c: "#dc2626" }], lines: [{ y: 550, n: "550 HV (ISO 2639)", c: "#dc2626" }], xr: [0, 2.5], yr: [300, 850] });
    X.plotSet(0, p); if (S.chd != null) X.plotSet(1, [[S.chd, 300], [S.chd, 550]]);
  }
  function status() {
    const mm = meth(); switch (S.ph) {
      case "idle": case "done": return `${mm.s} · ${smp().s} · x = ${nf(+P.x, 2)} мм${S.last ? ` · сүүлийн ${nf(S.last.res, mm.rw ? 1 : 0)}` : ""}`;
      case "approach": return "Дээжийг тулгаж байна"; case "pre": return mm.rw ? "F₀ = 98.07 Н, заагч тэг — «Үндсэн ачаа»" : "Фокуслав — «Үндсэн ачаа»";
      case "load": return "Үндсэн ачаа өгч байна"; case "dwell": return `Барьж байна ${nf(S.t, 1)} с — «Ачаа авах, унших»`;
      case "unload": return "Ачаа авч байна"; case "read": return `Диагональ хэмжих: ${S.dv === 1 ? "d₁" : "d₂"}`; case "retract": return "Дээжийг буулгаж байна"; default: return "";
    }
  }
  const I = {
    title: "Роквелл ба Викерсийн хатуулаг, цементацилсан давхаргын бичил хатуулгийн профиль (CHD)",
    goal: "Эталон блокоор хэмжигчийг шалгаж (±1.5 HRC), Роквеллийн мөчлөгийг (F₀ → F → F₀) гүйцэтгэн <b>HR = N − h/S</b>-ийг ол; Викерсийн ул мөрийн хоёр диагоналийг филяр шугамаар хэмжиж <b>HV = 0.1891·F/d²</b>-ыг тооцоол; " +
      "цементацилсан 16MnCr5 огтлол дээр HV1 цэгүүдийг шатлан (≥ 3d) тавьж <b>CHD₅₅₀</b>-ийг тодорхойлж зурагтай (0.8…1.2 мм, ≥ 58 HRC) тулгаад тэнцсэн эсэхийг шийд.",
    kit: ["Универсал хатуулаг хэмжигч (ISO 6508-2 / 6507-2-оор баталгаажсан), хүчний мэдрэгч", "Алмаазан конус 120° (r = 0.2 мм), хайлшин бөмбөлөг Ø1.5875 мм, Викерсийн пирамид 136°", "Объектив ×10/×40, филяр окуляр/камер (0.5 мкм)", "Эталон блок 62.3 HRC, 84.6 HRBW (ISO 6508-3)", "Дээж: C45 +N, 42CrMo4 +QT, DC01 0.8 мм, 16MnCr5 цементацилсан огтлол (бакелит, өнгөлсөн, нитал 2 %)"],
    theory: "<p><b>Роквелл (ISO 6508-1):</b> урьдчилсан ачаа F₀ = 98.07 Н-оор тэг тогтоож, нэмэлт F₁-ийг 1–8 с-д өгөөд нийт F-ийг 2–6 с барина; F₁-ийг авсны дараа F₀ доорх байнгын гүний өсөлт h-ээр HR = N − h/S. " +
      "HRC, HRA: N = 100, S = 0.002 мм (конус); HRBW: N = 130, S = 0.002 мм (бөмбөлөг). Хүчинтэй муж: HRC 20–70, HRA 20–95, HRBW 10–100 (ISO 6508-1). Дээжийн зузаан ≥ 10h (конус), ≥ 15h (бөмбөлөг); ул мөр хоорондын зай ≥ 3d, ирмэгээс ≥ 2.5d.</p>" +
      "<p><b>Викерс (ISO 6507-1):</b> HV = 0.102·2F·sin(136°/2)/d² = 0.1891·F/d² (F — Н, d — мм, d = (d₁ + d₂)/2) = 1.8544·F(кгс)/d². Барих хугацаа 10–15 с; |d₁ − d₂| ≤ 5 %; зузаан ≥ 1.5d; зай ≥ 3d (ган), ирмэг ≥ 2.5d. " +
      "Бичил хатуулаг HV1, HV0.5 нь давхаргын профайлд; HV10 том ул мөр үлдээдэг тул ойрын цэгүүд бие биендээ нөлөөлнө.</p>" +
      "<p><b>Цементаци:</b> C(x) = C_c + (C_p − C_c)·erfc(x/2√(Dt)), D = 0.47·e^{−1.6C}·e^{−(37000 − 6600C)/RT} см²/с (Тиббеттс). Хатаасан ба 180 °C-д чөлөөлсөн мартенситийн HV ≈ 190 + 1050C (C < 0.6 %), C > 0.8 %-д үлдэгдэл аустенитаар буурна — сургалтын утга. " +
      "<b>CHD</b> (ISO 2639 / ISO 18203) — HV1-ээр 550 HV хүрэх гадаргуугаас зай; хоёр хөрш цэгийн хооронд шугаман интерполяц. <b>Хөрвүүлэлт</b> HV ↔ HRC ↔ HRB — ISO 18265 (зөвхөн ойролцоо, марк бүрийн хүснэгтээр).</p>",
    safety: "Дээжийг ширээн дээр тогтвортой, гадаргууг ачааны тэнхлэгт перпендикуляр тавина; бөөрөнхий гадаргууд V призм ашиглана — эс бөгөөс дээж ойж гэмтээнэ. Ачаа өгөх үед ширээ, шураг, индентор орчимд гар бүү хүргэ. " +
      "Алмаазан инденторыг цохиж, хатуулаг нь хэмжүүрээс дээш (> 70 HRC) дээж дээр хэрэглэхгүй; хагарсан конусыг шууд соль. Бакелитэнд цутгах, өнгөлөх, нитал (азотын хүчил + спирт) — татах шүүгээ, нүдний шил, нитрил бээлий.",
    steps: ["Дээж, аргыг сонгоод «Урьдчилсан ачаа F₀ / тулгах»", "«Үндсэн ачаа» өгч стандарт хугацаанд барина", "Эталон блок дээр HRC хэмжиж хэмжигчийг шалгах (±1.5 HRC)", "Викерсийн d₁, d₂-ийг филяр шугамаар хэмжиж HV тооцох", "Цементацилсан огтлол дээр HV1 цэгүүдийг «Дараагийн цэг»-ээр шатлан авах", "«CHD тооцох» — шаардлагатай тулгаж шийдвэр гаргах"],
    params: [
      { k: "smp", n: "Дээж", opts: Object.keys(SMP).map((k) => [k, SMP[k].n]), v: "refc" },
      { k: "meth", n: "Арга, шатлал", opts: Object.keys(METH).map((k) => [k, METH[k].n]), v: "hrc" },
      { k: "dw", n: "Барих хугацаа", u: "с", min: 1, max: 20, step: 1, v: 4 },
      { k: "x", n: "Байрлал x (огтлолд — гадаргуугаас)", u: "мм", min: 0, max: 40, step: 0.01, v: 20 },
      { k: "y", n: "Байрлал y", u: "мм", min: -15, max: 15, step: 0.05, v: 0 },
      { k: "st", n: "«Дараагийн цэг»-ийн алхам", opts: [[0.05, "0.05 мм"], [0.1, "0.10 мм"], [0.2, "0.20 мм"]], v: 0.1 },
      { k: "L", n: "Филяр шугамын зай (Викерс)", u: "мкм", min: 10, max: 700, step: 0.5, v: 100 },
      { k: "ch", n: "График", opts: [["prof", "HV1 профиль, CHD"], ["cyc", "Роквеллийн мөчлөг h(t)"]], v: "prof" },
    ],
    actions: [{ k: "f0", n: "Урьдчилсан ачаа F₀ / тулгах", pri: true, icon: "plus" }, { k: "f1", n: "Үндсэн ачаа F", icon: "zap" }, { k: "rel", n: "Ачаа авах, унших", icon: "check" },
      { k: "d1", n: "d₁ тэмдэглэх", icon: "rec" }, { k: "d2", n: "d₂ тэмдэглэх", icon: "rec" }, { k: "next", n: "Дараагийн цэг", icon: "play" }, { k: "chd", n: "CHD тооцох", icon: "eye" }],
    chart: { x: "Гадаргуугаас зай x, мм", y: "HV1", type: "both", series: [{ n: "Хэмжсэн HV", c: "#2563eb" }, { n: "CHD", c: "#dc2626" }], lines: [{ y: 550, n: "550 HV", c: "#dc2626" }], xr: [0, 2.5], yr: [300, 850] },
    cols: ["Арга", "Дээж", "x, мм", "y, мм", "h / d, мкм", "Үр дүн", "Хөрвүүлэлт (ISO 18265)", "Хүчинтэй"],
    view: { pos: [0.2, 5.8, 13.6], target: [0.4, 2.4, -0.4] },
    reset() { seed = newSeed(); R = rng(seed); caseInit(rng(seed ^ 0x5bd1e995)); S = fresh(); S.pts = []; lift = 0; buildSpec(); paintFace(); setChart(); X.result(null); setS(lcd, [meth().s, "бэлэн"]); dirty = true; bgKey = ""; },
    onParam(k) {
      const mid = ["approach", "pre", "load", "dwell", "unload", "read"].includes(S.ph);
      if (k === "smp") { if (mid) { S.ph = "retract"; S.t = 0; S.next = "idle"; } else if (S.ph === "retract") S.next = "idle"; S.ind = []; S.pts = []; S.chd = null; S.zz = 0; S.last = null; const s = smp(); X.setParam("x", s.kind === "case" ? 0.15 : s.w / 2); X.setParam("y", 0); buildSpec(); paintFace(); setChart(); }
      if (k === "meth") { X.setParam("dw", meth().rw ? 4 : 13); if (mid) { S.ph = "retract"; S.t = 0; S.next = "idle"; X.note("Арга солигдсон — мөчлөг тасарлаа", true); } }
      if (k === "x" || k === "y") paintFace();
      if (k === "ch") setChart();
      dirty = true;
    },
    onAction(k) { if (k === "f0") f0Act(); else if (k === "f1") f1Act(); else if (k === "rel") relAct(); else if (k === "d1") dAct(1); else if (k === "d2") dAct(2); else if (k === "next") nextAct(); else if (k === "chd") chdAct(); dirty = true; },
    tick(dt) {
      dt = Math.min(dt, 0.05); const ph = S.ph;
      if (ph === "approach") { S.t += dt; lift = ease(S.t / 1.0); wheel.rotation.z -= dt * 4; if (S.t >= 1) { S.ph = "pre"; S.t = 0; X.note(meth().rw ? "F₀ өгөгдлөө — заагч тэг; «Үндсэн ачаа»" : "Фокуслав — «Үндсэн ачаа»"); } dirty = true; }
      else if (ph === "load") { S.t += dt; if (S.t >= 1.5) { S.ph = "dwell"; S.t = 0; } dirty = true; }
      else if (ph === "dwell") { S.t += dt; if (!meth().rw && S.t >= +P.dw) relAct(); dirty = true; }
      else if (ph === "unload") { S.t += dt; if (S.t >= 0.8) finishUnload(); dirty = true; }
      else if (ph === "retract") { S.t += dt; lift = 1 - ease(S.t / 0.8); wheel.rotation.z += dt * 4; if (S.t >= 0.8) { S.ph = S.next || "done"; S.t = 0; lift = 0; } dirty = true; }
      if (S.cur && (ph === "pre" || ph === "load" || ph === "dwell" || ph === "unload") && meth().rw) { S.ct = (S.ct || 0) + dt; const lt = S.cyc.length ? S.cyc[S.cyc.length - 1][0] : -1;
        if (S.ct - lt >= 0.05 || ph !== S.cycPh) { S.cyc.push([+S.ct.toFixed(2), +(hNow() * 1000).toFixed(1)]); S.cycPh = ph; if (S.cyc.length > 400) S.cyc.shift(); if (P.ch === "cyc") X.plot(0, S.cyc[S.cyc.length - 1][0], S.cyc[S.cyc.length - 1][1]); } }
      anv.position.y = TIPS[toolOf()] - spm.position.y - (spm.userData.top || 0.3) - REST * (1 - lift);
      const tgt = -toolOf() * Math.PI / 2; let dA = tgt - turA; dA = Math.atan2(Math.sin(dA), Math.cos(dA)); turA += dA * Math.min(1, dt * 4); tur.rotation.y = turA;
      const h = meth().rw ? hNow() : 0; needle.rotation.z = (h / 0.002) / 100 * TAU;   // гүн ихсэхэд цагийн зүүний эсрэг
      if (gT(dt) && dirty) { dirty = false; drawMon(); drawMap(); setL(lbl, status());
        setS(lcd, S.ph === "dwell" ? [meth().s, `${nf(S.t, 1)} с`] : S.last ? [METH[S.last.mk].s, nf(S.last.res, METH[S.last.mk].rw ? 1 : 0)] : [meth().s, "бэлэн"]); }
    },
    read() {
      const s = smp(), mm = meth(), hv = hvAt(s, +P.x), d = dEst(P.meth, hv);
      return [["Арга", mm.s], ["F₀ / F", mm.rw ? `98.07 / ${nf(mm.F, 1)}` : `— / ${nf(mm.F, 3)}`, "Н"], ["Төлөв", status()], ["Зай ≥ 3d / ирмэг ≥ 2.5d (төлөвлөх)", `${nf(3 * d, 2)} / ${nf(2.5 * d, 2)}`, "мм"],
        ["Гүн h (F₀-оос)", mm.rw ? nf(hNow() * 1000, 1) : "—", "мкм"], ["Сүүлийн үр дүн", S.last ? `${nf(S.last.res, METH[S.last.mk].rw ? 1 : 0)} ${METH[S.last.mk].s}` : "—"], ["Профилийн цэг", String((S.pts || []).length)], ["CHD₅₅₀", S.chd != null ? nf(S.chd, 2) : "—", "мм"]];
    },
    busy: () => S.ph !== "idle" && S.ph !== "done",
    snap: () => ({ s: Object.assign({}, S, { cyc: S.cyc.slice(-200) }), seed }),
    load(o) { if (!o || !o.s) return; seed = (o.seed >>> 0) || 1; R = rng(seed + 7 + (Array.isArray(o.s.ind) ? o.s.ind.length * 977 : 0)); caseInit(rng(seed ^ 0x5bd1e995)); S = numK(Object.assign(fresh(), o.s), fresh()); S.pts = Array.isArray(S.pts) ? S.pts : []; S.ind = Array.isArray(S.ind) ? S.ind : []; S.cyc = Array.isArray(S.cyc) ? S.cyc : [];
      { const PHS = ["approach", "pre", "load", "dwell", "unload", "read", "retract"]; if (PHS.includes(S.ph) ? !S.cur : S.ph !== "done") S.ph = "idle"; } lift = S.ph === "idle" || S.ph === "done" ? 0 : 1; buildSpec(); paintFace(); setChart(); dirty = true; bgKey = ""; },
    dispose() { ftex.dispose(); faceM.dispose(); },
  };
  return I;
};

/* ======================= flow — жинхэнэ хүчдэл–деформац, Холломон, Консидер, шахалт ба торхжилт ======================= */
M.flow = (X) => {
  const P = X.p;
  // Холломоны K (МПа), n — өрөөний T, зөөлрүүлсэн төлөв (Dieter; Kalpakjian–Schmid хүснэгт) — сургалтын утга; Z — хугарлын хөндлөн огтлолын агшилт
  const MAT = {
    al: { n: "Al 1100-O (зөөлрүүлсэн)", s: "Al 1100-O", K: 180, nn: 0.2, E: 69e3, Z: 0.85, col: "#d4d8de" },
    al6: { n: "Al 6061-O", s: "Al 6061-O", K: 205, nn: 0.2, E: 69e3, Z: 0.7, col: "#c9cdd3" },
    cu: { n: "Cu C11000 (зөөлрүүлсэн)", s: "Cu", K: 450, nn: 0.44, E: 117e3, Z: 0.8, col: "#c7834f" },
    br: { n: "Гууль CuZn30 (зөөлрүүлсэн)", s: "CuZn30", K: 895, nn: 0.49, E: 110e3, Z: 0.7, col: "#d4a83a" },
    st: { n: "Ган 1020 (зөөлрүүлсэн)", s: "1020", K: 700, nn: 0.22, E: 205e3, Z: 0.6, col: "#9aa3ad" },
    ss: { n: "Зэвэрдэггүй ган 304 (зөөлрүүлсэн)", s: "304", K: 1275, nn: 0.45, E: 193e3, Z: 0.7, col: "#b8bec6" },
  };
  // үрэлтийн хүчин зүйл m (τ = m·k) — сургалтын утга
  const LUB = { dry: { n: "Хуурай (тосолгоогүй)", m: 0.6 }, oil: { n: "Эрдэс тос", m: 0.3 }, mos: { n: "MoS₂ зуурмаг", m: 0.15 }, ptfe: { n: "PTFE хальс 0.1 мм", m: 0.05 } };
  const D0 = 10, H0 = 15, A0 = Math.PI * D0 * D0 / 4, LG0 = 50, LC = 60, DG = 14, LGR = 30, CAP = 300e3, KN = 1.0, S3 = Math.sqrt(3), RS = 0.012;
  const SCc = 0.08, SCt = 0.028, UXm = -1.6, Y0 = 1.6;
  const mat = () => MAT[P.mat] || MAT.cu, lub = () => LUB[P.lub] || LUB.oil, isC = () => P.typ !== "tens";
  const sigF = (m, e, rf) => { const ee = Math.max(e, 1e-7); return Math.min(m.E * ee, m.K * Math.pow(ee, m.nn)) * rf; };
  const bfac = (x) => (x < 1e-6 ? 1 : (1 + 2 / x) * Math.log(1 + x / 2));   // Бриджмэн: σ_дундаж/σ_экв, x = a/R
  const aR = (d) => (d <= 0 ? 0 : 1.1 * d * (1 - Math.exp(-d / 0.4)));    // хүзүүвчийн муруйлт a/R(ε − ε_u) (Ле Руа маягийн) — сургалтын утга
  const barrelB = (m, R, h) => (4 * m / S3) / (R / h + 2 * m / (3 * S3));   // Эбрахими–Нажафизаде (урвуу)
  const mFromB = (b, R, h) => (R / h) * b / (4 / S3 - 2 * b / (3 * S3));
  // багцын хэлбэлзэл: энэ дээжийн бодит K, n нь гарын авлагын утгаас ялгаатай (seed-ээс тогтоно)
  const MK = { K: 0, nn: 0, E: 0, Z: 0 }; let BK = 1, BN = 0;
  const mk = () => { const m = mat(); MK.K = m.K * BK; MK.nn = clamp(m.nn + BN, 0.05, 0.7); MK.E = m.E; MK.Z = m.Z; return MK; };
  const rfAt = (de) => Math.pow(Math.max(de, 1e-6) / 1e-3, RS);            // хурдны мэдрэмж σ ∝ ε̇^0.012

  /* ---- 3D: универсал машин 300 кН, шахах хавтан, шаантаг хавчаар, экстензометр, лазер микрометр ---- */
  const frame = "#334155";
  const baseU = X.rbox(3.4, 1.0, 1.8, 0.1, frame, { r: 0.5 }); X.add(baseU, UXm, 0, 0); X.tag(baseU, "Машины суурь: хос шураг, servo хөтлүүр");
  [-1.2, 1.2].forEach((dx) => { const c = X.cyl(0.09, 0.09, 7.0, "#94a3b8", { m: 0.85, r: 0.25 }); X.add(c, UXm + dx, 1.0, 0); });
  const yoke = X.rbox(3.0, 0.5, 0.8, 0.06, frame, { r: 0.5 }); X.add(yoke, UXm, 8.0, 0);
  X.tag(yoke, "Электромеханик универсал машин 300 кН (ISO 7500-1, 1-р анги)");
  const xh = new T.Group(); X.add(xh, UXm, 4, 0); xh.add(X.rbox(2.9, 0.45, 0.7, 0.06, "#475569", { r: 0.45 }));
  const cell = X.cyl(0.22, 0.22, 0.35, "#1e3a8a", { m: 0.5, r: 0.35 }); cell.position.y = -0.35; xh.add(cell); X.tag(xh, "Хөдлөх траверс ба хүчний мэдрэгч 300 кН");
  const ped = X.cyl(0.35, 0.4, 0.35, "#475569", { m: 0.6 }); X.add(ped, UXm, 1.0, 0);
  const cmpG = new T.Group(); X.add(cmpG);
  const pl1 = X.cyl(0.95, 0.95, 0.25, "#64748b", { m: 0.85, r: 0.18 }); pl1.position.set(UXm, Y0 - 0.25, 0); cmpG.add(pl1);
  const upG = new T.Group(); cmpG.add(upG); upG.add(X.cyl(0.95, 0.95, 0.25, "#64748b", { m: 0.85, r: 0.18 })); const ad = X.cyl(0.2, 0.2, 0.3, "#475569", { m: 0.6 }); ad.position.y = 0.25; upG.add(ad);
  X.tag(pl1, "Хатаасан шахах хавтан (≥ 58 HRC, Ra ≤ 0.4 мкм), бөмбөрцөг суурьтай");
  const tenG = new T.Group(); X.add(tenG);
  const gL = X.rbox(0.9, 1.0, 0.7, 0.06, "#1f2937", { r: 0.4 }); gL.position.set(UXm, 1.35, 0); tenG.add(gL);
  const gU = X.rbox(0.9, 1.0, 0.7, 0.06, "#1f2937", { r: 0.4 }); tenG.add(gU); X.tag(gL, "Шаантаг хавчаар (механик)");
  const exG = new T.Group(); tenG.add(exG); const exA = X.box(0.34, 0.035, 0.1, "#f8fafc", { m: 0.4 }), exB = X.box(0.34, 0.035, 0.1, "#f8fafc", { m: 0.4 }); exG.add(exA, exB);
  const exBody = X.box(0.08, 1, 0.14, "#0ea5e9", { r: 0.4 }); exG.add(exBody); X.tag(exA, `Хавчих экстензометр L₀ = ${LG0} мм (ISO 9513, 0.5 анги)`);
  const lzG = new T.Group(); tenG.add(lzG); [-0.42, 0.42].forEach((dx) => { const b = X.box(0.12, 0.3, 0.5, "#f59e0b", { r: 0.4 }); b.position.set(dx, -0.15, 0); lzG.add(b); });
  const lzBar = X.box(0.96, 0.1, 0.12, "#f59e0b", { r: 0.4 }); lzBar.position.set(0, -0.15, -0.3); lzG.add(lzBar);
  const beamM = new T.MeshBasicMaterial({ color: X.col("#ff2a2a"), toneMapped: false }), beam = new T.Mesh(new T.BoxGeometry(0.72, 0.012, 0.012), beamM); lzG.add(beam);
  X.tag(lzBar, "Лазер микрометр: хүзүүвчийн хамгийн бага диаметр d_min ба муруйлтын радиус R");
  // морфлогддог Lathe дээж: position ба normal-ийг гараар шинэчилнэ
  function morph(np, seg, m) {
    const pts = []; for (let i = 0; i < np; i++) pts.push(new T.Vector2(0.1, i * 0.01));
    const geo = new T.LatheGeometry(pts, seg), pos = geo.attributes.position, nor = geo.attributes.normal; pos.setUsage(T.DynamicDrawUsage); nor.setUsage(T.DynamicDrawUsage);
    const sn = new Float32Array(seg + 1), cs = new Float32Array(seg + 1); for (let j = 0; j <= seg; j++) { sn[j] = Math.sin(j / seg * TAU); cs[j] = Math.cos(j / seg * TAU); }
    const mesh = new T.Mesh(geo, m); mesh.frustumCulled = false; mesh.castShadow = true;
    const o = { mesh, np, R: new Float32Array(np), Y: new Float32Array(np), NR: new Float32Array(np), NY: new Float32Array(np),
      upd() { for (let j = 0; j <= seg; j++) for (let i = 0; i < np; i++) { const k = j * np + i; pos.setXYZ(k, o.R[i] * sn[j], o.Y[i], o.R[i] * cs[j]); nor.setXYZ(k, o.NR[i] * sn[j], o.NY[i], o.NR[i] * cs[j]); } pos.needsUpdate = nor.needsUpdate = true; } };
    return o;
  }
  function sideN(o, a, b) { for (let i = a; i <= b; i++) { const i0 = Math.max(a, i - 1), i1 = Math.min(b, i + 1), dy = o.Y[i1] - o.Y[i0], s = dy ? (o.R[i1] - o.R[i0]) / dy : 0, q = 1 / Math.sqrt(1 + s * s); o.NR[i] = q; o.NY[i] = -s * q; } }
  const spM = own(X, "#c7834f", { m: 0.85, r: 0.3 }); spM.side = T.DoubleSide;
  const cyl = morph(22, 40, spM), hl = morph(30, 32, spM), hu = morph(30, 32, spM);
  cmpG.add(cyl.mesh); tenG.add(hl.mesh, hu.mesh);
  X.tag(cyl.mesh, "Шахалтын дээж Ø10 × 15 мм (h₀/d₀ = 1.5, ASTM E9), дүрслэл 8:1");
  X.tag(hl.mesh, "Суналтын дээж Ø10 мм, L₀ = 50 мм = 5.65√S₀, L_c = 60 мм (ISO 6892-1), дүрслэл 2.8:1"); X.tag(hu.mesh, "Суналтын дээж — дээд хэсэг");
  const mon = board(X, 4.4, 2.7, { px: 1024, y: 0.9 }); X.add(mon.g, 3.7, 0, -2.5); X.tag(mon.g, "Хэмжилтийн программ: жинхэнэ σ–ε, F, шууд бичлэг");
  const ctl = X.rbox(0.7, 1.3, 0.55, 0.06, "#e2e8f0", { r: 0.5 }); X.add(ctl, UXm + 2.4, 0, 0.7);
  const ctlS = X.screen(0.56, 0.42, { px: 280, bg: "#0b1220", fg: "#7dffb2" }); X.add(ctlS.mesh, UXm + 2.4, 1.0, 0.98); X.tag(ctl, "Удирдлагын пульт: хурд, яаралтай зогсоол");
  const cal = new T.Group(); X.add(cal, 3.8, 0.05, 1.6); cal.add(X.box(2.6, 0.05, 0.22, "#d1d5db", { m: 0.85, r: 0.25 }));
  const jF = X.box(0.08, 0.05, 0.6, "#d1d5db", { m: 0.85, r: 0.25 }); jF.position.set(-1.25, 0, 0.35); cal.add(jF);
  const jM = new T.Group(); cal.add(jM); jM.add(X.box(0.5, 0.08, 0.3, "#9ca3af", { m: 0.7, r: 0.3 })); const jMj = X.box(0.08, 0.05, 0.6, "#d1d5db", { m: 0.85, r: 0.25 }); jMj.position.set(-0.21, 0, 0.35); jM.add(jMj);
  const calS = X.screen(0.42, 0.16, { px: 220, bg: "#cbd5c0", fg: "#111827" }); calS.mesh.rotation.x = -Math.PI / 2; calS.mesh.position.set(0.06, 0.085, 0.02); jM.add(calS.mesh);
  X.tag(cal, "Тоон штангенциркуль 0–150 мм, 0.01 мм");
  const tray = X.box(1.4, 0.05, 0.8, "#52525b", { m: 0.4 }); X.add(tray, 1.2, 0, 1.9); X.tag(tray, "Дээжүүд: шахалтын цилиндр, суналтын дээж");
  const trM = own(X, "#c7834f", { m: 0.85, r: 0.3 }); [0.85, 1.2, 1.55].forEach((x) => { const q = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 0.28, 20), trM); X.add(q, x, 0.19, 1.75); });
  const lbl = X.label("", [UXm, 8.75, 0], { cls: "big" });

  /* ---- төлөв ба загвар ---- */
  let S = null, SC = null, seed = 1, R = rng(1), dirty = true, sd = true, ctlKey = "";
  const gT = gate(10);
  const fresh = () => ({ ph: "idle", t: 0, eps: 0, eN: 0, h: H0, hf: H0, F: 0, Fmax: 0, eFm: 0, neck: 0, ext: 1, data: [], marks: [], fit: null, mMeas: null, meas: null, rec: 0, calX: 0, forge: 0 });
  const freshSC = () => ({ n: 0, K: 0, cons: 0, m: 0, f: 0 });
  const rateF = () => rfAt(isC() ? (+P.v || 5) / 60 / Math.max(S.h, 1) : (+P.v || 5) / 60 / LC);
  const CO = { e: 0, sf: 0, A: 0, Rb: 0, RM: 0, RT: 0, p: 0, b: 0 }, TE = { F: 0, sT: 0, eU: 0, eN: 0, ar: 0 };
  function comp() {   // шахалтын агшин төлөв (дахин ашиглах объект — tick-д шинэ объект үүсгэхгүй)
    const m = mk(), h = S.h, Rb = D0 / 2 * Math.sqrt(H0 / h), e = Math.log(H0 / h), mf = lub().m, sf = sigF(m, e, rateF());
    const b = barrelB(mf, Rb, h), dR = b * Rb * (H0 - h) / (4 * h), RM = dR / 3 + Math.sqrt(Math.max(Rb * Rb - 4 / 45 * dR * dR, 1e-6));
    CO.e = e; CO.sf = sf; CO.A = Math.PI * Rb * Rb; CO.Rb = Rb; CO.RM = RM; CO.RT = RM - dR; CO.p = sf * (1 + mf * 2 * Rb / (3 * S3 * h)); CO.b = b; return CO;
  }
  function tens() {   // суналтын агшин төлөв
    const m = mk(), rf = rateF();
    if (!S.neck) { const e = S.eps, s = sigF(m, e, rf); TE.F = s * A0 * Math.exp(-e); TE.sT = s; TE.eU = e; TE.eN = e; TE.ar = 0; return TE; }
    const eN = S.eN, ar = aR(eN - m.nn), s = sigF(m, eN, rf); TE.F = s * bfac(ar) * A0 * Math.exp(-eN); TE.sT = s; TE.eU = m.nn; TE.eN = eN; TE.ar = ar; return TE;
  }
  // суналтын дээжийн тэнхлэгийн профиль (дээд хагас, мм) — урьдчилан хуваарилсан массив
  const PR = new Float32Array(30), PY = new Float32Array(30); let pn = 0;
  const put = (r, y) => { PR[pn] = r; PY[pn] = y; pn++; };
  function tProfile(t) {
    const r0 = D0 / 2, rU = r0 * Math.exp(-t.eU / 2), rN = r0 * Math.exp(-t.eN / 2), Lp = LC * Math.exp(t.eU) + (S.neck ? KN * D0 * (Math.exp(t.eN - t.eU) - 1) : 0), w = 0.55 * D0, top = Lp / 2 + 5 + LGR;
    pn = 0; put(0.0005, 0); put(rN, 0);
    for (let k = 0; k < 20; k++) { const y = Lp / 2 * Math.pow(k / 19, 1.4); put(rU - (rU - rN) * Math.exp(-((y / w) ** 2)), y); }
    for (let k = 1; k <= 4; k++) { const a = k / 4 * Math.PI / 2; put(rU + (DG / 2 - rU) * (1 - Math.cos(a)), Lp / 2 + 5 * Math.sin(a)); }
    put(DG / 2, Lp / 2 + 5 + LGR * 0.5); put(DG / 2, top); put(DG / 2, top); put(0.0005, top);
    return rN;
  }
  function fillHalf(o, up, cup) {
    const n = o.np, sg = up ? 1 : -1;
    for (let i = 0; i < n; i++) { const j = up ? i : n - 1 - i; o.R[i] = PR[j] * SCt; o.Y[i] = sg * PY[j] * SCt; o.NR[i] = 0; o.NY[i] = 0; }
    sideN(o, 2, n - 3); o.NY[0] = o.NY[1] = -1; o.NY[n - 2] = o.NY[n - 1] = 1;
    if (cup) { if (up) o.Y[0] += cup; else o.Y[n - 1] += cup; }   // аяга–конус хугарал
    o.upd();
  }
  function shape() {
    if (isC()) {
      const c = comp(), o = cyl, h = S.h * SCc, RM = c.RM * SCc, RT = c.RT * SCc, dR = RM - RT;
      o.R[0] = 0.0005; o.Y[0] = 0; o.R[1] = RT; o.Y[1] = 0;
      for (let k = 0; k < 18; k++) { const y = h * k / 17, u = 2 * y / h - 1; o.R[2 + k] = RM - dR * u * u; o.Y[2 + k] = y; }
      o.R[20] = RT; o.Y[20] = h; o.R[21] = 0.0005; o.Y[21] = h;
      sideN(o, 2, 19); o.NR[0] = o.NR[1] = 0; o.NY[0] = o.NY[1] = -1; o.NR[20] = o.NR[21] = 0; o.NY[20] = o.NY[21] = 1; o.upd(); o.mesh.position.set(UXm, Y0, 0);
      upG.position.set(UXm, Y0 + h, 0); xh.position.y = Y0 + h + 0.55 + 0.35; return;
    }
    const t = tens(), rN = tProfile(t), hL = PY[29] * SCt, br = S.ph === "broken", gap = br ? 0.35 : 0, cup = br ? 0.4 * rN * SCt : 0;
    fillHalf(hl, false, cup); fillHalf(hu, true, cup);
    const yc = 1.5 + hL; hl.mesh.position.set(UXm, yc, 0); hu.mesh.position.set(UXm, yc + gap, 0);
    const top = yc + gap + hL; gU.position.set(UXm, top - 0.9, 0); xh.position.y = top + 0.45;
    const e = Math.exp(t.eU) - 1, gl = LG0 / 2 * (1 + e) * SCt; exG.visible = !!S.ext && !br;
    exA.position.set(UXm + 0.22, yc - gl, 0.12); exB.position.set(UXm + 0.22, yc + gl, 0.12); exBody.position.set(UXm + 0.38, yc - gl, 0.12); exBody.scale.y = 2 * gl + 0.035;
    lzG.position.set(UXm, yc + gap / 2, 0); lzG.visible = !!S.neck; beam.visible = S.ph === "run";
  }
  function setMat() { const ks = Object.keys(MAT), r = rng((seed + 11 + 97 * Math.max(0, ks.indexOf(P.mat))) >>> 0); BK = 1 + 0.03 * r.g(); BN = 0.012 * r.g(); spM.color.copy(X.col(mat().col)); trM.color.copy(X.col(mat().col)); cmpG.visible = isC(); tenG.visible = !isC(); }
  // өгөгдөл: шахалт [ε, p=F/A, F кН, h, d̄]; суналт [ε_экст|null, σ_экст|null, ε_мин, σ_дундаж, σ_Бриджмэн, F кН]
  function log() {
    const last = S.data[S.data.length - 1]; let q;
    if (isC()) { const c = comp(); if (last && c.e - last[0] < 0.006) return; q = [+c.e.toFixed(4), +(S.F / c.A).toFixed(2), +(S.F / 1000).toFixed(3), +S.h.toFixed(4), +(2 * c.Rb).toFixed(3)]; }
    else { const t = tens(), eK = t.eN; if (last && eK - last[2] < 0.004) return;
      const sN = S.F / (A0 * Math.exp(-t.eN)); q = [S.neck ? null : +t.eU.toFixed(4), S.neck ? null : +(S.F / A0 * Math.exp(t.eU)).toFixed(2), +t.eN.toFixed(4), +sN.toFixed(2), +(sN / bfac(t.ar * (1 + 0.06 * R.g()))).toFixed(2), +(S.F / 1000).toFixed(3)]; }   // a/R-ийн хэмжилтийн алдаа ±6 %
    S.data.push(q); if (S.data.length > 500) S.data.shift(); S.rec++;
    const ch = P.ch;   // графикт шууд нэмэх
    if (isC()) { if (ch === "ss") X.plot(0, q[0], q[1]); else if (ch === "log" && q[0] > 1e-3) X.plot(1, +lg(q[0]).toFixed(4), +lg(q[1]).toFixed(4)); }
    else if (ch === "ss") { if (q[0] != null) X.plot(0, q[0], q[1]); else { X.plot(1, q[2], q[3]); X.plot(2, q[2], q[4]); } }
    else if (ch === "log") { const e = q[0] != null ? q[0] : q[2], s = q[0] != null ? q[1] : q[4]; if (e > 1e-3 && s > 0) X.plot(1, +lg(e).toFixed(4), +lg(s).toFixed(4)); }
    else if (ch === "cons" && q[0] != null) X.plot(0, q[0], q[1]);
  }
  function curve(which) {
    if (isC()) { const m = S.mMeas; return S.data.map((q) => [q[0], which === "corr" ? (m == null ? NaN : +(q[1] / (1 + m * q[4] / (3 * S3 * q[3]))).toFixed(2)) : q[1]]); }
    if (which === "ext") return S.data.filter((q) => q[0] != null).map((q) => [q[0], q[1]]);
    if (which === "true") return S.data.map((q) => (q[0] != null ? [q[0], q[1]] : [q[2], q[4]]));
    const post = S.data.filter((q) => q[0] == null); return post.map((q) => [q[2], which === "neck" ? q[3] : q[4]]);
  }
  const trueC = () => (isC() ? curve(S.mMeas == null ? "p" : "corr") : curve("true"));
  function bestNow() {
    if (isC()) { const m = S.mMeas, c = comp(), p = S.F / c.A; return { e: c.e, s: m == null ? p : p / (1 + m * 2 * c.Rb / (3 * S3 * S.h)), k: m == null ? "p = F/A" : "σ_f засвартай" }; }
    const t = tens(); if (!S.neck) return { e: S.eps, s: S.F / A0 * Math.exp(S.eps), k: "экстензометр" };
    const sN = S.F / (A0 * Math.exp(-t.eN)); return { e: t.eN, s: sN / bfac(t.ar), k: "хүзүүвч + Бриджмэн" };
  }
  function setChart() {
    X.plotClear(); const m = mat(), ch = P.ch, fit = S.fit;
    if (ch === "log") {
      X.chartCfg({ x: "lg ε", y: "lg σ (σ, МПа)", type: "scatter", series: [{ n: "Тэмдэглэсэн цэг", c: "#dc2626" }, { n: "Бүх бичлэг", c: "#94a3b8" }], fit: true, lines: [], xr: [-3, 0.3], yr: undefined });
      X.plotSet(0, S.marks.filter((q) => q[0] > 1e-3).map((q) => [+lg(q[0]).toFixed(4), +lg(q[1]).toFixed(4)]));
      X.plotSet(1, trueC().filter((q) => q[0] > 1e-3 && q[1] > 0).map((q) => [+lg(q[0]).toFixed(4), +lg(q[1]).toFixed(4)])); return;
    }
    if (ch === "cons") {
      if (isC()) { X.chartCfg({ x: "ε", y: "σ, МПа", type: "line", series: [{ n: "Шахалтад хүзүүвч үүсэхгүй — суналтын сорил сонго", c: "#94a3b8" }], lines: [], fit: false, xr: undefined, yr: undefined }); X.plotSet(0, trueC()); return; }
      const ext = curve("ext"), dd = [];
      for (let i = 2; i < ext.length - 2; i++) { const a = ext[i - 2], b = ext[i + 2]; if (b[0] - a[0] > 1e-4 && a[0] > 0.004) { const v = (b[1] - a[1]) / (b[0] - a[0]); if (v < m.K * 1.1) dd.push([ext[i][0], +v.toFixed(1)]); } }
      X.chartCfg({ x: "ε (жинхэнэ)", y: "σ ба dσ/dε, МПа", type: "line", series: [{ n: "σ", c: "#2563eb" }, { n: "dσ/dε", c: "#dc2626" }], lines: S.Fmax ? [{ x: +S.eFm.toFixed(4), n: `F_max: ε_u = ${nf(S.eFm, 3)}`, c: "#16a34a" }] : [], fit: false, xr: [0, +Math.max(0.1, m.nn * 1.6).toFixed(3)], yr: [0, Math.round(Math.max(100, m.K * 1.1))] });
      X.plotSet(0, ext); X.plotSet(1, dd); return;
    }
    const hol = fit ? Array.from({ length: 30 }, (_, i) => { const e = 0.005 + i / 29 * (isC() ? 1.3 : 1.6); return [+e.toFixed(4), +(fit.K * e ** fit.n).toFixed(1)]; }) : [];
    if (isC()) {
      X.chartCfg({ x: "ε = ln(h₀/h)", y: "σ, МПа", type: "line", series: [{ n: "p = F/A (үрэлттэй)", c: "#94a3b8" }, { n: "σ_f (торхжилтын засвар)", c: "#2563eb" }, { n: "Холломон K·εⁿ", c: "#dc2626" }, { n: "Тэмдэглэсэн", c: "#f59e0b" }], fit: false, lines: [], xr: undefined, yr: undefined });
      X.plotSet(0, curve("p")); if (S.mMeas != null) X.plotSet(1, curve("corr")); X.plotSet(2, hol); X.plotSet(3, S.marks.map((q) => [q[0], q[1]])); return;
    }
    X.chartCfg({ x: "ε (жинхэнэ)", y: "σ (жинхэнэ), МПа", type: "line", series: [{ n: "Экстензометр s(1+e)", c: "#2563eb" }, { n: "Хүзүүвч F/A_min", c: "#94a3b8" }, { n: "Бриджмэний засвар", c: "#16a34a" }, { n: "Холломон K·εⁿ", c: "#dc2626" }], fit: false, lines: S.Fmax ? [{ x: +S.eFm.toFixed(4), n: "ε_u", c: "#16a34a" }] : [], xr: undefined, yr: undefined });
    X.plotSet(0, curve("ext")); X.plotSet(1, curve("neck")); X.plotSet(2, curve("br")); X.plotSet(3, hol);
  }
  /* ---- үйлдлүүд ---- */
  function runAct() {
    if (S.ph === "run") { S.ph = "done"; X.note("Сорилыг зогсоолоо — ачааг авав"); unload(); return; }
    if (S.ph === "done" || S.ph === "broken") { S = fresh(); setMat(); X.note(`Шинэ дээж суулгав (${isC() ? "шахалт" : "суналт"})`); }
    S.ph = "run"; S.t = 0; S.ext = isC() ? 0 : 1; X.result(null); setChart(); sd = true;
    X.note(isC() ? `Шахалт: ${lub().n}, ${+P.v} мм/мин, зорилт ${+P.red} % (ε = ${nf(Math.log(1 / (1 - +P.red / 100)), 3)})` : `Суналт: ${+P.v} мм/мин, экстензометр L₀ = ${LG0} мм`);
  }
  function unload() { if (isC()) { const c = comp(); S.hf = S.h * (1 + c.sf / mk().E); } S.F = 0; X.step(1); setChart(); sd = true; }
  function markAct() {
    if (!S.data.length) return X.note("Өгөгдөл алга — эхлээд ачаал", true);
    let q;
    if (S.ph === "run") q = bestNow();
    else { const es = +P.eSel; let best = null; for (const p of trueC()) if (Number.isFinite(p[1]) && (!best || Math.abs(p[0] - es) < Math.abs(best[0] - es))) best = p;
      if (!best) return X.note("Тохирох цэг алга", true); q = { e: best[0], s: best[1], k: "бичлэгээс" }; }
    if (!(q.e > 0 && q.s > 0)) return X.note("Тэг хэв гажилтын цэг — тэмдэглэх боломжгүй", true);
    if (S.marks.some((p) => Math.abs(p[0] - q.e) < 1e-4)) return X.note("Энэ цэгийг аль хэдийн тэмдэглэсэн — «ε сонгох»-ыг өөрчил", true);
    const hh = isC() ? H0 * Math.exp(-q.e) : null;
    S.marks.push([+q.e.toFixed(4), +q.s.toFixed(1), hh == null ? null : +hh.toFixed(3), hh == null ? null : +(D0 * Math.sqrt(H0 / hh)).toFixed(3), S.mMeas != null || !isC() ? 1 : 0]);
    if (S.marks.length > 40) S.marks.shift();
    X.row([isC() ? "Шахалт" : "Суналт", mat().s, +q.e.toFixed(4), +q.s.toFixed(1), +lg(q.e).toFixed(4), +lg(q.s).toFixed(4), q.k, S.ph === "run" ? +(S.F / 1000).toFixed(2) : "—"]);
    if (S.marks.length >= 5) X.step(2); setChart(); dirty = true;
  }
  function measAct() {
    if (S.ph === "run") return X.note("Сорил явагдаж байна — зогсоож ачааг ав", true);
    if (S.ph === "idle") return X.note("Хэмжих дээж алга — эхлээд сорил хий", true);
    const r = () => 0.004 * R.g();
    if (isC()) {
      const c = comp(), hf = +(S.hf + r()).toFixed(2), dmax = +(2 * c.RM + r()).toFixed(2), dtop = +(2 * c.RT + r()).toFixed(2); S.meas = { hf, dmax, dtop };
      X.row(["Хэмжилт", mat().s, `h = ${hf}`, `d_max = ${dmax}`, `d_дээд = ${dtop}`, "мм", "штангенциркуль", "—"]); S.calX = dmax;
      X.note(`h_f = ${hf} мм, d_max = ${dmax} мм, d_дээд = ${dtop} мм — одоо «Торхжилтын засвар»`);
    } else {
      if (S.ph !== "broken") return X.note("Суналтын дээж тасраагүй — дуустал ачаал", true);
      const m = mk(), ef = Math.log(1 / (1 - m.Z)), du = +(D0 * Math.exp(-ef / 2) + r()).toFixed(2), Lu = +(LG0 * Math.exp(m.nn) + KN * D0 * (Math.exp(ef - m.nn) - 1) + r()).toFixed(2);
      const Ap = (Lu - LG0) / LG0 * 100, Z = (1 - (du / D0) ** 2) * 100, eF = 2 * Math.log(D0 / du); S.meas = { du, Lu, Ap, Z, eF }; S.calX = du;
      X.row(["Хэмжилт", mat().s, `d_u = ${du}`, `L_u = ${Lu}`, `A = ${nf(Ap, 1)} %`, `Z = ${nf(Z, 1)} %`, `ε_f = ${nf(eF, 3)}`, "—"]);
      X.note(`Хугарсны дараа: d_u = ${du} мм, L_u = ${Lu} мм → A = ${nf(Ap, 1)} %, Z = ${nf(Z, 1)} %, жинхэнэ хугарлын деформац ε_f = 2·ln(d₀/d_u) = ${nf(eF, 3)}`);
    }
    setS(calS, [`${S.calX.toFixed(2)} мм`]); X.step(3); dirty = true;
  }
  function barrelAct() {
    if (!isC()) return X.note("Торхжилтын засвар зөвхөн шахалтын сорилд", true);
    if (!S.meas) return X.note("Эхлээд дээжийг хэмж (h_f, d_max, d_дээд)", true);
    const { hf, dmax, dtop } = S.meas, Rb = D0 / 2 * Math.sqrt(H0 / hf), dR = (dmax - dtop) / 2, b = 4 * (dR / Rb) * (hf / Math.max(H0 - hf, 0.1)), m = clamp(fin(mFromB(b, Rb, hf), 0), 0, 1);
    S.mMeas = +m.toFixed(3); const tm = lub().m, ok = Math.abs(m - tm) <= 0.06; if (ok) SC.m = 1;
    S.marks = S.marks.map((q) => (q[4] || q[2] == null ? q : [q[0], +(q[1] / (1 + m * q[3] / (3 * S3 * q[2]))).toFixed(1), q[2], q[3], 1]));
    X.row(["Торхжилт", mat().s, `b = ${nf(b, 3)}`, `m = ${nf(m, 3)}`, lub().n, "—", "Эбрахими", "—"]);
    X.result(`<b>Торхжилт:</b> b = 4·(ΔR/R̄)·(h/Δh) = 4·(${nf(dR, 3)}/${nf(Rb, 3)})·(${nf(hf, 2)}/${nf(H0 - hf, 2)}) = ${nf(b, 3)} → <b>m = (R̄/h)·b/(4/√3 − 2b/(3√3)) = ${nf(m, 3)}</b> (${lub().n}). ` +
      `Тэмдэглэсэн цэгүүдийг σ_f = p/(1 + m·d/(3√3·h)) — Авитцурын томьёогоор засварлав.${ok ? "" : " <b>m хэт зөрүүтэй</b> — d_max, d_дээд-ийг дахин хэмж."}` + scoreTxt());
    X.step(3); setChart(); dirty = true;
  }
  function fitAct() {
    const pts = S.marks.filter((q) => q[0] >= 0.01 && q[1] > 0).map((q) => [lg(q[0]), lg(q[1])]);
    if (pts.length < 3) return X.note("ε ≥ 0.01 бүхий дор хаяж 3 цэг тэмдэглэ (ASTM E646: уян хэсгийг оруулахгүй)", true);
    const f = X.linfit(pts); if (!f || !Number.isFinite(f.a)) return X.note("Тохируулга бүтсэнгүй", true);
    const m = mat(), q = mk(), n = f.a, K = 10 ** f.b, rf = rfAt(isC() ? (+P.v || 5) / 60 / (H0 * 0.7) : (+P.v || 5) / 60 / LC), Kr = q.K * rf;
    const eN = Math.abs(n - q.nn), eK = Math.abs(K - Kr) / Kr, okN = eN <= 0.025, okK = eK <= 0.05;
    S.fit = { n, K, r2: f.r2 }; if (okN) SC.n = 1; if (okK) SC.K = 1;
    let cons = "";
    if (!isC() && S.Fmax) { const ok = Math.abs(S.eFm - n) <= 0.03; if (ok && okN) SC.cons = 1;
      cons = `<br><b>Консидер:</b> dσ/dε = σ ⇔ dF = 0 → ε_u = n. F_max-ийн цэгт ε_u = ${nf(S.eFm, 3)}, тохируулсан n = ${nf(n, 3)} → ${ok ? "тохирлоо" : "зөрүүтэй"}. Инженерийн бат бэх R_m = K·(n/e)ⁿ = ${nf(K * (n / Math.E) ** n, 0)} МПа (хэмжсэн F_max/S₀ = ${nf(S.Fmax / A0, 0)} МПа).`; }
    X.row(["Холломон", m.s, `n = ${nf(n, 3)}`, `K = ${nf(K, 0)}`, `R² = ${nf(f.r2, 4)}`, `${pts.length} цэг`, isC() ? (S.mMeas == null ? "засваргүй p" : "σ_f засвартай") : "жинхэнэ σ", "—"]);
    X.step(4); setChart(); dirty = true;
    const warn = isC() && S.mMeas == null ? " <b>Анхаар:</b> үрэлтийн засваргүй p-ээр тохируулсан тул K, n хэт их гарна — «Торхжилтын засвар» хий." : "";
    X.result(`<b>Холломон:</b> lg σ = lg K + n·lg ε → <b>n = ${nf(n, 3)}, K = ${nf(K, 0)} МПа</b> (R² = ${nf(f.r2, 4)}, ${pts.length} цэг). ` +
      `Гарын авлагын утга (сургалтын): n = ${m.nn}, K = ${m.K} МПа; энэ багцын бодит утга ε̇-д: n = ${nf(q.nn, 3)}, K = ${nf(Kr, 0)} МПа → Δn = ${nf(eN, 3)} ${okN ? "✓" : "✗"}, ΔK = ${nf(eK * 100, 1)} % ${okK ? "✓" : "✗"}.${warn}${cons}` + scoreTxt());
  }
  function forgeAct() {
    if (!S.fit) return X.note("Эхлээд Холломоны тохируулга хий (K, n)", true);
    const { K, n } = S.fit, d1 = 16, h1 = 7, h0 = d1 * d1 * h1 / (D0 * D0), e = Math.log(h0 / h1), sf = K * e ** n, mf = S.mMeas ?? lub().m, A1 = Math.PI * d1 * d1 / 4, F = sf * A1 * (1 + mf * d1 / (3 * S3 * h1)) / 1000, cap = 250;
    S.forge = F; SC.f = 1; X.step(5); dirty = true;
    X.row(["Хэлбэржүүлэлт", mat().s, +e.toFixed(4), +sf.toFixed(1), `m = ${nf(mf, 2)}`, `A₁ = ${nf(A1, 0)} мм²`, "Авитцур", +F.toFixed(1)]);
    X.result(`<b>Хүйтэн суулгалт</b> — M10 боолтын толгой: Ø${D0} мм утаснаас h₀ = d₁²·h₁/d₀² = ${nf(h0, 2)} мм бэлдэцийг Ø${d1} × ${h1} мм болгоно. ε = ln(h₀/h₁) = ${nf(e, 3)}, σ_f = K·εⁿ = ${nf(sf, 0)} МПа, ` +
      `F = σ_f·A₁·(1 + m·d₁/(3√3·h₁)) = <b>${nf(F, 1)} кН</b> (m = ${nf(mf, 2)}${S.mMeas == null ? ", хэмжээгүй — тосолгооны хүснэгтийн утга" : ", хэмжсэн"}). ` +
      `${cap} кН-ийн пресс: ${F <= cap * 0.8 ? "хангалттай (≥ 20 % нөөцтэй)" : F <= cap ? "хүрэлцэх боловч нөөц бага" : "<b>хүрэлцэхгүй</b> — тосолгоог сайжруулах, эсвэл 2 шатаар суулгах"}.` + scoreTxt());
  }
  const scoreTxt = () => { const L2 = [["n", SC.n ? 30 : 0, 30], ["K", SC.K ? 20 : 0, 20], ["Консидер (суналт)", SC.cons ? 20 : 0, 20], ["m-фактор (шахалт)", SC.m ? 20 : 0, 20], ["хэлбэржүүлэх хүч", SC.f ? 10 : 0, 10]];
    return `<br>Оноо: ${L2.map((p) => `${p[0]} ${p[1]}/${p[2]}`).join(" · ")} → <b>${L2.reduce((a, p) => a + p[1], 0)}/100</b>`; };
  /* ---- дүрслэл ---- */
  function drawMon() {
    const key = `${S.rec}|${S.ph}|${P.typ}|${P.mat}|${S.marks.length}|${S.fit ? S.fit.n : ""}|${S.mMeas}|${P.v}|${P.lub}`; if (!drawKey(mon.scr, key)) return;
    mon.scr.set((c, W, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); const m = mat(), b = bestNow();
      txt(c, `${isC() ? "Шахалт" : "Суналт"} — ${m.s} · ${+P.v} мм/мин${isC() ? ` · ${lub().n}` : ""}`, 18, 28, { f: F(25, 800) });
      const ser = isC() ? [{ pts: curve("p"), c: "#94a3b8", w: 3 }, { pts: S.mMeas != null ? curve("corr") : [], c: "#2563eb", w: 4 }] : [{ pts: curve("ext"), c: "#2563eb", w: 4 }, { pts: curve("neck"), c: "#94a3b8", w: 3 }, { pts: curve("br"), c: "#16a34a", w: 3 }];
      ser.push({ pts: S.marks.map((q) => [q[0], q[1]]), c: "#f59e0b", line: false, dots: 7 });
      const last = S.data.length ? S.data[S.data.length - 1] : null, xm = Math.max(0.3, (last ? (isC() ? last[0] : last[2]) : 0) * 1.1);
      if (S.fit) ser.push({ pts: Array.from({ length: 30 }, (_, i) => { const e = 0.01 + i / 29 * xm; return [e, S.fit.K * e ** S.fit.n]; }), c: "#dc2626", w: 2, dash: [10, 6] });
      gplot(c, 8, 48, W * 0.68, H - 56, ser, { fs: 18, xr: [0, xm], xl: isC() ? "ε = ln(h₀/h)" : "ε (жинхэнэ)", yl: "σ, МПа", lines: !isC() && S.Fmax ? [{ x: S.eFm, n: "F_max", c: "#16a34a" }] : [] });
      const x0 = W * 0.71; let y = 80; const row = (k, v) => { txt(c, k, x0, y, { f: F(19, 700), c: "#475569" }); txt(c, v, x0, y + 30, { f: F(28, 800) }); y += 72; };
      row("F, кН", nf(S.F / 1000, 2)); row(isC() ? "h, мм" : "ΔL экстензометр, мм", isC() ? nf(S.h, 2) : S.ext ? nf(LG0 * (Math.exp(S.neck ? m.nn : S.eps) - 1), 2) : "авсан");
      row(`ε / σ (${b.k})`, `${nf(b.e, 3)} / ${nf(b.s, 0)} МПа`); row("F_max, кН", nf(S.Fmax / 1000, 2));
      if (S.fit) row("Холломон n · K", `${nf(S.fit.n, 3)} · ${nf(S.fit.K, 0)}`);
    });
  }
  function status() { const m = mat(); switch (S.ph) {
    case "idle": return `${isC() ? "Шахалт" : "Суналт"} · ${m.s} — «Ачаалах»`;
    case "run": return isC() ? `Шахаж байна: h = ${nf(S.h, 2)} мм, ε = ${nf(Math.log(H0 / S.h), 3)}, F = ${nf(S.F / 1000, 1)} кН` : `${S.neck ? "Хүзүүвч" : "Жигд суналт"}: ε = ${nf(S.neck ? S.eN : S.eps, 3)}, F = ${nf(S.F / 1000, 2)} кН`;
    case "done": return isC() ? "Шахалт дууслаа — «Хэмжих»" : "Зогсоосон — «Ачаалах» дахин";
    case "broken": return "Дээж тасарлаа — «Хэмжих»"; default: return ""; } }
  const I = {
    title: "Жинхэнэ хүчдэл–деформац: Холломон σ = K·εⁿ, Консидерийн нөхцөл, шахалтын торхжилт ба хүйтэн хэлбэржүүлэлтийн хүч",
    goal: "Шахалт ба суналтын сорилоор <b>жинхэнэ σ–ε</b> муруйг (σ = s(1 + e), ε = ln(1 + e); хүзүүвчинд F/A_min ба Бриджмэний засвар) байгуулж, lg σ – lg ε дээр цэгүүдийг тэмдэглэн <b>хатуурлын илтгэгч n ба K</b>-г ол. " +
      "Суналтад <b>ε_u = n</b> (Консидер)-ийг шалга; шахалтад тосолгооны нөлөөг харьцуулж, торхжилтоос <b>үрэлтийн m-фактор</b>-ыг тооцоод урсалтын хүчдэлийг засварла; эцэст нь боолтын толгой суулгах <b>хүйтэн хэлбэржүүлэлтийн хүчийг</b> тооцоол. Бүрэн оноо авахын тулд хоёр сорилыг хоёуланг нь хий.",
    kit: ["Электромеханик универсал машин 300 кН (ISO 7500-1, 1-р анги)", "Хатаасан шахах хавтан, шаантаг хавчаар", "Шахалтын дээж Ø10 × 15 мм (ASTM E9, дунд урт)", "Суналтын дээж Ø10 мм, L₀ = 50 мм (ISO 6892-1, пропорциональ)", "Экстензометр (ISO 9513), лазер микрометр", "Тосолгоо: эрдэс тос, MoS₂, PTFE хальс", "Тоон штангенциркуль 0.01 мм"],
    theory: "<p><b>Жинхэнэ хэмжигдэхүүн:</b> s = F/S₀, e = ΔL/L₀; жигд суналтад эзлэхүүн тогтмол → σ = s(1 + e), ε = ln(1 + e) = ln(S₀/S). Хүзүүвч үүссэний дараа зөвхөн хамгийн бага огтлолоор: ε = 2·ln(d₀/d), σ_дундаж = F/S_min; " +
      "гурван тэнхлэгийн хүчдэлийн засвар (Бриджмэн): σ_экв = σ_дундаж / [(1 + 2R/a)·ln(1 + a/2R)], a — хүзүүвчийн радиус, R — профилийн муруйлтын радиус.</p>" +
      "<p><b>Холломон:</b> σ = K·εⁿ → lg σ = lg K + n·lg ε (ASTM E646 / ISO 10275 аргачлал: уян хэсгийг оруулахгүй, ε ≥ 0.01). <b>Консидер:</b> dF = 0 ⇔ dσ/dε = σ → ε_u = n; инженерийн бат бэх R_m = K·(n/e)ⁿ. " +
      "Хурдны мэдрэмж σ ∝ ε̇ᵐ (m ≈ 0.012, өрөөний T) — K-г ε̇-д тохируулж харьцуулна.</p>" +
      "<p><b>Шахалт:</b> ε = ln(h₀/h), S = S₀h₀/h; үрэлтийн улмаас p = F/S = σ_f·(1 + m·d/(3√3·h)) (Авитцур, τ = m·k). Торхжилт: b = 4·(ΔR/R̄)·(h/Δh), ΔR = R_max − R_дээд, " +
      "m = (R̄/h)·b / (4/√3 − 2b/(3√3)) (Эбрахими–Нажафизаде). <b>Хүйтэн суулгалт:</b> F = σ_f(ε)·A₁·(1 + m·d₁/(3√3·h₁)).</p>",
    safety: "Машины хамгаалалтын хаалт хаалттай байна — шахалтад дээж хажуу тийш үсэрч, суналтад тасрах үед хэлтэрхий ойно. Хүчний хязгаар (300 кН) ба траверсын төгсгөлийн унтраалгыг тохируул; дээжийг хавтангийн төвд байрлуул — хазайсан ачаалал хавтанг гэмтээнэ. " +
      "Экстензометрийг хүзүүвч үүсэхэд авна (тасрах цохилт гэмтээнэ). Лазер микрометр 2-р ангийн — цацраг руу бүү ширт. MoS₂ тосолгоог бээлийтэй хэрэглэ.",
    steps: ["Сорилын төрөл, материал, тосолгоо, хурдыг сонгоод «Ачаалах»", "Сорилыг дуусгах (эсвэл зогсоох) — ачааг авах", "Сорилын үеэр эсвэл «ε сонгох»-оор дор хаяж 5 цэг тэмдэглэх", "Дээжийг хэмжих; шахалтад «Торхжилтын засвар»", "«Холломон тохируулга» — n, K, Консидерийн шалгалт", "«Хэлбэржүүлэх хүч» тооцох"],
    params: [
      { k: "typ", n: "Сорил", opts: [["comp", "Шахалт (цилиндр)"], ["tens", "Суналт (экстензометр + лазер)"]], v: "comp" },
      { k: "mat", n: "Материал", opts: Object.keys(MAT).map((k) => [k, MAT[k].n]), v: "cu" },
      { k: "lub", n: "Тосолгоо (шахалт)", opts: Object.keys(LUB).map((k) => [k, LUB[k].n]), v: "oil" },
      { k: "v", n: "Траверсын хурд", opts: [[1, "1 мм/мин"], [5, "5 мм/мин"], [20, "20 мм/мин"]], v: 5 },
      { k: "red", n: "Шахалтын зорилт Δh/h₀", u: "%", min: 20, max: 70, step: 5, v: 50 },
      { k: "eSel", n: "Бичлэгээс цэг сонгох ε", min: 0.005, max: 1.5, step: 0.005, v: 0.1, fmt: (v) => (+v).toFixed(3) },
      { k: "ch", n: "График", opts: [["ss", "Жинхэнэ σ–ε"], ["log", "lg σ – lg ε (Холломон)"], ["cons", "Консидер: σ ба dσ/dε"]], v: "ss" },
    ],
    actions: [{ k: "run", n: "Ачаалах / зогсоох", pri: true, icon: "play" }, { k: "mark", n: "Цэг тэмдэглэх", icon: "rec" }, { k: "meas", n: "Хэмжих (штангенциркуль)", icon: "eye" },
      { k: "barrel", n: "Торхжилтын засвар", icon: "check" }, { k: "fit", n: "Холломон тохируулга", icon: "zap" }, { k: "forge", n: "Хэлбэржүүлэх хүч", icon: "bolt" }],
    chart: { x: "ε = ln(h₀/h)", y: "σ, МПа", type: "line", series: [{ n: "p = F/A (үрэлттэй)", c: "#94a3b8" }, { n: "σ_f (торхжилтын засвар)", c: "#2563eb" }, { n: "Холломон K·εⁿ", c: "#dc2626" }, { n: "Тэмдэглэсэн", c: "#f59e0b" }] },
    cols: ["Сорил", "Материал", "ε", "σ, МПа", "lg ε", "lg σ", "Арга", "F, кН"],
    view: { pos: [0.6, 6.6, 16.4], target: [0.8, 3.8, -0.3] },
    reset() { seed = newSeed(); R = rng(seed); S = fresh(); SC = freshSC(); setMat(); sd = true; shape(); setChart(); X.result(null); setS(calS, ["0.00 мм"]); setS(ctlS, ["F 0.00 кН", "Бэлэн"]); dirty = true; },
    onParam(k) {
      if (k === "typ" || k === "mat" || (k === "lub" && isC())) { if (S.ph === "run") X.note("Сорил тасарлаа — шинэ дээж суулгав", true); S = fresh(); setMat(); setChart(); X.result(null); sd = true; }
      if (k === "ch") setChart();
      dirty = true;
    },
    onAction(k) { if (k === "run") runAct(); else if (k === "mark") markAct(); else if (k === "meas") measAct(); else if (k === "barrel") barrelAct(); else if (k === "fit") fitAct(); else if (k === "forge") forgeAct(); dirty = true; },
    tick(dt) {
      dt = Math.min(fin(dt, 0), 0.05);
      if (S.ph === "run") {
        const m = mk(), v = +P.v || 5, acc = isC() ? 12 : 25, n = 8, h = dt * acc / n;
        for (let i = 0; i < n && S.ph === "run"; i++) {
          S.t += h;
          if (isC()) {
            S.h = Math.max(S.h - v / 60 * h, 1); const c = comp(); S.F = c.p * c.A * (1 + 0.001 * R.g());
            if (S.F > S.Fmax) S.Fmax = S.F; log();
            if (S.F >= CAP) { S.ph = "done"; X.note(`Машины хүчин чадал (${CAP / 1000} кН) хүрлээ — сорилыг зогсоов`, true); unload(); break; }
            if (c.e >= Math.log(1 / (1 - +P.red / 100))) { S.ph = "done"; X.note(`Зорилтот ${+P.red} % хүрлээ: h = ${nf(S.h, 2)} мм, F_max = ${nf(S.Fmax / 1000, 1)} кН — «Хэмжих»`); unload(); break; }
          } else {
            if (!S.neck) { S.eps += v / 60 * h / (LC * Math.exp(S.eps)); if (S.eps >= m.nn) { S.neck = 1; S.eN = S.eps; S.ext = 0; X.note("Хүзүүвч үүслээ (F_max) — экстензометрийг авав; цаашид лазер микрометрээр"); } }
            else S.eN += v / 60 * h / (KN * D0 * Math.exp(S.eN - m.nn));
            const t = tens(); if (t.F > S.Fmax) { S.Fmax = t.F; S.eFm = S.neck ? m.nn : S.eps; }   // F_max-ийг шүүсэн дохиогоор илрүүлнэ
            S.F = t.F * (1 + 0.0005 * R.g()); log();
            if (S.neck && S.eN >= Math.log(1 / (1 - m.Z))) { S.ph = "broken"; S.F = 0; X.note("Дээж тасарлаа (аяга–конус хугарал) — «Хэмжих»"); X.step(1); setChart(); break; }
          }
          if (!Number.isFinite(S.F)) { S.F = 0; S.ph = "done"; }
        }
        sd = true; dirty = true;
      }
      if (sd) { sd = false; shape(); }
      const tx = -1.0 + (S.calX || 0) * 0.08; if (Math.abs(jM.position.x - tx) > 1e-4) jM.position.x = lerp(jM.position.x, tx, 1 - Math.exp(-dt * 4));
      if (gT(dt) && dirty) {
        dirty = false; drawMon(); setL(lbl, status());
        const k2 = `${nf(S.F / 1000, 2)}|${S.ph}|${S.h}|${S.eN}`; if (k2 !== ctlKey) { ctlKey = k2; setS(ctlS, [`F ${nf(S.F / 1000, 2)} кН`, isC() ? `h ${nf(S.h, 2)} мм` : `ε ${nf(S.neck ? S.eN : S.eps, 3)}`]); }
      }
    },
    read() {
      const m = mat(), b = bestNow(), t = isC() ? null : tens();
      return [["Материал", `${m.s} (лавлах K ${m.K} МПа, n ${m.nn})`], ["F", nf(S.F / 1000, 2), "кН"], ["F_max", nf(S.Fmax / 1000, 2), "кН"], [`ε / σ (${b.k})`, `${nf(b.e, 3)} / ${nf(b.s, 0)}`, "МПа"],
        isC() ? ["h / d̄", `${nf(S.h, 2)} / ${nf(D0 * Math.sqrt(H0 / S.h), 2)}`, "мм"] : ["d_min / a/R", `${nf(D0 * Math.exp(-(S.neck ? S.eN : S.eps) / 2), 2)} мм / ${nf(t.ar, 3)}`],
        isC() ? ["m-фактор (хэмжсэн)", S.mMeas == null ? "—" : nf(S.mMeas, 3)] : ["ε_u (F_max-д)", S.Fmax ? nf(S.eFm, 3) : "—"], ["Тэмдэглэсэн цэг", String(S.marks.length)],
        ["Холломон n / K", S.fit ? `${nf(S.fit.n, 3)} / ${nf(S.fit.K, 0)} МПа (R² ${nf(S.fit.r2, 4)})` : "—"], ["Хэлбэржүүлэх хүч", S.forge ? nf(S.forge, 1) : "—", "кН"]];
    },
    busy: () => S.ph === "run",
    snap: () => ({ s: Object.assign({}, S, { data: S.data.slice(-300), marks: S.marks.slice() }), sc: Object.assign({}, SC), seed }),
    load(o) {
      if (!o || !o.s) return; seed = (o.seed >>> 0) || 1; R = rng(seed + 3);
      S = numK(Object.assign(fresh(), o.s), fresh()); SC = Object.assign(freshSC(), o.sc && typeof o.sc === "object" ? o.sc : {});
      if (!["idle", "run", "done", "broken"].includes(S.ph)) S.ph = "idle";
      S.data = Array.isArray(S.data) ? S.data.filter(Array.isArray) : []; S.marks = Array.isArray(S.marks) ? S.marks.filter(Array.isArray) : [];
      S.h = clamp(fin(+S.h, H0), 1, H0); S.hf = clamp(fin(+S.hf, S.h), 1, H0); S.eps = clamp(fin(+S.eps, 0), 0, 3); S.eN = clamp(fin(+S.eN, 0), 0, 4); S.F = fin(+S.F, 0); S.Fmax = fin(+S.Fmax, 0); S.eFm = fin(+S.eFm, 0);
      if (S.ph === "run") S.ph = "done";
      setMat(); sd = true; shape(); setChart(); dirty = true;
    },
    dispose() {},
  };
  shadow(yoke); shadow(baseU); return I;
};

/* ======================= phase — оч-ялгаралтын спектрометр (OES), фазын диаграмм, хөргөлтийн муруй ======================= */
M.phase = (X) => {
  const P = X.p;
  /* ---- OES загвар: R = I_x/I_Fe = a·(c + BEC)/(1 + c/s); s — өөрөө шингээлтийн параметр; hi — бага хайлшит программын дээд хязгаар (сургалтын утга) ---- */
  const EL = [
    { k: "C", l: 193.09, a: 0.42, bec: 0.012, sat: 6, hi: 1.3, rs: 0.015, vuv: 1 },
    { k: "Si", l: 251.61, a: 0.85, bec: 0.006, sat: 8, hi: 1.5, rs: 0.01 },
    { k: "Mn", l: 293.31, a: 0.62, bec: 0.004, sat: 9, hi: 2.2, rs: 0.01 },
    { k: "P", l: 178.29, a: 0.95, bec: 0.003, sat: 4, hi: 0.1, rs: 0.03, vuv: 1 },
    { k: "S", l: 180.73, a: 0.7, bec: 0.004, sat: 4, hi: 0.1, rs: 0.03, vuv: 1 },
    { k: "Cr", l: 267.72, a: 0.55, bec: 0.004, sat: 6, hi: 3.5, rs: 0.01, l2: 298.92, a2: 0.05, sat2: 120, lo2: 8, hi2: 30 },
    { k: "Ni", l: 231.6, a: 0.38, bec: 0.006, sat: 12, hi: 5.0, rs: 0.01, l2: 341.48, a2: 0.06, sat2: 150, lo2: 3, hi2: 30 },
    { k: "Mo", l: 281.62, a: 0.47, bec: 0.003, sat: 8, hi: 1.5, rs: 0.015 },
    { k: "Cu", l: 327.4, a: 1.1, bec: 0.002, sat: 10, hi: 1.0, rs: 0.015 },
  ];
  const NE = EL.length, IX = {}; EL.forEach((e, i) => (IX[e.k] = i));
  // Fe-ийн шугамууд (нм, харьцангуй эрчим) — сургалтын утга
  const FE = [[187.75, 0.2], [200.04, 0.15], [220.0, 0.2], [238.2, 0.6], [239.56, 0.5], [240.49, 0.35], [248.33, 0.7], [252.29, 0.55], [259.94, 0.8], [261.19, 0.4], [271.44, 0.9], [273.95, 0.6], [274.65, 0.45], [275.57, 0.5], [296.69, 0.35], [302.06, 0.55], [344.06, 0.5], [358.12, 0.75], [371.99, 0.8], [373.49, 0.6], [374.56, 0.45], [382.04, 0.5], [385.99, 0.55]];
  // маркийн хүснэгт (EN) — нэрлэсэн найрлага ба хязгаар, жин %
  const GR = {
    s235: { n: "S235JR (EN 10025-2)", c: { C: 0.15, Si: 0.2, Mn: 0.9, P: 0.018, S: 0.012, Cr: 0.08, Ni: 0.08, Mo: 0.02, Cu: 0.25 }, r: { C: [0, 0.17], Mn: [0, 1.4], P: [0, 0.035], S: [0, 0.035], Cu: [0, 0.55] } },
    c45: { n: "C45 (EN ISO 683-1)", c: { C: 0.46, Si: 0.25, Mn: 0.68, P: 0.015, S: 0.02, Cr: 0.15, Ni: 0.08, Mo: 0.02, Cu: 0.15 }, r: { C: [0.42, 0.5], Si: [0, 0.4], Mn: [0.5, 0.8], P: [0, 0.03], S: [0, 0.035], Cr: [0, 0.4], Ni: [0, 0.4], Mo: [0, 0.1] } },
    crmo: { n: "42CrMo4 (EN ISO 683-2)", c: { C: 0.42, Si: 0.25, Mn: 0.75, P: 0.012, S: 0.015, Cr: 1.05, Ni: 0.1, Mo: 0.22, Cu: 0.15 }, r: { C: [0.38, 0.45], Si: [0, 0.4], Mn: [0.6, 0.9], P: [0, 0.025], S: [0, 0.035], Cr: [0.9, 1.2], Mo: [0.15, 0.3] } },
    mncr: { n: "16MnCr5 (EN ISO 683-3)", c: { C: 0.17, Si: 0.25, Mn: 1.15, P: 0.012, S: 0.02, Cr: 0.95, Ni: 0.1, Mo: 0.03, Cu: 0.15 }, r: { C: [0.14, 0.19], Si: [0, 0.4], Mn: [1.0, 1.3], P: [0, 0.025], S: [0, 0.035], Cr: [0.8, 1.1] } },
    cr6: { n: "100Cr6 (EN ISO 683-17)", c: { C: 0.98, Si: 0.25, Mn: 0.35, P: 0.012, S: 0.006, Cr: 1.45, Ni: 0.1, Mo: 0.03, Cu: 0.15 }, r: { C: [0.93, 1.05], Si: [0.15, 0.35], Mn: [0.25, 0.45], P: [0, 0.025], S: [0, 0.015], Cr: [1.35, 1.6], Mo: [0, 0.1], Cu: [0, 0.3] } },
    ss: { n: "X5CrNi18-10 / 1.4301 (EN 10088-2)", c: { C: 0.04, Si: 0.4, Mn: 1.4, P: 0.03, S: 0.005, Cr: 18.2, Ni: 8.6, Mo: 0.3, Cu: 0.3 }, r: { C: [0, 0.07], Si: [0, 1.0], Mn: [0, 2.0], P: [0, 0.045], S: [0, 0.015], Cr: [17.5, 19.5], Ni: [8.0, 10.5] } },
  };
  const GK = Object.keys(GR), CRF = [0.01, 0.07, 0.18, 0.36, 0.62, 0.93], SMN = { u1: "Үл мэдэгдэх №1", u2: "Үл мэдэгдэх №2" };
  const prm = (e, pr) => (pr === "ss" && e.l2 ? { a: e.a2, b: e.bec * 20, s: e.sat2, lo: e.lo2, hi: e.hi2, l: e.l2 } : { a: e.a, b: e.bec, s: e.sat, lo: 0, hi: pr === "ss" ? e.hi * 1.5 : e.hi, l: e.l });
  const resp = (c, q) => q.a * (c + q.b) / (1 + Math.max(c, 0) / q.s);
  const slope = (c, q) => q.a * (1 + q.b / q.s) / (1 + c / q.s) ** 2;
  const inv = (r, q) => { const rh = resp(q.hi, q); if (r > rh) return q.hi + (r - rh) / slope(q.hi, q); const d = q.a - r / q.s; return d > 1e-9 ? Math.max(0, (r - q.a * q.b) / d) : q.hi; };
  const fmtC = (v, k) => (k === "P" || k === "S" ? v.toFixed(4) : v < 1 ? v.toFixed(3) : v.toFixed(2));

  /* ---- фазын диаграммууд (жин %, °C) — уран зохиолоос тоонжуулсан, сургалтын утга ---- */
  const PB = { liqL: [[0, 327.5], [5, 312], [10, 302], [20, 280], [30, 257], [40, 238], [50, 214], [60, 190], [61.9, 183]], liqR: [[61.9, 183], [70, 192], [80, 205], [90, 216], [95, 224], [100, 232]],
    solA: [[0, 327.5], [5, 308], [10, 268], [15, 217], [18.3, 183]], svA: [[1.5, 0], [2, 25], [3, 50], [6, 100], [11, 150], [18.3, 183]], solB: [[97.8, 183], [100, 232]], svB: [[97.8, 183], [99, 100], [99.5, 0]] };
  const CN = { liq: [[0, 1085], [10, 1140], [20, 1195], [30, 1245], [40, 1290], [50, 1330], [60, 1365], [70, 1395], [80, 1420], [90, 1440], [100, 1455]],
    sol: [[0, 1085], [10, 1110], [20, 1150], [30, 1195], [40, 1240], [50, 1280], [60, 1315], [70, 1350], [80, 1385], [90, 1420], [100, 1455]] };
  const FC = { AB: [[0, 1538], [0.53, 1495]], BC: [[0.53, 1495], [1.0, 1468], [2.11, 1385], [3.0, 1300], [4.3, 1148]], CD: [[4.3, 1148], [6.69, 1227]], AH: [[0, 1538], [0.09, 1495]],
    JE: [[0.17, 1495], [0.5, 1455], [1.0, 1395], [1.5, 1315], [2.11, 1148]], NH: [[0, 1394], [0.09, 1495]], NJ: [[0, 1394], [0.17, 1495]], GS: [[0, 912], [0.2, 845], [0.4, 795], [0.77, 727]],
    ES: [[0.77, 727], [1.0, 800], [1.4, 930], [1.6, 980], [2.11, 1148]], GP: [[0, 912], [0.0218, 727]], PQ: [[0.005, 400], [0.01, 600], [0.0218, 727]] };
  const SYS = {
    pbsn: { n: "Pb–Sn", u: "% Sn", xr: [0, 100], tr: [0, 350], cp: [0.13, 0.23], Lm: [23, 59], Ls: 0, Te: 100,
      lines: [PB.liqL, PB.liqR, PB.solA, PB.svA, PB.solB, PB.svB], inv: [[18.3, 97.8, 183]], lab: [[40, 300, "L"], [6, 220, "α"], [98.6, 120, "β"], [55, 90, "α + β"], [24, 250, "L + α"], [82, 196, "L + β"]] },
    cuni: { n: "Cu–Ni", u: "% Ni", xr: [0, 100], tr: [1000, 1500], cp: [0.46, 0.46], Lm: [205, 298], Ls: 0, Te: 1040,
      lines: [CN.liq, CN.sol], inv: [], lab: [[25, 1400, "L"], [70, 1180, "α"], [42, 1268, "L + α"]] },
    fec: { n: "Fe–Fe₃C", u: "% C", xr: [0, 6.69], tr: [400, 1600], cp: [0.7, 0.7], Lm: [270, 270], Ls: 75, Te: 600,
      lines: [FC.AB, FC.BC, FC.CD, FC.AH, FC.JE, FC.NH, FC.NJ, FC.GS, FC.ES, FC.GP, FC.PQ], inv: [[0.09, 0.53, 1495], [2.11, 6.69, 1148], [0.0218, 6.69, 727]],
      lab: [[3.5, 1450, "L"], [1.0, 1000, "γ"], [3.2, 1250, "L + γ"], [5.2, 1290, "L + Fe₃C"], [4.4, 950, "γ + Fe₃C"], [3.5, 580, "α + Fe₃C"], [0.25, 760, "α+γ"]] },
  };
  const ip = (pl, tv) => { for (let i = 1; i < pl.length; i++) { const a = pl[i - 1], b = pl[i], lo = Math.min(a[1], b[1]), hi = Math.max(a[1], b[1]); if (tv >= lo - 1e-9 && tv <= hi + 1e-9) return b[1] === a[1] ? a[0] : a[0] + (b[0] - a[0]) * (tv - a[1]) / (b[1] - a[1]); }
    const f = pl[0], l = pl[pl.length - 1]; return Math.abs(tv - f[1]) < Math.abs(tv - l[1]) ? f[0] : l[0]; };
  const O = { np: 1, n1: "L", c1: 0, n2: "", c2: 0, w1: 1, fL: 1, fHi: 1 };
  const one = (n, x) => { O.np = 1; O.n1 = n; O.c1 = x; O.n2 = ""; O.c2 = x; O.w1 = 1; O.fL = n === "L" ? 1 : 0; O.fHi = n === "α" || n === "β" ? 0 : 1; return O; };
  const two = (n1, c1, n2, c2, x) => { O.np = 2; O.n1 = n1; O.c1 = c1; O.n2 = n2; O.c2 = c2; const w = clamp((c2 - x) / ((c2 - c1) || 1e-9), 0, 1); O.w1 = w; O.fL = n1 === "L" ? w : 0;
    O.fHi = n1 === "L" ? (n2 === "Fe₃C" ? w : 1) : n1 === "δ" ? 1 : n1 === "α" && n2 === "γ" ? 1 - w : n1 === "γ" ? w : 0; return O; };
  function phases(sys, x, tv) {
    if (sys === "pbsn") {
      const liq = x <= 61.9 ? tab(PB.liqL, x) : tab(PB.liqR, x); if (tv >= liq) return one("L", x);
      if (tv > 183) { if (x <= 61.9) { const ca = ip(PB.solA, tv); return x <= ca ? one("α", x) : two("L", ip(PB.liqL, tv), "α", ca, x); }
        const cb = ip(PB.solB, tv); return x >= cb ? one("β", x) : two("L", ip(PB.liqR, tv), "β", cb, x); }
      const ca = tv <= 0 ? 1.5 : ip(PB.svA, tv), cb = tv <= 0 ? 99.5 : ip(PB.svB, tv); return x <= ca ? one("α", x) : x >= cb ? one("β", x) : two("α", ca, "β", cb, x);
    }
    if (sys === "cuni") { const lq = tab(CN.liq, x), so = tab(CN.sol, x); return tv >= lq ? one("L", x) : tv <= so ? one("α", x) : two("L", ip(CN.liq, tv), "α", ip(CN.sol, tv), x); }
    const liq = x <= 0.53 ? tab(FC.AB, x) : x <= 4.3 ? tab(FC.BC, x) : tab(FC.CD, x); if (tv >= liq) return one("L", x);
    if (tv > 1495) { const cd = ip(FC.AH, tv); return x <= cd ? one("δ", x) : two("L", ip(FC.AB, tv), "δ", cd, x); }
    if (tv > 1148) {
      if (x >= 4.3) return two("L", ip(FC.CD, tv), "Fe₃C", 6.69, x);
      const cj = ip(FC.JE, tv); if (x > cj) return two("L", ip(FC.BC, tv), "γ", cj, x);
      if (tv > 1394) { const ch = ip(FC.NH, tv), cn = ip(FC.NJ, tv); return x < ch ? one("δ", x) : x < cn ? two("δ", ch, "γ", cn, x) : one("γ", x); }
      return one("γ", x);
    }
    if (tv > 727) { const ce = ip(FC.ES, tv); if (x > ce) return two("γ", ce, "Fe₃C", 6.69, x);
      if (tv >= 912) return one("γ", x); const ca = ip(FC.GP, tv), c3 = ip(FC.GS, tv); return x <= ca ? one("α", x) : x < c3 ? two("α", ca, "γ", c3, x) : one("γ", x); }
    const ca = tv < 400 ? 0.005 : ip(FC.PQ, tv); return x <= ca ? one("α", x) : two("α", ca, "Fe₃C", 6.69, x);
  }
  function arrests(sys, x) {   // хүлээгдэх хугарал (b) ба тавцан (p)
    const A = [], add = (tv, k, n) => { for (const a of A) if (Math.abs(a.T - tv) < 3) return; A.push({ T: +tv.toFixed(1), k, n }); };
    if (sys === "pbsn") { const tl = x <= 61.9 ? tab(PB.liqL, x) : tab(PB.liqR, x);
      if (x < 0.25 || x > 99.75) add(tl, "p", "хайлах цэг"); else if (Math.abs(x - 61.9) < 0.6) add(183, "p", "эвтектик");
      else { add(tl, "b", "ликвидус"); if (x < 18.3) add(tab(PB.solA, x), "b", "солидус"); else if (x > 97.8) add(tab(PB.solB, x), "b", "солидус"); else add(183, "p", "эвтектик"); } }
    else if (sys === "cuni") { if (x < 0.25 || x > 99.75) add(tab(CN.liq, x), "p", "хайлах цэг"); else { add(tab(CN.liq, x), "b", "ликвидус"); add(tab(CN.sol, x), "b", "солидус"); } }
    else { const tl = x <= 0.53 ? tab(FC.AB, x) : x <= 4.3 ? tab(FC.BC, x) : tab(FC.CD, x);
      if (Math.abs(x - 4.3) < 0.03) add(1148, "p", "эвтектик"); else add(tl, x < 0.003 ? "p" : "b", x < 0.003 ? "хайлах цэг" : "ликвидус");
      if (x >= 0.003) { if (x < 0.09) add(tab(FC.AH, x), "b", "солидус"); else if (x < 0.53) { add(1495, "p", "перитектик"); if (x > 0.17) add(tab(FC.JE, x), "b", "солидус"); } else if (x < 2.11) add(tab(FC.JE, x), "b", "солидус"); else add(1148, "p", "эвтектик"); }
      if (x <= 0.0218) { add(tab(FC.GS, x), x < 0.003 ? "p" : "b", "A₃"); if (x >= 0.003) add(912 - 185 * x / 0.0218, "b", "α-ийн хил (GP)"); } else if (x < 0.75) add(tab(FC.GS, x), "b", "A₃"); else if (x > 0.79 && x < 2.11) add(tab(FC.ES, x), "b", "A_cm");
      if (x > 0.0218) add(727, "p", "эвтектоид A₁"); }
    return A.sort((a, b) => b.T - a.T);
  }
  const xv = () => (P.sys === "fec" ? +P.x / 20 : +P.x), sysD = () => SYS[P.sys] || SYS.pbsn;
  // энтальпийн хүснэгт H(T) = c_p·T + L_m·f_L + L_s·f_өндөр  → хөргөлтөд T(H)-г урвуулна
  let HT = null, HT0 = 0; const HST = 0.25;
  function buildH(sys, x) {
    const d = SYS[sys], w = sys === "fec" ? 0 : x / 100, cp = lerp(d.cp[0], d.cp[1], w), Lm = lerp(d.Lm[0], d.Lm[1], w), lo = Math.max(d.tr[0] - 40, 20), hi = d.tr[1] + 80, n = Math.ceil((hi - lo) / HST) + 1;
    HT = new Float64Array(n); HT0 = lo;
    for (let i = 0; i < n; i++) { const tv = lo + i * HST, o = phases(sys, x, tv); HT[i] = cp * tv + Lm * o.fL + d.Ls * o.fHi; if (i && HT[i] <= HT[i - 1]) HT[i] = HT[i - 1] + 1e-6; }
  }
  const HofT = (tv) => { const f = clamp((tv - HT0) / HST, 0, HT.length - 1.001), i = Math.floor(f); return lerp(HT[i], HT[i + 1], f - i); };
  const TofH = (h) => { let a = 0, b = HT.length - 1; if (h <= HT[0]) return HT0; if (h >= HT[b]) return HT0 + b * HST; while (b - a > 1) { const m = (a + b) >> 1; if (HT[m] <= h) a = m; else b = m; } return HT0 + (a + (h - HT[a]) / ((HT[b] - HT[a]) || 1e-9)) * HST; };

  /* ---- 3D ---- */
  const SX = -4.4, SY = 1.25, SZ = -0.3;
  const cab = X.rbox(3.0, 1.25, 1.9, 0.08, "#e5e7eb", { r: 0.5 }); X.add(cab, -5.3, 0, -0.5); X.tag(cab, "Оч-ялгаралтын спектрометр (spark OES), Пашен–Рунге, вакуум/Ar оптик 170–410 нм (ASTM E415, E1086)");
  const stand = X.box(1.0, 0.06, 1.0, "#1f2937", { m: 0.5, r: 0.4 }); X.add(stand, SX, SY - 0.06, SZ);
  const smp = X.cyl(0.3, 0.3, 0.14, "#9ca3af", { m: 0.9, r: 0.25 }); X.add(smp, SX, SY, SZ); X.tag(smp, "Дээж Ø40 мм (дүрслэл 1.5:1) — өнгөлсөн гадаргуугаар оч тавцан дээр доош харуулна", () => { if (P.task === "oes") I.onAction("burn"); });
  const cr = X.cyl(0.04, 0.04, 0.75, "#64748b", { m: 0.7 }); X.add(cr, SX + 0.58, SY, SZ); const arm = X.box(0.62, 0.06, 0.1, "#475569", { m: 0.6 }); X.add(arm, SX + 0.29, SY + 0.69, SZ);
  const pin = X.cyl(0.05, 0.05, 0.42, "#94a3b8", { m: 0.8 }); X.add(pin, SX, SY + 0.27, SZ); X.tag(arm, "Дээж дарагч (электрод-дээжийн зай 3–4 мм тогтмол)");
  const ringM = new T.MeshBasicMaterial({ color: X.col("#a5b4fc"), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide });
  const ring = new T.Mesh(new T.RingGeometry(0.26, 0.4, 40), ringM); ring.rotation.x = -Math.PI / 2; X.add(ring, SX, SY + 0.005, SZ);
  const oesS = X.screen(1.0, 0.5, { px: 320, bg: "#0b1220", fg: "#7dd3fc" }); X.add(oesS.mesh, -6.0, 0.72, 0.46);
  const arC = X.cyl(0.26, 0.26, 3.0, "#9ca3af", { m: 0.5, r: 0.4 }); X.add(arC, -7.4, 0, -2.6); const arT = X.cyl(0.2, 0.26, 0.3, "#2f6b3a", { m: 0.3, r: 0.5 }); X.add(arT, -7.4, 3.0, -2.6);
  const reg = X.box(0.3, 0.22, 0.2, "#d4d4d8", { m: 0.7 }); X.add(reg, -7.4, 3.3, -2.6); X.tag(arC, "Аргон 5.0 (99.999 %) — ус, O₂ < 2 ppm; 170–200 нм-ийн VUV шугамыг (C, P, S) O₂ шингээдэг тул заавал цэвэрлэнэ");
  X.wire([-7.4, 3.4, -2.45], [-5.6, 1.0, -1.45], "#1f2937", { sag: 0.6, r: 0.025 });
  const grd = X.rbox(1.0, 0.35, 0.7, 0.05, "#3f3f46", { r: 0.5 }); X.add(grd, -2.0, 0, 1.4); const belt = X.rbox(0.3, 1.1, 0.14, 0.04, "#7c5a3a", { r: 1 }); X.add(belt, -2.0, 0.35, 1.25);
  const mot = X.cyl(0.22, 0.22, 0.5, "#1e3a8a", { m: 0.4 }); mot.rotation.z = Math.PI / 2; X.add(mot, -1.4, 0.45, 1.3); X.tag(grd, "Туузан өнгөлөгч Al₂O₃ 60 грит — оксид, бохирдлыг авч шинэ гадаргуу гаргана", () => { if (P.task === "oes") I.onAction("grind"); });
  const tray = X.box(1.4, 0.05, 0.7, "#52525b", { m: 0.4 }); X.add(tray, -0.4, 0, 1.8); X.tag(tray, "Дээжүүд: үл мэдэгдэх №1, №2, тохируулгын (setting-up) RE дээжүүд");
  [[-0.85, "#9ca3af"], [-0.4, "#a1a1aa"], [0.05, "#d6d3d1"]].forEach(([x, c]) => { const q = X.cyl(0.18, 0.18, 0.1, c, { m: 0.9, r: 0.3 }); X.add(q, x, 0.05, 1.8); });
  const bA = board(X, 4.2, 2.5, { px: 1100, y: 0.9 }); X.add(bA.g, -2.4, 0, -2.6); X.tag(bA.g, "Спектр: бүтэн муж ба сонгосон шугамын томруулалт, сүүлийн шаталтын үр дүн");
  const bB = board(X, 4.6, 2.5, { px: 1100, y: 0.9 }); X.add(bB.g, 2.45, 0, -2.6); X.tag(bB.g, "Фазын диаграмм, уях шугам ба хөргөлтийн муруй");
  // хайлуулах зуух, тигель, термопар
  const FX = 5.6, FZ = -0.4;
  const fur = X.cyl(0.8, 0.8, 1.2, "#52525b", { m: 0.4, r: 0.6 }); X.add(fur, FX, 0, FZ); X.tag(fur, "Цахилгаан тигелийн зуух 1650 °C хүртэл");
  const furR = X.cyl(0.62, 0.62, 0.04, "#1c1917", { r: 0.9 }); X.add(furR, FX, 1.2, FZ);
  const cru = X.lathe([[0.001, 0], [0.26, 0], [0.32, 0.1], [0.38, 0.7], [0.36, 0.7], [0.3, 0.12], [0.001, 0.12]], "#3f3f46", { r: 0.9 }); X.add(cru, FX, 0.9, FZ); X.tag(cru, "Графит-шавар тигель ~200 г хайлш");
  const meltM = own(X, "#a8a29e", { m: 0.9, r: 0.15, e: "#000000" }), melt = new T.Mesh(new T.CylinderGeometry(0.355, 0.355, 0.02, 32), meltM); X.add(melt, FX, 1.47, FZ);
  const tcs = X.cyl(0.04, 0.04, 2.3, "#64748b", { m: 0.7 }); X.add(tcs, FX + 1.2, 0, FZ); const tca = X.box(1.25, 0.06, 0.08, "#475569", { m: 0.6 }); X.add(tca, FX + 0.6, 2.25, FZ);
  const tc = X.cyl(0.025, 0.025, 0.87, "#d6d3d1", { m: 0.6, r: 0.4 }); X.add(tc, FX, 1.38, FZ); X.tag(tc, "Термопар (Pb–Sn: K төрөл, Cu–Ni ба Fe–C: B/S төрөл) Al₂O₃ бүрхүүлтэй");
  const lg1 = X.rbox(0.9, 0.5, 0.6, 0.05, "#e2e8f0", { r: 0.5 }); X.add(lg1, 4.1, 0, 1.2); const lgS = X.screen(0.74, 0.3, { px: 260, bg: "#0b1220", fg: "#fca5a5" }); X.add(lgS.mesh, 4.1, 0.3, 1.51); X.tag(lg1, "Өгөгдөл бичигч: 2 с тутам T, хүйтэн холболтын нөхөн тохируулгатай");
  X.wire([FX + 0.1, 2.25, FZ], [4.1, 0.45, 1.2], "#dc2626", { sag: 0.4, r: 0.015 });
  const lid = X.cyl(0.66, 0.66, 0.12, "#57534e", { r: 0.8 }); X.add(lid, 7.0, 0, 1.4);
  const lit = new T.PointLight(X.col("#a5b4fc"), 0, 3, 2); lit.position.set(SX, SY + 0.15, SZ + 0.2); X.g.add(lit);
  const fx = pfx(X, LOW() ? 500 : 1400, { col: (u, k, q) => { if (k) { q[0] = 1; q[1] = 0.72 - 0.4 * u; q[2] = 0.25 - 0.2 * u; q[3] = 1 - u; } else { q[0] = 0.7 + 0.3 * (1 - u); q[1] = 0.75 + 0.2 * (1 - u); q[2] = 1; q[3] = (1 - u) * 0.9; } } });
  const lbl = X.label("", [SX, 2.3, SZ], { cls: "big" }), lbl2 = X.label("", [FX + 0.9, 2.1, FZ + 0.7], {});

  /* ---- төлөв ---- */
  let S = null, seed = 1, R = rng(1), dirty = true, tAcc = 0; const RV = rng(424242);   // RV — зөвхөн дүрслэлийн бөөмст
  const gT = gate(10);
  function makeSamples(sd) {
    const r = rng((sd + 5) >>> 0), ks = GK.slice(); for (let i = ks.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = ks[i]; ks[i] = ks[j]; ks[j] = t; }
    const mk = (g) => ({ g, c: EL.map((e) => { const nom = GR[g].c[e.k], rg = GR[g].r[e.k]; if (!rg) return +(nom * (1 + 0.12 * r.g())).toFixed(4);
      const w = rg[1] - rg[0]; return +(rg[0] > 0 ? clamp(nom + w * 0.2 * r.g(), rg[0] + 0.1 * w, rg[1] - 0.1 * w) : clamp(nom * (1 + 0.15 * r.g()), 0.0005, rg[1] * 0.9)).toFixed(4); }) });
    return { u1: mk(ks[0]), u2: mk(ks[1]), dr: EL.map(() => +clamp(1 + 0.07 * r.g(), 0.86, 1.14).toFixed(4)) };
  }
  const freshTh = () => ({ ph: "idle", T: 25, Tm: 25, H: 0, t: 0, tl: 0, k: 0, Tst: 0, Tend: 0, sys: "", x: 0, data: [], marks: [], found: [], arr: [] });
  function fresh() { const sm = makeSamples(seed); return { ph: "idle", tp: 0, gt: 0, sm: { u1: sm.u1, u2: sm.u2 }, dr: sm.dr, std: { low: null, ss: null }, spots: { u1: 0, u2: 0 }, burns: { u1: [], u2: [] }, cur: null, last: null, nb: 0,
    dec: { u1: 0, u2: 0 }, th: freshTh(), sc: { std: 0, u1: 0, u2: 0, arr: 0, lev: 0 } }; }
  const ei = () => clamp(IX[P.el] ?? 0, 0, NE - 1);
  function doBurn() {   // нэг шаталтын үр дүн (шаталт эхлэхэд тооцно)
    const sk = P.smp === "u2" ? "u2" : "u1", s = S.sm[sk], pr = P.prog === "ss" ? "ss" : "low", ar = !!P.ar, gnd = S.spots[sk] > 0, st = S.std[pr];
    const b = { s: sk, pr, c: [], R: [], fl: [], ok: true, why: "" };
    if (!ar) { b.ok = false; b.why = "Ar цэвэрлэгээгүй — O₂ 170–200 нм-ийн C, P, S шугамыг шингээж, шаталт сарнисан (цагаан толбо)"; }
    else if (!gnd) { b.ok = false; b.why = "Гадаргуу өнгөлөөгүй/ашигласан толбо — исэл, бохирдлоос Fe-ийн эрчим бага, үр дүн хүчингүй"; }
    for (let i = 0; i < NE; i++) {
      const e = EL[i], q = prm(e, pr), ct = s.c[i]; let r = resp(ct, q) * S.dr[i] * (1 + e.rs * R.g()) + q.a * 0.0004 * R.g();
      if (!ar && e.vuv) r *= 0.06; if (!gnd) r *= 1.25 + 0.1 * R.g(); if (st) r *= st[i];
      const cm = Math.max(0, inv(r, q)); b.R.push(+r.toFixed(5)); b.c.push(+cm.toFixed(5)); b.fl.push(cm > q.hi ? 1 : q.lo && cm < q.lo ? -1 : 0);
    }
    return b;
  }
  function burnAct() {
    if (P.task !== "oes") return X.note("«Ажил» = Спектр шинжилгээ сонго", true);
    if (S.ph !== "idle") return X.note("Шаталт явагдаж байна", true);
    S.cur = doBurn(); S.ph = "flush"; S.tp = 0; X.note("Ar цэвэрлэгээ → урьдчилсан оч (400 Гц) → интегралчлал");
  }
  function finishBurn() {
    const b = S.cur, sk = b.s; S.cur = null; S.last = b; S.nb++; if (S.spots[sk] > 0) S.spots[sk]--;
    const lab = SMN[sk], n = S.burns[sk].length + 1, cell = (i) => (b.fl[i] > 0 ? `>${fmtC(prm(EL[i], b.pr).hi, EL[i].k)}` : b.fl[i] < 0 ? `<${prm(EL[i], b.pr).lo}` : +fmtC(b.c[i], EL[i].k));
    if (!b.ok) { X.row([lab, `${n}* хүчингүй`, "—", "—", "—", "—", "—", "—", "—", "—"]); X.note(b.why, true); }
    else { S.burns[sk].push(b); if (S.burns[sk].length > 12) S.burns[sk].shift(); X.row([lab, String(n), ...[0, 1, 2, 3, 4, 5, 6, 7].map(cell)]); X.step(1);
      const v = S.burns[sk].filter((q) => q.pr === b.pr); if (v.length >= 2) { const a = v[v.length - 1].c[0], c = v[v.length - 2].c[0], r = 0.01 + 0.03 * Math.max(a, c);
        X.note(Math.abs(a - c) <= r ? `Давталт хангасан: |ΔC| = ${nf(Math.abs(a - c), 3)} ≤ r = ${nf(r, 3)} % — дунджийг ашиглана` : `|ΔC| = ${nf(Math.abs(a - c), 3)} > r = ${nf(r, 3)} % — 3 дахь шаталт хий (ASTM E415)`, Math.abs(a - c) > r); }
      if (b.fl.some((f) => f > 0)) X.note("Зарим элемент программын калибровкийн мужаас гадуур (>) — тохирох программыг сонго", true);
      if (!S.std[b.pr]) X.note("Энэ программд стандартчилал хийгээгүй — багажийн шилжилтээр хазайлттай байж болно", true); }
    setChart(); dirty = true;
  }
  function stdAct() {
    if (P.task !== "oes") return X.note("«Ажил» = Спектр шинжилгээ сонго", true);
    if (S.ph !== "idle") return X.note("Шаталт явагдаж байна", true);
    if (!P.ar) return X.note("Аргоныг асаа — стандартчилал Ar орчинд хийгдэнэ", true);
    const pr = P.prog === "ss" ? "ss" : "low"; S.std[pr] = S.dr.map((d) => +(1 / d * (1 + 0.003 * R.g())).toFixed(5)); S.sc.std = 1; X.step(0);
    X.row([`Стандартчилал (${pr === "ss" ? "Fe-Cr-Ni" : "Fe бага хайлш"})`, "α", ...S.std[pr].slice(0, 8).map((v) => +v.toFixed(3))]);
    X.note(`RE-өндөр ба RE-нам дээжийг 2 удаа шатааж, 2 цэгийн засвар R' = α·R + β тооцоолов (Cu α = ${nf(S.std[pr][8], 3)})`); setChart(); dirty = true;
  }
  function grindAct() {
    if (P.task !== "oes") return X.note("«Ажил» = Спектр шинжилгээ сонго", true);
    if (S.ph !== "idle") return X.note("Шаталт явагдаж байна", true);
    const sk = P.smp === "u2" ? "u2" : "u1"; S.ph = "grind"; S.gt = 0; S.spots[sk] = 4; X.note(`${SMN[sk]}: 60 гритийн тууз, хөргөхгүйгээр 0.5 мм авч, 4 шаталтын толбо бэлтгэв`);
  }
  function meanOf(sk) { const pr = P.prog === "ss" ? "ss" : "low", v = S.burns[sk].filter((q) => q.pr === pr); if (v.length < 2) return null;
    const m = EL.map((_, i) => v.reduce((a, q) => a + q.c[i], 0) / v.length), fl = EL.map((_, i) => (v.some((q) => q.fl[i] > 0) ? 1 : v.every((q) => q.fl[i] < 0) ? -1 : 0)); return { m, fl, n: v.length, pr }; }
  function viol(g, m) { const out = []; for (const k in GR[g].r) { const [lo, hi] = GR[g].r[k], v = m[IX[k]]; if (v < lo - 1e-9 || v > hi + 1e-9) out.push(`${k} ${fmtC(v, k)} ∉ [${lo}; ${hi}]`); } return out; }
  function decAct() {
    if (P.task !== "oes") return X.note("«Ажил» = Спектр шинжилгээ сонго", true);
    const sk = P.smp === "u2" ? "u2" : "u1", mo = meanOf(sk);
    if (!mo) return X.note("Энэ программаар дор хаяж 2 хүчинтэй шаталт хэрэгтэй", true);
    if (mo.fl.some((f) => f > 0)) return X.note("Дундаж утгад калибровкийн мужаас гадуур элемент байна — Fe-Cr-Ni программаар дахин шинжил", true);
    if (S.sc[sk]) return X.note("Энэ дээжийн шийдвэр аль хэдийн зөв гарсан", true);
    const g = GR[P.grade] ? P.grade : "c45", tru = S.sm[sk].g, vi = viol(g, mo.m), ok = g === tru; S.dec[sk]++;
    if (ok) S.sc[sk] = S.dec[sk] === 1 ? 20 : 10; X.step(2);
    X.row([SMN[sk], "дундаж", ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => +fmtC(mo.m[i], EL[i].k))]);
    X.result(`<b>${SMN[sk]} → ${GR[g].n}</b>: ${vi.length ? `хязгаараас гарсан: ${vi.join("; ")}` : "бүх хязгаарт багтсан"}. ` +
      `${ok ? `<b>Зөв</b> — дээж нь ${GR[tru].n}.` : "<b>Буруу</b> — өөр маркийг шалга (Cr, Mo, Ni, C-ийн хязгаар)."} Дундаж ${mo.n} шаталт, ${mo.pr === "ss" ? "Fe-Cr-Ni" : "бага хайлшит"} программ; ${S.std[mo.pr] ? "стандартчилсан" : "<b>стандартчилалгүй</b>"}.` + scoreTxt());
    dirty = true;
  }
  /* ---- дулааны шинжилгээ ---- */
  function meltAct() {
    if (P.task !== "therm") return X.note("«Ажил» = Дулааны шинжилгээ сонго", true);
    const th = S.th; if (th.ph === "heat" || th.ph === "cool") return X.note("Хөргөлт явагдаж байна — дуусахыг хүлээ", true);
    const sys = SYS[P.sys] ? P.sys : "pbsn", x = xv(), d = SYS[sys]; buildH(sys, x);
    const A = arrests(sys, x), tl = A.length ? A[0].T : d.tr[1], Tst = Math.min(tl + (sys === "pbsn" ? 50 : 40), d.tr[1] + 40), Tend = d.Te;
    Object.assign(th, { ph: "heat", sys, x, Tst, Tend, arr: A, found: [], marks: [], data: [], t: 0, tl: 0 }); th.k = (HofT(Tst) - HofT(Tend)) / (((Tst + Tend) / 2 - 25) * 800);
    X.result(null); setChart(); X.note(`${d.n} ${nf(x, sys === "fec" ? 2 : 1)} ${d.u}: ${nf(Tst, 0)} °C хүртэл хайлуулж байна…`); dirty = true;
  }
  function markAct() {
    if (P.task !== "therm") return X.note("«Ажил» = Дулааны шинжилгээ сонго", true);
    const th = S.th; if (!th.data.length) return X.note("Хөргөлтийн муруй алга — «Хайлуулж хөргөх»", true);
    let p; if (th.ph === "cool") p = [th.t, th.Tm]; else { const i = clamp(Math.round(+P.tc / 100 * (th.data.length - 1)), 0, th.data.length - 1); p = th.data[i]; }
    let best = -1, bd = 1e9; th.arr.forEach((a, i) => { const dd = Math.abs(a.T - p[1]); if (dd < bd) { bd = dd; best = i; } });
    const hit = best >= 0 && bd <= 6, a = th.arr[best], d = SYS[th.sys];
    th.marks.push([+p[0].toFixed(1), +p[1].toFixed(1)]); if (th.marks.length > 20) th.marks.shift();
    if (hit && !th.found.includes(best)) th.found.push(best);
    X.row([`${d.n} ${nf(th.x, th.sys === "fec" ? 2 : 1)} ${d.u}`, `тэмдэг ${th.marks.length}`, `T = ${nf(p[1], 1)} °C`, `t = ${nf(p[0], 0)} с`, hit ? a.n : "—", hit ? `${a.T} °C` : "—", hit ? `Δ ${nf(p[1] - a.T, 1)}` : "таарсангүй", hit ? (a.k === "p" ? "тавцан" : "хугарал") : "", "", ""]);
    const sc = Math.round(30 * th.found.length / Math.max(1, th.arr.length)); S.sc.arr = Math.max(S.sc.arr, sc); if (th.found.length) X.step(4);
    X.note(hit ? `${a.n} ${a.T} °C (${a.k === "p" ? "инвариант тавцан" : "налуугийн хугарал"}) — олсон ${th.found.length}/${th.arr.length}` : `Ойролцоо онцлог цэг алга (±6 °C) — муруйн хугарал/тавцан дээр курсорыг тавь`, !hit);
    setChart(); dirty = true;
  }
  function leverAct() {
    if (P.task !== "therm") return X.note("«Ажил» = Дулааны шинжилгээ сонго", true);
    const sys = SYS[P.sys] ? P.sys : "pbsn", x = xv(), tv = +P.Tl, o = phases(sys, x, tv), d = SYS[sys], dp = sys === "fec" ? 3 : 1;
    if (tv < d.tr[0] || tv > d.tr[1]) return X.note(`T-г ${d.tr[0]}–${d.tr[1]} °C мужид тавь`, true);
    if (o.np < 2) return X.note(`${nf(tv, 0)} °C, ${nf(x, dp)} ${d.u}: нэг фазтай бүс (${o.n1}) — хоёр фазтай бүсэд T-г тавь`, true);
    const W = o.w1 * 100, g = +P.fg, ok = Math.abs(g - W) <= 3; if (ok) { S.sc.lev = 20; X.step(5); }
    X.row([`${d.n} ${nf(x, dp)} ${d.u}`, `T = ${nf(tv, 0)} °C`, `${o.n1}: ${nf(o.c1, dp)}`, `${o.n2}: ${nf(o.c2, dp)}`, `W(${o.n1}) = ${nf(W, 1)} %`, `таамаг ${nf(g, 0)} %`, ok ? "✓" : "✗", "", "", ""]);
    X.result(`<b>Хөшүүргийн дүрэм</b> ${nf(tv, 0)} °C, C₀ = ${nf(x, dp)} ${d.u}: ${o.n1} + ${o.n2}. Уях шугамын үзүүр: C(${o.n1}) = ${nf(o.c1, dp)}, C(${o.n2}) = ${nf(o.c2, dp)}. ` +
      `W(${o.n1}) = (C(${o.n2}) − C₀)/(C(${o.n2}) − C(${o.n1})) = <b>${nf(W, 1)} %</b>, W(${o.n2}) = ${nf(100 - W, 1)} %. Таны таамаг ${nf(g, 0)} % → ${ok ? "<b>зөв</b> (±3 %)" : "<b>буруу</b>"}.` + scoreTxt());
    setChart(); dirty = true;
  }
  const scoreTxt = () => { const s = S.sc, L2 = [["стандартчилал", s.std ? 10 : 0, 10], ["дээж №1", s.u1, 20], ["дээж №2", s.u2, 20], ["хугарал/тавцан", s.arr, 30], ["хөшүүргийн дүрэм", s.lev, 20]];
    return `<br>Оноо: ${L2.map((p) => `${p[0]} ${p[1]}/${p[2]}`).join(" · ")} → <b>${L2.reduce((a, p) => a + p[1], 0)}/100</b>`; };
  function setChart() {
    X.plotClear();
    if (P.task === "therm") { const th = S.th; X.chartCfg({ x: "t, с", y: "T, °C", type: "line", series: [{ n: "Хөргөлтийн муруй (термопар)", c: "#dc2626" }], fit: false, xr: undefined, yr: undefined,
      lines: th.marks.map((m) => ({ y: m[1], n: `${m[1]} °C`, c: "#2563eb" })) }); X.plotSet(0, th.data); return; }
    const e = EL[ei()], pr = P.prog === "ss" ? "ss" : "low", q = prm(e, pr), cs = pr === "ss" && e.l2 ? (e.k === "Cr" ? [10, 13, 16, 19, 23, 27] : [3, 6, 9, 12, 16, 22]) : CRF.map((f) => q.hi * f);
    const g = GR[P.grade], rg = g && g.r[e.k];
    X.chartCfg({ x: `R = I(${e.k} ${q.l})/I(Fe 271.44)`, y: `${e.k}, %`, type: "scatter", series: [{ n: "CRM — үйлдвэрийн калибровк", c: "#2563eb" }, { n: "Дээжийн шаталт", c: "#dc2626" }], fit: true, xr: undefined, yr: undefined,
      lines: rg ? [{ y: rg[1], n: `${g.n.split(" ")[0]} max`, c: "#f59e0b" }].concat(rg[0] > 0 ? [{ y: rg[0], n: "min", c: "#f59e0b" }] : []) : [] });
    X.plotSet(0, cs.map((c, i) => [+(resp(c, q) * (1 + 0.006 * Math.sin(i * 2.7 + e.l))).toFixed(5), +c.toFixed(4)]));
    const sk = P.smp === "u2" ? "u2" : "u1"; X.plotSet(1, S.burns[sk].filter((b) => b.pr === pr).map((b) => [b.R[ei()], +b.c[ei()].toFixed(5)]));
  }
  /* ---- дүрслэл ---- */
  function drawA() {
    const b = S.cur || S.last, e = EL[ei()], pr = b ? b.pr : P.prog === "ss" ? "ss" : "low", q = prm(e, pr), amp = S.ph === "pre" ? 0.35 + 0.3 * Math.min(1, S.tp / 2) : S.ph === "int" ? 1 : S.ph === "flush" || S.ph === "grind" || !b ? 0 : 1;
    const key = `${S.ph}|${S.nb}|${P.el}|${pr}|${P.ar}|${P.smp}|${Math.round(amp * 10)}`; if (!drawKey(bA.scr, key)) return;
    bA.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, `OES · ${pr === "ss" ? "Fe-Cr-Ni программ" : "Fe бага хайлшит программ"} · ${b ? SMN[b.s] : SMN[P.smp] || ""}`, 18, 26, { f: F(24, 800), c: "#e2e8f0" });
      txt(c, P.ar ? "Ar ✓" : "Ar ✗", W - 18, 26, { a: "right", f: F(22, 800), c: P.ar ? "#4ade80" : "#f87171" });
      const x0 = 60, x1 = W * 0.64, y0 = 58, y1 = H * 0.5, lx = (l) => x0 + (l - 175) / 235 * (x1 - x0);
      c.strokeStyle = "#334155"; c.lineWidth = 1; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
      for (let l = 175; l <= 400; l += 25) { const xx = lx(l); txt(c, String(l), xx, y1 + 14, { a: "center", f: F(16, 600), c: "#94a3b8" }); }
      txt(c, "λ, нм", x1, y1 + 36, { a: "right", f: F(16, 700), c: "#94a3b8" });
      if (amp > 0) { c.lineWidth = 2; c.strokeStyle = "#64748b"; for (const f of FE) { const h = amp * f[1] * (y1 - y0) * 0.8 * (P.ar || f[0] > 200 ? 1 : 0.1); c.beginPath(); c.moveTo(lx(f[0]), y1); c.lineTo(lx(f[0]), y1 - h); c.stroke(); }
        for (let i = 0; i < NE; i++) { const qq = prm(EL[i], b ? b.pr : pr), l = qq.l, r = b ? b.R[i] : 0, h = amp * Math.min(1, 0.05 + 0.55 * r) * (y1 - y0) * 0.92; const sel = i === ei();
          c.strokeStyle = sel ? "#fbbf24" : "#38bdf8"; c.lineWidth = sel ? 4 : 2.5; c.beginPath(); c.moveTo(lx(l), y1); c.lineTo(lx(l), y1 - h); c.stroke();
          txt(c, EL[i].k, lx(l), Math.max(y0 + 12, y1 - h - 12), { a: "center", f: F(16, 800), c: sel ? "#fbbf24" : "#7dd3fc", halo: "#0b1220" }); } }
      else txt(c, S.ph === "flush" ? "Ar цэвэрлэгээ…" : S.ph === "grind" ? "Өнгөлж байна…" : "Шаталт хийгээгүй", (x0 + x1) / 2, (y0 + y1) / 2, { a: "center", f: F(26, 700), c: "#94a3b8" });
      // томруулалт
      const zy0 = y1 + 56, zy1 = H - 40, l0 = q.l, zl = (l) => x0 + (l - l0 + 0.25) / 0.5 * (x1 - x0), rv = b && amp > 0 ? b.R[ei()] : 0;
      c.strokeStyle = "#334155"; c.strokeRect(x0, zy0, x1 - x0, zy1 - zy0); c.fillStyle = "rgba(251,191,36,0.13)"; c.fillRect(zl(l0 - 0.015), zy0, zl(l0 + 0.015) - zl(l0 - 0.015), zy1 - zy0);
      c.strokeStyle = "#fbbf24"; c.lineWidth = 3; c.beginPath();
      for (let k = 0; k <= 200; k++) { const l = l0 - 0.25 + k * 0.0025, bg = 0.06 + q.b * q.a * 0.5, yv = amp * (bg + rv * Math.exp(-(((l - l0) / 0.011) ** 2)) + 0.12 * Math.exp(-(((l - l0 - 0.11) / 0.012) ** 2))), yy = zy1 - Math.min(1, yv / 1.3) * (zy1 - zy0) * 0.92; if (k) c.lineTo(zl(l), yy); else c.moveTo(zl(l), yy); }
      c.stroke(); txt(c, `${e.k} ${q.l} нм ± 0.25`, x0 + 8, zy0 + 16, { f: F(18, 800), c: "#fbbf24" }); txt(c, `R = ${b && amp > 0 ? nf(rv, 4) : "—"}`, x1 - 8, zy0 + 16, { a: "right", f: F(18, 800), c: "#e2e8f0" });
      txt(c, "Fe интерференц →", zl(l0 + 0.11), zy0 + 40, { a: "center", f: F(16, 600), c: "#94a3b8" });
      // үр дүн
      const rx = W * 0.68; txt(c, b && S.ph === "idle" ? (b.ok ? "Сүүлийн шаталт, %" : "ХҮЧИНГҮЙ ШАТАЛТ") : "Үр дүн", rx, 76, { f: F(22, 800), c: b && !b.ok && S.ph === "idle" ? "#f87171" : "#e2e8f0" });
      for (let i = 0; i < NE; i++) { const yy = 112 + i * 52, v = b && S.ph === "idle" ? b.c[i] : null, fl = b ? b.fl[i] : 0, qq = prm(EL[i], b ? b.pr : pr);
        txt(c, EL[i].k, rx, yy, { f: F(22, 800), c: i === ei() ? "#fbbf24" : "#7dd3fc" });
        txt(c, v == null ? "—" : fl > 0 ? `> ${fmtC(qq.hi, EL[i].k)}` : fl < 0 ? `< ${qq.lo}` : fmtC(v, EL[i].k), W - 24, yy, { a: "right", f: F(24, 800), c: fl ? "#f87171" : "#f8fafc" }); }
    });
  }
  function drawB() {
    const th = S.th, sys = th.ph !== "idle" ? th.sys : SYS[P.sys] ? P.sys : "pbsn", d = SYS[sys], x = th.ph !== "idle" ? th.x : xv(), tl = +P.Tl;
    const key = `${sys}|${x}|${tl}|${th.data.length}|${th.marks.length}|${P.tc}|${th.ph}|${Math.round(th.Tm)}|${P.task}`; if (!drawKey(bB.scr, key)) return;
    bB.scr.set((c, W, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); const dp = sys === "fec" ? 2 : 1;
      txt(c, `${d.n} диаграмм · C₀ = ${nf(x, dp)} ${d.u}`, 16, 26, { f: F(24, 800) });
      const gx = 8, gy = 44, gw = W * 0.56, gh = H - 52, l = 62, bt = 46, pw = gw - l - 12, ph = gh - bt - 8, X0 = gx + l, Y0 = gy + 8;
      const sx = (v) => X0 + (v - d.xr[0]) / (d.xr[1] - d.xr[0]) * pw, sy = (v) => Y0 + ph - (v - d.tr[0]) / (d.tr[1] - d.tr[0]) * ph;
      c.strokeStyle = "#94a3b8"; c.lineWidth = 1; c.strokeRect(X0, Y0, pw, ph);
      for (const v of ticks(d.tr[0], d.tr[1], 5)) { txt(c, String(v), X0 - 6, sy(v), { a: "right", f: F(16, 600), c: "#475569" }); c.strokeStyle = "#eef2f7"; c.beginPath(); c.moveTo(X0, sy(v)); c.lineTo(X0 + pw, sy(v)); c.stroke(); }
      for (const v of ticks(d.xr[0], d.xr[1], 5)) txt(c, String(v), sx(v), Y0 + ph + 14, { a: "center", f: F(16, 600), c: "#475569" });
      txt(c, d.u, X0 + pw, Y0 + ph + 36, { a: "right", f: F(16, 700), c: "#334155" }); txt(c, "T, °C", X0 + 4, Y0 + 12, { f: F(16, 700), c: "#334155" });
      c.save(); c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip(); c.strokeStyle = "#1e3a8a"; c.lineWidth = 3;
      for (const pl of d.lines) { c.beginPath(); pl.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1])))); c.stroke(); }
      for (const iv of d.inv) { c.beginPath(); c.moveTo(sx(iv[0]), sy(iv[2])); c.lineTo(sx(iv[1]), sy(iv[2])); c.stroke(); }
      for (const lb of d.lab) txt(c, lb[2], sx(lb[0]), sy(lb[1]), { a: "center", f: F(18, 800), c: "#64748b" });
      c.setLineDash([8, 6]); c.strokeStyle = "#dc2626"; c.lineWidth = 2; c.beginPath(); c.moveTo(sx(x), Y0); c.lineTo(sx(x), Y0 + ph); c.stroke(); c.setLineDash([]);
      if (tl >= d.tr[0] && tl <= d.tr[1]) { const o = phases(sys, x, tl);
        if (o.np === 2) { c.strokeStyle = "#16a34a"; c.lineWidth = 4; c.beginPath(); c.moveTo(sx(o.c1), sy(tl)); c.lineTo(sx(Math.min(o.c2, d.xr[1])), sy(tl)); c.stroke();
          [[o.c1, o.n1], [o.c2, o.n2]].forEach(([cc, nn]) => { c.fillStyle = "#16a34a"; c.beginPath(); c.arc(sx(Math.min(cc, d.xr[1])), sy(tl), 6, 0, TAU); c.fill(); txt(c, `${nn} ${nf(cc, sys === "fec" ? 3 : 1)}`, sx(Math.min(cc, d.xr[1])), sy(tl) - 16, { a: "center", f: F(17, 800), c: "#166534", halo: "#fff" }); }); }
        txt(c, `${nf(tl, 0)} °C: ${o.np === 2 ? `${o.n1} + ${o.n2} · W(${o.n1}) = ?` : o.n1}`, X0 + pw - 6, Y0 + 16, { a: "right", f: F(18, 800), c: "#166534", halo: "#fff" }); }
      if (th.ph === "cool" || th.ph === "heat") { c.fillStyle = "#dc2626"; c.beginPath(); c.arc(sx(x), sy(clamp(th.Tm, d.tr[0], d.tr[1])), 8, 0, TAU); c.fill(); }
      c.restore();
      // хөргөлтийн муруй
      const cx = W * 0.58, cur = th.data.length && th.ph !== "cool" ? th.data[clamp(Math.round(+P.tc / 100 * (th.data.length - 1)), 0, th.data.length - 1)] : null;
      txt(c, th.ph === "idle" ? "Хөргөлтийн муруй — «Хайлуулж хөргөх»" : `T = ${nf(th.Tm, 1)} °C · t = ${nf(th.t, 0)} с`, cx + 8, 26, { f: F(20, 800), c: "#7f1d1d" });
      gplot(c, cx, 44, W - cx - 6, H - 52, [{ pts: th.data, c: "#dc2626", w: 3 }, { pts: th.marks, c: "#2563eb", line: false, dots: 7 }],
        { fs: 16, xl: "t, с", yl: "T, °C", lines: cur ? [{ x: cur[0], n: `${nf(cur[1], 1)} °C`, c: "#2563eb" }] : [], yr: th.data.length ? undefined : [d.tr[0], d.tr[1]] });
    });
  }
  function status() {
    if (P.task === "therm") { const th = S.th; return th.ph === "heat" ? `Хайлуулж байна: ${nf(th.T, 0)} °C` : th.ph === "cool" ? `Хөргөж байна: ${nf(th.Tm, 1)} °C` : th.ph === "done" ? "Хөргөлт дууслаа — хугарлыг тэмдэглэ" : "Хайлш, найрлагыг сонго"; }
    return { flush: "Ar цэвэрлэгээ", pre: "Урьдчилсан оч", int: "Интегралчлал", grind: "Өнгөлж байна" }[S.ph] || "OES бэлэн";
  }
  const I = {
    title: "Металлын найрлага (оч-ялгаралтын спектрометр) ба фазын диаграмм: маркийн тодорхойлолт, хөргөлтийн муруй, хөшүүргийн дүрэм",
    goal: "<b>1. OES:</b> Ar цэвэрлэгээ, стандартчилал (2 цэгийн засвар), дээжийг өнгөлж давталттай шатаан C, Si, Mn, P, S, Cr, Ni, Mo, Cu-г тодорхойлж, EN стандартын маркийн хүснэгттэй тулган <b>хоёр үл мэдэгдэх гангийн маркийг</b> тогтоо. " +
      "<b>2. Дулааны шинжилгээ:</b> Pb–Sn, Cu–Ni, Fe–C хайлшийг хайлуулж хөргөлтийн муруй бич; <b>хугарал (ликвидус, солидус, A₃, A_cm) ба тавцан (эвтектик, перитектик, эвтектоид)</b>-гийн температурыг тэмдэглэж диаграммтай харьцуул; сонгосон T-д <b>хөшүүргийн дүрмээр</b> фазын хувийг тооцоол.",
    kit: ["Оч-ялгаралтын спектрометр (Пашен–Рунге, 170–410 нм), оч тавцан", "Аргон 5.0 баллон, редуктор", "Туузан өнгөлөгч Al₂O₃ 60 грит", "Тохируулгын (setting-up) RE дээж, CRM", "Тигелийн зуух 1650 °C, графит-шавар тигель", "Термопар K / S / B, өгөгдөл бичигч", "Pb–Sn, Cu–Ni, Fe–C хайлшууд"],
    theory: "<p><b>Оч-ялгаралтын спектрометр:</b> электрод ба дээжийн хооронд Ar орчинд 400 Гц-ийн оч ассаар материалыг ууршуулж өдөөнө; элемент бүр өөрийн долгионы урттай шугам ялгаруулна. Эрчмийг Fe-ийн дотоод стандарттай харьцуулна: R = I_x/I_Fe; калибровкийн муруй c = f(R) нь CRM-ээр байгуулагдана (BEC — арын эквивалент концентрац; өндөр концентрацад өөрөө шингээлтээр муруйна). " +
      "Багажийн шилжилтийг 2 тохируулгын дээжээр R' = α·R + β хэлбэрээр засна (стандартчилал). 200 нм-ээс богино (VUV) C 193.09, P 178.29, S 180.73 нм шугамыг агаарын O₂ шингээдэг тул оптик ба оч тавцанг Ar-аар цэвэрлэнэ. Дор хаяж 2 шаталт, давталтын шалгуур (ASTM E415 — бага хайлшит, E1086 — зэвэрдэггүй ган).</p>" +
      "<p><b>Фазын диаграмм:</b> хөшүүргийн дүрэм W_α = (C_β − C₀)/(C_β − C_α). Гиббсийн фазын дүрэм (p = const): F = C − Ph + 1 — хоёр компонент, гурван фаз (эвтектик L → α + β, перитектик L + δ → γ, эвтектоид γ → α + Fe₃C) үед F = 0 → хөргөлтийн муруйд <b>тавцан</b>; хоёр фазын мужид F = 1 → нуугдмал дулаанаар налуу өөрчлөгдөж <b>хугарал</b> үүснэ.</p>" +
      "<p><b>Загвар:</b> энтальпийн арга H(T) = c_p·T + L_m·f_L(T) + L_s·f_γ(T), хөргөлт dH/dt = −k(T − T₀); термопарын инерц τ ≈ 4 с. Цэвэр бодис ба эвтектик найрлага ганц тавцантай.</p>",
    safety: "Оч тавцанд өндөр хүчдэл (≥ 10 кВ импульс) — хамгаалалтын таглааг хаалгүй шатаахгүй. Өнгөлөх үед нүдний шил, оч ойх чиглэлд хүн байхгүй; Ar баллоныг бэхэлж, өрөөг агааржуул (амьсгал боогдуулах аюул). " +
      "Хайлмалтай ажиллахдаа нүүрний хамгаалалт, халуунд тэсвэртэй бээлий, хормогч; тигель, хавчаар хуурай байна (ус → уурын тэсрэлт). Pb агуулсан хайлш — хоолой татах шүүгээ, гараа угаах.",
    steps: ["Ar-ыг асааж, программыг сонгоод «Стандартчилал»", "Дээжийг «Өнгөлөх», дор хаяж 2 удаа «Шатаах» (давталт шалгах)", "Маркийг сонгоод «Шийдвэр» — дээж №1 ба №2", "«Ажил» = Дулааны шинжилгээ: систем, найрлагыг сонгоод «Хайлуулж хөргөх»", "Курсорыг хугарал/тавцан дээр тавьж «Тэмдэглэх»", "T ба таамаг W-г тавьж «Хөшүүргийн дүрэм шалгах»"],
    params: [
      { k: "task", n: "Ажил", opts: [["oes", "Спектр шинжилгээ (OES)"], ["therm", "Дулааны шинжилгээ, фазын диаграмм"]], v: "oes" },
      { k: "smp", n: "Дээж (OES)", opts: [["u1", SMN.u1], ["u2", SMN.u2]], v: "u1" },
      { k: "prog", n: "Аналитик программ", opts: [["low", "Fe бага хайлшит (ASTM E415)"], ["ss", "Fe-Cr-Ni зэвэрдэггүй (ASTM E1086)"]], v: "low" },
      { k: "ar", n: "Аргоны цэвэрлэгээ", bool: true, v: true },
      { k: "el", n: "Элемент (спектр, калибровк)", opts: EL.map((e) => [e.k, `${e.k} ${e.l} нм`]), v: "C" },
      { k: "grade", n: "Маркийн таамаг", opts: GK.map((k) => [k, GR[k].n]), v: "c45" },
      { k: "sys", n: "Хайлшийн систем", opts: [["pbsn", "Pb–Sn (эвтектик)"], ["cuni", "Cu–Ni (изоморф)"], ["fec", "Fe–Fe₃C (ган, ширэм)"]], v: "pbsn" },
      { k: "x", n: "Найрлага C₀", min: 0, max: 100, step: 0.5, v: 40, fmt: (v) => (P.sys === "fec" ? `${(+v / 20).toFixed(3)} % C` : `${(+v).toFixed(1)} % ${P.sys === "cuni" ? "Ni" : "Sn"}`) },
      { k: "Tl", n: "Хөшүүргийн T", u: "°C", min: 0, max: 1600, step: 1, v: 220 },
      { k: "fg", n: "Таамаг W (эхний фаз)", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "tc", n: "Муруйн курсор", u: "%", min: 0, max: 100, step: 0.1, v: 50, fmt: (v) => `${(+v).toFixed(1)} %` },
    ],
    actions: [{ k: "grind", n: "Өнгөлөх", icon: "shuffle" }, { k: "std", n: "Стандартчилал", icon: "check" }, { k: "burn", n: "Шатаах (оч)", pri: true, icon: "zap" }, { k: "dec", n: "Шийдвэр (марк)", icon: "tag" },
      { k: "melt", n: "Хайлуулж хөргөх", icon: "fire" }, { k: "mark", n: "Тэмдэглэх", icon: "rec" }, { k: "lever", n: "Хөшүүргийн дүрэм шалгах", icon: "info" }],
    chart: { x: "R = I/I_Fe", y: "c, %", type: "scatter", series: [{ n: "CRM — үйлдвэрийн калибровк", c: "#2563eb" }, { n: "Дээжийн шаталт", c: "#dc2626" }], fit: true },
    cols: ["Дээж / ажил", "№", "C", "Si", "Mn", "P", "S", "Cr", "Ni", "Mo"],
    view: { pos: [-0.3, 5.6, 12.6], target: [-0.2, 1.8, -0.9] },
    reset() { seed = newSeed(); R = rng(seed); S = fresh(); fx.clear(); setChart(); X.result(null); dirty = true; },
    onParam(k) {
      if (k === "task" || k === "el" || k === "prog" || k === "smp" || k === "grade") setChart();
      if (k === "sys") { const df = { pbsn: [40, 220], cuni: [35, 1250], fec: [8, 760] }[P.sys] || [40, 220]; X.setParam("x", df[0]); X.setParam("Tl", df[1]); }
      if ((k === "sys" || k === "x") && S.th.ph !== "cool" && S.th.ph !== "heat") { S.th = freshTh(); setChart(); }
      dirty = true;
    },
    onAction(k) { ({ grind: grindAct, std: stdAct, burn: burnAct, dec: decAct, melt: meltAct, mark: markAct, lever: leverAct }[k] || (() => {}))(); dirty = true; },
    tick(dt) {
      dt = Math.min(fin(dt, 0), 0.05); tAcc += dt;
      // OES дараалал
      if (S.ph === "grind") { S.gt += dt; for (let i = 0; i < 6; i++) fx.emit(-2.0 + 0.05 * RV.g(), 0.95, 1.35, (RV() - 0.5) * 1.2, -0.5 - RV() * 1.2, 1.2 + RV() * 1.4, 0.35 + RV() * 0.3, 0.05, 1);
        smp.position.set(-2.0, 0.85, 1.45); if (S.gt > 1.6) { S.ph = "idle"; smp.position.set(SX, SY, SZ); X.note("Өнгөлгөө дууслаа — дээжийг оч тавцан дээр тавив"); } dirty = true; }
      else if (S.ph === "flush" || S.ph === "pre" || S.ph === "int") {
        S.tp += dt; const lim = S.ph === "flush" ? 1.2 : S.ph === "pre" ? 2.0 : 2.5;
        if (S.ph !== "flush") { const ok = S.cur && S.cur.ok, n = ok ? 8 : 3; for (let i = 0; i < n; i++) { const a = RV() * TAU, v = 0.6 + RV() * 1.2; fx.emit(SX + Math.cos(a) * 0.3, SY + 0.01, SZ + Math.sin(a) * 0.3, Math.cos(a) * v, 0.15 + RV() * 0.4, Math.sin(a) * v, 0.12 + RV() * 0.15, ok ? 0.05 : 0.09, 0); }
          lit.intensity = 1.6 + 0.8 * Math.sin(tAcc * 91) * Math.sin(tAcc * 37); ringM.opacity = 0.55 + 0.25 * Math.sin(tAcc * 53); }
        if (S.tp >= lim) { S.tp = 0; S.ph = S.ph === "flush" ? "pre" : S.ph === "pre" ? "int" : "idle"; if (S.ph === "idle") { lit.intensity = 0; ringM.opacity = 0; finishBurn(); } }
        dirty = true;
      }
      fx.step(dt, 1.2, 0.6);
      // дулааны шинжилгээ
      const th = S.th;
      if (th.ph === "heat") { th.T = Math.min(th.Tst, th.T + Math.max(40, (th.Tst - 25) / 3) * dt); th.Tm = th.T; if (th.T >= th.Tst - 1e-6) { th.ph = "cool"; th.H = HofT(th.T); th.t = 0; th.tl = 0; X.note("Зуухыг унтраав — чөлөөт хөргөлт, 2 с тутам бичнэ"); } dirty = true; }
      else if (th.ph === "cool" && HT) {
        const n = 4, h = dt * 20 / n;   // 1 сек ≈ 20 сек бодит хугацаа
        for (let i = 0; i < n; i++) { th.H -= th.k * (th.T - 25) * h; th.T = TofH(th.H); th.Tm += (th.T - th.Tm) * (1 - Math.exp(-h / 4)); th.t += h; th.tl += h;
          if (th.tl >= 2) { th.tl -= 2; const p = [+th.t.toFixed(1), +(th.Tm + 0.15 * R.g()).toFixed(2)]; th.data.push(p); if (th.data.length > 600) th.data.shift(); if (P.task === "therm") X.plot(0, p[0], p[1]); }
          if (th.Tm <= th.Tend || !Number.isFinite(th.T)) { th.ph = "done"; X.step(3); X.note(`Хөргөлт дууслаа (${nf(th.t, 0)} с) — курсороор хугарал/тавцанг тэмдэглэ`); break; } }
        dirty = true;
      }
      // хайлмалын өнгө (хар биеийн ойролцоо)
      const tv = th.ph === "idle" ? 25 : th.T, gl = clamp((tv - 550) / 900, 0, 1);
      meltM.emissive.setRGB(gl * 1.6, gl * gl * 0.9, gl * gl * gl * 0.35);
      if (gT(dt) && dirty) { dirty = false; drawA(); drawB(); setL(lbl, P.task === "oes" ? status() : ""); setL(lbl2, P.task === "therm" ? status() : ""); lbl.show(P.task === "oes"); lbl2.show(P.task === "therm");
        setS(oesS, [S.ph === "idle" ? (S.last ? (S.last.ok ? "Шаталт OK" : "ХҮЧИНГҮЙ") : "Бэлэн") : status(), `${P.prog === "ss" ? "Fe-Cr-Ni" : "Fe-Low"} · Ar ${P.ar ? "ON" : "OFF"}`]);
        setS(lgS, [th.ph === "idle" ? "--- °C" : `${nf(th.Tm, 1)} °C`, th.ph === "idle" ? "" : `t ${nf(th.t, 0)} с`]); }
    },
    read() {
      if (P.task === "therm") { const th = S.th, d = SYS[th.ph !== "idle" ? th.sys : P.sys] || SYS.pbsn, x = th.ph !== "idle" ? th.x : xv(), o = phases(th.ph !== "idle" ? th.sys : P.sys, x, +P.Tl), dp = P.sys === "fec" ? 3 : 1;
        const cur = th.data.length ? th.data[clamp(Math.round(+P.tc / 100 * (th.data.length - 1)), 0, th.data.length - 1)] : null;
        return [["Хайлш", `${d.n} ${nf(x, dp)} ${d.u}`], ["T (термопар)", th.ph === "idle" ? "—" : nf(th.Tm, 1), "°C"], ["Хугацаа", th.ph === "idle" ? "—" : nf(th.t, 0), "с"], ["Курсор", cur ? `${nf(cur[0], 0)} с · ${nf(cur[1], 1)} °C` : "—"],
          [`Фаз @ ${nf(+P.Tl, 0)} °C`, o.np === 2 ? `${o.n1} (${nf(o.c1, dp)}) + ${o.n2} (${nf(o.c2, dp)})` : o.n1], ["Олсон онцлог цэг", th.arr.length ? `${th.found.length}/${th.arr.length}` : "—"]]; }
      const sk = P.smp === "u2" ? "u2" : "u1", mo = meanOf(sk), e = ei(), b = S.last;
      return [["Дээж", SMN[sk]], ["Өнгөлсөн толбо", String(S.spots[sk])], ["Хүчинтэй шаталт", String(S.burns[sk].length)], ["Стандартчилал", S.std[P.prog === "ss" ? "ss" : "low"] ? "хийсэн" : "хийгээгүй"],
        [`${EL[e].k} сүүлийн`, b && b.ok ? fmtC(b.c[e], EL[e].k) : "—", "%"], [`${EL[e].k} дундаж`, mo ? fmtC(mo.m[e], EL[e].k) : "—", "%"], ["R (сүүлийн)", b ? nf(b.R[e], 4) : "—"]];
    },
    busy: () => S.ph !== "idle" || S.th.ph === "heat" || S.th.ph === "cool",
    snap: () => ({ s: Object.assign({}, S, { cur: null, ph: "idle", sm: undefined, dr: undefined, th: Object.assign({}, S.th, { data: S.th.data.slice(-400) }) }), seed }),
    load(o) {
      if (!o || !o.s) return; seed = (o.seed >>> 0) || 1; R = rng(seed + 7); const f = fresh(), sc0 = Object.assign({}, f.sc); S = Object.assign(f, o.s); S.ph = "idle"; S.cur = null; S.sc = numK(Object.assign(f.sc, o.s.sc && typeof o.s.sc === "object" ? o.s.sc : {}), sc0);
      lit.intensity = 0; ringM.opacity = 0; fx.clear();   // шаталтын дундаас ачаалбал оч, гэрэл, цагираг үлдэхгүй
      S.th = Object.assign(freshTh(), o.s.th || {}); const th = S.th; th.data = Array.isArray(th.data) ? th.data.filter(Array.isArray) : []; th.marks = Array.isArray(th.marks) ? th.marks : []; th.found = Array.isArray(th.found) ? th.found : []; th.arr = Array.isArray(th.arr) ? th.arr : [];
      if (SYS[th.sys] && th.ph !== "idle") { th.x = clamp(fin(+th.x, 0), 0, 100); buildH(th.sys, th.x); th.T = fin(+th.T, 25); th.Tm = fin(+th.Tm, th.T); th.H = HofT(th.T); if (th.ph === "heat") th.ph = "done"; }
      smp.position.set(SX, SY, SZ); setChart(); dirty = true;
    },
    dispose() { fx.clear(); },
  };
  shadow(cab); shadow(fur); return I;
};
/* ======================= fail — фрактографи (макро + SEM), CT дээжинд ядаргааны ан цавын өсөлт (ASTM E647), үлдэх наслалт ======================= */
M.fail = (X) => {
  const P = X.p;
  const CASES = {
    shaft: { n: "Хурдны хайрцгийн гол Ø60, 42CrMo4 — эргэлтийн нугалалтад 2 жил ажилласан", sh: 0, t: "fat", id: 0 },
    bolt: { n: "M16 боолт 10.9, цайрдсан — угсарснаас 2 хоногийн дараа тасарсан", sh: 0, t: "ig", id: 1 },
    plate: { n: "Гагнасан хавтан S355, 20 мм — −30 °C-т цохилтоор хугарсан", sh: 1, t: "cleav", id: 2 },
    pin: { n: "Холбох тээглүүр Ø30, C45 нормчилсон — нэг удаагийн хэт ачаалал", sh: 0, t: "duct", id: 3 },
  };
  const FT = { fat: "Ядаргаа", duct: "Уян хэт ачаалал", cleav: "Хэврэг (зүсэлтийн) хугарал", ig: "Ширхэг хоорондын — устөрөгчийн хэврэгшил" };
  const CAND = [[[0, 0], [0.8, 0.46], [-0.46, 0.8], [-0.8, -0.46], [0.46, -0.8]], [[-0.92, 0], [0.92, 0], [0, 0.27], [0, -0.27], [0, 0]]];
  const WHY = {
    fat: "хавтгай гөлгөр ядаргааны бүс дэх эрэг тэмдэг (beach marks) эх үүсвэрийг тойрсон нумууд, эх үүсвэрийн дэргэд ratchet тэмдэг; SEM-д зурвас (striation) — нэг цикл ≈ нэг зурвас; эсрэг талд барзгар эцсийн хугарлын бүс",
    ig: "эх үүсвэрийн орчим «чихрийн чулуу» маягийн ширхэгийн гадаргуу, ширхгийн хилийн хоёрдогч ан цав; цайрдсан өндөр бат бэхийн боолт + саатсан хугарал → устөрөгчийн хэврэгшил (ISO 4042, ISO 15330)",
    cleav: "шеврон («V») тэмдгүүдийн орой эх үүсвэр рүү заана; гялалзсан талстлаг гадаргуу, SEM-д голын хээ (river pattern) бүхий зүсэлтийн тал; хөхүүл хэмжээ бага, бага температурт",
    duct: "аяга–конус: төвд утаслаг бүс (эх үүсвэр), гадна 45°-ийн зүсэлтийн уруул; SEM-д тэнцүү тэнхлэгт хонхорхой (microvoid coalescence), уруулд сунасан хонхорхой",
  };
  // CT материал (Barsom–Rolfe ба уран зохиол, da/dN [м/цикл], ΔK [МПа√м], R = 0.1) — сургалтын утга
  const CTM = {
    s4340: { n: "AISI 4340 хатууруулж-тэмперлэсэн", C: 1.35e-10, m: 2.25, th: 3.5, KIC: 55, sy: 1450, g: 0.42, KS: 15, col: "#8b95a1" },
    s355: { n: "S355J2 феррит-перлит", C: 6.9e-12, m: 3.0, th: 7.0, KIC: 150, sy: 355, g: 0.5, KS: 80, col: "#9aa3ad" },
    al7075: { n: "Al 7075-T651 (L-T)", C: 2.7e-11, m: 3.7, th: 2.5, KIC: 29, sy: 505, g: 0.64, KS: 7, col: "#cfd4da" },
    ti64: { n: "Ti-6Al-4V (зөөлрүүлсэн)", C: 6.3e-12, m: 3.2, th: 4.5, KIC: 75, sy: 880, g: 0.6, KS: 35, col: "#a8a29e" },
  };
  const W = 50, B = 12.5, AN = 10, AP = 12.5, s = 0.025, Y1 = 1.12;
  const fA = (al) => (2 + al) / Math.pow(1 - al, 1.5) * (0.886 + 4.64 * al - 13.32 * al * al + 14.72 * al ** 3 - 5.6 * al ** 4);   // ASTM E647 CT
  const Kof = (pk, a) => pk * 1e3 / (B * 1e-3 * Math.sqrt(W * 1e-3)) * fA(clamp(a / W, 0.2, 0.95)) / 1e6;
  const cm = () => CTM[P.mat] || CTM.s4340, Rr = () => clamp(+P.R || 0.1, 0, 0.8);

  /* ---- шейдер: хугарлын гадаргуу (өндрийн зураг, оройн шилжилт + хэсэгчилсэн нормаль) ---- */
  const HF = "float Hf(vec2 p){float r=length(p);float d=distance(p,uOrg);" +
    "if(uCase<0.5){float fz=smoothstep(1.25,1.4,d);float b=0.03*sin(d*30.0+5.0*fbm(vec2(d*2.5,0.37))+1.5*vn(p*3.0))*(1.0-fz);float sm=0.05*fbm(p*5.0);" +
    "float ro=0.22*fbm(p*16.0+3.1)+0.12*smoothstep(0.88,1.0,r);vec2 o=p-uOrg;float ra=(1.0-smoothstep(0.0,0.32,d))*0.05*step(0.5,fract(atan(o.y,o.x+1e-5)*4.0));return mix(sm+b+ra,ro,fz);}" +
    "if(uCase<1.5){vec3 v=vor(p*7.0);float ig=0.16*v.z-0.06*smoothstep(0.08,0.0,v.y-v.x);float du=0.2*fbm(p*18.0)+0.1*smoothstep(0.85,1.0,r);return mix(ig,du,smoothstep(0.9,1.1,d));}" +
    "if(uCase<2.5){float s=uOrg.x>0.0?-p.x:p.x;vec3 v=vor(p*12.0);return 0.05*sin(26.0*(s-1.8*abs(p.y)))+0.06*v.z+0.05*smoothstep(0.24,0.32,abs(p.y));}" +
    "float a=atan(p.y,p.x+1e-5);return 0.18*fbm(p*14.0)+0.05*sin(a*70.0+3.0*vn(p*4.0))*smoothstep(0.35,0.5,r)*(1.0-smoothstep(0.78,0.85,r))+0.55*smoothstep(0.84,1.0,r);}";
  const FV = "uniform float uCase,uAmp;uniform vec2 uOrg;varying vec2 vP;" + NZ + HF + "void main(){vP=uv*2.0-1.0;vec3 q=position;q.z+=Hf(vP)*uAmp;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.0);}";
  const FF = "uniform float uCase,uAmp,uRect;uniform vec2 uOrg;uniform vec3 uA,uB;varying vec2 vP;" + NZ + HF +
    "void main(){vec2 p=vP;float r=length(p);if(uRect>0.5){if(abs(p.y)>0.32)discard;}else if(r>1.0)discard;" +
    "float e=0.006;float hx=(Hf(p+vec2(e,0.0))-Hf(p-vec2(e,0.0)))/(2.0*e),hy=(Hf(p+vec2(0.0,e))-Hf(p-vec2(0.0,e)))/(2.0*e);" +
    "vec3 n=normalize(vec3(-hx*uAmp*0.83,-hy*uAmp*0.83,1.0));vec3 L=normalize(vec3(-0.45,0.55,0.7));float dif=max(dot(n,L),0.0);" +
    "float sp=pow(max(dot(reflect(-L,n),vec3(0.0,0.0,1.0)),0.0),22.0);vec3 c=uA;float d=distance(p,uOrg);" +
    "if(uCase<0.5){float fz=smoothstep(1.25,1.4,d);c=mix(mix(uB,uA,0.72+0.28*sin(d*30.0+5.0*fbm(vec2(d*2.5,0.37))+1.5*vn(p*3.0))),uA*1.08,fz);sp*=mix(0.6,0.15,fz);}" +
    "else if(uCase<1.5){vec3 v=vor(p*7.0);float ig=1.0-smoothstep(0.9,1.1,d);c=mix(uA,uA*(0.75+0.5*v.z),ig);sp*=mix(0.2,1.2*v.z,ig);}" +
    "else if(uCase<2.5){vec3 v=vor(p*12.0);vec3 nn=normalize(n+vec3(v.z-0.5,hh(vec2(v.z,v.z*1.7))-0.5,0.0)*0.6);c=uA*(0.85+0.3*v.z);sp=pow(max(dot(reflect(-L,nn),vec3(0.0,0.0,1.0)),0.0),40.0)*1.6;}" +
    "else{c=mix(uA*0.95,uA*1.1,smoothstep(0.84,0.95,r));sp*=0.2;}" +
    "vec3 col=c*(0.32+0.75*dif)+vec3(sp)*0.5;gl_FragColor=vec4(pow(clamp(col,0.0,1.0),vec3(0.4545)),1.0);}";
  // SEM: зурвас, хонхорхой, голын хээ, ширхэг хоорондын тал
  const SF = "uniform float uKind,uScale,uStr,uSeed;varying vec2 vU;" + NZ +
    "void main(){vec2 p=(vU-0.5)*vec2(1.333,1.0)*uScale+vec2(uSeed,uSeed*0.7);float b;" +
    "if(uKind<0.5){float w=p.y*uStr+0.9*sin(p.x*3.0)+1.4*fbm(p*2.0);float st=0.5+0.5*sin(w*6.2832);b=0.3+0.36*smoothstep(0.5,0.95,st)+0.14*fbm(p*9.0);b*=1.0-0.55*smoothstep(0.97,1.0,vn(vec2(p.x*1.5,p.y*30.0)));}" +
    "else if(uKind<1.5||uKind>3.5){vec2 q=uKind>3.5?vec2(p.x*0.45,p.y*1.3):p;vec3 v=vor(q*14.0);float rim=smoothstep(0.12,0.0,v.y-v.x);b=0.16+0.3*smoothstep(0.0,0.45,v.x)+0.55*rim+0.08*vn(q*60.0);b+=0.4*smoothstep(0.08,0.02,v.x)*step(0.75,v.z);}" +
    "else if(uKind<2.5){vec3 v=vor(p*1.5);float an=v.z*6.2832;vec2 dr=vec2(cos(an),sin(an));float rr=sin(dot(p,dr)*25.0+2.5*fbm(p*4.0+v.z*10.0));b=0.32+0.3*v.z+0.35*smoothstep(0.9,1.0,rr)-0.28*smoothstep(0.04,0.0,v.y-v.x);}" +
    "else{vec3 v=vor(p*2.0);float ed=smoothstep(0.05,0.0,v.y-v.x);b=0.28+0.45*v.z+0.08*vn(p*25.0)+0.1*smoothstep(0.35,0.0,v.x)-0.45*ed;b-=0.3*smoothstep(0.02,0.0,v.y-v.x)*step(0.6,hh(vec2(v.z*7.0,v.z)));}" +
    "b=clamp(b+(hh(vU*600.0+uSeed)-0.5)*0.07,0.0,1.0);float vg=1.0-0.35*dot(vU-0.5,vU-0.5);gl_FragColor=vec4(vec3(b*vg),1.0);}";
  const SV = "varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";

  /* ---- 3D: фрактографийн станц ---- */
  const FXc = -5.3, FYc = 2.0, FZc = -0.3, RD = 1.2;
  const fst = X.rbox(1.4, 0.12, 1.0, 0.04, "#1f2937", { r: 0.5 }); X.add(fst, FXc, 0, FZc); const fro = X.cyl(0.05, 0.05, 0.95, "#64748b", { m: 0.7 }); X.add(fro, FXc, 0.12, FZc);
  const fG = new T.Group(); X.add(fG, FXc, FYc, FZc); fG.rotation.x = -0.32;
  const seg = LOW() ? 110 : 160, frU = { uCase: { value: 0 }, uAmp: { value: 0.13 }, uRect: { value: 0 }, uOrg: { value: new T.Vector2(0.8, 0.46) }, uA: { value: X.col("#a3a9b1") }, uB: { value: X.col("#6e5a48") } };
  const frM = new T.ShaderMaterial({ uniforms: frU, vertexShader: FV, fragmentShader: FF, side: T.DoubleSide });
  const fr = new T.Mesh(new T.PlaneGeometry(2 * RD, 2 * RD, seg, seg), frM); fG.add(fr);
  X.tag(fr, "Хугарлын гадаргуу (макро, ×1–×2 стерео) — эрэг тэмдэг, шеврон, уруулыг ажигла; дугаартай тэмдэг дээр дарж эх үүсвэрийг сонго");
  const mkA = X.mat("#22d3ee", { r: 0.4, op: 0.55 }), mkB = X.mat("#f97316", { r: 0.4, op: 0.85 }), mk = [], mkL = [];
  for (let i = 0; i < 5; i++) { const m = new T.Mesh(new T.SphereGeometry(0.2, 16, 12), mkA); fG.add(m); mk.push(m);
    X.tag(m, `Эх үүсвэрийн хувилбар ${i + 1} — SEM энд харна`, () => { X.setParam("org", i + 1); I.onParam("org"); }); mkL.push(X.label(String(i + 1), m)); }
  const semR = new T.Mesh(new T.RingGeometry(0.22, 0.27, 32), new T.MeshBasicMaterial({ color: X.col("#facc15"), side: T.DoubleSide, toneMapped: false })); fG.add(semR);
  // эвдэрсэн эд ангиуд (тавцан дээр)
  const parts = [0, 1, 2, 3].map(() => { const g = new T.Group(); X.add(g, FXc, 0, 1.75); return g; });
  const stM = X.mat("#9ca3af", { m: 0.85, r: 0.35 }), znM = X.mat("#cbd5e1", { m: 0.9, r: 0.25 });
  [[-0.75, 1.3], [0.75, 1.0]].forEach(([x, L], k) => { const c = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, L, 24), stM); c.rotation.z = Math.PI / 2; c.position.set(x + (k ? 0.1 : -0.1), 0.3, 0); parts[0].add(c); });
  const kw = X.box(0.6, 0.06, 0.16, "#334155"); kw.position.set(-0.45, 0.56, 0); parts[0].add(kw);
  const hd = new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 0.25, 6), znM); hd.rotation.z = Math.PI / 2; hd.position.set(-1.0, 0.36, 0); parts[1].add(hd);
  [[-0.5, 0.75], [0.75, 0.6]].forEach(([x, L]) => { const c = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, L, 20), znM); c.rotation.z = Math.PI / 2; c.position.set(x, 0.36, 0); parts[1].add(c); });
  for (let i = 0; i < 8; i++) { const t = new T.Mesh(new T.TorusGeometry(0.2, 0.025, 6, 20), znM); t.rotation.y = Math.PI / 2; t.position.set(-0.1 + (i < 4 ? -i * 0.09 : 0.25 + (i - 4) * 0.09), 0.36, 0); parts[1].add(t); }
  [[-0.7], [0.7]].forEach(([x]) => { const b = new T.Mesh(new T.BoxGeometry(1.2, 0.2, 0.9), stM); b.position.set(x, 0.1, 0); b.rotation.y = x > 0 ? 0.08 : -0.05; parts[2].add(b); });
  const wb = X.box(0.12, 0.06, 0.9, "#57534e"); wb.position.set(-0.05, 0.2, 0); parts[2].add(wb);
  [[-0.55, 1], [0.55, -1]].forEach(([x, sg]) => { const l = X.lathe([[0.001, 0], [0.3, 0], [0.3, 0.75], [0.22, 0.86], [0.17, 0.9], [0.001, 0.9 - (sg > 0 ? 0.05 : -0.05)]], "#9ca3af", { m: 0.85, r: 0.35 }); l.rotation.z = sg * Math.PI / 2; l.position.set(x - sg * 0.35, 0.3, 0); parts[3].add(l); });
  parts.forEach((g, i) => X.tag(g, ["Эвдэрсэн гол: шпоны ховил, мөрний шилжилт", "Эвдэрсэн боолт: эрэгний 1-р ороомгоор тасарсан", "Хавтан: гагнаасын бөөрний дэргэд", "Тээглүүр: хүзүүвчтэй тасарсан"][i]));
  // SEM
  const semC = X.rbox(1.1, 1.0, 1.0, 0.06, "#cbd5e1", { r: 0.5 }); X.add(semC, -3.6, 0, -2.2); const semCol = X.cyl(0.3, 0.38, 1.6, "#e2e8f0", { m: 0.4, r: 0.4 }); X.add(semCol, -3.6, 1.0, -2.2);
  X.tag(semC, "Сканнердах электрон микроскоп (SE горим, 15 кВ) — хугарлын бичил тогтоц");
  const smon = X.rbox(2.6, 2.25, 0.12, 0.05, "#111827", { r: 0.4 }); X.add(smon, -1.7, 0.8, -2.75); const sleg = X.cyl(0.06, 0.06, 0.8, "#475569"); X.add(sleg, -1.7, 0, -2.8);
  const semU = { uKind: { value: 0 }, uScale: { value: 1 }, uStr: { value: 40 }, uSeed: { value: 3.1 } };
  const sem = new T.Mesh(new T.PlaneGeometry(2.4, 1.8), new T.ShaderMaterial({ uniforms: semU, vertexShader: SV, fragmentShader: SF })); X.add(sem, -1.7, 1.95, -2.68);
  const cap = X.screen(2.4, 0.26, { px: 900, bg: "#111827", fg: "#e5e7eb" }); X.add(cap.mesh, -1.7, 0.94, -2.68); X.tag(sem, "SEM зураг (SE): сонгосон цэгийн бичил тогтоц, томруулалт");
  /* ---- 3D: серво-гидравлик ядаргааны машин ба CT дээж ---- */
  const MX = 4.6, MZ = -0.4, CY = 2.75;
  X.add(X.rbox(3.6, 0.8, 1.4, 0.08, "#334155", { r: 0.5 }), MX, 0, MZ); [-1.6, 1.6].forEach((dx) => X.add(X.cyl(0.1, 0.1, 5.2, "#94a3b8", { m: 0.85, r: 0.25 }), MX + dx, 0.8, MZ));
  const xhd = X.rbox(3.6, 0.5, 0.8, 0.06, "#475569", { r: 0.5 }); X.add(xhd, MX, 5.0, MZ); X.tag(xhd, "Серво-гидравлик ядаргааны машин ±100 кН, 20 Гц синус, ачааны удирдлага (ISO 4965)");
  const lc = X.cyl(0.2, 0.2, 0.35, "#1e3a8a", { m: 0.5 }); X.add(lc, MX, 4.65, MZ);
  const upG = new T.Group(); X.add(upG, MX, 0, MZ); const loG = new T.Group(); X.add(loG, MX, 0, MZ);
  const rodU = X.cyl(0.08, 0.08, 1.0, "#cbd5e1", { m: 0.9, r: 0.2 }); rodU.position.y = CY + 0.7; upG.add(rodU);
  const rodL = X.cyl(0.08, 0.08, 1.4, "#cbd5e1", { m: 0.9, r: 0.2 }); rodL.position.y = 0.8; loG.add(rodL);
  [[upG, 1], [loG, -1]].forEach(([g, sg]) => { [-1, 1].forEach((zs) => { const pl = X.box(0.5, 0.62, 0.05, "#52525b", { m: 0.6 }); pl.position.set(0, CY + sg * 13.75 * s - 0.31 + sg * 0.12, zs * (B / 2 * s + 0.03)); g.add(pl); });
    const pin = new T.Mesh(new T.CylinderGeometry(6.0 * s, 6.0 * s, 0.6, 16), X.mat("#e5e7eb", { m: 0.9, r: 0.2 })); pin.rotation.x = Math.PI / 2; pin.position.set(0, CY + sg * 13.75 * s, 0); g.add(pin);
    const blk = X.box(0.5, 0.18, 0.5, "#52525b", { m: 0.6 }); blk.position.set(0, CY + sg * (13.75 * s + 0.3) - (sg > 0 ? 0 : 0.18), 0); g.add(blk); });
  function ctHalf(sg) {
    const sh = new T.Shape(), y = (v) => v * sg; sh.moveTo(-12.5, y(1)); sh.lineTo(8, y(1)); sh.lineTo(AN, 0); sh.lineTo(W, 0); sh.lineTo(W, y(30)); sh.lineTo(-12.5, y(30)); sh.lineTo(-12.5, y(1));
    const h = new T.Path(); h.absarc(0, y(13.75), 6.25, 0, TAU, true); sh.holes.push(h);
    const g = new T.ExtrudeGeometry(sh, { depth: B, bevelEnabled: false, curveSegments: 20 }); g.translate(0, 0, -B / 2); g.scale(s, s, s); return g;
  }
  const ctM = own(X, "#8b95a1", { m: 0.85, r: 0.35 }), ctU = new T.Mesh(ctHalf(1), ctM), ctL = new T.Mesh(ctHalf(-1), ctM); ctU.position.y = CY; ctL.position.y = CY; upG.add(ctU); loG.add(ctL);
  X.tag(ctL, `CT дээж W = ${W} мм, B = ${B} мм (ASTM E647 / E399), ховил a_n = ${AN} мм, дүрслэл 2.5:1`);
  const crGeo = new T.BoxGeometry(1, 0.012, 0.006); crGeo.translate(0.5, 0, 0); const crM = X.mat("#0b0f14", { r: 0.9 });
  const crF = new T.Mesh(crGeo, crM), crB = new T.Mesh(crGeo, crM); crF.position.set(AN * s, CY, B / 2 * s + 0.002); crB.position.set(AN * s, CY, -B / 2 * s - 0.002); loG.add(crF, crB);
  const fp = new Float32Array(13 * 3), fGeo = new T.BufferGeometry(), fAt = new T.BufferAttribute(fp, 3); fAt.setUsage(T.DynamicDrawUsage); fGeo.setAttribute("position", fAt);
  const front = new T.Line(fGeo, new T.LineBasicMaterial({ color: X.col("#ef4444") })); front.frustumCulled = false; front.renderOrder = 5; loG.add(front);
  const pzM = basic(X, "#f97316", { op: 0.55 }), pz = new T.Mesh(new T.CircleGeometry(1, 24), pzM); pz.position.set(0, CY, B / 2 * s + 0.004); loG.add(pz); X.tag(pz, "Хуванцар бүс r_p = (1/2π)(K_max/σ_y)² — ×10 томруулж харуулав");
  const cod = X.box(0.18, 0.1, 0.2, "#0ea5e9", { r: 0.4 }); cod.position.set(-12.5 * s - 0.15, CY - 0.05, B / 2 * s); loG.add(cod); X.tag(cod, "Ховлын амсарт COD мэдрэгч — уян нийцлийн аргаар a-г тооцно (ASTM E647 A2)");
  const tmG = new T.Group(); X.add(tmG, MX, 0, 1.4); tmG.add(X.box(0.5, 0.08, 0.5, "#374151")); const tmR = X.cyl(0.04, 0.04, CY - 0.1, "#64748b", { m: 0.7 }); tmG.add(tmR);
  const tmT = new T.Mesh(new T.CylinderGeometry(0.09, 0.11, 0.9, 16), X.mat("#1f2937", { r: 0.5 })); tmT.rotation.x = Math.PI / 2; tmT.position.set(0, CY, -0.5); tmG.add(tmT); X.tag(tmT, "Зөөгддөг микроскоп ×20, 0.01 мм — гадаргуу дээрх ан цавын үзүүрийг дагана");
  const ctS = X.screen(0.9, 0.42, { px: 300, bg: "#0b1220", fg: "#86efac" }); X.add(ctS.mesh, MX - 1.0, 0.4, MZ + 0.71);
  const mon = board(X, 3.6, 2.25, { px: 1024, y: 0.9 }); X.add(mon.g, 1.35, 0, -2.7); X.tag(mon.g, "Сорилын программ: a–N ба da/dN–ΔK (лог–лог)");
  const lbl = X.label("", [MX, 5.75, MZ], { cls: "big" });

  /* ---- төлөв ---- */
  let S = null, seed = 1, R = rng(1), dirty = true, tAcc = 0;
  const gT = gate(10);
  const freshCT = () => ({ ph: "idle", pm: 7, R: 0.1, a: AP, N: 0, rec: [], pts: [], fit: null, la: AP, mult: 1, ma: AP, Kq: 0, end: "", life: null });
  function fresh() { const r = rng((seed + 13) >>> 0), org = [1 + Math.floor(r() * 4), 1 + Math.floor(r() * 4), Math.floor(r() * 2), 0];
    return { org, done: [null, null, null, null], sc: { fr: [0, 0, 0, 0], m: 0, C: 0, K: 0, life: 0 }, bt: { kC: Math.exp(0.12 * r.g()), dm: 0.06 * r.g() }, ct: freshCT() }; }
  const cs = () => CASES[P.case] || CASES.shaft;
  const orgP = (c) => CAND[c.sh][S.org[c.id]];
  // багцын бодит Пэрис: C·kC, m + dm (seed-ээс)
  const mTrue = () => { const m = cm(); return { C: m.C * S.bt.kC, m: m.m + S.bt.dm }; };
  const dKth = (R_) => cm().th * Math.pow((1 - R_) / 0.9, 0.7);
  function dadn(dK, Kmax, R_) {   // м/цикл
    const m = cm(), t = mTrue(), th = dKth(R_); if (dK <= th) return 0; const de = dK * Math.pow((1 - R_) / 0.9, m.g - 1);
    return t.C * Math.pow(de, t.m) * (1 - Math.pow(th / dK, 6)) / Math.max(0.05, 1 - Math.pow(Kmax / m.KIC, 6));
  }
  /* ---- фрактографи ---- */
  function semKind() {   // сонгосон цэг дэх бичил тогтоц
    const c = cs(), p = CAND[c.sh][clamp((+P.org || 1) - 1, 0, 4)], o = orgP(c), d = Math.hypot(p[0] - o[0], p[1] - o[1]), r = Math.hypot(p[0], p[1]);
    if (c.id === 0) return d < 1.3 ? { k: 0, s: 0.25 + 0.75 * Math.pow(d / 1.3, 1.5), n: "ядаргааны зурвас (striations)" } : { k: 1, n: "хонхорхой — эцсийн хэт ачааллын бүс" };
    if (c.id === 1) return d < 1.0 ? { k: 3, n: "ширхэг хоорондын тал, хилийн хоёрдогч ан цав" } : { k: 1, n: "хонхорхой — эцсийн уян хугарал" };
    if (c.id === 2) return { k: 2, n: "зүсэлтийн тал, голын хээ (river pattern)" };
    return r < 0.84 ? { k: 1, n: "тэнцүү тэнхлэгт хонхорхой (MVC)" } : { k: 4, n: "сунасан (параболын) хонхорхой — зүсэлтийн уруул" };
  }
  const MAG = { 500: 4.0, 2000: 1.0, 5000: 0.4 };
  function setView() {
    const c = cs(), o = orgP(c); frU.uCase.value = c.id; frU.uRect.value = c.sh; frU.uOrg.value.set(o[0], o[1]);
    for (let i = 0; i < 5; i++) { const p = CAND[c.sh][i]; mk[i].position.set(p[0] * RD, p[1] * RD, 0.16); mk[i].material = i === (+P.org || 1) - 1 ? mkB : mkA; }
    const sp = CAND[c.sh][clamp((+P.org || 1) - 1, 0, 4)]; semR.position.set(sp[0] * RD, sp[1] * RD, 0.12);
    parts.forEach((g, i) => (g.visible = i === c.id));
    const k = semKind(), mg = +P.mag || 2000; semU.uKind.value = k.k; semU.uScale.value = MAG[mg] || 1; semU.uStr.value = k.s ? 28 / k.s : 40; semU.uSeed.value = 3.1 + c.id * 7.3 + (+P.org || 1) * 1.9;
    const bar = mg === 500 ? 50 : mg === 2000 ? 10 : 5, frac = (bar / 28) / (MAG[mg] || 1) / 1.333;
    cap.set((g, Wc, Hc) => { g.fillStyle = "#111827"; g.fillRect(0, 0, Wc, Hc); txt(g, `×${mg} · SE · 15 кВ · ${k.n}`, 14, Hc / 2, { f: F(24, 700), c: "#e5e7eb" });
      const bw = frac * Wc; g.fillStyle = "#f8fafc"; g.fillRect(Wc - 24 - bw, Hc / 2 + 8, bw, 8); txt(g, `${bar} мкм`, Wc - 24 - bw / 2, Hc / 2 - 12, { a: "center", f: F(22, 800), c: "#f8fafc" }); });
  }
  function conclAct() {
    if (P.task !== "frac") return X.note("«Ажил» = Фрактографи сонго", true);
    const c = cs(), ft = P.ftype, og = (+P.org || 1) - 1, okT = ft === c.t, okO = og === S.org[c.id];
    if (S.done[c.id] == null) { S.done[c.id] = { t: okT, o: okO }; S.sc.fr[c.id] = (okT ? 6 : 0) + (okO ? 4 : 0); }
    X.step(2); X.row([`Фрактографи: ${P.case}`, "—", "—", "—", "—", "—", okT ? "төрөл ✓" : "төрөл ✗", okO ? "эх үүсвэр ✓" : `эх үүсвэр ✗ (${S.org[c.id] + 1})`]);
    X.result(`<b>${c.n}</b><br>Таны дүгнэлт: ${FT[ft] || "—"}, эх үүсвэр №${og + 1} → ${okT ? "<b>төрөл зөв</b>" : `<b>төрөл буруу</b> — зөв нь: ${FT[c.t]}`}; ${okO ? "<b>эх үүсвэр зөв</b>" : `<b>эх үүсвэр буруу</b> — зөв нь №${S.org[c.id] + 1}`}.<br>` +
      `Шинж тэмдэг: ${WHY[c.t]}.${S.done[c.id].t === okT && S.done[c.id].o === okO ? "" : " (Оноо эхний дүгнэлтээр тооцогдсон.)"}` + scoreTxt());
    dirty = true;
  }
  /* ---- CT сорил ---- */
  function runAct() {
    if (P.task !== "ct") return X.note("«Ажил» = CT ядаргааны сорил сонго", true);
    const ct = S.ct; if (ct.ph === "run") { ct.ph = "pause"; X.note(`Түр зогсоов: a = ${nf(ct.a, 2)} мм, N = ${Math.round(ct.N)}`); return; }
    if (ct.ph === "done" || ct.ph === "broken") { S.ct = freshCT(); setChart(); }
    const c2 = S.ct; c2.ph = "run"; c2.pm = +P.pmax; c2.R = Rr(); if (!c2.rec.length) recAct(true); X.step(3);
    X.note(`Синус ачаалал 20 Гц, P_max = ${+P.pmax} кН, R = ${Rr()}, ΔK₀ = ${nf(Kof(+P.pmax, c2.a) * (1 - Rr()), 1)} МПа√м`);
  }
  function recAct(silent) {
    const ct = S.ct; if (P.task !== "ct" && !silent) return X.note("«Ажил» = CT ядаргааны сорил сонго", true);
    if (ct.ph === "idle" && !silent) return X.note("Сорил эхлээгүй — «Ачаалах»", true);
    if (ct.ph === "broken" && !silent) return X.note("Дээж хугарсан — «Ачаалах»-аар шинэ дээж", true);
    const am = +(ct.a + 0.02 * R.g()).toFixed(3), n = Math.round(ct.N), last = ct.rec[ct.rec.length - 1]; if (last && n - last[0] < 1) return; ct.rec.push([n, am]); ct.la = ct.a; if (ct.rec.length > 120) ct.rec.shift();
    const pm = +P.pmax, R_ = Rr(), m = cm();
    if (last) { const da = (am - last[1]) * 1e-3, dN = n - last[0], am2 = (am + last[1]) / 2, Km = Kof(pm, am2), dK = Km * (1 - R_), g = da / dN, req = 4 / Math.PI * (Km / m.sy) ** 2 * 1e3, ok = W - am2 >= req;
      if (g > 0 && Number.isFinite(g)) { const q = [+lg(dK).toFixed(4), +lg(g).toFixed(4), ok ? 1 : 0, +Km.toFixed(2), +dK.toFixed(2)]; ct.pts.push(q); if (ct.pts.length > 120) ct.pts.shift(); X.plot(ok ? 0 : 1, q[0], q[1]);
        X.row(["CT", String(n), +am.toFixed(2), +dK.toFixed(2), sci(g, 2), +Km.toFixed(1), ok ? "✓" : "✗ (W−a < 4/π·(K/σ_y)²)", m.n.split(" ")[0]]); } }
    else X.row(["CT эхлэл", String(n), +am.toFixed(2), +(Kof(pm, am) * (1 - R_)).toFixed(2), "—", +Kof(pm, am).toFixed(1), "", "a₀ = 12.5 мм (урьдчилсан ан цав)"]);
    dirty = true;
  }
  function fitAct() {
    if (P.task !== "ct") return X.note("«Ажил» = CT ядаргааны сорил сонго", true);
    const ct = S.ct, m = cm(), R_ = Rr(), th = dKth(R_), pts = ct.pts.filter((q) => q[2] && q[4] >= 1.6 * th && q[3] <= 0.6 * m.KIC);
    if (pts.length < 4) return X.note(`II үе шатны хүчинтэй цэг ${pts.length} — ≥ 4 хэрэгтэй (ΔK ≥ 1.6·ΔK_th, K_max ≤ 0.6·K_IC, E647 хүчинтэй)`, true);
    const f = X.linfit(pts.map((q) => [q[0], q[1]])); if (!f || !Number.isFinite(f.a)) return X.note("Тохируулга бүтсэнгүй", true);
    const mm = f.a, C = 10 ** f.b, t = mTrue(), de = (dk) => dk * Math.pow((1 - R_) / 0.9, m.g - 1), g20t = t.C * Math.pow(de(20), t.m), g20 = C * 20 ** mm;
    ct.fit = { C, m: mm, r2: f.r2, n: pts.length }; const okm = Math.abs(mm - t.m) <= 0.2, okC = Math.abs(g20 / g20t - 1) <= 0.25; if (okm) S.sc.m = 15; if (okC) S.sc.C = 15; X.step(4); setChart();
    X.row(["Пэрис", "—", "—", "—", `C = ${sci(C, 2)}`, `m = ${nf(mm, 2)}`, `R² ${nf(f.r2, 3)}`, `${pts.length} цэг`]);
    X.result(`<b>Пэрисийн хууль</b> da/dN = C·ΔKᵐ (R = ${R_}): <b>m = ${nf(mm, 2)}, C = ${sci(C, 2)}</b> м/цикл·(МПа√м)⁻ᵐ, R² = ${nf(f.r2, 3)}, ${pts.length} II үеийн цэг (секантын арга, ASTM E647). ` +
      `ΔK = 20-д da/dN = ${sci(g20, 2)} (багцын бодит ${sci(g20t, 2)}) ${okC ? "✓" : "✗"}; m-ийн бодит утга ${nf(t.m, 2)} ${okm ? "✓" : "✗"}. ΔK_th(R) ≈ ${nf(th, 1)} МПа√м.${ct.end ? `<br>${esc(ct.end)}` : ""}` + scoreTxt());
    dirty = true;
  }
  function lifeTrue(a0, ac, dS, R_) {   // ∫ da/(da/dN) — бодит загвар, ln a-аар Симпсон
    const n = 400, la = Math.log(a0), lb = Math.log(ac), h = (lb - la) / n; let sum = 0;
    for (let i = 0; i <= n; i++) { const a = Math.exp(la + i * h), dK = Y1 * dS * Math.sqrt(Math.PI * a), r = dadn(dK, dK / (1 - R_), R_); if (r <= 0) return Infinity; sum += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * a / r; }
    return sum * h / 3;
  }
  function lifeAct() {
    if (P.task !== "ct") return X.note("«Ажил» = CT ядаргааны сорил сонго", true);
    const ct = S.ct; if (!ct.fit) return X.note("Эхлээд Пэрисийн тохируулга хий (C, m)", true);
    const m = cm(), R_ = Rr(), dS = +P.dsig, sm = dS / (1 - R_), a0 = +P.a0c * 1e-3, ac = (1 / Math.PI) * (m.KIC / (Y1 * sm)) ** 2, K0 = Y1 * sm * Math.sqrt(Math.PI * a0), dK0 = K0 * (1 - R_);
    if (ac <= a0) return X.result(`<b>Аюултай:</b> a_c = ${nf(ac * 1e3, 2)} мм ≤ a₀ = ${+P.a0c} мм — анхны ан цав аль хэдийн критик (K_max = ${nf(K0, 1)} ≥ K_IC = ${m.KIC}).` + scoreTxt());
    const { C, m: mm } = ct.fit, kk = C * (Y1 * dS * Math.sqrt(Math.PI)) ** mm, Ns = Math.abs(mm - 2) < 1e-3 ? Math.log(ac / a0) / kk : (a0 ** (1 - mm / 2) - ac ** (1 - mm / 2)) / (kk * (mm / 2 - 1)), Nt = lifeTrue(a0, ac, dS, R_);
    const ok = Number.isFinite(Nt) ? Math.abs(Ns / Nt - 1) <= 0.3 : dK0 < dKth(R_); if (ok) S.sc.life = 20; X.step(5);
    ct.life = { Ns, Nt, ac }; const scc = K0 >= m.KS;
    X.row(["Наслалт", Number.isFinite(Nt) ? String(Math.round(Nt)) : "∞", +(ac * 1e3).toFixed(2), +dK0.toFixed(2), `N = ${sci(Ns, 2)}`, +K0.toFixed(1), scc ? "K ≥ K_ISCC" : "K < K_ISCC", `a₀ ${+P.a0c} мм`]);
    X.result(`<b>Ирмэгийн ан цавтай хавтан</b> (Y = ${Y1}), Δσ = ${dS} МПа, R = ${R_} → σ_max = ${nf(sm, 0)} МПа. ` +
      `Критик урт a_c = (1/π)(K_IC/(Y·σ_max))² = <b>${nf(ac * 1e3, 2)} мм</b>. Пэрисийг интегралчилбал N = [a₀^(1−m/2) − a_c^(1−m/2)] / [C(YΔσ√π)ᵐ(m/2 − 1)] = <b>${sci(Ns, 2)} цикл</b> ` +
      `(босго ба III үеийг тооцсон бодит загвар: ${Number.isFinite(Nt) ? sci(Nt, 2) : "∞ — ΔK₀ < ΔK_th"}) ${ok ? "✓" : "✗"}. Хяналтын интервал ≤ N/2 (сургалтын дүрэм). ` +
      `<br>K_max(a₀) = ${nf(K0, 1)} МПа√м ${scc ? "≥" : "<"} K_ISCC = ${m.KS} МПа√м (3.5 % NaCl) → ${scc ? "<b>хүчдэлийн зэврэлтийн ан цав ургах эрсдэлтэй</b> — бүрэх, катодын хамгаалалт, эсвэл a₀-г багасгах" : "хүчдэлийн зэврэлтийн босгоос доош"}.` + scoreTxt());
    dirty = true;
  }
  const scoreTxt = () => { const s0 = S.sc, fr = s0.fr.reduce((a, v) => a + v, 0), L2 = [["фрактографи (4 эд анги)", fr, 40], ["Пэрис m", s0.m, 15], ["Пэрис C", s0.C, 15], ["сорил төгссөн / K", s0.K, 10], ["наслалт", s0.life, 20]];
    return `<br>Оноо: ${L2.map((p) => `${p[0]} ${p[1]}/${p[2]}`).join(" · ")} → <b>${L2.reduce((a, p) => a + p[1], 0)}/100</b>`; };
  function setChart() {
    X.plotClear(); X.chartCfg({ x: "lg ΔK (МПа√м)", y: "lg da/dN (м/цикл)", type: "scatter", series: [{ n: "Хүчинтэй (E647)", c: "#2563eb" }, { n: "Хүчингүй", c: "#94a3b8" }], fit: true, xr: undefined, yr: undefined, lines: [] });
    const ct = S.ct; X.plotSet(0, ct.pts.filter((q) => q[2]).map((q) => [q[0], q[1]])); X.plotSet(1, ct.pts.filter((q) => !q[2]).map((q) => [q[0], q[1]]));
  }
  /* ---- дүрслэл ---- */
  function shapeCT() {
    const ct = S.ct, a = ct.a, Km = Kof(+P.pmax, a), m = cm();
    crF.scale.x = crB.scale.x = Math.max(1e-3, (a - AN) * s);
    for (let i = 0; i < 13; i++) { const z = -B / 2 + i * B / 12, th = 0.45 * (1 - (2 * z / B) ** 2); fp[i * 3] = (a + th) * s; fp[i * 3 + 1] = CY; fp[i * 3 + 2] = z * s; } fAt.needsUpdate = true;
    const rp = Math.min(6, (1 / (2 * Math.PI)) * (Km / m.sy) ** 2 * 1e3 * 10); pz.scale.setScalar(Math.max(0.002, rp * s)); pz.position.x = (a + 0.45) * s; pz.visible = ct.ph !== "broken";
    tmG.position.x = MX + (a + 0.45) * s; upG.position.y = ct.ph === "broken" ? 0.16 : 0; front.visible = ct.ph !== "broken";
  }
  function drawMon() {
    const ct = S.ct, key = `${ct.rec.length}|${ct.ph}|${ct.fit ? ct.fit.m : ""}|${P.mat}|${P.pmax}|${P.R}|${Math.round(ct.a * 10)}`; if (!drawKey(mon.scr, key)) return;
    mon.scr.set((c, Wc, Hc) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, Wc, Hc); const m = cm(), Km = Kof(+P.pmax, ct.a);
      txt(c, `CT · ${m.n} · P_max ${+P.pmax} кН · R ${Rr()} · 20 Гц`, 14, 24, { f: F(22, 800) });
      txt(c, `a = ${nf(ct.a, 2)} мм · N = ${Math.round(ct.N).toLocaleString("en-US")} · ΔK = ${nf(Km * (1 - Rr()), 1)} · K_max = ${nf(Km, 1)} МПа√м`, 14, 54, { f: F(19, 700), c: ct.ph === "broken" ? "#dc2626" : "#334155" });
      gplot(c, 4, 70, Wc * 0.46, Hc - 76, [{ pts: ct.rec, c: "#2563eb", w: 3, dots: 4 }], { fs: 16, xl: "N, цикл", yl: "a, мм", nx: 3 });
      const v = ct.pts.filter((q) => q[2]).map((q) => [10 ** q[0], 10 ** q[1]]), iv = ct.pts.filter((q) => !q[2]).map((q) => [10 ** q[0], 10 ** q[1]]), ser = [{ pts: v, c: "#2563eb", line: false, dots: 5 }, { pts: iv, c: "#94a3b8", line: false, dots: 5 }];
      if (ct.fit) { const lo = v.length ? Math.min(...v.map((q) => q[0])) : 5, hi = v.length ? Math.max(...v.map((q) => q[0])) : 50; ser.push({ pts: [[lo, ct.fit.C * lo ** ct.fit.m], [hi, ct.fit.C * hi ** ct.fit.m]], c: "#dc2626", w: 2, dash: [8, 6] }); }
      gplot(c, Wc * 0.48, 70, Wc * 0.52 - 4, Hc - 76, ser, { fs: 16, logx: true, logy: true, xl: "ΔK, МПа√м", yl: "da/dN, м/цикл", xr: [2, 100], yr: [1e-10, 1e-5] });
    });
  }
  function status() {
    if (P.task === "frac") return "";
    const ct = S.ct; return ct.ph === "run" ? `Ачаалж байна: a = ${nf(ct.a, 2)} мм` : ct.ph === "broken" ? "Дээж хугарлаа" : ct.ph === "done" ? "Сорил зогссон" : ct.ph === "pause" ? "Түр зогссон" : "CT сорил — «Ачаалах»";
  }
  const I = {
    title: "Хугарлын шинжилгээ ба хугарлын механик: фрактографи (макро, SEM), ядаргааны ан цавын өсөлт (Пэрис), критик урт ба үлдэх наслалт",
    goal: "<b>1. Фрактографи:</b> эвдэрсэн 4 эд ангийн (гол, боолт, хавтан, тээглүүр) хугарлын гадаргууг макро ба SEM-ээр шинжилж <b>хугарлын төрөл ба эх үүсвэрийг</b> тогтоо. " +
      "<b>2. CT сорил (ASTM E647):</b> ан цавыг ургуулж a–N хэмжиж, секантын аргаар da/dN–ΔK байгуулан <b>Пэрисийн C, m</b>-ийг ол; K = Y·σ√(πa), K_IC-ээс <b>критик урт a_c</b>, Пэрисийг интегралчилж <b>үлдэх цикл</b>, K_ISCC-ийн босгыг үнэл.",
    kit: ["Стерео микроскоп, хугарлын гадаргуу", "Сканнердах электрон микроскоп (SE, 15 кВ)", "Серво-гидравлик ядаргааны машин ±100 кН", "CT дээж W = 50 мм, B = 12.5 мм (ASTM E647, E399)", "COD мэдрэгч, зөөгддөг микроскоп ×20", "Тооцооны программ"],
    theory: "<p><b>Фрактографи:</b> ядаргаа — эрэг тэмдэг (ачааллын өөрчлөлт), ratchet тэмдэг (олон эх үүсвэр), SEM-д зурвас (нэг цикл — нэг зурвас, зай ≈ da/dN); уян хэт ачаалал — аяга–конус, хонхорхойн нэгдэл (MVC); " +
      "хэврэг — шеврон оройгоороо эх үүсвэр рүү заана, зүсэлтийн голын хээ; устөрөгчийн хэврэгшил — ширхэг хоорондын тал (ASM Handbook Vol. 12).</p>" +
      "<p><b>Хүчдэлийн эрчмийн коэффициент:</b> K = Y·σ·√(πa); CT: K = P/(B√W)·(2 + α)/(1 − α)^1.5·(0.886 + 4.64α − 13.32α² + 14.72α³ − 5.6α⁴), α = a/W. ΔK = (1 − R)·K_max. " +
      "<b>Пэрис:</b> da/dN = C·ΔKᵐ (II үе); босго ΔK_th, K_max → K_IC үед III үе. E647-ийн хүчинтэй нөхцөл: W − a ≥ (4/π)(K_max/σ_y)². R-ийн нөлөө — Уолкер ΔK_eff = ΔK·(1 − R)^(γ−1).</p>" +
      "<p><b>Наслалт:</b> a_c = (1/π)(K_IC/(Y·σ_max))²; N = ∫ da/(C(YΔσ√(πa))ᵐ). <b>K_ISCC</b> — тогтмол ачааллын үед хүчдэлийн зэврэлтийн ан цав ургах босго; K_I < K_ISCC бол ургахгүй. Хавтгай деформацын K_IC-ийн хүчинтэй нөхцөл: B, a ≥ 2.5(K_IC/σ_y)² (ASTM E399).</p>",
    safety: "Серво-гидравлик машин: хавчаарын бүсэд гараа бүү хий, сорилын үед хамгаалалтын хаалт хаалттай; гидравлик хоолойн даралт 21 МПа — гоожиж буй тосыг гараараа бүү шалга. " +
      "Хугарлын гадаргууг бүү хүр, бүү нийлүүл (бичил тогтоц гэмтэнэ), хуурай ба цэвэр (ацетон/ультрасоник) хадгал. SEM-ийн камерыг агааржуулахдаа N₂ ашигла, хүнд дээжийг хоёр гараар.",
    steps: ["Эвдэрсэн эд ангийг сонгож, макро гадаргууг (эрэг тэмдэг, шеврон, уруул) ажиглах", "Тэмдэг дээр дарж SEM-ээр ×500–×5000-д бичил тогтоцыг харах", "Хугарлын төрөл ба эх үүсвэрийг сонгоод «Дүгнэлт» (4 эд анги)", "CT: материал, P_max, R-ийг тохируулж «Ачаалах», a–N хэмжих", "«Пэрис тохируулга» — C, m (E647 хүчинтэй II үеийн цэгүүд)", "«Үлдэх наслалт» — a_c, N, K_ISCC"],
    params: [
      { k: "task", n: "Ажил", opts: [["frac", "Фрактографи (макро + SEM)"], ["ct", "CT ядаргааны сорил ба наслалт"]], v: "frac" },
      { k: "case", n: "Эвдэрсэн эд анги", opts: Object.keys(CASES).map((k) => [k, CASES[k].n.split(" — ")[0]]), v: "shaft" },
      { k: "org", n: "Эх үүсвэр / SEM цэг", opts: [[1, "Тэмдэг 1"], [2, "Тэмдэг 2"], [3, "Тэмдэг 3"], [4, "Тэмдэг 4"], [5, "Тэмдэг 5"]], v: 1 },
      { k: "mag", n: "SEM томруулалт", opts: [[500, "×500"], [2000, "×2000"], [5000, "×5000"]], v: 2000 },
      { k: "ftype", n: "Хугарлын төрөл (дүгнэлт)", opts: Object.keys(FT).map((k) => [k, FT[k]]), v: "fat" },
      { k: "mat", n: "CT материал", opts: Object.keys(CTM).map((k) => [k, CTM[k].n]), v: "s4340" },
      { k: "pmax", n: "P_max", u: "кН", min: 2, max: 15, step: 0.5, v: 7 },
      { k: "R", n: "Хүчдэлийн харьцаа R", opts: [[0.1, "R = 0.1"], [0.3, "R = 0.3"], [0.5, "R = 0.5"], [0.7, "R = 0.7"]], v: 0.1 },
      { k: "auto", n: "a-г 0.5 мм тутам автоматаар хэмжих", bool: true, v: true },
      { k: "a0c", n: "Элементийн анхны ан цав a₀", u: "мм", min: 0.5, max: 10, step: 0.1, v: 2 },
      { k: "dsig", n: "Элементийн Δσ", u: "МПа", min: 40, max: 400, step: 5, v: 120 },
    ],
    actions: [{ k: "concl", n: "Дүгнэлт (фрактографи)", icon: "check" }, { k: "run", n: "Ачаалах / зогсоох", pri: true, icon: "play" }, { k: "meas", n: "a хэмжих", icon: "eye" },
      { k: "fit", n: "Пэрис тохируулга", icon: "zap" }, { k: "life", n: "Үлдэх наслалт", icon: "timer" }],
    chart: { x: "lg ΔK (МПа√м)", y: "lg da/dN (м/цикл)", type: "scatter", series: [{ n: "Хүчинтэй (E647)", c: "#2563eb" }, { n: "Хүчингүй", c: "#94a3b8" }], fit: true },
    cols: ["Ажил", "N, цикл", "a, мм", "ΔK, МПа√м", "da/dN, м/цикл", "K_max", "E647 / дүгнэлт", "Тайлбар"],
    view: { pos: [-0.4, 6.6, 15.4], target: [-0.4, 2.0, -0.7] },
    reset() { seed = newSeed(); R = rng(seed); S = fresh(); ctM.color.copy(X.col(cm().col)); setView(); shapeCT(); setChart(); X.result(null); dirty = true; },
    onParam(k) {
      if (k === "case" || k === "org" || k === "mag") { setView(); if (k !== "case") X.step(1); X.step(0); }
      if ((k === "R" || k === "pmax") && (S.ct.ph === "run" || S.ct.ph === "pause")) { X.setParam(k, k === "R" ? S.ct.R : S.ct.pm); X.note("Сорилын явцад ачааллыг өөрчлөхгүй — дуусгаад шинэ дээжээр", true); return; }
      if (k === "mat" || k === "R" || k === "pmax") { const ct = S.ct; if (k === "mat" || ct.ph === "idle" || ct.ph === "done" || ct.ph === "broken") { if (ct.ph === "run") X.note("Сорил тасарлаа — шинэ CT дээж", true); S.ct = freshCT(); setChart(); } ctM.color.copy(X.col(cm().col)); shapeCT(); }
      dirty = true;
    },
    onAction(k) { ({ concl: conclAct, run: runAct, meas: () => recAct(false), fit: fitAct, life: lifeAct }[k] || (() => {}))(); dirty = true; },
    tick(dt) {
      dt = Math.min(fin(dt, 0), 0.05); tAcc += dt; const ct = S.ct;
      if (ct.ph === "run") {
        const m = cm(), pm = +P.pmax, R_ = Rr(), n = 4, da = 0.6 * dt / n;
        for (let i = 0; i < n && ct.ph === "run"; i++) {
          const Km = Kof(pm, ct.a + da / 2), dK = Km * (1 - R_), r = dadn(dK, Km, R_) * ct.mult * 1e3;   // мм/цикл
          if (Km >= m.KIC) { ct.ph = "broken"; ct.Kq = Km; const vB = 2.5 * (Km / m.sy) ** 2 * 1e3; S.sc.K = 10;
            ct.end = `Дээж хугарлаа: a = ${nf(ct.a, 2)} мм, K_Q = ${nf(Km, 1)} МПа√м; ASTM E399: B = ${B} мм ${B >= vB ? "≥" : "<"} 2.5(K_Q/σ_y)² = ${nf(vB, 1)} мм → ${B >= vB ? "K_Q = K_IC хүчинтэй" : "хавтгай деформац биш — K_Q ≠ K_IC"}.`; X.note(ct.end, B < vB); break; }
          if (r <= 0) { ct.ph = "done"; ct.end = `ΔK = ${nf(dK, 2)} < ΔK_th = ${nf(dKth(R_), 2)} МПа√м — ан цав өсөхгүй (10⁷ цикл, run-out). P_max-ийг нэмэгдүүл.`; X.note(ct.end, true); break; }
          const req = 4 / Math.PI * (Km / m.sy) ** 2 * 1e3; if (W - ct.a < 0.5 * req || ct.a / W >= 0.8) { ct.ph = "done"; S.sc.K = 10; ct.end = `Сорил зогсов: ${ct.a / W >= 0.8 ? "a/W ≥ 0.8" : "үлдэгдэл огтлол урсаж эхэлсэн (E647 хязгаар)"} — a = ${nf(ct.a, 2)} мм.`; X.note(ct.end); break; }
          ct.N += da / r; ct.a += da; if (ct.a - ct.ma >= 0.25) { ct.ma = ct.a; ct.mult = Math.exp(0.08 * R.g()); }
          if (ct.N > 1e8 || !Number.isFinite(ct.N)) { ct.ph = "done"; ct.end = "10⁸ цикл хэтэрлээ — сорил зогсов"; break; }
          if (P.auto && ct.a - ct.la >= 0.5) recAct(true);
        }
        if (ct.ph !== "run") { recAct(true); setChart(); }
        shapeCT(); dirty = true;
        const vib = 0.004 * Math.sin(tAcc * 2 * Math.PI * 6); loG.position.y = ct.ph === "run" ? vib : 0;
      }
      if (gT(dt) && dirty) { dirty = false; drawMon(); setL(lbl, status()); lbl.show(P.task === "ct");
        const Km = Kof(+P.pmax, ct.a); setS(ctS, [`N ${Math.round(ct.N)}`, `ΔK ${nf(Km * (1 - Rr()), 1)} · a ${nf(ct.a, 2)}`]); for (const l of mkL) l.show(P.task === "frac"); }
    },
    read() {
      if (P.task === "frac") { const c = cs(), k = semKind(), est = k.s ? Math.pow(k.s * 1e-6 / 1.35e-10, 1 / 2.25) : null;
        return [["Эд анги", c.n.split(" — ")[0]], ["SEM цэг", `тэмдэг ${+P.org || 1} · ×${+P.mag || 2000}`], ["Бичил тогтоц", k.n], ["Зурвасын алхам", k.s ? nf(k.s, 2) : "—", "мкм"],
          ["ΔK ≈ (s/C)^(1/m)", est ? nf(est, 1) : "—", "МПа√м"], ["Дүгнэлт", S.done[c.id] ? `${S.done[c.id].t ? "төрөл ✓" : "төрөл ✗"} · ${S.done[c.id].o ? "эх ✓" : "эх ✗"}` : "—"]]; }
      const ct = S.ct, m = cm(), Km = Kof(+P.pmax, ct.a), R_ = Rr();
      return [["a / a/W", `${nf(ct.a, 2)} мм / ${nf(ct.a / W, 3)}`], ["N", String(Math.round(ct.N))], ["ΔK / K_max", `${nf(Km * (1 - R_), 2)} / ${nf(Km, 1)}`, "МПа√м"], ["ΔK_th(R)", nf(dKth(R_), 2), "МПа√м"],
        ["K_IC / σ_y", `${m.KIC} МПа√м / ${m.sy} МПа`], ["E647: W − a ≥", `${nf(4 / Math.PI * (Km / m.sy) ** 2 * 1e3, 1)} мм`], ["Пэрис m / C", ct.fit ? `${nf(ct.fit.m, 2)} / ${sci(ct.fit.C, 2)}` : "—"], ["Наслалт N", ct.life ? sci(ct.life.Ns, 2) : "—", "цикл"]];
    },
    busy: () => S.ct.ph === "run",
    snap: () => ({ s: { done: S.done, sc: S.sc, ct: Object.assign({}, S.ct, { ph: S.ct.ph === "run" ? "pause" : S.ct.ph }) }, seed }),
    load(o) {
      if (!o || !o.s) return; seed = (o.seed >>> 0) || 1; R = rng(seed + 9); S = fresh();
      if (Array.isArray(o.s.done) && o.s.done.length === 4) S.done = o.s.done.map((d) => (d && typeof d === "object" ? { t: !!d.t, o: !!d.o } : null));
      if (o.s.sc && Array.isArray(o.s.sc.fr)) { S.sc = numK(Object.assign(S.sc, o.s.sc), fresh().sc); S.sc.fr = [0, 1, 2, 3].map((i) => fin(+o.s.sc.fr[i], 0)); }
      const c = Object.assign(freshCT(), o.s.ct || {}); c.a = clamp(fin(+c.a, AP), AP, 0.95 * W); c.N = Math.max(0, fin(+c.N, 0)); c.rec = Array.isArray(c.rec) ? c.rec.filter(Array.isArray) : []; c.pts = Array.isArray(c.pts) ? c.pts.filter(Array.isArray) : []; c.mult = fin(+c.mult, 1) || 1; c.end = typeof c.end === "string" ? c.end.slice(0, 300) : ""; S.ct = c;
      ctM.color.copy(X.col(cm().col)); setView(); shapeCT(); setChart(); dirty = true;
    },
    dispose() {},
  };
  shadow(xhd); shadow(semC); return I;
};
L.sim("metq", (X, mode, sub) => (M[mode] || M.lattice)(X, sub));
})();
