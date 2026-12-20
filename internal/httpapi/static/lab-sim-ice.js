/* surgalt.mn — лабораторийн хөдөлгүүр «ice»: авто хөдөлгүүрийн механик инженерчлэл — дотоод шаталтын хөдөлгүүр (их сургуулийн түвшин).
   stroke — зүсэлттэй нэг цилиндр: тахир гол–бүлүүрийн кинематик x(φ), хий хуваарилалтын фаз, Вибегийн шаталт + Вошнигийн дулаан алдагдал
            → p–V, log p–log V, p–φ, IMEP/PMEP, η_i, Дуо–Эйзатын тогшилтын интеграл, дөлийн фронтын shader, 4 цилиндрийн дараалал 1-3-4-2
   strip  — стенд дээрх 4 цилиндрт хөдөлгүүр задлах/угсрах: цагийн тэмдэг, задлах дараалал, нутромероор зууван/конус элэгдэл,
            щупаар цагиргийн ба хавхлагын завсар, Plastigage (c = πd₀²/4w), толгойн боолтыг момент + өнцгөөр (TTY), дарааллын шалгагч, оноо
   diag   — механик оношилгоо: seed-тэй нуугдмал гэмтэл → компресс (хуурай/тостой), харьцангуй компресс, leak-down % (хоёр хошууны загвар),
            чагнах цэг, вакуумын зүүний хэв шинж, 5 хийн анализатор (элементийн баланс + усан хийн тэнцвэр, Бретшнайдерийн λ), онош ба оноо
   heat   — оптик цонхтой судалгааны цилиндр: адиабат дөлийн T (JANAF энтальпи, CO₂/H₂O диссоциаци), олон хэсэгт 2 бүсийн загвар,
            Зельдовичийн NO кинетик, яндангийн T, хөргөлт ба яндангийн калориметрээр дулааны баланс (хэрэглэгч бөглөж шалгуулна)
   dyno   — эргүүлэг гүйдлийн тоормосны стенд: бүрэн ачааллын M(n), P = 2πnM, η_v, BSFC (гадаад шинжийн дагуу), MBT ба λ тааруулга,
            Морзын сорилоор механик алдагдал, ISO 1585 / SAE J1349 (DIN 70020-тай харьцуулсан) засварын коэффициент
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (stroke-ийн зүсэлт 2.4 дахин томруулсан). Санамсаргүй тоо — зөвхөн seed-тэй
   mulberry32. Канвасыг өөрчлөгдсөн үед ≤ 10 Гц-ээр л зурна; кадр бүрд геометр, материал, массив үүсгэхгүй. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE; if (!T) return;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false }); };
const UP = new T.Vector3(0, 1, 0), _d = new T.Vector3(), _p = new T.Vector3(), _s = new T.Vector3(), _q = new T.Quaternion(), _e = new T.Euler(), _m4 = new T.Matrix4();
// seg(mesh, a, b) — y∈[0,1] геометртэй мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const setS = (scr, lines) => { const key = [].concat(lines).join("|"); if (scr._s !== key) { scr._s = key; scr.set(lines); } };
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
const cylG = (r, h, seg = 20, ax = "y") => { const g = new T.CylinderGeometry(r, r, h, seg); if (ax === "x") g.rotateZ(Math.PI / 2); else if (ax === "z") g.rotateX(Math.PI / 2); return g; };
const tubeG = (pts, r, seg = 40, rs = 8, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), closed), seg, r, rs, closed);
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => ((Date.now() ^ (performance.now() * 1e3)) >>> 0) % 2147483647 || 1;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dots, line}], {xr, yr, xl, yl, lines, fs, bg, fg, grid}) — канвас дээрх жижиг график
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
// puffs(X, n, {c, size, op, colors}) → {pts, P (Float32Array), n, upd()} — нэг Points (бөөмс); байрлалыг кадр бүрд P-д шууд бичнэ
function puffs(X, n, o = {}) {
  const geo = new T.BufferGeometry(), P = new Float32Array(n * 3).fill(-999); geo.setAttribute("position", new T.BufferAttribute(P, 3)); geo.setDrawRange(0, n);
  if (o.colors) geo.setAttribute("color", new T.BufferAttribute(o.colors, 3));
  const m = new T.PointsMaterial({ color: X.col(o.c || "#e5e7eb"), size: o.size || 0.12, map: dotTex(), transparent: true, opacity: o.op ?? 0.7, depthWrite: false, sizeAttenuation: true, toneMapped: false, vertexColors: !!o.colors });
  if (o.add) m.blending = T.AdditiveBlending;
  const pts = new T.Points(geo, m); pts.frustumCulled = false; pts.renderOrder = 5;
  return { pts, P, n, mat: m, upd() { geo.attributes.position.needsUpdate = true; } };
}
// дөлийн shader: uMode 0 — бөмбөрцөг фронт (stroke), 1 — оптик цонхны диск (heat): төв нь эрт шатсан (халуун), ирмэг нь сүүлд шатсан
const FLV = "varying vec3 vP; varying vec3 vN; varying vec3 vV;\nvoid main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }";
const FLF = [
  "uniform float uT; uniform float uTin; uniform float uTout; uniform float uR; uniform float uOp; uniform float uK; uniform float uMode;",
  "varying vec3 vP; varying vec3 vN; varying vec3 vV;",
  "float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }",
  "float n3(vec3 p){ vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);",
  "  return mix(mix(mix(h3(i), h3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 0.0)), h3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),",
  "             mix(mix(h3(i + vec3(0.0, 0.0, 1.0)), h3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 1.0)), h3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }",
  "vec3 tcol(float T){ vec3 c = mix(vec3(0.30, 0.02, 0.0), vec3(0.95, 0.22, 0.02), smoothstep(900.0, 1700.0, T));",
  "  c = mix(c, vec3(1.0, 0.60, 0.10), smoothstep(1700.0, 2200.0, T)); c = mix(c, vec3(1.0, 0.92, 0.55), smoothstep(2200.0, 2650.0, T));",
  "  return mix(c, vec3(0.80, 0.90, 1.0), smoothstep(2650.0, 3200.0, T)); }",
  "void main(){",
  "  float nz = n3(vP * 7.0 + vec3(0.0, uT * 2.3, uT * 1.6)) * 0.65 + n3(vP * 19.0 - vec3(uT * 2.9)) * 0.35;",
  "  vec3 col; float a;",
  "  if (uMode < 0.5) {",
  "    float rim = 1.0 - abs(dot(normalize(vN), normalize(vV)));",
  "    col = tcol(mix(uTin, uTout, rim) + (nz - 0.5) * 380.0); a = (0.22 + 0.78 * rim) * (0.55 + 0.45 * nz);",
  "    float kk = uK * step(0.72, n3(vP * 31.0 + vec3(uT * 47.0))); col = mix(col, vec3(1.0, 0.95, 0.9), kk); a = max(a, kk);",
  "  } else {",
  "    float r = length(vP.xy); float edge = uR * (0.86 + 0.28 * nz);",
  "    if (r < edge) { col = tcol(mix(uTin, uTout, clamp(r / max(uR, 1e-3), 0.0, 1.0)) + (nz - 0.5) * 220.0); a = 0.92; float fr = smoothstep(edge - 0.10, edge, r); col = mix(col, vec3(1.0, 0.85, 0.45), fr * 0.7); }",
  "    else { col = vec3(0.06, 0.10, 0.22) + vec3(0.04, 0.05, 0.12) * nz; a = 0.55; }",
  "    float kk = uK * step(0.8, n3(vP * 25.0 + vec3(uT * 41.0))); col = mix(col, vec3(1.0), kk * 0.8);",
  "  }",
  "  gl_FragColor = vec4(col, clamp(a * uOp, 0.0, 1.0));",
  "}"].join("\n");
function flameMat(mode) {
  return new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uTin: { value: 2600 }, uTout: { value: 2000 }, uR: { value: 0 }, uOp: { value: 0 }, uK: { value: 0 }, uMode: { value: mode } },
    vertexShader: FLV, fragmentShader: FLF, transparent: true, depthWrite: false, side: mode ? T.DoubleSide : T.FrontSide, blending: mode ? T.NormalBlending : T.AdditiveBlending });
}

/* ======================= нийтлэг загвар: 2.0 л, 4 цилиндр, B × S = 86 × 86 мм, l = 143.5 мм ======================= */
const EB = 0.086, ES = 0.086, ER = ES / 2, EL = 0.1435, EA = Math.PI / 4 * EB * EB, VD = EA * ES, NZ = 4;
const RAIR = 287, LHV = 43.5e6, AFR = 14.6, KTAU = 1.4;
// x(φ) — бүлүүрийн ДҮЦ-ээс шилжилт, м (φ радиан, 0 = ДҮЦ)
const xPist = (ph) => ER * (1 - Math.cos(ph)) + EL - Math.sqrt(EL * EL - (ER * Math.sin(ph)) ** 2);
const wiebe = (ph, ph0, dph, a = 5, m = 2) => ph <= ph0 ? 0 : 1 - Math.exp(-a * ((ph - ph0) / dph) ** (m + 1));
const dwiebe = (ph, ph0, dph, a = 5, m = 2) => { if (ph <= ph0) return 0; const u = (ph - ph0) / dph; return a * (m + 1) / dph * u ** m * Math.exp(-a * u ** (m + 1)); };
// siCycle — Отто циклийн нэг бүсийн загвар (0.5° алхам, φ = −360…+360, 0 = шаталтын ДҮЦ): хийн солилцоо, политроп шахалт,
//   Вибегийн дулаан ялгаралт (a = 5, m = 2), Вошнигийн дулаан дамжуулалт, хаалттай хэсгийг RK2-оор; Дуо–Эйзатын тогшилтын интеграл.
function siCycle(o) {
  const N = 1440, H = 0.5, eps = o.eps, Vc = VD / (eps - 1), V = (d) => Vc + EA * xPist(d * D2R);
  const n = o.n, lam = o.lam ?? 1, egr = o.egr ?? 0, etac = o.etac ?? 0.98, Tw = 440, nc = 1.32, Sp = 2 * ES * n / 60, dt = H / (6 * n);
  const pex = 1.05, Tin = 305 + 120 * egr, xr = clamp(0.8 * (pex / o.pin) ** 0.77 / eps, 0.02, 0.35), Tivc = (1 - xr) * (Tin + 10) + xr * 800;
  const phI = -180 + o.ivc, phE = 180 - o.evo, phS = -o.ign;
  const pin = o.pin * (1 - 0.025 * (n / 3000) ** 2), Vi = V(phI), m = pin * 1e5 * Vi / (RAIR * Tivc);
  const ma = m * (1 - xr - egr), mf = ma / (AFR * lam), Qt = mf * LHV * etac;
  const A = (k) => new Float64Array(N + 1), ph = A(), Va = A(), p = A(), xb = A(), Tu = A(), Tg = A(), pmo = A(), qw = A();
  let KI = 0, phK = null, pE = 0, done = false, Qw = 0, Tr = 0, pr = 0, Vr = 0;
  for (let i = 0; i <= N; i++) {
    const d = -360 + i * H; ph[i] = d; Va[i] = V(d); pmo[i] = d >= phI && d < phE ? pin * (Vi / Va[i]) ** nc : NaN;
    let pp;
    if (d < phI) pp = d < -180 ? pin + (pex - pin) * Math.exp(-(d + 360) / 14) - 0.03 * (n / 3000) ** 2 * Math.sin(Math.PI * (d + 360) / 180) : pin;
    else if (d < phE && i > 0 && ph[i - 1] >= phI) {
      const x0 = xb[i - 1], x1 = wiebe(d, phS, o.dur), pv = p[i - 1], V0 = Va[i - 1], V1 = Va[i];
      const g = lerp(1.34, 1.24, x1), T0 = pv * 1e5 * V0 / (m * RAIR);
      if (!Tr && d >= phS) { Tr = T0; pr = pv; Vr = V0; }
      const w = 2.28 * Sp + (Tr ? 3.24e-3 * VD * Tr / (pr * Vr) * Math.max(0, pv - pmo[i - 1]) : 0);
      const h = 3.26 * EB ** -0.2 * (pv * 100) ** 0.8 * T0 ** -0.55 * w ** 0.8, Aw = 2.2 * EA + Math.PI * EB * (V0 - Vc) / EA + Math.PI * EB * 0.01;
      const dQw = h * Aw * (T0 - Tw) * dt; Qw += dQw; qw[i] = Qw;
      const dV = V1 - V0, dQ = Qt * (x1 - x0) - dQw, f = (P, VV) => (-g * P * dV + (g - 1) * dQ) / VV, k1 = f(pv * 1e5, V0), k2 = f(pv * 1e5 + k1, V1);
      pp = Math.max(0.05, pv + (k1 + k2) / 2 / 1e5); xb[i] = x1;
    } else if (d < phE) pp = pin;
    else { if (!pE) pE = p[i - 1]; const tb = 14 * (n / 3000) ** 0.5; pp = pex + (pE - pex) * Math.exp(-(d - phE) / tb) + 0.04 * (n / 3000) ** 2; xb[i] = 1; qw[i] = Qw; }
    p[i] = pp; if (d < phI) qw[i] = 0;
    Tu[i] = d >= phI && d < phE ? Tivc * (pp / pin) ** (0.3 / 1.3) : (d < phI ? Tin : NaN);
    Tg[i] = pp * 1e5 * Va[i] / (m * RAIR);
    if (d >= phI && !done && o.ron) { const tau = KTAU * 17.68 * (o.ron / 100) ** 3.402 * pp ** -1.7 * Math.exp(3800 / Tu[i]); KI += dt * 1000 / tau; if (KI >= 1 && phK == null && xb[i] < 0.98) phK = d; if (xb[i] >= 0.98) done = true; }
  }
  let W = 0, Wg = 0; for (let i = 1; i <= N; i++) { const dw = (p[i] + p[i - 1]) / 2 * 1e5 * (Va[i] - Va[i - 1]); W += dw; if (ph[i] > -180 && ph[i] <= 180) Wg += dw; }
  let pm = 0, phm = 0, ca10 = null, ca50 = null, ca90 = null, Tm = 0; for (let i = 0; i <= N; i++) { if (p[i] > pm) { pm = p[i]; phm = ph[i]; } if (ph[i] > -180 && ph[i] < 180) Tm = Math.max(Tm, Tg[i]); if (ca10 == null && xb[i] >= 0.1) ca10 = ph[i]; if (ca50 == null && xb[i] >= 0.5) ca50 = ph[i]; if (ca90 == null && xb[i] >= 0.9) ca90 = ph[i]; }
  const iE = Math.round((phE + 360) / H);
  return { N, H, Vc, ph, Va, p, xb, Tu, Tg, pmo, qw, m, ma, mf, Qt, Qw, xr, Tivc, pin, pex, phI, phE, phS, iE, Wn: W, Wg, imepG: Wg / VD / 1e5, imepN: W / VD / 1e5, pmep: (Wg - W) / VD / 1e5,
    pm, phm, ca10, ca50, ca90, KI, kn: phK != null, phK, eta: W / (mf * LHV), Tm, TE: Tg[iE], pE: p[iE] };
}
// FMEP — механик үрэлтийн дундаж даралт, бар (N — мян. эрг/мин; сургалтын тохируулга, Barnes-Moss хэлбэр)
const fmepOf = (n) => { const N = n / 1000; return 0.75 + 0.10 * N + 0.03 * N * N; };

/* ---------- 4 цилиндрт хөдөлгүүрийн 3D загвар (бодит хэмжээ, дм) ---------- */
// тахир голын тэнхлэг = x, гарал = тахир голын төв; +z — оролтын тал; −x — урд (цагийн оосор). o.cut — блокийн нүх, o.int — дотоод эд анги
const CXS = [-1.425, -0.475, 0.475, 1.425], DECK = 2.15, HTOP = 3.1, BOLTX = [-1.9, -0.95, 0, 0.95, 1.9];
function engine4(X, o = {}) {
  const g = new T.Group(), P = { g };
  const sh = new T.Shape(); sh.moveTo(-2.25, -1.05); sh.lineTo(2.25, -1.05); sh.lineTo(2.25, 1.05); sh.lineTo(-2.25, 1.05); sh.closePath();
  if (o.cut) CXS.forEach((x) => { const h = new T.Path(); h.absarc(x, 0, 0.43, 0, TAU, true); sh.holes.push(h); });
  const bgeo = new T.ExtrudeGeometry(sh, { depth: 2.6, bevelEnabled: false, curveSegments: o.cut ? 28 : 4 }); bgeo.rotateX(-Math.PI / 2); bgeo.translate(0, -0.45, 0);
  P.block = new T.Mesh(bgeo, [X.mat("#9aa3ae", { m: 0.55, r: 0.35 }), X.mat("#5d6673", { m: 0.45, r: 0.6 })]); g.add(P.block);
  X.tag(P.block, "Цилиндрийн блок (ширэм): 4 цилиндр, цилиндрийн голч 86 мм, хоорондын зай 95 мм");
  P.pan = X.rbox(4.3, 0.95, 1.8, 0.1, "#3b4452", { m: 0.5, r: 0.45 }); P.pan.position.y = -1.4; g.add(P.pan); X.tag(P.pan, "Тосны тогоо");
  P.head = X.rbox(4.5, 0.95, 2.05, 0.08, "#c0c6ce", { m: 0.6, r: 0.35 }); P.head.position.y = DECK; g.add(P.head); X.tag(P.head, "Цилиндрийн толгой (хөнгөн цагаан): 16 хавхлага, 2 нударган гол (DOHC)");
  P.cover = X.rbox(4.2, 0.48, 1.55, 0.16, "#151a22", { m: 0.3, r: 0.4 }); P.cover.position.y = HTOP; g.add(P.cover); X.tag(P.cover, "Хавхлагын таг");
  const fil = X.cyl(0.16, 0.16, 0.1, "#eab308", { r: 0.5 }); fil.position.set(-1.0, 0.48, 0.42); P.cover.add(fil); P.filler = fil;
  P.coils = new T.InstancedMesh(cylG(0.13, 0.4, 14), X.mat("#262c36", { r: 0.5 }), 4);
  CXS.forEach((x, i) => P.coils.setMatrixAt(i, M4(x, 0.62, 0))); P.cover.add(P.coils); X.tag(P.coils, "Оч үүсгэх ороомог (coil-on-plug) ба свеч");
  // урд тал: цагийн оосор, араа, таг
  const XB = -2.40, mkSpr = (r) => { const s = new T.Group(); s.add(new T.Mesh(cylG(r, 0.12, 30, "x"), X.mat("#7b8492", { m: 0.75, r: 0.35 }))); const mk = X.box(0.04, 0.09, 0.05, "#f8fafc"); mk.position.set(-0.07, r - 0.1, 0); s.add(mk); return s; };
  P.crankS = mkSpr(0.3); P.crankS.position.set(XB, 0, 0); g.add(P.crankS);
  P.camS = [mkSpr(0.5), mkSpr(0.5)]; P.camS[0].position.set(XB, 2.78, -0.48); P.camS[1].position.set(XB, 2.78, 0.48); g.add(P.camS[0], P.camS[1]);
  X.tag(P.camS[0], "Нударган голын араа (яндан) — тэмдэг дээд байрлалд таарна"); X.tag(P.camS[1], "Нударган голын араа (оролт)"); X.tag(P.crankS, "Тахир голын араа — тэмдэг блокийн сумтай таарна");
  const belt = [[XB, -0.33, 0], [XB, -0.12, 0.33], [XB, 1.2, 0.62], [XB, 2.45, 0.98], [XB, 3.2, 0.62], [XB, 3.3, 0], [XB, 3.2, -0.62], [XB, 2.45, -0.98], [XB, 1.3, -0.72], [XB, -0.12, -0.33]];
  P.belt = new T.Mesh(tubeG(belt, 0.045, 90, 6, true), X.mat("#0b0f14", { r: 0.8 })); g.add(P.belt); X.tag(P.belt, "Цагийн шүдтэй оосор: тахир гол : нударган гол = 2 : 1");
  const arrow = mergeG([[new T.ConeGeometry(0.06, 0.16, 3), M4(XB - 0.02, 0.42, 0, 0, 0, Math.PI)], [new T.ConeGeometry(0.06, 0.16, 3), M4(XB - 0.02, 3.38, -0.48, 0, 0, Math.PI)], [new T.ConeGeometry(0.06, 0.16, 3), M4(XB - 0.02, 3.38, 0.48, 0, 0, Math.PI)]]);
  g.add(new T.Mesh(arrow, X.mat("#ef4444", { r: 0.5 })));
  P.tcover = X.rbox(0.14, 3.9, 2.1, 0.06, "#1f2530", { r: 0.5 }); P.tcover.position.set(-2.58, -0.45, 0); g.add(P.tcover); X.tag(P.tcover, "Цагийн оосрын таг");
  P.accP = new T.Mesh(cylG(0.52, 0.22, 30, "x"), X.mat("#475569", { m: 0.7, r: 0.4 })); P.accP.position.set(-2.82, 0, 0); g.add(P.accP); X.tag(P.accP, "Тахир голын шкив (дагалдах хэрэгслийн тууз)");
  P.fly = new T.Group(); P.fly.position.set(2.45, 0, 0); g.add(P.fly);
  P.fly.add(new T.Mesh(mergeG([[cylG(1.3, 0.2, 44, "x")], [new T.TorusGeometry(1.32, 0.05, 6, 60), M4(0, 0, 0, 0, Math.PI / 2, 0)]]), X.mat("#8a919c", { m: 0.8, r: 0.3 })));
  const fm = X.box(0.04, 0.12, 0.06, "#facc15"); fm.position.set(0.12, 1.15, 0); P.fly.add(fm); X.tag(P.fly, "Маховик (титэм араатай)");
  // оролтын коллектор (+z) ба яндангийн коллектор (−z)
  const ig = [[cylG(0.38, 4.1, 22, "x"), M4(0, 1.5, 2.05)], [cylG(0.28, 0.5, 20, "x"), M4(2.3, 1.5, 2.05)]];
  CXS.forEach((x) => ig.push([tubeG([[x, 2.68, 1.0], [x, 3.05, 1.55], [x, 2.6, 2.1], [x, 1.75, 2.1]], 0.16, 16, 8)]));
  P.intake = new T.Mesh(mergeG(ig), X.mat("#2d333d", { m: 0.35, r: 0.5 })); g.add(P.intake); X.tag(P.intake, "Оролтын коллектор, дроссель хаалт");
  P.exhM = own(X, "#57534e", { m: 0.65, r: 0.45, e: "#ff3d00", ei: 0 });
  const eg = CXS.map((x) => [tubeG([[x, 2.62, -1.0], [x, 2.45, -1.45], [x * 0.55 + 0.25, 1.35, -1.65], [0.45, 0.6, -1.7]], 0.14, 16, 8)]);
  eg.push([tubeG([[0.45, 0.7, -1.7], [0.5, -0.4, -1.75], [1.4, -1.6, -1.6], [2.6, -1.9, -1.4]], 0.18, 20, 8)]);
  P.exh = new T.Mesh(mergeG(eg), P.exhM); g.add(P.exh); X.tag(P.exh, "Яндангийн коллектор ба доош хоолой");
  const alt = new T.Mesh(cylG(0.4, 0.62, 22, "x"), X.mat("#a3a9b2", { m: 0.6, r: 0.4 })); alt.position.set(-1.6, 0.55, 1.35); g.add(alt); X.tag(alt, "Генератор");
  if (o.int) {
    P.pist = []; P.rods = [];
    const pg = new T.LatheGeometry([[0.4, -0.26], [0.425, -0.26], [0.425, 0.27], [0.42, 0.3], [0, 0.3]].map(([x, y]) => new T.Vector2(x, y)), 30);
    const rg = mergeG([[new T.BoxGeometry(0.1, 1.15, 0.2), M4(0, 0.72, 0)], [cylG(0.27, 0.24, 18, "x")], [cylG(0.12, 0.22, 14, "x"), M4(0, EL * 10, 0)]]);
    const pM = X.mat("#cfd5dd", { m: 0.7, r: 0.3 }), rM = X.mat("#6b7280", { m: 0.8, r: 0.35 });
    CXS.forEach((x, i) => { const pm = new T.Mesh(pg, pM); pm.position.x = x; g.add(pm); P.pist.push(pm); X.tag(pm, `Бүлүүр №${i + 1} (цагиргийн 3 ховилтой)`);
      const rd = new T.Mesh(rg, rM); rd.position.x = x; g.add(rd); P.rods.push(rd); X.tag(rd, `Шатун №${i + 1} ба малгай`); });
    const cl = [];
    BOLTX.forEach((x) => cl.push([cylG(0.29, 0.24, 18, "x"), M4(x, 0, 0)]));
    CXS.forEach((x, i) => { const s = i === 0 || i === 3 ? 1 : -1; cl.push([cylG(0.23, 0.22, 16, "x"), M4(x, s * ER * 10, 0)]);
      [-0.2, 0.2].forEach((dx) => cl.push([new T.BoxGeometry(0.1, 0.95, 0.62), M4(x + dx, s * 0.18, 0)])); });
    cl.push([cylG(0.2, 0.5, 16, "x"), M4(-2.45, 0, 0)], [cylG(0.45, 0.12, 24, "x"), M4(2.3, 0, 0)]);
    P.crank = new T.Mesh(mergeG(cl), X.mat("#a7aeb8", { m: 0.85, r: 0.25 })); g.add(P.crank); X.tag(P.crank, "Тахир гол: 5 гол хүзүү, 4 шатуны хүзүү (1, 4 ба 2, 3 эсрэг фазтай)");
    P.mcaps = new T.InstancedMesh(new T.BoxGeometry(0.22, 0.42, 0.95), X.mat("#4b5563", { m: 0.5, r: 0.45 }), 5); BOLTX.forEach((x, i) => P.mcaps.setMatrixAt(i, M4(x, -0.32, 0))); g.add(P.mcaps); X.tag(P.mcaps, "Гол холхивчийн малгай (5)");
    P.cams = new T.Mesh(mergeG([[cylG(0.12, 4.2, 14, "x"), M4(0, 3.25, -0.45)], [cylG(0.12, 4.2, 14, "x"), M4(0, 3.25, 0.45)]]), X.mat("#9ca3af", { m: 0.85, r: 0.3 })); g.add(P.cams); X.tag(P.cams, "Нударган голууд (оролт, яндан)");
  }
  // crank(φ) — тахир гол, бүлүүр, шатуныг φ (рад, 1-р цилиндрийн ДҮЦ = 0) өнцөгт байрлуулна
  P.setCrank = (phi) => {
    P.crankS.rotation.x = phi; P.accP.rotation.x = phi; P.fly.rotation.x = phi; P.camS[0].rotation.x = P.camS[1].rotation.x = phi / 2;
    if (!o.int) return;
    P.crank.rotation.x = phi;
    for (let i = 0; i < 4; i++) {
      const ps = phi + (i === 1 || i === 2 ? Math.PI : 0), r = ER * 10, l = EL * 10, y = r * Math.cos(ps) + Math.sqrt(l * l - (r * Math.sin(ps)) ** 2);
      if (!P.pist[i].userData.free) P.pist[i].position.set(CXS[i], y, 0);
      if (!P.rods[i].userData.free) { P.rods[i].position.set(CXS[i], r * Math.cos(ps), r * Math.sin(ps)); P.rods[i].rotation.set(Math.atan2(-r * Math.sin(ps), y - r * Math.cos(ps)), 0, 0); }
    }
  };
  return P;
}

const ICE = {};

/* chartCfg нь өмнөх тохиргоотой нийлдэг тул xr, fit, lines-ийг заавал дахин тавина */
const chart = (X, o) => X.chartCfg(Object.assign({ type: "line", xr: undefined, yr: undefined, fit: false, lines: [], logy: false }, o));

/* ======================= stroke — дөрвөн такт, индикатор диаграмм ======================= */
ICE.stroke = (X) => {
  const P = X.p, SC = 24, r = ER * SC, l = EL * SC, BR = EB / 2 * SC, YC = 1.25, CH = 0.03 * SC, PH = 0.055 * SC, crownTDC = YC + r + l + CH;
  const IVO = 12, EVC = 12, LV = 0.0095 * SC * 1.3, XI = -0.48, XE = 0.48, H = 0.5;
  const md = (a) => ((a % 720) + 720) % 720, wrap = (a) => md(a + 360) - 360;
  const liftI = (d) => { const u = md(d + 360 + IVO), D = 180 + IVO + +P.ivc; return u < D ? Math.sin(Math.PI * u / D) ** 2 : 0; };
  const liftE = (d) => { const u = md(d - 180 + +P.evo), D = 180 + +P.evo + EVC; return u < D ? Math.sin(Math.PI * u / D) ** 2 : 0; };
  const strokeOf = (d) => d < -180 ? 0 : d < 0 ? 1 : d < 180 ? 2 : 3;
  const SN = ["Оролт", "Шахалт", "Ажлын жолоо", "Яндан"], SCOL = ["#3b82f6", "#10b981", "#f97316", "#78716c"];
  const idx = (d) => clamp(Math.round((d + 360) / H), 0, 1440);
  let C = null, K = null, hf = 0, sw = null, ptsPV = [], ptsMo = [];
  const key = () => [P.eps, P.dur, P.pin, P.n, P.ron, P.ivc, P.evo].join("|");
  function model() {
    C = siCycle({ eps: +P.eps, ign: +P.ign, dur: +P.dur, pin: +P.pin, ivc: +P.ivc, evo: +P.evo, n: +P.n, ron: +P.ron }); K = null; C.pk = C.p;
    if (C.kn) { // тогшилт: үлдсэн хольц өөрөө асч, цилиндрийн 1-р хөндлөн горимоор (f ≈ 1.84·c/πB) даралт хэлбэлзэнэ
      const ik = idx(C.phK), ub = 1 - C.xb[ik], a = clamp(C.p[ik] * ub * 0.35, 0.3, 25), c = Math.sqrt(1.25 * RAIR * C.Tg[ik]), f = 1.84 * c / (Math.PI * EB);
      K = { ik, a, f, ub }; C.pk = Float64Array.from(C.p);
      for (let i = ik; i <= C.N; i++) { const dd = C.ph[i] - C.phK; if (dd > 60) break; C.pk[i] += a * Math.exp(-dd / 12) * Math.sin(TAU * f * dd / (6 * +P.n)); }
    }
    ptsPV = []; ptsMo = [];
    for (let i = 0; i <= C.N; i += 3) { ptsPV.push([C.Va[i] * 1e6, C.pk[i]]); if (Number.isFinite(C.pmo[i])) ptsMo.push([C.Va[i] * 1e6, C.pmo[i]]); }
    hf = crownTDC + ES * SC / (+P.eps - 1); hd.position.y = hf;
    const hL = hf - yL0; liner.scale.y = hL; walls.forEach((w) => (w.scale.y = hL)); jk.forEach((j) => (j.scale.y = Math.max(0.1, hL - 0.45))); back.scale.y = hL + 1.9;
    pkI = (-360 - IVO + (-180 + +P.ivc)) / 2; pkE = (180 - +P.evo + 360 + EVC) / 2;
  }
  let pkI = 0, pkE = 0;

  /* ---- 3D: зүсэлттэй нэг цилиндр (тахир голын тэнхлэг = z, урд тал +z рүү нээлттэй) ---- */
  X.add(X.rbox(4.8, 0.3, 2.8, 0.06, "#334155", { r: 0.6 }), 0, 0, -0.45);
  const cc = X.add(X.box(4.2, 2.9, 0.3, "#64748b", { m: 0.4, r: 0.55 }), 0, 0.3, -1.5); X.tag(cc, "Картер (арын хана): тахир голын хөндий");
  const cg = new T.Group(); X.add(cg, 0, YC, 0);
  const cwG = new T.CylinderGeometry(r * 1.05, r * 1.05, 0.2, 28, 1, false, Math.PI / 2, Math.PI);
  const crank = new T.Mesh(mergeG([[cylG(0.34, 1.9, 24, "z"), M4(0, 0, -0.55)], [new T.BoxGeometry(0.7, r + 0.35, 0.2), M4(0, r / 2, 0.36)], [new T.BoxGeometry(0.7, r + 0.35, 0.2), M4(0, r / 2, -0.36)],
    [cylG(0.27, 0.92, 22, "z"), M4(0, r, 0)], [cwG.clone(), M4(0, 0, 0.36, -Math.PI / 2)], [cwG, M4(0, 0, -0.36, -Math.PI / 2)]]), X.mat("#a7aeb8", { m: 0.85, r: 0.28 }));
  cg.add(crank); X.tag(crank, "Тахир гол: радиус r = 43 мм (S = 2r = 86 мм), эсрэг жинтэй");
  const rod = X.add(new T.Mesh(mergeG([[new T.BoxGeometry(0.22, l - 0.5, 0.2), M4(0, l / 2, 0)], [cylG(0.45, 0.24, 24, "z")], [cylG(0.24, 0.22, 18, "z"), M4(0, l, 0)]]), X.mat("#6b7280", { m: 0.8, r: 0.35 })));
  X.tag(rod, "Шатун: l = 143.5 мм, λ = r/l = 0.30");
  const pst = new T.Group(); X.add(pst);
  const pM = new T.Mesh(new T.LatheGeometry([[BR * 0.96, CH - PH], [BR * 0.985, CH - PH], [BR * 0.985, CH - 0.03], [BR * 0.97, CH], [0, CH]].map(([x, y]) => new T.Vector2(x, y)), 40), X.mat("#d4d9e0", { m: 0.7, r: 0.3 }));
  pst.add(pM, new T.Mesh(mergeG([0.12, 0.24, 0.38].map((dy) => [new T.TorusGeometry(BR * 0.99, 0.025, 6, 48), M4(0, CH - dy, 0, Math.PI / 2)])), X.mat("#374151", { m: 0.7, r: 0.4 })),
    new T.Mesh(cylG(0.2, BR * 1.7, 16, "z"), X.mat("#e5e7eb", { m: 0.8, r: 0.25 })));
  X.tag(pM, "Бүлүүр: 2 шахалтын ба 1 тос хусагч цагираг, хурууны тэнхлэг");
  const yL0 = crownTDC - 2 * r - PH - 0.1, cutM = X.mat("#cbd5e1", { r: 0.7 });
  const lg0 = new T.CylinderGeometry(BR, BR, 1, 48, 1, true, Math.PI / 2, Math.PI); lg0.translate(0, 0.5, 0);
  const liner = X.add(new T.Mesh(lg0, own(X, "#aeb6c1", { m: 0.75, r: 0.25, side: true })), 0, yL0, 0); X.tag(liner, "Цилиндрийн гильз (зүсэж харуулав): B = 86 мм");
  const wg = new T.BoxGeometry(0.62, 1, 1.15); wg.translate(0, 0.5, -0.575);
  const walls = [-1, 1].map((s) => X.add(new T.Mesh(wg, cutM), s * (BR + 0.31), yL0, 0));
  const jk = [-1, 1].map((s) => { const j = X.add(X.box(0.16, 1, 0.9, "#38bdf8", { r: 0.3 }), s * (BR + 0.33), yL0 + 0.25, -0.445); X.tag(j, "Хөргөлтийн шингэний хүрэм"); return j; });
  const bg0 = new T.BoxGeometry(2 * BR + 1.24, 1, 0.5); bg0.translate(0, 0.5, 0);
  const back = X.add(new T.Mesh(bg0, X.mat("#8b95a3", { m: 0.45, r: 0.5 })), 0, yL0, -1.42);
  // толгой (local y = 0 — толгойн хавтгай)
  const hd = new T.Group(); X.add(hd);
  [-1, 1].forEach((s) => { const b = new T.Mesh(wg, cutM); b.position.set(s * (BR + 0.31), 0, 0); b.scale.y = 1.55; hd.add(b); });
  const roof = X.box(2 * BR, 0.12, 1.05, "#9aa3ae", { m: 0.5, r: 0.45 }); roof.position.set(0, 0, -0.525); hd.add(roof); X.tag(roof, "Шаталтын камерын дээвэр (толгой)");
  const cam2 = X.rbox(2 * BR + 1.24, 0.3, 1.25, 0.05, "#1f2937", { r: 0.5 }); cam2.position.set(0, 2.3, -0.62); hd.add(cam2);
  const portM = own(X, "#94a3b8", { m: 0.3, r: 0.4, op: 0.26, side: true });
  const pathI = [[-2.6, 1.05, -0.3], [-1.5, 0.95, -0.25], [XI - 0.35, 0.55, -0.18], [XI, 0.22, -0.1], [XI * 0.6, -0.35, 0]], pathE = [[XE * 0.6, -0.35, 0], [XE, 0.22, -0.1], [XE + 0.35, 0.5, -0.18], [1.5, 0.75, -0.25], [2.6, 0.8, -0.3]];
  const ptI = new T.Mesh(tubeG(pathI.slice(0, 4).reverse(), 0.24, 30, 10), portM), ptE = new T.Mesh(tubeG(pathE.slice(1), 0.22, 30, 10), portM); hd.add(ptI, ptE);
  X.tag(ptI, "Оролтын суваг: агаар–түлшний хольц"); X.tag(ptE, "Яндангийн суваг");
  const vGeo = (rh) => mergeG([[new T.LatheGeometry([[0.001, 0], [rh, 0], [rh, 0.04], [0.08, 0.2], [0.06, 0.3]].map(([x, y]) => new T.Vector2(x, y)), 28)], [cylG(0.055, 1.25, 10), M4(0, 0.9, 0)], [cylG(0.16, 0.18, 18), M4(0, 1.6, 0)]]);
  const vI = new T.Mesh(vGeo(0.38), X.mat("#d1d5db", { m: 0.8, r: 0.3 })), vE = new T.Mesh(vGeo(0.32), X.mat("#b45309", { m: 0.7, r: 0.4 }));
  const vgI = new T.Group(), vgE = new T.Group(); vgI.position.x = XI; vgE.position.x = XE; vgI.add(vI); vgE.add(vE); hd.add(vgI, vgE);
  X.tag(vI, "Оролтын хавхлага (Ø 33 мм) — IVO 12° ДҮЦ-ээс өмнө"); X.tag(vE, "Яндангийн хавхлага (Ø 28 мм, халуунд тэсвэртэй ган)");
  const hel = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * TAU * 6; hel.push([Math.cos(a) * 0.17, i / 96, Math.sin(a) * 0.17]); }
  const spG = tubeG(hel, 0.024, 160, 5), spM = X.mat("#16a34a", { m: 0.6, r: 0.4 });
  const spI = new T.Mesh(spG, spM), spE = new T.Mesh(spG, spM); spI.position.set(XI, 0.6, 0); spE.position.set(XE, 0.6, 0); hd.add(spI, spE); X.tag(spI, "Хавхлагын пүрш");
  const camShape = (rb) => { const s = new T.Shape(), beta = 62 * D2R; for (let i = 0; i <= 72; i++) { const th = i / 72 * TAU - Math.PI, cb = Math.cos(th), rho = rb + LV * (cb > Math.cos(beta) ? ((cb - Math.cos(beta)) / (1 - Math.cos(beta))) ** 1.2 : 0); i ? s.lineTo(rho * Math.sin(th), -rho * Math.cos(th)) : s.moveTo(rho * Math.sin(th), -rho * Math.cos(th)); } return s; };
  const cgeo = new T.ExtrudeGeometry(camShape(0.18), { depth: 0.26, bevelEnabled: false, curveSegments: 4 }); cgeo.translate(0, 0, -0.13);
  const camM = X.mat("#9ca3af", { m: 0.85, r: 0.3 }), camI = new T.Mesh(cgeo, camM), camE = new T.Mesh(cgeo, camM), YCAM = 1.525 + 0.18 + 0.18 + 0.09;
  camI.position.set(XI, YCAM, 0); camE.position.set(XE, YCAM, 0); hd.add(camI, camE);
  const shaft = new T.Mesh(mergeG([[cylG(0.09, 1.4, 12, "z"), M4(XI, YCAM, -0.6)], [cylG(0.09, 1.4, 12, "z"), M4(XE, YCAM, -0.6)]]), camM); hd.add(shaft);
  X.tag(camI, "Оролтын нударган гол — тахир голоос 2 дахин удаан эргэнэ"); X.tag(camE, "Яндангийн нударган гол");
  const plug = new T.Group(); hd.add(plug);
  const ins = X.cyl(0.12, 0.12, 1.5, "#f8fafc", { r: 0.3 }); ins.position.y = 0.3; plug.add(ins);
  const hex = X.cyl(0.2, 0.2, 0.22, "#94a3b8", { m: 0.8, r: 0.3, seg: 6 }); hex.position.y = 0.2; plug.add(hex);
  const elc = X.box(0.04, 0.12, 0.04, "#475569", { m: 0.8 }); elc.position.y = -0.1; plug.add(elc); X.tag(ins, "Свеч: оч үсрэх мөч — асаалтын өнцөг θ (ДҮЦ-ээс өмнө)");
  const spark = new T.Mesh(new T.SphereGeometry(0.11, 12, 8), basic(X, { c: "#fef9c3", op: 0.95 })); spark.material.blending = T.AdditiveBlending; spark.position.y = -0.1; hd.add(spark);
  // хий (давхарга), дөлийн фронт
  const gg = new T.CylinderGeometry(BR * 0.975, BR * 0.975, 1, 40); gg.translate(0, 0.5, 0);
  const gasM = own(X, "#60a5fa", { op: 0.32, r: 0.4 }), gas = X.add(new T.Mesh(gg, gasM)); gas.renderOrder = 2; X.tag(gas, "Цилиндр доторх хий (өнгө — такт, температур)");
  const cIn = X.col("#60a5fa"), cCm = X.col("#2dd4bf"), cBr = X.col("#fb923c"), cEx = X.col("#a8a29e");
  const fmM = flameMat(0), flame = new T.Mesh(new T.SphereGeometry(1, 36, 22), fmM); flame.renderOrder = 6; hd.add(flame);
  // хольц ба яндангийн бөөмс (нэг Points)
  const NP = isLow() ? 120 : 240, colA = new Float32Array(NP * 3), rj = rng(7), jit = new Float32Array(NP * 3), sv = new Float32Array(NP);
  for (let k = 0; k < NP; k++) { const c = k < NP / 2 ? [0.45, 0.7, 1] : [0.75, 0.7, 0.66]; colA.set(c, k * 3); jit[k * 3] = (rj() - 0.5) * 0.3; jit[k * 3 + 1] = (rj() - 0.5) * 0.3; jit[k * 3 + 2] = (rj() - 0.5) * 0.3; sv[k] = rj(); }
  const pf = puffs(X, NP, { size: 0.13, op: 0.85, colors: colA }); hd.add(pf.pts);
  const samp = (path) => new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p))).getPoints(31).map((v) => [v.x, v.y, v.z]);
  const SI = samp(pathI), SE = samp(pathE);
  // самбарууд
  const ind = board(X, 4.6, 2.9, { px: 900, y: 2.3 }); X.add(ind.g, 5.3, 0, -0.9, -0.28); X.tag(ind.g, "Индикатор диаграмм ба хий хуваарилалтын фазын дугуй");
  const fo = board(X, 3.3, 2.0, { px: 660, y: 2.0, bg: "#0f172a" }); X.add(fo.g, -5.3, 0, -0.7, 0.3); X.tag(fo.g, "4 цилиндрийн ажлын дараалал 1-3-4-2");
  const anI = new T.Object3D(); anI.position.set(-1.6, 1.5, 0.3); hd.add(anI); const anE = new T.Object3D(); anE.position.set(1.7, 1.3, 0.3); hd.add(anE);
  X.label("Оролт", anI); X.label("Яндан", anE); X.label("Тахир гол", [0, YC - 0.6, 0.8]);
  const lblS = X.label("", [0, YC - 1.25, 1.3], { cls: "big" });

  /* ---- төлөв ---- */
  let phi = -300, run = false, hold = false, manual = 0, dirty = true; const PL = { st: 0, li: 0, le: 0 };
  const g10 = gate(10), g8 = gate(8), curPt = [[0, 0]];
  function place(t) {
    const d = phi, ph = d * D2R, i = idx(d), s = Math.sin(ph), c = Math.cos(ph);
    cg.rotation.z = -ph;
    const yp = YC + r * c + Math.sqrt(l * l - (r * s) ** 2); pst.position.y = yp;
    rod.position.set(r * s, YC + r * c, 0); rod.rotation.z = Math.asin(r * s / l);
    const li = liftI(d), le = liftE(d); vI.position.y = -li * LV; vE.position.y = -le * LV; spI.scale.y = 0.7 - li * LV; spE.scale.y = 0.7 - le * LV;
    camI.rotation.z = -(d - pkI) * D2R / 2; camE.rotation.z = -(d - pkE) * D2R / 2;
    const crown = yp + CH, gap = Math.max(0.01, hf - crown); gas.position.y = crown; gas.scale.y = gap;
    const st = strokeOf(d), Tg = C.Tg[i];
    if (d < C.phI) gasM.color.copy(cEx).lerp(cIn, clamp((d + 360) / 50, 0, 1));
    else if (d < C.phS) gasM.color.copy(cIn).lerp(cCm, clamp((C.Tu[i] - C.Tivc) / 450, 0, 1));
    else if (d < C.phE) gasM.color.copy(cCm).lerp(cBr, C.xb[i]).lerp(cEx, clamp((C.Tm - Tg) / Math.max(1, C.Tm - C.TE) * C.xb[i], 0, 0.8));
    else gasM.color.copy(cEx);
    const xb = C.xb[i], burn = d >= C.phS && d < C.phE && xb > 0.002;
    flame.visible = burn && Tg > 1250;
    if (flame.visible) {
      const yb = xb * 3.6 / (1 + xb * 2.6), R = Math.max(0.04, BR * 0.98 * Math.sqrt(yb)), sy = Math.max(0.03, Math.min(R, gap / 2));
      flame.scale.set(R, sy, R); flame.position.y = -sy - 0.02;
      fmM.uniforms.uTin.value = Math.min(3000, C.Tm * 1.04); fmM.uniforms.uTout.value = xb < 0.98 ? 1900 : Math.max(1200, Tg * 0.9);
      fmM.uniforms.uOp.value = xb < 0.98 ? 1 : clamp((Tg - 1250) / 900, 0, 1); fmM.uniforms.uK.value = K && d >= C.phK && d < C.phK + 30 ? 1 : 0;
    }
    fmM.uniforms.uT.value = t || 0;
    spark.visible = d >= C.phS - 3 && d < C.phS + 5;
    PL.st = st; PL.li = li; PL.le = le; return PL;
  }
  function particles(dt, li, le) {
    const sp = (+P.spd / 20) * dt;
    for (let k = 0; k < NP; k++) {
      const inI = k < NP / 2, lf = inI ? li : le, S = inI ? SI : SE, o = k * 3;
      if (lf < 0.04) { pf.P[o + 1] = -999; continue; }
      sv[k] += sp * (0.4 + 1.6 * lf) * (0.8 + 0.4 * ((k * 0.618) % 1)); if (sv[k] >= 1) sv[k] -= 1;
      const u = sv[k] * 30.999, j = u | 0, f = u - j, a = S[j], b = S[j + 1], spread = inI ? 1 - sv[k] * 0.5 : 0.5 + sv[k] * 0.5;
      pf.P[o] = lerp(a[0], b[0], f) + jit[o] * spread; pf.P[o + 1] = lerp(a[1], b[1], f) + jit[o + 1] * spread; pf.P[o + 2] = lerp(a[2], b[2], f) + jit[o + 2] * spread;
    }
    pf.upd();
  }
  function drawInd() {
    ind.scr.set((c, W, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
      txt(c, "Индикатор диаграмм p–V", 16, 24, { f: F(24, 800) }); txt(c, `ε = ${P.eps} · θ = ${P.ign}° · ${P.n} эрг/мин`, 560, 24, { f: F(18, 700), c: "#475569", a: "right" });
      const i = idx(phi); curPt[0][0] = C.Va[i] * 1e6; curPt[0][1] = C.pk[i];
      gplot(c, 4, 42, 566, H - 46, [{ pts: ptsMo, c: "#94a3b8", w: 2 }, { pts: ptsPV, c: K ? "#dc2626" : "#2563eb", w: 3 }, { pts: curPt, c: "#f97316", dots: 9, line: false }],
        { xr: [0, 560], yr: [0, Math.max(20, Math.ceil(C.pm * 1.1 / 10) * 10 + (K ? 10 : 0))], xl: "V, см³", yl: "p, бар", fs: 17 });
      // хий хуваарилалтын фазын дугуй (0° — ДҮЦ, цагийн зүүний дагуу)
      const cx = W - 165, cy = 205, R1 = 120, R2 = 98, A = (deg) => (deg - 90) * D2R;
      c.lineCap = "round"; c.lineWidth = 15;
      c.strokeStyle = "#3b82f6"; c.beginPath(); c.arc(cx, cy, R1, A(-IVO), A(180 + +P.ivc)); c.stroke();
      c.strokeStyle = "#ef4444"; c.beginPath(); c.arc(cx, cy, R2, A(180 - +P.evo), A(360 + EVC)); c.stroke();
      c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, cy - R1 - 18); c.lineTo(cx, cy + R1 + 18); c.stroke();
      txt(c, "ДҮЦ", cx, cy - R1 - 26, { f: F(16, 800), a: "center" }); txt(c, "ДДЦ", cx, cy + R1 + 28, { f: F(16, 800), a: "center" });
      const ta = (deg, R, s, col) => txt(c, s, cx + Math.cos(A(deg)) * R, cy + Math.sin(A(deg)) * R, { f: F(16, 800), c: col, a: "center", halo: "#ffffff" });
      ta(-IVO - 14, R1 + 30, `IVO ${IVO}°`, "#1d4ed8"); ta(180 + +P.ivc + 10, R1 + 28, `IVC ${P.ivc}°`, "#1d4ed8"); ta(180 - +P.evo - 10, R2 - 34, `EVO ${P.evo}°`, "#b91c1c"); ta(EVC + 16, R2 - 30, `EVC ${EVC}°`, "#b91c1c");
      const as = A(-+P.ign); c.fillStyle = "#eab308"; c.beginPath(); c.arc(cx + Math.cos(as) * (R1 + 14), cy + Math.sin(as) * (R1 + 14), 8, 0, TAU); c.fill();
      const an = A(md(phi + 720) % 360); c.strokeStyle = "#0f172a"; c.lineWidth = 4; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(an) * (R1 - 6), cy + Math.sin(an) * (R1 - 6)); c.stroke();
      c.fillStyle = "#0f172a"; c.beginPath(); c.arc(cx, cy, 7, 0, TAU); c.fill();
      const y0 = 372; txt(c, SN[strokeOf(phi)], cx, y0, { f: F(22, 800), c: SCOL[strokeOf(phi)], a: "center" });
      txt(c, `IMEP = ${nf(C.imepN, 2)} бар`, W - 315, y0 + 40, { f: F(19, 800) }); txt(c, `p_max = ${nf(C.pm, 1)} бар @ ${nf(C.phm, 1)}°`, W - 315, y0 + 68, { f: F(18, 700) });
      txt(c, `CA50 = ${nf(C.ca50, 1)}° · η_i = ${nf(C.eta * 100, 1)} %`, W - 315, y0 + 96, { f: F(18, 700) });
      txt(c, `KI = ${nf(C.KI, 2)} ${C.kn ? "ТОГШИЛТ" : "тогшилтгүй"}`, W - 315, y0 + 124, { f: F(19, 800), c: C.kn ? "#dc2626" : "#15803d" });
    });
  }
  function drawFO() {
    fo.scr.set((c, W, H) => {
      c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, H);
      txt(c, "Ажлын дараалал 1-3-4-2", 18, 26, { f: F(22, 800), c: "#e2e8f0" }); txt(c, `φ₁ = ${nf(wrap(phi), 0)}°`, W - 18, 26, { f: F(19, 700), c: "#93c5fd", a: "right" });
      const OFF = [0, 540, 180, 360], bw = 110, bh = 210, y0 = 62;
      for (let k = 0; k < 4; k++) {
        const d = wrap(phi - OFF[k]), st = strokeOf(d), x0 = 40 + k * 152, xp = xPist(d * D2R) / ES, yc = y0 + 22 + xp * (bh - 90);
        c.fillStyle = "#1e293b"; c.fillRect(x0, y0, bw, bh); c.fillStyle = SCOL[st]; c.globalAlpha = 0.75; c.fillRect(x0 + 6, y0 + 6, bw - 12, yc - y0 - 6); c.globalAlpha = 1;
        c.fillStyle = "#cbd5e1"; c.fillRect(x0 + 6, yc, bw - 12, 46); c.fillStyle = "#64748b"; c.fillRect(x0 + bw / 2 - 5, yc + 46, 10, y0 + bh - yc - 46);
        if (st === 2 && d < 40) { c.fillStyle = "#fde047"; c.beginPath(); c.arc(x0 + bw / 2, y0 + 18, 9, 0, TAU); c.fill(); }
        txt(c, String(k + 1), x0 + bw / 2, y0 + bh + 22, { f: F(24, 800), c: "#f8fafc", a: "center" }); txt(c, SN[st], x0 + bw / 2, y0 + bh + 52, { f: F(17, 700), c: SCOL[st], a: "center" });
      }
      txt(c, "1 ба 4, 2 ба 3-ын тахир нэг чиглэлд — 180°-аар ээлжилж асна", W / 2, H - 22, { f: F(16, 600), c: "#94a3b8", a: "center" });
    });
  }
  function sweep() {
    const o = { eps: +P.eps, dur: +P.dur, pin: +P.pin, ivc: +P.ivc, evo: +P.evo, n: +P.n, ron: +P.ron }, ig = [], im = [], ki = [];
    for (let a = 0; a <= 45; a += 1.5) { const c = siCycle(Object.assign({ ign: a }, o)); ig.push(a); im.push(c.imepN); ki.push(c.KI); }
    let mbt = 0, klsa = -1, best = 0, imB = -1; im.forEach((v, j) => { if (v > im[mbt]) mbt = j; if (ki[j] < 1) { klsa = ig[j]; if (v > imB) { imB = v; best = ig[j]; } } });
    return { key: key(), ig, im, ki, mbt: ig[mbt], imMax: im[mbt], klsa, best, imB };
  }
  function setChart() {
    const cv = P.cv;
    if (cv === "lpv") {
      chart(X, { x: "lg V (V — см³)", y: "lg p (p — бар)", fit: true, series: [{ n: "Шахалт: IVC+20° → асаалт", c: "#16a34a" }, { n: "Бүтэн цикл", c: "#2563eb" }, { n: "Одоогийн цэг", c: "#f97316" }] });
      const a = [], b = []; for (let i = 0; i <= C.N; i += 3) { const d = C.ph[i], pt = [Math.log10(C.Va[i] * 1e6), Math.log10(C.pk[i])]; b.push(pt); if (d >= C.phI + 20 && d <= C.phS - 4) a.push(pt); }
      X.plotSet(0, a); X.plotSet(1, b); X.step(3);
    } else if (cv === "pphi") {
      chart(X, { x: "φ, ° (0 = шаталтын ДҮЦ)", y: "p, бар", xr: [-180, 180], series: [{ n: "p(φ)", c: "#2563eb" }, { n: "Шаталтгүй", c: "#94a3b8" }, { n: "Одоогийн цэг", c: "#f97316" }], lines: [{ x: -+P.ign, n: "оч", c: "#ca8a04" }] });
      const a = [], b = []; for (let i = 360; i <= 1080; i += 2) { a.push([C.ph[i], C.pk[i]]); if (Number.isFinite(C.pmo[i])) b.push([C.ph[i], C.pmo[i]]); }
      X.plotSet(0, a); X.plotSet(1, b);
    } else if (cv === "xb") {
      chart(X, { x: "φ, °", y: "x_b; dQ/dφ (норм.)", xr: [-60, 120], series: [{ n: "Шатсан хувь x_b", c: "#f97316" }, { n: "dQ/dφ / max", c: "#7c3aed" }], lines: [{ x: C.ca50, n: "CA50", c: "#16a34a" }] });
      const a = [], b = []; let mx = 1e-9; for (let i = 600; i <= 960; i++) mx = Math.max(mx, dwiebe(C.ph[i], C.phS, +P.dur));
      for (let i = 600; i <= 960; i += 2) { a.push([C.ph[i], C.xb[i]]); b.push([C.ph[i], dwiebe(C.ph[i], C.phS, +P.dur) / mx]); }
      X.plotSet(0, a); X.plotSet(1, b);
    } else if (cv === "mbt") {
      if (!sw || sw.key !== key()) sw = sweep();
      const lines = [{ x: sw.mbt, n: `MBT ${sw.mbt}°`, c: "#2563eb" }]; if (sw.klsa >= 0) lines.push({ x: sw.klsa, n: `тогшилтын хязгаар ${sw.klsa}°`, c: "#dc2626" });
      chart(X, { x: "Асаалтын өнцөг θ, ° ДҮЦ-ээс өмнө", y: "IMEP_n, бар", type: "both", series: [{ n: "Тогшилтгүй", c: "#16a34a" }, { n: "Тогшилттой (KI ≥ 1)", c: "#dc2626" }, { n: "Одоогийн θ", c: "#f97316" }], lines });
      X.plotSet(0, sw.ig.map((a, j) => [a, sw.ki[j] < 1 ? sw.im[j] : NaN]).filter((p) => Number.isFinite(p[1]))); X.plotSet(1, sw.ig.map((a, j) => [a, sw.im[j]]).filter((p, j) => sw.ki[j] >= 1)); X.plotSet(2, [[+P.ign, C.imepN]]);
      return;
    } else {
      chart(X, { x: "V, см³", y: "p, бар", xr: [0, 560], series: [{ n: "Шаталттай цикл", c: "#2563eb" }, { n: "Шаталтгүй (мотор)", c: "#94a3b8" }, { n: "Одоогийн цэг", c: "#f97316" }] });
      X.plotSet(0, ptsPV); X.plotSet(1, ptsMo);
    }
    chartCur();
  }
  function chartCur() {
    if (P.cv === "mbt") return; const i = idx(phi);
    if (P.cv === "pphi") X.plotSet(2, Math.abs(phi) <= 180 ? [[phi, C.pk[i]]] : []);
    else if (P.cv === "lpv") X.plotSet(2, [[Math.log10(C.Va[i] * 1e6), Math.log10(C.pk[i])]]);
    else if (P.cv !== "xb") X.plotSet(2, [[C.Va[i] * 1e6, C.pk[i]]]);
  }
  function check() {
    if (!sw || sw.key !== key()) sw = sweep();
    const d = Math.abs(+P.ign - sw.best), sc = C.kn ? 0 : Math.round(clamp(100 * C.imepN / sw.imB - 4 * Math.max(0, d - 2), 0, 100));
    X.result(`<b>Даалгавар: тогшилтгүй хамгийн их IMEP.</b> Таны θ = ${P.ign}° → IMEP<sub>n</sub> = ${nf(C.imepN, 2)} бар, KI = ${nf(C.KI, 2)}${C.kn ? " — <b>тогшилт үүссэн</b> (бүлүүр, цагираг гэмтэх аюултай), оноо 0" : ""}. ` +
      `Энэ нөхцөлд MBT = ${sw.mbt}° (${nf(sw.imMax, 2)} бар), тогшилтын хязгаар ${sw.klsa >= 0 ? sw.klsa + "°" : "θ = 0°-д ч тогшино — p<sub>in</sub>, ε-ийг бууруулах эсвэл RON-ийг өсгө"}; хамгийн сайн зөвшөөрөгдөх θ = ${sw.best}° (${nf(sw.imB, 2)} бар). ` +
      `<b>Оноо: ${sc}/100.</b> ${sw.klsa >= 0 && sw.klsa < sw.mbt ? "Энэ горим тогшилтоор хязгаарлагдана (KLSA < MBT) — бодит ECU асаалтыг тогшилтын мэдрэгчээр хоцроодог." : "MBT-д тогшилтгүй хүрнэ."}`);
    X.step(6);
  }
  const I = {
    title: "Дотоод шаталтын хөдөлгүүрийн дөрвөн такт: кинематик, хий хуваарилалт, индикатор диаграмм",
    goal: "Зүсэлттэй нэг цилиндрээр тахир гол–шатун–бүлүүрийн <b>кинематик</b>, оролт/яндангийн <b>хавхлагын фаз</b>-ыг дагаж; Вибегийн шаталт, Вошнигийн дулаан алдагдалтай загвараар <b>p–V ба p–φ индикатор диаграмм</b> байгуулж IMEP, PMEP, η<sub>i</sub>-г тооцох; асаалтын өнцөг, шахалтын зэрэг, октаны тоо, ачааллаар <b>MBT</b> ба <b>тогшилт</b>-ын хязгаарыг тодорхойлох.",
    kit: ["Зүсэлттэй нэг цилиндрт DOHC хөдөлгүүрийн загвар (B × S = 86 × 86 мм, l = 143.5 мм)", "Цилиндрийн даралтын пьезо мэдрэгч, тахир голын өнцгийн энкодер (0.5°)", "Индикатор диаграммын самбар, хий хуваарилалтын дугуй", "4 цилиндрийн ажлын дарааллын схем", "Шалгах түлш: RON 91, 95, 98"],
    theory: "<p><b>Кинематик:</b> x(φ) = r(1 − cos φ) + l(1 − √(1 − λ²sin²φ)), λ = r/l = 0.30; V(φ) = V<sub>c</sub> + A·x, V<sub>c</sub> = V<sub>h</sub>/(ε − 1), V<sub>h</sub> = πB²S/4 = 499.6 см³. Бүлүүрийн хурд v ≈ rω(sin φ + ½λ sin 2φ) — хамгийн их нь ≈ 75° орчим.</p>" +
      "<p><b>Хий хуваарилалт:</b> IVO 12° ДҮЦ-ээс өмнө, IVC = 20–70° ДДЦ-ээс хойш, EVO = 20–70° ДДЦ-ээс өмнө, EVC 12° ДҮЦ-ээс хойш; давхцал = IVO + EVC. Хожуу IVC эффектив шахалтыг бууруулна (Аткинсон/Миллер), эрт EVO тэлэлтийн ажлыг алдана. Нударган гол тахир голоос 2 дахин удаан эргэнэ.</p>" +
      "<p><b>Шаталт (Вибе):</b> x<sub>b</sub> = 1 − exp[−a((φ − φ<sub>s</sub>)/Δφ)<sup>m+1</sup>], a = 5, m = 2. <b>1-р хууль:</b> dp = [(γ − 1)(dQ − dQ<sub>w</sub>) − γp·dV]/V (RK2, 0.5° алхам), γ = 1.34 → 1.24. <b>Вошни:</b> h = 3.26·B<sup>−0.2</sup>p<sup>0.8</sup>T<sup>−0.55</sup>w<sup>0.8</sup>, w = 2.28·S̄<sub>p</sub> + 3.24·10⁻³·(V<sub>h</sub>T<sub>r</sub>/p<sub>r</sub>V<sub>r</sub>)(p − p<sub>мот</sub>).</p>" +
      "<p><b>Индикатор үзүүлэлт:</b> IMEP<sub>n</sub> = ∮p·dV/V<sub>h</sub>; PMEP — хийн солилцооны (насосны) гогцоо; η<sub>i</sub> = W<sub>i</sub>/(m<sub>f</sub>H<sub>u</sub>), H<sub>u</sub> = 43.5 МДж/кг. log p – log V дээр шахалтын шулууны налалт = −n (политропын илтгэгч).</p>" +
      "<p><b>Тогшилт:</b> үлдсэн хольцын өөрөө асах хоцрогдол — Дуо–Эйзат τ = 17.68·(ON/100)<sup>3.402</sup>·p<sup>−1.7</sup>·exp(3800/T<sub>u</sub>) мс (p — атм), энд k<sub>τ</sub> = 1.4 сургалтын тохируулга; Ливенгуд–Ву: KI = ∫dt/τ ≥ 1 болох мөчид шатаагүй хольц үлдсэн бол тогшино. Даралтын хэлбэлзэл f ≈ 1.84·c/(πB) ≈ 6–7 кГц (Дрейпер).</p>" +
      "<p><b>MBT</b> (хамгийн их моментын асаалт): p<sub>max</sub> ≈ 14–17° ДҮЦ-ээс хойш, CA50 ≈ 8–10°. Тогшилт хязгаарлавал асаалтыг хоцроож, ε-ийг бууруулах эсвэл өндөр октантай түлш хэрэглэнэ.</p>",
    safety: "Ажиллаж буй хөдөлгүүрийн эргэх эд анги (шкив, тууз)-д гар, хувцас ойртуулахгүй; яндан 600 °C-аас халуун; битүү байранд CO хордлогоос сэргийлж яндан соруулна; чимээ 85 дБ(A)-аас их бол чихэвч зүүнэ. Удаан тогшилт бүлүүрийн ёроол хайлах, цагираг хугарахад хүргэнэ — стендийн туршилтад тогшилтын мэдрэгчийг заавал ажиглана.",
    steps: ["Тахир голыг гараар 2 бүтэн эргүүлж (720°) дөрвөн такт, хавхлагын хөдөлгөөнийг дагах", "Хавхлагын фазын дугуйгаар IVO, IVC, EVO, EVC, давхцлыг унших; IVC/EVO-г өөрчлөх", "Ажиллуулж p–V диаграмм бүртгэх (IMEP, PMEP, η_i)", "log p – log V графикаас шахалтын политропын илтгэгчийг олох", "Асаалтын өнцгийн шүүрдэлтээр MBT ба тогшилтын хязгаар (KLSA)-ыг тодорхойлох", "ε, октаны тоо, ачааллыг өөрчилж η_i ба тогшилтыг харьцуулах", "Даалгавар: тогшилтгүй хамгийн их IMEP өгөх асаалтыг олох"],
    params: [
      { k: "eps", n: "Шахалтын зэрэг ε", min: 8, max: 14, step: 0.5, v: 10.5 },
      { k: "ign", n: "Асаалтын өнцөг θ (ДҮЦ-ээс өмнө)", u: "°", min: 0, max: 45, step: 1, v: 10 },
      { k: "dur", n: "Шаталтын үргэлжлэл Δφ (0–100 %)", u: "°", min: 30, max: 80, step: 5, v: 50 },
      { k: "pin", n: "Оролтын коллекторын даралт (ачаалал)", u: "бар", min: 0.3, max: 1, step: 0.05, v: 1 },
      { k: "n", n: "Эргэлтийн давтамж n", u: "эрг/мин", min: 1000, max: 6000, step: 250, v: 2000 },
      { k: "ron", n: "Түлшний октаны тоо", opts: [[91, "RON 91"], [95, "RON 95"], [98, "RON 98"]], v: 95 },
      { k: "ivc", n: "Оролтын хавхлага хаагдах IVC (ДДЦ-ээс хойш)", u: "°", min: 20, max: 70, step: 5, v: 45 },
      { k: "evo", n: "Яндангийн хавхлага нээгдэх EVO (ДДЦ-ээс өмнө)", u: "°", min: 20, max: 70, step: 5, v: 45 },
      { k: "spd", n: "Анимацийн хурд (удаашруулсан)", u: "эрг/мин", min: 5, max: 60, step: 5, v: 20 },
      { k: "cv", n: "График", opts: [["pv", "p–V индикатор диаграмм"], ["lpv", "log p – log V (политроп)"], ["pphi", "p–φ (тахир голын өнцөг)"], ["xb", "Шатсан хувь x_b ба dQ/dφ"], ["mbt", "IMEP – асаалтын өнцөг (MBT)"]], v: "pv" },
    ],
    actions: [{ k: "run", n: "Ажиллуулах", pri: true, icon: "play" }, { k: "turn", n: "Гараар эргүүлэх (дарж байх)", hold: true, icon: "reset" }, { k: "step", n: "+30° эргүүлэх", icon: "plus" }, { k: "rec", n: "Диаграмм бүртгэх", icon: "rec" }, { k: "sweep", n: "Асаалтын шүүрдэлт (MBT)", icon: "zap" }, { k: "check", n: "Даалгавар шалгах", icon: "check" }],
    chart: { x: "V, см³", y: "p, бар", type: "line", series: [{ n: "Шаталттай цикл", c: "#2563eb" }, { n: "Шаталтгүй (мотор)", c: "#94a3b8" }, { n: "Одоогийн цэг", c: "#f97316" }] },
    cols: ["ε", "θ, °", "Δφ, °", "p_in, бар", "n, эрг/мин", "RON", "p_max, бар", "φ(p_max), °", "CA50, °", "IMEP_n, бар", "PMEP, бар", "η_i, %", "KI", "Тогшилт"],
    view: { pos: [0.4, 5.6, 16.5], target: [0.2, 4.1, 0] },
    reset() { phi = -300; run = false; hold = false; manual = 0; sw = null; model(); X.act("run", { n: "Ажиллуулах", icon: "play", on: false }); X.result(null); setChart(); place(0); drawInd(); drawFO(); },
    onParam(k) {
      if (k === "cv") { setChart(); return; } if (k === "spd") return;
      model(); if (k === "ivc" || k === "evo") X.step(1); if (k === "eps" || k === "ron" || k === "pin") X.step(5);
      if (k === "ign" && C.kn) X.note(`θ = ${P.ign}°: тогшилт (KI = ${nf(C.KI, 2)})`, true);
      setChart(); place(0); dirty = true; drawInd(); drawFO();
    },
    onAction(k, down) {
      if (k === "run") { run = !run; X.act("run", { n: run ? "Зогсоох" : "Ажиллуулах", icon: run ? "pause" : "play", on: run }); if (run) X.step(2); }
      else if (k === "turn") hold = !!down;
      else if (k === "step") { phi += 30; if (phi >= 360) phi -= 720; manual += 30; if (manual >= 720) X.step(0); dirty = true; }
      else if (k === "rec") { X.row([+P.eps, +P.ign, +P.dur, +P.pin, +P.n, +P.ron, +C.pm.toFixed(1), C.phm, C.ca50, +C.imepN.toFixed(2), +C.pmep.toFixed(2), +(C.eta * 100).toFixed(1), +C.KI.toFixed(2), C.kn ? "тийм" : "үгүй"]); X.step(2); }
      else if (k === "sweep") { X.setParam("cv", "mbt"); sw = sweep(); setChart(); X.step(4); X.note(`MBT ≈ ${sw.mbt}°, тогшилтын хязгаар ${sw.klsa >= 0 ? sw.klsa + "°" : "—"}`); }
      else if (k === "check") check();
    },
    tick(dt, t) {
      dt = Math.min(dt, 0.05);
      const w = run ? +P.spd * 6 : hold ? 90 : 0;
      if (w) { phi += w * dt; if (phi >= 360) phi -= 720; if (hold) { manual += w * dt; if (manual >= 720) X.step(0); } dirty = true; }
      const s = place(t); particles(w ? dt : 0, s.li, s.le);
      if (g10(dt) && dirty) { drawInd(); drawFO(); dirty = false; }
      if (w && g8(dt)) chartCur();
      setL(lblS, `φ = ${nf(wrap(phi), 0)}° · ${SN[s.st]}`);
    },
    read() {
      const i = idx(phi), st = strokeOf(phi);
      return [["Тахир голын өнцөг φ", nf(wrap(phi), 1), "°"], ["Такт", SN[st]], ["Хавхлагын өргөлт (оролт / яндан)", `${nf(liftI(phi) * 9.5, 1)} / ${nf(liftE(phi) * 9.5, 1)}`, "мм"],
        ["Эзэлхүүн V", nf(C.Va[i] * 1e6, 0), "см³"], ["Даралт p", nf(C.pk[i], 2), "бар"], ["Дундаж T", nf(C.Tg[i], 0), "K"], ["Шатсан хувь x_b", nf(C.xb[i] * 100, 0), "%"],
        ["IMEP_n / PMEP", `${nf(C.imepN, 2)} / ${nf(C.pmep, 2)}`, "бар"], ["p_max @ φ", `${nf(C.pm, 1)} @ ${nf(C.phm, 1)}°`, "бар"], ["CA10 / CA50 / CA90", `${nf(C.ca10, 0)} / ${nf(C.ca50, 0)} / ${nf(C.ca90, 0)}`, "°"],
        ["η_i", nf(C.eta * 100, 1), "%"], ["Хананд алдсан дулаан", nf(C.Qw / (C.mf * LHV) * 100, 1), "%"], ["Үлдэгдэл хий x_r", nf(C.xr * 100, 1), "%"], ["Тогшилтын интеграл KI", `${nf(C.KI, 2)}${C.kn ? " — тогшилт" : ""}`]];
    },
    busy: () => run || hold,
    snap: () => ({ phi: +phi.toFixed(2), run }),
    load(s) { if (!s) return; phi = clamp(+s.phi || 0, -360, 360); run = !!s.run; X.act("run", { n: run ? "Зогсоох" : "Ажиллуулах", icon: run ? "pause" : "play", on: run }); dirty = true; place(0); drawInd(); drawFO(); },
    dispose() { cwG.dispose(); },
  };
  shadow(cg); return I;
};

/* ======================= strip — задлах, хэмжих, угсрах ======================= */
ICE.strip = (X) => {
  const P = X.p, EX = -0.8, EY = 3.7, KD = 0.011, FY = 68, KJ = 118;   // M11×1.5 TTY боолт: F_y ≈ 68 кН, холбоосын цуваа хатуулаг ≈ 118 кН/мм (сургалтын)
  const LIM = { wear: 0.05, oval: 0.03, taper: 0.05, ring: 1.0, main: 0.06, vI: [0.20, 0.30], vE: [0.27, 0.37], d0: 0.5 };
  const ORDER = [2, 7, 6, 3, 1, 8, 5, 4, 0, 9], BN = ["A1", "A2", "A3", "A4", "A5", "B1", "B2", "B3", "B4", "B5"];
  const PK = ["cover", "tcover", "belt", "manif", "bolts", "head", "pan", "pist", "crank"];
  const PN = { cover: "Хавхлагын таг", tcover: "Шкив ба цагийн оосрын таг", belt: "Цагийн шүдтэй оосор", manif: "Оролт, яндангийн коллектор", bolts: "Толгойн боолт (10)", head: "Цилиндрийн толгой (нударган голтой)", pan: "Тосны тогоо", pist: "Шатуны малгай, бүлүүр–шатун (4)", crank: "Гол малгай, тахир гол" };
  const STG = { t1: "1-р шат: 30 Н·м", t2: "2-р шат: 60 Н·м", a1: "3-р шат: +90°", a2: "4-р шат: +90°", tq: "Зөвхөн моментоор 110 Н·м" };
  let seed = newSeed(), W = null;
  // seed-тэй элэгдлийн төлөв (хэмжээ мм)
  function gen() {
    const R = rng(seed), bad = (p) => R() < p;
    const bore = [0, 1, 2, 3].map(() => { const w = 0.006 + R() * 0.026 + (bad(0.3) ? 0.03 + R() * 0.045 : 0), d0 = 86 + (R() - 0.5) * 0.008; return [[d0 + w, d0 + w * 0.48], [d0 + w * 0.52, d0 + w * 0.3], [d0 + w * 0.1, d0 + w * 0.06]]; });
    const ring = bore.map((b) => +(0.25 + R() * 0.13 + Math.PI * (b[2][0] - 86) + (bad(0.25) ? 0.55 + R() * 0.35 : 0)).toFixed(2));
    const main = [0, 1, 2, 3, 4].map(() => +(0.022 + R() * 0.02 + (bad(0.18) ? 0.04 + R() * 0.035 : 0)).toFixed(3));
    const valve = [0, 1, 2, 3, 4, 5, 6, 7].map((j) => { const ex = j >= 4, c = ex ? 0.32 : 0.25; return +(c + (R() - 0.5) * 0.08 + (bad(0.14) ? (R() < 0.6 ? -0.16 : 0.13) : 0)).toFixed(2); });
    const K = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(() => 0.14 + R() * 0.06), ca0 = 30 * Math.floor(R() * 24);
    return { bore, ring, main, valve, K, ca0, nz: R };
  }
  /* ---- 3D: стенд, хөдөлгүүр, багаж ---- */
  const E = engine4(X, { cut: true, int: true }); X.add(E.g, EX, EY, 0); E.fly.visible = false;
  const st = new T.Group(); X.add(st, EX + 3.3, 0, 0);
  st.add(new T.Mesh(mergeG([[new T.BoxGeometry(0.2, 0.16, 3.0), M4(0, 0.2, 0)], [new T.BoxGeometry(2.2, 0.16, 0.2), M4(-0.9, 0.2, 0)], [new T.BoxGeometry(0.24, EY + 0.2, 0.24), M4(0, (EY + 0.2) / 2, 0)], [new T.BoxGeometry(0.9, 0.2, 0.2), M4(-0.45, EY, 0)],
    [new T.BoxGeometry(0.08, 1.8, 1.8), M4(-0.95, EY, 0)]]), X.mat("#c2410c", { m: 0.45, r: 0.5 })));
  st.add(new T.Mesh(mergeG([[0, -1.4], [0, 1.4], [-1.9, 0]].map(([x, z]) => [cylG(0.12, 0.1, 14, "x"), M4(x, 0.12, z)])), X.mat("#111827", { r: 0.6 })));
  X.tag(st, "Хөдөлгүүрийн эргэдэг стенд (маховикийн талаас бэхэлсэн)");
  const boltG = mergeG([[cylG(0.075, 0.12, 6)], [cylG(0.045, 0.95, 8), M4(0, -0.5, 0)]]), boltM = X.mat("#2b2f36", { m: 0.75, r: 0.35 });
  const bolts = BOLTX.concat(BOLTX).map((x, j) => { const b = new T.Mesh(boltG, boltM); b.position.set(x, HTOP + 0.06, j < 5 ? -0.62 : 0.62); E.g.add(b); X.tag(b, `Толгойн боолт ${BN[j]} — дарж сонгоно`, () => { X.setParam("bolt", j); X.note(`Боолт ${BN[j]} сонгогдлоо`); }); return b; });
  const selR = new T.Mesh(new T.TorusGeometry(0.13, 0.025, 6, 24), basic(X, { c: "#22c55e" })); selR.rotation.x = Math.PI / 2; E.g.add(selR);
  const PM = { cover: [E.cover], tcover: [E.tcover, E.accP], belt: [E.belt], manif: [E.intake, E.exh], bolts, head: [E.head, E.cams, E.camS[0], E.camS[1]], pan: [E.pan], pist: [...E.pist, ...E.rods], crank: [E.crank, E.mcaps, E.crankS] };
  const OFF = { cover: [0, 2.6, 0], tcover: [-1.7, 0, 0], belt: [-1.05, 0.25, 0], bolts: [0, 3.5, 0], head: [0, 1.8, 0], pan: [0, -1.5, 0], crank: [0, -1.25, 2.3] };
  for (const k of PK) PM[k].forEach((m, j) => { m.userData.h = m.position.clone(); if (k !== "bolts") X.tag(m, `${PN[k]} — дарж сонгоно`, () => { X.setParam("part", k); X.note(`Сонгосон: ${PN[k]}`); }); });
  const outPos = (k, m, j) => {
    if (k === "manif") return m.userData.h.clone().add(_p.set(0, j ? 0.2 : 0.4, j ? -1.9 : 2.4));
    if (k === "pist") { const i = j % 4; return new T.Vector3(CXS[i], j < 4 ? 4.7 : 4.7 - EL * 10, 1.7); }
    return m.userData.h.clone().add(_p.set(...OFF[k]));
  };
  // багажны тэрэг, багаж
  const cart = new T.Group(); X.add(cart, 5.7, 0, 1.7, -0.25);
  cart.add(X.rbox(2.9, 1.0, 1.5, 0.06, "#b91c1c", { m: 0.3, r: 0.5 })); const top = X.box(3.0, 0.05, 1.6, "#1f2937", { r: 0.7 }); top.position.y = 1.0; cart.add(top);
  X.tag(cart, "Багажны тэрэг: нутромер, щуп, Plastigage, момент түлхүүр");
  const tools = {};
  tools.bore = new T.Group(); tools.bore.add(new T.Mesh(mergeG([[cylG(0.03, 1.7, 10), M4(0, 0.85, 0)], [cylG(0.2, 0.08, 24, "z"), M4(0, 1.8, 0.0)], [new T.BoxGeometry(0.5, 0.05, 0.05), M4(0, 0.03, 0)]]), X.mat("#cbd5e1", { m: 0.7, r: 0.3 })));
  const bdial = X.screen(0.3, 0.18, { px: 220, bg: "#f8fafc", fg: "#0f172a", init: "0.000" }); bdial.mesh.position.set(0, 1.8, 0.05); tools.bore.add(bdial.mesh);
  tools.feel = new T.Group(); tools.feel.add(new T.Mesh(mergeG([0, 1, 2, 3, 4, 5].map((j) => [new T.BoxGeometry(0.9, 0.012, 0.1), M4(0.45, j * 0.012, 0, 0, j * 0.12, 0)])), X.mat("#d6d3d1", { m: 0.9, r: 0.25 })));
  tools.plast = X.box(0.5, 0.06, 0.3, "#16a34a", { r: 0.6 });
  tools.wrench = new T.Group(); tools.wrench.add(new T.Mesh(mergeG([[cylG(0.045, 1.6, 10, "x"), M4(0.8, 0, 0)], [new T.BoxGeometry(0.2, 0.14, 0.2)], [cylG(0.07, 0.3, 10, "x"), M4(1.45, 0, 0)]]), X.mat("#334155", { m: 0.7, r: 0.35 })));
  const TP = { bore: [0.85, 1.06, 0.4, 0, 0, -Math.PI / 2], feel: [0.2, 1.08, 0.3, 0, 0, 0], plast: [0.9, 1.05, -0.3, 0, 0, 0], wrench: [-0.3, 1.1, -0.4, 0, 0.2, 0] };
  for (const k in tools) { const t = tools[k], q = TP[k]; cart.add(t); t.position.set(q[0], q[1], q[2]); t.rotation.set(q[3], q[4], q[5]); t.userData.h = [...q]; }
  X.tag(tools.bore, "Нутромер (цилиндрийн голч хэмжигч, 0.002 мм хуваарьтай)"); X.tag(tools.feel, "Щуп (0.05 мм алхамтай ир)"); X.tag(tools.plast, "Plastigage (ногоон, d₀ = 0.5 мм)"); X.tag(tools.wrench, "Момент түлхүүр ба өнцөг хэмжигч");
  const scr = X.screen(1.8, 0.62, { px: 520, bg: "#0b1a12", init: "Багаж сонгоно уу" }); scr.mesh.position.set(0, 0.6, 0.77); cart.add(scr.mesh);
  const strip = X.box(0.22, 0.02, 0.05, "#22c55e", { r: 0.6 }); strip.visible = false; E.g.add(strip);
  const man = board(X, 3.4, 2.5, { px: 800, y: 1.1 }); X.add(man.g, -5.6, 0, -1.3, 0.45); X.tag(man.g, "Засварын гарын авлага: боолтын дараалал, момент, хязгаарын хэмжээ");
  X.label("Эд ангийг дарж сонгоно", [EX, EY + 4.3, 0]); const lbl = X.label("", [EX - 3.1, EY + 0.9, 0.4], { cls: "big" });

  /* ---- төлөв ---- */
  let ca = 0, cm = 0, rem = {}, anim = [], bs = [], M = null, dec = {}, errs = 0, errLog = [], beltErr = 0, tool = null, last = "", done = false, phase = "dis";
  const g10 = gate(10);
  const isOut = (k) => !!rem[k];
  function resetState() {
    W = gen(); ca = W.ca0; cm = ca / 2 % 360; rem = {}; anim = []; errs = 0; errLog = []; beltErr = 0; dec = {}; tool = null; last = ""; done = false; phase = "dis";
    bs = BN.map(() => ({ lo: false, F: FY, stage: 4, ang: 180, tq: false, seq: [] }));
    M = { bore: [null, null, null, null], ring: [null, null, null, null], main: [null, null, null, null, null], valve: [null, null, null, null, null, null, null, null] };
    for (const k of PK) PM[k].forEach((m) => { m.position.copy(m.userData.h); m.userData.free = false; m.visible = true; m.rotation.y = 0; });
    E.fly.visible = false; strip.visible = false;
    for (const k in tools) { const t = tools[k], q = t.userData.h; t.parent !== cart && cart.add(t); t.position.set(q[0], q[1], q[2]); t.rotation.set(q[3], q[4], q[5]); }
    posture();
  }
  function posture() {
    E.setCrank(ca * D2R); E.camS[0].rotation.x = E.camS[1].rotation.x = cm * D2R;
    const j = +P.bolt; selR.position.copy(bolts[j].position); selR.position.y += 0.1; selR.visible = !isOut("bolts") && isOut("cover") && !anim.length;
    bolts.forEach((b, i) => { if (!isOut("bolts") && !anim.some((a) => a.k === "bolts")) b.position.y = b.userData.h.y + (bs[i].lo ? 0.25 : 0); });
  }
  const marks = () => ca % 360 === 0 && cm % 360 === 0;
  // эд анги авах / суулгах
  function canRemove(k) {
    const need = { tcover: [], belt: ["tcover"], manif: [], cover: [], bolts: ["cover"], head: ["belt", "manif", "bolts"], pan: [], pist: ["head", "pan"], crank: ["pist"] }[k];
    const miss = need.filter((q) => !isOut(q)); if (miss.length) return `Эхлээд: ${miss.map((q) => PN[q]).join(", ")}`;
    if (k === "bolts" && bs.some((b) => !b.lo)) return "Бүх боолтыг гаднаас дотогш дарааллаар сулруулсны дараа авна";
    return null;
  }
  function canInstall(k) {
    const dep = { crank: ["pist"], pist: ["pan", "head"], pan: [], head: ["bolts"], bolts: [], manif: [], belt: ["tcover"], tcover: [], cover: [] }[k];
    const need = { crank: [], pist: ["crank"], pan: ["pist"], head: ["pist"], bolts: ["head"], manif: ["head"], belt: ["head"], tcover: ["belt"], cover: ["bolts"] }[k];
    const bad = dep.filter((q) => !isOut(q)); if (bad.length) return `${bad.map((q) => PN[q]).join(", ")} суусан байна — эхлээд авах шаардлагатай`;
    const miss = need.filter((q) => isOut(q)); if (miss.length) return `Эхлээд суулгана: ${miss.map((q) => PN[q]).join(", ")}`;
    if (k === "cover" && bs.some((b) => b.stage < 4 && !b.tq)) return "Толгойн боолтын чангалгаа дуусаагүй байна";
    if (k === "belt" && !marks()) { beltErr = 1; }
    return null;
  }
  function err(msg) { errs++; errLog.push(msg); X.note(msg, true); }
  function movePart(k, out) {
    const ms = PM[k], a = { k, out, u: 0, ms, from: [], to: [], via: [] };
    ms.forEach((m, j) => { const f = m.position.clone(), t = out ? outPos(k, m, j) : (k === "pist" ? pinHome(j) : m.userData.h.clone()); a.from.push(f); a.to.push(t); a.via.push(out ? new T.Vector3(f.x, t.y, f.z) : new T.Vector3(t.x, f.y, t.z)); if (k === "pist") { m.userData.free = true; if (j >= 4) m.rotation.x = 0; } });
    anim.push(a);
  }
  function pinHome(j) { const i = j % 4, ps = ca * D2R + (i === 1 || i === 2 ? Math.PI : 0), r = ER * 10, l = EL * 10, y = r * Math.cos(ps) + Math.sqrt(l * l - (r * Math.sin(ps)) ** 2); return j < 4 ? new T.Vector3(CXS[i], y, 0) : new T.Vector3(CXS[i], r * Math.cos(ps), r * Math.sin(ps)); }
  function partAct() {
    if (anim.length) return; const k = P.part, out = !isOut(k);
    if (out) { const why = canRemove(k); if (why) return err(`${PN[k]}: ${why}`);
      if (k === "belt" && !marks()) err("Цагийн тэмдгийг тааруулахгүйгээр оосор авлаа — угсрахад фаз алдагдах эрсдэлтэй");
      if (PK.indexOf(k) > 0 && PK.slice(0, PK.indexOf(k)).some((q) => !isOut(q) && q !== "pan" && q !== "manif" && q !== "tcover")) X.note("Гарын авлагын дарааллаас өөр — шалгаарай");
      rem[k] = true; movePart(k, true); phase = "dis"; X.step(2);
      if (k === "crank") X.note("Тахир гол авагдлаа — одоо цилиндр, цагиргийг хэмжинэ");
    } else { const why = canInstall(k); if (why) return err(`${PN[k]}: ${why}`);
      if (k === "belt" && beltErr) err(`Цагийн тэмдэг таараагүй үед оосор суулгав (тахир ${ca % 360}°, нударган ${cm % 360}°) — хавхлагын фаз зөрнө`);
      if (k === "bolts") bs.forEach((b) => { b.lo = false; b.F = 0; b.stage = 0; b.ang = 0; b.tq = false; b.seq = []; });
      rem[k] = false; movePart(k, false); phase = "asm"; if (k === "belt") X.step(8);
    }
    sheet();
  }
  // тахир / нударган голыг эргүүлэх
  function rotate(which) {
    if (anim.length) return;
    if (isOut("crank") && which === "c") return err("Тахир гол суугаагүй байна");
    const beltOn = !isOut("belt");
    if (which === "c") { if (!beltOn && !isOut("head") && !isOut("pist")) err("Оосоргүй үед тахир голыг эргүүлбэл хавхлага бүлүүрт мөргөж болно (interference хөдөлгүүр)!"); ca = (ca + 30) % 720; if (beltOn) cm = (cm + 15) % 360; }
    else { if (beltOn) return err("Оосор суусан үед нударган голыг тусад нь эргүүлэх боломжгүй"); if (isOut("head")) return err("Толгой авагдсан байна"); cm = (cm + 15) % 360; }
    if (ca % 720 === 0 && cm % 360 === 0) { X.step(0); X.note("Тэмдэг таарлаа: 1-р цилиндр шахалтын ДҮЦ"); }
  }
  // толгойн боолт
  function boltAct() {
    if (anim.length) return; const j = +P.bolt, b = bs[j];
    if (!isOut("cover") || isOut("head")) return err("Боолтын ажил: хавхлагын таг авагдсан, толгой суусан байх ёстой");
    if (isOut("bolts")) return err("Боолтууд авагдсан байна — «Толгойн боолт (10)»-г суулгана");
    if (phase === "asm" && bs.every((q) => q.stage === 4 && !q.lo)) return X.note("Бүх 10 боолт эцсийн шатандаа (4/4) чангарсан — дахин дарах шаардлагагүй. Сулруулах бол задлах ажлыг эхлүүлнэ.");
    if (phase === "dis" || b.stage === 4 && !b.lo && bs.every((q) => q.stage === 4)) { // сулруулах: гаднаас дотогш (ORDER-ийн урвуу)
      if (b.lo) return X.note(`${BN[j]} аль хэдийн суларсан`);
      const nlo = bs.filter((q) => q.lo).length, exp = ORDER[9 - nlo];
      if (j !== exp) err(`Сулруулах дараалал буруу: одоо ${BN[exp]} (гаднаас дотогш спиралиар) — толгой мушгирч болно`);
      b.lo = true; b.F = 0; tool = "wrench"; showTool(j); X.step(2); last = `${BN[j]} сулруулав (${nlo + 1}/10)`; return;
    }
    const s = P.stg, sn = { t1: 1, t2: 2, a1: 3, a2: 4, tq: 4 }[s], K = W.K[j];
    if (s !== "tq" && b.stage !== sn - 1) return err(`${BN[j]}: одоогийн шат ${b.stage}, ${STG[s]}-ыг хийх боломжгүй`);
    if (s !== "tq" && bs.some((q) => q.stage < sn - 1)) err(`${STG[s]}: өмнөх шатыг бүх боолтод дуусгаагүй байна`);
    const inSt = bs.filter((q) => q.seq.includes(s)).length;
    if (ORDER[inSt] !== j) err(`${STG[s]}: дараалал буруу — одоо ${BN[ORDER[inSt]]} (төвөөс гадагш)`);
    b.seq.push(s);
    if (s === "t1" || s === "t2") { const Tq = s === "t1" ? 30 : 60; b.F = Math.max(b.F, Tq / (K * KD) / 1000); }
    else if (s === "tq") { b.F = Math.min(FY * 1.02, 110 / (K * KD) / 1000); b.tq = true; b.stage = 4; }
    else { const F1 = b.F + KJ * 0.375; b.ang += 90; b.F = F1 > FY ? FY * (1 + 0.012 * (b.ang / 90 - 1)) : F1; }
    if (s !== "tq") b.stage = sn; tool = "wrench"; showTool(j);
    last = `${BN[j]}: ${STG[s]} → F = ${nf(b.F, 1)} кН`; X.step(7); bars();
  }
  function bars() { X.bars(bs.map((b, j) => [BN[j], +b.F.toFixed(1), b.F <= 0 ? "#94a3b8" : b.F >= FY * 0.94 && b.F <= FY * 1.06 ? "#16a34a" : "#f59e0b"])); }
  // хэмжилт
  function showTool(j) {
    for (const k in tools) { const t = tools[k], q = t.userData.h; if (t.parent !== cart) { cart.add(t); } t.position.set(q[0], q[1], q[2]); t.rotation.set(q[3], q[4], q[5]); }
    const t = tools[tool]; if (!t) return; E.g.add(t);
    if (tool === "bore") { t.position.set(CXS[j], DECK - 1.5, 0); t.rotation.set(0, 0, 0); }
    else if (tool === "feel") { if (P.tool === "valve") { t.position.set(CXS[j % 4], HTOP + 0.15, j < 4 ? 0.45 : -0.45); } else t.position.set(CXS[j], DECK - 1.6, -0.2); t.rotation.set(0, 0, 0); }
    else if (tool === "plast") { t.position.set(BOLTX[j], -0.2, 2.3); }
    else if (tool === "wrench") { const b = bolts[j]; t.position.set(b.position.x, b.position.y + 0.2, b.position.z); t.rotation.set(0, (ORDER.indexOf(j) * 0.6) % TAU, 0); }
  }
  function measure() {
    if (anim.length) return; const tk = P.tool, R = W.nz;
    if (tk === "bore") {
      const i = +P.cyl - 1; if (!isOut("head") || !isOut("pist")) return err("Цилиндр хэмжихэд толгой ба бүлүүрүүд авагдсан байх ёстой");
      const rd = W.bore[i].map((p) => p.map((v) => +(v + R.g() * 0.0015).toFixed(3))); M.bore[i] = rd; tool = "bore"; showTool(i);
      const A = rd.map((p) => p[0]), B = rd.map((p) => p[1]), ov = Math.max(...rd.map((p) => p[0] - p[1])), tp = Math.max(A[0] - A[2], B[0] - B[2]), wr = Math.max(...A) - 86;
      ["дээд", "дунд", "доод"].forEach((z, q) => X.row(["Нутромер", `Цил. ${i + 1}, ${z} A/B`, `${rd[q][0].toFixed(3)} / ${rd[q][1].toFixed(3)}`, "мм", "86.000–86.050", ""]));
      X.row(["Зууван / конус / элэгдэл", `Цил. ${i + 1}`, `${ov.toFixed(3)} / ${tp.toFixed(3)} / ${wr.toFixed(3)}`, "мм", `≤ ${LIM.oval} / ${LIM.taper} / ${LIM.wear}`, ov > LIM.oval || tp > LIM.taper || wr > LIM.wear ? "хэтэрсэн" : "хэвийн"]);
      setS(bdial, rd[0][0].toFixed(3)); last = `Цил. ${i + 1}: Ø ${rd[0][0].toFixed(3)} мм (дээд, A)`; X.step(3);
    } else if (tk === "ring" || tk === "valve") {
      const isV = tk === "valve", i = isV ? +P.vlv - 1 : +P.cyl - 1, g = isV ? W.valve[i] : W.ring[i], b = +P.blade;
      if (isV && (!isOut("cover") || isOut("head"))) return err("Хавхлагын завсрыг таг авсан, толгой суусан үед хэмжинэ");
      if (!isV && (!isOut("pist") || !isOut("head"))) return err("Цагиргийн завсрыг бүлүүр гаргасны дараа цагиргийг цилиндрт оруулж хэмжинэ");
      tool = "feel"; showTool(i);
      if (b > g + 0.005) last = `${b.toFixed(2)} мм ир орохгүй — нимгэн ир сонго`;
      else if (b >= g - 0.05) { last = `${b.toFixed(2)} мм ир бага зэрэг чангавтар гулсана → завсар ≈ ${b.toFixed(2)} мм`; if (isV) M.valve[i] = b; else M.ring[i] = b;
        const lim = isV ? (i < 4 ? LIM.vI : LIM.vE) : [0.2, LIM.ring], ok = b >= lim[0] - 0.001 && b <= lim[1] + 0.001;
        X.row([isV ? "Щуп: хавхлагын завсар" : "Щуп: цагиргийн завсар", isV ? `${i < 4 ? "Оролт" : "Яндан"} №${i % 4 + 1}` : `Цил. ${i + 1}, дээд цагираг`, b.toFixed(2), "мм", `${lim[0]}–${lim[1]}`, ok ? "хэвийн" : "хэтэрсэн"]); X.step(isV ? 1 : 4); }
      else last = `${b.toFixed(2)} мм ир чөлөөтэй орно — зузаан ир сонго`;
    } else if (tk === "plast") {
      const j = +P.jr - 1; if (isOut("crank") || !isOut("pist") || phase !== "asm") return err("Plastigage: тахир голыг (бүлүүргүй) суулгаж, гол малгайг чангалаад хэмжинэ");
      const c = W.main[j], w = Math.PI * LIM.d0 * LIM.d0 / (4 * c), wr = +(w * (1 + R.g() * 0.02)).toFixed(2), cr = +(Math.PI * LIM.d0 * LIM.d0 / (4 * wr)).toFixed(3);
      M.main[j] = cr; tool = "plast"; showTool(j); strip.visible = true; strip.position.set(BOLTX[j], 0.3, 0); strip.scale.set(1, 1, clamp(wr / 3, 0.6, 3));
      X.row(["Plastigage", `Гол хүзүү №${j + 1}`, `w = ${wr} → c = ${cr}`, "мм", `0.020–${LIM.main}`, cr > LIM.main ? "хэтэрсэн" : "хэвийн"]);
      last = `Хүзүү №${j + 1}: өргөн ${wr} мм → c = πd₀²/4w = ${cr} мм`; X.step(5);
    }
    sheet();
  }
  // хэмжилтийн хуудас ба шийдвэр (X.ui)
  const truth = () => {
    const ov = W.bore.map((b) => Math.max(...b.map((p) => p[0] - p[1]))), tp = W.bore.map((b) => Math.max(b[0][0] - b[2][0], b[0][1] - b[2][1])), wr = W.bore.map((b) => Math.max(b[0][0], b[1][0]) - 86);
    const blk = W.bore.some((b, i) => ov[i] > LIM.oval || tp[i] > LIM.taper || wr[i] > LIM.wear) ? "bore" : "hone";
    const mx = Math.max(...W.main);
    return { block: blk, ring: blk === "bore" || W.ring.some((g) => g > LIM.ring) ? "replace" : "keep", main: mx > 0.09 ? "grind" : mx > LIM.main ? "shells" : "keep", valve: W.valve.some((v, i) => v < (i < 4 ? LIM.vI : LIM.vE)[0] || v > (i < 4 ? LIM.vI : LIM.vE)[1]) ? "shim" : "keep" };
  };
  const DOPT = { block: [["hone", "Хонинглож хэвээр ашиглах"], ["bore", "Засварын хэмжээнд уйтлах (+0.25 мм) + шинэ бүлүүр"], ["sleeve", "Гильз солих"]], ring: [["keep", "Хэвээр"], ["replace", "Цагираг солих"]],
    main: [["keep", "Хэвээр"], ["shells", "Стандарт дэвсгэр солих"], ["grind", "Голыг нунтаглаж засварын дэвсгэр"]], valve: [["keep", "Хэвээр"], ["shim", "Тохируулах шайбыг солих"]] };
  const DN = { block: "Цилиндрийн блок", ring: "Поршений цагираг", main: "Гол холхивч", valve: "Хавхлагын завсар" };
  function sheet() {
    const f3 = (v) => v == null ? "—" : v.toFixed(3), cell = (s, bad) => `<td style="padding:2px 5px;border-top:1px solid #e2e8f0;${bad ? "color:#b91c1c;font-weight:800" : ""}">${s}</td>`;
    let h = `<div style="font-size:12.5px;line-height:1.35"><b>Хэмжилтийн хуудас</b><table style="width:100%;border-collapse:collapse;margin:4px 0 8px"><tr><th style="text-align:left">Цил.</th><th>Ø дээд A/B</th><th>Зууван</th><th>Конус</th><th>Цагираг</th></tr>`;
    for (let i = 0; i < 4; i++) { const b = M.bore[i]; const ov = b ? Math.max(...b.map((p) => p[0] - p[1])) : null, tp = b ? Math.max(b[0][0] - b[2][0], b[0][1] - b[2][1]) : null;
      h += `<tr>${cell(i + 1)}${cell(b ? `${f3(b[0][0])}/${f3(b[0][1])}` : "—", b && b[0][0] - 86 > LIM.wear)}${cell(f3(ov), ov > LIM.oval)}${cell(f3(tp), tp > LIM.taper)}${cell(M.ring[i] == null ? "—" : M.ring[i].toFixed(2), M.ring[i] > LIM.ring)}</tr>`; }
    h += `</table><div>Гол холхивч c, мм: ${M.main.map((c, j) => `<b style="${c > LIM.main ? "color:#b91c1c" : ""}">${j + 1}: ${c == null ? "—" : c.toFixed(3)}</b>`).join(" · ")}</div>`;
    h += `<div>Хавхлага, мм: ${M.valve.map((c, j) => { const lim = j < 4 ? LIM.vI : LIM.vE, bad = c != null && (c < lim[0] || c > lim[1]); return `<b style="${bad ? "color:#b91c1c" : ""}">${j < 4 ? "О" : "Я"}${j % 4 + 1}: ${c == null ? "—" : c.toFixed(2)}</b>`; }).join(" · ")}</div>`;
    h += `<div style="margin-top:8px;display:grid;gap:5px">${Object.keys(DOPT).map((k) => `<label style="display:grid;gap:2px"><span>${DN[k]}</span><select data-d="${k}" style="font:inherit;padding:4px;border-radius:8px;border:1px solid #cbd5e1"><option value="">— сонгох —</option>${DOPT[k].map(([v, n]) => `<option value="${v}"${dec[k] === v ? " selected" : ""}>${n}</option>`).join("")}</select></label>`).join("")}</div>`;
    h += `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button type="button" class="lab-btn" data-act="decide"><span>Шийдвэр шалгах</span></button><button type="button" class="lab-btn" data-act="final"><span>Угсралтын эцсийн шалгалт</span></button></div></div>`;
    const box = X.ui(h); box.onchange = (e) => { const s = e.target.closest && e.target.closest("select[data-d]"); if (s) { dec[s.dataset.d] = s.value; X.sync(); } };
  }
  function decide() {
    const tr = truth(), n = Object.keys(DOPT).filter((k) => dec[k] === tr[k]).length, miss = [M.bore, M.ring, M.main, M.valve].reduce((s, a) => s + a.filter((v) => v == null).length, 0);
    X.result(`<b>Шийдвэр: ${n}/4 зөв.</b> ${Object.keys(DOPT).map((k) => `${DN[k]}: ${dec[k] ? (dec[k] === tr[k] ? "✓" : `✗ (зөв нь — ${DOPT[k].find((o) => o[0] === tr[k])[1]})`) : "— сонгоогүй"}`).join("; ")}.` + (miss ? ` Хэмжээгүй ${miss} цэг үлдсэн — шийдвэрийг бүрэн хэмжилтээр гаргах ёстой.` : ""));
    X.step(6); return n;
  }
  function final() {
    const allIn = PK.every((k) => !isOut(k));
    if (!allIn) return X.note("Бүх эд ангийг суулгаж дуусаагүй байна", true);
    const tr = truth(), dn = Object.keys(DOPT).filter((k) => dec[k] === tr[k]).length, meas = [M.bore, M.ring, M.main, M.valve].reduce((s, a) => s + a.filter((v) => v != null).length, 0);
    const Fs = bs.map((b) => b.F), mean = Fs.reduce((a, b) => a + b, 0) / 10, cv = Math.sqrt(Fs.reduce((a, b) => a + (b - mean) ** 2, 0) / 10) / Math.max(1, mean), allSt = bs.every((b) => b.stage === 4);
    const sBolt = allSt ? (cv < 0.04 ? 10 : cv < 0.1 ? 5 : 2) : 0, sTime = beltErr ? 0 : 10, sSeq = Math.max(0, 20 - 4 * errs), sMeas = Math.round(20 * meas / 21), sDec = dn * 10;
    const sc = sBolt + sTime + sSeq + sMeas + sDec; done = true;
    X.result(`<b>Угсралтын эцсийн шалгалт — оноо ${sc}/100.</b> Хэмжилт ${meas}/21 (${sMeas}), шийдвэр ${dn}/4 (${sDec}), дараалал алдаа ${errs} (${sSeq}), цагийн тэмдэг ${beltErr ? "<b>зөрсөн</b> — хавхлагын фаз алдагдсан" : "тааруулсан"} (${sTime}), ` +
      `толгойн боолт ${allSt ? `F̄ = ${nf(mean, 1)} кН, хэлбэлзэл ${nf(cv * 100, 1)} %` : "дуусаагүй"} (${sBolt}). ${bs.some((b) => b.tq) ? "Зөвхөн моментоор чангалахад үрэлтийн тархалтаас (μ ≈ 0.14–0.20) хүч жигд бус гарна — TTY боолтыг өнцгөөр чангалснаар урсалтын хязгаарт жигд хүрнэ." : ""}` + (errLog.length ? ` Алдаанууд: ${errLog.slice(-4).join("; ")}.` : ""));
    X.step(8);
  }
  function drawMan() {
    man.scr.set((c, Wd, H) => {
      c.fillStyle = "#fffdf5"; c.fillRect(0, 0, Wd, H); txt(c, "Засварын гарын авлага — толгойн боолт", 20, 30, { f: F(26, 800) });
      const x0 = 70, y0 = 80, w = 420, h = 200; c.fillStyle = "#e5e7eb"; rr(c, x0, y0, w, h, 16); c.fill(); c.strokeStyle = "#64748b"; c.lineWidth = 3; c.stroke();
      ORDER.forEach((b, k) => { const col = b % 5, row = b < 5 ? 1 : 0, x = x0 + 40 + col * 85, y = y0 + 45 + row * 110; c.fillStyle = "#1f2937"; c.beginPath(); c.arc(x, y, 24, 0, TAU); c.fill();
        txt(c, String(k + 1), x, y + 1, { f: F(24, 800), c: "#fde047", a: "center" }); txt(c, BN[b], x, y + (row ? 40 : -38), { f: F(16, 700), c: "#334155", a: "center" }); });
      txt(c, "Яндан (A) ↓   Оролт (B) ↑   Урд тал ←", x0 + w / 2, y0 + h + 24, { f: F(16, 700), c: "#475569", a: "center" });
      const tx = 530; txt(c, "Чангалах (дугаараар):", tx, 100, { f: F(20, 800) }); ["1) 30 Н·м", "2) 60 Н·м", "3) +90°", "4) +90°", "Сулруулах — эсрэг дарааллаар"].forEach((s, k) => txt(c, s, tx, 134 + k * 30, { f: F(19, 700), c: k === 4 ? "#b91c1c" : "#0f172a" }));
      txt(c, "Хязгаар (сургалтын утга):", 20, 345, { f: F(20, 800) });
      [`Цилиндр Ø 86.000 мм, элэгдэл ≤ ${LIM.wear}, зууван ≤ ${LIM.oval}, конус ≤ ${LIM.taper}`, `Цагиргийн завсар 0.20–0.40, хязгаар ${LIM.ring} мм`, `Гол холхивч 0.020–0.046, хязгаар ${LIM.main} мм (Plastigage d₀ = 0.5 мм)`, `Хавхлага: оролт ${LIM.vI.join("–")}, яндан ${LIM.vE.join("–")} мм (хүйтэн)`]
        .forEach((s, k) => txt(c, s, 24, 378 + k * 30, { f: F(18, 600), c: "#1e293b" }));
    });
  }
  const I = {
    title: "Хөдөлгүүр задлах, хэмжих, угсрах: элэгдэл, завсар, толгойн боолтын чангалгаа, цагийн тэмдэг",
    goal: "Стенд дээрх 4 цилиндрт хөдөлгүүрийг <b>зөв дарааллаар</b> задалж, цилиндрийн <b>зууван ба конус элэгдэл</b>, поршений цагираг, хавхлагын <b>завсар</b>, гол холхивчийн завсрыг (<b>Plastigage</b>) хэмжиж засварын шийдвэр гаргах; толгойн боолтыг <b>момент + өнцгөөр</b> зөв дарааллаар чангалж, <b>цагийн тэмдгийг</b> тааруулан угсрах.",
    kit: ["4 цилиндрт DOHC хөдөлгүүр (2.0 л, B × S = 86 × 86 мм), эргэдэг стенд", "Нутромер 50–100 мм (0.002 мм), микрометр (тохируулах)", "Щуп 0.05–1.20 мм", "Plastigage PG-1 (ногоон, 0.025–0.076 мм)", "Момент түлхүүр 20–200 Н·м, өнцөг хэмжигч", "Засварын гарын авлага"],
    theory: "<p><b>Цилиндрийн элэгдэл:</b> цагиргийн дээд эргэх бүсэд хамгийн их, бүлүүрийн түлхэх (A, хуруунд перпендикуляр) чиглэлд их. Хэмжилт: 3 гүн (дээд, дунд, доод) × 2 чиглэл. <b>Зууван</b> = A − B (нэг гүнд), <b>конус</b> = дээд − доод (нэг чиглэлд), элэгдэл = D<sub>max</sub> − D<sub>нэрл</sub>.</p>" +
      "<p><b>Цагиргийн завсар:</b> цагиргийг цилиндрийн доод (элэгдээгүй) хэсэгт тэгш оруулж щупаар хэмжинэ; голч ΔD-ээр томорвол завсар π·ΔD-ээр нэмэгдэнэ.</p>" +
      "<p><b>Plastigage:</b> d₀ голчтой хуванцар утас завсарт дарагдаж, хөндлөн огтлолын талбай хадгалагдана: πd₀²/4 = w·c → <b>c = πd₀²/(4w)</b>. Малгайг стандарт моментоор чангалж, голыг эргүүлэлгүй, тайлж өргөнийг хайрцагны шкалаар уншина.</p>" +
      "<p><b>Толгойн боолт (TTY):</b> моментоор чангалахад F = T/(K·d), K ≈ 0.14–0.20 (үрэлтийн тархалт ±15 %). Өнцгөөр: ΔF = k<sub>s</sub>·Δθ·p/360 (p = 1.5 мм) — боолт урсалтын хязгаарт (F<sub>y</sub> ≈ 68 кН) хүрч жигд хавчина. Дараалал: төвөөс гадагш спираль (толгой мушгирахгүй, жийрэг жигд дарагдана), сулруулах — эсрэг.</p>" +
      "<p><b>Цагийн тэмдэг:</b> тахир гол ба нударган голын араа 2 : 1; 1-р цилиндр шахалтын ДҮЦ-д бүх тэмдэг таарна. Нэг шүд (≈ 9–10°) зөрвөл чадал буурч, interference хөдөлгүүрт хавхлага бүлүүрт мөргөнө.</p><p>Хязгаарын утгууд нь сургалтын утга — бодит хөдөлгүүрт үйлдвэрийн гарын авлагыг мөрдөнө.</p>",
    safety: "Стенд дээр хөдөлгүүрийн жинг (≈ 130 кг) бэхэлгээний 4 боолтоор бүрэн тогтоосны дараа эргүүлнэ; тос, хөргөлтийн шингэнийг урьдчилан юүлнэ; толгойг 2 хүн эсвэл өргөгчөөр өргөнө; хурц ирмэг, щупын ирэнд бээлий өмсөнө; TTY боолтыг дахин ашиглахгүй.",
    steps: ["1-р цилиндрийг шахалтын ДҮЦ-д тавьж цагийн тэмдгийг тааруулах", "Хавхлагын тагийг авч 8 хавхлагын завсрыг щупаар хэмжих", "Задлах дараалал: таг → оосор → коллектор → боолт (гаднаас дотогш) → толгой → тогоо → бүлүүр → тахир гол", "Цилиндр бүрийг нутромероор 3 гүн × 2 чиглэлд хэмжих", "Цагиргийн завсрыг щупаар хэмжих (4)", "Тахир голыг суулгаж Plastigage-аар гол холхивчийн завсрыг хэмжих (5)", "Хэмжилтээр засварын шийдвэр гаргах", "Толгойн боолтыг 30 → 60 Н·м → +90° → +90° (төвөөс гадагш) чангалах", "Цагийн тэмдэг таарсан үед оосор суулгаж эцсийн шалгалт хийх"],
    params: [
      { k: "part", n: "Эд анги", opts: PK.map((k) => [k, PN[k]]), v: "cover" },
      { k: "tool", n: "Хэмжих багаж", opts: [["bore", "Нутромер — цилиндрийн голч"], ["ring", "Щуп — цагиргийн завсар"], ["valve", "Щуп — хавхлагын завсар"], ["plast", "Plastigage — гол холхивч"]], v: "valve" },
      { k: "cyl", n: "Цилиндр №", min: 1, max: 4, step: 1, v: 1 },
      { k: "vlv", n: "Хавхлага № (1–4 оролт, 5–8 яндан)", min: 1, max: 8, step: 1, v: 1 },
      { k: "jr", n: "Гол хүзүү №", min: 1, max: 5, step: 1, v: 1 },
      { k: "blade", n: "Щупын ирний зузаан", u: "мм", min: 0.05, max: 1.2, step: 0.05, v: 0.25 },
      { k: "bolt", n: "Толгойн боолт", opts: BN.map((n, j) => [j, n]), v: 2 },
      { k: "stg", n: "Чангалах шат", opts: Object.keys(STG).map((k) => [k, STG[k]]), v: "t1" },
    ],
    actions: [{ k: "part", n: "Сонгосон эд ангийг авах / суулгах", pri: true, icon: "shuffle" }, { k: "rot", n: "Тахир голыг +30° эргүүлэх", icon: "reset" }, { k: "rotc", n: "Нударган голыг +15° (оосоргүй)", icon: "reset" },
      { k: "meas", n: "Хэмжих", icon: "eye" }, { k: "bolt", n: "Боолт сулруулах / чангалах", icon: "bolt" }, { k: "new", n: "Шинэ хөдөлгүүр (өөр элэгдэл)", icon: "plus" }],
    chart: { x: "Толгойн боолт", y: "Хавчих хүч F, кН", type: "line", series: [{ n: "F" }], lines: [{ y: FY, n: "F_y ≈ 68 кН", c: "#dc2626" }], yr: [0, 80] },
    cols: ["Хэмжилт", "Байрлал", "Утга", "Нэгж", "Хязгаар", "Дүгнэлт"],
    view: { pos: [3.0, 7.2, 16.0], target: [0.8, 4.2, 0] },
    reset() { resetState(); X.result(null); X.plotClear(); bars(); sheet(); drawMan(); setS(scr, ["Багаж сонгоно уу", `Тахир гол ${ca}°`]); },
    onParam(k) { if (k === "bolt") posture(); if (k === "tool") { tool = { bore: "bore", ring: "feel", valve: "feel", plast: "plast" }[P.tool]; } },
    onAction(k) {
      if (k === "part") partAct(); else if (k === "rot") rotate("c"); else if (k === "rotc") rotate("m"); else if (k === "meas") measure(); else if (k === "bolt") boltAct();
      else if (k === "decide") decide(); else if (k === "final") final();
      else if (k === "new") { seed = newSeed(); resetState(); X.clearRows(); X.result(null); bars(); sheet(); X.note("Шинэ хөдөлгүүр: элэгдлийн өөр төлөв"); }
      posture();
    },
    tick(dt) {
      dt = Math.min(dt, 0.05);
      for (let q = anim.length - 1; q >= 0; q--) {
        const a = anim[q]; a.u = Math.min(1, a.u + dt / 1.1); const e = ease(a.u), h = e < 0.5 ? e * 2 : (e - 0.5) * 2;
        for (let j = 0; j < a.ms.length; j++) { if (e < 0.5) a.ms[j].position.lerpVectors(a.from[j], a.via[j], h); else a.ms[j].position.lerpVectors(a.via[j], a.to[j], h); }
        if (a.u >= 1) { anim.splice(q, 1); if (a.k === "pist" && !a.out) a.ms.forEach((m) => (m.userData.free = false)); if (a.k === "crank" && !a.out) strip.visible = false; posture(); }
      }
      if (g10(dt)) {
        const mk = marks(); setS(scr, [last || "Багаж сонгоно уу", `Тахир ${ca % 360}° · нудр. ${cm % 360}° ${mk ? "✓ тэмдэг" : ""}`]);
        setL(lbl, `${PK.filter(isOut).length}/9 авсан · алдаа ${errs}${mk ? " · тэмдэг таарсан" : ""}`);
      }
    },
    read() {
      const nb = bs.filter((b) => b.stage === 4 && !b.lo).length;
      return [["Тахир голын өнцөг", `${ca % 720}°`, ""], ["Цагийн тэмдэг", marks() ? "таарсан ✓" : `тахир ${ca % 360}°, нударган ${cm % 360}°`], ["Авсан эд анги", `${PK.filter(isOut).length} / 9`], ["Сонгосон эд анги", `${PN[P.part]} — ${isOut(P.part) ? "авагдсан" : "суусан"}`],
        ["Сүүлийн заалт", last || "—"], ["Хэмжсэн цэг", `${[M.bore, M.ring, M.main, M.valve].reduce((s, a) => s + a.filter((v) => v != null).length, 0)} / 21`], ["Толгойн боолт (бүрэн)", `${nb} / 10`], ["Сонгосон боолт", `${BN[+P.bolt]}: F = ${nf(bs[+P.bolt].F, 1)} кН, шат ${bs[+P.bolt].stage}`], ["Дарааллын алдаа", String(errs)]];
    },
    busy: () => anim.length > 0,
    snap: () => ({ seed, ca, cm, rem: PK.filter(isOut), bs: bs.map((b) => [b.lo ? 1 : 0, +b.F.toFixed(2), b.stage, b.ang, b.tq ? 1 : 0, b.seq.join(",")]), M, dec, errs, beltErr, phase, last }),
    load(s) {
      if (!s) return; seed = s.seed >>> 0 || seed; resetState(); ca = +s.ca % 720 || 0; cm = +s.cm % 360 || 0; errs = +s.errs || 0; beltErr = +s.beltErr || 0; phase = s.phase === "asm" ? "asm" : "dis"; last = String(s.last || "");
      (s.rem || []).forEach((k) => { if (PK.includes(k)) { rem[k] = true; PM[k].forEach((m, j) => { if (k === "pist") { m.userData.free = true; if (j >= 4) m.rotation.x = 0; } m.position.copy(outPos(k, m, j)); }); } });
      if (Array.isArray(s.bs)) s.bs.forEach((q, j) => { if (bs[j] && Array.isArray(q)) Object.assign(bs[j], { lo: !!q[0], F: +q[1] || 0, stage: +q[2] || 0, ang: +q[3] || 0, tq: !!q[4], seq: String(q[5] || "").split(",").filter(Boolean) }); });
      if (s.M) for (const k of ["bore", "ring", "main", "valve"]) if (Array.isArray(s.M[k])) M[k] = s.M[k].slice(0, M[k].length).concat(M[k].slice(s.M[k].length));
      dec = s.dec && typeof s.dec === "object" ? { ...s.dec } : {}; posture(); bars(); sheet();
    },
  };
  shadow(E.g); shadow(st); return I;
};

/* ======================= diag — механик оношилгоо ======================= */
// emitter(X, n, o) — бөөмсийн тогтвортой урсгал: on (0…1), at — эх цэг, dir — чиглэл, sp — хурд, spr — тархалт; upd(dt)-ийг кадр бүрд
function emitter(X, n, o = {}) {
  const pf = puffs(X, n, o), V = new Float32Array(n * 3), life = new Float32Array(n).fill(99), R = rng(o.seed || 11);
  const E = { pf, pts: pf.pts, on: 0, at: [0, 0, 0], dir: [0, 1, 0], sp: 1, spr: 0.3, life: o.life || 1.2,
    upd(dt) {
      const P = pf.P; let sp = E.on * n / E.life * dt;
      for (let i = 0; i < n; i++) {
        const q = i * 3;
        if (life[i] >= E.life) {
          if (sp > 0 && (sp >= 1 || R() < sp)) { sp -= 1; life[i] = R() * 0.1; for (let a = 0; a < 3; a++) { P[q + a] = E.at[a] + (R() - 0.5) * 0.06; V[q + a] = E.dir[a] * E.sp * (0.6 + 0.8 * R()) + (R() - 0.5) * E.spr; } }
          else { P[q + 1] = -999; continue; }
        }
        life[i] += dt; V[q + 1] += (o.buoy || 0) * dt; P[q] += V[q] * dt; P[q + 1] += V[q + 1] * dt; P[q + 2] += V[q + 2] * dt;
      }
      pf.upd();
    } };
  return E;
}
// 5 хийн шинжилгээ (хуурай суурь): lb — шатсан хэсгийн λ, f — шатаагүй (misfire) хувь, hb — суурь HC (түлшний C-ийн хувь); бензин CH₁.₇₂₆₁O₀.₀₁₇₅
const HCV = 1.7261, OCV = 0.0175, AST = 1 + HCV / 4 - OCV / 2;
function gas5(lb, f, hb, nox) {
  const O = 2 * lb * AST + OCV, h2 = HCV / 2, N2 = 3.773 * lb * AST; let CO2, CO, H2O, H2, O2;
  if (lb >= 1) { CO = 0.003; CO2 = 1 - CO; H2O = h2; H2 = 0.001; O2 = (O - 2 * CO2 - CO - H2O) / 2; }
  else { let a = 0, b = 1; for (let i = 0; i < 50; i++) { const c = (a + b) / 2, hw = O - 2 * (1 - c) - c, r = c * hw - 3.5 * (1 - c) * (h2 - hw); if (r > 0) b = c; else a = c; } CO = (a + b) / 2; CO2 = 1 - CO; H2O = O - 2 * CO2 - CO; H2 = h2 - H2O; O2 = 0.002; }
  const w = 1 - f, HC1 = f + w * hb, sCO2 = w * CO2 * (1 - hb), sCO = w * CO * (1 - hb), sO2 = w * O2 + (f + w * hb) * lb * AST, sH2 = w * H2, dry = sCO2 + sCO + sO2 + (w + f) * N2 + sH2 + HC1 / 6;
  return { CO2: sCO2 / dry * 100, CO: sCO / dry * 100, O2: sO2 / dry * 100, HC: HC1 / 6 / dry * 1e6, NOx: nox };
}
// Бретшнайдерийн λ (HC — гексаны ppm, K1 = 6)
function brett(g) { const co2 = g.CO2, co = g.CO, o2 = g.O2, hc = g.HC * 1e-4; return (co2 + co / 2 + o2 + (HCV / 4 * 3.5 / (3.5 + co / Math.max(co2, 1e-6)) - OCV / 2) * (co2 + co)) / ((1 + HCV / 4 - OCV / 2) * (co2 + co + 6 * hc)); }

ICE.diag = (X) => {
  const P = X.p, EX = -1.4, EY = 2.3, FO = [0, 3, 1, 2], GQ = ["CO", "HC", "CO2", "O2", "NOx"];   // FO — ажлын дараалал 1-3-4-2 дахь ээлж (цил. индекс → байрлал)
  const FT = [["ok", "Гэмтэлгүй (хэвийн)"], ["ring", "Поршений цагираг элэгдсэн"], ["exv", "Яндангийн хавхлага шатсан / битүү биш"], ["inv", "Оролтын хавхлага битүү биш"], ["gask", "Толгойн жийрэг цоорсон (хөрш хоёр цилиндр)"], ["vac", "Оролтын коллектор агаар сорж байна"], ["cam", "Цагийн оосор шүд үсэрсэн (хожуу фаз)"]];
  const WH = [["oil", "Тосны амсар (картер)"], ["thr", "Дроссель хаалт (оролт)"], ["tail", "Яндангийн хоолой"], ["rad", "Радиаторын амсар"], ["adj", "Хөрш цилиндрийн свечний нүх"]];
  let seed = newSeed(), W = null;
  function gen() {
    const R = rng(seed), f = FT[Math.floor(R() * FT.length)][0], k = f === "gask" ? Math.floor(R() * 3) : Math.floor(R() * 4), s = 0.75 + R() * 0.5;
    const cyl = [0, 1, 2, 3].map(() => ({ ring: 0.16 + R() * 0.05, exv: 0.04 + R() * 0.03, inv: 0.04 + R() * 0.03, adj: 0, cool: 0 }));
    if (f === "ring") cyl[k].ring += 0.45 * s; if (f === "exv") cyl[k].exv += 0.78 * s; if (f === "inv") cyl[k].inv += 0.66 * s;
    if (f === "gask") [k, k + 1].forEach((i) => { cyl[i].adj += 0.62 * s; cyl[i].cool += 0.14 * s; });
    return { f, k, s, cyl, R, ks: f === "gask" ? [k, k + 1] : [k], noise: rng(seed ^ 0x5bd1e995) };
  }
  const area = (c, wet) => c.ring * (wet ? 0.35 : 1) + c.exv + c.inv + c.adj + c.cool;
  const compOf = (i, wet) => { const c = W.cyl[i]; let p = 14.3 * Math.exp(-0.75 * area(c, wet) ** 2) * (wet ? 1.04 : 1); if (W.f === "cam") p *= 0.8; return p; };
  const ldOf = (i) => { const r = area(W.cyl[i], false); return 100 * r * r / (1 + r * r); };
  /* ---- 3D ---- */
  const E = engine4(X, {}); X.add(E.g, EX, EY, 0);
  const fl = []; for (const x of [-1.6, 1.6]) for (const z of [-1.25, 1.25]) fl.push([new T.BoxGeometry(0.16, EY - 0.1, 0.16), M4(x, (EY - 0.1) / 2, z)]);
  for (const z of [-1.25, 1.25]) fl.push([new T.BoxGeometry(3.5, 0.14, 0.14), M4(0, EY - 0.2, z)], [new T.BoxGeometry(0.5, 0.12, 0.26), M4(0, EY - 0.2, z * 0.92)]);
  const fr = new T.Mesh(mergeG(fl), X.mat("#1e3a8a", { m: 0.4, r: 0.5 }));
  X.add(fr, EX, 0, 0); X.tag(fr, "Хөдөлгүүрийн тулгуур (оношилгооны стенд)");
  const [rcv, rc] = canvas(64, 256); rc.fillStyle = "#4b5563"; rc.fillRect(0, 0, 64, 256); rc.fillStyle = "#9ca3af"; for (let y = 0; y < 256; y += 5) rc.fillRect(0, y, 64, 2);
  const rad = X.add(new T.Mesh(new T.BoxGeometry(0.3, 3.0, 3.2), own(X, "#ffffff", { m: 0.5, r: 0.5, map: ctex(rcv) })), EX - 4.2, 2.0, 0); X.tag(rad, "Радиатор — хөргөлтийн шингэнд бөмбөлөг гарвал жийрэг цоорсон");
  const radCap = X.add(X.cyl(0.14, 0.14, 0.12, "#e5e7eb", { m: 0.6, r: 0.3 }), EX - 4.2, 3.5, 0.9);
  X.add(new T.Mesh(tubeG([[EX - 4.05, 3.1, 0.6], [EX - 3.4, 3.3, 0.4], [EX - 2.6, EY + 2.6, 0.2], [EX - 2.25, EY + 2.5, 0]], 0.1, 24, 8), X.mat("#111827", { r: 0.8 })));
  const tail = [5.8, 0.75, -1.4];
  X.add(new T.Mesh(tubeG([[EX + 2.6, EY - 1.9, -1.4], [EX + 3.4, 1.0, -1.4], [3.8, 0.75, -1.4], [tail[0], tail[1], tail[2]]], 0.16, 30, 10), X.mat("#78716c", { m: 0.6, r: 0.5 })));
  const thrP = [EX + 2.65, EY + 1.5, 2.05], oilP = [EX - 1.0, EY + HTOP + 0.6, 0.42], radP = [EX - 4.2, 3.6, 0.9];
  const plugP = (i) => [EX + CXS[i], EY + HTOP + 0.85, 0];
  // багажны тэрэг: компрессометр, leak-down, вакуум, 5 хийн анализатор
  const cart = new T.Group(); X.add(cart, 3.4, 0, 1.9, -0.15); cart.add(X.rbox(4.6, 1.1, 1.4, 0.06, "#334155", { r: 0.5 }));
  X.tag(cart, "Оношилгооны багажны тэрэг");
  const gC = gauge(X, { r: 0.42, max: 20, unit: "бар", sub: "компресс", zones: [[0, 10, "#ef4444"], [12, 20, "#22c55e"]] }); gC.g.position.set(-1.7, 1.75, 0.3); gC.g.rotation.x = -0.35; cart.add(gC.g); X.tag(gC.g, "Компрессометр (0–20 бар) — свечний нүхэнд шурагдана");
  const ld = new T.Group(); ld.position.set(-0.55, 1.1, 0.1); cart.add(ld); ld.add(X.rbox(1.1, 0.7, 0.5, 0.05, "#f59e0b", { r: 0.5 }));
  const gS = gauge(X, { r: 0.24, max: 10, unit: "бар", sub: "оролт" }), gL = gauge(X, { r: 0.24, max: 100, unit: "%", sub: "алдагдал", zones: [[0, 10, "#22c55e"], [20, 100, "#ef4444"]], step: 20 });
  gS.g.position.set(-0.27, 0.36, 0.26); gL.g.position.set(0.27, 0.36, 0.26); ld.add(gS.g, gL.g); X.tag(ld, "Алдагдлын шалгагч (leak-down): 7 бар, калибровкласан хошуу Ø 1.0 мм");
  const gV = gauge(X, { r: 0.38, max: 100, unit: "кПа", sub: "вакуум", zones: [[57, 72, "#22c55e"]] }); gV.g.position.set(0.55, 1.65, 0.3); gV.g.rotation.x = -0.3; cart.add(gV.g); X.tag(gV.g, "Вакуум хэмжигч (оролтын коллектор): 57–72 кПа ≈ 17–21 inHg хэвийн");
  const ana = X.device({ w: 1.6, h: 1.1, d: 0.8, color: "#e2e8f0", screen: { w: 1.36, h: 0.78, y: 0.6, px: 560, bg: "#081018" }, label: "5 ХИЙ" }); ana.g.position.set(1.7, 1.1, 0); cart.add(ana.g); X.tag(ana.g, "5 хийн анализатор (NDIR: CO, HC, CO₂; цахилгаан химийн: O₂, NOx)");
  const vmon = X.screen(1.5, 0.62, { px: 520, bg: "#0b1220" }); vmon.mesh.position.set(0.55, 0.62, 0.72); cart.add(vmon.mesh);
  const hoseM = X.mat("#111827", { r: 0.7 });
  X.add(new T.Mesh(tubeG([[3.4 + 0.6, 1.4, 2.0], [2.2, 1.2, 2.6], [EX + 1.6, EY + 0.4, 2.8], [EX + 1.2, EY + 1.6, 2.4]], 0.04, 40, 6), hoseM));
  X.add(new T.Mesh(tubeG([[3.4 + 1.7, 1.2, 1.8], [5.6, 0.4, 0.6], [6.4, 0.5, -0.8], [tail[0] + 0.1, tail[1], tail[2]]], 0.035, 40, 6), X.mat("#475569", { r: 0.6 })));
  let hose = null;
  function setHose() { kill(hose); hose = null; const i = +P.cyl - 1, a = plugP(i), src = st.tool === "ld" ? [2.9, 1.5, 2.0] : [1.7, 1.75, 2.15]; hose = new T.Mesh(tubeG([src, [src[0] - 1.2, 2.4, 2.3], [a[0] + 0.3, a[1] + 1.1, 1.2], a], 0.035, 40, 6), X.mat("#7c2d12", { r: 0.6 })); X.add(hose); hose.visible = !!st.tool; }
  const leak = emitter(X, isLow() ? 160 : 420, { c: "#f1f5f9", size: 0.1, op: 0.75, life: 0.9, seed: 3 }), smoke = emitter(X, isLow() ? 140 : 360, { c: "#9ca3af", size: 0.22, op: 0.35, life: 2.2, buoy: 0.25, seed: 5 });
  X.add(leak.pts); X.add(smoke.pts);
  X.label("Радиатор", [EX - 4.2, 4.0, 0]); X.label("Яндан", [tail[0], tail[1] + 0.6, tail[2]]); const lbl = X.label("", [EX, EY + 5.0, 0], { cls: "big" });

  /* ---- төлөв ---- */
  // вакуумын бичлэг: VFS = 120 Гц тогтмол дээжлэлт (800 эрг/минд хэмнэлтэй уналт ≈ 6.7 Гц — алиасинггүй), 360 дээж = сүүлийн 3 с
  const VFS = 120, VB = new Float32Array(360); let vbi = 0, vbAcc = 0;
  const st = { eng: "off", tool: null, t: 0, ph: 0, puff: 0, pc: 0, wet: false, vac: 0, vt: 0, snap: 0, gas: null, gasT: 0, gasCur: null, lis: null, used: new Set(), log: [] };
  const g10 = gate(10), rpm = () => st.eng === "idle" ? 800 : st.eng === "fast" ? 2500 : st.eng === "crank" ? 250 : st.eng === "snap" ? 2500 : 0;
  function vacMean() { const f = W.f; return f === "vac" ? 43 : f === "cam" ? 41 : f === "gask" ? 52 : f === "ring" ? 56 : f === "exv" || f === "inv" ? 59 : 64; }
  function vacDip() { const f = W.f; return f === "exv" ? 10 * W.s : f === "inv" ? 9 * W.s : f === "gask" ? 18 * W.s : 0; }
  function gasOf(fast) {
    const f = W.f, s = W.s, base = { lb: 1, mf: fast ? 0.002 : 0.004, hb: fast ? 0.006 : 0.010 };
    if (f === "ring") { base.mf = fast ? 0.01 : 0.02; base.hb += 0.006; }
    if (f === "exv") base.mf = (fast ? 0.08 : 0.18) * s; if (f === "inv") base.mf = (fast ? 0.06 : 0.14) * s; if (f === "gask") base.mf = (fast ? 0.1 : 0.22) * s;
    if (f === "cam") { base.mf = fast ? 0.01 : 0.03; base.hb += 0.004; }
    base.lb = 1 - 0.6 * base.mf; if (f === "vac") { base.lb = fast ? 1.03 : 1.12; base.mf = fast ? 0.005 : 0.04; }
    const nox = (fast ? 650 : 120) * Math.exp(-(((base.lb - 1.05) / 0.12) ** 2)) / Math.exp(-((0.05 / 0.12) ** 2)) * (1 - 1.5 * base.mf) * (f === "cam" ? 0.7 : 1);
    const N = W.noise, g = gas5(base.lb + N.g() * 0.004, base.mf, base.hb * (1 + N.g() * 0.05), Math.max(5, nox * (1 + N.g() * 0.05)));
    g.CO = Math.max(0, +(g.CO + N.g() * 0.01).toFixed(2)); g.CO2 = +g.CO2.toFixed(2); g.O2 = Math.max(0, +(g.O2 + N.g() * 0.02).toFixed(2)); g.HC = Math.round(g.HC); g.NOx = Math.round(g.NOx); g.lam = +brett(g).toFixed(3);
    return g;
  }
  const use = (k) => { st.used.add(k); };
  function engMode(m) { st.eng = m; st.t = 0; }
  function comp() {
    if (st.eng === "crank") return; const i = +P.cyl - 1; st.tool = "comp"; setHose(); engMode("crank"); st.puff = 0; st.pc = compOf(i, !!P.oil) * (1 + W.noise.g() * 0.012); st.wet = !!P.oil; gC.set(0);
    use(`comp${i}${P.oil ? "w" : ""}`); X.note(`Цил. ${i + 1}: асаалт ба түлшийг салгаж, хурдасгуурыг бүрэн дарж ${P.oil ? "(1 халбага тос хийсэн) " : ""}4–6 удаа эргүүлнэ`);
  }
  function compDone() {
    const i = +P.cyl - 1, v = +st.pc.toFixed(1); engMode("off");
    X.row([st.wet ? "Компресс (тостой)" : "Компресс (хуурай)", `Цил. ${i + 1}`, `${v} бар`, v >= 12 ? "хэвийн (12–14 бар)" : v >= 10 ? "доод хязгаарт" : "бага"]);
    (st.wet ? cW : cD)[i] = v; X.step(st.wet ? 1 : 0); if (P.cv === "comp") bars();
  }
  const cD = [null, null, null, null], cW = [null, null, null, null], cL = [null, null, null, null];
  function relComp() { const v = [0, 1, 2, 3].map((i) => compOf(i, false)), mx = Math.max(...v), r = v.map((p) => Math.round(100 * p / mx * (1 + W.noise.g() * 0.01)));
    X.row(["Харьцангуй компресс (стартерын гүйдэл)", "1 / 2 / 3 / 4", r.map((q) => q + " %").join(" / "), Math.min(...r) < 85 ? "сул цилиндр байна" : "жигд"]); use("rel"); X.step(2);
    if (P.cv === "rel" || P.cv === "comp") X.bars(r.map((q, i) => [`Цил. ${i + 1}`, q, q < 85 ? "#ef4444" : "#16a34a"])); engMode("crank"); st.puff = 99; }
  function leakDown() {
    const i = +P.cyl - 1; st.tool = "ld"; setHose(); engMode("off"); const v = +(ldOf(i) * (1 + W.noise.g() * 0.03)).toFixed(0); cL[i] = v; st.lis = { i, v, t: 0 };
    gS.set(7); gL.set(v); X.row(["Алдагдлын сорил (7 бар, ДҮЦ)", `Цил. ${i + 1}`, `${v} %`, v <= 10 ? "сайн (< 10 %)" : v <= 20 ? "дунд (10–20 %)" : "муу (> 20 %) — хаана гарч байгааг чагна"]);
    use(`ld${i}`); X.step(3); if (P.cv === "ld") bars(); X.note(`Цил. ${i + 1}-ийг шахалтын ДҮЦ-д тавьж 7 бар агаар өглөө — «Чагнах»-аар гарц хайна`);
  }
  function listen() {
    if (!st.lis) return X.note("Эхлээд алдагдлын сорил хийнэ (цилиндрт агаар өгнө)", true);
    const c = W.cyl[st.lis.i], r = area(c, false), wh = P.where, part = { oil: c.ring, thr: c.inv, tail: c.exv, rad: c.cool, adj: c.adj }[wh], q = st.lis.v * part / Math.max(1e-6, r);
    const lvl = q > 18 ? "хүчтэй исгэрэх чимээ" : q > 7 ? "тод исгэрэх чимээ" : q > 2.5 ? "сул исгэрэх чимээ" : "чимээгүй";
    const at = wh === "oil" ? oilP : wh === "thr" ? thrP : wh === "tail" ? tail : wh === "rad" ? radP : plugP(Math.min(3, st.lis.i + (st.lis.i < 3 ? 1 : -1)));
    leak.at[0] = at[0]; leak.at[1] = at[1] + 0.1; leak.at[2] = at[2]; leak.dir[0] = wh === "tail" ? 1 : 0; leak.dir[1] = wh === "tail" ? 0.2 : 1; leak.dir[2] = 0; leak.sp = 0.6 + q * 0.06; leak.on = clamp(q / 20, 0, 1);
    leak.pf.mat.color.copy(X.col(wh === "rad" ? "#7dd3fc" : "#f1f5f9")); st.lis.t = 4;
    X.row(["Чагнах", WH.find((w) => w[0] === wh)[1], lvl, `Цил. ${st.lis.i + 1}, алдагдал ${st.lis.v} %`]); use(`lis${wh}`); X.step(3);
  }
  function vacuum() { st.tool = "vac"; engMode("idle"); st.vt = 0; st.vmin = 99; st.vmax = 0; st.vsum = 0; st.vn = 0; use("vac"); X.note("Хөдөлгүүр сул ажиллагаанд (800 эрг/мин): зүүний хөдөлгөөнийг 3 секунд ажиглана"); }
  function snapT() { if (st.eng !== "idle") { engMode("idle"); } st.snap = 0.001; st.smin = 99; st.smax = 0; use("snap"); }
  function gasT() { st.tool = "gas"; const fast = P.rpm === "fast"; engMode(fast ? "fast" : "idle"); st.gas = gasOf(fast); st.gasT = 0; st.gasCur = { CO: 0, HC: 0, CO2: 0, O2: 20.9, NOx: 0 }; use(`gas${fast ? "F" : "I"}`); X.step(5); }
  function gasDone() {
    const g = st.gas; X.row([`5 хий (${P.rpm === "fast" ? "2500" : "800"} эрг/мин)`, "катализаторын өмнө", `CO ${g.CO.toFixed(2)} % · HC ${g.HC} ppm · CO₂ ${g.CO2.toFixed(1)} % · O₂ ${g.O2.toFixed(2)} % · NOx ${g.NOx} ppm`, `λ = ${g.lam.toFixed(3)} (Бретшнайдер)`]);
    st.gas = null;
  }
  function bars() {
    if (P.cv === "ld") { X.bars(cL.map((v, i) => [`Цил. ${i + 1}`, v ?? 0, v == null ? "#cbd5e1" : v > 20 ? "#ef4444" : v > 10 ? "#f59e0b" : "#16a34a"])); return; }
    if (P.cv === "vac") { X.bars(null); const a = []; for (let j = 0; j < VB.length; j++) a.push([+(j / VFS).toFixed(3), VB[(vbi + j) % VB.length]]); X.plotSet(0, a); return; }
    X.bars([0, 1, 2, 3].flatMap((i) => [[`${i + 1} хуурай`, cD[i] ?? 0, cD[i] == null ? "#cbd5e1" : cD[i] < 10 ? "#ef4444" : "#2563eb"], [`${i + 1} тостой`, cW[i] ?? 0, cW[i] == null ? "#e2e8f0" : "#7c3aed"]]));
  }
  function setChart() {
    if (P.cv === "vac") chart(X, { x: "t, с (сүүлийн 3 с)", y: "Вакуум, кПа", series: [{ n: "Вакуум", c: "#2563eb" }], yr: [0, 90], lines: [{ y: 57, n: "57 кПа", c: "#16a34a" }] });
    else chart(X, { x: P.cv === "ld" ? "Цилиндр" : "Цилиндр (хуурай / тостой)", y: P.cv === "ld" ? "Алдагдал, %" : "Компресс, бар", series: [{ n: "" }], yr: P.cv === "ld" ? [0, 100] : [0, 16], lines: P.cv === "ld" ? [{ y: 20, n: "20 %", c: "#ef4444" }] : [{ y: 12, n: "12 бар", c: "#16a34a" }] });
    bars();
  }
  function diagnose() {
    const t = W.f, okT = P.dx === t, cs = !["ok", "vac", "cam"].includes(t), okC = !cs || +P.dxc - 1 === W.k, n = st.used.size;
    const sc = (okT ? 60 : 0) + (okT && okC ? 25 : 0) + Math.max(0, 15 - 2 * Math.max(0, n - 7));
    const name = FT.find((q) => q[0] === t)[1], where = cs ? (t === "gask" ? ` (цил. ${W.k + 1}–${W.k + 2})` : ` (цил. ${W.k + 1})`) : "";
    const ev = { ok: "компресс 12–14 бар жигд, алдагдал < 10 %, вакуум 60–68 кПа тогтвортой, CO ≈ 0, HC бага, λ ≈ 1", ring: "компресс бага ба тос хийхэд ихээхэн өсөх, алдагдлын агаар тосны амсраас гарах, вакуум бага зэрэг доогуур, огцом хурдасгахад өсөлт сул",
      exv: "компресс бага, тос хийхэд бараг өсөхгүй, агаар яндангаас гарах, вакуумын зүү тогтмол хэмнэлээр унах, HC ба O₂ өндөр (шатаагүй хольц), CO өсөх (λ-зонд баяжуулна)", inv: "компресс бага, тос нөлөөгүй, агаар дроссель хаалтаас гарах, вакуумын зүү тогтмол унах, HC ба O₂ өндөр",
      gask: "хөрш хоёр цилиндрийн компресс бага, агаар хөрш свечний нүх ба радиатороос (бөмбөлөг) гарах, вакуумын зүү хүчтэй хэлбэлзэх", vac: "компресс ба алдагдал хэвийн, вакуум сул ажиллагаанд тогтвортой бага, сул ажиллагаанд λ > 1 (O₂ өндөр), 2500 эрг/минд хэвийн болох",
      cam: "бүх цилиндрийн компресс жигд бага, алдагдал хэвийн, вакуум тогтвортой бага, NOx буурах" }[t];
    X.result(`<b>Онош: ${okT && okC ? "зөв ✓" : okT ? "төрөл зөв, цилиндр буруу" : "буруу ✗"}</b> — бодит гэмтэл: <b>${name}${where}</b>. Шинж: ${ev}. Хэрэглэсэн сорил: ${n}. <b>Оноо: ${sc}/100.</b>`);
    X.step(6);
  }
  function drawVac() {
    vmon.set((c, Wd, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, Wd, H); txt(c, "Вакуум, кПа", 12, 18, { f: F(17, 800), c: "#93c5fd" }); txt(c, `${nf(gV.v, 0)} кПа ≈ ${nf(gV.v * 0.2953, 1)} inHg`, Wd - 12, 18, { f: F(17, 700), c: "#e2e8f0", a: "right" });
      c.strokeStyle = "#1e293b"; c.lineWidth = 1; for (let v = 0; v <= 80; v += 20) { const y = H - 8 - v / 90 * (H - 40); c.beginPath(); c.moveTo(8, y); c.lineTo(Wd - 8, y); c.stroke(); }
      c.strokeStyle = "#38bdf8"; c.lineWidth = 3; c.beginPath(); for (let j = 0; j < VB.length; j++) { const x = 8 + j / (VB.length - 1) * (Wd - 16), y = H - 8 - VB[(vbi + j) % VB.length] / 90 * (H - 40); j ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    });
  }
  function drawAna() {
    const g = st.gasCur;
    ana.scr.set((c, Wd, H) => {
      c.fillStyle = "#081018"; c.fillRect(0, 0, Wd, H);
      txt(c, st.gas ? "ШИНЖИЛЖ БАЙНА…" : g ? "ТОГТВОРЖСОН" : "СОРЬЦ ОРУУЛНА УУ", 16, 24, { f: F(20, 800), c: st.gas ? "#fbbf24" : "#7dffb2" });
      const L = [["CO", g ? g.CO.toFixed(2) : "—", "%"], ["HC", g ? Math.round(g.HC) : "—", "ppm"], ["CO₂", g ? g.CO2.toFixed(1) : "—", "%"], ["O₂", g ? g.O2.toFixed(2) : "—", "%"], ["NOx", g ? Math.round(g.NOx) : "—", "ppm"], ["λ", g && g.CO2 > 1 ? brett(g).toFixed(3) : "—", ""]];
      L.forEach(([n, v, u], k) => { const x = 20 + (k % 2) * (Wd / 2), y = 70 + Math.floor(k / 2) * 52; txt(c, n, x, y, { f: F(22, 700), c: "#94a3b8" }); txt(c, `${v} ${u}`, x + Wd / 2 - 40, y, { f: F(28, 800), c: "#e2e8f0", a: "right" }); });
    });
  }
  const I = {
    title: "Хөдөлгүүрийн механик оношилгоо: компресс, алдагдлын сорил, вакуум, яндангийн 5 хий",
    goal: "Нуугдмал гэмтэлтэй хөдөлгүүр дээр цилиндрийн <b>компресс</b> (хуурай, тостой), <b>харьцангуй компресс</b>, <b>алдагдлын сорил</b> (leak-down) ба агаар гарах газрыг чагнах, оролтын <b>вакуумын зүүний хэв шинж</b>, яндангийн <b>5 хийн шинжилгээ</b> (Бретшнайдерийн λ)-ээр цагираг, хавхлага, жийрэг, агаар соролт, цагийн фазын гэмтлийг ялгаж <b>онош</b> тогтоох (цөөн сорилоор — их оноо).",
    kit: ["Компрессометр 0–20 бар (свечний нүхний холбогч)", "Алдагдлын шалгагч (7 бар, калибровкласан хошуу Ø 1.0 мм)", "Вакуум хэмжигч 0–100 кПа", "5 хийн анализатор (CO, HC, CO₂, O₂, NOx)", "Тосны түрхэгч (нойтон сорил), чагнуур", "Агаарын компрессор"],
    theory: "<p><b>Компресс:</b> p ≈ p<sub>0</sub>·ε<sup>n</sup> (эргүүлэх үеийн n ≈ 1.1–1.2): ε = 10.5 → 12–14 бар; цилиндр хоорондын зөрүү ≤ 10–15 %. <b>Нойтон сорил:</b> цилиндрт тос хийхэд цагирагны завсар битүүрнэ — их өсвөл цагираг, бараг өсөхгүй бол хавхлага/жийрэг. Хөрш хоёр цилиндр хоёулаа бага — жийрэг.</p>" +
      "<p><b>Алдагдлын сорил:</b> p<sub>s</sub> = 7 бар-ыг калибровкласан хошуу A<sub>0</sub>-оор өгөхөд цилиндрийн даралт p<sub>c</sub>; хоёр хошуу цуваа: (p<sub>s</sub> − p<sub>c</sub>)/p<sub>c</sub> ≈ (A<sub>L</sub>/A<sub>0</sub>)² → алдагдал % = 100·r²/(1 + r²), r = ΣA<sub>i</sub>/A<sub>0</sub>. &lt; 10 % сайн, 10–20 % дунд, &gt; 20 % муу. Гарц: картер (цагираг), яндан (яндангийн хавхлага), дроссель (оролтын хавхлага), радиатор/хөрш цилиндр (жийрэг).</p>" +
      "<p><b>Вакуум (сул ажиллагаа):</b> 57–72 кПа (17–21 inHg) тогтвортой — хэвийн; тогтвортой бага — агаар соролт, хожуу фаз; хэмнэлтэй унах — тухайн цилиндрийн хавхлага; хүчтэй хэлбэлзэл — хөрш цилиндрийн жийрэг; огцом хурдасгаад суллахад өсөлт сул — цагираг.</p>" +
      "<p><b>5 хий ба λ:</b> элементийн баланс (C, H, O, N) ба усан хийн тэнцвэр K = [CO][H₂O]/([CO₂][H₂]) = 3.5. Бретшнайдер: λ = {[CO₂] + [CO]/2 + [O₂] + (H<sub>cv</sub>/4·3.5/(3.5 + [CO]/[CO₂]) − O<sub>cv</sub>/2)([CO₂] + [CO])} / {(1 + H<sub>cv</sub>/4 − O<sub>cv</sub>/2)([CO₂] + [CO] + 6[HC])}, H<sub>cv</sub> = 1.7261, O<sub>cv</sub> = 0.0175. Тасалдал (misfire): HC ба O₂ огцом өсөж, λ-зонд хольцыг баяжуулдаг тул CO ч өснө.</p><p>Тоон хязгаарууд — сургалтын утга.</p>",
    safety: "Компресс хэмжихдээ асаалт, түлшний шахуургыг салгана (оч, түлш цацагдахгүй); эргэх тууз, сэнснээс хол; алдагдлын сорилд тахир гол эргэж болох тул түлхүүрийг шкив дээр орхихгүй; радиаторын тагийг халуун үед нээхгүй; яндангийн хийг гадагш соруулна (CO).",
    steps: ["Цилиндр бүрийн хуурай компрессыг хэмжих", "Бага гарсан цилиндрт тос хийж дахин хэмжих", "Харьцангуй компрессоор жигд байдлыг шалгах", "Алдагдлын сорил хийж агаар гарах газрыг чагнах", "Сул ажиллагааны вакуум ба огцом хурдасгах сорил", "800 ба 2500 эрг/минд 5 хий шинжлэх", "Онош тогтоож батлах"],
    params: [
      { k: "cyl", n: "Цилиндр №", min: 1, max: 4, step: 1, v: 1 },
      { k: "oil", n: "Цилиндрт тос хийсэн (нойтон сорил)", bool: true, v: false },
      { k: "where", n: "Чагнах цэг", opts: WH, v: "oil" },
      { k: "rpm", n: "Хий шинжлэх горим", opts: [["idle", "Сул ажиллагаа 800 эрг/мин"], ["fast", "2500 эрг/мин"]], v: "idle" },
      { k: "cv", n: "График", opts: [["comp", "Компресс (хуурай / тостой)"], ["ld", "Алдагдал % цилиндрээр"], ["vac", "Вакуумын бичлэг"]], v: "comp" },
      { k: "dx", n: "Онош", opts: FT, v: "ok" },
      { k: "dxc", n: "Гэмтэлтэй цилиндр (жийрэгт — эхнийх)", min: 1, max: 4, step: 1, v: 1 },
    ],
    actions: [{ k: "comp", n: "Компресс хэмжих", pri: true, icon: "timer" }, { k: "rel", n: "Харьцангуй компресс", icon: "bolt" }, { k: "ld", n: "Алдагдлын сорил (leak-down)", icon: "drop" }, { k: "lis", n: "Чагнах", icon: "search" },
      { k: "vac", n: "Вакуум хэмжих (сул ажиллагаа)", icon: "eye" }, { k: "snap", n: "Хурдасгуурыг огцом дарж суллах", icon: "zap" }, { k: "gas", n: "Хий шинжлэх", icon: "fire" }, { k: "dx", n: "Онош батлах", icon: "check" }, { k: "new", n: "Шинэ хөдөлгүүр (өөр гэмтэл)", icon: "shuffle" }],
    chart: { x: "Цилиндр", y: "Компресс, бар", type: "line", series: [{ n: "" }], yr: [0, 16] },
    cols: ["Сорил", "Цилиндр / нөхцөл", "Заалт", "Тайлбар"],
    view: { pos: [1.4, 6.4, 15.5], target: [0.6, 2.6, 0] },
    reset() {
      W = gen(); Object.assign(st, { eng: "off", tool: null, t: 0, ph: 0, puff: 0, pc: 0, wet: false, snap: 0, gas: null, gasCur: null, lis: null, used: new Set() }); cD.fill(null); cW.fill(null); cL.fill(null); VB.fill(0);
      leak.on = 0; smoke.on = 0; gC.set(0); gS.set(0); gL.set(0); gV.set(0); setHose(); X.result(null); setChart(); drawAna(); drawVac();
    },
    onParam(k) { if (k === "cyl" && st.tool) setHose(); if (k === "cv") setChart(); },
    onAction(k) {
      if (k === "comp") comp(); else if (k === "rel") relComp(); else if (k === "ld") leakDown(); else if (k === "lis") listen(); else if (k === "vac") vacuum(); else if (k === "snap") snapT(); else if (k === "gas") gasT(); else if (k === "dx") diagnose();
      else if (k === "new") { seed = newSeed(); I.reset(); X.clearRows(); X.note("Шинэ хөдөлгүүр: нуугдмал гэмтэл солигдлоо"); }
    },
    tick(dt, t) {
      dt = Math.min(dt, 0.05); st.t += dt; const n = rpm();
      if (n) { st.ph += n / 60 * TAU * dt * (st.eng === "crank" ? 1 : 0.05); E.setCrank(st.ph); }
      const rough = W.f === "exv" || W.f === "inv" || W.f === "gask" ? 1 : 0;
      E.g.position.y = EY + (n > 0 && st.eng !== "crank" ? 0.004 * Math.sin(t * 83) + rough * 0.012 * Math.max(0, Math.sin(t * 21)) ** 8 : 0);
      if (st.eng === "crank" && st.puff < 99) {   // компрессын зүү алхмаар өсөх (эргэлт тутамд нэг шахалт)
        const k = Math.floor(st.t / 0.48); if (k > st.puff && k <= 6) { st.puff = k; gC.set(st.pc * (1 - 0.45 ** k)); } if (st.t > 3.2) { st.puff = 99; compDone(); }
      } else if (st.eng === "crank" && st.t > 1.6) engMode("off");
      // вакуумын зүү: дундаж + хэмнэлтэй уналт (гэмтэлтэй цилиндрийн оролтын такт) + огцом хурдасгалт; 1-р эрэмбийн хоцрогдол τ = 35 мс.
      // Кадрын хурдаас хамаарахгүй: 1/VFS алхмаар дэд алхамчилж, VFS Гц-ээр VB-д бичнэ
      const run = st.eng === "idle" || st.eng === "fast" || st.eng === "snap", vm = run ? (st.eng === "fast" ? vacMean() + 5 : vacMean()) : 0, dip = run ? vacDip() : 0, ks = W.ks;
      const snap0 = st.snap > 0 && run ? st.snap : 0, rec = st.tool === "vac" && st.eng === "idle";
      const ns = Math.max(1, Math.ceil(dt * VFS - 1e-9)), hs = dt / ns, kf = 1 - Math.exp(-hs / 0.035);
      let vv = gV.v;
      for (let i = 1; i <= ns; i++) {
        let target = 0;
        if (run) {
          const tt = st.t - dt + i * hs, cyc = (tt * n / 120) % 1;
          target = vm + W.noise.g() * 0.6;
          if (dip) for (const k of ks) { const a = FO[k] / 4, u = ((cyc - a) % 1 + 1) % 1; if (u < 0.25) target -= dip * Math.sin(Math.PI * u / 0.25) ** 2; }
          if (snap0) { const s = snap0 + i * hs; target = s < 0.45 ? lerp(vm, 4, ease(s / 0.25)) : vm + (W.f === "ring" ? 3 : 13) * Math.exp(-(s - 0.45) / 0.35) * (s > 0.45 ? 1 : 0); }
        }
        vv += (target - vv) * kf;
        if (snap0) { st.smin = Math.min(st.smin, vv); st.smax = Math.max(st.smax, vv); }
        if (rec) { st.vmin = Math.min(st.vmin, vv); st.vmax = Math.max(st.vmax, vv); st.vsum += vv; st.vn++; }
        vbAcc += hs; if (vbAcc >= 1 / VFS - 1e-9) { vbAcc -= 1 / VFS; VB[vbi] = vv; vbi = (vbi + 1) % VB.length; }
      }
      gV.set(vv);
      if (snap0) { st.snap += dt;
        if (st.snap > 2.2) { st.snap = 0; X.row(["Огцом хурдасгах", "800 → 4000 → 800", `min ${nf(st.smin, 0)} / max ${nf(st.smax, 0)} кПа`, st.smax - vacMean() > 7 ? "өсөлт сайн — цагираг битүү" : "өсөлт сул — цагираг элэгдэл байж болзошгүй"]); X.step(4); } }
      if (rec) { st.vt += dt;
        if (st.vt > 3 && st.vt < 99) { st.vt = 99; const av = st.vsum / st.vn, sw = st.vmax - st.vmin; X.row(["Вакуум (сул ажиллагаа)", "800 эрг/мин", `${nf(av, 0)} кПа (${nf(st.vmin, 0)}–${nf(st.vmax, 0)})`, sw > 9 ? "хүчтэй хэлбэлзэлтэй" : sw > 4 ? "хэмнэлтэй унадаг" : av < 52 ? "тогтвортой, бага" : "тогтвортой, хэвийн"]); X.step(4); if (P.cv === "vac") bars(); } }
      // хий шинжлэх: T90 ≈ 3 с
      if (st.gas) { st.gasT += dt; const k = 1 - Math.exp(-dt / 1.1); for (let j = 0; j < 5; j++) { const q = GQ[j]; st.gasCur[q] += (st.gas[q] - st.gasCur[q]) * k; } if (st.gasT > 5) { Object.assign(st.gasCur, st.gas); gasDone(); } }
      if (st.lis) { st.lis.t -= dt; if (st.lis.t <= 0) leak.on = 0; }
      smoke.at[0] = tail[0] + 0.1; smoke.at[1] = tail[1]; smoke.at[2] = tail[2]; smoke.dir[0] = 1; smoke.dir[1] = 0.15; smoke.sp = n > 0 && st.eng !== "crank" ? 0.6 + n / 2000 : 0; smoke.on = st.eng === "idle" || st.eng === "fast" || st.eng === "snap" ? 0.5 + (st.eng === "fast" ? 0.4 : 0) : 0;
      smoke.pf.mat.opacity = W.f === "gask" ? 0.6 : 0.3;
      leak.upd(dt); smoke.upd(dt); E.exhM.emissiveIntensity = n > 0 && st.eng !== "crank" ? (st.eng === "fast" ? 0.5 : 0.15) : 0;
      if (g10(dt)) {
        drawVac(); if (st.gas) drawAna(); else if (st.gasCur && !st.gasDrawn) { drawAna(); st.gasDrawn = true; }
        setL(lbl, st.eng === "crank" ? "Эргүүлж байна (асаалтгүй)" : st.eng === "idle" ? "Сул ажиллагаа 800 эрг/мин" : st.eng === "fast" ? "2500 эрг/мин" : "Зогссон");
      }
      if (st.gas) st.gasDrawn = false;
      if (st.eng === "idle" && !st.gas && !st.snap && st.t > (st.tool === "vac" ? 14 : 6)) engMode("off");
      if (st.eng === "fast" && !st.gas && st.t > 6) engMode("off");
    },
    read() {
      return [["Хөдөлгүүр", st.eng === "off" ? "зогссон" : `${rpm()} эрг/мин`], ["Компресс (хуурай)", cD.map((v) => v ?? "—").join(" / "), "бар"], ["Компресс (тостой)", cW.map((v) => v ?? "—").join(" / "), "бар"], ["Алдагдал", cL.map((v) => v ?? "—").join(" / "), "%"],
        ["Вакуум", `${nf(gV.v, 0)} кПа ≈ ${nf(gV.v * 0.2953, 1)} inHg`], ["Хэрэглэсэн сорил", String(st.used.size)], ["Анализатор λ", st.gasCur && st.gasCur.CO2 > 1 ? brett(st.gasCur).toFixed(3) : "—"]];
    },
    busy: () => st.eng !== "off" || !!st.gas,
    snap: () => ({ seed, cD, cW, cL, used: [...st.used] }),
    load(s) { if (!s) return; if (s.seed >>> 0 && s.seed >>> 0 !== seed) { seed = s.seed >>> 0; W = gen(); } ["cD", "cW", "cL"].forEach((k, j) => { const a = [cD, cW, cL][j]; if (Array.isArray(s[k])) for (let i = 0; i < 4; i++) a[i] = s[k][i] == null ? null : +s[k][i]; }); st.used = new Set(Array.isArray(s.used) ? s.used.map(String) : []); bars(); },
    dispose() { kill(hose); },
  };
  shadow(E.g); return I;
};

/* ======================= heat — оптик цилиндр: дөлийн T, NO, дулааны баланс ======================= */
// JANAF-аас хялбарчилсан мэдрэмж энтальпи h_s(T) = h(T) − h(298), кДж/моль (шугаман интерполяц); Δh_f — кДж/моль
const TT = [298, 500, 1000, 1500, 2000, 2500, 3000, 3500];
const HS = { CO2: [0, 8.31, 33.40, 61.71, 91.44, 121.93, 152.85, 184.0], H2O: [0, 6.92, 26.00, 48.15, 72.69, 98.97, 126.55, 154.8], N2: [0, 5.91, 21.46, 38.40, 56.14, 74.31, 92.71, 111.3],
  O2: [0, 6.09, 22.71, 40.61, 59.18, 78.36, 98.01, 118.0], CO: [0, 5.93, 21.69, 38.85, 56.74, 74.99, 93.50, 112.2], H2: [0, 5.88, 20.68, 36.29, 52.95, 70.55, 88.74, 107.4] };
const HFO = { CO2: -393.52, H2O: -241.83, CO: -110.53 };
const hsT = (a, T) => { if (T <= 298) return 0; let i = 1; while (i < 7 && T > TT[i]) i++; return a[i - 1] + (a[i] - a[i - 1]) * (T - TT[i - 1]) / (TT[i] - TT[i - 1]); };
// түлш CH₁.₇₂₆O₀.₀₁₈ (1 моль C): Δh_f-ийг H_u = 43.5 МДж/кг-тай нийцүүлэв
const MFU = 12.011 + HCV * 1.008 + OCV * 15.999, HFF = HFO.CO2 + HCV / 2 * HFO.H2O + LHV / 1e6 * MFU;
const SP = { CO2: 0, CO: 0, H2O: 0, H2: 0, O2: 0, N2: 0, D: 0 };
// prod(λ, dil, T, p атм, diss) — 1 моль C-д ногдох бүтээгдэхүүн (моль): diss = false — бүрэн шаталт (λ < 1 үед усан хийн тэнцвэр K = 3.5);
//   true — CO₂ ⇌ CO + ½O₂ (K₁), H₂O ⇌ H₂ + ½O₂ (K₂) тэнцвэр, ln x(O₂)-оор хоёртын хайлт; dil — EGR-ийн инерт моль. Нэг л объектыг (SP) дахин ашиглана
function prod(lam, dil, T, p, diss) {
  const s = SP, O = 2 * lam * AST + OCV, h2 = HCV / 2; s.N2 = 3.773 * lam * AST; s.D = dil;
  if (!diss) {
    if (lam >= 1) { s.CO2 = 1; s.CO = 0; s.H2O = h2; s.H2 = 0; s.O2 = (O - 2 - h2) / 2; return s; }
    let a = 0, b = 1; for (let i = 0; i < 44; i++) { const c = (a + b) / 2, hw = O - 2 * (1 - c) - c; if (c * hw - 3.5 * (1 - c) * (h2 - hw) > 0) b = c; else a = c; }
    const c = (a + b) / 2, hw = O - 2 * (1 - c) - c; s.CO2 = 1 - c; s.CO = c; s.H2O = hw; s.H2 = h2 - hw; s.O2 = 0; return s;
  }
  const K1 = Math.exp(9.937 - 33144 / T), K2 = Math.exp(7.018 - 30336 / T); let lo = -30, hi = Math.log(Math.max(1e-9, O));
  for (let i = 0; i < 48; i++) {
    const lx = (lo + hi) / 2, x = Math.exp(lx); let nt = 1 + h2 + s.N2 + dil + x;
    for (let k = 0; k < 3; k++) { const q = Math.sqrt(nt / (p * x)), r1 = K1 * q, r2 = K2 * q; s.CO2 = 1 / (1 + r1); s.CO = r1 / (1 + r1); s.H2O = h2 / (1 + r2); s.H2 = h2 - s.H2O; nt = s.CO2 + s.CO + s.H2O + s.H2 + x + s.N2 + dil; }
    s.O2 = x; if (2 * s.CO2 + s.CO + s.H2O + 2 * x - O > 0) hi = lx; else lo = lx;
  }
  return s;
}
const ntot = (s) => s.CO2 + s.CO + s.H2O + s.H2 + s.O2 + s.N2 + s.D;
const hD = (T) => 0.15 * hsT(HS.CO2, T) + 0.13 * hsT(HS.H2O, T) + 0.72 * hsT(HS.N2, T);   // EGR-ийн инерт хольц (моль тутамд)
const Hp = (s, T) => s.CO2 * (HFO.CO2 + hsT(HS.CO2, T)) + s.CO * (HFO.CO + hsT(HS.CO, T)) + s.H2O * (HFO.H2O + hsT(HS.H2O, T)) + s.H2 * hsT(HS.H2, T) + s.O2 * hsT(HS.O2, T) + s.N2 * hsT(HS.N2, T) + s.D * hD(T);
const Hr = (lam, dil, Tu) => HFF + 0.03 * (Tu - 298) + lam * AST * (hsT(HS.O2, Tu) + 3.773 * hsT(HS.N2, Tu)) + dil * hD(Tu);
const dilOf = (lam, egr) => egr / (1 - egr) * (1 + HCV / 2 + 3.773 * lam * AST + Math.max(0, lam - 1) * AST);
// aft — адиабат дөлийн T (тогтмол даралт): H_p(T_ад) = H_r(T_u); diss үед жижиг бүрэлдэхүүний (OH, H, O, NO) засвар −4.5·10⁻⁴(T − 2000)²/√p (сургалтын)
function aft(lam, Tu, p, egr, diss) {
  const dil = dilOf(lam, egr), H0 = Hr(lam, dil, Tu); let a = Math.max(250, fin(Tu, 298)), b = 3600;
  for (let i = 0; i < 36; i++) { const T = (a + b) / 2; if (Hp(prod(lam, dil, T, p, diss), T) > H0) b = T; else a = T; }
  const T0 = (a + b) / 2; return diss ? T0 - 4.5e-4 * Math.max(0, T0 - 2000) ** 2 / Math.sqrt(Math.max(0.2, p)) : T0;
}
// zones — олон хэсэгт 2 бүсийн загвар: x_b = (k + ½)/N_p мөчид шатсан хэсэг бүр T_ад(T_u, p)-аас эхэлж (p/p_k)^0.11-ээр шахагдаж/тэлж,
//   хананы алдагдлыг x_b·T-д пропорциональ хуваана; хэсэг бүрт Зельдовичийн NO: d[NO]/dt = 2R₁(1 − α²)/(1 + K·α), тэнцвэрийн O₂, N₂ — T, p-ээр
const KNO = 2, NPZ = 20;
const zbuf = () => ({ dTl: new Float64Array(1441), T: Array.from({ length: NPZ }, () => new Float32Array(1441)), par: [] });
function zones(c, o, buf) {
  const N = c.N, dt = c.H / (6 * o.n), dil = dilOf(o.lam, o.egr), iS = Math.max(1, Math.round((c.phS + 360) / c.H)), iE = c.iE, dTl = buf.dTl, par = buf.par;
  let wsum = 0, acc = 0; for (let i = iS; i < iE; i++) wsum += c.Tg[i] * c.xb[i];
  for (let i = 0; i <= N; i++) { if (i > iS && i < iE && c.xb[i] > 0.02 && wsum > 0) acc += c.Qw * (c.Tg[i] * c.xb[i] / wsum) / (c.m * c.xb[i] * 1300); dTl[i] = acc; }
  par.length = 0; let k = 0;
  for (let i = iS; i < iE && k < NPZ; i++) while (k < NPZ && c.xb[i] >= (k + 0.5) / NPZ) { par.push({ i, T0: aft(o.lam, c.Tu[i], c.p[i] * 0.987, o.egr, true), p0: c.p[i], X: 0, Tm: 0, T: buf.T[k] }); k++; }
  let sx = 0;
  for (const q of par) {
    const Tq = q.T; Tq.fill(0); let xO2 = 0, xN2 = 0;
    for (let i = q.i; i < iE; i++) {
      const T = q.T0 * (c.p[i] / q.p0) ** 0.11 - (dTl[i] - dTl[q.i]); Tq[i] = T; if (T > q.Tm) q.Tm = T;
      if (!(T > 1600)) continue;
      if (!xO2 || ((i - q.i) & 3) === 0) { const s = prod(o.lam, dil, T, c.p[i] * 0.987, true), nt = ntot(s); xO2 = s.O2 / nt; xN2 = s.N2 / nt; }
      const Ct = c.p[i] * 0.1 / (8.314 * T), O2 = xO2 * Ct, N2 = xN2 * Ct;   // моль/см³
      const R2 = 6e16 / Math.sqrt(T) * Math.exp(-69090 / T) * Math.sqrt(O2) * N2, al = q.X * Ct / Math.sqrt(20.3 * Math.exp(-21650 / T) * N2 * O2);
      q.X = Math.max(0, fin(q.X + R2 * (1 - al * al) / (1 + KNO * al) / Ct * dt));
    }
    sx += q.X;
  }
  for (let j = par.length; j < NPZ; j++) buf.T[j].fill(0);
  return { NO: sx / NPZ * 1e6, Tb1: par.length ? par[0].Tm : NaN, TbL: par.length ? par[par.length - 1].Tm : NaN, n: par.length };
}
// шаталтын үргэлжлэл (λ, EGR-ээр сунана) ба шаталтын бүрэн байдал (баян үед CO, H₂-ийн химийн энерги алдагдана) — сургалтын тохируулга
const durOf = (lam, egr, n) => 45 * (1 + 2.5 * (lam - 1) ** 2 + (lam > 1 ? 0.8 * (lam - 1) : 0) + 2.2 * egr) * (1 + 0.04 * (n / 1000 - 2));
function etacOf(lam, egr) { let e = 0.975; if (lam < 1) { const s = prod(lam, 0, 0, 1, false); e *= 1 - (s.CO * 282.98 + s.H2 * 241.83) / (LHV / 1e6 * MFU); } return e - 0.04 * Math.max(0, lam - 1.3) - 0.1 * Math.max(0, egr - 0.2); }
// heatRun — нэг ажлын цэг (нэг цилиндр, ε = 10.5): цикл + бүсүүд + дулааны баланс (Вт) ба багажийн заалт
const FXH = 0.4, VWH = 12, CPG = 1150, T0H = 25, TWI = 80, CWH = 4190;   // FXH — нэг цилиндрт хөдөлгүүрийн нэмэлт FMEP, бар; VWH — хөргөлтийн ус, л/мин
function heatRun(o, buf) {
  const etac = etacOf(o.lam, o.egr), dur = durOf(o.lam, o.egr, o.n);
  const c = siCycle({ eps: 10.5, ign: o.ign, dur, pin: o.pin, ivc: 45, evo: 45, n: o.n, lam: o.lam, egr: o.egr, etac }), z = zones(c, o, buf);
  const f = o.n / 120, xbE = c.xb[c.iE - 1], Qf = c.mf * LHV, Fr = (fmepOf(o.n) + FXH) * 1e5 * VD, Wb = c.Wn - Fr;
  const Hx = Qf * etac * xbE - c.Wn - c.Qw, Qi = Qf * (1 - etac * xbE), Qc = 0.93 * c.Qw + 0.55 * Fr + 0.12 * Hx, Qe = 0.84 * Hx;
  const mg = (c.ma + c.mf) * f, i50 = clamp(Math.round(((c.ca50 ?? 10) + 360) / c.H), 0, c.iE - 1);
  return { c, z, etac, dur, xbE, i50, Qf: Qf * f, Pe: Wb * f, Qc: Qc * f, Qe: Qe * f, Qi: Qi * f, Qr: (Qf - Wb - Qc - Qe - Qi) * f,
    M: Wb / (4 * Math.PI), mfh: c.mf * f * 3600, mah: c.ma * f * 3600, Tex: T0H + Qe * f / (mg * CPG), dTw: Qc * f / (0.99 * VWH / 60 * CWH),
    Tad: aft(o.lam, c.Tu[i50], c.p[i50] * 0.987, o.egr, true), NO: z.NO, Tb1: z.Tb1, TbL: z.TbL };
}

ICE.heat = (X) => {
  const P = X.p, H = 0.5, idx = (d) => clamp(Math.round((d + 360) / H), 0, 1440), wrap = (a) => (((a + 360) % 720) + 720) % 720 - 360;
  const BUF = zbuf(), BUS = zbuf(), opt = () => ({ lam: +P.lam, egr: +P.egr / 100, n: +P.n, ign: +P.ign, pin: +P.pin });
  const key = () => [P.lam, P.egr, P.n, P.ign, P.pin].join("|");
  let R = null, swL = null, swE = null, pend = 0, seed = newSeed(), NZ = rng(seed);
  /* ---- 3D: оптик нэг цилиндрт судалгааны хөдөлгүүр (цилиндрийг 1.6 дахин томруулав) ---- */
  const EX = -1.2, K16 = 16, BRd = EB / 2 * K16, STK = ES * K16, HCd = STK / 9.5, yL0 = 4.0, LH = STK + HCd + 0.2, yH = yL0 + LH, yT = yH - HCd;
  X.tag(X.add(X.rbox(2.8, 2.0, 2.3, 0.1, "#334155", { m: 0.45, r: 0.5 }), EX, 0, 0), "Картер: тахир гол, Ланчестерийн тэнцвэржүүлэх голууд");
  const hb = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) hb.push([new T.BoxGeometry(0.24, 1.8, 0.24), M4(sx * 0.86, 2.9, sz * 0.86)]);
  const psh = new T.Shape(); psh.moveTo(-1.05, -1.05); psh.lineTo(1.05, -1.05); psh.lineTo(1.05, 1.05); psh.lineTo(-1.05, 1.05); psh.closePath();
  const hole = new T.Path(); hole.absarc(0, 0, BRd + 0.07, 0, TAU, true); psh.holes.push(hole);
  const pge = new T.ExtrudeGeometry(psh, { depth: 0.2, bevelEnabled: false, curveSegments: 32 }); pge.rotateX(-Math.PI / 2); hb.push([pge, M4(0, 3.8, 0)]);
  X.tag(X.add(new T.Mesh(mergeG(hb), X.mat("#64748b", { m: 0.6, r: 0.4 })), EX, 0, 0), "Bowditch-ийн уртасгасан бүлүүрийн хүрээ — дотор нь хөдөлгөөнгүй 45° толь");
  const mir = X.add(new T.Mesh(new T.PlaneGeometry(0.9, 0.9), own(X, "#e2e8f0", { m: 1, r: 0.06, side: true })), EX, 2.95, 0); mir.rotation.x = -Math.PI / 4;
  X.tag(mir, "45° толь: дөлийг бүлүүрийн кварц цонхоор доороос харуулна");
  const camG = new T.Group(); X.add(camG, EX, 2.95, 1.75);
  const cb = X.rbox(0.5, 0.45, 0.7, 0.05, "#111827", { r: 0.5 }); cb.position.y = -0.225; camG.add(cb);
  const lens = new T.Mesh(cylG(0.13, 0.3, 20, "z"), X.mat("#0f172a", { m: 0.5, r: 0.3 })); lens.position.z = -0.48; camG.add(lens); X.tag(camG, "Өндөр хурдны камер (10 000 кадр/с) — толиор дөлийн дүрсийг авна");
  // хөдөлгөөнт бүлүүр: металл титэм + кварц цонх + уртасгагч хавтас
  const pst = new T.Group(); X.add(pst, EX, yT, 0);
  pst.add(new T.Mesh(new T.LatheGeometry([[0.42, -0.35], [BRd * 0.985, -0.35], [BRd * 0.985, 0], [0.42, 0], [0.42, -0.35]].map(([x, y]) => new T.Vector2(x, y)), 40), own(X, "#cfd5dd", { m: 0.7, r: 0.3, side: true })));
  const win = new T.Mesh(new T.CircleGeometry(0.43, 32), own(X, "#bfdbfe", { op: 0.35, r: 0.05, side: true })); win.rotation.x = -Math.PI / 2; win.position.y = -0.02; pst.add(win);
  pst.add(new T.Mesh(mergeG([[new T.BoxGeometry(0.1, 2.2, 0.9), M4(-0.55, -1.45, 0)], [new T.BoxGeometry(0.1, 2.2, 0.9), M4(0.55, -1.45, 0)]]), X.mat("#9aa3ae", { m: 0.6, r: 0.4 })));
  X.tag(pst, "Bowditch бүлүүр: титэмд кварц цонх, уртасгагч хооронд толь байрлана");
  const lgeo = new T.CylinderGeometry(BRd + 0.05, BRd + 0.05, LH, 48, 1, true); lgeo.translate(0, LH / 2, 0);
  const liner = X.add(new T.Mesh(lgeo, own(X, "#dbeafe", { op: 0.2, m: 0.1, r: 0.05, side: true })), EX, yL0, 0); liner.renderOrder = 8;
  X.tag(liner, "Кварц гильз (оптик цонх): B × S = 86 × 86 мм, ε = 10.5 — 1.6 дахин томруулж харуулав");
  const ggeo = new T.CylinderGeometry(BRd * 0.975, BRd * 0.975, 1, 40); ggeo.translate(0, 0.5, 0);
  const gasM = own(X, "#60a5fa", { op: 0.22, r: 0.4 }), gas = X.add(new T.Mesh(ggeo, gasM), EX, yT, 0); gas.renderOrder = 4; X.tag(gas, "Цилиндр доторх хий (өнгө — дундаж T)");
  const fmM = flameMat(1), U = fmM.uniforms, fdG = new T.CircleGeometry(BRd * 0.97, 56), fd = X.add(new T.Mesh(fdG, fmM), EX, yT, 0); fd.rotation.x = -Math.PI / 2; fd.renderOrder = 6;
  X.tag(fd, "Дөлийн фронт: төв нь эрт шатаж дахин шахагдсан тул халуун, ирмэг нь сүүлд шатсан (Рассвейлер–Уитроугийн градиент)");
  X.tag(X.add(X.rbox(2.1, 0.8, 2.1, 0.08, "#c0c6ce", { m: 0.6, r: 0.35 }), EX, yH, 0), "Цилиндрийн толгой: төвд свеч, хажууд даралтын пьезо мэдрэгч");
  const rods = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) rods.push([cylG(0.06, yH + 0.95 - 3.8, 10), M4(sx * 0.86, (3.8 + yH + 0.95) / 2, sz * 0.86)], [cylG(0.11, 0.12, 6), M4(sx * 0.86, yH + 0.86, sz * 0.86)]);
  X.tag(X.add(new T.Mesh(mergeG(rods), X.mat("#94a3b8", { m: 0.85, r: 0.3 })), EX, 0, 0), "Татах боолтууд: кварц гильзыг толгой ба хүрээний хооронд шахна");
  const plug = new T.Group(); X.add(plug, EX, yH + 0.8, 0); plug.add(X.cyl(0.1, 0.1, 0.45, "#f8fafc", { r: 0.3 })); plug.add(X.cyl(0.16, 0.16, 0.14, "#94a3b8", { m: 0.8, r: 0.3, seg: 6 })); X.tag(plug, "Свеч: оч үсрэх мөч — асаалтын өнцөг θ");
  const spark = X.add(new T.Mesh(new T.SphereGeometry(0.09, 12, 8), basic(X, { c: "#fef9c3", op: 0.95 })), EX, yH - HCd / 2, 0); spark.material.blending = T.AdditiveBlending; spark.visible = false;
  const pz = X.add(X.cyl(0.07, 0.07, 0.4, "#475569", { m: 0.7, r: 0.35 }), EX + 0.55, yH + 0.75, 0.3); pz.rotation.z = -0.35; X.tag(pz, "Цилиндрийн даралтын пьезо мэдрэгч (индикатор)");
  // яндан, термопар, калориметр
  const exM = own(X, "#57534e", { m: 0.65, r: 0.45, e: "#ff3d00", ei: 0 });
  X.tag(X.add(new T.Mesh(tubeG([[EX, yH + 0.4, -1.0], [EX, yH + 0.35, -1.7], [EX + 0.5, 3.6, -2.3], [EX + 1.0, 1.4, -2.5], [EX + 1.75, 0.95, -2.5]], 0.15, 44, 10), exM)), "Яндангийн хоолой (улайлт — T_ян)");
  const tcM = own(X, "#7f1d1d", { m: 0.4, r: 0.5, e: "#ff5a1f", ei: 0 });
  const tcG = new T.Group(); X.add(tcG, EX, yH + 0.4, -1.72); tcG.add(X.cyl(0.025, 0.025, 0.6, "#e5e7eb", { m: 0.8, r: 0.3 })); const tip = new T.Mesh(new T.SphereGeometry(0.05, 10, 8), tcM); tcG.add(tip);
  const tb = X.box(0.2, 0.16, 0.14, "#1e293b"); tb.position.y = 0.6; tcG.add(tb); X.tag(tcG, "Яндангийн термопар (K төрөл) — T_ян");
  const cal = new T.Group(); X.add(cal, 2.2, 0.95, -2.5);
  cal.add(new T.Mesh(mergeG([[cylG(0.45, 3.2, 28, "x")], [cylG(0.52, 0.08, 28, "x"), M4(-1.6, 0, 0)], [cylG(0.52, 0.08, 28, "x"), M4(1.6, 0, 0)], [new T.BoxGeometry(0.2, 0.5, 0.6), M4(-1.1, -0.7, 0)], [new T.BoxGeometry(0.2, 0.5, 0.6), M4(1.1, -0.7, 0)]]), X.mat("#cbd5e1", { m: 0.6, r: 0.35 })));
  cal.add(new T.Mesh(mergeG([[cylG(0.08, 0.4, 12), M4(-1.2, 0.55, 0)], [cylG(0.08, 0.4, 12), M4(1.2, 0.55, 0)]]), X.mat("#2563eb", { r: 0.5 }))); X.tag(cal, "Яндангийн калориметр (хий–усны дулаан солилцуур)");
  X.add(new T.Mesh(tubeG([[3.8, 0.95, -2.5], [4.5, 0.95, -2.5], [4.8, 1.5, -2.7], [4.8, 3.8, -2.7]], 0.15, 30, 10), X.mat("#78716c", { m: 0.6, r: 0.5 })));
  // оролт, LFE, EGR
  const dark = X.mat("#2d333d", { m: 0.35, r: 0.5 });
  X.tag(X.add(new T.Mesh(tubeG([[EX - 1.0, yH + 0.4, 0.45], [EX - 1.6, yH + 0.45, 0.6], [EX - 2.5, 4.3, 1.5], [EX - 2.9, 3.05, 2.0]], 0.14, 40, 10), dark)), "Оролтын суваг ба форсунк");
  X.tag(X.add(X.cyl(0.55, 0.55, 2.0, "#475569", { m: 0.4, r: 0.5 }), EX - 2.9, 1.0, 2.0), "Оролтын тайвшруулах сав");
  const lfe = X.add(new T.Mesh(cylG(0.2, 1.3, 20, "x"), X.mat("#0f766e", { m: 0.4, r: 0.4 })), EX - 3.6, 3.3, 2.0); X.tag(lfe, "LFE — ламинар урсгалын элемент (ṁ_агаар)");
  X.add(new T.Mesh(tubeG([[EX + 0.5, 3.6, -2.3], [EX - 1.2, 3.3, -2.35], [EX - 2.9, 3.2, -1.2], [EX - 2.9, 2.6, 1.45]], 0.08, 30, 8), X.mat("#a8a29e", { m: 0.6, r: 0.4 })));
  const egrV = new T.Group(); X.add(egrV, EX - 2.9, 3.05, -0.3); egrV.add(X.rbox(0.36, 0.36, 0.36, 0.04, "#334155", { r: 0.5 })); const egrD = new T.Mesh(cylG(0.15, 0.04, 18, "z"), X.mat("#f59e0b", { m: 0.5, r: 0.4 })); egrD.position.set(0, 0.18, 0.2); egrV.add(egrD);
  X.tag(egrV, "EGR хавхлага: яндангийн хийг оролт руу буцаана (шар диск — нээлт)");
  // хөргөлтийн калориметр, ротаметр, түлшний хэмжигч
  const hxG = new T.Group(); X.add(hxG, -6.3, 0, -0.6);
  const [scv, sc] = canvas(64, 128); sc.fillStyle = "#94a3b8"; sc.fillRect(0, 0, 64, 128); sc.fillStyle = "#64748b"; for (let y = 0; y < 128; y += 8) sc.fillRect(0, y, 64, 3);
  hxG.add(new T.Mesh(new T.BoxGeometry(1.1, 1.8, 0.8).translate(0, 0.9, 0), own(X, "#ffffff", { m: 0.5, r: 0.45, map: ctex(scv) }))); X.tag(hxG, "Хөргөлтийн калориметр: хавтгай дулаан солилцуур, T_орох = 80 °C (термостат)");
  const gTi = gauge(X, { r: 0.24, min: 60, max: 100, step: 10, unit: "°C", sub: "орох" }), gTo = gauge(X, { r: 0.24, min: 60, max: 100, step: 10, unit: "°C", sub: "гарах" });
  gTi.g.position.set(-0.27, 1.25, 0.46); gTo.g.position.set(0.27, 1.25, 0.46); hxG.add(gTi.g, gTo.g);
  const rot = new T.Group(); X.add(rot, -5.25, 0, -0.6); const rotT = X.cyl(0.12, 0.12, 1.5, own(X, "#e0f2fe", { op: 0.35, r: 0.05, side: true })); rotT.position.y = 0.2; rot.add(rotT);
  const flo = new T.Mesh(new T.ConeGeometry(0.1, 0.16, 14), X.mat("#dc2626", { r: 0.4 })); flo.rotation.x = Math.PI; rot.add(flo); X.tag(rot, "Ротаметр: хөргөлтийн усны урсгал V̇ (л/мин)");
  X.add(new T.Mesh(tubeG([[EX - 1.0, yH + 0.25, -0.45], [-3.6, 4.8, -0.5], [-5.4, 2.4, -0.6], [-5.9, 1.7, -0.6]], 0.07, 40, 8), X.mat("#b91c1c", { r: 0.6 })));
  X.add(new T.Mesh(tubeG([[-5.9, 0.45, -0.5], [-4.6, 0.55, 0.5], [EX - 1.45, 1.0, 0.6]], 0.07, 30, 8), X.mat("#1d4ed8", { r: 0.6 })));
  const fmd = X.device({ w: 1.3, h: 0.9, d: 0.7, color: "#e2e8f0", screen: { w: 1.1, h: 0.42, y: 0.6, px: 360, bg: "#081018" } }); X.add(fmd.g, -6.2, 0, 1.9); X.tag(fmd.g, "Coriolis түлшний массын урсгал хэмжигч (ṁ_f)");
  X.add(new T.Mesh(tubeG([[-5.6, 0.5, 1.9], [-4.3, 0.6, 2.3], [EX - 2.3, 2.6, 1.8], [EX - 1.65, yH + 0.55, 0.62]], 0.035, 40, 6), X.mat("#ca8a04", { r: 0.5 })));
  // динамометр (электр тоормос) ба гол
  const shaft = new T.Group(); X.add(shaft, 0.6, 1.0, 0); shaft.add(new T.Mesh(cylG(0.09, 0.85, 16, "x"), X.mat("#9ca3af", { m: 0.85, r: 0.3 })));
  const cpl = new T.Mesh(cylG(0.32, 0.12, 24, "x"), X.mat("#64748b", { m: 0.7, r: 0.35 })); cpl.position.x = 0.45; shaft.add(cpl); const cmk = X.box(0.13, 0.1, 0.08, "#facc15"); cmk.position.set(0.45, 0.24, 0); shaft.add(cmk);
  const dyn = new T.Group(); X.add(dyn, 2.1, 1.0, 0);
  dyn.add(new T.Mesh(mergeG([[cylG(0.72, 1.8, 32, "x")], [cylG(0.78, 0.1, 32, "x"), M4(-0.9, 0, 0)], [cylG(0.78, 0.1, 32, "x"), M4(0.9, 0, 0)]]), X.mat("#1d4ed8", { m: 0.5, r: 0.4 })));
  dyn.add(new T.Mesh(mergeG([[new T.BoxGeometry(0.3, 0.75, 1.3), M4(-0.6, -0.62, 0)], [new T.BoxGeometry(0.3, 0.75, 1.3), M4(0.6, -0.62, 0)], [new T.BoxGeometry(0.12, 0.12, 0.95), M4(0, 0, -1.15)], [new T.BoxGeometry(0.22, 0.55, 0.22), M4(0, -0.55, -1.55)]]), X.mat("#475569", { m: 0.5, r: 0.45 })));
  X.tag(dyn, "Электр динамометр: тоормосны момент M — гар ба ачааллын мэдрэгчээр");
  // пульт, Sankey самбар, камерын дэлгэц
  const con = X.device({ w: 2.6, h: 1.5, d: 1.0, color: "#e2e8f0", screen: { w: 2.36, h: 1.12, y: 0.86, px: 720, bg: "#0b1220" } }); X.add(con.g, 5.7, 0, 1.5, -0.4); X.tag(con.g, "Хэмжилтийн пульт: n, M, ṁ_f, ṁ_агаар, усны урсгал ба T, T_ян, NO (CLD), λ");
  const sk = board(X, 3.6, 2.2, { px: 900, y: 1.9 }); X.add(sk.g, 5.3, 0, -1.6, -0.35); X.tag(sk.g, "Дулааны балансын урсгалын (Sankey) диаграмм");
  const mon = new T.Group(); X.add(mon, 3.2, 0, 2.3, -0.25);
  mon.add(X.cyl(0.05, 0.05, 1.15, "#64748b", { m: 0.6, r: 0.35 })); const mb = X.rbox(1.5, 1.75, 0.1, 0.05, "#111827", { r: 0.4 }); mb.position.set(0, 1.0, -0.06); mon.add(mb);
  const fd2 = new T.Mesh(fdG, fmM); fd2.scale.setScalar(0.6 / (BRd * 0.97)); fd2.position.set(0, 2.05, 0.0); fd2.renderOrder = 6; mon.add(fd2);
  const mscr = X.screen(1.36, 0.3, { px: 440, bg: "#020617" }); mscr.mesh.position.set(0, 1.25, 0.0); mon.add(mscr.mesh); X.tag(mon, "Камерын дүрс: дөлийн тархалт ба T-ийн өнгө (доороос)");
  X.label("Кварц гильз", [EX + 1.0, yL0 + 1.0, 0.7]); X.label("Толь ба камер", [EX, 2.2, 2.3]); X.label("Яндангийн калориметр", [2.2, 1.8, -2.5]); X.label("Хөргөлтийн калориметр", [-6.3, 2.3, -0.6]);
  X.label("Динамометр", [2.1, 2.1, 0]); X.label("Термопар", [EX + 0.4, yH + 1.2, -1.72]);
  const lblS = X.label("", [EX, yH + 1.9, 0], { cls: "big" });

  /* ---- төлөв ба заалт ---- */
  // RD — заалт (0 n, 1 M, 2 ṁ_f кг/ц, 3 ṁ_агаар кг/ц, 4 V̇ л/мин, 5 T_ус орох, 6 T_ус гарах, 7 T_ян °C, 8 NO ppm, 9 λ); TG — зорилт; TAUS — хоцрогдол (хурдасгасан), с
  const RD = new Float64Array(10), TG = new Float64Array(10), DS = new Float64Array(10), TAUS = [0.4, 0.6, 1.0, 0.8, 0.3, 1.5, 1.8, 1.2, 1.0, 0.6], TOL = [2, 0.05, 0.005, 0.05, 0.05, 0.05, 0.05, 1, 10, 0.002], DEC = [0, 1, 2, 1, 1, 1, 1, 0, 0, 3];
  let phi = 12, run = false, S = null, shown = false, inp = { pe: "", qf: "", qc: "", qe: "" }, pins = new Set(), dirty = true;
  const PL = { i: 0, xb: 0, burn: false }, g4 = gate(4), g8 = gate(8), cCold = X.col("#60a5fa"), cHot = X.col("#fb923c"), cMid = X.col("#2dd4bf");
  function model() { R = heatRun(opt(), BUF); targets(); }
  function targets() {
    if (run) { TG[0] = +P.n; TG[1] = R.M; TG[2] = R.mfh; TG[3] = R.mah; TG[4] = VWH; TG[5] = TWI; TG[6] = TWI + R.dTw; TG[7] = R.Tex; TG[8] = R.NO; TG[9] = +P.lam; }
    else { TG.fill(0); TG[4] = VWH; TG[5] = TWI; TG[6] = TWI; TG[7] = 60; }
  }
  const stable = () => { for (let k = 0; k < 10; k++) if (Math.abs(RD[k] - TG[k]) > Math.max(TOL[k], 0.004 * Math.abs(TG[k]))) return false; return true; };
  function place(t) {
    const d = phi, i = idx(d), c = R.c, yc = yT - xPist(d * D2R) * K16;
    pst.position.y = yc; gas.position.y = yc; gas.scale.y = Math.max(0.01, yH - yc); shaft.rotation.x = d * D2R;
    const Tg = c.Tg[i]; gasM.color.copy(cCold).lerp(cMid, clamp((Tg - 330) / 500, 0, 1)).lerp(cHot, clamp((Tg - 900) / 1300, 0, 1)); gasM.opacity = 0.16 + 0.22 * clamp((Tg - 900) / 1500, 0, 1);
    const xb = c.xb[i], burn = d >= c.phS && d < c.phE && xb > 0.002 && R.z.n > 0;
    fd.visible = burn; U.uT.value = t || 0; U.uOp.value = 1; U.uK.value = 0;
    if (burn) {
      fd.position.y = (yc + yH) / 2; const yb = xb * 3.6 / (1 + xb * 2.6), k = clamp(Math.floor(xb * NPZ - 0.5), 0, R.z.n - 1);
      U.uR.value = BRd * 0.97 * Math.sqrt(yb); U.uTin.value = BUF.T[0][i] || R.Tad; U.uTout.value = BUF.T[k][i] || R.Tad;
    } else U.uR.value = 0;
    spark.visible = run && d >= c.phS - 3 && d < c.phS + 4;
    PL.i = i; PL.xb = xb; PL.burn = burn; return PL;
  }
  let conKey = 0;   // зогссон үед заалт тогтвортой болмогц (−1) дахин зурахгүй
  function drawCon() {
    conKey = !run && stable() ? -1 : 1;
    con.scr.set((c, W, Hh) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, Hh); const ok = run && stable();
      txt(c, run ? (ok ? "ТОГТВОРТОЙ ГОРИМ ✓ — бүртгэж болно" : "Тогтворжиж байна…") : "ХӨДӨЛГҮҮР ЗОГССОН", 16, 24, { f: F(22, 800), c: run ? (ok ? "#7dffb2" : "#fbbf24") : "#94a3b8" });
      const L = [["n", "эрг/мин"], ["M", "Н·м"], ["ṁ_f", "кг/ц"], ["ṁ_агаар", "кг/ц"], ["V̇_ус", "л/мин"], ["T_ус орох", "°C"], ["T_ус гарах", "°C"], ["T_ян", "°C"], ["NO", "ppm"], ["λ (зонд)", ""]];
      L.forEach(([n, u], k) => { const x = 18 + (k % 2) * (W / 2), y = 72 + Math.floor(k / 2) * 52; txt(c, n, x, y, { f: F(21, 700), c: "#94a3b8" }); txt(c, `${DS[k].toFixed(DEC[k])} ${u}`, x + W / 2 - 34, y, { f: F(25, 800), c: "#e2e8f0", a: "right" }); });
    });
    fmd.scr.set((c, W, Hh) => { c.fillStyle = "#081018"; c.fillRect(0, 0, W, Hh); txt(c, "ṁ_f, кг/ц", 12, 22, { f: F(18, 700), c: "#94a3b8" }); txt(c, DS[2].toFixed(2), W - 12, Hh - 34, { f: F(40, 800), c: "#7dffb2", a: "right" }); });
  }
  function drawCam(i, xb) {
    mscr.set((c, W, Hh) => { c.fillStyle = "#020617"; c.fillRect(0, 0, W, Hh);
      txt(c, `φ = ${nf(wrap(phi), 0)}° · x_b = ${nf(xb * 100, 0)} % · T_төв ${fd.visible ? nf(U.uTin.value, 0) : "—"} / T_зах ${fd.visible ? nf(U.uTout.value, 0) : "—"} K`, W / 2, Hh / 2, { f: F(17, 700), c: "#e2e8f0", a: "center" }); });
  }
  function bal() {   // бүртгэсэн заалтаас тооцох «зөв» утга, кВт
    if (!S) return null; const Pe = 2 * Math.PI * S.n / 60 * S.M / 1e3, Qf = S.mf / 3600 * LHV / 1e3, Qc = 0.99 * S.Vw / 60 * CWH / 1e3 * (S.Two - S.Twi), Qe = (S.ma + S.mf) / 3600 * CPG / 1e3 * (S.Tex - T0H);
    const Qi = S.Qi; return { Pe, Qf, Qc, Qe, Qi, Qr: Qf - Pe - Qc - Qe - Qi };
  }
  function drawSankey() {
    const B = shown ? bal() : null;
    sk.scr.set((c, W, Hh) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, Hh); txt(c, "Дулааны баланс: Q_f = P_e + Q_хөрг + Q_ян + Q_дут + Q_бусад", 18, 26, { f: F(21, 800) });
      const x0 = 30, y0 = 62, gap = 12, hT = Hh - y0 - 24 - 4 * gap, x1 = 300, x2 = 470;
      c.fillStyle = "#f59e0b"; c.fillRect(x0, y0, 64, hT + 4 * gap); txt(c, "Q_f", x0 + 32, y0 + (hT + 4 * gap) / 2, { f: F(22, 800), c: "#ffffff", a: "center" });
      if (!B) { txt(c, "Тогтворжсон горимд хэмжилт бүртгэж,", 130, Hh / 2 - 30, { f: F(20, 700), c: "#475569" }); txt(c, "хүснэгтийг бөглөөд «Балансыг шалгах»", 130, Hh / 2, { f: F(20, 700), c: "#475569" }); txt(c, "дарахад урсгал энд гарна", 130, Hh / 2 + 30, { f: F(20, 700), c: "#475569" }); return; }
      txt(c, `${nf(B.Qf, 2)} кВт`, x0 + 32, y0 + (hT + 4 * gap) / 2 + 30, { f: F(17, 800), c: "#ffffff", a: "center" });
      const it = [["P_e — ашигтай ажил", B.Pe, "#16a34a"], ["Q_хөрг — хөргөлт", B.Qc, "#2563eb"], ["Q_ян — яндан", B.Qe, "#ea580c"], ["Q_дут — дутуу шаталт", B.Qi, "#64748b"], ["Q_бусад — тос, цацраг", B.Qr, "#9333ea"]];
      let ya = y0, yb = y0, ly = -99; const tot = it.reduce((s, q) => s + Math.max(0, q[1]), 0) || 1;
      for (const [n, v, col] of it) {
        const h = Math.max(2, hT * Math.max(0, v) / tot); c.fillStyle = col; c.globalAlpha = 0.82; c.beginPath(); c.moveTo(x0 + 64, ya); c.bezierCurveTo(x1, ya, x1, yb, x2, yb); c.lineTo(x2, yb + h); c.bezierCurveTo(x1, yb + h, x1, ya + h, x0 + 64, ya + h); c.closePath(); c.fill(); c.globalAlpha = 1;
        ly = Math.max(ly + 26, yb + h / 2); txt(c, `${n}: ${nf(v, 2)} кВт (${nf(100 * v / B.Qf, 1)} %)`, x2 + 10, ly, { f: F(17, 800), c: col }); ya += h; yb += h + gap;
      }
    });
  }
  function form() {
    const f = (k, n, u) => `<label style="display:grid;gap:2px"><span>${n}</span><span style="display:flex;gap:6px;align-items:center"><input type="number" inputmode="decimal" step="0.01" data-h="${k}" value="${inp[k] === "" ? "" : +inp[k]}" style="font:inherit;padding:6px 8px;min-height:36px;width:100%;border:1px solid #cbd5e1;border-radius:8px"><span>${u}</span></span></label>`;
    const h = `<div style="font-size:12.5px;line-height:1.35"><b>Дулааны балансын хүснэгт</b> (сүүлийн бүртгэсэн хэмжилтээр${S ? `: λ = ${S.lam}, p<sub>in</sub> = ${S.pin} бар, EGR ${S.egr} %` : " — одоогоор бүртгэл алга"})` +
      `<div style="display:grid;gap:6px;margin-top:6px">${f("pe", "P<sub>e</sub> = 2πnM/60", "кВт")}${f("qf", "Q<sub>f</sub> = ṁ<sub>f</sub>·H<sub>u</sub>", "кВт")}${f("qc", "Q<sub>хөрг</sub> = ρV̇c<sub>w</sub>ΔT", "кВт")}${f("qe", "Q<sub>ян</sub> = (ṁ<sub>агаар</sub> + ṁ<sub>f</sub>)c<sub>p,г</sub>(T<sub>ян</sub> − T<sub>0</sub>)", "кВт")}</div>` +
      `<div style="margin-top:8px"><button type="button" class="lab-btn" data-act="bal"><span>Балансыг шалгах</span></button></div></div>`;
    const box = X.ui(h); box.oninput = (e) => { const t = e.target; if (t && t.dataset && t.dataset.h) { inp[t.dataset.h] = t.value; X.sync(); } };
  }
  function checkBal() {
    const B = bal(); if (!B) { X.note("Эхлээд тогтворжсон горимд хэмжилт бүртгэнэ («Хэмжилт бүртгэх»)", true); return; }
    const L = [["pe", "P_e", B.Pe, `2π·${S.n}·${S.M}/60 = ${nf(B.Pe, 3)}`], ["qf", "Q_f", B.Qf, `${S.mf}/3600·43 500 = ${nf(B.Qf, 3)}`], ["qc", "Q_хөрг", B.Qc, `0.99·${S.Vw}/60·4.19·(${S.Two} − ${S.Twi}) = ${nf(B.Qc, 3)}`], ["qe", "Q_ян", B.Qe, `(${S.ma} + ${S.mf})/3600·1.15·(${S.Tex} − 25) = ${nf(B.Qe, 3)}`]];
    let sc = 0; const out = L.map(([k, n, v, f]) => { const u = parseFloat(String(inp[k]).replace(",", ".")), e = Number.isFinite(u) ? Math.abs(u - v) / Math.max(1e-6, Math.abs(v)) : 1; const p = e <= 0.02 ? 25 : e <= 0.05 ? 15 : e <= 0.1 ? 5 : 0; sc += p;
      return `${n}: ${f} кВт — таны ${Number.isFinite(u) ? u : "—"} ${p === 25 ? "✓" : p ? "≈" : "✗"}`; });
    shown = true; pins.add(String(S.pin)); drawSankey(); if (P.cv === "bal") setChart(); X.step(4); if (pins.size >= 2) X.step(5);
    const pc = (v) => nf(100 * v / B.Qf, 1);
    X.result(`<b>Дулааны баланс (λ = ${S.lam}, p<sub>in</sub> = ${S.pin} бар, EGR ${S.egr} %, ${S.n} эрг/мин):</b> ${out.join("; ")}. ` +
      `Q<sub>дут</sub> (CO, H₂, HC-ийн химийн энерги, анализатороос) = ${nf(B.Qi, 3)} кВт, Q<sub>бусад</sub> = Q<sub>f</sub> − ΣQ = ${nf(B.Qr, 3)} кВт. ` +
      `Хувиар: P<sub>e</sub> ${pc(B.Pe)} %, хөргөлт ${pc(B.Qc)} %, яндан ${pc(B.Qe)} %, дутуу шаталт ${pc(B.Qi)} %, бусад ${pc(B.Qr)} % (η<sub>e</sub> = ${pc(B.Pe)} %). <b>Оноо: ${sc}/100.</b>` +
      (pins.size < 2 ? " Ачааллыг өөрчилж дахин хэмжвэл бага ачаалалд хөргөлт ба үрэлтийн хувь өсөж, η<sub>e</sub> буурахыг харна." : ""));
  }
  function sweep(kind) {
    const o = opt(), pts = [], tb = [];
    if (kind === "L") { for (let j = 0; j <= 15; j++) { o.lam = +(0.75 + j * 0.05).toFixed(2); const r = heatRun(o, BUS); pts.push([o.lam, r.NO]); tb.push([o.lam, r.Tex]); } swL = { key: key(), pts, tb }; }
    else { for (let j = 0; j <= 10; j++) { o.egr = j * 0.025; const r = heatRun(o, BUS); pts.push([j * 2.5, r.NO]); tb.push([j * 2.5, r.Tex]); } swE = { key: key(), pts, tb }; }
  }
  function setChart() {
    const cv = P.cv; X.bars(null);
    if (cv === "tad") {
      chart(X, { x: "λ", y: "T_ад, K", series: [{ n: "298 K, 1 атм — диссоц.-гүй", c: "#94a3b8" }, { n: "298 K, 1 атм — диссоц.", c: "#2563eb" }, { n: "Хөдөлгүүрт (CA50)", c: "#dc2626" }, { n: "Одоо", c: "#f97316" }], type: "both" });
      const c = R.c, a = [], b = [], e = [], Tu = c.Tu[R.i50], pa = c.p[R.i50] * 0.987, eg = +P.egr / 100;
      for (let j = 0; j <= 16; j++) { const l = +(0.7 + j * 0.05).toFixed(2); a.push([l, aft(l, 298, 1, 0, false)]); b.push([l, aft(l, 298, 1, 0, true)]); e.push([l, aft(l, Tu, pa, eg, true)]); }
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, e); X.plotSet(3, [[+P.lam, R.Tad]]); X.step(1);
    } else if (cv === "nox" || cv === "egr") {
      const L = cv === "nox", sw = L ? swL : swE;
      chart(X, { x: L ? "λ" : "EGR, %", y: "NO, ppm; T_ян, °C", type: "both", series: [{ n: "NO, ppm", c: "#dc2626" }, { n: "T_ян, °C", c: "#ea580c" }, { n: "Одоо (NO)", c: "#0f172a" }], lines: L ? [{ x: 1, n: "λ = 1", c: "#64748b" }] : [] });
      if (!sw || sw.key !== key()) { pend = 0.25; return; }
      X.plotSet(0, sw.pts); X.plotSet(1, sw.tb); X.plotSet(2, [[L ? +P.lam : +P.egr, R.NO]]); X.step(2);
    } else if (cv === "bal") {
      chart(X, { x: "Балансын гишүүн", y: "кВт", series: [{ n: "" }], type: "line" });
      const B = shown ? bal() : null, u = (k) => { const v = parseFloat(String(inp[k]).replace(",", ".")); return Number.isFinite(v) ? v : 0; };
      const L = [["Q_f", "qf", "#f59e0b"], ["P_e", "pe", "#16a34a"], ["Q_хөрг", "qc", "#2563eb"], ["Q_ян", "qe", "#ea580c"]];
      X.bars(B ? L.flatMap(([n, k, col]) => [[`${n} таны`, u(k), "#cbd5e1"], [`${n} зөв`, B[{ qf: "Qf", pe: "Pe", qc: "Qc", qe: "Qe" }[k]], col]]).concat([["Q_дут", B.Qi, "#64748b"], ["Q_бусад", B.Qr, "#9333ea"]]) : L.map(([n, k]) => [`${n} таны`, u(k), "#94a3b8"]));
    } else {
      chart(X, { x: "φ, ° (0 = шаталтын ДҮЦ)", y: "T, K", xr: [-40, 120], series: [{ n: "T_u шатаагүй", c: "#2563eb" }, { n: "T дундаж", c: "#64748b" }, { n: "T_b анх шатсан", c: "#dc2626" }, { n: "T_b сүүлд шатсан", c: "#f97316" }], lines: [{ x: -+P.ign, n: "оч", c: "#ca8a04" }] });
      const c = R.c, a = [], b = [], e = [], g = [], kL = Math.max(0, R.z.n - 1);
      for (let i = 640; i <= 960; i += 2) { const d = c.ph[i]; if (Number.isFinite(c.Tu[i]) && c.xb[i] < 0.995) a.push([d, c.Tu[i]]); b.push([d, c.Tg[i]]); if (BUF.T[0][i] > 0) e.push([d, BUF.T[0][i]]); if (BUF.T[kL][i] > 0) g.push([d, BUF.T[kL][i]]); }
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, e); X.plotSet(3, g);
    }
  }
  const I = {
    title: "Шаталтын дулаан: адиабат дөлийн температур, NO үүсэл ба дулааны баланс (оптик цилиндр)",
    goal: "Кварц гильз ба Bowditch бүлүүртэй <b>оптик нэг цилиндрт</b> хөдөлгүүрээр дөлийн тархалт, шатсан хийн <b>температурын градиент</b>-ийг ажиглаж; <b>адиабат дөлийн T</b> (диссоциацитай/гүй), олон хэсэгт <b>2 бүсийн загвар</b>, <b>Зельдовичийн NO</b> кинетикээр λ, асаалт, EGR, ачааллын нөлөөг судлах; тогтворжсон горимд динамометр, түлшний хэмжигч, хөргөлт ба яндангийн калориметрийн заалтаар <b>дулааны балансын хүснэгт</b>-ийг өөрөө тооцож бөглөх.",
    kit: ["Оптик нэг цилиндрт хөдөлгүүр: кварц гильз, Bowditch бүлүүр, 45° толь, өндөр хурдны камер (B × S = 86 × 86 мм, ε = 10.5)", "Электр динамометр (момент M, эргэлт n)", "Coriolis түлшний массын урсгал хэмжигч, LFE агаарын урсгал хэмжигч", "Хөргөлтийн калориметр: ротаметр, 2 термометр (T_орох = 80 °C)", "Яндангийн термопар (K төрөл), хий–усны калориметр", "CLD NO анализатор, өргөн зурвасын λ-зонд, EGR хавхлага"],
    theory: "<p><b>Адиабат дөлийн T:</b> Σn<sub>r</sub>h<sub>r</sub>(T<sub>u</sub>) = Σn<sub>p</sub>[Δh<sub>f</sub> + h<sub>s</sub>(T<sub>ад</sub>)] (тогтмол даралт); h<sub>s</sub> — JANAF хүснэгтээс. Диссоциаци: CO₂ ⇌ CO + ½O₂, ln K₁ = 9.937 − 33144/T; H₂O ⇌ H₂ + ½O₂, ln K₂ = 7.018 − 30336/T (атм<sup>½</sup>, ойролцоо муруй); OH, H, O, NO-ийн нөлөөг −4.5·10⁻⁴(T − 2000)²/√p засвараар (сургалтын). 298 K, 1 атм, λ = 1-д диссоциаци T<sub>ад</sub>-ыг ≈ 200 K бууруулна; хамгийн их T<sub>ад</sub> нь λ ≈ 0.95 орчим. Баян үед усан хийн тэнцвэр K = [CO][H₂O]/([CO₂][H₂]) = 3.5.</p>" +
      "<p><b>Олон хэсэгт 2 бүсийн загвар:</b> цилиндрийн даралт p(φ) нэг бүсийн 1-р хуулиар (Вибе, Вошни); x<sub>b</sub> = (k + ½)/20 мөчид шатсан хэсэг бүр T<sub>ад</sub>(T<sub>u</sub>, p)-аас эхэлж T<sub>b,k</sub> = T<sub>ад,k</sub>(p/p<sub>k</sub>)<sup>0.11</sup> − ΔT<sub>хана</sub> (диссоциацид сааруулсан илтгэгч — сургалтын утга). Эрт шатсан хэсэг дараа нь дахин шахагдаж хамгийн халуун болно — Рассвейлер–Уитроугийн градиент (төв ба ирмэгийн ялгаа 150–250 K).</p>" +
      "<p><b>Зельдовичийн NO</b> (өргөтгөсөн): O + N₂ ⇌ NO + N, N + O₂ ⇌ NO + O, N + OH ⇌ NO + H; d[NO]/dt = 2R₁(1 − α²)/(1 + Kα), 2R₁ = 6·10¹⁶T<sup>−½</sup>exp(−69090/T)[O₂]<sub>e</sub><sup>½</sup>[N₂]<sub>e</sub> моль/(см³·с), α = [NO]/[NO]<sub>e</sub>, [NO]<sub>e</sub> = (K<sub>NO</sub>[N₂][O₂])<sup>½</sup>, K<sub>NO</sub> = 20.3·exp(−21650/T), K ≈ 2 (сургалтын утга). Тэлэлтийн үед NO «хөлдөнө». NO нь T<sub>b</sub> ба O₂-оор хязгаарлагдаж λ ≈ 1.05–1.1-д дээд цэгтээ хүрнэ; EGR (шингэрүүлэлт → T<sub>b</sub> буурна) ба асаалтыг хоцроох нь NO-г бууруулна. Энэ хялбаршуулсан загвар NO-г бодит хөдөлгүүрээс 1.3–2 дахин их гаргах хандлагатай — чиг хандлагыг харьцуулахад ашигла.</p>" +
      "<p><b>Дулааны баланс:</b> Q<sub>f</sub> = ṁ<sub>f</sub>H<sub>u</sub> = P<sub>e</sub> + Q<sub>хөрг</sub> + Q<sub>ян</sub> + Q<sub>дут</sub> + Q<sub>бусад</sub>. P<sub>e</sub> = 2πnM/60; H<sub>u</sub> = 43.5 МДж/кг; Q<sub>хөрг</sub> = ρV̇c<sub>w</sub>(T<sub>гарах</sub> − T<sub>орох</sub>), ρ = 0.99 кг/л, c<sub>w</sub> = 4.19 кДж/(кг·K); Q<sub>ян</sub> = (ṁ<sub>агаар</sub> + ṁ<sub>f</sub>)c<sub>p,г</sub>(T<sub>ян</sub> − T<sub>0</sub>), c<sub>p,г</sub> = 1.15 кДж/(кг·K) (298–1100 K-ийн дундаж, сургалтын утга), T<sub>0</sub> = 25 °C; Q<sub>дут</sub> — CO, H₂, HC-ийн химийн энерги (анализатор). Хөргөлтөд хананы дулаан, үрэлтийн хэсэг, яндангийн сувгийн дулаан орно. Бүрэн ачаалалд ойролцоогоор: P<sub>e</sub> 28–36 %, хөргөлт 20–30 %, яндан 28–40 %.</p>" +
      "<p>Оптик хөдөлгүүрийг бодит байдалд богино хугацаанд (кварцыг хамгаалж, тасалдуулсан шаталтаар) ажиллуулдаг; тогтворжсон дулааны балансыг металл бүлүүртэй ижил цилиндр дээр хэмждэг — энд хоёуланг нэг стендэд нэгтгэж хялбаршуулав. Заалт тогтворжих хугацааг хурдасгав.</p>",
    safety: "Кварц гильз өндөр даралт, тогшилтод хагарч болно — p<sub>max</sub>-ыг хянаж, тогшилтын мэдрэгчийг ажиглана; эргэх гол, муфтыг хамгаалалтын бүрээстэй ажиллуулна; яндан, термопар, калориметр 700 °C хүртэл халуун — хамгаалалтын бээлий; CO, NO-оос сэргийлж яндангийн хийг гадагш соруулна; гал асаалтын өндөр хүчдэл; түлшний шугамын битүүмжлэлийг шалгаж, гал унтраагуурыг бэлэн байлгана.",
    steps: ["Хөдөлгүүрийг асааж, кварц гильз ба камерын дэлгэцээр дөлийн тархалт, төв ба ирмэгийн T-ийн ялгааг ажиглах", "T_ад(λ) графикаар диссоциацийн нөлөө ба хөдөлгүүрийн нөхцлийн T_ад-ыг харьцуулах", "λ ба EGR-ийн шүүрдэлтээр NO ба T_ян-ийн хамаарлыг байгуулах; асаалтын өнцгийн нөлөөг шалгах", "Тогтворжсон горимд хэмжилт бүртгэх (M, ṁ_f, ṁ_агаар, усны урсгал ба T, T_ян)", "P_e, Q_f, Q_хөрг, Q_ян-г тооцож балансын хүснэгтийг бөглөөд шалгуулах", "Ачааллыг (p_in) өөрчилж дахин хэмжиж балансын хувийн өөрчлөлтийг тайлбарлах"],
    params: [
      { k: "lam", n: "Агаарын илүүдлийн коэффициент λ", min: 0.75, max: 1.5, step: 0.05, v: 1 },
      { k: "ign", n: "Асаалтын өнцөг θ (ДҮЦ-ээс өмнө)", u: "°", min: 0, max: 40, step: 1, v: 15 },
      { k: "pin", n: "Оролтын даралт (ачаалал)", u: "бар", min: 0.5, max: 1, step: 0.05, v: 1 },
      { k: "egr", n: "EGR (буцаасан хийн хувь)", u: "%", min: 0, max: 25, step: 2.5, v: 0 },
      { k: "n", n: "Эргэлтийн давтамж n", u: "эрг/мин", min: 1200, max: 4000, step: 200, v: 2000 },
      { k: "spd", n: "Камерын удаашруулалт (харагдац)", u: "°/с", min: 20, max: 180, step: 10, v: 60 },
      { k: "cv", n: "График", opts: [["tphi", "T(φ): шатаагүй, дундаж, шатсан хэсгүүд"], ["tad", "Адиабат дөлийн T – λ"], ["nox", "NO ба T_ян – λ (шүүрдэлт)"], ["egr", "NO ба T_ян – EGR (шүүрдэлт)"], ["bal", "Дулааны балансын багана"]], v: "tphi" },
    ],
    actions: [{ k: "run", n: "Асаах", pri: true, icon: "play" }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec" }, { k: "sweep", n: "λ-ийн шүүрдэлт (NO)", icon: "zap" }, { k: "esw", n: "EGR-ийн шүүрдэлт (NO)", icon: "shuffle" }, { k: "check", n: "Балансыг шалгах", icon: "check" }],
    chart: { x: "φ, °", y: "T, K", type: "line", series: [{ n: "T_u", c: "#2563eb" }] },
    cols: ["λ", "θ, °", "p_in, бар", "EGR, %", "n, эрг/мин", "M, Н·м", "ṁ_f, кг/ц", "ṁ_агаар, кг/ц", "V̇_ус, л/мин", "T_ус орох, °C", "T_ус гарах, °C", "T_ян, °C", "NO, ppm", "T_b,max, K"],
    view: { pos: [0.8, 7.6, 18.2], target: [0.0, 3.3, 0] },
    reset() {
      phi = 12; run = false; S = null; shown = false; inp = { pe: "", qf: "", qc: "", qe: "" }; pins = new Set(); swL = swE = null; pend = 0; NZ = rng(seed);
      model(); RD.set(TG); DS.set(TG); X.act("run", { n: "Асаах", icon: "play", on: false }); X.result(null); form(); setChart(); drawSankey(); drawCon(); const s = place(0); drawCam(s.i, s.xb);
    },
    onParam(k) {
      if (k === "cv") { setChart(); return; } if (k === "spd") return;
      model(); setChart(); dirty = true; if (k === "ign" || k === "egr") X.step(2);
      if (R.M <= 0.5) X.note("Энэ горимд хөдөлгүүр ачаалал даахгүй (P_e ≈ 0): шингэрүүлэлт (λ, EGR) хэт их эсвэл ачаалал бага — тасалдалтай ажиллана", true);
    },
    onAction(k) {
      if (k === "run") { run = !run; targets(); X.act("run", { n: run ? "Зогсоох" : "Асаах", icon: run ? "pause" : "play", on: run }); if (run) X.step(0); }
      else if (k === "rec") {
        if (!run) { X.note("Эхлээд хөдөлгүүрийг асаана", true); return; }
        if (R.M <= 0.5) { X.note("Хөдөлгүүр ачаалал даахгүй байна — λ, EGR-ийг багасгаж эсвэл ачааллыг нэмнэ", true); return; }
        if (!stable()) { X.note("Заалт тогтворжоогүй байна — пульт «ТОГТВОРТОЙ» болтол хүлээнэ үү", true); return; }
        const v = (k) => +DS[k].toFixed(DEC[k]);
        S = { lam: +P.lam, ign: +P.ign, pin: +P.pin, egr: +P.egr, n: v(0), M: v(1), mf: v(2), ma: v(3), Vw: v(4), Twi: v(5), Two: v(6), Tex: v(7), NO: v(8), Qi: R.Qi / 1e3 * (v(2) / Math.max(1e-6, R.mfh)) };
        X.row([S.lam, S.ign, S.pin, S.egr, S.n, S.M, S.mf, S.ma, S.Vw, S.Twi, S.Two, S.Tex, S.NO, Math.round(R.Tb1)]); X.step(3); form(); X.note("Бүртгэлээ — балансын хүснэгтийг бөглөнө үү");
      }
      else if (k === "sweep" || k === "esw") { const L = k === "sweep"; sweep(L ? "L" : "E"); X.setParam("cv", L ? "nox" : "egr"); setChart(); }
      else if (k === "check" || k === "bal") checkBal();
    },
    tick(dt0, t) {
      const dt = Math.min(dt0, 0.05), dr = Math.min(dt0, 0.25);   // заалтын 1-р эрэмбийн хоцрогдол нь яг шийдтэй (exp) тул бодит dt-ээр
      if (run) { phi += +P.spd * dt; if (phi >= 360) phi -= 720; dirty = true; }
      const s = place(t);
      for (let k = 0; k < 10; k++) RD[k] += (TG[k] - RD[k]) * (1 - Math.exp(-dr / TAUS[k]));
      exM.emissiveIntensity = clamp((RD[7] - 420) / 450, 0, 1.3); tcM.emissiveIntensity = clamp((RD[7] - 350) / 400, 0, 1.6);
      gTi.set(RD[5]); gTo.set(RD[6]); flo.position.y = 0.25 + 1.3 * RD[4] / 20 + (run ? 0.012 * Math.sin(t * 9) : 0); egrD.rotation.z = +P.egr / 25 * Math.PI / 2;
      if (pend > 0 && (pend -= dt) <= 0) { const L = P.cv === "nox"; if (L || P.cv === "egr") { sweep(L ? "L" : "E"); setChart(); } }
      if (g4(dt)) { for (let k = 0; k < 10; k++) DS[k] = RD[k] + (run ? (k >= 5 && k <= 7 ? 0.04 : Math.abs(RD[k]) * 0.0012) * NZ.g() : 0); if (run || conKey !== -1) drawCon(); }
      if (g8(dt) && dirty) { drawCam(s.i, s.xb); setL(lblS, `φ = ${nf(wrap(phi), 0)}° · x_b = ${nf(s.xb * 100, 0)} %`); dirty = false; }
    },
    read() {
      const i = idx(phi), c = R.c;
      return [["Тахир голын өнцөг φ", nf(wrap(phi), 1), "°"], ["Шатсан хувь x_b", nf(c.xb[i] * 100, 0), "%"], ["Дундаж T / шатаагүй T_u", `${nf(c.Tg[i], 0)} / ${nf(c.Tu[i], 0)}`, "K"],
        ["Шатсан хийн T (анх / сүүлд шатсан)", `${nf(BUF.T[0][i] || NaN, 0)} / ${nf(BUF.T[Math.max(0, R.z.n - 1)][i] || NaN, 0)}`, "K"], ["T_ад (CA50-ийн T_u, p)", nf(R.Tad, 0), "K"], ["T_b,max", nf(R.Tb1, 0), "K"],
        ["NO (загвар, нойтон)", nf(R.NO, 0), "ppm"], ["Шаталтын үргэлжлэл Δφ", nf(R.dur, 0), "°"], ["Шаталтын бүрэн байдал η_c", nf(R.etac * R.xbE * 100, 1), "%"], ["IMEP_n", nf(c.imepN, 2), "бар"],
        ["CA50", nf(c.ca50, 1), "°"], ["Заалт", run ? (stable() ? "тогтвортой" : "тогтворжиж байна") : "зогссон"], ["Бүртгэл", S ? `λ ${S.lam}, p_in ${S.pin}, EGR ${S.egr} %` : "—"]];
    },
    busy: () => run,
    snap: () => ({ phi: +phi.toFixed(1), run, S, inp, shown, pins: [...pins] }),
    load(s) {
      if (!s) return; phi = clamp(+s.phi || 0, -360, 360); run = !!s.run; targets(); X.act("run", { n: run ? "Зогсоох" : "Асаах", icon: run ? "pause" : "play", on: run });
      S = s.S && typeof s.S === "object" ? Object.fromEntries(Object.entries(s.S).map(([k, v]) => [k, +v || 0])) : null;
      if (s.inp && typeof s.inp === "object") for (const k of ["pe", "qf", "qc", "qe"]) inp[k] = s.inp[k] == null ? "" : String(s.inp[k]).slice(0, 16);
      shown = !!s.shown && !!S; pins = new Set(Array.isArray(s.pins) ? s.pins.map(String) : []); form(); drawSankey(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= dyno — бүрэн ачааллын гадаад шинж, механик алдагдал, агаарын нөхцлийн засвар ======================= */
const VT = 4 * VD, ARM = 0.3;
const psat = (tc) => 0.61094 * Math.exp(17.625 * tc / (tc + 243.04));   // ханасан уурын даралт, кПа (Магнус)
// dynoPt(o, cut, cf, r) — дроссель бүрэн нээлттэй нэг цэг (2.0 л, 4 цилиндр, ε = 10.5): m_a ∝ η_v(n)·p_d/√T, IMEP = k·m_a/V_h·f(λ)·f(θ),
//   тогшилтын хязгаар KLSA(n, λ, RON, p_d, T), FMEP, PMEP → M, P, ṁ_f, BSFC, T_ян. cut — тасалсан цилиндр (Морз), cf — цилиндр бүрийн IMEP-ийн зөрүү; r-д бичнэ (шинэ объект үүсгэхгүй)
function dynoPt(o, cut, cf, r) {
  const N = o.n / 1000, Tk = o.ta + 273.15, pd = o.pa - o.rh / 100 * psat(o.ta);
  const ev0 = 0.78 + 0.14 * Math.exp(-(((o.n - 4200) / 2000) ** 2)) - 0.03 * Math.exp(-(((o.n - 2400) / 600) ** 2));
  const ma = ev0 * 1.1576 * VD * (pd / 99) * Math.sqrt(298 / Tk);   // кг/цикл/цилиндр (1.1576 кг/м³ — 99 кПа, 25 °C)
  const fl = 1 - 1.6 * (o.lam - 0.88) ** 2, mbt = 12 + 3.6 * N + 18 * Math.abs(o.lam - 0.9), fs = Math.max(0, 1 - 0.00035 * (o.ign - mbt) ** 2);
  const kl = 4 + 5.5 * N + 25 * Math.max(0, 1 - o.lam) + 1.5 * (o.ron - 95) + 0.25 * (99 - pd) - 0.12 * (o.ta - 25);
  const imep = 1.277e6 * ma / VD * fl * fs / 1e5, fmep = fmepOf(o.n), pmep = 0.1 + 0.015 * N * N, dead = 0.15 + 0.02 * N;
  let si = 0; for (let i = 0; i < 4; i++) si += i === cut ? -dead : imep * (cf ? cf[i] : 1);
  const bmep = si / 4 - fmep - pmep, M = bmep * 1e5 * VT / (4 * Math.PI), P = 2 * Math.PI * o.n / 60 * M, mf = ma / (AFR * o.lam) * (cut >= 0 ? 3 : 4) * o.n / 120;
  r.N = N; r.pd = pd; r.ev = ev0 * Math.sqrt(Tk / 298); r.ma = ma; r.imep = imep; r.fmep = fmep; r.pmep = pmep; r.bmep = bmep; r.M = M; r.P = P; r.mf = mf;
  r.bsfc = P > 100 ? mf * 3.6e9 / P : NaN; r.mbt = mbt; r.kl = kl; r.kn = o.ign > kl + 0.5; r.ki = Math.max(0, o.ign - kl);
  r.egt = 650 + 40 * N + 6 * clamp(mbt - o.ign, -10, 30) - 600 * Math.max(0, 1 - o.lam) + 150 * Math.max(0, o.lam - 1);
  return r;
}
// засварын коэффициент: ISO 1585 (ECE R85) α = (99/p_d)^1.2·(T/298)^0.6; SAE J1349 CF = 1.18·(99/p_d)·√(T/298) − 0.18; DIN 70020 K = (101.3/p)·√(T/293)
function corrOf(std, pa, ta, rh) {
  const Tk = ta + 273.15, pd = pa - rh / 100 * psat(ta);
  return std === "sae" ? 1.18 * (99 / pd) * Math.sqrt(Tk / 298) - 0.18 : std === "din" ? (101.3 / pa) * Math.sqrt(Tk / 293) : (99 / pd) ** 1.2 * (Tk / 298) ** 0.6;
}
const STDN = { iso: "ISO 1585", sae: "SAE J1349", din: "DIN 70020" };

ICE.dyno = (X) => {
  const P = X.p, EXd = -3.2, EYd = 2.35, XD = 2.9;
  let seed = newSeed(), CF = [1, 1, 1, 1], NZ = rng(1);
  const gen = () => { const r = rng(seed); CF = [0, 1, 2, 3].map(() => 1 + clamp(r.g() * 0.018, -0.04, 0.04)); NZ = rng(seed ^ 0x2545f491); };
  const OPV = { n: 0, lam: 1, ign: 12, ron: 95, pa: 87, ta: 20, rh: 40 }, LIVE = {}, TMP = {};
  const setOP = (n) => { OPV.n = Math.max(1, n); OPV.lam = +P.lam; OPV.ign = +P.ign; OPV.ron = +P.ron; OPV.pa = +P.pa; OPV.ta = +P.ta; OPV.rh = +P.rh; return OPV; };
  /* ---- 3D: туршилтын стенд ---- */
  X.tag(X.add(X.rbox(12.6, 0.35, 3.2, 0.05, "#3f4652", { m: 0.5, r: 0.5 }), -0.6, 0, 0), "Туршилтын ширэм суурь (T-ховилтой)");
  X.add(new T.Mesh(mergeG([-1.0, 0, 1.0].map((z) => [new T.BoxGeometry(12.3, 0.02, 0.09), M4(-0.6, 0.36, z)])), X.mat("#111827", { r: 0.8 })));
  const E = engine4(X, {}); X.add(E.g, EXd, EYd, 0);
  const mt = []; for (const x of [-1.6, 1.6]) for (const z of [-1, 1]) mt.push([new T.BoxGeometry(0.3, 1.75, 0.3), M4(EXd + x, 0.35 + 0.875, z * 1.22)], [new T.BoxGeometry(0.3, 0.16, 0.22), M4(EXd + x, 2.08, z * 1.1)]);
  X.tag(X.add(new T.Mesh(mergeG(mt), X.mat("#1e3a8a", { m: 0.4, r: 0.5 }))), "Хөдөлгүүрийн тулгуур (резин дэвсгэртэй)");
  const bhG = new T.CylinderGeometry(1.38, 0.55, 0.5, 32, 1, true); bhG.rotateZ(Math.PI / 2);
  X.tag(X.add(new T.Mesh(bhG, own(X, "#4b5563", { m: 0.5, r: 0.45, side: true })), -0.45, EYd, 0), "Холбох хонх (адаптер)");
  const car = new T.Group(); X.add(car, 0.75, EYd, 0);
  car.add(new T.Mesh(mergeG([[cylG(0.1, 1.5, 16, "x")], [cylG(0.28, 0.08, 20, "x"), M4(-0.9, 0, 0)], [cylG(0.28, 0.08, 20, "x"), M4(0.9, 0, 0)], [new T.BoxGeometry(0.22, 0.42, 0.1), M4(-0.75, 0, 0)], [new T.BoxGeometry(0.22, 0.1, 0.42), M4(-0.68, 0, 0)], [new T.BoxGeometry(0.22, 0.42, 0.1), M4(0.75, 0, 0)], [new T.BoxGeometry(0.22, 0.1, 0.42), M4(0.68, 0, 0)]]), X.mat("#9ca3af", { m: 0.85, r: 0.3 })));
  const cmk = X.box(0.18, 0.06, 0.06, "#facc15"); cmk.position.set(0, 0.1, 0); car.add(cmk); X.tag(car, "Кардан гол (2 загалмайт холбоос)");
  const grG = new T.CylinderGeometry(0.5, 0.5, 1.9, 24, 1, true, 0, Math.PI); grG.rotateZ(Math.PI / 2);
  X.tag(X.add(new T.Mesh(grG, own(X, "#f97316", { op: 0.28, r: 0.5, side: true })), 0.75, EYd, 0), "Кардангийн хамгаалалтын бүрээс");
  // эргүүлэг гүйдлийн тоормос: зүсэлттэй статор, араат ротор, өдөөх ороомог, савлуур, гар ба ачааллын мэдрэгч
  const dy = new T.Group(); X.add(dy, XD, EYd, 0);
  const stG = new T.CylinderGeometry(1.15, 1.15, 2.0, 44, 1, true, Math.PI / 2, 1.5 * Math.PI); stG.rotateZ(Math.PI / 2);
  dy.add(new T.Mesh(stG, own(X, "#1d4ed8", { m: 0.5, r: 0.4, side: true }))); dy.add(new T.Mesh(mergeG([[cylG(1.18, 0.08, 44, "x"), M4(-1.0, 0, 0)], [cylG(1.18, 0.08, 44, "x"), M4(1.0, 0, 0)]]), X.mat("#1e40af", { m: 0.5, r: 0.4 })));
  const gs = new T.Shape(); for (let i = 0; i <= 64; i++) { const a = i / 64 * TAU, rr0 = (i % 4) < 2 ? 0.95 : 0.8; i ? gs.lineTo(rr0 * Math.cos(a), rr0 * Math.sin(a)) : gs.moveTo(rr0, 0); }
  const rgG = new T.ExtrudeGeometry(gs, { depth: 0.18, bevelEnabled: false, curveSegments: 2 }); rgG.translate(0, 0, -0.09); rgG.rotateY(Math.PI / 2);
  const rotM = own(X, "#9aa3ae", { m: 0.8, r: 0.3, e: "#ff4d00", ei: 0 }), rotor = new T.Group(); dy.add(rotor);
  rotor.add(new T.Mesh(mergeG([[rgG, M4(-0.45, 0, 0)], [rgG.clone(), M4(0.45, 0, 0)], [cylG(0.12, 2.6, 16, "x")]]), rotM));
  dy.add(new T.Mesh(new T.TorusGeometry(0.72, 0.1, 10, 40).rotateY(Math.PI / 2), X.mat("#b45309", { m: 0.6, r: 0.4 })));
  dy.add(new T.Mesh(mergeG([[new T.BoxGeometry(0.5, 1.5, 1.4), M4(-1.25, -1.25, 0)], [new T.BoxGeometry(0.5, 1.5, 1.4), M4(1.25, -1.25, 0)], [cylG(0.3, 0.5, 20, "x"), M4(-1.25, 0, 0)], [cylG(0.3, 0.5, 20, "x"), M4(1.25, 0, 0)],
    [new T.BoxGeometry(0.14, 0.14, 1.9), M4(0, 0, -2.05)], [new T.BoxGeometry(0.4, 1.6, 0.4), M4(0, -1.25, -3.0)]]), X.mat("#475569", { m: 0.5, r: 0.45 })));
  const lc = X.box(0.26, 0.36, 0.26, "#e5e7eb", { m: 0.7, r: 0.3 }); lc.position.set(0, -0.45, -3.0); dy.add(lc);
  X.tag(dy, "Эргүүлэг гүйдлийн тоормос: араат ротор өдөөх ороомгийн соронзон оронд эргэж, эргүүлэг гүйдлээр тоормослоно (дулааныг ус авна)"); X.tag(lc, "Ачааллын мэдрэгч: савлуурын гар L = 0.3 м → M = F·L");
  X.add(new T.Mesh(mergeG([[tubeG([[XD - 0.5, 1.0, -0.7], [XD - 0.6, 0.55, -1.6], [XD - 0.9, 0.5, -3.1]], 0.07, 20, 8)], [tubeG([[XD + 0.5, 1.0, -0.7], [XD + 0.6, 0.55, -1.6], [XD + 0.9, 0.5, -3.1]], 0.07, 20, 8)]]), X.mat("#2563eb", { r: 0.6 })));
  // яндан соруулга, LFE, түлшний жинлүүр, цаг агаарын станц
  X.add(new T.Mesh(tubeG([[EXd + 2.6, EYd - 1.9, -1.4], [EXd + 3.4, 0.55, -2.2], [EXd + 3.8, 1.4, -2.9], [EXd + 3.8, 5.4, -3.0]], 0.17, 30, 10), X.mat("#78716c", { m: 0.6, r: 0.5 })));
  X.add(new T.Mesh(tubeG([[EXd + 2.55, EYd + 1.5, 2.05], [EXd + 2.95, EYd + 1.6, 2.05], [EXd + 3.1, EYd + 2.3, 1.9], [EXd + 3.1, EYd + 2.9, 1.6]], 0.2, 24, 10), X.mat("#2d333d", { m: 0.35, r: 0.5 })));
  const lfe = new T.Group(); X.add(lfe, EXd + 3.9, EYd + 3.05, 1.6);
  lfe.add(new T.Mesh(mergeG([[cylG(0.22, 1.5, 20, "x")], [cylG(0.3, 0.1, 20, "x"), M4(-0.75, 0, 0)], [cylG(0.3, 0.1, 20, "x"), M4(0.75, 0, 0)]]), X.mat("#0f766e", { m: 0.4, r: 0.4 }))); lfe.add(new T.Mesh(new T.BoxGeometry(0.6, 0.6, 0.6).translate(1.1, 0, 0), X.mat("#1f2937", { r: 0.6 })));
  X.tag(lfe, "LFE агаарын урсгал хэмжигч ба шүүр: ṁ_агаар → η_v");
  const fb = new T.Group(); X.add(fb, -6.9, 0, 2.0); fb.add(X.rbox(1.4, 0.25, 1.2, 0.04, "#cbd5e1", { m: 0.5, r: 0.4 })); const tk = X.cyl(0.42, 0.42, 1.3, "#b91c1c", { m: 0.3, r: 0.5 }); tk.position.y = 0.25; fb.add(tk);
  const fsc = X.screen(1.1, 0.4, { px: 380, bg: "#081018" }); fsc.mesh.position.set(0, 0.13, 0.61); fb.add(fsc.mesh); X.tag(fb, "Түлшний жинлүүр (гравиметр): 50 г шатах хугацаа → ṁ_f");
  X.add(new T.Mesh(tubeG([[-6.7, 1.6, 2.0], [-5.8, 3.4, 1.8], [-4.6, 5.0, 1.5], [EXd - 0.4, EYd + 3.0, 1.3]], 0.035, 40, 6), X.mat("#ca8a04", { r: 0.5 })));
  const wx = X.device({ w: 1.3, h: 1.2, d: 0.6, color: "#f1f5f9", screen: { w: 1.1, h: 0.66, y: 0.72, px: 380, bg: "#0b1220" } }); X.add(wx.g, -7.3, 0, -0.7, 0.35); X.tag(wx.g, "Агаарын нөхцлийн станц: барометр, термометр, чийгшил хэмжигч (оролтын агаар)");
  // пульт, тогшилтын гэрэл, гадаад шинжийн самбар
  const con = X.device({ w: 2.5, h: 1.5, d: 1.1, color: "#e2e8f0", screen: { w: 2.3, h: 1.12, y: 0.84, px: 720, bg: "#0b1220" } }); X.add(con.g, 6.3, 0, 1.5, -0.55); X.tag(con.g, "Удирдлагын пульт: тоормос n-ийг барина, дроссель 100 %");
  const lampM = own(X, "#7f1d1d", { r: 0.4, e: "#ff1f1f", ei: 0 }), lamp = new T.Mesh(new T.SphereGeometry(0.12, 16, 10), lampM); lamp.position.set(0.9, 1.62, 0); con.g.add(lamp); X.tag(lamp, "Тогшилтын гэрэл (тогшилтын мэдрэгч)");
  const wb = board(X, 3.6, 2.2, { px: 900, y: 1.7 }); X.add(wb.g, 5.7, 0, -1.6, -0.45); X.tag(wb.g, "Гадаад шинжийн дэлгэц: M(n), P(n)");
  X.label("Эргүүлэг гүйдлийн тоормос", [XD, 3.9, 0]); X.label("Кардан", [0.75, 3.1, 0.5]); X.label("Түлшний жинлүүр", [-6.9, 2.4, 2.0]); X.label("LFE", [EXd + 3.9, EYd + 3.6, 1.6]); X.label("Ачааллын мэдрэгч", [XD, 1.6, -3.0]);
  const lbl = X.label("", [EXd, EYd + 4.2, 0], { cls: "big" });

  /* ---- төлөв ---- */
  const REC = [], MO = { n: 0, lam: 1, ign: 0, bp: 0, cut: [null, null, null, null], fp: null }, CUR = [[0, 0]], CURP = [[0, 0]];
  const st = { on: false, n: 0, rot: 0, M: 0, egt: 25, meas: null, morse: null, kt: 0, fm: 3000, used: new Set() };
  let inp = { pc: "", mc: "", val: "" }, dirtyB = true, conK = "";
  const g10 = gate(10), g4 = gate(4);
  function bestAt(n, a) {   // тухайн n ба агаарын нөхцөлд λ, θ-г тааруулсан тогшилтгүй хамгийн их момент
    const o = { n, lam: 1, ign: 0, ron: a.ron, pa: a.pa, ta: a.ta, rh: a.rh }; let best = -1e9, bl = 1, bi = 0;
    for (let j = 0; j <= 20; j++) { o.lam = 0.8 + j * 0.01; o.ign = 0; dynoPt(o, -1, CF, TMP); o.ign = Math.max(0, Math.min(TMP.mbt, TMP.kl)); dynoPt(o, -1, CF, TMP); if (TMP.M > best) { best = TMP.M; bl = o.lam; bi = o.ign; } }
    return { M: best, lam: bl, ign: bi };
  }
  function start(on) { st.on = on; if (on && st.n < 800) st.n = 800; X.act("start", { n: on ? "Зогсоох" : "Асаах", icon: on ? "pause" : "play", on }); if (on) X.step(1); else { st.meas = null; st.morse = null; } }
  function measure() {
    if (st.morse) return X.note("Морзын сорил явж байна", true); if (!st.on) start(true);
    st.meas = { t: 0, ph: "wait", m0: st.fm, t50: 0 }; X.note(`${P.n} эрг/мин: тоормос эргэлтийг барьж тогтворжуулна, дараа нь 50 г түлшний хугацааг хэмжинэ`);
  }
  function finishMeas() {
    const o = setOP(+P.n), r = dynoPt(o, -1, CF, {}), F = r.M / ARM * (1 + 0.002 * NZ.g()), M = F * ARM, Pk = 2 * Math.PI * o.n / 60 * M / 1e3, t50 = 50 / (r.mf * 1e3) * (1 + 0.002 * NZ.g());
    const bs = 50 / t50 * 3600 / Pk, ev = r.ev * (1 + 0.003 * NZ.g()), b = bestAt(o.n, o), cf = corrOf(P.std, o.pa, o.ta, o.rh);
    const q = { n: o.n, lam: o.lam, ign: o.ign, ron: o.ron, pa: o.pa, ta: o.ta, rh: o.rh, F: +F.toFixed(1), M: +M.toFixed(2), P: +Pk.toFixed(2), t50: +t50.toFixed(2), bsfc: +bs.toFixed(1), ev: +(ev * 100).toFixed(1), kn: r.kn, q: M / b.M };
    REC.push(q); if (REC.length > 40) REC.shift();
    X.row(["Бүрэн ачаалал", q.n, q.lam, q.ign, q.F, q.M, q.P, q.t50, q.bsfc, q.ev, +cf.toFixed(3), r.kn ? "ТОГШИЛТ — хүчингүй" : q.q > 0.995 ? "оновчтой" : `хамгийн ихээс ${nf(100 * (1 - q.q), 1)} % бага`]);
    if (r.kn) X.note("Энэ цэгт тогшилт илэрсэн — θ-г хоцрооно уу (хэмжилт хүчингүй)", true);
    const cov = new Set(REC.filter((z) => !z.kn && z.n >= 1500 && z.n <= 6000).map((z) => z.n)).size; if (cov >= 8) X.step(4);
    dirtyB = true; if (P.cv === "wot" || P.cv === "bsfc") setChart();
  }
  function morse() {
    if (st.meas) return X.note("Хэмжилт явж байна", true); if (!st.on) start(true);
    st.morse = { k: -1, t: 0, ph: 0 }; MO.n = +P.n; MO.lam = +P.lam; MO.ign = +P.ign; MO.cut.fill(null); MO.fp = null; X.note("Морзын сорил: цилиндрүүдийг ээлжлэн тасалж, тоормос эргэлтийг тогтмол барина");
  }
  function morseStep() {
    const m = st.morse, o = setOP(MO.n), r = dynoPt(o, m.k, CF, TMP), M = r.M * (1 + 0.002 * NZ.g()), Pw = 2 * Math.PI * o.n / 60 * M;
    if (m.k < 0) { MO.bp = Pw; X.row(["Морз: 4 цилиндр", o.n, o.lam, o.ign, +(M / ARM).toFixed(1), +M.toFixed(2), +(Pw / 1e3).toFixed(2), "", "", "", "", "суурь BP"]); }
    else { MO.cut[m.k] = Pw; X.row([`Морз: ${m.k + 1}-р цил. таслав`, o.n, o.lam, o.ign, +(M / ARM).toFixed(1), +M.toFixed(2), +(Pw / 1e3).toFixed(2), "", "", "", "", `IP${m.k + 1} = ${nf((MO.bp - Pw) / 1e3, 2)} кВт`]); }
    if (m.k >= 3) {
      const ip = MO.cut.map((c) => MO.bp - c), IP = ip.reduce((s, v) => s + v, 0), FP = IP - MO.bp, mep = (w) => w * 120 / (VT * MO.n) / 1e5;
      setOP(MO.n); dynoPt(OPV, -1, CF, TMP); MO.fp = { ip, IP, FP, fm: mep(FP), tru: TMP.fmep + TMP.pmep };
      X.row(["Морз — дүн", MO.n, MO.lam, MO.ign, "", "", +(IP / 1e3).toFixed(2), "", "", "", "", `FP = ${nf(FP / 1e3, 2)} кВт → FMEP+PMEP ≈ ${nf(mep(FP), 2)} бар; η_m = ${nf(100 * MO.bp / IP, 1)} %`]);
      X.result(`<b>Морзын сорил (${MO.n} эрг/мин):</b> IP = Σ(BP − BP<sub>−i</sub>) = ${nf(IP / 1e3, 2)} кВт, BP = ${nf(MO.bp / 1e3, 2)} кВт → механик алдагдал FP = ${nf(FP / 1e3, 2)} кВт, ` +
        `η<sub>m</sub> = BP/IP = ${nf(100 * MO.bp / IP, 1)} %, FMEP + PMEP ≈ ${nf(mep(FP), 2)} бар. Загварын бодит утга ${nf(MO.fp.tru, 2)} бар — Морзын арга тасалсан цилиндрийн шахалт-тэлэлтийн (дулааны) алдагдал ба яндангийн долгионы өөрчлөлтийг үрэлтэд оруулдаг тул бага зэрэг их гаргана.`);
      st.morse = null; X.step(5); if (P.cv === "morse") setChart(); else X.setParam("cv", "morse"), setChart();
    } else { m.k++; m.t = 0; }
  }
  function sweepChart(kind) {
    const o = setOP(+P.n), a = [], b = [], c = [];
    if (kind === "mbt") {
      let mb = 0, kl = 0; for (let j = 0; j <= 90; j++) { o.ign = j * 0.5; dynoPt(o, -1, CF, TMP); (TMP.kn ? b : a).push([o.ign, TMP.M]); mb = TMP.mbt; kl = TMP.kl; } o.ign = +P.ign; dynoPt(o, -1, CF, TMP);
      chart(X, { x: "Асаалтын өнцөг θ, ° ДҮЦ-ээс өмнө", y: "M, Н·м", type: "both", series: [{ n: "Тогшилтгүй", c: "#16a34a" }, { n: "Тогшилттой", c: "#dc2626" }, { n: "Одоо", c: "#f97316" }], lines: [{ x: +mb.toFixed(1), n: `MBT ${nf(mb, 1)}°`, c: "#2563eb" }, { x: +kl.toFixed(1), n: `тогшилтын хязгаар ${nf(kl, 1)}°`, c: "#dc2626" }] });
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, [[+P.ign, TMP.M]]);
    } else {
      let mx = 0, mn = 1e9; const rows = [];
      for (let j = 0; j <= 40; j++) { o.lam = 0.8 + j * 0.01; o.ign = 0; dynoPt(o, -1, CF, TMP); o.ign = Math.max(0, Math.min(TMP.mbt, TMP.kl)); dynoPt(o, -1, CF, TMP); rows.push([o.lam, TMP.M, TMP.bsfc]); mx = Math.max(mx, TMP.M); mn = Math.min(mn, TMP.bsfc); }
      const lM = rows.find((q) => q[1] === mx)[0], lB = rows.find((q) => q[2] === mn)[0];
      chart(X, { x: "λ (θ тус бүрт min(MBT, тогшилтын хязгаар))", y: "Харьцангуй, %", type: "line", series: [{ n: "M / M_max", c: "#2563eb" }, { n: "BSFC / BSFC_min", c: "#ea580c" }, { n: "Одоо", c: "#0f172a" }], lines: [{ x: +lM.toFixed(2), n: `M_max λ = ${lM.toFixed(2)}`, c: "#2563eb" }, { x: +lB.toFixed(2), n: `BSFC_min λ = ${lB.toFixed(2)}`, c: "#ea580c" }] });
      X.plotSet(0, rows.map((q) => [+q[0].toFixed(2), 100 * q[1] / mx])); X.plotSet(1, rows.map((q) => [+q[0].toFixed(2), 100 * q[2] / mn])); setOP(+P.n); dynoPt(OPV, -1, CF, TMP); X.plotSet(2, [[+P.lam, 100 * TMP.M / mx]]);
    }
  }
  function setChart() {
    const cv = P.cv; X.bars(null);
    if (cv === "mbt" || cv === "lam") { sweepChart(cv); return; }
    if (cv === "morse") {
      chart(X, { x: "Морзын сорил", y: "кВт", series: [{ n: "" }], type: "line" });
      if (MO.fp) X.bars(MO.fp.ip.map((v, i) => [`IP цил.${i + 1}`, +(v / 1e3).toFixed(2), "#2563eb"]).concat([["ΣIP", +(MO.fp.IP / 1e3).toFixed(2), "#7c3aed"], ["BP", +(MO.bp / 1e3).toFixed(2), "#16a34a"], ["FP (Морз)", +(MO.fp.FP / 1e3).toFixed(2), "#dc2626"], ["FP (загвар)", +(MO.fp.tru * 1e5 * VT * MO.n / 120 / 1e3).toFixed(2), "#94a3b8"]]));
      return;
    }
    const ok = REC.filter((q) => !q.kn).sort((a, b) => a.n - b.n), kn = REC.filter((q) => q.kn), cf = (q) => corrOf(P.std, q.pa, q.ta, q.rh);
    if (cv === "bsfc") {
      chart(X, { x: "n, эрг/мин", y: "BSFC, г/кВт·ц; η_v, %", type: "both", series: [{ n: "BSFC", c: "#ea580c" }, { n: "η_v, %", c: "#0891b2" }] });
      X.plotSet(0, ok.map((q) => [q.n, q.bsfc])); X.plotSet(1, ok.map((q) => [q.n, q.ev]));
    } else {
      chart(X, { x: "n, эрг/мин", y: "M, Н·м; P, кВт", type: "both", series: [{ n: "M", c: "#93c5fd" }, { n: `M ${STDN[P.std]}`, c: "#1d4ed8" }, { n: "P", c: "#86efac" }, { n: `P ${STDN[P.std]}`, c: "#15803d" }, { n: "тогшилт", c: "#dc2626" }] });
      X.plotSet(0, ok.map((q) => [q.n, q.M])); X.plotSet(1, ok.map((q) => [q.n, q.M * cf(q)])); X.plotSet(2, ok.map((q) => [q.n, q.P])); X.plotSet(3, ok.map((q) => [q.n, q.P * cf(q)])); X.plotSet(4, kn.map((q) => [q.n, q.M]));
    }
  }
  function drawCon() {
    const r = LIVE, Pk = 2 * Math.PI * st.n / 60 * st.M / 1e3, a = corrOf("iso", +P.pa, +P.ta, +P.rh), kn = st.on && r.kn && st.n > 700;
    con.scr.set((c, W, Hh) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, Hh);
      txt(c, st.morse ? `МОРЗ: ${st.morse.k < 0 ? "4 цилиндр" : st.morse.k + 1 + "-р цилиндр тасарсан"}` : st.meas ? (st.meas.ph === "fuel" ? "ТҮЛШ ХЭМЖИЖ БАЙНА…" : "ТОГТВОРЖУУЛЖ БАЙНА…") : st.on ? "ДРОССЕЛЬ 100 % · ТООРМОС n-ИЙГ БАРИНА" : "ЗОГССОН", 16, 24, { f: F(21, 800), c: st.on ? "#7dffb2" : "#94a3b8" });
      const L = [["n", `${nf(st.n, 0)} эрг/мин`], ["M", `${st.M.toFixed(1)} Н·м`], ["P", `${Pk.toFixed(1)} кВт`], ["λ", (+P.lam).toFixed(2)], ["θ", `${(+P.ign).toFixed(1)}°`], ["Тогшилт", kn ? `ТИЙМ (${nf(r.ki, 1)}°)` : "үгүй"], ["T_ян", `${nf(st.egt, 0)} °C`], ["ṁ_f", `${st.on ? (r.mf * 1e3).toFixed(2) : "0.00"} г/с`], ["p_d", `${nf(r.pd, 2)} кПа`], ["α ISO", a.toFixed(3)]];
      L.forEach(([n, v], k) => { const x = 18 + (k % 2) * (W / 2), y = 70 + Math.floor(k / 2) * 52; txt(c, n, x, y, { f: F(21, 700), c: "#94a3b8" }); txt(c, v, x + W / 2 - 30, y, { f: F(24, 800), c: n === "Тогшилт" && kn ? "#f87171" : "#e2e8f0", a: "right" }); });
    });
  }
  function drawSide() {
    const pd = (+P.pa) - (+P.rh) / 100 * psat(+P.ta);
    setS(wx.scr, ["АГААР", `p ${(+P.pa).toFixed(1)} кПа`, `T ${P.ta} °C · RH ${P.rh} %`, `p_d ${pd.toFixed(2)} кПа`]);
    const m = st.meas;
    fsc.set((c, W, Hh) => { c.fillStyle = "#081018"; c.fillRect(0, 0, W, Hh); txt(c, `${nf(st.fm, 1)} г`, W - 14, Hh / 2, { f: F(34, 800), c: "#7dffb2", a: "right" }); txt(c, m && m.ph === "fuel" ? `t = ${nf(m.t50 * m.t / 1.6, 1)} с` : "жин", 14, Hh / 2, { f: F(20, 700), c: "#94a3b8" }); });
  }
  function drawBoard() {
    const ok = REC.filter((q) => !q.kn).sort((a, b) => a.n - b.n), cf = (q) => corrOf(P.std, q.pa, q.ta, q.rh);
    CUR[0][0] = st.n; CUR[0][1] = st.M; CURP[0][0] = st.n; CURP[0][1] = 2 * Math.PI * st.n / 60 * st.M / 1e3;
    wb.scr.set((c, W, Hh) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, Hh); txt(c, `Гадаад шинж (бүрэн ачаалал) · ${STDN[P.std]}`, 16, 24, { f: F(22, 800) });
      gplot(c, 4, 40, W - 8, Hh - 44, [{ pts: ok.map((q) => [q.n, q.M]), c: "#93c5fd", w: 2, dots: 5 }, { pts: ok.map((q) => [q.n, q.M * cf(q)]), c: "#1d4ed8", w: 3 }, { pts: ok.map((q) => [q.n, q.P]), c: "#86efac", w: 2, dots: 5 }, { pts: ok.map((q) => [q.n, q.P * cf(q)]), c: "#15803d", w: 3 },
        { pts: st.on ? CUR : [], c: "#f97316", dots: 8, line: false }, { pts: st.on ? CURP : [], c: "#f97316", dots: 8, line: false }], { xr: [1000, 6500], yr: [0, 220], xl: "n, эрг/мин", yl: "M, Н·м (цэнхэр) · P, кВт (ногоон)", fs: 17 });
    });
    dirtyB = false;
  }
  function form() {
    const h = `<div style="font-size:12.5px;line-height:1.35"><b>Туршилтын тайлан</b> (засварын стандарт — график дээр сонгосон)` +
      `<div style="display:grid;gap:6px;margin-top:6px"><label style="display:grid;gap:2px"><span>Засварласан хамгийн их чадал P<sub>max</sub></span><span style="display:flex;gap:6px;align-items:center"><input type="number" inputmode="decimal" step="0.1" data-h="pc" value="${inp.pc === "" ? "" : +inp.pc}" style="font:inherit;padding:6px 8px;min-height:36px;width:100%;border:1px solid #cbd5e1;border-radius:8px"><span>кВт</span></span></label>` +
      `<label style="display:grid;gap:2px"><span>Засварласан хамгийн их момент M<sub>max</sub></span><span style="display:flex;gap:6px;align-items:center"><input type="number" inputmode="decimal" step="0.1" data-h="mc" value="${inp.mc === "" ? "" : +inp.mc}" style="font:inherit;padding:6px 8px;min-height:36px;width:100%;border:1px solid #cbd5e1;border-radius:8px"><span>Н·м</span></span></label>` +
      `<label style="display:grid;gap:2px"><span>P<sub>max</sub> цэгийн α (ISO 1585) 0.93–1.07 мужид байна уу?</span><select data-h="val" style="font:inherit;padding:6px;min-height:36px;border-radius:8px;border:1px solid #cbd5e1"><option value="">— сонгох —</option><option value="yes"${inp.val === "yes" ? " selected" : ""}>Тийм — засвар хүчинтэй</option><option value="no"${inp.val === "no" ? " selected" : ""}>Үгүй — нөхцлийг тайланд заавал бичнэ</option></select></label></div>` +
      `<div style="margin-top:8px"><button type="button" class="lab-btn" data-act="rep"><span>Тайлан шалгах</span></button></div></div>`;
    const box = X.ui(h), upd = (e) => { const t = e.target; if (t && t.dataset && t.dataset.h) { inp[t.dataset.h] = t.value; X.sync(); } }; box.oninput = upd; box.onchange = upd;
  }
  function report() {
    const ok = REC.filter((q) => !q.kn); if (ok.length < 3) { X.note("Эхлээд дор хаяж 3 тогшилтгүй цэг хэмжинэ («Цэг хэмжих»)", true); return; }
    const cf = (q) => corrOf(P.std, q.pa, q.ta, q.rh); let iP = ok[0], iM = ok[0]; for (const q of ok) { if (q.P * cf(q) > iP.P * cf(iP)) iP = q; if (q.M * cf(q) > iM.M * cf(iM)) iM = q; }
    const Pc = iP.P * cf(iP), Mc = iM.M * cf(iM), aI = corrOf("iso", iP.pa, iP.ta, iP.rh), valid = aI >= 0.93 && aI <= 1.07, uP = parseFloat(String(inp.pc).replace(",", ".")), uM = parseFloat(String(inp.mc).replace(",", "."));
    const qm = ok.reduce((s, q) => s + q.q, 0) / ok.length, nk = REC.length - ok.length, cov = new Set(ok.filter((z) => z.n >= 1500 && z.n <= 6000).map((z) => z.n)).size;
    const sQ = Math.max(0, Math.round(40 * clamp((qm - 0.9) / 0.1, 0, 1)) - 5 * nk), sC = Math.min(20, Math.round(2.5 * cov)), eP = Math.abs(uP - Pc) / Pc, eM = Math.abs(uM - Mc) / Mc;
    const sP = eP <= 0.015 ? 15 : eP <= 0.04 ? 7 : 0, sM = eM <= 0.015 ? 15 : eM <= 0.04 ? 7 : 0, sV = inp.val === (valid ? "yes" : "no") ? 10 : 0, sc = sQ + sC + sP + sM + sV;
    const cmp = ["iso", "sae", "din"].map((s) => `${STDN[s]}: ${nf(iP.P * corrOf(s, iP.pa, iP.ta, iP.rh), 1)} кВт (×${corrOf(s, iP.pa, iP.ta, iP.rh).toFixed(3)})`).join(", ");
    X.result(`<b>Тайлан (${STDN[P.std]}):</b> P<sub>max</sub> = ${nf(iP.P, 2)} × ${cf(iP).toFixed(3)} = <b>${nf(Pc, 1)} кВт</b> @ ${iP.n} эрг/мин (таны ${Number.isFinite(uP) ? uP : "—"} ${sP === 15 ? "✓" : "✗"}); ` +
      `M<sub>max</sub> = ${nf(iM.M, 1)} × ${cf(iM).toFixed(3)} = <b>${nf(Mc, 1)} Н·м</b> @ ${iM.n} эрг/мин (таны ${Number.isFinite(uM) ? uM : "—"} ${sM === 15 ? "✓" : "✗"}). ` +
      `α<sub>ISO</sub> = ${aI.toFixed(3)} → ${valid ? "0.93–1.07 мужид, засвар хүчинтэй" : "мужаас гадуур: ISO 1585-ын дагуу засварласан утгыг өгөхдөө туршилтын p, T-г тайланд заавал бичнэ"} (${sV ? "✓" : "✗"}). Стандартуудын харьцуулалт: ${cmp}. ` +
      `Тааруулгын чанар: хэмжсэн M нь тухайн n-д боломжит хамгийн их моментын дунджаар ${nf(qm * 100, 1)} %${nk ? `, тогшилттой ${nk} цэг (−${5 * nk})` : ""}; 1500–6000 эрг/минд ${cov} цэг. <b>Оноо: ${sc}/100</b> (тааруулга ${sQ}/40, хамрах ${sC}/20, тайлан ${sP + sM + sV}/40).`);
    X.step(6);
  }
  const I = {
    title: "Хөдөлгүүрийн тоормосны стенд: бүрэн ачааллын гадаад шинж, механик алдагдал, агаарын нөхцлийн засвар",
    goal: "Эргүүлэг гүйдлийн тоормостой стенд дээр 2.0 л, 4 цилиндрт бензин хөдөлгүүрийг <b>дроссель бүрэн нээлттэй</b> ажиллуулж, эргэлтийн цэг бүрт λ ба асаалтыг <b>MBT / тогшилтын хязгаар</b>-т тааруулан <b>M(n), P(n) = 2πnM, BSFC(n), η<sub>v</sub>(n)</b>-ийг хэмжих; <b>Морзын сорил</b>-оор механик алдагдлыг олох; агаарын даралт, T, чийгшлийг оруулж <b>ISO 1585 / SAE J1349</b> (DIN 70020-тай харьцуулж) засварласан чадал, моментыг тайлагнах.",
    kit: ["Эргүүлэг гүйдлийн тоормос (савлуурт статор, гар L = 0.3 м, ачааллын мэдрэгч)", "2.0 л, 4 цилиндрт DOHC бензин хөдөлгүүр (ε = 10.5), кардан гол", "Түлшний жинлүүр (50 г-ын хугацаа), LFE агаарын урсгал хэмжигч", "Барометр, термометр, чийгшил хэмжигч", "Удирдлагын пульт: асаалт, λ, тогшилтын мэдрэгч, T_ян"],
    theory: "<p><b>Тоормосны хэмжилт:</b> M = F·L (L = 0.3 м); P<sub>e</sub> = 2πnM/60; BMEP = 4πM/V<sub>h</sub> (4 тактад); ṁ<sub>f</sub> = 50 г / t<sub>50</sub>; BSFC = ṁ<sub>f</sub>/P<sub>e</sub> (г/кВт·ц); η<sub>e</sub> = 3600/(BSFC·H<sub>u</sub>), H<sub>u</sub> = 43.5 МДж/кг; η<sub>v</sub> = ṁ<sub>агаар</sub>/(ρ<sub>a</sub>V<sub>h</sub>n/120).</p>" +
      "<p><b>Загвар (сургалтын тохируулга):</b> η<sub>v</sub>(n) = 0.78 + 0.14·exp[−((n − 4200)/2000)²] − 0.03·exp[−((n − 2400)/600)²] (оролтын долгионы тохируулга); m<sub>a</sub> ∝ η<sub>v</sub>·p<sub>d</sub>/√T; IMEP ∝ m<sub>a</sub>·f(λ)·f(θ), f(λ) = 1 − 1.6(λ − 0.88)² — хамгийн их момент λ ≈ 0.88, хамгийн бага BSFC λ ≈ 1.1; f(θ) = 1 − 0.00035(θ − θ<sub>MBT</sub>)², θ<sub>MBT</sub> = 12 + 3.6·n/1000 + 18|λ − 0.9| °; тогшилтын хязгаар нь бага эргэлтэд, өндөр T-д, бага октанд MBT-ээс эрт болдог (KLSA < MBT → тогшилтоор хязгаарлагдана). FMEP = 0.75 + 0.10N + 0.03N² бар (N = n/1000), PMEP = 0.1 + 0.015N² бар.</p>" +
      "<p><b>Морзын сорил:</b> тогтмол n-д цилиндр бүрийг ээлжлэн тасалж тоормосны ачааллыг бууруулан n-ийг барина: IP<sub>i</sub> = BP − BP<sub>−i</sub>, IP = ΣIP<sub>i</sub>, FP = IP − BP, η<sub>m</sub> = BP/IP. Тасалсан цилиндрийн шахалт-тэлэлтийн алдагдал ба насосны алдагдал FP-д орж, үрэлтийг бага зэрэг их гаргана.</p>" +
      "<p><b>Агаарын нөхцлийн засвар</b> (жишиг: p<sub>d</sub> = 99 кПа хуурай агаар, 25 °C): p<sub>d</sub> = p − φ·p<sub>s</sub>(T), p<sub>s</sub> = 0.61094·exp(17.625t/(t + 243.04)) кПа. <b>ISO 1585 / ECE R85</b> (бензин, хийн турбингүй ба турботой): α = (99/p<sub>d</sub>)<sup>1.2</sup>(T/298)<sup>0.6</sup>; 0.93 ≤ α ≤ 1.07 үед л хүчинтэй — хэтэрвэл засварласан утгын хамт туршилтын p, T-г тайланд заавал бичнэ. <b>SAE J1349:</b> CF = 1.18(99/p<sub>d</sub>)√(T/298) − 0.18 (η<sub>m</sub> = 0.85 гэж үзсэн). <b>DIN 70020</b> (хуучин): K = (1013/p)√(T/293) — нийт даралт, 20 °C тул ≈ 3–5 % их гаргана. P<sub>засв</sub> = CF·P<sub>ажиг</sub>, M<sub>засв</sub> = CF·M<sub>ажиг</sub>. Улаанбаатарт (≈ 1350 м) p ≈ 86–88 кПа тул α ≈ 1.15–1.18 — мужаас гадуур.</p>",
    safety: "Кардан гол, муфтыг хамгаалалтын бүрээстэй ажиллуулж, эргэлтийн хавтгайд зогсохгүй; тоормосны хөргөлтийн усыг асаахаас өмнө шалгана (хуурай ажиллавал ротор хэт халж гэмтэнэ); яндан 900 °C хүртэл улайна; хэт эргэлт ба тогшилтын автомат зогсоолтыг идэвхтэй байлгана; түлшний жинлүүрийн шугам битүү, гал унтраагуур бэлэн; дуу чимээ 100 дБ(A) — чихэвч; яндангийн хийг гадагш соруулна.",
    steps: ["Агаарын нөхцлийг (p, T, RH) оруулж засварын коэффициентыг тооцох", "Хөдөлгүүрийг асааж, тоормосоор эргэлтийг барих (дроссель 100 %)", "Асаалтын шүүрдэлтээр MBT ба тогшилтын хязгаарыг олох", "λ-ийн шүүрдэлтээр хамгийн их моментын ба хамгийн бага BSFC-ийн хольцыг олох", "1500–6000 эрг/минд ≥ 8 цэг хэмжиж M(n), P(n), BSFC(n), η_v(n)-ийг байгуулах", "Морзын сорилоор механик алдагдлыг тодорхойлох", "Засварласан хамгийн их чадал, моментыг тайлагнаж шалгуулах"],
    params: [
      { k: "n", n: "Эргэлт n (тоормос барина)", u: "эрг/мин", min: 1000, max: 6500, step: 250, v: 2000 },
      { k: "lam", n: "Агаарын илүүдлийн коэффициент λ", min: 0.8, max: 1.2, step: 0.01, v: 1 },
      { k: "ign", n: "Асаалтын өнцөг θ (ДҮЦ-ээс өмнө)", u: "°", min: 0, max: 45, step: 0.5, v: 12 },
      { k: "ron", n: "Түлш", opts: [[91, "RON 91"], [95, "RON 95"], [98, "RON 98"]], v: 95 },
      { k: "pa", n: "Агаарын даралт p (барометр)", u: "кПа", min: 80, max: 105, step: 0.5, v: 87 },
      { k: "ta", n: "Оролтын агаарын T", u: "°C", min: 0, max: 40, step: 1, v: 20 },
      { k: "rh", n: "Харьцангуй чийгшил φ", u: "%", min: 0, max: 100, step: 5, v: 40 },
      { k: "std", n: "Засварын стандарт", opts: [["iso", "ISO 1585 (ECE R85)"], ["sae", "SAE J1349"], ["din", "DIN 70020 (хуучин)"]], v: "iso" },
      { k: "cv", n: "График", opts: [["wot", "M(n), P(n): ажиглагдсан ба засварласан"], ["bsfc", "BSFC(n) ба η_v(n)"], ["mbt", "M – θ (асаалтын шүүрдэлт)"], ["lam", "M ба BSFC – λ"], ["morse", "Морзын сорил: цилиндр бүрийн IP"]], v: "wot" },
    ],
    actions: [{ k: "start", n: "Асаах", pri: true, icon: "play" }, { k: "meas", n: "Цэг хэмжих", icon: "rec" }, { k: "msw", n: "Асаалтын шүүрдэлт", icon: "zap" }, { k: "lsw", n: "λ-ийн шүүрдэлт", icon: "drop" }, { k: "morse", n: "Морзын сорил", icon: "timer" }, { k: "check", n: "Тайлан шалгах", icon: "check" }],
    chart: { x: "n, эрг/мин", y: "M, Н·м; P, кВт", type: "both", series: [{ n: "M", c: "#93c5fd" }] },
    cols: ["Сорил", "n, эрг/мин", "λ", "θ, °", "F, Н", "M, Н·м", "P, кВт", "t₅₀г, с", "BSFC, г/кВт·ц", "η_v, %", "CF", "Тэмдэглэл"],
    view: { pos: [0.3, 8.6, 21.5], target: [-0.6, 2.4, 0] },
    reset() {
      gen(); REC.length = 0; MO.fp = null; MO.cut.fill(null); Object.assign(st, { on: false, n: 0, M: 0, egt: 25, meas: null, morse: null, kt: 0, fm: 3000 }); inp = { pc: "", mc: "", val: "" };
      setOP(0); dynoPt(OPV, -1, CF, LIVE); X.act("start", { n: "Асаах", icon: "play", on: false }); X.result(null); form(); setChart(); drawCon(); drawSide(); drawBoard();
    },
    onParam(k) {
      conK = "";
      if (k === "pa" || k === "ta" || k === "rh") { X.step(0); drawSide(); dirtyB = true; if (P.cv === "wot") setChart(); }
      if (k === "std") { dirtyB = true; setChart(); return; }
      if (k === "cv" || k === "n" || k === "lam" || k === "ign" || k === "ron") { if (k === "cv" || P.cv === "mbt" || P.cv === "lam") setChart(); }
      if (k === "ign" || k === "lam" || k === "ron") { setOP(+P.n); dynoPt(OPV, -1, CF, TMP); if (TMP.kn && TMP.ki > 6) X.note(`θ = ${P.ign}° нь тогшилтын хязгаараас ${nf(TMP.ki, 1)}° эрт — хүчтэй тогшилт`, true); }
    },
    onAction(k) {
      if (k === "start") start(!st.on);
      else if (k === "meas") measure();
      else if (k === "msw" || k === "lsw") { if (!st.on) start(true); const c = k === "msw" ? "mbt" : "lam"; X.setParam("cv", c); setChart(); X.step(k === "msw" ? 2 : 3); X.note(k === "msw" ? "Автомат асаалтын шүүрдэлт: n, λ тогтмол, θ = 0…45°" : "Автомат λ-ийн шүүрдэлт: λ = 0.80…1.20, θ-г тус бүрт тааруулав"); }
      else if (k === "morse") morse();
      else if (k === "check" || k === "rep") report();
    },
    tick(dt0, t) {
      const dt = Math.min(dt0, 0.05), dr = Math.min(dt0, 0.25), tgt = st.on ? +P.n : 0;
      st.n += clamp(tgt - st.n, -2500 * dt, 1500 * dt); if (!st.on && st.n < 300) st.n = Math.max(0, st.n - 600 * dt);
      const run = st.n > 50; setOP(st.n); dynoPt(OPV, st.morse ? st.morse.k : -1, CF, LIVE);
      st.M += ((st.on && run ? LIVE.M : 0) - st.M) * (1 - Math.exp(-dr / 0.35)); st.egt += ((st.on && run ? LIVE.egt : 25) - st.egt) * (1 - Math.exp(-dr / 2.5));
      if (st.on) st.fm -= LIVE.mf * 1e3 * dt; if (st.fm < 400) st.fm = 3000;
      st.rot += st.n / 60 * TAU * dt * 0.03; E.setCrank(st.rot); car.rotation.x = st.rot; rotor.rotation.x = st.rot;
      const kn = st.on && run && LIVE.kn; E.g.position.y = EYd + (run ? 0.005 * Math.sin(t * 70) + (kn ? 0.012 * Math.sin(t * 157) : 0) : 0);
      E.exhM.emissiveIntensity = clamp((st.egt - 450) / 350, 0, 1.4); rotM.emissiveIntensity = clamp(st.M * st.n / 9549 / 100, 0, 1) * 0.9; lampM.emissiveIntensity = kn ? (Math.sin(t * 18) > 0 ? 2 : 0.3) : 0;
      if (kn) { st.kt -= dt; if (st.kt <= 0) { st.kt = 5; X.note(`Тогшилт! θ = ${P.ign}° (хязгаар ≈ ${nf(LIVE.kl, 1)}°) — асаалтыг хоцрооно уу`, true); } } else st.kt = 0;
      const m = st.meas;
      if (m) { const atN = Math.abs(st.n - +P.n) < 3;
        if (m.ph === "wait" && atN) { m.ph = "stab"; m.t = 0; } else if (m.ph === "stab") { m.t += dt; if (!atN) m.ph = "wait"; else if (m.t > 1.0) { m.ph = "fuel"; m.t = 0; m.m0 = st.fm; m.t50 = 50 / Math.max(1e-6, LIVE.mf * 1e3); } }
        else if (m.ph === "fuel") { m.t += dt; st.fm = m.m0 - 50 * Math.min(1, m.t / 1.6); if (m.t >= 1.6) { st.meas = null; finishMeas(); } } }
      const mo = st.morse;
      if (mo) { if (Math.abs(st.n - MO.n) < 3) { mo.t += dt; if (mo.t > 1.2) morseStep(); } else if (+P.n !== MO.n) X.setParam("n", MO.n); }
      if (g10(dt)) { const ck = `${Math.round(st.n)}|${st.M.toFixed(1)}|${Math.round(st.egt)}|${LIVE.kn ? 1 : 0}|${st.meas ? st.meas.ph : ""}|${st.morse ? st.morse.k : ""}|${st.on ? 1 : 0}|${st.fm.toFixed(1)}`; if (ck !== conK) { conK = ck; drawCon(); drawSide(); } setL(lbl, st.morse ? "Морзын сорил" : st.meas ? "Хэмжиж байна" : st.on ? `${nf(st.n, 0)} эрг/мин · ${st.M.toFixed(0)} Н·м` : "Зогссон"); }
      if (g4(dt) && (dirtyB || ((st.on || run) && (Math.abs(st.n - CUR[0][0]) > 15 || Math.abs(st.M - CUR[0][1]) > 0.5)))) drawBoard();
    },
    read() {
      const r = LIVE, Pk = 2 * Math.PI * st.n / 60 * st.M / 1e3;
      return [["Эргэлт n", nf(st.n, 0), "эрг/мин"], ["Момент M", st.M.toFixed(1), "Н·м"], ["Чадал P_e", Pk.toFixed(1), "кВт"], ["BMEP", nf(st.M * 4 * Math.PI / VT / 1e5, 2), "бар"],
        ["η_v (LFE)", st.on ? nf(r.ev * 100, 1) : "—", "%"], ["ṁ_f", st.on ? (r.mf * 1e3).toFixed(2) : "—", "г/с"], ["Тогшилт", st.on && r.kn ? `тийм (+${nf(r.ki, 1)}°)` : "үгүй"], ["T_ян", nf(st.egt, 0), "°C"],
        ["p_d (хуурай агаар)", nf(r.pd, 2), "кПа"], ["α ISO 1585 / CF SAE / K DIN", ["iso", "sae", "din"].map((s) => corrOf(s, +P.pa, +P.ta, +P.rh).toFixed(3)).join(" / ")], ["Хэмжсэн цэг", String(REC.length)], ["Морз FMEP+PMEP", MO.fp ? nf(MO.fp.fm, 2) : "—", "бар"]];
    },
    busy: () => st.on || !!st.meas || !!st.morse,
    snap: () => ({ seed, rec: REC.map((q) => [q.n, q.lam, q.ign, q.ron, q.pa, q.ta, q.rh, q.F, q.M, q.P, q.t50, q.bsfc, q.ev, q.kn ? 1 : 0, +q.q.toFixed(4)]), inp }),
    load(s) {
      if (!s) return; if (s.seed >>> 0 && s.seed >>> 0 !== seed) { seed = s.seed >>> 0; gen(); }
      if (Array.isArray(s.rec)) { REC.length = 0; for (const a of s.rec.slice(-40)) if (Array.isArray(a) && a.length >= 15) { const v = a.map((x) => +x || 0); REC.push({ n: v[0], lam: v[1], ign: v[2], ron: v[3], pa: v[4], ta: v[5], rh: v[6], F: v[7], M: v[8], P: v[9], t50: v[10], bsfc: v[11], ev: v[12], kn: !!v[13], q: v[14] }); } }
      if (s.inp && typeof s.inp === "object") for (const k of ["pc", "mc"]) inp[k] = s.inp[k] == null ? "" : String(s.inp[k]).slice(0, 16); if (s.inp && (s.inp.val === "yes" || s.inp.val === "no")) inp.val = s.inp.val;
      form(); setChart(); dirtyB = true;
    },
    dispose() {},
  };
  return I;
};

L.sim("ice", (X, mode, sub) => (ICE[mode] || ICE.stroke)(X, sub));
})();
