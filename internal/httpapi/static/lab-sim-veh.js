/* surgalt.mn — лабораторийн хөдөлгүүр «veh»: авто инженерчлэл — автомашины бүтэц, дамжуулга, тоормос, түдгэлзүүлэлт, жолоодлогын динамик
   (их сургуулийн «Автомашины онол», «Автомашины бүтэц ба тооцоо» хөтөлбөрийн түвшин).
   body    — их бие (монокок / рамтай / кабриолет), хөтлөгчийн байршил FF / FR / 4WD, задаргаа; 4 жинлүүрээр тэнхлэг, дугуйн ачаалал, ХТ-ийн a, b;
             урд тэнхлэгийг өргөх аргаар ХТ-ийн өндөр h = r + ΔW·L/(W·tanθ) (SAE J874 зарчим), мушгиралтын стенд K_t = M/φ, гарцын өнцгүүд
   gearbox — 5 шатлалт гурван голт механик хурдны хайрцаг: хос арааны шүд, синхронизаторын тохирох хугацаа, Лейдерманы гадаад шинж,
             F_k = M·i_k·i_0·η/r, эсэргүүцлийн хүч, Чудаковын динамик хүчин зүйл D, араа солих цэг, авцуулгын гулсалтын ажил, нээлттэй дифференциал
   brake   — гидравлик тоормос: дөрөө, вакуум өсгөгч, тандем гол цилиндр, хуваарилагч, суппорт; p = F·i·k/A, M = 2μ·p·A·r_эф, идеал парабол,
             түгжигдэх дараалал, барьцалдалтын ашиглалт (UN R13-H Хавсралт 5), Type-0 зогсох зам, Type-I халаалт ба μ(T), булт стенд
   susp    — дөрөвний нэг машины стенд: 2 чөлөөний зэргийн загвар (RK4), хоёр шатлалт F–v амортизатор, f_n, ζ, дамжуулалт, EuSAMA шүүрдэлт,
             VDA динамометр, тав тух–барьцалдалтын «хивс» (ISO 8608 замын спектр), камберийн кинематик (MacPherson / давхар хөшүүрэг)
   dyn     — жолоодлогын динамик: ханалттай дугуйн (Pacejka) хоёр дугуйт загвар, K = (m/L)(b/C_f − a/C_r), тогтсон тойрог (ISO 4138),
             эгнээ солих ISO 3888-1 / саадаас зайлсхийх ISO 3888-2, хазайлтын хурд, β, хөмрөх босго t/(2h), ESC-ийн дифференциал тоормос
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; машиныг масштабтай загвараар (body/brake 1:4, susp 1:2, gearbox 1.5:1, dyn 1:60–1:100).
   Санамсаргүй тоо — зөвхөн seed-тэй mulberry32. Канвасыг өөрчлөгдсөн үед ≤ 10 Гц-ээр л зурна; tick дотор геометр, материал үүсгэхгүй.
   Нормативын зарим тоо, материалын шинж — сургалтын утга (theory-д тэмдэглэсэн). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE; if (!T) return;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, GV = 9.81;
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
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true; return m;
};
const mt = (X, c, o) => (typeof c === "string" ? X.mat(c, o || {}) : c);
// төвтэй цилиндр (тэнхлэг "x" | "y" | "z") ба төвтэй хайрцаг — X.cyl/X.box-оос ялгаатай нь суурь биш, төв нь эх цэг дээр
const cylA = (X, r, len, c, ax = "y", seg = 20, r2) => { const g = new T.CylinderGeometry(r2 ?? r, r, len, seg); if (ax === "x") g.rotateZ(Math.PI / 2); else if (ax === "z") g.rotateX(Math.PI / 2); return new T.Mesh(g, mt(X, c)); };
const boxC = (X, w, h, d, c) => new T.Mesh(new T.BoxGeometry(w, h, d), mt(X, c));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const setS = (scr, lines) => { const key = [].concat(lines).join("|"); if (scr._s !== key) { scr._s = key; scr.set(lines); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// kill(obj) — объектыг үзэгдлээс авч геометр, өөрийн материалыг чөлөөлнө (дахин барихын өмнө)
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
// bake(mesh) — мешийн байрлал/эргэлтийг геометрт шингээнэ (их биеийн мушгиралтын morph нэг координатад ажиллана)
function bake(m) { m.updateMatrix(); m.geometry.applyMatrix4(m.matrix); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1); m.updateMatrix(); return m; }
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const low = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, xl, yl, lines, fs, bg}) — канвас дээрх жижиг график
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
  for (const v of ticks(ya, yb, o.ny || 4)) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = fg; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of ticks(xa, xb, o.nx || 5)) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = fg; c.fillText(String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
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
  }
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: "#334155", a: "center" });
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
// заагч багаж (индикатор, манометр): 270° шкал; нүүр +z тийш → {g, set(v)}
function gauge(X, o = {}) {
  const r = o.r || 0.3, max = o.max || 250, g = new T.Group();
  const body = X.cyl(r, r, 0.12, o.body || "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const bez = new T.Mesh(new T.TorusGeometry(r * 0.97, 0.022, 8, 36), X.mat("#c7ccd4", { m: 0.85, r: 0.25 })); bez.position.z = 0.062; g.add(bez);
  const [cv, c] = canvas(256, 256);
  c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const st = o.step || ticks(0, max, 5)[1] || max / 5;
  if (o.red != null) { c.strokeStyle = "#ef4444"; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 108, (-225 + 270 * o.red / max) * D2R, 45 * D2R); c.stroke(); }
  for (let v = 0; v <= max + 1e-9; v += st / 5) { const a = (-135 + 270 * v / max) * D2R, maj = Math.abs(v / st - Math.round(v / st)) < 1e-6, l = maj ? 20 : 10; c.strokeStyle = "#111827"; c.lineWidth = maj ? 3 : 1.4; c.beginPath(); c.moveTo(Math.sin(a) * 116, -Math.cos(a) * 116); c.lineTo(Math.sin(a) * (116 - l), -Math.cos(a) * (116 - l)); c.stroke(); }
  c.font = F(22, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = 0; v <= max + 1e-9; v += st) { const a = (-135 + 270 * v / max) * D2R; c.fillText(String(+v.toFixed(2)), Math.sin(a) * 78, -Math.cos(a) * 78); }
  c.font = F(20, 800); c.fillStyle = "#334155"; c.fillText(o.unit || "бар", 0, 52);
  const face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.063; g.add(face);
  const ng = new T.BoxGeometry(0.018 * r / 0.3, r * 0.82, 0.006); ng.translate(0, r * 0.82 / 2 - r * 0.12, 0);
  const needle = new T.Mesh(ng, X.mat("#dc2626", { r: 0.4 })); needle.position.z = 0.07; g.add(needle);
  let cur = 0;
  return { g, set(v) { cur = clamp(fin(v), -0.02 * max, max * 1.04); needle.rotation.z = -(-135 + 270 * cur / max) * D2R; } };
}
// хүчний сум (+y чиглэлтэй, суурь нь эх цэг дээр): {g, set(урт)}
function arrow(X, c = "#dc2626", r = 0.05) {
  const g = new T.Group(), m = X.mat(c, { r: 0.4 });
  const sg = new T.CylinderGeometry(r, r, 1, 10); sg.translate(0, 0.5, 0); const sh = new T.Mesh(sg, m); g.add(sh);
  const hd = new T.Mesh(new T.ConeGeometry(r * 2.4, r * 6, 14), m); g.add(hd);
  return { g, set(len) { const l = Math.max(0.02, Math.abs(len)); sh.scale.y = Math.max(0.001, l - r * 6); hd.position.y = Math.max(0, l - r * 3); g.visible = Math.abs(len) > 0.01; } };
}

/* ---------- седан автомашины загвар (бодит хэмжээ, метрээр; эцэг группээр масштаблана) ----------
   Локал тэнхлэг: x — урагш (урд тэнхлэг x = 0, хойд тэнхлэг x = −L), y — дээш (газар y = 0), z — машины баруун тал. */
const CAR = { L: 2.70, tf: 1.56, tr: 1.55, oF: 0.95, oR: 1.05, W: 1.80, rw: 0.31 };
function wheelGeo() {
  const tire = new T.LatheGeometry([[0.2, -0.1], [0.262, -0.104], [0.297, -0.093], [0.31, -0.062], [0.31, 0.062], [0.297, 0.093], [0.262, 0.104], [0.2, 0.1]].map(([r, y]) => new T.Vector2(r, y)), 36); tire.rotateX(Math.PI / 2);
  const rs = new T.Shape(); rs.absarc(0, 0, 0.198, 0, TAU, false);
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + TAU / 10, h = new T.Path(); h.absarc(Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.05, 0, TAU, true); rs.holes.push(h); }
  const rim = new T.ExtrudeGeometry(rs, { depth: 0.024, bevelEnabled: false, curveSegments: 18 }); rim.translate(0, 0, 0.052);
  const barrel = new T.CylinderGeometry(0.198, 0.198, 0.17, 26, 1, true); barrel.rotateX(Math.PI / 2);
  const hub = new T.CylinderGeometry(0.035, 0.045, 0.03, 16); hub.rotateX(Math.PI / 2); hub.translate(0, 0, 0.085);
  return { tire, rim, barrel, hub };
}
// carModel(X, {color, roof}) → {g, shell, paint, morph[], roof[], wheels[{g, spin, side}], geos}
function carModel(X, o = {}) {
  const g = new T.Group(), shell = new T.Group(); g.add(shell);
  const paint = own(X, o.color || "#b91c1c", { m: 0.55, r: 0.3 }), glass = own(X, "#141c26", { m: 0.2, r: 0.1, side: 1 }), dark = X.mat("#111827", { r: 0.55 });
  const s = new T.Shape(); s.moveTo(0.86, 0.24);
  [[0.95, 0.40], [0.93, 0.60], [0.78, 0.72], [0.2, 0.84], [-0.62, 0.92], [-2.98, 0.98], [-3.50, 0.98], [-3.72, 0.90], [-3.75, 0.55], [-3.70, 0.30], [-3.30, 0.25]].forEach(([x, y]) => s.lineTo(x, y));
  s.absarc(-CAR.L, CAR.rw, 0.40, Math.PI, 0, true); s.lineTo(-2.2, 0.21); s.lineTo(-0.5, 0.21); s.absarc(0, CAR.rw, 0.40, Math.PI, 0, true); s.lineTo(0.55, 0.24); s.lineTo(0.86, 0.24);
  const lg = new T.ExtrudeGeometry(s, { depth: CAR.W - 0.2, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.05, bevelSegments: 3, curveSegments: 14 }); lg.translate(0, 0, -(CAR.W - 0.2) / 2);
  const low = new T.Mesh(lg, paint); shell.add(low);
  const s2 = new T.Shape(); s2.moveTo(-0.60, 0.90); s2.lineTo(-1.42, 1.38); s2.quadraticCurveTo(-1.95, 1.47, -2.48, 1.40); s2.lineTo(-3.02, 0.96); s2.lineTo(-0.60, 0.90);
  const gg = new T.ExtrudeGeometry(s2, { depth: 1.24, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.04, bevelSegments: 3, curveSegments: 10 }); gg.translate(0, 0, -0.62);
  const gh = new T.Mesh(gg, paint); shell.add(gh);
  const roof = [gh], morph = [low, gh];
  // шил: салхины, хойд, хажуугийн цонх (+ B багана)
  const face = (p0, p1, w, off) => { const d = new T.Vector3(p1[0] - p0[0], p1[1] - p0[1], 0), len = d.length(); d.normalize(); const n = new T.Vector3(d.y, -d.x, 0), z = new T.Vector3(0, 0, 1);
    const m = new T.Mesh(new T.PlaneGeometry(len * 0.9, w), glass); m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(d, z, n)); m.position.set((p0[0] + p1[0]) / 2 + n.x * off, (p0[1] + p1[1]) / 2 + n.y * off, 0); return m; };
  const ws = face([-0.60, 0.90], [-1.42, 1.38], 1.22, 0.062), rwn = face([-2.48, 1.40], [-3.02, 0.96], 1.18, 0.062);
  const sw = new T.Shape(); sw.moveTo(-0.74, 0.97); sw.lineTo(-1.44, 1.35); sw.quadraticCurveTo(-1.95, 1.42, -2.44, 1.36); sw.lineTo(-2.92, 0.99); sw.lineTo(-0.74, 0.97);
  const swg = new T.ShapeGeometry(sw, 6), sL = new T.Mesh(swg, glass), sR = new T.Mesh(swg.clone(), glass); sL.position.z = -0.705; sR.position.z = 0.705;
  const bp = boxC(X, 0.09, 0.44, 1.43, dark); bp.position.set(-1.98, 1.16, 0);
  [ws, rwn, sL, sR, bp].forEach((m) => { shell.add(m); bake(m); morph.push(m); }); roof.push(rwn, sL, sR, bp);
  // гэрэл, сараалж, толь, бампер
  const hl = own(X, "#fff7d6", { e: "#fff3c4", ei: 0.5, r: 0.2 }), tl = own(X, "#b91c1c", { e: "#ef4444", ei: 0.35, r: 0.3 });
  const add = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; shell.add(m); bake(m); morph.push(m); return m; };
  [-1, 1].forEach((sd) => { add(boxC(X, 0.12, 0.09, 0.32, hl), 0.86, 0.66, sd * 0.62, sd * 0.12); add(boxC(X, 0.05, 0.1, 0.32, tl), -3.73, 0.82, sd * 0.6); add(boxC(X, 0.1, 0.07, 0.14, paint), -0.74, 0.99, sd * 0.97); });
  add(boxC(X, 0.05, 0.15, 0.86, dark), 0.94, 0.52, 0); add(boxC(X, 0.06, 0.08, 1.72, dark), 0.95, 0.33, 0); add(boxC(X, 0.06, 0.08, 1.72, dark), -3.76, 0.36, 0);
  // дугуй (геометр нэг удаа, 4 меш)
  const G = wheelGeo(), tm = X.mat("#151a21", { r: 0.92 }), rm = X.mat("#c7ccd4", { m: 0.85, r: 0.28 }), bm = own(X, "#4b5563", { m: 0.7, r: 0.4, side: 1 });
  const wheels = [[0, CAR.tf / 2, "fr"], [0, -CAR.tf / 2, "fl"], [-CAR.L, CAR.tr / 2, "rr"], [-CAR.L, -CAR.tr / 2, "rl"]].map(([x, z, k]) => {
    const wg = new T.Group(); wg.position.set(x, CAR.rw, z); g.add(wg); const face2 = new T.Group(); if (z < 0) face2.rotation.y = Math.PI; wg.add(face2);
    const spin = new T.Group(); face2.add(spin); spin.add(new T.Mesh(G.tire, tm), new T.Mesh(G.rim, rm), new T.Mesh(G.barrel, bm), new T.Mesh(G.hub, rm));
    return { g: wg, spin, side: z < 0 ? -1 : 1, k };
  });
  return { g, shell, paint, glass, morph, roof, wheels, geos: G, mats: [paint, glass, hl, tl, bm] };
}
// их биеийн мушгиралтын morph: хойд тулгуур (x = −L) бэхлэгдсэн, урд тэнхлэг (x = 0) хүртэл шугаман өсөх φ — X тэнхлэгийг тойрон
function twistMorph(list, phi, yAx = 0.55) {
  for (const m of list) {
    const pa = m.geometry.attributes.position; if (!m.userData.p0) m.userData.p0 = pa.array.slice(); const p0 = m.userData.p0, a = pa.array;
    for (let i = 0; i < a.length; i += 3) { const x = p0[i], f = clamp((x + CAR.L) / CAR.L, 0, 1) * phi, cs = Math.cos(f), sn = Math.sin(f), y = p0[i + 1] - yAx, z = p0[i + 2];
      a[i] = x; a[i + 1] = yAx + y * cs - z * sn; a[i + 2] = y * sn + z * cs; }
    pa.needsUpdate = true; m.geometry.computeBoundingSphere();
  }
}

const MM = {};

/* ======================= body — Их бие, тэнхлэгийн ачаалал, хүндийн төв, мушгиралтын хөшүүн чанар ======================= */
const LAYOUT = { FF: "FF — урд хөтлөгч, хөндлөн хөдөлгүүр", FR: "FR — хойд хөтлөгч, уртааш хөдөлгүүр", AWD: "4WD — бүх дугуйн хөтлөгч, хуваарилах хайрцаг" };
const BODYT = {
  mono: { n: "Монокок их бие (седан)", Kt: 24, nl: 0.03, hy: 0.015, dh: 0 },
  frame: { n: "Рамтай: шат хэлбэрийн рам + их бие", Kt: 9.5, nl: 0.10, hy: 0.06, dh: 0.07 },
  cabrio: { n: "Монокок, дээвэргүй (кабриолет)", Kt: 9, nl: 0.04, hy: 0.03, dh: 0 },
};
MM.body = (X) => {
  const P = X.p, K = 2.5, XF = 3.3, ZC = 0.35, WB = CAR.L, RW = CAR.rw;
  const KRIG = 260, ARM = 1.2, SG = 1.1, HSC = 0.06, KSF = 26000, KSR = 24000, KTY = 200000, LT = 0.45, MUNS = 192, VIS = 45, MMAX = 6;
  const SEQ = [0, 1.5, 3, 4.5, 6, 4.5, 3, 1.5, 0];
  let seed = newSeed(), rn = rng(seed), kv = 1, M = null, recW = [], recT = [], th = 0, thT = 0, Mq = 0, Mt = 0, sq = 0, pend = false, ex = 0, exT = 0, twK = -1, bdK = "", lastRd = null;
  // ---- загвар: бүрдэл хэсгүүдийн масс ба байрлал (x — урд тэнхлэгээс урагш, y — газраас, z — баруун тал) ----
  // [түлхүүр, нэр, масс кг, x, y, z, дүрс, өнгө, задаргааны шилжилт [dx, dy, dz] м]
  function parts(over) {
    const p = Object.assign({}, P, over || {}), bt = BODYT[p.bt] || BODYT.mono, dh = bt.dh + (p.lay === "AWD" ? 0.05 : 0), fuel = 60 * 0.745 * clamp(+p.fuel, 0, 100) / 100;
    const S = [
      ["biw", "Их биеийн каркас (BIW, ган хуудас, гагнасан)", 350, -1.30, 0.72 + dh, 0, null, null, [0, 1.25, 0]],
      ["trim", "Хаалга, шил, суудал, дотор чимэглэл", 265, -1.45, 0.80 + dh, 0, "seats", "#334155", [0, 1.25, 0]],
      ["fax", "Урд тэнхлэгийн хэсэг: дугуй, тоормос, түдгэлзүүлэлт, жолоо", 104, 0, RW, 0, null, null, [0, 0, 0]],
      ["rax", "Хойд тэнхлэгийн хэсэг: дугуй, тоормос, түдгэлзүүлэлт", 88, -WB, RW, 0, null, null, [0, 0, 0]],
      ["rad", "Радиатор, хөргөлтийн систем", 20, 0.74, 0.55 + dh, 0, [0.06, 0.42, 0.66], "#9ca3af", [0.6, 0.15, 0]],
      ["bat", "Аккумулятор 12 В, 60 А·ц", 18, 0.38, 0.74 + dh, -0.50, [0.26, 0.19, 0.18], "#1f2937", [0.35, 0.5, -0.3]],
      ["tank", `Түлшний сав 60 л (${nf(fuel, 1)} кг түлш)`, 11 + fuel, -2.05, 0.34 + dh, 0, [0.45, 0.2, 0.9], "#334155", [0, -0.05, 1.1]],
      ["exh", "Яндангийн систем, катализатор", 22, -1.65, 0.24 + dh, 0.28, "shaftX:2.6:0.045", "#78716c", [0, -0.1, 0.9]],
    ];
    if (p.lay === "FF") S.push(["eng", "Хөдөлгүүр 2.0 л (хөндлөн байрлал)", 135, 0.28, 0.62 + dh, -0.06, [0.48, 0.56, 0.64], "#64748b", [0.9, 0.4, 0]],
      ["gb", "Хурдны хайрцаг + дифференциал (transaxle)", 48, 0.02, 0.50 + dh, 0.38, [0.4, 0.34, 0.34], "#94a3b8", [0.6, 0.3, 0.9]], ["hs", "Урд хагас голууд (CV үетэй)", 12, 0, RW, 0, "shaftZ:1.3:0.03", "#475569", [0, 0, 0]]);
    else {
      S.push(["eng", `Хөдөлгүүр 2.5 л (уртааш байрлал)`, 155, -0.02, 0.62 + dh, 0, [0.70, 0.56, 0.52], "#64748b", [0.9, 0.4, 0]], ["gb", "Хурдны хайрцаг", 55, -0.72, 0.50 + dh, 0, [0.62, 0.30, 0.32], "#94a3b8", [0.3, 0.2, 0.9]],
        ["prop", "Кардан гол", 12, -1.70, 0.33 + dh, 0, "shaftX:1.4:0.035", "#475569", [0, -0.05, 1.0]], ["rdf", "Хойд гол дамжуулга, дифференциал, хагас гол", 42, -WB, 0.33, 0, [0.30, 0.28, 0.36], "#475569", [-0.4, 0, 0.9]]);
      if (p.lay === "AWD") S.push(["tc", "Хуваарилах хайрцаг (transfer case)", 30, -1.12, 0.42 + dh, 0.08, [0.30, 0.26, 0.30], "#0f766e", [0, 0.15, 1.2]],
        ["fprop", "Урд кардан", 7, -0.56, 0.40 + dh, 0.16, "shaftX:0.9:0.03", "#475569", [0.2, 0, 1.0]], ["fdf", "Урд дифференциал, хагас голууд", 32, 0, 0.36 + dh, 0.16, [0.26, 0.26, 0.3], "#475569", [0.5, 0, 0.9]]);
    }
    if (p.bt === "frame") S.push(["frm", "Шат хэлбэрийн рам (2 тулгуур + 4 хөндлөвч)", 95, -1.35, 0.30, 0, "frame", "#1f2937", [0, -0.12, 0]]);
    if (p.bt === "cabrio") S.push(["reinf", "Шал, босгоны бэхжүүлэлт (дээвэргүй их бие)", 40, -1.45, 0.30, 0, null, null, [0, 0, 0]]);
    S.push(["drv", "Жолооч 75 кг (зүүн жолоо)", 75, -1.30, 0.60 + dh, -0.37, "dummy", "#2563eb", [0, 0.6, -0.2]]);
    if (p.load === "full") { S.push(["p1", "Урд зорчигч 75 кг", 75, -1.30, 0.60 + dh, 0.37, "dummy", "#0891b2", [0, 0.6, 0.2]]);
      [-0.45, 0, 0.45].forEach((z, i) => S.push(["p" + (i + 2), "Хойд зорчигч 75 кг", 75, -2.20, 0.58 + dh, z, "dummy", "#0d9488", [0, 0.6, z * 0.4]]));
      S.push(["lug", "Тээшний ачаа 50 кг", 50, -3.22, 0.66 + dh, 0, [0.55, 0.28, 0.9], "#a16207", [-0.7, 0.4, 0]]); }
    return S;
  }
  function model() {
    const S = parts(), ref = parts({ load: "curb", fuel: 90 }), sum = (A) => { let m = 0, x = 0, y = 0, z = 0; for (const p of A) { m += p[2]; x += p[2] * p[3]; y += p[2] * p[4]; z += p[2] * p[5]; } return { m, a: -x / m, h: y / m, c: z / m }; };
    const s = sum(S), s0 = sum(ref), bt = BODYT[P.bt] || BODYT.mono, dh = bt.dh + (P.lay === "AWD" ? 0.05 : 0);
    const Wf = s.m * (WB - s.a) / WB, Wr = s.m * s.a / WB, Wf0 = s0.m * (WB - s0.a) / WB, Wr0 = s0.m * s0.a / WB;
    const dF = (Wf - Wf0) * GV / (2 * KSF), dR = (Wr - Wr0) * GV / (2 * KSR);
    const ang = (xp, yp) => { const R0 = Math.hypot(RW - yp, xp), ph = Math.atan2(xp, RW - yp); return Math.max(0, ph - Math.acos(clamp(RW / R0, -1, 1))) * R2D; };
    const yF = 0.24 + dh - dF - (dF - dR) * 0.86 / WB, yR = 0.30 + dh - dR - (dR - dF) * 1.0 / WB, hc = 0.19 + dh - (dF + dR) / 2;
    const C0 = 0.015 - HSC, R0 = Math.hypot(yR, 1.0), thMax = (Math.acos(clamp(C0 / R0, -1, 1)) - Math.atan2(1.0, yR)) * R2D;
    const Kt = bt.Kt * (P.lay === "AWD" ? 1.06 : P.lay === "FR" ? 1.03 : 1) * kv;
    return { S, m: s.m, a: s.a, b: WB - s.a, h: s.h, c: s.c, Wf, Wr, fuel: 60 * 0.745 * clamp(+P.fuel, 0, 100) / 100, dF, dR, appr: ang(0.86, yF), dep: ang(1.0, yR), brk: 2 * Math.atan(2 * hc / WB) * R2D, clr: hc, thMax, Kt, bt };
  }
  // жинлүүрийн заалт бодит өнцөг thr (рад)-д: түлшний чөлөөт гадаргуу, түдгэлзүүлэлт ба дугуйн уян суулт → нэмэлт хазайлт
  function scales(thr, noise = true) {
    const m = M.m, c = Math.cos(thr), s = Math.sin(thr), lock = !!P.lock, dep = Math.max(0.012, 0.2 * clamp(+P.fuel, 0, 100) / 100);
    const aE = M.a + (M.fuel > 0.2 ? M.fuel * LT * LT * Math.tan(thr) / (12 * dep) / m : 0);
    const kf = lock ? KTY : KSF * KTY / (KSF + KTY), kr = lock ? KTY : KSR * KTY / (KSR + KTY), ms = m - MUNS, hs = (M.h * m - MUNS * RW) / ms;
    const base = m * (aE * c + (M.h - RW) * s) / (WB * c); let Wr = base;
    for (let i = 0; i < 4; i++) { const dp = (Wr - M.Wr) * GV * (1 / (2 * kr) + 1 / (2 * kf)) / WB; Wr = base + ms * (hs - RW) * Math.sin(dp) / WB; }
    const Wf = m - Wr, q = (v) => (noise ? Math.round((v + rn.g() * 0.2) * 2) / 2 : v);
    return { fl: q(Wf * (0.5 - M.c / CAR.tf)), fr: q(Wf * (0.5 + M.c / CAR.tf)), rl: q(Wr * (0.5 - M.c / CAR.tr)), rr: q(Wr * (0.5 + M.c / CAR.tr)), th: thr * R2D + (noise ? rn.g() * 0.03 : 0) };
  }
  // мушгиралт: M (кН·м) → их биеийн φ_b, стендийн φ_rig (°), индикаторын δ (мм); буулгах салаанд гистерезис
  function twist(Mv, unl) {
    const bt = M.bt, u = clamp(Mv / MMAX, 0, 1); let pb = Mv / M.Kt * (1 + bt.nl * u); if (unl) pb += bt.hy * (MMAX / M.Kt) * 4 * u * (1 - u);
    const pr = Mv / KRIG, pf = pb + pr, half = SG / 2 * 1000;   // цилиндр баруун (+z) үзүүрийг өргөнө: δ_б > 0, δ_з < 0
    return { pb, pr, pf, dL: -Math.tan(pf * D2R) * half, dR: Math.tan(pf * D2R) * half, dRr: Math.tan(pr * D2R) * half };
  }
  const phiNet = (dL, dR, dB) => Math.atan((dR - dL) / (SG * 1000)) * R2D - Math.atan(2 * dB / (SG * 1000)) * R2D;
  function evalH() {
    const lv = recW.filter((r) => Math.abs(r.th) < 0.3); if (!lv.length) return null;
    const l0 = lv[lv.length - 1], W = l0.fl + l0.fr + l0.rl + l0.rr, Wr0 = l0.rl + l0.rr;
    const pts = recW.filter((r) => r.th >= 2).map((r) => [Math.tan(r.th * D2R), r.rl + r.rr - Wr0]);
    const out = { W, Wr0, a: Wr0 / W * WB, c: ((l0.fr + l0.rr) - (l0.fl + l0.rl)) / W * (CAR.tf + CAR.tr) / 4, pts };
    if (pts.length) { let sxy = 0, sxx = 0; for (const [x, y] of pts) { sxy += x * y; sxx += x * x; } out.S = sxy / sxx; out.h = RW + out.S * WB / W; out.dh = WB / (W * Math.max(...pts.map((p) => p[0]))) * 0.5; }
    return out;
  }
  function evalK() {
    const ld = recT.filter((r) => !r.unl && r.M > 0); if (ld.length < 2) return null;
    let sxy = 0, sxx = 0; for (const r of ld) { sxy += r.phi * r.M; sxx += r.phi * r.phi; }
    const Km = sxy / sxx, mx = recT.reduce((a, r) => Math.max(a, r.M), 0), hy = recT.filter((r) => r.unl && r.M > 0).map((r) => { const l = ld.find((q) => Math.abs(q.M - r.M) < 0.01); return l ? r.phi - l.phi : 0; });
    return { Km, mx, hy: hy.length ? Math.max(...hy) : 0, Li: 350 / (Km * (CAR.tf + CAR.tr) / 2 * WB) };
  }

  /* ---- 3D: седан 1:4 (машины групп метрээр, масштаб K), 4 жинлүүр, урд өргөгч, мушгиралтын стенд, самбар ---- */
  const pivot = new T.Group(); X.add(pivot, XF - WB * K, HSC * K, ZC);
  const carG = new T.Group(); carG.scale.setScalar(K); carG.position.set(WB * K, 0, 0); pivot.add(carG);
  const car = carModel(X, { color: "#b91c1c" }); carG.add(car.g); shadow(car.g);
  car.shell.children.forEach((m) => X.tag(m, "Их бие (BIW) — дарж задлах / угсрах", () => I.onAction("expl")));
  car.wheels.forEach((w) => X.tag(w.spin.children[0], "Дугуй 205/55 R16, статик радиус r_ст = 310 мм"));
  let compG = null, cgM = null;
  const [cgc, cgx] = canvas(128, 64); cgx.fillStyle = "#111827"; cgx.fillRect(0, 0, 128, 64); cgx.fillStyle = "#fde047"; cgx.fillRect(0, 0, 32, 32); cgx.fillRect(64, 0, 32, 32); cgx.fillRect(32, 32, 32, 32); cgx.fillRect(96, 32, 32, 32);
  const cgTex = ctex(cgc), cgMat = new T.MeshBasicMaterial({ map: cgTex, toneMapped: false, depthTest: false, transparent: true });
  cgM = new T.Mesh(new T.SphereGeometry(0.075, 20, 14), cgMat); cgM.renderOrder = 5; carG.add(cgM); X.tag(cgM, "Хүндийн төв (ХТ) — тооцоот байрлал (задаргаа / тунгалаг үед харагдана)");
  const cgLbl = X.label("ХТ", cgM);
  function buildComps() {
    kill(compG); compG = new T.Group(); carG.add(compG);
    for (const p of M.S) {
      const [k, n, m, x, y, z, vis, c, exo] = p; if (!vis) continue; let o;
      if (Array.isArray(vis)) o = X.rbox(vis[0], vis[1], vis[2], Math.min(0.04, vis[1] / 4), c, { m: 0.45, r: 0.45 }), o.position.set(x, y - vis[1] / 2, z);
      else if (vis.startsWith("shaft")) { const [, ln, r] = vis.split(":"); o = cylA(X, +r, +ln, X.mat(c, { m: 0.7, r: 0.35 }), vis[5] === "X" ? "x" : "z", 14); o.position.set(x, y, z); }
      else if (vis === "frame") { o = new T.Group(); o.position.set(x, y, z); [-0.42, 0.42].forEach((zz) => { const r2 = boxC(X, 3.9, 0.12, 0.07, X.mat(c, { m: 0.5, r: 0.5 })); r2.position.z = zz; o.add(r2); });
        [-1.6, -0.5, 0.6, 1.55].forEach((xx) => { const cr = boxC(X, 0.07, 0.09, 0.84, X.mat(c, { m: 0.5, r: 0.5 })); cr.position.x = xx; o.add(cr); }); }
      else if (vis === "dummy") { o = new T.Group(); o.position.set(x, y, z); const mm = X.mat(c, { r: 0.6 });
        const tor = boxC(X, 0.2, 0.5, 0.34, mm); tor.position.set(-0.08, 0.2, 0); tor.rotation.z = 0.25; o.add(tor); const hd = new T.Mesh(new T.SphereGeometry(0.1, 14, 10), mm); hd.position.set(-0.16, 0.56, 0); o.add(hd);
        const th2 = boxC(X, 0.42, 0.13, 0.3, mm); th2.position.set(0.17, -0.02, 0); o.add(th2); }
      else if (vis === "seats") { o = new T.Group(); o.position.set(0, 0, 0); const sm = X.mat(c, { r: 0.8 });
        [[-1.38, -0.37], [-1.38, 0.37], [-2.28, -0.4], [-2.28, 0.4]].forEach(([sx, sz], i) => { const cu = X.rbox(0.48, 0.1, 0.48, 0.03, sm); cu.position.set(sx + 0.05, 0.42 + M.bt.dh, sz); o.add(cu);
          const bk = X.rbox(0.1, 0.62, i < 2 ? 0.48 : 0.5, 0.03, sm); bk.position.set(sx - 0.22, 0.5 + M.bt.dh, sz); bk.rotation.z = 0.2; o.add(bk); }); }
      if (!o) continue; o.userData.home = o.position.clone(); o.userData.exo = exo; compG.add(o); X.tag(o, `${n} — ${nf(m, 1)} кг`);
    }
    shadow(compG); placeEx(true);
    const roofOn = P.bt !== "cabrio"; car.roof.forEach((m) => (m.visible = roofOn));
    cgM.position.set(-M.a, M.h, M.c);
  }
  function placeEx() {
    const t = ease(ex); car.shell.position.set(0, 1.25 * t, 0);
    if (compG) for (const o of compG.children) { const h = o.userData.home, e = o.userData.exo; o.position.set(h.x + e[0] * t, h.y + e[1] * t, h.z + e[2] * t); }
    car.wheels.forEach((w) => { w.g.position.z = (w.side * (w.k[0] === "f" ? CAR.tf : CAR.tr) / 2) * (1 + 0.45 * t); });
    const show = ex > 0.05 || !!P.xr; cgM.visible = show; cgLbl.show(show);
  }
  // жинлүүрүүд: урд хос — гидравлик өргөгч дээр, хойд хос — шалан дээр (ул нь хэвтээ)
  const scM = X.mat("#f59e0b", { m: 0.3, r: 0.5 }), scG = new T.Group(); X.g.add(scG);
  const plat = [0, 1, 2, 3].map((i) => { const p = X.rbox(0.5 * K, HSC * K, 0.42 * K, 0.04, scM); scG.add(p); X.tag(p, "Дугуйн жинлүүр (тензо, 0.5 кг нарийвчлал)"); return p; });
  const liftM = X.mat("#334155", { m: 0.5, r: 0.45 }), lift = [0, 1].map(() => { const c = X.box(0.32 * K, 1, 0.3 * K, liftM); scG.add(c); return c; });
  const liftBase = X.box(0.6 * K, 0.05, 2.2 * K, "#475569"); scG.add(liftBase); liftBase.position.set(XF, 0, ZC); X.tag(liftBase, "Урд тэнхлэгийн гидравлик өргөгч (өнцөг 0–20°)");
  function placeScales() {
    const px = pivot.position.x, py = pivot.position.y, fx = px + WB * K * Math.cos(th * D2R), fy = py + WB * K * Math.sin(th * D2R);
    [[fx, fy, -1], [fx, fy, 1], [px, py, -1], [px, py, 1]].forEach(([x, y, s], i) => plat[i].position.set(x, y - HSC * K, ZC + s * (i < 2 ? CAR.tf : CAR.tr) / 2 * K));
    lift.forEach((c, i) => { c.position.set(fx, 0.05, ZC + (i ? 1 : -1) * CAR.tf / 2 * K); c.scale.y = Math.max(0.01, fy - HSC * K - 0.05); });
    liftBase.position.x = fx;
  }
  const incl = X.screen(0.62, 0.3, { px: 256, bg: "#0b1a12" }); incl.mesh.position.set(-1.2, 0.36, 0.93); incl.mesh.scale.setScalar(1 / K * 1.2); carG.add(incl.mesh); X.tag(incl.mesh, "Дижитал налуу хэмжигч (босгон дээр, ±0.05°)");
  // мушгиралтын стенд: хойд тулгуур (бэхэлгээ), урд дүүжин хөндлөвч + гидравлик цилиндр, индикаторууд
  const rig = new T.Group(); X.g.add(rig); const yel = X.mat("#eab308", { m: 0.3, r: 0.5 }), hy = (HSC + RW + 0.08) * K;
  [-1, 1].forEach((s) => { const p = X.box(0.16 * K, hy, 0.16 * K, yel); p.position.set(XF - WB * K, 0, ZC + s * 0.55 * K); rig.add(p); const pl = X.box(0.3 * K, 0.04 * K, 0.25 * K, "#475569"); pl.position.set(XF - WB * K, hy, ZC + s * 0.55 * K); rig.add(pl); });
  const fpost = X.box(0.2 * K, hy - 0.1, 0.2 * K, yel); fpost.position.set(XF, 0, ZC); rig.add(fpost); X.tag(fpost, "Урд дүүжин тулгуур — их биеийн уртааш тэнхлэг дээр эргэнэ");
  const beam = new T.Group(); beam.position.set(XF, hy, ZC); rig.add(beam); const bm = boxC(X, 0.14 * K, 0.1 * K, 2.5 * K, yel); bm.position.z = 0.25 * K; beam.add(bm);
  const act = X.cyl(0.07 * K, 0.07 * K, hy - 0.55, "#1f2937", { m: 0.5 }); act.position.set(XF, 0, ZC + ARM * K); rig.add(act); const rod = cylA(X, 0.025 * K, 1, X.mat("#d1d5db", { m: 0.9, r: 0.2 }), "y", 12); rig.add(rod);
  X.tag(act, "Гидравлик цилиндр + хүчний мэдрэгч: M = F·l (мөр l = 1.2 м)");
  const dgR = gauge(X, { r: 0.42, max: 10, step: 2, unit: "мм" }), dgL = gauge(X, { r: 0.42, max: 10, step: 2, unit: "мм" }), dgB = gauge(X, { r: 0.32, max: 1, step: 0.2, unit: "мм" });
  dgR.g.position.set(XF + 0.95 * K + 0.7, hy + 0.5, ZC + 0.95); dgL.g.position.set(XF + 0.95 * K + 0.7, hy + 0.5, ZC - 0.6); dgB.g.position.set(XF - WB * K + 0.3, hy + 0.7, ZC + 0.55 * K + 1.35); rig.add(dgR.g, dgL.g, dgB.g);
  X.tag(dgR.g, "Индикатор (баруун): δ_б, мм — урд бэхэлгээний босоо шилжилт"); X.tag(dgL.g, "Индикатор (зүүн): δ_з, мм"); X.tag(dgB.g, "Хойд бэхэлгээний индикатор — стендийн уян шилжилтийн засвар");
  [dgR, dgL, dgB].forEach((d) => { const st = X.cyl(0.035, 0.035, d.g.position.y, "#94a3b8", { m: 0.8 }); st.position.set(d.g.position.x, 0, d.g.position.z - 0.12); rig.add(st); });
  const bd = board(X, 4.6, 2.3, { y: 4.3, px: 1024 }); X.add(bd.g, -1.0, 0, -3.2); X.tag(bd.scr.mesh, "Хэмжилтийн самбар: жинлүүр / мушгиралтын стенд");
  const lblM = X.label("", [XF, hy + 2.2, ZC + 2.2], { cls: "big" });
  function stage() {
    const tor = P.test === "tor"; rig.visible = tor; scG.visible = !tor; car.wheels.forEach((w) => (w.g.visible = !tor)); lblM.show(tor);
    if (tor) { thT = 0; th = 0; } X.act("lift", { disabled: tor }); X.act("weigh", { disabled: tor }); X.act("tq", { disabled: !tor });
  }
  function drawBoard(rd, tw) {
    const tor = P.test === "tor", key = tor ? `t|${nf(Mq, 2)}|${nf(tw.dL, 3)}` : `w|${rd.fl}|${rd.fr}|${rd.rl}|${rd.rr}|${nf(rd.th, 1)}|${P.lock}`;
    if (key === bdK) return; bdK = key;
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, 64);
      txt(c, tor ? "Мушгиралтын стенд — хөшүүн чанар K_t" : "Тэнхлэгийн жинлүүр — дугуйн ачаалал, кг", 24, 33, { f: F(32, 800), c: "#f8fafc" });
      if (!tor) {
        const W0 = rd.fl + rd.fr + rd.rl + rd.rr, cx = 330, cy = 290; c.strokeStyle = "#334155"; c.lineWidth = 5; rr(c, cx - 230, cy - 120, 460, 240, 60); c.stroke();
        txt(c, "урагш →", cx + 170, cy - 140, { f: F(24, 700), c: "#64748b", a: "center" });
        [[rd.fl, cx + 160, cy - 80], [rd.fr, cx + 160, cy + 80], [rd.rl, cx - 160, cy - 80], [rd.rr, cx - 160, cy + 80]].forEach(([v, x, y], i) => { c.fillStyle = "#0b1a12"; rr(c, x - 85, y - 34, 170, 68, 10); c.fill(); txt(c, nf(v, 1), x, y, { f: F(40, 800), c: "#7dffb2", a: "center" }); txt(c, ["УЗ", "УБ", "ХЗ", "ХБ"][i], x, y - 52, { f: F(22, 800), c: "#334155", a: "center" }); });
        const x0 = 640; txt(c, `Σ W = ${nf(W0, 1)} кг`, x0, 120, { f: F(36, 800) }); txt(c, `Урд: ${nf((rd.fl + rd.fr) / W0 * 100, 1)} %   хойд: ${nf((rd.rl + rd.rr) / W0 * 100, 1)} %`, x0, 178, { f: F(28, 700), c: "#1e3a8a" });
        txt(c, `θ = ${nf(rd.th, 2)}°  (налуу хэмжигч)`, x0, 236, { f: F(28, 700) }); txt(c, `Түдгэлзүүлэлт: ${P.lock ? "түгжсэн ✓" : "чөлөөтэй ✗"}`, x0, 290, { f: F(28, 700), c: P.lock ? "#15803d" : "#b91c1c" });
        txt(c, `Бүртгэсэн жинлэлт: ${recW.length}`, x0, 344, { f: F(26, 600), c: "#475569" });
        if (th > 0.3) txt(c, `Өргөлт: ${nf(WB * Math.sin(th * D2R) * 1000, 0)} мм`, x0, 396, { f: F(26, 600), c: "#475569" });
      } else {
        const F0 = Mq / ARM, ph = phiNet(tw.dL, tw.dR, tw.dRr);
        txt(c, `M = ${nf(Mq, 2)} кН·м`, 28, 112, { f: F(40, 800) }); txt(c, `F = ${nf(F0, 2)} кН, мөр l = ${ARM} м`, 28, 162, { f: F(26, 600), c: "#475569" });
        txt(c, `δ_з = ${nf(tw.dL, 3)} мм`, 28, 216, { f: F(30, 700), c: "#1e3a8a" }); txt(c, `δ_б = ${nf(tw.dR, 3)} мм`, 28, 262, { f: F(30, 700), c: "#1e3a8a" });
        txt(c, `хойд δ = ${nf(tw.dRr, 3)} мм (стенд)`, 28, 308, { f: F(26, 600), c: "#475569" });
        txt(c, `φ = ${nf(ph, 4)}°`, 28, 362, { f: F(32, 800), c: "#0f766e" }); txt(c, `M/φ = ${Mq > 0.05 && ph > 0 ? nf(Mq / ph, 2) : "—"} кН·м/°`, 28, 410, { f: F(30, 800), c: "#0f766e" });
        txt(c, `Шат ${sq}/${SEQ.length - 1} ${sq > 4 ? "буулгах" : "ачаалах"} · дүрслэл ×${VIS}`, 28, 462, { f: F(24, 600), c: "#475569" });
        gplot(c, 520, 80, 490, 420, [{ pts: recT.filter((r) => !r.unl).map((r) => [r.phi, r.M]), c: "#dc2626", dots: 7 }, { pts: recT.filter((r) => r.unl).map((r) => [r.phi, r.M]), c: "#2563eb", dots: 7 }], { fs: 20, yr: [0, 6.5], xl: "φ, °", yl: "M, кН·м", b: 52 });
      }
    });
  }
  function setChart() {
    X.plotClear(); const cv = P.cv || "dw";
    if (cv === "dw") { X.chartCfg({ x: "tan θ", y: "ΔW_хойд, кг", type: "scatter", fit: true, series: [{ n: "Хэмжилт", c: "#2563eb" }], xr: [0, 0.4], yr: null, lines: [] }); const e = evalH(); if (e) X.plotSet(0, e.pts); }
    else if (cv === "tor") { X.chartCfg({ x: "φ_цэвэр, °", y: "M, кН·м", type: "both", fit: true, series: [{ n: "Ачаалах", c: "#dc2626" }, { n: "Буулгах", c: "#2563eb" }], xr: null, yr: [0, 6.5], lines: [] });
      X.plotSet(0, recT.filter((r) => !r.unl).map((r) => [r.phi, r.M])); X.plotSet(1, recT.filter((r) => r.unl).map((r) => [r.phi, r.M])); }
    else { const rd = scales(0, false); X.chartCfg({ x: "Дугуй", y: "Ачаалал, кг", type: "line", fit: false, series: [], xr: null, yr: null, lines: [{ y: M.m / 4, n: "m/4", c: "#64748b" }] });
      X.bars([["Урд зүүн", +rd.fl.toFixed(1), "#2563eb"], ["Урд баруун", +rd.fr.toFixed(1), "#3b82f6"], ["Хойд зүүн", +rd.rl.toFixed(1), "#dc2626"], ["Хойд баруун", +rd.rr.toFixed(1), "#f87171"]]); }
  }
  function rebuild() { M = model(); buildComps(); stage(); setChart(); }
  function checks() {
    const e = evalH(), k = evalK();
    if (!e || !e.h) { X.note("Эхлээд тэгш байдалд, дараа нь урд тэнхлэгийг өргөж (≥ 2 өнцөг, ≥ 8°) жинлэнэ үү", true); if (!e) return; }
    const ok = (d, tol) => (Math.abs(d) <= tol ? "✓" : "✗"), dA = (e.a - M.a) * 1000;
    let h = `<b>Хүндийн төв (${LAYOUT[P.lay]}, ${M.bt.n}, ${P.load === "full" ? "бүрэн ачаатай" : "ашиглалтын масс"}):</b> m = ${nf(e.W, 1)} кг; a = W<sub>х</sub>·L/W = <b>${nf(e.a, 3)} м</b> (загвар ${nf(M.a, 3)}; ${nf(dA, 0)} мм ${ok(dA, 15)}), b = ${nf(WB - e.a, 3)} м, хажуугийн шилжилт ${nf(e.c * 1000, 0)} мм.<br>`;
    if (e.h) { const dH = (e.h - M.h) * 1000; h += `Өргөх арга: ${e.pts.length} цэгийн тохируулга ΔW = S·tanθ, S = ${nf(e.S, 1)} кг → h = r<sub>ст</sub> + S·L/W = <b>${nf(e.h, 3)} м</b> (загвар ${nf(M.h, 3)} м; ${dH >= 0 ? "+" : ""}${nf(dH, 0)} мм ${ok(dH, 12)}); жинлүүрийн 0.5 кг алдааны нөлөө ≈ ±${nf(e.dh * 1000, 0)} мм.${P.lock ? "" : " <b>Түдгэлзүүлэлт чөлөөтэй байсан</b> — их бие нэмж хазайж h-г өсгөж үзүүлнэ."}<br>`; X.step(3); }
    if (k) { h += `Мушгиралт: K<sub>t</sub> = <b>${nf(k.Km, 2)} кН·м/°</b> (загвар ${nf(M.Kt, 2)}), гистерезис ${nf(k.hy * 1000, 1)}·10⁻³ °, хөнгөний индекс L = m<sub>BIW</sub>/(K<sub>t</sub>·t·L) = ${nf(k.Li, 2)} кг/(кН·м/°·м²) — ${k.Li < 4 ? "орчин үеийн монокок түвшин" : "сул (рам/дээвэргүй)"}.<br>`; X.step(4); }
    h += `Гарцын өнцөг: ойртох ${nf(M.appr, 1)}°, гарах ${nf(M.dep, 1)}°, давах ${nf(M.brk, 1)}°, клиренс ${nf(M.clr * 1000, 0)} мм; өргөлтийн хязгаар θ<sub>max</sub> = ${nf(M.thMax, 1)}° (хойд бампер шалд хүрэхээс өмнө).`;
    X.result(h); X.step(5);
  }

  const I = {
    title: "Автомашины бүтэц: их бие, хөтлөгчийн байршил, тэнхлэгийн ачаалал, хүндийн төвийн өндөр, мушгиралтын хөшүүн чанар",
    goal: "FF, FR, 4WD байршилтай седаны бүрдэл хэсгүүдийг <b>задаргаагаар</b> танилцаж, 4 дугуйн жинлүүрээр <b>тэнхлэг ба дугуйн ачаалал</b>, хүндийн төвийн уртааш байрлал a, b-г тодорхойлох; урд тэнхлэгийг өргөх аргаар (SAE J874 зарчим) <b>ХТ-ийн өндөр h</b>-ийг олж, алдааны эх үүсвэрийг (түдгэлзүүлэлт, түлш, өнцөг) үнэлэх; мушгиралтын стенд дээр их биеийн <b>мушгиралтын хөшүүн чанар K<sub>t</sub></b> (кН·м/°), гистерезис, хөнгөний индексийг тодорхойлж, гарцын өнцгүүдийг тооцох.",
    kit: ["Седан (1:4 загвар): монокок / рамтай / дээвэргүй их бие", "Дугуйн жинлүүр 4 ш (тензо, 0.5 кг)", "Урд тэнхлэгийн гидравлик өргөгч, дижитал налуу хэмжигч (±0.05°)", "Түдгэлзүүлэлтийн түгжих хатуу холбоос 4 ш", "Мушгиралтын стенд: хойд бэхэлгээ, урд дүүжин хөндлөвч, гидравлик цилиндр + хүчний мэдрэгч", "Индикатор 0.01 мм 3 ш", "Хэмжих тууз, түлшний хэмжүүр"],
    theory: "<p><b>Тэнхлэгийн ачаалал:</b> моментын тэнцвэрээс a = W<sub>х</sub>·L/W, b = W<sub>у</sub>·L/W = L − a (a — урд тэнхлэгээс ХТ хүртэл). Хажуугийн шилжилт y = (W<sub>б</sub> − W<sub>з</sub>)·t/(2W). Хөтлөгчийн байршил тэнхлэгийн хуваарилалтыг тодорхойлно: FF ≈ 60–63 % урд, FR ≈ 52–55 %, 4WD ≈ 55–58 % (сургалтын утга).</p>" +
      "<p><b>ХТ-ийн өндөр (өргөх арга):</b> урд тэнхлэгийг θ өнцгөөр өргөхөд W<sub>х</sub>(θ) = W·(a + (h − r)·tanθ)/L → <b>h = r<sub>ст</sub> + ΔW<sub>х</sub>·L/(W·tanθ)</b>. Олон өнцгийн ΔW–tanθ шулууны налуугаар тохируулна. Алдаа δh ≈ L·δW/(W·tanθ) — бага өнцөгт жинлүүрийн 0.5 кг алдаа хэдэн см болно, тиймээс θ ≥ 10–15°. Хойд бампер шалд хүрэхгүй байх хязгаар (гарах өнцөг) бий.</p>" +
      "<p><b>Түдгэлзүүлэлтийг түгжих</b> (SAE J874-ийн зарчим): чөлөөтэй үед ачаалал шилжихэд хойд пүрш шахагдаж, урд нь сулрах тул их бие нэмж хазайж ХТ хойш шилжинэ → h өндөр гарна. Түлшний чөлөөт гадаргуу хэвтээ үлддэг тул савыг дүүргэх эсвэл түлшний засвар хийнэ (Δx = l²·tanθ/(12·d)).</p>" +
      "<p><b>Мушгиралтын хөшүүн чанар:</b> хойд бэхэлгээг хатуу барьж, урд хөндлөвчөөр M = F·l момент өгнө; φ = arctan((δ<sub>з</sub> − δ<sub>б</sub>)/s) − φ<sub>стенд</sub>; <b>K<sub>t</sub> = M/φ</b>. Монокок седан 15–30, дээвэргүй 6–12, шат хэлбэрийн рамтай 5–12 кН·м/° (сургалтын утга). Хөнгөний индекс L = m<sub>BIW</sub>/(K<sub>t</sub>·t·L<sub>тэнх</sub>). Их биеийн хөшүүн чанар жолоодлогын нарийвчлал, чимээ-чичиргээ (NVH), хаалганы ажиллагаанд нөлөөлнө.</p>" +
      "<p><b>Гарцын өнцгүүд</b> (ISO 612 тодорхойлолт): ойртох/гарах өнцөг — дугуйд шүргэгч, бамперын доод цэгийг дайрах шугамын налуу; давах өнцөг ≈ 2·arctan(2h<sub>c</sub>/L). Ачаалал нэмэгдэхэд пүрш суух тул өнцгүүд багасна.</p>",
    safety: "Өргөгчийн доор бүү ор; өргөсөн машиныг механик тулгуур (тулгуур сандал) ба дугуйн хаалтаар бэхэлнэ. Гар тоормос ба араа залгасан байх; өргөх өнцгийг аажим өсгөж, хойд бамперын зайг хянана. Мушгиралтын стендийн гидравлик даралтыг хамгаалалтын хавхлагаар хязгаарлаж, хүчний мэдрэгчийн хэт ачааллыг хянана; ачаалал өгөхөд хүн их бие ба хөндлөвчийн ойролцоо байхгүй.",
    steps: ["Хөтлөгчийн байршил, их биеийн төрлийг сонгож задаргаагаар бүрдэл хэсгүүдийг танина", "Түдгэлзүүлэлтийг түгжиж тэгш тавцан дээр 4 дугуйг жинлэнэ (a, b, хажуугийн шилжилт)", "Урд тэнхлэгийг ≥ 2 өнцгөөр (10–18°) өргөж жинлэнэ", "ΔW–tanθ тохируулгаар ХТ-ийн өндөр h-г тооцно", "Мушгиралтын стенд дээр моментыг шатлан ачаалж, буулгаж φ хэмжинэ → K_t", "Гарцын өнцгүүд, ачааллын нөлөөг дүгнэнэ"],
    params: [
      { k: "test", n: "Сорилын төхөөрөмж", opts: [["wt", "Тэнхлэгийн жинлүүр ба өргөгч (ХТ)"], ["tor", "Мушгиралтын стенд (K_t)"]], v: "wt" },
      { k: "lay", n: "Хөтлөгчийн байршил", opts: Object.entries(LAYOUT), v: "FF" },
      { k: "bt", n: "Их биеийн төрөл", opts: Object.entries(BODYT).map(([k, o]) => [k, o.n]), v: "mono" },
      { k: "load", n: "Ачааллын төлөв", opts: [["curb", "Ашиглалтын масс (жолооч 75 кг)"], ["full", "Бүрэн ачаатай (5 хүн + 50 кг ачаа)"]], v: "curb" },
      { k: "fuel", n: "Түлшний түвшин", u: "%", min: 0, max: 100, step: 5, v: 90 },
      { k: "th", n: "Урд тэнхлэгийг өргөх өнцөг θ", u: "°", min: 0, max: 20, step: 0.5, v: 0 },
      { k: "lock", n: "Түдгэлзүүлэлтийг түгжсэн", bool: true, v: true },
      { k: "xr", n: "Их биеийг тунгалаг харах", bool: true, v: false },
      { k: "cv", n: "График", opts: [["dw", "ΔW_хойд — tanθ (ХТ-ийн өндөр)"], ["tor", "M — φ (мушгиралт)"], ["load", "Дугуйн ачаалал (багана)"]], v: "dw" },
    ],
    actions: [{ k: "weigh", n: "Жинлэх (бүртгэх)", pri: true, icon: "rec" }, { k: "lift", n: "Өргөх +5°", icon: "plus" }, { k: "expl", n: "Задлах / угсрах", icon: "eye" }, { k: "tq", n: "Момент шатлах", icon: "play" }, { k: "chk", n: "Тооцоолж дүгнэх", icon: "check" }],
    chart: { x: "tan θ", y: "ΔW_хойд, кг", type: "scatter", fit: true, series: [{ n: "Хэмжилт", c: "#2563eb" }] },
    cols: ["Сорил", "θ, °", "W_урд, кг", "W_хойд, кг", "M, кН·м", "φ, °", "Тооцоо"],
    view: { pos: [0.8, 8.6, 19.5], target: [-0.2, 1.9, 0] },
    reset() {
      seed = newSeed(); rn = rng(seed); kv = 1 + 0.08 * (rn() - 0.5); recW = []; recT = []; th = thT = +P.th || 0; Mq = Mt = 0; sq = 0; pend = false; ex = exT = 0; twK = -1; bdK = "";
      rebuild(); if (thT > M.thMax) th = thT = Math.max(0, M.thMax - 0.2); twistMorph(car.morph, 0); X.result(null); I.onParam("xr");
    },
    onParam(k) {
      if (["lay", "bt", "load", "fuel"].includes(k)) { M = model(); buildComps(); setChart(); twK = -1; if (k !== "fuel") X.step(0); if (thT > M.thMax) { thT = M.thMax; X.note(`Өргөлтийн хязгаар ${nf(M.thMax, 1)}° — хойд бампер шалд хүрнэ`, true); } }
      else if (k === "test") { stage(); X.setParam("cv", P.test === "tor" ? "tor" : "dw"); setChart(); }
      else if (k === "th") { if (P.test === "tor") return; thT = clamp(+P.th, 0, 20); if (thT > M.thMax) { thT = Math.max(0, M.thMax - 0.2); X.note(`θ > ${nf(M.thMax, 1)}°: хойд бампер шалд хүрнэ — өнцгийг хязгаарлав`, true); } }
      else if (k === "xr") { const on = !!P.xr; car.paint.transparent = on; car.paint.opacity = on ? 0.22 : 1; car.paint.depthWrite = !on; car.paint.needsUpdate = true; placeEx(); }
      else if (k === "cv") setChart();
      else if (k === "lock") bdK = "";
    },
    onAction(k) {
      if (k === "expl") { exT = exT > 0.5 ? 0 : 1; X.step(0); }
      else if (k === "lift") { if (P.test === "tor") return; const nx = thT >= 19.5 || thT + 5 > M.thMax ? 0 : Math.round(thT / 5) * 5 + 5; X.setParam("th", nx); I.onParam("th"); }
      else if (k === "weigh") {
        if (P.test === "tor") return; if (Math.abs(th - thT) > 0.05) { X.note("Өргөгч хөдөлж байна — тогтворжихыг хүлээнэ үү", true); return; }
        const rd = scales(th * D2R), W = rd.fl + rd.fr + rd.rl + rd.rr; recW.push({ th: rd.th, fl: rd.fl, fr: rd.fr, rl: rd.rl, rr: rd.rr });
        const e = evalH(), lvl = Math.abs(rd.th) < 0.3;
        X.row(["Жинлэлт", +rd.th.toFixed(2), +(rd.fl + rd.fr).toFixed(1), +(rd.rl + rd.rr).toFixed(1), "—", "—", lvl ? `a = ${nf((rd.rl + rd.rr) / W * WB, 3)} м` : e ? `ΔW = ${nf(rd.rl + rd.rr - e.Wr0, 1)} кг` : "тэгш жинлэлт алга"]);
        X.step(lvl ? 1 : 2); if (!P.lock) X.note("Түдгэлзүүлэлт чөлөөтэй — ХТ-ийн өндөр системтэй алдаатай гарна", true);
        if (P.cv === "dw" && e) X.plotSet(0, e.pts); if (P.cv === "load") setChart();
      } else if (k === "tq") {
        if (P.test !== "tor") return; if (pend || Math.abs(Mq - Mt) > 1e-3) { X.note("Ачаалал тогтворжиж байна…"); return; }
        sq = (sq + 1) % SEQ.length; if (sq === 1) { recT = []; X.plotClear(); setChart(); } Mt = SEQ[sq]; pend = true;
      } else if (k === "chk") checks();
    },
    tick(dt) {
      if (!M) return; const st = clamp(dt, 0, 0.05);
      th += clamp(thT - th, -4 * st, 4 * st); pivot.rotation.z = th * D2R; if (scG.visible) placeScales();
      ex += clamp(exT - ex, -1.2 * st, 1.2 * st); placeEx();
      Mq += clamp(Mt - Mq, -2.5 * st, 2.5 * st);
      const tw = twist(Mq, sq > 4);
      if (P.test === "tor") {
        if (Math.abs(tw.pb - twK) > 1e-4 && I._g(dt)) { twK = tw.pb; twistMorph(car.morph, -tw.pb * VIS * D2R); }
        const av = tw.pf * VIS * D2R, ya = hy - 0.55, ye = hy - 0.05 * K + Math.sin(av) * ARM * K; beam.rotation.x = -av;
        rod.position.set(XF, (ya + ye) / 2, ZC + ARM * K); rod.scale.y = Math.max(0.05, ye - ya);
        dgL.set(Math.abs(tw.dL)); dgR.set(Math.abs(tw.dR)); dgB.set(Math.abs(tw.dRr));
        if (pend && Math.abs(Mq - Mt) < 1e-3) { pend = false; const nz = () => rn.g() * 0.003, dL = tw.dL + nz(), dR = tw.dR + nz(), dB = tw.dRr + nz();
          const phi = phiNet(dL, dR, dB); recT.push({ M: Mq, phi, unl: sq > 4 });
          X.row(["Мушгиралт" + (sq > 4 ? " (буулгах)" : ""), "—", "—", "—", +Mq.toFixed(2), +phi.toFixed(4), Mq > 0 ? `M/φ = ${nf(Mq / phi, 2)} кН·м/°` : `үлдэгдэл φ = ${nf(phi, 4)}°`]);
          if (P.cv === "tor") { X.plotSet(0, recT.filter((r) => !r.unl).map((r) => [r.phi, r.M])); X.plotSet(1, recT.filter((r) => r.unl).map((r) => [r.phi, r.M])); }
          if (sq >= 4) X.step(4); }
      } else if (twK !== 0) { twK = 0; twistMorph(car.morph, 0); }
      if (I._g2(dt)) {
        const rd = scales(th * D2R); lastRd = rd; drawBoard(rd, tw); setS(incl, `θ ${nf(rd.th, 2)}°`);
        setL(lblM, `M ${nf(Mq, 2)} кН·м · δ ${nf(tw.dL, 3)} мм`);
      }
    },
    _g: gate(10), _g2: gate(8),
    read() {
      const rd = lastRd || scales(th * D2R, false), W = rd.fl + rd.fr + rd.rl + rd.rr, tw = twist(Mq, sq > 4);
      return [["Жинлүүр УЗ / УБ", `${nf(rd.fl, 1)} / ${nf(rd.fr, 1)}`, "кг"], ["Жинлүүр ХЗ / ХБ", `${nf(rd.rl, 1)} / ${nf(rd.rr, 1)}`, "кг"], ["Σ W", nf(W, 1), "кг"], ["Урд / хойд", `${nf((rd.fl + rd.fr) / W * 100, 1)} / ${nf((rd.rl + rd.rr) / W * 100, 1)}`, "%"],
        ["Өргөх өнцөг θ", nf(rd.th, 2), "°"], ["Өргөлтийн хязгаар", nf(M.thMax, 1), "°"], ["Мушгих момент M", nf(Mq, 2), "кН·м"], ["Индикатор δ_з / δ_б", `${nf(tw.dL, 3)} / ${nf(tw.dR, 3)}`, "мм"],
        ["Ойртох / гарах / давах өнцөг", `${nf(M.appr, 1)} / ${nf(M.dep, 1)} / ${nf(M.brk, 1)}`, "°"], ["Газрын клиренс", nf(M.clr * 1000, 0), "мм"], ["Бүртгэсэн жинлэлт / мушгиралт", `${recW.length} / ${recT.length}`]];
    },
    busy: () => Math.abs(th - thT) > 0.01 || Math.abs(ex - exT) > 0.01 || Math.abs(Mq - Mt) > 1e-3,
    snap: () => ({ seed, kv, recW, recT, thT, sq, Mt, exT }),
    load(s) {
      if (!s) return;
      const sd = s.seed >>> 0 || seed; if (sd !== seed) { seed = sd; rn = rng(seed); }
      // хамтрагчийн өгөгдөл итгэлгүй: бичлэг бүрийн талбар finite тоо байх ёстой, урт хязгаартай (tick/drawBoard-ыг унагахгүй)
      const okN = (r, ks) => r && typeof r === "object" && ks.every((k) => Number.isFinite(r[k]));
      recW = Array.isArray(s.recW) ? s.recW.filter((r) => okN(r, ["th", "fl", "fr", "rl", "rr"])).slice(-60).map((r) => ({ th: r.th, fl: r.fl, fr: r.fr, rl: r.rl, rr: r.rr })) : [];
      recT = Array.isArray(s.recT) ? s.recT.filter((r) => okN(r, ["M", "phi"])).slice(-40).map((r) => ({ M: r.M, phi: r.phi, unl: !!r.unl })) : [];
      thT = clamp(+s.thT || 0, 0, 20); sq = clamp(s.sq | 0, 0, SEQ.length - 1); Mt = clamp(+s.Mt || 0, 0, MMAX); exT = s.exT ? 1 : 0; pend = false;
      // kv (мушгиралтын хөшүүн чанарын санамсаргүй хазайлт) өөрчлөгдсөн үед л загварыг дахин тооцно; геометр (бүрдэл) нь параметрээр onParam-д баригдсан
      const kv1 = clamp(+s.kv || 1, 0.9, 1.1); if (kv1 !== kv || !M) { kv = kv1; M = model(); twK = -1; }
      bdK = "";
    },
    dispose() { kill(compG); car.mats.forEach((m) => m.dispose()); cgTex.dispose(); cgMat.dispose(); },
  };
  return I;
};

/* ======================= gearbox — Механик хурдны хайрцаг, зүтгэх хүчний диаграмм, авцуулга, дифференциал ======================= */
const ENGS = {
  pet: { n: "Бензин 2.0 л — 110 кВт @ 6000 эрг/мин (a = b = c = 1)", Pm: 110, nP: 6000, a: 1, b: 1, c: 1, nmin: 800, nmax: 6500, nl: 1500 },
  dsl: { n: "Дизель 2.2 л — 110 кВт @ 3800 эрг/мин (a 0.53, b 1.56, c 1.09)", Pm: 110, nP: 3800, a: 0.53, b: 1.56, c: 1.09, nmin: 750, nmax: 4000, nl: 1300 },
};
const ROADS = { asp: { n: "Хуурай асфальт (f 0.012, φ 0.8)", f: 0.012, phi: 0.8 }, grav: { n: "Хайрган зам (f 0.025, φ 0.6)", f: 0.025, phi: 0.6 }, dirt: { n: "Шороон зам (f 0.04, φ 0.5)", f: 0.04, phi: 0.5 }, snow: { n: "Цастай зам (f 0.03, φ 0.25)", f: 0.03, phi: 0.25 } };
// m — модуль (м); za/zb — тогтмол залгааны хос; S — хос бүрийн шүдний нийлбэр (төвийн зай тогтмол); R араа завсрын арааар; авцуулгын D/d
const GB = { m: 0.0035, za: 19, zb: 36, S: 55, zcR: 17, zmR: 33, zi: 22, rd: 0.31, Cd: 0.30, A: 2.2, rho: 1.06, aL: 0.48, hg: 0.55, WB: 2.7, Jin: 0.012, Je: 0.18, ilev: 5, rc: 0.035, mus: 0.10, cone: 7, Dc: 0.228, dc: 0.155, mpp: 3.5 };
const GEARS = ["1", "2", "3", "4", "5"], GCOL = ["#dc2626", "#ea580c", "#ca8a04", "#16a34a", "#2563eb"];
function gearGeo(z, m, b, ax = "x", bore = 0.2) {
  const rp = m * z / 2, ra = rp + m, rf = Math.max(rp - 1.25 * m, m * 1.4), s = new T.Shape(), tp = TAU / z;
  for (let k = 0; k < z; k++) { const a0 = k * tp - tp / 2; [[rf, a0], [rf, a0 + tp * 0.16], [ra, a0 + tp * 0.37], [ra, a0 + tp * 0.63], [rf, a0 + tp * 0.84], [rf, a0 + tp]].forEach(([r, a], j) => { const x = r * Math.cos(a), y = r * Math.sin(a); if (!k && !j) s.moveTo(x, y); else s.lineTo(x, y); }); }
  const h = new T.Path(); h.absarc(0, 0, Math.min(bore, rf * 0.55), 0, TAU, true); s.holes.push(h);
  const g = new T.ExtrudeGeometry(s, { depth: b, bevelEnabled: false, curveSegments: 3 }); g.translate(0, 0, -b / 2); if (ax === "x") g.rotateY(Math.PI / 2); return g;
}
MM.gearbox = (X) => {
  const P = X.p, K = 15, XG = -2.8, Y1 = 3.0, Yc = Y1 - GB.m * GB.S / 2 * K, BW = 0.022 * K, VS = 0.035, XO = 6.6, RR = 1.3;
  const PL = { a: 0.025, s34: 0.066, 3: 0.105, 2: 0.165, s12: 0.206, 1: 0.247, R: 0.302, s5R: 0.343, 5: 0.384, end: 0.43 }, xp = (k) => XG + PL[k] * K;
  const E = () => ENGS[P.eng] || ENGS.pet, RD = () => ROADS[P.road] || ROADS.asp;
  const Pe = (n) => { const e = E(), x = n / e.nP; return Math.max(0, e.Pm * (e.a * x + e.b * x * x - e.c * x * x * x)); };
  const Me = (n) => 9550 * Pe(n) / Math.max(n, 100);
  // ---- араа: зорилтот харьцаанаас бүхэл шүдний тоо (z_c + z_m = S) ----
  function gbox() {
    const i1 = +P.i1, icm = GB.zb / GB.za, psi = 1.1, q = (i1 / psi ** 3) ** (1 / 3);
    const tgt = P.prog === "geo" ? [i1, i1 ** (2 / 3), i1 ** (1 / 3)] : [3, 2, 1].map((n) => q ** n * psi ** (n * (n - 1) / 2));
    const z = {}, i = {}; let warn = "";
    [["1", tgt[0]], ["2", tgt[1]], ["3", tgt[2]], ["5", +P.i5]].forEach(([g, t]) => { let zc = Math.round(GB.S / (1 + t / icm)); zc = clamp(zc, 13, GB.S - 13); const zm = GB.S - zc; if (zc === 13 || zm === 13) warn = `${g}-р арааны z = 13 (шүдний доод хязгаар, профилийн шилжилт шаардлагатай)`; z[g] = [zc, zm]; i[g] = icm * zm / zc; });
    i["4"] = 1; i.R = icm * GB.zmR / GB.zcR; return { z, i, icm, tgt, warn };
  }
  let G = gbox();
  const etaG = (g) => (g === "4" ? 0.99 : 0.955), etaT = (g) => 0.96 * etaG(g);
  const alpha = () => Math.atan(+P.grade / 100), psiR = (a = alpha()) => RD().f * Math.cos(a) + Math.sin(a);
  const Fw = (v) => 0.5 * GB.rho * GB.Cd * GB.A * v * v, Fres = (v, a) => +P.mass * GV * psiR(a) + Fw(v);
  const vOf = (n, g) => n * TAU / 60 * GB.rd / (G.i[g] * +P.i0), nOf = (v, g) => v / GB.rd * G.i[g] * +P.i0 * 60 / TAU;
  const Fk = (n, g) => Me(n) * G.i[g] * +P.i0 * etaT(g) / GB.rd, dlt = (g) => 1.03 + 0.05 * G.i[g] ** 2;
  const Fphi = (ph) => { const a = alpha(); return ph * +P.mass * GV * (GB.aL * Math.cos(a) + GB.hg / GB.WB * Math.sin(a)) / (1 - ph * GB.hg / GB.WB); };
  const nM = () => { const e = E(); let b = e.nmin, mb = 0; for (let n = e.nmin; n <= e.nmax; n += 25) { const m = Me(n); if (m > mb) { mb = m; b = n; } } return b; };
  function perf() {
    const e = E(), m = +P.mass, out = { vmax: 0, gv: "1", vsh: {}, nsh: {}, t100: null, grade: 0, gradePhi: 0 };
    for (const g of GEARS) { for (let n = e.nmax; n >= e.nmin; n -= 20) { const v = vOf(n, g); if (Fk(n, g) >= Fres(v)) { if (v > out.vmax) { out.vmax = v; out.gv = g; } break; } } }
    for (let k = 0; k < 4; k++) { const g = GEARS[k], h = GEARS[k + 1], va = vOf(e.nmin, h), vb = vOf(e.nmax, g); let vs = vb * 0.995;
      for (let v = va; v <= vb; v += 0.2) { const ak = (Fk(nOf(v, g), g) - Fres(v)) / (m * dlt(g)), ah = (Fk(nOf(v, h), h) - Fres(v)) / (m * dlt(h)); if (ah >= ak) { vs = v; break; } }
      out.vsh[g] = vs; out.nsh[g] = [nOf(vs, g), nOf(vs, h)]; }
    // 0–100 км/ц: авцуулга гулсаж эхэлнэ, араа солих хугацаа 0.35 с (зүтгэлгүй)
    const lim = Fphi(RD().phi), nl = Math.max(nM() * 0.75, e.nmin + 500); let v = 0, t = 0, gi = 0, dead = 0;
    while (v < 100 / 3.6 && t < 60) { const g = GEARS[gi], n = Math.max(nOf(v, g), nl), Fd = dead > 0 ? 0 : Math.min(Fk(Math.min(n, e.nmax), g), lim), a = (Fd - Fres(v)) / (m * dlt(g));
      if (a <= 0 && dead <= 0 && (gi === 4 || v < out.vsh[g] - 0.5)) break; v = Math.max(0, v + a * 0.02); t += 0.02; dead -= 0.02; if (gi < 4 && v >= out.vsh[g]) { gi++; dead = 0.35; } }
    out.t100 = v >= 100 / 3.6 ? t : null;
    let D1 = 0; for (let n = e.nmin; n <= e.nmax; n += 50) D1 = Math.max(D1, (Fk(n, "1") - Fw(vOf(n, "1"))) / (m * GV));
    const f = RD().f, gr = (D) => Math.tan(clamp(Math.asin(clamp(D / Math.sqrt(1 + f * f), -1, 1)) - Math.atan(f), 0, 1.2)) * 100;
    out.D1 = D1; out.grade = gr(D1); out.gradePhi = gr(Fphi(RD().phi) / (m * GV)); return out;
  }
  // ---- хөдлөх сорил: авцуулгын гулсалт (J_e, J_v, жолоочийн хийн удирдлага), 0.5 мс алхамтай интеграл ----
  function launch() {
    const e = E(), m = +P.mass, i = G.i["1"] * +P.i0, et = etaT("1"), Jv = m * GB.rd ** 2 / (i * i) / et, Mmx = Me(nM()), cap0 = 1.6 * Mmx, tc = +P.tc, ws = e.nl * Math.PI / 30, dt = 0.0005;
    const Mres = (vv) => Fres(vv) * GB.rd / (i * et), lim = (P.split === "ice" ? Fphi(0.1) : Fphi(RD().phi)) * GB.rd / (i * et);
    let we = ws, wc = 0, wv = 0, W = 0, lock = false, stall = false, spin = false, tL = null, Mc = 0; const pts = [];
    for (let k = 0; k * dt < 7; k++) {
      const t = k * dt, cap = cap0 * clamp(t / tc, 0, 1), ne = we * 30 / Math.PI, Mfull = Me(Math.max(ne, 300)) * clamp((ne - 450) / 350, 0, 1), vv = wv * GB.rd / i;
      if (!lock) {
        const Me_ = clamp(0.8 * Mc + 2.5 * (ws - we), 0, Mfull); Mc = cap * Math.sign(we - wc || 1);
        we += (Me_ - Mc) / GB.Je * dt;
        if (Mc > lim) { spin = true; wv = Math.max(0, wv + (lim - Mres(vv)) / Jv * dt); wc = Math.max(wv, wc + (Mc - lim) / 0.04 * dt); }
        else { const acc = (Mc - Mres(vv)) / Jv; wv = wv <= 0 && acc < 0 ? 0 : Math.max(0, wv + acc * dt); wc = wv; }
        W += Math.abs(Mc * (we - wc)) * dt;
        if (we - wc < 0.5 && t > 0.05) { lock = true; tL = t; }
        if (ne < 500) { stall = true; break; }
      } else { const Mt = Math.min(Me(Math.max(ne, 300)) * 0.5, lim * 1.2); const acc = (Mt - Mres(vv)) / (Jv + GB.Je); we += acc * dt; wv = spin ? Math.max(0, wv + (lim - Mres(vv)) / Jv * dt) : we; wc = we; if (t > tL + 0.6) break; }
      if (k % 24 === 0) pts.push([+t.toFixed(3), we * 30 / Math.PI, wc * 30 / Math.PI]);
    }
    const A = 2 * Math.PI / 4 * (GB.Dc ** 2 - GB.dc ** 2);
    return { W, q: W / (A * 1e4), dT: 0.5 * W / (GB.mpp * 480), tL, stall, spin, moved: wv > 0.05, pts, lim, cap0 };
  }
  let PF = perf(), LR = null, lastSync = null;

  /* ---- 3D: хөдөлгүүрийн хэсэг, авцуулга, 3 голт хайрцгийн зүсэлт (1.5:1), кардан, гол дамжуулга + дифференциал ---- */
  const parts = {}, matsOwn = [];
  const steel = (c = "#b8c0ca", keep = true) => { const m = own(X, c, { m: 0.85, r: 0.3, e: "#f97316", ei: 0 }); if (keep) matsOwn.push(m); return m; };
  const reg = (k, mesh, tag) => { parts[k] = mesh; if (tag) X.tag(mesh, tag); return mesh; };
  const blk = X.rbox(2.6, 5.0, 2.8, 0.1, "#475569", { m: 0.4, r: 0.5 }); X.add(blk, XG - 0.16 * K - 1.45, 0.3, 0); X.tag(blk, "Хөдөлгүүр (хэсэгчлэн): Лейдерманы гадаад шинж P(n) = P_max[a·x + b·x² − c·x³], x = n/n_P");
  X.add(X.box(2.9, 0.3, 2.8, "#334155"), XG - 0.16 * K - 1.45, 0, 0);
  // авцуулга: маховик, хөтлөгдөх диск (фрикц), шахах диск, диафрагм пүрш, салгах холхивч
  const clG = new T.Group(); X.g.add(clG);
  const fly = reg("fly", cylA(X, 0.15 * K, 0.03 * K, steel("#9ca3af"), "x", 48), "Маховик (хөдөлгүүрийн тахир голтой)"); fly.position.set(XG - 0.15 * K, Y1, 0); clG.add(fly);
  const disc = reg("disc", cylA(X, 0.114 * K, 0.01 * K, steel("#57534e"), "x", 40), "Хөтлөгдөх диск, фрикц наклад D 228 / d 155 мм (2 гадаргуу)"); clG.add(disc);
  const ppl = reg("ppl", cylA(X, 0.12 * K, 0.018 * K, steel("#cbd5e1"), "x", 40), "Шахах диск + диафрагм пүрш (авцуулгын бүрхүүл)"); clG.add(ppl);
  const dia = new T.Mesh(new T.LatheGeometry([[0.03 * K, 0.02 * K], [0.11 * K, 0]].map(([r, y]) => new T.Vector2(r, y)), 32), own(X, "#64748b", { m: 0.8, r: 0.35, side: 1 })); dia.geometry.rotateZ(-Math.PI / 2); matsOwn.push(dia.material); clG.add(dia);
  const relB = cylA(X, 0.03 * K, 0.02 * K, X.mat("#1f2937", { m: 0.5 }), "x", 20); clG.add(relB); X.tag(relB, "Салгах холхивч (дөрөө дарахад диафрагм пүршийг түлхэнэ)");
  // голууд
  const inSh = reg("inSh", cylA(X, 0.014 * K, 0.17 * K, steel(), "x", 16), "Анхдагч (оролтын) гол — авцуулгаас хөтлөгдөнө"); inSh.position.set(XG - 0.06 * K, Y1, 0); X.g.add(inSh);
  const mainSh = reg("mainSh", cylA(X, 0.017 * K, (PL.end - PL.s34 + 0.02) * K, steel(), "x", 16), "Хоёрдогч (гаралтын) гол — чөлөөт араанууд холхивчоор суусан"); mainSh.position.set(XG + (PL.end + PL.s34 - 0.02) / 2 * K, Y1, 0); X.g.add(mainSh);
  const csSh = reg("csSh", cylA(X, 0.016 * K, 0.4 * K, steel(), "x", 16), "Завсрын гол (араануудын блок)"); csSh.position.set(XG + 0.2 * K, Yc, 0); X.g.add(csSh);
  const spinIn = [], spinCs = [], gearM = {};
  let gG = null, idlG = null, gearK = "", ringK = NaN;
  function buildGears() {
    kill(gG); gG = new T.Group(); X.g.add(gG); const mK = GB.m * K; gearK = `${P.i1}|${P.i5}|${P.prog}`;
    // g — араа («1»…«5», «R»): tick-д key.slice() хийхгүйн тулд урьдчилан хадгална
    const mk = (key, z, x, y, zz = 0, tag) => { const m = new T.Mesh(gearGeo(z, mK, BW, "x", 0.017 * K), steel(key.startsWith("gm") ? "#c7ced8" : "#aab3be", false)); m.position.set(x, y, zz); gG.add(m); reg(key, m, tag); gearM[key] = { m, z, g: key.slice(2) }; return m; };
    mk("gA", GB.za, xp("a"), Y1, 0, `Анхдагч голын араа z = ${GB.za} (тогтмол залгаа) + 4-р арааны шүдэт титэм`);
    mk("gB", GB.zb, xp("a"), Yc, 0, `Завсрын голын хөтлөгдөх араа z = ${GB.zb}; i_тогт = ${nf(G.icm, 3)}`);
    for (const g of ["1", "2", "3", "5"]) { const [zc, zm] = G.z[g]; mk("gc" + g, zc, xp(g), Yc, 0, `Завсрын голын ${g}-р арааны араа z = ${zc}`); mk("gm" + g, zm, xp(g), Y1, 0, `${g}-р арааны чөлөөт араа z = ${zm} (хоёрдогч гол дээр холхивчтой); i_${g} = ${nf(G.i[g], 3)}`); }
    // R: завсрын → завсрын (idler) → хоёрдогч; idler-ийн байрлал хоёр тойргийн огтлолцлоор
    const rc = GB.m * (GB.zcR + GB.zi) / 2 * K, rm = GB.m * (GB.zmR + GB.zi) / 2 * K, d = Y1 - Yc, yy = (rc * rc - rm * rm + d * d) / (2 * d), zz = Math.sqrt(Math.max(0, rc * rc - yy * yy));
    mk("gcR", GB.zcR, xp("R"), Yc, 0, `Завсрын голын R араа z = ${GB.zcR}`); mk("gmR", GB.zmR, xp("R"), Y1, 0, `R чөлөөт араа z = ${GB.zmR}; i_R = ${nf(G.i.R, 3)}`);
    mk("idl", GB.zi, xp("R"), Yc + yy, zz, `Урвуулах завсрын араа z = ${GB.zi} (эргэлтийн чиглэлийг өөрчилнө)`);
    shadow(gG); flow();
  }
  // синхронизаторууд (ступица + ханцуй), сэрээ, сэрээний гол
  const slvG = new T.LatheGeometry([[0.034, -0.012], [0.046, -0.012], [0.046, -0.004], [0.041, -0.004], [0.041, 0.004], [0.046, 0.004], [0.046, 0.012], [0.034, 0.012], [0.034, -0.012]].map(([r, y]) => new T.Vector2(r * K, y * K)), 32); slvG.rotateZ(-Math.PI / 2);
  const sleeves = {}; [["s12", "1–2-р арааны"], ["s34", "3–4-р арааны"], ["s5R", "5-р ба R арааны"]].forEach(([k, n], j) => {
    const s = reg(k, new T.Mesh(slvG, steel("#d4a017")), `${n} синхронизатор: ханцуй + ступица, гуулин конус хаалт (μ ≈ 0.1, α = 7°)`); s.position.set(xp(k), Y1, 0); X.g.add(s);
    const rail = cylA(X, 0.006 * K, 0.42 * K, X.mat("#94a3b8", { m: 0.8, r: 0.3 }), "x", 10); rail.position.set(XG + 0.215 * K, Y1 + 0.085 * K + j * 0.012 * K, -0.03 * K + j * 0.03 * K); X.g.add(rail);
    const fork = X.box(0.006 * K, 0.04 * K, 0.07 * K, "#64748b", { m: 0.6 }); fork.position.set(xp(k), Y1 + 0.045 * K, 0); X.g.add(fork);
    sleeves[k] = { s, fork, x0: xp(k), cur: 0 }; });
  // их бие (зүсэлт): ар тал, ёроол, тос
  const hsM = own(X, "#cbd5e1", { m: 0.6, r: 0.4, op: 0.35 }); matsOwn.push(hsM);
  const back = X.box(0.46 * K, Y1 + 1.5 - 0.25, 0.06, hsM); back.position.set(XG + 0.215 * K, 0.25, -1.55); X.g.add(back); X.tag(back, "Хурдны хайрцгийн их бие (зүсэлт — урд тал нээлттэй)");
  X.add(X.box(0.47 * K, 0.25, 3.2, "#64748b", { m: 0.5, r: 0.5 }), XG + 0.215 * K, 0, 0);
  const oilM = own(X, "#d4a017", { op: 0.32, r: 0.2 }); matsOwn.push(oilM); const oil = X.box(0.45 * K, Yc - 0.6, 3.0, oilM); oil.position.set(XG + 0.215 * K, 0.25, 0); X.g.add(oil); X.tag(oil, "Трансмиссийн тос GL-4 75W-90: завсрын голын араанууд шаржиж цацна");
  // гаралтын фланц, кардан, гол дамжуулга, дифференциал
  const flange = reg("flange", cylA(X, 0.05 * K, 0.02 * K, steel(), "x", 24), "Гаралтын фланц"); flange.position.set(XG + PL.end * K + 0.2, Y1, 0); X.g.add(flange);
  const prop = reg("prop", cylA(X, 0.022 * K, XO - RR - 0.35 - (XG + PL.end * K + 0.35), steel("#9aa4b1"), "x", 16), "Кардан гол (хос карданы үетэй)"); prop.position.set((XO - RR - 0.35 + XG + PL.end * K + 0.35) / 2, Y1, 0); X.g.add(prop);
  const pin = reg("pin", new T.Mesh((() => { const g = new T.ConeGeometry(0.33, 0.55, 11); g.rotateZ(-Math.PI / 2); return g; })(), steel("#a8b0bb")), "Гол дамжуулгын хөтлөгч конус араа (pinion)"); pin.position.set(XO - RR, Y1, 0); X.g.add(pin);
  const cage = new T.Group(); cage.position.set(XO, Y1, 0); X.g.add(cage);
  const ringG = new T.Group(); ringG.position.z = -0.33 - 0.12; cage.add(ringG);
  const spG = new T.Group(); cage.add(spG); const cpin = cylA(X, 0.06, 0.95, X.mat("#94a3b8", { m: 0.8 }), "y", 10); spG.add(cpin);
  const spU = reg("spU", cylA(X, 0.22, 0.14, steel("#c7ced8"), "y", 12), "Дифференциалын сателлит (хиймэл араа) — дугуйн хурд ялгаатай үед эргэнэ"), spD = cylA(X, 0.22, 0.14, spU.material, "y", 12); spU.position.y = 0.36; spD.position.y = -0.36; spG.add(spU, spD);
  [-1, 1].forEach((s) => { const d = cylA(X, 0.62, 0.05, X.mat("#64748b", { m: 0.6 }), "z", 28); d.position.z = s * 0.55; cage.add(d); });
  X.tag(cage, "Нээлттэй дифференциал: M_з = M_б = M₀/2, n_з + n_б = 2·n_хайрцаг");
  const sideL = reg("sideL", cylA(X, 0.34, 0.16, steel(), "z", 14), "Хагас голын араа (зүүн)"), sideR = reg("sideR", cylA(X, 0.34, 0.16, steel(), "z", 14), "Хагас голын араа (баруун)"); sideL.position.set(XO, Y1, -0.36); sideR.position.set(XO, Y1, 0.36); X.g.add(sideL, sideR);
  const axL = reg("axL", cylA(X, 0.09, 2.3, steel("#9aa4b1"), "z", 14), "Зүүн хагас гол"), axR = reg("axR", cylA(X, 0.09, 2.3, steel("#9aa4b1"), "z", 14), "Баруун хагас гол"); axL.position.set(XO, Y1, -1.7); axR.position.set(XO, Y1, 1.7); X.g.add(axL, axR);
  const hubs = [-1, 1].map((s) => { const h = cylA(X, 0.5, 0.12, X.mat("#374151", { m: 0.6 }), "z", 6); h.position.set(XO, Y1, s * 2.9); X.g.add(h); return h; });
  X.add(X.box(2.4, Y1 - 1.4, 1.2, "#475569", { m: 0.4 }), XO, 0, 0);
  function buildRing() { kill(ringG.children[0]); ringK = +P.i0; const zr = Math.round(11 * +P.i0), m = new T.Mesh(gearGeo(zr, 2 * RR / zr, 0.24, "z", 0.6), steel("#b0b8c3", false)); ringG.add(m); reg("ring", m, `Гол дамжуулгын титэм араа z = ${zr} / z_pinion = 11 → i₀ = ${nf(zr / 11, 2)}`); flow(); }
  const dev = X.device({ w: 2.6, h: 1.9, d: 1.0, color: "#1f2937", screen: { w: 2.3, h: 1.35, y: 1.05, px: 420, bg: "#04130c" }, label: "ХЭМЖИЛТ", labelColor: "#94a3b8", labelY: 0.18 }); X.add(dev.g, -5.4, 0, 2.5, 0.2);
  X.tag(dev.g, "Хэмжилтийн блок: эргэлт, араа, хурд, зүтгэх хүч");
  const lblE = X.label("", [XG + 0.2 * K, Y1 + 2.1, 0], { cls: "big" });
  X.label("Авцуулга", [XG - 0.1 * K, Y1 + 2.5, 0]); X.label("Дифференциал", [XO, Y1 + 1.9, 0]);
  const FLOW = { N: [], 1: ["gB", "csSh", "gc1", "gm1", "s12"], 2: ["gB", "csSh", "gc2", "gm2", "s12"], 3: ["gB", "csSh", "gc3", "gm3", "s34"], 4: ["s34"], 5: ["gB", "csSh", "gc5", "gm5", "s5R"], R: ["gB", "csSh", "gcR", "idl", "gmR", "s5R"] };
  const TAIL = ["mainSh", "flange", "prop", "pin", "ring", "spU", "sideL", "sideR", "axL", "axR"];
  function flow() {
    const g = P.gear, on = g !== "N" ? new Set(["fly", "disc", "ppl", "inSh", "gA", ...FLOW[g], ...TAIL]) : new Set(), ei = run ? 0.6 : 0.3;
    for (const [k, m] of Object.entries(parts)) { if (!m.material?.emissive || m.material.userData?.shared) continue; m.material.emissiveIntensity = on.has(k) ? ei : 0; }
  }

  /* ---- төлөв ---- */
  let seed = newSeed(), rn = rng(seed), run = false, angE = 0, angC = 0, angCS = 0, angO = 0, angL = 0, angR = 0, angS = 0, clutch = 1, shiftT = 0, prevG = "N", syncDur = 0.3, lp = null, lpT = 0, recs = 0;
  const g10 = gate(8);
  function sleeveTarget(k) { const g = P.gear; if (k === "s12") return g === "1" ? 1 : g === "2" ? -1 : 0; if (k === "s34") return g === "3" ? 1 : g === "4" ? -1 : 0; return g === "5" ? 1 : g === "R" ? -1 : 0; }
  function speeds() {
    const g = P.gear, n = run ? +P.n : 0, we = n * TAU / 60, wi = we * clutch, i = g === "N" ? null : G.i[g], wo = lp ? lp.wo : (i ? wi / i * (g === "R" ? -1 : 1) : 0), wcg = wo / +P.i0;
    let wl = wcg, wr = wcg; if (P.split === "turn") { const t = 1.55, R0 = 10; wl = wcg * (R0 - t / 2) / R0; wr = wcg * (R0 + t / 2) / R0; } else if (lp?.spin || (P.split === "ice" && lp)) { wl = 0; wr = 2 * wcg; }
    return { we, wi, wcs: -wi / G.icm, wo, wcg, wl, wr, v: Math.abs(wcg) * GB.rd };
  }
  function opPoint(g) { const n = +P.n, v = vOf(n, g), F = Fk(n, g), R = Fres(v), D = (F - Fw(v)) / (+P.mass * GV), a = (F - R) / (+P.mass * dlt(g)); return { n, v, F, R, D, a }; }
  function setChart() {
    X.plotClear(); const cv = P.cv || "trac", e = E();
    if (cv === "launch") { X.chartCfg({ x: "t, с", y: "n, эрг/мин", type: "line", fit: false, series: [{ n: "n_хөдөлгүүр", c: "#dc2626" }, { n: "n_авцуулгын гаралт", c: "#2563eb" }], xr: null, yr: null, lines: [] });
      if (LR) { X.plotSet(0, LR.pts.map((p) => [p[0], p[1]])); X.plotSet(1, LR.pts.map((p) => [p[0], p[2]])); } return; }
    const ser = GEARS.map((g, k) => ({ n: g + "-р", c: GCOL[k] }));
    if (cv === "trac") { X.chartCfg({ x: "v, км/ц", y: "F, кН", type: "line", fit: false, series: [...ser, { n: `F_ψ+F_w (${nf(+P.grade, 0)} %)`, c: "#0f172a" }, { n: "тэгш зам", c: "#94a3b8" }], xr: [0, 220], yr: [0, null], lines: [{ y: Fphi(RD().phi) / 1000, n: "F_φ барьцалдалт", c: "#7c3aed" }] }); }
    else if (cv === "dyn") { X.chartCfg({ x: "v, км/ц", y: "D (динамик хүчин зүйл)", type: "line", fit: false, series: ser, xr: [0, 220], yr: [0, null], lines: [{ y: psiR(), n: `ψ = ${nf(psiR(), 3)}`, c: "#0f172a" }, { y: RD().f, n: "f (тэгш)", c: "#94a3b8" }] }); }
    else X.chartCfg({ x: "v, км/ц", y: "n, эрг/мин", type: "line", fit: false, series: [...ser, { n: "Араа солих", c: "#0f172a" }], xr: [0, 220], yr: [0, e.nmax * 1.05], lines: [{ y: nM(), n: "n_M", c: "#7c3aed" }, { y: e.nP, n: "n_P", c: "#e11d48" }] });
    GEARS.forEach((g, k) => { const pts = []; for (let j = 0; j <= 28; j++) { const n = lerp(e.nmin, e.nmax, j / 28), v = vOf(n, g); pts.push([v * 3.6, cv === "trac" ? Fk(n, g) / 1000 : cv === "dyn" ? (Fk(n, g) - Fw(v)) / (+P.mass * GV) : n]); } X.plotSet(k, pts); });
    if (cv === "trac") { const a = [], b = []; for (let v = 0; v <= 220; v += 10) { a.push([v, Fres(v / 3.6) / 1000]); b.push([v, Fres(v / 3.6, 0) / 1000]); } X.plotSet(5, a); X.plotSet(6, b); }
    if (cv === "saw") { const pts = [[0, e.nmin]]; GEARS.slice(0, 4).forEach((g) => { const vs = PF.vsh[g] * 3.6, [n1, n2] = PF.nsh[g]; pts.push([vs, n1], [vs, n2]); }); pts.push([PF.vmax * 3.6, nOf(PF.vmax, "5")]); X.plotSet(5, pts); }
  }
  function screen() {
    const s = speeds(), g = P.gear, op = g !== "N" && g !== "R" ? opPoint(g) : null;
    setS(dev.scr, [`n ${run ? nf(+P.n, 0) : 0} эрг/мин`, `араа ${g}  i ${g === "N" ? "—" : nf(G.i[g], 2)}`, `v ${nf(s.v * 3.6, 1)} км/ц`, op && run ? `F_k ${nf(op.F / 1000, 2)} кН` : "F_k —"]);
    setL(lblE, g === "N" ? "N — хүч дамжихгүй (завсрын гол л эргэнэ)" : `${g === "R" ? "R" : g + "-р"} араа: i = ${nf(G.i[g], 3)} · i·i₀ = ${nf(G.i[g] * +P.i0, 2)}${op ? ` · F_k = ${nf(op.F / 1000, 2)} кН` : ""}`);
  }
  function checks() {
    const p = PF, q = [1, 2, 3, 4].map((k) => G.i[String(k)] / G.i[String(k + 1)]), e = E(), Mm = nM();
    const drops = [1, 2, 3, 4].map((k) => p.nsh[String(k)]?.[1] ?? 0), low = drops.filter((n) => n < Mm * 0.8).length;
    X.result(`<b>Шатлал:</b> ${GEARS.map((g) => `i<sub>${g}</sub> = ${nf(G.i[g], 3)} (${g === "4" ? "шууд" : G.z[g].join("/")})`).join(", ")}, i<sub>R</sub> = ${nf(G.i.R, 2)}; хуваарь ${P.prog === "geo" ? "геометр" : "прогрессив (Янте, ψ = 1.1)"}: q = ${q.map((v) => nf(v, 2)).join(" · ")}; хүрээ i₁/i₅ = ${nf(G.i["1"] / G.i["5"], 2)}.${G.warn ? " ⚠ " + G.warn : ""}<br>` +
      `<b>Динамик (${nf(+P.mass, 0)} кг, ${RD().n}, налуу ${nf(+P.grade, 0)} %):</b> v<sub>max</sub> = <b>${nf(p.vmax * 3.6, 0)} км/ц</b> (${p.gv}-р араанд), 0–100 км/ц = <b>${p.t100 ? nf(p.t100, 1) + " с" : "хүрэхгүй"}</b>, D<sub>1max</sub> = ${nf(p.D1, 3)} → давах налуу ${nf(p.grade, 0)} %, барьцалдалтаар хязгаарлагдах ${nf(p.gradePhi, 0)} %${p.gradePhi < p.grade ? " (дугуй буксуурна)" : ""}.<br>` +
      `<b>Араа солих цэг (хамгийн их хурдатгал):</b> ${GEARS.slice(0, 4).map((g) => `${g}→${+g + 1}: ${nf(p.vsh[g] * 3.6, 0)} км/ц, n ${nf(p.nsh[g][0], 0)} → ${nf(p.nsh[g][1], 0)}`).join("; ")}. ${low ? `⚠ ${low} шилжилтийн дараа n < 0.8·n<sub>M</sub> (${nf(Mm, 0)}) — шатлал хэт урт.` : "Шилжилтийн дараа эргэлт n<sub>M</sub>-ийн орчимд үлдэнэ ✓."}` +
      (LR ? `<br><b>Хөдлөх сорил:</b> ${LR.stall ? "хөдөлгүүр унтарлаа ✗" : LR.spin ? "дугуй буксуурлаа" + (LR.moved ? "" : " — машин хөдөлсөнгүй ✗") : `гулсалт ${nf(LR.tL, 2)} с`}, гулсалтын ажил W = ${nf(LR.W / 1000, 1)} кДж, хувийн ажил q = ${nf(LR.q, 0)} Ж/см² ${LR.q <= 70 ? "✓" : "✗ (> 70)"}, шахах дискний халалт ΔT ≈ ${nf(LR.dT, 1)} °C.` : "") +
      (lastSync ? `<br><b>Сүүлийн шилжилт ${lastSync.from}→${lastSync.to}:</b> Δn = ${nf(lastSync.dn, 0)} эрг/мин, M<sub>син</sub> = ${nf(lastSync.Ms, 1)} Н·м, t<sub>син</sub> = ${nf(lastSync.t * 1000, 0)} мс, конусын ажил ${nf(lastSync.W, 0)} Ж.` : ""));
    X.step(5);
  }

  const I = {
    title: "Хурдны хайрцаг: хос араа, синхронизатор, шатлалын харьцаа, зүтгэх хүчний диаграмм, авцуулгын гулсалт, дифференциал",
    goal: "Гурван голт 5 шатлалт механик хурдны хайрцгийн зүсэлтэд араа бүрийн <b>хүчний урсгалыг</b> дагаж (тогтмол залгаа → завсрын гол → сонгосон хос → синхронизатор → хоёрдогч гол), шүдний тооноос <b>дамжуулах тоо</b>-г тооцох; хөдөлгүүрийн гадаад шинжээр <b>зүтгэх хүчний диаграмм F<sub>k</sub>(v)</b>, Чудаковын <b>динамик хүчин зүйл D</b>, эсэргүүцлийн хүчтэй тэнцвэрээс хамгийн их хурд, давах налуу, араа солих оновчтой цэгийг тодорхойлох; синхронизаторын тохирох хугацаа, <b>авцуулгын гулсалтын ажил</b>, нээлттэй дифференциалын моментын хуваарилалтыг шалгах.",
    kit: ["5 шатлалт механик хурдны хайрцгийн зүсэлт (3 гол, 3 синхронизатор, R завсрын араа), 1.5:1", "Нэг дисктэй хуурай авцуулга (D 228 мм), маховик", "Кардан гол, гол дамжуулга (титэм + конус араа), нээлттэй дифференциал", "Эргэлт хэмжигч (хөдөлгүүр, гаралт, хоёр дугуй)", "Араа солих хүчний динамометр (бариул)", "Шүдний тоолуур, штангенциркуль"],
    theory: "<p><b>Дамжуулах тоо:</b> i<sub>k</sub> = (z<sub>b</sub>/z<sub>a</sub>)·(z<sub>m,k</sub>/z<sub>c,k</sub>); хос бүрт z<sub>c</sub> + z<sub>m</sub> = const (ижил модуль, төвийн зай a<sub>w</sub> = m·Σz/2). 4-р араа шууд (i = 1, хамгийн их η), 5-р — хурдасгах (i &lt; 1), R — завсрын арааар эргэлт урвуулна. Шатлал: геометр i<sub>k</sub> = i<sub>1</sub><sup>(n−k)/(n−1)</sup>, прогрессив (Янте) i<sub>k</sub> = q<sup>n−k</sup>·ψ<sup>(n−k)(n−k−1)/2</sup>.</p>" +
      "<p><b>Хөдөлгүүрийн гадаад шинж (Лейдерман):</b> P = P<sub>max</sub>[a·x + b·x² − c·x³], x = n/n<sub>P</sub>; M = 9550·P/n. <b>Зүтгэх хүч:</b> F<sub>k</sub> = M·i<sub>k</sub>·i<sub>0</sub>·η<sub>тр</sub>/r<sub>д</sub>; v = 0.377·r<sub>д</sub>·n/(i<sub>k</sub>·i<sub>0</sub>) км/ц.</p>" +
      "<p><b>Эсэргүүцэл:</b> F<sub>ψ</sub> = m·g·(f·cos α + sin α), F<sub>w</sub> = ½·ρ·C<sub>x</sub>·A·v² (Улаанбаатарт ρ ≈ 1.06 кг/м³). <b>Динамик хүчин зүйл</b> D = (F<sub>k</sub> − F<sub>w</sub>)/(m·g); хурдатгал a = (D − ψ)·g/δ, δ ≈ 1.03 + 0.05·i<sub>k</sub>². <b>Барьцалдалтын хязгаар</b> (хойд хөтлөгч): F<sub>φ</sub> = φ·m·g·(a/L·cos α + h/L·sin α)/(1 − φ·h/L).</p>" +
      "<p><b>Синхронизатор:</b> конусын момент M<sub>с</sub> = F<sub>a</sub>·μ·r<sub>c</sub>/sin α; тохирох хугацаа t = J<sub>оролт</sub>·Δω·i<sub>k</sub>/M<sub>с</sub>, ажил ½·J·Δω². R араа ихэвчлэн синхронизаторгүй — зогсож байж залгана.</p>" +
      "<p><b>Авцуулга:</b> багтаамж M<sub>с</sub> = β·M<sub>max</sub> (β = 1.3–1.8); гулсалтын ажил W = ∫M<sub>с</sub>·(ω<sub>д</sub> − ω<sub>с</sub>)dt, хувийн ажил q = W/A ≤ 50–70 Ж/см², шахах дискний халалт ≤ 10–15 °C нэг хөдлөлтөд (сургалтын утга). <b>Нээлттэй дифференциал</b> моментыг тэнцүү хуваана: нэг дугуй мөсөн дээр байхад нийт зүтгэл 2·μ<sub>бага</sub>·N<sub>дугуй</sub>-ээр хязгаарлагдана.</p>",
    safety: "Стенд ажиллаж байхад зүсэлтийн нээлттэй араа, кардан, хагас голд хүрэхгүй; хамгаалалтын тор, хаалтыг суулгана. Араа солих, тохируулгыг хөдөлгүүрийг зогсоож, түлхүүрийг авсны дараа (LOTO); халуун тос, авцуулгын тоосонд (наклад) амьсгалын хамгаалалт хэрэглэнэ.",
    steps: ["Араа бүрийг залгаж хүчний урсгалыг 3D дээр дагана, шүдний тооноос i_k-г тооцно", "Хөдөлгүүрийг асааж араа бүрт ажлын цэгийг (n, v, F_k, D) хэмжинэ", "Зүтгэх хүчний диаграммаас v_max, давах налуу, барьцалдалтын хязгаарыг тодорхойлно", "Хурдны сэрээгээр араа солих цэг, синхронизаторын хугацааг шалгана", "Налуу дээр хөдлөх сорилоор авцуулгын гулсалтын ажлыг үнэлнэ", "Шатлалын харьцааг дүгнэнэ"],
    params: [
      { k: "gear", n: "Араа", opts: [["N", "N — сул"], ["1", "1"], ["2", "2"], ["3", "3"], ["4", "4 — шууд"], ["5", "5 — хурдасгах"], ["R", "R — ухрах"]], v: "N" },
      { k: "n", n: "Хөдөлгүүрийн эргэлт n", u: "эрг/мин", min: 800, max: 6500, step: 50, v: 2500 },
      { k: "eng", n: "Хөдөлгүүр", opts: Object.entries(ENGS).map(([k, o]) => [k, o.n]), v: "pet" },
      { k: "i1", n: "1-р арааны дамжуулах тоо (зорилт)", min: 3.0, max: 4.6, step: 0.05, v: 3.6 },
      { k: "i5", n: "5-р арааны дамжуулах тоо (зорилт)", min: 0.68, max: 0.95, step: 0.01, v: 0.8 },
      { k: "prog", n: "Шатлалын хуваарь", opts: [["geo", "Геометр"], ["prog", "Прогрессив (Янте)"]], v: "geo" },
      { k: "i0", n: "Гол дамжуулга i₀", min: 3.0, max: 4.8, step: 0.05, v: 3.9 },
      { k: "mass", n: "Машины масс", u: "кг", min: 1100, max: 2200, step: 50, v: 1450 },
      { k: "road", n: "Замын гадаргуу", opts: Object.entries(ROADS).map(([k, o]) => [k, o.n]), v: "asp" },
      { k: "grade", n: "Замын налуу", u: "%", min: 0, max: 30, step: 1, v: 0 },
      { k: "tc", n: "Авцуулга залгах хугацаа", u: "с", min: 0.3, max: 2.5, step: 0.1, v: 1.2 },
      { k: "fk", n: "Араа солих бариулын хүч", u: "Н", min: 30, max: 150, step: 5, v: 70 },
      { k: "split", n: "Дифференциал (хөтлөгч тэнхлэг)", opts: [["same", "Хоёр дугуй ижил гадаргуу"], ["ice", "Баруун дугуй мөсөн дээр (μ = 0.1)"], ["turn", "Эргэлт R = 10 м"]], v: "same" },
      { k: "cv", n: "График", opts: [["trac", "Зүтгэх хүчний диаграмм F(v)"], ["dyn", "Динамик паспорт D(v)"], ["saw", "Хурдны сэрээ n(v), араа солих"], ["launch", "Хөдлөх сорил: авцуулгын гулсалт"]], v: "trac" },
    ],
    actions: [{ k: "run", n: "Хөдөлгүүр асаах", pri: true, icon: "play" }, { k: "meas", n: "Ажлын цэгийг хэмжих", icon: "rec" }, { k: "all", n: "Бүх араагаар хэмжих", icon: "list" }, { k: "launch", n: "Хөдлөх сорил (налуу)", icon: "flag" }, { k: "chk", n: "Тооцоолж дүгнэх", icon: "check" }],
    chart: { x: "v, км/ц", y: "F, кН", type: "line", series: [{ n: "1-р" }] },
    cols: ["Араа", "i_k (z_c/z_m)", "n, эрг/мин", "v, км/ц", "F_k, Н", "F_ψ+F_w, Н", "D", "a, м/с²"],
    view: { pos: [0.4, 8.4, 17.5], target: [0.2, 2.4, 0] },
    reset() {
      seed = newSeed(); rn = rng(seed); run = false; clutch = 1; lp = null; LR = null; lastSync = null; prevG = P.gear; recs = 0;
      G = gbox(); PF = perf(); buildGears(); buildRing(); X.act("run", { n: "Хөдөлгүүр асаах", on: false }); setChart(); X.result(null); screen();
    },
    onParam(k, v) {
      if (k === "gear") {
        const old = prevG, nw = P.gear, s = speeds(), moving = run && old !== "N" && old !== "R" && s.v > 0.3;
        if (nw === "R" && moving) { X.note("R араа синхронизаторгүй — машин бүрэн зогссоны дараа залгана (шүд хангинана)", true); X.setParam("gear", old); return; }
        if (run && moving && nw !== "N" && nw !== "R") { const n2 = +P.n * G.i[nw] / G.i[old];
          if (n2 > E().nmax) { X.note(`${old}→${nw}: n = ${nf(n2, 0)} > n_max ${E().nmax} — хөдөлгүүр хэт эргэнэ, араа бууруулахгүй`, true); X.setParam("gear", old); return; }
          if (n2 < E().nmin) X.note(`n = ${nf(n2, 0)} < n_min — хөдөлгүүр «чичирч» унтарч болзошгүй`, true);
          const wo = s.v / GB.rd * +P.i0, dw = Math.abs(wo * G.i[nw] - wo * G.i[old]), Ms = +P.fk * GB.ilev * 0.85 * GB.mus * GB.rc / Math.sin(GB.cone * D2R), t = GB.Jin * dw * G.i[nw] / Ms;
          lastSync = { from: old, to: nw, dn: dw * 30 / Math.PI, Ms, t, W: 0.5 * GB.Jin * dw * dw }; syncDur = clamp(t * 3, 0.15, 2.5);
          X.note(`Синхронизатор: Δn = ${nf(lastSync.dn, 0)} эрг/мин, t = ${nf(t * 1000, 0)} мс (M_с = ${nf(Ms, 1)} Н·м)`); X.setParam("n", clamp(Math.round(n2 / 50) * 50, E().nmin, E().nmax)); X.step(3);
        } else if (run && nw !== "N" && old === "N") { const wi = +P.n * TAU / 60, Ms = +P.fk * GB.ilev * 0.85 * GB.mus * GB.rc / Math.sin(GB.cone * D2R), t = GB.Jin * wi * (nw === "R" ? 1 : G.i[nw]) / Ms;
          lastSync = { from: old, to: nw, dn: +P.n, Ms, t, W: 0.5 * GB.Jin * wi * wi }; syncDur = clamp(t * 3, 0.15, 2.5); }
        else syncDur = 0.3;
        shiftT = syncDur; prevG = nw; flow(); X.step(0); screen(); return;
      }
      if (["i1", "i5", "prog"].includes(k)) { G = gbox(); buildGears(); if (G.warn) X.note(G.warn, true); }
      if (k === "i0") buildRing();
      if (k === "eng") { const e = E(); if (+P.n > e.nmax) X.setParam("n", e.nmax); }
      PF = perf(); setChart(); screen();
    },
    onAction(k) {
      if (k === "run") { run = !run; lp = null; X.act("run", { n: run ? "Хөдөлгүүр зогсоох" : "Хөдөлгүүр асаах", on: run }); flow(); if (run) X.step(1); }
      else if (k === "meas" || k === "all") {
        if (!run) { X.note("Хөдөлгүүрийг асааж араа залгана уу", true); return; }
        const list = k === "all" ? GEARS : [P.gear]; if (k === "meas" && (P.gear === "N" || P.gear === "R")) { X.note("1–5-р араа залгана уу", true); return; }
        for (const g of list) { const o = opPoint(g), nz = (v, s) => v * (1 + rn.g() * s); X.row([g, `${nf(G.i[g], 3)} (${g === "4" ? "шууд" : G.z[g].join("/")})`, Math.round(nz(o.n, 0.003)), +nz(o.v * 3.6, 0.003).toFixed(1), Math.round(nz(o.F, 0.01)), Math.round(o.R), +o.D.toFixed(3), +o.a.toFixed(2)]); recs++; }
        X.step(1); if (recs >= 5) X.step(2);
      } else if (k === "launch") {
        if (P.gear !== "1") { X.setParam("gear", "1"); prevG = "1"; shiftT = 0; flow(); }
        LR = launch(); lp = { t: 0, pts: LR.pts, wo: 0, spin: LR.spin }; X.setParam("cv", "launch"); setChart(); X.step(4);
        X.row(["1 (хөдлөх)", nf(G.i["1"] * +P.i0, 2), E().nl, 0, Math.round(LR.cap0 * G.i["1"] * +P.i0 * etaT("1") / GB.rd), Math.round(Fres(0)), LR.stall ? "унтарсан" : LR.spin ? "буксуур" : `${nf(LR.tL, 2)} с`, `W ${nf(LR.W / 1000, 1)} кДж`]);
        X.note(LR.stall ? "Хөдөлгүүр унтарлаа — авцуулгыг удаан залга эсвэл эргэлтийг нэм" : LR.spin && !LR.moved ? "Дугуй буксуурлаа — машин хөдөлсөнгүй (нээлттэй дифференциал / барьцалдалт)" : `Гулсалтын ажил ${nf(LR.W / 1000, 1)} кДж, q = ${nf(LR.q, 0)} Ж/см²`, LR.stall || (LR.spin && !LR.moved));
      } else if (k === "chk") { PF = perf(); checks(); }
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05); if (shiftT > 0) shiftT = Math.max(0, shiftT - st);
      clutch = lerp(clutch, shiftT > 0 ? 0 : 1, clamp(st * 10, 0, 1));
      if (lp) { lp.t += st * 0.5; const i = Math.min(lp.pts.length - 1, Math.floor(lp.t / Math.max(1e-3, lp.pts[1]?.[0] || 0.012))), p = lp.pts[i]; lp.ne = p[1]; lp.nc = p[2]; lp.wo = p[2] * TAU / 60 / G.i["1"]; if (i >= lp.pts.length - 1) lp = null; }
      const s = speeds(), we = lp ? lp.ne * TAU / 60 : s.we, wi = lp ? lp.nc * TAU / 60 : s.wi;
      angE += we * VS * st; angC += wi * VS * st; angO += s.wo * VS * st; const cg = s.wcg * VS * st; angL += s.wl * VS * st; angR += s.wr * VS * st; angS += (s.wl - s.wr) * VS * st * 1.5;
      fly.rotation.x = ppl.rotation.x = dia.rotation.x = angE; disc.rotation.x = inSh.rotation.x = angC;
      angCS += -wi / G.icm * VS * st; csSh.rotation.x = angCS;
      for (const key in gearM) { const o = gearM[key];   // for…in — кадр бүр Object.entries массив үүсгэхгүй
        if (key === "gA") o.m.rotation.x = angC; else if (key === "gB" || key.startsWith("gc")) o.m.rotation.x = angCS + (key === "gB" ? Math.PI / o.z : 0);
        else if (key.startsWith("gm")) { const g = o.g, zc = g === "R" ? GB.zcR : G.z[g][0]; o.m.rotation.x = g === "R" ? angCS * GB.zcR / GB.zmR : -angCS * zc / o.z + Math.PI / o.z; }
        else if (key === "idl") o.m.rotation.x = -angCS * GB.zcR / GB.zi;
      }
      const eng = P.gear === "N" ? 0 : 1; mainSh.rotation.x = flange.rotation.x = prop.rotation.x = pin.rotation.x = angO * eng;
      cage.rotation.z = (cage.rotation.z + cg * eng) % TAU; sideL.rotation.z = axL.rotation.z = hubs[0].rotation.z = angL * eng; sideR.rotation.z = axR.rotation.z = hubs[1].rotation.z = angR * eng; spU.rotation.y = angS;
      for (const k2 in sleeves) { const o = sleeves[k2], tg = sleeveTarget(k2) * 0.011 * K, sp = shiftT > 0 ? 0.011 * K / syncDur : 0.2; o.cur += clamp(tg - o.cur, -sp * st * 2, sp * st * 2); o.s.position.x = o.x0 + o.cur; o.fork.position.x = o.x0 + o.cur; o.s.rotation.x = angO * eng; }
      ppl.position.set(XG - 0.105 * K + (1 - clutch) * 0.012 * K, Y1, 0); disc.position.set(XG - 0.125 * K, Y1, 0); dia.position.set(XG - 0.096 * K + (1 - clutch) * 0.012 * K, Y1, 0); relB.position.set(XG - 0.06 * K + (1 - clutch) * 0.012 * K, Y1, 0);
      if (g10(dt)) screen();
    },
    read() {
      const s = speeds(), g = P.gear, op = g !== "N" && g !== "R" ? opPoint(g) : null;
      return [["Араа / i_k", g === "N" ? "N" : `${g} / ${nf(G.i[g], 3)}`], ["Нийт i_k·i₀", g === "N" ? "—" : nf(G.i[g] * +P.i0, 2)], ["Хөдөлгүүр n / M", `${run ? nf(+P.n, 0) : 0} / ${nf(Me(+P.n), 0)}`, "эрг/мин / Н·м"],
        ["Хурд v", nf(s.v * 3.6, 1), "км/ц"], ["Зүтгэх хүч F_k", op ? nf(op.F, 0) : "—", "Н"], ["F_ψ + F_w", op ? nf(op.R, 0) : nf(Fres(0), 0), "Н"], ["Динамик хүчин зүйл D", op ? nf(op.D, 3) : "—"], ["Хурдатгал a", op ? nf(op.a, 2) : "—", "м/с²"],
        ["Дугуй n_з / n_б", `${nf(Math.abs(s.wl) * 30 / Math.PI, 0)} / ${nf(Math.abs(s.wr) * 30 / Math.PI, 0)}`, "эрг/мин"], ["Дугуй M_з = M_б", op ? nf(op.F * GB.rd / 2, 0) : "—", "Н·м"], ["v_max / 0–100", `${nf(PF.vmax * 3.6, 0)} км/ц / ${PF.t100 ? nf(PF.t100, 1) + " с" : "—"}`],
        ["Синхронизатор t", lastSync ? nf(lastSync.t * 1000, 0) : "—", "мс"], ["Гулсалтын ажил", LR ? nf(LR.W / 1000, 1) : "—", "кДж"]];
    },
    busy: () => run || !!lp,
    snap: () => ({ seed, run, prevG, recs }),
    load(s) {
      if (!s) return; const sd = s.seed >>> 0 || seed; if (sd !== seed) { seed = sd; rn = rng(seed); }
      // prevG нь араа жагсаалтад байх ёстой («constructor» г.м. → G.i[old] undefined → NaN)
      prevG = typeof s.prevG === "string" && Object.hasOwn(FLOW, s.prevG) ? s.prevG : P.gear; recs = clamp(s.recs | 0, 0, 1e4);
      // бүтэц (шатлал, гол дамжуулга) өөрчлөгдсөн үед л араа/титмийг дахин барина (ердийн sync-д onParam аль хэдийн хийсэн)
      if (`${P.i1}|${P.i5}|${P.prog}` !== gearK) { G = gbox(); buildGears(); PF = perf(); setChart(); }
      if (+P.i0 !== ringK) { buildRing(); PF = perf(); setChart(); }
      if (run !== !!s.run) { run = !!s.run; lp = null; X.act("run", { n: run ? "Хөдөлгүүр зогсоох" : "Хөдөлгүүр асаах", on: run }); flow(); }
      screen();
    },
    dispose() { kill(gG); slvG.dispose(); matsOwn.forEach((m) => m.dispose()); },
  };
  shadow(clG); return I;
};

/* ======================= brake — Гидравлик тоормос: хүчний хуваарилалт, UN R13-H, халалт ба сулралт, булт стенд ======================= */
const BLD = { curb: { n: "Сул (жолооч 75 кг)", m: 1390, a: 1.08, h: 0.55 }, full: { n: "Бүрэн ачаатай (зөвшөөрөгдөх их масс)", m: 1830, a: 1.27, h: 0.60 } };
const BROAD = { dry: { n: "Хуурай асфальт (k = 0.9)", k: 0.9 }, wet: { n: "Нойтон асфальт (k = 0.6)", k: 0.6 }, snow: { n: "Нягт цас (k = 0.3)", k: 0.3 } };
const BFAULT = [
  { n: "Гэмтэлгүй", k: [1, 1, 1, 1], mu: [1, 1, 1, 1], ov: [0, 0, 0, 0] },
  { n: "Баруун урд суппортын поршень гацсан", k: [1, 0.55, 1, 1], mu: [1, 1, 1, 1], ov: [0, 0, 0, 0] },
  { n: "Зүүн хойд наклад тосонд бохирдсон", k: [1, 1, 1, 1], mu: [1, 1, 0.6, 1], ov: [0, 0, 0, 0] },
  { n: "Зүүн урд диск муруйсан (цохилттой)", k: [1, 1, 1, 1], mu: [1, 1, 1, 1], ov: [0.24, 0, 0, 0] },
  { n: "Хуваарилагч гацсан (хойд даралт бага)", k: [1, 1, 0.5, 0.5], mu: [1, 1, 1, 1], ov: [0, 0, 0, 0] },
];
// B — өсгөгчийн харьцаа, FAS — вакуумын (0.065 МПа, Ø230 мм) хамгийн их туслах хүч, Н; r_эф, дискний масс, гадаргуу (сургалтын утга)
const BK = { rd: 0.31, L: 2.7, B: 5.5, FAS: 2700, Fsp: 90, rf: 0.112, rr: 0.104, p0: 0.6e5, mdf: 8.0, mdr: 4.6, cFe: 460, Af: 0.20, Ar: 0.12, Tamb: 15 };
MM.brake = (X) => {
  const P = X.p, K = 2.5, ZC = 0.3, WB = BK.L, ZT = 0.78, RIDX = ["УЗ", "УБ", "ХЗ", "ХБ"];
  let seed = newSeed(), rn = rng(seed), fault = BFAULT[0], Td = [15, 15, 15, 15], fp = 0, hold = false, roll = null, rollRes = {}, rollD = [[], [], [], []], fade = null, fadeH = [], hot = null, cx = 0, cxT = 0, wAng = 0, rAng = 0, bdK = "", last = null;
  const LD = (k) => BLD[k || P.load] || BLD.curb, RK = () => (BROAD[P.road] || BROAD.dry).k, muT = (T) => clamp(1 - 0.0011 * Math.max(0, T - 300), 0.6, 1);
  // ---- гидравлик: дөрөө → өсгөгч → гол цилиндр → хуваарилагч → суппорт → дугуйн хүч ----
  // o — заавал биш гаралтын буфер (tick-д кадр бүр шинэ объект/массив үүсгэхгүй); өгөөгүй бол шинээр үүсгэнэ
  function hyd(Fp, ldk, T, nom, o) {
    const ld = LD(ldk), fl = nom ? BFAULT[0] : fault, Fin = Fp * +P.ip * 0.95, assist = P.vac ? Math.min(Fin * (BK.B - 1), BK.FAS) : 0, Amc = Math.PI / 4 * (+P.dmc / 1000) ** 2;
    const p = Math.max(0, Fin + assist - BK.Fsp) / Amc, knee = P.valve === "none" ? Infinity : P.valve === "fixed" ? 30e5 : 26e5 * (ld.m * ld.a) / (BLD.curb.m * BLD.curb.a), pr = p <= knee ? p : knee + 0.3 * (p - knee);
    const Af = Math.PI / 4 * (+P.df / 1000) ** 2, Ar = Math.PI / 4 * (+P.dr / 1000) ** 2;
    o = o || { Tq: [0, 0, 0, 0], Fw: [0, 0, 0, 0] }; const Tq = o.Tq, Fw = o.Fw;
    for (let i = 0; i < 4; i++) { const f = i < 2; Tq[i] = 2 * +P.mu * fl.mu[i] * muT(T ? T[i] : BK.Tamb) * Math.max(0, (f ? p : pr) - BK.p0) * (f ? Af : Ar) * (f ? BK.rf : BK.rr) * 0.97 * fl.k[i]; Fw[i] = Tq[i] / BK.rd; }
    o.Fin = Fin; o.assist = assist; o.sat = !!P.vac && Fin * (BK.B - 1) >= BK.FAS; o.p = p; o.pr = pr; o.knee = knee; o.Fbf = Fw[0] + Fw[1]; o.Fbr = Fw[2] + Fw[3];
    return o;
  }
  // замын удаашрал: тэнхлэг бүрийн хүч ≤ k·W_динамик, түгжигдсэн тэнхлэг 0.85·k-аар гулсана (o — заавал биш буфер)
  function road(Fbf, Fbr, ldk, k, o) {
    const ld = LD(ldk), G = ld.m * GV, b = WB - ld.a; let z = (Fbf + Fbr) / G, lf = false, lr = false;
    for (let it = 0; it < 40; it++) { const Wf = G * (b + z * ld.h) / WB, Wr = Math.max(0, G * (ld.a - z * ld.h) / WB); lf = Fbf > k * Wf; lr = Fbr > k * Wr; z = lerp(z, ((lf ? 0.85 * k * Wf : Fbf) + (lr ? 0.85 * k * Wr : Fbr)) / G, 0.5); }
    o = o || {}; o.z = z; o.lf = lf; o.lr = lr; return o;
  }
  // tick-ийн «одоогийн» төлөвийн буфер: last.h/last.r зөвхөн tick-ээр шинэчлэгдэнэ
  const HT = { Tq: [0, 0, 0, 0], Fw: [0, 0, 0, 0] }, RT = { z: 0, lf: false, lr: false }, LST = { h: HT, r: RT, fp: 0 }, CUR0 = [0, 0];
  const HR = { Tq: [0, 0, 0, 0], Fw: [0, 0, 0, 0] }, PW = [0, 0, 0, 0];   // булт стенд / халаалтын алхмын түр буфер (дуудсан даруйд уншина)
  function fpFor(z, ldk, T) { const G = LD(ldk).m * GV; let a = 0, b = 1500; const tot = (f) => { const h = hyd(f, ldk, T, true); return h.Fbf + h.Fbr; }; if (tot(b) < z * G) return null; for (let i = 0; i < 34; i++) { const m = (a + b) / 2; if (tot(m) < z * G) a = m; else b = m; } return (a + b) / 2; }
  function lockSeq(ldk, k) { for (let f = 10; f <= 1000; f += 5) { const h = hyd(f, ldk, Td), r = road(h.Fbf, h.Fbr, ldk, k); if (r.lf || r.lr) return { Fp: f, z: r.z, first: r.lf && r.lr ? "хоёр тэнхлэг зэрэг" : r.lf ? "урд тэнхлэг (тогтвортой)" : "хойд тэнхлэг (тогтворгүй — эргэлдэнэ)" }; } return null; }
  // барьцалдалтын ашиглалт f(z) ба UN R13-H Хавсралт 5-ын шалгалт (сургалтын утга)
  function util(ldk) {
    const ld = LD(ldk), G = ld.m * GV, b = WB - ld.a, out = { f: [], r: [], okOrd: true, okLim: true, zc: null, zf: null };
    for (let z = 0.05; z <= 1.0001; z += 0.025) { const Fp = fpFor(z, ldk, null); if (Fp == null) break; const h = hyd(Fp, ldk, null, true), Wf = G * (b + z * ld.h) / WB, Wr = G * (ld.a - z * ld.h) / WB, ff = h.Fbf / Wf, fr = h.Fbr / Wr;
      out.f.push([+z.toFixed(3), ff]); out.r.push([+z.toFixed(3), fr]);
      if (out.zc == null && fr >= ff && z > 0.06) out.zc = z;
      if (z >= 0.15 && z <= 0.8 && fr > ff && !(z >= 0.3 && z <= 0.45 && fr <= z + 0.05)) { out.okOrd = false; out.zf ??= z; }
      if (z >= 0.1 && z <= 0.52 && Math.max(ff, fr) > (z + 0.04) / 0.7) { out.okLim = false; out.zf ??= z; } }
    return out;
  }
  function type0(ldk) { const z0 = 6.43 / GV, Fp0 = fpFor(z0, ldk, null), h = hyd(+P.fp, ldk, Td), r = road(h.Fbf, h.Fbr, ldk, RK()), v = 100 / 3.6, a = r.z * GV, s = v * 0.25 + v * v / (2 * Math.max(a, 0.05));
    return { Fp0, z: r.z, a, s, lim: 0.1 * 100 + 0.006 * 100 * 100, lf: r.lf, lr: r.lr, ok: Fp0 != null && Fp0 <= 500 && Fp0 >= 65 }; }

  /* ---- 3D: явах анги (1:4), дөрөө–өсгөгч–гол цилиндр, II хэлхээний хоолой, суппорт + диск, булт стенд, самбар ---- */
  const chG = new T.Group(); chG.scale.setScalar(K); X.add(chG, 0, 0, ZC); const owned = [];
  const om = (c, o) => { const m = own(X, c, o); owned.push(m); return m; };
  const frM = X.mat("#334155", { m: 0.5, r: 0.5 });
  [-0.45, 0.45].forEach((z) => { const r2 = boxC(X, 4.0, 0.1, 0.08, frM); r2.position.set(-1.3, 0.42, z); chG.add(r2); });
  [0.5, -0.9, -2.0, -2.95].forEach((x) => { const c = boxC(X, 0.08, 0.08, 0.98, frM); c.position.set(x, 0.42, 0); chG.add(c); });
  const engB = X.rbox(0.55, 0.5, 0.62, 0.03, "#64748b", { m: 0.4, r: 0.5 }); engB.position.set(0.2, 0.42, 0); chG.add(engB); X.tag(engB, "Хөдөлгүүр (вакуумын эх үүсвэр — сорох коллектор)");
  const bulk = boxC(X, 0.025, 0.5, 1.3, om("#94a3b8", { op: 0.45, r: 0.5 })); bulk.position.set(-0.62, 0.72, 0); chG.add(bulk); X.tag(bulk, "Моторын тасалгааны хана");
  const seat = X.rbox(0.48, 0.1, 0.46, 0.03, "#1f2937"); seat.position.set(-1.45, 0.46, -0.37); chG.add(seat); const sbk = X.rbox(0.1, 0.6, 0.46, 0.03, "#1f2937"); sbk.position.set(-1.7, 0.5, -0.37); sbk.rotation.z = 0.2; chG.add(sbk);
  const col = cylA(X, 0.018, 0.55, X.mat("#1f2937"), "x", 10); col.position.set(-0.86, 0.9, -0.37); col.rotation.z = -0.45; chG.add(col);
  const swh = new T.Mesh(new T.TorusGeometry(0.18, 0.018, 8, 28), X.mat("#111827", { r: 0.6 })); swh.position.set(-1.1, 1.02, -0.37); swh.rotation.y = Math.PI / 2; swh.rotation.x = 0.45; chG.add(swh);
  const pedG = new T.Group(); pedG.position.set(-0.74, 0.86, -0.30); chG.add(pedG);
  const lev = boxC(X, 0.025, 0.36, 0.025, X.mat("#9ca3af", { m: 0.8 })); lev.position.y = -0.18; pedG.add(lev); const pad = boxC(X, 0.03, 0.09, 0.08, X.mat("#111827")); pad.position.set(-0.02, -0.36, 0); pedG.add(pad);
  X.tag(pad, "Тоормосны дөрөө: харьцаа i_д = l₁/l₂, хүчний мэдрэгчтэй (Н) — дарж / суллах", () => I.onAction("brake", !hold));
  const boost = cylA(X, 0.115, 0.16, X.mat("#1f2937", { m: 0.5, r: 0.35 }), "x", 32); boost.position.set(-0.53, 0.72, -0.30); chG.add(boost); X.tag(boost, "Вакуум өсгөгч Ø230 мм: туслах хүч = Δp·A (ханалт — «knee point»)");
  const mcyl = cylA(X, 0.03, 0.22, X.mat("#cbd5e1", { m: 0.85, r: 0.25 }), "x", 18); mcyl.position.set(-0.34, 0.72, -0.30); chG.add(mcyl); X.tag(mcyl, "Тандем гол цилиндр (II хэлхээ: урд / хойд)");
  const res = boxC(X, 0.12, 0.07, 0.08, om("#f8fafc", { op: 0.55, r: 0.2 })); res.position.set(-0.34, 0.81, -0.30); chG.add(res); const flu = boxC(X, 0.11, 0.045, 0.07, om("#d97706", { op: 0.8 })); flu.position.set(-0.34, 0.797, -0.30); chG.add(flu); X.tag(res, "Шингэний сав: DOT 4 (буцлах цэг ≥ 230 °C, чийгтэй ≥ 155 °C)");
  const rodP = cylA(X, 0.008, 0.2, X.mat("#9ca3af", { m: 0.8 }), "x", 8); rodP.position.set(-0.68, 0.74, -0.30); chG.add(rodP);
  const valve = boxC(X, 0.09, 0.06, 0.07, X.mat("#a16207", { m: 0.5 })); valve.position.set(-1.6, 0.38, 0.1); chG.add(valve); X.tag(valve, "Тоормосны хүчний хуваарилагч (хойд хэлхээ): тогтмол «knee» эсвэл ачааллын мэдрэгчтэй");
  const lineF = om("#64748b", { m: 0.6, r: 0.35 }), lineR = om("#64748b", { m: 0.6, r: 0.35 }), cF = X.col("#64748b"), cH = X.col("#ef4444");
  const tub = (pts, m) => { const t = X.tube(pts, 0.009, m, { seg: 40 }); chG.add(t); return t; };
  const sx = -0.06, sy = CAR.rw + 0.1;
  X.tag(tub([[-0.24, 0.71, -0.30], [-0.18, 0.55, -0.45], [-0.06, 0.45, -0.6], [sx, sy, -ZT + 0.12]], lineF), "Урд хэлхээний хоолой (зүүн)");
  X.tag(tub([[-0.24, 0.70, -0.28], [-0.2, 0.6, 0.0], [-0.08, 0.47, 0.5], [sx, sy, ZT - 0.12]], lineF), "Урд хэлхээний хоолой (баруун)");
  X.tag(tub([[-0.26, 0.69, -0.32], [-0.6, 0.45, -0.1], [-1.2, 0.38, 0.05], [-1.55, 0.38, 0.1]], lineR), "Хойд хэлхээ → хуваарилагч");
  tub([[-1.65, 0.38, 0.1], [-2.3, 0.36, 0.05], [-2.62, 0.38, 0], [-WB + sx, sy, -ZT + 0.12]], lineR); tub([[-2.62, 0.38, 0], [-2.7, 0.4, 0.3], [-WB + sx, sy, ZT - 0.12]], lineR);
  // булан бүр: дугуй, диск (agaar сэлгэлттэй урд / цул хойд), хөвөгч суппорт + наклад
  const GW = wheelGeo(), tm = X.mat("#151a21", { r: 0.92 }), rmM = X.mat("#c7ccd4", { m: 0.85, r: 0.28 }), bmM = om("#4b5563", { m: 0.7, r: 0.4, side: 1 });
  const corners = [[0, -1], [0, 1], [-WB, -1], [-WB, 1]].map(([x, s], i) => {
    const g = new T.Group(); g.position.set(x, CAR.rw, s * ZT); chG.add(g); const f = new T.Group(); if (s < 0) f.rotation.y = Math.PI; g.add(f);
    const spin = new T.Group(); f.add(spin); spin.add(new T.Mesh(GW.tire, tm), new T.Mesh(GW.rim, rmM), new T.Mesh(GW.barrel, bmM));
    const front = i < 2, dm = om("#9ca3af", { m: 0.75, r: 0.35, e: "#ff3b0f", ei: 0 }), disc = cylA(X, front ? 0.14 : 0.131, front ? 0.028 : 0.012, dm, "z", 36); disc.position.z = -0.03; spin.add(disc);
    const hat = cylA(X, 0.07, 0.05, X.mat("#6b7280", { m: 0.7 }), "z", 20); hat.position.z = 0.0; spin.add(hat);
    const cal = boxC(X, 0.09, 0.07, 0.075, X.mat(front ? "#dc2626" : "#475569", { m: 0.4, r: 0.4 })); cal.position.set(-0.09, 0.1, -0.03); f.add(cal);
    const pd = [-1, 1].map((d) => { const p2 = boxC(X, 0.06, 0.05, 0.008, X.mat("#3f3f46")); p2.position.set(-0.085, 0.095, -0.03 + d * 0.026); f.add(p2); return p2; });
    X.tag(disc, `${front ? "Урд агаар сэлгэлттэй диск Ø280 мм, r_эф 112 мм" : "Хойд цул диск Ø262 мм, r_эф 104 мм"} — ${RIDX[i]}`); X.tag(cal, `${RIDX[i]}: хөвөгч суппорт, 1 поршень (${front ? "d_у" : "d_х"})`);
    return { g, spin, disc, dm, pd, front, s };
  });
  shadow(chG);
  // булт стенд (тэнхлэгийн тоормосны стенд): 2×2 булт, хүрээ, консол + 2 заагч
  const rollG = new T.Group(); X.g.add(rollG); const rM = X.mat("#9ca3af", { m: 0.7, r: 0.4 }), rollers = [];
  const pit = X.box(2.2, 0.01, 2 * ZT * K + 1.6, "#111827", { r: 0.9 }); rollG.add(pit); pit.position.set(0, 0.005, ZC); X.tag(pit, "Өнхрүүрэгт тоормосны стенд (UNECE R13-H / үндэсний техникийн үзлэгийн журмын зарчмаар, сургалтын): мотор 2 × 4 кВт, 5 км/ц, хүчний мэдрэгч дугуй бүрт");
  [-1, 1].forEach((s) => [-0.45, 0.45].forEach((dx) => { const r2 = cylA(X, 0.25, 1.3, rM, "z", 24); r2.position.set(dx, -0.146, ZC + s * ZT * K); rollG.add(r2); rollers.push(r2); }));
  const cons = X.device({ w: 2.4, h: 2.6, d: 0.6, color: "#e5e7eb", screen: { w: 2.0, h: 0.55, y: 2.15, bg: "#0b1a12", px: 380 }, label: "БУЛТ СТЕНД", labelY: 0.25 }); X.add(cons.g, 2.6, 0, 3.0, -0.25);
  const gL = gauge(X, { r: 0.45, max: 6, step: 1, unit: "кН", red: 5 }), gR = gauge(X, { r: 0.45, max: 6, step: 1, unit: "кН", red: 5 }); gL.g.position.set(-0.55, 1.3, 0.31); gR.g.position.set(0.55, 1.3, 0.31); cons.g.add(gL.g, gR.g);
  X.tag(cons.g, "Стендийн консол: зүүн / баруун дугуйн тоормосны хүч, кН");
  const bd = board(X, 6.4, 2.6, { y: 2.3, px: 1024 }); X.add(bd.g, -1.2, 0, -3.15); X.tag(bd.scr.mesh, "Самбар: идеал хуваарилалтын парабол, даралт, хүч, дискний температур");
  const lblP = X.label("", [-1.9, 2.6, ZC + 1.4], { cls: "big" });

  function fadeStep(h) {
    const ld = BLD.full, v1 = 120 / 3.6, v2 = 60 / 3.6, tb = (v1 - v2) / 3, Pw = PW; let v; Pw[0] = Pw[1] = Pw[2] = Pw[3] = 0;
    if (fade.t < tb) { v = v1 - 3 * fade.t; const hh = hyd(400, "full", Td, true, HR), Fw = hh.Fw, s = (Fw[0] + Fw[1] + Fw[2] + Fw[3]) || 1, Fb = ld.m * 3; for (let i = 0; i < 4; i++) Pw[i] = Fb * v * Fw[i] / s; fade.br = true; }
    else { v = lerp(v2, v1, (fade.t - tb) / (45 - tb)); fade.br = false; }
    for (let i = 0; i < 4; i++) { const f = i < 2, A = f ? BK.Af : BK.Ar, hc = f ? 10 + 3.2 * v : 8 + 2.5 * v, T = Td[i] + 273, q = 0.9 * Pw[i] - hc * A * (Td[i] - BK.Tamb) - 0.55 * 5.67e-8 * A * (T ** 4 - 288 ** 4);
      Td[i] = fin(Td[i] + q / ((f ? BK.mdf : BK.mdr) * BK.cFe) * h, BK.Tamb); }
    fade.v = v; fade.t += h;
    if (fade.t >= 45) { fade.t = 0; fade.cyc++; fadeH.push([fade.cyc, Td[0], Td[2]]); if (P.cv === "fade") { X.plotSet(0, fadeH.map((p) => [p[0], p[1]])); X.plotSet(1, fadeH.map((p) => [p[0], p[2]])); }
      if (fade.cyc >= 15) { const z0 = 6.43 / GV, Fp0 = fpFor(z0, "full", null), hh = hyd(Fp0 ?? 500, "full", Td, true), zh = (hh.Fbf + hh.Fbr) / (ld.m * GV);
        hot = { Fp0, zh, a: zh * GV, ok75: zh * GV >= 0.75 * 6.43, ok60: zh >= 0.6 * z0, Tf: Td[0], Tr: Td[2], mu: muT(Td[0]) * +P.mu };
        X.row(["Type-I (халуун)", Math.round(Fp0 ?? 500), `${nf(hh.p / 1e5, 0)} / ${nf(hh.pr / 1e5, 0)}`, +(hh.Fbf / 1000).toFixed(2), +(hh.Fbr / 1000).toFixed(2), +zh.toFixed(3), `${nf(hot.a, 2)} м/с² ${hot.ok75 && hot.ok60 ? "✓" : "✗"} (≥ 4.82)`]);
        fade = null; X.act("fade", { n: "Type-I халаалт (15 мөчлөг)", on: false }); X.step(4); X.note(`Халуун сорил: ${nf(hot.a, 2)} м/с², диск ${nf(Td[0], 0)} °C, μ = ${nf(hot.mu, 2)}`, !(hot.ok75 && hot.ok60)); } }
  }
  function rollStep(st) {
    if (roll.ph === "move") { if (Math.abs(cx - cxT) < 0.01) { roll.ph = "spin"; roll.t = 0; } return; }
    roll.t += st; if (roll.ph === "spin") { if (roll.t > 0.8) { roll.ph = "ramp"; roll.Fp = 0; } return; }
    const ld = LD(), G = ld.m * GV, Wi = roll.ax === "f" ? G * (WB - ld.a) / WB / 2 : G * ld.a / WB / 2, j = roll.ax === "f" ? 0 : 2;
    roll.Fp = Math.min(600, roll.Fp + 160 * st); const h = hyd(roll.Fp, P.load, Td, false, HR);
    const Fm = roll.cur;   // roll-ийн массивуудыг байранд нь шинэчилнэ (кадр бүр шинэ массив үүсгэхгүй)
    for (let k = 0; k < 2; k++) { const ov = fault.ov[j + k] * Math.sin(rAng * 3 + k), Fb = h.Fw[j + k] * (1 + ov); Fm[k] = Math.min(Fb, 0.7 * Wi); roll.peak[k] = Math.max(roll.peak[k], Fm[k]); roll.ov[k] = Math.max(roll.ov[k], Math.abs(fault.ov[j + k])); }
    if (roll.t - (roll.ts || 0) > 0.1) { roll.ts = roll.t; rollD[j].push([+roll.Fp.toFixed(0), Fm[0] / 1000]); rollD[j + 1].push([+roll.Fp.toFixed(0), Fm[1] / 1000]); if (P.cv === "roll") { X.plotSet(j, rollD[j]); X.plotSet(j + 1, rollD[j + 1]); } }
    const locked = Fm[0] >= 0.7 * Wi - 1 && Fm[1] >= 0.7 * Wi - 1;
    if (locked || roll.Fp >= 600) {
      const [L0, R0] = roll.peak, imb = Math.abs(L0 - R0) / Math.max(L0, R0, 1) * 100, at = roll.Fp; rollRes[roll.ax] = { L: L0, R: R0, imb, Fp: at, ov: roll.ov, Wi };
      X.row([`Булт: ${roll.ax === "f" ? "урд" : "хойд"} тэнхлэг`, Math.round(at), `${nf(h.p / 1e5, 0)} / ${nf(h.pr / 1e5, 0)}`, roll.ax === "f" ? +((L0 + R0) / 1000).toFixed(2) : "—", roll.ax === "r" ? +((L0 + R0) / 1000).toFixed(2) : "—", `${nf(imb, 0)} %`, `З ${nf(L0 / 1000, 2)} / Б ${nf(R0 / 1000, 2)} кН ${imb <= 30 ? "✓" : "✗ > 30 %"}`]);
      if (roll.ax === "f") { roll = { ax: "r", ph: "move", t: 0, Fp: 0, peak: [0, 0], ov: [0, 0], cur: [0, 0] }; cxT = WB * K; }
      else { roll = null; cxT = 0; X.act("roll", { on: false }); X.step(3); const f = rollRes.f, r = rollRes.r; if (f && r) { const eff = (f.L + f.R + r.L + r.R) / G * 100; X.note(`Үр ашиг ${nf(eff, 0)} % (≥ 50 %), ялгаа: урд ${nf(f.imb, 0)} %, хойд ${nf(r.imb, 0)} %`, eff < 50 || f.imb > 30 || r.imb > 30); } }
    }
  }
  function setChart() {
    X.plotClear(); const cv = P.cv || "dist";
    if (cv === "dist") {
      X.chartCfg({ x: "F_урд / G", y: "F_хойд / G", type: "line", fit: false, series: [{ n: "Идеал (сул)", c: "#2563eb" }, { n: "Идеал (ачаатай)", c: "#7c3aed" }, { n: "Суурилуулсан (сул)", c: "#dc2626" }, { n: "Суурилуулсан (ачаатай)", c: "#f59e0b" }, { n: "z = const", c: "#cbd5e1" }, { n: "Ажлын цэг", c: "#0f172a" }], xr: [0, 0.9], yr: [0, 0.5], lines: [] });
      ["curb", "full"].forEach((lk, j) => { const ld = LD(lk), b = WB - ld.a, id = [], ins = [], G = ld.m * GV; for (let z = 0; z <= 1.0001; z += 0.05) id.push([z * (b + z * ld.h) / WB, z * (ld.a - z * ld.h) / WB]);
        for (let f = 0; f <= 900; f += 25) { const h = hyd(f, lk, null, true); ins.push([h.Fbf / G, h.Fbr / G]); if (h.Fbf / G > 0.9) break; } X.plotSet(j, id); X.plotSet(2 + j, ins); });
      X.plotSet(4, [[0, 0.3], [0.3, 0], [0.6, 0], [0, 0.6], [0, 0.9], [0.9, 0]]);
      const h = hyd(fp || +P.fp, P.load, Td), G = LD().m * GV; X.plotSet(5, [[h.Fbf / G, h.Fbr / G]]);
    } else if (cv === "util") {
      X.chartCfg({ x: "z (тоормослолтын коэффициент)", y: "f (барьцалдалтын ашиглалт)", type: "line", fit: false, series: [{ n: "f_урд сул", c: "#2563eb" }, { n: "f_хойд сул", c: "#dc2626" }, { n: "f_урд ачаатай", c: "#7c3aed" }, { n: "f_хойд ачаатай", c: "#f59e0b" }, { n: "R13-H: k ≤ (z+0.04)/0.7", c: "#0f172a" }, { n: "k = z", c: "#94a3b8" }], xr: [0, 1], yr: [0, 1.2], lines: [{ x: 0.15, n: "0.15", c: "#64748b" }, { x: 0.8, n: "0.8", c: "#64748b" }] });
      const u0 = util("curb"), u1 = util("full"); X.plotSet(0, u0.f); X.plotSet(1, u0.r); X.plotSet(2, u1.f); X.plotSet(3, u1.r); X.plotSet(4, [[0.1, 0.2], [0.52, 0.8]]); X.plotSet(5, [[0, 0], [1, 1]]);
    } else if (cv === "fade") { X.chartCfg({ x: "Мөчлөг (Type-I)", y: "Дискний T, °C", type: "both", fit: false, series: [{ n: "Урд диск", c: "#dc2626" }, { n: "Хойд диск", c: "#2563eb" }], xr: [0, 15], yr: [0, 700], lines: [{ y: 300, n: "μ сулрах эхлэл", c: "#f59e0b" }] });
      X.plotSet(0, fadeH.map((p) => [p[0], p[1]])); X.plotSet(1, fadeH.map((p) => [p[0], p[2]])); }
    else { X.chartCfg({ x: "Дөрөөний хүч F_д, Н", y: "Булт дээрх хүч, кН", type: "line", fit: false, series: [{ n: "Урд З", c: "#2563eb" }, { n: "Урд Б", c: "#60a5fa" }, { n: "Хойд З", c: "#dc2626" }, { n: "Хойд Б", c: "#f87171" }], xr: [0, 600], yr: [0, null], lines: [] }); rollD.forEach((d, i) => X.plotSet(i, d)); }
  }
  function drawBoard(h, r) {
    const key = [nf(h.p / 1e5, 0), nf(h.pr / 1e5, 0), Td.map((t) => nf(t, 0)).join(), P.load, P.valve, roll ? roll.ax + nf(roll.Fp, 0) : "", fade ? fade.cyc : "", P.df, P.dr, P.dmc, P.mu, P.vac, P.ip].join("|"); if (key === bdK) return; bdK = key;
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, 56); txt(c, "Хүчний хуваарилалт: идеал парабол ба суурилуулсан шугам", 20, 29, { f: F(26, 800), c: "#f8fafc" });
      const ld = LD(), G = ld.m * GV, b = WB - ld.a, id = [], ins = []; for (let z = 0; z <= 1.0001; z += 0.05) id.push([z * (b + z * ld.h) / WB, z * (ld.a - z * ld.h) / WB]);
      for (let f = 0; f <= 900; f += 25) { const q = hyd(f, P.load, null, true); ins.push([q.Fbf / G, q.Fbr / G]); if (q.Fbf / G > 0.9) break; }
      gplot(c, 10, 64, 520, 340, [{ pts: [[0.3, 0], [0, 0.3]], c: "#cbd5e1", w: 2 }, { pts: [[0.6, 0], [0, 0.6]], c: "#cbd5e1", w: 2 }, { pts: [[0.9, 0], [0, 0.9]], c: "#cbd5e1", w: 2 }, { pts: id, c: "#2563eb", w: 4 }, { pts: ins, c: "#dc2626", w: 4 }, { pts: [[h.Fbf / G, h.Fbr / G]], c: "#0f172a", dots: 9, line: false }], { fs: 18, xr: [0, 0.9], yr: [0, 0.5], xl: "F_урд / G", yl: "F_хойд / G", b: 48 });
      txt(c, `идеал (${P.load === "full" ? "ачаатай" : "сул"})`, 300, 110, { f: F(20, 700), c: "#2563eb" }); txt(c, "суурилуулсан", 300, 136, { f: F(20, 700), c: "#dc2626" });
      const x0 = 560; txt(c, `F_д = ${nf(fp, 0)} Н → p = ${nf(h.p / 1e5, 1)} бар`, x0, 96, { f: F(28, 800) });
      txt(c, `Өсгөгч: ${P.vac ? `+${nf(h.assist, 0)} Н${h.sat ? " (ханасан)" : ""}` : "вакуумгүй"}`, x0, 140, { f: F(24, 700), c: h.sat || !P.vac ? "#b91c1c" : "#334155" });
      txt(c, `p_хойд = ${nf(h.pr / 1e5, 1)} бар (${P.valve === "none" ? "хуваарилагчгүй" : "knee " + nf(h.knee / 1e5, 0) + " бар"})`, x0, 182, { f: F(24, 700), c: "#334155" });
      txt(c, `F_урд ${nf(h.Fbf / 1000, 2)} кН · F_хойд ${nf(h.Fbr / 1000, 2)} кН`, x0, 226, { f: F(26, 800), c: "#1e3a8a" });
      txt(c, `z = ${nf(r.z, 3)} (k ${RK()})  ${r.lf && r.lr ? "хоёр тэнхлэг түгжигдэв" : r.lf ? "урд түгжигдэв" : r.lr ? "ХОЙД түгжигдэв ⚠" : "түгжигдээгүй"}`, x0, 270, { f: F(24, 800), c: r.lr ? "#b91c1c" : "#0f766e" });
      txt(c, `Диск, °C: ${Td.map((t, i) => RIDX[i] + " " + nf(t, 0)).join("  ")}`, x0, 314, { f: F(22, 700), c: Math.max(...Td) > 300 ? "#b91c1c" : "#334155" });
      txt(c, roll ? `Булт стенд: ${roll.ax === "f" ? "урд" : "хойд"} тэнхлэг, F_д ${nf(roll.Fp || 0, 0)} Н` : fade ? `Type-I: мөчлөг ${fade.cyc + 1}/15, v ${nf(fade.v * 3.6, 0)} км/ц` : `Наклад μ = ${nf(+P.mu, 2)} × ${nf(muT(Td[0]), 2)} (T)`, x0, 358, { f: F(22, 700), c: "#475569" });
    });
  }

  const I = {
    title: "Гидравлик тоормос: дөрөө, вакуум өсгөгч, гол цилиндр, хүчний хуваарилалт, идеал парабол, R13-H, халалт, булт стенд",
    goal: "Дөрөөний хүчнээс <b>гол цилиндрийн даралт</b>, суппортын шахах хүч, тоормосны момент, дугуйн тоормосны хүчийг тооцож хэмжих; урд, хойд тэнхлэгийн хүчний <b>суурилуулсан хуваарилалтыг идеал парабол</b>-той тулгаж, түгжигдэх дараалал, критик удаашрал, барьцалдалтын ашиглалтыг <b>UN R13-H</b>-ийн шаардлагаар шалгах; Type-0 зогсох зам, Type-I давтан тоормослолтын <b>халалт ба μ(T) сулралт</b>-ыг үнэлэх; булт стенд дээр зүүн/баруун хүчний ялгаагаар нуугдмал гэмтлийг оношлох.",
    kit: ["Явах анги 1:4: дөрөө (хүчний мэдрэгчтэй), вакуум өсгөгч Ø230 мм, тандем гол цилиндр, хуваарилагч", "Урд агаар сэлгэлттэй диск Ø280 мм + хөвөгч суппорт, хойд диск Ø262 мм", "II (урд/хойд) хэлхээний хоолой, даралт мэдрэгч 2 ш (0–160 бар)", "Тэнхлэгийн өнхрүүрэгт тоормосны стенд (UNECE R13-H / үндэсний техникийн үзлэгийн журмын зарчмаар, сургалтын), хүчний мэдрэгч дугуй бүрт", "Дискний халуун мэдрэгч (термопар), халалтын сорилын программ", "DOT 4 шингэн, агаар гаргах багаж"],
    theory: "<p><b>Гидравлик хэлхээ:</b> F<sub>о</sub> = F<sub>д</sub>·i<sub>д</sub>·η; өсгөгч F<sub>гар</sub> = F<sub>о</sub>·B, туслах хүч Δp·A<sub>д</sub>-ээр хязгаарлагдана (ханалт); <b>p = (F<sub>гар</sub> − F<sub>пүрш</sub>)/A<sub>гц</sub></b>. Тоормосны момент (диск, 2 гадаргуу): <b>M = 2·μ·(p − p<sub>0</sub>)·A<sub>п</sub>·r<sub>эф</sub>·η</b>; дугуйн хүч F = M/r<sub>д</sub>. Хуваарилагч «knee» даралтаас дээш хойд даралтын өсөлтийг (налуу 0.3) бууруулна; ачааллын мэдрэгчтэй нь knee-г хойд тэнхлэгийн ачааллаар өөрчилнө.</p>" +
      "<p><b>Идеал хуваарилалт</b> (хоёр тэнхлэг зэрэг түгжигдэх): F<sub>у</sub>/G = z·(b + z·h)/L, F<sub>х</sub>/G = z·(a − z·h)/L — тоормослоход жин урагш шилжинэ. Суурилуулсан шугам параболоос доор бол урд нь түрүүлж түгжигдэнэ (жолоодлого алдагдана, гэхдээ тогтвортой), дээр бол хойд нь (машин эргэлдэнэ — аюултай). Огтлолцох цэг — критик удаашрал z<sub>кр</sub>.</p>" +
      "<p><b>UN R13-H, Хавсралт 5</b> (M1 ангилал, сургалтын утга — эх хувиас шалга): 0.15 ≤ z ≤ 0.8 мужид хойд тэнхлэгийн ашиглалтын муруй урдахаас дээгүүр байх ёсгүй; k = 0.2…0.8 үед z ≥ 0.1 + 0.7·(k − 0.2). <b>Type-0</b> (100 км/ц, дөрөө 65–500 Н): s ≤ 0.1·v + 0.0060·v², MFDD ≥ 6.43 м/с². <b>Type-I</b>: 15 мөчлөг, 120 → 60 км/ц, 3 м/с², мөчлөг 45 с; халуун үр дүн ≥ 75 % (≥ 4.82 м/с²) ба Type-0-ийн ≥ 60 %.</p>" +
      "<p><b>Дискний дулаан:</b> m·c·dT/dt = γ·P<sub>тоорм</sub> − h(v)·A·(T − T<sub>0</sub>) − ε·σ·A·(T⁴ − T<sub>0</sub>⁴); 300 °C-аас дээш наклад μ буурна (fade), шингэн буцлах эрсдэл. <b>Булт стенд:</b> дугуй бүрийн хүч, тэнхлэг дээрх зүүн/баруун ялгаа ≤ 30 %, нийт үр ашиг ΣF/G ≥ 50 % (техникийн үзлэгийн сургалтын утга), дискний цохилт → хүчний хэлбэлзэл.</p>",
    safety: "Тоормосны шингэн будаг, арьсыг гэмтээнэ, чийг шингээнэ — битүү саванд хадгалж, нүдний шил, бээлий хэрэглэнэ. Агаар гаргахдаа хоолойг саванд дүрж, шингэнийг дахин бүү ашигла. Халуун диск (300 °C+) — түлэгдэх аюул. Булт стендэд машиныг шулуун оруулж, хүн булт, машины урд бүү зогс; стенд ажиллаж байхад машинаас бүү буу.",
    steps: ["Дөрөөний хүчийг өгч гол цилиндрийн даралт, урд/хойд тэнхлэгийн хүчийг хэмжинэ (вакуумтай ба вакуумгүй)", "Поршений диаметр, хуваарилагчийг сонгож суурилуулсан шугамыг идеал параболтой тулгана", "Барьцалдалтын ашиглалтыг R13-H-ийн шаардлагаар сул ба ачаатай төлөвт шалгана", "Булт стенд дээр урд, хойд тэнхлэгийг хэмжиж зүүн/баруун ялгааг оношилно", "Type-0 ба Type-I (халаалт) сорил хийнэ", "Дүгнэлт: тохирол, гэмтэл, зөвлөмж"],
    params: [
      { k: "fp", n: "Дөрөөний хүч F_д", u: "Н", min: 50, max: 600, step: 10, v: 250 },
      { k: "ip", n: "Дөрөөний харьцаа i_д", min: 2.8, max: 4.6, step: 0.1, v: 3.8 },
      { k: "vac", n: "Вакуум өсгөгч ажиллаж байна", bool: true, v: true },
      { k: "dmc", n: "Гол цилиндрийн диаметр", opts: [["19.05", "19.05 мм (3/4″)"], ["20.64", "20.64 мм (13/16″)"], ["22.22", "22.22 мм (7/8″)"], ["23.81", "23.81 мм (15/16″)"], ["25.4", "25.40 мм (1″)"]], v: "22.22" },
      { k: "df", n: "Урд суппортын поршень d_у", u: "мм", min: 40, max: 60, step: 1, v: 54 },
      { k: "dr", n: "Хойд суппортын поршень d_х", u: "мм", min: 28, max: 44, step: 1, v: 34 },
      { k: "valve", n: "Хуваарилагч (хойд хэлхээ)", opts: [["none", "Байхгүй"], ["fixed", "Тогтмол knee 30 бар"], ["lsv", "Ачааллын мэдрэгчтэй (LSV)"]], v: "lsv" },
      { k: "load", n: "Ачааллын төлөв", opts: Object.entries(BLD).map(([k, o]) => [k, `${o.n}, ${o.m} кг`]), v: "curb" },
      { k: "mu", n: "Накладын үрэлт μ (хүйтэн)", min: 0.3, max: 0.5, step: 0.01, v: 0.4 },
      { k: "road", n: "Замын барьцалдалт", opts: Object.entries(BROAD).map(([k, o]) => [k, o.n]), v: "dry" },
      { k: "cv", n: "График", opts: [["dist", "Хүчний хуваарилалт (идеал парабол)"], ["util", "Барьцалдалтын ашиглалт f(z), R13-H"], ["fade", "Type-I: дискний температур"], ["roll", "Булт стенд: F(F_д)"]], v: "dist" },
    ],
    actions: [{ k: "brake", n: "Дөрөө дарах (барих)", pri: true, hold: true, icon: "hand" }, { k: "t0", n: "Type-0 сорил (100 км/ц)", icon: "flag" }, { k: "roll", n: "Булт стендээр хэмжих", icon: "play" }, { k: "fade", n: "Type-I халаалт (15 мөчлөг)", icon: "flame" }, { k: "chk", n: "R13-H шалгах, дүгнэх", icon: "check" }],
    chart: { x: "F_урд / G", y: "F_хойд / G", type: "line", series: [{ n: "Идеал" }] },
    cols: ["Сорил", "F_д, Н", "p_у / p_х, бар", "F_урд, кН", "F_хойд, кН", "z / ялгаа", "Тэмдэглэл"],
    view: { pos: [-1.0, 8.4, 17.0], target: [-2.4, 1.5, 0.3] },
    reset() {
      seed = newSeed(); rn = rng(seed); fault = rn() < 0.35 ? BFAULT[0] : BFAULT[1 + Math.floor(rn() * 4)]; Td = [15, 15, 15, 15]; fp = 0; hold = false; roll = null; rollRes = {}; rollD = [[], [], [], []]; fade = null; fadeH = []; hot = null; cx = cxT = 0; last = null; bdK = "";
      X.act("fade", { n: "Type-I халаалт (15 мөчлөг)", on: false }); X.act("roll", { on: false }); setChart(); X.result(null);
    },
    onParam(k) { bdK = ""; if (k === "cv" || ["df", "dr", "dmc", "valve", "load", "ip", "vac", "mu"].includes(k)) setChart(); if (["df", "dr", "valve"].includes(k)) X.step(1); },
    onAction(k, down) {
      if (k === "brake") { if (roll) return; hold = down !== false; if (hold) X.step(0); else if (last) { const h = last.h, r = last.r; X.row(["Дөрөө", Math.round(last.fp), `${nf(h.p / 1e5, 1)} / ${nf(h.pr / 1e5, 1)}`, +(h.Fbf / 1000).toFixed(2), +(h.Fbr / 1000).toFixed(2), +r.z.toFixed(3), `${P.vac ? "вакуумтай" : "вакуумгүй"}${r.lr ? ", хойд түгжигдэв ⚠" : r.lf ? ", урд түгжигдэв" : ""}`]); } return; }
      if (k === "t0") { const ls = ["curb", "full"].map((lk) => [lk, type0(lk)]);
        for (const [lk, t] of ls) { const sq = lockSeq(lk, RK()); X.row([`Type-0 ${lk === "full" ? "ачаатай" : "сул"}`, t.Fp0 ? Math.round(t.Fp0) : "> 1500", "—", "—", "—", +t.z.toFixed(3), `s = ${nf(t.s, 1)} м (≤ ${nf(t.lim, 0)}) ${t.s <= t.lim ? "✓" : "✗"}; ${sq ? "эхэлж " + sq.first + " @ " + sq.Fp + " Н" : "түгжигдэхгүй"}`]); }
        X.step(4); X.note(`Type-0: 6.43 м/с²-д шаардлагатай дөрөөний хүч — сул ${nf(ls[0][1].Fp0, 0)} Н, ачаатай ${nf(ls[1][1].Fp0, 0)} Н (65–500 Н)`); }
      else if (k === "roll") { if (fade) { X.note("Халаалтын сорил явж байна", true); return; } if (roll) return; rollD = [[], [], [], []]; rollRes = {}; roll = { ax: "f", ph: "move", t: 0, Fp: 0, peak: [0, 0], ov: [0, 0], cur: [0, 0] }; cxT = 0; X.act("roll", { on: true }); X.setParam("cv", "roll"); setChart(); }
      else if (k === "fade") { if (roll) { X.note("Булт стендийн хэмжилт явж байна", true); return; } if (fade) { fade = null; X.act("fade", { n: "Type-I халаалт (15 мөчлөг)", on: false }); return; } fade = { cyc: 0, t: 0, v: 120 / 3.6, br: false }; fadeH = [[0, Td[0], Td[2]]]; hot = null; X.act("fade", { n: "Халаалтыг зогсоох", on: true }); X.setParam("cv", "fade"); setChart(); }
      else if (k === "chk") {
        const u0 = util("curb"), u1 = util("full"), t0 = type0("curb"), t1 = type0("full"), f = rollRes.f, r = rollRes.r, ok = (b) => (b ? "✓" : "✗"), G = LD().m * GV;
        X.result(`<b>Хуваарилалт (R13-H Хавсралт 5):</b> сул — дараалал ${ok(u0.okOrd)}, хязгаар ${ok(u0.okLim)}, z<sub>кр</sub> ≈ ${u0.zc ? nf(u0.zc, 2) : "> 1"}; ачаатай — дараалал ${ok(u1.okOrd)}, хязгаар ${ok(u1.okLim)}, z<sub>кр</sub> ≈ ${u1.zc ? nf(u1.zc, 2) : "> 1"}${u0.zf || u1.zf ? ` (зөрчил z ≈ ${nf(u0.zf ?? u1.zf, 2)})` : ""}.<br>` +
          `<b>Type-0:</b> 6.43 м/с²-д F<sub>д</sub> = ${nf(t0.Fp0, 0)} Н (сул) / ${nf(t1.Fp0, 0)} Н (ачаатай) ${ok(t0.ok && t1.ok)}; одоогийн F<sub>д</sub> = ${+P.fp} Н-д s = ${nf(t0.s, 1)} / ${nf(t1.s, 1)} м (≤ ${nf(t0.lim, 0)} м).<br>` +
          (hot ? `<b>Type-I:</b> диск ${nf(hot.Tf, 0)} °C, μ = ${nf(hot.mu, 2)}, халуун удаашрал ${nf(hot.a, 2)} м/с² ${ok(hot.ok75 && hot.ok60)}.<br>` : "<b>Type-I:</b> хийгээгүй.<br>") +
          (f && r ? `<b>Булт стенд:</b> урд З/Б ${nf(f.L / 1000, 2)}/${nf(f.R / 1000, 2)} кН (ялгаа ${nf(f.imb, 0)} %), хойд ${nf(r.L / 1000, 2)}/${nf(r.R / 1000, 2)} кН (${nf(r.imb, 0)} %), үр ашиг ${nf((f.L + f.R + r.L + r.R) / G * 100, 0)} %. Онош: <b>${fault.n}</b>${f.ov.some((v) => v > 0.1) ? " (урд хүчний хэлбэлзэл илэрсэн)" : ""}.` : "<b>Булт стенд:</b> хэмжээгүй — нуугдмал гэмтлийг оношлохын тулд хэмжинэ үү."));
        X.step(2); X.step(5);
      }
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05);
      if (fade) { const n = Math.max(1, Math.ceil(st * 60 / 0.25)); for (let i = 0; i < n && fade; i++) fadeStep(st * 60 / n); }
      else for (let i = 0; i < 4; i++) { const A = i < 2 ? BK.Af : BK.Ar, m = i < 2 ? BK.mdf : BK.mdr; Td[i] += (-10 * A * (Td[i] - BK.Tamb) - 0.55 * 5.67e-8 * A * ((Td[i] + 273) ** 4 - 288 ** 4)) / (m * BK.cFe) * st; }
      if (roll) rollStep(st);
      const tgt = roll?.ph === "ramp" ? roll.Fp : fade?.br ? 180 : hold ? +P.fp : 0; fp += clamp(tgt - fp, -2000 * st, 1500 * st);
      cx += clamp(cxT - cx, -2.2 * st, 2.2 * st); chG.position.x = cx;
      const h = hyd(fp, P.load, Td, false, HT), r = road(h.Fbf, h.Fbr, P.load, RK(), RT); LST.fp = fp; last = LST;
      pedG.rotation.z = fp / 600 * 0.35; rodP.position.x = -0.68 + fp / 600 * 0.04;
      lineF.color.copy(cF).lerp(cH, clamp(h.p / 120e5, 0, 1)); lineR.color.copy(cF).lerp(cH, clamp(h.pr / 120e5, 0, 1));
      const spin = roll && roll.ph !== "move" ? 1 : fade ? 1 : 0; rAng += spin * st * 6; wAng += (fade ? fade.v / CAR.rw * 0.06 : spin * 2.4) * st;
      for (const m of rollers) m.rotation.z = -rAng;
      for (let i = 0; i < 4; i++) { const c = corners[i], onR = roll && roll.ph !== "move" && (roll.ax === "f" ? i < 2 : i >= 2); c.spin.rotation.z = c.s * ((fade || onR) ? -wAng : 0);
        const T = Td[i]; c.dm.emissiveIntensity = clamp((T - 240) / 420, 0, 1) * 2.4; const sq = clamp(h.Tq[i] / 1500, 0, 1) * 0.006; c.pd[0].position.z = -0.03 - 0.026 + sq; c.pd[1].position.z = -0.03 + 0.026 - sq; }
      if (I._g(dt)) {
        drawBoard(h, r); const cur = roll?.cur || CUR0; gL.set(cur[0] / 1000); gR.set(cur[1] / 1000);
        setS(cons.scr, roll ? [`${roll.ax === "f" ? "УРД" : "ХОЙД"} ${roll.ph === "ramp" ? `${nf(roll.Fp, 0)} Н` : "бэлтгэл"}`] : rollRes.r ? [`ялгаа ${nf(rollRes.f.imb, 0)}/${nf(rollRes.r.imb, 0)} %`] : ["БЭЛЭН"]);
        setL(lblP, `F_д ${nf(fp, 0)} Н · p ${nf(h.p / 1e5, 0)} / ${nf(h.pr / 1e5, 0)} бар · z ${nf(r.z, 2)}`);
        if (P.cv === "dist" && (hold || fp > 1)) { const G = LD().m * GV; X.plotSet(5, [[h.Fbf / G, h.Fbr / G]]); }
      }
    },
    _g: gate(8),
    read() {
      const h = last?.h || hyd(0, P.load, Td), r = last?.r || { z: 0, lf: false, lr: false };
      return [["Дөрөөний хүч F_д", nf(fp, 0), "Н"], ["Өсгөгчийн туслах хүч", P.vac ? nf(h.assist, 0) + (h.sat ? " (ханасан)" : "") : "вакуумгүй", "Н"], ["Даралт p_урд / p_хойд", `${nf(h.p / 1e5, 1)} / ${nf(h.pr / 1e5, 1)}`, "бар"],
        ["Тоормосны момент УЗ / ХЗ", `${nf(h.Tq[0], 0)} / ${nf(h.Tq[2], 0)}`, "Н·м"], ["F_урд / F_хойд", `${nf(h.Fbf / 1000, 2)} / ${nf(h.Fbr / 1000, 2)}`, "кН"], ["Хуваарилалт урд", nf(h.Fbf / Math.max(1, h.Fbf + h.Fbr) * 100, 1), "%"],
        ["Удаашрал z (замд)", nf(r.z, 3), "g"], ["Түгжигдэлт", r.lf && r.lr ? "хоёулаа" : r.lf ? "урд" : r.lr ? "ХОЙД ⚠" : "үгүй"], ["Диск T (УЗ, УБ, ХЗ, ХБ)", Td.map((t) => nf(t, 0)).join(" / "), "°C"],
        ["Наклад μ (урд, халуунаар)", nf(+P.mu * muT(Td[0]), 3)], ["Булт стенд урд / хойд", rollRes.f ? `${nf(rollRes.f.imb, 0)} % / ${rollRes.r ? nf(rollRes.r.imb, 0) + " %" : "—"}` : "—"]];
    },
    busy: () => hold || !!roll || !!fade || fp > 1 || Math.abs(cx - cxT) > 0.01,
    snap: () => ({ seed, fi: BFAULT.indexOf(fault), Td, rollRes, fadeH, hot }),
    load(s) {
      if (!s) return; seed = s.seed >>> 0 || seed; rn = rng(seed); fault = BFAULT[clamp(s.fi | 0, 0, BFAULT.length - 1)]; Td = Array.isArray(s.Td) && s.Td.length === 4 ? s.Td.map((v) => clamp(+v || 15, -40, 900)) : Td;
      // хамтрагчийн өгөгдөл итгэлгүй: бүтэц, талбар бүрийг шалгана (tick-д rollRes.f.imb, fadeH-ийн p[0..2] уншигдана)
      const fN = (v) => typeof v === "number" && Number.isFinite(v);
      const okR = (q) => q && typeof q === "object" && ["L", "R", "imb", "Fp", "Wi"].every((k) => fN(q[k])) && Array.isArray(q.ov) && q.ov.length === 2 && q.ov.every(fN);
      const rr = s.rollRes && typeof s.rollRes === "object" ? s.rollRes : {}; rollRes = {};
      if (okR(rr.f)) { rollRes.f = { L: rr.f.L, R: rr.f.R, imb: rr.f.imb, Fp: rr.f.Fp, ov: [rr.f.ov[0], rr.f.ov[1]], Wi: rr.f.Wi }; if (okR(rr.r)) rollRes.r = { L: rr.r.L, R: rr.r.R, imb: rr.r.imb, Fp: rr.r.Fp, ov: [rr.r.ov[0], rr.r.ov[1]], Wi: rr.r.Wi }; }
      fadeH = Array.isArray(s.fadeH) ? s.fadeH.filter((p) => Array.isArray(p) && p.length >= 3 && fN(p[0]) && fN(p[1]) && fN(p[2])).slice(0, 16).map((p) => [p[0], p[1], p[2]]) : [];
      const ht = s.hot; hot = ht && typeof ht === "object" && ["zh", "a", "Tf", "Tr", "mu"].every((k) => fN(ht[k])) ? { Fp0: fN(ht.Fp0) ? ht.Fp0 : null, zh: ht.zh, a: ht.a, ok75: !!ht.ok75, ok60: !!ht.ok60, Tf: ht.Tf, Tr: ht.Tr, mu: ht.mu } : null;
      // хамтрагч удирдаж байна — өөрийн явж буй хэмжилтийг зогсооно (товчны төлөвийг ч); график нь snapshot-ийн цэгээр ирнэ
      if (roll) { roll = null; cxT = 0; X.act("roll", { on: false }); }
      if (fade) { fade = null; X.act("fade", { n: "Type-I халаалт (15 мөчлөг)", on: false }); }
      bdK = "";
    },
    dispose() { owned.forEach((m) => m.dispose()); },
  };
  return I;
};

/* ======================= susp — Дөрөвний нэг машины стенд: EuSAMA, дамжуулалт, амортизаторын F–v, тав тух ба барьцалдалт, камбер ======================= */
// амортизатор (дугуйн түвшинд, хөдөлгөөний харьцаа 1): шахалт cb / сунгалт cr — [v ≤ v_k үеийн, v > v_k үеийн] Н·с/м, хийн урьдчилсан хүч
const DAMP = {
  std: { n: "Стандарт (хоёр хоолойт, тостой)", cb: [1100, 420], cr: [3000, 1100], vk: 0.13, gas: 0, lag: 0.004, col: "#111827" },
  sport: { n: "Хатуу (нэг хоолойт, хийн даралттай)", cb: [1700, 650], cr: [4600, 1700], vk: 0.15, gas: 220, lag: 0.003, col: "#ca8a04" },
  soft: { n: "Зөөлөн (тав тухын тохиргоо)", cb: [700, 300], cr: [1900, 750], vk: 0.12, gas: 0, lag: 0.005, col: "#1e3a8a" },
  worn: { n: "Элэгдсэн (тос алдсан, −60 %)", cb: [450, 220], cr: [1000, 420], vk: 0.12, gas: 0, lag: 0.02, col: "#78350f" },
};
const RCLS = { B: { n: "B — сайн хучилт (G_d = 64·10⁻⁶ м³)", G: 64e-6 }, C: { n: "C — дундаж (256·10⁻⁶ м³)", G: 256e-6 }, D: { n: "D — муу зам (1024·10⁻⁶ м³)", G: 1024e-6 } };
const VDA = [0.052, 0.131, 0.262, 0.393, 0.524];
// камберийн кинематик (урд харагдац, м): l — машины тэнхлэгээс гадагш, z — газраас. A → B доод хөшүүрэг (B — доод бөмбөлөг холбоос),
// C — MacPherson-ий дээд тулгуур, D → E — давхар хөшүүргийн богино дээд хөшүүрэг, W — дугуйн төв, g0 — статик камбер, °
const KIN = { A: [0.30, 0.18], B: [0.72, 0.14], C: [0.58, 0.95], D: [0.38, 0.62], E: [0.62, 0.70], W: [0.78, 0.31], S: [0.54, 0.95], g0: -0.5 };
const KO = () => ({ bx: KIN.B[0], by: KIN.B[1], ex: KIN.E[0], ey: KIN.E[1], cam: KIN.g0 });
// kinSolve(төрөл, u — дугуйн шилжилт (шахалт +), м, өмнөх үр дүн (дээд холбоосын салаа сонгох), гаралт) → {bx, by, ex, ey, cam}
function kinSolve(type, u, pe, o = KO()) {
  const A = KIN.A, B0 = KIN.B, Lab = Math.hypot(B0[0] - A[0], B0[1] - A[1]), k = (KIN.W[0] - A[0]) / (B0[0] - A[0]), bz = clamp(B0[1] - A[1] + u / k, -Lab * 0.95, Lab * 0.95);
  const bx = A[0] + Math.sqrt(Lab * Lab - bz * bz), by = A[1] + bz, rx = pe ? pe.ex : KIN.E[0], ry = pe ? pe.ey : KIN.E[1]; o.bx = bx; o.by = by;
  if (type !== "sla") { const C = KIN.C, a0 = Math.atan2(B0[0] - C[0], C[1] - B0[1]), a = Math.atan2(bx - C[0], C[1] - by); o.ex = C[0]; o.ey = C[1]; o.cam = KIN.g0 - (a - a0) * R2D; return o; }
  const D = KIN.D, E0 = KIN.E, Lde = Math.hypot(E0[0] - D[0], E0[1] - D[1]), Lbe = Math.hypot(E0[0] - B0[0], E0[1] - B0[1]);
  const dx = bx - D[0], dy = by - D[1], d = Math.hypot(dx, dy) || 1e-9, a = (Lde * Lde - Lbe * Lbe + d * d) / (2 * d), h = Math.sqrt(Math.max(0, Lde * Lde - a * a)), mx = D[0] + a * dx / d, my = D[1] + a * dy / d;
  const x1 = mx + h * dy / d, y1 = my - h * dx / d, x2 = mx - h * dy / d, y2 = my + h * dx / d, first = Math.hypot(x1 - rx, y1 - ry) < Math.hypot(x2 - rx, y2 - ry);
  o.ex = first ? x1 : x2; o.ey = first ? y1 : y2;
  const a0 = Math.atan2(E0[0] - B0[0], E0[1] - B0[1]), a1 = Math.atan2(o.ex - bx, o.ey - by); o.cam = KIN.g0 + (a1 - a0) * R2D; return o;
}
const cx_ = { mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], div: (a, b) => { const d = b[0] * b[0] + b[1] * b[1] || 1e-30; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }, abs: (a) => Math.hypot(a[0], a[1]) };
MM.susp = (X) => {
  const P = X.p, K = 5, XW = -1.4, Z0 = 0.2, YP = 0.75, VIS = 3, KD = 8, XD = 5.6, DT = 0.0005;
  let seed = newSeed(), rn = rng(seed), fault = null, S = { zs: 0, vs: 0, zu: 0, vu: 0, ph: 0, t: 0, f: 0, Fc: 0 }, mode = "idle", sw = null, bins = [], eus = null, meas = null, trace = new Float32Array(240), trI = 0, tk = 0, dy = null, dyRes = null, recPts = [], bdK = "";
  // ---- параметрүүд ----
  const ms = () => +P.ms, mu = () => +P.mu, ks = () => +P.ks * 1000, kt = () => 210000 * (0.35 + 0.65 * +P.pt / 2.3), Fst = () => (ms() + mu()) * GV;
  const dmp = () => { const d = DAMP[P.damp] || DAMP.std, k = fault ? 1 - fault.d : 1; return { cb: d.cb.map((v) => v * k), cr: d.cr.map((v) => v * k), vk: d.vk, gas: d.gas * (fault ? 1 - fault.d : 1), lag: fault && fault.d > 0.55 ? 0.022 : d.lag }; };
  let DM = dmp();
  // хүч: v > 0 — шахалт (bump), v < 0 — сунгалт (rebound); хоёр шатлалт (digressive)
  const fd = (v) => { const c = v >= 0 ? DM.cb : DM.cr, a = Math.abs(v), f = a <= DM.vk ? c[0] * a : c[0] * DM.vk + c[1] * (a - DM.vk); return Math.sign(v) * f; };
  const ceq = () => (DM.cb[0] + DM.cr[0]) / 2, zeta = () => ceq() / (2 * Math.sqrt(ks() * ms()));
  const fBody = () => Math.sqrt(ks() * kt() / (ks() + kt()) / ms()) / TAU, fWheel = () => Math.sqrt((ks() + kt()) / mu()) / TAU;
  // ---- 2 чөлөөний зэргийн загвар, RK4 ----
  const der = (y, t, A, w, ph, o) => {
    const zr = A * Math.sin(ph + w * t), vr = A * w * Math.cos(ph + w * t), d = y[2] - y[0], vrel = y[3] - y[1];
    const Fb = d > 0.07 ? 12 * ks() * (d - 0.07) : d < -0.085 ? 12 * ks() * (d + 0.085) : 0, Fdm = fd(vrel), Ft = kt() * (zr - y[2]) + 150 * (vr - y[3]) + Fst(), Fc = Math.max(0, Ft);
    o[0] = y[1]; o[1] = (ks() * d + Fdm + Fb) / ms(); o[2] = y[3]; o[3] = (-ks() * d - Fdm - Fb + Fc - Fst()) / mu(); return Fc;
  };
  const k1 = [0, 0, 0, 0], k2 = [0, 0, 0, 0], k3 = [0, 0, 0, 0], k4 = [0, 0, 0, 0], yt = [0, 0, 0, 0], yy = [0, 0, 0, 0];
  function step(A, f) {
    const w = TAU * f; yy[0] = S.zs; yy[1] = S.vs; yy[2] = S.zu; yy[3] = S.vu;
    der(yy, 0, A, w, S.ph, k1); for (let i = 0; i < 4; i++) yt[i] = yy[i] + k1[i] * DT / 2; der(yt, DT / 2, A, w, S.ph, k2);
    for (let i = 0; i < 4; i++) yt[i] = yy[i] + k2[i] * DT / 2; der(yt, DT / 2, A, w, S.ph, k3); for (let i = 0; i < 4; i++) yt[i] = yy[i] + k3[i] * DT; der(yt, DT, A, w, S.ph, k4);
    S.zs = fin(yy[0] + DT / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0])); S.vs = fin(yy[1] + DT / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]));
    S.zu = fin(yy[2] + DT / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2])); S.vu = fin(yy[3] + DT / 6 * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]));
    S.ph = (S.ph + w * DT) % TAU; S.t += DT; S.zr = A * Math.sin(S.ph); yy[0] = S.zs; yy[1] = S.vs; yy[2] = S.zu; yy[3] = S.vu; S.Fc = der(yy, 0, A, w, S.ph, yt);
    if (mode !== "idle" && ++tk >= 20) { tk = 0; trace[trI] = S.Fc; trI = (trI + 1) % trace.length; } // 100 Гц-ийн дээж
  }
  // ---- шугаман дамжуулалт (c_экв) ба ISO 8608 замын спектрээр RMS ----
  function H(f, c = ceq(), k = ks()) { const w = TAU * f, Ac = [k, w * c], s1 = [-ms() * w * w + k, w * c], D = cx_.mul(s1, [-mu() * w * w + k + kt(), w * c]), A2 = cx_.mul(Ac, Ac), Dn = [D[0] - A2[0], D[1] - A2[1]];
    const Zu = cx_.div(cx_.mul([kt(), 0], s1), Dn), Zs = cx_.div(cx_.mul(Ac, Zu), s1); return { s: cx_.abs(Zs), u: cx_.abs(Zu), F: kt() * cx_.abs([1 - Zu[0], -Zu[1]]), a: w * w * cx_.abs(Zs) }; }
  function rms(c, k) { const G = (RCLS[P.road] || RCLS.C).G, v = 20, n0 = 0.1; let sa = 0, sf = 0, fp = 0.3; for (let i = 1; i <= 200; i++) { const f = 0.3 * 100 ** (i / 200), df = f - fp, Gt = G * n0 * n0 * v / (f * f), h = H(f, c, k); sa += h.a * h.a * Gt * df; sf += h.F * h.F * Gt * df; fp = f; } return { a: Math.sqrt(sa), F: Math.sqrt(sf) / Fst() * 100 }; }
  const cls = (e) => (e >= 60 ? "сайн" : e >= 40 ? "хангалттай" : e >= 20 ? "сул" : "муу — солих");

  /* ---- 3D: стенд (1:2), урд харагдац — доргиурт тавцан, дугуй, хөшүүрэг, пүрш + амортизатор, чиглүүлэгч дээрх их биеийн масс; амортизаторын динамометр ---- */
  const L2S = (l) => XW + (l - KIN.W[0]) * K, XC = L2S(0.32), ZB = Z0 + 0.5, owned = [], KV = KO();
  const om = (c, o) => { const m = own(X, c, o); owned.push(m); return m; };
  const UPv = new T.Vector3(0, 1, 0), dv = new T.Vector3();
  const barGeo = new T.CylinderGeometry(1, 1, 1, 12); barGeo.translate(0, 0.5, 0);
  const bar = (r, c, tip) => { const m = new T.Mesh(barGeo, mt(X, c)); m.userData.r = r; X.g.add(m); if (tip) X.tag(m, tip); return m; };
  // span — нэгж цилиндрийг (ax, ay) → (bx, by) хооронд сунгана (z тогтмол); tick дотор санах ой үүсгэхгүй
  const span = (m, ax, ay, bx, by, z) => { dv.set(bx - ax, by - ay, 0); const l = dv.length() || 1e-6, r = m.userData.r; m.position.set(ax, ay, z); m.scale.set(r, l / (m.userData.L0 || 1), r); m.quaternion.setFromUnitVectors(UPv, dv.divideScalar(l)); };
  X.add(X.box(7.6, 0.35, 3.2, "#334155", { m: 0.4, r: 0.5 }), XW - 2.3, 0, Z0);
  const act = X.cyl(0.35, 0.35, YP - 0.45, "#eab308", { m: 0.3 }); X.add(act, XW, 0.35, Z0); X.tag(act, "Доргиур (эксцентрик хөтлөгч): далайц 1–8 мм, EuSAMA-д 25 → 2 Гц шүүрдэлт");
  const plate = X.box(2.0, 0.12, 1.8, "#94a3b8", { m: 0.6, r: 0.35 }); X.add(plate, XW, YP - 0.12, Z0); X.tag(plate, "Хэмжилтийн тавцан + хүчний мэдрэгч (дугуйн контактын хүч F_c)");
  const colM = X.mat("#475569", { m: 0.6, r: 0.4 });
  [-1, 1].forEach((s) => X.add(X.box(0.2, 7.8, 0.2, colM), XC + s * 1.0, 0.35, Z0 - 1.1));
  X.add(X.box(2.5, 0.25, 0.32, colM), XC, 8.15, Z0 - 1.1);
  const body = new T.Group(); X.g.add(body); const bm = X.mat("#64748b", { m: 0.5, r: 0.45 }), bAdd = (m, x, y, z) => { m.position.set(x, y, z); body.add(m); return m; };
  const carr = bAdd(X.box(2.3, 4.75, 1.2, bm), XC, YP + 0.55, Z0 - 0.1);
  const topA = bAdd(X.box(L2S(0.66) - XC, 0.32, 1.25, bm), (L2S(0.66) + XC) / 2, YP + KIN.C[1] * K, Z0 + 0.12);
  const wts = bAdd(X.box(1.7, 1.3, 1.0, "#1f2937", { m: 0.6, r: 0.4 }), XC, YP + 5.3, Z0 - 0.1);
  [0, 1, 2].forEach((i) => bAdd(X.box(1.74, 0.04, 1.04, "#9ca3af", { m: 0.7 }), XC, YP + 5.6 + i * 0.32, Z0 - 0.1));
  [-1, 1].forEach((s) => [1.2, 4.0].forEach((y) => bAdd(X.box(0.45, 0.9, 0.85, "#94a3b8", { m: 0.7, r: 0.3 }), XC + s * 1.0, YP + y, Z0 - 0.95)));
  [carr, wts, topA].forEach((m) => X.tag(m, "Их биеийн масс m_s (дөрөвний нэг машин) — шугаман чиглүүлэгч дээр босоо гулсана, хурдатгал хэмжигчтэй"));
  bAdd(X.box(0.22, 0.16, 0.22, "#dc2626"), XC + 0.5, YP + 6.6, Z0 + 0.3);
  const wheelG = new T.Group(); X.g.add(wheelG); const wf = new T.Group(); wf.rotation.y = Math.PI / 2; wf.scale.setScalar(K); wheelG.add(wf);
  const GWs = wheelGeo(); wf.add(new T.Mesh(GWs.tire, X.mat("#151a21", { r: 0.92 })), new T.Mesh(GWs.rim, X.mat("#c7ccd4", { m: 0.85, r: 0.28 })), new T.Mesh(GWs.barrel, om("#4b5563", { m: 0.7, r: 0.4, side: 1 })), new T.Mesh(GWs.hub, X.mat("#c7ccd4", { m: 0.85 })));
  X.tag(wf.children[0], "Дугуй 205/55 R16: радиал хөшүүн чанар k_t даралтаас хамаарна; пүршгүй масс m_u (дугуй, тулгуур, тоормос)");
  const upr = bar(0.14, "#475569", "Тулгуур (цапф) — дугуйн камберыг тодорхойлно"), stub = bar(0.1, "#64748b");
  const armL = bar(0.09, "#334155", "Доод хөндлөн хөшүүрэг (A хэлбэр)"), armL2 = bar(0.08, "#334155"), armU = bar(0.075, "#334155", "Дээд богино хөшүүрэг — давхар хөшүүрэгт шахалтаар сөрөг камбер нэмнэ");
  const strut = bar(0.13, "#1f2937", "Амортизатор (хоёр шатлалт F–v шинж)"), rodS = bar(0.05, "#d1d5db");
  // пүрш: TubeGeometry мушгиа (урт L0 = 1.4), scale.y-ээр шахагдана
  class Helix extends T.Curve { getPoint(t, o = new T.Vector3()) { const a = t * 6.5 * TAU; return o.set(Math.cos(a) * 0.4, t * 1.4, Math.sin(a) * 0.4); } }
  const spG = new T.TubeGeometry(new Helix(), 200, 0.06, 6, false), spring = new T.Mesh(spG, om("#dc2626", { m: 0.4, r: 0.4 })); spring.userData.r = 1; spring.userData.L0 = 1.4; X.g.add(spring); X.tag(spring, "Ороомог пүрш k_s (Н/мм) — дугуйн түвшинд шилжүүлсэн хөшүүн чанар");
  const pmM = X.mat("#7f1d1d", { r: 0.6 }), pinA = cylA(X, 0.12, 0.62, pmM, "z", 10), pinD = cylA(X, 0.1, 0.4, pmM, "z", 10); X.g.add(pinA, pinD);
  const bd = board(X, 4.4, 2.4, { y: 4.2, px: 1024 }); X.add(bd.g, 1.6, 0, -3.1); X.tag(bd.scr.mesh, "Стендийн дэлгэц: контактын хүч F_c(t), EuSAMA муруй");
  const scr = X.screen(1.6, 0.55, { px: 320, bg: "#04130c" }); X.add(scr.mesh, XW + 1.9, 1.2, Z0 + 1.3); scr.mesh.rotation.y = -0.3;
  // амортизаторын динамометр (Скотч-ярем механизм, VDA хурдууд)
  const dyG = new T.Group(); X.add(dyG, XD, 0, Z0); dyG.add(X.box(2.4, 0.3, 1.6, "#334155", { m: 0.4 }));
  [-1, 1].forEach((s) => { const c = X.box(0.22, 7.0, 0.3, colM); c.position.set(s * 1.0, 0.3, 0); dyG.add(c); });
  const xh = X.box(2.4, 0.35, 0.6, "#1e3a8a", { m: 0.4 }); xh.position.set(0, 6.9, 0); dyG.add(xh); const lc = cylA(X, 0.18, 0.3, X.mat("#16a34a"), "y", 16); lc.position.set(0, 6.75, 0); dyG.add(lc); X.tag(lc, "Хүчний мэдрэгч (тензо, 10 кН)");
  const crank = cylA(X, 0.75, 0.12, X.mat("#64748b", { m: 0.6 }), "z", 32); crank.position.set(0, 1.35, 0.4); dyG.add(crank); const cpinM = cylA(X, 0.08, 0.3, X.mat("#111827"), "z", 10); cpinM.position.set(0.4, 0, -0.12); crank.add(cpinM); X.tag(crank, "Тахир хөтлөгч (Скотч-ярем): шилжилт s = A·sin ωt, A = 50 мм (VDA)");
  const yoke = X.box(1.8, 0.14, 0.14, "#94a3b8", { m: 0.7 }); dyG.add(yoke); const yr2 = cylA(X, 0.07, 1.2, X.mat("#d1d5db", { m: 0.9 }), "y", 10); dyG.add(yr2);
  const dBody = cylA(X, 0.2, 2.1, om(DAMP.std.col, { m: 0.5, r: 0.4 }), "y", 20), dRod = cylA(X, 0.065, 3.0, X.mat("#e5e7eb", { m: 0.95, r: 0.15 }), "y", 12); dyG.add(dBody, dRod); dRod.position.set(0, 6.6 - 1.5, 0);
  X.tag(dBody, "Туршиж буй амортизатор (сорьц)"); const dScr = X.screen(1.4, 0.5, { px: 300, bg: "#04130c" }); dScr.mesh.position.set(0, 7.5, 0.32); dyG.add(dScr.mesh);
  X.label("Дөрөвний нэг машины стенд", [XC + 0.6, 8.75, Z0 - 1.1]); X.label("Амортизаторын динамометр", [XD, 8.2, Z0]);
  function place() {
    const zs = S.zs * VIS * K, u = clamp((S.zu - S.zs) * VIS, -0.09, 0.09), sla = P.geo === "sla", kn = kinSolve(sla ? "sla" : "mac", u, KV, KV), by = YP + zs;
    plate.position.y = YP - 0.12 + fin(S.zr) * VIS * K; body.position.y = zs;
    const ax = L2S(KIN.A[0]), ay = by + KIN.A[1] * K, bx = L2S(kn.bx), byy = by + kn.by * K, tx = L2S(kn.ex), ty = by + kn.ey * K, wx = XW + (kn.bx - KIN.B[0]) * K, wy = by + (KIN.W[1] + u) * K;
    wheelG.position.set(wx, wy, Z0); wheelG.rotation.z = -kn.cam * D2R;
    span(armL, ax, ay, bx, byy, Z0); span(armL2, ax, ay, bx, byy, ZB); pinA.position.set(ax, ay, Z0 + 0.25);
    armU.visible = pinD.visible = sla;
    if (sla) {
      const dx = L2S(KIN.D[0]), dy2 = by + KIN.D[1] * K; span(armU, dx, dy2, tx, ty, Z0); pinD.position.set(dx, dy2, Z0); span(upr, bx, byy, tx, ty, Z0);
      span(stub, lerp(bx, tx, 0.3), lerp(byy, ty, 0.3), wx, wy, Z0);
      const qx = lerp(ax, bx, 0.72), qy = lerp(ay, byy, 0.72), sx = L2S(KIN.S[0]), sy = by + KIN.S[1] * K;
      span(strut, qx, qy, lerp(qx, sx, 0.5), lerp(qy, sy, 0.5), ZB); span(rodS, lerp(qx, sx, 0.45), lerp(qy, sy, 0.45), sx, sy, ZB); span(spring, lerp(qx, sx, 0.4), lerp(qy, sy, 0.4), lerp(qx, sx, 0.97), lerp(qy, sy, 0.97), ZB);
    } else {
      const lx = lerp(bx, tx, 0.3), ly = lerp(byy, ty, 0.3); span(upr, bx, byy, lx, ly, Z0); span(stub, lerp(bx, lx, 0.6), lerp(byy, ly, 0.6), wx, wy, Z0);
      span(strut, lx, ly, lerp(bx, tx, 0.7), lerp(byy, ty, 0.7), Z0); span(rodS, lerp(bx, tx, 0.65), lerp(byy, ty, 0.65), tx, ty, Z0); span(spring, lerp(bx, tx, 0.62), lerp(byy, ty, 0.62), lerp(bx, tx, 0.98), lerp(byy, ty, 0.98), Z0);
    }
    return kn;
  }
  // динамометр: θ — тахирын өнцөг, s = A·sin θ (сунгалт +)
  function placeDyno(th) { const y = 0.05 * KD * Math.sin(th); crank.rotation.z = th; yoke.position.set(0, 1.35 + y - 0.07, 0.15); yr2.position.set(0, 1.35 + y + 0.6, 0); dBody.position.set(0, 3.3 + y, 0); }
  function drawBoard() {
    const key = mode + "|" + trI + "|" + (eus ? nf(eus.v, 1) : "") + "|" + P.damp + "|" + (fault ? 1 : 0); if (key === bdK) return; bdK = key;
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, 54); txt(c, mode === "sweep" ? `EuSAMA шүүрдэлт: f = ${nf(S.f, 1)} Гц` : mode === "run" ? `Тогтмол давтамж ${nf(+P.fx, 1)} Гц` : "Дугуйн контактын хүч F_c(t)", 18, 28, { f: F(28, 800), c: "#f8fafc" });
      const pts = []; for (let i = 0; i < trace.length; i++) pts.push([i / 100, trace[(trI + i) % trace.length] / Fst() * 100]);
      gplot(c, 8, 60, 500, 440, [{ pts, c: "#2563eb", w: 3 }], { fs: 18, yr: [0, 200], xl: "t, с (сүүлийн 2.4 с)", yl: "F_c / F_ст, %", b: 48, lines: [{ y: 100 }] });
      const bp = bins.map((b, i) => [i * 0.5 + 0.25, b]).filter((p) => p[1] < 900 && p[0] >= 2);
      gplot(c, 516, 60, 500, 440, [{ pts: bp, c: "#dc2626", w: 3, dots: 4 }], { fs: 18, xr: [0, 25], yr: [0, 110], xl: "f, Гц", yl: "F_min / F_ст, %", b: 48, lines: [{ y: 40, c: "#16a34a" }, { y: 20, c: "#f59e0b" }] });
      if (eus) txt(c, `EuSAMA ${nf(eus.v, 0)} % (${cls(eus.v)}) @ ${nf(eus.f, 1)} Гц`, 600, 92, { f: F(26, 800), c: "#0f172a", halo: "#ffffff" });
    });
  }
  function setChart() {
    X.plotClear(); const cv = P.cv || "eus";
    if (cv === "eus") { X.chartCfg({ x: "f, Гц", y: "F_min / F_ст, %", type: "both", fit: false, series: [{ n: "Барьцалдалт (шүүрдэлт)", c: "#dc2626" }], xr: [0, 25], yr: [0, 110], lines: [{ y: 60, n: "сайн", c: "#16a34a" }, { y: 40, n: "хангалттай", c: "#ca8a04" }, { y: 20, n: "сул", c: "#dc2626" }] }); X.plotSet(0, bins.map((b, i) => [i * 0.5 + 0.25, b]).filter((p) => p[1] < 900 && p[0] >= 2)); }
    else if (cv === "tr") { X.chartCfg({ x: "f, Гц", y: "Дамжуулалт", type: "line", fit: false, series: [{ n: "|z_s/z_r| их бие", c: "#2563eb" }, { n: "|z_u/z_r| дугуй", c: "#dc2626" }, { n: "|F_дин|/(k_t·z_r)", c: "#16a34a" }, { n: "Хэмжилт |z_s/z_r|", c: "#0f172a" }], xr: [0, 25], yr: [0, 4], lines: [{ x: fBody(), n: "f_их бие", c: "#2563eb" }, { x: fWheel(), n: "f_дугуй", c: "#dc2626" }] });
      const a = [], b = [], d = []; for (let f = 0.2; f <= 25; f += 0.2) { const h = H(f); a.push([f, h.s]); b.push([f, h.u]); d.push([f, h.F / kt()]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, d); X.plotSet(3, recPts); }
    else if (cv === "fv") { X.chartCfg({ x: "v, м/с", y: "F, Н (+ сунгалт, − шахалт)", type: "both", fit: false, series: [{ n: "Хэмжилт", c: "#dc2626" }, { n: "Шинэ (нэрлэсэн)", c: "#94a3b8" }], xr: [-0.6, 0.6], yr: null, lines: [{ x: 0, c: "#cbd5e1" }] });
      const nom = DAMP[P.damp] || DAMP.std, fn = (v) => { const c = v >= 0 ? nom.cb : nom.cr, a = Math.abs(v); return Math.sign(v) * (a <= nom.vk ? c[0] * a : c[0] * nom.vk + c[1] * (a - nom.vk)); }, nm = [];
      for (let v = -0.55; v <= 0.5501; v += 0.025) nm.push([+v.toFixed(3), -fn(-v)]); X.plotSet(1, nm); // сунгалт (v > 0) — эерэг
      if (dyRes) X.plotSet(0, dyRes.peaks.flatMap((p) => [[p.v, p.Fr], [-p.v, -p.Fc]]).sort((a, b) => a[0] - b[0])); }
    else if (cv === "fs") { X.chartCfg({ x: "s, мм", y: "F, Н (+ сунгалт)", type: "line", fit: false, series: VDA.map((v, i) => ({ n: `${v} м/с`, c: ["#16a34a", "#0891b2", "#2563eb", "#7c3aed", "#dc2626"][i] })), xr: [-55, 55], yr: null, lines: [] }); if (dyRes) dyRes.loops.forEach((l, i) => X.plotSet(i, l)); }
    else if (cv === "carpet") {
      X.chartCfg({ x: "σ(F_дин)/F_ст, % — барьцалдалт", y: "σ(a_их бие), м/с² — тав тух", type: "both", fit: false, series: [{ n: "ζ = 0.1…0.9 (k_s тогтмол)", c: "#2563eb" }, { n: "k_s 12…60 Н/мм (c тогтмол)", c: "#16a34a" }, { n: "Одоогийн", c: "#dc2626" }], xr: null, yr: null, lines: [] });
      const cc = 2 * Math.sqrt(ks() * ms()), a = [], b = []; for (let z = 0.1; z <= 0.901; z += 0.08) { const r = rms(z * cc, ks()); a.push([r.F, r.a]); } for (let k = 12; k <= 60; k += 4) { const r = rms(ceq(), k * 1000); b.push([r.F, r.a]); }
      const r0 = rms(ceq(), ks()); X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, [[r0.F, r0.a]]); }
    else { X.chartCfg({ x: "Дугуйн шилжилт (шахалт +), мм", y: "Камбер γ, °", type: "line", fit: false, series: [{ n: "MacPherson", c: "#2563eb" }, { n: "Давхар хөшүүрэг (SLA)", c: "#dc2626" }, { n: "Одоогийн", c: "#0f172a" }], xr: [-80, 80], yr: null, lines: [{ x: 0, c: "#cbd5e1" }] });
      const a = [], b = []; let pe = null; for (let u = -80; u <= 80; u += 10) { a.push([u, kinSolve("mac", u / 1000).cam]); const s = kinSolve("sla", u / 1000, pe); pe = s; b.push([u, s.cam]); } X.plotSet(0, a); X.plotSet(1, b); }
  }
  function startSweep() { mode = "sweep"; sw = { t: 0 }; bins = new Array(52).fill(999); eus = null; S = { zs: 0, vs: 0, zu: 0, vu: 0, ph: 0, t: 0, f: 25, Fc: Fst(), zr: 0 }; X.act("sweep", { on: true }); X.act("run", { on: false }); if (P.cv !== "eus") X.setParam("cv", "eus"); setChart(); }
  function endSweep() {
    mode = "idle"; X.act("sweep", { on: false }); let v = 999, f0 = 0; bins.forEach((b, i) => { const f = i * 0.5 + 0.25; if (f >= 3 && f <= 24 && b < v) { v = b; f0 = f; } }); v = Math.max(0, v); eus = { v, f: f0 };
    X.row(["EuSAMA шүүрдэлт", `f_рез ${nf(f0, 1)} Гц`, "—", "—", +v.toFixed(0), "—", cls(v) + (fault ? " (сорьц)" : "")]); X.step(1); setChart();
    X.note(`EuSAMA = ${nf(v, 0)} % — ${cls(v)}`, v < 40);
  }
  // VDA динамометр: A = 50 мм синус, 5 хурд; хоцрогдол (агаар холилдох, уян хатан холбоос) — 1-р эрэмбийн шүүлтүүр
  function dynoCalc() {
    const pk = [], loops = [], dm = DM, lag = dm.lag; let Ff = 0;
    VDA.forEach((v) => { const A = 0.05, w = v / A, Tn = TAU / w, l = []; let Fr = 0, Fc = 0; Ff = 0;
      for (let k = 0; k <= 3 * 96; k++) { const t = k / 96 * Tn, s = A * Math.sin(w * t), vel = A * w * Math.cos(w * t), Fi = -fd(-vel) - dm.gas, a2 = 1 - Math.exp(-(Tn / 96) / lag); Ff += (Fi - Ff) * a2; if (k >= 192) { l.push([+(s * 1000).toFixed(2), +Ff.toFixed(1)]); Fr = Math.max(Fr, Ff); Fc = Math.max(Fc, -Ff); } }
      pk.push({ v, Fr, Fc: Math.max(0, Fc) }); loops.push(l); });
    return { peaks: pk, loops };
  }
  function startDyno() {
    dyRes = dynoCalc(); dy = { i: 0, t: 0 }; const nom = DAMP[P.damp] || DAMP.std;
    dyRes.peaks.forEach((p) => { const nr = nom.cr[0] * Math.min(p.v, nom.vk) + nom.cr[1] * Math.max(0, p.v - nom.vk), dev = Math.round((p.Fr + (DM.gas || 0) - nr) / nr * 100) || 0; X.row(["Динамометр VDA", `${p.v} м/с`, "—", "—", "—", `${nf(p.Fr, 0)} / ${nf(p.Fc, 0)}`, `${dev > 0 ? "+" : ""}${dev} % нэрлэсэнээс${Math.abs(dev) > 20 ? " ✗" : " ✓"}`]); });
    X.setParam("cv", "fv"); setChart(); X.step(3); X.act("dyno", { on: true });
  }
  function steadyRec() {
    if (mode !== "run" || !meas || meas.t < 3 / Math.max(0.5, +P.fx) + 1) { X.note("Тогтмол давтамжаар доргиулж тогтворжихыг хүлээнэ үү (≥ 3 мөчлөг)", true); return; }
    const A = +P.amp / 1000, Ts = (meas.zsM - meas.zsm) / 2 / A, Tu = (meas.zuM - meas.zum) / 2 / A, Fm = meas.Fm / Fst() * 100; recPts.push([+P.fx, Ts]);
    X.row(["Тогтмол давтамж", `${nf(+P.fx, 1)} Гц`, +Ts.toFixed(2), +Tu.toFixed(2), +Fm.toFixed(0), "—", Fm < 1 ? "дугуй газраас салж байна ✗" : ""]); X.step(2); if (P.cv === "tr") X.plotSet(3, recPts);
  }

  const I = {
    title: "Түдгэлзүүлэлт: дөрөвний нэг машины стенд, пүрш ба амортизаторын шинж, давтамжийн шүүрдэлт, EuSAMA, тав тух ба барьцалдалт",
    goal: "Дөрөвний нэг машины стенд дээр их бие ба дугуйн <b>хувийн давтамж</b>, <b>сааруулалтын харьцаа ζ</b>, давтамжийн дамжуулалтыг 2 чөлөөний зэргийн загвартай харьцуулж хэмжих; <b>EuSAMA</b> шүүрдэлтээр дугуйн барьцалдалтын хамгийн бага утгыг (F<sub>min</sub>/F<sub>ст</sub>) тодорхойлж амортизаторын төлөвийг үнэлэх; динамометрээр <b>хоёр шатлалт F–v шинж</b> ба F–s гогцоог (VDA хурд) авах; ISO 8608 замын спектрээр <b>тав тух ба замын барьцалдалт</b>-ын тохироо, MacPherson ба давхар хөшүүргийн <b>камберийн өөрчлөлт</b>-ийг харьцуулах.",
    kit: ["Дөрөвний нэг машины стенд 1:2: доргиурт тавцан (хүчний мэдрэгчтэй), чиглүүлэгч дээрх их биеийн масс", "Ороомог пүрш (12–60 Н/мм), амортизатор (стандарт, хатуу, зөөлөн, элэгдсэн)", "Хурдатгал хэмжигч 2 ш (их бие, дугуй), шилжилт мэдрэгч", "Амортизаторын динамометр (тахир хөтлөгч, A = 50 мм, хүчний мэдрэгч 10 кН)", "Дугуйн даралт хэмжигч", "MacPherson ба давхар хөшүүргийн кинематик загвар"],
    theory: "<p><b>Загвар (2 ЧЗ):</b> m<sub>s</sub>·z̈<sub>s</sub> = k<sub>s</sub>(z<sub>u</sub> − z<sub>s</sub>) + F<sub>d</sub>(ż<sub>u</sub> − ż<sub>s</sub>); m<sub>u</sub>·z̈<sub>u</sub> = −k<sub>s</sub>(z<sub>u</sub> − z<sub>s</sub>) − F<sub>d</sub> + F<sub>c</sub> − F<sub>ст</sub>; F<sub>c</sub> = max(0, k<sub>t</sub>(z<sub>r</sub> − z<sub>u</sub>) + F<sub>ст</sub>) — дугуй газраас салж болно. RK4, Δt = 0.5 мс.</p>" +
      "<p><b>Хувийн давтамж:</b> f<sub>их бие</sub> ≈ (1/2π)·√(k<sub>s</sub>k<sub>t</sub>/(k<sub>s</sub> + k<sub>t</sub>)/m<sub>s</sub>) (суудлын машинд 1.0–1.5 Гц), f<sub>дугуй</sub> ≈ (1/2π)·√((k<sub>s</sub> + k<sub>t</sub>)/m<sub>u</sub>) (10–15 Гц). <b>ζ = c/(2√(k<sub>s</sub>m<sub>s</sub>))</b> — тав тухад 0.2–0.3, жолоодлогод 0.3–0.5. Дамжуулалт |z<sub>s</sub>/z<sub>r</sub>| нь √2·f<sub>n</sub>-ээс дээш тусгаарлана.</p>" +
      "<p><b>Амортизатор:</b> сунгалт (rebound) шахалтаас 2–4 дахин хүчтэй; v<sub>k</sub> ≈ 0.1–0.15 м/с-аас дээш хавхлага нээгдэж налуу буурна (digressive). VDA: A = 50 мм, v = 0.052…0.524 м/с; F–s гогцооны талбай = нэг мөчлөгийн ажил; агаар/хий холилдвол эргэлтийн цэгт хүч «тасарна». Хийн даралттай амортизаторын хийн хүч (≈ 200 Н) муруйг бүхэлд нь шахалт тийш шилжүүлдэг тул нэрлэсэнтэй харьцуулахдаа хасна.</p>" +
      "<p><b>EuSAMA:</b> тавцан 25 Гц-ээс сулрах шүүрдэлтэд F<sub>min</sub>/F<sub>ст</sub>·100 % — ≥ 60 сайн, 40–59 хангалттай, 20–39 сул, &lt; 20 муу; нэг тэнхлэгийн зүүн/баруун ялгаа ≤ 15–20 % (сургалтын утга). Хамгийн бага утга нь дугуйн резонансын орчим гарна — амортизатор элэгдэх, дугуйн даралт ихсэхэд буурна.</p>" +
      "<p><b>Тав тух ба барьцалдалт:</b> ISO 8608 замын спектр G<sub>d</sub>(n) = G<sub>d</sub>(n<sub>0</sub>)(n/n<sub>0</sub>)<sup>−2</sup>, n<sub>0</sub> = 0.1 мөчлөг/м; v = 72 км/ц-д σ(a<sub>их бие</sub>) ба σ(F<sub>дин</sub>)/F<sub>ст</sub>-ийг интегралаар — ζ ба k<sub>s</sub>-ийн «хивс» (ISO 2631 жингийн шүүлтүүргүй, хялбаршуулсан). <b>Камбер:</b> богино дээд хөшүүрэгтэй давхар хөшүүрэг шахалтад сөрөг камбер нэмнэ; MacPherson-д өөрчлөлт бага.</p>",
    safety: "Доргиур ажиллаж байхад тавцан, пүрш, хөшүүргийн хооронд гар бүү оруул; их биеийн жинг нэмэх, хасахдаа стендийг зогсоож механик түгжээ тавина. Пүршийг зөвхөн тусгай шахагчаар салгана (хуримтлагдсан энерги). Динамометрийн хамгаалалтын хаалтыг хаана; хийтэй амортизатор даралттай — өрөмдөж, халааж бүү задал.",
    steps: ["Их биеийн масс, пүрш, амортизатор, дугуйн даралтыг тохируулж хувийн давтамж, ζ-г тооцно", "EuSAMA шүүрдэлт хийж F_min/F_ст ба резонансын давтамжийг тодорхойлно", "Тогтмол давтамжуудаар доргиулж дамжуулалтын цэгүүдийг бүртгэнэ", "Динамометрээр F–v шинж, F–s гогцоог авч нэрлэсэнтэй харьцуулна", "Тав тух–барьцалдалтын хивсээр ζ ба k_s-ийн тохироог сонгоно; камберийн өөрчлөлтийг харьцуулна", "Сорьц амортизаторын төлөвийг дүгнэнэ"],
    params: [
      { k: "ms", n: "Их биеийн масс m_s (дөрөвний нэг)", u: "кг", min: 200, max: 550, step: 10, v: 350 },
      { k: "mu", n: "Пүршгүй масс m_u", u: "кг", min: 25, max: 65, step: 1, v: 40 },
      { k: "ks", n: "Пүршний хөшүүн чанар k_s (дугуйн түвшинд)", u: "Н/мм", min: 12, max: 60, step: 1, v: 25 },
      { k: "damp", n: "Амортизатор", opts: Object.entries(DAMP).map(([k, o]) => [k, o.n]), v: "std" },
      { k: "pt", n: "Дугуйн даралт", u: "бар", min: 1.4, max: 3.2, step: 0.1, v: 2.3 },
      { k: "geo", n: "Түдгэлзүүлэлтийн төрөл", opts: [["mac", "MacPherson"], ["sla", "Давхар хөндлөн хөшүүрэг (SLA)"]], v: "mac" },
      { k: "fx", n: "Өдөөлтийн давтамж (тогтмол)", u: "Гц", min: 0.5, max: 25, step: 0.1, v: 1.3 },
      { k: "amp", n: "Тавцангийн далайц", u: "мм", min: 1, max: 8, step: 0.5, v: 3 },
      { k: "road", n: "Замын анги (ISO 8608)", opts: Object.entries(RCLS).map(([k, o]) => [k, o.n]), v: "C" },
      { k: "cv", n: "График", opts: [["eus", "EuSAMA: F_min/F_ст — f"], ["tr", "Дамжуулалт |z/z_r| — f"], ["fv", "Амортизатор F–v"], ["fs", "Амортизатор F–s гогцоо"], ["carpet", "Тав тух — барьцалдалт (хивс)"], ["cam", "Камбер — дугуйн шилжилт"]], v: "eus" },
    ],
    actions: [{ k: "sweep", n: "EuSAMA шүүрдэлт (25 → 2 Гц)", pri: true, icon: "play" }, { k: "run", n: "Тогтмол давтамжаар доргиох", icon: "wave" }, { k: "rec", n: "Дамжуулалтыг бүртгэх", icon: "rec" }, { k: "dyno", n: "Динамометр: F–v шинж", icon: "gauge" }, { k: "fault", n: "Сорьц амортизатор тавих", icon: "wrench" }, { k: "chk", n: "Дүгнэх", icon: "check" }],
    chart: { x: "f, Гц", y: "F_min / F_ст, %", type: "both", series: [{ n: "Барьцалдалт" }] },
    cols: ["Сорил", "f / v", "|z_s/z_r|", "|z_u/z_r|", "F_min/F_ст, %", "F_сунг / F_шах, Н", "Үнэлгээ"],
    view: { pos: [4.6, 7.2, 16.5], target: [0.2, 3.4, 0] },
    reset() {
      seed = newSeed(); rn = rng(seed); fault = null; DM = dmp(); S = { zs: 0, vs: 0, zu: 0, vu: 0, ph: 0, t: 0, f: 0, Fc: Fst(), zr: 0 }; mode = "idle"; sw = null; bins = new Array(52).fill(999); eus = null; meas = null; trace.fill(Fst()); trI = 0; tk = 0; recPts = []; dy = null; dyRes = null; Object.assign(KV, KO()); bdK = "";
      dBody.material.color.copy(X.col((DAMP[P.damp] || DAMP.std).col)); X.act("sweep", { on: false }); X.act("run", { on: false }); X.act("dyno", { on: false }); X.act("fault", { n: "Сорьц амортизатор тавих", on: false }); setChart(); X.result(null); place(); placeDyno(0);
    },
    onParam(k) {
      DM = dmp(); if (k === "damp") { dBody.material.color.copy(X.col((DAMP[P.damp] || DAMP.std).col)); dyRes = null; }
      if (k === "fx" || k === "amp") meas = null; if (["ms", "ks", "damp", "pt", "mu"].includes(k)) { meas = null; X.step(0); }
      if (k === "geo" || k === "cv" || ["ms", "ks", "damp", "pt", "mu", "road"].includes(k)) setChart(); if (k === "cv" && P.cv === "carpet") X.step(4); if (k === "geo") { Object.assign(KV, KO()); X.step(4); }
    },
    onAction(k) {
      if (k === "sweep") { if (mode === "sweep") { mode = "idle"; X.act("sweep", { on: false }); return; } startSweep(); }
      else if (k === "run") { if (mode === "run") { mode = "idle"; X.act("run", { on: false }); return; } mode = "run"; meas = null; X.act("run", { on: true }); X.act("sweep", { on: false }); }
      else if (k === "rec") steadyRec();
      else if (k === "dyno") startDyno();
      else if (k === "fault") { if (fault) { fault = null; X.act("fault", { n: "Сорьц амортизатор тавих", on: false }); X.note("Нэрлэсэн амортизатор буцааж тавив"); }
        else { const d = 0.3 + 0.5 * rn(); fault = { d }; X.act("fault", { n: "Сорьцыг авах", on: true }); X.note("Төлөв нь тодорхойгүй сорьц амортизатор тавив — EuSAMA ба динамометрээр оношилно уу"); }
        DM = dmp(); dyRes = null; eus = null; setChart(); }
      else if (k === "chk") {
        const z = zeta(), r0 = rms(ceq(), ks()), cc = 2 * Math.sqrt(ks() * ms()); let best = null; for (let q = 0.1; q <= 0.901; q += 0.02) { const r = rms(q * cc, ks()), J = r.a / 1.0 + r.F / 25; if (!best || J < best.J) best = { q, J, r }; }
        X.result(`<b>Загвар:</b> f<sub>их бие</sub> = ${nf(fBody(), 2)} Гц, f<sub>дугуй</sub> = ${nf(fWheel(), 1)} Гц, ζ = ${nf(z, 2)} ${z < 0.2 ? "(сул сааруулалт)" : z > 0.5 ? "(хатуу)" : "✓"}, k<sub>t</sub> = ${nf(kt() / 1000, 0)} кН/м, F<sub>ст</sub> = ${nf(Fst(), 0)} Н.<br>` +
          `<b>EuSAMA:</b> ${eus ? `${nf(eus.v, 0)} % (${cls(eus.v)}), f<sub>рез</sub> = ${nf(eus.f, 1)} Гц` : "хэмжээгүй"}${fault ? ` — сорьцын бодит элэгдэл ${nf(fault.d * 100, 0)} %${fault.d > 0.55 ? ", хий холилдсон" : ""}` : ""}.<br>` +
          `<b>Динамометр:</b> ${dyRes ? dyRes.peaks.map((p) => `${p.v}: ${nf(p.Fr, 0)}/${nf(p.Fc, 0)} Н`).join("; ") + ` (сунгалт/шахалт харьцаа ${nf(dyRes.peaks[2].Fr / Math.max(1, dyRes.peaks[2].Fc), 1)})` : "хэмжээгүй"}.<br>` +
          `<b>Тав тух–барьцалдалт (${(RCLS[P.road] || RCLS.C).n.split(" — ")[0]}, 72 км/ц):</b> σ(a) = ${nf(r0.a, 2)} м/с², σ(F)/F<sub>ст</sub> = ${nf(r0.F, 1)} %; тэнцвэртэй сонголт ζ ≈ ${nf(best.q, 2)} (σ(a) ${nf(best.r.a, 2)}, σ(F) ${nf(best.r.F, 1)} %).<br>` +
          `<b>Камбер (±50 мм):</b> MacPherson ${nf(kinSolve("mac", 0.05).cam - kinSolve("mac", -0.05).cam, 2)}°, давхар хөшүүрэг ${nf(kinSolve("sla", 0.05).cam - kinSolve("sla", -0.05).cam, 2)}°.`);
        X.step(5);
      }
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05);
      if (mode === "sweep") { const n = Math.round(st / DT);
        for (let i = 0; i < n; i++) { const t = sw.t, f = t < 1.5 ? 25 : 25 * Math.exp(-(t - 1.5) / 3.96); S.f = f; step(+P.amp / 1000, f); sw.t += DT; if (t > 0.6) { const b = Math.min(51, Math.floor(f / 0.5)); bins[b] = Math.min(bins[b], S.Fc / Fst() * 100); } if (f < 2) { endSweep(); break; } }
        if (I._gp(dt) && P.cv === "eus") X.plotSet(0, bins.map((b, i) => [i * 0.5 + 0.25, b]).filter((p) => p[1] < 900 && p[0] >= 2)); }
      else if (mode === "run") { const n = Math.round(st / DT), A = +P.amp / 1000, f = +P.fx; S.f = f; meas ??= { t: 0, zsM: -1, zsm: 1, zuM: -1, zum: 1, Fm: 1e9 };
        for (let i = 0; i < n; i++) { step(A, f); meas.t += DT; if (meas.t > 2 / f + 0.5) { meas.zsM = Math.max(meas.zsM, S.zs); meas.zsm = Math.min(meas.zsm, S.zs); meas.zuM = Math.max(meas.zuM, S.zu); meas.zum = Math.min(meas.zum, S.zu); meas.Fm = Math.min(meas.Fm, S.Fc); } } }
      else if (Math.abs(S.vs) + Math.abs(S.vu) + Math.abs(S.zs) + Math.abs(S.zu) > 1e-8) { const n = Math.round(st / DT); for (let i = 0; i < n; i++) step(0, 1); S.zr = 0; }
      place();
      if (dy) { dy.t += st; const w = Math.max(VDA[dy.i] / 0.05, 4); placeDyno(w * dy.t); if (dy.t * w > TAU) { dy.i++; dy.t = 0; if (dy.i >= VDA.length) { dy = null; X.act("dyno", { on: false }); placeDyno(0); } } }
      if (I._g(dt)) { drawBoard(); setS(scr, [`F_c ${nf(S.Fc, 0)} Н`, `γ ${nf(kinSolve(P.geo, clamp(S.zu - S.zs, -0.09, 0.09)).cam, 2)}°`]); const p = dy && dyRes ? dyRes.peaks[dy.i] : null; setS(dScr, p ? [`v ${p.v} м/с`, `F ${nf(p.Fr, 0)}/${nf(p.Fc, 0)} Н`] : ["VDA", "бэлэн"]); }
    },
    _g: gate(8), _gp: gate(4),
    read() {
      return [["Хувийн давтамж: их бие / дугуй", `${nf(fBody(), 2)} / ${nf(fWheel(), 1)}`, "Гц"], ["Сааруулалт ζ", fault ? "сорьц (тодорхойгүй)" : nf(zeta(), 2)], ["Дугуйн хөшүүн чанар k_t", nf(kt() / 1000, 0), "кН/м"], ["Статик ачаалал F_ст", nf(Fst(), 0), "Н"],
        ["Контактын хүч F_c", nf(S.Fc, 0), "Н"], ["Их биеийн шилжилт z_s", nf(S.zs * 1000, 2), "мм"], ["Дугуйн шилжилт z_u", nf(S.zu * 1000, 2), "мм"], ["Тавцан f", mode === "idle" ? "—" : nf(S.f, 2), "Гц"],
        ["EuSAMA", eus ? `${nf(eus.v, 0)} % (${cls(eus.v)})` : "—"], ["Камбер γ (одоо)", nf(kinSolve(P.geo, clamp(S.zu - S.zs, -0.09, 0.09)).cam, 2), "°"], ["Хэмжсэн дамжуулалтын цэг", recPts.length]];
    },
    busy: () => mode !== "idle" || !!dy,
    snap: () => ({ seed, fd: fault ? fault.d : 0, eus, recPts, dyOn: !!dyRes }),
    load(s) { if (!s) return; seed = s.seed >>> 0 || seed; rn = rng(seed); fault = s.fd > 0 ? { d: clamp(+s.fd, 0, 0.95) } : null; DM = dmp(); eus = s.eus && Number.isFinite(+s.eus.v) ? { v: +s.eus.v, f: +s.eus.f || 0 } : null; recPts = Array.isArray(s.recPts) ? s.recPts.filter((q) => Array.isArray(q) && Number.isFinite(+q[0]) && Number.isFinite(+q[1])).slice(0, 60).map((q) => [+q[0], +q[1]]) : []; dyRes = s.dyOn ? dynoCalc() : null; dy = null; mode = "idle"; setChart(); },
    dispose() { owned.forEach((m) => m.dispose()); barGeo.dispose(); spG.dispose(); },
  };
  shadow(body); shadow(dyG); return I;
};

/* ======================= dyn — жолоодлогын динамик: ханалттай дугуйн хоёр дугуйт загвар, тогтсон тойрог (ISO 4138), ISO 3888-1/-2, ESC ======================= */
const SURF = {
  dry: { n: "Хуурай асфальт (μ ≈ 1.0)", mu: 1.0, c: "#3a3f46", l: "#f8fafc" },
  wet: { n: "Нойтон асфальт (μ ≈ 0.7)", mu: 0.7, c: "#23282e", l: "#e2e8f0" },
  snow: { n: "Нягтарсан цас (μ ≈ 0.3)", mu: 0.3, c: "#d9e1e8", l: "#2563eb" },
  ice: { n: "Мөс (μ ≈ 0.12)", mu: 0.12, c: "#bfd9ea", l: "#1d4ed8" },
};
// туршилтын машин (суудлын, FR): m, L, t, жолооны харьцаа i_s, урд тэнхлэгийн өнхрөлтийн хөшүүн чанарын хувь λ, f_эсэргүүцэл, C_d·A
const VD = { m: 1500, L: CAR.L, t: CAR.tf, w: CAR.W, is: 16, lam: 0.55, fr: 0.012, cda: 0.30 * 2.2 };
// маневрын зам (м): x — урагш, y — зүүн тийш. lanes [эхлэл, урт, төв y, өргөн]; tr — эгнээ хоорондын косинус шилжилт [x1, x2, y1, y2].
// ISO 3888-ийн хэмжээсийг хялбаршуулсан (сургалтын утга); x0, zc — диорама дээрх байрлал (дм)
function course(man) {
  const b = VD.w, w1 = 1.1 * b + 0.25;
  if (man === "circ") return { circ: true, R: 30, n: "Тойрог R = 30 м", x0: 0, zc: 0 };
  if (man === "lc2") { const w3 = b + 1, w5 = Math.max(3, 1.3 * b + 0.25), y3 = w1 / 2 + 1 + w3 / 2, y5 = -w1 / 2 + w5 / 2;
    return { n: "ISO 3888-2", x0: -4.4, zc: 1.1, xs: -25, xe: 80, end: 61, coast: true, lanes: [[0, 12, 0, w1], [25.5, 11, y3, w3], [49, 12, y5, w5]], tr: [[11.5, 29, 0, y3 + 0.3], [34.5, 52, y3 + 0.3, y5 - 0.25]] }; }
  const w3 = 1.2 * b + 0.25, w5 = 1.3 * b + 0.25, y3 = 3.5, y5 = -w1 / 2 + w5 / 2;
  return { n: "ISO 3888-1", x0: -5.8, zc: 1.1, xs: -15, xe: 132, end: 125, coast: false, lanes: [[0, 15, 0, w1], [45, 25, y3, w3], [95, 30, y5, w5]], tr: [[14, 47.5, 0.05, y3 - 0.1], [69, 97.5, y3 - 0.1, y5 + 0.15]] };
}
// жолоочийн зам: эгнээний нөөц өргөнийг ашиглаж, эгнээ рүү 3 м орсон циклоид шилжилт (муруйлт тасралтгүй): y, y', y''
function pathY(C, x, o) {
  let y = C.tr[1][3], d1 = 0, d2 = 0;
  for (const [xa, xb, ya, yb] of C.tr) {
    if (x < xa) { y = ya; break; }
    if (x <= xb) { const L0 = xb - xa, u = (x - xa) / L0, A = yb - ya; y = ya + A * (u - Math.sin(TAU * u) / TAU); d1 = A * (1 - Math.cos(TAU * u)) / L0; d2 = A * TAU * Math.sin(TAU * u) / (L0 * L0); break; }
    y = yb;
  }
  if (o) { o[0] = d1; o[1] = d2; } return y;
}
// зам → цэгүүд (ds ≈ 0.5 м): x, y, чиглэл h, муруйлт k
function buildPath(C) {
  const X = [], Y = [], H = [], Kp = [], o = [0, 0];
  if (C.circ) { const n = Math.ceil(TAU * C.R / 0.5); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i / n * TAU; X.push(C.R * Math.cos(a)); Y.push(C.R * Math.sin(a)); H.push(a + Math.PI / 2); Kp.push(1 / C.R); } }
  else for (let x = C.xs - 5; x <= C.xe + 40; x += 0.5) { X.push(x); Y.push(pathY(C, x, o)); H.push(Math.atan(o[0])); Kp.push(o[1] / Math.pow(1 + o[0] * o[0], 1.5)); }
  return { x: Float64Array.from(X), y: Float64Array.from(Y), h: Float64Array.from(H), k: Float64Array.from(Kp), n: X.length, ds: C.circ ? TAU * C.R / X.length : 0.5, loop: !!C.circ };
}
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// хялбаршуулсан «Magic Formula»: B·C·D = C_α (ачаалалд ∝ F_z^0.8), D = μ·F_z·(1 − 0.1·(F_z/F_z0 − 1)) — ачааллын мэдрэмж
const tyreF = (al, Fz, C0, Fz0, mu) => {
  if (!(Fz > 1)) return 0; const q = Fz / Fz0, D = mu * Fz * (1 - 0.1 * (q - 1)), B = C0 * Math.pow(q, 0.8) / (1.4 * Math.max(D, 1)), x = B * al;
  return D * Math.sin(1.4 * Math.atan(x + 0.3 * (x - Math.atan(x))));
};
// dynSim — хоёр дугуйт загвар (дугуй тус бүрийн ачаалал, ESC-ийн дифференциал тоормос), жолооч (урьдчилсан муруйлт + Stanley), Δt = 2 мс
function dynSim() {
  const V = {}, FZ = new Float64Array(4), FB = new Float64Array(4), TG = new Float64Array(4), AL = new Float64Array(4), UT = new Float64Array(4), XW = new Float64Array(4), YW = new Float64Array(4);
  let p = null, C = null, PT = null;
  function setPar(o) {
    const m = o.m, L = o.L, b = o.wf * L, a = L - b;
    p = Object.assign({}, o, { a, b, Iz: m * a * b * 0.95, Fzf0: m * GV * b / L / 2, Fzr0: m * GV * a / L / 2, K: m / L * (b / o.Cf - a / o.Cr) }); p.Kref = clamp(p.K, 0.0008, 0.005);
    XW[0] = XW[1] = a; XW[2] = XW[3] = -b; YW[0] = YW[2] = o.t / 2; YW[1] = YW[3] = -o.t / 2; return p;
  }
  function near(fx, fy, full) {
    const n = PT.n; let bi = V.idx, best = Infinity;
    for (let k = full ? 0 : -8, e = full ? n - 1 : 60; k <= e; k++) { let j = full ? k : V.idx + k; if (PT.loop) j = ((j % n) + n) % n; else if (j < 0 || j >= n) continue; const dx = PT.x[j] - fx, dy = PT.y[j] - fy, d2 = dx * dx + dy * dy; if (d2 < best) { best = d2; bi = j; } }
    V.idx = bi;
  }
  function start(c, path, v) {
    C = c; PT = path; FB.fill(0);
    Object.assign(V, { x: 0, y: 0, psi: 0, vx: v, vy: 0, r: 0, d: 0, axf: 0, ayf: 0, ay: 0, idx: 0, ey: 0, rref: 0, beta: 0, t: 0, s: 0, lift: 0, wl: 0, esc: false, escT: 0, vT: v, coast: false, bad: false });
    if (c.circ) { V.y = -c.R; V.r = v / c.R; V.d = (p.L + p.K * v * v) / c.R; V.ayf = v * v / c.R; V.vy = v * (p.b - p.m * p.a * v * v / (p.L * p.Cr)) / c.R; } else { V.x = c.xs; V.y = pathY(c, c.xs); }
    near(V.x + p.a, V.y, true);
  }
  function driver(h) {
    const c = Math.cos(V.psi), s = Math.sin(V.psi), fx = V.x + p.a * c, fy = V.y + p.a * s; near(fx, fy, false);
    const n = PT.n, i0 = V.idx, vx = Math.max(V.vx, 1); let j = i0 + Math.round(0.1 * vx / PT.ds); j = PT.loop ? j % n : Math.min(n - 1, j);
    V.ey = -(fx - PT.x[i0]) * Math.sin(PT.h[i0]) + (fy - PT.y[i0]) * Math.cos(PT.h[i0]);
    const dc = clamp((p.L + p.Kref * vx * vx) * PT.k[j] + wrapA(PT.h[i0] - V.psi) + Math.atan(-8 * V.ey / (vx + 2)), -0.6, 0.6);
    V.d += clamp(dc - V.d, -0.75 * h, 0.75 * h); // жолооч: дугуйн эргэлтийн хурд ≤ 43°/с (хүрд ≈ 690°/с)
  }
  function step(h) {
    driver(h);
    const vx = Math.max(V.vx, 1), mu = p.mu, m = p.m;
    // босоо ачаалал: уртааш ба хажуугийн шилжилт (λ — урд тэнхлэгийн хувь), өргөгдсөн дугуйн ачааллыг нөгөө талд нь
    const dX = m * V.axf * p.h / p.L, ff = p.Fzf0 - dX / 2, fr = p.Fzr0 + dX / 2, dYf = p.lam * m * V.ayf * p.h / p.t, dYr = (1 - p.lam) * m * V.ayf * p.h / p.t;
    FZ[0] = ff - dYf; FZ[1] = ff + dYf; FZ[2] = fr - dYr; FZ[3] = fr + dYr; V.wl = 0;
    for (let i = 0; i < 4; i += 2) { if (FZ[i] < 0) { FZ[i + 1] += FZ[i]; FZ[i] = 0; V.wl++; } if (FZ[i + 1] < 0) { FZ[i] += FZ[i + 1]; FZ[i + 1] = 0; V.wl++; } }
    V.lift = (FZ[0] + FZ[2] < 1 || FZ[1] + FZ[3] < 1) ? V.lift + h : 0;
    // ESC: r_ref = v·δ/(L + K_ref·v²), |r_ref| ≤ 0.85μg/v; хэт эргэлт → гадна урд, дутуу эргэлт → дотор хойд дугуй
    const lim = 0.85 * mu * GV / vx; V.rref = clamp(vx * V.d / (p.L + p.Kref * vx * vx), -lim, lim);
    const e = V.r - V.rref; V.beta = Math.atan2(V.vy, vx); TG.fill(0); let on = false;
    if (p.esc && V.vx > 5) {
      let ex = Math.abs(e) - (0.035 + 0.1 * Math.abs(V.rref)), s = -Math.sign(e), over = Math.abs(V.r) > Math.abs(V.rref);
      const eb = (Math.abs(V.beta) - 5 * D2R) * 4; if (V.beta * V.r < 0 && eb > ex) { ex = eb; s = -Math.sign(V.r); over = true; }
      let w = ex > 0 ? (over ? (s > 0 ? 0 : 1) : (s > 0 ? 2 : 3)) : -1;
      const er = (Math.abs(V.ayf) / (GV * p.t / (2 * p.h)) - 0.8) * 3; // хөмрөлтөөс сэргийлэх (RSC): a_y > 0.8·SSF·g → гадна урд дугуй
      if (er > ex && er > 0) { ex = er; w = V.ayf > 0 ? 1 : 0; }
      if (w >= 0) { on = true; TG[w] = Math.min(10 * ex * p.Iz / (p.t / 2), 0.85 * mu * FZ[w]); }
    }
    for (let i = 0; i < 4; i++) FB[i] += (TG[i] - FB[i]) * Math.min(1, h / 0.07);
    V.esc = on; if (on) V.escT += h;
    // хөтлөх хүч (хойд), хурд барих; ISO 3888-2-т орсны дараа хийг сулална
    const res = m * GV * p.fr + 0.6 * p.cda * vx * vx; if (C.coast && V.x >= 0) V.coast = true;
    let Fd = V.coast ? -0.03 * m * GV : clamp(m * 1.2 * (V.vT - V.vx) + res, -0.1 * m * GV, 0.3 * m * GV); if (on) Fd = Math.min(Fd, 0);
    let FX = -res, FY = 0, MZ = 0; const cd = Math.cos(V.d), sd = Math.sin(V.d);
    for (let i = 0; i < 4; i++) {
      const f = i < 2, vxw = vx - YW[i] * V.r, vyw = V.vy + XW[i] * V.r, al = (f ? V.d : 0) - Math.atan2(vyw, Math.max(1, vxw)), D = mu * FZ[i];
      const fx = clamp(-FB[i] + (f ? 0 : Fd / 2), -0.95 * D, 0.95 * D), fy = tyreF(al, FZ[i], (f ? p.Cf : p.Cr) / 2, f ? p.Fzf0 : p.Fzr0, mu) * Math.sqrt(Math.max(0, 1 - (D > 1 ? (fx / D) ** 2 : 1)));
      AL[i] = al; UT[i] = D > 1 ? Math.min(1.2, Math.hypot(fx, fy) / D) : 0;
      const bx = f ? fx * cd - fy * sd : fx, by = f ? fx * sd + fy * cd : fy; FX += bx; FY += by; MZ += XW[i] * by - YW[i] * bx;
    }
    const ax = FX / m, ay = FY / m;
    V.vx = Math.max(0, V.vx + (ax + V.r * V.vy) * h); V.vy += (ay - V.r * vx) * h; V.r += MZ / p.Iz * h; V.psi += V.r * h;
    const c = Math.cos(V.psi), s = Math.sin(V.psi); V.x += (V.vx * c - V.vy * s) * h; V.y += (V.vx * s + V.vy * c) * h;
    const k = Math.min(1, h / 0.05); V.axf += (ax - V.axf) * k; V.ayf += (ay - V.ayf) * k; V.ay = ay; V.t += h; V.s += V.vx * h;
    if (!Number.isFinite(V.x + V.y + V.vx + V.vy + V.r + V.psi)) { V.bad = true; V.vx = V.vy = V.r = 0; V.x = fin(V.x); V.y = fin(V.y); V.psi = fin(V.psi); }
  }
  return { V, FZ, FB, AL, UT, XW, YW, setPar, start, step, get p() { return p; } };
}
// конус мөргөлт: машины тэгш өнцөгт ул мөр (урд/хойд илүүдэл, өргөн) + конусын суурь 0.15 м
function coneHit(V, p, q) {
  const dx = q.x - V.x, dy = q.y - V.y; if (dx * dx + dy * dy > 30) return false;
  const c = Math.cos(V.psi), s = Math.sin(V.psi), lx = dx * c + dy * s, ly = -dx * s + dy * c;
  return lx < p.a + CAR.oF + 0.15 && lx > -(p.b + CAR.oR + 0.15) && Math.abs(ly) < VD.w / 2 + 0.15;
}
MM.dyn = (X) => {
  const P = X.p, S = 0.1, YB = 0.06, owned = [], sim = dynSim(), V = sim.V, WMAP = [1, 0, 3, 2], LN = 1500;
  const om = (c, o) => { const m = own(X, c, o); owned.push(m); return m; };
  let CRS = course(P.man || "lc1"), PATH = buildPath(CRS), CN = [], run = false, res = null, hits = 0, mx = { ay: 0, b: 0, dh: 0 }, v0 = 0, circ = [], settle = 0, acc = null, markS = 0, logT = 0, tip = 0, tipS = 0, best = {}, lastRow = "";
  const LG = { n: 0 }; ["t", "x", "y", "r", "rr", "ay", "b", "d"].forEach((k) => (LG[k] = new Float32Array(LN)));
  const tx = (x) => CRS.x0 + x * S, tz = (y) => CRS.zc - y * S;
  const par = () => ({ m: VD.m, L: VD.L, t: VD.t, lam: VD.lam, fr: VD.fr, cda: VD.cda, wf: +P.wf / 100, h: +P.h, Cf: +P.cf * 1000, Cr: +P.cr * 1000, mu: (SURF[P.surf] || SURF.dry).mu, esc: !!P.esc });
  const Kdeg = () => sim.p.K * GV * R2D, ssf = () => VD.t / (2 * +P.h);

  /* ---- 3D: туршилтын талбайн диорама 1:100 (1 дм = 10 м), машин, конус (InstancedMesh), дугуйн ул мөр, телеметр ---- */
  const [cv, c2] = canvas(1560, 700), tex = ctex(cv), sideM = X.mat("#3f5235", { r: 0.9 });
  const pad = new T.Mesh(new T.BoxGeometry(15.6, YB, 7.0), [sideM, sideM, om("#ffffff", { r: 0.92, map: tex }), sideM, sideM, sideM]); pad.position.y = YB / 2; pad.receiveShadow = true; X.g.add(pad);
  X.tag(pad, "Туршилтын талбайн диорама 1:100 — зам, эгнээ, тойргийн хэмжээс бодит (1 дм = 10 м)");
  function paintPad() {
    const sf = SURF[P.surf] || SURF.dry, W = 1560, H = 700, k = W / 15.6, px = (x) => (tx(x) + 7.8) * k, py = (y) => (tz(y) + 3.5) * k, r = rng(91);
    c2.fillStyle = "#4b7a3a"; c2.fillRect(0, 0, W, H); c2.fillStyle = sf.c; rr(c2, 16, 16, W - 32, H - 32, 28); c2.fill();
    for (let i = 0; i < 3000; i++) { c2.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)"; c2.fillRect(16 + r() * (W - 32), 16 + r() * (H - 32), 2 + r() * 3, 2 + r() * 3); }
    c2.strokeStyle = sf.l; c2.lineWidth = 2;
    if (CRS.circ) {
      const cx = px(0), cy = py(0); [CRS.R - 1.8, CRS.R + 1.8].forEach((R) => { c2.beginPath(); c2.arc(cx, cy, R * S * k, 0, TAU); c2.stroke(); });
      c2.setLineDash([10, 10]); c2.beginPath(); c2.arc(cx, cy, CRS.R * S * k, 0, TAU); c2.stroke(); c2.setLineDash([]);
      txt(c2, "Тогтсон тойрог R = 30 м", cx, cy - 20, { f: F(30, 800), c: sf.l, a: "center" }); txt(c2, "(ISO 4138, тогтмол радиусын арга)", cx, cy + 22, { f: F(22, 700), c: sf.l, a: "center" });
    } else {
      for (const [xa, len, yc, w] of CRS.lanes) c2.strokeRect(px(xa), py(yc + w / 2), len * S * k, w * S * k);
      c2.lineWidth = 4; [[0, "ЭХЛЭЛ"], [CRS.end, "ТӨГСГӨЛ"]].forEach(([x, s]) => { c2.beginPath(); c2.moveTo(px(x), py(-2.2)); c2.lineTo(px(x), py(6.2)); c2.stroke(); txt(c2, s, px(x), py(-3.4), { f: F(22, 800), c: sf.l, a: "center" }); });
      txt(c2, CRS.n === "ISO 3888-2" ? "ISO 3888-2 — саад тойрох (орсны дараа хийг сулална)" : "ISO 3888-1 — хос эгнээ солих", px(CRS.xs + 1), py(-6.5), { f: F(26, 800), c: sf.l });
      txt(c2, "1:100 · 10 м", px(CRS.xs + 1), py(9), { f: F(20, 700), c: sf.l }); c2.lineWidth = 4; c2.beginPath(); c2.moveTo(px(CRS.xs + 1), py(11)); c2.lineTo(px(CRS.xs + 11), py(11)); c2.stroke();
    }
    tex.needsUpdate = true;
  }
  // конус (2 дахин томсгосон харагдац): улбар шар + цагаан тууз — оройн өнгө
  const coneG = new T.ConeGeometry(0.03, 0.1, 12, 10, false); coneG.translate(0, 0.05, 0);
  { const pos = coneG.attributes.position, col = new Float32Array(pos.count * 3); for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), w = y > 0.045 && y < 0.072; col[i * 3] = 1; col[i * 3 + 1] = w ? 1 : 0.3; col[i * 3 + 2] = w ? 1 : 0.03; } coneG.setAttribute("color", new T.BufferAttribute(col, 3)); }
  const NC = 130, cones = new T.InstancedMesh(coneG, om("#ffffff", { vc: true, r: 0.55 }), NC); X.g.add(cones); X.tag(cones, "Конус (ISO 3888, 2 дахин томсгож харуулсан) — мөргөсөн бол туршилт хүчингүй");
  const M4 = new T.Matrix4(), Q4 = new T.Quaternion(), E4 = new T.Euler(), V4 = new T.Vector3(), S4 = new T.Vector3(1, 1, 1), CW = new T.Color(1, 1, 1), CRd = new T.Color(1, 0.4, 0.4);
  for (let i = 0; i < NC; i++) cones.setColorAt(i, CW); // instanceColor-ийн буфер count-оор үүсдэг тул эхлээд бүгдийг өнгөлөөд дараа нь count-ыг бууруулна
  cones.count = 0;
  function coneSet(i) { const q = CN[i]; V4.set(tx(q.x), YB + (q.hit ? 0.03 : 0), tz(q.y)); E4.set(q.hit ? 1.45 : 0, q.ang, 0, "YXZ"); Q4.setFromEuler(E4); M4.compose(V4, Q4, S4); cones.setMatrixAt(i, M4); cones.setColorAt(i, q.hit ? CRd : CW); }
  function layCones() {
    CN = [];
    if (CRS.circ) for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; for (const R of [CRS.R - 2.2, CRS.R + 2.2]) CN.push({ x: R * Math.cos(a), y: R * Math.sin(a), hit: 0, ang: 0 }); }
    else for (const [xa, len, yc, w] of CRS.lanes) { const n = Math.max(3, Math.round(len / 3) + 1); for (let i = 0; i < n; i++) { const x = xa + i * len / (n - 1); CN.push({ x, y: yc + w / 2 + 0.1, hit: 0, ang: 0, s: 1 }, { x, y: yc - w / 2 - 0.1, hit: 0, ang: 0, s: -1 }); } }
    cones.count = Math.min(NC, CN.length); for (let i = 0; i < cones.count; i++) coneSet(i); cones.instanceMatrix.needsUpdate = true; cones.instanceColor.needsUpdate = true;
  }
  // машин (1:100) — ХТ дээр төвтэй; ESC-ийн тоормосолж буй дугуйн заагч
  const veh = new T.Group(); X.g.add(veh); veh.scale.setScalar(S); const tipG = new T.Group(); veh.add(tipG);
  const car = carModel(X, { color: "#1d4ed8" }); tipG.add(car.g); shadow(car.g); X.tag(car.shell.children[0], "Туршилтын машин: m = 1500 кг, L = 2.70 м, t = 1.56 м, жолооны харьцаа 16");
  const indG = new T.SphereGeometry(0.24, 12, 8), escInd = car.wheels.map((w) => { const m = new T.Mesh(indG, om("#f59e0b", { e: "#f59e0b", ei: 0.9 })); m.position.set(w.g.position.x, 1.75, w.g.position.z * 1.08); m.visible = false; car.g.add(m); return m; });
  const halo = new T.Mesh(new T.RingGeometry(2.9, 3.3, 40), om("#22d3ee", { e: "#22d3ee", ei: 0.6, op: 0.6 })); halo.rotation.x = -Math.PI / 2; halo.position.y = 0.05; veh.add(halo); X.tag(halo, "Машины байрлалын тэмдэг (бүдүүвч)");
  const anchor = new T.Object3D(); anchor.position.y = 2.6; veh.add(anchor); const lbl = X.label("", anchor); lbl.show(false);
  // дугуйн ул мөр — хойд 2 дугуй, урьдчилан нөөцөлсөн BufferGeometry (өнгө — дугуйн барьцалдалтын ашиглалт)
  const NM = 1400, marks = [0, 1].map(() => {
    const g = new T.BufferGeometry(), pos = new Float32Array(NM * 3), col = new Float32Array(NM * 3); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("color", new T.BufferAttribute(col, 3)); g.setDrawRange(0, 0);
    const m = new T.LineBasicMaterial({ vertexColors: true }); owned.push(m); const l = new T.Line(g, m); l.frustumCulled = false; X.g.add(l); return { g, pos, col, n: 0 };
  });
  function addMarks() {
    const c = Math.cos(V.psi), s = Math.sin(V.psi), xw = -sim.p.b;
    marks.forEach((mk, k) => {
      if (mk.n >= NM) return; const i = 2 + k, yw = k ? -VD.t / 2 : VD.t / 2, gx = V.x + xw * c - yw * s, gy = V.y + xw * s + yw * c, u = clamp((sim.UT[i] - 0.35) / 0.6, 0, 1), j = mk.n * 3;
      mk.pos[j] = tx(gx); mk.pos[j + 1] = YB + 0.002; mk.pos[j + 2] = tz(gy);
      if (sim.FB[i] > 300) { mk.col[j] = 0.75; mk.col[j + 1] = 0.12; mk.col[j + 2] = 0.08; } else { const g = 0.6 - 0.52 * u; mk.col[j] = mk.col[j + 1] = mk.col[j + 2] = g; }
      mk.n++; mk.g.setDrawRange(0, mk.n); mk.g.attributes.position.needsUpdate = true; mk.g.attributes.color.needsUpdate = true;
    });
  }
  const clearMarks = () => marks.forEach((mk) => { mk.n = 0; mk.g.setDrawRange(0, 0); });
  let refL = null;
  function buildRef() {
    if (refL) kill(refL); const pts = [];
    for (let j = 0; j < PATH.n; j += 2) { const x3 = tx(PATH.x[j]); if (Math.abs(x3) < 7.7) pts.push(new T.Vector3(x3, YB + 0.003, tz(PATH.y[j]))); }
    if (PATH.loop && pts.length) pts.push(pts[0].clone());
    refL = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineDashedMaterial({ color: X.col("#facc15"), dashSize: 0.06, gapSize: 0.05 })); refL.computeLineDistances(); X.g.add(refL);
  }
  const tb = board(X, 3.6, 1.8, { y: 0.3, px: 800 }); X.add(tb.g, 5.4, YB, -2.75); X.tag(tb.scr.mesh, "Телеметр: IMU (a_y, r), оптик мэдрэгч (β), жолооны хүрдний өнцөг, ESC-ийн төлөв");
  function drawTel() {
    const key = [nf(V.vx * 3.6, 1), nf(V.ay / GV, 2), nf(V.r, 2), nf(V.rref, 2), nf(V.beta * R2D, 1), nf(V.d * R2D * VD.is, 0), hits, V.esc, V.wl, P.esc, P.surf, CRS.n, res].join("|"); if (tb._k === key) return; tb._k = key;
    tb.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); txt(c, `${CRS.n} · ${(SURF[P.surf] || SURF.dry).n}`, 20, 30, { f: F(24, 800), c: "#e2e8f0" });
      [["v", `${nf(V.vx * 3.6, 1)} км/ц`], ["a_y", `${nf(V.ay / GV, 2)} g`], ["r", `${nf(V.r, 2)} (${nf(V.rref, 2)}) рад/с`], ["β", `${nf(V.beta * R2D, 1)}°`], ["δ_H", `${nf(V.d * R2D * VD.is, 0)}°`], ["Конус", String(hits)]].forEach(([a, b], i) => {
        const x = 20 + (i % 2) * 395, y = 92 + Math.floor(i / 2) * 64; txt(c, a, x, y, { f: F(22, 700), c: "#94a3b8" }); txt(c, b, x + 80, y, { f: F(26, 800), c: "#f8fafc" }); });
      c.fillStyle = !P.esc ? "#475569" : V.esc ? "#d97706" : "#166534"; rr(c, 20, H - 76, 300, 54, 12); c.fill();
      txt(c, !P.esc ? "ESC унтраалттай" : V.esc ? "ESC тоормосолж байна" : "ESC бэлэн", 170, H - 49, { f: F(22, 800), c: "#ffffff", a: "center" });
      if (V.wl || res) { c.fillStyle = V.wl ? "#b91c1c" : /✓/.test(res) ? "#166534" : "#7f1d1d"; rr(c, 340, H - 76, 440, 54, 12); c.fill(); txt(c, V.wl ? `Дугуй өргөгдлөө (${V.wl})` : res, 560, H - 49, { f: F(22, 800), c: "#ffffff", a: "center" }); }
    });
  }

  /* ---- туршилтын явц ---- */
  function placeCar(st) {
    const p = sim.p; veh.position.set(tx(V.x), YB, tz(V.y)); veh.rotation.y = V.psi;
    tipG.position.set(0, 0, tipS * VD.t / 2); car.g.position.set(p.a, 0, -tipS * VD.t / 2); tipG.rotation.x = tipS * tip;
    car.shell.rotation.x = clamp(V.ayf / GV * 4 * D2R * (+P.h / 0.55) * 2, -0.3, 0.3); // өнхрөлтийн градиент ≈ 4°/g (×2 харагдац)
    car.wheels[0].g.rotation.y = car.wheels[1].g.rotation.y = V.d;
    const da = V.vx * st / CAR.rw; car.wheels.forEach((w, i) => { w.spin.rotation.z -= w.side * da; escInd[i].visible = sim.FB[WMAP[i]] > 150; });
  }
  function resetCar() { sim.setPar(par()); sim.start(CRS, PATH, +P.v / 3.6); tip = 0; tipS = 0; placeCar(0); }
  function startRun() {
    sim.setPar(par()); sim.start(CRS, PATH, +P.v / 3.6); run = true; res = null; hits = 0; v0 = +P.v; mx = { ay: 0, b: 0, dh: 0 }; LG.n = 0; logT = 0; markS = 0; tip = 0; tipS = 0; settle = 0; acc = null;
    CN.forEach((q) => { q.hit = 0; q.ang = 0; }); layCones(); clearMarks(); X.act("run", { on: true, n: "Зогсоох" }); lbl.show(false); setChart(); X.step(CRS.circ ? 0 : 3);
  }
  function stopRun() { run = false; X.act("run", { on: false, n: "Туршилт эхлүүлэх" }); }
  const escTxt = () => (P.esc ? (V.escT > 0.05 ? `асаалттай (${nf(V.escT, 1)} с ажилласан)` : "асаалттай") : "унтраалттай");
  function finish(r, ok) {
    res = r; if (!CRS.circ) {
      X.row([CRS.n, String(v0), nf(mx.ay, 2), nf(mx.b, 1), String(Math.round(mx.dh)), String(hits), escTxt(), r]);
      if (ok) { const k = `${P.man}|${P.esc ? 1 : 0}|${P.surf}`; best[k] = Math.max(best[k] || 0, v0); }
      X.step(P.esc ? 3 : 4);
    } else X.row(["Тойрог R 30 м", String(Math.round(V.vx * 3.6)), nf(Math.abs(V.ay) / GV, 2), nf(V.beta * R2D, 1), String(Math.round(V.d * R2D * VD.is)), "—", escTxt(), r]);
    lbl.set(r); lbl.show(true); X.note(r, !ok);
  }
  function post(h) {
    mx.ay = Math.max(mx.ay, Math.abs(V.ay) / GV); mx.b = Math.max(mx.b, Math.abs(V.beta) * R2D); mx.dh = Math.max(mx.dh, Math.abs(V.d) * R2D * VD.is);
    logT += h; if (logT >= 0.05 && LG.n < LN) { logT = 0; const i = LG.n++; LG.t[i] = V.t; LG.x[i] = V.x; LG.y[i] = V.y; LG.r[i] = V.r; LG.rr[i] = V.rref; LG.ay[i] = V.ay / GV; LG.b[i] = V.beta * R2D; LG.d[i] = V.d * R2D; }
    if (V.s - markS >= 0.35) { markS = V.s; addMarks(); }
    if (CRS.circ) { // ISO 4138: тогтворжсоны (4 с) дараа 1 с дундажлана
      settle += h; if (settle > 4 && acc !== "done") { acc = acc || { n: 0, ay: 0, dh: 0, b: 0, v: 0 }; acc.n++; acc.ay += V.ay / GV; acc.dh += V.d * R2D * VD.is; acc.b += V.beta * R2D; acc.v += V.vx * 3.6;
        if (acc.n >= 500) { const q = { v: acc.v / acc.n, ay: acc.ay / acc.n, dh: acc.dh / acc.n, b: acc.b / acc.n }; circ.push([q.ay, q.dh]); circ.sort((a, b) => a[0] - b[0]); acc = "done";
          const ack = VD.is * VD.L / CRS.R * R2D, Km = circ.length > 1 ? (circ[circ.length - 1][1] - circ[0][1]) / Math.max(0.02, circ[circ.length - 1][0] - circ[0][0]) / VD.is : (q.dh - ack) / Math.max(0.02, q.ay) / VD.is;
          X.row(["Тойрог R 30 м", String(Math.round(q.v)), nf(q.ay, 2), nf(q.b, 1), String(Math.round(q.dh)), "—", escTxt(), `K ≈ ${nf(Km, 2)}°/g`]); X.step(1); if (P.cv === "circ") setChart(); } }
    }
  }
  const end = (r, ok) => { stopRun(); if (!res || CRS.circ) finish(r, ok); };
  function checkEnd() {
    if (V.bad) { end("Тооцоо тогтворгүй — дахин эхлүүлнэ үү", false); return; }
    if (V.lift > 0.15 && !tipS) { tipS = V.ayf > 0 ? 1 : -1; end(`Хөмөрсөн ✗ (a_y > SSF = ${nf(ssf(), 2)})`, false); X.step(5); return; }
    if (Math.abs(V.beta) > 35 * D2R) { end("Эргэж гулссан ✗", false); return; }
    if (Math.abs(V.ey) > (CRS.circ ? 4 : 6)) { end(CRS.circ ? "Тойрогт багтахгүй — хязгаар ✗" : "Замаас гарсан ✗", false); return; }
    if (!CRS.circ) {
      if (!res && V.x > CRS.end + 3) finish(hits ? `Конус унагасан (${hits}) ✗` : "Тэнцсэн ✓", !hits);
      if (V.x > CRS.xe - 2 || Math.abs(tx(V.x)) > 7.6) stopRun();
      else if (V.vx < 2) { stopRun(); if (!res) finish("Зогссон — хурд хангалтгүй", false); }
    }
  }

  /* ---- графикууд ---- */
  const dec = (k1, k2, sc = 1) => { const n = LG.n, st = Math.max(1, Math.ceil(n / 500)), o = []; for (let i = 0; i < n; i += st) o.push([+LG[k1][i].toFixed(3), +(LG[k2][i] * sc).toFixed(4)]); return o; };
  function liveChart() {
    const cv = P.cv || "path";
    if (cv === "path") X.plotSet(1, dec("x", "y")); else if (cv === "yaw") { X.plotSet(0, dec("t", "r")); X.plotSet(1, dec("t", "rr")); }
    else if (cv === "lat") X.plotSet(0, dec("t", "ay")); else if (cv === "beta") { X.plotSet(0, dec("t", "b")); X.plotSet(1, dec("t", "d")); }
    else if (cv === "tyre") { const p = sim.p; let ff = 0, fr = 0; for (let i = 0; i < 4; i++) { const f = tyreF(sim.AL[i], sim.FZ[i], (i < 2 ? p.Cf : p.Cr) / 2, i < 2 ? p.Fzf0 : p.Fzr0, p.mu) / 1000; if (i < 2) ff += f; else fr += f; }
      X.plotSet(2, [[Math.abs((sim.AL[0] + sim.AL[1]) / 2) * R2D, Math.abs(ff)]]); X.plotSet(3, [[Math.abs((sim.AL[2] + sim.AL[3]) / 2) * R2D, Math.abs(fr)]]); }
  }
  function setChart() {
    X.plotClear(); const cv = P.cv || "path", p = sim.p;
    if (cv === "path") {
      X.chartCfg({ x: "x, м", y: "y, м (зүүн +)", type: "line", fit: false, series: [{ n: "Жолоочийн зам", c: "#ca8a04" }, { n: "Машин (ХТ)", c: "#2563eb" }, { n: "Конусын хил", c: "#f97316" }, { n: "Конусын хил ", c: "#f97316" }], xr: CRS.circ ? [-40, 40] : [CRS.xs, CRS.end + 15], yr: CRS.circ ? [-40, 40] : [-3, 7], lines: [] });
      const ref = []; for (let j = 0; j < PATH.n; j += Math.max(1, Math.ceil(PATH.n / 400))) if (CRS.circ || (PATH.x[j] >= CRS.xs && PATH.x[j] <= CRS.end + 15)) ref.push([+PATH.x[j].toFixed(2), +PATH.y[j].toFixed(3)]); if (CRS.circ) ref.push(ref[0]); X.plotSet(0, ref);
      const L1 = [], R1 = []; if (CRS.circ) { CN.forEach((q, i) => (i % 2 ? R1 : L1).push([+q.x.toFixed(2), +q.y.toFixed(2)])); L1.push(L1[0]); R1.push(R1[0]); } else CN.forEach((q) => (q.s > 0 ? L1 : R1).push([q.x, +q.y.toFixed(3)]));
      X.plotSet(2, L1); X.plotSet(3, R1); X.plotSet(1, dec("x", "y"));
    } else if (cv === "yaw") { X.chartCfg({ x: "t, с", y: "r, рад/с", type: "line", fit: false, series: [{ n: "r (хэмжсэн)", c: "#2563eb" }, { n: "r_ref (ESC-ийн лавлагаа)", c: "#dc2626" }], xr: null, yr: null, lines: [] }); liveChart(); }
    else if (cv === "lat") { X.chartCfg({ x: "t, с", y: "a_y, g", type: "line", fit: false, series: [{ n: "a_y", c: "#2563eb" }], xr: null, yr: null, lines: [{ y: p.mu, n: "μ", c: "#16a34a" }, { y: ssf(), n: "SSF = t/(2h)", c: "#dc2626" }, { y: -p.mu, c: "#16a34a" }] }); liveChart(); }
    else if (cv === "beta") { X.chartCfg({ x: "t, с", y: "°", type: "line", fit: false, series: [{ n: "β — гулсалтын өнцөг", c: "#7c3aed" }, { n: "δ — дугуйн эргэлт", c: "#0891b2" }], xr: null, yr: null, lines: [] }); liveChart(); }
    else if (cv === "circ") {
      X.chartCfg({ x: "a_y, g", y: "δ_H, °", type: "both", fit: false, series: [{ n: "Хэмжилт (ISO 4138)", c: "#dc2626" }, { n: "Шугаман загвар δ_H = i_s(L/R + K·a_y)", c: "#64748b" }], xr: [0, 1.05], yr: null, lines: [{ y: VD.is * VD.L / 30 * R2D, n: "Аккерман", c: "#94a3b8" }] });
      X.plotSet(0, circ.map((q) => [+q[0].toFixed(3), +q[1].toFixed(1)])); const th = []; for (let a = 0; a <= Math.min(1, p.mu) + 1e-9; a += 0.05) th.push([+a.toFixed(2), +(VD.is * R2D * (VD.L / 30 + p.K * GV * a)).toFixed(1)]); X.plotSet(1, th);
    } else {
      X.chartCfg({ x: "|α|, °", y: "|F_y|, кН (тэнхлэг)", type: "line", fit: false, series: [{ n: "Урд тэнхлэг", c: "#2563eb" }, { n: "Хойд тэнхлэг", c: "#dc2626" }, { n: "Урд — одоо", c: "#1e3a8a" }, { n: "Хойд — одоо", c: "#7f1d1d" }], xr: [0, 12], yr: null, lines: [] });
      const a = [], b = []; for (let d = 0; d <= 12.001; d += 0.25) { const al = d * D2R; a.push([d, +(2 * tyreF(al, p.Fzf0, p.Cf / 2, p.Fzf0, p.mu) / 1000).toFixed(3)]); b.push([d, +(2 * tyreF(al, p.Fzr0, p.Cr / 2, p.Fzr0, p.mu) / 1000).toFixed(3)]); }
      X.plotSet(0, a); X.plotSet(1, b); liveChart();
    }
  }
  function setCourse() {
    CRS = course(P.man || "lc1"); PATH = buildPath(CRS); stopRun(); res = null; hits = 0; layCones(); buildRef(); paintPad(); clearMarks(); LG.n = 0; lbl.show(false); resetCar(); setChart();
  }

  const I = {
    title: "Жолоодлогын динамик: ханалттай дугуйн хоёр дугуйт загвар, тогтсон тойрог (ISO 4138), эгнээ солих ISO 3888, ESC ба хөмрөх босго",
    goal: "Туршилтын талбайн диорама дээр машины <b>дутуу/хэт эргэлтийн градиент K</b>-г тогтсон тойргийн аргаар (ISO 4138) хэмжиж K = (m/L)(b/C<sub>f</sub> − a/C<sub>r</sub>) томьёотой харьцуулах; <b>ISO 3888-1</b> хос эгнээ солих, <b>ISO 3888-2</b> саад тойрох тестээр конус унагахгүй хамгийн их хурдыг олох; хазайлтын хурд r, гулсалтын өнцөг β-г ажиглаж <b>ESC</b>-ийн дифференциал тоормосны нөлөөг үнэлэх; ХТ-ийн өндрөөр <b>хөмрөх босго SSF = t/(2h)</b>-ийг шалгах.",
    kit: ["Туршилтын талбайн диорама 1:100: тойрог R = 30 м, ISO 3888-1/-2 конусан зам (конус 2 дахин томсгосон)", "Туршилтын машин: m = 1500 кг, L = 2.70 м, t = 1.56 м, жолооны харьцаа i_s = 16", "Инерцийн хэмжилтийн төхөөрөмж (IMU) + GNSS: a_y, r, байрлал; оптик хурд/гулсалтын мэдрэгч (β)", "Жолооны хүрдний өнцөг ба моментын мэдрэгч", "ESC-ийн удирдлагын блок (асаах/унтраах), дугуй тус бүрийн тоормосны даралт", "Хуурай/нойтон асфальт, цас, мөсөн гадаргуу"],
    theory: "<p><b>Хоёр дугуйт (bicycle) загвар:</b> m(v̇<sub>y</sub> + v<sub>x</sub>r) = F<sub>yf</sub>cos δ + F<sub>yr</sub>, I<sub>z</sub>ṙ = aF<sub>yf</sub>cos δ − bF<sub>yr</sub> + M<sub>ESC</sub>; α<sub>f</sub> = δ − (v<sub>y</sub> + ar)/v<sub>x</sub>, α<sub>r</sub> = −(v<sub>y</sub> − br)/v<sub>x</sub>. Энд дугуй тус бүрийн ачааллыг тооцно: уртааш шилжилт m·a<sub>x</sub>·h/L, хажуугийн ΔF<sub>z</sub> = m·a<sub>y</sub>·h/t (урд тэнхлэгт λ = 0.55 хувь). Δt = 2 мс.</p>" +
      "<p><b>Дугуйн загвар</b> («Magic Formula»-ийн хялбаршуулсан хэлбэр): F<sub>y</sub> = D·sin(C·arctan(Bα − E(Bα − arctan Bα))), D = μF<sub>z</sub>(1 − 0.1(F<sub>z</sub>/F<sub>z0</sub> − 1)) — ачааллын мэдрэмж, B·C·D = C<sub>α</sub>. Хажуугийн ачааллын шилжилт тэнхлэгийн нийт хүчийг бууруулдаг тул λ их байх нь дутуу эргэлтийг нэмнэ. Тоормосны хүч F<sub>x</sub> хажуугийн нөөцийг √(1 − (F<sub>x</sub>/μF<sub>z</sub>)²) болгоно (үрэлтийн эллипс).</p>" +
      "<p><b>Дутуу эргэлтийн градиент:</b> δ = L/R + K·a<sub>y</sub>, K = (m/L)(b/C<sub>f</sub> − a/C<sub>r</sub>). K &gt; 0 — дутуу эргэлт (характеристик хурд v<sub>ch</sub> = √(L/K)), K &lt; 0 — хэт эргэлт (критик хурд v<sub>кр</sub> = √(−L/K)-ээс дээш тогтворгүй). ISO 4138-ийн тогтмол радиусын аргаар хурдыг шатлан нэмж δ<sub>H</sub>–a<sub>y</sub> муруйн налуугаас K-г олно (δ<sub>H</sub> = i<sub>s</sub>·δ).</p>" +
      "<p><b>ISO 3888-1</b> (хос эгнээ солих, 125 м; эгнээний өргөн 1.1b + 0.25, 1.2b + 0.25, 1.3b + 0.25 м; шилжилт 3.5 м) ба <b>ISO 3888-2</b> (саад тойрох, 61 м; орсны дараа хийг сулална) — хэмжээсийг хялбаршуулсан, жолооч загварын замыг (урьдчилсан муруйлт + Stanley хянагч, хүрдний хурд ≤ 690°/с) — сургалтын утга. Конус унагавал туршилт хүчингүй.</p>" +
      "<p><b>ESC:</b> r<sub>ref</sub> = v·δ/(L + K<sub>ref</sub>v²), |r<sub>ref</sub>| ≤ 0.85μg/v. Хэт эргэлтэд (|r| &gt; |r<sub>ref</sub>| эсвэл |β| &gt; 5°) гадна урд, дутуу эргэлтэд дотор хойд дугуйг тоормосолж M<sub>z</sub> = F<sub>b</sub>·t/2 момент үүсгэж, хөдөлгүүрийн моментыг бууруулна; a<sub>y</sub> &gt; 0.8·SSF·g үед гадна урд дугуйг тоормослох нь хөмрөлтөөс сэргийлнэ (RSC). Шаардлага: UN R140, FMVSS 126 (sine with dwell туршилт).</p>" +
      "<p><b>Хөмрөх босго:</b> хатуу биеийн загварт дотор талын хоёр дугуй a<sub>y</sub>/g = t/(2h) (SSF) үед өргөгдөнө. SSF &lt; μ бол машин гулсахаас өмнө хөмрөх эрсдэлтэй (өндөр ХТ-тэй жийп); түдгэлзүүлэлтийн өнхрөлт босгыг бодит байдалд ~10 % бууруулна.</p>",
    safety: "Бодит туршилтыг зөвхөн хаалттай талбайд, мэргэшсэн жолоочтой, аюулгүйн бүс, дуулга, өндөр ХТ-тэй машинд хөмрөлтөөс хамгаалах туслах дугуй (outrigger) суурилуулж хийнэ. ESC-г унтраасан туршилтыг бага хурдаас эхэлж 5 км/ц-аар нэмнэ. Мөргөсөн конусыг байранд нь тавьж, туршилтыг давтана. Нойтон, мөсөн гадаргуу дээр хурдыг бууруулна.",
    steps: ["Тогтсон тойрогт (R = 30 м) 20–30 км/ц-аас эхлэн хурдыг 5 км/ц-аар нэмж δ_H–a_y цэгүүдийг бүртгэнэ", "Хэмжсэн K-г K = (m/L)(b/C_f − a/C_r)-тай харьцуулна; C_f, C_r, ХТ-ийн байрлалаар дутуу/хэт эргэлт болгож үзнэ", "Дугуйн шинж F_y(α)-аас урд, хойд тэнхлэгийн ханалтыг харьцуулна", "ISO 3888-1/-2 тестийг ESC асаалттай хурдыг нэмж давтан, конус унагахгүй хамгийн их хурдыг олно", "ESC унтраалттай ижил тестийг хийж r, β-г харьцуулна; гулгамтгай гадаргуу дээр давтана", "ХТ-ийн өндрийг (жийп) нэмж хөмрөх босго SSF-ийг шалгаж дүгнэнэ"],
    params: [
      { k: "man", n: "Маневр", opts: [["lc1", "Хос эгнээ солих (ISO 3888-1)"], ["lc2", "Саад тойрох (ISO 3888-2)"], ["circ", "Тогтсон тойрог R = 30 м (ISO 4138)"]], v: "lc1" },
      { k: "v", n: "Орох хурд", u: "км/ц", min: 20, max: 130, step: 1, v: 70 },
      { k: "wf", n: "Урд тэнхлэгийн ачаалал (ХТ-ийн байрлал)", u: "%", min: 40, max: 65, step: 1, v: 58 },
      { k: "h", n: "ХТ-ийн өндөр h", u: "м", min: 0.40, max: 1.10, step: 0.01, v: 0.55 },
      { k: "cf", n: "Урд тэнхлэгийн хажуугийн хөшүүн чанар C_f", u: "кН/рад", min: 60, max: 220, step: 5, v: 140 },
      { k: "cr", n: "Хойд тэнхлэгийн хажуугийн хөшүүн чанар C_r", u: "кН/рад", min: 60, max: 220, step: 5, v: 160 },
      { k: "surf", n: "Замын гадаргуу", opts: Object.entries(SURF).map(([k, o]) => [k, o.n]), v: "dry" },
      { k: "esc", n: "ESC (тогтворжилтын систем) асаалттай", bool: true, v: true },
      { k: "cam", n: "Камер машиныг дагах", bool: true, v: false },
      { k: "cv", n: "График", opts: [["path", "Зам: y — x"], ["yaw", "Хазайлтын хурд r, r_ref — t"], ["lat", "Хажуугийн хурдатгал a_y — t"], ["beta", "Гулсалтын өнцөг β, δ — t"], ["circ", "Тойрог: δ_H — a_y (ISO 4138)"], ["tyre", "Дугуйн шинж F_y — α"]], v: "path" },
    ],
    actions: [{ k: "run", n: "Туршилт эхлүүлэх", pri: true, icon: "play" }, { k: "faster", n: "+5 км/ц ба давтах", icon: "plus" }, { k: "chk", n: "Дүгнэх", icon: "check" }],
    chart: { x: "x, м", y: "y, м", type: "line", series: [{ n: "Зам" }] },
    cols: ["Маневр", "v, км/ц", "a_y max, g", "β max, °", "δ_H max, °", "Конус", "ESC", "Дүгнэлт"],
    view: { pos: [0.2, 12.6, 12.2], target: [0, 0, 0.4] },
    reset() { best = {}; circ = []; setCourse(); X.result(null); },
    onParam(k) {
      if (k === "man") { const dv = { lc1: 70, lc2: 50, circ: 30 }[P.man]; if (dv) X.setParam("v", dv); setCourse(); X.step(P.man === "circ" ? 0 : 3); return; }
      if (k === "surf") paintPad();
      if (["wf", "h", "cf", "cr", "surf", "esc"].includes(k)) { sim.setPar(par()); if (!run) resetCar(); if (["wf", "cf", "cr"].includes(k)) X.step(1); if (k === "h") X.step(5); if (k === "esc") X.step(4); }
      if (k === "v") { if (run && CRS.circ) { V.vT = +P.v / 3.6; settle = 0; acc = null; } else if (!run) resetCar(); }
      if (k === "cam" && !P.cam) X.view(I.view.pos, I.view.target);
      if (k === "cv" || ["wf", "h", "cf", "cr", "surf"].includes(k)) setChart(); if (k === "cv" && P.cv === "tyre") X.step(2);
    },
    onAction(k) {
      if (k === "run") { if (run) { stopRun(); return; } startRun(); }
      else if (k === "faster") { X.setParam("v", Math.min(130, +P.v + 5)); if (run && CRS.circ) { V.vT = +P.v / 3.6; settle = 0; acc = null; } else startRun(); }
      else if (k === "chk") {
        const p = sim.p, K = Kdeg(), vch = p.K > 0 ? Math.sqrt(p.L / p.K) * 3.6 : Math.sqrt(-p.L / p.K) * 3.6, s = ssf();
        const Km = circ.length > 1 ? (circ[circ.length - 1][1] - circ[0][1]) / Math.max(0.02, circ[circ.length - 1][0] - circ[0][0]) / VD.is : null;
        const bl = Object.entries(best).map(([key, v]) => { const [m, e, sf] = key.split("|"); return `${m === "lc1" ? "ISO 3888-1" : "ISO 3888-2"}, ESC ${e === "1" ? "асаалттай" : "унтраалттай"}, ${(SURF[sf] || SURF.dry).n.split(" (")[0].toLowerCase()}: ${v} км/ц`; });
        X.result(`<b>Загвар:</b> a = ${nf(p.a, 2)} м, b = ${nf(p.b, 2)} м, I<sub>z</sub> = ${nf(p.Iz, 0)} кг·м²; K = ${nf(K, 2)}°/g (хүрдэнд ${nf(K * VD.is, 1)}°/g) — ${K > 0.05 ? `дутуу эргэлт, v<sub>ch</sub> = ${nf(vch, 0)} км/ц` : K < -0.05 ? `<b>хэт эргэлт</b>, v<sub>кр</sub> = ${nf(vch, 0)} км/ц-ээс дээш тогтворгүй` : "саармаг"}.<br>` +
          `<b>Тойрог (ISO 4138):</b> ${Km != null ? `хэмжсэн K ≈ ${nf(Km, 2)}°/g (${circ.length} цэг; шугаман загвараас ялгаа — дугуйн ханалт, ачааллын шилжилт)` : "хамгийн багадаа 2 хурдаар хэмжинэ үү"}.<br>` +
          `<b>Эгнээ солих:</b> ${bl.length ? bl.join("; ") : "тэнцсэн туршилт алга"}.<br>` +
          `<b>Хөмрөх босго:</b> SSF = t/(2h) = ${nf(s, 2)} ${s < p.mu ? `&lt; μ = ${nf(p.mu, 2)} — гулсахаас өмнө хөмрөх эрсдэлтэй ✗` : `≥ μ = ${nf(p.mu, 2)} — эхлээд гулсана ✓`}.`);
        X.step(5);
      }
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05);
      if (run) {
        const n = Math.max(1, Math.round(st / 0.002)); for (let i = 0; i < n; i++) { sim.step(0.002); post(0.002); }
        for (let i = 0; i < cones.count; i++) { const q = CN[i]; if (!q.hit && coneHit(V, sim.p, q)) { q.hit = 1; q.ang = Math.atan2(Math.cos(V.psi), -Math.sin(V.psi)); hits++; coneSet(i); cones.instanceMatrix.needsUpdate = true; cones.instanceColor.needsUpdate = true; } }
        checkEnd(); if (I._gc(dt)) liveChart();
      }
      if (tipS && tip < 1.4) tip = Math.min(1.4, tip + st * (0.6 + tip * 2.5));
      placeCar(run ? st : 0);
      if (P.cam) X.look([veh.position.x, 0.15, veh.position.z], 3.0);
      if (I._g(dt)) drawTel();
    },
    _g: gate(8), _gc: gate(3),
    read() {
      const p = sim.p, K = Kdeg();
      return [["Хурд v", nf(V.vx * 3.6, 1), "км/ц"], ["Хажуугийн хурдатгал a_y", nf(V.ay / GV, 2), "g"], ["Хазайлтын хурд r / r_ref", `${nf(V.r, 3)} / ${nf(V.rref, 3)}`, "рад/с"], ["Гулсалтын өнцөг β", nf(V.beta * R2D, 1), "°"],
        ["Жолооны хүрд δ_H", nf(V.d * R2D * VD.is, 0), "°"], ["Дутуу эргэлтийн градиент K", nf(K, 2), "°/g"], [p.K >= 0 ? "Характеристик хурд v_ch" : "Критик хурд v_кр", nf(Math.sqrt(p.L / Math.max(1e-6, Math.abs(p.K))) * 3.6, 0), "км/ц"],
        ["Хөмрөх босго SSF = t/(2h)", nf(ssf(), 2)], ["Гадаргуу μ", nf(p.mu, 2)], ["ESC", P.esc ? (V.esc ? "тоормосолж байна" : "бэлэн") : "унтраалттай"], ["Мөргөсөн конус", hits]];
    },
    busy: () => run,
    snap: () => ({ best, circ }),
    load(s) {
      if (!s) return; best = {}; if (s.best && typeof s.best === "object") for (const [k, v] of Object.entries(s.best)) if (/^lc[12]\|[01]\|\w+$/.test(k) && Number.isFinite(+v)) best[k] = +v;
      circ = Array.isArray(s.circ) ? s.circ.filter((q) => Array.isArray(q) && Number.isFinite(+q[0]) && Number.isFinite(+q[1])).slice(0, 40).map((q) => [+q[0], +q[1]]) : []; setChart();
    },
    dispose() { owned.forEach((m) => m.dispose()); coneG.dispose(); indG.dispose(); marks.forEach((mk) => mk.g.dispose()); if (refL) kill(refL); tex.dispose(); },
  };
  return I;
};

L.sim("veh", (X, mode, sub) => (MM[mode] || MM.body)(X, sub));
})();
