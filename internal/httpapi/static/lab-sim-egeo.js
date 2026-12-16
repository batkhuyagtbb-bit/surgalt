/* surgalt.mn — лабораторийн хөдөлгүүр «egeo»: инженер геологи, геотехник (их сургуулийн инженер геологи / геотехникийн хөтөлбөр).
   phase   — хөрсний физик шинж: зүсэх цагираг, хатаах арга, пикнометр, фазын харьцаа (e, n, S_r), e_max/e_min → D_r (ГОСТ 5180, 25100)
   triax   — гурван тэнхлэгийн шахалт UU / CU / CD: ханаалт (B), нягтруулалт (t₁₀₀), зүсэлт, Морын тойрог, p′–q / s′–t зам, A_f
   spt     — стандарт нэвтрэлтийн туршилт: 3 × 150 мм цохилт, N₆₀, (N₁)₆₀, D_r, φ′, c_u, q_a (Мейерхоф), шингэрэлтийн FS (Youd 2001)
   wall    — тулах хана: элсэн савны тайван / идэвхтэй / идэвхгүй даралт, Ранкин, Кулон, Мононобе–Окабе, хөмрөх / гулсах / даац
   seep    — шүүрэлт: Лапласын тэгшитгэлийг SOR-оор (≈ 120 × 60), урсгалын тор, q, өргөх даралт, гарах градиент, хөөрөлт, Лэйн
   frost   — хөлдөлт: Стефан / Берггрен, 1D энтальпийн FD загвар, хүйтний овойлтын үүр (SP), шүргэх овойлтын хүч, цэвдгийн гэсэлт
   section — инженер геологийн судалгаа: цооногийн байршил / гүн, цооногийн багана, зүсэлт, ИГЭ, норматив / тооцооны утга (ГОСТ 20522)
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; тавцангийн гадаргуу y = 0. Талбайн объектыг масштабтай загвараар үзүүлнэ.
   Хэмжилтийн шуугиан нь үрт (seed) псевдо-санамсаргүй — ижил үйлдэл ижил үр дүн өгнө. Кадр бүрд геометр, материал үүсгэхгүй. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, GW = 9.81, GAMW = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const lg = (v) => Math.log10(Math.max(v, 1e-12));
const r3 = (v) => +(+v).toFixed(3), r4 = (v) => +(+v).toFixed(4), r2 = (v) => +(+v).toFixed(2), r1 = (v) => +(+v).toFixed(1);
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false }); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null;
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

/* ---------- үрт псевдо-санамсаргүй тоо (хэмжилтийн шуугиан давтагдана) ---------- */
// mulberry32
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const hsh = (...a) => { let h = 2166136261 >>> 0; for (const v of a) { const s = String(v); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; h = Math.imul(h ^ 0x9e37, 2654435761) >>> 0; } return h; };
const gs = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
// SN(...түлхүүр) → стандарт хэвийн тархалттай тогтмол тоо
const SN = (...k) => gs(rng(hsh(...k)));
const UN = (...k) => rng(hsh(...k))();

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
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
  const X0 = x + l, Y0 = y + t, inv = !!o.inv;
  const sx = (v) => X0 + (v - xa) / (xb - xa) * pw, sy = inv ? (v) => Y0 + (v - ya) / (yb - ya) * ph : (v) => Y0 + ph - (v - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = "#e2e8f0"; c.font = F(fs, 600);
  const xt = o.xt || ticks(xa, xb, o.nx || 5), yt = o.yt || ticks(ya, yb, o.ny || 4);
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = "#475569"; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = "#475569"; c.fillText(String(v), xx, Y0 + ph + 4); }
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
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 6 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.9, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top", halo: "#ffffff" });
  }
  if (o.over) o.over(sx, sy, X0, Y0, pw, ph);
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
// хөрсний хээ (тогтмол псевдо-санамсаргүй): sand | clay | grav | silt | peat | fill | rock | ice
function soilPat(c, pat, x0, y0, x1, y1, seed, k = 1) {
  const R = rng(1234 + seed * 977), n = Math.min(1800, ((x1 - x0) * (y1 - y0) / (90 * k * k)) | 0);
  for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0);
    if (pat === "clay") { c.fillStyle = "rgba(40,30,20,.22)"; c.fillRect(x, y, 11 * k, 2 * k); }
    else if (pat === "silt") { c.fillStyle = "rgba(40,30,20,.22)"; c.fillRect(x, y, 6 * k, 1.6 * k); if (i % 3 === 0) c.fillRect(x + 8 * k, y, 1.8 * k, 1.8 * k); }
    else if (pat === "sand") { c.fillStyle = "rgba(70,50,25,.34)"; c.fillRect(x, y, 2.4 * k, 2.4 * k); }
    else if (pat === "grav") { if (i % 2) continue; c.strokeStyle = "rgba(55,45,35,.55)"; c.lineWidth = 1.5 * k; c.beginPath(); c.ellipse(x, y, (3 + R() * 5) * k, (2 + R() * 3) * k, R() * 3, 0, TAU); c.stroke(); }
    else if (pat === "peat") { c.strokeStyle = "rgba(20,12,5,.45)"; c.lineWidth = 1.2 * k; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - 0.5) * 12 * k, y + (R() - 0.5) * 5 * k); c.stroke(); }
    else if (pat === "rock") { if (i % 3) continue; c.strokeStyle = "rgba(30,30,40,.45)"; c.lineWidth = 1.3 * k; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10 * k, y + 4 * k); c.stroke(); }
    else if (pat === "ice") { if (i % 4) continue; c.fillStyle = "rgba(255,255,255,.55)"; c.fillRect(x, y, 9 * k, 1.5 * k); }
    else { c.fillStyle = R() > 0.5 ? "rgba(20,15,10,.35)" : "rgba(255,255,255,.16)"; c.fillRect(x, y, (3 + R() * 6) * k, (2 + R() * 4) * k); } }
}
// олон мөр бүхий тэмдэглэл (доод индекс «_x» → жижиг) — канвас дээр
function txs(c, parts, x, y, o = {}) { let cx = x; const fs = o.fs || 28; for (const [s, sb] of parts) { const f = F(sb ? fs * 0.68 : fs, o.w || 700); txt(c, s, cx, y + (sb ? fs * 0.28 : 0), { f, c: o.c, halo: o.halo, hw: o.hw }); cx += c.measureText(s).width; } }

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
// жижиг тэмдэглэлийн хуудас (суурьтай)
function plate(X, str, o = {}) {
  const g = new T.Group(), t = X.text(str, { w: o.w || 1.6, size: o.size || 54, color: o.color || "#0f172a", bg: o.bg || "#fef3c7" });
  const h = t.geometry.parameters.height, w = t.geometry.parameters.width;
  const bk = X.box(w + 0.08, h + 0.08, 0.04, o.frame || "#475569"); bk.position.set(0, 0.25, -0.03); g.add(bk);
  t.position.set(0, 0.25 + (h + 0.08) / 2, 0.0); g.add(t);
  const st = X.box(0.06, 0.25, 0.06, "#64748b"); st.position.set(0, 0, -0.03); g.add(st);
  const ft = X.box(0.5, 0.03, 0.3, "#475569"); ft.position.set(0, 0, -0.03); g.add(ft);
  return g;
}
// индикатор (цагны төрлийн): {g, set(утга)} — нүүр +z тийш
function dial(X, o = {}) {
  const r = o.r || 0.3, g = new T.Group(), rev = o.rev || 1, sl = o.stem ?? 0.35;
  const body = X.cyl(r, r, 0.13, o.body || "#dfe3e8", { m: 0.65, r: 0.3, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.065; g.add(body);
  const bez = new T.Mesh(new T.TorusGeometry(r * 0.97, 0.022, 8, 36), X.mat("#b8bfc8", { m: 0.85, r: 0.25 })); bez.position.z = 0.066; g.add(bez);
  const [cv, c] = canvas(256, 256);
  c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  for (let i = 0; i < 100; i++) { const a = i / 100 * TAU, l = i % 10 === 0 ? 22 : i % 5 === 0 ? 15 : 9; c.strokeStyle = "#111827"; c.lineWidth = i % 10 === 0 ? 3 : 1.6; c.beginPath(); c.moveTo(Math.sin(a) * 118, -Math.cos(a) * 118); c.lineTo(Math.sin(a) * (118 - l), -Math.cos(a) * (118 - l)); c.stroke(); }
  c.font = F(19, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; c.fillText(String(i * (o.step || 10)), Math.sin(a) * 82, -Math.cos(a) * 82); }
  c.font = F(15, 700); c.fillStyle = "#475569"; c.fillText(o.div || "0.01 мм", 0, 40);
  const face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.067; g.add(face);
  const ng = new T.BoxGeometry(0.014, r * 0.84, 0.006); ng.translate(0, r * 0.84 / 2 - r * 0.14, 0);
  const needle = new T.Mesh(ng, X.mat("#dc2626", { r: 0.4 })); needle.position.z = 0.074; g.add(needle);
  const hub = X.cyl(0.022, 0.022, 0.02, "#111827"); hub.rotation.x = Math.PI / 2; hub.position.z = 0.068; g.add(hub);
  if (sl > 0) { const stem = X.cyl(0.035, 0.035, sl, "#c7ccd4", { m: 0.85, r: 0.25 }); stem.position.y = -r - sl + 0.02; g.add(stem); }
  return { g, needle, set(v) { needle.rotation.z = -(fin(v) / rev) * TAU; } };
}
// хүч / даралтын сум: суурь нь y=0 дээр үзүүртэй, +y тийш сүүл (rotation-оор чиглүүлнэ)
function arrow(X, len, c = "#dc2626", r = 0.06) {
  const g = new T.Group(), m = X.mat(c, { r: 0.4 });
  const sh = new T.Mesh(new T.CylinderGeometry(r, r, 1, 12), m); sh.position.y = r * 6 + 0.5; g.add(sh);
  const hd = new T.Mesh(new T.ConeGeometry(r * 2.4, r * 6, 16), m); hd.rotation.x = Math.PI; hd.position.y = r * 3; g.add(hd);
  g.userData.sh = sh; g.userData.r = r; g.userData.len = len; sh.scale.y = Math.max(0.01, len); sh.position.y = r * 6 + len / 2;
  return g;
}
const arrowLen = (a, len) => { const r = a.userData.r, sh = a.userData.sh; len = Math.max(0.01, len); sh.scale.y = len; sh.position.y = r * 6 + len / 2; };
// өнгөт цилиндр «давхаргын багана» (тогтмол дээд нүүртэй), доод суурь y=0
const ring = (X, R, r, h, c, o) => { const sh = new T.Shape(); sh.absarc(0, 0, R, 0, TAU, false); const ho = new T.Path(); ho.absarc(0, 0, r, 0, TAU, true); sh.holes.push(ho); const g = new T.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 36 }); g.rotateX(-Math.PI / 2); return new T.Mesh(g, typeof c === "string" ? X.mat(c, o || {}) : c); };
// цэвэрхэн ширээ (лабораторийн нэмэлт тавцан)
function table(X, w, d, h, c = "#cbd5e1") { const g = new T.Group(); const top = X.rbox(w, 0.12, d, 0.04, c, { r: 0.6 }); top.position.y = h - 0.12; g.add(top); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const l = X.box(0.1, h - 0.12, 0.1, "#64748b", { m: 0.5 }); l.position.set(a * (w / 2 - 0.12), 0, b * (d / 2 - 0.12)); g.add(l); }); return g; }

/* ---------- геотехникийн жижиг томьёо ---------- */
const rhoW = (Tc) => 1 - ((Tc + 288.9414) / (508929.2 * (Tc + 68.12963))) * (Tc - 3.9863) ** 2; // усны нягт, г/см³
// Стьюдентийн t (хоёр талт биш, нэг талт) α = 0.85 / 0.95, ν = 1…40
const T85 = [1.96, 1.39, 1.25, 1.19, 1.16, 1.13, 1.12, 1.11, 1.10, 1.10, 1.09, 1.08, 1.08, 1.08, 1.07, 1.07, 1.07, 1.07, 1.07, 1.06, 1.06, 1.06, 1.06, 1.06, 1.06, 1.06, 1.06, 1.06, 1.06, 1.05];
const T95 = [6.31, 2.92, 2.35, 2.13, 2.01, 1.94, 1.89, 1.86, 1.83, 1.81, 1.80, 1.78, 1.77, 1.76, 1.75, 1.75, 1.74, 1.73, 1.73, 1.72, 1.72, 1.72, 1.71, 1.71, 1.71, 1.71, 1.70, 1.70, 1.70, 1.70];
const tA = (nu, a95) => { const A = a95 ? T95 : T85; return nu < 1 ? Infinity : A[Math.min(A.length - 1, nu - 1)]; };

const GE = {};

/* ======================= phase — хөрсний физик шинж, фазын харьцаа ======================= */
GE.phase = (X) => {
  // жинхэнэ төлөв (дундаж): ρ г/см³, w (нэгжийн бутархай), ρ_s, e_max/e_min (элсэнд), хатаах хугацааны тогтмол τ, ц
  const SO = {
    sand: { n: "Дунд ширхэгт элс (Туулын аллюви)", rho: 1.80, w: 0.090, rs: 2.66, emax: 0.82, emin: 0.48, tau: 0.9, c: "#cdb58a", pat: "sand", sand: true, kind: "sand" },
    sloam: { n: "Элсэнцэр", rho: 1.95, w: 0.140, rs: 2.70, tau: 1.6, c: "#b99c72", pat: "silt", kind: "sloam" },
    loess: { n: "Лёсс төст шавранцар (УБ, II дэнж)", rho: 1.58, w: 0.110, rs: 2.71, tau: 2.0, c: "#c8a46e", pat: "silt", kind: "loess" },
    clay: { n: "Шавар (хатуу пластик)", rho: 1.98, w: 0.280, rs: 2.74, tau: 3.4, c: "#8f7058", pat: "clay", kind: "clay" },
    peat: { n: "Хүлэр (дунд задралтай)", rho: 1.08, w: 3.00, rs: 1.65, tau: 5.0, c: "#4a3a2a", pat: "peat", kind: "peat" },
    unk: { n: "Үл мэдэгдэх дээж (№ 17)", unk: true },
  };
  const UNK = (() => { const base = ["sand", "sloam", "loess", "clay"][Math.floor(UN("egeo-phase-unk") * 4)], b = SO[base];
    return Object.assign({}, b, { n: SO.unk.n, rho: b.rho * (1 + 0.04 * SN("u-rho")), w: b.w * (1 + 0.12 * SN("u-w")), unk: true, base }); })();
  const soil = () => (X.p.soil === "unk" ? UNK : SO[X.p.soil] || SO.sand);
  const BLX = -5.6, BLZ = 0.6, BX = -2.6, BZ = 0.9, TRX = -0.2, TRZ = 1.8, OX = 1.9, OZ = -1.5, PX = 4.2, PZ = 0.75, DSX = 6.3, DSZ = -1.7, VX = 6.4, VZ = 1.35, CX = -3.6, CZ = -2.3;
  const steel = "#c3c9d1";
  const soilM = own(X, soil().c || "#a08060", { r: 0.92 });
  /* ---- 3D: хөрсний цул ба зүсэх цагираг ---- */
  const tray = X.add(X.box(2.3, 0.08, 2.0, "#94a3b8", { m: 0.4, r: 0.45 }), BLX, 0, BLZ);
  const [bcv, bc] = canvas(256, 256), btex = ctex(bcv), blockM = own(X, "#ffffff", { r: 0.95, map: btex });
  const block = X.add(X.box(1.6, 1.1, 1.5, blockM), BLX, 0.08, BLZ); X.tag(block, "Бүтэц алдагдаагүй хөрсний цул (монолит) — парафинаар битүүмжилж авчирсан");
  const holeM = own(X, "#2a1f15", { r: 1 });
  const holes = [0, 1, 2].map((i) => { const h = new T.Mesh(new T.CircleGeometry(1, 28), holeM); h.rotation.x = -Math.PI / 2; h.visible = false; X.add(h, BLX - 0.45 + i * 0.45, 1.185, BLZ - 0.2 + (i % 2) * 0.35); return h; });
  const rg = new T.Group(); X.add(rg, BLX + 1.4, 0.08, BLZ + 0.75);
  const ringM = ring(X, 0.27, 0.255, 0.5, steel, { m: 0.85, r: 0.25 }); rg.add(ringM);
  const coreM = new T.Mesh(new T.CylinderGeometry(0.252, 0.252, 0.5, 28), soilM); coreM.position.y = 0.25; coreM.visible = false; rg.add(coreM);
  const capR = ring(X, 0.29, 0.255, 0.05, "#9aa3ad", { m: 0.8, r: 0.3 }); capR.position.y = 0.5; rg.add(capR);
  X.tag(rg, "Зүсэх цагираг (ган, ирмэг нь хурцалсан; V = 50 / 100 см³) — хөрсөнд босоо дарж оруулна");
  const knife = new T.Group(); X.add(knife, BLX - 0.6, 0.12, BLZ + 1.0, 0.4);
  knife.add(X.box(0.9, 0.012, 0.12, "#d5dbe2", { m: 0.9, r: 0.2 })); const kh = X.box(0.42, 0.06, 0.1, "#3f2a17", { r: 0.7 }); kh.position.x = -0.62; knife.add(kh);
  X.tag(knife, "Хутга, утсан хөрөө — цагиргийн хоёр талын илүүдэл хөрсийг тэгшилнэ");
  /* ---- 3D: жин ---- */
  const bal = X.device({ w: 1.6, h: 0.42, d: 1.7, color: "#e9edf3", screen: { w: 1.1, h: 0.22, y: 0.24, bg: "#0b1a12", px: 280 } }); X.add(bal.g, BX, 0, BZ);
  const pan = X.add(X.cyl(0.55, 0.55, 0.035, "#d0d6dd", { m: 0.85, r: 0.25 }), BX, 0.47, BZ - 0.15);
  X.add(X.cyl(0.08, 0.08, 0.06, "#9aa3ad", { m: 0.6 }), BX, 0.42, BZ - 0.15);
  X.tag(bal.g, "Электрон жин (0.01 г), тэгшлэгчтэй");
  const PAN = [BX, 0.505, BZ - 0.15];
  /* ---- 3D: чийгийн бюкс, хатаах шүүгээ, эксикатор ---- */
  X.add(X.box(2.2, 0.06, 0.9, "#94a3b8", { m: 0.5, r: 0.4 }), TRX, 0, TRZ);
  const TP = [0, 1, 2].map((i) => [TRX - 0.7 + i * 0.7, 0.06, TRZ]);
  const tins = TP.map((p, i) => { const g = new T.Group(); g.add(X.cyl(0.26, 0.26, 0.22, "#cfd5dc", { m: 0.85, r: 0.25 })); const s = new T.Mesh(new T.CylinderGeometry(0.23, 0.23, 0.06, 20), soilM); s.position.y = 0.18; s.visible = false; g.add(s); g.userData.soil = s;
    const t = X.text(String(i + 1), { w: 0.2, size: 60, color: "#0f172a" }); t.position.set(0, 0.11, 0.265); g.add(t); X.add(g, ...p); return g; });
  X.tag(tins[0], "Бюкс (хөнгөн цагаан, таглаатай; массыг урьдчилан жигнэсэн)");
  const oven = new T.Group(); X.add(oven, OX, 0, OZ, -0.25);
  oven.add(X.rbox(2.3, 2.4, 2.0, 0.08, "#e7ebf0", { r: 0.5 }));
  const doorP = new T.Group(); doorP.position.set(-0.95, 0.25, 1.02); oven.add(doorP);
  const door = X.rbox(1.9, 1.8, 0.08, 0.04, "#d6dbe2", { r: 0.5 }); door.position.x = 0.95; doorP.add(door);
  const win = X.box(1.2, 1.0, 0.02, own(X, "#1f2937", { op: 0.72, r: 0.2 })); win.position.set(0.95, 0.42, 0.05); doorP.add(win);
  const ovGlow = X.box(1.7, 0.04, 1.4, own(X, "#7c2d12", { e: "#f97316", ei: 0.0 })); ovGlow.position.set(0, 0.3, 0.1); oven.add(ovGlow);
  const ovs = X.screen(0.8, 0.26, { px: 220, bg: "#111827", fg: "#fca5a5", init: "105 °C" }); ovs.mesh.position.set(-0.45, 2.18, 1.01); oven.add(ovs.mesh);
  X.tag(oven, "Хатаах шүүгээ 105 ± 2 °C — тогтмол жин хүртэл (элс ≥ 3 ц, шавар ≥ 5 ц, хүлэр 50 °C-т удаан)");
  const ds = new T.Group(); X.add(ds, DSX, 0, DSZ);
  ds.add(X.cyl(0.62, 0.55, 0.55, own(X, "#dbe7ee", { op: 0.55, r: 0.1 })));
  const dome = X.lathe([[0.001, 0.98], [0.2, 0.96], [0.45, 0.85], [0.62, 0.62], [0.64, 0.55]], X.glass(), { seg: 36 }); ds.add(dome); dome.renderOrder = 2;
  const dknob = X.cyl(0.07, 0.07, 0.18, "#1f2937"); dknob.position.y = 0.98; ds.add(dknob);
  const gel = X.cyl(0.5, 0.5, 0.06, "#38bdf8", { r: 0.8 }); gel.position.y = 0.12; ds.add(gel);
  X.tag(ds, "Вакуум эксикатор (силикагель) — хуурай дээжийг хөргөх, пикнометрийг вакуумаар агааргүйжүүлэх");
  /* ---- 3D: пикнометр, элсэн банн ---- */
  const hp = X.hotplate({}); X.add(hp.g, PX, 0, PZ); X.tag(hp.g, "Халаагч + элсэн банн — пикнометрийг 30 мин буцалгаж агааргүйжүүлнэ");
  const sbath = X.add(X.cyl(0.95, 0.95, 0.14, own(X, "#e2cf9e", { r: 1 })), PX, 0.68, PZ);
  const pyc = new T.Group(); X.add(pyc, PX, 0.82, PZ);
  const pg = X.lathe([[0.001, 0], [0.34, 0], [0.38, 0.06], [0.38, 0.62], [0.3, 0.8], [0.11, 0.9], [0.1, 1.2], [0.12, 1.22]], X.glass(), { seg: 32 }); pg.renderOrder = 2; pyc.add(pg);
  const suspM = own(X, "#8aa0b3", { op: 0.75, r: 0.2 });
  const susp = X.lathe([[0.001, 0.02], [0.35, 0.02], [0.355, 0.06], [0.355, 0.6], [0.28, 0.78], [0.09, 0.88], [0.085, 1.1], [0.001, 1.1]], suspM, { seg: 28 }); susp.renderOrder = 1; pyc.add(susp);
  const sedM = own(X, soil().c || "#a08060", { r: 0.95 }); const sed = X.cyl(0.33, 0.33, 0.14, sedM); sed.position.y = 0.02; pyc.add(sed);
  const stop = X.cyl(0.1, 0.085, 0.18, X.glass(), { seg: 16 }); stop.position.y = 1.16; pyc.add(stop);
  X.tag(pyc, "Пикнометр 100 мл (капилляр таглаатай) — хуурай хөрс + нэрмэл ус");
  const bub = X.bubbles({ parent: pyc, x: 0, z: 0, r: 0.28, y0: 0.12, y1: () => 1.05, size: 0.022, n: 40, speed: 0.8 });
  const thermo = new T.Group(); X.add(thermo, PX + 1.1, 0, PZ - 0.5); thermo.add(X.cyl(0.03, 0.03, 1.5, X.glass())); const merc = X.cyl(0.012, 0.012, 1, "#dc2626"); merc.position.y = 0.05; thermo.add(merc); const tb = X.sphere(0.04, "#dc2626"); tb.position.y = 0.05; thermo.add(tb);
  X.tag(thermo, "Термометр — усны температур T (ρ_w(T)-д засвар)");
  const wbot = X.add(X.lathe([[0.001, 0], [0.28, 0], [0.3, 0.05], [0.3, 0.9], [0.18, 1.04], [0.08, 1.1], [0.08, 1.2], [0.001, 1.2]], "#eef6fb", { seg: 28, r: 0.45 }), PX + 1.55, 0, PZ + 0.7);
  X.tag(wbot, "Нэрмэл ус (агааргүйжүүлсэн)");
  /* ---- 3D: юүлүүр, хэмжих цилиндр, чичиргээт ширээ ---- */
  const vt = new T.Group(); X.add(vt, VX, 0, VZ);
  vt.add(X.box(1.5, 0.32, 1.3, "#475569", { m: 0.4, r: 0.5 })); const motor = X.cyl(0.18, 0.18, 0.4, "#1e3a8a", { m: 0.4 }); motor.rotation.z = Math.PI / 2; motor.position.set(0.86, 0.16, 0); vt.add(motor);
  const vtop = new T.Group(); vtop.position.y = 0.32; vt.add(vtop);
  vtop.add(X.box(1.3, 0.06, 1.1, "#94a3b8", { m: 0.6, r: 0.35 }));
  const mold = ring(X, 0.42, 0.39, 0.95, steel, { m: 0.85, r: 0.25 }); mold.position.y = 0.06; vtop.add(mold);
  const mfill = new T.Mesh(new T.CylinderGeometry(0.39, 0.39, 1, 28), sedM); mfill.geometry.translate(0, 0.5, 0); mfill.position.y = 0.07; mfill.scale.y = 0.001; vtop.add(mfill);
  const surch = X.cyl(0.38, 0.38, 0.12, "#6b7280", { m: 0.7, r: 0.3 }); surch.visible = false; vtop.add(surch);
  X.tag(vt, "Чичиргээт ширээ ба хэвний цилиндр (1000 см³) — e_min (нягт төлөв, ачаатай чичиргээ)");
  const fun = new T.Group(); X.add(fun, VX, 1.55, VZ); fun.add(X.lathe([[0.06, 0], [0.07, 0.0], [0.07, 0.25], [0.5, 0.75], [0.52, 0.78]], "#c7ccd4", { m: 0.8, r: 0.3, side: 2 }));
  const stream = X.cyl(0.035, 0.035, 1, own(X, soil().c || "#cdb58a", { r: 1 })); stream.geometry.translate(0, -0.5, 0); stream.visible = false; fun.add(stream);
  X.tag(fun, "Юүлүүр — элсийг 0 өндрөөс сул асгаж e_max-ийг тодорхойлно (ASTM D4254)");
  const vtB = X.label("", [VX, 2.7, VZ]);
  /* ---- 3D: фазын диаграмын багана ---- */
  const pc = new T.Group(); X.add(pc, CX, 0, CZ);
  pc.add(X.box(1.3, 0.1, 1.0, "#334155", { r: 0.5 }));
  const PH = 3.0, colS = bar(X, 0.9, 0.7, own(X, soil().c || "#a08060", { r: 0.9 })), colW = bar(X, 0.9, 0.7, own(X, "#3b82f6", { op: 0.75, r: 0.15 })), colA = bar(X, 0.9, 0.7, own(X, "#e2e8f0", { op: 0.35, r: 0.1 }));
  [colS, colW, colA].forEach((m) => { m.position.y = 0.1; pc.add(m); });
  const frame = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(0.94, PH, 0.74)), new T.LineBasicMaterial({ color: X.col("#0f172a") })); frame.position.y = 0.1 + PH / 2; pc.add(frame);
  X.tag(pc, "Фазын диаграм (V = 1 см³): хатуу хэсэг V_s, ус V_w, агаар V_a — тооцооны үр дүнгээр масштаблагдана");
  const lbA = X.label("", [CX + 0.9, 2.6, CZ]), lbW = X.label("", [CX + 0.9, 1.6, CZ]), lbS = X.label("", [CX + 0.9, 0.7, CZ]);
  X.label("Фазын диаграм", [CX, PH + 0.55, CZ]);
  const scr = X.device({ w: 2.0, h: 1.3, d: 0.3, color: "#334155", screen: { w: 1.8, h: 1.0, y: 0.68, bg: "#0b1220", px: 420 } }); X.add(scr.g, CX + 2.2, 0, CZ - 0.3, -0.1);
  X.tag(scr.g, "Тооцооны дэлгэц: ρ, w, ρ_d, ρ_s, e, n, S_r, D_r");
  const lblB = X.label("", [BX, 1.15, BZ], { cls: "big" }), lblO = X.label("", [OX, 2.9, OZ]);
  X.label("Цул ба цагираг", [BLX, 1.75, BLZ]); X.label("Пикнометр", [PX, 2.45, PZ]);

  /* ---- тооцоо, төлөв ---- */
  const RING = { 50: { tare: 38.62, s: 0.82 }, 100: { tare: 61.47, s: 1.0 } };
  const TIN = [19.84, 21.37, 20.66], PYC = 38.415, VPY = 100, VMOLD = 1000;
  let st = "idle", tq = 0, rep = 0, smp = null, reps = [], dens = null, mass = 0, nAct = 0, warn = "";
  const Rn = (...k) => SN("phase", X.p.soil, rep, ...k);
  function truth(i) { const s = soil(); return { rho: s.rho * (1 + 0.012 * SN("ph-r", X.p.soil, i)), w: s.w * (1 + 0.035 * SN("ph-w", X.p.soil, i)), rs: s.rs + 0.004 * SN("ph-s", X.p.soil, i) }; }
  const q01 = (v) => Math.round(v * 100) / 100;
  function newSample() { smp = { i: rep, tr: truth(rep), V: +X.p.V, ring: null, wet: null, dry: null, pyc: null, res: null }; }
  function doCut() {
    const s = smp, tr = s.tr, R = RING[s.V], dist = X.p.dist ? 1 - (0.03 + 0.03 * UN("dist", rep)) : 1;
    s.rhoM = tr.rho * dist; s.ring = { tare: R.tare, gross: q01(R.tare + tr.rho * dist * s.V + 0.006 * Rn("rg")) };
  }
  function doDry() {
    const s = smp, tr = s.tr, ms = (s.ring.gross - s.ring.tare), md = ms / (1 + tr.w), tare = TIN[s.i % 3] + 0.01 * Rn("tt");
    const t = +X.p.td, f = 1 - Math.exp(-t / soil().tau * 1.6), wRes = tr.w * (1 - f);
    const t2 = t + 1, f2 = 1 - Math.exp(-t2 / soil().tau * 1.6);
    s.wet = { tare: q01(tare), m1: q01(tare + ms + 0.006 * Rn("w1")) }; s.dry = { m2: q01(tare + md * (1 + wRes) + 0.006 * Rn("w2")), m2b: q01(tare + md * (1 + tr.w * (1 - f2)) + 0.006 * Rn("w3")), t };
  }
  function doPyc() {
    const s = smp, tr = s.tr, Tc = +X.p.Tw, rw = rhoW(Tc), de = X.p.deair, err = de === "none" ? 0.03 + 0.05 * UN("pyc-air", X.p.soil, rep) : de === "boil" ? 0.004 + 0.004 * UN("pyc-b", rep) : 0.0015;
    const rsApp = tr.rs - err * (soil().kind === "peat" ? 0.6 : 1), ms = soil().kind === "peat" ? 5 : soil().sand ? 25 : 15;
    const msd = q01(ms + 0.3 * Rn("pm")), mpw = q01(PYC + VPY * rw + 0.006 * Rn("p1")), mpws = q01(PYC + VPY * rw + msd - msd * rw / rsApp + 0.006 * Rn("p2"));
    s.pyc = { ms: msd, mpw, mpws, T: Tc, rw };
  }
  function doDens() {
    const s = soil(); if (!s.sand) return null;
    const rd1 = s.rs / (1 + s.emax) * (1 + 0.004 * SN("emax", nAct)), rd2 = s.rs / (1 + s.emin) * (1 + 0.003 * SN("emin", nAct));
    return { mL: q01(rd1 * VMOLD), mD: q01(rd2 * VMOLD) };
  }
  function compute(s) {
    if (!s || !s.ring) return null;
    const V = s.V, m = s.ring.gross - s.ring.tare, rho = m / V, r = { m, V, rho };
    if (s.wet && s.dry) { r.w = (s.wet.m1 - s.dry.m2) / (s.dry.m2 - s.wet.tare); r.rd = rho / (1 + r.w); r.wConst = Math.abs(s.dry.m2 - s.dry.m2b) <= 0.02; }
    if (s.pyc) { const p = s.pyc; r.rs = p.ms * p.rw / (p.ms + p.mpw - p.mpws); }
    if (r.rd != null) { const rs = r.rs ?? soil().rs; r.rsAssumed = r.rs == null; r.e = rs / r.rd - 1; r.n = r.e / (1 + r.e); r.Sr = r.w * rs / (r.e * 1.0); r.wsat = r.e / rs; r.rsat = (rs + r.e) / (1 + r.e); r.gp = (rs - 1) * GW / (1 + r.e); }
    if (dens && r.e != null && soil().sand) { const rs = r.rs ?? soil().rs, emax = rs / (dens.mL / VMOLD) - 1, emin = rs / (dens.mD / VMOLD) - 1; r.emax = emax; r.emin = emin; r.Dr = (emax - r.e) / (emax - emin); }
    return r;
  }
  function classify(r) {
    if (!r || r.e == null) return "—";
    const s = soil(), k = s.kind, out = [];
    if (k === "peat" || r.rs < 2.2) out.push("органик хөрс / хүлэр (ρ_s < 2.2)");
    else if (s.sand) out.push(`элс: ${r.e < 0.55 ? "нягт" : r.e <= 0.7 ? "дунд нягт" : "сул"} (e = ${r.e.toFixed(2)})`);
    else out.push(r.rs < 2.69 ? "элсэрхэг хөрс" : r.rs < 2.72 ? "элсэнцэр / шавранцар" : "шавар");
    if (r.Sr != null) out.push(r.Sr < 0.5 ? "бага чийгтэй" : r.Sr <= 0.8 ? "чийгтэй" : "усаар ханасан");
    if (r.rd < 1.5 && r.Sr < 0.8 && k !== "peat" && !s.sand) out.push("⚠ суумтгай (ρ_d < 1.5, S_r < 0.8)");
    if (r.Dr != null) out.push(`D_r ${r.Dr < 0.33 ? "сул" : r.Dr <= 0.66 ? "дунд" : "нягт"}`);
    return out.join(" · ");
  }
  function checks(r) {
    const w = [];
    if (!r) return "";
    if (r.Sr != null && r.Sr > 1.02) w.push(`S_r = ${r.Sr.toFixed(2)} > 1 — ρ_s (агааргүйжүүлэлт) эсвэл w, ρ-ийн алдаа`);
    if (r.wConst === false) w.push("тогтмол жинд хүрээгүй (дахин 1 ц хатаахад Δm > 0.02 г) — w бага гарна");
    if (r.rsAssumed) w.push("ρ_s-ийг хүснэгтийн утгаар авсан");
    if (smp && smp.pyc && X.p.deair === "none") w.push("агааргүйжүүлээгүй — ρ_s бага гарах хандлагатай");
    if (X.p.dist && smp?.ring) w.push("бүтэц алдагдсан цагираг — ρ бага");
    return w.join("; ");
  }
  const cur = () => compute(smp);
  function setPhaseCol(r) {
    const e = r?.e, w = r?.w, rs = r?.rs ?? soil().rs;
    if (e == null) { colS.scale.y = PH * 0.6; colW.scale.y = PH * 0.15; colA.scale.y = PH * 0.25; colS.position.y = 0.1; colW.position.y = 0.1 + PH * 0.6; colA.position.y = 0.1 + PH * 0.75; lbS.set("V_s"); lbW.set("V_w"); lbA.set("V_a"); }
    else {
      const Vs = 1 / (1 + e), Vw = clamp(w * rs * Vs, 0, 1 - Vs), Va = Math.max(0, 1 - Vs - Vw);
      colS.scale.y = PH * Vs; colW.scale.y = Math.max(0.001, PH * Vw); colA.scale.y = Math.max(0.001, PH * Va);
      colS.position.y = 0.1; colW.position.y = 0.1 + PH * Vs; colA.position.y = 0.1 + PH * (Vs + Vw);
      lbS.set(`V_s = ${Vs.toFixed(3)} · m_s = ${(Vs * rs).toFixed(3)} г`); lbW.set(`V_w = ${Vw.toFixed(3)} · m_w = ${Vw.toFixed(3)} г`); lbA.set(`V_a = ${Va.toFixed(3)}`);
      lbS.pos = [CX + 1.0, 0.1 + PH * Vs / 2, CZ]; lbW.pos = [CX + 1.0, 0.1 + PH * (Vs + Vw / 2) + 0.15, CZ]; lbA.pos = [CX + 1.0, 0.1 + PH * (1 - Va / 2) + 0.25, CZ];
    }
  }
  function drawScr() {
    const r = cur();
    scr.scr.set((c, W, H) => {
      txt(c, `Дээж ${rep + 1}/${+X.p.nrep} · ${soil().unk ? "№ 17" : soil().n.split(" (")[0]}`, 14, 22, { f: F(20, 800), c: "#7dd3fc" });
      const rows = [["ρ", r ? r.rho.toFixed(3) : "—", "г/см³"], ["w", r?.w != null ? (r.w * 100).toFixed(2) : "—", "%"], ["ρ_d", nf(r?.rd, 3), "г/см³"], ["ρ_s", r?.rs != null ? r.rs.toFixed(3) : "—", "г/см³"], ["e", nf(r?.e, 3), ""], ["n", r?.n != null ? (r.n * 100).toFixed(1) : "—", "%"], ["S_r", nf(r?.Sr, 3), ""], ["D_r", nf(r?.Dr, 2), ""]];
      rows.forEach(([a, b, u], i) => { const y = 58 + i * 26; txt(c, a, 18, y, { f: F(19, 700), c: "#cbd5e1" }); txt(c, b, 250, y, { f: F(21, 800), c: a === "S_r" && r?.Sr > 1.02 ? "#f87171" : "#7dffb2", a: "right" }); txt(c, u, 262, y, { f: F(16, 600), c: "#94a3b8" }); });
      const cl = classify(r); txt(c, cl.length > 34 ? cl.slice(0, 34) + "…" : cl, 14, H - 16, { f: F(15, 700), c: "#fde68a" });
    });
  }
  const CH = {
    zav: { x: "Чийг w, %", y: "Хуурай нягт ρ_d, г/см³", series: [{ n: "Дээж", c: "#e11d48" }, { n: "S_r = 1 (ZAV)", c: "#2563eb" }, { n: "S_r = 0.8", c: "#16a34a" }, { n: "S_r = 0.5", c: "#94a3b8" }] },
    phase: { x: "Фаз (V = 1 см³ хөрсөнд)", y: "Эзлэхүүн, см³ / масс, г" },
  };
  function setChart() { const c = CH[X.p.view] || CH.zav; X.chartCfg({ x: c.x, y: c.y, type: "both", series: c.series || [{ n: "" }], lines: [] }); plotChart(); }
  function plotChart() {
    const all = reps.concat(smp && cur()?.rd != null && !reps.includes(smp.res) ? [cur()] : []).filter((r) => r && r.rd != null);
    if (X.p.view === "phase") {
      const r = cur()?.e != null ? cur() : reps[reps.length - 1];
      if (!r || r.e == null) { X.bars(null); X.plotSet(0, []); return; }
      const rs = r.rs ?? soil().rs, Vs = 1 / (1 + r.e), Vw = clamp(r.w * rs * Vs, 0, 1 - Vs), Va = Math.max(0, 1 - Vs - Vw);
      X.bars([["V_s", r3(Vs), soil().c || "#a08060"], ["V_w", r3(Vw), "#3b82f6"], ["V_a", r3(Va), "#cbd5e1"], ["m_s, г", r3(Vs * rs), "#7c5a3a"], ["m_w, г", r3(Vw), "#1d4ed8"], ["ρ, г/см³", r3(r.rho), "#e11d48"]]);
      return;
    }
    X.bars(null);
    const rs = (all.find((r) => r.rs != null) || {}).rs ?? soil().rs, wmax = Math.max(0.4, ...all.map((r) => r.w * 1.25)) ;
    X.plotSet(0, all.map((r) => [r2(r.w * 100), r3(r.rd)]).sort((a, b) => a[0] - b[0]));
    [1, 0.8, 0.5].forEach((Sr, k) => { const pts = []; for (let i = 0; i <= 10; i++) { const w = 0.02 + (Math.min(wmax, soil().kind === "peat" ? 4 : 0.6) - 0.02) * i / 10; pts.push([r2(w * 100), r3(rs / (1 + w * rs / Sr))]); } X.plotSet(1 + k, pts); });
  }
  function refresh() { const r = cur(); setPhaseCol(r?.e != null ? r : reps[reps.length - 1]); drawScr(); plotChart(); warn = checks(r); }
  function busyNote() { if (st !== "idle") { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return true; } return false; }
  function record() {
    const r = cur(); if (!r || r.rd == null) { X.note("Эхлээд цагираг жигнэж, чийгийг тодорхойлно уу", true); return; }
    smp.res = r; reps.push(r);
    X.row([`${rep + 1}${soil().unk ? " (№17)" : ""}`, r2(r.m), smp.V, r2(r.w * 100), r3(r.rho), r3(r.rd), r.rs != null ? r3(r.rs) : "≈" + soil().rs, r3(r.e), r1(r.n * 100), r3(r.Sr)]);
    X.step(5); if (r.Sr > 1.02) X.note(`S_r = ${r.Sr.toFixed(2)} > 1 — физикийн хувьд боломжгүй: ρ_s эсвэл w-г шалга`, true);
    conclude();
    if (reps.length < +X.p.nrep) { rep++; newSample(); X.note(`Давтан дээж ${rep + 1}: цагираг зүсэхээс эхэлнэ`); resetVis(); }
    refresh(); X.sync();
  }
  function conclude() {
    const n = reps.length; if (!n) { X.result(null); return; }
    const avg = (k) => reps.reduce((a, r) => a + (r[k] ?? NaN), 0) / n, r = { rho: avg("rho"), w: avg("w"), rd: avg("rd"), e: avg("e"), n: avg("n"), Sr: avg("Sr"), rs: reps.some((q) => q.rs != null) ? reps.filter((q) => q.rs != null).reduce((a, q) => a + q.rs, 0) / reps.filter((q) => q.rs != null).length : null, Dr: reps.find((q) => q.Dr != null)?.Dr ?? null };
    const sp = n > 1 ? Math.max(...reps.map((q) => q.rho)) - Math.min(...reps.map((q) => q.rho)) : null, s = soil();
    X.result(`${n} дээжийн дундаж: ρ = <b>${r.rho.toFixed(3)}</b> г/см³, w = <b>${(r.w * 100).toFixed(1)} %</b>, ρ<sub>d</sub> = <b>${r.rd.toFixed(3)}</b> г/см³, ρ<sub>s</sub> = <b>${nf(r.rs, 3)}</b> г/см³ → e = <b>${r.e.toFixed(3)}</b>, n = ${(r.n * 100).toFixed(1)} %, S<sub>r</sub> = <b>${r.Sr.toFixed(2)}</b>` +
      (r.Dr != null ? `, D<sub>r</sub> = <b>${r.Dr.toFixed(2)}</b>` : "") + `. Ангилал: ${classify(r)}.` + (sp != null && sp > 0.03 ? ` ⚠ Давтан дээжийн ρ-ийн зөрүү ${sp.toFixed(3)} г/см³ > 0.03 — нэгэн төрөл биш эсвэл бүтэц алдагдсан.` : "") +
      (r.Sr > 1.02 ? " ⚠ S<sub>r</sub> &gt; 1 — пикнометрийг агааргүйжүүлж дахин хий." : "") + (s.unk ? ` (Дээж №17 нь ${SO[UNK.base].n.split(" (")[0].toLowerCase()}-тэй төстэй.)` : "") +
      (s.kind === "loess" ? " Лёсс төст хөрс: ρ<sub>d</sub> бага, S<sub>r</sub> &lt; 0.8 — норвол суух (просадка) магадлалтай; шахалтын туршилтаар ε<sub>sl</sub>-ийг тогтооно." : ""));
  }
  function resetVis() {
    coreM.visible = false; rg.position.set(BLX + 1.4, 0.08, BLZ + 0.75); rg.rotation.set(0, 0, 0); tins.forEach((t, i) => { t.position.set(...TP[i]); t.userData.soil.visible = false; t.visible = true; });
    knife.position.set(BLX - 0.6, 0.12, BLZ + 1.0); doorP.rotation.y = 0; bub.set(0); hp.set(0); mass = 0; stream.visible = false;
  }
  function drawBlock() { const s = soil(); bc.fillStyle = s.c || "#a08060"; bc.fillRect(0, 0, 256, 256); soilPat(bc, s.pat || "silt", 0, 0, 256, 256, 3, 0.8); btex.needsUpdate = true; }

  const I = {
    title: "Хөрсний физик шинж чанар: чийг, нягт, хатуу хэсгийн нягт, сүвэрхэг, ханалтын зэрэг, харьцангуй нягт",
    goal: "Зүсэх цагиргаар <b>байгалийн нягт</b>, хатаах аргаар <b>чийг</b>, пикнометрээр <b>хатуу хэсгийн нягт</b>-ыг тодорхойлж, фазын харьцаагаар <b>хуурай нягт, сүвэрхгийн коэффициент e, сүвэрхэг n, ханалтын зэрэг S<sub>r</sub></b>-ийг тооцоолох; элсний хамгийн сул/нягт төлөвөөс <b>харьцангуй нягт D<sub>r</sub></b>-ийг олж ГОСТ 25100-аар ангилах (ГОСТ 5180, ASTM D2216, D854, D7263).",
    kit: ["Зүсэх цагираг (V = 50/100 см³), хутга", "Электрон жин 0.01 г", "Хатаах шүүгээ 105 °C, бюкс, эксикатор", "Пикнометр 100 мл, элсэн банн/вакуум", "Нэрмэл ус, термометр", "Юүлүүр, хэмжих цилиндр, чичиргээт ширээ (e_max, e_min)"],
    theory: "<p><b>Чийг</b> (хатаах арга, 105 °C, тогтмол жин): w = (m<sub>wet</sub> − m<sub>dry</sub>)/(m<sub>dry</sub> − m<sub>tare</sub>)·100 %. <b>Нягт</b> (зүсэх цагираг): ρ = m/V; <b>хуурай нягт</b> ρ<sub>d</sub> = ρ/(1 + w).</p>" +
      "<p><b>Хатуу хэсгийн нягт</b> (пикнометр): ρ<sub>s</sub> = m<sub>s</sub>·ρ<sub>w</sub>/(m<sub>s</sub> + m<sub>pw</sub> − m<sub>pws</sub>), m<sub>pw</sub> — ус дүүргэсэн, m<sub>pws</sub> — хөрс + устай пикнометр, ρ<sub>w</sub>(T) — тухайн температурын усны нягт. Ердийн G<sub>s</sub>: элс 2.65–2.67, элсэнцэр 2.70, шавранцар 2.71, шавар 2.74, хүлэр 1.5–1.8. Агаарыг буцалгах/вакуумаар зайлуулаагүй бол ρ<sub>s</sub> 0.03–0.08-аар бага гарна.</p>" +
      "<p><b>Фазын харьцаа:</b> e = ρ<sub>s</sub>/ρ<sub>d</sub> − 1; n = e/(1 + e); S<sub>r</sub> = w·ρ<sub>s</sub>/(e·ρ<sub>w</sub>) (≤ 1); w<sub>sat</sub> = e·ρ<sub>w</sub>/ρ<sub>s</sub>; ρ<sub>sat</sub> = (ρ<sub>s</sub> + e·ρ<sub>w</sub>)/(1 + e); γ′ = (ρ<sub>s</sub> − ρ<sub>w</sub>)·g/(1 + e). Ханасан шугам (zero-air-voids): ρ<sub>d</sub> = ρ<sub>s</sub>/(1 + w·ρ<sub>s</sub>/(S<sub>r</sub>ρ<sub>w</sub>)).</p>" +
      "<p><b>Харьцангуй нягт</b> D<sub>r</sub> = (e<sub>max</sub> − e)/(e<sub>max</sub> − e<sub>min</sub>): сул &lt; 0.33, дунд 0.33–0.66, нягт &gt; 0.66 (e<sub>max</sub> — юүлүүрээр сул асгасан, e<sub>min</sub> — ачаатай чичиргээгээр нягтруулсан). <b>ГОСТ 25100</b>: дунд ширхэгт элсний нягт e-ээр — нягт &lt; 0.55, дунд 0.55–0.70, сул &gt; 0.70; S<sub>r</sub>: бага чийгтэй &lt; 0.5, чийгтэй 0.5–0.8, усаар ханасан &gt; 0.8. Суумтгай лёсс төст хөрс: ρ<sub>d</sub> 1.2–1.5, S<sub>r</sub> &lt; 0.8, макро сүвтэй.</p>" +
      "<p><b>Ойлголт:</b> гурван энгийн жигнэлт бусад бүх үзүүлэлтийг тодорхойлно — бас бие биенээ хянана: тооцсон ханалт 100 %-аас их гарвал хэмжилтийн аль нэг нь алдаатай.</p>",
    safety: "Хатаах шүүгээний халуун бюксийг хавчуураар авах; пикнометрийг буцалгахдаа түлэгдэхээс сэргийлэх, вакуумын шил хагарах; хурц хутга.",
    steps: ["Цагиргийг хөрсний цулд дарж авч илүүдлийг тэгшлэн жигнэнэ", "Дээжийг бюксэд хийж 105 °C-т тогтмол жин хүртэл хатаан чийгийг олно", "Пикнометрт хуурай хөрс + ус хийж агааргүйжүүлэн жигнэж ρ_s-г тооцоолно", "ρ_d, e, n, S_r-ийг тооцно", "Элсэнд e_max, e_min-ийг тодорхойлж D_r-ийг олно", "Хөрсийг ангилж S_r ≤ 1 нөхцөлийг шалгана"],
    params: [
      { k: "soil", n: "Хөрс", opts: Object.entries(SO).map(([k, v]) => [k, v.n]), v: "sand" },
      { k: "V", n: "Цагиргийн эзлэхүүн", opts: [["50", "50 см³"], ["100", "100 см³"]], v: "100" },
      { k: "td", n: "Хатаах хугацаа", u: "ц", min: 2, max: 24, step: 1, v: 8 },
      { k: "deair", n: "Пикнометрийг агааргүйжүүлэх", opts: [["none", "Хийхгүй"], ["boil", "Буцалгах 30 мин"], ["vac", "Вакуум"]], v: "boil" },
      { k: "Tw", n: "Усны температур T", u: "°C", min: 15, max: 30, step: 0.5, v: 20 },
      { k: "dist", n: "Бүтэц алдагдсан (хэв гажсан) дээж", bool: true, v: false },
      { k: "nrep", n: "Давтан дээжийн тоо", u: "", min: 1, max: 3, step: 1, v: 2 },
      { k: "view", n: "График", opts: [["zav", "ρ_d – w (S_r = 1, 0.8 шугам)"], ["phase", "Фазын диаграм (баганаар)"]], v: "zav" },
    ],
    actions: [{ k: "cut", n: "Цагираг зүсэж жигнэх", pri: true, icon: "play" }, { k: "dry", n: "Хатааж жигнэх", icon: "fire" }, { k: "pyc", n: "Пикнометр (дүүргэх, агааргүйжүүлэх, жигнэх)", icon: "drop" }, { k: "dens", n: "Юүлүүр / чичиргээ (e_max, e_min)", icon: "play" }, { k: "calc", n: "Тооцоолох", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "plus" }],
    chart: { x: CH.zav.x, y: CH.zav.y, type: "both", series: CH.zav.series },
    cols: ["Дээж", "m, г", "V, см³", "w, %", "ρ, г/см³", "ρ_d", "ρ_s", "e", "n, %", "S_r"],
    view: { pos: [0.3, 8.0, 15.8], target: [0.3, 1.0, -0.3] },
    reset() {
      st = "idle"; tq = 0; rep = 0; reps = []; dens = null; nAct = 0; newSample(); resetVis(); holes.forEach((h) => (h.visible = false)); mfill.scale.y = 0.001; surch.visible = false;
      const s = soil(); [soilM, sedM].forEach((m) => m.color.copy(X.col(s.c || "#a08060"))); stream.material.color.copy(X.col(s.c || "#cdb58a")); colS.material.color.copy(X.col(s.c || "#a08060"));
      rg.scale.setScalar(RING[+X.p.V].s); drawBlock(); X.plotClear(); setChart(); X.result(null); refresh(); setS(bal.scr, "0.00 г");
    },
    onParam(k) {
      if (k === "soil") { I.reset(); X.clearRows(); }
      else if (k === "V") { if (!smp.ring) { smp.V = +X.p.V; rg.scale.setScalar(RING[+X.p.V].s); } else X.note("Цагираг аль хэдийн зүсэгдсэн — дараагийн дээжид хэрэглэгдэнэ"); }
      else if (k === "view") setChart();
      else if (k === "nrep") conclude();
    },
    onAction(k) {
      if (k === "calc") { const r = cur(); if (!r) { X.note("Эхлээд цагираг зүсэж жигнэнэ үү", true); return; } if (r.e != null) X.step(3); if (r.Dr != null) X.step(4); refresh(); const w = checks(r); if (w) X.note(w, /S_r|тогтмол/.test(w)); else X.note("Тооцоо шинэчлэгдлээ"); return; }
      if (k === "rec") { record(); return; }
      if (busyNote()) return;
      nAct++;
      if (k === "cut") { if (smp.ring) { X.note("Энэ дээжийн цагираг жигнэгдсэн — «Бүртгэх» дарж дараагийн дээж рүү шилжинэ", true); return; } smp.V = +X.p.V; rg.scale.setScalar(RING[smp.V].s); doCut(); st = "cut"; tq = 0; }
      else if (k === "dry") { if (!smp.ring) { X.note("Эхлээд цагирагтай дээж авна уу", true); return; } doDry(); st = "dry"; tq = 0; }
      else if (k === "pyc") { if (!smp.dry) { X.note("Пикнометрт хуурай хөрс хэрэгтэй — эхлээд хатаана", true); return; } doPyc(); st = "pyc"; tq = 0; }
      else if (k === "dens") { if (!soil().sand) { X.note("e_max / e_min зөвхөн элс, хайрганд (≤ 15 % нарийн ширхэг) тодорхойлогдоно", true); return; } dens = doDens(); st = "dens"; tq = 0; }
    },
    tick(dt) {
      const s = smp;
      if (st === "cut") {
        tq += dt; const u = tq, base = [BLX + 1.4, 0.08, BLZ + 0.75], top = [BLX - 0.45 + (rep % 3) * 0.45, 1.19, BLZ - 0.2 + (rep % 2) * 0.35];
        if (u < 0.6) { const a = ease(u / 0.6); rg.position.set(lerp(base[0], top[0], a), lerp(base[1], top[1] + 0.3, a) + Math.sin(a * Math.PI) * 0.5, lerp(base[2], top[2], a)); }
        else if (u < 1.4) { const a = ease((u - 0.6) / 0.8); rg.position.set(top[0], top[1] + 0.3 - 0.75 * a * RING[s.V].s, top[2]); }
        else if (u < 1.9) { const a = (u - 1.4) / 0.5; knife.position.set(top[0] - 0.5 + a, 1.22, top[2] + 0.1); knife.rotation.set(0, 0, 0); coreM.visible = true; }
        else if (u < 2.6) { const a = ease((u - 1.9) / 0.7); holes[rep % 3].visible = true; holes[rep % 3].scale.setScalar(0.255 * RING[s.V].s); rg.position.set(lerp(top[0], PAN[0], a), lerp(top[1] - 0.45, PAN[1], a) + Math.sin(a * Math.PI) * 0.8, lerp(top[2], PAN[2], a)); knife.position.set(BLX - 0.6, 0.12, BLZ + 1.0); }
        else { rg.position.set(...PAN); mass = s.ring.gross; if (u > 3.0) { st = "idle"; X.step(0); X.note(`m = ${s.ring.gross.toFixed(2)} г (цагираг ${s.ring.tare} г), V = ${s.V} см³`); refresh(); } }
      } else if (st === "dry") {
        tq += dt; const tin = tins[s.i % 3], src = TP[s.i % 3], ovP = [OX - 0.1, 0.62, OZ + 0.3];
        const mv = (a, b, u, h) => tin.position.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u) + Math.sin(u * Math.PI) * h, lerp(a[2], b[2], u));
        if (tq < 0.6) { mv(src, PAN, ease(tq / 0.6), 0.6); rg.position.set(BLX + 1.4, 0.08, BLZ + 0.75); coreM.visible = false; tin.userData.soil.visible = true; mass = 0; }
        else if (tq < 1.1) { tin.position.set(...PAN); mass = s.wet.m1; }
        else if (tq < 1.7) { mv(PAN, ovP, ease((tq - 1.1) / 0.6), 0.8); mass = 0; doorP.rotation.y = -1.4 * ease((tq - 1.1) / 0.4); }
        else if (tq < 3.1) { tin.visible = false; doorP.rotation.y = -1.4 * (1 - ease((tq - 1.7) / 0.3)); const h = s.dry.t * clamp((tq - 1.9) / 1.0, 0, 1); ovGlow.material.emissiveIntensity = 0.6 + 0.3 * Math.sin(tq * 9); setS(ovs, `105 °C · ${h.toFixed(1)} ц`); }
        else if (tq < 3.7) { tin.visible = true; ovGlow.material.emissiveIntensity = 0; doorP.rotation.y = -1.4 * Math.sin(clamp((tq - 3.1) / 0.6, 0, 1) * Math.PI); mv(ovP, PAN, ease((tq - 3.1) / 0.6), 0.8); }
        else { tin.position.set(...PAN); mass = s.dry.m2; if (tq > 4.1) { st = "idle"; X.step(1); setS(ovs, "105 °C"); const r = cur(); X.note(`m₁ = ${s.wet.m1.toFixed(2)} г, m₂ = ${s.dry.m2.toFixed(2)} г, бюкс ${s.wet.tare.toFixed(2)} г → w = ${(r.w * 100).toFixed(2)} %` + (r.wConst ? "" : " (тогтмол жинд хүрээгүй!)"), !r.wConst); refresh(); } }
      } else if (st === "pyc") {
        tq += dt; const p = s.pyc, home = [PX, 0.82, PZ], de = X.p.deair;
        if (tq < 0.5) { pyc.position.set(...home); sed.scale.y = 1; mass = 0; }
        else if (tq < 2.2) { const on = de === "boil" ? 1 : de === "vac" ? 0.7 : 0.05; bub.set(on); hp.set(de === "boil" ? 0.9 : 0); dknob.rotation.y += dt * (de === "vac" ? 6 : 0); }
        else if (tq < 2.8) { bub.set(0); hp.set(0); const a = ease((tq - 2.2) / 0.6); pyc.position.set(lerp(home[0], PAN[0], a), lerp(home[1], PAN[1], a) + Math.sin(a * Math.PI) * 0.8, lerp(home[2], PAN[2], a)); }
        else if (tq < 3.6) { pyc.position.set(...PAN); mass = p.mpws; }
        else if (tq < 4.3) { mass = p.mpw; sed.scale.y = 0.001; }
        else { const a = ease(clamp((tq - 4.3) / 0.6, 0, 1)); pyc.position.set(lerp(PAN[0], home[0], a), lerp(PAN[1], home[1], a) + Math.sin(a * Math.PI) * 0.8, lerp(PAN[2], home[2], a)); mass = 0; sed.scale.y = 1;
          if (tq > 5.0) { st = "idle"; X.step(2); const r = cur(); X.note(`m_s = ${p.ms} г, m_pw = ${p.mpw} г, m_pws = ${p.mpws} г, ρ_w(${p.T} °C) = ${p.rw.toFixed(4)} → ρ_s = ${r.rs.toFixed(3)} г/см³`); refresh(); } }
      } else if (st === "dens") {
        tq += dt;
        if (tq < 1.4) { stream.visible = true; stream.scale.y = 1.4 - mfill.scale.y * 0.9; mfill.scale.y = 0.95 * ease(tq / 1.4); surch.visible = false; mass = 0; setL(vtB, "Сул асгалт (e_max)"); }
        else if (tq < 1.8) { stream.visible = false; setL(vtB, `m = ${dens.mL.toFixed(1)} г → ρ_d,min`); mass = dens.mL; }
        else if (tq < 3.6) { surch.visible = true; surch.position.y = 0.07 + mfill.scale.y; const a = (tq - 1.8) / 1.8; mfill.scale.y = lerp(0.95, 0.95 * dens.mL / dens.mD, ease(a)); vtop.position.set(Math.sin(tq * 90) * 0.015, 0.32 + Math.abs(Math.sin(tq * 70)) * 0.01, 0); setL(vtB, "Ачаатай чичиргээ 60 Гц, 8 мин (e_min)"); }
        else { vtop.position.set(0, 0.32, 0); mass = dens.mD; setL(vtB, `ρ_d,max = ${(dens.mD / VMOLD).toFixed(3)} г/см³`); if (tq > 4.0) { st = "idle"; X.step(4); const r = cur(); X.note(`e_max = ${nf(r?.emax ?? soil().rs / (dens.mL / VMOLD) - 1, 3)}, e_min = ${nf(r?.emin ?? soil().rs / (dens.mD / VMOLD) - 1, 3)}` + (r?.Dr != null ? ` → D_r = ${r.Dr.toFixed(2)}` : "")); refresh(); } }
      }
      if (st !== "dry") setL(lblO, "Хатаах шүүгээ 105 °C");
      setS(bal.scr, mass ? mass.toFixed(2) + " г" : "0.00 г"); setL(lblB, mass ? `${mass.toFixed(2)} г` : "Жин");
      const Tm = (+X.p.Tw - 10) / 30; merc.scale.y = 0.3 + Tm * 1.0;
    },
    read() {
      const r = cur() || {};
      return [["Жингийн заалт", mass.toFixed(2), "г"], ["w", r.w != null ? (r.w * 100).toFixed(2) : "—", r.w != null ? "%" : ""], ["ρ", nf(r.rho, 3), r.rho ? "г/см³" : ""], ["ρ_d", nf(r.rd, 3), r.rd ? "г/см³" : ""], ["ρ_s", nf(r.rs, 3), r.rs ? "г/см³" : ""],
        ["e", nf(r.e, 3)], ["n", r.n != null ? (r.n * 100).toFixed(1) : "—", r.n != null ? "%" : ""], ["S_r", nf(r.Sr, 3)], ["D_r", nf(r.Dr, 2)], ["Ангилал", classify(r)], ["Анхааруулга", warn || "—"]];
    },
    busy: () => st !== "idle",
    snap: () => ({ rep, reps, smp: smp ? { i: smp.i, V: smp.V, ring: smp.ring, wet: smp.wet, dry: smp.dry, pyc: smp.pyc, tr: smp.tr } : null, dens }),
    load(s) {
      if (!s) return; rep = +s.rep || 0; reps = Array.isArray(s.reps) ? s.reps.map((q) => Object.assign({}, q)) : []; dens = s.dens || null;
      if (s.smp) smp = Object.assign({ res: null }, s.smp); st = "idle"; refresh(); conclude();
    },
  };
  shadow(oven); shadow(vt);
  return I;
};

/* ======================= triax — гурван тэнхлэгийн шахалт (UU, CU, CD) ======================= */
GE.triax = (X) => {
  // φ′, c′ (кПа) — үр ашигт параметр; sp — урьдчилсан нягтралын даралт σ′p (кПа); s0 — дээжийн хадгалагдсан үр ашигт хүчдэл (UU);
  // A — NC үеийн A_f; e50 — q_f/2-т харгалзах хэв гажилт, %; cv — м²/жил; lam, kap — нягтралын налуу; dense/loose — элсний Болтоны D_r
  const SO = {
    nc: { n: "Хэвийн нягтарсан шавар (NC)", phi: 26, c: 0, sp: 60, s0: 55, A: 0.95, e50: 1.25, cv: 2.0, lam: 0.14, kap: 0.03, e0: 1.05, phiCv: 26, col: "#8a8478", clay: true, soft: false, comp: 4.0, dil: 0 },
    oc: { n: "Хэт нягтарсан шавар (OCR 8)", phi: 24, c: 12, sp: 800, s0: 160, A: 0.95, e50: 0.55, cv: 6.0, lam: 0.18, kap: 0.035, e0: 0.62, phiCv: 23, col: "#6f5a48", clay: true, soft: true, comp: 0.6, dil: 0.22 },
    loam: { n: "Шавранцар (нам пластиктай)", phi: 30, c: 6, sp: 150, s0: 70, A: 0.70, e50: 0.85, cv: 18, lam: 0.12, kap: 0.025, e0: 0.68, phiCv: 30, col: "#a48a68", clay: true, soft: false, comp: 2.2, dil: 0.05 },
    loose: { n: "Сул элс (D_r ≈ 30 %)", phiCv: 32, Dr: 0.30, c: 0, sp: 1, s0: 40, e50: 1.5, cv: 3e4, lam: 0.03, kap: 0.008, e0: 0.82, col: "#cdb58a", sand: true, soft: false, comp: 3.0, dil: 0 },
    dense: { n: "Нягт элс (D_r ≈ 80 %)", phiCv: 32, Dr: 0.80, c: 0, sp: 1, s0: 40, e50: 0.42, cv: 5e4, lam: 0.02, kap: 0.005, e0: 0.56, col: "#bfa071", sand: true, soft: true, comp: 0.35, dil: 0.5 },
  };
  const soil = () => SO[X.p.soil] || SO.nc;
  const test = () => X.p.test || "CU";
  const SPEC = { 38: { D: 38, H: 76, r: 0.19, h: 0.76 }, 50: { D: 50, H: 100, r: 0.25, h: 1.0 } };
  const spc = () => SPEC[X.p.size] || SPEC[38];
  const FX = -1.0, FZ = 0, PLY = 0.62;
  /* ---- 3D: ачааллын рам ---- */
  const frame = new T.Group(); X.add(frame, FX, 0, FZ);
  frame.add(X.rbox(3.0, 0.55, 1.9, 0.08, "#334155", { r: 0.45 })); X.tag(frame, "Ачааллын рам 50 кН — хурд 0.0001–5 мм/мин (суурь хавтан дээшээ хөдөлнө)");
  [-1.15, 1.15].forEach((x) => { const c = X.cyl(0.085, 0.085, 5.4, "#c7ccd4", { m: 0.85, r: 0.2 }); c.position.set(x, 0.55, 0); frame.add(c); });
  const xh = X.rbox(2.75, 0.42, 0.7, 0.06, "#1e3a8a", { m: 0.4, r: 0.4 }); xh.position.set(0, 5.1, 0); frame.add(xh);
  const lc = X.cyl(0.24, 0.24, 0.42, "#f59e0b", { m: 0.4, r: 0.35 }); lc.position.set(0, 4.68, 0); frame.add(lc); X.tag(lc, "Ачаалал мэдрэгч (load cell) 5 кН");
  const ramTop = X.cyl(0.05, 0.05, 1, "#d1d5db", { m: 0.9, r: 0.15 }); frame.add(ramTop);
  const panel = X.device({ w: 0.9, h: 1.1, d: 0.5, color: "#e5e7eb", screen: { w: 0.7, h: 0.32, y: 0.8, bg: "#071a10", px: 220 }, knobs: [[-0.2, 0.3], [0.2, 0.3]] }); panel.g.position.set(1.0, 0.55, 0.7); frame.add(panel.g);
  const lift = new T.Group(); lift.position.y = PLY; frame.add(lift);
  lift.add(X.cyl(0.55, 0.55, 0.12, "#64748b", { m: 0.7, r: 0.3 }));
  /* ---- 3D: гурван тэнхлэгийн камер ---- */
  const cell = new T.Group(); cell.position.y = 0.12; lift.add(cell);
  cell.add(X.cyl(0.95, 0.95, 0.28, "#9ca3af", { m: 0.75, r: 0.3, seg: 40 }));
  const CH_H = 2.35, acr = X.cyl(0.8, 0.8, CH_H, X.glass(), { seg: 40, open: true }); acr.position.y = 0.28; acr.renderOrder = 2; cell.add(acr);
  X.tag(acr, "Акрил камер (≤ 1700 кПа) — усаар дүүргэж камерын даралт σ_cell өгнө");
  const waterM = own(X, "#7cc4f0", { op: 0.22, r: 0.05 }), water = X.cyl(0.78, 0.78, 1, waterM, { seg: 36 }); water.position.y = 0.28; water.scale.y = 0.001; water.renderOrder = 1; cell.add(water);
  const topPl = X.cyl(0.95, 0.95, 0.24, "#9ca3af", { m: 0.75, r: 0.3, seg: 40 }); topPl.position.y = 0.28 + CH_H; cell.add(topPl);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5, t = X.cyl(0.04, 0.04, CH_H + 0.3, "#d1d5db", { m: 0.9, r: 0.2, seg: 10 }); t.position.set(Math.cos(a) * 0.88, 0.2, Math.sin(a) * 0.88); cell.add(t); }
  const bush = X.cyl(0.1, 0.1, 0.16, "#6b7280", { m: 0.8 }); bush.position.y = 0.52 + CH_H; cell.add(bush);
  const ped = X.cyl(0.29, 0.29, 0.28, "#c7ccd4", { m: 0.85, r: 0.25 }); ped.position.y = 0.28; cell.add(ped);
  const stoneM = own(X, "#e8e2d0", { r: 0.95 });
  const stB = X.cyl(0.26, 0.26, 0.05, stoneM); stB.position.y = 0.56; cell.add(stB);
  const spM = own(X, soil().col, { r: 0.42 });
  const sp0 = spc(), spGeo = new T.CylinderGeometry(1, 1, 1, 36, 26, false); spGeo.translate(0, 0.5, 0);
  const P0 = Float32Array.from(spGeo.attributes.position.array);
  const specimen = new T.Mesh(spGeo, spM); specimen.position.y = 0.61; cell.add(specimen);
  X.tag(specimen, "Дээж резинэн мембрантай (O-цагиргаар битүүмжилсэн), дээр/доор сүвэрхэг чулуу, шүүлтүүр цаас");
  const capG = new T.Group(); cell.add(capG);
  const stT = X.cyl(0.26, 0.26, 0.05, stoneM); capG.add(stT);
  const tcap = X.cyl(0.27, 0.27, 0.16, "#d1d5db", { m: 0.85, r: 0.25 }); tcap.position.y = 0.05; capG.add(tcap);
  const ram = rod(X, 0.05, "#e5e7eb", { m: 0.9, r: 0.15 }); cell.add(ram); X.tag(ram, "Ачааллын штанг (бөмбөлөг суудалтай)");
  const oring = [0, 1].map(() => { const o = new T.Mesh(new T.TorusGeometry(1, 0.08, 8, 28), X.mat("#111827", { r: 0.6 })); o.rotation.x = Math.PI / 2; cell.add(o); return o; });
  // LVDT
  const lv = new T.Group(); frame.add(lv); const lvb = X.cyl(0.05, 0.05, 0.5, "#111827"); lv.add(lvb); const lvr = X.cyl(0.018, 0.018, 0.6, "#d1d5db", { m: 0.9 }); lvr.position.y = -0.55; lv.add(lvr);
  lv.position.set(0.5, 4.0, 0.1); X.tag(lv, "LVDT — тэнхлэгийн шилжилт (±25 мм)");
  const lvArm = X.box(0.6, 0.04, 0.06, "#64748b", { m: 0.6 }); lvArm.position.set(0.25, 4.0, 0.1); frame.add(lvArm);
  /* ---- 3D: даралтын удирдлага (GDS), сүвний даралт мэдрэгч ---- */
  const mkCtrl = (x, z, name) => {
    const g = new T.Group(); X.add(g, x, 0, z, -0.25);
    g.add(X.rbox(1.25, 0.9, 2.6, 0.06, "#e2e8f0", { r: 0.45 }));
    const cylP = X.cyl(0.17, 0.17, 1.6, X.glass(), { seg: 20 }); cylP.rotation.x = Math.PI / 2; cylP.position.set(0, 1.12, -0.2); g.add(cylP);
    const piston = X.cyl(0.15, 0.15, 1, "#1d4ed8", { m: 0.5, r: 0.35 }); piston.rotation.x = Math.PI / 2; piston.geometry.translate(0, -0.5, 0); piston.position.set(0, 1.12, 0.6); g.add(piston);
    const motor = X.box(0.5, 0.5, 0.5, "#334155", { m: 0.4 }); motor.position.set(0, 0.9, 0.85); g.add(motor);
    const sc = X.screen(1.0, 0.34, { px: 300, bg: "#06140d", fg: "#7dffb2" }); sc.mesh.position.set(0, 0.55, 1.305); g.add(sc.mesh);
    X.tag(g, name); return { g, piston, sc };
  };
  const gCell = mkCtrl(3.0, -0.6, "Камерын даралтын удирдлага (GDS 2 МПа / 200 см³)"), gBack = mkCtrl(4.65, -0.6, "Арын даралт / эзлэхүүн хэмжигч (GDS) — ΔV-г 1 мм³ нарийвчлалтай");
  const ppt = X.add(X.rbox(0.5, 0.36, 0.5, 0.05, "#b91c1c", { m: 0.3, r: 0.4 }), FX + 1.25, 0.55, 0.9); X.tag(ppt, "Сүвний усны даралт мэдрэгч (дээжийн доод талд холбогдсон, агааргүй)");
  const pptD = dial(X, { r: 0.16, stem: 0, div: "кПа", step: 100 }); X.add(pptD.g, FX + 1.25, 1.12, 1.16);
  X.add(X.tube([[FX + 0.95, 0.78, 0.0], [FX + 1.25, 0.75, 0.6], [FX + 1.25, 0.9, 0.9]], 0.025, "#1f2937"));
  X.add(X.tube([[FX + 0.95, 0.8, -0.3], [1.4, 0.6, -0.9], [2.8, 0.7, -1.2], [2.95, 1.0, -1.6]], 0.025, "#2563eb"));
  X.add(X.tube([[FX + 0.9, 0.82, 0.3], [1.6, 0.4, 0.6], [4.2, 0.4, 0.4], [4.55, 1.0, -1.5]], 0.025, "#16a34a"));
  /* ---- 3D: өгөгдөл бүртгэгч, эвдэрсэн дээжүүд ---- */
  const mon = X.monitor({ w: 3.0, h: 1.9 }); X.add(mon.g, -5.1, 0, -1.2, 0.35); X.tag(mon.g, "Өгөгдөл бүртгэгч: q–ε_a, u–ε_a, Морын тойрог");
  const trayX = -4.4, trayZ = 1.9; X.add(X.box(2.4, 0.06, 1.0, "#94a3b8", { m: 0.5, r: 0.4 }), trayX, 0, trayZ);
  X.add(plate(X, "Эвдэрсэн дээжүүд", { w: 1.6, size: 46 }), trayX, 0, trayZ - 0.7);
  const doneM = [0, 1, 2, 3].map(() => own(X, soil().col, { r: 0.6 }));
  const barrelGeo = (() => { const pts = []; for (let i = 0; i <= 10; i++) { const y = i / 10; pts.push(new T.Vector2(1 + 0.32 * Math.sin(Math.PI * y), y)); } pts.unshift(new T.Vector2(0.001, 0)); pts.push(new T.Vector2(0.001, 1)); return new T.LatheGeometry(pts, 24); })();
  const halfGeo = new T.CylinderGeometry(1, 1, 0.5, 24); halfGeo.translate(0, 0.25, 0);
  const tray = [0, 1, 2, 3].map((i) => { const g = new T.Group(); X.add(g, trayX - 0.85 + i * 0.57, 0.06, trayZ + 0.05);
    const b = new T.Mesh(barrelGeo, doneM[i]); g.add(b); const h1 = new T.Mesh(halfGeo, doneM[i]), h2 = new T.Mesh(halfGeo, doneM[i]); g.add(h1, h2); g.visible = false; g.userData = { b, h1, h2 }; return g; });
  const lblC = X.label("", [FX, 3.6, 0.9], { cls: "big" }), lblP = X.label("", [3.8, 2.2, -0.6]);
  X.label("Гурван тэнхлэгийн камер", [FX - 1.6, 3.2, 0.4]);

  /* ---- загвар ---- */
  const AT = (s, s3) => s.sand ? (s.Dr > 0.5 ? -0.35 + 0.25 * lg(s3 / 100) : 0.75 + 0.1 * lg(Math.max(10, s3) / 100)) : s.A - 1.1 * lg(Math.max(1, s.sp / Math.max(5, s3)));
  const Nf = (phi) => Math.tan((45 + phi / 2) * D2R) ** 2;
  const phiOf = (s, p) => s.sand ? s.phiCv + 3 * clamp(s.Dr * (10 - Math.log(Math.max(5, p))) - 1, 0, 4) : s.phi;
  // нягтралын үеийн хэмжигдэхүүн: ε_v, %, t₁₀₀ мин
  function consol(s3c) {
    const s = soil(), d = spc(), e0 = s.e0, sigP = Math.max(s.sp, s.s0), s0 = s.s0;
    let ev = 0; if (s3c > s0) ev = (s.kap * Math.log(Math.min(s3c, sigP) / s0) + s.lam * Math.log(Math.max(1, s3c / sigP))) / (1 + e0); else ev = -s.kap * Math.log(s0 / s3c) / (1 + e0);
    const cvMin = s.cv / 525600, Hdr = d.H / 2000; const t100 = Math.max(0.6, 1.0 * Hdr * Hdr / cvMin);
    return { ev: ev * 100, t100, dV: ev * Math.PI * (d.D / 20) ** 2 / 4 * (d.H / 10) * 1000 }; // ΔV мм³
  }
  // зүсэлтийн хариу (Duncan–Chang гипербол + MC бат бэх + сүвний даралтын дүрэм)
  function makeModel(sp) {
    const s = soil(), t = sp.test, BP = sp.BP, B = sp.B;
    let s3c = sp.s3;
    if (t === "UU") s3c = s.s0 + (1 - B) * sp.s3; // ханаагүй (B < 1) үед камерын даралтын нэг хэсэг үр ашигт хүчдэл болно
    const Af = AT(s, s3c), c = s.c * (s.clay && s.sp / s3c < 1.5 ? 0.4 : 1), duMin = -(BP + 85);
    const req = (t === "CD" ? 8.5 : 0.51) * sp.t100, epsF0 = s.e50 * 11, rReq = epsF0 / Math.max(0.01, req), r = sp.rate / rReq;
    const chi = t === "CD" ? clamp(lg(r) / 2, 0, 0.9) : 0, eta = t === "CD" ? 1 : clamp(1 - 0.3 * lg(Math.max(1, r)), 0.55, 1);
    let phi = phiOf(s, s3c), qf = 0, uf = 0;
    for (let it = 0; it < 6; it++) {
      const N = Nf(phi), q0 = s3c * (N - 1) + 2 * c * Math.sqrt(N);
      if (t === "CD") { qf = q0 / (1 + chi * Af * (N - 1)); uf = chi * Af * qf; }
      else { qf = q0 / Math.max(0.15, 1 + Af * (N - 1)); uf = Af * qf; if (uf < duMin) { uf = duMin; qf = (s3c - uf) * (N - 1) + 2 * c * Math.sqrt(N); } }
      const pf = (s3c - uf) + qf / 3; phi = phiOf(s, pf);
    }
    const softOn = s.soft && t === "CD", qcs = Math.max(0, (s3c - uf) * (Nf(s.phiCv) - 1));
    const e50 = s.e50 * (s3c / 100) ** 0.15, a = e50 * (2 / 0.9 - 1), qu = qf / 0.9, epF = a * 0.9 / 0.1;
    const eu = epF;
    const qAt = (e) => { if (e <= 0) return 0; const qh = Math.min(qf, qu * e / (a + e)); if (!softOn || e < epF * 0.9) return qh; return qcs + (qf - qcs) * Math.exp(-(e - epF * 0.9) / 4.5); };
    const g = (e) => Math.min(1.05, (1 - Math.exp(-3 * e / eu)) / (1 - Math.exp(-3)));
    const duTrue = (e) => { const q = qAt(e); return Math.max(duMin, q / 3 + (Af - 1 / 3) * qf * g(e)); };
    const uAt = (e) => t === "CD" ? 0 : B * eta * duTrue(e);
    const evAt = (e) => t !== "CD" ? 0 : (1 - chi) * (s.comp * (1 - Math.exp(-e / Math.max(0.4, s.comp))) - s.dil * 6 * Math.max(0, 1 - Math.exp(-Math.max(0, e - 0.8) / 6)));
    return { qAt, uAt, evAt, duTrue, qf, uf, Af, phi, s3c, epF, chi, eta, r, rReq, req, softOn, c };
  }

  /* ---- төлөв ---- */
  let st = "idle", tq = 0, sp = null, specs = [], env = null, eps = 0, qNow = 0, uNow = 0, evNow = 0, dvCons = 0, tLab = 0, auto = false, scrDirty = true, sh = 0;
  const cellPress = () => +X.p.s3 + (X.p.sat ? +X.p.BP : 0), BPof = () => X.p.sat ? +X.p.BP : 0;
  function Bof() {
    const s = soil(); if (!X.p.sat) return s.sand ? 0.55 : 0.72;
    const Sr = 1 - 0.07 * Math.exp(-(+X.p.BP) / 110), K = s.sand ? 32 : s.soft ? 26 : 18, n = s.e0 / (1 + s.e0);
    return clamp(1 / (1 + n * (1 - Sr) * K) + 0.004 * SN("B", X.p.soil, specs.length), 0.3, 1.0);
  }
  function newSpec() {
    const t = test(); sp = { i: specs.length, test: t, s3: +X.p.s3, BP: BPof(), B: null, sat: false, cons: null, t100: consol(+X.p.s3).t100, rate: +X.p.rate, data: [], done: false, model: null };
    eps = 0; qNow = 0; uNow = 0; evNow = 0; dvCons = 0; tLab = 0; sh = 0; deform(0, 0, 0); water.scale.y = specs.length || X.p.sat ? water.scale.y : 0.001; scrDirty = true;
  }
  function deform(e, ev, shear) {
    const d = spc(), h0 = d.h, r0 = d.r, ea = e / 100, evv = ev / 100, A = (1 - evv) / Math.max(0.2, 1 - ea), rm = Math.sqrt(Math.max(0.3, A)), mode = failMode();
    const pa = spGeo.attributes.position, arr = pa.array, th = (45 + (sp?.model?.phi || 30) / 2) * D2R, h = h0 * (1 - ea);
    const bul = mode === "barrel" ? (rm - 1) * 1.6 : (rm - 1) * 0.6;
    for (let i = 0; i < arr.length; i += 3) {
      const x0 = P0[i], y0 = P0[i + 1], z0 = P0[i + 2], rf = 1 + bul * Math.sin(Math.PI * y0) - (mode === "barrel" ? bul * 0.35 : 0);
      let x = x0 * r0 * rf, y = y0 * h, z = z0 * r0 * rf;
      if (shear > 0) { const above = (y - h / 2) - Math.tan(th) * x * 0.55; if (above > 0) { x += shear * Math.cos(th); y -= shear * Math.sin(th) * 0.6; } }
      arr[i] = x; arr[i + 1] = y; arr[i + 2] = z;
    }
    pa.needsUpdate = true; spGeo.computeVertexNormals();
    capG.position.y = 0.61 + h; oring[0].scale.setScalar(r0 * 1.02); oring[0].position.y = 0.6; oring[1].scale.setScalar(r0 * 1.02); oring[1].position.y = 0.66 + h;
    const ramY0 = 0.61 + h + 0.21; seg(ram, 0, ramY0, 0, 0, 0.52 + CH_H + 0.3, 0);
    const shift = h0 - h; lift.position.y = PLY + shift; const topW = PLY + 0.12 + 0.52 + CH_H + 0.3 + h0 - (h0 - 0) ; // штанг рамд бэхлэгдсэн
    seg(ramTop, 0, PLY + 0.12 + 0.52 + CH_H + 0.3 + shift, 0, 0, 4.68, 0);
    lv.position.y = 4.0; lvr.position.y = -0.55 + shift * 0.6; void topW;
  }
  function failMode() { const s = soil(), t = sp?.test || test(); if (t === "UU") return s.soft && !s.clay ? "plane" : (s.sp / Math.max(1, +X.p.s3) > 4 ? "plane" : "barrel"); return s.soft || (s.clay && s.sp / Math.max(1, sp?.s3 || +X.p.s3) > 4) ? "plane" : "barrel"; }
  function startSat() {
    if (st !== "idle") return X.note("Өмнөх шат дуусаагүй байна", true);
    if (sp.done) newSpec();
    if (cellPress() > 1700) return X.note(`Камерын даралт ${cellPress()} кПа > 1700 кПа — акрил камерын зөвшөөрөгдөх хязгаараас хэтэрнэ!`, true);
    if (!X.p.sat) return X.note("«Ханаалтын шат» унтраалттай — B-г зөвхөн шалгана (арын даралтгүй)", false), void (sp.B = Bof(), sp.sat = true, X.step(1), scrDirty = true);
    st = "sat"; tq = 0; sp.BP = +X.p.BP;
  }
  function startCons() {
    if (st !== "idle") return X.note("Өмнөх шат дуусаагүй байна", true);
    if (sp.done) newSpec();
    if (sp.test === "UU") return X.note("UU туршилтад нягтруулахгүй — шууд зүснэ", true);
    if (!sp.B) { sp.B = Bof(); sp.sat = true; X.note(`Ханаалтгүйгээр нягтруулж байна — B = ${sp.B.toFixed(2)}`, sp.B < 0.95); }
    if (cellPress() > 1700) return X.note(`Камерын даралт ${cellPress()} кПа > 1700 кПа!`, true);
    sp.s3 = +X.p.s3; const c = consol(sp.s3); sp.cons = c; sp.t100 = c.t100; st = "cons"; tq = 0;
  }
  function startShear() {
    if (st !== "idle") return X.note("Өмнөх шат дуусаагүй байна", true);
    if (sp.done) newSpec();
    if (cellPress() > 1700) return X.note(`Камерын даралт ${cellPress()} кПа > 1700 кПа!`, true);
    if (!sp.B) { sp.B = Bof(); if (water.scale.y < 0.5) water.scale.y = CH_H - 0.05; }
    if (sp.test !== "UU" && !sp.cons) return X.note("CU/CD: эхлээд нягтруулна (t₁₀₀-ээр зүсэлтийн хурдыг сонгоно)", true);
    if (sp.test === "UU") sp.s3 = +X.p.s3;
    sp.rate = +X.p.rate; sp.model = makeModel(sp); sp.s3e = sp.model.s3c; sp.data = []; eps = 0; st = "shear"; tq = 0; X.step(3);
    const m = sp.model; if (m.r > 1.5) X.note(`Хурд ${sp.rate} %/мин > шаардлагатай ≈ ${m.rReq.toFixed(4)} %/мин (t_f = ${sp.test === "CD" ? "8.5" : "0.51"}·t₁₀₀) — ${sp.test === "CD" ? "хэсэгчлэн шүүрнэ, φ′ буруу гарна" : "u тэнцвэржихгүй"}`, true);
  }
  const NZ = (k, i) => SN("tx", X.p.soil, sp.i, sp.test, k, i);
  function sample(e) {
    const m = sp.model, i = sp.data.length, q = m.qAt(e) * (1 + 0.003 * NZ("q", i)) + 0.4 * NZ("q0", i), u = m.uAt(e) + 0.4 * NZ("u", i), ev = m.evAt(e) + 0.01 * NZ("v", i);
    return [e, q, u, ev];
  }
  function finishSpec() {
    const d = sp.data; if (!d.length) return;
    let k = 0; d.forEach((p, i) => { if (p[1] > d[k][1]) k = i; });
    if (sp.test === "CU" && soil().sand && soil().Dr > 0.5) { let best = 0; d.forEach((p, i) => { const r = (sp.s3 - p[2] + p[1]) / Math.max(1, sp.s3 - p[2]); if (r > best) { best = r; k = i; } }); }
    const f = d[k], qf = f[1], uf = f[2], s3f = (sp.s3e ?? sp.s3) - uf, s1f = s3f + qf, ef = f[0];
    let e50 = null; for (let i = 1; i < d.length; i++) if (d[i][1] >= qf / 2) { e50 = lerp(d[i - 1][0], d[i][0], (qf / 2 - d[i - 1][1]) / Math.max(1e-6, d[i][1] - d[i - 1][1])); break; }
    Object.assign(sp, { qf, uf, Af: sp.test !== "CD" ? uf / Math.max(1, qf) : null, s1f, s3f, ef, E50: e50 ? qf / 2 / (e50 / 100) / 1000 : null, mode: failMode(), done: true });
    specs.push(sp);
    X.row([String(specs.length), sp.s3, r3(sp.B), r1(qf), sp.test === "CD" ? 0 : r1(uf), sp.Af != null ? r3(sp.Af) : "—", r1(s1f), r1(s3f), r2(ef)]);
    const tr = tray[(specs.length - 1) % 4]; tr.visible = true; const dd = spc(); tr.scale.set(dd.r * 0.9, dd.h * 0.8, dd.r * 0.9); doneM[(specs.length - 1) % 4].color.copy(X.col(soil().col));
    const pl = sp.mode === "plane"; tr.userData.b.visible = !pl; tr.userData.h1.visible = tr.userData.h2.visible = pl; tr.userData.h2.position.set(0.35, 0.5, 0); tr.userData.h2.rotation.z = -0.35;
    if (specs.length >= 2) { X.step(4); fitEnv(); }
    X.sync(); scrDirty = true;
  }
  function fitEnv() {
    const S = specs.filter((q) => q.test === test()); if (!S.length) { env = null; return; }
    const t = test(), E = { n: S.length, t };
    if (t === "UU") { E.cu = S.reduce((a, q) => a + q.qf / 2, 0) / S.length; const f = S.length >= 2 ? X.linfit(S.map((q) => [q.s3 + q.qf / 2, q.qf / 2])) : null; E.phiU = f ? Math.asin(clamp(f.a, -0.99, 0.99)) * R2D : 0; E.cuR = f ? f.b / Math.cos(E.phiU * D2R) : E.cu; }
    const pts = S.map((q) => [q.s3f + q.qf / 2, q.qf / 2]);
    if (S.length >= 2) { const f = X.linfit(pts); if (f && f.a > 0 && f.a < 0.95) { E.phi = Math.asin(f.a) * R2D; E.c = Math.max(0, f.b / Math.cos(E.phi * D2R)); E.a = f.b; E.ta = f.a; E.r2 = f.r2; } }
    if (E.phi == null) { const m = pts.reduce((a, p) => a + p[1] / p[0], 0) / pts.length; E.phi = Math.asin(clamp(m, 0, 0.95)) * R2D; E.c = 0; E.a = 0; E.ta = m; }
    if (t === "CU" && S.length >= 2) { const f = X.linfit(S.map((q) => [q.s3 + q.qf / 2, q.qf / 2])); if (f && f.a > 0 && f.a < 0.95) { E.phiT = Math.asin(f.a) * R2D; E.cT = Math.max(0, f.b / Math.cos(E.phiT * D2R)); } }
    E.M = 6 * Math.sin(E.phi * D2R) / (3 - Math.sin(E.phi * D2R));
    E.cuRatio = t === "CU" ? S.reduce((a, q) => a + q.qf / 2 / q.s3, 0) / S.length : null;
    env = E; X.step(5); conclude();
  }
  function conclude() {
    if (!env) { X.result(null); return; }
    const E = env, s = soil(), t = E.t;
    const typ = s.sand ? `элсэнд ердийн φ′ 30–42° (Болтон: φ′ = φ′<sub>cv</sub> + 3I<sub>R</sub>)` : s.soft ? "OC шавар c′ 5–25 кПа" : "NC шавар φ′ 20–30°, c′ ≈ 0";
    let h = t === "UU" ? `UU: c<sub>u</sub> = <b>${E.cu.toFixed(1)} кПа</b> (q<sub>f</sub>/2 дундаж), φ<sub>u</sub> = <b>${E.phiU.toFixed(1)}°</b>` + (E.phiU > 3 ? " — φ<sub>u</sub> &gt; 0: дээж бүрэн ханаагүй (B &lt; 0.95)!" : " ≈ 0 — ханасан шаврын хүлээгдэх үр дүн.") + ` Харьцуулахад CU-аар тогтоосон c′, φ′ хэрэгтэй.`
      : `${t}: c′ = <b>${E.c.toFixed(1)} кПа</b>, φ′ = <b>${E.phi.toFixed(1)}°</b> (K<sub>f</sub>: t = ${E.a.toFixed(1)} + s′·${E.ta.toFixed(3)}${E.r2 != null ? `, R² = ${E.r2.toFixed(3)}` : ""}), M = ${E.M.toFixed(2)}` + (t === "CU" && E.phiT != null ? `; нийт хүчдэлээр c<sub>cu</sub> = ${E.cT.toFixed(1)} кПа, φ<sub>cu</sub> = ${E.phiT.toFixed(1)}°; c<sub>u</sub>/σ′<sub>3c</sub> ≈ ${E.cuRatio.toFixed(2)}` : "") + `. Жишээ: ${typ}.`;
    const last = specs[specs.length - 1]; if (last?.Af != null) h += ` A<sub>f</sub> = ${last.Af.toFixed(2)} → ${last.Af > 0.5 ? "агшилттай (NC шавар / сул элс)" : last.Af > 0 ? "бага зэрэг хэт нягтарсан" : "тэлэлттэй (хүчтэй OC / нягт элс)"}.`;
    if (specs.some((q) => q.B < 0.95 && q.test !== "UU")) h += " ⚠ Зарим дээжийн B &lt; 0.95 — u дутуу бүртгэгдэж φ′ гажина.";
    if (specs.some((q) => q.model && q.model.r > 1.5)) h += ` ⚠ Зүсэлтийн хурд хэт их (t<sub>f</sub> &lt; ${test() === "CD" ? "8.5" : "0.51"}·t₁₀₀) — ${test() === "CD" ? "хэсэгчилсэн шүүрэлт" : "сүвний даралт тэнцвэржээгүй"}, үр дүн найдваргүй.`;
    X.result(h);
  }
  /* ---- график ---- */
  const CH = {
    qe: { x: "Тэнхлэгийн хэв гажилт ε_a, %", y: "Девиатор хүчдэл q, кПа" },
    ue: { x: "Тэнхлэгийн хэв гажилт ε_a, %", y: "Сүвний даралт Δu, кПа  (CD: ε_v, %)" },
    mohr: { x: "Хэвийн хүчдэл σ, σ′, кПа", y: "Шүргэх хүчдэл τ, кПа" },
    path: { x: "s′ = (σ′₁ + σ′₃)/2, кПа", y: "t = (σ₁ − σ₃)/2, кПа" },
  };
  const SC = ["#2563eb", "#e11d48", "#16a34a", "#f59e0b"];
  function setChart() {
    const v = X.p.view, c = CH[v] || CH.qe, ser = [0, 1, 2, 3].map((i) => ({ n: `Дээж ${i + 1}`, c: SC[i] }));
    if (v === "mohr") ser.push({ n: "Нийт σ", c: "#94a3b8" }, { n: "Огтлолцол", c: "#0f172a" }, { n: "Нийт огтлолцол", c: "#7c3aed" });
    if (v === "path") ser.push({ n: "K_f шугам", c: "#0f172a" });
    X.chartCfg({ x: v === "ue" && test() === "CD" ? "Тэнхлэгийн хэв гажилт ε_a, %" : c.x, y: v === "ue" && test() === "CD" ? "Эзлэхүүний хэв гажилт ε_v, % (+ шахагдал)" : c.y, type: "line", series: ser, lines: v === "qe" && env?.t === "UU" ? [{ y: r1(2 * env.cu), n: "2c_u", c: "#e11d48" }] : [] });
    plotChart();
  }
  function circle(s3, s1, n = 24) { const c = (s1 + s3) / 2, R = (s1 - s3) / 2, p = []; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; p.push([r1(c - R * Math.cos(a)), r1(R * Math.sin(a))]); } return p; }
  function plotChart() {
    const v = X.p.view, all = specs.concat(sp && !sp.done && sp.data.length ? [sp] : []).slice(-4);
    for (let i = 0; i < 8; i++) X.plotSet(i, []);
    if (v === "qe") all.forEach((q, i) => X.plotSet(i, q.data.map((p) => [r2(p[0]), r1(p[1])])));
    else if (v === "ue") all.forEach((q, i) => X.plotSet(i, q.data.map((p) => [r2(p[0]), q.test === "CD" ? r3(p[3]) : r1(p[2])])));
    else if (v === "path") {
      all.forEach((q, i) => X.plotSet(i, q.data.filter((_, k) => k % 2 === 0).map((p) => [r1((q.s3e ?? q.s3) - p[2] + p[1] / 2), r1(p[1] / 2)])));
      if (env) { const xm = Math.max(50, ...all.map((q) => (q.s3 + (q.qf || 0)) * 1.1)); X.plotSet(4, [[0, r1(env.a)], [r1(xm), r1(env.a + env.ta * xm)]]); }
    } else if (v === "mohr") {
      const done = specs.slice(-4);
      done.forEach((q, i) => X.plotSet(i, circle(q.s3f, q.s1f)));
      if (done.length && done[0].test !== "CD") { let pts = []; done.forEach((q) => { pts = pts.concat(circle(q.s3, q.s3 + q.qf)); }); X.plotSet(4, pts); }
      if (env) { const xm = Math.max(...done.map((q) => Math.max(q.s1f, q.s3 + q.qf))) * 1.05, tp = Math.tan(env.phi * D2R); X.plotSet(5, [[0, r1(env.c)], [r1(xm), r1(env.c + tp * xm)]]);
        if (env.t === "UU") X.plotSet(6, [[0, r1(env.cu)], [r1(xm), r1(env.cu)]]); else if (env.phiT != null) X.plotSet(6, [[0, r1(env.cT)], [r1(xm), r1(env.cT + Math.tan(env.phiT * D2R) * xm)]]); }
    }
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, `${test()} · ${soil().n}`, 20, 30, { f: F(26, 800), c: "#7dd3fc" });
    const all = specs.concat(sp && !sp.done && sp.data.length ? [sp] : []).slice(-4);
    const qm = Math.max(50, ...all.flatMap((q) => q.data.map((p) => p[1]))) * 1.1;
    gplot(c, 10, 52, W / 2 - 10, H - 60, all.map((q, i) => ({ pts: q.data.map((p) => [p[0], p[1]]), c: SC[i], w: 4 })), { xr: [0, 20], yr: [0, qm], xl: "ε_a, %", yl: "q, кПа", fs: 20, bg: "#111827" });
    const um = Math.max(20, ...all.flatMap((q) => q.data.map((p) => Math.abs(q.test === "CD" ? p[3] * 20 : p[2])))) * 1.15;
    gplot(c, W / 2 + 4, 52, W / 2 - 14, H - 60, all.map((q, i) => ({ pts: q.data.map((p) => [p[0], q.test === "CD" ? p[3] : p[2]]), c: SC[i], w: 4 })), { xr: [0, 20], yr: test() === "CD" ? [-6, 6] : [-um, um], xl: "ε_a, %", yl: test() === "CD" ? "ε_v, %" : "Δu, кПа", fs: 20, bg: "#111827" });
    mon.refresh();
  }
  function refreshScreens() {
    const B = sp?.B, tl = tLab;
    setS(gCell.sc, [`σc ${cellPress().toFixed(0)} кПа`]); setS(gBack.sc, [`u_b ${BPof().toFixed(0)} · ΔV ${dvCons.toFixed(0)} мм³`]);
    setS(panel.scr, [`${qNow.toFixed(1)} кПа`, `ε ${eps.toFixed(2)} %`]);
    setL(lblC, st === "shear" ? `q = ${qNow.toFixed(1)} кПа · ε_a = ${eps.toFixed(2)} % · ${sp.test === "CD" ? `ε_v = ${evNow.toFixed(2)} %` : `Δu = ${uNow.toFixed(1)} кПа`}` : st === "cons" ? `Нягтруулалт: ΔV = ${dvCons.toFixed(0)} мм³ · t = ${tl < 100 ? tl.toFixed(1) : tl.toFixed(0)} мин` : st === "sat" ? "Ханаалт: арын даралт өсгөж байна…" : `Дээж ${specs.length + (sp?.done ? 1 : 1)} · ${test()} · σ′₃ = ${+X.p.s3} кПа` + (B ? ` · B = ${B.toFixed(2)}` : ""));
    setL(lblP, `u = ${(BPof() + uNow).toFixed(0)} кПа`);
    pptD.set((BPof() + uNow) / 1000);
    gCell.piston.scale.y = 0.4 + 0.5 * clamp(cellPress() / 1700, 0, 1); gBack.piston.scale.y = 0.3 + clamp(dvCons / 4000 + 0.3, 0, 0.6);
  }
  const g10 = gate(10), gS = gate(6);
  const I = {
    title: "Хөрсний механик: гурван тэнхлэгийн шахалтын туршилт (UU, CU, CD) — зүсэлтийн бат бэхийн нийт ба үр ашигт параметр",
    goal: "Цилиндр дээжийг камерын даралтад <b>ханаах (B ≥ 0.95), нягтруулах, зүсэх</b> шатаар туршиж девиатор хүчдэл–хэв гажилт, <b>сүвний усны даралт</b>/эзлэхүүний өөрчлөлтийг бичин; 3 дээжийн Морын тойргоор <b>c<sub>u</sub></b> (UU), <b>c′, φ′</b> (CU, CD)-ийг тодорхойлох; хүчдэлийн зам (p′–q), Скемптоны A параметрээр хэвийн ба хэт нягтарсан шавар, сул ба нягт элсний төлөвийг ялгах (ASTM D2850, D4767, D7181; ГОСТ 12248).",
    kit: ["Гурван тэнхлэгийн камер (Ø38/50 мм дээж)", "Ачааллын рам (хурд 0.0001–5 мм/мин), ачаалал мэдрэгч, LVDT", "Камерын ба арын даралтын удирдлага (GDS), сүвний даралт мэдрэгч, эзлэхүүн хэмжигч", "Резинэн мембран, O-цагираг, сүвэрхэг чулуу, шүүлтүүр цаас", "Дээж засагч"],
    theory: "<p><b>Хүчдэл:</b> σ<sub>1</sub> = σ<sub>3</sub> + q, q = F/A; талбайн засвар A = A<sub>0</sub>·(1 − ε<sub>v</sub>)/(1 − ε<sub>a</sub>). Үр ашигт хүчдэл σ′ = σ − u. Энд σ′<sub>3c</sub> = σ<sub>cell</sub> − u<sub>b</sub> — нягтруулах үр ашигт даралт (UU-д σ<sub>3</sub> = камерын даралт).</p>" +
      "<p><b>Ханаалт:</b> арын даралтаар агаарыг уусгаж B = Δu/Δσ<sub>3</sub> ≥ 0.95 болтол шалгана. <b>Нягтруулалт:</b> ΔV–t муруйгаас t<sub>100</sub> → зүсэлтийн хурд ε̇ = ε<sub>f</sub>/(F·t<sub>100</sub>) (CU: F ≈ 0.51; CD: F ≈ 8.5, хажуугийн шүүлтүүртэй).</p>" +
      "<p><b>Скемптон:</b> Δu = B·[Δσ<sub>3</sub> + A·(Δσ<sub>1</sub> − Δσ<sub>3</sub>)]; A<sub>f</sub>: NC шавар 0.5–1.0, бага OC 0–0.5, хүчтэй OC −0.5–0, сул элс &gt; 0.5, нягт элс &lt; 0 (тэлэлттэй).</p>" +
      "<p><b>Мор–Кулон:</b> τ = c′ + σ′·tan φ′. MIT: s′ = (σ′<sub>1</sub> + σ′<sub>3</sub>)/2, t = (σ<sub>1</sub> − σ<sub>3</sub>)/2; K<sub>f</sub> шугам t = a + s′·tan α → sin φ′ = tan α, c′ = a/cos φ′. Кембриж: M = q/p′ = 6·sin φ′/(3 − sin φ′). UU: φ<sub>u</sub> = 0, c<sub>u</sub> = q<sub>f</sub>/2. Эвдрэл: q-ийн оргил, σ′<sub>1</sub>/σ′<sub>3</sub>-ийн max эсвэл 15–20 % хэв гажилт. E<sub>50</sub> = q<sub>50</sub>/ε<sub>50</sub>.</p>" +
      "<p><b>Ердийн утга:</b> NC шавар φ′ 20–30°, c′ ≈ 0; OC шавар c′ 5–25 кПа; элс φ′ 30–42°; c<sub>u</sub>/σ′<sub>v</sub> ≈ 0.22 (NC). Загвар: Дункан–Чангийн гипербол q–ε (MC бат бэхээр хязгаарласан) + төлөвөөс хамаарсан сүвний даралт/дилатанс; элсний φ′ — Болтон (I<sub>R</sub> = D<sub>r</sub>(10 − ln p′) − 1). Нэг шавар хурдан ханаагүй UU-д φ = 0, харин сүвний даралтыг тооцвол φ′ ≈ 25° — туршилтын төрөл талбайн шүүрэлтийн нөхцөлтэй тохирох ёстой.</p>",
    safety: "Камерын даралт (≤ 1700 кПа) — акрил камерыг зөвшөөрөгдөх даралтаас хэтрүүлэхгүй, хамгаалалтын хаалт; даралтыг аажим буулгах; ачааллын рамын хөдлөх хэсэг.",
    steps: ["Дээжийг засаж мембран өмсгөн камерт суулгана", "Арын даралтаар ханааж B-г шалгана", "Камерын үр ашигт даралтад нягтруулж эзлэхүүний өөрчлөлт, t100-г бүртгэнэ", "Зүсэлтийг тогтмол хурдаар хийж q, u (эсвэл ΔV)-г бичнэ", "σ′3-ийн 3 утгад давтана", "Морын тойрог, хүчдэлийн замаар параметрүүдийг тодорхойлно"],
    params: [
      { k: "soil", n: "Хөрс", opts: Object.entries(SO).map(([k, v]) => [k, v.n]), v: "nc" },
      { k: "test", n: "Туршилт", opts: [["UU", "UU — нягтруулаагүй, шүүрэлтгүй"], ["CU", "CU (u хэмжинэ)"], ["CD", "CD — шүүрэлттэй"]], v: "CU" },
      { k: "s3", n: "σ₃ (CU/CD: σ′₃c = σ_cell − u_b)", u: "кПа", min: 25, max: 800, step: 25, v: 100 },
      { k: "BP", n: "Арын даралт u_b", u: "кПа", min: 0, max: 500, step: 10, v: 300 },
      { k: "rate", n: "Зүсэлтийн хурд", u: "%/мин", min: 0.001, max: 2, step: 0.001, v: 0.05 },
      { k: "sat", n: "Ханаалтын шат (арын даралт)", bool: true, v: true },
      { k: "size", n: "Дээж", opts: [["38", "Ø38 × 76 мм"], ["50", "Ø50 × 100 мм"]], v: "38" },
      { k: "view", n: "График", opts: [["qe", "q – ε_a"], ["ue", "Δu (ε_v) – ε_a"], ["mohr", "Морын тойрог, огтлолцол"], ["path", "Хүчдэлийн зам s′–t, K_f"]], v: "qe" },
    ],
    actions: [{ k: "sat", n: "Ханаах (B шалгах)", icon: "drop" }, { k: "cons", n: "Нягтруулах", icon: "play" }, { k: "shear", n: "Зүсэх (хурдасгасан)", pri: true, icon: "play" }, { k: "stop", n: "Эвдрэлд зогсоох", icon: "stop" }, { k: "next", n: "Дараагийн дээж", icon: "plus" }, { k: "env", n: "Огтлолцол татах", icon: "zap" }, { k: "auto", n: "3 дээжийг автоматаар", icon: "play" }],
    chart: { x: CH.qe.x, y: CH.qe.y, type: "line", series: [0, 1, 2, 3].map((i) => ({ n: `Дээж ${i + 1}`, c: SC[i] })) },
    cols: ["№", "σ3, кПа", "B", "q_f, кПа", "u_f, кПа", "A_f", "σ1′", "σ3′", "ε_f, %"],
    view: { pos: [-0.3, 5.8, 14.2], target: [-0.4, 2.3, -0.2] },
    reset() {
      st = "idle"; specs = []; env = null; auto = false; X.act("auto", { on: false }); tray.forEach((t) => (t.visible = false)); water.scale.y = 0.001;
      spM.color.copy(X.col(soil().col)); newSpec(); X.plotClear(); setChart(); X.result(null); X.step(0); drawMon(); refreshScreens();
    },
    onParam(k) {
      if (k === "soil" || k === "test" || k === "size") { I.reset(); X.clearRows(); return; }
      if (k === "view") { setChart(); return; }
      if (k === "s3" || k === "BP" || k === "sat") { if (cellPress() > 1700) X.note(`σ_cell = ${cellPress()} кПа > 1700 кПа — камерын хязгаар!`, true); if (sp && !sp.done && !sp.data.length && st === "idle") { if (k === "s3") { sp.s3 = +X.p.s3; sp.cons = null; } if (k !== "s3") sp.B = null; } }
      refreshScreens();
    },
    onAction(k) {
      if (k === "sat") startSat();
      else if (k === "cons") startCons();
      else if (k === "shear") startShear();
      else if (k === "stop") { if (st !== "shear") { X.p.stopF = !X.p.stopF; X.act("stop", { on: X.p.stopF }); X.note(X.p.stopF ? "Дараагийн зүсэлтийг оргилын дараа (+3 %) автоматаар зогсооно" : "20 % хэв гажилт хүртэл зүснэ"); return; } if (eps > sp.model.epF * 0.9 + 0.5) { st = "idle"; finishSpec(); X.note("Эвдрэлийн дараа зүсэлтийг зогсоолоо"); plotChart(); drawMon(); } else { X.p.stopF = true; X.act("stop", { on: true }); X.note("Оргил хараахан гараагүй — оргилын дараа автоматаар зогсооно"); } }
      else if (k === "next") { if (st !== "idle") return X.note("Шат дуусаагүй байна", true); if (!sp.done && sp.data.length) finishSpec(); const nx = Math.min(800, (+X.p.s3) * 2); X.setParam("s3", nx); newSpec(); X.note(`Шинэ дээж: σ′₃ = ${nx} кПа`); plotChart(); }
      else if (k === "env") { if (specs.length < 1) return X.note("Ядаж 1 (зөвлөмж 3) дээж зүснэ үү", true); fitEnv(); setChart(); }
      else if (k === "auto") { auto = !auto; X.act("auto", { on: auto }); if (auto && st === "idle") autoNext(); }
    },
    tick(dt) {
      if (st === "sat") {
        tq += dt; water.scale.y = Math.max(water.scale.y, clamp(tq / 1.2, 0.001, 1) * (CH_H - 0.05)); tLab = tq / 2.5 * 1440;
        if (tq >= 2.5) { sp.B = Bof(); sp.sat = true; st = "idle"; X.step(1); X.note(`Δσ₃ = 50 кПа → Δu = ${(sp.B * 50).toFixed(1)} кПа → B = ${sp.B.toFixed(3)}` + (sp.B < 0.95 ? " < 0.95 — арын даралтыг өсгө" : " ✓"), sp.B < 0.95); scrDirty = true; if (auto) autoNext(); }
      } else if (st === "cons") {
        tq += dt; const c = sp.cons, u = clamp(tq / 2.6, 0, 1), tt = 10 ** lerp(-1, lg(c.t100 * 1.5), u); tLab = tt;
        const Tv = tt / c.t100, U = Tv < 0.2 ? Math.sqrt(4 * Tv / Math.PI) * 0.86 : 1 - 0.85 * Math.exp(-2.47 * Tv); dvCons = c.dV * clamp(U, 0, 1);
        deform(c.ev / 3 * clamp(U, 0, 1), c.ev * clamp(U, 0, 1), 0);
        if (u >= 1) { st = "idle"; X.step(2); const m = makeModel(Object.assign({}, sp, { rate: +X.p.rate })); X.note(`ΔV = ${c.dV.toFixed(0)} мм³ (ε_v = ${c.ev.toFixed(2)} %), t₁₀₀ ≈ ${c.t100 < 60 ? c.t100.toFixed(1) + " мин" : (c.t100 / 60).toFixed(1) + " ц"} → зөвлөх хурд ≤ ${m.rReq.toFixed(4)} %/мин`); scrDirty = true; if (auto) autoNext(); }
      } else if (st === "shear") {
        tq += dt; const E1 = 20, de = dt * E1 / 7; const e0 = eps; eps = Math.min(E1, eps + de); tLab = eps / sp.rate;
        for (let e = Math.ceil(e0 / 0.25) * 0.25; e <= eps + 1e-9; e += 0.25) if (e > 0) sp.data.push(sample(e));
        const m = sp.model; qNow = m.qAt(eps); uNow = m.uAt(eps); evNow = m.evAt(eps);
        const mode = failMode(), pk = m.epF * 0.9; sh = mode === "plane" && eps > pk ? Math.min(0.12, (eps - pk) * 0.02) : 0;
        if (g10(dt)) { deform(eps, sp.test === "CD" ? evNow : 0, sh); plotChart(); drawMon(); }
        if (eps >= E1 || (X.p.stopF && eps > pk + 3)) { st = "idle"; deform(eps, sp.test === "CD" ? evNow : 0, sh); finishSpec(); plotChart(); drawMon(); X.note(`Дээж ${specs.length}: q_f = ${sp.qf.toFixed(1)} кПа, ε_f = ${sp.ef.toFixed(1)} %` + (sp.test !== "CD" ? `, u_f = ${sp.uf.toFixed(1)} кПа, A_f = ${sp.Af.toFixed(2)}` : "")); if (auto) autoNext(); }
      }
      if (gS(dt) || scrDirty) { refreshScreens(); scrDirty = false; }
    },
    read() {
      const r = env, d = sp;
      return [["σ_cell / u_b / u", `${cellPress()} / ${BPof()} / ${(BPof() + uNow).toFixed(0)}`, "кПа"], ["B", d?.B ? d.B.toFixed(3) : "—"], ["ΔV (нягтр.)", dvCons.toFixed(0), "мм³"], ["t₁₀₀", d?.cons ? (d.cons.t100 < 60 ? d.cons.t100.toFixed(1) + " мин" : (d.cons.t100 / 60).toFixed(1) + " ц") : "—"],
        ["q", qNow.toFixed(1), "кПа"], ["ε_a", eps.toFixed(2), "%"], ["A = Δu/q", d && d.test !== "CD" && qNow > 5 ? (uNow / qNow).toFixed(2) : "—"], ["Оргил q_f", specs.length ? specs[specs.length - 1].qf.toFixed(1) : "—", specs.length ? "кПа" : ""],
        ["c_u = q_f/2", r?.t === "UU" ? r.cu.toFixed(1) : specs.length && specs[specs.length - 1].test === "CU" ? (specs[specs.length - 1].qf / 2).toFixed(1) : "—", "кПа"], ["c′, φ′", r && r.t !== "UU" ? `${r.c.toFixed(1)} кПа, ${r.phi.toFixed(1)}°` : "—"],
        ["E₅₀", specs.length && specs[specs.length - 1].E50 ? specs[specs.length - 1].E50.toFixed(1) : "—", "МПа"], ["Эвдрэлийн хэлбэр", d ? (failMode() === "barrel" ? "торх (bulging)" : "зүсэлтийн хавтгай") : "—"]];
    },
    busy: () => st !== "idle",
    snap: () => ({ specs: specs.map((q) => ({ i: q.i, test: q.test, s3: q.s3, s3e: q.s3e, BP: q.BP, B: q.B, data: q.data.filter((_, k) => k % 2 === 0).map((p) => p.map((v) => +v.toFixed(3))), qf: q.qf, uf: q.uf, Af: q.Af, s1f: q.s1f, s3f: q.s3f, ef: q.ef, E50: q.E50, mode: q.mode, done: true })) }),
    load(s) {
      if (!s || !Array.isArray(s.specs)) return; specs = s.specs.map((q) => Object.assign({}, q)); st = "idle";
      tray.forEach((t, i) => (t.visible = i < specs.length)); newSpec(); if (specs.length >= 2) fitEnv(); plotChart(); drawMon();
    },
  };
  function autoNext() {
    if (!auto) return;
    if (sp.done) { if (specs.filter((q) => q.test === test()).length >= 3) { auto = false; X.act("auto", { on: false }); fitEnv(); setChart(); return; } X.setParam("s3", Math.min(800, +X.p.s3 * 2)); newSpec(); }
    if (!sp.B && X.p.sat) return startSat();
    if (sp.test !== "UU" && !sp.cons) return startCons();
    if (!sp.data.length) return startShear();
  }
  X.p.stopF = false;
  shadow(frame);
  return I;
};

/* ======================= spt — стандарт нэвтрэлтийн туршилт, шингэрэлт ======================= */
GE.spt = (X) => {
  // далд профайл: t — зузаан, м; k — sand | silt | clay | grav | fill | peat | rock; N1 — жинхэнэ (N₁)₆₀ (элс), N — N₆₀ (шавар); FC — нарийн ширхэг, %; g/gs — γ / γ_sat, кН/м³
  const SITES = {
    tuul: { n: "УБ-ын Туулын аллюви (хайрга — татгалзалт их)", L: [
      { t: 1.2, k: "fill", n: "Дүүргэмэл (хайрга, шавранцар, хог)", N1: 9, FC: 30, g: 18, gs: 19, c: "#8b7d6b" },
      { t: 1.8, k: "silt", n: "Элсэнцэр, бор, чийгтэй", N1: 11, FC: 55, g: 18.5, gs: 19.5, c: "#b59a72", pl: 6 },
      { t: 10.5, k: "grav", n: "Хайрга, элстэй, саарал (Туулын аллюви)", N1: 38, FC: 4, g: 20, gs: 21.5, c: "#a7a196" },
      { t: 20, k: "rock", n: "Өгөршсөн элсэн чулуу, улаавтар", N1: 90, FC: 15, g: 22, gs: 23, c: "#a0674b" }] },
    liq: { n: "Усаар ханасан нарийн элс (шингэрэх)", L: [
      { t: 1.0, k: "silt", n: "Ургамлын үе, элсэнцэр", N1: 6, FC: 60, g: 17, gs: 18.5, c: "#6b5a43", pl: 4 },
      { t: 6.0, k: "sand", n: "Нарийн элс, сул, саарал-шар", N1: 8, FC: 7, g: 17.5, gs: 19, c: "#d9c48f" },
      { t: 6.0, k: "sand", n: "Нарийн элс, дунд нягт", N1: 16, FC: 10, g: 18, gs: 19.5, c: "#ccb47e" },
      { t: 5.0, k: "sand", n: "Тоосорхог элс (SM)", N1: 19, FC: 26, g: 18.5, gs: 19.8, c: "#bca577" },
      { t: 20, k: "sand", n: "Дунд ширхэгт элс, нягт", N1: 36, FC: 5, g: 19.5, gs: 20.5, c: "#c9a86a" }] },
    soft: { n: "Зөөлөн шавар – элсний ээлжлэл", L: [
      { t: 3.0, k: "clay", n: "Шавар, зөөлөн пластик, хөх саарал", N: 4, FC: 90, g: 17.5, gs: 18, c: "#7c8a8f" },
      { t: 2.0, k: "sand", n: "Тоосорхог элс, сул", N1: 13, FC: 14, g: 18, gs: 19.3, c: "#c8b37e" },
      { t: 5.0, k: "clay", n: "Шавар, урсамтгай пластик, органиктай", N: 5, FC: 95, g: 17, gs: 17.5, c: "#5f6b6d" },
      { t: 3.0, k: "sand", n: "Дунд ширхэгт элс, дунд нягт", N1: 22, FC: 6, g: 18.5, gs: 20, c: "#d0b27a" },
      { t: 20, k: "clay", n: "Шавар, хатуу пластик", N: 19, FC: 85, g: 19.5, gs: 20, c: "#8f7058" }] },
    fill: { n: "Дүүргэсэн хөрс (гэр хороолол)", L: [
      { t: 4.0, k: "fill", n: "Хяналтгүй дүүргэмэл: хог, үнс, барилгын хаягдал", N1: 10, FC: 35, g: 16, gs: 18, c: "#6b6158", erratic: true },
      { t: 1.5, k: "peat", n: "Хүлэржсэн шавранцар, хар", N: 2, FC: 80, g: 13, gs: 14, c: "#3f3326" },
      { t: 25, k: "grav", n: "Хайрга-элс, дунд нягт", N1: 30, FC: 6, g: 19.5, gs: 21, c: "#a59c8c" }] },
  };
  const site = () => SITES[X.p.site] || SITES.liq;
  const HAM = { donut: { n: "Donut", ER: 45 }, safety: { n: "Safety", ER: 60 }, auto: { n: "Автомат (trip)", ER: 80 } };
  const YG = 3.6, ZF = 1.25, BHX = -3.0, GX0 = -7.6, GX1 = 1.6, RS = 0.6; // RS: машины масштаб (1 м = 0.6 нэгж)
  let S = YG / 17; const yOf = (z) => YG - z * S;
  /* ---- 3D: газрын зүсэлт ---- */
  const gW = GX1 - GX0, gD = 3.6;
  const [fcv, fc] = canvas(1400, 560), ftex = ctex(fcv);
  const soilBlk = X.add(X.box(gW, YG, gD, own(X, "#8a7556", { r: 1 })), (GX0 + GX1) / 2, 0, ZF - gD / 2 - 0.002);
  const face = new T.Mesh(new T.PlaneGeometry(gW, YG), new T.MeshStandardMaterial({ map: ftex, roughness: 0.95 })); face.position.set((GX0 + GX1) / 2, YG / 2, ZF + 0.001); X.add(face, (GX0 + GX1) / 2, YG / 2, ZF + 0.001);
  X.tag(face, "Газрын зүсэлт (далд профайл — туршилтаар тодруулна): давхарга, гүний усны түвшин (УГТ)");
  const grass = X.add(X.box(gW, 0.04, gD, own(X, "#7a8b4f", { r: 1 })), (GX0 + GX1) / 2, YG, ZF - gD / 2);
  /* ---- 3D: штанг, дээж авагч, шнек (зүсэлт дээр) ---- */
  const rodM = X.mat("#9aa3ad", { m: 0.85, r: 0.3 });
  const rodsG = rod(X, 0.045, rodM); X.add(rodsG, BHX, 0, ZF + 0.06);
  const spoonG = X.cyl(0.07, 0.07, 1, "#c7ccd4", { m: 0.8, r: 0.3 }); X.add(spoonG, BHX, 0, ZF + 0.06);
  const helixGeo = (() => { const pts = []; for (let i = 0; i <= 360; i++) { const a = i / 360 * 40 * TAU; pts.push(new T.Vector3(Math.cos(a) * 0.12, i / 360, Math.sin(a) * 0.12)); } return new T.TubeGeometry(new T.CatmullRomCurve3(pts), 720, 0.018, 5, false); })();
  const auger = new T.Group(); X.add(auger, BHX, 0, ZF + 0.06); const aug1 = new T.Mesh(helixGeo, X.mat("#4b5563", { m: 0.7, r: 0.35 })); auger.add(aug1); const augC = rod(X, 0.07, "#374151", { m: 0.7 }); auger.add(augC); auger.visible = false;
  X.tag(auger, "Хөндий иштэй шнек (hollow-stem auger) — цооногийг туршилтын гүн хүртэл өрөмдөнө");
  /* ---- 3D: өрмийн машин (М 1:17) ---- */
  const rig = new T.Group(); X.add(rig, BHX, YG + 0.02, ZF - 0.05);
  const crw = X.rbox(3.2, 0.5, 1.6, 0.1, "#1f2937", { r: 0.6 }); crw.position.set(1.3, 0, -1.0); rig.add(crw);
  const body = X.rbox(2.4, 0.9, 1.4, 0.08, "#ea580c", { m: 0.3, r: 0.45 }); body.position.set(1.5, 0.5, -1.0); rig.add(body);
  const cab = X.rbox(0.9, 0.9, 1.2, 0.08, "#f97316", { m: 0.3, r: 0.45 }); cab.position.set(2.3, 1.4, -1.0); rig.add(cab);
  const cw = X.box(0.7, 0.55, 1.0, own(X, "#1e293b", { op: 0.6, r: 0.1 })); cw.position.set(2.3, 1.62, -0.48); rig.add(cw);
  const mastH = 5.2;
  [-0.2, 0.2].forEach((dx) => { const r = X.box(0.1, mastH, 0.14, "#facc15", { m: 0.5, r: 0.4 }); r.position.set(dx, 0.5, -0.42); rig.add(r); });
  for (let i = 0; i < 9; i++) { const b = X.box(0.4, 0.04, 0.04, "#eab308", { m: 0.5 }); b.position.set(0, 0.8 + i * 0.58, -0.42); rig.add(b); }
  const crown = X.box(0.7, 0.25, 0.4, "#334155", { m: 0.5 }); crown.position.set(0, 0.5 + mastH, -0.42); rig.add(crown);
  const hydr = rod(X, 0.06, "#cbd5e1", { m: 0.9 }); rig.add(seg(hydr, 0.9, 0.9, -0.6, 0.1, 2.6, -0.5));
  X.tag(rig, "Өрмийн машин (гинжит, шнек/колонк өрөмдлөг) ба SPT-ийн автомат алх — М ≈ 1:17");
  const head = X.rbox(0.62, 0.45, 0.6, 0.05, "#334155", { m: 0.5, r: 0.4 }); rig.add(head); X.tag(head, "Эргүүлэх толгой (rotary head)");
  const hamG = new T.Group(); rig.add(hamG);
  const hframe = X.box(0.34, 1.0, 0.34, own(X, "#dc2626", { m: 0.35, r: 0.4, op: 0.45 })); hamG.add(hframe);
  const weight = X.cyl(0.14, 0.14, 0.28, "#111827", { m: 0.6, r: 0.35 }); hamG.add(weight);
  const anvil = X.cyl(0.1, 0.1, 0.12, "#6b7280", { m: 0.8, r: 0.3 }); hamG.add(anvil);
  X.tag(hamG, "SPT алх 63.5 кг, унах өндөр 760 мм; дөш (anvil) — штанг руу энерги дамжуулна");
  const cable = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 1, 6), X.mat("#111827")); cable.geometry.translate(0, 0.5, 0); rig.add(cable);
  const rodUp = rod(X, 0.035, rodM); rig.add(rodUp);
  const chalk = [0, 1, 2, 3].map(() => { const m = X.cyl(0.041, 0.041, 0.02, "#f8fafc", { r: 0.9, seg: 12 }); rig.add(m); return m; });
  X.tag(chalk[1], "Шохойн тэмдэг: 3 × 150 мм (эхний 150 мм — суулгалт)");
  /* ---- 3D: ширээ — хуваагддаг дээж авагч, савнууд ---- */
  const tb = table(X, 3.4, 1.6, 1.0, "#cbd5e1"); X.add(tb, 4.6, 0, 1.6);
  const halfP = new T.CylinderGeometry(0.11, 0.11, 2.0, 20, 1, true, 0, Math.PI); halfP.rotateZ(Math.PI / 2);
  const ssM = X.mat("#aeb6c0", { m: 0.8, r: 0.3, side: 2 });
  const ss1 = new T.Mesh(halfP, ssM), ss2 = new T.Mesh(halfP, ssM); X.add(ss1, 4.5, 1.1, 1.45); X.add(ss2, 4.5, 1.1, 1.75); ss2.rotation.x = Math.PI;
  const coreMat = own(X, "#c9a86a", { r: 0.9 }); const core = new T.Mesh(new T.CylinderGeometry(0.095, 0.095, 1, 18), coreMat); core.rotation.z = Math.PI / 2; X.add(core, 4.5, 1.08, 1.45); core.visible = false;
  X.tag(ss1, "Хуваагддаг дээж авагч (OD 51 мм, ID 35 мм) — нээж хөрсийг тодорхойлно");
  const jars = []; for (let i = 0; i < 10; i++) { const j = X.cyl(0.1, 0.1, 0.24, own(X, "#e2e8f0", { op: 0.7, r: 0.2 })); X.add(j, 3.2 + (i % 5) * 0.26, 1.0, 2.15 - Math.floor(i / 5) * 0.26); j.visible = false; jars.push(j); }
  const bd = board(X, 3.6, 3.4, { px: 900, y: 1.0 }); X.add(bd.g, 5.0, 0, -1.8, -0.2); X.tag(bd.g, "Геотехникийн багана: N, (N₁)₆₀ – гүн, FS_liq");
  X.add(plate(X, "Газар М ≈ 1:43 · Машин М ≈ 1:17", { w: 2.3, size: 44 }), -6.2, YG + 0.02, ZF - 0.4);
  const lblB = X.label("", [BHX + 0.2, YG + 4.3, ZF], { cls: "big" }), lblZ = X.label("", [BHX + 1.1, YG - 0.4, ZF + 0.1]);

  /* ---- профайл, засвар ---- */
  const zw = () => +X.p.gwt;
  function layerAt(z) { let a = 0; for (const l of site().L) { a += l.t; if (z < a) return l; } return site().L[site().L.length - 1]; }
  function sigV(z) { let s = 0, a = 0; for (const l of site().L) { const b = Math.min(z, a + l.t); if (b > a) { const dry = clamp(Math.min(b, zw()) - a, 0, b - a); s += l.g * dry + l.gs * (b - a - dry); } a += l.t; if (a >= z) break; } return s; }
  const sigE = (z) => sigV(z) - GAMW * Math.max(0, z - zw());
  const CB = (d) => d <= 115 ? 1.0 : d <= 150 ? 1.05 : 1.15, CR = (Lr) => Lr < 4 ? 0.75 : Lr < 6 ? 0.85 : Lr < 10 ? 0.95 : 1.0;
  // жинхэнэ N₆₀ (тухайн гүнд) → талбайн N
  function trueN60(z) { const l = layerAt(z); if (l.N != null) return l.N * (1 + 0.15 * SN("cl", X.p.site, Math.round(z * 10))); const CN = Math.min(1.7, Math.sqrt(100 / Math.max(5, sigE(z)))); return l.N1 * (1 + 0.12 * SN("n1", X.p.site, Math.round(z * 10))) / CN; }
  function blows(z, seq) {
    const l = layerAt(z), ER = HAM[X.p.ham].ER, d = +X.p.dia, Lr = z + 1.0, k = (ER / 60) * CB(d) * 1.0 * CR(Lr);
    let N = trueN60(z) / k, art = "";
    if (l.k === "grav") N *= 1 + 1.6 * UN("gr", X.p.site, seq) ** 3;
    if (l.erratic) N *= 0.4 + 1.8 * UN("er", X.p.site, seq);
    if (X.p.dirty) { N *= l.k === "clay" || l.k === "peat" ? 1.05 : 1.25; art = "шлам"; }
    if (X.p.head && z > zw() && (l.k === "sand" || l.k === "silt" || l.k === "grav")) { N *= 0.55; art = art ? art + ", ус" : "ус"; }
    N *= Math.exp(0.14 * SN("nz", X.p.site, seq));
    const inc = [0.4, 0.48, 0.52].map((f, i) => Math.max(0, Math.round(N * f * (1 + 0.12 * SN("inc", X.p.site, seq, i)))));
    // татгалзалт: 150 мм-т 50 цохилт эсвэл нийт 100
    const pen = [150, 150, 150]; let ref = false, tot = 0;
    for (let i = 0; i < 3; i++) { if (inc[i] > 50) { pen[i] = Math.max(10, Math.round(150 * 50 / inc[i])); inc[i] = 50; ref = true; for (let j = i + 1; j < 3; j++) { inc[j] = 0; pen[j] = 0; } break; } tot += inc[i]; if (tot > 100) { ref = true; break; } }
    return { inc, pen, ref, Nfield: ref ? null : inc[1] + inc[2], ER, d, Lr, art };
  }
  const MSF = () => 10 ** 2.24 / (+X.p.M) ** 2.56;
  function interp(t) {
    const z = t.z, l = layerAt(z), sv = sigV(z), se = sigE(z), CN = Math.min(1.7, Math.sqrt(100 / Math.max(5, se)));
    const Nf = t.ref ? Math.round(50 * 300 / Math.max(10, t.pen[1] + t.pen[2] || t.pen[0])) : t.N;
    const N60 = Nf * (t.ER / 60) * CB(t.d) * 1.0 * CR(t.Lr), N160 = CN * N60, out = { sv, se, CN, N60, N160, CB: CB(t.d), CR: CR(t.Lr), l };
    const sandy = l.k === "sand" || l.k === "grav" || (l.k === "silt" && (l.pl ?? 0) < 7) || (l.k === "fill");
    if (sandy) { out.Dr = Math.min(1, Math.sqrt(N160 / 46)); out.phiP = 27.1 + 0.3 * N160 - 0.00054 * N160 * N160; out.phiH = Math.sqrt(20 * N160) + 20; out.term = N60 < 4 ? "маш сул" : N60 < 10 ? "сул" : N60 < 30 ? "дунд нягт" : N60 < 50 ? "нягт" : "маш нягт"; }
    else { out.cu = 5 * N60; out.term = N60 < 2 ? "маш зөөлөн" : N60 < 4 ? "зөөлөн" : N60 < 8 ? "дунд" : N60 < 15 ? "хатуувтар" : N60 < 30 ? "маш хатуувтар" : "хатуу"; }
    // шингэрэлт (Youd et al. 2001)
    if (X.p.liqOn && sandy && z > zw() && z <= 20 && l.k !== "rock" && !t.ref) {
      const FC = l.FC, a = FC <= 5 ? 0 : FC < 35 ? Math.exp(1.76 - 190 / (FC * FC)) : 5, b = FC <= 5 ? 1 : FC < 35 ? 0.99 + FC ** 1.5 / 1000 : 1.2, Ncs = a + b * N160;
      const rd = z <= 9.15 ? 1 - 0.00765 * z : 1.174 - 0.0267 * z, CSR = 0.65 * (+X.p.amax) * (sv / se) * rd;
      const CRR = Ncs < 30 ? 1 / (34 - Ncs) + Ncs / 135 + 50 / (10 * Ncs + 45) ** 2 - 1 / 200 : Infinity;
      Object.assign(out, { Ncs, rd, CSR, CRR, FS: CRR === Infinity ? Infinity : CRR * MSF() / CSR });
    }
    return out;
  }
  const qa = () => { const B = +X.p.B, Df = 1.5, Kd = Math.min(1.33, 1 + 0.33 * Df / B), sel = tests.filter((t) => t.z >= Df - 0.01 && t.z <= Df + Math.max(B, 1.5) + 0.01).map((t) => interp(t).N60); if (!sel.length) return null; const N = sel.reduce((a, v) => a + v, 0) / sel.length; return { N, q: B <= 1.2 ? 12 * N * Kd : 8 * N * ((B + 0.3) / B) ** 2 * Kd, Kd }; };
  function liqSum() { let H = 0, LPI = 0; const I2 = tests.map((t) => ({ t, r: interp(t) })); I2.forEach(({ t, r }, i) => { if (!Number.isFinite(r.FS)) return; const dz = +X.p.int; if (r.FS < 1) H += dz; if (t.z <= 20) LPI += Math.max(0, 1 - r.FS) * (10 - 0.5 * t.z) * dz; void i; }); return { H, LPI }; }

  /* ---- төлөв ---- */
  let st = "idle", tq = 0, zHole = 0, zDrill = 0, cur = null, tests = [], bl = 0, bk = 0, pen = 0, ph = 0, liqDone = false, corrDone = false, auto = false, dirtyF = true, nOpen = 0, seq = 0;
  const testDepths = () => { const out = [], d = +X.p.int; for (let z = d; z <= +X.p.zmax + 1e-6; z += d) out.push(+z.toFixed(2)); return out; };
  const nextZ = () => testDepths().find((z) => z > zHole - 1e-6 && !tests.some((t) => Math.abs(t.z - z) < 1e-6));
  function startDrill() {
    if (st !== "idle") return X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true);
    if (cur && !cur.rec) return X.note("Одоогийн туршилтыг бүртгэнэ үү («Бүртгэх»)", true);
    const z = nextZ(); if (z == null) return X.note(`Хамгийн их гүн ${X.p.zmax} м-т хүрлээ — засвар, шингэрэлтийн тооцоог хийнэ`, true);
    zDrill = z; st = "drill"; tq = 0; cur = null; core.visible = false;
  }
  function startDrive() {
    if (st !== "idle") return X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true);
    if (cur && !cur.rec) return X.note("Энэ гүний туршилт хийгдсэн — дээж авагчийг нээж, бүртгэнэ үү", true);
    const z = zHole; if (z < 0.5 || tests.some((t) => Math.abs(t.z - z) < 1e-6)) return X.note("Эхлээд дараагийн туршилтын гүн хүртэл өрөмдөнө", true);
    seq++; ss2.position.z = 1.75; core.visible = false; const b = blows(z, seq); cur = Object.assign({ z, rec: false, opened: false }, b, { N: b.Nfield });
    st = "drive"; tq = 0; bl = 0; bk = 0; pen = 0; ph = 0;
  }
  function openSpoon() {
    if (st !== "idle" || !cur || cur.opened == null) return X.note("Эхлээд дээж авагчийг цохиж оруулна уу", true);
    if (cur.opened) return X.note("Дээж авагч аль хэдийн нээгдсэн");
    cur.opened = true; nOpen++; const l = layerAt(cur.z + 0.2), wet = cur.z > zw() ? "нойтон (УГТ-аас доош)" : "чийгтэй";
    coreMat.color.copy(X.col(l.c)); core.visible = true; const rec = clamp(0.55 + 0.4 * UN("rec", X.p.site, seq) - (l.k === "grav" ? 0.25 : 0), 0.15, 0.98); core.scale.y = 1.9 * rec; core.position.x = 4.5 - (1 - rec) * 0.95;
    for (let i = 0; i < jars.length; i++) jars[i].visible = i < nOpen; jars[(nOpen - 1) % jars.length].material.color?.copy?.(X.col(l.c));
    ss2.position.z = 1.85; ss2.rotation.x = Math.PI;
    cur.desc = l.n; X.step(3);
    X.note(`${cur.z.toFixed(1)}–${(cur.z + 0.45).toFixed(2)} м: ${l.n}, ${wet}; гарц ${(rec * 100).toFixed(0)} % — дээж №${nOpen}` + (cur.art ? ` · ⚠ ${cur.art === "шлам" ? "ёроолд ~0.2 м шлам байсан" : "цооногт усны түвшин буурсан — ёроол хөөрсөн байж болзошгүй"}` : ""), !!cur.art);
  }
  function record() {
    if (!cur || cur.rec) return X.note("Бүртгэх шинэ туршилт алга", true);
    if (st !== "idle") return X.note("Цохилт дуусаагүй байна", true);
    if (!cur.opened) X.note("Дээжийг нээж тодорхойлолгүй бүртгэлээ — хөрсний нэрийг багана дээр «?»-ээр тэмдэглэнэ", true);
    cur.rec = true; tests.push(cur); tests.sort((a, b) => a.z - b.z); X.step(4); rebuildRows(); dirtyF = true; X.sync();
    if (tests.length >= 3 && !corrDone) X.note("Засвар хийхэд бэлэн — «Засвар тооцоолох»");
  }
  function rebuildRows() {
    X.clearRows();
    tests.forEach((t) => { const r = interp(t), inc = t.inc.map((v, i) => t.pen[i] && t.pen[i] < 150 ? `${v}/${t.pen[i]}мм` : String(v)).join("–");
      X.row([t.z.toFixed(2), inc, t.ref ? "татгалзалт" : String(t.N), corrDone ? r1(r.N60) : "—", corrDone ? r1(r.se) : "—", corrDone ? r1(r.N160) : "—", t.opened ? r.l.n.split(",")[0] : "?", liqDone && r.FS != null ? (Number.isFinite(r.FS) ? r2(r.FS) : "∞") : "—"]); });
    plotChart(); conclude();
  }
  function conclude() {
    if (!corrDone || !tests.length) { X.result(null); return; }
    const q = qa(), L2 = liqDone ? liqSum() : null, sand = tests.map(interp).filter((r) => r.Dr != null), clay = tests.map(interp).filter((r) => r.cu != null);
    let h = `${tests.length} туршилт, ${HAM[X.p.ham].n} алх (ER ${HAM[X.p.ham].ER} %), Ø${X.p.dia} мм. `;
    if (sand.length) { const m = sand.reduce((a, r) => a + r.N160, 0) / sand.length; h += `Элсэрхэг үе: (N₁)₆₀ ≈ <b>${m.toFixed(1)}</b>, D<sub>r</sub> ≈ ${(Math.min(1, Math.sqrt(m / 46)) * 100).toFixed(0)} %, φ′ ≈ ${(27.1 + 0.3 * m - 0.00054 * m * m).toFixed(1)}° (PHT) / ${(Math.sqrt(20 * m) + 20).toFixed(1)}° (Хатанака–Учида). `; }
    if (clay.length) { const m = clay.reduce((a, r) => a + r.cu, 0) / clay.length; h += `Шаварлаг үе: c<sub>u</sub> ≈ <b>${m.toFixed(0)} кПа</b> (4–6·N₆₀). `; }
    if (q) h += `Мейерхоф (25 мм суулт): B = ${X.p.B} м, N̄₆₀ = ${q.N.toFixed(1)} → q<sub>a</sub> ≈ <b>${q.q.toFixed(0)} кПа</b>. `;
    if (L2) h += `Шингэрэлт (a<sub>max</sub> = ${X.p.amax}g, M = ${X.p.M}, MSF = ${MSF().toFixed(2)}): FS &lt; 1 зузаан <b>${L2.H.toFixed(1)} м</b>, LPI = <b>${L2.LPI.toFixed(1)}</b> (${L2.LPI > 15 ? "маш өндөр" : L2.LPI > 5 ? "өндөр" : L2.LPI > 0 ? "бага" : "эрсдэлгүй"}). `;
    if (tests.some((t) => t.ref)) h += "⚠ Татгалзалт — хайрганд N төлөөлөхгүй (чулуу дээж авагчийн аманд тээглэнэ). ";
    if (tests.some((t) => t.art)) h += "⚠ Зарим туршилтад муу практикийн нөлөө (шлам / усны түвшин) — N гажсан. ";
    X.result(h);
  }
  /* ---- график ---- */
  const CH = {
    prof: { x: "N, N₆₀, (N₁)₆₀ — цохилт / 300 мм", y: "Гүн −z, м", series: [{ n: "N (талбай)", c: "#94a3b8" }, { n: "N₆₀", c: "#2563eb" }, { n: "(N₁)₆₀", c: "#e11d48" }] },
    fs: { x: "Шингэрэлтийн аюулгүйн коэффициент FS", y: "Гүн −z, м", series: [{ n: "FS_liq", c: "#e11d48" }, { n: "FS = 1", c: "#0f172a" }] },
    csr: { x: "(N₁)₆₀cs", y: "CSR (M = 7.5-д шилжүүлсэн), CRR₇.₅", series: [{ n: "CRR₇.₅ (Youd 2001)", c: "#0f172a" }, { n: "Шингэрнэ (FS < 1)", c: "#e11d48" }, { n: "Шингэрэхгүй", c: "#16a34a" }] },
  };
  function setChart() { const c = CH[X.p.view] || CH.prof; X.chartCfg({ x: c.x, y: c.y, type: "both", series: c.series, lines: [], xr: X.p.view === "fs" ? [0, 3] : X.p.view === "csr" ? [0, 40] : undefined, yr: X.p.view === "csr" ? [0, 0.6] : undefined }); plotChart(); }
  function plotChart() {
    const v = X.p.view, R = tests.map((t) => ({ t, r: interp(t) }));
    for (let i = 0; i < 3; i++) X.plotSet(i, []);
    if (v === "prof") { X.plotSet(0, R.filter(({ t }) => !t.ref).map(({ t }) => [t.N, -t.z])); if (corrDone) { X.plotSet(1, R.map(({ t, r }) => [r1(r.N60), -t.z])); X.plotSet(2, R.map(({ t, r }) => [r1(r.N160), -t.z])); } }
    else if (v === "fs") { if (liqDone) { X.plotSet(0, R.filter(({ r }) => r.FS != null).map(({ t, r }) => [r2(Math.min(3, r.FS)), -t.z])); X.plotSet(1, [[1, 0], [1, -(+X.p.zmax)]]); } }
    else { const c = []; for (let n = 0; n <= 29.5; n += 1) c.push([n, r3(1 / (34 - n) + n / 135 + 50 / (10 * n + 45) ** 2 - 1 / 200)]); X.plotSet(0, c);
      if (liqDone) { const P = R.filter(({ r }) => r.FS != null && r.CSR != null); X.plotSet(1, P.filter(({ r }) => r.FS < 1).map(({ r }) => [r1(Math.min(40, r.Ncs)), r3(r.CSR / MSF())])); X.plotSet(2, P.filter(({ r }) => r.FS >= 1).map(({ r }) => [r1(Math.min(40, r.Ncs)), r3(r.CSR / MSF())])); } }
  }
  function drawFace() {
    const c = fc, W = 1400, H = 560, sc = H / YG, zmx = YG / S, py = (z) => z / zmx * H, s = site();
    let a = 0; s.L.forEach((l, i) => { const y0 = py(a), y1 = py(Math.min(zmx, a + l.t)); if (y0 < H) { c.fillStyle = l.c; c.fillRect(0, y0, W, y1 - y0); soilPat(c, l.k === "fill" ? "fill" : l.k, 0, y0, W, y1, i + 3, 1.3); c.strokeStyle = "rgba(0,0,0,.35)"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, y1); c.lineTo(W, y1); c.stroke(); } a += l.t; });
    // УГТ
    const yw = py(zw()); c.fillStyle = "rgba(37,99,235,.13)"; c.fillRect(0, yw, W, H - yw); c.strokeStyle = "#1d4ed8"; c.lineWidth = 4; c.setLineDash([18, 10]); c.beginPath(); c.moveTo(0, yw); c.lineTo(W, yw); c.stroke(); c.setLineDash([]);
    txt(c, `▽ УГТ ${zw().toFixed(1)} м`, W - 20, yw - 18, { f: F(26, 800), c: "#1d4ed8", a: "right", halo: "#fff", hw: 5 });
    // гүний шугам
    c.fillStyle = "rgba(255,255,255,.85)"; c.fillRect(0, 0, 70, H);
    for (let z = 0; z <= zmx; z += 2) { const y = py(z); c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.beginPath(); c.moveTo(48, y); c.lineTo(70, y); c.stroke(); txt(c, String(z), 40, y + (z === 0 ? 12 : 0), { f: F(22, 800), a: "right" }); }
    txt(c, "м", 14, H - 14, { f: F(20, 700) });
    // цооног
    const bx = (BHX - GX0) / gW * W; c.fillStyle = "#1c140d"; c.fillRect(bx - 10, 0, 20, py(zHole));
    tests.forEach((t) => { const y = py(t.z); c.fillStyle = "#facc15"; c.fillRect(bx + 14, y, 10, py(t.z + 0.45) - y); txt(c, t.ref ? "50/…" : `N=${t.N}`, bx + 30, y + 8, { f: F(20, 800), c: "#fef3c7", halo: "#1f2937", hw: 4 }); });
    void sc; ftex.needsUpdate = true;
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      txt(c, "Геотехникийн багана", 20, 30, { f: F(30, 800) });
      const zmx = +X.p.zmax + 1, colX = 20, colW = 90, top = 62, hh = H - 130, py = (z) => top + z / zmx * hh;
      let a = 0; site().L.forEach((l, i) => { const y0 = py(a), y1 = py(Math.min(zmx, a + l.t)); if (y0 < top + hh) { const known = tests.some((t) => t.opened && t.z >= a - 0.01 && t.z < a + l.t); c.fillStyle = known ? l.c : "#e2e8f0"; c.fillRect(colX, y0, colW, y1 - y0); if (known) soilPat(c, l.k, colX, y0, colX + colW, y1, i, 1); c.strokeStyle = "#475569"; c.strokeRect(colX, y0, colW, y1 - y0); } a += l.t; });
      c.strokeStyle = "#1d4ed8"; c.lineWidth = 3; c.beginPath(); c.moveTo(colX - 6, py(zw())); c.lineTo(colX + colW + 6, py(zw())); c.stroke(); txt(c, "▽", colX + colW + 8, py(zw()), { f: F(22, 800), c: "#1d4ed8" });
      const R = tests.map((t) => ({ t, r: interp(t) })), nmax = Math.max(30, ...R.map(({ t, r }) => Math.max(t.N || 50, r.N160 || 0))) * 1.1;
      gplot(c, 130, 50, W - 140, H - 60, [{ pts: R.filter(({ t }) => !t.ref).map(({ t }) => [t.N, t.z]), c: "#94a3b8", dots: 7, w: 3 }, { pts: corrDone ? R.map(({ t, r }) => [r.N160, t.z]) : [], c: "#e11d48", dots: 7, w: 3 }], { xr: [0, nmax], yr: [0, zmx], inv: true, xl: "N  ·  (N₁)₆₀", yl: "Гүн z, м", fs: 20,
        over: (sx, sy) => { if (liqDone) R.forEach(({ t, r }) => { if (r.FS != null && r.FS < 1) { c.fillStyle = "rgba(225,29,72,.18)"; c.fillRect(sx(0), sy(t.z - 0.5), sx(nmax) - sx(0), sy(t.z + 0.5) - sy(t.z - 0.5)); txt(c, `FS ${r.FS.toFixed(2)}`, sx(nmax) - 8, sy(t.z), { f: F(18, 800), c: "#be123c", a: "right" }); } }); } });
      txt(c, "● N   ● (N₁)₆₀   ▒ FS < 1", 140, H - 12, { f: F(18, 700), c: "#475569" });
    });
  }
  function rigPose(zTip, liftH) {
    // штангийн дээд тал (газраас дээш RS масштабаар): тестийн эхэнд 1.0 м цухуйна
    const pTop = zTip, stick = 1.0 - (cur && st !== "drill" ? pen / 1000 : 0), yTop = stick * RS;
    seg(rodsG, BHX, YG, ZF + 0.06, BHX, yOf(Math.max(0.01, pTop - 0.45)), ZF + 0.06); spoonG.position.y = yOf(pTop); spoonG.scale.y = Math.max(0.01, 0.45 * S);
    seg(rodUp, 0, 0, 0, 0, yTop + 0.12, 0); anvil.position.y = yTop; hframe.position.y = yTop + 0.12; weight.position.y = yTop + 0.14 + liftH * 0.76 * RS;
    hamG.position.set(0, 0, 0); hamG.visible = st !== "drill";
    const pm = cur && st !== "drill" ? pen / 1000 : 0; chalk.forEach((m, i) => { m.position.y = (i * 0.15 - pm) * RS; m.visible = st !== "drill" && m.position.y > -0.005; }); rodUp.visible = st !== "drill";
    cable.position.set(0, yTop + 0.42 + liftH * 0.76 * RS, 0); cable.scale.y = Math.max(0.01, 0.5 + mastH - (yTop + 0.42 + liftH * 0.76 * RS));
    head.position.set(0, st === "drill" ? 0.75 : 0.5 + mastH - 0.7, -0.15);
  }
  const g8 = gate(8);
  const I = {
    title: "Геотехникийн хээрийн туршилт: стандарт нэвтрэлтийн туршилт (SPT), N₆₀ засвар, хөрсний шинж, шингэрэлтийн эрсдэл",
    goal: "Цооногт 63.5 кг алхыг 760 мм-ээс унагаж хуваагддаг дээж авагчийг 3 × 150 мм нэвтрүүлэх цохилтыг тоолж <b>N</b>-ийг тодорхойлох; энерги, цооногийн диаметр, штангийн урт, хэт ачааллын засвараар <b>N₆₀, (N₁)₆₀</b>-ийг гаргаж элсний харьцангуй нягт, φ′, шаврын c<sub>u</sub>, зөвшөөрөгдөх даацыг үнэлэх; газар хөдлөлтийн үеийн <b>шингэрэлтийн аюулгүйн коэффициент</b>-ийг гүнээр тооцож геотехникийн багана байгуулах (ASTM D1586, D6066).",
    kit: ["Өрмийн машин (шнек/колонк)", "SPT алх (автомат trip/donut/safety), дөш, штанг AW", "Хуваагддаг дээж авагч (OD 51 мм, ID 35 мм), баригч", "Тууз, шохой (150 мм тэмдэг)", "Дээжийн сав, шошго", "Усны түвшин хэмжигч", "Бичиглэлийн маягт"],
    theory: "<p><b>N</b> — 2 ба 3-р 150 мм-ийн цохилтын нийлбэр (эхний 150 мм — суулгалт). Татгалзалт: 150 мм-т 50 цохилт эсвэл нийт 100.</p>" +
      "<p><b>Засвар:</b> N<sub>60</sub> = N·(ER/60)·C<sub>B</sub>·C<sub>S</sub>·C<sub>R</sub>; ER: donut 45 %, safety 60 %, автомат 80 %; C<sub>B</sub> 1.0 (65–115 мм), 1.05 (150), 1.15 (200); C<sub>S</sub> 1.0 (доторлогоотой) / 1.2; C<sub>R</sub> 0.75 (&lt; 4 м), 0.85 (4–6), 0.95 (6–10), 1.0 (&gt; 10). (N<sub>1</sub>)<sub>60</sub> = C<sub>N</sub>·N<sub>60</sub>, C<sub>N</sub> = (100/σ′<sub>v</sub>)<sup>0.5</sup> ≤ 1.7.</p>" +
      "<p><b>Элс:</b> D<sub>r</sub> ≈ √((N<sub>1</sub>)<sub>60</sub>/46)·100 % (Скемптон: (N<sub>1</sub>)<sub>60</sub>/D<sub>r</sub>² ≈ 60); φ′ ≈ 27.1 + 0.3·(N<sub>1</sub>)<sub>60</sub> − 0.00054·(N<sub>1</sub>)<sub>60</sub>² (Пек–Хансон–Торнберн/Вольф) эсвэл √(20·(N<sub>1</sub>)<sub>60</sub>) + 20 (Хатанака–Учида). Нягт: 0–4 маш сул, 4–10 сул, 10–30 дунд, 30–50 нягт, &gt; 50 маш нягт. <b>Шавар:</b> c<sub>u</sub> ≈ (4–6)·N<sub>60</sub> кПа; &lt; 2 маш зөөлөн … &gt; 30 хатуу.</p>" +
      "<p><b>Даац</b> (Мейерхоф, 25 мм суулт): q<sub>a</sub> = 12·N·K<sub>d</sub> (B ≤ 1.2 м), = 8·N·((B + 0.3)/B)²·K<sub>d</sub> кПа, K<sub>d</sub> = 1 + 0.33·D<sub>f</sub>/B ≤ 1.33 (D<sub>f</sub> = 1.5 м).</p>" +
      "<p><b>Шингэрэлт</b> (Youd et al. 2001): CSR = 0.65·(a<sub>max</sub>/g)·(σ<sub>v</sub>/σ′<sub>v</sub>)·r<sub>d</sub>, r<sub>d</sub> = 1 − 0.00765z (z ≤ 9.15 м), 1.174 − 0.0267z (23 м хүртэл); CRR<sub>7.5</sub> = 1/(34 − N) + N/135 + 50/(10N + 45)² − 1/200, N = (N<sub>1</sub>)<sub>60cs</sub> &lt; 30 (нарийн ширхгийн засвар α, β); MSF = 10<sup>2.24</sup>/M<sup>2.56</sup>; FS = CRR<sub>7.5</sub>·MSF/CSR (&lt; 1 шингэрнэ; зөвхөн УГТ-аас доорх ханасан элс, тоосорхог элс). LPI = Σ(1 − FS)·(10 − 0.5z)·Δz (Ивасаки).</p>" +
      "<p><b>Ойлголт:</b> N нь алхны энерги, хэт ачааллын засвар хийгдэх хүртэл хөрсний шинж биш — нэг элс өөр машинаар 12 эсвэл 20 цохилт өгнө; (N<sub>1</sub>)<sub>60</sub> ≈ 15-аас бага ус ханасан сул элс газар хөдлөлтөөр шингэрнэ.</p>",
    safety: "Унах алх, эргэх штангаас зайтай зогсох; өрмийн машины тогтворжилт; газар доорх шугам сүлжээг урьдчилан тодруулах; цооногийн амыг таглах.",
    steps: ["Цооногийг туршилтын гүн хүртэл өрөмдөж ёроолыг цэвэрлэнэ", "Дээж авагчийг буулгаж штанг дээр 3 × 150 мм тэмдэглэнэ", "Алхыг 760 мм-ээс унагаж 150 мм тутмын цохилтыг тоолно", "Дээж авагчийг гаргаж хөрсийг тодорхойлон дээж авна", "1.5 м тутам давтаж N–гүний график байгуулна", "Засвар хийж хөрсний шинж, даац, шингэрэлтийн FS-ийг тооцоолно"],
    params: [
      { k: "site", n: "Талбай", opts: Object.entries(SITES).map(([k, v]) => [k, v.n]), v: "liq" },
      { k: "ham", n: "Алх", opts: [["donut", "Donut (ER 45 %)"], ["safety", "Safety (ER 60 %)"], ["auto", "Автомат (ER 80 %)"]], v: "auto" },
      { k: "dia", n: "Цооногийн диаметр", opts: [["76", "76 мм"], ["115", "115 мм"], ["150", "150 мм"], ["200", "200 мм"]], v: "115" },
      { k: "gwt", n: "УГТ-ын гүн", u: "м", min: 0.5, max: 15, step: 0.1, v: 3 },
      { k: "int", n: "Туршилтын алхам", opts: [["1", "1 м"], ["1.5", "1.5 м"], ["2", "2 м"]], v: "1.5" },
      { k: "zmax", n: "Хамгийн их гүн", u: "м", min: 6, max: 30, step: 1, v: 15 },
      { k: "amax", n: "a_max (УБ VII–VIII балл ≈ 0.2)", u: "g", min: 0.05, max: 0.4, step: 0.01, v: 0.2 },
      { k: "M", n: "Газар хөдлөлтийн магнитуд M", u: "", min: 5.5, max: 8, step: 0.1, v: 7 },
      { k: "B", n: "Суурийн өргөн B", u: "м", min: 0.6, max: 4, step: 0.1, v: 1.5 },
      { k: "dirty", n: "Муу практик: ёроолыг цэвэрлээгүй", bool: true, v: false },
      { k: "head", n: "Муу практик: цооногт усны түвшин бариагүй", bool: true, v: false },
      { k: "view", n: "График", opts: [["prof", "N, (N₁)₆₀ – гүн"], ["fs", "FS_liq – гүн"], ["csr", "CSR – (N₁)₆₀cs, CRR муруй"]], v: "prof" },
    ],
    actions: [{ k: "drill", n: "Дараагийн гүн хүртэл өрөмдөх", icon: "play" }, { k: "drive", n: "Дээж авагчийг цохих", pri: true, icon: "play" }, { k: "open", n: "Дээж авагчийг нээх (хөрс тодорхойлох)", icon: "eye" }, { k: "rec", n: "Бүртгэх", icon: "plus" }, { k: "corr", n: "Засвар тооцоолох", icon: "zap" }, { k: "liq", n: "Шингэрэлтийн шинжилгээ", icon: "zap" }, { k: "auto", n: "Бүх цооногийг автоматаар", icon: "play" }],
    chart: { x: CH.prof.x, y: CH.prof.y, type: "both", series: CH.prof.series },
    cols: ["Гүн, м", "150 мм тутмын цохилт", "N", "N₆₀", "σ′v, кПа", "(N₁)₆₀", "Хөрс", "FS"],
    view: { pos: [-0.8, 7.6, 18.6], target: [-1.0, 4.3, -0.3] },
    reset() {
      st = "idle"; zHole = 0; cur = null; tests = []; liqDone = corrDone = false; auto = false; nOpen = 0; seq = 0; X.act("auto", { on: false }); X.p.liqOn = false;
      S = YG / (+X.p.zmax + 2); core.visible = false; jars.forEach((j) => (j.visible = false)); X.clearRows(); X.plotClear(); setChart(); X.result(null); drawFace(); drawBoard(); rigPose(0, 0);
    },
    onParam(k) {
      if (k === "site" || k === "zmax" || k === "int") { I.reset(); return; }
      if (k === "view") { setChart(); return; }
      if (k === "gwt") { drawFace(); }
      if (tests.length) rebuildRows(); drawBoard();
    },
    onAction(k) {
      if (k === "drill") startDrill();
      else if (k === "drive") startDrive();
      else if (k === "open") openSpoon();
      else if (k === "rec") record();
      else if (k === "corr") { if (!tests.length) return X.note("Бүртгэсэн туршилт алга", true); corrDone = true; X.step(5); rebuildRows(); drawBoard(); X.note(`C_N, C_R, C_B = ${CB(+X.p.dia)}, ER/60 = ${(HAM[X.p.ham].ER / 60).toFixed(2)} засвар хийгдлээ`); }
      else if (k === "liq") { if (!tests.length) return X.note("Бүртгэсэн туршилт алга", true); corrDone = true; liqDone = true; X.p.liqOn = true; X.setParam("view", "fs"); setChart(); rebuildRows(); drawBoard(); X.step(5); }
      else if (k === "auto") { auto = !auto; X.act("auto", { on: auto }); if (auto) autoNext(); }
    },
    tick(dt) {
      if (st === "drill") {
        tq += dt; const z0 = zHole, rate = 2.2; zHole = Math.min(zDrill, zHole + dt * rate); auger.visible = true; aug1.rotation.y += dt * 9;
        augC.position.set(0, yOf(zHole), 0); augC.scale.y = Math.max(0.01, YG - yOf(zHole)); aug1.position.y = yOf(zHole); aug1.scale.y = Math.max(0.01, YG - yOf(zHole));
        rodsG.visible = spoonG.visible = false; if (g8(dt)) drawFace();
        if (zHole >= zDrill - 1e-6 && z0 < zDrill) { st = "idle"; auger.visible = false; rodsG.visible = spoonG.visible = true; X.step(0); X.step(1); drawFace(); X.note(`Цооног ${zDrill.toFixed(1)} м${X.p.dirty ? "" : ", ёроолыг цэвэрлэв"} — дээж авагчийг буулгаж 3 × 150 мм тэмдэглэлээ`); if (auto) autoNext(); }
      } else if (st === "drive") {
        const c = cur, rate = Math.max(5, (c.inc[0] + c.inc[1] + c.inc[2]) / 3.5);
        ph += dt * rate;
        while (ph >= 1) { ph -= 1;
          while (bk < 3 && bl >= c.inc[bk]) { bk++; bl = 0; }
          if (bk >= 3) break;
          bl++; pen = [0, 150, 300][bk] + c.pen[bk] * bl / Math.max(1, c.inc[bk]);
          X.step(2);
        }
        while (bk < 3 && bl >= c.inc[bk]) { bk++; bl = 0; }
        if (bk >= 3) { st = "idle"; ph = 0; drawFace(); X.note(c.ref ? `Татгалзалт: ${c.inc.join("–")} (${c.pen.join("/")} мм) — дээжийг гаргаж тодорхойлно` : `${c.z.toFixed(1)} м: ${c.inc[0]}–${c.inc[1]}–${c.inc[2]} → N = ${c.N}`, c.ref); if (auto) autoNext(); }
      }
      const zTip = cur && st !== "drill" ? cur.z + pen / 1000 : zHole;
      const liftH = st === "drive" ? (ph < 0.7 ? ph / 0.7 : 1 - (ph - 0.7) / 0.3) : 0;
      rigPose(zTip, liftH);
      const c = cur, incN = c ? c.inc.map((v, i) => (i < bk ? v : i === bk && st === "drive" ? bl : i < bk ? v : st === "idle" && c && !c.rec && bk >= 3 ? v : "·")).join(" | ") : "";
      setL(lblB, st === "drive" ? `Цохилт: ${incN}` : c && !c.rec ? `${c.z.toFixed(1)} м: ${c.inc.join(" | ")} → N = ${c.ref ? "татгалзалт" : c.N}` : `Цооног ${zHole.toFixed(1)} м`);
      setL(lblZ, `${zTip.toFixed(2)} м`); lblZ.pos = [BHX + 0.9, yOf(zTip), ZF + 0.1];
    },
    read() {
      const c = cur, t = c || tests[tests.length - 1], r = t ? interp(t) : null, q = qa(), Ls = liqDone ? liqSum() : null;
      return [["Цохилт (150 мм тутам)", c ? c.inc.join(" – ") : "—"], ["N", t ? (t.ref ? "татгалзалт" : String(t.N)) : "—"], ["Засвар ER/60·C_B·C_R", r ? `${(t.ER / 60).toFixed(2)}·${r.CB}·${r.CR}` : "—"], ["N₆₀", r ? r.N60.toFixed(1) : "—"], ["σ′v, C_N", r ? `${r.se.toFixed(0)} кПа, ${r.CN.toFixed(2)}` : "—"], ["(N₁)₆₀", r ? r.N160.toFixed(1) : "—"],
        ["D_r / φ′ эсвэл c_u", r ? (r.Dr != null ? `${(r.Dr * 100).toFixed(0)} %, ${r.phiP.toFixed(1)}°` : `${r.cu.toFixed(0)} кПа`) : "—"], ["Нягт / консистенц", r ? r.term : "—"], ["q_a (Мейерхоф)", q ? q.q.toFixed(0) : "—", q ? "кПа" : ""],
        ["CSR / CRR", r && r.CSR != null && liqDone ? `${r.CSR.toFixed(3)} / ${Number.isFinite(r.CRR) ? r.CRR.toFixed(3) : "∞"}` : "—"], ["FS_liq", r && r.FS != null && liqDone ? (Number.isFinite(r.FS) ? r.FS.toFixed(2) : "∞") : "—"], ["Шингэрэх зузаан, LPI", Ls ? `${Ls.H.toFixed(1)} м, ${Ls.LPI.toFixed(1)}` : "—"], ["Татгалзалт", t?.ref ? "тийм" : "үгүй"]];
    },
    busy: () => st !== "idle",
    snap: () => ({ tests: tests.map((t) => ({ z: t.z, inc: t.inc, pen: t.pen, ref: t.ref, N: t.N, ER: t.ER, d: t.d, Lr: t.Lr, opened: t.opened, art: t.art, rec: true })), zHole, corrDone, liqDone }),
    load(s) {
      if (!s || !Array.isArray(s.tests)) return; tests = s.tests.map((t) => Object.assign({}, t)); zHole = +s.zHole || 0; corrDone = !!s.corrDone; liqDone = !!s.liqDone; X.p.liqOn = liqDone; cur = null; st = "idle";
      rebuildRows(); drawFace(); drawBoard();
    },
  };
  function autoNext() {
    if (!auto) return;
    if (cur && !cur.rec && st === "idle") { if (!cur.opened) openSpoon(); record(); }
    const z = nextZ(); if (z == null) { auto = false; X.act("auto", { on: false }); corrDone = true; liqDone = true; X.p.liqOn = true; rebuildRows(); drawBoard(); X.step(5); X.note("Цооног дууслаа — засвар, шингэрэлтийн шинжилгээ хийгдлээ"); return; }
    if (zHole < z - 1e-6) return startDrill();
    return startDrive();
  }
  shadow(rig);
  return I;
};

/* ======================= wall — тулах хана, хөрсний хажуугийн даралт ======================= */
GE.wall = (X) => {
  const BF = {
    loose: { n: "Сул элс (φ 30°)", phi: 30, c: 0, g: 17, gs: 19.5, sa: 0.0008, sp: 0.009, col: "#d8c38e", gran: true },
    dense: { n: "Нягт элс (φ 38°)", phi: 38, c: 0, g: 19.5, gs: 21, sa: 0.0003, sp: 0.005, col: "#c9ad72", gran: true },
    grav: { n: "Хайрга (φ 40°)", phi: 40, c: 0, g: 20, gs: 21.5, sa: 0.00035, sp: 0.006, col: "#a8a090", gran: true },
    loam: { n: "Шавранцар (φ 22°, c 15 кПа)", phi: 22, c: 15, g: 19, gs: 20, sa: 0.0012, sp: 0.012, col: "#a4845e", gran: false },
  };
  const bf = () => BF[X.p.bf] || BF.loose;
  const tanD = Math.tan;
  /* ---- Ранкин / Кулон / М–О ---- */
  function KaR(phi, beta) { const p = phi * D2R, b = beta * D2R; if (b <= 0) return Math.tan(Math.PI / 4 - p / 2) ** 2; if (b >= p) return 1; const cb = Math.cos(b), r = Math.sqrt(cb * cb - Math.cos(p) ** 2); return cb * (cb - r) / (cb + r); }
  const KpR = (phi) => Math.tan(Math.PI / 4 + phi * D2R / 2) ** 2;
  function KaC(phi, dlt, th, beta) { const p = phi * D2R, d = dlt * D2R, t = th * D2R, b = beta * D2R; if (p - b < 0) return NaN; const r = Math.sqrt(Math.sin(p + d) * Math.sin(p - b) / (Math.cos(d + t) * Math.cos(t - b))); return Math.cos(p - t) ** 2 / (Math.cos(t) ** 2 * Math.cos(d + t) * (1 + r) ** 2); }
  function KpC(phi, dlt) { const p = phi * D2R, d = dlt * D2R; const r = Math.sqrt(Math.sin(p + d) * Math.sin(p) / Math.cos(d)); return Math.cos(p) ** 2 / (Math.cos(d) * (1 - r) ** 2); }
  function KAE(phi, dlt, th, beta, kh, kv = 0) { const p = phi * D2R, d = dlt * D2R, t = th * D2R, b = beta * D2R, ps = Math.atan(kh / (1 - kv)); if (p - b - ps < 0) return NaN; const r = Math.sqrt(Math.sin(p + d) * Math.sin(p - b - ps) / (Math.cos(d + t + ps) * Math.cos(b - t))); return Math.cos(p - t - ps) ** 2 / (Math.cos(ps) * Math.cos(t) ** 2 * Math.cos(d + t + ps) * (1 + r) ** 2); }
  /* ---- 3D A: элсэн сав (М 1:1.43) ---- */
  const TS = 0.7, HT = 0.6, LT = 1.0, WT = 0.3; // сав, м
  const TX0 = -7.6, TZ = 0.15, th = HT * 10 * TS, tl = LT * 10 * TS, tw = WT * 10 * TS, WX = TX0 + 0.9; // хананы анхны байрлал
  const tank = new T.Group(); X.add(tank, 0, 0, TZ);
  const base = X.box(tl + 0.4, 0.2, tw + 0.4, "#334155", { m: 0.4, r: 0.5 }); base.position.set(TX0 + tl / 2, 0, 0); tank.add(base);
  const sandTop = 0.2 + th * 0.92;
  const [scv, sc] = canvas(1400, 900), stex = ctex(scv);
  const sandFace = new T.Mesh(new T.PlaneGeometry(tl, th), new T.MeshStandardMaterial({ map: stex, roughness: 0.95, transparent: true })); sandFace.position.set(TX0 + tl / 2, 0.2 + th / 2, tw / 2 + 0.005); tank.add(sandFace);
  const sandM = own(X, bf().col, { r: 1 }); const sandBody = bar(X, 1, tw - 0.02, sandM); tank.add(sandBody);
  [tw / 2 + 0.03, -tw / 2 - 0.03].forEach((z) => { const gl = X.box(tl, th, 0.04, X.glass()); gl.position.set(TX0 + tl / 2, 0.2, z); gl.renderOrder = 2; tank.add(gl); });
  [TX0, TX0 + tl].forEach((x) => { const e = X.box(0.12, th + 0.2, tw + 0.2, "#475569", { m: 0.5, r: 0.4 }); e.position.set(x, 0.2, 0); tank.add(e); });
  [[TX0, 1], [TX0 + tl, 1]].forEach(([x]) => { const t = X.box(0.12, 0.12, tw + 0.3, "#475569", { m: 0.5 }); t.position.set(x, 0.2 + th, 0); tank.add(t); });
  X.tag(sandFace, "Шилэн ханатай элсэн сав 1.0 × 0.3 × 0.6 м — өнгөт элсний зурвас гулсалтын шаантгийг харуулна");
  const mw = new T.Group(); tank.add(mw); // загвар хана
  const mwall = X.box(0.14, th * 0.98, tw - 0.04, "#94a3b8", { m: 0.6, r: 0.35 }); mwall.position.set(0, 0.2, 0); mw.add(mwall);
  const cells = [0.1, 0.3, 0.5].map((z) => { const c = X.cyl(0.13, 0.13, 0.06, "#f59e0b", { m: 0.4 }); c.rotation.z = -Math.PI / 2; c.position.set(0.1, 0.2 + th * (1 - z / HT) * 0.92, 0.0); mw.add(c); return c; });
  X.tag(mwall, "Шилжих загвар хана — 3 түвшинд ачаалал мэдрэгч (0.1, 0.3, 0.5 м гүнд)");
  const jack = new T.Group(); tank.add(jack); const jb = X.box(0.4, 0.4, 0.5, "#1e3a8a", { m: 0.5 }); jb.position.set(TX0 + 0.28, th * 0.45, 0); jack.add(jb);
  const screw = rod(X, 0.05, "#d1d5db", { m: 0.9 }); jack.add(screw); const hw = X.cyl(0.22, 0.22, 0.05, "#111827"); hw.rotation.z = Math.PI / 2; jack.add(hw);
  X.tag(jack, "Шураг домкрат — ханыг гадагш (идэвхтэй) / дотогш (идэвхгүй) аажим шилжүүлнэ");
  const dg = dial(X, { r: 0.2, stem: 0.0, div: "0.01 мм" }); X.add(dg.g, TX0 + 0.35, 0.2 + th + 0.45, TZ + 0.3);
  const surQ = [0, 1, 2, 3].map((i) => { const b = X.box(0.9, 0.12, tw - 0.2, "#6b7280", { m: 0.6, r: 0.4 }); tank.add(b); b.visible = false; return b; });
  const pipe = X.cyl(0.06, 0.06, th, own(X, "#e0f2fe", { op: 0.5 })); pipe.position.set(TX0 + tl - 0.3, 0.2, -tw / 2 - 0.25); tank.add(pipe); const pw = X.cyl(0.045, 0.045, 1, "#2563eb"); pw.position.set(TX0 + tl - 0.3, 0.2, -tw / 2 - 0.25); pw.scale.y = 0.001; tank.add(pw);
  X.tag(pipe, "Усны түвшний хоолой (пьезометр)");
  const lblT = X.label("", [TX0 + tl / 2, 0.2 + th + 0.9, TZ], { cls: "big" });
  const lblCells = cells.map((c, i) => X.label("", [WX + 0.55, 0.2 + th * (1 - [0.1, 0.3, 0.5][i] / HT) * 0.92, TZ + tw / 2 + 0.2]));
  /* ---- 3D B: тулах хананы зүсэлт ---- */
  const SX = 1.6, SZ = -0.3, SD = 2.2; let secG = null, wallG = null, waterB = null, arrA = null, arrW = null, arrE = null, pd = null, pdTex = null, pdCv = null, weep = [], us = 0.5;
  const concM = own(X, "#b8bcc2", { r: 0.8 }), fillM = own(X, bf().col, { r: 0.98 }), waterM = own(X, "#3b82f6", { op: 0.35, r: 0.1 });
  const ext = (pts, d, m) => { const sh = new T.Shape(); pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); const g = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return new T.Mesh(g, m); };
  const lblS = X.label("", [SX + 2.5, 5.6, SZ]);
  /* ---- геометр ба тооцоо (бодит хэмжээ, м, кН) ---- */
  function geom() {
    const H = +X.p.H, B = +X.p.Bb, type = X.p.wt, ft = +X.p.toe, Db = Math.max(0.4, 0.1 * H), tt = type === "gravity" ? 0.5 : 0.3, tb = type === "gravity" ? B * 0.55 : Math.max(0.35, H / 12);
    const toe = type === "gravity" ? 0 : clamp(ft * B, 0.15, B - tb - 0.1), heel = type === "gravity" ? 0 : B - toe - tb;
    return { H, B, Db, tt, tb, toe, heel, type, Df: 1.0 };
  }
  function calc() {
    const s = bf(), G = geom(), H = G.H, beta = +X.p.beta, dl = +X.p.dr * s.phi, q = +X.p.q, c = s.c, zw = Math.min(+X.p.zw, H), kh = +X.p.kh + shakeKh;
    const KaRk = KaR(s.phi, beta), KaCo = KaC(s.phi, dl, 0, beta), K0 = (1 - Math.sin(s.phi * D2R)), Kp = KpR(s.phi), KpCo = KpC(s.phi, dl);
    const Ka = G.type === "gravity" ? KaCo : KaRk, incl = G.type === "gravity" ? dl : beta; // үйлчлэх чиглэл
    // даралтын эпюр (виртуал ар тал, өндөр H)
    const n = 60, Z = [], Ss = [], Sq = [], Uw = []; let Pa = 0, Ma = 0, Pw = 0, Mw = 0;
    for (let i = 0; i <= n; i++) {
      const z = H * i / n, sv = s.g * Math.min(z, zw) + (s.gs - GAMW) * Math.max(0, z - zw), u = GAMW * Math.max(0, z - zw);
      const tot = Math.max(0, Ka * (sv + q) - 2 * c * Math.sqrt(Ka)), soil = Math.max(0, Math.min(tot, Ka * sv - 2 * c * Math.sqrt(Ka)));
      Z.push(z); Ss.push(soil); Sq.push(tot - soil); Uw.push(u);
    }
    for (let i = 1; i <= n; i++) { const dz = H / n, zm = (Z[i] + Z[i - 1]) / 2, p = (Ss[i] + Ss[i - 1] + Sq[i] + Sq[i - 1]) / 2, w = (Uw[i] + Uw[i - 1]) / 2; Pa += p * dz; Ma += p * dz * (H - zm); Pw += w * dz; Mw += w * dz * (H - zm); }
    const ya = Pa > 0 ? Ma / Pa : H / 3, yw = Pw > 0 ? Mw / Pw : 0, zc = c > 0 ? 2 * c / (s.g * Math.sqrt(Ka)) : 0;
    const KE = kh > 0 ? KAE(s.phi, G.type === "gravity" ? dl : 0, 0, beta, kh) : NaN, PAE = kh > 0 ? 0.5 * KE * s.g * H * H : 0, dPE = kh > 0 && Number.isFinite(KE) ? Math.max(0, PAE - 0.5 * Ka * s.g * H * H) : 0;
    const Ph = Pa * Math.cos(incl * D2R) + Pw + dPE, Pv = Pa * Math.sin(incl * D2R);
    // жин ба моментууд (хурууны өмнөх ирмэгээр)
    const gc = 24, W = [];
    if (G.type === "gravity") { const top = G.tt, Bw = G.B, h = H - G.Db; W.push([gc * G.B * G.Db, G.B / 2], [gc * top * h, Bw - top / 2], [gc * 0.5 * (Bw - top) * h, (Bw - top) * 2 / 3]); }
    else { const h = H - G.Db; W.push([gc * G.B * G.Db, G.B / 2], [gc * G.tt * h, G.toe + G.tb - G.tt / 2], [gc * 0.5 * (G.tb - G.tt) * h, G.toe + (G.tb - G.tt) * 2 / 3]);
      const hs = h + G.heel * Math.tan(beta * D2R) / 2, ws = Math.min(h, zw - 0) * s.g + Math.max(0, h - zw) * s.gs; W.push([ws * G.heel * (hs / h), G.toe + G.tb + G.heel / 2]); }
    const U = zw < H ? 0.5 * GAMW * (H - zw) * G.B : 0; // суурийн улны өргөх хүч (урд тал шүүрсэн)
    const SV = W.reduce((a, w) => a + w[0], 0) + Pv - U, MR = W.reduce((a, w) => a + w[0] * w[1], 0) + Pv * G.B, MO = Pa * Math.cos(incl * D2R) * ya + Pw * yw + dPE * 0.6 * H + U * G.B * 2 / 3;
    const Pp = 0.5 * Kp * s.g * G.Df * G.Df * 0.5 + 2 * c * Math.sqrt(Kp) * G.Df * 0.5, cb = 2 / 3 * c;
    const FSo = MO > 0 ? MR / MO : Infinity, FSs = Ph > 0 ? (Math.max(0, SV) * (+X.p.tb) + cb * G.B + Pp) / Ph : Infinity;
    const xr = SV > 0 ? (MR - MO) / SV : -1, e = G.B / 2 - xr;
    const qmax = SV <= 0 || xr <= 0 ? Infinity : Math.abs(e) <= G.B / 6 ? SV / G.B * (1 + 6 * e / G.B) : 2 * SV / (3 * Math.max(0.01, G.B / 2 - e)), qmin = Math.abs(e) <= G.B / 6 ? SV / G.B * (1 - 6 * e / G.B) : 0;
    const FSoReq = s.gran ? 1.5 : 2.0;
    return { s, G, KaRk, KaCo, K0, Kp, KpCo, Ka, Pa, ya, Pw, yw, zc, KE, PAE, dPE, Ph, Pv, SV, MR, MO, U, FSo, FSs, e, qmax, qmin, Pp, FSoReq, ok: FSo >= FSoReq && FSs >= 1.5 && e <= G.B / 6 && qmax <= +X.p.qa, Z, Ss, Sq, Uw, H, wedge: 45 + s.phi / 2 };
  }
  function reqB() { const save = X.p.Bb; let out = null; for (let B = 1.0; B <= 12.01; B += 0.05) { X.p.Bb = B; const r = calc(); if (r.ok) { out = B; break; } } X.p.Bb = save; return out; }
  /* ---- 3D B бүтээх ---- */
  function buildSection() {
    kill(secG); const G = geom(), r = calc(); us = Math.min(0.62, 4.6 / G.H);
    secG = new T.Group(); X.add(secG, SX, 0.02, SZ);
    const H = G.H * us, B = G.B * us, Db = G.Db * us, tt = G.tt * us, tb = G.tb * us, toe = G.toe * us, Df = G.Df * us, beta = +X.p.beta * D2R, xe = Math.min(6.0 - 0.0, B + 2.2);
    const gnd = X.box(xe + 1.6, 0.04, SD + 0.2, "#475569", { r: 0.6 }); gnd.position.set(xe / 2 - 0.8, -0.04, 0); secG.add(gnd);
    wallG = new T.Group(); secG.add(wallG);
    const wpts = G.type === "gravity" ? [[0, 0], [B, 0], [B, H], [B - tt, H], [0, Db]] : [[0, 0], [B, 0], [B, Db], [toe + tb, Db], [toe + tt, H], [toe, H], [toe, Db], [0, Db]];
    const wm = ext(wpts, SD, concM); wallG.add(wm); X.tag(wm, G.type === "gravity" ? "Хүндийн (бетон) тулах хана" : "Булан хэлбэрийн (консоль) төмөр бетон тулах хана: хуруу, өсгий, хана");
    const xb = G.type === "gravity" ? B : toe + tb; // ар талын доод цэг
    const fillPts = G.type === "gravity" ? [[B, 0], [xe, 0], [xe, H + (xe - B) * Math.tan(beta)], [B, H]] : [[toe + tb, Db], [B, Db], [B, 0], [xe, 0], [xe, H + (xe - toe - tt) * Math.tan(beta) * 0.98], [toe + tt, H]];
    const fm = ext(fillPts, SD, fillM); secG.add(fm); X.tag(fm, "Ар талын дүүргэлт (backfill)");
    const front = ext([[-1.4, 0], [0, 0], [0, Df], [-1.4, Df]], SD, fillM); secG.add(front);
    waterB = ext([[xb, 0], [xe - 0.02, 0], [xe - 0.02, 1], [xb, 1]], SD * 0.98, waterM); waterB.renderOrder = 2; secG.add(waterB);
    const drain = X.cyl(0.08, 0.08, SD, "#16a34a", { m: 0.3 }); drain.rotation.x = Math.PI / 2; drain.position.set(xb + 0.15, Db + 0.08, 0); secG.add(drain); X.tag(drain, "Ус зайлуулах перфорацитай хоолой + шүүлтүүр хайрга");
    weep = [-0.6, 0, 0.6].map((z) => { const w = X.cyl(0.05, 0.05, tb + 0.1, "#111827"); w.rotation.z = Math.PI / 2; w.position.set(G.type === "gravity" ? B / 2 : toe + tb / 2, Db + 0.25, z); wallG.add(w); return w; });
    X.tag(weep[1], "Ус гаргах нүх (weep hole) — бөглөрвөл ар талд ус хуримтлагдана");
    const nq = Math.round(+X.p.q / 12.5); for (let i = 0; i < nq; i++) { const b = X.box(0.42, 0.22, 0.5, "#6b7280", { m: 0.5, r: 0.4 }); b.position.set(xb + 0.4 + i * 0.5, H + (xb + 0.4 + i * 0.5 - toe - tt) * Math.tan(beta), (i % 2 ? 0.45 : -0.45)); secG.add(b); }
    // даралтын эпюр (канвас), сумууд
    [pdCv] = canvas(512, 512); pdTex = ctex(pdCv);
    pd = new T.Mesh(new T.PlaneGeometry(2.2, H), new T.MeshBasicMaterial({ map: pdTex, transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide })); pd.position.set(xb + 1.1, H / 2, SD / 2 + 0.03); pd.renderOrder = 4; secG.add(pd);
    arrA = arrow(X, 1, "#dc2626", 0.06); arrA.rotation.z = -Math.PI / 2; secG.add(arrA);
    arrW = arrow(X, 1, "#2563eb", 0.06); secG.add(arrW);
    arrE = arrow(X, 1, "#7c3aed", 0.05); arrE.rotation.z = -Math.PI / 2; secG.add(arrE);
    secG.userData = { H, B, Db, xb, toe, tb, us };
    shadow(secG); drawPD(r);
  }
  function drawPD(r) {
    if (!pdCv) return; const c = pdCv.getContext("2d"), W = 512, Hh = 512; c.clearRect(0, 0, W, Hh);
    const mx = Math.max(10, ...r.Ss.map((v, i) => v + r.Sq[i] + r.Uw[i])), sx = (v) => v / mx * (W - 60), sy = (z) => z / r.H * Hh;
    const poly = (f, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); r.Z.forEach((z, i) => c.lineTo(sx(f(i)), sy(z))); c.lineTo(0, Hh); c.closePath(); c.fill(); };
    poly((i) => r.Ss[i] + r.Sq[i] + r.Uw[i], "rgba(37,99,235,.55)"); poly((i) => r.Ss[i] + r.Sq[i], "rgba(234,179,8,.75)"); poly((i) => r.Ss[i], "rgba(220,38,38,.6)");
    c.strokeStyle = "#111827"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, Hh); c.stroke();
    txt(c, `${mx.toFixed(0)} кПа`, sx(mx) - 4, Hh - 18, { f: F(30, 800), a: "right", halo: "#fff", hw: 6 });
    pdTex.needsUpdate = true;
  }
  function placeSection(r) {
    if (!secG) return; const U = secG.userData, us2 = U.us, H = U.H;
    const lvl = clamp((r.H - Math.min(+X.p.zw, r.H)) * us2, 0.001, H); waterB.scale.y = lvl; waterB.visible = lvl > 0.01;
    arrowLen(arrA, clamp(r.Ph / 120, 0.3, 2.2)); arrA.position.set(U.xb + 0.02, r.ya * us2, SD / 2 + 0.15);
    arrowLen(arrW, clamp(r.SV / 300, 0.3, 2.0)); arrW.position.set(clamp((r.MR / Math.max(1, r.SV + r.U)) * us2, 0, U.B), U.Db + 0.02, SD / 2 + 0.15);
    arrE.visible = r.dPE > 0; if (r.dPE > 0) { arrowLen(arrE, clamp(r.dPE / 80, 0.2, 1.5)); arrE.position.set(U.xb + 0.02, 0.6 * H, SD / 2 + 0.25); }
    weep.forEach((w) => (w.material = X.mat(clogT > 0 ? "#b91c1c" : "#111827")));
    drawPD(r);
  }
  /* ---- элсэн савны загвар ---- */
  let filled = false, fillT = 0, dmm = 0, holdDir = 0, shakeT = 0, shakeKh = 0, clogT = 0, pts = [], st = "idle", lastDraw = -1, rC = null;
  const Ht = HT;
  function Kmob(sv) { const s = bf(), K0 = 1 - Math.sin(s.phi * D2R), dl = +X.p.dr * s.phi, Ka = KaC(s.phi, dl, 0, 0), Kp = KpC(s.phi, dl), x = sv / 1000 / Ht;
    if (x >= 0) return K0 - (K0 - Ka) * x / (x + s.sa); const a = -x; return K0 + (Kp - K0) * a / (a + s.sp); }
  function cellRead(i) {
    const s = bf(), z = [0.1, 0.3, 0.5][i], q = +X.p.q * 0.1, sv = s.g * z + q, K = Kmob(dmm) * (1 + (shakeT > 0 ? 0.5 * shakeKh * Math.sin(shakeT * 40) : 0)), A = 0.05 * 0.05; // ачааллын хавтан 50×50 мм
    const coh = s.c ? 2 * s.c * 0.2 * Math.sqrt(K) * clamp(dmm / 2, 0, 1) : 0;
    const sh = Math.max(0, K * sv - coh) * (1 + 0.02 * SN("wc", X.p.bf, i, Math.round(dmm * 4))); return { z, sv, sh, F: sh * A * 1000, K: sh / sv };
  }
  function measK() { const r = [0, 1, 2].map(cellRead); return { r, K: r.reduce((a, c) => a + c.K, 0) / 3, F: r.reduce((a, c) => a + c.F, 0) }; }
  const state = (x) => x > 0.15 * Ht * 1000 * 0.004 ? "идэвхтэй" : x < -0.01 * Ht * 1000 ? "идэвхгүй" : Math.abs(x) < 0.05 ? "тайван (K₀)" : "шилжилтийн";
  function drawSand() {
    const c = sc, W = 1400, H = 900, s = bf(), px = W / LT, pz = H / HT, ex = 8; // шилжилтийг ×8 томруулж зурна
    c.clearRect(0, 0, W, H); if (!filled && fillT <= 0) { stex.needsUpdate = true; return; }
    const lvl = filled ? 1 : clamp(fillT, 0, 1), y0 = H * (1 - 0.92 * lvl), wx = (WX - TX0) / tl * W - dmm / 1000 * px * ex * 0.5;
    const ac = dmm >= 0, phi = s.phi, thA = (45 + (ac ? phi / 2 : -phi / 2)) * D2R, dsp = Math.abs(dmm) / 1000 * ex * (ac ? 1 : 0.5);
    const off = (x, zz) => { const xs = (HT - zz) / Math.tan(thA); if (x - (wx / px) > xs || dmm === 0) return [0, 0]; const f = clamp(1 - (x - wx / px) / Math.max(1e-3, xs) * 0.15, 0, 1); return ac ? [-dsp * f, dsp * Math.tan(thA) * f] : [dsp * f, -dsp * Math.tan(thA) * f * 0.9]; };
    const bands = 10, cols = [s.col, mix(s.col, "#7c2d12", 0.45), s.col, mix(s.col, "#1e3a8a", 0.35)];
    for (let b = 0; b < bands; b++) {
      const zt = HT * 0.08 + (HT * 0.92) * b / bands, zb = HT * 0.08 + (HT * 0.92) * (b + 1) / bands;
      c.fillStyle = cols[b % 4]; c.beginPath(); const N = 40;
      for (let i = 0; i <= N; i++) { const x = wx / px + (LT - wx / px) * i / N, [dx, dz] = off(x, zt); c.lineTo((x + dx) * px, Math.max(y0, (zt + dz) * pz)); }
      for (let i = N; i >= 0; i--) { const x = wx / px + (LT - wx / px) * i / N, [dx, dz] = off(x, zb); c.lineTo((x + dx) * px, Math.max(y0, (zb + dz) * pz)); }
      c.closePath(); c.fill(); soilPat(c, "sand", 0, zt * pz, W, zb * pz, b, 0.8);
    }
    c.fillStyle = "rgba(0,0,0,0)"; c.clearRect(0, 0, W, y0); c.clearRect(0, 0, wx, H);
    if (dmm !== 0 && filled) { const xs = HT / Math.tan(thA); c.strokeStyle = "#dc2626"; c.lineWidth = 5; c.setLineDash([16, 10]); c.beginPath(); c.moveTo(wx, H); c.lineTo(wx + xs * px, H * 0.08); c.stroke(); c.setLineDash([]);
      txt(c, `${(thA * R2D).toFixed(0)}° ${ac ? "= 45° + φ/2" : "= 45° − φ/2"}`, wx + xs * px * 0.55 + 20, H * 0.55, { f: F(40, 800), c: "#b91c1c", halo: "#fff", hw: 7 }); }
    stex.needsUpdate = true;
  }
  /* ---- график ---- */
  const CH = {
    K: { x: "Хананы шилжилт δ/H, % (+ гадагш, − дотогш)", y: "K = σ_h/σ_v", series: [{ n: "Хэмжилт", c: "#e11d48" }, { n: "Загвар (гипербол)", c: "#94a3b8" }] },
    P: { x: "Хажуугийн даралт σ_h, кПа", y: "Гүн −z, м", series: [{ n: "Хөрс", c: "#dc2626" }, { n: "+ гадаргын ачаа", c: "#eab308" }, { n: "+ ус (нийт)", c: "#2563eb" }] },
  };
  function setChart() { const v = X.p.view, c = CH[v] || CH.K, r = rC || calc(), s = bf(), dl = +X.p.dr * s.phi;
    const lines = v === "K" ? [{ y: r4(1 - Math.sin(s.phi * D2R)), n: "K₀", c: "#16a34a" }, { y: r4(KaC(s.phi, dl, 0, 0)), n: "K_a (Кулон)", c: "#2563eb" }, { y: r4(KpR(s.phi)), n: "K_p (Ранкин)", c: "#7c3aed" }] : [];
    X.chartCfg({ x: c.x, y: c.y, type: v === "K" ? "both" : "line", series: c.series, lines, xr: v === "K" ? [-5, 1] : undefined, yr: v === "K" ? [0, Math.ceil(Math.min(KpC(s.phi, dl), 3 * KpR(s.phi)) + 0.5)] : undefined }); plotChart(); }
  function plotChart() {
    if (X.p.view === "K") { X.plotSet(0, pts.map((p) => [r3(p.d / (Ht * 10)), r3(p.K)]).sort((a, b) => a[0] - b[0])); const m = []; for (let i = 0; i <= 60; i++) { const x = -5 + 6 * i / 60; m.push([r3(x), r3(Kmob(x * Ht * 10))]); } X.plotSet(1, m); }
    else { const r = rC || calc(); X.plotSet(0, r.Z.map((z, i) => [r1(r.Ss[i]), r2(-z)])); X.plotSet(1, r.Z.map((z, i) => [r1(r.Ss[i] + r.Sq[i]), r2(-z)])); X.plotSet(2, r.Z.map((z, i) => [r1(r.Ss[i] + r.Sq[i] + r.Uw[i]), r2(-z)])); }
  }
  function conclude(r) {
    const G = r.G, rb = reqB();
    X.result(`H = ${G.H} м, ${G.type === "gravity" ? "хүндийн" : "булан хэлбэрийн"} хана, B = ${G.B.toFixed(2)} м: K<sub>a</sub> = ${r.Ka.toFixed(3)} (Ранкин ${r.KaRk.toFixed(3)} / Кулон ${r.KaCo.toFixed(3)}), P<sub>a</sub> = <b>${r.Pa.toFixed(0)} кН/м</b> (ёроолоос ${r.ya.toFixed(2)} м)` + (r.Pw > 0 ? ` + усны түлхэлт <b>${r.Pw.toFixed(0)} кН/м</b>` : "") + (r.dPE > 0 ? ` + сейсмийн ΔP<sub>AE</sub> = ${r.dPE.toFixed(0)} кН/м (0.6H)` : "") +
      `. FS<sub>хөмрөх</sub> = <b>${fin(r.FSo).toFixed(2)}</b> (≥ ${r.FSoReq}), FS<sub>гулсах</sub> = <b>${fin(r.FSs).toFixed(2)}</b> (≥ 1.5), e = ${r.e.toFixed(2)} м (B/6 = ${(G.B / 6).toFixed(2)}), q<sub>max</sub> = <b>${Number.isFinite(r.qmax) ? r.qmax.toFixed(0) : "∞"} кПа</b> (q<sub>allow</sub> = ${X.p.qa}) → ` + (r.ok ? "<b>бүх шалгалт хангагдсан ✓</b>" : "<b>хангахгүй ✗</b>") + (rb ? `; шаардлагатай B<sub>min</sub> ≈ ${rb.toFixed(2)} м.` : "; B ≤ 12 м-ээр шийдэгдэхгүй — хэлбэр, ус зайлуулалтыг өөрчил.") +
      (r.Pw > 0.3 * r.Pa ? " Ус зайлуулалт бөглөрсөн үед түлхэлт хоёр дахин өсч болно — шүүлтүүр, ус гаргах нүхийг арчлах нь бетоноос хямд." : ""));
  }
  function recalc(build) { rC = calc(); if (build) buildSection(); placeSection(rC); if (X.p.view === "P") plotChart(); }
  const g8 = gate(8);
  const I = {
    title: "Суурь, хөрсний даац: тулах хананд ирэх хөрсний идэвхтэй/идэвхгүй даралт (Ранкин, Кулон), тогтворжилтын шалгалт",
    goal: "Шилэн ханатай элсэн савны хөдөлгөөнт ханаар <b>тайван, идэвхтэй, идэвхгүй</b> төлөвийн хажуугийн даралтыг хананы шилжилтээс хамааруулан хэмжиж гулсалтын шаантгийг ажиглах; Ранкин, Кулоны онолоор <b>даралтын эпюр, тэнцүү үйлчлэгч</b>-ийг (гадаргын ачаалал, барьцалдалт, ус) тооцоолох; тулах хананы <b>хөмрөх, гулсах, суурийн даац</b>-ын аюулгүйн коэффициентийг шалгаж хэмжээсийг сонгох; ус зайлуулалт, сейсмийн нөлөөг үнэлэх.",
    kit: ["Шилэн ханатай элсэн сав (1.0 × 0.3 × 0.6 м), нугастай/шилжих хана", "Ачаалал мэдрэгч 3 түвшинд, шилжилт хэмжигч", "Өнгөт элсний зурвас", "Гадаргын ачааны хавтан", "Усны түвшний хоолой", "Тулах хананы загварууд (хүндийн, булан хэлбэрийн)"],
    theory: "<p><b>Тайван төлөв:</b> K<sub>0</sub> = 1 − sin φ′ (Яки). <b>Ранкин:</b> K<sub>a</sub> = tan²(45° − φ/2), K<sub>p</sub> = tan²(45° + φ/2); налуу дүүргэлт β: K<sub>a</sub> = cos β·(cos β − √(cos²β − cos²φ))/(cos β + √(cos²β − cos²φ)).</p>" +
      "<p><b>Кулон</b> (хананы үрэлт δ, налуу θ, гадарга β): K<sub>a</sub> = cos²(φ − θ)/[cos²θ·cos(δ + θ)·(1 + √(sin(φ + δ)·sin(φ − β)/(cos(δ + θ)·cos(θ − β))))²].</p>" +
      "<p><b>Даралт:</b> σ<sub>a</sub> = K<sub>a</sub>·(γ·z + q) − 2c·√K<sub>a</sub>; татах ан цав z<sub>c</sub> = 2c/(γ·√K<sub>a</sub>); P<sub>a</sub> = ½·K<sub>a</sub>·γ·H² (H/3-т) + K<sub>a</sub>·q·H (H/2-т); ус u = γ<sub>w</sub>·(z − z<sub>w</sub>) бүтнээрээ нэмэгдэж, УГТ-аас доош хөрсөнд γ′. Хөдөлгөөн: идэвхтэй ≈ 0.001–0.004·H (элс), идэвхгүй ≈ 0.01–0.05·H. Эвдрэлийн шаантаг хэвтээтэй 45° + φ/2 өнцөг үүсгэнэ.</p>" +
      "<p><b>Шалгалт:</b> хөмрөх FS = ΣM<sub>R</sub>/ΣM<sub>O</sub> ≥ 2.0 (мөхлөгт 1.5); гулсах FS = (ΣV·tan δ<sub>b</sub> + c<sub>b</sub>·B + P<sub>p</sub>)/ΣH ≥ 1.5; даац: e = B/2 − (ΣM<sub>R</sub> − ΣM<sub>O</sub>)/ΣV ≤ B/6, q<sub>max,min</sub> = (ΣV/B)·(1 ± 6e/B) ≤ q<sub>allow</sub>.</p>" +
      "<p><b>Сейсм (Мононобе–Окабе):</b> P<sub>AE</sub> = ½·K<sub>AE</sub>·γ·H²·(1 − k<sub>v</sub>), ψ = atan(k<sub>h</sub>/(1 − k<sub>v</sub>)); динамик нэмэгдэл ≈ 0.6·H-т үйлчилнэ. <b>Ойлголт:</b> хана хэдхэн мм шилжихэд даралт идэвхтэй утга хүртэл буурдаг, харин ар талын усны даралтыг хананы шилжилт сулруулдаггүй — иймээс ихэнх тулах ханыг бетон биш, ус зайлуулалт барьж байдаг.</p>",
    safety: "Элсэн савны шилэн хана — ачааллыг аажим өгөх; бодит ухмалд тулгуургүй эгц хананы ойр ажиллахгүй (1.5 м-ээс гүн бол бэхэлгээ); хүнд загварыг өргөх дүрэм.",
    steps: ["Саванд элсийг өнгөт зурвастайгаар давхарлан дүүргэж нягтыг хэмжинэ", "Ханыг хөдөлгөөгүй үеийн (тайван) даралтыг бүртгэнэ", "Ханыг гадагш аажим шилжүүлж даралт буурч идэвхтэй төлөвт хүрэхийг ажиглана", "Ханыг дотогш түлхэж идэвхгүй эсэргүүцлийг хэмжинэ", "Ранкин/Кулоны тооцоотой харьцуулна", "Тулах хананы хэмжээсийг сонгож гурван шалгалтыг хийнэ"],
    params: [
      { k: "bf", n: "Дүүргэлт", opts: Object.entries(BF).map(([k, v]) => [k, v.n]), v: "dense" },
      { k: "H", n: "Хананы өндөр H", u: "м", min: 2, max: 10, step: 0.5, v: 5 },
      { k: "q", n: "Гадаргын ачаалал q", u: "кПа", min: 0, max: 50, step: 5, v: 10 },
      { k: "beta", n: "Дүүргэлтийн налуу β", u: "°", min: 0, max: 25, step: 1, v: 0 },
      { k: "dr", n: "Хананы үрэлт δ/φ", u: "", min: 0, max: 1, step: 0.05, v: 0.67 },
      { k: "zw", n: "Ар талын УГТ (оройгоос; = H — хуурай)", u: "м", min: 0, max: 10, step: 0.25, v: 10 },
      { k: "wt", n: "Хананы төрөл", opts: [["cant", "Булан хэлбэрийн (консоль)"], ["gravity", "Хүндийн (бетон)"]], v: "cant" },
      { k: "Bb", n: "Суурийн өргөн B", u: "м", min: 1, max: 8, step: 0.05, v: 3 },
      { k: "toe", n: "Хурууны урт / B", u: "", min: 0.1, max: 0.5, step: 0.05, v: 0.3 },
      { k: "tb", n: "Суурийн үрэлт tan δ_b", u: "", min: 0.3, max: 0.7, step: 0.01, v: 0.5 },
      { k: "qa", n: "Зөвшөөрөгдөх даралт q_allow", u: "кПа", min: 100, max: 500, step: 10, v: 250 },
      { k: "kh", n: "Сейсмийн коэффициент k_h", u: "", min: 0, max: 0.3, step: 0.01, v: 0 },
      { k: "dmm", n: "Савны хананы шилжилт (загвар)", u: "мм", min: -30, max: 30, step: 0.1, v: 0 },
      { k: "view", n: "График", opts: [["K", "K – δ/H (S-муруй)"], ["P", "Даралтын эпюр – гүн"]], v: "K" },
    ],
    actions: [{ k: "fill", n: "Савыг элсээр дүүргэх", icon: "play" }, { k: "out", n: "Ханыг гадагш (дарж байх)", hold: true }, { k: "in", n: "Ханыг дотогш (дарж байх)", hold: true }, { k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "check", n: "Тооцоо, шалгалт", icon: "zap" }, { k: "clog", n: "Ус зайлуулалт бөглөрөх", icon: "drop" }, { k: "shake", n: "Газар хөдлөлт", icon: "zap" }],
    chart: { x: CH.K.x, y: CH.K.y, type: "both", series: CH.K.series },
    cols: ["Шилжилт, мм", "Хүч, Н", "K хэмж.", "K онол", "Төлөв"],
    view: { pos: [-0.6, 6.8, 15.6], target: [-0.8, 2.3, -0.3] },
    reset() {
      filled = false; fillT = 0; dmm = 0; holdDir = 0; pts = []; st = "idle"; clogT = 0; shakeT = 0; shakeKh = 0; X.setParam("dmm", 0);
      sandM.color.copy(X.col(bf().col)); fillM.color.copy(X.col(bf().col)); if (+X.p.zw > +X.p.H) X.setParam("zw", +X.p.H);
      X.plotClear(); setChart(); X.result(null); recalc(true); drawSand(); I.tick(0);
    },
    onParam(k, v) {
      if (k === "bf") { pts = []; X.clearRows(); sandM.color.copy(X.col(bf().col)); fillM.color.copy(X.col(bf().col)); filled = false; fillT = 0; dmm = 0; X.setParam("dmm", 0); drawSand(); recalc(true); setChart(); return; }
      if (k === "view") { setChart(); return; }
      if (k === "dmm") { if (!filled) { X.note("Эхлээд савыг элсээр дүүргэнэ үү", true); X.setParam("dmm", 0); return; } dmm = +v; drawSand(); return; }
      if (k === "H" && +X.p.zw > +X.p.H) X.setParam("zw", +X.p.H);
      if (k === "zw" && +v > +X.p.H) X.setParam("zw", +X.p.H);
      recalc(k === "H" || k === "Bb" || k === "wt" || k === "toe" || k === "q" || k === "beta"); if (k === "dr") setChart();
    },
    onAction(k, down) {
      if (k === "fill") { if (filled || st === "fill") return X.note("Сав дүүрсэн байна — «Эхнээс» дарж дахин дүүргэнэ"); st = "fill"; fillT = 0; return; }
      if (k === "out" || k === "in") { if (!filled) { if (down) X.note("Эхлээд савыг элсээр дүүргэнэ үү", true); return; } holdDir = down ? (k === "out" ? 1 : -1) : 0; return; }
      if (k === "rec") { if (!filled) return X.note("Сав хоосон байна", true); const m = measK(), s = bf(), dl = +X.p.dr * s.phi, Kth = dmm > 0.6 ? KaC(s.phi, dl, 0, 0) : dmm < -6 ? KpC(s.phi, dl) : dmm > 0 || dmm < 0 ? Kmob(dmm) : 1 - Math.sin(s.phi * D2R);
        pts.push({ d: dmm, K: m.K, F: m.F }); X.row([r2(dmm), r1(m.F), r3(m.K), r3(Kth), state(dmm)]); X.step(dmm === 0 ? 1 : dmm > 0 ? 2 : 3); if (pts.length >= 4) X.step(4); plotChart(); X.sync(); return; }
      if (k === "check") { const r = calc(); rC = r; conclude(r); X.step(5); placeSection(r); return; }
      if (k === "clog") { if (clogT > 0) { clogT = 0; X.note("Ус зайлуулалтыг цэвэрлэв — УГТ буурна"); X.setParam("zw", +X.p.H); recalc(false); return; } clogT = 0.001; X.note("Ус зайлуулах нүх бөглөрлөө — ар талд ус хуримтлагдаж байна…", true); return; }
      if (k === "shake") { shakeT = 3; if (+X.p.kh === 0) shakeKh = 0.15; X.note(`Газар хөдлөлт: k_h = ${(+X.p.kh + shakeKh).toFixed(2)} — Мононобе–Окабе`); recalc(false); }
    },
    tick(dt) {
      if (st === "fill") { fillT += dt / 3; if (g8(dt)) drawSand(); if (fillT >= 1) { filled = true; st = "idle"; X.step(0); drawSand(); X.note(`Сав дүүрэв: γ = ${bf().g} кН/м³, φ = ${bf().phi}° (нягтыг хэмжсэн)`); } }
      if (holdDir) { dmm = clamp(dmm + holdDir * dt * (Math.abs(dmm) < 3 ? 1.2 : 5), -30, 30); X.setParam("dmm", +dmm.toFixed(1)); if (g8(dt)) drawSand(); }
      if (clogT > 0) { clogT += dt; const zw = Math.max(0, +X.p.zw - dt * 1.2); if (zw !== +X.p.zw) { X.setParam("zw", +zw.toFixed(2)); rC = calc(); placeSection(rC); if (X.p.view === "P") plotChart(); } }
      if (shakeT > 0) { shakeT -= dt; const a = shakeT > 0 ? Math.sin(shakeT * 50) * 0.03 : 0; tank.position.x = a; if (secG) secG.position.x = SX + a; if (shakeT <= 0) { shakeKh = 0; tank.position.x = 0; if (secG) secG.position.x = SX; recalc(false); } }
      // хана, сав
      const s = bf(), lv = filled ? 1 : clamp(fillT, 0, 1), dx = -dmm / 1000 * 10 * TS * 2; mw.position.x = WX + dx;
      sandBody.scale.set(Math.max(0.01, TX0 + tl - (WX + dx) - 0.07), Math.max(0.001, th * 0.92 * lv), 1); sandBody.position.set((WX + dx + 0.07 + TX0 + tl) / 2, 0.2, 0);
      seg(screw, TX0 + 0.48, th * 0.45 + 0.2, 0, WX + dx - 0.07, th * 0.45 + 0.2, 0); hw.position.set(TX0 + 0.12, th * 0.45 + 0.2, 0); hw.rotation.x = dmm * 2;
      const nq = Math.round(+X.p.q / 12.5); surQ.forEach((b, i) => { b.visible = filled && i < nq; b.position.set(WX + 1.4 + i * 1.1, sandTop, 0); });
      pw.scale.y = Math.max(0.001, th * 0.3 * (clogT > 0 ? 1 : 0)); dg.set(Math.abs(dmm));
      const m = filled ? measK() : null;
      cells.forEach((c, i) => { const r = m?.r[i]; setL(lblCells[i], r ? `${r.F.toFixed(1)} Н` : "—"); lblCells[i].pos = [mw.position.x + 0.55, c.position.y, TZ + tw / 2 + 0.25]; });
      setL(lblT, filled ? `δ = ${dmm.toFixed(1)} мм (δ/H = ${(dmm / 6).toFixed(2)} %) · K = ${m.K.toFixed(3)} · ${state(dmm)}` : st === "fill" ? "Элс асгаж байна…" : "Сав хоосон");
      if (secG && rC) { const unsafe = rC.FSo < 1 ? 1 : rC.FSs < 1 ? 2 : 0; if (unsafe === 1) wallG.rotation.z = Math.min(0.12, wallG.rotation.z + dt * 0.03); else if (unsafe === 2) wallG.position.x = Math.max(-0.35, wallG.position.x - dt * 0.05); else { wallG.rotation.z *= 0.9; wallG.position.x *= 0.9; } wallG.rotation.z = Math.max(0, wallG.rotation.z); wallG.position.x = Math.min(0, wallG.position.x); }
      if (rC) setL(lblS, `FS: хөмрөх ${fin(rC.FSo, 99).toFixed(2)} · гулсах ${fin(rC.FSs, 99).toFixed(2)} · q_max ${Number.isFinite(rC.qmax) ? rC.qmax.toFixed(0) : "∞"} кПа`);
      void s;
    },
    read() {
      const r = rC || calc(), m = filled ? measK() : null, s = bf();
      return [["Мэдрэгч F₁ / F₂ / F₃", m ? m.r.map((q) => q.F.toFixed(1)).join(" / ") : "—", "Н"], ["K хэмжсэн", m ? m.K.toFixed(3) : "—"], ["K_a / K₀ / K_p (Ранкин)", `${r.KaRk.toFixed(3)} / ${r.K0.toFixed(3)} / ${r.Kp.toFixed(2)}`], ["K_a / K_p (Кулон, δ)", `${r.KaCo.toFixed(3)} / ${r.KpCo.toFixed(2)}`],
        ["P_a, үйлчлэх өндөр", `${r.Pa.toFixed(0)} кН/м, ${r.ya.toFixed(2)} м`], ["Усны түлхэлт P_w", r.Pw.toFixed(0), "кН/м"], ["Шаантгийн өнцөг (ажиг./онол)", filled && dmm !== 0 ? `${((dmm > 0 ? 45 + s.phi / 2 : 45 - s.phi / 2) + 1.5 * SN("wg", X.p.bf, Math.sign(dmm))).toFixed(0)}° / ${(dmm >= 0 ? 45 + s.phi / 2 : 45 - s.phi / 2).toFixed(0)}°` : "—"],
        ["FS хөмрөх / гулсах", `${fin(r.FSo, 99).toFixed(2)} / ${fin(r.FSs, 99).toFixed(2)}`], ["Эксцентриситет e (B/6)", `${r.e.toFixed(2)} (${(r.G.B / 6).toFixed(2)})`, "м"], ["q_max / q_min", `${Number.isFinite(r.qmax) ? r.qmax.toFixed(0) : "∞"} / ${r.qmin.toFixed(0)}`, "кПа"], ["K_AE (М–О)", Number.isFinite(r.KE) ? r.KE.toFixed(3) : "—"]];
    },
    busy: () => st !== "idle" || !!holdDir || shakeT > 0,
    snap: () => ({ pts, filled, dmm }),
    load(s) { if (!s) return; pts = Array.isArray(s.pts) ? s.pts.map((p) => ({ d: +p.d || 0, K: +p.K || 0, F: +p.F || 0 })) : []; filled = !!s.filled; dmm = +s.dmm || 0; drawSand(); plotChart(); },
    dispose() { kill(secG); },
  };
  shadow(tank);
  return I;
};




/* ======================= seep — шүүрэлтийн урсгалын тор, өргөх даралт, хөөрөлт ======================= */
GE.seep = (X) => {
  const NX = 120, NZ = 60, N1 = NX + 1, NN = N1 * (NZ + 1);
  const STR = { pile: "Шпунт хана", dam: "Бетон далан (хавтгай ул)", dam_us: "Далан + урд шпунт", dam_ds: "Далан + арын шпунт", dam_blk: "Далан + хучлага" };
  const LANE = { vfs: ["Маш нарийн элс, тоосонцор", 8.5], fs: ["Нарийн элс", 7], ms: ["Дунд ширхэгт элс", 6], cs: ["Бүдүүн элс", 5], gr: ["Хайрга, зөөлөн шавар", 3], hc: ["Хатуу шавар", 1.8] };
  /* ---- торон талбар (нэгж толгой H = 1, k = 1: шугаман тул бүх үр дүн H, k-тай пропорциональ) ---- */
  const h = new Float64Array(NN), cE = new Float64Array(NN), cW = new Float64Array(NN), cN = new Float64Array(NN), cS = new Float64Array(NN), cT = new Float64Array(NN), fix = new Uint8Array(NN);
  const vx = new Float32Array(NN), vd = new Float32Array(NN), psi = new Float64Array(NN);
  let G = null, P = null, res = 1, solving = false, anim = false, solved = false, sweeps = 0;
  function geom() {
    const st = X.p.st, pile = st === "pile", T_ = +X.p.Tl, B = pile ? 0 : +X.p.B, D = Math.min(+X.p.D, 0.85 * T_), Lb = st === "dam_blk" ? 0.8 * B : 0, side = Math.max(1.6 * T_, 10);
    const W = 2 * side + Lb + B, dx = W / NX, dz = T_ / NZ, a = +X.p.an, kx = Math.sqrt(a), kz = 1 / Math.sqrt(a);
    const ib = Math.round(side / dx), iu = Math.round((side + Lb) / dx), id = Math.max(iu, Math.round((side + Lb + B) / dx));
    const cut = pile ? iu : st === "dam_us" ? iu - 1 : st === "dam_ds" ? id : -1, jD = cut >= 0 ? Math.max(1, Math.round(D / dz)) : 0;
    return { st, pile, T: T_, B, D: jD ? jD * dz : 0, Lb, W, dx, dz, kx, kz, ib, iu, id, cut, jD, side, xu: iu * dx, xd: id * dx, xb: ib * dx, dsCut: pile || st === "dam_ds", usCut: pile || st === "dam_us" };
  }
  function setup(cold) {
    G = geom(); const ax = G.kx / (G.dx * G.dx), az = G.kz / (G.dz * G.dz);
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const k = j * N1 + i; let e = i < NX ? ax : 0, w = i > 0 ? ax : 0, n = j > 0 ? az : 0, s = j < NZ ? az : 0;
      if (G.cut >= 0 && j <= G.jD) { if (i === G.cut) e = 0; if (i === G.cut + 1) w = 0; }
      if (!e) w *= 2; else if (!w) e *= 2; if (!n) s *= 2; else if (!s) n *= 2; // ус үл нэвтрэх хил — толин тусгал
      cE[k] = e; cW[k] = w; cN[k] = n; cS[k] = s; cT[k] = e + w + n + s; fix[k] = 0; if (cold) h[k] = 0.5;
      if (j === 0) { if (G.pile ? i <= G.iu : i < G.ib) { fix[k] = 1; h[k] = 1; } else if (G.pile ? i > G.iu : i > G.id) { fix[k] = 1; h[k] = 0; } }
    }
    solved = false; sweeps = 0; res = 1;
  }
  function sweep(om) {
    let mx = 0;
    for (let k = 0; k < NN; k++) { if (fix[k]) continue;
      const hn = (cE[k] ? cE[k] * h[k + 1] : 0) + (cW[k] ? cW[k] * h[k - 1] : 0) + (cN[k] ? cN[k] * h[k - N1] : 0) + (cS[k] ? cS[k] * h[k + N1] : 0);
      const d = hn / cT[k] - h[k]; h[k] += om * d; if (d > mx) mx = d; else if (-d > mx) mx = -d; }
    sweeps++; return mx;
  }
  function relax(n, om = 1.92) { for (let i = 0; i < n && res > 1e-7; i++) res = sweep(om); if (res <= 1e-7 && !solved) { solved = true; post(); } }
  /* ---- дараах боловсруулалт: хурд, урсгалын функц, q, U, i_e ---- */
  function post() {
    const { dx, dz, kx, kz } = G, cutAt = (i, j) => G.cut >= 0 && j <= G.jD && i === G.cut;
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const k = j * N1 + i, okE = i < NX && !cutAt(i, j), okW = i > 0 && !cutAt(i - 1, j);
      const gx = okE && okW ? (h[k + 1] - h[k - 1]) / (2 * dx) : okE ? (h[k + 1] - h[k]) / dx : okW ? (h[k] - h[k - 1]) / dx : 0;
      const gd = j === NZ || (j === 0 && !fix[k]) ? 0 : j === 0 ? (h[k + N1] - h[k]) / dz : (h[k + N1] - h[k - N1]) / (2 * dz);
      vx[k] = -kx * gx; vd[k] = -kz * gd;
    }
    for (let i = 0; i <= NX; i++) { psi[NZ * N1 + i] = 0; for (let j = NZ - 1; j >= 0; j--) { const k = j * N1 + i; psi[k] = psi[k + N1] + 0.5 * (vx[k] + vx[k + N1]) * dz; } }
    const fk = G.pile ? G.cut : Math.max(G.iu, G.id - 1); let q1 = 0;
    for (let j = 0; j <= NZ; j++) { if (G.cut === fk && j <= G.jD) continue; const k = j * N1 + fk; q1 += (j === 0 || j === NZ ? 0.5 : 1) * kx * (h[k] - h[k + 1]) / dx * dz; }
    const ub = []; let U1 = 0, Mx = 0;
    if (!G.pile) for (let i = G.iu; i <= G.id; i++) { ub.push([(i - G.iu) * dx, h[i]]); if (i < G.id) { const u = (h[i] + h[i + 1]) / 2; U1 += u * dx; Mx += u * dx * ((i - G.iu) + 0.5) * dx; } }
    const s0 = G.pile ? G.cut + 1 : G.id + 1; let ie1 = 0, iex = s0;
    for (let i = s0; i < Math.min(NX, s0 + 5); i++) { const g = h[2 * N1 + i] / (2 * dz); if (g > ie1) { ie1 = g; iex = i; } }
    let havg = NaN; if (G.dsCut) { const n = Math.max(1, Math.round(G.D / 2 / dx)); let s = 0; for (let i = 0; i < n; i++) s += h[G.jD * N1 + Math.min(NX, s0 + i)]; havg = s / n; }
    const Phi = q1, Nd = clamp(Math.round(4 / Math.max(0.05, Phi)), 5, 24);
    const tipK = G.cut >= 0 ? (G.jD + 1) * N1 + G.cut : Math.round((G.iu + G.id) / 2);
    const taps = Array.from({ length: 10 }, (_, m) => { const i = Math.round(NX * (0.08 + 0.84 * m / 9)), j = Math.round(0.25 * NZ); return { i, j, x: i * dx, d: j * dz, h: h[j * N1 + i] }; });
    P = { q1, Phi, Nd, Nf: Phi * Nd, U1, xc: U1 > 0 ? Mx / U1 : 0, ie1, iex, havg, ub, hTip: h[tipK], taps };
    netDirty = true; if (!hoses || hoses.userData.k !== G) { buildHoses(); if (hoses) hoses.userData.k = G; } plotChart();
  }
  function calc(Hv) {
    const H = Hv ?? +X.p.H, k = 10 ** +X.p.lk, Gs = +X.p.Gs, e = +X.p.e, ic = (Gs - 1) / (1 + e), gp = ic * GAMW;
    if (!P) return null;
    const ell = Math.max(1, G.dsCut ? G.D : 1.5), icE = ic + (X.p.berm ? 20 / (GAMW * ell) : 0), ie = H * P.ie1;
    const Lv = G.usCut || G.dsCut ? 2 * G.D : 0, Lh = G.B + G.Lb, Cw = H > 0 ? (Lv + Lh / 3) / H : Infinity, Creq = (LANE[X.p.soil] || LANE.fs)[1];
    return { H, k, ic, icE, gp, ie, q: k * H * P.Phi * 86400, qNet: k * H * (Math.round(P.Nf * 10) / 10) / P.Nd * 86400, U: GAMW * H * P.U1, xc: P.xc, FSp: ie > 0 ? icE / ie : Infinity,
      FSh: G.dsCut && P.havg > 0 ? (G.D * gp + (X.p.berm ? 20 : 0)) / (H * P.havg * GAMW) : NaN, Cw, Creq, Lv, Lh, Hcr: icE / P.ie1, boil: ie >= icE };
  }
  /* ---- 3D: шүүрэлтийн сав (1.5 × 0.1 × 0.8 м), пьезометрийн самбар, хэмжих цилиндр ---- */
  const SW = 13, TX = -6.5, Y0 = 1.0, TH = 7.0, TZ = 0, TD = 1.0, steel = "#475569";
  const stand = new T.Group(); X.add(stand, 0, 0, TZ);
  [-7.2, 7.2].forEach((x) => [-0.4, 0.4].forEach((z) => { const l = X.box(0.14, Y0, 0.14, steel, { m: 0.5 }); l.position.set(x, 0, z); stand.add(l); }));
  const tb = X.box(15.4, 0.12, TD + 0.3, "#334155", { m: 0.4 }); tb.position.y = Y0 - 0.12; stand.add(tb);
  [TD / 2 + 0.02, -TD / 2 - 0.02].forEach((z) => { const gl = X.box(15, TH, 0.04, X.glass()); gl.position.set(0, Y0, z); gl.renderOrder = 2; stand.add(gl); });
  [-7.5, 7.5].forEach((x) => { const e = X.box(0.12, TH, TD + 0.12, steel, { m: 0.5, r: 0.4 }); e.position.set(x, Y0, 0); stand.add(e); });
  [-6.5, 6.5].forEach((x) => { const s = X.box(0.05, TH * 0.7, TD, own(X, "#94a3b8", { op: 0.55, m: 0.6 })); s.position.set(x, Y0, 0); stand.add(s); X.tag(s, "Перфорацитай хуваах хана (сетка) — тогтмол түвшний камерыг элснээс тусгаарлана"); });
  const [scv, sctx] = canvas(1024, 512), stex = ctex(scv), [bgv, bgc] = canvas(1024, 512);
  const sandFace = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ map: stex, roughness: 0.95 })); sandFace.position.z = TD / 2 + 0.005; stand.add(sandFace);
  X.tag(sandFace, "Элс + шилэн хананы цаана: тэнцүү түвшний шугам (өнгөт), урсгалын шугам (будагч)");
  const sandM = own(X, "#d6c08e", { r: 1 }), sandB = bar(X, 1, TD - 0.02, sandM); stand.add(sandB);
  const watM = own(X, "#2563eb", { op: 0.5, r: 0.1 }), wUp = bar(X, 1, TD - 0.04, watM), wDn = bar(X, 1, TD - 0.04, watM), wUc = bar(X, 1, TD - 0.04, watM); wUp.renderOrder = wDn.renderOrder = wUc.renderOrder = 1; stand.add(wUp, wDn, wUc);
  const concM = own(X, "#8f959d", { r: 0.85 }), dam = bar(X, 1, TD - 0.06, concM); stand.add(dam); X.tag(dam, "Бетон далангийн загвар (суурийн ул ус үл нэвтрэх)");
  const pileM = own(X, "#1f2937", { m: 0.7, r: 0.4 }), pileMesh = X.box(0.07, 1, TD - 0.06, pileM); stand.add(pileMesh); X.tag(pileMesh, "Шпунт хана (ган) — шүүрэлтийн замыг уртасгана");
  const blk = X.box(1, 0.06, TD - 0.06, "#374151", { r: 0.7 }); stand.add(blk); X.tag(blk, "Урд хучлага (ус үл нэвтрэх шавар/геомембран)");
  const berm = X.box(1, 1, TD - 0.06, "#78716c", { r: 1 }); stand.add(berm); X.tag(berm, "Урвуу шүүлтүүр + ачааллын далан (берм) — хөрс угаагдах, хөөрөхөөс хамгаална");
  // тогтмол түвшний сав, хоолой, хэмжих цилиндр
  const sup = X.box(1.2, 1.4, 1.0, own(X, "#cbd5e1", { op: 0.6, r: 0.3 })); X.add(sup, -7.3, 8.6, -1.2); const supW = X.box(1.1, 1.1, 0.9, watM); X.add(supW, -7.3, 8.65, -1.2);
  X.tag(sup, "Дээд бьефийн тогтмол түвшний сав (халих хоолойтой)");
  X.add(X.tube([[-7.3, 8.6, -1.2], [-7.3, 8.0, -0.4], [-7.0, 7.2, 0]], 0.05, "#64748b"));
  const cylV = X.vessel("cyl", { r: 0.32, h: 2.6, color: "#93c5fd", level: 0.05, marks: 10 }); X.add(cylV.g, 7.0, 0, 1.75); X.tag(cylV.g, "Хэмжих цилиндр — гарах урсгалын зарцуулалт (эзлэхүүн / хугацаа)");
  X.add(X.tube([[7.55, 1.4, 0.3], [7.75, 1.4, 0.9], [7.1, 2.85, 1.65]], 0.045, "#64748b"));
  const swatch = X.device({ w: 0.9, h: 0.25, d: 0.7, color: "#1f2937", screen: { w: 0.7, h: 0.16, y: 0.14, bg: "#0b1a12", px: 200 } }); X.add(swatch.g, 5.4, 0, 2.2); X.tag(swatch.g, "Секундомер");
  const syr = new T.Group(); syr.add(X.cyl(0.08, 0.08, 0.9, own(X, "#e9d5ff", { op: 0.7 }))); const ndl = rod(X, 0.012, "#9ca3af", { m: 0.9 }); ndl.scale.y = 0.6; ndl.position.y = -0.6; syr.add(ndl); syr.visible = false; X.add(syr, 0, 0, 0.3); X.tag(syr, "Калийн перманганат тарих зүү");
  // пьезометрийн самбар
  const pb = board(X, 14.4, 6.2, { y: 1.5, px: 1024, bg: "#f8fafc", frame: "#334155" }); X.add(pb.g, 0, 0, -1.9); X.tag(pb.g, "Пьезометрийн самбар — 10 хоолой, түвшин = тухайн цэгийн даралтын толгой");
  pb.scr.set((c, W, H) => { c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; for (let y = H; y > 0; y -= H / 31) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } txt(c, "ПЬЕЗОМЕТРИЙН САМБАР  ·  h = z + u/γw", W / 2, 22, { f: F(22, 800), a: "center", c: "#334155" }); });
  const pzX = Array.from({ length: 10 }, (_, m) => TX + SW * (0.08 + 0.84 * m / 9));
  const pzW = pzX.map((x) => { const t = X.cyl(0.1, 0.1, 6.0, X.glass(), { seg: 12 }); X.add(t, x, 1.55, -1.75); t.renderOrder = 2; const w = X.cyl(0.075, 0.075, 1, "#1d4ed8", { seg: 10 }); X.add(w, x, 1.55, -1.75); w.scale.y = 0.01; return w; });
  let hoses = null; const lblT = X.label("", [0, Y0 + TH + 0.7, 0], { cls: "big" }), lblP = X.label("", [0, 8.1, -1.8]);
  // будагч бөөмс, элс хөөрөлт
  const ND = 220, dyeG = new T.BufferGeometry(), dyeA = new Float32Array(ND * 3), dyeS = new Float32Array(ND * 3); dyeG.setAttribute("position", new T.BufferAttribute(dyeA, 3));
  const dye = new T.Points(dyeG, new T.PointsMaterial({ color: X.col("#7c3aed"), size: 0.075, transparent: true, opacity: 0.9, depthWrite: false })); dye.visible = false; dye.renderOrder = 5; stand.add(dye);
  const NB = 90, boG = new T.BufferGeometry(), boA = new Float32Array(NB * 3), boV = new Float32Array(NB * 3); boG.setAttribute("position", new T.BufferAttribute(boA, 3));
  const boil = new T.Points(boG, new T.PointsMaterial({ color: X.col("#a8916a"), size: 0.07 })); boil.visible = false; stand.add(boil);
  let sc = 0.25, sd = 3, ys = 4; // масштаб дм/м, элсний зузаан (дм), элсний гадарга y
  const xs = (xm) => TX + xm * sc, yd = (dm) => ys - dm * sc;
  function build() {
    sc = SW / G.W; sd = clamp(G.T * sc, 1.3, 5.0); const scy = sd / G.T; ys = Y0 + sd;
    sandFace.scale.set(SW, sd, 1); sandFace.position.set(0, Y0 + sd / 2, TD / 2 + 0.005);
    sandB.scale.set(SW, sd, 1); sandB.position.set(0, Y0, 0);
    dam.visible = !G.pile; if (!G.pile) { dam.scale.x = G.B * sc; dam.position.set(xs((G.xu + G.xd) / 2), ys, 0); }
    pileMesh.visible = G.cut >= 0; if (G.cut >= 0) { const xp = xs((G.cut + 0.5) * G.dx), top = G.pile ? ys + Math.min(TH - sd - 0.3, 12 * scy + 0.5) : ys + 0.3; pileMesh.scale.y = top - (ys - G.D * scy); pileMesh.position.set(xp, ys - G.D * scy, 0); }
    blk.visible = G.Lb > 0; if (G.Lb > 0) { blk.scale.set(G.Lb * sc, 1, 1); blk.position.set(xs(G.xb + G.Lb / 2), ys, 0); }
    buildHoses(); drawBg(); netDirty = true; place();
  }
  function buildHoses() {
    kill(hoses); hoses = new T.Group(); X.add(hoses, 0, 0, 0); if (!P) return;
    P.taps.forEach((t, m) => { const y = Y0 + sd * (1 - t.d / G.T); hoses.add(X.tube([[pzX[m], y, -TD / 2], [pzX[m], Math.min(y, 1.45), -1.2], [pzX[m], 1.56, -1.75]], 0.022, "#94a3b8", { seg: 12 })); });
  }
  const scY = () => sd / G.T;
  function place() {
    const r = calc(); if (!r) return; const hs = Math.min(TH - sd - 0.2, r.H * scY());
    if (!G.pile) dam.scale.y = Math.max(0.5, (r.H + 1.5) * scY());
    const xUp = G.pile ? xs(G.xu + G.dx / 2) : xs(G.xb); wUp.scale.set(xUp - (TX - 1), Math.max(0.01, hs), 1); wUp.position.set((xUp + TX - 1) / 2, ys, 0);
    wUc.scale.set(0.95, ys + hs - Y0, 1); wUc.position.set(-7.0, Y0, 0); wDn.scale.set(0.95, sd, 1); wDn.position.set(7.0, Y0, 0);
    berm.visible = !!X.p.berm; if (X.p.berm) { const x0 = G.pile ? G.xu + G.dx : G.xd, L = Math.min(G.W - x0 - 1, Math.max(4, G.T * 0.6)); berm.scale.set(L * sc, 1.0 * scY() + 0.06, 1); berm.position.set(xs(x0 + L / 2), ys, 0); }
    syr.position.set(xs(G.pile ? G.xu - 2 : G.xb - 2), ys + hs + 0.2, 0.3);
    if (P) P.taps.forEach((t, m) => { const lvl = Math.min(7.5, ys + r.H * t.h * scY()); pzW[m].scale.y = Math.max(0.01, lvl - 1.55); });
  }
  function drawBg() {
    const c = bgc, W = 1024, H = 512; c.fillStyle = mix("#d6c08e", "#b89a62", 0.2); c.fillRect(0, 0, W, H); soilPat(c, "sand", 0, 0, W, H, 7, 0.9);
    c.fillStyle = "rgba(120,90,40,.10)"; for (let i = 0; i < 6; i++) c.fillRect(0, H * (i + 0.5) / 6, W, 2);
  }
  /* ---- урсгалын тор: marching squares ---- */
  const gx = (i) => i / NX * 1024, gy = (j) => j / NZ * 512;
  function iso(c, F, lev, skipCut) {
    c.beginPath();
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      if (skipCut && G.cut === i && j < G.jD) continue;
      const k = j * N1 + i, a = F[k] - lev, b = F[k + 1] - lev, d = F[k + N1] - lev, e = F[k + N1 + 1] - lev, p = [];
      if ((a > 0) !== (b > 0)) p.push(gx(i + a / (a - b)), gy(j));
      if ((b > 0) !== (e > 0)) p.push(gx(i + 1), gy(j + b / (b - e)));
      if ((d > 0) !== (e > 0)) p.push(gx(i + d / (d - e)), gy(j + 1));
      if ((a > 0) !== (d > 0)) p.push(gx(i), gy(j + a / (a - d)));
      if (p.length >= 4) { c.moveTo(p[0], p[1]); c.lineTo(p[2], p[3]); } if (p.length === 8) { c.moveTo(p[4], p[5]); c.lineTo(p[6], p[7]); }
    }
    c.stroke();
  }
  let netDirty = true, dyeOn = false, dyeT = 0, boilOn = false, settle = 0;
  function drawNet() {
    const c = sctx; c.drawImage(bgv, 0, 0);
    if (P || anim) {
      const Nd = P ? P.Nd : 12; c.lineWidth = 3;
      for (let m = 1; m < Nd; m++) { const lv = 1 - m / Nd; c.strokeStyle = mix("#1d4ed8", "#ea580c", m / Nd); iso(c, h, lv, true); }
      if (solved && P && P.q1 > 0) { const Nf = Math.max(1, Math.round(P.Nf)); c.strokeStyle = dyeOn ? "rgba(124,58,237,.9)" : "rgba(30,41,59,.6)"; c.lineWidth = dyeOn ? 4 : 2.4; c.setLineDash(dyeOn ? [] : [10, 8]);
        for (let n = 1; n < Nf; n++) { const lv = P.q1 * n / Nf; c.beginPath(); iso(c, psi, lv, false); } c.setLineDash([]); }
    }
    if (G.cut >= 0) { c.fillStyle = "#111827"; c.fillRect(gx(G.cut + 0.5) - 4, 0, 8, gy(G.jD)); }
    if (!G.pile) { c.fillStyle = "rgba(55,65,81,.9)"; c.fillRect(gx(G.iu), 0, gx(G.id) - gx(G.iu), 6); }
    if (G.Lb > 0) { c.fillStyle = "#111827"; c.fillRect(gx(G.ib), 0, gx(G.iu) - gx(G.ib), 5); }
    if (boilOn && P) { const x0 = gx(P.iex); c.fillStyle = "rgba(90,70,40,.55)"; c.beginPath(); c.ellipse(x0, 0, 60, 46, 0, 0, Math.PI); c.fill(); c.strokeStyle = "#7c2d12"; c.lineWidth = 3; c.beginPath(); c.moveTo(x0 - 6, 40); c.lineTo(x0, 0); c.moveTo(x0 + 10, 36); c.lineTo(x0 + 4, 0); c.stroke(); }
    if (!solved) txt(c, anim ? `SOR давталт ${sweeps} · үлдэгдэл ${res.toExponential(1)}` : "Бодолт…", 512, 470, { f: F(30, 800), a: "center", c: "#0f172a", halo: "#fff", hw: 6 });
    stex.needsUpdate = true; netDirty = false;
  }
  /* ---- будагч бөөмсийн хөдөлгөөн (хурдны талбар, билинеар) ---- */
  function vel(xm, dm) {
    const fi = clamp(xm / G.dx, 0, NX - 1e-6), fj = clamp(dm / G.dz, 0, NZ - 1e-6), i = fi | 0, j = fj | 0, a = fi - i, b = fj - j, k = j * N1 + i;
    const u = (vx[k] * (1 - a) + vx[k + 1] * a) * (1 - b) + (vx[k + N1] * (1 - a) + vx[k + N1 + 1] * a) * b, w = (vd[k] * (1 - a) + vd[k + 1] * a) * (1 - b) + (vd[k + N1] * (1 - a) + vd[k + N1 + 1] * a) * b;
    return [u, w];
  }
  function spawn(p) { const x1 = G.pile ? G.xu : G.xb, x0 = Math.max(G.dx, x1 - G.side * 0.85), R = Math.random(); dyeS[p * 3] = x0 + (x1 - x0) * Math.sqrt(R); dyeS[p * 3 + 1] = 0.02 * G.T; dyeS[p * 3 + 2] = Math.random() * 3; }
  function moveDye(dt) {
    const sp = G.W / Math.max(1e-3, 9 * P.q1 / G.T) * (+X.p.H / 4), xp = G.cut >= 0 ? (G.cut + 0.5) * G.dx : -1;
    for (let p = 0; p < ND; p++) {
      let x = dyeS[p * 3], d = dyeS[p * 3 + 1]; if (dyeS[p * 3 + 2] > 0) { dyeS[p * 3 + 2] -= dt; dyeA[p * 3 + 1] = -50; continue; }
      const [u, w] = vel(x, d); let nx = x + u * sp * dt, nd = d + w * sp * dt;
      if (xp > 0 && d < G.D && (x - xp) * (nx - xp) < 0) nx = x;
      if (nd < 0) { if (nx > (G.pile ? G.xu : G.xd)) { spawn(p); continue; } nd = 0; }
      if (nd > G.T) nd = G.T; if (nx < 0 || nx > G.W) { spawn(p); continue; }
      dyeS[p * 3] = nx; dyeS[p * 3 + 1] = nd; dyeA[p * 3] = xs(nx); dyeA[p * 3 + 1] = Y0 + sd * (1 - nd / G.T); dyeA[p * 3 + 2] = TD / 2 + 0.03;
    }
    dyeG.attributes.position.needsUpdate = true;
  }
  function moveBoil(dt) {
    const x0 = xs(P.iex * G.dx);
    for (let p = 0; p < NB; p++) { let y = boA[p * 3 + 1]; if (y <= ys - 0.01 || boV[p * 3 + 1] === 0) { boA[p * 3] = x0 + (Math.random() - 0.5) * 0.2; boA[p * 3 + 1] = ys; boA[p * 3 + 2] = (Math.random() - 0.5) * 0.8; boV[p * 3] = (Math.random() - 0.5) * 0.6; boV[p * 3 + 1] = 0.8 + Math.random() * 1.2; boV[p * 3 + 2] = (Math.random() - 0.5) * 0.4; y = ys; }
      boV[p * 3 + 1] -= 4 * dt; boA[p * 3] += boV[p * 3] * dt; boA[p * 3 + 1] = y + boV[p * 3 + 1] * dt; boA[p * 3 + 2] += boV[p * 3 + 2] * dt; }
    boG.attributes.position.needsUpdate = true;
  }
  /* ---- график ---- */
  let vars = [];
  const VC = ["#2563eb", "#dc2626", "#16a34a", "#f59e0b", "#7c3aed"];
  function setChart() {
    const r = calc();
    if (X.p.view === "I") X.chartCfg({ x: "Дээд бьефийн толгой H, м", y: "Гарах градиент i_e · FS", type: "line", series: [{ n: "i_e = Δh/Δl (FD)", c: "#dc2626" }, { n: "FS = i_c/i_e", c: "#16a34a" }], lines: r ? [{ y: r4(r.ic), n: "i_c", c: "#7c2d12" }].concat(X.p.berm ? [{ y: r4(r.icE), n: "i_c + берм", c: "#78716c" }] : []).concat([{ x: r.H, n: "H", c: "#2563eb" }]) : [], xr: [0, 12], yr: [0, 5] });
    else X.chartCfg({ x: "Суурийн улны дагуух зай (дээд ирмэгээс), м", y: "Өргөх даралт u, кПа", type: "line", series: [{ n: "Одоогийн", c: "#0f172a" }].concat(vars.map((v, i) => ({ n: v.n, c: VC[i % 5] }))), lines: [], xr: undefined, yr: undefined });
    plotChart();
  }
  function plotChart() {
    if (!P) return; const r = calc();
    if (X.p.view === "I") { const a = [], b = []; for (let i = 1; i <= 48; i++) { const H = i * 0.25, ie = H * P.ie1; a.push([H, r4(ie)]); b.push([H, r3(Math.min(5, r.icE / ie))]); } X.plotSet(0, a); X.plotSet(1, b); return; }
    X.plotSet(0, P.ub.map(([x, u]) => [r2(x), r2(GAMW * r.H * u)])); vars.forEach((v, i) => X.plotSet(i + 1, v.pts));
  }
  function conclude(r) {
    X.result(`<b>${STR[G.st]}</b>, H = ${r.H.toFixed(1)} м, k = ${r.k.toExponential(1)} м/с, k<sub>x</sub>/k<sub>z</sub> = ${X.p.an}: Ф = q/(kH) = N<sub>f</sub>/N<sub>d</sub> = ${P.Phi.toFixed(3)} (N<sub>f</sub> ≈ ${P.Nf.toFixed(1)}, N<sub>d</sub> = ${P.Nd}) → q = <b>${r.q.toFixed(2)} м³/хон/м</b>` +
      (G.pile ? "" : `, өргөх хүч U = <b>${r.U.toFixed(0)} кН/м</b> (дээд ирмэгээс ${r.xc.toFixed(1)} м)`) + `; i<sub>e</sub> = <b>${r.ie.toFixed(2)}</b>, i<sub>c</sub> = ${r.ic.toFixed(2)} → FS<sub>шүүрэлт</sub> = <b>${fin(r.FSp, 99).toFixed(2)}</b> (≥ 3–5 шаардлагатай)` +
      (Number.isFinite(r.FSh) ? `, Терцагийн хөөрөлт FS = <b>${r.FSh.toFixed(2)}</b> (≥ 1.5–2)` : "") + `; Лэйн C<sub>w</sub> = ${fin(r.Cw, 99).toFixed(1)} (≥ ${r.Creq} ${r.Cw >= r.Creq ? "✓" : "✗"}); хөөрөлт эхлэх H<sub>cr</sub> ≈ <b>${r.Hcr.toFixed(1)} м</b>. ` +
      (G.st === "dam_us" ? "Урд шпунт өргөх даралтыг бүх улын дагуу бууруулав. " : G.st === "dam_ds" ? "Арын шпунт гарах градиентийг эрс бууруулсан боловч улын доорх өргөх даралтыг нэмэгдүүлэв. " : G.st === "dam_blk" ? "Хучлага шүүрэлтийн замыг уртасгаж q ба U-г бууруулав. " : "") +
      "Шүүрэлтийн замыг <b>хаана</b> уртасгах нь чухал: урд хаалт өргөлтийг, арын хаалт хөлийг хамгаална; i<sub>e</sub> ≈ 1 болоход хөөрөлт анхааруулгагүй эхэлдэг.");
  }
  function relaxNow(cold) { setup(cold); build(); relax(cold ? 1200 : 700); solving = !solved; anim = false; if (solved) { place(); conclude(calc()); } }
  const g8 = gate(8);
  let holdH = false, hAcc = NaN, measT = 0, qMeas = NaN, piezoRead = false;
  const I = {
    title: "Хөрсний ус, шүүрэлт: шпунт хана/бетон далангийн доорх шүүрэлтийн урсгалын тор, шүүрэлтийн зарцуулалт, өргөх даралт, гарах градиент",
    goal: "Шүүрэлтийн савны загварт будагч бодисоор <b>урсгалын шугам</b>, пьезометрээр <b>тэнцүү түвшний шугам</b>-ыг ажиглаж урсгалын тор байгуулах; Лапласын тэгшитгэлийг төгсгөлөг ялгавраар бодож <b>шүүрэлтийн зарцуулалт, суурийн улны өргөх даралт, гарах градиент</b>-ийг тооцоолох; критик градиенттэй харьцуулан <b>хөрс хөөрөх/суффозийн</b> аюулгүйн коэффициентийг үнэлж, шпунтын гүн, урд хучлага, анизотропийн нөлөөг судлах.",
    kit: ["Шилэн ханатай шүүрэлтийн сав (1.5 × 0.1 × 0.8 м), элс", "Загвар шпунт/далангийн суурь", "Дээд/доод бьефийн тогтмол түвшний сав", "Пьезометрийн хоолойн самбар 10–12 ш", "Будагч бодис (калийн перманганат) тарих зүү", "Хэмжих цилиндр, секундомер"],
    theory: "<p><b>Тогтвортой шүүрэлт</b> (Дарси + тасралтгүй байдал): ∂²h/∂x² + ∂²h/∂z² = 0 (изотроп). Анизотроп k<sub>x</sub> ≠ k<sub>z</sub>: хувиргасан зүсэлт x′ = x·√(k<sub>z</sub>/k<sub>x</sub>), эквивалент k′ = √(k<sub>x</sub>·k<sub>z</sub>). Энд шууд k<sub>x</sub>∂²h/∂x² + k<sub>z</sub>∂²h/∂z² = 0-ийг 121 × 61 торон дээр бодно.</p>" +
      "<p><b>Төгсгөлөг ялгавар</b> (дөрвөлжин тор): h<sub>i,j</sub> = ¼·(h<sub>i+1,j</sub> + h<sub>i−1,j</sub> + h<sub>i,j+1</sub> + h<sub>i,j−1</sub>); ус үл нэвтрэх хил (ул, шпунт, ёроол) дээр толин тусгал зангилаа; давталтыг SOR (ω ≈ 1.9)-оор хурдасгана. Урсгалын функц ψ-г ∂ψ/∂z = v<sub>x</sub>-ээр интегралчилна.</p>" +
      "<p><b>Урсгалын тор:</b> q = k·H·N<sub>f</sub>/N<sub>d</sub> (1 м өргөнд, муруй шугаман дөрвөлжин). Сүвийн даралт u = γ<sub>w</sub>·(h − z); өргөх хүч U = ∫u·dB. Гарах градиент i<sub>e</sub> = Δh<sub>сүүлийн</sub>/Δl; критик i<sub>c</sub> = (G<sub>s</sub> − 1)/(1 + e) = γ′/γ<sub>w</sub> ≈ 0.9–1.1; FS<sub>шүүрэлт</sub> = i<sub>c</sub>/i<sub>e</sub> ≥ 3–5 (Харр).</p>" +
      "<p><b>Терцагийн хөөрөлт</b> (шпунтын гүн D): D × D/2 призм, FS = W′/U = D·γ′/(h<sub>avg</sub>·γ<sub>w</sub>) ≥ 1.5–2. <b>Лэйний жигнэсэн мөлхөлт:</b> C<sub>w</sub> = (ΣL<sub>v</sub> + ⅓·ΣL<sub>h</sub>)/H ≥ 8.5 (маш нарийн элс), 7 (нарийн), 6 (дунд), 5 (бүдүүн), 3 (хайрга, зөөлөн шавар), 1.8 (хатуу шавар); Блайгийн арга ⅓-гүйгээр. <b>Шүүлтүүр</b> (Терцаги): D<sub>15,f</sub>/D<sub>85,s</sub> ≤ 4–5 ба D<sub>15,f</sub>/D<sub>15,s</sub> ≥ 4–5.</p>" +
      "<p><b>Ойлголт:</b> шүүрэлтийн замыг <b>хаана</b> уртасгах нь чухал — урд талын хаалт бүх далангийн доорх өргөх даралтыг бууруулж, арын хаалт хөлийг суффозиос хамгаална; гарах градиент ≈ 1 хүрэхэд хөөрөлт бараг анхааруулгагүй эхэлдэг.</p>",
    safety: "Шилэн сав, усны даралт; цахилгаан хэрэгслийг уснаас хол; перманганат будна — бээлий; бодит ухмалд ёроол хөөрөх аюулыг урьдчилан тооцох.",
    steps: ["Саванд элсийг жигд дүүргэж шпунт/суурийн загварыг суулгана", "Дээд, доод бьефийн түвшинг тогтооно", "Пьезометрүүдийн түвшинг бүртгэж тэнцүү түвшний шугам татна", "Будагч бодис тарьж урсгалын шугамыг ажиглана", "Зарцуулалтыг хэмжиж урсгалын торын тооцоотой тулгана", "Дээд түвшинг өсгөж гарах градиент критикт хүрэхэд хөрс хөөрөхийг ажиглана"],
    params: [
      { k: "st", n: "Байгууламж", opts: Object.entries(STR), v: "dam" },
      { k: "H", n: "Толгойн зөрүү H", u: "м", min: 0.5, max: 12, step: 0.1, v: 4 },
      { k: "D", n: "Шпунтын гүн D", u: "м", min: 0, max: 8, step: 0.25, v: 3 },
      { k: "B", n: "Суурийн өргөн B", u: "м", min: 4, max: 30, step: 0.5, v: 12 },
      { k: "Tl", n: "Нэвчимтгий үеийн зузаан T", u: "м", min: 5, max: 30, step: 0.5, v: 12 },
      { k: "lk", n: "Шүүрэлтийн коэффициент log₁₀k (k, м/с)", u: "", min: -6, max: -3, step: 0.1, v: -4 },
      { k: "an", n: "Анизотропи k_x/k_z", u: "", min: 1, max: 25, step: 0.5, v: 1 },
      { k: "Gs", n: "Хатуу хэсгийн хувийн жин G_s", u: "", min: 2.6, max: 2.75, step: 0.01, v: 2.65 },
      { k: "e", n: "Сүвэрхэгийн коэффициент e", u: "", min: 0.5, max: 0.9, step: 0.01, v: 0.65 },
      { k: "soil", n: "Хөрс (Лэйний ангилал)", opts: Object.entries(LANE).map(([k, v]) => [k, `${v[0]} (C_w ≥ ${v[1]})`]), v: "fs" },
      { k: "berm", n: "Доод бьефийн шүүлтүүр/берм", bool: true, v: false },
      { k: "view", n: "График", opts: [["U", "Өргөх даралтын эпюр (хувилбарууд)"], ["I", "i_e ба FS – H"]], v: "U" },
    ],
    actions: [{ k: "solve", n: "Бодох (SOR давталт)", icon: "play", pri: true }, { k: "dye", n: "Будагч тарих", icon: "drop" }, { k: "piezo", n: "Пьезометр унших" }, { k: "meas", n: "Зарцуулалт хэмжих" }, { k: "raise", n: "Түвшин өсгөх (дарж байх)", hold: true }, { k: "berm", n: "Шүүлтүүр берм нэмэх/авах" }, { k: "rec", n: "Бүртгэх", icon: "plus" }],
    chart: { x: "Суурийн улны дагуух зай (дээд ирмэгээс), м", y: "Өргөх даралт u, кПа", type: "line", series: [{ n: "Одоогийн", c: "#0f172a" }] },
    cols: ["Хувилбар", "H, м", "N_f", "N_d", "q, м³/хон/м", "U, кН/м", "i_e", "FS"],
    view: { pos: [0.4, 8.2, 19.8], target: [0, 3.4, -0.6] },
    reset() {
      vars = []; dyeOn = false; boilOn = false; settle = 0; holdH = false; measT = 0; qMeas = NaN; piezoRead = false; dye.visible = false; boil.visible = false; syr.visible = false; cylV.setLevel(0.05);
      stand.rotation.z = 0; X.plotClear(); X.result(null); relaxNow(true); setChart(); netDirty = true; I.tick(0);
    },
    onParam(k) {
      if (k === "view") { setChart(); return; }
      if (k === "H" || k === "Gs" || k === "e" || k === "soil" || k === "lk" || k === "berm") { place(); if (P) { boilOn = false; settle = 0; conclude(calc()); } setChart(); return; }
      boilOn = false; settle = 0; relaxNow(false); setChart();
    },
    onAction(k, down) {
      if (k === "solve") { setup(true); build(); anim = true; solving = true; X.step(0); X.note("SOR давталт: h⁽ⁿ⁺¹⁾ = h⁽ⁿ⁾ + ω·(¼Σh − h⁽ⁿ⁾) — тэнцүү түвшний шугамууд тогтворжихыг ажигла"); return; }
      if (!solved && k !== "raise") return X.note("Бодолт дуусаагүй байна…", true);
      if (k === "dye") { dyeOn = !dyeOn; dye.visible = dyeOn; syr.visible = dyeOn; if (dyeOn) { for (let p = 0; p < ND; p++) spawn(p); X.step(3); X.note(`Перманганат тарив — урсгалын шугам шпунт/улыг тойрч муруйна (N_f ≈ ${P.Nf.toFixed(1)} суваг)`); } netDirty = true; return; }
      if (k === "piezo") { const r = calc(); piezoRead = true; X.step(1); X.step(2); X.note("Пьезометр (дээд бьефээс доош, 0.25T гүнд), толгой h, м: " + P.taps.map((t, m) => `P${m + 1} ${(r.H * t.h * (1 + 0.01 * SN("pz", m, r.H, G.st))).toFixed(2)}`).join(" · ")); return; }
      if (k === "meas") { measT = 4; cylV.setLevel(0.05); const r = calc(); qMeas = r.q * (1 + 0.045 * SN("seepq", G.st, r.H, X.p.lk, X.p.an, X.p.Tl)); return; }
      if (k === "raise") { holdH = !!down; hAcc = +X.p.H; if (down && X.p.view !== "I") { X.setParam("view", "I"); setChart(); } return; }
      if (k === "berm") { X.setParam("berm", !X.p.berm); I.onParam("berm", X.p.berm); X.note(X.p.berm ? "Урвуу шүүлтүүр + берм (1 м, γ = 20 кН/м³) — хөлийн хэсгийн үр ашигт хүчдэлийг нэмэгдүүлнэ" : "Берм авав"); return; }
      if (k === "rec") { const r = calc(), n = `${STR[G.st]}${G.cut >= 0 ? ` D=${G.D.toFixed(1)}` : ""}${X.p.an > 1 ? ` a=${X.p.an}` : ""}`;
        X.row([n, r1(r.H), r1(P.Nf), P.Nd, r3(r.q), G.pile ? "—" : r1(r.U), r3(r.ie), r2(fin(r.FSp, 99))]);
        if (!G.pile) { if (vars.length >= 5) vars.shift(); vars.push({ n: n.length > 28 ? n.slice(0, 28) : n, pts: P.ub.map(([x, u]) => [r2(x), r2(GAMW * r.H * u)]) }); if (X.p.view === "U") setChart(); }
        conclude(r); X.step(4); X.sync(); }
    },
    tick(dt) {
      if (solving) { relax(anim ? 4 : 60, anim ? 1.6 : 1.92); if (g8(dt)) netDirty = true; if (solved) { solving = false; anim = false; place(); setChart(); conclude(calc()); X.note(`Бодолт нийлэв: ${sweeps} давталт, Ф = N_f/N_d = ${P.Phi.toFixed(3)}`); } }
      if (holdH) { hAcc = Math.min(12, (Number.isFinite(hAcc) ? hAcc : +X.p.H) + dt * 0.9); if (r1(hAcc) !== +X.p.H) { X.setParam("H", r1(hAcc)); place(); if (g8(dt)) setChart(); } }
      const r = solved ? calc() : null;
      if (r && r.boil && !boilOn) { boilOn = true; netDirty = true; X.step(5); X.note(`Хөрс хөөрөв! i_e = ${r.ie.toFixed(2)} ≥ i_c${X.p.berm ? "+берм" : ""} = ${r.icE.toFixed(2)} (H = ${r.H.toFixed(1)} м) — элс буцалж, байгууламж суулт өгнө`, true); conclude(r); }
      if (r && !r.boil && boilOn) { boilOn = false; netDirty = true; }
      boil.visible = boilOn; if (boilOn) { moveBoil(dt); settle = Math.min(0.25, settle + dt * 0.03); }
      dam.position.y = ys - settle * 0.5; dam.rotation.z = -settle * 0.12;
      if (dyeOn && solved) { dyeT += dt; moveDye(dt); }
      if (measT > 0) { measT -= dt; cylV.setLevel(clamp(0.05 + 0.85 * (1 - measT / 4), 0, 0.9)); setS(swatch.scr, (4 - Math.max(0, measT)).toFixed(1) + " с"); if (measT <= 0) { X.step(4); X.note(`Хэмжсэн q = ${qMeas.toFixed(2)} м³/хон/м (загварын масштабаас шилжүүлсэн) · FD ${calc().q.toFixed(2)} · урсгалын тор ${calc().qNet.toFixed(2)}`); } }
      if (netDirty) drawNet();
      if (r) { setL(lblT, `H = ${r.H.toFixed(1)} м · q = ${r.q.toFixed(2)} м³/хон/м · i_e = ${r.ie.toFixed(2)} · FS = ${fin(r.FSp, 99).toFixed(2)}${boilOn ? " · ХӨӨРӨЛТ!" : ""}`); setL(lblP, `Пьезометрүүд: ${P.taps.map((t) => (r.H * t.h).toFixed(1)).join(" · ")} м`); }
      else setL(lblT, `SOR: ${sweeps} давталт`);
    },
    read() {
      const r = solved ? calc() : null; if (!r) return [["Бодолт", `${sweeps} давталт, үлдэгдэл ${res.toExponential(1)}`]];
      return [["Толгой шпунтын үзүүр/улны дунд", (r.H * P.hTip).toFixed(2), "м"], ["q: FD / тор / хэмжсэн", `${r.q.toFixed(2)} / ${r.qNet.toFixed(2)} / ${Number.isFinite(qMeas) ? qMeas.toFixed(2) : "—"}`, "м³/хон/м"], ["N_f / N_d (Ф)", `${P.Nf.toFixed(1)} / ${P.Nd} (${P.Phi.toFixed(3)})`],
        ["Өргөх хүч U, төв", G.pile ? "—" : `${r.U.toFixed(0)} кН/м, ${r.xc.toFixed(1)} м`], ["Гарах градиент i_e", r.ie.toFixed(3)], ["i_c (+берм)", `${r.ic.toFixed(3)}${X.p.berm ? ` (${r.icE.toFixed(2)})` : ""}`], ["FS шүүрэлт (i_c/i_e)", fin(r.FSp, 99).toFixed(2)],
        ["FS хөөрөлт (Терцаги)", Number.isFinite(r.FSh) ? r.FSh.toFixed(2) : "—"], ["Лэйн C_w / шаардлага", `${fin(r.Cw, 99).toFixed(1)} / ${r.Creq}`], ["Критик толгой H_cr", r.Hcr.toFixed(1), "м"], ["Пьезометр P1…P10", piezoRead ? P.taps.map((t) => (r.H * t.h).toFixed(1)).join(" ") : "—", "м"]];
    },
    busy: () => solving || holdH || measT > 0 || dyeOn,
    snap: () => ({ vars, dyeOn, qMeas: Number.isFinite(qMeas) ? qMeas : null, piezoRead }),
    load(s) { if (!s) return; vars = Array.isArray(s.vars) ? s.vars.slice(0, 5) : []; dyeOn = !!s.dyeOn; dye.visible = syr.visible = dyeOn; if (dyeOn) for (let p = 0; p < ND; p++) spawn(p); qMeas = s.qMeas ?? NaN; piezoRead = !!s.piezoRead; relaxNow(false); setChart(); },
    dispose() { kill(hoses); dyeG.dispose(); boG.dispose(); dye.material.dispose(); boil.material.dispose(); },
  };
  shadow(stand);
  return I;
};

/* ======================= frost — улирлын хөлдөлт, хүйтний овойлт, цэвдгийн гэсэлт ======================= */
GE.frost = (X) => {
  const LOC = { ub: { n: "Улаанбаатар", fi: 2800, M: -1.2 }, dark: { n: "Дархан", fi: 2600, M: -0.3 }, moron: { n: "Мөрөн (цэвдэгтэй)", fi: 3400, M: -3.2 }, dz: { n: "Даланзадгад", fi: 1700, M: 3.9 }, cust: { n: "Өөрийн FI", fi: 2500, M: null } };
  const SOIL = {
    grav: { n: "Хайрга", lf: 2.6, lu: 2.0, sp: 0.05, tau: 0, fines: "< 2", Gs: 2.68, col: "#a8a090", pat: "grav" },
    sand: { n: "Элс", lf: 2.3, lu: 1.8, sp: 0.3, tau: 30, fines: "≈ 4", Gs: 2.66, col: "#d6c08e", pat: "sand" },
    sloam: { n: "Элсэнцэр", lf: 1.9, lu: 1.5, sp: 1.0, tau: 70, fines: "≈ 12", Gs: 2.68, col: "#c4a36e", pat: "silt" },
    loam: { n: "Шавранцар (овойх)", lf: 1.7, lu: 1.35, sp: 1.6, tau: 100, fines: "≈ 30", Gs: 2.70, col: "#a4845e", pat: "silt" },
    sclay: { n: "Тоосорхог шавар", lf: 1.5, lu: 1.2, sp: 3.5, tau: 130, fines: "≈ 60", Gs: 2.72, col: "#8b6d4e", pat: "clay" },
    peat: { n: "Хүлэр", lf: 0.9, lu: 0.5, sp: 1.0, tau: 80, fines: "—", Gs: 1.6, col: "#4a3b2a", pat: "peat" },
  };
  const BLD = { slab: "Халаалттай шал (газар дээр)", crawl: "Агааржуулалттай доод зай", tsyph: "Термосифонтой гадас" };
  const soil = () => SOIL[X.p.soil] || SOIL.loam, loc = () => LOC[X.p.loc] || LOC.ub;
  const fiOf = (M, A) => { if (A <= 1e-9) return M < 0 ? -M * 365 : 0; const c = clamp(M / A, -1, 1), th = Math.acos(c); return 365 / Math.PI * (A * Math.sin(th) - M * th); };
  const ampFor = (M, FI) => { let a = 0.1, b = 80; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (fiOf(M, m) < FI) a = m; else b = m; } return (a + b) / 2; };
  const CLS = (e) => e < 1 ? "овойдоггүй" : e < 3.5 ? "сул овойх" : e < 7 ? "дунд овойх" : e < 10 ? "хүчтэй овойх" : "хэт овойх";
  /* ---- шинж чанар ---- */
  function props() {
    const s = soil(), w = +X.p.w / 100, rd = +X.p.rd, rho = rd * 1000, FI = +X.p.fi, M = loc().M ?? (3.5 - FI / 800), A = ampFor(M, FI);
    const Lv = rho * w * 334000, Cu = rho * (840 + w * 4190), Cf = rho * (840 + w * 2100), e = Math.max(0.15, s.Gs / rd - 1), n = e / (1 + e), Sr = clamp(w * s.Gs / e, 0.05, 1);
    const nf = 0.9 - 0.4 * (1 - Math.exp(-(+X.p.snow) / 15)), R = (+X.p.xps) / 100 / 0.034, Tg = M + 2 + 4 * (0.9 - nf), FIs = nf * FI;
    const tf = 365 * Math.acos(clamp(M / A, -1, 1)) / Math.PI, vs = FIs / Math.max(1, tf), mu = Cf * vs / Math.max(1, Lv), lc = clamp(1 / Math.sqrt(1 + mu / 2), 0.55, 0.98);
    const stef = (fi) => s.lf * (-R + Math.sqrt(R * R + 2 * fi * 86400 / (Math.max(1, Lv) * s.lf)));
    return { s, w, rd, rho, FI, M, A, Lv, Cu, Cf, e, n, Sr, nf, R, Tg, FIs, tf, mu, lc, stef, XS: stef(FIs), XB: lc * stef(FIs), SP: s.sp * Sr ** 1.5, TI: fiOf(-M, A) };
  }
  /* ---- 1D энтальпийн FD (тодорхой схем), гадаргад синус агаарын температур, n-хүчин зүйл, дулаалгын R ---- */
  const NZ = 120, DZ = 0.1;
  function mkRun() {
    const p = props(), s = p.s, H = new Float64Array(NZ + 1), Tn = new Float64Array(NZ + 1), lam = new Float64Array(NZ + 1), ice = new Float32Array(NZ + 1);
    const HofT = (t) => t <= -0.5 ? p.Cf * (t + 0.5) : t < 0 ? p.Lv * (t + 0.5) / 0.5 : p.Lv + p.Cu * t;
    const kap = s.lu / p.Cu, om = TAU / 365 / 86400, dd = Math.sqrt(2 * kap / om), As = p.A * 0.8;
    for (let i = 0; i <= NZ; i++) { const z = i * DZ; Tn[i] = p.Tg - As * Math.exp(-z / dd) * Math.cos(TAU * (0 - 107) / 365 - z / dd); H[i] = HofT(Tn[i]); }
    const dt0 = 0.35 * DZ * DZ * Math.min(p.Cf, p.Cu) / Math.max(s.lf, s.lu), spd = Math.ceil(86400 / dt0);
    let pt = Infinity; for (let i = 1; i < NZ; i++) if (H[i] < p.Lv / 2) { if (H[0] >= p.Lv / 2) pt = i * DZ; break; } // анхны цэвдгийн тааз
    return { p, H, Tn, lam, ice, pt, d: 0, X: 0, Xmax: 0, rate: 0, heave: 0, seg: 0, cumFI: 0, spd, dts: 86400 / spd, prof: [], xs: [], done: false };
  }
  const TofH = (R, x) => x <= 0 ? x / R.p.Cf - 0.5 : x < R.p.Lv ? -0.5 + 0.5 * x / R.p.Lv : (x - R.p.Lv) / R.p.Cu;
  function frontOf(R) { const L2 = R.p.Lv / 2, H = R.H; let i0 = -1; for (let i = 0; i < 45; i++) if (H[i] < L2) { i0 = i; break; } if (i0 < 0) return 0;
    for (let i = i0; i < NZ; i++) if (H[i + 1] >= L2) return Math.min(R.pt, (i + (L2 - H[i]) / Math.max(1, H[i + 1] - H[i])) * DZ); return Math.min(R.pt, NZ * DZ); }
  function stepDay(R) {
    const p = R.p, s = p.s, { H, Tn, lam } = R, Ta = p.M - p.A * Math.cos(TAU * (R.d - 107) / 365), Ts = Ta < 0 ? p.nf * Ta : Ta;
    if (Ta < 0) R.cumFI += -Ta;
    for (let st = 0; st < R.spd; st++) {
      for (let i = 0; i <= NZ; i++) { Tn[i] = TofH(R, H[i]); lam[i] = Tn[i] < -0.25 ? s.lf : s.lu; }
      const qs = (Ts - Tn[0]) / (p.R + DZ / 2 / lam[0]);
      for (let i = 0; i < NZ; i++) { const kf = 2 * lam[i] * lam[i + 1] / (lam[i] + lam[i + 1]) * (Tn[i + 1] - Tn[i]) / DZ, kb = i === 0 ? -qs : 2 * lam[i] * lam[i - 1] / (lam[i] + lam[i - 1]) * (Tn[i] - Tn[i - 1]) / DZ; H[i] += R.dts * (kf - kb) / (i === 0 ? DZ / 2 : DZ); }
    }
    for (let i = 0; i <= NZ; i++) Tn[i] = TofH(R, H[i]);
    const X0 = R.X; R.X = frontOf(R); R.rate = R.X - X0; R.Xmax = Math.max(R.Xmax, R.X);
    if (R.X > 0.05) { // хөлдөлтийн бүсийн градиент → сегрегацийн ус татал (SP), задгай/битүү систем
      const iF = Math.max(0, Math.floor((R.X - 0.3) / DZ)), gT = Math.max(0, -Tn[iF]) / Math.max(0.05, (R.X - iF * DZ) * 1000), gw = +X.p.gw;
      const fgw = gw <= R.X + 0.2 ? 1 : clamp(Math.exp(-(gw - R.X - 0.2) / 1.2), 0.03, 1), seg = 1.09 * p.SP * gT * 24 * fgw;
      const ins = R.rate > 0 ? 0.09 * p.n * p.Sr ** 4 * R.rate * 1000 : 0; R.seg += seg; R.heave += seg + ins; R.ice[Math.min(NZ, Math.round(R.X / DZ))] += seg;
    }
    if (R.d === 92 || R.d === 123 || R.d === 151) R.prof.push({ d: R.d, pts: Array.from({ length: 61 }, (_, i) => [r2(Tn[i]), r2(-i * DZ)]) });
    R.xs.push([R.d, R.X, R.cumFI]); R.d++; if (R.d >= 240) R.done = true;
  }
  let cache = null, cacheK = "";
  const key = () => ["loc", "fi", "soil", "w", "rd", "snow", "xps", "gw"].map((k) => X.p[k]).join("|");
  function full() { const k = key(); if (cache && cacheK === k) return cache; const R = mkRun(); while (!R.done) stepDay(R); cache = R; cacheK = k; return R; }
  /* ---- хүйтний овойлтын үүр (Ø100 × 100 мм, дээрээс хөлдөөнө, доод +1 °C, Мариоттын сав) ---- */
  const HS = 0.1, AREA = Math.PI * 50 * 50;
  function mkCell() { return { t: 0, X: 0.002, heave: 0, intake: 0, lens: new Float32Array(101), pts: [], Tc: -1, done: false }; }
  function stepCell(C, dth) {
    const p = props(), s = p.s; C.Tc = C.t < 24 ? -1 : C.t < 48 ? -2 : -3; const Tb = 1;
    const gT = Math.abs(C.Tc) / (C.X * 1000), vw = p.SP * gT, qf = s.lf * Math.abs(C.Tc) / C.X, qu = s.lu * Tb / Math.max(0.004, HS - C.X);
    const dX = (qf - qu - 1000 * 334000 * vw / 1000 / 3600) / Math.max(1, p.Lv) * 3600 * dth, X1 = clamp(C.X + dX, 0.002, HS - 0.004), dXr = X1 - C.X; C.X = X1;
    const seg = 1.09 * vw * dth, ins = dXr > 0 ? 0.09 * p.n * p.Sr ** 4 * dXr * 1000 : 0; C.heave += seg + ins; C.intake += vw * dth * AREA / 1000; C.lens[Math.min(100, Math.round(C.X * 1000))] += seg; C.t += dth;
    if (C.t >= 72) C.done = true;
  }
  function cellFull() { const C = mkCell(); while (!C.done) stepCell(C, 0.05); return C; }
  const eps = (C) => C.heave / (C.X * 1000) * 100;
  const tcT = (C, zmm) => { const xf = C.X * 1000; return zmm <= xf ? C.Tc * (1 - zmm / xf) : 1 * (zmm - xf) / Math.max(1, 100 - xf); };
  /* ---- суурь, цэвдэг ---- */
  function fnd(R) {
    const s = soil(), Xd = R.Xmax, df = +X.p.fdep, per = +X.p.per, Af = per * Math.min(df, Xd), Fh = s.tau * Af, Fa = 40 * per * Math.max(0, df - Xd), Fr = +X.p.load + Fa, ok = Fr >= 1.1 * Fh && !(df < Xd && s.sp >= 0.5);
    return { Xd, Af, Fh, Fa, Fr, ok, shallow: df < Xd };
  }
  function thawAt(p, yrs) {
    const s = p.s, ice = +X.p.ice / 100, Lth = ice * 917 * 334000 + p.rho * 0.05 * 334000, Xal = Math.sqrt(2 * s.lu * p.TI * 86400 / Lth), b = X.p.bld;
    let Xt = Xal; if (b === "slab") { const Rf = 0.5 + (+X.p.xps) / 100 / 0.034; Xt = Math.max(Xal, p.lc * s.lu * (-Rf + Math.sqrt(Rf * Rf + 2 * 7300 * 86400 * Math.max(0, yrs) / (Lth * s.lu)))); } else if (b === "tsyph") Xt = 0.6 * Xal; else Xt = 0.9 * Xal;
    const A0 = clamp((+X.p.ice - 18) / 100 * 0.9, 0, 0.45), a0 = 0.03, sig = (19 * Xt / 2 + 50) / 1000, sAdd = (A0 + a0 * sig) * Math.max(0, Xt - Xal);
    return { Xal, Xt, A0, s: sAdd, perm: p.Tg < 0 };
  }
  const principle = (p) => p.Tg >= 0 ? "Улирлын хөлдөлт: суурийн ул ≥ хөлдөлтийн тооцооны гүн, эсвэл дулаалгатай гүехэн суурь, овойдоггүй дэвсгэр" : (clamp((+X.p.ice - 18) / 100 * 0.9, 0, 0.45) > 0.03 ? "I зарчим — цэвдгийг хадгалах (агааржуулалттай доод зай, термосифон, гадас)" : "II зарчим — гэсэлтийг зөвшөөрөх/урьдчилан гэсгээх (суулт бага)");
  /* ---- 3D A: хүйтний овойлтын үүр ---- */
  const CX = -5.4, CZ = 0.2, CB = 0.75, SH = 2.5, SR = 0.62; // дээж ×2.5 масштаб
  const cell = new T.Group(); X.add(cell, CX, 0, CZ);
  const ped = X.rbox(2.2, CB - 0.25, 2.0, 0.06, "#334155", { r: 0.5 }); cell.add(ped);
  const botP = X.cyl(0.85, 0.85, 0.25, "#b45309", { m: 0.6, r: 0.35 }); botP.position.y = CB - 0.25; cell.add(botP); X.tag(botP, "Доод хавтан (+1 °C) — Мариоттын савнаас ус нөхнө (задгай систем)");
  const [ccv, ccx] = canvas(256, 512), ctx2 = ctex(ccv);
  const samp = new T.Mesh(new T.CylinderGeometry(SR, SR, 1, 40, 1, true), new T.MeshStandardMaterial({ map: ctx2, roughness: 0.9 })); samp.geometry.translate(0, 0.5, 0); samp.position.y = CB; cell.add(samp);
  const sampTop = new T.Mesh(new T.CircleGeometry(SR, 32), own(X, "#cbd5e1", { r: 0.6 })); sampTop.rotation.x = -Math.PI / 2; cell.add(sampTop);
  const ring2 = X.cyl(SR + 0.04, SR + 0.04, SH + 0.15, X.glass(), { seg: 40, open: true }); ring2.position.y = CB; ring2.renderOrder = 2; cell.add(ring2); X.tag(samp, "Дээж Ø100 × 100 мм (×2.5 томруулсан) — цагаан зурвас = мөсөн линз");
  const jk = new T.Mesh(new T.CylinderGeometry(0.98, 0.98, SH + 0.1, 36, 1, true, Math.PI * 0.62, Math.PI * 0.76), own(X, "#fde68a", { r: 0.95, side: true })); jk.geometry.translate(0, (SH + 0.1) / 2, 0); jk.position.y = CB; cell.add(jk); X.tag(jk, "Хажуугийн дулаалга — дулааны урсгалыг нэг хэмжээст болгоно");
  const topG = new T.Group(); cell.add(topG);
  const topP = X.cyl(0.78, 0.78, 0.22, "#60a5fa", { m: 0.7, r: 0.3 }); topG.add(topP); X.tag(topP, "Дээд хөргөх хавтан (±0.1 °C), гликолийн эргэлттэй");
  const stem = X.cyl(0.03, 0.03, 0.5, "#9ca3af", { m: 0.9 }); stem.position.y = 0.22; topG.add(stem);
  [-1, 1].forEach((s) => { const post = X.cyl(0.05, 0.05, SH + 1.6, "#9ca3af", { m: 0.85 }); post.position.set(s * 1.0, CB - 0.25, -0.1); cell.add(post); });
  const brg = X.box(2.15, 0.12, 0.2, "#64748b", { m: 0.6 }); brg.position.set(0, CB + SH + 1.3, -0.1); cell.add(brg);
  const dg = dial(X, { r: 0.28, stem: 0.0, div: "0.01 мм" }); dg.g.position.set(0, CB + SH + 0.95, 0.12); cell.add(dg.g); X.tag(dg.g, "Шилжилт хэмжигч (индикатор) — овойлт, мм");
  const tcs = [10, 25, 40, 55, 70, 90].map((zmm) => { const b = X.sphere(0.045, "#dc2626"); b.position.set(SR * 0.72, CB + SH * (1 - zmm / 100), SR * 0.72); cell.add(b); return b; });
  X.tag(tcs[2], "Термопарын цуваа (6 ш, 10–90 мм гүнд)");
  const logr = X.device({ w: 1.5, h: 0.7, d: 0.9, color: "#e2e8f0", screen: { w: 1.25, h: 0.42, y: 0.4, bg: "#0b1a12", px: 320 } }); X.add(logr.g, CX + 1.6, 0, CZ + 1.7); X.tag(logr.g, "Өгөгдөл бүртгэгч: термопар, шилжилт");
  X.wire([CX + SR * 0.72, CB + SH * 0.5, CZ + SR * 0.72], [CX + 1.4, 0.55, CZ + 1.3], "#dc2626", { sag: 0.3, r: 0.02 });
  const chil = X.device({ w: 1.4, h: 1.2, d: 1.1, color: "#cbd5e1", screen: { w: 0.9, h: 0.3, y: 0.95, bg: "#082f49", fg: "#7dd3fc", px: 220 } }); X.add(chil.g, CX - 0.3, 0, CZ - 2.2); X.tag(chil.g, "Хөргөх термостат (гликоль −20…−30 °C)");
  X.add(X.tube([[CX - 0.5, 1.15, CZ - 1.65], [CX - 0.6, CB + SH + 0.6, CZ - 1.0], [CX - 0.4, CB + SH + 0.15, CZ - 0.2]], 0.04, "#1e3a8a"));
  const mar = X.vessel("cyl", { r: 0.3, h: 2.2, color: "#93c5fd", level: 0.85, marks: 10 }); X.add(mar.g, CX - 1.75, 0, CZ + 0.9); X.tag(mar.g, "Мариоттын сав — ус шингээлтийг (мл) хэмжинэ");
  X.add(X.tube([[CX - 1.75, 0.25, CZ + 0.9], [CX - 1.2, 0.3, CZ + 0.5], [CX - 0.8, CB - 0.12, CZ + 0.2]], 0.03, "#64748b"));
  const lblC = X.label("", [CX, CB + SH + 2.1, CZ], { cls: "big" });
  /* ---- 3D B: газрын зүсэлт + байшин ---- */
  const GX0 = -1.6, GW = 9.4, GH = 4.7, GY = 0.3, GZ = 0, GD = 2.4, GL = 12, GM = 8; // 12 м × 8 м
  const gxm = (xm) => GX0 + xm / GL * GW, gyd = (dm) => GY + GH * (1 - dm / GM), TOP = GY + GH;
  const soilM = own(X, soil().col, { r: 0.95 }), blockG = X.box(GW, GH, GD, soilM); X.add(blockG, GX0 + GW / 2, GY, GZ);
  const fr = X.box(GW + 0.2, GY, GD + 0.2, "#334155", { m: 0.3 }); X.add(fr, GX0 + GW / 2, 0, GZ);
  const [gcv, gcx] = canvas(1024, 512), gtex = ctex(gcv);
  const gFace = new T.Mesh(new T.PlaneGeometry(GW, GH), new T.MeshStandardMaterial({ map: gtex, roughness: 0.95 })); X.add(gFace, GX0 + GW / 2, GY + GH / 2, GZ + GD / 2 + 0.005); X.tag(gFace, "Газрын зүсэлт: хөлдөлтийн фронт (цэнхэр), мөсөн линз, УГТ, цэвдэг/гэсэлтийн тогоо");
  const snowM = own(X, "#f8fafc", { r: 0.9 }), snowL = bar(X, GW, GD, snowM), snowR = bar(X, GW, GD, snowM); X.add(snowL, 0, TOP, GZ); X.add(snowR, 0, TOP, GZ); X.tag(snowL, "Цасан бүрхүүл — n-хүчин зүйлийг бууруулна");
  const xpsM = own(X, "#f472b6", { r: 0.7 }), skirt = X.box(1, 0.08, GD + 0.02, xpsM); X.add(skirt, 0, TOP - 0.25, GZ); X.tag(skirt, "XPS дулаалгын хормой (λ ≈ 0.034 Вт/м·К)");
  const house = new T.Group(); X.add(house, gxm(6), TOP, GZ); const HW = gxm(9) - gxm(3);
  const walls = X.box(HW, 2.4, GD * 0.85, "#e7e5e4", { r: 0.8 }); house.add(walls);
  const rs = new T.Shape(); rs.moveTo(-HW / 2 - 0.25, 0); rs.lineTo(HW / 2 + 0.25, 0); rs.lineTo(0, 1.3); rs.closePath();
  const rg = new T.ExtrudeGeometry(rs, { depth: GD * 0.95, bevelEnabled: false }); rg.translate(0, 0, -GD * 0.95 / 2); const roof = new T.Mesh(rg, X.mat("#7f1d1d", { r: 0.7 })); roof.position.y = 2.4; house.add(roof);
  [-1.4, 0, 1.4].forEach((x, i) => { const w = X.box(i === 1 ? 0.6 : 0.8, i === 1 ? 1.5 : 0.7, 0.04, i === 1 ? "#78350f" : "#bae6fd", { r: 0.3 }); w.position.set(x, i === 1 ? 0 : 1.2, GD * 0.425 + 0.01); house.add(w); });
  const posts = [-1, 1].map((s) => { const p = X.box(0.25, 0.6, 0.25, "#9ca3af"); p.position.set(s * (HW / 2 - 0.3), -0.6, 0); house.add(p); return p; });
  const tsy = [-1, 1].map((s) => { const g = new T.Group(); g.add(X.cyl(0.05, 0.05, 3.4, "#94a3b8", { m: 0.8 })); const fins = X.cyl(0.14, 0.14, 0.9, "#cbd5e1", { m: 0.7, seg: 10 }); fins.position.y = 2.4; g.add(fins); g.position.set(gxm(6) + s * (HW / 2 + 0.35), TOP - 2.0, GZ + 0.6); X.add(g); return g; });
  X.tag(tsy[0], "Термосифон — өвөл хөрсний дулааныг агаарт гаргаж цэвдгийг хадгална"); X.tag(walls, "Байшин (халаалттай)");
  const upA = [-1, 1].map((s) => { const a = arrow(X, 1, "#dc2626", 0.05); a.rotation.z = Math.PI; X.add(a, 0, 0, GZ + GD / 2 + 0.2); a.visible = false; return a; });
  const lblG = X.label("", [GX0 + GW / 2, TOP + 4.4, GZ], { cls: "big" }), lblF = X.label("", [gxm(6), GY + 0.4, GZ + GD / 2 + 0.3]);
  /* ---- канвас зураг ---- */
  function drawCell(C) {
    const c = ccx, W = 256, H = 512, p = props(), xf = C ? C.X * 1000 : 0, hv = C ? C.heave : 0, tot = 100 + hv, py = (mm) => mm / tot * H;
    c.fillStyle = p.s.col; c.fillRect(0, 0, W, H); soilPat(c, p.s.pat, 0, 0, W, H, 3, 0.8);
    if (C) { c.fillStyle = "rgba(186,230,253,.55)"; c.fillRect(0, 0, W, py(xf + hv)); let acc = 0;
      for (let i = 0; i <= 100; i++) { const L = C.lens[i]; if (L > 0.02) { const y = py(i + acc); c.fillStyle = "rgba(255,255,255,.92)"; c.fillRect(0, y, W, Math.max(1.5, py(L))); } acc += C.lens[i]; } }
    ctx2.needsUpdate = true;
  }
  function drawGround(R, yrs) {
    const c = gcx, W = 1024, H = 512, p = R ? R.p : props(), s = p.s, px = (xm) => xm / GL * W, py = (dm) => dm / GM * H;
    c.fillStyle = s.col; c.fillRect(0, 0, W, H); soilPat(c, s.pat, 0, 0, W, H, 11, 1.1);
    const perm = p.Tg < 0;
    if (perm) { const th = thawAt(p, yrs || 0); const al = th.Xal; c.fillStyle = "rgba(147,197,253,.35)"; c.fillRect(0, py(al), W, H); soilPat(c, "ice", 0, py(al), W, H, 5, 1.2);
      txt(c, `Цэвдэг (мөс ${X.p.ice} %)`, W - 12, H - 22, { f: F(26, 800), a: "right", c: "#1e3a8a", halo: "#fff", hw: 5 });
      if (yrs > 0 && th.Xt > al) { c.fillStyle = s.col; c.beginPath(); c.ellipse(px(6), py(al), px(3.2 + th.Xt * 0.25), py(th.Xt - al), 0, 0, Math.PI); c.fill(); c.strokeStyle = "#b91c1c"; c.lineWidth = 4; c.setLineDash([12, 8]); c.stroke(); c.setLineDash([]);
        txt(c, `гэсэлтийн тогоо ${th.Xt.toFixed(1)} м`, px(6), Math.min(H - 30, py(th.Xt) - 16), { f: F(26, 800), a: "center", c: "#b91c1c", halo: "#fff", hw: 5 }); } }
    const gw = +X.p.gw; if (gw < GM) { c.strokeStyle = "#1d4ed8"; c.lineWidth = 3; c.setLineDash([16, 10]); c.beginPath(); c.moveTo(0, py(gw)); c.lineTo(W, py(gw)); c.stroke(); c.setLineDash([]); txt(c, "▽ УГТ", 12, py(gw) - 14, { f: F(24, 800), c: "#1d4ed8", halo: "#fff" }); }
    if (R && R.X > 0) { const iT = R.X; c.fillStyle = "rgba(59,130,246,.42)"; c.fillRect(0, 0, W, py(iT)); c.strokeStyle = "#1d4ed8"; c.lineWidth = 5; c.beginPath(); c.moveTo(0, py(iT)); c.lineTo(W, py(iT)); c.stroke();
      txt(c, `хөлдөлтийн фронт ${iT.toFixed(2)} м`, W - 12, py(iT) + 22, { f: F(26, 800), a: "right", c: "#1e3a8a", halo: "#fff", hw: 5 });
      for (let i = 0; i <= NZ && i * DZ < GM; i++) { const L = R.ice[i]; if (L > 0.5) { c.fillStyle = "rgba(255,255,255,.9)"; c.fillRect(0, py(i * DZ) - Math.min(8, L / 4) / 2, W, Math.max(1.5, Math.min(8, L / 4))); } } }
    if (R && R.Xmax > 0) { c.strokeStyle = "#7c3aed"; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(0, py(R.Xmax)); c.lineTo(W, py(R.Xmax)); c.stroke(); c.setLineDash([]); }
    // суурь, дулаалга
    const df = +X.p.fdep, b = X.p.bld; c.fillStyle = "#9ca3af";
    if (perm && b !== "slab") { [3.6, 6, 8.4].forEach((x) => c.fillRect(px(x) - 7, 0, 14, py(Math.min(GM - 0.3, 6.5)))); }
    else [3.4, 8.6].forEach((x) => { c.fillRect(px(x) - 10, 0, 20, py(df)); c.fillRect(px(x) - 34, py(df) - 16, 68, 16); });
    if (+X.p.xps > 0) { c.fillStyle = "#f472b6"; c.fillRect(px(1.2), py(0.45), px(10.8) - px(1.2), Math.max(4, +X.p.xps * 1.2)); }
    gtex.needsUpdate = true;
  }
  /* ---- төлөв ---- */
  let run = null, running = false, accD = 0, C = null, testing = false, yrs = 0, thawing = false, chk = null;
  const gR = gate(8), gC = gate(8), gT = gate(8);
  function place() {
    const p = props(), snow = +X.p.snow / 100 * (GH / GM) * 2; // цасыг ×2 томруулна
    const sh = Math.max(0.001, snow); snowL.scale.set((gxm(3) - GX0) / GW, sh, 1); snowL.position.x = (GX0 + gxm(3)) / 2; snowR.scale.set((GX0 + GW - gxm(9)) / GW, sh, 1); snowR.position.x = (gxm(9) + GX0 + GW) / 2; snowL.visible = snowR.visible = +X.p.snow > 0;
    skirt.visible = +X.p.xps > 0; skirt.scale.x = GW * 0.82; skirt.position.x = GX0 + GW / 2; skirt.position.y = TOP + 0.01;
    const perm = p.Tg < 0, b = X.p.bld; posts.forEach((q) => (q.visible = perm && b !== "slab")); house.position.y = TOP + (perm && b !== "slab" ? 0.6 : 0); tsy.forEach((g) => (g.visible = perm && b === "tsyph"));
    soilM.color.copy(X.col(p.s.col));
  }
  function tilt() { const p = run?.p || props(); if (p.Tg >= 0) { house.rotation.z = 0; return; } const th = thawAt(p, yrs); house.rotation.z = -clamp(Math.atan(0.35 * th.s / 12) * 3, 0, 0.12); house.position.y = TOP + (X.p.bld !== "slab" ? 0.6 : 0) - Math.min(0.4, th.s * 0.4); }
  const CH = {
    X: { x: "Хугацаа (10-р сарын 1-ээс), хоног", y: "Хөлдөлтийн гүн −X, м", series: [{ n: "FD загвар", c: "#2563eb" }, { n: "Стефан √FI", c: "#dc2626" }, { n: "Берггрен (λ·Стефан)", c: "#16a34a" }] },
    H: { x: "Хугацаа t, ц", y: "Овойлт, мм · ус шингээлт, мл/10", series: [{ n: "Овойлт, мм", c: "#7c3aed" }, { n: "Ус шингээлт, мл/10", c: "#0ea5e9" }, { n: "Фронт X, мм/10", c: "#64748b" }] },
    P: { x: "Температур T, °C", y: "Гүн −z, м", series: [{ n: "1-р сарын 1", c: "#0ea5e9" }, { n: "2-р сарын 1", c: "#2563eb" }, { n: "3-р сарын 1", c: "#7c3aed" }, { n: "Одоо", c: "#dc2626" }] },
    S: { x: "Ашиглалтын хугацаа, жил", y: "Гэсэлтийн гүн, м · суулт, м", series: [{ n: "Гэсэлтийн тогооны гүн", c: "#dc2626" }, { n: "Гэсэлтийн суулт s", c: "#7c3aed" }] },
  };
  function setChart() { const v = X.p.view, c = CH[v] || CH.X; X.chartCfg({ x: c.x, y: c.y, type: "line", series: c.series, lines: v === "P" ? [{ x: 0, n: "0 °C", c: "#0f172a" }] : v === "X" ? [{ y: -(+X.p.fdep), n: "суурийн ул", c: "#78716c" }] : [], xr: v === "X" ? [0, 240] : v === "H" ? [0, 72] : v === "S" ? [0, 30] : undefined }); plotChart(); }
  function plotChart() {
    const v = X.p.view;
    if (v === "X") { const R = run || null; if (!R) { X.plotSet(0, []); X.plotSet(1, []); X.plotSet(2, []); return; } const p = R.p;
      X.plotSet(0, R.xs.map(([d, x]) => [d, r3(-x)])); X.plotSet(1, R.xs.map(([d, , fi]) => [d, r3(-p.stef(p.nf * fi))])); X.plotSet(2, R.xs.map(([d, , fi]) => [d, r3(-p.lc * p.stef(p.nf * fi))])); return; }
    if (v === "H") { const P = C ? C.pts : []; X.plotSet(0, P.map((q) => [q[0], q[1]])); X.plotSet(1, P.map((q) => [q[0], q[2]])); X.plotSet(2, P.map((q) => [q[0], q[3]])); return; }
    if (v === "P") { const R = run || full(); [0, 1, 2].forEach((i) => X.plotSet(i, R.prof[i]?.pts || [])); X.plotSet(3, Array.from({ length: 61 }, (_, i) => [r2(R.Tn[i]), r2(-i * DZ)])); return; }
    const p = props(), a = [], b = []; for (let y = 0; y <= Math.max(1, Math.round(yrs)); y++) { const th = thawAt(p, y); a.push([y, r2(th.Xt)]); b.push([y, r3(th.s)]); } X.plotSet(0, a); X.plotSet(1, b);
  }
  function conclude() {
    const R = full(), p = R.p, f = fnd(R), Cc = C?.done ? C : cellFull(), ep = eps(Cc), th = thawAt(p, 30);
    X.result(`${loc().n}: FI = ${p.FI} °C·хон, гадаргын n = ${p.nf.toFixed(2)} → FI<sub>s</sub> = ${p.FIs.toFixed(0)}; L = ρ<sub>d</sub>·w·L<sub>w</sub> = ${(p.Lv / 1e6).toFixed(1)} МДж/м³ → X<sub>Стефан</sub> = <b>${p.XS.toFixed(2)} м</b>, Берггрен (λ = ${p.lc.toFixed(2)}) <b>${p.XB.toFixed(2)} м</b>, FD загвар <b>${R.Xmax.toFixed(2)} м</b>` + (p.R > 0 ? ` (XPS R = ${p.R.toFixed(2)} м²·К/Вт)` : "") +
      `. Талбайн овойлт ≈ <b>${R.heave.toFixed(0)} мм</b> (${+X.p.gw <= R.Xmax + 1 ? "задгай систем — УГТ ойр" : "битүү систем"}); лабораторийн ε<sub>fh</sub> = <b>${ep.toFixed(1)} %</b> → <b>${CLS(ep)}</b> (ГОСТ 28622). ` +
      `Шүргэх овойлт τ<sub>fh</sub>·A<sub>f</sub> = ${p.s.tau}·${f.Af.toFixed(2)} = <b>${f.Fh.toFixed(0)} кН</b> vs F + анкер = ${f.Fr.toFixed(0)} кН → ${f.ok ? "<b>хангана ✓</b>" : "<b>хангахгүй ✗</b>"}${f.shallow ? " (ул хөлдөлтийн бүсэд!)" : ""}. ` +
      (th.perm ? `Цэвдэг: ${BLD[X.p.bld]} — 30 жилд гэсэлт ${th.Xt.toFixed(1)} м, суулт <b>${(th.s * 100).toFixed(0)} см</b>. ` : "") + `Зөвлөмж: <b>${principle(p)}</b>. Овойлтод хүйтэн, нарийн ширхэгт хөрс, ус гурвуулаа зэрэг хэрэгтэй — аль нэгийг нь (ус зайлуулах, солих, дулаалах) арилгавал зогсоно.`);
  }
  function resetRun() { run = null; running = false; accD = 0; }
  const I = {
    title: "Геотехникийн тооцоолол: улирлын хөлдөлтийн гүн (Стефан), хүйтний овойлт, цэвдэг хөрсний гэсэлтийн суулт",
    goal: "Хөлдөлтийн индекс, хөрсний чийг, нягтаар <b>улирлын хөлдөлтийн гүн</b>-ийг Стефаны томьёо ба 1D дулаан дамжуулалтын загвараар тооцоолж цас, дулаалгын нөлөөг үнэлэх; хүйтний овойлтын үүрэнд дээжийг дээрээс нь хөлдөөж <b>овойлтын хурд, мөсөн линз</b>, ус шингээлтийг хэмжин овойх чадварыг ангилах; сууринд үйлчлэх <b>шүргэх овойлтын хүч</b>-ийг ачаалалтай харьцуулж, цэвдэг хөрсний <b>гэсэлтийн суулт</b>, суурийн I/II зарчмыг сонгох.",
    kit: ["Хүйтний овойлтын үүр (дээд/доод хөргөх хавтан ±0.1 °C, хажуугийн дулаалга, ус нөхөх Мариоттын сав)", "Шилжилт хэмжигч, термопарын цуваа", "Хөлдөөх камер", "Хөрсний дулаан дамжуулалт хэмжигч (зүүн датчик)", "Цаг уурын олон жилийн агаарын температурын мэдээ", "XPS дулаалга"],
    theory: "<p><b>Хөлдөлтийн индекс</b> FI = Σ(−T<sub>агаар,өдөр</sub>) (°C·хоног; Улаанбаатар ≈ 2500–3000, говь 1500–2000, хойд бүс &gt; 3500); гадаргын n-хүчин зүйл 0.5–0.9 (цас бууруулна), FI<sub>s</sub> = n·FI. Байршлын FI ба жилийн дундаж температур нь <i>жишээ утга</i>.</p>" +
      "<p><b>Стефан:</b> X = √(2·λ<sub>f</sub>·FI<sub>s</sub>·86400/L), L = ρ<sub>d</sub>·w·L<sub>w</sub> (L<sub>w</sub> = 334 кЖ/кг). <b>Өөрчилсөн Берггрен:</b> X = λ·(Стефан), λ = 0.6–0.95 (мэдрэгдэх дулааныг тооцно; энд λ ≈ 1/√(1 + μ/2), μ = C<sub>f</sub>·v<sub>s</sub>/L). Давхарга: ΣR ба хэсэгчилсэн FI. Дулаалга: R = d/λ (XPS λ 0.03–0.035 Вт/м·К) — FI<sub>s</sub>·86400 = L·(R·X + X²/(2λ<sub>f</sub>)). Ердийн λ<sub>f</sub> 1.5–2.5 Вт/м·К (элс, хайрга өндөр).</p>" +
      "<p><b>Монгол:</b> улирлын хөлдөлтийн гүн 2.5–3.8 м; нутгийн ~60 % орчимд цэвдэг (тасалданги, алаг цоог) тархсан. <b>FD загвар:</b> ∂H/∂t = ∂/∂z(λ·∂T/∂z), энтальпи H(T) — далд дулааныг −0.5…0 °C-т ялгаруулна; гадаргад синус агаарын температур, доод хил T<sub>g</sub>.</p>" +
      "<p><b>Хүйтний овойлт:</b> сегрегацийн потенциал v<sub>w</sub> = SP·grad T (SP ≈ 0.5–8 мм²/(ц·°C) ≈ 14–220 ×10⁻⁵ мм²/(с·°C)); овойлтын хурд dh/dt = 1.09·v<sub>w</sub> + 0.09·n·dX/dt. Овойх чанар: &lt; 0.02 мм ширхэг &gt; 3 % (сайн ангилалтай) / 10 % (жигд) (Касагранде). ГОСТ 28622 ε<sub>fh</sub>: &lt; 1 % овойдоггүй, 1–3.5 сул, 3.5–7 дунд, 7–10 хүчтэй, &gt; 10 % хэт.</p>" +
      "<p><b>Шүргэх овойлтын хүч:</b> τ<sub>fh</sub> ≈ 60–130 кПа суурийн хажуугийн хөлдөх гадаргуу A<sub>f</sub>-д: F<sub>ачаалал</sub> + анкер ≥ γ<sub>c</sub>·τ<sub>fh</sub>·A<sub>f</sub>. <b>Гэсэлтийн суулт:</b> s = Σ(A<sub>0</sub> + a<sub>0</sub>·σ)·h<sub>i</sub> (A<sub>0</sub> — гэсэлтийн харьцангуй суулт ≈ илүүдэл мөс, a<sub>0</sub> — шахагдах чанар); гэсэлтийн гүнийг гэсэлтийн индексээр Стефанаар. <b>Зарчим:</b> I — цэвдгийг хадгалах (агааржуулалттай доод зай, термосифон, гадас); II — гэсэлтийг зөвшөөрөх/урьдчилан гэсгээх.</p>" +
      "<p><b>Ойлголт:</b> хөлдөлтийн гүн FI-ийн квадрат язгууртай пропорциональ — Монголын 3 м хөлдөлт бол аномали биш, тооцооны ачаалал; овойлтод хүйтэн, нарийн ширхэгт хөрс, ус гурвуулаа зэрэг хэрэгтэй.</p>",
    safety: "Хөлдөөх камер −20…−30 °C — хүйтний бээлий, удаан байхгүй; хөргөх шингэн (гликоль); хээрийн шурфын хана гэсэлтээр нурах аюултай.",
    steps: ["Хөрсний төрөл, чийг, нягт, орон нутгийн хөлдөлтийн индексийг оруулж хөлдөлтийн гүнийг тооцоолно", "Цас, дулаалгын хувилбарыг харьцуулна", "Овойлтын үүрэнд дээжийг шатлан хөлдөөж овойлт, усны шингээлт, температурын профайлыг бичнэ", "Овойлтын хэв гажилтаар хөрсийг ангилна", "Суурийн шүргэх овойлтын хүчийг шалгана", "Цэвдэг дээрх барилгын гэсэлтийн суултыг тооцож суурийн зарчмыг сонгоно"],
    params: [
      { k: "loc", n: "Байршил", opts: Object.entries(LOC).map(([k, v]) => [k, v.n]), v: "ub" },
      { k: "fi", n: "Хөлдөлтийн индекс FI", u: "°C·хон", min: 1000, max: 4500, step: 50, v: 2800 },
      { k: "soil", n: "Хөрс", opts: Object.entries(SOIL).map(([k, v]) => [k, v.n]), v: "loam" },
      { k: "w", n: "Чийг w", u: "%", min: 5, max: 40, step: 1, v: 20 },
      { k: "rd", n: "Хуурай нягт ρ_d", u: "т/м³", min: 1.2, max: 2, step: 0.02, v: 1.6 },
      { k: "snow", n: "Цасны зузаан", u: "см", min: 0, max: 50, step: 1, v: 5 },
      { k: "xps", n: "XPS дулаалга", u: "см", min: 0, max: 15, step: 1, v: 0 },
      { k: "gw", n: "Гүний усны түвшин", u: "м", min: 0.5, max: 10, step: 0.1, v: 2 },
      { k: "fdep", n: "Суурийн гүн d_f", u: "м", min: 0.5, max: 4, step: 0.1, v: 2.2 },
      { k: "per", n: "Суурийн периметр (хажуугийн гадаргуу)", u: "м", min: 1, max: 8, step: 0.1, v: 2 },
      { k: "load", n: "Суурийн ачаалал F", u: "кН", min: 50, max: 1500, step: 10, v: 300 },
      { k: "ice", n: "Цэвдгийн мөсний агууламж", u: "%", min: 10, max: 60, step: 1, v: 30 },
      { k: "bld", n: "Барилга (цэвдэг дээр)", opts: Object.entries(BLD), v: "slab" },
      { k: "spd", n: "Хурд (хоног/с)", u: "", min: 5, max: 60, step: 1, v: 24 },
      { k: "view", n: "График", opts: [["X", "Хөлдөлтийн гүн – хугацаа"], ["H", "Овойлтын туршилт"], ["P", "Температурын профайл"], ["S", "Гэсэлт – жил"]], v: "X" },
    ],
    actions: [{ k: "run", n: "Өвөл гүйлгэх", icon: "play", pri: true }, { k: "heave", n: "Овойлтын туршилт эхлүүлэх", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "plus" }, { k: "ins", n: "Дулаалга нэмэх/авах" }, { k: "check", n: "Суурь шалгах", icon: "zap" }, { k: "thaw", n: "Гэсэлт (зун × 30 жил)", icon: "play" }],
    chart: { x: CH.X.x, y: CH.X.y, type: "line", series: CH.X.series },
    cols: ["Хувилбар", "FI, °C·хон", "X Стефан, м", "X загвар, м", "Овойлт, мм", "ε_fh, %", "Ангилал", "τ_fh·A, кН", "Шалгалт"],
    view: { pos: [0.6, 9.0, 20.5], target: [0.6, 3.9, 0] },
    reset() {
      resetRun(); C = null; testing = false; yrs = 0; thawing = false; chk = null; upA.forEach((a) => (a.visible = false)); house.rotation.z = 0;
      X.plotClear(); X.result(null); place(); drawCell(null); drawGround(null, 0); setChart(); dg.set(0); topG.position.y = CB + SH; sampTop.position.y = CB + SH + 0.002; samp.scale.y = SH; mar.setLevel(0.85); I.tick(0);
    },
    onParam(k, v) {
      if (k === "view") { setChart(); return; }
      if (k === "spd") return;
      if (k === "loc") { const L = LOC[v]; if (L && v !== "cust") X.setParam("fi", L.fi); }
      if (k === "fi" && X.p.loc !== "cust" && +v !== LOC[X.p.loc].fi) X.setParam("loc", "cust");
      if (["loc", "fi", "soil", "w", "rd", "snow", "xps", "gw"].includes(k)) { resetRun(); if (!testing) C = null; }
      if (k === "snow" || k === "xps") X.step(1);
      place(); yrs = thawing ? yrs : 0; tilt(); drawGround(run, yrs); if (!testing) drawCell(C); setChart();
    },
    onAction(k) {
      if (k === "run") { run = mkRun(); running = true; accD = 0; X.setParam("view", "X"); setChart(); X.note(`Өвөл: 10-р сарын 1 → 5-р сарын 28, агаарын T = ${run.p.M.toFixed(1)} − ${run.p.A.toFixed(1)}·cos(2π(t − 107)/365) °C, n = ${run.p.nf.toFixed(2)}`); return; }
      if (k === "heave") { C = mkCell(); testing = true; X.setParam("view", "H"); setChart(); X.note("Овойлтын туршилт: дээд хавтан −1 → −2 → −3 °C (24 ц тутам), доод +1 °C, задгай систем"); return; }
      if (k === "ins") { X.setParam("xps", +X.p.xps > 0 ? 0 : 10); I.onParam("xps", X.p.xps); X.note(+X.p.xps > 0 ? "XPS 10 см: R = 2.9 м²·К/Вт — хөрсөнд хүрэх FI огцом буурна" : "Дулаалга авав"); return; }
      if (k === "check") { const R = run?.done ? run : full(); chk = fnd(R); const zf = Math.min(+X.p.fdep, R.Xmax); upA.forEach((a, i) => { a.visible = zf > 0.1; arrowLen(a, Math.max(0.05, (gyd(0.15) - gyd(zf)) - 0.4)); a.position.set(gxm(i ? 8.6 : 3.4) + (i ? 0.32 : -0.32), gyd(0.15), GZ + GD / 2 + 0.2); });
        X.step(4); X.note(`τ_fh·A_f = ${chk.Fh.toFixed(0)} кН · γ_c = 1.1 → ${(1.1 * chk.Fh).toFixed(0)} кН vs F + анкер = ${chk.Fr.toFixed(0)} кН ${chk.ok ? "✓" : "✗ — суурийг гүнзгийрүүлэх, хажууг тосолж/дулаалах"}`, !chk.ok); conclude(); return; }
      if (k === "thaw") { const p = props(); if (p.Tg >= 0) { X.note(`${loc().n}: хөрсний дундаж температур T_g = ${p.Tg.toFixed(1)} °C > 0 — цэвдэггүй. «Мөрөн (цэвдэгтэй)» эсвэл их FI сонго`, true); return; } yrs = 0; thawing = true; X.setParam("view", "S"); setChart(); return; }
      if (k === "rec") { const R = run?.done ? run : full(), p = R.p, f = fnd(R), Cc = C?.done ? C : cellFull(), ep = eps(Cc);
        X.row([`${loc().n.split(" ")[0]} · ${p.s.n.split(" ")[0]} · цас ${X.p.snow} · XPS ${X.p.xps}`, p.FI, r2(p.XS), r2(R.Xmax), Math.round(R.heave), r1(ep) + (C?.done ? "" : " (тооц.)"), CLS(ep), Math.round(f.Fh), f.ok ? "✓" : "✗"]);
        X.step(0); if (C?.done) X.step(3); conclude(); X.sync(); }
    },
    tick(dt) {
      if (running && run) { accD += dt * (+X.p.spd); let n = 0; while (accD >= 1 && !run.done && n < 30) { stepDay(run); accD -= 1; n++; } if (gR(dt)) { drawGround(run, yrs); plotChart(); }
        if (run.done) { running = false; drawGround(run, yrs); plotChart(); X.step(0); conclude(); X.note(`Өвөл дуусав: X_max = ${run.Xmax.toFixed(2)} м (Стефан ${run.p.XS.toFixed(2)}, Берггрен ${run.p.XB.toFixed(2)}), талбайн овойлт ${run.heave.toFixed(0)} мм`); } }
      if (testing && C) { const steps = Math.round(dt * 6 / 0.05); for (let i = 0; i < steps && !C.done; i++) { stepCell(C, 0.05); if (Math.round(C.t * 20) % 20 === 0) C.pts.push([r2(C.t), r2(C.heave), r2(C.intake / 10), r2(C.X * 100)]); }
        if (gC(dt)) { drawCell(C); if (X.p.view === "H") plotChart(); } if (C.done) { testing = false; drawCell(C); plotChart(); X.step(2); X.step(3); const ep = eps(C); X.note(`Туршилт дуусав: овойлт ${C.heave.toFixed(1)} мм, хөлдсөн ${(C.X * 1000).toFixed(0)} мм → ε_fh = ${ep.toFixed(1)} % (${CLS(ep)}), ус ${C.intake.toFixed(1)} мл`); } }
      if (thawing) { yrs = Math.min(30, yrs + dt * 5); tilt(); if (gT(dt)) { drawGround(run, yrs); if (X.p.view === "S") plotChart(); } if (yrs >= 30) { thawing = false; X.step(5); conclude(); } }
      // үүрийн 3D
      const hv = C ? C.heave : 0, sh = SH * (1 + hv / 100); samp.scale.y = sh; sampTop.position.y = CB + sh + 0.002; topG.position.y = CB + sh; dg.set(hv); mar.setLevel(0.85 - clamp((C ? C.intake : 0) / 400, 0, 0.7));
      if (C) tcs.forEach((b, i) => b.material = X.mat(tcT(C, [10, 25, 40, 55, 70, 90][i]) < 0 ? "#2563eb" : "#dc2626"));
      setS(chil.scr, C ? `${C.Tc.toFixed(1)} °C` : "+1.0 °C"); setS(logr.scr, C ? [`t ${C.t.toFixed(1)} ц`, `h ${hv.toFixed(2)} мм`] : ["t 0.0 ц", "h 0.00 мм"]);
      setL(lblC, C ? `Овойлтын үүр: t = ${C.t.toFixed(0)} ц · X = ${(C.X * 1000).toFixed(0)} мм · h = ${hv.toFixed(1)} мм · ε = ${eps(C).toFixed(1)} %` : "Овойлтын үүр (ГОСТ 28622)");
      const R = run; setL(lblG, R ? `Хоног ${R.d} · хөлдөлт ${R.X.toFixed(2)} м (max ${R.Xmax.toFixed(2)}) · овойлт ${R.heave.toFixed(0)} мм` + (yrs > 0 ? ` · ${yrs.toFixed(0)} жил` : "") : yrs > 0 ? `Гэсэлт: ${yrs.toFixed(0)} жил` : `${loc().n}: FI = ${X.p.fi} °C·хон`);
      setL(lblF, chk ? `τ_fh·A = ${chk.Fh.toFixed(0)} кН ${chk.ok ? "≤" : ">"} (F + анкер)/1.1 = ${(chk.Fr / 1.1).toFixed(0)} кН` : "");
    },
    read() {
      const R = run || full(), p = R.p, f = fnd(R.done ? R : full()), Cc = C, th = thawAt(p, yrs);
      return [["Хөлдөлтийн гүн одоо / max", `${R.X.toFixed(2)} / ${R.Xmax.toFixed(2)}`, "м"], ["Фронтын хурд", (R.rate * 100).toFixed(1), "см/хон"], ["Стефан / Берггрен", `${p.XS.toFixed(2)} / ${p.XB.toFixed(2)}`, "м"], ["Талбайн овойлт", R.heave.toFixed(0), "мм"],
        ["Үүр: овойлт, ε_fh", Cc ? `${Cc.heave.toFixed(1)} мм, ${eps(Cc).toFixed(1)} %` : "—"], ["SP (ханалтаар засварласан)", p.SP.toFixed(2), "мм²/(ц·°C)"], ["Ангилал", Cc ? CLS(eps(Cc)) : `${p.s.n}: < 0.02 мм ${p.s.fines} %`],
        ["τ_fh·A_f vs F + анкер", `${f.Fh.toFixed(0)} / ${f.Fr.toFixed(0)}`, "кН"], ["Гэсэлтийн тогоо (n жил)", th.perm ? `${th.Xt.toFixed(1)} м (${yrs.toFixed(0)} ж)` : "цэвдэггүй"], ["Гэсэлтийн суулт", th.perm ? (th.s * 1000).toFixed(0) : "—", "мм"], ["Зарчим", principle(p)]];
    },
    busy: () => running || testing || thawing,
    snap: () => ({ yrs, cell: C?.done ? { h: C.heave, x: C.X, i: C.intake, pts: C.pts } : null, ran: !!run?.done }),
    load(s) { if (!s) return; yrs = +s.yrs || 0; if (s.ran) { run = mkRun(); while (!run.done) stepDay(run); } if (s.cell) { C = cellFull(); C.pts = s.cell.pts || C.pts; } place(); tilt(); drawGround(run, yrs); drawCell(C); setChart(); },
  };
  shadow(cell);
  return I;
};

/* ======================= section — инженер геологийн судалгаа: цооног, зүсэлт, ИГЭ ======================= */
GE.section = (X) => {
  const SL = 120, SWd = 80, ZD = 40, S = 0.09; // талбай 120 × 80 м, гүн 40 м; масштаб 1 м = 0.09 дм
  const sn = (x, y, s) => Math.sin(x / 17 + s) * 0.55 + Math.sin(y / 11 + 2 * s) * 0.3 + Math.sin((x + y) / 29 + 3 * s) * 0.4;
  // хөрсний нэгжүүд: [дундаж, V] — w %, ρ т/м³, e, I_L, c кПа, φ °, E МПа; N — SPT
  const U = {
    loam: { n: "Шавранцар, хатуувтар", col: "#a4845e", pat: "silt", N: [10, 0.25], w: [21, 0.09], rho: [1.93, 0.025], e: [0.66, 0.08], IL: [0.3, 0.3], c: [24, 0.22], phi: [21, 0.09], E: [12, 0.2] },
    org: { n: "Органик тоосорхог шавар, урсамтгай", col: "#4b4237", pat: "peat", N: [3, 0.35], w: [48, 0.12], rho: [1.62, 0.035], e: [1.32, 0.1], IL: [1.05, 0.18], c: [9, 0.3], phi: [9, 0.2], E: [2.5, 0.28] },
    grav: { n: "Хайрга, элсэн дүүргэгчтэй", col: "#a8a090", pat: "grav", N: [38, 0.2], w: [7, 0.14], rho: [2.12, 0.02], e: [0.42, 0.09], IL: null, c: [2, 0.5], phi: [38, 0.06], E: [40, 0.18] },
    sst: { n: "Элсэн чулуу, өгөршсөн", col: "#b08d6a", pat: "rock", N: [50, 0], rock: true },
    fill: { n: "Дүүргэмэл хөрс (хог ба хаягдал)", col: "#6b5e55", pat: "fill", N: [6, 0.5], w: [19, 0.32], rho: [1.72, 0.07], e: [0.92, 0.25], IL: [0.5, 0.5], c: [8, 0.5], phi: [18, 0.3], E: [4, 0.45] },
    loess: { n: "Лёсс төст шавранцар, суултай", col: "#c9a974", pat: "silt", N: [8, 0.25], w: [12, 0.12], rho: [1.56, 0.035], e: [0.9, 0.08], IL: [0.1, 0.8], c: [16, 0.25], phi: [22, 0.1], E: [7, 0.25] },
    peat: { n: "Хүлэржсэн органик хөрс", col: "#3f3326", pat: "peat", N: [2, 0.4], w: [180, 0.2], rho: [1.1, 0.05], e: [3.8, 0.15], IL: [1.2, 0.2], c: [6, 0.4], phi: [12, 0.25], E: [0.8, 0.35] },
    loamF: { n: "Шавранцар, овойх", col: "#9a7b58", pat: "silt", N: [8, 0.25], w: [24, 0.1], rho: [1.88, 0.03], e: [0.74, 0.08], IL: [0.45, 0.25], c: [20, 0.25], phi: [19, 0.1], E: [9, 0.22] },
    icy: { n: "Мөсөрхөг цэвдэг шавранцар", col: "#93b4cf", pat: "ice", N: [50, 0], w: [55, 0.2], rho: [1.5, 0.05], e: [1.4, 0.15], IL: null, c: null, phi: null, E: null },
    dres: { n: "Дресва-шебень (элювий-делювий)", col: "#b9a58a", pat: "grav", N: [30, 0.25], w: [8, 0.15], rho: [2.05, 0.03], e: [0.5, 0.1], IL: null, c: [6, 0.4], phi: [34, 0.08], E: [28, 0.2] },
    wgr: { n: "Өгөршсөн гранит (бутрал)", col: "#c7a78f", pat: "rock", N: [50, 0], rock: true },
    gr: { n: "Гранит, бат бөх", col: "#d4b8b0", pat: "rock", N: [50, 0], rock: true },
  };
  const SITES = {
    terr: { n: "Голын дэнж (хайрга дээр шавранцар, булсан голдирол)", u: ["loam", "org", "grav", "sst"], gwt: 3.4, bear: "grav", key: "org", el: (x) => 1285 + 0.02 * x },
    fill: { n: "Гэр хорооллын дүүргэмэл хөрстэй талбай", u: ["fill", "loess", "grav", "sst"], gwt: 9.0, bear: "grav", key: "fill", el: (x, y) => 1320 + 0.03 * y },
    perma: { n: "Цэвдгийн линзтэй хөндий", u: ["peat", "loamF", "icy", "grav", "sst"], gwt: 1.6, bear: "grav", key: "icy", el: () => 1452 },
    slope: { n: "Налуу хажуу (үндсэн чулуулаг ойр)", u: ["dres", "wgr", "gr"], gwt: 99, bear: "gr", key: "wgr", el: (x, y) => 1380 - 0.18 * y },
  };
  const BLDS = { b5: { n: "5 давхар 18 × 60 м", w: 60, d: 18, df: 2.5, bf: 2.4 }, tower: { n: "16 давхар цамхаг (30 × 30 м, гадас 22 м)", w: 30, d: 30, df: 2.5, pile: 22, pd: 0.8 }, hall: { n: "Үйлдвэрийн цех 72 × 36 м", w: 72, d: 36, df: 2.0, bf: 3.0 } };
  const CAT = { I: { sp: 50, nmin: 2 }, II: { sp: 35, nmin: 3 }, III: { sp: 20, nmin: 4 } };
  const RATE = 150000, LABP = 250000; // ₮/м өрөмдлөг, ₮/дээж — жишээ үнэ
  const site = () => SITES[X.p.site] || SITES.terr, bld = () => BLDS[X.p.bld] || BLDS.b5;
  const fp = () => { const b = bld(); return { x0: 60 - b.w / 2, x1: 60 + b.w / 2, y0: 40 - b.d / 2, y1: 40 + b.d / 2 }; };
  const zA = () => { const b = bld(); return b.pile ? b.df + b.pile + Math.max(5, 3 * b.pd) : b.df + Math.max(6, 3 * b.bf); };
  /* ---- далд үнэн загвар: (x, y) → үе давхаргууд [нэгж, орой, ул] ---- */
  function layersAt(x, y) {
    const k = X.p.site, f = fp(), L = []; const push = (u, t, b) => { b = Math.min(ZD, b); if (b - t > 0.05 && t < ZD) L.push([u, t, b]); };
    if (k === "fill") { const r = Math.hypot(x - (f.x0 + 5), y - (f.y1 - 4)), pit = r < 10 ? 4.2 * (1 - (r / 10) ** 2) : 0, fb = 0.8 + 0.6 * sn(x, y, 3) + pit, lb = Math.max(fb + 1.5, fb + 4.5 + 1.2 * sn(x, y, 4)), gb = 21 + 2 * sn(x, y, 5);
      push("fill", 0, fb); push("loess", fb, lb); push("grav", lb, gb); push("sst", gb, ZD); return L; }
    if (k === "perma") { const pb = 0.8 + 0.3 * sn(x, y, 6), lb = 4.2 + 0.8 * sn(x, y, 7), rr = Math.hypot((x - (f.x1 - 9)) / 16, (y - (f.y0 + 6)) / 11), t = rr < 1 ? 6.5 * (1 - rr * rr) : 0, gb = 16 + 2 * sn(x, y, 8);
      push("peat", 0, pb); push("loamF", pb, lb); push("icy", lb, lb + t); push("grav", lb + t, gb); push("sst", gb, ZD); return L; }
    if (k === "slope") { const db = 1.8 + 0.8 * sn(x, y, 9), dz = Math.abs(x - (f.x1 - 7) - 0.3 * (y - 40)), tr = dz < 6 ? 9 * (1 - (dz / 6) ** 2) : 0, wb = db + 3.5 + 1.5 * sn(x, y, 10) + tr;
      push("dres", 0, db); push("wgr", db, wb); push("gr", wb, ZD); return L; }
    const d1 = 2.8 + 1.1 * sn(x, y, 1), d2 = 15 + 3 * sn(x, y, 2), c = f.x1 + f.y1 - 9, dist = Math.abs(x + y - c + 3 * Math.sin((x - y) / 15)) / Math.SQRT2, ch = dist < 5.5 ? 7.5 * (1 - (dist / 5.5) ** 2) : 0;
    push("loam", 0, d1); push("org", d1, d1 + ch); push("grav", d1 + ch, d2); push("sst", d2, ZD); return L;
  }
  const gwtAt = (x, y) => { const g = site().gwt; return g > 50 ? NaN : g + 0.3 * sn(x, y, 11) - (X.p.season === "spr" ? 1.0 : 0); };
  const bearTrue = (x, y) => { const l = layersAt(x, y).find((q) => q[0] === site().bear); return l ? l[1] : ZD; };
  /* ---- цооног ---- */
  let holes = [], nid = 1;
  function drillLog(H) {
    const D = H.D, L = layersAt(H.x, H.y).filter((q) => q[1] < D).map((q) => [q[0], q[1], Math.min(D, q[2])]), spt = [], smp = [];
    for (let z = 1.5; z <= D - 0.3; z += 1.5) { const q = L.find((l) => l[1] <= z && l[2] > z); if (!q) continue; const u = U[q[0]]; spt.push([z, u.rock || q[0] === "icy" ? 50 : clamp(Math.round(u.N[0] * (1 + u.N[1] * SN("spt", X.p.site, H.id, z))), 1, 50)]); }
    L.forEach(([k, t, b]) => { const u = U[k]; if (u.rock || !u.w) return; for (let z = t + 0.6; z < b - 0.2; z += 2) smp.push(sample(k, H.id, z)); });
    const g = gwtAt(H.x, H.y); H.log = L; H.spt = spt; H.smp = smp; H.gwt = g < D ? g : NaN; H.drilled = true;
  }
  function sample(k, hid, z) {
    const u = U[k], v = (p, i) => u[p] ? u[p][0] * (1 + u[p][1] * SN(p, X.p.site, k, hid, z.toFixed(1), i || 0)) : NaN, c = v("c"), ph = v("phi");
    const tau = u.c ? [100, 200, 300].map((s) => [s, Math.max(1, c + s * Math.tan(clamp(ph, 1, 50) * D2R) * (1 + 0.03 * SN("tau", k, hid, z.toFixed(1), s)))]) : null;
    return { k, z, w: v("w"), rho: v("rho"), e: v("e"), IL: u.IL ? u.IL[0] + u.IL[0] * u.IL[1] * SN("IL", k, hid, z.toFixed(1)) : NaN, c, phi: ph, E: v("E"), tau };
  }
  function autoPos(n) {
    const f = fp(), W = f.x1 - f.x0, Dd = f.y1 - f.y0, P = (a, b) => [f.x0 + a * W, f.y0 + b * Dd];
    const c = [P(0, 0), P(1, 1), P(1, 0), P(0, 1), P(0.5, 0), P(0.5, 1), P(0.5, 0.5), P(0, 0.5), P(1, 0.5), P(0.25, 0.25), P(0.75, 0.75), P(0.75, 0.25), P(0.25, 0.75), P(0.5, 0.25), P(0.5, 0.75), P(0.17, 0.5)];
    return c.slice(0, n).map(([x, y]) => [clamp(x + (x < 60 ? -1 : x > 60 ? 1 : 0), 1, SL - 1), clamp(y + (y < 40 ? -1 : y > 40 ? 1 : 0), 1, SWd - 1)]);
  }
  const drilled = () => holes.filter((h) => h.drilled);
  const metres = () => holes.reduce((a, h) => a + h.D, 0), mDone = () => drilled().reduce((a, h) => a + h.D, 0);
  /* ---- ИГЭ, статистик ---- */
  let igeOn = false, statOn = false, zoneOn = false, revealed = false, secOn = false;
  function iges() {
    const seen = new Map(); drilled().forEach((h) => h.log.forEach(([k, t]) => { const a = seen.get(k) || [0, 0]; a[0] += t; a[1]++; seen.set(k, a); }));
    const ks = [...seen.keys()].sort((a, b) => seen.get(a)[0] / seen.get(a)[1] - seen.get(b)[0] / seen.get(b)[1]), out = [];
    ks.forEach((k) => { const soilK = !U[k].rock && U[k].w; if (X.p.merge && soilK && out.length && out[out.length - 1].soil && out[out.length - 1].ks.length === 1 && out.length === 1) { out[0].ks.push(k); out[0].n += " + " + U[k].n.split(",")[0]; return; } out.push({ ks: [k], n: U[k].n, soil: !!soilK }); });
    out.forEach((g, i) => (g.i = i + 1)); return out;
  }
  const igeOf = (k, G) => (G.find((g) => g.ks.includes(k)) || {}).i || "—";
  const NU = [0, 0, 0, 0, 0, 0, 2.07, 2.18, 2.27, 2.35, 2.41, 2.47, 2.52];
  function st1(a) { const n = a.length; if (n < 2) return null; const m = a.reduce((s, v) => s + v, 0) / n, S0 = Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (n - 1)), V = S0 / Math.abs(m);
    const t85 = tA(n - 1, false), t95 = tA(n - 1, true), r85 = t85 * V / Math.sqrt(n), r95 = t95 * V / Math.sqrt(n), out = a.filter((v) => Math.abs(v - m) > (NU[Math.min(12, n)] || 2.56) * S0).length;
    return { n, m, S: S0, V, r85, r95, d85: m * (1 - r85), d95: m * (1 - r95), out }; }
  function stCphi(sm) {
    const P = sm.flatMap((s) => s.tau || []); const N = P.length; if (N < 4) return null;
    let sx = 0, sy = 0, sxx = 0, sxy = 0; P.forEach(([x, y]) => { sx += x; sy += y; sxx += x * x; sxy += x * y; }); const Dl = N * sxx - sx * sx, tg = (N * sxy - sx * sy) / Dl, c = (sy - tg * sx) / N;
    const St = Math.sqrt(P.reduce((a, [x, y]) => a + (y - c - x * tg) ** 2, 0) / (N - 2)), Sc = St * Math.sqrt(sxx / Dl), Stg = St * Math.sqrt(N / Dl), Vc = Sc / Math.max(0.5, c), Vt = Stg / tg, t85 = tA(N - 2, false), t95 = tA(N - 2, true);
    return { c: Math.max(0, c), phi: Math.atan(tg) * R2D, Vc, Vt, cI: Math.max(0, c - t95 * Sc), cII: Math.max(0, c - t85 * Sc), phiI: Math.atan(Math.max(0, tg - t95 * Stg)) * R2D, phiII: Math.atan(Math.max(0, tg - t85 * Stg)) * R2D, N };
  }
  function stats() {
    const G = iges(), n = +X.p.nlab;
    return G.filter((g) => g.soil).map((g) => { const all = drilled().flatMap((h) => h.smp.filter((s) => g.ks.includes(s.k))), sm = all.filter((_, i) => i % Math.max(1, Math.floor(all.length / n)) === 0).slice(0, n);
      const S1 = {}; ["w", "rho", "e", "IL", "E"].forEach((p) => { const a = sm.map((s) => s[p]).filter(Number.isFinite); S1[p] = st1(a); S1[p + "v"] = a; }); S1.cp = stCphi(sm); S1.phiv = sm.map((s) => s.phi).filter(Number.isFinite); S1.cv = sm.map((s) => s.c).filter(Number.isFinite);
      return { g, n: sm.length, avail: all.length, S: S1 }; });
  }
  /* ---- хор аюул ---- */
  function hazards() {
    const k = X.p.site, D = drilled(), has = (u, f) => D.some((h) => h.log.some((l) => l[0] === u && (!f || f(l))));
    const L = {
      terr: [["Булсан хуучин голдирол — органик урсамтгай шавар (ялгаатай суулт)", has("org")], ["Хаврын өндөр ус (УГТ < 3 м)", D.some((h) => h.gwt < 3)]],
      fill: [["Зузаан дүүргэмэл хөрс > 2 м (хуучин нүх)", has("fill", (l) => l[2] - l[1] > 2)], ["Суултай лёсс төст хөрс (ε_sl ≥ 0.01)", has("loess")]],
      perma: [["Мөсөрхөг цэвдгийн линз (гэсэлтийн суулт)", has("icy")], ["Хүлэр, органик хөрс", has("peat")], ["Овойх шавранцар, ойр УГТ", has("loamF")]],
      slope: [["Хагарлын бутрал бүс (гүн өгөршил > 8 м)", has("wgr", (l) => l[2] - l[1] > 8)], ["Үндсэн чулуулгийн жигд бус гүн", D.filter((h) => h.log.some((l) => l[0] === "gr")).length >= 2]],
    }[k] || [];
    return { list: L, found: L.filter((q) => q[1]).length, keyHit: L[0]?.[1] };
  }
  /* ---- тайлбарласан зүсэлт (шугаман интерполяц), алдаа ---- */
  function line() { const f = fp(), s = X.p.sline; if (s === "short") return [[60, 2], [60, SWd - 2]]; if (s === "diag") return [[f.x0 - 6, f.y0 - 6], [f.x1 + 6, f.y1 + 6]]; return [[2, 40], [SL - 2, 40]]; }
  function secHoles() { const [[ax, ay], [bx, by]] = line(), L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L;
    return { L, ax, ay, ux, uy, hs: drilled().map((h) => ({ h, s: (h.x - ax) * ux + (h.y - ay) * uy, d: Math.abs(-(h.x - ax) * uy + (h.y - ay) * ux) })).filter((q) => q.d <= 12 && q.s >= -2 && q.s <= L + 2).sort((a, b) => a.s - b.s) }; }
  function topsAt(h) { const us = site().u, out = {}; us.forEach((u, i) => { const l = h.log.find((q) => q[0] === u); if (l) { out[u] = l[1]; return; } for (let j = i + 1; j < us.length; j++) { const q = h.log.find((r) => r[0] === us[j]); if (q) { out[u] = q[1]; return; } } out[u] = NaN; }); return out; }
  const interp = (hs, s, u) => { const v = hs.filter((q) => Number.isFinite(q.t[u])); if (!v.length) return NaN; if (s <= v[0].s) return v[0].t[u]; if (s >= v[v.length - 1].s) return v[v.length - 1].t[u]; for (let i = 1; i < v.length; i++) if (s <= v[i].s) { const a = v[i - 1], b = v[i]; return lerp(a.t[u], b.t[u], (s - a.s) / Math.max(1e-6, b.s - a.s)); } return NaN; };
  function secErr() { const sh = secHoles(), hs = sh.hs.map((q) => ({ s: q.s, t: topsAt(q.h) })), u = site().bear; if (!hs.length) return NaN; let e = 0, n = 0;
    for (let s = 0; s <= sh.L; s += 1) { const st = interp(hs, s, u); if (!Number.isFinite(st)) continue; const tt = bearTrue(sh.ax + sh.ux * s, sh.ay + sh.uy * s); e += (st - tt) ** 2; n++; } return n ? Math.sqrt(e / n) : NaN; }
  function fpRms(pts) { // ИДЖ интерполяцаар барилгын доорх даацын үеийн оройн RMS алдаа
    if (!pts.length) return NaN; const f = fp(); let e = 0, n = 0;
    for (let x = f.x0; x <= f.x1; x += 3) for (let y = f.y0; y <= f.y1; y += 3) { let sw = 0, sv = 0, ex = NaN; for (const p of pts) { const d2 = (x - p[0]) ** 2 + (y - p[1]) ** 2; if (d2 < 0.01) { ex = p[2]; break; } sw += 1 / d2; sv += p[2] / d2; } const est = Number.isFinite(ex) ? ex : sv / sw; e += (est - bearTrue(x, y)) ** 2; n++; }
    return Math.sqrt(e / n); }
  let rmsCurve = null, rmsKey = "";
  function curve() { const k = X.p.site + X.p.bld; if (rmsCurve && rmsKey === k) return rmsCurve; rmsKey = k; rmsCurve = []; for (let n = 2; n <= 16; n++) rmsCurve.push([n, r2(fpRms(autoPos(n).map(([x, y]) => [x, y, bearTrue(x, y)])))]); return rmsCurve; }
  const myRms = () => fpRms(drilled().map((h) => { const l = h.log.find((q) => q[0] === site().bear); return [h.x, h.y, l ? l[1] : h.D]; }));
  const coverMax = () => { const f = fp(), D = drilled(); if (!D.length) return Infinity; let mx = 0; for (let x = f.x0; x <= f.x1; x += 3) for (let y = f.y0; y <= f.y1; y += 3) mx = Math.max(mx, Math.min(...D.map((h) => Math.hypot(h.x - x, h.y - y)))); return mx; };
  const nearFp = (h) => { const f = fp(); return h.x > f.x0 - 10 && h.x < f.x1 + 10 && h.y > f.y0 - 10 && h.y < f.y1 + 10; };
  /* ---- 3D: талбайн загвар (тунгалаг газрын блок), өрмийн машин, зүсэлтийн хөшиг ---- */
  const BX0 = -6.9, TOPY = 4.6, ZF = 3.6, P3 = (x, y) => [BX0 + x * S, ZF - y * S], DY = (d) => TOPY - d * S;
  const ped = new T.Group(); X.add(ped, 0, 0, 0);
  const bw = SL * S, bd = SWd * S, bh = ZD * S;
  const shell = X.box(bw, bh, bd, own(X, "#a8916a", { op: 0.2, r: 0.6 })); shell.position.set(BX0 + bw / 2, TOPY - bh, 0); shell.renderOrder = 1; ped.add(shell);
  const edges = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(bw, bh, bd)), new T.LineBasicMaterial({ color: X.col("#475569") })); edges.position.set(BX0 + bw / 2, TOPY - bh / 2, 0); ped.add(edges);
  [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b]) => { const l = X.box(0.16, TOPY - bh, 0.16, "#475569", { m: 0.5 }); l.position.set(BX0 + 0.1 + a * (bw - 0.2), 0, -bd / 2 + 0.1 + b * (bd - 0.2)); ped.add(l); });
  const [pcv, pcx] = canvas(1024, 683), ptex = ctex(pcv);
  const plan = new T.Mesh(new T.PlaneGeometry(bw, bd), new T.MeshStandardMaterial({ map: ptex, roughness: 0.85, transparent: true, opacity: 0.88, depthWrite: false })); plan.rotation.x = -Math.PI / 2; plan.position.set(BX0 + bw / 2, TOPY + 0.005, 0); plan.renderOrder = 3; ped.add(plan);
  X.tag(plan, "Талбайн байр зүйн зураг 1:500 — барилгын хүрээ, цооног, зүсэлтийн шугам A–B");
  const mkG = new T.CylinderGeometry(0.075, 0.075, 0.03, 12), mkOff = X.mat("#64748b"), mkOn = X.mat("#f97316", { e: "#f97316", ei: 0.4 }), mkDone = X.mat("#111827");
  const markers = [];
  for (let i = 0; i <= 12; i++) for (let j = 0; j <= 8; j++) { const x = 5 + i * 9.17, y = 4 + j * 9; const m = new T.Mesh(mkG, mkOff); const [a, b] = P3(x, y); m.position.set(a, TOPY + 0.02, b); m.userData.xy = [x, y]; X.tag(m, `Цэг (${x.toFixed(0)}; ${y.toFixed(0)}) м — дарж цооног төлөвлөх/хасах`, (o) => toggleHole(o.userData.xy)); ped.add(m); markers.push(m); }
  const uMat = {}; Object.entries(U).forEach(([k, u]) => (uMat[k] = own(X, u.col, { r: 0.9 })));
  const colG = new T.CylinderGeometry(0.11, 0.11, 1, 12); colG.translate(0, -0.5, 0); const wrG = new T.TorusGeometry(0.11, 0.025, 6, 16); wrG.rotateX(Math.PI / 2); const wrM = X.mat("#2563eb", { e: "#1d4ed8", ei: 0.5 });
  const colsG = new T.Group(); ped.add(colsG);
  const hLbl = Array.from({ length: 24 }, () => { const l = X.label("", [0, 0, 0]); l.show(false); return l; });
  // өрмийн машин
  const rig = new T.Group(); X.add(rig, 0, TOPY, 0);
  const chs = X.rbox(0.9, 0.22, 0.45, 0.04, "#f59e0b", { r: 0.5 }); chs.position.y = 0.06; rig.add(chs); const cab = X.rbox(0.28, 0.25, 0.42, 0.04, "#1e40af", { r: 0.4 }); cab.position.set(0.34, 0.28, 0); rig.add(cab);
  [-0.3, 0.05, 0.3].forEach((x) => [-0.2, 0.2].forEach((z) => { const w = X.cyl(0.08, 0.08, 0.06, "#111827"); w.rotation.x = Math.PI / 2; w.position.set(x, 0.08, z); rig.add(w); }));
  const mast = X.box(0.07, 1.6, 0.07, "#dc2626", { m: 0.4 }); mast.position.set(-0.35, 0.28, 0); rig.add(mast);
  const aug = rod(X, 0.035, "#9ca3af", { m: 0.9, r: 0.3 }); aug.position.set(-0.35, 0, 0); rig.add(aug); aug.scale.y = 0.3;
  const flts = X.cyl(0.07, 0.07, 0.25, "#6b7280", { m: 0.8, seg: 8 }); rig.add(flts);
  X.tag(chs, "Өрмийн машин (шнек/колонк) — дээж авагч, SPT");
  // зүсэлтийн хөшиг
  const [ccv, ccx] = canvas(1024, 512), ctx3 = ctex(ccv);
  const curt = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: ctx3, transparent: true, opacity: 0.92, side: T.DoubleSide, depthWrite: false, toneMapped: false })); curt.visible = false; curt.renderOrder = 4; ped.add(curt);
  X.tag(curt, "Инженер геологийн зүсэлт A–B — тайлбарласан хил (тасархай = таамаглал)");
  // нуугдсан биет (voxel InstancedMesh) — «үнэнийг харуулах»
  const vxG = new T.BoxGeometry(1, 1, 1); vxG.translate(0, -0.5, 0); const vxM = own(X, "#e11d48", { op: 0.45 }); const NV = 30 * 20, truthV = new T.InstancedMesh(vxG, vxM, NV); truthV.count = 0; truthV.visible = false; truthV.renderOrder = 2; ped.add(truthV);
  const _m4 = new T.Matrix4();
  // цооногийн баганын хуудас
  const sheets = new T.Group(); X.add(sheets, 6.1, 0, 1.4, -0.15); [0, 1, 2, 3].forEach((i) => { const s = X.box(1.7, 0.02, 2.3, i % 2 ? "#f1f5f9" : "#e2e8f0"); s.position.y = i * 0.025; s.rotation.y = (i - 1.5) * 0.04; sheets.add(s); });
  const [lcv, lcx] = canvas(512, 700), ltex = ctex(lcv); const sheet = new T.Mesh(new T.PlaneGeometry(1.7, 2.3), new T.MeshStandardMaterial({ map: ltex, roughness: 0.9 })); sheet.rotation.x = -Math.PI / 2; sheet.position.y = 0.11; sheets.add(sheet);
  X.tag(sheet, "Цооногийн баганын маягт (сүүлийн өрөмдсөн цооног)");
  const lblT = X.label("", [BX0 + bw / 2, TOPY + 1.9, -bd / 2], { cls: "big" });
  /* ---- зурах ---- */
  const ppx = (x) => x / SL * 1024, ppy = (y) => (SWd - y) / SWd * 683;
  function drawPlan() {
    const c = pcx; c.fillStyle = "#dfe8cf"; c.fillRect(0, 0, 1024, 683);
    if (X.p.site === "slope") { c.strokeStyle = "rgba(120,90,50,.45)"; c.lineWidth = 1.5; for (let y = 0; y <= SWd; y += 5.5) { c.beginPath(); c.moveTo(0, ppy(y)); for (let x = 0; x <= SL; x += 6) c.lineTo(ppx(x), ppy(y + 1.2 * Math.sin(x / 20))); c.stroke(); } }
    else { c.strokeStyle = "rgba(100,116,139,.25)"; c.lineWidth = 1; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(512, 340, 120 + i * 90, 80 + i * 60, 0.1, 0, TAU); c.stroke(); } }
    c.strokeStyle = "rgba(71,85,105,.45)"; c.lineWidth = 2; for (let x = 0; x <= SL; x += 10) { c.beginPath(); c.moveTo(ppx(x), 0); c.lineTo(ppx(x), 683); c.stroke(); } for (let y = 0; y <= SWd; y += 10) { c.beginPath(); c.moveTo(0, ppy(y)); c.lineTo(1024, ppy(y)); c.stroke(); }
    if (zoneOn || revealed) { const st = 4; for (let x = 0; x < SL; x += st) for (let y = 0; y < SWd; y += st) { const L = layersAt(x + st / 2, y + st / 2), hz = L.some((l) => l[0] === site().key && (site().key !== "wgr" || l[2] - l[1] > 8) && (site().key !== "fill" || l[2] - l[1] > 2));
      if (revealed && hz) { c.fillStyle = "rgba(225,29,72,.28)"; c.fillRect(ppx(x), ppy(y + st), ppx(st), ppx(st)); } } }
    if (zoneOn) drilled().forEach((h) => { const bad = h.log.some((l) => U[l[0]] && (l[0] === site().key || l[0] === "fill" || l[0] === "org" || l[0] === "icy" || l[0] === "peat")) || h.gwt < 3; c.fillStyle = bad ? "rgba(239,68,68,.22)" : "rgba(34,197,94,.18)"; c.beginPath(); c.arc(ppx(h.x), ppy(h.y), ppx(12), 0, TAU); c.fill(); });
    const f = fp(); c.fillStyle = "rgba(51,65,85,.32)"; c.fillRect(ppx(f.x0), ppy(f.y1), ppx(f.x1 - f.x0), ppx(f.y1 - f.y0)); c.strokeStyle = "#0f172a"; c.lineWidth = 8; c.strokeRect(ppx(f.x0), ppy(f.y1), ppx(f.x1 - f.x0), ppx(f.y1 - f.y0));
    txt(c, bld().n, ppx(60), ppy(40), { f: F(24, 800), a: "center", c: "#0f172a", halo: "#fff", hw: 5 });
    if (secOn) { const [[ax, ay], [bx, by]] = line(); c.strokeStyle = "#dc2626"; c.lineWidth = 4; c.setLineDash([18, 10]); c.beginPath(); c.moveTo(ppx(ax), ppy(ay)); c.lineTo(ppx(bx), ppy(by)); c.stroke(); c.setLineDash([]);
      txt(c, "A", ppx(ax) + 10, ppy(ay) - 18, { f: F(34, 900), c: "#dc2626", halo: "#fff", hw: 6 }); txt(c, "B", ppx(bx) - 30, ppy(by) - 18, { f: F(34, 900), c: "#dc2626", halo: "#fff", hw: 6 }); }
    holes.forEach((h) => { c.beginPath(); c.arc(ppx(h.x), ppy(h.y), 11, 0, TAU); c.fillStyle = h.drilled ? "#111827" : "#fff7ed"; c.fill(); c.strokeStyle = "#f97316"; c.lineWidth = 4; c.stroke(); txt(c, `${h.id}`, ppx(h.x) + 14, ppy(h.y) - 14, { f: F(22, 800), c: "#7c2d12", halo: "#fff", hw: 5 }); });
    txt(c, `${site().n}  ·  1:500  ·  тор 10 м`, 14, 22, { f: F(22, 800), c: "#334155", halo: "#fff", hw: 5 });
    ptex.needsUpdate = true;
  }
  function drawLog(h) {
    const c = lcx, W = 512, H = 700; c.fillStyle = "#fffdf7"; c.fillRect(0, 0, W, H); c.strokeStyle = "#334155"; c.lineWidth = 2; c.strokeRect(8, 8, W - 16, H - 16);
    if (!h) { txt(c, "ЦООНОГИЙН БАГАНА", W / 2, 40, { f: F(28, 900), a: "center" }); ltex.needsUpdate = true; return; }
    txt(c, `ЦООНОГ № ${h.id}   (${h.x.toFixed(0)}; ${h.y.toFixed(0)}) м`, 20, 34, { f: F(24, 900) }); txt(c, `Гүн ${h.D} м · УГТ ${Number.isFinite(h.gwt) ? h.gwt.toFixed(1) + " м" : "илрээгүй"}`, 20, 64, { f: F(20, 700), c: "#334155" });
    const y0 = 90, y1 = H - 20, sy = (z) => y0 + z / h.D * (y1 - y0);
    h.log.forEach(([k, t, b]) => { const u = U[k]; c.fillStyle = u.col; c.fillRect(30, sy(t), 90, sy(b) - sy(t)); soilPat(c, u.pat, 30, sy(t), 120, sy(b), 5, 0.6); c.strokeStyle = "#111827"; c.lineWidth = 1.5; c.strokeRect(30, sy(t), 90, sy(b) - sy(t));
      txt(c, b.toFixed(1), 126, sy(b) - 8, { f: F(16, 700) }); txt(c, u.n.length > 30 ? u.n.slice(0, 30) + "…" : u.n, 190, (sy(t) + sy(b)) / 2, { f: F(17, 700), c: "#0f172a" }); });
    h.spt.forEach(([z, N]) => txt(c, N >= 50 ? "50+" : String(N), 470, sy(z), { f: F(16, 800), a: "right", c: "#b91c1c" })); txt(c, "N", 470, 80, { f: F(18, 900), a: "right", c: "#b91c1c" });
    if (Number.isFinite(h.gwt)) { c.strokeStyle = "#2563eb"; c.lineWidth = 3; c.beginPath(); c.moveTo(20, sy(h.gwt)); c.lineTo(140, sy(h.gwt)); c.stroke(); txt(c, "▽", 140, sy(h.gwt) - 10, { f: F(20, 900), c: "#2563eb" }); }
    ltex.needsUpdate = true;
  }
  function drawCurtain() {
    const sh = secHoles(), c = ccx, W = 1024, H = 512, sx = (s) => s / sh.L * W, sy = (z) => z / ZD * H, us = site().u;
    c.clearRect(0, 0, W, H); c.fillStyle = "rgba(241,245,249,.9)"; c.fillRect(0, 0, W, H);
    const hs = sh.hs.map((q) => ({ s: q.s, h: q.h, t: topsAt(q.h) }));
    if (hs.length) {
      const maxD = Math.max(...hs.map((q) => q.h.D));
      for (let s = 0; s < sh.L; s += sh.L / 160) { const s2 = s + sh.L / 160; us.forEach((u, i) => { const t1 = interp(hs, s, u), t2 = interp(hs, s2, u); if (!Number.isFinite(t1)) return; const nx = us.slice(i + 1).map((v) => [interp(hs, s, v), interp(hs, s2, v)]).find((p) => Number.isFinite(p[0]));
        const b1 = nx ? nx[0] : maxD, b2 = nx ? nx[1] : maxD; if (b1 - t1 < 0.02 && b2 - t2 < 0.02) return; c.fillStyle = U[u].col; c.beginPath(); c.moveTo(sx(s), sy(t1)); c.lineTo(sx(s2) + 1, sy(t2)); c.lineTo(sx(s2) + 1, sy(Math.min(ZD, b2))); c.lineTo(sx(s), sy(Math.min(ZD, b1))); c.closePath(); c.fill(); }); }
      c.fillStyle = "rgba(148,163,184,.55)"; c.fillRect(0, sy(maxD), W, H); txt(c, "судлагдаагүй", W - 12, Math.min(H - 20, sy(maxD) + 24), { f: F(22, 800), a: "right", c: "#334155" });
      us.forEach((u, i) => { if (!i) return; c.strokeStyle = "#111827"; c.lineWidth = 2.5; c.setLineDash([12, 9]); c.beginPath(); let on = false; for (let s = 0; s <= sh.L; s += sh.L / 120) { const t = interp(hs, s, u); if (!Number.isFinite(t)) { on = false; continue; } on ? c.lineTo(sx(s), sy(t)) : c.moveTo(sx(s), sy(t)); on = true; } c.stroke(); c.setLineDash([]); });
      hs.forEach((q) => { q.h.log.forEach(([k, t, b]) => { c.fillStyle = U[k].col; c.fillRect(sx(q.s) - 9, sy(t), 18, sy(b) - sy(t)); c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.strokeRect(sx(q.s) - 9, sy(t), 18, sy(b) - sy(t)); });
        q.h.spt.forEach(([z, N]) => txt(c, N >= 50 ? "50+" : String(N), sx(q.s) + 13, sy(z), { f: F(14, 800), c: "#b91c1c", halo: "#fff", hw: 3 })); txt(c, `№${q.h.id}`, sx(q.s), 14, { f: F(18, 900), a: "center", halo: "#fff", hw: 4 }); });
      const gw = hs.filter((q) => Number.isFinite(q.h.gwt)); if (gw.length) { c.strokeStyle = "#2563eb"; c.lineWidth = 3; c.setLineDash([6, 6]); c.beginPath(); gw.forEach((q, i) => (i ? c.lineTo(sx(q.s), sy(q.h.gwt)) : c.moveTo(sx(q.s), sy(q.h.gwt)))); c.stroke(); c.setLineDash([]); }
    } else txt(c, "Шугамаас ≤ 12 м зайд өрөмдсөн цооног алга", W / 2, H / 2, { f: F(30, 800), a: "center", c: "#b91c1c" });
    if (revealed) { c.strokeStyle = "#e11d48"; c.lineWidth = 3; us.forEach((u, i) => { if (!i) return; c.beginPath(); let on = false; for (let s = 0; s <= sh.L; s += 1) { const l = layersAt(sh.ax + sh.ux * s, sh.ay + sh.uy * s).find((q) => q[0] === u); if (!l) { on = false; continue; } on ? c.lineTo(sx(s), sy(l[1])) : c.moveTo(sx(s), sy(l[1])); on = true; } c.stroke(); });
      c.fillStyle = "rgba(225,29,72,.35)"; for (let s = 0; s < sh.L; s += 1) { const l = layersAt(sh.ax + sh.ux * s, sh.ay + sh.uy * s).find((q) => q[0] === site().key); if (l && (site().key !== "wgr" || l[2] - l[1] > 8)) c.fillRect(sx(s), sy(l[1]), sx(1) + 1, sy(l[2]) - sy(l[1])); }
      txt(c, "Үнэн хил (улаан)", 12, H - 18, { f: F(22, 800), c: "#e11d48", halo: "#fff", hw: 4 }); }
    ctx3.needsUpdate = true;
    const [[ax, ay], [bx, by]] = line(), [p0x, p0z] = P3(ax, ay), [p1x, p1z] = P3(bx, by), Lw = Math.hypot(p1x - p0x, p1z - p0z);
    curt.scale.set(Lw, bh, 1); curt.position.set((p0x + p1x) / 2, TOPY - bh / 2, (p0z + p1z) / 2); curt.rotation.set(0, -Math.atan2(p1z - p0z, p1x - p0x), 0);
  }
  function buildTruth() {
    let n = 0; const st = 4, k = site().key;
    for (let x = st / 2; x < SL && n < NV; x += st) for (let y = st / 2; y < SWd && n < NV; y += st) { const l = layersAt(x, y).find((q) => q[0] === k); if (!l || (k === "wgr" && l[2] - l[1] < 8) || (k === "fill" && l[2] - l[1] < 2)) continue; const [a, b] = P3(x, y);
      _m4.makeScale(st * S * 0.96, (l[2] - l[1]) * S, st * S * 0.96); _m4.setPosition(a, DY(l[1]), b); truthV.setMatrixAt(n++, _m4); }
    truthV.count = n; truthV.instanceMatrix.needsUpdate = true;
  }
  function buildCols() {
    while (colsG.children.length) colsG.remove(colsG.children[0]); hLbl.forEach((l) => l.show(false));
    holes.forEach((h, i) => { const [a, b] = P3(h.x, h.y); if (hLbl[i]) { hLbl[i].set(`№${h.id}`); hLbl[i].pos = [a, TOPY + 0.35, b]; hLbl[i].show(true); } if (!h.drilled) return;
      h.log.forEach(([k, t, bt]) => { const m = new T.Mesh(colG, uMat[k]); m.scale.y = (bt - t) * S; m.position.set(a, DY(t), b); colsG.add(m); });
      if (Number.isFinite(h.gwt)) { const r = new T.Mesh(wrG, wrM); r.position.set(a, DY(h.gwt), b); colsG.add(r); } });
    markers.forEach((m) => { const [x, y] = m.userData.xy, h = holes.find((q) => Math.hypot(q.x - x, q.y - y) < 3); m.material = h ? (h.drilled ? mkDone : mkOn) : mkOff; });
  }
  function toggleHole([x, y]) {
    const i = holes.findIndex((q) => Math.hypot(q.x - x, q.y - y) < 3);
    if (i >= 0) { if (holes[i].drilled) return X.note(`№${holes[i].id} өрөмдөгдсөн — хасах боломжгүй`); holes.splice(i, 1); }
    else { if (holes.length >= 24) return X.note("Хамгийн ихдээ 24 цооног", true); holes.push({ id: nid++, x, y, D: +X.p.depth, drilled: false }); }
    X.step(1); buildCols(); drawPlan(); X.sync();
  }
  /* ---- график ---- */
  function setChart() {
    const v = X.p.view, us = site().u;
    if (v === "rms") X.chartCfg({ x: "Цооногийн тоо (авто байршил)", y: "Даацын үеийн оройн RMS алдаа, м", type: "both", series: [{ n: "Жигд байршил", c: "#2563eb" }, { n: "Таны төлөвлөгөө", c: "#dc2626" }], lines: [], xr: [2, 16], yr: undefined });
    else if (v === "hist") X.chartCfg({ x: "Утгын завсар", y: "Давтамж", type: "line", series: [], lines: [] });
    else X.chartCfg({ x: "Зай A → B, м", y: "Өндөр, м", type: "line", series: [{ n: "Газрын гадарга", c: "#166534" }].concat(us.slice(1, 4).map((u, i) => ({ n: `Тайлбар: ${U[u].n.split(",")[0]} орой`, c: ["#2563eb", "#7c3aed", "#0f766e"][i] }))).concat(revealed ? us.slice(1, 4).map((u, i) => ({ n: `Үнэн: ${U[u].n.split(",")[0]}`, c: ["#f43f5e", "#fb923c", "#e11d48"][i] })) : []).concat([{ n: "УГТ", c: "#0ea5e9" }]), lines: [], xr: undefined, yr: undefined });
    plotChart();
  }
  function plotChart() {
    const v = X.p.view, us = site().u, el = site().el; if (v !== "hist") X.bars(null);
    if (v === "rms") { X.plotSet(0, curve()); const n = drilled().length, r = myRms(); X.plotSet(1, n >= 1 && Number.isFinite(r) ? [[n, r2(r)]] : []); return; }
    if (v === "hist") { const st = statOn ? stats() : [], g = st[(+X.p.ig) - 1], p = X.p.hp; if (!g) { X.bars([["ИГЭ алга", 0]]); return; }
      const a = p === "c" ? g.S.cv : p === "phi" ? g.S.phiv : g.S[p + "v"] || []; if (a.length < 2) { X.bars([["n < 2", 0]]); return; }
      const lo = Math.min(...a), hi = Math.max(...a), nb = 6, w = (hi - lo) / nb || 1, cnt = Array(nb).fill(0); a.forEach((x) => cnt[Math.min(nb - 1, Math.floor((x - lo) / w))]++);
      const m = a.reduce((s, x) => s + x, 0) / a.length; X.bars(cnt.map((n, i) => [`${(lo + i * w).toPrecision(3)}–${(lo + (i + 1) * w).toPrecision(3)}`, n, m >= lo + i * w && m <= lo + (i + 1) * w ? "#dc2626" : "#2563eb"])); return; }
    const sh = secHoles(), hs = sh.hs.map((q) => ({ s: q.s, h: q.h, t: topsAt(q.h) })), E = (s) => el(sh.ax + sh.ux * s, sh.ay + sh.uy * s), g = []; for (let s = 0; s <= sh.L; s += sh.L / 40) g.push([r1(s), r2(E(s))]); X.plotSet(0, g);
    us.slice(1, 4).forEach((u, i) => X.plotSet(1 + i, hs.filter((q) => Number.isFinite(q.t[u])).map((q) => [r1(q.s), r2(E(q.s) - q.t[u])])));
    let si = 4; if (revealed) { us.slice(1, 4).forEach((u, i) => { const a = []; for (let s = 0; s <= sh.L; s += 2) { const l = layersAt(sh.ax + sh.ux * s, sh.ay + sh.uy * s).find((q) => q[0] === u); if (l) a.push([s, r2(E(s) - l[1])]); } X.plotSet(4 + i, a); }); si = 7; }
    X.plotSet(si, hs.filter((q) => Number.isFinite(q.h.gwt)).map((q) => [r1(q.s), r2(E(q.s) - q.h.gwt)]));
  }
  function rowsAll() {
    X.clearRows(); const G = igeOn ? iges() : null;
    drilled().forEach((h) => h.log.forEach(([k, t, b], j) => { const sp = h.spt.filter((q) => q[0] >= t && q[0] < b), sm = h.smp.filter((s) => s.z >= t && s.z < b), av = (p) => { const a = sm.map((s) => s[p]).filter(Number.isFinite); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN; };
      X.row([`№${h.id}`, r1(t), r1(b), U[k].n.split(",")[0], G ? igeOf(k, G) : "—", sp.length ? Math.round(sp.reduce((a, q) => a + q[1], 0) / sp.length) : "—", Number.isFinite(av("w")) ? r1(av("w")) : "—", Number.isFinite(av("rho")) ? r2(av("rho")) : "—", Number.isFinite(av("e")) ? r2(av("e")) : "—", Number.isFinite(av("IL")) ? r2(av("IL")) : "—", j === 0 ? (Number.isFinite(h.gwt) ? r1(h.gwt) : "илрээгүй") : ""]); }));
  }
  function conclude() {
    const D = drilled(), za = zA(), cat = CAT[X.p.cat], cov = coverMax(), nf = D.filter(nearFp).length, minD = D.filter(nearFp).length ? Math.min(...D.filter(nearFp).map((h) => h.D)) : 0, hz = hazards(), st = statOn ? stats() : [];
    const lines = st.map((s) => { const S1 = s.S, cp = S1.cp, fl = (o, lim) => o && o.V > lim ? ` <b style="color:#b91c1c">V=${o.V.toFixed(2)}&gt;${lim}</b>` : o ? ` V=${o.V.toFixed(2)}` : "";
      return `ИГЭ-${s.g.i} ${s.g.n.split(",")[0]} (n = ${s.n}${s.n < +X.p.nlab ? ` &lt; ${X.p.nlab}` : ""}): ρ<sub>n</sub> = ${S1.rho ? S1.rho.m.toFixed(2) : "—"}${fl(S1.rho, 0.15)}, ρ<sub>I</sub> = ${S1.rho ? S1.rho.d95.toFixed(2) : "—"}; w = ${S1.w ? S1.w.m.toFixed(1) : "—"} %${fl(S1.w, 0.15)}; e = ${S1.e ? S1.e.m.toFixed(2) : "—"}` +
        (cp ? `; c<sub>n</sub> = ${cp.c.toFixed(0)} → c<sub>I</sub> = ${cp.cI.toFixed(0)} кПа, φ<sub>n</sub> = ${cp.phi.toFixed(1)}° → φ<sub>I</sub> = ${cp.phiI.toFixed(1)}°` : "") + (S1.E ? `; E = ${S1.E.m.toFixed(1)} МПа${fl(S1.E, 0.3)}` : "") + (S1.w?.out ? ` (${S1.w.out} гажуу утга)` : ""); });
    X.result(`<b>${bld().n}</b>, ${X.p.cat} ангилал: шаардлага ≥ ${Math.max(cat.nmin, 3)} цооног, зай ≤ ${cat.sp} м, гүн z<sub>a</sub> ≥ ${za.toFixed(1)} м. Өрөмдсөн ${D.length} цооног (барилгын орчимд ${nf}), ${mDone().toFixed(0)} / ${X.p.budget} м, өртөг ≈ ${((mDone() * RATE + st.reduce((a, s) => a + s.n, 0) * LABP) / 1e6).toFixed(1)} сая ₮; хамрах зай ${Number.isFinite(cov) ? cov.toFixed(0) : "—"} м, хамгийн бага гүн ${minD.toFixed(0)} м ${minD >= za ? "✓" : "✗ (шахагдах бүсийг хамраагүй)"}. ` +
      `Аюул: илэрсэн ${hz.found}${revealed ? ` / ${hz.list.length} — ${hz.list.map((q) => (q[1] ? "✓ " : "✗ ") + q[0]).join("; ")}` : ""}. ` + (lines.length ? "<br>" + lines.join("<br>") : "") +
      (revealed && !hz.keyHit ? `<br><b style="color:#b91c1c">⚠ Барилгын нэг булан доорх ${hz.list[0][0].split(" — ")[0].toLowerCase()} илрээгүй — ялгаатай суултын эрсдэл! Нэмэлт цооног шаардлагатай.</b>` : "") +
      "<br>Судалгааны өртөг барилгын 1 %-иас бага ч хамгийн том тодорхойгүй байдлыг арилгадаг; цооног бол «сүрэл дундах зүү» — байршлыг жигд тороор биш, геологи ба суурийн геометрээр тогтооно.");
  }
  /* ---- өрөмдлөгийн дараалал ---- */
  let queue = [], cur = null, phase = 0, pt = 0, from = [0, 0], spent = 0;
  const g8 = gate(6);
  function startDrill() {
    queue = holes.filter((h) => !h.drilled); if (!queue.length) return X.note(holes.length ? "Бүх цооног өрөмдөгдсөн" : "Эхлээд цооног байрлуул (цэгийг дарах эсвэл «Авто байршуулах»)", true);
    const need = queue.reduce((a, h) => a + h.D, 0) + mDone(); if (need > +X.p.budget) X.note(`Төсөв хүрэхгүй: ${need} м > ${X.p.budget} м — төсөв дуустал өрөмдөнө`, true);
    cur = null; phase = 0;
  }
  const I = {
    title: "Инженер геологийн зураглал: цооногийн байршил төлөвлөх, цооногийн багана, инженер геологийн зүсэлт, элемент (ИГЭ) ялгах",
    goal: "Барилгын талбайд геотехникийн ангилалд нийцүүлэн <b>цооногийн тоо, зай, гүн</b>-ийг төсөвт багтаан төлөвлөж өрөмдөх; цооногийн баганаар хөрсний үе, усны түвшин, SPT-ийн дүнг нэгтгэн <b>инженер геологийн зүсэлт</b> байгуулах; <b>инженер геологийн элемент (ИГЭ)</b> ялгаж үзүүлэлтүүдийн норматив ба тооцооны утгыг статистикаар гаргах; булсан голдирол, линз, цэвдэг, дүүргэмэл хөрс зэрэг аюулыг илрүүлж бүсчилсэн зураг гаргах.",
    kit: ["Талбайн байр зүйн зураг 1:500, барилгын байршлын төлөвлөгөө", "Өрмийн машин (шнек, колонк), дээж авагч, SPT", "Усны түвшин хэмжигч", "Цооногийн баганын маягт", "Лабораторийн шинжилгээний дүн", "CAD программ", "Норм (БНбД/СП 47.13330, Eurocode 7)"],
    theory: "<p><b>Судалгааны нягтрал</b> (чиглүүлэх): II ангиллын барилга — 20–40 м тортой, нэг барилгад ≥ 3 цооног, булангуудад; III ангилал ≤ 20 м; шугаман байгууламж 50–200 м.</p>" +
      "<p><b>Гүн:</b> тулгуур/туузан сууринд суурийн улаас доош z<sub>a</sub> ≥ max(6 м, 3·b<sub>f</sub>); хавтан суурь ≥ 1.5·b<sub>B</sub>; гадас — үзүүрээс доош ≥ max(5 м, 3·D) (EC7-2 Хавсралт B.3) — эсвэл Δσ &lt; 0.2·σ′<sub>v</sub> болох шахагдах бүсийн доод хил хүртэл.</p>" +
      "<p><b>ИГЭ</b> — статистикийн хувьд нэгэн төрлийн бие: вариацийн коэффициент V ≤ 0.15 (физик), ≤ 0.30 (механик) (ГОСТ 20522). Норматив утга X<sub>n</sub> = дундаж; тооцооны утга X = X<sub>n</sub>·(1 − ρ<sub>α</sub>) эсвэл X<sub>n</sub>/γ<sub>g</sub>; ρ<sub>α</sub> = t<sub>α</sub>·V/√n (α = 0.85 — II хязгаар төлөв, 0.95 — I). c, φ-г τ = c + σ·tan φ шулууны хамгийн бага квадратаар, итгэх завсартай. Гажуу утга: |X<sub>i</sub> − X̄| &gt; ν·S.</p>" +
      "<p><b>Цооног хоорондын интерполяц нь тайлбар</b> — таамагласан хилийг тасархайгаар. Гүний ус: тогтворжсон түвшин, улирлын дээд (+ өсөлт), бетонд түрэмгий эсэх. Аюулын зураг: дүүргэмэл хөрсний зузаан, зөөлөн/органик линз, суултай хөрс (ε<sub>sl</sub> ≥ 0.01), овойх, шингэрэх элс, цэвдэг, үерийн бүс. Өртөг: ₮/м өрөмдлөг + лабораторийн шинжилгээ (энд 150 000 ₮/м, 250 000 ₮/дээж — жишээ).</p>" +
      "<p><b>Ойлголт:</b> судалгааны өртөг барилгын 1 %-иас хамаагүй бага ч хамгийн том тодорхойгүй байдлыг арилгадаг; цооног бол «сүрэл дундах зүү» — байршлыг зөвхөн жигд тороор биш, геологи ба суурийн геометрээр тогтооно.</p>",
    safety: "Өрөмдлөгийн өмнө газар доорх шугам сүлжээг (цахилгаан, холбоо, дулаан) тодруулах; өрмийн машины эргэх хэсэг; цооногийг дүүргэж битүүмжлэх; хотын хөдөлгөөнд хашлага тавих.",
    steps: ["Барилгын хэмжээ, ачаалал, геотехникийн ангиллыг тодорхойлно", "Цооногийн байршил, гүнийг төсөвт багтаан төлөвлөнө", "Цооногуудыг өрөмдөж үе давхарга, усны түвшин, SPT-г бүртгэнэ", "Цооногуудыг холбож зүсэлт байгуулан ИГЭ ялгана", "Үзүүлэлтийн норматив, тооцооны утгыг статистикаар гаргана", "Аюултай хэсгийг бүсчилж нэмэлт цооног шаардлагатай эсэхийг шийднэ"],
    params: [
      { k: "site", n: "Талбай", opts: Object.entries(SITES).map(([k, v]) => [k, v.n]), v: "terr" },
      { k: "bld", n: "Барилга", opts: Object.entries(BLDS).map(([k, v]) => [k, v.n]), v: "b5" },
      { k: "cat", n: "Геотехникийн ангилал", opts: [["I", "I (энгийн)"], ["II", "II (ердийн)"], ["III", "III (нарийн төвөгтэй)"]], v: "II" },
      { k: "budget", n: "Төсөв (өрөмдлөгийн метр)", u: "м", min: 40, max: 400, step: 5, v: 150 },
      { k: "nb", n: "Цооногийн тоо (авто байршил)", u: "", min: 2, max: 16, step: 1, v: 6 },
      { k: "depth", n: "Цооногийн гүн", u: "м", min: 5, max: 40, step: 1, v: 15 },
      { k: "season", n: "Улирал", opts: [["spr", "Хавар (ус өндөр)"], ["aut", "Намар"]], v: "aut" },
      { k: "nlab", n: "Лабораторийн шинжилгээ / ИГЭ", u: "", min: 3, max: 12, step: 1, v: 6 },
      { k: "sline", n: "Зүсэлтийн шугам A–B", opts: [["long", "Урт тэнхлэг"], ["short", "Хөндлөн тэнхлэг"], ["diag", "Диагональ (булан → булан)"]], v: "long" },
      { k: "merge", n: "Хоёр дээд үеийг нэг ИГЭ болгох", bool: true, v: false },
      { k: "ig", n: "Гистограммын ИГЭ №", u: "", min: 1, max: 5, step: 1, v: 1 },
      { k: "hp", n: "Гистограммын үзүүлэлт", opts: [["w", "w, %"], ["rho", "ρ, т/м³"], ["e", "e"], ["c", "c, кПа"], ["phi", "φ, °"], ["E", "E, МПа"]], v: "w" },
      { k: "view", n: "График", opts: [["sec", "Зүсэлт A–B"], ["rms", "Алдаа – цооногийн тоо"], ["hist", "ИГЭ-ийн гистограмм"]], v: "sec" },
    ],
    actions: [{ k: "place", n: "Авто байршуулах", icon: "plus" }, { k: "drill", n: "Өрөмдөх", icon: "play", pri: true }, { k: "sec", n: "Зүсэлт холбох A–B" }, { k: "ige", n: "ИГЭ ялгах" }, { k: "stat", n: "Статистик", icon: "zap" }, { k: "zone", n: "Аюулын бүсчлэл" }, { k: "reveal", n: "Үнэнийг харуулах" }],
    chart: { x: "Зай A → B, м", y: "Өндөр, м", type: "line", series: [{ n: "Газрын гадарга", c: "#166534" }] },
    cols: ["Цооног", "Гүнээс", "Гүн хүртэл", "Хөрс", "ИГЭ", "N", "w, %", "ρ", "e", "I_L", "УГТ, м"],
    view: { pos: [-0.8, 10.8, 15.6], target: [-1.0, 2.6, 0] },
    reset() {
      holes = []; nid = 1; igeOn = statOn = zoneOn = revealed = secOn = false; queue = []; cur = null; truthV.visible = false; curt.visible = false; rig.position.set(BX0 - 0.6, TOPY, ZF - 0.6); aug.scale.y = 0.3;
      X.clearRows(); X.plotClear(); X.bars(null); X.result(null); buildCols(); drawPlan(); drawLog(null); setChart(); I.tick(0);
    },
    onParam(k) {
      if (k === "view" || k === "ig" || k === "hp") { setChart(); return; }
      if (k === "site" || k === "bld") { I.reset(); X.note(`${site().n} · ${bld().n}: z_a ≥ ${zA().toFixed(1)} м`); X.step(0); return; }
      if (k === "season") { holes.filter((h) => h.drilled).forEach(drillLog); rowsAll(); buildCols(); }
      if (k === "depth") holes.filter((h) => !h.drilled).forEach((h) => (h.D = +X.p.depth));
      if (k === "merge" && igeOn) rowsAll();
      if (k === "cat") X.step(0);
      if (secOn) drawCurtain(); drawPlan(); if (statOn || revealed) conclude(); setChart();
    },
    onAction(k) {
      if (k === "place") { const keep = holes.filter((h) => h.drilled); holes = keep.concat(autoPos(+X.p.nb).filter(([x, y]) => !keep.some((h) => Math.hypot(h.x - x, h.y - y) < 3)).map(([x, y]) => ({ id: nid++, x, y, D: +X.p.depth, drilled: false })));
        X.step(0); X.step(1); buildCols(); drawPlan(); const m = metres(); X.note(`${holes.length} цооног, ${m} м төлөвлөв (төсөв ${X.p.budget} м${m > +X.p.budget ? " — ХЭТЭРСЭН" : ""}); z_a ≥ ${zA().toFixed(1)} м`, m > +X.p.budget); X.sync(); return; }
      if (k === "drill") { startDrill(); return; }
      if (!drilled().length) return X.note("Эхлээд цооног өрөмд", true);
      if (k === "sec") { secOn = true; curt.visible = true; drawCurtain(); drawPlan(); X.setParam("view", "sec"); setChart(); X.step(3); const n = secHoles().hs.length; X.note(`Зүсэлт A–B: ${n} цооног (шугамаас ≤ 12 м), тайлбарын алдаа ≈ ${nf(secErr(), 1)} м (үнэнтэй харьцуулахад)`); return; }
      if (k === "ige") { igeOn = true; rowsAll(); const G = iges(); X.step(3); X.note(`${G.length} ИГЭ: ` + G.map((g) => `ИГЭ-${g.i} ${g.n.split(",")[0]}`).join(" · ")); return; }
      if (k === "stat") { if (!igeOn) { igeOn = true; rowsAll(); } statOn = true; X.step(4); X.setParam("view", "hist"); setChart(); conclude(); return; }
      if (k === "zone") { zoneOn = true; drawPlan(); X.step(5); const hz = hazards(); X.note(`Аюулын бүсчлэл: ${hz.found} төрлийн аюул илэрсэн` + (hz.found ? " — улаан бүсийн хилийг тогтоох нэмэлт цооног шаардлагатай" : "")); conclude(); return; }
      if (k === "reveal") { revealed = !revealed; truthV.visible = revealed; if (revealed) buildTruth(); drawPlan(); if (secOn) drawCurtain(); setChart(); conclude(); }
    },
    tick(dt) {
      if (queue.length || cur) {
        if (!cur) { cur = queue.shift(); if (mDone() + cur.D > +X.p.budget) { X.note(`Төсөв дууслаа: №${cur.id} өрөмдөгдсөнгүй`, true); queue = []; cur = null; } else { phase = 0; pt = 0; from = [rig.position.x, rig.position.z]; } }
        if (cur) { const [a, b] = P3(cur.x, cur.y); pt += dt;
          if (phase === 0) { const u = ease(pt / 0.5); rig.position.set(lerp(from[0], a + 0.35, u), TOPY + Math.sin(u * Math.PI) * 0.6, lerp(from[1], b, u)); if (pt >= 0.5) { phase = 1; pt = 0; } }
          else { const dur = 0.4 + cur.D / 30, u = clamp(pt / dur, 0, 1); aug.scale.y = 0.3 + cur.D * S * u; aug.position.y = -cur.D * S * u; aug.rotation.y += dt * 20; flts.position.set(-0.35, -cur.D * S * u + 0.1, 0); flts.rotation.y += dt * 20;
            if (u >= 1) { drillLog(cur); const h = cur; cur = null; aug.scale.y = 0.3; aug.position.y = 0; flts.position.y = 0.1; buildCols(); drawPlan(); drawLog(h); rowsAll(); X.step(2); if (secOn) drawCurtain(); if (X.p.view !== "hist") plotChart();
              if (!queue.length) { X.note(`Өрөмдлөг дууслаа: ${drilled().length} цооног, ${mDone()} м`); conclude(); X.sync(); } } } }
      }
      if (g8(dt)) setL(lblT, `${mDone().toFixed(0)} / ${X.p.budget} м өрөмдсөн · ${drilled().length}/${holes.length} цооног · z_a ≥ ${zA().toFixed(1)} м${revealed ? " · ҮНЭН ХАРАГДАЖ БАЙНА" : ""}`);
    },
    read() {
      const D = drilled(), za = zA(), hz = hazards(), st = statOn ? stats() : [], g = st[(+X.p.ig) - 1], nf2 = D.filter(nearFp), minD = nf2.length ? Math.min(...nf2.map((h) => h.D)) : 0, e = secOn ? secErr() : NaN;
      const vv = g ? ["w", "rho", "e", "E"].map((p) => g.S[p] ? `${p} ${g.S[p].V.toFixed(2)}` : "").filter(Boolean).join(" · ") : "—";
      return [["Өрөмдсөн / төсөв", `${mDone().toFixed(0)} / ${X.p.budget}`, "м"], ["Өртөг (өрөмдлөг + лаб.)", ((mDone() * RATE + st.reduce((a, s) => a + s.n, 0) * LABP) / 1e6).toFixed(1), "сая ₮"], ["Гүн хангалт (min / z_a)", `${minD.toFixed(0)} / ${za.toFixed(1)} ${minD >= za ? "✓" : "✗"}`, "м"],
        ["ИГЭ-ийн тоо", igeOn ? iges().length : "—"], [`V (ИГЭ-${X.p.ig})`, vv], ["ρ_n / ρ_I", g?.S.rho ? `${g.S.rho.m.toFixed(2)} / ${g.S.rho.d95.toFixed(2)}` : "—", "т/м³"], ["c / φ (n → I)", g?.S.cp ? `${g.S.cp.c.toFixed(0)}→${g.S.cp.cI.toFixed(0)} кПа / ${g.S.cp.phi.toFixed(1)}→${g.S.cp.phiI.toFixed(1)}°` : "—"],
        ["E_n", g?.S.E ? g.S.E.m.toFixed(1) : "—", "МПа"], ["Аюул: илэрсэн / нийт", `${hz.found} / ${revealed ? hz.list.length : "?"}`], ["Тайлбарын алдаа (зүсэлт / RMS)", `${nf(e, 1)} / ${nf(myRms(), 1)}`, "м"], ["Үл илэрсэн гол аюул", revealed ? (hz.keyHit ? "үгүй ✓" : "ТИЙМ ⚠") : "—"]];
    },
    busy: () => !!cur || queue.length > 0,
    snap: () => ({ holes: holes.map((h) => ({ id: h.id, x: h.x, y: h.y, D: h.D, d: !!h.drilled })), nid, igeOn, statOn, zoneOn, revealed, secOn }),
    load(s) {
      if (!s) return; holes = (s.holes || []).slice(0, 24).map((h) => ({ id: h.id, x: +h.x, y: +h.y, D: +h.D, drilled: false })); holes.forEach((h, i) => { if (s.holes[i].d) drillLog(h); }); nid = s.nid || holes.length + 1;
      igeOn = !!s.igeOn; statOn = !!s.statOn; zoneOn = !!s.zoneOn; revealed = !!s.revealed; secOn = !!s.secOn; queue = []; cur = null; truthV.visible = revealed; if (revealed) buildTruth(); curt.visible = secOn;
      buildCols(); drawPlan(); rowsAll(); if (secOn) drawCurtain(); drawLog(drilled().slice(-1)[0] || null); setChart(); if (statOn || revealed) conclude();
    },
    dispose() { mkG.dispose(); colG.dispose(); wrG.dispose(); vxG.dispose(); Object.values(uMat).forEach((m) => m.dispose()); },
  };
  shadow(rig);
  return I;
};

L.sim("egeo", (X, mode) => (GE[mode] || GE.phase)(X));
})();
