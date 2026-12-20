/* surgalt.mn — лабораторийн хөдөлгүүр «vtest»: авто инженерчлэл — автомашины сорилын лабораториуд (их сургуулийн «Автомашины онол»,
   «Автомашины цахилгаан тоноглол», «Идэвхгүй аюулгүй байдал», «Автомашины аэродинамик», «Техник үйлчилгээ, оношилгоо» хөтөлбөрийн түвшин).
   bsfc  — булт стенд дээрх машин: хөдөлгүүрийн BSFC зураг (параметрт загвар: BMEP, FMEP, PMEP, η_i) → WLTC 3-р ангиллын хялбаршуулсан
           цикл (фазын хугацаа, дээд хурд, замыг хадгалсан), F = m·g·f + ½ρC_dA·v² + δ·m·a → араа, n, M цэг, түлш таслалт (DFCO),
           л/100 км, CO₂, циклийн дундаж BSFC, энергийн баланс, оновчтой ажлын шугам (OOL), чадлын нөөц, араа солих стратеги ба i₀-ийн нөлөө
   start — асаах систем: аккумуляторын дотоод эсэргүүцэл R_i(T, SoC) (EN 50342-1 CCA), кабелийн R(T, огтлол), цуваа өдөөлттэй
           стартерын M–n–I (ханалттай урсгал), тосны зуурамтгай чанар (SAE J300) → эргүүлэх момент ба эргэлт, шахалтын импульс,
           BCI ачааллын сорил; гал асаах ороомог i(t) = (U/R)(1 − e^(−tR/L)), E = ½L·i², хоёрдогч хүчдэл, Пашений нэвтрэлт V_b(p·d, T),
           очийн шугам ба үргэлжлэх хугацаа, хүйтэн асаалтын нөхцөл (эргэлт, хүчдэл, оч)
   crash — урд талын хатуу хаалтад мөргөх сорил (UN R137 / FMVSS 208 зарчим): үрчийх бүсийн шатлалт F(x) (crash box, лонжерон, мотор
           блок), уян буцалт, бүхээгийн a(t), OLC; Hybrid III 50 %-ийн манекений 2 масст загвар (цээж + толгой, хүзүү), бүсний чөлөө,
           урьдчилан чангалагч, ачааллын хязгаарлагч, дэр → HIC₁₅, цээжний 3 мс, цээжний хотойлт, шингээсэн энерги, удаашруулсан бичлэг
   aero  — 1:8 загварын салхин хонгил: 6 бүрдэлт жинлүүр (D, L_урд, L_хойд), q, Re, Маскеллийн хаалтын засвар, D–v² → C_d·A,
           төв шугамын C_p тархалт (хэлбэрийн параметрт загвар), спойлер, хажуугийн өнцөг, хөдөлгөөнт зам; урсгалын шугам (тасралтгүй
           байдлын загвар + ул мөр), утаа; coast-down (UN GTR 15 зарчим): хоёр чиглэл, a(v) → F₀ + F₂v² → C_d ба f
   align — 3D дугуйн суултын стенд: зорилтот хавтан, эргэлтийн нөхөлт (runout), кастер ±20° эргүүлэлт (γ-ийн өөрчлөлтөөр τ ба SAI),
           тоу, камбер, түлхэлтийн өнцөг, жолооны хүрдний хазайлт, тохируулга (татуурга, эксцентрик), багтсан өнцөг (IA) ба элэгдлийн
           хэв шинжээр шалтгааныг оношлох, оноо
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; машиныг масштабтай загвараар. Санамсаргүй тоо — зөвхөн seed-тэй
   mulberry32. Канвасыг өөрчлөгдсөн үед ≤ 10 Гц-ээр л зурна; tick дотор геометр, материал үүсгэхгүй. Норматив, загварын тоонууд —
   сургалтын утга (theory-д тэмдэглэсэн). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE; if (!T) return;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, GV = 9.81, RHO = 1.2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => { const x = +v; return Number.isFinite(x) ? clamp(x, a, b) : d; };
const pickOf = (tbl, k, d) => (Object.prototype.hasOwnProperty.call(tbl, k) ? k : d);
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
const cylA = (X, r, len, c, ax = "y", seg = 20, r2) => { const g = new T.CylinderGeometry(r2 ?? r, r, len, seg); if (ax === "x") g.rotateZ(Math.PI / 2); else if (ax === "z") g.rotateX(Math.PI / 2); return new T.Mesh(g, mt(X, c)); };
const boxC = (X, w, h, d, c) => new T.Mesh(new T.BoxGeometry(w, h, d), mt(X, c));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const low = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
// өнгөт шкал (0 — цэнхэр … 1 — улаан), шугаман бус «turbo» маягийн
function cmap(t, out) { t = clamp(t, 0, 1); const S = [[0.19, 0.27, 0.73], [0.12, 0.62, 0.92], [0.16, 0.80, 0.55], [0.75, 0.88, 0.22], [0.98, 0.70, 0.13], [0.86, 0.18, 0.12]];
  const f = t * (S.length - 1), i = Math.min(S.length - 2, Math.floor(f)), u = f - i; out[0] = lerp(S[i][0], S[i + 1][0], u); out[1] = lerp(S[i][1], S[i + 1][1], u); out[2] = lerp(S[i][2], S[i + 1][2], u); return out; }
// хоёр туйлт шкал (−1 цэнхэр … 0 цагаан … +1 улаан) — C_p
function cdiv(t, out) { t = clamp(t, -1, 1); if (t < 0) { const u = -t; out[0] = lerp(0.95, 0.10, u); out[1] = lerp(0.95, 0.32, u); out[2] = lerp(0.95, 0.85, u); } else { out[0] = lerp(0.95, 0.85, t); out[1] = lerp(0.95, 0.12, t); out[2] = lerp(0.95, 0.10, t); } return out; }
const s2l = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)); // sRGB → шугаман (vertex color-д)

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
  for (const bd of o.bands || []) { c.fillStyle = bd.c; c.fillRect(X0, sy(bd.y1), pw, sy(bd.y0) - sy(bd.y1)); }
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
// заагч багаж: 270° шкал; нүүр +z тийш → {g, set(v)}
function gauge(X, o = {}) {
  const r = o.r || 0.3, max = o.max || 250, min = o.min || 0, g = new T.Group();
  const body = X.cyl(r, r, 0.12, o.body || "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const bez = new T.Mesh(new T.TorusGeometry(r * 0.97, 0.022, 8, 36), X.mat("#c7ccd4", { m: 0.85, r: 0.25 })); bez.position.z = 0.062; g.add(bez);
  const [cv, c] = canvas(256, 256), span = max - min;
  c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const st = o.step || ticks(min, max, 5)[1] - ticks(min, max, 5)[0] || span / 5;
  if (o.red != null) { c.strokeStyle = "#ef4444"; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 108, (-225 + 270 * (o.red - min) / span) * D2R, 45 * D2R); c.stroke(); }
  for (let v = min; v <= max + 1e-9; v += st / 5) { const a = (-135 + 270 * (v - min) / span) * D2R, maj = Math.abs((v - min) / st - Math.round((v - min) / st)) < 1e-6, l = maj ? 20 : 10; c.strokeStyle = "#111827"; c.lineWidth = maj ? 3 : 1.4; c.beginPath(); c.moveTo(Math.sin(a) * 116, -Math.cos(a) * 116); c.lineTo(Math.sin(a) * (116 - l), -Math.cos(a) * (116 - l)); c.stroke(); }
  c.font = F(22, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = min; v <= max + 1e-9; v += st) { const a = (-135 + 270 * (v - min) / span) * D2R; c.fillText(String(+v.toFixed(2)), Math.sin(a) * 78, -Math.cos(a) * 78); }
  c.font = F(20, 800); c.fillStyle = "#334155"; c.fillText(o.unit || "", 0, 52);
  const tex = ctex(cv), face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); face.position.z = 0.063; g.add(face);
  const ng = new T.BoxGeometry(0.018 * r / 0.3, r * 0.82, 0.006); ng.translate(0, r * 0.82 / 2 - r * 0.12, 0);
  const needle = new T.Mesh(ng, X.mat("#dc2626", { r: 0.4 })); needle.position.z = 0.07; g.add(needle);
  return { g, set(v) { const cur = clamp(fin(v, min), min - 0.02 * span, max + 0.04 * span); needle.rotation.z = -(-135 + 270 * (cur - min) / span) * D2R; } };
}

/* ---------- автомашины их бие (метрээр; эцэг группээр масштаблана) ----------
   Локал тэнхлэг: x — урагш (хойд бампер x = 0, урд бампер x = L), y — дээш (газар y = 0), z — баруун тал.
   top — хажуугийн дүрсийн дээд контур (урд доод цэгээс хойд доод цэг хүртэл), win — хажуугийн цонхны 4 цэг. Тоо — ердийн хэмжээ. */
const BODY = {
  sedan: { n: "Седан", L: 4.60, W: 1.80, H: 1.45, xr: 0.95, xf: 3.65, rw: 0.315, yu: 0.20, m: 1450, A: 2.20, Cd: 0.29, Clf: 0.04, Clr: 0.07,
    top: [[4.60, 0.34], [4.65, 0.52], [4.56, 0.74], [3.45, 0.93], [2.72, 1.40], [1.55, 1.45], [0.86, 1.08], [0.06, 1.01], [0.0, 0.80], [0.04, 0.34]],
    win: [[3.32, 0.98], [2.70, 1.36], [1.58, 1.40], [1.00, 1.07]] },
  hatch: { n: "Хэтчбэк", L: 4.20, W: 1.78, H: 1.48, xr: 0.74, xf: 3.36, rw: 0.31, yu: 0.20, m: 1250, A: 2.15, Cd: 0.32, Clf: 0.05, Clr: 0.10,
    top: [[4.20, 0.34], [4.25, 0.52], [4.16, 0.72], [3.18, 0.92], [2.50, 1.42], [1.05, 1.48], [0.16, 1.32], [0.03, 0.95], [0.0, 0.62], [0.04, 0.34]],
    win: [[3.06, 0.98], [2.48, 1.38], [1.08, 1.43], [0.42, 1.10]] },
  suv: { n: "Жийп (SUV)", L: 4.70, W: 1.88, H: 1.75, xr: 1.00, xf: 3.75, rw: 0.37, yu: 0.30, m: 1900, A: 2.75, Cd: 0.38, Clf: 0.06, Clr: 0.12,
    top: [[4.70, 0.45], [4.74, 0.75], [4.64, 1.02], [3.62, 1.13], [2.96, 1.68], [0.40, 1.75], [0.07, 1.64], [0.0, 1.10], [0.0, 0.70], [0.05, 0.45]],
    win: [[3.50, 1.20], [2.94, 1.63], [0.50, 1.68], [0.30, 1.22]] },
  pick: { n: "Пикап (ачааны)", L: 5.30, W: 1.90, H: 1.80, xr: 1.25, xf: 4.35, rw: 0.38, yu: 0.32, m: 2100, A: 3.00, Cd: 0.45, Clf: 0.08, Clr: 0.16,
    top: [[5.30, 0.48], [5.34, 0.80], [5.22, 1.08], [4.30, 1.16], [3.74, 1.74], [2.70, 1.78], [2.60, 1.30], [0.06, 1.24], [0.0, 1.10], [0.0, 0.60], [0.05, 0.48]],
    win: [[4.15, 1.22], [3.72, 1.69], [2.76, 1.72], [2.72, 1.24]] },
};
// carBody(X, type, {color, op}) → {g, body, paint, glass, wheels[{g, spin}], B, p0, mats}
function carBody(X, type, o = {}) {
  const B = BODY[type] || BODY.sedan, g = new T.Group(), ra = B.rw + 0.06, s = new T.Shape();
  const P = B.top; s.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) s.lineTo(P[i][0], P[i][1]);
  s.lineTo(B.xr - ra, B.yu); s.lineTo(B.xr - ra, B.rw); s.absarc(B.xr, B.rw, ra, Math.PI, 0, true); s.lineTo(B.xr + ra, B.yu);
  s.lineTo(B.xf - ra, B.yu); s.lineTo(B.xf - ra, B.rw); s.absarc(B.xf, B.rw, ra, Math.PI, 0, true); s.lineTo(B.xf + ra, B.yu); s.lineTo(P[0][0], P[0][1]);
  const dense = new T.Shape(s.getSpacedPoints(o.seg || 200));
  const dep = B.W - 0.12, geo = new T.ExtrudeGeometry(dense, { depth: dep, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2, curveSegments: 4 }); geo.translate(0, 0, -dep / 2);
  geo.computeVertexNormals();
  const paint = own(X, o.color || "#b91c1c", { m: 0.45, r: 0.32 }); if (o.op != null && o.op < 1) { paint.transparent = true; paint.opacity = o.op; paint.depthWrite = false; }
  const body = new T.Mesh(geo, paint); g.add(body);
  const glass = own(X, "#18222e", { m: 0.2, r: 0.08, op: 0.42, side: 1 });
  const W2 = B.W / 2 + 0.006, wsh = new T.Shape(); B.win.forEach(([x, y], i) => (i ? wsh.lineTo(x, y) : wsh.moveTo(x, y)));
  const wg = new T.ShapeGeometry(wsh); [-1, 1].forEach((sd) => { const m = new T.Mesh(wg, glass); m.position.z = sd * W2; g.add(m); });
  // шил: салхины ба хойд цонх — профилын хэрчим дээр (n = d × z — гадагш нормаль)
  const face = (p0, p1, w) => { const d = new T.Vector3(p1[0] - p0[0], p1[1] - p0[1], 0), len = d.length(); d.normalize(); const n = new T.Vector3(d.y, -d.x, 0), z = new T.Vector3(0, 0, 1);
    const m = new T.Mesh(new T.PlaneGeometry(len * 0.92, w), glass); m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(d, z, n));
    m.position.set((p0[0] + p1[0]) / 2 + n.x * 0.014, (p0[1] + p1[1]) / 2 + n.y * 0.014, 0); g.add(m); return m; };
  face(P[3], P[4], B.W * 0.84); if (type !== "pick") face(P[5], P[6], B.W * 0.8);
  const hl = own(X, "#fff7d6", { e: "#fff3c4", ei: 0.5, r: 0.2 }), tl = own(X, "#b91c1c", { e: "#ef4444", ei: 0.35, r: 0.3 });
  [-1, 1].forEach((sd) => { const h = boxC(X, 0.08, 0.1, 0.34, hl); h.position.set(P[2][0] + 0.02, P[2][1] - 0.08, sd * (B.W / 2 - 0.26)); g.add(h);
    const t = boxC(X, 0.06, 0.12, 0.3, tl); t.position.set(0.0, 0.75 + (B.H - 1.45) * 0.5, sd * (B.W / 2 - 0.22)); g.add(t); });
  const tg = new T.CylinderGeometry(B.rw, B.rw, 0.22, 28); tg.rotateX(Math.PI / 2); const rg = new T.CylinderGeometry(B.rw * 0.62, B.rw * 0.62, 0.225, 18); rg.rotateX(Math.PI / 2);
  const tm = X.mat("#151a21", { r: 0.92 }), rm = X.mat("#c7ccd4", { m: 0.85, r: 0.28 }), sp = X.mat("#475569", { m: 0.6, r: 0.4 });
  const spg = new T.BoxGeometry(B.rw * 1.15, 0.05, 0.228);
  const wheels = [[B.xf, 1, "fr"], [B.xf, -1, "fl"], [B.xr, 1, "rr"], [B.xr, -1, "rl"]].map(([x, sd, k]) => {
    const wg2 = new T.Group(); wg2.position.set(x, B.rw, sd * (B.W / 2 - 0.14)); g.add(wg2); const spin = new T.Group(); wg2.add(spin);
    spin.add(new T.Mesh(tg, tm), new T.Mesh(rg, rm), new T.Mesh(spg, sp)); return { g: wg2, spin, sd, k, x };
  });
  const p0 = geo.attributes.position.array.slice();
  return { g, body, paint, glass, wheels, B, p0, mats: [paint, glass, hl, tl], geos: [geo, wg, tg, rg, spg] };
}
function disposeCar(c) { if (!c) return; c.mats.forEach((m) => m.dispose()); c.geos.forEach((q) => q.dispose()); c.g.traverse((m) => { if (m.isMesh && !c.geos.includes(m.geometry)) m.geometry.dispose(); }); c.g.parent?.remove(c.g); }

const M = {};

/* ======================= bsfc — BSFC зураг дээрх жолоодлогын цикл, түлшний зарцуулалт ======================= */
// 2.0 л, 4 цилиндрт атмосферын бензин хөдөлгүүрийн параметрт загвар (сургалтын тохируулга): M_wot(n), FMEP, PMEP (дроссель), η_i(n, ачаалал)
const EN = { Vd: 0.002, Hu: 42.7, rf: 0.745, nI: 800, nX: 6200, co2: 2.37 };
const Mwot = (n) => clamp(205 * (1 - 0.32 * ((n - 4200) / 3200) ** 2) - 22 * Math.exp(-(n - 1000) / 450), 60, 210);
const bmepOf = (Mq) => 4 * Math.PI * Mq / EN.Vd / 1e5; // бар
const fmepOf = (n) => { const N = n / 1000; return 0.75 + 0.12 * N + 0.035 * N * N; };
// engPt(n, M, out) → out.{mf г/с, P Вт, eta, bsfc г/кВт·ц, ld}
function engPt(n, Me, out) {
  const N = n / 1000, bw = bmepOf(Mwot(n)), fm = fmepOf(n), pw = 0.1 + 0.02 * N * N, bm = Math.max(0, bmepOf(Me)), ld = clamp(bm / bw, 0, 1.05);
  let pm = pw + 0.95;
  for (let k = 0; k < 4; k++) { const phi = clamp((bm + fm + pm) / (bw + fm + pw), 0.15, 1); pm = pw + 0.95 * (1 - phi); }
  const im = bm + fm + pm;
  let ei = 0.41 - 0.05 * Math.exp(-(n - 700) / 1100) - 0.0035 * Math.max(0, N - 3.5) ** 2 - 0.04 * Math.exp(-ld / 0.12) - 0.05 * ld ** 6 * Math.exp(-(n - 1000) / 1800);
  if (ld > 0.82) ei *= 1 - 0.14 * (ld - 0.82) / 0.18; // бүрэн ачааллын хамгаалах баяжуулалт (λ < 1)
  const fmep = im / ei; out.mf = fmep * 1e5 * EN.Vd * n / 120 / (EN.Hu * 1e3); out.P = Me * n * TAU / 60;
  out.eta = bm > 0 ? bm / fmep : 0; out.bsfc = out.P > 50 ? out.mf * 3.6e6 / out.P : NaN; out.ld = ld; return out;
}
const Mmot = (n) => -(fmepOf(n) + 0.1 + 0.02 * (n / 1000) ** 2 + 0.8) * 1e5 * EN.Vd / (4 * Math.PI); // хаалттай дроссельтэй эргүүлэх момент (түлш таслалт)
let OOL = null; // оновчтой ажлын шугам: P (кВт) → n, M, BSFC
function oolTab() {
  if (OOL) return OOL; const o = { P: [], n: [], M: [], b: [] }, q = {};
  for (let P = 2; P <= 112; P += 2) { let best = null;
    for (let n = 1000; n <= 6000; n += 25) { const Mq = P * 1000 / (n * TAU / 60); if (Mq > 0.98 * Mwot(n)) continue; engPt(n, Mq, q); if (!best || q.bsfc < best[2]) best = [n, Mq, q.bsfc]; }
    if (best) { o.P.push(P); o.n.push(best[0]); o.M.push(best[1]); o.b.push(best[2]); } }
  return (OOL = o);
}
function oolAt(Pk) { const o = oolTab(); if (Pk <= o.P[0]) return o.b[0] * (1 + 0.6 * (o.P[0] - Pk) / o.P[0]); for (let i = 1; i < o.P.length; i++) if (Pk <= o.P[i]) return lerp(o.b[i - 1], o.b[i], (Pk - o.P[i - 1]) / (o.P[i] - o.P[i - 1])); return o.b[o.b.length - 1]; }
// WLTC 3-р ангиллын хялбаршуулсан профиль: фаз [нэр, T с, D м, v_max км/ц, сегмент [v км/ц, налуу с, барих с]] — хугацаа, зам, дээд хурдыг хадгална
const WLTC = [
  ["Бага", 589, 3095, 56.5, [[0, 0, 11], [22, 8, 10], [0, 8, 14], [44, 15, 28], [0, 13, 22], [31, 10, 22], [0, 10, 18], [56.5, 20, 40], [38, 8, 10], [0, 14, 25], [35, 12, 36], [0, 12, 20], [48, 16, 45], [0, 14, 20], [27, 9, 26], [0, 9, 26]]],
  ["Дунд", 433, 4756, 76.6, [[0, 0, 10], [50, 16, 25], [64, 10, 30], [0, 16, 12], [76.6, 24, 40], [55, 10, 25], [0, 15, 10], [48, 14, 30], [70, 12, 40], [0, 18, 14], [40, 12, 20], [0, 10, 10]]],
  ["Өндөр", 455, 7162, 97.4, [[0, 0, 6], [60, 18, 25], [85, 14, 40], [70, 8, 20], [97.4, 16, 45], [80, 10, 30], [0, 22, 8], [55, 16, 30], [90, 15, 50], [0, 22, 10]]],
  ["Маш өндөр", 323, 8254, 131.3, [[0, 0, 4], [70, 18, 20], [100, 15, 35], [120, 14, 40], [131.3, 10, 30], [110, 12, 25], [75, 12, 20], [0, 22, 6]]],
];
const CDT = 0.5; // профилын алхам, с
function phaseProf(ph) {
  const [, Tp, Dp, vmax, segs] = ph; let R = 0, H = 0; for (const s of segs) { R += s[1]; H += s[2]; }
  const c = Math.max(0.3, (Tp - R) / H), N = Math.round(Tp / CDT) + 1;
  const gen = (k, out) => { let t = 0, v0 = 0, i = 0; const put = (v) => { if (i < N) out[i++] = v; };
    segs.forEach((s, j) => { const top = s[0] >= vmax - 1e-6, v1 = top ? vmax : Math.min(vmax * 0.985, s[0] * k), r = s[1], h = s[2] * c;
      for (; t < r && i < N; t += CDT) put(v0 + (v1 - v0) * (1 - Math.cos(Math.PI * t / Math.max(r, 1e-6))) / 2); t -= r;
      for (; t < h && i < N; t += CDT) put(v1 > 0 && !top ? Math.min(vmax * 0.99, v1 * (1 + 0.035 * Math.sin(TAU * t / 13 + j))) : v1); t -= h; v0 = v1; });
    while (i < N) out[i++] = 0; return out; };
  const dist = (a) => { let d = 0; for (let i = 1; i < a.length; i++) d += (a[i] + a[i - 1]) / 2 / 3.6 * CDT; return d; };
  const A = new Float32Array(N); let lo = 0.3, hi = 2.5; // хурдны масштаб k-г хоёр хуваах аргаар: фазын зам = D
  for (let it = 0; it < 32; it++) { const k = (lo + hi) / 2; if (dist(gen(k, A)) > Dp) hi = k; else lo = k; }
  return gen((lo + hi) / 2, A);
}
const CYC = { wltc: "WLTC 3-р анги (бүх 4 фаз, 1800 с)", p0: "WLTC: бага хурдны фаз (хот)", p1: "WLTC: дунд хурдны фаз", p2: "WLTC: өндөр хурдны фаз", p3: "WLTC: маш өндөр (хурдны зам)", c50: "Тогтмол 50 км/ц", c90: "Тогтмол 90 км/ц", c120: "Тогтмол 120 км/ц" };
const cycCache = {};
function cycleOf(k) {
  if (cycCache[k]) return cycCache[k];
  let v, ph = [];
  if (k === "wltc") { const P = WLTC.map(phaseProf); let n = 0; P.forEach((a) => (n += a.length - 1)); v = new Float32Array(n + 1); let o = 0; P.forEach((a, i) => { ph.push([o * CDT, WLTC[i][0]]); v.set(a, o); o += a.length - 1; }); }
  else if (k[0] === "p") { const i = +k[1] || 0; v = phaseProf(WLTC[i]); ph = [[0, WLTC[i][0]]]; }
  else { const vc = +k.slice(1) || 90; v = new Float32Array(Math.round(300 / CDT) + 1).fill(vc); ph = [[0, "Тогтмол " + vc + " км/ц"]]; }
  let d = 0; for (let i = 1; i < v.length; i++) d += (v[i] + v[i - 1]) / 2 / 3.6 * CDT;
  return (cycCache[k] = { v, ph, T: (v.length - 1) * CDT, D: d, vmax: Math.max(...v) });
}
const STRAT = { eco: "Хэмнэлттэй: эрт дээш (≈ 1250–1500 мин⁻¹)", norm: "Ердийн (≈ 1600–2000 мин⁻¹)", sport: "Спорт: хожуу (≈ 2600–3400 мин⁻¹)", opt: "BSFC-оновчтой (нөөц ≥ 15 %)" };
const VEH = { r: 0.315, ig: [0, 3.727, 2.048, 1.321, 0.971, 0.795, 0.659], eta: 0.93, f: 0.0105, CdA: 0.64 };
// эргэлдэх массын коэффициент (Wong): δ = 1.04 + 0.0025·(i_k·i₀)², itot = i_k·i₀; i₀ ≈ 4 үед ≈ 1.04 + 0.04·i_k²
// (veh.gearbox-ийн 1.03 + 0.05·i_k²-тэй нийцнэ: 1-р араанд δ ≈ 1.6–1.7, шууд араанд ≈ 1.08)
const dRot = (itot) => 1.04 + 0.0025 * itot * itot;

M.bsfc = (X) => {
  const P = X.p, K = 1.5, X0 = -6.6, cyl = { v: null };
  const q = {}, qq = {}; let S = null, run = false, acc = 0, runs = [], bdK = "", lastOp = null;
  const cfg = () => ({ cyc: pickOf(CYC, P.cyc, "wltc"), st: pickOf(STRAT, P.st, "norm"), i0: num(P.i0, 3.0, 5.0, 4.06), m: num(P.m, 1000, 2300, 1400), pacc: num(P.pa, 0.2, 2.0, 0.4) * 1000 });
  function fresh() { const c = cfg(); cyl.v = cycleOf(c.cyc); return { c, t: 0, i: 0, fuel: 0, dist: 0, gear: 0, gt: 9, n: EN.nI, Me: 0, v: 0, a: 0, mf: 0, bs: NaN, res: 1, We: 0, Ef: 0, Er: 0, Ea: 0, Eb: 0, Eeb: 0, Ed: 0, Eac: 0, Eslip: 0, fOOL: 0, tLow: 0, tMv: 0, short: 0, np: 0, pts: [], fp: [], done: false }; }
  // нэг алхам (CDT): эсэргүүцэл → араа → n, M → түлш
  function step(S) {
    const c = S.c, cy = cyl.v, i = S.i, v = cy.v[i] / 3.6, vp = cy.v[Math.max(0, i - 1)] / 3.6, vn = cy.v[Math.min(cy.v.length - 1, i + 1)] / 3.6, a = (vn - vp) / (2 * CDT), r = VEH.r, dt = CDT;
    const Fr = v > 0.05 ? c.m * GV * VEH.f : 0, Fa = 0.5 * RHO * VEH.CdA * v * v; let g = 0, n = EN.nI, Me = c.pacc / (EN.nI * TAU / 60), fuelOn = true, slip = 0;
    if (v > 0.3) {
      const cand = [], thr = c.st === "eco" ? (a > 0.1 ? 1500 : 1250) : c.st === "sport" ? (a > 0.1 ? 3400 : 2600) : (a > 0.1 ? 2000 : 1600);
      for (let k = 1; k <= 6; k++) { const ik = VEH.ig[k] * c.i0, nk = v / r * ik * 60 / TAU, F = Fr + Fa + dRot(ik) * c.m * a, ne = Math.max(nk, k === 1 ? 1100 : nk), w = ne * TAU / 60;
        const Mk = F >= 0 ? F * r / (ik * VEH.eta) + c.pacc / w : F * r * VEH.eta / ik + c.pacc / w;
        if (nk <= 6000 && (nk >= 1050 || k === 1) && Mk <= 0.97 * Mwot(ne)) cand.push([k, nk, ne, Mk, F]); }
      if (!cand.length) { const k = 1, ik = VEH.ig[1] * c.i0, nk = Math.max(1100, v / r * ik * 60 / TAU), F = Fr + Fa + dRot(ik) * c.m * a; cand.push([k, nk, nk, Math.min(F * r / (ik * VEH.eta), Mwot(nk)), F]); S.short += dt; }
      let pick = null;
      if (c.st === "opt") { let best = Infinity; for (const cd of cand) { if (cd[4] < 0) continue; if (cd[3] > 0.85 * Mwot(cd[2])) continue; engPt(cd[2], cd[3], qq); if (qq.mf < best) { best = qq.mf; pick = cd; } } if (!pick) pick = cand.find((cd) => cd[0] === S.gear) || cand[cand.length - 1]; if (cand[0][4] < 0) pick = cand.find((cd) => cd[0] === S.gear) || cand.filter((cd) => cd[1] >= 1100).pop() || cand[0]; }
      else { const up = cand.filter((cd) => cd[1] >= thr); pick = up.length ? up[up.length - 1] : cand[0]; if (a < -0.1) pick = cand.find((cd) => cd[0] === S.gear) || pick; }
      const keep = cand.find((cd) => cd[0] === S.gear); if (keep && keep !== pick && S.gt < 1.5) pick = keep;
      if (pick[0] !== S.gear) { S.gear = pick[0]; S.gt = 0; } S.gt += dt;
      g = pick[0]; n = pick[2]; const F = pick[4], ik = VEH.ig[g] * c.i0, w = n * TAU / 60; slip = Math.max(0, n - pick[1]);
      if (F >= 0) { Me = pick[3]; const Pw = F * v; S.Ed += Pw * (1 / VEH.eta - 1) * dt; if (slip > 0) S.Eslip += (Me - c.pacc / w) * (n - pick[1]) * TAU / 60 * dt; }
      else if (v < 4.2) { g = 0; n = EN.nI; Me = c.pacc / (n * TAU / 60); S.Eb += -F * v * dt; }
      else { const Feb = Mmot(n) * ik / (VEH.eta * r); if (F > Feb * 0.5) { Me = c.pacc / w; S.Eeb += -F * v * dt; } else { fuelOn = n < 1100; Me = fuelOn ? c.pacc / w : Mmot(n); const Fe = fuelOn ? 0 : Feb; S.Eeb += -Fe * v * dt; S.Eb += Math.max(0, -(F - Fe)) * v * dt; } }
      S.tMv += dt;
    } else { S.gear = 0; S.gt = 9; }
    if (fuelOn) { engPt(n, Math.max(Me, 0.5), q); S.mf = q.mf; S.bs = Me > 3 ? q.bsfc : NaN; } else { S.mf = 0; S.bs = NaN; }
    const Pe = Math.max(0, Me) * n * TAU / 60, Pw = Mwot(n) * n * TAU / 60; S.res = v > 0.3 && Me > 0 ? clamp(1 - Pe / Pw, 0, 1) : 1; if (v > 0.3 && Me > 0 && S.res < 0.1) S.tLow += dt;
    S.fuel += S.mf * dt; S.Ef += S.mf * dt * EN.Hu * 1e3; if (Me > 0 && fuelOn) S.We += Pe * dt; S.Eac += c.pacc * dt; S.Er += Fr * v * dt; S.Ea += Fa * v * dt;
    S.fOOL += (fuelOn && Me > 0 && Pe > c.pacc * 1.2 ? Pe / 3.6e6 * oolAt(Pe / 1000) : S.mf) * dt;
    S.dist += (v + cy.v[Math.min(cy.v.length - 1, i + 1)] / 3.6) / 2 * dt;
    S.v = v; S.a = a; S.n = n; S.Me = Me; S.gear = g || 0;
    if (i % 2 === 0) { if (fuelOn && S.np < 1800) { S.pts.push(n, Me); S.np++; } if (i % 8 === 0) S.fp.push([+(S.t).toFixed(1), +(S.fuel / EN.rf).toFixed(1)]); }
    S.i++; S.t = S.i * CDT; if (S.i >= cy.v.length - 1) S.done = true;
  }
  function summary(S) {
    const km = S.dist / 1000, l100 = km > 0.05 ? S.fuel / EN.rf / 1000 / km * 100 : NaN, lo = km > 0.05 ? S.fOOL / EN.rf / 1000 / km * 100 : NaN, bs = S.We > 0 ? S.fuel / (S.We / 3.6e6) : NaN;
    return { cyc: S.c.cyc, st: S.c.st, i0: S.c.i0, m: S.c.m, pa: S.c.pacc, l100, co2: l100 * EN.co2 * 10, bs, eta: S.Ef > 0 ? S.We / S.Ef * 100 : NaN, low: S.tMv > 0 ? S.tLow / S.tMv * 100 : 0, ool: lo, km, short: S.short };
  }

  /* ---- 3D: булт стенд + машин (1:4 → K = 1.5 дм/м), сэнс, CVS, BSFC гадаргуу ---- */
  const floor = X.box(8.6, 0.04, 5.2, "#3f4652", { r: 0.8 }); X.add(floor, -3.6, 0, 0); X.tag(floor, "Булт стендийн өрөө (климатын камер 23 ± 5 °C)");
  const car = carBody(X, "sedan", { color: "#1d4ed8" }); car.g.scale.setScalar(K); X.add(car.g, X0, 0, 0.1); shadow(car.g);
  X.tag(car.body, "Сорилын машин: седан, 2.0 л бензин, 6 шатлалт механик хайрцаг, FWD");
  const xa = X0 + car.B.xf * K, rR = 0.22, dx = 0.36, yc = car.B.rw * K - Math.sqrt((car.B.rw * K + rR) ** 2 - dx * dx);
  const rolls = [-1, 1].map((s) => { const m = cylA(X, rR, 3.0, X.mat("#9ca3af", { m: 0.8, r: 0.3 }), "z", 28); m.position.set(xa + s * dx, yc, 0.1); X.g.add(m); X.tag(m, "Хос булт Ø 440 мм (уртраг), эргэлтийн хурд → v; цахилгаан машин инерц ба эсэргүүцлийг дуурайна (F₀ + F₂v²)"); return m; });
  const pit = X.box(1.4, 0.06, 3.3, "#1f2937", { r: 0.7 }); X.add(pit, xa, -0.02, 0.1);
  const strap = [-1, 1].map((s) => { const b = boxC(X, 1.0, 0.025, 0.06, X.mat("#f59e0b")); b.position.set(X0 - 0.45, 0.28, 0.1 + s * 1.0); b.rotation.z = 0.45; X.g.add(b); return b; });
  X.tag(strap[0], "Хойд тэнхлэгийн бэхэлгээний оосор");
  const fanG = new T.Group(); X.add(fanG, 1.15, 0, 0.1); const fh = X.rbox(0.5, 1.5, 1.5, 0.06, "#334155", { r: 0.5 }); fanG.add(fh);
  const blades = new T.Group(); blades.position.set(-0.27, 0.8, 0); fanG.add(blades); for (let i = 0; i < 6; i++) { const b = boxC(X, 0.03, 0.6, 0.16, X.mat("#cbd5e1", { m: 0.5 })); b.position.y = 0.3; const h = new T.Group(); h.rotation.x = i * TAU / 6; h.add(b); b.rotation.y = 0.5; blades.add(h); }
  X.tag(fh, "Хурдыг дагадаг хөргөх сэнс (агаарын урсгал ≈ v)");
  const cvs = X.rbox(0.9, 1.9, 0.8, 0.06, "#e5e7eb", { r: 0.5 }); X.add(cvs, X0 - 0.9, 0, -2.0); X.tag(cvs, "CVS — тогтмол эзэлхүүний дээж авагч, уут (CO₂, CO, HC, NOx)");
  X.g.add(X.tube([[X0 + 0.05, 0.28, 0.55], [X0 - 0.4, 0.25, 0.4], [X0 - 0.8, 0.6, -0.9], [X0 - 0.9, 1.2, -1.6]], 0.06, "#6b7280"));
  const bd = board(X, 4.6, 2.3, { y: 2.7, px: 1024 }); X.add(bd.g, -3.9, 0, -3.2); X.tag(bd.scr.mesh, "Жолоочийн туслах дэлгэц: циклийн хурд, тэсвэрийн зурвас ±2 км/ц, араа солих заалт, түлш");
  // BSFC гадаргуу: x — n (1 дм / 1000 мин⁻¹), z — M (урагш бага, хойш их), y — BSFC (хотгор = хэмнэлттэй муж)
  const MX = { x0: 2.0, z0: 1.85, zs: 3.6 / 210, y0: 0.62, ys: 1.8 / 290 };
  const mx = (n) => MX.x0 + (n - 800) / 1000, mz = (Mq) => MX.z0 - Mq * MX.zs, my = (b) => MX.y0 + (clamp(b, 230, 520) - 230) * MX.ys;
  const plin = X.box(5.8, MX.y0 - 0.02, 4.1, "#1e293b", { r: 0.6 }); X.add(plin, mx(3500), 0, 0);
  const [pcv, pc] = canvas(1024, 720); const ptex = ctex(pcv), pm = new T.MeshBasicMaterial({ map: ptex, toneMapped: false });
  const ptop = new T.Mesh(new T.PlaneGeometry(5.8, 4.1), pm); ptop.rotation.x = -Math.PI / 2; ptop.position.set(mx(3500), MX.y0 + 0.002, 0); X.g.add(ptop);
  (function drawPlinth() { const W = 1024, H = 720, sx = (n) => (mx(n) - (mx(3500) - 2.9)) / 5.8 * W, sz = (Mq) => (mz(Mq) + 2.05) / 4.1 * H;
    pc.fillStyle = "#0f172a"; pc.fillRect(0, 0, W, H); pc.strokeStyle = "#334155"; pc.lineWidth = 2;
    for (let n = 1000; n <= 6000; n += 500) { pc.beginPath(); pc.moveTo(sx(n), sz(0)); pc.lineTo(sx(n), sz(210)); pc.stroke(); if (n % 1000 === 0) txt(pc, String(n), sx(n), sz(0) + 24, { f: F(24, 800), c: "#e2e8f0", a: "center" }); }
    for (let Mq = 0; Mq <= 200; Mq += 25) { pc.beginPath(); pc.moveTo(sx(800), sz(Mq)); pc.lineTo(sx(6200), sz(Mq)); pc.stroke(); if (Mq % 50 === 0) txt(pc, String(Mq), sx(800) - 10, sz(Mq), { f: F(22, 800), c: "#e2e8f0", a: "right" }); }
    txt(pc, "n, мин⁻¹ →", sx(6000), sz(0) + 56, { f: F(24, 800), c: "#93c5fd", a: "right" }); txt(pc, "M, Н·м ↑", sx(800) - 10, sz(210) - 12, { f: F(22, 800), c: "#93c5fd", a: "right" });
    const c3 = [0, 0, 0]; for (let i = 0; i < 200; i++) { cmap(i / 199, c3); pc.fillStyle = `rgb(${c3[0] * 255 | 0},${c3[1] * 255 | 0},${c3[2] * 255 | 0})`; pc.fillRect(W - 60, 40 + (199 - i) * 2.6, 30, 3); }
    txt(pc, "230", W - 66, 40 + 199 * 2.6, { f: F(18, 700), c: "#e2e8f0", a: "right" }); txt(pc, "520+", W - 66, 44, { f: F(18, 700), c: "#e2e8f0", a: "right" }); txt(pc, "г/кВт·ц", W - 45, 590, { f: F(18, 700), c: "#e2e8f0", a: "center" });
    ptex.needsUpdate = true; })();
  const NX = 49, NY = 33, grid = new Float32Array(NX * NY), sg = new T.BufferGeometry(), spos = new Float32Array(NX * NY * 3), scol = new Float32Array(NX * NY * 3), c3 = [0, 0, 0];
  const nAt = (i) => 800 + i / (NX - 1) * 5400, uAt = (j) => 0.035 + j / (NY - 1) * 0.965;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const n = nAt(i), Mq = uAt(j) * Mwot(n), b = engPt(n, Mq, q).bsfc, k = j * NX + i; grid[k] = b;
    spos[k * 3] = mx(n); spos[k * 3 + 1] = my(b); spos[k * 3 + 2] = mz(Mq); cmap((clamp(b, 230, 520) - 230) / 290, c3); scol[k * 3] = s2l(c3[0]); scol[k * 3 + 1] = s2l(c3[1]); scol[k * 3 + 2] = s2l(c3[2]); }
  const sidx = []; for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i; sidx.push(a, a + NX, a + 1, a + 1, a + NX, a + NX + 1); }
  sg.setIndex(sidx); sg.setAttribute("position", new T.BufferAttribute(spos, 3)); sg.setAttribute("color", new T.BufferAttribute(scol, 3)); sg.computeVertexNormals();
  const smat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: T.DoubleSide, transparent: true, opacity: 0.93 }), surf = new T.Mesh(sg, smat); X.g.add(surf);
  X.tag(surf, "BSFC зураг g_e(n, M), г/кВт·ц — өндөр нь g_e (хотгор = хэмнэлттэй муж), дээд ирмэг — бүрэн ачааллын шугам");
  // тэнцүү BSFC-ийн изолинүүд (marching squares)
  const LV = [245, 250, 260, 275, 300, 340, 400, 480], seg = [];
  for (const lv of LV) for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
    const a = grid[j * NX + i], b = grid[j * NX + i + 1], c = grid[(j + 1) * NX + i + 1], d = grid[(j + 1) * NX + i], E = [];
    const ed = (v0, v1, x0, y0, x1, y1) => { if ((v0 < lv) !== (v1 < lv)) { const t = (lv - v0) / (v1 - v0); E.push(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t); } };
    ed(a, b, i, j, i + 1, j); ed(b, c, i + 1, j, i + 1, j + 1); ed(c, d, i + 1, j + 1, i, j + 1); ed(d, a, i, j + 1, i, j);
    for (let e = 0; e + 3 < E.length; e += 4) for (let h = 0; h < 2; h++) { const fi = E[e + h * 2], fj = E[e + h * 2 + 1], n = 800 + fi / (NX - 1) * 5400, u = 0.035 + fj / (NY - 1) * 0.965; seg.push(mx(n), my(lv) + 0.012, mz(u * Mwot(n))); }
  }
  const cg = new T.BufferGeometry(); cg.setAttribute("position", new T.Float32BufferAttribute(seg, 3)); const cmat = new T.LineBasicMaterial({ color: X.col("#0f172a"), transparent: true, opacity: 0.75 });
  const cont = new T.LineSegments(cg, cmat); X.g.add(cont);
  const wotP = []; for (let i = 0; i < NX; i++) { const k = (NY - 1) * NX + i; wotP.push(spos[k * 3], spos[k * 3 + 1] + 0.02, spos[k * 3 + 2]); }
  const wg = new T.BufferGeometry(); wg.setAttribute("position", new T.Float32BufferAttribute(wotP, 3)); const wmat = new T.LineBasicMaterial({ color: X.col("#f8fafc") }); X.g.add(new T.Line(wg, wmat));
  const oo = oolTab(), oP = []; for (let i = 0; i < oo.P.length; i++) oP.push(mx(oo.n[i]), my(oo.b[i]) + 0.03, mz(oo.M[i]));
  const og = new T.BufferGeometry(); og.setAttribute("position", new T.Float32BufferAttribute(oP, 3)); const omat = new T.LineDashedMaterial({ color: X.col("#f0abfc"), dashSize: 0.12, gapSize: 0.07 }); const ool = new T.Line(og, omat); ool.computeLineDistances(); X.g.add(ool);
  const ppos = new Float32Array(1800 * 3), pg = new T.BufferGeometry(); pg.setAttribute("position", new T.BufferAttribute(ppos, 3)); pg.setDrawRange(0, 0);
  const pmat = new T.PointsMaterial({ color: X.col("#ffffff"), size: low() ? 0.11 : 0.08, sizeAttenuation: true, transparent: true, opacity: 0.85, depthWrite: false }); const pts = new T.Points(pg, pmat); pts.renderOrder = 4; X.g.add(pts);
  const curM = new T.Mesh(new T.SphereGeometry(0.1, 16, 12), own(X, "#fde047", { e: "#facc15", ei: 1.2 })); X.g.add(curM); X.tag(curM, "Одоогийн ажлын цэг (n, M)");
  const lbOOL = X.label("OOL — оновчтой ажлын шугам", [mx(oo.n[10]), my(oo.b[10]) + 0.5, mz(oo.M[10])]); const lbCur = X.label("", curM, { cls: "big" });
  X.label("Бүрэн ачаалал (WOT)", [mx(4200), my(300) + 0.3, mz(205)]);
  let shownPts = 0;
  function syncPts() { if (!S) return; const n = Math.min(S.np, 1800); for (let k = shownPts; k < n; k++) { const nn = S.pts[k * 2], Mq = S.pts[k * 2 + 1]; engPt(nn, Math.max(Mq, 1), q); ppos[k * 3] = mx(nn); ppos[k * 3 + 1] = my(fin(q.bsfc, 520)) + 0.04; ppos[k * 3 + 2] = mz(Mq); }
    if (n !== shownPts) { pg.attributes.position.needsUpdate = true; pg.setDrawRange(0, n); shownPts = n; } }
  const rot = { w: 0, r: 0, f: 0 };
  function drawBoard() {
    if (!S) return; const cy = cyl.v, key = `${S.i}|${run}`; if (key === bdK) return; bdK = key;
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); txt(c, `Цикл: ${CYC[S.c.cyc]}`, 20, 28, { f: F(26, 800), c: "#e2e8f0" });
      const ph = cy.ph.filter((p) => p[0] <= S.t + 1e-6).pop(); txt(c, `Фаз: ${ph ? ph[1] : "—"} · t = ${nf(S.t, 0)} / ${nf(cy.T, 0)} с`, 20, 62, { f: F(22, 700), c: "#93c5fd" });
      const t0 = Math.max(0, S.t - 30), t1 = t0 + 60, tr = [], up = [], dn = []; for (let t = t0; t <= t1 && t <= cy.T; t += 1) { const v = cy.v[Math.round(t / CDT)]; tr.push([t, v]); up.push([t, v + 2]); dn.push([t, Math.max(0, v - 2)]); }
      gplot(c, 10, 84, 620, 420, [{ pts: up, c: "#f59e0b", w: 1.5, dash: [6, 5] }, { pts: dn, c: "#f59e0b", w: 1.5, dash: [6, 5] }, { pts: tr, c: "#38bdf8", w: 3 }, { pts: [[S.t, S.v * 3.6]], c: "#fde047", dots: 9, line: false }],
        { xr: [t0, t1], yr: [0, Math.max(60, Math.ceil(cy.vmax / 20) * 20 + 10)], xl: "t, с", yl: "v, км/ц", fs: 20, bg: "#111827", grid: "#1f2937", fg: "#cbd5e1", lines: [{ x: S.t, c: "#fde047" }] });
      const x0 = 660; c.fillStyle = "#111827"; rr(c, x0, 84, 344, 420, 14); c.fill();
      txt(c, `${nf(S.v * 3.6, 1)} км/ц`, x0 + 20, 120, { f: F(40, 800), c: "#7dffb2" }); txt(c, S.gear ? `Араа ${S.gear}` : "Араа N", x0 + 20, 172, { f: F(34, 800), c: "#fde047" });
      const hint = S.c.st === "opt" ? "BSFC-оновчтой" : "GSI: " + (S.gear && S.n > (S.c.st === "sport" ? 3800 : 2300) ? "↑ дээш" : S.gear > 1 && S.n < 1250 ? "↓ доош" : "—"); txt(c, hint, x0 + 190, 172, { f: F(22, 700), c: "#cbd5e1" });
      txt(c, `n = ${nf(S.n, 0)} мин⁻¹`, x0 + 20, 220, { f: F(26, 700), c: "#e2e8f0" }); txt(c, `M = ${nf(S.Me, 1)} Н·м`, x0 + 20, 256, { f: F(26, 700), c: "#e2e8f0" });
      txt(c, `g_e = ${Number.isFinite(S.bs) ? nf(S.bs, 0) : "—"} г/кВт·ц`, x0 + 20, 292, { f: F(26, 700), c: "#fca5a5" }); txt(c, `ṁ = ${nf(S.mf * 3.6 / EN.rf, 2)} л/ц${S.mf === 0 && S.v > 1 ? " (таслалт)" : ""}`, x0 + 20, 328, { f: F(24, 700), c: "#e2e8f0" });
      const km = S.dist / 1000; txt(c, `Зам ${nf(km, 2)} км`, x0 + 20, 372, { f: F(24, 700), c: "#cbd5e1" }); txt(c, `${km > 0.05 ? nf(S.fuel / EN.rf / 1000 / km * 100, 2) : "—"} л/100 км`, x0 + 20, 414, { f: F(34, 800), c: "#7dffb2" });
      txt(c, `Чадлын нөөц ${nf(S.res * 100, 0)} %`, x0 + 20, 460, { f: F(22, 700), c: S.res < 0.1 ? "#f87171" : "#cbd5e1" });
    });
  }
  function setChart() {
    const cv = P.cv || "map"; X.plotClear();
    if (cv === "map") { X.chartCfg({ x: "n, мин⁻¹", y: "M, Н·м", type: "scatter", fit: false, xr: [800, 6200], yr: [0, 220], lines: [], series: [{ n: "Ажлын цэг", c: "#2563eb" }, { n: "Бүрэн ачаалал", c: "#0f172a" }, { n: "OOL", c: "#c026d3" }] });
      const w = []; for (let n = 1000; n <= 6200; n += 100) w.push([n, +Mwot(n).toFixed(1)]); X.plotSet(1, w); const o = []; for (let i = 0; i < oo.P.length; i += 1) o.push([oo.n[i], +oo.M[i].toFixed(1)]); X.plotSet(2, o);
      if (S) { const a = []; const st = Math.max(1, Math.ceil(S.np / 560)); for (let k = 0; k < S.np; k += st) a.push([Math.round(S.pts[k * 2]), +S.pts[k * 2 + 1].toFixed(1)]); X.plotSet(0, a); } }
    else if (cv === "v") { const cy = cycleOf(cfg().cyc); X.chartCfg({ x: "t, с", y: "v, км/ц", type: "line", fit: false, xr: [0, cy.T], yr: null, lines: [], series: [{ n: "Циклийн хурд", c: "#0ea5e9" }, { n: "Гүйцэтгэсэн", c: "#e11d48" }] });
      const a = [], st = Math.max(1, Math.ceil(cy.v.length / 560)); for (let i = 0; i < cy.v.length; i += st) a.push([i * CDT, +cy.v[i].toFixed(1)]); X.plotSet(0, a); if (S) X.plotSet(1, a.filter((p) => p[0] <= S.t)); }
    else if (cv === "fuel") { X.chartCfg({ x: "t, с", y: "Түлш, мл", type: "line", fit: false, xr: null, yr: null, lines: [], series: [{ n: "Хуримтлагдсан түлш", c: "#ea580c" }] }); if (S) X.plotSet(0, S.fp.slice(-560)); }
    else { X.chartCfg({ x: "Энергийн урсгал", y: "кДж", type: "line", fit: false, series: [], xr: null, yr: null, lines: [] });
      if (S) { const k = (v) => +(v / 1000).toFixed(0); X.bars([["Түлш", k(S.Ef), "#0f172a"], ["Хөдөлг. алдагдал", k(S.Ef - S.We), "#ea580c"], ["Туслах", k(S.Eac), "#a16207"], ["Дамжуулга", k(S.Ed + S.Eslip), "#7c3aed"], ["Өнхрөлт", k(S.Er), "#16a34a"], ["Агаар", k(S.Ea), "#0891b2"], ["Тоормос", k(S.Eb), "#dc2626"], ["Мотор тоормос", k(S.Eeb), "#64748b"]]); } }
  }
  function finish() {
    run = false; X.act("run", { n: "Эхлүүлэх", icon: "play" }); const s = summary(S); runs.push(s); if (runs.length > 30) runs.shift();
    X.row([CYC[s.cyc].replace("WLTC: ", ""), STRAT[s.st].split(" ")[0].replace(":", ""), +s.i0.toFixed(2), s.m, +nf(s.l100, 2), +nf(s.co2, 0), +nf(s.bs, 0), +nf(s.eta, 1), +nf(s.low, 1), +nf(s.ool, 2)]);
    X.step(2); if (runs.length >= 2) X.step(3); setChart(); verdict();
  }
  function verdict() {
    if (!runs.length) return; const s = runs[runs.length - 1], same = runs.filter((r) => r.cyc === s.cyc), best = same.reduce((a, b) => (b.l100 < a.l100 ? b : a));
    let h = `<b>${CYC[s.cyc]}</b>, ${STRAT[s.st]}, i<sub>0</sub> = ${nf(s.i0, 2)}, m = ${s.m} кг, туслах ${nf(s.pa / 1000, 1)} кВт: зам ${nf(s.km, 2)} км → <b>${nf(s.l100, 2)} л/100 км</b>, CO₂ ≈ ${nf(s.co2, 0)} г/км; циклийн дундаж g<sub>e</sub> = ${nf(s.bs, 0)} г/кВт·ц (η<sub>e</sub> = ${nf(s.eta, 1)} %), чадлын нөөц &lt; 10 % хугацаа ${nf(s.low, 1)} %.`;
    h += ` Оновчтой шугамаар (CVT/гибрид маягаар) ажилласан бол ≈ <b>${nf(s.ool, 2)} л/100 км</b> (${nf((1 - s.ool / s.l100) * 100, 1)} % хэмнэлт боломжтой).`;
    if (s.short > 0.5) h += ` <b>Анхаар:</b> ${nf(s.short, 1)} с-ийн туршид хөдөлгүүрийн момент хүрэлцээгүй (цикл дагаж чадаагүй) — i<sub>0</sub> ихэсгэх эсвэл хожуу солих.`;
    if (same.length >= 2) { const worst = same.reduce((a, b) => (b.l100 > a.l100 ? b : a)); h += `<br>Энэ циклийн ${same.length} сорилоос хамгийн хэмнэлттэй: ${STRAT[best.st].split(":")[0]}, i<sub>0</sub> = ${nf(best.i0, 2)}, m = ${best.m} кг — ${nf(best.l100, 2)} л/100 км; хамгийн их: ${nf(worst.l100, 2)} (${nf((worst.l100 / best.l100 - 1) * 100, 1)} % их). Бага эргэлт, их моментод (хотгорт) ойр ажиллах тусам дроссель, үрэлтийн алдагдал багасна; харин нөөц багасч хурдатгал муудна.`; X.step(4); }
    X.result(h);
  }
  function resetRun() { S = fresh(); acc = 0; shownPts = 0; pg.setDrawRange(0, 0); bdK = ""; drawBoard(); setChart(); }

  const I = {
    title: "BSFC зураг дээрх жолоодлогын цикл: араа солих стратеги, гол дамжуулга, масс → л/100 км, оновчтой ажлын шугам, чадлын нөөц",
    goal: "Булт стенд дээрх седаныг WLTC 3-р ангиллын (хялбаршуулсан) циклээр «жолоодож», эсэргүүцлийн хүчний тэнцвэрээс хөдөлгүүрийн <b>ажлын цэг (n, M)</b>-ийг секунд бүрт олон <b>BSFC зураг</b> дээр байрлуулах; <b>араа солих стратеги</b>, <b>гол дамжуулгын харьцаа i<sub>0</sub></b>, <b>масс</b>, туслах ачааллыг өөрчилж <b>л/100 км, CO₂, циклийн дундаж g<sub>e</sub></b>, энергийн балансыг харьцуулах; <b>оновчтой ажлын шугам (OOL)</b>-тай харьцуулж хэмнэлтийн боломж ба <b>чадлын нөөц</b>-ийн хоорондын тэнцвэрийг дүгнэх.",
    kit: ["Нэг тэнхлэгийн булт стенд (хос булт Ø 440 мм, цахилгаан машинаар замын ачааллыг дуурайна)", "Сорилын машин: седан, 2.0 л бензин (115 кВт, 205 Н·м), 6 шатлалт MT, FWD", "Хурдыг дагадаг хөргөх сэнс", "CVS дээж авагч, уутны анализатор (CO₂ → түлшний зарцуулалт, нүүрстөрөгчийн баланс)", "Жолоочийн туслах дэлгэц (циклийн хурд, ±2 км/ц зурвас, GSI)", "Хөдөлгүүрийн BSFC зураг (стендийн өгөгдлийн параметрт загвар)"],
    theory: "<p><b>Хүчний тэнцвэр:</b> F<sub>k</sub> = m·g·f + ½ρC<sub>d</sub>A·v² + δ·m·a; δ = 1.04 + 0.0025·(i<sub>k</sub>·i<sub>0</sub>)² — эргэх массын коэффициент (Wong; i<sub>0</sub> ≈ 4 үед ≈ 1.04 + 0.04·i<sub>k</sub>²: 1-р араанд ≈ 1.6, шууд араанд ≈ 1.08). Хөдөлгүүрийн цэг: n = v·i<sub>k</sub>·i<sub>0</sub>·60/(2πr), M = F<sub>k</sub>·r/(i<sub>k</sub>·i<sub>0</sub>·η) + P<sub>туслах</sub>/ω. Удаашрахад n ≥ 1100 мин⁻¹ бол <b>түлш таслалт (DFCO)</b>, хөдөлгүүр M<sub>мот</sub>-оор тоормосолно; үлдсэн хэсэг нь тоормосонд дулаан болно.</p>" +
      "<p><b>BSFC зураг (параметрт загвар):</b> BMEP = 4πM/V<sub>h</sub>; FMEP = 0.75 + 0.12N + 0.035N² бар; дроссельдох алдагдал PMEP = 0.1 + 0.02N² + 0.95(1 − p<sub>k</sub>/p<sub>0</sub>) бар; IMEP = BMEP + FMEP + PMEP; η<sub>i</sub>(n, ачаалал) — бага эргэлтэд дулаан алдагдал, бага ачаалалд үлдэгдэл хий, их ачаалалд тогшилтын хоцрооо ба λ &lt; 1 баяжуулалт. g<sub>e</sub> = 3600/(η<sub>e</sub>·H<sub>u</sub>) г/кВт·ц, H<sub>u</sub> = 42.7 МДж/кг (N = n/1000; бүх коэффициент — сургалтын утга).</p>" +
      "<p><b>Цикл:</b> WLTC 3-р анги — 4 фаз (бага 589 с / 3.095 км / 56.5 км/ц, дунд 433 / 4.756 / 76.6, өндөр 455 / 7.162 / 97.4, маш өндөр 323 / 8.254 / 131.3); энд фаз бүрийн хугацаа, зам, дээд хурдыг хадгалсан <b>хялбаршуулсан</b> профиль (бодит секундын хүснэгт биш). Зарцуулалт Q = ṁ<sub>f</sub>/(ρ<sub>f</sub>·s)·100 л/100 км, CO₂ ≈ 2.37 кг/л · Q (сургалтын утга).</p>" +
      "<p><b>Оновчтой ажлын шугам (OOL):</b> чадал P бүрт g<sub>e</sub> хамгийн бага байх (n, M) цэгүүд — их момент, бага эргэлт. Механик хайрцаг араа бүрт зөвхөн нэг n өгдөг тул эрт дээш солих, их i<sub>0</sub>-ээс зайлсхийх нь OOL-д ойртуулна, харин <b>чадлын нөөц</b> (1 − P/P<sub>WOT</sub>(n)) багасна. Хялбаршуулсан WLTP-ийн араа солих зарчим (UN GTR 15 Хавсралт 2): n ≥ n<sub>min</sub>, хэрэгцээт чадал ≤ боломжит чадлын хувь.</p>",
    safety: "Булт стенд дээр машиныг хойд тэнхлэгээр оосорлон бэхэлж, булт эргэж байх үед машины урд, буланд хүн байхгүй. Хөргөх сэнсний хаалт, яндангийн хийг CVS-ээр соруулах (CO хордлого), галын хор бэлэн. Удаан туршилтад дугуйн температур, хөдөлгүүрийн тос, хөргөлтийн шингэнийг хянана; яаралтай зогсоох товч жолоочийн хүрээнд.",
    steps: ["Цикл, массыг сонгож BSFC зураг, бүрэн ачааллын шугам, OOL-той танилцана", "Циклийг ажиллуулж ажлын цэгүүд зураг дээр хаана тархаж байгааг ажиглана", "Үр дүнг (л/100 км, g_e дундаж, η_e, нөөц) хүснэгтэд бүртгэнэ", "Араа солих стратегийг өөрчилж дахин хийнэ", "i₀, масс, туслах ачааллыг өөрчилж нөлөөг харьцуулж дүгнэнэ"],
    params: [
      { k: "cyc", n: "Жолоодлогын цикл", opts: Object.entries(CYC), v: "p0" },
      { k: "st", n: "Араа солих стратеги", opts: Object.entries(STRAT), v: "norm" },
      { k: "i0", n: "Гол дамжуулга i₀", min: 3.0, max: 5.0, step: 0.05, v: 4.06 },
      { k: "m", n: "Сорилын масс (сургалтын)", u: "кг", min: 1000, max: 2300, step: 50, v: 1400 },
      { k: "pa", n: "Туслах ачаалал (генератор, агааржуулагч)", u: "кВт", min: 0.2, max: 2.0, step: 0.1, v: 0.4 },
      { k: "spd", n: "Симуляцийн хурд", u: "×", min: 5, max: 120, step: 5, v: 40 },
      { k: "cv", n: "График", opts: [["map", "Ажлын цэгүүд n–M (WOT, OOL)"], ["v", "Циклийн хурд v(t)"], ["fuel", "Хуримтлагдсан түлш"], ["e", "Энергийн баланс (кДж)"]], v: "map" },
    ],
    actions: [{ k: "run", n: "Эхлүүлэх", pri: true, icon: "play" }, { k: "fast", n: "Циклийг шууд тооцох", icon: "rec" }, { k: "chk", n: "Дүгнэх", icon: "check" }],
    chart: { x: "n, мин⁻¹", y: "M, Н·м", type: "scatter", series: [{ n: "Ажлын цэг" }, { n: "Бүрэн ачаалал" }, { n: "OOL" }] },
    cols: ["Цикл", "Стратеги", "i₀", "m, кг", "л/100 км", "CO₂, г/км", "g_e, г/кВт·ц", "η_e, %", "нөөц<10 %, %", "OOL, л/100 км"],
    view: { pos: [-0.6, 10.8, 15.8], target: [0.4, 0.9, -0.4] },
    reset() { run = false; X.act("run", { n: "Эхлүүлэх", icon: "play" }); resetRun(); X.result(null); },
    onParam(k) {
      if (["cyc", "st", "i0", "m", "pa"].includes(k)) { if (run || (S && S.i > 0 && !S.done)) X.note("Тохиргоо өөрчлөгдсөн — циклийг эхнээс нь эхлүүлнэ"); run = false; X.act("run", { n: "Эхлүүлэх", icon: "play" }); resetRun(); X.step(0); }
      else if (k === "cv") setChart();
    },
    onAction(k) {
      if (k === "run") { if (!S || S.done) resetRun(); run = !run; X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", icon: run ? "pause" : "play" }); if (run) X.step(1); }
      else if (k === "fast") { if (!S || S.done) resetRun(); run = false; let g2 = 0; while (!S.done && g2++ < 20000) step(S); syncPts(); drawBoard(); finish(); }
      else if (k === "chk") { if (!runs.length) { X.note("Эхлээд дор хаяж нэг циклийг бүрэн гүйцээнэ үү", true); return; } verdict(); }
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05);
      if (run && S && !S.done) { acc += st * num(P.spd, 5, 120, 40); let k = 0; while (acc >= CDT && !S.done && k++ < 400) { step(S); acc -= CDT; } if (S.done) { syncPts(); finish(); } }
      const v = S ? S.v : 0; rot.w += v / VEH.r * st * 0.6; rot.r += v / rR * K * 0.1 * st * 0.6; rot.f += (2 + v * 1.2) * st;
      car.wheels.forEach((w) => { if (w.k[0] === "f") w.spin.rotation.z = -rot.w; }); rolls.forEach((m) => (m.rotation.z = rot.r)); blades.rotation.x = rot.f;
      if (S) { curM.position.set(mx(S.n), my(Number.isFinite(S.bs) ? S.bs : 520) + 0.08, mz(Math.max(0, S.Me))); curM.visible = S.v > 0.3 || S.i > 0; }
      if (I._g(dt)) { syncPts(); drawBoard(); if (S) setL(lbCur, `${S.gear ? S.gear + "-р араа" : "N"} · ${nf(S.n, 0)} мин⁻¹ · ${nf(S.Me, 0)} Н·м`); if (run && P.cv === "map" && S) { const k2 = S.np - 1; if (k2 >= 0 && k2 % 3 === 0) X.plot(0, Math.round(S.pts[k2 * 2]), +S.pts[k2 * 2 + 1].toFixed(1)); } if (run && P.cv === "v" && S) X.plot(1, +S.t.toFixed(1), +(S.v * 3.6).toFixed(1)); }
    },
    _g: gate(8),
    read() {
      if (!S) return []; const km = S.dist / 1000, Pe = Math.max(0, S.Me) * S.n * TAU / 60000;
      return [["Цикл t", `${nf(S.t, 0)} / ${nf(cyl.v.T, 0)}`, "с"], ["v / a", `${nf(S.v * 3.6, 1)} / ${nf(S.a, 2)}`, "км/ц / м/с²"], ["Араа", S.gear ? String(S.gear) : "N"], ["n / M", `${nf(S.n, 0)} / ${nf(S.Me, 1)}`, "мин⁻¹ / Н·м"],
        ["P_e", nf(Pe, 1), "кВт"], ["g_e", Number.isFinite(S.bs) ? nf(S.bs, 0) : "—", "г/кВт·ц"], ["Чадлын нөөц", nf(S.res * 100, 0), "%"], ["Түлш / зам", `${nf(S.fuel / EN.rf, 0)} мл / ${nf(km, 2)} км`], ["Зарцуулалт", km > 0.05 ? nf(S.fuel / EN.rf / 1000 / km * 100, 2) : "—", "л/100 км"]];
    },
    busy: () => run,
    snap: () => ({ runs: runs.map((r) => [r.cyc, r.st, r.i0, r.m, r.pa, +fin(r.l100).toFixed(3), +fin(r.co2).toFixed(1), +fin(r.bs).toFixed(1), +fin(r.eta).toFixed(2), +fin(r.low).toFixed(2), +fin(r.ool).toFixed(3), +fin(r.km).toFixed(3), +fin(r.short).toFixed(1)]) }),
    load(s) {
      if (!s) return; run = false; X.act("run", { n: "Эхлүүлэх", icon: "play" }); runs = [];
      if (Array.isArray(s.runs)) for (const a of s.runs.slice(-30)) { if (!Array.isArray(a) || a.length < 13) continue; const v = a.map((x) => +x || 0);
        runs.push({ cyc: pickOf(CYC, a[0], "wltc"), st: pickOf(STRAT, a[1], "norm"), i0: clamp(v[2], 3, 5), m: clamp(v[3], 1000, 2300), pa: clamp(v[4], 0, 2000), l100: clamp(v[5], 0, 60), co2: clamp(v[6], 0, 2000), bs: clamp(v[7], 0, 2000), eta: clamp(v[8], 0, 60), low: clamp(v[9], 0, 100), ool: clamp(v[10], 0, 60), km: clamp(v[11], 0, 50), short: clamp(v[12], 0, 3600) }); }
      resetRun(); if (runs.length) verdict();
    },
    dispose() { disposeCar(car); [sg, cg, wg, og, pg].forEach((g) => g.dispose()); [smat, cmat, wmat, omat, pmat, pm].forEach((m) => m.dispose()); ptex.dispose(); },
  };
  return I;
};

/* ======================= start — стартер, аккумулятор, гал асаах ороомог, оч ======================= */
const BAT = { b45: { n: "45 А·ц / 400 А (EN)", C: 45, cca: 400 }, b60: { n: "60 А·ц / 540 А (EN)", C: 60, cca: 540 }, b74: { n: "74 А·ц / 680 А (EN)", C: 74, cca: 680 }, b95: { n: "95 А·ц / 800 А (EN)", C: 95, cca: 800 } };
// SAE J300: хүйтэн эргүүлэлтийн зуурамтгай чанарын хязгаар (CCS, мПа·с) ба сорилын T; ln μ ≈ шугаман T-д (β = 0.08 1/K, сургалтын)
const OIL = { w0: { n: "0W-30", mu: 6200, t: -35 }, w5: { n: "5W-30", mu: 6600, t: -30 }, w10: { n: "10W-40", mu: 7000, t: -25 }, w15: { n: "15W-40", mu: 7000, t: -20 }, w20: { n: "20W-50", mu: 9500, t: -15 } };
const BCI = [[21, 9.6], [16, 9.5], [10, 9.4], [4, 9.3], [-1, 9.1], [-7, 8.9], [-12, 8.7], [-18, 8.5]]; // BCI ачааллын сорилын доод хүчдэл (T, °C)
const bciMin = (Tc) => { if (Tc >= 21) return 9.6; for (let i = 1; i < BCI.length; i++) if (Tc >= BCI[i][0]) return lerp(BCI[i][1], BCI[i - 1][1], (Tc - BCI[i][0]) / (BCI[i - 1][0] - BCI[i][0])); return 8.5; };
const ST = { K: 0.0425, Is: 250, Rm: 0.012, Ub: 1.0, i: 25, eta: 0.8, J: 0.30 };   // стартер: M = K·I²/(I + I_s), E = K·I/(I + I_s)·ω (цуваа өдөөлт, ханалт)
const IG = { L1: 2.5e-3, R1: 0.55, Rd: 0.15, Us: 1.0, Ilim: 8.0, N: 80, eta: 0.65, C2: 80e-12, eps: 10.5 };
// Пашений хууль: V_b = k·B·pd/(ln(A·pd) − ln ln(1 + 1/γ)), pd — Торр·см (нягтын засвар 293/T), A = 15, B = 365 (агаар), γ = 0.01, k = 0.75 (электродын хэлбэр, сургалтын)
function paschen(pBar, dMm, TK) { const pd = Math.max(2, pBar * 750 * dMm * 0.1 * 293 / TK); return 0.75 * 365 * pd / Math.max(0.3, Math.log(15 * pd) - 1.529) / 1000; } // кВ
// цилиндрт оч өгөх мөчийн p, T: политроп шахалт (n = 1.3), ε = 10.5, λ = 0.3
function cylPT(pk, adv) { const a = adv * D2R, s = 1 - Math.cos(a) + (1 - Math.sqrt(1 - 0.09 * Math.sin(a) ** 2)) / 0.3, vr = 1 + (IG.eps - 1) / 2 * s, r = IG.eps / vr; return { p: pk * r ** 1.3, T: 330 * r ** 0.3 }; }
const COND = { cham: "Даралтат камер (агаар, 20 °C)", crank: "Хөдөлгүүрт: эргүүлэх үе (шахалт)", idle: "Хөдөлгүүрт: сул ажиллагаа (p_k ≈ 0.35 бар)", wot: "Хөдөлгүүрт: бүрэн ачаалал (p_k ≈ 1 бар)" };
const SUPPLY = { ocv: "Аккумулятор (тайван, OCV)", crank: "Эргүүлэх үеийн хамгийн бага U_бат", gen: "Генератортой ажиллагаа 14.0 В (өгөгдсөн)" };

M.start = (X) => {
  const P = X.p; let seed = newSeed(), rn = rng(seed), sp = rng(seed ^ 0x5bd1);
  const C = { cr: false, t: 0, w: 0, th: 0, I: 0, U: 12.6, Ust: 12, on: false, ok: 0, Imax: 0, Umin: 99, nSum: 0, nN: 0, why: "", tr: [], heat: 0, eng: 0, lastCr: 0 };
  let bci = null, lastFire = null, fires = [], crRecs = [], dirty = true, flash = 0, pin = 0, pinT = 0;
  const cfg = () => {
    const b = BAT[pickOf(BAT, P.bat, "b60")], Tc = num(P.T, -40, 40, 20), soc = num(P.soc, 10, 100, 100) / 100, aged = !!P.aged, oil = OIL[pickOf(OIL, P.oil, "w5")], A = num(P.cab, 10, 70, 25);
    const R18 = 4.2 / b.cca * (aged ? 2.2 : 1), Ri = R18 * Math.exp(0.0161 * (-18 - Tc)) * (1 + 1.2 * (1 - soc) ** 2), ocv = 11.85 + 0.85 * soc;
    const rhoCu = 1.72e-8 * (1 + 0.00393 * (Tc - 20)), Rc = rhoCu * 2.3 / (A * 1e-6) + 4 * 0.00015 + (P.corr ? 0.006 : 0);
    const mu = oil.mu * Math.exp(-0.08 * (Tc - oil.t));
    return { b, Tc, soc, aged, oil, A, Ri, ocv, Rc, mu, R: Ri + Rc + ST.Rm, nmin: 60 + 1.0 * Math.max(0, -Tc) };
  };
  let Q = cfg();
  // хөдөлгүүрийн эсэргүүцэх момент (эргүүлэх үе): үрэлт (тосны μ), хурдны гишүүн, шахалтын импульс (2 удаа / эргэлт)
  const Meng = (w, th) => { const n = w * 60 / TAU; return (14 + 32 * (Q.mu / 1000) ** 0.65) * (w < 0.5 ? 1.25 : 1) + 0.03 * n + 35 * (0.15 + Math.sin(2 * th)); };
  // стартерын гүйдэл I(ω_м): R·I² − (U' − R·I_s − K·ω)·I − U'·I_s = 0
  const Ist = (wm) => { const Up = Q.ocv - ST.Ub, b = Up - Q.R * ST.Is - ST.K * wm; return (b + Math.sqrt(b * b + 4 * Q.R * Up * ST.Is)) / (2 * Q.R); };
  // гал асаах ороомог: i(t) = (U − U_s)/R·(1 − e^(−tR/L)), хязгаар I_lim
  const coilI = (U, td) => { const R = IG.R1 + IG.Rd, iinf = Math.max(0, U - IG.Us) / R; return Math.min(IG.Ilim, iinf * (1 - Math.exp(-td * R / IG.L1))); };
  const Vav = (ip) => ip * Math.sqrt(IG.eta * IG.L1 / IG.C2) / 1000; // кВ
  function supplyU() { const s = pickOf(SUPPLY, P.sup, "ocv"); if (s === "gen") return 14.0; if (s === "crank") return C.Umin < 99 ? C.Umin : Q.ocv - Q.Ri * Ist(0) * 0.45; return Q.ocv; }
  function reqCond() { const c = pickOf(COND, P.cond, "cham"), d = num(P.gap, 0.4, 1.8, 1.0);
    if (c === "cham") { const p = num(P.pch, 1, 16, 1); return { p, T: 293, Vb: paschen(p, d, 293) }; }
    if (c === "crank") { const T = (Q.Tc + 273) * IG.eps ** 0.25, p = 12; return { p, T, Vb: paschen(p, d, T) }; }
    const r = cylPT(c === "idle" ? 0.35 : 1.0, num(P.adv, 0, 45, 15)); return { p: r.p, T: r.T, Vb: paschen(r.p, d, r.T) }; }
  // нэг оч: хоёрдогч хүчдэлийн долгион (мс), очийн хугацаа, энерги
  function fire(silent) {
    const U = supplyU(), td = num(P.dw, 0.5, 6, 3) / 1000, ip = coilI(U, td), E = 0.5 * IG.L1 * ip * ip, Va = Vav(ip), rq = reqCond(), d = num(P.gap, 0.4, 1.8, 1.0);
    const Vb = rq.Vb * (1 + 0.03 * rn.g()), ok = Vb < Va, peq = rq.p * 293 / rq.T, Vburn = 0.45 + 0.4 * d * Math.sqrt(peq), Erem = Math.max(0, IG.eta * E - 0.5 * IG.C2 * (Vb * 1e3) ** 2), i2 = ip * Math.sqrt(IG.eta) / IG.N;
    const ts = ok ? 2 * Erem / (Vburn * 1e3 * i2) * 1000 : 0, w2 = 1 / Math.sqrt(IG.N * IG.N * IG.L1 * IG.C2), wave = [], prim = [];
    const t0 = td * 1000, tt = (ms) => +ms.toFixed(4);
    for (let t = 0; t <= t0; t += t0 / 60) { wave.push([tt(t), +(-0.9 * Math.exp(-t / 0.08) + 0.05 * Math.sin(t * 30) * Math.exp(-t / 0.4)).toFixed(3)]); prim.push([tt(t), +coilI(U, t / 1000).toFixed(3)]); }
    let tb = Math.PI / 2 / w2 * 1000; if (ok) tb = Math.asin(clamp(Vb / Va, 0, 1)) / w2 * 1000;
    for (let k = 1; k <= 12; k++) { const t = tb * k / 12; wave.push([tt(t0 + t), +(Va * Math.sin(w2 * t / 1000)).toFixed(3)]); }
    let te = t0 + tb;
    if (ok) { wave.push([tt(te + 0.005), +(Vburn * 1.6).toFixed(3)]); for (let k = 0; k <= 24; k++) { const t = te + 0.01 + ts * k / 24; wave.push([tt(t), +(Vburn * (1 + 0.25 * k / 24) + 0.08 * Math.sin(k * 2.3)).toFixed(3)]); } te += 0.01 + ts;
      const Ar = 1.4 + 0.25 * Math.min(4, Erem * 1000 / 20); for (let k = 0; k <= 60; k++) { const t = k * 0.04; wave.push([tt(te + t), +(Ar * Math.exp(-t / 0.55) * Math.sin(TAU * 3.2 * t)).toFixed(3)]); } te += 2.4; }
    else { for (let k = 0; k <= 70; k++) { const t = k * 0.03; wave.push([tt(te + t), +(Va * Math.exp(-t / 0.6) * Math.cos(w2 * t / 1000)).toFixed(3)]); } te += 2.1; }
    for (let t = 0; t <= 0.3; t += 0.05) prim.push([tt(t0 + t), +(ip * Math.exp(-t / 0.02)).toFixed(3)]);
    lastFire = { U, td: td * 1000, ip, E: E * 1000, Va, Vb, ok, ts, Er: Erem * 1000, Vburn, p: rq.p, T: rq.T, d, wave, prim, cond: pickOf(COND, P.cond, "cham"), adv: num(P.adv, 0, 45, 15) };
    fires.push({ p: rq.p, Vb, ok }); if (fires.length > 60) fires.shift();
    if (silent) { regenSpark(); return; }
    X.row(["Оч", nf(Q.Tc, 0), nf(Q.soc * 100, 0), nf(U, 2), nf(ip, 2), `dwell ${nf(td * 1000, 1)} мс`, `${nf(Vb, 1)} / ${nf(Va, 1)}`, ok ? `${nf(ts, 2)} мс / ${nf(Erem * 1000, 1)} мДж` : "—", ok ? (Va / Vb < 1.2 ? "оч ✓ (нөөц бага)" : "оч ✓") : "ОЧ ҮГҮЙ — тасалдал"]);
    flash = ok ? 0.7 : 0; regenSpark(); dirty = true; setChart(); X.step(3); if (!ok) X.note(`Хүчдэлийн нөөц хүрэлцсэнгүй: V_b ≈ ${nf(Vb, 1)} кВ > V_нөөц ${nf(Va, 1)} кВ — оч үсрэхгүй`, true);
  }
  function crankStep(dt) {
    const wm = C.w * ST.i, I = Ist(wm), Mm = ST.K * I * I / (I + ST.Is), Me = Meng(C.w, C.th), net = Mm * ST.i * ST.eta - Me;
    C.w = Math.max(0, C.w + (C.w < 0.05 && net < 0 ? 0 : net / ST.J * dt)); C.th += C.w * dt; C.I = I; C.U = Q.ocv - I * Q.Ri; C.t += dt;
    C.Imax = Math.max(C.Imax, I); if (C.t > 0.15) { C.Umin = Math.min(C.Umin, C.U); C.nSum += C.w * 60 / TAU; C.nN++; }
    C.heat += I * I * ST.Rm * dt;
  }
  function crankEval() { // асах нөхцөл: эргэлт, хүчдэл (ECU, форсунк), очийн хүчдэлийн нөөц
    const n = C.w * 60 / TAU, U = C.U, ip = coilI(U, num(P.dw, 0.5, 6, 3) / 1000), Va = Vav(ip), T = (Q.Tc + 273) * IG.eps ** 0.25, Vb = paschen(12, num(P.gap, 0.4, 1.8, 1.0), T);
    const why = n < Q.nmin ? `эргэлт бага (${nf(n, 0)} < ${nf(Q.nmin, 0)} мин⁻¹)` : U < 8.0 ? `хүчдэл бага (${nf(U, 2)} В < 8.0 В — ECU, форсунк)` : Va < Vb * 1.05 ? `очийн хүчдэл хүрэлцэхгүй (${nf(Va, 1)} < ${nf(Vb, 1)} кВ)` : ""; return why;
  }
  function crankEnd(started) {
    if (C.t < 0.05) return; const nAvg = C.nN ? C.nSum / C.nN : 0;
    crRecs.push({ Tc: Q.Tc, soc: Q.soc, Imax: C.Imax, Umin: C.Umin, n: nAvg, t: C.t, ok: started }); if (crRecs.length > 40) crRecs.shift();
    X.row(["Асаалт", nf(Q.Tc, 0), nf(Q.soc * 100, 0), nf(C.Umin, 2), `${nf(C.Imax, 0)} (оргил)`, `${nf(nAvg, 0)} мин⁻¹, ${nf(C.t, 1)} с`, "—", "—", started ? `асав ✓ (${nf(C.t, 1)} с)` : `асаагүй: ${C.why || "хугацаа богино"}`]);
    X.step(1); dirty = true; verdict();
  }

  /* ---- 3D: хүйтний камер (аккумулятор, кабель, стартер, нисдэг дугуй), гал асаах стенд (ороомог, даралтат камер, осциллограф) ---- */
  const chamb = X.box(7.4, 4.2, 5.4, own(X, "#bae6fd", { op: 0.08, side: 1 })); X.add(chamb, -4.0, 0, 0); X.tag(chamb, "Хүйтний камер −40…+40 °C (аккумулятор, хөдөлгүүр 24 ц тогтоосон)");
  const frame = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(7.4, 4.2, 5.4)), new T.LineBasicMaterial({ color: X.col("#64748b") })); frame.position.set(-4.0, 2.1, 0); X.g.add(frame);
  const batG = new T.Group(); X.add(batG, -6.0, 0, 0.9); const batB = X.rbox(1.2, 0.85, 0.72, 0.05, "#1f2937", { r: 0.6 }); batG.add(batB); X.tag(batB, "Хар тугалган хүчлийн аккумулятор 12 В (EN 50342-1)");
  const tP = X.cyl(0.07, 0.08, 0.12, "#b91c1c", { m: 0.5 }); tP.position.set(0.38, 0.85, 0.1); batG.add(tP); const tN = X.cyl(0.07, 0.08, 0.12, "#111827", { m: 0.5 }); tN.position.set(-0.38, 0.85, 0.1); batG.add(tN);
  const [bcv, bcx] = canvas(256, 128), btex = ctex(bcv), bmat = new T.MeshBasicMaterial({ map: btex, toneMapped: false }), blab = new T.Mesh(new T.PlaneGeometry(0.9, 0.45), bmat); blab.position.set(0, 0.45, 0.365); batG.add(blab);
  function batLabel() { bcx.fillStyle = "#f8fafc"; bcx.fillRect(0, 0, 256, 128); txt(bcx, "12 В", 128, 30, { f: F(30, 800), a: "center" }); txt(bcx, Q.b.n, 128, 78, { f: F(20, 700), a: "center", c: "#334155" }); txt(bcx, Q.aged ? "хуучирсан" : "шинэ", 128, 110, { f: F(18, 700), a: "center", c: Q.aged ? "#b91c1c" : "#15803d" }); btex.needsUpdate = true; }
  const eng = X.rbox(2.6, 2.1, 1.8, 0.08, "#64748b", { m: 0.4, r: 0.5 }); X.add(eng, -2.9, 0.1, -1.0); X.tag(eng, "Хөдөлгүүр 2.0 л (ε = 10.5): тосны зуурамтгай чанар эргүүлэх моментыг тодорхойлно");
  const fly = new T.Group(); fly.position.set(-1.45, 1.15, -1.0); X.g.add(fly); const fdisk = cylA(X, 0.92, 0.12, X.mat("#9ca3af", { m: 0.8, r: 0.35 }), "x", 40); fly.add(fdisk);
  const teeth = new T.InstancedMesh(new T.BoxGeometry(0.12, 0.08, 0.06), X.mat("#cbd5e1", { m: 0.85, r: 0.3 }), 60), m4 = new T.Matrix4(), qt = new T.Quaternion(), e3 = new T.Euler(), v3 = new T.Vector3(), s3 = new T.Vector3(1, 1, 1);
  for (let i = 0; i < 60; i++) { const a = i * TAU / 60; e3.set(a, 0, 0); qt.setFromEuler(e3); v3.set(0, Math.cos(a) * 0.95, Math.sin(a) * 0.95); m4.compose(v3, qt, s3); teeth.setMatrixAt(i, m4); } fly.add(teeth); X.tag(fdisk, "Нисдэг дугуйн титэм араа (z = 121)");
  const mark = boxC(X, 0.13, 0.3, 0.05, X.mat("#facc15")); mark.position.set(0.02, 0.6, 0); fly.add(mark);
  const stG = new T.Group(); const pa = -Math.PI / 4, pr = 0.95 + 0.13; stG.position.set(-1.45, 1.15 + Math.sin(pa) * pr, -1.0 - Math.cos(pa) * pr * -1); X.g.add(stG);
  const stB = cylA(X, 0.3, 1.1, X.mat("#374151", { m: 0.6, r: 0.4 }), "x", 24); stB.position.x = -0.85; stG.add(stB); X.tag(stB, "Стартер: цуваа өдөөлттэй тогтмол гүйдлийн мотор + гаригийн бууруулагч (i = 25)");
  const sol = cylA(X, 0.15, 0.7, X.mat("#9ca3af", { m: 0.7 }), "x", 18); sol.position.set(-0.75, 0.42, 0); stG.add(sol); X.tag(sol, "Татах реле (соленоид): шүдлэгийг түлхэж, гол контактыг хаана");
  const pinG = new T.Group(); pinG.position.x = -0.05; stG.add(pinG); const pinion = cylA(X, 0.12, 0.14, X.mat("#e5e7eb", { m: 0.85, r: 0.3 }), "x", 11); pinG.add(pinion); X.tag(pinion, "Шүдлэг z = 11 (давж гүйх муфттай)");
  const cabs = []; function buildCables() { cabs.forEach((c) => kill(c)); cabs.length = 0; const r = 0.022 + Math.sqrt(Q.A) * 0.009;
    const pA = [batG.position.x + 0.38, 0.97, batG.position.z + 0.1], pB = [stG.position.x - 0.75, stG.position.y + 0.58, stG.position.z];
    cabs.push(X.tube([pA, [pA[0] + 0.4, 1.5, pA[2] - 0.2], [-3.4, 0.4, 0.4], [pB[0] - 0.2, pB[1] + 0.25, pB[2] + 0.1], pB], r, P.corr ? "#7c2d12" : "#dc2626", { r: 0.45 }));
    const nA = [batG.position.x - 0.38, 0.97, batG.position.z + 0.1]; cabs.push(X.tube([nA, [nA[0] - 0.2, 1.4, nA[2]], [-5.0, 0.3, 0.0], [-4.2, 0.6, -0.4]], r, "#111827", { r: 0.45 }));
    cabs.forEach((c) => { X.g.add(c); X.tag(c, `Кабель ${Q.A} мм² (Cu), R_нийт ≈ ${nf(Q.Rc * 1000, 2)} мОм${P.corr ? " — клемм исэлдсэн (+6 мОм)" : ""}`); }); }
  const clampM = X.cyl(0.16, 0.16, 0.14, "#f59e0b", { r: 0.5 }); clampM.rotation.z = Math.PI / 2; X.add(clampM, -4.6, 0.62, 0.5); X.tag(clampM, "Индукцийн гүйдлийн хавчаар (DC, 0–1000 А)");
  const dI = X.screen(1.2, 0.5, { px: 256, bg: "#0b1a12" }); X.add(dI.mesh, -4.6, 2.9, 2.71); X.tag(dI.mesh, "Гүйдэл ба хүчдэлийн заалт (хавчаар + вольтметр аккумуляторын клеммд)");
  const dT = X.screen(1.1, 0.42, { px: 256, bg: "#0b1220", fg: "#7dd3fc" }); X.add(dT.mesh, -5.9, 3.6, 2.71); X.tag(dT.mesh, "Камерын температур");
  const snowN = low() ? 160 : 360, sPos = new Float32Array(snowN * 3), sg = new T.BufferGeometry(); for (let i = 0; i < snowN; i++) { sPos[i * 3] = -7.6 + rn() * 7.2; sPos[i * 3 + 1] = rn() * 4.1; sPos[i * 3 + 2] = -2.6 + rn() * 5.2; }
  sg.setAttribute("position", new T.BufferAttribute(sPos, 3)); const smat = new T.PointsMaterial({ color: X.col("#e0f2fe"), size: 0.06, transparent: true, opacity: 0.8, depthWrite: false }); const snow = new T.Points(sg, smat); X.g.add(snow);
  // гал асаах стенд
  const coil = X.rbox(0.5, 1.2, 0.5, 0.06, "#111827", { r: 0.4 }); X.add(coil, 1.6, 0, 0.8); X.tag(coil, "Гал асаах ороомог: L₁ = 2.5 мГн, R₁ = 0.55 Ом, w₂/w₁ = 80, гүйдлийн хязгаар 8 А (сургалтын)");
  X.g.add(X.tube([[1.6, 1.2, 0.8], [2.2, 2.0, 0.8], [3.4, 2.6, 0.6], [4.2, 2.45, 0.6]], 0.04, "#7c3aed"));
  const chG = new T.Group(); X.add(chG, 4.2, 0, 0.6); chG.add(X.cyl(0.62, 0.66, 0.25, "#475569", { m: 0.6 }));
  const cg2 = X.cyl(0.52, 0.52, 1.5, own(X, "#e0f2fe", { op: 0.22, side: 1 }), { open: true, seg: 32 }); cg2.position.y = 0.25; chG.add(cg2); const cap = X.cyl(0.62, 0.62, 0.25, "#475569", { m: 0.6 }); cap.position.y = 1.75; chG.add(cap);
  X.tag(cg2, "Даралтат камер (оч шалгах): агаар 1–16 бар, шилэн цонх");
  const plug = X.cyl(0.07, 0.07, 0.55, "#e5e7eb", { r: 0.3 }); plug.position.y = 1.85; chG.add(plug); const hexN = X.cyl(0.11, 0.11, 0.12, "#9ca3af", { m: 0.8, seg: 6 }); hexN.position.y = 1.72; chG.add(hexN);
  const elC = X.cyl(0.025, 0.025, 0.55, "#d1d5db", { m: 0.9 }); elC.position.y = 1.2; chG.add(elC); const elG = boxC(X, 0.05, 0.05, 0.28, X.mat("#9ca3af", { m: 0.9 })); chG.add(elG); X.tag(elC, "Лааны төв ба газардуулгын электрод (завсар d)");
  function placeGap() { const d = num(P.gap, 0.4, 1.8, 1.0) * 0.12; elG.position.set(0, 1.2 - d - 0.025, 0.1); return d; }
  const NS = 18, spPos = new Float32Array(NS * 3), spg = new T.BufferGeometry(); spg.setAttribute("position", new T.BufferAttribute(spPos, 3));
  const spm = new T.LineBasicMaterial({ color: X.col("#c4b5fd"), transparent: true, opacity: 1, toneMapped: false }); const spark = new T.Line(spg, spm); chG.add(spark); spark.visible = false;
  const [gcv, gcx] = canvas(64, 64); const gr = gcx.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(196,181,253,0.8)"); gr.addColorStop(1, "rgba(124,58,237,0)"); gcx.fillStyle = gr; gcx.fillRect(0, 0, 64, 64);
  const gtex = ctex(gcv), glm = new T.SpriteMaterial({ map: gtex, blending: T.AdditiveBlending, depthWrite: false, transparent: true }), glow = new T.Sprite(glm); glow.position.set(0, 1.12, 0.05); glow.scale.setScalar(0.5); chG.add(glow); glow.visible = false;
  function regenSpark() { const d = placeGap(), y0 = 1.2 - 0.0, y1 = 1.2 - d; for (let i = 0; i < NS; i++) { const u = i / (NS - 1), j = i === 0 || i === NS - 1 ? 0 : 1; spPos[i * 3] = j * (sp() - 0.5) * 0.06; spPos[i * 3 + 1] = lerp(y0, y1, u); spPos[i * 3 + 2] = 0.1 * u + j * (sp() - 0.5) * 0.05; } spg.attributes.position.needsUpdate = true; }
  const pg = gauge(X, { r: 0.4, max: 20, step: 4, unit: "бар", red: 16 }); pg.g.position.set(0.85, 1.1, 0.2); pg.g.rotation.y = -0.4; chG.add(pg.g); X.tag(pg.g, "Камерын даралт, бар");
  const osc = X.device({ w: 2.6, h: 1.8, d: 1.0, screen: { w: 2.2, h: 1.25, y: 1.05, px: 640, bg: "#04130c" }, label: "Осциллограф 2 суваг", knobs: [[-0.9, 0.2], [-0.5, 0.2], [0.9, 0.2]] }); X.add(osc.g, 6.5, 0, -1.0); osc.g.rotation.y = -0.35; X.tag(osc.scr.mesh, "Осциллограф: хоёрдогч хүчдэл (кВ, 1:1000 мэдрэгч) / стартерын гүйдэл");
  X.g.add(X.tube([[4.2, 2.3, 0.6], [5.0, 2.6, 0.0], [6.1, 1.6, -0.6]], 0.025, "#facc15"));
  const lbN = X.label("", [-1.45, 2.4, -1.0], { cls: "big" });
  function drawOsc() {
    osc.scr.set((c, W, H) => { c.fillStyle = "#04130c"; c.fillRect(0, 0, W, H); const showCr = C.tr.length > 4 && (!lastFire || C.lastCr > (lastFire.at || 0));
      if (showCr) { const pts = C.tr.map((p) => [p[0], p[1]]), us = C.tr.map((p) => [p[0], p[2] * 25]); gplot(c, 0, 0, W, H, [{ pts, c: "#fde047", w: 2.5 }, { pts: us, c: "#22d3ee", w: 2 }], { fs: 18, bg: "#04130c", grid: "#0f3d2a", fg: "#86efac", yr: [0, 600], xl: "t, с · шар I, А · цэнхэр U×25", t: 8 }); }
      else if (lastFire) { gplot(c, 0, 0, W, H, [{ pts: lastFire.wave, c: "#7dffb2", w: 2.5 }], { fs: 18, bg: "#04130c", grid: "#0f3d2a", fg: "#86efac", yr: [-6, Math.max(12, Math.ceil(Math.max(lastFire.Va * (lastFire.ok ? 0 : 1), lastFire.Vb) / 5) * 5 + 4)], xl: "t, мс · хоёрдогч U, кВ", t: 8 }); }
      else txt(c, "Сигнал алга — оч өгөх эсвэл асаана уу", W / 2, H / 2, { f: F(24, 700), c: "#86efac", a: "center" }); });
  }
  function setChart() {
    const cv = P.cv || "sec"; X.plotClear();
    if (cv === "sec") { X.chartCfg({ x: "t, мс", y: "U₂, кВ", type: "line", fit: false, xr: null, yr: null, lines: lastFire ? [{ y: +lastFire.Va.toFixed(1), n: "V_нөөц", c: "#16a34a" }] : [], series: [{ n: "Хоёрдогч хүчдэл", c: "#7c3aed" }] }); if (lastFire) X.plotSet(0, lastFire.wave); }
    else if (cv === "pri") { const U = supplyU(); X.chartCfg({ x: "t, мс", y: "i₁, А", type: "line", fit: false, xr: [0, 8], yr: [0, 10], lines: [{ y: IG.Ilim, n: "I_хязгаар", c: "#dc2626" }, { x: num(P.dw, 0.5, 6, 3), n: "dwell", c: "#0f172a" }], series: [{ n: `i₁(t) U = ${nf(U, 1)} В`, c: "#2563eb" }, { n: "U = 9 В", c: "#94a3b8" }] });
      const a = [], b = []; for (let t = 0; t <= 8; t += 0.1) { a.push([+t.toFixed(1), +coilI(U, t / 1000).toFixed(3)]); b.push([+t.toFixed(1), +coilI(9, t / 1000).toFixed(3)]); } X.plotSet(0, a); X.plotSet(1, b); }
    else if (cv === "crank") { X.chartCfg({ x: "t, с", y: "I, А · n, мин⁻¹", type: "line", fit: false, xr: null, yr: [0, 600], lines: [{ y: +Q.nmin.toFixed(0), n: "n_min", c: "#16a34a" }], series: [{ n: "I_стартер", c: "#ea580c" }, { n: "n_хөдөлгүүр", c: "#2563eb" }] });
      X.plotSet(0, C.tr.map((p) => [p[0], +p[1].toFixed(0)])); X.plotSet(1, C.tr.map((p) => [p[0], +p[3].toFixed(0)])); }
    else { const d = num(P.gap, 0.4, 1.8, 1.0), c = pickOf(COND, P.cond, "cham"); X.chartCfg({ x: "p, бар (камерт, 20 °C)", y: "V_b, кВ", type: "both", fit: false, xr: [0, 16], yr: null, lines: lastFire ? [{ y: +lastFire.Va.toFixed(1), n: "V_нөөц", c: "#16a34a" }] : [], series: [{ n: `Пашен, d = ${nf(d, 2)} мм`, c: "#7c3aed" }, { n: "Хэмжсэн оч", c: "#0f172a" }] });
      const a = []; for (let p = 1; p <= 16; p += 0.5) a.push([p, +paschen(p, d, 293).toFixed(2)]); X.plotSet(0, a); X.plotSet(1, c === "cham" ? fires.map((f) => [+f.p.toFixed(2), +f.Vb.toFixed(2)]) : []); }
  }
  function verdict() {
    let h = ""; const Tc = Q.Tc;
    if (crRecs.length) { const r = crRecs[crRecs.length - 1]; h += `<b>Асаалт (T = ${nf(r.Tc, 0)} °C, ${Q.oil.n}, SoC ${nf(r.soc * 100, 0)} %):</b> оргил гүйдэл ${nf(r.Imax, 0)} А, U<sub>бат,min</sub> = ${nf(r.Umin, 2)} В, дундаж эргэлт ${nf(r.n, 0)} мин⁻¹ (шаардлага ≥ ${nf(Q.nmin, 0)}) — ${r.ok ? "<b>асав</b>" : "<b>асаагүй</b>"}. μ<sub>тос</sub> ≈ ${nf(Q.mu, 0)} мПа·с, R<sub>i</sub> = ${nf(Q.Ri * 1000, 1)} мОм, R<sub>кабель</sub> = ${nf(Q.Rc * 1000, 2)} мОм.<br>`; }
    if (bci) h += `<b>BCI ачааллын сорил:</b> ${nf(bci.I, 0)} А × 15 с → U<sub>15</sub> = ${nf(bci.U, 2)} В, хязгаар ${nf(bci.lim, 2)} В (T = ${nf(bci.T, 0)} °C) — ${bci.U >= bci.lim ? "тэнцсэн ✓" : "<b>тэнцээгүй ✗</b> (цэнэглээд давтах / солих)"}.<br>`;
    if (lastFire) { const f = lastFire; h += `<b>Оч (${COND[f.cond]}${f.cond === "idle" || f.cond === "wot" ? `, θ = ${nf(f.adv, 0)}°` : ""}):</b> U = ${nf(f.U, 2)} В, dwell ${nf(f.td, 1)} мс → i₁ = ${nf(f.ip, 2)} А, E = ½L·i² = ${nf(f.E, 1)} мДж, V<sub>нөөц</sub> ≈ ${nf(f.Va, 1)} кВ; p = ${nf(f.p, 1)} бар, T = ${nf(f.T, 0)} K, d = ${nf(f.d, 2)} мм → V<sub>b</sub> ≈ ${nf(f.Vb, 1)} кВ; ${f.ok ? `оч ${nf(f.ts, 2)} мс, ${nf(f.Er, 1)} мДж, шатах хүчдэл ≈ ${nf(f.Vburn, 2)} кВ; нөөц ${nf((f.Va / f.Vb - 1) * 100, 0)} %` : "<b>оч үсрээгүй</b>"}.`; }
    if (Tc < -15 && crRecs.length && !crRecs[crRecs.length - 1].ok) h += "<br>Хүйтэнд: зуурамтгай тос (их момент) ба аккумуляторын R<sub>i</sub> өсөлт хамт эргэлт, хүчдэлийг бууруулна → 0W/5W тос, бүрэн цэнэг, богино зузаан кабель, хөдөлгүүр урьдчилан халаагч.";
    if (h) X.result(h);
  }

  const I = {
    title: "Асаах систем: аккумулятор, кабель, стартерын M–n–I, хүйтэн асаалт; гал асаах ороомгийн dwell, хоёрдогч хүчдэл, Пашен, оч",
    goal: "Хүйтний камерт <b>аккумулятор–кабель–стартер–хөдөлгүүр</b>-ийн системийг −35…+35 °C-д туршиж эргүүлэх гүйдэл, хүчдэлийн уналт, эргэлтийг хэмжих, <b>BCI ачааллын сорилоор</b> аккумуляторыг үнэлэх; гал асаах ороомгийн <b>dwell</b>-ээс анхдагч гүйдэл ба энерги E = ½L·i², хоёрдогч хүчдэлийн нөөцийг тооцож, <b>даралтат камер</b> ба цилиндрийн нөхцөлд (асаалтын өнцөг) <b>Пашений нэвтрэлтийн хүчдэл</b>, очийн шугам, үргэлжлэх хугацааг осциллограммаар шинжлэх; хүйтэн асаалт бүтэлгүйтэх шалтгааныг тодорхойлох.",
    kit: ["Хүйтний камер −40…+40 °C", "Аккумулятор 12 В: 45/60/74/95 А·ц (EN 50342-1 CCA), шинэ / хуучирсан", "Зэс кабель 16–50 мм², клемм", "Стартер: цуваа өдөөлттэй мотор, гаригийн бууруулагч, давж гүйх муфт, татах реле", "Хөдөлгүүр 2.0 л, тос 0W-30…20W-50", "DC гүйдлийн хавчаар, вольтметр, BCI маягийн ачааллын (нүүрсэн) реостат", "Гал асаах ороомог, лаа (завсрын щуп), даралтат камер 0–16 бар", "Осциллограф + 1:1000 өндөр хүчдэлийн мэдрэгч"],
    theory: "<p><b>Аккумулятор:</b> U = E₀ − I·R<sub>i</sub>; E₀ ≈ 11.85 + 0.85·SoC В; R<sub>i</sub>(−18 °C) ≈ 4.2 В/I<sub>CCA</sub> (EN 50342-1: I<sub>CCA</sub>-аар 10 с-д U ≥ 7.5 В), R<sub>i</sub>(T) = R<sub>i,−18</sub>·e<sup>0.0161(−18 − T)</sup>·[1 + 1.2(1 − SoC)²] (сургалтын загвар). BCI ачааллын сорил: ½·I<sub>CCA</sub> × 15 с, U<sub>15</sub> ≥ 9.6 В (21 °C) … 8.5 В (−18 °C).</p>" +
      "<p><b>Кабель:</b> R = ρ<sub>Cu</sub>(T)·l/A, ρ = 1.72·10⁻⁸·[1 + 0.00393(T − 20)] Ом·м; 300 А-д 1 мОм = 0.3 В уналт. <b>Стартер</b> (цуваа өдөөлт): Φ ∝ I/(I + I<sub>s</sub>) (ханалт), M<sub>м</sub> = K·I²/(I + I<sub>s</sub>), E = K·I·ω/(I + I<sub>s</sub>); U₀ − ΔU<sub>сойз</sub> = I·(R<sub>i</sub> + R<sub>каб</sub> + R<sub>м</sub>) + E → эргэлт буурахад гүйдэл өснө, зогсонги гүйдэл хамгийн их. J·dω/dt = M<sub>м</sub>·i·η − M<sub>х</sub>(ω, φ); M<sub>х</sub> = 14 + 32(μ/1000)<sup>0.65</sup> + 0.03n + шахалтын импульс (Н·м, сургалтын). Тосны μ — SAE J300 CCS хязгаараас ln μ шугаман.</p>" +
      "<p><b>Ороомог:</b> i₁(t) = (U − U<sub>s</sub>)/R·(1 − e<sup>−tR/L</sup>), τ = L/R ≈ 3.6 мс; E = ½L₁i₁²; хоёрдогч хүчдэлийн нөөц V<sub>нөөц</sub> ≈ i₁·√(η·L₁/C₂) (C₂ ≈ 80 пФ); өсөх хугацаа ≈ π/2·√(L₂C₂). <b>Пашен:</b> V<sub>b</sub> = B·pd/[ln(A·pd) − ln ln(1 + 1/γ)], нягтын засвартай pd·(293/T) — даралт, завсар өсөх, T буурах тусам V<sub>b</sub> өснө. Цилиндрт p, T нь асаалтын өнцгөөс хамаарна (политроп шахалт). Оч: үлдсэн энерги E<sub>r</sub> = η·E − ½C₂V<sub>b</sub>²; t<sub>оч</sub> ≈ 2E<sub>r</sub>/(U<sub>шат</sub>·i₂₀), i₂₀ ≈ i₁√η/w. Нөөц (V<sub>нөөц</sub>/V<sub>b</sub> − 1) ≥ 20 %-ийг зөвлөнө (сургалтын).</p>",
    safety: "Хүйтний камерт ажиллахдаа дулаан бээлий; аккумуляторын хүчил, устөрөгчийн хий — оч, гал бүү гарга, эхлээд «−» клеммийг салгаж, «+»-ийг сүүлд. Стартерыг 10 с-ээс илүү тасралтгүй бүү ажиллуул, дараалсан оролдлогын хооронд 30–60 с завсарла. Гал асаах систем 30–40 кВ — асаалттай үед лаа, кабельд бүү хүр, зөвхөн тусгаарласан мэдрэгч, газардуулсан даралтат камер. Камерын даралтыг хамгаалах хавхлагаар хязгаарла.",
    steps: ["Аккумулятор, тос, кабель, камерын температурыг тохируулна", "Стартераар эргүүлж (START дарж барих) гүйдэл, хүчдэл, эргэлтийг бүртгэнэ; T-г бууруулж давтана", "BCI ачааллын сорилоор аккумуляторыг үнэлнэ", "Даралтат камерт оч өгч dwell, завсар, даралтын нөлөөг осциллограммаар шинжилнэ", "Хөдөлгүүрийн нөхцөлд (эргүүлэх, сул, бүрэн ачаалал, асаалтын өнцөг) шаардлагатай V_b ба нөөцийг үнэлнэ", "Хүйтэн асаалтын шалтгааныг дүгнэнэ"],
    params: [
      { k: "T", n: "Камерын температур", u: "°C", min: -35, max: 35, step: 1, v: 20 },
      { k: "bat", n: "Аккумулятор", opts: Object.entries(BAT).map(([k, o]) => [k, o.n]), v: "b60" },
      { k: "soc", n: "Цэнэглэгдсэн зэрэг SoC", u: "%", min: 20, max: 100, step: 5, v: 100 },
      { k: "aged", n: "Аккумулятор хуучирсан (сульфатжилт, R_i × 2.2)", bool: true, v: false },
      { k: "oil", n: "Хөдөлгүүрийн тос (SAE J300)", opts: Object.entries(OIL).map(([k, o]) => [k, o.n]), v: "w5" },
      { k: "cab", n: "Кабелийн огтлол", u: "мм²", min: 16, max: 50, step: 1, v: 25 },
      { k: "corr", n: "Клемм исэлдсэн (+6 мОм)", bool: true, v: false },
      { k: "dw", n: "Цэнэглэх хугацаа (dwell)", u: "мс", min: 0.5, max: 6, step: 0.1, v: 3 },
      { k: "gap", n: "Лааны завсар d", u: "мм", min: 0.5, max: 1.6, step: 0.05, v: 1.0 },
      { k: "cond", n: "Очийн нөхцөл", opts: Object.entries(COND), v: "cham" },
      { k: "pch", n: "Камерын даралт", u: "бар", min: 1, max: 16, step: 0.5, v: 1 },
      { k: "adv", n: "Асаалтын өнцөг (ДМЦ-ээс өмнө)", u: "°", min: 0, max: 40, step: 1, v: 15 },
      { k: "sup", n: "Ороомгийн тэжээл", opts: Object.entries(SUPPLY), v: "ocv" },
      { k: "cv", n: "График", opts: [["sec", "Хоёрдогч хүчдэлийн осциллограмм"], ["pri", "Анхдагч гүйдэл i₁(t), dwell"], ["crank", "Стартерын гүйдэл ба эргэлт"], ["pas", "V_b — p (Пашен)"]], v: "sec" },
    ],
    actions: [{ k: "crank", n: "START — дарж барих", pri: true, hold: true }, { k: "fire", n: "Оч өгөх", icon: "zap" }, { k: "bci", n: "Ачааллын сорил ½·CCA, 15 с", icon: "timer" }, { k: "off", n: "Хөдөлгүүр унтраах", icon: "stop" }, { k: "chk", n: "Дүгнэх", icon: "check" }],
    chart: { x: "t, мс", y: "U₂, кВ", type: "line", series: [{ n: "Хоёрдогч хүчдэл" }] },
    cols: ["Сорил", "T, °C", "SoC, %", "U, В", "I, А", "n / dwell", "V_b / V_нөөц, кВ", "Оч t / E", "Дүгнэлт"],
    view: { pos: [-1.0, 8.0, 15.5], target: [-0.8, 1.5, -0.2] },
    reset() { seed = newSeed(); rn = rng(seed); sp = rng(seed ^ 0x5bd1); Q = cfg(); Object.assign(C, { cr: false, t: 0, w: 0, th: 0, I: 0, U: Q.ocv, on: false, ok: 0, Imax: 0, Umin: 99, nSum: 0, nN: 0, why: "", tr: [], heat: 0, eng: 0, lastCr: 0 }); bci = null; lastFire = null; fires = []; crRecs = []; flash = 0; buildCables(); batLabel(); placeGap(); dirty = true; setChart(); X.result(null); I.onParam("T"); },
    onParam(k) {
      Q = cfg(); if (k === "cab" || k === "corr") buildCables(); if (k === "bat" || k === "aged") batLabel(); if (k === "gap") placeGap();
      if (["T", "oil", "soc", "bat", "aged"].includes(k)) { C.U = Q.ocv; X.step(0); }
      snow.visible = Q.Tc < 0; chamb.material.color.copy(X.col(Q.Tc < 0 ? "#bae6fd" : Q.Tc > 28 ? "#fed7aa" : "#e2e8f0")); chamb.material.opacity = Q.Tc < 0 ? 0.08 + 0.1 * Math.min(1, -Q.Tc / 35) : 0.06;
      if (k === "pch" || k === "cond" || k === "gap" || k === "adv" || k === "dw" || k === "sup" || k === "cv") setChart(); dirty = true;
    },
    onAction(k, down) {
      if (k === "crank") {
        if (down) { if (C.on) { X.note("Хөдөлгүүр ажиллаж байна — стартерыг залгахгүй (давж гүйх муфт, блоклол)", true); return; } if (C.heat > 9000) { X.note("Стартер халсан — 60 с хүлээнэ үү (дараалсан оролдлогын завсарлага)", true); return; }
          Object.assign(C, { cr: true, t: 0, Imax: 0, Umin: 99, nSum: 0, nN: 0, ok: 0, why: "", tr: [] }); C.lastCr = performance.now(); pinT = 1; }
        else if (C.cr) { C.cr = false; pinT = 0; C.I = 0; C.U = Q.ocv; crankEnd(false); setChart(); }
      } else if (k === "fire") { fire(); lastFire.at = performance.now(); }
      else if (k === "bci") { const I0 = Q.b.cca / 2, U = Q.ocv - I0 * Q.Ri * (1 + 0.6 * (1 - Math.exp(-15 / 4))) + 0.02 * rn.g(); bci = { I: I0, U, lim: bciMin(Q.Tc), T: Q.Tc };
        X.row(["BCI 15 с", nf(Q.Tc, 0), nf(Q.soc * 100, 0), nf(U, 2), nf(I0, 0), "15 с", "—", "—", U >= bci.lim ? `тэнцсэн (≥ ${nf(bci.lim, 2)} В)` : `тэнцээгүй (< ${nf(bci.lim, 2)} В)`]); X.step(2); verdict(); }
      else if (k === "off") { if (C.on) { C.on = false; C.w = 0; X.note("Хөдөлгүүрийг унтраалаа"); } }
      else if (k === "chk") { if (!crRecs.length && !lastFire && !bci) { X.note("Эхлээд асаах, оч өгөх эсвэл ачааллын сорил хийнэ үү", true); return; } verdict(); X.step(5); }
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05);
      if (C.cr) { const n = Math.max(1, Math.round(st / 0.001)), h = st / n; for (let i = 0; i < n; i++) crankStep(h);
        if (I._g3(dt)) { C.tr.push([+C.t.toFixed(2), C.I, C.U, C.w * 60 / TAU]); if (C.tr.length > 400) C.tr.shift(); if (P.cv === "crank") { X.plot(0, +C.t.toFixed(2), +C.I.toFixed(0)); X.plot(1, +C.t.toFixed(2), +(C.w * 60 / TAU).toFixed(0)); } }
        const why = crankEval(); C.why = why; if (!why && C.t > 0.3) C.ok += st; else C.ok = Math.max(0, C.ok - st * 0.5);
        if (C.ok > 0.6 + 1.5 * Math.max(0, -Q.Tc) / 30) { C.cr = false; C.on = true; pinT = 0; crankEnd(true); X.note(`Хөдөлгүүр асав (${nf(C.t, 1)} с)`); setChart(); }
        if (C.t > 10 && C.t - st <= 10) X.note("10 с-ээс урт бүү эргүүл — стартер халж, аккумулятор суларна", true); }
      else { C.heat = Math.max(0, C.heat - 150 * st); if (C.on) { C.w = lerp(C.w, (Q.Tc < 0 ? 1250 : 900) * TAU / 60, 0.05); C.th += C.w * st; C.I = 0; C.U = 14.0; } else { C.w *= Math.max(0, 1 - 3 * st); C.th += C.w * st; if (!C.cr) C.U = Q.ocv; } }
      fly.rotation.x = -C.th; pin += (pinT - pin) * Math.min(1, st * 12); pinG.position.x = -0.05 + 0.0 * pin - (1 - pin) * 0.18; pinion.rotation.x = C.cr ? C.th * 121 / 11 : pinion.rotation.x;
      if (flash > 0) { flash -= st; spark.visible = glow.visible = flash > 0; spm.opacity = clamp(flash / 0.7, 0, 1); if (I._g4(dt)) regenSpark(); glow.scale.setScalar(0.25 + 0.4 * clamp(flash, 0, 0.7)); }
      if (snow.visible) { for (let i = 0; i < snowN; i++) { let y = sPos[i * 3 + 1] - st * (0.25 + (i % 7) * 0.04); if (y < 0.05) y = 4.1; sPos[i * 3 + 1] = y; } sg.attributes.position.needsUpdate = true; }
      pg.set(pickOf(COND, P.cond, "cham") === "cham" ? num(P.pch, 1, 16, 1) : 0);
      if (I._g(dt)) {
        setL(lbN, C.cr ? `${nf(C.w * 60 / TAU, 0)} мин⁻¹ · ${nf(C.I, 0)} А` : C.on ? `ажиллаж байна ${nf(C.w * 60 / TAU, 0)} мин⁻¹` : "зогсонги");
        dI.set([`U ${nf(C.cr ? C.U : C.on ? 14.0 : Q.ocv, 2)} В`, `I ${nf(C.cr ? C.I : 0, 0)} А`]); dT.set(`${nf(Q.Tc, 0)} °C`);
        if (C.cr || dirty) { drawOsc(); dirty = false; }
      }
    },
    _g: gate(8), _g3: gate(20), _g4: gate(14),
    read() {
      const rq = reqCond(), ip = coilI(supplyU(), num(P.dw, 0.5, 6, 3) / 1000);
      return [["U_бат / I_ст", `${nf(C.cr ? C.U : C.on ? 14 : Q.ocv, 2)} В / ${nf(C.cr ? C.I : 0, 0)} А`], ["n_хөдөлгүүр", nf(C.w * 60 / TAU, 0), "мин⁻¹"], ["Шаардлагатай n_min", nf(Q.nmin, 0), "мин⁻¹"], ["R_i / R_кабель", `${nf(Q.Ri * 1000, 1)} / ${nf(Q.Rc * 1000, 2)}`, "мОм"], ["μ_тос (CCS)", nf(Q.mu, 0), "мПа·с"],
        ["i₁ (dwell)", nf(ip, 2), "А"], ["E = ½L·i²", nf(0.5 * IG.L1 * ip * ip * 1000, 1), "мДж"], ["V_нөөц / V_b", `${nf(Vav(ip), 1)} / ${nf(rq.Vb, 1)}`, "кВ"], ["Очийн нөхцөл p, T", `${nf(rq.p, 1)} бар, ${nf(rq.T, 0)} K`], ["Стартерын төлөв", C.cr ? (C.why || "асах нөхцөл хангагдсан…") : C.on ? "хөдөлгүүр ажиллаж байна" : "сул"]];
    },
    busy: () => C.cr || flash > 0,
    snap: () => ({ seed, on: C.on, bci, crRecs: crRecs.map((r) => [r.Tc, r.soc, +r.Imax.toFixed(0), +r.Umin.toFixed(3), +r.n.toFixed(0), +r.t.toFixed(2), r.ok ? 1 : 0]), lf: lastFire ? [lastFire.cond, lastFire.adv] : null }),
    load(s) {
      if (!s) return; seed = s.seed >>> 0 || seed; rn = rng(seed); sp = rng(seed ^ 0x5bd1); Q = cfg(); C.cr = false; C.on = !!s.on; if (!C.on) C.w = 0;
      crRecs = []; if (Array.isArray(s.crRecs)) for (const a of s.crRecs.slice(-40)) { if (!Array.isArray(a) || a.length < 7) continue; const v = a.map((x) => +x || 0); crRecs.push({ Tc: clamp(v[0], -40, 40), soc: clamp(v[1], 0, 1), Imax: clamp(v[2], 0, 2000), Umin: clamp(v[3], 0, 15), n: clamp(v[4], 0, 2000), t: clamp(v[5], 0, 120), ok: !!v[6] }); }
      bci = s.bci && typeof s.bci === "object" ? { I: num(s.bci.I, 0, 1000, 270), U: num(s.bci.U, 0, 15, 0), lim: num(s.bci.lim, 8, 10, 9.6), T: num(s.bci.T, -40, 40, 20) } : null;
      lastFire = null; if (Array.isArray(s.lf)) fire(true); buildCables(); batLabel(); dirty = true; setChart(); verdict();
    },
    dispose() { cabs.forEach((c) => kill(c)); [btex, gtex].forEach((t) => t.dispose()); [bmat, glm, smat, spm].forEach((m) => m.dispose()); [sg, spg].forEach((g) => g.dispose()); },
  };
  return I;
};

/* ======================= crash — урд талын мөргөлт, үрчийх бүс, зорчигчийн хамгаалалт, HIC ======================= */
// үрчийх бүсийн ачаалах шинж F_L(c), кН (k — хөшүүн чанарын масштаб); lim — зорчигчийн бүхээг эхлэх үрчийлт, м (сургалтын утга)
const STRU = {
  prog: { n: "Шатлалтай (орчин үеийн)", lim: 0.68, F: (c) => c < 0.08 ? 90 * c / 0.08 : c < 0.22 ? 105 + 40 * (c - 0.08) : c < 0.30 ? lerp(110, 280, (c - 0.22) / 0.08) : c < 0.60 ? 280 + 200 * (c - 0.30) : c < 0.68 ? lerp(340, 700, (c - 0.60) / 0.08) : 700 + 4000 * (c - 0.68) },
  lin: { n: "Шугаман пүрш (ижил энерги)", lim: 0.68, F: (c) => c < 0.68 ? 728 * c : 495 + 4000 * (c - 0.68) },
  stiff: { n: "Хатуу, богино (хуучин рам)", lim: 0.34, F: (c) => c < 0.05 ? 560 * c / 0.05 : c < 0.34 ? 560 + 60 * (c - 0.05) : 577 + 5000 * (c - 0.34) },
};
const BELT = { none: "Бүсгүй", std: "3 цэгт бүс (ердийн)", pt: "Бүс + урьдчилан чангалагч", ptll: "Бүс + чангалагч + хязгаарлагч 4.5 кН" };
const OCC = { mc: 26, mh: 4.54, kb: 90e3, cb: 600, kn: 9e3, cn: 60, Lc: 0.42, Ln: 0.62, gc: 0.20, gh: 0.28, dsw: 0.40, dhw: 0.60 };
// simCrash(o) → Float32Array-ууд 0.1 мс-ийн алхамтай (0–200 мс)
function simCrash(o) {
  const N = 2001, dt = 2e-5, sub = 5, S = { t: new Float32Array(N), c: new Float32Array(N), x: new Float32Array(N), cv: new Float32Array(N), Fs: new Float32Array(N), av: new Float32Array(N), ac: new Float32Array(N), ah: new Float32Array(N), vv: new Float32Array(N), vc: new Float32Array(N), vh: new Float32Array(N),
    rc: new Float32Array(N), rh: new Float32Array(N), Fb: new Float32Array(N), Fab: new Float32Array(N), dch: new Float32Array(N), ab: new Float32Array(N) };
  const st = STRU[o.st] || STRU.prog, k = o.k, m = o.m, v0 = o.v0 / 3.6, belt = o.belt !== "none", pt = o.belt === "pt" || o.belt === "ptll", ll = o.belt === "ptll", ku = 25000e3;
  let xv = 0, vv = v0, xc = 0, vc = v0, xh = 0, vh = v0, cmax = 0, sep = false, t = 0, Ein = 0;
  const FL = (c) => st.F(c) * 1e3 * k;
  for (let i = 0; i < N; i++) {
    for (let s = 0; s < (i ? sub : 1); s++) {
      if (i || s) t += dt;
      const c = Math.max(0, xv); let Fs = 0;
      if (!sep && c > 0) { if (c >= cmax) { cmax = c; Fs = FL(c); } else Fs = Math.max(0, FL(cmax) - ku * (cmax - c)); if (Fs <= 0 && vv < 0) sep = true; }
      const rc = xc - xv, rh = xh - xv, vrc = vc - vv, vrh = vh - vv, intr = Math.max(0, cmax - st.lim);
      const se = Math.max(0, o.sl / 1000 - (pt ? 0.06 * clamp((t - 0.010) / 0.010, 0, 1) : 0));
      let Fb = 0; if (belt && rc > se) { Fb = Math.max(0, OCC.kb * (rc - se) + OCC.cb * vrc); Fb = Math.min(Fb, 8500 + 25e3 * Math.max(0, rc - se - 0.1)); if (ll) Fb = Math.min(Fb, 4500 + 8e3 * Math.max(0, rc - se - 0.08)); }
      const inf = o.ab ? clamp((t - 0.015) / 0.030, 0, 1) : 0, rnb = rc * OCC.Ln / OCC.Lc, dsw = OCC.dsw - 0.6 * intr, dhw = OCC.dhw - 0.6 * intr;
      let Fabc = 0, Fabh = 0, Fsw = 0, Fhw = 0;
      if (inf > 0 && rc > OCC.gc + 0.25 * (1 - inf)) Fabc = Math.min(5000, 30e3 * inf * (rc - OCC.gc) + 300 * Math.max(0, vrc));
      if (inf > 0 && rh > OCC.gh + 0.25 * (1 - inf)) Fabh = Math.min(2600, 15e3 * inf * (rh - OCC.gh) + 120 * Math.max(0, vrh));
      if (rc > dsw) Fsw = 150e3 * (rc - dsw) + 1200 * Math.max(0, vrc);
      if (rh > dhw) Fhw = 150e3 * (rh - dhw) + 400 * Math.max(0, vrh);
      const dn = rh - rnb, Fn = OCC.kn * dn + OCC.cn * (vrh - vrc * OCC.Ln / OCC.Lc) + (dn > 0.18 ? 100e3 * (dn - 0.18) : 0) + (dn < -0.08 ? 100e3 * (dn + 0.08) : 0);
      const Fchest = Fb + Fabc + Fsw, Fhead = Fabh + Fhw, ac = (-Fchest + Fn) / OCC.mc, ah = (-Fhead - Fn) / OCC.mh, av = (-Fs + Fchest + Fhead) / m;
      vv += av * dt; xv += vv * dt; vc += ac * dt; xc += vc * dt; vh += ah * dt; xh += vh * dt; if (c > 0 && !sep) Ein += Fs * Math.max(0, vv) * dt;
      if (s === (i ? sub : 1) - 1 || !i) { S.t[i] = t; S.c[i] = Math.max(0, xv); S.x[i] = xv; S.Fs[i] = Fs; S.av[i] = -av / GV; S.ac[i] = -ac / GV; S.ah[i] = -ah / GV; S.vv[i] = vv; S.vc[i] = vc; S.vh[i] = vh; S.rc[i] = rc; S.rh[i] = rh; S.Fb[i] = Fb; S.Fab[i] = Fabh + Fabc; S.dch[i] = (Fb / 150e3 + Fabc / 450e3 + Fsw / 100e3) * 1000; S.ab[i] = inf; }
    }
  }
  // шалгуурууд
  let cm = 0, avm = 0, Fm = 0; for (let i = 0; i < N; i++) { cm = Math.max(cm, S.c[i]); avm = Math.max(avm, S.av[i]); Fm = Math.max(Fm, S.Fs[i]); }
  const cum = new Float64Array(N); for (let i = 1; i < N; i++) cum[i] = cum[i - 1] + (Math.abs(S.ah[i]) + Math.abs(S.ah[i - 1])) / 2 * 1e-4;
  let hic = 0, h1 = 0, h2 = 0; for (let i = 0; i < N; i++) for (let j = i + 10; j <= Math.min(N - 1, i + 150); j++) { const T2 = (j - i) * 1e-4, a = (cum[j] - cum[i]) / T2, h = T2 * a ** 2.5; if (h > hic) { hic = h; h1 = i; h2 = j; } }
  const sc = Array.from(S.ac, Math.abs).sort((a, b) => b - a), a3 = sc[30] || 0; let dmax = 0; for (let i = 0; i < N; i++) dmax = Math.max(dmax, S.dch[i]);
  // OLC (виртуал зорчигч: 65 мм чөлөөт, дараа нь 235 мм-т тогтмол удаашрал)
  let olc = 0, rel = 0, t1 = -1; for (let i = 1; i < N; i++) { rel += (v0 - S.vv[i]) * 1e-4; if (rel >= 0.065) { t1 = i; break; } }
  if (t1 > 0) for (let j = t1 + 1; j < N; j++) { const T2 = (j - t1) * 1e-4, a = (v0 - S.vv[j]) / T2; let d = 0.065; for (let q = t1 + 1; q <= j; q++) d += (v0 - a * (q - t1) * 1e-4 - S.vv[q]) * 1e-4; if (d >= 0.3) { olc = a / GV; break; } if (j - t1 > 1500) break; }
  let tEnd = 0; for (let i = N - 1; i > 0; i--) if (S.Fs[i] > 1) { tEnd = S.t[i]; break; }
  const vr = -Math.min(0, S.vv[N - 1]), res = Math.max(0, cm - Fm / ku); let rm = 0; for (let i = 0; i < N; i++) { rm = Math.max(rm, S.c[i]); S.cv[i] = Math.max(S.c[i], Math.min(rm, res)); }
  return Object.assign(S, { cm, avm, Fm, hic, h1: h1 * 0.1, h2: h2 * 0.1, a3, dmax, olc, tEnd, vr, e: vr / v0, E0: 0.5 * m * v0 * v0, Ea: 0.5 * m * (v0 * v0 - vr * vr), Ein, intr: Math.max(0, cm - st.lim), res });
}

M.crash = (X) => {
  const P = X.p, K = 1.6, XW = 4.0; let seed = newSeed(), rn = rng(seed), R = null, tp = -0.12, play = false, tests = [], bdK = "", lastHit = false;
  const cfg = () => ({ v0: num(P.v0, 10, 70, 50), m: num(P.m, 900, 2400, 1450), k: num(P.k, 0.5, 1.8, 1.0), st: pickOf(STRU, P.st, "prog"), belt: pickOf(BELT, P.belt, "ptll"), sl: num(P.sl, 0, 150, 20), ab: !!P.ab });
  const at = (arr, t) => { const f = clamp(t / 1e-4, 0, 2000), i = Math.floor(f), j = Math.min(2000, i + 1); return lerp(arr[i], arr[j], f - i); };
  /* ---- 3D: зам, хатуу хаалт (хүчний мэдрэгчийн хана), машин 1:6.25, манекен ---- */
  const track = X.box(13.5, 0.04, 3.6, "#4b5563", { r: 0.85 }); X.add(track, -2.6, 0, 0.3); X.tag(track, "Мөргөлтийн зам (хурдатгах тросон татлага)");
  const stripe = X.box(13.5, 0.05, 0.08, "#facc15"); X.add(stripe, -2.6, 0, 1.9);
  const wall = X.box(1.2, 3.6, 4.6, "#9ca3af", { r: 0.9 }); X.add(wall, XW + 0.62, 0, 0.3); X.tag(wall, "Хатуу хаалт (бетон, ≥ 70 т) — UN R137 / FMVSS 208 бүрэн өргөнтэй мөргөлт");
  const NCx = 8, NCy = 4, cells = new T.InstancedMesh(new T.BoxGeometry(0.06, 0.38, 0.5), new T.MeshStandardMaterial({ roughness: 0.6 }), NCx * NCy), cm4 = new T.Matrix4(), cc = new T.Color(), c3 = [0, 0, 0];
  for (let i = 0; i < NCx; i++) for (let j = 0; j < NCy; j++) { cm4.makeTranslation(XW - 0.01, 0.3 + j * 0.42, 0.3 - 1.85 + i * 0.53); cells.setMatrixAt(i * NCy + j, cm4); cc.setRGB(0.3, 0.33, 0.38); cells.setColorAt(i * NCy + j, cc); }
  X.g.add(cells); X.tag(cells, "Хүчний мэдрэгчийн хана: 8 × 4 ачааллын үүр (хүчний тархалт)");
  const car = carBody(X, "sedan", { color: "#e2e8f0", op: 0.38, seg: 260 }); car.g.scale.setScalar(K); X.g.add(car.g); car.g.position.z = 0.3;
  X.tag(car.body, "Сорилын машин (седан): урд үрчийх бүс ба бүхээг — тунгалаг их бие");
  const LB = car.B.L, posA = car.body.geometry.attributes.position, p0 = car.p0, LCZ = 1.05;
  const heads = []; car.g.traverse((o) => { if (o.isMesh && o.material === car.mats[2]) heads.push(o); });
  // манекен (Hybrid III 50 %), машины локал координат (м); баруун жолоотой (z > 0 — камерын тал)
  const HX = 2.42, HY = 0.50, HZ = 0.40, dm = X.mat("#f59e0b", { r: 0.55 }), dk = X.mat("#334155", { r: 0.6 }), dum = new T.Group(); dum.position.set(HX, HY, HZ); car.g.add(dum);
  const pelvis = boxC(X, 0.3, 0.16, 0.34, dm); dum.add(pelvis);
  [-0.1, 0.1].forEach((z) => { const th = boxC(X, 0.44, 0.13, 0.13, dm); th.position.set(0.22, 0.06, z); dum.add(th); const sh = boxC(X, 0.12, 0.44, 0.11, dm); sh.position.set(0.46, -0.16, z); sh.rotation.z = -0.25; dum.add(sh); });
  const torso = new T.Group(); dum.add(torso); const tb = boxC(X, 0.24, 0.56, 0.38, dm); tb.position.y = 0.30; torso.add(tb); X.tag(tb, "Hybrid III 50 % манекен: цээжний 3 тэнхлэгт акселерометр, хотойлтын потенциометр");
  const neckG = new T.Group(); neckG.position.y = 0.62; torso.add(neckG); const neck = boxC(X, 0.07, 0.12, 0.07, dk); neck.position.y = 0.04; neckG.add(neck);
  const head = new T.Mesh(new T.SphereGeometry(0.1, 18, 14), dm); head.scale.set(1.05, 1.2, 0.95); head.position.set(0.02, 0.16, 0); neckG.add(head); X.tag(head, "Толгой: 3 тэнхлэгт акселерометр → HIC₁₅");
  [-1, 1].forEach((s) => { const ua = boxC(X, 0.3, 0.08, 0.08, dm); ua.position.set(0.18, 0.40, s * 0.2); ua.rotation.z = -0.45; torso.add(ua); const fa = boxC(X, 0.3, 0.07, 0.07, dm); fa.position.set(0.42, 0.40, s * 0.17); fa.rotation.z = 0.25; torso.add(fa); });
  const swG = new T.Group(); swG.position.set(HX + 0.62, 0.93, HZ); swG.rotation.z = -1.1; car.g.add(swG);
  const sw = new T.Mesh(new T.TorusGeometry(0.18, 0.022, 8, 28), X.mat("#111827", { r: 0.6 })); sw.rotation.y = Math.PI / 2; swG.add(sw); X.tag(sw, "Жолооны хүрд (дэрний модультай)");
  const col = cylA(X, 0.03, 0.5, X.mat("#374151"), "y", 10); col.position.y = -0.25; swG.add(col);
  const bagM = own(X, "#f1f5f9", { op: 0.8, r: 0.7 }), bag = new T.Mesh(new T.SphereGeometry(0.3, 20, 14), bagM); bag.position.set(HX + 0.47, 0.97, HZ); bag.visible = false; car.g.add(bag); X.tag(bag, "Жолоочийн дэр ≈ 60 л (дүүрэх 30 мс, нүхээр хий гаргана)");
  const beltM = X.mat("#0f172a", { r: 0.7 }), bG = new T.CylinderGeometry(0.018, 0.018, 1, 6), b1 = new T.Mesh(bG, beltM), b2 = new T.Mesh(bG, beltM), b3 = new T.Mesh(bG, beltM); car.g.add(b1, b2, b3);
  const vA = new T.Vector3(), vB = new T.Vector3(), vC = new T.Vector3(), vUp = new T.Vector3(0, 1, 0), vD = new T.Vector3();
  const segTo = (m, a, b) => { vD.subVectors(b, a); const l = vD.length(); m.position.copy(a).addScaledVector(vD, 0.5); m.scale.set(1, Math.max(0.001, l), 1); m.quaternion.setFromUnitVectors(vUp, vD.normalize()); };
  // хэлтэрхий (шил, хуванцар) — Points
  const ND = low() ? 120 : 260, dpos = new Float32Array(ND * 3), dvel = new Float32Array(ND * 3), dgeo = new T.BufferGeometry(); dgeo.setAttribute("position", new T.BufferAttribute(dpos, 3));
  const dmat = new T.PointsMaterial({ color: X.col("#e5e7eb"), size: 0.05, transparent: true, opacity: 0.9, depthWrite: false }), deb = new T.Points(dgeo, dmat); deb.visible = false; X.g.add(deb);
  function spawnDeb() { const r = rng(seed ^ 0x9e37); for (let i = 0; i < ND; i++) { dpos[i * 3] = XW - 0.05; dpos[i * 3 + 1] = 0.4 + r() * 1.0; dpos[i * 3 + 2] = 0.3 + (r() - 0.5) * 2.6; dvel[i * 3] = -0.5 - r() * 2.5; dvel[i * 3 + 1] = 0.5 + r() * 2.5; dvel[i * 3 + 2] = (r() - 0.5) * 4; } dgeo.attributes.position.needsUpdate = true; }
  const bd = board(X, 4.4, 2.3, { y: 3.0, px: 1024 }); X.add(bd.g, -3.6, 0, -3.3); X.tag(bd.scr.mesh, "Өгөгдөл цуглуулагч: бүхээг, цээж, толгойн a(t) (CFC 1000/180 шүүлтүүр)");
  const lbT = X.label("", [XW - 1.0, 3.2, 0.3], { cls: "big" });
  // үрчийлтийн morph: урд LCZ (м) бүсийг шахаж, атираа үүсгэнэ; капот дээш нугална
  let morphK = -1;
  function morph(c) {
    if (Math.abs(c - morphK) < 0.002) return; morphK = c; const lim = STRU[pickOf(STRU, P.st, "prog")].lim, a = posA.array, x0 = LB - LCZ, f = (LCZ - Math.min(c, LCZ * 0.92)) / LCZ, deep = Math.max(0, c - lim);
    for (let i = 0; i < a.length; i += 3) { const x = p0[i], y = p0[i + 1]; if (x <= x0) { const u = deep > 0 ? clamp((x - (x0 - 0.8)) / 0.8, 0, 1) : 0; a[i] = x - deep * 0.6 * u; a[i + 1] = y + (u > 0 && y > 1.0 ? deep * 0.3 * u : 0); continue; }
      const u = (x - x0) / LCZ, cr = clamp(c / lim, 0, 1); a[i] = x0 + (x - x0) * f - deep * 0.6; a[i + 1] = y + cr * (0.035 * Math.sin(u * Math.PI * 7 + 0.5) + (y > 0.8 ? 0.16 * Math.sin(Math.PI * u) * cr : 0)); }
    posA.needsUpdate = true; car.body.geometry.computeVertexNormals(); car.body.geometry.computeBoundingSphere();
  }
  function pose(t) {
    const tc = Math.max(0, t), cr = t < 0 ? 0 : at(R.cv, tc), xv = t < 0 ? R.vv[0] * t : at(R.x, tc);
    car.g.position.x = XW - LB * K + xv * K; morph(cr); for (let i = 0; i < heads.length; i++) heads[i].visible = cr < 0.05;
    for (let i = 0; i < car.wheels.length; i++) { const w = car.wheels[i]; if (w.k[0] === "f") w.g.position.x = car.B.xf - Math.max(0, cr - 0.3) * 0.7; w.spin.rotation.z = -xv / car.B.rw; }
    const rc = t < 0 ? 0 : at(R.rc, tc), rh = t < 0 ? 0 : at(R.rh, tc), belt = pickOf(BELT, P.belt, "ptll") !== "none", thT = -Math.asin(clamp(rc / OCC.Lc, -0.2, 0.97)), rnb = rc * OCC.Ln / OCC.Lc, thH = -Math.asin(clamp((rh - rnb) / 0.2, -0.6, 0.97));
    dum.position.x = HX + (belt ? clamp(rc * 0.08, 0, 0.04) : clamp(rc * 0.6, 0, 0.3)); torso.rotation.z = thT; neckG.rotation.z = thH;
    const inf = t < 0 ? 0 : at(R.ab, tc); bag.visible = inf > 0.01; if (bag.visible) { const sq = clamp(1 - Math.max(0, rh - OCC.gh) / 0.35, 0.45, 1); bag.scale.set(inf * sq, inf, inf); bag.position.x = HX + 0.62 - 0.17 * inf * sq; }
    b1.visible = b2.visible = b3.visible = belt; if (belt) { dum.updateMatrix(); torso.updateMatrix(); vA.set(HX - 0.28, 1.08, HZ + 0.24); vC.set(0.13, 0.42, 0.06).applyMatrix4(torso.matrix).applyMatrix4(dum.matrix); vB.set(HX + 0.08, 0.46, HZ - 0.2); segTo(b1, vA, vC); segTo(b2, vC, vB); vC.set(HX + 0.08, 0.48, HZ + 0.22); segTo(b3, vB, vC); }
    const hit = t >= 0; if (hit && !lastHit) { spawnDeb(); deb.visible = true; } if (!hit) deb.visible = false; lastHit = hit;
  }
  const CWY = [1.0, 0.75, 0.3, 0.06];
  function paintCells(t) { if (!R) return; const F = t < 0 ? 0 : at(R.Fs, t); for (let i = 0; i < NCx; i++) for (let j = 0; j < NCy; j++) { const zc = (i - (NCx - 1) / 2) * 0.53 / K, wz = Math.exp(-((zc / 0.75) ** 2)), wy = CWY[j], s = F / 1e3 * wz * wy / 120;
    cmap(clamp(s, 0, 1), c3); cc.setRGB(s < 0.02 ? 0.3 : s2l(c3[0]), s < 0.02 ? 0.33 : s2l(c3[1]), s < 0.02 ? 0.38 : s2l(c3[2])); cells.setColorAt(i * NCy + j, cc); } cells.instanceColor.needsUpdate = true; }
  function drawBoard(t) {
    if (!R) return; const key = `${Math.round(t * 2000)}`; if (key === bdK) return; bdK = key; const tm = Math.max(0, t) * 1000;
    bd.scr.set((c, W, H) => { c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); const dec = (arr) => { const a = []; for (let i = 0; i <= 2000; i += 20) a.push([i * 0.1, arr[i]]); return a; };
      txt(c, `t = ${nf(t * 1000, 1)} мс · v₀ = ${nf(cfg().v0, 0)} км/ц`, 20, 30, { f: F(28, 800), c: "#e2e8f0" });
      gplot(c, 10, 52, 680, 440, [{ pts: dec(R.av), c: "#94a3b8", w: 2.5 }, { pts: dec(R.ac), c: "#38bdf8", w: 2.5 }, { pts: dec(R.ah), c: "#f472b6", w: 2.5 }], { xr: [0, 200], yr: [-10, Math.max(60, Math.ceil(Math.max(R.avm, R.a3 * 1.4) / 20) * 20)], xl: "t, мс", yl: "a, g", fs: 20, bg: "#111827", grid: "#1f2937", fg: "#cbd5e1", lines: [{ x: tm, c: "#fde047" }] });
      const x0 = 712; txt(c, "саарал — бүхээг", x0, 80, { f: F(22, 700), c: "#94a3b8" }); txt(c, "цэнхэр — цээж", x0, 112, { f: F(22, 700), c: "#38bdf8" }); txt(c, "ягаан — толгой", x0, 144, { f: F(22, 700), c: "#f472b6" });
      const tc = Math.max(0, t); txt(c, `Үрчийлт ${nf(at(R.c, tc) * 1000, 0)} мм`, x0, 200, { f: F(26, 800), c: "#e2e8f0" }); txt(c, `F = ${nf(at(R.Fs, tc) / 1000, 0)} кН`, x0, 240, { f: F(26, 800), c: "#e2e8f0" });
      txt(c, `Бүс ${nf(at(R.Fb, tc) / 1000, 2)} кН`, x0, 280, { f: F(24, 700), c: "#cbd5e1" }); txt(c, `Дэр ${nf(at(R.Fab, tc) / 1000, 2)} кН`, x0, 314, { f: F(24, 700), c: "#cbd5e1" });
      txt(c, `HIC₁₅ = ${nf(R.hic, 0)}`, x0, 370, { f: F(30, 800), c: R.hic > 700 ? "#f87171" : "#7dffb2" }); txt(c, `a₃мс = ${nf(R.a3, 1)} g`, x0, 410, { f: F(26, 800), c: R.a3 > 60 ? "#f87171" : "#7dffb2" }); txt(c, `OLC = ${nf(R.olc, 1)} g`, x0, 448, { f: F(24, 700), c: "#e2e8f0" }); });
  }
  function setChart() {
    const cv = P.cv || "a"; X.plotClear(); const dec = (arr, f = 1, st = 20) => { const a = []; if (!R) return a; for (let i = 0; i <= 2000; i += st) a.push([+(i * 0.1).toFixed(1), +(arr[i] * f).toFixed(2)]); return a; };
    if (cv === "a") { X.chartCfg({ x: "t, мс", y: "a, g", type: "line", fit: false, xr: [0, 200], yr: null, lines: [{ y: 60, n: "цээж 60 g", c: "#dc2626" }], series: [{ n: "Бүхээг", c: "#64748b" }, { n: "Цээж", c: "#0284c7" }, { n: "Толгой", c: "#db2777" }] }); X.plotSet(0, dec(R?.av)); X.plotSet(1, dec(R?.ac)); X.plotSet(2, dec(R?.ah)); }
    else if (cv === "fx") { const st = STRU[cfg().st], k = cfg().k; X.chartCfg({ x: "Үрчийлт c, мм", y: "F, кН", type: "line", fit: false, xr: null, yr: null, lines: [{ x: st.lim * 1000, n: "бүхээг", c: "#dc2626" }], series: [{ n: "Сорилын F–c", c: "#ea580c" }, { n: "Ачаалах шинж", c: "#94a3b8" }] });
      if (R) { const a = []; for (let i = 0; i <= 2000; i += 5) if (R.c[i] > 0 || R.Fs[i] > 0) a.push([+(R.c[i] * 1000).toFixed(1), +(R.Fs[i] / 1000).toFixed(1)]); X.plotSet(0, a); } const b = []; for (let c = 0; c <= Math.max(0.7, (R?.cm || 0) + 0.05); c += 0.01) b.push([+(c * 1000).toFixed(0), +(st.F(c) * k).toFixed(1)]); X.plotSet(1, b); }
    else if (cv === "rest") { X.chartCfg({ x: "t, мс", y: "кН / мм", type: "line", fit: false, xr: [0, 200], yr: null, lines: [{ y: 63, n: "δ 63 мм", c: "#dc2626" }], series: [{ n: "Бүсний хүч, кН ×10", c: "#0f172a" }, { n: "Дэрний хүч, кН ×10", c: "#7c3aed" }, { n: "Цээжний хотойлт, мм", c: "#0284c7" }] }); X.plotSet(0, dec(R?.Fb, 0.01)); X.plotSet(1, dec(R?.Fab, 0.01)); X.plotSet(2, dec(R?.dch)); }
    else if (cv === "v") { X.chartCfg({ x: "t, мс", y: "v, км/ц", type: "line", fit: false, xr: [0, 200], yr: null, lines: [], series: [{ n: "Машин", c: "#64748b" }, { n: "Цээж", c: "#0284c7" }, { n: "Толгой", c: "#db2777" }] }); X.plotSet(0, dec(R?.vv, 3.6)); X.plotSet(1, dec(R?.vc, 3.6)); X.plotSet(2, dec(R?.vh, 3.6)); }
    else { X.chartCfg({ x: "Сорил", y: "HIC₁₅", type: "line", fit: false, series: [], xr: null, yr: null, lines: [{ y: 700, n: "FMVSS 208: 700", c: "#dc2626" }] }); X.bars(tests.slice(-8).map((q, i) => [`${i + 1}: ${q.v0}км/ц`, Math.round(q.hic), q.hic > 700 ? "#dc2626" : "#16a34a"])); }
  }
  function compute(rec) {
    const o = cfg(); R = simCrash(o); tp = -0.12; morphK = -1; bdK = ""; setChart(); drawBoard(0);
    if (!rec) return; const ok = R.hic <= 700 && R.a3 <= 60 && R.dmax <= 63 && R.intr < 0.05;
    tests.push({ v0: o.v0, m: o.m, k: o.k, st: o.st, belt: o.belt, sl: o.sl, ab: o.ab ? 1 : 0, avm: R.avm, cm: R.cm, olc: R.olc, hic: R.hic, a3: R.a3, dmax: R.dmax, ok: ok ? 1 : 0 }); if (tests.length > 30) tests.shift();
    X.row([o.v0, o.m, STRU[o.st].n.split(":")[0], BELT[o.belt].split(" ")[0] + (o.belt === "ptll" ? "+ЧХ" : o.belt === "pt" ? "+Ч" : ""), o.ab ? "тийм" : "үгүй", +nf(R.avm, 1), +nf(R.cm * 1000, 0), +nf(R.olc, 1), +nf(R.hic, 0), +nf(R.a3, 1), +nf(R.dmax, 1), ok ? "тэнцсэн" : "тэнцээгүй"]);
    X.step(1); X.step(2); verdict();
  }
  function verdict() {
    if (!R) return; const o = cfg(), lim = (v, L, u = "") => `${nf(v, v > 100 ? 0 : 1)}${u} ${v <= L ? "✓" : "✗"}`;
    let h = `<b>${nf(o.v0, 0)} км/ц, ${o.m} кг, ${STRU[o.st].n} (k = ${nf(o.k, 2)}), ${BELT[o.belt]}, чөлөө ${o.sl} мм, дэр ${o.ab ? "тийм" : "үгүй"}:</b><br>`;
    h += `Бүтэц: E₀ = ½mv² = ${nf(R.E0 / 1000, 1)} кДж; динамик үрчийлт ${nf(R.cm * 1000, 0)} мм, үлдэгдэл ≈ ${nf(R.res * 1000, 0)} мм, ${R.intr > 0 ? `<b>бүхээгт ${nf(R.intr * 1000, 0)} мм нэвтрэлт</b>, ` : ""}F<sub>max</sub> = ${nf(R.Fm / 1000, 0)} кН, бүхээгийн a<sub>max</sub> = ${nf(R.avm, 1)} g, импульсийн хугацаа ${nf(R.tEnd * 1000, 0)} мс, буцалт ${nf(R.vr * 3.6, 1)} км/ц (e = ${nf(R.e, 2)}), OLC = ${nf(R.olc, 1)} g.<br>`;
    h += `Манекен: HIC₁₅ = <b>${lim(R.hic, 700)}</b> (≤ 700; цонх ${nf(R.h1, 1)}–${nf(R.h2, 1)} мс), цээжний a₃мс = <b>${lim(R.a3, 60, " g")}</b> (≤ 60 g), цээжний хотойлт ${lim(R.dmax, 63, " мм")} (≤ 63 мм) — FMVSS 208-ийн хязгаар (сургалтын харьцуулалт).`;
    if (o.belt === "none") h += " Бүсгүй үед зорчигч чөлөөт нисэж бүхээгийн удаашралыг «алгасаад» хүрд, шилд хожуу, их харьцангуй хурдаар мөргөгдөнө — HIC огцом өснө."; else if (o.sl > 60) h += " Бүсний их чөлөө зорчигчийг хожуу холбож, хурдны зөрүүг (ridedown дутуу) нэмэгдүүлнэ.";
    if (tests.length >= 2) { const b = tests.reduce((a, q) => (q.hic < a.hic ? q : a)); h += `<br>${tests.length} сорилоос хамгийн бага HIC₁₅ = ${nf(b.hic, 0)} (${b.v0} км/ц, ${BELT[b.belt]}, дэр ${b.ab ? "тийм" : "үгүй"}).`; X.step(4); }
    X.result(h);
  }

  const I = {
    title: "Урд талын мөргөлтийн сорил: үрчийх бүсийн хүч–үрчийлтийн шинж, бүхээгийн удаашрал, манекений хөдөлгөөн, бүс ба дэр → HIC₁₅, цээжний 3 мс",
    goal: "Хатуу хаалтад бүрэн өргөнөөр мөргөх сорилыг (UN R137 / FMVSS 208 зарчим) хурд, масс, <b>үрчийх бүсийн хөшүүн чанар ба шатлал</b>, <b>бүс</b> (чөлөө, урьдчилан чангалагч, ачааллын хязгаарлагч), <b>дэр</b>-тэй/гүй хийж; бүхээгийн <b>a(t)</b>, үрчийлт, шингээсэн энерги, OLC-ийг, Hybrid III манекений <b>HIC₁₅</b>, <b>цээжний a₃мс</b>, хотойлтыг тооцож, удаашруулсан бичлэгээр зорчигчийн хамгаалалтын механизмыг шинжлэх.",
    kit: ["Мөргөлтийн зам, тросон хурдатгагч, хурдны гэрлэн хаалт", "Хатуу хаалт + 8 × 4 ачааллын үүртэй хүчний хана", "Сорилын седан (1:6.25 загвараар дүрсэлсэн), үрчийх бүсийн 3 хувилбар", "Hybrid III 50 % манекен: толгой, цээжний акселерометр, цээжний хотойлтын потенциометр", "3 цэгт бүс, урьдчилан чангалагч, ачааллын хязгаарлагч, жолоочийн дэр", "Өндөр хурдны камер 1000 кадр/с, өгөгдөл цуглуулагч (SAE J211 CFC шүүлтүүр)"],
    theory: "<p><b>Бүтцийн загвар:</b> m·ẍ = −F + F<sub>хамгаалалт</sub>; ачаалах шинж F<sub>L</sub> — үрчийлт c: бампер (≈ 90 кН), crash box (≈ 110 кН), лонжерон (280–340 кН), мотор блок/галт хана (700 кН+, бүхээг 0.68 м-ээс), буулгах үед уян налуу k<sub>u</sub> = 25 МН/м → буцалт. Шингээх энерги ∫F dc ≥ ½mv₀²; дундаж удаашрал ā ≈ v₀²/(2c). Ижил энергийг тогтмол хүчээр (тэгш өнцөгт импульс) хамгийн бага a<sub>max</sub>-аар шингээнэ (тоон утга — сургалтын).</p>" +
      "<p><b>Зорчигч (2 масс):</b> цээжний эффектив масс m<sub>c</sub> = 26 кг (дээд их бие; аарцгийг бүсний бэлхүүсний хэсэг, өвдөгний дэвсгэр барина), толгой 4.54 кг, хүзүү (k = 9 кН/м, ζ ≈ 0.15, эрүү–цээж хязгаар). Бүс: F = k<sub>b</sub>(x<sub>отн</sub> − s) + c<sub>b</sub>ẋ<sub>отн</sub>, k<sub>b</sub> = 90 кН/м, s — чөлөө (чангалагч 10–20 мс-д 60 мм татна), хязгаарлагч F ≤ 4.5 кН. Дэр 15 мс-д асаж 45 мс-д дүүрнэ (асаах шийдвэр/SRS блок энд загварчлагдаагүй — өгөгдсөн хугацаа), нүхээр хий гаргаж хүчийг 2.5–5 кН-д барина. Хүрд, шилтэй хүрэлцэх — хатуу контакт. Цээжний хотойлт δ ≈ F<sub>бүс</sub>/150 + F<sub>дэр</sub>/450 + F<sub>хүрд</sub>/100 (мм, кН-оор; сургалтын).</p>" +
      "<p><b>Шалгуурууд:</b> HIC₁₅ = max[(t₂ − t₁)·((1/(t₂ − t₁))∫a dt)<sup>2.5</sup>], t₂ − t₁ ≤ 15 мс, a — g-ээр (FMVSS 208: ≤ 700); цээжний a₃мс — нийт 3 мс-ээс илүү давагдсан хамгийн их түвшин (≤ 60 g); цээжний хотойлт ≤ 63 мм (50 % эрэгтэй); <b>OLC</b> — 65 мм чөлөөт шилжилтийн дараа 235 мм-т тогтмол удаашралтай виртуал зорчигчийн удаашрал (импульсийн хүндийн үзүүлэлт). Euro NCAP, UN R137-ийн хязгаар өөр — энд сургалтын харьцуулалт.</p>",
    safety: "Бодит сорилд: мөргөлтийн зам хаалттай, хүмүүс аюулгүйн шугамаас гадна; гэрэлтүүлэг, өндөр хурдны камерын тэжээл өндөр хүчдэлтэй; дэр, чангалагчийн пиротехникийг сорилын өмнө, дараа нь журмын дагуу (тэсрээгүй дэр — аюултай) хамгаална. Түлшний савыг усаар, аккумуляторыг салгаж, электролит/шингэн асгарахаас сэргийлнэ. Мөргөлтийн дараа их биеийн хурц ирмэг, шилний хэлтэрхий.",
    steps: ["Хурд, масс, үрчийх бүсийн хувилбарыг сонгоно", "Хамгаалалтыг (бүс, чөлөө, дэр) тохируулж мөргүүлнэ", "Удаашруулсан бичлэгээр манекений хөдөлгөөн, бүс, дэрийн үйлчлэлийг ажиглана", "Бүхээгийн a(t), F–c шинж, HIC₁₅, цээжний a₃мс, хотойлт, OLC-ийг шинжилнэ", "Хурд, хөшүүн чанар, хамгаалалтын хувилбаруудыг харьцуулж дүгнэнэ"],
    params: [
      { k: "v0", n: "Мөргөлтийн хурд v₀", u: "км/ц", min: 20, max: 64, step: 1, v: 50 },
      { k: "m", n: "Сорилын масс", u: "кг", min: 1000, max: 2200, step: 50, v: 1450 },
      { k: "st", n: "Үрчийх бүсийн загвар", opts: Object.entries(STRU).map(([k, o]) => [k, o.n]), v: "prog" },
      { k: "k", n: "Хөшүүн чанарын масштаб", u: "×", min: 0.6, max: 1.6, step: 0.05, v: 1.0 },
      { k: "belt", n: "Бүс", opts: Object.entries(BELT), v: "ptll" },
      { k: "sl", n: "Бүсний чөлөө", u: "мм", min: 0, max: 120, step: 5, v: 20 },
      { k: "ab", n: "Жолоочийн дэр", bool: true, v: true },
      { k: "slow", n: "Удаашруулалт", u: "×1/", min: 10, max: 200, step: 5, v: 60 },
      { k: "cv", n: "График", opts: [["a", "Хурдатгал a(t): бүхээг, цээж, толгой"], ["fx", "Үрчийх бүсийн хүч F — үрчийлт c"], ["rest", "Бүс, дэрний хүч, цээжний хотойлт"], ["v", "Хурд v(t)"], ["cmp", "Сорилуудын HIC₁₅"]], v: "a" },
    ],
    actions: [{ k: "go", n: "Мөргүүлэх", pri: true, icon: "play" }, { k: "replay", n: "Дахин тоглуулах", icon: "repeat" }, { k: "pause", n: "Зогсоох / үргэлжлүүлэх", icon: "pause" }, { k: "chk", n: "Дүгнэх", icon: "check" }],
    chart: { x: "t, мс", y: "a, g", type: "line", series: [{ n: "Бүхээг" }, { n: "Цээж" }, { n: "Толгой" }] },
    cols: ["v₀, км/ц", "m, кг", "Бүтэц", "Бүс", "Дэр", "a_max, g", "c_max, мм", "OLC, g", "HIC₁₅", "a₃мс, g", "δ, мм", "Дүгнэлт"],
    view: { pos: [-0.8, 6.8, 15.5], target: [0.4, 1.4, -0.4] },
    reset() { seed = newSeed(); rn = rng(seed); tests = []; play = false; compute(false); pose(-0.12); paintCells(-1); X.result(null); },
    onParam(k) { if (["v0", "m", "st", "k", "belt", "sl", "ab"].includes(k)) { play = false; compute(false); pose(-0.12); paintCells(-1); X.step(0); } else if (k === "cv") setChart(); },
    onAction(k) {
      if (k === "go") { compute(true); tp = -0.12; play = true; X.step(0); }
      else if (k === "replay") { if (!R) compute(false); tp = -0.12; play = true; X.step(2); }
      else if (k === "pause") { play = !play; }
      else if (k === "chk") { if (!tests.length) { X.note("Эхлээд мөргүүлэх сорил хийнэ үү", true); return; } verdict(); X.step(3); }
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05); if (!R) return;
      if (play) { tp += st / num(P.slow, 10, 200, 60); if (tp >= 0.2) { tp = 0.2; play = false; } pose(tp); if (I._g(dt)) { paintCells(tp); drawBoard(tp); setL(lbT, `t = ${nf(tp * 1000, 1)} мс · ${nf(Math.max(0, tp > 0 ? at(R.av, tp) : 0), 1)} g`); } }
      if (deb.visible) { for (let i = 0; i < ND; i++) { dvel[i * 3 + 1] -= 9.8 * st * 0.6; for (let a = 0; a < 3; a++) dpos[i * 3 + a] += dvel[i * 3 + a] * st * 0.6; if (dpos[i * 3 + 1] < 0.03) { dpos[i * 3 + 1] = 0.03; dvel[i * 3] *= 0.6; dvel[i * 3 + 1] = 0; dvel[i * 3 + 2] *= 0.6; } } dgeo.attributes.position.needsUpdate = true; }
    },
    _g: gate(12),
    read() {
      if (!R) return []; const t = Math.max(0, tp);
      return [["Бичлэгийн t", nf(tp * 1000, 1), "мс"], ["Үрчийлт c", nf(at(R.c, t) * 1000, 0), "мм"], ["Бүтцийн хүч F", nf(at(R.Fs, t) / 1000, 0), "кН"], ["a: бүхээг / цээж / толгой", `${nf(tp > 0 ? at(R.av, t) : 0, 1)} / ${nf(tp > 0 ? at(R.ac, t) : 0, 1)} / ${nf(tp > 0 ? at(R.ah, t) : 0, 1)}`, "g"],
        ["Бүс / дэр", `${nf(at(R.Fb, t) / 1000, 2)} / ${nf(at(R.Fab, t) / 1000, 2)}`, "кН"], ["E₀ / шингээсэн", `${nf(R.E0 / 1000, 1)} / ${nf(R.Ea / 1000, 1)}`, "кДж"], ["c_max / OLC", `${nf(R.cm * 1000, 0)} мм / ${nf(R.olc, 1)} g`], ["HIC₁₅ / a₃мс / δ", `${nf(R.hic, 0)} / ${nf(R.a3, 1)} g / ${nf(R.dmax, 0)} мм`]];
    },
    busy: () => play,
    snap: () => ({ seed, tests: tests.map((q) => [q.v0, q.m, q.k, q.st, q.belt, q.sl, q.ab, +q.avm.toFixed(2), +q.cm.toFixed(4), +q.olc.toFixed(2), +q.hic.toFixed(1), +q.a3.toFixed(2), +q.dmax.toFixed(1), q.ok]) }),
    load(s) {
      if (!s) return; seed = s.seed >>> 0 || seed; rn = rng(seed); tests = [];
      if (Array.isArray(s.tests)) for (const a of s.tests.slice(-30)) { if (!Array.isArray(a) || a.length < 14) continue; const v = a.map((x) => +x || 0);
        tests.push({ v0: clamp(v[0], 10, 70), m: clamp(v[1], 900, 2400), k: clamp(v[2], 0.5, 1.8), st: pickOf(STRU, a[3], "prog"), belt: pickOf(BELT, a[4], "std"), sl: clamp(v[5], 0, 150), ab: v[6] ? 1 : 0, avm: clamp(v[7], 0, 500), cm: clamp(v[8], 0, 2), olc: clamp(v[9], 0, 200), hic: clamp(v[10], 0, 1e5), a3: clamp(v[11], 0, 1000), dmax: clamp(v[12], 0, 1000), ok: v[13] ? 1 : 0 }); }
      play = false; compute(false); pose(-0.12); paintCells(-1); if (tests.length) verdict();
    },
    dispose() { disposeCar(car); [bG, dgeo].forEach((g) => g.dispose()); [dmat, bagM, cells.material].forEach((m) => m.dispose()); },
  };
  return I;
};

/* ======================= aero — салхин хонгил (1:8 загвар), C_d·A, C_p, coast-down ======================= */
// төв шугамын дээд гадаргын C_p(ξ), ξ = x/L (0 — хойд, 1 — урд); хэлбэрийн параметрт хүснэгт (Hucho-ийн ердийн тархалтаар, сургалтын утга)
const CPT = {
  sedan: [[1.0, 0.95], [0.985, 0.3], [0.97, -0.75], [0.93, -0.35], [0.85, -0.12], [0.76, 0.25], [0.72, 0.1], [0.66, -0.35], [0.59, -1.05], [0.5, -0.65], [0.38, -0.45], [0.30, -0.30], [0.22, -0.12], [0.12, -0.12], [0.03, -0.25], [0.0, -0.22]],
  hatch: [[1.0, 0.95], [0.985, 0.3], [0.965, -0.8], [0.92, -0.35], [0.84, -0.1], [0.76, 0.25], [0.71, 0.05], [0.65, -0.3], [0.595, -1.1], [0.45, -0.7], [0.3, -0.5], [0.1, -0.55], [0.04, -0.35], [0.0, -0.28]],
  suv: [[1.0, 1.0], [0.985, 0.4], [0.975, -0.9], [0.93, -0.4], [0.85, -0.15], [0.78, 0.3], [0.72, 0.0], [0.66, -0.5], [0.63, -1.25], [0.5, -0.75], [0.3, -0.5], [0.1, -0.4], [0.02, -0.35], [0.0, -0.3]],
  pick: [[1.0, 1.0], [0.985, 0.35], [0.975, -0.9], [0.92, -0.4], [0.83, -0.1], [0.81, 0.3], [0.75, 0.0], [0.71, -0.5], [0.70, -1.3], [0.58, -0.8], [0.51, -0.45], [0.49, -0.1], [0.3, -0.15], [0.1, -0.2], [0.02, -0.25], [0.0, -0.25]],
};
const SPOIL = { none: "Спойлергүй", lip: "Хойд жижиг спойлер (lip / дээврийн)", wing: "Хойд далавч (тулгууртай)" };
const AT = { K: 8, W: 0.9, H: 0.7, nu: 1.5e-5, th: 2.5 }; // загварын масштаб 1:8, ажлын хэсэг 0.9 × 0.7 м, Маскеллийн θ (сургалтын)
const F0R = { sedan: 0.0105, hatch: 0.011, suv: 0.012, pick: 0.013 };
function cpTop(type, xi, sp) { const t = CPT[type] || CPT.sedan; let v = t[t.length - 1][1]; for (let i = 1; i < t.length; i++) if (xi >= t[i][0]) { v = lerp(t[i][1], t[i - 1][1], (xi - t[i][0]) / (t[i - 1][0] - t[i][0])); break; }
  if (xi >= t[0][0]) v = t[0][1]; if (sp === "lip" && xi < 0.3) v += 0.18 * Math.exp(-(((xi - 0.12) / 0.1) ** 2)); if (sp === "wing" && xi < 0.3) v += 0.1 * Math.exp(-(((xi - 0.1) / 0.12) ** 2)); return v; }
const cpUnder = (xi) => -0.15 - 0.3 * Math.exp(-(((xi - 0.88) / 0.08) ** 2)) + 0.05 * (1 - xi);
// бодит коэффициентууд: C_D(Re, ψ), C_Lf, C_Lr (загварын хонгилд — хөдөлгөөнт зам, спойлер)
function aeroCoef(type, sp, mg, psi, Re) {
  const B = BODY[type] || BODY.sedan, ps = Math.abs(psi);
  let cd = B.Cd + (sp === "lip" ? -0.006 : sp === "wing" ? 0.025 : 0) + (mg ? -0.006 : 0), clf = B.Clf + (mg ? -0.02 : 0) + 0.002 * ps, clr = B.Clr + (sp === "lip" ? -0.05 : sp === "wing" ? -0.18 : 0) + (mg ? -0.01 : 0) + 0.002 * ps;
  cd *= (1 + 0.0016 * ps * ps) * (1 + 0.15 * 5e5 / Math.max(1e5, Re)); return { cd, clf, clr, cy: 0.035 * psi };
}

M.aero = (X) => {
  const P = X.p, K = 10 / AT.K, Y0 = 0.6; let seed = newSeed(), rn = rng(seed), rs = rng(seed ^ 0x3c1), recs = [], tare = false, off = [0, 0, 0], cpRead = null, cdRes = null, live = { D: 0, Lf: 0, Lr: 0 }, Bt = null, bdK = "";
  const cfg = (o = {}) => { const type = pickOf(BODY, P.type, "sedan"), B = BODY[type], v = num(P.v, 0, 60, 30), pa = num(P.pa, 70, 105, 86.5) * 1000, rho = pa / (287.05 * 293.15), Lm = B.L / AT.K, Am = B.A / (AT.K * AT.K);
    o.type = type; o.B = B; o.v = v; o.rho = rho; o.Lm = Lm; o.Am = Am; o.Re = v * Lm / AT.nu; o.q = 0.5 * rho * v * v; o.sp = pickOf(SPOIL, P.sp, "none"); o.mg = !!P.mg; o.psi = num(P.psi, -10, 10, 0); o.C = AT.W * AT.H; return o; };
  const CT = {}; // tick-ийн дахин ашиглах cfg (кадр бүр объект үүсгэхгүй)
  // жинлүүрийн заалт (Н): засваргүй C_D·(1 + θ·C_D·A/C) — хаалтын нөлөө, тэглээгүй бол офсет, seed-тэй шуугиан
  function balance(c, noise = true) { const k = aeroCoef(c.type, c.sp, c.mg, c.psi, c.Re), blk = 1 + AT.th * k.cd * c.Am / c.C, n = () => (noise ? rn.g() : 0);
    return { D: c.q * c.Am * k.cd * blk + (tare ? 0 : off[0]) + n() * (0.04 + 0.004 * c.q * c.Am), Lf: c.q * c.Am * k.clf * blk + (tare ? 0 : off[1]) + n() * 0.05, Lr: c.q * c.Am * k.clr * blk + (tare ? 0 : off[2]) + n() * 0.05, k, blk }; }

  /* ---- 3D: хонгилын ажлын хэсэг, эргэх тавцан, хөдөлгөөнт зам, загвар, утаа, урсгалын шугам ---- */
  const TL = 15, TW = AT.W * 10, TH = AT.H * 10, plat = X.box(TL + 1, Y0, TW + 0.6, "#334155", { r: 0.7 }); X.add(plat, 0, 0, 0);
  const glassM = own(X, "#dbeafe", { op: 0.12, side: 1, r: 0.1 }), back = X.box(TL, TH, 0.08, "#1e293b", { r: 0.8 }); X.add(back, 0, Y0, -TW / 2 - 0.04);
  const front = X.box(TL, TH, 0.04, glassM); X.add(front, 0, Y0, TW / 2 + 0.02); X.tag(front, "Ажлын хэсгийн шилэн хана (0.9 × 0.7 м, урт 1.5 м)"); const ceil = X.box(TL, 0.04, TW, glassM); X.add(ceil, 0, Y0 + TH, 0);
  const noz = new T.Mesh(new T.TorusGeometry(1, 0.12, 8, 4), X.mat("#475569", { m: 0.4 })); noz.scale.set(TH / 2 / 0.72, TW / 2 / 0.72, 1); noz.rotation.set(0, Math.PI / 2, Math.PI / 4); noz.position.set(-TL / 2, Y0 + TH / 2, 0); X.g.add(noz); X.tag(noz, "Агшилтын хошуу (9:1), зөгийн сархинаг, тор — урсгалын турбулентлэг < 0.5 %");
  const fanG = new T.Group(); fanG.position.set(TL / 2 + 1.0, Y0 + TH / 2, 0); X.g.add(fanG); const fh = cylA(X, TH / 2 + 0.3, 1.2, X.mat("#1f2937", { m: 0.4 }), "x", 24); fanG.add(fh); X.tag(fh, "Сэнс (давтамжийн хувиргагчтай), хурд 5–60 м/с");
  const blades = new T.Group(); blades.position.x = -0.62; fanG.add(blades); for (let i = 0; i < 7; i++) { const h = new T.Group(); h.rotation.x = i * TAU / 7; const b = boxC(X, 0.05, TH / 2 - 0.3, 0.5, X.mat("#94a3b8", { m: 0.5 })); b.position.y = (TH / 2 - 0.3) / 2; b.rotation.y = 0.5; h.add(b); blades.add(h); }
  const turn = new T.Group(); turn.position.set(0, Y0, 0); X.g.add(turn); const tt = X.cyl(3.2, 3.2, 0.03, "#475569", { r: 0.5, seg: 48 }); turn.add(tt); X.tag(tt, "Эргэх тавцан (хажуугийн салхины өнцөг ψ) + 6 бүрдэлт жинлүүр доор нь");
  const [bcv, bcx] = canvas(256, 64); bcx.fillStyle = "#111827"; bcx.fillRect(0, 0, 256, 64); bcx.fillStyle = "#374151"; for (let i = 0; i < 8; i++) bcx.fillRect(i * 32, 0, 14, 64);
  const btex = ctex(bcv); btex.wrapS = btex.wrapT = T.RepeatWrapping; btex.repeat.set(4, 1); const bmat = new T.MeshStandardMaterial({ map: btex, roughness: 0.8 }); const belt = new T.Mesh(new T.PlaneGeometry(7.5, 2.6), bmat); belt.rotation.x = -Math.PI / 2; belt.position.y = 0.035; turn.add(belt); X.tag(belt, "Хөдөлгөөнт зам (rolling road) — газрын хилийн давхаргыг арилгана");
  let car = null, extra = null, taps = null, flowL = null, flowG = null, flowM = null, carCol = null;
  const NL = 14, NP = 110, XN = 260; let xs0 = 0, xs1 = 0, hO = null, hU = null, ys = 0, Hc = 0, hR = 0;
  const lx = (x) => (car ? car.g.position.x : 0) - x * K; // загварын локал x → тавцангийн x
  function envTop(B, x) { const P2 = B.top; let y = 0; for (let i = 1; i < P2.length; i++) { const a = P2[i - 1], b = P2[i]; const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]); if (x >= x0 && x <= x1 && x1 > x0) y = Math.max(y, lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0]))); } return y; }
  function buildFlowField(c) {
    const B = c.B; Hc = AT.H * AT.K; ys = 0.45 * envTop(B, B.L - 0.05) + 0.1; hR = envTop(B, Math.min(0.15, B.L)); const hF = envTop(B, B.L - 0.12);
    xs0 = -3.2; xs1 = B.L + 2.8; hO = new Float32Array(XN); hU = new Float32Array(XN);
    for (let i = 0; i < XN; i++) { const x = lerp(xs1, xs0, i / (XN - 1));
      hO[i] = x > B.L ? ys + (hF - ys) * Math.exp(-(((x - B.L) / 0.45) ** 2)) : x >= 0 ? Math.max(envTop(B, x), B.yu) + 0.03 : ys + (hR - ys) * Math.exp(x / 1.3);
      hU[i] = x > B.L ? ys + (B.yu - ys) * Math.exp(-(((x - B.L) / 0.3) ** 2)) : x >= 0 ? B.yu : ys + (B.yu - ys) * Math.exp(x / 0.8); }
  }
  const idxX = (x) => clamp((xs1 - x) / (xs1 - xs0) * (XN - 1), 0, XN - 1.001);
  const sampleA = (A, x) => { const f = idxX(x), i = Math.floor(f); return lerp(A[i], A[i + 1], f - i); };
  // урсгалын шугам k (0…NL−1): дээд/доод — тасралтгүй байдал (2D, хонгилын таазтай), ул мөрийн бүсэд хурд буурна
  const y0Of = (k) => (k < 3 ? (k + 0.5) / 3 * ys : ys + (k - 2.5) / (NL - 2.5) * (Hc * 0.62 - ys));
  function lineAt(k, x, out) { const y0 = y0Of(k); let y, u;
    if (y0 >= ys) { const h = sampleA(hO, x), f = (y0 - ys) / (Hc - ys); y = h + f * (Hc - h); u = (Hc - ys) / Math.max(0.2, Hc - h); }
    else { const h = sampleA(hU, x), f = y0 / ys; y = f * h; u = clamp(0.75 + 0.15 * (ys / Math.max(0.05, h) - 1), 0.5, 1.15); }
    const wk = x < 0 && y < hR * 1.08 ? Math.exp(x / 1.0) : 0; out.y = y; out.u = u * (1 - 0.65 * wk); out.w = wk; return out; }
  const lo = {}, c3 = [0, 0, 0];
  function buildFlow() {
    if (flowL) { flowG.dispose(); X.g.remove(flowL); } const pos = new Float32Array(NL * (NP - 1) * 6), col = new Float32Array(NL * (NP - 1) * 6); let o = 0;
    for (let k = 0; k < NL; k++) for (let i = 0; i < NP - 1; i++) for (let h = 0; h < 2; h++) { const x = lerp(xs1, xs0, (i + h) / (NP - 1)); lineAt(k, x, lo); pos[o] = lx(x); pos[o + 1] = Y0 + lo.y * K; pos[o + 2] = 0; cmap((lo.u - 0.5) / 1.0, c3); col[o] = s2l(c3[0]); col[o + 1] = s2l(c3[1]); col[o + 2] = s2l(c3[2]); o += 3; }
    flowG = new T.BufferGeometry(); flowG.setAttribute("position", new T.BufferAttribute(pos, 3)); flowG.setAttribute("color", new T.BufferAttribute(col, 3));
    flowM = flowM || new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.75 }); flowL = new T.LineSegments(flowG, flowM); X.g.add(flowL); X.tag(flowL, "Урсгалын шугам (төв хавтгай): өнгө — хурдны харьцаа u/U (цэнхэр удаан, улаан хурдан)");
  }
  const NSM = low() ? 600 : 1300, smP = new Float32Array(NSM * 3), smL = new Uint8Array(NSM), smX = new Float32Array(NSM), smPh = new Float32Array(NSM), smG = new T.BufferGeometry(); smG.setAttribute("position", new T.BufferAttribute(smP, 3));
  const smM = new T.PointsMaterial({ color: X.col("#f8fafc"), size: 0.07, transparent: true, opacity: 0.55, depthWrite: false }), smoke = new T.Points(smG, smM); X.g.add(smoke);
  const rake = X.box(0.06, TH * 0.75, 0.06, "#cbd5e1"); X.g.add(rake); X.tag(rake, "Утааны сам (rake) / нэг хошуут утааны саваа");
  function seedSmoke() { const r = rng(seed ^ 0x51ed); for (let i = 0; i < NSM; i++) { smL[i] = i % NL; smX[i] = lerp(xs1, xs0, r()); smPh[i] = r() * TAU; } }
  function buildModel() {
    const c = cfg(); if (car) disposeCar(car); kill(extra);
    car = carBody(X, c.type, { color: "#e5e7eb", seg: 220 }); car.g.scale.setScalar(K); car.g.rotation.y = Math.PI; car.g.position.set(c.B.L / 2 * K, 0.035, 0); turn.add(car.g); shadow(car.g);
    X.tag(car.body, `Загвар 1:8 — ${c.B.n}: A = ${nf(c.B.A, 2)} м² (бодит), A_загвар = ${nf(c.Am * 1e4, 0)} см², хаалт A/C = ${nf(c.Am / c.C * 100, 1)} %`);
    extra = new T.Group(); car.g.add(extra); const B = c.B;
    [B.xf - 0.35, B.xr + 0.35].forEach((x) => { const s = cylA(X, 0.035, B.yu + 0.05, X.mat("#94a3b8", { m: 0.8 }), "y", 10); s.position.set(x, (B.yu + 0.05) / 2 - 0.03, 0); extra.add(s); });
    const rt = B.top.slice(-4).reduce((a, p) => (p[1] > a[1] ? p : a), [0, 0]);
    if (c.sp === "lip") { const l = boxC(X, 0.22, 0.05, B.W * 0.86, X.mat("#111827")); l.position.set(rt[0] + 0.08, rt[1] + 0.03, 0); l.rotation.z = -0.25; extra.add(l); X.tag(l, "Хойд спойлер: урсгалыг тасалж хойд өргөх хүчийг бууруулна"); }
    if (c.sp === "wing") { const w = boxC(X, 0.32, 0.035, B.W * 0.92, X.mat("#111827")); w.position.set(rt[0] + 0.12, rt[1] + 0.28, 0); w.rotation.z = 0.12; extra.add(w); [-1, 1].forEach((s) => { const p = boxC(X, 0.05, 0.26, 0.03, X.mat("#374151")); p.position.set(rt[0] + 0.12, rt[1] + 0.14, s * B.W * 0.3); extra.add(p); }); X.tag(w, "Хойд далавч: доош түлхэх хүч ↑, эсэргүүцэл ↑"); }
    const tg = new T.SphereGeometry(0.025, 8, 6); taps = new T.InstancedMesh(tg, X.mat("#0f172a"), 24); const m4 = new T.Matrix4();
    for (let i = 0; i < 24; i++) { const x = B.L * (0.02 + 0.96 * i / 23); m4.makeTranslation(x, envTop(B, x) + 0.01, 0); taps.setMatrixAt(i, m4); } extra.add(taps); X.tag(taps, "Төв шугамын даралтын цэг 24 ш (+ ёроолд 8) → даралтын сканнер");
    buildFlowField(c); buildFlow(); seedSmoke(); paintCp(); rake.position.set(lx(xs1 - 0.15), Y0 + TH * 0.4, 0); bdK = "";
  }
  function paintCp() {
    if (!car) return; const c = cfg(), on = !!P.cp, g = car.body.geometry, pa = g.attributes.position, na = g.attributes.normal, n = pa.count, B = c.B;
    if (!g.attributes.color || !carCol || carCol.length !== n * 3) { carCol = new Float32Array(n * 3); g.setAttribute("color", new T.BufferAttribute(carCol, 3)); }
    for (let i = 0; i < n; i++) { const x = pa.getX(i), y = pa.getY(i), nx = na.getX(i), ny = na.getY(i), nz = na.getZ(i), xi = clamp(x / B.L, 0, 1); let cp;
      if (ny < -0.6 || y < B.yu + 0.03) cp = cpUnder(xi); else if (nx > 0.75 && y < envTop(B, B.L - 0.15)) cp = 0.95 - 0.5 * Math.abs(y - 0.5) ; else if (nx < -0.75) cp = cpTop(c.type, 0, c.sp) - 0.02; else if (Math.abs(nz) > 0.7) cp = 0.6 * cpTop(c.type, xi, c.sp) - 0.08; else cp = cpTop(c.type, xi, c.sp);
      cdiv(cp / 1.2, c3); carCol[i * 3] = s2l(c3[0]); carCol[i * 3 + 1] = s2l(c3[1]); carCol[i * 3 + 2] = s2l(c3[2]); }
    g.attributes.color.needsUpdate = true; car.paint.vertexColors = on; car.paint.color.copy(X.col(on ? "#ffffff" : "#e5e7eb")); car.paint.needsUpdate = true;
  }
  const bd = board(X, 4.4, 2.2, { y: 0.5, px: 1024 }); X.add(bd.g, -4.0, 0, TW / 2 + 0.45, 0.2); X.tag(bd.scr.mesh, "Хэмжилтийн дэлгэц: q, Re, 6 бүрдэлт жинлүүр, C_p сканнер, coast-down");
  const lbV = X.label("", [0, Y0 + TH + 0.4, 0], { cls: "big" });
  function drawBoard(c) {
    const key = `${nf(live.D, 2)}|${nf(c.v, 0)}|${recs.length}|${!!cpRead}|${!!cdRes}|${P.cv}`; if (key === bdK) return; bdK = key;
    bd.scr.set((g, W, H) => { g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H); txt(g, `${c.B.n} 1:8 · v = ${nf(c.v, 1)} м/с · ρ = ${nf(c.rho, 3)} кг/м³`, 20, 30, { f: F(26, 800), c: "#e2e8f0" });
      txt(g, `q = ½ρv² = ${nf(c.q, 0)} Па · Re = ${nf(c.Re / 1e6, 2)}·10⁶ · A/C = ${nf(c.Am / c.C * 100, 1)} %`, 20, 66, { f: F(22, 700), c: "#93c5fd" });
      [["D (эсэргүүцэл)", live.D, "#fca5a5"], ["L_урд", live.Lf, "#7dffb2"], ["L_хойд", live.Lr, "#7dffb2"]].forEach(([n, v, cc], i) => { g.fillStyle = "#111827"; rr(g, 20 + i * 330, 92, 310, 96, 12); g.fill(); txt(g, n, 36 + i * 330, 116, { f: F(22, 700), c: "#cbd5e1" }); txt(g, `${nf(v, 2)} Н`, 36 + i * 330, 158, { f: F(36, 800), c: cc }); });
      txt(g, tare ? "Жинлүүр тэглэсэн ✓" : "Жинлүүр тэглээгүй (салхигүйгээр «Тэглэх»)", 20, 214, { f: F(22, 700), c: tare ? "#86efac" : "#fbbf24" });
      if (P.cv === "cd" && cdRes) gplot(g, 10, 230, W - 20, H - 236, [{ pts: cdRes.pa, c: "#f472b6", dots: 6, line: false }, { pts: cdRes.pb, c: "#38bdf8", dots: 6, line: false }, { pts: cdRes.fit, c: "#fde047", w: 2.5 }], { xl: "v, км/ц", yl: "F, Н", fs: 20, bg: "#111827", grid: "#1f2937", fg: "#cbd5e1" });
      else if (cpRead) gplot(g, 10, 230, W - 20, H - 236, [{ pts: cpRead.top, c: "#f472b6", dots: 6 }, { pts: cpRead.und, c: "#38bdf8", dots: 6 }], { xr: [0, 1], yr: [-1.5, 1.1], xl: "ξ = x/L (0 — хойд, 1 — урд)", yl: "C_p", fs: 20, bg: "#111827", grid: "#1f2937", fg: "#cbd5e1", lines: [{ y: 0, c: "#64748b" }] });
      else gplot(g, 10, 230, W - 20, H - 236, [{ pts: recs.map((r) => [r.v * r.v, r.D]), c: "#fca5a5", dots: 7, line: false }], { xl: "v², м²/с²", yl: "D, Н", fs: 20, bg: "#111827", grid: "#1f2937", fg: "#cbd5e1" }); });
  }
  function fitD(key) { const pts = recs.filter((r) => Math.abs(r.psi) < 0.5 && r.type === cfg().type && r.sp === cfg().sp && r.mg === cfg().mg).map((r) => [r.q, r[key]]); if (pts.length < 3) return null; let sxy = 0, sxx = 0; for (const [x, y] of pts) { sxy += x * y; sxx += x * x; } return { s: sxy / sxx, n: pts.length }; }
  function coast(both) {
    const c = cfg(), B = c.B, m = B.m + 140, me = m * 1.03 + 25 * 0.03, f0 = F0R[c.type], cdR = aeroCoef(c.type, c.sp, true, 0, 1e9).cd + 0.015, w = num(P.w, 0, 6, 2), r = rng(seed ^ 0xc0a5);
    const run = (sgn) => { let v = 130 / 3.6, t = 0; const tc = []; let nx = 120; while (v > 15 / 3.6 && t < 600) { const va = v + sgn * w, F = f0 * m * GV + 0.5 * c.rho * cdR * B.A * va * Math.abs(va); v -= F / me * 0.05; t += 0.05; if (v * 3.6 <= nx) { tc.push(t + r.g() * 0.03); nx -= 10; } } return tc; };
    const A = run(1), Bb = both ? run(-1) : null, pts = [], pa = [], pb = [];
    for (let j = 0; j + 1 < A.length; j++) { const vc = (115 - j * 10) / 3.6, Fa = me * (10 / 3.6) / (A[j + 1] - A[j]); pa.push([+(vc * 3.6).toFixed(0), +Fa.toFixed(1)]); let Fv = Fa; if (Bb && Bb[j + 1] != null) { const Fb = me * (10 / 3.6) / (Bb[j + 1] - Bb[j]); pb.push([+(vc * 3.6).toFixed(0), +Fb.toFixed(1)]); Fv = (Fa + Fb) / 2; } pts.push([vc * vc, Fv]); }
    const n = pts.length, sx = pts.reduce((a, p) => a + p[0], 0), sy = pts.reduce((a, p) => a + p[1], 0), sxx = pts.reduce((a, p) => a + p[0] * p[0], 0), sxy = pts.reduce((a, p) => a + p[0] * p[1], 0), F2 = (n * sxy - sx * sy) / (n * sxx - sx * sx), F0 = (sy - F2 * sx) / n;
    const fit = []; for (let v = 20; v <= 120; v += 5) fit.push([v, +(F0 + F2 * (v / 3.6) ** 2).toFixed(1)]);
    cdRes = { both, w, F0, F2, cd: 2 * F2 / (c.rho * B.A), f: F0 / (m * GV), cdT: cdR, fT: f0, m, pa, pb, fit, type: c.type };
    X.row([c.B.n, "coast-down", both ? "2 чиглэл" : "1 чиглэл", `w = ${nf(w, 1)} м/с`, nf(F0, 1), nf(F2, 4), nf(cdRes.cd, 3), nf(cdRes.f * 1000, 2) + "‰", "—"]); X.step(4); setChart(); bdK = "";
  }
  function setChart() {
    const cv = P.cv || "dv", c = cfg(); X.plotClear();
    if (cv === "dv") { X.chartCfg({ x: "q = ½ρv², Па", y: "D, Н", type: "scatter", fit: true, xr: null, yr: null, lines: [], series: [{ n: "Эсэргүүцэл D", c: "#dc2626" }] }); X.plotSet(0, recs.filter((r) => r.type === c.type).map((r) => [+r.q.toFixed(1), +r.D.toFixed(3)])); }
    else if (cv === "lift") { X.chartCfg({ x: "q, Па", y: "L, Н", type: "both", fit: false, xr: null, yr: null, lines: [{ y: 0, c: "#64748b" }], series: [{ n: "L_урд", c: "#16a34a" }, { n: "L_хойд", c: "#7c3aed" }] }); const R2 = recs.filter((r) => r.type === c.type).sort((a, b) => a.q - b.q); X.plotSet(0, R2.map((r) => [+r.q.toFixed(1), +r.Lf.toFixed(3)])); X.plotSet(1, R2.map((r) => [+r.q.toFixed(1), +r.Lr.toFixed(3)])); }
    else if (cv === "cp") { X.chartCfg({ x: "ξ = x/L (0 — хойд, 1 — урд)", y: "C_p", type: "both", fit: false, xr: [0, 1], yr: [-1.5, 1.1], lines: [{ y: 0, c: "#64748b" }], series: [{ n: "Дээд төв шугам", c: "#db2777" }, { n: "Ёроол", c: "#0284c7" }] }); if (cpRead) { X.plotSet(0, cpRead.top); X.plotSet(1, cpRead.und); } }
    else if (cv === "re") { X.chartCfg({ x: "Re, 10⁶", y: "C_D (засвартай)", type: "scatter", fit: false, xr: null, yr: null, lines: [{ y: +c.B.Cd.toFixed(3), n: "Re → ∞", c: "#64748b" }], series: [{ n: "Цэг тус бүрийн C_D", c: "#0f172a" }] }); X.plotSet(0, recs.filter((r) => r.type === c.type && Math.abs(r.psi) < 0.5).map((r) => [+(r.Re / 1e6).toFixed(3), +r.cdc.toFixed(4)])); }
    else { X.chartCfg({ x: "v, км/ц", y: "F = m_э·|a|, Н", type: "scatter", fit: false, xr: [0, 130], yr: null, lines: [], series: [{ n: "A → B", c: "#db2777" }, { n: "B → A", c: "#0284c7" }, { n: "F₀ + F₂v²", c: "#0f172a" }] }); if (cdRes) { X.plotSet(0, cdRes.pa); X.plotSet(1, cdRes.pb); X.plotSet(2, cdRes.fit); } }
  }
  function verdict() {
    const c = cfg(), fd = fitD("D"), ff = fitD("Lf"), fr = fitD("Lr"); let h = "";
    if (fd) { const cdu = fd.s / c.Am, cdc = cdu / (1 + AT.th * cdu * c.Am / c.C), ref = aeroCoef(c.type, c.sp, c.mg, 0, 1e9); const clf = ff ? ff.s / c.Am / (1 + AT.th * cdu * c.Am / c.C) : NaN, clr = fr ? fr.s / c.Am / (1 + AT.th * cdu * c.Am / c.C) : NaN;
      h += `<b>${c.B.n} (1:8), ${SPOIL[c.sp]}, ${c.mg ? "хөдөлгөөнт зам" : "хөдөлгөөнгүй шал"}:</b> ${fd.n} цэгийн D = (C<sub>D</sub>A)·q тохируулга → C<sub>D,u</sub> = ${nf(cdu, 3)}; Маскелл (θ = ${AT.th}, A/C = ${nf(c.Am / c.C * 100, 1)} %) → <b>C<sub>D</sub> = ${nf(cdc, 3)}</b> (Re → ∞ лавлах ${nf(ref.cd, 3)}); бодит машинд C<sub>D</sub>·A = ${nf(cdc * c.B.A, 3)} м².`;
      if (ff && fr) h += ` Өргөх хүч: C<sub>L,урд</sub> = ${nf(clf, 3)}, C<sub>L,хойд</sub> = ${nf(clr, 3)}, C<sub>L</sub> = ${nf(clf + clr, 3)}; хойд тэнхлэгийн хувь ${nf(clr / (clf + clr) * 100, 0)} % — ${clr > clf + 0.04 ? "хойд тэнхлэг хөнгөрнө (өндөр хурдны тогтворжилтод сөрөг)" : "тэнцвэр хангалттай"}.`;
      const v130 = 130 / 3.6, Pd = 0.5 * 1.2 * cdc * c.B.A * v130 ** 3 / 1000; h += ` 130 км/ц-д агаарын эсэргүүцлийн чадал ≈ ${nf(Pd, 1)} кВт.<br>`; X.step(2); }
    else h += "D–q тохируулгад ψ = 0°-д дор хаяж 3 өөр хурдны хэмжилт хэрэгтэй.<br>";
    if (cpRead) h += `C<sub>p</sub>: урд зогсонги цэг ≈ +1, капотын ирмэг ба дээврийн урд ирмэгт сорох оргил (${nf(Math.min(...cpRead.top.map((p) => p[1])), 2)}), салхины шилний ёроолд эерэг, ар талд суурийн даралт C<sub>pb</sub> ≈ ${nf(cpRead.top[0][1], 2)} — энэ «суурийн сорох» нь даралтын эсэргүүцлийн гол хэсэг.<br>`;
    if (cdRes) { const e = (cdRes.cd / cdRes.cdT - 1) * 100; h += `<b>Coast-down</b> (${cdRes.both ? "хоёр чиглэлийн дундаж" : "<b>зөвхөн нэг чиглэл</b>"}, салхи ${nf(cdRes.w, 1)} м/с): F₀ = ${nf(cdRes.F0, 1)} Н, F₂ = ${nf(cdRes.F2, 4)} Н·с²/м² → C<sub>D</sub> = <b>${nf(cdRes.cd, 3)}</b> (замын бодит ${nf(cdRes.cdT, 3)}, ${e >= 0 ? "+" : ""}${nf(e, 1)} %), f = ${nf(cdRes.f * 1000, 2)}‰ (бодит ${nf(cdRes.fT * 1000, 2)}‰). ${cdRes.both ? "Хоёр чиглэлийн дундажид салхины 2vw гишүүн устаж, F₂ зөв гарна; w² гишүүн F₀-д бага нэмэгдэнэ." : "Нэг чиглэлд салхины 2vw гишүүн F₂ ба F₀-ийг гажуудуулна — заавал хоёр чиглэлд."} Хонгилын загвараас замын C<sub>D</sub> их байдаг шалтгаан: хөргөлтийн урсгал, толь, ёроолын нарийн хэсэг, дугуйн эргэлт.`; X.step(5); }
    if (h) X.result(h);
  }
  function record() {
    const c = cfg(); if (c.v < 8) { X.note("Хурд 8 м/с-ээс их байхад хэмжинэ", true); return; } let D = 0, Lf = 0, Lr = 0; for (let i = 0; i < 20; i++) { const b = balance(c); D += b.D / 20; Lf += b.Lf / 20; Lr += b.Lr / 20; }
    const cdu = (D - (tare ? 0 : off[0])) / (c.q * c.Am), cdc = cdu / (1 + AT.th * cdu * c.Am / c.C);
    recs.push({ type: c.type, sp: c.sp, mg: c.mg, psi: c.psi, v: c.v, q: c.q, Re: c.Re, D, Lf, Lr, cdc }); if (recs.length > 60) recs.shift();
    X.row([c.B.n, nf(c.v, 1), nf(c.q, 0), nf(c.Re / 1e6, 2), nf(D, 3), nf(Lf, 3), nf(Lr, 3), nf(cdc, 3), `ψ = ${nf(c.psi, 0)}°`]); if (!tare) X.note("Жинлүүрийг тэглээгүй — офсет алдаа орно", true); X.step(1); setChart();
  }
  function readCp() { const c = cfg(), top = [], und = []; for (let i = 0; i < 24; i++) { const xi = 0.02 + 0.96 * i / 23; top.push([+xi.toFixed(3), +(cpTop(c.type, xi, c.sp) + rn.g() * 0.02).toFixed(3)]); } for (let i = 0; i < 8; i++) { const xi = 0.1 + 0.8 * i / 7; und.push([+xi.toFixed(3), +(cpUnder(xi) + rn.g() * 0.02).toFixed(3)]); } cpRead = { top, und }; X.step(3); setChart(); bdK = ""; }

  const I = {
    title: "Салхин хонгил: загварын 6 бүрдэлт жинлүүр, C_d·A, өргөх хүч, C_p тархалт, урсгалын шугам, спойлер; coast-down-аар C_d ба f",
    goal: "1:8 загварын хаалттай салхин хонгилд седан, хэтчбэк, жийп, пикапын загварыг жинлүүр дээр <b>хэд хэдэн хурдаар</b> үлээж эсэргүүцэл D ба урд/хойд өргөх хүчийг хэмжих, D–q тохируулгаар <b>C<sub>D</sub>·A</b>, <b>Маскеллийн хаалтын засвар</b>, Re-ийн нөлөөг тодорхойлох; даралтын цэгүүдээс төв шугамын <b>C<sub>p</sub></b> тархалт, утаа ба урсгалын шугамаар <b>урсгалын салалт, ул мөр</b>-ийг ажиглах; спойлер, хөдөлгөөнт зам, хажуугийн салхины нөлөөг харьцуулах; бодит машины <b>coast-down</b> (хоёр чиглэлд) сорилоор C<sub>D</sub> ба өнхрөх эсэргүүцлийг ялгах.",
    kit: ["Хаалттай буцах урсгалтай салхин хонгил: ажлын хэсэг 0.9 × 0.7 м, 5–60 м/с, турбулентлэг < 0.5 %", "1:8 загварууд: седан, хэтчбэк, жийп, пикап; спойлер, далавч", "6 бүрдэлт тензо жинлүүр, эргэх тавцан (ψ ±10°), хөдөлгөөнт зам", "Пито–статик хоолой, барометр, термометр; 32 сувгийн даралтын сканнер", "Утааны сам, нэг хошуут утааны саваа, лазер хуудас", "Coast-down: GNSS хурд хэмжигч 10 Гц, анемометр, жигд хэвтээ зам"],
    theory: "<p><b>Хүч:</b> D = q·C<sub>D</sub>·A, L = q·C<sub>L</sub>·A, q = ½ρv² (ρ = p/(R·T); Улаанбаатарт ≈ 1.03 кг/м³). D–q шулууны налуу = C<sub>D</sub>·A. Загварын ижил төстэй байдал: Re = vL/ν; Re ≳ 2·10⁶-аас C<sub>D</sub> бараг тогтмол (энд C<sub>D</sub>(Re) = C<sub>D∞</sub>[1 + 0.15·5·10⁵/Re], сургалтын). <b>Хаалтын засвар</b> (Маскелл): q<sub>c</sub>/q = 1 + θ·C<sub>D,u</sub>·A/C, θ ≈ 2.5 → C<sub>D</sub> = C<sub>D,u</sub>/(1 + θ·C<sub>D,u</sub>A/C); A/C ≤ 5 %-ийг зөвлөнө.</p>" +
      "<p><b>Даралтын коэффициент:</b> C<sub>p</sub> = (p − p<sub>∞</sub>)/q: урд зогсонги цэг +1, капотын урд ирмэг, дээврийн урд ирмэгт сорох оргил (−1…−1.3), салхины шилний ёроолд эерэг, ар талын салсан урсгалын суурийн даралт C<sub>pb</sub> ≈ −0.2…−0.35 (хүснэгт — хэлбэрийн параметрт сургалтын утга). Урсгалын шугам: 2D тасралтгүй байдал u/U = (H − y<sub>s</sub>)/(H − h(x)) (хонгилын таазтай), ар талд ул мөрийн бүс.</p>" +
      "<p><b>Ердийн утга</b> (сургалтын): седан C<sub>D</sub> ≈ 0.29, хэтчбэк 0.32, жийп 0.38, пикап 0.45; спойлер хойд өргөх хүчийг бууруулж, далавч C<sub>D</sub>-г өсгөнө; ψ-д C<sub>D</sub>(ψ) ≈ C<sub>D0</sub>(1 + 0.0016ψ²). <b>Coast-down</b> (UN GTR 15 / SAE J2263 зарчим): сул явалтаар 125 → 15 км/ц, 10 км/ц-ийн завсраар Δt → F = m<sub>э</sub>·Δv/Δt, m<sub>э</sub> = 1.03·m; хоёр чиглэлийн дундаж → F = F₀ + F₂v²; C<sub>D</sub> = 2F₂/(ρA), f = F₀/(mg).</p>",
    safety: "Хонгилыг ажиллуулахын өмнө ажлын хэсэгт сул эд зүйл, багаж үлдээгүйг шалга (сэнсийг гэмтээнэ); загвар, жинлүүрийн бэхэлгээг момент түлхүүрээр. Сэнс ажиллаж байхад ажлын хэсгийн хаалгыг бүү нээ; утаа үүсгэгчийн тосны уурыг соруулна. Coast-down-ийг хаалттай зам дээр, ажиглагчтай, дугуйн даралт, ачааллыг стандартын дагуу тохируулж хийнэ.",
    steps: ["Загвар, спойлер, хөдөлгөөнт замыг сонгож салхигүйгээр жинлүүрийг тэглэнэ", "Хурдыг 3–5 түвшинд тавьж D, L_урд, L_хойд хэмжинэ", "D–q тохируулгаар C_D·A, хаалтын засвар, C_L-ийг тооцно", "Даралтын сканнераар C_p тархалт уншиж, утаагаар салалтыг ажиглана", "Coast-down-ийг хоёр чиглэлд хийж C_D ба f-ийг ялгана", "Хонгил ба замын үр дүнг харьцуулж дүгнэнэ"],
    params: [
      { k: "type", n: "Загвар (1:8)", opts: Object.entries(BODY).map(([k, o]) => [k, o.n]), v: "sedan" },
      { k: "v", n: "Хонгилын урсгалын хурд", u: "м/с", min: 0, max: 60, step: 1, v: 30 },
      { k: "sp", n: "Спойлер", opts: Object.entries(SPOIL), v: "none" },
      { k: "psi", n: "Хажуугийн салхины өнцөг ψ", u: "°", min: -10, max: 10, step: 1, v: 0 },
      { k: "mg", n: "Хөдөлгөөнт зам (rolling road)", bool: true, v: true },
      { k: "pa", n: "Агаарын даралт (Улаанбаатар ≈ 86.5)", u: "кПа", min: 80, max: 102, step: 0.5, v: 86.5 },
      { k: "cp", n: "C_p-ийн өнгө их бие дээр", bool: true, v: true },
      { k: "sm", n: "Утаа", opts: [["rake", "Утааны сам (бүх шугам)"], ["low", "Нэг саваа: ёроолын урсгал"], ["mid", "Нэг саваа: дээврийн урсгал"], ["off", "Унтраах"]], v: "rake" },
      { k: "w", n: "Coast-down: салхины хурд (урдаас/араас)", u: "м/с", min: 0, max: 6, step: 0.5, v: 2 },
      { k: "two", n: "Coast-down хоёр чиглэлд", bool: true, v: true },
      { k: "cv", n: "График", opts: [["dv", "D — q (C_D·A)"], ["lift", "L_урд, L_хойд — q"], ["cp", "C_p — x/L"], ["re", "C_D — Re"], ["cd", "Coast-down F — v"]], v: "dv" },
    ],
    actions: [{ k: "tare", n: "Тэглэх (салхигүй)", icon: "reset" }, { k: "rec", n: "Хүч хэмжих (бүртгэх)", pri: true, icon: "rec" }, { k: "cpr", n: "C_p сканнер унших", icon: "gauge" }, { k: "coast", n: "Coast-down хийх", icon: "play" }, { k: "chk", n: "Тооцоолж дүгнэх", icon: "check" }],
    chart: { x: "q = ½ρv², Па", y: "D, Н", type: "scatter", fit: true, series: [{ n: "Эсэргүүцэл D" }] },
    cols: ["Загвар", "v, м/с", "q, Па / туршилт", "Re, 10⁶", "D, Н / F₀", "L_урд / F₂", "L_хойд / C_D", "C_D засв. / f", "Тэмдэглэл"],
    view: { pos: [-1.8, 10.0, 21.5], target: [-0.6, 2.6, 0.6] },
    reset() { seed = newSeed(); rn = rng(seed); off = [0.3 + rn.g() * 0.4, rn.g() * 0.3, rn.g() * 0.3]; recs = []; tare = false; cpRead = null; cdRes = null; buildModel(); setChart(); X.result(null); I.onParam("psi"); },
    onParam(k) {
      if (k === "type" || k === "sp") { buildModel(); cpRead = null; setChart(); X.step(0); }
      else if (k === "cp") paintCp(); else if (k === "psi") turn.rotation.y = num(P.psi, -10, 10, 0) * D2R; else if (k === "cv") setChart(); else if (k === "mg") X.step(0);
      bdK = "";
    },
    onAction(k) {
      if (k === "tare") { if (cfg().v > 0.5) { X.note("Тэглэхийн өмнө урсгалыг 0 болгоно уу (хурд = 0)", true); return; } tare = true; bdK = ""; X.note("Жинлүүрийг тэглэлээ"); X.step(0); }
      else if (k === "rec") record(); else if (k === "cpr") { if (cfg().v < 8) { X.note("C_p уншихад урсгал ≥ 8 м/с байх ёстой", true); return; } readCp(); }
      else if (k === "coast") coast(!!P.two); else if (k === "chk") verdict();
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05), c = cfg(CT), U = c.v / 30; blades.rotation.x += (0.5 + c.v * 0.6) * st; if (c.mg && c.v > 0) btex.offset.x = (btex.offset.x + c.v * st * 0.02) % 1;
      const mode = P.sm || "rake"; smoke.visible = mode !== "off" && c.v > 0.5; rake.visible = smoke.visible;
      if (smoke.visible && hO) { const tt = performance.now() / 1000;
        for (let i = 0; i < NSM; i++) { const k = mode === "rake" ? smL[i] : mode === "low" ? 1 : 7; lineAt(k, smX[i], lo); smX[i] -= lo.u * U * 1.6 * st; if (smX[i] < xs0) smX[i] = xs1 - rs() * 0.2;
          const jw = lo.w; smP[i * 3] = lx(smX[i]); smP[i * 3 + 1] = Y0 + (lo.y + jw * 0.18 * Math.sin(tt * 6 + smPh[i]) + (mode === "rake" ? 0 : (smPh[i] - 3) * 0.006)) * K; smP[i * 3 + 2] = (mode === "rake" ? 0 : (smPh[i] - 3) * 0.02) + jw * 0.35 * Math.sin(tt * 4.3 + smPh[i] * 1.7); }
        smG.attributes.position.needsUpdate = true; }
      if (I._g(dt)) { const b = balance(c); live.D = c.v > 0.3 ? b.D : (tare ? 0 : off[0]); live.Lf = c.v > 0.3 ? b.Lf : (tare ? 0 : off[1]); live.Lr = c.v > 0.3 ? b.Lr : (tare ? 0 : off[2]); drawBoard(c); setL(lbV, `v ${nf(c.v, 0)} м/с · D ${nf(live.D, 2)} Н`); }
    },
    _g: gate(6),
    read() {
      const c = cfg(), k = aeroCoef(c.type, c.sp, c.mg, c.psi, c.Re);
      return [["v / q", `${nf(c.v, 1)} м/с / ${nf(c.q, 0)} Па`], ["ρ (p, 20 °C)", nf(c.rho, 3), "кг/м³"], ["Re (загвар)", nf(c.Re / 1e6, 2), "·10⁶"], ["Хаалт A/C", nf(c.Am / c.C * 100, 2), "%"], ["D / L_урд / L_хойд", `${nf(live.D, 2)} / ${nf(live.Lf, 2)} / ${nf(live.Lr, 2)}`, "Н"],
        ["Хажуугийн хүч (ψ)", nf(c.q * c.Am * k.cy, 2), "Н"], ["Бүртгэсэн цэг", String(recs.length)], ["Бодит машинд 130 км/ц-д D", nf(0.5 * c.rho * k.cd * c.B.A * (130 / 3.6) ** 2, 0), "Н"]];
    },
    busy: () => false,
    snap: () => ({ seed, tare, off, recs: recs.map((r) => [r.type, r.sp, r.mg ? 1 : 0, r.psi, +r.v.toFixed(2), +r.q.toFixed(2), +r.Re.toFixed(0), +r.D.toFixed(4), +r.Lf.toFixed(4), +r.Lr.toFixed(4), +r.cdc.toFixed(5)]), cp: !!cpRead, cd: cdRes ? [cdRes.both ? 1 : 0] : null }),
    load(s) {
      if (!s) return; seed = s.seed >>> 0 || seed; rn = rng(seed); tare = !!s.tare; off = Array.isArray(s.off) ? [0, 1, 2].map((i) => num(s.off[i], -5, 5, 0)) : [0, 0, 0]; recs = [];
      if (Array.isArray(s.recs)) for (const a of s.recs.slice(-60)) { if (!Array.isArray(a) || a.length < 11) continue; const v = a.map((x) => +x || 0);
        recs.push({ type: pickOf(BODY, a[0], "sedan"), sp: pickOf(SPOIL, a[1], "none"), mg: !!v[2], psi: clamp(v[3], -10, 10), v: clamp(v[4], 0, 60), q: clamp(v[5], 0, 3000), Re: clamp(v[6], 0, 1e8), D: clamp(v[7], -100, 500), Lf: clamp(v[8], -100, 500), Lr: clamp(v[9], -100, 500), cdc: clamp(v[10], 0, 3) }); }
      buildModel(); turn.rotation.y = num(P.psi, -10, 10, 0) * D2R; cpRead = null; if (s.cp) readCp(); cdRes = null; if (Array.isArray(s.cd)) coast(!!s.cd[0]); setChart(); verdict();
    },
    dispose() { if (car) disposeCar(car); kill(extra); if (flowG) flowG.dispose(); [flowM, smM, glassM, bmat].forEach((m) => m && m.dispose()); smG.dispose(); btex.dispose(); },
  };
  return I;
};

/* ======================= align — 3D дугуйн суултын стенд: runout, кастер эргүүлэлт, тоу/камбер, түлхэлт, оношлогоо ======================= */
// Техникийн үзүүлэлт: [нэрлэсэн, ±хүлцэл], ° (сургалтын утга; MacPherson урд, олон холбоост хойд тэнхлэгтэй седан)
const AS = { ft: [0.08, 0.08], fc: [-0.5, 0.5], fk: [4.5, 0.6], fs: [13.0, 0.8], rt: [0.15, 0.10], rc: [-1.2, 0.5], thr: 0.15, cross: 0.5,
  isw: 15.5, arm: 140, pitch: 1.5, cam: 1.6, rcam: 1.0, rtoe: 0.15, plate: 600, WB: 2.7, TR: 1.55, ack: 0.85 };
const DG = { none: "— сонгоогүй —", ok: "Гэмтэлгүй, зөвхөн тохируулга алдагдсан", bend: "Нугарсан тулгуур (strut) / гол", lca: "Доод гар нугарсан / подрамник шилжсэн", spring: "Суусан пүрш (биеийн өндөр бага)",
  tierod: "Нугарсан жолооны гар (TOOT зөрүү)", bush: "Элэгдсэн втулк / шаровой (люфт)", rear: "Хойд тэнхлэг шилжсэн (түлхэлт)", press: "Дугуйн даралт буруу" };
const COR = [["FL", "Урд зүүн (FL)", -1, 1], ["FR", "Урд баруун (FR)", 1, 1], ["RL", "Хойд зүүн (RL)", -1, 0], ["RR", "Хойд баруун (RR)", 1, 0]];
// seed-ээс тохиолдол: үйлдвэрийн тархалт + буруу тохируулга + нэг гэмтэл
function alGen(seed) {
  const r = rng(seed ^ 0xa11e), cg = () => clamp(r.g(), -2.2, 2.2), ks = Object.keys(DG).slice(1), fault = ks[Math.floor(r() * ks.length)], fs = r() < 0.5 ? 0 : 1;
  const W = COR.map(([, , s, f]) => ({ s, f, toe0: f ? 0.08 + cg() * 0.28 : 0.15 + cg() * 0.2, cam0: f ? -0.5 + cg() * 0.3 : -1.2 + cg() * 0.25, cas0: f ? 4.5 + cg() * 0.3 : 0, sai0: f ? 13 + cg() * 0.15 : 0,
    h: (f ? 372 : 386) + cg() * 2, pr: 2.4 + cg() * 0.04, play: 0.2 + r() * 0.25, eo: 0.06 + r() * 0.2, ph: r() * TAU, tt: 0 }));
  const w = W[fs], sw0 = (r() < 0.5 ? -1 : 1) * (3 + r() * 6);
  if (fault === "bend") { w.cam0 -= 1.4 + r() * 0.5; w.cas0 -= 0.25; }
  else if (fault === "lca") { const d = 1.3 + r() * 0.5; w.sai0 -= d; w.cam0 += d; }
  else if (fault === "spring") { w.h -= 22 + r() * 8; W[fs + 2].h -= 5; w.cam0 -= 0.55; w.toe0 += 0.12; w.cas0 -= 0.35; }
  else if (fault === "tierod") { w.toe0 += 0.55; w.tt = 1.6 + r() * 0.6; }
  else if (fault === "bush") { w.play = 1.6 + r() * 0.8; w.cam0 -= 0.3; }
  else if (fault === "rear") { const d = 0.65 + r() * 0.2; W[2].toe0 += d; W[3].toe0 -= d; }
  else if (fault === "press") w.pr = 1.55 + r() * 0.2;
  return { fault, fs, W, sw0 };
}
// элэгдлийн хэв шинж (анхны, тохируулаагүй геометр + даралт + люфтээр)
function alWear(G) { return G.W.map((w) => { const c = [];
  if (w.toe0 > (w.f ? 0.4 : 0.45)) c.push("fo"); else if (w.toe0 < (w.f ? -0.2 : -0.25)) c.push("fi");
  if (w.cam0 < (w.f ? -1.2 : -1.9)) c.push("in"); else if (w.cam0 > (w.f ? 0.3 : -0.3)) c.push("out");
  if (w.pr < 2.0) c.push("sh"); if (w.play > 1.2) c.push("cup"); if (G.fault === "rear" && !w.f) c.push("dg"); return c; }); }
const WEARN = { fo: "гадна тал сэвсийсэн (тоу-ин их)", fi: "дотор тал сэвсийсэн (тоу-аут)", in: "дотор мөр элэгдсэн (−камбер)", out: "гадна мөр элэгдсэн (+камбер)", sh: "хоёр мөр (даралт бага)", cup: "хонхойсон толбо (люфт)", dg: "хөндлөн ташуу (хойд тоу)" };
// Родригийн эргүүлэлт (массиваар, хуваарилалтгүй)
function rod(v, k, b, o) { const c = Math.cos(b), s = Math.sin(b), d = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
  const x = v[0] * c + (k[1] * v[2] - k[2] * v[1]) * s + k[0] * d * (1 - c), y = v[1] * c + (k[2] * v[0] - k[0] * v[2]) * s + k[1] * d * (1 - c), z = v[2] * c + (k[0] * v[1] - k[1] * v[0]) * s + k[2] * d * (1 - c); o[0] = x; o[1] = y; o[2] = z; return o; }
// дугуйн хүрээ: h — чиглэл, a — гадагш тэнхлэг, m — «дээш», k — эргэлтийн тэнхлэг; β — тэнхлэгийг тойрон эргүүлэх (+ зүүн тийш), °
function pose(toe, cam, cas, sai, s, beta, F) {
  const d = toe * D2R, g = cam * D2R, h = F.h, a = F.a, m = F.m, k = F.k;
  h[0] = Math.cos(d); h[1] = 0; h[2] = -s * Math.sin(d); a[0] = Math.sin(d) * Math.cos(g); a[1] = -Math.sin(g); a[2] = s * Math.cos(d) * Math.cos(g);
  m[0] = s * (a[1] * h[2] - a[2] * h[1]); m[1] = s * (a[2] * h[0] - a[0] * h[2]); m[2] = s * (a[0] * h[1] - a[1] * h[0]);
  const tx = -Math.tan(cas * D2R), tz = -s * Math.tan(sai * D2R), n = Math.hypot(tx, 1, tz); k[0] = tx / n; k[1] = 1 / n; k[2] = tz / n;
  if (beta) { const b = beta * D2R; rod(h, k, b, h); rod(a, k, b, a); rod(m, k, b, m); } return F;
}
const ackO = (i) => (i <= 0 ? 0 : Math.atan(1 / (1 / Math.tan(i * D2R) + AS.ack * AS.TR / AS.WB)) * R2D); // гадна дугуйн өнцөг (Аккерман ×0.85)

M.align = (X) => {
  const P = X.p, B = BODY.sedan, K = 2.2, LY = 1.2, CX = -B.L * K / 2, ZW = B.W / 2 - 0.14;
  let seed = newSeed(), G = alGen(seed), wear = alWear(G), rn = rng(seed ^ 0x5eed), rj = rng(seed ^ 0x7a7), adj = COR.map(() => ({ t: 0, c: 0, s: 0 }));
  let pre = false, comp = false, compFirst = false, swR = null, meas = null, measN = 0, adjNoLock = false, nAdj = 0, order = [], anim = null, beamT = 0, dirty = true, bdK = "";
  const TR = COR.map(() => ({ toe: 0, cam: 0, cas: 0, sai: 0 })), RD = COR.map(() => ({ toe: 0, cam: 0 }));
  const fr = () => ({ h: [0, 0, 0], m: [0, 0, 0], a: [0, 0, 0], k: [0, 0, 0] }), Fw = fr(), Fa = fr(), Fb = fr();
  function trueAll() { for (let i = 0; i < 4; i++) { const w = G.W[i], a = adj[i], t = TR[i], dc = (w.f ? AS.cam : AS.rcam) * Math.sin(a.c * D2R);
    t.toe = w.toe0 + (w.f ? a.t * Math.atan(AS.pitch / AS.arm) * R2D : a.t * AS.rtoe) + (w.f ? 0.06 : 0.04) * dc; t.cam = w.cam0 + dc; t.cas = w.cas0 + (w.f ? Math.atan(a.s / AS.plate) * R2D : 0); t.sai = w.sai0; } }
  const steer = () => (P.lock ? 0 : G.sw0); // жолооны хүрдний байрлал, ° (+ баруун)
  // заалт: зорилтот хавтангийн байрлалаас камбер, тоу (+ нөхөөгүй runout, мэдрэгчийн шуугиан, люфтэй бол тогтворгүй)
  function readAll(ng) { trueAll(); const b = -steer() / AS.isw;
    for (let i = 0; i < 4; i++) { const w = G.W[i], t = TR[i]; pose(t.toe, t.cam, t.cas, t.sai, w.s, w.f ? b : 0, Fw);
      let cam = Math.asin(clamp(-Fw.a[1], -1, 1)) * R2D, toe = Math.atan2(-w.s * Fw.h[2], Fw.h[0]) * R2D;
      if (!comp) { cam += w.eo * Math.cos(w.ph); toe += w.eo * Math.sin(w.ph); }
      if (ng) { const j = w.play > 1.2 ? 0.12 : 0.006; cam += ng() * j; toe += ng() * j; } RD[i].toe = toe; RD[i].cam = cam; } }
  // кастер эргүүлэлт: ±20°-ийн хоёр байрлалын харьцангуй эргэлтийн тэнхлэг = жолоодлогын тэнхлэг (3D аргачлал) + сонгодог томьёо
  function swingCalc() { trueAll(); const out = { brk: !!P.brk, w: [], toot: [0, 0], cur: [[], []] }, rs = rng(seed ^ 0x51a7 ^ measN);
    for (let f = 0; f < 2; f++) { const w = G.W[f], t = TR[f], s = w.s; pose(t.toe, t.cam, t.cas, t.sai, s, 20, Fa); pose(t.toe, t.cam, t.cas, t.sai, s, -20, Fb);
      const gA = Math.asin(-Fa.a[1]) * R2D, gB = Math.asin(-Fb.a[1]) * R2D;
      if (!P.brk) { const r1 = rs.g() * 3 * D2R; rod(Fa.h, Fa.a, r1, Fa.h); rod(Fa.m, Fa.a, r1, Fa.m); } // тоормосгүй — дугуй өнхөрнө
      const R = (i, j) => Fa.h[i] * Fb.h[j] + Fa.m[i] * Fb.m[j] + Fa.a[i] * Fb.a[j], ax = R(2, 1) - R(1, 2), ay = R(0, 2) - R(2, 0), az = R(1, 0) - R(0, 1), nz = w.play > 1.2 ? 0.3 : 0.02;
      const cas = Math.atan2(-ax, ay) * R2D + rs.g() * nz, sai = Math.atan2(-s * az, ay) * R2D + rs.g() * nz, cl = s * (gB - gA) / (2 * Math.sin(20 * D2R));
      out.w.push({ cas, sai, ia: sai + t.cam, cl, e: cas - t.cas });
      for (let b = -20; b <= 20; b += 2) { pose(t.toe, t.cam, t.cas, t.sai, s, b, Fw); out.cur[f].push([b, +(Math.asin(-Fw.a[1]) * R2D).toFixed(3)]); } }
    const fl = G.W[0], fr2 = G.W[1]; out.toot[0] = ackO(20) - (fr2.tt || 0) + rs.g() * 0.05; out.toot[1] = ackO(20) - (fl.tt || 0) + rs.g() * 0.05; return out; }

  /* ---- 3D: суултын өргөгч, эргэх тавцан, машин (тунгалаг), зорилтот хавтан, камерын баганa, консол ---- */
  const base = X.box(13.2, 0.12, 6.4, "#475569", { r: 0.8 }); X.add(base, 0, 0, 0);
  [-1, 1].forEach((sd) => { const rw = X.box(12.0, 0.16, 1.15, "#64748b", { m: 0.4, r: 0.5 }); X.add(rw, 0, LY - 0.16, sd * ZW * K); X.tag(rw, "Өргөгчийн гүйдэл (тэгш байдал ±1 мм) — хэмжилтийн суурь хавтгай");
    for (const x of [-4.5, 0, 4.5]) { const lg = X.box(0.3, LY - 0.28, 0.3, "#334155", { m: 0.5 }); X.add(lg, x, 0.12, sd * ZW * K); } });
  const [tcv, tcx] = canvas(256, 256); tcx.fillStyle = "#e2e8f0"; tcx.fillRect(0, 0, 256, 256); tcx.strokeStyle = "#0f172a"; tcx.lineWidth = 3; tcx.font = F(22, 800); tcx.fillStyle = "#0f172a"; tcx.textAlign = "center"; tcx.textBaseline = "middle";
  for (let a = -40; a <= 40; a += 5) { const r0 = a % 10 ? 104 : 92, an = (a - 90) * D2R; tcx.beginPath(); tcx.moveTo(128 + Math.cos(an) * r0, 128 + Math.sin(an) * r0); tcx.lineTo(128 + Math.cos(an) * 122, 128 + Math.sin(an) * 122); tcx.stroke(); if (!(a % 20)) tcx.fillText(String(Math.abs(a)), 128 + Math.cos(an) * 74, 128 + Math.sin(an) * 74); }
  const ttex = ctex(tcv), tpm = new T.MeshStandardMaterial({ map: ttex, roughness: 0.6, metalness: 0.2 }), turn = [];
  [-1, 1].forEach((sd) => { const g = new T.Group(); g.position.set(CX + B.xf * K, LY + 0.005, sd * ZW * K); X.g.add(g); const d = new T.Mesh(new T.CircleGeometry(1.0, 40), tpm); d.rotation.x = -Math.PI / 2; d.rotation.z = -Math.PI / 2; g.add(d); X.tag(d, "Эргэх тавцан (turnplate): шкал 0–40°, урд дугуйг чөлөөтэй эргүүлнэ"); turn.push(g);
    const sp = X.box(1.9, 0.03, 1.1, "#94a3b8", { m: 0.6 }); X.add(sp, CX + B.xr * K, LY, sd * ZW * K); X.tag(sp, "Хойд гулсах хавтан — хойд дугуйг хажуу тийш чөлөөлнө"); });
  const car = carBody(X, "sedan", { color: "#3b82f6", op: 0.32, seg: 180 }); car.g.scale.setScalar(K); car.g.position.set(CX, LY, 0); X.g.add(car.g);
  X.tag(car.body, "Седан (тунгалаг): MacPherson урд, олон холбоост хойд түдгэлзүүлэлт; суурь 2.70 м, мөр 1.55 м");
  const WH = [car.wheels[1], car.wheels[0], car.wheels[3], car.wheels[2]], C0 = WH.map((w) => [w.x, B.rw, w.sd * ZW]);
  const KP = [0, 1].map(() => [0, 0, 0]), GP = [0, 1].map(() => [0, 0, 0]), tv = [0, 0, 0], tv2 = [0, 0, 0];
  // зорилтот хавтан (цэгэн хээтэй), бэхэлгээ — дугуйн хүрээнд (эргэлтгүй хэсэгт)
  const [gcv, gcx] = canvas(256, 256); gcx.fillStyle = "#f8fafc"; gcx.fillRect(0, 0, 256, 256); gcx.fillStyle = "#0f172a"; gcx.fillRect(0, 0, 256, 14); gcx.fillRect(0, 242, 256, 14); gcx.fillRect(0, 0, 14, 256); gcx.fillRect(242, 0, 14, 256);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { gcx.beginPath(); gcx.arc(40 + i * 44, 40 + j * 44, (i + j) % 4 ? 12 : 17, 0, TAU); gcx.fill(); }
  const gtex = ctex(gcv), gmat = new T.MeshBasicMaterial({ map: gtex, side: T.DoubleSide, toneMapped: false }), tgg = new T.PlaneGeometry(0.4, 0.4), TG = [];
  WH.forEach((w, i) => { const s = G.W[i].s, g = new T.Group(); g.position.z = s * 0.2; w.g.add(g); const pl = new T.Mesh(tgg, gmat); pl.rotation.y = s > 0 ? Math.PI / 4 : 3 * Math.PI / 4; g.add(pl);
    const sh = cylA(X, 0.012, 0.1, X.mat("#111827", { m: 0.6 }), "z", 8); sh.position.z = -s * 0.05; g.add(sh); X.tag(pl, `Зорилтот хавтан ${COR[i][0]}: камер байрлал, чиглэлийг 6 чөлөөт зэргээр тодорхойлно`); TG.push(pl); });
  // жолоодлогын тэнхлэг, амортизаторын тулгуур, жолооны татуурга (машины локал, метр)
  const kpm = X.mat("#dc2626", { e: "#dc2626", ei: 0.4 }), stm = X.mat("#cbd5e1", { m: 0.7, r: 0.3 }), trm = X.mat("#f59e0b", { m: 0.5 }), cg = new T.CylinderGeometry(1, 1, 1, 10);
  const KL = [0, 1].map(() => new T.Mesh(cg, kpm)), ST = [0, 1].map(() => new T.Mesh(cg, stm)), TRD = [0, 1].map(() => new T.Mesh(cg, trm)); [...KL, ...ST, ...TRD].forEach((m) => car.g.add(m));
  X.tag(KL[0], "Жолоодлогын эргэлтийн тэнхлэг (тулгуурын дээд тулгуур — доод шаровой): кастер τ ба SAI σ"); X.tag(ST[1], "MacPherson тулгуур; дээд тулгуур хавтанд кастерын ховил"); X.tag(TRD[0], "Жолооны татуурга (урт нь тоуг тохируулна, M14×1.5)");
  const rack = cylA(X, 0.025, 0.9, X.mat("#64748b", { m: 0.6 }), "z", 10); rack.position.set(B.xf - 0.2, 0.3, 0); car.g.add(rack);
  const yv = new T.Vector3(0, 1, 0), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), m4 = new T.Matrix4();
  function seg(m, p, q, r) { v1.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); const l = v1.length() || 1e-6; m.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); m.quaternion.setFromUnitVectors(yv, v1.divideScalar(l)); m.scale.set(r, l, r); }
  // жолооны хүрд, тоормос дарагч, хүрдний түгжээ
  const swg = new T.Group(); swg.position.set(B.xf - 1.33, 0.93, -0.37); swg.rotation.set(0, Math.PI / 2, 0); car.g.add(swg);
  const swh = new T.Group(); swg.add(swh); swh.add(new T.Mesh(new T.TorusGeometry(0.19, 0.022, 8, 28), X.mat("#111827", { r: 0.6 }))); const sbar = boxC(X, 0.36, 0.03, 0.02, X.mat("#111827")); swh.add(sbar);
  const smk = boxC(X, 0.03, 0.06, 0.03, X.mat("#facc15", { e: "#facc15", ei: 0.6 })); smk.position.y = 0.19; swh.add(smk); X.tag(swh, "Жолооны хүрд: шар тэмдэг — төвийн байрлал");
  const lockT = boxC(X, 0.05, 0.5, 0.05, X.mat("#eab308")); lockT.position.set(B.xf - 1.55, 0.7, -0.37); lockT.rotation.z = 0.5; car.g.add(lockT); X.tag(lockT, "Жолооны хүрдний түгжээ (төвд түгжинэ)");
  const brkT = boxC(X, 0.6, 0.04, 0.04, X.mat("#eab308")); brkT.position.set(B.xf - 1.15, 0.42, -0.37); brkT.rotation.z = -0.35; car.g.add(brkT); X.tag(brkT, "Тоормосны дөрөө дарагч");
  // камерын багана (2 камер), туяа
  const TX = CX + B.L * K + 1.6, camG = new T.Group(); camG.position.set(TX, 0, 0); X.g.add(camG);
  const post = cylA(X, 0.12, 3.4, X.mat("#1f2937", { m: 0.5 }), "y", 12); post.position.y = 1.7; camG.add(post); const cbar = boxC(X, 0.16, 0.16, 6.4, X.mat("#334155", { m: 0.5 })); cbar.position.y = 3.3; camG.add(cbar);
  const CAMP = [-1, 1].map((sd) => { const c = boxC(X, 0.34, 0.26, 0.26, X.mat("#0f172a", { m: 0.4 })); c.position.set(0, 3.3, sd * 3.1); camG.add(c); const l = cylA(X, 0.07, 0.06, X.mat("#38bdf8", { e: "#38bdf8", ei: 0.8 }), "x", 12); l.position.set(-0.19, 3.3, sd * 3.1); camG.add(l); X.tag(c, "Стерео камер (3D дүрслэл): зорилтот хавтангуудын байрлалыг хэмжинэ"); return new T.Vector3(TX - 0.2, 3.3, sd * 3.1); });
  const bp = new Float32Array(24), bgeo = new T.BufferGeometry(); bgeo.setAttribute("position", new T.BufferAttribute(bp, 3)); const bmat = new T.LineBasicMaterial({ color: X.col("#22d3ee"), transparent: true, opacity: 0.3 }), beams = new T.LineSegments(bgeo, bmat); beams.frustumCulled = false; X.g.add(beams);
  const bd = board(X, 7.4, 3.7, { y: 4.0, px: 1280 }); X.add(bd.g, 0.6, 0, -4.6); X.tag(bd.scr.mesh, "Суултын консол: 4 дугуйн заалт, үзүүлэлт (ногоон/улаан), урьдчилсан шалгалт, дугуйн элэгдэл");
  const lbS = X.label("", [TX - 0.6, 4.1, 0], { cls: "big" });

  /* ---- дүрслэл: дугуйн байрлал (тоу/камберыг томруулж), тавцан, татуурга, туяа ---- */
  let bL = 0, bR = 0, rollX = 0, swAng = 0;
  function vis() { trueAll(); const E = +P.ex || 1, b0 = -steer() / AS.isw;
    for (let i = 0; i < 4; i++) { const w = G.W[i], t = TR[i], wg = WH[i].g, beta = w.f ? (anim?.k === "swing" ? (i ? bR : bL) : b0) : 0;
      pose(E * t.toe, E * t.cam, w.f ? t.cas : 0, w.f ? t.sai : 0, w.s, beta, Fw); v1.fromArray(Fw.h); v2.fromArray(Fw.m); v3.set(w.s * Fw.a[0], w.s * Fw.a[1], w.s * Fw.a[2]); m4.makeBasis(v1, v2, v3); wg.quaternion.setFromRotationMatrix(m4);
      const c = C0[i]; if (!w.f) { wg.position.set(c[0], c[1], c[2]); continue; }
      const gp = GP[i], kp = KP[i]; gp[0] = c[0] + B.rw * Math.tan(t.cas * D2R); gp[1] = 0; gp[2] = w.s * (ZW - 0.02); kp[0] = Fw.k[0]; kp[1] = Fw.k[1]; kp[2] = Fw.k[2];
      tv[0] = c[0] - gp[0]; tv[1] = c[1]; tv[2] = c[2] - gp[2]; rod(tv, kp, beta * D2R, tv); wg.position.set(gp[0] + tv[0], tv[1], gp[2] + tv[2]);
      tv[0] = gp[0] - kp[0] * 0.05; tv[1] = -0.05 * kp[1]; tv[2] = gp[2] - kp[2] * 0.05; tv2[0] = gp[0] + kp[0] * 1.05; tv2[1] = kp[1] * 1.05; tv2[2] = gp[2] + kp[2] * 1.05; seg(KL[i], tv, tv2, 0.012);
      tv[0] = gp[0] + kp[0] * 0.5; tv[1] = kp[1] * 0.5; tv[2] = gp[2] + kp[2] * 0.5; tv2[0] = gp[0] + kp[0] * 0.95; tv2[1] = kp[1] * 0.95; tv2[2] = gp[2] + kp[2] * 0.95; seg(ST[i], tv, tv2, 0.035);
      tv[0] = wg.position.x - 0.16 * Fw.h[0] - 0.13 * Fw.a[0]; tv[1] = wg.position.y - 0.16 * Fw.h[1] - 0.13 * Fw.a[1] - 0.02; tv[2] = wg.position.z - 0.16 * Fw.h[2] - 0.13 * Fw.a[2];
      tv2[0] = B.xf - 0.2; tv2[1] = 0.3; tv2[2] = w.s * 0.45 + 0.16 * Math.sin(beta * D2R); seg(TRD[i], tv2, tv, 0.014); turn[i].rotation.y = beta * D2R; }
    rack.position.z = 0.16 * Math.sin((anim?.k === "swing" ? (bL + bR) / 2 : b0) * D2R); swh.rotation.z = (anim?.k === "swing" ? -(bL + bR) / 2 * AS.isw : steer()) * D2R;
    lockT.visible = !!P.lock; brkT.visible = !!P.brk; }
  function beamUpd() { for (let i = 0; i < 4; i++) { const c = CAMP[G.W[i].s > 0 ? 1 : 0]; TG[i].getWorldPosition(v1); const o = i * 6; bp[o] = c.x; bp[o + 1] = c.y; bp[o + 2] = c.z; bp[o + 3] = v1.x; bp[o + 4] = v1.y; bp[o + 5] = v1.z; } bgeo.attributes.position.needsUpdate = true; }

  /* ---- консол ---- */
  const inS = (v, sp) => Math.abs(v - sp[0]) <= sp[1] + 1e-9, GRN = "#4ade80", RED = "#f87171", GRY = "#94a3b8";
  function live() { if (!meas) return null; readAll(G.W.some((w) => w.play > 1.2) ? rj.g : null); return RD; }
  function casLive(f) { return swR ? TR[f].cas + swR.w[f].e : null; }
  function tread(g, x, y, w, h, cd, outerLeft) {
    const d = [1, 1, 1, 1, 1]; if (cd.includes("in")) { d[4] = 0.2; d[3] = 0.6; } if (cd.includes("out")) { d[0] = 0.2; d[1] = 0.6; } if (cd.includes("sh")) { d[0] = d[4] = 0.35; }
    const rw = w / 5; for (let r = 0; r < 5; r++) { const rr2 = outerLeft ? r : 4 - r, c = Math.round(lerp(160, 40, d[r])); g.fillStyle = `rgb(${c},${c},${c + 8})`; g.fillRect(x + rr2 * rw + 3, y, rw - 6, h);
      if (cd.includes("cup")) { g.fillStyle = "rgba(203,213,225,0.55)"; for (let k = 0; k < 4; k++) g.fillRect(x + rr2 * rw + 3, y + 10 + k * h / 4 + (r % 2) * 12, rw - 6, h / 10); }
      if (cd.includes("fo") || cd.includes("fi")) { g.strokeStyle = "#e2e8f0"; g.lineWidth = 2; const sg = (cd.includes("fo") ? 1 : -1) * (outerLeft ? 1 : -1); for (let k = 0; k < 7; k++) { const yy = y + 8 + k * h / 7; g.beginPath(); g.moveTo(x + rr2 * rw + 4, yy + (sg > 0 ? 8 : 0)); g.lineTo(x + rr2 * rw + rw - 4, yy + (sg > 0 ? 0 : 8)); g.stroke(); } } }
    if (cd.includes("dg")) { g.strokeStyle = "rgba(226,232,240,0.7)"; g.lineWidth = 6; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x, y + k * h / 3); g.lineTo(x + w, y + k * h / 3 + h / 4); g.stroke(); } }
    txt(g, outerLeft ? "гадна" : "дотор", x + 4, y + h + 14, { f: F(16, 700), c: "#94a3b8" }); txt(g, outerLeft ? "дотор" : "гадна", x + w - 4, y + h + 14, { f: F(16, 700), c: "#94a3b8", a: "right" }); }
  function drawBoard() {
    const R = live(), cs0 = swR ? casLive(0) : null, cs1 = swR ? casLive(1) : null, key = R ? R.map((r) => `${r.toe.toFixed(2)},${r.cam.toFixed(2)}`).join("|") + `${nf(cs0, 2)}${nf(cs1, 2)}` : "-";
    const k2 = `${key}|${pre}|${comp}|${!!swR}|${P.lock}|${P.brk}|${measN}|${P.cor}`; if (k2 === bdK) return; bdK = k2;
    bd.scr.set((g, W, H) => { g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H);
      txt(g, "3D суултын стенд · Седан (MacPherson / олон холбоост)", 20, 30, { f: F(28, 800), c: "#e2e8f0" });
      txt(g, `Runout: ${comp ? "нөхсөн ✓" : "нөхөөгүй ✗"} · Хүрд: ${P.lock ? "төвд түгжсэн ✓" : "түгжээгүй"} · Тоормос: ${P.brk ? "дарсан ✓" : "чөлөөтэй"}`, 20, 68, { f: F(22, 700), c: comp ? "#86efac" : "#fbbf24" });
      g.strokeStyle = "#475569"; g.lineWidth = 3; rr(g, 300, 130, 160, 440, 40); g.stroke(); txt(g, "▲ урд", 380, 112, { f: F(20, 800), c: "#cbd5e1", a: "center" });
      const pos = [[20, 120], [500, 120], [20, 400], [500, 400]];
      for (let i = 0; i < 4; i++) { const w = G.W[i], [bx, by] = pos[i], wx = i % 2 ? 470 : 260, wy = w.f ? 190 : 440, E = 12;
        g.save(); g.translate(wx + 15, wy + 40); g.rotate(R ? -w.s * R[i].toe * E * D2R : 0); g.fillStyle = P.cor === COR[i][0] ? "#38bdf8" : "#334155"; g.fillRect(-15, -40, 30, 80); g.restore();
        g.fillStyle = "#111827"; rr(g, bx, by, 240, w.f ? 250 : 150, 12); g.fill(); txt(g, COR[i][1], bx + 12, by + 24, { f: F(22, 800), c: P.cor === COR[i][0] ? "#38bdf8" : "#e2e8f0" });
        const ln = (n, v, sp, y, u = "°") => { txt(g, n, bx + 12, by + y, { f: F(20, 700), c: "#94a3b8" }); txt(g, v == null ? "—" : `${v >= 0 ? "+" : ""}${v.toFixed(2)}${u}`, bx + 228, by + y, { f: F(24, 800), c: v == null ? GRY : sp == null || inS(v, sp) ? GRN : RED, a: "right" }); };
        ln("Тоу", R ? R[i].toe : null, w.f ? AS.ft : AS.rt, 62); ln("Камбер", R ? R[i].cam : null, w.f ? AS.fc : AS.rc, 98);
        if (w.f) { ln("Кастер", i ? cs1 : cs0, AS.fk, 134); ln("SAI", swR && swR.brk ? swR.w[i].sai : null, AS.fs, 170); ln("IA = SAI + γ", swR && swR.brk && R ? swR.w[i].sai + R[i].cam : null, null, 206); }
        else txt(g, `тоу ${AS.rt[0]} ± ${AS.rt[1]}°, камбер ${AS.rc[0]} ± ${AS.rc[1]}°`, bx + 12, by + 132, { f: F(18, 600), c: "#64748b" }); }
      if (R) { const th = (R[2].toe - R[3].toe) / 2, ft = R[0].toe + R[1].toe, rt = R[2].toe + R[3].toe, xc = R[0].cam - R[1].cam;
        txt(g, `Түлхэлт ψ ${th >= 0 ? "+" : ""}${th.toFixed(2)}°`, 380, 350, { f: F(22, 800), c: Math.abs(th) <= AS.thr ? GRN : RED, a: "center" });
        txt(g, `Нийт тоу: урд ${ft.toFixed(2)}° · хойд ${rt.toFixed(2)}°`, 380, 600, { f: F(20, 700), c: "#cbd5e1", a: "center" }); txt(g, `Камберын зөрүү ${xc.toFixed(2)}°${swR ? ` · кастерын ${(cs0 - cs1).toFixed(2)}°` : ""}`, 380, 628, { f: F(20, 700), c: Math.abs(xc) <= AS.cross ? "#cbd5e1" : RED, a: "center" }); }
      else txt(g, "Хэмжилт хийгээгүй", 380, 350, { f: F(22, 800), c: GRY, a: "center" });
      g.fillStyle = "#111827"; rr(g, 770, 96, 490, 200, 12); g.fill(); txt(g, "Урьдчилсан шалгалт", 786, 120, { f: F(22, 800), c: "#e2e8f0" });
      txt(g, "p, бар   h, мм   люфт", 1250, 120, { f: F(18, 700), c: "#94a3b8", a: "right" });
      for (let i = 0; i < 4; i++) { const w = G.W[i], y = 156 + i * 34; txt(g, COR[i][0], 786, y, { f: F(20, 800), c: "#cbd5e1" });
        txt(g, pre ? `${w.pr.toFixed(2)}     ${w.h.toFixed(0)}     ${w.play.toFixed(1)} мм` : "—", 1250, y, { f: F(20, 700), c: pre && (w.pr < 2.1 || w.play > 1.0 || Math.abs(w.h - (w.f ? 372 : 386)) > 10) ? RED : "#cbd5e1", a: "right" }); }
      txt(g, "Дугуйн элэгдэл (гишгүүр, дээрээс)", 786, 322, { f: F(20, 800), c: "#e2e8f0" });
      for (let i = 0; i < 4; i++) { const x = 786 + (i % 2) * 245, y = 344 + Math.floor(i / 2) * 150; tread(g, x, y, 220, 96, wear[i], G.W[i].s < 0); txt(g, `${COR[i][0]}: ${wear[i].length ? WEARN[wear[i][0]] : "жигд"}`, x, y + 130, { f: F(16, 700), c: wear[i].length ? "#fca5a5" : "#86efac" }); } });
  }

  /* ---- үйлдлүүд ---- */
  const fx = (v) => (v == null || !Number.isFinite(v) ? "—" : `${v >= 0 ? "+" : ""}${v.toFixed(2)}`);
  function doPre() { pre = true; G.W.forEach((w, i) => X.row(["Урьдчилсан", COR[i][0], "—", "—", "—", "—", "—", `p ${w.pr.toFixed(2)} бар · h ${w.h.toFixed(0)} мм · люфт ${w.play.toFixed(1)} мм`])); X.step(0); bdK = ""; }
  function doMeas() {
    if (!meas && comp) compFirst = true; readAll(rn.g); measN++; const v = RD.map((r) => ({ toe: r.toe, cam: r.cam })), th = (v[2].toe - v[3].toe) / 2;
    meas = { v, th, lock: !!P.lock, comp, n: measN }; const stg = measN === 1 ? "Анхны" : `Хэмжилт ${measN}`;
    v.forEach((r, i) => X.row([stg, COR[i][0], fx(r.toe), fx(r.cam), i < 2 && swR ? fx(casLive(i)) : "—", i < 2 && swR?.brk ? fx(swR.w[i].sai) : "—", i < 2 && swR?.brk ? fx(swR.w[i].sai + r.cam) : "—", i === 3 ? `ψ = ${fx(th)}° · хүрд ${P.lock ? "түгжсэн" : "түгжээгүй"}` : i === 0 && !comp ? "runout нөхөөгүй!" : ""]));
    if (!comp) X.note("Runout нөхөөгүй — заалтад обудын цохилтын алдаа орсон", true); X.step(measN === 1 ? 3 : 5); if (nAdj && P.lock) X.step(4); beamT = 1.2; setChart(); bdK = "";
  }
  function swingEnd() { swR = swingCalc(); const w = swR.w;
    w.forEach((r, f) => X.row(["Кастер ±20°", COR[f][0], "—", fx(TR[f].cam), fx(r.cas), swR.brk ? fx(r.sai) : "—", swR.brk ? fx(r.ia) : "—", `сонгодог τ ≈ ${nf(r.cl, 2)}° · TOOT ${nf(swR.toot[f ? 1 : 0], 1)}°`]));
    if (!swR.brk) X.note("Тоормосны дөрөө дарагчгүй — эргүүлэхэд дугуй өнхөрч SAI, кастер буруу гарна", true); X.step(2); setChart(); bdK = ""; }
  function setChart() {
    const cv = P.cv || "dev"; X.plotClear();
    if (cv === "sw") { X.chartCfg({ x: "Жолоодлогын өнцөг β, ° (+ зүүн)", y: "Камбер γ, °", type: "line", fit: false, xr: [-20, 20], yr: null, lines: [], series: [{ n: "FL", c: "#2563eb" }, { n: "FR", c: "#dc2626" }] }); if (swR) { X.plotSet(0, swR.cur[0]); X.plotSet(1, swR.cur[1]); } }
    else if (cv === "toot") { X.chartCfg({ x: "Дотор дугуйн өнцөг, °", y: "Гадна дугуйн өнцөг, °", type: "line", fit: false, xr: [0, 40], yr: [0, 40], lines: [], series: [{ n: "Аккерман 100 %", c: "#64748b" }, { n: "Зүүн эргэлт: FR", c: "#dc2626" }, { n: "Баруун эргэлт: FL", c: "#2563eb" }] });
      const a = [], l = [], r = []; for (let i = 0; i <= 40; i += 2) { a.push([i, +(i ? Math.atan(1 / (1 / Math.tan(i * D2R) + AS.TR / AS.WB)) * R2D : 0).toFixed(2)]); if (swR) { l.push([i, +(ackO(i) - G.W[1].tt * i / 20).toFixed(2)]); r.push([i, +(ackO(i) - G.W[0].tt * i / 20).toFixed(2)]); } } X.plotSet(0, a); X.plotSet(1, l); X.plotSet(2, r); }
    else { X.chartCfg({ x: "Үзүүлэлт (т — тоу, к — камбер, с — кастер)", y: "(утга − нэрлэсэн) / хүлцэл", type: "line", fit: false, xr: null, yr: [-4, 4], lines: [{ y: 1, c: "#dc2626" }, { y: -1, c: "#dc2626" }], series: [] });
      const R = live(); if (!R) return; const L2 = [];
      const add = (n, v, sp) => { if (v == null) return; const d = clamp((v - sp[0]) / sp[1], -4, 4); L2.push([n, +d.toFixed(2), Math.abs(d) <= 1 ? "#16a34a" : "#dc2626"]); };
      add("FL-т", R[0].toe, AS.ft); add("FR-т", R[1].toe, AS.ft); add("FL-к", R[0].cam, AS.fc); add("FR-к", R[1].cam, AS.fc); if (swR) { add("FL-с", casLive(0), AS.fk); add("FR-с", casLive(1), AS.fk); }
      add("RL-т", R[2].toe, AS.rt); add("RR-т", R[3].toe, AS.rt); add("RL-к", R[2].cam, AS.rc); add("RR-к", R[3].cam, AS.rc); add("ψ", (R[2].toe - R[3].toe) / 2, [0, AS.thr]); X.bars(L2); }
  }
  function verdict() {
    if (!meas) { X.note("Эхлээд хэмжилт хийнэ үү", true); return; } const R = live(); trueAll();
    const chk = [["FL тоу", R[0].toe, AS.ft], ["FR тоу", R[1].toe, AS.ft], ["FL камбер", R[0].cam, AS.fc], ["FR камбер", R[1].cam, AS.fc], ["RL тоу", R[2].toe, AS.rt], ["RR тоу", R[3].toe, AS.rt], ["RL камбер", R[2].cam, AS.rc], ["RR камбер", R[3].cam, AS.rc], ["Түлхэлт ψ", (R[2].toe - R[3].toe) / 2, [0, AS.thr]], ["Камберын зөрүү", R[0].cam - R[1].cam, [0, AS.cross]]];
    if (swR) chk.push(["FL кастер", casLive(0), AS.fk], ["FR кастер", casLive(1), AS.fk], ["Кастерын зөрүү", casLive(0) - casLive(1), [0, AS.cross]]);
    const bad = chk.filter((c) => !inS(c[1], c[2])), okN = chk.length - bad.length;
    pose(TR[0].toe, TR[0].cam, TR[0].cas, TR[0].sai, -1, 0, Fw); const tl = Math.atan2(Fw.h[2], Fw.h[0]) * R2D; pose(TR[1].toe, TR[1].cam, TR[1].cas, TR[1].sai, 1, 0, Fw); const trr = Math.atan2(-Fw.h[2], Fw.h[0]) * R2D;
    const psiT = (TR[2].toe - TR[3].toe) / 2, swOff = AS.isw * (psiT - (tl - trr) / 2), dg = pickOf(DG, P.dg, "none"), dOk = dg === G.fault, w = G.W[G.fs], ws = COR[G.fs][0];
    const sc = (pre ? 10 : 0) + (compFirst ? 15 : 0) + (swR?.brk ? 10 : 0) + (nAdj && !adjNoLock ? 10 : 0) + (Math.abs(swOff) <= 2 ? 5 : 0) + Math.round(30 * okN / chk.length) + (dOk ? 20 : 0);
    const EV = { ok: "SAI, IA хоёр талд ойролцоо, биеийн өндөр, даралт, люфт хэвийн — зөвхөн тохируулга алдагдсан.",
      bend: `${ws}: SAI хэвийн боловч камбер ба IA = SAI + γ нөгөө талаас ≈ ${nf(G.W[1 - G.fs].cam0 - w.cam0, 1)}° бага → тулгуур эсвэл гол нугарсан. Эксцентрикээр камберыг «засах» нь гэмтлийг нууна — эд ангийг солино.`,
      lca: `${ws}: SAI бага, камбер их, IA хэвийн → доод гар нугарсан эсвэл подрамник шилжсэн (SAI/камбер/IA хүснэгт).`,
      spring: `${ws}: биеийн өндөр ${nf(w.h, 0)} мм (нөгөө тал ≈ ${nf(G.W[1 - G.fs].h, 0)}) → пүрш суусан; камбер, кастер өөрчлөгдөнө. Пүршийг сольж биеийн өндрийг сэргээсний дараа л тохируулна.`,
      tierod: `TOOT: 20°-д гадна дугуйн өнцөг хоёр эргэлтэд ${nf(swR ? Math.abs(swR.toot[0] - swR.toot[1]) : w.tt, 1)}°-аар зөрнө (хүлцэл ≈ 0.5°) → ${ws} жолооны гар нугарсан; тоуг тохируулж болох ч эргэлтийн тоу засагдахгүй.`,
      bush: `${ws}: люфт ${nf(w.play, 1)} мм, заалт тогтворгүй, гишгүүр хонхойсон → втулк/шаровойг сольсны дараа хэмжинэ.`,
      rear: `Түлхэлтийн өнцөг их, хойд эксцентрикийн нөөц хүрэлцэхгүй; хойд дугуйд ташуу элэгдэл → хойд тэнхлэгийн суурь шилжсэн (их биеийн хэмжилт).`,
      press: `${ws}: даралт ${nf(w.pr, 2)} бар (≈ 2.4 байх) → хоёр мөрөөр элэгдэж, машин тэр тал руу татна; геометрийн гэмтэл биш.` };
    let h = `<b>Оноо: ${sc}/100.</b> Тохируулах ${chk.length} үзүүлэлтээс ${okN} хүлцэлд` + (bad.length ? ` (хэтэрсэн: ${bad.map((c) => `${c[0]} ${fx(c[1])}°`).join(", ")})` : "") + ".";
    h += ` Шулуун явахад жолооны хүрдний хазайлт ≈ <b>${nf(swOff, 1)}°</b>${Math.abs(swOff) > 2 ? " — хэт их: тоуг хүрдийг төвд түгжиж, түлхэлтийн шугамд харьцуулан тохируулна" : " — хэвийн"}.`;
    h += `<br>Журам: урьдчилсан шалгалт ${pre ? "✓" : "✗"}, runout хэмжилтээс өмнө ${compFirst ? "✓" : "✗"}, тоормостой кастер эргүүлэлт ${swR?.brk ? "✓" : "✗"}, тоуг хүрд түгжиж тохируулсан ${nAdj && !adjNoLock ? "✓" : "✗"}.`;
    const lt = order.lastIndexOf("t"), lc = Math.max(order.lastIndexOf("c"), order.lastIndexOf("s")); if (lt >= 0 && lc > lt) h += " Тоуг тохируулсны дараа камбер/кастер өөрчилсөн — тоу дахин өөрчлөгдсөн тул дараалал: хойд → кастер → камбер → тоу.";
    h += `<br>Онош: «${DG[dg]}» — ${dOk ? "<b>зөв</b>" : `<b>буруу</b>; зөв нь «${DG[G.fault]}»`}. ${EV[G.fault]}`;
    X.result(h); X.step(5);
  }

  const I = {
    title: "3D дугуйн суултын стенд: runout нөхөлт, кастер эргүүлэлт, тоу/камбер/SAI/IA, түлхэлтийн өнцөг, тохируулга ба элэгдлээр оношлох",
    goal: "Дөрвөн дугуйн 3D (камерт) суултын стенд дээр машиныг <b>урьдчилан шалгаж</b> (даралт, биеийн өндөр, люфт), зорилтот хавтангийн <b>runout-ыг нөхөж</b>, тоормос түгжин <b>±20° кастер эргүүлэлтээр</b> кастер, SAI, багтсан өнцөг (IA), эргэлтийн тоу (TOOT)-г хэмжих; тоу, камбер, <b>түлхэлтийн өнцгийг</b> үзүүлэлттэй харьцуулж, жолооны хүрдийг төвд түгжин хойд → кастер → камбер → тоу дарааллаар <b>тохируулах</b>; SAI/камбер/IA хүснэгт, TOOT ба <b>дугуйн элэгдлийн хэв шинжээр</b> гэмтлийн шалтгааныг оношлох.",
    kit: ["Дөрвөн дугуйн 3D суултын стенд (2 стерео камер, 4 зорилтот хавтан, хавчаар)", "Суултын өргөгч: тэгш гүйдэл, урд эргэх тавцан, хойд гулсах хавтан", "Тоормосны дөрөө дарагч, жолооны хүрдний түгжээ", "Дугуйн даралт хэмжигч, биеийн өндрийн шугам, люфт шалгах хөшүүрэг", "Татуургын түлхүүр, эксцентрик боолт, тулгуурын дээд хавтангийн түлхүүр", "Үйлдвэрийн үзүүлэлтийн мэдээллийн сан"],
    theory: "<p><b>Өнцгүүд</b> (ISO 8855 / SAE J670 нэр томьёо): <b>тоу δ</b> — дугуйн хавтгай ба тэнхлэгийн шугамын өнцөг (+ — урд нь дотогш), <b>камбер γ</b> — дугуйн хавтгайн босоо тэнхлэгтэй өнцөг (+ — дээд хэсэг гадагш), <b>кастер τ</b> ба <b>SAI σ</b> — жолоодлогын эргэлтийн тэнхлэгийн хажуу ба урдаас харсан хазайлт, <b>IA = σ + γ</b>; <b>түлхэлтийн өнцөг</b> ψ = (δ<sub>RL</sub> − δ<sub>RR</sub>)/2 — хойд тэнхлэгийн түлхэлтийн шугам; урд дугуйн дундаж чиглэл φ = (δ<sub>FL</sub> − δ<sub>FR</sub>)/2 → шулуун явахад хүрдний хазайлт ≈ i<sub>s</sub>(ψ − φ), i<sub>s</sub> ≈ 15.5.</p>" +
      "<p><b>Хэмжилт:</b> зорилтот хавтангийн байрлал → дугуйн хүрээ (h, a). Обудын цохилт (runout) нь тоу/камберт e·sin(θ+φ) алдаа өгөх тул машиныг түлхэж нөхнө. Кастерыг шууд хэмжихгүй: дугуйг k тэнхлэгийг тойрон ±20° эргүүлэхэд камбер өөрчлөгдөнө — сонгодог томьёо τ ≈ (γ<sub>−20</sub> − γ<sub>+20</sub>)/(2 sin 20°); 3D стенд хоёр байрлалын харьцангуй эргэлт R = F₊F₋ᵀ-ийн тэнхлэгээс k-г шууд олно: τ = atan(−k<sub>x</sub>/k<sub>y</sub>), σ = atan(∓k<sub>z</sub>/k<sub>y</sub>) (тоормос түгжээгүй бол дугуй өнхөрч алдаа өгнө). Эргэлтийн тоу: cot δ<sub>о</sub> − cot δ<sub>д</sub> ≈ t/l (Аккерман).</p>" +
      "<p><b>Тохируулга:</b> татуурга 1 эргэлт = 1.5 мм → Δδ ≈ atan(1.5/140) ≈ 0.61°; эксцентрик Δγ = 1.6°·sin θ (тоуд 6 %-ийн хамаарал); дээд хавтангийн ховил 10 мм ≈ 0.95° кастер. <b>Оношлох</b> хүснэгт: SAI хэвийн, камбер ба IA буруу → тулгуур/гол нугарсан; SAI бага, камбер их, IA хэвийн → доод гар/подрамник; биеийн өндөр бага → пүрш. Үзүүлэлт: урд тоу +0.08 ± 0.08°, камбер −0.5 ± 0.5°, кастер 4.5 ± 0.6°, SAI 13 ± 0.8°, хоёр талын зөрүү ≤ 0.5°; хойд тоу +0.15 ± 0.10°, камбер −1.2 ± 0.5°, |ψ| ≤ 0.15° — <i>сургалтын утга</i>; бодит ажилд үйлдвэрийн мэдээллийг ашиглана.</p>",
    safety: "Өргөгчийн механик түгжээг тавьсны дараа доор нь орно; эргэх тавцан, гулсах хавтангийн цоожийг машиныг өргөгчид оруулах/гаргахад заавал түгжинэ. Хавчаарыг обудад бэхэлж, туслах оосроор унахаас хамгаална. Татуургын түгжээ самрыг тохируулгын дараа заасан моментоор чангална. Тохируулгын дараа замын туршилт хийнэ.",
    steps: ["Урьдчилсан шалгалт: даралт, биеийн өндөр, люфт", "Зорилтот хавтанг суулгаж runout нөхөх (түлхэх)", "Тоормос түгжиж кастер эргүүлэлт ±20°: кастер, SAI, IA, TOOT", "Анхны хэмжилт: тоу, камбер, түлхэлтийн өнцөг", "Хүрдийг төвд түгжиж тохируулах: хойд → кастер → камбер → тоу", "Эцсийн хэмжилт, элэгдлийн хэв шинжээр оношилж дүгнэх"],
    params: [
      { k: "cor", n: "Тохируулах дугуй", opts: COR.map(([k, n]) => [k, n]), v: "FL" },
      { k: "ta", n: "Тоу: татуурга (урд) / эксцентрик (хойд)", u: "эрг.", min: -4, max: 4, step: 0.05, v: 0 },
      { k: "ca", n: "Камберын эксцентрик боолт", u: "°", min: -90, max: 90, step: 5, v: 0 },
      { k: "cs", n: "Кастер: дээд хавтангийн шилжилт (урд)", u: "мм", min: -10, max: 10, step: 0.5, v: 0 },
      { k: "lock", n: "Жолооны хүрдийг төвд түгжих", bool: true, v: false },
      { k: "brk", n: "Тоормосны дөрөө дарагч", bool: true, v: false },
      { k: "ex", n: "Өнцгийг 3D-д томруулах", opts: [["1", "×1 (бодит)"], ["10", "×10"], ["25", "×25"]], v: "10" },
      { k: "dg", n: "Онош", opts: Object.entries(DG), v: "none" },
      { k: "cv", n: "График", opts: [["dev", "Үзүүлэлтээс хазайлт"], ["sw", "Кастер эргүүлэлт: γ(β)"], ["toot", "Эргэлтийн тоу (Аккерман)"]], v: "dev" },
    ],
    actions: [{ k: "pre", n: "Урьдчилсан шалгалт", icon: "check" }, { k: "comp", n: "Runout нөхөх (түлхэх)", icon: "play" }, { k: "swing", n: "Кастер эргүүлэлт ±20°", icon: "reset" }, { k: "meas", n: "Хэмжих", pri: true, icon: "gauge" }, { k: "chk", n: "Оношилж дүгнэх", icon: "check" }],
    chart: { x: "Үзүүлэлт", y: "(утга − нэрлэсэн) / хүлцэл", type: "line", series: [] },
    cols: ["Алхам", "Дугуй", "Тоу, °", "Камбер, °", "Кастер, °", "SAI, °", "IA, °", "Тэмдэглэл"],
    view: { pos: [3.0, 8.8, 17.0], target: [1.0, 2.8, -1.0] },
    reset() { seed = newSeed(); I._new(); X.result(null); },
    _new() { G = alGen(seed); wear = alWear(G); rn = rng(seed ^ 0x5eed); rj = rng(seed ^ 0x7a7); adj = COR.map(() => ({ t: 0, c: 0, s: 0 })); pre = comp = compFirst = adjNoLock = false; swR = meas = null; measN = nAdj = 0; order = []; anim = null; rollX = 0; car.g.position.x = CX; WH.forEach((w) => (w.spin.rotation.z = 0)); I._sync(); setChart(); dirty = true; bdK = ""; },
    _sync() { const a = adj[COR.findIndex((c) => c[0] === P.cor)] || adj[0]; X.setParam("ta", a.t); X.setParam("ca", a.c); X.setParam("cs", a.s); },
    onParam(k) {
      const ci = Math.max(0, COR.findIndex((c) => c[0] === P.cor)), front = ci < 2;
      if (k === "cor") I._sync();
      else if (k === "ta" || k === "ca" || k === "cs") {
        if (anim) X.note("Хөдөлгөөн дууссаны дараа тохируулна уу", true);
        if (k === "cs" && !front) { if (+P.cs) { X.note("Хойд дугуйд кастер тохируулагдахгүй", true); X.setParam("cs", 0); } }
        else { const a = adj[ci], v = num(P[k], k === "ta" ? -4 : k === "ca" ? -90 : -10, k === "ta" ? 4 : k === "ca" ? 90 : 10, 0), kk = k === "ta" ? "t" : k === "ca" ? "c" : "s"; if (a[kk] !== v) { a[kk] = v; nAdj++; order.push(kk); if (order.length > 40) order.shift(); if (kk === "t" && front && !P.lock) adjNoLock = true; } }
        if (meas) setChart(); X.step(4); }
      else if (k === "cv") setChart(); else if (k === "lock" || k === "brk") { if (meas) setChart(); }
      dirty = true; bdK = "";
    },
    onAction(k) {
      if (anim && k !== "chk") { X.note("Хөдөлгөөн дуусахыг хүлээнэ үү", true); return; }
      if (k === "pre") doPre();
      else if (k === "comp") { anim = { k: "comp", t: 0, T: 2.4 }; X.note("Машиныг ≈ 30° буцааж түлхээд эргүүлж байрлуулна"); }
      else if (k === "swing") { if (!comp) X.note("Runout нөхөөгүй байна — кастерын хэмжилтэд нөлөөлнө", true); anim = { k: "swing", t: 0, T: 5.2 }; }
      else if (k === "meas") doMeas(); else if (k === "chk") verdict();
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05);
      if (anim) { anim.t += clamp(dt, 0, 0.2); const u = clamp(anim.t / anim.T, 0, 1);
        if (anim.k === "comp") { rollX = -0.13 * Math.sin(Math.PI * u); car.g.position.x = CX + rollX * K; WH.forEach((w) => (w.spin.rotation.z = -rollX / B.rw)); }
        else { const s = anim.t, b = s < 1.2 ? 20 * ease(s / 1.2) : s < 1.6 ? 20 : s < 3.6 ? 20 - 40 * ease((s - 1.6) / 2) : s < 4.0 ? -20 : -20 + 20 * ease((s - 4.0) / 1.2); bL = b >= 0 ? b : -ackO(-b); bR = b >= 0 ? ackO(b) : b; }
        if (u >= 1) { const kk = anim.k; anim = null; bL = bR = 0; if (kk === "comp") { comp = true; X.step(1); X.note("Runout нөхөгдлөө"); bdK = ""; } else swingEnd(); }
        dirty = true; }
      if (dirty) { dirty = false; vis(); }
      beamT = Math.max(0, beamT - st); bmat.opacity = 0.25 + 0.6 * Math.max(beamT > 0 ? Math.abs(Math.sin(beamT * 12)) : 0, anim ? 0.4 : 0); beamUpd();
      if (I._g(dt)) { drawBoard(); setL(lbS, anim ? (anim.k === "comp" ? "Runout нөхөж байна…" : `Кастер эргүүлэлт: β = ${nf(bL, 1)}°`) : `${COR.find((c) => c[0] === P.cor)?.[1] || ""} · хүрд ${P.lock ? "түгжсэн" : nf(steer(), 1) + "°"}`); }
    },
    _g: gate(5),
    read() {
      const R = meas ? live() : null;
      return [["Тохиолдол (seed)", String(seed % 10000)], ["Runout нөхөлт", comp ? "хийсэн" : "хийгээгүй"], ["Жолооны хүрд", P.lock ? "төвд түгжсэн" : `${nf(steer(), 1)}°`],
        ["FL / FR тоу", R ? `${fx(R[0].toe)} / ${fx(R[1].toe)}` : "—", "°"], ["FL / FR камбер", R ? `${fx(R[0].cam)} / ${fx(R[1].cam)}` : "—", "°"], ["FL / FR кастер", swR ? `${fx(casLive(0))} / ${fx(casLive(1))}` : "—", "°"], ["Түлхэлт ψ", R ? fx((R[2].toe - R[3].toe) / 2) : "—", "°"], ["Хэмжилт", String(measN)]];
    },
    busy: () => !!anim,
    snap: () => ({ seed, adj: adj.map((a) => [a.t, a.c, a.s]), f: [pre, comp, compFirst, adjNoLock, !!swR, !!swR?.brk].map((b) => (b ? 1 : 0)), n: measN, na: nAdj, ord: order.slice(-40), m: meas ? meas.v.map((r) => [+r.toe.toFixed(3), +r.cam.toFixed(3)]) : null, ml: meas ? [meas.lock ? 1 : 0, meas.comp ? 1 : 0] : null }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = (s.seed >>> 0) || seed; I._new();
      if (Array.isArray(s.adj)) s.adj.slice(0, 4).forEach((a, i) => { if (!Array.isArray(a)) return; adj[i].t = num(a[0], -4, 4, 0); adj[i].c = num(a[1], -90, 90, 0); adj[i].s = i < 2 ? num(a[2], -10, 10, 0) : 0; });
      const f = Array.isArray(s.f) ? s.f : []; [pre, comp, compFirst, adjNoLock] = [0, 1, 2, 3].map((i) => !!f[i]); measN = Math.round(num(s.n, 0, 999, 0)); nAdj = Math.round(num(s.na, 0, 1e6, 0));
      order = Array.isArray(s.ord) ? s.ord.filter((x) => x === "t" || x === "c" || x === "s").slice(-40) : [];
      if (f[4]) { const b = P.brk; P.brk = !!f[5]; swR = swingCalc(); P.brk = b; }
      if (Array.isArray(s.m) && s.m.length === 4 && s.m.every(Array.isArray)) { const v = s.m.map((r) => ({ toe: num(r[0], -10, 10, 0), cam: num(r[1], -10, 10, 0) })), ml = Array.isArray(s.ml) ? s.ml : []; meas = { v, th: (v[2].toe - v[3].toe) / 2, lock: !!ml[0], comp: !!ml[1], n: measN }; }
      I._sync(); setChart(); dirty = true; bdK = "";
    },
    dispose() { disposeCar(car); [ttex, gtex].forEach((t) => t.dispose()); [tpm, gmat, bmat].forEach((m) => m.dispose()); [cg, tgg, bgeo].forEach((g) => g.dispose()); },
  };
  return I;
};

L.sim("vtest", (X, mode, sub) => (M[mode] || M.bsfc)(X, sub));
})();
