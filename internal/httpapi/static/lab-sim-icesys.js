/* surgalt.mn — лабораторийн хөдөлгүүр «icesys»: авто хөдөлгүүрийн механик инженерчлэл — хөдөлгүүрийн системүүд (их сургуулийн түвшин).
   inj   — бензиний инжекторын стенд (SAE J1832-ын дарааллаар): битүүмжлэл, статик урсгал, динамик урсгал m(t_i), соленоидын L/R загвараар
           үхсэн хугацаа t₀(U, Δp), баллистик муж, цацалтын хэлбэр (строб), осциллографаар нээх/хаах мөч, хэт авианы цэвэрлэгээ,
           хөдөлгүүр дээрх λ-контурын аддитив ба мультипликатив засвар (STFT/LTFT), инжектор бүрийн шийдвэр ба оноо
   cool  — тунгалаг хөргөлтийн тойрог: насосны толгой–системийн муруй (зэрэгцээ салаа), гистерезистэй лав термостат, радиатор ε–NTU
           (хөндлөн урсгал, хоёул холилдоогүй), ECU-ийн сэнсний удирдлага, өргөсөх савны даралт → буцлах цэг (Рауль + Антуан),
           этиленгликолийн хөлдөх цэг, нуугдмал гэмтэл (термостат, бөглөрөл, агаар, сэнс, таг), термостатын ванны сорил, онош
   lube  — тосолгооны систем: Вальтерийн (ASTM D341) ν(T), SAE J300 анги, араат насос ба ялгах хавхлага, шүүрийн тойруу, шугамын даралт,
           Оквиркийн богино холхивчоор ε, φ, h_min, даралтын тархалт, Зоммерфельд, Штрибекийн муруй (хольмог үрэлт), нуугдмал гэмтлийн онош
   turbo — турбо цэнэглэгчийн тохирол: компрессорын зураг (η арал, помпаж, choke), Грейцерийн урсгалын инерц, турбин (хошууны урсгал,
           BSR), wastegate / VGT (гар, PI), J·ω·dω/dt → хоцрогдол t₉₀, завсрын хөргөгч ε, Улаанбаатарын агаарын даралт, тохирлын оноо
   crdi  — common-rail дизель: рейлийн даралт, пилот/үндсэн/дараах цацалт, Хироясу–Араигийн нэвтрэлт ба конус, SMD, Вольферын асах
           хоцрогдол (Ливенгуд–Ву), Ватсоны хос Вибе HRR, Хоэнбергийн дулаан алдагдал, dp/dφ → дуу чимээ, Хироясугийн тортог, дулааны NO
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Санамсаргүй тоо — зөвхөн seed-тэй mulberry32.
   Канвасыг өөрчлөгдсөн үед ≤ 10 Гц-ээр л зурна; tick дотор геометр, материал, массив үүсгэхгүй. Тоон хязгаарууд — сургалтын утга. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE; if (!T) return;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (u) => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const avg = (a) => a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false, vertexColors: !!o.vc }); };
const _p = new T.Vector3(), _s = new T.Vector3(), _q = new T.Quaternion(), _e = new T.Euler();
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
// кадр бүрийн setMatrixAt-д: нэг дахин ашиглах Matrix4 (setMatrixAt нь утгыг instanceMatrix руу хуулдаг тул аюулгүй)
const _m4 = new T.Matrix4();
const M4T = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => _m4.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
// mergeG([[geo, Matrix4?], …]) — хэд хэдэн геометрийг нэг BufferGeometry болгоно (position, normal, uv) → нэг draw call
function mergeG(list) {
  let n = 0; const parts = list.map(([g0, m]) => { const g = g0.index ? g0.toNonIndexed() : g0; if (g !== g0) g0.dispose(); if (m) g.applyMatrix4(m); if (!g.attributes.normal) g.computeVertexNormals(); n += g.attributes.position.count; return g; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
  for (const g of parts) { const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += c; g.dispose(); }
  const out = new T.BufferGeometry(); out.setAttribute("position", new T.BufferAttribute(pos, 3)); out.setAttribute("normal", new T.BufferAttribute(nor, 3)); out.setAttribute("uv", new T.BufferAttribute(uv, 2)); return out;
}
const cylG = (r, h, seg = 20, ax = "y") => { const g = new T.CylinderGeometry(r, r, h, seg); if (ax === "x") g.rotateZ(Math.PI / 2); else if (ax === "z") g.rotateX(Math.PI / 2); return g; };
const tubeG = (pts, r, seg = 40, rs = 8, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), closed), seg, r, rs, closed);
const helixG = (r, h, turns, rw, n = 120) => { const pts = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU * turns; pts.push([Math.cos(a) * r, i / n * h, Math.sin(a) * r]); } return tubeG(pts, rw, n, 5); };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => ((Date.now() ^ (performance.now() * 1e3)) >>> 0) % 2147483647 || 1;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const hexRGB = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
// өнгөний шкал: stops [[утга, "#hex"], …] → [r, g, b] (sRGB 0…1)
function cmapRGB(stops, v, out = [0, 0, 0]) {
  if (!stops._c) stops._c = stops.map(([x, h]) => [x, hexRGB(h)]);
  const S = stops._c; if (v <= S[0][0]) { out[0] = S[0][1][0]; out[1] = S[0][1][1]; out[2] = S[0][1][2]; return out; }
  for (let i = 1; i < S.length; i++) if (v <= S[i][0]) { const u = (v - S[i - 1][0]) / (S[i][0] - S[i - 1][0]), a = S[i - 1][1], b = S[i][1]; out[0] = lerp(a[0], b[0], u); out[1] = lerp(a[1], b[1], u); out[2] = lerp(a[2], b[2], u); return out; }
  const z = S[S.length - 1][1]; out[0] = z[0]; out[1] = z[1]; out[2] = z[2]; return out;
}
const rgbCss = (c) => `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`;
const TCOL = [[-30, "#1e3a8a"], [20, "#3b82f6"], [60, "#22d3ee"], [80, "#22c55e"], [92, "#facc15"], [105, "#f97316"], [122, "#dc2626"]];   // хөргөлтийн шингэний T, °C
const PCOL = [[0, "#1e3a8a"], [0.2, "#0ea5e9"], [0.45, "#22c55e"], [0.7, "#facc15"], [1, "#dc2626"]];                                     // харьцангуй даралт
const GCOL = [[250, "#60a5fa"], [330, "#a5f3fc"], [420, "#fdba74"], [700, "#f97316"], [1000, "#ef4444"], [1250, "#fde68a"]];           // хийн T, K

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dots, line, dash}], {xr, yr, xl, yl, lines, fs, bg, fg, grid}) — канвас дээрх жижиг график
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
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let st = false; for (const p of s.pts) { if (!Number.isFinite(p[1])) { st = false; continue; } if (st) c.lineTo(sx(p[0]), sy(p[1])); else { c.moveTo(sx(p[0]), sy(p[1])); st = true; } } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { if (!Number.isFinite(p[1])) continue; c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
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
  const r = o.r || 0.3, max = o.max ?? 250, min = o.min || 0, g = new T.Group();
  const body = X.cyl(r, r, 0.12, o.body || "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const [cv, c] = canvas(256, 256);
  c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const span = max - min, st = o.step || ticks(min, max, 5)[1] - ticks(min, max, 5)[0] || span / 5, A = (v) => (-135 + 270 * (v - min) / span) * D2R;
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
// puffs(X, n, {c, size, op, colors, add}) → {pts, P (Float32Array), C?, n, upd()} — нэг Points; байрлалыг кадр бүрд P-д шууд бичнэ
function puffs(X, n, o = {}) {
  const geo = new T.BufferGeometry(), P = new Float32Array(n * 3).fill(-999); geo.setAttribute("position", new T.BufferAttribute(P, 3)); geo.setDrawRange(0, n);
  const C = o.colors ? new Float32Array(n * 3).fill(1) : null; if (C) geo.setAttribute("color", new T.BufferAttribute(C, 3));
  const m = new T.PointsMaterial({ color: X.col(o.c || "#e5e7eb"), size: o.size || 0.12, map: dotTex(), transparent: true, opacity: o.op ?? 0.7, depthWrite: false, sizeAttenuation: true, toneMapped: false, vertexColors: !!C });
  if (o.add) m.blending = T.AdditiveBlending;
  const pts = new T.Points(geo, m); pts.frustumCulled = false; pts.renderOrder = 5;
  return { pts, P, C, n, mat: m, upd() { geo.attributes.position.needsUpdate = true; if (C) geo.attributes.color.needsUpdate = true; } };
}
// урсгалтай хоолойн shader: uC — өнгө (sRGB), uOff — урсгалын шилжилт, uK — судлын нягт, uFlow — 0…1 (урсгалгүй үед судал алга)
const FLOWV = "varying vec2 vUv; varying vec3 vN; varying vec3 vV;\nvoid main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }";
const FLOWF = ["uniform vec3 uC; uniform float uOff; uniform float uK; uniform float uOp; uniform float uFlow;", "varying vec2 vUv; varying vec3 vN; varying vec3 vV;",
  "void main(){ float s = fract(vUv.x * uK - uOff); float band = smoothstep(0.0, 0.1, s) * (1.0 - smoothstep(0.3, 0.42, s));",
  "  float rim = 1.0 - abs(dot(normalize(vN), normalize(vV)));",
  "  vec3 c = uC * (0.78 + 0.42 * band * uFlow) + vec3(0.22) * pow(rim, 3.0);",
  "  gl_FragColor = vec4(c, uOp * (0.62 + 0.38 * rim)); }"].join("\n");
function flowMat(hex, k = 8, op = 0.85) { const c = hexRGB(hex); return new T.ShaderMaterial({ uniforms: { uC: { value: new T.Vector3(c[0], c[1], c[2]) }, uOff: { value: 0 }, uK: { value: k }, uOp: { value: op }, uFlow: { value: 1 } }, vertexShader: FLOWV, fragmentShader: FLOWF, transparent: true, depthWrite: false }); }
const setFlowCol = (m, c) => m.uniforms.uC.value.set(c[0], c[1], c[2]);
/* chartCfg нь өмнөх тохиргоотой нийлдэг тул xr, yr, fit, lines-ийг заавал дахин тавина */
const chart = (X, o) => X.chartCfg(Object.assign({ type: "line", xr: undefined, yr: undefined, fit: false, lines: [], logy: false }, o));
const inpCss = "font:inherit;padding:6px 8px;min-height:40px;width:100%;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a";

const SYS = {};

/* ======================= inj — бензиний инжекторын стенд ======================= */
// Инжекторын төрөл: q0 — статик урсгал (см³/мин, n-гептан, 3.0 бар), τ — ороомгийн эквивалент L/R (мс), R — эсэргүүцэл (Ом),
// i0 — 3 бар-т нээх гүйдлийн босго (А), tl — зүүний өргөгдөх, tc — хаагдах хоцрогдол, tf — буух хугацаа (мс), cone — цацрагийн өнцөг (°)
const INJT = {
  pin: { n: "Пинтл хавхлагат (нэг конус)", q0: 230, tau: 2.5, R: 12, i0: 0.42, tl: 0.30, tc: 0.40, tf: 0.10, cone: 24, pat: 0 },
  h4: { n: "4 нүхт (хоёр цацраг)", q0: 250, tau: 2.3, R: 12, i0: 0.43, tl: 0.28, tc: 0.38, tf: 0.09, cone: 9, pat: 1, split: 22 },
  h12: { n: "12 нүхт диск (нарийн конус)", q0: 290, tau: 2.1, R: 12.2, i0: 0.40, tl: 0.25, tc: 0.36, tf: 0.08, cone: 15, pat: 2 },
};
const FLU = { hep: { n: "n-гептан (SAE J1832)", rho: 0.684 }, sto: { n: "Стоддард уусгагч", rho: 0.77 }, e10: { n: "Бензин E10", rho: 0.745 } };
// соленоид: i(t) = U/R·(1 − e^(−t/τ)); зүү i ≥ I_нээх үед хөдөлж эхэлнэ (I_нээх ∝ ((1.6 + Δp)/4.6)^¼ — пүрш ба даралтын хүч)
function injTiming(ty, U, dp, extra = 0) {
  const iop = ty.i0 * ((1.6 + dp) / 4.6) ** 0.25, r = iop * ty.R / U;
  if (!(r < 0.97)) return null;
  const tm = -ty.tau * Math.log(1 - r) + extra, tl = ty.tl * (1 + 0.05 * dp), tc = Math.max(0.15, ty.tc - 0.02 * dp), tf = ty.tf;
  return { tm, tl, tc, tf, t0: tm + tl / 2 - tc - tf / 2, iop, imax: U / ty.R };
}
// үр дүнтэй нээлттэй хугацаа (мс): шугаман муж t_i − t₀; богино импульст зүү бүрэн өргөгдөхгүй (баллистик муж, параболын хэлбэр)
function injEff(q, ti) { if (!q) return 0; const a = ti + q.tc - q.tm; if (a <= 0) return 0; if (a < q.tl) { const y = a / q.tl; return y * y * (q.tl + q.tf) / 2; } return ti + q.tc + q.tf / 2 - q.tm - q.tl / 2; }

SYS.inj = (X) => {
  const P = X.p, LOW = isLow(), NPS = LOW ? 110 : 260, NP = NPS * 4, XS = [-1.8, -0.6, 0.6, 1.8], ZC = 0.3, YB = 2.6, CYH = 2.7, YTIP = YB + CYH + 0.28, YR = YTIP + 0.98;
  const BX = [4.35, 4.75, 5.15, 5.55], BY = 0.72, BZ = 1.55, ICOL = ["#2563eb", "#e11d48", "#16a34a", "#f59e0b"];
  let seed = newSeed(), IJ = [], RN = rng(1), ncln = 0;
  const ty = () => INJT[P.typ] || INJT.h4, rho = () => (FLU[P.fl] || FLU.hep).rho;
  const qsOf = (q, dp, rh) => ty().q0 * Math.sqrt(0.684 * rh * dp / 3) / 60 * q.k * (1 - q.dep);      // мг/мс
  const timOf = (q, U, dp) => injTiming(ty(), U, dp, q.stk + 0.6 * q.dep);
  const massOf = (q, ti, U, dp, rh) => qsOf(q, dp, rh) * injEff(timOf(q, U, dp), ti);                  // мг/импульс
  function gen() {
    const r = rng(seed);
    IJ = [0, 1, 2, 3].map(() => ({ k: clamp(1 + 0.009 * r.g(), 0.978, 1.022), dep: 0.006 * r(), stk: 0.02 * r(), leak: 0.3 * r(), sq: 1, cln: 0, tilt: r() * TAU, f: "ok" }));
    const K = ["dep", "stk", "leak"], a = Math.floor(r() * 4), b = (a + 1 + Math.floor(r() * 3)) % 4, ka = K[Math.floor(r() * 3)], kb = K[(K.indexOf(ka) + 1 + Math.floor(r() * 2)) % 3];
    const put = (q, k) => { q.f = k; if (k === "dep") { q.dep = 0.07 + 0.08 * r(); q.sq = 0.35 + 0.2 * r(); } else if (k === "stk") { q.stk = 0.22 + 0.16 * r(); q.sq = 0.85; } else q.leak = 3 + 5 * r(); };
    put(IJ[a], ka); if (r() < 0.8) put(IJ[b], kb);
    RN = rng(seed ^ 0x5bd1e995); ncln = 0;
  }
  function cleanAll() { const r = rng((seed ^ 0x9e3779b9) + ncln * 7919); ncln++; IJ.forEach((q) => { q.dep *= 0.12 + 0.25 * r(); q.stk *= 0.35 + 0.3 * r(); q.sq = q.dep > 0.03 ? 0.7 + 0.15 * r() : Math.max(q.sq, 0.92 + 0.08 * r()); q.cln = 1; }); }
  // шийдвэрийн жишиг: дусал > 1.5/мин → солих; статик эсвэл динамик (2.5 мс) зөрүү > 5 % → цэвэрлэх (цэвэрлэсний дараа хэвээр бол солих)
  const devS = (i) => { const a = IJ.map((q) => qsOf(q, 3, rho())); return (a[i] / avg(a) - 1) * 100; };
  const devD = (i) => { const a = IJ.map((q) => massOf(q, 2.5, 14, 3, rho())); return (a[i] / avg(a) - 1) * 100; };
  const truth = (i) => { const q = IJ[i]; if (q.leak > 1.5) return "rep"; if (Math.abs(devS(i)) > 5 || Math.abs(devD(i)) > 5) return q.cln ? "rep" : "cln"; return "ok"; };
  const trueFit = () => { const qs = IJ.map((q) => qsOf(q, 3, rho())), t0 = IJ.map((q) => timOf(q, 14, 3)?.t0 ?? 9); return { q: avg(qs), t0: qs.reduce((s, v, i) => s + v * t0[i], 0) / qs.reduce((s, v) => s + v, 0) }; };

  /* ---- 3D: стенд ---- */
  X.tag(X.add(X.rbox(6.6, YB, 2.8, 0.1, "#cbd5e1", { r: 0.5 }), 0, 0, 0), "Инжекторын сорил, цэвэрлэгээний стенд: доод хэсэгт түлшний сав, цахилгаан насос, инжекторын драйвер");
  X.add(X.box(6.6, 4.7, 0.12, "#e5e7eb", { r: 0.6 }), 0, YB, -1.25);
  [-3.27, 3.27].forEach((x) => X.add(X.box(0.12, 4.7, 2.6, "#94a3b8", { m: 0.3, r: 0.5 }), x, YB, 0.0));
  X.add(X.box(6.66, 0.14, 2.7, "#94a3b8", { m: 0.3, r: 0.5 }), 0, YB + 4.7, 0);
  const win = X.add(new T.Mesh(new T.PlaneGeometry(6.4, 3.6), own(X, "#e0f2fe", { op: 0.1, r: 0.05, side: true })), 0, YB + 2.75, 1.32); win.renderOrder = 3; X.tag(win, "Хамгаалалтын тунгалаг хаалт (цацалтын үед хаалттай)");
  X.add(X.box(6.3, 0.06, 1.6, "#475569", { m: 0.5, r: 0.4 }), 0, YB, ZC);
  const CYL = XS.map((x, i) => { const v = X.vessel("cyl", { r: 0.25, h: CYH, marks: 50, every: 5, markLabels: (k) => k * 2, color: "#fde68a", op: 0.75, level: 0 }); X.add(v.g, x, YB + 0.06, ZC); X.tag(v.glass, `Хэмжих шилэн цилиндр №${i + 1}: 0–100 мл, хуваарь 2 мл (менискийн доод ирмэгээр уншина)`); return v; });
  const rail = X.add(new T.Mesh(mergeG([[cylG(0.16, 5.6, 22, "x"), M4(0, YR, ZC)], [cylG(0.2, 0.18, 22, "x"), M4(-2.85, YR, ZC)], [cylG(0.2, 0.18, 22, "x"), M4(2.85, YR, ZC)]]), X.mat("#a1a8b3", { m: 0.85, r: 0.3 })));
  X.tag(rail, "Түлшний рейл (хуваарилагч): 4 инжекторыг нэг даралтаар тэжээнэ");
  [-3.0, 3.0].forEach((x) => X.add(X.box(0.2, 1.2, 0.2, "#64748b", { m: 0.6 }), x, YR - 0.6, ZC - 0.9));
  // инжекторууд: металл бие, хуванцар бүрээс+холбогч, O-цагираг — тус бүр InstancedMesh (3 draw call)
  const imM = new T.InstancedMesh(mergeG([[cylG(0.055, 0.14, 14), M4(0, 0.07, 0)], [cylG(0.12, 0.34, 18), M4(0, 0.31, 0)], [cylG(0.09, 0.22, 16), M4(0, 0.86, 0)]]), X.mat("#c7ccd4", { m: 0.85, r: 0.25 }), 4);
  const imB = new T.InstancedMesh(mergeG([[cylG(0.165, 0.3, 20), M4(0, 0.62, 0)], [new T.BoxGeometry(0.2, 0.18, 0.3), M4(0, 0.66, 0.2)]]), X.mat("#14532d", { r: 0.55 }), 4);
  const imO = new T.InstancedMesh(new T.TorusGeometry(0.1, 0.03, 8, 20).rotateX(Math.PI / 2), X.mat("#111827", { r: 0.7 }), 4);
  X.add(imM); X.add(imB); X.add(imO);
  X.tag(imB, "Инжектор (соленоид, өндөр эсэргүүцэлтэй ≈ 12 Ом): нээх гүйдэл, зүүний өргөлт, хошууны нүх"); X.tag(imM, "Инжекторын бие ба хошуу (цацалтын диск)");
  const IP = XS.map((x) => [x, YTIP, ZC]), OPEN = [0, 0, 0, 0]; // OPEN — инжектор бүрийн нээлт (tick-д дахин ашиглана)
  function placeInj() { for (let i = 0; i < 4; i++) { const p = IP[i]; imM.setMatrixAt(i, M4T(p[0], p[1], p[2])); imB.setMatrixAt(i, _m4); imO.setMatrixAt(i, M4T(p[0], p[1] + 0.98, p[2])); } imM.instanceMatrix.needsUpdate = imB.instanceMatrix.needsUpdate = imO.instanceMatrix.needsUpdate = true; }
  placeInj();
  // даралт тохируулагч, манометр, сав ба насос, хоолой
  X.tag(X.add(X.cyl(0.24, 0.24, 0.55, "#64748b", { m: 0.7, r: 0.35 }), 3.25, YR - 0.62, ZC), "Түлшний даралт тохируулагч (мембрантай): илүүдэл түлшийг буцаах шугамаар савруу");
  const gP = gauge(X, { r: 0.42, min: 0, max: 6, unit: "бар", sub: "түлшний даралт", zones: [[2.5, 3.5, "#86efac"], [5, 6, "#fca5a5"]] }); X.add(gP.g, 3.25, YR + 0.62, ZC + 0.05); X.tag(gP.g, "Манометр 0–6 бар (рейлийн илүүдэл даралт Δp)");
  const tank = X.add(X.cyl(0.62, 0.62, 1.5, "#1d4ed8", { m: 0.3, r: 0.5 }), -4.45, 0, 0.9); X.tag(tank, "Туршилтын шингэний сав (n-гептан / уусгагч)");
  const pump = X.add(new T.Mesh(cylG(0.25, 0.75, 18, "x"), X.mat("#334155", { m: 0.5, r: 0.4 })), -4.45, 1.75, 0.9); X.tag(pump, "Цахилгаан түлшний насос (12 В), шүүр");
  X.add(new T.Mesh(tubeG([[-4.05, 1.75, 0.9], [-3.6, 2.6, 1.0], [-3.5, YR - 0.4, 0.8], [-3.1, YR, ZC], [-2.8, YR, ZC]], 0.06, 40, 8), X.mat("#0f172a", { r: 0.6 })));
  X.add(new T.Mesh(tubeG([[3.25, YR - 0.9, ZC], [3.6, YR - 1.6, 0.6], [3.8, 2.2, 1.1], [1.2, 0.3, 1.6], [-3.7, 0.25, 1.4], [-4.45, 1.5, 0.9]], 0.045, 60, 8), X.mat("#7c2d12", { r: 0.6 })));
  // хэт авианы ванн
  const bath = X.add(X.rbox(2.2, 1.0, 1.3, 0.06, "#9ca3af", { m: 0.75, r: 0.3 }), 4.95, 0, BZ); X.tag(bath, "Хэт авианы цэвэрлэх ванн (40 кГц, 50 °C, цэвэрлэх шингэн): инжекторыг импульсээр ажиллуулж, эсрэг урсгалаар угаана");
  const bliq = X.add(new T.Mesh(new T.PlaneGeometry(2.0, 1.1).rotateX(-Math.PI / 2), own(X, "#7dd3fc", { op: 0.55, r: 0.1 })), 4.95, 0.93, BZ); bliq.renderOrder = 2;
  const bub = puffs(X, LOW ? 60 : 140, { c: "#f0f9ff", size: 0.06, op: 0.9 }); X.add(bub.pts);
  // удирдлагын дэлгэц, строб гэрэл
  const ctl = X.screen(2.9, 1.5, { px: 640, bg: "#0b1220" }); X.add(ctl.mesh, -1.5, 1.32, 1.43); X.tag(ctl.mesh, "Стендийн удирдлага: импульсийн өргөн, давтамж, импульсийн тоо, хүчдэл, хугацаа");
  X.add(X.rbox(3.1, 1.7, 0.06, 0.04, "#111827"), -1.5, 0.47, 1.41);
  [0.7, 1.4, 2.1].forEach((x, k) => { const kn = X.cyl(0.14, 0.14, 0.1, ["#16a34a", "#dc2626", "#334155"][k]); kn.rotation.x = Math.PI / 2; kn.position.set(x, 1.3, 1.45); X.g.add(kn); });
  const strM = own(X, "#e2e8f0", { e: "#f8fafc", ei: 0, r: 0.3 }), strobe = X.add(new T.Mesh(new T.BoxGeometry(1.6, 0.16, 0.2), strM), 0, YB + 4.5, 1.05); X.tag(strobe, "Строб гэрэл: цацалтын давтамжтай синхрон анивчиж цацрагийг «зогсоож» харуулна");
  // осциллограф, λ-контурын дэлгэц
  const osc = board(X, 3.7, 2.4, { px: 900, y: 1.4, bg: "#05070d" }); X.add(osc.g, -5.55, 0, -0.5, 0.42); X.tag(osc.g, "Осциллограф: инжекторын драйверийн хүчдэл (шар) ба гүйдэл (цэнхэр) — нээх/хаах мөчийн «бөгтөр»");
  const trb = board(X, 3.4, 2.4, { px: 900, y: 1.4, bg: "#0b1220" }); X.add(trb.g, 5.55, 0, -1.35, -0.42); X.tag(trb.g, "Хөдөлгүүрийн оношилгоо: λ-зонд, түлшний богино ба урт хугацааны засвар (STFT/LTFT)");
  // цацалтын бөөмс, дусал
  const sp = puffs(X, NP, { c: "#fff7d6", size: 0.075, op: 0.85 }); X.add(sp.pts);
  const VEL = new Float32Array(NP * 3), AGE = new Float32Array(NP).fill(-1), ring = [0, 0, 0, 0];
  const drM = X.mat("#fde047", { r: 0.15 }), drops = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), drM, 4); X.add(drops);
  const DR = [0, 1, 2, 3].map(() => ({ s: 0, y: 0, v: 0, fall: false, n: 0, next: 0 }));
  X.label("Хэмжих цилиндрүүд", [0, YB + CYH + 0.05, 1.0]); X.label("Рейл", [-2.4, YR + 0.35, ZC]); X.label("Хэт авианы ванн", [4.95, 1.25, BZ + 0.5]); X.label("Осциллограф", [-5.55, 4.2, -0.5]); X.label("Түлшний засвар", [5.55, 4.2, -1.35]);
  const lbl = X.label("", [0, YB + 5.2, 0.3], { cls: "big" });

  /* ---- төлөв ---- */
  const st = { job: null, spray: false, vol: [0, 0, 0, 0], loc: 0, mv: 0, vis: 0, eng: null, used: new Set(), sprayT: 0 };
  const TESTS = [];
  let inp = { v: ["", "", "", ""], q: "", t: "" }, oscK = "", trK = "", ctlK = "";
  const g10 = gate(10), g5 = gate(5);
  const _c = [0, 0, 0];
  function drain() { st.vol.fill(0); CYL.forEach((v) => v.setLevel(0)); }
  function sprayOff() { st.spray = false; X.act("spray", { on: false, n: "Строб: цацалт харах" }); }
  function startJob(k) {
    if (st.job) return X.note("Сорил явж байна — дуусахыг хүлээнэ үү", true);
    if (st.loc) return X.note("Инжекторууд хэт авианы ваннд байна", true);
    const U = +P.ub, dp = +P.dp, rh = rho(), ti = +P.ti, f = +P.f, N = +P.np;
    if (k !== "leak" && IJ.some((q) => !timOf(q, U, dp))) return X.note(`${U} В-д ороомгийн гүйдэл нээх босгод хүрэхгүй — инжектор нээгдэхгүй`, true);
    if (k === "dyn") { const duty = ti * f / 1000; if (duty > 0.9) return X.note(`Ажлын мөчлөг ${nf(duty * 100, 0)} % > 90 % — инжектор импульсийн хооронд хаагдаж амжихгүй`, true); if (duty > 0.8) X.note(`Ажлын мөчлөг ${nf(duty * 100, 0)} % — 80 %-аас дээш, шугаман бус байж болзошгүй`); }
    drain(); sprayOff();
    let dur, sim, V;
    if (k === "leak") { dur = 6; sim = 60; V = IJ.map((q) => Math.max(0, Math.round(q.leak * dp / 3 + 0.5 * RN.g() * Math.sqrt(q.leak * dp / 3 + 0.05)))); }
    else if (k === "stat") { dur = 5; sim = 15; V = IJ.map((q) => qsOf(q, dp, rh) * 15000 / rh / 1000); }
    else { sim = N / f; dur = clamp(sim / 8, 2.5, 7); V = IJ.map((q) => N * massOf(q, ti, U, dp, rh) / rh / 1000); }
    st.job = { k, t: 0, dur, sim, V, U, dp, rh, ti, f, N, fl: P.fl };
    DR.forEach((d, i) => { d.n = 0; d.s = 0; d.fall = false; d.next = k === "leak" && V[i] > 0 ? dur / (V[i] + 0.5) * 0.6 : 1e9; });
    X.note(k === "leak" ? `Битүүмжлэл: ${dp} бар-т инжекторууд хаалттай, 60 с-д дусал тоолно` : k === "stat" ? `Статик урсгал: инжекторууд 15 с бүрэн нээлттэй (${dp} бар, ${FLU[P.fl].n})` : `Динамик урсгал: ${N} импульс × t_i ${ti} мс, ${f} Гц (≈ ${f * 120} эрг/мин), U = ${U} В`);
  }
  function finishJob() {
    const j = st.job; st.job = null;
    if (j.k === "leak") {
      const bad = j.V.map((d) => d > 1.5 ? "!" : ""); X.row(["Битүүмжлэл (60 с)", "—", "—", j.dp, j.U, "60 с", ...j.V, "—", `дусал/мин: ${j.V.map((d, i) => `№${i + 1} ${d}${bad[i]}`).join(", ")} (зөвшөөрөх ≤ 1)`]);
      TESTS.push({ k: "leak", dp: j.dp, V: j.V.slice() }); st.used.add("leak"); X.step(0);
    } else {
      const meas = j.V.map((v) => Math.min(100, Math.round((v + 0.12 * RN.g()) * 4) / 4)), over = j.V.some((v) => v > 100);
      const m = avg(meas), dev = Math.max(...meas.map((v) => Math.abs(v / m - 1) * 100));
      j.V.forEach((v, i) => (st.vol[i] = Math.min(100, v)));
      const note = over ? "ЦИЛИНДР ДҮҮРСЭН — хэмжилт хүчингүй (N-ийг бууруул)" : m < 8 ? "эзлэхүүн бага — уншилтын алдаа их (N-ийг нэмэгдүүл)" : dev <= 2 ? "зөрүү ≤ 2 % — тохирсон иж бүрдэл" : dev <= 5 ? "зөрүү ≤ 5 % — зөвшөөрөгдөх" : "зөрүү > 5 % — гэмтэлтэй инжектор";
      if (j.k === "stat") X.row(["Статик (15 с)", "нээлттэй", "—", j.dp, j.U, "15 с", ...meas, +dev.toFixed(1), `${FLU[j.fl].n}; ${note}`]);
      else X.row(["Динамик", j.ti, j.f, j.dp, j.U, j.N, ...meas, +dev.toFixed(1), note]);
      if (!over) TESTS.push({ k: j.k, ti: j.ti, f: j.f, dp: j.dp, U: j.U, N: j.N, fl: j.fl, rh: j.rh, V: meas, cl: ncln });
      if (TESTS.length > 60) TESTS.splice(0, TESTS.length - 60);
      st.used.add(j.k === "stat" ? "stat" : `dyn${j.ti}|${j.U}`); X.step(j.k === "stat" ? 1 : 3);
      const dy = TESTS.filter((q) => q.k === "dyn" && Math.abs(q.U - 14) < 0.3 && Math.abs(q.dp - 3) < 0.05), us = new Set(TESTS.filter((q) => q.k === "dyn").map((q) => q.U));
      if (new Set(dy.map((q) => q.ti)).size >= 4) X.step(3); if (us.size >= 3) X.step(4);
      if (ncln && j.k === "dyn") X.step(5);
    }
    setChart();
  }
  function cleanJob() {
    if (st.job) return X.note("Сорил явж байна — дуусахыг хүлээнэ үү", true);
    sprayOff(); drain();
    st.job = { k: "clean", t: 0, dur: 8 }; X.note("Хэт авианы цэвэрлэгээ: инжекторуудыг ваннд хийж 10 минут импульсээр ажиллуулна (8 с-д шахаж харуулна)");
  }
  // хөдөлгүүрт суурилуулсан үеийн λ-контурын засвар: ECU нь нэрлэсэн q_n ба t₀_n-ээр t_i тооцно; бодит масс Σq_i(t_i − t₀ᵢ)
  function engCheck() {
    if (st.job || st.loc) return X.note("Инжекторууд стенд дээр байх ёстой", true);
    const ga = 0.745, U = 14, dpA = +P.dp, tn = injTiming(ty(), U, 3, 0), qn = ty().q0 * Math.sqrt(0.684 * ga) / 60;
    const qi = IJ.map((q) => qsOf(q, dpA, ga)), ti0 = IJ.map((q) => timOf(q, U, dpA)?.t0 ?? 9), qb = avg(qi), t0w = qi.reduce((s, v, i) => s + v * ti0[i], 0) / qi.reduce((s, v) => s + v, 0);
    const fM = qn / qb, aA = t0w - tn.t0, LD = [["Сул ажиллагаа (800 эрг/мин)", 8], ["Хэсэгчилсэн ачаалал (2500 эрг/мин)", 28]];
    const res = LD.map(([n, m]) => { const ti = m / qn + tn.t0, raw = avg(IJ.map((q, i) => qi[i] * injEff(timOf(q, U, dpA), ti))), tic = m * fM / qn + tn.t0 + aA;
      const lam = IJ.map((q, i) => m / Math.max(0.1, qi[i] * injEff(timOf(q, U, dpA), tic))); return { n, m, tot: (m / Math.max(0.1, raw) - 1) * 100, lam, ti: tic }; });
    st.eng = { fM, aA, res, dp: dpA, t: 0 }; trK = "";
    X.row(["Хөдөлгүүрт (λ-контур)", `${nf(res[0].ti, 2)} / ${nf(res[1].ti, 2)}`, "—", dpA, U, "—", ...res[1].lam.map((v) => +v.toFixed(3)), +Math.max(...res[1].lam.map((v) => Math.abs(v - 1) * 100)).toFixed(1),
      `LTFT мульт. ${nf((fM - 1) * 100, 1)} %, адд. ${aA >= 0 ? "+" : ""}${nf(aA, 3)} мс; нийт засвар: сул ${nf(res[0].tot, 1)} %, ачаалал ${nf(res[1].tot, 1)} %${Math.abs(res[0].tot) > 25 || Math.abs(res[1].tot) > 25 ? " → DTC P0171/P0172" : ""}`]);
    st.used.add("eng"); X.step(6);
  }

  /* ---- дэлгэцүүд ---- */
  function drawCtl() {
    const j = st.job, U = +P.ub, duty = P.ti * P.f / 10;
    const key = [j ? j.k + Math.floor(j.t * 10) : "", P.ti, P.f, P.np, P.ub, P.dp, st.spray ? 1 : 0, st.loc].join("|"); if (key === ctlK) return; ctlK = key;
    ctl.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      const mode = j ? { leak: "БИТҮҮМЖЛЭЛ", stat: "СТАТИК УРСГАЛ", dyn: "ДИНАМИК УРСГАЛ", clean: "ХЭТ АВИАНЫ ЦЭВЭРЛЭГЭЭ" }[j.k] : st.spray ? "СТРОБ: ЦАЦАЛТ" : st.loc ? "ВАННД" : "БЭЛЭН";
      txt(c, mode, 16, 26, { f: F(24, 800), c: j ? "#fbbf24" : "#7dffb2" });
      if (j) { const pr = clamp(j.t / j.dur, 0, 1); c.fillStyle = "#1e293b"; c.fillRect(W - 230, 16, 210, 20); c.fillStyle = "#22c55e"; c.fillRect(W - 230, 16, 210 * pr, 20); txt(c, j.sim ? `${nf(pr * j.sim, 0)} / ${nf(j.sim, 0)} с` : `${nf(pr * 100, 0)} %`, W - 125, 26, { f: F(16, 800), c: "#0b1220", a: "center" }); }
      const Lr = [["t_i", `${(+P.ti).toFixed(1)} мс`], ["f", `${P.f} Гц`], ["Ажлын мөчлөг", `${nf(duty, 1)} %`], ["Импульс N", `${P.np}`], ["U", `${(+U).toFixed(1)} В`], ["Δp", `${(+P.dp).toFixed(1)} бар`]];
      Lr.forEach(([n, v], k) => { const x = 18 + (k % 2) * (W / 2), y = 82 + Math.floor(k / 2) * 52; txt(c, n, x, y, { f: F(21, 700), c: "#94a3b8" }); txt(c, v, x + W / 2 - 34, y, { f: F(25, 800), c: "#e2e8f0", a: "right" }); });
    });
  }
  function drawOsc() {
    const ch = clamp((+P.ch || 1) - 1, 0, 3), q = IJ[ch], U = +P.ub, dp = +P.dp, ti = +P.ti, tm = timOf(q, U, dp), y0 = ty();
    const key = [ch, U, dp, ti, P.typ, ncln, seed].join("|"); if (key === oscK) return; oscK = key;
    osc.scr.set((c, W, H) => {
      c.fillStyle = "#05070d"; c.fillRect(0, 0, W, H);
      const L0 = 70, R0 = W - 24, T0 = 70, B0 = H - 70, tw = Math.max(6, ti + 3.2), sx = (t) => L0 + (t + 0.4) / (tw + 0.4) * (R0 - L0);
      const vy = (v) => B0 - v / 80 * (B0 - T0), iy = (a) => B0 - a / 1.6 * (B0 - T0);
      c.strokeStyle = "#1e293b"; c.lineWidth = 1; for (let k = 0; k <= 10; k++) { const x = L0 + k / 10 * (R0 - L0); c.beginPath(); c.moveTo(x, T0); c.lineTo(x, B0); c.stroke(); } for (let k = 0; k <= 8; k++) { const y = T0 + k / 8 * (B0 - T0); c.beginPath(); c.moveTo(L0, y); c.lineTo(R0, y); c.stroke(); }
      txt(c, `Инжектор №${ch + 1} · ${y0.n} · U = ${U} В · Δp = ${dp} бар · t_i = ${ti} мс`, 16, 28, { f: F(19, 800), c: "#e2e8f0" });
      txt(c, "U, В (шар) 0–80", L0, B0 + 26, { f: F(16, 700), c: "#facc15" }); txt(c, "I, А (цэнхэр) 0–1.6", L0 + 220, B0 + 26, { f: F(16, 700), c: "#38bdf8" }); txt(c, `${nf(tw / 10, 2)} мс/хуваарь`, R0, B0 + 26, { f: F(16, 700), c: "#94a3b8", a: "right" });
      // гүйдэл
      const Ii = (t) => { if (t < 0) return 0; const tt = Math.min(t, ti); let a = q && tm ? tm.imax * (1 - Math.exp(-tt / y0.tau)) : U / y0.R * (1 - Math.exp(-tt / y0.tau)); if (tm && tt > tm.tm && tt < tm.tm + tm.tl + 0.15) { const u = (tt - tm.tm) / (tm.tl + 0.15); a -= 0.06 * tm.imax * Math.sin(Math.PI * u); } return t <= ti ? a : a * Math.exp(-(t - ti) / 0.08); };
      c.strokeStyle = "#38bdf8"; c.lineWidth = 3; c.beginPath(); for (let k = 0; k <= 400; k++) { const t = -0.4 + k / 400 * (tw + 0.4); const x = sx(t), y = iy(Ii(t)); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
      // хүчдэл (драйверийн «доод тал»): асаалттай үед ≈ 0.6 В, унтраахад ороомгийн ЦХХ 65 В-д хавчигдана, хаагдах мөчид жижиг бөгтөр
      const Vv = (t) => { if (t < 0) return U; if (t <= ti) return 0.6; const u = t - ti, tcl = clamp(Ii(ti) * y0.tau * y0.R / 65 * 0.35, 0.08, 0.4); let v = u < tcl ? 65 : U + (65 - U) * Math.exp(-(u - tcl) / 0.05); if (tm && Math.abs(u - tm.tc - 0.05) < 0.09) v += 3.5 * Math.cos((u - tm.tc - 0.05) / 0.09 * Math.PI / 2); return v; };
      c.strokeStyle = "#facc15"; c.lineWidth = 3; c.beginPath(); for (let k = 0; k <= 500; k++) { const t = -0.4 + k / 500 * (tw + 0.4); const x = sx(t), y = vy(Vv(t)); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
      if (tm) {
        const xo = sx(tm.tm + tm.tl), xc = sx(ti + tm.tc + tm.tf); c.setLineDash([6, 6]); c.strokeStyle = "#a3e635"; c.lineWidth = 2; [xo, xc].forEach((x) => { c.beginPath(); c.moveTo(x, T0); c.lineTo(x, B0); c.stroke(); }); c.setLineDash([]);
        txt(c, `нээгдсэн ${nf(tm.tm + tm.tl, 2)} мс`, xo + 6, T0 + 16, { f: F(16, 800), c: "#a3e635" }); txt(c, `хаагдсан +${nf(tm.tc + tm.tf, 2)} мс`, Math.min(xc + 6, W - 200), T0 + 40, { f: F(16, 800), c: "#a3e635" });
        txt(c, `I_нээх = ${nf(tm.iop, 2)} А · t₀ (загвар) = ${nf(tm.t0, 3)} мс`, W - 24, 54, { f: F(17, 800), c: "#e2e8f0", a: "right" });
        c.strokeStyle = "#f472b6"; c.setLineDash([4, 6]); c.beginPath(); c.moveTo(L0, iy(tm.iop)); c.lineTo(R0, iy(tm.iop)); c.stroke(); c.setLineDash([]);
      } else txt(c, "Гүйдэл нээх босгод хүрэхгүй — инжектор нээгдэхгүй!", W / 2, (T0 + B0) / 2, { f: F(24, 800), c: "#f87171", a: "center" });
    });
  }
  function drawTrim(t) {
    const e = st.eng;
    trb.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, "λ-КОНТУР · ТҮЛШНИЙ ЗАСВАР (бензин, 14 В)", 16, 28, { f: F(20, 800), c: "#93c5fd" });
      if (!e) { txt(c, "«Хөдөлгүүрт шалгах» — инжекторуудыг хөдөлгүүрт", 16, H / 2 - 16, { f: F(20, 700), c: "#94a3b8" }); txt(c, "суурилуулсан үеийн засварыг тооцно", 16, H / 2 + 16, { f: F(20, 700), c: "#94a3b8" }); return; }
      // нарийн зурвасын λ-зонд: 0.1–0.9 В шилжилт (дундаж хольцоор хэлбэлзэнэ)
      const L0 = 20, R0 = W / 2 - 10, T0 = 60, B0 = 230; c.strokeStyle = "#1e293b"; c.strokeRect(L0, T0, R0 - L0, B0 - T0);
      c.strokeStyle = "#f97316"; c.lineWidth = 3; c.beginPath(); for (let k = 0; k <= 160; k++) { const tt = t - 4 + k / 160 * 4, s = Math.sin(TAU * 0.9 * tt), v = 0.45 + 0.4 * Math.tanh(4 * s); const x = L0 + k / 160 * (R0 - L0), y = B0 - v / 1.0 * (B0 - T0); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
      txt(c, "λ-зонд, В (0.45 В = λ 1)", L0 + 4, T0 + 14, { f: F(16, 700), c: "#fdba74" });
      const stft = 3 * Math.sin(TAU * 0.9 * t - 1.2);
      const L = [["STFT (богино)", `${stft >= 0 ? "+" : ""}${nf(stft, 1)} %`], ["LTFT мульт.", `${e.fM >= 1 ? "+" : ""}${nf((e.fM - 1) * 100, 1)} %`], ["LTFT адд.", `${e.aA >= 0 ? "+" : ""}${nf(e.aA * 1000, 0)} мкс`], ["Нийт (сул)", `${nf(e.res[0].tot, 1)} %`], ["Нийт (ачаалал)", `${nf(e.res[1].tot, 1)} %`]];
      L.forEach(([n, v], k) => { const y = 74 + k * 38; txt(c, n, W / 2 + 10, y, { f: F(19, 700), c: "#94a3b8" }); txt(c, v, W - 18, y, { f: F(22, 800), c: Math.abs(parseFloat(v)) > 10 ? "#f87171" : "#e2e8f0", a: "right" }); });
      txt(c, "Цилиндр бүрийн λ (засварын дараа, ачаалал):", 16, 272, { f: F(18, 700), c: "#94a3b8" });
      e.res[1].lam.forEach((v, i) => { const x = 20 + i * (W - 40) / 4, w = (W - 40) / 4 - 14, hgt = clamp((v - 0.85) / 0.3, 0, 1) * 120; c.fillStyle = Math.abs(v - 1) > 0.05 ? "#ef4444" : "#22c55e"; c.fillRect(x, H - 40 - hgt, w, hgt); txt(c, `№${i + 1} ${v.toFixed(3)}`, x + w / 2, H - 22, { f: F(18, 800), c: "#e2e8f0", a: "center" }); });
      c.strokeStyle = "#e2e8f0"; c.setLineDash([5, 5]); const y1 = H - 40 - (1 - 0.85) / 0.3 * 120; c.beginPath(); c.moveTo(16, y1); c.lineTo(W - 16, y1); c.stroke(); c.setLineDash([]);
    });
  }
  /* ---- график, хүснэгт ---- */
  const okT = (q) => q.fl === P.fl && Math.abs(q.dp - P.dp) < 0.05;
  function fitOf(tests) { const pts = []; for (const q of tests) if (q.ti >= 1.5) pts.push([q.ti, avg(q.V) * q.rh * 1000 / q.N]); if (pts.length < 2) return null; const n = pts.length, sx = pts.reduce((s, p) => s + p[0], 0), sy = pts.reduce((s, p) => s + p[1], 0), sxx = pts.reduce((s, p) => s + p[0] * p[0], 0), sxy = pts.reduce((s, p) => s + p[0] * p[1], 0), d = n * sxx - sx * sx; if (Math.abs(d) < 1e-9) return null; const a = (n * sxy - sx * sy) / d, b = (sy - a * sx) / n; return { a, b, t0: -b / a, n }; }
  function setChart() {
    X.bars(null); const cv = P.cv;
    if (cv === "dev") {
      chart(X, { x: "Инжектор", y: "Дунджаас зөрөх, %", series: [{ n: "" }], yr: [-20, 20], lines: [{ y: 5, n: "+5 %", c: "#ef4444" }, { y: -5, n: "−5 %", c: "#ef4444" }] });
      const s = [...TESTS].reverse().find((q) => q.k === "stat"), d = [...TESTS].reverse().find((q) => q.k === "dyn"), B = [];
      if (s) { const m = avg(s.V); s.V.forEach((v, i) => B.push([`№${i + 1} стат.`, +((v / m - 1) * 100).toFixed(1), ICOL[i]])); }
      if (d) { const m = avg(d.V); d.V.forEach((v, i) => B.push([`№${i + 1} дин. ${d.ti} мс`, +((v / m - 1) * 100).toFixed(1), "#64748b"])); }
      X.bars(B.length ? B : null); return;
    }
    if (cv === "td") {
      const s = [...TESTS].reverse().find((q) => q.k === "stat" && okT(q)), pts = [], mod = [];
      if (s) for (const q of TESTS) if (q.k === "dyn" && okT(q) && q.ti >= 1.5) { const t0 = avg(q.V.map((v, i) => q.ti - (v / q.N) / (s.V[i] / 15000))); pts.push([q.U, +t0.toFixed(3)]); }
      for (let U = 8; U <= 16.001; U += 0.25) { const t = injTiming(ty(), U, +P.dp, 0); if (t) mod.push([U, +t.t0.toFixed(3)]); }
      chart(X, { x: "Тэжээлийн хүчдэл U, В", y: "Үхсэн хугацаа t₀, мс", type: "both", series: [{ n: "Хэмжсэн (дундаж, t₀ = t_i − V_дин/(N·Q_ст))", c: "#e11d48" }, { n: "Шинэ инжекторын загвар", c: "#94a3b8" }], xr: [8, 16] });
      X.plotSet(0, pts.sort((a, b) => a[0] - b[0])); X.plotSet(1, mod); return;
    }
    const dy = TESTS.filter((q) => q.k === "dyn" && okT(q) && Math.abs(q.U - P.ub) < 0.3), fit = fitOf(dy);
    chart(X, { x: `Импульсийн өргөн t_i, мс (U = ${P.ub} В, Δp = ${P.dp} бар)`, y: "Цацсан масс m, мг/импульс", type: "both", series: [0, 1, 2, 3].map((i) => ({ n: `№${i + 1}`, c: ICOL[i] })).concat([{ n: fit ? `Шугаман: q = ${nf(fit.a, 3)} мг/мс, t₀ = ${nf(fit.t0, 3)} мс` : "Шугаман тохируулга (t_i ≥ 1.5 мс, ≥ 2 цэг)", c: "#0f172a" }]), lines: fit ? [{ x: +fit.t0.toFixed(3), n: "t₀", c: "#7c3aed" }] : [] });
    for (let i = 0; i < 4; i++) X.plotSet(i, dy.map((q) => [q.ti, +(q.V[i] * q.rh * 1000 / q.N).toFixed(3)]).sort((a, b) => a[0] - b[0]));
    if (fit) { const xs = dy.map((q) => q.ti), xm = Math.max(...xs); X.plotSet(4, [[fit.t0, 0], [xm, fit.a * xm + fit.b]]); } else X.plotSet(4, []);
  }
  function form() {
    const opt = (v) => `<option value="">— сонгох —</option>` + [["ok", "Тэнцсэн"], ["cln", "Цэвэрлэх"], ["rep", "Солих"]].map(([k, n]) => `<option value="${k}"${v === k ? " selected" : ""}>${n}</option>`).join("");
    const h = `<div style="font-size:12.5px;line-height:1.35"><b>Дүгнэлт</b> — инжектор бүрийн шийдвэр ба шугаман шинж (14 В, 3.0 бар, одоогийн шингэн)` +
      `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:6px">${[0, 1, 2, 3].map((i) => `<label style="display:grid;gap:2px"><span>Инжектор №${i + 1}</span><select data-h="v${i}" style="${inpCss}">${opt(inp.v[i])}</select></label>`).join("")}</div>` +
      `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:6px"><label style="display:grid;gap:2px"><span>Динамик урсгал q, мг/мс</span><input type="number" inputmode="decimal" step="0.01" data-h="q" value="${inp.q === "" ? "" : +inp.q}" style="${inpCss}"></label>` +
      `<label style="display:grid;gap:2px"><span>Үхсэн хугацаа t₀, мс</span><input type="number" inputmode="decimal" step="0.01" data-h="t" value="${inp.t === "" ? "" : +inp.t}" style="${inpCss}"></label></div>` +
      `<div style="margin-top:8px"><button type="button" class="lab-btn" data-act="rep"><span>Дүгнэлт шалгах</span></button></div></div>`;
    const box = X.ui(h), upd = (e) => { const t = e.target; if (!t || !t.dataset || !t.dataset.h) return; const k = t.dataset.h; if (k[0] === "v" && k.length === 2) inp.v[+k[1]] = t.value; else inp[k] = t.value; X.sync(); }; box.oninput = upd; box.onchange = upd;
  }
  function report() {
    const tf = trueFit(), uq = parseFloat(String(inp.q).replace(",", ".")), ut = parseFloat(String(inp.t).replace(",", "."));
    const tr = [0, 1, 2, 3].map(truth), NM = { ok: "тэнцсэн", cln: "цэвэрлэх", rep: "солих" }, okv = tr.map((v, i) => inp.v[i] === v);
    const eq = Math.abs(uq / tf.q - 1), et = Math.abs(ut - tf.t0);
    const sV = okv.filter(Boolean).length * 12.5, sQ = eq <= 0.03 ? 15 : eq <= 0.06 ? 7 : 0, sT = et <= 0.06 ? 15 : et <= 0.12 ? 7 : 0;
    const dyn14 = new Set(TESTS.filter((q) => q.k === "dyn" && Math.abs(q.U - 14) < 0.3 && Math.abs(q.dp - 3) < 0.05).map((q) => q.ti)).size, us = new Set(TESTS.filter((q) => q.k === "dyn").map((q) => q.U)).size;
    const sP = (st.used.has("leak") ? 5 : 0) + (st.used.has("stat") ? 5 : 0) + (dyn14 >= 4 ? 5 : 0) + (us >= 3 ? 5 : 0), sc = Math.round(sV + sQ + sT + sP);
    const why = IJ.map((q, i) => `№${i + 1}: <b>${NM[tr[i]]}</b> ${okv[i] ? "✓" : "✗"} (статик ${nf(devS(i), 1)} %, динамик 2.5 мс ${nf(devD(i), 1)} %, дусал ${nf(q.leak, 1)}/мин${q.cln ? ", цэвэрлэсэн" : ""})`).join("; ");
    X.result(`<b>Дүгнэлт:</b> ${why}. Шугаман шинж (14 В, 3 бар): q = <b>${nf(tf.q, 3)} мг/мс</b> (таны ${Number.isFinite(uq) ? uq : "—"} ${sQ === 15 ? "✓" : "✗"}), t₀ = <b>${nf(tf.t0, 3)} мс</b> (таны ${Number.isFinite(ut) ? ut : "—"} ${sT === 15 ? "✓" : "✗"}). ` +
      `Ажлын дараалал: битүүмжлэл ${st.used.has("leak") ? "✓" : "✗"}, статик ${st.used.has("stat") ? "✓" : "✗"}, 14 В-д ${dyn14} өөр t_i, ${us} өөр U. <b>Оноо: ${sc}/100</b> (шийдвэр ${sV}/50, шинж ${sQ + sT}/30, дараалал ${sP}/20).`);
    X.step(7);
  }

  /* ---- цацрагийн бөөмс ---- */
  const _d = [0, 0, 0];
  function sprayDir(q, i, r) {
    const y0 = ty(), sq = q.sq, spread = lerp(0.3, 1, sq); let al, be;
    if (y0.pat === 0) { al = y0.cone / 2 * D2R * (0.72 + 0.28 * r()) * spread; be = r() * TAU; }
    else if (y0.pat === 1) { const s = r() < 0.5 ? -1 : 1, a0 = y0.split / 2 * D2R * spread, j = y0.cone / 2 * D2R * Math.sqrt(r()); be = r() * TAU; const cx = Math.sin(a0) * s + Math.sin(j) * Math.cos(be), cz = Math.sin(j) * Math.sin(be); _d[0] = cz; _d[2] = cx; _d[1] = -Math.sqrt(Math.max(0.05, 1 - cx * cx - cz * cz)); return tiltD(q, sq); }
    else { const nj = sq < 0.8 ? 7 : 12, k = Math.floor(r() * nj), a0 = y0.cone / 2 * D2R * spread; be = k / 12 * TAU + (r() - 0.5) * 0.08; al = a0 + (r() - 0.5) * 0.04; }
    _d[0] = Math.sin(al) * Math.cos(be); _d[2] = Math.sin(al) * Math.sin(be); _d[1] = -Math.cos(al); return tiltD(q, sq);
  }
  function tiltD(q, sq) { const t = (1 - sq) * 0.32; _d[0] += Math.cos(q.tilt) * t; _d[2] += Math.sin(q.tilt) * t; const n = Math.hypot(_d[0], _d[1], _d[2]); _d[0] /= n; _d[1] /= n; _d[2] /= n; return _d; }
  const SR = rng(77);
  function emit(i, n) {
    const q = IJ[i], p = IP[i];
    for (let k = 0; k < n; k++) {
      const j = i * NPS + ring[i]; ring[i] = (ring[i] + 1) % NPS; const d = sprayDir(q, i, SR), v = 4.2 + 1.2 * SR();
      sp.P[j * 3] = p[0]; sp.P[j * 3 + 1] = p[1] - 0.02; sp.P[j * 3 + 2] = p[2]; VEL[j * 3] = d[0] * v; VEL[j * 3 + 1] = d[1] * v; VEL[j * 3 + 2] = d[2] * v; AGE[j] = 0;
    }
  }
  function stepSpray(dt) {
    for (let j = 0; j < NP; j++) {
      if (AGE[j] < 0) continue; AGE[j] += dt; const i = (j / NPS) | 0;
      VEL[j * 3 + 1] -= 3 * dt; sp.P[j * 3] += VEL[j * 3] * dt; sp.P[j * 3 + 1] += VEL[j * 3 + 1] * dt; sp.P[j * 3 + 2] += VEL[j * 3 + 2] * dt;
      const floor = st.loc ? 0.3 : YB + 0.06 + CYL[i].y + 0.02;
      if (sp.P[j * 3 + 1] < floor || AGE[j] > 1.4) { AGE[j] = -1; sp.P[j * 3 + 1] = -999; }
    }
    sp.upd();
  }

  const I = {
    title: "Бензиний инжекторын стенд: статик ба динамик урсгал, үхсэн хугацаа, цацалтын хэлбэр, түлшний засвар",
    goal: "Хөдөлгүүрээс авсан 4 инжекторыг стенд дээр <b>SAE J1832</b>-ын дарааллаар шалгах: <b>битүүмжлэл</b> (дусал/мин), <b>статик урсгал</b> (15 с), импульсийн өргөнөөр <b>динамик урсгал m(t_i)</b> → шугаман шинжийн налуу <b>q</b> ба <b>үхсэн хугацаа t₀</b>, тэжээлийн хүчдэлээс <b>t₀(U)</b>, осциллографаар нээх/хаах мөч, строб гэрлээр <b>цацалтын хэлбэр</b>; хэт авианаар цэвэрлэж давтан хэмжих; хөдөлгүүрт суурилуулахад <b>λ-контурын аддитив ба мультипликатив засвар</b>-ыг тооцож, инжектор бүрд шийдвэр гаргах.",
    kit: ["Инжекторын стенд: 4 хэмжих шилэн цилиндр (100 мл, 2 мл хуваарь), рейл, даралт тохируулагч, манометр 0–6 бар", "Инжекторын драйвер: t_i 0.5–20 мс, 5–100 Гц, импульсийн тоолуур, тэжээл 8–16 В", "Туршилтын шингэн: n-гептан (SAE J1832), Стоддард уусгагч эсвэл бензин", "Строб гэрэл, хамгаалалтын тунгалаг хаалт", "Хоёр сувгийн осциллограф (хүчдэл, гүйдлийн хавчуур)", "Хэт авианы ванн (40 кГц), эсрэг урсгалын холбогч", "OBD скан хэрэгсэл (STFT/LTFT, λ-зонд)"],
    theory: "<p><b>Урсгал:</b> хошууны эзлэхүүний урсгал Q<sub>v</sub> = C<sub>d</sub>A·√(2Δp/ρ) тул массын урсгал ṁ = ρQ<sub>v</sub> ∝ √(ρ·Δp). Нэрлэсэн статик урсгал Q<sub>0</sub> (n-гептан, 3.0 бар)-аас: q = Q<sub>0</sub>·√(ρ<sub>гептан</sub>ρ)·√(Δp/3)/60 мг/мс. Хэмжсэн эзлэхүүнээс масс m = ρ·V — шингэний нягтыг заавал засна.</p>" +
      "<p><b>Импульсийн шинж:</b> m = q·(t<sub>i</sub> − t<sub>0</sub>)·√(Δp/Δp<sub>0</sub>) (шугаман муж). Соленоидын гүйдэл i(t) = (U/R)(1 − e<sup>−t/τ</sup>), τ = L/R; зүү i ≥ I<sub>нээх</sub> үед хөдөлнө: t<sub>м</sub> = −τ·ln(1 − I<sub>нээх</sub>R/U), I<sub>нээх</sub> нь пүрш ба Δp·A<sub>суудал</sub> хүчнээс хамаарна. t<sub>0</sub> = t<sub>м</sub> + t<sub>өргөх</sub>/2 − t<sub>хаах</sub> − t<sub>буух</sub>/2 — U буурахад огцом өснө (8 В-д ≈ 2.2 мс, 14 В-д ≈ 0.85 мс). Богино импульст (t<sub>i</sub> ≲ 1.2 мс) зүү бүрэн өргөгдөхгүй — <b>баллистик муж</b>, шугаман бус.</p>" +
      "<p><b>Сорилын журам (SAE J1832):</b> битүүмжлэл — хаалттай инжектор даралт дор 60 с (≤ 1 дусал/мин); статик урсгал — бүрэн нээлттэй 15 с; динамик урсгал — N импульс × t<sub>i</sub>; инжекторуудын зөрүү ε<sub>i</sub> = (Q<sub>i</sub> − Q̄)/Q̄·100 % (≤ 2 % тохирсон иж бүрдэл, ≤ 5 % зөвшөөрөгдөх — сургалтын утга). t<sub>0</sub>-ыг хоёр аргаар: m(t<sub>i</sub>)-ийн шугаман тохируулгын x-тэнхлэгийн огтлол, эсвэл t<sub>0</sub> = t<sub>i</sub> − V<sub>дин</sub>/(N·Q<sub>ст</sub>). Ажлын мөчлөг t<sub>i</sub>·f ≤ 80–85 %.</p>" +
      "<p><b>λ-контурын засвар:</b> ECU t<sub>i</sub> = m<sub>зорилт</sub>·f<sub>мульт</sub>/q<sub>н</sub> + t<sub>0,н</sub>(U) + a<sub>адд</sub>. Урсгалын алдаа (бөглөрөл, даралт) нь бүх ачаалалд ижил хувиар → <b>мультипликатив</b> (f = q<sub>н</sub>/q̄); үхсэн хугацааны алдаа (наалдсан зүү) нь богино импульст (сул ажиллагаа) их → <b>аддитив</b> (a = t̄<sub>0</sub> − t<sub>0,н</sub>). Нэг λ-зонд дунджийг л харна: нэг инжектор −12 % бол засвар ≈ +3 % ч тухайн цилиндр λ ≈ 1.1 хэвээр — стенд дээр шалгах шалтгаан. Нийт засвар &gt; ±25 % → P0171/P0172 (сургалтын утга).</p>",
    safety: "n-гептан ба уусгагч маш шатамхай (асах цэг −4 °C): агааржуулалт, гал унтраагуур бэлэн, оч, задгай гал хориотой; цацалтыг зөвхөн хамгаалалтын хаалт хаалттай үед; инжекторыг салгахаас өмнө рейлийн даралтыг буулгана; нүдний шил, бээлий (арьсанд шингэнэ); хэт авианы ванн 50 °C хүртэл халдаг — гараа бүү хий; драйверийн утсанд 65 В-ын индукцийн оргил гардаг; хаягдал шингэнийг тусгай саванд цуглуулна.",
    steps: ["Даралтыг тохируулж битүүмжлэлийн сорил (60 с) хийх", "Статик урсгал (15 с) хэмжиж инжекторуудын зөрүүг тооцох", "Строб гэрлээр цацалтын хэлбэрийг шалгах", "14 В, 3.0 бар-т ≥ 4 өөр t_i-д динамик урсгал хэмжиж m(t_i)-ийг байгуулах", "≥ 3 өөр хүчдэлд хэмжиж t₀(U)-ийг тодорхойлох", "Хэт авианы цэвэрлэгээ хийж дахин хэмжих", "Хөдөлгүүрт суурилуулсан үеийн STFT/LTFT-ийг шалгах", "Инжектор бүрд шийдвэр гаргаж дүгнэлтээ шалгуулах"],
    params: [
      { k: "typ", n: "Инжекторын төрөл", opts: Object.entries(INJT).map(([k, v]) => [k, v.n]), v: "h4" },
      { k: "fl", n: "Туршилтын шингэн", opts: Object.entries(FLU).map(([k, v]) => [k, `${v.n}, ρ = ${v.rho}`]), v: "hep" },
      { k: "dp", n: "Түлшний даралт Δp", u: "бар", min: 2.0, max: 5.0, step: 0.1, v: 3.0 },
      { k: "ub", n: "Тэжээлийн хүчдэл U", u: "В", min: 8, max: 16, step: 0.5, v: 14 },
      { k: "ti", n: "Импульсийн өргөн t_i", u: "мс", min: 0.8, max: 15, step: 0.1, v: 2.5 },
      { k: "f", n: "Давтамж f (эргэлт = 120·f)", u: "Гц", min: 5, max: 100, step: 5, v: 25 },
      { k: "np", n: "Импульсийн тоо N", opts: [[500, "500"], [1000, "1000"], [2000, "2000"], [5000, "5000"]], v: 1000 },
      { k: "ch", n: "Осциллографын суваг (инжектор №)", min: 1, max: 4, step: 1, v: 1 },
      { k: "cv", n: "График", opts: [["mt", "m(t_i): импульсийн өргөн–масс"], ["dev", "Инжекторуудын зөрүү, %"], ["td", "Үхсэн хугацаа t₀(U)"]], v: "mt" },
    ],
    actions: [{ k: "leak", n: "Битүүмжлэл (60 с)", icon: "drop" }, { k: "stat", n: "Статик урсгал (15 с)", pri: true, icon: "timer" }, { k: "dyn", n: "Динамик урсгал (N импульс)", icon: "play" }, { k: "spray", n: "Строб: цацалт харах", icon: "eye" },
      { k: "clean", n: "Хэт авианы цэвэрлэгээ", icon: "zap" }, { k: "eng", n: "Хөдөлгүүрт шалгах (λ)", icon: "bolt" }, { k: "check", n: "Дүгнэлт шалгах", icon: "check" }, { k: "new", n: "Өөр иж бүрдэл", icon: "shuffle" }],
    chart: { x: "t_i, мс", y: "m, мг/импульс", type: "both", series: [{ n: "№1" }] },
    cols: ["Сорил", "t_i, мс", "f, Гц", "Δp, бар", "U, В", "N / хугацаа", "№1", "№2", "№3", "№4", "Зөрүү max, %", "Тэмдэглэл (мл, дусал/мин эсвэл λ)"],
    view: { pos: [0.6, 6.9, 16.0], target: [0, 3.5, 0] },
    reset() {
      gen(); TESTS.length = 0; Object.assign(st, { job: null, spray: false, loc: 0, mv: 0, eng: null, used: new Set() }); inp = { v: ["", "", "", ""], q: "", t: "" };
      drain(); IP.forEach((p, i) => { p[0] = XS[i]; p[1] = YTIP; p[2] = ZC; }); placeInj(); AGE.fill(-1); sp.P.fill(-999); sp.upd(); bub.P.fill(-999); bub.upd();
      sprayOff(); X.result(null); oscK = ctlK = trK = ""; form(); setChart(); drawCtl(); drawOsc(); drawTrim(0);
    },
    onParam(k) {
      if (k === "cv" || k === "dp" || k === "fl" || k === "ub") setChart();
      if (k === "typ") { X.note(`Төрөл солигдлоо: ${ty().n} — өмнөх хэмжилтүүд өөр төрлийнх`); setChart(); }
      if (k === "ub") { const ok = IJ.every((q) => timOf(q, +P.ub, +P.dp)); if (!ok) X.note(`${P.ub} В-д зарим инжектор нээгдэхгүй (гүйдэл I_нээх-д хүрэхгүй)`, true); }
    },
    onAction(k) {
      if (k === "leak" || k === "stat" || k === "dyn") startJob(k);
      else if (k === "spray") { if (st.job || st.loc) return X.note("Сорил явж байна", true); st.spray = !st.spray; st.sprayT = 0; X.act("spray", { on: st.spray, n: st.spray ? "Строб унтраах" : "Строб: цацалт харах" }); }
      else if (k === "clean") cleanJob();
      else if (k === "eng") engCheck();
      else if (k === "check" || k === "rep") report();
      else if (k === "new") { if (st.job) return X.note("Сорил явж байна", true); seed = newSeed(); I.reset(); X.clearRows(); X.note("Шинэ иж бүрдэл: өөр 4 инжектор (нуугдмал гэмтэлтэй)"); }
    },
    tick(dt0, t) {
      const dt = Math.min(dt0, 0.05), j = st.job;
      gP.set(gP.v + ((st.loc ? 0 : +P.dp) - gP.v) * (1 - Math.exp(-dt / 0.25)));
      const open = OPEN; open.fill(0); let rate = LOW ? 320 : 700;
      if (j) {
        j.t += dt; const pr = clamp(j.t / j.dur, 0, 1);
        if (j.k === "stat") open.fill(1);
        else if (j.k === "dyn") { st.vis = (st.vis + dt * Math.min(6, j.f / 4)) % 1; const duty = clamp(j.ti * j.f / 1000, 0.08, 0.9); open.fill(st.vis < duty ? 1 : 0); }
        if (j.k === "stat" || j.k === "dyn") for (let i = 0; i < 4; i++) { st.vol[i] = Math.min(100, j.V[i] * pr); CYL[i].setLevel(st.vol[i] / 100); }
        if (j.k === "leak") for (let i = 0; i < 4; i++) { const d = DR[i]; if (!d.fall && d.n < j.V[i] && j.t >= d.next) { d.fall = true; d.y = 0; d.v = 0; } }
        if (j.k === "clean") {
          const a = j.t < 1 ? ease01(j.t) : j.t > j.dur - 1 ? ease01(j.dur - j.t) : 1; st.loc = j.t < j.dur - 0.05 ? 1 : 0; st.mv = a;
          for (let i = 0; i < 4; i++) { IP[i][0] = lerp(XS[i], BX[i], a); IP[i][1] = lerp(YTIP, BY, a) + Math.sin(Math.PI * a) * 2.2; IP[i][2] = lerp(ZC, BZ, a); } placeInj();
          if (a > 0.98) { open.fill(Math.sin(t * 9) > 0.4 ? 1 : 0); rate = LOW ? 120 : 260; }
        }
        if (j.t >= j.dur) { if (j.k === "clean") { st.job = null; st.loc = 0; IP.forEach((p, i) => { p[0] = XS[i]; p[1] = YTIP; p[2] = ZC; }); placeInj(); cleanAll(); X.row(["Хэт авианы цэвэрлэгээ", "—", "—", "—", "—", "10 мин", "—", "—", "—", "—", "—", "40 кГц, 50 °C + эсрэг урсгал; шүүр, O-цагираг сольсон"]); st.used.add("clean"); X.step(5); oscK = ""; drawOsc(); } else finishJob(); }
      } else if (st.spray) { st.sprayT += dt; st.vis = (st.vis + dt * 2.2) % 1; const duty = clamp(P.ti * P.f / 1000, 0.12, 0.9); open.fill(st.vis < duty ? 1 : 0); if (st.sprayT > 2) X.step(2); }
      for (let i = 0; i < 4; i++) if (open[i]) emit(i, Math.max(1, Math.round(rate * dt * (st.loc ? 0.5 : 1) * (IJ[i].sq < 0.7 ? 0.7 : 1))));
      stepSpray(dt);
      strM.emissiveIntensity = st.spray && !j ? (st.vis < 0.12 ? 2.2 : 0.15) : 0;
      // дусал (битүүмжлэлийн сорил): хошуун дээр томорч, унана
      for (let i = 0; i < 4; i++) {
        const d = DR[i], p = IP[i];
        if (j && j.k === "leak" && d.n < j.V[i] && !d.fall) d.s = Math.min(0.055, d.s + dt * 0.05); else if (!d.fall) d.s = Math.max(0, d.s - dt * 0.2);
        if (d.fall) { d.v += 25 * dt; d.y += d.v * dt; if (p[1] - 0.06 - d.y < YB + 0.06 + CYL[i].y) { d.fall = false; d.n++; d.s = 0; if (j) d.next = j.t + j.dur / (j.V[i] + 0.5) * 0.9; } }
        drops.setMatrixAt(i, M4T(p[0], p[1] - 0.06 - d.s - (d.fall ? d.y : 0), p[2], 0, 0, 0, Math.max(1e-4, d.s), Math.max(1e-4, d.s * 1.3), Math.max(1e-4, d.s)));
      }
      drops.instanceMatrix.needsUpdate = true;
      // хэт авианы бөмбөлөг
      const cln = j && j.k === "clean" && st.mv > 0.98;
      for (let k = 0; k < bub.n; k++) { if (!cln) { bub.P[k * 3 + 1] = -999; continue; } let y = bub.P[k * 3 + 1]; if (y < 0.2 || y > 0.92) { bub.P[k * 3] = 4.0 + SR() * 1.9; bub.P[k * 3 + 2] = BZ - 0.5 + SR(); y = 0.25 + SR() * 0.6; } bub.P[k * 3 + 1] = y + dt * (0.4 + 0.6 * SR()); }
      bub.upd();
      if (g10(dt)) { drawCtl(); drawOsc(); setL(lbl, j ? { leak: "Битүүмжлэлийн сорил", stat: "Статик урсгал", dyn: "Динамик урсгал", clean: "Хэт авианы цэвэрлэгээ" }[j.k] : st.spray ? "Строб: цацалт" : "Бэлэн"); }
      if (st.eng && g5(dt)) drawTrim(t);
    },
    read() {
      const U = +P.ub, dp = +P.dp, t0 = injTiming(ty(), U, dp, 0), duty = P.ti * P.f / 10, rh = rho();
      return [["Түлшний даралт Δp", nf(gP.v, 2), "бар"], ["Тэжээл U", nf(U, 1), "В"], ["Ажлын мөчлөг t_i·f", nf(duty, 1), "%"], ["Эквивалент эргэлт 120·f", String(120 * P.f), "эрг/мин"],
        ["Нэрлэсэн q (шинэ, одоогийн Δp, ρ)", nf(ty().q0 * Math.sqrt(0.684 * rh * dp / 3) / 60, 3), "мг/мс"], ["t₀ (шинэ инжектор)", t0 ? nf(t0.t0, 3) : "нээгдэхгүй", "мс"],
        ["Цилиндр V₁…V₄", st.vol.map((v) => nf(v, 1)).join(" / "), "мл"], ["Шингэний нягт ρ", nf(rh, 3), "г/см³"], ["Хэмжилт", st.job ? `явж байна ${nf(100 * st.job.t / st.job.dur, 0)} %` : `${TESTS.length} бүртгэл`],
        ["Цэвэрлэгээ", ncln ? `${ncln} удаа` : "хийгээгүй"], ["LTFT мульт. / адд.", st.eng ? `${nf((st.eng.fM - 1) * 100, 1)} % / ${nf(st.eng.aA, 3)} мс` : "—"]];
    },
    busy: () => !!st.job || st.spray,
    snap: () => ({ seed, ncln, tests: TESTS.map((q) => [q.k === "stat" ? 0 : q.k === "dyn" ? 1 : 2, q.ti ?? 0, q.f ?? 0, q.dp, q.U ?? 0, q.N ?? 0, q.fl || "", q.rh ?? 0, ...q.V]), used: [...st.used], inp }),
    load(s) {
      if (!s) return;
      if (s.seed >>> 0 && s.seed >>> 0 !== seed) { seed = s.seed >>> 0; gen(); }
      const nc = clamp(+s.ncln || 0, 0, 20); if (nc !== ncln) { gen(); for (let k = 0; k < nc; k++) cleanAll(); }
      if (Array.isArray(s.tests)) { TESTS.length = 0; for (const a of s.tests.slice(-60)) if (Array.isArray(a) && a.length >= 12) { const k = ["stat", "dyn", "leak"][+a[0]] || "stat"; TESTS.push({ k, ti: +a[1], f: +a[2], dp: +a[3], U: +a[4], N: +a[5], fl: FLU[a[6]] ? a[6] : "hep", rh: +a[7] || 0.684, V: a.slice(8, 12).map((v) => +v || 0) }); } }
      st.used = new Set(Array.isArray(s.used) ? s.used.map(String) : []);
      gP.set(st.loc ? 0 : +P.dp); // манометр гөлгөрч хүрдэг (τ 0.25 с) — хамтрагчид тогтсон утгаар нь
      if (s.inp && typeof s.inp === "object") { if (Array.isArray(s.inp.v)) inp.v = [0, 1, 2, 3].map((i) => ["ok", "cln", "rep"].includes(s.inp.v[i]) ? s.inp.v[i] : ""); inp.q = s.inp.q == null ? "" : String(s.inp.q).slice(0, 12); inp.t = s.inp.t == null ? "" : String(s.inp.t).slice(0, 12); }
      oscK = ""; form(); setChart(); drawOsc();
    },
    dispose() {},
  };
  return I;
};
const ease01 = (u) => sstep(clamp(u, 0, 1));

/* ======================= cool — хөргөлтийн систем ======================= */
// этиленгликол–усны хольц (g — эзлэхүүний %): ρc_p, Ж/(л·К); усны моль хувь (Рауль); ханасан уурын даралт (Антуан, бар); хөлдөх цэг (ASTM D3306-ын хүснэгтээр)
const RHOCP = (g) => (1 + 0.0015 * g) * (4180 - 13.5 * g);
const xWater = (g) => { const nw = (100 - g) / 18.015, ng = g * 1.113 / 62.07; return nw / (nw + ng); };
const psatW = (T) => 0.00133322 * 10 ** (T < 99 ? 8.07131 - 1730.63 / (233.426 + T) : 8.14019 - 1810.94 / (244.485 + T));
function tBoil(pa, xw) { let a = 20, b = 220; for (let k = 0; k < 26; k++) { const m = (a + b) / 2; if (xw * psatW(m) < pa) a = m; else b = m; } return (a + b) / 2; }
const FZ = [[0, 0], [10, -3.4], [20, -7.9], [30, -14.4], [40, -22.3], [50, -33.8], [60, -48.3], [70, -51]];
const tFreeze = (g) => { for (let i = 1; i < FZ.length; i++) if (g <= FZ[i][0]) return lerp(FZ[i - 1][1], FZ[i][1], (g - FZ[i - 1][0]) / (FZ[i][0] - FZ[i - 1][0])); return -51; };
// ε–NTU: хөндлөн урсгал, хоёр шингэн холилдоогүй (ойролцоо томьёо, Incropera)
function epsXU(ntu, cr) { if (!(ntu > 0)) return 0; if (cr < 1e-3) return 1 - Math.exp(-ntu); return 1 - Math.exp(ntu ** 0.22 / cr * (Math.exp(-cr * ntu ** 0.78) - 1)); }
const lin = (v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const COOLF = { none: "Гэмтэлгүй", tsc: "Термостат хаалттай гацсан", tso: "Термостат нээлттэй гацсан", rad: "Радиатор дотроо бөглөрсөн (хаг, зэв)", air: "Системд агаар орсон (агаарын түгжрэл)", fan: "Цахилгаан сэнс ажиллахгүй (реле/мотор)", cap: "Тагны даралтын хавхлага барихгүй" };

SYS.cool = (X) => {
  const P = X.p, LOW = isLow(), NC = 12, NR = 10, NST = LOW ? 120 : 300;
  let seed = newSeed(), HF = "tsc", toff = 0, capK = 1;
  const BLK = new Uint8Array(NC + 1);
  const S = { run: false, frozen: false, t: 0, Te: 20, Tw: 20, x: 0, xe: 0, fan: 0, fanReq: 0, ma: 1, Tt: 20, lost: 0, Tro: 20, Q: 0, Qr: 0, Qb: 0, Qh: 0, dp: 0, Qrad: 0, Qhe: 0, Qc: 0, Pe: 0, eps: 0, ntu: 0, cr: 0, p: 0, pabs: 1.013, Tb: 108, boil: 0, vent: 0, Tho: 20, Tcab: 20, Tai: 20, va: 0.12, airF: 0, hot: 20, opened: false, fanOn: false, fanCyc: 0 };
  const flt = () => P.flt === "hid" ? HF : P.flt;
  function gen() { const r = rng(seed); HF = ["tsc", "tso", "rad", "air", "fan", "cap"][Math.floor(r() * 6)]; toff = (r() - 0.5) * 2; BLK.fill(0); for (let i = 0; i <= NC; i++) if (r() < 0.42) BLK[i] = 1; capK = 1 + 0.03 * r.g(); }

  /* ---- физик: нэг алхам h (с) ---- */
  function phys(h) {
    const f = flt(), g = +P.gly, rc = RHOCP(g), n = S.run ? +P.n : 0, ld = S.run ? +P.load / 100 : 0, ta = +P.ta, v = +P.v, pa = +P.pa;
    S.t += h;
    const Mx = 200 * (1 - 0.25 * ((n - 3500) / 3500) ** 2); S.Pe = ld * Mx * TAU * n / 60000;
    S.Qc = S.run ? (2.5 + 1.2 * n / 1000 + 0.5 * S.Pe) * 1000 : 0;                                             // хөргөлтөд орох дулаан, Вт
    S.airF = clamp((f === "air" ? 0.45 : 0) + clamp((S.lost - 0.6) / 1.5, 0, 0.6), 0, 0.8);
    // лав термостат: лавын T (τ = 15 с), «тоглоом» гистерезис 3 К; агаарын түгжрэлд лав хийнд байна (дулаан муу дамжина)
    S.Tw += (S.Te - 6 * S.airF - S.Tw) * (1 - Math.exp(-h / 15));
    const To = 88 + toff; S.x = clamp(S.x, clamp((S.Tw - To) / 14, 0, 1), clamp((S.Tw - To + 3) / 14, 0, 1));
    let x = S.x; if (f === "tsc") x = Math.min(x, 0.02); else if (f === "tso") x = Math.max(x, 0.45); S.xe = x;
    // насос (H = H₀(n/3000)² − k·Q²) ба зэрэгцээ гурван салаа: радиатор, тойруу (хос хавхлагат термостат), халаагуур
    const np = n / 3000, H0 = np * np * (1 - S.airF) * (1 + 0.3 * S.airF * Math.sin(S.t * 1.7) * Math.sin(S.t * 0.43));
    const Gr = 1.6 * Math.max(x, 0.005) * (f === "rad" ? 0.35 : 1), Gb = 0.8 * (1 - 0.85 * x), Gh = (P.heat ? 0.35 : 0.04) * (1 - 0.8 * S.airF), G = Gr + Gb + Gh;
    S.Q = n > 0 ? G * Math.sqrt(Math.max(0, H0) / (1 + 0.25 * G * G)) : 0; S.dp = S.Q > 0 ? (S.Q / G) ** 2 : 0;
    S.Qr = S.Q * Gr / G; S.Qb = S.Q * Gb / G; S.Qh = S.Q * Gh / G;
    // радиатор: агаарын урсгал (хурдны 12 %, сэнс), ε–NTU
    S.va = Math.hypot(Math.max(0.12, 0.12 * v / 3.6), S.fan === 2 ? 3.6 : S.fan === 1 ? 2.2 : 0);
    S.Tai = ta + (S.run ? 10 * Math.exp(-v / 12) : 0);
    const Ca = 365 * S.va, Cc = rc * S.Qr, hA = 3000 * (S.va / 5) ** 0.6, hC = 4500 * (Math.max(S.Qr, 1e-4) / 1.2) ** 0.8 * (f === "rad" ? 0.55 : 1), UA = 1 / (1 / hA + 1 / hC), Cmin = Math.min(Ca, Cc);
    if (Cmin > 0.5) { S.ntu = UA / Cmin; S.cr = Cmin / Math.max(Ca, Cc); S.eps = epsXU(S.ntu, S.cr); S.Qrad = S.eps * Cmin * (S.Te - S.Tai); S.Tro = S.Te - S.Qrad / Cc; }
    else { S.Qrad = 0; S.eps = 0; S.ntu = 0; S.Tro = S.Te; }
    // салоны халаагуур
    const Chc = rc * S.Qh, Cha = P.heat && S.run ? 70 : 6, Cm = Math.min(Chc, Cha);
    S.Qhe = Cm > 0.5 ? 0.8 * Cm * (S.Te - ta) : 0; S.Tho = Chc > 0.5 ? S.Te - S.Qhe / Chc : S.Te; S.Tcab = ta + S.Qhe / Cha;
    // хөдөлгүүрийн энергийн тэнцэл
    const Ce = 60000 + 3.2 * rc, Ue = 6 + 0.35 * v;
    S.Te += h * (S.Qc - S.Qrad - S.Qhe - Ue * (S.Te - ta)) / Ce;
    S.Tt += (ta + 0.75 * (S.Te - ta) - S.Tt) * (1 - Math.exp(-h / 120));
    // өргөсөх сав: агаарын хий (ma — масс харьцаа) шахагдана + уурын хэсэгчилсэн даралт; таг Δp > p_таг үед гаргана, вакуум хавхлага
    const xw = xWater(g), dV = 7 * 5.5e-4 * (0.65 * S.Te + 0.35 * S.Tro - 20), Va = Math.max(0.15, 1.2 - dV + S.lost);
    const pv = xw * psatW(S.Tt), pair = S.ma * Math.max(0.05, pa - xw * psatW(20)) * 1.2 / Va * (S.Tt + 273.15) / 293.15;
    S.hot = S.Te + 4 + 0.08 * S.Pe;
    let pabs = pair + pv + 0.35 * S.boil; const capP = f === "cap" ? 0.08 : +P.cap * capK;
    S.vent = Math.max(0, S.vent - h * 0.5);
    if (pabs - pa > capP) { const ex = pabs - pa - capP; S.ma *= Math.max(0.02, pair - ex) / Math.max(pair, 1e-3); S.vent = Math.min(1, S.vent + ex * 4 + S.boil * h); if (S.boil > 0) S.lost += 0.004 * S.boil * h; pabs = pa + capP; }
    else if (pabs < pa - 0.08) { S.ma *= (pair + pa - 0.08 - pabs) / Math.max(pair, 1e-3); pabs = pa - 0.08; }
    S.pabs = pabs; S.p = pabs - pa;
    S.Tb = tBoil(pabs + 0.2 * S.dp, xw); S.boil = S.run || S.Te > 90 ? clamp((S.hot - S.Tb) / 6, 0, 1) : 0;
    // ECU-ийн сэнс: 98 °C асаана, 103 °C өндөр хурд, 99 / 93 °C буулгана
    let fr = S.fanReq; if (S.Te >= 103) fr = 2; else if (S.Te >= 98 && fr === 0) fr = 1; if (fr === 2 && S.Te < 99) fr = 1; if (fr >= 1 && S.Te < 93) fr = 0;
    S.fanReq = fr; S.fan = f === "fan" ? 0 : fr;
  }
  const lift = () => S.xe * 8;
  function soak() { const ta = +P.ta; Object.assign(S, { Te: ta, Tw: ta, Tt: ta, Tro: ta, x: 0, xe: 0, ma: 1, lost: 0, boil: 0, vent: 0, fanReq: 0, fan: 0, p: 0 }); HT.fill(ta); S.frozen = ta < tFreeze(+P.gly); }

  /* ---- 3D: сургалтын самбар ---- */
  X.add(X.box(15.6, 5.9, 0.12, "#e2e8f0", { r: 0.8 }), 0, 0, -1.62);
  X.add(X.box(15.7, 0.12, 0.5, "#94a3b8", { m: 0.3 }), 0, 5.9, -1.45);
  const EX = -1.7, EZ = -0.65, PX = 0.35, PY = 1.6, PZ = -0.35, TX = 0.35, TY = 3.55, TZ = -0.35, RX = 4.0, RW = 2.8, RH = 2.8, RY0 = 0.95, RZ = -0.35, KX = 6.75, KY = 3.3, KZ = -0.5, HX = -5.5, HZ = -0.75;
  X.add(X.box(2.0, 1.15, 1.0, "#475569", { m: 0.4 }), EX, 0, EZ);
  X.tag(X.add(X.rbox(2.9, 2.0, 1.4, 0.1, "#6b7280", { m: 0.55, r: 0.45 }), EX, 1.15, EZ), "Хөдөлгүүрийн блок: усан хүрэм; дулааны багтаамж C ≈ 60 кЖ/К + шингэн (нэг зангилаат загвар)");
  X.add(X.rbox(3.0, 0.7, 1.45, 0.08, "#9ca3af", { m: 0.6, r: 0.35 }), EX, 3.15, EZ);
  X.add(X.rbox(2.6, 0.38, 1.15, 0.1, "#b91c1c", { r: 0.4 }), EX, 3.85, EZ);
  const [jcv, jc] = canvas(256, 160); jc.fillStyle = "#ffffff"; jc.fillRect(0, 0, 256, 160); jc.strokeStyle = "#475569"; jc.lineWidth = 6;
  for (let k = 0; k < 4; k++) { jc.beginPath(); jc.arc(38 + k * 60, 80, 26, 0, TAU); jc.stroke(); } jc.lineWidth = 2; for (let y = 10; y < 160; y += 18) { jc.beginPath(); jc.moveTo(0, y); jc.lineTo(256, y + 6); jc.stroke(); }
  const winM = basic(X, { map: ctex(jcv) }), win = X.add(new T.Mesh(new T.PlaneGeometry(2.3, 1.45), winM), EX, 2.2, EZ + 0.715); X.tag(win, "Усан хүрмийн тунгалаг цонх: өнгө — шингэний температур (хөх → ногоон → улаан)");
  const vol = X.add(new T.Mesh(cylG(0.46, 0.34, 28, "z"), own(X, "#e0f2fe", { op: 0.3, r: 0.1 })), PX, PY, PZ); vol.renderOrder = 3;
  X.tag(vol, "Төвөөс зугтах насос (тунгалаг корпус): H ∝ n², ажлын цэг — системийн муруйтай огтлолцол");
  const imp = X.add(new T.Mesh(mergeG([[cylG(0.09, 0.3, 14, "z"), null], ...[0, 1, 2, 3, 4, 5].map((k) => [new T.BoxGeometry(0.34, 0.05, 0.24), M4(Math.cos(k * TAU / 6) * 0.2, Math.sin(k * TAU / 6) * 0.2, 0, 0, 0, k * TAU / 6 + 0.5)])]), X.mat("#f59e0b", { m: 0.4, r: 0.4 })), PX, PY, PZ);
  const pul = X.add(new T.Mesh(mergeG([[cylG(0.32, 0.1, 26, "z"), null], [new T.BoxGeometry(0.5, 0.06, 0.11), null]]), X.mat("#1f2937", { m: 0.5, r: 0.4 })), PX, PY, PZ + 0.3);
  const thH = X.add(new T.Mesh(cylG(0.32, 0.95, 24, "x"), own(X, "#e0f2fe", { op: 0.28, r: 0.1 })), TX, TY, TZ); thH.renderOrder = 3;
  X.tag(thH, "Лав термостат (тунгалаг корпус): T_нээх ≈ 88 °C, бүрэн 102 °C, өргөлт 8 мм; хос хавхлага — тойруу шугамыг хаана");
  X.add(new T.Mesh(new T.TorusGeometry(0.22, 0.03, 8, 24).rotateY(Math.PI / 2), X.mat("#94a3b8", { m: 0.8, r: 0.3 })), TX + 0.08, TY, TZ);
  const tDisc = X.add(new T.Mesh(mergeG([[cylG(0.21, 0.04, 22, "x"), null], [cylG(0.08, 0.3, 14, "x"), M4(-0.17, 0, 0)]]), X.mat("#b45309", { m: 0.6, r: 0.35 })), TX + 0.05, TY, TZ);
  const spr = X.add(new T.Mesh(helixG(0.13, 0.5, 5, 0.014).rotateZ(-Math.PI / 2), X.mat("#cbd5e1", { m: 0.85, r: 0.3 })), TX - 0.45, TY, TZ);
  // радиатор: доош урсгалтай, хөндлөн урсгалын цөм — оройн өнгө (vertex color) T-ийн тархалт, хоолойн/хавтасны текстур
  const [fcv, fc] = canvas(256, 256); fc.fillStyle = "#ffffff"; fc.fillRect(0, 0, 256, 256); fc.strokeStyle = "rgba(15,23,42,0.55)"; fc.lineWidth = 5; for (let i = 0; i <= NC; i++) { const x = 4 + i * 248 / NC; fc.beginPath(); fc.moveTo(x, 0); fc.lineTo(x, 256); fc.stroke(); }
  fc.lineWidth = 1; fc.strokeStyle = "rgba(15,23,42,0.25)"; for (let y = 2; y < 256; y += 5) { fc.beginPath(); fc.moveTo(0, y); fc.lineTo(256, y + 2); fc.stroke(); }
  const rg = new T.PlaneGeometry(RW, RH, NC, NR), RCOL = new Float32Array((NC + 1) * (NR + 1) * 3).fill(0.5); rg.setAttribute("color", new T.BufferAttribute(RCOL, 3));
  const core = X.add(new T.Mesh(rg, basic(X, { map: ctex(fcv), vc: true, op: 0.86, side: true })), RX, RY0 + RH / 2, RZ); core.renderOrder = 2;
  X.tag(core, "Радиаторын цөм (хөндлөн урсгал, хоёул холилдоогүй): өнгө — хоолой доторх шингэний T; хүйтэн босоо судал — бөглөрсөн хоолой");
  X.add(X.rbox(3.05, 0.38, 0.5, 0.06, "#1f2937", { r: 0.5 }), RX, RY0 + RH, RZ); X.add(X.rbox(3.05, 0.38, 0.5, 0.06, "#1f2937", { r: 0.5 }), RX, RY0 - 0.38, RZ);
  [-1, 1].forEach((s) => { X.add(X.box(0.1, RH, 0.42, "#374151", { m: 0.4 }), RX + s * 1.45, RY0, RZ); X.add(X.box(0.2, RY0 - 0.38, 0.6, "#475569"), RX + s * 1.2, 0, RZ); });
  X.add(new T.Mesh(new T.TorusGeometry(1.18, 0.07, 10, 40), X.mat("#111827", { r: 0.6 })), RX, RY0 + RH / 2, RZ - 0.5);
  const bl = new T.BoxGeometry(0.26, 0.9, 0.03); bl.rotateY(0.45); bl.translate(0, 0.6, 0);
  const fanM = X.add(new T.Mesh(mergeG([[cylG(0.17, 0.14, 16, "z"), null], ...[0, 1, 2, 3, 4, 5, 6].map((k) => [bl.clone(), M4(0, 0, 0, 0, 0, k * TAU / 7)])]), X.mat("#1e293b", { r: 0.55 })), RX, RY0 + RH / 2, RZ - 0.5); bl.dispose();
  X.tag(fanM, "Цахилгаан сэнс (ECU-ийн реле): 98 °C-т нам, 103 °C-т өндөр хурд; зогсонги үед агаарын урсгалын гол эх үүсвэр");
  X.add(X.cyl(0.22, 0.22, 0.35, "#334155", { m: 0.5 }), RX, RY0 + RH / 2, RZ - 0.95).rotation.x = Math.PI / 2;
  // өргөсөх сав, таг
  const tank = X.add(X.rbox(1.0, 1.05, 0.7, 0.1, own(X, "#f8fafc", { op: 0.3, r: 0.1 })), KX, KY, KZ); tank.renderOrder = 3;
  const tg = new T.BoxGeometry(0.88, 1, 0.58); tg.translate(0, 0.5, 0); const tLiq = X.add(new T.Mesh(tg, own(X, "#4ade80", { op: 0.62, r: 0.2 })), KX, KY + 0.04, KZ); tLiq.renderOrder = 2;
  X.tag(tank, "Өргөсөх (даралтын) сав: шингэний тэлэлт энд орж, агаарын дэрийг шахна → системийн даралт");
  const capM = X.add(X.cyl(0.21, 0.21, 0.22, "#facc15", { r: 0.4 }), KX, KY + 1.05, KZ); X.tag(capM, "Даралтын таг: Δp > p_таг үед гаргах хавхлага нээгдэнэ; хөрөхөд вакуум хавхлага агаар оруулна. ХАЛУУН ҮЕД БҮҮ НЭЭ!");
  const mx = X.text("MAX", { w: 0.4, size: 48, color: "#111827", bg: "#fef9c3" }); X.add(mx, KX + 0.25, KY + 0.75, KZ + 0.37); const mn = X.text("MIN", { w: 0.4, size: 48, color: "#111827", bg: "#fef9c3" }); X.add(mn, KX + 0.25, KY + 0.3, KZ + 0.37);
  // салоны халаагуур
  X.add(X.box(1.2, 0.9, 0.7, "#475569"), HX, 0, HZ); X.add(X.rbox(1.9, 1.6, 0.8, 0.08, "#334155", { r: 0.5 }), HX, 0.9, HZ - 0.1);
  const hcM = basic(X, { map: ctex(fcv) }), hcore = X.add(new T.Mesh(new T.PlaneGeometry(1.4, 1.15), hcM), HX, 1.7, HZ + 0.31); X.tag(hcore, "Салоны халаагуурын цөм: хөдөлгүүрийн шингэнээс дулаан авч салоны агаарыг халаана (өвөл хөдөлгүүрийг хөргөнө!)");
  const ventM = basic(X, { c: "#94a3b8" }); X.add(new T.Mesh(new T.PlaneGeometry(1.6, 0.25), ventM), HX, 2.62, HZ + 0.31);
  X.add(X.cyl(0.3, 0.3, 0.5, "#1f2937", { m: 0.4 }), HX - 1.15, 1.4, HZ).rotation.z = Math.PI / 2;
  // хоолойнууд (урсгалтай shader, өнгө — T): 0 дээд, 1 доод, 2 тойруу, 3 халаагуур орох, 4 халаагуур буцах, 5 агаар гаргах, 6 статик шугам
  const HS = [
    [[[TX + 0.48, TY, TZ], [1.4, 3.75, -0.2], [2.1, 3.95, -0.25], [2.5, 3.94, RZ]], 0.11, "Дээд хоолой: хөдөлгүүр → термостат → радиатор (халуун)"],
    [[[2.5, 0.76, RZ], [1.8, 0.62, -0.05], [1.0, 0.75, 0.05], [0.6, 1.0, -0.1], [PX, 1.16, PZ]], 0.11, "Доод хоолой: радиатор → насосын сорох тал (хөргөгдсөн)"],
    [[[TX, TY - 0.33, TZ], [TX + 0.14, 2.7, TZ + 0.12], [PX + 0.05, PY + 0.47, PZ]], 0.07, "Тойруу шугам: термостат хаалттай үед шингэн радиаторыг тойрно"],
    [[[EX - 1.5, 3.45, EZ], [-3.9, 3.6, -0.5], [-4.4, 3.0, -0.6], [-4.7, 2.3, HZ]], 0.07, "Халаагуур руу (халуун)"],
    [[[-4.6, 1.1, HZ + 0.2], [-4.0, 0.5, 0.2], [-1.7, 0.35, 0.65], [-0.2, 0.6, 0.35], [0.15, 1.12, -0.2]], 0.07, "Халаагуураас буцах"],
    [[[RX + 1.5, 4.0, RZ], [5.95, 4.45, -0.4], [KX - 0.5, 4.1, KZ]], 0.04, "Агаар гаргах шугам: радиатор → өргөсөх сав"],
    [[[KX, KY, KZ], [KX, 2.0, KZ + 0.1], [6.1, 0.6, -0.2], [RX + 1.5, 0.76, RZ]], 0.05, "Статик (нөхөх) шугам: сав → насосын сорох тал"],
  ].map(([pts, r, nm]) => { const m = flowMat("#3b82f6", 6, 0.88), me = X.add(new T.Mesh(tubeG(pts, r, 48, 10), m)); me.renderOrder = 4; X.tag(me, nm); return m; });
  const HT = new Float32Array(HS.length).fill(20);
  // багажууд, дэлгэц
  const gT = gauge(X, { r: 0.42, min: 40, max: 130, step: 10, unit: "°C", sub: "шингэний T", zones: [[110, 130, "#fca5a5"], [85, 100, "#86efac"]] }); X.add(gT.g, -3.25, 4.95, -1.45); X.tag(gT.g, "Шингэний температур (хөдөлгүүрийн гаралт)");
  const gP = gauge(X, { r: 0.42, min: 0, max: 2, step: 0.5, unit: "бар", sub: "илүүдэл даралт" }); X.add(gP.g, 5.55, 5.1, -1.45); X.tag(gP.g, "Системийн илүүдэл даралт (өргөсөх сав)");
  const scr = X.screen(3.6, 1.95, { px: 760, bg: "#0b1220" }); X.add(scr.mesh, HX, 4.3, -1.53); X.tag(scr.mesh, "ECU / хэмжилтийн дэлгэц");
  // термостатын ванн, тагны сорил
  const BX = -3.6, BZ = 1.8, CX = 5.6, CZ = 1.75;
  X.tag(X.add(X.rbox(1.5, 0.3, 1.3, 0.05, "#334155", { r: 0.4 }), BX, 0, BZ), "Халаагууртай ванн: термостатын нээгдэх T ба өргөлтийг хэмжинэ");
  const bath = X.vessel("beaker", { r: 0.52, h: 1.25, color: "#bae6fd", level: 0.78, op: 0.4 }); X.add(bath.g, BX, 0.3, BZ);
  const bTh = X.add(new T.Mesh(mergeG([[cylG(0.075, 0.26, 12), null], [new T.TorusGeometry(0.16, 0.025, 8, 20).rotateX(Math.PI / 2), M4(0, 0.3, 0)]]), X.mat("#b45309", { m: 0.6, r: 0.35 })), BX - 0.08, 0.55, BZ);
  const bDisc = X.add(new T.Mesh(cylG(0.16, 0.03, 18), X.mat("#94a3b8", { m: 0.8, r: 0.3 })), BX - 0.08, 0.86, BZ);
  X.add(X.cyl(0.025, 0.025, 1.5, "#e5e7eb", { r: 0.2 }), BX + 0.3, 0.45, BZ + 0.1); X.add(X.sphere(0.05, "#dc2626"), BX + 0.3, 0.47, BZ + 0.1);
  X.tag(X.add(X.cyl(0.14, 0.14, 1.0, "#dc2626", { r: 0.4 }), CX, 0, CZ), "Тагны сорилын гар насос (адаптертай): тагны нээгдэх даралтыг шалгана");
  X.add(X.box(0.5, 0.08, 0.12, "#111827"), CX, 1.0, CZ); X.add(X.cyl(0.17, 0.17, 0.16, "#facc15", { r: 0.4 }), CX + 0.55, 0.0, CZ);
  const gC = gauge(X, { r: 0.3, min: 0, max: 2, step: 0.5, unit: "бар", sub: "тагны сорил" }); X.add(gC.g, CX, 1.42, CZ + 0.05);
  // уур (савны тагнаас), бөмбөлөг
  const stm = puffs(X, NST, { c: "#f1f5f9", size: 0.3, op: 0.42 }); X.add(stm.pts); const SV = new Float32Array(NST * 3), SA = new Float32Array(NST).fill(-1); let sRing = 0;
  const bub = puffs(X, LOW ? 30 : 60, { c: "#ffffff", size: 0.06, op: 0.9 }); X.add(bub.pts);
  X.label("Хөдөлгүүр", [EX, 4.55, EZ]); X.label("Насос", [PX + 0.2, 0.85, PZ + 0.7]); X.label("Термостат", [TX, 4.1, TZ]); X.label("Радиатор + сэнс", [RX, 4.55, RZ]); X.label("Өргөсөх сав", [KX, 4.95, KZ]); X.label("Халаагуур", [HX, 2.95, HZ]);
  X.label("Термостатын ванн", [BX, 2.05, BZ]); X.label("Тагны сорил", [CX, 2.0, CZ]);
  const lbl = X.label("", [0, 6.5, -0.5], { cls: "big" });

  /* ---- төлөв, сорил ---- */
  let J = null, HI = [[], [], [], []], nextS = 0, scrK = "", used = new Set();
  const BU = new Float32Array(260), BD = new Float32Array(260); let nbu = 0, nbd = 0, bathRes = null;
  const g10 = gate(10), g4 = gate(4), g2 = gate(2), _c = [0, 0, 0], SR = rng(91);
  function emitSteam(x, y, z, n) { for (let k = 0; k < n; k++) { const j = sRing; sRing = (sRing + 1) % NST; stm.P[j * 3] = x + (SR() - 0.5) * 0.1; stm.P[j * 3 + 1] = y; stm.P[j * 3 + 2] = z + (SR() - 0.5) * 0.1; SV[j * 3] = (SR() - 0.5) * 0.5; SV[j * 3 + 1] = 1.2 + SR(); SV[j * 3 + 2] = (SR() - 0.3) * 0.5; SA[j] = 0; } }
  const fanTxt = (k) => ["унтраалттай", "нам", "өндөр"][k] || "—";
  function warn() { const w = []; if (S.frozen) w.push("ХӨЛДСӨН"); if (S.boil > 0.05) w.push("БУЦАЛЖ БАЙНА"); else if (S.Te > 112) w.push("ХЭТ ХАЛАЛТ"); if (S.lost > 1.2) w.push("ШИНГЭН ДУТУУ"); if (S.vent > 0.2) w.push("ТАГ ГАРГАЖ БАЙНА"); if (S.fanReq && !S.fan) w.push("СЭНС ХҮСЭЛТТЭЙ Ч ЭРГЭХГҮЙ"); return w; }
  function startStop() {
    if (S.run) { S.run = false; X.act("run", { on: false, n: "Хөдөлгүүр асаах" }); X.note("Хөдөлгүүр унтарлаа — насос зогсож, шингэний урсгал тасарна (сэнс ECU-ээр үргэлжилж болно)"); return; }
    if (J) return X.note("Сорил явж байна — дуусахыг хүлээнэ үү", true);
    if (S.frozen) return X.note(`Хөргөлтийн шингэн хөлдсөн (T_хөлдөх ≈ ${nf(tFreeze(+P.gly), 1)} °C > T_орчин ${P.ta} °C): насос эргэхгүй, блок хагарах эрсдэлтэй — антифризийн хувийг нэмэгдүүл`, true);
    S.run = true; X.act("run", { on: true, n: "Хөдөлгүүр унтраах" }); X.note(`Хөдөлгүүр асав: ${P.n} эрг/мин, ачаалал ${P.load} %; хугацааг ×${P.spd} хурдасгасан`);
  }
  function rec(kind) {
    const w = warn(), op = `${S.run ? `${P.n} эрг/мин, ${P.load} %` : "зогссон"}, ${P.v} км/ц, ${P.ta} °C${P.heat ? ", халаагуур" : ""}`;
    X.row([kind || "Бүртгэл", +(S.t / 60).toFixed(1), op, +S.Te.toFixed(1), +HT[1].toFixed(1), +lift().toFixed(1), +(S.Q * 60).toFixed(1), fanTxt(S.fan), +S.p.toFixed(2), +(S.Qrad / 1000).toFixed(1), S.ntu ? `${nf(S.eps, 2)} / ${nf(S.ntu, 2)}` : "—", w.length ? w.join(", ") : `T_буцлах ${nf(S.Tb, 0)} °C`]);
    if (!kind && S.run && S.xe > 0.05) { X.step(1); used.add(`op${P.n}|${P.load}|${P.v}`); if ([...used].filter((u) => u.startsWith("op")).length >= 3) X.step(3); }
  }
  function bathStart() {
    if (J) return X.note("Сорил явж байна", true); if (S.run) return X.note("Термостатыг авахын өмнө хөдөлгүүрийг унтрааж хөргөнө үү", true);
    J = { k: "bath", t: 0, bw: 50, bx: 0, last: -1 }; nbu = nbd = 0; X.note("Термостатыг усны ваннд: 50 → 112 °C аажмаар халааж, буцааж хөргөнө (1 К/20 с; ×200 хурдасгасан)");
  }
  function capStart() {
    if (J) return X.note("Сорил явж байна", true); if (S.run) return X.note("Тагны сорилыг хөдөлгүүр унтарсан үед хийнэ", true);
    const pa = +P.pa;
    if (S.p > 0.15 || S.Te > 70) { const hot = S.Te > tBoil(pa, xWater(+P.gly)); X.note(hot ? "АЮУЛ! Систем буцлах цэгээс халуун — таг нээхэд шингэн цацарч, уур гарав (шингэн алдагдав). Хөргөсний дараа нээх ёстой!" : "Тагийг даавуугаар ороож, даралтыг аажмаар гаргаж нээв — халуун системийн тагийг хэзээ ч гэнэт бүү нээ", hot); if (hot) { S.lost += 0.4; emitSteam(KX, KY + 1.2, KZ, 60); } }
    S.ma = Math.max(0.05, S.ma * (pa + 0.0) / Math.max(S.pabs, 0.5)); S.p = 0;
    const f = flt(); J = { k: "cap", t: 0, pc: 0, po: f === "cap" ? 0.06 + 0.06 * rng(seed + 3)() : +P.cap * capK, op: false, t1: 0 }; X.note("Тагийг сорилын адаптерт суулгаж гар насосоор даралт өгнө");
  }
  function bathFinish() {
    const up = [], dn = []; for (let i = 0; i < nbu; i++) up.push([BU[i * 2], BU[i * 2 + 1]]); for (let i = 0; i < nbd; i++) dn.push([BD[i * 2], BD[i * 2 + 1]]);
    const To = up.find((q) => q[1] >= 0.1), Tf = up.find((q) => q[1] >= 7.6), mxL = Math.max(0, ...up.map((q) => q[1])), mnL = Math.min(8, ...dn.map((q) => q[1]));
    const u4 = up.find((q) => q[1] >= 4), d4 = [...dn].reverse().find((q) => q[1] >= 4), hy = u4 && d4 ? u4[0] - d4[0] : NaN;
    const verdict = mxL < 0.5 ? "нээгдсэнгүй → ХААЛТТАЙ ГАЦСАН" : mnL > 4 ? "50 °C-т ч нээлттэй → НЭЭЛТТЭЙ ГАЦСАН" : To && Math.abs(To[0] - 88) <= 3 ? "нээгдэх T норм (88 ± 3 °C) → тэнцсэн" : "нээгдэх T нормоос гадуур";
    bathRes = { up, dn, To: To ? To[0] : NaN, Tf: Tf ? Tf[0] : NaN, mx: mxL, hy };
    X.row(["Термостатын ванн", "—", "ус 50 → 112 → 50 °C", To ? +To[0].toFixed(1) : "—", Tf ? +Tf[0].toFixed(1) : "—", +mxL.toFixed(1), "—", "—", "—", "—", "—", `нээгдэх ${To ? nf(To[0], 1) : "—"} °C, бүрэн ${Tf ? nf(Tf[0], 1) : "—"} °C, гистерезис ${nf(hy, 1)} К; ${verdict}`]);
    used.add("bath"); X.step(5); if (P.cv === "th") setChart();
  }

  /* ---- график ---- */
  function setChart() {
    X.bars(null); const cv = P.cv, pa = +P.pa;
    if (cv === "th") {
      const nom = [], nd = []; for (let T0 = 70; T0 <= 112; T0 += 1) { nom.push([T0, +(8 * clamp((T0 - 88) / 14, 0, 1)).toFixed(2)]); nd.push([T0, +(8 * clamp((T0 - 85) / 14, 0, 1)).toFixed(2)]); }
      chart(X, { x: "Ванны T, °C", y: "Хавхлагын өргөлт, мм", type: "line", series: [{ n: "Халаах үед (хэмжсэн)", c: "#dc2626" }, { n: "Хөргөх үед (хэмжсэн)", c: "#2563eb" }, { n: "Шинэ термостат: халаах", c: "#cbd5e1" }, { n: "Шинэ термостат: хөргөх", c: "#e2e8f0" }, { n: "Хөдөлгүүр дээрх одоогийн цэг", c: "#0f172a" }], xr: [50, 112], yr: [0, 8.5], lines: [{ x: 88, n: "88 °C", c: "#16a34a" }] });
      X.plotSet(0, bathRes ? bathRes.up : []); X.plotSet(1, bathRes ? bathRes.dn : []); X.plotSet(2, nom); X.plotSet(3, nd); X.plotSet(4, [[+S.Tw.toFixed(1), +lift().toFixed(2)]]); return;
    }
    if (cv === "ntu") {
      const c0 = [], c5 = [], c1 = []; for (let N = 0.05; N <= 4.001; N += 0.1) { c0.push([+N.toFixed(2), +epsXU(N, 0).toFixed(3)]); c5.push([+N.toFixed(2), +epsXU(N, 0.5).toFixed(3)]); c1.push([+N.toFixed(2), +epsXU(N, 1).toFixed(3)]); }
      chart(X, { x: "NTU = UA / C_min", y: "Үр ашиг ε", type: "line", series: [{ n: "C_r = 0", c: "#94a3b8" }, { n: "C_r = 0.5", c: "#22c55e" }, { n: "C_r = 1", c: "#f59e0b" }, { n: "Радиаторын ажлын цэг", c: "#dc2626" }], xr: [0, 4], yr: [0, 1] });
      X.plotSet(0, c0); X.plotSet(1, c5); X.plotSet(2, c1); X.plotSet(3, S.ntu ? [[+S.ntu.toFixed(3), +S.eps.toFixed(3)]] : []); return;
    }
    if (cv === "fz") {
      const a = [], b = [], c = [], xa = xWater; for (let g = 0; g <= 70; g += 5) { a.push([g, +tFreeze(g).toFixed(1)]); b.push([g, +tBoil(pa, xa(g)).toFixed(1)]); c.push([g, +tBoil(pa + +P.cap, xa(g)).toFixed(1)]); }
      chart(X, { x: "Этиленгликол, эзлэхүүний %", y: "T, °C", type: "line", series: [{ n: "Хөлдөх цэг", c: "#2563eb" }, { n: `Буцлах цэг (таг нээлттэй, ${pa} бар)`, c: "#f59e0b" }, { n: `Буцлах цэг (таг ${P.cap} бар)`, c: "#dc2626" }, { n: "Одоогийн хольц", c: "#0f172a" }], xr: [0, 70], lines: [{ y: +P.ta, n: `T_орчин ${P.ta} °C`, c: "#64748b" }] });
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c); X.plotSet(3, [[+P.gly, +tFreeze(+P.gly).toFixed(1)], [+P.gly, +tBoil(pa + +P.cap, xWater(+P.gly)).toFixed(1)]]); used.add("fz"); X.step(4); return;
    }
    chart(X, { x: "Хугацаа t, мин", y: "T, °C · термостатын нээлт, %", type: "line", series: [{ n: "T_хөд", c: "#dc2626" }, { n: "T_рад.гар", c: "#2563eb" }, { n: "Термостат, %", c: "#16a34a" }, { n: "Буцлах цэг", c: "#7c3aed" }], yr: [Math.min(0, +P.ta - 5), 140], lines: [{ y: 88 + toff, n: "T_нээх", c: "#16a34a" }] });
    HI.forEach((h, i) => X.plotSet(i, h));
  }
  function sample() {
    const t = +(S.t / 60).toFixed(2); HI[0].push([t, +S.Te.toFixed(1)]); HI[1].push([t, +HT[1].toFixed(1)]); HI[2].push([t, +(S.xe * 100).toFixed(0)]); HI[3].push([t, +Math.min(140, S.Tb).toFixed(1)]);
    for (const h of HI) if (h.length > 600) h.shift();
  }
  function drawScr() {
    const w = warn(), key = [Math.round(S.Te * 2), Math.round(HT[1] * 2), Math.round(lift() * 10), Math.round(S.Q * 600), S.fan, S.fanReq, Math.round(S.p * 50), Math.round(S.Tb), Math.round(S.Qrad / 200), Math.round(S.Tcab), S.run ? P.n : 0, w.join(), P.gly, P.cap, P.pa].join("|"); if (key === scrK) return; scrK = key;
    scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, S.run ? `АЖИЛЛАЖ БАЙНА · ${P.n} эрг/мин · ${P.load} %` : S.frozen ? "ХӨЛДСӨН — АСААХ БОЛОМЖГҮЙ" : "ЗОГССОН", 16, 26, { f: F(22, 800), c: S.run ? "#7dffb2" : S.frozen ? "#93c5fd" : "#fbbf24" });
      txt(c, `t = ${nf(S.t / 60, 1)} мин`, W - 16, 26, { f: F(19, 700), c: "#94a3b8", a: "right" });
      const R = [["T_хөд", `${nf(S.Te, 1)} °C`], ["T_рад.гар", `${nf(HT[1], 1)} °C`], ["Термостат", `${nf(lift(), 1)} мм`], ["Насос Q", `${nf(S.Q * 60, 0)} л/мин`], ["Сэнс", `${fanTxt(S.fan)}${S.fanReq !== S.fan ? " (хүсэлт: " + fanTxt(S.fanReq) + ")" : ""}`], ["p (илүүдэл)", `${nf(S.p, 2)} бар`],
        ["T_буцлах", `${nf(S.Tb, 0)} °C`], ["T_хөлдөх", `${nf(tFreeze(+P.gly), 1)} °C`], ["Q_хөд / Q_рад", `${nf(S.Qc / 1000, 1)} / ${nf(S.Qrad / 1000, 1)} кВт`], ["ε / NTU", S.ntu ? `${nf(S.eps, 2)} / ${nf(S.ntu, 2)}` : "—"]];
      R.forEach(([n, v], k) => { const x = 16 + (k % 2) * (W / 2), y = 70 + Math.floor(k / 2) * 46; txt(c, n, x, y, { f: F(19, 700), c: "#94a3b8" }); txt(c, v, x + W / 2 - 30, y, { f: F(21, 800), c: "#e2e8f0", a: "right" }); });
      if (w.length) { c.fillStyle = "#7f1d1d"; c.fillRect(0, H - 44, W, 44); txt(c, "⚠ " + w.join(" · "), W / 2, H - 22, { f: F(20, 800), c: "#fecaca", a: "center" }); }
      else txt(c, `Салоны агаар ${nf(S.Tcab, 0)} °C · шингэн алдагдал ${nf(S.lost, 2)} л`, W / 2, H - 22, { f: F(18, 700), c: "#64748b", a: "center" });
    });
  }
  const SRC = new Float32Array(7), FL = new Float32Array(7);
  function flows() { SRC[0] = S.Te; SRC[1] = S.Tro; SRC[2] = S.Te; SRC[3] = S.Te; SRC[4] = S.Tho; SRC[5] = S.Tt; SRC[6] = S.Tt; FL[0] = FL[1] = S.Qr; FL[2] = S.Qb; FL[3] = FL[4] = S.Qh; FL[5] = S.Qr * 0.04; FL[6] = S.run ? 0.01 : 0; }
  function paint(simT) {
    const ta = +P.ta; flows();
    for (let k = 0; k < HS.length; k++) { const on = FL[k] > 0.004; HT[k] += ((on ? SRC[k] : ta) - HT[k]) * (1 - Math.exp(-simT / (on ? 4 : 900))); setFlowCol(HS[k], cmapRGB(TCOL, HT[k], _c)); HS[k].uniforms.uFlow.value = clamp(FL[k] / 0.15, 0, 1); }
    const Ri = HT[0], Ro = HT[1], f = flt();
    for (let j = 0; j <= NR; j++) { const u = j / NR; for (let i = 0; i <= NC; i++) { let Tv = Ri - (Ri - Ro) * u ** 0.8; if (f === "rad" && BLK[i]) Tv = ta + (Tv - ta) * 0.15; cmapRGB(TCOL, Tv, _c); const o = (j * (NC + 1) + i) * 3; RCOL[o] = lin(_c[0]); RCOL[o + 1] = lin(_c[1]); RCOL[o + 2] = lin(_c[2]); } }
    rg.attributes.color.needsUpdate = true;
    cmapRGB(TCOL, S.Te, _c); winM.color.setRGB(lin(_c[0]), lin(_c[1]), lin(_c[2]));
    cmapRGB(TCOL, (HT[3] + HT[4]) / 2, _c); hcM.color.setRGB(lin(_c[0]), lin(_c[1]), lin(_c[2]));
    cmapRGB(TCOL, P.heat && S.run ? S.Tcab : ta, _c); ventM.color.setRGB(lin(_c[0]), lin(_c[1]), lin(_c[2]));
  }

  const I = {
    title: "Хөргөлтийн систем: насос, термостат, радиатор ε–NTU, сэнс, даралт ба буцлах цэг",
    goal: "Тунгалаг хөргөлтийн тойрогт хүйтэн хөдөлгүүрийг асааж <b>халах муруй</b>, <b>термостатын гистерезис</b>, ECU-ийн <b>сэнсний удирдлага</b>-г ажиглах; хурд, ачаалал, орчны T-ээс <b>радиаторын ε, NTU</b> хэрхэн хамаарахыг харьцуулах; антифризийн хувь ба тагны даралтаас <b>хөлдөх, буцлах цэг</b>-ийг тооцох; ванны ба тагны сорилоор <b>нуугдмал гэмтлийг оношлох</b>.",
    kit: ["Тунгалаг сургалтын хөргөлтийн тойрог: хөдөлгүүрийн блок (халаагч), төвөөс зугтах насос", "Хос хавхлагат лав термостат (88 °C), тойруу шугам", "Хөндлөн урсгалын радиатор, ECU-ийн удирдлагатай цахилгаан сэнс", "Өргөсөх сав, даралтын таг (0.9 / 1.1 / 1.4 бар)", "Салоны халаагуур, үлээгч", "Халаагууртай ванн, термометр, өргөлтийн шугам", "Тагны сорилын гар насос, манометр", "Этиленгликолын антифриз, рефрактометр"],
    theory: "<p><b>Дулааны тэнцэл:</b> C<sub>e</sub>·dT/dt = Q<sub>хөд</sub> − Q<sub>рад</sub> − Q<sub>салон</sub> − U<sub>e</sub>(T − T<sub>орчин</sub>); C<sub>e</sub> ≈ 60 кЖ/К + шингэн. Хөргөлтөд орох дулаан ≈ түлшний энергийн 25–35 %.</p>" +
      "<p><b>Насос ба салаа:</b> H = H<sub>0</sub>(n/n<sub>0</sub>)² − kQ²; системийн салаа бүр Δp = (Q/G)². Термостат хаалттай үед урсгал тойруу шугамаар явж хөдөлгүүр хурдан халдаг; нээгдэхэд хос хавхлага тойруугийн нүхийг хаана. <b>Термостат:</b> лавын T нь шингэнээс τ ≈ 15 с хоцорно, нээлт x = (T − 88)/14 (8 мм), халаах ба хөргөх салааны хооронд ≈ 3 К гистерезис.</p>" +
      "<p><b>Радиатор (ε–NTU):</b> C<sub>агаар</sub> = ṁ<sub>а</sub>c<sub>p</sub>, C<sub>шингэн</sub> = ρc<sub>p</sub>Q; NTU = UA/C<sub>min</sub>, C<sub>r</sub> = C<sub>min</sub>/C<sub>max</sub>; хөндлөн урсгал, хоёул холилдоогүй: ε ≈ 1 − exp[NTU<sup>0.22</sup>/C<sub>r</sub>·(e<sup>−C<sub>r</sub>NTU<sup>0.78</sup></sup> − 1)]; Q<sub>рад</sub> = ε·C<sub>min</sub>(T<sub>орох</sub> − T<sub>агаар</sub>). Зогсонги үед агаарын урсгалыг зөвхөн сэнс өгнө.</p>" +
      "<p><b>Даралт ба буцлах цэг:</b> шингэн тэлэхэд өргөсөх савны агаар шахагдана; p<sub>абс</sub> = p<sub>агаар</sub> + x<sub>ус</sub>·p<sub>s</sub>(T) (Рауль, Антуаны тэгшитгэл). Буцлах цэг: x<sub>ус</sub>·p<sub>s</sub>(T<sub>b</sub>) = p<sub>агаар.орчин</sub> + p<sub>таг</sub>: 50 % хольц — 1 атм-д ≈ 108 °C, 1.1 бар тагтай ≈ 131 °C; Улаанбаатарт (0.87 бар) хэдэн градусаар бага. <b>Хөлдөх цэг:</b> 30 % → −14 °C, 50 % → −34 °C, 60 % → −48 °C (70 %-иас дээш дахин өснө).</p>",
    safety: "Халуун системийн тагийг хэзээ ч бүү нээ — даралт буурахад шингэн агшин зуур буцалж цацарна; сэнс хөдөлгүүр унтарсан ч ECU-ээр асаж болно — гараа бүү ойртуул; насосны дамар, оосор эргэдэг хэсэг; этиленгликол хортой (амтлаг) — хүүхэд, амьтнаас хол, асгарсныг цэвэрлэ; ванны ус 100 °C хүрдэг — халуунд тэсвэртэй бээлий.",
    steps: ["Хүйтэн хөдөлгүүрийг асааж халах муруйг бичих (термостат нээгдэх хүртэл)", "Термостат нээгдсэний дараа T_хөд, T_рад.гар, урсгалыг бүртгэх", "Зогсонги (v = 0), халуун орчинд сэнсний асах/унтрах мөчлөгийг ажиглах", "≥ 3 өөр горимд (хурд, ачаалал) радиаторын ε ба NTU-г харьцуулах", "Антифризийн хувь, тагны даралтаас хөлдөх ба буцлах цэгийг гаргах", "Термостатыг ваннд сорьж нээгдэх T ба гистерезисийг хэмжих", "Тагны даралтын сорил хийх", "Нуугдмал гэмтлийг оношлох"],
    params: [
      { k: "n", n: "Хөдөлгүүрийн эргэлт n", u: "эрг/мин", min: 800, max: 6000, step: 100, v: 2000 },
      { k: "load", n: "Ачаалал", u: "%", min: 0, max: 100, step: 5, v: 30 },
      { k: "v", n: "Машины хурд (агаарын урсгал)", u: "км/ц", min: 0, max: 140, step: 5, v: 0 },
      { k: "ta", n: "Орчны температур", u: "°C", min: -40, max: 45, step: 1, v: 20 },
      { k: "gly", n: "Антифриз (этиленгликол)", u: "%", min: 0, max: 70, step: 5, v: 50 },
      { k: "cap", n: "Тагны даралт", opts: [[0.9, "0.9 бар"], [1.1, "1.1 бар"], [1.4, "1.4 бар"]], v: 1.1 },
      { k: "pa", n: "Агаарын даралт", opts: [[1.013, "Далайн түвшин, 1.013 бар"], [0.87, "Улаанбаатар (1350 м), 0.87 бар"]], v: 0.87 },
      { k: "heat", n: "Салоны халаагуур", bool: true, v: false },
      { k: "flt", n: "Гэмтэл", opts: [["none", "Гэмтэлгүй"], ["hid", "Нуугдмал (оношлох)"], ["tsc", COOLF.tsc], ["tso", COOLF.tso], ["rad", COOLF.rad], ["air", COOLF.air], ["fan", COOLF.fan], ["cap", COOLF.cap]], v: "none" },
      { k: "spd", n: "Хугацааны хурдасгал", opts: [[10, "×10"], [30, "×30"], [60, "×60"], [120, "×120"]], v: 30 },
      { k: "cv", n: "График", opts: [["wu", "Халах муруй T(t)"], ["th", "Термостатын өргөлт (гистерезис)"], ["ntu", "Радиатор ε–NTU"], ["fz", "Хөлдөх ба буцлах цэг"]], v: "wu" },
      { k: "dx", n: "Онош (нуугдмал гэмтэл)", opts: Object.entries(COOLF).map(([k, v]) => [k, v]), v: "none" },
    ],
    actions: [{ k: "run", n: "Хөдөлгүүр асаах", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "bath", n: "Термостатын ванны сорил", icon: "fire" }, { k: "cap", n: "Тагны даралтын сорил", icon: "timer" },
      { k: "dxok", n: "Оношоо шалгах", icon: "check" }, { k: "new", n: "Шинэ хөдөлгүүр (гэмтэл)", icon: "shuffle" }],
    chart: { x: "t, мин", y: "T, °C", type: "line", series: [{ n: "T_хөд" }] },
    cols: ["Сорил", "t, мин", "Нөхцөл", "T_хөд, °C", "T_рад.гар, °C", "Термостат, мм", "Насос, л/мин", "Сэнс", "p, бар", "Q_рад, кВт", "ε / NTU", "Тэмдэглэл"],
    view: { pos: [0.4, 5.6, 15.5], target: [0.3, 2.6, -0.4] },
    reset() {
      gen(); S.run = false; S.t = 0; S.opened = S.fanOn = false; S.fanCyc = 0; soak(); J = null; HI = [[], [], [], []]; nextS = 0; used = new Set(); nbu = nbd = 0; bathRes = null;
      SA.fill(-1); stm.P.fill(-999); stm.upd(); bub.P.fill(-999); bub.upd(); gC.set(0); X.act("run", { on: false, n: "Хөдөлгүүр асаах" }); X.result(null); scrK = ""; phys(0.01); paint(1); drawScr(); setChart();
      if (S.frozen) X.note(`T_орчин ${P.ta} °C < хөлдөх цэг ${nf(tFreeze(+P.gly), 1)} °C — шингэн хөлдсөн!`, true);
    },
    onParam(k) {
      if (k === "ta" || k === "gly") { if (!S.run && !J) { soak(); HI = [[], [], [], []]; S.t = 0; nextS = 0; X.note(k === "ta" ? `Хөдөлгүүр ${P.ta} °C-т хөрж тогтворжсон (хүйтэн эхлэл)` : `Шингэнийг ${P.gly} %-ийн хольцоор сольсон: T_хөлдөх ${nf(tFreeze(+P.gly), 1)} °C`, S.frozen); } else if (k === "gly") X.note("Хольцыг хөдөлгүүр зогссон, хүйтэн үед л солино", true); }
      if (k === "gly" || k === "cap") used.add("g" + P.gly + "|" + P.cap);
      if (k === "cv" || k === "cap" || k === "pa" || k === "gly" || k === "ta") setChart();
      if (k === "flt") X.note(P.flt === "hid" ? "Нуугдмал гэмтэл идэвхтэй — шинж тэмдгээр нь оношилно" : `Гэмтэл: ${COOLF[P.flt] || "—"}`);
    },
    onAction(k) {
      if (k === "run") startStop();
      else if (k === "rec") rec();
      else if (k === "bath") bathStart();
      else if (k === "cap") capStart();
      else if (k === "dxok") {
        const tr = flt(), ok = P.dx === tr, ev = { none: "бүх үзүүлэлт хэвийн", tsc: "радиатор хүйтэн хэвээр, T_хөд 110 °C+ хүртэл өсөж буцална; ванны сорилд өргөлт ≈ 0", tso: "өвөл/хурдтай үед хөдөлгүүр халахгүй, салон хүйтэн; ванны сорилд 50 °C-т ч нээлттэй", rad: "радиатор дээр хүйтэн босоо судлууд, ΔT_рад их, ачаалалд хэт халдаг", air: "урсгал, T хэлбэлзэнэ, халаагуур хүйтэн, савд бөмбөлөг", fan: "ECU сэнсний хүсэлт өгсөн ч сэнс эргэхгүй — зогсонги үед хэт халалт", cap: "даралт ≈ 0, буцлах цэг бага; тагны сорилд эрт нээгдэнэ" };
        X.result(`<b>Онош:</b> ${COOLF[P.dx]} — ${ok ? "<b>зөв ✓</b>" : `<b>буруу ✗</b> (бодит: ${COOLF[tr]})`}. Шинж тэмдэг: ${ev[tr]}.${P.flt !== "hid" ? " (Гэмтлийг «Нуугдмал» горимд оношилбол бодит сорил болно.)" : ""} Ашигласан сорил: ванн ${used.has("bath") ? "✓" : "✗"}, таг ${used.has("cap") ? "✓" : "✗"}.`);
        X.step(7); X.row(["Онош", +(S.t / 60).toFixed(1), "—", "—", "—", "—", "—", "—", "—", "—", "—", `${COOLF[P.dx]} — ${ok ? "зөв" : "буруу"}`]);
      } else if (k === "new") { if (J) return X.note("Сорил явж байна", true); seed = newSeed(); I.reset(); X.clearRows(); X.note("Шинэ хөдөлгүүр — «Гэмтэл: Нуугдмал» үед өөр гэмтэлтэй"); }
    },
    tick(dt0) {
      const dt = Math.min(dt0, 0.05), simT = dt * (+P.spd || 30), ns = Math.min(40, Math.ceil(simT / 0.25)), h = simT / ns;
      for (let k = 0; k < ns; k++) phys(h);
      if (S.run && !S.opened && S.xe > 0.05) { S.opened = true; X.step(0); rec("Термостат нээгдэв"); }
      if (S.fan && !S.fanOn) { S.fanOn = true; } else if (!S.fan && S.fanOn) { S.fanOn = false; if (+P.v < 5) { S.fanCyc++; if (S.fanCyc >= 1) X.step(2); } }
      if (S.run && S.Te > 128) { S.run = false; X.act("run", { on: false, n: "Хөдөлгүүр асаах" }); X.note("ХЭТ ХАЛАЛТ! ECU хөдөлгүүрийг хамгаалалтаар унтраав (T > 128 °C) — толгойн жийргэвч, блок гэмтэх эрсдэл", true); rec("Хэт халалт → зогсоов"); }
      if (!S.run && !S.frozen && S.Te < tFreeze(+P.gly) - 0.5) { S.frozen = true; X.note("Шингэн хөлдлөө!", true); }
      if (S.t >= nextS) { sample(); nextS = S.t + Math.max(5, (+P.spd || 30) * 0.5); }
      // ванн, тагны сорил (бодит хугацаагаар)
      if (J && J.k === "bath") {
        const t0 = J.t; J.t = Math.min(12, J.t + dt); const sub = Math.max(1, Math.ceil((J.t - t0) * 200 / 0.5)), f = flt();
        for (let s = 1; s <= sub; s++) { const tt = t0 + (J.t - t0) * s / sub, Tb = tt < 6 ? 50 + 62 * tt / 6 : 112 - 62 * (tt - 6) / 6, hb = (J.t - t0) * 200 / sub;
          J.bw += (Tb - J.bw) * (1 - Math.exp(-hb / 15)); J.bx = clamp(J.bx, clamp((J.bw - 88 - toff) / 14, 0, 1), clamp((J.bw - 85 - toff) / 14, 0, 1));
          let x = J.bx; if (f === "tsc") x = Math.min(x, 0.02); else if (f === "tso") x = Math.max(x, 0.45); J.L = x * 8; J.T = Tb;
          if (Math.abs(Tb - J.last) >= 0.5) { J.last = Tb; if (tt < 6 && nbu < 130) { BU[nbu * 2] = +Tb.toFixed(1); BU[nbu * 2 + 1] = +J.L.toFixed(2); nbu++; } else if (tt >= 6 && nbd < 130) { BD[nbd * 2] = +Tb.toFixed(1); BD[nbd * 2 + 1] = +J.L.toFixed(2); nbd++; } } }
        bDisc.position.y = 0.86 + (J.L || 0) * 0.035;
        if (J.t >= 12) { J = null; bathFinish(); }
      } else if (J && J.k === "cap") {
        J.t += dt; if (!J.op) { J.pc += dt * 0.35; if (J.pc >= J.po) { J.op = true; J.t1 = J.t; emitSteam(CX + 0.55, 0.2, CZ, 25); } } gC.set(J.pc);
        if (J.op && J.t - J.t1 > 1.2) { const ok = Math.abs(J.po / +P.cap - 1) <= 0.1; X.row(["Тагны сорил", "—", `нэрлэсэн ${P.cap} бар`, "—", "—", "—", "—", "—", +J.po.toFixed(2), "—", "—", ok ? "нээгдэх даралт ±10 % дотор → тэнцсэн" : "нээгдэх даралт хэт бага → ТАГ ГЭМТЭЛТЭЙ (солих)"]); used.add("cap"); X.step(6); J = null; }
      } else gC.set(gC.v * (1 - Math.min(1, dt * 2)));
      // дүрслэл
      gT.set(gT.v + (S.Te - gT.v) * Math.min(1, dt * 4)); gP.set(gP.v + (S.p - gP.v) * Math.min(1, dt * 4));
      imp.rotation.z -= TAU * Math.min(6, (S.run ? +P.n : 0) / 600) * dt; pul.rotation.z = imp.rotation.z;
      fanM.rotation.z += TAU * (S.fan === 2 ? 7 : S.fan === 1 ? 4 : S.run ? +P.v / 50 : 0) * dt;
      const Lm = lift(); tDisc.position.x = TX + 0.05 - Lm * 0.035; spr.scale.x = (tDisc.position.x - 0.2 - (TX - 0.45)) / 0.5;
      flows(); for (let k = 0; k < 6; k++) HS[k].uniforms.uOff.value += dt * Math.min(3, FL[k] / 0.2);
      const dV = 7 * 5.5e-4 * (0.65 * S.Te + 0.35 * S.Tro - 20); tLiq.scale.y = clamp(0.45 + dV * 0.9 - S.lost * 0.45, 0.02, 0.95);
      if (S.vent > 0.05 || S.boil > 0.05) emitSteam(KX, KY + 1.25, KZ, Math.max(1, Math.round(dt * 90 * Math.max(S.vent, S.boil))));
      for (let j = 0; j < NST; j++) { if (SA[j] < 0) continue; SA[j] += dt; stm.P[j * 3] += SV[j * 3] * dt; stm.P[j * 3 + 1] += SV[j * 3 + 1] * dt; stm.P[j * 3 + 2] += SV[j * 3 + 2] * dt; if (SA[j] > 2.2) { SA[j] = -1; stm.P[j * 3 + 1] = -999; } }
      stm.upd();
      const bOn = S.run && (S.airF > 0.05 || S.boil > 0.05);
      for (let k = 0; k < bub.n; k++) { if (!bOn) { bub.P[k * 3 + 1] = -999; continue; } let y = bub.P[k * 3 + 1]; if (y < KY || y > KY + 0.95 * tLiq.scale.y) { bub.P[k * 3] = KX + (SR() - 0.5) * 0.8; bub.P[k * 3 + 2] = KZ + (SR() - 0.5) * 0.5; y = KY + 0.06; } bub.P[k * 3 + 1] = y + dt * (0.3 + 0.5 * SR()); }
      bub.upd();
      if (g10(dt)) { paint(simT * 10); if (J && J.k === "bath") { cmapRGB(TCOL, J.T || 50, _c); bath.setColor(rgbCss(_c), 0.45); } setL(lbl, S.run ? `Ажиллаж байна · ${nf(S.Te, 0)} °C` : J ? (J.k === "bath" ? `Ванн ${nf(J.T, 0)} °C · өргөлт ${nf(J.L, 1)} мм` : `Тагны сорил ${nf(J.pc, 2)} бар`) : S.frozen ? "Хөлдсөн" : "Зогссон"); }
      if (g4(dt)) drawScr();
      if (g2(dt)) { if (P.cv === "wu") HI.forEach((hh, i) => X.plotSet(i, hh)); else if (P.cv === "ntu") X.plotSet(3, S.ntu ? [[+S.ntu.toFixed(3), +S.eps.toFixed(3)]] : []); else if (P.cv === "th") X.plotSet(4, [[+S.Tw.toFixed(1), +lift().toFixed(2)]]); }
    },
    read() {
      return [["T_хөд (блокийн гаралт)", nf(S.Te, 1), "°C"], ["T_рад.гар (доод хоолой)", nf(HT[1], 1), "°C"], ["Термостатын өргөлт", nf(lift(), 1), "мм"], ["Насос Q / радиатор Q_р", `${nf(S.Q * 60, 1)} / ${nf(S.Qr * 60, 1)}`, "л/мин"],
        ["Сэнс", fanTxt(S.fan) + (S.fanReq !== S.fan ? ` (хүсэлт: ${fanTxt(S.fanReq)})` : "")], ["Илүүдэл даралт p", nf(S.p, 2), "бар"], ["Буцлах цэг T_b", nf(S.Tb, 1), "°C"], ["Хөлдөх цэг", nf(tFreeze(+P.gly), 1), "°C"],
        ["Q_хөд / Q_рад / Q_салон", `${nf(S.Qc / 1000, 1)} / ${nf(S.Qrad / 1000, 1)} / ${nf(S.Qhe / 1000, 1)}`, "кВт"], ["ε / NTU / C_r", S.ntu ? `${nf(S.eps, 3)} / ${nf(S.ntu, 2)} / ${nf(S.cr, 2)}` : "—"], ["Агаарын хурд цөм дээр", nf(S.va, 2), "м/с"],
        ["Шингэн алдагдал", nf(S.lost, 2), "л"], ["Хугацаа", nf(S.t / 60, 1), "мин"]];
    },
    busy: () => S.run || !!J,
    snap: () => ({ seed, run: S.run, t: +S.t.toFixed(1), Te: +S.Te.toFixed(2), Tw: +S.Tw.toFixed(2), x: +S.x.toFixed(4), ma: +S.ma.toFixed(4), Tt: +S.Tt.toFixed(2), lost: +S.lost.toFixed(3), fr: S.fanReq, used: [...used], bath: bathRes ? { up: bathRes.up, dn: bathRes.dn, To: bathRes.To, Tf: bathRes.Tf, mx: bathRes.mx, hy: bathRes.hy } : null }),
    load(s) {
      if (!s) return;
      if (s.seed >>> 0 && s.seed >>> 0 !== seed) { seed = s.seed >>> 0; gen(); }
      const nm = (v, d, a, b) => clamp(Number.isFinite(+v) ? +v : d, a, b);
      S.t = nm(s.t, 0, 0, 1e6); S.Te = nm(s.Te, +P.ta, -50, 140); S.Tw = nm(s.Tw, S.Te, -50, 140); S.x = nm(s.x, 0, 0, 1); S.ma = nm(s.ma, 1, 0.02, 2); S.Tt = nm(s.Tt, S.Te, -50, 140); S.lost = nm(s.lost, 0, 0, 5); S.fanReq = nm(s.fr, 0, 0, 2) | 0;
      if (!!s.run !== S.run) { S.run = !!s.run; X.act("run", { on: S.run, n: S.run ? "Хөдөлгүүр унтраах" : "Хөдөлгүүр асаах" }); }
      used = new Set(Array.isArray(s.used) ? s.used.map(String) : []);
      const pp = (a) => Array.isArray(a) ? a.slice(0, 200).filter((q) => Array.isArray(q) && q.length === 2).map((q) => [+q[0] || 0, +q[1] || 0]) : [];
      bathRes = s.bath && typeof s.bath === "object" ? { up: pp(s.bath.up), dn: pp(s.bath.dn), To: +s.bath.To, Tf: +s.bath.Tf, mx: +s.bath.mx || 0, hy: +s.bath.hy } : null;
      scrK = ""; setChart();
    },
    dispose() {},
  };
  return I;
};

/* ======================= lube — тосолгооны систем ======================= */
// тос: [нэр, ν40, ν100 (мм²/с), ρ15 (кг/м³)] — ν(T) Вальтерийн (ASTM D341) хоёр цэгийн тэгшитгэлээр
const OILS = { "0w20": ["SAE 0W-20", 44.5, 8.6, 845], "5w30": ["SAE 5W-30", 64, 11.0, 852], "10w40": ["SAE 10W-40", 97, 14.4, 862], "15w40": ["SAE 15W-40 (дизель)", 108, 14.6, 875], "20w50": ["SAE 20W-50", 165, 18.7, 885], "sae30": ["SAE 30 (нэг улирлын)", 96, 11.0, 880] };
const WAL = {}; for (const k in OILS) { const a = OILS[k][1], b = OILS[k][2], W = (v) => Math.log10(Math.log10(v + 0.7)), l1 = Math.log10(313.15), l2 = Math.log10(373.15), B = (W(a) - W(b)) / (l2 - l1); WAL[k] = [W(a) + B * l1, B]; }
const nuT = (k, T) => 10 ** (10 ** (WAL[k][0] - WAL[k][1] * Math.log10(T + 273.15))) - 0.7;
const rhoT = (k, T) => OILS[k][3] * (1 - 6.4e-4 * (T - 15));
const sae = (v) => v < 6.1 ? "SAE 16-аас бага" : v < 6.9 ? "SAE 16" : v < 9.3 ? "SAE 20" : v < 12.5 ? "SAE 30" : v < 16.3 ? "SAE 40" : v < 21.9 ? "SAE 50" : "SAE 60";
const LUBEF = { none: "Гэмтэлгүй", wbrg: "Холхивчууд элэгдсэн (завсар их)", rlo: "Ялгах хавхлагын пүрш суларсан", rst: "Ялгах хавхлага хаалттай гацсан", pick: "Сорох торон шүүр бөглөрсөн", wpump: "Тосны насос элэгдсэн (дотоод алдагдал)", dil: "Тос түлшээр шингэрсэн" };
// гулсах холхивч: D 55 мм, L 20 мм (L/D = 0.36 — Оквиркийн богино холхивч), гадаргуугийн нийлбэр барзгар σ = 0.4 мкм
const JD = 0.055, JR = JD / 2, JL = 0.020, JSIG = 0.4e-6;
const ocW = (e, muU, c) => muU * JL ** 3 / (4 * c * c) * e * Math.sqrt(Math.PI ** 2 * (1 - e * e) + 16 * e * e) / (1 - e * e) ** 2;
function brg(mu, n, W, c, o) {
  const U = TAU * n / 60 * JR, muU = mu * U; let a = 0, b = 0.99995;
  if (n < 0.2) a = b = 0.9995; else for (let i = 0; i < 48; i++) { const m = (a + b) / 2; if (ocW(m, muU, c) > W) b = m; else a = m; }
  const e = (a + b) / 2, phi = Math.atan2(Math.PI * Math.sqrt(1 - e * e), 4 * e), hm = c * (1 - e), lam = hm / JSIG;
  const fhd = n < 0.2 ? 0 : (TAU * muU * JR * JL / (c * Math.sqrt(1 - e * e)) + c * e * W * Math.sin(phi) / (2 * JR)) / W, al = 1 / (1 + (lam / 1.3) ** 4);
  let pm = 0; for (let k = 1; k < 90; k++) { const th = k / 90 * Math.PI, v = Math.sin(th) / (1 + e * Math.cos(th)) ** 3; if (v > pm) pm = v; }
  o.e = e; o.phi = phi * R2D; o.hmin = hm * 1e6; o.lam = lam; o.al = al; o.f = (1 - al) * fhd + al * 0.12; o.N = n / 60; o.P = W / (JL * JD);
  o.S = (JR / c) ** 2 * mu * o.N / o.P; o.hers = mu * o.N / o.P; o.pmax = 3 * muU * JL * JL / (4 * JR * c * c) * e * pm / 1e6; o.Pf = o.f * W * U; o.pk = pm; return o;
}
// тосны тойрог: араат насос (V_g 10 см³), дотоод алдагдал ∝ p/μ, ялгах хавхлага, шүүр + тойруу хавхлага, хэрэглэгчид (холхивч ∝ c³p/μ, поршенийн цорго, бусад)
function circ(T, n, ok, cm, f, o) {
  const mu = nuT(ok, T) * rhoT(ok, T) * 1e-6 * (f === "dil" ? 0.62 : 1), mur = mu / 8.8e-3, Qth = 0.01 * n;
  const inMax = (f === "pick" ? 26 : 200) / Math.max(1, mur) ** 0.3, Qin = Math.min(Qth, inMax), Cs = (f === "wpump" ? 4 : 1) * 9.9e-3 / mu;
  const c = cm * (f === "wbrg" ? 2.2 : 1), pcr = f === "rlo" ? 1.7 : f === "rst" ? 99 : 5.0, kb = 1.89 * (c / 30e-6) ** 3 * 1.54 / mur, ko = 2.1 / Math.sqrt(mur), Rf = 0.0075 * mur;
  let a = 0, b = 40, p = 0, pg = 0, byp = false, Qn = 0, dpf = 0, Qrv = 0, Qp = 0;
  for (let i = 0; i < 56; i++) {
    p = (a + b) / 2; Qp = Math.max(0, Qin - Cs * p); Qrv = p > pcr ? 30 * (p - pcr) : 0; Qn = Qp - Qrv;
    dpf = Rf * Math.max(0, Qn); byp = dpf > 1.2; if (byp) dpf = 1.2; pg = Math.max(0, p - dpf);
    const Qd = kb * pg + (pg > 1.8 ? 4.4 * Math.sqrt(pg - 1.8) : 0) + ko * pg; if (Qn - Qd > 0) a = p; else b = p;
  }
  o.burst = p > 12; if (o.burst) { p = 12; pg = Math.max(0, 12 - dpf); }
  o.mu = mu; o.nu = mu / (rhoT(ok, T) * 1e-6); o.Qth = Qth; o.Qin = Qin; o.cav = Qth > inMax * 1.02; o.Qp = Qp; o.Qrv = Qrv; o.Ql = Qin - Qp; o.byp = byp; o.dpf = dpf; o.p = p; o.pg = pg; o.pcr = pcr;
  o.Qb = kb * pg; o.Qj = pg > 1.8 ? 4.4 * Math.sqrt(pg - 1.8) : 0; o.Qo = ko * pg; o.Qd = o.Qb + o.Qj + o.Qo; o.rvx = clamp(Qrv / 20, 0, 1); return o;
}
function gearG(r, nT, w) { const tw = TAU * r / nT * 0.48, L0 = [[cylG(r * 0.9, w, 36, "z"), null]]; for (let k = 0; k < nT; k++) { const a = k / nT * TAU; L0.push([new T.BoxGeometry(tw, r * 0.24, w), M4(Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98, 0, 0, 0, a - Math.PI / 2)]); } return mergeG(L0); }

SYS.lube = (X) => {
  const P = X.p, LOW = isLow(), NPF = LOW ? 160 : 400, NJ = LOW ? 60 : 140, NS = 72;
  let seed = newSeed(), HF = "wbrg";
  const flt = () => P.flt === "hid" ? HF : P.flt;
  function gen() { const r = rng(seed); HF = ["wbrg", "rlo", "rst", "pick", "wpump", "dil"][Math.floor(r() * 6)]; }
  const CR = {}, BRG = {}, TMP = {}, TMB = {};
  const S = { nb: 2000, job: null, pgV: 0, ang: 0, gang: 0, lampOn: false };
  const cM = () => +P.c * 1e-6, WN = () => +P.W * 1000;
  function solve() { circ(+P.T, +P.n, P.oil, cM(), flt(), CR); brg(CR.mu, S.nb, WN(), cM() * (flt() === "wbrg" ? 2.2 : 1), BRG); }

  /* ---- 3D ---- */
  const SX = -2.2, SZ = 0.4, PX = -3.8, PY = 1.9, FX = -1.9, FY = 2.15, GY = 4.6, BX = 3.6, BY = 2.95, BZ = 0.4, Rb = 1.0, CV = 0.16, Rs = Rb - CV, ZF = BZ + 0.46;
  const pan = X.add(X.rbox(4.4, 0.95, 1.8, 0.1, own(X, "#e2e8f0", { op: 0.28, r: 0.1 })), SX, 0, SZ); pan.renderOrder = 3; X.tag(pan, "Тосны тогоо (тунгалаг): 4.5 л; сорох хоолой торон шүүртэй");
  const oilLv = X.add(X.box(4.2, 0.5, 1.6, own(X, "#d97706", { op: 0.55, r: 0.2 })), SX, 0.05, SZ); oilLv.renderOrder = 2;
  X.add(X.cyl(0.07, 0.07, 1.3, "#94a3b8", { m: 0.7 }), PX, 0.2, SZ); X.tag(X.add(X.cyl(0.22, 0.22, 0.12, "#64748b", { m: 0.6 }), PX, 0.12, SZ), "Сорох хоолойн торон шүүр (бөглөрвөл өндөр эргэлтэд насос «өлсөнө»)");
  const ph = X.add(X.rbox(1.4, 0.95, 0.55, 0.08, own(X, "#e0f2fe", { op: 0.3, r: 0.1 })), PX, PY - 0.47, SZ); ph.renderOrder = 3; X.tag(ph, "Гадна арааны тосны насос (V_g = 10 см³/эрг): Q_онол = V_g·n, дотоод алдагдал ∝ p/μ");
  const gM = X.mat("#94a3b8", { m: 0.8, r: 0.3 }), gA = X.add(new T.Mesh(gearG(0.27, 11, 0.36), gM), PX - 0.29, PY, SZ), gB = X.add(new T.Mesh(gearG(0.27, 11, 0.36), gM), PX + 0.29, PY, SZ);
  const rvT = X.add(new T.Mesh(cylG(0.13, 0.95, 18, "x"), own(X, "#e0f2fe", { op: 0.3, r: 0.1 })), PX + 1.25, PY + 0.25, SZ); rvT.renderOrder = 3;
  X.tag(rvT, "Ялгах (даралт хязгаарлах) хавхлага: p > 5 бар-т нээгдэж илүүдэл тосыг тогоо руу буцаана");
  const rvP = X.add(new T.Mesh(cylG(0.1, 0.22, 16, "x"), X.mat("#dc2626", { r: 0.4 })), PX + 0.95, PY + 0.25, SZ);
  const rvS = X.add(new T.Mesh(helixG(0.08, 0.5, 6, 0.012).rotateZ(-Math.PI / 2), X.mat("#cbd5e1", { m: 0.85, r: 0.3 })), PX + 1.06, PY + 0.25, SZ);
  X.add(new T.Mesh(tubeG([[PX + 1.7, PY + 0.25, SZ], [PX + 1.95, PY, SZ], [PX + 2.0, 0.9, SZ]], 0.05, 20, 8), X.mat("#b45309", { r: 0.5 })));
  const fil = X.add(X.cyl(0.42, 0.42, 1.0, "#ea580c", { r: 0.45 }), FX, FY, SZ); X.tag(fil, "Тосны шүүр (бүрэн урсгалын): Δp ∝ μQ; Δp > 1.2 бар үед тойруу хавхлага нээгдэж шүүгээгүй тос явна");
  X.add(X.cyl(0.44, 0.44, 0.12, "#334155", { m: 0.6 }), FX, FY + 1.0, SZ);
  const bypM = own(X, "#fecaca", { e: "#ef4444", ei: 0 }); X.add(X.sphere(0.09, bypM), FX + 0.45, FY + 0.95, SZ + 0.2);
  // шугамууд (урсгалтай shader, өнгө — даралт)
  const LN = [[[PX, PY + 0.5, SZ], [PX + 0.4, PY + 0.75, SZ], [FX - 0.4, FY + 1.3, SZ], [FX, FY + 1.12, SZ]], [[FX, FY + 1.12, SZ], [FX, GY, SZ]], [[FX, GY, SZ], [0.6, GY, SZ], [BX - 0.8, GY, SZ], [BX - 0.8, BY + Rb + 0.45, SZ]]].map((pts) => { const m = flowMat("#22c55e", 8, 0.5), me = X.add(new T.Mesh(tubeG(pts, 0.09, 40, 10), m)); me.renderOrder = 4; return m; });
  X.add(X.cyl(0.06, 0.06, 0.4, "#64748b", { m: 0.7 }), 0.6, GY - 0.4, SZ);
  X.tag(X.add(X.cyl(0.45, 0.45, 0.55, "#9ca3af", { m: 0.7, r: 0.3 }), 0.6, 2.75, SZ), "Поршень ба хөргөх цорго: p > 1.8 бар-т цоргоны хавхлага нээгдэж поршенийн доод талыг шүршинэ");
  const gP = gauge(X, { r: 0.42, min: 0, max: 8, step: 1, unit: "бар", sub: "тосны шугам", zones: [[0, 0.5, "#fca5a5"], [6.5, 8, "#fca5a5"]] }); X.add(gP.g, -0.7, GY + 0.55, SZ + 0.05); X.tag(gP.g, "Гол шугамын тосны даралт (манометр)");
  const lampM = own(X, "#7f1d1d", { e: "#ef4444", ei: 0 }); X.tag(X.add(X.sphere(0.2, lampM), 0.05, GY + 0.55, SZ + 0.1), "Тосны даралтын анхааруулах гэрэл (p < 0.5 бар)");
  // тунгалаг гулсах холхивчийн стенд
  X.add(X.box(1.6, BY - Rb - 0.2, 0.9, "#475569", { m: 0.4 }), BX, 0, BZ - 0.25);
  X.add(new T.Mesh(new T.RingGeometry(Rb, Rb + 0.14, 64), X.mat("#64748b", { m: 0.8, r: 0.3 })), BX, BY, ZF + 0.004);
  const shell = X.add(new T.Mesh(new T.CylinderGeometry(Rb + 0.06, Rb + 0.06, 0.9, 48, 1, true).rotateX(Math.PI / 2), own(X, "#e0f2fe", { op: 0.25, r: 0.1, side: true })), BX, BY, BZ); shell.renderOrder = 3;
  X.tag(shell, "Тунгалаг гулсах холхивч (D 55 мм, L 20 мм — завсрыг ×3000 томруулж харуулав): гол ачааллын эсрэг ε-ээр шилжинэ");
  X.add(X.rbox(2.3, 0.4, 1.0, 0.06, "#64748b", { m: 0.6 }), BX, BY + Rb + 0.05, BZ);
  const shaft = new T.Mesh(mergeG([[cylG(Rs, 0.9, 48, "z"), null], [new T.BoxGeometry(0.12, Rs * 1.6, 0.02), M4(0, 0, 0.455)]]), X.mat("#cbd5e1", { m: 0.9, r: 0.2 })); X.add(shaft, BX, BY, BZ);
  X.tag(shaft, "Гол (журнал): эргэлтээр тос завсар руу татагдаж шаантаг даралт үүсгэнэ");
  X.add(X.cyl(0.3, 0.3, 0.7, "#1f2937", { m: 0.5 }), BX, BY, BZ - 1.05).rotation.x = Math.PI / 2;
  const ld = X.add(X.cyl(0.18, 0.18, 0.7, "#2563eb", { m: 0.4 }), BX, BY + Rb + 0.45, BZ); X.tag(ld, "Гидравлик ачааллын цилиндр: холхивчид W хүч өгнө");
  X.add(new T.Mesh(new T.ConeGeometry(0.16, 0.3, 16).rotateX(Math.PI), X.mat("#2563eb")), BX + 1.35, BY + 0.9, ZF); X.add(X.cyl(0.04, 0.04, 0.5, "#2563eb"), BX + 1.35, BY + 1.05, ZF);
  const mkAnn = () => { const g = new T.BufferGeometry(), Pp = new Float32Array((NS + 1) * 6), Cc = new Float32Array((NS + 1) * 6).fill(0.5), idx = []; for (let k = 0; k < NS; k++) { const a = 2 * k; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } g.setIndex(idx); g.setAttribute("position", new T.BufferAttribute(Pp, 3)); g.setAttribute("color", new T.BufferAttribute(Cc, 3)); return { g, Pp, Cc }; };
  const FM = mkAnn(), LM = mkAnn();
  const film = X.add(new T.Mesh(FM.g, basic(X, { vc: true, op: 0.92, side: true })), BX, BY, ZF + 0.01); film.renderOrder = 4; film.frustumCulled = false; X.tag(film, "Тосны үе: өнгө — даралт (хөх → улаан); хамгийн нимгэн хэсэг h_min");
  const lobe = X.add(new T.Mesh(LM.g, basic(X, { vc: true, op: 0.85, side: true })), BX, BY, ZF + 0.012); lobe.renderOrder = 4; lobe.frustumCulled = false; X.tag(lobe, "Даралтын дэлбээ p(θ) (хагас-Зоммерфельдийн нөхцөл, дунд хавтгай)");
  // тосны урсгалын бөөмс (зам дагуу), цорго, дусал
  const pc = new T.CatmullRomCurve3([[PX, 0.3, SZ], [PX, PY - 0.4, SZ], [PX, PY + 0.5, SZ], [PX + 0.4, PY + 0.75, SZ], [FX - 0.4, FY + 1.3, SZ], [FX, FY + 1.2, SZ], [FX, GY - 0.4, SZ], [FX + 0.3, GY, SZ], [0.6, GY, SZ], [BX - 1.1, GY, SZ], [BX - 0.8, GY - 0.2, SZ], [BX - 0.8, BY + Rb + 0.45, SZ]].map((p) => new T.Vector3(...p)));
  const NPA = 200, PATH = new Float32Array(NPA * 3); for (let i = 0; i < NPA; i++) { const v = pc.getPointAt(i / (NPA - 1)); PATH[i * 3] = v.x; PATH[i * 3 + 1] = v.y; PATH[i * 3 + 2] = v.z; }
  const of = puffs(X, NPF, { c: "#fbbf24", size: 0.075, op: 0.95 }); X.add(of.pts); const OU = new Float32Array(NPF), SR = rng(53); for (let i = 0; i < NPF; i++) OU[i] = SR();
  const jt = puffs(X, NJ, { c: "#fcd34d", size: 0.06, op: 0.9 }); X.add(jt.pts); const JV = new Float32Array(NJ * 3), JA = new Float32Array(NJ).fill(-1); let jr = 0;
  const scr = X.screen(2.9, 2.5, { px: 640, bg: "#0b1220" }); X.add(scr.mesh, -6.0, 2.95, 0.1, 0.25); X.tag(scr.mesh, "Хэмжилтийн дэлгэц: шугамын даралт, урсгалын тэнцэл, холхивчийн үзүүлэлт");
  X.add(X.box(3.0, 2.95, 0.1, "#111827"), -6.03, 0, 0.0, 0.25);
  X.label("Насос", [PX, PY + 0.85, SZ + 0.4]); X.label("Ялгах хавхлага", [PX + 1.3, PY + 0.65, SZ + 0.3]); X.label("Шүүр", [FX, FY - 0.25, SZ + 0.6]); X.label("Тогоо", [SX + 1.2, 1.15, SZ + 0.9]); X.label("Гулсах холхивч", [BX, BY + Rb + 1.35, BZ]);
  const lb = X.label("", [BX - 0.3, BY - Rb - 1.0, ZF + 0.4]), lbl = X.label("", [0, 6.0, 0], { cls: "big" });

  /* ---- үе / дэлбээг шинэчлэх ---- */
  let fK = "";
  function updFilm() {
    const e = BRG.e, a0 = -Math.PI / 2 + BRG.phi * D2R, ox = e * CV * Math.cos(a0), oy = e * CV * Math.sin(a0), key = Math.round(e * 2000) + "|" + Math.round(BRG.phi * 4); if (key === fK) return; fK = key;
    shaft.position.set(BX + ox, BY + oy, BZ); const pk = BRG.pk || 1;
    for (let k = 0; k <= NS; k++) {
      const a = k / NS * TAU, th = ((a - a0 - Math.PI) % TAU + 2 * TAU) % TAU, pn = th < Math.PI ? Math.sin(th) / (1 + e * Math.cos(th)) ** 3 / pk : 0, ca = Math.cos(a), sa = Math.sin(a), o = k * 6;
      FM.Pp[o] = Rb * ca; FM.Pp[o + 1] = Rb * sa; FM.Pp[o + 2] = 0; FM.Pp[o + 3] = ox + Rs * ca; FM.Pp[o + 4] = oy + Rs * sa; FM.Pp[o + 5] = 0;
      const r1 = Rb + 0.15, r2 = r1 + 0.01 + 0.95 * clamp(pn, 0, 1); LM.Pp[o] = r1 * ca; LM.Pp[o + 1] = r1 * sa; LM.Pp[o + 2] = 0; LM.Pp[o + 3] = r2 * ca; LM.Pp[o + 4] = r2 * sa; LM.Pp[o + 5] = 0;
      cmapRGB(PCOL, clamp(pn, 0, 1), _c); for (let q = 0; q < 2; q++) { const w = clamp(pn, 0, 1) * 0.9; FM.Cc[o + q * 3] = lin(lerp(0.96, _c[0], w)); FM.Cc[o + q * 3 + 1] = lin(lerp(0.62, _c[1], w)); FM.Cc[o + q * 3 + 2] = lin(lerp(0.04, _c[2], w)); LM.Cc[o + q * 3] = lin(_c[0]); LM.Cc[o + q * 3 + 1] = lin(_c[1]); LM.Cc[o + q * 3 + 2] = lin(_c[2]); }
    }
    FM.g.attributes.position.needsUpdate = FM.g.attributes.color.needsUpdate = LM.g.attributes.position.needsUpdate = LM.g.attributes.color.needsUpdate = true; FM.g.computeBoundingSphere(); LM.g.computeBoundingSphere();
  }
  const _c = [0, 0, 0];

  /* ---- сорил, бүртгэл ---- */
  let SW = [], STR = null, used = new Set(), scK = "";
  const SWB = new Float32Array(80 * 2); let nsw = 0;
  const regime = (l) => l > 3 ? "шингэн (гидродинамик)" : l > 1 ? "хольмог" : "хилийн";
  function rec(kind, extra) {
    X.row([kind || "Бүртгэл", Math.round(+P.n), `${OILS[P.oil][0]}, ${P.T} °C`, +CR.nu.toFixed(1), +CR.pg.toFixed(2), +CR.Qth.toFixed(1), +CR.Qrv.toFixed(1), CR.byp ? "тойруу НЭЭЛТТЭЙ" : `Δp ${nf(CR.dpf, 2)} бар`, `${nf(BRG.e, 3)} / ${nf(BRG.hmin, 2)}`, +BRG.lam.toFixed(2), +BRG.f.toFixed(4), extra || `${regime(BRG.lam)}; S = ${BRG.S.toExponential(2)}${CR.pg < 0.5 ? "; ДАРАЛТ БАГА!" : ""}${CR.cav ? "; насос өлсөж байна (кавитац)" : ""}`]);
    if (!kind) { used.add(`c${P.c}|${P.W}`); if ([...used].filter((u) => u[0] === "c").length >= 2) X.step(3); }
  }
  function startSweep(k) {
    if (S.job) return X.note("Хэмжилт явж байна — дуусахыг хүлээнэ үү", true);
    if (k === "pn") { S.job = { k, i: 0, n: 33, acc: 0 }; nsw = 0; X.note(`p(n) муруй: 600 → 7000 эрг/мин, ${OILS[P.oil][0]}, ${P.T} °C`); }
    else { S.job = { k, i: 0, n: 32, acc: 0, buf: [] }; X.note(`Штрибекийн муруй: холхивчийн стенд 6000 → 1 эрг/мин, W = ${P.W} кН, ${P.T} °C`); }
  }
  function sweepStep() {
    const j = S.job, f = flt();
    if (j.k === "pn") { const n = 600 + j.i * 200; circ(+P.T, n, P.oil, cM(), f, TMP); SWB[nsw * 2] = n; SWB[nsw * 2 + 1] = TMP.pg; nsw++; S.nShow = n; S.pShow = TMP.pg; if (TMP.Qrv > 0) j.rv = j.rv || n; if (TMP.byp) j.bp = 1; if (TMP.cav) j.cv = j.cv || n; if (TMP.burst) j.bu = 1; }
    else { const n = 6000 * (1 / 6000) ** (j.i / (j.n - 1)); S.nb = n; brg(CR.mu, n, WN(), cM() * (f === "wbrg" ? 2.2 : 1), TMB); j.buf.push([+Math.log10(TMB.hers).toFixed(3), +TMB.f.toPrecision(4), TMB.lam, n, TMB.hmin, TMB.e]); }
    j.i++;
    if (j.i >= j.n) {
      S.job = null;
      if (j.k === "pn") {
        const pts = []; for (let i = 0; i < nsw; i++) pts.push([SWB[i * 2], +SWB[i * 2 + 1].toFixed(2)]); const p800 = pts.find((q) => q[0] >= 800)[1], pmx = Math.max(...pts.map((q) => q[1]));
        SW.push({ T: +P.T, oil: P.oil, pts }); if (SW.length > 4) SW.shift(); S.nShow = null;
        X.row(["p(n) муруй", "600–7000", `${OILS[P.oil][0]}, ${P.T} °C`, +CR.nu.toFixed(1), `${p800} @800 / max ${pmx}`, +(0.01 * 7000).toFixed(0), j.rv ? `нээгдэв @${j.rv}` : "хаалттай", j.bp ? "тойруу нээгдсэн" : "хэвийн", "—", "—", "—", `${p800 < 0.5 ? "СУЛ ЭРГЭЛТЭД ДАРАЛТ БАГА; " : ""}${j.cv ? `насос ${j.cv} эрг/мин-ээс өлсөнө; ` : ""}${j.bu ? "p > 12 бар — шүүр/жийргэвч цоорох эрсдэл; " : ""}ялгах ${j.rv ? "хавхлага ажилласан" : "хавхлага нээгдээгүй"}`]);
        if (j.rv || j.bp) X.step(2); used.add(+P.T <= 40 ? "cold" : +P.T >= 90 ? "hot" : "mid"); if (used.has("cold") && used.has("hot")) X.step(0);
      } else {
        STR = { T: +P.T, W: +P.W, c: +P.c, oil: P.oil, pts: j.buf.map((q) => [q[0], q[1]]) }; S.nb = +P.n;
        const mi = j.buf.reduce((m, q, i) => (q[1] < j.buf[m][1] ? i : m), 0), q = j.buf[mi], bd = j.buf.find((r) => r[2] < 1);
        X.row(["Штрибек", "6000 → 1", `${OILS[P.oil][0]}, ${P.T} °C`, +CR.nu.toFixed(1), "—", "—", "—", "—", `${nf(q[5], 3)} / ${nf(q[4], 2)}`, +q[2].toFixed(2), +q[1].toFixed(4), `f_min ${nf(q[1], 4)} @ ${Math.round(q[3])} эрг/мин (ηN/P ≈ ${(10 ** q[0]).toExponential(2)}); хилийн муж (Λ < 1) ${bd ? `< ${Math.round(bd[3])} эрг/мин` : "хүрээгүй"}`]);
        used.add("str"); X.step(4);
      }
      solve(); setChart();
    }
  }
  function sample() {
    const f = flt(), k = P.oil, d = f === "dil" ? 0.62 : 1, v40 = nuT(k, 40) * d ** 0.85, v100 = nuT(k, 100) * d, drop = 1 - v100 / OILS[k][2], fp = f === "dil" ? 165 : 222;
    X.row(["Тосны дээж", "—", OILS[k][0], +v100.toFixed(2), "—", "—", "—", "—", "—", "—", "—", `ν40 = ${nf(v40, 1)}, ν100 = ${nf(v100, 2)} мм²/с → ${sae(v100)} (шинэ: ${sae(OILS[k][2])}); ν100 өөрчлөлт ${nf(-drop * 100, 0)} %; асах цэг ≈ ${fp} °C${drop > 0.15 ? " → ТҮЛШЭЭР ШИНГЭРСЭН" : " → хэвийн"}`]);
    used.add("smp"); X.step(5);
  }

  /* ---- график ---- */
  function setChart() {
    X.bars(null); const cv = P.cv;
    if (cv === "nu") {
      const ks = Object.keys(OILS); chart(X, { x: "Тосны T, °C", y: "ν, мм²/с (лог)", type: "line", logy: true, series: ks.map((k, i) => ({ n: OILS[k][0], c: ["#0ea5e9", "#22c55e", "#f59e0b", "#a16207", "#dc2626", "#7c3aed"][i] })).concat([{ n: "Ажлын цэг", c: "#0f172a" }]), xr: [-30, 150] });
      ks.forEach((k, i) => { const a = []; for (let T0 = -30; T0 <= 150; T0 += 5) a.push([T0, +nuT(k, T0).toPrecision(4)]); X.plotSet(i, a); }); X.plotSet(ks.length, [[+P.T, +CR.nu.toPrecision(4)]]); used.add("nu"); X.step(1); return;
    }
    if (cv === "str") {
      chart(X, { x: "lg(ηN/P) — Херсийн тоо", y: "Үрэлтийн коэффициент f (лог)", type: "both", logy: true, series: [{ n: STR ? `Штрибек: ${OILS[STR.oil][0]}, ${STR.T} °C, W ${STR.W} кН, c ${STR.c} мкм` : "«Штрибекийн муруй» товчоор авна", c: "#7c3aed" }, { n: "Одоогийн ажлын цэг", c: "#dc2626" }] });
      X.plotSet(0, STR ? STR.pts : []); X.plotSet(1, [[+Math.log10(BRG.hers).toFixed(3), +BRG.f.toPrecision(4)]]); return;
    }
    if (cv === "pth") {
      const a = [], e = BRG.e, K = BRG.pmax / (BRG.pk || 1); for (let d = 0; d <= 360; d += 4) { const th = d * D2R; a.push([d, th < Math.PI ? +(K * Math.sin(th) / (1 + e * Math.cos(th)) ** 3).toFixed(3) : 0]); }
      chart(X, { x: "θ — хамгийн зузаан үеэс эргэлтийн зүгт, °", y: "Үеийн даралт p, МПа", type: "line", series: [{ n: `ε = ${nf(e, 3)}, φ = ${nf(BRG.phi, 1)}°, p_max = ${nf(BRG.pmax, 1)} МПа`, c: "#dc2626" }], xr: [0, 360], lines: [{ x: 180, n: "h_min", c: "#2563eb" }] });
      X.plotSet(0, a); return;
    }
    const C = ["#dc2626", "#2563eb", "#16a34a", "#f59e0b"];
    chart(X, { x: "Хөдөлгүүрийн эргэлт n, эрг/мин", y: "Гол шугамын даралт p, бар", type: "line", series: SW.map((s, i) => ({ n: `${OILS[s.oil][0]}, ${s.T} °C`, c: C[i] })).concat([{ n: "Одоогийн цэг", c: "#0f172a" }]), xr: [0, 7000], yr: [0, 8], lines: [{ y: 0.5, n: "анхааруулга 0.5 бар", c: "#ef4444" }, { y: 5, n: "ялгах 5 бар", c: "#94a3b8" }] });
    SW.forEach((s, i) => X.plotSet(i, s.pts)); X.plotSet(SW.length, [[+P.n, +CR.pg.toFixed(2)]]);
  }
  function drawScr() {
    const j = S.job, nS = S.nShow ?? +P.n, pS = S.nShow != null ? S.pShow : CR.pg;
    const key = [Math.round(nS), Math.round(pS * 100), Math.round(S.nb), P.T, P.oil, P.c, P.W, flt(), j ? j.i : -1].join("|"); if (key === scK) return; scK = key;
    scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, j ? (j.k === "pn" ? `p(n) ХЭМЖИЛТ ${j.i}/${j.n}` : `ШТРИБЕК ${j.i}/${j.n}`) : `n = ${Math.round(nS)} эрг/мин`, 14, 24, { f: F(22, 800), c: j ? "#fbbf24" : "#7dffb2" });
      const R = [["p шугам / насос", `${nf(pS, 2)} / ${nf(CR.p, 2)} бар`], ["Q онол / сорсон", `${nf(CR.Qth, 1)} / ${nf(CR.Qin, 1)} л/мин`], ["Q алдагдал / ялгах", `${nf(CR.Ql, 1)} / ${nf(CR.Qrv, 1)}`], ["Q холхивч / цорго", `${nf(CR.Qb, 1)} / ${nf(CR.Qj, 1)}`], ["Шүүр Δp", CR.byp ? "ТОЙРУУ НЭЭЛТТЭЙ" : `${nf(CR.dpf, 2)} бар`],
        ["ν / μ", `${nf(CR.nu, 1)} мм²/с / ${nf(CR.mu * 1000, 1)} мПа·с`], ["Холхивч n", `${Math.round(S.nb)} эрг/мин`], ["ε / φ", `${nf(BRG.e, 3)} / ${nf(BRG.phi, 1)}°`], ["h_min / Λ", `${nf(BRG.hmin, 2)} мкм / ${nf(BRG.lam, 1)}`], ["S / f", `${BRG.S.toExponential(2)} / ${nf(BRG.f, 4)}`]];
      R.forEach(([n, v], k) => { const y = 62 + k * 37; txt(c, n, 14, y, { f: F(17, 700), c: "#94a3b8" }); txt(c, v, W - 14, y, { f: F(18, 800), c: /ТОЙРУУ/.test(v) ? "#f87171" : "#e2e8f0", a: "right" }); });
      txt(c, `Горим: ${regime(BRG.lam)}`, 14, H - 20, { f: F(18, 800), c: BRG.lam < 1 ? "#f87171" : BRG.lam < 3 ? "#fbbf24" : "#7dffb2" });
    });
  }

  const I = {
    title: "Тосолгооны систем: араат насос, ялгах хавхлага, шүүр, гулсах холхивчийн тосны үе, Штрибекийн муруй",
    goal: "Хөдөлгүүрийн тосолгооны тойрогт эргэлт, тосны анги ба температураас <b>шугамын даралт p(n)</b> хэрхэн тогтохыг (насосны урсгал − дотоод алдагдал − хэрэглэгчид) хэмжих; <b>ялгах хавхлага</b> ба <b>шүүрийн тойруу</b>-г ажиглах; тунгалаг гулсах холхивчид <b>ε, h_min, Зоммерфельдийн тоо</b>, даралтын дэлбээг харж, <b>Штрибекийн муруй</b>-гаар хольмог/хилийн үрэлтийн мужийг тодорхойлох; даралтын муруй ба тосны дээжээр <b>нуугдмал гэмтлийг оношлох</b>.",
    kit: ["Тунгалаг тосны тогоо, сорох хоолой торон шүүртэй", "Гадна арааны тосны насос (10 см³/эрг), ялгах хавхлага (5 бар)", "Бүрэн урсгалын шүүр, тойруу хавхлага (1.2 бар)", "Гол шугам, поршень хөргөх цорго, манометр 0–8 бар, анхааруулах гэрэл", "Тунгалаг гулсах холхивчийн стенд (D 55 мм, L 20 мм), гидравлик ачаалал, моментын мэдрэгч", "Термостаттай тос халаагч/хөргөгч (−30…150 °C)", "Тосны дээжийн вискозиметр (40 ба 100 °C)"],
    theory: "<p><b>ν(T):</b> Вальтерийн тэгшитгэл (ASTM D341) lg lg(ν + 0.7) = A − B·lg T; хоёр цэгээр (ν<sub>40</sub>, ν<sub>100</sub>) A, B олно. μ = ρν. SAE J300: ν<sub>100</sub> 9.3–12.5 мм²/с → SAE 30, 12.5–16.3 → SAE 40 гэх мэт; W анги — хүйтэнд эргүүлэх, шахах чадвар.</p>" +
      "<p><b>Тойрог:</b> Q<sub>онол</sub> = V<sub>g</sub>·n; насосны дотоод алдагдал Q<sub>л</sub> = C<sub>s</sub>·p/μ (халуун тос, элэгдсэн насос → их); хэрэглэгчид Q<sub>холх</sub> ∝ c³·p/μ (завсрын куб!), цорго ∝ √(p − p<sub>нээх</sub>). Тэнцвэр Q<sub>онол</sub> − Q<sub>л</sub> − Q<sub>ялгах</sub> = ΣQ<sub>хэрэгл</sub> → p. Хүйтэн тосонд шүүрийн Δp ∝ μQ их → тойруу нээгдэнэ; өндөр эргэлтэд сорох талын эсэргүүцэл насосыг «өлсгөнө».</p>" +
      "<p><b>Гулсах холхивч (Оквиркийн богино холхивч):</b> W = μUL³/(4c²)·ε·√(π²(1 − ε²) + 16ε²)/(1 − ε²)², tan φ = π√(1 − ε²)/(4ε), h<sub>min</sub> = c(1 − ε). Үеийн даралт p(θ) = 3μU/(Rc²)·(L²/4 − z²)·ε sin θ/(1 + ε cos θ)³ (0 &lt; θ &lt; π). Зоммерфельдийн тоо S = (R/c)²·μN/P, P = W/(LD).</p>" +
      "<p><b>Штрибек:</b> f нь Херсийн тоо ηN/P-ээс хамаарна: шингэн мужид f ∝ ηN/P, хурд/зуурамтгай чанар буурахад Λ = h<sub>min</sub>/σ буурч <b>хольмог</b> (1 &lt; Λ &lt; 3), <b>хилийн</b> (Λ &lt; 1, f ≈ 0.1) үрэлтэд шилжинэ. Энд f = (1 − α)f<sub>гд</sub> + α·0.12, α = 1/(1 + (Λ/1.3)⁴).</p>",
    safety: "Халуун тос (100 °C+) түлэгдэл үүсгэнэ — тогоо, шүүрийг хөргөсний дараа салга; эргэлдэх араа, гол, муфтын хамгаалалтыг бүү авч ажиллуул; даралттай шугамыг салгахын өмнө даралтыг буулга; асгарсан тос гулгаа үүсгэнэ — даруй арчиж, хаягдал тосыг тусгай саванд цуглуул; ачааллын цилиндрийн хүчийг стендийн хязгаараас бүү хэтрүүл.",
    steps: ["Хүйтэн (≤ 40 °C) ба халуун (≥ 90 °C) тосонд p(n) муруй авах", "Тосны ангиудын ν(T)-ийг Вальтерийн графикаар харьцуулах", "Ялгах хавхлага нээгдэх, шүүрийн тойруу ажиллах нөхцөлийг олох", "Завсар c ба ачаалал W-ийг өөрчилж ε, h_min, S-ийг бүртгэх", "Штрибекийн муруй авч хольмог үрэлтийн мужийг тодорхойлох", "Тосны дээж шинжлэх", "Нуугдмал гэмтлийг оношлох"],
    params: [
      { k: "n", n: "Хөдөлгүүрийн эргэлт n", u: "эрг/мин", min: 600, max: 7000, step: 100, v: 800 },
      { k: "T", n: "Тосны температур", u: "°C", min: -30, max: 150, step: 5, v: 100 },
      { k: "oil", n: "Тосны анги", opts: Object.entries(OILS).map(([k, v]) => [k, `${v[0]} (ν100 = ${v[2]})`]), v: "5w30" },
      { k: "c", n: "Холхивчийн радиал завсар c", u: "мкм", min: 15, max: 90, step: 5, v: 30 },
      { k: "W", n: "Холхивчийн ачаалал W", u: "кН", min: 2, max: 30, step: 1, v: 12 },
      { k: "flt", n: "Гэмтэл", opts: [["none", "Гэмтэлгүй"], ["hid", "Нуугдмал (оношлох)"], ...Object.entries(LUBEF).filter(([k]) => k !== "none")], v: "none" },
      { k: "cv", n: "График", opts: [["pn", "Шугамын даралт p(n)"], ["nu", "ν(T) — Вальтер"], ["str", "Штрибекийн муруй"], ["pth", "Холхивчийн үеийн даралт p(θ)"]], v: "pn" },
      { k: "dx", n: "Онош (нуугдмал гэмтэл)", opts: Object.entries(LUBEF), v: "none" },
    ],
    actions: [{ k: "pn", n: "p(n) муруй авах", pri: true, icon: "play" }, { k: "str", n: "Штрибекийн муруй", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "smp", n: "Тосны дээж шинжлэх", icon: "flask" }, { k: "dxok", n: "Оношоо шалгах", icon: "check" }, { k: "new", n: "Шинэ хөдөлгүүр (гэмтэл)", icon: "shuffle" }],
    chart: { x: "n, эрг/мин", y: "p, бар", type: "line", series: [{ n: "p" }] },
    cols: ["Сорил", "n, эрг/мин", "Тос / T", "ν, мм²/с", "p_шугам, бар", "Q_насос, л/мин", "Ялгах хавхлага", "Шүүр", "ε / h_min, мкм", "Λ", "f", "Тэмдэглэл"],
    view: { pos: [-0.9, 5.0, 14.8], target: [-0.9, 2.5, 0.2] },
    reset() {
      gen(); S.job = null; S.nb = +P.n; S.nShow = null; SW = []; STR = null; used = new Set(); scK = ""; fK = ""; X.result(null);
      JA.fill(-1); jt.P.fill(-999); jt.upd(); solve(); updFilm(); drawScr(); setChart(); gP.set(CR.pg); S.pgV = CR.pg;
    },
    onParam(k) {
      if (k === "n" && !S.job) S.nb = +P.n;
      solve(); if (k !== "dx") setChart();
      if (k === "oil" || k === "T") used.add("o" + P.oil);
      if (k === "flt") X.note(P.flt === "hid" ? "Нуугдмал гэмтэл идэвхтэй — p(n) муруй, тосны дээжээр оношилно" : `Гэмтэл: ${LUBEF[P.flt] || "—"}`);
      if ((k === "T" || k === "n") && CR.pg < 0.5) X.note(`Тосны даралт ${nf(CR.pg, 2)} бар — анхааруулах гэрэл асав!`, true);
      if (CR.burst) X.note("Даралт 12 бар-аас давлаа — шүүрийн жийргэвч цоорох эрсдэлтэй!", true);
    },
    onAction(k) {
      if (k === "pn" || k === "str") startSweep(k);
      else if (k === "rec") rec();
      else if (k === "smp") sample();
      else if (k === "dxok") {
        const tr = flt(), ok = P.dx === tr, ev = { none: "даралт, дээж хэвийн", wbrg: "халуун тосонд бүх эргэлтэд даралт бага (холхивчоор алдагдал ∝ c³), h_min бага", rlo: "даралт ≈ 2 бар-аас дээш гарахгүй (хавхлага эрт нээгдэнэ)", rst: "хүйтэн тосонд даралт 10 бар+ хүртэл өснө, ялгах хавхлага огт нээгдэхгүй", pick: "өндөр эргэлтэд даралт тогтмол болж зогсоно, насос өлсөнө (кавитац)", wpump: "сул эргэлтэд (халуун) даралт бага, өндөр эргэлтэд хэвийн; дээж хэвийн", dil: "даралт бага, тосны дээжинд ν100 огцом буурч асах цэг бага" };
        X.result(`<b>Онош:</b> ${LUBEF[P.dx]} — ${ok ? "<b>зөв ✓</b>" : `<b>буруу ✗</b> (бодит: ${LUBEF[tr]})`}. Шинж тэмдэг: ${ev[tr]}.${P.flt !== "hid" ? " (Бодит сорил — «Нуугдмал» горимд.)" : ""} Ашигласан: p(n) муруй ${SW.length}, тосны дээж ${used.has("smp") ? "✓" : "✗"}.`);
        X.step(6); X.row(["Онош", "—", "—", "—", "—", "—", "—", "—", "—", "—", "—", `${LUBEF[P.dx]} — ${ok ? "зөв" : "буруу"}`]);
      } else if (k === "new") { if (S.job) return X.note("Хэмжилт явж байна", true); seed = newSeed(); I.reset(); X.clearRows(); X.note("Шинэ хөдөлгүүр — «Гэмтэл: Нуугдмал» үед өөр гэмтэлтэй"); }
    },
    tick(dt0) {
      const dt = Math.min(dt0, 0.05);
      if (S.job) { S.job.acc += dt; if (S.job.acc >= 0.09) { S.job.acc = 0; sweepStep(); if (S.job && S.job.k === "str") { brg(CR.mu, S.nb, WN(), cM() * (flt() === "wbrg" ? 2.2 : 1), BRG); } } }
      const nS = S.nShow ?? +P.n, pT = S.nShow != null ? S.pShow : CR.pg;
      S.pgV += (pT - S.pgV) * Math.min(1, dt * 6); gP.set(S.pgV);
      const lamp = S.pgV < 0.5; lampM.emissiveIntensity = lamp ? 2.2 : 0; bypM.emissiveIntensity = CR.byp ? 1.8 : 0;
      S.gang += TAU * Math.min(5, nS / 900) * dt; gA.rotation.z = S.gang; gB.rotation.z = -S.gang + Math.PI / 11;
      const rvx = S.nShow != null ? clamp((S.pShow - CR.pcr) / 1.5, 0, 1) : CR.rvx; rvP.position.x = PX + 0.95 + rvx * 0.25; rvS.scale.x = (0.5 - rvx * 0.25) / 0.5;
      S.ang += TAU * Math.min(4, S.nb / 900) * dt; shaft.rotation.z = S.ang;
      for (let k = 0; k < LN.length; k++) { cmapRGB(PCOL, clamp((k === 0 ? CR.p : S.pgV) / 7, 0, 1), _c); setFlowCol(LN[k], _c); LN[k].uniforms.uOff.value += dt * Math.min(3, CR.Qd / 12); LN[k].uniforms.uFlow.value = clamp(CR.Qd / 6, 0, 1); }
      const sp = Math.min(0.6, CR.Qd / 60 + 0.02) * (nS > 0 ? 1 : 0);
      for (let i = 0; i < NPF; i++) { OU[i] = (OU[i] + dt * sp * (0.8 + 0.4 * ((i * 0.618) % 1))) % 1; const x = OU[i] * (NPA - 1), i0 = x | 0, u = x - i0, i1 = Math.min(NPA - 1, i0 + 1), j = (i * 37) % 11 / 11 - 0.5;
        of.P[i * 3] = lerp(PATH[i0 * 3], PATH[i1 * 3], u) + j * 0.08; of.P[i * 3 + 1] = lerp(PATH[i0 * 3 + 1], PATH[i1 * 3 + 1], u) + ((i * 13) % 7 / 7 - 0.5) * 0.08; of.P[i * 3 + 2] = lerp(PATH[i0 * 3 + 2], PATH[i1 * 3 + 2], u) + ((i * 29) % 5 / 5 - 0.5) * 0.08; }
      of.upd();
      const jon = S.pgV > 1.8, em = jon ? Math.max(1, Math.round(dt * 200 * Math.min(1, CR.Qj / 4))) : 0;
      for (let k = 0; k < em; k++) { const j = jr; jr = (jr + 1) % NJ; jt.P[j * 3] = 0.6; jt.P[j * 3 + 1] = GY - 0.42; jt.P[j * 3 + 2] = SZ; const a = SR() * TAU, s = SR() * 0.35; JV[j * 3] = Math.cos(a) * s; JV[j * 3 + 1] = -2.2 - SR(); JV[j * 3 + 2] = Math.sin(a) * s; JA[j] = 0; }
      for (let j = 0; j < NJ; j++) { if (JA[j] < 0) continue; JA[j] += dt; jt.P[j * 3] += JV[j * 3] * dt; jt.P[j * 3 + 1] += JV[j * 3 + 1] * dt; jt.P[j * 3 + 2] += JV[j * 3 + 2] * dt; if (jt.P[j * 3 + 1] < 3.32 || JA[j] > 1) { JA[j] = -1; jt.P[j * 3 + 1] = -999; } }
      jt.upd();
      if (P.flt !== "none" && flt() === "pick" && CR.cav) oilLv.position.y = 0.05 + Math.sin(performance.now() / 90) * 0.01;
      if (gate10(dt)) { updFilm(); drawScr(); setL(lb, `ε = ${nf(BRG.e, 3)} · h_min = ${nf(BRG.hmin, 2)} мкм · Λ = ${nf(BRG.lam, 1)}`); setL(lbl, S.job ? (S.job.k === "pn" ? `p(n): ${Math.round(nS)} эрг/мин → ${nf(pT, 2)} бар` : `Штрибек: ${Math.round(S.nb)} эрг/мин, f = ${nf(BRG.f, 4)}`) : lamp ? "ТОСНЫ ДАРАЛТ БАГА!" : `${nf(S.pgV, 2)} бар`); }
    },
    read() {
      return [["Гол шугамын даралт", nf(CR.pg, 2), "бар"], ["Насосны гаралтын даралт", nf(CR.p, 2), "бар"], ["Q онол / сорсон / алдагдал", `${nf(CR.Qth, 1)} / ${nf(CR.Qin, 1)} / ${nf(CR.Ql, 1)}`, "л/мин"], ["Q ялгах / холхивч / цорго / бусад", `${nf(CR.Qrv, 1)} / ${nf(CR.Qb, 1)} / ${nf(CR.Qj, 1)} / ${nf(CR.Qo, 1)}`, "л/мин"],
        ["Шүүрийн Δp", CR.byp ? "тойруу нээлттэй" : nf(CR.dpf, 2), "бар"], ["ν / μ", `${nf(CR.nu, 2)} мм²/с / ${nf(CR.mu * 1000, 2)} мПа·с`], ["Эксцентриситет ε / φ", `${nf(BRG.e, 3)} / ${nf(BRG.phi, 1)}°`], ["h_min", nf(BRG.hmin, 2), "мкм"], ["Λ = h_min/σ", nf(BRG.lam, 2)],
        ["Зоммерфельд S", BRG.S.toExponential(3)], ["Херсийн тоо ηN/P", BRG.hers.toExponential(3)], ["Үрэлт f / P_f", `${nf(BRG.f, 4)} / ${nf(BRG.Pf, 0)} Вт`], ["p_max үед", nf(BRG.pmax, 1), "МПа"], ["Горим", regime(BRG.lam)]];
    },
    busy: () => !!S.job,
    snap: () => ({ seed, sw: SW, str: STR, used: [...used] }),
    load(s) {
      if (!s) return;
      if (s.seed >>> 0 && s.seed >>> 0 !== seed) { seed = s.seed >>> 0; gen(); }
      const pp = (a) => Array.isArray(a) ? a.slice(0, 80).filter((q) => Array.isArray(q) && q.length === 2).map((q) => [+q[0] || 0, +q[1] || 0]) : [];
      if (Array.isArray(s.sw)) SW = s.sw.slice(-4).filter((q) => q && OILS[q.oil]).map((q) => ({ T: +q.T || 0, oil: q.oil, pts: pp(q.pts) }));
      STR = s.str && OILS[s.str.oil] ? { T: +s.str.T || 0, W: +s.str.W || 0, c: +s.str.c || 0, oil: s.str.oil, pts: pp(s.str.pts) } : null;
      used = new Set(Array.isArray(s.used) ? s.used.map(String) : []); solve(); setChart();
    },
    dispose() {},
  };
  const gate10 = gate(10);
  return I;
};

/* ======================= turbo — турбо цэнэглэгчийн тохирол ======================= */
const RA = 287, CPA = 1005, CPE = 1150, TREF = 298, PREF = 1e5, RHOREF = PREF / (RA * TREF), LHVG = 43e6, VDT = 2.0e-3, UMAX = 520;
const TCS = { s: { n: "Жижиг (D₂ = 46 мм)", D: 0.046, J: 6e-6 }, m: { n: "Дунд (D₂ = 52 мм)", D: 0.052, J: 9e-6 }, l: { n: "Том (D₂ = 60 мм)", D: 0.060, J: 1.5e-5 } };
const nMax = (cs) => UMAX / (Math.PI * TCS[cs].D) * 60;
// компрессорын шинж: залруулсан урсгалын коэффициент φ, үзүүрийн хурд U → PR, η (помпажийн зүүн тал ба урвуу урсгалын салаатай)
function cmap(U, phi, o) {
  const u = U / 500, phs = 0.035 + 0.035 * u, phc = 0.21 - 0.05 * u * u, prm = (1 + 0.5 * U * U / (CPA * TREF)) ** 3.5, x = (phi - phs) / (phc - phs);
  let g; if (phi >= phs) g = x <= 1 ? 1 - 0.15 * x * x - 0.85 * x ** 6 : -5.4 * (x - 1); else if (phi >= 0) { const z = (phs - phi) / phs; g = 1 - 0.2 * z * z; } else { const z = phi / phs; g = 0.8 + 2 * z * z; }
  const em = 0.77 - 0.10 * ((U - 340) / 220) ** 2, eta = phi >= phs ? em * (1 - ((x - 0.4) / 0.85) ** 2) : em * 0.78 * Math.max(0.05, phi / phs);
  o.pr = Math.max(0.3, 1 + (prm - 1) * g); o.eta = clamp(eta, 0.05, 0.8); o.x = x; o.phs = phs; o.phc = phc; o.prm = prm; return o;
}
const psiN = (pr, k) => { const r = Math.max(pr, (2 / (k + 1)) ** (k / (k - 1))); return Math.sqrt(Math.max(0, 2 * k / (k - 1) * (r ** (2 / k) - r ** ((k + 1) / k)))); };
const noz = (A, pu, pd, Tu, k) => pu >= pd ? A * pu / Math.sqrt(RA * Tu) * psiN(pd / pu, k) : -A * pd / Math.sqrt(RA * Tu) * psiN(pu / pd, k);
// 2.0 л бензин хөдөлгүүр + турбо: Грейцерийн компрессорын шугамын инерц, хураагуурын эзэлхүүнүүд, тохируулагч, хошууны урсгалтай турбин, J·ω·dω/dt
function tsim() {
  const S = { N: 40000, mc: 0.02, p2: 87000, pim: 43500, p3: 95000, xw: 0, vn: 0.5, vi: 0.5, th: 15, M: 0, T2: 300, T2c: 300, T3: 900, T4: 800, eta: 0.6, surge: 0, Pt: 0, Pc: 0, mbo: 0, mt: 0, mwg: 0, me: 0, phi: 0.1, Uc: 100, mcc: 0.05, pr: 1, lam: 1, etat: 0.6 };
  const C = {}, Ac = Math.PI / 4 * 0.045 ** 2, Lc = 0.35, V2 = 3.0e-3, Vim = 2.5e-3, V3 = 0.9e-3;
  function init(o) { Object.assign(S, { N: 40000, mc: 0.02, p2: o.p1, pim: 0.5 * o.p1, p3: o.p1 + 8000, xw: 0, vn: o.vane, vi: o.vane, th: 15, surge: 0 }); }
  function step(h, n, thCmd, o) {
    const cs = TCS[o.cs], D = cs.D, T1 = o.ta + 273.15, p1 = o.p1;
    S.th += (thCmd - S.th) * (1 - Math.exp(-h / 0.04));
    const w = S.N * Math.PI / 30, th = Math.sqrt(T1 / TREF), Uc = w * D / 2 / th, mcc = S.mc * th / (p1 / PREF), phi = mcc / (RHOREF * Uc * D * D), dm = 1e-3 * Math.max(0.02, Math.abs(S.mc));
    const prB = cmap(Uc, (mcc + dm * th / (p1 / PREF)) / (RHOREF * Uc * D * D), C).pr; cmap(Uc, phi, C); const prMap = C.pr, sl = Math.min(0, p1 * (prB - prMap) / dm), kd = Ac / Lc;
    S.mc += h * kd * (p1 * prMap - S.p2) / (1 - h * kd * sl);                                       // Грейцер: сөрөг налууг далд (implicit) аргаар
    S.surge = phi < C.phs ? Math.min(1, S.surge + h * 4) : Math.max(0, S.surge - h * 2);
    const pr = clamp(S.p2 / p1, 1, 6), etc = Math.max(0.3, C.eta); S.T2 = T1 * (1 + (pr ** 0.2857 - 1) / etc); S.eta = C.eta;
    const mab = Math.abs(S.mc), dpic = (o.eic > 0 ? 8000 : 1500) * (mab / 0.12) ** 2, T2c = S.T2 - o.eic * (S.T2 - T1); S.T2c = T2c;
    const p2c = S.p2 - dpic * Math.sign(S.mc), Tim = T2c + 8, ev = 0.86 + 0.07 * Math.exp(-(((n - 3800) / 2000) ** 2)), me = ev * S.pim * VDT * n / (120 * RA * Tim);
    const Ath = 2.2e-3 * (S.th / 100) ** 1.7 + 2e-6, d = p2c - S.pim, mth0 = 0.85 * noz(Ath, p2c, S.pim, T2c, 1.4), G = Math.abs(d) > 1 ? mth0 / d : 0;
    const a2 = RA * T2c / V2, ai = RA * Tim / Vim, dn = (d + h * (a2 * S.mc + ai * me)) / (1 + h * (a2 + ai) * Math.max(0, G)), mth = Math.max(0, G) * dn;
    S.mbo = o.bov && S.p2 - S.pim > 30000 ? noz(3.0e-4, S.p2, p1, S.T2, 1.4) * clamp((S.p2 - S.pim - 30000) / 20000, 0, 1) : 0;
    S.p2 = Math.max(0.3 * p1, S.p2 + h * a2 * (S.mc - mth - S.mbo)); S.pim = clamp(S.pim + h * ai * (mth - me), 5000, 6e5);
    const lf = me * 120 / n / (VDT * RHOREF), T3r = 620 + 260 * Math.min(lf, 2.6) ** 0.6 + 0.03 * n;                // яндангийн T, баяжуулалт T₃ ≤ 950 °C
    S.lam = T3r > 1223 ? clamp(1 - (T3r - 1223) / 500, 0.78, 1) : 1; const T3 = T3r > 1223 ? 1223 + (T3r - 1223) * 0.3 : T3r; S.T3 = T3;
    const mex = me * (1 + 1 / (14.7 * S.lam)), p4 = p1 + 4000 + 6000 * (mex / 0.13) ** 2;
    S.xw += ((o.vgt ? 0 : clamp((S.p2 - p1 - o.wg * 1e5) / 25000, 0, 1)) - S.xw) * (1 - Math.exp(-h / 0.08));
    if (o.vgt === 2) { const e = (S.p2 - p1 - o.wg * 1e5) / 1e5, u = S.vi + 0.8 * e; if ((u > o.vane && u < 1) || (u <= o.vane && e > 0) || (u >= 1 && e < 0)) S.vi += h * 1.5 * e; S.vn = clamp(S.vi + 0.8 * e, o.vane, 1); } else if (o.vgt) S.vn = o.vane;
    const At = o.vgt ? 8.5e-4 * (0.18 + 0.82 * S.vn) : 3.4e-4 * (o.ar / 0.64) ** 0.9, mt = noz(At, S.p3, p4, T3, 1.33), mwg = o.vgt ? 0 : noz(3.0e-4 * S.xw, S.p3, p4, T3, 1.33);
    S.p3 = clamp(S.p3 + h * RA * T3 / V3 * (mex - mt - mwg), p4, 8e5);
    const er = 1 - (p4 / S.p3) ** 0.248, bsr = w * 0.047 / 2 / Math.sqrt(Math.max(1, 2 * CPE * T3 * er)), etat = clamp(0.70 * (1 - ((bsr - 0.65) / 0.6) ** 2), 0.2, 0.7) * (o.vgt ? 0.86 + 0.14 * S.vn : 1);
    const Pt = Math.max(0, mt) * CPE * T3 * er * etat, Pc = mab * CPA * T1 * (pr ** 0.2857 - 1) / etc + (S.mc < 0 ? mab * 3000 : 0), Pf = 60 * (S.N / 1e5) ** 2;
    S.Pt = Pt; S.Pc = Pc; S.mt = mt; S.mwg = mwg; S.etat = etat; S.T4 = T3 * (1 - etat * er); S.bsr = bsr;
    S.N = Math.max(600, w + h * (0.96 * Pt - Pc - Pf) / (cs.J * w)) * 30 / Math.PI;
    const eti = 0.37 - 0.025 * Math.max(0, S.pim / 1e5 - 1.6), Pi = eti * me * LHVG / 14.7, Pp = (S.p3 - S.pim) * VDT * n / 120, fm = (0.8 + 0.12 * n / 1000 + 0.02 * (n / 1000) ** 2) * 1e5;
    S.M = (Pi - Pp - fm * VDT * n / 120) / (TAU * n / 60); S.me = me; S.phi = phi; S.Uc = Uc; S.mcc = mcc; S.pr = pr; S.p4 = p4;
  }
  return { S, step, init };
}
const TCOL2 = ["#dc2626", "#2563eb", "#16a34a", "#f59e0b"], ECOL = [[0.5, "#e0f2fe"], [0.62, "#86efac"], [0.7, "#facc15"], [0.76, "#f97316"]];

SYS.turbo = (X) => {
  const P = X.p, LOW = isLow(), NPI = LOW ? 220 : 520, NPE = LOW ? 220 : 520;
  const live = tsim(), O = {}, R = {};
  function opts(o = O) { o.cs = P.cs; o.ar = +P.ar; o.vgt = P.tt === "vgt" ? 2 : P.tt === "vgtm" ? 1 : 0; o.vane = +P.vane; o.wg = +P.wg; o.eic = +P.eic; o.p1 = +P.p1 * 1000; o.ta = +P.ta; o.bov = !!P.bov; return o; }
  const cfgName = (o) => `${o.cs.toUpperCase()}, ${o.vgt ? `VGT ${o.vgt === 2 ? "PI" : "гар"} ${o.vane}` : `WG A/R ${o.ar}`}, ${o.wg} бар`;

  /* ---- 3D ---- */
  const TY = 4.3, CXW = -1.0, TXW = 1.0;
  X.tag(X.add(X.rbox(3.0, 2.6, 1.6, 0.1, "#6b7280", { m: 0.5, r: 0.45 }), 0, 0, -0.3), "2.0 л бензин хөдөлгүүр (4 цилиндр): эзлэхүүний дүүргэлт η_v, индикатор ашигт үйл 0.37");
  X.add(X.rbox(3.1, 0.55, 1.65, 0.08, "#9ca3af", { m: 0.6 }), 0, 2.6, -0.3); X.add(X.rbox(2.7, 0.3, 1.3, 0.08, "#b91c1c", { r: 0.4 }), 0, 3.15, -0.3);
  X.add(X.rbox(0.5, 1.4, 1.4, 0.08, "#94a3b8", { m: 0.6 }), -1.75, 1.0, -0.3);
  X.tag(X.add(X.box(0.35, 1.25, 1.2, "#475569", { m: 0.6 }), 1.68, 1.05, -0.3), "Яндангийн коллектор → турбин");
  const tm = new T.Group(); X.add(tm, 0, TY, 0);
  X.tag(X.add(new T.Mesh(cylG(0.42, 1.1, 28, "x"), X.mat("#9ca3af", { m: 0.8, r: 0.3 })), 0, TY, 0), "Төв (холхивчийн) их бие: тосоор тослогдож, усаар хөргөгдөнө; гол 150–220 мянган эрг/мин");
  const cvol = X.add(new T.Mesh(new T.TorusGeometry(0.72, 0.3, 14, 40).rotateY(Math.PI / 2), own(X, "#e2e8f0", { op: 0.3, r: 0.15 })), CXW, TY, 0); cvol.renderOrder = 3;
  X.tag(cvol, "Компрессорын улит (тунгалаг): агаарыг шахаж PR = p₂/p₁ үүсгэнэ, T₂ = T₁(1 + (PR^0.286 − 1)/η_к)");
  const tvM = own(X, "#57534e", { e: "#ff5a1f", ei: 0, m: 0.6, r: 0.4, op: 0.55 }), tvol = X.add(new T.Mesh(new T.TorusGeometry(0.72, 0.3, 14, 40).rotateY(Math.PI / 2), tvM), TXW, TY, 0);
  tvol.renderOrder = 3; X.tag(tvol, "Турбины улит (ширэм): яндангийн хийн энергийг гол руу; A/R — хошууны хэмжээ");
  const wheel = (r, nb, col) => new T.Mesh(mergeG([[new T.ConeGeometry(r * 0.35, r * 0.9, 18).rotateZ(Math.PI / 2), null], ...Array.from({ length: nb }, (_, k) => [new T.BoxGeometry(r * 0.75, r * 0.95, 0.03), M4(0, Math.cos(k / nb * TAU) * r * 0.5, Math.sin(k / nb * TAU) * r * 0.5, k / nb * TAU, 0.35, 0)])]), X.mat(col, { m: 0.85, r: 0.25 }));
  const cw = wheel(0.55, 10, "#e5e7eb"), tw = wheel(0.5, 11, "#a8a29e"); cw.position.x = CXW; tw.position.x = TXW; tw.rotation.y = Math.PI; tm.add(cw); tm.add(tw);
  const shaftT = new T.Mesh(cylG(0.06, 2.2, 12, "x"), X.mat("#cbd5e1", { m: 0.9, r: 0.2 })); tm.add(shaftT);
  X.tag(cw, "Компрессорын дугуй (хөнгөн цагаан): U₂ = ωD₂/2 ≤ 520 м/с"); X.tag(tw, "Турбины дугуй (Inconel): BSR = U/c_s ≈ 0.7-д ашигт үйл хамгийн их");
  const vanes = new T.InstancedMesh(new T.BoxGeometry(0.04, 0.24, 0.34), X.mat("#facc15", { m: 0.6, r: 0.35 }), 11); X.add(vanes); X.tag(vanes, "VGT чиглүүлэгч хавтас: хаахад турбины хошуу нарийсч, бага эргэлтэд хурдан цэнэглэнэ");
  const wgFlap = X.add(new T.Mesh(cylG(0.16, 0.03, 16, "x"), X.mat("#78716c", { m: 0.7 })), TXW + 0.62, TY + 0.25, 0.25);
  const wgAct = X.add(X.cyl(0.2, 0.2, 0.35, "#1d4ed8", { m: 0.4 }), TXW + 0.2, TY + 0.95, 0.55); wgAct.rotation.z = Math.PI / 2; X.tag(wgAct, "Wastegate-ийн актуатор: p₂ − p₁ > пүршний тохиргоо үед хавхлагыг нээж хийг турбиныг тойруулна");
  const wgRod = X.add(X.cyl(0.02, 0.02, 0.55, "#e5e7eb"), TXW + 0.45, TY + 0.6, 0.45);
  // хоолойнууд (тунгалаг), интеркулер, тохируулагч, агаар шүүр, яндан
  const pipe = (pts, r, c, op) => { const m = X.add(new T.Mesh(tubeG(pts, r, 48, 10), own(X, c, { op, r: 0.2 }))); m.renderOrder = 3; return m; };
  const PIN = [[-6.4, TY, 0], [-3.0, TY, 0], [CXW - 0.6, TY, 0], [CXW, TY, 0], [CXW, TY + 0.85, 0], [-2.2, TY + 1.05, 0.5], [-4.6, TY - 0.6, 0.6], [-4.6, 3.0, 0.6], [-4.6, 1.3, 0.6], [-3.2, 1.05, 0.6], [-2.3, 1.7, 0.4], [-1.7, 1.7, 0.1]];
  const PEX = [[1.75, 1.6, 0.3], [2.4, 2.2, 0.3], [2.2, 3.3, 0.1], [TXW, TY - 0.85, 0], [TXW, TY, 0], [TXW + 0.8, TY, 0], [3.4, TY, 0], [4.0, 3.3, 0], [4.0, 0.5, 0.2]];
  pipe(PIN.slice(0, 3), 0.22, "#bfdbfe", 0.3); pipe(PIN.slice(4, 7), 0.17, "#bfdbfe", 0.3); pipe(PIN.slice(8, 12), 0.17, "#bfdbfe", 0.3); pipe(PEX.slice(0, 4), 0.2, "#fed7aa", 0.3); pipe(PEX.slice(5), 0.22, "#d6d3d1", 0.3);
  X.tag(X.add(X.rbox(1.0, 1.0, 1.0, 0.1, "#1f2937", { r: 0.6 }), -6.6, TY - 0.5, 0), "Агаар шүүр: p₁ — орчны даралт (Улаанбаатарт ≈ 87 кПа)");
  const ic = X.add(X.rbox(1.9, 2.4, 0.32, 0.05, "#94a3b8", { m: 0.6, r: 0.35 }), -4.6, 0.9, 0.95); X.tag(ic, "Завсрын хөргөгч (интеркулер): T₂c = T₂ − ε(T₂ − T₁), Δp ∝ ṁ²; хүйтэн агаар нягт → дүүргэлт ихэснэ");
  const [icv, icx] = canvas(128, 128); icx.fillStyle = "#cbd5e1"; icx.fillRect(0, 0, 128, 128); icx.strokeStyle = "#475569"; icx.lineWidth = 2; for (let y = 4; y < 128; y += 8) { icx.beginPath(); icx.moveTo(0, y); icx.lineTo(128, y); icx.stroke(); }
  X.add(new T.Mesh(new T.PlaneGeometry(1.7, 2.2), basic(X, { map: ctex(icv) })), -4.6, 2.1, 1.115);
  X.add(new T.Mesh(cylG(0.26, 0.5, 20, "x"), X.mat("#475569", { m: 0.7 })), -2.6, 1.55, 0.45); const tDisc = X.add(new T.Mesh(cylG(0.22, 0.02, 20, "x"), X.mat("#e5e7eb", { m: 0.8 })), -2.6, 1.55, 0.45);
  X.tag(tDisc, "Тохируулагч (дроссель): A_th ∝ θ^1.7 — огцом нээхэд турбо хоцорч хариу өгнө");
  const bovM = X.add(X.cyl(0.13, 0.13, 0.3, "#16a34a", { r: 0.4 }), -2.2, TY + 1.15, 0.5); X.tag(bovM, "Гаргах (blow-off) хавхлага: тохируулагч хаагдахад p₂ − p_im > 0.3 бар үед нээж помпажаас хамгаална");
  X.add(X.rbox(0.9, 0.6, 0.6, 0.08, "#57534e", { m: 0.5 }), 4.0, 1.4, 0.2);
  const gB = gauge(X, { r: 0.42, min: -0.6, max: 1.6, step: 0.4, unit: "бар", sub: "цэнэглэлт p₂ − p₁" }); X.add(gB.g, -3.4, 6.0, -0.4); X.tag(gB.g, "Цэнэглэлтийн манометр (илүүдэл даралт)");
  const mb = board(X, 3.9, 3.5, { px: 900, y: 0.9, bg: "#ffffff" }); X.add(mb.g, 6.0, 0, -0.9, -0.38); X.tag(mb.g, "Компрессорын зураг: залруулсан урсгал ṁ√θ/δ – даралтын харьцаа PR, хурдны шугам, η арал, помпаж ба choke");
  // хийн бөөмс: зам дагуу, өнгө — T
  const mkPath = (pts) => { const cv = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), A = new Float32Array(240 * 3); for (let i = 0; i < 240; i++) { const v = cv.getPointAt(i / 239); A[i * 3] = v.x; A[i * 3 + 1] = v.y; A[i * 3 + 2] = v.z; } return A; };
  const PA = mkPath(PIN), PE = mkPath(PEX), pin = puffs(X, NPI, { size: 0.07, op: 0.9, colors: true }), pex = puffs(X, NPE, { size: 0.08, op: 0.85, colors: true }); X.add(pin.pts); X.add(pex.pts);
  const UI = new Float32Array(NPI), UE = new Float32Array(NPE), SR = rng(17); for (let i = 0; i < NPI; i++) UI[i] = SR(); for (let i = 0; i < NPE; i++) UE[i] = SR();
  const bo = puffs(X, 80, { c: "#e0f2fe", size: 0.16, op: 0.6 }); X.add(bo.pts); const BV = new Float32Array(240), BA = new Float32Array(80).fill(-1); let bor = 0;
  X.label("Компрессор", [CXW - 0.3, TY + 1.15, 0]); X.label("Турбин", [TXW + 0.3, TY + 1.15, 0]); X.label("Интеркулер", [-4.6, 3.55, 1.0]); X.label("Тохируулагч", [-2.6, 2.05, 0.6]); X.label("Агаар шүүр", [-6.6, TY + 0.85, 0]); X.label("Хөдөлгүүр", [0, 3.75, -0.3]);
  const lbl = X.label("", [0, 6.6, 0], { cls: "big" });

  /* ---- компрессорын зураг (дэвсгэрийг хэмжээ солигдоход л зурна) ---- */
  let bgCv = null, bgK = "", mapK = "", mx = 0.3, Wm = 0, Hm = 0;
  const TR = new Float32Array(80 * 2); let ntr = 0, trI = 0;
  const mL = 92, mT = 64, mR = 24, mH = 560;
  function bgDraw(W) {
    const cs = P.cs, D = TCS[cs].D, k = `${cs}|${W}`; if (k === bgK && bgCv) return; bgK = k; Wm = W - mL - mR; Hm = mH - mT;
    mx = Math.ceil(0.156 * RHOREF * UMAX * D * D * 1.1 * 20) / 20; if (!bgCv) bgCv = canvas(W, mH)[0]; const c = bgCv.getContext("2d"); c.clearRect(0, 0, W, mH);
    const sx = (m) => mL + m / mx * Wm, sy = (pr) => mT + Hm - (pr - 1) / 2.9 * Hm, cc = [0, 0, 0], tmp = {};
    c.fillStyle = "#f8fafc"; c.fillRect(mL, mT, Wm, Hm);
    for (let U = 110; U <= UMAX; U += 9) for (let i = 0; i <= 60; i++) { const ph0 = 0.035 + 0.035 * U / 500, ph = ph0 + (0.21 - 0.05 * (U / 500) ** 2 - ph0) * i / 60; cmap(U, ph, tmp); const m = ph * RHOREF * U * D * D, e = tmp.eta; cmapRGB(ECOL, e, cc); c.fillStyle = rgbCss(cc); c.fillRect(sx(m) - 4, sy(tmp.pr) - 4, 9, 9); }
    c.lineWidth = 2; c.strokeStyle = "#334155"; c.font = F(16, 700); c.fillStyle = "#334155";
    for (const N of [60e3, 90e3, 120e3, 150e3, 180e3, 210e3, 240e3]) { const U = N * Math.PI / 30 * D / 2; if (U > UMAX * 1.001) continue; c.beginPath(); for (let i = 0; i <= 40; i++) { const ph0 = 0.035 + 0.035 * U / 500, ph = ph0 + (0.21 - 0.05 * (U / 500) ** 2 - ph0) * i / 40; cmap(U, ph, tmp); const x = sx(ph * RHOREF * U * D * D), y = sy(tmp.pr); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); cmap(U, 0.21 - 0.05 * (U / 500) ** 2, tmp); txt(c, `${N / 1000}k`, sx((0.21 - 0.05 * (U / 500) ** 2) * RHOREF * U * D * D) + 4, sy(tmp.pr) - 8, { f: F(16, 700), c: "#334155" }); }
    c.strokeStyle = "#dc2626"; c.lineWidth = 4; c.beginPath(); for (let U = 120, i = 0; U <= UMAX; U += 20, i++) { const ph = 0.035 + 0.035 * U / 500; cmap(U, ph, tmp); const x = sx(ph * RHOREF * U * D * D), y = sy(tmp.pr); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    c.setLineDash([8, 6]); c.strokeStyle = "#7c3aed"; c.beginPath(); for (let U = 120, i = 0; U <= UMAX; U += 20, i++) { const ph = 0.21 - 0.05 * (U / 500) ** 2; cmap(U, ph, tmp); const x = sx(ph * RHOREF * U * D * D), y = sy(tmp.pr); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.setLineDash([]);
    c.strokeStyle = "#94a3b8"; c.lineWidth = 1.5; c.strokeRect(mL, mT, Wm, Hm);
    for (const v of ticks(0, mx, 5)) txt(c, String(v), sx(v), mT + Hm + 16, { f: F(16, 600), c: "#475569", a: "center" });
    for (const v of [1, 1.5, 2, 2.5, 3, 3.5]) txt(c, v.toFixed(1), mL - 8, sy(v), { f: F(16, 600), c: "#475569", a: "right" });
    txt(c, "ṁ_корр, кг/с", mL + Wm / 2, mT + Hm + 40, { f: F(17, 800), c: "#334155", a: "center" }); c.save(); c.translate(22, mT + Hm / 2); c.rotate(-Math.PI / 2); txt(c, "PR = p₂/p₁", 0, 0, { f: F(17, 800), c: "#334155", a: "center" }); c.restore();
    txt(c, "помпаж", sx(0.05 * RHOREF * 300 * D * D) + 8, mT + 22, { f: F(16, 800), c: "#dc2626" }); txt(c, "choke", mL + Wm - 8, mT + 22, { f: F(16, 800), c: "#7c3aed", a: "right" });
  }
  function drawMap() {
    const S = live.S, D = TCS[P.cs].D, key = [P.cs, Math.round(S.mcc * 2000), Math.round(S.pr * 200), Math.round(S.N / 1000), Math.round(S.surge * 5), ntr, EV ? EV.i : -1].join("|"); if (key === mapK) return; mapK = key;
    mb.scr.set((c, W, H) => {
      bgDraw(W); c.drawImage(bgCv, 0, 0); const sx = (m) => mL + m / mx * Wm, sy = (pr) => mT + Hm - (pr - 1) / 2.9 * Hm;
      txt(c, `Компрессорын зураг · ${TCS[P.cs].n}`, 16, 30, { f: F(22, 800), c: "#0f172a" });
      c.save(); c.beginPath(); c.rect(mL, mT, Wm, Hm); c.clip();
      c.fillStyle = "rgba(37,99,235,0.45)"; for (let i = 0; i < ntr; i++) { const j = (trI - ntr + i + 80) % 80; c.beginPath(); c.arc(sx(TR[j * 2]), sy(TR[j * 2 + 1]), 4, 0, TAU); c.fill(); }
      if (WOTP.length) { c.fillStyle = "#0f172a"; for (const q of WOTP) { c.fillRect(sx(q[0]) - 6, sy(q[1]) - 6, 12, 12); } }
      const surge = S.surge > 0.5; c.fillStyle = surge ? "#dc2626" : "#0f172a"; c.strokeStyle = "#ffffff"; c.lineWidth = 3; c.beginPath(); c.arc(sx(S.mcc), sy(S.pr), 11, 0, TAU); c.fill(); c.stroke(); c.restore();
      const y0 = mH + 26, nm = nMax(P.cs), L2 = [["N_турбо", `${nf(S.N / 1000, 0)} k / max ${nf(nm / 1000, 0)} k`], ["PR / η_к", `${nf(S.pr, 2)} / ${nf(S.eta, 2)}`], ["T₂ / T₂c", `${nf(S.T2 - 273.15, 0)} / ${nf(S.T2c - 273.15, 0)} °C`], ["T₃ / p₃/p₂", `${nf(S.T3 - 273.15, 0)} °C / ${nf(S.p3 / S.p2, 2)}`], ["M / BSR", `${nf(S.M, 0)} Н·м / ${nf(S.bsr, 2)}`], ["WG / VGT", O.vgt ? `хавтас ${nf(S.vn, 2)}` : `нээлт ${nf(S.xw * 100, 0)} %`]];
      L2.forEach(([n, v], k) => { const x = 16 + (k % 2) * W / 2, y = y0 + Math.floor(k / 2) * 40; txt(c, n, x, y, { f: F(18, 700), c: "#64748b" }); txt(c, v, x + W / 2 - 30, y, { f: F(19, 800), c: (k === 0 && S.N > 0.97 * nm) ? "#dc2626" : "#0f172a", a: "right" }); });
      if (surge) txt(c, "ПОМПАЖ!", W - 20, 30, { f: F(24, 800), c: "#dc2626", a: "right" });
    });
  }

  /* ---- туршилтууд: огцом нээх/хаах, WOT + тохирлын үнэлгээ ---- */
  const TRB = new Float32Array(260 * 4); let tr = null, EV = null, WOT = [], WOTP = [], TIP = null, rk = "";
  function tip(k) {
    if (tr || EV) return X.note("Хэмжилт явж байна", true);
    opts(); const n = +P.n;
    if (k === "tip") { for (let t = 0; t < 2.5; t += 1e-3) live.step(1e-3, n, 15, O); X.setParam("th", 100); tr = { k, t: 0, i: 0, M0: live.S.M, n, dur: 4, t90: null }; X.note(`Огцом нээх: ${n} эрг/мин-д тохируулагч 15 → 100 % (хоцрогдол t₉₀ хэмжинэ)`); }
    else { if (+P.th < 90) for (let t = 0; t < 2.5; t += 1e-3) live.step(1e-3, n, 100, O); X.setParam("th", 5); tr = { k, t: 0, i: 0, n, dur: 1.6, smax: 0, p2max: 0 }; X.note(`Огцом хаах: ${n} эрг/мин-д тохируулагч 100 → 5 %${P.bov ? "" : " (гаргах хавхлагагүй!)"}`); }
  }
  function trEnd() {
    const j = tr; tr = null; const S = live.S, pts = [[], [], []];
    for (let i = 0; i < j.i; i++) { const t = +TRB[i * 4].toFixed(2); pts[0].push([t, +TRB[i * 4 + 1].toFixed(1)]); pts[1].push([t, +TRB[i * 4 + 2].toFixed(1)]); pts[2].push([t, +TRB[i * 4 + 3].toFixed(1)]); }
    TIP = { k: j.k, pts, cfg: cfgName(O) };
    if (j.k === "tip") { const Mss = S.M; let t90 = null; for (let i = 0; i < j.i; i++) if (TRB[i * 4 + 1] >= 0.9 * Mss) { t90 = TRB[i * 4]; break; } TIP.t90 = t90;
      X.row(["Огцом нээх", j.n, cfgName(O), "15 → 100", +Mss.toFixed(0), +((S.p2 - O.p1) / 1e5).toFixed(2), +(S.N / 1000).toFixed(0), +S.mcc.toFixed(3), +S.pr.toFixed(2), +S.eta.toFixed(2), +(S.p3 / S.p2).toFixed(2), `M ${nf(j.M0, 0)} → ${nf(Mss, 0)} Н·м; t₉₀ = ${t90 == null ? "> 4" : nf(t90, 2)} с`]); X.step(2); }
    else { X.row(["Огцом хаах", j.n, cfgName(O), "100 → 5", +S.M.toFixed(0), +j.p2max.toFixed(2), +(S.N / 1000).toFixed(0), "—", "—", "—", "—", j.smax > 0.5 ? "ПОМПАЖ: урсгал буцаж хэлбэлзэв (гаргах хавхлага хэрэгтэй)" : P.bov ? "гаргах хавхлага нээгдэж помпажгүй" : "помпажгүй"]); X.step(3); }
    if (P.cv === "tr") setChart();
  }
  const NW = [1500, 2000, 3000, 4000, 5000, 6000];
  function evalStart() { if (tr || EV) return X.note("Хэмжилт явж байна", true); EV = { i: 0, o: opts({}), sim: tsim(), pts: [], st: 0 }; WOTP = []; X.note(`WOT муруй ба тохирлын үнэлгээ: ${cfgName(EV.o)} — ${NW.join(", ")} эрг/мин + 2000 эрг/мин-д огцом нээх`); }
  function evalStep() {
    const e = EV, sim = e.sim, o = e.o;
    if (e.i < NW.length) { const n = NW[e.i]; sim.init(o); for (let t = 0; t < 2.5; t += 1e-3) sim.step(1e-3, n, 100, o); const S = sim.S; e.pts.push({ n, M: S.M, b: (S.pim - o.p1) / 1e5, N: S.N, m: S.mcc, pr: S.pr, eta: S.eta, r32: S.p3 / S.p2, su: S.surge > 0.5, T3: S.T3 }); WOTP.push([S.mcc, S.pr]); e.i++; return; }
    if (e.st === 0) { sim.init(o); for (let t = 0; t < 2.5; t += 1e-3) sim.step(1e-3, 2000, 15, o); e.st = 1; e.t = 0; e.t90 = null; e.Mss = e.pts[1].M; return; }
    for (let k = 0; k < 2000 && e.t < 4 && e.t90 == null; k++) { sim.step(1e-3, 2000, 100, o); e.t += 1e-3; if (sim.S.M >= 0.9 * e.Mss) e.t90 = e.t; }
    if (e.t90 == null && e.t < 4) return;
    EV = null; const p = e.pts, p2 = p[1], p6 = p[5], nm = nMax(o.cs), Nx = Math.max(...p.map((q) => q.N)), su = p.some((q) => q.su);
    const C = [[`M(2000) ≥ 185 Н·м: ${nf(p2.M, 0)}`, p2.M >= 185, 20], [`Помпажгүй (WOT): ${su ? "помпаж " + p.filter((q) => q.su).map((q) => q.n).join(", ") : "✓"}`, !su, 20], [`N_max ≤ 0.97·N_хязг: ${nf(Nx / 1000, 0)}k / ${nf(0.97 * nm / 1000, 0)}k`, Nx <= 0.97 * nm, 15],
      [`η_к(6000) ≥ 0.62: ${nf(p6.eta, 2)}`, p6.eta >= 0.62, 15], [`p₃/p₂(6000) ≤ 1.5: ${nf(p6.r32, 2)}`, p6.r32 <= 1.5, 15], [`t₉₀(2000) ≤ 1.0 с: ${e.t90 == null ? "> 4" : nf(e.t90, 2)}`, e.t90 != null && e.t90 <= 1.0, 15]];
    const sc = C.reduce((s, q) => s + (q[1] ? q[2] : 0), 0);
    for (const q of p) X.row(["WOT", q.n, cfgName(o), 100, +q.M.toFixed(0), +q.b.toFixed(2), +(q.N / 1000).toFixed(0), +q.m.toFixed(3), +q.pr.toFixed(2), +q.eta.toFixed(2), +q.r32.toFixed(2), `${q.su ? "ПОМПАЖ; " : ""}T₃ ${nf(q.T3 - 273.15, 0)} °C; P = ${nf(q.M * TAU * q.n / 60000, 0)} кВт`]);
    X.row(["Тохирлын оноо", "—", cfgName(o), "—", "—", "—", "—", "—", "—", "—", "—", `${sc}/100: ${C.map((q) => (q[1] ? "✓ " : "✗ ") + q[0]).join("; ")}`]);
    X.result(`<b>Тохирлын оноо: ${sc}/100</b> — ${cfgName(o)}, p₁ = ${nf(o.p1 / 1000, 1)} кПа, T₁ = ${o.ta} °C.<br>${C.map((q) => `${q[1] ? "✓" : "✗"} ${q[0]} (${q[2]})`).join("<br>")}`);
    WOT.push({ cfg: cfgName(o), sc, pts: p.map((q) => [q.n, +q.M.toFixed(1)]) }); if (WOT.length > 4) WOT.shift(); X.step(4); if (sc >= 85) X.step(5); setChart();
  }

  function setChart() {
    X.bars(null); const cv = P.cv;
    if (cv === "tr") { chart(X, { x: "Хугацаа t, с", y: "M, Н·м · N, ×1000 эрг/мин · p₂, кПа", type: "line", series: [{ n: "M — момент", c: "#dc2626" }, { n: "N_турбо, ×1000", c: "#2563eb" }, { n: "p₂ (абс), кПа", c: "#16a34a" }], lines: TIP && TIP.t90 != null ? [{ x: TIP.t90, n: `t₉₀ ${nf(TIP.t90, 2)} с`, c: "#7c3aed" }] : [] }); if (TIP) TIP.pts.forEach((a, i) => X.plotSet(i, a)); return; }
    if (cv === "map") { const D = TCS[P.cs].D, tmp = {}, sl = []; for (let U = 120; U <= UMAX; U += 20) { const ph = 0.035 + 0.035 * U / 500; cmap(U, ph, tmp); sl.push([+(ph * RHOREF * U * D * D).toFixed(4), +tmp.pr.toFixed(3)]); }
      chart(X, { x: "ṁ_корр, кг/с", y: "PR = p₂/p₁", type: "both", series: [{ n: "Помпажийн шугам", c: "#dc2626" }, { n: "WOT ажлын цэгүүд (1500–6000)", c: "#0f172a" }, { n: "Одоогийн цэг", c: "#2563eb" }], xr: [0, mx || 0.3], yr: [1, 3.9] });
      X.plotSet(0, sl); X.plotSet(1, WOTP.map((q) => [+q[0].toFixed(4), +q[1].toFixed(3)])); X.plotSet(2, [[+live.S.mcc.toFixed(4), +live.S.pr.toFixed(3)]]); return; }
    chart(X, { x: "Хөдөлгүүрийн эргэлт n, эрг/мин", y: "Момент M (WOT), Н·м", type: "both", series: WOT.map((w, i) => ({ n: `${w.cfg} — ${w.sc} оноо`, c: TCOL2[i] })), xr: [1000, 6500], lines: [{ y: 185, n: "185 Н·м", c: "#94a3b8" }, { x: 2000, c: "#cbd5e1" }] });
    WOT.forEach((w, i) => X.plotSet(i, w.pts));
  }

  const I = {
    title: "Турбо цэнэглэгчийн тохирол: компрессорын зураг, wastegate / VGT, хоцрогдол, интеркулер",
    goal: "2.0 л бензин хөдөлгүүрт <b>компрессорын хэмжээ, турбины A/R, wastegate эсвэл VGT</b>-ийг сонгож тохируулах: ажлын цэгийг <b>компрессорын зураг</b> дээр (η арал, помпаж, choke) харж, турбин–компрессорын <b>чадлын баланс</b>, <b>J·ω·dω/dt</b>-ээс үүдэх хоцрогдол t₉₀, интеркулерийн ε-ийн нөлөөг судлах; Улаанбаатарын агаарын даралтад (87 кПа) <b>тохирлын оноо</b>-г 100 болгох (жишээ нь бага эргэлтийн момент ба өндөр эргэлтийн ашигт үйл, эсрэг даралтын зөрчлийг тэнцвэржүүлэх).",
    kit: ["Зүсэлттэй турбо цэнэглэгч (компрессор 46/52/60 мм, турбин A/R 0.48–0.86)", "Wastegate-ийн пүршин актуатор эсвэл VGT хавтас (гар/PI удирдлага)", "Интеркулер (агаар–агаар, ус–агаар), гаргах (blow-off) хавхлага", "Эргүүлэг гүйдлийн динамометр, тохируулагчийн цахилгаан жолоодлого", "Даралт p₁, p₂, p₃, температур T₁…T₄, турбины хурдны мэдрэгч", "Компрессорын зургийн дэлгэц (ажлын цэг, мөр)"],
    theory: "<p><b>Компрессор:</b> залруулсан урсгал ṁ<sub>корр</sub> = ṁ√(T₁/T<sub>ref</sub>)/(p₁/p<sub>ref</sub>), PR = p₂/p₁. Чадал P<sub>к</sub> = ṁc<sub>p</sub>T₁(PR<sup>0.286</sup> − 1)/η<sub>к</sub>. Хурдны шугамын зүүн талд <b>помпаж</b> (налуу эерэг → урсгал хэлбэлзэнэ, Грейцерийн загвар: L/A·dṁ/dt = p₁PR(ṁ) − p₂), баруун талд <b>choke</b>. Үзүүрийн хурд U₂ ≤ 520 м/с.</p>" +
      "<p><b>Турбин:</b> хошууны урсгал ṁ<sub>т</sub> = A·p₃/√(RT₃)·ψ(p₄/p₃); P<sub>т</sub> = ṁ<sub>т</sub>c<sub>p</sub>T₃[1 − (p₄/p₃)<sup>(κ−1)/κ</sup>]η<sub>т</sub>, η<sub>т</sub>(BSR = U/c<sub>s</sub>). Жижиг A/R → бага эргэлтэд хурдан, өндөр эргэлтэд p₃ их (эсрэг даралт, шахалтын алдагдал). <b>Wastegate</b> хийг тойруулж p₂-ийг хязгаарлана; <b>VGT</b> хошууны талбайг хавтсаар өөрчилнө (PI удирдлага).</p>" +
      "<p><b>Хоцрогдол:</b> J·ω·dω/dt = η<sub>м</sub>P<sub>т</sub> − P<sub>к</sub> − P<sub>үрэлт</sub>; t₉₀ — моментын 90 %-д хүрэх хугацаа. <b>Интеркулер:</b> T₂c = T₂ − ε(T₂ − T₁); ρ<sub>im</sub> = p<sub>im</sub>/(RT<sub>im</sub>) → ṁ<sub>агаар</sub> = η<sub>v</sub>ρ<sub>im</sub>V<sub>h</sub>n/2. Момент M = (η<sub>i</sub>ṁ<sub>т</sub>H<sub>u</sub> − (p₃ − p<sub>im</sub>)V<sub>h</sub>n/2 − FMEP·V<sub>h</sub>n/2)/(2πn). T₃ &gt; 950 °C үед хольцыг баяжуулна (λ &lt; 1).</p>",
    safety: "Турбо 200 мянган эрг/мин хүртэл эргэдэг — оролтын хоолойг салгаж ажиллуулахгүй (гар, эд зүйл сорогдоно); турбины улит 900 °C хүрдэг — түлэгдэх, шатамхай зүйлсийг холдуул; хөдөлгүүрийг ачаалалтай ажиллуулсны дараа турбог хөргөхөөр сул эргэлтэд 1–2 минут ажиллуул (тос коксжино); даралттай хоолойн хавчаарыг шалга; дуу чимээнээс чих хамгаал.",
    steps: ["Тогтмол эргэлтэд тохируулагчийг өөрчилж ажлын цэгийг зураг дээр ажиглах", "Wastegate-ийн тохиргоо, A/R-ийн нөлөөг цэнэглэлт ба p₃/p₂-оор харьцуулах", "Огцом нээж хоцрогдол t₉₀-ийг хэмжих", "Огцом хааж помпаж ба гаргах хавхлагын үүргийг шалгах", "WOT муруй ба тохирлын оноог авах", "Тохирлын оноо ≥ 85 болгох"],
    params: [
      { k: "n", n: "Хөдөлгүүрийн эргэлт n", u: "эрг/мин", min: 1000, max: 6500, step: 250, v: 2000 },
      { k: "th", n: "Тохируулагч", u: "%", min: 5, max: 100, step: 5, v: 30 },
      { k: "cs", n: "Компрессор", opts: Object.entries(TCS).map(([k, v]) => [k, v.n]), v: "m" },
      { k: "tt", n: "Турбин / удирдлага", opts: [["wg", "Wastegate (пүршин)"], ["vgtm", "VGT — гар тохиргоо"], ["vgt", "VGT — PI удирдлага"]], v: "wg" },
      { k: "ar", n: "Турбины A/R (wastegate)", opts: [[0.48, "0.48"], [0.56, "0.56"], [0.64, "0.64"], [0.86, "0.86"]], v: 0.64 },
      { k: "vane", n: "VGT хавтас (гар) / доод хязгаар (PI)", min: 0.1, max: 1, step: 0.01, v: 0.3 },
      { k: "wg", n: "Цэнэглэлтийн зорилт / пүрш", u: "бар", min: 0.4, max: 1.4, step: 0.05, v: 0.9 },
      { k: "eic", n: "Интеркулер", opts: [[0, "Байхгүй"], [0.6, "Агаар–агаар, жижиг (ε 0.6)"], [0.75, "Агаар–агаар (ε 0.75)"], [0.88, "Ус–агаар (ε 0.88)"]], v: 0.75 },
      { k: "bov", n: "Гаргах (blow-off) хавхлага", bool: true, v: true },
      { k: "p1", n: "Агаарын даралт p₁", opts: [[101.3, "Далайн түвшин, 101.3 кПа"], [87, "Улаанбаатар, 87 кПа"]], v: 87 },
      { k: "ta", n: "Агаарын температур T₁", u: "°C", min: -30, max: 40, step: 5, v: 20 },
      { k: "cv", n: "График", opts: [["wot", "WOT момент M(n)"], ["tr", "Огцом нээх/хаах — хугацаа"], ["map", "WOT цэгүүд компрессорын зураг дээр"]], v: "wot" },
    ],
    actions: [{ k: "tip", n: "Огцом нээх (t₉₀)", pri: true, icon: "zap" }, { k: "lift", n: "Огцом хаах", icon: "stop" }, { k: "eval", n: "WOT + тохирлын оноо", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "n, эрг/мин", y: "M, Н·м", type: "both", series: [{ n: "M" }] },
    cols: ["Сорил", "n, эрг/мин", "Тохиргоо", "Тохируулагч, %", "M, Н·м", "Цэнэглэлт, бар", "N_турбо, ×1000", "ṁ_корр, кг/с", "PR", "η_к", "p₃/p₂", "Тэмдэглэл"],
    view: { pos: [0.3, 5.4, 15.2], target: [0.2, 2.9, 0] },
    reset() { opts(); live.init(O); for (let t = 0; t < 2; t += 1e-3) live.step(1e-3, +P.n, +P.th, O); tr = EV = TIP = null; WOT = []; WOTP = []; ntr = trI = 0; mapK = rk = ""; bgK = ""; BA.fill(-1); bo.P.fill(-999); bo.upd(); X.result(null); setChart(); drawMap(); },
    onParam(k) {
      opts(); if (k === "cs") { bgK = ""; mapK = ""; WOTP = []; } if (k === "cv" || k === "cs") setChart();
      if (k === "tt" || k === "ar" || k === "vane" || k === "wg" || k === "cs" || k === "eic") X.step(1);
      if (k === "th" || k === "n") X.step(0);
    },
    onAction(k) {
      if (k === "tip" || k === "lift") tip(k);
      else if (k === "eval") evalStart();
      else if (k === "rec") { const S = live.S; X.row(["Бүртгэл", +P.n, cfgName(opts()), +P.th, +S.M.toFixed(0), +((S.p2 - O.p1) / 1e5).toFixed(2), +(S.N / 1000).toFixed(0), +S.mcc.toFixed(3), +S.pr.toFixed(2), +S.eta.toFixed(2), +(S.p3 / S.p2).toFixed(2), `${S.surge > 0.5 ? "ПОМПАЖ; " : ""}T₂ ${nf(S.T2 - 273.15, 0)} → T₂c ${nf(S.T2c - 273.15, 0)} °C; T₃ ${nf(S.T3 - 273.15, 0)} °C; ${O.vgt ? `VGT ${nf(S.vn, 2)}` : `WG ${nf(S.xw * 100, 0)} %`}`]); X.step(0); }
    },
    tick(dt0) {
      const dt = Math.min(dt0, 0.05), n = +P.n, ns = Math.max(1, Math.round(dt / 1e-3)), S = live.S;
      for (let k = 0; k < ns; k++) live.step(dt / ns, n, +P.th, O);
      if (tr) { tr.t += dt; if (tr.i < 260 && tr.t >= tr.i * 0.02) { const o = tr.i * 4; TRB[o] = tr.t; TRB[o + 1] = S.M; TRB[o + 2] = S.N / 1000; TRB[o + 3] = S.p2 / 1000; tr.i++; } if (tr.k === "lift") { tr.smax = Math.max(tr.smax, S.surge); tr.p2max = Math.max(tr.p2max, (S.p2 - O.p1) / 1e5); } if (tr.t >= tr.dur) trEnd(); }
      if (EV) evalStep();
      // дүрслэл
      const vr = Math.min(9, S.N / 20000); tm.rotation.x += TAU * vr * dt;
      tvM.emissiveIntensity = clamp((S.T3 - 950) / 300, 0, 1.3);
      tDisc.rotation.y = clamp(S.th / 100, 0.05, 1) * Math.PI / 2 * 0.95;
      wgFlap.rotation.z = -S.xw * 0.9; wgRod.position.y = TY + 0.6 - S.xw * 0.12; wgFlap.visible = wgAct.visible = wgRod.visible = !O.vgt; vanes.visible = !!O.vgt;
      if (O.vgt) { for (let k = 0; k < 11; k++) { const a = k / 11 * TAU; vanes.setMatrixAt(k, M4T(TXW - 0.05, TY + Math.cos(a) * 0.62, Math.sin(a) * 0.62, a + 0.3 + (1 - S.vn) * 0.9, 0, 0)); } vanes.instanceMatrix.needsUpdate = true; }
      gB.set((S.p2 - O.p1) / 1e5);
      const sI = Math.min(2.2, Math.abs(S.mc) * 9 + 0.05) * Math.sign(S.mc || 1), sE = Math.min(2.2, (S.mt + S.mwg) * 9 + 0.05);
      for (let i = 0; i < NPI; i++) { UI[i] = (UI[i] + dt * sI * 0.11 * (0.85 + 0.3 * ((i * 0.618) % 1)) + 1) % 1; const x = UI[i] * 239, i0 = x | 0, u = x - i0, i1 = Math.min(239, i0 + 1), o = i * 3, jj = ((i * 29) % 9 / 9 - 0.5) * 0.18;
        pin.P[o] = lerp(PA[i0 * 3], PA[i1 * 3], u) + jj; pin.P[o + 1] = lerp(PA[i0 * 3 + 1], PA[i1 * 3 + 1], u) + ((i * 13) % 7 / 7 - 0.5) * 0.18; pin.P[o + 2] = lerp(PA[i0 * 3 + 2], PA[i1 * 3 + 2], u) + ((i * 7) % 5 / 5 - 0.5) * 0.18;
        const Tg = UI[i] < 0.32 ? O.ta + 273.15 : UI[i] < 0.61 ? S.T2 : UI[i] < 0.76 ? lerp(S.T2, S.T2c, (UI[i] - 0.61) / 0.15) : S.T2c; cmapRGB(GCOL, Tg, _c); pin.C[o] = lin(_c[0]); pin.C[o + 1] = lin(_c[1]); pin.C[o + 2] = lin(_c[2]); }
      pin.upd();
      for (let i = 0; i < NPE; i++) { UE[i] = (UE[i] + dt * sE * 0.13 * (0.85 + 0.3 * ((i * 0.618) % 1))) % 1; const x = UE[i] * 239, i0 = x | 0, u = x - i0, i1 = Math.min(239, i0 + 1), o = i * 3, jj = ((i * 29) % 9 / 9 - 0.5) * 0.2;
        pex.P[o] = lerp(PE[i0 * 3], PE[i1 * 3], u) + jj; pex.P[o + 1] = lerp(PE[i0 * 3 + 1], PE[i1 * 3 + 1], u) + ((i * 13) % 7 / 7 - 0.5) * 0.2; pex.P[o + 2] = lerp(PE[i0 * 3 + 2], PE[i1 * 3 + 2], u) + ((i * 7) % 5 / 5 - 0.5) * 0.2;
        cmapRGB(GCOL, UE[i] < 0.39 ? S.T3 : S.T4, _c); pex.C[o] = lin(_c[0]); pex.C[o + 1] = lin(_c[1]); pex.C[o + 2] = lin(_c[2]); }
      pex.upd();
      if (S.mbo > 0.003) for (let k = 0; k < 3; k++) { const j = bor; bor = (bor + 1) % 80; bo.P[j * 3] = -2.2; bo.P[j * 3 + 1] = TY + 1.45; bo.P[j * 3 + 2] = 0.5; BV[j * 3] = (SR() - 0.5) * 1.2; BV[j * 3 + 1] = 1.5 + SR(); BV[j * 3 + 2] = (SR() - 0.5) * 1.2; BA[j] = 0; }
      for (let j = 0; j < 80; j++) { if (BA[j] < 0) continue; BA[j] += dt; bo.P[j * 3] += BV[j * 3] * dt; bo.P[j * 3 + 1] += BV[j * 3 + 1] * dt; bo.P[j * 3 + 2] += BV[j * 3 + 2] * dt; if (BA[j] > 0.8) { BA[j] = -1; bo.P[j * 3 + 1] = -999; } }
      bo.upd();
      if (g10(dt)) { TR[trI * 2] = S.mcc; TR[trI * 2 + 1] = S.pr; trI = (trI + 1) % 80; ntr = Math.min(80, ntr + 1); drawMap(); setL(lbl, EV ? `Үнэлгээ: ${EV.i < NW.length ? NW[EV.i] + " эрг/мин" : "огцом нээх"}` : tr ? (tr.k === "tip" ? `Огцом нээх ${nf(tr.t, 1)} с · M ${nf(S.M, 0)} Н·м` : `Огцом хаах ${nf(tr.t, 1)} с`) : S.surge > 0.5 ? "ПОМПАЖ!" : `${nf(S.M, 0)} Н·м · ${nf((S.p2 - O.p1) / 1e5, 2)} бар`); }
      if (g2(dt) && P.cv === "map") X.plotSet(2, [[+S.mcc.toFixed(4), +S.pr.toFixed(3)]]);
    },
    read() {
      const S = live.S, nm = nMax(P.cs);
      return [["Момент M / чадал P", `${nf(S.M, 0)} Н·м / ${nf(S.M * TAU * +P.n / 60000, 1)} кВт`], ["Цэнэглэлт p₂ − p₁ / p_im", `${nf((S.p2 - O.p1) / 1e5, 2)} / ${nf(S.pim / 1e5, 2)}`, "бар"], ["Турбо N / хязгаар", `${nf(S.N / 1000, 0)} / ${nf(nm / 1000, 0)}`, "×1000 эрг/мин"],
        ["ṁ_корр / PR / η_к", `${nf(S.mcc, 3)} кг/с / ${nf(S.pr, 2)} / ${nf(S.eta, 2)}`], ["Помпаж", S.surge > 0.5 ? "ТИЙМ" : "үгүй"], ["T₂ / T₂c / T₃ / T₄", `${nf(S.T2 - 273.15, 0)} / ${nf(S.T2c - 273.15, 0)} / ${nf(S.T3 - 273.15, 0)} / ${nf(S.T4 - 273.15, 0)}`, "°C"],
        ["p₃ / p₃/p₂", `${nf(S.p3 / 1e5, 2)} бар / ${nf(S.p3 / S.p2, 2)}`], ["P_т / P_к", `${nf(S.Pt / 1000, 1)} / ${nf(S.Pc / 1000, 1)}`, "кВт"], ["η_т / BSR", `${nf(S.etat, 2)} / ${nf(S.bsr, 2)}`], [O.vgt ? "VGT хавтас" : "Wastegate нээлт", O.vgt ? nf(S.vn, 2) : nf(S.xw * 100, 0) + " %"], ["λ (T₃ хамгаалалт)", nf(S.lam, 2)]];
    },
    busy: () => !!tr || !!EV,
    // ds — тасралтгүй төлөв (турбо N, Грейцерийн ṁ, p₂, p_im, p₃, wastegate, VGT, тохируулагч, помпаж): хамтрагчийн заалт шилжилтийн үед ч таарна
    snap: () => ({ wot: WOT, tip: TIP ? { k: TIP.k, cfg: TIP.cfg, t90: TIP.t90 ?? null, pts: TIP.pts } : null, ds: DS.map((k) => +live.S[k].toPrecision(7)) }),
    load(s) {
      if (!s) return;
      if (Array.isArray(s.ds) && s.ds.length === DS.length && s.ds.every((v) => Number.isFinite(+v))) {
        const S = live.S, v = s.ds.map(Number), LIM = [[600, 3e5], [-1, 1], [5000, 8e5], [5000, 6e5], [5000, 8e5], [0, 1], [0, 1], [0, 1], [0, 100], [0, 1]];
        DS.forEach((k, i) => { S[k] = clamp(v[i], LIM[i][0], LIM[i][1]); });
        opts(); const th = S.th; live.step(1e-9, +P.n, th, O); S.th = th; // үүсмэл хэмжигдэхүүнийг (M, η, T…) шинэ төлөвөөр дахин бодно
      }
      const pp = (a) => Array.isArray(a) ? a.slice(0, 300).filter((q) => Array.isArray(q) && q.length === 2).map((q) => [+q[0] || 0, +q[1] || 0]) : [];
      if (Array.isArray(s.wot)) WOT = s.wot.slice(-4).filter((w) => w && typeof w.cfg === "string").map((w) => ({ cfg: w.cfg.slice(0, 80), sc: clamp(+w.sc || 0, 0, 100), pts: pp(w.pts) }));
      if (s.tip && Array.isArray(s.tip.pts)) TIP = { k: s.tip.k === "lift" ? "lift" : "tip", cfg: String(s.tip.cfg || "").slice(0, 80), t90: Number.isFinite(+s.tip.t90) && s.tip.t90 !== null ? +s.tip.t90 : null, pts: s.tip.pts.slice(0, 3).map(pp) };
      setChart();
    },
    dispose() {},
  };
  const g10 = gate(10), g2 = gate(2), _c = [0, 0, 0], DS = ["N", "mc", "p2", "pim", "p3", "xw", "vi", "vn", "th", "surge"];
  return I;
};

/* ======================= crdi — common-rail дизель ======================= */
// оптик нэг цилиндрт хөдөлгүүр: B 85, S 90, l 145 мм, ε 16.5, 1500 эрг/мин; хошуу 8 × 0.12 мм, C_d 0.75; дизель ρ 830 кг/м³, H_u 42.7 МЖ/кг
const CB = 0.085, CST = 0.090, CRK = CST / 2, CLR = 0.145, CEPS = 16.5, CAP = Math.PI / 4 * CB * CB, CVD = CAP * CST, CVC = CVD / (CEPS - 1), CRPM = 1500, RHOF = 830, LHVD = 42.7e6, NHOLE = 8, DHOLE = 0.12e-3, CDN = 0.75, AFS = 14.5, WDEG = 6 * CRPM;
const xPis = (ph) => CRK * (1 - Math.cos(ph)) + CLR - Math.sqrt(CLR * CLR - (CRK * Math.sin(ph)) ** 2);
const cVol = (d) => CVC + CAP * xPis(d * D2R);
const wiebe = (u, a, m) => u <= 0 ? 0 : u >= 1.6 ? 1 : 1 - Math.exp(-a * u ** (m + 1));
const mdotInj = (pr, pc) => NHOLE * CDN * Math.PI / 4 * DHOLE * DHOLE * Math.sqrt(2 * RHOF * Math.max(0, pr - pc) * 1e5);
// Хироясу–Араи: нэвтрэлт S(t) (задралын хугацаа t_b хүртэл шугаман), конусын өнцөг; Хироясу (1989) SMD; Сиберсийн шингэний урт (хялбаршуулсан)
function haS(t, dp, ra) { if (t <= 0) return 0; const tb = 28.65 * RHOF * DHOLE / Math.sqrt(ra * dp); return t < tb ? 0.39 * Math.sqrt(2 * dp / RHOF) * t : 2.95 * (dp / ra) ** 0.25 * Math.sqrt(DHOLE * t); }
const haCone = (ra) => 83.5 * 4 ** -0.22 * 0.2 ** 0.15 * (ra / RHOF) ** 0.26;
function smd(dp, ra) { const U = CDN * Math.sqrt(2 * dp / RHOF), Re = RHOF * U * DHOLE / 2.0e-3, We = RHOF * U * U * DHOLE / 0.026, mr = 2.0e-3 / 4.5e-5, rr = RHOF / ra; return DHOLE * Math.max(4.12 * Re ** 0.12 * We ** -0.75 * mr ** 0.54 * rr ** 0.18, 0.38 * Re ** 0.25 * We ** -0.32 * mr ** 0.37 * rr ** -0.47); }
const liqL = (ra, Ta, cone) => 3.16 * DHOLE * Math.sqrt(RHOF / ra) / Math.tan(cone / 2 * D2R) * (1000 / Ta) ** 1.4;
// нэг циклийн тооцоо (−150…150 °, 0.25 ° алхам): Вольферийн асах хоцрогдол + Ливенгуд–Ву, Ватсоны хос Вибе, Хоэнберг, тортог (Хироясу), NO (дулааны, багцаар)
function dcycle(o) {
  const H = 0.25, th0 = -150, NST = 1200, egr = o.egr / 100, XO2 = 0.21 - 0.105 * egr, Tivc = 335 + 60 * egr, pivc = 1.9;
  let p = pivc, T = Tivc, V = cVol(th0); const m = pivc * 1e5 * V / (RA * Tivc), ev = [], durDeg = (q) => q / 1e6 / mdotInj(o.pr, 60) * WDEG + 0.15e-3 * WDEG;
  if (o.qp > 0) ev.push({ k: "p", soi: o.soi - o.dwp - durDeg(o.qp), q: o.qp });
  ev.push({ k: "m", soi: o.soi, q: o.qm });
  if (o.qpo > 0) ev.push({ k: "o", soi: o.soi + durDeg(o.qm) + o.dwo, q: o.qpo });
  for (const e of ev) { e.dur = durDeg(e.q); e.ig = null; e.LW = 0; e.inj = 0; e.burn = 0; e.beta = 0; e.tid = null; e.et = e.q / 1e6 / mdotInj(o.pr, 60) * 1000 + 0.15; }
  // φ — хүчилтөрөгчөөр тооцсон эквивалент харьцаа: m — IVC дахь нийт цэнэглэлт (агаар + EGR), X_O₂ нь EGR-ийн шингэрүүлэлтийг аль хэдийн агуулна
  const mf = ev.reduce((s, e) => s + e.q, 0) / 1e6, mfw = ev.reduce((s, e) => s + (e.k === "o" ? 0 : e.q), 0) / 1e6, phi = mfw * AFS * (0.21 / XO2) / (m + 1e-9);
  const out = { p: new Float32Array(301), hrr: new Float32Array(301), rate: new Float32Array(301), T: new Float32Array(301), sf: new Float32Array(301) };
  const PKm = new Float32Array(320), PKT = new Float32Array(320), PKp = new Float32Array(320), PKn = new Float32Array(320), PKa = new Float32Array(320); let npk = 0, accB = 0;
  let W = 0, dpm = 0, pmax = 0, burned = 0, soot = 0, mfv = 0, hmax = 0, Tmax = 0, aci = 0, hacc = 0, racc = 0, sacc = 0;
  const pst = ev.find((e) => e.k === "o");
  for (let i = 0; i <= NST; i++) {
    const th = th0 + i * H, V1 = cVol(th + H), dV = V1 - V, t = H / WDEG;
    let rate = 0;
    for (const e of ev) { const u = th - e.soi; if (u >= 0 && u < e.dur) { const ru = 0.15e-3 * WDEG, f = Math.min(1, u / ru, (e.dur - u) / ru), r = mdotInj(o.pr, p) * Math.max(0, f); rate += r; e.inj += r * t; mfv += r * t; } }
    for (const e of ev) if (e.ig == null && th >= e.soi) { const tau = 0.44 * (p / 1.013) ** -1.19 * Math.exp(4650 / T) * (0.21 / XO2); e.LW += t * 1000 / tau; if (e.LW >= 1) { e.ig = th; e.tid = (th - e.soi) / WDEG * 1000; const qf = e.inj / (e.q / 1e6), wat = 1 - 0.926 * clamp(phi, 0.05, 1) ** 0.37 / Math.max(0.05, e.tid) ** 0.26; e.beta = clamp(Math.min(wat, qf + 0.12), 0.02, 0.98); e.dp = 3 + 0.35 * (e.tid * WDEG / 1000); e.dd = Math.max(8, e.dur * 1.25 + 26 * (1000 / o.pr) ** 0.5 * (1 + 0.8 * egr)); } }
    let dQ = 0, dmbS = 0;
    for (const e of ev) if (e.ig != null) {
      const u1 = (th - e.ig) / e.dp, u2 = (th - e.ig) / e.dd, u1b = (th + H - e.ig) / e.dp, u2b = (th + H - e.ig) / e.dd;
      let dxb = Math.max(0, e.beta * wiebe(u1b, 5, 2) + (1 - e.beta) * wiebe(u2b, 5, 0.9) - e.beta * wiebe(u1, 5, 2) - (1 - e.beta) * wiebe(u2, 5, 0.9));
      dxb = Math.min(dxb, Math.max(0, e.inj / (e.q / 1e6) - e.burn)); e.burn += dxb; const dmb = dxb * e.q / 1e6; mfv = Math.max(0, mfv - dmb); burned += dmb; dmbS += dmb; dQ += dxb * e.q / 1e6 * LHVD * 0.985;
    }
    const Sp = 2 * CST * CRPM / 60, Aw = 2 * CAP + Math.PI * CB * (V / CAP) + 0.004, hh = 130 * V ** -0.06 * p ** 0.8 * T ** -0.4 * (Sp + 1.4) ** 0.8, dQw = hh * Aw * (T - 450) * t;
    const g = clamp(1.38 - 0.08 * (T - 300) / 1700, 1.26, 1.4), dp = (-g * p * 1e5 * dV + (g - 1) * (dQ - dQw)) / V / 1e5, pn = Math.max(0.5, p + dp);
    W += (p + pn) / 2 * 1e5 * dV; if (dp / H > dpm && th > -30) dpm = dp / H; pmax = Math.max(pmax, pn);
    p = pn; V = V1; T = p * 1e5 * V / (m * RA); Tmax = Math.max(Tmax, T);
    const Tu = Tivc * (p / pivc) ** (0.35 / 1.35), Tb = Math.min(2750, Tu + 1700 * (XO2 / 0.21) ** 0.6 / (1 + (Tu - 800) / 2500));
    accB += dmbS; if ((i % 4 === 3 || i === NST) && accB > 0 && npk < 320) { PKm[npk] = accB; PKT[npk] = Tb; PKp[npk] = p; PKn[npk] = 0; PKa[npk] = 0; npk++; accB = 0; }
    if (i % 4 === 3) { const t4 = 4 * t, mx = 1 - Math.exp(-t4 / 1.4e-3), kf = Math.sqrt(XO2 / 0.21) * Math.sqrt(p / 60) * t4; for (let k = 0; k < npk; k++) { if (PKa[k] > 8e-3) continue; const Tp = Math.max(T, PKT[k] * (p / PKp[k]) ** 0.2); PKT[k] = Tp + (T - Tp) * mx; PKp[k] = p;
      PKn[k] += 2.0e17 / Math.sqrt(PKT[k]) * Math.exp(-69090 / PKT[k]) * kf * Math.exp(-PKa[k] / 2.0e-3); PKa[k] += t4; } }
    const dsf = 2.6 * mfv * clamp(phi / 0.5, 0.3, 2) ** 0.7 * Math.sqrt(p) * Math.exp(-6290 / (burned > 0 ? Tb : T)) * t, Tox = burned > 0 ? T + 0.45 * (Tb - T) * clamp(dQ / (H * 30), 0, 1) + 250 : T;
    const turb = pst && th > pst.soi && th < pst.soi + 25 ? 1.8 : 1, dso = 1.2e5 * soot * (XO2 * 0.6) * (XO2 / 0.21) ** 1.5 * clamp((1.3 - phi) / 0.8, 0.3, 2.5) ** 2 * (p / 60) ** 1.8 * Math.exp(-7045 / Tox) * turb * t;
    soot = Math.max(0, soot + dsf - dso);
    hacc += dQ; racc += rate; sacc += dsf;
    if (i % 4 === 0) { const j = i / 4; out.p[j] = p; out.hrr[j] = hacc / H / 4 * (i ? 1 : 0); out.rate[j] = racc / 4 * 1e3; out.T[j] = T; out.sf[j] = sacc; hmax = Math.max(hmax, out.hrr[j]); hacc = racc = sacc = 0; }
    if (aci === 0 && burned >= 0.5 * mf) aci = th;
  }
  let NOm = 0; for (let k = 0; k < npk; k++) NOm += PKm[k] * PKn[k];
  const Pkwh = W / 3.6e6, j0 = (o.soi + 150) | 0, pS = out.p[clamp(j0, 0, 300)], TS = out.T[clamp(j0, 0, 300)], ra = pS * 1e5 / (RA * TS);
  let rmax = 0, sfmax = 1e-15; for (let j = 0; j < 301; j++) { rmax = Math.max(rmax, out.rate[j]); sfmax = Math.max(sfmax, out.sf[j]); }
  return { ev, m: ev.find((e) => e.k === "m"), rmax, sfmax, out, hmax, imep: W / CVD / 1e5, isfc: mf * 1000 / Pkwh, pmax, dpm, CN: 72 + 22 * Math.log10(Math.max(0.3, dpm)), NOx: NOm * 46 / 30 * 1000 / Pkwh * 0.02, soot: soot * 1000 / Pkwh, phi, Tmax, ca50: aci, pS, TS, ra, mf,
    dP: 15000 * (mf / RHOF * 1.3) / 2e-5, egr: o.egr };
}
const FLV = "attribute float aT; attribute float aS; attribute float aA; varying float vT; varying float vA; uniform float uPx;\nvoid main(){ vT = aT; vA = aA; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aS * uPx / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }";
const FLF = ["varying float vT; varying float vA;", "void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); if (r > 0.5) discard; float a = smoothstep(0.5, 0.05, r) * vA;",
  "  vec3 b = vec3(0.25, 0.5, 1.0), o = vec3(1.0, 0.42, 0.06), y = vec3(1.0, 0.92, 0.6); vec3 c = vT < 0.5 ? mix(b, o, vT * 2.0) : mix(o, y, (vT - 0.5) * 2.0);",
  "  gl_FragColor = vec4(c * (0.75 + 0.5 * (1.0 - r)), a); }"].join("\n");

SYS.crdi = (X) => {
  const P = X.p, LOW = isLow(), NSP = LOW ? 560 : 1500, NFL = LOW ? 520 : 1400, SV = 30.6;          // SV: 1 м → 30.6 дм (бодит 85 мм цилиндрийг ×3 томруулав)
  const o = () => ({ pr: +P.pr, qm: +P.qm, soi: +P.soi, qp: +P.qp, dwp: +P.dwp, qpo: +P.qpo, dwo: +P.dwo, egr: +P.egr });
  let hsK = 0, CY = null, RUNS = [], SWP = null, used = new Set(), bK = "", phiA = -60, pause = false, sweep = null;
  const SPR = {};
  function calc() {
    CY = dcycle(o()); const m = CY.m, dp = (+P.pr - CY.pS) * 1e5;
    SPR.dp = dp; SPR.ra = CY.ra; SPR.cone = haCone(CY.ra); SPR.smd = smd(dp, CY.ra) * 1e6; SPR.L = liqL(CY.ra, CY.TS, SPR.cone); SPR.TS = CY.TS; SPR.S1 = haS(1e-3, dp, CY.ra); SPR.tb = 28.65 * RHOF * DHOLE / Math.sqrt(CY.ra * dp); SPR.tid = m.tid; bK = "";
  }

  /* ---- 3D ---- */
  const YH = 5.6, RC = 1.3, YT = YH - 0.45, YJ = YH - 0.08;
  X.tag(X.add(X.rbox(3.4, 2.2, 3.0, 0.1, "#475569", { m: 0.5, r: 0.45 }), 0, 0, 0), "Оптик хөдөлгүүрийн картер (Боудичийн сунгасан поршень, 45° толь)");
  const lin2 = X.add(new T.Mesh(new T.CylinderGeometry(RC + 0.06, RC + 0.06, YH - 2.2, 48, 1, true), own(X, "#e0f2fe", { op: 0.18, r: 0.05, side: true })), 0, 2.2 + (YH - 2.2) / 2, 0); lin2.renderOrder = 6;
  X.tag(lin2, "Кварц шилэн цилиндр (оптик хандалт): цацраг, дөлийг шууд харна");
  X.add(new T.Mesh(new T.CylinderGeometry(RC + 0.02, RC + 0.02, YH - 2.2, 40, 1, true, Math.PI * 0.5, Math.PI), basic(X, { c: "#0b1020", side: true })), 0, 2.2 + (YH - 2.2) / 2, 0);
  X.tag(X.add(X.rbox(3.0, 0.75, 3.0, 0.08, "#6b7280", { m: 0.6, r: 0.4 }), 0, YH, 0), "Цилиндрийн толгой");
  const pis = X.add(new T.Mesh(mergeG([[cylG(RC - 0.02, 0.6, 48), M4(0, -0.3, 0)], [new T.TorusGeometry(0.75, 0.12, 10, 40).rotateX(Math.PI / 2), M4(0, -0.02, 0)]]), X.mat("#9ca3af", { m: 0.7, r: 0.35 })), 0, YT, 0);
  X.tag(pis, "Поршень ω-хэлбэрийн хонхортой (кварц оройтой)");
  const rod = X.add(X.cyl(0.14, 0.14, 2.6, "#64748b", { m: 0.6 }), 0, 0, 0);
  // пьезо инжектор (зүсэлттэй), рейл, насос
  X.tag(X.add(X.cyl(0.22, 0.22, 1.6, "#334155", { m: 0.6, r: 0.35 }), 0, YH + 0.75, 0), "Пьезо инжектор: пьезо багана (≈ 40 мкм) → удирдлагын хавхлага → зүү; 8 × 0.12 мм нүх");
  const stM = own(X, "#c2410c", { e: "#fb923c", ei: 0, r: 0.4 }), stack = X.add(new T.Mesh(mergeG([...Array.from({ length: 14 }, (_, k) => [cylG(0.15, 0.045, 18), M4(0, k * 0.055, 0)])]), stM), 0, YH + 1.05, 0.12);
  X.add(new T.Mesh(new T.PlaneGeometry(0.34, 0.95), own(X, "#e0f2fe", { op: 0.25 })), 0, YH + 1.42, 0.24); X.add(X.cyl(0.05, 0.05, 0.12, "#111827"), 0, YH - 0.1, 0);
  const RX0 = -6.2, RX1 = -1.3, RY = YH + 2.0, RZ = -0.6;
  X.tag(X.add(new T.Mesh(cylG(0.2, RX1 - RX0, 24, "x"), X.mat("#a1a8b3", { m: 0.9, r: 0.25 })), (RX0 + RX1) / 2, RY, RZ), "Common-rail (хуримтлуур, V ≈ 20 см³): даралт ΔP = K·ΔV/V-ээр цацалт бүрт унана");
  X.tag(X.add(X.cyl(0.14, 0.14, 0.45, "#16a34a"), RX0 - 0.1, RY, RZ).rotateZ(Math.PI / 2), "Даралт хязгаарлах/удирдах хавхлага (PCV)");
  X.add(new T.Mesh(tubeG([[RX1, RY, RZ], [-0.6, RY + 0.1, RZ + 0.2], [0, YH + 1.55, 0.05]], 0.045, 30, 8), X.mat("#cbd5e1", { m: 0.85, r: 0.3 })));
  const gR = gauge(X, { r: 0.45, min: 0, max: 2500, step: 500, unit: "бар", sub: "рейлийн даралт" }); X.add(gR.g, -3.6, RY + 0.95, RZ); X.tag(gR.g, "Рейлийн даралтын мэдрэгч (0–2500 бар)");
  const PX0 = -5.8; X.tag(X.add(X.rbox(1.4, 1.5, 1.2, 0.1, "#1f2937", { m: 0.5 }), PX0, 0, -0.2), "Өндөр даралтын насос (радиал 3 бүлүүрт) + оролтын дозатор (IMV)");
  const cam = X.add(new T.Mesh(mergeG([[cylG(0.32, 0.25, 6, "z"), M4(0.08, 0, 0)], [cylG(0.08, 0.3, 12, "z"), null]]), X.mat("#f59e0b", { m: 0.6, r: 0.4 })), PX0, 0.75, 0.45);
  const plg = new T.InstancedMesh(cylG(0.07, 0.5, 12), X.mat("#cbd5e1", { m: 0.85, r: 0.25 }), 3); X.add(plg);
  X.add(new T.Mesh(tubeG([[PX0, 1.5, -0.2], [PX0 - 0.2, 4.5, -0.5], [RX0 + 0.4, RY - 0.3, RZ], [RX0 + 0.7, RY, RZ]], 0.045, 40, 8), X.mat("#cbd5e1", { m: 0.85, r: 0.3 })));
  // самбар: p(φ), HRR, цацалтын хурд + үр дүн
  const bd = board(X, 4.4, 3.7, { px: 960, y: 1.0, bg: "#ffffff" }); X.add(bd.g, 5.35, 0, -0.9, -0.36); X.tag(bd.g, "Дулаан ялгаралт HRR(φ), даралт p(φ), цацалтын хурд; доор — ялгаруулалт ба дуу чимээ");
  const hs = board(X, 2.5, 2.5, { px: 512, y: 1.05, bg: "#000000" }); X.add(hs.g, -3.25, 0, 0.7, 0.25); X.tag(hs.g, "Өндөр хурдны камер (поршений кварц цонх ба 45° толиор доороос): шингэн цацраг — цагаан, уур — шаргал, дөл — хөх (урьдчилан холилдсон) / шар (тортогтой)");
  // цацраг (шингэн) ба дөл (shader)
  const sp = puffs(X, NSP, { size: 0.075, op: 0.95, colors: true }); X.add(sp.pts);
  const SE = new Float32Array(NSP).fill(1e9), SJ = new Uint8Array(NSP), SRr = new Float32Array(NSP), SL1 = new Float32Array(NSP), SL2 = new Float32Array(NSP), SEV = new Uint8Array(NSP); let sRing = 0;
  const fg = new T.BufferGeometry(), FPp = new Float32Array(NFL * 3).fill(-999), FT = new Float32Array(NFL), FS = new Float32Array(NFL), FA = new Float32Array(NFL), FAG = new Float32Array(NFL).fill(-1), FR = new Float32Array(NFL), FJ = new Float32Array(NFL), FYo = new Float32Array(NFL);
  fg.setAttribute("position", new T.BufferAttribute(FPp, 3)); fg.setAttribute("aT", new T.BufferAttribute(FT, 1)); fg.setAttribute("aS", new T.BufferAttribute(FS, 1)); fg.setAttribute("aA", new T.BufferAttribute(FA, 1));
  const flM = new T.ShaderMaterial({ uniforms: { uPx: { value: (innerHeight || 800) * 1.25 * Math.min(2, devicePixelRatio || 1) } }, vertexShader: FLV, fragmentShader: FLF, transparent: true, depthWrite: false });
  const flame = new T.Points(fg, flM); flame.frustumCulled = false; flame.renderOrder = 7; X.add(flame); let fRing = 0;
  const JD8 = new Float32Array(16); for (let k = 0; k < 8; k++) { JD8[k * 2] = Math.cos(k / 8 * TAU + 0.2); JD8[k * 2 + 1] = Math.sin(k / 8 * TAU + 0.2); }
  const TAN15 = Math.tan(15 * D2R), RB = 0.95, SR = rng(29);
  X.label("Оптик цилиндр", [RC + 0.4, YH - 1.2, 0.8]); X.label("Камерын дүрс", [-3.25, 3.85, 0.7]); X.label("Пьезо инжектор", [0.7, YH + 1.9, 0]); X.label("Рейл", [-4.2, RY + 0.45, RZ]); X.label("Өндөр даралтын насос", [PX0, 1.95, 0.4]);
  const lbl = X.label("", [0, YH + 2.9, 0], { cls: "big" });

  /* ---- самбар ---- */
  function drawBoard() {
    const key = Math.round(phiA * 2) + "|" + (CY ? CY.pmax.toFixed(2) + CY.hmax.toFixed(1) : ""); if (key === bK || !CY) return; bK = key;
    bd.scr.set((c, W, H) => {
      const L0 = 84, R0 = W - 84, T0 = 50, B0 = 470, a0 = -30, a1 = 70, sx = (a) => L0 + (a - a0) / (a1 - a0) * (R0 - L0), pm = Math.ceil(CY.pmax / 20) * 20 + 20, hm = Math.max(20, Math.ceil(CY.hmax / 20) * 20);
      const sp_ = (v) => B0 - v / pm * (B0 - T0), sh = (v) => B0 - v / hm * (B0 - T0) * 0.8, rm = Math.max(1, CY.rmax) * 1.15, sr = (v) => B0 + 4 - v / rm * 70;
      txt(c, `p(φ), HRR(φ), цацалтын хурд — ${+P.pr} бар, EGR ${+P.egr} %`, 14, 24, { f: F(20, 800), c: "#0f172a" });
      c.strokeStyle = "#e2e8f0"; c.lineWidth = 1; for (let a = a0; a <= a1; a += 10) { c.beginPath(); c.moveTo(sx(a), T0); c.lineTo(sx(a), B0); c.stroke(); txt(c, String(a), sx(a), B0 + 92, { f: F(16, 600), c: "#475569", a: "center" }); }
      for (const v of ticks(0, pm, 4)) { c.beginPath(); c.moveTo(L0, sp_(v)); c.lineTo(R0, sp_(v)); c.stroke(); txt(c, String(v), L0 - 6, sp_(v), { f: F(16, 600), c: "#0f172a", a: "right" }); }
      for (const v of ticks(0, hm, 4)) txt(c, String(v), R0 + 6, sh(v), { f: F(16, 600), c: "#dc2626" });
      txt(c, "p, бар", L0, T0 - 14, { f: F(16, 800), c: "#0f172a" }); txt(c, "HRR, Ж/°", R0, T0 - 14, { f: F(16, 800), c: "#dc2626", a: "right" }); txt(c, "φ, ° (ДЦ-ээс)", (L0 + R0) / 2, B0 + 114, { f: F(16, 800), c: "#334155", a: "center" });
      const line = (arr, f, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let a = a0; a <= a1; a++) { const x = sx(a), y = f(arr[a + 150]); a === a0 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); };
      c.fillStyle = "rgba(37,99,235,0.18)"; c.beginPath(); c.moveTo(sx(a0), B0 + 4); for (let a = a0; a <= a1; a++) c.lineTo(sx(a), sr(CY.out.rate[a + 150])); c.lineTo(sx(a1), B0 + 4); c.fill(); line(CY.out.rate, sr, "#2563eb", 2.5);
      line(CY.out.p, sp_, "#0f172a", 3); line(CY.out.hrr, sh, "#dc2626", 3);
      for (const e of CY.ev) { txt(c, { p: "пилот", m: "үндсэн", o: "дараах" }[e.k], sx(clamp(e.soi, a0, a1)), B0 + 58, { f: F(16, 800), c: "#2563eb", a: "center" }); if (e.ig != null && e.ig <= a1) { c.strokeStyle = "#f59e0b"; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(sx(e.ig), T0); c.lineTo(sx(e.ig), B0); c.stroke(); c.setLineDash([]); } }
      if (phiA >= a0 && phiA <= a1) { c.strokeStyle = "#7c3aed"; c.lineWidth = 3; c.beginPath(); c.moveTo(sx(phiA), T0); c.lineTo(sx(phiA), B0 + 4); c.stroke(); }
      const R = [["IMEP / ISFC", `${nf(CY.imep, 2)} бар / ${nf(CY.isfc, 0)} г/кВт·ц`], ["p_max / (dp/dφ)max", `${nf(CY.pmax, 0)} бар / ${nf(CY.dpm, 1)} бар/°`], ["Дуу (CN)", `${nf(CY.CN, 1)} дБ`], ["NOx / тортог", `${nf(CY.NOx, 2)} / ${nf(CY.soot, 3)} г/кВт·ц`],
        ["τ_id үндсэн", `${nf(SPR.tid, 3)} мс`], ["S(1 мс) / L_шингэн", `${nf(SPR.S1 * 1000, 1)} / ${nf(SPR.L * 1000, 1)} мм`], ["SMD / конус", `${nf(SPR.smd, 1)} мкм / ${nf(SPR.cone, 1)}°`], ["CA50 / ΔP_рейл", `${nf(CY.ca50, 1)}° / ${nf(CY.dP, 0)} бар`]];
      R.forEach(([n, v], k) => { const x = 14 + (k % 2) * W / 2, y = B0 + 150 + Math.floor(k / 2) * 38; txt(c, n, x, y, { f: F(17, 700), c: "#64748b" }); txt(c, v, x + W / 2 - 26, y, { f: F(18, 800), c: "#0f172a", a: "right" }); });
    });
  }

  function drawCam(act) {
    hs.scr.set((c, W, H) => {
      const cx = W / 2, cy = H / 2 + 14, R = W * 0.4, k = R / RB; c.fillStyle = "#000"; c.fillRect(0, 0, W, H);
      c.strokeStyle = "#475569"; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke(); c.lineWidth = 1.5; c.beginPath(); c.arc(cx, cy, R * 1.28, 0, TAU); c.stroke();
      c.fillStyle = "#e0f2fe"; c.globalAlpha = 0.9; for (let j = 0; j < NSP; j++) { if (sp.P[j * 3 + 1] < -900) continue; c.fillStyle = sp.C[j * 3] > 0.6 ? "#e0f2fe" : "#b45309"; c.fillRect(cx + sp.P[j * 3] * k - 1.5, cy + sp.P[j * 3 + 2] * k - 1.5, 3, 3); }
      c.globalCompositeOperation = "lighter";
      for (let j = 0; j < NFL; j++) { if (FAG[j] < 0 || FA[j] < 0.02) continue; const t = FT[j]; c.globalAlpha = FA[j] * 0.35; c.fillStyle = t < 0.3 ? "#3b82f6" : t < 0.7 ? "#f97316" : "#fde68a"; c.beginPath(); c.arc(cx + FPp[j * 3] * k, cy + FPp[j * 3 + 2] * k, 4 + FS[j] * 14, 0, TAU); c.fill(); }
      c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
      txt(c, `Камер (доороос) · φ = ${nf(phiA, 1)}°`, 10, 18, { f: F(18, 800), c: "#e2e8f0" });
      const m = CY.m, as = (phiA - m.soi) / WDEG * 1000; txt(c, act >= 0 ? `${{ p: "пилот", m: "үндсэн", o: "дараах" }[CY.ev[act].k]} цацалт` : as > 0 && as < 4 ? `ASOI ${nf(as, 2)} мс · S ≈ ${nf(haS(as * 1e-3, SPR.dp, SPR.ra) * 1000, 0)} мм${haS(as * 1e-3, SPR.dp, SPR.ra) > 0.03 ? " (хананд)" : ""}` : "", 10, H - 16, { f: F(17, 700), c: "#fbbf24" });
      txt(c, `L_шингэн ${nf(SPR.L * 1000, 1)} мм`, W - 10, H - 16, { f: F(16, 700), c: "#93c5fd", a: "right" });
    });
  }

  /* ---- бүртгэл, шүүрдэлт, үнэлгээ ---- */
  const injTxt = () => `${P.qp > 0 ? P.qp : 0} / ${P.qm} / ${P.qpo > 0 ? P.qpo : 0}`;
  function rec(kind) {
    X.row([kind || "Бүртгэл", +P.pr, injTxt(), +P.soi, +P.egr, SPR.tid == null ? "—" : +SPR.tid.toFixed(3), +CY.pmax.toFixed(0), +CY.dpm.toFixed(1), +CY.CN.toFixed(1), +CY.isfc.toFixed(0), +CY.NOx.toFixed(2), +CY.soot.toFixed(3)]);
    RUNS.push([+CY.NOx.toFixed(3), +CY.soot.toFixed(4)]); if (RUNS.length > 60) RUNS.shift(); used.add("pr" + P.pr); if ([...used].filter((u) => u.startsWith("pr")).length >= 2) X.step(0); if (P.cv === "tr") setChart();
  }
  function evalCfg() {
    const C = [[`NOx ≤ 2.0 г/кВт·ц: ${nf(CY.NOx, 2)}`, CY.NOx <= 2.0], [`Тортог ≤ 0.10 г/кВт·ц: ${nf(CY.soot, 3)}`, CY.soot <= 0.10], [`Дуу ≤ 87 дБ: ${nf(CY.CN, 1)}`, CY.CN <= 87], [`ISFC ≤ 186 г/кВт·ц: ${nf(CY.isfc, 0)}`, CY.isfc <= 186], [`p_max ≤ 150 бар: ${nf(CY.pmax, 0)}`, CY.pmax <= 150]];
    const load = CY.imep >= 12 && CY.imep <= 14.5, sc = load ? C.filter((q) => q[1]).length * 20 : 0;
    X.result(`<b>Тохиргооны оноо: ${sc}/100</b>${load ? "" : ` — IMEP ${nf(CY.imep, 2)} бар нь зорилтот 12–14.5 бар-аас гадуур (ачааллыг хангаагүй тул 0)`}.<br>${C.map((q) => `${q[1] ? "✓" : "✗"} ${q[0]}`).join("<br>")}`);
    rec(`Үнэлгээ ${sc}/100`); if (sc >= 80) X.step(5);
  }
  function setChart() {
    X.bars(null); const cv = P.cv;
    if (cv === "tr") { chart(X, { x: "NOx, г/кВт·ц", y: "Тортог, г/кВт·ц", type: "both", series: [{ n: "EGR-ийн шүүрдэлт (0 → 40 %)", c: "#7c3aed" }, { n: "Бүртгэсэн тохиргоонууд", c: "#94a3b8" }, { n: "Одоогийн", c: "#dc2626" }], lines: [{ x: 2.0, n: "NOx 2.0", c: "#16a34a" }, { y: 0.10, n: "тортог 0.10", c: "#16a34a" }] });
      X.plotSet(0, SWP || []); X.plotSet(1, RUNS.map((q) => q.slice())); X.plotSet(2, [[+CY.NOx.toFixed(3), +CY.soot.toFixed(4)]]); return; }
    if (cv === "spray") { const a = [], b = [], dp = SPR.dp; for (let t = 0; t <= 2.0001; t += 0.04) { a.push([+t.toFixed(2), +(haS(t * 1e-3, dp, SPR.ra) * 1000).toFixed(2)]); b.push([+t.toFixed(2), +(haS(t * 1e-3, 1000e5, SPR.ra) * 1000).toFixed(2)]); }
      chart(X, { x: "Цацалт эхэлснээс хойш t, мс", y: "Цацрагийн нэвтрэлт S, мм", type: "line", series: [{ n: `Хироясу–Араи, Δp = ${nf(dp / 1e5, 0)} бар, ρ_a = ${nf(SPR.ra, 1)} кг/м³`, c: "#2563eb" }, { n: "Δp = 1000 бар (харьцуулах)", c: "#94a3b8" }], xr: [0, 2], lines: [{ y: +(SPR.L * 1000).toFixed(1), n: "шингэний урт", c: "#f59e0b" }, { y: 30, n: "хонхорын хана ≈ 30 мм", c: "#dc2626" }, { x: +(SPR.tb * 1000).toFixed(3), n: "t_b", c: "#16a34a" }] });
      X.plotSet(0, a); X.plotSet(1, b); return; }
    const pt = (arr, s = 1) => { const r = []; for (let a = -40; a <= 90; a++) r.push([a, +(arr[a + 150] * s).toFixed(2)]); return r; };
    if (cv === "hrr") { chart(X, { x: "φ, ° (ДЦ-ээс)", y: "HRR, Ж/° · цацалтын хурд ×10, мг/мс", type: "line", series: [{ n: "HRR (хос Вибе)", c: "#dc2626" }, { n: "Цацалтын хурд ×10", c: "#2563eb" }], xr: [-40, 90] }); X.plotSet(0, pt(CY.out.hrr)); X.plotSet(1, pt(CY.out.rate, 10)); return; }
    chart(X, { x: "φ, ° (ДЦ-ээс)", y: "Цилиндрийн даралт p, бар", type: "line", series: [{ n: `p(φ): p_max ${nf(CY.pmax, 0)} бар`, c: "#0f172a" }, { n: "Шахалт (шатаагүй)", c: "#94a3b8" }], xr: [-40, 90], lines: [{ x: +P.soi, n: "SOI", c: "#2563eb" }] });
    X.plotSet(0, pt(CY.out.p)); if (!MOT) MOT = dcycle({ pr: 1600, qm: 0.001, soi: 80, qp: 0, dwp: 10, qpo: 0, dwo: 10, egr: +P.egr }); X.plotSet(1, pt(MOT.out.p));
  }
  let MOT = null;

  /* ---- цацраг, дөл (кадр бүр, шинэ объектгүй) ---- */
  const phiStep = (a) => (a > -35 && a < 80 ? +P.slow : 260);
  function emitSpray(ev, k0, n) { for (let i = 0; i < n; i++) { const j = sRing; sRing = (sRing + 1) % NSP; SE[j] = phiA; SJ[j] = (k0 + i) % 8; SRr[j] = 0.55 + 0.45 * Math.sqrt(SR()); SL1[j] = SR() * 2 - 1; SL2[j] = SR() * 2 - 1; SEV[j] = ev; } }
  function emitFlame(n, tT, rMin, rMax) { for (let i = 0; i < n; i++) { const j = fRing; fRing = (fRing + 1) % NFL; FAG[j] = 0; FJ[j] = Math.floor(SR() * 8) + SR() * 0.6 - 0.3; FR[j] = lerp(rMin, rMax, Math.sqrt(SR())); FT[j] = clamp(tT + (SR() - 0.5) * 0.2, 0, 1); FYo[j] = (SR() - 0.5) * 0.12; } }
  const I = {
    title: "Common-rail дизель: рейлийн даралт, олон үе шаттай цацалт, цацраг, асах хоцрогдол, HRR, тортог–NOx",
    goal: "Оптик хандалттай нэг цилиндрт дизельд <b>рейлийн даралт</b>, <b>пилот / үндсэн / дараах цацалт</b>-ын хэмжээ ба хугацаа, <b>EGR</b>-ийг тохируулж: цацрагийн <b>нэвтрэлт (Хироясу–Араи)</b>, SMD, шингэний уртыг; <b>асах хоцрогдол</b> (Аррениус, Ливенгуд–Ву), хос Вибегийн <b>дулаан ялгаралт</b>, <b>dp/dφ → дуу чимээ</b>-г харах; <b>тортог–NOx зөрчлийн муруй</b>-г байгуулж, хязгаарыг (NOx ≤ 2.0, тортог ≤ 0.10 г/кВт·ц, дуу ≤ 87 дБ, ISFC ≤ 186, p_max ≤ 150 бар) хангах тохиргоог олох.",
    kit: ["Оптик нэг цилиндрт дизель (B 85 × S 90 мм, ε 16.5, 1500 эрг/мин), кварц цилиндр, өндөр хурдны камер", "Common-rail: радиал бүлүүрт өндөр даралтын насос (IMV), рейл 20 см³, PCV, даралтын мэдрэгч", "Пьезо инжектор: 8 нүх × 0.12 мм, хамгийн бага цацалт ≈ 0.5 мг", "Цилиндрийн даралтын пьезо мэдрэгч (0.1 ° алхам), кривошипын энкодер", "EGR хавхлага, хөргөгч; яндангийн шинжлэгч (NOx, утаа — тортог)", "Шаталтын анализын программ (HRR, CA50, дуу)"],
    theory: "<p><b>Цацалт:</b> ṁ = n·C<sub>d</sub>A√(2ρ<sub>f</sub>Δp). Хироясу–Араи: t &lt; t<sub>b</sub> = 28.65ρ<sub>f</sub>d/√(ρ<sub>a</sub>Δp) үед S = 0.39√(2Δp/ρ<sub>f</sub>)·t, дараа нь S = 2.95(Δp/ρ<sub>a</sub>)<sup>0.25</sup>√(d·t); конус θ = 83.5(L/d)<sup>−0.22</sup>(d/D<sub>0</sub>)<sup>0.15</sup>(ρ<sub>a</sub>/ρ<sub>f</sub>)<sup>0.26</sup>. SMD — Хироясу (1989) хос томьёоны их нь; шингэний урт (Сиберс) Δp-ээс бараг хамаарахгүй, ρ<sub>a</sub>, T<sub>a</sub> өсөхөд богиносно.</p>" +
      "<p><b>Асах хоцрогдол:</b> τ = 0.44·p<sup>−1.19</sup>·exp(4650/T)·(0.21/X<sub>O₂</sub>) мс (Вольфер, Аррениус хэлбэр), хувьсах нөхцөлд ∫dt/τ = 1 (Ливенгуд–Ву). <b>HRR:</b> Ватсоны хос Вибе — урьдчилан холилдсон хэсэг β = 1 − 0.926φ<sup>0.37</sup>/τ<sup>0.26</sup>, үлдсэн нь диффузийн шаталт; дулаан алдагдал — Хоэнберг. dp/dφ их → дуу (CN ≈ 72 + 22·lg(dp/dφ)<sub>max</sub>, сургалтын хамаарал). Пилот цацалт τ-г богиносгож β, dp/dφ-г бууруулна.</p>" +
      "<p><b>Ялгаруулалт:</b> NO — дулааны (Зельдович) механизм, дөлийн T<sub>ад</sub>-аас экспоненциал: EGR X<sub>O₂</sub>-г бууруулж NO-г огцом бууруулна. Тортог (Хироясу): dm<sub>sf</sub>/dt = A·m<sub>fv</sub>p<sup>0.5</sup>e<sup>−E/RT</sup>, исэлдэлт ∝ m<sub>s</sub>·p<sub>O₂</sub>·e<sup>−E/RT</sup> — EGR ихсэхэд тортог өснө (<b>зөрчил</b>); өндөр Δp холилдоог сайжруулж, дараах цацалт хожуу шатаалтын турбулент, T-ээр тортгийг исэлдүүлнэ.</p>",
    safety: "Рейлийн даралт 2500 бар хүртэл — даралттай шугамыг хэзээ ч бүү суллах/чангалах (тос арьсанд нэвтэрч ноцтой гэмтэл үүсгэнэ), хөдөлгүүр зогсоод даралт буусныг мэдрэгчээр шалга; пьезо инжекторын драйвер 150–200 В — холбогчийг унтраасан үед салга; кварц цилиндр — хэт даралт ба дулааны цохилтоос сэргийл, хамгаалалтын хаалтын ард ажигла; яндангийн хийг гадагш гаргах, лазер/строб гэрэлд нүдний хамгаалалт.",
    steps: ["Рейлийн даралтыг өөрчилж нэвтрэлт, SMD, шингэний уртыг харьцуулах (≥ 2 бүртгэл)", "Үндсэн цацалтын эхлэл SOI-г өөрчилж p_max, дуу, NOx-ийг ажиглах", "Пилот цацалтаар dp/dφ ба дууг бууруулах", "EGR-ийн шүүрдэлтээр тортог–NOx зөрчлийн муруй авах", "Дараах цацалтаар тортгийг бууруулах", "Бүх хязгаарыг хангах тохиргоо олж үнэлүүлэх (≥ 80 оноо)"],
    params: [
      { k: "pr", n: "Рейлийн даралт", u: "бар", min: 300, max: 2500, step: 50, v: 1600 },
      { k: "qm", n: "Үндсэн цацалт", u: "мг", min: 8, max: 40, step: 0.5, v: 30 },
      { k: "soi", n: "Үндсэн цацалтын эхлэл SOI (ДЦ-ээс)", u: "°", min: -15, max: 8, step: 0.5, v: -4 },
      { k: "qp", n: "Пилот цацалт", u: "мг", min: 0, max: 4, step: 0.5, v: 1.5 },
      { k: "dwp", n: "Пилот → үндсэн завсар", u: "°", min: 5, max: 25, step: 1, v: 12 },
      { k: "qpo", n: "Дараах (post) цацалт", u: "мг", min: 0, max: 8, step: 0.5, v: 0 },
      { k: "dwo", n: "Үндсэн → дараах завсар", u: "°", min: 3, max: 30, step: 1, v: 10 },
      { k: "egr", n: "EGR", u: "%", min: 0, max: 45, step: 1, v: 15 },
      { k: "slow", n: "Удаашруулсан харагдац", opts: [[8, "Маш удаан (8 °/с)"], [20, "Удаан (20 °/с)"], [45, "Дунд (45 °/с)"]], v: 20 },
      { k: "cv", n: "График", opts: [["p", "Цилиндрийн даралт p(φ)"], ["hrr", "HRR ба цацалтын хурд"], ["tr", "Тортог–NOx зөрчил"], ["spray", "Цацрагийн нэвтрэлт S(t)"]], v: "p" },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", pri: true, icon: "rec" }, { k: "egr", n: "EGR-ийн шүүрдэлт", icon: "play" }, { k: "eval", n: "Тохиргоог үнэлэх", icon: "check" }, { k: "pause", n: "Хөдөлгөөн зогсоох", icon: "pause" }],
    chart: { x: "φ, °", y: "p, бар", type: "line", series: [{ n: "p" }] },
    cols: ["Сорил", "p_рейл, бар", "Цацалт п/ү/д, мг", "SOI, °", "EGR, %", "τ_id, мс", "p_max, бар", "(dp/dφ)max, бар/°", "Дуу, дБ", "ISFC, г/кВт·ц", "NOx, г/кВт·ц", "Тортог, г/кВт·ц"],
    view: { pos: [0.5, 5.9, 14.6], target: [0.6, 4.2, 0] },
    reset() { RUNS = []; SWP = null; used = new Set(); sweep = null; MOT = null; phiA = -60; pause = false; X.act("pause", { on: false, n: "Хөдөлгөөн зогсоох" }); SE.fill(1e9); FAG.fill(-1); FPp.fill(-999); sp.P.fill(-999); sp.upd(); X.result(null); calc(); setChart(); drawBoard(); },
    onParam(k) {
      if (k === "slow") return; if (k === "cv") { setChart(); return; }
      calc(); if (k === "egr") MOT = null; setChart();
      if (k === "soi") X.step(1); if ((k === "qp" || k === "dwp") && +P.qp > 0) X.step(2); if ((k === "qpo" || k === "dwo") && +P.qpo > 0) X.step(4);
      const dwMs = +P.dwp / WDEG * 1000; if ((k === "dwp" || k === "pr") && +P.qp > 0 && dwMs < 0.25) X.note("Пилот–үндсэн завсар < 0.25 мс — гидравлик завсар хэт бага, цацалтууд нийлж болзошгүй", true);
      if (CY.pmax > 150) X.note(`p_max ${nf(CY.pmax, 0)} бар > 150 бар — цилиндрийн толгойн хязгаар!`, true);
    },
    onAction(k) {
      if (k === "rec") rec();
      else if (k === "eval") evalCfg();
      else if (k === "pause") { pause = !pause; X.act("pause", { on: pause, n: pause ? "Хөдөлгөөн үргэлжлүүлэх" : "Хөдөлгөөн зогсоох" }); }
      else if (k === "egr") { if (sweep) return X.note("Шүүрдэлт явж байна", true); sweep = { i: 0, pts: [] }; X.note("EGR 0 → 40 %: бусад тохиргоо тогтмол, 9 цикл тооцно"); }
    },
    tick(dt0) {
      const dt = Math.min(dt0, 0.05);
      if (sweep) { const e = +sweep.i * 5, r = dcycle(Object.assign(o(), { egr: e })); sweep.pts.push([+r.NOx.toFixed(3), +r.soot.toFixed(4)]); X.row([`EGR ${e} %`, +P.pr, injTxt(), +P.soi, e, r.m.tid == null ? "—" : +r.m.tid.toFixed(3), +r.pmax.toFixed(0), +r.dpm.toFixed(1), +r.CN.toFixed(1), +r.isfc.toFixed(0), +r.NOx.toFixed(2), +r.soot.toFixed(3)]);
        sweep.i++; if (sweep.i > 8) { SWP = sweep.pts; sweep = null; X.step(3); if (P.cv !== "tr") X.setParam("cv", "tr"); setChart(); } }
      if (!CY) return;
      const prev = phiA; if (!pause) { phiA += phiStep(phiA) * dt; if (phiA > 180) { phiA = -180; SE.fill(1e9); } }
      const dphi = phiA - prev;
      // поршень, бүлүүр, насос
      const yP = YT - xPis(phiA * D2R) * SV; pis.position.y = yP; rod.position.y = yP - 3.2;
      cam.rotation.z = phiA * D2R * 0.5; for (let k = 0; k < 3; k++) { const a = k / 3 * TAU, lift = 0.08 * (1 + Math.cos(phiA * D2R * 0.5 - a)); plg.setMatrixAt(k, M4T(PX0 + Math.cos(a + Math.PI / 2) * (0.42 + lift), 0.75 + Math.sin(a + Math.PI / 2) * (0.42 + lift), 0.45, 0, 0, a)); } plg.instanceMatrix.needsUpdate = true;
      // идэвхтэй цацалт: пьезо багана, рейлийн даралтын уналт
      let act = -1, sinceEnd = 1e3; for (let i = 0; i < CY.ev.length; i++) { const e = CY.ev[i], u = phiA - e.soi; if (u >= 0 && u < e.dur) act = i; else if (u >= e.dur) sinceEnd = Math.min(sinceEnd, u - e.dur); }
      stack.scale.y = act >= 0 ? 1.05 : 1; stM.emissiveIntensity = act >= 0 ? 0.9 : 0;
      gR.set(+P.pr - (act >= 0 || sinceEnd < 30 ? CY.dP * (act >= 0 ? 1 : Math.exp(-sinceEnd / 8)) : 0));
      if (act >= 0 && dphi > 0) { const e = CY.ev[act], n = Math.max(1, Math.round(dphi / Math.max(0.5, e.dur) * NSP * (e.k === "m" ? 0.75 : 0.25))); emitSpray(act, sRing, Math.min(n, 60)); }
      // шингэн цацраг: S(t) (Хироясу–Араи), шингэний уртаас цааш ууршина
      const Lv = SPR.L * SV, cone = Math.tan(SPR.cone / 2 * D2R);
      for (let j = 0; j < NSP; j++) {
        const age = (phiA - SE[j]) / WDEG; if (!(age >= 0) || age > 0.004) { sp.P[j * 3 + 1] = -999; continue; }
        const r = Math.min(haS(age, SPR.dp, SPR.ra) * SV * SRr[j], RB), liq = r <= Lv, o3 = j * 3;                  // шингэн — цайвар цэнхэр, уур — бүдэг шаргал
        sp.C[o3] = liq ? 0.8 : 0.42; sp.C[o3 + 1] = liq ? 0.92 : 0.3; sp.C[o3 + 2] = liq ? 1 : 0.16;
        const k = SJ[j], cx = JD8[k * 2], cz = JD8[k * 2 + 1], lat = r * cone * SL1[j];
        sp.P[j * 3] = cx * r - cz * lat; sp.P[j * 3 + 2] = cz * r + cx * lat; sp.P[j * 3 + 1] = YJ - r * TAN15 + r * cone * SL2[j] * 0.6;
      }
      sp.upd();
      // дөл: HRR-тай пропорциональ; урьдчилан холилдсон хэсэг — хөх, диффузийн (тортогтой) — шар-улбар
      const ja = clamp(Math.round(phiA) + 150, 0, 300), h = CY.out.hrr[ja] / Math.max(1, CY.hmax), sf = CY.out.sf[ja];
      if (h > 0.01 && dphi > 0) { const m = CY.m, prem = m && m.ig != null && phiA < m.ig + m.dp * 0.8; emitFlame(Math.min(80, Math.round(h * dphi * NFL * 0.09) + 1), prem ? 0.12 : clamp(0.55 + 0.45 * sf / CY.sfmax, 0.55, 1), Lv * 0.9, RB); }
      for (let j = 0; j < NFL; j++) {
        if (FAG[j] < 0) { FA[j] = 0; continue; } FAG[j] += Math.max(0, dphi); if (FAG[j] > 14 || dphi < -1) { FAG[j] = -1; FA[j] = 0; FPp[j * 3 + 1] = -999; continue; }
        const a = FJ[j] / 8 * TAU + 0.2 + FAG[j] * 0.01, r = Math.min(RB + 0.15, FR[j] + FAG[j] * 0.02); FPp[j * 3] = Math.cos(a) * r; FPp[j * 3 + 2] = Math.sin(a) * r; FPp[j * 3 + 1] = YJ - r * TAN15 + FYo[j] + FAG[j] * 0.004;
        FS[j] = 0.22 + FAG[j] * 0.025; FA[j] = (1 - FAG[j] / 14) * 0.85;
      }
      fg.attributes.position.needsUpdate = fg.attributes.aT.needsUpdate = fg.attributes.aS.needsUpdate = fg.attributes.aA.needsUpdate = true;
      if (g10(dt)) { drawBoard(); if (!pause || dphi !== 0 || !hsK) { drawCam(act); hsK = 1; } setL(lbl, `φ = ${nf(phiA, 0)}° · ${act >= 0 ? { p: "пилот цацалт", m: "үндсэн цацалт", o: "дараах цацалт" }[CY.ev[act].k] : h > 0.01 ? "шаталт" : phiA < 0 ? "шахалт" : "тэлэлт"} · p = ${nf(CY.out.p[ja], 0)} бар`); }
    },
    read() {
      const m = CY.m;
      return [["IMEP / ISFC", `${nf(CY.imep, 2)} бар / ${nf(CY.isfc, 0)} г/кВт·ц`], ["p_max / (dp/dφ)max", `${nf(CY.pmax, 0)} бар / ${nf(CY.dpm, 2)} бар/°`], ["Шаталтын дуу", nf(CY.CN, 1), "дБ"], ["NOx / тортог", `${nf(CY.NOx, 2)} / ${nf(CY.soot, 3)}`, "г/кВт·ц"],
        ["Асах хоцрогдол (пилот / үндсэн)", `${CY.ev[0].k === "p" ? nf(CY.ev[0].tid, 3) : "—"} / ${nf(m.tid, 3)}`, "мс"], ["Урьдчилан холилдсон хувь β", nf(m.beta, 2)], ["CA50", nf(CY.ca50, 1), "°"], ["Цэнэглэлтийн φ", nf(CY.phi, 2)],
        ["ρ_a / T_a (SOI)", `${nf(SPR.ra, 1)} кг/м³ / ${nf(SPR.TS, 0)} К`], ["Нэвтрэлт S(1 мс) / t_b", `${nf(SPR.S1 * 1000, 1)} мм / ${nf(SPR.tb * 1e6, 0)} мкс`], ["Шингэний урт / конус", `${nf(SPR.L * 1000, 1)} мм / ${nf(SPR.cone, 1)}°`], ["SMD", nf(SPR.smd, 1), "мкм"],
        ["Цахилгаан импульс ET (п/ү/д)", CY.ev.map((e) => nf(e.et, 3)).join(" / "), "мс"], ["Рейлийн уналт ΔP", nf(CY.dP, 0), "бар"]];
    },
    busy: () => !!sweep,
    snap: () => ({ runs: RUNS, swp: SWP, used: [...used] }),
    load(s) {
      if (!s) return; const pp = (a) => Array.isArray(a) ? a.slice(0, 60).filter((q) => Array.isArray(q) && q.length === 2).map((q) => [+q[0] || 0, +q[1] || 0]) : [];
      RUNS = pp(s.runs); SWP = s.swp ? pp(s.swp) : null; used = new Set(Array.isArray(s.used) ? s.used.map(String) : []); setChart();
    },
    dispose() { flM.dispose(); },
  };
  const g10 = gate(10);
  return I;
};

L.sim("icesys", (X, mode, sub) => (SYS[mode] || SYS.inj)(X, sub));
})();
