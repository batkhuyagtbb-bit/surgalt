/* surgalt.mn — лабораторийн хөдөлгүүр «cheng»: химийн инженерчлэл (ангилал chemeng; «Химийн инженерчлэлийн үндэс, нэгж процесс» хөтөлбөр, үйлдвэрийн дадлага).
   reactor — пилот реакторын шугам: batch, 1–4 CSTR цуваа, PFR (ороомог хоолой) — дизайн тэгшитгэл, Левеншпилийн график F_A0/(−r_A)–X,
             адиабат ΔT_ад ба CSTR+PFR хослол, batch-ийн бүтээмжийн оновч; эхлүүлэлтийн динамик (RK4), гаралтын дээжээр дизайныг шалгах
   heat    — химийн процессын дулаан солилцоо: давхар хоолойт стенд дээр Вильсоны график (h_i ба h_o-г ялгах), тос/глицериныг халааж, хөргөж
             Сидер–Тейтийн (μ_b/μ_w)^0.14 илтгэгчийг тааруулах; хутгууртай реактор: хүрэм, дотоод ороомог, гадаад хүрээ (Re_хут → h → U → UA),
             үечилсэн халаалт/хөргөлтийн ln θ – t шугамаас UA, масштаб ихсэхэд A/V буурах; зэврэлттэй/зуурамтгай орчинд солилцуурын төрөл сонгох
   mass    — Арнольдын эс (Стефаны хоолой): t/Δz – Δz шугамаас D_AB, Фуллерын тооцоотой харьцуулах; нойтон хананы багана: O₂-ийн десорбц → k_L,
             Вивиан–Пиксманы Sh–Re–Sc корреляц, хоёр хальсны онол (NH₃ / SO₂ / O₂ — хийн ба шингэний хальсны хяналт)
   dist    — Отмерын эргэлтийн аппаратаар VLE (T, x, y), γ = yP/(xP°), Ван Лаар/Маргулесийн тааруулалт, азеотроп, 650 мм МУБ (Улаанбаатар);
             үечилсэн ректификац: Рэйлийн тэгшитгэл, тогтмол R ба тогтмол x_D горим, фракцийн хуваарь, уурын зарцуулалт
   flow    — Рейнольдсын шилжилт (оролтын үймээн), Колбрукийн тэгшитгэлээр ε-г хэмжилтээс тааруулах, холбоосын K ба L/D (Crane TP-410),
             хий–шингэний хоёр фазын горимын зураг (Мандхейн), Локхарт–Мартинелли–Чисхолм, хавхлагын Cv (IEC 60534-2-1, choked flow)
   ctrl    — экзотерм хүрэмтэй CSTR: ван Хеердений диаграмм (Q_gen/Q_rem), Якобианы хувийн утга, split-range халаах/хөргөх, сонгогчтой
             override (хөргөлтийн хүчин чадлын хязгаараар тэжээл хасах), шугамжуулсан загвараар Боде (GM, PM) ба Найквистийн шалгуур (Z = N + P)
   ads     — идэвхжүүлсэн нүүрс: үечилсэн изотерм (Ленгмюр, Фрейндлих тааруулалт), баганын нэвтрэлтийн муруй (адвекц + LDF), Томас/Бохарт–Адамс,
             MTZ, EBCT, нүүрсний зарцуулалт, уураар сэргээх мөчлөгийн багтаамжийн алдагдал
   pfd     — аммиакийн синтезийн контур: ISA-5.1 тэмдэглэгээтэй P&ID холболт, чөлөөний зэрэг, рецикл–purge–байпасын материал ба энергийн баланс,
             урагдсан урсгал (tear) дээр шууд орлуулалт ба Вегштейний хурдасгал
   safety  — LPG/реакторын хэсэг: HAZOP (зангилаа, удирдах үг) → LOPA (IPL, PFD, SIL), API 521 галын тохиолдлоор PSV хэмжээлэлт (API 520, 526),
             хийн мэдрэгчийн сценарийн хамралт (ISA-TR84.00.07), усан сангийн шаталт ба BLEVE-ийн цацрагийн аюулын зай
   twin    — реактор + солилцуур + сепаратор + рецикл: «үйлдвэр» ба «ихэр» загвар (RK4), мэдрэгчийн өгөгдлөөр катализаторын идэвх ба UA-г
             Гаусс–Ньютоноор тааруулах, KPI (гарц, кВт·ц/т, OEE), what-if таамаглал, үлдэгдлийн CUSUM-аар гажиг/мэдрэгчийн шилжилт илрүүлэх
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (тоног төхөөрөмжийг масштабтай загвараар); тооцоо SI ба мэргэжлийн нэгжээр.
   Кадр бүрд геометр, материал үүсгэхгүй; канвасыг ≤ 10 Гц; санамсаргүй тоо — seed-тэй mulberry32 (snap/load-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, RG = 8.314, GR = 9.81, TK = 273.15;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)).replace("-", "−"); };
const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
const sci = (v, d = 2) => { if (!Number.isFinite(v)) return "—"; if (v === 0) return "0"; const e = Math.floor(Math.log10(Math.abs(v))); if (e >= -2 && e <= 3) return nf(v); return (v / 10 ** e).toFixed(d) + "·10" + String(e).split("").map((c) => SUP[c]).join(""); };
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const has = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; let str = String(s); if (o.mw) while (str.length > 3 && c.measureText(str).width > o.mw) str = str.slice(0, -2) + "…"; c.fillStyle = o.c || "#e2e8f0"; c.fillText(str, x, y); }
// мини график (HMI дэлгэц): ser = [{pts, c, w, dash}], o = {xr, yr, title, xl, yl}
function miniPlot(c, x0, y0, w, h, ser, o = {}) {
  c.save(); c.fillStyle = o.bg || "#0b1220"; c.fillRect(x0, y0, w, h);
  const Lm = 62, B = o.xl ? 44 : 30, Tp = o.title ? 30 : 10, pw = w - Lm - 12, ph = h - B - Tp;
  let [xa, xb] = o.xr || [0, 1], [ya, yb] = o.yr || [0, 1]; if (!(xb > xa)) xb = xa + 1; if (!(yb > ya)) yb = ya + 1;
  const XX = (v) => x0 + Lm + (v - xa) / (xb - xa) * pw, YY = (v) => y0 + Tp + ph - (v - ya) / (yb - ya) * ph;
  c.strokeStyle = "#1f2a3d"; c.lineWidth = 1;
  for (let i = 0; i <= 4; i++) { const yy = y0 + Tp + ph * i / 4; c.beginPath(); c.moveTo(x0 + Lm, yy); c.lineTo(x0 + Lm + pw, yy); c.stroke(); txt(c, nf(yb - (yb - ya) * i / 4), x0 + Lm - 6, yy, { a: "right", f: F(16, 600), c: "#94a3b8" }); }
  for (let i = 0; i <= 4; i++) { const xx = x0 + Lm + pw * i / 4; c.beginPath(); c.moveTo(xx, y0 + Tp); c.lineTo(xx, y0 + Tp + ph); c.stroke(); txt(c, nf(xa + (xb - xa) * i / 4), xx, y0 + Tp + ph + 13, { a: "center", f: F(16, 600), c: "#94a3b8" }); }
  if (o.title) txt(c, o.title, x0 + 10, y0 + 15, { f: F(18), c: "#e2e8f0", mw: w - 20 });
  if (o.xl) txt(c, o.xl, x0 + Lm + pw / 2, y0 + h - 10, { a: "center", f: F(16, 600), c: "#cbd5e1" });
  c.save(); c.beginPath(); c.rect(x0 + Lm, y0 + Tp, pw, ph); c.clip();
  for (const s of ser) { if (!s.pts || s.pts.length < 1) continue; c.strokeStyle = s.c; c.fillStyle = s.c; c.lineWidth = s.w || 2.6; c.setLineDash(s.dash || []);
    if (s.dots) for (const p of s.pts) { c.beginPath(); c.arc(XX(p[0]), YY(p[1]), 5, 0, TAU); c.fill(); }
    else { c.beginPath(); s.pts.forEach((p, i) => (i ? c.lineTo(XX(p[0]), YY(p[1])) : c.moveTo(XX(p[0]), YY(p[1])))); c.stroke(); } }
  c.setLineDash([]); c.restore(); c.restore();
  return { X: XX, Y: YY };
}
function barH(c, x, y, w, h, f, col, bg = "#1e293b") { c.fillStyle = bg; c.fillRect(x, y, w, h); c.fillStyle = col; c.fillRect(x, y, w * clamp(fin(f), 0, 1), h); }

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _p = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _one = T ? new T.Vector3(1, 1, 1) : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
function own(X, hex, o = {}) {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.5, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.vc) m.vertexColors = true; return m;
}
function mergeG(gs) {
  let nv = 0, ni = 0; for (const g of gs) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni); let ov = 0, oi = 0;
  for (const g of gs) {
    const n = g.attributes.position.count; pos.set(g.attributes.position.array, ov * 3); nor.set(g.attributes.normal.array, ov * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, ov * 2);
    if (g.index) { const a = g.index.array; for (let k = 0; k < a.length; k++) idx[oi + k] = a[k] + ov; oi += a.length; } else { for (let k = 0; k < n; k++) idx[oi + k] = ov + k; oi += n; }
    ov += n; g.dispose();
  }
  const m = new T.BufferGeometry(); m.setAttribute("position", new T.BufferAttribute(pos, 3)); m.setAttribute("normal", new T.BufferAttribute(nor, 3)); m.setAttribute("uv", new T.BufferAttribute(uv, 2)); m.setIndex(new T.BufferAttribute(idx, 1)); return m;
}
// шулуун хэсгүүдтэй хоолой (тохой — бөмбөрцөг), нэг draw call: pts — [[x,y,z],…]
function pipeG(pts, r, seg = 10) {
  const gs = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (len < 1e-4) continue;
    const g = new T.CylinderGeometry(r, r, len, seg, 1, true); _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); _q.setFromUnitVectors(UPV, _v);
    _m4.compose(_p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), _q, _one); g.applyMatrix4(_m4); gs.push(g);
  }
  for (let i = 1; i < pts.length - 1; i++) { const g = new T.SphereGeometry(r, seg, 6); g.translate(pts[i][0], pts[i][1], pts[i][2]); gs.push(g); }
  return mergeG(gs);
}
function pipe(X, pts, r = 0.05, hex = "#94a3b8", o = {}) { const m = new T.Mesh(pipeG(pts, r), typeof hex === "string" ? X.mat(hex, { m: 0.7, r: 0.35 }) : hex); (o.parent || X.g).add(m); if (o.tag) X.tag(m, o.tag); return m; }
// 2:1 эллипс ёроолтой савны lathe профиль (нийт өндөр h + r)
function headPts(r, h, n = 9) { const p = [], b = r / 2; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI / 2 * i / n; p.push([Math.max(1e-3, r * Math.cos(a)), b + b * Math.sin(a)]); } for (let i = 0; i <= n; i++) { const a = Math.PI / 2 * i / n; p.push([Math.max(1e-3, r * Math.cos(a)), b + h + b * Math.sin(a)]); } return p; }
// босоо даралтат сав: legs — хөлийн өндөр, skirt — юбка; → {g, H (оройн өндөр), y0}
function vvessel(X, r, h, hex, o = {}) {
  const g = new T.Group(), y0 = o.legs || o.skirt || 0, m = o.mat || X.mat(hex, { m: o.m ?? 0.55, r: o.r ?? 0.35 });
  const body = X.lathe(headPts(r, h), m); body.position.y = y0; g.add(body);
  if (o.legs) for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + Math.PI / 4, l = X.cyl(r * 0.06, r * 0.06, y0 + r * 0.3, "#475569", { m: 0.5 }); l.position.set(Math.cos(a) * r * 0.8, 0, Math.sin(a) * r * 0.8); g.add(l); }
  if (o.skirt) g.add(X.cyl(r * 0.96, r * 0.96, o.skirt + r * 0.3, "#64748b", { m: 0.4, r: 0.5 }));
  return { g, H: y0 + h + r, y0, body };
}
// хэвтээ сав (бөмбөр, дулаан солилцуурын их бие): тэнхлэг нь x; → {g}
function hvessel(X, r, len, hex, o = {}) {
  const g = new T.Group(), b = X.lathe(headPts(r, Math.max(0.01, len - r)), o.mat || X.mat(hex, { m: 0.55, r: 0.35 })); b.rotation.z = -Math.PI / 2; b.position.set(-len / 2, 0, 0); g.add(b);
  if (o.saddle !== false) for (const s of [-1, 1]) { const sd = X.box(r * 0.5, r * 1.1, r * 1.5, "#475569", { m: 0.4 }); sd.position.set(s * len * 0.3, -r * 1.1, 0); g.add(sd); }
  return { g };
}
// төвөөс зугтах насос (хөдөлгүүр + эзэлхүүн), тэнхлэг x
function pump(X, hex = "#2563eb") {
  const g = new T.Group(); g.add(X.box(1.3, 0.08, 0.6, "#334155", { m: 0.4 }));
  const mo = X.cyl(0.2, 0.2, 0.6, hex, { m: 0.3, r: 0.4 }); mo.rotation.z = Math.PI / 2; mo.position.set(-0.05, 0.3, 0); g.add(mo);
  const vo = X.cyl(0.26, 0.26, 0.18, "#64748b", { m: 0.6 }); vo.rotation.z = Math.PI / 2; vo.position.set(0.48, 0.32, 0); g.add(vo);
  const nz = X.cyl(0.07, 0.07, 0.25, "#94a3b8", { m: 0.7 }); nz.position.set(0.5, 0.52, 0); g.add(nz);
  return { g };
}
// удирдах хавхлага (мембрант гүйцэтгэгч): set(0..1) — штокийн байрлал
function cvalve(X, hex = "#16a34a") {
  const g = new T.Group(); const bd = X.sphere(0.13, "#475569", { seg: 14 }); bd.scale.set(1.3, 1, 1); g.add(bd);
  for (const s of [-1, 1]) { const fl = X.cyl(0.11, 0.11, 0.04, "#64748b", { m: 0.6 }); fl.rotation.z = Math.PI / 2; fl.position.x = s * 0.2; g.add(fl); }
  const st = X.cyl(0.018, 0.018, 0.4, "#e5e7eb", { m: 0.8 }); st.position.y = 0.08; g.add(st);
  const yk = X.box(0.2, 0.32, 0.04, "#64748b", { m: 0.4 }); yk.position.y = 0.12; g.add(yk);
  const ac = X.lathe([[0.01, 0], [0.2, 0.02], [0.22, 0.08], [0.16, 0.16], [0.01, 0.17]], hex, { r: 0.4 }); ac.position.y = 0.44; g.add(ac);
  return { g, set(v) { st.position.y = 0.08 + clamp(fin(v), 0, 1) * 0.05; } };
}
// хоолой доторх урсгалыг харуулах цэгүүд (Points): set(хурд, дм/с)
function flowDots(X, pts, n, hex, sz = 0.07) {
  const seg = [], cum = [0]; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); seg.push(d); cum.push(cum[i - 1] + d); }
  const tot = cum[cum.length - 1] || 1, a = new Float32Array(n * 3), s = new Float32Array(n), geo = new T.BufferGeometry();
  for (let i = 0; i < n; i++) s[i] = i / n * tot; geo.setAttribute("position", new T.BufferAttribute(a, 3));
  const pm = new T.Points(geo, new T.PointsMaterial({ color: X.col(hex), size: sz, transparent: true, opacity: 0.9, depthWrite: false })); pm.frustumCulled = false; X.g.add(pm);
  let v = 0;
  const upd = (dt) => { if (!pm.visible) return; for (let i = 0; i < n; i++) { s[i] = (s[i] + v * dt) % tot; if (s[i] < 0) s[i] += tot; let k = 0; while (k < seg.length - 1 && cum[k + 1] < s[i]) k++; const f = seg[k] ? (s[i] - cum[k]) / seg[k] : 0, p = pts[k], q = pts[k + 1];
    a[i * 3] = lerp(p[0], q[0], f); a[i * 3 + 1] = lerp(p[1], q[1], f); a[i * 3 + 2] = lerp(p[2], q[2], f); } geo.attributes.position.needsUpdate = true; };
  upd(0); X.anim(upd);
  return { pm, set(sp) { v = fin(sp); pm.visible = Math.abs(v) > 1e-4; } };
}
// ган суурь (skid) — шар захтай
function skid(X, w, d, x = 0, z = 0) {
  X.add(X.box(w, 0.1, d, "#3b4350", { r: 0.8, m: 0.3 }), x, 0, z);
  for (const s of [-1, 1]) { X.add(X.box(w, 0.04, 0.08, "#eab308", { r: 0.6 }), x, 0.1, z + s * (d / 2 - 0.04)); X.add(X.box(0.08, 0.04, d, "#eab308", { r: 0.6 }), x + s * (w / 2 - 0.04), 0.1, z); }
}
// хөлтэй HMI дэлгэц (X.screen): {g, scr}
function stand(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 768, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.z = -0.06; g.add(leg); const ft = X.box(Math.min(1.2, w * 0.5), 0.04, 0.5, "#334155"); ft.position.z = -0.06; g.add(ft); }
  return { g, scr };
}
// tube-ийн дагуух өнгө (vertexColors): setCol(f(t∈[0,1]) → THREE.Color)
function colorTube(X, curvePts, segs, r, rad = 6) {
  const geo = new T.TubeGeometry(new T.CatmullRomCurve3(curvePts.map((p) => new T.Vector3(p[0], p[1], p[2]))), segs, r, rad, false);
  const n = geo.attributes.position.count, ca = new Float32Array(n * 3).fill(0.6); geo.setAttribute("color", new T.BufferAttribute(ca, 3));
  const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.1 }));
  return { mesh, set(fn) { for (let j = 0; j <= segs; j++) { const c = fn(j / segs); for (let k = 0; k <= rad; k++) { const i = (j * (rad + 1) + k) * 3; ca[i] = c.r; ca[i + 1] = c.g; ca[i + 2] = c.b; } } geo.attributes.color.needsUpdate = true; } };
}
// өнгөний шатлал (дулааны зураг): pal(X, ["#..",…]) → (t) → THREE.Color (дахин ашиглагдана)
function pal(X, stops, n = 48) {
  const cs = stops.map((h) => X.col(h)), out = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1) * (cs.length - 1), k = Math.min(cs.length - 2, Math.floor(t)); out.push(cs[k].clone().lerp(cs[k + 1], t - k)); }
  return (t) => out[clamp(Math.round(fin(t) * (n - 1)), 0, n - 1)];
}
const HEAT = ["#1e3a8a", "#0ea5e9", "#22c55e", "#facc15", "#ef4444"];

/* ---------- тоон аргууд ---------- */
// тогтмол алхамтай Рунге–Кутта 4: f(y, dy) — dy-г бөглөнө; m — идэвхтэй хэмжээс; w — урьдчилан хуваарилсан буфер
function rk4ws(n) { return { k1: new Float64Array(n), k2: new Float64Array(n), k3: new Float64Array(n), k4: new Float64Array(n), t: new Float64Array(n) }; }
function rk4(f, y, h, w, m) {
  const { k1, k2, k3, k4, t } = w;
  f(y, k1); for (let i = 0; i < m; i++) t[i] = y[i] + 0.5 * h * k1[i];
  f(t, k2); for (let i = 0; i < m; i++) t[i] = y[i] + 0.5 * h * k2[i];
  f(t, k3); for (let i = 0; i < m; i++) t[i] = y[i] + h * k3[i];
  f(t, k4); for (let i = 0; i < m; i++) y[i] += h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
}
const okArr = (y, m) => { for (let i = 0; i < m; i++) if (!Number.isFinite(y[i])) return false; return true; };
function linfit(pts) {
  const n = pts.length; if (n < 2) return null; let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
  for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; syy += y * y; }
  const d = n * sxx - sx * sx; if (!d) return null; const a = (n * sxy - sx * sy) / d, b = (sy - a * sx) / n, st = syy - sy * sy / n;
  let se = 0; for (const [x, y] of pts) se += (y - a * x - b) ** 2; return { a, b, r2: st > 0 ? 1 - se / st : 1 };
}
// Антуаны тэгшитгэл: P° (мм МУБ) = 10^(A − B/(C + t°C))
const antoine = (a, t) => Math.pow(10, a[0] - a[1] / (a[2] + t));

const M = {};
/* ======================= reactor — реакторын инженерчлэл: batch, CSTR цуваа, PFR, Левеншпилийн график, адиабат ======================= */
M.reactor = (X) => {
  const P = X.p, NP = 80;
  // урвалын систем (сургалтын утга): ord — эрэмбэ, kr — T_r үеийн k (1/мин·(л/моль)^(n−1)), E, dH — Ж/моль, rcp — ρ·c_p, кЖ/(л·К); f/p — тэжээл/бүтээгдэхүүний өнгө
  const RX = {
    anh: { n: "Цууны ангидридын гидролиз (1-р эрэмбэ)", ord: 1, kr: 0.158, Tr: 298.15, E: 46e3, dH: -58e3, rcp: 4.0, f: "#7dd3fc", p: "#fbbf24", an: "дамжуулах чанар, pH" },
    sap: { n: "Этилацетатын шүлтлэг гидролиз (2-р эрэмбэ)", ord: 2, kr: 6.6, Tr: 298.15, E: 41e3, dH: -55e3, rcp: 4.18, f: "#ec4899", p: "#f8fafc", an: "дамжуулах чанар (NaOH)" },
    po: { n: "Пропиленоксидын гидратац (H₂SO₄ катализ)", ord: 1, kr: 0.0158, Tr: 297.15, E: 75.4e3, dH: -84e3, rcp: 3.9, f: "#a5b4fc", p: "#f97316", an: "хийн хроматограф (GC)" },
  };
  const TY = { cstr: "CSTR цуваа", pfr: "PFR (ороомог хоолой)", batch: "Үечилсэн (batch)" };
  let seed = 1, nsm = 0, D = null, spin = 0, dkey = "", dirty = true;
  const S = { on: false, t: 0, n: 1, tau: 1, h: 0.1, Th: 1, batch: false, ty: "cstr", tp: 0 };
  const Y = new Float64Array(NP * 3), W = rk4ws(NP * 3), g10 = gate(10);
  const cS = X.col("#e0f2fe"), cIdle = X.col("#94a3b8"), cF = X.col("#7dd3fc"), cP = X.col("#fbbf24"), cT = X.col("#ffffff");
  const R = () => RX[P.rx] || RX.anh, T0 = () => +P.T0 + TK, c0 = () => Math.max(0.01, +P.c0), FA0 = () => +P.v0 * c0();
  const kT = (T) => R().kr * Math.exp(-R().E / RG * (1 / T - 1 / R().Tr));
  const dTad = () => -R().dH * c0() / (R().rcp * 1000);
  const TX = (x) => T0() + (P.adi ? dTad() * x : 0);
  const rate = (x) => kT(TX(x)) * Math.pow(c0() * Math.max(0, 1 - x), R().ord);
  const lev = (x) => FA0() / Math.max(rate(x), 1e-12);
  function pfrV(a, b, n = 200) { if (b <= a) return 0; const h = (b - a) / n; let s = lev(a) + lev(b); for (let i = 1; i < n; i++) s += lev(a + i * h) * (i % 2 ? 4 : 2); return s * h / 3; }
  // нэг савны тогтворжсон хувирал (хамгийн доод шийд): V·(−r_A(X)) = F_A0·(X − X₀)
  function stageX(x0, V) { let xp = x0, gp = V * rate(x0); for (let i = 1; i <= 200; i++) { const x = x0 + (0.9995 - x0) * i / 200, gg = V * rate(x) - FA0() * (x - x0); if (gg <= 0) return lerp(xp, x, gp / Math.max(gp - gg, 1e-30)); xp = x; gp = gg; } return 0.9995; }
  function series(N, xt) { let lo = 1e-4, hi = 1e7; for (let it = 0; it < 44; it++) { const V = Math.sqrt(lo * hi); let x = 0; for (let i = 0; i < N; i++) x = stageX(x, V); if (x >= xt) hi = V; else lo = V; }
    const xs = [0]; let x = 0; for (let i = 0; i < N; i++) { x = stageX(x, hi); xs.push(x); } return { V: hi, xs }; }
  function ensure() { const k = [P.rx, P.N, P.Xt, P.c0, P.v0, P.T0, P.adi, P.td].join("|"); if (k !== dkey || !D) { dkey = k; design(); } }
  function design() {
    const xt = +P.Xt, r = { xt };
    r.Vc = lev(xt) * xt; r.Vp = pfrV(0, xt); r.ser = [1, 2, 3, 4].map((n) => series(n, xt)); r.Vs = r.ser[+P.N - 1].V * +P.N;
    let xm = 0, fm = lev(0); for (let i = 1; i <= 200; i++) { const x = xt * i / 200, f = lev(x); if (f < fm) { fm = f; xm = x; } }
    r.xm = xm; r.Vcomb = xm > 0.02 ? fm * xm + pfrV(xm, xt) : r.Vp;
    r.tb = r.Vp / +P.v0; let best = 0, tacc = 0, xp = 0; r.prod = [];
    for (let i = 1; i <= 120; i++) { const x = 0.995 * i / 120; tacc += pfrV(xp, x, 8) / +P.v0; xp = x; const pr = c0() * x / ((tacc + +P.td) / 60); r.prod.push([tacc, pr]); if (pr > best) { best = pr; r.xbest = x; r.tbest = tacc; } }
    r.pbest = best; D = r;
  }

  /* ---- 3D: пилот реакторын шугам ---- */
  skid(X, 15.6, 5.2, 0, 0.1);
  const feed = vvessel(X, 0.6, 1.3, "#d1d5db", { legs: 0.45 }); X.add(feed.g, -7.0, 0.1, -1.3); X.tag(feed.g, "TK-100 тэжээлийн сав (A урвалжийн уусмал)");
  const pm = pump(X, "#2563eb"); X.add(pm.g, -6.0, 0.1, 0.9, Math.PI); X.tag(pm.g, "P-101 тунгийн насос — v₀ (FIC-101)");
  const tanks = [];
  for (let i = 0; i < 4; i++) {
    const x = -4.4 + 1.55 * i, g = new T.Group(); X.add(g, x, 0.1, 0.3);
    for (let k = 0; k < 3; k++) { const a = k * TAU / 3, l = X.cyl(0.035, 0.035, 0.45, "#64748b", { m: 0.5 }); l.position.set(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42); g.add(l); }
    const bt = X.lathe([[0.001, 0], [0.3, 0.03], [0.5, 0.1], [0.56, 0.2]], "#cbd5e1", { m: 0.7, r: 0.3 }); bt.position.y = 0.4; g.add(bt);
    const gl = X.cyl(0.56, 0.56, 1.3, X.glass(), { open: true }); gl.position.y = 0.6; gl.renderOrder = 2; g.add(gl);
    const m = own(X, "#e0f2fe", { op: 0.82, r: 0.2 }), lq = new T.Mesh(new T.CylinderGeometry(0.52, 0.52, 1.1, 28).translate(0, 0.55, 0), m); lq.position.y = 0.62; lq.renderOrder = 1; g.add(lq);
    const lid = X.cyl(0.63, 0.63, 0.1, "#9ca3af", { m: 0.7, r: 0.3 }); lid.position.y = 1.9; g.add(lid);
    const gb = X.box(0.28, 0.14, 0.28, "#475569", { m: 0.4 }); gb.position.y = 2.0; g.add(gb);
    const mo = X.cyl(0.14, 0.14, 0.36, "#1d4ed8", { r: 0.4 }); mo.position.y = 2.14; g.add(mo);
    const imp = new T.Group(); g.add(imp); const sh = X.cyl(0.022, 0.022, 1.3, "#e5e7eb", { m: 0.8 }); sh.position.y = 0.7; imp.add(sh);
    for (let k = 0; k < 4; k++) { const b = X.box(0.3, 0.1, 0.025, "#94a3b8", { m: 0.8 }); b.position.set(Math.cos(k * Math.PI / 2) * 0.16, 0.8, Math.sin(k * Math.PI / 2) * 0.16); b.rotation.y = -k * Math.PI / 2; b.rotation.x = 0.6; imp.add(b); }
    X.tag(g, `R-10${i + 1} — хутгууртай сав реактор (CSTR ${i + 1})`);
    if (i < 3) pipe(X, [[x + 0.56, 1.7, 0.3], [x + 0.78, 1.7, 0.3], [x + 0.78, 0.85, 0.3], [x + 0.99, 0.85, 0.3]], 0.045, "#94a3b8", { tag: "Хэт урсгалын хоолой (дараагийн сав руу)" });
    tanks.push({ g, m, lq, imp });
  }
  // PFR — термостатын ваннад ороомог хоолой
  const PX = 2.5, PZ = 0.3, cp = []; for (let i = 0; i <= 180; i++) { const a = i / 180 * 9 * TAU; cp.push([PX + Math.cos(a) * 0.65, 0.45 + i / 180 * 1.5, PZ + Math.sin(a) * 0.65]); }
  const coil = colorTube(X, cp, 360, 0.065, 6); X.g.add(coil.mesh); X.tag(coil.mesh, "PFR-201 — ороомог хоолойт реактор (Ø13 мм, 9 ороодос)");
  const bath = X.cyl(0.95, 0.95, 1.85, own(X, "#bae6fd", { op: 0.12, side: true }), { open: true }); X.add(bath, PX, 0.25, PZ); bath.renderOrder = 2; X.tag(bath, "Термостатын ванн (изотерм) / тусгаарлалт (адиабат)");
  X.add(X.cyl(1.0, 1.0, 0.15, "#475569", { m: 0.4 }), PX, 0.1, PZ);
  // batch — хүрэмтэй шилэн реактор
  const BX = 5.7, BZ = 0.2, bg = new T.Group(); X.add(bg, BX, 0.1, BZ);
  for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.5, l = X.cyl(0.04, 0.04, 0.5, "#64748b", { m: 0.5 }); l.position.set(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6); bg.add(l); }
  const bjm = own(X, "#fdba74", { op: 0.16, side: true }), bj = X.cyl(0.88, 0.88, 1.4, bjm, { open: true }); bj.position.y = 0.55; bj.renderOrder = 2; bg.add(bj);
  const bgl = X.cyl(0.76, 0.76, 1.55, X.glass(), { open: true }); bgl.position.y = 0.5; bgl.renderOrder = 2; bg.add(bgl);
  const bm = own(X, "#e0f2fe", { op: 0.82, r: 0.2 }), blq = new T.Mesh(new T.CylinderGeometry(0.72, 0.72, 1.2, 32).translate(0, 0.6, 0), bm); blq.position.y = 0.55; blq.renderOrder = 1; bg.add(blq);
  const bb = X.lathe([[0.001, 0], [0.4, 0.04], [0.7, 0.14], [0.78, 0.25]], "#cbd5e1", { m: 0.7, r: 0.3 }); bb.position.y = 0.3; bg.add(bb);
  const blid = X.cyl(0.85, 0.85, 0.12, "#9ca3af", { m: 0.7 }); blid.position.y = 2.05; bg.add(blid);
  const bmo = X.cyl(0.18, 0.18, 0.45, "#1d4ed8", { r: 0.4 }); bmo.position.y = 2.17; bg.add(bmo);
  const bimp = new T.Group(); bg.add(bimp); const bsh = X.cyl(0.03, 0.03, 1.5, "#e5e7eb", { m: 0.8 }); bsh.position.y = 0.6; bimp.add(bsh);
  bimp.add(new T.Mesh(pipeG([[-0.6, 1.5, 0], [-0.62, 0.75, 0], [-0.4, 0.62, 0], [0.4, 0.62, 0], [0.62, 0.75, 0], [0.6, 1.5, 0]], 0.03), X.mat("#94a3b8", { m: 0.8, r: 0.3 })));
  X.tag(bg, "R-301 — хүрэмтэй үечилсэн реактор (зангуу хутгуур)");
  // хоолойн сүлжээ: насос → толгой хоолой → реакторууд
  pipe(X, [[-7.0, 0.55, -1.3], [-7.0, 0.42, -1.3], [-7.0, 0.42, 0.9], [-6.62, 0.42, 0.9]], 0.05, "#94a3b8", { tag: "Сорох хоолой" });
  pipe(X, [[-6.5, 0.85, 0.9], [-6.5, 2.75, 0.9], [-6.5, 2.75, -0.75], [5.4, 2.75, -0.75]], 0.05, "#94a3b8", { tag: "Тэжээлийн толгой хоолой" });
  pipe(X, [[-4.1, 2.75, -0.75], [-4.1, 2.75, 0.15], [-4.1, 2.05, 0.15]], 0.04); pipe(X, [[3.15, 2.75, -0.75], [3.15, 0.3, -0.75], [3.15, 0.3, 0.3], [3.15, 0.45, 0.3]], 0.04);
  pipe(X, [[5.4, 2.75, -0.75], [5.4, 2.75, 0.0], [5.4, 2.15, 0.0]], 0.04);
  const fdC = flowDots(X, [[-6.5, 0.85, 0.9], [-6.5, 2.75, 0.9], [-6.5, 2.75, -0.75], [-4.1, 2.75, -0.75], [-4.1, 2.75, 0.15], [-4.1, 2.05, 0.15]], 40, "#38bdf8");
  const fdP = flowDots(X, [[-6.5, 0.85, 0.9], [-6.5, 2.75, 0.9], [-6.5, 2.75, -0.75], [3.15, 2.75, -0.75], [3.15, 0.3, -0.75], [3.15, 0.3, 0.3]], 60, "#38bdf8");
  const hmi = stand(X, 3.9, 2.1, 2.9); X.add(hmi.g, -1.3, 0, -2.5); X.tag(hmi.g, "DCS операторын дэлгэц");
  X.label("CSTR цуваа", [-2.1, 2.7, 0.3]); X.label("PFR", [PX, 2.3, PZ]); X.label("Batch", [BX, 2.75, BZ]);

  /* ---- динамик: эхлүүлэлт (сав бүрд c_A, T, u — A-аас гаралтай нийт концентраци) ---- */
  function mkRun(ty = P.type) {
    const v0 = +P.v0; ensure(); S.ty = ty; S.batch = ty === "batch"; S.t = 0; S.tp = 0;
    if (ty === "cstr") { S.n = +P.N; S.tau = D.ser[S.n - 1].V / v0; S.Th = 5 * S.tau * S.n; }
    else if (ty === "pfr") { S.n = NP; S.tau = D.Vp / v0 / NP; S.Th = 2.2 * S.tau * NP; }
    else { S.n = 1; S.tau = 1; S.Th = D.tb; }
    const kmax = kT(T0() + (P.adi ? dTad() : 0)) * Math.pow(c0(), R().ord - 1);
    S.h = Math.max(1e-4, Math.min(S.batch ? S.Th / 500 : S.tau / 5, 0.25 / Math.max(kmax, 1e-9)));
    Y.fill(0); for (let i = 0; i < S.n; i++) Y[3 * i + 1] = T0(); if (S.batch) { Y[0] = c0(); Y[2] = c0(); }
  }
  function fdyn(y, d) {
    const n = S.n, cf = c0(), q = P.adi ? dTad() / cf : 0, ord = R().ord;
    for (let i = 0; i < n; i++) {
      const c = Math.max(0, y[3 * i]), Tt = clamp(y[3 * i + 1], 200, 800), rr = kT(Tt) * Math.pow(c, ord);
      if (S.batch) { d[0] = -rr; d[1] = q * rr; d[2] = 0; return; }
      const ci = i ? y[3 * i - 3] : cf, Ti = i ? y[3 * i - 2] : T0(), ui = i ? y[3 * i - 1] : cf;
      d[3 * i] = (ci - c) / S.tau - rr; d[3 * i + 1] = (Ti - Tt) / S.tau + q * rr; d[3 * i + 2] = (ui - y[3 * i + 2]) / S.tau;
    }
  }
  const last = () => 3 * (S.n - 1);
  const xout = () => { const u = Y[last() + 2]; return u > 1e-6 ? clamp(1 - Y[last()] / u, 0, 1) : 0; };
  function mix(c, u) { const k = 1 / c0(), fa = clamp(c * k, 0, 1), fp = clamp((u - c) * k, 0, 1), fs = clamp(1 - u * k, 0, 1);
    cT.r = cS.r * fs + cF.r * fa + cP.r * fp; cT.g = cS.g * fs + cF.g * fa + cP.g * fp; cT.b = cS.b * fs + cF.b * fa + cP.b * fp; return cT; }
  function paint() {
    const run = S.t > 0; dirty = false;
    tanks.forEach((tk, i) => { const on = P.type === "cstr" && i < +P.N; tk.lq.visible = on; if (on) tk.m.color.copy(run && S.ty === "cstr" && i < S.n ? mix(Y[3 * i], Y[3 * i + 2]) : cS); });
    if (P.type === "pfr" && S.ty === "pfr" && run) coil.set((t) => { const i = Math.min(NP - 1, (t * NP) | 0); return mix(Y[3 * i], Y[3 * i + 2]); }); else coil.set(() => (P.type === "pfr" ? cS : cIdle));
    blq.visible = P.type === "batch"; bm.color.copy(P.type === "batch" && S.ty === "batch" && run ? mix(Y[0], Y[2]) : cS); bjm.opacity = P.adi ? 0.05 : 0.16;
    fdC.set(S.on && S.ty === "cstr" ? 1.6 : 0); fdP.set(S.on && S.ty === "pfr" ? 1.6 : 0);
    hmi.scr.set((c, Wd, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, Wd, H);
      txt(c, "DCS · пилот реакторын шугам", 16, 22, { f: F(22), c: "#7dd3fc" }); txt(c, R().n, 16, 54, { f: F(18, 600), mw: Wd - 32 });
      const ty = P.type, dz = D || {}, V = ty === "cstr" ? dz.Vs : ty === "pfr" ? dz.Vp : NaN;
      txt(c, `${TY[ty]}${ty === "cstr" ? " × " + P.N : ""}   V = ${nf(V)} л   τ = ${ty === "batch" ? nf(dz.tb) + " мин (t_b)" : nf(V / +P.v0) + " мин"}`, 16, 86, { f: F(18, 600), mw: Wd - 32 });
      txt(c, `T₀ = ${nf(+P.T0, 0)} °C   ΔT_ад = ${nf(dTad(), 1)} K   ${P.adi ? "АДИАБАТ" : "ИЗОТЕРМ"}`, 16, 116, { f: F(18, 600), c: P.adi ? "#fca5a5" : "#86efac" });
      txt(c, run ? `t = ${nf(S.t)} мин   X_гар = ${nf(xout(), 3)}   T_гар = ${nf(Y[last() + 1] - TK, 1)} °C` : "Реактор зогсож байна — «эхлүүлэх»", 16, 148, { f: F(19), c: run ? "#fde68a" : "#94a3b8" });
      const n = S.ty === "cstr" && run ? S.n : 0;
      for (let i = 0; i < n; i++) { const x = 1 - Y[3 * i] / Math.max(Y[3 * i + 2], 1e-9); txt(c, `R-10${i + 1}`, 16, 190 + i * 40, { f: F(17, 600) }); barH(c, 110, 178 + i * 40, Wd - 260, 24, x, "#22c55e"); txt(c, nf(clamp(x, 0, 1), 3), Wd - 140, 190 + i * 40, { f: F(17, 600) }); }
      if (S.ty === "pfr" && run) { const pts = []; for (let i = 0; i < NP; i++) pts.push([(i + 1) / NP, 1 - Y[3 * i] / Math.max(Y[3 * i + 2], 1e-9)]); miniPlot(c, 10, 172, Wd - 20, H - 180, [{ pts, c: "#22c55e" }], { xr: [0, 1], yr: [0, 1], title: "X(z/L) — PFR-ийн уртын дагуух хувирал" }); }
      if (S.ty === "batch" && run) { txt(c, "Хүрмийн горим: " + (P.adi ? "тусгаарласан" : "термостат"), 16, 190, { f: F(17, 600) }); barH(c, 16, 214, Wd - 32, 26, xout(), "#22c55e"); }
    });
  }

  /* ---- график ---- */
  function setChart() {
    ensure(); const cv = P.cv, xt = D.xt;
    if (cv === "lev") {
      const xe = Math.min(0.985, xt + 0.08), curve = []; for (let i = 0; i <= 80; i++) { const x = xe * i / 80; curve.push([x, lev(x)]); }
      const st = [[0, 0]], s = D.ser[+P.N - 1].xs; for (let i = 1; i < s.length; i++) { const f = lev(s[i]); st.push([s[i - 1], f], [s[i], f]); } st.push([s[s.length - 1], 0]);
      const cb = []; if (P.adi && D.xm > 0.02) { const fm = lev(D.xm); cb.push([0, 0], [0, fm], [D.xm, fm]); for (let i = 0; i <= 30; i++) { const x = D.xm + (xt - D.xm) * i / 30; cb.push([x, lev(x)]); } cb.push([xt, 0]); }
      let ym = 0; for (const p of curve) if (p[0] <= xt + 1e-9) ym = Math.max(ym, p[1]);
      X.chartCfg({ x: "Хувирал X", y: "F_A0/(−r_A), л", type: "line", xr: [0, xe], yr: [0, ym * 1.15], series: [{ n: "F_A0/(−r_A)", c: "#2563eb" }, { n: `${P.N}×CSTR (тэгш өнцөгт)`, c: "#e11d48" }, { n: "CSTR→PFR хослол", c: "#16a34a" }], lines: [{ x: xt, n: "X_зорилт", c: "#64748b" }] });
      X.plotSet(0, curve); X.plotSet(1, st); X.plotSet(2, cb);
    } else if (cv === "prod") {
      X.chartCfg({ x: "Урвалын хугацаа t, мин", y: "Бүтээмж, моль/(л·ц)", type: "line", xr: null, yr: null, series: [{ n: "C_A0·X/(t + t_d)", c: "#7c3aed" }], lines: [{ x: D.tbest, n: "оновч", c: "#16a34a" }] });
      X.plotSet(0, D.prod.filter((p) => p[0] <= Math.max(D.tbest * 4, 1)));
    } else X.chartCfg({ x: "Хугацаа, мин", y: "X_гар; θ = (T − T₀)/ΔT_ад", type: "line", xr: null, yr: [0, 1.05], series: [{ n: "X_гар", c: "#16a34a" }, { n: "θ (адиабат)", c: "#e11d48" }], lines: [{ y: +P.Xt, n: "X_зорилт", c: "#64748b" }] });
  }
  function report() {
    ensure(); const d = D, v0 = +P.v0;
    X.row(["CSTR (1 сав)", 1, +nf(d.Vc), +nf(d.Vc / v0), +nf(+P.T0 + (P.adi ? dTad() * d.xt : 0), 1), d.xt, d.xt, "V = F_A0·X/(−r_A)"]);
    d.ser.forEach((s, i) => { if (i) X.row([`CSTR цуваа`, i + 1, +nf(s.V * (i + 1)), +nf(s.V * (i + 1) / v0), "—", d.xt, d.xt, `сав бүр ${nf(s.V)} л; X: ${s.xs.slice(1).map((v) => nf(v, 2)).join(" → ")}`]); });
    X.row(["PFR", "—", +nf(d.Vp), +nf(d.Vp / v0), "—", d.xt, d.xt, "V = F_A0∫dX/(−r_A)"]);
    if (P.adi && d.xm > 0.02) X.row(["CSTR→PFR", 2, +nf(d.Vcomb), +nf(d.Vcomb / v0), "—", d.xt, d.xt, `CSTR X = ${nf(d.xm, 2)} хүртэл (минимум)`]);
    X.row(["Batch", 1, "—", +nf(d.tb), "—", d.xt, d.xt, `оновч: t = ${nf(d.tbest)} мин, X = ${nf(d.xbest, 2)}, ${nf(d.pbest, 3)} моль/(л·ц)`]);
    const best = Math.min(d.Vp, d.Vcomb, d.Vs);
    X.result(`<b>X = ${nf(d.xt, 2)}:</b> нэг CSTR ${nf(d.Vc)} л, ${P.N}×CSTR нийт ${nf(d.Vs)} л, PFR ${nf(d.Vp)} л${P.adi && d.xm > 0.02 ? `, CSTR→PFR ${nf(d.Vcomb)} л` : ""}. ` +
      (P.adi && d.xm > 0.02 ? `Адиабат экзотерм урвалд F_A0/(−r_A) муруй X = ${nf(d.xm, 2)}-д минимумтэй тул эхэнд CSTR (өндөр T-д шууд ажиллана), дараа нь PFR хамгийн бага эзэлхүүн өгнө (${nf(best)} л).` : `n &gt; 0 эрэмбэд муруй өсөх тул PFR хамгийн бага, цувааны тоо N өсөхөд CSTR-ийн нийт эзэлхүүн PFR-т ойртоно.`) +
      ` Batch-ийн оновчтой мөчлөг t = ${nf(d.tbest)} мин (t_d = ${P.td} мин).`);
    X.step(1); if (P.adi) X.step(5);
  }
  function finishRun() {
    const V = S.ty === "cstr" ? D.Vs : S.ty === "pfr" ? D.Vp : NaN;
    X.row([TY[S.ty], S.ty === "cstr" ? S.n : "—", Number.isFinite(V) ? +nf(V) : "—", S.ty === "batch" ? +nf(S.t) : +nf(V / +P.v0), +nf(Y[last() + 1] - TK, 1), +P.Xt, +nf(xout(), 3), "DCS: тогтворжсон төлөв (загвар)"]);
    X.step(3); X.note("Реактор тогтворжлоо — гаралтаас дээж аваарай");
  }

  const I = {
    title: "Химийн реакторын дизайн: batch, CSTR цуваа, PFR — Левеншпилийн график, адиабат температурын өсөлт, пилот шугамын эхлүүлэлт",
    goal: "Шингэн фазын урвалд <b>batch, CSTR, N×CSTR, PFR</b>-ийн дизайн тэгшитгэлээр зорилтот хувирал X-д шаардлагатай эзэлхүүн ба байх хугацааг тооцох; <b>Левеншпилийн график</b> F<sub>A0</sub>/(−r<sub>A</sub>)–X дээр тэгш өнцөгт (CSTR) ба муруй доорх талбай (PFR)-г харьцуулах; адиабат горимд <b>ΔT<sub>ад</sub></b> ба CSTR→PFR хослолыг шинжлэх; пилот реакторыг эхлүүлж тогтворжсон гаралтын дээжээр дизайныг баталгаажуулах; batch-ийн бүтээмжийн оновчтой мөчлөгийг олох.",
    kit: ["Тэжээлийн сав TK-100, мембрант тунгийн насос P-101 (FIC)", "Хутгууртай шилэн CSTR 4 ш (R-101…R-104), хэт урсгалын холболт", "Ороомог хоолойт PFR-201 термостатын ваннд", "Хүрэмтэй үечилсэн реактор R-301 (зангуу хутгуур)", "Дамжуулах чанар хэмжигч, pH метр, GC (дээжийн шинжилгээ)", "DCS, термопар (TT), урсгал хэмжигч"],
    theory: "<p><b>Дизайн тэгшитгэл</b> (тогтмол нягт, F<sub>A0</sub> = v₀C<sub>A0</sub>): batch t = C<sub>A0</sub>∫₀<sup>X</sup>dX/(−r<sub>A</sub>); CSTR V = F<sub>A0</sub>X/(−r<sub>A</sub>)<sub>гар</sub>; PFR V = F<sub>A0</sub>∫₀<sup>X</sup>dX/(−r<sub>A</sub>); N×CSTR — сав бүрд V = F<sub>A0</sub>(X<sub>i</sub> − X<sub>i−1</sub>)/(−r<sub>A</sub>(X<sub>i</sub>)). Левеншпилийн график дээр CSTR — тэгш өнцөгт, PFR — муруй доорх талбай (Fogler, ERE; Levenspiel).</p>" +
      "<p><b>Кинетик:</b> −r<sub>A</sub> = k(T)·C<sub>A</sub><sup>n</sup>, C<sub>A</sub> = C<sub>A0</sub>(1 − X), k = k<sub>r</sub>·exp[−E/R·(1/T − 1/T<sub>r</sub>)] (Аррениус). <b>Адиабат</b> энергийн баланс: T = T₀ + ΔT<sub>ад</sub>·X, ΔT<sub>ад</sub> = (−ΔH<sub>r</sub>)C<sub>A0</sub>/(ρc<sub>p</sub>). Экзотерм адиабатад F<sub>A0</sub>/(−r<sub>A</sub>) нь минимумтэй — минимум хүртэл CSTR, цааш нь PFR хамгийн бага эзэлхүүнтэй.</p>" +
      "<p><b>Batch-ийн бүтээмж:</b> C<sub>A0</sub>X/(t + t<sub>d</sub>), t<sub>d</sub> — дүүргэх, халаах, юүлэх, цэвэрлэх хугацаа; оновч — (0, −t<sub>d</sub>) цэгээс татсан шүргэгч. <b>Эхлүүлэлтийн динамик:</b> сав бүрд dC<sub>A</sub>/dt = (C<sub>A,ор</sub> − C<sub>A</sub>)/τ − r<sub>A</sub>, dT/dt = (T<sub>ор</sub> − T)/τ + ΔT<sub>ад</sub>r<sub>A</sub>/C<sub>A0</sub>; PFR-ийг 80 эсээр (шугамын арга) — тогтмол алхамтай RK4. Кинетикийн тогтмолууд — сургалтын утга.</p>",
    safety: "Цууны ангидрид, пропиленоксид — шатамхай, түлэгдүүлэх, амьсгалын замыг цочроох; татах шүүгээ, нүдний шил, бээлий заавал. Экзотерм урвалыг адиабат горимд эхлүүлэхэд хөргөлтийн нөөц ба аюулгүйн хавхлагыг шалгана (ΔT_ад өндөр бол халалт сарних — thermal runaway). Шилэн реакторын даралтын хязгаарыг (≤ 0.5 бар илүүдэл) хэтрүүлэхгүй; дээж авахдаа хаалт хавхлагыг аажим нээнэ.",
    steps: ["Урвалын систем, C_A0, T₀, v₀, X-ийн зорилтыг сонгоно", "«Дизайн тооцоолох» — Левеншпилийн графикаар CSTR, N×CSTR, PFR, batch-ийг харьцуулна", "Цувааны тоо N-ийг өөрчилж нийт эзэлхүүний бууралтыг ажиглана", "Сонгосон реакторыг эхлүүлж тогтворжсон төлөвт хүргэнэ", "Гаралтаас дээж авч хувирлыг дизайны зорилттой тулгана (±0.02)", "Адиабат горимд ΔT_ад ба CSTR→PFR хослолыг шинжилнэ", "Batch-ийн бүтээмжийн графикаас оновчтой мөчлөгийг олно"],
    params: [
      { k: "rx", n: "Урвалын систем", opts: Object.keys(RX).map((k) => [k, RX[k].n]), v: "anh" },
      { k: "type", n: "Ажиллуулах реактор", opts: Object.keys(TY).map((k) => [k, TY[k]]), v: "cstr" },
      { k: "N", n: "CSTR-ийн тоо (цуваа)", min: 1, max: 4, step: 1, v: 2 },
      { k: "Xt", n: "Зорилтот хувирал X", min: 0.5, max: 0.95, step: 0.01, v: 0.8 },
      { k: "c0", n: "Оролтын концентраци C_A0", u: "моль/л", min: 0.05, max: 2.5, step: 0.05, v: 1 },
      { k: "v0", n: "Эзэлхүүний зарцуулалт v₀", u: "л/мин", min: 0.5, max: 10, step: 0.5, v: 2 },
      { k: "T0", n: "Оролтын температур T₀", u: "°C", min: 15, max: 60, step: 1, v: 25 },
      { k: "adi", n: "Адиабат горим (хүрэмгүй)", bool: true, v: false },
      { k: "td", n: "Batch-ийн туслах хугацаа t_d", u: "мин", min: 10, max: 240, step: 10, v: 60 },
      { k: "cv", n: "График", opts: [["lev", "Левеншпилийн график"], ["dyn", "Эхлүүлэлтийн динамик"], ["prod", "Batch-ийн бүтээмж"]], v: "lev" },
    ],
    actions: [{ k: "des", n: "Дизайн тооцоолох (V, τ)", pri: true, icon: "check" }, { k: "run", n: "Реакторыг эхлүүлэх", icon: "play" }, { k: "smp", n: "Гаралтаас дээж авах", icon: "flask" }, { k: "stop", n: "Зогсоох", icon: "stop" }],
    chart: { x: "Хувирал X", y: "F_A0/(−r_A), л", type: "line", series: [{ n: "F_A0/(−r_A)" }] },
    cols: ["Реактор", "N", "V, л", "τ (t), мин", "T_гар, °C", "X_зорилт", "X", "Тайлбар"],
    view: { pos: [0.4, 6.4, 12.2], target: [0, 1.3, -0.2] },
    reset() { seed = newSeed(); nsm = 0; S.on = false; S.t = 0; S.ty = P.type; cF.copy(X.col(R().f)); cP.copy(X.col(R().p)); D = null; ensure(); setChart(); paint(); X.result(null); },
    onParam(k) {
      if (k === "cv") { setChart(); if (P.cv === "prod") X.step(6); return; }
      if (k === "type" || k === "N") { if (S.on) { S.on = false; X.note("Тохиргоо өөрчлөгдсөн — реакторыг зогсоолоо"); } S.t = 0; S.ty = P.type; }
      if (["rx", "c0", "T0", "adi", "Xt", "v0"].includes(k)) { S.on = false; S.t = 0; }
      if (k === "rx") { cF.copy(X.col(R().f)); cP.copy(X.col(R().p)); }
      ensure(); setChart(); paint(); if (k === "N" && X.rows.length) X.step(2); if (k === "adi" && P.adi) X.step(5);
    },
    onAction(k) {
      if (k === "des") { report(); X.setParam("cv", "lev"); setChart(); }
      else if (k === "run") { mkRun(); S.on = true; X.setParam("cv", "dyn"); setChart(); X.plotClear(); X.note(`${TY[S.ty]}: эхлүүлэлт, тооцоот хугацаа ${nf(S.Th)} мин`); }
      else if (k === "stop") { if (S.on) { S.on = false; X.note("Зогсоолоо"); } dirty = true; }
      else if (k === "smp") {
        if (S.t <= 0) { X.note("Эхлээд реакторыг эхлүүлнэ үү", true); return; }
        const r = rng((seed + 977 * ++nsm) >>> 0), xm = clamp(xout() + r.g() * 0.006, 0, 1), st = S.t >= (S.batch ? S.Th * 0.999 : (S.ty === "pfr" ? 1.5 * S.tau * NP : 3 * S.tau * S.n)), ok = st && Math.abs(xm - +P.Xt) <= 0.02;
        X.row([TY[S.ty], S.ty === "cstr" ? S.n : "—", "—", +nf(S.t), +nf(Y[last() + 1] - TK, 1), +P.Xt, +nf(xm, 3), `дээж №${nsm} (${R().an})${st ? "" : " — тогтворжоогүй"}`]);
        if (ok) { X.step(4); X.result(`<b>Дизайн баталгаажлаа:</b> хэмжсэн X = ${nf(xm, 3)}, зорилт ${P.Xt} (зөрүү ${nf(Math.abs(xm - P.Xt) * 100, 1)} %-ийн нэгж ≤ 2). ${P.adi ? `Гаралтын температур ${nf(Y[last() + 1] - TK, 1)} °C = T₀ + ΔT_ад·X.` : ""}`); }
        else if (st) X.result(`<b>Зөрүү:</b> хэмжсэн X = ${nf(xm, 3)}, зорилт ${P.Xt}. Эзэлхүүн ба τ-г дизайнаар («Дизайн тооцоолох») тохируулсан эсэхийг шалгаарай.`);
      }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); spin += dt * 8; for (const tk of tanks) tk.imp.rotation.y = spin; bimp.rotation.y = spin * 0.5;
      if (S.on) {
        let need = S.Th / 14 * dt, k = 0; const m = 3 * S.n;
        while (need > 1e-12 && k++ < 1500) { const h = Math.min(S.h, need); rk4(fdyn, Y, h, W, m); S.t += h; need -= h; }
        if (!okArr(Y, m)) { mkRun(); S.on = false; X.note("Тооцоо тогтворгүй болов — дахин эхлүүлнэ үү", true); }
        if (P.cv === "dyn" && S.t - S.tp >= S.Th / 160) { S.tp = S.t; X.plot(0, +S.t.toFixed(3), xout()); if (P.adi) X.plot(1, +S.t.toFixed(3), clamp((Y[last() + 1] - T0()) / Math.max(dTad(), 1e-9), 0, 1.2)); }
        if (S.t >= S.Th) { S.on = false; dirty = true; finishRun(); }
      }
      if (g10(dt) && (S.on || dirty)) paint();
    },
    read() {
      const d = D || {}, r = [["k(T₀)", sci(kT(T0())), R().ord === 1 ? "1/мин" : "л/(моль·мин)"], ["ΔT_ад", nf(dTad(), 1), "K"], ["V: CSTR / " + P.N + "×CSTR / PFR", `${nf(d.Vc)} / ${nf(d.Vs)} / ${nf(d.Vp)}`, "л"]];
      if (P.adi && d.xm > 0.02) r.push(["CSTR→PFR (X_мин = " + nf(d.xm, 2) + ")", nf(d.Vcomb), "л"]);
      r.push(["Batch: t / оновчтой t", `${nf(d.tb)} / ${nf(d.tbest)}`, "мин"]);
      if (S.t > 0) r.push(["t / X_гар / T_гар", `${nf(S.t)} мин / ${nf(xout(), 3)} / ${nf(Y[last() + 1] - TK, 1)} °C`]);
      return r;
    },
    busy: () => S.on,
    snap: () => ({ seed, nsm, on: S.on, t: S.t, ty: S.ty, n: S.n, y: Array.from(Y.subarray(0, 3 * S.n)).map((v) => +v.toPrecision(7)) }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; nsm = clamp(+s.nsm | 0, 0, 999);
      cF.copy(X.col(R().f)); cP.copy(X.col(R().p)); ensure();
      if (has(TY, s.ty) && Array.isArray(s.y) && +s.t > 0) {
        const keep = S.ty === s.ty && S.t > 0 && S.n === (s.ty === "cstr" ? +P.N : s.ty === "pfr" ? NP : 1);
        if (!keep) mkRun(s.ty);
        const m = Math.min(3 * S.n, s.y.length); for (let i = 0; i < m; i++) Y[i] = num(s.y[i], 0, 1e4, Y[i]);
        S.t = num(s.t, 0, 1e7, 0); S.tp = S.t; S.on = !!s.on && S.t < S.Th;
      } else { S.on = false; S.t = 0; }
      dirty = true;
    },
  };
  return I;
};

/* ======================= heat — химийн процессын дулаан солилцоо: Вильсон, Сидер–Тейт, хутгууртай реакторын хүрэм/ороомог/хүрээ, солилцуур сонгох ======================= */
M.heat = (X) => {
  const P = X.p;
  // шингэн (сургалтын утга): μ(T) = A·exp(B/T) — Андраде, T — К; ρ, c_p, k — тогтмол
  const FL = {
    w: { n: "Ус", A: 2.26e-6, B: 1786, rho: 990, cp: 4180, k: 0.63 },
    oil: { n: "Эрдэс тос ISO VG 46", A: 2.71e-7, B: 3727, rho: 870, cp: 1950, k: 0.135 },
    gly: { n: "Глицерин 85 %", A: 2.63e-8, B: 4467, rho: 1220, cp: 2700, k: 0.31 },
  };
  const fl = (k) => FL[has(FL, k) ? k : "w"], mu = (f, tc) => f.A * Math.exp(f.B / (clamp(fin(tc, 20), -10, 250) + TK));
  // туршилтын давхар хоолойт стенд E-101 (hairpin, эсрэг урсгал): AISI 316 Ø25.4×1.65 мм, цагираг Ø36.6 мм, L = 2×1.5 м; цагирагт ус 1.2 м/с
  const DI = 0.0221, DO = 0.0254, DS = 0.0366, LT = 3.0, KW = 16, RW = DO * Math.log(DO / DI) / (2 * KW), AO = Math.PI * DO * LT, AIF = Math.PI * DI * DI / 4, AIW = Math.PI * DI * LT;
  const DHA = DS - DO, AAN = Math.PI / 4 * (DS * DS - DO * DO), VAN = 1.2, FHI = 1.04, FHO = 0.92; // FHI, FHO — «бодит» стенд корреляцаас хазайх (сургалтын утга)
  // хоолой доторх Nu: ламинар ба турбулент — Сидер–Тейт, шилжилт — Хаузен; phi = (μ_b/μ_w)^0.14
  function nuST(Re, Pr, phi) {
    const lam = Math.max(3.66, 1.86 * Math.cbrt(Re * Pr * DI / LT)), tur = 0.027 * Math.pow(Re, 0.8) * Math.cbrt(Pr), hau = Math.max(lam, 0.116 * Math.max(Math.pow(Re, 2 / 3) - 125, 0) * Math.cbrt(Pr) * (1 + Math.pow(DI / LT, 2 / 3)));
    return (Re <= 2100 ? lam : Re < 8000 ? hau : Re < 12000 ? lerp(hau, tur, (Re - 8000) / 4000) : tur) * phi;
  }
  const regime = (Re) => (Re < 2100 ? "ламинар" : Re < 1e4 ? "шилжилтийн" : "турбулент");
  // стенд: ε-NTU (эсрэг урсгал), шинж чанар — дундаж T-д; ханын T ба μ_b/μ_w-г эсэргүүцлийн цувралаар давтана
  function rig(fk, v, Tpi, Tsi) {
    const f = fl(fk), sw = FL.w, mp = f.rho * v * AIF, Cp = mp * f.cp, Cs = sw.rho * VAN * AAN * sw.cp, heat = Tsi >= Tpi;
    let Tpo = lerp(Tpi, Tsi, 0.2), Tso = lerp(Tsi, Tpi, 0.1), Tw = (Tpi + Tsi) / 2, r = null;
    for (let it = 0; it < 14; it++) {
      const Tb = (Tpi + Tpo) / 2, Tm = (Tsi + Tso) / 2, mb = mu(f, Tb), Re = f.rho * v * DI / mb, Pr = mb * f.cp / f.k;
      const ma = mu(sw, Tm), hoC = 0.023 * Math.pow(sw.rho * VAN * DHA / ma, 0.8) * Math.pow(ma * sw.cp / sw.k, heat ? 0.3 : 0.4) * sw.k / DHA, ho = FHO * hoC;
      let hi = 0, mw = mb;
      for (let j = 0; j < 4; j++) { mw = mu(f, Tw); hi = FHI * nuST(Re, Pr, Math.pow(mb / mw, 0.14)) * f.k / DI; const Ri = 1 / hi; Tw = Tb + (Tm - Tb) * Ri / (Ri + DI * Math.log(DO / DI) / (2 * KW) + DI / (DO * ho)); }
      const U = 1 / (DO / (DI * hi) + RW + 1 / ho), Cmin = Math.min(Cp, Cs), Cr = Cmin / Math.max(Cp, Cs), ntu = U * AO / Cmin, ex = Math.exp(-ntu * (1 - Cr));
      const Q = (Math.abs(1 - Cr) < 1e-6 ? ntu / (1 + ntu) : (1 - ex) / (1 - Cr * ex)) * Cmin * (Tsi - Tpi);
      Tpo = Tpi + Q / Cp; Tso = Tsi - Q / Cs;
      r = { f, v, mp, Cp, Cs, Re, Pr, hi, ho, hoC, U, Q, Tpi, Tsi, Tpo, Tso, Tb, Tw, mb, mw, heat };
    }
    return r;
  }
  // хутгууртай реактор R-401 (геометр ижил, H = T): C — хүрэм/ороомгийн тогтмол, Np — турбулент чадлын тоо, Kp — ламинар (сургалтын утга)
  const IMP = {
    rt: { n: "Раштоны 6 ирт диск турбин (D = T/3)", s: "Раштон", Cj: 0.54, Cc: 0.87, Np: 5.0, Kp: 70, dT: 1 / 3 },
    pbt: { n: "45° налуу 4 ирт турбин (D = T/3)", s: "Налуу ирт", Cj: 0.44, Cc: 0.70, Np: 1.3, Kp: 50, dT: 1 / 3 },
    anc: { n: "Зангуу (D = 0.9T, саад хавтангүй)", s: "Зангуу", Cj: 0.36, Cc: 0, Np: 0.35, Kp: 300, dT: 0.9 },
  };
  const CFG = { jac: "Хүрэм", coil: "Дотоод ороомог", both: "Хүрэм + ороомог", loop: "Гадаад солилцуурын хүрээ" }, CFS = { jac: "Хүрэм", coil: "Ороомог", both: "Хүр+ор", loop: "Хүрээ" };
  // үйлчилгээ: T_s, эхлэх/зорилтот T, үйлчилгээний талын h — хүрэм, ороомог, E-403 (сургалтын утга)
  const SRV = { heat: { n: "Уураар халаах (0.3 МПа абс, 133.5 °C)", Ts: 133.5, T0: 20, Tf: 80, hj: 8000, hc: 10000, hx: 8000 }, cool: { n: "Эргэлтийн усаар хөргөх (20 °C)", Ts: 20, T0: 80, Tf: 35, hj: 1200, hc: 5000, hx: 3000 } };
  const RF = 3e-4; // бохирдол R_f: процесс 2·10⁻⁴ + үйлчилгээ 1·10⁻⁴ м²К/Вт (сургалтын утга)
  const srv = () => (P.srv === "cool" ? SRV.cool : SRV.heat), cfgK = () => (has(CFG, P.cfg) ? P.cfg : "jac");
  let G = null;
  function ensureG() { const V = num(P.Vr, 0.05, 40, 0.63), Tv = Math.cbrt(4 * V / Math.PI), im = IMP[has(IMP, P.imp) ? P.imp : "rt"];
    G = { V, Tv, im, D: im.dT * Tv, Aj: 1.25 * Math.PI * Tv * Tv, Ac: 6.75 * Math.PI * 0.75 * Tv * Math.PI * 0.041 * Tv, Ax: 6 * V }; }
  const area = (k) => (k === "jac" ? G.Aj : k === "coil" ? G.Ac : k === "both" ? G.Aj + G.Ac : G.Ax), noCoil = (k) => !G.im.Cc && (k === "coil" || k === "both");
  let sh = 0, sp = 1; // side(): процессын талын h ба φ-г энд үлдээнэ (tick-д объект үүсгэхгүй)
  function side(hb, f, mb, tb, Ts, Rw, hs) { sh = 0; sp = 1; if (!(hb > 0)) return 0; let tw = tb, U = 0; for (let j = 0; j < 3; j++) { sp = Math.pow(mb / mu(f, tw), 0.14); sh = hb * sp; U = 1 / (1 / sh + Rw + RF + 1 / hs); tw = tb + U * (Ts - tb) / sh; } return U; }
  const VO = { Re: 0, Pr: 0, Np: 0, Pw: 0, hj: 0, Uj: 0, pj: 1, hc: 0, Uc: 0, hx: 0, Ux: 0, UAl: 0, UA: 0, UAe: 0, wc: 1, mcp: 1 };
  function calcV(tb, cfg) {
    const f = fl(P.fl), S = srv(), N = num(P.rpm, 10, 600, 150) / 60, mb = mu(f, tb), o = VO;
    o.Re = f.rho * N * G.D * G.D / mb; o.Pr = mb * f.cp / f.k; o.Np = G.im.Np + G.im.Kp / Math.max(o.Re, 1); o.Pw = o.Np * f.rho * N ** 3 * G.D ** 5;
    const base = f.k / G.Tv * Math.pow(o.Re, 2 / 3) * Math.cbrt(o.Pr); // Nu = hT/k = C·Re^(2/3)·Pr^(1/3)·φ
    o.Uj = side(G.im.Cj * base, f, mb, tb, S.Ts, 5e-4, S.hj); o.hj = sh; o.pj = sp;
    o.Uc = side(G.im.Cc * base, f, mb, tb, S.Ts, 1.6e-4, S.hc); o.hc = sh;
    o.Ux = side(nuST(f.rho * 1.5 * DI / mb, o.Pr, 1) * f.k / DI, f, mb, tb, S.Ts, RW, S.hx); o.hx = sh; // E-403: хоолойд v = 1.5 м/с
    const Wc = f.rho * G.V / 300 * f.cp; o.UAl = Wc * (1 - Math.exp(-o.Ux * G.Ax / Wc)); // эргэлт ρV/300 с
    o.UA = cfg === "jac" ? o.Uj * G.Aj : cfg === "coil" ? o.Uc * G.Ac : cfg === "both" ? o.Uj * G.Aj + o.Uc * G.Ac : o.UAl;
    o.wc = 2.5 * Math.pow(G.V, 2 / 3) * 4180; o.UAe = S === SRV.cool ? o.wc * (1 - Math.exp(-o.UA / o.wc)) : o.UA; o.mcp = f.rho * G.V * f.cp; return o;
  }
  const lnTh = (S) => Math.log((S.Ts - S.T0) / (S.Ts - S.Tf));
  function tEst(cfg) { const S = srv(); calcV((S.T0 + S.Tf) / 2, cfg); return VO.UAe > 1e-6 ? VO.mcp * lnTh(S) / VO.UAe : Infinity; }
  // солилцуурын төрөл: тохирц 0–3 (сургалтын үнэлгээ)
  const HXT = { stcs: "Кожух-хоолойт (нүүрстөрөгч ган, TEMA)", stal: "Кожух-хоолойт (Hastelloy C-276 / Ti)", ptfe: "PTFE доторлогоотой кожух-хоолойт", graph: "Графит блок (импрегнацлагдсан)", plate: "Жийргэвчтэй хавтант (AISI 316)", spiral: "Спираль", ssh: "Хусуурт гадаргуут (scraped-surface)", dpipe: "Давхар хоолойт (hairpin)" };
  const HXN = { stcs: "өндөр T, P-д тохиромжтой, хямд; зэврэлт ба бохирдолд мэдрэмтгий", stal: "хайлш — хүчтэй хүчил, хлоридод тэсвэртэй; өртөг өндөр", ptfe: "PTFE ≤ 200 °C, ≤ 10–16 бар; бараг бүх химид тэсвэртэй, U бага", graph: "HCl, сул H₂SO₄, хлорт органикт тэсвэртэй; исэлдүүлэгч хүчтэй хүчил, цохилтод эмзэг", plate: "U өндөр, ойрын температур (ΔT ≈ 1–2 K); жийргэвч ≤ 150–180 °C, ≤ 25 бар, хатуу хэсэгт бөглөрнө", spiral: "нэг суваг — өөрөө цэвэрлэгдэнэ, зутан, зуурамтгай; засвар төвөгтэй", ssh: "маш зуурамтгай, талсжих, наалдамхай бүтээгдэхүүн; өртөг, чадал өндөр", dpipe: "жижиг ачаалал, маш өндөр даралт, бүрэн эсрэг урсгал" };
  const HXS = { stcs: "КХ-Ст", stal: "КХ-Hs", ptfe: "PTFE", graph: "Граф", plate: "Хавт", spiral: "Спир", ssh: "Хусуу", dpipe: "2×хол" }, HXK = Object.keys(HXT);
  const SVC = {
    h2so4: ["98 % H₂SO₄ хөргөх (110 → 45 °C)", { stcs: 0, stal: 3, ptfe: 2, graph: 1, plate: 2, spiral: 1, ssh: 0, dpipe: 1 }, "анод хамгаалалттай эсвэл хайлшин кожух-хоолойт; 98 %-д графит исэлдэнэ"],
    hcl: ["20 % HCl ба хлорт органик (80 °C)", { stcs: 0, stal: 1, ptfe: 3, graph: 3, plate: 1, spiral: 1, ssh: 0, dpipe: 1 }, "графит блок эсвэл PTFE; Ti нь HCl-д тэсвэргүй"],
    mazut: ["Мазут М100 уураар халаах (μ ≈ 300 мПа·с)", { stcs: 2, stal: 0, ptfe: 0, graph: 0, plate: 1, spiral: 3, ssh: 1, dpipe: 2 }, "спираль (өндөр турбулент, өөрөө цэвэрлэгдэнэ) эсвэл тосыг кожухын талд хаалттай TEMA"],
    slurry: ["Хатуу хэсэгтэй зуурамтгай зутан (μ > 10 Па·с), ариутгал", { stcs: 0, stal: 0, ptfe: 0, graph: 0, plate: 0, spiral: 2, ssh: 3, dpipe: 1 }, "хусуурт гадаргуут — хана хусагдаж хальс шинэчлэгдэнэ"],
    water: ["Цэвэр ус–ус, их ачаалал, ойрын температур (ΔT ≈ 2 K)", { stcs: 2, stal: 1, ptfe: 0, graph: 0, plate: 3, spiral: 1, ssh: 0, dpipe: 0 }, "хавтант — U 3–5 дахин их, бүрэн эсрэг урсгал"],
    hp: ["Устөрөгчтэй хий–хий, 100 бар, 350 °C", { stcs: 3, stal: 1, ptfe: 0, graph: 0, plate: 0, spiral: 0, ssh: 0, dpipe: 2 }, "Cr–Mo гантай TEMA кожух-хоолойт (API 941 Нельсоны муруй)"],
  };
  const svcK = () => (has(SVC, P.svc) ? P.svc : "h2so4"), hxtK = () => (has(HXT, P.hxt) ? P.hxt : "stcs");
  let dirty = true, sdirty = true, seed = 1, nm = 0, wil = [], vis = [], fitW = null, fitV = null, cur = null, Tpd = 20, Tsd = 20, spin = 0, kz = 0, gz = 0, d0 = 0, rr = rng(1);
  const R = { on: false, t: 0, T: 20, te: 600, spd: 50, tl: 0, n: 0, no: 0 }, NB = 200, RB = new Float64Array(NB * 3), POOL = Array.from({ length: NB }, () => [0, 0]), trPts = [];
  const NZ = 25, ZP = Array.from({ length: NZ }, () => [0, 0]), ZS = Array.from({ length: NZ }, () => [0, 0]), PSER = [{ pts: ZP, c: "#38bdf8" }, { pts: ZS, c: "#f97316" }];
  const TF = [[0, 0], [1, 0]], TSER = [{ pts: trPts, c: "#22c55e" }, { pts: TF, c: "#94a3b8", dash: [8, 6], w: 2 }], g10 = gate(10);
  // стендийн профиль (тогтмол U): ΔT(s) = d0·e^(kz·s), T_p(s) = T₁ + gz·d0·(e^(kz·s) − 1)/kz
  const tpAt = (s) => cur.Tpi + (Math.abs(kz) < 1e-9 ? d0 * s : d0 * (Math.exp(kz * s) - 1) / kz) * gz, tsAt = (s) => tpAt(s) + d0 * Math.exp(kz * s);
  function upd() { cur = rig(P.exp === "wil" ? "w" : P.fl, num(P.v, 0.05, 3, 1), num(P.Tpi, 0, 100, 25), num(P.Tsi, 0, 100, 75)); kz = cur.U * AO * (1 / cur.Cs - 1 / cur.Cp); gz = cur.U * AO / cur.Cp; d0 = cur.Tso - cur.Tpi; sdirty = dirty = true; }

  /* ---- 3D: R-401 (хүрэм, ороомог, саад хавтан, 3 хутгуур), P-402 → E-403 гадаад хүрээ; давхар хоолойт стенд E-101; DCS самбар ---- */
  skid(X, 15.4, 5.0, 0, 0.1);
  const hp = pal(X, HEAT), cSt = X.col("#fb923c"), cCw = X.col("#38bdf8"), cId = X.col("#94a3b8"), cK = X.col("#000000"), cHot = X.col("#ef4444"), cHot2 = X.col("#f59e0b"), cCold = X.col("#2563eb"), cCold2 = X.col("#7dd3fc");
  const RX = -5.3, RZ = 0.25, RY = 0.6, rg = new T.Group(); X.add(rg, RX, RY, RZ);
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + Math.PI / 4; X.add(X.cyl(0.06, 0.07, 0.5, "#475569", { m: 0.5 }), RX + Math.cos(a) * 0.98, 0.1, RZ + Math.sin(a) * 0.98); }
  const ell = (r, b, y) => { const p = []; for (let i = 0; i <= 9; i++) { const a = -Math.PI / 2 + Math.PI / 2 * i / 9; p.push([Math.max(1e-3, r * Math.cos(a)), y + b + b * Math.sin(a)]); } return p; };
  const shM = own(X, "#cbd5e1", { op: 0.3, m: 0.6, r: 0.3, side: true }), shl = X.lathe(headPts(1.0, 1.5), shM); shl.renderOrder = 2; rg.add(shl); X.tag(shl, "R-401 — хутгууртай реактор (AISI 316L, пилот 0.63 м³, 2:1 эллипс ёроол)");
  const jkM = own(X, "#94a3b8", { op: 0.16, side: true }), jk = X.lathe(ell(1.15, 0.575, -0.075).concat([[1.15, 1.75], [1.0, 1.8]]), jkM); jk.renderOrder = 3; rg.add(jk); X.tag(jk, "Хүрэм — уур эсвэл хөргөх ус (MAWP 0.6 МПа)");
  const lqM = own(X, "#93c5fd", { op: 0.72, r: 0.2, side: true }), lq = X.lathe(ell(0.97, 0.485, 0.015).concat([[0.97, 1.7], [0.001, 1.7]]), lqM); lq.renderOrder = 1; rg.add(lq);
  const bfI = new T.InstancedMesh(new T.BoxGeometry(0.12, 1.35, 0.05).translate(0, 0.675, 0), X.mat("#94a3b8", { m: 0.6, r: 0.35 }), 4); rg.add(bfI); X.tag(bfI, "Саад хавтан 4 ш (B ≈ T/12) — эргэлдэх урсгалыг эвдэнэ");
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; _q.setFromAxisAngle(UPV, -a); _m4.compose(_p.set(Math.cos(a) * 0.89, 0.45, Math.sin(a) * 0.89), _q, _one); bfI.setMatrixAt(k, _m4); }
  const cpz = []; for (let i = 0; i <= 162; i++) { const a = i / 162 * 6.75 * TAU; cpz.push([0.72 * Math.cos(a), 0.45 + i / 162, 0.72 * Math.sin(a)]); }
  const coM = own(X, "#d6d3d1", { m: 0.75, r: 0.3, e: "#000000", ei: 0 }), coil = X.tube(cpz, 0.045, coM, { seg: 400 }); rg.add(coil); X.tag(coil, "Дотоод ороомог Ø38 мм, 6¾ ороодос (D_ор = 0.75T)");
  const coL = new T.Mesh(mergeG([pipeG([[0.72, 0.45, 0], [0.52, 0.45, 0], [0.52, 2.75, 0]], 0.04), pipeG([[0, 1.45, -0.72], [0, 2.75, -0.72]], 0.04)]), X.mat("#a8a29e", { m: 0.7, r: 0.35 })); rg.add(coL);
  const ag = new T.Group(); rg.add(ag); const sft = X.cyl(0.035, 0.035, 2.75, "#e5e7eb", { m: 0.8, r: 0.3 }); sft.position.y = 0.3; ag.add(sft); X.tag(ag, "Хутгуур — давтамжийн хувиргагчтай мотор, механик битүүмжлэл");
  const imM = X.mat("#cbd5e1", { m: 0.8, r: 0.3 }), eul = new T.Euler();
  const blades = (n, w, h, rad, pitch) => { const gs = []; for (let k = 0; k < n; k++) { const a = k * TAU / n, g = new T.BoxGeometry(w, h, 0.014); _q.setFromEuler(eul.set(pitch, -a, 0, "YXZ")); _m4.compose(_p.set(Math.cos(a) * rad, 0.6, Math.sin(a) * rad), _q, _one); g.applyMatrix4(_m4); gs.push(g); } return new T.Mesh(mergeG(gs), imM); };
  const rtG = new T.Group(), dsk = X.cyl(0.24, 0.24, 0.02, imM); dsk.position.y = 0.59; rtG.add(dsk, blades(6, 0.13, 0.12, 0.27, 0)); ag.add(rtG);
  const pbG = new T.Group(), hub = X.cyl(0.055, 0.055, 0.12, imM); hub.position.y = 0.54; pbG.add(hub, blades(4, 0.26, 0.09, 0.18, Math.PI / 4)); ag.add(pbG);
  const anc = new T.Mesh(mergeG([pipeG([[-0.82, 1.5, 0], [-0.86, 0.6, 0], [-0.62, 0.2, 0], [0, 0.09, 0], [0.62, 0.2, 0], [0.86, 0.6, 0], [0.82, 1.5, 0]], 0.035), pipeG([[-0.82, 1.5, 0], [0.82, 1.5, 0]], 0.03)]), imM); ag.add(anc);
  const gbx = X.box(0.42, 0.24, 0.42, "#475569", { m: 0.4 }); gbx.position.y = 2.5; rg.add(gbx); const mot = X.cyl(0.19, 0.19, 0.55, "#1d4ed8", { r: 0.4 }); mot.position.y = 2.74; rg.add(mot);
  const tw = X.cyl(0.025, 0.025, 0.85, "#e5e7eb", { m: 0.8 }); tw.position.set(-0.28, 1.58, 0.28); rg.add(tw); X.tag(tw, "TT-401 — Pt100 термо хоолой (савны T)");
  pipe(X, [[RX - 1.12, RY + 1.55, RZ], [RX - 1.55, RY + 1.55, RZ], [RX - 1.55, 3.6, RZ]], 0.05, "#b45309", { tag: "Уур / хөргөх усны оролт (хүрэм) — PI, TI" });
  pipe(X, [[RX + 0.5, RY - 0.02, RZ + 0.6], [RX + 0.5, 0.3, RZ + 1.25], [RX + 1.2, 0.3, RZ + 1.25]], 0.04, "#64748b", { tag: "Конденсат / буцах ус (уурын хавх)" });
  const pl = pump(X, "#2563eb"); X.add(pl.g, -6.3, 0.1, -1.75); X.tag(pl.g, "P-402 — эргэлтийн насос (гадаад хүрээ, ṁ = ρV/300 с)");
  const exh = hvessel(X, 0.3, 2.2, "#94a3b8"); X.add(exh.g, -4.7, 0.43, -2.45); X.tag(exh.g, "E-403 — гадаад хоолойт солилцуур (стендийн хоолой, v = 1.5 м/с)");
  const lpA = [[RX, RY - 0.05, RZ], [RX, 0.28, RZ], [RX, 0.28, -1.75], [-5.75, 0.28, -1.75], [-5.75, 0.42, -1.75]], lpB = [[-5.8, 0.87, -1.75], [-5.8, 1.15, -1.75], [-5.8, 1.15, -2.45], [-5.95, 1.15, -2.45], [-5.95, 0.43, -2.45], [-5.8, 0.43, -2.45]];
  const lpC = [[-3.6, 0.43, -2.45], [-3.45, 0.43, -2.45], [-3.45, 3.25, -2.45], [-3.45, 3.25, -0.1], [-4.85, 3.25, -0.1], [-4.85, 2.95, -0.1]];
  for (const p of [lpA, lpB, lpC]) pipe(X, p, 0.05, "#94a3b8", { tag: "Гадаад хүрээний хоолой (R-401 → P-402 → E-403 → R-401)" });
  const fdL = flowDots(X, lpA.concat(lpB, lpC), 50, "#93c5fd");
  // давхар хоолойт стенд E-101
  const SX0 = -1.9, SX1 = 5.0, SZ0 = 0.6, YL = 1.25, YU = 1.95, BR = (YU - YL) / 2, sp3 = [];
  for (let i = 0; i <= 20; i++) sp3.push([lerp(SX0, SX1, i / 20), YL, SZ0]);
  for (let i = 1; i < 12; i++) { const a = -Math.PI / 2 + Math.PI * i / 12; sp3.push([SX1 + BR * Math.cos(a), YL + BR + BR * Math.sin(a), SZ0]); }
  for (let i = 0; i <= 20; i++) sp3.push([lerp(SX1, SX0, i / 20), YU, SZ0]);
  const itb = colorTube(X, sp3, 240, 0.075, 8), LA = (SX1 - SX0) / (2 * (SX1 - SX0) + Math.PI * BR); X.g.add(itb.mesh); X.tag(itb.mesh, "Дотоод хоолой AISI 316 Ø25.4×1.65 мм — процессын шингэн (өнгө — температур)");
  const xs0 = -1.4, xs1 = 4.7, oshM = own(X, "#fca5a5", { op: 0.25, side: true }), osh = new T.Mesh(mergeG([pipeG([[xs0, YL, SZ0], [xs1, YL, SZ0]], 0.16, 18), pipeG([[xs0, YU, SZ0], [xs1, YU, SZ0]], 0.16, 18)]), oshM);
  osh.renderOrder = 2; X.g.add(osh); X.tag(osh, "Гадна хоолой — цагираг (D_h = 11.2 мм), үйлчилгээний ус 1.2 м/с");
  const flI = new T.InstancedMesh(new T.CylinderGeometry(0.21, 0.21, 0.06, 20), X.mat("#64748b", { m: 0.6, r: 0.35 }), 4); X.g.add(flI);
  [[xs0, YL], [xs1, YL], [xs0, YU], [xs1, YU]].forEach(([x, y], i) => { _q.setFromAxisAngle(_v.set(0, 0, 1), Math.PI / 2); _m4.compose(_p.set(x, y, SZ0), _q, _one); flI.setMatrixAt(i, _m4); });
  const sg = []; for (const x of [-0.9, 1.7, 4.2]) { sg.push(new T.BoxGeometry(0.1, YU - 0.3, 0.1).translate(x, 0.1 + (YU - 0.3) / 2, SZ0 - 0.26)); for (const y of [YL, YU]) sg.push(new T.BoxGeometry(0.1, 0.06, 0.3).translate(x, y - 0.19, SZ0 - 0.12)); }
  X.g.add(new T.Mesh(mergeG(sg), X.mat("#475569", { m: 0.4, r: 0.5 })));
  const tcI = new T.InstancedMesh(new T.SphereGeometry(0.055, 10, 8), X.mat("#facc15", { r: 0.4 }), 6); X.g.add(tcI); X.tag(tcI, "Термопар: T₁/T₂ (хоолой), T₃/T₄ (цагираг), T_w (хананд гагнасан)");
  [[-1.7, YL + 0.08], [-1.7, YU + 0.08], [-1.15, YU + 0.17], [-1.15, YL + 0.17], [1.65, YL + 0.17], [1.65, YU + 0.17]].forEach(([x, y], i) => { _m4.makeTranslation(x, y, SZ0); tcI.setMatrixAt(i, _m4); });
  const pp = pump(X, "#16a34a"); X.add(pp.g, -3.2, 0.1, 0.8); X.tag(pp.g, "P-101 — процессын насос (давтамжийн хувиргагч)");
  const rot = X.cyl(0.085, 0.085, 0.85, X.glass(), { open: true }); rot.renderOrder = 2; X.add(rot, -2.7, 0.95, 0.8); X.tag(rot, "FI-101 ротаметр — хоолой доторх зарцуулалт (v)");
  const flt = X.cyl(0.07, 0.02, 0.1, "#dc2626", { m: 0.4 }); X.add(flt, -2.7, 1.0, 0.8);
  const tk = vvessel(X, 0.42, 0.8, "#d1d5db", { legs: 0.3 }); X.add(tk.g, -3.0, 0.1, -1.2); X.tag(tk.g, "TK-101 — процессын шингэний сав (ус, тос, глицерин)");
  pipe(X, [[-2.7, 0.87, 0.8], [-2.7, 0.95, 0.8]], 0.04); pipe(X, [[-2.7, 1.8, 0.8], [-2.7, 1.88, 0.8], [-2.3, 1.88, 0.8], [-2.3, YL, 0.8], [-2.3, YL, SZ0], [SX0, YL, SZ0]], 0.04, "#94a3b8", { tag: "Процессын оролт (T₁)" });
  pipe(X, [[SX0, YU, SZ0], [-2.5, YU, SZ0], [-2.5, YU, -1.2], [-2.85, YU, -1.2], [-2.85, 1.55, -1.2]], 0.04, "#94a3b8", { tag: "Процессын гаралт (T₂) → TK-101" });
  pipe(X, [[-3.0, 0.42, -1.2], [-3.0, 0.25, -1.2], [-2.45, 0.25, -1.2], [-2.45, 0.25, 0.8], [-2.62, 0.25, 0.8], [-2.62, 0.42, 0.8]], 0.04);
  const thd = X.device({ w: 1.3, h: 1.2, d: 1.0, label: "Термостат", screen: { w: 1.0, h: 0.4, y: 0.92 }, knobs: [[-0.35, 0.45], [0.35, 0.45]] }); X.add(thd.g, -3.4, 0.1, 2.05); X.tag(thd.g, "Термостат — цагирагийн усыг T₃-т барина (халаах/хөргөх)");
  const suM = own(X, "#ef4444", { m: 0.5, r: 0.4 }), reM = own(X, "#f59e0b", { m: 0.5, r: 0.4 });
  pipe(X, [[-3.0, 1.3, 2.05], [-3.0, 2.4, 2.05], [-1.15, 2.4, 2.05], [-1.15, 2.4, SZ0], [-1.15, YU + 0.16, SZ0]], 0.045, suM, { tag: "Цагирагийн усны оролт (T₃)" });
  pipe(X, [[-1.15, YL - 0.16, SZ0], [-1.15, 0.55, SZ0], [-1.15, 0.55, 2.05], [-2.75, 0.55, 2.05]], 0.045, reM, { tag: "Цагирагийн усны гаралт (T₄)" });
  pipe(X, [[4.45, YL + 0.16, SZ0], [4.45, YU - 0.16, SZ0]], 0.045, "#64748b", { tag: "Цагирагуудын холбоос (эсрэг урсгал)" });
  const fdS = flowDots(X, [[-1.15, YU + 0.11, SZ0], [4.45, YU + 0.11, SZ0], [4.45, YL + 0.11, SZ0], [-1.15, YL + 0.11, SZ0]], 60, "#fca5a5", 0.06);
  const hmi = stand(X, 4.6, 2.4, 2.5, { px: 1024 }); X.add(hmi.g, -0.4, 0, -2.45); X.tag(hmi.g, "DCS / DAQ операторын дэлгэц");
  X.label("R-401", [RX, 4.0, RZ]); X.label("E-403", [-3.8, 0.95, -2.45]); X.label("Стенд E-101", [1.55, 2.5, SZ0]);
  function applyVis() { const im = has(IMP, P.imp) ? P.imp : "rt"; rtG.visible = im === "rt"; pbG.visible = im === "pbt"; anc.visible = im === "anc"; coil.visible = coL.visible = bfI.visible = im !== "anc"; }
  const runBtn = () => X.act("run", { n: R.on ? "Зогсоох" : "Савыг халаах / хөргөх", icon: R.on ? "stop" : "play" });

  /* ---- график ---- */
  function setChart() {
    const e = P.exp; if (e !== "sel") X.bars(null);
    if (e === "wil") { X.chartCfg({ x: "1/v^0.8, (с/м)^0.8", y: "10⁴/U_o, м²·К/Вт", type: "scatter", fit: true, logy: false, xr: null, yr: null, lines: [], series: [{ n: "Хэмжилт", c: "#2563eb" }] }); X.plotSet(0, wil.map((w) => [w.x, w.y])); }
    else if (e === "vis") {
      let a = -0.5, b = 0.5; for (const p of vis) { a = Math.min(a, p[0] - 0.05); b = Math.max(b, p[0] + 0.05); } const th = []; for (let i = 0; i <= 24; i++) { const x = lerp(a, b, i / 24); th.push([+x.toFixed(3), +(0.14 * x).toFixed(4)]); }
      X.chartCfg({ x: "lg(μ_b/μ_w): x > 0 — халаах, x < 0 — хөргөх", y: "lg(Nu/Nu₀), Nu₀ — Сидер–Тейт (φ = 1)", type: "scatter", fit: true, logy: false, xr: null, yr: null, lines: [{ x: 0, n: "μ_b = μ_w", c: "#94a3b8" }], series: [{ n: "Хэмжилт", c: "#e11d48" }, { n: "n = 0.14", c: "#94a3b8" }] });
      X.plotSet(0, vis); X.plotSet(1, th);
    } else if (e === "vsl") {
      const S = srv(), k = cfgK(), th = [], pts = [];
      if (!noCoil(k)) { const te = Math.min(R.n ? R.te : tEst(k), 1e6); calcV((S.T0 + S.Tf) / 2, k); const kk = VO.UAe / VO.mcp; for (let i = 0; i <= 15; i++) { const t = te * 1.15 * i / 15; th.push([+(t / 60).toFixed(3), +(kk * t).toFixed(4)]); } }
      X.chartCfg({ x: "t, мин", y: "ln[(T_s − T₀)/(T_s − T)]", type: "scatter", fit: true, logy: false, xr: null, yr: null, lines: [], series: [{ n: "TT-401", c: "#16a34a" }, { n: "Корреляц (T_дунд)", c: "#94a3b8" }] });
      for (let i = 0; i < R.n; i++) pts.push([+(RB[3 * i] / 60).toFixed(3), RB[3 * i + 2]]); X.plotSet(0, pts); X.plotSet(1, th);
    } else { const sv = SVC[svcK()]; X.chartCfg({ x: "Солилцуурын төрөл", y: "Тохирц (0–3)", type: "line", logy: false, fit: false, xr: null, yr: [0, 3], lines: [] }); X.bars(HXK.map((k) => [HXS[k], sv[1][k], k === P.hxt ? "#e11d48" : "#94a3b8"])); }
  }

  /* ---- стенд: хэмжилт, Вильсон, Сидер–Тейт ---- */
  function measure() {
    const e = P.exp; if (e === "vsl") { designRow(); return; } if (e === "sel") { evalSel(); return; }
    if (Math.abs(cur.Tsi - cur.Tpi) < 5) { X.note("T₃ ба T₁-ийн зөрүү ≥ 5 K байх ёстой", true); return; }
    if (Math.abs(Tpd - cur.Tpo) > 0.08 || Math.abs(Tsd - cur.Tso) > 0.08) { X.note("Температур тогтворжоогүй — хүлээнэ үү"); return; }
    const r = rng((seed + 7919 * ++nm) >>> 0), c = cur, f = c.f, t1 = c.Tpi + r.g() * 0.05, t2 = c.Tpo + r.g() * 0.05, t3 = c.Tsi + r.g() * 0.05, t4 = c.Tso + r.g() * 0.05;
    const Q = c.mp * (1 + r.g() * 0.005) * f.cp * (t2 - t1), d1 = t4 - t1, d2 = t3 - t2;
    if (d1 * d2 <= 0 || Math.abs(t2 - t1) < 0.3) { X.note("ΔT хэт бага — хурд эсвэл температурыг өөрчил", true); return; }
    const lm = Math.abs(d1 - d2) < 1e-6 ? d1 : (d1 - d2) / Math.log(d1 / d2), U = Q / (AO * lm);
    if (e === "wil") {
      wil.push({ x: +Math.pow(c.v, -0.8).toFixed(4), y: +(1e4 / U).toFixed(4), v: c.v, re: Math.round(c.Re) }); if (wil.length > 40) wil.shift();
      X.row(["Вильсон", `ус, v = ${nf(c.v, 2)} м/с`, Math.round(c.Re), nf(c.Pr, 2), +nf(Math.abs(Q), 0), +nf(U, 0), "—", `T₁ ${nf(t1, 2)} → T₂ ${nf(t2, 2)}; T₃ ${nf(t3, 2)} → T₄ ${nf(t4, 2)} °C; LMTD ${nf(Math.abs(lm), 2)} K${c.Re < 1e4 ? "; Re < 10⁴ — v^0.8 хүчингүй" : ""}`]); X.step(0);
    } else {
      const Tb = (t1 + t2) / 2, tw = c.Tw + r.g() * 0.1, hm = Math.abs(Q) / (AIW * Math.max(Math.abs(tw - Tb), 0.05)), mb = mu(f, Tb), mw = mu(f, tw), Re = f.rho * c.v * DI / mb, Pr = mb * f.cp / f.k, nu0 = nuST(Re, Pr, 1);
      vis.push([+Math.log10(mb / mw).toFixed(4), +Math.log10(hm * DI / f.k / nu0).toFixed(4)]); if (vis.length > 40) vis.shift();
      const hDB = 0.023 * Math.pow(Re, 0.8) * Math.pow(Pr, c.heat ? 0.4 : 0.3) * f.k / DI;
      X.row(["Сидер–Тейт", `${f.n}, ${c.heat ? "халаах" : "хөргөх"}, v = ${nf(c.v, 2)} м/с`, Math.round(Re), `${nf(Pr, 1)} / ${nf(mb / mw, 2)}`, +nf(Math.abs(Q), 0), +nf(U, 0), +nf(hm, 0),
        `T_w ${nf(tw, 1)} °C; С–Т ${nf(nu0 * Math.pow(mb / mw, 0.14) * f.k / DI, 0)}, φ = 1 үед ${nf(nu0 * f.k / DI, 0)}${Re >= 1e4 ? "; Д–Б " + nf(hDB, 0) : ""} Вт/(м²К) (${regime(Re)})`]); X.step(2);
    }
    setChart();
  }
  function fitWilson() {
    if (wil.length < 3) { X.note("Дор хаяж 3 өөр хурдаар хэмжинэ үү", true); return; }
    const ff = linfit(wil.map((w) => [w.x, w.y / 1e4])); if (!ff || !(ff.a > 0) || !(ff.b > RW)) { X.note("Тааруулалт амжилтгүй — хурдны мужийг өргөсгө (Re > 10⁴)", true); return; }
    const Ci = (DO / DI) / ff.a, hoE = 1 / (ff.b - RW), c1 = rig("w", 1, cur.Tpi, cur.Tsi), sw = FL.w, Pr1 = c1.mb * sw.cp / sw.k;
    const hDB = 0.023 * Math.pow(c1.Re, 0.8) * Math.pow(Pr1, c1.heat ? 0.4 : 0.3) * sw.k / DI, hST = nuST(c1.Re, Pr1, Math.pow(c1.mb / c1.mw, 0.14)) * sw.k / DI;
    fitW = { Ci, hoE, r2: ff.r2 };
    X.row(["Вильсоны тааруулалт", `R² = ${nf(ff.r2, 4)}`, "—", "—", "—", "—", +nf(hoE, 0), `h_i(1 м/с) = ${nf(Ci, 0)} (Д–Б ${nf(hDB, 0)}, С–Т ${nf(hST, 0)}); h_o = ${nf(hoE, 0)} (цагираг, Д–Б ${nf(c1.hoC, 0)})`]);
    X.result(`<b>Вильсоны график:</b> 1/U<sub>o</sub> = ${sci(ff.a)}·v<sup>−0.8</sup> + ${sci(ff.b)} (R² = ${nf(ff.r2, 4)}). Налалтаас h<sub>i</sub> = ${nf(Ci, 0)}·v<sup>0.8</sup> Вт/(м²К) — v = 1 м/с-д Диттус–Бёльтер ${nf(hDB, 0)}, Сидер–Тейт ${nf(hST, 0)} (харьцаа ${nf(Ci / hST, 2)}); огтлолоос 1/h<sub>o</sub> + R<sub>w</sub> → h<sub>o</sub> = ${nf(hoE, 0)} Вт/(м²К), цагирагийн корреляц (D<sub>h</sub> = 11.2 мм) ${nf(c1.hoC, 0)} (зөрүү ${nf((hoE / c1.hoC - 1) * 100, 0)} %). v = 1 м/с үед нийт эсэргүүцлийн ${nf(100 / hoE / (ff.a + ff.b), 0)} %-ийг цагирагийн тал эзэлнэ.`);
    X.step(1);
  }
  function fitVis() {
    if (vis.length < 4) { X.note("Дор хаяж 4 цэг хэмжинэ үү (халаах ба хөргөх)", true); return; }
    let lo = 9, hi = -9; for (const p of vis) { lo = Math.min(lo, p[0]); hi = Math.max(hi, p[0]); }
    if (hi < 0.03 || lo > -0.03) { X.note("Халаах (T₃ > T₁) ба хөргөх (T₃ < T₁) хоёр горимоор хэмжинэ үү", true); return; }
    const ff = linfit(vis); if (!ff) { X.note("Тааруулалт амжилтгүй", true); return; } fitV = { n: ff.a, C: Math.pow(10, ff.b), r2: ff.r2 };
    X.row(["Сидер–Тейтийн тааруулалт", `${vis.length} цэг`, "—", "—", "—", "—", "—", `n = ${nf(ff.a, 3)} (онол 0.14), C/C_ST = ${nf(fitV.C, 3)}, R² = ${nf(ff.r2, 4)}`]);
    X.result(`<b>Зуурамтгай чанарын засвар:</b> lg(Nu/Nu₀) = ${nf(ff.a, 3)}·lg(μ<sub>b</sub>/μ<sub>w</sub>) ${ff.b < 0 ? "−" : "+"} ${nf(Math.abs(ff.b), 3)} (R² = ${nf(ff.r2, 4)}) → илтгэгч n = ${nf(ff.a, 3)} (Сидер–Тейт 0.14), коэффициентын засвар ${nf(fitV.C, 3)}. Хэмжсэн мужид халаах ба хөргөхийн h-ийн харьцаа ${nf(Math.pow(10, (hi - lo) * ff.a), 2)} хүрлээ: халаахад хананы дэргэдэх давхарга шингэрч h өснө, хөргөхөд зузаарч буурна. Зуурамтгай шингэнийг хөргөх солилцуурыг (μ/μ<sub>w</sub>)<sup>0.14</sup>-гүйгээр тооцвол гадаргуу дутна.`);
    X.step(3);
  }
  function autoWil() { if (P.exp !== "wil") goExp("wil"); if (Math.abs(+P.Tsi - +P.Tpi) < 5) X.setParam("Tsi", +P.Tpi > 50 ? +P.Tpi - 40 : +P.Tpi + 40);
    for (const v of [0.5, 0.7, 1.0, 1.4, 1.9, 2.5]) { X.setParam("v", v); upd(); Tpd = cur.Tpo; Tsd = cur.Tso; measure(); } fitWilson(); }
  function autoVis() { if (P.exp !== "vis") goExp("vis"); const v0 = +P.v, a0 = +P.Tpi, b0 = +P.Tsi;
    for (const [tp, ts] of [[25, 85], [85, 25]]) { X.setParam("Tpi", tp); X.setParam("Tsi", ts); for (const v of [0.3, 0.8, 1.5, 2.5]) { X.setParam("v", v); upd(); Tpd = cur.Tpo; Tsd = cur.Tso; measure(); } }
    X.setParam("v", v0); X.setParam("Tpi", a0); X.setParam("Tsi", b0); upd(); Tpd = cur.Tpo; Tsd = cur.Tso; fitVis(); }

  /* ---- реактор: тооцоо, үечилсэн халаалт/хөргөлт, харьцуулалт ---- */
  function designRow() { const k = cfgK(), o = calcV(R.T, k);
    X.row(["Реактор (тооцоо)", `${G.im.s}, N = ${nf(+P.rpm, 0)} эрг/мин, ${fl(P.fl).n}, T = ${nf(R.T, 1)} °C`, Math.round(o.Re), `${nf(o.Pr, 1)} / φ ${nf(o.pj, 3)}`, "—", noCoil(k) || k === "loop" ? "—" : +nf(o.UA / area(k), 0), +nf(k === "coil" ? o.hc : k === "loop" ? o.hx : o.hj, 0),
      `${CFG[k]}; Np = ${nf(o.Np, 2)}, P = ${nf(o.Pw / 1000, 2)} кВт (${nf(o.Pw / 1000 / G.V, 2)} кВт/м³); UA_эф = ${nf(o.UAe / 1000, 2)} кВт/К`]);
    if (o.Re < 400) X.note("Re_хут < 400 — корреляцын хүрээнээс гадуур (ламинар хутгалт)", true); X.step(4); }
  function logPt(S) { if (R.n >= NB) return; const Tm = R.T + rr.g() * 0.1, d = S.Ts - Tm; if (!(Math.abs(d) > 0.05) || (S.Ts - S.T0) / d <= 0) return;
    const y = Math.log((S.Ts - S.T0) / d), i = R.n++, p = POOL[i]; RB[3 * i] = R.t; RB[3 * i + 1] = Tm; RB[3 * i + 2] = y; p[0] = R.t / 60; p[1] = Tm; trPts.push(p);
    if (P.exp === "vsl") X.plot(0, +(R.t / 60).toFixed(3), +y.toFixed(4)); }
  function startRun() {
    const k = cfgK(); if (noCoil(k)) { X.note("Зангуу хутгуур ханын дэргэд эргэдэг — дотоод ороомогтой хамт хэрэглэхгүй. Хүрэм эсвэл гадаад хүрээг сонгоно уу", true); return; }
    const S = srv(); R.te = clamp(fin(tEst(k), 600), 10, 1e6); R.spd = R.te / 12; R.no = (R.no + 1) % 1e6; R.T = S.T0; R.t = 0; R.tl = 0; R.n = 0; trPts.length = 0; rr = rng((seed + 131 * R.no) >>> 0); R.on = true;
    setChart(); runBtn(); dirty = true; X.note(`${CFG[k]}: ${S === SRV.heat ? "халаалт" : "хөргөлт"} эхэллээ, тооцоот хугацаа ${nf(R.te / 60, 1)} мин (×${nf(R.spd, 0)} хурдасгасан)`);
  }
  function finishRun() { const S = srv(); runBtn();
    X.row([S === SRV.heat ? "Үечилсэн халаалт" : "Үечилсэн хөргөлт", `${CFG[cfgK()]}, ${G.im.s}, N = ${nf(+P.rpm, 0)}, V = ${nf(G.V, 2)} м³`, "—", "—", "—", "—", "—", `T: ${S.T0} → ${nf(R.T, 1)} °C, t = ${nf(R.t / 60, 1)} мин (тооцоо ${nf(R.te / 60, 1)} мин)`]);
    X.note("Зорилтот температурт хүрлээ — «Тааруулах / тооцох»-оор UA-г тодорхойл"); }
  function fitRun() {
    if (R.n < 5) { X.note("Халаалт/хөргөлтийн муруйд дор хаяж 5 цэг хэрэгтэй — «Савыг халаах / хөргөх»", true); return; }
    const pts = []; for (let i = 0; i < R.n; i++) pts.push([RB[3 * i], RB[3 * i + 2]]); const ff = linfit(pts); if (!ff || !(ff.a > 0)) { X.note("Тааруулалт амжилтгүй", true); return; }
    const S = srv(), k = cfgK(), A = area(k), o = calcV((S.T0 + S.Tf) / 2, k), UAe = ff.a * o.mcp, UA = S === SRV.cool ? -o.wc * Math.log(Math.max(1e-6, 1 - UAe / o.wc)) : UAe, Ue = UA / A, Up = o.UA / A, tf = o.mcp * lnTh(S) / UAe;
    X.row(["UA (ln θ – t)", `${CFG[k]}, ${S === SRV.heat ? "уур" : "хөргөх ус"}`, "—", "—", "—", k === "loop" ? "—" : +nf(Ue, 0), "—", `налалт ${sci(ff.a)} 1/с, R² ${nf(ff.r2, 4)}; UA_эф ${nf(UAe / 1000, 2)} кВт/К; t(${S.T0}→${S.Tf}) ${nf(tf / 60, 1)} мин`]);
    X.result(`<b>${CFG[k]} (${S === SRV.heat ? "уураар халаах" : "усаар хөргөх"}):</b> ln θ – t шугамын налалт ${sci(ff.a)} 1/с (R² = ${nf(ff.r2, 4)}) → UA<sub>эф</sub> = m·c<sub>p</sub>·налалт = ${nf(UAe / 1000, 2)} кВт/К${S === SRV.cool ? `, Кернээр (хөргөх ус дулаарна) UA = ${nf(UA / 1000, 2)} кВт/К` : ""}; ` +
      (k === "loop" ? `гадаад хүрээг эргэлтийн ṁc<sub>p</sub> = ${nf(o.mcp / 300 / 1000, 2)} кВт/К ба ε хязгаарлана.` : `U = UA/A = ${nf(Ue, 0)} Вт/(м²К), корреляц ${nf(Up, 0)} (зөрүү ${nf((Ue / Up - 1) * 100, 0)} %).`) + ` ${S.T0} → ${S.Tf} °C: ${nf(tf / 60, 1)} мин.${ff.r2 < 0.998 ? " Шугам муруйсан нь U нь μ(T) ба φ-оор температураас хамаарч байгааг илтгэнэ." : ""}`);
    X.step(5);
  }
  function compare() {
    const S = srv(), Tm = (S.T0 + S.Tf) / 2, list = [];
    for (const k of Object.keys(CFG)) { const bad = noCoil(k), o = calcV(Tm, k), t = bad ? NaN : o.mcp * lnTh(S) / o.UAe / 60, A = area(k);
      X.row(["Харьцуулалт", `${CFG[k]}, V = ${nf(G.V, 2)} м³, ${G.im.s}`, Math.round(o.Re), nf(o.Pr, 1), "—", bad || k === "loop" ? "—" : +nf(o.UA / A, 0), "—", bad ? "зангуутай саванд ороомог тавихгүй" : `A = ${nf(A, 2)} м² (A/V = ${nf(A / G.V, 2)} м²/м³), UA_эф = ${nf(o.UAe / 1000, 2)} кВт/К, t = ${nf(t, 1)} мин`]);
      list.push([CFS[k], bad || !Number.isFinite(t) ? 0 : +t.toFixed(1), k === cfgK() ? "#e11d48" : "#94a3b8"]); }
    X.chartCfg({ x: "Дулаан солилцох гадаргуу", y: `t (${S.T0} → ${S.Tf} °C), мин`, type: "line", logy: false, fit: false, xr: null, yr: null, lines: [] }); X.bars(list);
    X.result(`<b>Харьцуулалт (V = ${nf(G.V, 2)} м³, ${S === SRV.heat ? "уураар халаах" : "усаар хөргөх"}):</b> хүрмийн A/V = ${nf(G.Aj / G.V, 2)} м²/м³. Геометр ижлээр 10 дахин томруулахад хүрэм, ороомгийн A/V ${nf(Math.cbrt(10), 2)} дахин буурч хугацаа ойролцоогоор тэр хэмжээгээр уртасна; гадаад хүрээний гадаргуу ба эргэлтийг V-тэй хамт өсгөж болох тул хугацаа бараг тогтмол. Ороомгийн h хүрмийнхээс их (C: ороомог ${G.im.Cc || "—"}, хүрэм ${G.im.Cj}) ч саванд зай эзэлж, цэвэрлэгээ төвөгтэй, зангуутай хамт тавигдахгүй.`);
    X.step(4);
  }
  function evalSel() { const sv = SVC[svcK()], hk = hxtK(), s = sv[1][hk] ?? 0, best = HXK.filter((k) => sv[1][k] === 3).map((k) => HXT[k]).join(", ");
    X.row(["Сонголт", sv[0], "—", "—", "—", "—", "—", `${HXT[hk]}: ${s}/3`]); X.result(`<b>${sv[0]}</b> → ${HXT[hk]}: <b>${s}/3</b> — ${HXN[hk]}. Зөвлөмж: ${best} (${sv[2]}).`); if (s === 3) X.step(6); }

  /* ---- 3D төлөв ба DCS дэлгэц (≤ 10 Гц) ---- */
  function tubeCol(t) { const s = t < LA ? t / LA * 0.5 : t < 1 - LA ? 0.5 : 0.5 + (t - 1 + LA) / LA * 0.5; return hp((tpAt(s) - 10) / 90); }
  function drawHmi(c, W, H) {
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); const e = P.exp;
    if (e === "wil" || e === "vis") {
      const k = cur, st = Math.abs(Tpd - k.Tpo) < 0.08 && Math.abs(Tsd - k.Tso) < 0.08, ph = k.mb / k.mw;
      txt(c, e === "wil" ? "DAQ · Вильсоны график (стенд E-101)" : "DAQ · Сидер–Тейт: зуурамтгай шингэн", 16, 26, { f: F(24), c: "#7dd3fc", mw: W - 32 });
      [`${k.f.n} · v = ${nf(k.v, 2)} м/с`, `ṁ = ${nf(k.mp, 3)} кг/с · Re = ${nf(k.Re, 0)}`, `Pr = ${nf(k.Pr, 1)} · ${regime(k.Re)}`, `T₁ ${nf(k.Tpi, 1)} → T₂ ${nf(Tpd, 2)} °C`, `T₃ ${nf(k.Tsi, 1)} → T₄ ${nf(Tsd, 2)} °C`,
        `T_w = ${nf(k.Tw, 1)} °C, μ_b/μ_w = ${nf(ph, 2)}`, `φ = (μ_b/μ_w)^0.14 = ${nf(Math.pow(ph, 0.14), 3)}`, `Q = ${nf(Math.abs(k.Q), 0)} Вт, U_o = ${nf(k.U, 0)}`, `h_i = ${nf(k.hi, 0)}, h_o = ${nf(k.ho, 0)} Вт/(м²К)`].forEach((s, i) => txt(c, s, 16, 66 + i * 44, { f: F(20, 600), mw: 520 }));
      txt(c, st ? "ТОГТВОРЖСОН — хэмжиж болно" : "Тогтворжиж байна…", 16, H - 24, { f: F(20), c: st ? "#86efac" : "#fde68a", mw: 520 });
      for (let i = 0; i < NZ; i++) { const s = i / (NZ - 1); ZP[i][0] = ZS[i][0] = s * LT; ZP[i][1] = tpAt(s); ZS[i][1] = tsAt(s); }
      PSER[1].c = k.heat ? "#f97316" : "#60a5fa"; const lo = Math.min(k.Tpi, k.Tpo, k.Tsi, k.Tso), hi = Math.max(k.Tpi, k.Tpo, k.Tsi, k.Tso);
      txt(c, "T(z): хоолой (цэнхэр), цагираг", 558, 64, { f: F(18), mw: W - 572 }); miniPlot(c, 548, 80, W - 560, H - 92, PSER, { xr: [0, LT], yr: [Math.floor(lo - 2), Math.ceil(hi + 2)], xl: "z, м (процессын урсгалаар)" });
    } else if (e === "vsl") {
      const S = srv(), k = cfgK(), o = calcV(R.T, k);
      txt(c, "DCS · R-401 хутгууртай реактор", 16, 26, { f: F(24), c: "#7dd3fc", mw: W - 32 });
      [`V = ${nf(G.V, 2)} м³, T = ${nf(G.Tv, 2)} м, D = ${nf(G.D, 2)} м`, `${G.im.s}, N = ${nf(+P.rpm, 0)} эрг/мин`, `Re = ${nf(o.Re, 0)}, Np = ${nf(o.Np, 2)}, P = ${nf(o.Pw / 1000, 2)} кВт`, `Хүрэм: h ${nf(o.hj, 0)}, U ${nf(o.Uj, 0)}, A ${nf(G.Aj, 2)} м²`,
        G.im.Cc ? `Ороомог: h ${nf(o.hc, 0)}, U ${nf(o.Uc, 0)}, A ${nf(G.Ac, 2)} м²` : "Ороомог: тавихгүй (зангуу)", `E-403: U ${nf(o.Ux, 0)}, A ${nf(G.Ax, 1)} м²`, `${CFS[k]}: UA_эф = ${nf(o.UAe / 1000, 2)} кВт/К`, `T = ${nf(R.T, 1)} °C, t = ${nf(R.t / 60, 1)} мин`]
        .forEach((s, i) => txt(c, s, 16, 66 + i * 44, { f: F(20, 600), mw: 520, c: i === 6 ? "#fde68a" : "#e2e8f0" }));
      txt(c, R.on ? "АЖИЛЛАЖ БАЙНА" : R.n ? "Дууссан — «Тааруулах / тооцох»" : "Бэлэн — «Савыг халаах / хөргөх»", 16, H - 24, { f: F(20), c: R.on ? "#86efac" : "#94a3b8", mw: 520 });
      const xm = Math.max(R.te / 60 * 1.1, trPts.length ? trPts[trPts.length - 1][0] : 1, 1); TF[0][1] = TF[1][1] = S.Tf; TF[1][0] = xm;
      txt(c, `T(t): ${S.T0} → ${S.Tf} °C (TT-401)`, 558, 64, { f: F(18), mw: W - 572 }); miniPlot(c, 548, 80, W - 560, H - 92, TSER, { xr: [0, xm], yr: [Math.min(S.T0, S.Tf) - 5, Math.max(S.T0, S.Tf) + 5], xl: "t, мин" });
    } else {
      const sv = SVC[svcK()]; txt(c, "Солилцуурын төрөл · TEMA, API 660/662", 16, 26, { f: F(24), c: "#7dd3fc", mw: W - 32 }); txt(c, sv[0], 16, 64, { f: F(20, 600), c: "#fde68a", mw: W - 32 });
      HXK.forEach((k, i) => { const y = 108 + i * 52, s = sv[1][k]; txt(c, HXT[k], 16, y, { f: F(19, 600), mw: 600, c: k === P.hxt ? "#fda4af" : "#e2e8f0" }); barH(c, 640, y - 14, 290, 28, s / 3, s === 3 ? "#22c55e" : s === 2 ? "#84cc16" : s === 1 ? "#f59e0b" : "#ef4444"); txt(c, `${s}/3`, 945, y, { f: F(19) }); });
    }
  }
  function paint() {
    dirty = false; const S = srv(), k = cfgK(), uj = k === "jac" || k === "both", uc = (k === "coil" || k === "both") && G.im.Cc > 0, ht = S === SRV.heat;
    if (sdirty) { sdirty = false; itb.set(tubeCol); oshM.color.copy(hp(((cur.Tsi + cur.Tso) / 2 - 10) / 90)); suM.color.copy(cur.heat ? cHot : cCold); reM.color.copy(cur.heat ? cHot2 : cCold2);
      fdS.set(0.6 + 0.8 * VAN); fdS.pm.material.color.copy(cur.heat ? cHot2 : cCw); flt.position.y = 1.0 + clamp(cur.v / 2.5, 0, 1) * 0.65; thd.scr.set([`T₃ ${nf(cur.Tsi, 1)} °C`, cur.heat ? "ХАЛААЛТ" : "ХӨРГӨЛТ"]); }
    lqM.color.copy(hp((R.T - 10) / 130)); jkM.color.copy(uj ? (ht ? cSt : cCw) : cId); jkM.opacity = uj ? 0.32 : 0.12;
    coM.emissive.copy(uc ? (ht ? cSt : cCw) : cK); coM.emissiveIntensity = uc ? 0.55 : 0; fdL.set(R.on && k === "loop" ? 1.6 : 0);
    hmi.scr.set(drawHmi);
  }
  const VIEWS = { wil: [[1.0, 5.6, 10.6], [1.0, 2.1, -0.4]], vis: [[1.0, 5.6, 10.6], [1.0, 2.1, -0.4]], vsl: [[-3.4, 5.4, 9.6], [-3.1, 2.2, -0.8]], sel: [[-0.4, 4.4, 6.9], [-0.4, 3.7, -2.45]] };
  function onExp() { upd(); const v = VIEWS[has(VIEWS, P.exp) ? P.exp : "wil"]; X.view(v[0], v[1]); setChart(); dirty = true; }
  function goExp(e) { X.setParam("exp", e); onExp(); }

  const I = {
    title: "Химийн процессын дулаан солилцоо: Вильсоны график, Сидер–Тейтийн зуурамтгай засвар, хутгууртай реакторын хүрэм, ороомог ба гадаад хүрээ, солилцуур сонгох",
    goal: "Давхар хоолойт туршилтын стенд дээр хоолой доторх хурдыг өөрчилж <b>Вильсоны график</b>-аар h<sub>i</sub> ба h<sub>o</sub>-г ялгах; тос, глицериныг халааж, хөргөж <b>Сидер–Тейтийн (μ<sub>b</sub>/μ<sub>w</sub>)<sup>0.14</sup></b> засварын илтгэгчийг хэмжилтээс тааруулах; хутгууртай реакторын <b>хүрэм, дотоод ороомог, гадаад солилцуурын хүрээ</b>-г хутгуурын Re → h → U → UA-аар харьцуулж, үечилсэн халаалт/хөргөлтийн ln θ – t шугамаас UA-г тодорхойлох, масштаб ихсэхэд A/V буурахыг үнэлэх; зэврэлттэй ба зуурамтгай орчинд <b>солилцуурын төрөл</b> сонгох.",
    kit: ["Давхар хоолойт стенд E-101: AISI 316 Ø25.4×1.65 мм, цагираг Ø36.6 мм, L = 2×1.5 м, хананд гагнасан термопар", "Термостат (цагирагийн ус 1.2 м/с), процессын насос P-101, ротаметр FI-101, Pt100 T₁–T₄", "Туршилтын шингэн: ус, ISO VG 46 эрдэс тос, 85 % глицерин (μ(T) — вискозиметр)", "Хутгууртай реактор R-401 (AISI 316L, 0.63 м³): уурын хүрэм, дотоод ороомог Ø38 мм, 4 саад хавтан", "Хутгуур: Раштоны турбин, 45° налуу ирт турбин, зангуу; давтамжийн хувиргагч, моментын мэдрэгч", "Гадаад хүрээ: эргэлтийн насос P-402, хоолойт солилцуур E-403; уурын хавх, PI, TT-401, DCS"],
    theory: "<p><b>Вильсоны арга</b> (эсрэг урсгал): 1/U<sub>o</sub> = 1/h<sub>o</sub> + R<sub>w</sub> + (D<sub>o</sub>/D<sub>i</sub>)/h<sub>i</sub>. Цагирагийн урсгалыг тогтмол барьж хоолой доторх хурдыг өөрчлөхөд турбулент мужид h<sub>i</sub> = C<sub>i</sub>v<sup>0.8</sup> тул 1/U<sub>o</sub> – v<sup>−0.8</sup> шулуун: налалт → C<sub>i</sub>, огтлол → 1/h<sub>o</sub> + R<sub>w</sub>. U<sub>o</sub> = Q/(A<sub>o</sub>·LMTD), Q = ṁc<sub>p</sub>(T₂ − T₁), LMTD = (ΔT₁ − ΔT₂)/ln(ΔT₁/ΔT₂), ΔT₁ = T₄ − T₁, ΔT₂ = T₃ − T₂. Re &lt; 10⁴ үед v<sup>0.8</sup> таамаглал алдагдана; зуурамтгай шингэнд абсцисст (μ<sub>b</sub>/μ<sub>w</sub>)<sup>0.14</sup>-ийг оруулна (Бриггс–Янгийн өөрчилсөн арга).</p>" +
      "<p><b>Сидер–Тейт</b> (1936): турбулент Nu = 0.027Re<sup>0.8</sup>Pr<sup>1/3</sup>(μ<sub>b</sub>/μ<sub>w</sub>)<sup>0.14</sup>; ламинар Nu = 1.86(Re·Pr·D/L)<sup>1/3</sup>(μ<sub>b</sub>/μ<sub>w</sub>)<sup>0.14</sup>; шилжилтийн мужид Хаузен Nu = 0.116(Re<sup>2/3</sup> − 125)Pr<sup>1/3</sup>[1 + (D/L)<sup>2/3</sup>](μ<sub>b</sub>/μ<sub>w</sub>)<sup>0.14</sup>. Зуурамтгай чанар температураас хүчтэй хамаарна (Андраде μ = A·e<sup>B/T</sup>): халаахад хананы давхарга шингэрч (μ<sub>b</sub>/μ<sub>w</sub> &gt; 1) h өснө, хөргөхөд буурна — тос, глицеринд 1.3–2 дахин. lg(Nu/Nu₀) – lg(μ<sub>b</sub>/μ<sub>w</sub>) шулууны налалт нь илтгэгч n; h<sub>i</sub> = Q/(A<sub>i</sub>(T<sub>w</sub> − T<sub>b</sub>)).</p>" +
      "<p><b>Хутгууртай сав</b> (Chilton–Drew–Jebens, Uhl): Nu = hT/k = C·Re<sup>2/3</sup>Pr<sup>1/3</sup>(μ/μ<sub>w</sub>)<sup>0.14</sup>, Re = ρND²/μ (N — эрг/с, D — хутгуур, T — савны диаметр). C: Раштоны турбин — хүрэм 0.54, ороомог 0.87; налуу ирт — 0.44 / 0.70; зангуу — хүрэм 0.36, ороомог тавихгүй. 1/U = 1/h<sub>p</sub> + R<sub>w</sub> + R<sub>f</sub> + 1/h<sub>s</sub>; хутгуурын чадал P = N<sub>p</sub>ρN³D⁵ (h ∝ N<sup>2/3</sup>, P ∝ N³). Гадаад хүрээ: эргэлт ṁ<sub>c</sub> = ρV/300 с, UA<sub>эф</sub> = ṁ<sub>c</sub>c<sub>p</sub>[1 − exp(−U<sub>x</sub>A<sub>x</sub>/(ṁ<sub>c</sub>c<sub>p</sub>))].</p>" +
      "<p><b>Үечилсэн халаалт/хөргөлт</b> (Kern, Process Heat Transfer, 18-р бүлэг): тогтмол T<sub>s</sub>-тэй (ханасан уур) орчинд ln[(T<sub>s</sub> − T₀)/(T<sub>s</sub> − T)] = UA·t/(m·c<sub>p</sub>) — ln θ – t шугамын налалтаас UA. Хөргөх ус (w, T₁ = 20 °C) дулаарахад UA<sub>эф</sub> = wc[1 − exp(−UA/(wc))]. Геометр ижил томруулахад A/V ∝ V<sup>−1/3</sup> тул хүрэм, ороомгийн хугацаа V<sup>1/3</sup>-тай пропорциональ өснө. <b>Солилцуур сонгох</b> (TEMA, API 660/662): зэврэлт, зуурамтгай чанар, даралт, температур, цэвэрлэгээ, өртөг. Шингэний шинж чанар, C, N<sub>p</sub>, R<sub>f</sub>, h<sub>s</sub>, стендийн хазайлт — сургалтын утга.</p>",
    safety: "Уурын хүрэмний зөвшөөрөгдөх даралтыг (MAWP, нэрийн хавтан) хэтрүүлэхгүй; уурын хавхлагыг аажим нээж, конденсатын хавхыг шалгаж гидравлик цохилтоос сэргийлнэ. Эмальтай (шилэн доторлогоотой) саванд хүрэм ба агуулгын температурын зөрүүг үйлдвэрлэгчийн дулааны цохилтын диаграмаас хэтрүүлэхгүй — халуун савны хүрэмд хүйтэн ус шууд бүү оруул. Хутгуур эргэж байхад нүх, люкээр гар, багаж бүү хий; засварт LOTO (түгжих, шошголох). Халуун тос, глицерин түлэгдэл ба гулсалтын аюултай — нүүрний хамгаалалт, дулааны бээлий; стендийн гадна хоолойн даралтыг (≤ 0.5 бар илүүдэл) хэтрүүлэхгүй.",
    steps: ["Вильсоны стенд: хоолойд усны 5–7 хурдаар T₁–T₄, ṁ-г хэмжиж U_o тооцно", "Вильсоны графикаас h_i (C_i·v^0.8) ба h_o-г ялгаж корреляцтай харьцуулна", "Тос эсвэл глицериныг халааж, хөргөж h_i, T_w, μ_b/μ_w-г хэмжинэ", "lg(Nu/Nu₀) – lg(μ_b/μ_w)-ээс Сидер–Тейтийн илтгэгч n-г тааруулна", "Реактор: хутгуур, эргэлт, гадаргууг сонгож Re → h → U → UA-г тооцож харьцуулна", "Үечилсэн халаалт/хөргөлтийн ln θ – t шугамаас UA-г тодорхойлно", "Орчин бүрд солилцуурын төрлийг сонгож үндэслэлээ тайлбарлана"],
    params: [
      { k: "exp", n: "Туршилт", opts: [["wil", "Вильсоны график (давхар хоолойт стенд)"], ["vis", "Зуурамтгай шингэн: Сидер–Тейтийн засвар"], ["vsl", "Хутгууртай реактор: хүрэм, ороомог, хүрээ"], ["sel", "Солилцуурын төрөл сонгох"]], v: "wil" },
      { k: "v", n: "Хоолой доторх хурд v", u: "м/с", min: 0.1, max: 2.5, step: 0.05, v: 1.0 },
      { k: "Tpi", n: "Процессын шингэний оролтын T₁", u: "°C", min: 10, max: 90, step: 1, v: 25 },
      { k: "Tsi", n: "Цагирагийн усны оролтын T₃", u: "°C", min: 10, max: 95, step: 1, v: 75 },
      { k: "fl", n: "Шингэн (Сидер–Тейт, реактор; Вильсонд — ус)", opts: Object.keys(FL).map((k) => [k, FL[k].n]), v: "oil" },
      { k: "imp", n: "Хутгуур", opts: Object.keys(IMP).map((k) => [k, IMP[k].n]), v: "rt" },
      { k: "rpm", n: "Хутгуурын эргэлт N", u: "эрг/мин", min: 20, max: 400, step: 5, v: 150 },
      { k: "cfg", n: "Дулаан солилцох гадаргуу", opts: Object.keys(CFG).map((k) => [k, CFG[k]]), v: "jac" },
      { k: "srv", n: "Үйлчилгээ", opts: Object.keys(SRV).map((k) => [k, SRV[k].n]), v: "heat" },
      { k: "Vr", n: "Реакторын эзэлхүүн V (геометр ижил)", u: "м³", min: 0.1, max: 25, step: 0.1, v: 0.63 },
      { k: "svc", n: "Үйлчилгээ (орчин)", opts: Object.keys(SVC).map((k) => [k, SVC[k][0]]), v: "h2so4" },
      { k: "hxt", n: "Солилцуурын төрөл", opts: HXK.map((k) => [k, HXT[k]]), v: "stcs" },
    ],
    actions: [{ k: "meas", n: "Хэмжих / бүртгэх", pri: true, icon: "rec" }, { k: "auto", n: "Цуврал хэмжилт (автомат)", icon: "zap" }, { k: "fit", n: "Тааруулах / тооцох", icon: "check" }, { k: "run", n: "Савыг халаах / хөргөх", icon: "play" }, { k: "cmp", n: "Гадаргууг харьцуулах", icon: "chart" }, { k: "clr", n: "Өгөгдөл цэвэрлэх", icon: "x" }],
    chart: { x: "1/v^0.8", y: "10⁴/U_o", type: "scatter", fit: true, series: [{ n: "Хэмжилт" }] },
    cols: ["Туршилт", "Нөхцөл", "Re", "Pr / μ_b/μ_w", "Q, Вт", "U, Вт/(м²К)", "h, Вт/(м²К)", "Тайлбар"],
    view: { pos: [-0.8, 7.0, 14.2], target: [-0.75, 1.9, -0.2] },
    reset() { seed = newSeed(); nm = 0; wil = []; vis = []; fitW = fitV = null; ensureG(); R.on = false; R.n = 0; R.t = 0; R.tl = 0; R.te = 600; R.T = srv().T0; trPts.length = 0; upd(); Tpd = cur.Tpo; Tsd = cur.Tso; applyVis(); setChart(); paint(); runBtn(); X.result(null); },
    onParam(k) {
      if (k === "exp") { onExp(); return; }
      if (k === "Vr" || k === "imp" || k === "fl" || k === "rpm" || k === "cfg" || k === "srv") {
        if (R.on) X.note("Тохиргоо өөрчлөгдсөн — халаалтыг зогсоолоо"); R.on = false; R.n = 0; R.t = 0; R.tl = 0; R.T = srv().T0; trPts.length = 0; ensureG(); applyVis(); runBtn();
        if ((k === "imp" || k === "cfg") && noCoil(cfgK())) X.note("Зангуу хутгууртай саванд дотоод ороомог, саад хавтан тавихгүй — хүрэм эсвэл гадаад хүрээг сонгоно уу", true);
      }
      if (k === "v" || k === "Tpi" || k === "Tsi" || k === "fl") upd();
      setChart(); dirty = true;
    },
    onAction(k) {
      const e = P.exp;
      if (k === "meas") measure();
      else if (k === "auto") { if (e === "wil") autoWil(); else if (e === "vis") autoVis(); else if (e === "vsl") compare(); else evalSel(); }
      else if (k === "fit") { if (e === "wil") fitWilson(); else if (e === "vis") fitVis(); else if (e === "vsl") fitRun(); else evalSel(); }
      else if (k === "run") { if (e !== "vsl") goExp("vsl"); if (R.on) { R.on = false; runBtn(); dirty = true; X.note("Зогсоолоо"); } else startRun(); }
      else if (k === "cmp") { if (e !== "vsl") goExp("vsl"); compare(); }
      else if (k === "clr") { wil = []; vis = []; fitW = fitV = null; R.on = false; R.n = 0; R.t = 0; R.tl = 0; R.T = srv().T0; trPts.length = 0; X.clearRows(); X.result(null); setChart(); runBtn(); dirty = true; }
    },
    tick(dt) {
      if (!cur) return; dt = clamp(fin(dt), 0, 0.05); const a = 1 - Math.exp(-dt / 1.6);
      Tpd = fin(Tpd + (cur.Tpo - Tpd) * a, cur.Tpo); Tsd = fin(Tsd + (cur.Tso - Tsd) * a, cur.Tso);
      spin = (spin + dt * Math.min(num(P.rpm, 0, 600, 0), 240) / 60 * TAU * 0.5) % TAU; ag.rotation.y = spin;
      if (R.on) {
        const S = srv(), k = cfgK(); let left = dt * R.spd, n = 0;
        while (left > 1e-9 && n++ < 30) { const h = Math.min(left, R.te / 400); calcV(R.T, k); R.T = S.Ts - (S.Ts - R.T) * Math.exp(-VO.UAe / VO.mcp * h); R.t += h; left -= h; if (R.t >= R.tl) { R.tl += R.te / 30; logPt(S); } }
        if (!Number.isFinite(R.T)) { R.on = false; R.T = S.T0; runBtn(); X.note("Тооцоо тогтворгүй — дахин эхлүүлнэ үү", true); }
        else if ((S === SRV.heat ? R.T >= S.Tf : R.T <= S.Tf) || R.t > 4 * R.te) { R.on = false; finishRun(); }
        dirty = true;
      }
      if (g10(dt) && (dirty || Math.abs(Tpd - cur.Tpo) > 0.01 || Math.abs(Tsd - cur.Tso) > 0.01)) paint();
    },
    read() {
      if (!cur) return []; const e = P.exp, c = cur;
      if (e === "wil" || e === "vis") {
        const r = [["T₁ → T₂ (хоолой)", `${nf(c.Tpi, 1)} → ${nf(Tpd, 2)}`, "°C"], ["T₃ → T₄ (цагираг)", `${nf(c.Tsi, 1)} → ${nf(Tsd, 2)}`, "°C"], ["Re / Pr", `${nf(c.Re, 0)} / ${nf(c.Pr, 1)}`], ["U_o / h_i / h_o", `${nf(c.U, 0)} / ${nf(c.hi, 0)} / ${nf(c.ho, 0)}`, "Вт/(м²К)"], ["μ_b/μ_w, φ", `${nf(c.mb / c.mw, 2)}, ${nf(Math.pow(c.mb / c.mw, 0.14), 3)}`]];
        if (fitW) r.push(["Вильсон: C_i / h_o", `${nf(fitW.Ci, 0)} / ${nf(fitW.hoE, 0)}`, "Вт/(м²К)"]); if (fitV) r.push(["Сидер–Тейт: n", nf(fitV.n, 3)]); return r;
      }
      if (e === "vsl") { const k = cfgK(), te = tEst(k), o = calcV(R.T, k); return [["T (сав) / t", `${nf(R.T, 1)} °C / ${nf(R.t / 60, 1)} мин`], ["Re_хут / Np / P", `${nf(o.Re, 0)} / ${nf(o.Np, 2)} / ${nf(o.Pw / 1000, 2)} кВт`], ["h: хүрэм / ороомог", `${nf(o.hj, 0)} / ${G.im.Cc ? nf(o.hc, 0) : "—"}`, "Вт/(м²К)"], [`UA_эф (${CFS[k]})`, nf(o.UAe / 1000, 2), "кВт/К"], ["t_тооц", nf(te / 60, 1), "мин"]]; }
      const sv = SVC[svcK()]; return [["Үйлчилгээ", sv[0]], ["Сонгосон", `${HXT[hxtK()]}: ${sv[1][hxtK()]}/3`]];
    },
    busy: () => !!cur && (R.on || Math.abs(Tpd - cur.Tpo) > 0.05 || Math.abs(Tsd - cur.Tso) > 0.05),
    snap: () => ({ seed, nm, wil: wil.slice(-40), vis: vis.slice(-40), fitW, fitV, run: { on: R.on, t: +R.t.toFixed(2), T: +R.T.toFixed(3), te: +R.te.toFixed(2), tl: +R.tl.toFixed(2), no: R.no, b: Array.from(RB.subarray(0, 3 * R.n), (v) => +v.toPrecision(6)) } }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = (+s.seed >>> 0) || seed; nm = clamp(+s.nm | 0, 0, 1e6);
      const arr = (a, n) => (Array.isArray(a) ? a.slice(-n) : []), ok = (o) => !!o && typeof o === "object";
      wil = arr(s.wil, 40).filter(ok).map((w) => ({ x: num(w.x, 0, 20, 1), y: num(w.y, 0, 1e5, 1), v: num(w.v, 0, 10, 1), re: num(w.re, 0, 1e7, 0) }));
      vis = arr(s.vis, 40).filter((p) => Array.isArray(p) && p.length >= 2).map((p) => [num(p[0], -5, 5, 0), num(p[1], -5, 5, 0)]);
      fitW = ok(s.fitW) ? { Ci: num(s.fitW.Ci, 0, 1e6, 0), hoE: num(s.fitW.hoE, 0, 1e6, 0), r2: num(s.fitW.r2, -1, 1, 0) } : null;
      fitV = ok(s.fitV) ? { n: num(s.fitV.n, -5, 5, 0), C: num(s.fitV.C, 0, 100, 1), r2: num(s.fitV.r2, -1, 1, 0) } : null;
      ensureG(); upd(); applyVis();
      const r = ok(s.run) ? s.run : null, b = r && Array.isArray(r.b) ? r.b : [], n = Math.min(NB, Math.floor(b.length / 3)), no = r ? clamp(+r.no | 0, 0, 1e6) : 0;
      if (no !== R.no) { R.no = no; rr = rng((seed + 131 * no) >>> 0); }
      R.n = n; trPts.length = 0;
      for (let i = 0; i < n; i++) { RB[3 * i] = num(b[3 * i], 0, 4e7, 0); RB[3 * i + 1] = num(b[3 * i + 1], -50, 300, 20); RB[3 * i + 2] = num(b[3 * i + 2], -10, 50, 0); const p = POOL[i]; p[0] = RB[3 * i] / 60; p[1] = RB[3 * i + 1]; trPts.push(p); }
      R.te = r ? num(r.te, 1, 1e7, 600) : 600; R.spd = R.te / 12; R.t = r ? num(r.t, 0, 4e7, 0) : 0; R.tl = r ? num(r.tl, 0, 4e7, 0) : 0; R.T = r ? num(r.T, -50, 300, srv().T0) : srv().T0; R.on = !!(r && r.on) && R.t < 4 * R.te;
      setChart(); runBtn(); dirty = true;
    },
    dispose() { R.on = false; },
  };
  return I;
};

/* ======================= mass — масс дамжуулалт: Арнольдын эс (D_AB, Фуллер), нойтон хананы багана (k_L, Sh–Re–Sc, хоёр хальс) ======================= */
M.mass = (X) => {
  const P = X.p;
  // шингэн (сургалтын утга): M — г/моль, rho — кг/м³, ant — Антуан (мм МУБ, °C), sv — Фуллерын диффузын эзэлхүүн Σv, k — «бодит» D / Фуллер
  const LQ = {
    acet: { n: "Ацетон (CH₃)₂CO", M: 58.08, rho: 784, ant: [7.11714, 1210.595, 229.664], sv: 66.86, k: 1.02, c: "#e0f2fe" },
    etoh: { n: "Этанол C₂H₅OH", M: 46.07, rho: 785, ant: [8.20417, 1642.89, 230.3], sv: 50.36, k: 1.04, c: "#fef9c3" },
    meoh: { n: "Метанол CH₃OH", M: 32.04, rho: 787, ant: [8.08097, 1582.271, 239.726], sv: 29.9, k: 0.96, c: "#ede9fe" },
  };
  // уусагдсан бодис (25 °C): D_L — м²/с, H — хэмжээсгүй Генри (c_G/c_L), Dg — хий дэх D, cin — оролтын концентраци, мг/л
  const SOL = {
    o2: { n: "O₂ (ус → N₂) — шингэний хальс", D: 2.1e-9, H: 31.8, Dg: 2.0e-5, cin: 8.26, an: "DO мэдрэгч (Кларк)" },
    so2: { n: "SO₂ (ус → агаар) — холимог эсэргүүцэл", D: 1.7e-9, H: 0.029, Dg: 1.26e-5, cin: 300, an: "иодометр" },
    nh3: { n: "NH₃ (ус → агаар) — хийн хальс", D: 1.64e-9, H: 6.2e-4, Dg: 2.3e-5, cin: 500, an: "хүчлээр титрлэх" },
  };
  const DW = 0.025, LW = 0.9, AW = Math.PI * DW * LW;
  let seed = 1, nr = 0, run = false, ta = 0, z0 = 0.01, ar = [], ww = [], fitA = null, fitW = null, lastW = null, dirty = true, tt = 0;
  const g10 = gate(10);
  const Lq = () => LQ[P.liq] || LQ.acet, So = () => SOL[P.sol] || SOL.o2;
  const muW = (Tc) => 2.414e-5 * Math.pow(10, 247.8 / (Tc + TK - 140));
  function arnold() {
    const l = Lq(), Tk = +P.Ta + TK, Pk = +P.Pa, ps = antoine(l.ant, +P.Ta) / 7.50062, y = clamp(ps / Pk, 0, 0.95), c = Pk * 1000 / (RG * Tk);
    const Df = 1e-3 * Math.pow(Tk, 1.75) * Math.sqrt(1 / l.M + 1 / 28.97) / ((Pk / 101.325) * (Math.cbrt(l.sv) + Math.cbrt(20.1)) ** 2) * 1e-4;
    const D = Df * l.k, K = D * c * (l.M / 1000) * Math.log(1 / (1 - y)) / l.rho; return { ps, y, c, Df, D, K };
  }
  const zAt = (t) => Math.sqrt(z0 * z0 + 2 * arnold().K * t);
  function wwc() {
    const s = So(), Tc = +P.Tl, mu = muW(Tc), rho = 1000 - 0.0065 * (Tc - 4) ** 2, D = s.D * (Tc + TK) / 298.15 * (8.9e-4 / mu), Q = +P.QL / 6e7;
    const G = rho * Q / (Math.PI * DW), Re = 4 * G / mu, del = Math.cbrt(3 * mu * G / (rho * rho * GR)), ub = G / (rho * del), te = LW / (1.5 * ub);
    const kPen = 2 * Math.sqrt(D / (Math.PI * te)), Sc = mu / (rho * D), Ga = rho * rho * GR * LW ** 3 / (mu * mu), Sh = 0.433 * Math.sqrt(Sc) * Math.pow(Ga, 1 / 6) * Math.pow(Re, 0.4), kL = Sh * D / LW;
    const rg = +P.Pa * 1000 * 0.029 / (RG * (Tc + TK)), ug = (+P.QG / 60000) / (Math.PI * (DW / 2 - del) ** 2), ReG = rg * ug * DW / 1.8e-5, ScG = 1.8e-5 / (rg * s.Dg);
    const ShG = Math.max(1.62 * Math.cbrt(ReG * ScG * DW / LW), 0.023 * Math.pow(ReG, 0.83) * Math.pow(ScG, 0.44)), kG = ShG * s.Dg / DW;
    const H = s.H * (s === SOL.nh3 ? Math.exp(0.035 * (Tc - 25)) : 1), rL = 1 / kL, rG = 1 / (H * kG), KL = 1 / (rL + rG), cout = s.cin * Math.exp(-KL * AW / Q);
    return { D, Q, G, Re, Ga, del, ub, te, kPen, Sc, Sh, kL, ReG, kG, H, rL, rG, KL, cout, fG: rG / (rL + rG) };
  }

  /* ---- 3D: термостатын ванн + Стефаны хоолой + катетометр; нойтон хананы багана; HMI ---- */
  skid(X, 15.4, 5.0, 0, 0.1);
  const AX = -4.8, bath = X.box(2.4, 2.2, 1.6, own(X, "#bae6fd", { op: 0.2, side: true })); X.add(bath, AX, 0.1, 0); bath.renderOrder = 2; X.tag(bath, "Термостатын усан ванн (±0.1 °C)");
  X.add(X.box(2.5, 0.12, 1.7, "#475569", { m: 0.3 }), AX, 0.1, 0); const htr = X.device({ w: 0.9, h: 0.7, d: 0.6, label: "Термостат", screen: { w: 0.7, h: 0.28, y: 0.5 } }); X.add(htr.g, AX - 1.75, 0.1, 0.7); X.tag(htr.g, "Циркуляцын термостат");
  const TOP = 2.35, ZS = 30, cap = X.cyl(0.085, 0.085, 1.9, X.glass(), { open: true }); X.add(cap, AX, 0.45, 0); cap.renderOrder = 2; X.tag(cap, "Стефаны хоолой (Арнольдын эс) — дотор нь дэгдэмхий шингэн");
  const lqm = own(X, "#e0f2fe", { op: 0.9 }), lqc = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 1, 18).translate(0, 0.5, 0), lqm); lqc.position.set(AX, 0.47, 0); X.g.add(lqc);
  pipe(X, [[AX - 1.0, TOP + 0.08, 0], [AX + 1.0, TOP + 0.08, 0]], 0.06, X.glass(), { tag: "Агаарын урсгал (хоолойн амыг үлээнэ, p_A2 ≈ 0)" });
  const cath = new T.Group(); X.add(cath, AX + 0.2, 0.1, 1.7); cath.add(X.box(0.7, 0.08, 0.7, "#1f2937")); const col = X.cyl(0.05, 0.05, 3.0, "#cbd5e1", { m: 0.8 }); cath.add(col);
  const scope = new T.Group(); cath.add(scope); const sc = X.cyl(0.07, 0.07, 1.2, "#111827", { r: 0.4 }); sc.rotation.x = Math.PI / 2; sc.position.set(0, 0, -0.6); scope.add(sc); scope.add(X.box(0.2, 0.18, 0.2, "#334155"));
  X.tag(cath, "Катетометр (хөдөлгөөнт микроскоп, 0.01 мм)");
  // нойтон хананы багана
  const WX = 2.2, WY0 = 0.6, WH = 4.0, wt = X.cyl(0.2, 0.2, WH, X.glass(), { open: true }); X.add(wt, WX, WY0, 0); wt.renderOrder = 3; X.tag(wt, "Нойтон хананы багана: Ø25 мм, L = 0.9 м (шилэн)");
  const fm = new T.ShaderMaterial({ uniforms: { t: { value: 0 }, sp: { value: 1 }, a: { value: 0.6 }, c: { value: X.col("#38bdf8") } }, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform float t; uniform float sp; uniform float a; uniform vec3 c; varying vec2 vUv; void main(){ float w = 0.5 + 0.5 * sin(vUv.y * 46.0 + t * sp * 7.0 + sin(vUv.x * 31.4) * 0.9); gl_FragColor = linearToOutputTexel(vec4(c * (0.7 + 0.45 * w), a * (0.3 + 0.5 * w))); }" });
  const film = new T.Mesh(new T.CylinderGeometry(0.185, 0.185, WH - 0.2, 28, 1, true).translate(0, (WH - 0.2) / 2, 0), fm); film.position.set(WX, WY0 + 0.1, 0); film.renderOrder = 2; X.g.add(film); X.tag(film, "Унах шингэний хальс (долгионтой ламинар, Re_f)");
  for (const y of [WY0 - 0.25, WY0 + WH]) { const hd = X.cyl(0.42, 0.42, 0.35, "#9ca3af", { m: 0.6 }); X.add(hd, WX, y, 0); }
  X.add(X.box(0.12, WH + 1.2, 0.12, "#475569", { m: 0.4 }), WX - 0.7, 0.1, -0.3); X.add(X.box(0.12, WH + 1.2, 0.12, "#475569", { m: 0.4 }), WX + 0.7, 0.1, -0.3);
  const sat = vvessel(X, 0.4, 0.9, "#e2e8f0", { legs: 0.3 }); X.add(sat.g, WX + 2.0, 0.1, -0.9); X.tag(sat.g, "Ханасан шингэний сав (O₂/SO₂/NH₃-аар ханасан ус)");
  pipe(X, [[WX + 2.0, 1.75, -0.9], [WX + 2.0, WY0 + WH + 0.45, -0.9], [WX + 0.3, WY0 + WH + 0.45, -0.9], [WX + 0.3, WY0 + WH + 0.2, 0]], 0.04, "#38bdf8", { tag: "Шингэний оролт (хэт урсгалын хаалт — жигд хальс)" });
  const gb = X.cyl(0.22, 0.22, 2.4, "#15803d", { m: 0.3, r: 0.4 }); X.add(gb, WX - 1.6, 0.1, -0.9); X.add(X.cyl(0.08, 0.1, 0.25, "#9ca3af", { m: 0.7 }), WX - 1.6, 2.5, -0.9); X.tag(gb, "Хийн баллон (N₂ / агаар) — редуктор, ротаметр");
  pipe(X, [[WX - 1.6, 2.7, -0.9], [WX - 1.6, 2.9, -0.9], [WX - 0.9, 2.9, -0.9], [WX - 0.9, 0.2, -0.9], [WX, 0.2, -0.9], [WX, 0.35, 0]], 0.035, "#64748b", { tag: "Хийн оролт (доороос дээш, эсрэг урсгал)" });
  const dom = X.device({ w: 1.5, h: 1.1, d: 1.0, label: "DO / анализатор", screen: { w: 1.2, h: 0.42, y: 0.8 } }); X.add(dom.g, WX + 1.4, 0.1, 1.2); X.tag(dom.g, "Гаралтын концентраци хэмжигч");
  const bubW = X.bubbles({ x: WX, z: 0, r: 0.1, y0: WY0 + 0.2, y1: WY0 + WH - 0.2, n: 50, size: 0.025, speed: 2.4, color: "#e2e8f0" });
  const hmi = stand(X, 3.4, 1.9, 3.0); X.add(hmi.g, -1.2, 0, -2.4); X.tag(hmi.g, "Тооцооны дэлгэц");

  function setChart() {
    if (P.exp === "arn") { X.chartCfg({ x: "z − z₀, мм", y: "t/(z − z₀), с/мм", type: "scatter", fit: true, xr: null, yr: null, series: [{ n: "Катетометрийн уншилт", c: "#2563eb" }] }); X.plotSet(0, ar.filter((p) => p.dz > 0.05).map((p) => [p.dz, p.t / p.dz])); }
    else { X.chartCfg({ x: "lg Re_f", y: "lg Sh_L", type: "scatter", fit: true, xr: null, yr: null, series: [{ n: "Хэмжилт", c: "#16a34a" }] }); X.plotSet(0, ww.map((p) => [Math.log10(p.Re), Math.log10(p.Sh)])); }
  }
  function readA() {
    const r = rng((seed + 104729 * ++nr) >>> 0), z = zAt(ta), zm = z + r.g() * 2e-5, dz = (zm - z0) * 1000;
    ar.push({ t: +ta.toFixed(0), z: +(zm * 1000).toFixed(3), dz: +dz.toFixed(3) }); if (ar.length > 60) ar.shift();
    X.row(["Арнольд", Lq().n.split(" ")[0], +nf(ta / 3600, 3), +nf(zm * 1000, 2), +nf(dz, 3), dz > 0.05 ? +nf(ta / dz, 0) : "—", "—", `T = ${P.Ta} °C, p = ${P.Pa} кПа`]); X.step(0); setChart();
  }
  function fitArn() {
    const pts = ar.filter((p) => p.dz > 0.05).map((p) => [p.dz, p.t / p.dz]); if (pts.length < 3) { X.note("Дор хаяж 3 уншилт (z − z₀ > 0.05 мм) хэрэгтэй", true); return; }
    const f = linfit(pts), A = arnold(), l = Lq(); if (!f || f.a <= 0) { X.note("Тааруулалт амжилтгүй", true); return; }
    const K = 1 / (2 * f.a * 1e6), D = K * l.rho / (A.c * l.M / 1000 * Math.log(1 / (1 - A.y))), z0e = 1000 * f.b * K;
    fitA = { D, Df: A.Df, r2: f.r2, z0e };
    X.row(["Тааруулалт", l.n.split(" ")[0], "—", "—", "—", "—", +nf(D * 1e4, 4), `Фуллер ${nf(A.Df * 1e4, 4)} см²/с, зөрүү ${nf((D / A.Df - 1) * 100, 1)} %`]);
    X.result(`<b>Арнольдын эс:</b> t/(z − z₀) = ${nf(f.a, 2)}·(z − z₀) + ${nf(f.b, 1)} (R² = ${nf(f.r2, 4)}). Налалт 1/(2K) → K = ${sci(K)} м²/с, <b>D<sub>AB</sub> = ${nf(D * 1e4, 4)} см²/с</b> (${l.n.split(" ")[0]}–агаар, ${P.Ta} °C, ${P.Pa} кПа). Фуллер–Шеттлер–Гиддингс: ${nf(A.Df * 1e4, 4)} см²/с (зөрүү ${nf((D / A.Df - 1) * 100, 1)} %; аргын нарийвчлал ±5 %). Огтлолоос z₀ ≈ ${nf(z0e * 1000, 2)} мм (тохируулсан ${nf(z0 * 1000, 1)} мм). Даралт буурахад D ∝ 1/p өсөх ч c = p/RT буурах тул ууршилтын хурд бараг тогтмол.`);
    X.step(1);
  }
  function measW() {
    const w = wwc(), s = So(), r = rng((seed + 7027 * ++nr) >>> 0), ci = s.cin * (P.sol === "o2" ? +P.Pa / 101.325 : 1), co = ci * Math.exp(-w.KL * AW / w.Q);
    const cim = ci * (1 + r.g() * 0.003), com = co * (1 + r.g() * 0.003), KLm = w.Q / AW * Math.log(cim / Math.max(com, 1e-9)), Shm = KLm * LW / w.D;
    ww.push({ Re: +w.Re.toFixed(1), Sh: +Shm.toFixed(1), sol: P.sol }); if (ww.length > 60) ww.shift(); lastW = { w, KLm, cim, com };
    X.row(["Нойтон хана", s.n.split(" ")[0], +nf(w.Re, 0), +nf(cim, 2), +nf(com, 2), +nf(KLm * 1e5, 3), +nf(Shm, 0), `Re_G ${nf(w.ReG, 0)}, хийн хальс ${nf(w.fG * 100, 0)} %, пенетрац k_L ${nf(w.kPen * 1e5, 2)}·10⁻⁵`]); X.step(2); if (P.sol !== "o2") X.step(4); setChart();
  }
  function fitWW() {
    const pts = ww.filter((p) => p.sol === "o2").map((p) => [Math.log10(p.Re), Math.log10(p.Sh)]); if (pts.length < 3) { X.note("O₂-ийн десорбцоор дор хаяж 3 өөр Re-д хэмжинэ үү", true); return; }
    const f = linfit(pts); if (!f) return; const w = wwc(); fitW = { n: f.a, r2: f.r2 };
    X.result(`<b>Sh–Re корреляц (O₂, шингэний хальс):</b> lg Sh = ${nf(f.a, 3)}·lg Re + ${nf(f.b, 2)} (R² = ${nf(f.r2, 4)}). Илтгэгч <b>${nf(f.a, 2)}</b> — Вивиан–Пиксман 0.4; Хигбигийн пенетрацын онол (гөлгөр хальс) 1/3 өгнө; зөрүү нь хальсны долгион (Re_f &gt; 20–30). Sc = ${nf(w.Sc, 0)}, Ga<sup>1/6</sup> = ${nf(Math.pow(w.Ga, 1 / 6), 0)}. Хоёр хальсны онол: 1/K<sub>L</sub> = 1/k<sub>L</sub> + 1/(H·k<sub>G</sub>) — O₂-д (H ≈ 32) хийн эсэргүүцэл ${nf(w.fG * 100, 2)} %.`);
    X.step(3);
  }
  function paint() {
    dirty = false; const A = arnold(), z = zAt(ta), w = wwc(), s = So();
    lqc.scale.y = clamp(TOP - 0.47 - z * ZS, 0.05, 1.7); lqm.color.copy(X.col(Lq().c)); scope.position.y = TOP - z * ZS - 0.1; htr.scr.set([`${nf(+P.Ta, 1)} °C`]);
    fm.uniforms.sp.value = clamp(w.ub / 0.25, 0.2, 3); fm.uniforms.a.value = clamp(0.35 + w.Re / 900, 0.35, 0.9); bubW.set(clamp(+P.QG / 40, 0.05, 1));
    dom.scr.set([`${nf(lastW ? lastW.com : s.cin, 2)} мг/л`, s.an]);
    hmi.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); txt(c, P.exp === "arn" ? "Арнольдын эс — Стефаны диффуз" : "Нойтон хананы багана — хоёр хальс", 16, 24, { f: F(22), c: "#7dd3fc" });
      const L1 = P.exp === "arn" ? [`${Lq().n}: p° = ${nf(A.ps, 2)} кПа, y_A1 = ${nf(A.y, 3)}`, `t = ${nf(ta / 3600, 2)} ц, z = ${nf(z * 1000, 2)} мм (z₀ = ${nf(z0 * 1000, 1)} мм)`, `c = p/RT = ${nf(A.c, 2)} моль/м³`, `Фуллер: D = ${nf(A.Df * 1e4, 4)} см²/с`, fitA ? `Хэмжсэн: D = ${nf(fitA.D * 1e4, 4)} см²/с` : "Уншилтаа бүртгээд тааруулна"]
        : [`${s.n}`, `Re_f = ${nf(w.Re, 0)}, δ = ${nf(w.del * 1e6, 0)} мкм, ū = ${nf(w.ub, 3)} м/с`, `k_L = ${nf(w.kL * 1e5, 2)}·10⁻⁵ м/с, k_G = ${nf(w.kG * 1e3, 2)}·10⁻³ м/с`, `H = ${sci(w.H)}; 1/(Hk_G) : 1/k_L = ${nf(w.fG * 100, 1)} : ${nf(100 - w.fG * 100, 1)} %`, `K_L = ${nf(w.KL * 1e5, 3)}·10⁻⁵ м/с, c_гар/c_ор = ${nf(Math.exp(-w.KL * AW / w.Q), 3)}`];
      L1.forEach((t, i) => txt(c, t, 16, 66 + i * 36, { f: F(19, 600), mw: W - 32 }));
      if (P.exp !== "arn") { txt(c, "Эсэргүүцэл: хий | шингэн", 16, H - 64, { f: F(16, 600), c: "#94a3b8" }); barH(c, 16, H - 44, W - 32, 26, w.fG, "#f59e0b", "#22c55e"); }
    });
  }

  const I = {
    title: "Масс дамжуулалт: Арнольдын эсээр диффузын коэффициент, нойтон хананы баганаар k_L, Шервуд–Рейнольдс–Шмидт, хоёр хальсны онол",
    goal: "<b>Арнольдын эс</b>-ээр (Стефаны хоолой) дэгдэмхий шингэний уурын агаар дахь диффузын коэффициент D<sub>AB</sub>-г t/(z − z₀) – (z − z₀) шугамаас тодорхойлж <b>Фуллерын</b> тооцоотой харьцуулах; <b>нойтон хананы баганад</b> O₂-ийг уснаас азотоор зайлуулах (десорбц) туршилтаар k<sub>L</sub>-ийг хэмжиж <b>Sh = f(Re, Sc)</b> корреляцын илтгэгчийг олох; SO₂ ба NH₃ дээр <b>хоёр хальсны онолоор</b> хийн ба шингэний хальсны эсэргүүцлийг салгах.",
    kit: ["Стефаны хоолой (Ø3 мм) ба термостатын усан ванн", "Катетометр (хөдөлгөөнт микроскоп, 0.01 мм)", "Агаар үлээгч, ротаметр, барометр", "Нойтон хананы шилэн багана Ø25 мм, L = 0.9 м, хэт урсгалын хаалт", "N₂/агаарын баллон, редуктор, ротаметр; ханасан шингэний сав", "Ууссан O₂ хэмжигч (Кларкийн электрод), иодометр, титрлэх багаж"],
    theory: "<p><b>Хөдөлгөөнгүй B-ээр дамжих диффуз:</b> N<sub>A</sub> = (D<sub>AB</sub>c/z)·ln[(1 − y<sub>A2</sub>)/(1 − y<sub>A1</sub>)], y<sub>A1</sub> = p°/p, y<sub>A2</sub> ≈ 0. Шингэний түвшний баланс (ρ<sub>L</sub>/M<sub>A</sub>)dz/dt = N<sub>A</sub> → z² − z₀² = 2Kt, K = D c M<sub>A</sub>ln[1/(1 − y<sub>A1</sub>)]/ρ<sub>L</sub>. Шугамжуулбал t/(z − z₀) = (z − z₀)/(2K) + z₀/K.</p>" +
      "<p><b>Фуллер–Шеттлер–Гиддингс:</b> D<sub>AB</sub> = 1.00·10⁻³T<sup>1.75</sup>(1/M<sub>A</sub> + 1/M<sub>B</sub>)<sup>1/2</sup>/[p(Σv<sub>A</sub><sup>1/3</sup> + Σv<sub>B</sub><sup>1/3</sup>)²] (см²/с, p — атм).</p>" +
      "<p><b>Нойтон хана:</b> хальсны зузаан δ = (3μΓ/ρ²g)<sup>1/3</sup>, Re<sub>f</sub> = 4Γ/μ, Γ = ṁ/(πd). Шингэн бүлүүрт урсгалтай, c* ≈ 0 үед K<sub>L</sub> = (Q/A)·ln(c<sub>ор</sub>/c<sub>гар</sub>). Хигбигийн пенетрац: k<sub>L</sub> = 2(D/πt<sub>e</sub>)<sup>1/2</sup>, t<sub>e</sub> = L/u<sub>s</sub>, u<sub>s</sub> = 1.5ū. Вивиан–Пиксман: Sh = k<sub>L</sub>L/D = 0.433·Sc<sup>1/2</sup>(ρ²gL³/μ²)<sup>1/6</sup>Re<sub>f</sub><sup>0.4</sup>. Хийн тал: Левек (ламинар) ба Гиллиланд–Шервуд Sh<sub>G</sub> = 0.023Re<sup>0.83</sup>Sc<sup>0.44</sup>.</p>" +
      "<p><b>Хоёр хальсны онол (Уитмен):</b> 1/K<sub>L</sub> = 1/k<sub>L</sub> + 1/(H·k<sub>G</sub>), H = c<sub>G</sub>/c<sub>L</sub>. Муу уусдаг хий (O₂, H ≈ 32) — шингэний хальс, сайн уусдаг (NH₃, H ≈ 6·10⁻⁴) — хийн хальс хянана; SO₂ — холимог. Шингэний шинжүүд, H — сургалтын утга.</p>",
    safety: "Ацетон, метанол, этанолын уур шатамхай (метанол хортой) — татах шүүгээнд, гал үүсгэх эх үүсвэргүй ажиллана. SO₂ ба NH₃ хүчтэй цочроогч — багана, гаралтын хийг шингээгч (NaOH / H₂SO₄ уусмал) рүү, татах шүүгээ рүү гаргана; хийн мэдрэгчтэй ажиллах. N₂-ийн баллоныг гинжээр бэхэлж, редуктороор даралтыг бууруулна (битүү өрөөнд хүчилтөрөгчгүйжих аюул).",
    steps: ["Арнольдын эсэд z₀-ийг хэмжээд цаг тутам (≥ 6 цэг) шингэний түвшинг катетометрээр уншина", "t/(z − z₀) – (z − z₀) графикаас D_AB-г тооцож Фуллертэй харьцуулна", "Нойтон хананы баганад шингэний 5–6 зарцуулалтаар O₂-ийн c_ор, c_гар-ийг хэмжинэ", "lg Sh – lg Re-ийн налалтыг онолын 0.4 ба 1/3-тай харьцуулна", "SO₂, NH₃-ийг хийн урсгалыг өөрчилж хоёр хальсны эсэргүүцлийг шинжилнэ"],
    params: [
      { k: "exp", n: "Туршилт", opts: [["arn", "Арнольдын эс (D_AB)"], ["wwc", "Нойтон хананы багана (k_L)"]], v: "arn" },
      { k: "liq", n: "Дэгдэмхий шингэн", opts: Object.keys(LQ).map((k) => [k, LQ[k].n]), v: "acet" },
      { k: "Ta", n: "Ванны температур", u: "°C", min: 15, max: 40, step: 0.5, v: 25 },
      { k: "Pa", n: "Агаарын даралт", u: "кПа", min: 80, max: 105, step: 0.5, v: 87 },
      { k: "z0", n: "Анхны зай z₀ (амнаас)", u: "мм", min: 5, max: 25, step: 1, v: 10 },
      { k: "spd", n: "Хугацааны хурдасгал", u: "мин/с", min: 1, max: 60, step: 1, v: 20 },
      { k: "sol", n: "Уусагдсан бодис", opts: Object.keys(SOL).map((k) => [k, SOL[k].n]), v: "o2" },
      { k: "QL", n: "Шингэний зарцуулалт", u: "мл/мин", min: 30, max: 600, step: 10, v: 300 },
      { k: "QG", n: "Хийн зарцуулалт", u: "л/мин", min: 2, max: 80, step: 1, v: 10 },
      { k: "Tl", n: "Шингэний температур", u: "°C", min: 10, max: 40, step: 1, v: 25 },
    ],
    actions: [{ k: "run", n: "Хугацаа эхлүүлэх / зогсоох", pri: true, icon: "play" }, { k: "rd", n: "Катетометрээр унших", icon: "eye" }, { k: "ser", n: "8 цэгийн цуврал (30 мин тутам)", icon: "timer" }, { k: "fa", n: "D_AB тооцоолох", icon: "check" },
      { k: "mw", n: "Нойтон хана: c_ор, c_гар хэмжих", icon: "flask" }, { k: "sw", n: "Re-ийн цуврал (6 зарцуулалт)", icon: "zap" }, { k: "fw", n: "Sh–Re корреляц тааруулах", icon: "check" }, { k: "clr", n: "Өгөгдөл цэвэрлэх", icon: "x" }],
    chart: { x: "z − z₀, мм", y: "t/(z − z₀), с/мм", type: "scatter", fit: true, series: [{ n: "Уншилт" }] },
    cols: ["Туршилт", "Бодис", "t, ц / Re_f", "z, мм / c_ор, мг/л", "z − z₀, мм / c_гар", "t/Δz, с/мм / K_L·10⁵", "D, см²/с / Sh", "Тайлбар"],
    view: { pos: [-0.8, 6.6, 13.2], target: [-1.0, 2.4, 0] },
    reset() { seed = newSeed(); nr = 0; run = false; ta = 0; z0 = +P.z0 / 1000; ar = []; ww = []; fitA = fitW = lastW = null; setChart(); paint(); X.result(null); },
    onParam(k) {
      if (k === "exp") X.view(P.exp === "arn" ? [-4.0, 4.2, 8.0] : [2.4, 4.6, 10.0], P.exp === "arn" ? [-4.6, 1.5, 0.4] : [2.2, 2.5, 0]);
      if (["liq", "Ta", "Pa", "z0"].includes(k)) { run = false; ta = 0; z0 = +P.z0 / 1000; ar = []; fitA = null; X.note("Шинэ нөхцөл — эсийг дахин дүүргэж z₀-оос эхлэнэ"); }
      setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "run") { run = !run; if (P.exp !== "arn") X.setParam("exp", "arn"); setChart(); X.note(run ? "Ууршилт явагдаж байна — уншилтаа бүртгэ" : "Хугацааг зогсоолоо"); }
      else if (k === "rd") readA();
      else if (k === "ser") { run = false; if (P.exp !== "arn") { X.setParam("exp", "arn"); } for (let i = 0; i < 8; i++) { ta += 1800; readA(); } dirty = true; }
      else if (k === "fa") fitArn();
      else if (k === "mw") { if (P.exp !== "wwc") X.setParam("exp", "wwc"); measW(); dirty = true; }
      else if (k === "sw") { if (P.exp !== "wwc") X.setParam("exp", "wwc"); X.setParam("sol", "o2"); const q0 = +P.QL; for (const q of [60, 120, 200, 300, 420, 560]) { X.setParam("QL", q); measW(); } X.setParam("QL", q0); fitWW(); dirty = true; }
      else if (k === "fw") fitWW();
      else if (k === "clr") { ar = []; ww = []; fitA = fitW = null; ta = 0; run = false; X.clearRows(); X.result(null); setChart(); dirty = true; }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); tt += dt; fm.uniforms.t.value = tt;
      if (run) { ta += dt * 60 * +P.spd; if (zAt(ta) * ZS > TOP - 0.6) { run = false; X.note("Шингэн дуусах дөхлөө — эсийг дахин дүүргэнэ үү", true); } }
      if (g10(dt) && (dirty || run)) paint();
    },
    read() {
      const A = arnold(), w = wwc(), r = [["Арнольд: t / z", `${nf(ta / 3600, 2)} ц / ${nf(zAt(ta) * 1000, 2)} мм`], ["D (Фуллер)", nf(A.Df * 1e4, 4), "см²/с"]];
      if (fitA) r.push(["D (хэмжсэн)", nf(fitA.D * 1e4, 4), "см²/с"]);
      r.push(["Нойтон хана: Re_f / δ", `${nf(w.Re, 0)} / ${nf(w.del * 1e6, 0)} мкм`], ["k_L / K_L", `${nf(w.kL * 1e5, 2)} / ${nf(w.KL * 1e5, 2)}`, "·10⁻⁵ м/с"], ["Хийн хальсны эсэргүүцэл", nf(w.fG * 100, 1), "%"]);
      if (fitW) r.push(["Sh ∝ Re^n: n", nf(fitW.n, 3)]);
      return r;
    },
    busy: () => run,
    snap: () => ({ seed, nr, run, ta: Math.round(ta), z0, ar: ar.slice(-40), ww: ww.slice(-40) }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; nr = clamp(+s.nr | 0, 0, 1e5); run = !!s.run; ta = num(s.ta, 0, 1e7, 0); z0 = num(s.z0, 0.004, 0.03, z0);
      const A = (a) => (Array.isArray(a) ? a.slice(-40) : []);
      ar = A(s.ar).filter((p) => p && typeof p === "object").map((p) => ({ t: num(p.t, 0, 1e7, 0), z: num(p.z, 0, 100, 0), dz: num(p.dz, -1, 100, 0) }));
      ww = A(s.ww).filter((p) => p && typeof p === "object").map((p) => ({ Re: num(p.Re, 1, 1e4, 1), Sh: num(p.Sh, 1, 1e7, 1), sol: has(SOL, p.sol) ? p.sol : "o2" }));
      setChart(); dirty = true;
    },
  };
  return I;
};

/* ======================= dist — VLE (Отмерын аппарат), Ван Лаар/Маргулес, азеотроп; үечилсэн ректификац (Рэйли) ======================= */
M.dist = (X) => {
  const P = X.p, AW = [8.07131, 1730.63, 233.426];
  // хоёр бүрэлдэхүүнт систем: a — Антуан (мм МУБ, °C), m — идэвхийн загвар (vl — Ван Лаар, mg — Маргулес, id — идеал), p — [A12, A21] (сургалтын утга), lam — ууршилтын дулаан кЖ/моль
  const SYS = {
    ew: { n: "Этанол(1) – ус(2)", a: [[8.20417, 1642.89, 230.3], AW], m: "vl", p: [1.6798, 0.9227], lam: [38.6, 40.7] },
    mw: { n: "Метанол(1) – ус(2)", a: [[8.08097, 1582.271, 239.726], AW], m: "vl", p: [0.58, 0.46], lam: [35.3, 40.7] },
    ac: { n: "Ацетон(1) – хлороформ(2)", a: [[7.11714, 1210.595, 229.664], [6.95465, 1170.966, 226.232]], m: "mg", p: [-0.72, -0.84], lam: [29.1, 29.4] },
    bt: { n: "Бензол(1) – толуол(2)", a: [[6.90565, 1211.033, 220.79], [6.95464, 1344.8, 219.482]], m: "id", p: [0, 0], lam: [30.7, 33.2] },
  };
  const Sy = () => SYS[P.sys] || SYS.ew;
  function gam(m, p, x) { const x1 = clamp(x, 0, 1), x2 = 1 - x1;
    if (m === "vl") { const d = p[0] * x1 + p[1] * x2; if (Math.abs(d) < 1e-9 || p[0] * p[1] <= 0) return [1, 1]; return [Math.exp(p[0] * (p[1] * x2 / d) ** 2), Math.exp(p[1] * (p[0] * x1 / d) ** 2)]; }
    if (m === "mg") return [Math.exp(x2 * x2 * (p[0] + 2 * (p[1] - p[0]) * x1)), Math.exp(x1 * x1 * (p[1] + 2 * (p[0] - p[1]) * x2))];
    return [1, 1]; }
  function bub(x, m, p, Pm) { const s = Sy(), g = gam(m, p, x); let a = -30, b = 260;
    for (let i = 0; i < 48; i++) { const T = 0.5 * (a + b), f = x * g[0] * antoine(s.a[0], T) + (1 - x) * g[1] * antoine(s.a[1], T) - Pm; if (f > 0) b = T; else a = T; }
    const T = 0.5 * (a + b); return { T, y: clamp(x * g[0] * antoine(s.a[0], T) / Pm, 0, 1), g }; }
  let tab = null, tkey = "", fit = null;
  const li = (a, x) => { const u = clamp(x, 0, 1) * 200, i = Math.min(199, Math.floor(u)); return lerp(a[i], a[i + 1], u - i); };
  function table() { const s = Sy(), k = P.sys + "|" + P.Pm; if (k === tkey && tab) return tab; tab = null;
    const xs = new Float64Array(201), ys = new Float64Array(201), Ts = new Float64Array(201); for (let i = 0; i <= 200; i++) { const r = bub(i / 200, s.m, s.p, +P.Pm); xs[i] = i / 200; ys[i] = r.y; Ts[i] = r.T; }
    let az = null; for (let i = 2; i < 199; i++) { const d0 = ys[i] - xs[i], d1 = ys[i + 1] - xs[i + 1]; if (d0 * d1 < 0) { const f = d0 / (d0 - d1); az = { x: lerp(xs[i], xs[i + 1], f), T: lerp(Ts[i], Ts[i + 1], f) }; break; } }
    let lo = 0, hi = 1; if (az) { if (ys[5] > xs[5]) hi = az.x; else lo = az.x; }
    // урвуу хүснэгт x*(y) ажлын мужид (y > x, монотон)
    const y0 = li(ys, lo), y1 = li(ys, hi), inv = new Float64Array(401);
    for (let j = 0; j <= 400; j++) { const y = y0 + (y1 - y0) * j / 400; let a = lo, b = hi; for (let i = 0; i < 32; i++) { const m = 0.5 * (a + b); if (li(ys, m) < y) a = m; else b = m; } inv[j] = 0.5 * (a + b); }
    tkey = k; return (tab = { xs, ys, Ts, az, lo, hi, y0, y1, inv }); }
  const yOf = (x) => li(table().ys, x), TOf = (x) => li(table().Ts, x);
  function xOf(y) { const t = table(); if (y <= t.y0) return t.lo; if (y >= t.y1) return t.hi; const u = (y - t.y0) / (t.y1 - t.y0) * 400, j = Math.min(399, Math.floor(u)); return lerp(t.inv[j], t.inv[j + 1], u - j); }
  function stepN(xD, R, N) { let y = xD, x = xD; for (let n = 0; n < N; n++) { x = xOf(y); y = (R * x + xD) / (R + 1); } return x; }
  function solveXD(xW, R, N) { const t = table(); let a = xW, b = t.hi - 1e-6; if (stepN(b, R, N) < xW) return b; for (let i = 0; i < 34; i++) { const m = 0.5 * (a + b); if (stepN(m, R, N) < xW) a = m; else b = m; } return 0.5 * (a + b); }
  function solveR(xW, xD, N) { if (stepN(xD, 200, N) > xW) return Infinity; let a = 0.05, b = 200; for (let i = 0; i < 34; i++) { const m = Math.sqrt(a * b); if (stepN(xD, m, N) > xW) a = m; else b = m; } return b; }

  /* ---- төлөв ---- */
  let seed = 1, nr = 0, vle = [], dirty = true, flip = 0, lastB = -1;
  const OT = { T: 20, y: 0, xs: 0.3, Te: 20, ye: 0, on: false };
  const B = { on: false, W: 0, Wx: 0, t: 0, E: 0, k: 0, R: 3, xD: 0, rec: [[0, 0], [0, 0]], hist: [], done: false };
  const Yb = new Float64Array(4), Wb = rk4ws(4), g10 = gate(10);
  function otherEq() { const s = Sy(), z = +P.x0, b0 = bub(z, s.m, s.p, +P.Pm), xs = clamp(z - 0.08 * (b0.y - z), 0.001, 0.999), b = bub(xs, s.m, s.p, +P.Pm); OT.xs = xs; OT.Te = b.T; OT.ye = b.y; }
  function bStart() { const xF = +P.xF, t = table(); if (xF <= t.lo + 0.005 || xF >= t.hi - 0.005) { X.note(`x_F = ${xF} нь ректификацын мужаас гадуур (азеотроп x = ${nf(t.az ? t.az.x : 1, 3)})`, true); return false; }
    Object.assign(B, { on: true, W: +P.W0, Wx: +P.W0 * xF, t: 0, E: 0, k: 0, rec: [[0, 0], [0, 0]], hist: [], done: false }); const s = state(xF); B.R = s.R; B.xD = s.xD; B.hist.push([0, xF, s.xD, 0]); return true; }
  const V = () => +P.Qr * 60 / lerp(Sy().lam[1], Sy().lam[0], clamp(B.Wx / Math.max(B.W, 1e-9), 0, 1));
  function state(xW) { const N = +P.N; if (P.bm === "R") return { R: +P.R, xD: solveXD(xW, +P.R, N) }; let R = solveR(xW, +P.xs, N); if (B.k === 0 && R <= +P.Rmax) return { R, xD: +P.xs }; R = +P.Rmax; return { R, xD: solveXD(xW, R, N) }; }
  function fb(y, d) { const xW = clamp(y[1] / Math.max(y[0], 1e-9), 0, 1), s = state(xW), Dr = V() / (s.R + 1); d[0] = -Dr; d[1] = -Dr * s.xD; d[2] = Dr; d[3] = Dr * s.xD; }
  function bStep(h) {
    Yb[0] = B.W; Yb[1] = B.Wx; Yb[2] = B.rec[B.k][0]; Yb[3] = B.rec[B.k][1]; rk4(fb, Yb, h, Wb, 4);
    if (!okArr(Yb, 4) || Yb[0] <= 0) { B.on = false; return; }
    B.W = Yb[0]; B.Wx = clamp(Yb[1], 0, B.W); B.rec[B.k][0] = Yb[2]; B.rec[B.k][1] = Yb[3]; B.t += h;
    const xW = B.Wx / B.W, s = state(xW); B.R = s.R; B.xD = s.xD; B.E += V() * lerp(Sy().lam[1], Sy().lam[0], xW) * h / 3600;
    const hl = B.hist[B.hist.length - 1]; if (B.hist.length < 600 && (!hl || hl[1] - xW >= 0.0015)) B.hist.push([+B.t.toFixed(2), +xW.toFixed(5), +B.xD.toFixed(5), +(1 - B.W / +P.W0).toFixed(4)]);
    if (B.k === 0 && (P.bm === "R" ? B.xD < +P.xs : s.R >= +P.Rmax - 1e-9)) { B.k = 1; X.note(`Үндсэн фракц дууслаа (${nf(B.rec[0][0], 1)} моль) — завсрын фракцын саванд шилжлээ`); X.step(4); }
    if (B.xD <= +P.xF || B.W < 0.08 * +P.W0) { B.on = false; B.done = true; B.hist.push([+B.t.toFixed(2), +xW.toFixed(5), +B.xD.toFixed(5), +(1 - B.W / +P.W0).toFixed(4)]); finishB(); }
  }
  function finishB() {
    const r0 = B.rec[0], r1 = B.rec[1], x0 = r0[0] > 1e-9 ? r0[1] / r0[0] : 0, x1 = r1[0] > 1e-9 ? r1[1] / r1[0] : 0, xW = B.Wx / B.W, rec = r0[1] / (+P.W0 * +P.xF);
    let I = 0; for (let i = 1; i < B.hist.length; i++) { const a = B.hist[i - 1], b = B.hist[i]; I += 0.5 * (1 / Math.max(a[2] - a[1], 1e-6) + 1 / Math.max(b[2] - b[1], 1e-6)) * (a[1] - b[1]); }
    X.row(["Ректификац", P.bm === "R" ? `R = ${P.R}` : `x_D = ${P.xs}`, +nf(xW, 4), +nf(x0, 4), +nf(r0[0], 2), +nf(B.E, 3), `завсрын ${nf(r1[0], 1)} моль (x ${nf(x1, 3)}), гарц ${nf(rec * 100, 1)} %, ${nf(B.t, 1)} мин`]);
    X.result(`<b>Үечилсэн ректификац (${P.bm === "R" ? "тогтмол R = " + P.R : "тогтмол x_D = " + P.xs}, N = ${P.N}):</b> үндсэн фракц ${nf(r0[0], 1)} моль, x̄_D = ${nf(x0, 3)}; 1-р бүрэлдэхүүний гарц ${nf(rec * 100, 1)} %; завсрын фракц ${nf(r1[0], 1)} моль; үлдэгдэл x_W = ${nf(xW, 3)}. Уурын зарцуулалт ${nf(B.E, 2)} кВт·ц (${nf(B.E / Math.max(r0[0], 1e-6), 3)} кВт·ц/моль бүтээгдэхүүн). Рэйли: ln(W₀/W) = ${nf(Math.log(+P.W0 / B.W), 3)}, ∫dx/(x_D − x) = ${nf(I, 3)}.`);
    X.step(3); if (X.rows.filter((r) => r[0] === "Ректификац").length >= 2) X.step(5);
  }
  function fitVLE() {
    const pts = vle.filter((p) => p.x > 0.02 && p.x < 0.98), s = Sy(); if (pts.length < 4) { X.note("Дор хаяж 4 өөр найрлагын VLE цэг хэрэгтэй", true); return; }
    const data = pts.map((p) => { const g1 = p.y * +P.Pm / (p.x * antoine(s.a[0], p.T)), g2 = (1 - p.y) * +P.Pm / ((1 - p.x) * antoine(s.a[1], p.T)), ge = p.x * Math.log(g1) + (1 - p.x) * Math.log(g2); return { x: p.x, g1, g2, ge }; });
    const mg = data.reduce((q, d) => q + Math.abs(Math.log(d.g1)) + Math.abs(Math.log(d.g2)), 0) / (2 * data.length);
    if (mg < 0.03) { fit = null; X.row(["Тааруулалт", "идеал", "—", "—", 1, 1, `дундаж |ln γ| = ${nf(mg, 3)}`]); X.result(`<b>${s.n}:</b> γ₁ ≈ γ₂ ≈ 1 (дундаж |ln γ| = ${nf(mg, 3)} — хэмжилтийн алдааны түвшин). Систем идеал уусмалд ойр тул Раулийн хууль хангалттай; Ван Лаар/Маргулесийн параметр статистикийн хувьд ач холбогдолгүй.`); X.step(2); setChart(); return; }
    let A12, A21, f; const m = P.mdl;
    if (m === "vl") { f = linfit(data.filter((d) => Math.abs(d.ge) > 1e-4).map((d) => [d.x, d.x * (1 - d.x) / d.ge])); if (!f) return; A12 = 1 / f.b; A21 = 1 / (f.a + f.b); }
    else { f = linfit(data.map((d) => [d.x, d.ge / (d.x * (1 - d.x))])); if (!f) return; A12 = f.b; A21 = f.a + f.b; }
    // талбайн тест: хэмжсэн цэгүүд + төгсгөлд тааруулсан загварын хязгаарын утга (ln γ₁^∞ = A₁₂, ln γ₂^∞ = A₂₁)
    const srt = [{ x: 0, l: A12 }].concat(data.slice().sort((a, b) => a.x - b.x).map((d) => ({ x: d.x, l: Math.log(d.g1 / d.g2) })), [{ x: 1, l: -A21 }]); let ar = 0, aa = 0;
    for (let i = 1; i < srt.length; i++) { const dx = srt[i].x - srt[i - 1].x, l0 = srt[i - 1].l, l1 = srt[i].l; ar += 0.5 * (l0 + l1) * dx; aa += 0.5 * (Math.abs(l0) + Math.abs(l1)) * dx; }
    let az = null, py = null; for (let i = 1; i < 200; i++) { const b = bub(i / 200, m, [A12, A21], +P.Pm), d = b.y - i / 200; if (py != null && py * d < 0 && i > 2) { az = { x: (i - 0.5) / 200, T: b.T }; break; } py = d; }
    fit = { m, A12, A21, r2: f.r2, cons: aa > 0 ? Math.abs(ar) / aa * 100 : 0, az };
    const tz = table().az;
    X.row(["Тааруулалт", m === "vl" ? "Ван Лаар" : "Маргулес", "—", "—", +nf(A12, 4), +nf(A21, 4), `R² = ${nf(f.r2, 4)}; R–K талбайн тест ${nf(fit.cons, 1)} %`]);
    X.result(`<b>${m === "vl" ? "Ван Лаар" : "Маргулес"}:</b> A₁₂ = ${nf(A12, 3)}, A₂₁ = ${nf(A21, 3)} (R² = ${nf(f.r2, 4)}; ${s.n}, ${P.Pm} мм МУБ). γ₁<sup>∞</sup> = ${nf(Math.exp(A12), 2)}, γ₂<sup>∞</sup> = ${nf(Math.exp(A21), 2)}. ` +
      (az ? `Загварын азеотроп x = ${nf(az.x, 3)}, T = ${nf(az.T, 1)} °C${tz ? ` (бодит ${nf(tz.x, 3)}, ${nf(tz.T, 1)} °C)` : ""}. ` : tz ? `Азеотроп загварт гарсангүй — бодит x = ${nf(tz.x, 3)}; өөр загвар/цэг нэм. ` : "Азеотропгүй систем. ") +
      `Редлих–Кистерийн талбайн тест: |∫ln(γ₁/γ₂)dx| / ∫|…| = ${nf(fit.cons, 1)} % (${fit.cons < 10 ? "термодинамикийн хувьд нийцтэй" : "нийцгүй — хэмжилтээ шалга"}).`);
    X.step(2); setChart();
  }

  /* ---- 3D: Отмерын аппарат, рефрактометр; үечилсэн ректификацын багана ---- */
  skid(X, 15.4, 5.0, 0, 0.1);
  const OX = -5.6, mant = X.cyl(0.85, 0.7, 0.55, "#475569", { r: 0.6 }); X.add(mant, OX, 0.1, 0); X.tag(mant, "Халаах мантель (тохируулгатай)");
  const fl = X.vessel("rbf", { r: 0.72, h: 2.0, color: "#fef9c3", level: 0.5 }); X.add(fl.g, OX, 0.42, 0); X.tag(fl.g, "Отмерын эргэлтийн аппаратын буцалгах колба (шингэн x)");
  pipe(X, [[OX, 2.4, 0], [OX, 4.1, 0], [OX + 1.2, 4.1, 0], [OX + 1.2, 3.7, 0]], 0.09, X.glass(), { tag: "Уурын хоолой (тусгаарласан, Коттрелийн насос)" });
  const cnd = X.cyl(0.22, 0.22, 1.3, own(X, "#bae6fd", { op: 0.3 }), { open: true }); X.add(cnd, OX + 1.2, 2.4, 0); X.tag(cnd, "Конденсатор (хөргөх ус)");
  const rcv = X.vessel("tube", { r: 0.13, h: 0.9, color: "#e0f2fe", level: 0.1 }); X.add(rcv.g, OX + 1.2, 1.35, 0); X.tag(rcv.g, "Конденсатын хүлээн авагч (y) — дээж авах кран");
  pipe(X, [[OX + 1.2, 1.35, 0], [OX + 1.2, 1.15, 0], [OX + 0.55, 1.15, 0]], 0.04, X.glass(), { tag: "Буцах хоолой (конденсат колба руу)" });
  const th = X.cyl(0.02, 0.02, 1.0, "#e5e7eb", { m: 0.6 }); X.add(th, OX, 3.4, 0.1); X.tag(th, "Pt100 термометр (уурын T)");
  const rf = X.device({ w: 1.3, h: 0.9, d: 1.0, label: "Abbe рефрактометр", screen: { w: 1.0, h: 0.34, y: 0.66 } }); X.add(rf.g, OX + 2.6, 0.1, 1.2, -0.3); X.tag(rf.g, "Рефрактометр — n_D → найрлага (тохируулгын муруй)");
  // ректификацын багана
  const KX = 1.6, km = X.cyl(1.0, 0.85, 0.6, "#475569", { r: 0.6 }); X.add(km, KX, 0.1, 0); const kf = X.vessel("rbf", { r: 0.9, h: 2.4, color: "#fef9c3", level: 0.55 }); X.add(kf.g, KX, 0.45, 0); X.tag(kf.g, "Куб (буцалгагч колба) — W, x_W");
  const colm = X.cyl(0.26, 0.26, 3.2, X.glass(), { open: true }); X.add(colm, KX, 2.9, 0); colm.renderOrder = 3; X.tag(colm, "Насадкат багана (вакуум хүрэмтэй) — N онолын шат");
  const NRg = isLow() ? 70 : 140, ring = new T.InstancedMesh(new T.TorusGeometry(0.05, 0.016, 5, 10), X.mat("#cbd5e1", { m: 0.6, r: 0.35 }), NRg); X.g.add(ring); X.tag(ring, "Насадка (Рашигийн цагираг 6 мм)");
  { const r = rng(4242); for (let i = 0; i < NRg; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.15; _q.setFromEuler(new T.Euler(r() * 3, r() * 3, 0)); _m4.compose(_p.set(KX + Math.cos(a) * d, 3.0 + r() * 3.0, Math.sin(a) * d), _q, _one); ring.setMatrixAt(i, _m4); } }
  const hd = X.cyl(0.3, 0.3, 0.5, "#e2e8f0", { op: 0.6 }); X.add(hd, KX, 6.1, 0); X.tag(hd, "Баганын толгой — рефлюкс хуваагч (соронзон хаалт)");
  const funnel = X.cyl(0.12, 0.02, 0.25, "#94a3b8", { m: 0.6 }); X.add(funnel, KX, 6.2, 0);
  const cnd2 = X.cyl(0.18, 0.18, 1.0, own(X, "#bae6fd", { op: 0.3 }), { open: true }); X.add(cnd2, KX, 6.6, 0); X.tag(cnd2, "Бүрэн конденсатор");
  pipe(X, [[KX + 0.3, 6.25, 0], [KX + 1.6, 5.8, 0], [KX + 2.6, 5.8, 0], [KX + 2.6, 1.6, 0]], 0.035, X.glass(), { tag: "Дистиллятын хоолой → фракц цуглуулагч" });
  const recs = [0, 1].map((i) => { const v = X.vessel("flask", { r: 0.42, h: 1.1, color: i ? "#fed7aa" : "#fef3c7", level: 0 }); X.add(v.g, KX + 2.3 + i * 1.0, 0.1, 0.9); X.tag(v.g, i ? "Завсрын фракц (slop)" : "Үндсэн бүтээгдэхүүн (x_D ≥ шаардлага)"); return v; });
  const hmi = stand(X, 3.5, 2.0, 3.0); X.add(hmi.g, -1.6, 0, -2.4); X.tag(hmi.g, "Процессын дэлгэц");
  const bubO = X.bubbles({ parent: fl.g, x: 0, z: 0, r: 0.35, y0: 0.3, y1: 1.0, n: 40, size: 0.03, speed: 1.2 }), bubK = X.bubbles({ parent: kf.g, x: 0, z: 0, r: 0.45, y0: 0.3, y1: 1.2, n: 50, size: 0.035, speed: 1.3 });

  function setChart() {
    const t = table(), cv = P.cv;
    if (cv === "txy") { const bl = [], dl = [], rb = []; for (let i = 0; i <= 50; i++) { const x = i / 50; bl.push([x, TOf(x)]); dl.push([yOf(x), TOf(x)]); }
      for (let i = 0; i <= 25; i++) { const x = i / 25, b = bub(x, "id", [0, 0], +P.Pm); rb.push([x, b.T]); }
      X.chartCfg({ x: "x₁, y₁ (1-р бүрэлдэхүүний мольн хувь)", y: "T, °C", type: "line", xr: [0, 1], yr: null, lines: t.az ? [{ x: t.az.x, n: "азеотроп", c: "#e11d48" }] : [], series: [{ n: "Буцлах (T–x)", c: "#2563eb" }, { n: "Шүүдэр (T–y)", c: "#e11d48" }, { n: "Рауль (идеал)", c: "#94a3b8" }, { n: "Хэмжсэн x", c: "#16a34a" }, { n: "Хэмжсэн y", c: "#f59e0b" }] });
      X.plotSet(0, bl); X.plotSet(1, dl.sort((a, b) => a[0] - b[0])); X.plotSet(2, rb);
      const sv = vle.slice().sort((a, b) => a.x - b.x); X.plotSet(3, sv.map((p) => [p.x, p.T])); X.plotSet(4, vle.slice().sort((a, b) => a.y - b.y).map((p) => [p.y, p.T]));
    } else if (cv === "xy") { const eq = [], st = []; for (let i = 0; i <= 50; i++) eq.push([i / 50, yOf(i / 50)]);
      const xW = B.W > 0 ? B.Wx / B.W : +P.xF, sR = B.W > 0 ? { R: B.R, xD: B.xD } : state(xW), R = Math.min(sR.R, 500), xD = sR.xD; let y = xD, x; st.push([xD, xD]);
      for (let n = 0; n < +P.N; n++) { x = xOf(y); st.push([x, y]); y = (R * x + xD) / (R + 1); st.push([x, y]); }
      X.chartCfg({ x: "x₁", y: "y₁", type: "line", xr: [0, 1], yr: [0, 1], lines: [], series: [{ n: "Тэнцвэр y*(x)", c: "#2563eb" }, { n: "Диагональ", c: "#94a3b8" }, { n: `Шатлал (R = ${nf(R, 2)}, x_D = ${nf(xD, 3)})`, c: "#e11d48" }] });
      X.plotSet(0, eq); X.plotSet(1, [[0, 0], [1, 1]]); X.plotSet(2, st);
    } else { X.chartCfg({ x: "Нэрсэн хэсэг 1 − W/W₀", y: "Мольн хувь", type: "line", xr: [0, 1], yr: [0, 1], lines: [{ y: +P.xs, n: "x_D шаардлага", c: "#16a34a" }], series: [{ n: "x_D", c: "#e11d48" }, { n: "x_W", c: "#2563eb" }] });
      X.plotSet(0, B.hist.map((h) => [h[3], h[2]])); X.plotSet(1, B.hist.map((h) => [h[3], h[1]])); }
  }
  function paint() {
    dirty = false; const s = Sy(), t = table();
    rcv.setLevel(OT.on ? 0.25 + 0.6 * clamp(OT.y / Math.max(OT.ye, 1e-6), 0, 1) : 0.1); bubO.set(OT.on ? 0.7 : 0);
    rf.scr.set([vle.length ? `n_D → x = ${nf(vle[vle.length - 1].x, 3)}` : "n_D —"]);
    const xW = B.W > 0 ? B.Wx / B.W : +P.xF; kf.setLevel(B.W > 0 ? 0.15 + 0.45 * B.W / +P.W0 : 0.55); bubK.set(B.on ? 0.8 : 0);
    recs.forEach((v, i) => v.setLevel(clamp(B.rec[i][0] / (0.6 * +P.W0), 0, 0.95)));
    hmi.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); txt(c, `VLE ба үечилсэн ректификац · ${s.n}`, 16, 24, { f: F(21), c: "#7dd3fc", mw: W - 32 });
      const L1 = [`p = ${P.Pm} мм МУБ; T_b(1) = ${nf(TOf(1), 1)} °C, T_b(2) = ${nf(TOf(0), 1)} °C`, t.az ? `Азеотроп: x = ${nf(t.az.x, 3)}, T = ${nf(t.az.T, 2)} °C` : "Азеотропгүй",
        `Отмер: z = ${P.x0}, T = ${nf(OT.T, 2)} °C, y_хүлээн авагч = ${nf(OT.y, 3)} ${OT.on ? (Math.abs(OT.y - OT.ye) < 0.002 ? "(тэнцвэр)" : "(эргэлдэж байна)") : ""}`,
        `Куб: W = ${nf(B.W, 1)} моль, x_W = ${nf(xW, 3)}, T = ${nf(TOf(xW), 1)} °C`, `Толгой: x_D = ${nf(B.xD, 3)}, R = ${Number.isFinite(B.R) ? nf(B.R, 2) : "∞"}, t = ${nf(B.t, 1)} мин`, `Фракц: ${nf(B.rec[0][0], 1)} / ${nf(B.rec[1][0], 1)} моль; Q = ${nf(B.E, 2)} кВт·ц`];
      L1.forEach((v, i) => txt(c, v, 16, 64 + i * 36, { f: F(18, 600), mw: W - 32, c: i === 4 && B.on ? "#fde68a" : "#e2e8f0" }));
    });
  }

  const I = {
    title: "Нэрлэг: Отмерын аппаратаар уур–шингэний тэнцвэр, идэвхийн коэффициент, азеотроп ба үечилсэн ректификацын горим",
    goal: "<b>Отмерын эргэлтийн аппаратад</b> янз бүрийн найрлагатай хольцыг тэнцвэрт хүргэж T, x, y-г хэмжиж <b>γ<sub>i</sub> = y<sub>i</sub>p/(x<sub>i</sub>p<sub>i</sub>°)</b>-г тооцох; <b>Ван Лаар/Маргулесийн</b> параметрийг тааруулж T–x–y диаграмм, азеотроп, Редлих–Кистерийн тууштай байдлыг шалгах (Улаанбаатарын 650 мм МУБ-д); <b>үечилсэн ректификацыг</b> тогтмол рефлюкс ба тогтмол найрлагын горимоор явуулж фракц цуглуулах хуваарь, гарц, уурын зарцуулалт, Рэйлийн тэгшитгэлийг харьцуулах.",
    kit: ["Отмерын эргэлтийн VLE аппарат (Коттрелийн насос, хүлээн авагч, кран)", "Pt100 термометр (±0.05 °C), барометр", "Abbe рефрактометр ба тохируулгын муруй (эсвэл GC)", "Насадкат шилэн багана (вакуум хүрэм, 6 мм Рашигийн цагираг)", "Рефлюкс хуваагч (соронзон таймер), бүрэн конденсатор", "Куб колба, халаах мантель (чадал хэмжигч), фракц цуглуулагч"],
    theory: "<p><b>Өөрчилсөн Раулийн хууль:</b> y<sub>i</sub>p = x<sub>i</sub>γ<sub>i</sub>p<sub>i</sub>°(T), p° — Антуан lg p° = A − B/(C + t). Буцлах цэг: Σx<sub>i</sub>γ<sub>i</sub>p<sub>i</sub>° = p. Илүүдэл Гиббс g = G<sup>E</sup>/RT = x₁lnγ₁ + x₂lnγ₂.</p>" +
      "<p><b>Ван Лаар:</b> lnγ₁ = A₁₂[A₂₁x₂/(A₁₂x₁ + A₂₁x₂)]², шугамжуулалт x₁x₂/g = 1/A₁₂ + x₁(1/A₂₁ − 1/A₁₂). <b>Маргулес (3 гишүүнт):</b> g/(x₁x₂) = A₁₂x₂ + A₂₁x₁ (сөрөг хазайлт — ацетон–хлороформ, дээд буцлах цэгтэй азеотроп). <b>Редлих–Кистер</b>: ∫₀¹ln(γ₁/γ₂)dx₁ ≈ 0 (талбайн тест, ≤ 10 %).</p>" +
      "<p><b>Үечилсэн ректификац:</b> материалын баланс −dW = dD, −d(Wx<sub>W</sub>) = x<sub>D</sub>dD → <b>Рэйли</b> ln(W₀/W) = ∫<sub>x_W</sub><sup>x_W0</sup>dx/(x<sub>D</sub> − x). Ажлын шугам y<sub>n+1</sub> = R/(R+1)·x<sub>n</sub> + x<sub>D</sub>/(R+1), N онолын шат (куб орно) — Мак-Кейб–Тиле алхамаар x<sub>D</sub>(x<sub>W</sub>, R)-ийг олно. Тогтмол R: x<sub>D</sub> аажим буурна; тогтмол x<sub>D</sub>: R өсгөнө (R ≤ R<sub>max</sub>). Уурын урсгал V = Q/λ, D = V/(R + 1). Азеотроп нь x<sub>D</sub>-г хязгаарлана. Идэвхийн параметрүүд — сургалтын утга (DECHEMA-д ойр).</p>",
    safety: "Этанол, метанол, ацетон, бензол — шатамхай (бензол хорт хавдар үүсгэгч, толуол хортой), хлороформ — хортой: бүх нэрлэгийг татах шүүгээнд, гал үүсгэгчгүй халаах мантельтай явуулна. Битүү системийг халаахгүй — конденсаторын ус урсаж байгаа, агааржуулалт нээлттэй эсэхийг шалгана. Кубийг хуурай болтол нэрэхгүй (≥ 10 % үлдэгдэл), буцалгах чулуу/хутгуур хэрэглэнэ.",
    steps: ["Отмерын аппаратад хольцыг цэнэглэж тогтворжтол эргэлдүүлнэ", "Колба (x) ба хүлээн авагчаас (y) дээж авч T, x, y-г бүртгэнэ (≥ 6 найрлага)", "γ₁, γ₂-ээс Ван Лаар/Маргулесийн параметр, азеотроп, тууштай байдлыг тодорхойлно", "Үечилсэн ректификацыг сонгосон горимоор явуулна", "Үндсэн ба завсрын фракцыг хуваарийн дагуу цуглуулна", "Тогтмол R ба тогтмол x_D горимын гарц, кВт·ц-ыг харьцуулна"],
    params: [
      { k: "sys", n: "Систем", opts: Object.keys(SYS).map((k) => [k, SYS[k].n]), v: "ew" },
      { k: "Pm", n: "Даралт", u: "мм МУБ", min: 600, max: 780, step: 5, v: 650 },
      { k: "x0", n: "Отмерын цэнэг z₁", min: 0.02, max: 0.98, step: 0.02, v: 0.2 },
      { k: "mdl", n: "Тааруулах загвар", opts: [["vl", "Ван Лаар"], ["mg", "Маргулес"]], v: "vl" },
      { k: "xF", n: "Кубийн цэнэг x_F", min: 0.05, max: 0.8, step: 0.01, v: 0.25 },
      { k: "W0", n: "Цэнэгийн хэмжээ W₀", u: "моль", min: 20, max: 200, step: 5, v: 100 },
      { k: "N", n: "Онолын шат N (куб орно)", min: 2, max: 15, step: 1, v: 8 },
      { k: "bm", n: "Ректификацын горим", opts: [["R", "Тогтмол рефлюкс R"], ["xD", "Тогтмол найрлага x_D"]], v: "R" },
      { k: "R", n: "Рефлюксийн харьцаа R", min: 0.5, max: 20, step: 0.5, v: 3 },
      { k: "xs", n: "Дистиллятын шаардлага x_D", min: 0.5, max: 0.99, step: 0.01, v: 0.8 },
      { k: "Rmax", n: "Хамгийн их R (тогтмол x_D)", min: 5, max: 60, step: 1, v: 25 },
      { k: "Qr", n: "Кубийн халаалт Q", u: "кВт", min: 0.3, max: 3, step: 0.1, v: 1.2 },
      { k: "cv", n: "График", opts: [["txy", "T–x–y диаграмм"], ["xy", "x–y ба шатлал"], ["bat", "Ректификацын явц"]], v: "txy" },
    ],
    actions: [{ k: "ot", n: "Отмерын эргэлт эхлүүлэх", pri: true, icon: "play" }, { k: "smp", n: "x ба y дээж авах", icon: "flask" }, { k: "ser", n: "VLE цуврал (7 найрлага)", icon: "zap" }, { k: "fit", n: "γ-аар загвар тааруулах", icon: "check" },
      { k: "bat", n: "Ректификац эхлүүлэх", icon: "fire" }, { k: "fast", n: "Ректификацыг дуусгах (хурдан)", icon: "timer" }, { k: "stop", n: "Зогсоох", icon: "stop" }],
    chart: { x: "x₁, y₁", y: "T, °C", type: "line", series: [{ n: "T–x" }] },
    cols: ["Туршилт", "Нөхцөл", "x₁ / x_W", "y₁ / x̄_D", "γ₁ / D, моль", "γ₂ / Q, кВт·ц", "Тайлбар"],
    view: { pos: [-1.0, 6.0, 12.8], target: [-1.2, 2.6, 0] },
    reset() { seed = newSeed(); nr = 0; vle = []; fit = null; tab = null; tkey = ""; OT.on = false; otherEq(); OT.T = 20; OT.y = 0; Object.assign(B, { on: false, W: 0, Wx: 0, t: 0, E: 0, k: 0, R: +P.R, xD: 0, rec: [[0, 0], [0, 0]], hist: [], done: false }); setChart(); paint(); X.result(null); },
    onParam(k) {
      if (k === "sys" || k === "Pm") { vle = []; fit = null; X.clearRows(); B.on = false; B.W = 0; B.hist = []; B.rec = [[0, 0], [0, 0]]; }
      if (k === "sys") X.setParam("mdl", Sy().m === "mg" ? "mg" : "vl");
      if (["sys", "Pm", "x0"].includes(k)) otherEq();
      if (["N", "bm", "R", "xs", "Rmax", "xF", "W0", "Qr"].includes(k) && B.on) { B.on = false; X.note("Ректификацын тохиргоо өөрчлөгдсөн — дахин эхлүүлнэ үү"); }
      setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "ot") { otherEq(); OT.on = true; X.step(0); }
      else if (k === "smp") {
        if (!OT.on || Math.abs(OT.y - OT.ye) > 0.004) { X.note("Аппарат тэнцвэрт хүрээгүй байна — эргэлтийг хүлээнэ үү", true); return; }
        const r = rng((seed + 6151 * ++nr) >>> 0), p = { x: +clamp(OT.xs + r.g() * 0.003, 0.001, 0.999).toFixed(4), y: +clamp(OT.ye + r.g() * 0.003, 0.001, 0.999).toFixed(4), T: +(OT.Te + r.g() * 0.05).toFixed(2) };
        vle.push(p); if (vle.length > 40) vle.shift(); const s = Sy(), g1 = p.y * +P.Pm / (p.x * antoine(s.a[0], p.T)), g2 = (1 - p.y) * +P.Pm / ((1 - p.x) * antoine(s.a[1], p.T));
        X.row(["VLE", `z = ${P.x0}, ${P.Pm} мм`, p.x, p.y, +nf(g1, 3), +nf(g2, 3), `T = ${p.T} °C`]); X.step(1); setChart(); dirty = true;
      }
      else if (k === "ser") { const z0 = +P.x0; for (const z of [0.05, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85]) { X.setParam("x0", z); otherEq(); OT.on = true; OT.T = OT.Te; OT.y = OT.ye; I.onAction("smp"); } X.setParam("x0", z0); otherEq(); fitVLE(); }
      else if (k === "fit") fitVLE();
      else if (k === "bat") { if (bStart()) { X.setParam("cv", "bat"); setChart(); X.note("Куб халж байна — толгойд бүрэн рефлюксээр тогтворжоод отбор эхэллээ"); } }
      else if (k === "fast") { if (!B.on && !bStart()) return; let n = 0; while (B.on && n++ < 1500) bStep(clamp(+P.W0 / (V() / ((Number.isFinite(B.R) ? B.R : 50) + 1)) / 300, 0.1, 20)); X.setParam("cv", "bat"); setChart(); dirty = true; }
      else if (k === "stop") { if (B.on) { B.on = false; X.note("Ректификацыг зогсоолоо"); } OT.on = false; dirty = true; }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (OT.on) { OT.T += (OT.Te - OT.T) * (1 - Math.exp(-dt / 1.5)); OT.y += (OT.ye - OT.y) * (1 - Math.exp(-dt / 3)); }
      if (B.on) { let need = dt * 2.5, n = 0; while (B.on && need > 1e-9 && n++ < 40) { const h = Math.min(0.1, need); bStep(h); need -= h; } if (P.cv === "bat" && lastB !== B.hist.length) { lastB = B.hist.length; setChart(); } }
      flip += dt; funnel.rotation.z = B.on ? ((flip * 2) % (+P.R + 1) < 1 ? 0.5 : -0.5) : 0;
      if (g10(dt) && (dirty || OT.on || B.on)) paint();
    },
    read() {
      const t = table(), xW = B.W > 0 ? B.Wx / B.W : +P.xF, r = [["Азеотроп (x, T)", t.az ? `${nf(t.az.x, 3)}, ${nf(t.az.T, 2)} °C` : "байхгүй"], ["Отмер: T / x / y", `${nf(OT.T, 2)} °C / ${nf(OT.xs, 3)} / ${nf(OT.y, 3)}`], ["VLE цэг", vle.length]];
      if (fit) r.push(["A₁₂ / A₂₁", `${nf(fit.A12, 3)} / ${nf(fit.A21, 3)}`]);
      r.push(["Куб: W / x_W", `${nf(B.W, 1)} моль / ${nf(xW, 3)}`], ["Толгой: x_D / R", `${nf(B.xD, 3)} / ${Number.isFinite(B.R) ? nf(B.R, 2) : "∞"}`], ["Уурын зарцуулалт", nf(B.E, 3), "кВт·ц"]);
      return r;
    },
    busy: () => B.on || (OT.on && Math.abs(OT.y - OT.ye) > 0.002),
    snap: () => ({ seed, nr, vle: vle.slice(-40), ot: OT.on, B: { on: B.on, W: B.W, Wx: B.Wx, t: B.t, E: B.E, k: B.k, R: Number.isFinite(B.R) ? B.R : 999, xD: B.xD, rec: B.rec, hist: B.hist.slice(-200), done: B.done } }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; nr = clamp(+s.nr | 0, 0, 1e5);
      vle = (Array.isArray(s.vle) ? s.vle.slice(-40) : []).filter((p) => p && typeof p === "object").map((p) => ({ x: num(p.x, 0.001, 0.999, 0.5), y: num(p.y, 0.001, 0.999, 0.5), T: num(p.T, -50, 300, 80) }));
      const wasOn = OT.on; OT.on = !!s.ot; if (OT.on && !wasOn) otherEq();
      const b = s.B && typeof s.B === "object" ? s.B : null;
      if (b) { B.on = !!b.on; B.W = num(b.W, 0, 1000, 0); B.Wx = num(b.Wx, 0, B.W, 0); B.t = num(b.t, 0, 1e6, 0); B.E = num(b.E, 0, 1e6, 0); B.k = clamp(+b.k | 0, 0, 1); B.R = num(b.R, 0, 1000, 3); B.xD = num(b.xD, 0, 1, 0); B.done = !!b.done;
        B.rec = [0, 1].map((i) => (Array.isArray(b.rec) && Array.isArray(b.rec[i]) ? [num(b.rec[i][0], 0, 1000, 0), num(b.rec[i][1], 0, 1000, 0)] : [0, 0]));
        B.hist = (Array.isArray(b.hist) ? b.hist.slice(-200) : []).filter((h) => Array.isArray(h) && h.length >= 4).map((h) => [num(h[0], 0, 1e6, 0), num(h[1], 0, 1, 0), num(h[2], 0, 1, 0), num(h[3], 0, 1, 0)]); if (B.W <= 0) B.on = false; }
      setChart(); dirty = true;
    },
  };
  return I;
};

/* ======================= flow — Рейнольдсын шилжилт, Колбрукийн ε-тааруулалт, K ба L/D, хоёр фазын урсгал, хавхлагын Cv ======================= */
M.flow = (X) => {
  const P = X.p;
  const muW = (Tc) => 2.414e-5 * Math.pow(10, 247.8 / (Tc + TK - 140)), rhoW = (Tc) => 1000 - 0.0065 * (Tc - 4) ** 2;
  const FLU = { w: ["Ус", 1], gly: ["Глицерин 50 % (масс)", 0] };
  const ENT = { bell: ["Гөлгөр хошуу, тайван сав", 8000], sharp: ["Хурц ирмэгтэй оролт", 3600], grid: ["Сараалж/торон үймүүлэгч", 2500] };
  const PIPE = { pvc: ["Гөлгөр PVC / зэс", 1.5e-6], cs: ["Арилжааны ган", 4.6e-5], galv: ["Цайрдсан ган", 1.5e-4], rust: ["Зэвэрсэн ган", 5e-4] };
  // Хуперийн 2-K (1981): K = K₁/Re + K∞(1 + 1/D_дюйм); L/D — Crane TP-410
  const FIT = { el: ["90° стандарт тохой", 800, 0.4, 30], lr: ["90° урт радиустай тохой", 800, 0.25, 16], gate: ["Хаалттай хавхлага (бүрэн нээлттэй)", 300, 0.1, 8], glob: ["Бөмбөлөгт (globe) хавхлага", 1500, 4.0, 340], ball: ["Бөмбөгөн хавхлага", 300, 0.1, 3], chk: ["Эргэдэг буцах хавхлага", 1500, 1.5, 100], tee: ["Тройник (салаагаар)", 800, 0.8, 60] };
  const VT = { glob: ["Globe (суудалт)", 0.9, 0.72], ball: ["Сегмент бөмбөгөн", 0.6, 0.4], bfly: ["Эрвээхэй (60°)", 0.55, 0.38] };
  const KVS = { 15: 4, 20: 6.3, 25: 10, 32: 16, 40: 25, 50: 40, 65: 63, 80: 100, 100: 160 };
  const SVC = { a: ["Ус 20 °C: Q = 30 м³/ц, p₁ = 6 бар, Δp = 1.5 бар", 30, 6, 1.5, 20], b: ["Ус 85 °C: Q = 12 м³/ц, p₁ = 8 бар, Δp = 6 бар", 12, 8, 6, 85], c: ["Ус 40 °C: Q = 70 м³/ц, p₁ = 4 бар, Δp = 0.5 бар", 70, 4, 0.5, 40] };
  const RGN = ["Давхаргат (гөлгөр)", "Давхаргат (долгионтой)", "Сунасан бөмбөлөг (plug)", "Тасалдмал (slug)", "Цагираг (annular)", "Тархсан бөмбөлөг"];
  const DR = 0.016, DF = 0.0266, LF = 3, DT = 0.05, LT = 3;
  let seed = 1, nr = 0, epsT = 4.6e-5, rey = [], fr = [], lm = [], vq = [], dirty = true, tt = 0, fitE = null;
  const g10 = gate(10);
  /* ---- загварууд ---- */
  function fluid(Tc) { if (P.fl === "gly") { const mu = 6.0e-3 * Math.exp(-0.035 * (Tc - 20)); return { rho: 1126, mu }; } return { rho: rhoW(Tc), mu: muW(Tc) }; }
  function reyS() { const f = fluid(+P.Tw), v = +P.Qr / 60000 / (Math.PI * DR * DR / 4), Re = f.rho * v * DR / f.mu, ReU = (ENT[P.ent] || ENT.bell)[1], ReL = 2040, t = clamp((Re - ReL) / (ReU - ReL), 0, 1);
    return { v, Re, g: t * t * (3 - 2 * t), ReU, ReL }; }
  function colebrook(Re, e, D) { if (Re < 2300) return 64 / Math.max(Re, 1); let x = 8; for (let i = 0; i < 12; i++) x = -2 * Math.log10(e / (3.7 * D) + 2.51 * x / Re); return 1 / (x * x); }
  function fricS() { const f = fluid(+P.Tw), v = +P.Qf / 3600 / (Math.PI * DF * DF / 4), Re = f.rho * v * DF / f.mu, ff = colebrook(Re, epsT, DF), dp = ff * LF / DF * f.rho * v * v / 2; return { v, Re, f: ff, dp, rho: f.rho }; }
  const Kfit = (k, Re) => { const F = FIT[k] || FIT.el; return F[1] / Math.max(Re, 1) + F[2] * (1 + 1 / (DF / 0.0254)); };
  function regime(jG, jL) { const ja = jL < 0.1 ? 20 : 20 * Math.pow(0.1 / jL, 0.27); if (jG >= ja) return 4; if (jL >= 4) return 5; if (jL < 0.15) return jG < 3 ? 0 : 1; return jG < 0.9 ? 2 : 3; }
  function twoS() {
    const jL = Math.pow(10, +P.ljL), jG = Math.pow(10, +P.ljG), rl = 998, ml = 1.0e-3, rg = 1.75, mg = 1.8e-5, ReL = rl * jL * DT / ml, ReG = rg * jG * DT / mg;
    const fF = (Re) => (Re < 2000 ? 64 / Re : 0.316 / Math.pow(Re, 0.25)), dL = fF(ReL) * rl * jL * jL / (2 * DT), dG = fF(ReG) * rg * jG * jG / (2 * DT), Xm = Math.sqrt(dL / dG);
    const C = ReL >= 2000 ? (ReG >= 2000 ? 20 : 10) : (ReG >= 2000 ? 12 : 5), phi2 = 1 + C / Xm + 1 / (Xm * Xm), a = Math.pow(1 + Math.pow(Xm, 0.8), -0.378), rg2 = regime(jG, jL);
    let lo = -1, hi = 1; for (let i = 0; i < 24; i++) { const m = 0.5 * (lo + hi), th = 2 * Math.acos(-m), af = (th - Math.sin(th)) / TAU; if (af < 1 - a) lo = m; else hi = m; }
    return { jL, jG, ReL, ReG, dL, dG, X: Xm, C, phi2, dp: phi2 * dL * LT, a, rg: rg2, hl: 0.5 * (lo + hi) };
  }
  function valveS(o = {}) {
    const vt = VT[o.vt || P.vt] || VT.glob, kvs = KVS[o.DN || P.DN] || 40, h = (o.h ?? +P.open) / 100, kv = h <= 0.02 ? kvs * Math.pow(50, -0.98) * h / 0.02 : kvs * Math.pow(50, h - 1);
    const Tc = o.T ?? +P.Tv, p1 = o.p1 ?? +P.p1, dp = Math.min(o.dp ?? +P.dP, p1 - 0.05), sg = rhoW(Tc) / 1000, pv = antoine([8.07131, 1730.63, 233.426], Tc) / 750.062, FF = 0.96 - 0.28 * Math.sqrt(pv / 220.64);
    const dch = vt[1] * vt[1] * (p1 - FF * pv), choked = dp >= dch, q = kv * Math.sqrt((choked ? dch : dp) / sg), inc = dp > 0.75 * vt[1] * vt[1] * (p1 - pv), flash = p1 - dp < pv;
    return { kv, kvs, q, dch, choked, inc, flash, pv, FF, sg, FL: vt[1], h, dp, p1 };
  }
  function fitEps() {
    const pts = fr.filter((p) => p.Re > 4000); if (pts.length < 4) { X.note("Турбулент мужид (Re > 4000) дор хаяж 4 цэг хэрэгтэй", true); return; }
    const J = (le) => pts.reduce((s, p) => s + (1 / Math.sqrt(p.f) - 1 / Math.sqrt(colebrook(p.Re, Math.pow(10, le), DF))) ** 2, 0);
    let a = -7, b = -2.3; const gr = 0.618034; let c = b - gr * (b - a), d = a + gr * (b - a);
    for (let i = 0; i < 60; i++) { if (J(c) < J(d)) b = d; else a = c; c = b - gr * (b - a); d = a + gr * (b - a); }
    const e = Math.pow(10, 0.5 * (a + b)); fitE = { e, rms: Math.sqrt(J(0.5 * (a + b)) / pts.length) };
    X.row(["Колбрук", PIPE[P.pipe][0], `${pts.length} цэг`, "—", +nf(e * 1e6, 1), `ε/D = ${sci(e / DF)}, RMS(1/√f) ${nf(fitE.rms, 3)}`]);
    X.result(`<b>Колбрукийн тааруулалт:</b> хамгийн бага квадратаар ε = <b>${nf(e * 1e6, 1)} мкм</b> (ε/D = ${sci(e / DF)}; ${PIPE[P.pipe][0]} — гарын авлагын ${nf(PIPE[P.pipe][1] * 1e6, 1)} мкм). 1/√f-ийн RMS үлдэгдэл ${nf(fitE.rms, 3)}. ${e > 2 * PIPE[P.pipe][1] ? "Хоолой бохирдсон/зэвэрсэн — даралтын алдагдлын тооцоонд хэмжсэн ε-г ашиглана." : "Хэмжсэн ε гарын авлагын утгатай ойр."}`);
    X.step(1); setChart();
  }

  /* ---- 3D ---- */
  skid(X, 15.4, 5.6, 0, 0.1);
  const RX0 = -6.6, RX1 = -1.2, RY = 2.4, ht = X.box(1.1, 1.3, 1.1, own(X, "#bae6fd", { op: 0.28, side: true })); X.add(ht, RX0 - 0.6, RY - 0.65, 0); ht.renderOrder = 2; X.tag(ht, "Тогтмол түвшний сав (хэт урсгалтай)");
  X.add(X.box(0.12, RY - 0.65, 0.12, "#475569"), RX0 - 0.6, 0.1, 0);
  const rp = X.cyl(0.09, 0.09, RX1 - RX0, X.glass(), { open: true }); rp.rotation.z = -Math.PI / 2; X.add(rp, RX0, RY, 0); rp.renderOrder = 2; X.tag(rp, "Рейнольдсын шилэн хоолой Ø16 мм, L = 1.2 м");
  const ND = isLow() ? 220 : 420, dg = new T.BufferGeometry(), da = new Float32Array(ND * 3); dg.setAttribute("position", new T.BufferAttribute(da, 3));
  const dye = new T.Points(dg, new T.PointsMaterial({ color: X.col("#dc2626"), size: 0.05, transparent: true, opacity: 0.9, depthWrite: false })); dye.frustumCulled = false; X.g.add(dye); X.tag(dye, "Будгийн шугам (KMnO₄)");
  const dR = rng(77), dS = new Float32Array(ND), dO = new Float32Array(ND * 2); for (let i = 0; i < ND; i++) { dS[i] = i / ND; const a = dR() * TAU, r = Math.sqrt(dR()); dO[2 * i] = Math.cos(a) * r; dO[2 * i + 1] = Math.sin(a) * r; }
  X.add(X.cyl(0.015, 0.015, 0.7, "#e5e7eb", { m: 0.8 }), RX0 + 0.02, RY, 0); const rv = cvalve(X, "#1d4ed8"); X.add(rv.g, RX1 + 0.3, RY, 0); X.tag(rv.g, "Гаралтын хавхлага — зарцуулалтыг тохируулна");
  // үрэлтийн стенд (доод хоолой)
  const FY = 1.0, fp = pipe(X, [[RX0, FY, -0.4], [RX1 + 0.6, FY, -0.4]], 0.11, "#64748b", { tag: "Туршилтын хэсэг DN25 (Ø26.6 мм), L = 3 м — Δp дифманометр" });
  const fitM = X.add(X.sphere(0.2, "#475569", { seg: 14 }), RX1 + 0.9, FY, -0.4); X.tag(fitM, "Солигддог холбоос (тохой/хавхлага) — K хэмжих");
  const mag = X.cyl(0.17, 0.17, 0.5, "#1e3a8a", { r: 0.4 }); mag.rotation.z = Math.PI / 2; X.add(mag, RX0 + 1.0, FY, -0.4); X.tag(mag, "Соронзон урсгал хэмжигч (FT)");
  const dpT = X.device({ w: 1.0, h: 0.8, d: 0.6, label: "Δp", screen: { w: 0.8, h: 0.3, y: 0.58 } }); X.add(dpT.g, RX0 + 2.6, 0.1, 0.5); X.tag(dpT.g, "Ялгаварын даралт дамжуулагч (DPT, ±0.075 %)");
  for (const x of [RX0 + 0.3, RX1 + 0.3]) pipe(X, [[x, FY + 0.1, -0.4], [x, FY + 0.55, -0.4], [RX0 + 2.6, FY + 0.55, 0.2]], 0.015, "#f59e0b");
  // хоёр фазын хоолой
  const TX0 = 0.4, TX1 = 6.6, TY = 1.3, TZ = 1.0, tpm = new T.ShaderMaterial({ uniforms: { t: { value: 0 }, mode: { value: 3 }, hl: { value: 0 }, spd: { value: 1 }, cL: { value: X.col("#2563eb") }, cG: { value: X.col("#e2e8f0") } }, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: "varying float vS; varying float vH; varying float vZ; void main(){ vS = position.y; vH = position.x / 0.25; vZ = position.z / 0.25; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform float t; uniform float mode; uniform float hl; uniform float spd; uniform vec3 cL; uniform vec3 cG; varying float vS; varying float vH; varying float vZ;\n" +
      "float hs(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n" +
      "void main(){ float s = vS; float liq = 0.0;\n" +
      " if (mode < 0.5) liq = step(vH, hl);\n" +
      " else if (mode < 1.5) liq = step(vH, hl + 0.16 * sin(s * 9.0 - t * spd * 5.0) * (0.6 + 0.4 * sin(s * 2.3 + t)));\n" +
      " else if (mode < 2.5) { float b = fract((s - t * spd) * 0.32); liq = (b < 0.5 && vH > 0.45 - 0.25 * sin(b * 6.283)) ? 0.0 : 1.0; }\n" +
      " else if (mode < 3.5) { float b = fract((s - t * spd) * 0.22); liq = b < 0.32 ? 1.0 : step(vH, hl + 0.1 * sin(s * 7.0 - t * 9.0)); }\n" +
      " else if (mode < 4.5) { float d = hs(vec2(floor(s * 14.0 - t * spd * 14.0), floor(vZ * 9.0 + vH * 9.0))); liq = 0.45 + 0.3 * step(0.75, d) + 0.25 * step(vH, -0.75); }\n" +
      " else { float d = hs(vec2(floor(s * 22.0 - t * spd * 22.0), floor(vZ * 14.0 + vH * 14.0))); liq = d > 0.82 ? 0.0 : 1.0; }\n" +
      " gl_FragColor = linearToOutputTexel(vec4(mix(cG, cL, clamp(liq, 0.0, 1.0)), 0.45 + 0.4 * liq)); }" });
  const tpp = new T.Mesh(new T.CylinderGeometry(0.25, 0.25, TX1 - TX0, 40, 1, true), tpm); tpp.rotation.z = Math.PI / 2; tpp.position.set((TX0 + TX1) / 2, TY, TZ); tpp.renderOrder = 2; X.g.add(tpp); X.tag(tpp, "Хоёр фазын тунгалаг хоолой Ø50 мм (агаар–ус)");
  const tps = X.cyl(0.27, 0.27, TX1 - TX0, X.glass(), { open: true }); tps.rotation.z = -Math.PI / 2; X.add(tps, TX0, TY, TZ); tps.renderOrder = 3;
  const mixr = X.box(0.5, 0.6, 0.6, "#475569", { m: 0.4 }); X.add(mixr, TX0 - 0.3, TY - 0.3, TZ); X.tag(mixr, "Холигч (агаар + ус)");
  const sep = vvessel(X, 0.45, 0.9, "#cbd5e1", { legs: 0.3 }); X.add(sep.g, TX1 + 0.6, 0.1, TZ); X.tag(sep.g, "Сепаратор (агаар гадагш, ус буцна)");
  for (const s of [-1, 1]) X.add(X.box(0.1, TY - 0.15, 0.4, "#475569"), (TX0 + TX1) / 2 + s * 2.2, 0.1, TZ);
  // хавхлагын туршилтын стенд
  const VX = 3.6, VY = 1.2, VZ = -1.6; pipe(X, [[VX - 2.6, VY, VZ], [VX + 2.6, VY, VZ]], 0.1, "#94a3b8", { tag: "Хавхлагын туршилтын шугам (IEC 60534-2-3)" });
  const cv = cvalve(X, "#16a34a"); cv.g.scale.setScalar(1.8); X.add(cv.g, VX, VY, VZ); X.tag(cv.g, "Удирдах хавхлага — Kv, F_L, choked урсгал");
  const vpm = pump(X, "#0f766e"); X.add(vpm.g, VX - 3.4, 0.1, VZ, Math.PI); const g1 = X.cyl(0.16, 0.16, 0.06, "#f8fafc"); g1.rotation.x = Math.PI / 2; X.add(g1, VX - 1.0, VY + 0.45, VZ + 0.03); const g2 = g1.clone(); X.add(g2, VX + 1.0, VY + 0.45, VZ + 0.03);
  X.tag(g1, "p₁ манометр"); X.tag(g2, "p₂ манометр"); const cav = flowDots(X, [[VX + 0.3, VY, VZ], [VX + 2.4, VY, VZ]], 60, "#ffffff", 0.06);
  const hmi = stand(X, 3.4, 1.9, 3.0); X.add(hmi.g, -2.4, 0, -2.5); X.tag(hmi.g, "DAQ / SCADA дэлгэц");

  function setChart() {
    const e = P.exp;
    if (e === "rey") { X.chartCfg({ x: "Re", y: "Үймрэлийн хувь γ", type: "both", logy: false, xr: null, yr: [0, 1.05], lines: [{ x: 2040, n: "Re_L", c: "#64748b" }], series: [{ n: "Ажиглалт", c: "#dc2626" }] }); X.plotSet(0, rey.slice().sort((a, b) => a[0] - b[0])); }
    else if (e === "fric") { const sm = [], fe = []; for (let i = 0; i <= 40; i++) { const Re = Math.pow(10, 2.8 + i / 40 * 2.6); sm.push([Math.log10(Re), colebrook(Re, 1.5e-6, DF)]); if (fitE) fe.push([Math.log10(Re), colebrook(Re, fitE.e, DF)]); }
      X.chartCfg({ x: "lg Re", y: "f (Дарси)", type: "line", logy: true, xr: [2.8, 5.4], yr: [0.012, 0.1], lines: [], series: [{ n: "Хэмжилт", c: "#dc2626" }, { n: "Гөлгөр хоолой", c: "#94a3b8" }, { n: "Колбрук (тааруулсан ε)", c: "#2563eb" }] });
      X.plotSet(0, fr.slice().sort((a, b) => a.Re - b.Re).map((p) => [Math.log10(p.Re), p.f])); X.plotSet(1, sm); X.plotSet(2, fe); }
    else if (e === "two") { const c20 = [], c5 = []; for (let i = 0; i <= 30; i++) { const x = Math.pow(10, -2 + i / 10); c20.push([Math.log10(x), 0.5 * Math.log10(1 + 20 / x + 1 / (x * x))]); c5.push([Math.log10(x), 0.5 * Math.log10(1 + 5 / x + 1 / (x * x))]); }
      X.chartCfg({ x: "lg X (Локхарт–Мартинелли)", y: "lg φ_L", type: "line", logy: false, xr: [-2, 1], yr: null, lines: [], series: [{ n: "Хэмжилт", c: "#dc2626" }, { n: "Чисхолм C = 20 (tt)", c: "#2563eb" }, { n: "C = 5 (vv)", c: "#94a3b8" }] });
      X.plotSet(0, lm.slice().sort((a, b) => a[0] - b[0])); X.plotSet(1, c20); X.plotSet(2, c5); }
    else { const th = []; for (let i = 0; i <= 40; i++) { const dp = (+P.p1 - 0.05) * i / 40; th.push([Math.sqrt(dp), valveS({ dp }).q]); }
      X.chartCfg({ x: "√Δp, √бар", y: "Q, м³/ц", type: "line", logy: false, xr: null, yr: null, lines: [], series: [{ n: "Хэмжилт", c: "#dc2626" }, { n: "IEC 60534 загвар", c: "#2563eb" }] });
      X.plotSet(0, vq.slice().sort((a, b) => a[0] - b[0])); X.plotSet(1, th); }
  }
  function measure() {
    const r = rng((seed + 3571 * ++nr) >>> 0), e = P.exp;
    if (e === "rey") { const s = reyS(), g = clamp(s.g + r.g() * 0.05, 0, 1), lab = g < 0.05 ? "ламинар (шулуун шугам)" : g > 0.95 ? "турбулент (бүрэн холилдсон)" : "шилжилтийн (пафф/үймрэлийн бөөм)";
      rey.push([Math.round(s.Re), +g.toFixed(3)]); if (rey.length > 60) rey.shift(); X.row(["Рейнольдс", `${FLU[P.fl][0]}, ${P.Tw} °C, ${ENT[P.ent][0]}`, Math.round(s.Re), `${nf(+P.Qr, 2)} л/мин`, +nf(g, 2), lab]); X.step(0); }
    else if (e === "fric") { const s = fricS(), dp = s.dp * (1 + r.g() * 0.005) + r.g() * 5, f = 2 * dp * DF / (s.rho * s.v * s.v * LF);
      fr.push({ Re: Math.round(s.Re), f: +f.toFixed(5) }); if (fr.length > 60) fr.shift(); X.row(["Үрэлт", PIPE[P.pipe][0], Math.round(s.Re), +nf(dp / 1000, 3), +nf(f, 5), `v = ${nf(s.v, 2)} м/с, h_f = ${nf(dp / (s.rho * GR), 3)} м`]); X.step(0); }
    else if (e === "two") { const s = twoS(), fl = [0, 0.02, 0.05, 0.12, 0.06, 0.04][s.rg], ph2 = s.phi2 * (1 + r.g() * (0.04 + fl)), lx = Math.log10(s.X);
      lm.push([+lx.toFixed(3), +(0.5 * Math.log10(ph2)).toFixed(4)]); if (lm.length > 60) lm.shift();
      X.row(["Хоёр фаз", `j_G ${nf(s.jG, 2)}, j_L ${nf(s.jL, 3)} м/с`, `${Math.round(s.ReL)} / ${Math.round(s.ReG)}`, +nf(ph2 * s.dL * LT / 1000, 3), +nf(Math.sqrt(ph2), 3), `${RGN[s.rg]}; X = ${nf(s.X, 3)}, C = ${s.C}, α = ${nf(s.a, 2)}`]); X.step(2); }
    else { const s = valveS(), q = s.q * (1 + r.g() * 0.005); vq.push([+Math.sqrt(s.dp).toFixed(4), +q.toFixed(3)]); if (vq.length > 60) vq.shift();
      X.row(["Хавхлага", `${VT[P.vt][0]} DN${P.DN}, ${P.open} %`, `Δp ${nf(s.dp, 2)} бар`, +nf(q, 2), +nf(q * Math.sqrt(s.sg / s.dp), 2), s.flash ? "уурших (flashing)" : s.choked ? `CHOKED (Δp_ch = ${nf(s.dch, 2)} бар)` : s.inc ? "кавитац эхэлсэн" : "хэвийн"]); X.step(3); }
    setChart(); dirty = true;
  }
  function measK() { const s = fricS(), r = rng((seed + 911 * ++nr) >>> 0), K = Kfit(P.fit, s.Re) * (1 + r.g() * 0.03), fT = 0.25 / Math.log10(epsT / (3.7 * DF)) ** 2, F = FIT[P.fit] || FIT.el;
    X.row(["Холбоос K", F[0], Math.round(s.Re), +nf(K * s.rho * s.v * s.v / 2000, 3), +nf(K, 3), `L/D = K/f_T = ${nf(K / fT, 0)} (Crane ${F[3]}), f_T = ${nf(fT, 4)}`]); X.step(1); }
  function sizeV() {
    const sv = SVC[P.svc] || SVC.a, vt = VT[P.vt], base = valveS({ h: 100, p1: sv[2], dp: sv[3], T: sv[4] }), dpe = base.choked ? base.dch : sv[3], kvr = sv[1] * Math.sqrt(base.sg / dpe), kvs = KVS[P.DN], h = 1 + Math.log(kvr / kvs) / Math.log(50);
    const ok = h >= 0.2 && h <= 0.85 && !base.choked && !base.flash;
    X.row(["Хэмжээлэлт", sv[0], `DN${P.DN} (Kvs ${kvs})`, +nf(kvr, 2), +nf(h * 100, 0), ok ? "тохирно" : base.choked || base.flash ? "choked/кавитац — өндөр F_L, анти-кавитацын trim" : h > 0.85 ? "хэт жижиг (> 85 %)" : "хэт том (< 20 %)"]);
    X.result(`<b>${sv[0]}:</b> p_v = ${nf(base.pv, 3)} бар, F_F = ${nf(base.FF, 3)}, Δp_choked = F_L²(p₁ − F_F·p_v) = ${nf(base.dch, 2)} бар → ${base.choked ? "<b>choked</b> — Kv-г Δp_ch-аар тооцно" : "choked биш"}. Шаардлагатай <b>Kv = ${nf(kvr, 2)}</b> (Cv = ${nf(kvr * 1.156, 2)}). ${vt[0]} DN${P.DN} (Kvs ${kvs}, тэнцүү хувийн шинж R = 50): нээлт ≈ <b>${nf(h * 100, 0)} %</b> — ${ok ? "20–85 %-ийн мужид, тохирно." : "мужаас гадуур эсвэл кавитацтай — өөр хэмжээ/төрөл сонго."}`);
    if (ok) X.step(4);
  }
  function paint() {
    dirty = false; const s = twoS(), v = valveS(), w = reyS(), fs = fricS();
    tpm.uniforms.mode.value = s.rg; tpm.uniforms.hl.value = s.hl; tpm.uniforms.spd.value = clamp(Math.log10(1 + (s.jG + s.jL) * 3) * 1.2, 0.2, 3);
    rv.set(clamp(+P.Qr / 12, 0, 1)); cv.set(+P.open / 100); cav.set(v.choked || v.inc || v.flash ? 2.5 : 0); dpT.scr.set([`${nf(fs.dp / 1000, 2)} кПа`]);
    hmi.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      if (P.exp === "two") { const pl = miniPlot(c, 8, 8, W - 16, H - 16, [], { xr: [-1, 2], yr: [-2.3, 0.8], title: `Мандхейн зураг (ойролцоо): ${RGN[s.rg]}`, xl: "lg j_G, м/с  —  lg j_L (босоо)" });
        c.strokeStyle = "#64748b"; c.lineWidth = 2; const seg = (a, b) => { c.beginPath(); c.moveTo(pl.X(a[0]), pl.Y(a[1])); c.lineTo(pl.X(b[0]), pl.Y(b[1])); c.stroke(); };
        seg([-1, Math.log10(0.15)], [Math.log10(20), Math.log10(0.15)]); seg([Math.log10(3), -2.3], [Math.log10(3), Math.log10(0.15)]); seg([Math.log10(0.9), Math.log10(0.15)], [Math.log10(0.9), Math.log10(4)]); seg([-1, Math.log10(4)], [1, Math.log10(4)]);
        c.beginPath(); for (let i = 0; i <= 20; i++) { const lj = -2.3 + i / 20 * 3.1, jl = Math.pow(10, lj), ja = jl < 0.1 ? 20 : 20 * Math.pow(0.1 / jl, 0.27); i ? c.lineTo(pl.X(Math.log10(ja)), pl.Y(lj)) : c.moveTo(pl.X(Math.log10(ja)), pl.Y(lj)); } c.stroke();
        c.fillStyle = "#f43f5e"; c.beginPath(); c.arc(pl.X(+P.ljG), pl.Y(+P.ljL), 9, 0, TAU); c.fill(); return; }
      txt(c, "DAQ · урсгалын стенд", 16, 24, { f: F(22), c: "#7dd3fc" });
      const L1 = P.exp === "rey" ? [`Re = ${nf(w.Re, 0)} (v = ${nf(w.v, 3)} м/с)`, `${ENT[P.ent][0]}: Re_U ≈ ${w.ReU}`, `Үймрэлийн хувь γ = ${nf(w.g, 2)}`, w.g < 0.05 ? "Будаг: шулуун утас (ламинар)" : w.g > 0.95 ? "Будаг: бүрэн холилдсон" : "Будаг: үе үе пафф"]
        : P.exp === "fric" ? [`${PIPE[P.pipe][0]}: Re = ${nf(fs.Re, 0)}`, `v = ${nf(fs.v, 2)} м/с, Δp = ${nf(fs.dp / 1000, 3)} кПа`, `f = ${nf(fs.f, 4)} (бодит ε нууц)`, fitE ? `Тааруулсан ε = ${nf(fitE.e * 1e6, 1)} мкм` : "ε-г хэмжилтээр тааруулна"]
        : [`${VT[P.vt][0]} DN${P.DN}, нээлт ${P.open} %, Kv = ${nf(v.kv, 2)}`, `p₁ = ${P.p1} бар, Δp = ${nf(v.dp, 2)} бар, T = ${P.Tv} °C`, `Q = ${nf(v.q, 2)} м³/ц, Δp_ch = ${nf(v.dch, 2)} бар`, v.flash ? "УУРШИХ (flashing)" : v.choked ? "CHOKED — урсгал хязгаарлагдсан" : v.inc ? "Кавитац эхэлсэн (дуу чимээ)" : "Хэвийн"];
      L1.forEach((t2, i) => txt(c, t2, 16, 70 + i * 40, { f: F(20, 600), mw: W - 32, c: i === 3 && (v.choked || v.flash) && P.exp === "valve" ? "#fca5a5" : "#e2e8f0" }));
    });
  }

  const I = {
    title: "Шингэн ба хийн урсгал: Рейнольдсын шилжилт, Колбрукийн барзгаршил, холбоосын K, хоёр фазын урсгал ба хавхлагын Cv",
    goal: "<b>Рейнольдсын аппаратад</b> оролтын үймээн ба зуурамтгай чанараас хамаарах шилжилтийн Re-ийг үймрэлийн хувиар (intermittency) тодорхойлох; DN25 хоолойн Δp-ээс f-ийг хэмжиж <b>Колбрукийн тэгшитгэлээр</b> барзгаршил ε-г хамгийн бага квадратаар тааруулах, холбоосын <b>K ба L/D</b>-г (Хупер 2-K, Crane TP-410) хэмжих; агаар–усны <b>хоёр фазын</b> горимыг ажиглаж <b>Локхарт–Мартинелли–Чисхолмын</b> φ<sub>L</sub>-тэй харьцуулах; удирдах хавхлагын Kv, F<sub>L</sub>, <b>choked урсгал</b>-ыг хэмжиж IEC 60534-2-1-ээр хэмжээлэх.",
    kit: ["Рейнольдсын аппарат: тогтмол түвшний сав, Ø16 мм шилэн хоолой, KMnO₄ будгийн зүү", "DN25 туршилтын хэсгүүд (PVC, ган, цайрдсан, зэвэрсэн), соронзон урсгал хэмжигч, DPT", "Солигддог холбоос: тохой, хаалттай/globe/бөмбөгөн/буцах хавхлага, тройник", "Ø50 мм тунгалаг хоёр фазын хоолой, агаарын ротаметр, холигч, сепаратор", "Хавхлагын стенд: насос, p₁/p₂ манометр, globe/сегмент/эрвээхэй хавхлага DN15–100", "DAQ / SCADA"],
    theory: "<p><b>Шилжилт:</b> Re = ρvD/μ. Re &lt; Re<sub>L</sub> ≈ 2040 үед үймрэл унтарна; дээд хил Re<sub>U</sub> оролтын үймээнээс хамаарна (тайван гөлгөр оролтод ~10⁴ хүртэл). Хооронд үймрэлийн «пафф» — үймрэлийн хувь γ(Re).</p>" +
      "<p><b>Үрэлт:</b> Дарси–Вейсбах Δp = f(L/D)ρv²/2 → f = 2ΔpD/(ρv²L). Колбрук: 1/√f = −2lg(ε/3.7D + 2.51/(Re√f)); ε-г Σ(1/√f<sub>хэмж</sub> − 1/√f<sub>Колбрук</sub>)² минимумаар (алтан огтлол). <b>Холбоос:</b> Δp = Kρv²/2, Хупер K = K₁/Re + K<sub>∞</sub>(1 + 1/D<sub>дюйм</sub>); Crane: K = (L/D)·f<sub>T</sub>, f<sub>T</sub> — бүрэн турбулент f.</p>" +
      "<p><b>Хоёр фаз:</b> гадаргуун хурд j<sub>G</sub>, j<sub>L</sub>; Мандхейн (1974) зураг — давхаргат, долгионтой, сунасан бөмбөлөг, slug, annular, тархсан бөмбөлөг (энд хилийг ойролцоо). Локхарт–Мартинелли: X² = (dp/dz)<sub>L</sub>/(dp/dz)<sub>G</sub>, Чисхолм φ<sub>L</sub>² = 1 + C/X + 1/X² (C = 20 tt, 12 vt, 10 tv, 5 vv); хийн эзлэх хувь α = (1 + X<sup>0.8</sup>)<sup>−0.378</sup> (Уоллис).</p>" +
      "<p><b>Хавхлага (IEC 60534-2-1 / ISA-75.01):</b> Q = Kv√(Δp/SG) (м³/ц, бар); Cv = 1.156Kv. Choked: Δp<sub>ch</sub> = F<sub>L</sub>²(p₁ − F<sub>F</sub>p<sub>v</sub>), F<sub>F</sub> = 0.96 − 0.28√(p<sub>v</sub>/p<sub>c</sub>); p₂ &lt; p<sub>v</sub> — уурших. Тэнцүү хувийн шинж Kv = Kvs·R<sup>h−1</sup> (R = 50); сонгосон хэмжээ 20–85 % нээлттэй ажиллах ёстой. K₁, K<sub>∞</sub>, F<sub>L</sub>, Мандхейн хил — сургалтын утга.</p>",
    safety: "Даралттай туршилтын шугамыг ажиллуулахын өмнө фланц, хаалтыг шалгаж хамгаалалтын хаалт буулгана; хавхлагын стендийг насосны тэжээлийн даралтын хязгаараас (16 бар) хэтрүүлэхгүй. Кавитац, choked урсгал үед дуу чимээ 85 дБА-аас давж болох тул чихэвч зүүнэ. Хоёр фазын шугамын агаарын даралтыг редуктороор хязгаарлаж, сепараторын агааржуулалт нээлттэй байлгана. KMnO₄ — исэлдүүлэгч, бээлийтэй харьцана.",
    steps: ["Урсгалыг алхамчлан өөрчилж будгийн төлөв, Re-г бүртгэнэ (3 өөр оролтын нөхцөлд)", "DN25 хоолойд 8–10 зарцуулалтаар Δp хэмжиж Колбрукаар ε тааруулж, холбоосын K-г хэмжинэ", "Хоёр фазын 6–8 горимыг ажиглаж Δp-ийг Локхарт–Мартинеллитэй харьцуулна", "Хавхлагын Δp-ийг өсгөж Q–√Δp-ээс choked хил ба F_L-г олно", "Өгөгдсөн үйлчилгээнд хавхлагын төрөл, DN-ийг IEC 60534-ээр сонгоно"],
    params: [
      { k: "exp", n: "Туршилт", opts: [["rey", "Рейнольдсын шилжилт"], ["fric", "Үрэлт, ε ба холбоосын K"], ["two", "Хий–шингэний хоёр фаз"], ["valve", "Хавхлагын Kv, choked урсгал"]], v: "rey" },
      { k: "fl", n: "Шингэн (Рейнольдс)", opts: Object.keys(FLU).map((k) => [k, FLU[k][0]]), v: "w" },
      { k: "ent", n: "Оролтын нөхцөл", opts: Object.keys(ENT).map((k) => [k, ENT[k][0]]), v: "bell" },
      { k: "Qr", n: "Зарцуулалт (Рейнольдс)", u: "л/мин", min: 0.2, max: 12, step: 0.1, v: 1.5 },
      { k: "Tw", n: "Шингэний температур", u: "°C", min: 5, max: 60, step: 1, v: 20 },
      { k: "pipe", n: "Туршилтын хоолой", opts: Object.keys(PIPE).map((k) => [k, PIPE[k][0]]), v: "cs" },
      { k: "Qf", n: "Зарцуулалт (DN25)", u: "м³/ц", min: 0.05, max: 6, step: 0.05, v: 2 },
      { k: "fit", n: "Холбоос", opts: Object.keys(FIT).map((k) => [k, FIT[k][0]]), v: "el" },
      { k: "ljL", n: "lg j_L (шингэн, м/с)", min: -2.3, max: 0.7, step: 0.05, v: -0.5 },
      { k: "ljG", n: "lg j_G (хий, м/с)", min: -1, max: 1.7, step: 0.05, v: 0.3 },
      { k: "vt", n: "Хавхлагын төрөл", opts: Object.keys(VT).map((k) => [k, `${VT[k][0]} (F_L ${VT[k][1]})`]), v: "glob" },
      { k: "DN", n: "Хавхлагын хэмжээ DN", opts: Object.keys(KVS).map((k) => [k, `DN${k} (Kvs ${KVS[k]})`]), v: "50" },
      { k: "open", n: "Нээлт h", u: "%", min: 5, max: 100, step: 5, v: 70 },
      { k: "p1", n: "Оролтын даралт p₁ (абс.)", u: "бар", min: 2, max: 16, step: 0.5, v: 8 },
      { k: "dP", n: "Даралтын уналт Δp", u: "бар", min: 0.1, max: 12, step: 0.1, v: 1 },
      { k: "Tv", n: "Усны температур (хавхлага)", u: "°C", min: 10, max: 95, step: 5, v: 20 },
      { k: "svc", n: "Хэмжээлэх үйлчилгээ", opts: Object.keys(SVC).map((k) => [k, SVC[k][0]]), v: "a" },
    ],
    actions: [{ k: "meas", n: "Хэмжих / ажиглах", pri: true, icon: "rec" }, { k: "ser", n: "Автомат цуврал", icon: "zap" }, { k: "fitE", n: "Колбрукаар ε тааруулах", icon: "check" }, { k: "K", n: "Холбоосын K хэмжих", icon: "search" }, { k: "size", n: "Хавхлага хэмжээлэх", icon: "check" }, { k: "clr", n: "Өгөгдөл цэвэрлэх", icon: "x" }],
    chart: { x: "Re", y: "γ", type: "both", series: [{ n: "Ажиглалт" }] },
    cols: ["Туршилт", "Нөхцөл", "Re / Δp", "Δp, кПа / Q, м³/ц", "f / K / φ_L / Kv", "Тайлбар"],
    view: { pos: [0, 6.4, 12.4], target: [0, 1.4, -0.2] },
    reset() { seed = newSeed(); nr = 0; epsT = PIPE[P.pipe][1] * (0.7 + rng(seed ^ 0x5bd1)() * 0.9); rey = []; fr = []; lm = []; vq = []; fitE = null; setChart(); paint(); X.result(null); },
    onParam(k) {
      if (k === "exp") X.view(P.exp === "rey" || P.exp === "fric" ? [-3.9, 4.2, 7.6] : P.exp === "two" ? [3.5, 3.6, 7.8] : [3.6, 4.0, 5.2], P.exp === "rey" || P.exp === "fric" ? [-3.9, 1.6, -0.2] : P.exp === "two" ? [3.5, 1.2, 0.8] : [3.6, 1.2, -1.6]);
      if (k === "pipe") { epsT = PIPE[P.pipe][1] * (0.7 + rng(seed ^ 0x5bd1)() * 0.9); fr = []; fitE = null; }
      setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "meas") measure();
      else if (k === "ser") {
        const e = P.exp;
        if (e === "rey") { const q0 = +P.Qr; for (const q of [0.8, 1.2, 1.6, 2.0, 2.6, 3.4, 4.5, 6, 8, 10.5]) { X.setParam("Qr", q); measure(); } X.setParam("Qr", q0); const pts = rey.slice().sort((a, b) => a[0] - b[0]); const i = pts.findIndex((p) => p[1] >= 0.5);
          if (i > 0) { const a = pts[i - 1], b = pts[i], Rc = lerp(a[0], b[0], (0.5 - a[1]) / Math.max(b[1] - a[1], 1e-6)); X.result(`<b>Шилжилт (${ENT[P.ent][0]}):</b> γ = 0.5 үед Re ≈ ${nf(Rc, 0)}; ламинар Re &lt; ~2040 (доод критик), бүрэн турбулент Re &gt; ~${ENT[P.ent][1]}. Оролтын үймээн ихсэх тусам дээд критик Re буурна — үйлдвэрийн хоолойд Re ≈ 2300–4000 гэж тооцдог.`); } }
        else if (e === "fric") { const q0 = +P.Qf; for (const q of [0.6, 0.9, 1.3, 1.8, 2.4, 3.1, 3.9, 4.8, 5.8]) { X.setParam("Qf", q); measure(); } X.setParam("Qf", q0); fitEps(); }
        else if (e === "two") { const a0 = +P.ljL, b0 = +P.ljG; for (const [l, g] of [[-2, -0.5], [-1.5, 0.7], [-0.5, -0.5], [-0.5, 0.5], [-0.3, 1.0], [-1.5, 1.5], [0.65, 0.2], [0, 1.3]]) { X.setParam("ljL", l); X.setParam("ljG", g); measure(); } X.setParam("ljL", a0); X.setParam("ljG", b0);
          X.result("<b>Хоёр фаз:</b> хэмжсэн φ<sub>L</sub> Чисхолмын муруйн (C = 20 tt) орчим ±20–30 % тарсан — slug ба долгионтой горимд хэлбэлзэл их. Горим солигдоход Δp, α огцом өөрчлөгддөг тул хоёр фазын шугамыг slug-аас зайлсхийж хэмжээлнэ."); }
        else { const d0 = +P.dP; for (let i = 1; i <= 12; i++) { X.setParam("dP", +(Math.min(+P.p1 - 0.1, (+P.p1 - 0.1) * i / 12)).toFixed(2)); measure(); } X.setParam("dP", d0); const s = valveS({ dp: +P.p1 - 0.1 }); X.result(`<b>Хавхлага ${VT[P.vt][0]}:</b> Q нь √Δp-тэй шугаман өсөөд Δp ≈ ${nf(s.dch, 2)} бар-аас тогтворжсон (choked). Q<sub>max</sub> = ${nf(s.q, 2)} м³/ц → F<sub>L</sub> = Q<sub>max</sub>/(Kv√((p₁ − F<sub>F</sub>p<sub>v</sub>)/SG)) = ${nf(s.FL, 2)}.`); }
        dirty = true;
      }
      else if (k === "fitE") fitEps();
      else if (k === "K") measK();
      else if (k === "size") sizeV();
      else if (k === "clr") { rey = []; fr = []; lm = []; vq = []; fitE = null; X.clearRows(); X.result(null); setChart(); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); tt += dt; tpm.uniforms.t.value = tt;
      const w = reyS(), U = clamp(w.v * 6, 0.15, 4), Lr = RX1 - RX0;
      for (let i = 0; i < ND; i++) { dS[i] += U * dt / Lr; if (dS[i] > 1) dS[i] -= 1; const s = dS[i], x = RX0 + s * Lr;
        const puff = w.g <= 0 ? 0 : w.g >= 1 ? 1 : (((s * 2.2 - tt * U * 0.35) % 1) + 1) % 1 < w.g ? 1 : 0, amp = puff * Math.min(1, s * 4) * 0.075;
        da[3 * i] = x; da[3 * i + 1] = RY + dO[2 * i] * amp + (puff ? Math.sin(tt * 9 + i) * 0.01 : 0); da[3 * i + 2] = dO[2 * i + 1] * amp; }
      dg.attributes.position.needsUpdate = true;
      if (g10(dt) && dirty) paint();
    },
    read() {
      const w = reyS(), f = fricS(), s = twoS(), v = valveS(), r = [["Рейнольдс: Re / γ", `${nf(w.Re, 0)} / ${nf(w.g, 2)}`], ["DN25: Re / f / Δp", `${nf(f.Re, 0)} / ${nf(f.f, 4)} / ${nf(f.dp / 1000, 2)} кПа`]];
      if (fitE) r.push(["Тааруулсан ε", nf(fitE.e * 1e6, 1), "мкм"]);
      r.push(["Хоёр фаз: горим", RGN[s.rg]], ["X / φ_L / α", `${nf(s.X, 3)} / ${nf(Math.sqrt(s.phi2), 2)} / ${nf(s.a, 2)}`], ["Хавхлага: Q / Kv", `${nf(v.q, 2)} м³/ц / ${nf(v.kv, 2)}`], ["Δp_choked", nf(v.dch, 2), "бар"]);
      return r;
    },
    busy: () => false,
    snap: () => ({ seed, nr, rey: rey.slice(-40), fr: fr.slice(-40), lm: lm.slice(-40), vq: vq.slice(-40), fe: fitE ? fitE.e : 0 }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; epsT = PIPE[P.pipe][1] * (0.7 + rng(seed ^ 0x5bd1)() * 0.9); } nr = clamp(+s.nr | 0, 0, 1e5);
      const pr = (a) => (Array.isArray(a) ? a.slice(-40) : []).filter((p) => Array.isArray(p) && p.length >= 2).map((p) => [num(p[0], -10, 1e7, 0), num(p[1], -10, 1e4, 0)]);
      rey = pr(s.rey); lm = pr(s.lm); vq = pr(s.vq); fr = (Array.isArray(s.fr) ? s.fr.slice(-40) : []).filter((p) => p && typeof p === "object").map((p) => ({ Re: num(p.Re, 1, 1e7, 1e4), f: num(p.f, 1e-4, 1, 0.02) }));
      fitE = +s.fe > 0 ? { e: num(s.fe, 1e-8, 0.01, 1e-5), rms: 0 } : null; setChart(); dirty = true;
    },
  };
  return I;
};

/* ======================= ctrl — экзотерм CSTR-ийн удирдлага: ван Хеерден, split-range, override, Боде ба Найквист ======================= */
M.ctrl = (X) => {
  const P = X.p;
  // A → B, 1-р эрэмбэ (Seborg-ийн жишээг 1 м³, τ = 10 мин болгож хүрэмний динамик нэмсэн): V л, k0 1/мин, E/R K, ΔH Ж/моль, ρ г/л, c_p Ж/(г·К), UA Ж/(мин·К), Cj — хүрэмний дулаан багтаамж Ж/К
  const PR = { V: 1000, CAf: 1, k0: 7.2e9, ER: 8750, dH: -5e4, rho: 1000, cp: 0.239, UA: 5e4, Cj: 8e4, Tcw: 285, Kcw: 3e5, Qs: 2.4e6, qmax: 160 };
  const pc = PR.rho * PR.cp;
  function fp(x, d, u, q, Tf, cap) {
    const k = PR.k0 * Math.exp(-PR.ER / clamp(x[1], 250, 700)), r = k * Math.max(0, x[0]), c = clamp((50 - u) / 50, 0, 1), s = clamp((u - 50) / 50, 0, 1);
    d[0] = q / PR.V * (PR.CAf - x[0]) - r;
    d[1] = q / PR.V * (Tf - x[1]) + (-PR.dH) / pc * r - PR.UA / (PR.V * pc) * (x[1] - x[2]);
    d[2] = (PR.UA * (x[1] - x[2]) - cap * PR.Kcw * c * (x[2] - PR.Tcw) + PR.Qs * s) / PR.Cj;
  }
  // T*-д тогтворжсон төлөв: C_A, T_j, u (хүрэмний баланс)
  function ss(T, q, Tf, cap) { const k = PR.k0 * Math.exp(-PR.ER / T), CA = q * PR.CAf / (q + PR.V * k), Qg = -PR.dH * PR.V * k * CA, Tj = T - (Qg - q * pc * (T - Tf)) / PR.UA, Qj = PR.UA * (T - Tj);
    let u; if (Qj >= 0) { const c = Qj / (cap * PR.Kcw * Math.max(Tj - PR.Tcw, 0.1)); u = 50 - 50 * c; } else u = 50 + 50 * (-Qj / PR.Qs); return { CA, Tj, u: clamp(u, 0, 100), Qg }; }
  // ---- төлөв ----
  const S = { x: new Float64Array(3), Tm: 350, t: 0, on: false, yp: 350, rp: 350, u: 22, q: 100, oi: 0, ovr: false, Tf: 350, cap: 1, sp: 350, ev: null, buf: new Float64Array(512), bi: 0, hist: [], alarm: "" }, HS = 0.01;
  const W = rk4ws(3), dd = new Float64Array(3), xp = new Float64Array(3), g10 = gate(10);
  let seed = 1, dirty = true, an = null, lastPlot = -1;
  /* ---- шугамжуулалт, давтамжийн хариу, тогтворжилт ---- */
  function jac(x0, u0, q, Tf, cap) { const A = [[], [], []], B = [], f0 = new Float64Array(3), f1 = new Float64Array(3);
    for (let j = 0; j < 3; j++) { const h = Math.max(1e-6, Math.abs(x0[j]) * 1e-6); xp.set(x0); xp[j] += h; fp(xp, f1, u0, q, Tf, cap); xp.set(x0); xp[j] -= h; fp(xp, f0, u0, q, Tf, cap); for (let i = 0; i < 3; i++) A[i][j] = (f1[i] - f0[i]) / (2 * h); }
    const du = u0 < 50 ? -0.01 : 0.01; fp(x0, f1, u0 + du, q, Tf, cap); fp(x0, f0, u0, q, Tf, cap); for (let i = 0; i < 3; i++) B[i] = (f1[i] - f0[i]) / du; return { A, B }; }
  const cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], cd = (a, b) => { const d = b[0] * b[0] + b[1] * b[1] || 1e-300; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  function Gjw(A, B, w) { // (jωI − A)z = B, гаралт T = z[1] — Крамерын дүрэм (3×3 комплекс)
    const M3 = [0, 1, 2].map((i) => [0, 1, 2].map((j) => [i === j ? -A[i][j] : -A[i][j], i === j ? w : 0])), det = (m) => { const t = (a, b, c) => cm(a, cm(b, c));
      const p = [t(m[0][0], m[1][1], m[2][2]), t(m[0][1], m[1][2], m[2][0]), t(m[0][2], m[1][0], m[2][1])], n = [t(m[0][2], m[1][1], m[2][0]), t(m[0][0], m[1][2], m[2][1]), t(m[0][1], m[1][0], m[2][2])];
      return [p[0][0] + p[1][0] + p[2][0] - n[0][0] - n[1][0] - n[2][0], p[0][1] + p[1][1] + p[2][1] - n[0][1] - n[1][1] - n[2][1]]; };
    const D = det(M3), M1 = M3.map((r, i) => r.map((c, j) => (j === 1 ? [B[i], 0] : c))); return cd(det(M1), D); }
  function Ljw(J, w) { const g = Gjw(J.A, J.B, w), Kc = +P.Kc, ti = +P.ti, th = +P.th, tm = +P.tm, pi = [Kc, -Kc / (w * ti)], de = [Math.cos(-w * th), Math.sin(-w * th)], lag = cd([1, 0], [1, w * tm]); return cm(cm(pi, g), cm(de, lag)); }
  function polyRoots(c) { // c[0] + c[1]λ + … + c[n]λⁿ, Дюран–Кернер
    const n = c.length - 1, a = c.map((v) => v / c[n]), z = []; for (let i = 0; i < n; i++) z.push([Math.cos(0.4 + TAU * i / n) * 0.9 ** i * 3, Math.sin(0.4 + TAU * i / n) * 3]);
    const ev = (x) => { let r = [1, 0]; for (let k = n - 1; k >= 0; k--) { r = cm(r, x); r[0] += a[k]; } return r; };
    for (let it = 0; it < 400; it++) { let mx = 0; for (let i = 0; i < n; i++) { let den = [1, 0]; for (let j = 0; j < n; j++) if (j !== i) den = cm(den, [z[i][0] - z[j][0], z[i][1] - z[j][1]]); const dz = cd(ev(z[i]), den); z[i] = [z[i][0] - dz[0], z[i][1] - dz[1]]; mx = Math.max(mx, Math.abs(dz[0]) + Math.abs(dz[1])); } if (mx < 1e-11) break; }
    return z; }
  function charPoly(A) { const n = A.length, I = (k) => A.map((r, i) => r.map((_, j) => (i === j ? k : 0))), mul = (X1, Y1) => X1.map((r, i) => Y1[0].map((_, j) => r.reduce((s, v, k) => s + v * Y1[k][j], 0)));
    const c = new Array(n + 1).fill(0); c[n] = 1; let Mk = I(0); for (let k = 1; k <= n; k++) { const AM = mul(A, Mk); Mk = AM.map((r, i) => r.map((v, j) => v + (i === j ? c[n - k + 1] : 0))); const tr = mul(A, Mk).reduce((s, r, i) => s + r[i], 0); c[n - k] = -tr / k; } return c; }
  function analyze() {
    const x0 = Array.from(S.x), J = jac(S.x, S.u, S.q, S.Tf, S.cap), Kc = +P.Kc, ti = +P.ti, th = +P.th, tm = +P.tm;
    const ol = polyRoots(charPoly(J.A)), Pn = ol.filter((z) => z[0] > 1e-7).length;
    // битүү хүрээ: [x(3), T_m, v (Падэ), ξ (интеграл)]: u = Kc(−w + ξ/τ_I), w = −T_m + 2v (θ > 0) эсвэл T_m
    const n = th > 1e-4 ? 6 : 5, Ac = Array.from({ length: n }, () => new Array(n).fill(0)), wv = new Array(n).fill(0); if (n === 6) { wv[3] = -1; wv[4] = 2; } else wv[3] = 1;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) Ac[i][j] = J.A[i][j];
    for (let i = 0; i < 3; i++) { for (let j = 0; j < n; j++) Ac[i][j] += J.B[i] * Kc * -wv[j]; Ac[i][n - 1] += J.B[i] * Kc / ti; }
    Ac[3][1] = 1 / tm; Ac[3][3] = -1 / tm; if (n === 6) { Ac[4][3] = 2 / th; Ac[4][4] = -2 / th; } for (let j = 0; j < n; j++) Ac[n - 1][j] = -wv[j];
    const clr = polyRoots(charPoly(Ac)), Z = clr.filter((z) => z[0] > 1e-7).length;
    // сөрөг бодит тэнхлэгийн огтлолцол −r → эгзэгтэй өсгөлтийн үржвэр a = 1/r (a > 1 — дээд, a < 1 — доод хязгаар)
    let gU = Infinity, gL = 0, pm = NaN, wc = NaN, w180 = NaN, ph0 = null, unw = 0, prev = null; const bode = [], phs = [], nyq = [];
    for (let i = 0; i <= 400; i++) { const w = Math.pow(10, -3 + i / 80), L = Ljw(J, w), mag = Math.hypot(L[0], L[1]), pw = Math.atan2(L[1], L[0]) * 180 / Math.PI; let ph = pw;
      if (ph0 != null) { while (ph + unw - ph0 > 180) unw -= 360; while (ph + unw - ph0 < -180) unw += 360; } ph += unw; ph0 = ph;
      if (prev) {
        if ((prev.mag - 1) * (mag - 1) < 0) { wc = w; pm = (pw > 0 ? pw - 360 : pw) + 180; }
        if (prev.im * L[1] < 0) { const f = prev.im / (prev.im - L[1]), re = prev.re + (L[0] - prev.re) * f; if (re < 0) { const a = -1 / re; if (a > 1) gU = Math.min(gU, a); else gL = Math.max(gL, a); if (!Number.isFinite(w180)) w180 = w; } }
      }
      prev = { mag, im: L[1], re: L[0] }; bode.push([Math.log10(w), 20 * Math.log10(Math.max(mag, 1e-9))]); phs.push([Math.log10(w), ph]); const r = Math.min(1, 4 / Math.max(mag, 1e-9)); if (i % 2 === 0) nyq.push([L[0] * r, L[1] * r]); }
    an = { Pn, Z, N: Z - Pn, gm: Number.isFinite(gU) ? 20 * Math.log10(gU) : Infinity, gml: gL > 0 ? 20 * Math.log10(gL) : -Infinity, kLo: Kc * gL, kHi: Kc * gU, pm, wc, w180, bode, phs, nyq, ol, clr: clr.slice(0, n), x0 }; return an;
  }
  const gmS = (a) => `${Number.isFinite(a.gml) ? nf(a.gml, 1) + " / " : ""}${Number.isFinite(a.gm) ? "+" + nf(a.gm, 1) : "∞"} дБ`;
  function vanH() { const G = [], R = []; let ns = 0, prevD = null; const Tj = S.x[2];
    for (let i = 0; i <= 120; i++) { const T = 310 + i, k = PR.k0 * Math.exp(-PR.ER / T), CA = S.q * PR.CAf / (S.q + PR.V * k), g = -PR.dH * PR.V * k * CA / 1e6, r = (S.q * pc * (T - S.Tf) + PR.UA * (T - Tj)) / 1e6; G.push([T, g]); R.push([T, r]); const d = g - r; if (prevD != null && prevD * d < 0) ns++; prevD = d; }
    return { G, R, ns }; }
  /* ---- динамик (RK4, h = 0.01 мин) ---- */
  function init() { if (ss(+P.sp, +P.q, 350, 1).u <= 0.5) X.setParam("q", 100); const T = +P.sp, q = +P.q, s0 = ss(T, q, 350, 1); S.x[0] = s0.CA; S.x[1] = T; S.x[2] = s0.Tj; S.Tm = T; S.t = 0; S.u = s0.u; S.yp = T; S.rp = T; S.q = q; S.oi = q; S.ovr = false; S.Tf = 350; S.cap = 1; S.sp = T; S.ev = null; S.buf.fill(T); S.hist = []; S.alarm = ""; lastPlot = -1; }
  function step(h) {
    rk4((y, d) => fp(y, d, S.u, S.q, S.Tf, S.cap), S.x, h, W, 3); if (!okArr(S.x, 3)) { init(); S.on = false; X.note("Тооцоо тогтворгүй — эхнээс нь", true); return; }
    S.x[0] = clamp(S.x[0], 0, 2); S.x[1] = clamp(S.x[1], 250, 650); S.x[2] = clamp(S.x[2], 250, 650);
    S.Tm += (S.x[1] - S.Tm) * h / Math.max(+P.tm, h); const nd = clamp(Math.round(+P.th / HS), 0, 511); S.buf[S.bi] = S.Tm; const Td = S.buf[(S.bi - nd + 512) % 512]; S.bi = (S.bi + 1) % 512;
    // TIC-101: хурдны хэлбэрийн PI, SP-ийн жин b (b = 0 — I-P, SP үсрэлтэд пропорциональ цохилтгүй); u-г хязгаарлах нь windup-аас сэргийлнэ → split-range
    const e = S.sp - Td, Kc = +P.Kc, ti = +P.ti;
    if (P.man) S.u = +P.um; else S.u = clamp(S.u + Kc * (+P.b * (S.sp - S.rp) - (Td - S.yp)) + Kc / ti * e * h, 0, 100);
    S.yp = Td; S.rp = S.sp;
    // LS-102 = min(FIC-102 SP, VPC-103: хөргөх хавхлага ≤ 85 %, TC-OVR: T ≤ T_max); хоёр override PI нь сонгогчийн гаралтаас reset-ийн эргэх холбоо (R) авна — сонгогдоогүй үед windup үүсэхгүй
    const qsp = +P.q, cvl = clamp((50 - S.u) / 50, 0, 1), ov1 = 25 * (0.85 - cvl) + S.oi, ov2 = 6 * (+P.Thi - S.x[1]) + S.oi;
    const o = clamp(Math.min(qsp, ov1, ov2), 5, qsp); S.oi += ((P.ovr ? o : qsp) - S.oi) * h / 5; S.ovr = P.ovr && o < qsp - 0.5; S.q = P.ovr ? o : qsp;
    S.t += h; S.alarm = S.x[1] > 400 ? "HH: ХЭТ ХАЛАЛТ (runaway)" : S.x[1] > +P.Thi ? "H: T > T_max" : S.u <= 0.5 ? "Хөргөлт 100 % (ханасан)" : "";
    if (S.ev) { const er = Math.abs(S.sp - S.x[1]); S.ev.iae += er * h; S.ev.mx = Math.max(S.ev.mx, (S.x[1] - S.ev.T0) * Math.sign(S.ev.dir || 1)); if (er > 0.5) S.ev.ts = S.t - S.ev.t0; S.ev.Tmax = Math.max(S.ev.Tmax, S.x[1]);
      if (S.t - S.ev.t0 >= 45) { X.row([S.ev.n, `Kc ${P.Kc}, τI ${P.ti}`, +nf(S.ev.iae, 2), +nf(S.ev.Tmax - TK, 1), +nf(S.ev.ts, 2), P.ovr ? `override асаалттай, q ${nf(S.q, 0)} л/мин` : "override унтраалттай", S.ev.Tmax > 400 ? "RUNAWAY" : Math.abs(S.x[1] - S.sp) > 3 ? "SP-ээс гарсан" : "хяналтад"]); S.ev = null; X.step(3); } }
  }
  function event(n, fn, dir) { if (!S.on) { S.on = true; } fn(); S.ev = { n, t0: S.t, iae: 0, mx: 0, ts: 0, T0: S.x[1], Tmax: S.x[1], dir }; }

  /* ---- 3D: хүрэмтэй реактор, хөргөх/уурын хавхлага, тэжээлийн шугам, DCS ---- */
  skid(X, 15.4, 5.2, 0, 0.1);
  const RX = -2.2, rv = vvessel(X, 0.9, 1.8, "#cbd5e1", { legs: 0.6 }); X.add(rv.g, RX, 0.1, 0); X.tag(rv.g, "R-201 — хүрэмтэй CSTR (1 м³, τ = 10 мин), экзотерм A → B");
  const jm = own(X, "#64748b", { m: 0.5, r: 0.35, e: "#ff3b1f", ei: 0 }), jk = X.cyl(0.97, 0.97, 1.5, jm); X.add(jk, RX, 1.0, 0); X.tag(jk, "Хүрэм (cooling/heating jacket)");
  X.add(X.box(0.35, 0.5, 0.35, "#475569", { m: 0.4 }), RX, rv.H + 0.1, 0); X.add(X.cyl(0.2, 0.2, 0.55, "#1d4ed8", { r: 0.4 }), RX, rv.H + 0.6, 0);
  const psv = X.cyl(0.08, 0.1, 0.45, "#dc2626", { m: 0.4 }); X.add(psv, RX + 0.55, rv.H - 0.2, 0.2); X.tag(psv, "PSV-201 — сэргийлэх хавхлага");
  const tw = X.cyl(0.03, 0.03, 1.4, "#e5e7eb", { m: 0.8 }); X.add(tw, RX - 0.45, 1.2, 0.5); X.tag(tw, "TT-101 термо гильз (τ_m — хэмжилтийн хоцрогдол)");
  const cpump = pump(X, "#0f766e"); X.add(cpump.g, RX + 2.3, 0.1, 1.2); X.tag(cpump.g, "Хүрэмний эргэлтийн насос");
  pipe(X, [[RX + 0.97, 0.7, 0], [RX + 1.6, 0.7, 0], [RX + 1.6, 0.4, 1.2], [RX + 1.75, 0.4, 1.2]], 0.06, "#64748b"); pipe(X, [[RX + 2.8, 0.62, 1.2], [RX + 2.8, 2.2, 1.2], [RX + 0.97, 2.2, 0.3]], 0.06, "#64748b", { tag: "Хүрэмний эргэлт" });
  const vcw = cvalve(X, "#2563eb"); vcw.g.scale.setScalar(1.5); X.add(vcw.g, RX + 3.8, 1.0, 1.2); X.tag(vcw.g, "TV-101A — хөргөх усны хавхлага (split-range 0–50 %)");
  const vst = cvalve(X, "#dc2626"); vst.g.scale.setScalar(1.5); X.add(vst.g, RX + 3.8, 2.2, 1.2); X.tag(vst.g, "TV-101B — уурын хавхлага (split-range 50–100 %)");
  pipe(X, [[RX + 5.6, 1.0, 1.2], [RX + 3.3, 1.0, 1.2], [RX + 3.0, 1.0, 1.2], [RX + 3.0, 0.62, 1.2]], 0.05, "#3b82f6", { tag: "Хөргөх ус (285 K)" }); pipe(X, [[RX + 5.6, 2.2, 1.2], [RX + 2.85, 2.2, 1.2]], 0.05, "#ef4444", { tag: "Уур" });
  const fcw = flowDots(X, [[RX + 5.6, 1.0, 1.2], [RX + 3.0, 1.0, 1.2], [RX + 3.0, 0.62, 1.2]], 30, "#93c5fd"), fst = flowDots(X, [[RX + 5.6, 2.2, 1.2], [RX + 2.85, 2.2, 1.2]], 24, "#fecaca");
  const vfd = cvalve(X, "#16a34a"); vfd.g.scale.setScalar(1.5); X.add(vfd.g, RX - 3.0, 2.6, 0); X.tag(vfd.g, "FV-102 — тэжээлийн хавхлага (FIC-102 ба override-ийн бага сонгогч)");
  pipe(X, [[RX - 5.2, 2.6, 0], [RX - 0.4, 2.6, 0], [RX - 0.4, rv.H - 0.1, 0]], 0.05, "#94a3b8", { tag: "Тэжээл A (T_f = 350 K)" }); const ffd = flowDots(X, [[RX - 5.2, 2.6, 0], [RX - 0.4, 2.6, 0], [RX - 0.4, rv.H - 0.1, 0]], 36, "#fde68a");
  const sel = X.box(0.5, 0.5, 0.3, "#111827"); X.add(sel, RX - 3.0, 3.4, 0); X.tag(sel, "LS-102 — бага сонгогч (<): min(FIC-102, TC-OVR)"); const selT = X.text("<", { w: 0.35, size: 80, color: "#facc15" }); selT.position.set(RX - 3.0, 3.65, 0.16); X.g.add(selT);
  pipe(X, [[RX - 4.6, 0.7, 0], [RX - 0.9, 0.7, 0]], 0.06, "#94a3b8", { tag: "Бүтээгдэхүүн (хэт урсгал)" });
  const hmi = stand(X, 4.2, 2.3, 2.7, { px: 1024 }); X.add(hmi.g, 3.6, 0, -2.2); X.tag(hmi.g, "DCS — TIC-101 / FIC-102 faceplate, тренд");

  function setChart() {
    const cv = P.cv;
    if (cv === "trend") { X.chartCfg({ x: "Хугацаа, мин", y: "Температур, K", type: "line", xr: null, yr: null, lines: [{ y: +P.Thi, n: "T_max", c: "#dc2626" }], series: [{ n: "T (реактор)", c: "#dc2626" }, { n: "SP", c: "#16a34a" }, { n: "T_j (хүрэм)", c: "#2563eb" }] });
      X.plotSet(0, S.hist.map((h) => [h[0], h[1]])); X.plotSet(1, S.hist.map((h) => [h[0], h[2]])); X.plotSet(2, S.hist.map((h) => [h[0], h[3]])); }
    else if (cv === "vh") { const v = vanH(); X.chartCfg({ x: "T, K", y: "Дулаан, МЖ/мин", type: "line", xr: [310, 430], yr: null, lines: [{ x: S.x[1], n: "ажлын цэг", c: "#64748b" }], series: [{ n: "Q_gen (урвал)", c: "#dc2626" }, { n: `Q_rem (урсгал + хүрэм, T_j = ${nf(S.x[2], 0)} K)`, c: "#2563eb" }] }); X.plotSet(0, v.G); X.plotSet(1, v.R); }
    else { const a = an || analyze();
      if (cv === "bm") { X.chartCfg({ x: "lg ω, рад/мин", y: "|L(jω)|, дБ", type: "line", xr: [-3, 2], yr: [-60, 60], lines: [{ y: 0, n: "0 дБ", c: "#64748b" }].concat(Number.isFinite(a.w180) ? [{ x: Math.log10(a.w180), n: "ω₁₈₀", c: "#e11d48" }] : []), series: [{ n: "|L|", c: "#2563eb" }] }); X.plotSet(0, a.bode); }
      else if (cv === "bp") { X.chartCfg({ x: "lg ω, рад/мин", y: "∠L(jω), °", type: "line", xr: [-3, 2], yr: null, lines: [{ y: -180, n: "−180°", c: "#e11d48" }].concat(Number.isFinite(a.wc) ? [{ x: Math.log10(a.wc), n: "ω_c", c: "#16a34a" }] : []), series: [{ n: "∠L", c: "#7c3aed" }] }); X.plotSet(0, a.phs); }
      else { X.chartCfg({ x: "Re L(jω)", y: "Im L(jω)", type: "line", xr: [-4.2, 4.2], yr: [-4.2, 4.2], lines: [{ x: -1, n: "−1", c: "#e11d48" }], series: [{ n: "L(jω), ω > 0 (|L| ≤ 4 хайчилсан)", c: "#2563eb" }, { n: "ω < 0 (тусгал)", c: "#93c5fd" }] }); X.plotSet(0, a.nyq); X.plotSet(1, a.nyq.map((p) => [p[0], -p[1]])); } }
  }
  function paint() {
    dirty = false; const T = S.x[1], c = clamp((50 - S.u) / 50, 0, 1), s = clamp((S.u - 50) / 50, 0, 1);
    jm.emissiveIntensity = clamp((T - 360) / 50, 0, 1.6); vcw.set(c); vst.set(s); vfd.set(S.q / PR.qmax); fcw.set(c * 3 * S.cap * (S.on ? 1 : 0)); fst.set(s * 3 * (S.on ? 1 : 0)); ffd.set(S.on ? S.q / 60 : 0); selT.visible = true; sel.material = X.mat(S.ovr ? "#b45309" : "#111827");
    hmi.scr.set((g, Wd, H) => {
      g.fillStyle = "#0b1220"; g.fillRect(0, 0, Wd, H); txt(g, "DCS · R-201 экзотерм CSTR", 16, 26, { f: F(26), c: "#7dd3fc" }); if (S.alarm) txt(g, S.alarm, Wd - 16, 26, { a: "right", f: F(24), c: "#f87171" });
      const fpl = (x, tag, pv, sp, out, unit) => { rr(g, x, 52, 230, 230, 10); g.fillStyle = "#111827"; g.fill(); txt(g, tag, x + 12, 76, { f: F(22), c: "#fde68a" }); txt(g, `PV ${pv} ${unit}`, x + 12, 116, { f: F(20, 600) }); txt(g, `SP ${sp} ${unit}`, x + 12, 152, { f: F(20, 600), c: "#86efac" }); txt(g, `OUT ${out}`, x + 12, 188, { f: F(20, 600), c: "#93c5fd" }); };
      fpl(16, "TIC-101 " + (P.man ? "MAN" : "AUTO"), nf(S.Tm, 1), nf(S.sp, 1), nf(S.u, 1) + " %", "K"); fpl(262, "FIC-102 " + (S.ovr ? "OVR<" : "CAS"), nf(S.q, 1), nf(+P.q, 0), nf(S.q / PR.qmax * 100, 0) + " %", "л/мин");
      txt(g, "Split-range:", 512, 76, { f: F(20) }); txt(g, `хөргөх TV-101A ${nf(c * 100, 0)} %`, 512, 112, { f: F(19, 600), c: "#93c5fd" }); barH(g, 512, 124, 480, 18, c, "#3b82f6"); txt(g, `уур TV-101B ${nf(s * 100, 0)} %`, 512, 168, { f: F(19, 600), c: "#fca5a5" }); barH(g, 512, 180, 480, 18, s, "#ef4444");
      txt(g, `C_A = ${nf(S.x[0], 3)} моль/л   T_j = ${nf(S.x[2], 1)} K   T_f = ${nf(S.Tf, 0)} K   хөргөлт ${nf(S.cap * 100, 0)} %`, 512, 226, { f: F(18, 600), mw: Wd - 528 });
      if (an) txt(g, `GM ${gmS(an)}   PM ${Number.isFinite(an.pm) ? nf(an.pm, 0) + "°" : "—"}   P = ${an.Pn}  N = ${an.N}  Z = ${an.Z}`, 512, 262, { f: F(18, 600), c: an.Z ? "#f87171" : "#86efac" });
      const pts = S.hist.slice(-240); if (pts.length > 1) { const t0 = pts[0][0], t1 = Math.max(pts[pts.length - 1][0], t0 + 1); let lo = 1e9, hi = -1e9; for (const p of pts) { lo = Math.min(lo, p[1], p[2], p[3]); hi = Math.max(hi, p[1], p[2], p[3]); }
        miniPlot(g, 10, 300, Wd - 20, H - 308, [{ pts: pts.map((p) => [p[0], p[1]]), c: "#f87171" }, { pts: pts.map((p) => [p[0], p[2]]), c: "#4ade80", dash: [8, 6] }, { pts: pts.map((p) => [p[0], p[3]]), c: "#60a5fa" }], { xr: [t0, t1], yr: [Math.floor(lo - 2), Math.ceil(hi + 2)], title: "Тренд: T (улаан), SP (ногоон), T_j (цэнхэр), K" }); }
    });
  }

  const I = {
    title: "Химийн реакторын автомат удирдлага: экзотерм CSTR-ийн тогтворгүй цэг, split-range хүрэм, override сонгогч, Боде ба Найквист",
    goal: "Экзотерм хүрэмтэй CSTR-ийн <b>ван Хеердений диаграммаар</b> (Q<sub>gen</sub>, Q<sub>rem</sub>) олон тогтворжсон төлөв, <b>тогтворгүй дунд ажлын цэгийг</b> тодорхойлж Якобианы хувийн утгаар батлах; температурын PI-г <b>split-range</b> (хөргөх ус 0–50 %, уур 50–100 %) хавхлагаар хэрэгжүүлж үсрэлтийн хариуг шалгах; тэжээлийг хөргөлтийн чадлаас их болгоход <b>override (бага сонгогч)</b> тэжээлийг хязгаарлаж runaway-аас сэргийлэхийг турших; шугамжуулсан загвараар <b>Боде (GM, PM)</b> ба <b>Найквистийн шалгуур Z = N + P</b>-г ашиглаж нээлттэй хүрээ тогтворгүй үед Боде яагаад хангалтгүйг тайлбарлах.",
    kit: ["Хүрэмтэй CSTR R-201 (1 м³), хутгуур, PSV-201", "TT-101 (Pt100, термо гильз), TIC-101 PI, split-range TV-101A/B", "FIC-102 тэжээлийн хавхлага, LS-102 бага сонгогч, VPC-103, TC-OVR (T_max)", "Хүрэмний эргэлтийн насос, хөргөх ус 285 K, уур", "DCS faceplate, тренд, дохиолол (ISA-18.2)"],
    theory: "<p><b>Загвар:</b> dC<sub>A</sub>/dt = q/V(C<sub>Af</sub> − C<sub>A</sub>) − kC<sub>A</sub>; dT/dt = q/V(T<sub>f</sub> − T) + (−ΔH)kC<sub>A</sub>/(ρc<sub>p</sub>) − UA(T − T<sub>j</sub>)/(Vρc<sub>p</sub>); C<sub>j</sub>dT<sub>j</sub>/dt = UA(T − T<sub>j</sub>) − K<sub>cw</sub>c(T<sub>j</sub> − T<sub>cw</sub>) + Q<sub>s</sub>s, k = k₀e<sup>−E/RT</sup>. Split-range: c = (50 − u)/50, s = (u − 50)/50. Тогтмол алхамтай RK4 (h = 0.01 мин).</p>" +
      "<p><b>ван Хеерден:</b> Q<sub>gen</sub>(T) = (−ΔH)Vk(T)C<sub>A,ss</sub>(T), Q<sub>rem</sub>(T) = qρc<sub>p</sub>(T − T<sub>f</sub>) + UA(T − T<sub>j</sub>). Огтлолцол — тогтворжсон төлөв; dQ<sub>rem</sub>/dT &lt; dQ<sub>gen</sub>/dT бол тогтворгүй. Якобиан A = ∂f/∂x-ийн Re λ &gt; 0 — нээлттэй хүрээний тогтворгүй туйл P.</p>" +
      "<p><b>Давтамжийн шинжилгээ:</b> L(jω) = K<sub>c</sub>(1 + 1/(jωτ<sub>I</sub>))·G<sub>p</sub>(jω)·e<sup>−jωθ</sup>/(1 + jωτ<sub>m</sub>), G<sub>p</sub> = C(jωI − A)<sup>−1</sup>B. Боде: GM = −20lg|L(jω₁₈₀)|, PM = 180° + ∠L(jω<sub>c</sub>) — энгийн дүрэм зөвхөн нээлттэй хүрээ тогтвортой үед хүчинтэй. Тогтворгүй процесст муруй сөрөг бодит тэнхлэгийг хоёр газар огтолж <b>доод ба дээд</b> эгзэгтэй K<sub>c</sub>-г өгнө (нөхцөлт тогтворжилт). <b>Найквист:</b> Z = N + P (Z — битүү хүрээний баруун туйл, N — −1-ийг цагийн зүүний дагуу тойрох тоо); тогтворгүй реакторт N = −P (цагийн эсрэг) шаардлагатай. Z-г битүү хүрээний (Падэ ойролцоо) хувийн утгаар шалгана.</p>" +
      "<p><b>PI:</b> хурдны хэлбэр Δu = K<sub>c</sub>(bΔr − Δy) + K<sub>c</sub>e·Δt/τ<sub>I</sub>; b = 0 үед SP-ийн үсрэлт пропорциональ «цохилт» өгөхгүй. <b>Override:</b> LS-102 = min(FIC-102 SP, VPC-103, TC-OVR): VPC-103 хөргөх хавхлагыг ≤ 85 % байлгахаар тэжээлийг бууруулна (хөргөлтийн чадлын хязгаарт хүрэхээс өмнө), TC-OVR T &gt; T<sub>max</sub> үед нэмж бууруулна; override хянагчид сонгогчийн гаралтаас reset-ийн эргэх холбоо (external reset feedback) авдаг тул сонгогдоогүй үед windup үүсэхгүй. Параметрүүд — сургалтын утга (Seborg, Process Dynamics and Control).</p>",
    safety: "Экзотерм реакторт хөргөлтийн чадлыг ачааллын ≥ 1.3 дахин нөөцтэй байлгана; хөргөх ус тасрахад тэжээлийг автоматаар зогсоох SIS (SIL), PSV ба яаралтай хөргөлт (quench) шаардлагатай. Override нь BPCS-ийн давхарга бөгөөд SIS-ийг орлохгүй (IEC 61511). Тохируулгын туршилтыг бага далайцтай үсрэлтээр, оператор гар горимд шилжих бэлэн байхад хийнэ.",
    steps: ["ван Хеердений диаграмм ба Якобианаар ажлын цэгийн тогтворжилтыг тодорхойлно", "Гар горимд (MAN) тогтворгүй реактор аажим холдохыг ажиглана", "PI-г тохируулж Боде (GM, PM), Найквистийн Z = N + P ба доод/дээд эгзэгтэй Kc-г тооцно", "SP ба тэжээлийн T-ийн үсрэлтээр split-range хариуг (IAE, T_max) бүртгэнэ", "Тэжээлийг 140 л/мин болгоход override асаалттай/унтраалттай харьцуулна"],
    params: [
      { k: "sp", n: "TIC-101 SP", u: "K", min: 330, max: 370, step: 1, v: 350 },
      { k: "Kc", n: "Kc (TIC-101)", u: "%/K", min: 1, max: 60, step: 1, v: 14 },
      { k: "ti", n: "τ_I", u: "мин", min: 1, max: 40, step: 0.5, v: 6 },
      { k: "b", n: "SP-ийн жин b (P-д)", u: "", min: 0, max: 1, step: 0.1, v: 0 },
      { k: "tm", n: "Мэдрэгчийн хоцрогдол τ_m", u: "мин", min: 0.05, max: 2, step: 0.05, v: 0.2 },
      { k: "th", n: "Цэвэр хоцрогдол θ", u: "мин", min: 0, max: 2, step: 0.05, v: 0.1 },
      { k: "man", n: "Гар горим (MAN)", bool: true, v: false },
      { k: "um", n: "Гар гаралт u", u: "%", min: 0, max: 100, step: 0.5, v: 22 },
      { k: "q", n: "FIC-102 SP (тэжээл)", u: "л/мин", min: 40, max: 160, step: 5, v: 100 },
      { k: "ovr", n: "Override (LS-102) идэвхтэй", bool: true, v: true },
      { k: "Thi", n: "TC-OVR хязгаар T_max", u: "K", min: 352, max: 400, step: 1, v: 360 },
      { k: "spd", n: "Хугацааны хурд", u: "мин/с", min: 0.5, max: 6, step: 0.5, v: 2 },
      { k: "cv", n: "График", opts: [["trend", "Тренд"], ["vh", "ван Хеердений диаграмм"], ["bm", "Боде: далайц"], ["bp", "Боде: фаз"], ["nyq", "Найквист"]], v: "trend" },
    ],
    actions: [{ k: "run", n: "Симуляц эхлүүлэх / зогсоох", pri: true, icon: "play" }, { k: "an", n: "Шугамжуулж шинжлэх (Боде, Найквист)", icon: "search" }, { k: "spu", n: "SP +5 K үсрэлт", icon: "plus" }, { k: "tf", n: "Тэжээлийн T +10 K", icon: "fire" },
      { k: "qup", n: "Тэжээл 140 л/мин болгох", icon: "zap" }, { k: "cw", n: "Хөргөлт 30 % алдагдах", icon: "drop" }, { k: "rst", n: "Тогтворжсон төлөвөөс эхлэх", icon: "reset" }],
    chart: { x: "Хугацаа, мин", y: "Температур, K", type: "line", series: [{ n: "T" }] },
    cols: ["Үйл явдал / шинжилгээ", "Тохиргоо", "IAE, K·мин / GM, дБ", "T_max, °C / PM, °", "t_s, мин / Z", "Override / P, N", "Дүгнэлт"],
    view: { pos: [0.4, 5.8, 12.0], target: [0.2, 1.8, -0.4] },
    reset() { seed = newSeed(); S.on = false; init(); an = null; analyze(); setChart(); paint(); X.result(null); },
    onParam(k) {
      if (k === "sp") { S.sp = +P.sp; if (!S.on) { init(); } }
      if (["Kc", "ti", "tm", "th", "sp", "q"].includes(k)) { analyze(); if (P.cv !== "trend") setChart(); }
      if (k === "man" && P.man) { X.setParam("um", +S.u.toFixed(1)); X.step(1); }
      if (k === "cv") setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "run") { S.on = !S.on; if (S.on) X.setParam("cv", "trend"); setChart(); }
      else if (k === "an") { const a = analyze(), v = vanH(), lam = a.ol.map((z) => z[0]).sort((p, q) => q - p)[0], rng2 = a.Z === 0 && a.kLo > 0 && Number.isFinite(a.kHi);
        X.row(["Шинжилгээ", `Kc ${P.Kc}, τI ${P.ti}, τm ${P.tm}, θ ${P.th}`, gmS(a), Number.isFinite(a.pm) ? +a.pm.toFixed(1) : "—", a.Z, `P = ${a.Pn}, N = ${a.N}`, (a.Z ? "битүү хүрээ ТОГТВОРГҮЙ" : "битүү хүрээ тогтвортой") + (rng2 ? `; Kc ∈ [${nf(a.kLo, 1)}; ${nf(a.kHi, 1)}]` : "")]);
        X.result(`<b>Ажлын цэг T = ${nf(S.x[1], 1)} K:</b> ван Хеерден — ${v.ns} огтлолцол (T<sub>j</sub> тогтмол үед); Якобианы хамгийн их Re λ = ${nf(lam, 3)} 1/мин → нээлттэй хүрээ ${a.Pn ? "<b>тогтворгүй</b> (P = " + a.Pn + ")" : "тогтвортой"}. ` +
          `Боде: GM = ${gmS(a)}, PM = ${Number.isFinite(a.pm) ? nf(a.pm, 0) + "°" : "—"}${a.Pn ? " — P &gt; 0 тул ердийн «GM &gt; 0» дүрэм хангалтгүй;" : ";"} Найквист: Z = N + P = ${a.N} + ${a.Pn} = <b>${a.Z}</b> → ` +
          (a.Z ? "битүү хүрээ тогтворгүй — Kc/τ_I-г өөрчил (тогтворгүй процесст Kc-ийн доод хязгаар бий)." : "тогтвортой" + (a.Pn ? " (−1-ийг цагийн эсрэг " + -a.N + " удаа тойрсон)" : "") + (rng2 ? `; тогтвортой муж Kc ≈ ${nf(a.kLo, 2)} … ${nf(a.kHi, 2)} %/K.` : ".")));
        X.step(0); X.step(2); if (P.cv === "trend") X.setParam("cv", "nyq"); setChart(); }
      else if (k === "spu") event("SP +5 K", () => { S.sp = Math.min(S.sp + 5, 370); X.setParam("sp", S.sp); }, 1);
      else if (k === "tf") event("T_f +10 K", () => { S.Tf += 10; }, 1);
      else if (k === "cw") event("Хөргөлт −30 %", () => { S.cap = 0.7; }, 1);
      else if (k === "qup") { event("Тэжээл → 140 л/мин", () => { X.setParam("q", 140); }, 1); X.step(4); }
      else if (k === "rst") { S.on = false; init(); setChart(); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (S.on) { const tg = dt * +P.spd; let n = 0, t = 0; while (t < tg - 1e-12 && n++ < 200) { const h = Math.min(HS, tg - t); step(h); t += h; }
        if (S.t - lastPlot >= 0.2) { lastPlot = S.t; S.hist.push([+S.t.toFixed(3), +S.x[1].toFixed(3), S.sp, +S.x[2].toFixed(3)]); if (S.hist.length > 600) S.hist.shift(); if (P.cv === "trend") { X.plot(0, +S.t.toFixed(3), S.x[1]); X.plot(1, +S.t.toFixed(3), S.sp); X.plot(2, +S.t.toFixed(3), S.x[2]); } } }
      if (g10(dt) && (S.on || dirty)) paint();
    },
    read() { const a = an || {}; return [["T / SP / T_m", `${nf(S.x[1], 2)} / ${nf(S.sp, 1)} / ${nf(S.Tm, 2)}`, "K"], ["C_A / T_j", `${nf(S.x[0], 3)} моль/л / ${nf(S.x[2], 1)} K`], ["u (TIC-101)", nf(S.u, 1), "%"], ["q (тэжээл)", `${nf(S.q, 1)} л/мин${S.ovr ? " — OVERRIDE" : ""}`],
      ["GM (доод / дээд) / PM", an ? `${gmS(a)} / ${Number.isFinite(a.pm) ? nf(a.pm, 0) + "°" : "—"}` : "—"], ["Найквист P / N / Z", `${a.Pn ?? "—"} / ${a.N ?? "—"} / ${a.Z ?? "—"}`], ["t", nf(S.t, 2), "мин"]]; },
    busy: () => S.on,
    snap: () => ({ seed, on: S.on, x: Array.from(S.x), Tm: S.Tm, t: S.t, yp: S.yp, rp: S.rp, u: S.u, q: S.q, oi: S.oi, Tf: S.Tf, cap: S.cap, sp: S.sp, hist: S.hist.slice(-200) }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; S.on = !!s.on;
      if (Array.isArray(s.x) && s.x.length === 3) { S.x[0] = num(s.x[0], 0, 2, S.x[0]); S.x[1] = num(s.x[1], 250, 650, S.x[1]); S.x[2] = num(s.x[2], 250, 650, S.x[2]); }
      S.Tm = num(s.Tm, 250, 650, S.x[1]); S.t = num(s.t, 0, 1e6, 0); S.yp = num(s.yp, 250, 650, S.Tm); S.u = num(s.u, 0, 100, S.u); S.q = num(s.q, 0, 200, S.q); S.oi = num(s.oi, 0, 200, S.q);
      S.Tf = num(s.Tf, 300, 400, 350); S.cap = num(s.cap, 0, 1, 1); S.sp = num(s.sp, 300, 400, 350); S.rp = num(s.rp, 300, 400, S.sp);
      S.hist = (Array.isArray(s.hist) ? s.hist.slice(-200) : []).filter((h) => Array.isArray(h) && h.length >= 4).map((h) => [num(h[0], 0, 1e6, 0), num(h[1], 250, 650, 350), num(h[2], 250, 650, 350), num(h[3], 250, 650, 300)]);
      lastPlot = S.t; dirty = true;
    },
  };
  return I;
};

/* ======================= ads — идэвхжүүлсэн нүүрсний адсорбц: изотерм, баганын нэвтрэлт, Томас/Бохарт–Адамс, MTZ, сэргээлт ======================= */
M.ads = (X) => {
  const P = X.p;
  // «Бодит» изотерм — Редлих–Петерсон q = K·C/(1 + a·C^β) (мг/г, C мг/л), K(T) = K₂₉₈·exp(−ΔH/R·(1/T − 1/298)); LDF k = 15·D_e/r_p²; UV-Vis A = a_λ·C (b = 1 см)
  const AD = {
    mb: { n: "Метилен хөх", K: 160, a: 0.55, b: 0.96, dH: -18e3, De: 5e-13, lam: 664, eps: 0.2, col: "#1d4ed8", sat: "#1e3a8a" },
    ph: { n: "Фенол", K: 6, a: 0.08, b: 0.78, dH: -24e3, De: 4e-12, lam: 270, eps: 0.0154, col: "#fde68a", sat: "#b45309" },
  };
  const RG8 = { th: { n: "Дулааны (850 °C, уур–хий)", d: 0.05, heel: 0.02, loss: 0.06, e: 3.2 }, st: { n: "Уураар (150 °C, байрандаа)", d: 0.12, heel: 0.25, loss: 0.005, e: 2.3 }, ch: { n: "Химийн (NaOH 4 % / этанол)", d: 0.08, heel: 0.15, loss: 0.01, e: 0.4 } };
  const NC = 50, AB = Math.PI * 1.25 * 1.25, RHOB = 0.45, VB = 0.1, DOSE = [0.05, 0.1, 0.15, 0.25, 0.35, 0.5, 0.75, 1], DIL = [1, 2, 5, 10, 20, 50, 100];
  const ad = () => (has(AD, P.ad) ? AD[P.ad] : AD.mb), rgm = () => (has(RG8, P.rg) ? RG8[P.rg] : RG8.th);
  let Kt = 1, Ia = 0.5, Ib = 1, PHI = 1;
  const prm = () => { const a = ad(); Kt = a.K * Math.exp(-a.dH / RG * (1 / (TK + +P.T) - 1 / 298.15)); Ia = a.a; Ib = a.b; };
  const iso = (C) => { if (C <= 0) return 0; const p = Math.pow(C, Ib); return PHI * Kt * C / (1 + Ia * p); };
  const diso = (C) => { const p = C > 0 ? Math.pow(C, Ib) : 0, d = 1 + Ia * p; return PHI * Kt * (1 + Ia * (1 - Ib) * p) / (d * d); };
  const kL = () => 15 * ad().De / Math.pow(+P.dp * 5e-4, 2) * 60;
  const S = { q: new Float64Array(8), tsh: 0, shk: false, meas: [], fL: null, fF: null, uv: null, phi: 1, n: 1, cyc: [], job: null, rgT: 0,
    C: new Float64Array(NC), qc: new Float64Array(NC), m0: 0, t: 0, on: false, done: false, bt: [], min: 0, mout: 0, rec: 0, fT: null };
  let seed = 1, R = rng(1), dirty = true, phase = 0; const g10 = gate(10), g4 = gate(4);
  const doses = () => DOSE.map((f) => f * +P.mx);
  /* ---- үечилсэн кинетик: буцах Эйлер (хөшүүн биш), q_j → C_j = C₀ − m·q/V ---- */
  function bstep(h) { prm(); PHI = 1; const k = kL(), C0 = +P.C0, ms = doses();
    for (let j = 0; j < 8; j++) { const m = ms[j], qn = S.q[j], qx = C0 * VB / m; let q = qn;
      for (let it = 0; it < 5; it++) { const C = Math.max(0, C0 - m * q / VB), g = q - qn - h * k * (iso(C) - q), dg = 1 + h * k * (1 + m / VB * diso(C)); q = clamp(q - g / dg, 0, qx); }
      S.q[j] = q; } }
  const Cj = (j) => Math.max(0, +P.C0 - doses()[j] * S.q[j] / VB);
  function uvMeas(C) { const a = ad(), At = a.eps * C; let dil = DIL[DIL.length - 1]; for (const d of DIL) if (At / d <= 1.2) { dil = d; break; }
    const A = Math.max(0, At / dil * (1 + 0.005 * R.g()) + 0.003 * R.g()); return { A, dil, C: A * dil / a.eps }; }
  /* ---- багана: хатуу фазын LDF + хоцрогдолгүй шингэн фаз (эс бүрд Ньютон), q — далд Эйлер ---- */
  const mcol = () => RHOB * AB * +P.Z, tsEst = () => { prm(); PHI = S.phi; return mcol() * iso(+P.Cc) / (+P.Q / 1000 * +P.Cc); };
  function colInit(keep) { S.C.fill(0); if (!keep) S.qc.fill(0); S.m0 = keep ? sumQ() : 0; S.t = 0; S.bt = []; S.min = 0; S.mout = 0; S.rec = 0; S.done = false; S.fT = null; }
  function colStep(dt) { const Q = +P.Q / 1000, C0 = +P.Cc, k = kL(), Rk = RHOB * AB * +P.Z / NC * k / (1 + dt * k); let Cin = C0;
    for (let i = 0; i < NC; i++) { const qi = S.qc[i]; let lo = 0, hi = Cin + Rk * qi / Q, C = clamp(S.C[i], lo, hi);
      for (let it = 0; it < 12; it++) { const f = Q * (Cin - C) - Rk * (iso(C) - qi); if (f > 0) lo = C; else hi = C; let Cn = C - f / (-Q - Rk * diso(C)); if (!(Cn > lo && Cn < hi)) Cn = 0.5 * (lo + hi); const ok = Math.abs(Cn - C) < 1e-9 * (C0 + 1); C = Cn; if (ok) break; }
      S.C[i] = C; S.qc[i] = (qi + dt * k * iso(C)) / (1 + dt * k); Cin = C; }
    S.t += dt; S.min += Q * C0 * dt; S.mout += Q * Cin * dt; return Cin / C0; }
  function colRun(nmax) { prm(); PHI = S.phi; const ts = tsEst(), rd = Math.max(2, ts / 220); let x = 0;
    for (let n = 0; n < nmax && !S.done; n++) { x = colStep(1);
      if (S.t - S.rec >= rd || !S.bt.length) { S.rec = S.t; if (S.bt.length < 400) S.bt.push([+(S.t / 60).toFixed(3), +clamp(x + 0.003 * R.g(), 0, 1.02).toFixed(4)]); }
      if (x >= 0.985 || S.t > 6 * ts) { S.done = true; S.on = false; finish(); } }
    return x; }
  // нэвтрэлтийн шинж: t_b (C/C₀ = 0.05), t_E (0.95), стехиометрийн t_s = ∫(1 − C/C₀)dt, MTZ (Майклс, F = 0.5), LUB, EBCT, CUR
  function bkt() { const b = S.bt; if (b.length < 3) return null; let tb = NaN, te = NaN, ts = 0;
    for (let i = 1; i < b.length; i++) { const [t0, x0] = b[i - 1], [t1, x1] = b[i]; if (!Number.isFinite(te)) ts += (t1 - t0) * (1 - 0.5 * (x0 + x1));
      if (!Number.isFinite(tb) && x0 < 0.05 && x1 >= 0.05) tb = lerp(t0, t1, (0.05 - x0) / (x1 - x0)); if (!Number.isFinite(te) && x0 < 0.95 && x1 >= 0.95) te = lerp(t0, t1, (0.95 - x0) / (x1 - x0)); }
    const Z = +P.Z, Q = +P.Q, mtz = Number.isFinite(te) && Number.isFinite(tb) ? Z * (te - tb) / (0.5 * (te + tb)) : NaN, ebct = AB * Z / Q;
    return { tb, te, ts, mtz, lub: Number.isFinite(tb) && Number.isFinite(te) ? Z * (1 - tb / ts) : NaN, ebct, cur: Number.isFinite(tb) ? mcol() / (Q / 1000 * tb * 60) : NaN, bv: Number.isFinite(tb) ? Q * tb * 60 / (AB * Z) : NaN, wc: Number.isFinite(tb) ? +P.Cc * Q / 1000 * tb * 60 / mcol() : NaN }; }
  function finish() { const b = bkt(); if (!b) return; const r = { n: S.n, tb: b.tb, te: b.te, wc: b.wc, phi: S.phi };
    if (S.cyc.length >= 20) S.cyc.shift(); S.cyc.push(r);
    const bal = S.min > 0 ? (S.min - S.mout - (sumQ() - S.m0)) / S.min * 100 : 0;
    X.row([`Багана, мөчлөг ${S.n}`, `${ad().n}, Z ${P.Z} см, Q ${P.Q} мл/мин, C₀ ${P.Cc}`, +nf(b.tb, 2), +nf(b.te, 2), +nf(b.mtz, 1), +nf(b.cur, 2), `EBCT ${nf(b.ebct, 1)} мин, LUB ${nf(b.lub, 1)} см, балансын алдаа ${nf(bal, 2)} %`]); X.step(3); dirty = true; }
  const sumQ = () => { let s = 0; const mc = mcol() / NC; for (let i = 0; i < NC; i++) s += S.qc[i] * mc; return s; };
  function fitIso() { const d = S.meas.filter((m) => m.Ce > 0.05 && m.qe > 0); if (d.length < 4) { X.note("Изотермд ≥ 4 цэг хэрэгтэй — эхлээд UV-Vis-ээр хэмж", true); return false; }
    const l = linfit(d.map((m) => [m.Ce, m.Ce / m.qe])), f = linfit(d.map((m) => [Math.log(m.Ce), Math.log(m.qe)])); if (!l || !f || !(l.a > 0)) { X.note("Ленгмюрын шугам сөрөг налуутай — өгөгдөл хангалтгүй", true); return false; }
    const r2 = (fn) => { const my = d.reduce((s, m) => s + m.qe, 0) / d.length; let se = 0, st = 0; for (const m of d) { se += (m.qe - fn(m.Ce)) ** 2; st += (m.qe - my) ** 2; } return 1 - se / st; };
    S.fL = { qm: 1 / l.a, KL: l.a / l.b, r2l: l.r2 }; S.fL.r2 = r2((c) => S.fL.qm * S.fL.KL * c / (1 + S.fL.KL * c)); S.fF = { KF: Math.exp(f.b), n: 1 / f.a, r2l: f.r2 }; S.fF.r2 = r2((c) => S.fF.KF * Math.pow(c, 1 / S.fF.n));
    return true; }
  function fitTh() { const d = S.bt.filter((p) => p[1] > 0.05 && p[1] < 0.95); if (d.length < 5) { X.note("Томасын тааруулалтад 0.05 < C/C₀ < 0.95 мужид ≥ 5 цэг хэрэгтэй", true); return false; }
    const f = linfit(d.map((p) => [p[0] * 60, Math.log(1 / p[1] - 1)])); if (!f || !(f.a < 0)) return false; const C0 = +P.Cc, Q = +P.Q / 1000, k = -f.a / C0, q0 = f.b * Q / (k * mcol()), N0 = q0 * RHOB * 1000, v = +P.Q / AB;
    S.fT = { k, q0, N0, r2: f.r2, Z0: v * Math.log(19) / (k * N0), tb2: (N0 * 2 * +P.Z / (C0 * v) - Math.log(19) / (k * C0)) / 60 }; return true; }
  function regen() { const g = rgm(), avg = sumQ() / mcol(); S.phi = clamp((1 - g.loss) * S.phi * (1 - g.d) + g.loss, 0.05, 1); for (let i = 0; i < NC; i++) S.qc[i] = g.heel * S.qc[i] * (1 - g.loss);
    S.n++; colInit(true); S.rgT = 1.6; X.row([`Сэргээлт → мөчлөг ${S.n}`, g.n, "", "", +nf(avg, 1), "", `φ = ${nf(S.phi, 3)}, үлдэгдэл (heel) ${nf(g.heel * 100, 0)} %, нүүрсний алдагдал ${nf(g.loss * 100, 1)} % (шинэ нүүрсээр нөхнө), энерги ${nf(g.e, 1)} кВт·ц/кг × ${nf(mcol() / 1000, 3)} кг`]); }

  /* ---- 3D: лабораторийн ширээ, сэгсрэгч + 8 колб, UV-Vis, шилэн багана, фракц цуглуулагч, сэргээх зуух ---- */
  const BY = 9; X.add(X.box(15, BY - 0.3, 4, "#cbd5e1", { r: 0.7 }), 0, 0, 0); X.add(X.box(15.3, 0.3, 4.3, "#1f2937", { r: 0.5 }), 0, BY - 0.3, 0);
  const shk = X.device({ w: 4.2, h: 0.7, d: 3.0, color: "#e2e8f0", screen: false, knobs: [[1.6, 0.35, "#0f766e"]] }); X.add(shk.g, -4.6, BY, 0.3); X.tag(shk.g, "Тойрог сэгсрэгч (150 эрг/мин, термостаттай)");
  const plat = new T.Group(); X.add(plat, -4.6, BY + 0.72, 0.3); plat.add(X.box(3.9, 0.1, 2.7, "#94a3b8", { m: 0.5 }));
  const fl = []; for (let j = 0; j < 8; j++) { const v = X.vessel("flask", { r: 0.42, h: 1.3, color: "#bfdbfe", level: 0.3, op: 0.8 }); v.g.position.set(-1.35 + (j % 4) * 0.9, 0.1, j < 4 ? -0.6 : 0.6); plat.add(v.g); fl.push(v); X.tag(v.g, `Колб №${j + 1} — 100 мл уусмал + нүүрс`); }
  const uv = X.device({ w: 2.6, h: 1.3, d: 2.0, color: "#f1f5f9", label: "UV-Vis", screen: { px: 512, w: 1.9, h: 0.6, y: 0.85 } }); X.add(uv.g, -0.6, BY, 0.2); X.tag(uv.g, "UV-Vis спектрофотометр (1 см кювет, Бугер–Ламберт–Бэр)");
  const CX = 3.4, cy0 = BY + 0.9, BH = () => +P.Z / 10; X.add(X.box(1.6, 0.15, 1.2, "#334155"), CX - 0.3, BY, 0); X.add(X.cyl(0.05, 0.05, 6.2, "#c7ccd4", { m: 0.85 }), CX - 0.8, BY, -0.3);
  const glassC = X.cyl(0.16, 0.16, 6.6, X.glass(), { open: true }); X.add(glassC, CX, cy0 - 0.2, 0); glassC.renderOrder = 2; X.tag(glassC, "Шилэн багана Ø25 мм (дээрээс доош урсгал)");
  const bedG = new T.Group(); X.add(bedG, CX, cy0, 0); const bed = colorTube(X, [[0, 1, 0], [0, 0.5, 0], [0, 0, 0]], NC, 0.135, 10); bedG.add(bed.mesh); X.tag(bed.mesh, "GAC давхарга — ханалтын фронт (q/q₀)");
  const palB = { mb: pal(X, ["#111827", "#1e3a8a", "#3b82f6"]), ph: pal(X, ["#111827", "#92400e", "#f59e0b"]) };
  const feed = X.bottle({ label: "Тэжээл", color: "#93c5fd", amber: false, h: 1.6, r: 0.5 }); X.add(feed, 1.6, BY, -1.2); X.tag(feed, "Тэжээлийн уусмал C₀");
  const pp = X.device({ w: 1.0, h: 0.6, d: 0.8, color: "#0f766e", screen: false }); X.add(pp.g, 1.7, BY, 0.6); X.tag(pp.g, "Перистальтик насос — Q");
  pipe(X, [[1.6, BY + 2.05, -1.2], [1.6, BY + 2.5, -1.2], [1.6, BY + 2.5, 0.6], [1.6, BY + 0.6, 0.6]], 0.03, "#e5e7eb"); pipe(X, [[2.2, BY + 0.4, 0.6], [2.6, BY + 0.4, 0.6], [2.6, BY + 7.4, 0.6], [2.6, BY + 7.4, 0], [CX, BY + 7.4, 0], [CX, cy0 + 6.3, 0]], 0.03, "#e5e7eb", { tag: "Тэжээлийн хоолой" });
  pipe(X, [[CX, cy0 - 0.2, 0], [CX, BY + 0.4, 0], [CX + 1.4, BY + 0.4, 0.4], [CX + 1.4, BY + 1.5, 0.4]], 0.03, "#e5e7eb", { tag: "Гаралт → фракц цуглуулагч (онлайн UV детектор)" });
  X.add(X.box(2.8, 0.25, 0.9, "#475569"), CX + 2.4, BY, 0.4); const tubeM = [], tubes = [], cLow = X.col("#e0f2fe"), cHi = X.col(ad().col);
  for (let j = 0; j < 10; j++) { const m = own(X, "#e0f2fe", { op: 0.85 }), tb = X.cyl(0.1, 0.1, 0.9, m); tb.position.set(CX + 1.15 + (j % 5) * 0.55, BY + 0.25, j < 5 ? 0.15 : 0.65); X.g.add(tb); tubeM.push(m); tubes.push(tb); }
  X.tag(tubes[0], "Фракц цуглуулагч — 10 фракц");
  const fur = X.box(1.4, 1.3, 1.2, "#7f1d1d", { m: 0.3 }); X.add(fur, 6.6, BY, -1.0); X.tag(fur, "Сэргээх зуух / уурын үүсгүүр");
  const furM = own(X, "#1f2937", { e: "#f97316", ei: 0 }), furW = X.box(0.7, 0.45, 0.05, furM); X.add(furW, 6.6, BY + 0.5, -0.38);
  const hmi = stand(X, 4.4, 2.5, BY + 1.6, { px: 1024 }); X.add(hmi.g, 0.6, 0, -2.6); X.tag(hmi.g, "Лабораторийн компьютер — изотерм, нэвтрэлтийн муруй");

  function setChart() { const cv = P.cv; if (cv !== "cyc") X.bars(null);
    if (cv === "iso" || cv === "lang" || cv === "freu") { const d = S.meas.filter((m) => m.Ce > 0.05 && m.qe > 0), cm = Math.max(1, ...d.map((m) => m.Ce)) * 1.05;
      if (cv === "iso") { X.chartCfg({ x: "C_e, мг/л", y: "q_e, мг/г", type: "scatter", fit: false, logy: false, xr: [0, cm], yr: null, lines: [], series: [{ n: "Хэмжилт", c: "#0f172a" }, { n: "Ленгмюр", c: "#2563eb" }, { n: "Фрейндлих", c: "#dc2626" }] });
        X.plotSet(0, d.map((m) => [m.Ce, m.qe])); const xs = Array.from({ length: 60 }, (_, i) => cm * (i + 1) / 60);
        X.plotSet(1, S.fL ? xs.map((c) => [c, S.fL.qm * S.fL.KL * c / (1 + S.fL.KL * c)]) : []); X.plotSet(2, S.fF ? xs.map((c) => [c, S.fF.KF * Math.pow(c, 1 / S.fF.n)]) : []); }
      else if (cv === "lang") { X.chartCfg({ x: "C_e, мг/л", y: "C_e/q_e, г/л", type: "scatter", fit: true, logy: false, xr: null, yr: null, lines: [], series: [{ n: "Ленгмюрын шугаман хэлбэр", c: "#2563eb" }] }); X.plotSet(0, d.map((m) => [m.Ce, m.Ce / m.qe])); }
      else { X.chartCfg({ x: "ln C_e", y: "ln q_e", type: "scatter", fit: true, logy: false, xr: null, yr: null, lines: [], series: [{ n: "Фрейндлихийн log хэлбэр", c: "#dc2626" }] }); X.plotSet(0, d.map((m) => [Math.log(m.Ce), Math.log(m.qe)])); } }
    else if (cv === "bt") { X.chartCfg({ x: "t, ц", y: "C/C₀", type: "line", fit: false, logy: false, xr: null, yr: [0, 1.05], lines: [{ y: 0.05, n: "t_b", c: "#16a34a" }, { y: 0.95, n: "t_E", c: "#e11d48" }], series: [{ n: `Мөчлөг ${S.n}`, c: "#2563eb" }, { n: "Томасын загвар", c: "#f59e0b" }] });
      X.plotSet(0, S.bt); const f = S.fT; X.plotSet(1, f && S.bt.length ? Array.from({ length: 80 }, (_, i) => { const t = S.bt[S.bt.length - 1][0] * i / 79; return [t, 1 / (1 + Math.exp(Math.min(50, f.k * f.q0 * mcol() / (+P.Q / 1000) - f.k * +P.Cc * t * 60)))]; }) : []); }
    else if (cv === "th") { X.chartCfg({ x: "t, мин", y: "ln(C₀/C − 1)", type: "scatter", fit: true, logy: false, xr: null, yr: null, lines: [], series: [{ n: "Томас / Бохарт–Адамс", c: "#7c3aed" }] }); X.plotSet(0, S.bt.filter((p) => p[1] > 0.05 && p[1] < 0.95).map((p) => [p[0] * 60, Math.log(1 / p[1] - 1)])); }
    else { X.chartCfg({ x: "Мөчлөг", y: "Ажлын багтаамж q (t_b), мг/г", type: "line", fit: false, logy: false, xr: null, yr: null, lines: [] }); X.bars(S.cyc.map((c) => [`№${c.n}`, +nf(c.wc, 1), c.n === S.n ? "#2563eb" : "#94a3b8"])); }
  }
  function paint() { dirty = false; const a = ad(), C0 = +P.C0;
    cHi.copy(X.col(a.col)); fl.forEach((v, j) => { const x = clamp(Cj(j) / Math.max(C0, 1e-9), 0, 1); v.setColor("#" + cLow.clone().lerp(cHi, P.ad === "ph" ? x * 0.5 : x).getHexString()); });
    const ts = tsEst(), q0 = iso(+P.Cc) || 1, pb = palB[P.ad] || palB.mb; bedG.scale.y = BH(); bed.set((t) => pb(clamp(S.qc[clamp(Math.floor(t * NC), 0, NC - 1)] / q0, 0, 1)));
    for (let j = 0; j < 10; j++) { const tj = (j + 1) * 1.6 * ts / 10, ok = S.t >= tj; tubes[j].scale.y = ok ? 1 : 0.05; let x = 0; if (ok) for (const p of S.bt) if (p[0] * 60 <= tj) x = p[1]; tubeM[j].color.copy(cLow).lerp(cHi, clamp(x, 0, 1)); }
    furM.emissiveIntensity = S.rgT > 0 ? 1.4 : 0;
    if (S.uv) uv.scr.set([`λ = ${a.lam} нм`, `A = ${nf(S.uv.A, 3)}  (×${S.uv.dil})`, `C = ${nf(S.uv.C, 2)} мг/л`]);
    hmi.scr.set((g, W, H) => { g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H); txt(g, `Адсорбц · ${a.n} / GAC d_p ${P.dp} мм · ${P.T} °C`, 16, 26, { f: F(24), c: "#7dd3fc" });
      const b = bkt(); txt(g, P.exp === "iso" ? `Сэгсрэлт ${nf(S.tsh / 60, 1)} / ${P.tsh} ц   k_LDF = ${nf(kL(), 3)} 1/мин` : `t = ${nf(S.t / 60, 1)} ц   мөчлөг ${S.n}   φ = ${nf(S.phi, 3)}   t_b = ${b ? nf(b.tb, 1) : "—"} ц   EBCT = ${nf(AB * +P.Z / +P.Q, 1)} мин`, 16, 62, { f: F(20, 600), mw: W - 32 });
      if (P.exp === "iso") { const pts = S.meas.map((m) => [m.Ce, m.qe]); miniPlot(g, 10, 86, W - 20, H - 96, [{ pts, c: "#fbbf24", dots: true }], { xr: [0, Math.max(1, ...pts.map((p) => p[0])) * 1.05], yr: [0, Math.max(1, ...pts.map((p) => p[1])) * 1.1], title: "Изотерм: q_e (мг/г) — C_e (мг/л)" }); }
      else miniPlot(g, 10, 86, W - 20, H - 96, [{ pts: S.bt, c: "#60a5fa" }], { xr: [0, Math.max(1, 1.6 * ts / 60, S.t / 60)], yr: [0, 1.05], title: "Нэвтрэлтийн муруй C/C₀ — t (ц)" }); });
  }

  const I = {
    title: "Идэвхжүүлсэн нүүрсний адсорбц: изотерм, баганын нэвтрэлтийн муруй, Томас/Бохарт–Адамс, MTZ ба сэргээлтийн мөчлөг",
    goal: "Үечилсэн сэгсрэлтийн туршилтаар (8 колб, UV-Vis) тэнцвэрийн q<sub>e</sub>–C<sub>e</sub>-г хэмжиж <b>Ленгмюр</b> ба <b>Фрейндлих</b> изотермийг тааруулах (q<sub>max</sub>, K<sub>L</sub>, R<sub>L</sub>, K<sub>F</sub>, n); GAC баганын <b>нэвтрэлтийн муруйгаас</b> t<sub>b</sub>, t<sub>E</sub>, <b>MTZ</b>, LUB, EBCT, нүүрсний зарцуулалт (CUR)-ыг тодорхойлж <b>Томас/Бохарт–Адамс</b> (BDST) загвараар масштаблах; сэргээлтийн аргаас хамаарах багтаамжийн алдагдлыг мөчлөгөөр үнэлэх.",
    kit: ["GAC (нүүрсэн суурьтай, 8×30 меш), шигшүүр", "Тойрог сэгсрэгч, 250 мл колб × 8, шинжилгээний жин (0.1 мг)", "UV-Vis спектрофотометр, 1 см кювет", "Шилэн багана Ø25 мм, перистальтик насос, фракц цуглуулагч", "Сэргээх зуух / уурын үүсгүүр, NaOH 4 %"],
    theory: "<p><b>Изотерм:</b> q<sub>e</sub> = (C<sub>0</sub> − C<sub>e</sub>)V/m. Ленгмюр q = q<sub>max</sub>K<sub>L</sub>C/(1 + K<sub>L</sub>C) → C<sub>e</sub>/q<sub>e</sub> = C<sub>e</sub>/q<sub>max</sub> + 1/(K<sub>L</sub>q<sub>max</sub>); R<sub>L</sub> = 1/(1 + K<sub>L</sub>C<sub>0</sub>) (0 &lt; R<sub>L</sub> &lt; 1 — тааламжтай). Фрейндлих q = K<sub>F</sub>C<sup>1/n</sup> → ln q = ln K<sub>F</sub> + (1/n)ln C. «Бодит» өгөгдөл Редлих–Петерсоны загвараар (β &lt; 1) үүсдэг тул аль нэг нь бүрэн тохирохгүй — R²-аар харьцуулна. Тэнцвэрт хүрэх хугацааг LDF (k = 15D<sub>e</sub>/r<sub>p</sub>², Глюкауф) тодорхойлно.</p>" +
      "<p><b>Багана:</b> Q(C<sub>i−1</sub> − C<sub>i</sub>) = m<sub>i</sub>k(q*(C<sub>i</sub>) − q<sub>i</sub>), dq<sub>i</sub>/dt = k(q* − q) (50 эс, шингэний хуримтлалыг үл тооно). <b>Томас:</b> ln(C<sub>0</sub>/C − 1) = k<sub>Th</sub>q<sub>0</sub>m/Q − k<sub>Th</sub>C<sub>0</sub>t. <b>Бохарт–Адамс (BDST):</b> t<sub>b</sub> = N<sub>0</sub>Z/(C<sub>0</sub>v) − ln(C<sub>0</sub>/C<sub>b</sub> − 1)/(k<sub>BA</sub>C<sub>0</sub>), N<sub>0</sub> = q<sub>0</sub>ρ<sub>b</sub>. <b>MTZ</b> (Майклс, F = 0.5) = Z(t<sub>E</sub> − t<sub>b</sub>)/(t<sub>E</sub> − (1 − F)(t<sub>E</sub> − t<sub>b</sub>)); LUB = Z(1 − t<sub>b</sub>/t<sub>s</sub>); EBCT = V<sub>bed</sub>/Q; CUR = m/(Q·t<sub>b</sub>).</p>" +
      "<p><b>Сэргээлт:</b> мөчлөг бүрт φ<sub>n+1</sub> = (1 − λ)φ<sub>n</sub>(1 − δ) + λ (δ — нүх бөглөрөл/шаталт, λ — шинэ нүүрсээр нөхөх хэсэг), үлдэгдэл ачаалал (heel) нэвтрэлтийг эрт болгоно. Параметрүүд — сургалтын утга (AWWA B604, ASTM D3860 изотерм, ASTM D6586 RSSCT).</p>",
    safety: "Фенол — хортой, арьсаар шингэнэ: нитрил бээлий, нүдний шил, татах шүүгээ. Метилен хөх будна. Дулааны сэргээлтийн зуух 850 °C — халуун гадаргуу, CO ялгарна (агааржуулалт, CO мэдрэгч). Ханасан нүүрсийг аюултай хог хаягдлаар зайлуулна. NaOH 4 % — идэмхий.",
    steps: ["Колбонд C₀ ба нүүрсний тунг тохируулж сэгсэрнэ (тэнцвэрийн хугацааг шалгана)", "UV-Vis-ээр C_e-г хэмжиж q_e-г тооцно, Ленгмюр/Фрейндлих тааруулна", "Баганыг ажиллуулж нэвтрэлтийн муруйг бүртгэнэ (t_b, t_E, MTZ, CUR)", "Томас/Бохарт–Адамсаар q₀, k_Th, N₀-г олж BDST-ээр масштаблана", "Сэргээлтийн аргыг сонгож мөчлөгийн багтаамжийн алдагдлыг харьцуулна"],
    params: [
      { k: "exp", n: "Туршилт", opts: [["iso", "Үечилсэн изотерм (сэгсрэгч)"], ["col", "Баганын нэвтрэлт"], ["reg", "Сэргээлтийн мөчлөг"]], v: "iso" },
      { k: "ad", n: "Адсорбат", opts: [["mb", "Метилен хөх (664 нм)"], ["ph", "Фенол (270 нм)"]], v: "mb" },
      { k: "T", n: "Температур", u: "°C", min: 15, max: 45, step: 1, v: 25 },
      { k: "dp", n: "Мөхлөгийн хэмжээ d_p", u: "мм", min: 0.4, max: 2.4, step: 0.1, v: 1.2 },
      { k: "C0", n: "Колбын C₀", u: "мг/л", min: 50, max: 500, step: 10, v: 200 },
      { k: "mx", n: "Нүүрсний хамгийн их тун", u: "г", min: 0.05, max: 0.5, step: 0.01, v: 0.2 },
      { k: "tsh", n: "Сэгсрэх хугацаа", u: "ц", min: 0.5, max: 120, step: 0.5, v: 48 },
      { k: "Z", n: "Давхаргын өндөр Z", u: "см", min: 10, max: 60, step: 1, v: 30 },
      { k: "Q", n: "Урсгал Q", u: "мл/мин", min: 5, max: 100, step: 1, v: 20 },
      { k: "Cc", n: "Баганын C₀", u: "мг/л", min: 20, max: 300, step: 5, v: 100 },
      { k: "rg", n: "Сэргээлтийн арга", opts: [["th", "Дулааны (850 °C)"], ["st", "Уураар (150 °C)"], ["ch", "Химийн (NaOH/этанол)"]], v: "th" },
      { k: "spd", n: "Хугацааны хурд", u: "ц/с", min: 1, max: 40, step: 1, v: 8 },
      { k: "cv", n: "График", opts: [["iso", "Изотерм q_e–C_e"], ["lang", "Ленгмюр (шугаман)"], ["freu", "Фрейндлих (ln–ln)"], ["bt", "Нэвтрэлтийн муруй"], ["th", "Томасын шугаман хэлбэр"], ["cyc", "Мөчлөгийн багтаамж"]], v: "iso" },
    ],
    actions: [{ k: "shake", n: "Сэгсрэх", pri: true, icon: "play" }, { k: "meas", n: "UV-Vis-ээр хэмжих", icon: "eye" }, { k: "fiti", n: "Изотерм тааруулах", icon: "check" }, { k: "run", n: "Багана эхлүүлэх / зогсоох", icon: "drop" },
      { k: "fast", n: "Муруйг дуусгах", icon: "timer" }, { k: "fitt", n: "Томас/Бохарт–Адамс", icon: "search" }, { k: "reg", n: "Сэргээх → дараагийн мөчлөг", icon: "fire" }, { k: "auto", n: "5 мөчлөг автоматаар", icon: "shuffle" }, { k: "clr", n: "Шинэ нүүрс, цэвэрлэх", icon: "reset" }],
    chart: { x: "C_e, мг/л", y: "q_e, мг/г", type: "scatter", series: [{ n: "Хэмжилт" }] },
    cols: ["Дээж / ажиллагаа", "Нөхцөл", "A, AU / t_b, ц", "C_e, мг/л / t_E, ц", "q_e, мг/г / MTZ, см", "Шингэлэлт / CUR, г/л", "Тайлбар"],
    view: { pos: [0.4, 17.5, 17.5], target: [0.6, 10.9, 0] },
    reset() { seed = newSeed(); R = rng(seed); S.q.fill(0); S.tsh = 0; S.shk = false; S.meas = []; S.fL = S.fF = S.fT = null; S.uv = null; S.phi = 1; S.n = 1; S.cyc = []; S.job = null; S.rgT = 0; S.on = false; colInit(false); X.result(null); setChart(); paint(); },
    onParam(k) {
      if (["C0", "mx", "ad", "T", "dp"].includes(k) && S.tsh > 0) { S.q.fill(0); S.tsh = 0; S.meas = []; S.fL = S.fF = null; X.note("Нөхцөл өөрчлөгдсөн — колбуудыг шинээр бэлтгэнэ"); }
      if (["Z", "Q", "Cc", "ad", "T", "dp"].includes(k) && S.t > 0) { S.on = false; S.job = null; colInit(false); S.phi = 1; S.n = 1; S.cyc = []; X.note("Баганын нөхцөл өөрчлөгдсөн — шинэ нүүрсээр дахин эхэлнэ"); }
      if (k === "exp") X.setParam("cv", P.exp === "iso" ? "iso" : P.exp === "col" ? "bt" : "cyc");
      if (k === "exp" || k === "cv" || k === "ad") setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "shake") { S.q.fill(0); S.tsh = 0; S.shk = true; S.meas = []; S.fL = S.fF = null; X.step(0); }
      else if (k === "meas") { if (S.tsh <= 0) { X.note("Эхлээд колбуудыг сэгсэр", true); return; } const ms = doses(); S.meas = [];
        for (let j = 0; j < 8; j++) { const u = uvMeas(Cj(j)), qe = (+P.C0 - u.C) * VB / ms[j]; S.meas.push({ Ce: u.C, qe }); S.uv = u;
          X.row([`Колб №${j + 1}`, `m = ${nf(ms[j] * 1000, 0)} мг, C₀ = ${P.C0} мг/л, ${nf(S.tsh / 60, 1)} ц`, +nf(u.A, 3), +nf(u.C, 2), +nf(qe, 1), `×${u.dil}`, kL() * S.tsh < 4 ? "тэнцвэрт хүрээгүй (k·t < 4)" : ""]); }
        X.step(1); if (P.cv !== "iso") X.setParam("cv", "iso"); setChart(); }
      else if (k === "fiti") { if (fitIso()) { const L1 = S.fL, F1 = S.fF, RL = 1 / (1 + L1.KL * +P.C0);
        X.result(`<b>Ленгмюр:</b> q<sub>max</sub> = ${nf(L1.qm, 1)} мг/г, K<sub>L</sub> = ${nf(L1.KL, 4)} л/мг, R<sub>L</sub> = ${nf(RL, 3)} (${RL < 1 ? "тааламжтай" : "тааламжгүй"}), R² (шугаман) = ${nf(L1.r2l, 4)}, R² (q) = ${nf(L1.r2, 4)}. <b>Фрейндлих:</b> K<sub>F</sub> = ${nf(F1.KF, 2)} (мг/г)(л/мг)<sup>1/n</sup>, n = ${nf(F1.n, 2)} (${F1.n > 1 ? "1/n &lt; 1 — тааламжтай" : "тааламжгүй"}), R² (ln) = ${nf(F1.r2l, 4)}, R² (q) = ${nf(F1.r2, 4)}. Илүү тохирох: <b>${L1.r2 >= F1.r2 ? "Ленгмюр (нэг давхаргат)" : "Фрейндлих (гетероген гадаргуу)"}</b>.`);
        X.step(1); setChart(); } }
      else if ((k === "run" || k === "fast") && S.done) { X.note("Багана ханасан — «Сэргээх» эсвэл «Шинэ нүүрс»-ийг сонго", true); return; }
      else if (k === "run") { S.on = !S.on; S.job = null; if (S.on) { if (P.exp === "iso") X.setParam("exp", "col"); X.setParam("cv", "bt"); setChart(); X.step(2); } }
      else if (k === "fast") { S.on = false; S.job = { left: 0 }; X.setParam("cv", "bt"); setChart(); X.step(2); }
      else if (k === "fitt") { if (fitTh()) { const f = S.fT, b = bkt();
        X.result(`<b>Томас:</b> k<sub>Th</sub> = ${nf(f.k * 1000, 4)} мл/(мг·мин), q<sub>0</sub> = ${nf(f.q0, 1)} мг/г (R² = ${nf(f.r2, 4)}). <b>Бохарт–Адамс:</b> N<sub>0</sub> = ${nf(f.N0 / 1000, 1)} г/л давхарга, эгзэгтэй өндөр Z<sub>0</sub> = ${nf(f.Z0, 1)} см. BDST: Z = ${2 * +P.Z} см үед t<sub>b</sub> ≈ <b>${nf(f.tb2, 1)} ц</b>. ${b ? `MTZ = ${nf(b.mtz, 1)} см, LUB = ${nf(b.lub, 1)} см, EBCT = ${nf(b.ebct, 1)} мин, ${nf(b.bv, 0)} BV, CUR = ${nf(b.cur, 2)} г/л.` : ""}`);
        X.step(3); X.setParam("cv", "th"); setChart(); } }
      else if (k === "reg") { if (S.t <= 0) { X.note("Эхлээд баганыг ажиллуул", true); return; } S.job = null; S.on = false; regen(); X.step(4); if (P.exp !== "reg") X.setParam("exp", "reg"); X.setParam("cv", "cyc"); setChart(); }
      else if (k === "auto") { if (S.done) regen(); S.on = false; S.job = { left: 4 }; X.setParam("exp", "reg"); X.setParam("cv", "cyc"); setChart(); X.step(4); }
      else if (k === "clr") { S.on = false; S.job = null; S.phi = 1; S.n = 1; S.cyc = []; colInit(false); X.clearRows(); X.result(null); setChart(); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (S.rgT > 0) { S.rgT -= dt; if (S.rgT <= 0) dirty = true; }
      if (S.shk) { const tg = +P.tsh * 60, dtm = Math.min(tg - S.tsh, dt * tg / 3); let n = Math.ceil(dtm / 0.5); const h = n ? dtm / n : 0; while (n-- > 0) bstep(h); S.tsh += dtm;
        phase += dt * 15; plat.position.x = -4.6 + Math.cos(phase) * 0.06; plat.position.z = 0.3 + Math.sin(phase) * 0.06; if (S.tsh >= tg - 1e-9) { S.shk = false; plat.position.set(-4.6, BY + 0.72, 0.3); X.note(`Сэгсрэлт дууслаа (${P.tsh} ц)`); } dirty = true; }
      if (S.on) { const n = Math.max(1, Math.round(dt * +P.spd * 60)); colRun(Math.min(n, 1500)); dirty = true; if (P.cv === "bt" && g4(dt)) setChart(); }
      else if (S.job) { colRun(1500); dirty = true; if (S.done) { if (S.job.left > 0) { S.job.left--; regen(); } else S.job = null; setChart(); } }
      if (g10(dt) && (dirty || S.shk)) paint();
    },
    read() { const b = bkt();
      return P.exp === "iso" ? [["Сэгсрэлт", `${nf(S.tsh / 60, 1)} / ${P.tsh}`, "ц"], ["k_LDF", nf(kL(), 4), "1/мин"], ["Хэмжсэн колб", String(S.meas.length)], ["Ленгмюр q_max / K_L", S.fL ? `${nf(S.fL.qm, 1)} мг/г / ${nf(S.fL.KL, 4)} л/мг` : "—"], ["Фрейндлих K_F / n", S.fF ? `${nf(S.fF.KF, 2)} / ${nf(S.fF.n, 2)}` : "—"]]
        : [["t", nf(S.t / 60, 2), "ц"], ["C/C₀ (гаралт)", S.bt.length ? nf(S.bt[S.bt.length - 1][1], 3) : "—"], ["t_b / t_E", b ? `${nf(b.tb, 2)} / ${nf(b.te, 2)}` : "—", "ц"], ["MTZ / EBCT", b ? `${nf(b.mtz, 1)} см / ${nf(b.ebct, 1)} мин` : "—"], ["Мөчлөг / φ", `${S.n} / ${nf(S.phi, 3)}`], ["Нүүрс m", nf(mcol(), 1), "г"]]; },
    busy: () => S.on || S.shk || !!S.job,
    snap: () => ({ seed, q: Array.from(S.q), tsh: S.tsh, meas: S.meas.slice(0, 8), C: Array.from(S.C), qc: Array.from(S.qc), t: S.t, done: S.done, bt: S.bt.slice(0, 400), min: S.min, mout: S.mout, m0: S.m0, rec: S.rec, phi: S.phi, n: S.n, cyc: S.cyc.slice(-20), fL: S.fL, fF: S.fF, fT: S.fT }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; R = rng(seed); S.on = false; S.shk = false; S.job = null;
      const arr = (a, n, lo, hi, dst) => { if (Array.isArray(a) && a.length === n) for (let i = 0; i < n; i++) dst[i] = num(a[i], lo, hi, 0); };
      arr(s.q, 8, 0, 5e4, S.q); arr(s.C, NC, 0, 1e4, S.C); arr(s.qc, NC, 0, 5e4, S.qc); S.tsh = num(s.tsh, 0, 120 * 60, 0); S.t = num(s.t, 0, 1e7, 0); S.done = !!s.done;
      S.meas = (Array.isArray(s.meas) ? s.meas.slice(0, 8) : []).filter((m) => m && typeof m === "object").map((m) => ({ Ce: num(m.Ce, 0, 1e4, 0), qe: num(m.qe, -1e4, 1e5, 0) }));
      S.bt = (Array.isArray(s.bt) ? s.bt.slice(0, 400) : []).filter((p) => Array.isArray(p) && p.length === 2).map((p) => [num(p[0], 0, 1e6, 0), num(p[1], 0, 1.05, 0)]);
      S.min = num(s.min, 0, 1e9, 0); S.mout = num(s.mout, 0, 1e9, 0); S.m0 = num(s.m0, 0, 1e9, 0); S.rec = num(s.rec, 0, 1e7, 0); S.phi = num(s.phi, 0.05, 1, 1); S.n = Math.round(num(s.n, 1, 999, 1));
      S.cyc = (Array.isArray(s.cyc) ? s.cyc.slice(-20) : []).filter((c) => c && typeof c === "object").map((c) => ({ n: Math.round(num(c.n, 1, 999, 1)), tb: num(c.tb, 0, 1e6, 0), te: num(c.te, 0, 1e6, 0), wc: num(c.wc, 0, 1e5, 0), phi: num(c.phi, 0, 1, 1) }));
      const ob = (o, ks) => (o && typeof o === "object" ? Object.fromEntries(ks.map((k) => [k, fin(+o[k], 0)])) : null);
      S.fL = ob(s.fL, ["qm", "KL", "r2l", "r2"]); S.fF = ob(s.fF, ["KF", "n", "r2l", "r2"]); S.fT = ob(s.fT, ["k", "q0", "N0", "r2", "Z0", "tb2"]); setChart(); dirty = true;
    },
  };
  return I;
};

/* ======================= pfd — аммиакийн синтезийн контур: ISA-5.1 P&ID холболт, DOF, рецикл–purge–байпасын баланс, tear-ийн давталт ======================= */
M.pfd = (X) => {
  const P = X.p;
  // P&ID канвас (1024×576) дээрх байрлал; 3D-д x = (px − 500)/70, z = (py − 320)/70
  const ND = { k1: [90, 440, "K-101", "Нэмэлт хийн компрессор"], m1: [220, 440, "M-101", "Холигч"], e1: [360, 300, "E-101", "FEHE (тэжээл–гаралтын солилцуур)"], r1: [540, 190, "R-101", "Синтезийн конвертор (Fe катализатор)"],
    e2: [640, 380, "E-102", "Усан хөргөгч"], e3: [740, 380, "E-103", "NH₃ хөргөгч (chiller)"], v1: [830, 330, "V-101", "Сепаратор"], tk: [900, 500, "TK-101", "Шингэн NH₃-ийн сав"], k2: [560, 500, "K-102", "Рецикл компрессор"], fl: [930, 92, "FL-101", "Факел / H₂ сэргээлт"] };
  // холболтууд: k — "p" процессын шугам, "s" дохионы шугам (ISA-5.1 — тасархай); src/dst — дасгалд сонгох нэр
  const CN = [
    { id: "c1", k: "p", src: "K-101 гаралт (нэмэлт хий, урсгал 1)", dst: "M-101 холигч", pts: [[128, 440], [205, 440]] },
    { id: "c2", k: "p", src: "K-102 гаралт (рецикл, урсгал 10)", dst: "M-101 холигч", pts: [[528, 500], [220, 500], [220, 455]] },
    { id: "c3", k: "p", src: "E-101 хүйтэн талын гаралт (урсгал 3)", dst: "R-101 оролт (дээд)", pts: [[360, 270], [360, 120], [540, 120], [540, 140]] },
    { id: "c4", k: "p", src: "R-101 гаралт (доод, урсгал 4)", dst: "E-101 халуун талын оролт", pts: [[540, 245], [540, 300], [390, 300]] },
    { id: "c5", k: "p", src: "E-103 гаралт (урсгал 6)", dst: "V-101 сепараторын оролт", pts: [[768, 380], [808, 380]] },
    { id: "c6", k: "p", src: "V-101 шингэн (доод, урсгал 7)", dst: "TK-101 NH₃ сав (LV-101-ээр)", pts: [[830, 395], [830, 500], [872, 500]] },
    { id: "c7", k: "p", src: "V-101 хий (дээд, урсгал 8)", dst: "K-102 рецикл компрессорын сорох тал", pts: [[830, 265], [830, 200], [930, 200], [930, 556], [560, 556], [560, 528]] },
    { id: "c8", k: "p", src: "Purge салаа (урсгал 9)", dst: "FL-101 факел (FV-102-оор)", pts: [[930, 200], [930, 112]] },
    { id: "c9", k: "s", src: "TT-101 — конверторын оролтын T", dst: "TV-101 — FEHE-ийн байпас хавхлага", pts: [[470, 74], [300, 74], [300, 216]] },
    { id: "c10", k: "s", src: "LT-101 — сепараторын түвшин", dst: "LV-101 — шингэн NH₃-ийн хавхлага", pts: [[884, 330], [884, 470], [850, 470], [850, 488]] },
    { id: "c11", k: "s", src: "AT-101 — рециклийн инертийн анализатор", dst: "FV-102 — purge хавхлага", pts: [[968, 380], [968, 150], [942, 150]] },
    { id: "c12", k: "s", src: "PT-101 — контурын даралт", dst: "SC-101 — K-101-ийн хурд", pts: [[262, 380], [90, 380], [90, 412]] },
  ];
  const FIXED = [[[235, 440], [300, 440], [300, 300], [330, 300]], [[300, 300], [300, 160], [360, 160]], [[360, 330], [360, 380], [612, 380]], [[668, 380], [712, 380]], [[40, 440], [52, 440]]];
  const DST = [...new Set(CN.map((c) => c.dst))];
  const CP = { N2: 30.5, H2: 29.4, NH3: 44, I: 21 }, KS = ["N2", "H2", "NH3", "I"], DH = 92.4e3, PL = 200;
  const S = { cn: {}, sol: null, conv: null, sweep: null, dof: null, dirty: true, pend: 0 };
  let seed = 1, dirty = true, act = 0; const g10 = gate(10);
  /* ---- материал ба энергийн баланс ---- */
  const psat = (Tc) => Math.pow(10, 4.4854 - 926.132 / (Tc + TK - 32.98));
  const lgKp = (T) => -2.691122 * Math.log10(T) - 5.519265e-5 * T + 1.848863e-7 * T * T + 2001.6 / T + 2.6899;
  function g(R, o, out) { const xi = o.xi, F1 = [o.F0 * (1 - xi) / 4, 3 * o.F0 * (1 - xi) / 4, 0, o.F0 * xi], S2 = F1.map((v, i) => v + R[i]), z = o.X * S2[0], S4 = [S2[0] - z, S2[1] - 3 * z, S2[2] + 2 * z, S2[3]];
    const y = Math.min(0.5, psat(o.Ts) / PL), gas = S4[0] + S4[1] + S4[3], nv = Math.min(S4[2], y / (1 - y) * gas), S8 = [S4[0], S4[1], nv, S4[3]], S7 = S4[2] - nv;
    const Rn = S8.map((v) => v * (1 - o.p)); if (out) Object.assign(out, { F1, S2, S4, S7, S8, S9: S8.map((v) => v * o.p), S10: Rn, z }); return Rn; }
  function solve(o, meth, rec) { let x = [0, 0, 0, 0], gx = g(x, o), xp = null, gp = null; const err = [];
    for (let k = 0; k < 400; k++) { const e = Math.max(...gx.map((v, i) => Math.abs(v - x[i]) / Math.max(1, Math.abs(v)))); if (rec) err.push([k, Math.log10(Math.max(e, 1e-14))]); if (e < 1e-10) break;
      let xn; if (meth === "w" && xp) xn = x.map((v, i) => { const d = v - xp[i], s = Math.abs(d) > 1e-14 ? (gx[i] - gp[i]) / d : 0, q = clamp(s / (s - 1), -20, 0); return q * v + (1 - q) * gx[i]; }); else xn = gx.slice();
      xp = x; gp = gx; x = xn.map((v) => Math.max(0, v)); gx = g(x, o); }
    return { x, it: err.length, err }; }
  const opt = () => ({ F0: +P.F0, xi: +P.xi / 100, X: +P.X / 100, Ts: +P.Ts, p: +P.pg / 100 });
  function run() { const o = opt(); let note = "";
    if (P.ps === "inert") { let lo = 0.0005, hi = 0.5; const yI = +P.yi / 100; for (let it = 0; it < 50; it++) { o.p = Math.sqrt(lo * hi); const r = solve(o, "w"), st = {}; g(r.x, o, st); const f = st.S10[3] / st.S10.reduce((a, b) => a + b, 0); if (f > yI) lo = o.p; else hi = o.p; } note = `design spec: purge ${nf(o.p * 100, 2)} % (y_I рецикл = ${P.yi} %)`; }
    if (P.bs === "prod") { const r = solve(o, "w"), st = {}; g(r.x, o, st); o.F0 *= +P.Pn / Math.max(1e-9, st.S7); note += (note ? "; " : "") + `суурь: NH₃ ${P.Pn} кмоль/ц → F₀ = ${nf(o.F0, 1)} кмоль/ц`; }
    const ss = solve(o, "s", true), wg = solve(o, "w", true), st = {}; g(wg.x, o, st);
    // энерги: T2 = 40 °C, FEHE ε, байпас b → T3 = T2 + r·ΔT_ad/(1 − r), r = ε·C_min/C₂
    const cp = (v) => v.reduce((a, n, i) => a + n * CP[KS[i]], 0) / 3600, C2 = cp(st.S2), C4 = cp(st.S4), dTad = DH * st.z / 3600 / C4, b = +P.bp / 100, eps = 0.8;
    const r = eps * Math.min((1 - b) * C2, C4) / C2, T2 = 40; let T3 = r < 0.98 ? T2 + r * dTad / (1 - r) : 2000; const hot = T3 > 600; T3 = Math.min(T3, 2000); const T4 = T3 + dTad, Qx = C2 * (T3 - T2), T5 = T4 - Qx / C4;
    const n4 = st.S4.reduce((a, v) => a + v, 0), y4 = st.S4.map((v) => v / n4), Qr = y4[2] / (Math.sqrt(y4[0]) * Math.pow(y4[1], 1.5) * PL / 1.01325), Kp = Math.pow(10, lgKp(T4 + TK)); let lo = 500, hi = 1100;
    for (let i = 0; i < 50; i++) { const m = 0.5 * (lo + hi); if (Math.pow(10, lgKp(m)) > Qr) lo = m; else hi = m; } const Teq = 0.5 * (lo + hi) - TK;
    const Qc1 = C4 * (T5 - 35), Qc2 = C4 * (35 - +P.Ts) + st.S7 * 23.4e3 / 3600, kk = 1.4, Wr = (n) => n / 3600 * RG * 313 * kk / (kk - 1) * (Math.pow(PL / (PL - 12), (kk - 1) / kk) - 1) / 0.75;
    const Wk1 = o.F0 / 3600 * RG * 313 * 3 * kk / (kk - 1) * (Math.pow(PL / 30, (kk - 1) / (3 * kk)) - 1) / 0.75, Wk2 = Wr(st.S10.reduce((a, v) => a + v, 0)), Wch = Qc2 / 3;
    S.sol = { o, st, ss, wg, T3, T4, T5, dTad, Qx, Qc1, Qc2, Wk1, Wk2, Wch, Kp, Qr, Teq, hot, note, kWh: (Wk1 + Wk2 + Wch) / Math.max(1e-9, st.S7 * 17.03 / 1000) };
    return S.sol; }
  function sweep() { const o = opt(), out = []; for (let i = 0; i <= 24; i++) { o.p = Math.pow(10, -3 + i / 24 * 2); const r = solve(o, "w"), st = {}; g(r.x, o, st); const nR = st.S10.reduce((a, b) => a + b, 0);
    out.push([o.p * 100, st.S10[3] / nR * 100, st.S7 / Math.max(1e-9, 2 * st.F1[0]) * 100, nR / o.F0]); } S.sweep = out; }
  // чөлөөний зэрэг (материалын баланс): хувьсагч — урсгалын бүрэлдэхүүн + ξ, тэгшитгэл — бүрэлдэхүүний баланс ба салаалагчийн хязгаарлалт
  function dofT() { const sp = { mx: (P.d_f ? 2 : 0) + (P.bs === "F0" ? 1 : 0), rx: P.d_x ? 1 : 0, sep: P.d_t ? 1 : 0, spl: (P.ps === "purge" || P.ps === "both" ? 1 : 0) + (P.ps === "inert" || P.ps === "both" ? 1 : 0) };
    const U = [["Холигч M-101", 11, 4, sp.mx], ["Конвертор R-101", 9, 4, sp.rx], ["Сепаратор V-101", 9, 4, sp.sep], ["Салаалагч (purge)", 12, 7, sp.spl]];
    const tot = ["Процесс бүхэлдээ", 25, 19, sp.mx + sp.rx + sp.sep + sp.spl + (P.bs === "prod" ? 1 : 0)]; S.dof = U.concat([tot]).map((u) => [u[0], u[1], u[2], u[3], u[1] - u[2] - u[3]]); return S.dof[S.dof.length - 1][4]; }

  /* ---- 3D: синтезийн контурын загвар (масштаб ~1:25) ---- */
  const W3 = (p) => [(p[0] - 500) / 70, (p[1] - 320) / 70];
  skid(X, 15.6, 8.4, 0, 0);
  const eq = {};
  const put = (k, o, y = 0.1) => { const [x, z] = W3(ND[k]); X.add(o, x, y, z); X.tag(o, `${ND[k][2]} — ${ND[k][3]}`); eq[k] = o; return o; };
  put("k1", pump(X, "#7c3aed").g); put("k2", pump(X, "#7c3aed").g); eq.k2.rotation.y = Math.PI;
  const cv = vvessel(X, 0.55, 3.2, "#94a3b8", { skirt: 0.5 }); put("r1", cv.g); const shell = hvessel(X, 0.32, 2.2, "#cbd5e1"); put("e1", shell.g, 0.75); shell.g.rotation.y = Math.PI / 2;
  put("e2", hvessel(X, 0.26, 1.3, "#38bdf8").g, 0.6); put("e3", hvessel(X, 0.26, 1.3, "#0ea5e9").g, 0.6); put("v1", vvessel(X, 0.42, 1.5, "#cbd5e1", { legs: 0.4 }).g);
  const sph = X.sphere(0.6, "#e2e8f0", { m: 0.4 }); put("tk", sph, 0.8); put("fl", X.cyl(0.08, 0.12, 3.4, "#64748b", { m: 0.5 }));
  const flame = X.sphere(0.2, own(X, "#f97316", { e: "#f97316", ei: 1.4, op: 0.85 })); { const [x, z] = W3(ND.fl); X.add(flame, x, 3.6, z); }
  const mix = X.sphere(0.14, "#64748b", { m: 0.6 }); put("m1", mix, 0.8);
  const pm = {}, Y3 = 0.8; CN.filter((c) => c.k === "p").forEach((c) => { pm[c.id] = pipe(X, c.pts.map((p) => { const [x, z] = W3(p); return [x, Y3, z]; }), 0.05, "#94a3b8", { tag: c.src + " → " + c.dst }); pm[c.id].visible = false; });
  FIXED.forEach((f) => pipe(X, f.map((p) => { const [x, z] = W3(p); return [x, Y3, z]; }), 0.05, "#94a3b8"));
  const loopPts = [[220, 440], [300, 440], [300, 300], [360, 300], [360, 120], [540, 120], [540, 300], [360, 300], [360, 380], [808, 380], [830, 380], [830, 200], [930, 200], [930, 556], [560, 556], [560, 500], [220, 500], [220, 440]].map((p) => { const [x, z] = W3(p); return [x, Y3 + 0.09, z]; });
  const fd = flowDots(X, loopPts, 90, "#fde68a", 0.09);
  const scr = stand(X, 7.2, 4.05, 0.5, { px: 1024 }); X.add(scr.g, 0, 0, -5.2); X.tag(scr.g, "P&ID (ISA-5.1) — синтезийн контур");

  /* ---- P&ID зурах ---- */
  function drawPID(c, W, H) {
    c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); c.strokeStyle = "#cbd5e1"; c.lineWidth = 2; c.strokeRect(6, 6, W - 12, H - 12);
    txt(c, "P&ID · NH₃ синтезийн контур · 200 бар", 20, 28, { f: F(22), c: "#0f172a" }); const done = CN.filter((q) => S.cn[q.id]).length; txt(c, `Холболт ${done}/${CN.length}`, W - 20, 28, { a: "right", f: F(20), c: done === CN.length ? "#15803d" : "#b45309" });
    const line = (pts, k, ok, id) => { c.save(); c.strokeStyle = ok ? (k === "p" ? "#0f172a" : "#2563eb") : "#dc2626"; c.lineWidth = k === "p" ? 3.2 : 2; c.setLineDash(k === "s" ? [10, 6] : ok ? [] : [5, 5]);
      c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); c.setLineDash([]);
      const a = pts[pts.length - 2], b = pts[pts.length - 1], an = Math.atan2(b[1] - a[1], b[0] - a[0]); c.beginPath(); c.moveTo(b[0], b[1]); c.lineTo(b[0] - 12 * Math.cos(an - 0.4), b[1] - 12 * Math.sin(an - 0.4)); c.lineTo(b[0] - 12 * Math.cos(an + 0.4), b[1] - 12 * Math.sin(an + 0.4)); c.closePath(); c.fillStyle = c.strokeStyle; c.fill();
      if (!ok) { const m = pts[Math.floor(pts.length / 2)]; c.fillStyle = "#fee2e2"; c.beginPath(); c.arc(m[0], m[1], 13, 0, TAU); c.fill(); txt(c, "?", m[0], m[1] + 1, { a: "center", f: F(18), c: "#b91c1c" }); } c.restore(); };
    FIXED.forEach((f) => line(f, "p", true)); CN.forEach((q) => line(q.pts, q.k, !!S.cn[q.id], q.id));
    c.lineWidth = 2.4; c.strokeStyle = "#0f172a"; c.fillStyle = "#ffffff";
    const lab = (k, dx = 0, dy = 0) => txt(c, ND[k][2], ND[k][0] + dx, ND[k][1] + dy, { a: "center", f: F(16), c: "#334155" });
    const circ = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke(); };
    const comp = (k, dir) => { const [x, y] = ND[k]; circ(x, y, 26); c.beginPath(); c.moveTo(x - 18 * dir, y - 18); c.lineTo(x + 18 * dir, y - 8); c.lineTo(x + 18 * dir, y + 8); c.lineTo(x - 18 * dir, y + 18); c.stroke(); lab(k, 0, 44); };
    const hx = (k) => { const [x, y] = ND[k]; circ(x, y, 28); c.beginPath(); c.moveTo(x - 28, y); for (let i = 0; i < 6; i++) c.lineTo(x - 20 + i * 8, y + (i % 2 ? 10 : -10)); c.lineTo(x + 28, y); c.stroke(); lab(k, 0, 44); };
    comp("k1", 1); comp("k2", -1); hx("e1"); hx("e2"); hx("e3");
    { const [x, y] = ND.r1; rr(c, x - 34, y - 55, 68, 110, 30); c.fill(); c.stroke(); c.save(); c.beginPath(); rr(c, x - 34, y - 30, 68, 60, 4); c.clip(); for (let i = -8; i < 8; i++) { c.beginPath(); c.moveTo(x - 40 + i * 10, y + 30); c.lineTo(x + i * 10, y - 30); c.stroke(); } c.restore(); lab("r1", 64, 0); }
    { const [x, y] = ND.v1; rr(c, x - 22, y - 65, 44, 130, 20); c.fill(); c.stroke(); c.strokeStyle = "#38bdf8"; c.beginPath(); c.moveTo(x - 20, y + 30); c.lineTo(x + 20, y + 30); c.stroke(); c.strokeStyle = "#0f172a"; lab("v1", -44, -50); }
    { const [x, y] = ND.tk; circ(x, y, 26); lab("tk", 0, 42); } { const [x, y] = ND.m1; c.fillStyle = "#0f172a"; c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fill(); c.fillStyle = "#fff"; lab("m1", 0, 26); }
    { const [x, y] = ND.fl; c.beginPath(); c.moveTo(x - 14, y + 18); c.lineTo(x, y - 18); c.lineTo(x + 14, y + 18); c.closePath(); c.fill(); c.stroke(); lab("fl", -44, 0); }
    const valve = (x, y, vert, tag) => { c.fillStyle = "#fff"; c.beginPath(); if (vert) { c.moveTo(x - 9, y - 9); c.lineTo(x + 9, y - 9); c.lineTo(x - 9, y + 9); c.lineTo(x + 9, y + 9); } else { c.moveTo(x - 9, y - 9); c.lineTo(x - 9, y + 9); c.lineTo(x + 9, y - 9); c.lineTo(x + 9, y + 9); } c.closePath(); c.fill(); c.stroke(); txt(c, tag, x + (vert ? 14 : 0), y + (vert ? 0 : 22), { a: vert ? "left" : "center", f: F(16, 600), c: "#334155" }); };
    valve(300, 230, true, "TV-101"); valve(850, 500, false, "LV-101"); valve(930, 150, true, "FV-102");
    const bub = (x, y, t1, t2) => { c.fillStyle = "#fff"; c.strokeStyle = "#2563eb"; c.strokeRect(x - 24, y - 24, 48, 48); c.beginPath(); c.arc(x, y, 22, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.moveTo(x - 22, y); c.lineTo(x + 22, y); c.stroke(); txt(c, t1, x, y - 10, { a: "center", f: F(16), c: "#1e3a8a" }); txt(c, t2, x, y + 11, { a: "center", f: F(16, 600), c: "#1e3a8a" }); c.strokeStyle = "#0f172a"; };
    bub(494, 74, "TIC", "101"); bub(884, 306, "LIC", "101"); bub(968, 404, "AIC", "101"); bub(262, 404, "PIC", "101");
    const sol = S.sol; if (sol) { const tag = (x, y, n, v) => { c.fillStyle = "#fef9c3"; c.strokeStyle = "#a16207"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y - 13); c.lineTo(x + 13, y); c.lineTo(x, y + 13); c.lineTo(x - 13, y); c.closePath(); c.fill(); c.stroke(); txt(c, n, x, y + 1, { a: "center", f: F(16), c: "#713f12" }); if (v) txt(c, v, x + 18, y, { f: F(16, 600), c: "#713f12" }); };
      const sm = (v) => nf(v.reduce((a, b) => a + b, 0), 0); tag(160, 420, "1", sm(sol.st.F1)); tag(420, 100, "3", nf(sol.T3, 0) + " °C"); tag(580, 270, "4", nf(sol.T4, 0) + " °C"); tag(870, 520, "7", nf(sol.st.S7, 0)); tag(905, 130, "9", sm(sol.st.S9)); tag(420, 520, "10", sm(sol.st.S10)); c.lineWidth = 2.4; }
    txt(c, "— процесс   - - дохио (ISA-5.1)   ◇ урсгалын №, кмоль/ц", 20, H - 22, { f: F(16, 600), c: "#475569" });
  }
  function paint() { dirty = false; const ok = CN.filter((c) => c.k === "p").every((c) => S.cn[c.id]); for (const k in pm) pm[k].visible = !!S.cn[k]; fd.set(S.sol && ok ? 1.6 : 0); flame.visible = !!S.sol; scr.scr.set(drawPID); }
  function setChart() { const cv = P.cv; if (cv !== "en") X.bars(null);
    if (cv === "conv") { const s = S.sol; X.chartCfg({ x: "Давталт k", y: "lg(харьцангуй алдаа)", type: "line", xr: null, yr: null, lines: [{ y: -10, n: "1e−10", c: "#64748b" }], series: [{ n: "Шууд орлуулалт", c: "#dc2626" }, { n: "Вегштейн (q ∈ [−20; 0])", c: "#2563eb" }] }); X.plotSet(0, s ? s.ss.err : []); X.plotSet(1, s ? s.wg.err : []); }
    else if (cv === "sw") { if (!S.sweep) sweep(); X.chartCfg({ x: "Purge, % (урсгал 8-аас)", y: "%", type: "line", xr: null, yr: null, lines: [], series: [{ n: "Рециклийн инерт y_I, %", c: "#7c3aed" }, { n: "Нийт N₂ → NH₃ хувиргалт, %", c: "#16a34a" }] }); X.plotSet(0, S.sweep.map((p) => [p[0], p[1]])); X.plotSet(1, S.sweep.map((p) => [p[0], p[2]])); }
    else { const s = S.sol; X.chartCfg({ x: "Тоног төхөөрөмж", y: "Чадал, кВт", type: "line", xr: null, yr: null, lines: [] }); X.bars(s ? [["FEHE", +nf(s.Qx, 0), "#f59e0b"], ["E-102", +nf(s.Qc1, 0), "#38bdf8"], ["E-103", +nf(s.Qc2, 0), "#0ea5e9"], ["K-101", +nf(s.Wk1, 0), "#7c3aed"], ["K-102", +nf(s.Wk2, 0), "#a78bfa"], ["Хөргөлтийн компр.", +nf(s.Wch, 0), "#64748b"]] : []); }
  }
  function report(rows) { const s = S.sol, st = s.st, row = (n, v, T) => X.row([n, +nf(v[0], 2), +nf(v[1], 2), +nf(v[2], 2), +nf(v[3], 2), +nf(v.reduce((a, b) => a + b, 0), 1), T]);
    if (rows) { row("1 Нэмэлт хий", st.F1, "40"); row("2 Холилдсон тэжээл", st.S2, "40"); row("4 Конверторын гаралт", st.S4, nf(s.T4, 0)); X.row(["7 Шингэн NH₃", 0, 0, +nf(st.S7, 2), 0, +nf(st.S7, 1), nf(+P.Ts, 0)]); row("9 Purge", st.S9, nf(+P.Ts, 0)); row("10 Рецикл", st.S10, "40"); }
    const nR = st.S10.reduce((a, b) => a + b, 0), Xo = st.S7 / 2 / st.F1[0], lossH = (st.S9[1] + 1.5 * st.S9[2]) / st.F1[1];
    X.result(`<b>Tear (урсгал 10):</b> шууд орлуулалт ${s.ss.it} давталт${s.ss.it >= 400 ? " (нийлээгүй!)" : ""}, Вегштейн ${s.wg.it} давталт. ${s.note ? s.note + ". " : ""}Рецикл/нэмэлт = <b>${nf(nR / st.F1.reduce((a, b) => a + b, 0), 2)}</b>, рециклийн инерт ${nf(st.S10[3] / nR * 100, 2)} %, нэг дамжилтын хувиргалт ${P.X} %, <b>нийт хувиргалт ${nf(Xo * 100, 1)} %</b>, purge-ээр H₂ алдагдал ${nf(lossH * 100, 2)} %. ` +
      `<b>Энерги:</b> ΔT<sub>ад</sub> = ${nf(s.dTad, 0)} K, конвертор ${nf(s.T3, 0)} → ${nf(s.T4, 0)} °C${s.hot ? " — <b>FEHE-ийн эерэг эргэх холбоо хэт халаана, байпасыг нэм!</b>" : s.T3 < 350 ? " — <b>оролт 350 °C-аас хүйтэн: Fe катализатор асахгүй, байпасыг багасга</b>" : ""}; тэнцвэрийн T (гаралтын найрлагад) ${nf(s.Teq, 0)} °C → ${s.Teq > s.T4 ? "тэнцвэрт ойртох зай " + nf(s.Teq - s.T4, 0) + " K" : "<b>тэнцвэрээс давсан — X-ийг бууруул</b>"}; FEHE ${nf(s.Qx, 0)} кВт, хөргөлт ${nf(s.Qc1 + s.Qc2, 0)} кВт, компрессорууд ${nf(s.Wk1 + s.Wk2 + s.Wch, 0)} кВт → <b>${nf(s.kWh, 0)} кВт·ц/т NH₃</b> (зөвхөн контур).`); }

  const I = {
    title: "Химийн процессын PFD ба P&ID: аммиакийн синтезийн контур — ISA-5.1 холболт, чөлөөний зэрэг, рецикл–purge–байпасын баланс",
    goal: "NH₃ синтезийн контурын <b>P&ID</b>-г ISA-5.1 тэмдэглэгээгээр гүйцээж (процессын ба дохионы шугам, TIC/LIC/AIC/PIC хүрээ); материалын балансын <b>чөлөөний зэргийг</b> (хувьсагч − тэгшитгэл − өгөгдөл) нэгж бүр ба процессоор тоолж дутуу/илүү тодорхойлолтыг олох; рециклийг <b>tear</b> урсгалаар таслан шууд орлуулалт ба <b>Вегштейн</b>-ий аргаар бодож нийлэлтийг харьцуулах; purge-ийн хэмжээ инерт хуримтлал ба нийт хувиргалтад, FEHE-ийн <b>байпас</b> конверторын температурт хэрхэн нөлөөлөхийг энергийн балансаар тооцох.",
    kit: ["P&ID дэлгэц (ISA-5.1, ISO 10628)", "Контурын 3D загвар: K-101/K-102, E-101 FEHE, R-101, E-102/E-103, V-101", "TIC-101 (байпас), LIC-101, AIC-101 (purge), PIC-101", "Урсгалын хүснэгт, давталтын нийлэлтийн график"],
    theory: "<p><b>P&ID:</b> тоног төхөөрөмж (ISO 10628), шугамын төрөл (процесс — тасралтгүй, цахилгаан дохио — тасархай), багажийн бөмбөлөг (ISA-5.1: эхний үсэг — хэмжих хэмжигдэхүүн T, L, A, P, F; дараагийнх — үүрэг I, C, T, V; дөрвөлжин доторх тойрог — DCS-ийн дэлгэц).</p>" +
      "<p><b>Чөлөөний зэрэг:</b> DOF = N<sub>хувьсагч</sub> − N<sub>тэгшитгэл</sub> − N<sub>өгөгдөл</sub>. Холигч, конвертор, сепараторт бүрэлдэхүүн бүрийн баланс (4), салаалагчид нэмэлт (n − 1)(m − 1) = 3 найрлагын хязгаарлалт. DOF = 0 — бодогдоно; &gt; 0 — дутуу; &lt; 0 — илүү (зөрчилтэй) тодорхойлолт. «Design spec» (рециклийн инерт y<sub>I</sub>) нь purge-ийг дотоод давталтаар олно.</p>" +
      "<p><b>Рецикл:</b> tear урсгал x = g(x). Шууд орлуулалт x<sub>k+1</sub> = g(x<sub>k</sub>) — инертийн хувьд λ ≈ 1 − purge тул удаан. Вегштейн: s = Δg/Δx, q = s/(s − 1) ∈ [−20; 0], x<sub>k+1</sub> = qx<sub>k</sub> + (1 − q)g(x<sub>k</sub>). Сепаратор: y<sub>NH₃</sub> = P°(T)/P (Антуан, NIST). Конвертор: ξ = X·N₂, ΔH = −92.4 кЖ/моль N₂; тэнцвэр — Гиллеспи–Битти K<sub>p</sub>(T).</p>" +
      "<p><b>Энерги:</b> FEHE ε-NTU, байпас b: T₃ = T₂ + rΔT<sub>ад</sub>/(1 − r), r = εC<sub>min</sub>/C₂ — r → 1 үед автотермийн эерэг эргэх холбоо тогтворгүй болно (TIC-101 байпасаар хянана). Компрессор — политроп (k = 1.4, η = 0.75). Параметрүүд — сургалтын утга.</p>",
    safety: "Синтезийн контур 200 бар, H₂ — устөрөгчийн хэврэгшил (API 941 Нельсоны муруй), NH₃ — хортой (IDLH 300 ppm). Purge хий шатамхай — факел руу. P&ID-ийн өөрчлөлтийг MOC (Management of Change) журмаар, HAZOP-оор баталгаажуулна.",
    steps: ["P&ID-ийн 12 холболтыг (8 процесс, 4 дохио) зөв гүйцээнэ", "Өгөгдлийг сонгож DOF хүснэгтийг тооцно (DOF = 0 болгоно)", "Балансыг шууд орлуулалт ба Вегштейнээр бодож нийлэлтийг харьцуулна", "Purge-ийн хэмжээгээр инерт ба нийт хувиргалтыг судална", "Байпас, FEHE-ийн ε-ээр конверторын T ба энергийн зарцуулалтыг үнэлнэ"],
    params: [
      { k: "exp", n: "Дасгал", opts: [["pid", "P&ID холболт"], ["dof", "Чөлөөний зэрэг"], ["bal", "Баланс ба нийлэлт"]], v: "pid" },
      { k: "src", n: "Эх (гаралт / мэдрэгч)", opts: CN.map((c) => [c.id, c.src]), v: "c1" },
      { k: "dst", n: "Хүрэх цэг", opts: DST.map((d, i) => ["d" + i, d]), v: "d0" },
      { k: "d_f", n: "Өгөгдөл: нэмэлт хийн найрлага (H₂:N₂ = 3, инерт)", bool: true, v: true },
      { k: "d_x", n: "Өгөгдөл: нэг дамжилтын X", bool: true, v: true },
      { k: "d_t", n: "Өгөгдөл: сепараторын T (y_NH₃)", bool: true, v: true },
      { k: "ps", n: "Салаалагчийн өгөгдөл", opts: [["purge", "Purge-ийн хувь"], ["inert", "Рециклийн инерт y_I (design spec)"], ["both", "Хоёулаа (илүү)"], ["none", "Аль нь ч биш (дутуу)"]], v: "purge" },
      { k: "bs", n: "Суурь", opts: [["F0", "Нэмэлт хий F₀"], ["prod", "NH₃-ийн бүтээмж"]], v: "F0" },
      { k: "F0", n: "Нэмэлт хий F₀", u: "кмоль/ц", min: 200, max: 3000, step: 50, v: 1000 },
      { k: "Pn", n: "NH₃-ийн бүтээмж", u: "кмоль/ц", min: 100, max: 3000, step: 50, v: 900 },
      { k: "xi", n: "Нэмэлт хийн инерт (Ar + CH₄)", u: "%", min: 0.1, max: 2, step: 0.1, v: 0.8 },
      { k: "X", n: "Нэг дамжилтын N₂ хувиргалт", u: "%", min: 8, max: 35, step: 1, v: 18 },
      { k: "Ts", n: "Сепараторын T", u: "°C", min: -25, max: 30, step: 1, v: -10 },
      { k: "pg", n: "Purge", u: "%", min: 0.2, max: 10, step: 0.1, v: 2 },
      { k: "yi", n: "Рециклийн инерт y_I (spec)", u: "%", min: 4, max: 25, step: 0.5, v: 12 },
      { k: "bp", n: "FEHE-ийн байпас (TV-101)", u: "%", min: 0, max: 40, step: 0.5, v: 11 },
      { k: "cv", n: "График", opts: [["conv", "Tear-ийн нийлэлт"], ["sw", "Purge-ийн нөлөө"], ["en", "Энергийн зарцуулалт"]], v: "conv" },
    ],
    actions: [{ k: "conn", n: "Холбох", pri: true, icon: "plus" }, { k: "hint", n: "Зөвлөмж", icon: "info" }, { k: "dof", n: "DOF тоолох", icon: "board" }, { k: "solve", n: "Баланс бодох", icon: "play" }, { k: "sw", n: "Purge-ийн шинжилгээ", icon: "search" }, { k: "clr", n: "P&ID-г шинэчлэх", icon: "reset" }],
    chart: { x: "Давталт", y: "lg(алдаа)", type: "line", series: [{ n: "Шууд" }, { n: "Вегштейн" }] },
    cols: ["Урсгал / нэгж", "N₂ / хувьсагч", "H₂ / тэгшитгэл", "NH₃ / өгөгдөл", "Инерт / DOF", "Нийт, кмоль/ц", "T, °C / тайлбар"],
    view: { pos: [0.2, 9.5, 11.5], target: [0, 1.6, -1.6] },
    reset() { seed = newSeed(); S.cn = {}; S.sol = null; S.sweep = null; S.dof = null; act = 0; X.result(null); setChart(); dirty = true; paint(); },
    onParam(k) {
      if (k === "exp") X.setParam("cv", P.exp === "bal" ? "conv" : P.cv);
      if (["F0", "Pn", "xi", "X", "Ts", "pg", "yi", "bp", "bs", "ps", "d_f", "d_x", "d_t"].includes(k)) { S.sweep = null; if (S.sol) { if (dofT() === 0) { run(); report(false); } else { S.sol = null; X.result(null); } } }
      if (k !== "src" && k !== "dst") setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "conn") { const c = CN.find((q) => q.id === P.src), di = DST.indexOf(c ? c.dst : ""), sel = String(P.dst);
        if (!c) return; if (S.cn[c.id]) { X.note("Энэ холболт аль хэдийн хийгдсэн"); return; }
        if ("d" + di === sel) { S.cn[c.id] = 1; X.note(`Зөв: ${c.src} → ${c.dst}`); act++; const nx = CN.find((q) => !S.cn[q.id]); if (nx) X.setParam("src", nx.id); else { X.note("P&ID бүрэн — дараагийн алхам: DOF"); X.step(1); } }
        else X.note(`Буруу: ${c.k === "s" ? "дохионы шугам нь мэдрэгчийн хянагчаас гүйцэтгэх элемент рүү очно" : "процессын урсгалын чиглэлийг PFD-ээс шалга"}`, true); }
      else if (k === "hint") { const c = CN.find((q) => !S.cn[q.id]); X.note(c ? `${c.src} → ${c.dst}` : "Бүх холболт хийгдсэн"); }
      else if (k === "dof") { const d = dofT(); X.setParam("exp", "dof"); S.dof.forEach((u) => X.row([u[0], u[1], u[2], u[3], u[4], "", u[4] === 0 ? "тодорхой" : u[4] > 0 ? "дутуу тодорхойлсон" : "илүү тодорхойлсон"]));
        X.result(`<b>DOF = ${d}</b> — ${d === 0 ? "процесс бүрэн тодорхойлогдсон, бодож болно." : d > 0 ? d + " өгөгдөл дутуу: нэмэлт хийн найрлага, X, сепараторын T, purge/y_I, суурь (F₀ эсвэл бүтээмж)-ийг шалга." : -d + " илүү өгөгдөл — хоорондоо зөрчилдөх эрсдэлтэй (жишээ нь purge ба y_I хоёуланг нь өгөх)."} Нэгжийн DOF &gt; 0 байж болно — рециклээр холбогдсон тул процессын DOF-оор шийднэ.`); X.step(1); }
      else if (k === "solve") { const d = dofT(); if (d !== 0) { X.note(`DOF = ${d} — эхлээд өгөгдлийг засна`, true); return; } run(); report(true); X.setParam("exp", "bal"); if (P.cv === "sw") X.setParam("cv", "conv"); X.step(2); setChart(); }
      else if (k === "sw") { sweep(); X.setParam("cv", "sw"); setChart(); const a = S.sweep; X.note(`Purge ${nf(a[0][0], 2)} → ${nf(a[a.length - 1][0], 1)} %: инерт ${nf(a[0][1], 1)} → ${nf(a[a.length - 1][1], 1)} %, нийт хувиргалт ${nf(a[0][2], 1)} → ${nf(a[a.length - 1][2], 1)} %`); X.step(3); }
      else if (k === "clr") { S.cn = {}; S.sol = null; X.setParam("src", "c1"); X.result(null); setChart(); }
      dirty = true;
    },
    tick(dt) { if (g10(fin(dt)) && dirty) paint(); },
    read() { const s = S.sol, d = S.dof ? S.dof[S.dof.length - 1][4] : null; return [["P&ID холболт", `${CN.filter((c) => S.cn[c.id]).length} / ${CN.length}`], ["DOF (процесс)", d == null ? "—" : String(d)], ["Нийлэлт: шууд / Вегштейн", s ? `${s.ss.it} / ${s.wg.it}` : "—", "давталт"], ["NH₃ бүтээмж", s ? nf(s.st.S7 * 17.03 / 1000 * 24, 0) : "—", "т/хоног"], ["Конвертор T₃ → T₄", s ? `${nf(s.T3, 0)} → ${nf(s.T4, 0)}` : "—", "°C"], ["Контурын энерги", s ? nf(s.kWh, 0) : "—", "кВт·ц/т"]]; },
    busy: () => false,
    snap: () => ({ seed, cn: Object.keys(S.cn), solved: !!S.sol }),
    load(s) { if (!s) return; seed = (+s.seed >>> 0) || seed; S.cn = {}; if (Array.isArray(s.cn)) s.cn.slice(0, CN.length).forEach((id) => { if (typeof id === "string" && CN.some((c) => c.id === id)) S.cn[id] = 1; });
      S.sol = null; if (s.solved && dofT() === 0) run(); setChart(); dirty = true; },
  };
  return I;
};

/* ======================= safety — LPG хадгалалт + реакторын хэсэг: HAZOP → LOPA, PSV (API 521/520/526), хийн мэдрэгчийн хамралт, шаталт/BLEVE ======================= */
M.safety = (X) => {
  const P = X.p;
  // HAZOP-ийн мэдлэгийн сан: зангилаа.хазайлт → [шалтгаан, үр дагавар, одоо байгаа хамгаалалт, S (1–5), IEF 1/жил, хамаарах IPL (b — BPCS дохиолол, s — SIF, p — PSV, d — далан), BPCS нь шалтгаан эсэх]
  const NODE = { n1: "V-301 LPG-ийн булет (цистернээс ачих)", n2: "P-301 насос + R-301 рүү шугам", n3: "R-301 реакторын хөргөлт" };
  const DEV = { lm: "Түвшин — ИХ", pm: "Даралт — ИХ", tm: "Температур — ИХ", fn: "Урсгал — ҮГҮЙ", fl: "Урсгал — БАГА", fm: "Урсгал — ИХ", fr: "Урсгал — БУЦАХ", ot: "Бусад (бохирдол)" };
  const HZ = {
    "n1.lm": ["Ачилтын үед LT-301 гацах, оператор анзаараагүй", "Хэт дүүргэлт → PSV-ээр шингэн LPG гарах, үүл → VCE / гал", "LAH-301 (BPCS), оператор", 5, 0.1, "bsd", false],
    "n1.pm": ["Булетын доор асгаралтын гал (pool fire)", "Даралт ↑, ханын хэт халалт → BLEVE", "PSV-301, усан шүршигч", 5, 0.01, "pd", false],
    "n1.tm": ["Зуны нарны халаалт (40 °C)", "Уурын даралт 13 бар хүртэл ↑ (зураг төслийн дотор)", "Цагаан будаг, PSV-301", 2, 1, "p", false],
    "n1.fr": ["P-301 зогсоход R-301-ээс буцах урсгал", "Реакторын бүтээгдэхүүн булетад орж бохирдох", "Буцалтгүй хавхлага (NRV)", 2, 0.1, "b", false],
    "n2.fn": ["XV-302 хаалттай үед P-301 асах (deadhead)", "Насос хэт халж тамгалагч эвдрэх → LPG алдагдал, гал", "Хамгийн бага урсгалын шугам, FSL-302", 4, 0.1, "bsd", false],
    "n2.fm": ["FV-302 бүрэн нээлттэй гацах (BPCS-ийн эвдрэл)", "R-301-д тэжээл хэт их → температур ↑", "TAH-301", 3, 0.1, "bs", true],
    "n2.pm": ["Доод талын хавхлага хаагдах, нарны халаалт (блоклогдсон шугам)", "Хоолойн дулааны тэлэлт → фланц алдагдах", "Дулааны PSV (TRV)", 4, 0.1, "p", false],
    "n2.ot": ["Ус / хүхрийн нэгдэлтэй LPG ирэх", "Катализатор хордох, ус хөлдөж хавхлага гацах", "Лабораторийн шинжилгээ", 2, 0.1, "b", false],
    "n3.fl": ["Хөргөх усны насос зогсох", "Хөргөлт буурч runaway → даралт ↑, реактор хагарах", "TAH-301, оператор", 5, 0.2, "bsp", false],
    "n3.tm": ["TIC-301 (BPCS) эвдрэх — хөргөх хавхлага хаагдах", "Runaway → даралт ↑", "TAH-301 (мөн BPCS)", 5, 0.1, "bsp", true],
    "n3.pm": ["Гаралтын хавхлага хаагдах + урвал үргэлжлэх", "Реакторын хэт даралт, хагарал", "PIC-301, PSV-302", 5, 0.05, "bsp", false],
  };
  const IPL = { b: ["BPCS дохиолол + операторын хариу", 0.1], p: ["PSV (механик)", 0.01], d: ["Далан / дренаж (асгаралтыг хязгаарлах)", 0.01] };
  const ORF = [["D", 71], ["E", 126], ["F", 198], ["G", 325], ["H", 506], ["J", 830], ["K", 1186], ["L", 1841], ["M", 2323], ["N", 2800], ["P", 4116], ["Q", 7129], ["R", 10323], ["T", 16774]];
  // хийн мэдрэгч: алдагдлын эх үүсвэр (м, давтамж 1/жил, үүлний урт L м — 20 %LEL-ийн хүрээ, урьдчилан тооцсон), салхины сарнай (Улаанбаатар, баруун хойд зонхилно)
  const SRC = [[-11, 1.5, 3e-3, 15, "Ачилтын гар (цистерн)"], [-9, -2, 1e-3, 8, "V-301 зүүн фланц"], [9, -2, 1e-3, 8, "V-301 баруун фланц"], [11, 3, 2e-3, 12, "P-301 тамгалагч"], [14, 5, 8e-4, 9, "FV-302 хавхлага"], [16, -4, 5e-4, 10, "R-301 оролтын фланц"], [0, -3.5, 6e-4, 10, "PSV-301 гаралт"], [6, 6, 7e-4, 9, "Дээж авах цэг"]];
  const WIND = [[0, 0.12], [45, 0.06], [90, 0.05], [135, 0.07], [180, 0.08], [225, 0.1], [270, 0.2], [315, 0.32]];
  const SLOT = [[-13, 4], [-13, -4], [-8, 5], [-4, 5], [0, 5], [4, 5], [-8, -6], [-4, -6], [0, -6], [4, -6], [9, 6], [13, 1], [15, 7], [12, -6], [18, -1], [18, -7]];
  const S = { hz: [], det: new Array(SLOT.length).fill(false), cov: null, curve: null, psv: null, lopa: null, fire: null };
  let seed = 1, dirty = true, ft = 0; const g10 = gate(10), SC = 0.4;
  const hzKey = () => `${P.node}.${P.dev}`, hzD = () => (has(HZ, hzKey()) ? HZ[hzKey()] : null);
  /* ---- LOPA ---- */
  function lopa() { const h = hzD(); if (!h || h[3] < 4) return null; const st = [["IEF (эхлэл)", h[4], ""]]; let f = h[4]; const off = [];
    const use = (k, on) => { if (!on) return; if (!h[5].includes(k) || (k === "b" && h[6])) { off.push(IPL[k][0] + (k === "b" && h[6] ? " — шалтгаан нь BPCS тул хараат" : " — энэ сценарт IPL биш")); return; } f *= IPL[k][1]; st.push([IPL[k][0], f, IPL[k][1]]); };
    use("b", P.ib); use("p", P.ip); use("d", P.id); const pig = h[1].includes("LPG") || h[1].includes("гал") ? 0.3 : 1; f *= pig * 0.5; st.push([`Нөхцөлт: гал авалцах ${pig} × хүн байх 0.5`, f, pig * 0.5]);
    const fb = f, sil = +P.sil; if (sil > 0) { if (h[5].includes("s")) { f *= Math.pow(10, -sil); st.push([`SIF SIL ${sil}`, f, Math.pow(10, -sil)]); } else off.push("SIF — энэ сценарт хамаарахгүй"); }
    const tm = +P.tmel, rrf = fb / tm, req = rrf <= 1 ? 0 : Math.ceil(Math.log10(rrf) - 1e-9); return { st, f, ok: f <= tm, rrf, req, off, tm }; }
  /* ---- PSV: API 521 галын тохиолдол + API 520-I хийн томьёо (SI) ---- */
  const TC = 369.8, PC = 42.48, OM = 0.152, MW = 44.1;
  const lkP = (Tr) => Math.exp(5.92714 - 6.09648 / Tr - 1.28862 * Math.log(Tr) + 0.169347 * Tr ** 6 + OM * (15.2518 - 15.6875 / Tr - 13.4721 * Math.log(Tr) + 0.43577 * Tr ** 6));
  function psv() { const D = 3.2, Lv = 20, f = +P.lv / 100, h = f * D, phi = 2 * Math.acos(clamp(1 - 2 * h / D, -1, 1)), Aw = D / 2 * phi * Lv + 2 * 1.09 * D * D * f;
    const F = +P.fe, Q = (P.dr ? 43.2 : 70.9) * F * Math.pow(Aw, 0.82), P1 = 1.21 * +P.ps + 1.013; let lo = 0.5, hi = 0.999; for (let i = 0; i < 60; i++) { const m = 0.5 * (lo + hi); if (lkP(m) * PC < P1) lo = m; else hi = m; }
    const Tr = 0.5 * (lo + hi), T1 = Tr * TC, lam = 425 * Math.pow(Math.max(0.01, (TC - T1) / (TC - 231.1)), 0.38), W = Q / lam * 3600, Pr = P1 / PC, Z = clamp(1 + (0.083 - 0.422 / Tr ** 1.6 + OM * (0.139 - 0.172 / Tr ** 4.2)) * Pr / Tr, 0.3, 1);
    const k = 1.13, C = 0.03948 * Math.sqrt(k * Math.pow(2 / (k + 1), (k + 1) / (k - 1))), A = W / (C * 0.975 * P1 * 100 * 1 * 1) * Math.sqrt(T1 * Z / MW), o = ORF.find((r) => r[1] >= A) || null;
    return { Aw, Q, P1, T1, lam, W, Z, A, o, Wr: o ? W * o[1] / A : NaN, mass: f * Math.PI * D * D / 4 * Lv * 500 }; }
  /* ---- мэдрэгчийн сценарийн ба газар зүйн хамралт ---- */
  function cover(det) { const k = String(P.vot) === "2" ? 2 : 1; let num = 0, den = 0;
    for (const s of SRC) for (const [wd, pw] of WIND) { const a = (wd + 180) * Math.PI / 180, ux = Math.sin(a), uz = -Math.cos(a), L = s[3]; let n = 0;
      for (let i = 0; i < SLOT.length; i++) if (det[i]) { const dx = SLOT[i][0] - (s[0] + ux * L * 0.45), dz = SLOT[i][1] - (s[1] + uz * L * 0.45), al = dx * ux + dz * uz, cr = -dx * uz + dz * ux; if ((al / (0.55 * L)) ** 2 + (cr / (0.25 * L + 1.5)) ** 2 <= 1) n++; }
      den += s[2] * pw; if (n >= k) num += s[2] * pw; }
    let gc = 0, gn = 0; for (let x = -16; x <= 18; x += 1) for (let z = -8; z <= 8; z += 1) { gn++; let n = 0; for (let i = 0; i < SLOT.length; i++) if (det[i] && Math.hypot(SLOT[i][0] - x, SLOT[i][1] - z) <= 5) n++; if (n >= k) gc++; }
    return { sc: num / den, gc: gc / gn, n: det.filter(Boolean).length }; }
  function greedy() { const d = new Array(SLOT.length).fill(false), cur = [[0, 0]]; for (let m = 1; m <= +P.nd; m++) { let bi = -1, bv = -1; for (let i = 0; i < SLOT.length; i++) if (!d[i]) { d[i] = true; const c = cover(d), v = c.sc + c.gc * 1e-3; d[i] = false; if (v > bv) { bv = v; bi = i; } } if (bi < 0) break; d[bi] = true; cur.push([m, cover(d).sc * 100]); } return { d, cur }; }
  /* ---- шаталтын цацраг: усан сангийн гал (цэгэн эх үүсвэр) ба BLEVE-ийн галт бөмбөлөг (хатуу дөл, Эйзенбергийн пробит) ---- */
  const tau = (x) => clamp(2.02 * Math.pow(Math.max(1, +P.rh / 100 * 3169 * x), -0.09), 0.3, 1);
  function fire() { const A = +P.ab, Dp = Math.sqrt(4 * A / Math.PI), mb = 0.099, Hc = 46.3e3, Qp = mb * A * Hc * 0.25, qP = (r) => tau(r) * Qp / (4 * Math.PI * r * r);
    const ps = psv(), M = Math.max(100, ps.mass), Df = 5.8 * Math.cbrt(M), tf = M < 3e4 ? 0.45 * Math.cbrt(M) : 2.6 * Math.pow(M, 1 / 6), Hf = 0.75 * Df, qB = (r) => { const x = Math.hypot(r, Hf); return tau(x - Df / 2) * 350 * (Df / 2) ** 2 / (x * x); };
    const dist = (fn, q) => { let lo = 1, hi = 5000; if (fn(lo) < q) return 0; for (let i = 0; i < 60; i++) { const m = Math.sqrt(lo * hi); if (fn(m) > q) lo = m; else hi = m; } return lo; };
    const pro = (Y) => dist((r) => -14.9 + 2.56 * Math.log(tf * Math.pow(qB(r) * 1000, 4 / 3) / 1e4), Y), th = [37.5, 12.5, 4];
    return { Dp, Qp, Df, tf, Hf, M, pool: th.map((q) => dist(qP, q)), bl: th.map((q) => dist(qB, q)), p1: pro(2.67), p50: pro(5), qP, qB }; }

  /* ---- 3D (1 м = 0.4 дм): V-301 булет, далан, P-301, R-301, PSV + факел, мэдрэгчийн байрлал, гал/BLEVE, цацрагийн бүс ---- */
  const W3 = (x, z) => [x * SC, z * SC];
  X.add(X.box(16, 0.06, 7.4, "#3f4651", { r: 0.9 }), 0, 0, 0);
  const bul = hvessel(X, 0.64, 8, "#f1f5f9"); X.add(bul.g, 0, 0.9, -0.8); X.tag(bul.g, "V-301 — LPG (пропан) булет Ø3.2 × 20 м, 17.2 барг");
  for (const [w, d, x, z] of [[10.4, 0.12, 0, -3.2], [10.4, 0.12, 0, 1.6], [0.12, 4.8, -5.2, -0.8], [0.12, 4.8, 5.2, -0.8]]) X.add(X.box(w, 0.35, d, "#9ca3af", { r: 0.9 }), x, 0, z);
  const psvM = X.cyl(0.08, 0.1, 0.35, "#dc2626", { m: 0.4 }); X.add(psvM, 0, 1.55, -0.8); X.tag(psvM, "PSV-301 — API 526 орифис");
  pipe(X, [[0, 1.9, -0.8], [0, 2.3, -0.8], [-6.4, 2.3, -0.8], [-6.4, 2.3, -2.6]], 0.05, "#64748b", { tag: "Хаягдлын шугам → факел" }); X.add(X.cyl(0.12, 0.16, 5.2, "#475569", { m: 0.5 }), -6.4, 0, -2.6);
  const pm = pump(X, "#0f766e"); X.add(pm.g, 4.4, 0.06, 1.2); X.tag(pm.g, "P-301 — LPG насос");
  const rx = vvessel(X, 0.5, 1.6, "#cbd5e1", { legs: 0.5 }); X.add(rx.g, 6.4, 0.06, -1.6); X.tag(rx.g, "R-301 — экзотерм реактор");
  pipe(X, [[3.2, 0.9, -0.8], [3.8, 0.4, -0.8], [3.8, 0.4, 1.2], [3.9, 0.4, 1.2]], 0.05, "#94a3b8"); pipe(X, [[4.95, 0.6, 1.2], [5.6, 0.6, 1.2], [5.6, 2.6, 1.2], [6.4, 2.6, 1.2], [6.4, 2.6, -1.6], [6.4, 2.5, -1.6]], 0.05, "#94a3b8", { tag: "R-301 рүү тэжээл (FV-302)" });
  const truck = X.rbox(2.6, 0.9, 1.0, 0.2, "#e2e8f0", { r: 0.5 }); X.add(truck, -5.6, 0.25, 1.9); X.tag(truck, "LPG цистерн — ачилтын гар");
  const slotM = SLOT.map((s, i) => { const [x, z] = W3(s[0], s[1]), m = own(X, "#475569", { e: "#22c55e", ei: 0 }), o = X.cyl(0.11, 0.11, 0.55, m); X.add(o, x, 0.06, z);
    X.tag(o, `Мэдрэгчийн байрлал №${i + 1} — дарж тавих/авах`, () => { S.det[i] = !S.det[i]; S.cov = cover(S.det); if (P.exp !== "det") { X.setParam("exp", "det"); setChart(); } X.note(`№${i + 1} мэдрэгч ${S.det[i] ? "тавигдлаа" : "авагдлаа"}: сценар ${nf(S.cov.sc * 100, 1)} %`); dirty = true; }); return m; });
  const flM = own(X, "#f97316", { e: "#f97316", ei: 1.6, op: 0.8 }), flame = X.cyl(0.05, 1.2, 2.4, flM, { open: true }); X.add(flame, 0, 0.06, -0.8); flame.visible = false;
  const fbM = own(X, "#fb923c", { e: "#f97316", ei: 2, op: 0.75 }), fball = X.sphere(1, fbM, { seg: 24 }); X.add(fball, 0, 3, -0.8); fball.visible = false;
  const ringM = ["#7f1d1d", "#dc2626", "#f59e0b"].map((h) => own(X, h, { op: 0.5, side: true })), rings = ringM.map((m) => { const o = new T.Mesh(new T.RingGeometry(0.96, 1, 64), m); o.rotation.x = -Math.PI / 2; o.position.set(0, 0.08, -0.8); o.visible = false; X.g.add(o); return o; });
  const layM = ["#22c55e", "#3b82f6", "#a855f7"].map((h) => own(X, h, { op: 0.12, side: true })), lays = layM.map((m, i) => { const o = X.sphere(1, m, { seg: 20 }); o.scale.set(4.6 + i * 0.6, 1.4 + i * 0.4, 1.4 + i * 0.5); o.position.set(0, 0.9, -0.8); o.visible = false; o.renderOrder = 3; X.g.add(o); return o; });
  const hmi = stand(X, 4.6, 2.6, 2.9, { px: 1024 }); X.add(hmi.g, -1.2, 0, -3.3); X.tag(hmi.g, "Аюулгүй байдлын инженерийн дэлгэц");

  function setChart() { const e = P.exp; X.bars(null);
    if (e === "lopa") { const l = S.lopa || lopa(); X.chartCfg({ x: "Хамгаалалтын давхарга", y: "Давтамж, 1/жил", type: "both", logy: true, xr: null, yr: [1e-8, 1], lines: [{ y: +P.tmel, n: "TMEL", c: "#e11d48" }], series: [{ n: "Үйл явдлын давтамж", c: "#7c3aed" }] }); X.plotSet(0, l ? l.st.map((s, i) => [i, s[1]]) : []); }
    else if (e === "det") { X.chartCfg({ x: "Мэдрэгчийн тоо (шунахай сонголт)", y: "Сценарийн хамралт, %", type: "both", logy: false, xr: null, yr: [0, 100], lines: [{ y: 85, n: "зорилт 85 %", c: "#16a34a" }], series: [{ n: String(P.vot) === "2" ? "2ooN" : "1ooN", c: "#2563eb" }] }); X.plotSet(0, S.curve || []); }
    else if (e === "fire") { const f = S.fire || fire(), xs = Array.from({ length: 60 }, (_, i) => 5 * Math.pow(1.09, i)); X.chartCfg({ x: "Зай, м", y: "q, кВт/м²", type: "line", logy: true, xr: null, yr: [0.5, 400], lines: [{ y: 37.5, n: "37.5", c: "#7f1d1d" }, { y: 12.5, n: "12.5", c: "#dc2626" }, { y: 4, n: "4", c: "#f59e0b" }], series: [{ n: "Усан сангийн гал", c: "#ea580c" }, { n: "BLEVE галт бөмбөлөг", c: "#7c3aed" }] });
      X.plotSet(0, xs.map((r) => [r, f.qP(r)])); X.plotSet(1, xs.map((r) => [r, f.qB(r)])); }
    else if (e === "psv") { const p = S.psv || psv(); X.chartCfg({ x: "API 526 орифис", y: "Талбай, мм²", type: "line", logy: false, xr: null, yr: null, lines: [{ y: p.A, n: "шаардлагатай A", c: "#e11d48" }] }); X.bars(ORF.slice(3, 13).map((o) => [o[0], o[1], p.o && o[0] === p.o[0] ? "#16a34a" : "#94a3b8"])); }
    else { X.chartCfg({ x: "Мөр", y: "S", type: "both", logy: false, xr: null, yr: [0, 5.5], lines: [], series: [{ n: "HAZOP: ноцтой байдал", c: "#dc2626" }] }); X.plotSet(0, S.hz.map((h, i) => [i + 1, h])); } }
  function paint() { dirty = false; const e = P.exp, f = S.fire;
    slotM.forEach((m, i) => { m.emissiveIntensity = S.det[i] ? 1.3 : 0; m.color.copy(X.col(S.det[i] ? "#16a34a" : "#475569")); });
    lays[0].visible = e === "lopa" && !!P.ib; lays[1].visible = e === "lopa" && +P.sil > 0; lays[2].visible = e === "lopa" && (!!P.ip || !!P.id);
    flame.visible = e === "fire" && P.fty === "pool"; fball.visible = e === "fire" && P.fty === "bleve";
    if (f) { const ds = P.fty === "pool" ? f.pool : f.bl, mx = Math.max(1, ...ds), sc = Math.min(SC, 7.6 / mx); rings.forEach((r, i) => { r.visible = e === "fire" && ds[i] > 0; r.scale.set(ds[i] * sc, ds[i] * sc, 1); }); fball.scale.setScalar(Math.min(3, f.Df / 2 * sc)); }
    else rings.forEach((r) => (r.visible = false));
    hmi.scr.set((g, W, H) => { g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H); const L = (s, y, c, sz = 21) => txt(g, s, 20, y, { f: F(sz, 600), c: c || "#e2e8f0", mw: W - 40 });
      if (e === "hz" || e === "lopa") { const h = hzD(), l = S.lopa; txt(g, e === "hz" ? "HAZOP (IEC 61882)" : "LOPA (CCPS)", 20, 28, { f: F(26), c: "#7dd3fc" }); L(`Зангилаа: ${NODE[P.node] || ""}`, 70); L(`Хазайлт: ${DEV[P.dev] || ""}`, 104);
        if (h) { L("Шалтгаан: " + h[0], 146, "#fde68a"); L("Үр дагавар: " + h[1], 180, "#fca5a5"); L("Хамгаалалт: " + h[2], 214, "#86efac"); L(`S = ${h[3]}   IEF = ${sci(h[4])} 1/жил`, 248); } else L("Энэ зангилаанд утгатай хазайлт биш", 146, "#94a3b8");
        if (e === "lopa" && l) { L(`MEF = ${sci(l.f)} 1/жил   TMEL = ${sci(l.tm)}   ${l.ok ? "ХҮЛЭЭН ЗӨВШӨӨРӨХҮЙЦ" : "ХАНГАЛТГҮЙ"}`, 300, l.ok ? "#86efac" : "#f87171", 24); L(`SIF шаардлага: RRF = ${nf(l.rrf, 0)} → SIL ${l.req}`, 340, "#fde68a"); l.off.forEach((o, i) => L("× " + o, 380 + i * 32, "#94a3b8", 18)); } }
      else if (e === "psv") { const p = S.psv || psv(); txt(g, "PSV-301: API 521 гал → API 520-I → API 526", 20, 28, { f: F(26), c: "#7dd3fc" });
        [[`Норм. талбай A_w = ${nf(p.Aw, 1)} м² (дүүргэлт ${P.lv} %)`], [`Q = ${P.dr ? 43.2 : 70.9}·F·A^0.82 = ${nf(p.Q, 0)} кВт (F = ${P.fe})`], [`P₁ = 1.21·P_set + P_atm = ${nf(p.P1, 2)} бар (абс), T₁ = ${nf(p.T1 - TK, 1)} °C`], [`λ = ${nf(p.lam, 0)} кЖ/кг → W = ${nf(p.W, 0)} кг/ц, Z = ${nf(p.Z, 3)}`], [`A = ${nf(p.A, 0)} мм² → орифис «${p.o ? p.o[0] : "T-ээс их — олон PSV"}» ${p.o ? p.o[1] + " мм²" : ""}`]].forEach((r, i) => L(r[0], 80 + i * 44, i === 4 ? "#86efac" : null, 22)); }
      else if (e === "det") { const c = S.cov || cover(S.det); txt(g, `Хийн мэдрэгч (ISA-TR84.00.07): ${c.n} ш, ${String(P.vot) === "2" ? "2ooN" : "1ooN"}`, 20, 28, { f: F(24), c: "#7dd3fc" }); txt(g, `Сценар ${nf(c.sc * 100, 1)} %   Газар зүй ${nf(c.gc * 100, 1)} %`, W - 20, 28, { a: "right", f: F(22), c: c.sc >= 0.85 ? "#86efac" : "#fbbf24" });
        const ox = 40, oz = 60, s = (W - 80) / 36, px = (x) => ox + (x + 17) * s, pz = (z) => oz + (z + 9) * s;
        for (const sr of SRC) { g.strokeStyle = "rgba(248,113,113,0.35)"; g.lineWidth = 2; for (const [wd, pw] of WIND) { const a = (wd + 180) * Math.PI / 180; g.beginPath(); g.moveTo(px(sr[0]), pz(sr[1])); g.lineTo(px(sr[0] + Math.sin(a) * sr[3]), pz(sr[1] - Math.cos(a) * sr[3])); g.globalAlpha = 0.3 + pw * 2; g.stroke(); } g.globalAlpha = 1; g.fillStyle = "#f87171"; g.beginPath(); g.arc(px(sr[0]), pz(sr[1]), 7, 0, TAU); g.fill(); }
        SLOT.forEach((p, i) => { g.fillStyle = S.det[i] ? "#22c55e" : "#334155"; g.fillRect(px(p[0]) - 8, pz(p[1]) - 8, 16, 16); txt(g, String(i + 1), px(p[0]), pz(p[1]) - 20, { a: "center", f: F(16), c: "#cbd5e1" }); if (S.det[i]) { g.strokeStyle = "rgba(34,197,94,0.5)"; g.beginPath(); g.arc(px(p[0]), pz(p[1]), 5 * s, 0, TAU); g.stroke(); } });
        txt(g, "Салхи: баруун хойд 32 % · баруун 20 % (Улаанбаатар)", 20, H - 20, { f: F(17, 600), c: "#94a3b8" }); }
      else { const ff = f || fire(), ds = P.fty === "pool" ? ff.pool : ff.bl; txt(g, P.fty === "pool" ? "Усан сангийн гал (далангийн доторх)" : "BLEVE — галт бөмбөлөг", 20, 28, { f: F(26), c: "#7dd3fc" });
        (P.fty === "pool" ? [`D = ${nf(ff.Dp, 1)} м, ṁ'' = 0.099 кг/(м²·с), Q_рад = ${nf(ff.Qp / 1000, 0)} МВт (χ = 0.25)`] : [`M = ${nf(ff.M / 1000, 1)} т, D = ${nf(ff.Df, 0)} м, t = ${nf(ff.tf, 1)} с, H = ${nf(ff.Hf, 0)} м, SEP = 350 кВт/м²`]).forEach((s, i) => L(s, 76 + i * 36));
        ["37.5 кВт/м² — тоног төхөөрөмж эвдрэх", "12.5 кВт/м² — мод асах, 1 мин-д 1 % үхэл", "4 кВт/м² — 20 с-д өвдөлт"].forEach((s, i) => L(`${s}: ${nf(ds[i], 0)} м`, 130 + i * 40, ["#f87171", "#fb923c", "#fde68a"][i]));
        if (P.fty === "bleve") L(`Пробит (Эйзенберг): 1 % үхэл ${nf(ff.p1, 0)} м, 50 % ${nf(ff.p50, 0)} м`, 260, "#c4b5fd"); }
    });
  }
  const I = {
    title: "Процессын аюулгүй байдал: HAZOP → LOPA (SIL), PSV-ийн хэмжээлэлт (API 520/521), хийн мэдрэгчийн байрлал, гал ба BLEVE-ийн аюулын зай",
    goal: "LPG-ийн булет, насос, экзотерм реакторын хэсэгт <b>HAZOP</b>-ийг зангилаа × удирдах үгээр хийж хазайлтын шалтгаан, үр дагавар, хамгаалалтыг бүртгэх; ноцтой сценарт <b>LOPA</b>-гаар бие даасан хамгаалалтын давхарга (IPL)-ыг үнэлж шаардлагатай <b>SIL</b>-ийг тодорхойлох; галын тохиолдолд <b>PSV</b>-ийг API 521 → API 520 → API 526 дарааллаар хэмжээлэх; хийн мэдрэгчийн <b>сценарийн хамралтыг</b> (ISA-TR84.00.07) байрлал, саналын логикоор оновчлох; усан сангийн гал ба <b>BLEVE</b>-ийн цацрагийн аюулын зайг тооцох.",
    kit: ["P&ID, HAZOP-ийн ажлын хуудас (IEC 61882)", "LOPA хүснэгт (CCPS), IEC 61511 SIL", "API 521 / 520-I / 526 томьёо", "16 байрлалтай хийн мэдрэгчийн загвар, салхины сарнай", "Цацрагийн загвар (CCPS, TNO Yellow Book)"],
    theory: "<p><b>HAZOP:</b> зангилаа бүрт удирдах үг (ҮГҮЙ, ИХ, БАГА, БУЦАХ, БУСАД) × параметр → хазайлт; шалтгаан, үр дагавар, хамгаалалт, ноцтой байдал S. <b>LOPA:</b> MEF = IEF × ΠPFD<sub>IPL</sub> × P<sub>гал</sub> × P<sub>хүн</sub>; IPL нь бие даасан, үр дүнтэй, аудитлагдах байх ёстой (шалтгаан нь BPCS бол BPCS дохиолол IPL болохгүй, PSV хэт дүүргэлтээс сэргийлэхгүй). RRF = MEF/TMEL → SIL 1 (10–100), 2 (100–1000), 3 (1000–10⁴).</p>" +
      "<p><b>PSV:</b> Q = 43.2·F·A<sub>w</sub><sup>0.82</sup> кВт (дренаж, гал унтраалттай; эс бөгөөс 70.9), A<sub>w</sub> — 7.6 м хүртэлх норм. талбай; P₁ = 1.21P<sub>set</sub> + P<sub>atm</sub>; W = Q/λ (λ — Ватсон, T₁ — Ли–Кеслер); A = W/(C·K<sub>d</sub>·P₁·K<sub>b</sub>·K<sub>c</sub>)·√(T₁Z/M), C = 0.03948√(k(2/(k+1))<sup>(k+1)/(k−1)</sup>), K<sub>d</sub> = 0.975 → API 526 үсэг.</p>" +
      "<p><b>Мэдрэгч:</b> сценарийн хамралт = Σf<sub>i</sub>p<sub>w</sub>[≥ k мэдрэгч үүлэнд]/Σf<sub>i</sub>p<sub>w</sub> (үүлний 20 %LEL хүрээ урьдчилан тооцсон эллипс), газар зүйн хамралт — 5 м радиус. <b>Гал:</b> усан сан — цэгэн эх үүсвэр q = τχṁ''AΔH<sub>c</sub>/(4πr²); BLEVE: D = 5.8M<sup>1/3</sup>, t = 0.45M<sup>1/3</sup>, H = 0.75D, q = τ·SEP·(D/2)²/x²; τ = 2.02(P<sub>w</sub>x)<sup>−0.09</sup>; пробит Y = −14.9 + 2.56ln(tq<sup>4/3</sup>/10⁴). Тоон утгууд — сургалтын.</p>",
    safety: "Энэ лабораторийн тооцоо нь сургалтын — бодит обьектод HAZOP/LOPA-г олон салбарын баг, PSV-г үйлдвэрлэгчийн гэрчилгээжсэн програмаар, мэдрэгчийн байрлалыг CFD/сценарийн судалгаагаар баталгаажуулна. LPG-ийн булетын гал → 10–20 мин-д BLEVE боломжтой: усан хөргөлт, хүмүүсийг 1 % пробитын зайнаас цааш нүүлгэнэ.",
    steps: ["Зангилаа ба хазайлтыг сонгож HAZOP-ийн мөрүүдийг бүртгэнэ", "Ноцтой (S ≥ 4) сценарт IPL сонгож LOPA-гаар SIL тодорхойлно", "Галын тохиолдолд PSV-ийн ачаалал, орифисийг тооцно", "Мэдрэгчийг байрлуулж сценарийн хамралтыг ≥ 85 % болгоно", "Усан сангийн гал ба BLEVE-ийн аюулын зайг харьцуулна"],
    params: [
      { k: "exp", n: "Дасгал", opts: [["hz", "HAZOP"], ["lopa", "LOPA ба SIL"], ["psv", "PSV (API 520/521)"], ["det", "Хийн мэдрэгч"], ["fire", "Гал ба BLEVE"]], v: "hz" },
      { k: "node", n: "Зангилаа", opts: Object.keys(NODE).map((k) => [k, NODE[k]]), v: "n1" },
      { k: "dev", n: "Удирдах үг × параметр", opts: Object.keys(DEV).map((k) => [k, DEV[k]]), v: "lm" },
      { k: "ib", n: "IPL: BPCS дохиолол + оператор (0.1)", bool: true, v: true },
      { k: "ip", n: "IPL: PSV (0.01)", bool: true, v: false },
      { k: "id", n: "IPL: далан / дренаж (0.01)", bool: true, v: false },
      { k: "sil", n: "SIF (SIS)", opts: [[0, "Байхгүй"], [1, "SIL 1"], [2, "SIL 2"], [3, "SIL 3"]], v: 0 },
      { k: "tmel", n: "TMEL (зорилтот давтамж)", opts: [[1e-4, "10⁻⁴ 1/жил"], [1e-5, "10⁻⁵ 1/жил"], [1e-6, "10⁻⁶ 1/жил"]], v: 1e-5 },
      { k: "ps", n: "PSV-ийн тохируулгын даралт", u: "барг", min: 10, max: 25, step: 0.1, v: 17.2 },
      { k: "fe", n: "Орчны хүчин зүйл F", opts: [[1, "Тусгаарлагчгүй (1.0)"], [0.3, "Галд тэсвэртэй тусгаарлагч (0.3)"], [0.03, "Шороонд булсан (0.03)"]], v: 1 },
      { k: "dr", n: "Дренаж + гал унтраах бий", bool: true, v: true },
      { k: "lv", n: "Булетын дүүргэлт", u: "%", min: 10, max: 95, step: 1, v: 80 },
      { k: "vot", n: "Саналын логик", opts: [["1", "1ooN (нэг мэдрэгч)"], ["2", "2ooN (хоёр мэдрэгч)"]], v: "1" },
      { k: "nd", n: "Мэдрэгчийн тоо (оновчлол)", u: "ш", min: 2, max: 12, step: 1, v: 6 },
      { k: "slot", n: "Мэдрэгчийн байрлал", opts: SLOT.map((s, i) => [i, `№${i + 1} (${s[0]}; ${s[1]} м)`]), v: 0 },
      { k: "fty", n: "Галын төрөл", opts: [["pool", "Усан сангийн гал (далан)"], ["bleve", "BLEVE (галт бөмбөлөг)"]], v: "pool" },
      { k: "ab", n: "Далангийн талбай", u: "м²", min: 50, max: 600, step: 10, v: 250 },
      { k: "rh", n: "Харьцангуй чийгшил", u: "%", min: 10, max: 90, step: 5, v: 40 },
    ],
    actions: [{ k: "rec", n: "HAZOP мөр бүртгэх", pri: true, icon: "plus" }, { k: "lopa", n: "LOPA тооцох", icon: "board" }, { k: "psv", n: "PSV хэмжээлэх", icon: "zap" }, { k: "tog", n: "Мэдрэгч тавих / авах", icon: "tag" },
      { k: "opt", n: "Шунахай оновчлол", icon: "search" }, { k: "fire", n: "Гал / BLEVE тооцох", icon: "fire" }, { k: "clr", n: "Цэвэрлэх", icon: "reset" }],
    chart: { x: "Мөр", y: "S", type: "both", series: [{ n: "HAZOP" }] },
    cols: ["Хэсэг", "Үзүүлэлт", "Шалтгаан / тайлбар", "Үр дагавар / үр дүн", "Хамгаалалт", "S · PFD", "Давтамж, 1/жил · утга"],
    view: { pos: [0.4, 10.6, 15.2], target: [0.4, 2.2, -1.2] },
    reset() { seed = newSeed(); S.hz = []; S.det.fill(false); S.cov = cover(S.det); S.curve = null; S.psv = null; S.lopa = null; S.fire = null; ft = 0; X.result(null); setChart(); dirty = true; paint(); },
    onParam(k) {
      if (["node", "dev", "ib", "ip", "id", "sil", "tmel"].includes(k)) S.lopa = lopa();
      if (["ps", "fe", "dr", "lv"].includes(k)) { S.psv = psv(); S.fire = null; } if (["ab", "rh", "lv", "fty"].includes(k)) S.fire = fire();
      if (k === "vot") { S.cov = cover(S.det); S.curve = null; }
      if (k !== "slot" && k !== "nd") setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "rec") { const h = hzD(); X.setParam("exp", "hz");
        if (!h) { X.row([NODE[P.node], DEV[P.dev], "Утгатай шалтгаан олдсонгүй", "—", "—", "—", "—"]); X.note("Энэ хазайлт уг зангилаанд утгагүй — HAZOP-д «шалтгаангүй» гэж тэмдэглэнэ"); }
        else { if (S.hz.length >= 60) S.hz.shift(); S.hz.push(h[3]); X.row([NODE[P.node], DEV[P.dev], h[0], h[1], h[2], h[3], h[4]]); if (h[3] >= 4) X.note("S ≥ 4 — LOPA хийх шаардлагатай"); } X.step(0); setChart(); }
      else if (k === "lopa") { const l = lopa(); if (!l) { X.note("LOPA-д S ≥ 4 хазайлт сонго (ж: V-301 — Түвшин ИХ, R-301 — Урсгал БАГА)", true); return; } S.lopa = l; X.setParam("exp", "lopa");
        l.st.forEach((s, i) => X.row([i ? "IPL / нөхцөл" : "LOPA", s[0], "", "", "", s[2] === "" ? "" : +s[2], +s[1].toPrecision(3)]));
        X.result(`<b>LOPA:</b> MEF = ${sci(l.f)} 1/жил, TMEL = ${sci(l.tm)} → ${l.ok ? "<b>хүлээн зөвшөөрөхүйц</b>" : "<b>хангалтгүй</b>"}. SIF-гүйгээр RRF = ${nf(l.rrf, 0)} → шаардлагатай <b>SIL ${l.req}</b>${+P.sil ? `, сонгосон SIL ${P.sil}` : ""}.${l.off.length ? " Тооцоонд ороогүй: " + l.off.join("; ") + "." : ""}`); X.step(1); setChart(); }
      else if (k === "psv") { const p = psv(); S.psv = p; X.setParam("exp", "psv");
        X.row(["PSV-301", `P_set ${P.ps} барг, F ${P.fe}, ${P.lv} %`, `A_w ${nf(p.Aw, 1)} м², Q ${nf(p.Q, 0)} кВт`, `W ${nf(p.W, 0)} кг/ц, T₁ ${nf(p.T1 - TK, 1)} °C`, p.o ? `${p.o[0]} (${p.o[1]} мм²)` : "> T", +nf(p.A, 0), p.o ? +nf(p.Wr, 0) : "—"]);
        X.result(`<b>PSV-301:</b> шаардлагатай A = ${nf(p.A, 0)} мм² → API 526 <b>${p.o ? p.o[0] + " орифис (" + p.o[1] + " мм²)" : "T-ээс их — хэд хэдэн PSV хуваа"}</b>, нэрлэсэн чадал ${p.o ? nf(p.Wr, 0) + " кг/ц" : "—"}. Оролтын шугамын даралтын алдагдал &lt; 3 % P<sub>set</sub>, гаралтын эсрэг даралт &lt; 10 % (ердийн PSV, K<sub>b</sub> = 1) байхыг шалга. F = 0.3 тусгаарлагч ачааллыг ~3 дахин бууруулна.`); X.step(2); setChart(); }
      else if (k === "tog") { const i = clamp(Math.round(+P.slot), 0, SLOT.length - 1); S.det[i] = !S.det[i]; S.cov = cover(S.det); X.setParam("exp", "det"); X.note(`№${i + 1} мэдрэгч ${S.det[i] ? "тавигдлаа" : "авагдлаа"}: сценар ${nf(S.cov.sc * 100, 1)} %`); X.step(3); }
      else if (k === "opt") { const r = greedy(); S.det = r.d; S.curve = r.cur; S.cov = cover(S.det); X.setParam("exp", "det");
        X.row(["Мэдрэгч", `${S.cov.n} ш, ${String(P.vot) === "2" ? "2ooN" : "1ooN"}`, "Байрлал: " + S.det.map((d, i) => (d ? i + 1 : 0)).filter(Boolean).join(", "), `Сценар ${nf(S.cov.sc * 100, 1)} %`, `Газар зүй ${nf(S.cov.gc * 100, 1)} %`, "", S.cov.sc >= 0.85 ? "≥ 85 % ✓" : "< 85 %"]); X.step(3); setChart(); }
      else if (k === "fire") { const f = fire(); S.fire = f; X.setParam("exp", "fire"); const ds = P.fty === "pool" ? f.pool : f.bl;
        X.row([P.fty === "pool" ? "Усан сангийн гал" : "BLEVE", P.fty === "pool" ? `${P.ab} м², D ${nf(f.Dp, 1)} м` : `${nf(f.M / 1000, 1)} т, D ${nf(f.Df, 0)} м, ${nf(f.tf, 1)} с`, `37.5 → ${nf(ds[0], 0)} м`, `12.5 → ${nf(ds[1], 0)} м`, `4 → ${nf(ds[2], 0)} м`, `RH ${P.rh} %`, P.fty === "bleve" ? `1 %: ${nf(f.p1, 0)} м` : ""]); X.step(4); setChart(); }
      else if (k === "clr") { S.hz = []; S.det.fill(false); S.cov = cover(S.det); S.curve = null; X.clearRows(); X.result(null); setChart(); }
      dirty = true;
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); if (P.exp === "fire") { ft = (ft + dt) % 1000; const t = ft; flame.scale.set(1 + 0.06 * Math.sin(t * 13), 1 + 0.1 * Math.sin(t * 9), 1 + 0.06 * Math.cos(t * 11)); flM.emissiveIntensity = 1.4 + 0.4 * Math.sin(t * 17); }
      if (g10(dt) && dirty) paint(); },
    read() { const l = S.lopa, p = S.psv, c = S.cov || { sc: 0, gc: 0, n: 0 }, f = S.fire; return [["HAZOP мөр", String(S.hz.length)], ["LOPA MEF / SIL", l ? `${sci(l.f)} / SIL ${l.req}` : "—"], ["PSV A / орифис", p ? `${nf(p.A, 0)} мм² / ${p.o ? p.o[0] : "—"}` : "—"], ["Мэдрэгч: сценар / газар", `${nf(c.sc * 100, 1)} % / ${nf(c.gc * 100, 1)} %`, `${c.n} ш`], ["12.5 кВт/м² зай", f ? nf(P.fty === "pool" ? f.pool[1] : f.bl[1], 0) : "—", "м"]]; },
    busy: () => false,
    snap: () => ({ seed, hz: S.hz.slice(-60), det: S.det.map((d) => (d ? 1 : 0)) }),
    load(s) { if (!s) return; seed = (+s.seed >>> 0) || seed; S.hz = (Array.isArray(s.hz) ? s.hz.slice(-60) : []).map((v) => Math.round(num(v, 1, 5, 1)));
      if (Array.isArray(s.det) && s.det.length === SLOT.length) s.det.forEach((d, i) => (S.det[i] = !!d)); S.cov = cover(S.det); S.lopa = lopa(); S.psv = psv(); S.fire = fire(); setChart(); dirty = true; },
  };
  return I;
};

/* ======================= twin — реактор + халаагуур + сепаратор + рецикл: «үйлдвэр» ба «ихэр» (RK4), Гаусс–Ньютон, KPI, what-if, CUSUM ======================= */
M.twin = (X) => {
  const P = X.p;
  // A → B (зорилтот), B → C (дагалдах); V л, k = a·k₀·e^(−E/RT), ΔH Ж/моль, ρc_p Ж/(л·К), UA Ж/(мин·К), C_cw — хөргөх усны дээд урсгалын дулаан багтаамж Ж/(мин·К)
  const PR = { V: 5000, cA0: 2, k10: 3.8e7, E1: 60e3, k20: 2.1e10, E2: 90e3, dH1: -60e3, dH2: -40e3, rc: 3800, UA0: 3e5, Ccw: 2.5e5, Tcw: 25, rA: 0.95, cAR: 8, ts: 20, lam: 35e3, RR: 1.5, MB: 0.1, Ttrip: 95, cap: 14 };
  const NS = 5, HS = 1, DT = 5;
  // y = [cA, cB, cC, T (°C), R (рецикл л/мин)]; p = {a, UA, cw (хөргөлтийн чадлын хувь)}; u = {F0, Tin, v (хөргөх хавхлага 0..1)}
  function fp(y, d, p, u) { const TK1 = y[3] + TK, k1 = p.a * PR.k10 * Math.exp(-PR.E1 / (RG * TK1)), k2 = p.a * PR.k20 * Math.exp(-PR.E2 / (RG * TK1)), Fin = u.F0 + y[4], D = Fin / PR.V, cAin = Fin > 0 ? (u.F0 * PR.cA0 + y[4] * PR.cAR) / Fin : 0;
    const C = u.v * PR.Ccw * p.cw, Qc = C > 1 ? C * (1 - Math.exp(-p.UA / C)) * (y[3] - PR.Tcw) : 0, r1 = k1 * Math.max(0, y[0]), r2 = k2 * Math.max(0, y[1]);
    d[0] = D * (cAin - y[0]) - r1; d[1] = -D * y[1] + r1 - r2; d[2] = -D * y[2] + r2; d[3] = D * (u.Tin - y[3]) + (-PR.dH1 * r1 - PR.dH2 * r2) / PR.rc - Qc / (PR.V * PR.rc); d[4] = (PR.rA * Fin * Math.max(0, y[0]) / PR.cAR - y[4]) / PR.ts; return Qc; }
  const qcOf = (y, p, u) => { const C = u.v * PR.Ccw * p.cw; return C > 1 ? C * (1 - Math.exp(-p.UA / C)) * (y[3] - PR.Tcw) : 0; };
  const W1 = rk4ws(NS), W2 = rk4ws(NS), W3 = rk4ws(NS), dd = new Float64Array(NS);
  const S = { y: new Float64Array(NS), z: new Float64Array(NS), t: 0, on: false, v: 0.4, ei: 0, pt: { a: 1, UA: PR.UA0, cw: 1 }, th: { a: 1, UA: PR.UA0, cw: 1 }, f: { drift: 0, stuck: null, cw: 1, pois: 0 },
    buf: [], hist: [], cus: { Tp: 0, Tm: 0, Qp: 0, Qm: 0, Bp: 0, Bm: 0 }, alarm: "", dx: "", kpi: { on: 0, tot: 0, prod: 0, spec: 0, en: 0, fed: 0 }, day: [], fits: [], down: 0, trips: 0, hid: null, wif: null, lastFit: 0, gcLast: 0, gcHold: 0 };
  const U = { F0: 50, Tin: 70, v: 0.4 };
  let seed = 1, R = rng(1), dirty = true, lastS = 0; const g10 = gate(10), g4 = gate(4);
  const step = (y, p, u, h, w) => { rk4((yy, d) => fp(yy, d, p, u), y, h, w, NS); for (let i = 0; i < NS; i++) if (!(y[i] >= 0) && i !== 3) y[i] = 0; };
  function settle(y, p, u, n) { for (let i = 0; i < n; i++) step(y, p, u, 2, W3); }
  function init() { S.y.set([0.5, 1.2, 0.1, 80, 10]); S.pt = { a: 1, UA: PR.UA0, cw: 1 }; U.F0 = +P.F0; U.Tin = +P.Tin; U.v = 0.4; for (let k = 0; k < 40; k++) { settle(S.y, S.pt, U, 30); ctl(60); } S.z.set(S.y); S.th = { a: 1, UA: PR.UA0, cw: 1 };
    S.t = 0; S.ei = 0; S.buf = []; S.hist = []; S.day = []; S.fits = []; S.down = 0; S.trips = 0; S.hid = null; S.wif = null; S.lastFit = 0; S.f = { drift: 0, stuck: null, cw: 1, pois: 0 }; S.alarm = ""; S.dx = ""; resetC(); S.kpi = { on: 0, tot: 0, prod: 0, spec: 0, en: 0, fed: 0 }; }
  const resetC = () => { for (const k in S.cus) S.cus[k] = 0; };
  // TIC-401: хурдны PI хэмжсэн T-ээр хөргөх хавхлагыг удирдана (SP 80 °C)
  function ctl(h) { const Tm = S.y[3] + S.f.drift, e = Tm - +P.sp; S.v = clamp(S.v + 0.02 * (e - S.ei) + 0.02 * e * h / 15, 0, 1); S.ei = e; U.v = S.v; }
  const meas = () => { const nT = 0.15 * R.g(), Tm = S.y[3] + S.f.drift + nT, pp = { ...S.pt, cw: S.pt.cw * S.f.cw }, Qm = qcOf(S.y, pp, U) * (1 + 0.015 * R.g()); let Bm = S.y[1] + 0.008 * R.g(); if (S.f.stuck != null) Bm = S.f.stuck; return { Tm, Qm, Bm }; };
  /* ---- нэг дээж (5 мин): үйлдвэр + ихэр + үлдэгдэл + KPI ---- */
  const UU = { F0: 0, Tin: 0, v: 0 }, PP = { a: 1, UA: 1, cw: 1 };
  function sample() { const u = { F0: S.down > 0 ? 0 : U.F0, Tin: U.Tin, v: U.v }; PP.a = S.pt.a; PP.UA = S.pt.UA; PP.cw = S.f.cw;
    const y0 = Array.from(S.y);
    for (let k = 0; k < DT / HS; k++) { UU.F0 = S.down > 0 ? 0 : U.F0; UU.Tin = U.Tin; UU.v = U.v; step(S.y, PP, UU, HS, W1); step(S.z, S.th, UU, HS, W2); if (S.down <= 0) ctl(HS); else { S.v = 1; U.v = 1; } }
    S.t += DT; const m = meas(); m.u = { ...u }; m.y0 = y0;
    // деградаци: катализатор −2 %/хоног, бохирдол (1/UA шугаман өснө), хордлого
    const dd2 = DT / 1440; S.pt.a *= Math.exp(-0.02 * dd2) * (1 - S.f.pois * DT / 120); if (S.f.pois > 0 && S.t - S.f.pt0 > 120) S.f.pois = 0; S.pt.UA = 1 / (1 / S.pt.UA + 1.2e-7 * dd2);
    if (S.f.drift > 0 || S.f.dr) S.f.drift += (S.f.dr || 0) * DT / 60;
    if (S.hid && !S.hid.on && S.t >= S.hid.t0) { S.hid.on = true; fault(S.hid.k, true); }
    const Tz = S.z[3], Qz = qcOf(S.z, S.th, U), Bz = S.z[1], eT = (m.Tm - Tz) / 0.4, eQ = (m.Qm - Qz) / Math.max(5e4, 0.04 * Qz), eB = (m.Bm - Bz) / 0.03, c = S.cus, k = 0.5, H = +P.hc;
    c.Tp = Math.max(0, c.Tp + eT - k); c.Tm = Math.max(0, c.Tm - eT - k); c.Qp = Math.max(0, c.Qp + eQ - k); c.Qm = Math.max(0, c.Qm - eQ - k); c.Bp = Math.max(0, c.Bp + eB - k); c.Bm = Math.max(0, c.Bm - eB - k);
    S.buf.push(m); if (S.buf.length > 144) S.buf.shift();
    const flat = S.buf.length >= 12 && (() => { let mu = 0, v = 0; const b = S.buf.slice(-12); for (const q of b) mu += q.Bm / 12; for (const q of b) v += (q.Bm - mu) ** 2 / 12; return v < 1e-7; })();
    const aT = c.Tp > H ? 1 : c.Tm > H ? -1 : 0, aQ = c.Qp > H ? 1 : c.Qm > H ? -1 : 0, aB = c.Bp > H ? 1 : c.Bm > H ? -1 : 0;
    S.dx = flat ? "stuck" : aT > 0 && aQ < 0 ? "cw" : aB < 0 && aT <= 0 && (aT < 0 || aQ < 0) ? "pois" : aT !== 0 && aQ === 0 && aB === 0 ? "drift" : aT || aQ || aB ? "unk" : "";
    S.alarm = S.dx ? { stuck: "AI-402 анализатор «хөлдсөн»", cw: "Хөргөлтийн чадал буурсан (процесс)", pois: "Катализаторын идэвх огцом буурсан (хордлого)", drift: "TT-401 мэдрэгчийн шилжилт", unk: "Тодорхойгүй гажиг" }[S.dx] : "";
    if (S.hid && S.hid.on && S.dx && S.hid.det == null) S.hid.det = S.t;
    // аюулгүйн зогсолт ба KPI
    if (S.down > 0) S.down -= DT; else if (S.y[3] > PR.Ttrip) { S.down = 240; S.trips++; X.note(`TRIP: T = ${nf(S.y[3], 1)} °C > ${PR.Ttrip} °C — 4 цаг зогсолт`, true); }
    const Fin = u.F0 + S.y[4], prod = S.down > 0 ? 0 : Fin * S.y[1] * PR.MB / 1000 * DT, pur = S.y[1] / Math.max(1e-9, S.y[1] + S.y[2] + (1 - PR.rA) * S.y[0]);
    const Qs = Fin * PR.rc * Math.max(0, U.Tin - (u.F0 * 20 + S.y[4] * 60) / Math.max(1e-9, Fin)), Qr = PR.lam * PR.rA * Fin * S.y[0] * (1 + PR.RR), Pel = 15e3 * 60 + 5e3 * 60 * U.v, en = (Qs + Qr + Pel) * DT / 3.6e6;
    const K = S.kpi; K.tot += DT; if (S.down <= 0) K.on += DT; K.prod += prod; if (pur >= 0.88 && S.down <= 0) K.spec += prod; K.en += en; K.fed += u.F0 * PR.cA0 * DT;
    S.hist.push([+(S.t / 60).toFixed(3), +m.Tm.toFixed(3), +Tz.toFixed(3), +m.Bm.toFixed(4), +Bz.toFixed(4), +c.Tp.toFixed(2), +c.Qm.toFixed(2), +c.Bm.toFixed(2), +(prod / DT * 1440).toFixed(3)]); if (S.hist.length > 600) S.hist.shift();
    if (S.t % 1440 === 0) { const d = kpi(); if (S.day.length >= 60) S.day.shift(); S.day.push([S.t / 1440, d.oee * 100, d.Y * 100, d.kwh]); X.row([`Хоног ${S.t / 1440}`, nf(d.A * 100, 1), nf(d.Pf * 100, 1), nf(d.Q * 100, 1), +nf(d.oee * 100, 1), +nf(d.Y * 100, 1), +nf(d.kwh, 0)]); S.kpi = { on: 0, tot: 0, prod: 0, spec: 0, en: 0, fed: 0 };
      if (P.auto) fit(true); }
  }
  // KPI: OEE = A·P·Q; Y — B-ийн гарц (A-ийн тэжээлээс), кВт·ц/т B
  function kpi() { const K = S.kpi, A = K.tot ? K.on / K.tot : 1, Pf = K.on ? (K.prod / (K.on / 1440)) / PR.cap : 0, Q = K.prod ? K.spec / K.prod : 1; return { A, Pf: Math.min(Pf, 1.2), Q, oee: A * Math.min(Pf, 1) * Q, Y: K.fed ? K.prod / PR.MB * 1000 / K.fed : 0, kwh: K.prod > 0 ? K.en / K.prod : 0 }; }
  /* ---- Гаусс–Ньютон (Левенберг): θ = [a, UA/UA₀], сүүлийн 8 цагийн цонхыг ихрээр дахин тоглуулна ---- */
  function replay(th, from) { const b = S.buf.slice(from), z = Float64Array.from(b[0].y0), p = { a: th[0], UA: th[1] * PR.UA0, cw: 1 }, r = [];
    for (const m of b) { for (let k = 0; k < DT / HS; k++) step(z, p, m.u, HS, W3); r.push((m.Tm - z[3]) / 0.2, (m.Qm - qcOf(z, p, m.u)) / Math.max(5e4, 0.02 * m.Qm), m.Bm === b[0].Bm && S.f.stuck != null ? 0 : (m.Bm - z[1]) / 0.01); } return r; }
  function fit(quiet) { if (S.buf.length < 24) { if (!quiet) X.note("Тааруулахад ≥ 2 цагийн өгөгдөл хэрэгтэй — симуляцийг ажиллуул", true); return; } const from = Math.max(0, S.buf.length - 96);
    let th = [S.th.a, S.th.UA / PR.UA0], r = replay(th, from), J2 = r.reduce((s, v) => s + v * v, 0), mu = 1e-2; const c0 = J2;
    for (let it = 0; it < 8; it++) { const J = [0, 1].map((j) => { const t2 = th.slice(), h = 1e-3 * Math.max(0.05, t2[j]); t2[j] += h; const r2 = replay(t2, from); return r2.map((v, i) => (v - r[i]) / h); });
      let a11 = 0, a12 = 0, a22 = 0, g1 = 0, g2 = 0; for (let i = 0; i < r.length; i++) { a11 += J[0][i] ** 2; a12 += J[0][i] * J[1][i]; a22 += J[1][i] ** 2; g1 += J[0][i] * r[i]; g2 += J[1][i] * r[i]; }
      let ok = false; for (let tr = 0; tr < 6 && !ok; tr++) { const b11 = a11 * (1 + mu), b22 = a22 * (1 + mu), det = b11 * b22 - a12 * a12; if (!(Math.abs(det) > 1e-30)) { mu *= 10; continue; }
        const d1 = -(b22 * g1 - a12 * g2) / det, d2 = -(b11 * g2 - a12 * g1) / det, tn = [clamp(th[0] + d1, 0.05, 2), clamp(th[1] + d2, 0.05, 2)], rn = replay(tn, from), Jn = rn.reduce((s, v) => s + v * v, 0);
        if (Jn < J2) { th = tn; r = rn; J2 = Jn; mu = Math.max(1e-6, mu / 5); ok = true; } else mu *= 8; } if (!ok) break; }
    S.th.a = th[0]; S.th.UA = th[1] * PR.UA0; S.z.set(S.y); resetC(); S.lastFit = S.t;
    if (S.fits.length >= 60) S.fits.shift(); S.fits.push([S.t / 1440, S.th.a, S.pt.a, S.th.UA / PR.UA0, S.pt.UA / PR.UA0]);
    if (!quiet) { X.result(`<b>Гаусс–Ньютон (Левенберг), цонх ${nf((S.buf.length - from) * DT / 60, 1)} ц:</b> катализаторын идэвх â = <b>${nf(S.th.a, 3)}</b> (бодит ${nf(S.pt.a, 3)}), UA/UA₀ = <b>${nf(S.th.UA / PR.UA0, 3)}</b> (бодит ${nf(S.pt.UA / PR.UA0, 3)}); χ² ${nf(c0, 0)} → ${nf(J2, 0)}. Ихрийн төлөвийг хэмжилтэд синхрончилж CUSUM-ийг тэглэв.`); X.step(1); } dirty = true; }
  /* ---- what-if: ихрээр 7 хоногийн таамаг ---- */
  function whatIf() { const sc = P.wf, run = (mod) => { const z = Float64Array.from(S.z), th = { ...S.th }, u = { F0: U.F0, Tin: U.Tin, v: U.v }; let v = U.v, ei = 0, down = 0, prod = 0, en = 0, trip = 0; const out = [];
      if (mod) { if (sc === "feed") u.F0 *= 1.2; else if (sc === "tin") u.Tin -= 10; else if (sc === "cat") { th.a = 1; down = 720; } else if (sc === "clean") { th.UA = PR.UA0; down = 480; } }
      for (let t = 0; t < 7 * 1440; t += 10) { const uu = { F0: down > 0 ? 0 : u.F0, Tin: u.Tin, v }; for (let k = 0; k < 5; k++) { step(z, th, uu, 2, W3); const e = z[3] - +P.sp; v = clamp(v + 0.02 * (e - ei) + 0.02 * e * 2 / 15, 0, 1); ei = e; uu.v = v; }
        th.a *= Math.exp(-0.02 * 10 / 1440); th.UA = 1 / (1 / th.UA + 1.2e-7 * 10 / 1440); if (down > 0) down -= 10; else if (z[3] > PR.Ttrip) { down = 240; trip++; }
        const Fin = uu.F0 + z[4], pr = down > 0 ? 0 : Fin * z[1] * PR.MB / 1000 * 10; prod += pr; en += (Fin * PR.rc * Math.max(0, u.Tin - (uu.F0 * 20 + z[4] * 60) / Math.max(1e-9, Fin)) + PR.lam * PR.rA * Fin * z[0] * (1 + PR.RR) + 9e5 + 3e5 * v) * 10 / 3.6e6; if (t % 120 === 0) out.push([t / 1440, pr / 10 * 1440]); }
      return { out, prod, kwh: en / Math.max(1e-9, prod), trip }; };
    S.wif = { b: run(false), s: run(true), sc }; return S.wif; }
  function fault(k, hidden) { if (k === "drift") S.f.dr = 0.6; else if (k === "stuck") S.f.stuck = S.y[1] + 0.008 * R.g(); else if (k === "cw") S.f.cw = 0.45; else if (k === "pois") { S.f.pois = 0.3; S.f.pt0 = S.t; } if (!hidden) X.note("Гэмтэл оруулав: " + FN[k]); }
  const FN = { drift: "TT-401 шилжилт (+0.6 K/ц)", stuck: "AI-402 анализатор хөлдөх", cw: "Хөргөх усны чадал −55 %", pois: "Тэжээлийн хольцоор хордлого" };

  /* ---- 3D: үйлдвэрийн шугам + «ихэр» голограмм ---- */
  skid(X, 15.6, 6.4, 0, 0);
  const fT = vvessel(X, 0.6, 1.4, "#d1d5db", { legs: 0.4 }); X.add(fT.g, -6.6, 0.1, -1.2); X.tag(fT.g, "TK-400 тэжээл A");
  const hx = hvessel(X, 0.3, 2.0, "#f59e0b"); X.add(hx.g, -4.3, 0.75, 1.0); X.tag(hx.g, "E-401 халаагуур (уур) — T_in");
  const rv = vvessel(X, 0.95, 2.0, "#cbd5e1", { legs: 0.5 }); X.add(rv.g, -1.2, 0.1, 0); X.tag(rv.g, "R-401 CSTR 5 м³ (A → B → C)");
  const jM = own(X, "#64748b", { m: 0.5, r: 0.35, e: "#ef4444", ei: 0 }), jk = X.cyl(1.02, 1.02, 1.6, jM); X.add(jk, -1.2, 0.85, 0); X.tag(jk, "Хүрэм — хөргөлт (TIC-401), UA бохирдно");
  const col = vvessel(X, 0.4, 4.4, "#e2e8f0", { skirt: 0.5 }); X.add(col.g, 2.6, 0.1, -0.6); X.tag(col.g, "C-401 сепаратор (A → рецикл, B → бүтээгдэхүүн)");
  const reb = hvessel(X, 0.25, 1.0, "#b45309"); X.add(reb.g, 3.7, 0.5, 0.4); X.tag(reb.g, "Ребойлер — эрчим хүчний KPI");
  const pr = pump(X, "#2563eb"); X.add(pr.g, 1.0, 0.1, 2.2, Math.PI); X.tag(pr.g, "P-402 рецикл насос");
  const pt = vvessel(X, 0.55, 1.1, "#a7f3d0", { legs: 0.4 }); X.add(pt.g, 5.6, 0.1, 1.6); X.tag(pt.g, "TK-403 бүтээгдэхүүн B");
  pipe(X, [[-6.0, 0.5, -1.2], [-5.4, 0.5, -1.2], [-5.4, 0.75, 1.0], [-5.3, 0.75, 1.0]], 0.05, "#94a3b8"); pipe(X, [[-3.3, 0.75, 1.0], [-2.5, 0.75, 1.0], [-2.5, 2.8, 1.0], [-1.2, 2.8, 1.0], [-1.2, 2.8, 0.4]], 0.05, "#f59e0b", { tag: "Тэжээл T_in" });
  pipe(X, [[-0.2, 0.6, 0], [1.2, 0.6, 0], [1.2, 0.6, -0.6], [1.2, 2.0, -0.6], [2.2, 2.0, -0.6]], 0.05, "#94a3b8", { tag: "Реакторын гаралт → C-401" }); pipe(X, [[2.6, 5.2, -0.6], [2.6, 5.5, -0.6], [0.4, 5.5, -0.6], [0.4, 5.5, 2.2], [0.4, 0.4, 2.2], [0.5, 0.4, 2.2]], 0.05, "#60a5fa", { tag: "Рецикл A" });
  pipe(X, [[1.5, 0.6, 2.2], [-0.6, 0.6, 2.2], [-0.6, 2.9, 2.2], [-0.6, 2.9, 0.6]], 0.05, "#60a5fa"); pipe(X, [[3.0, 0.5, -0.6], [4.6, 0.5, -0.6], [4.6, 0.5, 1.6], [5.05, 0.5, 1.6]], 0.05, "#34d399", { tag: "Бүтээгдэхүүн B" });
  const fdF = flowDots(X, [[-6.0, 0.5, -1.2], [-5.4, 0.5, -1.2], [-5.4, 0.75, 1.0], [-2.5, 0.75, 1.0], [-2.5, 2.8, 1.0], [-1.2, 2.8, 1.0]], 30, "#fde68a"), fdR = flowDots(X, [[2.6, 5.5, -0.6], [0.4, 5.5, -0.6], [0.4, 5.5, 2.2], [0.4, 0.6, 2.2], [-0.6, 0.6, 2.2], [-0.6, 2.9, 2.2], [-0.6, 2.9, 0.6]], 30, "#93c5fd"), fdP = flowDots(X, [[3.0, 0.5, -0.6], [4.6, 0.5, -0.6], [4.6, 0.5, 1.6], [5.05, 0.5, 1.6]], 16, "#6ee7b7");
  // ихэр — голограмм (хагас тунгалаг, гажгийн өнгөтэй)
  const hm = own(X, "#22d3ee", { e: "#22d3ee", ei: 0.8, op: 0.28 }), tw = new T.Group(); X.add(tw, 5.4, 0.1, -2.3); tw.scale.setScalar(0.42);
  const hr = X.lathe(headPts(0.95, 2.0), hm); hr.position.y = 0.5; tw.add(hr); const hc = X.lathe(headPts(0.4, 4.4), hm); hc.position.set(3.2, 0.5, 0); tw.add(hc); hr.renderOrder = hc.renderOrder = 3;
  const plat = X.cyl(1.6, 1.6, 0.06, own(X, "#0e7490", { e: "#22d3ee", ei: 0.6, op: 0.6 })); X.add(plat, 6.1, 0.1, -2.3); X.tag(plat, "Дижитал ихэр — үлдэгдлээр синхрончлогдоно (ногоон — хэвийн, улбар — гажиг)");
  const hmi = stand(X, 4.4, 2.5, 2.6, { px: 1024 }); X.add(hmi.g, -3.6, 0, -2.6); X.tag(hmi.g, "Ихрийн самбар — KPI, θ̂, CUSUM, дохиолол");
  const cOK = X.col("#22d3ee"), cBad = X.col("#f97316");

  function setChart() { const cv = P.cv, H = S.hist; if (cv !== "wif") X.bars(null);
    if (cv === "tr") { X.chartCfg({ x: "t, ц", y: "T, °C", type: "line", xr: null, yr: null, lines: [{ y: PR.Ttrip, n: "TRIP", c: "#dc2626" }], series: [{ n: "TT-401 (хэмжсэн)", c: "#dc2626" }, { n: "Ихэр", c: "#0891b2" }] }); X.plotSet(0, H.map((h) => [h[0], h[1]])); X.plotSet(1, H.map((h) => [h[0], h[2]])); }
    else if (cv === "cb") { X.chartCfg({ x: "t, ц", y: "c_B, моль/л", type: "line", xr: null, yr: null, lines: [], series: [{ n: "AI-402 (хэмжсэн)", c: "#16a34a" }, { n: "Ихэр", c: "#0891b2" }] }); X.plotSet(0, H.map((h) => [h[0], h[3]])); X.plotSet(1, H.map((h) => [h[0], h[4]])); }
    else if (cv === "cs") { X.chartCfg({ x: "t, ц", y: "CUSUM", type: "line", xr: null, yr: null, lines: [{ y: +P.hc, n: "h", c: "#dc2626" }], series: [{ n: "S⁺ (T)", c: "#dc2626" }, { n: "S⁻ (Q_c)", c: "#2563eb" }, { n: "S⁻ (c_B)", c: "#16a34a" }] }); X.plotSet(0, H.map((h) => [h[0], h[5]])); X.plotSet(1, H.map((h) => [h[0], h[6]])); X.plotSet(2, H.map((h) => [h[0], h[7]])); }
    else if (cv === "fit") { X.chartCfg({ x: "t, хоног", y: "Харьцангуй утга", type: "both", xr: null, yr: null, lines: [], series: [{ n: "â (ихэр)", c: "#7c3aed" }, { n: "a (бодит)", c: "#c4b5fd" }, { n: "UA/UA₀ (ихэр)", c: "#ea580c" }, { n: "UA/UA₀ (бодит)", c: "#fdba74" }] }); [1, 2, 3, 4].forEach((j, i) => X.plotSet(i, S.fits.map((f) => [f[0], f[j]]))); }
    else if (cv === "kpi") { X.chartCfg({ x: "Хоног", y: "%", type: "both", xr: null, yr: null, lines: [{ y: 85, n: "OEE 85 % (дэлхийн түвшин)", c: "#64748b" }], series: [{ n: "OEE", c: "#2563eb" }, { n: "B-ийн гарц", c: "#16a34a" }] }); X.plotSet(0, S.day.map((d) => [d[0], d[1]])); X.plotSet(1, S.day.map((d) => [d[0], d[2]])); }
    else { const w = S.wif; X.chartCfg({ x: "Хоног (таамаг)", y: "Бүтээмж, т/хоног", type: "line", xr: [0, 7], yr: null, lines: [{ y: PR.cap, n: "нэрлэсэн", c: "#64748b" }], series: [{ n: "Одоогийн горим", c: "#64748b" }, { n: "Хувилбар", c: "#2563eb" }] }); X.plotSet(0, w ? w.b.out : []); X.plotSet(1, w ? w.s.out : []); }
  }
  function paint() { dirty = false; const T1 = S.y[3], bad = !!S.dx;
    jM.emissiveIntensity = clamp((T1 - 82) / 10, 0, 1.5); hm.emissive.copy(bad ? cBad : cOK); hm.color.copy(bad ? cBad : cOK); const run = S.on && S.down <= 0; fdF.set(run ? 1.2 : 0); fdR.set(run ? 1 : 0); fdP.set(run ? 0.8 : 0);
    hmi.scr.set((g, W, H) => { g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H); const K = kpi(), d = S.day[S.day.length - 1];
      txt(g, `Дижитал ихэр · R-401 / C-401 · t = ${nf(S.t / 1440, 2)} хоног`, 16, 26, { f: F(24), c: "#7dd3fc" }); if (S.down > 0) txt(g, "ЗОГСОЛТ (TRIP)", W - 16, 26, { a: "right", f: F(24), c: "#f87171" });
      const box = (x, y, t, v, c) => { rr(g, x, y, 236, 92, 10); g.fillStyle = "#111827"; g.fill(); txt(g, t, x + 12, y + 24, { f: F(18, 600), c: "#94a3b8" }); txt(g, v, x + 12, y + 62, { f: F(30), c: c || "#e2e8f0" }); };
      const nd = !d && !S.kpi.tot; box(16, 50, "OEE (өмнөх хоног)", nd ? "—" : d ? nf(d[1], 1) + " %" : nf(K.oee * 100, 1) + " %", "#93c5fd"); box(266, 50, "B-ийн гарц", nd ? "—" : d ? nf(d[2], 1) + " %" : nf(K.Y * 100, 1) + " %", "#86efac"); box(516, 50, "кВт·ц/т B", nd ? "—" : d ? nf(d[3], 0) : nf(K.kwh, 0), "#fde68a"); box(766, 50, "TRIP тоо", String(S.trips), S.trips ? "#f87171" : "#e2e8f0");
      txt(g, `T = ${nf(T1 + S.f.drift, 2)} °C (ихэр ${nf(S.z[3], 2)})   c_B = ${nf(S.y[1], 3)} моль/л   хавхлага ${nf(S.v * 100, 0)} %`, 16, 172, { f: F(20, 600), mw: W - 32 });
      txt(g, `θ̂: â = ${nf(S.th.a, 3)}, UA/UA₀ = ${nf(S.th.UA / PR.UA0, 3)}   (сүүлд тааруулсан ${nf((S.t - S.lastFit) / 60, 1)} ц өмнө)`, 16, 206, { f: F(20, 600), c: "#c4b5fd", mw: W - 32 });
      const c = S.cus, Hh = +P.hc; [["S⁺ T", c.Tp], ["S⁻ T", c.Tm], ["S⁺ Q", c.Qp], ["S⁻ Q", c.Qm], ["S⁺ c_B", c.Bp], ["S⁻ c_B", c.Bm]].forEach(([n, v], i) => { const x = 16 + i * 168; txt(g, n, x, 246, { f: F(18, 600), c: "#cbd5e1" }); barH(g, x, 262, 150, 18, v / (2 * Hh), v > Hh ? "#ef4444" : "#22c55e"); });
      txt(g, S.alarm ? "⚠ " + S.alarm : "Үлдэгдэл хэвийн", 16, 312, { f: F(24), c: S.alarm ? "#f87171" : "#86efac" });
      const pts = S.hist.slice(-200); if (pts.length > 1) { const t0 = pts[0][0], t1 = Math.max(pts[pts.length - 1][0], t0 + 0.5); let lo = 1e9, hi = -1e9; for (const p of pts) { lo = Math.min(lo, p[1], p[2]); hi = Math.max(hi, p[1], p[2]); }
        miniPlot(g, 10, 336, W - 20, H - 344, [{ pts: pts.map((p) => [p[0], p[1]]), c: "#f87171" }, { pts: pts.map((p) => [p[0], p[2]]), c: "#22d3ee", dash: [8, 6] }], { xr: [t0, t1], yr: [Math.floor(lo - 0.5), Math.ceil(hi + 0.5)], title: "T: хэмжсэн (улаан) ба ихэр (цэнхэр), °C — t, ц" }); } });
  }
  const I = {
    title: "Химийн үйлдвэрийн дижитал ихэр: реактор–халаагуур–сепаратор–рецикл, параметрийн тааруулалт, KPI, what-if, гажиг илрүүлэлт",
    goal: "Рециклтэй реактор–сепараторын <b>«үйлдвэр»</b> ба түүний <b>«ихэр»</b> динамик загварыг (RK4) зэрэг ажиллуулж, мэдрэгчийн өгөгдлөөр (TT-401, AI-402, хөргөлтийн дулааны ачаалал) катализаторын идэвх ба UA-г <b>Гаусс–Ньютон</b>-оор тааруулах; <b>KPI</b> — B-ийн гарц, кВт·ц/т, <b>OEE = A·P·Q</b>-г хоног бүр тооцох; тэжээл, T<sub>in</sub>, катализатор солих, солилцуур цэвэрлэх <b>what-if</b> хувилбарыг 7 хоногоор таамаглах; үлдэгдлийн <b>CUSUM</b>-аар мэдрэгчийн шилжилт ба процессын гэмтлийг ялгаж оношлох.",
    kit: ["R-401 CSTR 5 м³ (хүрэм, TIC-401), E-401 халаагуур, C-401 сепаратор + ребойлер", "TT-401, AI-402 (онлайн анализатор), хөргөх усны FT/TT (Q_c)", "Ихрийн загвар (RK4, 1 мин алхам), 5 мин тутмын түүх", "Гаусс–Ньютон (Левенберг), CUSUM (k = 0.5σ, h)", "KPI самбар: OEE, гарц, кВт·ц/т"],
    theory: "<p><b>Загвар:</b> dc<sub>A</sub>/dt = D(c<sub>A,in</sub> − c<sub>A</sub>) − k₁c<sub>A</sub>, dc<sub>B</sub>/dt = −Dc<sub>B</sub> + k₁c<sub>A</sub> − k₂c<sub>B</sub>, dT/dt = D(T<sub>in</sub> − T) + Σ(−ΔH)r/(ρc<sub>p</sub>) − Q<sub>c</sub>/(Vρc<sub>p</sub>), Q<sub>c</sub> = C<sub>cw</sub>(1 − e<sup>−UA/C<sub>cw</sub></sup>)(T − T<sub>cw</sub>), k<sub>i</sub> = a·k<sub>i0</sub>e<sup>−E<sub>i</sub>/RT</sup>; рецикл dR/dt = (r<sub>A</sub>F<sub>in</sub>c<sub>A</sub>/c<sub>AR</sub> − R)/τ<sub>s</sub>. Үйлдвэрт a буурна (2 %/хоног), хүрэм бохирдож UA буурна; ихэр үүнийг мэдэхгүй — тааруулалтаар дагана.</p>" +
      "<p><b>Тааруулалт:</b> min Σ((y<sub>хэмж</sub> − y<sub>ихэр</sub>(θ))/σ)², θ = [a, UA/UA₀], Левенбергийн чийгшүүлэлттэй Гаусс–Ньютон, якобиан — хязгаарлагдмал ялгавар, цонх 8 ц; цонхны эхний төлөвийг төлөвийн үнэлэгчээс (энд — үйлдвэрийн загварын төлөв) авна. <b>CUSUM:</b> S⁺ = max(0, S⁺ + e/σ − k), S⁻ = max(0, S⁻ − e/σ − k), S &gt; h — дохиолол. Шинж тэмдгийн матриц: зөвхөн T⁺ — TT шилжилт (энергийн баланс хэвийн), T⁺ ба Q<sub>c</sub>⁻ — хөргөлт, c<sub>B</sub>⁻ ба T⁻ — хордлого, хэлбэлзэлгүй дохио — анализатор хөлдсөн.</p>" +
      "<p><b>KPI:</b> OEE = бэлэн байдал × гүйцэтгэл (бүтээмж/14 т/хоног) × чанар (цэвэршил ≥ 88 %); гарц Y = n<sub>B</sub>/n<sub>A,тэжээл</sub>; эрчим хүч — уур (халаагуур), ребойлер, цахилгаан. Параметрүүд — сургалтын утга.</p>",
    safety: "Дижитал ихэр нь SIS-ийг орлохгүй: TRIP (T > 95 °C) нь бие даасан хамгаалалт хэвээр. Ихрийн зөвлөмжийг (what-if) MOC журмаар баталж хэрэгжүүлнэ; мэдрэгчийн шилжилтийг засварлахаас өмнө хоёрдогч хэмжилтээр баталгаажуул.",
    steps: ["Симуляцийг ажиллуулж ихэр ба үйлдвэрийн зөрүү өсөхийг ажиглана", "Гаусс–Ньютоноор â ба UA-г тааруулж бодит утгатай харьцуулна", "Хоногийн KPI (OEE, гарц, кВт·ц/т)-г үнэлнэ", "What-if хувилбаруудыг 7 хоногоор таамаглаж харьцуулна", "Гэмтэл (эсвэл нууц гэмтэл) оруулж CUSUM-аар оношилно"],
    params: [
      { k: "F0", n: "Шинэ тэжээл F₀", u: "л/мин", min: 30, max: 80, step: 1, v: 50 },
      { k: "Tin", n: "Халаагуурын гаралт T_in", u: "°C", min: 40, max: 80, step: 1, v: 70 },
      { k: "sp", n: "TIC-401 SP", u: "°C", min: 70, max: 90, step: 0.5, v: 80 },
      { k: "spd", n: "Хугацааны хурд", u: "ц/с", min: 1, max: 48, step: 1, v: 6 },
      { k: "auto", n: "Хоног бүр автоматаар тааруулах", bool: true, v: false },
      { k: "hc", n: "CUSUM босго h", u: "σ", min: 3, max: 15, step: 0.5, v: 8 },
      { k: "wf", n: "What-if хувилбар", opts: [["feed", "Тэжээл +20 %"], ["tin", "T_in −10 °C (уур хэмнэх)"], ["cat", "Катализатор солих (12 ц зогсолт)"], ["clean", "Хүрэм цэвэрлэх (8 ц зогсолт)"]], v: "feed" },
      { k: "ft", n: "Гэмтэл", opts: Object.keys(FN).map((k) => [k, FN[k]]), v: "drift" },
      { k: "dg", n: "Таны онош", opts: [["drift", "TT-401 мэдрэгчийн шилжилт"], ["stuck", "Анализатор хөлдсөн"], ["cw", "Хөргөлтийн гэмтэл"], ["pois", "Катализаторын хордлого"]], v: "drift" },
      { k: "cv", n: "График", opts: [["tr", "T: хэмжсэн ба ихэр"], ["cb", "c_B: хэмжсэн ба ихэр"], ["cs", "CUSUM"], ["fit", "Параметрийн үнэлгээ"], ["kpi", "Хоногийн KPI"], ["wif", "What-if таамаг"]], v: "tr" },
    ],
    actions: [{ k: "run", n: "Симуляц эхлүүлэх / зогсоох", pri: true, icon: "play" }, { k: "fit", n: "Гаусс–Ньютон тааруулалт", icon: "search" }, { k: "wif", n: "What-if (7 хоног)", icon: "timer" }, { k: "flt", n: "Гэмтэл оруулах", icon: "bolt" },
      { k: "hid", n: "Нууц гэмтэл (сорил)", icon: "shuffle" }, { k: "dgn", n: "Онош шалгах", icon: "check" }, { k: "fix", n: "Гэмтэл засах", icon: "reset" }],
    chart: { x: "t, ц", y: "T, °C", type: "line", series: [{ n: "Хэмжсэн" }, { n: "Ихэр" }] },
    cols: ["Хоног / үйл явдал", "Бэлэн байдал, %", "Гүйцэтгэл, %", "Чанар, %", "OEE, %", "B-ийн гарц, %", "кВт·ц/т"],
    view: { pos: [0.4, 7.6, 12.6], target: [0.2, 2.0, -0.6] },
    reset() { seed = newSeed(); R = rng(seed); S.on = false; init(); X.result(null); setChart(); dirty = true; paint(); },
    onParam(k) { if (k === "F0") U.F0 = +P.F0; if (k === "Tin") U.Tin = +P.Tin; if (k === "wf") { S.wif = null; } if (k === "hc") resetC(); if (k === "cv" || k === "wf") setChart(); dirty = true; },
    onAction(k) {
      if (k === "run") { S.on = !S.on; if (S.on && P.cv === "wif") X.setParam("cv", "tr"); setChart(); X.step(0); }
      else if (k === "fit") { fit(false); X.setParam("cv", "fit"); setChart(); }
      else if (k === "wif") { const w = whatIf(), nm = { feed: "Тэжээл +20 %", tin: "T_in −10 °C", cat: "Катализатор солих", clean: "Хүрэм цэвэрлэх" }[w.sc];
        X.row([`What-if: ${nm}`, "", "", "", "", `${nf(w.b.prod, 1)} → ${nf(w.s.prod, 1)} т`, `${nf(w.b.kwh, 0)} → ${nf(w.s.kwh, 0)}`]);
        X.result(`<b>What-if (7 хоног, ихрээр):</b> ${nm} — бүтээмж ${nf(w.b.prod, 1)} → <b>${nf(w.s.prod, 1)} т</b> (${w.s.prod >= w.b.prod ? "+" : "−"}${nf(Math.abs(w.s.prod - w.b.prod) / Math.max(1e-9, w.b.prod) * 100, 1)} %), эрчим хүч ${nf(w.b.kwh, 0)} → ${nf(w.s.kwh, 0)} кВт·ц/т, TRIP ${w.b.trip} → ${w.s.trip}. ${w.s.trip > w.b.trip ? "<b>Хөргөлтийн нөөц хүрэлцэхгүй — эрсдэлтэй.</b>" : ""} Таамгийн нарийвчлал нь θ̂-ийн шинэлгээс хамаарна.`);
        X.setParam("cv", "wif"); setChart(); X.step(3); }
      else if (k === "flt") { fault(P.ft, false); if (!S.on) S.on = true; X.setParam("cv", P.ft === "stuck" || P.ft === "pois" ? "cb" : "cs"); setChart(); X.step(4); }
      else if (k === "hid") { const ks = Object.keys(FN); S.hid = { k: ks[Math.floor(R() * ks.length)], t0: S.t + 720 + R() * 1440, on: false, det: null }; if (!S.on) S.on = true; X.note("Нууц гэмтэл дараагийн 12–36 цагт гарна — CUSUM-ыг ажигла"); X.setParam("cv", "cs"); setChart(); X.step(4); }
      else if (k === "dgn") { const h = S.hid; if (!h || !h.on) { X.note(h ? "Гэмтэл хараахан гараагүй — хүлээ" : "Эхлээд «Нууц гэмтэл»-ийг эхлүүл", true); return; } const ok = P.dg === h.k;
        X.row(["Онош", "", "", "", "", ok ? "ЗӨВ" : "БУРУУ", `${FN[h.k]}; илрүүлэлт ${h.det != null ? nf((h.det - h.t0) / 60, 1) + " ц" : "—"}`]); X.note(ok ? "Зөв онош!" : `Буруу — бодит гэмтэл: ${FN[h.k]}`, !ok); }
      else if (k === "fix") { S.f = { drift: 0, stuck: null, cw: 1, pois: 0 }; S.hid = null; S.pt.a = Math.max(S.pt.a, 0.5); resetC(); S.z.set(S.y); X.note("Гэмтлийг засаж, ихрийг синхрончлов"); }
      dirty = true;
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05);
      if (S.on) { lastS += dt * +P.spd * 60; let n = 0; while (lastS >= DT && n++ < 60) { lastS -= DT; sample(); } if (n >= 60) lastS = 0; dirty = true; if (g4(dt) && P.cv !== "wif") setChart(); }
      if (g10(dt) && dirty) paint(); },
    read() { const K = kpi(); return [["t", nf(S.t / 1440, 2), "хоног"], ["T хэмжсэн / ихэр", `${nf(S.y[3] + S.f.drift, 2)} / ${nf(S.z[3], 2)}`, "°C"], ["c_B хэмжсэн / ихэр", `${nf(S.y[1], 3)} / ${nf(S.z[1], 3)}`, "моль/л"], ["â / UA/UA₀", `${nf(S.th.a, 3)} / ${nf(S.th.UA / PR.UA0, 3)}`], ["OEE (энэ хоног)", nf(K.oee * 100, 1), "%"], ["Дохиолол", S.alarm || "—"]]; },
    busy: () => S.on,
    snap: () => ({ seed, y: Array.from(S.y), z: Array.from(S.z), t: S.t, v: S.v, ei: S.ei, pt: S.pt, th: S.th, f: S.f, cus: S.cus, day: S.day.slice(-60), fits: S.fits.slice(-60), hist: S.hist.slice(-200), down: S.down, trips: S.trips, lastFit: S.lastFit, U: { ...U } }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; R = rng(seed); S.on = false; S.hid = null; S.wif = null; S.buf = [];
      const arr = (a, dst, lo, hi) => { if (Array.isArray(a) && a.length === NS) for (let i = 0; i < NS; i++) dst[i] = num(a[i], lo[i], hi[i], dst[i]); }, LO = [0, 0, 0, -20, 0], HI = [10, 10, 10, 200, 500];
      arr(s.y, S.y, LO, HI); arr(s.z, S.z, LO, HI); S.t = Math.round(num(s.t, 0, 1e7, 0) / DT) * DT; S.v = num(s.v, 0, 1, 0.4); S.ei = num(s.ei, -100, 100, 0);
      const ob = (o, d, lim) => { const r = { ...d }; if (o && typeof o === "object") for (const k in lim) if (has(o, k)) r[k] = num(o[k], lim[k][0], lim[k][1], d[k]); return r; };
      const PL = { a: [0.01, 2], UA: [1e3, 1e6], cw: [0, 1] }; S.pt = ob(s.pt, { a: 1, UA: PR.UA0, cw: 1 }, PL); S.th = ob(s.th, { a: 1, UA: PR.UA0, cw: 1 }, PL);
      S.f = ob(s.f, { drift: 0, cw: 1, pois: 0, dr: 0, pt0: 0 }, { drift: [-50, 50], cw: [0, 1], pois: [0, 1], dr: [0, 5], pt0: [0, 1e7] }); S.f.stuck = s.f && Number.isFinite(+s.f.stuck) && s.f.stuck !== null ? num(s.f.stuck, 0, 10, 0) : null;
      S.cus = ob(s.cus, { Tp: 0, Tm: 0, Qp: 0, Qm: 0, Bp: 0, Bm: 0 }, { Tp: [0, 1e4], Tm: [0, 1e4], Qp: [0, 1e4], Qm: [0, 1e4], Bp: [0, 1e4], Bm: [0, 1e4] });
      const rows = (a, n, w) => (Array.isArray(a) ? a.slice(-n) : []).filter((r) => Array.isArray(r) && r.length === w).map((r) => r.map((v) => fin(+v, 0)));
      S.day = rows(s.day, 60, 4); S.fits = rows(s.fits, 60, 5); S.hist = rows(s.hist, 200, 9); S.down = num(s.down, 0, 1e4, 0); S.trips = Math.round(num(s.trips, 0, 1e4, 0)); S.lastFit = num(s.lastFit, 0, 1e7, 0);
      const u = s.U && typeof s.U === "object" ? s.U : {}; U.F0 = num(u.F0, 0, 200, +P.F0); U.Tin = num(u.Tin, 0, 150, +P.Tin); U.v = S.v; S.alarm = ""; S.dx = ""; setChart(); dirty = true;
    },
  };
  return I;
};

/*@@MODES@@*/

L.sim("cheng", (X, mode, sub) => (M[mode] || M.reactor)(X, sub));
})();
